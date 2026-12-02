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
  summary: IntelligenceSummaryResponse | null;
  getCachedSlice: (sliceKey: ChartIntelligenceSliceKey) => IntelligenceSliceResponse | null;
  loadSlice: (sliceKey: ChartIntelligenceSliceKey) => Promise<void>;
  refreshSnapshot: () => Promise<void>;
  activeInspectorRef: string | null;
  inspectorOpen: boolean;
  inspectorLoading: boolean;
  inspectorError: string | null;
  inspectorData: LineageInspectionPayloadClient | null;
  openInspector: (entityRef: string) => void;
  closeInspector: () => void;
  runLabProviderDiff: () => Promise<LabProviderDiffReportClient | null>;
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
  const [error, setError] = useState<string | null>(null);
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
  useEffect(() => {
    let active = true;
    const loadProfiles = async () => {
      setLoadingProfiles(true);
      if (isPreviewMode) {
        if (!active) return;
        setProfiles(PREVIEW_INTELLIGENCE_PROFILES);
        setActiveProfileId((prev) =>
          prev && PREVIEW_INTELLIGENCE_PROFILES.some((p) => p.id === prev)
            ? prev
            : PREVIEW_INTELLIGENCE_PROFILES[0]?.id || ''
        );
        setError(null);
        setLoadingProfiles(false);
        return;
      }

      try {
        const token = await getAccessToken();
        if (!token) {
          if (active) setLoadingProfiles(false);
          return;
        }
        const res = await fetch('/api/intelligence/profiles', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setError(json.error || 'Unable to load profiles for Chart Intelligence.');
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
        setError(null);
      } catch {
        if (active) setError('Network error loading Chart Intelligence profiles.');
      } finally {
        if (active) setLoadingProfiles(false);
      }
    };

    void loadProfiles();
    return () => {
      active = false;
    };
  }, [getAccessToken, initialProfileId, isPreviewMode]);

  // 2. Load Summary whenever profile / date / labMode changes
  const fetchSummary = useCallback(async () => {
    if (!activeProfileId) return;
    const currentProfile = profilesRef.current.find((p) => p.id === activeProfileId);

    if (isPreviewMode && currentProfile) {
      setSummary(getPreviewSummary(currentProfile, targetDate));
      setError(null);
      return;
    }

    const summaryKey = `${activeProfileId}:${targetDate}:${isLabMode}`;
    const existingFlight = inFlightSummaryRef.current.get(summaryKey);
    if (existingFlight) return existingFlight;

    const task = (async () => {
      setLoadingSummary(true);
      try {
        const token = await getAccessToken();
        if (!token) return;
        const labQuery = isLabMode ? '&labMode=true' : '';
        const res = await fetch(
          `/api/intelligence/profiles/${activeProfileId}/summary?targetDateIso=${encodeURIComponent(
            targetDate
          )}${labQuery}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(json.error || 'Unable to load analytical summary.');
        } else {
          setSummary(json as IntelligenceSummaryResponse);
          setError(null);
        }
      } catch {
        setError('Network error loading analytical summary.');
      } finally {
        setLoadingSummary(false);
      }
    })().finally(() => {
      inFlightSummaryRef.current.delete(summaryKey);
    });

    inFlightSummaryRef.current.set(summaryKey, task);
    return task;
  }, [activeProfileId, getAccessToken, isLabMode, isPreviewMode, targetDate]);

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

  const loadSlice = useCallback(
    async (sliceKey: ChartIntelligenceSliceKey) => {
      if (!activeProfileId) return;
      const key = makeCacheKey(sliceKey);
      if (sliceCacheRef.current.has(key)) return;

      const existingFlight = inFlightSliceRef.current.get(key);
      if (existingFlight) return existingFlight;

      const currentProfile = profilesRef.current.find((p) => p.id === activeProfileId);
      if (isPreviewMode && currentProfile) {
        const previewSlice = getPreviewSlice(currentProfile, sliceKey, houseFrame, targetDate);
        sliceCacheRef.current.set(key, previewSlice);
        setCacheVersion((v) => v + 1);
        return;
      }

      const task = (async () => {
        setLoadingSlice(true);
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
            setError(json.error || `Unable to load ${sliceKey} analytical slice.`);
          } else {
            sliceCacheRef.current.set(key, json as IntelligenceSliceResponse);
            setCacheVersion((v) => v + 1);
            setError(null);
          }
        } catch {
          setError('Network error loading analytical view.');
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
        setCacheVersion((v) => v + 1);
        setSummary(json as IntelligenceSummaryResponse);
        setError(null);
      } else {
        setError(json.error || 'Failed to recompute Chart Intelligence snapshot.');
      }
    } catch {
      setError('Network error recomputing snapshot.');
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
      error,
      summary,
      getCachedSlice,
      loadSlice,
      refreshSnapshot,
      activeInspectorRef,
      inspectorOpen,
      inspectorLoading,
      inspectorError,
      inspectorData,
      openInspector,
      closeInspector,
      runLabProviderDiff,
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
      error,
      summary,
      getCachedSlice,
      loadSlice,
      refreshSnapshot,
      activeInspectorRef,
      inspectorOpen,
      inspectorLoading,
      inspectorError,
      inspectorData,
      openInspector,
      closeInspector,
      runLabProviderDiff,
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
