import React, { useEffect, useMemo, useState } from 'react';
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
import { getSupabaseImageUrl } from '../../lib/supabaseAssets';

function buildWarmSquirclePhoto(photoId: string): string {
  return `https://images.pexels.com/photos/${photoId}/pexels-photo-${photoId}.jpeg?auto=compress&cs=tinysrgb&w=400&h=400&fit=crop`;
}

// Verified Pexels photo IDs already used in the workspace (Instant Clarity pool)
const APP_SQUIRCLE_PHOTO_BY_SLUG: Readonly<Record<string, string>> = {
  // Flagship / Core artwork (if pinned in Favourites)
  'instant-clarity': getSupabaseImageUrl('dash_v7_reports_1797505822668.jpg'),
  'life-portrait': getSupabaseImageUrl('dash_v7_portrait_1797505027053.jpg'),
  'discover-yourself': getSupabaseImageUrl('dash_v7_discover_1797505027138.jpg'),
  'chart-breakdown': getSupabaseImageUrl('dash_v7_insights_1797505027618.jpg'),

  // Timing & Trackers
  'your-time': buildWarmSquirclePhoto('15352928'),
  'time-tracker': buildWarmSquirclePhoto('9063397'),
  'dasha-tracker': buildWarmSquirclePhoto('39555932'),
  'transit-tracker': buildWarmSquirclePhoto('136351'),

  // Timing
  'daily-horoscope': buildWarmSquirclePhoto('15352928'),
  'weekly-horoscope': buildWarmSquirclePhoto('906160'),
  'monthly-horoscope': buildWarmSquirclePhoto('8828457'),
  'current-transits': buildWarmSquirclePhoto('136351'),
  'dasha-analysis': buildWarmSquirclePhoto('39555932'),

  // Identity
  'birth-chart-breakdown': buildWarmSquirclePhoto('9063392'),
  'numerology': buildWarmSquirclePhoto('8086363'),
  'planet-strength-tester': buildWarmSquirclePhoto('5717314'),
  'soul-compass': buildWarmSquirclePhoto('285938'),
  'cosmic-archetype': buildWarmSquirclePhoto('36713433'),

  // Love
  'love-forecast': buildWarmSquirclePhoto('5263706'),
  'love-compatibility': buildWarmSquirclePhoto('4629906'),
  'birth-chart-matching': buildWarmSquirclePhoto('4924894'),
  'breakup-clarity': buildWarmSquirclePhoto('5087593'),
  'relationship-patterns': buildWarmSquirclePhoto('36813446'),

  // Money & Career
  'wealth-blueprint': buildWarmSquirclePhoto('36714221'),
  'career-navigator': buildWarmSquirclePhoto('8936769'),
  'salary-negotiator': buildWarmSquirclePhoto('5717557'),
  'jupiter-opportunities': buildWarmSquirclePhoto('11911820'),

  // Mind & Wellness
  'dream-interpreter': buildWarmSquirclePhoto('6832189'),
  'affirmations-generator': buildWarmSquirclePhoto('6632216'),
};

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

function resolveAppPhotoUrl(slug: string, customIconUrl?: string | null): string {
  if (customIconUrl && customIconUrl.trim()) return customIconUrl;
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
}

