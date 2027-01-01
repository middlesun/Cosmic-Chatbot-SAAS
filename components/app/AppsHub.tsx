import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Compass, Heart, Search, UserPlus, X } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import { useWorkspaceDirectory } from './WorkspaceDirectoryContext';
import AstrologyModeToggle from './AstrologyModeToggle';
import CustomSelect from './CustomSelect';
import {
  DEFAULT_MINI_APP_CATEGORY_RECORDS,
  type MiniAppDefinition,
} from './miniAppsTypes';
import {
  CORE_APP_EXPERIENCES,
  searchExperienceDirectory,
  type ExperienceEntry,
} from '../../lib/experienceDirectory';
import {
  getSupabaseAppIconUrl,
  getSupabaseImageUrl,
  resolveMigratedAssetUrl,
} from '../../lib/supabaseAssets';
import { normalizeStorageScope } from '../../lib/scopedStorage';

function buildWarmSquirclePhoto(photoId: string): string {
  return `https://images.pexels.com/photos/${photoId}/pexels-photo-${photoId}.jpeg?auto=compress&cs=tinysrgb&w=400&h=400&fit=crop`;
}

// Final curated square WebP artwork (1024×1024) hosted on Supabase Storage
const APP_SQUIRCLE_PHOTO_BY_SLUG: Readonly<Record<string, string>> = {
  // Flagship / Core artwork (if pinned in Favourites)
  'instant-clarity': getSupabaseImageUrl('dash_v7_reports_1797505822668.jpg'),
  'life-portrait': getSupabaseImageUrl('dash_v7_portrait_1797505027053.jpg'),
  'discover-yourself': getSupabaseAppIconUrl('discover-yourself.webp'),
  'chart-breakdown': getSupabaseAppIconUrl('chart-breakdown.webp'),

  // Timing & Trackers
  'your-time': getSupabaseAppIconUrl('your-time.webp'),
  'time-tracker': getSupabaseAppIconUrl('time-tracker.webp'),
  'dasha-tracker': getSupabaseAppIconUrl('dasha-tracker.webp'),
  'transit-tracker': getSupabaseAppIconUrl('transit-tracker.webp'),

  // Timing
  'daily-horoscope': getSupabaseAppIconUrl('daily-horoscope.webp'),
  'weekly-horoscope': getSupabaseAppIconUrl('weekly-horoscope.webp'),
  'monthly-horoscope': getSupabaseAppIconUrl('monthly-forecast.webp'),
  'current-transits': getSupabaseAppIconUrl('current-transits.webp'),
  'dasha-analysis': getSupabaseAppIconUrl('dasha-analysis.webp'),

  // Identity
  'birth-chart-breakdown': getSupabaseAppIconUrl('chart-breakdown.webp'),
  'numerology': getSupabaseAppIconUrl('numerology.webp'),
  'planet-strength-tester': getSupabaseAppIconUrl('planet-strength.webp'),
  'soul-compass': getSupabaseAppIconUrl('soul-compass.webp'),
  'cosmic-archetype': getSupabaseAppIconUrl('cosmic-archetype.webp'),

  // Love
  'love-forecast': getSupabaseAppIconUrl('love-forecast.webp'),
  'love-compatibility': getSupabaseAppIconUrl('compatibility.webp'),
  'birth-chart-matching': getSupabaseAppIconUrl('chart-matching.webp'),
  'breakup-clarity': getSupabaseAppIconUrl('breakup-closure.webp'),
  'relationship-patterns': getSupabaseAppIconUrl('pattern-decoder.webp'),

  // Money & Career
  'wealth-blueprint': getSupabaseAppIconUrl('wealth-blueprint.webp'),
  'career-navigator': getSupabaseAppIconUrl('career-navigator.webp'),
  'salary-negotiator': getSupabaseAppIconUrl('salary-strategist.webp'),
  'jupiter-opportunities': getSupabaseAppIconUrl('jupiter-windows.webp'),

  // Mind & Wellness
  'dream-interpreter': getSupabaseAppIconUrl('dream-interpreter.webp'),
  'affirmations-generator': getSupabaseAppIconUrl('affirmations.webp'),
};

export function getBuiltInAppIconUrl(slug: string): string | null {
  return APP_SQUIRCLE_PHOTO_BY_SLUG[slug] || null;
}

const FALLBACK_WARM_PHOTO_IDS = [
  '15352928',
  '906160',
  '8828457',
  '136351',
  '39555932',
  '285938',
  '8086363',
  '9063397',
  '36714221',
  '8936769',
] as const;

