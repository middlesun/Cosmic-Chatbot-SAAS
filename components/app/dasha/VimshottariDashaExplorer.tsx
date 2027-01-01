import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  Compass,
  Clock,
  Layers,
  MessageSquare,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  buildAskCouncilUrl,
  buildExploreVideosUrl,
  buildTimelineWithAges,
  computeAgeAtDate,
  computePeriodProgress,
  dateIsoFromTimelineProgress,
  extractCompactPrimaryDashaSummary,
  extractPlanetDashaInsight,
  formatDashaDate,
  formatDashaDateRange,
  formatDashaMonthYear,
  formatDaysRemaining,
  formatDurationLabel,
  formatHeroDashaCountdown,
  formatOrdinal,
  getGrahaAtmosphereToken,
  getPlanetColorTheme,
  getTodayIsoUtc,
  parseUtcDateMs,
  resolveDashaAtDate,
  timelineProgressFromDateIso,
  type ChartJsonLike,
  type CompactDashaPeriod,
  type PrimaryDashaSummary,
  type VimshottariNode,
} from '../../../lib/vimshottariHelpers';
import {
  getGrahaArtwork,
  getGrahaArtworkClassName,
} from '../art/grahaArtRegistry';
import { useOptionalAuth } from '../AuthContext';
import { PREVIEW_CHART_JSON } from '../previewFixtures';
import {
  CompactActivePeriodDetailsDrawer,
  CompactDashaTimelinePreview,
  DashaPeriodInterpretationPanel,
  type CompactDashaPreviewLevel,
} from './CompactDashaPreviewDrawers';
import {
  getObservatoryActionButtonClass,
  getObservatoryActionIconClass,
} from '../WhatItMeansBlock';

type CompactPreviewLevel = CompactDashaPreviewLevel;

export interface VimshottariDashaExplorerProps {
  variant: 'compact' | 'comprehensive';
  summary?: PrimaryDashaSummary | null;
  chart?: ChartJsonLike | null;
  profileId?: string | null;
  profileName?: string | null;
  birthDate?: string | null;
  chartVersion?: string | null;
  loading?: boolean;
  mobileCompactLayout?: boolean;
  previewMode?: boolean;
  themeVariant?: 'ivory' | 'violet';
  seasonTitle?: string | null;
  seasonTitleIsPreview?: boolean;
  onNavigateIntelligence?: (
    pillar: 'timing',
    view: 'current-period-overview',
    options?: { entityRef?: string }
  ) => void;
}

function useIsDesktopMd(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true;
    }
    return window.matchMedia('(min-width: 1024px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleChange = () => setIsDesktop(mq.matches);
    handleChange();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  return isDesktop;
}

