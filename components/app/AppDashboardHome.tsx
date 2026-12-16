import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Compass,
  FileText,
  Hash,
  Heart,
  HeartHandshake,
  LayoutGrid,
  MessageCircle,
  MessageSquare,
  Plus,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { countLivingContextSignals } from '../../lib/lifeContextSchema';
import { DEFAULT_COMPANION_SPECIALIZATIONS } from '../../lib/companionV2Schema';
import type {
  LifePortraitHomeTeaser,
  LifePortraitProfileResponse,
} from '../../lib/lifePortraitTypes';
import { useAuth } from './AuthContext';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import AstrologyModeToggle from './AstrologyModeToggle';
import type { CompiledChartJson } from './ChartViewer';
import CompanionAvatar from './CompanionAvatar';
import CompanionDiscoveryControls from './CompanionDiscoveryControls';
import LifeContextModal from './LifeContextModal';
import TimingRadarDashboard from './TimingRadarDashboard';
import { VimshottariDashaExplorer } from './dasha/VimshottariDashaExplorer';
import { getUserProfileDisplayLabel } from './chatUtilities';
import {
  COMPANION_LABEL_PLURAL,
  isConsultantCatalogEntryAllowed,
  matchesCompanionDiscoveryFilter,
  type CompanionDiscoveryTabId,
} from './chatTypes';
import { PREVIEW_CHART_JSON, PREVIEW_PUBLIC_COMPANIONS } from './previewFixtures';
import {
  CLIENT_MINI_APPS,
  PREVIEW_HOME_SUMMARY,
  renderMiniAppIcon,
} from './miniAppsClientData';
import {
  DEFAULT_MINI_APP_CATEGORY_RECORDS,
  type HomeSummaryResponse,
  type MiniAppCategory,
  type MiniAppCategoryRecord,
  type MiniAppDefinition,
} from './miniAppsTypes';

