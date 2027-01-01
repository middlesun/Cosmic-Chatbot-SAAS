import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Loader2,
  RefreshCw,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import { useOptionalActiveProfile } from '../ActiveProfileContext';
import {
  PREVIEW_CHART_JSON,
  PREVIEW_RADAR_SNAPSHOT,
  PREVIEW_WESTERN_RADAR_SNAPSHOT,
} from '../previewFixtures';
import { PREVIEW_HOME_SUMMARY } from '../miniAppsClientData';
import { VimshottariDashaExplorer } from '../dasha/VimshottariDashaExplorer';
import {
  DASHA_COSMIC_BACKDROP_ART,
  getGrahaArtwork,
  getGrahaArtworkClassName,
} from '../art/grahaArtRegistry';
import {
  getGrahaAtmosphereToken,
  type ChartJsonLike,
} from '../../../lib/vimshottariHelpers';
import type { YourTimeOpenTabFn } from './yourTimeTheme';

export interface YourTimeOverviewTabProps {
  onOpenTab: YourTimeOpenTabFn;
}

interface DashaProgressItem {
  level:
    | 'Mahadasha'
    | 'Antardasha'
    | 'Pratyantardasha'
    | 'Annual Profection'
    | 'Progressed Moon'
    | 'Solar Return';
  lord: string;
  startDate: string;
  endDate: string;
  percentElapsed: number;
  daysRemaining: number;
  entityRef?: string;
}

interface TimingRadarSnapshot {
  mode?: 'vedic' | 'western';
  chartVersion?: string;
  referenceDateIso?: string;
  profileId: string;
  profileName: string;
  ascendantSign: string;
  moonSign: string;
  dashaLadder: DashaProgressItem[];
  transitsDate: string | null;
}

interface CachedRadarEntry {
  hasActivatedProfile: boolean;
  radar: TimingRadarSnapshot | null;
}

const WESTERN_LEVEL_HINTS: Partial<Record<DashaProgressItem['level'], string>> = {
  'Annual Profection': 'This year’s focus',
  'Progressed Moon': 'Emotional cycle',
  'Solar Return': 'Year ahead focus',
};

const CANONICAL_ART_PLANETS = [
  'Jupiter',
  'Saturn',
  'Mercury',
  'Venus',
  'Mars',
  'Moon',
  'Sun',
  'Rahu',
  'Ketu',
] as const;

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function resolveWesternArtworkPlanet(level: DashaProgressItem['level'], lord: string): string {
  if (level === 'Progressed Moon') return 'Moon';
  for (const name of CANONICAL_ART_PLANETS) {
    if (new RegExp(`\\b${name}\\b`, 'i').test(lord)) return name;
  }
  return lord.trim();
}

function formatTimeLeftCompact(daysRemaining: number): string {
  if (!Number.isFinite(daysRemaining) || daysRemaining <= 0) return 'Ending soon';
  if (daysRemaining >= 365) {
    const years = Math.floor(daysRemaining / 365);
    const months = Math.round((daysRemaining % 365) / 30);
    return months > 0 ? `${years}y ${months}m left` : `${years}y left`;
  }
  if (daysRemaining >= 60) return `${Math.round(daysRemaining / 30)}m left`;
  return `${daysRemaining}d left`;
}

function formatFriendlyDate(raw: string): string {
  if (!raw) return '';
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return raw;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  return `${day} ${MONTH_NAMES[monthIdx] || match[2]} ${year}`;
}

