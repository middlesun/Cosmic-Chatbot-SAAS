import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { useOptionalActiveProfile } from '../ActiveProfileContext';
import { AppButton, SurfaceCard } from '../ui/primitives';
import type {
  HorizonTimelineDataset,
  IntentLensCatalogItem,
  IntentLensId,
  IntradayDayBundle,
  K08KernelDomainId,
  TimeTrackerDashboardResponse,
  TimeTrackerDeepInspectResponse,
  TimeTrackerDomainId,
  TimeTrackerHorizonId,
  TimeTrackerHorizonResponse,
  TimeTrackerLocationContext,
  WeekStripDaySummary,
} from '../../../lib/timeTrackerTypes';
import { INTENT_LENSES_CATALOG } from '../../../server/services/timeTracker/intentLensesCatalog';
import {
  resolveIanaDateTimeParts,
  shiftLocalDateIso,
} from '../../../server/services/timeTracker/intradayAstronomy';
import {
  buildHorizonTimelineDataset,
  buildIntradayForPreset,
  buildWeekStripSummary,
  LOCATION_PRESETS,
  TIME_TRACKER_FIXTURES,
  type TimeTrackerFixtureOption,
} from './timeTrackerPrototypeData';
import TodayWeekHeaderAndGlance from './TodayWeekHeaderAndGlance';
import WarmObsidianTimeline, { type TimelineLayerVisibility } from './WarmObsidianTimeline';
import MomentInspectorCard from './MomentInspectorCard';
import DeepWindowDrawer from './DeepWindowDrawer';
import AlmanacReadingPanels from './AlmanacReadingPanels';
import type { YourTimeOpenTabFn } from '../yourTime/yourTimeTheme';

export interface TimeTrackerPageProps {
  embedded?: boolean;
  theme?: 'default' | 'violet';
  handoffDateIso?: string | null;
  onConsumeHandoffDate?: () => void;
  onOpenTab?: YourTimeOpenTabFn;
}

const DEFAULT_PREVIEW_LOCATION: TimeTrackerLocationContext = {
  ...LOCATION_PRESETS[0],
  source: 'preset_default',
};

function setBoundedMapEntry<K, V>(map: Map<K, V>, key: K, value: V, limit = 32): void {
  if (map.has(key)) {
    map.delete(key);
  }
  map.set(key, value);
  while (map.size > limit) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) break;
    map.delete(oldestKey);
  }
}

function buildLocationQueryParams(customLocation: TimeTrackerLocationContext | null): URLSearchParams {
  const qs = new URLSearchParams();
  if (customLocation) {
    qs.set('lat', String(customLocation.latitude));
    qs.set('lon', String(customLocation.longitude));
    qs.set('tz', customLocation.ianaTimezone);
    qs.set('city', customLocation.city);
  }
  return qs;
}

