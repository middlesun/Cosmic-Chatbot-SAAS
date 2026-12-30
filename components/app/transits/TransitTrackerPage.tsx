import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Compass, Info, Radio, RefreshCw, SlidersHorizontal, X } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { useOptionalActiveProfile } from '../ActiveProfileContext';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
import { DASHA_COSMIC_BACKDROP_ART } from '../art/grahaArtRegistry';
import { resolveDashaAtDate } from '../../../lib/vimshottariHelpers';
import type { CompiledChartJson } from '../ChartViewer';
import { PREVIEW_CHART_JSON, PREVIEW_PROFILES } from '../previewFixtures';
import type {
  TransitDisplayPrefs,
  TransitPlanetName,
  TransitPlanetSnapshot,
  TransitSnapshotResponse,
  TransitTrackerMode,
} from '../../../lib/transitTrackerTypes';
import {
  PLANET_ORDER,
  SIGN_LORDS,
  ZODIAC_SIGNS,
  extractNatalLagnaIndex,
  formatDateOnlyInTz,
  formatTimeHHmmInTz,
  getBrowserTimezone,
  loadTransitPrefs,
  localPartsToUtcDate,
  saveTransitPrefs,
  shiftInstant,
  type TimeStepUnit,
} from './transitHelpers';
import { TransitControlsPanel } from './TransitControlsPanel';
import { TransitDateBar } from './TransitDateBar';
import { TransitKundliChart, type ActiveDashaHighlights } from './TransitKundliChart';
import { TransitTablesPanel } from './TransitTablesPanel';
import { TransitInspectorPanel } from './TransitInspectorPanel';
import type { YourTimeOpenTabFn } from '../yourTime/yourTimeTheme';

export interface TransitTrackerPageProps {
  embedded?: boolean;
  theme?: 'default' | 'violet';
  handoffDateIso?: string | null;
  onConsumeHandoffDate?: () => void;
  onOpenTab?: YourTimeOpenTabFn;
}

interface ProfileSummaryItem {
  id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean;
  birth_date?: string | null;
  birth_city?: string | null;
}

interface LoadedProfileDetail extends ProfileSummaryItem {
  chart_json?: CompiledChartJson | null;
}

const CLIENT_CACHE_MAX = 48;
const REALTIME_REFRESH_MS = 60_000;
const STEP_DEBOUNCE_MS = 120;

const asTransitPlanet = (value: string | null | undefined): TransitPlanetName | null => {
  if (!value) return null;
  return (PLANET_ORDER as readonly string[]).includes(value) ? (value as TransitPlanetName) : null;
};

