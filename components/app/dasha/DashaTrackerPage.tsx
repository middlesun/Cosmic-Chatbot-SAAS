import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Clock,
  Compass,
  Layers,
  RefreshCw,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import { useOptionalActiveProfile } from '../ActiveProfileContext';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
import { AppButton, SurfaceCard } from '../ui/primitives';
import { VimshottariDashaExplorer } from './VimshottariDashaExplorer';
import type { CompiledChartJson } from '../ChartViewer';
import { PREVIEW_CHART_JSON, PREVIEW_PROFILES } from '../previewFixtures';
import type { YourTimeOpenTabFn } from '../yourTime/yourTimeTheme';

export interface DashaTrackerPageProps {
  embedded?: boolean;
  theme?: 'default' | 'violet';
  onOpenTab?: YourTimeOpenTabFn;
}

interface ProfileSummaryItem {
  id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean;
  birth_date?: string | null;
  birth_city?: string | null;
  birth_country?: string | null;
  is_activated?: boolean;
}

interface LoadedProfileDetail extends ProfileSummaryItem {
  chart_json?: CompiledChartJson | null;
}

const DashaTrackerPage: React.FC<DashaTrackerPageProps> = ({
  embedded = false,
  theme = 'default',
  onOpenTab,
}) => {
  const isViolet = theme === 'violet';
  const { isPreviewMode, getAccessToken } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const hasSharedProfilesCtx = Boolean(activeProfileCtx);
  const navigate = useNavigate();
  const { profileId: routeProfileId } = useParams<{ profileId?: string }>();
  const [searchParams] = useSearchParams();
  const queryProfileId = searchParams.get('profileId');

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
  const [loadingProfiles, setLoadingProfiles] = useState(
    hasSharedProfilesCtx ? Boolean(activeProfileCtx?.isLoading) : !isPreviewMode
  );
  const [loadingDetail, setLoadingDetail] = useState(!isPreviewMode);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const detailCacheRef = useRef<Map<string, LoadedProfileDetail>>(new Map());
  const prevCtxProfileIdRef = useRef<string>(activeProfileCtx?.activeProfileId || '');

  // Sync URL params cleanly
  useEffect(() => {
    if (routeProfileId && routeProfileId !== selectedProfileId) {
      setSelectedProfileId(routeProfileId);
    } else if (!routeProfileId && queryProfileId && queryProfileId !== selectedProfileId) {
      setSelectedProfileId(queryProfileId);
    }
  }, [routeProfileId, queryProfileId, selectedProfileId]);

  // Reuse ActiveProfileContext metadata when present
  useEffect(() => {
    if (!activeProfileCtx) return;
    const list = activeProfileCtx.profiles as ProfileSummaryItem[];
    setProfiles(list);
    setLoadingProfiles(activeProfileCtx.isLoading);
    if (activeProfileCtx.error && !errorMsg) {
      setErrorMsg(activeProfileCtx.error);
    }

    const ctxId = activeProfileCtx.activeProfileId;
    const ctxChangedExternally = Boolean(ctxId && ctxId !== prevCtxProfileIdRef.current);
    if (ctxChangedExternally) {
      prevCtxProfileIdRef.current = ctxId;
      if (ctxId !== selectedProfileId) {
        setSelectedProfileId(ctxId);
        if (routeProfileId && !embedded) {
          navigate(`/app/timing/dasha-tracker/${encodeURIComponent(ctxId)}`, { replace: true });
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
      if (desired) {
        setSelectedProfileId(desired);
      }
    }
  }, [
    activeProfileCtx,
    embedded,
    errorMsg,
    navigate,
    queryProfileId,
    routeProfileId,
    selectedProfileId,
  ]);

  useEffect(() => {
    if (hasSharedProfilesCtx) return;
    if (isPreviewMode) {
      setProfiles(PREVIEW_PROFILES);
      setLoadingProfiles(false);
      return;
    }
    let active = true;
    (async () => {
      setLoadingProfiles(true);
      try {
        const token = await getAccessToken();
        if (!token) {
          if (active) setLoadingProfiles(false);
          return;
        }
        const res = await fetch('/api/profiles', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          profiles?: ProfileSummaryItem[];
        };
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
        if (active) setErrorMsg('Unable to load your saved profiles right now.');
      } finally {
        if (active) setLoadingProfiles(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [hasSharedProfilesCtx, isPreviewMode, getAccessToken, routeProfileId, queryProfileId]);

  // Load selected profile chart detail
  useEffect(() => {
    if (isPreviewMode) {
      const matched =
        PREVIEW_PROFILES.find((p) => p.id === selectedProfileId) || PREVIEW_PROFILES[0];
      setLoadedProfile({
        ...matched,
        chart_json: PREVIEW_CHART_JSON,
      });
      setErrorMsg(null);
      setLoadingDetail(false);
      return;
    }
    if (!selectedProfileId) {
      setLoadingDetail(false);
      return;
    }

    const cached = reloadNonce === 0 ? detailCacheRef.current.get(selectedProfileId) : undefined;
    if (cached) {
      setLoadedProfile(cached);
      setErrorMsg(null);
      setLoadingDetail(false);
      return;
    }

    let active = true;
    (async () => {
      setLoadingDetail(true);
      setErrorMsg(null);
      try {
        const token = await getAccessToken();
        if (!token) {
          if (active) setLoadingDetail(false);
          return;
        }
        const res = await fetch(`/api/profiles/${encodeURIComponent(selectedProfileId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          profile?: LoadedProfileDetail;
          error?: string;
        };
        if (!active) return;
        if (!res.ok || !data.profile) {
          setErrorMsg(data.error || 'Unable to load chart profile details.');
          setLoadedProfile(null);
          return;
        }
        detailCacheRef.current.set(selectedProfileId, data.profile);
        setLoadedProfile(data.profile);
      } catch {
        if (active) setErrorMsg('Unable to load Dasha Tracker right now.');
      } finally {
        if (active) setLoadingDetail(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isPreviewMode, selectedProfileId, getAccessToken, reloadNonce]);

  const handleProfileChange = (nextId: string) => {
    prevCtxProfileIdRef.current = nextId;
    setSelectedProfileId(nextId);
    activeProfileCtx?.setActiveProfileId(nextId);
    if (!embedded) {
      navigate(`/app/timing/dasha-tracker/${encodeURIComponent(nextId)}`);
    }
  };

  const handleNavigateIntelligence = useCallback(
    (
      pillar: 'timing',
      view: 'current-period-overview',
      options?: { entityRef?: string }
    ) => {
      const qs = new URLSearchParams();
      if (selectedProfileId) qs.set('profileId', selectedProfileId);
      if (options?.entityRef) qs.set('entityRef', options.entityRef);
      const queryStr = qs.toString();
      navigate(`/app/intelligence/${pillar}/${view}${queryStr ? `?${queryStr}` : ''}`);
    },
    [selectedProfileId, navigate]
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

  const chart = loadedProfile?.chart_json ?? null;
  const profileLabel =
    loadedProfile?.short_name || loadedProfile?.name || 'Selected Profile';

  if (!loadingProfiles && profiles.length === 0 && !isPreviewMode) {
    if (isViolet) {
      return (
        <div className={embedded ? 'yt-violet py-4' : 'max-w-3xl mx-auto py-12 px-4 yt-violet'}>
          <div className="rounded-2xl sm:rounded-3xl bg-[#171B21] border border-white/[0.08] p-8 sm:p-10 text-center space-y-4 shadow-[0_24px_60px_-28px_rgba(14,17,22,0.85)]">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-[#12151B] border border-[#D2BD96]/25 flex items-center justify-center text-[#D2BD96]">
              <Clock className="h-6 w-6" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#FAF7F2] tracking-[-0.02em]">
              Add a Birth Profile to Unlock Dasha Tracker
            </h2>
            <p className="text-sm text-[#D9D2C5] max-w-lg mx-auto leading-relaxed">
              Explore your full Vimshottari Mahadasha, Antardasha, and Pratyantardasha timeline from birth through age 85 with interactive scrubbing.
            </p>
            <Link
              to="/app/profiles?new=1"
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#D2BD96] px-4 py-2 text-xs sm:text-[13px] font-semibold text-[#171512] hover:bg-[#DFCCA7] transition-colors"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Create Birth Profile</span>
            </Link>
          </div>
        </div>
      );
    }
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <SurfaceCard level="elevated" radius="2xl" padding="lg" className="text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#F7F1E5] border border-[#B8965A]/30 flex items-center justify-center text-[#7A634C]">
            <Clock className="h-6 w-6" />
          </div>
          <h1 className="font-sans text-xl sm:text-2xl font-bold text-[#3D3830] tracking-[-0.02em]">
            Add a Birth Profile to Unlock Dasha Tracker
          </h1>
          <p className="text-sm text-[#5C5449] max-w-lg mx-auto leading-relaxed">
            Explore your full Vimshottari Mahadasha, Antardasha, and Pratyantardasha timeline from birth through age 85 with interactive scrubbing.
          </p>
          <Link
            to="/app/profiles?new=1"
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 text-xs sm:text-[13px] font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Create Birth Profile</span>
          </Link>
        </SurfaceCard>
      </div>
    );
  }

  return (
    <div className={`${embedded ? 'space-y-5 min-w-0' : 'space-y-6 pb-12 min-w-0'} ${isViolet ? 'yt-violet' : ''}`}>
      {!embedded && (
        <header className="border-b border-[#3D3830]/12 pb-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7A634C]">
                Time Tracker · Planetary Timing Arc (Birth to Age 80+)
              </p>
              <h1 className="font-sans text-2xl sm:text-3xl font-bold text-[#3D3830] tracking-[-0.025em]">
                Dasha Tracker
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C5449] pt-0.5">
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-[#92775B]" />
                  <span>Mahadasha › Antardasha › Pratyantardasha</span>
                </span>
                <span aria-hidden="true">·</span>
                <Link
                  to="/app/timing/time-tracker"
                  className="font-semibold text-[#7A634C] hover:text-[#3D3830] underline underline-offset-4 transition-colors"
                >
                  Open Today →
                </Link>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
              {profileOptions.length > 0 && (
                <div className="w-full sm:w-64">
                  <CustomSelect
                    value={selectedProfileId}
                    onChange={handleProfileChange}
                    options={profileOptions}
                    placeholder="Select profile"
                    ariaLabel="Select birth profile for Dasha Tracker"
                  />
                </div>
              )}
            </div>
          </div>
        </header>
      )}

      {errorMsg && (
        isViolet ? (
          <div className="rounded-2xl border border-[#FCA5A5]/30 bg-[rgba(90,33,38,0.35)] px-4 py-3 text-sm text-[#FCA5A5] flex flex-wrap items-center justify-between gap-3">
            <span>{errorMsg}</span>
            {selectedProfileId && !isPreviewMode && (
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="min-h-[36px] inline-flex items-center rounded-xl border border-[#FCA5A5]/40 bg-[#171B21]/60 px-3.5 py-1.5 text-xs font-bold text-[#FAF7F2] hover:bg-[#171B21]"
              >
                Retry
              </button>
            )}
          </div>
        ) : (
          <SurfaceCard
            level="elevated"
            radius="xl"
            padding="md"
            className="border-[#7A3E36]/30 bg-[#FBF5F3] text-sm sm:text-base text-[#7A3E36] flex flex-wrap items-center justify-between gap-3"
          >
            <span>{errorMsg}</span>
            {selectedProfileId && !isPreviewMode && (
              <AppButton
                variant="destructive"
                size="sm"
                onClick={() => setReloadNonce((n) => n + 1)}
              >
                Retry
              </AppButton>
            )}
          </SurfaceCard>
        )
      )}

      {loadingDetail && (
        isViolet ? (
          <div className="rounded-2xl bg-[#171B21] border border-white/[0.08] px-5 py-4 flex items-center gap-3 text-sm text-[#F2EBDD]">
            <RefreshCw className="h-4 w-4 animate-spin text-[#D2BD96] shrink-0" />
            <span>Loading Vimshottari Dasha timeline…</span>
          </div>
        ) : (
          <SurfaceCard
            level="feature"
            radius="xl"
            padding="md"
            className="border-[#B8965A]/35 flex items-center gap-3 text-sm sm:text-base text-[#3D3830]"
          >
            <RefreshCw className="h-4 w-4 animate-spin text-[#7A634C] shrink-0" />
            <span>Loading Vimshottari Dasha timeline…</span>
          </SurfaceCard>
        )
      )}

      {!loadingDetail && loadedProfile && !chart && (
        isViolet ? (
          <div className="rounded-2xl sm:rounded-3xl bg-[#171B21] border border-white/[0.08] p-8 text-center space-y-3">
            <h2 className="text-2xl font-bold text-[#FAF7F2]">
              Chart Not Compiled Yet
            </h2>
            <p className="text-sm sm:text-base text-[#D9D2C5] max-w-lg mx-auto leading-relaxed">
              Open Birth Charts to compile {profileLabel}’s astronomical positions, or update their birth details.
            </p>
            <Link
              to="/app/profiles"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] px-5 py-2.5 text-sm font-bold text-[#171512] hover:brightness-105 transition-all"
            >
              <span>Open Birth Charts</span>
            </Link>
          </div>
        ) : (
          <SurfaceCard level="elevated" radius="2xl" padding="lg" className="text-center space-y-3">
            <h2 className="font-sans text-xl font-bold text-[#3D3830]">
              Chart Not Compiled Yet
            </h2>
            <p className="text-sm text-[#5C5449] max-w-lg mx-auto leading-relaxed">
              Open Birth Charts to compile {profileLabel}’s astronomical positions, or update their birth details.
            </p>
            <Link
              to="/app/profiles"
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 text-xs sm:text-[13px] font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors"
            >
              <span>Open Birth Charts</span>
            </Link>
          </SurfaceCard>
        )
      )}

      {chart && (
        <div className="space-y-6">
          <VimshottariDashaExplorer
            variant="comprehensive"
            chart={chart}
            profileId={loadedProfile?.id}
            profileName={profileLabel}
            birthDate={loadedProfile?.birth_date}
            chartVersion={chart.meta?.ayanamsha}
            previewMode={isPreviewMode}
            themeVariant={isViolet ? 'violet' : 'ivory'}
            onNavigateIntelligence={handleNavigateIntelligence}
          />

          {isViolet ? (
            <div className="rounded-2xl sm:rounded-3xl bg-[#171B21] border border-white/[0.08] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_24px_60px_-32px_rgba(14,17,22,0.85)]">
              <div className="space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D2BD96]">
                  Deep Timing Convergence
                </p>
                <p className="text-sm sm:text-base text-[#F2EBDD] font-medium">
                  Want multi-clock convergence, period activation, or temporal evaluation windows?
                </p>
              </div>
              {onOpenTab ? (
                <button
                  type="button"
                  onClick={() => onOpenTab('deep', { source: 'chapters' })}
                  className="min-h-[36px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C7AC7B] bg-[#D2BD96] px-4 py-1.5 text-xs sm:text-[13px] font-semibold text-[#171512] hover:bg-[#DFCCA7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5 text-[#171512]" />
                  <span>Open Timing Intelligence</span>
                </button>
              ) : (
                <Link
                  to={`/app/intelligence/timing/current-period-overview${
                    loadedProfile?.id
                      ? `?profileId=${encodeURIComponent(loadedProfile.id)}`
                      : ''
                  }`}
                  className="min-h-[36px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C7AC7B] bg-[#D2BD96] px-4 py-1.5 text-xs sm:text-[13px] font-semibold text-[#171512] hover:bg-[#DFCCA7] transition-colors whitespace-nowrap shrink-0"
                >
                  <Compass className="h-3.5 w-3.5 text-[#171512]" />
                  <span>Open Timing Intelligence</span>
                </Link>
              )}
            </div>
          ) : (
            <SurfaceCard
              level="feature"
              radius="2xl"
              padding="md"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#B8965A]/30"
            >
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7A634C]">
                  Practitioner Observatory
                </p>
                <p className="text-base text-[#3D3830] font-medium">
                  Want deeper transit convergence, period activation, or temporal evaluation windows?
                </p>
              </div>
              <Link
                to={`/app/intelligence/timing/current-period-overview${
                  loadedProfile?.id
                    ? `?profileId=${encodeURIComponent(loadedProfile.id)}`
                    : ''
                }`}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A453D] px-5 py-2.5 text-sm font-bold text-[#FAF7F2] hover:bg-[#38342E] shadow-[var(--cc-shadow-sm)] transition-colors whitespace-nowrap shrink-0"
              >
                <Compass className="h-4 w-4 text-[#D6C39B]" />
                <span>Open Timing Intelligence</span>
              </Link>
            </SurfaceCard>
          )}
        </div>
      )}
    </div>
  );
};

export default DashaTrackerPage;
