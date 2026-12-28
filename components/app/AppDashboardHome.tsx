import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Brain,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Hourglass,
  LayoutGrid,
  Loader2,
  MessageCircle,
  Orbit,
  PlaySquare,
  Plus,
  ScrollText,
  Sparkles,
  Star,
  Wallet,
} from 'lucide-react';
import { countLivingContextSignals } from '../../lib/lifeContextSchema';
import { useAuth } from './AuthContext';
import { formatBalanceUsd } from '../../lib/currency';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import { useWorkspaceDirectory } from './WorkspaceDirectoryContext';
import { useWorkspaceActivity } from './WorkspaceActivityContext';
import type { ExperienceEntry } from '../../lib/experienceDirectory';
import AstrologyModeToggle from './AstrologyModeToggle';
import type { CompiledChartJson } from './ChartViewer';
import CompanionAvatar from './CompanionAvatar';
import LifeContextModal from './LifeContextModal';
import { VimshottariDashaExplorer } from './dasha/VimshottariDashaExplorer';
import { getUserProfileDisplayLabel } from './chatUtilities';
import { PREVIEW_CHART_JSON } from './previewFixtures';
import { PREVIEW_HOME_SUMMARY } from './miniAppsClientData';
import type { HomeSummaryResponse } from './miniAppsTypes';
import type {
  InstantClarityCatalogResponse,
  InstantClarityProductDTO,
} from '../instantClarity/types';
import {
  HOME_ABOUT_ART,
  HOME_APPS_ART,
  HOME_BIRTH_CHART_FLAGSHIPS,
  HOME_CHART_PLATES,
  PREVIEW_DAILY_PERSPECTIVE,
  rotateWithSeed,
} from './home/homeConfig';
import { HomeOverlayTile, HomeSectionHeading } from './home/HomeVisualPrimitives';
import { LearnMoreAboutYourselfSection } from './home/LearnMoreAboutYourselfSection';
import { HomeCouncilQuickAsk } from './home/HomeCouncilQuickAsk';
import { HomeEmotionalDiscoverySection } from './home/HomeEmotionalDiscoverySection';
import { HomeInstantClaritySection } from './home/HomeInstantClaritySection';

// Lazy-loaded inline drawers — zero heavy tracking/billing chunks on initial /app/home load
const LazyTimeTrackerPreview = lazy(() => import('./home/HomeTimeTrackerPreview'));
const LazyTransitTrackerPreview = lazy(() => import('./home/HomeTransitTrackerPreview'));
const LazyAddFundsInlinePanel = lazy(() => import('./home/HomeAddFundsBar'));

type QuickTrackerTab = 'time' | 'dasha' | 'transits' | null;