const TransitTrackerPage: React.FC<TransitTrackerPageProps> = ({
  embedded = false,
  theme = 'default',
  handoffDateIso = null,
  onConsumeHandoffDate,
}) => {
  const isViolet = theme === 'violet';
  const { isPreviewMode, isForcedDemoMode, getAccessToken, appUser } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const hasSharedProfilesCtx = Boolean(activeProfileCtx);
  const navigate = useNavigate();
  const { profileId: routeProfileId } = useParams<{ profileId?: string }>();
  const [searchParams] = useSearchParams();
  const queryProfileId = searchParams.get('profileId');

  const prefsScope = isForcedDemoMode ? 'demo' : isPreviewMode ? 'preview' : appUser?.id || 'anon';
  const [prefs, setPrefs] = useState<TransitDisplayPrefs>(() => loadTransitPrefs(prefsScope));

  useEffect(() => {
    setPrefs(loadTransitPrefs(prefsScope));
  }, [prefsScope]);

  const updatePrefs = useCallback(
    (updater: (prev: TransitDisplayPrefs) => TransitDisplayPrefs) => {
      setPrefs((prev) => {
        const next = updater(prev);
        if (!isForcedDemoMode) {
          saveTransitPrefs(prefsScope, next);
        }
        return next;
      });
    },
    [isForcedDemoMode, prefsScope]
  );

  // Profiles & read-only natal chart state
  const [profiles, setProfiles] = useState<ProfileSummaryItem[]>(() =>
    hasSharedProfilesCtx
      ? (activeProfileCtx?.profiles as ProfileSummaryItem[]) || []
      : isPreviewMode
      ? PREVIEW_PROFILES
      : []
  );
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    () =>
      routeProfileId ||
      queryProfileId ||
      activeProfileCtx?.activeProfileId ||
      (isPreviewMode ? PREVIEW_PROFILES[0]?.id || 'preview-prof-1' : '')
  );
  const [loadedProfile, setLoadedProfile] = useState<LoadedProfileDetail | null>(() =>
    isPreviewMode
      ? {
          ...PREVIEW_PROFILES[0],
          chart_json: PREVIEW_CHART_JSON,
        }
      : null
  );
  const profileCacheRef = useRef<Map<string, LoadedProfileDetail>>(new Map());
  const prevCtxProfileIdRef = useRef<string>(activeProfileCtx?.activeProfileId || '');

  // Reference instant & timezone
  const [timezone] = useState<string>(() => getBrowserTimezone());
  const [referenceDate, setReferenceDate] = useState<Date>(() => new Date());
  const referenceDateRef = useRef<Date>(referenceDate);
  referenceDateRef.current = referenceDate;
  const [nowTickMs, setNowTickMs] = useState<number>(() => Date.now());

  // Snapshot data & network hygiene
  const [snapshot, setSnapshot] = useState<TransitSnapshotResponse | null>(null);
  const [isLoadingSnapshot, setIsLoadingSnapshot] = useState(true);
  const [snapshotError, setSnapshotError] = useState<string | null>(null);
  const snapshotCacheRef = useRef<Map<string, TransitSnapshotResponse>>(new Map());
  const requestSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  // Selection & mobile drawer state
  const [selectedPlanetName, setSelectedPlanetName] = useState<TransitPlanetName | null>(null);
  const [selectedHouse, setSelectedHouse] = useState<number | null>(null);
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Sync URL params cleanly
  useEffect(() => {
    if (routeProfileId && routeProfileId !== selectedProfileId) {
      setSelectedProfileId(routeProfileId);
    } else if (!routeProfileId && queryProfileId && queryProfileId !== selectedProfileId) {
      setSelectedProfileId(queryProfileId);
    }
  }, [routeProfileId, queryProfileId, selectedProfileId]);

  // Sync shared ActiveProfileContext
  useEffect(() => {
    if (!activeProfileCtx) return;
    const list = activeProfileCtx.profiles as ProfileSummaryItem[];
    setProfiles(list);

    const ctxId = activeProfileCtx.activeProfileId;
    if (ctxId && ctxId !== prevCtxProfileIdRef.current) {
      prevCtxProfileIdRef.current = ctxId;
      if (ctxId !== selectedProfileId) {
        setSelectedProfileId(ctxId);
        if (routeProfileId && !embedded) {
          navigate(`/app/timing/transit-tracker/${encodeURIComponent(ctxId)}`, { replace: true });
        }
      }
      return;
    }

    if (!selectedProfileId && list.length > 0) {
      const desired =
        (routeProfileId && list.find((p) => p.id === routeProfileId)?.id) ||
        (queryProfileId && list.find((p) => p.id === queryProfileId)?.id) ||
        (ctxId && list.find((p) => p.id === ctxId)?.id) ||
        list.find((p) => p.is_default)?.id ||
        list[0].id;
      if (desired) setSelectedProfileId(desired);
    }
  }, [activeProfileCtx, embedded, navigate, queryProfileId, routeProfileId, selectedProfileId]);

  // Fallback profile list fetch if rendered outside ActiveProfileContext
  useEffect(() => {
    if (hasSharedProfilesCtx || isPreviewMode) return;
    let active = true;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch('/api/profiles', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as { profiles?: ProfileSummaryItem[] };
        if (!active) return;
        const list = Array.isArray(data.profiles) ? data.profiles : [];
        setProfiles(list);
        if (list.length > 0) {
          const desired =
            (routeProfileId && list.find((p) => p.id === routeProfileId)?.id) ||
            (queryProfileId && list.find((p) => p.id === queryProfileId)?.id) ||
            list.find((p) => p.is_default)?.id ||
            list[0].id;
          setSelectedProfileId((prev) => prev || desired);
        }
      } catch {
        // Leave user in Universal-friendly state without blocking transit chart
      }
    })();
    return () => {
      active = false;
    };
  }, [hasSharedProfilesCtx, isPreviewMode, getAccessToken, routeProfileId, queryProfileId]);

  // Load selected profile read-only detail for natal Lagna & authoritative Vimshottari stack
  useEffect(() => {
    if (isPreviewMode) {
      const matched =
        PREVIEW_PROFILES.find((p) => p.id === selectedProfileId) || PREVIEW_PROFILES[0];
      setLoadedProfile({ ...matched, chart_json: PREVIEW_CHART_JSON });
      return;
    }
    if (!selectedProfileId) {
      setLoadedProfile(null);
      return;
    }
    const cached = profileCacheRef.current.get(selectedProfileId);
    if (cached) {
      setLoadedProfile(cached);
      return;
    }
    let active = true;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch(`/api/profiles/${encodeURIComponent(selectedProfileId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as { profile?: LoadedProfileDetail };
        if (!active || !res.ok || !data.profile) return;
        profileCacheRef.current.set(selectedProfileId, data.profile);
        setLoadedProfile(data.profile);
      } catch {
        // Ignore transient profile read failure; transits still load
      }
    })();
    return () => {
      active = false;
    };
  }, [isPreviewMode, selectedProfileId, getAccessToken]);

  const handleProfileChange = (nextId: string) => {
    prevCtxProfileIdRef.current = nextId;
    setSelectedProfileId(nextId);
    activeProfileCtx?.setActiveProfileId(nextId);
    if (!embedded) {
      navigate(`/app/timing/transit-tracker/${encodeURIComponent(nextId)}`);
    }
  };

  // Apply one-shot date handoff from another Your Time tab (preserving current HH:mm)
  useEffect(() => {
    if (!handoffDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(handoffDateIso)) return;
    const currentHHmm = formatTimeHHmmInTz(referenceDateRef.current, timezone) || '12:00';
    const resolved = localPartsToUtcDate(handoffDateIso, currentHHmm, timezone);
    if (resolved) {
      updatePrefs((prev) => ({ ...prev, isRealTime: false }));
      setReferenceDate(resolved);
    }
    onConsumeHandoffDate?.();
  }, [handoffDateIso, onConsumeHandoffDate, timezone, updatePrefs]);

  // Fetch transit snapshot with LRU cache, debounce, cancellation & stale-response guard
  const fetchSnapshot = useCallback(
    async (targetDate: Date, includeCompare: boolean) => {
      const minuteBucket = Math.floor(targetDate.getTime() / 60_000);
      const cacheKey = `${minuteBucket}|${timezone}|${includeCompare ? 'c' : 'n'}`;
      const cached = snapshotCacheRef.current.get(cacheKey);
      if (cached) {
        setSnapshot(cached);
        setSnapshotError(null);
        setIsLoadingSnapshot(false);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const seq = ++requestSeqRef.current;

      setIsLoadingSnapshot(true);
      setSnapshotError(null);

      try {
        const params = new URLSearchParams({
          at: targetDate.toISOString(),
          tz: timezone,
          compare: includeCompare ? '1' : '0',
        });
        const res = await fetch(`/api/transits/snapshot?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = (await res.json().catch(() => ({}))) as Partial<TransitSnapshotResponse> & {
          error?: string;
        };
        if (seq !== requestSeqRef.current) return;
        if (!res.ok || !Array.isArray(data.planets)) {
          setSnapshotError(data.error || 'Unable to compute transit positions for this moment.');
          return;
        }
        const full = data as TransitSnapshotResponse;
        if (snapshotCacheRef.current.size >= CLIENT_CACHE_MAX) {
          const oldestKey = snapshotCacheRef.current.keys().next().value;
          if (oldestKey) snapshotCacheRef.current.delete(oldestKey);
        }
        snapshotCacheRef.current.set(cacheKey, full);
        setSnapshot(full);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        if (seq === requestSeqRef.current) {
          setSnapshotError('Unable to reach transit snapshot service right now.');
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoadingSnapshot(false);
        }
      }
    },
    [timezone]
  );

  const isLivePresent = Math.abs(referenceDate.getTime() - nowTickMs) < 10 * 60_000;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchSnapshot(referenceDate, isLivePresent);
    }, STEP_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [referenceDate, isLivePresent, fetchSnapshot]);

  // Controlled Real-Time refresh (60s cadence, strictly paused when tab is hidden)
  useEffect(() => {
    if (!prefs.isRealTime) return;
    let intervalId: number | null = null;

    const tickNow = () => {
      if (document.hidden) return;
      const now = new Date();
      setNowTickMs(now.getTime());
      setReferenceDate(now);
    };

    const start = () => {
      if (intervalId !== null) return;
      intervalId = window.setInterval(tickNow, REALTIME_REFRESH_MS);
    };
    const stop = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };
    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        tickNow();
        start();
      }
    };

    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [prefs.isRealTime]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  // Derive Personal natal Lagna & authoritative Dasha stack
  const natalLagnaIndex = useMemo(
    () => extractNatalLagnaIndex(loadedProfile?.chart_json ?? null),
    [loadedProfile]
  );

  const effectiveLagnaIndex =
    prefs.mode === 'personal' && natalLagnaIndex !== null
      ? natalLagnaIndex
      : prefs.universalLagnaIndex;

  const ascendantLord = SIGN_LORDS[effectiveLagnaIndex];

  const dashaHighlights = useMemo<ActiveDashaHighlights>(() => {
    if (prefs.mode === 'universal') {
      return {
        mahadasha: prefs.manualMahadasha,
        antardasha: prefs.manualAntardasha,
        pratyantardasha: prefs.manualPratyantardasha,
        isCalculated: false,
      };
    }
    const timeline = loadedProfile?.chart_json?.vimshottari?.timeline;
    if (!Array.isArray(timeline) || timeline.length === 0) {
      return { mahadasha: null, antardasha: null, pratyantardasha: null, isCalculated: true };
    }
    const refIso = formatDateOnlyInTz(referenceDate, timezone);
    const nowIso = formatDateOnlyInTz(new Date(nowTickMs), timezone);
    const resolved = resolveDashaAtDate(
      timeline,
      refIso,
      nowIso,
      loadedProfile?.birth_date || loadedProfile?.chart_json?.meta?.birthDate || null
    );
    return {
      mahadasha: asTransitPlanet(resolved.mahadasha?.lord),
      antardasha: asTransitPlanet(resolved.antardasha?.lord),
      pratyantardasha: asTransitPlanet(resolved.pratyantardasha?.lord),
      isCalculated: true,
    };
  }, [
    prefs.mode,
    prefs.manualMahadasha,
    prefs.manualAntardasha,
    prefs.manualPratyantardasha,
    loadedProfile,
    referenceDate,
    nowTickMs,
    timezone,
  ]);

  const planets = snapshot?.planets ?? [];
  const selectedPlanet = useMemo(
    () => planets.find((p) => p.name === selectedPlanetName) || null,
    [planets, selectedPlanetName]
  );

  const profileOptions = useMemo<CustomSelectOption[]>(
    () =>
      profiles.map((p) => ({
        value: p.id,
        label: p.is_default
          ? p.short_name
            ? `You (${p.short_name})`
            : 'You'
          : p.short_name || p.name,
        hint: [p.birth_date, p.birth_city].filter(Boolean).join(' · ') || undefined,
      })),
    [profiles]
  );

  const profileLabel = loadedProfile?.short_name || loadedProfile?.name || null;

  const handleStep = useCallback(
    (unit: TimeStepUnit, delta: number) => {
      updatePrefs((prev) => ({ ...prev, isRealTime: false }));
      setReferenceDate((prev) => shiftInstant(prev, unit, delta));
    },
    [updatePrefs]
  );

  const handleSetDate = useCallback(
    (next: Date) => {
      updatePrefs((prev) => ({ ...prev, isRealTime: false }));
      setReferenceDate(next);
    },
    [updatePrefs]
  );

  const handleResetNow = useCallback(() => {
    const now = new Date();
    setNowTickMs(now.getTime());
    setReferenceDate(now);
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedPlanetName(null);
    setSelectedHouse(null);
    setInspectorOpen(false);
  }, []);

  const handleCloseInspector = useCallback(() => {
    setInspectorOpen(false);
  }, []);

  useEffect(() => {
    if (!inspectorOpen && !mobileControlsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectorOpen(false);
        setMobileControlsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspectorOpen, mobileControlsOpen]);

  const handleSelectPlanet = useCallback((planet: TransitPlanetSnapshot) => {
    setSelectedHouse(null);
    setSelectedPlanetName(planet.name);
    setInspectorOpen(true);
  }, []);

  const handleSelectHouse = useCallback((houseId: number) => {
    setSelectedPlanetName(null);
    setSelectedHouse(houseId);
    setInspectorOpen(true);
  }, []);

  const handleModeChange = (nextMode: TransitTrackerMode) => {
    updatePrefs((prev) => ({ ...prev, mode: nextMode }));
  };

  const handleToggleRealTime = () => {
    updatePrefs((prev) => {
      const nextRealTime = !prev.isRealTime;
      if (nextRealTime) {
        const now = new Date();
        setNowTickMs(now.getTime());
        setReferenceDate(now);
      }
      return { ...prev, isRealTime: nextRealTime };
    });
  };

  const handleToggleAspectPlanet = (planet: TransitPlanetName) => {
    updatePrefs((prev) => {
      const exists = prev.selectedAspectPlanets.includes(planet);
      return {
        ...prev,
        selectedAspectPlanets: exists
          ? prev.selectedAspectPlanets.filter((p) => p !== planet)
          : [...prev.selectedAspectPlanets, planet],
      };
    });
  };

  const handleManualDashaChange = (level: 'md' | 'ad' | 'pd', planet: TransitPlanetName | null) => {
    updatePrefs((prev) => ({
      ...prev,
      ...(level === 'md' ? { manualMahadasha: planet } : {}),
      ...(level === 'ad' ? { manualAntardasha: planet } : {}),
      ...(level === 'pd' ? { manualPratyantardasha: planet } : {}),
    }));
  };

  const hasSelection = Boolean(selectedPlanetName || selectedHouse);

  return (
    <div className={`${embedded ? 'space-y-4 min-w-0' : 'space-y-5 pb-12 min-w-0'} ${isViolet ? 'yt-violet' : ''}`}>
      {/* Native CosmicCouncil Light Header matching Dasha Tracker */}
      {!embedded && (
        <header className="border-b border-[#3D3830]/12 pb-5 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7A634C]">
                Time Tracker · Sidereal Planetary Transits (Gochar)
              </p>
              <h1 className="font-cc-display text-3xl sm:text-4xl md:text-5xl font-bold text-[#3D3830] tracking-[-0.025em]">
                Transit Tracker
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C5449] pt-0.5">
                <span className="inline-flex items-center gap-1.5">
                  <Compass className="h-3.5 w-3.5 text-[#92775B]" />
                  <span>
                    {prefs.mode === 'personal' && natalLagnaIndex !== null
                      ? `${profileLabel || 'Profile'} · ${ZODIAC_SIGNS[effectiveLagnaIndex]} Lagna`
                      : `Universal · ${ZODIAC_SIGNS[effectiveLagnaIndex]} Lagna`}
                  </span>
                </span>
                <span aria-hidden="true">·</span>
                <Link
                  to={
                    selectedProfileId
                      ? `/app/timing/dasha-tracker/${encodeURIComponent(selectedProfileId)}`
                      : '/app/timing/dasha-tracker'
                  }
                  className="font-semibold text-[#7A634C] hover:text-[#3D3830] underline underline-offset-4 transition-colors"
                >
                  Open Dasha Tracker →
                </Link>
                <span aria-hidden="true">·</span>
                <Link
                  to="/app/timing/time-tracker"
                  className="font-semibold text-[#7A634C] hover:text-[#3D3830] underline underline-offset-4 transition-colors"
                >
                  Today →
                </Link>
              </div>
            </div>

            {profileOptions.length > 0 && (
              <div className="w-full sm:w-64">
                <CustomSelect
                  value={selectedProfileId}
                  onChange={handleProfileChange}
                  options={profileOptions}
                  placeholder="Select profile"
                  ariaLabel="Select birth profile for Transit Tracker"
                />
              </div>
            )}
          </div>
        </header>
      )}

      {/* Full 2-Column Purple Celestial Workspace matching Dasha Tracker */}
      <section
        aria-label="Interactive Transit Tracker workspace"
        className={`relative rounded-2xl sm:rounded-3xl text-[#FAF7F2] font-['Plus_Jakarta_Sans',-apple-system,BlinkMacSystemFont,sans-serif] bg-[#15191F] shadow-[0_24px_60px_-24px_rgba(14,17,22,0.55)] ${
          isViolet ? 'border border-white/[0.08]' : 'border border-white/[0.14]'
        }`}
      >
        {/* Smoked obsidian plaster & antique brass horizon backdrop (isolated clip preserves lg:sticky sidebar) */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 overflow-hidden rounded-2xl sm:rounded-3xl"
        >
          <img
            src={DASHA_COSMIC_BACKDROP_ART}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-bottom scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#12161C]/58 via-[#12161C]/36 to-[#0E1116]/76"
          />
        </div>

        <div className="relative z-10 p-3 sm:p-5 lg:p-6 space-y-4">
          {/* Compact Mobile Quick-Toggle Strip (< lg) */}
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setMobileControlsOpen(true)}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.16] bg-[#14181E]/80 px-3 text-[11px] font-bold text-[#FBE4B4]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Controls</span>
            </button>
            <button
              type="button"
              onClick={() => updatePrefs((p) => ({ ...p, showAspects: !p.showAspects }))}
              className={`h-9 shrink-0 rounded-xl border px-3 text-[11px] font-bold ${
                prefs.showAspects
                  ? 'bg-gradient-to-b from-[#E0BF7A] to-[#BC954E] text-[#231B11] border-[#F3D79B]/60'
                  : 'bg-[#14181E]/75 text-[#FAF7F2]/85 border-white/[0.14]'
              }`}
            >
              Aspects
            </button>
            <button
              type="button"
              onClick={() => updatePrefs((p) => ({ ...p, showDegrees: !p.showDegrees }))}
              className={`h-9 shrink-0 rounded-xl border px-3 text-[11px] font-bold ${
                prefs.showDegrees
                  ? 'bg-gradient-to-b from-[#E0BF7A] to-[#BC954E] text-[#231B11] border-[#F3D79B]/60'
                  : 'bg-[#14181E]/75 text-[#FAF7F2]/85 border-white/[0.14]'
              }`}
            >
              Degrees
            </button>
            <button
              type="button"
              onClick={() => updatePrefs((p) => ({ ...p, showDaysLeft: !p.showDaysLeft }))}
              className={`h-9 shrink-0 rounded-xl border px-3 text-[11px] font-bold ${
                prefs.showDaysLeft
                  ? 'bg-gradient-to-b from-[#E0BF7A] to-[#BC954E] text-[#231B11] border-[#F3D79B]/60'
                  : 'bg-[#14181E]/75 text-[#FAF7F2]/85 border-white/[0.14]'
              }`}
            >
              Days
            </button>
            <button
              type="button"
              onClick={handleToggleRealTime}
              className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border px-3 text-[11px] font-bold ${
                prefs.isRealTime
                  ? 'bg-gradient-to-b from-[#E0BF7A] to-[#BC954E] text-[#231B11] border-[#F3D79B]/60'
                  : 'bg-[#14181E]/75 text-[#FAF7F2]/85 border-white/[0.14]'
              }`}
            >
              <Radio className="h-3 w-3" aria-hidden="true" />
              <span>Live</span>
            </button>
            <button
              type="button"
              onClick={() =>
                updatePrefs((p) => ({ ...p, showDashaHighlights: !p.showDashaHighlights }))
              }
              className={`h-9 shrink-0 rounded-xl border px-3 text-[11px] font-bold ${
                prefs.showDashaHighlights
                  ? 'bg-gradient-to-b from-[#E0BF7A] to-[#BC954E] text-[#231B11] border-[#F3D79B]/60'
                  : 'bg-[#14181E]/75 text-[#FAF7F2]/85 border-white/[0.14]'
              }`}
            >
              Dasha
            </button>
          </div>

          {/* 2-Column Desktop Grid — maximum chart width with slide-over inspector overlay */}
          <div className="grid grid-cols-1 lg:grid-cols-[276px_minmax(0,1fr)] gap-4 lg:gap-5 items-start">
            {/* Left Column: Controls (Desktop sticky) */}
            <aside className="hidden lg:block lg:sticky lg:top-4 min-w-0">
              <TransitControlsPanel
                mode={prefs.mode}
                onModeChange={handleModeChange}
                effectiveLagnaIndex={effectiveLagnaIndex}
                natalLagnaIndex={natalLagnaIndex}
                profileLabel={profileLabel}
                onUniversalLagnaChange={(idx) =>
                  updatePrefs((p) => ({ ...p, universalLagnaIndex: idx }))
                }
                showAspects={prefs.showAspects}
                onToggleAspects={() =>
                  updatePrefs((p) => ({ ...p, showAspects: !p.showAspects }))
                }
                showDegrees={prefs.showDegrees}
                onToggleDegrees={() =>
                  updatePrefs((p) => ({ ...p, showDegrees: !p.showDegrees }))
                }
                showDaysLeft={prefs.showDaysLeft}
                onToggleDaysLeft={() =>
                  updatePrefs((p) => ({ ...p, showDaysLeft: !p.showDaysLeft }))
                }
                isRealTime={prefs.isRealTime}
                onToggleRealTime={handleToggleRealTime}
                selectedAspectPlanets={prefs.selectedAspectPlanets}
                onToggleAspectPlanet={handleToggleAspectPlanet}
                onSelectAllAspects={() =>
                  updatePrefs((p) => ({ ...p, selectedAspectPlanets: [...PLANET_ORDER] }))
                }
                onClearAllAspects={() =>
                  updatePrefs((p) => ({ ...p, selectedAspectPlanets: [] }))
                }
                showDashaHighlights={prefs.showDashaHighlights}
                onToggleDashaHighlights={() =>
                  updatePrefs((p) => ({ ...p, showDashaHighlights: !p.showDashaHighlights }))
                }
                dashaHighlights={dashaHighlights}
                manualMahadasha={prefs.manualMahadasha}
                manualAntardasha={prefs.manualAntardasha}
                manualPratyantardasha={prefs.manualPratyantardasha}
                onManualDashaChange={handleManualDashaChange}
                theme={theme}
              />
            </aside>

            {/* Center Column: Date Bar + North Indian Kundli Chart */}
            <div className="space-y-4 min-w-0">
              <TransitDateBar
                referenceDate={referenceDate}
                timezone={timezone}
                isLivePresent={isLivePresent}
                isRealTime={prefs.isRealTime}
                isLoading={isLoadingSnapshot}
                onStep={handleStep}
                onSetDate={handleSetDate}
                onResetNow={handleResetNow}
                theme={theme}
              />

              {snapshotError && (
                <div className="rounded-xl border border-[#FCA5A5]/40 bg-[#5A2126]/65 px-4 py-3 text-xs text-[#FFE4E6] flex items-center justify-between gap-3">
                  <span>{snapshotError}</span>
                  <button
                    type="button"
                    onClick={() => void fetchSnapshot(referenceDate, isLivePresent)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 font-bold hover:bg-white/20"
                  >
                    <RefreshCw className="h-3 w-3" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              <div className="rounded-2xl border border-white/[0.12] bg-[#12151B]/55 p-2.5 sm:p-4 backdrop-blur-sm">
                {planets.length === 0 && isLoadingSnapshot ? (
                  <div className="aspect-[3012.5/2343.75] flex items-center justify-center text-sm text-[#C8C0B4]">
                    Computing sidereal transit positions…
                  </div>
                ) : (
                  <TransitKundliChart
                    planets={planets}
                    lagnaIndex={effectiveLagnaIndex}
                    timezone={timezone}
                    showAspects={prefs.showAspects}
                    showDegrees={prefs.showDegrees}
                    showDaysLeft={prefs.showDaysLeft}
                    isRealTime={prefs.isRealTime}
                    selectedAspectPlanets={prefs.selectedAspectPlanets}
                    selectedHouse={selectedHouse}
                    selectedPlanetName={selectedPlanetName}
                    onPlanetClick={handleSelectPlanet}
                    onHouseClick={handleSelectHouse}
                    ascendantLord={ascendantLord}
                    showDashaHighlights={prefs.showDashaHighlights}
                    dashaHighlights={dashaHighlights}
                    isMobile={isMobileViewport}
                  />
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#C8C0B4]">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full border-2 border-[#E0BF7A]" />
                      <span>LL: {ascendantLord}</span>
                    </span>
                    {prefs.showDashaHighlights && dashaHighlights.mahadasha && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#6EE7B7]" />
                        <span>MD: {dashaHighlights.mahadasha}</span>
                      </span>
                    )}
                    {prefs.showDashaHighlights && dashaHighlights.antardasha && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#A78BFA]" />
                        <span>AD: {dashaHighlights.antardasha}</span>
                      </span>
                    )}
                    {prefs.showDashaHighlights && !dashaHighlights.isCalculated && (
                      <span className="text-[#FBE4B4]/85">(Manual)</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {hasSelection && !inspectorOpen && (
                      <button
                        type="button"
                        onClick={() => setInspectorOpen(true)}
                        className="rounded-lg border border-[#E0BF7A]/40 bg-[#E0BF7A]/14 px-2.5 py-1 text-[11px] font-bold text-[#FBE4B4] hover:bg-[#E0BF7A]/24 transition-colors"
                      >
                        Open details
                      </button>
                    )}
                    {hasSelection && (
                      <button
                        type="button"
                        onClick={handleClearSelection}
                        className="rounded-lg border border-white/[0.16] bg-white/[0.06] px-2.5 py-1 text-[11px] font-bold text-[#FAF7F2] hover:bg-white/[0.12] transition-colors"
                      >
                        Clear selection
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width Planets / Houses Data Tables */}
          <TransitTablesPanel
            planets={planets}
            lagnaIndex={effectiveLagnaIndex}
            tableView={prefs.tableView}
            onTableViewChange={(view) => updatePrefs((p) => ({ ...p, tableView: view }))}
            selectedPlanetName={selectedPlanetName}
            selectedHouse={selectedHouse}
            onSelectPlanet={handleSelectPlanet}
            onSelectHouse={handleSelectHouse}
            ascendantLord={ascendantLord}
            showDashaHighlights={prefs.showDashaHighlights}
            dashaHighlights={dashaHighlights}
          />

          {/* Honest Provenance & Convention Footer */}
          <footer className="rounded-xl border border-white/[0.1] bg-[#120D1F]/70 px-3.5 py-2.5 text-[11px] text-[#C8C0B4] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Info className="h-3.5 w-3.5 shrink-0 text-[#E0BF7A]" aria-hidden="true" />
              <span className="truncate sm:whitespace-normal">
                Lahiri sidereal · Mean Node · Parashari whole-sign drishti (Rahu/Ketu 7th only) ·
                Deterministic canonical ephemeris (non-AI, zero credits).
              </span>
            </div>

            {snapshot?.providerConsistency &&
              snapshot.providerConsistency.status !== 'not_requested' && (
                <span
                  className={`shrink-0 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                    snapshot.providerConsistency.status === 'matched'
                      ? 'border-[#6EE7B7]/35 bg-[#1B4034]/60 text-[#A7F3D0]'
                      : snapshot.providerConsistency.status === 'diverged'
                      ? 'border-[#FCA5A5]/40 bg-[#5A2126]/65 text-[#FFE4E6]'
                      : 'border-white/[0.12] bg-white/[0.05] text-[#C8C0B4]'
                  }`}
                  title={snapshot.providerConsistency.note}
                >
                  {snapshot.providerConsistency.status === 'matched'
                    ? `Provider Δ ≤ ${(snapshot.providerConsistency.maxDeltaDeg ?? 0).toFixed(2)}°`
                    : snapshot.providerConsistency.status === 'diverged'
                    ? `Provider Δ ${(snapshot.providerConsistency.maxDeltaDeg ?? 0).toFixed(2)}°`
                    : 'Provider check N/A'}
                </span>
              )}
          </footer>
        </div>

        {/* Desktop Inspector Overlay — contained strictly inside the purple celestial console */}
        {inspectorOpen && hasSelection && (
          <div
            className="hidden lg:flex absolute inset-0 z-30 justify-end items-start bg-[#0B0814]/50 backdrop-blur-[2px] p-4 sm:p-5 lg:p-6 transition-opacity duration-150"
            onClick={handleCloseInspector}
            role="dialog"
            aria-modal="true"
            aria-label={
              selectedPlanet
                ? `${selectedPlanet.name} transit details`
                : selectedHouse
                ? `House ${selectedHouse} transit details`
                : 'Transit details'
            }
          >
            <div
              className="w-[376px] max-w-full max-h-full overflow-y-auto rounded-3xl"
              onClick={(e) => e.stopPropagation()}
            >
              <TransitInspectorPanel
                planets={planets}
                lagnaIndex={effectiveLagnaIndex}
                timezone={timezone}
                selectedPlanet={selectedPlanet}
                selectedHouse={selectedHouse}
                ascendantLord={ascendantLord}
                showDashaHighlights={prefs.showDashaHighlights}
                dashaHighlights={dashaHighlights}
                onSelectPlanet={handleSelectPlanet}
                onSelectHouse={handleSelectHouse}
                onClearSelection={handleCloseInspector}
              />
            </div>
          </div>
        )}
      </section>

      {/* Mobile Controls Slide-Over Sheet */}
      {mobileControlsOpen && (
        <div
          className={`fixed inset-0 z-50 lg:hidden flex items-end backdrop-blur-sm ${
            isViolet ? 'yt-violet bg-[#0E1115]/75' : 'bg-black/65'
          }`}
          onClick={() => setMobileControlsOpen(false)}
        >
          <div
            className="w-full max-h-[84vh] overflow-y-auto rounded-t-3xl border-t border-white/[0.16] bg-[#191328] p-4 space-y-3 text-[#FAF7F2]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">Transit Controls</span>
              <button
                type="button"
                onClick={() => setMobileControlsOpen(false)}
                aria-label="Close controls"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.16] bg-white/[0.08]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <TransitControlsPanel
              mode={prefs.mode}
              onModeChange={handleModeChange}
              effectiveLagnaIndex={effectiveLagnaIndex}
              natalLagnaIndex={natalLagnaIndex}
              profileLabel={profileLabel}
              onUniversalLagnaChange={(idx) =>
                updatePrefs((p) => ({ ...p, universalLagnaIndex: idx }))
              }
              showAspects={prefs.showAspects}
              onToggleAspects={() => updatePrefs((p) => ({ ...p, showAspects: !p.showAspects }))}
              showDegrees={prefs.showDegrees}
              onToggleDegrees={() => updatePrefs((p) => ({ ...p, showDegrees: !p.showDegrees }))}
              showDaysLeft={prefs.showDaysLeft}
              onToggleDaysLeft={() => updatePrefs((p) => ({ ...p, showDaysLeft: !p.showDaysLeft }))}
              isRealTime={prefs.isRealTime}
              onToggleRealTime={handleToggleRealTime}
              selectedAspectPlanets={prefs.selectedAspectPlanets}
              onToggleAspectPlanet={handleToggleAspectPlanet}
              onSelectAllAspects={() =>
                updatePrefs((p) => ({ ...p, selectedAspectPlanets: [...PLANET_ORDER] }))
              }
              onClearAllAspects={() => updatePrefs((p) => ({ ...p, selectedAspectPlanets: [] }))}
              showDashaHighlights={prefs.showDashaHighlights}
              onToggleDashaHighlights={() =>
                updatePrefs((p) => ({ ...p, showDashaHighlights: !p.showDashaHighlights }))
              }
              dashaHighlights={dashaHighlights}
              manualMahadasha={prefs.manualMahadasha}
              manualAntardasha={prefs.manualAntardasha}
              manualPratyantardasha={prefs.manualPratyantardasha}
              onManualDashaChange={handleManualDashaChange}
              theme={theme}
            />
          </div>
        </div>
      )}

      {/* Mobile Inspector Bottom Sheet (< lg) */}
      {inspectorOpen && hasSelection && (
        <div
          className={`fixed inset-0 z-50 lg:hidden flex items-end backdrop-blur-sm ${
            isViolet ? 'yt-violet bg-[#0E1115]/75' : 'bg-black/60'
          }`}
          onClick={handleCloseInspector}
          role="dialog"
          aria-modal="true"
          aria-label={
            selectedPlanet
              ? `${selectedPlanet.name} transit details`
              : selectedHouse
              ? `House ${selectedHouse} transit details`
              : 'Transit details'
          }
        >
          <div
            className="w-full max-h-[84vh] overflow-y-auto rounded-t-3xl border-t border-white/[0.16] bg-[#14181E]/[0.95] p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <TransitInspectorPanel
              planets={planets}
              lagnaIndex={effectiveLagnaIndex}
              timezone={timezone}
              selectedPlanet={selectedPlanet}
              selectedHouse={selectedHouse}
              ascendantLord={ascendantLord}
              showDashaHighlights={prefs.showDashaHighlights}
              dashaHighlights={dashaHighlights}
              onSelectPlanet={handleSelectPlanet}
              onSelectHouse={handleSelectHouse}
              onClearSelection={handleCloseInspector}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default TransitTrackerPage;
