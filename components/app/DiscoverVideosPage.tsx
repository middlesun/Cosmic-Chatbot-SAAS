import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Film,
  Globe,
  Grid2x2,
  Heart,
  History,
  ListTree,
  MessageSquare,
  Play,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import CustomSelect, { type CustomSelectOption } from './CustomSelect';
import { AppButton, FilterChip, SegmentedControl, SurfaceCard } from './ui/primitives';
import AdminVideoInspectDrawer from './discover/AdminVideoInspectDrawer';
import DiscoverVideoOptionsMenu from './discover/DiscoverVideoOptionsMenu';
import PlanetSnapshotCard, { SNAPSHOT_PLANET_GLYPHS } from './discover/PlanetSnapshotCard';
import {
  buildPreviewDiscoverContext,
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverLibraryDetail,
} from './previewFixtures';
import {
  WhatItMeansBlock,
  getEditorialActionButtonClass,
  getEditorialActionIconClass,
  useSubjectInterpretationsBatch,
  type WhatItMeansContextValue,
} from './WhatItMeansBlock';
import {
  formatWhatItMeansCostLabel,
  makeSubjectLookupKey,
  type SubjectLookupKeyInput,
} from '../../lib/subjectInterpretationKey';
import {
  DISCOVER_ACTIVE_PROFILE_KEY,
  DISCOVER_NAV_STYLE_PREF_KEY,
  DISCOVER_PLANET_ORDER,
  DISCOVER_PRESENTATION_PREF_KEY,
  DISCOVER_SAVED_STATE_KEY,
  DISCOVER_VIEW_MODE_PREF_KEY,
  FRIENDLY_VIDEO_FETCH_ERROR,
  VIDEO_LANGUAGE_OPTIONS,
  buildExploreFurtherLinks,
  deriveFilteredDiscoveryView,
  entryMatchesSelectedPlanet,
  filterDiscoverFeedByPlanet,
  formatVideoDuration,
  groupTopicCardsByCategory,
  normalizeKnowledgeDiscoveryLens,
  orderDiscoveryCategories,
  resolveDiscoverSubjectMatch,
  resolvePlanetSnapshotSubjectMatch,
  safeFetchJson,
  shouldShowLibraryViewAll,
  slugifyKnowledgeThemeGroupKey,
  type DiscoverBrowseSavedState,
  type KnowledgeDiscoverPlanetName,
  type KnowledgeDiscoverPlanetProfile,
  type KnowledgeDiscoveryLens,
  type KnowledgeNavStyle,
  type KnowledgePresentationMode,
  type KnowledgeSeekerContextResponse,
  type KnowledgeSeekerFeedResponse,
  type KnowledgeSeekerLibraryDetailResponse,
  type KnowledgeSeekerLibrarySection,
  type KnowledgeSeekerTopicCard,
  type KnowledgeUserCollectionType,
  type KnowledgeSeekerVideoCard,
} from './discover/discoverTypes';

type SeekerUiLens = 'my_chart' | 'life_areas' | 'astrology';

function normalizeSeekerUiLens(raw: string | null | undefined): SeekerUiLens {
  const normalized = normalizeKnowledgeDiscoveryLens(raw);
  if (normalized === 'life_areas' || normalized === 'astrology') {
    return normalized;
  }
  return 'my_chart';
}

