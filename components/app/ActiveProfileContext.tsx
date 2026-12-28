import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import type { LifeContextData } from './chatTypes';
import { PREVIEW_PROFILES } from './previewFixtures';
import {
  normalizeStorageScope,
  readScopedString,
  removeScopedKey,
  writeScopedString,
} from '../../lib/scopedStorage';

export const ACTIVE_PROFILE_STORAGE_KEY = 'cc_active_profile_v1';

export interface ActiveProfileMeta {
  id: string;
  user_id?: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean;
  is_starred?: boolean;
  tags?: string[];
  birth_date?: string | null;
  birth_time?: string | null;
  birth_city?: string | null;
  birth_state?: string | null;
  birth_country?: string | null;
  current_city?: string | null;
  current_state?: string | null;
  current_country?: string | null;
  current_timezone_offset?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  timezone_offset?: number | null;
  gender?: string | null;
  relationship?: string | null;
  birth_chart_pdf_url?: string | null;
  is_activated?: boolean;
  activated_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  life_context_json?: LifeContextData | null;
  life_context_completeness?: number;
  natal_dossier_version?: number;
}

export interface ActiveProfileContextValue {
  profiles: ActiveProfileMeta[];
  activeProfile: ActiveProfileMeta | null;
  activeProfileId: string;
  setActiveProfileId: (id: string) => void;
  refreshProfiles: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

const ActiveProfileContext = createContext<ActiveProfileContextValue | undefined>(undefined);

function readStoredActiveProfileId(scope: string): string {
  return readScopedString(ACTIVE_PROFILE_STORAGE_KEY, scope) || '';
}

function writeStoredActiveProfileId(scope: string, id: string): void {
  if (id) {
    writeScopedString(ACTIVE_PROFILE_STORAGE_KEY, scope, id);
  } else {
    removeScopedKey(ACTIVE_PROFILE_STORAGE_KEY, scope);
  }
}

function pickBestDefaultProfileId(
  list: ActiveProfileMeta[],
  candidates: Array<string | null | undefined>
): string {
  if (list.length === 0) return '';
  for (const candidate of candidates) {
    if (candidate && list.some((p) => p.id === candidate)) {
      return candidate;
    }
  }
  const defaultProfile = list.find((p) => Boolean(p.is_default));
  if (defaultProfile) return defaultProfile.id;
  const activatedProfile = list.find((p) => Boolean(p.is_activated));
  if (activatedProfile) return activatedProfile.id;
  return list[0]?.id || '';
}

function mapPreviewProfiles(): ActiveProfileMeta[] {
  return PREVIEW_PROFILES.map((p) => ({
    id: p.id,
    user_id: 'preview-user',
    name: p.name,
    short_name: p.short_name ?? null,
    is_default: Boolean(p.is_default),
    is_starred: true,
    tags: ['Family'],
    birth_date: p.birth_date || '1992-08-14',
    birth_time: '09:15:00',
    birth_city: p.birth_city || 'Mumbai',
    birth_state: null,
    birth_country: p.birth_country || 'India',
    current_city: p.current_city ?? null,
    current_state: p.current_state ?? null,
    current_country: p.current_country ?? null,
    gender: 'male',
    relationship: p.relationship || 'Self',
    birth_chart_pdf_url: null,
    is_activated: Boolean(p.is_activated ?? true),
    activated_at: '2026-11-01T08:00:00.000Z',
    created_at: '2026-11-01T08:00:00.000Z',
    updated_at: '2026-11-01T08:00:00.000Z',
    life_context_json: p.life_context_json ?? null,
    life_context_completeness: p.life_context_completeness ?? 0,
    natal_dossier_version: p.natal_dossier_version ?? 1,
  }));
}

export const ActiveProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isLoading: authLoading, isPreviewMode, session, appUser, getAccessToken } = useAuth();
  const location = useLocation();

  const storageScope = normalizeStorageScope(appUser?.id || session?.user?.id, isPreviewMode);
  const storageScopeRef = useRef<string>(storageScope);
  storageScopeRef.current = storageScope;

  const [profiles, setProfiles] = useState<ActiveProfileMeta[]>(() =>
    isPreviewMode ? mapPreviewProfiles() : []
  );
  const [activeProfileIdState, setActiveProfileIdState] = useState<string>(() =>
    readStoredActiveProfileId(storageScope)
  );
  const [isLoading, setIsLoading] = useState<boolean>(!isPreviewMode);
  const [error, setError] = useState<string | null>(null);

  const activeProfileIdRef = useRef<string>(activeProfileIdState);
  activeProfileIdRef.current = activeProfileIdState;

  const lastUrlProfileIdRef = useRef<string | null>(null);
  const inFlightFetchRef = useRef<Promise<void> | null>(null);
  const loadedScopeKeyRef = useRef<string>('');

  const urlProfileId = useMemo(() => {
    const raw = new URLSearchParams(location.search).get('profileId');
    return raw ? raw.trim() : '';
  }, [location.search]);

  const applyResolvedList = useCallback(
    (list: ActiveProfileMeta[], explicitUrlId?: string) => {
      const currentScope = storageScopeRef.current;
      setProfiles(list);
      const nextId = pickBestDefaultProfileId(list, [
        explicitUrlId,
        readStoredActiveProfileId(currentScope),
        activeProfileIdRef.current,
      ]);
      setActiveProfileIdState(nextId);
      if (nextId) {
        writeStoredActiveProfileId(currentScope, nextId);
      }
    },
    []
  );

  const fetchProfiles = useCallback(
    async (force = false) => {
      if (isPreviewMode) {
        const previewList = mapPreviewProfiles();
        applyResolvedList(previewList, urlProfileId);
        setError(null);
        setIsLoading(false);
        loadedScopeKeyRef.current = 'preview';
        return;
      }

      if (authLoading) return;

      if (!session) {
        setProfiles([]);
        setActiveProfileIdState('');
        setError(null);
        setIsLoading(false);
        loadedScopeKeyRef.current = '';
        return;
      }

      const scopeKey = `auth:${appUser?.id || session.user.id}`;
      if (!force && loadedScopeKeyRef.current === scopeKey && profiles.length > 0) {
        return;
      }

      if (inFlightFetchRef.current) {
        return inFlightFetchRef.current;
      }

      const task = (async () => {
        setIsLoading(true);
        setError(null);
        try {
          const token = await getAccessToken();
          if (!token) {
            setIsLoading(false);
            return;
          }
          const res = await fetch('/api/profiles', {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            setError(data.error || `Failed to load profiles (${res.status}).`);
            return;
          }
          const list = Array.isArray(data.profiles)
            ? (data.profiles as ActiveProfileMeta[])
            : [];
          loadedScopeKeyRef.current = scopeKey;
          applyResolvedList(list, urlProfileId);
          setError(null);
        } catch {
          setError('Network error loading profiles.');
        } finally {
          setIsLoading(false);
        }
      })().finally(() => {
        inFlightFetchRef.current = null;
      });

      inFlightFetchRef.current = task;
      return task;
    },
    [
      appUser?.id,
      applyResolvedList,
      authLoading,
      getAccessToken,
      isPreviewMode,
      profiles.length,
      session,
      urlProfileId,
    ]
  );

  useEffect(() => {
    const scopeKey = isPreviewMode
      ? 'preview'
      : session
      ? `auth:${appUser?.id || session.user.id}`
      : 'anon';
    if (authLoading && !isPreviewMode) return;
    if (loadedScopeKeyRef.current === scopeKey) return;
    if (loadedScopeKeyRef.current && loadedScopeKeyRef.current !== scopeKey) {
      setProfiles(isPreviewMode ? mapPreviewProfiles() : []);
      setActiveProfileIdState(readStoredActiveProfileId(storageScope));
      lastUrlProfileIdRef.current = null;
    }
    void fetchProfiles(true);
  }, [appUser?.id, authLoading, fetchProfiles, isPreviewMode, session, storageScope]);

  // Respect explicit ?profileId= URL changes whenever valid in loaded profiles
  useEffect(() => {
    if (!urlProfileId) {
      lastUrlProfileIdRef.current = null;
      return;
    }
    if (profiles.length === 0) return;
    if (
      urlProfileId !== lastUrlProfileIdRef.current &&
      profiles.some((p) => p.id === urlProfileId)
    ) {
      lastUrlProfileIdRef.current = urlProfileId;
      if (activeProfileIdRef.current !== urlProfileId) {
        setActiveProfileIdState(urlProfileId);
        writeStoredActiveProfileId(storageScopeRef.current, urlProfileId);
      }
    }
  }, [profiles, urlProfileId]);

  const setActiveProfileId = useCallback(
    (id: string) => {
      const trimmed = id.trim();
      if (!trimmed) return;
      if (profiles.length > 0 && !profiles.some((p) => p.id === trimmed)) {
        return;
      }
      setActiveProfileIdState(trimmed);
      writeStoredActiveProfileId(storageScopeRef.current, trimmed);
    },
    [profiles]
  );

  const refreshProfiles = useCallback(async () => {
    await fetchProfiles(true);
  }, [fetchProfiles]);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileIdState) || null,
    [profiles, activeProfileIdState]
  );

  const value = useMemo<ActiveProfileContextValue>(
    () => ({
      profiles,
      activeProfile,
      activeProfileId: activeProfileIdState,
      setActiveProfileId,
      refreshProfiles,
      isLoading,
      error,
    }),
    [
      profiles,
      activeProfile,
      activeProfileIdState,
      setActiveProfileId,
      refreshProfiles,
      isLoading,
      error,
    ]
  );

  return <ActiveProfileContext.Provider value={value}>{children}</ActiveProfileContext.Provider>;
};

export function useActiveProfile(): ActiveProfileContextValue {
  const ctx = useContext(ActiveProfileContext);
  if (!ctx) {
    throw new Error('useActiveProfile must be used inside ActiveProfileProvider.');
  }
  return ctx;
}

export function useOptionalActiveProfile(): ActiveProfileContextValue | null {
  return useContext(ActiveProfileContext) ?? null;
}

export default ActiveProfileContext;