const CompactDashaLevelCard: React.FC<{
  label: string;
  sublabel: string;
  period: CompactDashaPeriod;
  compactMobile?: boolean;
  isActive?: boolean;
  onClick?: () => void;
  expandHint?: string;
}> = ({
  label,
  sublabel,
  period,
  compactMobile = false,
  isActive = false,
  onClick,
  expandHint,
}) => {
  const token = getGrahaAtmosphereToken(period.lord);
  const artwork = getGrahaArtwork(period.lord);
  const progress = computePeriodProgress(period.startDate, period.endDate);
  const countdown = formatHeroDashaCountdown(progress, period.level);
  const pct = Math.min(100, Math.max(0, period.percentElapsed));

  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={isActive}
      className={
        compactMobile
          ? `w-full flex-1 h-full text-left cursor-pointer transition-all duration-200 relative overflow-hidden rounded-2xl border px-4 py-4 sm:px-5 sm:py-5 flex flex-col justify-between gap-3.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D6B8] ${
              isActive
                ? 'border-[#E6D6B8]/75 ring-1 ring-[#E6D6B8]/75 shadow-[inset_0_1px_0_rgba(255,248,225,0.28),0_14px_30px_-10px_rgba(6,5,10,0.72)]'
                : 'border-white/[0.16] hover:border-white/32 hover:-translate-y-0.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_12px_28px_-12px_rgba(6,5,10,0.62)]'
            }`
          : `w-full flex-1 h-full text-left cursor-pointer transition-all duration-200 relative overflow-hidden rounded-2xl border px-4 py-4 sm:px-5 sm:py-5 flex flex-col justify-between gap-3.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D6B8] ${
              isActive
                ? 'border-[#E6D6B8]/75 ring-1 ring-[#E6D6B8]/75 shadow-[inset_0_1px_0_rgba(255,248,225,0.28),0_14px_30px_-10px_rgba(6,5,10,0.72)]'
                : 'border-white/[0.16] hover:border-white/32 hover:-translate-y-0.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_12px_28px_-12px_rgba(6,5,10,0.62)]'
            }`
      }
      style={
        artwork
          ? { backgroundColor: token.deepTone }
          : {
              backgroundImage: `linear-gradient(135deg, ${token.deepTone} 0%, ${token.surfaceMid} 58%, ${token.deepTone} 100%)`,
            }
      }
    >
      {artwork && (
        <>
          <img
            src={artwork}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className={getGrahaArtworkClassName(period.lord)}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0E0B14]/76 via-[#0E0B14]/40 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0B14]/60 via-transparent to-[#0E0B14]/28"
          />
        </>
      )}

      <div className="relative z-10 min-w-0">
        <div className="flex items-baseline justify-between gap-2 min-w-0">
          <span
            className="text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-[0.12em] truncate"
            style={{ color: token.orbCore }}
          >
            {label}
          </span>
          <span className="tabular-nums text-[11px] sm:text-[11.5px] font-medium text-[#FAF7F2]/80 whitespace-nowrap shrink-0">
            {pct.toFixed(1)}% elapsed
          </span>
        </div>

        <div className="mt-1.5 min-w-0">
          <p className="text-[19px] sm:text-[21px] font-semibold tracking-[-0.02em] text-[#FAF7F2] truncate leading-snug">
            {period.lord}
          </p>
          <p className="text-[11.5px] sm:text-[12px] text-[#FAF7F2]/76 truncate">
            {sublabel}
          </p>
        </div>

        {/* Inverted hierarchy: remaining duration / days left as the primary focal figure */}
        <div className="mt-3 sm:mt-3.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
          <span
            className={
              compactMobile
                ? 'text-[24px] sm:text-[28px] font-bold tracking-[-0.03em] tabular-nums text-[#FAF7F2] leading-none'
                : 'text-[26px] sm:text-[29px] font-bold tracking-[-0.03em] tabular-nums text-[#FAF7F2] leading-none'
            }
          >
            {countdown.primaryValue}
          </span>
          {countdown.primaryUnit && (
            <span className="text-[12.5px] sm:text-[13px] font-medium text-[#FAF7F2]/82">
              {countdown.primaryUnit}
            </span>
          )}
          {countdown.secondaryDetail && (
            <span className="w-full mt-1 text-[11.5px] sm:text-[12px] font-medium tabular-nums text-[#FAF7F2]/78">
              {countdown.secondaryDetail}
            </span>
          )}
        </div>
      </div>

      <div className="relative z-10 space-y-2 pt-1">
        <div className="relative h-2 w-full rounded-full bg-white/[0.16] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${pct}%`,
              background: `linear-gradient(90deg, ${token.highlight} 0%, ${token.orbCore} 100%)`,
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-[11.5px] tabular-nums text-[#FAF7F2]/78">
          <span className="truncate">
            {formatDashaDate(period.startDate)} – {formatDashaDate(period.endDate)}
          </span>
          <span
            className={`inline-flex items-center gap-1 shrink-0 font-medium ${
              isActive ? 'text-[#E6D6B8]' : 'text-[#FAF7F2]/75'
            }`}
          >
            {expandHint && <span className="text-[10.5px]">{expandHint}</span>}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                isActive ? 'rotate-180 text-[#E6D6B8]' : ''
              }`}
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </button>
  );
};

export const VimshottariDashaExplorer: React.FC<VimshottariDashaExplorerProps> = ({
  variant,
  summary: propSummary,
  chart,
  profileId,
  profileName,
  birthDate,
  chartVersion,
  loading = false,
  mobileCompactLayout = false,
  previewMode = false,
  themeVariant = 'ivory',
  seasonTitle = null,
  seasonTitleIsPreview = false,
  onNavigateIntelligence,
}) => {
  const auth = useOptionalAuth();
  const isPreviewMode = Boolean(auth?.isPreviewMode);
  const getAccessToken = auth?.getAccessToken;
  const isDesktopMd = useIsDesktopMd();

  const [activeTimelineLevel, setActiveTimelineLevel] = useState<CompactPreviewLevel | null>(
    null
  );
  const [detailsExpanded, setDetailsExpanded] = useState(false);

  const lazyChartCacheRef = useRef<Map<string, ChartJsonLike>>(new Map());
  const lazyFetchTargetRef = useRef<string | null>(null);
  const [lazyChart, setLazyChart] = useState<ChartJsonLike | null>(null);
  const [loadingLazyChart, setLoadingLazyChart] = useState(false);
  const [lazyChartError, setLazyChartError] = useState<string | null>(null);

  // ---------------------------------------------------------------------------
  // VARIANT 1: COMPACT HOME EXPLORER (Independent of Chart Intelligence snapshots)
  // ---------------------------------------------------------------------------
  const compactSummary = useMemo<PrimaryDashaSummary | null>(() => {
    if (propSummary) return propSummary;
    if (chart?.vimshottari?.timeline && chart.vimshottari.timeline.length > 0) {
      return extractCompactPrimaryDashaSummary({
        profileId: profileId || 'primary',
        profileName: profileName || chart.meta?.name || 'Primary Profile',
        birthDate: birthDate || chart.meta?.birthDate || null,
        chartJson: chart,
      });
    }
    return null;
  }, [propSummary, chart, profileId, profileName, birthDate]);

  const resolvedCompactProfileId = compactSummary?.profileId || profileId || null;

  useEffect(() => {
    setActiveTimelineLevel(null);
    setDetailsExpanded(false);
    setLazyChartError(null);
    setLoadingLazyChart(false);
    lazyFetchTargetRef.current = resolvedCompactProfileId;
    if (resolvedCompactProfileId && lazyChartCacheRef.current.has(resolvedCompactProfileId)) {
      setLazyChart(lazyChartCacheRef.current.get(resolvedCompactProfileId) ?? null);
    } else {
      setLazyChart(null);
    }
  }, [resolvedCompactProfileId]);

  const ensureCompactChartLoaded = useCallback(
    async (forceRetry = false) => {
      if (chart) return;
      const targetId = resolvedCompactProfileId;
      if (!targetId) {
        setLazyChartError('Select a birth profile to inspect full planetary timelines.');
        return;
      }

      if (isPreviewMode) {
        const previewChart = PREVIEW_CHART_JSON as unknown as ChartJsonLike;
        lazyChartCacheRef.current.set(targetId, previewChart);
        setLazyChart(previewChart);
        setLazyChartError(null);
        return;
      }

      if (!forceRetry && lazyChartCacheRef.current.has(targetId)) {
        setLazyChart(lazyChartCacheRef.current.get(targetId) ?? null);
        setLazyChartError(null);
        return;
      }

      if (!getAccessToken) {
        setLazyChartError('Sign in to load full planetary timeline details.');
        return;
      }

      lazyFetchTargetRef.current = targetId;
      setLoadingLazyChart(true);
      setLazyChartError(null);
      try {
        const token = await getAccessToken();
        if (!token) {
          if (lazyFetchTargetRef.current === targetId) {
            setLazyChartError('Session unavailable. Please sign in again to load chart details.');
          }
          return;
        }
        const res = await fetch(`/api/profiles/${encodeURIComponent(targetId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          profile?: { chart_json?: ChartJsonLike | null };
          error?: string;
        };
        if (lazyFetchTargetRef.current !== targetId) return;
        if (!res.ok || !data.profile?.chart_json) {
          setLazyChartError(data.error || 'Unable to load full Dasha timeline right now.');
          return;
        }
        lazyChartCacheRef.current.set(targetId, data.profile.chart_json);
        setLazyChart(data.profile.chart_json);
      } catch {
        if (lazyFetchTargetRef.current === targetId) {
          setLazyChartError('Unable to load full Dasha timeline right now.');
        }
      } finally {
        if (lazyFetchTargetRef.current === targetId) {
          setLoadingLazyChart(false);
        }
      }
    },
    [chart, resolvedCompactProfileId, isPreviewMode, getAccessToken]
  );

  const handleToggleCompactLevel = useCallback(
    (level: CompactPreviewLevel) => {
      setActiveTimelineLevel((prev) => {
        const next = prev === level ? null : level;
        if (next) {
          void ensureCompactChartLoaded();
        }
        return next;
      });
    },
    [ensureCompactChartLoaded]
  );

  const handleToggleCompactDetails = useCallback(() => {
    setDetailsExpanded((prev) => {
      const next = !prev;
      if (next) {
        void ensureCompactChartLoaded();
      }
      return next;
    });
  }, [ensureCompactChartLoaded]);

  const resolvedCompactChart = chart || lazyChart;

  if (variant === 'compact') {
    if (loading) {
      return (
        <section
          aria-label="Current Vimshottari Dasha period loading"
          className={
            mobileCompactLayout
              ? 'rounded-2xl sm:rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-6 space-y-3 sm:space-y-4 animate-pulse'
              : 'rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-6 space-y-4 animate-pulse'
          }
        >
          <div
            className={
              mobileCompactLayout
                ? 'h-5 sm:h-6 w-44 sm:w-52 rounded-lg bg-[#EAE3D7]'
                : 'h-6 w-52 rounded-lg bg-[#EAE3D7]'
            }
          />
          <div
            className={
              mobileCompactLayout
                ? 'grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3'
                : 'grid grid-cols-1 md:grid-cols-3 gap-3'
            }
          >
            <div
              className={
                mobileCompactLayout
                  ? 'h-20 sm:h-28 rounded-xl sm:rounded-2xl bg-[#F1ECE3]'
                  : 'h-28 rounded-2xl bg-[#F1ECE3]'
              }
            />
            <div
              className={
                mobileCompactLayout
                  ? 'h-20 sm:h-28 rounded-xl sm:rounded-2xl bg-[#F1ECE3]'
                  : 'h-28 rounded-2xl bg-[#F1ECE3]'
              }
            />
            <div
              className={
                mobileCompactLayout
                  ? 'h-20 sm:h-28 rounded-xl sm:rounded-2xl bg-[#F1ECE3]'
                  : 'h-28 rounded-2xl bg-[#F1ECE3]'
              }
            />
          </div>
        </section>
      );
    }

    if (!compactSummary) {
      return (
        <section
          aria-label="Current Vimshottari Dasha period"
          className={
            mobileCompactLayout
              ? 'rounded-2xl sm:rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4'
              : 'rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4'
          }
        >
          <div className="space-y-1.5 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              Vimshottari Dasha
            </p>
            <h2
              className={
                mobileCompactLayout
                  ? "font-['Plus_Jakarta_Sans',-apple-system,BlinkMacSystemFont,sans-serif] text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em]"
                  : "font-['Plus_Jakarta_Sans',-apple-system,BlinkMacSystemFont,sans-serif] text-2xl font-semibold text-[#3D3830] tracking-[-0.02em]"
              }
            >
              Add a birth chart to unlock your live Dasha countdown
            </h2>
            <p
              className={
                mobileCompactLayout
                  ? 'text-sm sm:text-base text-[#5C5449] leading-relaxed max-w-2xl'
                  : 'text-base text-[#5C5449] leading-relaxed max-w-2xl'
              }
            >
              Track your active Mahadasha, Antardasha, and Pratyantardasha transitions alongside plain-English chart insights.
            </p>
          </div>
          <Link
            to="/app/profiles?new=1"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Add Birth Profile</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      );
    }

    const md = compactSummary.mahadasha;
    const ad = compactSummary.antardasha;
    const pd = compactSummary.pratyantardasha;
    const periodCount = 1 + (ad ? 1 : 0) + (pd ? 1 : 0);
    const periodGridClass =
      periodCount === 3
        ? 'grid grid-cols-1 lg:grid-cols-3 items-stretch gap-3 sm:gap-3.5'
        : periodCount === 2
        ? 'grid grid-cols-1 lg:grid-cols-2 items-stretch gap-3 sm:gap-3.5'
        : 'grid grid-cols-1 items-stretch';

    const previewSuffix = previewMode ? '?preview=1' : '';
    const insightsUrl = `/app/timing/dasha-tracker/${encodeURIComponent(
      compactSummary.profileId
    )}${previewSuffix}`;
    const askPrompt = `Walk me through my active ${md.lord} Mahadasha${
      ad ? ` / ${ad.lord} Antardasha` : ''
    }${pd ? ` / ${pd.lord} Pratyantardasha` : ''} period (${formatDashaDateRange(
      (pd || ad || md).startDate,
      (pd || ad || md).endDate
    )}) and how to work with its themes practically.`;
    const askUrlBase = buildAskCouncilUrl({
      profileId: compactSummary.profileId,
      prompt: askPrompt,
      entityRef: `period:dasha:${md.lord}${ad ? `-${ad.lord}` : ''}${pd ? `-${pd.lord}` : ''}`,
    });
    const askUrl = previewMode ? `${askUrlBase}&preview=1` : askUrlBase;

    const containerSurfaceStyle: React.CSSProperties = {
      backgroundColor: '#0E1115',
      backgroundImage: 'linear-gradient(155deg, #161A21 0%, #0E1115 54%, #090B0E 100%)',
      boxShadow: [
        'inset 0 1px 0 rgba(255, 248, 232, 0.16)',
        'inset 0 -18px 34px -22px rgba(6, 7, 10, 0.65)',
        '0 22px 46px -18px rgba(20, 18, 15, 0.36)',
        '0 6px 16px -6px rgba(20, 18, 15, 0.22)',
      ].join(', '),
    };

    const trimmedSeasonTitle = typeof seasonTitle === 'string' ? seasonTitle.trim() : '';

    const renderCompactPreviewPanel = (level: CompactPreviewLevel) =>
      resolvedCompactChart ? (
        <CompactDashaTimelinePreview
          level={level}
          chart={resolvedCompactChart}
          profileId={compactSummary.profileId}
          birthDate={birthDate || compactSummary.birthDate}
          onClose={() => setActiveTimelineLevel(null)}
        />
      ) : (
        <div
          data-preview-slot={level}
          className="rounded-2xl border border-white/[0.14] bg-[#12151B]/78 backdrop-blur-md p-4 sm:p-5 text-[#FAF7F2]"
        >
          {loadingLazyChart ? (
            <div className="flex items-center gap-3 text-sm text-[#FAF7F2]/80">
              <RefreshCw className="h-4 w-4 animate-spin text-[#E6D6B8] shrink-0" />
              <span>Loading {level} timeline…</span>
            </div>
          ) : lazyChartError ? (
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="text-[#F8C4B4]">{lazyChartError}</span>
              <button
                type="button"
                onClick={() => void ensureCompactChartLoaded(true)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.10] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-white/[0.18] transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#E6D6B8]" />
                <span>Retry</span>
              </button>
            </div>
          ) : null}
        </div>
      );

    return (
      <section
        aria-label="Current Vimshottari Dasha period"
        className={
          mobileCompactLayout
            ? "relative rounded-2xl sm:rounded-3xl overflow-hidden border border-white/[0.14] text-[#FAF7F2] font-['Plus_Jakarta_Sans',-apple-system,BlinkMacSystemFont,sans-serif]"
            : "relative rounded-3xl overflow-hidden border border-white/[0.14] text-[#FAF7F2] font-['Plus_Jakarta_Sans',-apple-system,BlinkMacSystemFont,sans-serif]"
        }
        style={containerSurfaceStyle}
      >
        {/* Subtle plain obsidian sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.03] via-transparent to-black/35"
        />

        <div
          className={
            mobileCompactLayout
              ? 'relative z-10 p-4 sm:p-6 space-y-3.5 sm:space-y-4'
              : 'relative z-10 p-5 sm:p-6 space-y-4'
          }
        >
          {/* Unified Header Row */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
            <div className="space-y-1 min-w-0">
              <div
                className={
                  mobileCompactLayout
                    ? 'flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-[#FAF7F2]/76'
                    : 'flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#FAF7F2]/76'
                }
              >
                <span className="font-semibold uppercase tracking-[0.14em] text-[#E6D6B8]">
                  Active Vimshottari Dasha
                </span>
                <span aria-hidden="true" className="text-[#FAF7F2]/45">·</span>
                <span className="truncate font-semibold text-[#FAF7F2]">
                  {compactSummary.profileName}
                </span>
                {compactSummary.ascendantSign && (
                  <>
                    <span aria-hidden="true" className="text-[#FAF7F2]/45">·</span>
                    <span>{compactSummary.ascendantSign} Lagna</span>
                  </>
                )}
                {compactSummary.moonSign && (
                  <>
                    <span aria-hidden="true" className="text-[#FAF7F2]/45">·</span>
                    <span>{compactSummary.moonSign} Moon</span>
                  </>
                )}
              </div>

              {trimmedSeasonTitle && (
                <p className="font-sans text-[15px] sm:text-[17px] font-semibold tracking-[-0.01em] text-[#E6D6B8] flex flex-wrap items-center gap-2 pt-0.5">
                  <span>{trimmedSeasonTitle}</span>
                  {seasonTitleIsPreview && (
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FAF7F2]/75 border border-white/20 rounded-md px-1.5 py-0.5">
                      Preview
                    </span>
                  )}
                </p>
              )}

              <h2
                className={
                  mobileCompactLayout
                    ? 'font-sans text-[20px] sm:text-[24px] font-bold tracking-[-0.025em] text-[#FAF7F2] leading-tight flex flex-wrap items-center gap-x-2'
                    : 'font-sans text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#FAF7F2] leading-tight flex flex-wrap items-center gap-x-2'
                }
              >
                <span>{md.lord}</span>
                {ad && (
                  <>
                    <span aria-hidden="true" className="text-[#FAF7F2]/45 font-normal">
                      ›
                    </span>
                    <span>{ad.lord}</span>
                  </>
                )}
                {pd && (
                  <>
                    <span aria-hidden="true" className="text-[#FAF7F2]/45 font-normal">
                      ›
                    </span>
                    <span>{pd.lord}</span>
                  </>
                )}
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0 w-full sm:w-auto">
              <Link
                to={insightsUrl}
                className="min-h-[36px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C7AC7B] bg-[#D2BD96] px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-[#171512] hover:bg-[#DFCCA7] active:scale-[0.98] motion-reduce:transform-none transition-colors whitespace-nowrap"
              >
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span>Dasha Full View</span>
              </Link>
              <Link
                to={askUrl}
                className="min-h-[36px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.07] px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-white/[0.13] hover:border-white/[0.22] active:scale-[0.98] motion-reduce:transform-none transition-colors whitespace-nowrap"
              >
                <MessageSquare className="h-3.5 w-3.5 text-[#D2BD96] shrink-0" />
                <span>Ask Council</span>
              </Link>
            </div>
          </div>

          {/* 3 Active Planetary Period Plates — mobile uses inline accordion immediately beneath tapped card */}
          <div className={periodGridClass}>
            <div className="flex flex-col h-full gap-3 min-w-0">
              <CompactDashaLevelCard
                label="Mahadasha"
                sublabel="Multi-year major period"
                period={md}
                compactMobile={mobileCompactLayout}
                isActive={activeTimelineLevel === 'mahadasha'}
                onClick={() => handleToggleCompactLevel('mahadasha')}
                expandHint={activeTimelineLevel === 'mahadasha' ? 'Hide' : 'Timeline'}
              />
              {!isDesktopMd && activeTimelineLevel === 'mahadasha' && (
                <div className="min-w-0">{renderCompactPreviewPanel('mahadasha')}</div>
              )}
            </div>
            {ad && (
              <div className="flex flex-col h-full gap-3 min-w-0">
                <CompactDashaLevelCard
                  label="Antardasha"
                  sublabel={`Inside ${md.lord} Mahadasha`}
                  period={ad}
                  compactMobile={mobileCompactLayout}
                  isActive={activeTimelineLevel === 'antardasha'}
                  onClick={() => handleToggleCompactLevel('antardasha')}
                  expandHint={activeTimelineLevel === 'antardasha' ? 'Hide' : 'Timeline'}
                />
                {!isDesktopMd && activeTimelineLevel === 'antardasha' && (
                  <div className="min-w-0">{renderCompactPreviewPanel('antardasha')}</div>
                )}
              </div>
            )}
            {pd && (
              <div className="flex flex-col h-full gap-3 min-w-0">
                <CompactDashaLevelCard
                  label="Pratyantardasha"
                  sublabel="Immediate seasonal focus"
                  period={pd}
                  compactMobile={mobileCompactLayout}
                  isActive={activeTimelineLevel === 'pratyantardasha'}
                  onClick={() => handleToggleCompactLevel('pratyantardasha')}
                  expandHint={activeTimelineLevel === 'pratyantardasha' ? 'Hide' : 'Timeline'}
                />
                {!isDesktopMd && activeTimelineLevel === 'pratyantardasha' && (
                  <div className="min-w-0">{renderCompactPreviewPanel('pratyantardasha')}</div>
                )}
              </div>
            )}
          </div>

          {/* Desktop Expandable Preview Timeline (Read-only Cosmic Preview, unchanged below 3-card row) */}
          {isDesktopMd &&
            activeTimelineLevel !== null &&
            renderCompactPreviewPanel(activeTimelineLevel)}

          {/* Seamless Next Transition Strip + Downward-Arrow Toggle */}
          <div
            className={
              mobileCompactLayout
                ? 'pt-2.5 sm:pt-3 border-t border-white/[0.12] flex flex-wrap items-center justify-between gap-2.5 text-xs sm:text-[13px] text-[#FAF7F2]/80'
                : 'pt-3 border-t border-white/[0.12] flex flex-wrap items-center justify-between gap-2.5 text-[13px] text-[#FAF7F2]/80'
            }
          >
            {compactSummary.nextTransitionDate && compactSummary.nextTransitionLabel ? (
              <div className="flex items-center gap-2 min-w-0">
                <Clock className="h-4 w-4 text-[#E6D6B8] shrink-0" />
                <span>
                  <strong className="font-semibold text-[#FAF7F2]">
                    {compactSummary.nextTransitionLabel}
                  </strong>{' '}
                  begins{' '}
                  <span className="tabular-nums font-semibold text-[#FAF7F2]">
                    {formatDashaDate(compactSummary.nextTransitionDate)}
                  </span>
                </span>
              </div>
            ) : (
              <span className="text-xs text-[#FAF7F2]/65">
                Tap any card above to preview upcoming transitions
              </span>
            )}

            <div className="flex flex-wrap items-center gap-2 sm:gap-3 ml-auto">
              <button
                type="button"
                onClick={handleToggleCompactDetails}
                aria-expanded={detailsExpanded}
                className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  detailsExpanded
                    ? 'border-[#D2BD96]/55 bg-white/[0.12] text-[#E6D6B8]'
                    : 'border-white/[0.14] bg-white/[0.06] text-[#FAF7F2] hover:bg-white/[0.12]'
                }`}
              >
                <span>Planetary details</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    detailsExpanded ? 'rotate-180 text-[#E6D6B8]' : 'text-[#D2BD96]'
                  }`}
                  aria-hidden="true"
                />
              </button>

              <Link
                to={`/app/insights/${encodeURIComponent(compactSummary.profileId)}${
                  previewMode ? '?preview=1' : ''
                }`}
                className="min-h-[34px] sm:min-h-0 inline-flex items-center gap-1 text-xs font-semibold text-[#D2BD96] hover:text-[#FAF7F2] transition-colors whitespace-nowrap"
              >
                <span>Chart Insights</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Expandable Active Period Details Drawer */}
          {detailsExpanded &&
            (resolvedCompactChart ? (
              <CompactActivePeriodDetailsDrawer
                chart={resolvedCompactChart}
                profileId={compactSummary.profileId}
                profileName={compactSummary.profileName}
                birthDate={birthDate || compactSummary.birthDate}
                chartVersion={chartVersion || resolvedCompactChart.meta?.ayanamsha}
                onClose={() => setDetailsExpanded(false)}
              />
            ) : (
              <div
                data-details-slot="true"
                className="rounded-2xl border border-white/[0.14] bg-[#12151B]/78 backdrop-blur-md p-4 sm:p-5 text-[#FAF7F2]"
              >
                {loadingLazyChart ? (
                  <div className="flex items-center gap-3 text-sm text-[#FAF7F2]/80">
                    <RefreshCw className="h-4 w-4 animate-spin text-[#E6D6B8] shrink-0" />
                    <span>Loading active planetary details…</span>
                  </div>
                ) : lazyChartError ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                    <span className="text-[#F8C4B4]">{lazyChartError}</span>
                    <button
                      type="button"
                      onClick={() => void ensureCompactChartLoaded(true)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.10] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-white/[0.18] transition-colors cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-[#E6D6B8]" />
                      <span>Retry</span>
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // VARIANT 2: COMPREHENSIVE INTERACTIVE TIMELINE (Chart Insights & Birth Charts)
  // ---------------------------------------------------------------------------
  const timeline = chart?.vimshottari?.timeline || [];
  const todayIso = useMemo(() => getTodayIsoUtc(), []);
  const resolvedBirthDate =
    birthDate || chart?.meta?.birthDate || timeline[0]?.startDate || null;

  const timelineModel = useMemo(
    () => buildTimelineWithAges(timeline, resolvedBirthDate, 85, todayIso),
    [timeline, resolvedBirthDate, todayIso]
  );

  const clampDateToTimeline = (iso: string): string => {
    const ms = parseUtcDateMs(iso);
    if (!Number.isFinite(ms)) return timelineModel.windowStartIso;
    if (ms < timelineModel.windowStartMs) return timelineModel.windowStartIso;
    if (ms >= timelineModel.windowEndMs) return timelineModel.windowEndIso;
    return iso;
  };

  const [selectedDateIso, setSelectedDateIso] = useState<string>(() =>
    clampDateToTimeline(todayIso)
  );

  // Sync cleanly when switching profiles
  useEffect(() => {
    setSelectedDateIso(clampDateToTimeline(todayIso));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId, resolvedBirthDate, timelineModel.windowStartIso]);

  const resolvedStack = useMemo(
    () => resolveDashaAtDate(timeline, selectedDateIso, todayIso, resolvedBirthDate),
    [timeline, selectedDateIso, todayIso, resolvedBirthDate]
  );

  const selectedMd = resolvedStack.mahadasha;
  const selectedAd = resolvedStack.antardasha;
  const selectedPd = resolvedStack.pratyantardasha;

  const sliderValue = useMemo(
    () => timelineProgressFromDateIso(timelineModel, selectedDateIso),
    [timelineModel, selectedDateIso]
  );

  const isViewingToday = selectedDateIso === todayIso;
  const selectedAgeYears = useMemo(
    () => computeAgeAtDate(resolvedBirthDate, selectedDateIso),
    [resolvedBirthDate, selectedDateIso]
  );

  const handleSelectNode = (node: VimshottariNode) => {
    const startMs = parseUtcDateMs(node.startDate);
    const endMs = parseUtcDateMs(node.endDate);
    const todayMs = parseUtcDateMs(todayIso);
    if (Number.isFinite(todayMs) && todayMs >= startMs && todayMs < endMs) {
      setSelectedDateIso(todayIso);
      return;
    }
    setSelectedDateIso(node.startDate);
  };

  const selectedPlanetInsights = useMemo(() => {
    const lords = [selectedMd?.lord, selectedAd?.lord, selectedPd?.lord].filter(
      (x): x is string => Boolean(x)
    );
    return lords.map((lord, idx) => ({
      role:
        idx === 0
          ? 'Mahadasha Lord'
          : idx === 1
          ? 'Antardasha Lord'
          : 'Pratyantardasha Lord',
      insight: extractPlanetDashaInsight(lord, chart),
    }));
  }, [selectedMd?.lord, selectedAd?.lord, selectedPd?.lord, chart]);

  if (timeline.length === 0) {
    return (
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 text-center space-y-2">
        <p className="font-sans text-base font-semibold text-[#3D3830]">
          Vimshottari Timeline Unavailable
        </p>
        <p className="text-sm text-[#5C5449]">
          Recompile this profile chart to generate Vimshottari Dasha periods.
        </p>
      </div>
    );
  }

  const activeMdProgress = computePeriodProgress(
    selectedMd?.startDate || timelineModel.windowStartIso,
    selectedMd?.endDate || timelineModel.windowEndIso,
    todayIso
  );
  const activeAdProgress = selectedAd
    ? computePeriodProgress(selectedAd.startDate, selectedAd.endDate, todayIso)
    : null;
  const activePdProgress = selectedPd
    ? computePeriodProgress(selectedPd.startDate, selectedPd.endDate, todayIso)
    : null;

  const focusedNode = selectedPd || selectedAd || selectedMd;
  const focusedProgress = activePdProgress || activeAdProgress || activeMdProgress;
  const mdChildren = selectedMd?.children || [];
  const adChildren = selectedAd?.children || [];

  const mdRibbonTotalMs = Math.max(
    1,
    parseUtcDateMs(selectedMd?.endDate || timelineModel.windowEndIso) -
      parseUtcDateMs(selectedMd?.startDate || timelineModel.windowStartIso)
  );
  const adRibbonTotalMs = Math.max(
    1,
    parseUtcDateMs(selectedAd?.endDate || timelineModel.windowEndIso) -
      parseUtcDateMs(selectedAd?.startDate || timelineModel.windowStartIso)
  );

  const askCouncilPrompt = `Interpret this Vimshottari period for ${
    profileName || chart?.meta?.name || 'this chart'
  }: ${selectedMd?.lord || ''} Mahadasha${
    selectedAd ? ` › ${selectedAd.lord} Antardasha` : ''
  }${selectedPd ? ` › ${selectedPd.lord} Pratyantardasha` : ''} (${
    focusedNode ? formatDashaDateRange(focusedNode.startDate, focusedNode.endDate) : ''
  }${
    selectedAgeYears !== null ? `, around age ${selectedAgeYears} yrs` : ''
  }). Focus on natal lordships, placement strength, and grounded practical timing themes.`;

  const entityRef = `period:dasha:${selectedMd?.lord || 'unknown'}${
    selectedAd ? `-${selectedAd.lord}` : ''
  }${selectedPd ? `-${selectedPd.lord}` : ''}`;

  const videosTopicSlug =
    selectedMd && selectedAd
      ? `vedic-dasha-${selectedMd.lord.toLowerCase()}-md-${selectedAd.lord.toLowerCase()}-ad`
      : selectedMd
      ? `vedic-mahadasha-${selectedMd.lord.toLowerCase()}`
      : null;

  return (
    <div className="space-y-6 min-w-0">
      {/* HERO & SYNCHRONIZED AGE / DATE SCRUBBER */}
      <section className="rounded-3xl overflow-hidden border border-[#3D3830]/15 bg-[#FDFBF7] shadow-[0_14px_34px_-24px_rgba(37,34,30,0.28)]">
        <div className="bg-[#25221E] text-[#F4EFE6] px-5 py-5 sm:px-7 sm:py-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#C7BFA9]">
                <span className="font-semibold uppercase tracking-[0.14em] text-[#B8965A] whitespace-nowrap">
                  Vimshottari Dasha
                </span>
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[#F4EFE6]">
                    {formatDashaDate(selectedDateIso)}
                  </span>
                  {selectedAgeYears !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-[#B8965A]">
                        Age {selectedAgeYears} yrs
                      </span>
                    </>
                  )}
                </span>
              </div>
              <h3 className="font-sans text-xl sm:text-2xl font-bold text-[#F4EFE6] tracking-[-0.02em] leading-snug">
                {selectedMd?.lord || '—'}
                {selectedAd ? ` › ${selectedAd.lord}` : ''}
                {selectedPd ? ` › ${selectedPd.lord}` : ''}
              </h3>
            </div>

            <div className="grid grid-cols-2 lg:flex lg:items-center gap-2 shrink-0 w-full lg:w-auto">
              <button
                type="button"
                onClick={() => setSelectedDateIso(clampDateToTimeline(todayIso))}
                className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 lg:px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isViewingToday
                    ? 'border border-[#F4EFE6]/18 bg-[#2F2B26] text-[#E6D3B3]'
                    : 'border border-[#C7AC7B] bg-[#D2BD96] text-[#171512] hover:bg-[#DFCCA7]'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                <span>{isViewingToday ? 'Viewing Today' : 'Jump to Today'}</span>
              </button>

              {onNavigateIntelligence && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigateIntelligence('timing', 'current-period-overview')
                  }
                  className="min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#F4EFE6]/18 bg-[#2F2B26] px-2.5 lg:px-3.5 py-1.5 text-xs font-semibold text-[#F4EFE6] hover:bg-[#3A352E] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span className="sm:hidden">Timing</span>
                  <span className="hidden sm:inline">Timing Intelligence</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#D2BD96] shrink-0" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive Birth-to-Age-80+ Scrubber */}
          <div className="space-y-2 rounded-2xl bg-[#2F2B26] border border-[#F4EFE6]/10 px-4 py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#C7BFA9]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#F4EFE6]">
                <Calendar className="h-3.5 w-3.5 text-[#B8965A]" />
                <span>Scrub Across Life Timeline</span>
              </span>
              <span className="font-mono tabular-nums text-xs text-[#E6D3B3]">
                {formatDashaMonthYear(timelineModel.windowStartIso)} →{' '}
                {formatDashaMonthYear(timelineModel.windowEndIso)}
              </span>
            </div>

            <div className="relative pt-1 pb-1">
              {timelineModel.todayPct !== null && (
                <div
                  className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#B8965A]/80 z-10"
                  style={{ left: `${timelineModel.todayPct}%` }}
                  aria-hidden="true"
                />
              )}
              <input
                type="range"
                min={0}
                max={1000}
                step={1}
                value={sliderValue}
                onChange={(e) => {
                  const nextIso = dateIsoFromTimelineProgress(
                    timelineModel,
                    Number(e.target.value)
                  );
                  setSelectedDateIso(nextIso);
                }}
                aria-label="Scrub Vimshottari Dasha timeline by birth to age 80+"
                className="w-full h-2.5 rounded-full appearance-none bg-[#4A453D] accent-[#B8965A] cursor-pointer relative z-20"
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#C7BFA9]">
              <span>Birth ({timelineModel.windowStartIso.slice(0, 4)})</span>
              {timelineModel.todayPct !== null && (
                <span className="text-[#B8965A] font-semibold">
                  Today ({todayIso.slice(0, 4)})
                </span>
              )}
              <span>
                Age{' '}
                {Math.round(
                  computeAgeAtDate(resolvedBirthDate, timelineModel.windowEndIso) ?? 80
                )}{' '}
                ({timelineModel.windowEndIso.slice(0, 4)})
              </span>
            </div>
          </div>
        </div>

        {/* TIER 1: PROPORTIONAL MAHADASHA TIMELINE (Birth to Age 80+) */}
        <div className="p-4 sm:p-6 space-y-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <h4 className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em] text-[#8B7355]">
                1. Mahadasha Periods (Birth to Age 85)
              </h4>
              <span className="text-[11.5px] sm:text-xs text-[#6B6256]">
                Tap any period or scrub above
              </span>
            </div>

            {/* Proportional Segmented Bar */}
            <div className="relative pt-5 pb-1">
              {timelineModel.todayPct !== null && (
                <div
                  className="pointer-events-none absolute top-0 bottom-0 z-20 flex flex-col items-center -translate-x-1/2"
                  style={{ left: `${timelineModel.todayPct}%` }}
                >
                  <span className="rounded-md bg-[#25221E] px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#F4EFE6] whitespace-nowrap shadow-xs">
                    Today
                  </span>
                  <div className="w-0.5 flex-1 bg-[#25221E]" />
                </div>
              )}

              <div className="flex w-full h-12 rounded-2xl overflow-hidden border border-[#3D3830]/15 bg-[#F1ECE3]">
                {timelineModel.segments.map((seg) => {
                  const theme = getPlanetColorTheme(seg.node.lord);
                  const isSelected =
                    selectedMd?.lord === seg.node.lord &&
                    selectedMd?.startDate === seg.node.startDate;
                  return (
                    <button
                      key={`${seg.node.lord}-${seg.startDate}`}
                      type="button"
                      onClick={() => handleSelectNode(seg.node)}
                      title={`${seg.node.lord} Mahadasha: ${formatDashaDateRange(
                        seg.startDate,
                        seg.endDate
                      )}`}
                      style={{
                        width: `${Math.max(seg.widthPct, 1.5)}%`,
                        backgroundColor:
                          seg.status === 'future' ? '#F7F3EC' : theme.bg,
                        borderRight: '1px solid rgba(61, 56, 48, 0.14)',
                      }}
                      className={`relative h-full flex items-center justify-center overflow-hidden transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3D3830] ${
                        isSelected
                          ? 'ring-2 ring-inset ring-[#25221E] z-10'
                          : 'hover:brightness-95'
                      }`}
                    >
                      {/* Elapsed fill bar behind text */}
                      <span
                        className="pointer-events-none absolute inset-y-0 left-0 transition-all"
                        style={{
                          width: `${seg.percentElapsed}%`,
                          backgroundColor: theme.accent,
                          opacity: isSelected ? 0.28 : 0.16,
                        }}
                        aria-hidden="true"
                      />
                      {seg.widthPct >= 10 && (
                        <span
                          className="relative z-10 px-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap"
                          style={{ color: theme.text }}
                        >
                          {seg.node.lord}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Age Markers 0..80 */}
            {timelineModel.ageMarkers.length > 0 && (
              <div className="relative h-5 text-[11px] font-mono tabular-nums text-[#8B8275] select-none">
                {timelineModel.ageMarkers.map((marker) => (
                  <span
                    key={marker.age}
                    style={{
                      left: `${marker.pct}%`,
                      transform:
                        marker.pct < 5
                          ? 'translateX(0%)'
                          : marker.pct > 95
                          ? 'translateX(-100%)'
                          : 'translateX(-50%)',
                    }}
                    className={`absolute top-0 whitespace-nowrap ${
                      marker.age % 20 === 0 ? 'inline' : 'hidden lg:inline'
                    }`}
                  >
                    {marker.label}
                  </span>
                ))}
              </div>
            )}

            {/* Mobile & Quick-Tap Mahadasha Chip Strip (always >=44px tap targets even for short periods) */}
            <div className="flex items-stretch gap-2 overflow-x-auto pb-1 no-scrollbar">
              {timelineModel.segments.map((seg) => {
                const theme = getPlanetColorTheme(seg.node.lord);
                const isSelected =
                  selectedMd?.lord === seg.node.lord &&
                  selectedMd?.startDate === seg.node.startDate;
                return (
                  <button
                    key={`chip-${seg.node.lord}-${seg.startDate}`}
                    type="button"
                    onClick={() => handleSelectNode(seg.node)}
                    className={`min-h-[44px] shrink-0 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#25221E] text-[#F4EFE6] border-[#25221E] shadow-xs'
                        : 'bg-[#FAF7F2] text-[#3D3830] border-[#3D3830]/14 hover:bg-[#F1ECE3]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: theme.accent }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold whitespace-nowrap">
                        {seg.node.lord}
                      </span>
                      <span
                        className={`font-mono tabular-nums text-[10px] ${
                          isSelected ? 'text-[#B8965A]' : 'text-[#8B8275]'
                        }`}
                      >
                        {seg.status === 'current'
                          ? `${Math.round(seg.percentElapsed)}%`
                          : seg.status === 'past'
                          ? 'Done'
                          : `${seg.startDate.slice(0, 4)}`}
                      </span>
                    </div>
                    <div
                      className={`mt-0.5 font-mono tabular-nums text-[11px] whitespace-nowrap ${
                        isSelected ? 'text-[#C7BFA9]' : 'text-[#6B6256]'
                      }`}
                    >
                      {seg.startDate.slice(0, 4)}–{seg.endDate.slice(0, 4)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TIER 2: 9 ANTARDASHAS UNDER SELECTED MAHADASHA */}
          {selectedMd && (
            <div className="pt-4 border-t border-[#3D3830]/10 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <div className="min-w-0">
                  <h4 className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em] text-[#8B7355]">
                    2. Antardashas inside {selectedMd.lord} Mahadasha
                  </h4>
                  <p className="text-xs sm:text-[13px] text-[#5C5449] mt-0.5 tabular-nums">
                    {formatDashaDateRange(selectedMd.startDate, selectedMd.endDate)} ·{' '}
                    {formatDurationLabel(selectedMd.startDate, selectedMd.endDate)} ·{' '}
                    {formatDaysRemaining(activeMdProgress)}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-[11.5px] sm:text-xs font-semibold text-[#3D3830] shrink-0">
                  {activeMdProgress.percentElapsed.toFixed(1)}% elapsed
                </span>
              </div>

              {/* Proportional AD Visual Ribbon */}
              {mdChildren.length > 0 && (
                <div className="flex w-full h-7 rounded-xl overflow-hidden border border-[#3D3830]/12 bg-[#F1ECE3]">
                  {mdChildren.map((ad) => {
                    const adTheme = getPlanetColorTheme(ad.lord);
                    const sMs = parseUtcDateMs(ad.startDate);
                    const eMs = parseUtcDateMs(ad.endDate);
                    const wPct = Math.max(2, ((eMs - sMs) / mdRibbonTotalMs) * 100);
                    const isAdSel =
                      selectedAd?.lord === ad.lord &&
                      selectedAd?.startDate === ad.startDate;
                    const adProg = computePeriodProgress(ad.startDate, ad.endDate, todayIso);
                    return (
                      <button
                        key={`ad-bar-${ad.lord}-${ad.startDate}`}
                        type="button"
                        onClick={() => handleSelectNode(ad)}
                        title={`${selectedMd.lord}/${ad.lord}: ${formatDashaDateRange(
                          ad.startDate,
                          ad.endDate
                        )}`}
                        style={{
                          width: `${wPct}%`,
                          backgroundColor:
                            adProg.status === 'future' ? '#FAF7F2' : adTheme.bg,
                          borderRight: '1px solid rgba(61,56,48,0.12)',
                        }}
                        className={`relative h-full flex items-center justify-center overflow-hidden cursor-pointer ${
                          isAdSel ? 'ring-2 ring-inset ring-[#25221E] z-10' : ''
                        }`}
                      >
                        <span
                          className="pointer-events-none absolute inset-y-0 left-0"
                          style={{
                            width: `${adProg.percentElapsed}%`,
                            backgroundColor: adTheme.accent,
                            opacity: isAdSel ? 0.3 : 0.16,
                          }}
                          aria-hidden="true"
                        />
                        {wPct >= 13 && (
                          <span
                            className="relative z-10 hidden lg:inline text-[11px] font-semibold whitespace-nowrap px-0.5"
                            style={{ color: adTheme.text }}
                          >
                            {ad.lord}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Horizontally Scrollable Labelled Antardasha Cards */}
              <div className="flex gap-2.5 overflow-x-auto pb-2 snap-x">
                {mdChildren.map((ad) => {
                  const adTheme = getPlanetColorTheme(ad.lord);
                  const prog = computePeriodProgress(ad.startDate, ad.endDate, todayIso);
                  const isSel =
                    selectedAd?.lord === ad.lord && selectedAd?.startDate === ad.startDate;
                  return (
                    <button
                      key={`ad-card-${ad.lord}-${ad.startDate}`}
                      type="button"
                      onClick={() => handleSelectNode(ad)}
                      className={`snap-start shrink-0 w-[188px] rounded-2xl border p-3.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                        isSel
                          ? 'bg-[#25221E] text-[#F4EFE6] border-[#25221E] shadow-sm'
                          : 'bg-[#FAF7F2] text-[#3D3830] border-[#3D3830]/14 hover:bg-[#F1ECE3]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: adTheme.accent }}
                            aria-hidden="true"
                          />
                          <span className="font-sans text-sm sm:text-[15px] font-bold truncate">
                            {ad.lord}
                          </span>
                        </div>
                        <span
                          className={`font-mono tabular-nums text-[11px] font-semibold shrink-0 ${
                            isSel
                              ? 'text-[#B8965A]'
                              : prog.status === 'current'
                              ? 'text-[#2D6A4F]'
                              : 'text-[#8B8275]'
                          }`}
                        >
                          {prog.status === 'past'
                            ? '100%'
                            : prog.status === 'future'
                            ? '0%'
                            : `${prog.percentElapsed.toFixed(0)}%`}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <div
                          className={`h-1.5 w-full rounded-full overflow-hidden ${
                            isSel ? 'bg-[#F4EFE6]/15' : 'bg-[#3D3830]/10'
                          }`}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${prog.percentElapsed}%`,
                              backgroundColor: adTheme.accent,
                            }}
                          />
                        </div>
                        <p
                          className={`font-mono tabular-nums text-[11px] leading-snug ${
                            isSel ? 'text-[#C7BFA9]' : 'text-[#5C5449]'
                          }`}
                        >
                          {formatDashaDate(ad.startDate)}
                          <br />
                          {formatDashaDate(ad.endDate)}
                        </p>
                        <p
                          className={`text-[11px] font-medium ${
                            isSel ? 'text-[#E6D3B3]' : 'text-[#8B8275]'
                          }`}
                        >
                          {formatDurationLabel(ad.startDate, ad.endDate)}
                          {prog.status === 'current'
                            ? ` · ${prog.daysRemaining}d left`
                            : ''}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TIER 3: 9 PRATYANTARDASHAS UNDER SELECTED ANTARDASHA */}
          {selectedAd && adChildren.length > 0 && (
            <div className="pt-4 border-t border-[#3D3830]/10 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <div className="min-w-0">
                  <h4 className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em] text-[#8B7355]">
                    3. Pratyantardashas inside {selectedMd?.lord} › {selectedAd.lord}
                  </h4>
                  <p className="text-xs sm:text-[13px] text-[#5C5449] mt-0.5 tabular-nums">
                    {formatDashaDateRange(selectedAd.startDate, selectedAd.endDate)} ·{' '}
                    {formatDurationLabel(selectedAd.startDate, selectedAd.endDate)}
                  </p>
                </div>
                {activeAdProgress && (
                  <span className="font-mono tabular-nums text-[11.5px] sm:text-xs font-semibold text-[#3D3830] shrink-0">
                    {activeAdProgress.status === 'current'
                      ? `${activeAdProgress.daysRemaining} days left`
                      : formatDaysRemaining(activeAdProgress)}
                  </span>
                )}
              </div>

              {/* Proportional PD Visual Ribbon */}
              <div className="flex w-full h-5 rounded-xl overflow-hidden border border-[#3D3830]/12 bg-[#F1ECE3]">
                {adChildren.map((pd) => {
                  const pdTheme = getPlanetColorTheme(pd.lord);
                  const sMs = parseUtcDateMs(pd.startDate);
                  const eMs = parseUtcDateMs(pd.endDate);
                  const wPct = Math.max(2, ((eMs - sMs) / adRibbonTotalMs) * 100);
                  const isPdSel =
                    selectedPd?.lord === pd.lord &&
                    selectedPd?.startDate === pd.startDate;
                  const pdProg = computePeriodProgress(pd.startDate, pd.endDate, todayIso);
                  return (
                    <button
                      key={`pd-bar-${pd.lord}-${pd.startDate}`}
                      type="button"
                      onClick={() => handleSelectNode(pd)}
                      title={`${selectedMd?.lord}/${selectedAd.lord}/${pd.lord}: ${formatDashaDateRange(
                        pd.startDate,
                        pd.endDate
                      )}`}
                      style={{
                        width: `${wPct}%`,
                        backgroundColor:
                          pdProg.status === 'future' ? '#FAF7F2' : pdTheme.bg,
                        borderRight: '1px solid rgba(61,56,48,0.12)',
                      }}
                      className={`relative h-full flex items-center justify-center overflow-hidden cursor-pointer ${
                        isPdSel ? 'ring-2 ring-inset ring-[#25221E] z-10' : ''
                      }`}
                    >
                      <span
                        className="pointer-events-none absolute inset-y-0 left-0"
                        style={{
                          width: `${pdProg.percentElapsed}%`,
                          backgroundColor: pdTheme.accent,
                          opacity: isPdSel ? 0.34 : 0.18,
                        }}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              {/* Horizontally Scrollable Labelled Pratyantardasha Cards */}
              <div className="flex gap-2.5 overflow-x-auto pb-2 snap-x">
                {adChildren.map((pd) => {
                  const pdTheme = getPlanetColorTheme(pd.lord);
                  const prog = computePeriodProgress(pd.startDate, pd.endDate, todayIso);
                  const isSel =
                    selectedPd?.lord === pd.lord && selectedPd?.startDate === pd.startDate;
                  return (
                    <button
                      key={`pd-card-${pd.lord}-${pd.startDate}`}
                      type="button"
                      onClick={() => handleSelectNode(pd)}
                      className={`snap-start shrink-0 w-[166px] rounded-2xl border p-3 text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        isSel
                          ? 'border-[#B8965A] bg-[#F1ECE3] text-[#3D3830] shadow-xs ring-1 ring-[#B8965A]'
                          : 'border-[#3D3830]/12 bg-[#FAF7F2] text-[#3D3830] hover:bg-[#F1ECE3]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-sm truncate">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: pdTheme.accent }}
                            aria-hidden="true"
                          />
                          <span>{pd.lord}</span>
                        </span>
                        <span className="font-mono tabular-nums text-[11px] font-semibold text-[#5C5449]">
                          {prog.status === 'past'
                            ? '100%'
                            : prog.status === 'future'
                            ? '0%'
                            : `${prog.percentElapsed.toFixed(0)}%`}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="h-1.5 w-full rounded-full bg-[#3D3830]/10 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${prog.percentElapsed}%`,
                              backgroundColor: pdTheme.accent,
                            }}
                          />
                        </div>
                        <p className="font-mono tabular-nums text-[11px] text-[#5C5449] leading-snug">
                          {formatDashaDate(pd.startDate)} → {formatDashaDate(pd.endDate)}
                        </p>
                        <p className="text-[11px] text-[#8B8275]">
                          {formatDurationLabel(pd.startDate, pd.endDate)}
                          {prog.status === 'current'
                            ? ` · ${prog.daysRemaining}d left`
                            : ''}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* BOTTOM DYNAMIC "SELECTED LIFE PERIOD" INSIGHT PANEL */}
      <section
        aria-label="Selected Dasha Period"
        className={
          themeVariant === 'violet'
            ? 'rounded-3xl border border-white/[0.08] bg-[#171B21] p-5 sm:p-7 space-y-5 text-[#FAF7F2] shadow-[0_24px_60px_-32px_rgba(14,17,22,0.85)]'
            : 'rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] p-5 sm:p-7 space-y-5'
        }
      >
        <div
          className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b pb-4 ${
            themeVariant === 'violet' ? 'border-white/[0.10]' : 'border-[#3D3830]/10'
          }`}
        >
          <div className="space-y-1 min-w-0">
            <div
              className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${
                themeVariant === 'violet' ? 'text-[#D2BD96]' : 'text-[#8B7355]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span className="font-semibold uppercase tracking-[0.12em]">
                  Selected Dasha Period
                </span>
              </span>
              {selectedAgeYears !== null && (
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-mono tabular-nums font-medium ${
                      themeVariant === 'violet' ? 'text-[#FAF7F2]' : 'text-[#3D3830]'
                    }`}
                  >
                    Age {selectedAgeYears} yrs
                  </span>
                </span>
              )}
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span aria-hidden="true">·</span>
                <span
                className={`font-semibold ${
                  focusedProgress.status === 'current'
                    ? themeVariant === 'violet'
                      ? 'text-[#7EE0B0]'
                      : 'text-[#2D6A4F]'
                    : focusedProgress.status === 'future'
                    ? themeVariant === 'violet'
                      ? 'text-[#E6D6B8]'
                      : 'text-[#7A3E36]'
                    : themeVariant === 'violet'
                    ? 'text-[#B8AECB]'
                    : 'text-[#5C5449]'
                }`}
              >
                {focusedProgress.status === 'current'
                  ? `Active Now (${focusedProgress.percentElapsed.toFixed(1)}%)`
                  : focusedProgress.status === 'future'
                  ? formatDaysRemaining(focusedProgress)
                  : 'Past Period'}
                </span>
              </span>
            </div>

            <h3
              className={`font-sans text-[17px] sm:text-xl lg:text-[22px] font-bold tracking-[-0.015em] leading-snug ${
                themeVariant === 'violet' ? 'text-[#FAF7F2]' : 'text-[#3D3830]'
              }`}
            >
              {selectedMd?.lord} Mahadasha
              {selectedAd ? ` · ${selectedAd.lord} Antardasha` : ''}
              {selectedPd ? ` · ${selectedPd.lord} Pratyantardasha` : ''}
            </h3>

            {focusedNode && (
              <p
                className={`text-xs sm:text-[13px] ${
                  themeVariant === 'violet' ? 'text-[#D9D2C5]' : 'text-[#5C5449]'
                }`}
              >
                <span
                  className={`font-mono tabular-nums font-medium ${
                    themeVariant === 'violet' ? 'text-[#E6D6B8]' : 'text-[#3D3830]'
                  }`}
                >
                  {formatDashaDateRange(focusedNode.startDate, focusedNode.endDate)}
                </span>{' '}
                ({formatDurationLabel(focusedNode.startDate, focusedNode.endDate)})
              </p>
            )}
          </div>

          {themeVariant !== 'violet' && (
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0 w-full sm:w-auto">
              <Link
                to={buildExploreVideosUrl({
                  profileId,
                  lens: 'my_chart',
                  category: 'dashas',
                  topic: videosTopicSlug,
                })}
                className={getObservatoryActionButtonClass({ role: 'videos', theme: 'ivory', compact: true })}
              >
                <PlayCircle
                  className={getObservatoryActionIconClass({ role: 'videos', theme: 'ivory', compact: true })}
                  aria-hidden="true"
                />
                <span>Explore Videos</span>
              </Link>
              <Link
                to={buildAskCouncilUrl({
                  profileId,
                  prompt: askCouncilPrompt,
                  entityRef,
                  chartVersion,
                })}
                className={getObservatoryActionButtonClass({ role: 'council', theme: 'ivory', compact: true })}
              >
                <MessageSquare
                  className={getObservatoryActionIconClass({ role: 'council', theme: 'ivory', compact: true })}
                  aria-hidden="true"
                />
                <span>Ask Council</span>
              </Link>
            </div>
          )}
        </div>

        {/* Selected Dasha Period: level switcher → 3 Lord cards & footnote → large centered bottom action row */}
        {(() => {
          const cardsAndNote = (
            <div className="space-y-5">
              {/* Deterministic Natal Placement Cards for Active MD / AD / PD Lords */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {selectedPlanetInsights.map(({ role, insight }) => {
                  const pTheme = getPlanetColorTheme(insight.planet);
                  const flags: string[] = [];
                  if (insight.dignity) flags.push(insight.dignity);
                  if (insight.isVargottama) flags.push('Vargottama');
                  if (insight.isRetrograde) flags.push('Retrograde');
                  if (insight.isCombust) flags.push('Combust');

                  return (
                    <div
                      key={`${role}-${insight.planet}`}
                      className={
                        themeVariant === 'violet'
                          ? 'rounded-2xl border border-white/[0.08] bg-[#12151B]/88 p-4 space-y-2.5 min-w-0'
                          : 'rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2.5 min-w-0'
                      }
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span
                            className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${
                              themeVariant === 'violet' ? 'text-[#B8AECB]' : 'text-[#8B8275]'
                            }`}
                          >
                            {role}
                          </span>
                          <div className="mt-0.5 flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: pTheme.accent }}
                              aria-hidden="true"
                            />
                            <span
                              className={`font-sans text-base sm:text-lg font-bold ${
                                themeVariant === 'violet' ? 'text-[#FAF7F2]' : 'text-[#3D3830]'
                              }`}
                            >
                              {insight.planet}
                            </span>
                          </div>
                        </div>
                        {insight.house !== null && (
                          <span
                            className={`font-mono tabular-nums text-xs font-semibold rounded-lg px-2.5 py-1 shrink-0 ${
                              themeVariant === 'violet'
                                ? 'bg-white/[0.08] border border-white/[0.10] text-[#E6D6B8]'
                                : 'bg-[#EAE3D7] text-[#3D3830]'
                            }`}
                          >
                            House {insight.house}
                          </span>
                        )}
                      </div>

                      <div
                        className={`space-y-1 text-sm ${
                          themeVariant === 'violet' ? 'text-[#D9D2C5]' : 'text-[#5C5449]'
                        }`}
                      >
                        {insight.sign && (
                          <p
                            className={`font-medium ${
                              themeVariant === 'violet' ? 'text-[#FAF7F2]' : 'text-[#3D3830]'
                            }`}
                          >
                            {insight.sign}
                            {insight.dms ? ` · ${insight.dms}` : ''}
                          </p>
                        )}
                        {insight.nakshatra && (
                          <p>
                            {insight.nakshatra}
                            {insight.pada ? ` · Pada ${insight.pada}` : ''}
                          </p>
                        )}
                        <p>
                          {insight.ownedHouses.length > 0 ? (
                            <>
                              Rules{' '}
                              <span
                                className={`font-medium ${
                                  themeVariant === 'violet' ? 'text-[#FAF7F2]' : 'text-[#3D3830]'
                                }`}
                              >
                                {insight.ownedHouses.map((h) => formatOrdinal(h)).join(' & ')}{' '}
                                {insight.ownedHouses.length > 1 ? 'houses' : 'house'}
                              </span>
                            </>
                          ) : (
                            <span>Nodal amplifier (transmits dispositor)</span>
                          )}
                        </p>
                        {flags.length > 0 && (
                          <p
                            className={`text-xs font-medium ${
                              themeVariant === 'violet' ? 'text-[#E6D6B8]' : 'text-[#775B2B]'
                            }`}
                          >
                            {flags.join(' · ')}
                          </p>
                        )}
                        {insight.kpSignifiesHouses.length > 0 && (
                          <p
                            className={`text-xs font-mono tabular-nums ${
                              themeVariant === 'violet' ? 'text-[#B8AECB]' : 'text-[#6B6256]'
                            }`}
                          >
                            KP Houses: {insight.kpSignifiesHouses.join(', ')}
                          </p>
                        )}
                      </div>

                      <p
                        className={`pt-2 border-t text-sm leading-relaxed ${
                          themeVariant === 'violet'
                            ? 'border-white/[0.08] text-[#D9D2C5]'
                            : 'border-[#3D3830]/10 text-[#5C5449]'
                        }`}
                      >
                        {insight.archetypeNote}.
                      </p>
                    </div>
                  );
                })}
              </div>

              <div
                className={`flex flex-wrap items-center justify-between gap-2 text-xs pt-1 ${
                  themeVariant === 'violet' ? 'text-[#B8AECB]' : 'text-[#6B6256]'
                }`}
              >
                <span className="inline-flex items-start gap-1.5">
                  <Compass
                    className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                      themeVariant === 'violet' ? 'text-[#D2BD96]' : 'text-[#8B7355]'
                    }`}
                  />
                  <span>
                    Deterministic Lahiri Vimshottari calculation ({chart?.meta?.ayanamsha ? 'Sidereal' : '365.2425d/yr'}). Planetary periods signal developmental timing themes rather than fixed outcomes.
                  </span>
                </span>
              </div>
            </div>
          );

          if (themeVariant !== 'violet') {
            return cardsAndNote;
          }

          const prominentBtnClass =
            'w-full lg:w-auto lg:min-w-[196px] min-h-[46px] sm:min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#C7AC7B] bg-[#D2BD96] px-6 sm:px-7 py-3 text-sm sm:text-[15px] font-semibold leading-none text-[#171512] hover:bg-[#DFCCA7] active:scale-[0.98] motion-reduce:transform-none transition-colors duration-150 ease-out whitespace-nowrap cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D2BD96]';
          const prominentIconClass = 'h-4 w-4 shrink-0 text-[#171512]';

          return (
            <DashaPeriodInterpretationPanel
              profileId={profileId}
              profileName={profileName || chart?.meta?.name || null}
              selectedMd={selectedMd}
              selectedAd={selectedAd}
              selectedPd={selectedPd}
              selectedDateIso={selectedDateIso}
              themeVariant="violet"
              previewMode={previewMode || isPreviewMode}
              footerProminent
              middleSlot={cardsAndNote}
              leadingAction={
                <Link
                  to={buildExploreVideosUrl({
                    profileId,
                    lens: 'my_chart',
                    category: 'dashas',
                    topic: videosTopicSlug,
                  })}
                  className={prominentBtnClass}
                >
                  <PlayCircle className={prominentIconClass} aria-hidden="true" />
                  <span>Explore Videos</span>
                </Link>
              }
              buildAskCouncilAction={(identity) => {
                const periodPrompt = `Interpret this Vimshottari period for ${
                  profileName || chart?.meta?.name || 'this chart'
                }: ${identity.subjectLabel} (${formatDashaDateRange(
                  identity.startIsoDate,
                  identity.endExclIsoDate
                )}${
                  selectedAgeYears !== null ? `, around age ${selectedAgeYears} yrs` : ''
                }). Focus on natal lordships, placement strength, and grounded practical timing themes.`;
                return (
                  <Link
                    to={buildAskCouncilUrl({
                      profileId,
                      prompt: periodPrompt,
                      entityRef: `period:dasha:${identity.lordsDisplay.replace(/–/g, '-')}`,
                      chartVersion,
                    })}
                    className={prominentBtnClass}
                  >
                    <MessageSquare className={prominentIconClass} aria-hidden="true" />
                    <span>Ask Council</span>
                  </Link>
                );
              }}
            />
          );
        })()}
      </section>
    </div>
  );
};

export default VimshottariDashaExplorer;