function makeFreshSeed(): string {
  return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function readStoredNavStylePref(): KnowledgeNavStyle | null {
  try {
    const raw = localStorage.getItem(DISCOVER_NAV_STYLE_PREF_KEY);
    if (raw === 'toggle' || raw === 'grid') return raw;
    const legacy = localStorage.getItem(DISCOVER_VIEW_MODE_PREF_KEY);
    if (legacy === 'grid') return 'grid';
  } catch {
    // ignore
  }
  return null;
}

function readStoredPresentationPref(): KnowledgePresentationMode | null {
  try {
    const raw = localStorage.getItem(DISCOVER_PRESENTATION_PREF_KEY);
    if (raw === 'feed' || raw === 'library') return raw;
    const legacy = localStorage.getItem(DISCOVER_VIEW_MODE_PREF_KEY);
    if (legacy === 'feed' || legacy === 'library') return legacy;
  } catch {
    // ignore
  }
  return null;
}

function readSavedBrowseState(): DiscoverBrowseSavedState | null {
  try {
    const raw = sessionStorage.getItem(DISCOVER_SAVED_STATE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DiscoverBrowseSavedState;
  } catch {
    return null;
  }
}

interface CachedFeedBucket {
  base: KnowledgeSeekerFeedResponse;
  extraFeedVideos: KnowledgeSeekerVideoCard[];
  hasMore: boolean;
  page: number;
}

function normalizeCollectionParam(raw: string | null): KnowledgeUserCollectionType | null {
  if (!raw) return null;
  const val = raw.trim().toLowerCase();
  if (val === 'watch_later') return 'watch_later';
  if (val === 'favourite' || val === 'favourites') return 'favourite';
  if (val === 'watched') return 'watched';
  return null;
}

function resolveCollectionFromParams(params: URLSearchParams): KnowledgeUserCollectionType | null {
  const directCol = normalizeCollectionParam(params.get('collection'));
  if (directCol) return directCol;
  if (params.get('drawer') === 'collections') {
    return normalizeCollectionParam(params.get('tab')) || 'watch_later';
  }
  return null;
}

const DiscoverVideosPage: React.FC = () => {
  const { appUser, isPreviewMode, getAccessToken } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const navigate = useNavigate();
  const { slug: routeLibrarySlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const savedState = useMemo(() => readSavedBrowseState(), []);
  const savedNavPref = useMemo(() => readStoredNavStylePref(), []);
  const savedPresPref = useMemo(() => readStoredPresentationPref(), []);

  const [contextData, setContextData] = useState<KnowledgeSeekerContextResponse | null>(null);
  const contextDataRef = useRef<KnowledgeSeekerContextResponse | null>(null);
  contextDataRef.current = contextData;
  const [profileId, setProfileId] = useState<string | null>(() => {
    const urlProf = searchParams.get('profileId');
    if (urlProf) return urlProf;
    if (activeProfileCtx?.activeProfileId) return activeProfileCtx.activeProfileId;
    if (savedState?.profileId) return savedState.profileId;
    try {
      return localStorage.getItem(DISCOVER_ACTIVE_PROFILE_KEY);
    } catch {
      return null;
    }
  });

  const [lens, setLens] = useState<SeekerUiLens>(() => {
    const urlLens = searchParams.get('lens');
    if (urlLens) {
      return normalizeSeekerUiLens(urlLens);
    }
    if (savedState?.lens) {
      return normalizeSeekerUiLens(savedState.lens);
    }
    return 'my_chart';
  });

  const [activeCategory, setActiveCategory] = useState<string>(() => {
    const urlCat = searchParams.get('category');
    if (urlCat) return urlCat;
    if (savedState?.activeCategory) return savedState.activeCategory;
    return lens === 'life_areas' ? 'about_me' : 'all';
  });

  const [activeSubcategory, setActiveSubcategory] = useState<string>(() => {
    const urlSub = searchParams.get('subcategory');
    if (urlSub) return urlSub;
    if (savedState?.activeSubcategory) return savedState.activeSubcategory;
    return 'all';
  });

  const [activeTopicSlug, setActiveTopicSlug] = useState<string | null>(() => {
    const urlTopic = searchParams.get('topic');
    if (urlTopic) return urlTopic;
    // When directed to a broader category/subcategory without an explicit topic param,
    // always default to "All Topics" (null) rather than reusing a stale topic from savedState.
    if (searchParams.get('category') || searchParams.get('subcategory')) {
      return null;
    }
    return savedState?.activeTopicSlug || null;
  });

  const [snapshotPlanet, setSnapshotPlanet] = useState<KnowledgeDiscoverPlanetName>(
    () => savedState?.snapshotPlanet || 'Sun'
  );
  const [filterBySelectedPlanet, setFilterBySelectedPlanet] = useState<boolean>(
    () =>
      Boolean(
        savedState?.filterBySelectedPlanet &&
          (searchParams.get('category') || savedState?.activeCategory) === 'planets'
      )
  );

  const [navStyle, setNavStyle] = useState<KnowledgeNavStyle>(() => {
    if (savedState?.navStyle) return savedState.navStyle;
    if (savedState?.viewMode === 'grid') return 'grid';
    if (savedNavPref) return savedNavPref;
    return 'toggle';
  });

  const [presentationMode, setPresentationMode] = useState<KnowledgePresentationMode>(() => {
    if (savedState?.presentationMode) return savedState.presentationMode;
    if (savedState?.viewMode === 'feed' || savedState?.viewMode === 'library') {
      return savedState.viewMode;
    }
    if (savedPresPref) return savedPresPref;
    return lens === 'astrology' ? 'library' : 'feed';
  });

  const [searchInput, setSearchInput] = useState<string>(() => savedState?.searchQuery || '');
  const [debouncedSearch, setDebouncedSearch] = useState<string>(() => savedState?.searchQuery || '');
  const [showSearchBar, setShowSearchBar] = useState<boolean>(() => Boolean(savedState?.searchQuery));
  const [seed, setSeed] = useState<string>(() => savedState?.seed || makeFreshSeed());

  // Base feed state + instant in-memory cache keyed by (mode, profileId, lens, debouncedSearch, seed)
  const feedCacheRef = useRef<Map<string, CachedFeedBucket>>(new Map());
  const [baseFeedData, setBaseFeedData] = useState<KnowledgeSeekerFeedResponse | null>(null);
  const baseFeedDataRef = useRef<KnowledgeSeekerFeedResponse | null>(null);
  baseFeedDataRef.current = baseFeedData;
  const [extraFeedVideos, setExtraFeedVideos] = useState<KnowledgeSeekerVideoCard[]>([]);
  const [baseHasMore, setBaseHasMore] = useState<boolean>(false);
  const [basePage, setBasePage] = useState<number>(1);
  const [focusedLibraryDetail, setFocusedLibraryDetail] =
    useState<KnowledgeSeekerLibraryDetailResponse | null>(null);
  // Strictly keyed by `profile.id` so switching profiles never leaks Profile A's placements onto Profile B
  const [planetProfilesByProfile, setPlanetProfilesByProfile] = useState<
    Record<string, KnowledgeDiscoverPlanetProfile[]>
  >({});

  const [loadingContext, setLoadingContext] = useState<boolean>(
    Boolean(routeLibrarySlug) && !isPreviewMode
  );
  const [contextBootstrapped, setContextBootstrapped] = useState<boolean>(
    () => isPreviewMode || Boolean(profileId) || !routeLibrarySlug
  );
  const [loadingFeed, setLoadingFeed] = useState<boolean>(!isPreviewMode);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Utility Popovers & Drawers
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [savingLanguage, setSavingLanguage] = useState(false);
  const [showCollectionsDrawer, setShowCollectionsDrawer] = useState<boolean>(() =>
    Boolean(resolveCollectionFromParams(searchParams))
  );
  const [activeCollectionTab, setActiveCollectionTab] = useState<KnowledgeUserCollectionType>(
    () => resolveCollectionFromParams(searchParams) || 'watch_later'
  );
  const [collectionVideos, setCollectionVideos] = useState<KnowledgeSeekerVideoCard[]>([]);
  const [loadingCollections, setLoadingCollections] = useState(false);

  const [inspectTarget, setInspectTarget] = useState<KnowledgeSeekerVideoCard | null>(null);
  const [previewLoginPrompt, setPreviewLoginPrompt] = useState<string | null>(null);
  const [showPreviewSampleBanner, setShowPreviewSampleBanner] = useState<boolean>(true);
  const [previewLiveCatalog, setPreviewLiveCatalog] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Mobile viewport detection for presentation derivation (<768px matches Tailwind md: breakpoint)
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  // Mobile sticky nav scroll-down collapse / scroll-up reveal
  const [mobileNavHidden, setMobileNavHidden] = useState(false);
  const rootContainerRef = useRef<HTMLDivElement | null>(null);
  const lensTablistRef = useRef<HTMLDivElement | null>(null);
  const planetGalleryAnchorRef = useRef<HTMLDivElement | null>(null);
  const planetSnapshotAnchorRef = useRef<HTMLDivElement | null>(null);
  const lastScrollYRef = useRef<number>(0);
  const restoredScrollRef = useRef<boolean>(false);
  const profileIdRef = useRef<string | null>(profileId);
  profileIdRef.current = profileId;

  const baseCacheKey = `${isPreviewMode ? 'preview' : 'auth'}::${
    profileId || 'default'
  }::${lens}::${debouncedSearch}::${seed}`;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // React to URL query param changes triggered by global sidebar navigation & Back/Forward history
  const urlQueryKey = searchParams.toString();
  const lastSyncedSearchRef = useRef<string>(urlQueryKey);
  useEffect(() => {
    if (urlQueryKey === lastSyncedSearchRef.current) return;
    lastSyncedSearchRef.current = urlQueryKey;
    const urlLens = searchParams.get('lens');
    const urlCat = searchParams.get('category');
    const urlSub = searchParams.get('subcategory');
    const urlTopic = searchParams.get('topic');
    const urlCol = resolveCollectionFromParams(searchParams);
    const urlProf = searchParams.get('profileId');
    if (urlProf && urlProf !== profileIdRef.current) {
      setProfileId(urlProf);
      setFilterBySelectedPlanet(false);
    }
    if (urlLens) {
      const normalized = normalizeSeekerUiLens(urlLens);
      const nextCat = urlCat || (normalized === 'life_areas' ? 'about_me' : 'all');
      setLens(normalized);
      setActiveCategory(nextCat);
      setActiveSubcategory(urlSub || 'all');
      setActiveTopicSlug(urlTopic || null);
      if (normalized !== 'my_chart' || nextCat !== 'planets') {
        setFilterBySelectedPlanet(false);
      }
    } else if (urlCat) {
      setActiveCategory(urlCat);
      setActiveSubcategory(urlSub || 'all');
      setActiveTopicSlug(urlTopic || null);
      if (urlCat !== 'planets') {
        setFilterBySelectedPlanet(false);
      }
    } else if (urlTopic) {
      if (urlSub) setActiveSubcategory(urlSub);
      setActiveTopicSlug(urlTopic);
    } else if (!urlCol && !urlProf) {
      setLens('my_chart');
      setActiveCategory('all');
      setActiveSubcategory('all');
      setActiveTopicSlug(null);
      setFilterBySelectedPlanet(false);
    }
    if (urlCol) {
      setActiveCollectionTab(urlCol);
      setShowCollectionsDrawer(true);
    } else {
      setShowCollectionsDrawer(false);
    }
  }, [urlQueryKey, searchParams]);

  // Sync with shared ActiveProfileContext when sidebar profile switcher changes
  useEffect(() => {
    const sharedId = activeProfileCtx?.activeProfileId;
    if (!sharedId || sharedId === profileIdRef.current) return;
    setProfileId(sharedId);
    setActiveTopicSlug(null);
    setFilterBySelectedPlanet(false);
    setSnapshotPlanet('Sun');
    try {
      localStorage.setItem(DISCOVER_ACTIVE_PROFILE_KEY, sharedId);
    } catch {
      // ignore
    }
  }, [activeProfileCtx?.activeProfileId]);

  const closeCollectionsDrawer = useCallback(() => {
    setShowCollectionsDrawer(false);
    if (searchParams.has('collection') || searchParams.get('drawer') === 'collections') {
      const next = new URLSearchParams(searchParams);
      next.delete('collection');
      if (next.get('drawer') === 'collections') {
        next.delete('drawer');
        next.delete('tab');
      }
      lastSyncedSearchRef.current = next.toString();
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Note: /app/videos/library/:slug renders focusedLibraryDetail independently of navStyle & presentationMode
  // so user preferences (Grid/Toggle, Feed/By Library) are never overwritten during focused drill-down.

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Track mobile (<768px) viewport without overwriting saved desktop presentation preferences
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const updateViewport = () => {
      const mobile = mq.matches;
      setIsMobileViewport(mobile);
      if (!mobile) {
        setMobileNavHidden(false);
      }
    };
    updateViewport();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', updateViewport);
      return () => mq.removeEventListener('change', updateViewport);
    }
    mq.addListener(updateViewport);
    return () => mq.removeListener(updateViewport);
  }, []);

  // Mobile sticky nav auto-hide on scroll down, reveal on scroll up (rAF-throttled, overscroll-safe)
  useEffect(() => {
    const getScrollContainer = (): HTMLElement | null =>
      rootContainerRef.current?.closest('.md\\:overflow-y-auto') as HTMLElement | null;

    let rafId: number | null = null;
    let pendingTop = 0;

    const flushScroll = () => {
      rafId = null;
      if (window.innerWidth >= 768) {
        setMobileNavHidden(false);
        return;
      }
      const currentTop = Math.max(0, pendingTop);
      const delta = currentTop - lastScrollYRef.current;
      if (currentTop < 72) {
        setMobileNavHidden(false);
      } else if (delta > 12) {
        setMobileNavHidden(true);
      } else if (delta < -8) {
        setMobileNavHidden(false);
      }
      lastScrollYRef.current = currentTop;
    };

    const scheduleScrollCheck = (rawTop: number) => {
      pendingTop = rawTop;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flushScroll);
      }
    };

    const onWindowScroll = () => scheduleScrollCheck(window.scrollY || 0);
    const scrollEl = getScrollContainer();
    const onElScroll = () => scheduleScrollCheck(scrollEl?.scrollTop || 0);

    window.addEventListener('scroll', onWindowScroll, { passive: true });
    scrollEl?.addEventListener('scroll', onElScroll, { passive: true });
    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', onWindowScroll);
      scrollEl?.removeEventListener('scroll', onElScroll);
    };
  }, []);

  // Load initial user context once per auth mode (or public live preview context)
  // Does NOT depend on `profileId` so resolving default activeProfileId never triggers duplicate /context calls.
  const loadContext = useCallback(async () => {
    const currentProfileId = profileIdRef.current;

    if (isPreviewMode) {
      setLoadingContext(true);
      try {
        const body = await safeFetchJson<
          KnowledgeSeekerContextResponse & { live?: boolean }
        >('/api/public/knowledge/context');
        if (body?.live === true) {
          setContextData(body);
          setPreviewLiveCatalog(true);
          if (body.activeProfileId && body.activeProfileId !== currentProfileId) {
            setProfileId(body.activeProfileId);
          }
          setLoadingContext(false);
          setContextBootstrapped(true);
          return;
        }
      } catch {
        // Fallback cleanly to local preview fixtures
      }
      const previewCtx = buildPreviewDiscoverContext();
      setContextData(previewCtx);
      setPreviewLiveCatalog(false);
      if (previewCtx.activeProfileId && previewCtx.activeProfileId !== currentProfileId) {
        setProfileId(previewCtx.activeProfileId);
      }
      setLoadingContext(false);
      setContextBootstrapped(true);
      return;
    }

    const authProfileId =
      currentProfileId && !currentProfileId.startsWith('preview-')
        ? currentProfileId
        : null;
    if (!authProfileId) {
      setContextBootstrapped(false);
    }
    setLoadingContext(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        setLoadingContext(false);
        return;
      }
      const qs = authProfileId ? `?profileId=${encodeURIComponent(authProfileId)}` : '';
      let data: KnowledgeSeekerContextResponse;
      try {
        data = await safeFetchJson<KnowledgeSeekerContextResponse>(
          `/api/knowledge/context${qs}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message : '';
        if (authProfileId && msg.includes('PROFILE_FORBIDDEN')) {
          try {
            localStorage.removeItem(DISCOVER_ACTIVE_PROFILE_KEY);
          } catch {
            // ignore
          }
          lastFetchedBaseKeyRef.current = null;
          setProfileId(null);
          data = await safeFetchJson<KnowledgeSeekerContextResponse>(
            '/api/knowledge/context',
            { headers: { Authorization: `Bearer ${token}` } }
          );
        } else {
          throw firstErr;
        }
      }
      setErrorMsg(null);
      setContextData(data);
      if (data.activeProfileId && data.activeProfileId !== profileIdRef.current) {
        setProfileId(data.activeProfileId);
        try {
          localStorage.setItem(DISCOVER_ACTIVE_PROFILE_KEY, data.activeProfileId);
        } catch {
          // ignore
        }
      } else if (!data.activeProfileId && profileIdRef.current) {
        setProfileId(null);
        try {
          localStorage.removeItem(DISCOVER_ACTIVE_PROFILE_KEY);
        } catch {
          // ignore
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : FRIENDLY_VIDEO_FETCH_ERROR);
    } finally {
      setLoadingContext(false);
      setContextBootstrapped(true);
    }
  }, [getAccessToken, isPreviewMode]);

  useEffect(() => {
    if (routeLibrarySlug && !contextDataRef.current) {
      void loadContext();
    }
  }, [loadContext, routeLibrarySlug]);

  // Load base feed (cached per profile/lens/search/seed with includeAllMatched=true) or focused library detail
  const loadBaseFeedOrLibrary = useCallback(
    async (opts?: { targetPage?: number; append?: boolean; bypassCache?: boolean }) => {
      const targetPage = opts?.targetPage ?? 1;
      const append = Boolean(opts?.append);
      const bypassCache = Boolean(opts?.bypassCache);

      // Instant in-memory cache hit for page 1 browse/lens switching
      if (!routeLibrarySlug && !append && !bypassCache) {
        const cached = feedCacheRef.current.get(baseCacheKey);
        if (cached) {
          setFocusedLibraryDetail(null);
          setBaseFeedData(cached.base);
          setExtraFeedVideos(cached.extraFeedVideos);
          setBaseHasMore(cached.hasMore);
          setBasePage(cached.page);
          setErrorMsg(null);
          setLoadingFeed(false);
          setLoadingMore(false);
          return;
        }
      }

      const needContext = !routeLibrarySlug && !append && !contextDataRef.current;

      if (isPreviewMode) {
        if (append) setLoadingMore(true);
        else setLoadingFeed(true);
        setErrorMsg(null);

        try {
          if (routeLibrarySlug) {
            const body = await safeFetchJson<
              KnowledgeSeekerLibraryDetailResponse & { live?: boolean }
            >(`/api/public/knowledge/library/${encodeURIComponent(routeLibrarySlug)}`);
            if (body?.live === true && body.library) {
              setFocusedLibraryDetail(body);
              setPreviewLiveCatalog(true);
              setLoadingFeed(false);
              setLoadingMore(false);
              return;
            }
          } else {
            const params = new URLSearchParams();
            params.set('lens', lens);
            params.set('category', 'all');
            if (append) {
              params.set('feedOnly', '1');
            } else {
              params.set('includeAllMatched', 'true');
            }
            if (needContext) {
              params.set('includeContext', '1');
            }
            params.set('viewMode', presentationMode);
            if (debouncedSearch) params.set('search', debouncedSearch);
            params.set('seed', seed);
            params.set('page', String(targetPage));
            params.set('limit', '24');

            const body = await safeFetchJson<
              KnowledgeSeekerFeedResponse & { live?: boolean }
            >(`/api/public/knowledge/feed?${params.toString()}`);
            if (body?.live === true) {
              setFocusedLibraryDetail(null);
              setPreviewLiveCatalog(true);
              if (body.context) {
                setContextData(body.context);
                contextDataRef.current = body.context;
              }
              if (append) {
                const prevBucket = feedCacheRef.current.get(baseCacheKey);
                const prevAll =
                  prevBucket?.extraFeedVideos && prevBucket.extraFeedVideos.length > 0
                    ? prevBucket.extraFeedVideos
                    : prevBucket?.base.feedVideos || baseFeedDataRef.current?.feedVideos || [];
                const seen = new Set(prevAll.map((v) => v.id));
                const nextAll = [...prevAll, ...body.feedVideos.filter((v) => !seen.has(v.id))];
                const basePayload = prevBucket?.base || baseFeedDataRef.current || body;
                const nextBucket: CachedFeedBucket = {
                  base: basePayload,
                  extraFeedVideos: nextAll,
                  hasMore: body.hasMoreFeed,
                  page: targetPage,
                };
                feedCacheRef.current.set(baseCacheKey, nextBucket);
                setExtraFeedVideos(nextAll);
                setBaseHasMore(body.hasMoreFeed);
                setBasePage(targetPage);
              } else {
                const resolvedProfileId =
                  body.context?.activeProfileId ?? body.profile?.id ?? profileIdRef.current ?? null;
                const resolvedBaseKey = `preview::${
                  resolvedProfileId || 'default'
                }::${lens}::${debouncedSearch}::${seed}`;
                const nextBucket: CachedFeedBucket = {
                  base: body,
                  extraFeedVideos: body.feedVideos,
                  hasMore: body.hasMoreFeed,
                  page: 1,
                };
                feedCacheRef.current.set(resolvedBaseKey, nextBucket);
                if (resolvedBaseKey !== baseCacheKey) {
                  feedCacheRef.current.set(baseCacheKey, nextBucket);
                }
                if (resolvedProfileId && resolvedProfileId !== profileIdRef.current) {
                  lastFetchedBaseKeyRef.current = resolvedBaseKey;
                  profileIdRef.current = resolvedProfileId;
                  setProfileId(resolvedProfileId);
                }
                setBaseFeedData(body);
                setExtraFeedVideos(body.feedVideos);
                setBaseHasMore(body.hasMoreFeed);
                setBasePage(1);
              }
              setLoadingFeed(false);
              setLoadingMore(false);
              return;
            }
          }
        } catch {
          // Fall through cleanly to offline fixtures
        }

        setPreviewLiveCatalog(false);
        if (!contextDataRef.current) {
          const previewCtx = buildPreviewDiscoverContext();
          setContextData(previewCtx);
          contextDataRef.current = previewCtx;
          if (previewCtx.activeProfileId && !profileIdRef.current) {
            const resolvedBaseKey = `preview::${previewCtx.activeProfileId}::${lens}::${debouncedSearch}::${seed}`;
            lastFetchedBaseKeyRef.current = resolvedBaseKey;
            profileIdRef.current = previewCtx.activeProfileId;
            setProfileId(previewCtx.activeProfileId);
          }
        }
        if (routeLibrarySlug) {
          const detail = buildPreviewDiscoverLibraryDetail(routeLibrarySlug, lens);
          setFocusedLibraryDetail(detail);
        } else {
          setFocusedLibraryDetail(null);
          const previewBase = buildPreviewDiscoverFeed({
            lens,
            activeCategory: 'all',
            activeTopicSlug: null,
            viewMode: presentationMode,
            searchQuery: debouncedSearch,
            seed,
          });
          feedCacheRef.current.set(baseCacheKey, {
            base: previewBase,
            extraFeedVideos: previewBase.feedVideos,
            hasMore: false,
            page: 1,
          });
          setBaseFeedData(previewBase);
          setExtraFeedVideos(previewBase.feedVideos);
          setBaseHasMore(false);
          setBasePage(1);
        }
        setLoadingFeed(false);
        setLoadingMore(false);
        return;
      }

      if (append) setLoadingMore(true);
      else setLoadingFeed(true);
      setErrorMsg(null);

      try {
        const token = await getAccessToken();
        if (!token) return;

        if (routeLibrarySlug) {
          const qs = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
          const body = await safeFetchJson<KnowledgeSeekerLibraryDetailResponse>(
            `/api/knowledge/library/${encodeURIComponent(routeLibrarySlug)}${qs}`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          setFocusedLibraryDetail(body);
        } else {
          setFocusedLibraryDetail(null);
          const params = new URLSearchParams();
          const authProfileId =
            profileId && !profileId.startsWith('preview-') ? profileId : null;
          if (authProfileId) params.set('profileId', authProfileId);
          params.set('lens', lens);
          params.set('category', 'all');
          if (append) {
            params.set('feedOnly', '1');
          } else {
            params.set('includeAllMatched', 'true');
          }
          if (needContext) {
            params.set('includeContext', '1');
          }
          params.set('viewMode', presentationMode);
          if (debouncedSearch) params.set('search', debouncedSearch);
          params.set('seed', seed);
          params.set('page', String(targetPage));
          params.set('limit', '24');

          let body: KnowledgeSeekerFeedResponse;
          try {
            body = await safeFetchJson<KnowledgeSeekerFeedResponse>(
              `/api/knowledge/feed?${params.toString()}`,
              { headers: { Authorization: `Bearer ${token}` } }
            );
          } catch (firstErr) {
            const msg = firstErr instanceof Error ? firstErr.message : '';
            if (authProfileId && msg.includes('PROFILE_FORBIDDEN')) {
              try {
                localStorage.removeItem(DISCOVER_ACTIVE_PROFILE_KEY);
              } catch {
                // ignore
              }
              profileIdRef.current = null;
              setProfileId(null);
              params.delete('profileId');
              body = await safeFetchJson<KnowledgeSeekerFeedResponse>(
                `/api/knowledge/feed?${params.toString()}`,
                { headers: { Authorization: `Bearer ${token}` } }
              );
            } else {
              throw firstErr;
            }
          }

          if (body.context) {
            setContextData(body.context);
            contextDataRef.current = body.context;
          }

          if (append) {
            const prevBucket = feedCacheRef.current.get(baseCacheKey);
            const prevAll =
              prevBucket?.extraFeedVideos && prevBucket.extraFeedVideos.length > 0
                ? prevBucket.extraFeedVideos
                : prevBucket?.base.feedVideos || baseFeedDataRef.current?.feedVideos || [];
            const seen = new Set(prevAll.map((v) => v.id));
            const nextAll = [...prevAll, ...body.feedVideos.filter((v) => !seen.has(v.id))];
            const basePayload = prevBucket?.base || baseFeedDataRef.current || body;
            feedCacheRef.current.set(baseCacheKey, {
              base: basePayload,
              extraFeedVideos: nextAll,
              hasMore: body.hasMoreFeed,
              page: targetPage,
            });
            setExtraFeedVideos(nextAll);
            setBaseHasMore(body.hasMoreFeed);
            setBasePage(targetPage);
          } else {
            const resolvedProfileId =
              body.context?.activeProfileId ?? body.profile?.id ?? null;
            const resolvedBaseKey = `auth::${
              resolvedProfileId || 'default'
            }::${lens}::${debouncedSearch}::${seed}`;
            const nextBucket: CachedFeedBucket = {
              base: body,
              extraFeedVideos: body.feedVideos,
              hasMore: body.hasMoreFeed,
              page: 1,
            };
            feedCacheRef.current.set(resolvedBaseKey, nextBucket);
            if (resolvedBaseKey !== baseCacheKey) {
              feedCacheRef.current.set(baseCacheKey, nextBucket);
            }
            if (resolvedProfileId && resolvedProfileId !== profileIdRef.current) {
              lastFetchedBaseKeyRef.current = resolvedBaseKey;
              profileIdRef.current = resolvedProfileId;
              setProfileId(resolvedProfileId);
              try {
                localStorage.setItem(DISCOVER_ACTIVE_PROFILE_KEY, resolvedProfileId);
              } catch {
                // ignore
              }
            } else if (!resolvedProfileId && profileIdRef.current) {
              lastFetchedBaseKeyRef.current = resolvedBaseKey;
              profileIdRef.current = null;
              setProfileId(null);
              try {
                localStorage.removeItem(DISCOVER_ACTIVE_PROFILE_KEY);
              } catch {
                // ignore
              }
            }
            setBaseFeedData(body);
            setExtraFeedVideos(body.feedVideos);
            setBaseHasMore(body.hasMoreFeed);
            setBasePage(1);
          }
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : FRIENDLY_VIDEO_FETCH_ERROR);
      } finally {
        setLoadingFeed(false);
        setLoadingMore(false);
        setLoadingContext(false);
        setContextBootstrapped(true);
      }
    },
    [
      baseCacheKey,
      debouncedSearch,
      getAccessToken,
      isPreviewMode,
      lens,
      presentationMode,
      profileId,
      routeLibrarySlug,
      seed,
    ]
  );

  // Trigger fetch only after context bootstrap resolves default profile (when profileId started null)
  // and only when base key dimensions or routeLibrarySlug change (NOT on category/topic/navStyle/presentationMode)
  const lastFetchedBaseKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!contextBootstrapped) return;
    const fetchSig = routeLibrarySlug
      ? `lib::${routeLibrarySlug}::${profileId || 'default'}::${isPreviewMode ? 'preview' : 'auth'}`
      : baseCacheKey;
    if (lastFetchedBaseKeyRef.current === fetchSig) return;
    lastFetchedBaseKeyRef.current = fetchSig;
    void loadBaseFeedOrLibrary({ targetPage: 1, append: false });
  }, [baseCacheKey, contextBootstrapped, isPreviewMode, loadBaseFeedOrLibrary, profileId, routeLibrarySlug]);

  const unfilteredPlanetsFeed = useMemo<KnowledgeSeekerFeedResponse | null>(() => {
    if (!baseFeedData || lens !== 'my_chart' || activeCategory !== 'planets') {
      return null;
    }
    return deriveFilteredDiscoveryView(baseFeedData, {
      activeCategory: 'planets',
      activeSubcategory: 'all',
      activeTopicSlug: null,
      extraFeedVideos,
    });
  }, [activeCategory, baseFeedData, extraFeedVideos, lens]);

  const activeSnapshotProfile = useMemo<KnowledgeDiscoverPlanetProfile | null>(() => {
    const list = baseFeedData?.planetProfiles || [];
    if (list.length === 0) return null;
    return list.find((p) => p.planet === snapshotPlanet) || list[0] || null;
  }, [baseFeedData?.planetProfiles, snapshotPlanet]);

  // Synchronously derive filtered categories, Row 2 subcategories/topics, topic cards, library sections, and feed videos from cached base payload
  const derivedFeed = useMemo<KnowledgeSeekerFeedResponse | null>(() => {
    if (!baseFeedData) return null;
    const effectiveSubcategory = lens === 'astrology' ? activeSubcategory : 'all';
    let filtered = deriveFilteredDiscoveryView(baseFeedData, {
      activeCategory,
      activeSubcategory: effectiveSubcategory,
      activeTopicSlug,
      extraFeedVideos,
    });

    // If a user clicked a cross-link from PlanetSnapshotCard (e.g. D9/D10 or general condition)
    // whose primary category lies outside 'planets', display its focused topic gallery while keeping activeCategory === 'planets'.
    if (
      lens === 'my_chart' &&
      activeCategory === 'planets' &&
      activeTopicSlug &&
      filtered.librarySections.length === 0 &&
      baseFeedData.librarySections.some((s) => s.slug === activeTopicSlug)
    ) {
      const topicFallback = deriveFilteredDiscoveryView(baseFeedData, {
        activeCategory: 'all',
        activeSubcategory: 'all',
        activeTopicSlug,
        extraFeedVideos,
      });
      filtered = {
        ...topicFallback,
        activeCategory: 'planets',
        topics: unfilteredPlanetsFeed?.topics || filtered.topics,
      };
    }

    if (lens === 'my_chart' && activeCategory === 'planets' && filterBySelectedPlanet) {
      filtered = filterDiscoverFeedByPlanet(filtered, snapshotPlanet, activeSnapshotProfile);
    }

    if (
      activeCategory === 'all' &&
      effectiveSubcategory === 'all' &&
      !activeTopicSlug &&
      !filterBySelectedPlanet
    ) {
      return {
        ...filtered,
        hasMoreFeed: baseHasMore,
      };
    }
    return filtered;
  }, [
    activeCategory,
    activeSnapshotProfile,
    activeSubcategory,
    activeTopicSlug,
    baseFeedData,
    baseHasMore,
    extraFeedVideos,
    filterBySelectedPlanet,
    lens,
    snapshotPlanet,
    unfilteredPlanetsFeed?.topics,
  ]);

  const orderedCategories = useMemo(
    () => orderDiscoveryCategories(lens, derivedFeed?.categories || []),
    [derivedFeed?.categories, lens]
  );

  const selectedCosmicCategory = useMemo(
    () =>
      lens === 'astrology' && activeCategory !== 'all'
        ? orderedCategories.find((c) => c.key === activeCategory) || null
        : null,
    [activeCategory, lens, orderedCategories]
  );

  const cosmicSubcategories = useMemo(
    () => selectedCosmicCategory?.subcategories || [],
    [selectedCosmicCategory]
  );

  const selectedCosmicSubcategory = useMemo(
    () =>
      lens === 'astrology' && activeSubcategory !== 'all'
        ? cosmicSubcategories.find((s) => s.key === activeSubcategory) || null
        : null,
    [activeSubcategory, cosmicSubcategories, lens]
  );

  // Ensure category/subcategory/topic fall back cleanly when active filter isn't present or active search narrows away the selection
  useEffect(() => {
    if (!derivedFeed || orderedCategories.length === 0) return;
    const exists = orderedCategories.some((c) => c.key === activeCategory);
    if (!exists) {
      const preferred =
        !debouncedSearch &&
        lens === 'life_areas' &&
        orderedCategories.some((c) => c.key === 'about_me')
          ? 'about_me'
          : orderedCategories[0]?.key || 'all';
      setActiveCategory(preferred);
      setActiveSubcategory('all');
      setActiveTopicSlug(null);
      setFilterBySelectedPlanet(false);
      return;
    }
    if (
      lens === 'astrology' &&
      activeSubcategory !== 'all' &&
      !cosmicSubcategories.some((s) => s.key === activeSubcategory)
    ) {
      setActiveSubcategory('all');
      setActiveTopicSlug(null);
      return;
    }
    if (activeTopicSlug && baseFeedData) {
      const topicInCategory = derivedFeed.topics.some((t) => t.slug === activeTopicSlug);
      const isIntentionalCrossLink =
        lens === 'my_chart' &&
        activeCategory === 'planets' &&
        baseFeedData.librarySections.some((s) => s.slug === activeTopicSlug);
      if (!topicInCategory && !isIntentionalCrossLink) {
        setActiveTopicSlug(null);
        return;
      }
      if (
        !debouncedSearch &&
        derivedFeed.feedVideos.length === 0 &&
        derivedFeed.librarySections.length === 0 &&
        derivedFeed.topics.length > 0
      ) {
        const allTopicsView = deriveFilteredDiscoveryView(baseFeedData, {
          activeCategory,
          activeSubcategory: lens === 'astrology' ? activeSubcategory : 'all',
          activeTopicSlug: null,
          extraFeedVideos,
        });
        if (allTopicsView.feedVideos.length > 0 || allTopicsView.librarySections.length > 0) {
          setActiveTopicSlug(null);
        }
      }
    }
  }, [
    activeCategory,
    activeSubcategory,
    activeTopicSlug,
    baseFeedData,
    cosmicSubcategories,
    debouncedSearch,
    derivedFeed,
    extraFeedVideos,
    lens,
    orderedCategories,
  ]);

  // Restore scroll position once data loads after returning from Watch View
  useEffect(() => {
    if (restoredScrollRef.current || loadingFeed || loadingContext) return;
    if (savedState && typeof savedState.scrollTop === 'number' && savedState.scrollTop > 0) {
      restoredScrollRef.current = true;
      const targetTop = savedState.scrollTop;
      const scrollEl = rootContainerRef.current?.closest('.md\\:overflow-y-auto') as HTMLElement | null;
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (window.innerWidth >= 768 && scrollEl) {
            scrollEl.scrollTop = targetTop;
          } else {
            window.scrollTo({ top: targetTop, behavior: 'auto' });
          }
          try {
            sessionStorage.removeItem(DISCOVER_SAVED_STATE_KEY);
          } catch {
            // ignore
          }
        });
      });
    } else {
      restoredScrollRef.current = true;
    }
  }, [loadingContext, loadingFeed, savedState]);

  const persistCurrentBrowseState = useCallback(() => {
    const scrollEl = rootContainerRef.current?.closest('.md\\:overflow-y-auto') as HTMLElement | null;
    const scrollTop =
      window.innerWidth >= 768 && scrollEl ? scrollEl.scrollTop : window.scrollY || 0;
    const payload: DiscoverBrowseSavedState = {
      profileId,
      lens,
      activeCategory,
      activeSubcategory,
      activeTopicSlug,
      snapshotPlanet,
      filterBySelectedPlanet,
      libraryRouteSlug: routeLibrarySlug || null,
      viewMode: navStyle === 'grid' ? 'grid' : presentationMode,
      navStyle,
      presentationMode,
      searchQuery: searchInput,
      seed,
      scrollTop,
    };
    try {
      sessionStorage.setItem(DISCOVER_SAVED_STATE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [
    activeCategory,
    activeSubcategory,
    activeTopicSlug,
    filterBySelectedPlanet,
    lens,
    navStyle,
    presentationMode,
    profileId,
    routeLibrarySlug,
    searchInput,
    seed,
    snapshotPlanet,
  ]);

  const openVideoWatchPage = useCallback(
    (video: KnowledgeSeekerVideoCard) => {
      persistCurrentBrowseState();
      const qs = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
      navigate(`/app/videos/watch/${encodeURIComponent(video.id)}${qs}`);
    },
    [navigate, persistCurrentBrowseState, profileId]
  );

  const handleSelectProfile = (nextId: string) => {
    setProfileId(nextId);
    setActiveTopicSlug(null);
    setFilterBySelectedPlanet(false);
    setSnapshotPlanet('Sun');
    activeProfileCtx?.setActiveProfileId(nextId);
    try {
      localStorage.setItem(DISCOVER_ACTIVE_PROFILE_KEY, nextId);
    } catch {
      // ignore
    }
    if (routeLibrarySlug) {
      navigate(
        `/app/videos/library/${encodeURIComponent(routeLibrarySlug)}?profileId=${encodeURIComponent(nextId)}`
      );
    }
  };

  const handleSelectLens = (nextLens: SeekerUiLens) => {
    if (routeLibrarySlug) {
      navigate('/app/videos');
    }
    setLens(nextLens);
    setActiveCategory(nextLens === 'life_areas' ? 'about_me' : 'all');
    setActiveSubcategory('all');
    setActiveTopicSlug(null);
    setFilterBySelectedPlanet(false);
  };

  const handleSelectCategory = (nextCat: string) => {
    if (routeLibrarySlug) {
      navigate('/app/videos');
    }
    setActiveCategory(nextCat);
    setActiveSubcategory('all');
    setActiveTopicSlug(null);
    if (nextCat !== 'planets') {
      setFilterBySelectedPlanet(false);
    } else {
      setFilterBySelectedPlanet(false);
    }
  };

  const handleSelectSubcategory = (nextSub: string) => {
    if (routeLibrarySlug) {
      navigate('/app/videos');
    }
    setActiveSubcategory(nextSub);
    setActiveTopicSlug(null);
  };

  const handleSelectTopic = (nextTopicSlug: string | null) => {
    if (routeLibrarySlug) {
      navigate('/app/videos');
    }
    setActiveTopicSlug(nextTopicSlug);
  };

  const handleSelectSnapshotPlanet = (nextPlanet: KnowledgeDiscoverPlanetName) => {
    setSnapshotPlanet(nextPlanet);
    setFilterBySelectedPlanet(true);
    if (activeTopicSlug) {
      const nextProfile =
        (baseFeedData?.planetProfiles || []).find((p) => p.planet === nextPlanet) || null;
      const topicObj =
        baseFeedData?.topics.find((t) => t.slug === activeTopicSlug) ||
        unfilteredPlanetsFeed?.topics.find((t) => t.slug === activeTopicSlug);
      const cardObj = baseFeedData?.topicCards.find((c) => c.slug === activeTopicSlug);
      const matchesNewPlanet = topicObj
        ? entryMatchesSelectedPlanet(
            {
              slug: topicObj.slug,
              title: topicObj.title,
              shortTitle: topicObj.shortTitle,
              chartFactLabel: topicObj.chartFactLabel,
              category: topicObj.category,
              categoryKey: cardObj?.categoryKey,
            },
            nextPlanet,
            nextProfile
          )
        : false;
      if (!matchesNewPlanet) {
        setActiveTopicSlug(null);
      }
    }
  };

  const handleClearPlanetFilter = () => {
    setFilterBySelectedPlanet(false);
  };

  const handleSelectSnapshotCrossLinkTopic = (topicSlug: string) => {
    if (navStyle === 'grid') {
      handleExploreLibrary(topicSlug);
      return;
    }
    handleSelectTopic(topicSlug);
    window.requestAnimationFrame(() => {
      planetGalleryAnchorRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    });
  };

  const handleToggleNavStyle = (nextStyle: KnowledgeNavStyle) => {
    setNavStyle(nextStyle);
    try {
      localStorage.setItem(DISCOVER_NAV_STYLE_PREF_KEY, nextStyle);
    } catch {
      // ignore
    }
  };

  const handleTogglePresentation = (nextMode: KnowledgePresentationMode) => {
    setPresentationMode(nextMode);
    try {
      localStorage.setItem(DISCOVER_PRESENTATION_PREF_KEY, nextMode);
    } catch {
      // ignore
    }
  };

  const handleRefreshFeed = () => {
    const nextSeed = makeFreshSeed();
    setSeed(nextSeed);
    showToast('Refreshed with new chart discoveries');
  };

  const handleExploreLibrary = (librarySlug: string) => {
    persistCurrentBrowseState();
    const qs = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
    navigate(`/app/videos/library/${encodeURIComponent(librarySlug)}${qs}`);
  };

  const handleAskCouncil = (prompt: string) => {
    const params = new URLSearchParams();
    if (profileId) params.set('profileId', profileId);
    params.set('pillar', 'vedic');
    params.set('new', '1');
    params.set('prompt', prompt);
    navigate(`/app/chat?${params.toString()}`);
  };

  const handleShareVideo = (video: KnowledgeSeekerVideoCard) => {
    const shareUrl = `${window.location.origin}/app/videos/watch/${encodeURIComponent(video.id)}`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(shareUrl).then(() => {
        showToast('Video link copied to clipboard');
      });
    } else {
      showToast('Share URL ready in address bar');
    }
  };

  const handleInspectVideo = (video: KnowledgeSeekerVideoCard) => {
    if (!appUser?.is_admin || isPreviewMode) return;
    setInspectTarget(video);
  };

  const handleToggleCollection = async (
    videoId: string,
    collectionType: 'watch_later' | 'favourite',
    currentlyActive: boolean
  ) => {
    if (isPreviewMode) {
      setPreviewLoginPrompt('Sign in to save Watch Later & personalise across your charts');
      return;
    }
    const token = await getAccessToken();
    if (!token) return;

    const applyFlag = (list: KnowledgeSeekerVideoCard[]): KnowledgeSeekerVideoCard[] =>
      list.map((v) =>
        v.id !== videoId
          ? v
          : {
              ...v,
              isWatchLater: collectionType === 'watch_later' ? !currentlyActive : v.isWatchLater,
              isFavourite: collectionType === 'favourite' ? !currentlyActive : v.isFavourite,
            }
      );

    setExtraFeedVideos(applyFlag);
    setBaseFeedData((prev) => {
      if (!prev) return prev;
      const updated: KnowledgeSeekerFeedResponse = {
        ...prev,
        feedVideos: applyFlag(prev.feedVideos),
        librarySections: prev.librarySections.map((sec) => ({
          ...sec,
          videos: applyFlag(sec.videos),
          foundationalVideos: sec.foundationalVideos
            ? applyFlag(sec.foundationalVideos)
            : sec.foundationalVideos,
        })),
      };
      const existingBucket = feedCacheRef.current.get(baseCacheKey);
      if (existingBucket) {
        feedCacheRef.current.set(baseCacheKey, {
          ...existingBucket,
          base: updated,
          extraFeedVideos: applyFlag(existingBucket.extraFeedVideos),
        });
      }
      return updated;
    });
    setFocusedLibraryDetail((prev) =>
      prev
        ? {
            ...prev,
            library: {
              ...prev.library,
              videos: applyFlag(prev.library.videos),
              foundationalVideos: prev.library.foundationalVideos
                ? applyFlag(prev.library.foundationalVideos)
                : prev.library.foundationalVideos,
            },
          }
        : prev
    );
    setCollectionVideos((prev) =>
      currentlyActive && activeCollectionTab === collectionType
        ? prev.filter((v) => v.id !== videoId)
        : applyFlag(prev)
    );

    try {
      const res = currentlyActive
        ? await fetch(`/api/knowledge/collections/${encodeURIComponent(videoId)}/${collectionType}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          })
        : await fetch('/api/knowledge/collections', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ videoId, collectionType }),
          });

      if (!res.ok) throw new Error('Failed updating collection');

      setContextData((prev) => {
        if (!prev) return prev;
        const delta = currentlyActive ? -1 : 1;
        return {
          ...prev,
          collectionCounts: {
            ...prev.collectionCounts,
            watchLater:
              collectionType === 'watch_later'
                ? Math.max(0, prev.collectionCounts.watchLater + delta)
                : prev.collectionCounts.watchLater,
            favourite:
              collectionType === 'favourite'
                ? Math.max(0, prev.collectionCounts.favourite + delta)
                : prev.collectionCounts.favourite,
          },
        };
      });

      showToast(
        currentlyActive
          ? collectionType === 'watch_later'
            ? 'Removed from Watch Later'
            : 'Removed from Favourites'
          : collectionType === 'watch_later'
          ? 'Saved to Watch Later'
          : 'Added to Favourite Videos'
      );
    } catch {
      showToast('Could not update saved video status');
      feedCacheRef.current.delete(baseCacheKey);
      void loadBaseFeedOrLibrary({ targetPage: 1, append: false, bypassCache: true });
    }
  };

  const loadCollectionsList = useCallback(
    async (tab: KnowledgeUserCollectionType) => {
      if (isPreviewMode) return;
      setLoadingCollections(true);
      try {
        const token = await getAccessToken();
        if (!token) return;
        const body = await safeFetchJson<{ items?: KnowledgeSeekerVideoCard[] }>(
          `/api/knowledge/collections?type=${tab}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (Array.isArray(body.items)) {
          setCollectionVideos(body.items);
        }
      } catch {
        // ignore
      } finally {
        setLoadingCollections(false);
      }
    },
    [getAccessToken, isPreviewMode]
  );

  useEffect(() => {
    if (showCollectionsDrawer) {
      void loadCollectionsList(activeCollectionTab);
    }
  }, [activeCollectionTab, loadCollectionsList, showCollectionsDrawer]);

  const handleSavePreferredLanguage = async (lang: string) => {
    if (isPreviewMode) {
      setShowLanguageModal(false);
      setPreviewLoginPrompt('Sign in to save Watch Later & personalise across your charts');
      return;
    }
    setSavingLanguage(true);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/knowledge/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ preferredVideoLanguage: lang }),
      });
      if (!res.ok) throw new Error('Failed updating language preference');
      setContextData((prev) => (prev ? { ...prev, preferredVideoLanguage: lang } : prev));
      setShowLanguageModal(false);
      showToast(`Preferred video caption language set to ${lang.toUpperCase()}`);
    } catch {
      showToast('Failed saving language preference');
    } finally {
      setSavingLanguage(false);
    }
  };

  const profileOptions: CustomSelectOption[] = useMemo(() => {
    const list = contextData?.profiles || [];
    return list.map((p) => {
      const displayName = p.isDefault
        ? p.shortName
          ? `You (${p.shortName})`
          : 'You'
        : p.shortName || p.name;
      const hint = [p.ascendantSign ? `${p.ascendantSign} Lagna` : null, p.currentDashaLabel]
        .filter(Boolean)
        .join(' · ');
      return {
        value: p.id,
        label: displayName,
        hint: hint || undefined,
      };
    });
  }, [contextData?.profiles]);

  const activeProfileSummary =
    focusedLibraryDetail?.profile ||
    derivedFeed?.profile ||
    contextData?.profiles.find((p) => p.id === profileId) ||
    null;

  const isAdminUser = Boolean(appUser?.is_admin && !isPreviewMode);
  const topics = derivedFeed?.topics || [];
  const topicCards = derivedFeed?.topicCards || [];
  const groupedTopicCards = useMemo(
    () => groupTopicCardsByCategory(topicCards, lens),
    [lens, topicCards]
  );
  const librarySections = derivedFeed?.librarySections || [];
  const feedVideos = derivedFeed?.feedVideos || [];

  const focusedFeedOrLibrarySection: KnowledgeSeekerLibrarySection | null =
    !routeLibrarySlug && activeTopicSlug
      ? librarySections.find((s) => s.slug === activeTopicSlug) || librarySections[0] || null
      : null;

  const savedCountTotal =
    (contextData?.collectionCounts.watchLater || 0) +
    (contextData?.collectionCounts.favourite || 0);

  // Derive mobile presentation (Option A) without mutating or overwriting desktop presentationMode preference
  const effectivePresentationMode: KnowledgePresentationMode = useMemo(() => {
    if (!isMobileViewport) return presentationMode;
    if (lens === 'astrology') return 'library';
    return activeCategory === 'all' && !activeTopicSlug ? 'feed' : 'library';
  }, [activeCategory, activeTopicSlug, isMobileViewport, lens, presentationMode]);

  const canRefreshFeed =
    !routeLibrarySlug &&
    navStyle === 'toggle' &&
    effectivePresentationMode === 'feed' &&
    feedVideos.length > 1;

  // Cache planetProfiles strictly under the matching server-confirmed `profile.id`
  useEffect(() => {
    const ownerId = baseFeedData?.profile?.id;
    const list = baseFeedData?.planetProfiles;
    if (!ownerId || !Array.isArray(list) || list.length === 0) return;
    setPlanetProfilesByProfile((prev) =>
      prev[ownerId] === list ? prev : { ...prev, [ownerId]: list }
    );
  }, [baseFeedData?.profile?.id, baseFeedData?.planetProfiles]);

  useEffect(() => {
    const ownerId = focusedLibraryDetail?.profile?.id;
    const list = focusedLibraryDetail?.planetProfiles;
    if (!ownerId || !Array.isArray(list) || list.length === 0) return;
    setPlanetProfilesByProfile((prev) =>
      prev[ownerId] === list ? prev : { ...prev, [ownerId]: list }
    );
  }, [focusedLibraryDetail?.profile?.id, focusedLibraryDetail?.planetProfiles]);

  const activeProfileIdForInterpretations =
    (routeLibrarySlug ? focusedLibraryDetail?.profile?.id : null) ||
    derivedFeed?.profile?.id ||
    profileId ||
    undefined;

  const activePlanetProfilesForMatch = useMemo<KnowledgeDiscoverPlanetProfile[] | null>(() => {
    if (
      routeLibrarySlug &&
      activeProfileIdForInterpretations &&
      focusedLibraryDetail?.profile?.id === activeProfileIdForInterpretations &&
      Array.isArray(focusedLibraryDetail.planetProfiles) &&
      focusedLibraryDetail.planetProfiles.length > 0
    ) {
      return focusedLibraryDetail.planetProfiles;
    }
    if (
      activeProfileIdForInterpretations &&
      baseFeedData?.profile?.id === activeProfileIdForInterpretations &&
      Array.isArray(baseFeedData.planetProfiles) &&
      baseFeedData.planetProfiles.length > 0
    ) {
      return baseFeedData.planetProfiles;
    }
    if (activeProfileIdForInterpretations && planetProfilesByProfile[activeProfileIdForInterpretations]) {
      return planetProfilesByProfile[activeProfileIdForInterpretations];
    }
    return null;
  }, [
    activeProfileIdForInterpretations,
    baseFeedData?.profile?.id,
    baseFeedData?.planetProfiles,
    focusedLibraryDetail?.planetProfiles,
    focusedLibraryDetail?.profile?.id,
    planetProfilesByProfile,
    routeLibrarySlug,
  ]);

  // Compute deduplicated canonical keys for visible Discover surfaces (zero N+1, zero auto-generation)
  const visibleInterpretationKeys = useMemo<SubjectLookupKeyInput[]>(() => {
    const seen = new Set<string>();
    const out: SubjectLookupKeyInput[] = [];
    const pushKey = (canonicalSubjectKey: string) => {
      if (!canonicalSubjectKey || seen.has(canonicalSubjectKey)) return;
      seen.add(canonicalSubjectKey);
      out.push({
        canonicalSubjectKey,
        scope: 'natal',
        temporalIntervalKey: 'natal',
      });
    };

    if (routeLibrarySlug && focusedLibraryDetail?.library) {
      const m = resolveDiscoverSubjectMatch({
        topic: focusedLibraryDetail.library,
        activeProfile: focusedLibraryDetail.profile || activeProfileSummary,
        planetProfiles: activePlanetProfilesForMatch,
      });
      if (m.matched) pushKey(m.canonicalSubjectKey);
      return out;
    }

    if (
      lens === 'my_chart' &&
      activeCategory === 'planets' &&
      activeSnapshotProfile &&
      activeProfileIdForInterpretations === (baseFeedData?.profile?.id || profileId || undefined)
    ) {
      const d1 = resolvePlanetSnapshotSubjectMatch(activeSnapshotProfile, { variant: 'd1' });
      if (d1.matched) pushKey(d1.canonicalSubjectKey);
      const d9 = resolvePlanetSnapshotSubjectMatch(activeSnapshotProfile, { variant: 'd1_d9' });
      if (d9.matched) pushKey(d9.canonicalSubjectKey);
    }

    if (focusedFeedOrLibrarySection) {
      const m = resolveDiscoverSubjectMatch({
        topic: focusedFeedOrLibrarySection,
        activeProfile: activeProfileSummary,
        planetProfiles: activePlanetProfilesForMatch,
      });
      if (m.matched) pushKey(m.canonicalSubjectKey);
      return out;
    }

    if (
      navStyle !== 'grid' &&
      effectivePresentationMode === 'library' &&
      lens !== 'astrology'
    ) {
      for (const sec of librarySections) {
        const m = resolveDiscoverSubjectMatch({
          topic: sec,
          activeProfile: activeProfileSummary,
          planetProfiles: activePlanetProfilesForMatch,
        });
        if (m.matched) pushKey(m.canonicalSubjectKey);
      }
    }

    return out;
  }, [
    activeCategory,
    activePlanetProfilesForMatch,
    activeProfileIdForInterpretations,
    activeProfileSummary,
    activeSnapshotProfile,
    baseFeedData?.profile?.id,
    effectivePresentationMode,
    focusedFeedOrLibrarySection,
    focusedLibraryDetail,
    lens,
    librarySections,
    navStyle,
    profileId,
    routeLibrarySlug,
  ]);

  const interpretationsBatch = useSubjectInterpretationsBatch({
    profileId: activeProfileIdForInterpretations,
    keys: visibleInterpretationKeys,
    enabled: Boolean(activeProfileIdForInterpretations || isPreviewMode),
  });

  const interpretationContext = useMemo<WhatItMeansContextValue>(
    () => ({
      profileId: activeProfileIdForInterpretations,
      chartVersion: interpretationsBatch.chartVersion,
      conventionsHash: interpretationsBatch.conventionsHash,
      policy: interpretationsBatch.policy,
      itemsByKey: interpretationsBatch.itemsByKey,
      isPreviewMode,
      isVisible: interpretationsBatch.isVisible,
      onStatusChange: interpretationsBatch.onStatusChange,
    }),
    [
      activeProfileIdForInterpretations,
      interpretationsBatch.chartVersion,
      interpretationsBatch.conventionsHash,
      interpretationsBatch.isVisible,
      interpretationsBatch.itemsByKey,
      interpretationsBatch.onStatusChange,
      interpretationsBatch.policy,
      isPreviewMode,
    ]
  );

  const sectionCostLabel = useMemo(
    () =>
      formatWhatItMeansCostLabel({
        policy: interpretationContext.policy,
        isPreviewMode: interpretationContext.isPreviewMode,
      }),
    [interpretationContext.isPreviewMode, interpretationContext.policy]
  );

  // Keep sticky navigation revealed whenever the user switches lens, category, subcategory, topic, profile, route, or nav style
  useEffect(() => {
    setMobileNavHidden(false);
  }, [lens, activeCategory, activeSubcategory, activeTopicSlug, navStyle, profileId, routeLibrarySlug]);

  // Keep active Level 2 lens tab visible inside its horizontal container on narrow (<360px) screens
  useEffect(() => {
    const container = lensTablistRef.current;
    if (!container) return;
    const activeTab = container.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!activeTab) return;
    const containerRect = container.getBoundingClientRect();
    const tabRect = activeTab.getBoundingClientRect();
    const desiredLeft =
      tabRect.left - containerRect.left + container.scrollLeft - (container.clientWidth - tabRect.width) / 2;
    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    const clampedLeft = Math.max(0, Math.min(maxScroll, desiredLeft));
    if (Math.abs(clampedLeft - container.scrollLeft) > 4) {
      container.scrollTo({ left: clampedLeft, behavior: 'smooth' });
    }
  }, [lens]);

  // Dynamic Toggle Row Rules:
  // - Row 2 Subcategories: slide in only for Cosmic Library when a Main Area has subcategories.
  // - Row 3 Topic Chips: hidden when Row 1 is 'all'; for Cosmic Library Areas with subcategories, wait until a Row 2 subcategory is picked so the chip bar stays scannable.
  const showCosmicSubcategoryTabs =
    navStyle === 'toggle' &&
    lens === 'astrology' &&
    activeCategory !== 'all' &&
    cosmicSubcategories.length > 0;
  const showRow2TopicTabs =
    navStyle === 'toggle' &&
    activeCategory !== 'all' &&
    topics.length > 0 &&
    (lens !== 'astrology' || cosmicSubcategories.length === 0 || activeSubcategory !== 'all');

  return (
    <div ref={rootContainerRef} className="w-full min-w-0 pb-14">
      {/* Level 1 Header: Heading (+ Mobile Refresh) + Profile, Search, My Library, Language Utilities */}
      <div className="flex flex-col gap-2 pb-1.5 md:gap-2.5 md:pb-3">
        <div className="flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-2 md:gap-2.5 min-w-0">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {routeLibrarySlug ? (
                <AppButton
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/app/videos')}
                  aria-label="Back to Discover Yourself"
                  leadingIcon={<ArrowLeft className="h-3.5 w-3.5" />}
                  className="min-h-[38px] shrink-0"
                >
                  <span className="hidden sm:inline">Back</span>
                </AppButton>
              ) : null}
              <h1 className="font-cc-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#3D3830] truncate">
                Discover Yourself
              </h1>
            </div>

            {canRefreshFeed && (
              <AppButton
                variant="tertiary"
                size="sm"
                onClick={handleRefreshFeed}
                aria-label="Refresh video feed"
                title="Refresh feed"
                className="md:hidden min-h-[40px] min-w-[40px] !px-2 shrink-0"
              >
                <RefreshCw className="h-4 w-4" />
              </AppButton>
            )}
          </div>

          {/* Top Right Utility Controls: Profile selector, Search, My Library, Language */}
          <div className="flex items-center justify-between md:justify-end gap-1.5 sm:gap-2 shrink-0 max-w-full min-w-0">
            {profileOptions.length > 0 && (
              <div className="flex-1 min-w-0 max-w-[185px] sm:flex-none sm:w-44">
                <CustomSelect
                  value={profileId || ''}
                  onChange={handleSelectProfile}
                  options={profileOptions}
                  placeholder="Select profile"
                  ariaLabel="Active birth profile"
                  size="sm"
                  align="right"
                  minMenuWidth={220}
                  icon={<User className="h-3.5 w-3.5" />}
                />
              </div>
            )}

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <AppButton
                variant={showSearchBar || debouncedSearch ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setShowSearchBar((prev) => !prev)}
                aria-label="Search videos"
                aria-expanded={showSearchBar}
                className="min-h-[40px] min-w-[40px] md:min-h-[38px] md:min-w-[38px] !px-0"
              >
                <Search className="h-4 w-4" />
              </AppButton>

              <AppButton
                variant="secondary"
                size="sm"
                onClick={() => setShowCollectionsDrawer(true)}
                aria-label="Open My Video Library"
                leadingIcon={<Bookmark className="h-4 w-4 text-[#8B7355]" />}
                className="relative min-h-[40px] md:min-h-[38px] !px-2.5 sm:!px-3"
              >
                <span className="hidden sm:inline">My Library</span>
                {savedCountTotal > 0 && (
                  <span className="text-[11px] font-mono tabular-nums text-[#6E665B]">
                    {savedCountTotal}
                  </span>
                )}
              </AppButton>

              <AppButton
                variant="secondary"
                size="sm"
                onClick={() => setShowLanguageModal(true)}
                aria-label="Video caption & player language"
                leadingIcon={<Globe className="h-4 w-4 text-[#8B7355]" />}
                className="min-h-[40px] md:min-h-[38px] !px-2.5"
              >
                <span className="uppercase text-[11px] font-mono">
                  {contextData?.preferredVideoLanguage || 'en'}
                </span>
              </AppButton>
            </div>
          </div>
        </div>

        {/* Expandable Search Input */}
        {showSearchBar && !routeLibrarySlug && (
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8B8275]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={
                lens === 'astrology'
                  ? 'Search Cosmic Library collections, themes, or videos...'
                  : 'Search your chart videos (e.g. Saturn in 1st, Atmakaraka, Rohini)...'
              }
              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] pl-10 pr-10 py-2.5 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#4A453D]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Level 2 + Level 3 Sticky Navigation Strip */}
      {!routeLibrarySlug && (
        <div
          className={`sticky top-[58px] md:top-0 z-20 -mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0 py-1.5 md:py-2.5 bg-[#FAF7F2]/94 backdrop-blur-md md:border-y md:border-[#3D3830]/10 transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none will-change-transform ${
            mobileNavHidden
              ? '-translate-y-full opacity-0 pointer-events-none md:translate-y-0 md:opacity-100 md:pointer-events-auto'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <div className="space-y-2.5">
            {/* Level 2: [ My Chart | Life Areas | Cosmic Library ] + Mobile Single Toggle/Grid Icon OR Desktop Controls */}
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div
                ref={lensTablistRef}
                className="min-w-0 max-w-full overflow-x-auto no-scrollbar"
              >
                <SegmentedControl<SeekerUiLens>
                  value={lens}
                  onChange={handleSelectLens}
                  ariaLabel="Videos sections"
                  size="sm"
                  options={[
                    { value: 'my_chart', label: 'My Chart' },
                    { value: 'life_areas', label: 'Life Areas' },
                    { value: 'astrology', label: 'Cosmic Library' },
                  ]}
                />
              </div>

              {/* Mobile-only Single Toggle/Grid Button anchored independently on the far right */}
              <AppButton
                variant={navStyle === 'grid' ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => handleToggleNavStyle(navStyle === 'toggle' ? 'grid' : 'toggle')}
                aria-pressed={navStyle === 'grid'}
                aria-label={
                  navStyle === 'toggle'
                    ? 'Switch to grid topic directory'
                    : 'Switch to chip navigation'
                }
                title={navStyle === 'toggle' ? 'Grid topic directory' : 'Topic chip navigation'}
                className="md:hidden min-h-[40px] min-w-[40px] !px-0 shrink-0"
              >
                {navStyle === 'toggle' ? (
                  <Grid2x2 className="h-4 w-4" />
                ) : (
                  <SlidersHorizontal className="h-4 w-4" />
                )}
              </AppButton>

              {/* Desktop-only Full Controls: Refresh + [ Toggle | Grid ] + [ Feed | By Library ] */}
              <div className="hidden md:flex items-center gap-2 shrink-0 flex-wrap">
                {canRefreshFeed && (
                  <AppButton
                    variant="tertiary"
                    size="xs"
                    onClick={handleRefreshFeed}
                    aria-label="Refresh video feed"
                    title="Refresh feed"
                    leadingIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  >
                    <span className="hidden lg:inline">Refresh</span>
                  </AppButton>
                )}

                <SegmentedControl<KnowledgeNavStyle>
                  value={navStyle}
                  onChange={handleToggleNavStyle}
                  ariaLabel="Topic navigation style"
                  size="sm"
                  options={[
                    {
                      value: 'toggle',
                      label: 'Toggle',
                      icon: <SlidersHorizontal className="h-3.5 w-3.5" />,
                    },
                    {
                      value: 'grid',
                      label: 'Grid',
                      icon: <Grid2x2 className="h-3.5 w-3.5" />,
                    },
                  ]}
                />

                <SegmentedControl<KnowledgePresentationMode>
                  value={presentationMode}
                  onChange={handleTogglePresentation}
                  ariaLabel="Video presentation style"
                  size="sm"
                  options={[
                    {
                      value: 'feed',
                      label: 'Feed',
                      icon: <Film className="h-3.5 w-3.5" />,
                    },
                    {
                      value: 'library',
                      label: 'By Library',
                      icon: <ListTree className="h-3.5 w-3.5" />,
                    },
                  ]}
                />
              </div>
            </div>

            {/* Level 3: Scrollable Category & Dynamic Topic Chips (Toggle Mode) */}
            {navStyle === 'toggle' && (
              <div className="space-y-1.5">
                <ScrollableTabRow
                  rowName="category tabs"
                  ariaLabel="Scroll category tabs"
                  measureKey={`${lens}:${orderedCategories.map((c) => c.key).join('|')}:${activeCategory}`}
                  activeKey={activeCategory}
                  innerClassName="gap-1.5 pr-6"
                >
                  {orderedCategories.map((cat) => {
                    const isActive = activeCategory === cat.key;
                    return (
                      <FilterChip
                        key={cat.key}
                        data-active={isActive ? 'true' : undefined}
                        selected={isActive}
                        onClick={() => handleSelectCategory(cat.key)}
                        className={`min-h-[34px] shrink-0 whitespace-nowrap ${
                          isActive
                            ? '!bg-[#7E6549] !border-[#71593F] !text-[#FAF7F2] hover:!bg-[#71593F] !shadow-[inset_0_1px_0_rgba(255,250,242,0.20),0_1px_3px_rgba(113,89,63,0.22)]'
                            : ''
                        }`}
                      >
                        {cat.label}
                      </FilterChip>
                    );
                  })}
                </ScrollableTabRow>

                {showCosmicSubcategoryTabs && (
                  <ScrollableTabRow
                    rowName="subcategory tabs"
                    ariaLabel="Scroll subcategory tabs"
                    measureKey={`${lens}:${activeCategory}:${cosmicSubcategories.map((s) => s.key).join('|')}:${activeSubcategory}`}
                    activeKey={activeSubcategory}
                    innerClassName="gap-1.5 pr-6"
                  >
                    <FilterChip
                      data-active={activeSubcategory === 'all' ? 'true' : undefined}
                      selected={activeSubcategory === 'all'}
                      onClick={() => handleSelectSubcategory('all')}
                      className={`min-h-[32px] shrink-0 whitespace-nowrap ${
                        activeSubcategory === 'all'
                          ? '!bg-[#7E6549] !border-[#71593F] !text-[#FAF7F2] hover:!bg-[#71593F] !shadow-[inset_0_1px_0_rgba(255,250,242,0.20),0_1px_3px_rgba(113,89,63,0.22)]'
                          : ''
                      }`}
                    >
                      All {selectedCosmicCategory?.label}
                    </FilterChip>
                    {cosmicSubcategories.map((sub) => {
                      const isActive = activeSubcategory === sub.key;
                      return (
                        <FilterChip
                          key={sub.key}
                          data-active={isActive ? 'true' : undefined}
                          selected={isActive}
                          onClick={() => handleSelectSubcategory(isActive ? 'all' : sub.key)}
                          className={`min-h-[32px] shrink-0 whitespace-nowrap ${
                            isActive
                              ? '!bg-[#7E6549] !border-[#71593F] !text-[#FAF7F2] hover:!bg-[#71593F] !shadow-[inset_0_1px_0_rgba(255,250,242,0.20),0_1px_3px_rgba(113,89,63,0.22)]'
                              : ''
                          }`}
                        >
                          {sub.label}
                        </FilterChip>
                      );
                    })}
                  </ScrollableTabRow>
                )}

                {!routeLibrarySlug &&
                  lens === 'my_chart' &&
                  activeCategory === 'planets' &&
                  Boolean(derivedFeed?.planetProfiles && derivedFeed.planetProfiles.length > 0) && (
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex-1 min-w-0">
                        <ScrollableTabRow
                          rowName="planet tabs"
                          ariaLabel="Scroll planet tabs"
                          measureKey={`planets:${(derivedFeed!.planetProfiles || []).map((p) => p.planet).join('|')}:${filterBySelectedPlanet ? snapshotPlanet : '__all__'}`}
                          activeKey={filterBySelectedPlanet ? snapshotPlanet : '__all_planets__'}
                          innerClassName="gap-1.5 pr-6"
                        >
                          <FilterChip
                            data-active={!filterBySelectedPlanet ? 'true' : undefined}
                            selected={!filterBySelectedPlanet}
                            onClick={handleClearPlanetFilter}
                            className={`min-h-[32px] shrink-0 whitespace-nowrap ${
                              !filterBySelectedPlanet
                                ? '!bg-[#7E6549] !border-[#71593F] !text-[#FAF7F2] hover:!bg-[#71593F] !shadow-[inset_0_1px_0_rgba(255,250,242,0.20),0_1px_3px_rgba(113,89,63,0.22)]'
                                : ''
                            }`}
                          >
                            All
                          </FilterChip>
                          {DISCOVER_PLANET_ORDER.filter((planet) =>
                            (derivedFeed!.planetProfiles || []).some((p) => p.planet === planet)
                          ).map((planet) => {
                            const isActive = filterBySelectedPlanet && snapshotPlanet === planet;
                            return (
                              <FilterChip
                                key={planet}
                                data-active={isActive ? 'true' : undefined}
                                selected={isActive}
                                onClick={() => handleSelectSnapshotPlanet(planet)}
                                leadingIcon={
                                  <span aria-hidden="true" className="text-[12px] leading-none">
                                    {SNAPSHOT_PLANET_GLYPHS[planet]}
                                  </span>
                                }
                                className={`min-h-[32px] shrink-0 whitespace-nowrap ${
                                  isActive
                                    ? '!bg-[#7E6549] !border-[#71593F] !text-[#FAF7F2] hover:!bg-[#71593F] !shadow-[inset_0_1px_0_rgba(255,250,242,0.20),0_1px_3px_rgba(113,89,63,0.22)]'
                                    : ''
                                }`}
                              >
                                {planet}
                              </FilterChip>
                            );
                          })}
                        </ScrollableTabRow>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          planetSnapshotAnchorRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                          })
                        }
                        aria-label="Jump to Planet Intelligence Snapshot below"
                        title="Jump to Planet Intelligence Snapshot below"
                        className="min-h-[32px] min-w-[32px] shrink-0 inline-flex items-center justify-center gap-1 rounded-full border border-[#3D3830]/14 bg-[#FDFBF7] hover:bg-[#F1ECE3] px-2 sm:px-2.5 text-[11px] font-semibold text-[#5C5449] hover:text-[#3D3830] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7E6549]"
                      >
                        <span className="hidden sm:inline">Snapshot</span>
                        <ArrowDown className="h-3 w-3 text-[#8B7355]" aria-hidden="true" />
                      </button>
                    </div>
                  )}

                {showRow2TopicTabs && (
                  <ScrollableTabRow
                    rowName="topic tabs"
                    ariaLabel="Scroll topic tabs"
                    measureKey={`${lens}:${activeCategory}:${activeSubcategory}:${topics.map((t) => t.slug).join('|')}`}
                    activeKey={activeTopicSlug ?? '__all_topics__'}
                    innerClassName="gap-1.5 pr-6"
                  >
                    <FilterChip
                      data-active={activeTopicSlug === null ? 'true' : undefined}
                      selected={activeTopicSlug === null}
                      onClick={() => handleSelectTopic(null)}
                      className={`min-h-[32px] shrink-0 whitespace-nowrap ${
                        activeTopicSlug === null
                          ? '!bg-[#7E6549] !border-[#71593F] !text-[#FAF7F2] hover:!bg-[#71593F] !shadow-[inset_0_1px_0_rgba(255,250,242,0.20),0_1px_3px_rgba(113,89,63,0.22)]'
                          : ''
                      }`}
                    >
                      {selectedCosmicSubcategory ? `All ${selectedCosmicSubcategory.label}` : 'All Topics'}
                    </FilterChip>
                    {topics.map((topic) => {
                      const isActive = activeTopicSlug === topic.slug;
                      return (
                        <FilterChip
                          key={topic.slug}
                          data-active={isActive ? 'true' : undefined}
                          selected={isActive}
                          onClick={() => handleSelectTopic(isActive ? null : topic.slug)}
                          className={`min-h-[32px] shrink-0 whitespace-nowrap ${
                            isActive
                              ? '!bg-[#7E6549] !border-[#71593F] !text-[#FAF7F2] hover:!bg-[#71593F] !shadow-[inset_0_1px_0_rgba(255,250,242,0.20),0_1px_3px_rgba(113,89,63,0.22)]'
                              : ''
                          }`}
                        >
                          {topic.shortTitle || topic.title}
                        </FilterChip>
                      );
                    })}
                  </ScrollableTabRow>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Inline Preview Auth Prompt / Sample Notice Banner */}
      {isPreviewMode && (previewLoginPrompt || showPreviewSampleBanner) && (
        <SurfaceCard
          level="feature"
          radius="xl"
          padding="sm"
          className="mt-2.5 md:mt-4 flex flex-wrap items-center justify-between gap-3 border-[#B8965A]/35 text-xs text-[#3D3830]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-4 w-4 text-[#B8965A] shrink-0" />
            <span>
              {previewLoginPrompt ||
                (previewLiveCatalog
                  ? 'Previewing the live video library for our sample Virgo chart. Sign in to personalise discoveries for your own birth chart.'
                  : "Preview mode displays the full chart-matched video library offline for Aditya's Virgo sample chart. Sign in to stream personalised YouTube videos for your own birth chart.")}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <AppButton
              variant="primary"
              size="xs"
              onClick={() => navigate('/app/login')}
            >
              Sign in
            </AppButton>
            <button
              type="button"
              onClick={() => {
                if (previewLoginPrompt) setPreviewLoginPrompt(null);
                else setShowPreviewSampleBanner(false);
              }}
              aria-label="Dismiss preview notice"
              className="p-1 rounded-full text-[#6E665B] hover:text-[#3D3830] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </SurfaceCard>
      )}

      {/* Resilient Error State with Retry */}
      {errorMsg && !isPreviewMode && (
        <div className="mt-3 md:mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#7A3E36]/10 border border-[#7A3E36]/20 px-4 py-3 text-xs text-[#7A3E36]">
          <span className="font-medium">{errorMsg || FRIENDLY_VIDEO_FETCH_ERROR}</span>
          <button
            type="button"
            onClick={() => {
              lastFetchedBaseKeyRef.current = null;
              void loadBaseFeedOrLibrary({ targetPage: 1, append: false, bypassCache: true });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FDFBF7] border border-[#7A3E36]/25 px-3.5 py-1.5 text-xs font-semibold text-[#7A3E36] hover:bg-[#FAF7F2] transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton (only on initial fetch or explicit Refresh/Profile/Search change, NEVER on category/tab switches) */}
      {(loadingFeed || loadingContext) && (!isPreviewMode || (!derivedFeed && !focusedLibraryDetail)) && (
        <div className="mt-3 md:mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="space-y-2.5 animate-pulse">
              <div className="aspect-video w-full bg-[#EAE3D7] md:rounded-xl" />
              <div className="h-4 w-4/5 bg-[#EAE3D7] rounded" />
              <div className="h-3 w-1/2 bg-[#EAE3D7]/70 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* MAIN CONTENT BODY */}
      {(!loadingFeed || Boolean(derivedFeed) || Boolean(focusedLibraryDetail)) && (
        <div className="mt-2 md:mt-4 space-y-5 md:space-y-6">
          <div ref={planetGalleryAnchorRef} className="sr-only" aria-hidden="true" />

          {/* Focused Single Library Route (/app/videos/library/:slug) */}
          {routeLibrarySlug && focusedLibraryDetail ? (
            <div className="space-y-6">
              <PersonalisedTopicGalleryBanner
                section={focusedLibraryDetail.library}
                profile={activeProfileSummary}
                planetProfiles={activePlanetProfilesForMatch}
                interpretationContext={interpretationContext}
                onAskCouncil={handleAskCouncil}
                onCopied={() => showToast('Search phrase copied')}
              />

              {focusedLibraryDetail.library.videos.length === 0 ? (
                <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#3D3830]">
                    No published videos in this topic yet
                  </p>
                  <p className="text-xs text-[#5C5449]">
                    Videos added and classified for this placement will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="-mx-4 sm:-mx-6 md:mx-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-y-6 md:gap-x-5 md:gap-y-7">
                  {focusedLibraryDetail.library.videos.map((video) => (
                    <VideoCardItem
                      key={video.id}
                      video={video}
                      profileId={profileId}
                      isAdmin={isAdminUser}
                      isPreviewMode={isPreviewMode}
                      edgeToEdgeMobile
                      showStartHereBadge={video.isRecommendedStart}
                      onOpen={() => openVideoWatchPage(video)}
                      onToggleCollection={handleToggleCollection}
                      onExploreLibrary={handleExploreLibrary}
                      onAskCouncil={handleAskCouncil}
                      onShare={handleShareVideo}
                      onInspectVideo={handleInspectVideo}
                    />
                  ))}
                </div>
              )}

              <TopicLibraryFooterBlock
                section={focusedLibraryDetail.library}
                profileId={profileId}
                profile={activeProfileSummary}
                planetProfiles={activePlanetProfilesForMatch}
                interpretationContext={interpretationContext}
                isAdmin={isAdminUser}
                isPreviewMode={isPreviewMode}
                onOpenVideo={openVideoWatchPage}
                onToggleCollection={handleToggleCollection}
                onExploreLibrary={handleExploreLibrary}
                onAskCouncil={handleAskCouncil}
                onShare={handleShareVideo}
                onInspectVideo={handleInspectVideo}
              />
            </div>
          ) : navStyle === 'grid' ? (
            /* GRID VIEW MODE — Grouped Clean Button-Style Topic Cards */
            groupedTopicCards.length === 0 ? (
              <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-[#3D3830]">
                  {debouncedSearch
                    ? `No chart-matched topics found for "${debouncedSearch}"`
                    : lens === 'my_chart' && activeCategory === 'planets' && filterBySelectedPlanet
                    ? `No published video topics for ${snapshotPlanet} yet`
                    : lens === 'astrology'
                    ? 'No matching collections found'
                    : 'No matching chart topics found'}
                </p>
                <p className="text-xs text-[#5C5449]">
                  {debouncedSearch
                    ? 'Search only shows topics present in this birth chart. Try another placement or clear your search.'
                    : lens === 'my_chart' && activeCategory === 'planets' && filterBySelectedPlanet
                    ? 'You can still inspect the planet snapshot or ask the Council below, or show all 9 planets again.'
                    : 'Try clearing your search filter or switching sections.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {debouncedSearch && (
                    <button
                      type="button"
                      onClick={() => setSearchInput('')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] transition-colors cursor-pointer"
                    >
                      Clear search
                    </button>
                  )}
                  {lens === 'my_chart' && activeCategory === 'planets' && filterBySelectedPlanet && (
                    <button
                      type="button"
                      onClick={handleClearPlanetFilter}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#7A634C]/35 bg-[#FAF7F2] hover:bg-[#F1ECE3] px-4 py-1.5 text-xs font-semibold text-[#3D3830] transition-colors cursor-pointer"
                    >
                      All Planet Topics
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                {groupedTopicCards
                  .filter((group) => group.cards.length > 0)
                  .map((group) => (
                  <section key={group.key} className="space-y-3">
                    <div className="flex items-baseline justify-between gap-3 border-b border-[#3D3830]/10 pb-1.5">
                      <h2 className="font-cc-display text-base sm:text-lg font-bold text-[#3D3830] tracking-[-0.01em]">
                        {group.label}
                      </h2>
                      <span className="text-[11px] font-mono tabular-nums text-[#8B8275] shrink-0">
                        {group.cards.length} {group.cards.length === 1 ? 'topic' : 'topics'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {group.cards.map((card) => (
                        <PersonalisedTopicCardItem
                          key={card.slug}
                          card={card}
                          onOpen={() => handleExploreLibrary(card.slug)}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )
          ) : effectivePresentationMode === 'feed' ? (
            /* VIDEO FEED MODE — Mobile edge-to-edge thumbnails, Desktop clean responsive grid */
            feedVideos.length === 0 ? (
              <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-[#3D3830]">
                  {debouncedSearch
                    ? `No chart-matched videos found for "${debouncedSearch}"`
                    : lens === 'my_chart' && activeCategory === 'planets' && filterBySelectedPlanet
                    ? `No published videos for ${snapshotPlanet} yet`
                    : 'No matching videos found'}
                </p>
                <p className="text-xs text-[#5C5449]">
                  {debouncedSearch
                    ? 'Search only filters within videos that match this birth chart. Try another placement or clear your search.'
                    : lens === 'my_chart' && activeCategory === 'planets' && filterBySelectedPlanet
                    ? 'Inspect the planet snapshot or ask the Council below, or reset to view all planet topics.'
                    : 'Try clearing your search filter or switching to All.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {debouncedSearch && (
                    <button
                      type="button"
                      onClick={() => setSearchInput('')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] transition-colors cursor-pointer"
                    >
                      Clear search
                    </button>
                  )}
                  {lens === 'my_chart' && activeCategory === 'planets' && filterBySelectedPlanet && (
                    <button
                      type="button"
                      onClick={handleClearPlanetFilter}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#7A634C]/35 bg-[#FAF7F2] hover:bg-[#F1ECE3] px-4 py-1.5 text-xs font-semibold text-[#3D3830] transition-colors cursor-pointer"
                    >
                      All Planet Topics
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {focusedFeedOrLibrarySection && (
                  <PersonalisedTopicGalleryBanner
                    section={focusedFeedOrLibrarySection}
                    profile={activeProfileSummary}
                    planetProfiles={activePlanetProfilesForMatch}
                    interpretationContext={interpretationContext}
                    onAskCouncil={handleAskCouncil}
                    onCopied={() => showToast('Search phrase copied')}
                  />
                )}

                <div className="-mx-4 sm:-mx-6 md:mx-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-y-6 md:gap-x-5 md:gap-y-7">
                  {feedVideos.map((video) => (
                    <VideoCardItem
                      key={video.id}
                      video={video}
                      profileId={profileId}
                      isAdmin={isAdminUser}
                      isPreviewMode={isPreviewMode}
                      edgeToEdgeMobile
                      onOpen={() => openVideoWatchPage(video)}
                      onToggleCollection={handleToggleCollection}
                      onExploreLibrary={handleExploreLibrary}
                      onAskCouncil={handleAskCouncil}
                      onShare={handleShareVideo}
                      onInspectVideo={handleInspectVideo}
                    />
                  ))}
                </div>

                {derivedFeed?.hasMoreFeed && (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => {
                        const nextPage = basePage + 1;
                        void loadBaseFeedOrLibrary({
                          targetPage: nextPage,
                          append: true,
                        });
                      }}
                      className="px-6 py-2.5 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] border border-[#3D3830]/15 text-xs font-semibold text-[#3D3830] transition-colors cursor-pointer"
                    >
                      {loadingMore ? 'Loading more...' : 'Load more discoveries'}
                    </button>
                  </div>
                )}

                {focusedFeedOrLibrarySection && (
                  <TopicLibraryFooterBlock
                    section={focusedFeedOrLibrarySection}
                    profileId={profileId}
                    profile={activeProfileSummary}
                    planetProfiles={activePlanetProfilesForMatch}
                    interpretationContext={interpretationContext}
                    isAdmin={isAdminUser}
                    isPreviewMode={isPreviewMode}
                    onOpenVideo={openVideoWatchPage}
                    onToggleCollection={handleToggleCollection}
                    onExploreLibrary={handleExploreLibrary}
                    onAskCouncil={handleAskCouncil}
                    onShare={handleShareVideo}
                    onInspectVideo={handleInspectVideo}
                  />
                )}
              </div>
            )
          ) : /* LIBRARY VIEW MODE — Editorial Sections, theme grouping for Cosmic Library */
          librarySections.length === 0 ? (
            <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#3D3830]">
                {debouncedSearch
                  ? `No chart-matched libraries found for "${debouncedSearch}"`
                  : lens === 'my_chart' && activeCategory === 'planets' && filterBySelectedPlanet
                  ? `No published libraries for ${snapshotPlanet} yet`
                  : lens === 'astrology'
                  ? 'No curated collections populated in this filter yet'
                  : 'No populated libraries in this filter yet'}
              </p>
              <p className="text-xs text-[#5C5449]">
                {debouncedSearch
                  ? 'Search only shows libraries and videos applicable to this birth chart. Try another term or clear your search.'
                  : lens === 'my_chart' && activeCategory === 'planets' && filterBySelectedPlanet
                  ? 'Inspect the planet snapshot or ask the Council below, or reset to view all planet topics.'
                  : 'Empty collections are hidden automatically until curated videos arrive.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {debouncedSearch && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] transition-colors cursor-pointer"
                  >
                    Clear search
                  </button>
                )}
                {lens === 'my_chart' && activeCategory === 'planets' && filterBySelectedPlanet && (
                  <button
                    type="button"
                    onClick={handleClearPlanetFilter}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#7A634C]/35 bg-[#FAF7F2] hover:bg-[#F1ECE3] px-4 py-1.5 text-xs font-semibold text-[#3D3830] transition-colors cursor-pointer"
                  >
                    All Planet Topics
                  </button>
                )}
              </div>
            </div>
          ) : lens === 'astrology' &&
            !activeTopicSlug &&
            (activeCategory === 'all' || (cosmicSubcategories.length > 0 && activeSubcategory === 'all')) ? (
            <div className="space-y-10">
              {(() => {
                const themeGroups: Array<{
                  groupKey: string;
                  themeGroup: string;
                  sections: KnowledgeSeekerLibrarySection[];
                }> = [];
                const groupIndexByKey = new Map<string, number>();
                for (const sec of librarySections) {
                  const groupKey = sec.cosmicSubcategoryKey
                    ? `${sec.cosmicAreaKey || 'cosmic'}__${sec.cosmicSubcategoryKey}`
                    : sec.cosmicAreaKey || slugifyKnowledgeThemeGroupKey(sec.themeGroup);
                  const groupName = sec.cosmicSubcategoryLabel
                    ? `${sec.cosmicAreaLabel || 'Cosmic Library'} · ${sec.cosmicSubcategoryLabel}`
                    : sec.cosmicAreaLabel || sec.themeGroup?.trim() || 'General Astrology';
                  const existingIdx = groupIndexByKey.get(groupKey);
                  if (existingIdx === undefined) {
                    groupIndexByKey.set(groupKey, themeGroups.length);
                    themeGroups.push({ groupKey, themeGroup: groupName, sections: [sec] });
                  } else {
                    themeGroups[existingIdx].sections.push(sec);
                  }
                }
                return themeGroups.map((group) => (
                  <div key={group.groupKey} className="space-y-6">
                    <div className="flex items-baseline justify-between gap-3 border-b border-[#B8965A]/30 pb-1.5">
                      <h2 className="font-cc-display text-lg sm:text-xl font-bold text-[#3D3830] tracking-[-0.01em]">
                        {group.themeGroup}
                      </h2>
                      <span className="text-[11px] font-mono tabular-nums text-[#8B8275] shrink-0">
                        {group.sections.length}{' '}
                        {group.sections.length === 1 ? 'collection' : 'collections'}
                      </span>
                    </div>

                    <div className="space-y-7">
                      {group.sections.map((section) => (
                        <section key={section.libraryId} className="space-y-3">
                          <div className="flex items-end justify-between gap-3 border-b border-[#3D3830]/10 pb-2">
                            <div className="min-w-0">
                              <h3 className="text-base sm:text-lg font-bold text-[#3D3830] truncate">
                                {section.title}
                              </h3>
                              <p className="text-xs text-[#5C5449] truncate">
                                {section.coverAccent
                                  ? `${section.coverAccent} · ${section.subtitle}`
                                  : section.subtitle || section.chartFactLabel}
                              </p>
                            </div>
                            {shouldShowLibraryViewAll(section) && (
                              <button
                                type="button"
                                onClick={() => handleExploreLibrary(section.slug)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B7355] hover:text-[#3D3830] whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <span>View all {section.totalVideos}</span>
                                <ChevronRight className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>

                          <div className="-mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0 flex gap-3.5 overflow-x-auto no-scrollbar snap-x snap-mandatory md:grid md:grid-cols-3 xl:grid-cols-4 md:gap-5 md:overflow-visible">
                            {section.videos.map((video) => (
                              <div
                                key={`${section.libraryId}-${video.id}`}
                                className="w-[74vw] max-w-[290px] shrink-0 snap-start md:w-auto md:max-w-none"
                              >
                                <VideoCardItem
                                  video={video}
                                  profileId={profileId}
                                  isAdmin={isAdminUser}
                                  isPreviewMode={isPreviewMode}
                                  edgeToEdgeMobile={false}
                                  showStartHereBadge={video.isRecommendedStart}
                                  onOpen={() => openVideoWatchPage(video)}
                                  onToggleCollection={handleToggleCollection}
                                  onExploreLibrary={handleExploreLibrary}
                                  onAskCouncil={handleAskCouncil}
                                  onShare={handleShareVideo}
                                  onInspectVideo={handleInspectVideo}
                                />
                              </div>
                            ))}
                          </div>
                        </section>
                      ))}
                    </div>
                  </div>
                ));
              })()}
            </div>
          ) : (
            <div className="space-y-8">
              {focusedFeedOrLibrarySection && (
                <PersonalisedTopicGalleryBanner
                  section={focusedFeedOrLibrarySection}
                  profile={activeProfileSummary}
                  planetProfiles={activePlanetProfilesForMatch}
                  interpretationContext={interpretationContext}
                  onAskCouncil={handleAskCouncil}
                  onCopied={() => showToast('Search phrase copied')}
                />
              )}

              {librarySections.map((section: KnowledgeSeekerLibrarySection) => {
                const sectionMatch =
                  !focusedFeedOrLibrarySection &&
                  lens !== 'astrology' &&
                  interpretationContext.isVisible
                    ? resolveDiscoverSubjectMatch({
                        topic: section,
                        activeProfile: activeProfileSummary,
                        planetProfiles: activePlanetProfilesForMatch,
                      })
                    : null;
                const sectionLookupKey = sectionMatch?.matched
                  ? makeSubjectLookupKey({
                      canonicalSubjectKey: sectionMatch.canonicalSubjectKey,
                      scope: 'natal',
                      temporalIntervalKey: 'natal',
                    })
                  : null;
                return (
                <section key={section.libraryId} className="space-y-3">
                  {!focusedFeedOrLibrarySection && (
                    <div className="space-y-2 border-b border-[#3D3830]/10 pb-2.5">
                      <div className="flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          {(section.cosmicAreaLabel || section.themeGroup) && (
                            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8B7355] mb-0.5 truncate">
                              {section.cosmicSubcategoryLabel
                                ? `${section.cosmicAreaLabel} · ${section.cosmicSubcategoryLabel}`
                                : section.cosmicAreaLabel || section.themeGroup}
                            </div>
                          )}
                          <h2 className="text-base sm:text-lg font-bold text-[#3D3830] truncate">
                            {section.title}
                          </h2>
                          <p className="text-xs text-[#5C5449] truncate">
                            {section.collectionScope === 'astrology' || lens === 'astrology'
                              ? section.coverAccent
                                ? `${section.coverAccent} · ${section.subtitle || section.chartFactLabel}`
                                : section.subtitle || section.chartFactLabel
                              : section.chartFactLabel || section.subtitle}
                          </p>
                        </div>
                        {shouldShowLibraryViewAll(section) && (
                          <button
                            type="button"
                            onClick={() => handleExploreLibrary(section.slug)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B7355] hover:text-[#3D3830] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>View all {section.totalVideos}</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {sectionMatch?.matched && (
                        <WhatItMeansBlock
                          profileId={interpretationContext.profileId}
                          chartVersion={interpretationContext.chartVersion}
                          conventionsHash={interpretationContext.conventionsHash}
                          canonicalSubjectKey={sectionMatch.canonicalSubjectKey}
                          scope="natal"
                          temporalIntervalKey="natal"
                          subjectLabel={sectionMatch.subjectLabel}
                          subjectSummary={sectionMatch.subjectSummary}
                          themeVariant="learning"
                          compact
                          presentation="sheet"
                          showTeaser
                          onAskCouncil={() =>
                            handleAskCouncil(
                              section.chartFactLabel
                                ? `Explain what "${section.title}" (${section.chartFactLabel}) means in my Vedic birth chart, how it interacts with the rest of my chart, and key practical takeaways.`
                                : `Explain what "${section.title}" means in my Vedic birth chart and how it interacts with the rest of my chart.`
                            )
                          }
                          creditCostLabel={sectionCostLabel}
                          creditCost={interpretationContext.policy?.creditCost ?? null}
                          isAdminTestRun={Boolean(interpretationContext.policy?.isAdminTestRun)}
                          isPreviewMode={interpretationContext.isPreviewMode}
                          initialStatus={
                            sectionLookupKey
                              ? interpretationContext.itemsByKey[sectionLookupKey] || null
                              : null
                          }
                          onStatusChange={interpretationContext.onStatusChange}
                          trailingAction={
                            <button
                              type="button"
                              onClick={() =>
                                handleAskCouncil(
                                  section.chartFactLabel
                                    ? `Explain what "${section.title}" (${section.chartFactLabel}) means in my Vedic birth chart, how it interacts with the rest of my chart, and key practical takeaways.`
                                    : `Explain what "${section.title}" means in my Vedic birth chart and how it interacts with the rest of my chart.`
                                )
                              }
                              className={getEditorialActionButtonClass({
                                role: 'council',
                                compact: true,
                              })}
                            >
                              <MessageSquare
                                className={getEditorialActionIconClass({
                                  role: 'council',
                                })}
                                aria-hidden="true"
                              />
                              <span>Ask</span>
                            </button>
                          }
                        />
                      )}
                    </div>
                  )}

                  {/* Mobile horizontal carousel / Desktop 3–4 column row */}
                  <div className="-mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0 flex gap-3.5 overflow-x-auto no-scrollbar snap-x snap-mandatory md:grid md:grid-cols-3 xl:grid-cols-4 md:gap-5 md:overflow-visible">
                    {section.videos.map((video) => (
                      <div
                        key={`${section.libraryId}-${video.id}`}
                        className="w-[74vw] max-w-[290px] shrink-0 snap-start md:w-auto md:max-w-none"
                      >
                        <VideoCardItem
                          video={video}
                          profileId={profileId}
                          isAdmin={isAdminUser}
                          isPreviewMode={isPreviewMode}
                          edgeToEdgeMobile={false}
                          showStartHereBadge={video.isRecommendedStart}
                          onOpen={() => openVideoWatchPage(video)}
                          onToggleCollection={handleToggleCollection}
                          onExploreLibrary={handleExploreLibrary}
                          onAskCouncil={handleAskCouncil}
                          onShare={handleShareVideo}
                          onInspectVideo={handleInspectVideo}
                        />
                      </div>
                    ))}
                  </div>
                </section>
                );
              })}

              {focusedFeedOrLibrarySection && (
                <TopicLibraryFooterBlock
                  section={focusedFeedOrLibrarySection}
                  profileId={profileId}
                  profile={activeProfileSummary}
                  planetProfiles={activePlanetProfilesForMatch}
                  interpretationContext={interpretationContext}
                  isAdmin={isAdminUser}
                  isPreviewMode={isPreviewMode}
                  onOpenVideo={openVideoWatchPage}
                  onToggleCollection={handleToggleCollection}
                  onExploreLibrary={handleExploreLibrary}
                  onAskCouncil={handleAskCouncil}
                  onShare={handleShareVideo}
                  onInspectVideo={handleInspectVideo}
                />
              )}
            </div>
          )}

          {/* 14-Row Planet Intelligence Snapshot Card placed below videos (My Chart -> Planets only) */}
          {!routeLibrarySlug &&
            lens === 'my_chart' &&
            activeCategory === 'planets' &&
            Boolean(derivedFeed?.planetProfiles && derivedFeed.planetProfiles.length > 0) && (
              <div ref={planetSnapshotAnchorRef} className="pt-2 scroll-mt-24">
                <PlanetSnapshotCard
                  planetProfiles={derivedFeed!.planetProfiles!}
                  selectedPlanet={snapshotPlanet}
                  isPlanetFilterActive={filterBySelectedPlanet}
                  filteredTopicCount={topics.length}
                  onSelectPlanet={handleSelectSnapshotPlanet}
                  onClearPlanetFilter={handleClearPlanetFilter}
                  onAskCouncil={handleAskCouncil}
                  onSelectTopic={handleSelectSnapshotCrossLinkTopic}
                  planetsTopics={unfilteredPlanetsFeed?.topics || []}
                  allChartTopics={baseFeedData?.topics || []}
                  interpretationContext={interpretationContext}
                  hidePlanetSelector
                />
              </div>
            )}
        </div>
      )}

      {/* Language Preferences Modal */}
      {showLanguageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2229]/45 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#3D3830]">Video Language Preferences</h2>
                <p className="mt-1 text-xs text-[#5C5449]">
                  Choose your preferred caption &amp; player interface language across devices.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLanguageModal(false)}
                aria-label="Close language preferences"
                className="p-1.5 rounded-full text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#3D3830]">
                Preferred subtitle &amp; player language
              </label>
              <CustomSelect
                value={contextData?.preferredVideoLanguage || 'en'}
                onChange={(val) => void handleSavePreferredLanguage(val)}
                disabled={savingLanguage}
                options={VIDEO_LANGUAGE_OPTIONS.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                  hint: opt.hint,
                }))}
                ariaLabel="Preferred video subtitle language"
              />
            </div>

            <div className="rounded-2xl bg-[#F1ECE3] border border-[#3D3830]/10 p-3.5 text-xs text-[#5C5449] leading-relaxed">
              <strong className="font-semibold text-[#3D3830]">About dubbed audio:</strong>{' '}
              When a creator enables YouTube auto-dubbed audio tracks, you can switch the audio language directly inside the video player&apos;s Settings (gear icon).
            </div>
          </div>
        </div>
      )}

      {/* In-Module My Video Library Drawer (Watch Later / Favourite Videos / Recently Watched) */}
      {showCollectionsDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#1F2229]/45 backdrop-blur-xs">
          <div
            className="fixed inset-0"
            onClick={closeCollectionsDrawer}
          />
          <aside className="relative z-10 flex w-full max-w-md h-full flex-col bg-[#FAF7F2] border-l border-[#3D3830]/15 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/80">
              <div>
                <h2 className="text-base font-bold text-[#3D3830]">My Video Library</h2>
                <p className="text-[11px] text-[#5C5449]">
                  Saved exclusively inside Videos
                </p>
              </div>
              <button
                type="button"
                onClick={closeCollectionsDrawer}
                aria-label="Close My Video Library"
                className="p-2 rounded-full text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Collection Tabs */}
            <div className="flex items-center gap-1.5 px-4 py-3 border-b border-[#3D3830]/10 bg-[#FDFBF7]">
              {(
                [
                  { key: 'watch_later', label: 'Watch Later', icon: Clock },
                  { key: 'favourite', label: 'Favourites', icon: Heart },
                  { key: 'watched', label: 'Recently Watched', icon: History },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeCollectionTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveCollectionTab(tab.key)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#7A634C] text-[#FAF7F2]'
                        : 'text-[#5C5449] hover:bg-[#F1ECE3]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {isPreviewMode ? (
                <div className="py-10 px-4 text-center space-y-3 rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12">
                  <Sparkles className="h-5 w-5 mx-auto text-[#B8965A]" />
                  <p className="text-sm font-semibold text-[#3D3830]">
                    Sign in to save Watch Later &amp; personalise across your charts
                  </p>
                  <p className="text-xs text-[#5C5449]">
                    Your Watch Later queue, Favourite Videos, and Recently Watched history sync across devices once signed in.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCollectionsDrawer(false);
                      navigate('/app/login');
                    }}
                    className="rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-4 py-2 text-xs font-semibold text-[#FAF7F2] transition-colors cursor-pointer"
                  >
                    Sign in
                  </button>
                </div>
              ) : loadingCollections ? (
                <div className="py-12 text-center text-xs text-[#8B8275]">Loading saved videos...</div>
              ) : collectionVideos.length === 0 ? (
                <div className="py-12 text-center space-y-1.5">
                  <p className="text-sm font-semibold text-[#3D3830]">No videos here yet</p>
                  <p className="text-xs text-[#5C5449]">
                    Use the three-dot menu on any video to save it here.
                  </p>
                </div>
              ) : (
                collectionVideos.map((vid) => (
                  <div
                    key={vid.id}
                    className="flex items-start gap-3 rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/10 p-2.5 hover:border-[#3D3830]/25 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setShowCollectionsDrawer(false);
                        openVideoWatchPage(vid);
                      }}
                      className="relative w-28 aspect-video rounded-xl overflow-hidden bg-[#EAE3D7] shrink-0 cursor-pointer"
                    >
                      <VideoThumbnailImage
                        thumbnailUrl={vid.thumbnailUrl}
                        youtubeVideoId={vid.youtubeVideoId}
                        title={vid.title}
                        className="w-full h-full object-cover"
                      />
                      {formatVideoDuration(vid.durationSec) && (
                        <span className="absolute bottom-1 right-1 rounded bg-[#1F2229]/85 px-1.5 py-0.5 text-[10px] font-mono text-[#FAF7F2]">
                          {formatVideoDuration(vid.durationSec)}
                        </span>
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => {
                          setShowCollectionsDrawer(false);
                          openVideoWatchPage(vid);
                        }}
                        className="text-left text-xs font-semibold text-[#3D3830] line-clamp-2 hover:underline cursor-pointer"
                      >
                        {vid.title}
                      </button>
                      <p className="mt-1 text-[11px] text-[#8B8275] truncate">
                        {vid.primaryLibraryTitle}
                      </p>
                    </div>

                    <DiscoverVideoOptionsMenu
                      video={vid}
                      profileId={profileId}
                      isAdmin={isAdminUser}
                      isPreviewMode={isPreviewMode}
                      onToggleCollection={handleToggleCollection}
                      onExploreLibrary={(s) => {
                        setShowCollectionsDrawer(false);
                        handleExploreLibrary(s);
                      }}
                      onAskCouncil={(p) => {
                        setShowCollectionsDrawer(false);
                        handleAskCouncil(p);
                      }}
                      onShare={handleShareVideo}
                      onInspectVideo={(v) => {
                        setShowCollectionsDrawer(false);
                        handleInspectVideo(v);
                      }}
                    />
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Live Admin Inspection Drawer (strictly gated for admins) */}
      {isAdminUser && (
        <AdminVideoInspectDrawer
          isOpen={Boolean(inspectTarget)}
          videoId={inspectTarget?.id || null}
          videoTitle={inspectTarget?.title}
          profileId={profileId}
          primaryLibrarySlug={inspectTarget?.primaryLibrarySlug || null}
          chartFactLabel={inspectTarget?.chartFactLabel || null}
          onClose={() => setInspectTarget(null)}
          onMutated={(summary) => {
            showToast(summary);
            feedCacheRef.current.clear();
            lastFetchedBaseKeyRef.current = null;
            void loadBaseFeedOrLibrary({ targetPage: 1, append: false, bypassCache: true });
          }}
        />
      )}

      {/* Non-blocking feedback toast */}
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#3D3830] text-[#FAF7F2] px-4 py-2 text-xs font-medium shadow-lg">
          {toastMessage}
        </div>
      )}
    </div>
  );
};

const TOPIC_PLANET_GLYPHS: ReadonlyArray<readonly [string, string]> = [
  ['sun', '☉'],
  ['moon', '☽'],
  ['mars', '♂\uFE0E'],
  ['mercury', '☿'],
  ['jupiter', '♃'],
  ['venus', '♀\uFE0E'],
  ['saturn', '♄'],
  ['rahu', '☊'],
  ['ketu', '☋'],
];

const TOPIC_SIGN_GLYPHS: ReadonlyArray<readonly [string, string]> = [
  ['aries', '♈\uFE0E'],
  ['taurus', '♉\uFE0E'],
  ['gemini', '♊\uFE0E'],
  ['cancer', '♋\uFE0E'],
  ['leo', '♌\uFE0E'],
  ['virgo', '♍\uFE0E'],
  ['libra', '♎\uFE0E'],
  ['scorpio', '♏\uFE0E'],
  ['sagittarius', '♐\uFE0E'],
  ['capricorn', '♑\uFE0E'],
  ['aquarius', '♒\uFE0E'],
  ['pisces', '♓\uFE0E'],
];

function resolveTopicCardVisuals(card: KnowledgeSeekerTopicCard): {
  glyph: string;
  topRuleClass: string;
  borderClass: string;
  glyphClass: string;
  surfaceTintClass: string;
} {
  const haystack = `${card.slug || ''} ${card.shortTitle || ''} ${card.title || ''}`.toLowerCase();
  const planetHits: string[] = [];
  for (const [token, sym] of TOPIC_PLANET_GLYPHS) {
    if (new RegExp(`(?:^|[^a-z])${token}(?:[^a-z]|$)`).test(haystack)) {
      planetHits.push(sym);
      if (planetHits.length >= 2) break;
    }
  }
  let signHit = '';
  for (const [token, sym] of TOPIC_SIGN_GLYPHS) {
    if (new RegExp(`(?:^|[^a-z])${token}(?:[^a-z]|$)`).test(haystack)) {
      signHit = sym;
      break;
    }
  }

  let glyph = '';
  if (planetHits.length > 0 && signHit) {
    glyph = `${planetHits[0]} ${signHit}`;
  } else if (planetHits.length >= 2) {
    glyph = `${planetHits[0]} ${planetHits[1]}`;
  } else if (planetHits.length === 1) {
    glyph = planetHits[0];
  } else if (signHit) {
    glyph = signHit;
  } else {
    switch (card.categoryKey) {
      case 'ascendant':
        glyph = 'Asc';
        break;
      case 'jaimini_karakas':
      case 'karakas':
        glyph = '◈';
        break;
      case 'doshas':
        glyph = '◌';
        break;
      case 'yogas':
        glyph = '✦';
        break;
      case 'conjunctions':
        glyph = '☌';
        break;
      case 'aspects':
        glyph = '⚹\uFE0E';
        break;
      case 'nakshatras':
        glyph = '✧';
        break;
      case 'd9':
      case 'divisional':
        glyph = '◇';
        break;
      case 'dashas':
      case 'transits':
        glyph = '◎';
        break;
      default:
        glyph = '⊹';
        break;
    }
  }

  const isAstrologyCollection = card.collectionScope === 'astrology';
  if (isAstrologyCollection) {
    return {
      glyph,
      topRuleClass: 'bg-[#5C5449]/30',
      borderClass: 'border-[#3D3830]/14 hover:border-[#B8965A]/55',
      glyphClass: 'text-[#5C5449]',
      surfaceTintClass: 'bg-[#FDFBF7] hover:bg-[#FAF6EE]',
    };
  }

  if (
    card.categoryKey === 'jaimini_karakas' ||
    card.categoryKey === 'karakas' ||
    card.categoryKey === 'doshas' ||
    card.categoryKey === 'special_placements'
  ) {
    return {
      glyph,
      topRuleClass: 'bg-[#7A3E36]/45',
      borderClass: 'border-[#7A3E36]/20 hover:border-[#7A3E36]/50',
      glyphClass: 'text-[#7A3E36]',
      surfaceTintClass: 'bg-[#FDFBF7] hover:bg-[#FAF6F2]',
    };
  }

  if (
    card.categoryKey === 'yogas' ||
    card.categoryKey === 'conjunctions' ||
    card.categoryKey === 'aspects'
  ) {
    return {
      glyph,
      topRuleClass: 'bg-[#2D6A4F]/45',
      borderClass: 'border-[#2D6A4F]/20 hover:border-[#2D6A4F]/50',
      glyphClass: 'text-[#2D6A4F]',
      surfaceTintClass: 'bg-[#FDFBF7] hover:bg-[#F7F9F7]',
    };
  }

  if (card.tier === 1 || card.categoryKey === 'ascendant' || card.categoryKey === 'd9') {
    return {
      glyph,
      topRuleClass: 'bg-gradient-to-r from-[#B8965A]/70 via-[#B8965A]/30 to-transparent',
      borderClass: 'border-[#B8965A]/35 hover:border-[#B8965A]/80 shadow-xs',
      glyphClass: 'text-[#9A783D]',
      surfaceTintClass: 'bg-[#FDFBF7] hover:bg-[#FAF6ED]',
    };
  }

  return {
    glyph,
    topRuleClass: 'bg-[#8B8275]/25',
    borderClass: 'border-[#3D3830]/12 hover:border-[#3D3830]/35',
    glyphClass: 'text-[#5C5449]',
    surfaceTintClass: 'bg-[#FDFBF7] hover:bg-[#F8F4EC]',
  };
}

interface PersonalisedTopicCardItemProps {
  card: KnowledgeSeekerTopicCard;
  onOpen: () => void;
}

const PersonalisedTopicCardItem: React.FC<PersonalisedTopicCardItemProps> = ({
  card,
  onOpen,
}) => {
  const displayTitle = card.shortTitle || card.title;
  const cue = card.beginnerCue?.trim() || '';
  const visuals = resolveTopicCardVisuals(card);

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`group relative overflow-hidden w-full min-h-[118px] sm:min-h-[124px] rounded-2xl border px-4 pt-4 pb-3.5 transition-all duration-150 cursor-pointer flex flex-col justify-between text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8965A] hover:-translate-y-0.5 hover:shadow-sm ${visuals.surfaceTintClass} ${visuals.borderClass}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${visuals.topRuleClass}`}
      />

      <div className="flex items-center justify-between gap-2 w-full">
        <span
          aria-hidden="true"
          className={`text-[15px] leading-none font-medium tracking-tight select-none ${visuals.glyphClass}`}
        >
          {visuals.glyph}
        </span>
        <span className="text-[11px] font-mono tabular-nums text-[#8B8275]">
          {card.videoCount} {card.videoCount === 1 ? 'video' : 'videos'}
        </span>
      </div>

      <div className="mt-3 space-y-1">
        <h3 className="text-[14px] sm:text-[15px] font-bold leading-snug text-[#3D3830] group-hover:text-[#1F1C18] line-clamp-2">
          {displayTitle}
        </h3>
        {cue && (
          <p className="text-xs leading-relaxed text-[#5C5449] line-clamp-1">
            {cue}
          </p>
        )}
      </div>
    </button>
  );
};

interface ExploreFurtherActionButtonsProps {
  slug: string;
  title: string;
  searchKeywords?: string[];
  onCopied: () => void;
}

const ExploreFurtherActionButtons: React.FC<ExploreFurtherActionButtonsProps> = ({
  slug,
  title,
  searchKeywords,
  onCopied,
}) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const exploreLinks = useMemo(
    () =>
      buildExploreFurtherLinks({
        title,
        searchKeywords,
      }),
    [title, searchKeywords]
  );

  useEffect(() => {
    setCopied(false);
    setOpen(false);
  }, [slug]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handleCopyPhrase = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(exploreLinks.query);
      }
      setCopied(true);
      onCopied();
      window.setTimeout(() => {
        setCopied(false);
      }, 2200);
    } catch {
      onCopied();
    }
    setOpen(false);
  };

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Search externally or copy phrase"
        className={`${getEditorialActionButtonClass({ role: 'utility' })} !px-2 sm:!px-3`}
      >
        <Globe className={getEditorialActionIconClass({ role: 'utility' })} aria-hidden="true" />
        <span className="hidden sm:inline">Search web</span>
        <ChevronDown
          className={`h-3 w-3 text-[#8B8275] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1.5 z-40 w-48 rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] p-1.5 shadow-xl space-y-0.5"
        >
          <a
            role="menuitem"
            href={exploreLinks.googleUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Globe className="h-3.5 w-3.5 text-[#8B7355]" aria-hidden="true" />
              <span>Search Google</span>
            </span>
            <ExternalLink className="h-3 w-3 text-[#8B8275]" aria-hidden="true" />
          </a>

          <a
            role="menuitem"
            href={exploreLinks.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Play className="h-3.5 w-3.5 fill-[#C4302B] text-[#C4302B]" aria-hidden="true" />
              <span>Search YouTube</span>
            </span>
            <ExternalLink className="h-3 w-3 text-[#8B8275]" aria-hidden="true" />
          </a>

          <div className="my-1 border-t border-[#3D3830]/8" />

          <button
            role="menuitem"
            type="button"
            onClick={() => void handleCopyPhrase()}
            className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#2D6A4F]" aria-hidden="true" />
                <span className="text-[#2D6A4F]">Copied phrase</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#8B7355]" aria-hidden="true" />
                <span>Copy search phrase</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

interface PersonalisedTopicGalleryBannerProps {
  section: KnowledgeSeekerLibrarySection;
  profile: {
    name: string;
    shortName: string | null;
    isDefault: boolean;
    ascendantSign: string | null;
    d9AscendantSign?: string | null;
  } | null;
  planetProfiles?: KnowledgeDiscoverPlanetProfile[] | null;
  interpretationContext?: WhatItMeansContextValue;
  onAskCouncil: (prompt: string) => void;
  onCopied: () => void;
}

const PersonalisedTopicGalleryBanner: React.FC<PersonalisedTopicGalleryBannerProps> = ({
  section,
  profile,
  planetProfiles,
  interpretationContext,
  onAskCouncil,
  onCopied,
}) => {
  const isAstrologyCollection = section.collectionScope === 'astrology';
  const contextHeading = isAstrologyCollection
    ? section.themeGroup || 'Cosmic Library Collection'
    : null;

  const explanationText = isAstrologyCollection
    ? section.coverAccent
      ? `${section.coverAccent} · ${section.subtitle || section.chartFactLabel || ''}`
      : section.subtitle || section.chartFactLabel || ''
    : section.chartFactLabel || section.subtitle || '';

  const subjectMatch = useMemo(
    () =>
      resolveDiscoverSubjectMatch({
        topic: section,
        activeProfile: profile,
        planetProfiles,
      }),
    [section, profile, planetProfiles]
  );

  const showWhatItMeans = Boolean(interpretationContext?.isVisible && subjectMatch.matched);
  const lookupKey = subjectMatch.matched
    ? makeSubjectLookupKey({
        canonicalSubjectKey: subjectMatch.canonicalSubjectKey,
        scope: 'natal',
        temporalIntervalKey: 'natal',
      })
    : null;
  const costLabel = interpretationContext
    ? formatWhatItMeansCostLabel({
        policy: interpretationContext.policy,
        isPreviewMode: interpretationContext.isPreviewMode,
      })
    : null;

  const handleAskTopicCouncil = () => {
    const prompt = isAstrologyCollection
      ? `Explain "${section.title}" (${section.subtitle || 'Vedic astrology'}) and how it applies specifically in my Vedic birth chart.`
      : section.chartFactLabel
      ? `Explain what "${section.title}" (${section.chartFactLabel}) means in my Vedic birth chart, how it interacts with the rest of my chart, and key practical takeaways.`
      : `Explain what "${section.title}" means in my Vedic birth chart and how it interacts with the rest of my chart.`;
    onAskCouncil(prompt);
  };

  const askCouncilBtn = (
    <button
      type="button"
      onClick={handleAskTopicCouncil}
      className={`${getEditorialActionButtonClass({ role: 'council' })} ${
        showWhatItMeans ? 'flex-1 sm:flex-none' : ''
      }`}
    >
      <MessageSquare
        className={getEditorialActionIconClass({ role: 'council' })}
        aria-hidden="true"
      />
      <span>Ask</span>
    </button>
  );

  const webSearchPopover = (
    <ExploreFurtherActionButtons
      slug={section.slug}
      title={section.title}
      searchKeywords={section.searchKeywords}
      onCopied={onCopied}
    />
  );

  const headerContent = (
    <div className="min-w-0 space-y-0.5">
      {contextHeading && (
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#8B7355] truncate">
          {contextHeading}
        </div>
      )}
      <h2 className="font-cc-display text-lg sm:text-xl font-bold text-[#3D3830] leading-snug">
        {section.title}
      </h2>
      {explanationText && (
        <p className="text-xs sm:text-[13px] text-[#5C5449] leading-relaxed">
          {explanationText}
        </p>
      )}
      {!subjectMatch.matched && subjectMatch.truthLine && (
        <p className="text-xs text-[#6E665B] pt-0.5">{subjectMatch.truthLine}</p>
      )}
    </div>
  );

  return (
    <section
      aria-label={`Gallery header for ${section.title}`}
      className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] px-4 py-3.5 sm:px-5 sm:py-4 space-y-3 min-w-0"
    >
      {showWhatItMeans && subjectMatch.matched && interpretationContext ? (
        <WhatItMeansBlock
          profileId={interpretationContext.profileId}
          chartVersion={interpretationContext.chartVersion}
          conventionsHash={interpretationContext.conventionsHash}
          canonicalSubjectKey={subjectMatch.canonicalSubjectKey}
          scope="natal"
          temporalIntervalKey="natal"
          subjectLabel={subjectMatch.subjectLabel}
          subjectSummary={subjectMatch.subjectSummary}
          themeVariant="learning"
          presentation="sheet"
          showTeaser
          headerSlot={headerContent}
          actionsClassName="flex flex-wrap items-center gap-2 shrink-0 md:justify-end min-w-0"
          onAskCouncil={handleAskTopicCouncil}
          creditCostLabel={costLabel}
          creditCost={interpretationContext.policy?.creditCost ?? null}
          isAdminTestRun={Boolean(interpretationContext.policy?.isAdminTestRun)}
          isPreviewMode={interpretationContext.isPreviewMode}
          initialStatus={
            lookupKey ? interpretationContext.itemsByKey[lookupKey] || null : null
          }
          onStatusChange={interpretationContext.onStatusChange}
          trailingAction={
            <>
              {askCouncilBtn}
              {webSearchPopover}
            </>
          }
        />
      ) : (
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 min-w-0">
          {headerContent}
          {!showWhatItMeans && (
            <div className="flex flex-wrap items-center gap-2 shrink-0 md:justify-end">
              {askCouncilBtn}
              {webSearchPopover}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

interface TopicLibraryFooterBlockProps {
  section: KnowledgeSeekerLibrarySection;
  profileId: string | null;
  profile: {
    name: string;
    shortName: string | null;
    isDefault: boolean;
    ascendantSign: string | null;
    d9AscendantSign?: string | null;
  } | null;
  planetProfiles?: KnowledgeDiscoverPlanetProfile[] | null;
  interpretationContext?: WhatItMeansContextValue;
  isAdmin: boolean;
  isPreviewMode: boolean;
  onOpenVideo: (video: KnowledgeSeekerVideoCard) => void;
  onToggleCollection: (
    videoId: string,
    collectionType: 'watch_later' | 'favourite',
    currentlyActive: boolean
  ) => void;
  onExploreLibrary: (librarySlug: string) => void;
  onAskCouncil: (prompt: string) => void;
  onShare: (video: KnowledgeSeekerVideoCard) => void;
  onInspectVideo: (video: KnowledgeSeekerVideoCard) => void;
}

const TopicLibraryFooterBlock: React.FC<TopicLibraryFooterBlockProps> = ({
  section,
  profileId,
  isAdmin,
  isPreviewMode,
  onOpenVideo,
  onToggleCollection,
  onExploreLibrary,
  onAskCouncil,
  onShare,
  onInspectVideo,
}) => {
  const foundationalVideos = section.foundationalVideos || [];
  const isAstrologyCollection = section.collectionScope === 'astrology';
  const totalRenderedVideos = (section.videos?.length || 0) + foundationalVideos.length;

  const handleAskTopicCouncil = () => {
    const prompt = isAstrologyCollection
      ? `Explain "${section.title}" (${section.subtitle || 'Vedic astrology'}) and how it applies specifically in my Vedic birth chart.`
      : section.chartFactLabel
      ? `Explain what "${section.title}" (${section.chartFactLabel}) means in my Vedic birth chart, how it interacts with the rest of my chart, and key practical takeaways.`
      : `Explain what "${section.title}" means in my Vedic birth chart and how it interacts with the rest of my chart.`;
    onAskCouncil(prompt);
  };

  if (foundationalVideos.length === 0 && totalRenderedVideos < 3) {
    return null;
  }

  return (
    <div className="space-y-6 pt-2">
      {/* Supporting Learn More Videos strictly below topic videos ONLY when populated */}
      {foundationalVideos.length > 0 && (
        <section className="space-y-3 pt-4 border-t border-[#3D3830]/10">
          <div className="space-y-0.5">
            <h2 className="text-sm sm:text-base font-bold text-[#3D3830]">
              Learn More
            </h2>
            <p className="text-xs text-[#5C5449]">
              Supporting guides for {section.title}
            </p>
          </div>

          <div className="-mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0 flex gap-3.5 overflow-x-auto no-scrollbar snap-x snap-mandatory md:grid md:grid-cols-3 xl:grid-cols-4 md:gap-5 md:overflow-visible">
            {foundationalVideos.map((video) => (
              <div
                key={`foundation-${section.libraryId}-${video.id}`}
                className="w-[74vw] max-w-[290px] shrink-0 snap-start md:w-auto md:max-w-none"
              >
                <VideoCardItem
                  video={video}
                  profileId={profileId}
                  isAdmin={isAdmin}
                  isPreviewMode={isPreviewMode}
                  edgeToEdgeMobile={false}
                  showStartHereBadge={false}
                  onOpen={() => onOpenVideo(video)}
                  onToggleCollection={onToggleCollection}
                  onExploreLibrary={onExploreLibrary}
                  onAskCouncil={onAskCouncil}
                  onShare={onShare}
                  onInspectVideo={onInspectVideo}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Quiet single-line closing handoff only after scrolling past 3+ videos */}
      {totalRenderedVideos >= 3 && (
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-[#3D3830]/10 pt-4 text-xs text-[#6E665B]">
          <span>Still curious about {section.title}?</span>
          <button
            type="button"
            onClick={handleAskTopicCouncil}
            className="inline-flex items-center gap-1 font-semibold text-[#3D3830] underline decoration-[#B8965A]/60 underline-offset-4 hover:text-[#7A634C] transition-colors cursor-pointer"
          >
            <span>Ask your Council</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};

interface VideoCardItemProps {
  video: KnowledgeSeekerVideoCard;
  profileId: string | null;
  isAdmin: boolean;
  isPreviewMode: boolean;
  edgeToEdgeMobile: boolean;
  showStartHereBadge?: boolean;
  onOpen: () => void;
  onToggleCollection: (
    videoId: string,
    collectionType: 'watch_later' | 'favourite',
    currentlyActive: boolean
  ) => void;
  onExploreLibrary: (librarySlug: string) => void;
  onAskCouncil: (prompt: string) => void;
  onShare: (video: KnowledgeSeekerVideoCard) => void;
  onInspectVideo: (video: KnowledgeSeekerVideoCard) => void;
}

const VideoCardItem: React.FC<VideoCardItemProps> = ({
  video,
  profileId,
  isAdmin,
  isPreviewMode,
  edgeToEdgeMobile,
  showStartHereBadge = false,
  onOpen,
  onToggleCollection,
  onExploreLibrary,
  onAskCouncil,
  onShare,
  onInspectVideo,
}) => {
  const durationLabel = formatVideoDuration(video.durationSec);

  return (
    <article className="group flex flex-col">
      {/* Thumbnail (edge-to-edge 16:9 on mobile feed, rounded-xl on desktop/carousels) */}
      <div
        className={`relative aspect-video w-full overflow-hidden bg-[#EAE3D7] ${
          edgeToEdgeMobile ? 'rounded-none md:rounded-xl' : 'rounded-xl'
        }`}
      >
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Watch ${video.title}`}
          className="block w-full h-full cursor-pointer text-left"
        >
          <VideoThumbnailImage
            thumbnailUrl={video.thumbnailUrl}
            youtubeVideoId={video.youtubeVideoId}
            title={video.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </button>

        {/* Thumbnail Corner Quick-Toggles: Watch Later Bookmark & Favourite */}
        <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollection(video.id, 'watch_later', video.isWatchLater);
            }}
            aria-label={video.isWatchLater ? 'Remove from Watch Later' : 'Save to Watch Later'}
            aria-pressed={video.isWatchLater}
            title={video.isWatchLater ? 'Saved to Watch Later' : 'Watch Later'}
            className={`h-8 w-8 inline-flex items-center justify-center rounded-lg backdrop-blur-xs transition-colors cursor-pointer ${
              video.isWatchLater
                ? 'bg-[#2D6A4F]/90 text-white'
                : 'bg-[#1F2229]/70 text-[#FAF7F2] hover:bg-[#1F2229]/90'
            }`}
          >
            {video.isWatchLater ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollection(video.id, 'favourite', video.isFavourite);
            }}
            aria-label={video.isFavourite ? 'Remove from Favourites' : 'Add to Favourites'}
            aria-pressed={video.isFavourite}
            title={video.isFavourite ? 'Favourited' : 'Favourite'}
            className={`h-8 w-8 inline-flex items-center justify-center rounded-lg backdrop-blur-xs transition-colors cursor-pointer ${
              video.isFavourite
                ? 'bg-[#7A3E36]/92 text-white'
                : 'bg-[#1F2229]/70 text-[#FAF7F2] hover:bg-[#1F2229]/90'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${video.isFavourite ? 'fill-current' : ''}`}
            />
          </button>
        </div>

        {durationLabel && (
          <span className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-[#1F2229]/85 px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-[#FAF7F2]">
            {durationLabel}
          </span>
        )}
      </div>

      {/* Text & 3-dot Menu (never displays channel name) */}
      <div
        className={`flex items-start justify-between gap-2 pt-2.5 ${
          edgeToEdgeMobile ? 'px-4 sm:px-6 md:px-0.5' : 'px-0.5'
        }`}
      >
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpen}
            className="text-left text-sm font-semibold leading-snug text-[#3D3830] line-clamp-2 group-hover:text-[#1F1C18] cursor-pointer"
          >
            {video.title}
          </button>

          {showStartHereBadge && (
            <div className="mt-1 flex items-center gap-1.5 text-xs text-[#8B8275] truncate">
              <span className="font-semibold text-[#B8965A]">Start Here</span>
            </div>
          )}
        </div>

        <DiscoverVideoOptionsMenu
          video={video}
          profileId={profileId}
          isAdmin={isAdmin}
          isPreviewMode={isPreviewMode}
          onToggleCollection={onToggleCollection}
          onExploreLibrary={onExploreLibrary}
          onAskCouncil={onAskCouncil}
          onShare={onShare}
          onInspectVideo={onInspectVideo}
        />
      </div>
    </article>
  );
};

interface VideoThumbnailImageProps {
  thumbnailUrl?: string | null;
  youtubeVideoId?: string | null;
  title: string;
  className?: string;
}

const VideoThumbnailImage: React.FC<VideoThumbnailImageProps> = ({
  thumbnailUrl,
  youtubeVideoId,
  title,
  className = '',
}) => {
  const candidates = useMemo(() => {
    const list: string[] = [];
    const primary = typeof thumbnailUrl === 'string' ? thumbnailUrl.trim() : '';
    if (primary) list.push(primary);
    const ytId = typeof youtubeVideoId === 'string' ? youtubeVideoId.trim() : '';
    if (ytId) {
      const encoded = encodeURIComponent(ytId);
      const hq = `https://i.ytimg.com/vi/${encoded}/hqdefault.jpg`;
      const mq = `https://i.ytimg.com/vi/${encoded}/mqdefault.jpg`;
      if (!list.includes(hq)) list.push(hq);
      if (!list.includes(mq)) list.push(mq);
    }
    return list;
  }, [thumbnailUrl, youtubeVideoId]);

  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [thumbnailUrl, youtubeVideoId]);

  const currentSrc = candidates[candidateIdx];
  if (!currentSrc) {
    return (
      <div className="w-full h-full flex items-center justify-center text-[#8B8275]">
        <Play className="h-8 w-8" />
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={title}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setCandidateIdx((prev) => prev + 1)}
      className={className}
    />
  );
};

interface ScrollableTabRowProps {
  children: React.ReactNode;
  rowName: string;
  ariaLabel: string;
  measureKey: string;
  activeKey?: string | null;
  className?: string;
  innerClassName?: string;
}

const ScrollableTabRow: React.FC<ScrollableTabRowProps> = ({
  children,
  rowName,
  ariaLabel,
  measureKey,
  activeKey,
  className = '',
  innerClassName = '',
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollState, setScrollState] = useState({
    hasOverflow: false,
    canScrollLeft: false,
    canScrollRight: false,
  });

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const hasOverflow = maxScroll > 6;
    const canScrollLeft = el.scrollLeft > 4;
    const canScrollRight = el.scrollLeft < maxScroll - 4;
    setScrollState((prev) =>
      prev.hasOverflow === hasOverflow &&
      prev.canScrollLeft === canScrollLeft &&
      prev.canScrollRight === canScrollRight
        ? prev
        : { hasOverflow, canScrollLeft, canScrollRight }
    );
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(updateScrollState);
    const el = scrollRef.current;
    let observer: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => updateScrollState());
      observer.observe(el);
    }
    window.addEventListener('resize', updateScrollState);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateScrollState);
      observer?.disconnect();
    };
  }, [updateScrollState, measureKey]);

  // Smoothly scroll ONLY the horizontal chip track so the selected chip is brought into view without vertical page jumps
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const raf = window.requestAnimationFrame(() => {
      const activeChip = container.querySelector<HTMLElement>('[data-active="true"]');
      if (!activeChip) return;
      const containerRect = container.getBoundingClientRect();
      const chipRect = activeChip.getBoundingClientRect();
      const currentLeft = container.scrollLeft;
      const chipOffsetInTrack = chipRect.left - containerRect.left + currentLeft;
      const desiredLeft = chipOffsetInTrack - (container.clientWidth - chipRect.width) / 2;
      const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
      const clampedLeft = Math.max(0, Math.min(maxScroll, desiredLeft));
      if (Math.abs(clampedLeft - currentLeft) > 4) {
        container.scrollTo({ left: clampedLeft, behavior: 'smooth' });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeKey, measureKey]);

  const slideByDirection = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(200, Math.round(el.clientWidth * 0.65));
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  return (
    <div className={`flex items-center gap-2 min-w-0 ${className}`}>
      <div className="relative flex-1 min-w-0">
        {scrollState.canScrollLeft && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-[#FAF7F2] to-transparent"
          />
        )}
        <div
          ref={scrollRef}
          onScroll={updateScrollState}
          className={`w-full min-w-0 flex items-center overflow-x-auto no-scrollbar scroll-smooth py-0.5 ${innerClassName}`}
        >
          {children}
        </div>
        {scrollState.canScrollRight && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#FAF7F2] to-transparent"
          />
        )}
      </div>

      {scrollState.hasOverflow && (
        <div
          role="group"
          aria-label={ariaLabel}
          className="hidden md:inline-flex items-center shrink-0 rounded-xl border border-[#3D3830]/12 bg-[#FFFFFF] shadow-[var(--cc-shadow-xs)] overflow-hidden"
        >
          <button
            type="button"
            onClick={() => slideByDirection('left')}
            disabled={!scrollState.canScrollLeft}
            aria-label={`Slide ${rowName} left`}
            title={`Slide ${rowName} left`}
            className="inline-flex items-center justify-center w-8 h-8 text-[#3D3830] hover:bg-[#EFEAE0]/60 disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer border-r border-[#3D3830]/10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => slideByDirection('right')}
            disabled={!scrollState.canScrollRight}
            aria-label={`Slide ${rowName} right`}
            title={`Slide ${rowName} right`}
            className="inline-flex items-center justify-center w-8 h-8 text-[#3D3830] hover:bg-[#EFEAE0]/60 disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default DiscoverVideosPage;