function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatEditorialDate(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

function formatRelativeDate(iso: string): string {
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

const AppDashboardHome: React.FC = () => {
  const {
    appUser,
    stats,
    isPreviewMode,
    isForcedDemoMode,
    getAccessToken,
    astrologyMode,
    setAstrologyMode,
  } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const activeCtxProfile = activeProfileCtx?.activeProfile || null;
  const {
    entries: directoryEntries,
    chatEntries,
    appEntries,
    companions,
    isFavorite,
    toggleFavorite,
    recentVisits,
    recordVisit,
  } = useWorkspaceDirectory();
  const { chatActivity, appRuns } = useWorkspaceActivity();

  const [sessionSeed] = useState(
    () => `home_${Math.random().toString(36).slice(2, 8)}`
  );

  const [summary, setSummary] = useState<HomeSummaryResponse | null>(() =>
    isPreviewMode ? PREVIEW_HOME_SUMMARY : null
  );
  const [summaryLoading, setSummaryLoading] = useState<boolean>(!isPreviewMode);

  const profileDetailCacheRef = useRef<
    Map<
      string,
      {
        chart_json?: CompiledChartJson | null;
        life_context_json?: NonNullable<HomeSummaryResponse['primaryProfile']>['life_context_json'];
        life_context_completeness?: number;
      }
    >
  >(new Map());
  const [activeProfileDetail, setActiveProfileDetail] = useState<{
    profileId: string;
    chart_json: CompiledChartJson | null;
  } | null>(null);
  const [loadingActiveProfileDetail, setLoadingActiveProfileDetail] = useState(false);

  const [activeTrackerTab, setActiveTrackerTab] = useState<QuickTrackerTab>(null);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [calibrationTab, setCalibrationTab] = useState<'context' | 'memory'>('context');

  const [clarityCatalog, setClarityCatalog] = useState<InstantClarityCatalogResponse | null>(null);
  const [clarityExternalSelection, setClarityExternalSelection] = useState<{
    nonce: number;
    product: InstantClarityProductDTO;
  } | null>(null);

  const [addFundsOpen, setAddFundsOpen] = useState(false);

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
      // Non-fatal — home renders cleanly with available directory & preview controls
    } finally {
      setSummaryLoading(false);
    }
  }, [getAccessToken, isPreviewMode]);

  useEffect(() => {
    void loadHomeSummary();
  }, [loadHomeSummary]);

  // Load chart_json when active profile differs from summary.primaryProfile (in-memory cache)
  useEffect(() => {
    const targetId = activeCtxProfile?.id || '';
    if (!targetId) {
      setActiveProfileDetail(null);
      setLoadingActiveProfileDetail(false);
      return;
    }
    if (isPreviewMode) {
      setActiveProfileDetail({
        profileId: targetId,
        chart_json: PREVIEW_CHART_JSON,
      });
      setLoadingActiveProfileDetail(false);
      return;
    }
    if (summaryLoading) return;
    if (summary?.primaryProfile?.id && targetId === summary.primaryProfile.id && activeTrackerTab !== 'transits') {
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
  }, [
    activeCtxProfile?.id,
    activeTrackerTab,
    getAccessToken,
    isPreviewMode,
    summary?.primaryProfile?.id,
    summaryLoading,
  ]);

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

  // Collapse inline timing drawer when switching active birth profiles
  const prevProfileIdRef = useRef<string | null>(effectivePrimaryProfile?.id || null);
  useEffect(() => {
    const nextId = effectivePrimaryProfile?.id || null;
    if (prevProfileIdRef.current !== nextId) {
      prevProfileIdRef.current = nextId;
      setActiveTrackerTab(null);
    }
  }, [effectivePrimaryProfile?.id]);

  const usePrimarySummary =
    !effectivePrimaryProfile?.id ||
    effectivePrimaryProfile.id ===
      (isPreviewMode ? PREVIEW_HOME_SUMMARY.primaryProfile?.id : summary?.primaryProfile?.id);

  const resolvedPrimaryChart: CompiledChartJson | null = isPreviewMode
    ? PREVIEW_CHART_JSON
    : activeProfileDetail?.profileId === effectivePrimaryProfile?.id
    ? activeProfileDetail?.chart_json ?? null
    : null;

  const activeProfileLabel =
    effectivePrimaryProfile?.short_name?.trim() ||
    effectivePrimaryProfile?.name?.trim() ||
    '';

  const greetingHeading = activeProfileLabel
    ? `${getTimeOfDayGreeting()}, ${activeProfileLabel}`
    : getTimeOfDayGreeting();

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

  const liveAppRun = useMemo(
    () => appRuns.find((run) => run.status === 'running' || !run.viewed) ?? null,
    [appRuns]
  );
  const showLiveChatBanner = chatActivity.isStreaming || chatActivity.completedUnread;

  // Continue conversations (up to 10 real threads)
  const recentThreads = useMemo(
    () => (summary?.recentConversations || []).slice(0, 10),
    [summary?.recentConversations]
  );

  // Rotating published Guides driven dynamically by `companions` + matching directory entry for favourites
  const rotatedGuides = useMemo(() => {
    const activeCompanions = companions.filter((c) => c.is_active !== false);
    const ordered = rotateWithSeed(activeCompanions, `${sessionSeed}:guides`);
    return ordered.slice(0, 10).map((companion) => {
      const directoryMatch =
        chatEntries.find(
          (entry) =>
            entry.slug.toLowerCase() === companion.slug.toLowerCase() ||
            entry.destination.includes(`companion=${companion.slug}`)
        ) || null;
      return { companion, directoryMatch };
    });
  }, [chatEntries, companions, sessionSeed]);

  // Rotating interactive Apps driven dynamically by `appEntries` (recent visits first, filled via deterministic seed)
  const rotatedApps = useMemo(() => {
    const byId = new Map(appEntries.map((entry) => [entry.id, entry]));
    const visitedIds = new Set<string>();
    const visited: ExperienceEntry[] = [];
    for (const visit of recentVisits) {
      if (visit.type !== 'app' || visitedIds.has(visit.id)) continue;
      const entry = byId.get(visit.id);
      if (entry) {
        visitedIds.add(entry.id);
        visited.push(entry);
      }
    }
    const remaining = appEntries.filter((entry) => !visitedIds.has(entry.id));
    const shuffledRemaining = rotateWithSeed(remaining, `${sessionSeed}:apps`);
    return [...visited, ...shuffledRemaining].slice(0, 8);
  }, [appEntries, recentVisits, sessionSeed]);

  const hasRecentAppHistory = useMemo(
    () => recentVisits.some((visit) => visit.type === 'app'),
    [recentVisits]
  );

  const favouriteEntries = useMemo(
    () => directoryEntries.filter((entry) => isFavorite(entry.id)),
    [directoryEntries, isFavorite]
  );

  const handleToggleTracker = useCallback((tab: Exclude<QuickTrackerTab, null>) => {
    setActiveTrackerTab((prev) => (prev === tab ? null : tab));
  }, []);

  const handleSelectClarityFromDiscovery = useCallback((product: InstantClarityProductDTO) => {
    setClarityExternalSelection({ nonce: Date.now(), product });
    const el = document.getElementById('home-instant-clarity');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const renderDashaBlock = (compactHeaderOnClose?: () => void) => {
    if (!effectivePrimaryProfile && !summaryLoading) {
      return (
        <div className="rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              Your Time · Getting Started
            </p>
            <h3 className="font-cc-display text-xl sm:text-2xl font-medium text-[#2D2923]">
              Add a birth chart to unlock live timing
            </h3>
            <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed max-w-xl">
              See your active life chapter and planetary movements tailored to your birth details.
            </p>
          </div>
          <Link
            to="/app/profiles?new=1"
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full bg-[#1B2129] px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#15191E] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5 text-[#C9B48C]" aria-hidden="true" />
            <span>Add Birth Chart</span>
          </Link>
        </div>
      );
    }

    if (astrologyMode === 'western') {
      const westernHref = effectivePrimaryProfile?.id
        ? `/app/timing/transit-tracker/${encodeURIComponent(effectivePrimaryProfile.id)}`
        : '/app/timing/transit-tracker';
      return (
        <div className="rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              Western Tropical · Current Sky
              {activeProfileLabel ? ` · ${activeProfileLabel}` : ''}
            </p>
            <h3 className="font-cc-display text-xl sm:text-2xl font-medium text-[#2D2923]">
              Live planetary transits for your chart
            </h3>
            <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed max-w-xl">
              Vimshottari Dasha is a Vedic Sidereal system. Explore current Tropical planetary transits and active aspects instead.
            </p>
          </div>
          <Link
            to={westernHref}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-5 py-2.5 text-xs font-semibold text-[#2D2923] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap shrink-0"
          >
            <Orbit className="h-3.5 w-3.5 text-[#8B7355]" aria-hidden="true" />
            <span>Explore Transits</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {compactHeaderOnClose && (
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              Dasha Tracker · Inline Preview
            </span>
            <button
              type="button"
              onClick={compactHeaderOnClose}
              className="text-[12px] font-semibold text-[#6A5736] hover:text-[#2D2923] cursor-pointer"
            >
              Collapse
            </button>
          </div>
        )}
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
          chart={!usePrimarySummary ? resolvedPrimaryChart : null}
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
      </div>
    );
  };

  const quickTrackerButtons: Array<{
    id: Exclude<QuickTrackerTab, null>;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'time', label: 'Time Tracker', icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: 'dasha', label: 'Dasha Tracker', icon: <Hourglass className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: 'transits', label: 'Transit Tracker', icon: <Orbit className="h-3.5 w-3.5" aria-hidden="true" /> },
  ];

  return (
    <div className="space-y-9 sm:space-y-12 pb-8 sm:pb-12">
      {/* ─── SECTION 1: PERSONAL OPENING + QUICK TIMING TRACKERS ─── */}
      <section aria-label="Personal sanctuary opening" className="space-y-5">
        <div className="border-b border-[#3D3830]/10 pb-5 sm:pb-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <p className="text-[11.5px] font-medium uppercase tracking-[0.12em] text-[#8B7355]">
              {formatEditorialDate()} · {tierLabel}
            </p>
            <AstrologyModeToggle value={astrologyMode} onChange={setAstrologyMode} />
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl min-w-0">
              <h1 className="font-cc-display text-[32px] sm:text-[42px] md:text-[46px] font-medium leading-[1.08] text-[#2D2923] tracking-[-0.02em]">
                {greetingHeading}
              </h1>
              <p className="text-[14px] sm:text-[15.5px] leading-relaxed text-[#5C5449]">
                <span className="font-semibold text-[#8B7355] mr-1.5">
                  {PREVIEW_DAILY_PERSPECTIVE.eyebrow}:
                </span>
                {PREVIEW_DAILY_PERSPECTIVE.statement}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                to="/app/profiles?new=1"
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-4 py-2 text-[12.5px] font-semibold text-[#2D2923] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5 text-[#8B7355]" aria-hidden="true" />
                <span>New Chart</span>
              </Link>
              <Link
                to={
                  effectivePrimaryProfile?.id
                    ? `/app/chat?profileId=${encodeURIComponent(effectivePrimaryProfile.id)}`
                    : '/app/chat'
                }
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-[#1B2129] px-4 py-2 text-[12.5px] font-semibold text-[#FAF7F2] hover:bg-[#15191E] transition-colors whitespace-nowrap"
              >
                <span>Open Chat</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#C9B48C]" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Live Chat / App Activity Banner */}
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
              className="inline-flex items-center gap-2 rounded-full border border-[#B8965A]/40 bg-[#F4EFE6] px-4 py-2 text-[12px] font-semibold text-[#2D2923] hover:bg-[#EAE3D7] transition-colors"
            >
              {showLiveChatBanner && chatActivity.isStreaming ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B7355]" aria-hidden="true" />
              ) : (
                <span
                  className={`h-2 w-2 rounded-full ${
                    !showLiveChatBanner && liveAppRun?.status === 'error'
                      ? 'bg-[#B4533D]'
                      : 'bg-[#4E7466]'
                  }`}
                />
              )}
              <span>
                {showLiveChatBanner
                  ? chatActivity.isStreaming
                    ? 'Replying in Chat…'
                    : 'Reply ready · Return to conversation'
                  : liveAppRun?.status === 'running'
                  ? `Running ${liveAppRun.appTitle}…`
                  : liveAppRun?.status === 'error'
                  ? `${liveAppRun.appTitle} needs attention`
                  : `${liveAppRun?.appTitle} ready`}
              </span>
            </Link>
          )}
        </div>

        {/* Quick Timing Tracker Toggle Row (lazy-mounts ONE inline preview on demand) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {quickTrackerButtons.map((btn) => {
              const isOpen = activeTrackerTab === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => handleToggleTracker(btn.id)}
                  className={`min-h-[40px] inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[12.5px] font-semibold transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                    isOpen
                      ? 'border-[#1B2129] bg-[#1B2129] text-[#FAF7F2] shadow-sm'
                      : 'border-[#3D3830]/16 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#F4EFE6] hover:border-[#B8965A]/45'
                  }`}
                >
                  <span className={isOpen ? 'text-[#C9B48C]' : 'text-[#8B7355]'}>{btn.icon}</span>
                  <span>{btn.label}</span>
                  {isOpen ? (
                    <ChevronUp className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                  )}
                </button>
              );
            })}
            <Link
              to="/app/your-time"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 text-[12.5px] font-semibold text-[#6A5736] hover:text-[#2D2923] transition-colors whitespace-nowrap"
            >
              <span>Your Time overview</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {activeTrackerTab === 'time' && (
            <Suspense
              fallback={
                <div className="flex items-center gap-2 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-5 py-6 text-sm text-[#5C5449]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#B8965A]" aria-hidden="true" />
                  <span>Loading Time Tracker preview…</span>
                </div>
              }
            >
              <LazyTimeTrackerPreview
                profileId={effectivePrimaryProfile?.id}
                profileLabel={activeProfileLabel || null}
                isPreviewMode={isPreviewMode}
                getAccessToken={getAccessToken}
                onClose={() => setActiveTrackerTab(null)}
              />
            </Suspense>
          )}

          {activeTrackerTab === 'dasha' && renderDashaBlock(() => setActiveTrackerTab(null))}

          {activeTrackerTab === 'transits' && (
            <Suspense
              fallback={
                <div className="flex items-center gap-2 rounded-2xl border border-white/[0.12] bg-[#15191E] px-5 py-6 text-sm text-[#D8D1C5]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#C9B48C]" aria-hidden="true" />
                  <span>Loading Transit Tracker preview…</span>
                </div>
              }
            >
              <LazyTransitTrackerPreview
                profileId={effectivePrimaryProfile?.id}
                chart={resolvedPrimaryChart}
                onClose={() => setActiveTrackerTab(null)}
              />
            </Suspense>
          )}
        </div>
      </section>

      {/* ─── SECTION 2: CONTINUE CONVERSATIONS, QUICK-ASK, GUIDES & EMOTIONAL DISCOVERY ─── */}
      <section aria-label="Your Council" className="space-y-8">
        {/* 2A. Continue Conversations (up to 10 real threads: ivory editorial cards) */}
        {(summaryLoading || recentThreads.length > 0) && (
          <div className="space-y-3.5">
            <HomeSectionHeading
              eyebrow="Your Council"
              title="Continue conversations"
              actionLabel="Open Chat"
              actionTo={
                effectivePrimaryProfile?.id
                  ? `/app/chat?profileId=${encodeURIComponent(effectivePrimaryProfile.id)}`
                  : '/app/chat'
              }
            />

            {summaryLoading ? (
              <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="shrink-0 w-[264px] h-[116px] rounded-2xl bg-[#EAE3D7]/70 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="flex gap-3 overflow-x-auto pb-2 snap-x no-scrollbar lg:grid lg:grid-cols-3 xl:grid-cols-4 lg:overflow-visible">
                {recentThreads.map((conv) => {
                  const isCompanion = conv.pillar === 'companion';
                  return (
                    <Link
                      key={conv.id}
                      to={`/app/chat/${conv.id}`}
                      className="snap-start shrink-0 w-[268px] lg:w-auto group flex flex-col justify-between gap-3 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 transition-all hover:-translate-y-0.5 hover:border-[#B8965A]/55 hover:shadow-[0_12px_28px_-18px_rgba(21,25,30,0.3)] min-w-0"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <span className="shrink-0">
                          {isCompanion ? (
                            <CompanionAvatar
                              name={conv.companion_name || conv.title || 'Guide'}
                              avatarUrl={conv.avatar_url}
                              palette={conv.monogram_palette || undefined}
                              size="sm"
                              shape="circle"
                            />
                          ) : (
                            <span className="h-9 w-9 rounded-full bg-[#1B2129] text-[#E6D3B3] flex items-center justify-center shrink-0">
                              <MessageCircle className="h-4 w-4" aria-hidden="true" />
                            </span>
                          )}
                        </span>
                        <span className="font-mono tabular-nums text-[11px] text-[#8B8275] shrink-0">
                          {formatRelativeDate(conv.updated_at)}
                        </span>
                      </div>

                      <div className="min-w-0 space-y-1">
                        <p className="text-[14px] font-semibold text-[#2D2923] leading-snug line-clamp-2">
                          {conv.title || conv.companion_name || 'Consultation'}
                        </p>
                        <p className="text-[11.5px] text-[#6B6256] truncate">
                          {conv.companion_name || (isCompanion ? 'Guide' : 'Council')}
                          {conv.profile_label ? ` · ${conv.profile_label}` : ''}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 2B. 4-Guide Quick-Ask Composer */}
        <HomeCouncilQuickAsk
          companions={companions}
          chatEntries={chatEntries}
          profileId={effectivePrimaryProfile?.id}
          profileLabel={activeProfileLabel || null}
        />

        {/* 2C. Rotating Published Guides (catalogue-driven from useWorkspaceDirectory) */}
        {rotatedGuides.length > 0 && (
          <div className="space-y-3.5">
            <HomeSectionHeading
              eyebrow="Practitioners & Guides"
              title="Voices across the Council"
              subtitle="A rotating window into published Guides available for quiet conversation."
              actionLabel="Browse all Guides"
              actionTo="/app/companions"
            />

            <div className="flex gap-3 sm:gap-3.5 overflow-x-auto pb-2 snap-x no-scrollbar">
              {rotatedGuides.map(({ companion, directoryMatch }) => {
                const fav = directoryMatch ? isFavorite(directoryMatch.id) : false;
                const qs = new URLSearchParams();
                qs.set('pillar', 'companion');
                qs.set('companion', companion.slug);
                qs.set('new', '1');
                if (effectivePrimaryProfile?.id) {
                  qs.set('profileId', effectivePrimaryProfile.id);
                }
                const href = `/app/chat?${qs.toString()}`;

                return (
                  <div
                    key={companion.slug}
                    className="snap-start shrink-0 w-[198px] sm:w-[214px] relative rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3.5 flex flex-col justify-between gap-3 transition-all hover:-translate-y-0.5 hover:border-[#B8965A]/55"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={href}
                        onClick={() => directoryMatch && recordVisit(directoryMatch)}
                        className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-full"
                      >
                        <CompanionAvatar
                          name={companion.name}
                          avatarUrl={companion.avatar_url}
                          palette={companion.monogram_palette || undefined}
                          size="md"
                          shape="circle"
                        />
                      </Link>
                      {directoryMatch && (
                        <button
                          type="button"
                          onClick={() => toggleFavorite(directoryMatch)}
                          aria-label={
                            fav
                              ? `Remove ${companion.name} from favourites`
                              : `Add ${companion.name} to favourites`
                          }
                          aria-pressed={fav}
                          className={`h-8 w-8 inline-flex items-center justify-center rounded-full border transition-colors cursor-pointer shrink-0 ${
                            fav
                              ? 'border-[#B8965A]/50 bg-[#F4EFE6] text-[#B8965A]'
                              : 'border-[#3D3830]/12 bg-[#FAF7F2] text-[#8B8275] hover:text-[#2D2923]'
                          }`}
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${fav ? 'fill-[#B8965A]' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </div>

                    <Link
                      to={href}
                      onClick={() => directoryMatch && recordVisit(directoryMatch)}
                      className="min-w-0 space-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-lg"
                    >
                      <p className="text-[14px] font-semibold text-[#2D2923] truncate">
                        {companion.name}
                      </p>
                      <p className="text-[11.5px] text-[#6B6256] line-clamp-2 leading-snug">
                        {companion.card_subtitle || companion.primary_expertise || companion.tagline}
                      </p>
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 2D. Emotional Discovery ("What's on your mind?") */}
        <HomeEmotionalDiscoverySection
          companions={companions}
          chatEntries={chatEntries}
          appEntries={appEntries}
          clarityProducts={clarityCatalog?.products || []}
          profileId={effectivePrimaryProfile?.id}
          onSelectClarityPackage={handleSelectClarityFromDiscovery}
        />
      </section>

      {/* ─── SECTION 3: LEARN MORE ABOUT YOURSELF (CHART-MATCHED TOPICS) ─── */}
      <LearnMoreAboutYourselfSection
        profileId={effectivePrimaryProfile?.id}
        profileLabel={activeProfileLabel || null}
        isPreviewMode={isPreviewMode}
        getAccessToken={getAccessToken}
      />

      {/* ─── SECTION 4: UNDERSTAND YOUR TIME (INLINE MOBILE-OPTIMISED DASHA) ─── */}
      <section aria-label="Understand your time" className="space-y-4">
        <HomeSectionHeading
          eyebrow="My Time · Active Cycles"
          title="Understand your time"
          subtitle="Explore your current chapter and tap any planet below to see its dates and rhythm inline."
          actionLabel="Full Time Overview"
          actionTo="/app/your-time"
        />
        {renderDashaBlock()}
      </section>

      {/* ─── SECTION 5: EXPLORE YOUR BIRTH CHART (4 FLAGSHIPS) ─── */}
      <section aria-label="Explore your birth chart" className="space-y-4">
        <HomeSectionHeading
          eyebrow="My Life · Core Foundations"
          title="Explore your birth chart"
          actionLabel="Manage charts"
          actionTo="/app/profiles"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {HOME_BIRTH_CHART_FLAGSHIPS.map((card) => (
            <HomeOverlayTile
              key={card.id}
              imageUrl={card.imageUrl}
              eyebrow={card.eyebrow}
              title={card.title}
              subtitle={card.subtitle}
              to={card.to}
              aspectClassName="aspect-[16/10] sm:aspect-[4/3]"
            />
          ))}
        </div>
      </section>

      {/* ─── SECTION 6: CHART LAYERS AT A GLANCE (8 EMBOSSED PLATES) ─── */}
      <section aria-label="Chart layers at a glance" className="space-y-4">
        <HomeSectionHeading
          eyebrow="Life Portrait Layers"
          title="Chart layers at a glance"
          subtitle="Jump straight into any classical layer of your chart."
          actionLabel="Open Life Portrait"
          actionTo="/app/life-portrait"
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-3.5">
          {HOME_CHART_PLATES.map((plate) => (
            <HomeOverlayTile
              key={plate.id}
              imageUrl={plate.imageUrl}
              title={plate.title}
              subtitle={plate.subtitle}
              to={plate.to}
              aspectClassName="aspect-[4/3]"
            />
          ))}
        </div>
      </section>

      {/* ─── SECTION 7: INSTANT CLARITY (INLINE FORM WITH PRESERVED MOUNT) ─── */}
      <div id="home-instant-clarity" className="scroll-mt-6">
        <HomeInstantClaritySection
          isPreviewMode={isPreviewMode}
          onCatalogLoaded={setClarityCatalog}
          externalSelection={clarityExternalSelection}
        />
      </div>

      {/* ─── SECTION 8: ROTATING INTERACTIVE APPS ─── */}
      <section aria-label="Interactive Apps" className="space-y-4">
        <HomeSectionHeading
          eyebrow={hasRecentAppHistory ? 'My Possibilities · Recent & More' : 'My Possibilities'}
          title="Interactive apps & instruments"
          subtitle="Focused calculators, reflections, and tools tuned to your chart."
          actionLabel="All Apps"
          actionTo="/app/apps"
        />

        {rotatedApps.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
            {rotatedApps.map((entry) => {
              const fav = isFavorite(entry.id);
              return (
                <div
                  key={entry.id}
                  className="group relative rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 flex items-start gap-3 transition-all hover:-translate-y-0.5 hover:border-[#B8965A]/55"
                >
                  <Link
                    to={entry.destination}
                    onClick={() => recordVisit(entry)}
                    className="flex items-start gap-3 min-w-0 flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-xl"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EFEAE0] text-[#7A613A] ring-1 ring-[#3D3830]/10">
                      {renderHomeAppGlyph(entry.iconKey, 'h-4 w-4')}
                    </span>
                    <div className="min-w-0 space-y-0.5 pr-6">
                      <p className="text-[14px] font-semibold text-[#2D2923] truncate">
                        {entry.title}
                      </p>
                      {entry.subtitle && (
                        <p className="text-[11.5px] text-[#6B6256] line-clamp-2 leading-snug">
                          {entry.subtitle}
                        </p>
                      )}
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => toggleFavorite(entry)}
                    aria-label={
                      fav
                        ? `Remove ${entry.title} from favourites`
                        : `Add ${entry.title} to favourites`
                    }
                    aria-pressed={fav}
                    className={`absolute top-3 right-3 h-7 w-7 inline-flex items-center justify-center rounded-full border transition-colors cursor-pointer ${
                      fav
                        ? 'border-[#B8965A]/50 bg-[#F4EFE6] text-[#B8965A]'
                        : 'border-[#3D3830]/10 bg-[#FAF7F2] text-[#8B8275] hover:text-[#2D2923]'
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${fav ? 'fill-[#B8965A]' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <HomeOverlayTile
            imageUrl={HOME_APPS_ART}
            eyebrow="Workspace"
            title="Explore Interactive Apps"
            subtitle="Open the full observatory toolset"
            to="/app/apps"
            aspectClassName="aspect-[21/7]"
          />
        )}
      </section>

      {/* ─── SECTION 9: YOUR FAVOURITES ─── */}
      {favouriteEntries.length > 0 && (
        <section aria-label="Your favourites" className="space-y-3.5">
          <HomeSectionHeading
            eyebrow="Pinned by You"
            title="Your favourites"
          />
          <div className="flex items-stretch gap-3 overflow-x-auto pb-1 no-scrollbar">
            {favouriteEntries.map((entry) => {
              const isChat = entry.type === 'chat';
              return (
                <div
                  key={entry.id}
                  className="shrink-0 w-[204px] flex items-center gap-2 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-3 py-2.5 transition-colors hover:border-[#B8965A]/50"
                >
                  <Link
                    to={entry.destination}
                    onClick={() => recordVisit(entry)}
                    className="flex items-center gap-2.5 min-w-0 flex-1"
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
                      <p className="truncate text-[13px] font-semibold text-[#2D2923]">
                        {entry.title}
                      </p>
                      <p className="truncate text-[10.5px] text-[#6B6256]">
                        {isChat ? 'Guide' : 'App'}
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(entry)}
                    aria-label={`Remove ${entry.title} from favourites`}
                    className="h-7 w-7 inline-flex items-center justify-center rounded-full text-[#B8965A] hover:bg-[#F4EFE6] cursor-pointer shrink-0"
                  >
                    <Star className="h-3.5 w-3.5 fill-[#B8965A]" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ─── SECTION 10: LIVING CONTEXT, PHILOSOPHY & COMPACT AVAILABLE FUNDS BAR ─── */}
      <section aria-label="Context, philosophy, and wallet" className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Living Context & Memory Inspector */}
          <div className="lg:col-span-8 rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                  Living Context &amp; Memory
                  {effectivePrimaryProfile
                    ? ` · ${effectivePrimaryProfile.short_name || effectivePrimaryProfile.name}`
                    : ''}
                  {summary?.livingContextSummary?.memoryPaused ? ' · Paused' : ''}
                </p>
                {effectivePrimaryProfile && (
                  <span className="font-mono tabular-nums text-xs font-semibold text-[#2D2923]">
                    {effectivePrimaryProfile.life_context_completeness ?? 0}%
                  </span>
                )}
              </div>
              <p className="text-[13.5px] sm:text-[14px] text-[#5C5449] leading-relaxed">
                {effectivePrimaryProfile
                  ? 'Add birth time accuracy, relationship context, work rhythm, and past milestones so readings stay grounded in your real life.'
                  : 'Share your current chapter, work rhythm, or values so Guides meet you where you are — no birth chart needed.'}
              </p>
              {effectivePrimaryProfile && (effectivePrimaryProfile.life_context_completeness ?? 0) < 100 && (
                <div className="h-1.5 w-full max-w-md rounded-full bg-[#3D3830]/10 overflow-hidden">
                  <div
                    style={{ width: `${effectivePrimaryProfile.life_context_completeness ?? 0}%` }}
                    className="h-full rounded-full bg-[#8B7355] transition-all duration-300"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCalibrationTab('memory');
                  setCalibrationOpen(true);
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-4 py-2 text-xs font-semibold text-[#2D2923] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
              >
                <Brain className="h-3.5 w-3.5 text-[#8B7355]" aria-hidden="true" />
                <span>Memory Inspector</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalibrationTab('context');
                  setCalibrationOpen(true);
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-[#1B2129] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#15191E] transition-colors cursor-pointer"
              >
                <span>{effectivePrimaryProfile ? 'Edit Life Context' : 'Set Living Context'}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#C9B48C]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* About CosmicCouncil */}
          <div className="lg:col-span-4">
            <HomeOverlayTile
              imageUrl={HOME_ABOUT_ART}
              eyebrow="Our Philosophy"
              title="About CosmicCouncil"
              subtitle="Calm counsel, transparent methods"
              to="/app/about?section=overview"
              aspectClassName="aspect-[16/10] lg:h-full lg:aspect-auto min-h-[168px]"
            />
          </div>
        </div>

        {/* Compact Available Funds Bar + Inline Lazy Add Funds Panel */}
        <div className="space-y-3">
          <div className="rounded-2xl sm:rounded-3xl bg-[#F1ECE3] border border-[#3D3830]/12 px-4 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-5 sm:gap-8 min-w-0">
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-full bg-[#FDFBF7] border border-[#3D3830]/12 flex items-center justify-center shrink-0">
                  <Wallet className="h-4 w-4 text-[#8B7355]" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6256]">
                    Available funds
                  </p>
                  <p className="font-mono tabular-nums text-xl sm:text-2xl font-medium text-[#2D2923]">
                    {formatBalanceUsd(appUser?.credits_balance ?? 0)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-5 sm:gap-7 text-[#2D2923]">
                <div>
                  <p className="text-[11px] text-[#6B6256]">Saved profiles</p>
                  <p className="font-mono tabular-nums text-sm sm:text-base font-medium">
                    {stats.savedProfiles}
                    <span className="text-xs text-[#8B8275]">/{tierProfileLimit}</span>
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#6B6256]">Referrals</p>
                  <p className="font-mono tabular-nums text-sm sm:text-base font-medium">
                    {stats.successfulReferrals}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {lowCreditsAlert && (
                <span className="text-[11.5px] font-medium text-[#7A3E36] mr-1">
                  Balance below 10%
                </span>
              )}
              <button
                type="button"
                aria-expanded={addFundsOpen}
                onClick={() => setAddFundsOpen((prev) => !prev)}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-full bg-[#1B2129] px-4 py-2 text-[12.5px] font-semibold text-[#FAF7F2] hover:bg-[#15191E] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
              >
                <span>{addFundsOpen ? 'Hide funds' : 'Add funds'}</span>
                {addFundsOpen ? (
                  <ChevronUp className="h-3.5 w-3.5 text-[#C9B48C]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-[#C9B48C]" aria-hidden="true" />
                )}
              </button>
              <Link
                to="/app/billing"
                className="min-h-[40px] inline-flex items-center gap-1 px-2 text-[12.5px] font-semibold text-[#6A5736] hover:text-[#2D2923] transition-colors whitespace-nowrap"
              >
                <span>Billing</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {addFundsOpen && (
            <Suspense
              fallback={
                <div className="flex items-center gap-2 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-5 py-6 text-sm text-[#5C5449]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#B8965A]" aria-hidden="true" />
                  <span>Loading wallet packs…</span>
                </div>
              }
            >
              <LazyAddFundsInlinePanel
                isPreviewMode={isPreviewMode}
                isForcedDemoMode={isForcedDemoMode}
                getAccessToken={getAccessToken}
                onClose={() => setAddFundsOpen(false)}
              />
            </Suspense>
          )}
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
