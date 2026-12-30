import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Compass, Heart, Search, UserPlus, X } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import { useWorkspaceDirectory } from './WorkspaceDirectoryContext';
import AstrologyModeToggle from './AstrologyModeToggle';
import CustomSelect from './CustomSelect';
import ExperienceCard from './ExperienceCard';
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
import { buildPexelsGradientUrl } from './home/HomeVisualPrimitives';

const PREVIEW_TIMING_GRADIENT_BG: Record<string, string> = {
  'daily-horoscope': buildPexelsGradientUrl('7135053', 640, 400),
  'weekly-horoscope': buildPexelsGradientUrl('7135005', 640, 400),
  'monthly-horoscope': buildPexelsGradientUrl('7134990', 640, 400),
  'current-transits': buildPexelsGradientUrl('7134986', 640, 400),
  'dasha-analysis': buildPexelsGradientUrl('7135012', 640, 400),
};

const FLAGSHIP_ARTWORK: Record<string, string> = {
  'instant-clarity': getSupabaseImageUrl('dash_v7_reports_1797505822668.jpg'),
  'life-portrait': getSupabaseImageUrl('dash_v7_portrait_1797505027053.jpg'),
};

const LEARN_ARTWORK: Record<string, string> = {
  'discover-yourself': getSupabaseImageUrl('dash_v7_discover_1797505027138.jpg'),
  'chart-breakdown': getSupabaseImageUrl('dash_v7_insights_1797505027618.jpg'),
};

