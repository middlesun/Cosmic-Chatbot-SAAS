import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Brain,
  CalendarDays,
  Clock,
  Compass,
  HeartHandshake,
  Hourglass,
  LayoutGrid,
  Loader2,
  MessageCircle,
  MessageSquare,
  Orbit,
  PlaySquare,
  Plus,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import { countLivingContextSignals } from '../../lib/lifeContextSchema';
import { useAuth } from './AuthContext';
import { formatBalanceUsd } from '../../lib/currency';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import { useWorkspaceDirectory } from './WorkspaceDirectoryContext';
import { useWorkspaceActivity } from './WorkspaceActivityContext';
import { STARTER_EXPERIENCE_IDS, type ExperienceEntry } from '../../lib/experienceDirectory';
import AstrologyModeToggle from './AstrologyModeToggle';
import type { CompiledChartJson } from './ChartViewer';
import CompanionAvatar from './CompanionAvatar';
import LifeContextModal from './LifeContextModal';
import { VimshottariDashaExplorer } from './dasha/VimshottariDashaExplorer';
import { getUserProfileDisplayLabel } from './chatUtilities';
import { PREVIEW_CHART_JSON } from './previewFixtures';
import { PREVIEW_HOME_SUMMARY } from './miniAppsClientData';
import type { HomeSummaryResponse } from './miniAppsTypes';
import { getSupabaseImageUrl } from '../../lib/supabaseAssets';

const aboutHorizonArt = getSupabaseImageUrl('dash_v5_about_1797501757130.jpg');

type HomeSectionId = 'timing' | 'explore' | 'continue' | 'favourites';

/** Ordered default layout ready for future daily_updates insertion & user customization. */
const DEFAULT_HOME_SECTIONS: ReadonlyArray<{ id: HomeSectionId; visible: boolean }> = [
  { id: 'timing', visible: true },
  { id: 'explore', visible: true },
  { id: 'continue', visible: true },
  { id: 'favourites', visible: true },
];

function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function renderHomeAppGlyph(iconKey: string | undefined, className = 'h-4 w-4') {
  switch (iconKey) {
    case 'scroll-text':
      return <ScrollText className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'hourglass':
      return <Hourglass className={className} />;
    case 'orbit':
      return <Orbit className={className} />;
    case 'calendar-days':
      return <CalendarDays className={className} />;
    case 'play-square':
      return <PlaySquare className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'layout-grid':
      return <LayoutGrid className={className} />;
    default:
      return <Compass className={className} />;
  }
}

const chartsFolioArt = getSupabaseImageUrl('dash_v7_charts_1797505028635.jpg');
const discoverPortalArt = getSupabaseImageUrl('dash_v7_discover_1797505027138.jpg');
const lifePortraitArt = getSupabaseImageUrl('dash_v7_portrait_1797505027053.jpg');
const chartInsightsArt = getSupabaseImageUrl('dash_v7_insights_1797505027618.jpg');
const timeTrackerArt = getSupabaseImageUrl('dash_v7_timetracker_1797505821991.jpg');
const chartIntelligenceArt = getSupabaseImageUrl('dash_v7_intelligence_1797505821394.jpg');
const appsObservatoryArt = getSupabaseImageUrl('dash_v7_apps_1797505822507.jpg');
const reportsArchiveArt = getSupabaseImageUrl('dash_v7_reports_1797505822668.jpg');
const vedicGuideArt = getSupabaseImageUrl('guide_vedic_v2_1797513103559.jpg');
const westernGuideArt = getSupabaseImageUrl('guide_western_v2_1797513106961.jpg');
const tarotGuideArt = getSupabaseImageUrl('guide_tarot_1797512488409.jpg');
const numerologyGuideArt = getSupabaseImageUrl('guide_numerology_v2_1797513104658.jpg');

