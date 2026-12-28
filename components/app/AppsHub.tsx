import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Heart, Search, UserPlus } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import AstrologyModeToggle from './AstrologyModeToggle';
import CustomSelect from './CustomSelect';
import { AppButton, SegmentedControl, SurfaceCard } from './ui/primitives';
import {
  CLIENT_MINI_APPS,
  PREVIEW_HOME_SUMMARY,
  renderMiniAppIcon,
} from './miniAppsClientData';
import {
  DEFAULT_MINI_APP_CATEGORY_RECORDS,
  type MiniAppCategory,
  type MiniAppCategoryRecord,
  type MiniAppDefinition,
} from './miniAppsTypes';
import { PREVIEW_PROFILES } from './previewFixtures';

interface ProfileOption {
  id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean;
  is_activated?: boolean;
}

const FAVORITES_STORAGE_KEY = 'cc_favorite_apps_v1';

const AppsHub: React.FC = () => {
  const { isPreviewMode, getAccessToken, astrologyMode, setAstrologyMode } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCategoryParam = searchParams.get('category');

  const [apps, setApps] = useState<MiniAppDefinition[]>(CLIENT_MINI_APPS);
  const [categories, setCategories] = useState<MiniAppCategoryRecord[]>(
    DEFAULT_MINI_APP_CATEGORY_RECORDS
  );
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
  const [recentSlugs, setRecentSlugs] = useState<string[]>([]);
  const [profiles, setProfiles] = useState<ProfileOption[]>(() =>
    isPreviewMode
      ? PREVIEW_PROFILES.map((p) => ({
          id: p.id,
          name: p.name,
          short_name: p.short_name,
          is_default: p.is_default,
          is_activated: p.is_activated,
        }))
      : []
  );
  const hasSharedProfilesCtx = Boolean(activeProfileCtx);
  const urlProfileId = searchParams.get('profileId');
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    () =>
      urlProfileId ||
      activeProfileCtx?.activeProfileId ||
      (isPreviewMode ? PREVIEW_PROFILES[0]?.id || '' : '')
  );

  const [activeCategory, setActiveCategory] = useState<
    'all' | 'popular' | MiniAppCategory | 'favorites'
  >(() => (urlCategoryParam as 'all' | 'popular' | MiniAppCategory | 'favorites') || 'all');
  const [searchQuery, setSearchQuery] = useState('');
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

  useEffect(() => {
    if (urlCategoryParam) {
      setActiveCategory(urlCategoryParam as 'all' | 'popular' | MiniAppCategory | 'favorites');
    } else {
      setActiveCategory('all');
    }
  }, [urlCategoryParam]);

  useEffect(() => {
    if (!activeProfileCtx) return;
    setProfiles(
      activeProfileCtx.profiles.map((p) => ({
        id: p.id,
        name: p.name,
        short_name: p.short_name,
        is_default: p.is_default,
        is_activated: p.is_activated,
      }))
    );
  }, [activeProfileCtx, activeProfileCtx?.profiles]);

  useEffect(() => {
    if (urlProfileId && profiles.some((p) => p.id === urlProfileId)) {
      setSelectedProfileId(urlProfileId);
      return;
    }
    if (activeProfileCtx?.activeProfileId) {
      setSelectedProfileId(activeProfileCtx.activeProfileId);
    }
  }, [activeProfileCtx?.activeProfileId, profiles, urlProfileId]);

  const handleSelectCategoryTab = useCallback(
    (nextCat: 'all' | 'popular' | MiniAppCategory | 'favorites') => {
      setActiveCategory(nextCat);
      const next = new URLSearchParams(searchParams);
      if (nextCat === 'all') {
        next.delete('category');
      } else {
        next.set('category', nextCat);
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const loadHubData = useCallback(async () => {
    if (isPreviewMode) {
      setApps(CLIENT_MINI_APPS);
      setFavoriteSlugs(PREVIEW_HOME_SUMMARY.favoriteAppSlugs);
      setRecentSlugs(PREVIEW_HOME_SUMMARY.recentAppRuns.map((r) => r.app_slug));
      return;
    }

    const token = await getAccessToken();
    if (!token) return;

    const [catRes, profRes] = await Promise.all([
      fetch('/api/apps/catalog', { headers: { Authorization: `Bearer ${token}` } }),
      hasSharedProfilesCtx
        ? Promise.resolve(null)
        : fetch('/api/profiles', { headers: { Authorization: `Bearer ${token}` } }),
    ]);

    if (catRes.ok) {
      const data = await catRes.json();
      if (Array.isArray(data.categories)) {
        setCategories(data.categories);
      }
      if (Array.isArray(data.apps)) {
        setApps(data.apps);
      }
      if (Array.isArray(data.favoriteSlugs)) {
        setFavoriteSlugs(data.favoriteSlugs);
        try {
          localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(data.favoriteSlugs));
        } catch {
          // Ignore quota
        }
      }
      if (Array.isArray(data.recentRuns)) {
        setRecentSlugs(
          data.recentRuns.map((r: { app_slug: string }) => r.app_slug)
        );
      }
    }

    if (profRes && profRes.ok) {
      const pData = await profRes.json();
      const list = (pData.profiles || []) as ProfileOption[];
      setProfiles(list);
      const preferred =
        list.find((p) => p.is_default) || list.find((p) => p.is_activated) || list[0];
      if (preferred) {
        setSelectedProfileId((prev) => prev || preferred.id);
      }
    }
  }, [getAccessToken, hasSharedProfilesCtx, isPreviewMode]);

  useEffect(() => {
    void loadHubData();
  }, [loadHubData]);

  useEffect(() => {
    if (activeCategory === 'favorites' && favoriteSlugs.length === 0) {
      setActiveCategory('all');
    }
  }, [activeCategory, favoriteSlugs.length]);

  const categoryTabs = useMemo(() => {
    const tabs: Array<{ id: 'all' | 'popular' | MiniAppCategory | 'favorites'; label: string }> = [
      { id: 'all', label: 'All' },
      { id: 'popular', label: 'Most Popular' },
    ];
    if (favoriteSlugs.length > 0) {
      tabs.push({ id: 'favorites', label: `Favourites (${favoriteSlugs.length})` });
    }
    for (const cat of categories) {
      if (!cat.isActive) continue;
      tabs.push({ id: cat.slug, label: cat.label });
    }
    return tabs;
  }, [categories, favoriteSlugs.length]);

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

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return apps.filter((app) => {
      if (activeCategory === 'popular' && !app.popular) return false;
      if (activeCategory === 'favorites' && !favoriteSlugs.includes(app.slug)) return false;
      if (
        activeCategory !== 'all' &&
        activeCategory !== 'popular' &&
        activeCategory !== 'favorites' &&
        app.category !== activeCategory
      ) {
        return false;
      }

      if (!q) return true;
      return (
        app.title.toLowerCase().includes(q) ||
        app.tagline.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [apps, activeCategory, favoriteSlugs, searchQuery]);

  const recentAppObjects = useMemo(() => {
    return recentSlugs
      .map((s) => apps.find((a) => a.slug === s))
      .filter((a): a is MiniAppDefinition => Boolean(a))
      .slice(0, 3);
  }, [recentSlugs, apps]);

  const buildAppUrl = (slug: string) => {
    return selectedProfileId
      ? `/app/apps/${slug}?profileId=${encodeURIComponent(selectedProfileId)}`
      : `/app/apps/${slug}`;
  };

  const profileOptions = useMemo(() => {
    return profiles.map((p) => ({
      value: p.id,
      label: p.is_default
        ? p.short_name
          ? `You (${p.short_name})`
          : 'You'
        : p.short_name?.trim() || p.name,
    }));
  }, [profiles]);

  return (
    <div className="space-y-4 sm:space-y-8 pb-6 sm:pb-8">
      {/* Editorial Header */}
      <section className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 border-b border-[#3D3830]/10 pb-3.5 sm:flex sm:flex-col sm:items-stretch sm:justify-between sm:gap-6 sm:pb-7 lg:flex-row lg:items-end">
        <div className="contents sm:block sm:space-y-2 sm:max-w-2xl">
          <p className="col-span-2 text-[11px] sm:text-xs text-[#8B8275] mb-1 sm:mb-0">
            Astrology Apps · {apps.length} interactive apps · Grounded in your verified chart
          </p>
          <h1 className="col-start-1 row-start-2 font-cc-display text-4xl md:text-5xl font-semibold text-[#3D3830] tracking-[-0.025em]">
            Apps
          </h1>
          <p className="hidden sm:block text-sm text-[#5C5449] leading-relaxed">
            {astrologyMode === 'western'
              ? 'Focused daily forecasts, transit monitors, chart explorers, and reflection tools — all powered by your saved Tropical Placidus birth chart and live sky positions.'
              : 'Focused daily forecasts, transit monitors, chart explorers, and reflection tools — all powered by your saved Sidereal birth chart and live sky positions.'}
          </p>
        </div>

        {/* Mode Toggle + Active Chart Selector */}
        <div className="col-start-2 row-start-2 justify-self-end self-center sm:self-auto flex flex-wrap items-center gap-3 shrink-0">
          <div className="hidden sm:block">
            <AstrologyModeToggle
              value={astrologyMode}
              onChange={(next) => void setAstrologyMode(next)}
              size="sm"
            />
          </div>
          {profiles.length > 0 ? (
            <div className="flex items-center gap-2.5">
              <span className="hidden sm:inline text-xs text-[#8B8275] whitespace-nowrap">Reading for</span>
              <div className="w-[144px] min-[360px]:w-[164px] sm:w-48">
                <CustomSelect
                  value={selectedProfileId}
                  onChange={(nextId) => {
                    setSelectedProfileId(nextId);
                    activeProfileCtx?.setActiveProfileId(nextId);
                  }}
                  options={profileOptions}
                  ariaLabel="Select birth profile for mini-apps"
                  size="sm"
                  surface="elevated"
                  align={isMobileViewport ? 'right' : 'left'}
                  minMenuWidth={isMobileViewport ? 176 : 0}
                  triggerClassName="min-h-[38px] sm:min-h-0"
                />
              </div>
            </div>
          ) : (
            <Link
              to="/app/profiles"
              className="min-h-[38px] sm:min-h-[42px] inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 sm:px-4 sm:py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap"
            >
              <UserPlus className="h-3.5 w-3.5 text-[#8B7355]" />
              <span className="sm:hidden">Add Profile</span>
              <span className="hidden sm:inline">Add Birth Profile</span>
            </Link>
          )}
        </div>
      </section>

      {/* Search + Clean Segmented Category Filter Bar */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-4">
        <div className="min-w-0 max-w-full overflow-x-auto no-scrollbar">
          <SegmentedControl<'all' | 'popular' | MiniAppCategory | 'favorites'>
            value={activeCategory}
            onChange={handleSelectCategoryTab}
            ariaLabel="Filter apps by category"
            size="sm"
            options={categoryTabs.map((cat) => ({
              value: cat.id,
              label: cat.label,
            }))}
          />
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <Search className="h-4 w-4 text-[#6E665B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search apps..."
            aria-label="Search mini-apps"
            className="w-full rounded-xl bg-[#FFFFFF] border border-[#3D3830]/12 shadow-[var(--cc-shadow-xs)] pl-10 pr-4 py-2 sm:py-2.5 text-xs text-[#3D3830] placeholder:text-[#6E665B] focus:outline-none focus:border-[#8B7355] focus:shadow-[var(--cc-focus-ring)] transition-all"
          />
        </div>
      </section>

      {/* Recently Opened Strip (only on All view without active search) */}
      {activeCategory === 'all' && !searchQuery.trim() && recentAppObjects.length > 0 && (
        <section className="space-y-2 sm:space-y-3">
          <p className="text-xs font-medium text-[#8B8275]">Recently Opened</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4">
            {recentAppObjects.map((app) => (
              <button
                key={`recent-${app.slug}`}
                type="button"
                onClick={() => navigate(buildAppUrl(app.slug))}
                className="group flex items-center justify-between gap-3 rounded-2xl bg-[#F1ECE3]/80 border border-[#3D3830]/10 px-3.5 py-2.5 sm:px-4 sm:py-3.5 text-left hover:bg-[#F1ECE3] hover:border-[#3D3830]/20 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 flex items-center justify-center text-[#8B7355] shrink-0">
                    {renderMiniAppIcon(app.iconKey, 'h-4 w-4')}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] sm:text-sm font-medium text-[#3D3830] truncate">{app.title}</p>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8B8275] group-hover:text-[#3D3830] group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Minimalist Mini-Apps Grid (Icon, Heart, App Name, Arrow) */}
      {filteredApps.length === 0 ? (
        <SurfaceCard level="elevated" radius="2xl" padding="lg" className="text-center space-y-3">
          <p className="font-cc-display text-2xl font-bold text-[#3D3830]">
            {activeCategory === 'favorites'
              ? 'No saved apps yet'
              : 'No matching apps found'}
          </p>
          <p className="text-sm text-[#5C5449] max-w-md mx-auto">
            {activeCategory === 'favorites'
              ? 'Tap the heart icon on any app you revisit often to keep it pinned here.'
              : 'Try clearing your search or switching back to All categories.'}
          </p>
          <AppButton
            variant="primary"
            size="sm"
            onClick={() => {
              handleSelectCategoryTab('all');
              setSearchQuery('');
            }}
          >
            View All Apps
          </AppButton>
        </SurfaceCard>
      ) : (
        <section className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5">
          {filteredApps.map((app) => {
            const isFav = favoriteSlugs.includes(app.slug);
            return (
              <div
                key={app.slug}
                onClick={() => navigate(buildAppUrl(app.slug))}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(buildAppUrl(app.slug));
                  }
                }}
                className="group flex flex-col justify-between gap-3.5 sm:gap-6 rounded-2xl sm:rounded-3xl bg-[#FFFFFF] border border-[#3D3830]/10 shadow-[var(--cc-shadow-xs)] p-3.5 sm:p-6 transition-all hover:bg-[#FAF7F2] hover:border-[#3D3830]/20 hover:shadow-[var(--cc-shadow-sm)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] min-w-0"
              >
                <div className="flex items-start justify-between gap-2 sm:gap-3">
                  <div
                    className="relative h-9 w-9 sm:h-11 sm:w-11 rounded-xl sm:rounded-2xl overflow-hidden bg-[#F1ECE3] flex items-center justify-center text-[#5C5449] group-hover:text-[#3D3830] transition-all shrink-0"
                    style={{
                      backgroundImage: app.iconUrl
                        ? undefined
                        : 'linear-gradient(145deg, rgba(255,252,245,0.68) 0%, rgba(255,252,245,0) 52%, rgba(61,56,48,0.10) 100%)',
                      boxShadow:
                        '0 3px 8px rgba(61,56,48,0.14), 0 1px 2px rgba(61,56,48,0.10), inset 0 1px 0 rgba(255,252,245,0.75), inset 0 -2px 3px rgba(61,56,48,0.10), inset 0 0 0 1px rgba(184,150,90,0.28)',
                    }}
                  >
                    {app.iconUrl ? (
                      <>
                        <img
                          src={app.iconUrl}
                          alt={`${app.title} icon`}
                          className="h-full w-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(160deg, rgba(255,252,245,0.22) 0%, rgba(255,252,245,0) 48%, rgba(61,56,48,0.10) 100%)',
                            boxShadow: 'inset 0 0 0 1px rgba(184,150,90,0.28)',
                            borderRadius: 'inherit',
                          }}
                        />
                      </>
                    ) : (
                      renderMiniAppIcon(app.iconKey, 'h-4 w-4 sm:h-5 sm:w-5')
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => void handleToggleFavorite(e, app.slug)}
                    aria-label={isFav ? `Remove ${app.title} from saved` : `Save ${app.title}`}
                    className={`min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 sm:p-2 rounded-full transition-colors cursor-pointer ${
                      isFav
                        ? 'text-[#B8965A] bg-[#B8965A]/12'
                        : 'text-[#8B8275] hover:text-[#3D3830] hover:bg-[#EAE3D7]/60'
                    }`}
                  >
                    <Heart className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="space-y-1.5 min-w-0">
                  {((app.tradition && app.tradition !== 'both') ||
                    app.outputFormat === 'structured_dossier' ||
                    (typeof app.creditCost === 'number' && app.creditCost > 0)) && (
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] sm:text-[11px] font-medium tracking-wide text-[#8B8275]">
                      {app.tradition && app.tradition !== 'both' && (
                        <span>
                          {app.tradition === 'vedic'
                            ? 'Vedic'
                            : app.tradition === 'western'
                            ? 'Western'
                            : 'Universal'}
                        </span>
                      )}
                      {app.outputFormat === 'structured_dossier' && (
                        <>
                          {app.tradition && app.tradition !== 'both' && <span aria-hidden="true">·</span>}
                          <span className="text-[#8B7355]">Dossier</span>
                        </>
                      )}
                      {typeof app.creditCost === 'number' && app.creditCost > 0 && (
                        <>
                          {((app.tradition && app.tradition !== 'both') ||
                            app.outputFormat === 'structured_dossier') && (
                            <span aria-hidden="true">·</span>
                          )}
                          <span className="font-mono tabular-nums text-[#5C5449]">
                            {app.creditCost} cr
                          </span>
                        </>
                      )}
                    </div>
                  )}
                  <div className="flex items-end sm:items-center justify-between gap-2 sm:gap-3 min-w-0">
                    <h2 className="font-cc-display text-[15px] min-[360px]:text-base sm:text-2xl font-medium text-[#3D3830] tracking-tight leading-snug min-w-0 break-words">
                      {app.title}
                    </h2>
                    <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#8B7355] group-hover:translate-x-1 transition-transform shrink-0 mb-0.5 sm:mb-0" />
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
};

export default AppsHub;
