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
      { id: 'timing_trackers', label: 'Timing' },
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
      {/* Editorial Observatory Masthead */}
      <header className="border-b border-[rgba(61,56,48,0.10)] pb-5 sm:pb-7 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              Explore Apps · The Observatory Index
            </p>
            <h1 className="font-cc-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#3D3830] tracking-[-0.025em] leading-[1.08]">
              Focused tools built on your chart
            </h1>
            <p className="text-sm text-[#5C5449] leading-relaxed">
              {astrologyMode === 'western'
                ? 'Guided daily reflections, transit views, and focused analyses calibrated to your Tropical Placidus birth chart.'
                : 'Guided daily reflections, dasha and transit views, and focused analyses calibrated to your Sidereal birth chart.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
                <div className="w-[152px] sm:w-48">
                  <CustomSelect
                    value={selectedProfileId}
                    onChange={(nextId) => activeProfileCtx?.setActiveProfileId(nextId)}
                    options={profileOptions}
                    ariaLabel="Select birth profile for apps"
                    size="sm"
                    surface="elevated"
                    align={isMobileViewport ? 'right' : 'left'}
                    minMenuWidth={isMobileViewport ? 176 : 0}
                  />
                </div>
              </div>
            ) : (
              <Link
                to="/app/profiles"
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#3D3830] hover:bg-[#F3EDE2] transition-colors whitespace-nowrap"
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
                className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#4A453D] text-[#FAF7F2] font-bold'
                    : 'border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] text-[#3D3830] font-semibold hover:bg-[#F3EDE2]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="pointer-events-none h-3.5 w-3.5 text-[#6E665B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value, 'apps')}
            placeholder="Search apps, money, love, today…"
            aria-label="Search apps"
            className="w-full min-h-[40px] rounded-xl bg-[#FFFFFF] border border-[rgba(61,56,48,0.14)] shadow-[var(--cc-shadow-xs)] pl-9 pr-8 py-2 text-xs text-[#3D3830] placeholder:text-[#6E665B] focus:outline-none focus:border-[#8B7355] focus:shadow-[var(--cc-focus-ring)] transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('', 'apps')}
              aria-label="Clear app search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </section>

      {showCuratedShelves ? (
        <div className="space-y-9 sm:space-y-11">
          {/* 1. Flagship Editorial Shelf: Instant Clarity & Life Portrait */}
          <section className="space-y-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em]">
                Flagship
              </h2>
              <span className="text-xs text-[#6E665B]">Deepest guided experiences</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {flagshipEntries.map((entry) => {
                const fav = isFavorite(entry.id);
                const bgUrl = FLAGSHIP_ARTWORK[entry.slug];
                return (
                  <article
                    key={entry.id}
                    className="group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-[rgba(61,56,48,0.14)] bg-[#25221E] text-[#F4EFE6] min-h-[230px] sm:min-h-[252px] p-6 sm:p-7 shadow-[0_14px_34px_-18px_rgba(37,34,30,0.45)]"
                  >
                    {bgUrl && (
                      <>
                        <img
                          src={bgUrl}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover opacity-[0.55] transition-transform duration-500 group-hover:scale-[1.03]"
                          loading="lazy"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(150deg, rgba(28,25,21,0.88) 0%, rgba(28,25,21,0.68) 55%, rgba(28,25,21,0.86) 100%)',
                          }}
                        />
                      </>
                    )}

                    <div className="relative z-10 flex items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#DFC592]">
                          {entry.slug === 'instant-clarity' ? 'Investigation' : 'Living Chapter Book'}
                        </p>
                        <h3 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#F4EFE6] tracking-[-0.02em]">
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
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                          fav
                            ? 'border-[rgba(232,155,140,0.6)] bg-[rgba(194,109,92,0.28)] text-[#F6B9AD]'
                            : 'border-[rgba(244,239,230,0.22)] bg-[rgba(244,239,230,0.08)] text-[#E8E2D7] hover:bg-[rgba(244,239,230,0.16)]'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="relative z-10 space-y-4 pt-6">
                      <p className="text-sm text-[#DED7CB] leading-relaxed max-w-md">
                        {entry.subtitle}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleOpenEntry(entry)}
                        className="inline-flex items-center gap-2 rounded-full bg-[#F4EFE6] hover:bg-[#FFFFFF] text-[#1B1916] px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <span>Open {entry.title}</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 2. Timing & Trackers Shelf */}
          <section className="space-y-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em]">
                Timing &amp; Trackers
              </h2>
              <span className="text-xs text-[#6E665B]">Live cycles &amp; windows</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {timingEntries.map((entry) => (
                <ExperienceCard
                  key={entry.id}
                  variant="app"
                  title={entry.title}
                  subtitle={entry.subtitle}
                  eyebrow="Timing"
                  traditionLabel={entry.tradition === 'vedic' ? 'Vedic' : null}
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
              ))}
            </div>
          </section>

          {/* 3. Focused Mini-Apps grouped by authoritative categories */}
          {focusedMiniAppGroups.map((group) => (
            <section key={group.slug} className="space-y-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em]">
                  {group.label}
                </h2>
                <span className="font-mono text-xs tabular-nums text-[#6E665B]">
                  {group.entries.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {group.entries.map((entry) => {
                  const meta = getMiniAppMeta(entry);
                  return (
                    <ExperienceCard
                      key={entry.id}
                      variant="app"
                      title={entry.title}
                      subtitle={entry.subtitle}
                      eyebrow={group.label}
                      traditionLabel={meta.traditionLabel}
                      metaLabel={meta.metaLabel}
                      iconKey={entry.iconKey}
                      iconUrl={meta.iconUrl}
                      actionLabel="Open app"
                      isFavorite={isFavorite(entry.id)}
                      onToggleFavorite={(e) => {
                        e.stopPropagation();
                        toggleFavorite(entry);
                      }}
                      onOpen={() => handleOpenEntry(entry)}
                      compact
                    />
                  );
                })}
              </div>
            </section>
          ))}

          {/* 4. Learn & Reflect Shelf: Discover Yourself & Chart Breakdown */}
          <section className="space-y-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em]">
                Learn &amp; Reflect
              </h2>
              <span className="text-xs text-[#6E665B]">Study your placements plainly</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {learnEntries.map((entry) => {
                const fav = isFavorite(entry.id);
                const bgUrl = LEARN_ARTWORK[entry.slug];
                return (
                  <article
                    key={entry.id}
                    className="group relative overflow-hidden rounded-[24px] border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-[0_1px_2px_rgba(61,56,48,0.05),0_6px_18px_-12px_rgba(61,56,48,0.12)]"
                  >
                    {bgUrl && (
                      <img
                        src={bgUrl}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none select-none absolute inset-y-0 right-0 w-2/5 h-full object-cover opacity-[0.18]"
                        loading="lazy"
                      />
                    )}
                    <div className="relative z-10 flex items-start justify-between gap-3">
                      <div className="space-y-1 max-w-md">
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#8B7355]">
                          {entry.categoryLabel}
                        </p>
                        <h3 className="font-cc-display text-2xl font-semibold text-[#3D3830] tracking-[-0.02em]">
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
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                          fav
                            ? 'border-[rgba(194,109,92,0.38)] bg-[rgba(194,109,92,0.10)] text-[#B85A47]'
                            : 'border-[rgba(61,56,48,0.10)] bg-[#FAF7F2] text-[#8B8275] hover:text-[#B85A47]'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="relative z-10">
                      <button
                        type="button"
                        onClick={() => handleOpenEntry(entry)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <span>Explore</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        /* Filtered / Search Results View */
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830] tracking-[-0.02em]">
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
              <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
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
                  className="rounded-full bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] px-5 py-2 text-xs font-bold cursor-pointer"
                >
                  View all apps
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {filteredEntries.map((entry) => {
                const meta = getMiniAppMeta(entry);
                return (
                  <ExperienceCard
                    key={entry.id}
                    variant="app"
                    title={entry.title}
                    subtitle={entry.subtitle}
                    eyebrow={entry.categoryLabel}
                    traditionLabel={meta.traditionLabel}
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
                  />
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
          className="inline-flex items-center gap-1.5 font-semibold text-[#3D3830] hover:text-[#8B7355] transition-colors whitespace-nowrap shrink-0"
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