const TIMING_SLUGS = ['your-time', 'time-tracker', 'dasha-tracker', 'transit-tracker'] as const;
const LEARN_SLUGS = ['discover-yourself', 'chart-breakdown'] as const;
const FLAGSHIP_SLUGS = ['instant-clarity', 'life-portrait'] as const;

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

  const favouriteAppCount = useMemo(
    () => appEntries.filter((e) => favoriteKeys.has(e.id)).length,
    [appEntries, favoriteKeys]
  );

  const categoryTabs = useMemo(() => {
    const tabs: Array<{ id: string; label: string }> = [
      { id: 'all', label: 'All' },
      { id: 'flagship', label: 'Flagship' },
      { id: 'timing_trackers', label: 'Trackers' },
    ];
    if (favouriteAppCount > 0) {
      tabs.push({ id: 'favorites', label: `Favourites (${favouriteAppCount})` });
    }
    for (const cat of DEFAULT_MINI_APP_CATEGORY_RECORDS) {
      if (!cat.isActive) continue;
      if (tabs.some((t) => t.id === cat.slug)) continue;
      tabs.push({ id: cat.slug, label: cat.label });
    }
    tabs.push({ id: 'learn', label: 'Learn & Reflect' });
    return tabs;
  }, [favouriteAppCount]);

  // Curated shelves for the observatory index view
  const flagshipEntries = useMemo(
    () =>
      FLAGSHIP_SLUGS.map(
        (slug) =>
          appEntries.find((e) => e.slug === slug) ||
          CORE_APP_EXPERIENCES.find((e) => e.slug === slug)
      ).filter((e): e is ExperienceEntry => Boolean(e)),
    [appEntries]
  );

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

  // Search & category filter logic synced with sidebar's alias-aware directory search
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

  const getMiniAppMeta = (entry: ExperienceEntry) => {
    const def = entry.isMiniApp ? miniAppBySlug.get(entry.slug) : undefined;
    const trad = entry.tradition || def?.tradition;
    const traditionLabel =
      trad === 'vedic'
        ? 'Vedic'
        : trad === 'western'
        ? 'Western'
        : trad === 'universal'
        ? 'Universal'
        : null;
    const metaParts: string[] = [];
    if (def?.outputFormat === 'structured_dossier') metaParts.push('Dossier');
    if (typeof def?.creditCost === 'number' && def.creditCost > 0) {
      metaParts.push(`${def.creditCost} cr`);
    }
    return {
      traditionLabel,
      metaLabel: metaParts.length > 0 ? metaParts.join(' · ') : null,
      iconUrl: def?.iconUrl || null,
    };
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
                  selected
                    ? 'cc-obsidian-btn'
                    : 'cc-utility-pill text-[#3D3830]'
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
        <div key="curated-all" className="space-y-9 sm:space-y-11">
          {/* 1. Flagship Editorial Shelf: Instant Clarity & Life Portrait */}
          <section className="space-y-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-sans text-[17px] sm:text-[20px] font-bold text-[#2D2923] tracking-[-0.022em]">
                Flagship
              </h2>
              <span className="text-xs text-[#6E665B]">Deepest guided experiences</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">
              {flagshipEntries.map((entry, idx) => {
                const fav = isFavorite(entry.id);
                const bgUrl = FLAGSHIP_ARTWORK[entry.slug];
                return (
                  <div
                    key={entry.id}
                    className="min-w-0 flex flex-col [&>*]:flex-1 animate-cc-card-float"
                    style={{ animationDelay: `${Math.min(idx * 42, 420)}ms` }}
                  >
                  <article
                    className="group relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-[rgba(61,56,48,0.14)] bg-[#1B2129] text-[#F4EFE6] min-h-[196px] sm:min-h-[224px] p-5 sm:p-6 shadow-[0_14px_34px_-18px_rgba(21,25,30,0.45)] transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenEntry(entry)}
                      aria-label={`Open ${entry.title}`}
                      className="absolute inset-0 z-10 cursor-pointer rounded-[24px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                    />
                    {bgUrl && (
                      <>
                        <img
                          src={bgUrl}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover opacity-[0.62] transition-transform duration-500 group-hover:scale-[1.03]"
                          loading="lazy"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(155deg, rgba(21,25,30,0.82) 0%, rgba(21,25,30,0.52) 55%, rgba(21,25,30,0.84) 100%)',
                          }}
                        />
                      </>
                    )}

                    <div className="relative z-10 flex items-start justify-between gap-3 pointer-events-none">
                      <div className="space-y-1">
                        <h3 className="font-sans text-xl sm:text-2xl font-bold text-[#FAF7F2] tracking-[-0.022em]">
                          {entry.title}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(entry);
                        }}
                        aria-pressed={fav}
                        aria-label={
                          fav
                            ? `Remove ${entry.title} from favourites`
                            : `Pin ${entry.title} to favourites`
                        }
                        className={`pointer-events-auto relative z-20 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                          fav
                            ? 'border-[rgba(232,155,140,0.6)] bg-[rgba(194,109,92,0.28)] text-[#F6B9AD]'
                            : 'border-[rgba(244,239,230,0.22)] bg-[rgba(244,239,230,0.10)] text-[#E8E2D7] hover:bg-[rgba(244,239,230,0.18)]'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="relative z-10 pt-8 pointer-events-none flex items-end justify-between gap-3">
                      <p className="text-[13px] sm:text-sm text-[#E7E0D5] leading-relaxed max-w-md">
                        {entry.subtitle}
                      </p>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#E6D3B3] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </div>
                  </article>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 2. Timing & Trackers Shelf */}
          <section className="space-y-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-sans text-[17px] sm:text-[20px] font-bold text-[#2D2923] tracking-[-0.022em]">
                Timing &amp; Trackers
              </h2>
              <span className="text-xs text-[#6E665B]">Live cycles &amp; windows</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
              {timingEntries.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="min-w-0 flex flex-col [&>*]:flex-1 animate-cc-card-float"
                  style={{ animationDelay: `${Math.min((idx + 2) * 42, 420)}ms` }}
                >
                  <ExperienceCard
                    variant="app"
                    title={entry.title}
                    subtitle={entry.subtitle}
                    iconKey={entry.iconKey}
                    monogramPalette={entry.monogramPalette}
                    actionLabel="Open"
                    isFavorite={isFavorite(entry.id)}
                    onToggleFavorite={(e) => {
                      e.stopPropagation();
                      toggleFavorite(entry);
                    }}
                    onOpen={() => handleOpenEntry(entry)}
                    compact
                  />
                </div>
              ))}
            </div>
          </section>

          {/* 3. Focused Mini-Apps grouped by authoritative categories */}
          {focusedMiniAppGroups.map((group) => (
            <section key={group.slug} className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-sans text-[17px] sm:text-[20px] font-bold text-[#2D2923] tracking-[-0.022em]">
                  {group.label}
                </h2>
                <span className="font-mono text-xs tabular-nums text-[#6E665B]">
                  {group.entries.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5">
                {group.entries.map((entry, idx) => {
                  const meta = getMiniAppMeta(entry);
                  return (
                    <div
                      key={entry.id}
                      className="min-w-0 flex flex-col [&>*]:flex-1 animate-cc-card-float"
                      style={{ animationDelay: `${Math.min(idx * 42, 420)}ms` }}
                    >
                      <ExperienceCard
                        variant="app"
                        title={entry.title}
                        subtitle={entry.subtitle}
                        metaLabel={meta.metaLabel}
                        iconKey={entry.iconKey}
                        iconUrl={meta.iconUrl}
                        monogramPalette={entry.monogramPalette}
                        actionLabel="Open app"
                        isFavorite={isFavorite(entry.id)}
                        onToggleFavorite={(e) => {
                          e.stopPropagation();
                          toggleFavorite(entry);
                        }}
                        onOpen={() => handleOpenEntry(entry)}
                        compact
                        cardBackgroundUrl={PREVIEW_TIMING_GRADIENT_BG[entry.slug] || null}
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          {/* 4. Learn & Reflect Shelf: Discover Yourself & Chart Breakdown */}
          <section className="space-y-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-sans text-[17px] sm:text-[20px] font-bold text-[#2D2923] tracking-[-0.022em]">
                Learn &amp; Reflect
              </h2>
              <span className="text-xs text-[#6E665B]">Study your placements plainly</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">
              {learnEntries.map((entry, idx) => {
                const fav = isFavorite(entry.id);
                const bgUrl = LEARN_ARTWORK[entry.slug];
                return (
                  <div
                    key={entry.id}
                    className="min-w-0 flex flex-col [&>*]:flex-1 animate-cc-card-float"
                    style={{ animationDelay: `${Math.min((idx + 2) * 42, 420)}ms` }}
                  >
                  <article
                    className="group relative overflow-hidden rounded-[22px] border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] p-5 sm:p-5.5 flex flex-col justify-between gap-3 shadow-[0_1px_2px_rgba(61,56,48,0.05),0_6px_18px_-12px_rgba(61,56,48,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[rgba(139,115,85,0.42)]"
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenEntry(entry)}
                      aria-label={`Open ${entry.title}`}
                      className="absolute inset-0 z-10 cursor-pointer rounded-[22px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
                    />
                    {bgUrl && (
                      <>
                        <img
                          src={bgUrl}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none select-none absolute inset-y-0 right-0 w-1/2 h-full object-cover opacity-[0.22] transition-transform duration-500 group-hover:scale-[1.03]"
                          loading="lazy"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-gradient-to-r from-[#FFFFFF] via-[#FFFFFF]/70 to-transparent"
                        />
                      </>
                    )}
                    <div className="relative z-10 flex items-start justify-between gap-3 pointer-events-none">
                      <div className="space-y-1 max-w-md">
                        <h3 className="font-sans text-[18px] sm:text-xl font-bold text-[#2D2923] tracking-[-0.02em]">
                          {entry.title}
                        </h3>
                        <p className="text-[13px] text-[#5C5449] leading-relaxed">
                          {entry.subtitle}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(entry);
                        }}
                        aria-pressed={fav}
                        aria-label={
                          fav
                            ? `Remove ${entry.title} from favourites`
                            : `Pin ${entry.title} to favourites`
                        }
                        className={`pointer-events-auto relative z-20 inline-flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                          fav
                            ? 'border-[rgba(194,109,92,0.38)] bg-[rgba(194,109,92,0.10)] text-[#B85A47]'
                            : 'border-[rgba(61,56,48,0.10)] bg-[#FAF7F2] text-[#8B8275] hover:text-[#B85A47]'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${fav ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </article>
                  </div>
                );
              })}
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
                    <span>
                      {searchResult.crossScopeHint.count} found in Explore Chat
                    </span>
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
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
            >
              {filteredEntries.map((entry, idx) => {
                const meta = getMiniAppMeta(entry);
                return (
                  <div
                    key={`${activeCategory}:${entry.id}`}
                    className="min-w-0 flex flex-col [&>*]:flex-1 animate-cc-card-float"
                    style={{ animationDelay: `${Math.min(idx * 42, 420)}ms` }}
                  >
                    <ExperienceCard
                      variant="app"
                      title={entry.title}
                      subtitle={entry.subtitle}
                      metaLabel={meta.metaLabel}
                      iconKey={entry.iconKey}
                      iconUrl={meta.iconUrl}
                      monogramPalette={entry.monogramPalette}
                      actionLabel="Open"
                      isFavorite={isFavorite(entry.id)}
                      onToggleFavorite={(e) => {
                        e.stopPropagation();
                        toggleFavorite(entry);
                      }}
                      onOpen={() => handleOpenEntry(entry)}
                      compact
                      cardBackgroundUrl={PREVIEW_TIMING_GRADIENT_BG[entry.slug] || null}
                    />
                  </div>
                );
              })}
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