export const YourTimeOverviewTab: React.FC<YourTimeOverviewTabProps> = () => {
  const { isPreviewMode, getAccessToken, astrologyMode } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const activeProfileId = activeProfileCtx?.activeProfileId || '';

  const cacheRef = useRef<Map<string, CachedRadarEntry>>(new Map());
  const chartCacheRef = useRef<
    Map<string, { chart: ChartJsonLike | null; birthDate?: string | null }>
  >(new Map());
  const requestSeqRef = useRef(0);

  const [radar, setRadar] = useState<TimingRadarSnapshot | null>(null);
  const [hasActivated, setHasActivated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [profileChartState, setProfileChartState] = useState<{
    profileId: string;
    chart: ChartJsonLike | null;
    birthDate?: string | null;
    loading: boolean;
  }>({ profileId: '', chart: null, birthDate: null, loading: false });

  const cacheKey = `${astrologyMode}:${activeProfileId || 'default'}`;

  const loadRadar = useCallback(
    async (forceRefresh = false) => {
      if (isPreviewMode) {
        const previewSnap =
          astrologyMode === 'western' ? PREVIEW_WESTERN_RADAR_SNAPSHOT : PREVIEW_RADAR_SNAPSHOT;
        const ctxProfiles = activeProfileCtx?.profiles || [];
        const matched =
          ctxProfiles.find((p) => p.id === activeProfileId) || ctxProfiles[0] || null;
        const resolvedName =
          matched && matched.id !== previewSnap.profileId
            ? matched.short_name?.trim() || matched.name
            : previewSnap.profileName;
        const entry: CachedRadarEntry = {
          hasActivatedProfile: true,
          radar: {
            ...previewSnap,
            profileId: matched?.id || previewSnap.profileId,
            profileName: resolvedName,
          },
        };
        cacheRef.current.set(cacheKey, entry);
        setHasActivated(true);
        setRadar(entry.radar);
        setErrorMsg(null);
        setIsLoading(false);
        return;
      }

      if (!forceRefresh) {
        const cached = cacheRef.current.get(cacheKey);
        if (cached) {
          setHasActivated(cached.hasActivatedProfile);
          setRadar(cached.radar);
          setErrorMsg(null);
          setIsLoading(false);
          return;
        }
      }

      const seq = ++requestSeqRef.current;
      setIsLoading(true);
      setErrorMsg(null);

      try {
        const token = await getAccessToken();
        if (seq !== requestSeqRef.current) return;
        if (!token) {
          setHasActivated(false);
          setRadar(null);
          setIsLoading(false);
          return;
        }

        const params = new URLSearchParams();
        params.set('mode', astrologyMode);
        if (activeProfileId) params.set('profileId', activeProfileId);

        const res = await fetch(`/api/radar?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (seq !== requestSeqRef.current) return;

        if (!res.ok) {
          const errJson = (await res.json().catch(() => ({}))) as { error?: string };
          setErrorMsg(errJson.error || 'Unable to load your Dasha right now.');
          return;
        }

        const data = (await res.json()) as {
          hasActivatedProfile?: boolean;
          radar?: TimingRadarSnapshot | null;
        };
        const entry: CachedRadarEntry = {
          hasActivatedProfile: Boolean(data.hasActivatedProfile),
          radar: data.radar || null,
        };
        cacheRef.current.set(cacheKey, entry);
        setHasActivated(entry.hasActivatedProfile);
        setRadar(entry.radar);
      } catch {
        if (seq === requestSeqRef.current) {
          setErrorMsg('Network error while loading your Dasha.');
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeProfileId, astrologyMode, cacheKey, getAccessToken, isPreviewMode]
  );

  useEffect(() => {
    void loadRadar(reloadNonce > 0);
  }, [loadRadar, reloadNonce]);

  const isWesternView = (radar?.mode || astrologyMode) === 'western';
  const effectiveProfileId = radar?.profileId || activeProfileId || '';

  // Load exact profile chart_json only when rendering the original Vedic VimshottariDashaExplorer
  useEffect(() => {
    if (isWesternView || isPreviewMode || !effectiveProfileId) {
      setProfileChartState({
        profileId: effectiveProfileId,
        chart: null,
        birthDate: null,
        loading: false,
      });
      return;
    }
    const cached = reloadNonce === 0 ? chartCacheRef.current.get(effectiveProfileId) : undefined;
    if (cached) {
      setProfileChartState({
        profileId: effectiveProfileId,
        chart: cached.chart,
        birthDate: cached.birthDate ?? null,
        loading: false,
      });
      return;
    }
    let active = true;
    setProfileChartState((prev) => ({
      profileId: effectiveProfileId,
      chart: prev.profileId === effectiveProfileId ? prev.chart : null,
      birthDate: prev.profileId === effectiveProfileId ? prev.birthDate : null,
      loading: true,
    }));
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token || !active) {
          if (active) {
            setProfileChartState({
              profileId: effectiveProfileId,
              chart: null,
              birthDate: null,
              loading: false,
            });
          }
          return;
        }
        const res = await fetch(`/api/profiles/${encodeURIComponent(effectiveProfileId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = (await res.json().catch(() => ({}))) as {
          profile?: { chart_json?: ChartJsonLike | null; birth_date?: string | null };
        };
        if (!active) return;
        const entry = {
          chart: res.ok && json.profile ? json.profile.chart_json ?? null : null,
          birthDate: res.ok && json.profile ? json.profile.birth_date ?? null : null,
        };
        if (res.ok && json.profile) {
          chartCacheRef.current.set(effectiveProfileId, entry);
        }
        setProfileChartState({
          profileId: effectiveProfileId,
          chart: entry.chart,
          birthDate: entry.birthDate,
          loading: false,
        });
      } catch {
        if (active) {
          setProfileChartState({
            profileId: effectiveProfileId,
            chart: null,
            birthDate: null,
            loading: false,
          });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [effectiveProfileId, getAccessToken, isPreviewMode, isWesternView, reloadNonce]);

  const buildWesternChatLink = useCallback(
    (prompt: string): string => {
      const params = new URLSearchParams();
      if (radar?.profileId) params.set('profileId', radar.profileId);
      params.set('system', 'western');
      params.set('expert', 'western_astrologer');
      params.set('new', '1');
      params.set('prompt', prompt);
      if (radar?.chartVersion) params.set('chartVersion', radar.chartVersion);
      if (isPreviewMode) params.set('preview', '1');
      return `/app/chat?${params.toString()}`;
    },
    [isPreviewMode, radar?.chartVersion, radar?.profileId]
  );

  const activeProfileMeta = activeProfileCtx?.profiles?.find((p) => p.id === effectiveProfileId);
  const matchingChart =
    profileChartState.profileId === effectiveProfileId ? profileChartState.chart : null;
  const matchingBirthDate =
    (profileChartState.profileId === effectiveProfileId ? profileChartState.birthDate : null) ??
    activeProfileMeta?.birth_date ??
    null;
  const resolvedProfileName =
    activeProfileMeta?.short_name?.trim() ||
    activeProfileMeta?.name ||
    radar?.profileName ||
    'Your Chart';

  const westernSummaryLine = useMemo(() => {
    if (!radar || radar.dashaLadder.length === 0) return null;
    return radar.dashaLadder
      .slice(0, 2)
      .map((d) => d.lord)
      .join(' · ');
  }, [radar]);

  if (isLoading && !radar) {
    return (
      <div className="yt-violet rounded-2xl sm:rounded-3xl bg-[#171B21] p-7 sm:p-9 text-center space-y-2.5 shadow-[0_24px_60px_-28px_rgba(14,17,22,0.85)]">
        <Loader2 className="h-5 w-5 animate-spin text-[#D2BD96] mx-auto" aria-hidden="true" />
        <p className="text-sm sm:text-base font-semibold text-[#FAF7F2]">Loading your Dasha…</p>
      </div>
    );
  }

  if (errorMsg && !radar) {
    return (
      <div className="yt-violet rounded-2xl sm:rounded-3xl bg-[rgba(90,33,38,0.35)] border border-[#FCA5A5]/25 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#FAF7F2]">Could not load Dasha</p>
          <p className="text-xs sm:text-sm text-[#FCA5A5]">{errorMsg}</p>
        </div>
        <button
          type="button"
          onClick={() => setReloadNonce((n) => n + 1)}
          className="min-h-[36px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] px-3.5 py-1.5 text-xs font-semibold text-[#171512] hover:brightness-105 transition-all shrink-0 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  if (!hasActivated || !radar) {
    return (
      <div className="yt-violet rounded-2xl sm:rounded-3xl bg-[#171B21] p-6 sm:p-8 shadow-[0_24px_60px_-28px_rgba(14,17,22,0.85)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D2BD96] inline-flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dasha</span>
            </p>
            <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#FAF7F2]">
              Add birth details to view your Dasha
            </h2>
            <p className="text-sm text-[#D9D2C5] leading-relaxed">
              Once you save a birth profile, your active Mahadasha, Antardasha, and Pratyantardasha periods appear here.
            </p>
          </div>
          <Link
            to="/app/profiles?new=1"
            className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] px-4 py-2 text-xs sm:text-[13px] font-semibold text-[#171512] hover:brightness-105 transition-all whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create Birth Profile</span>
          </Link>
        </div>
      </div>
    );
  }

  const profection = radar.dashaLadder.find((d) => d.level === 'Annual Profection')?.lord;
  const progMoon = radar.dashaLadder.find((d) => d.level === 'Progressed Moon')?.lord;
  const westernPhaseSummary = [profection, progMoon].filter(Boolean).join(' + ');
  const discussWesternUrl = buildWesternChatLink(
    westernPhaseSummary
      ? `What do my current ${westernPhaseSummary} cycles point toward for my priorities right now?`
      : 'How should I navigate my current Tropical timing cycle and outer transits?'
  );

  const activeChart = isPreviewMode ? PREVIEW_CHART_JSON : matchingChart;

  return (
    <div className="space-y-5 min-w-0">
      {/* Vedic Mode: Original Black Dasha Tracker (clean canvas beneath) */}
      {!isWesternView && (
        <VimshottariDashaExplorer
          variant="compact"
          mobileCompactLayout
          previewMode={isPreviewMode}
          summary={
            isPreviewMode ? PREVIEW_HOME_SUMMARY.primaryDashaSummary : null
          }
          chart={activeChart}
          profileId={effectiveProfileId || undefined}
          profileName={resolvedProfileName}
          birthDate={matchingBirthDate}
          chartVersion={radar.chartVersion}
          loading={!isPreviewMode && profileChartState.loading}
        />
      )}

      {/* Western Mode: Isolated Tropical timing summary card (never leaks Vedic Dasha) */}
      {isWesternView && (
        <section
          aria-label="Current timing cycles"
          className="yt-violet relative overflow-hidden rounded-2xl sm:rounded-3xl bg-[#15191F] text-[#FAF7F2] shadow-[0_24px_60px_-24px_rgba(14,17,22,0.58)]"
        >
          <img
            src={DASHA_COSMIC_BACKDROP_ART}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-bottom opacity-72 scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#13171D]/62 via-[#13171D]/66 to-[#0F1318]/90"
          />
          <div className="relative z-10 p-4 sm:p-6 space-y-4 sm:space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D2BD96]">
                  Current Timing Cycles
                </p>
                <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#FAF7F2] break-words">
                  {westernSummaryLine || radar.profileName}
                </h2>
                <p className="text-xs text-[#D9D2C5]">
                  {resolvedProfileName} · {radar.ascendantSign} Rising · {radar.moonSign} Moon
                  {radar.transitsDate ? ` · ${formatFriendlyDate(radar.transitsDate)}` : ''}
                </p>
              </div>
              <Link
                to={discussWesternUrl}
                className="min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#12151B]/85 hover:bg-[#231B38] border border-white/[0.12] px-3.5 py-1.5 text-xs font-semibold text-[#F2EBDD] transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#D2BD96]" aria-hidden="true" />
                <span>Ask Astrologer</span>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {radar.dashaLadder.map((item, idx) => {
                const artPlanet = resolveWesternArtworkPlanet(item.level, item.lord);
                const artUrl = getGrahaArtwork(artPlanet);
                const atmos = getGrahaAtmosphereToken(artPlanet);
                const progressColor = idx === 0 ? '#D2BD96' : idx === 1 ? '#6EE7B7' : '#A78BFA';
                return (
                  <div
                    key={`${item.level}-${item.lord}`}
                    className="relative overflow-hidden rounded-2xl p-4 flex flex-col justify-between gap-3.5 min-h-[168px]"
                    style={{
                      background: `linear-gradient(140deg, ${atmos.deepTone} 0%, ${atmos.surfaceMid} 52%, #12151B 100%)`,
                    }}
                  >
                    {artUrl && (
                      <img
                        src={artUrl}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className={`${getGrahaArtworkClassName(artPlanet)} opacity-85`}
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(105deg, rgba(19, 14, 32, 0.88) 0%, rgba(19, 14, 32, 0.62) 52%, rgba(19, 14, 32, 0.25) 100%)',
                      }}
                    />
                    <div className="relative z-10 space-y-1">
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#E6D6B8]">
                        {item.level}
                      </p>
                      <h3 className="text-lg sm:text-xl font-bold text-[#FAF7F2] leading-tight">
                        {item.lord}
                      </h3>
                      <p className="text-xs text-[#F2EBDD]/85">
                        {WESTERN_LEVEL_HINTS[item.level] || 'Active cycle'}
                      </p>
                    </div>
                    <div className="relative z-10 space-y-2">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="font-semibold tabular-nums text-[#FAF7F2]">
                          {formatTimeLeftCompact(item.daysRemaining)}
                        </span>
                        <span className="tabular-nums text-[#F2EBDD]/80">
                          {item.percentElapsed}% elapsed
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/[0.16] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(4, Math.min(100, item.percentElapsed))}%`,
                            backgroundColor: progressColor,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] tabular-nums text-[#F2EBDD]/85">
                        <span>{formatFriendlyDate(item.startDate)}</span>
                        <span>→ {formatFriendlyDate(item.endDate)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default YourTimeOverviewTab;
