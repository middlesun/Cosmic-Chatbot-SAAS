import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Brain,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  Home,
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
import { normalizeStorageScope } from '../../lib/scopedStorage';
import { useAuth } from './AuthContext';
import { formatBalanceUsd } from '../../lib/currency';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import { useWorkspaceDirectory } from './WorkspaceDirectoryContext';
import { useWorkspaceActivity } from './WorkspaceActivityContext';
import type { ExperienceEntry } from '../../lib/experienceDirectory';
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
  resolveDailyPerspective,
  rotateWithSeed,
} from './home/homeConfig';
import type { LifePortraitExplorationKey } from '../../lib/lifePortraitTypes';
import { ExplorationPainterlyCard } from './lifePortrait/ExplorationPainterlyCard';
import {
  HOME_BUTTON_STYLES,
  HomeOverlayTile,
  HomeScrollReveal,
  HomeSectionHeading,
} from './home/HomeVisualPrimitives';
import { WarmPhotoAppCard, resolveAppPhotoUrl } from './AppsHub';
import { LearnMoreAboutYourselfSection } from './home/LearnMoreAboutYourselfSection';
import { HomeCouncilQuickAsk } from './home/HomeCouncilQuickAsk';
import { HomeEmotionalDiscoverySection } from './home/HomeEmotionalDiscoverySection';
import { HomeInstantClaritySection } from './home/HomeInstantClaritySection';

// Lazy-loaded inline drawers — zero heavy tracking/billing chunks on initial /app/home load
const LazyTransitTrackerPage = lazy(() => import('./transits/TransitTrackerPage'));
const LazyAddFundsInlinePanel = lazy(() => import('./home/HomeAddFundsBar'));

type QuickTrackerTab = 'dasha' | 'transits' | null;

const HOME_PLATE_EXPLORATION_KEYS: Record<string, LifePortraitExplorationKey> = {
  ascendant: 'ascendant',
  d1: 'd1-analysis',
  d9: 'd9-analysis',
  planets: 'planets',
  houses: 'houses',
  yogas: 'yogas-strengths',
  doshas: 'doshas-weaknesses',
  unique: 'unique-patterns',
};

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

