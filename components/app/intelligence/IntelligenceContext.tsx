import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../AuthContext';
import {
  getPreviewLineage,
  getPreviewSlice,
  getPreviewSummary,
  PREVIEW_INTELLIGENCE_PROFILES,
} from './intelligencePreviewFixture';
import type {
  ChartIntelligenceHouseFrame,
  ChartIntelligenceSliceKey,
  IntelligenceProfileMeta,
  IntelligenceSliceResponse,
  IntelligenceSummaryResponse,
  LabProviderDiffReportClient,
  LineageInspectionPayloadClient,
} from './intelligenceTypes';

interface IntelligenceContextValue {
  profiles: IntelligenceProfileMeta[];
  activeProfileId: string;
  setActiveProfileId: (id: string) => void;
  targetDate: string;
  setTargetDate: (dateIso: string) => void;
  houseFrame: ChartIntelligenceHouseFrame;
  setHouseFrame: (frame: ChartIntelligenceHouseFrame) => void;
  isLabMode: boolean;
  setIsLabMode: (enabled: boolean) => void;
  canUseLabMode: boolean;
  isPreviewMode: boolean;
  loadingProfiles: boolean;
  loadingSummary: boolean;
  loadingSlice: boolean;
  refreshing: boolean;
  error: string | null;
  profilesError: string | null;
  summaryError: string | null;
  getSliceError: (sliceKey: ChartIntelligenceSliceKey) => string | null;
  summary: IntelligenceSummaryResponse | null;
  getCachedSlice: (sliceKey: ChartIntelligenceSliceKey) => IntelligenceSliceResponse | null;
  loadSlice: (sliceKey: ChartIntelligenceSliceKey, force?: boolean) => Promise<void>;
  retryProfiles: () => Promise<void>;
  retrySummary: () => Promise<void>;
  retrySlice: (sliceKey: ChartIntelligenceSliceKey) => Promise<void>;
  refreshSnapshot: () => Promise<void>;
  activeInspectorRef: string | null;
  inspectorOpen: boolean;
  inspectorLoading: boolean;
  inspectorError: string | null;
  inspectorData: LineageInspectionPayloadClient | null;
  openInspector: (entityRef: string) => void;
  closeInspector: () => void;
  runLabProviderDiff: () => Promise<LabProviderDiffReportClient | null>;
  acquireTransits: () => Promise<{
    ok: boolean;
    ephemerisStatus?: string;
    message?: string;
  }>;
  comparedEntities: string[];
  setComparedEntities: (refs: string[]) => void;
  toggleComparedEntity: (entityRef: string) => void;
  clearComparedEntities: () => void;
  focusedHouse: number | null;
  setFocusedHouse: (houseNumber: number | null) => void;
  focusedDomain: string | null;
  setFocusedDomain: (domainId: string | null) => void;
  timeHorizonPreset: 'current' | '1y' | '5y' | 'full_md';
  setTimeHorizonPreset: (preset: 'current' | '1y' | '5y' | 'full_md') => void;
  fontSizeMode: 'small' | 'medium' | 'large';
  setFontSize: (mode: 'small' | 'medium' | 'large') => void;
  isWorkstationMode: boolean;
  setIsWorkstationMode: (val: boolean) => void;
}