export function resolveAppPhotoUrl(slug: string, customIconUrl?: string | null): string {
  if (customIconUrl && customIconUrl.trim()) {
    return resolveMigratedAssetUrl(customIconUrl.trim()) || customIconUrl.trim();
  }
  const mapped = APP_SQUIRCLE_PHOTO_BY_SLUG[slug];
  if (mapped) return mapped;
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return buildWarmSquirclePhoto(FALLBACK_WARM_PHOTO_IDS[hash % FALLBACK_WARM_PHOTO_IDS.length]);
}

const TIMING_SLUGS = ['your-time', 'time-tracker', 'dasha-tracker', 'transit-tracker'] as const;
const LEARN_SLUGS = ['discover-yourself', 'chart-breakdown'] as const;

interface WarmPhotoAppCardProps {
  title: string;
  subtitle: string;
  photoUrl: string;
  isFavorite: boolean;
  onToggleFavorite: (e: React.MouseEvent) => void;
  onOpen: () => void;
  delayMs?: number;
  statusNode?: React.ReactNode;
  slug?: string;
  isResumed?: boolean;
}

/**
 * Reusable Celestial Crystal watch-glass icon wrapper.
 * Keeps all optical finish, rim highlights, moving sheen, and press physics
 * completely independent of the underlying full-bleed square artwork.
 */
export const CelestialCrystalIcon: React.FC<{
  src: string;
  sizeClassName?: string;
}> = ({
  src,
  sizeClassName = 'h-[68px] w-[68px] sm:h-[74px] sm:w-[74px]',
}) => (
  <div className={`cc-crystal-icon ${sizeClassName} shrink-0`}>
    <div className="cc-crystal-icon-clip">
      <img
        src={src}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="h-full w-full rounded-[inherit] object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045] group-active:scale-[1.01] motion-reduce:transition-none"
      />
    </div>
    <div aria-hidden="true" className="cc-crystal-icon-lens" />
  </div>
);

export const WarmPhotoAppCard: React.FC<WarmPhotoAppCardProps> = ({
  title,
  subtitle,
  photoUrl,
  isFavorite,
  onToggleFavorite,
  onOpen,
  delayMs = 0,
  statusNode,
  slug,
  isResumed = false,
}) => (
  <article
    className={`group relative flex items-center gap-3.5 sm:gap-4 rounded-[23px] border p-3 sm:p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.88),0_2px_6px_-2px_rgba(61,56,48,0.06),0_10px_24px_-16px_rgba(61,56,48,0.18)] transition-[transform,box-shadow,border-color,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#B8965A]/40 hover:bg-[#FEFDFB] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_6px_14px_-6px_rgba(61,56,48,0.10),0_16px_30px_-18px_rgba(61,56,48,0.22)] active:translate-y-0 active:scale-[0.992] active:duration-100 motion-reduce:transition-none animate-cc-card-float min-w-0 h-full ${
      isResumed
        ? 'border-[#B8965A]/60 bg-[#FEFDFB] ring-2 ring-[#B8965A]/55'
        : 'border-[#3D3830]/[0.11] bg-[#FDFBF7]'
    }`}
    style={{ animationDelay: `${Math.min(delayMs, 360)}ms` }}
  >
    <button
      type="button"
      data-app-card-slug={slug}
      onClick={onOpen}
      aria-label={`Open ${title}`}
      className="absolute inset-0 z-10 cursor-pointer rounded-[23px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
    />

    <CelestialCrystalIcon src={photoUrl} />

    <div className="min-w-0 flex-1 pr-1 pointer-events-none">
      <h3 className="font-sans text-[15px] sm:text-[15.5px] font-medium tracking-[-0.015em] text-[#26221C] leading-snug">
        {title}
      </h3>
      <p className="mt-1 text-[12px] sm:text-[12.5px] leading-[1.42] text-[#635A4E] line-clamp-2">
        {subtitle}
      </p>
      {statusNode ? <div className="mt-1">{statusNode}</div> : null}
    </div>

    <div className="flex flex-col items-center justify-between self-stretch py-0.5 shrink-0">
      <button
        type="button"
        onClick={onToggleFavorite}
        aria-pressed={isFavorite}
        aria-label={isFavorite ? `Remove ${title} from favourites` : `Pin ${title} to favourites`}
        className={`relative z-20 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
          isFavorite
            ? 'text-[#B85A47] hover:bg-[#C26D5C]/[0.10]'
            : 'text-[#9A9082] hover:bg-[#C26D5C]/[0.08] hover:text-[#B85A47]'
        }`}
      >
        <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
      </button>

      <ArrowRight
        aria-hidden="true"
        className="pointer-events-none h-3.5 w-3.5 text-[#9E9486]/75 transition-[transform,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:text-[#5E5447] motion-reduce:transition-none"
      />
    </div>
  </article>
);