export const TimeTrackerPage: React.FC<TimeTrackerPageProps> = ({
  embedded = false,
  theme = 'default',
  handoffDateIso = null,
  onConsumeHandoffDate,
  onOpenTab,
}) => {
  const isViolet = theme === 'violet';
  const { isLoading: authLoading, isPreviewMode, session, getAccessToken } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();

  const profiles = activeProfileCtx?.profiles ?? [];
  const activeProfileId = activeProfileCtx?.activeProfileId ?? '';
  const profilesLoading = activeProfileCtx?.isLoading ?? false;
  const setActiveProfileId = activeProfileCtx?.setActiveProfileId;

  const isLiveMode = Boolean(!isPreviewMode && session && activeProfileId);

  // Preview / sandbox selector state
  const [fixtureId, setFixtureId] = useState<TimeTrackerFixtureOption['id']>('aarav');
  const [customLocation, setCustomLocation] = useState<TimeTrackerLocationContext | null>(null);

  // Shared instrument controls
  const [activeHorizon, setActiveHorizon] = useState<TimeTrackerHorizonId>('intraday');
  const [activeIntentLens, setActiveIntentLens] = useState<IntentLensId>('all');
  const [focusedDomainId, setFocusedDomainId] = useState<TimeTrackerDomainId | null>(null);
  const [showAllDomains, setShowAllDomains] = useState<boolean>(false);
  const [momentMode, setMomentMode] = useState<'plain' | 'telemetry'>('plain');
  const [terminology, setTerminology] = useState<'everyday' | 'practitioner'>('everyday');

  const [layers, setLayers] = useState<TimelineLayerVisibility>({
    dasha: true,
    transits: true,
    domains: true,
    convergence: true,
  });

  // Live backend state
  const [liveDashboard, setLiveDashboard] = useState<TimeTrackerDashboardResponse | null>(null);
  const [liveHorizonData, setLiveHorizonData] = useState<TimeTrackerHorizonResponse | null>(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(false);
  const [isLoadingHorizon, setIsLoadingHorizon] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [snapshotPendingMsg, setSnapshotPendingMsg] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Deep Window Drawer state
  const [inspectState, setInspectState] = useState<{
    isOpen: boolean;
    isLoading: boolean;
    error: string | null;
    data: TimeTrackerDeepInspectResponse | null;
    targetDateIso: string;
  }>({
    isOpen: false,
    isLoading: false,
    error: null,
    data: null,
    targetDateIso: '',
  });

  const dashboardCacheRef = useRef(new Map<string, TimeTrackerDashboardResponse>());
  const horizonCacheRef = useRef(new Map<string, TimeTrackerHorizonResponse>());
  const hasManualDateNavRef = useRef(false);

  // Clear explicit city override and stale live payloads when switching saved profile
  useEffect(() => {
    setCustomLocation(null);
    setLiveError(null);
    setSnapshotPendingMsg(null);
    setLiveDashboard(null);
    setLiveHorizonData(null);
    setInspectState((prev) => ({ ...prev, isOpen: false, data: null, error: null }));
  }, [activeProfileId]);

  const effectiveLocation: TimeTrackerLocationContext = useMemo(() => {
    if (customLocation) return customLocation;
    if (isLiveMode && liveDashboard?.location) return liveDashboard.location;
    return DEFAULT_PREVIEW_LOCATION;
  }, [customLocation, isLiveMode, liveDashboard?.location]);

  const todayLocalIso = useMemo(() => {
    if (isLiveMode && !customLocation && liveDashboard?.todayLocalIso) {
      return liveDashboard.todayLocalIso;
    }
    return resolveIanaDateTimeParts(Date.now(), effectiveLocation.ianaTimezone).dateLocalIso;
  }, [customLocation, effectiveLocation.ianaTimezone, isLiveMode, liveDashboard?.todayLocalIso]);

  const [focusedDateIso, setFocusedDateIso] = useState<string>(() => todayLocalIso);

  useEffect(() => {
    if (!hasManualDateNavRef.current) {
      setFocusedDateIso(todayLocalIso);
    }
  }, [todayLocalIso]);

  useEffect(() => {
    if (!handoffDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(handoffDateIso)) return;
    hasManualDateNavRef.current = true;
    setFocusedDateIso(handoffDateIso);
    onConsumeHandoffDate?.();
  }, [handoffDateIso, onConsumeHandoffDate]);

  const locCacheSignature = customLocation
    ? `${customLocation.latitude.toFixed(3)},${customLocation.longitude.toFixed(3)},${customLocation.ianaTimezone}`
    : 'profile_default';

  // Fetch live Dashboard payload when authenticated with an active profile
  useEffect(() => {
    if (!isLiveMode) {
      setIsLoadingDashboard(false);
      return;
    }

    const cacheKey = `${activeProfileId}|${focusedDateIso}|${locCacheSignature}`;
    const cached = dashboardCacheRef.current.get(cacheKey);
    if (cached && reloadNonce === 0) {
      setLiveDashboard(cached);
      setLiveError(null);
      setSnapshotPendingMsg(
        cached.meta.snapshotPending ? cached.meta.snapshotPendingMessage : null
      );
      setIsLoadingDashboard(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const run = async () => {
      setIsLoadingDashboard(true);
      setLiveError(null);
      try {
        const token = await getAccessToken();
        if (!token || cancelled) return;

        const qs = buildLocationQueryParams(customLocation);
        qs.set('date', focusedDateIso);

        const res = await fetch(
          `/api/time-tracker/profiles/${encodeURIComponent(activeProfileId)}/dashboard?${qs.toString()}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          }
        );

        const json = await res.json().catch(() => ({}));
        if (cancelled) return;

        if (res.status === 202 || json?.snapshotPending) {
          setSnapshotPendingMsg(
            json?.message ||
              'Your deterministic chart snapshot is still being prepared. Please retry in a moment.'
          );
          setLiveDashboard(null);
          return;
        }

        if (!res.ok) {
          setLiveError(json?.error || 'Unable to load Time Tracker dashboard.');
          return;
        }

        const payload = json as TimeTrackerDashboardResponse;
        setBoundedMapEntry(dashboardCacheRef.current, cacheKey, payload);
        setSnapshotPendingMsg(
          payload.meta.snapshotPending ? payload.meta.snapshotPendingMessage : null
        );
        setLiveDashboard(payload);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || cancelled) return;
        setLiveError('Network error while loading your Time Tracker dashboard.');
      } finally {
        if (!cancelled) setIsLoadingDashboard(false);
      }
    };

    void run();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    activeProfileId,
    customLocation,
    focusedDateIso,
    getAccessToken,
    isLiveMode,
    locCacheSignature,
    reloadNonce,
  ]);

  // Fetch live Horizon timeline payload
  useEffect(() => {
    if (!isLiveMode) {
      setIsLoadingHorizon(false);
      return;
    }

    const cacheKey = `${activeProfileId}|${activeHorizon}|${focusedDateIso}|${locCacheSignature}`;
    const cached = horizonCacheRef.current.get(cacheKey);
    if (cached && reloadNonce === 0) {
      setLiveHorizonData(cached);
      setIsLoadingHorizon(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const run = async () => {
      setIsLoadingHorizon(true);
      try {
        const token = await getAccessToken();
        if (!token || cancelled) return;

        const qs = buildLocationQueryParams(customLocation);
        qs.set('horizon', activeHorizon);
        qs.set('date', focusedDateIso);

        const res = await fetch(
          `/api/time-tracker/profiles/${encodeURIComponent(activeProfileId)}/horizon?${qs.toString()}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          }
        );

        const json = await res.json().catch(() => ({}));
        if (cancelled) return;

        if (res.status === 202 || json?.snapshotPending) {
          setSnapshotPendingMsg(
            json?.message ||
              'Your deterministic chart snapshot is still being prepared. Please retry in a moment.'
          );
          return;
        }

        if (!res.ok) {
          setLiveError((prev) => prev || json?.error || 'Unable to project Time Tracker timeline.');
          return;
        }

        const payload = json as TimeTrackerHorizonResponse;
        setBoundedMapEntry(horizonCacheRef.current, cacheKey, payload);
        setLiveHorizonData(payload);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || cancelled) return;
        setLiveError((prev) => prev || 'Network error while projecting timeline horizon.');
      } finally {
        if (!cancelled) setIsLoadingHorizon(false);
      }
    };

    void run();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    activeHorizon,
    activeProfileId,
    customLocation,
    focusedDateIso,
    getAccessToken,
    isLiveMode,
    locCacheSignature,
    reloadNonce,
  ]);

  // Preview deterministic fallback synthesizer (never masks a live loading error; strictly labelled preview)
  const fixture = useMemo(
    () => TIME_TRACKER_FIXTURES.find((f) => f.id === fixtureId) || TIME_TRACKER_FIXTURES[0],
    [fixtureId]
  );

  const previewIntradayBundle = useMemo(
    () => buildIntradayForPreset(focusedDateIso, effectiveLocation, '10:30:00'),
    [effectiveLocation, focusedDateIso]
  );

  const previewWeekStrip = useMemo(
    () =>
      buildWeekStripSummary({
        fixture,
        focusedDateIso,
        todayLocalIso,
        location: effectiveLocation,
      }),
    [effectiveLocation, fixture, focusedDateIso, todayLocalIso]
  );

  const previewDataset = useMemo(
    () =>
      buildHorizonTimelineDataset({
        fixture,
        horizon: activeHorizon,
        anchorDateIso: focusedDateIso,
        todayLocalIso,
        location: effectiveLocation,
        intradayBundle: previewIntradayBundle,
      }),
    [activeHorizon, effectiveLocation, fixture, focusedDateIso, previewIntradayBundle, todayLocalIso]
  );

  // Active data bindings (live server payload when authenticated + ready, otherwise deterministic preview)
  const usingLivePayloads = Boolean(isLiveMode && liveDashboard && !snapshotPendingMsg);

  const intradayBundle: IntradayDayBundle = usingLivePayloads
    ? liveDashboard!.intradayBundle
    : previewIntradayBundle;

  const weekStrip: WeekStripDaySummary[] = usingLivePayloads
    ? liveDashboard!.weekStrip
    : previewWeekStrip;

  const dataset: HorizonTimelineDataset =
    usingLivePayloads && liveHorizonData ? liveHorizonData.dataset : previewDataset;

  const intentLenses: IntentLensCatalogItem[] = useMemo(() => {
    if (usingLivePayloads && Array.isArray(liveDashboard?.intentLenses) && liveDashboard!.intentLenses.length > 0) {
      return liveDashboard!.intentLenses;
    }
    return [...INTENT_LENSES_CATALOG];
  }, [liveDashboard, usingLivePayloads]);

  const activeLensObj = useMemo(
    () => intentLenses.find((l) => l.id === activeIntentLens) || intentLenses[0],
    [activeIntentLens, intentLenses]
  );

  const profileOptions = useMemo(() => {
    if (isLiveMode && profiles.length > 0) {
      return profiles.map((p) => ({
        value: p.id,
        label: p.short_name ? `${p.name} (${p.short_name})` : p.name,
        hint: p.is_default ? 'You · Default' : p.relationship || p.birth_city || undefined,
      }));
    }
    return TIME_TRACKER_FIXTURES.map((f) => ({
      value: f.id,
      label: f.label,
      hint: f.subtitle,
    }));
  }, [isLiveMode, profiles]);

  const selectedProfileValue =
    isLiveMode && activeProfileId ? activeProfileId : fixtureId;

  const handleChangeProfileValue = useCallback(
    (nextId: string) => {
      if (isLiveMode && setActiveProfileId) {
        setActiveProfileId(nextId);
        return;
      }
      if (nextId === 'aarav') {
        setFixtureId(nextId);
      }
    },
    [isLiveMode, setActiveProfileId]
  );

  // Default playhead to Now marker (or ~25% horizon entry) when horizon/date/profile changes
  const defaultPlayheadIndex = useMemo(() => {
    if (dataset.moments.length === 0) return 0;
    if (dataset.todayMarkerPct !== null) {
      let best = 0;
      let bestDist = Infinity;
      for (let i = 0; i < dataset.moments.length; i++) {
        const d = Math.abs(dataset.moments[i].positionPct - (dataset.todayMarkerPct ?? 0));
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      return best;
    }
    return Math.min(dataset.moments.length - 1, Math.round(dataset.moments.length * 0.25));
  }, [dataset.moments, dataset.todayMarkerPct]);

  const [selectedMomentIndex, setSelectedMomentIndex] = useState<number>(defaultPlayheadIndex);

  useEffect(() => {
    setSelectedMomentIndex(defaultPlayheadIndex);
  }, [defaultPlayheadIndex, activeHorizon, focusedDateIso, selectedProfileValue]);

  const currentMoment =
    dataset.moments[Math.max(0, Math.min(dataset.moments.length - 1, selectedMomentIndex))] ||
    dataset.moments[0];

  const currentMomentDomains = usingLivePayloads && currentMoment
    ? currentMoment.domainSnapshots
    : usingLivePayloads
    ? liveDashboard!.domainEvaluations
    : currentMoment.domainSnapshots;

  const handleSelectDateFromCalendar = useCallback((dateIso: string) => {
    hasManualDateNavRef.current = true;
    setFocusedDateIso(dateIso);
  }, []);

  const handlePanHorizon = useCallback(
    (direction: -1 | 1) => {
      const stepDays =
        activeHorizon === 'intraday'
          ? 1
          : activeHorizon === 'week'
          ? 7
          : activeHorizon === 'month'
          ? 30
          : activeHorizon === 'year'
          ? 180
          : 0;
      if (stepDays === 0) return;
      hasManualDateNavRef.current = true;
      setFocusedDateIso((prev) => shiftLocalDateIso(prev, direction * stepDays));
    },
    [activeHorizon]
  );

  const handleJumpToToday = useCallback(() => {
    hasManualDateNavRef.current = false;
    setFocusedDateIso(todayLocalIso);
    setSelectedMomentIndex(defaultPlayheadIndex);
  }, [defaultPlayheadIndex, todayLocalIso]);

  const handleToggleLayer = useCallback((layer: keyof TimelineLayerVisibility) => {
    setLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  }, []);

  const handleInspectDeepWindow = useCallback(
    async (targetDateIso: string, domainId?: K08KernelDomainId) => {
      if (!isLiveMode || !activeProfileId) {
        setInspectState({
          isOpen: true,
          isLoading: false,
          error: null,
          data: null,
          targetDateIso,
        });
        return;
      }

      setInspectState({
        isOpen: true,
        isLoading: true,
        error: null,
        data: null,
        targetDateIso,
      });

      try {
        const token = await getAccessToken();
        if (!token) {
          setInspectState((prev) => ({
            ...prev,
            isLoading: false,
            error: 'Authentication session expired. Please sign in again.',
          }));
          return;
        }

        const res = await fetch(
          `/api/time-tracker/profiles/${encodeURIComponent(activeProfileId)}/inspect-window`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              date: targetDateIso,
              domainId: domainId || activeLensObj?.primaryK08DomainId || 'career',
              intentLensId: activeIntentLens,
              lat: effectiveLocation.latitude,
              lon: effectiveLocation.longitude,
              tz: effectiveLocation.ianaTimezone,
              city: effectiveLocation.city,
            }),
          }
        );

        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setInspectState((prev) => ({
            ...prev,
            isLoading: false,
            error: json?.message || json?.error || 'Unable to inspect selected timing window.',
          }));
          return;
        }

        setInspectState({
          isOpen: true,
          isLoading: false,
          error: null,
          data: json as TimeTrackerDeepInspectResponse,
          targetDateIso,
        });
      } catch {
        setInspectState((prev) => ({
          ...prev,
          isLoading: false,
          error: 'Network error while inspecting timing window.',
        }));
      }
    },
    [
      activeIntentLens,
      activeLensObj?.primaryK08DomainId,
      activeProfileId,
      effectiveLocation.city,
      effectiveLocation.ianaTimezone,
      effectiveLocation.latitude,
      effectiveLocation.longitude,
      getAccessToken,
      isLiveMode,
    ]
  );

  // Initial auth/profile loading gate on authenticated sessions
  if (authLoading || (!isPreviewMode && session && profilesLoading && !liveDashboard)) {
    if (isViolet) {
      return (
        <div
          className={`yt-violet flex items-center justify-center px-4 py-16 ${
            embedded ? '' : 'min-h-full bg-[#FAF7F2]'
          }`}
        >
          <div className="rounded-2xl sm:rounded-3xl bg-[#1B152A] border border-white/[0.08] p-7 text-center space-y-3 max-w-md w-full shadow-[0_24px_60px_-28px_rgba(13,10,22,0.85)]">
            <Loader2 className="h-6 w-6 animate-spin text-[#E0BF7A] mx-auto" />
            <div className="text-base font-bold text-[#FAF7F2]">
              Preparing Today
            </div>
            <p className="text-xs text-[#D4CBE0]">
              Loading your active natal chart, 5-level Vimshottari chronology, and local sunrise rhythm.
            </p>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-full bg-[#FAF7F2] text-[#3D3830] flex items-center justify-center px-4 py-20">
        <SurfaceCard level="elevated" radius="2xl" padding="lg" className="text-center space-y-3 max-w-md w-full">
          <Loader2 className="h-6 w-6 animate-spin text-[#B8965A] mx-auto" />
          <div className="text-base font-bold text-[#3D3830]">
            Preparing Today
          </div>
          <p className="text-xs text-[#5C5449]">
            Loading your active natal chart, 5-level Vimshottari chronology, and local sunrise rhythm.
          </p>
        </SurfaceCard>
      </div>
    );
  }

  return (
    <div
      className={
        embedded
          ? isViolet
            ? 'yt-violet min-w-0'
            : 'min-w-0'
          : 'min-h-full bg-[#FAF7F2] text-[#3D3830]'
      }
    >
      <div
        className={
          embedded
            ? 'space-y-5 sm:space-y-6'
            : 'mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6'
        }
      >
        {/* Pending-Snapshot, Error, or Missing-Profile Notices */}
        {isLiveMode && snapshotPendingMsg ? (
          isViolet ? (
            <div className="rounded-2xl bg-[#1B152A] border border-[#E0BF7A]/25 px-4 py-3.5 text-xs text-[#D4CBE0] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Loader2 className="h-4 w-4 animate-spin text-[#E0BF7A] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#FAF7F2]">
                    Chart Intelligence Snapshot Preparing
                  </div>
                  <p className="mt-0.5">{snapshotPendingMsg}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#E0BF7A] to-[#BC954E] px-3.5 py-1.5 text-xs font-bold text-[#171224] hover:brightness-105 transition-all"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry check</span>
              </button>
            </div>
          ) : (
            <SurfaceCard
              level="feature"
              radius="xl"
              padding="sm"
              className="border-[#B8965A]/45 text-xs text-[#5C5449] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <Loader2 className="h-4 w-4 animate-spin text-[#B8965A] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#3D3830]">
                    Chart Intelligence Snapshot Preparing
                  </div>
                  <p className="mt-0.5">{snapshotPendingMsg}</p>
                </div>
              </div>
              <AppButton
                variant="primary"
                size="sm"
                onClick={() => setReloadNonce((n) => n + 1)}
                leadingIcon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                Retry check
              </AppButton>
            </SurfaceCard>
          )
        ) : isLiveMode && liveError ? (
          isViolet ? (
            <div className="rounded-2xl border border-[#FCA5A5]/30 bg-[rgba(90,33,38,0.35)] px-4 py-3 text-xs text-[#FCA5A5] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#FCA5A5] shrink-0" />
                <span>{liveError}</span>
              </div>
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-[#FCA5A5]/40 bg-[#1B152A]/60 px-3 py-1 text-xs font-bold text-[#FAF7F2] hover:bg-[#1B152A]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : (
            <SurfaceCard
              level="elevated"
              radius="xl"
              padding="sm"
              className="border-[#7A3E36]/30 bg-[#FBF5F3] text-xs text-[#7A3E36] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#9E4438] shrink-0" />
                <span>{liveError}</span>
              </div>
              <AppButton
                variant="destructive"
                size="xs"
                onClick={() => setReloadNonce((n) => n + 1)}
                leadingIcon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                Retry
              </AppButton>
            </SurfaceCard>
          )
        ) : !isPreviewMode && session && profiles.length === 0 ? (
          isViolet ? (
            <div className="rounded-2xl bg-[#1B152A] border border-white/[0.08] px-4 py-3 text-xs text-[#D4CBE0] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#E0BF7A] shrink-0" />
                <span>
                  <strong className="font-bold text-[#FAF7F2]">No active birth profile yet:</strong>{' '}
                  Showing verified preview sandbox ({fixture.label}).{' '}
                  <Link to="/app/profiles" className="underline font-semibold text-[#FBE4B4]">
                    Create a birth profile
                  </Link>{' '}
                  to unlock your personal live timeline.
                </span>
              </div>
            </div>
          ) : (
            <SurfaceCard
              level="structural"
              radius="xl"
              padding="sm"
              className="text-xs text-[#5C5449] flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
                <span>
                  <strong className="font-bold text-[#3D3830]">No active birth profile yet:</strong>{' '}
                  Showing verified preview sandbox ({fixture.label}).{' '}
                  <Link to="/app/profiles" className="underline font-semibold text-[#3D3830]">
                    Create a birth profile
                  </Link>{' '}
                  to unlock your personal live timeline.
                </span>
              </div>
            </SurfaceCard>
          )
        ) : null}

        {/* Section 1: Today + Week Glance + Live City Search + Intraday Rhythm + Domains */}
        <TodayWeekHeaderAndGlance
          profileOptions={profileOptions}
          selectedProfileValue={selectedProfileValue}
          onChangeProfileValue={handleChangeProfileValue}
          location={effectiveLocation}
          onSelectLocation={(nextLoc) => setCustomLocation(nextLoc)}
          getAccessToken={getAccessToken}
          isPreviewMode={!isLiveMode}
          focusedDateIso={focusedDateIso}
          onSelectDateIso={handleSelectDateFromCalendar}
          intradayBundle={intradayBundle}
          weekStrip={weekStrip}
          currentMomentDomains={currentMomentDomains}
          intentLenses={intentLenses}
          activeIntentLens={activeIntentLens}
          onChangeIntentLens={(lens) => {
            setActiveIntentLens(lens);
            setFocusedDomainId(null);
          }}
          showAllDomains={showAllDomains}
          onToggleShowAllDomains={() => setShowAllDomains((v) => !v)}
          onFocusDomain={(domId) =>
            setFocusedDomainId((prev) => (prev === domId ? null : domId))
          }
          terminology={terminology}
          embedded={embedded}
          theme={theme}
          onOpenTab={onOpenTab}
        />

        {/* Section 2: Bold Warm Obsidian Multi-Horizon Charting Instrument */}
        <WarmObsidianTimeline
          dataset={dataset}
          activeHorizon={activeHorizon}
          onChangeHorizon={setActiveHorizon}
          selectedMomentIndex={selectedMomentIndex}
          onSelectMomentIndex={setSelectedMomentIndex}
          onPanHorizon={handlePanHorizon}
          onJumpToToday={handleJumpToToday}
          layers={layers}
          onToggleLayer={handleToggleLayer}
          intentLenses={intentLenses}
          activeIntentLens={activeIntentLens}
          focusedDomainId={focusedDomainId}
          terminology={terminology}
          onChangeTerminology={setTerminology}
          isLoadingHorizon={isLoadingHorizon}
          theme={theme}
        />

        {/* Section 3: Synchronised Moment Inspector Card */}
        {currentMoment && (
          <MomentInspectorCard
            moment={currentMoment}
            intradayBundle={intradayBundle}
            mode={momentMode}
            onChangeMode={setMomentMode}
            profileId={isLiveMode ? activeProfileId : null}
            isPreviewSimulation={!usingLivePayloads}
            terminology={terminology}
            activeLens={activeLensObj}
            focusedDomainId={focusedDomainId}
            onInspectDeepWindow={handleInspectDeepWindow}
            theme={theme}
            onOpenTab={onOpenTab}
          />
        )}

        {/* Section 4: Personalised AI Astrological Almanac (Today / Week / Month + Intent Lens) */}
        <AlmanacReadingPanels
          profileId={isLiveMode ? activeProfileId : null}
          profileName={
            usingLivePayloads
              ? liveDashboard!.meta.shortName || liveDashboard!.meta.profileName
              : fixture.label
          }
          isPreviewMode={!isLiveMode}
          snapshotPending={Boolean(snapshotPendingMsg)}
          focusedDateIso={focusedDateIso}
          location={effectiveLocation}
          activeLens={activeLensObj}
          currentMoment={currentMoment}
          getAccessToken={getAccessToken}
          theme={theme}
        />
      </div>

      {/* Deep Window Inspection Drawer (T05 + T06 LOMO/LOCO + T07 EPR/APR + T08) */}
      <DeepWindowDrawer
        isOpen={inspectState.isOpen}
        onClose={() => setInspectState((prev) => ({ ...prev, isOpen: false }))}
        isLoading={inspectState.isLoading}
        error={inspectState.error}
        data={inspectState.data}
        targetDateIso={inspectState.targetDateIso}
        activeLens={activeLensObj}
        terminology={terminology}
        isPreviewSimulation={!usingLivePayloads}
        theme={theme}
      />
    </div>
  );
};

export default TimeTrackerPage;