const WarmPhotoAppCard: React.FC<WarmPhotoAppCardProps> = ({
  title,
  subtitle,
  photoUrl,
  isFavorite,
  onToggleFavorite,
  onOpen,
  delayMs = 0,
}) => (
  <article
    className="group relative flex items-center gap-3.5 rounded-[20px] border border-[#3D3830]/[0.11] bg-[#FFFFFF] p-3.5 sm:p-4 shadow-[0_1px_2px_rgba(61,56,48,0.04),0_8px_20px_-14px_rgba(61,56,48,0.14)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B8965A]/45 animate-cc-card-float min-w-0 h-full"
    style={{ animationDelay: `${Math.min(delayMs, 360)}ms` }}
  >
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open ${title}`}
      className="absolute inset-0 z-10 cursor-pointer rounded-[20px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
    />

    {/* Smooth 3D photo squircle with lighter subtle warm brass glaze (no outer drop shadow) */}
    <div
      className="relative h-14 w-14 sm:h-[58px] sm:w-[58px] shrink-0 overflow-hidden rounded-[17px] isolate bg-[#EAE2D3] transition-transform duration-300 ease-out group-hover:-translate-y-0.5"
      style={{ transform: 'translateZ(0)' }}
    >
      <img
        src={photoUrl}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover scale-[1.04] saturate-[0.84] sepia-[0.14] contrast-[1.03] brightness-[0.98] transition-[transform,filter] duration-500 ease-out group-hover:scale-[1.09] group-hover:saturate-[0.96] group-hover:sepia-[0.04] group-hover:brightness-100"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#8F6D42]/[0.11] mix-blend-multiply transition-opacity duration-300 group-hover:opacity-45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,250,240,0.26) 0%, rgba(255,248,236,0.06) 28%, rgba(255,255,255,0) 56%, rgba(44,32,20,0.18) 100%)',
          boxShadow:
            'inset 0 1px 1px rgba(255,252,245,0.52), inset 0 -1.5px 2.5px rgba(48,36,22,0.20), inset 0 0 0 1px rgba(108,84,54,0.12)',
        }}
      />
    </div>

    <div className="min-w-0 flex-1 pointer-events-none">
      <h3 className="font-sans text-[14.5px] sm:text-[15.5px] font-semibold tracking-[-0.015em] text-[#26221C] truncate">
        {title}
      </h3>
      <p className="mt-0.5 text-[12px] leading-snug text-[#62594E] line-clamp-2">
        {subtitle}
      </p>
    </div>

    <button
      type="button"
      onClick={onToggleFavorite}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? `Remove ${title} from favourites` : `Pin ${title} to favourites`}
      className={`relative z-20 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all cursor-pointer ${
        isFavorite
          ? 'opacity-100 border-[#C26D5C]/35 bg-[#C26D5C]/10 text-[#B85A47]'
          : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 border-[#3D3830]/10 bg-[#FAF7F2] text-[#8B8275] hover:text-[#B85A47]'
      }`}
    >
      <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
    </button>
  </article>
);

const AppsHub: React.FC = () => {
  const { isPreviewMode, astrologyMode, setAstrologyMode } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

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
      { id: 'timing_trackers', label: 'Trackers' },
    ];
    if (favouriteApps.length > 0) {
      tabs.push({ id: 'favorites', label: `Favourites (${favouriteApps.length})` });
    }
    for (const cat of DEFAULT_MINI_APP_CATEGORY_RECORDS) {
      if (!cat.isActive) continue;
      if (tabs.some((t) => t.id === cat.slug)) continue;
      tabs.push({ id: cat.slug, label: cat.label });
    }
    tabs.push({ id: 'learn', label: 'Learn & Reflect' });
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

    if (activeCategory === 'all') return appEntries;
    if (activeCategory === 'favorites') return appEntries.filter((e) => isFavorite(e.id));
    if (activeCategory === 'learn') return learnEntries;
    return appEntries.filter((e) => e.category === activeCategory);
  }, [searchQuery, searchResult.appMatches, activeCategory, appEntries, isFavorite, learnEntries]);

  const showCuratedShelves = !searchQuery.trim() && activeCategory === 'all';

  const getAppPhoto = (entry: ExperienceEntry) => {
    const def = entry.isMiniApp ? miniAppBySlug.get(entry.slug) : undefined;
    return resolveAppPhotoUrl(entry.slug, def?.iconUrl || null);
  };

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

      {showCuratedShelves ? (
        <div key="curated-all" className="space-y-8 sm:space-y-10">
          {/* 1. Favourites Shelf (replaces Flagship) */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-sans text-[17px] sm:text-[20px] font-bold text-[#2D2923] tracking-[-0.022em]">
                  Favourites
                </h2>
                {favouriteApps.length > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#6E665B]">
                    {favouriteApps.length}
                  </span>
                )}
              </div>
              <span className="text-xs text-[#6E665B]">Pinned quick access</span>
            </div>

            {favouriteApps.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5">
                {favouriteApps.map((entry, idx) => (
                  <WarmPhotoAppCard
                    key={entry.id}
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
            ) : (
              <div className="rounded-[20px] border border-[#3D3830]/[0.10] bg-[#FDFBF7] px-4 py-4 flex items-center gap-3 text-[13px] text-[#62594E]">
                <Heart className="h-4 w-4 text-[#B85A47]/70 shrink-0" aria-hidden="true" />
                <span>Hover any app card and tap the heart to pin it here for quick access.</span>
              </div>
            )}
          </section>

          {/* 2. Timing & Trackers Shelf */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-sans text-[17px] sm:text-[20px] font-bold text-[#2D2923] tracking-[-0.022em]">
                Timing &amp; Trackers
              </h2>
              <span className="text-xs text-[#6E665B]">Live cycles &amp; windows</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5">
              {timingEntries.map((entry, idx) => (
                <WarmPhotoAppCard
                  key={entry.id}
                  title={entry.title}
                  subtitle={entry.subtitle}
                  photoUrl={getAppPhoto(entry)}
                  isFavorite={isFavorite(entry.id)}
                  onToggleFavorite={(e) => {
                    e.stopPropagation();
                    toggleFavorite(entry);
                  }}
                  onOpen={() => handleOpenEntry(entry)}
                  delayMs={(idx + 1) * 36}
                />
              ))}
            </div>
          </section>

          {/* 3. Focused Mini-Apps grouped by authoritative categories */}
          {focusedMiniAppGroups.map((group) => (
            <section key={group.slug} className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <h2 className="font-sans text-[17px] sm:text-[20px] font-bold text-[#2D2923] tracking-[-0.022em]">
                    {group.label}
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-[#6E665B]">
                    {group.entries.length}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5">
                {group.entries.map((entry, idx) => (
                  <WarmPhotoAppCard
                    key={entry.id}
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
            </section>
          ))}

          {/* 4. Learn & Reflect Shelf */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-sans text-[17px] sm:text-[20px] font-bold text-[#2D2923] tracking-[-0.022em]">
                Learn &amp; Reflect
              </h2>
              <span className="text-xs text-[#6E665B]">Study your placements plainly</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5">
              {learnEntries.map((entry, idx) => (
                <WarmPhotoAppCard
                  key={entry.id}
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
          </section>
        </div>
      ) : (
        /* Filtered / Search Results View */
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-sans text-[17px] sm:text-[20px] font-bold text-[#2D2923] tracking-[-0.022em]">
              {searchQuery.trim()
                ? `Results for "${searchQuery.trim()}"`
                : categoryTabs.find((t) => t.id === activeCategory)?.label || 'Apps'}
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#6E665B]">
              {filteredEntries.length}
            </span>
          </div>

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
      )}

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