const formatRelativeDate = (iso: string): string => {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const AppDashboardHome: React.FC = () => {
  const { appUser, stats, isPreviewMode, getAccessToken, astrologyMode, setAstrologyMode } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const activeCtxProfile = activeProfileCtx?.activeProfile || null;
  const {
    entries: directoryEntries,
    appEntries,
    isFavorite,
    recentVisits,
    recordVisit,
  } = useWorkspaceDirectory();
  const { chatActivity, appRuns } = useWorkspaceActivity();
  const [summary, setSummary] = useState<HomeSummaryResponse | null>(() =>
    isPreviewMode ? PREVIEW_HOME_SUMMARY : null
  );
  const profileDetailCacheRef = useRef<
    Map<
      string,
      {
        chart_json?: CompiledChartJson | null;
        life_context_json?: HomeSummaryResponse['primaryProfile'] extends infer T
          ? T extends { life_context_json?: infer L }
            ? L
            : never
          : never;
        life_context_completeness?: number;
      }
    >
  >(new Map());
  const [activeProfileDetail, setActiveProfileDetail] = useState<{
    profileId: string;
    chart_json: CompiledChartJson | null;
  } | null>(null);
  const [loadingActiveProfileDetail, setLoadingActiveProfileDetail] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState<boolean>(!isPreviewMode);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [calibrationTab, setCalibrationTab] = useState<'context' | 'memory'>('context');

  const loadHomeSummary = useCallback(async () => {
    if (isPreviewMode) {
      setSummary(PREVIEW_HOME_SUMMARY);
      setSummaryLoading(false);
      return;
    }
    setSummaryLoading(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        setSummaryLoading(false);
        return;
      }
      const res = await fetch('/api/apps/home-summary', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as HomeSummaryResponse;
        setSummary(data);
      }
    } catch {
      // Non-fatal — hub renders cleanly with default guides & recent threads
    } finally {
      setSummaryLoading(false);
    }
  }, [getAccessToken, isPreviewMode]);

  useEffect(() => {
    void loadHomeSummary();
  }, [loadHomeSummary]);

  // Load chart_json only when active profile differs from summary.primaryProfile (reusing in-memory cache)
  useEffect(() => {
    const targetId = activeCtxProfile?.id || '';
    if (!targetId) {
      setActiveProfileDetail(null);
      setLoadingActiveProfileDetail(false);
      return;
    }
    if (isPreviewMode) {
      setActiveProfileDetail(
        targetId === PREVIEW_HOME_SUMMARY.primaryProfile?.id
          ? null
          : { profileId: targetId, chart_json: PREVIEW_CHART_JSON }
      );
      setLoadingActiveProfileDetail(false);
      return;
    }
    if (summaryLoading) return;
    if (summary?.primaryProfile?.id && targetId === summary.primaryProfile.id) {
      setActiveProfileDetail(null);
      setLoadingActiveProfileDetail(false);
      return;
    }
    const cached = profileDetailCacheRef.current.get(targetId);
    if (cached) {
      setActiveProfileDetail({ profileId: targetId, chart_json: cached.chart_json ?? null });
      setLoadingActiveProfileDetail(false);
      return;
    }

    let cancelled = false;
    setLoadingActiveProfileDetail(true);
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token || cancelled) return;
        const res = await fetch(`/api/profiles/${encodeURIComponent(targetId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json().catch(() => ({}))) as {
          profile?: {
            chart_json?: CompiledChartJson | null;
            life_context_json?: NonNullable<HomeSummaryResponse['primaryProfile']>['life_context_json'];
            life_context_completeness?: number;
          };
        };
        if (data.profile && !cancelled) {
          profileDetailCacheRef.current.set(targetId, {
            chart_json: data.profile.chart_json ?? null,
            life_context_json: data.profile.life_context_json ?? null,
            life_context_completeness: data.profile.life_context_completeness,
          });
          setActiveProfileDetail({
            profileId: targetId,
            chart_json: data.profile.chart_json ?? null,
          });
        }
      } catch {
        // Non-fatal fallback
      } finally {
        if (!cancelled) setLoadingActiveProfileDetail(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeCtxProfile?.id, getAccessToken, isPreviewMode, summary?.primaryProfile?.id, summaryLoading]);

  const effectivePrimaryProfile = useMemo<HomeSummaryResponse['primaryProfile']>(() => {
    const baseSummaryProfile = isPreviewMode
      ? PREVIEW_HOME_SUMMARY.primaryProfile
      : summary?.primaryProfile ?? null;

    if (!activeCtxProfile) return baseSummaryProfile;
    if (baseSummaryProfile && activeCtxProfile.id === baseSummaryProfile.id) {
      return {
        ...baseSummaryProfile,
        name: activeCtxProfile.name || baseSummaryProfile.name,
        short_name: activeCtxProfile.short_name ?? baseSummaryProfile.short_name,
        life_context_json: activeCtxProfile.life_context_json ?? baseSummaryProfile.life_context_json,
        life_context_completeness:
          activeCtxProfile.life_context_completeness ?? baseSummaryProfile.life_context_completeness,
      };
    }

    const cached = profileDetailCacheRef.current.get(activeCtxProfile.id);
    return {
      id: activeCtxProfile.id,
      name: activeCtxProfile.name,
      short_name: activeCtxProfile.short_name ?? null,
      birth_date: activeCtxProfile.birth_date || undefined,
      life_context_json: cached?.life_context_json ?? activeCtxProfile.life_context_json ?? null,
      life_context_completeness:
        cached?.life_context_completeness ?? activeCtxProfile.life_context_completeness ?? 0,
    };
  }, [activeCtxProfile, isPreviewMode, summary?.primaryProfile]);

  const activeChatHref = effectivePrimaryProfile?.id
    ? `/app/chat?profileId=${encodeURIComponent(effectivePrimaryProfile.id)}`
    : '/app/chat';

  const tierProfileLimit =
    appUser?.tier === 'guru' ? 200 : appUser?.tier === 'pro' ? 100 : 10;

  const tierLabel =
    appUser?.tier === 'guru'
      ? 'Guru Plan'
      : appUser?.tier === 'pro'
      ? 'Professional Plan'
      : 'Personal Plan';

  const lowCreditsThreshold =
    appUser?.tier === 'guru' ? 8000 : appUser?.tier === 'pro' ? 2500 : 500;
  const lowCreditsAlert =
    typeof appUser?.credits_balance === 'number' &&
    appUser.credits_balance < lowCreditsThreshold;

  const activeProfileLabel =
    effectivePrimaryProfile?.short_name?.trim() ||
    effectivePrimaryProfile?.name?.trim() ||
    '';

  const greetingHeading = activeProfileLabel
    ? `${getTimeOfDayGreeting()}, ${activeProfileLabel}`
    : getTimeOfDayGreeting();

  const favouriteEntries = useMemo(
    () => directoryEntries.filter((entry) => isFavorite(entry.id)),
    [directoryEntries, isFavorite]
  );

  const recentAppEntries = useMemo(() => {
    const byId = new Map(appEntries.map((entry) => [entry.id, entry]));
    const visited = recentVisits
      .filter((visit) => visit.type === 'app')
      .map((visit) => byId.get(visit.id))
      .filter((entry): entry is ExperienceEntry => Boolean(entry))
      .slice(0, 4);
    if (visited.length > 0) return visited;
    const starters = STARTER_EXPERIENCE_IDS.apps
      .map((id) => byId.get(id))
      .filter((entry): entry is ExperienceEntry => Boolean(entry));
    return (starters.length > 0 ? starters : appEntries).slice(0, 3);
  }, [appEntries, recentVisits]);

  const hasRecentAppHistory = useMemo(
    () => recentVisits.some((visit) => visit.type === 'app'),
    [recentVisits]
  );

  const liveAppRun = useMemo(
    () => appRuns.find((run) => run.status === 'running' || !run.viewed) ?? null,
    [appRuns]
  );

  const showLiveChatBanner = chatActivity.isStreaming || chatActivity.completedUnread;

  const tier1Modules = [
    {
      id: 'instant-clarity',
      label: 'Instant Clarity',
      description: 'In-depth consultations & reports',
      to: '/app/reports',
      art: reportsArchiveArt,
    },
    {
      id: 'life-portrait',
      label: 'Life Portrait',
      description: 'Full birth chart breakdown',
      to: '/app/life-portrait',
      art: lifePortraitArt,
    },
    {
      id: 'chart-intelligence',
      label: 'Chart Intelligence',
      description: 'Advanced analytical observatory',
      to: '/app/intelligence/overview/chart-intelligence-overview',
      art: chartIntelligenceArt,
    },
  ];

  const tier2Modules = [
    {
      id: 'charts',
      label: 'Birth Charts',
      description: 'Saved profiles',
      to: '/app/profiles',
      art: chartsFolioArt,
    },
    {
      id: 'time-tracker',
      label: 'Time Tracker',
      description: astrologyMode === 'western' ? 'Transit cycles' : 'Dasha & transits',
      to: astrologyMode === 'western' ? '/app/timing/transit-tracker' : '/app/timing/time-tracker',
      art: timeTrackerArt,
    },
    {
      id: 'chart-insights',
      label: 'Chart Insights',
      description: 'Key highlights',
      to: '/app/insights',
      art: chartInsightsArt,
    },
    {
      id: 'apps',
      label: 'Apps',
      description: 'Interactive tools',
      to: '/app/apps',
      art: appsObservatoryArt,
    },
    {
      id: 'discover',
      label: 'Discover Yourself',
      description: 'Guided videos',
      to: '/app/videos?lens=my_chart&category=all',
      art: discoverPortalArt,
    },
    {
      id: 'about',
      label: 'About CosmicCouncil',
      description: 'Our approach',
      to: '/app/about?section=overview',
      art: aboutHorizonArt,
    },
  ];

  const renderSection = (sectionId: HomeSectionId) => {
    switch (sectionId) {
      case 'timing': {
        if (!effectivePrimaryProfile && !summaryLoading) {
          return (
            <section
              key="timing"
              id="home-timing"
              className="scroll-mt-6 rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                  Your Time · Getting Started
                </p>
                <h2 className="font-cc-display text-xl sm:text-2xl font-medium text-[#3D3830]">
                  Add a birth chart to unlock live timing
                </h2>
                <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed max-w-xl">
                  See your active life chapter and planetary movements tailored to your birth details.
                </p>
              </div>
              <Link
                to="/app/profiles?new=1"
                className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Birth Chart</span>
              </Link>
            </section>
          );
        }

        if (astrologyMode === 'western') {
          const westernHref = effectivePrimaryProfile?.id
            ? `/app/timing/transit-tracker/${encodeURIComponent(effectivePrimaryProfile.id)}`
            : '/app/timing/transit-tracker';
          return (
            <section
              key="timing"
              id="home-timing"
              className="scroll-mt-6 rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                  Western Tropical · Current Sky
                  {activeProfileLabel ? ` · ${activeProfileLabel}` : ''}
                </p>
                <h2 className="font-cc-display text-xl sm:text-2xl font-medium text-[#3D3830]">
                  Live planetary transits for your chart
                </h2>
                <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed max-w-xl">
                  Explore current Tropical planetary movements and active aspects against your natal placements.
                </p>
              </div>
              <Link
                to={westernHref}
                className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full border border-[#3D3830]/20 bg-[#FAF7F2] px-5 py-2.5 text-xs font-semibold text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap shrink-0"
              >
                <Orbit className="h-3.5 w-3.5 text-[#8B7355]" />
                <span>Explore Transits</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          );
        }

        const usePrimarySummary =
          !effectivePrimaryProfile?.id ||
          effectivePrimaryProfile.id ===
            (isPreviewMode
              ? PREVIEW_HOME_SUMMARY.primaryProfile?.id
              : summary?.primaryProfile?.id);
        const matchingChart =
          activeProfileDetail?.profileId === effectivePrimaryProfile?.id
            ? activeProfileDetail?.chart_json ?? null
            : null;
        return (
          <section key="timing" id="home-timing" className="scroll-mt-6">
            <VimshottariDashaExplorer
              variant="compact"
              mobileCompactLayout
              summary={
                usePrimarySummary
                  ? isPreviewMode
                    ? PREVIEW_HOME_SUMMARY.primaryDashaSummary
                    : summary?.primaryDashaSummary ?? null
                  : null
              }
              chart={!usePrimarySummary ? matchingChart : null}
              profileId={effectivePrimaryProfile?.id}
              profileName={
                effectivePrimaryProfile?.short_name || effectivePrimaryProfile?.name
              }
              birthDate={effectivePrimaryProfile?.birth_date}
              loading={
                (!isPreviewMode && summaryLoading) ||
                (!usePrimarySummary && loadingActiveProfileDetail)
              }
            />
          </section>
        );
      }

      case 'explore':
        return (
          <section
            key="explore"
            id="home-explore"
            aria-label="Explore CosmicCouncil modules"
            className="scroll-mt-6 space-y-4 sm:space-y-5"
          >
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                  Core Modules
                </p>
                <h2 className="font-cc-display text-xl sm:text-2xl md:text-[28px] font-semibold text-[#3D3830] tracking-[-0.02em]">
                  Explore your universe
                </h2>
              </div>
              <Link
                to="/app/apps"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors whitespace-nowrap shrink-0"
              >
                <span>All Apps</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Tier 1: 3 Flagship Hero Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
              {tier1Modules.map((item) => (
                <Link
                  key={item.id}
                  to={item.to}
                  className="group flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF7F2] rounded-[22px] min-w-0"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[22px] bg-[#14191F] ring-1 ring-[#3D3830]/10 shadow-[0_6px_18px_-8px_rgba(61,56,48,0.18)] transition-all duration-200 ease-out group-hover:-translate-y-0.5 group-hover:ring-[#B8965A]/55 group-hover:shadow-[0_12px_26px_-10px_rgba(61,56,48,0.24)]">
                    <img
                      src={item.art}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="pt-2.5 px-1.5 min-w-0">
                    <h3 className="font-['Plus_Jakarta_Sans',-apple-system,BlinkMacSystemFont,sans-serif] text-[15px] sm:text-[16px] font-bold tracking-[-0.015em] leading-tight text-[#3D3830] group-hover:text-[#25221E] truncate">
                      {item.label}
                    </h3>
                    <p className="mt-0.5 text-[12px] font-normal leading-snug text-[#7A7165] truncate">
                      {item.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            {/* Tier 2: Compact Secondary Row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-3.5">
              {tier2Modules.map((item) => (
                <Link
                  key={item.id}
                  to={item.to}
                  className="group flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF7F2] rounded-[18px] min-w-0"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-[#14191F] ring-1 ring-[#3D3830]/10 shadow-[0_2px_8px_-2px_rgba(61,56,48,0.08)] transition-all duration-200 ease-out group-hover:-translate-y-0.5 group-hover:ring-[#B8965A]/55 group-hover:shadow-[0_8px_20px_-8px_rgba(61,56,48,0.18)]">
                    <img
                      src={item.art}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="pt-2 px-1 min-w-0">
                    <h3 className="font-['Plus_Jakarta_Sans',-apple-system,BlinkMacSystemFont,sans-serif] text-[12.5px] sm:text-[13px] font-bold tracking-[-0.015em] leading-tight text-[#524A3F] group-hover:text-[#3D3830] truncate transition-colors">
                      {item.label}
                    </h3>
                    <p className="mt-0.5 text-[11px] font-normal leading-snug text-[#8B8275] truncate">
                      {item.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );

      case 'continue':
        return (
          <section
            key="continue"
            id="home-continue"
            className="scroll-mt-6 space-y-3 sm:space-y-4"
          >
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                  Pick Up Seamlessly
                </p>
                <h2 className="font-cc-display text-xl sm:text-2xl md:text-[28px] font-semibold text-[#3D3830] tracking-[-0.02em]">
                  Continue where you left off
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
              {/* Left (~60%): Recent Conversations */}
              <div className="lg:col-span-7 rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8B8275]">
                    Recent Conversations
                  </p>
                  <Link
                    to={activeChatHref}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors whitespace-nowrap"
                  >
                    <span>Open Chat</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                {summaryLoading ? (
                  <div className="space-y-2">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-14 rounded-2xl bg-[#EAE3D7]/60 animate-pulse"
                      />
                    ))}
                  </div>
                ) : summary && summary.recentConversations.length > 0 ? (
                  <div className="space-y-1.5">
                    {summary.recentConversations.slice(0, 4).map((conv) => {
                      const isCompanion = conv.pillar === 'companion';
                      return (
                        <Link
                          key={conv.id}
                          to={`/app/chat/${conv.id}`}
                          className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-[#F1ECE3]"
                        >
                          <span className="shrink-0">
                            {isCompanion ? (
                              <CompanionAvatar
                                name={conv.companion_name || conv.title || 'Companion'}
                                avatarUrl={conv.avatar_url}
                                palette={conv.monogram_palette || undefined}
                                size="sm"
                                shape="circle"
                              />
                            ) : (
                              <span className="h-9 w-9 rounded-full bg-[#4A453D] text-[#FAF7F2] flex items-center justify-center shrink-0">
                                <MessageCircle className="h-4 w-4 text-[#E6D3B3]" />
                              </span>
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[13.5px] font-semibold text-[#3D3830] truncate leading-snug">
                              {isCompanion && conv.companion_name ? conv.companion_name : conv.title}
                            </p>
                            <p className="text-[11px] text-[#8B8275] truncate">
                              {isCompanion ? 'Companion conversation' : 'Council consultation'}
                            </p>
                          </div>
                          <span className="font-mono tabular-nums text-[11px] text-[#8B8275] shrink-0">
                            {formatRelativeDate(conv.updated_at)}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#3D3830]">
                        Start your first consultation
                      </p>
                      <p className="mt-0.5 text-xs text-[#6E665B]">
                        Ask your {astrologyMode === 'western' ? 'Western' : 'Vedic'} Astrologer, pull Tarot, or talk with a guide.
                      </p>
                    </div>
                    <Link
                      to={activeChatHref}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>Start Chatting</span>
                    </Link>
                  </div>
                )}
              </div>

              {/* Right (~40%): Recent / Suggested Apps */}
              <div className="lg:col-span-5 rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8B8275]">
                    {hasRecentAppHistory ? 'Recent Apps' : 'Suggested Apps'}
                  </p>
                  <Link
                    to="/app/apps"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors whitespace-nowrap"
                  >
                    <span>Explore Apps</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                <div className="space-y-1.5">
                  {recentAppEntries.map((entry) => (
                    <Link
                      key={entry.id}
                      to={entry.destination}
                      onClick={() => recordVisit(entry)}
                      className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-[#F1ECE3]"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFEAE0] text-[#7A613A] ring-1 ring-[#3D3830]/10">
                        {renderHomeAppGlyph(entry.iconKey, 'h-4 w-4')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-semibold text-[#3D3830] truncate leading-snug">
                          {entry.title}
                        </p>
                        {entry.subtitle && (
                          <p className="text-[11px] text-[#8B8275] truncate">
                            {entry.subtitle}
                          </p>
                        )}
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-[#8B8275] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );

      case 'favourites':
        if (favouriteEntries.length === 0) {
          return null;
        }
        return (
          <section
            key="favourites"
            id="home-favourites"
            className="scroll-mt-6 space-y-3"
          >
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                  Pinned by You
                </p>
                <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em]">
                  Your favourites
                </h2>
              </div>
            </div>

            <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
              {favouriteEntries.map((entry) => {
                const isChat = entry.type === 'chat';
                return (
                  <Link
                    key={entry.id}
                    to={entry.destination}
                    onClick={() => recordVisit(entry)}
                    className="group shrink-0 w-[168px] flex items-center gap-2.5 rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/10 px-3 py-2.5 transition-colors hover:bg-[#F1ECE3] hover:border-[#B8965A]/45"
                  >
                    {isChat ? (
                      <CompanionAvatar
                        name={entry.title}
                        avatarUrl={entry.avatarUrl}
                        palette={entry.monogramPalette || undefined}
                        size="sm"
                        shape="circle"
                      />
                    ) : (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFEAE0] text-[#7A613A] ring-1 ring-[#3D3830]/10">
                        {renderHomeAppGlyph(entry.iconKey, 'h-4 w-4')}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-[#3D3830]">
                        {entry.title}
                      </p>
                      <p className="truncate text-[10.5px] text-[#8B8275]">
                        {isChat ? 'Guide' : 'App'}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        );
    }
  };

  return (
    <div className="space-y-7 sm:space-y-9 pb-6 sm:pb-8">
      {/* Editorial Greeting Header + Safe Chat Entry Point */}
      <section className="border-b border-[#3D3830]/10 pb-5 sm:pb-6 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <p className="text-xs text-[#8B8275]">
            {tierLabel} · {appUser?.currency_pref || 'INR'} · {getUserProfileDisplayLabel(appUser)}
          </p>
          <AstrologyModeToggle value={astrologyMode} onChange={setAstrologyMode} />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h1 className="font-cc-display text-[32px] sm:text-[42px] md:text-[46px] font-medium leading-[1.08] text-[#3D3830] tracking-[-0.02em]">
              {greetingHeading}
            </h1>
            <p className="mt-1.5 text-[13px] sm:text-[14px] text-[#7A7165] leading-relaxed">
              Explore your chart, understand your time, and navigate life with greater clarity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
            <Link
              to="/app/profiles?new=1"
              className="min-h-[42px] inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-[#3D3830]/20 bg-[#FDFBF7] px-4 py-2 text-[13px] font-medium text-[#3D3830] transition-colors hover:bg-[#F1ECE3] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 text-[#8B7355]" />
              <span>New Chart</span>
            </Link>
            <Link
              to={activeChatHref}
              className="min-h-[42px] inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#4A453D] px-5 py-2 text-[13px] font-medium text-[#FAF7F2] transition-colors hover:bg-[#38342E] whitespace-nowrap shrink-0"
            >
              <span>Open Chat</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Lightweight handoff bar into existing ChatWorkspace (never creates a parallel composer) */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
          <Link
            to={activeChatHref}
            className="flex-1 flex items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] px-4 py-3 text-left transition-colors hover:border-[#B8965A]/50 hover:bg-[#FFFFFF]"
          >
            <span className="inline-flex items-center gap-2.5 min-w-0">
              <MessageCircle className="h-4 w-4 shrink-0 text-[#8B7355]" />
              <span className="truncate text-[13px] text-[#7A7165]">
                Ask anything about {activeProfileLabel ? `${activeProfileLabel}’s chart` : 'your chart'}…
              </span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#8B7355]" />
          </Link>

          {(showLiveChatBanner || liveAppRun) && (
            <Link
              to={
                showLiveChatBanner
                  ? chatActivity.conversationId
                    ? `/app/chat/${chatActivity.conversationId}`
                    : '/app/chat'
                  : liveAppRun?.profileId
                  ? `/app/apps/${liveAppRun.appSlug}?profileId=${encodeURIComponent(liveAppRun.profileId)}`
                  : `/app/apps/${liveAppRun?.appSlug || ''}`
              }
              className="shrink-0 inline-flex items-center gap-2 rounded-2xl border border-[#B8965A]/35 bg-[#F7F1E5] px-3.5 py-2.5 text-xs font-semibold text-[#3D3830] hover:bg-[#EFE4CF] transition-colors"
            >
              {showLiveChatBanner && chatActivity.isStreaming ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B7355]" />
              ) : (
                <span
                  className={`h-2 w-2 rounded-full ${
                    !showLiveChatBanner && liveAppRun?.status === 'error'
                      ? 'bg-[#B4533D]'
                      : 'bg-[#4B8A61]'
                  }`}
                />
              )}
              <span className="truncate max-w-[190px]">
                {showLiveChatBanner
                  ? chatActivity.isStreaming
                    ? 'Replying in Chat…'
                    : 'Reply ready · Return'
                  : liveAppRun?.status === 'running'
                  ? `Running ${liveAppRun.appTitle}…`
                  : liveAppRun?.status === 'error'
                  ? `${liveAppRun.appTitle} needs attention`
                  : `${liveAppRun?.appTitle} ready`}
              </span>
            </Link>
          )}
        </div>
      </section>

      {/* Modular Ordered Home Sections (ready for future Daily Updates & customization) */}
      {DEFAULT_HOME_SECTIONS.filter((s) => s.visible).map((s) => renderSection(s.id))}

      {/* SECTION 2: GUIDES & COMPANIONS */}
      <section className="space-y-3 sm:space-y-4">
        <div className="flex items-end justify-between gap-2 sm:gap-4">
          <h2 className="font-cc-display text-xl sm:text-2xl md:text-3xl font-semibold text-[#3D3830] tracking-[-0.02em] min-w-0">
            Your Guides &amp; Companions
          </h2>
          <Link
            to="/app/chat?pillar=companion"
            className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors whitespace-nowrap shrink-0"
          >
            <HeartHandshake className="h-3.5 w-3.5 text-[#8B7355]" />
            <span>Match a Companion</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {[
            {
              id: 'vedic_astrologer',
              title: 'Vedic Astrologer',
              expertSlug: 'vedic_astrologer',
              art: vedicGuideArt,
            },
            {
              id: 'western_astrologer',
              title: 'Western Astrologer',
              expertSlug: 'western_astrologer',
              art: westernGuideArt,
            },
            {
              id: 'tarot_reader',
              title: 'Tarot',
              expertSlug: 'tarot_reader',
              art: tarotGuideArt,
            },
            {
              id: 'numerologist',
              title: 'Numerology',
              expertSlug: 'numerologist',
              art: numerologyGuideArt,
            },
          ].map((guide) => {
            const profileSuffix = effectivePrimaryProfile?.id
              ? `&profileId=${encodeURIComponent(effectivePrimaryProfile.id)}`
              : '';
            const href = `/app/chat?pillar=council&expert=${encodeURIComponent(
              guide.expertSlug
            )}${profileSuffix}&new=1`;
            return (
              <Link
                key={guide.id}
                to={href}
                className="group flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF7F2] rounded-[20px] min-w-0"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-[#221F1A] ring-1 ring-[#3D3830]/10 shadow-[0_2px_8px_-2px_rgba(61,56,48,0.08)] transition-all duration-200 ease-out group-hover:-translate-y-0.5 group-hover:ring-[#B8965A]/55 group-hover:shadow-[0_8px_20px_-8px_rgba(61,56,48,0.18)]">
                  <img
                    src={guide.art}
                    alt=""
                    aria-hidden="true"
                    className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="pt-2.5 px-2 sm:px-2.5 min-w-0">
                  <h3 className="font-['Plus_Jakarta_Sans',-apple-system,BlinkMacSystemFont,sans-serif] text-[13px] sm:text-[14px] font-bold tracking-[-0.015em] leading-tight text-[#524A3F] group-hover:text-[#3D3830] truncate transition-colors">
                    {guide.title}
                  </h3>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Gentle Living Context & Memory Inspector Card (Charted & Chartless Users) */}
      {effectivePrimaryProfile ? (
        (effectivePrimaryProfile.life_context_completeness ?? 0) < 80 ? (
          <section className="rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="space-y-1.5 sm:space-y-2 min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8B7355] truncate">
                  Life Context Calibration · {effectivePrimaryProfile.short_name || effectivePrimaryProfile.name}
                </p>
                <span className="font-mono tabular-nums text-xs font-medium text-[#3D3830] shrink-0">
                  {effectivePrimaryProfile.life_context_completeness ?? 0}%
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed">
                Add birth time accuracy, relationship status, work mode, and 1–2 past milestones so readings stay grounded in your actual life.
              </p>
              <div className="h-1.5 w-full max-w-md rounded-full bg-[#3D3830]/10 overflow-hidden">
                <div
                  style={{ width: `${effectivePrimaryProfile.life_context_completeness ?? 0}%` }}
                  className="h-full rounded-full bg-[#8B7355] transition-all duration-300"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCalibrationTab('memory');
                  setCalibrationOpen(true);
                }}
                className="min-h-[44px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Brain className="h-3.5 w-3.5 text-[#8B7355]" />
                <span>Memory Inspector</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalibrationTab('context');
                  setCalibrationOpen(true);
                }}
                className="min-h-[44px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-[#4A453D] px-4 py-2 sm:px-5 sm:py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Complete Context</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </section>
        ) : (
          <section className="rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-9 w-9 rounded-2xl bg-[#F1ECE3] border border-[#3D3830]/10 flex items-center justify-center shrink-0">
                <Brain className="h-4 w-4 text-[#8B7355]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#3D3830]">
                  Living Context &amp; Companion Memory
                  {summary?.livingContextSummary?.memoryPaused ? ' · Paused' : ''}
                </p>
                <p className="text-[11px] text-[#5C5449] line-clamp-2 sm:truncate">
                  Inspect, edit, or clear what companions remember across conversations.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCalibrationTab('context');
                  setCalibrationOpen(true);
                }}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 sm:py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Edit Context</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalibrationTab('memory');
                  setCalibrationOpen(true);
                }}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3.5 sm:px-4 py-2 sm:py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Brain className="h-3.5 w-3.5 text-[#8B7355]" />
                <span>Inspect Memory</span>
              </button>
            </div>
          </section>
        )
      ) : (
        <section className="rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8B7355]">
                Living Context &amp; Memory
              </p>
              <span className="font-mono tabular-nums text-[11px] text-[#8B8275]">
                {(summary?.livingContextSummary?.signalCount ?? 0) > 0
                  ? `${summary?.livingContextSummary?.signalCount} saved`
                  : 'Optional'}
                {summary?.livingContextSummary?.memoryPaused ? ' · Paused' : ''}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed">
              Share your current chapter, work rhythm, or values so companions meet you where you are — no birth chart needed.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCalibrationTab('memory');
                setCalibrationOpen(true);
              }}
              className="min-h-[44px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Brain className="h-3.5 w-3.5 text-[#8B7355]" />
              <span>Memory Inspector</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCalibrationTab('context');
                setCalibrationOpen(true);
              }}
              className="min-h-[44px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-[#4A453D] px-4 py-2 sm:px-5 sm:py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Edit Living Context</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* SECTION 5: WALLET BALANCE SNAPSHOT */}
      <section className="rounded-2xl sm:rounded-3xl bg-[#F1ECE3] p-4 sm:p-7 md:p-8 border border-[#3D3830]/10 text-[#3D3830]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-8">
          <div>
            <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em]">
              Balance snapshot
            </h2>
            {lowCreditsAlert && (
              <p className="mt-1.5 sm:mt-2 text-xs font-medium text-[#7A3E36]">
                Your available balance is below 10% remaining —{' '}
                <Link to="/app/billing" className="underline underline-offset-4">
                  add funds
                </Link>
                .
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-6 md:gap-10">
            <div>
              <p className="text-[11px] sm:text-xs text-[#8B8275] mb-0.5 sm:mb-1">Available balance</p>
              <p className="font-mono tabular-nums text-lg sm:text-2xl md:text-3xl font-medium text-[#3D3830]">
                {formatBalanceUsd(appUser?.credits_balance ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-[11px] sm:text-xs text-[#8B8275] mb-0.5 sm:mb-1">Saved Profiles</p>
              <p className="font-mono tabular-nums text-lg sm:text-2xl md:text-3xl font-medium text-[#3D3830]">
                {stats.savedProfiles}
                <span className="text-xs sm:text-sm text-[#8B8275]">/{tierProfileLimit}</span>
              </p>
            </div>
            <div>
              <p className="text-[11px] sm:text-xs text-[#8B8275] mb-0.5 sm:mb-1">Referrals</p>
              <p className="font-mono tabular-nums text-lg sm:text-2xl md:text-3xl font-medium text-[#3D3830]">
                {stats.successfulReferrals}
              </p>
            </div>
          </div>
        </div>
      </section>

      <LifeContextModal
        isOpen={calibrationOpen}
        profileId={
          calibrationTab === 'memory' || !effectivePrimaryProfile
            ? null
            : effectivePrimaryProfile.id
        }
        profileName={
          effectivePrimaryProfile?.short_name ||
          effectivePrimaryProfile?.name ||
          getUserProfileDisplayLabel(appUser)
        }
        mode={
          calibrationTab === 'memory' || !effectivePrimaryProfile
            ? 'user_memory'
            : undefined
        }
        initialTab={calibrationTab}
        initialContext={
          calibrationTab === 'memory' || !effectivePrimaryProfile
            ? undefined
            : effectivePrimaryProfile.life_context_json
        }
        getAccessToken={getAccessToken}
        isPreviewMode={isPreviewMode}
        onClose={() => setCalibrationOpen(false)}
        onPreferencesUpdated={(prefs) => {
          setSummary((prev) =>
            prev
              ? {
                  ...prev,
                  livingContextSummary: {
                    signalCount: prev.livingContextSummary?.signalCount ?? 0,
                    memoryPaused: prefs.memory_paused,
                    allowCrossCompanionMemory: prefs.allow_cross_companion_memory,
                  },
                }
              : prev
          );
        }}
        onSaved={(updatedCtx, nextScore) => {
          const nextSignals = countLivingContextSignals(updatedCtx);
          const editedProfileId = effectivePrimaryProfile?.id;
          if (editedProfileId) {
            const existing = profileDetailCacheRef.current.get(editedProfileId);
            profileDetailCacheRef.current.set(editedProfileId, {
              ...existing,
              life_context_json: updatedCtx,
              life_context_completeness: nextScore,
            });
          }
          setSummary((prev) => {
            if (!prev) return prev;
            const matchesSummaryPrimary =
              Boolean(editedProfileId) && prev.primaryProfile?.id === editedProfileId;
            return {
              ...prev,
              livingContextSummary: {
                signalCount: nextSignals,
                memoryPaused: prev.livingContextSummary?.memoryPaused ?? false,
                allowCrossCompanionMemory:
                  prev.livingContextSummary?.allowCrossCompanionMemory ?? true,
              },
              primaryProfile:
                matchesSummaryPrimary && prev.primaryProfile
                  ? {
                      ...prev.primaryProfile,
                      life_context_json: updatedCtx,
                      life_context_completeness: nextScore,
                    }
                  : prev.primaryProfile,
            };
          });
          void activeProfileCtx?.refreshProfiles();
        }}
      />
    </div>
  );
};

export default AppDashboardHome;
