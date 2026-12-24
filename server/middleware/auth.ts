import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import { getClientIpHash } from '../services/abuseGuard';
import {
  normalizeCouncilSlug,
  type VedicUserProfile,
} from '../../lib/vedicTypes';
import type { DeepProfileData, LifeContextData, UserContextPreferences } from '../../lib/lifeContextSchema';

export const PRIMARY_ADMIN_EMAIL = 'fintasticapps@gmail.com';

export function isPrimaryAdminEmail(email?: string | null): boolean {
  const normalized = (email || '').trim().toLowerCase();
  if (!normalized) return false;
  const envAdmin = (process.env.PRIMARY_ADMIN_EMAIL || '').trim().toLowerCase();
  return normalized === PRIMARY_ADMIN_EMAIL || (Boolean(envAdmin) && normalized === envAdmin);
}

export interface AppUserRecord {
  id: string;
  email: string;
  full_name: string | null;
  tier: 'personal' | 'pro' | 'guru';
  credits_balance: number;
  currency_pref: 'INR' | 'USD' | 'AED' | 'EUR';
  default_expert: string;
  default_output: string;
  default_language: string;
  default_astrology_mode?: 'vedic' | 'western' | null;
  preferred_call_name?: string | null;
  chat_font_size?: 'sm' | 'base' | 'lg' | null;
  chat_numeric_font?: 'dm_sans' | 'inter' | 'plus_jakarta' | 'roboto' | 'cormorant' | 'jetbrains_mono' | null;
  suggestions_auto_expand?: boolean | null;
  default_reading_mode?: 'simple' | 'detailed' | null;
  sutra_user_profile_json?: VedicUserProfile | null;
  user_living_context_json?: LifeContextData | null;
  user_deep_profile_json?: DeepProfileData | null;
  user_context_preferences?: UserContextPreferences | null;
  timezone?: string | null;
  proactive_opt_in?: boolean | null;
  signup_ip_hash?: string | null;
  last_ip_hash?: string | null;
  referral_code: string;
  referred_by: string | null;
  must_change_password: boolean;
  is_admin: boolean;
  account_status: 'active' | 'suspended';
  location_country: string | null;
  location_city: string | null;
  last_active_at: string | null;
  created_at: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: {
    id: string;
    email: string;
  };
  appUser?: AppUserRecord;
  clientIpHash?: string | null;
}

const ipSyncCache = new Map<string, { hash: string; syncedAt: number }>();
const IP_SYNC_DEBOUNCE_MS = 10 * 60 * 1000;

interface CachedVerifiedAuthUser {
  id: string;
  email: string;
  user_metadata: Record<string, unknown>;
  expiresAt: number;
}

const VERIFIED_TOKEN_MAX_TTL_MS = 15_000;
const VERIFIED_TOKEN_FALLBACK_TTL_MS = 10_000;
const VERIFIED_TOKEN_EXP_BUFFER_MS = 5_000;
const VERIFIED_TOKEN_CACHE_MAX = 512;

const AUTH_USER_SESSION_COLUMNS =
  'id, email, full_name, tier, credits_balance, currency_pref, default_expert, default_output, default_language, default_astrology_mode, preferred_call_name, chat_font_size, chat_numeric_font, suggestions_auto_expand, default_reading_mode, timezone, proactive_opt_in, signup_ip_hash, last_ip_hash, referral_code, referred_by, must_change_password, is_admin, account_status, location_country, location_city, last_active_at, created_at';

const AUTH_USER_BASE_COLUMNS =
  'id, email, full_name, tier, credits_balance, currency_pref, default_expert, default_output, default_language, chat_font_size, referral_code, referred_by, must_change_password, is_admin, account_status, location_country, location_city, last_active_at, created_at';

const AUTH_USER_MINIMAL_COLUMNS =
  'id, email, full_name, tier, credits_balance, currency_pref, default_expert, default_output, default_language, referral_code, referred_by, must_change_password, is_admin, account_status, location_country, location_city, last_active_at, created_at';