const FAVORITES_STORAGE_KEY = 'cc_favorite_apps_v1';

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
  const navigate = useNavigate();
  const location = useLocation();
  const { appUser, stats, isPreviewMode, getAccessToken, astrologyMode, setAstrologyMode } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const activeCtxProfile = activeProfileCtx?.activeProfile || null;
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
  const lifePortraitTeaserCacheRef = useRef<Map<string, LifePortraitHomeTeaser | null>>(new Map());
  const [switchedLifePortraitTeaser, setSwitchedLifePortraitTeaser] =
    useState<LifePortraitHomeTeaser | null>(null);
  const [catalogApps, setCatalogApps] = useState<MiniAppDefinition[]>(CLIENT_MINI_APPS);
  const [appCategories, setAppCategories] = useState<MiniAppCategoryRecord[]>(
    DEFAULT_MINI_APP_CATEGORY_RECORDS
  );
  const [summaryLoading, setSummaryLoading] = useState<boolean>(!isPreviewMode);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [calibrationTab, setCalibrationTab] = useState<'context' | 'memory'>('context');
  const [activeCompanionGroup, setActiveCompanionGroup] =
    useState<CompanionDiscoveryTabId>('spiritual_guides');
  const [activeCompanionChip, setActiveCompanionChip] = useState<string | null>(null);
  const [activeCompanionSpecialization, setActiveCompanionSpecialization] = useState<string | null>(null);
  const [companionSearchQuery, setCompanionSearchQuery] = useState('');
  const [showAllDashboardCompanions, setShowAllDashboardCompanions] = useState(false);
  const [activeAppCategory, setActiveAppCategory] = useState<
    'all' | 'popular' | MiniAppCategory | 'favorites'
  >(() => (isPreviewMode ? 'all' : 'popular'));
  const [favoriteSlugs, setFavoriteSlugs] = useState<string[]>(() => {
    if (isPreviewMode) return PREVIEW_HOME_SUMMARY.favoriteAppSlugs;
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as string[];
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    if (isPreviewMode) {
      setActiveAppCategory('all');
    }
  }, [isPreviewMode]);

  useEffect(() => {
    if (location.hash === '#timing-radar') {
      const timer = window.setTimeout(() => {
        const el = document.getElementById('timing-radar');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [location.hash, summaryLoading]);

  const loadHomeSummary = useCallback(async () => {
    if (isPreviewMode) {
      setSummary(PREVIEW_HOME_SUMMARY);
      setCatalogApps(CLIENT_MINI_APPS);
      setFavoriteSlugs(PREVIEW_HOME_SUMMARY.favoriteAppSlugs);
      setSummaryLoading(false);
      fetch('/api/public/apps')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.apps) && data.apps.length > 0) {
            setCatalogApps(data.apps as MiniAppDefinition[]);
          }
          if (data && Array.isArray(data.categories) && data.categories.length > 0) {
            setAppCategories(data.categories as MiniAppCategoryRecord[]);
          }
        })
        .catch(() => {});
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
        if (Array.isArray(data.categories)) {
          setAppCategories(data.categories);
        }
        if (Array.isArray(data.apps)) {
          setCatalogApps(data.apps);
        }
        if (Array.isArray(data.favoriteAppSlugs)) {
          setFavoriteSlugs(data.favoriteAppSlugs);
          try {
            localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(data.favoriteAppSlugs));
          } catch {
            // Ignore quota
          }
        }
      }
    } catch {
      // Non-fatal — hub renders cleanly with default guides & featured apps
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

  // Lazily load Life Portrait teaser only when user switches away from summary.primaryProfile on Vedic mode
  useEffect(() => {
    if (isPreviewMode || astrologyMode !== 'vedic') {
      setSwitchedLifePortraitTeaser(null);
      return;
    }
    const targetId = activeCtxProfile?.id || '';
    if (!targetId || summaryLoading) return;
    if (summary?.primaryProfile?.id && targetId === summary.primaryProfile.id) {
      setSwitchedLifePortraitTeaser(null);
      return;
    }
    if (activeCtxProfile?.is_activated === false) {
      setSwitchedLifePortraitTeaser(null);
      return;
    }
    if (lifePortraitTeaserCacheRef.current.has(targetId)) {
      setSwitchedLifePortraitTeaser(lifePortraitTeaserCacheRef.current.get(targetId) ?? null);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token || cancelled) return;
        const res = await fetch(`/api/life-portrait/profiles/${encodeURIComponent(targetId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) return;
        const payload = (await res.json().catch(() => null)) as LifePortraitProfileResponse | null;
        if (!payload || cancelled) return;

        let teaser: LifePortraitHomeTeaser | null = null;
        if (
          payload.isActivated &&
          !payload.unsupportedMethodology &&
          payload.blueprint &&
          payload.blueprint.signatureDiscoveries.length > 0
        ) {
          teaser = {
            profileId: payload.profileId,
            profileLabel: payload.profileLabel,
            ascendantSummary: payload.blueprint.chartSummary.chartSummaryNote,
            archetypeLabel: payload.blueprint.chartSummary.archetypeLabel,
            discoveries: payload.blueprint.signatureDiscoveries.slice(0, 3).map((d) => ({
              id: d.id,
              title: d.title,
              subtitle: d.subtitle,
              categoryLabel: d.categoryLabel,
              domainKey: d.domainKey,
              domainTitle: d.domainTitle,
              astrologicalSignature: d.astrologicalSignature,
              hook: d.hook,
              planetAnchor: d.planetAnchor,
              illustrationKey: d.illustrationKey,
            })),
          };
        }
        lifePortraitTeaserCacheRef.current.set(targetId, teaser);
        if (!cancelled) {
          setSwitchedLifePortraitTeaser(teaser);
        }
      } catch {
        // Non-fatal — home remains clean without teaser
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    activeCtxProfile?.id,
    activeCtxProfile?.is_activated,
    astrologyMode,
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

  const resolvedLifePortraitTeaser = useMemo<LifePortraitHomeTeaser | null>(() => {
    if (astrologyMode !== 'vedic') return null;
    if (isPreviewMode) {
      return PREVIEW_HOME_SUMMARY.primaryLifePortraitTeaser ?? null;
    }
    const targetId = effectivePrimaryProfile?.id;
    if (
      summary?.primaryLifePortraitTeaser &&
      (!targetId || targetId === summary.primaryLifePortraitTeaser.profileId)
    ) {
      return summary.primaryLifePortraitTeaser;
    }
    if (
      switchedLifePortraitTeaser &&
      targetId &&
      switchedLifePortraitTeaser.profileId === targetId
    ) {
      return switchedLifePortraitTeaser;
    }
    return null;
  }, [
    astrologyMode,
    effectivePrimaryProfile?.id,
    isPreviewMode,
    summary?.primaryLifePortraitTeaser,
    switchedLifePortraitTeaser,
  ]);

  const activeChatHref = effectivePrimaryProfile?.id
    ? `/app/chat?profileId=${encodeURIComponent(effectivePrimaryProfile.id)}`
    : '/app/chat';

  useEffect(() => {
    if (activeAppCategory === 'favorites' && favoriteSlugs.length === 0) {
      setActiveAppCategory('all');
    }
  }, [activeAppCategory, favoriteSlugs.length]);

  const homeAppCategoryTabs = useMemo(() => {
    const tabs: Array<{ id: 'all' | 'popular' | MiniAppCategory | 'favorites'; label: string }> = [
      { id: 'all', label: 'All' },
      { id: 'popular', label: 'Most Popular' },
    ];
    if (favoriteSlugs.length > 0) {
      tabs.push({ id: 'favorites', label: `Favourites (${favoriteSlugs.length})` });
    }
    for (const cat of appCategories) {
      if (!cat.isActive) continue;
      tabs.push({ id: cat.slug, label: cat.label });
    }
    return tabs;
  }, [appCategories, favoriteSlugs.length]);

  const handleToggleFavorite = async (e: React.MouseEvent, appSlug: string) => {
    e.preventDefault();
    e.stopPropagation();
    const currentlyFav = favoriteSlugs.includes(appSlug);
    const nextFavs = currentlyFav
      ? favoriteSlugs.filter((s) => s !== appSlug)
      : [...favoriteSlugs, appSlug];

    setFavoriteSlugs(nextFavs);
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(nextFavs));
    } catch {
      // Ignore storage
    }

    if (isPreviewMode) return;
    const token = await getAccessToken();
    if (!token) return;
    await fetch('/api/apps/favorites/toggle', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ appSlug, desired: !currentlyFav }),
    }).catch(() => {});
  };

  const tierProfileLimit =
    appUser?.tier === 'guru' ? 200 : appUser?.tier === 'pro' ? 100 : 10;

  const tierLabel =
    appUser?.tier === 'guru'
      ? 'Guru Plan'
      : appUser?.tier === 'pro'
      ? 'Professional Plan'
      : 'Personal Plan';

  const displayedApps = useMemo(() => {
    if (activeAppCategory === 'all') {
      return catalogApps;
    }
    if (activeAppCategory === 'popular') {
      return catalogApps.filter((a) => a.popular).slice(0, 8);
    }
    if (activeAppCategory === 'favorites') {
      return catalogApps.filter((a) => favoriteSlugs.includes(a.slug));
    }
    return catalogApps.filter((a) => a.category === activeAppCategory);
  }, [catalogApps, activeAppCategory, favoriteSlugs]);

  const guidesToShow = useMemo(() => {
    const base =
      summary && summary.recentGuides.length > 0
        ? summary.recentGuides
        : PREVIEW_HOME_SUMMARY.recentGuides;

    if (astrologyMode === 'western') {
      const westernPriority = [
        'expert-western_astrologer',
        'expert-hellenistic_astrologer',
        'expert-vedic_astrologer',
        'expert-parashari',
        'expert-kp_precision',
        'expert-jaimini',
      ];
      return [...base].sort((a, b) => {
        const idxA = westernPriority.indexOf(a.id);
        const idxB = westernPriority.indexOf(b.id);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return 0;
      });
    }
    return base;
  }, [summary, astrologyMode]);

  const lowCreditsThreshold =
    appUser?.tier === 'guru' ? 8000 : appUser?.tier === 'pro' ? 2500 : 500;
  const lowCreditsAlert =
    typeof appUser?.credits_balance === 'number' &&
    appUser.credits_balance < lowCreditsThreshold;

  return (
    <div className="space-y-6 sm:space-y-10 pb-6 sm:pb-8">
      {/* Editorial Greeting Header */}
      <section className="border-b border-[#3D3830]/10 pb-4 sm:pb-7 space-y-2.5 sm:space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <p className="text-xs text-[#8B8275]">
            {tierLabel} · {appUser?.currency_pref || 'INR'} · {getUserProfileDisplayLabel(appUser)}
          </p>
          <AstrologyModeToggle value={astrologyMode} onChange={setAstrologyMode} />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
          <h1 className="font-cc-display text-[32px] sm:text-4xl md:text-5xl font-semibold text-[#3D3830] tracking-[-0.025em]">
            Welcome back
          </h1>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/app/profiles?new=1"
              className="min-h-[44px] inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-[#3D3830]/20 bg-[#FDFBF7] px-4 py-2.5 sm:px-5 sm:py-3 text-[13px] sm:text-sm font-medium text-[#3D3830] transition-colors hover:bg-[#F1ECE3] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 text-[#8B7355]" />
              <span>New Chart</span>
            </Link>
            <Link
              to={activeChatHref}
              className="min-h-[44px] inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#4A453D] px-4 py-2.5 sm:px-6 sm:py-3 text-[13px] sm:text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#38342E] whitespace-nowrap shrink-0"
            >
              <span>Open Chat</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 0: PRIMARY QUICK-ACTION CARD BUTTONS (Chat, BirthCharts, Apps, Reports) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <Link
          to={activeChatHref}
          className="group rounded-2xl sm:rounded-3xl bg-[#DDD4C5] hover:bg-[#D5CBB9] active:scale-[0.985] p-3.5 sm:p-6 border border-[#3D3830]/20 hover:border-[#3D3830]/35 text-[#3D3830] hover:-translate-y-1 hover:shadow-[0_20px_44px_-22px_rgba(61,56,48,0.18)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col justify-between gap-2.5 sm:gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl sm:rounded-2xl bg-[#FAF7F2]/65 border border-[#3D3830]/15 flex items-center justify-center text-[#5C5449] group-hover:text-[#3D3830] transition-colors">
              <MessageSquare className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-[#FAF7F2]/65 group-hover:bg-[#FAF7F2] border border-[#3D3830]/10 flex items-center justify-center transition-colors">
              <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#3D3830] group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="font-cc-display text-[17px] sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em] truncate">Chat</h2>
          </div>
        </Link>

        <Link
          to="/app/profiles"
          className="group rounded-2xl sm:rounded-3xl bg-[#DDD4C5] hover:bg-[#D5CBB9] active:scale-[0.985] p-3.5 sm:p-6 border border-[#3D3830]/20 hover:border-[#3D3830]/35 text-[#3D3830] hover:-translate-y-1 hover:shadow-[0_20px_44px_-22px_rgba(61,56,48,0.18)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col justify-between gap-2.5 sm:gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl sm:rounded-2xl bg-[#FAF7F2]/65 border border-[#3D3830]/15 flex items-center justify-center text-[#5C5449] group-hover:text-[#3D3830] transition-colors">
              <UserPlus className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-[#FAF7F2]/65 group-hover:bg-[#FAF7F2] border border-[#3D3830]/10 flex items-center justify-center transition-colors">
              <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#3D3830] group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="font-cc-display text-[17px] sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em] truncate">BirthCharts</h2>
          </div>
        </Link>

        <Link
          to="/app/apps"
          className="group rounded-2xl sm:rounded-3xl bg-[#DDD4C5] hover:bg-[#D5CBB9] active:scale-[0.985] p-3.5 sm:p-6 border border-[#3D3830]/20 hover:border-[#3D3830]/35 text-[#3D3830] hover:-translate-y-1 hover:shadow-[0_20px_44px_-22px_rgba(61,56,48,0.18)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col justify-between gap-2.5 sm:gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl sm:rounded-2xl bg-[#FAF7F2]/65 border border-[#3D3830]/15 flex items-center justify-center text-[#5C5449] group-hover:text-[#3D3830] transition-colors">
              <LayoutGrid className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-[#FAF7F2]/65 group-hover:bg-[#FAF7F2] border border-[#3D3830]/10 flex items-center justify-center transition-colors">
              <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#3D3830] group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="font-cc-display text-[17px] sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em] truncate">Apps</h2>
          </div>
        </Link>

        <Link
          to="/app/reports"
          className="group rounded-2xl sm:rounded-3xl bg-[#DDD4C5] hover:bg-[#D5CBB9] active:scale-[0.985] p-3.5 sm:p-6 border border-[#3D3830]/20 hover:border-[#3D3830]/35 text-[#3D3830] hover:-translate-y-1 hover:shadow-[0_20px_44px_-22px_rgba(61,56,48,0.18)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col justify-between gap-2.5 sm:gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl sm:rounded-2xl bg-[#FAF7F2]/65 border border-[#3D3830]/15 flex items-center justify-center text-[#5C5449] group-hover:text-[#3D3830] transition-colors">
              <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <span className="h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-[#FAF7F2]/65 group-hover:bg-[#FAF7F2] border border-[#3D3830]/10 flex items-center justify-center transition-colors">
              <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#3D3830] group-hover:translate-x-0.5 transition-transform" />
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="font-cc-display text-[17px] sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em] truncate">Reports</h2>
          </div>
        </Link>
      </section>

      {/* SECTION 0B: COMPACT LIVE VIMSHOTTARI DASHA CHAPTER (Snapshot-independent) */}
      {(() => {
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
        );
      })()}

      {/* SECTION 0C: LIFE PORTRAIT SIGNATURE DISCOVERIES TEASER (Vedic Sidereal Only · Zero AI Cost) */}
      {resolvedLifePortraitTeaser && resolvedLifePortraitTeaser.discoveries.length > 0 && (
        <section
          aria-labelledby="home-life-portrait-teaser"
          className="rounded-2xl sm:rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] overflow-hidden"
        >
          <div className="bg-gradient-to-br from-[#25221E] to-[#2F2B26] px-4 py-4 sm:px-6 sm:py-5 text-[#F4EFE6] border-b border-[#B8965A]/25">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#D8BE90]">
                  Life Portrait · {resolvedLifePortraitTeaser.profileLabel}
                  {resolvedLifePortraitTeaser.archetypeLabel
                    ? ` · ${resolvedLifePortraitTeaser.archetypeLabel}`
                    : ''}
                </p>
                <h2
                  id="home-life-portrait-teaser"
                  className="font-cc-display text-lg sm:text-2xl font-medium text-[#FAF7F2] tracking-[-0.015em]"
                >
                  Signature Discoveries in This Chart
                </h2>
                {resolvedLifePortraitTeaser.ascendantSummary && (
                  <p className="text-xs text-[#D5C9B6] line-clamp-1">
                    {resolvedLifePortraitTeaser.ascendantSummary}
                  </p>
                )}
              </div>

              <Link
                to={
                  isPreviewMode
                    ? '/app/life-portrait'
                    : `/app/life-portrait?profileId=${encodeURIComponent(resolvedLifePortraitTeaser.profileId)}`
                }
                className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full bg-[#FAF7F2] px-4 py-2 text-xs font-semibold text-[#3D3830] hover:bg-[#EFE8DB] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#8B6A37]" />
                <span>Open Life Portrait</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="p-3.5 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
            {resolvedLifePortraitTeaser.discoveries.slice(0, 3).map((item, idx) => {
              const domainHref = isPreviewMode
                ? `/app/life-portrait?domain=${encodeURIComponent(item.domainKey)}`
                : `/app/life-portrait?profileId=${encodeURIComponent(
                    resolvedLifePortraitTeaser.profileId
                  )}&domain=${encodeURIComponent(item.domainKey)}`;
              return (
                <Link
                  key={item.id}
                  to={domainHref}
                  className="group rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2]/80 hover:bg-[#F1ECE3]/80 hover:border-[#B8965A]/45 p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 transition-colors min-w-0"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 text-[11px] text-[#8B8275] min-w-0">
                      <span className="font-mono tabular-nums text-[#8B6A37] font-semibold shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.categoryLabel}</span>
                    </div>
                    <h3 className="font-cc-display text-base sm:text-[17px] font-semibold text-[#3D3830] leading-snug line-clamp-2 group-hover:text-[#25221E]">
                      {item.title}
                    </h3>
                    <p className="text-[11px] font-medium text-[#8B6A37] truncate">
                      {item.astrologicalSignature}
                    </p>
                    <p className="text-xs text-[#5C5449] leading-relaxed line-clamp-2">
                      {item.hook}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#3D3830]/8 flex items-center justify-between gap-2 text-[11px] font-medium text-[#5C5449] group-hover:text-[#3D3830]">
                    <span className="truncate">{item.domainTitle}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#8B6A37] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 1: CONTINUE CONVERSATIONS (Distinct Chat-Bubble Cards) */}
      <section className="space-y-3 sm:space-y-4">
        <div className="flex items-end justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <p className="text-xs text-[#8B8275]">Recent Threads</p>
            <h2 className="font-cc-display text-xl sm:text-2xl md:text-3xl font-semibold text-[#3D3830] tracking-[-0.02em]">
              Continue Conversations
            </h2>
          </div>
          <Link
            to={activeChatHref}
            className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open Chat</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {summaryLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-16 sm:h-36 rounded-2xl sm:rounded-3xl rounded-tl-md bg-[#EAE3D7]/70 border border-[#3D3830]/12 animate-pulse"
              />
            ))}
          </div>
        ) : summary && summary.recentConversations.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {summary.recentConversations.map((conv) => {
              const isCompanion = conv.pillar === 'companion';
              return (
                <Link
                  key={conv.id}
                  to={`/app/chat/${conv.id}`}
                  className="group relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:flex-col sm:items-stretch sm:justify-between sm:gap-4 rounded-2xl sm:rounded-3xl rounded-tl-md bg-[#FDFBF7] border border-[#3D3830]/15 p-3.5 sm:p-5 shadow-[0_8px_20px_-14px_rgba(61,56,48,0.22)] transition-all hover:bg-[#F1ECE3]/75 hover:border-[#4A453D]/35"
                >
                  <div className="contents sm:flex sm:items-center sm:justify-between sm:gap-2.5">
                    <span className="order-1 sm:order-none shrink-0">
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
                    <span className="order-3 sm:order-none font-mono tabular-nums text-[11px] text-[#8B8275] shrink-0">
                      {formatRelativeDate(conv.updated_at)}
                    </span>
                  </div>

                  <h3 className="order-2 sm:order-none min-w-0 font-cc-display text-base sm:text-lg font-medium text-[#3D3830] leading-snug line-clamp-2">
                    {isCompanion && conv.companion_name ? conv.companion_name : conv.title}
                  </h3>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl sm:rounded-3xl rounded-tl-md bg-[#FDFBF7] border border-[#3D3830]/15 p-4 sm:p-6 md:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-start gap-3 sm:gap-3.5">
              <span className="h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-[#4A453D] text-[#FAF7F2] flex items-center justify-center shrink-0 mt-0.5">
                <MessageCircle className="h-4 w-4 text-[#E6D3B3]" />
              </span>
              <div>
                <h3 className="font-cc-display text-lg sm:text-xl font-medium text-[#3D3830]">
                  Start your first consultation or companion chat
                </h3>
                <p className="mt-1 text-xs text-[#5C5449] max-w-xl leading-relaxed">
                  Ask your {astrologyMode === 'western' ? 'Western' : 'Vedic'} Astrologer about an active timing cycle, pull a Tarot spread, or talk through what is on your mind with a matched Companion.
                </p>
              </div>
            </div>
            <Link
              to={activeChatHref}
              className="min-h-[44px] sm:min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Start Chatting</span>
            </Link>
          </div>
        )}
      </section>

      {/* SECTION 2: GUIDES & COMPANIONS */}
      <section className="space-y-3 sm:space-y-4">
        <div className="flex items-end justify-between gap-2 sm:gap-4">
          <h2 className="font-cc-display text-xl sm:text-2xl md:text-3xl font-semibold text-[#3D3830] tracking-[-0.02em] min-w-0">
            Your Guides & Companions
          </h2>
          <Link
            to="/app/chat?pillar=companion"
            className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors whitespace-nowrap shrink-0"
          >
            <HeartHandshake className="h-3.5 w-3.5 text-[#8B7355]" />
            <span>Match a Companion</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
          {guidesToShow.map((guide) => {
            const href =
              guide.kind === 'companion'
                ? guide.conversationId
                  ? `/app/chat/${guide.conversationId}`
                  : guide.companionSlug
                  ? `/app/chat?pillar=companion&companion=${encodeURIComponent(guide.companionSlug)}`
                  : '/app/chat?pillar=companion'
                : `/app/chat?pillar=council&expert=${encodeURIComponent(
                    guide.expertSlug || 'vedic_astrologer'
                  )}`;
            const cleanTitle = guide.title.replace(/^Companion\s*·\s*/i, '');
            return (
              <Link
                key={guide.id}
                to={href}
                className="group rounded-2xl sm:rounded-3xl bg-[#F1ECE3] hover:bg-[#EAE3D7] active:scale-[0.985] p-3.5 sm:p-6 border border-[#3D3830]/15 hover:border-[#3D3830]/30 text-[#3D3830] hover:-translate-y-1 hover:shadow-[0_20px_44px_-22px_rgba(61,56,48,0.18)] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col justify-between gap-2.5 sm:gap-4 min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  {guide.kind === 'companion' ? (
                    <CompanionAvatar
                      name={cleanTitle || 'Companion'}
                      avatarUrl={guide.avatarUrl}
                      palette={guide.monogramPalette || undefined}
                      size="sm"
                      shape="circle"
                      className="!w-8 !h-8 sm:!w-10 sm:!h-10"
                    />
                  ) : (
                    <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl sm:rounded-2xl bg-[#FAF7F2]/80 border border-[#3D3830]/15 flex items-center justify-center text-[#8B7355] group-hover:text-[#3D3830] transition-colors shrink-0">
                      {guide.expertSlug === 'tarot_reader' ? (
                        <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
                      ) : guide.expertSlug === 'numerologist' ? (
                        <Hash className="h-4 w-4 sm:h-5 sm:w-5" />
                      ) : (
                        <Compass className="h-4 w-4 sm:h-5 sm:w-5" />
                      )}
                    </div>
                  )}
                  <span className="h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-[#FAF7F2]/75 group-hover:bg-[#FAF7F2] border border-[#3D3830]/10 flex items-center justify-center transition-colors shrink-0">
                    <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#3D3830] group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 className="font-cc-display text-[15px] sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em] leading-snug">
                    {cleanTitle}
                  </h3>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* SECTION 2B: COMPANIONS — Pillar Tabs, Situation Search & Calm Portrait Strip */}
      {(() => {
        const baseCompanions = (() => {
          if (
            !isPreviewMode &&
            summary?.featuredCompanions &&
            summary.featuredCompanions.length > 0
          ) {
            return summary.featuredCompanions;
          }
          const previewFeatured = PREVIEW_HOME_SUMMARY.featuredCompanions || [];
          const bySlug = new Map(
            PREVIEW_PUBLIC_COMPANIONS.map((c) => [c.slug.toLowerCase(), c])
          );
          const merged: NonNullable<HomeSummaryResponse['featuredCompanions']> = [];
          const seen = new Set<string>();
          for (const item of previewFeatured) {
            const full = bySlug.get(item.slug.toLowerCase());
            seen.add(item.slug.toLowerCase());
            merged.push({
              ...full,
              ...item,
              sex: item.sex || full?.sex,
              card_subtitle: item.card_subtitle || full?.card_subtitle,
              how_conversations_feel: item.how_conversations_feel || full?.how_conversations_feel,
              companion_group: item.companion_group || full?.companion_group,
              situation_tags: item.situation_tags || full?.situation_tags,
              specialization_slugs: item.specialization_slugs || full?.specialization_slugs,
              secondary_expertise: item.secondary_expertise || full?.secondary_expertise,
              skill_level: item.skill_level || full?.skill_level,
              category_tag: item.category_tag || full?.category_tag,
              short_bio: item.short_bio || full?.short_bio,
            });
          }
          for (const full of PREVIEW_PUBLIC_COMPANIONS) {
            if (!seen.has(full.slug.toLowerCase())) {
              seen.add(full.slug.toLowerCase());
              merged.push(full);
            }
          }
          return merged;
        })().filter(isConsultantCatalogEntryAllowed);

        if (baseCompanions.length === 0) return null;

        const filteredCompanions = baseCompanions.filter((comp) =>
          matchesCompanionDiscoveryFilter(comp, {
            groupTab: activeCompanionGroup,
            situationChipId: activeCompanionChip,
            specializationSlug: activeCompanionSpecialization,
            searchQuery: companionSearchQuery,
          })
        );

        const isDefaultView =
          !activeCompanionSpecialization &&
          !activeCompanionChip &&
          !companionSearchQuery.trim();

        const displayedCompanions =
          isDefaultView && !showAllDashboardCompanions
            ? filteredCompanions.slice(0, 6)
            : filteredCompanions;

        return (
          <section className="space-y-3 sm:space-y-4">
            <div className="flex items-end justify-between gap-3 sm:gap-4">
              <h2 className="font-cc-display text-xl sm:text-2xl md:text-3xl font-semibold text-[#3D3830] tracking-[-0.02em]">
                {COMPANION_LABEL_PLURAL}
              </h2>
              <Link
                to="/app/companions"
                className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Browse all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <CompanionDiscoveryControls
              cards={baseCompanions}
              activeGroup={activeCompanionGroup}
              onChangeGroup={(group) => {
                setActiveCompanionGroup(group);
                setShowAllDashboardCompanions(false);
              }}
              activeSituationChip={activeCompanionChip}
              onChangeSituationChip={(chipId) => {
                setActiveCompanionChip(chipId);
                setShowAllDashboardCompanions(false);
              }}
              specializations={
                summary?.companionSpecializations && summary.companionSpecializations.length > 0
                  ? summary.companionSpecializations
                  : DEFAULT_COMPANION_SPECIALIZATIONS
              }
              activeSpecialization={activeCompanionSpecialization}
              onChangeSpecialization={(slug) => {
                setActiveCompanionSpecialization(slug);
                setShowAllDashboardCompanions(false);
              }}
              searchQuery={companionSearchQuery}
              onChangeSearchQuery={setCompanionSearchQuery}
              tabSurface="white"
              showCounts
              singleRowFiltersOnMobile
            />

            {displayedCompanions.length === 0 ? (
              <div className="rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-4 sm:p-6 text-center space-y-2.5">
                <p className="font-cc-display text-lg text-[#3D3830]">
                  No {COMPANION_LABEL_PLURAL.toLowerCase()} match this filter or search
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCompanionSpecialization(null);
                    setActiveCompanionChip(null);
                    setCompanionSearchQuery('');
                  }}
                  className="min-h-[44px] sm:min-h-[36px] inline-flex items-center justify-center rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-4 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="space-y-3 sm:space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
                  {displayedCompanions.map((comp) => {
                    const targetHref = comp.last_conversation_id
                      ? `/app/chat/${comp.last_conversation_id}`
                      : `/app/chat?pillar=companion&companion=${encodeURIComponent(comp.slug)}`;
                    return (
                      <Link
                        key={comp.slug}
                        to={targetHref}
                        className="group flex items-start justify-between gap-2.5 sm:gap-3.5 rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/14 p-3.5 sm:p-5 transition-all hover:bg-[#F1ECE3]/80 hover:border-[#3D3830]/28"
                      >
                        <div className="flex items-start gap-3 sm:gap-3.5 min-w-0">
                          <CompanionAvatar
                            name={comp.name}
                            avatarUrl={comp.avatar_url}
                            palette={comp.monogram_palette}
                            size="md"
                            shape="circle"
                          />
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-baseline gap-1.5 min-w-0">
                              <h3 className="font-cc-display text-lg font-medium text-[#3D3830] truncate">
                                {comp.name}
                              </h3>
                              <span className="font-mono tabular-nums text-[11px] text-[#8B8275] shrink-0">
                                {comp.age}
                              </span>
                            </div>
                            <p className="text-[11px] font-medium text-[#8B7355] truncate">
                              {comp.card_subtitle || comp.primary_expertise}
                              {comp.last_conversation_id ? ' · Active' : ''}
                            </p>
                            <p className="text-xs text-[#5C5449] leading-snug line-clamp-2 pt-0.5">
                              {comp.short_bio || comp.tagline}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="mt-1 h-4 w-4 text-[#8B8275] group-hover:text-[#3D3830] group-hover:translate-x-0.5 transition-all shrink-0" />
                      </Link>
                    );
                  })}
                </div>

                {isDefaultView && filteredCompanions.length > 6 && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => setShowAllDashboardCompanions((prev) => !prev)}
                      className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-2 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-4 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                    >
                      <span>
                        {showAllDashboardCompanions
                          ? 'Show fewer'
                          : `Show all ${filteredCompanions.length} ${COMPANION_LABEL_PLURAL.toLowerCase()}`}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })()}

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
                  {summary.livingContextSummary?.memoryPaused ? ' · Paused' : ''}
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

      {/* SECTION 3: PERSONAL TIMING OVERVIEW CARD */}
      <TimingRadarDashboard />

      {/* SECTION 4: APPS BY CATEGORY + GO TO APPS (Moved below Overview Card) */}
      <section className="space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4">
          <div>
            <p className="text-xs text-[#8B8275]">Daily & Chart Tools</p>
            <h2 className="font-cc-display text-xl sm:text-2xl md:text-3xl font-semibold text-[#3D3830] tracking-[-0.02em]">
              Apps
            </h2>
          </div>
          <Link
            to="/app/apps"
            className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-2 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <span>Go to All Apps ({catalogApps.length})</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#8B7355]" />
          </Link>
        </div>

        {/* Dynamic Category Tabs */}
        <div
          role="tablist"
          aria-label="Filter home apps by category"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar p-1 rounded-2xl bg-[#F1ECE3] border border-[#3D3830]/8 w-full sm:w-fit max-w-full"
        >
          {homeAppCategoryTabs.map((cat) => {
            const isActive = activeAppCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveAppCategory(cat.id)}
                className={`min-h-[40px] sm:min-h-0 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#4A453D] text-[#FAF7F2] shadow-xs'
                    : 'text-[#5C5449] hover:text-[#3D3830] hover:bg-[#FAF7F2]/60'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {displayedApps.length === 0 ? (
          <div className="rounded-2xl sm:rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-6 sm:p-8 text-center space-y-2">
            <p className="font-cc-display text-xl text-[#3D3830]">No favourite apps saved yet</p>
            <p className="text-xs text-[#5C5449]">
              Tap the heart icon on any app to keep quick access right here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5">
            {displayedApps.map((app) => {
              const isFav = favoriteSlugs.includes(app.slug);
              return (
                <div
                  key={app.slug}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/app/apps/${app.slug}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/app/apps/${app.slug}`);
                    }
                  }}
                  className="group rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3.5 sm:p-7 flex flex-col items-start gap-2.5 sm:gap-4 transition-all duration-200 hover:border-[#3D3830]/28 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] min-w-0"
                >
                  <div className="flex items-start justify-between gap-2 sm:gap-3 w-full">
                    <span className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl bg-[#EAE3D7]/80 border border-[#3D3830]/10 flex items-center justify-center text-[#8B7355] shrink-0 transition-colors group-hover:bg-[#EAE3D7]">
                      {renderMiniAppIcon(app.iconKey, 'h-4 w-4 sm:h-5 sm:w-5')}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => void handleToggleFavorite(e, app.slug)}
                      aria-label={isFav ? `Remove ${app.title} from favourites` : `Add ${app.title} to favourites`}
                      className={`min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 rounded-full transition-colors cursor-pointer ${
                        isFav
                          ? 'text-[#B8965A] bg-[#B8965A]/12'
                          : 'text-[#8B8275] hover:text-[#3D3830] hover:bg-[#EAE3D7]/60'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                  <div className="space-y-0.5 sm:space-y-1 min-w-0 w-full">
                    <span className="block font-sans text-sm sm:text-[17px] font-medium tracking-[-0.015em] text-[#3D3830] leading-snug">
                      {app.title}
                    </span>
                    <span className="block text-[11px] sm:text-[13px] text-[#6B6256] leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
                      {app.tagline}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 5: CREDITS SNAPSHOT */}
      <section className="rounded-2xl sm:rounded-3xl bg-[#F1ECE3] p-4 sm:p-7 md:p-8 border border-[#3D3830]/10 text-[#3D3830]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-8">
          <div>
            <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em]">
              Credits snapshot
            </h2>
            {lowCreditsAlert && (
              <p className="mt-1.5 sm:mt-2 text-xs font-medium text-[#7A3E36]">
                Your credit balance is below 10% remaining —{' '}
                <Link to="/app/billing" className="underline underline-offset-4">
                  review top-up options
                </Link>
                .
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-6 md:gap-10">
            <div>
              <p className="text-[11px] sm:text-xs text-[#8B8275] mb-0.5 sm:mb-1">Credits</p>
              <p className="font-mono tabular-nums text-lg sm:text-2xl md:text-3xl font-medium text-[#3D3830]">
                {(appUser?.credits_balance ?? 0).toLocaleString()}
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
