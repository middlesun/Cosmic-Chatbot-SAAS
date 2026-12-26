import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import type { Session, User as SupabaseAuthUser } from '@supabase/supabase-js';
import {
  getSupabaseClient,
  isSupabaseClientConfigured,
  loadSupabasePublicConfig,
} from '../../lib/supabaseClient';
import { normalizeCouncilSlug } from '../../lib/vedicTypes';
import type { UserContextPreferences } from '../../lib/lifeContextSchema';
import { PREVIEW_APP_USER } from './previewFixtures';
import { clearAllAccountConsultationDrafts } from '../instantClarity/consultationDraftStorage';
import { readInitialDemoFlags } from '../../lib/demoMode';

export type AstrologyMode = 'vedic' | 'western';

export interface AppUser {
  id: string;
  email: string;
  full_name: string | null;
  tier: 'personal' | 'pro' | 'guru';
  credits_balance: number;
  currency_pref: 'INR' | 'USD' | 'AED' | 'EUR';
  default_expert: string;
  default_output: string;
  default_language: string;
  default_astrology_mode?: AstrologyMode | null;
  preferred_call_name?: string | null;
  chat_font_size?: 'sm' | 'base' | 'lg' | null;
  chat_numeric_font?: 'dm_sans' | 'inter' | 'plus_jakarta' | 'roboto' | 'cormorant' | 'jetbrains_mono' | null;
  suggestions_auto_expand?: boolean | null;
  default_reading_mode?: 'simple' | 'detailed' | null;
  user_context_preferences?: UserContextPreferences | null;
  timezone?: string | null;
  proactive_opt_in?: boolean | null;
  referral_code: string;
  referred_by: string | null;
  must_change_password: boolean;
  is_admin: boolean;
  account_status: 'active' | 'suspended';
  created_at: string;
}

export interface UserStats {
  savedProfiles: number;
  successfulReferrals: number;
}

export type AccountLoadState = 'loading' | 'ready' | 'stale' | 'unavailable';

export interface AuthContextValue {
  isConfigured: boolean;
  isLoading: boolean;
  accountLoadState: AccountLoadState;
  isPreviewMode: boolean;
  isForcedDemoMode?: boolean;
  isEmbeddedDemoMode?: boolean;
  session: Session | null;
  authUser: SupabaseAuthUser | null;
  appUser: AppUser | null;
  stats: UserStats;
  astrologyMode: AstrologyMode;
  setAstrologyMode: (mode: AstrologyMode) => void;
  isPasswordRecovery: boolean;
  error: string | null;
  refreshUser: () => Promise<void>;
  clearPasswordRecovery: () => void;
  enterPreviewMode: () => void;
  exitPreviewMode: () => void;
  signOut: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const REFERRAL_STORAGE_KEY = 'cc_pending_referral_code';
const PREVIEW_STORAGE_KEY = 'cc_ui_preview_mode';
const ASTROLOGY_MODE_STORAGE_KEY = 'cc_active_astrology_mode';

export const storePendingReferral = (code: string) => {
  if (code && code.trim()) {
    localStorage.setItem(REFERRAL_STORAGE_KEY, code.trim().toUpperCase());
  }
};

export const getPendingReferral = (): string | null =>
  localStorage.getItem(REFERRAL_STORAGE_KEY);

export const clearPendingReferral = () => {
  localStorage.removeItem(REFERRAL_STORAGE_KEY);
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initialDemoFlags] = useState(() => readInitialDemoFlags());
  const isForcedDemoMode = initialDemoFlags.isForcedDemoMode;
  const isEmbeddedDemoMode = initialDemoFlags.isEmbeddedDemoMode;