const verifiedTokenCache = new Map<string, CachedVerifiedAuthUser>();
const inFlightTokenVerifications = new Map<string, Promise<CachedVerifiedAuthUser | null>>();

function hashTokenKey(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseJwtExpMs(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const jsonStr = Buffer.from(padded, 'base64').toString('utf8');
    const payload = JSON.parse(jsonStr) as { exp?: unknown };
    if (typeof payload.exp === 'number' && Number.isFinite(payload.exp)) {
      return payload.exp * 1000;
    }
    return null;
  } catch {
    return null;
  }
}

export function invalidateVerifiedTokenCache(rawOrHashedToken?: string): void {
  if (!rawOrHashedToken) {
    verifiedTokenCache.clear();
    return;
  }
  verifiedTokenCache.delete(rawOrHashedToken);
  verifiedTokenCache.delete(hashTokenKey(rawOrHashedToken));
}

export function clearVerifiedTokenCacheForTests(): void {
  verifiedTokenCache.clear();
  inFlightTokenVerifications.clear();
}

async function verifyTokenCachedCoalesced(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  token: string
): Promise<CachedVerifiedAuthUser | null> {
  const now = Date.now();
  const expMs = parseJwtExpMs(token);
  if (expMs !== null && expMs - now <= VERIFIED_TOKEN_EXP_BUFFER_MS) {
    // Near or past JWT expiry: never read from cache, force live verification
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data.user) return null;
    return {
      id: data.user.id,
      email: data.user.email || '',
      user_metadata: (data.user.user_metadata as Record<string, unknown>) || {},
      expiresAt: now,
    };
  }

  const tokenHash = hashTokenKey(token);
  const cached = verifiedTokenCache.get(tokenHash);
  if (cached && cached.expiresAt > now) {
    return cached;
  }
  if (cached) {
    verifiedTokenCache.delete(tokenHash);
  }

  const existingFlight = inFlightTokenVerifications.get(tokenHash);
  if (existingFlight) {
    return existingFlight;
  }

  const verificationPromise = (async (): Promise<CachedVerifiedAuthUser | null> => {
    const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !authData.user) {
      return null;
    }

    const doneAt = Date.now();
    const boundedTtl =
      expMs !== null
        ? Math.min(VERIFIED_TOKEN_MAX_TTL_MS, Math.max(0, expMs - doneAt - VERIFIED_TOKEN_EXP_BUFFER_MS))
        : VERIFIED_TOKEN_FALLBACK_TTL_MS;

    const verified: CachedVerifiedAuthUser = {
      id: authData.user.id,
      email: authData.user.email || '',
      user_metadata: (authData.user.user_metadata as Record<string, unknown>) || {},
      expiresAt: doneAt + boundedTtl,
    };

    if (boundedTtl > 0) {
      if (verifiedTokenCache.size >= VERIFIED_TOKEN_CACHE_MAX) {
        const oldestKey = verifiedTokenCache.keys().next().value;
        if (oldestKey !== undefined) {
          verifiedTokenCache.delete(oldestKey);
        }
      }
      verifiedTokenCache.set(tokenHash, verified);
    }

    return verified;
  })().finally(() => {
    inFlightTokenVerifications.delete(tokenHash);
  });

  inFlightTokenVerifications.set(tokenHash, verificationPromise);
  return verificationPromise;
}