function findScrollContainer(el: HTMLElement | null): HTMLElement | null {
  let node = el?.parentElement || null;
  while (node) {
    const overflowY = window.getComputedStyle(node).overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight >= node.clientHeight) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

const AppsHub: React.FC = () => {
  const { appUser, session, isPreviewMode, astrologyMode, setAstrologyMode } = useAuth();
  const chatScopeKey = normalizeStorageScope(appUser?.id || session?.user?.id, isPreviewMode);
  const appsScrollKey = `cc_apps_scroll_v1:${chatScopeKey}`;
  const appsLastSlugKey = `cc_apps_last_slug_v1:${chatScopeKey}`;
  const appsLastCategoryKey = `cc_apps_last_category_v1:${chatScopeKey}`;
  const appsRestoreFocusKey = `cc_apps_restore_focus_v1:${chatScopeKey}`;
  const activeProfileCtx = useOptionalActiveProfile();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [resumedSlug, setResumedSlug] = useState<string | null>(null);
  const didSyncRestoreCategoryRef = useRef(false);
  const didRestorePositionRef = useRef(false);

  const {
    entries,
    appEntries,
    miniApps,
    favoriteKeys,
    isFavorite,
    toggleFavorite,
    recordVisit,
    sidebarState,
    setSearchQuery,
    setAppsCategoryFilter,
    setMode,
  } = useWorkspaceDirectory();

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobileViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Sync URL ?category= parameter into shared sidebar filter state
  const urlCategoryParam = searchParams.get('category');
  useEffect(() => {
    if (urlCategoryParam && urlCategoryParam !== sidebarState.appsCategoryFilter) {
      setAppsCategoryFilter(urlCategoryParam);
    }
  }, [urlCategoryParam]);

  const activeCategory = sidebarState.appsCategoryFilter || 'all';
  const searchQuery = sidebarState.appsSearch || '';
  const selectedProfileId = activeProfileCtx?.activeProfileId || '';

  const profileOptions = useMemo(() => {
    const list = activeProfileCtx?.profiles || [];
    return list.map((p) => ({
      value: p.id,
      label: p.is_default
        ? p.short_name
          ? `You (${p.short_name})`
          : 'You'
        : p.short_name?.trim() || p.name,
    }));
  }, [activeProfileCtx?.profiles]);

  const handleSelectCategory = (nextCat: string) => {
    setAppsCategoryFilter(nextCat);
    const next = new URLSearchParams(searchParams);
    if (nextCat === 'all') next.delete('category');
    else next.set('category', nextCat);
    setSearchParams(next, { replace: true });
  };

  const buildDestination = (entry: ExperienceEntry) => {
    if (entry.isMiniApp && selectedProfileId) {
      return `${entry.destination}?profileId=${encodeURIComponent(selectedProfileId)}`;
    }
    return entry.destination;
  };

  const handleOpenEntry = (entry: ExperienceEntry) => {
    try {
      const btn = document.querySelector<HTMLElement>(
        `button[data-app-card-slug="${typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(entry.slug) : entry.slug.replace(/["\\]/g, '\\$&')}"]`
      );
      const scroller = window.innerWidth >= 768 ? findScrollContainer(btn) : null;
      const y = scroller
        ? scroller.scrollTop
        : window.scrollY || document.documentElement.scrollTop || 0;
      window.sessionStorage.setItem(appsScrollKey, String(Math.round(Math.max(0, y))));
      window.sessionStorage.setItem(appsLastSlugKey, entry.slug);
      window.sessionStorage.setItem(appsLastCategoryKey, activeCategory);
      window.sessionStorage.setItem(appsRestoreFocusKey, '1');
    } catch {
      // Ignore storage errors
    }
    recordVisit(entry);
    navigate(buildDestination(entry));
  };

  const miniAppBySlug = useMemo(() => {
    const map = new Map<string, MiniAppDefinition>();
    for (const app of miniApps) map.set(app.slug, app);
    return map;
  }, [miniApps]);

  const favouriteApps = useMemo(
    () => appEntries.filter((e) => favoriteKeys.has(e.id)),
    [appEntries, favoriteKeys]
  );

  const categoryTabs = useMemo(() => {
    const tabs: Array<{ id: string; label: string }> = [
      { id: 'all', label: 'All' },
    ];
    if (favouriteApps.length > 0) {
      tabs.push({ id: 'favorites', label: `Favourites (${favouriteApps.length})` });
    }
    tabs.push({ id: 'timing_trackers', label: 'Trackers' });
    for (const cat of DEFAULT_MINI_APP_CATEGORY_RECORDS) {
      if (!cat.isActive) continue;
      if (tabs.some((t) => t.id === cat.slug)) continue;
      tabs.push({ id: cat.slug, label: cat.label });
    }
    tabs.push({ id: 'learn', label: 'Birth Chart' });
    return tabs;
  }, [favouriteApps.length]);

  const timingEntries = useMemo(
    () =>
      TIMING_SLUGS.map(
        (slug) =>
          appEntries.find((e) => e.slug === slug) ||
          CORE_APP_EXPERIENCES.find((e) => e.slug === slug)
      ).filter((e): e is ExperienceEntry => Boolean(e)),
    [appEntries]
  );

  const learnEntries = useMemo(
    () =>
      LEARN_SLUGS.map(
        (slug) =>
          appEntries.find((e) => e.slug === slug) ||
          CORE_APP_EXPERIENCES.find((e) => e.slug === slug)
      ).filter((e): e is ExperienceEntry => Boolean(e)),
    [appEntries]
  );

  const focusedMiniAppGroups = useMemo(() => {
    const onlyMini = appEntries.filter((e) => e.isMiniApp);
    return DEFAULT_MINI_APP_CATEGORY_RECORDS.filter((c) => c.isActive)
      .map((cat) => ({
        slug: cat.slug,
        label: cat.label,
        entries: onlyMini.filter((e) => e.category === cat.slug),
      }))
      .filter((g) => g.entries.length > 0);
  }, [appEntries]);

  const allAppsEntries = useMemo(() => {
    const ordered: ExperienceEntry[] = [
      ...timingEntries,
      ...focusedMiniAppGroups.flatMap((g) => g.entries),
      ...learnEntries,
    ];
    const seen = new Set<string>();
    return ordered.filter((entry) => {
      if (seen.has(entry.id)) return false;
      seen.add(entry.id);
      return true;
    });
  }, [timingEntries, focusedMiniAppGroups, learnEntries]);

  const searchResult = useMemo(
    () => searchExperienceDirectory(entries, searchQuery, 'apps'),
    [entries, searchQuery]
  );

  const filteredEntries = useMemo(() => {
    if (searchQuery.trim()) {
      const base = searchResult.appMatches;
      if (activeCategory === 'all') return base;
      if (activeCategory === 'favorites') return base.filter((e) => isFavorite(e.id));
      if (activeCategory === 'learn') {
        return base.filter((e) => e.category === 'discover_yourself' || e.category === 'chart_breakdown');
      }
      return base.filter((e) => e.category === activeCategory);
    }

    if (activeCategory === 'all') return allAppsEntries;
    if (activeCategory === 'favorites') return appEntries.filter((e) => isFavorite(e.id));
    if (activeCategory === 'learn') return learnEntries;
    return appEntries.filter((e) => e.category === activeCategory);
  }, [searchQuery, searchResult.appMatches, activeCategory, allAppsEntries, appEntries, isFavorite, learnEntries]);

  const getAppPhoto = (entry: ExperienceEntry) => {
    const def = entry.isMiniApp ? miniAppBySlug.get(entry.slug) : undefined;
    return resolveAppPhotoUrl(entry.slug, def?.iconUrl || null);
  };

  // Restore exact category, scroll position, and focus on the previously opened app card
  useEffect(() => {
    if (didRestorePositionRef.current) return;
    let shouldRestore = false;
    let savedSlug = '';
    let savedCat = '';
    let savedScroll = 0;
    try {
      shouldRestore = window.sessionStorage.getItem(appsRestoreFocusKey) === '1';
      savedSlug = window.sessionStorage.getItem(appsLastSlugKey) || '';
      savedCat = window.sessionStorage.getItem(appsLastCategoryKey) || '';
      savedScroll = Number(window.sessionStorage.getItem(appsScrollKey) || '0') || 0;
    } catch {
      return;
    }
    if (!shouldRestore) return;

    // If a non-default category was saved and React context reset (e.g. hard reload), restore it first
    if (
      !didSyncRestoreCategoryRef.current &&
      savedCat &&
      savedCat !== 'all' &&
      !urlCategoryParam &&
      savedCat !== activeCategory
    ) {
      didSyncRestoreCategoryRef.current = true;
      setAppsCategoryFilter(savedCat);
      const next = new URLSearchParams(searchParams);
      next.set('category', savedCat);
      setSearchParams(next, { replace: true });
      return;
    }

    if (filteredEntries.length === 0) return;

    didRestorePositionRef.current = true;
    try {
      window.sessionStorage.removeItem(appsRestoreFocusKey);
    } catch {
      // Ignore storage errors
    }

    if (savedSlug) {
      setResumedSlug(savedSlug);
    }

    const findCardButton = (): HTMLButtonElement | null => {
      if (!savedSlug) return null;
      const escaped =
        typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
          ? CSS.escape(savedSlug)
          : savedSlug.replace(/["\\]/g, '\\$&');
      return document.querySelector<HTMLButtonElement>(`button[data-app-card-slug="${escaped}"]`);
    };

    let cancelled = false;
    const cancelOnUserInput = () => {
      cancelled = true;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };

    const applyRestore = (focusCard: boolean) => {
      if (cancelled) return;
      const btn = findCardButton();
      const scroller = window.innerWidth >= 768 ? findScrollContainer(btn) : null;
      if (savedScroll > 0) {
        if (window.innerWidth >= 768 && scroller) {
          scroller.scrollTop = savedScroll;
        } else {
          window.scrollTo({ top: savedScroll, left: 0, behavior: 'auto' });
        }
      }
      if (btn) {
        const rect = btn.getBoundingClientRect();
        const topBound = scroller ? scroller.getBoundingClientRect().top : 0;
        const bottomBound = scroller ? scroller.getBoundingClientRect().bottom : window.innerHeight;
        const isOutOfView = rect.bottom < topBound + 16 || rect.top > bottomBound - 16;
        if (isOutOfView) {
          btn.scrollIntoView({ block: 'center', behavior: 'auto' });
        }
        if (focusCard) {
          btn.focus({ preventScroll: true });
        }
      }
    };

    window.addEventListener('wheel', cancelOnUserInput, { passive: true, once: true });
    window.addEventListener('touchstart', cancelOnUserInput, { passive: true, once: true });

    const r1 = window.requestAnimationFrame(() => applyRestore(true));
    const t1 = window.setTimeout(() => applyRestore(false), 150);
    const t2 = window.setTimeout(() => applyRestore(true), 380);
    const tFade = savedSlug
      ? window.setTimeout(() => setResumedSlug((prev) => (prev === savedSlug ? null : prev)), 2200)
      : null;

    return () => {
      cancelled = true;
      window.removeEventListener('wheel', cancelOnUserInput);
      window.removeEventListener('touchstart', cancelOnUserInput);
      window.cancelAnimationFrame(r1);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (tFade !== null) window.clearTimeout(tFade);
    };
  }, [
    appsRestoreFocusKey,
    appsLastSlugKey,
    appsLastCategoryKey,
    appsScrollKey,
    activeCategory,
    urlCategoryParam,
    searchParams,
    setSearchParams,
    setAppsCategoryFilter,
    filteredEntries.length,
  ]);

  return (
    <div className="space-y-6 sm:space-y-9 pb-10 min-w-0">
      {/* Compact Observatory Masthead */}
      <header className="border-b border-[rgba(61,56,48,0.10)] pb-4 sm:pb-5">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-sans text-2xl sm:text-3xl lg:text-[34px] font-bold text-[#2D2923] tracking-[-0.028em] leading-[1.1] shrink-0">
            Apps
          </h1>

          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            <div className="hidden sm:block">
              <AstrologyModeToggle
                value={astrologyMode}
                onChange={(next) => void setAstrologyMode(next)}
                size="sm"
              />
            </div>

            {profileOptions.length > 0 ? (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-xs text-[#6E665B] whitespace-nowrap">
                  Reading for
                </span>
                <div className="w-[156px] sm:w-48">
                  <CustomSelect
                    value={selectedProfileId}
                    onChange={(nextId) => activeProfileCtx?.setActiveProfileId(nextId)}
                    options={profileOptions}
                    ariaLabel="Select birth profile for apps"
                    size="sm"
                    surface="elevated"
                    align="right"
                    minMenuWidth={isMobileViewport ? 176 : 0}
                  />
                </div>
              </div>
            ) : (
              <Link
                to="/app/profiles"
                className="cc-utility-pill min-h-[38px] inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[#3D3830] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#8B7355]" />
                <span>Add Profile</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Synchronized Alias-Aware Search & Category Filter Strip */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap min-w-0"
          role="tablist"
          aria-label="Filter apps by category"
        >
          {categoryTabs.map((tab) => {
            const selected = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handleSelectCategory(tab.id)}
                className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11.5px] sm:text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                  selected ? 'cc-obsidian-btn' : 'cc-utility-pill text-[#3D3830]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-60 lg:w-[264px] shrink-0">
          <Search className="pointer-events-none h-3.5 w-3.5 text-[#6E665B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value, 'apps')}
            placeholder="Search apps, money, love, today…"
            aria-label="Search apps"
            className="w-full min-h-[38px] rounded-xl bg-[#FFFFFF] border border-[rgba(61,56,48,0.14)] shadow-[var(--cc-shadow-xs)] pl-9 pr-9 py-2 text-xs text-[#3D3830] placeholder:text-[#6E665B] focus:outline-none focus:border-[#8B7355] focus:shadow-[var(--cc-focus-ring)] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('', 'apps')}
              aria-label="Clear app search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-full text-[#8B8275] hover:text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Unified Apps Grid (flat under All, filterable by category tabs & search) */}
      <section className="space-y-4">
        {searchQuery.trim() && (
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-sans text-[17px] sm:text-[20px] font-bold text-[#2D2923] tracking-[-0.022em]">
              {`Results for "${searchQuery.trim()}"`}
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#6E665B]">
              {filteredEntries.length}
            </span>
          </div>
        )}

        {filteredEntries.length === 0 ? (
          <div className="rounded-[24px] border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] px-6 py-12 text-center space-y-3">
            <h3 className="font-sans text-lg font-bold text-[#2D2923] tracking-[-0.02em]">
              {activeCategory === 'favorites'
                ? 'No pinned app favourites yet'
                : 'No matching apps found'}
            </h3>
            <p className="text-xs sm:text-sm text-[#5C5449] max-w-md mx-auto leading-relaxed">
              {activeCategory === 'favorites'
                ? 'Tap the heart on any app to pin it here and inside the Chat & Apps sidebar.'
                : 'Try everyday words like "money", "love", "today", or "career".'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {searchResult.crossScopeHint && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('chat');
                    navigate('/app/consultants');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(184,150,90,0.45)] bg-[#F7F1E5] px-4 py-2 text-xs font-bold text-[#5C4A2C] cursor-pointer"
                >
                  <span>{searchResult.crossScopeHint.count} found in Explore Chat</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('', 'apps');
                  handleSelectCategory('all');
                }}
                className="cc-obsidian-btn min-h-[36px] rounded-full px-5 py-2 text-xs font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
              >
                View all apps
              </button>
            </div>
          </div>
        ) : (
          <div
            key={`${activeCategory}:${searchQuery.trim()}`}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5"
          >
            {filteredEntries.map((entry, idx) => (
              <WarmPhotoAppCard
                key={`${activeCategory}:${entry.id}`}
                slug={entry.slug}
                isResumed={resumedSlug === entry.slug}
                title={entry.title}
                subtitle={entry.subtitle}
                photoUrl={getAppPhoto(entry)}
                isFavorite={isFavorite(entry.id)}
                onToggleFavorite={(e) => {
                  e.stopPropagation();
                  toggleFavorite(entry);
                }}
                onOpen={() => handleOpenEntry(entry)}
                delayMs={idx * 36}
              />
            ))}
          </div>
        )}
      </section>

      {/* Subtle Footnote Directing Serious Practitioners to Separate Chart Intelligence Workspace */}
      <footer className="border-t border-[rgba(61,56,48,0.10)] pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#6E665B]">
        <p className="max-w-xl leading-relaxed">
          Looking for technical Vedic diagnostics, divisional tables, and classical strength engines?
          {isPreviewMode && (
            <span className="ml-1.5 text-[#8B7355]">
              (Preview Mode: sample catalogue with zero live AI calls or account charges.)
            </span>
          )}
        </p>
        <Link
          to="/app/intelligence"
          className="min-h-[32px] sm:min-h-0 inline-flex items-center gap-1.5 font-semibold text-[#3D3830] hover:text-[#8B7355] transition-colors whitespace-nowrap shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
        >
          <Compass className="h-3.5 w-3.5 text-[#8B7355]" />
          <span>Open Chart Intelligence</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </footer>
    </div>
  );
};

export default AppsHub;