  const [isConfigured, setIsConfigured] = useState<boolean>(() =>
    isForcedDemoMode ? false : isSupabaseClientConfigured()
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => !isForcedDemoMode);
  const [previewRequested, setPreviewRequested] = useState<boolean>(() => {
    if (isForcedDemoMode) return true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('preview') === '1') {
      sessionStorage.setItem(PREVIEW_STORAGE_KEY, '1');
      return true;
    }
    return sessionStorage.getItem(PREVIEW_STORAGE_KEY) === '1';
  });
  const [session, setSession] = useState<Session | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [accountLoadState, setAccountLoadState] = useState<AccountLoadState>('loading');
  const [stats, setStats] = useState<UserStats>({ savedProfiles: 0, successfulReferrals: 0 });
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [astrologyModeState, setAstrologyModeState] = useState<AstrologyMode>(() => {
    if (isForcedDemoMode) return 'vedic';
    const saved = sessionStorage.getItem(ASTROLOGY_MODE_STORAGE_KEY);
    return saved === 'western' ? 'western' : 'vedic';
  });

  const inFlightFetchRef = useRef<{ token: string; promise: Promise<void> } | null>(null);
  const inFlightSessionRef = useRef<Promise<Session | null> | null>(null);
  const lastResolvedFetchRef = useRef<{ token: string; userId: string; at: number } | null>(null);
  const activeAuthUserIdRef = useRef<string | null>(null);
  const appUserRef = useRef<AppUser | null>(null);
  appUserRef.current = appUser;
  const isPreviewMode = isForcedDemoMode || (previewRequested && !session);

  const setAstrologyMode = useCallback(
    (mode: AstrologyMode) => {
      setAstrologyModeState(mode);
      if (!isForcedDemoMode) {
        sessionStorage.setItem(ASTROLOGY_MODE_STORAGE_KEY, mode);
      }
    },
    [isForcedDemoMode]
  );

  const enterPreviewMode = useCallback(() => {
    if (isForcedDemoMode) return;
    sessionStorage.setItem(PREVIEW_STORAGE_KEY, '1');
    setPreviewRequested(true);
  }, [isForcedDemoMode]);

  const exitPreviewMode = useCallback(() => {
    if (isForcedDemoMode) return;
    sessionStorage.removeItem(PREVIEW_STORAGE_KEY);
    setPreviewRequested(false);
  }, [isForcedDemoMode]);

  const readSessionCoalesced = useCallback(async (): Promise<Session | null> => {
    if (isForcedDemoMode) return null;
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    if (!inFlightSessionRef.current) {
      inFlightSessionRef.current = supabase.auth
        .getSession()
        .then(({ data }) => data.session ?? null)
        .finally(() => {
          inFlightSessionRef.current = null;
        });
    }
    return inFlightSessionRef.current;
  }, [isForcedDemoMode]);

  const fetchAppUser = useCallback(async (activeSession: Session | null, force = false) => {
    if (isForcedDemoMode) {
      setIsLoading(false);
      return;
    }
    const accessToken = activeSession?.access_token;
    const authUserId = activeSession?.user?.id || '';
    if (!accessToken) {
      inFlightFetchRef.current = null;
      lastResolvedFetchRef.current = null;
      activeAuthUserIdRef.current = null;
      setAppUser(null);
      setStats({ savedProfiles: 0, successfulReferrals: 0 });
      setAccountLoadState('unavailable');
      setError(null);
      setIsLoading(false);
      return;
    }

    // Account switch isolation: never show prior account's profile/balance during transition
    const switchingAccounts =
      Boolean(activeAuthUserIdRef.current && authUserId && activeAuthUserIdRef.current !== authUserId) ||
      Boolean(appUserRef.current?.id && authUserId && appUserRef.current.id !== authUserId);
    if (switchingAccounts) {
      lastResolvedFetchRef.current = null;
      inFlightFetchRef.current = null;
      setAppUser(null);
      setStats({ savedProfiles: 0, successfulReferrals: 0 });
      setAccountLoadState('loading');
    }
    if (authUserId) {
      activeAuthUserIdRef.current = authUserId;
    }

    if (!force && inFlightFetchRef.current?.token === accessToken) {
      return inFlightFetchRef.current.promise;
    }

    if (
      !force &&
      !switchingAccounts &&
      lastResolvedFetchRef.current &&
      lastResolvedFetchRef.current.token === accessToken &&
      lastResolvedFetchRef.current.userId === authUserId &&
      Date.now() - lastResolvedFetchRef.current.at < 3000
    ) {
      setAccountLoadState('ready');
      setIsLoading(false);
      return;
    }

    const canPreserveCurrentUser =
      !switchingAccounts &&
      Boolean(authUserId) &&
      appUserRef.current?.id === authUserId &&
      lastResolvedFetchRef.current?.userId === authUserId;
    if (!canPreserveCurrentUser) {
      setAccountLoadState('loading');
    }

    const promise = (async () => {
      try {
        const pendingRef = getPendingReferral();
        if (pendingRef) {
          await fetch('/api/app/referral/apply', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({ referralCode: pendingRef }),
          }).catch(() => null);
          clearPendingReferral();
        }

        const retryDelaysMs = [0, 800, 1800];
        let lastErrorMessage: string | null = null;
        let resolvedRes: Response | null = null;
        let authRejected = false;

        for (let attempt = 0; attempt < retryDelaysMs.length; attempt++) {
          if (retryDelaysMs[attempt] > 0) {
            await new Promise((r) => setTimeout(r, retryDelaysMs[attempt]));
          }
          // Abort retry if user signed out or switched accounts mid-flight
          if (activeAuthUserIdRef.current !== (authUserId || null)) {
            return;
          }
          try {
            const res = await fetch('/api/app/me', {
              headers: {
                Authorization: `Bearer ${accessToken}`,
              },
            });
            if (res.ok) {
              resolvedRes = res;
              break;
            }
            const body = await res.json().catch(() => ({}));
            lastErrorMessage = body.error || 'Unable to load account profile';
            if (res.status === 401 || res.status === 403 || res.status === 404) {
              authRejected = res.status === 401 || res.status === 403;
              break;
            }
          } catch {
            lastErrorMessage = 'Network error while connecting to Cosmic Council backend.';
          }
        }

        if (activeAuthUserIdRef.current !== (authUserId || null)) {
          return;
        }

        if (!resolvedRes) {
          setError(lastErrorMessage || 'Unable to load account profile');
          if (authRejected || !canPreserveCurrentUser) {
            setAppUser(null);
            setStats({ savedProfiles: 0, successfulReferrals: 0 });
            lastResolvedFetchRef.current = null;
            setAccountLoadState('unavailable');
          } else {
            // Preserve last known account-scoped data during transient outages
            setAccountLoadState('stale');
          }
        } else {
          const data = await resolvedRes.json();
          const hydratedUser = data.user
            ? {
                ...data.user,
                default_expert: normalizeCouncilSlug(data.user.default_expert),
              }
            : null;
          setAppUser(hydratedUser);
          setStats(data.stats || { savedProfiles: 0, successfulReferrals: 0 });
          setError(null);
          setAccountLoadState(hydratedUser ? 'ready' : 'unavailable');
          lastResolvedFetchRef.current = {
            token: accessToken,
            userId: hydratedUser?.id || authUserId,
            at: Date.now(),
          };
          if (!sessionStorage.getItem(ASTROLOGY_MODE_STORAGE_KEY) && data.user?.default_astrology_mode) {
            setAstrologyModeState(data.user.default_astrology_mode === 'western' ? 'western' : 'vedic');
          }
        }
      } catch {
        setError('Network error while connecting to Cosmic Council backend.');
        if (canPreserveCurrentUser) {
          setAccountLoadState('stale');
        } else {
          setAccountLoadState('unavailable');
        }
      } finally {
        if (inFlightFetchRef.current?.token === accessToken) {
          inFlightFetchRef.current = null;
        }
        setIsLoading(false);
      }
    })();

    inFlightFetchRef.current = { token: accessToken, promise };
    return promise;
  }, [isForcedDemoMode]);

  useEffect(() => {
    if (isForcedDemoMode) {
      return;
    }
    // Capture ?ref=CODE whenever user visits any /app/* route
    const params = new URLSearchParams(window.location.search);
    const refParam = params.get('ref');
    if (refParam) {
      storePendingReferral(refParam);
    }

    let mounted = true;
    let unsubscribe: (() => void) | null = null;
    let handledSessionByListener = false;

    const initAuth = async () => {
      if (!isSupabaseClientConfigured()) {
        const loaded = await loadSupabasePublicConfig();
        if (!mounted) return;
        setIsConfigured(loaded);
      }

      const supabase = getSupabaseClient();
      if (!supabase) {
        if (mounted) setIsLoading(false);
        return;
      }

      const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
        if (!mounted) return;
        handledSessionByListener = true;
        if (event === 'PASSWORD_RECOVERY') {
          setIsPasswordRecovery(true);
        }
        if (event === 'SIGNED_OUT') {
          clearAllAccountConsultationDrafts(lastResolvedFetchRef.current?.userId || null);
          lastResolvedFetchRef.current = null;
          inFlightFetchRef.current = null;
          activeAuthUserIdRef.current = null;
          setAppUser(null);
          setStats({ savedProfiles: 0, successfulReferrals: 0 });
          setAccountLoadState('unavailable');
        }
        if (nextSession && window.location.hash.includes('access_token=')) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        setSession(nextSession);

        // Background TOKEN_REFRESHED for the already-hydrated user only updates session token
        if (
          event === 'TOKEN_REFRESHED' &&
          nextSession?.user?.id &&
          lastResolvedFetchRef.current?.userId === nextSession.user.id
        ) {
          lastResolvedFetchRef.current = {
            token: nextSession.access_token,
            userId: nextSession.user.id,
            at: lastResolvedFetchRef.current.at,
          };
          return;
        }

        void fetchAppUser(nextSession);
      });
      unsubscribe = () => listener.subscription.unsubscribe();

      const initialSession = await readSessionCoalesced();
      if (!mounted) return;
      if (initialSession && window.location.hash.includes('access_token=')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      if (!handledSessionByListener || initialSession?.access_token !== lastResolvedFetchRef.current?.token) {
        setSession(initialSession);
        await fetchAppUser(initialSession);
      }
    };

    void initAuth();

    return () => {
      mounted = false;
      unsubscribe?.();
    };
  }, [fetchAppUser, isForcedDemoMode, readSessionCoalesced]);

  const refreshUser = useCallback(async () => {
    if (isForcedDemoMode) return;
    const activeSession = await readSessionCoalesced();
    setSession(activeSession);
    await fetchAppUser(activeSession, true);
  }, [fetchAppUser, isForcedDemoMode, readSessionCoalesced]);

  const signOut = useCallback(async () => {
    if (isForcedDemoMode) return;
    const signingOutUserId = lastResolvedFetchRef.current?.userId || appUser?.id || null;
    clearAllAccountConsultationDrafts(signingOutUserId);
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    inFlightFetchRef.current = null;
    inFlightSessionRef.current = null;
    lastResolvedFetchRef.current = null;
    activeAuthUserIdRef.current = null;
    sessionStorage.removeItem(PREVIEW_STORAGE_KEY);
    sessionStorage.removeItem(ASTROLOGY_MODE_STORAGE_KEY);
    setPreviewRequested(false);
    setSession(null);
    setAppUser(null);
    setStats({ savedProfiles: 0, successfulReferrals: 0 });
    setAccountLoadState('unavailable');
    setIsPasswordRecovery(false);
  }, [appUser?.id, isForcedDemoMode]);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    if (isForcedDemoMode) return null;
    const activeSession = await readSessionCoalesced();
    return activeSession?.access_token || null;
  }, [isForcedDemoMode, readSessionCoalesced]);

  const effectiveAppUser = isPreviewMode ? PREVIEW_APP_USER : appUser;
  const effectiveStats = isPreviewMode
    ? { savedProfiles: 1, successfulReferrals: 2 }
    : stats;

  const effectiveAccountLoadState: AccountLoadState = isPreviewMode
    ? 'ready'
    : accountLoadState;

  return (
    <AuthContext.Provider
      value={{
        isConfigured,
        isLoading,
        accountLoadState: effectiveAccountLoadState,
        isPreviewMode,
        isForcedDemoMode,
        isEmbeddedDemoMode,
        session: isForcedDemoMode ? null : session,
        authUser: isForcedDemoMode ? null : session?.user ?? null,
        appUser: effectiveAppUser,
        stats: effectiveStats,
        astrologyMode: astrologyModeState,
        setAstrologyMode,
        isPasswordRecovery: isForcedDemoMode ? false : isPasswordRecovery,
        error,
        refreshUser,
        clearPasswordRecovery: () => setIsPasswordRecovery(false),
        enterPreviewMode,
        exitPreviewMode,
        signOut,
        getAccessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useOptionalAuth = (): AuthContextValue | undefined => {
  return useContext(AuthContext);
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};
