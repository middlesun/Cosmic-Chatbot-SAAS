import express, {
  type Express,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
  type Router,
} from 'express';
import { logger } from './lib/logger';
import type { AuthenticatedRequest } from './middleware/auth';

const LAST_ACTIVE_DEBOUNCE_MS = 5 * 60 * 1000;

function isValidIanaTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function lazyRouter(loader: () => Promise<{ default: Router }>): RequestHandler {
  let routerPromise: Promise<Router> | null = null;
  return (req: Request, res: Response, next: NextFunction) => {
    if (!routerPromise) {
      routerPromise = loader().then((mod) => mod.default);
    }
    routerPromise
      .then((router) => router(req, res, next))
      .catch((err) => {
        routerPromise = null;
        next(err);
      });
  };
}

let authModPromise: Promise<typeof import('./middleware/auth')> | null = null;
const lazyRequireAuth: RequestHandler = (req: Request, res: Response, next: NextFunction) => {
  if (!authModPromise) {
    authModPromise = import('./middleware/auth');
  }
  authModPromise
    .then((mod) => mod.requireAuth(req as AuthenticatedRequest, res, next))
    .catch((err) => {
      authModPromise = null;
      next(err);
    });
};

export function createExpressApp(): Express {
  const app = express();

  // Wire Phase 05 chart lifecycle hooks into the Phase 06 authoritative notification bus once
  void import('./services/notifications')
    .then((m) => m.registerChartLifecycleNotificationBridge())
    .catch(() => null);

  // Dodo webhook needs raw body for HMAC-SHA256 verification before express.json()
  app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json' }),
    async (req, res, next) => {
      try {
        const { dodoWebhookHandler } = await import('./routes/payments');
        await dodoWebhookHandler(req, res);
      } catch (err) {
        next(err);
      }
    }
  );

  app.use(express.json({ limit: '15mb' }));

  // Public client-safe Supabase config fallback for static builds without compile-time VITE_* env injection
  app.get('/api/config/public', (_req, res) => {
    const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
    const supabaseAnonKey = (
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      ''
    ).trim();
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
    res.json({ supabaseUrl, supabaseAnonKey });
  });

  // Public companions for landing showcase (never returns system prompts or private layers)
  app.get('/api/public/companions', async (_req, res) => {
    try {
      const [{ getPublicCompanionsCatalogCached }, { getCompanionSpecializations }] =
        await Promise.all([
          import('./services/companionPresets'),
          import('./services/companionV2Service'),
        ]);
      const [companions, specializations] = await Promise.all([
        getPublicCompanionsCatalogCached(),
        getCompanionSpecializations(),
      ]);
      res.setHeader('Cache-Control', 'public, max-age=120, s-maxage=300, stale-while-revalidate=600');
      res.json({ companions, specializations });
    } catch {
      res.status(500).json({ error: 'Unable to load specialist companions right now.' });
    }
  });

  // Public-safe mini-apps catalog for landing & preview dashboard (strips system prompts)
  app.get('/api/public/apps', async (_req, res) => {
    try {
      const { getDynamicMiniAppsPublicCatalog } = await import('./services/miniAppsRegistry');
      const publicCatalog = await getDynamicMiniAppsPublicCatalog();
      res.setHeader('Cache-Control', 'public, max-age=120, s-maxage=300, stale-while-revalidate=600');
      res.json(publicCatalog);
    } catch {
      res.status(500).json({ error: 'Unable to load astrology apps right now.' });
    }
  });

  // Public pricing catalog for landing showcase (mirrors live Admin Pricing without internal IDs)
  app.get('/api/public/pricing', async (_req, res) => {
    try {
      const [{ getPricingConfig }, { getFundingPackSavings }] = await Promise.all([
        import('./services/platformSettings'),
        import('../lib/currency'),
      ]);
      const pricing = await getPricingConfig();
      res.setHeader('Cache-Control', 'public, max-age=120, s-maxage=300, stale-while-revalidate=600');
      res.json({
        subscriptionsEnabled: pricing.subscriptions_enabled,
        dodoEnabled: pricing.dodo_enabled,
        minTopupUsd: pricing.min_topup_usd,
        signupWelcomeCredits: pricing.signup_welcome_credits,
        referralRewardCredits: pricing.referral_reward_credits,
        maxProfilesPerAccount: pricing.max_profiles_per_account,
        chartActivationCredits: pricing.chart_activation_credits,
        chartIntelligencePaywallEnabled: pricing.chart_intelligence_paywall_enabled,
        chartIntelligenceUnlockCredits: pricing.chart_intelligence_unlock_credits,
        portableMdPackCredits: pricing.portable_md_pack_credits,
        portableMdTemporalRefreshCredits: pricing.portable_md_temporal_refresh_credits,
        checkoutCurrency: 'USD',
        tiers: pricing.subscriptions_enabled
          ? pricing.membership_tiers.map((t) => ({
              slug: t.slug,
              name: t.name,
              profileLimit: pricing.max_profiles_per_account,
              activationCostCredits: t.activationCostCredits,
              includedMonthlyCredits: t.includedMonthlyCredits,
              prices: t.prices,
              features: t.features,
            }))
          : [],
        creditPacks: pricing.credit_packs
          .filter((p) => p.is_active !== false)
          .map((p) => {
            const savings = getFundingPackSavings(p.credits, Number(p.prices?.USD ?? 0));
            return {
              slug: p.slug,
              name: p.name,
              subtitle: p.subtitle,
              credits: p.credits,
              highlight: p.highlight,
              prices: p.prices,
              balanceValueUsd: savings.balanceValueUsd,
              savingsUsd: savings.savingsUsd,
              bonusLabel: savings.savingsLabel,
            };
          }),
      });
    } catch {
      res.status(500).json({ error: 'Unable to load pricing catalog right now.' });
    }
  });

  // Rate-limited public place autocomplete for the landing page Birth Chart entry form
  app.get('/api/public/places', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
    if (q.length < 2) {
      res.json({ places: [], configured: true });
      return;
    }

    const [{ checkRateLimit, getClientIpHash }, { searchBirthPlaces }] = await Promise.all([
      import('./services/abuseGuard'),
      import('./services/astrologyApi'),
    ]);

    const ipHash = getClientIpHash(req) || 'unknown';
    const rate = checkRateLimit(`public_place_search:${ipHash}`, 35, 5 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({
        error: 'Please pause a moment before searching more places.',
        places: [],
      });
      return;
    }

    try {
      const places = await searchBirthPlaces(q);
      res.json({ places, configured: true });
    } catch {
      res.status(502).json({ error: 'Unable to look up place right now.', places: [] });
    }
  });

  // Health & Environment readiness check (never exposes secret values)
  app.get('/api/health', async (_req, res) => {
    const [{ isSupabaseServerConfigured }, { isSanityConfigured }] = await Promise.all([
      import('./lib/supabaseAdmin'),
      import('../lib/sanity'),
    ]);
    const hasPublicUrl = Boolean(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL);
    const hasPublicAnon = Boolean(
      process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      integrations: {
        supabaseServer: isSupabaseServerConfigured(),
        supabaseClient: hasPublicUrl && hasPublicAnon,
        openrouter: Boolean(process.env.OPENROUTER_API_KEY),
        freeAstrologyApi: Boolean((process.env.FREE_ASTROLOGY_API_KEY || '').trim()),
        freeAstroApi: Boolean((process.env.FREE_ASTRO_API_KEY || '').trim()),
        astrowayApi: Boolean((process.env.ASTROWAY_API_KEY || '').trim()),
        dodoPayments: Boolean(
          (process.env.DODO_API_KEY || '').trim() &&
          (process.env.DODO_WEBHOOK_SECRET || '').trim() &&
          (process.env.DODO_CREDITS_PRODUCT_ID || '').trim()
        ),
        dodoConfiguredDetails: {
          apiKey: Boolean((process.env.DODO_API_KEY || '').trim()),
          webhookSecret: Boolean((process.env.DODO_WEBHOOK_SECRET || '').trim()),
          creditsProductId: Boolean((process.env.DODO_CREDITS_PRODUCT_ID || '').trim()),
          environment:
            process.env.DODO_ENVIRONMENT === 'live'
              ? 'live'
              : process.env.DODO_ENVIRONMENT === 'test'
              ? 'test'
              : 'unconfigured',
        },
        resend: Boolean(process.env.RESEND_API_KEY),
        sanityBlog: isSanityConfigured(),
      },
    });
  });

  // Current authenticated user record + debounced activity ping
  app.get('/api/app/me', lazyRequireAuth, async (req: AuthenticatedRequest, res) => {
    const [{ getSupabaseAdmin }, { sanitizeUserContextPreferences }] = await Promise.all([
      import('./lib/supabaseAdmin'),
      import('./services/lifeContextGuard'),
    ]);
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin || !req.appUser) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }

    // Best-effort location/activity tracking debounced to avoid redundant DB writes on every session check
    const countryHeader =
      (req.headers['cf-ipcountry'] as string) ||
      (req.headers['x-vercel-ip-country'] as string) ||
      null;
    const cityHeader = (req.headers['x-vercel-ip-city'] as string) || null;

    const lastActiveMs = req.appUser.last_active_at
      ? Date.parse(req.appUser.last_active_at)
      : 0;
    const needsLastActiveBump =
      !Number.isFinite(lastActiveMs) || Date.now() - lastActiveMs > LAST_ACTIVE_DEBOUNCE_MS;
    const needsCountryUpdate = Boolean(countryHeader && !req.appUser.location_country);
    const needsCityUpdate = Boolean(cityHeader && !req.appUser.location_city);

    if (needsLastActiveBump || needsCountryUpdate || needsCityUpdate) {
      const activityUpdates: Record<string, string> = {};
      if (needsLastActiveBump) {
        activityUpdates.last_active_at = new Date().toISOString();
      }
      if (needsCountryUpdate && countryHeader) {
        activityUpdates.location_country = countryHeader;
      }
      if (needsCityUpdate && cityHeader) {
        activityUpdates.location_city = decodeURIComponent(cityHeader);
      }

      void Promise.resolve(
        supabaseAdmin.from('users').update(activityUpdates).eq('id', req.appUser.id)
      ).catch(() => null);
    }

    const [{ count: profileCount }, { count: referralCount }, userPrefsRes] = await Promise.all([
      supabaseAdmin
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', req.appUser.id),
      supabaseAdmin
        .from('referrals')
        .select('id', { count: 'exact', head: true })
        .eq('referrer_id', req.appUser.id)
        .eq('status', 'rewarded'),
      supabaseAdmin
        .from('users')
        .select('user_context_preferences')
        .eq('id', req.appUser.id)
        .maybeSingle(),
    ]);

    const {
      user_living_context_json: _ulc,
      user_deep_profile_json: _udp,
      ...rest
    } = req.appUser as unknown as Record<string, unknown>;

    const rawPrefs =
      userPrefsRes.data && !userPrefsRes.error
        ? (userPrefsRes.data as { user_context_preferences?: unknown }).user_context_preferences
        : req.appUser.user_context_preferences;

    res.json({
      user: {
        ...rest,
        user_context_preferences: sanitizeUserContextPreferences(rawPrefs),
        timezone:
          typeof req.appUser.timezone === 'string' && req.appUser.timezone.trim()
            ? req.appUser.timezone.trim()
            : null,
        proactive_opt_in: Boolean(req.appUser.proactive_opt_in),
      },
      stats: {
        savedProfiles: profileCount || 0,
        successfulReferrals: referralCount || 0,
      },
    });
  });

  // Update user defaults (expert, output format, currency, display name)
  app.patch('/api/app/me/preferences', lazyRequireAuth, async (req: AuthenticatedRequest, res) => {
    const [
      { getSupabaseAdmin },
      { normalizeCouncilSlug },
      { ALLOWED_CHAT_NUMERIC_FONTS },
      { sanitizeUserContextPreferences },
    ] = await Promise.all([
      import('./lib/supabaseAdmin'),
      import('../lib/vedicTypes'),
      import('./services/platformSettings'),
      import('./services/lifeContextGuard'),
    ]);

    const toClientSafeAppUser = (raw: Record<string, unknown>) => {
      const {
        user_living_context_json: _ulc,
        user_deep_profile_json: _udp,
        ...rest
      } = raw;
      return {
        ...rest,
        user_context_preferences: sanitizeUserContextPreferences(raw.user_context_preferences),
        timezone: typeof raw.timezone === 'string' && raw.timezone.trim() ? raw.timezone.trim() : null,
        proactive_opt_in: Boolean(raw.proactive_opt_in),
      };
    };

    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin || !req.appUser) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }

    const {
      full_name,
      currency_pref,
      default_expert,
      default_output,
      default_language,
      default_astrology_mode,
      preferred_call_name,
      chat_font_size,
      chat_numeric_font,
      suggestions_auto_expand,
      default_reading_mode,
      timezone,
      proactive_opt_in,
    } = req.body || {};
    const updates: Record<string, string | boolean | null> = {};

    if (typeof full_name === 'string' && full_name.trim()) {
      updates.full_name = full_name.trim().slice(0, 100);
    }
    if (['INR', 'USD', 'AED', 'EUR'].includes(currency_pref)) {
      updates.currency_pref = currency_pref;
    }
    if (typeof default_expert === 'string' && default_expert.trim()) {
      updates.default_expert = normalizeCouncilSlug(default_expert);
    }
    if (typeof default_output === 'string' && default_output.trim()) {
      updates.default_output = default_output.trim();
    }
    if (typeof default_language === 'string' && default_language.trim()) {
      updates.default_language = default_language.trim();
    }
    if (default_astrology_mode === 'vedic' || default_astrology_mode === 'western') {
      updates.default_astrology_mode = default_astrology_mode;
    }
    if (typeof preferred_call_name === 'string') {
      updates.preferred_call_name = preferred_call_name.trim().slice(0, 60) || null;
    }
    if (['sm', 'base', 'lg'].includes(chat_font_size)) {
      updates.chat_font_size = chat_font_size;
    }
    if (chat_numeric_font === null || chat_numeric_font === 'default') {
      updates.chat_numeric_font = null;
    } else if (
      typeof chat_numeric_font === 'string' &&
      (ALLOWED_CHAT_NUMERIC_FONTS as readonly string[]).includes(chat_numeric_font)
    ) {
      updates.chat_numeric_font = chat_numeric_font;
    }
    if (typeof suggestions_auto_expand === 'boolean') {
      updates.suggestions_auto_expand = suggestions_auto_expand;
    }
    if (default_reading_mode === 'simple' || default_reading_mode === 'detailed') {
      updates.default_reading_mode = default_reading_mode;
    }
    if (timezone === null || timezone === '') {
      updates.timezone = null;
    } else if (typeof timezone === 'string') {
      const trimmedTz = timezone.trim().slice(0, 80);
      if (trimmedTz && isValidIanaTimezone(trimmedTz)) {
        updates.timezone = trimmedTz;
      }
    }
    if (typeof proactive_opt_in === 'boolean') {
      updates.proactive_opt_in = proactive_opt_in;
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ error: 'No valid preference fields supplied' });
      return;
    }

    let { data, error } = await supabaseAdmin
      .from('users')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', req.appUser.id)
      .select('*')
      .single();

    if (error && error.code === '42703') {
      const prunedUpdates = { ...updates };
      const droppedCols: Record<string, string | boolean | null> = {};
      for (let attempt = 0; attempt < 6 && error && error.code === '42703'; attempt++) {
        const msg = String(error.message || '');
        const colMatch =
          msg.match(/column\s+(?:[a-zA-Z0-9_]+\.)?"?([a-zA-Z0-9_]+)"?\s+does not exist/i) ||
          msg.match(/could not find the '([a-zA-Z0-9_]+)' column/i);
        const missingCol = colMatch?.[1];
        if (!missingCol || !(missingCol in prunedUpdates)) {
          break;
        }
        droppedCols[missingCol] = prunedUpdates[missingCol];
        delete prunedUpdates[missingCol];
        if (Object.keys(prunedUpdates).length === 0) break;
        const retryRes = await supabaseAdmin
          .from('users')
          .update({ ...prunedUpdates, updated_at: new Date().toISOString() })
          .eq('id', req.appUser.id)
          .select('*')
          .single();
        data = retryRes.data;
        error = retryRes.error;
      }
      if (!error && data) {
        res.json({
          user: toClientSafeAppUser({
            ...(data as Record<string, unknown>),
            ...droppedCols,
          }),
          ...(Object.keys(droppedCols).length > 0 ? { droppedFields: Object.keys(droppedCols) } : {}),
        });
        return;
      }
    }

    if (error) {
      const without021 = { ...updates };
      delete without021.timezone;
      delete without021.proactive_opt_in;

      if (
        Object.keys(without021).length > 0 &&
        ('timezone' in updates || 'proactive_opt_in' in updates)
      ) {
        const m021Fallback = await supabaseAdmin
          .from('users')
          .update({ ...without021, updated_at: new Date().toISOString() })
          .eq('id', req.appUser.id)
          .select('*')
          .single();

        if (!m021Fallback.error && m021Fallback.data) {
          res.json({
            user: toClientSafeAppUser({
              ...m021Fallback.data,
              ...(updates.timezone !== undefined ? { timezone: updates.timezone } : {}),
              ...(updates.proactive_opt_in !== undefined
                ? { proactive_opt_in: updates.proactive_opt_in }
                : {}),
            }),
          });
          return;
        }
      }

      const withoutNumericFont = { ...without021 };
      delete withoutNumericFont.chat_numeric_font;

      if (Object.keys(withoutNumericFont).length > 0 && 'chat_numeric_font' in updates) {
        const nfFallback = await supabaseAdmin
          .from('users')
          .update({ ...withoutNumericFont, updated_at: new Date().toISOString() })
          .eq('id', req.appUser.id)
          .select('*')
          .single();

        if (!nfFallback.error && nfFallback.data) {
          res.json({
            user: toClientSafeAppUser({
              ...nfFallback.data,
              ...(updates.chat_numeric_font !== undefined
                ? { chat_numeric_font: updates.chat_numeric_font }
                : {}),
            }),
          });
          return;
        }
      }

      const v7Updates = { ...withoutNumericFont };
      delete v7Updates.default_astrology_mode;

      if (Object.keys(v7Updates).length > 0) {
        const v7Fallback = await supabaseAdmin
          .from('users')
          .update({ ...v7Updates, updated_at: new Date().toISOString() })
          .eq('id', req.appUser.id)
          .select('*')
          .single();

        if (!v7Fallback.error && v7Fallback.data) {
          res.json({
            user: toClientSafeAppUser({
              ...v7Fallback.data,
              ...(default_astrology_mode ? { default_astrology_mode } : {}),
              ...(updates.chat_numeric_font !== undefined
                ? { chat_numeric_font: updates.chat_numeric_font }
                : {}),
            }),
          });
          return;
        }
      }

      const v2Updates = { ...v7Updates };
      delete v2Updates.suggestions_auto_expand;

      if (Object.keys(v2Updates).length > 0) {
        const v2Fallback = await supabaseAdmin
          .from('users')
          .update({ ...v2Updates, updated_at: new Date().toISOString() })
          .eq('id', req.appUser.id)
          .select('*')
          .single();

        if (!v2Fallback.error && v2Fallback.data) {
          res.json({
            user: toClientSafeAppUser({
              ...v2Fallback.data,
              ...(typeof suggestions_auto_expand === 'boolean'
                ? { suggestions_auto_expand }
                : {}),
              ...(default_astrology_mode ? { default_astrology_mode } : {}),
              ...(updates.chat_numeric_font !== undefined
                ? { chat_numeric_font: updates.chat_numeric_font }
                : {}),
            }),
          });
          return;
        }
      }

      const baseUpdates = { ...v2Updates };
      delete baseUpdates.preferred_call_name;
      delete baseUpdates.chat_font_size;

      if (Object.keys(baseUpdates).length > 0) {
        const fallback = await supabaseAdmin
          .from('users')
          .update({ ...baseUpdates, updated_at: new Date().toISOString() })
          .eq('id', req.appUser.id)
          .select('*')
          .single();

        if (!fallback.error && fallback.data) {
          res.json({ user: toClientSafeAppUser(fallback.data as Record<string, unknown>) });
          return;
        }
      }

      if (
        Object.keys(updates).every(
          (k) =>
            k === 'suggestions_auto_expand' ||
            k === 'default_astrology_mode' ||
            k === 'chat_numeric_font' ||
            k === 'timezone' ||
            k === 'proactive_opt_in'
        )
      ) {
        res.json({
          user: toClientSafeAppUser({
            ...(req.appUser as unknown as Record<string, unknown>),
            ...(typeof suggestions_auto_expand === 'boolean' ? { suggestions_auto_expand } : {}),
            ...(default_astrology_mode ? { default_astrology_mode } : {}),
            ...(updates.chat_numeric_font !== undefined
              ? { chat_numeric_font: updates.chat_numeric_font }
              : {}),
            ...(updates.timezone !== undefined ? { timezone: updates.timezone } : {}),
            ...(updates.proactive_opt_in !== undefined
              ? { proactive_opt_in: updates.proactive_opt_in }
              : {}),
          }),
          persisted: false,
        });
        return;
      }

      res.status(500).json({ error: 'Failed to update preferences' });
      return;
    }

    res.json({ user: toClientSafeAppUser(data as Record<string, unknown>) });
  });

  // Clear forced password reset flag after invited old client sets new password
  app.post(
    '/api/app/me/password-completed',
    lazyRequireAuth,
    async (req: AuthenticatedRequest, res) => {
      const { getSupabaseAdmin } = await import('./lib/supabaseAdmin');
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin || !req.appUser) {
        res.status(503).json({ error: 'Backend unavailable' });
        return;
      }

      const { error } = await supabaseAdmin
        .from('users')
        .update({ must_change_password: false, updated_at: new Date().toISOString() })
        .eq('id', req.appUser.id);

      if (error) {
        res.status(500).json({ error: 'Failed to clear password requirement' });
        return;
      }

      await supabaseAdmin.auth.admin.updateUserById(req.appUser.id, {
        user_metadata: { must_change_password: false },
      });

      res.json({ ok: true });
    }
  );

  // Attach referral code post-OAuth if user signed up via referral link and doesn't already have referred_by
  app.post(
    '/api/app/referral/apply',
    lazyRequireAuth,
    async (req: AuthenticatedRequest, res) => {
      const { getSupabaseAdmin } = await import('./lib/supabaseAdmin');
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin || !req.appUser) {
        res.status(503).json({ error: 'Backend unavailable' });
        return;
      }

      if (req.appUser.referred_by) {
        res.json({ applied: false, reason: 'Referral already recorded' });
        return;
      }

      const rawCode =
        typeof req.body?.referralCode === 'string'
          ? req.body.referralCode.trim().toUpperCase()
          : '';
      if (!rawCode || rawCode === req.appUser.referral_code) {
        res.json({ applied: false, reason: 'Invalid referral code' });
        return;
      }

      const { data: referrer } = await supabaseAdmin
        .from('users')
        .select('id')
        .eq('referral_code', rawCode)
        .maybeSingle();

      if (!referrer || referrer.id === req.appUser.id) {
        res.json({ applied: false, reason: 'Referral code not found' });
        return;
      }

      await supabaseAdmin
        .from('users')
        .update({ referred_by: referrer.id })
        .eq('id', req.appUser.id);

      const { getPricingConfig } = await import('./services/platformSettings');
      const pricing = await getPricingConfig();

      await supabaseAdmin
        .from('referrals')
        .upsert(
          {
            referrer_id: referrer.id,
            referee_id: req.appUser.id,
            status: 'pending',
            reward_credits: pricing.referral_reward_credits,
          },
          { onConflict: 'referee_id' }
        );

      res.json({ applied: true });
    }
  );

  // Lazy-mounted feature routers (deferred module evaluation per isolate)
  app.use('/api/profiles', lazyRouter(() => import('./routes/profiles')));
  app.use('/api/chat', lazyRouter(() => import('./routes/chat')));
  app.use('/api/payments', lazyRouter(() => import('./routes/payments')));
  app.use('/api/radar', lazyRouter(() => import('./routes/radar')));
  app.use('/api/reports', lazyRouter(() => import('./routes/reports')));
  app.use('/api/instant-clarity', lazyRouter(() => import('./routes/instantClarity')));
  app.use('/api/store', lazyRouter(() => import('./routes/store')));
  app.use('/api/admin/store', lazyRouter(() => import('./routes/adminStore')));
  app.use('/api/admin/ci-exports', lazyRouter(() => import('./routes/adminCiExports')));
  app.use('/api/admin/instant-clarity', lazyRouter(() => import('./routes/adminInstantClarity')));
  app.use('/api/admin', lazyRouter(() => import('./routes/admin')));
  app.use('/api/apps', lazyRouter(() => import('./routes/apps')));
  app.use('/api/notes', lazyRouter(() => import('./routes/notes')));
  app.use('/api/favourites', lazyRouter(() => import('./routes/favourites')));
  app.use('/api/intelligence', lazyRouter(() => import('./routes/intelligence')));
  app.use('/api/time-tracker', lazyRouter(() => import('./routes/timeTracker')));
  app.use('/api/temporal-eval', lazyRouter(() => import('./routes/temporalEvaluation')));
  app.use('/api/knowledge', lazyRouter(() => import('./routes/knowledge')));
  app.use('/api/notifications', lazyRouter(() => import('./routes/notifications')));
  app.use('/api/account', lazyRouter(() => import('./routes/account')));
  app.use('/api/public/knowledge', lazyRouter(() => import('./routes/publicKnowledge')));

  app.get('/api/public/appearance', async (_req, res) => {
    try {
      const { getUiAppearanceConfig } = await import('./services/platformSettings');
      const cfg = await getUiAppearanceConfig();
      res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=120');
      res.json({ sidebar_theme: cfg.sidebar_theme });
    } catch {
      res.json({ sidebar_theme: 'dark_obsidian' });
    }
  });

  app.use(
    '/api/life-portrait',
    lazyRequireAuth,
    lazyRouter(() => import('./routes/lifePortrait'))
  );

  app.get('/api/blog/posts', async (_req, res) => {
    const { fetchSanityBlogPosts, isSanityConfigured } = await import('../lib/sanity');
    const posts = await fetchSanityBlogPosts();
    res.setHeader('Cache-Control', 'public, max-age=120, s-maxage=300, stale-while-revalidate=600');
    res.json({ sanityConfigured: isSanityConfigured(), posts });
  });

  app.use('/api/transits', lazyRouter(() => import('./routes/transits')));
  app.use('/api/interpretations', lazyRouter(() => import('./routes/interpretations')));

  app.get('/api/transits/today', lazyRequireAuth, async (_req, res) => {
    try {
      const { getOrFetchDailyTransits, isDailyTransitProviderConfigured } = await import(
        './services/dailyTransitsService'
      );
      const { configured, envKeyName } = await isDailyTransitProviderConfigured();
      if (!configured) {
        res.status(503).json({ error: `${envKeyName} not configured` });
        return;
      }
      const data = await getOrFetchDailyTransits();
      res.json(data);
    } catch (err) {
      logger.error('[api/transits/today] Failed to serve daily transits', { error: err });
      res.status(500).json({
        error: 'Failed to fetch daily transits',
      });
    }
  });

  // Business Support Contact Submission
  app.post('/api/app/support', lazyRequireAuth, async (req: AuthenticatedRequest, res) => {
    if (!req.appUser) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }

    const { name, email, category, subject, message } = req.body || {};
    const cleanSubject = typeof subject === 'string' ? subject.trim().slice(0, 140) : '';
    const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 4000) : '';
    const cleanCategory =
      typeof category === 'string' && category.trim()
        ? category.trim().slice(0, 60)
        : 'General Support';
    const fromName =
      typeof name === 'string' && name.trim()
        ? name.trim().slice(0, 100)
        : req.appUser.full_name || 'Member';
    const fromEmail =
      typeof email === 'string' && email.trim() ? email.trim().slice(0, 140) : req.appUser.email;

    if (!cleanSubject || !cleanMessage) {
      res.status(400).json({ error: 'Subject and message are required.' });
      return;
    }

    const { getSupabaseAdmin } = await import('./lib/supabaseAdmin');
    const supabaseAdmin = getSupabaseAdmin();
    let ticketId: string | null = null;
    if (supabaseAdmin) {
      try {
        const { data: insertedTicket } = await supabaseAdmin
          .from('support_tickets')
          .insert({
            user_id: req.appUser.id,
            from_name: fromName,
            from_email: fromEmail,
            category: cleanCategory,
            subject: cleanSubject,
            message: cleanMessage,
            status: 'open',
            priority: 'normal',
          })
          .select('id')
          .maybeSingle();
        if (insertedTicket?.id) {
          ticketId = insertedTicket.id;
        }
      } catch {
        // Non-fatal if migration 004 has not been executed yet
      }
    }

    const { sendSupportInquiryEmail } = await import('./services/email');
    const delivery = await sendSupportInquiryEmail({
      fromName,
      fromEmail,
      category: cleanCategory,
      subject: cleanSubject,
      message: cleanMessage,
      userId: req.appUser.id,
    });

    res.json({
      ok: true,
      ticketId,
      deliveredViaEmail: delivery.sent,
      message: delivery.sent
        ? 'Your support inquiry has been sent. Our team will respond via email shortly.'
        : 'Your support inquiry has been recorded by Cosmic Council concierge.',
    });
  });

  // Full User Data Export (Backup .json)
  app.get('/api/app/data/export', lazyRequireAuth, async (req: AuthenticatedRequest, res) => {
    const [{ getSupabaseAdmin }, { normalizeCouncilSlug }] = await Promise.all([
      import('./lib/supabaseAdmin'),
      import('../lib/vedicTypes'),
    ]);
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin || !req.appUser) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }

    const [profilesRes, convsRes, promptsRes, reportsRes] = await Promise.all([
      supabaseAdmin
        .from('profiles')
        .select(
          'id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, gender, relationship, profile_memory_summary, is_activated, created_at'
        )
        .eq('user_id', req.appUser.id)
        .order('created_at', { ascending: false }),
      supabaseAdmin
        .from('conversations')
        .select(
          'id, profile_id, title, mode_type, is_bookmarked, use_full_profile_memory, created_at, updated_at'
        )
        .eq('user_id', req.appUser.id)
        .order('updated_at', { ascending: false }),
      supabaseAdmin
        .from('custom_prompts')
        .select('id, title, prompt_text, created_at')
        .eq('user_id', req.appUser.id)
        .order('created_at', { ascending: false }),
      supabaseAdmin
        .from('report_orders')
        .select('id, profile_id, report_slug, status, final_markdown, created_at, completed_at')
        .eq('user_id', req.appUser.id)
        .order('created_at', { ascending: false }),
    ]);

    const convs = convsRes.data || [];
    const convIds = convs.map((c) => c.id);
    const messagesByConv: Record<string, Array<Record<string, unknown>>> = {};

    if (convIds.length > 0) {
      const { data: msgRows } = await supabaseAdmin
        .from('messages')
        .select(
          'conversation_id, role, content, expert_used, mode_used, output_format_used, language_used, is_starred, created_at'
        )
        .in('conversation_id', convIds)
        .order('created_at', { ascending: true });

      for (const m of msgRows || []) {
        const key = String(m.conversation_id);
        if (!messagesByConv[key]) messagesByConv[key] = [];
        messagesByConv[key].push(m);
      }
    }

    const exportBundle = {
      format: 'cosmic-council-backup-v1',
      exportedAt: new Date().toISOString(),
      preferences: {
        full_name: req.appUser.full_name,
        preferred_call_name: req.appUser.preferred_call_name ?? null,
        chat_font_size: req.appUser.chat_font_size ?? 'base',
        currency_pref: req.appUser.currency_pref,
        default_expert: normalizeCouncilSlug(req.appUser.default_expert),
        default_output: req.appUser.default_output,
        default_language: req.appUser.default_language,
        default_astrology_mode: req.appUser.default_astrology_mode ?? 'vedic',
      },
      profiles: profilesRes.data || [],
      customPrompts: promptsRes.data || [],
      conversations: convs.map((c) => ({
        ...c,
        messages: messagesByConv[c.id] || [],
      })),
      reports: reportsRes.data || [],
    };

    res.json(exportBundle);
  });

  // Restore / Import Data Backup (Profiles, Custom Prompts, Preferences)
  app.post('/api/app/data/import', lazyRequireAuth, async (req: AuthenticatedRequest, res) => {
    const [{ getSupabaseAdmin }, { normalizeCouncilSlug }] = await Promise.all([
      import('./lib/supabaseAdmin'),
      import('../lib/vedicTypes'),
    ]);
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin || !req.appUser) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }

    const payload = req.body;
    if (!payload || typeof payload !== 'object') {
      res.status(400).json({ error: 'Invalid backup JSON payload.' });
      return;
    }

    const { DEFAULT_MAX_PROFILES_PER_ACCOUNT, getPricingConfig } = await import(
      './services/platformSettings'
    );
    const pricing = await getPricingConfig();
    const maxProfiles = req.appUser.is_admin
      ? Number.POSITIVE_INFINITY
      : Math.max(1, Math.round(Number(pricing.max_profiles_per_account) || DEFAULT_MAX_PROFILES_PER_ACCOUNT));

    let importedProfiles = 0;
    let importedPrompts = 0;
    let updatedPreferences = false;

    if (payload.preferences && typeof payload.preferences === 'object') {
      const p = payload.preferences as Record<string, unknown>;
      const prefUpdates: Record<string, unknown> = {};
      if (typeof p.preferred_call_name === 'string') {
        prefUpdates.preferred_call_name = p.preferred_call_name.trim().slice(0, 60) || null;
      }
      if (['sm', 'base', 'lg'].includes(String(p.chat_font_size))) {
        prefUpdates.chat_font_size = p.chat_font_size;
      }
      if (['INR', 'USD', 'AED', 'EUR'].includes(String(p.currency_pref))) {
        prefUpdates.currency_pref = p.currency_pref;
      }
      if (typeof p.default_expert === 'string' && p.default_expert.trim()) {
        prefUpdates.default_expert = normalizeCouncilSlug(p.default_expert);
      }
      if (typeof p.default_output === 'string' && p.default_output.trim()) {
        prefUpdates.default_output = p.default_output.trim();
      }
      if (typeof p.default_language === 'string' && p.default_language.trim()) {
        prefUpdates.default_language = p.default_language.trim();
      }
      if (p.default_astrology_mode === 'vedic' || p.default_astrology_mode === 'western') {
        prefUpdates.default_astrology_mode = p.default_astrology_mode;
      }
      if (Object.keys(prefUpdates).length > 0) {
        await supabaseAdmin
          .from('users')
          .update({ ...prefUpdates, updated_at: new Date().toISOString() })
          .eq('id', req.appUser.id);
        updatedPreferences = true;
      }
    }

    if (Array.isArray(payload.profiles) && payload.profiles.length > 0) {
      const { data: existingProfs } = await supabaseAdmin
        .from('profiles')
        .select('name, birth_date, birth_time')
        .eq('user_id', req.appUser.id);

      const existingKeys = new Set(
        (existingProfs || []).map(
          (e) =>
            `${String(e.name).toLowerCase()}|${e.birth_date}|${String(e.birth_time).slice(0, 5)}`
        )
      );
      let currentCount = (existingProfs || []).length;

      for (const raw of payload.profiles) {
        if (currentCount >= maxProfiles) break;
        if (!raw || typeof raw !== 'object') continue;
        const r = raw as Record<string, unknown>;
        const name = typeof r.name === 'string' ? r.name.trim() : '';
        const birthDate = typeof r.birth_date === 'string' ? r.birth_date.trim() : '';
        const birthTime = typeof r.birth_time === 'string' ? r.birth_time.trim() : '';
        const birthCity = typeof r.birth_city === 'string' ? r.birth_city.trim() : '';
        const birthCountry = typeof r.birth_country === 'string' ? r.birth_country.trim() : '';
        if (!name || !birthDate || !birthTime || !birthCity || !birthCountry) continue;

        const key = `${name.toLowerCase()}|${birthDate}|${birthTime.slice(0, 5)}`;
        if (existingKeys.has(key)) continue;

        const { error: insErr } = await supabaseAdmin.from('profiles').insert({
          user_id: req.appUser.id,
          name: name.slice(0, 100),
          short_name:
            typeof r.short_name === 'string' ? r.short_name.trim().slice(0, 40) || null : null,
          is_default: false,
          birth_date: birthDate,
          birth_time: birthTime,
          birth_city: birthCity,
          birth_state: typeof r.birth_state === 'string' ? r.birth_state : null,
          birth_country: birthCountry,
          latitude: Number.isFinite(Number(r.latitude)) ? Number(r.latitude) : 0,
          longitude: Number.isFinite(Number(r.longitude)) ? Number(r.longitude) : 0,
          timezone_offset: Number.isFinite(Number(r.timezone_offset))
            ? Number(r.timezone_offset)
            : 5.5,
          gender: typeof r.gender === 'string' ? r.gender : null,
          relationship: typeof r.relationship === 'string' ? r.relationship : null,
          is_activated: false,
        });
        if (!insErr) {
          existingKeys.add(key);
          currentCount += 1;
          importedProfiles += 1;
        }
      }
    }

    if (Array.isArray(payload.customPrompts) && payload.customPrompts.length > 0) {
      const { data: existingPrompts } = await supabaseAdmin
        .from('custom_prompts')
        .select('title')
        .eq('user_id', req.appUser.id);

      const promptTitles = new Set(
        (existingPrompts || []).map((p) => String(p.title).toLowerCase())
      );
      let promptCount = (existingPrompts || []).length;

      for (const raw of payload.customPrompts) {
        if (promptCount >= 10) break;
        if (!raw || typeof raw !== 'object') continue;
        const p = raw as Record<string, unknown>;
        const title = typeof p.title === 'string' ? p.title.trim().slice(0, 80) : '';
        const promptText =
          typeof p.prompt_text === 'string' ? p.prompt_text.trim().slice(0, 4000) : '';
        if (!title || !promptText || promptTitles.has(title.toLowerCase())) continue;

        const { error: pErr } = await supabaseAdmin.from('custom_prompts').insert({
          user_id: req.appUser.id,
          title,
          prompt_text: promptText,
        });
        if (!pErr) {
          promptTitles.add(title.toLowerCase());
          promptCount += 1;
          importedPrompts += 1;
        }
      }
    }

    res.json({
      ok: true,
      importedProfiles,
      importedPrompts,
      updatedPreferences,
    });
  });

  // Fast 404 for unmatched /api/* routes (prevents SPA fallback & avoids unhandled noise)
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Sanitized API error handler (suppresses Express finalhandler raw stack dumps)
  app.use('/api', (err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    logger.error('[express] Unhandled API error', {
      method: req.method,
      path: req.path,
      error: err,
    });
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