export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({
      error: 'Supabase backend credentials are not configured yet.',
      code: 'SUPABASE_NOT_CONFIGURED',
    });
    return;
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const verifiedAuthUser = await verifyTokenCachedCoalesced(supabaseAdmin, token);
    if (!verifiedAuthUser) {
      res.status(401).json({ error: 'Invalid or expired session token' });
      return;
    }
    const authData = { user: verifiedAuthUser };

    const ipHash = getClientIpHash(req);
    req.clientIpHash = ipHash;
    req.authUser = {
      id: authData.user.id,
      email: authData.user.email || '',
    };

    const toAppUserRecord = (value: unknown): AppUserRecord | null => {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
      const rec = value as Record<string, unknown>;
      if (typeof rec.id !== 'string' || typeof rec.email !== 'string') return null;
      return rec as unknown as AppUserRecord;
    };

    let selectColumns = AUTH_USER_SESSION_COLUMNS
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const initialUserRes = await supabaseAdmin
      .from('users')
      .select(selectColumns.join(', '))
      .eq('id', authData.user.id)
      .maybeSingle();
    let appUser: AppUserRecord | null = initialUserRes.error ? null : toAppUserRecord(initialUserRes.data);
    let userError = initialUserRes.error;

    for (let attempt = 0; attempt < 6 && userError && userError.code === '42703'; attempt++) {
      const msg = String(userError.message || '');
      const colMatch =
        msg.match(/column\s+(?:[a-zA-Z0-9_]+\.)?"?([a-zA-Z0-9_]+)"?\s+does not exist/i) ||
        msg.match(/could not find the '([a-zA-Z0-9_]+)' column/i);
      const missingCol = colMatch?.[1];
      if (!missingCol || !selectColumns.includes(missingCol)) {
        break;
      }
      selectColumns = selectColumns.filter((c) => c !== missingCol);
      const retryRes = await supabaseAdmin
        .from('users')
        .select(selectColumns.join(', '))
        .eq('id', authData.user.id)
        .maybeSingle();
      appUser = retryRes.error ? null : toAppUserRecord(retryRes.data);
      userError = retryRes.error;
    }

    if (userError && userError.code === '42703') {
      const fallbackUserRes = await supabaseAdmin
        .from('users')
        .select(AUTH_USER_BASE_COLUMNS)
        .eq('id', authData.user.id)
        .maybeSingle();
      appUser = fallbackUserRes.error ? null : toAppUserRecord(fallbackUserRes.data);
      userError = fallbackUserRes.error;
    }

    if (userError && userError.code === '42703') {
      const minimalUserRes = await supabaseAdmin
        .from('users')
        .select(AUTH_USER_MINIMAL_COLUMNS)
        .eq('id', authData.user.id)
        .maybeSingle();
      appUser = minimalUserRes.error ? null : toAppUserRecord(minimalUserRes.data);
      userError = minimalUserRes.error;
    }

    if (userError) {
      logger.error('[auth] Failed to load user account from public.users', {
        code: userError.code,
        message: userError.message,
      });
      res.status(500).json({
        error: userError.code
          ? `Failed to load user account (${userError.code}: ${userError.message})`
          : `Failed to load user account (${userError.message || 'database error'})`,
        code: userError.code,
        details: userError.message,
      });
      return;
    }

    const isPrimaryAdmin = isPrimaryAdminEmail(authData.user.email);

    // Fallback bootstrap if user existed in auth.users before trigger migration ran
    if (!appUser) {
      const { getPricingConfig } = await import('../services/platformSettings');
      const pricing = await getPricingConfig();
      const welcomeCredits = pricing.signup_welcome_credits;
      const randomCode = `CC-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      const baseInsert = {
        id: authData.user.id,
        email: authData.user.email || '',
        full_name:
          (authData.user.user_metadata?.full_name as string) ||
          authData.user.email?.split('@')[0] ||
          'Member',
        credits_balance: welcomeCredits,
        referral_code: randomCode,
        is_admin: isPrimaryAdmin,
        must_change_password: Boolean(authData.user.user_metadata?.must_change_password),
      };

      const insertRes = await supabaseAdmin
        .from('users')
        .insert({
          ...baseInsert,
          ...(ipHash ? { signup_ip_hash: ipHash, last_ip_hash: ipHash } : {}),
        })
        .select(AUTH_USER_SESSION_COLUMNS)
        .single();
      let inserted: AppUserRecord | null = insertRes.error ? null : toAppUserRecord(insertRes.data);
      let insertError = insertRes.error;

      if (insertError && (ipHash || insertError.code === '42703')) {
        // Safe fallback if 002_v2_foundations.sql or later optional columns aren't migrated yet
        const retry = await supabaseAdmin
          .from('users')
          .insert(baseInsert)
          .select(AUTH_USER_BASE_COLUMNS)
          .single();
        inserted = retry.error ? null : toAppUserRecord(retry.data);
        insertError = retry.error;
      }

      if (insertError || !inserted) {
        logger.error('[auth] Failed to initialize user record in public.users', {
          code: insertError?.code,
          message: insertError?.message,
        });
        res.status(500).json({
          error: insertError?.code
            ? `Failed to initialize user record (${insertError.code}: ${insertError.message})`
            : 'Failed to initialize user record',
          code: insertError?.code,
          details: insertError?.message,
        });
        return;
      }

      if (welcomeCredits > 0) {
        await supabaseAdmin.from('credit_transactions').insert({
          user_id: inserted.id,
          amount: welcomeCredits,
          balance_after: welcomeCredits,
          tx_type: 'welcome_bonus',
          reference_id: inserted.id,
          description: `Welcome bonus — ${welcomeCredits.toLocaleString()} free signup credits`,
        });
      }

      appUser = inserted;
    } else {
      // Idempotent welcome-credit grant if trigger created user at 0 before migration 003 ran
      const createdRecently =
        Date.now() - new Date(appUser.created_at).getTime() < 15 * 60 * 1000;
      if (appUser.credits_balance === 0 && createdRecently) {
        const { count: txCount } = await supabaseAdmin
          .from('credit_transactions')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', appUser.id);
        if (txCount === 0) {
          const { getPricingConfig } = await import('../services/platformSettings');
          const pricing = await getPricingConfig();
          const welcomeCredits = pricing.signup_welcome_credits;
          if (welcomeCredits > 0) {
            const { data: nextBal, error: grantErr } = await supabaseAdmin.rpc(
              'grant_user_credits',
              {
                p_user_id: appUser.id,
                p_amount: welcomeCredits,
                p_tx_type: 'welcome_bonus',
                p_reference_id: appUser.id,
                p_description: `Welcome bonus — ${welcomeCredits.toLocaleString()} free signup credits`,
              }
            );
            if (!grantErr && typeof nextBal === 'number') {
              appUser.credits_balance = nextBal;
            }
          }
        }
      }

      if (ipHash) {
        const needsSignupHash = !appUser.signup_ip_hash;
        const needsLastHash = appUser.last_ip_hash !== ipHash;
        if (needsSignupHash || needsLastHash) {
          const cached = ipSyncCache.get(appUser.id);
          const now = Date.now();
          if (!cached || cached.hash !== ipHash || now - cached.syncedAt > IP_SYNC_DEBOUNCE_MS) {
            ipSyncCache.set(appUser.id, { hash: ipHash, syncedAt: now });
            const ipUpdates: Record<string, string> = { last_ip_hash: ipHash };
            if (needsSignupHash) {
              ipUpdates.signup_ip_hash = ipHash;
              appUser.signup_ip_hash = ipHash;
            }
            appUser.last_ip_hash = ipHash;
            void Promise.resolve(
              supabaseAdmin.from('users').update(ipUpdates).eq('id', appUser.id)
            ).catch(() => null);
          }
        }
      }
      if (isPrimaryAdmin && (!appUser.is_admin || appUser.account_status !== 'active')) {
        const { error: promoteErr } = await supabaseAdmin
          .from('users')
          .update({
            is_admin: true,
            account_status: 'active',
            updated_at: new Date().toISOString(),
          })
          .eq('id', appUser.id);
        if (!promoteErr) {
          appUser.is_admin = true;
          appUser.account_status = 'active';
        }
      }
    }

    if (appUser.account_status === 'suspended') {
      res.status(403).json({ error: 'Account suspended. Please contact support.' });
      return;
    }

    const normalizedAppUser: AppUserRecord = {
      ...appUser,
      default_expert: normalizeCouncilSlug(appUser.default_expert),
    };
    req.appUser = normalizedAppUser;
    next();
  } catch (err) {
    logger.error('[auth] Unexpected error validating token', { error: err });
    res.status(500).json({ error: 'Authentication check failed' });
  }
};

export const requireAdmin = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.appUser?.is_admin) {
    res.status(403).json({ error: 'Administrator access required' });
    return;
  }
  next();
};