const AppDashboardHome: React.FC = () => {
  const navigate = useNavigate();
  const {
    appUser,
    session,
    stats,
    isPreviewMode,
    isForcedDemoMode,
    getAccessToken,
    astrologyMode,
  } = useAuth();
  const scopeKey = normalizeStorageScope(appUser?.id || session?.user?.id, isPreviewMode);
  const activeProfileCtx = useOptionalActiveProfile();
  const activeCtxProfile = activeProfileCtx?.activeProfile || null;
  const {
    entries: directoryEntries,
    chatEntries,
    appEntries,
    miniApps,
    companions,
    councilExperts,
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
  const [profileCacheVersion, setProfileCacheVersion] = useState(0);
  const [activeProfileDetail, setActiveProfileDetail] = useState<{
    profileId: string;
    chart_json: CompiledChartJson | null;
  } | null>(null);
  const [loadingActiveProfileDetail, setLoadingActiveProfileDetail] = useState(false);

  const [activeTrackerTab, setActiveTrackerTab] = useState<QuickTrackerTab>(null);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [calibrationTab, setCalibrationTab] = useState<'context' | 'memory'>('context');

  const [clarityCatalog, setClarityCatalog] = useState<InstantClarityCatalogResponse | null>(null);
  const chartPlatesRowRef = useRef<HTMLDivElement | null>(null);
  const [canScrollChartsLeft, setCanScrollChartsLeft] = useState(false);
  const [canScrollChartsRight, setCanScrollChartsRight] = useState(false);
  const quickNavScrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollNavLeft, setCanScrollNavLeft] = useState(false);
  const [canScrollNavRight, setCanScrollNavRight] = useState(false);

  const [addFundsOpen, setAddFundsOpen] = useState(false);
  const [dailyReadingOpen, setDailyReadingOpen] = useState(false);

  const dailyPerspective = useMemo(
    () => resolveDailyPerspective({ isPreviewMode }),
    [isPreviewMode]
  );

  // Reset all account-scoped state cleanly when switching accounts or signing out
  const prevScopeKeyRef = useRef<string>(scopeKey);
  useEffect(() => {
    if (prevScopeKeyRef.current === scopeKey) return;
    prevScopeKeyRef.current = scopeKey;
    profileDetailCacheRef.current.clear();
    setProfileCacheVersion((v) => v + 1);
    setSummary(isPreviewMode ? PREVIEW_HOME_SUMMARY : null);
    setActiveProfileDetail(null);
    setLoadingActiveProfileDetail(false);
    setClarityCatalog(null);
    setAddFundsOpen(false);
    setDailyReadingOpen(false);
    setCalibrationOpen(false);
    setActiveTrackerTab(null);
  }, [isPreviewMode, scopeKey]);

  const loadHomeSummary = useCallback(
    async (signal?: AbortSignal) => {
      if (isPreviewMode) {
        setSummary(PREVIEW_HOME_SUMMARY);
        setSummaryLoading(false);
        return;
      }
      setSummaryLoading(true);
      try {
        const token = await getAccessToken();
        if (!token || signal?.aborted) {
          if (!signal?.aborted) setSummaryLoading(false);
          return;
        }
        const res = await fetch('/api/apps/home-summary', {
          headers: { Authorization: `Bearer ${token}` },
          signal,
        });
        if (signal?.aborted) return;
        if (res.ok) {
          const data = (await res.json()) as HomeSummaryResponse;
          if (!signal?.aborted) setSummary(data);
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || signal?.aborted) return;
        // Non-fatal — home renders cleanly with available directory & preview controls
      } finally {
        if (!signal?.aborted) setSummaryLoading(false);
      }
    },
    [getAccessToken, isPreviewMode]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadHomeSummary(controller.signal);
    return () => {
      controller.abort();
    };
  }, [loadHomeSummary, scopeKey]);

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
    if (
      summary?.primaryProfile?.id &&
      targetId === summary.primaryProfile.id &&
      activeTrackerTab !== 'transits'
    ) {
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

    const controller = new AbortController();
    let cancelled = false;
    setLoadingActiveProfileDetail(true);
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token || cancelled) return;
        const res = await fetch(`/api/profiles/${encodeURIComponent(targetId)}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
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
          setProfileCacheVersion((v) => v + 1);
          setActiveProfileDetail({
            profileId: targetId,
            chart_json: data.profile.chart_json ?? null,
          });
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || cancelled) return;
        // Non-fatal fallback
      } finally {
        if (!cancelled) setLoadingActiveProfileDetail(false);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    activeCtxProfile?.id,
    activeTrackerTab,
    getAccessToken,
    isPreviewMode,
    scopeKey,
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
  }, [activeCtxProfile, isPreviewMode, profileCacheVersion, summary?.primaryProfile]);

  // Reset profile-scoped UI drawers when switching active birth profiles
  const prevProfileIdRef = useRef<string | null>(effectivePrimaryProfile?.id || null);
  useEffect(() => {
    const nextId = effectivePrimaryProfile?.id || null;
    if (prevProfileIdRef.current !== nextId) {
      prevProfileIdRef.current = nextId;
      setActiveTrackerTab(null);
    }
  }, [effectivePrimaryProfile?.id]);

  // Close inline Dasha preview on Escape (deferring to open overlays)
  useEffect(() => {
    if (activeTrackerTab !== 'dasha') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (document.querySelector('[role="menu"], [role="listbox"], [role="dialog"]')) return;
      setActiveTrackerTab(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTrackerTab]);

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

  const savedProfilesCount = Math.max(
    activeProfileCtx?.profiles.length ?? 0,
    stats.savedProfiles > 0 ? stats.savedProfiles : 0,
    effectivePrimaryProfile ? 1 : 0
  );

  const tierProfileLimit =
    appUser?.tier === 'guru' ? 200 : appUser?.tier === 'pro' ? 100 : 10;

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

  const miniAppBySlug = useMemo(() => {
    const map = new Map<string, (typeof miniApps)[number]>();
    for (const app of miniApps) map.set(app.slug, app);
    return map;
  }, [miniApps]);

  // Rotating interactive Apps driven dynamically by non-flagship `appEntries` (recent visits first, filled via deterministic seed)
  const rotatedApps = useMemo(() => {
    const eligible = appEntries.filter((entry) => entry.category !== 'flagship');
    const byId = new Map(eligible.map((entry) => [entry.id, entry]));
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
    const remaining = eligible.filter((entry) => !visitedIds.has(entry.id));
    const shuffledRemaining = rotateWithSeed(remaining, `${sessionSeed}:apps`);
    return [...visited, ...shuffledRemaining].slice(0, 6);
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

  const updateChartPlatesScrollButtons = useCallback(() => {
    const el = chartPlatesRowRef.current;
    if (!el) return;
    setCanScrollChartsLeft(el.scrollLeft > 4);
    setCanScrollChartsRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateChartPlatesScrollButtons();
    const el = chartPlatesRowRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateChartPlatesScrollButtons, { passive: true });
    window.addEventListener('resize', updateChartPlatesScrollButtons);
    const raf = window.requestAnimationFrame(updateChartPlatesScrollButtons);
    return () => {
      window.cancelAnimationFrame(raf);
      el.removeEventListener('scroll', updateChartPlatesScrollButtons);
      window.removeEventListener('resize', updateChartPlatesScrollButtons);
    };
  }, [updateChartPlatesScrollButtons]);

  const updateQuickNavScrollButtons = useCallback(() => {
    const el = quickNavScrollRef.current;
    if (!el) return;
    setCanScrollNavLeft(el.scrollLeft > 4);
    setCanScrollNavRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateQuickNavScrollButtons();
    const el = quickNavScrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateQuickNavScrollButtons, { passive: true });
    window.addEventListener('resize', updateQuickNavScrollButtons);
    const raf = window.requestAnimationFrame(updateQuickNavScrollButtons);
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateQuickNavScrollButtons)
        : null;
    observer?.observe(el);
    return () => {
      el.removeEventListener('scroll', updateQuickNavScrollButtons);
      window.removeEventListener('resize', updateQuickNavScrollButtons);
      window.cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [updateQuickNavScrollButtons]);

  const handleScrollQuickNav = useCallback((direction: 'prev' | 'next') => {
    const el = quickNavScrollRef.current;
    if (!el) return;
    const step = Math.max(220, Math.round(el.clientWidth * 0.6));
    el.scrollBy({ left: direction === 'next' ? step : -step, behavior: 'smooth' });
  }, []);

  const handleScrollChartPlates = useCallback((direction: 'prev' | 'next') => {
    const el = chartPlatesRowRef.current;
    if (!el) return;
    const distance = Math.max(280, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: direction === 'next' ? distance : -distance, behavior: 'smooth' });
  }, []);

  const handleSelectClarityFromDiscovery = useCallback(
    (product: InstantClarityProductDTO) => {
      const params = new URLSearchParams({ tab: 'packages', product: product.slug });
      if (product.topicSlug) params.set('topic', product.topicSlug);
      navigate(`/app/reports?${params.toString()}`);
    },
    [navigate]
  );

  const renderDashaBlock = (compactHeaderOnClose?: () => void) => {
    if (!effectivePrimaryProfile && !summaryLoading) {
      return (
        <div className="rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              Your Time · Getting Started
            </p>
            <h3 className="font-sans text-[15px] sm:text-[18px] font-bold tracking-[-0.02em] text-[#2D2923]">
              Add a birth chart to unlock live timing
            </h3>
            <p className="text-[12px] sm:text-[13px] text-[#5C5449] leading-relaxed max-w-xl">
              See your active life chapter and planetary movements tailored to your birth details.
            </p>
          </div>
          <Link
            to="/app/profiles?new=1"
            className={`${HOME_BUTTON_STYLES.obsidian} h-8 px-3.5 text-[11.5px] sm:text-[12px] shrink-0 self-start sm:self-center`}
          >
            <Plus className="h-3 w-3 text-[#C9B48C]" aria-hidden="true" />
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
        <div className="rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              Western Tropical · Current Sky
              {activeProfileLabel ? ` · ${activeProfileLabel}` : ''}
            </p>
            <h3 className="font-sans text-[15px] sm:text-[18px] font-bold tracking-[-0.02em] text-[#2D2923]">
              Live planetary transits for your chart
            </h3>
            <p className="text-[12px] sm:text-[13px] text-[#5C5449] leading-relaxed max-w-xl">
              Vimshottari Dasha is a Vedic Sidereal system. Explore current Tropical planetary transits and active aspects instead.
            </p>
          </div>
          <Link
            to={westernHref}
            className={`${HOME_BUTTON_STYLES.ivory} h-8 px-3.5 text-[11.5px] sm:text-[12px] shrink-0 self-start sm:self-center`}
          >
            <Orbit className="h-3 w-3 text-[#8B7355]" aria-hidden="true" />
            <span>Explore Transits</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      );
    }

    return (
      <div
        id={compactHeaderOnClose ? 'home-tracker-panel-dasha' : undefined}
        role={compactHeaderOnClose ? 'region' : undefined}
        aria-label={compactHeaderOnClose ? 'Dasha Tracker' : undefined}
        className="space-y-2"
      >
        {compactHeaderOnClose && (
          <div className="flex items-center justify-between px-1">
            <span className="text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              Dasha Tracker
            </span>
            <button
              type="button"
              onClick={compactHeaderOnClose}
              className="h-8 sm:h-6 inline-flex items-center px-2.5 sm:px-2 text-[11px] font-semibold text-[#6A5736] hover:text-[#2D2923] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-lg"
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
    { id: 'dasha', label: 'Dasha Tracker', icon: <Hourglass className="h-3.5 w-3.5" aria-hidden="true" /> },
    { id: 'transits', label: 'Transit Tracker', icon: <Orbit className="h-3.5 w-3.5" aria-hidden="true" /> },
  ];

  const openChatHref = effectivePrimaryProfile?.id
    ? `/app/chat?profileId=${encodeURIComponent(effectivePrimaryProfile.id)}`
    : '/app/chat';

  const openChatButton = (
    <Link
      to={openChatHref}
      className={`${HOME_BUTTON_STYLES.obsidian} h-8 px-3 text-[11.5px] sm:text-[12px]`}
    >
      <span>Open Chat</span>
      <ArrowRight className="h-3 w-3 text-[#CCBB98]" aria-hidden="true" />
    </Link>
  );

  return (
    <div id="app-home-top" className="space-y-5 sm:space-y-7 pb-6 sm:pb-10 overflow-x-clip max-w-full">
      {/* ─── SECTION 1: STICKY HOME + HORIZONTALLY SCROLLABLE QUICK-NAV PILL BAR ─── */}
      <HomeScrollReveal immediate>
      <section aria-label="Workspace quick navigation" className="space-y-2.5">
        <div className="relative flex items-center min-w-0">
          {/* Pinned Home icon — stays anchored while the remaining pills scroll horizontally */}
          <div className="relative z-10 shrink-0 flex items-center pr-2 mr-1.5 border-r border-[#3D3830]/[0.12]">
            <button
              type="button"
              onClick={() => {
                setActiveTrackerTab(null);
                document
                  .getElementById('app-home-top')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              aria-label="Home"
              aria-current="page"
              title="Home"
              className={`${HOME_BUTTON_STYLES.obsidian} h-9 w-9 sm:h-8 sm:w-8 shrink-0 !px-0 justify-center`}
            >
              <Home className="h-3.5 w-3.5 text-[#CCBB98]" aria-hidden="true" />
            </button>
          </div>

          <div className="relative flex-1 min-w-0 flex items-center">
            {canScrollNavLeft && (
              <div className="absolute left-0 top-0 bottom-0 z-10 flex items-center bg-gradient-to-r from-[#F4EFE5] via-[#F4EFE5]/90 to-transparent pr-3">
                <button
                  type="button"
                  onClick={() => handleScrollQuickNav('prev')}
                  aria-label="Scroll navigation left"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#3D3830]/[0.14] bg-[#FDFBF7] text-[#3D3830] shadow-[0_2px_6px_-2px_rgba(21,25,30,0.18)] hover:bg-[#FFFFFF] hover:border-[#B8965A]/45 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <div
              ref={quickNavScrollRef}
              role="navigation"
              aria-label="Primary sections"
              className="flex flex-1 min-w-0 items-center gap-1.5 overflow-x-auto overscroll-x-contain no-scrollbar py-0.5 px-1"
            >
              {[
                { label: 'Favorites', to: '/app/favourites', icon: <Star className="h-3.5 w-3.5" aria-hidden="true" /> },
                { label: 'Chat', to: '/app/chat', icon: <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" /> },
                { label: 'Apps', to: '/app/apps', icon: <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" /> },
                { label: 'Consultations', to: '/app/reports', icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> },
                { label: 'Videos', to: '/app/videos', icon: <PlaySquare className="h-3.5 w-3.5" aria-hidden="true" /> },
                { label: 'Life Portrait', to: '/app/life-portrait', icon: <Compass className="h-3.5 w-3.5" aria-hidden="true" /> },
                { label: 'Your Time', to: '/app/your-time', icon: <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`${HOME_BUTTON_STYLES.ivory} h-9 sm:h-8 shrink-0 whitespace-nowrap px-3 text-[11.5px] sm:text-[12px]`}
                >
                  <span className="text-[#8B7355]">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}

              {quickTrackerButtons.map((btn) => {
                const isOpen = activeTrackerTab === btn.id;
                const shortLabel = btn.id === 'dasha' ? 'Dasha' : 'Transit';
                return (
                  <button
                    key={btn.id}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? `home-tracker-panel-${btn.id}` : undefined}
                    onClick={() => handleToggleTracker(btn.id)}
                    className={`${
                      isOpen ? HOME_BUTTON_STYLES.obsidian : HOME_BUTTON_STYLES.ivory
                    } h-9 sm:h-8 shrink-0 whitespace-nowrap px-3 text-[11.5px] sm:text-[12px]`}
                  >
                    <span className={isOpen ? 'text-[#CCBB98]' : 'text-[#8B7355]'}>{btn.icon}</span>
                    <span>{shortLabel}</span>
                    {isOpen ? (
                      <ChevronUp className="h-3 w-3 opacity-85" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3 w-3 opacity-60" aria-hidden="true" />
                    )}
                  </button>
                );
              })}

              {[
                { label: 'Chart Breakdown', to: '/app/insights', icon: <ScrollText className="h-3.5 w-3.5" aria-hidden="true" /> },
                { label: 'Chart Intelligence', to: '/app/intelligence', icon: <Brain className="h-3.5 w-3.5" aria-hidden="true" /> },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`${HOME_BUTTON_STYLES.ivory} h-9 sm:h-8 shrink-0 whitespace-nowrap px-3 text-[11.5px] sm:text-[12px]`}
                >
                  <span className="text-[#8B7355]">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>

            {canScrollNavRight && (
              <div className="absolute right-0 top-0 bottom-0 z-10 flex items-center bg-gradient-to-l from-[#F4EFE5] via-[#F4EFE5]/90 to-transparent pl-3">
                <button
                  type="button"
                  onClick={() => handleScrollQuickNav('next')}
                  aria-label="Scroll navigation right"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#3D3830]/[0.14] bg-[#FDFBF7] text-[#3D3830] shadow-[0_2px_6px_-2px_rgba(21,25,30,0.18)] hover:bg-[#FFFFFF] hover:border-[#B8965A]/45 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Compact Expandable Daily Reading Strip */}
        <div className="rounded-xl border border-[#3D3830]/12 bg-gradient-to-b from-[#FFFFFF] via-[#FDFBF7] to-[#F6F1E7] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_3px_10px_-6px_rgba(21,25,30,0.18)] overflow-hidden">
          <button
            type="button"
            onClick={() => setDailyReadingOpen((prev) => !prev)}
            aria-expanded={dailyReadingOpen}
            aria-controls="home-daily-perspective-body"
            className="flex min-h-[36px] w-full items-center justify-between gap-2.5 px-3 py-2 text-left transition-colors hover:bg-[#F5F0E6]/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
          >
            <span
              className={`min-w-0 flex-1 text-[12px] sm:text-[12.5px] font-medium leading-snug text-[#3D3830] ${
                dailyReadingOpen ? '' : 'truncate'
              }`}
            >
              {dailyPerspective.statement}
            </span>
            {dailyReadingOpen ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#8B7355]" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#8B7355]" aria-hidden="true" />
            )}
          </button>
          <div
            id="home-daily-perspective-body"
            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
              dailyReadingOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <div className="border-t border-[#3D3830]/10 px-3 pb-2.5 pt-2 text-[12px] leading-relaxed text-[#5C5347]">
                {dailyPerspective.expandedBody && <p>{dailyPerspective.expandedBody}</p>}
                {dailyPerspective.attributionLabel && (
                  <p className="mt-1.5 text-[10.5px] font-semibold text-[#8B7355]">
                    {dailyPerspective.attributionLabel}
                  </p>
                )}
              </div>
            </div>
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
            className="min-h-[38px] inline-flex items-center gap-2 rounded-full border border-[#B8965A]/40 bg-[#F4EFE6] px-3.5 py-1.5 text-[12px] font-semibold text-[#2D2923] hover:bg-[#EAE3D7] transition-colors"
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

        {activeTrackerTab === 'dasha' && renderDashaBlock(() => setActiveTrackerTab(null))}

        {activeTrackerTab === 'transits' && (
          <div
            id="home-tracker-panel-transits"
            role="region"
            aria-label="Transit Tracker"
            className="space-y-2"
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                Transit Tracker
              </span>
              <button
                type="button"
                onClick={() => setActiveTrackerTab(null)}
                className="h-8 sm:h-6 inline-flex items-center px-2.5 sm:px-2 text-[11px] font-semibold text-[#6A5736] hover:text-[#2D2923] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-lg"
              >
                Collapse
              </button>
            </div>
            <div className="rounded-2xl sm:rounded-3xl overflow-hidden border border-[#3D3830]/14 bg-[#FAF7F2]">
              <Suspense
                fallback={
                  <div className="flex items-center gap-2 px-4 py-5 text-[13px] text-[#5C5449]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#B8965A]" aria-hidden="true" />
                    <span>Loading Transit Tracker…</span>
                  </div>
                }
              >
                <LazyTransitTrackerPage embedded />
              </Suspense>
            </div>
          </div>
        )}
      </section>
      </HomeScrollReveal>

      {/* ─── SECTION 2: CONTINUE CONVERSATIONS, QUICK-ASK, GUIDES & EMOTIONAL DISCOVERY ─── */}
      <HomeScrollReveal immediate delayMs={90}>
      <section aria-label="Your Council" className="space-y-6 sm:space-y-8">
        {/* 2A. Continue Conversations (up to 10 real threads: compact ivory cards) */}
        {(summaryLoading || recentThreads.length > 0) && (
          <div className="space-y-2.5">
            <HomeSectionHeading
              title="Continue conversations"
              rightSlot={openChatButton}
            />

            {summaryLoading ? (
              <div className="flex gap-2.5 overflow-x-auto overscroll-x-contain pb-1 no-scrollbar">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="shrink-0 w-[224px] h-[98px] rounded-2xl bg-[#EAE3D7]/70 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="flex gap-2 sm:gap-2.5 overflow-x-auto overscroll-x-contain pb-1 snap-x no-scrollbar md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:overflow-visible">
                {recentThreads.map((conv) => {
                  const isCompanion = conv.pillar === 'companion';
                  const isStreamingHere =
                    chatActivity.isStreaming && chatActivity.conversationId === conv.id;
                  const isUnreadReadyHere =
                    !chatActivity.isStreaming &&
                    chatActivity.completedUnread &&
                    chatActivity.conversationId === conv.id;
                  const toneSeed = `${conv.id}:${conv.companion_name || ''}:${conv.pillar || ''}`;
                  let toneHash = 0;
                  for (let i = 0; i < toneSeed.length; i += 1) {
                    toneHash = (toneHash * 31 + toneSeed.charCodeAt(i)) >>> 0;
                  }
                  const CONVERSATION_TONES = [
                    'border-[#3D3830]/11 bg-gradient-to-b from-[#FFFFFF] to-[#FAF7F2] hover:border-[#BFA980]/55',
                    'border-[#8E7648]/15 bg-gradient-to-b from-[#FCF9F2] to-[#F5EFE3] hover:border-[#B8965A]/55',
                    'border-[#5E6964]/14 bg-gradient-to-b from-[#F7F9F7] to-[#EEF1ED] hover:border-[#7B8B83]/50',
                    'border-[#7A6358]/14 bg-gradient-to-b from-[#FBF8F5] to-[#F3ECE6] hover:border-[#A4887A]/50',
                    'border-[#595F6A]/14 bg-gradient-to-b from-[#F8F9FA] to-[#EFF0F2] hover:border-[#7D8594]/50',
                  ] as const;
                  const cardToneClass = CONVERSATION_TONES[toneHash % CONVERSATION_TONES.length];
                  return (
                    <Link
                      key={conv.id}
                      to={`/app/chat/${conv.id}`}
                      className={`snap-start shrink-0 w-[196px] sm:w-[236px] md:w-auto group flex flex-col justify-between gap-2 rounded-[20px] rounded-bl-[6px] border ${cardToneClass} shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_10px_-6px_rgba(61,56,48,0.16)] transition-all p-3 sm:p-3.5 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980] min-w-0`}
                    >
                      <div className="flex items-start justify-between gap-2">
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
                            <span className="cc-glass-orb h-8 w-8 rounded-full text-[#CBB894] flex items-center justify-center shrink-0">
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          )}
                        </span>
                        <span className="flex items-center gap-1 shrink-0">
                          {isStreamingHere ? (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#8B7355]">
                              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                              Replying…
                            </span>
                          ) : isUnreadReadyHere ? (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#4E7466]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#4E7466]" aria-hidden="true" />
                              Ready
                            </span>
                          ) : (
                            <span className="font-mono tabular-nums text-[10.5px] text-[#8B8275]">
                              {formatRelativeDate(conv.updated_at)}
                            </span>
                          )}
                        </span>
                      </div>

                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[13.5px] font-normal text-[#2D2923] leading-snug line-clamp-2">
                          {conv.title || conv.companion_name || 'Consultation'}
                        </p>
                        <p className="text-[11px] text-[#6B6256] truncate">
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

        {/* 2B + 2C. Ask a question & Guides side by side on desktop, stacked compactly on mobile */}
        <div
          className={`grid grid-cols-1 gap-5 sm:gap-6 ${
            rotatedGuides.length > 0 ? 'lg:grid-cols-12 items-stretch' : ''
          }`}
        >
          <div className={rotatedGuides.length > 0 ? 'lg:col-span-6 min-w-0 flex flex-col' : 'min-w-0'}>
            <HomeCouncilQuickAsk
              companions={companions}
              chatEntries={chatEntries}
              councilExperts={councilExperts}
              profileId={effectivePrimaryProfile?.id}
              profileLabel={activeProfileLabel || null}
              className="h-full"
            />
          </div>

          {rotatedGuides.length > 0 && (
            <div className="lg:col-span-6 min-w-0 flex flex-col space-y-2.5">
              <HomeSectionHeading
                title="More guides"
                actionLabel="Browse all"
                actionTo="/app/companions"
              />

              <div className="flex gap-2.5 overflow-x-auto overscroll-x-contain pb-1 snap-x no-scrollbar lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-2.5 lg:overflow-visible lg:pb-0 lg:flex-1">
                {rotatedGuides.slice(0, 6).map(({ companion, directoryMatch }) => {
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
                      className="snap-start shrink-0 w-[138px] sm:w-[162px] lg:w-auto relative rounded-2xl border border-[#3D3830]/12 bg-gradient-to-b from-[#FFFFFF] to-[#FAF6EE] p-2.5 sm:p-3 flex flex-col justify-between gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-10px_rgba(21,25,30,0.2)] transition-all hover:-translate-y-0.5 hover:border-[#B8965A]/55 min-w-0"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <Link
                          to={href}
                          onClick={() => directoryMatch && recordVisit(directoryMatch)}
                          className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-full"
                        >
                          <CompanionAvatar
                            name={companion.name}
                            avatarUrl={companion.avatar_url}
                            palette={companion.monogram_palette || undefined}
                            size="sm"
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
                            className={`${HOME_BUTTON_STYLES.cardStar} -mt-1.5 -mr-1.5 sm:-mt-0.5 sm:-mr-0.5 ${
                              fav
                                ? 'text-[#B8965A] hover:bg-[#F4EFE6]'
                                : 'text-[#A09688] hover:text-[#2D2923] hover:bg-[#F4EFE6]'
                            }`}
                          >
                            <Star
                              className={`h-3 w-3 ${fav ? 'fill-[#B8965A]' : ''}`}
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
                        <p className="text-[12.5px] sm:text-[13px] font-bold text-[#2D2923] truncate">
                          {companion.name}
                        </p>
                        <p className="text-[10.5px] sm:text-[11px] text-[#6B6256] line-clamp-2 leading-snug">
                          {companion.card_subtitle || companion.primary_expertise || companion.tagline}
                        </p>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 2D. Emotional Discovery ("What's on your mind?") — temporarily hidden */}
        {false && (
          <HomeEmotionalDiscoverySection
            companions={companions}
            chatEntries={chatEntries}
            appEntries={appEntries}
            clarityProducts={clarityCatalog?.products || []}
            profileId={effectivePrimaryProfile?.id}
            onSelectClarityPackage={handleSelectClarityFromDiscovery}
          />
        )}
      </section>
      </HomeScrollReveal>

      {/* ─── SECTION 3: LEARN MORE ABOUT YOURSELF (CHART-MATCHED TOPICS) ─── */}
      <HomeScrollReveal>
        <LearnMoreAboutYourselfSection
          key={scopeKey}
          profileId={effectivePrimaryProfile?.id}
          profileLabel={activeProfileLabel || null}
          savedProfilesCount={savedProfilesCount}
          profilesLoading={Boolean(!isPreviewMode && (activeProfileCtx?.isLoading || summaryLoading))}
          isPreviewMode={isPreviewMode}
          getAccessToken={getAccessToken}
        />
      </HomeScrollReveal>

      {/* ─── SECTION 4: UNDERSTAND YOUR TIME (INLINE MOBILE-OPTIMISED DASHA) ─── */}
      <HomeScrollReveal>
        <section aria-label="Understand your time" className="space-y-2.5">
          <HomeSectionHeading
            title="Understand your time"
            actionLabel="Full Overview"
            actionTo="/app/your-time"
          />
          {renderDashaBlock()}
        </section>
      </HomeScrollReveal>

      {/* ─── SECTION 5: EXPLORE YOUR BIRTH CHART (HEADING OUTSIDE, 4 FLAGSHIPS INSIDE OBSIDIAN CHAMBER) ─── */}
      <HomeScrollReveal>
        <section aria-label="Explore your birth chart" className="space-y-2.5">
          <HomeSectionHeading
            title="Explore your birth chart"
            actionLabel="Manage charts"
            actionTo="/app/profiles"
          />
          <div className="cc-obsidian-chamber rounded-2xl sm:rounded-3xl p-3.5 sm:p-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {HOME_BIRTH_CHART_FLAGSHIPS.map((card, idx) => (
                <HomeScrollReveal key={card.id} delayMs={Math.min(idx * 45, 300)}>
                  <Link
                    to={card.to}
                    className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-2xl"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/[0.10] bg-[#14171C] shadow-[0_10px_24px_-14px_rgba(0,0,0,0.55)] transition-all duration-300 ease-out group-hover:-translate-y-0.5 group-hover:border-[#CCBB98]/45 group-hover:shadow-[0_16px_30px_-14px_rgba(0,0,0,0.7)]">
                      <img
                        src={card.imageUrl}
                        alt={card.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035] motion-reduce:transition-none"
                      />
                    </div>
                    <p className="mt-2.5 px-0.5 text-[13px] sm:text-[14px] font-semibold tracking-[-0.012em] text-[#F2ECE0] group-hover:text-[#DFC7A0] transition-colors truncate">
                      {card.title}
                    </p>
                  </Link>
                </HomeScrollReveal>
              ))}
            </div>
          </div>
        </section>
      </HomeScrollReveal>

      {/* ─── SECTION 6: EXPLORE YOUR CHART (HORIZONTAL SCROLLABLE ROW, 5 CARDS ON DESKTOP) ─── */}
      <section aria-label="Explore your chart" className="space-y-2.5">
        <HomeScrollReveal>
          <HomeSectionHeading
            title="Explore your chart"
            actionLabel="Life Portrait"
            actionTo="/app/life-portrait"
          />
        </HomeScrollReveal>
        <div className="relative group/chart-plates-row">
          {canScrollChartsLeft && (
            <button
              type="button"
              onClick={() => handleScrollChartPlates('prev')}
              aria-label="Previous chart views"
              className="hidden md:inline-flex items-center justify-center absolute left-2 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full border border-[#CBB894]/35 bg-[#12161C]/88 backdrop-blur-md text-[#F2ECE0] shadow-[0_8px_22px_-6px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(244,236,220,0.12)] hover:bg-[#1C212A]/95 hover:border-[#DFC7A0]/65 hover:text-[#FAF7F2] hover:scale-105 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]"
            >
              <ChevronLeft className="h-4 w-4 stroke-[2]" aria-hidden="true" />
            </button>
          )}
          <div
            ref={chartPlatesRowRef}
            className="flex flex-nowrap gap-2.5 sm:gap-3 overflow-x-auto overscroll-x-contain pb-1 pt-0.5 snap-x no-scrollbar scroll-smooth"
          >
            {HOME_CHART_PLATES.map((plate, idx) => {
              const explorationKey = HOME_PLATE_EXPLORATION_KEYS[plate.id];
              return (
                <HomeScrollReveal
                  key={plate.id}
                  delayMs={Math.min(idx * 42, 340)}
                  className="shrink-0 snap-start w-[152px] sm:w-[180px] md:w-[calc((100%-2.25rem)/4)] lg:w-[calc((100%-3rem)/5)]"
                >
                  <Link
                    to={plate.to}
                    aria-label={plate.title}
                    className="group relative block aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#3D3830]/14 bg-[#0E1114] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B8965A]/55 hover:shadow-[0_14px_28px_-16px_rgba(21,25,30,0.44)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                  >
                    {explorationKey ? (
                      <ExplorationPainterlyCard
                        explorationKey={explorationKey}
                        fontClassName="font-sans"
                      />
                    ) : (
                      <img
                        src={plate.imageUrl}
                        alt={plate.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </Link>
                </HomeScrollReveal>
              );
            })}
          </div>
          {canScrollChartsRight && (
            <button
              type="button"
              onClick={() => handleScrollChartPlates('next')}
              aria-label="Next chart views"
              className="hidden md:inline-flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full border border-[#CBB894]/35 bg-[#12161C]/88 backdrop-blur-md text-[#F2ECE0] shadow-[0_8px_22px_-6px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(244,236,220,0.12)] hover:bg-[#1C212A]/95 hover:border-[#DFC7A0]/65 hover:text-[#FAF7F2] hover:scale-105 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]"
            >
              <ChevronRight className="h-4 w-4 stroke-[2]" aria-hidden="true" />
            </button>
          )}
        </div>
      </section>

      {/* ─── SECTION 7: INSTANT CLARITY (LINKS DIRECTLY TO DEDICATED PAGE WITH PACKAGE SELECTED) ─── */}
      <HomeScrollReveal>
        <div id="home-instant-clarity" className="scroll-mt-6">
          <HomeInstantClaritySection
            key={scopeKey}
            isPreviewMode={isPreviewMode}
            onCatalogLoaded={setClarityCatalog}
          />
        </div>
      </HomeScrollReveal>

      {/* ─── SECTION 8: ROTATING INTERACTIVE APPS ─── */}
      <section aria-label="Interactive Apps" className="space-y-2.5">
        <HomeScrollReveal>
          <HomeSectionHeading
            title="Apps"
            actionLabel="All Apps"
            actionTo="/app/apps"
          />
        </HomeScrollReveal>

        {rotatedApps.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5 py-1">
            {rotatedApps.map((entry, idx) => {
              const activeRun =
                appRuns.find(
                  (run) =>
                    run.appSlug === entry.slug && (run.status === 'running' || !run.viewed)
                ) || null;
              const statusNode = activeRun ? (
                <span
                  className={`inline-flex items-center gap-1 text-[10.5px] sm:text-[11px] font-semibold ${
                    activeRun.status === 'error'
                      ? 'text-[#7A3E36]'
                      : activeRun.status === 'running'
                      ? 'text-[#8B7355]'
                      : 'text-[#2D6A4F]'
                  }`}
                >
                  {activeRun.status === 'running' && (
                    <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" />
                  )}
                  <span>
                    {activeRun.status === 'running'
                      ? 'Running…'
                      : activeRun.status === 'error'
                      ? 'Needs attention'
                      : 'Ready'}
                  </span>
                </span>
              ) : null;
              const customIconUrl = entry.isMiniApp
                ? miniAppBySlug.get(entry.slug)?.iconUrl || null
                : null;
              const destination =
                entry.isMiniApp && activeCtxProfile?.id
                  ? `${entry.destination}?profileId=${encodeURIComponent(activeCtxProfile.id)}`
                  : entry.destination;

              return (
                <WarmPhotoAppCard
                  key={entry.id}
                  title={entry.title}
                  subtitle={entry.subtitle}
                  photoUrl={resolveAppPhotoUrl(entry.slug, customIconUrl)}
                  isFavorite={isFavorite(entry.id)}
                  onToggleFavorite={(e) => {
                    e.stopPropagation();
                    toggleFavorite(entry);
                  }}
                  onOpen={() => {
                    recordVisit(entry);
                    navigate(destination);
                  }}
                  delayMs={Math.min(idx * 36, 240)}
                  statusNode={statusNode}
                />
              );
            })}
          </div>
        ) : (
          <HomeScrollReveal>
            <HomeOverlayTile
              imageUrl={HOME_APPS_ART}
              title="Apps"
              to="/app/apps"
              aspectClassName="aspect-[21/7]"
            />
          </HomeScrollReveal>
        )}
      </section>

      {/* ─── SECTION 9: YOUR FAVOURITES ─── */}
      {favouriteEntries.length > 0 && (
        <HomeScrollReveal>
          <section aria-label="Your favourites" className="space-y-2.5">
            <HomeSectionHeading
              title="Your favourites"
              actionLabel="View all"
              actionTo="/app/favourites"
            />
            <div className="flex items-stretch gap-2 overflow-x-auto overscroll-x-contain pb-1 no-scrollbar md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 md:overflow-visible">
              {favouriteEntries.map((entry, idx) => {
                const isChat = entry.type === 'chat';
                return (
                  <div
                    key={entry.id}
                    className="shrink-0 w-[164px] sm:w-[192px] md:w-auto flex items-center gap-1.5 rounded-2xl border border-[#3D3830]/12 bg-gradient-to-b from-[#FFFFFF] to-[#FAF6EE] px-2.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_3px_10px_-8px_rgba(21,25,30,0.2)] transition-colors hover:border-[#B8965A]/50 min-w-0 animate-cc-card-float"
                    style={{ animationDelay: `${Math.min(idx * 42, 340)}ms` }}
                  >
                    <Link
                      to={entry.destination}
                      onClick={() => recordVisit(entry)}
                      className="flex items-center gap-2 min-w-0 flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-xl"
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
                        <img
                          src={resolveAppPhotoUrl(
                            entry.slug,
                            entry.isMiniApp ? miniAppBySlug.get(entry.slug)?.iconUrl || null : null
                          )}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          className="h-8 w-8 shrink-0 rounded-[9px] object-cover ring-1 ring-[#3D3830]/[0.10]"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] sm:text-[12.5px] font-bold text-[#2D2923]">
                          {entry.title}
                        </p>
                        <p className="truncate text-[10px] sm:text-[10.5px] text-[#6B6256]">
                          {isChat ? 'Guide' : 'App'}
                        </p>
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(entry)}
                      aria-label={`Remove ${entry.title} from favourites`}
                      className={`${HOME_BUTTON_STYLES.cardStar} text-[#B8965A] hover:bg-[#F4EFE6]`}
                    >
                      <Star className="h-3 w-3 fill-[#B8965A]" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </HomeScrollReveal>
      )}

      {/* ─── SECTION 10: LIVING CONTEXT, PHILOSOPHY & COMPACT AVAILABLE FUNDS BAR ─── */}
      <HomeScrollReveal>
      <section aria-label="Context, philosophy, and wallet" className="space-y-3 sm:space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
          {/* Living Context & Memory Inspector */}
          <div className="lg:col-span-8 rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-4 sm:p-5 flex flex-col justify-between gap-3">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[14px] font-semibold text-[#2D2923]">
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
              {effectivePrimaryProfile && (effectivePrimaryProfile.life_context_completeness ?? 0) < 100 && (
                <div className="h-1.5 w-full max-w-md rounded-full bg-[#3D3830]/10 overflow-hidden">
                  <div
                    style={{ width: `${effectivePrimaryProfile.life_context_completeness ?? 0}%` }}
                    className="h-full rounded-full bg-[#8B7355] transition-all duration-300"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  setCalibrationTab('memory');
                  setCalibrationOpen(true);
                }}
                className={`${HOME_BUTTON_STYLES.ivory} h-8 px-3 text-[11.5px]`}
              >
                <Brain className="h-3 w-3 text-[#8B7355]" aria-hidden="true" />
                <span>Memory Inspector</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalibrationTab('context');
                  setCalibrationOpen(true);
                }}
                className={`${HOME_BUTTON_STYLES.obsidian} h-8 px-3.5 text-[11.5px]`}
              >
                <span>{effectivePrimaryProfile ? 'Edit Life Context' : 'Set Living Context'}</span>
                <ArrowRight className="h-3 w-3 text-[#D2B478]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* About CosmicCouncil */}
          <div className="lg:col-span-4">
            <HomeOverlayTile
              imageUrl={HOME_ABOUT_ART}
              title="About CosmicCouncil"
              to="/app/about?section=overview"
              aspectClassName="aspect-[16/9] lg:h-full lg:aspect-auto min-h-[144px]"
            />
          </div>
        </div>

        {/* Compact Available Funds Bar + Inline Lazy Add Funds Panel */}
        <div className="space-y-2.5">
          <div className="rounded-2xl sm:rounded-3xl bg-[#F1ECE3] border border-[#3D3830]/12 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                <span className="text-[11px] font-medium text-[#7A3E36] mr-1">
                  Balance below 10%
                </span>
              )}
              <button
                type="button"
                aria-expanded={addFundsOpen}
                aria-controls={addFundsOpen ? 'home-add-funds-panel' : undefined}
                onClick={() => setAddFundsOpen((prev) => !prev)}
                className={`${HOME_BUTTON_STYLES.obsidian} h-8 px-3.5 text-[11.5px] sm:text-[12px]`}
              >
                <span>{addFundsOpen ? 'Hide funds' : 'Add funds'}</span>
                {addFundsOpen ? (
                  <ChevronUp className="h-3 w-3 text-[#D2B478]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3 w-3 text-[#D2B478]" aria-hidden="true" />
                )}
              </button>
              <Link
                to="/app/billing"
                className="h-8 inline-flex items-center gap-1 px-2 text-[11.5px] sm:text-[12px] font-semibold text-[#6A5736] hover:text-[#2D2923] transition-colors whitespace-nowrap"
              >
                <span>Billing</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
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
      </HomeScrollReveal>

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