const IntelligenceContext = createContext<IntelligenceContextValue | undefined>(undefined);

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export const IntelligenceProvider: React.FC<{
  initialProfileId?: string;
  children: React.ReactNode;
}> = ({ initialProfileId, children }) => {
  const { appUser, isPreviewMode, getAccessToken } = useAuth();
  const canUseLabMode = Boolean(appUser?.is_admin && !isPreviewMode);

  const [profiles, setProfiles] = useState<IntelligenceProfileMeta[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>(initialProfileId || '');
  const [targetDate, setTargetDate] = useState<string>(getTodayIso);
  const [houseFrame, setHouseFrame] = useState<ChartIntelligenceHouseFrame>('whole_sign');
  const [isLabModeState, setIsLabModeState] = useState<boolean>(false);

  const [loadingProfiles, setLoadingProfiles] = useState<boolean>(true);
  const [loadingSummary, setLoadingSummary] = useState<boolean>(false);
  const [loadingSlice, setLoadingSlice] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [profilesError, setProfilesError] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [sliceErrors, setSliceErrors] = useState<Record<string, string | null>>({});
  const [summary, setSummary] = useState<IntelligenceSummaryResponse | null>(null);

  // Client-side Map cache keyed by `${profileId}:${sliceKey}:${targetDate}:${houseFrame}:${isLabMode}`
  const sliceCacheRef = useRef<Map<string, IntelligenceSliceResponse>>(new Map());
  const [cacheVersion, setCacheVersion] = useState<number>(0);
  const profilesRef = useRef<IntelligenceProfileMeta[]>([]);
  const inFlightSummaryRef = useRef<Map<string, Promise<void>>>(new Map());
  const inFlightSliceRef = useRef<Map<string, Promise<void>>>(new Map());

  useEffect(() => {
    profilesRef.current = profiles;
  }, [profiles]);

  // Shared comparative & focal state preserved across workspace switches
  const [comparedEntities, setComparedEntitiesState] = useState<string[]>([]);
  const [focusedHouse, setFocusedHouse] = useState<number | null>(null);
  const [focusedDomain, setFocusedDomain] = useState<string | null>(null);
  const [timeHorizonPreset, setTimeHorizonPreset] = useState<'current' | '1y' | '5y' | 'full_md'>('current');
  const [fontSizeMode, setFontSizeModeState] = useState<'small' | 'medium' | 'large'>(() => {
    if (typeof window === 'undefined') return 'small';
    try {
      const saved = localStorage.getItem('cc_ci_font_size');
      if (saved === 'small' || saved === 'medium' || saved === 'large') return saved;
    } catch {}
    return 'small';
  });

  const setFontSize = useCallback((mode: 'small' | 'medium' | 'large') => {
    setFontSizeModeState(mode);
    try {
      localStorage.setItem('cc_ci_font_size', mode);
    } catch {}
  }, []);

  const [isWorkstationMode, setIsWorkstationMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem('cc_ci_workstation_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('cc_ci_workstation_mode', String(isWorkstationMode));
    } catch {}
  }, [isWorkstationMode]);

  const prevProfileIdRef = useRef<string>(activeProfileId);

  const setComparedEntities = useCallback((refs: string[]) => {
    const clean = Array.from(new Set(refs.map((r) => r.trim()).filter(Boolean))).slice(0, 3);
    setComparedEntitiesState(clean);
  }, []);

  const toggleComparedEntity = useCallback((entityRef: string) => {
    const clean = entityRef.trim();
    if (!clean) return;
    setComparedEntitiesState((prev) => {
      if (prev.includes(clean)) {
        return prev.filter((item) => item !== clean);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), clean];
      }
      return [...prev, clean];
    });
  }, []);

  const clearComparedEntities = useCallback(() => {
    setComparedEntitiesState([]);
  }, []);

  // Clear stale summary and comparative focus when switching to a different profile
  useEffect(() => {
    setSummary((prev) => {
      if (!activeProfileId) return null;
      if (prev?.profile?.id && prev.profile.id !== activeProfileId) return null;
      return prev;
    });
    setSummaryError(null);
    setRefreshError(null);
    if (prevProfileIdRef.current !== activeProfileId) {
      prevProfileIdRef.current = activeProfileId;
      setComparedEntitiesState([]);
      setFocusedHouse(null);
      setFocusedDomain(null);
    }
  }, [activeProfileId]);

  // Contextual Inspector state
  const [activeInspectorRef, setActiveInspectorRef] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [inspectorLoading, setInspectorLoading] = useState<boolean>(false);
  const [inspectorError, setInspectorError] = useState<string | null>(null);
  const [inspectorData, setInspectorData] = useState<LineageInspectionPayloadClient | null>(null);

  const isLabMode = canUseLabMode && isLabModeState;

  const setIsLabMode = useCallback(
    (enabled: boolean) => {
      if (!canUseLabMode) {
        setIsLabModeState(false);
        return;
      }
      setIsLabModeState(enabled);
    },
    [canUseLabMode]
  );

  // Sync external initialProfileId if provided
  useEffect(() => {
    if (initialProfileId && profiles.some((p) => p.id === initialProfileId)) {
      setActiveProfileId(initialProfileId);
    }
  }, [initialProfileId, profiles]);

  // 1. Load Profile List
  const loadProfiles = useCallback(async () => {
    setLoadingProfiles(true);
    if (isPreviewMode) {
      setProfiles(PREVIEW_INTELLIGENCE_PROFILES);
      setActiveProfileId((prev) =>
        prev && PREVIEW_INTELLIGENCE_PROFILES.some((p) => p.id === prev)
          ? prev
          : PREVIEW_INTELLIGENCE_PROFILES[0]?.id || ''
      );
      setProfilesError(null);
      setLoadingProfiles(false);
      return;
    }

    try {
      const token = await getAccessToken();
      if (!token) {
        setLoadingProfiles(false);
        return;
      }
      const res = await fetch('/api/intelligence/profiles', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setProfilesError(json.error || `Unable to load profiles for Chart Intelligence (${res.status}).`);
        setLoadingProfiles(false);
        return;
      }
      const list = (json.profiles || []) as IntelligenceProfileMeta[];
      setProfiles(list);
      const preferred =
        (initialProfileId && list.some((p) => p.id === initialProfileId) && initialProfileId) ||
        json.defaultProfileId ||
        list[0]?.id ||
        '';
      setActiveProfileId(preferred);
      setProfilesError(null);
    } catch {
      setProfilesError('Network error loading Chart Intelligence profiles.');
    } finally {
      setLoadingProfiles(false);
    }
  }, [getAccessToken, initialProfileId, isPreviewMode]);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  // 2. Load Summary whenever profile / date / houseFrame / labMode changes
  const fetchSummary = useCallback(async () => {
    if (!activeProfileId) return;
    const currentProfile = profilesRef.current.find((p) => p.id === activeProfileId);

    if (isPreviewMode && currentProfile) {
      setSummary(getPreviewSummary(currentProfile, targetDate, houseFrame));
      setSummaryError(null);
      return;
    }

    const summaryKey = `${activeProfileId}:${targetDate}:${houseFrame}:${isLabMode}`;
    const existingFlight = inFlightSummaryRef.current.get(summaryKey);
    if (existingFlight) return existingFlight;

    const task = (async () => {
      setLoadingSummary(true);
      setSummaryError(null);
      try {
        const token = await getAccessToken();
        if (!token) return;
        const labQuery = isLabMode ? '&labMode=true' : '';
        const res = await fetch(
          `/api/intelligence/profiles/${activeProfileId}/summary?targetDateIso=${encodeURIComponent(
            targetDate
          )}&houseFrame=${encodeURIComponent(houseFrame)}${labQuery}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setSummaryError(json.error || `Unable to load analytical summary (${res.status}).`);
        } else {
          setSummary(json as IntelligenceSummaryResponse);
          setSummaryError(null);
        }
      } catch {
        setSummaryError('Network error loading analytical summary.');
      } finally {
        setLoadingSummary(false);
      }
    })().finally(() => {
      inFlightSummaryRef.current.delete(summaryKey);
    });

    inFlightSummaryRef.current.set(summaryKey, task);
    return task;
  }, [activeProfileId, getAccessToken, houseFrame, isLabMode, isPreviewMode, targetDate]);

  useEffect(() => {
    void fetchSummary();
  }, [fetchSummary]);

  const makeCacheKey = useCallback(
    (sliceKey: ChartIntelligenceSliceKey) =>
      `${activeProfileId}:${sliceKey}:${targetDate}:${houseFrame}:${isLabMode}`,
    [activeProfileId, houseFrame, isLabMode, targetDate]
  );

  const getCachedSlice = useCallback(
    (sliceKey: ChartIntelligenceSliceKey): IntelligenceSliceResponse | null => {
      if (!activeProfileId) return null;
      const key = makeCacheKey(sliceKey);
      return sliceCacheRef.current.get(key) ?? null;
    },
    // cacheVersion ensures consumers re-read cleanly on cache updates
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeProfileId, makeCacheKey, cacheVersion]
  );

  const getSliceError = useCallback(
    (sliceKey: ChartIntelligenceSliceKey): string | null => {
      if (!activeProfileId) return null;
      const key = makeCacheKey(sliceKey);
      return sliceErrors[key] ?? null;
    },
    [activeProfileId, makeCacheKey, sliceErrors]
  );

  const loadSlice = useCallback(
    async (sliceKey: ChartIntelligenceSliceKey, force = false) => {
      if (!activeProfileId) return;
      const key = makeCacheKey(sliceKey);
      if (!force && sliceCacheRef.current.has(key)) return;
      if (force) {
        sliceCacheRef.current.delete(key);
        setCacheVersion((v) => v + 1);
      }

      const existingFlight = inFlightSliceRef.current.get(key);
      if (existingFlight) return existingFlight;

      const currentProfile = profilesRef.current.find((p) => p.id === activeProfileId);
      if (isPreviewMode && currentProfile) {
        const previewSlice = getPreviewSlice(currentProfile, sliceKey, houseFrame, targetDate);
        sliceCacheRef.current.set(key, previewSlice);
        setCacheVersion((v) => v + 1);
        setSliceErrors((prev) => ({ ...prev, [key]: null }));
        return;
      }

      const task = (async () => {
        setLoadingSlice(true);
        setSliceErrors((prev) => ({ ...prev, [key]: null }));
        try {
          const token = await getAccessToken();
          if (!token) return;
          const labQuery = isLabMode ? '&labMode=true' : '';
          const res = await fetch(
            `/api/intelligence/profiles/${activeProfileId}/slice/${sliceKey}?houseFrame=${encodeURIComponent(
              houseFrame
            )}&targetDateIso=${encodeURIComponent(targetDate)}${labQuery}`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            setSliceErrors((prev) => ({
              ...prev,
              [key]: json.error || `Unable to load ${sliceKey} analytical slice (${res.status}).`,
            }));
          } else {
            sliceCacheRef.current.set(key, json as IntelligenceSliceResponse);
            setCacheVersion((v) => v + 1);
            setSliceErrors((prev) => ({ ...prev, [key]: null }));
          }
        } catch {
          setSliceErrors((prev) => ({ ...prev, [key]: 'Network error loading analytical view.' }));
        } finally {
          setLoadingSlice(false);
        }
      })().finally(() => {
        inFlightSliceRef.current.delete(key);
      });

      inFlightSliceRef.current.set(key, task);
      return task;
    },
    [activeProfileId, getAccessToken, houseFrame, isLabMode, isPreviewMode, makeCacheKey, targetDate]
  );

  const retryProfiles = useCallback(async () => {
    await loadProfiles();
  }, [loadProfiles]);

  const retrySummary = useCallback(async () => {
    await fetchSummary();
  }, [fetchSummary]);

  const retrySlice = useCallback(
    async (sliceKey: ChartIntelligenceSliceKey) => {
      await loadSlice(sliceKey, true);
    },
    [loadSlice]
  );

  const refreshSnapshot = useCallback(async () => {
    if (!activeProfileId || isPreviewMode) return;
    setRefreshing(true);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(`/api/intelligence/profiles/${activeProfileId}/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetDateIso: targetDate,
          labMode: isLabMode,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        // Clear cached slices for this profile
        for (const key of Array.from(sliceCacheRef.current.keys())) {
          if (key.startsWith(`${activeProfileId}:`)) {
            sliceCacheRef.current.delete(key);
          }
        }
        setSliceErrors({});
        setCacheVersion((v) => v + 1);
        setSummary(json as IntelligenceSummaryResponse);
        setSummaryError(null);
        setRefreshError(null);
      } else {
        setRefreshError(json.error || 'Failed to recompute Chart Intelligence snapshot.');
      }
    } catch {
      setRefreshError('Network error recomputing snapshot.');
    } finally {
      setRefreshing(false);
    }
  }, [activeProfileId, getAccessToken, isLabMode, isPreviewMode, targetDate]);

  const openInspector = useCallback(
    async (entityRef: string) => {
      if (!activeProfileId || !entityRef) return;
      setActiveInspectorRef(entityRef);
      setInspectorOpen(true);
      setInspectorError(null);

      if (isPreviewMode) {
        setInspectorLoading(false);
        setInspectorData(getPreviewLineage(entityRef, houseFrame));
        return;
      }

      setInspectorLoading(true);
      setInspectorData(null);
      try {
        const token = await getAccessToken();
        if (!token) return;
        const labQuery = isLabMode ? '&labMode=true' : '';
        const res = await fetch(
          `/api/intelligence/profiles/${activeProfileId}/lineage?entityRef=${encodeURIComponent(
            entityRef
          )}&targetDateIso=${encodeURIComponent(targetDate)}${labQuery}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setInspectorError(json.error || 'Unable to resolve lineage for this element.');
        } else {
          setInspectorData(json.lineage as LineageInspectionPayloadClient);
        }
      } catch {
        setInspectorError('Network error loading entity lineage.');
      } finally {
        setInspectorLoading(false);
      }
    },
    [activeProfileId, getAccessToken, houseFrame, isLabMode, isPreviewMode, targetDate]
  );

  const closeInspector = useCallback(() => {
    setInspectorOpen(false);
  }, []);

  const runLabProviderDiff = useCallback(async (): Promise<LabProviderDiffReportClient | null> => {
    if (!canUseLabMode || isPreviewMode || !activeProfileId) {
      return null;
    }
    const token = await getAccessToken();
    if (!token) {
      throw new Error('Authentication token required for admin provider diff.');
    }
    const res = await fetch(
      `/api/intelligence/profiles/${activeProfileId}/lab/provider-diff`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ targetDateIso: targetDate }),
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json.error || 'Failed to compute cross-provider diff.');
    }
    return json as LabProviderDiffReportClient;
  }, [activeProfileId, canUseLabMode, getAccessToken, isPreviewMode, targetDate]);

  const acquireTransits = useCallback(async (): Promise<{
    ok: boolean;
    ephemerisStatus?: string;
    message?: string;
  }> => {
    if (!activeProfileId) {
      return { ok: false, message: 'No active chart profile selected.' };
    }
    if (isPreviewMode) {
      return {
        ok: false,
        ephemerisStatus: 'preview_static',
        message: 'Preview mode uses deterministic static Gochar positions. Sign in to acquire live sky ephemeris transits.',
      };
    }
    try {
      const token = await getAccessToken();
      if (!token) {
        return { ok: false, message: 'Authentication token required to acquire sky transits.' };
      }
      const res = await fetch(`/api/intelligence/profiles/${activeProfileId}/transits/acquire`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          targetDateIso: targetDate,
          labMode: isLabMode,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          message: json.error || `Unable to acquire transit ephemeris (${res.status}).`,
        };
      }
      for (const key of Array.from(sliceCacheRef.current.keys())) {
        if (
          key.startsWith(`${activeProfileId}:temporal:`) ||
          key.startsWith(`${activeProfileId}:domains:`)
        ) {
          sliceCacheRef.current.delete(key);
        }
      }
      setCacheVersion((v) => v + 1);
      await loadSlice('temporal', true);
      const status = String(json.ephemerisStatus || 'offline_ephemeris_unavailable');
      return {
        ok: true,
        ephemerisStatus: status,
        message:
          status === 'live_acquired'
            ? `Live sky transits acquired and synchronized for ${targetDate}.`
            : `Computed using deterministic offline Meeus/Swiss fallback ephemeris for ${targetDate}.`,
      };
    } catch {
      return { ok: false, message: 'Network error acquiring sky transits.' };
    }
  }, [activeProfileId, getAccessToken, isLabMode, isPreviewMode, loadSlice, targetDate]);

  const combinedError = profilesError || summaryError || refreshError;

  const value = useMemo<IntelligenceContextValue>(
    () => ({
      profiles,
      activeProfileId,
      setActiveProfileId,
      targetDate,
      setTargetDate,
      houseFrame,
      setHouseFrame,
      isLabMode,
      setIsLabMode,
      canUseLabMode,
      isPreviewMode,
      loadingProfiles,
      loadingSummary,
      loadingSlice,
      refreshing,
      error: combinedError,
      profilesError,
      summaryError,
      getSliceError,
      summary,
      getCachedSlice,
      loadSlice,
      retryProfiles,
      retrySummary,
      retrySlice,
      refreshSnapshot,
      activeInspectorRef,
      inspectorOpen,
      inspectorLoading,
      inspectorError,
      inspectorData,
      openInspector,
      closeInspector,
      runLabProviderDiff,
      acquireTransits,
      comparedEntities,
      setComparedEntities,
      toggleComparedEntity,
      clearComparedEntities,
      focusedHouse,
      setFocusedHouse,
      focusedDomain,
      setFocusedDomain,
      timeHorizonPreset,
      setTimeHorizonPreset,
      fontSizeMode,
      setFontSize,
      isWorkstationMode,
      setIsWorkstationMode,
    }),
    [
      profiles,
      activeProfileId,
      targetDate,
      houseFrame,
      isLabMode,
      setIsLabMode,
      canUseLabMode,
      isPreviewMode,
      loadingProfiles,
      loadingSummary,
      loadingSlice,
      refreshing,
      combinedError,
      profilesError,
      summaryError,
      getSliceError,
      summary,
      getCachedSlice,
      loadSlice,
      retryProfiles,
      retrySummary,
      retrySlice,
      refreshSnapshot,
      activeInspectorRef,
      inspectorOpen,
      inspectorLoading,
      inspectorError,
      inspectorData,
      openInspector,
      closeInspector,
      runLabProviderDiff,
      acquireTransits,
      comparedEntities,
      setComparedEntities,
      toggleComparedEntity,
      clearComparedEntities,
      focusedHouse,
      focusedDomain,
      timeHorizonPreset,
      fontSizeMode,
      setFontSize,
      isWorkstationMode,
      setIsWorkstationMode,
    ]
  );

  return <IntelligenceContext.Provider value={value}>{children}</IntelligenceContext.Provider>;
};

export const useIntelligence = (): IntelligenceContextValue => {
  const ctx = useContext(IntelligenceContext);
  if (!ctx) {
    throw new Error('useIntelligence must be used inside IntelligenceProvider');
  }
  return ctx;
};

export const useOptionalIntelligence = (): IntelligenceContextValue | null => {
  return useContext(IntelligenceContext);
};
