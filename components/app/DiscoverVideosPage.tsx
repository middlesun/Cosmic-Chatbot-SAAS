import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  Film,
  Globe,
  Grid2x2,
  Heart,
  History,
  ListTree,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import CustomSelect, { type CustomSelectOption } from './CustomSelect';
import AdminVideoInspectDrawer from './discover/AdminVideoInspectDrawer';
import DiscoverVideoOptionsMenu from './discover/DiscoverVideoOptionsMenu';
import {
  buildPreviewDiscoverContext,
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverLibraryDetail,
} from './previewFixtures';
import {
  DISCOVER_ACTIVE_PROFILE_KEY,
  DISCOVER_SAVED_STATE_KEY,
  DISCOVER_VIEW_MODE_PREF_KEY,
  VIDEO_LANGUAGE_OPTIONS,
  buildExploreFurtherLinks,
  formatVideoDuration,
  normalizeKnowledgeDiscoveryLens,
  type DiscoverBrowseSavedState,
  type KnowledgeDiscoveryLens,
  type KnowledgeDiscoveryViewMode,
  type KnowledgeSeekerContextResponse,
  type KnowledgeSeekerFeedResponse,
  type KnowledgeSeekerLibraryDetailResponse,
  type KnowledgeSeekerLibrarySection,
  type KnowledgeSeekerTopicCard,
  type KnowledgeSeekerVideoCard,
  type KnowledgeUserCollectionType,
} from './discover/discoverTypes';

function makeFreshSeed(): string {
  return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function readStoredViewModePref(): KnowledgeDiscoveryViewMode | null {
  try {
    const raw = localStorage.getItem(DISCOVER_VIEW_MODE_PREF_KEY);
    if (raw === 'feed' || raw === 'library' || raw === 'grid') return raw;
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

const DiscoverVideosPage: React.FC = () => {
  const { appUser, isPreviewMode, getAccessToken } = useAuth();
  const navigate = useNavigate();
  const { slug: routeLibrarySlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const savedState = useMemo(() => readSavedBrowseState(), []);
  const savedViewPref = useMemo(() => readStoredViewModePref(), []);

  const [contextData, setContextData] = useState<KnowledgeSeekerContextResponse | null>(null);
  const [profileId, setProfileId] = useState<string | null>(() => {
    const urlProf = searchParams.get('profileId');
    if (urlProf) return urlProf;
    if (savedState?.profileId) return savedState.profileId;
    try {
      return localStorage.getItem(DISCOVER_ACTIVE_PROFILE_KEY);
    } catch {
      return null;
    }
  });

  const [lens, setLens] = useState<KnowledgeDiscoveryLens>(() => {
    const urlLens = searchParams.get('lens');
    if (urlLens) {
      return normalizeKnowledgeDiscoveryLens(urlLens);
    }
    if (savedState?.lens) {
      return normalizeKnowledgeDiscoveryLens(savedState.lens);
    }
    return 'my_chart';
  });

  const [activeCategory, setActiveCategory] = useState<string>(
    () => searchParams.get('category') || savedState?.activeCategory || 'all'
  );
  const [activeTopicSlug, setActiveTopicSlug] = useState<string | null>(
    () => routeLibrarySlug || searchParams.get('topic') || savedState?.activeTopicSlug || null
  );

  const [viewMode, setViewMode] = useState<KnowledgeDiscoveryViewMode>(() => {
    if (routeLibrarySlug) return 'library';
    if (savedViewPref) return savedViewPref;
    if (savedState?.viewMode) return savedState.viewMode;
    return lens === 'astrology' || activeCategory !== 'all' || Boolean(activeTopicSlug)
      ? 'library'
      : 'feed';
  });
  const [topicStripExpanded, setTopicStripExpanded] = useState<boolean>(false);

  const [searchInput, setSearchInput] = useState<string>(() => savedState?.searchQuery || '');
  const [debouncedSearch, setDebouncedSearch] = useState<string>(() => savedState?.searchQuery || '');
  const [showSearchBar, setShowSearchBar] = useState<boolean>(() => Boolean(savedState?.searchQuery));
  const [seed, setSeed] = useState<string>(() => savedState?.seed || makeFreshSeed());
  const [page, setPage] = useState<number>(1);

  const [feedData, setFeedData] = useState<KnowledgeSeekerFeedResponse | null>(null);
  const [accumulatedFeedVideos, setAccumulatedFeedVideos] = useState<KnowledgeSeekerVideoCard[]>([]);
  const [focusedLibraryDetail, setFocusedLibraryDetail] =
    useState<KnowledgeSeekerLibraryDetailResponse | null>(null);

  const [loadingContext, setLoadingContext] = useState<boolean>(!isPreviewMode);
  const [loadingFeed, setLoadingFeed] = useState<boolean>(!isPreviewMode);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Utility Popovers & Drawers
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [savingLanguage, setSavingLanguage] = useState(false);
  const [showCollectionsDrawer, setShowCollectionsDrawer] = useState(false);
  const [activeCollectionTab, setActiveCollectionTab] =
    useState<KnowledgeUserCollectionType>('watch_later');
  const [collectionVideos, setCollectionVideos] = useState<KnowledgeSeekerVideoCard[]>([]);
  const [loadingCollections, setLoadingCollections] = useState(false);

  const [inspectTarget, setInspectTarget] = useState<KnowledgeSeekerVideoCard | null>(null);
  const [previewLoginPrompt, setPreviewLoginPrompt] = useState<string | null>(null);
  const [showPreviewSampleBanner, setShowPreviewSampleBanner] = useState<boolean>(true);
  const [previewLiveCatalog, setPreviewLiveCatalog] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Mobile sticky nav scroll-down collapse / scroll-up reveal
  const [mobileNavHidden, setMobileNavHidden] = useState(false);
  const rootContainerRef = useRef<HTMLDivElement | null>(null);
  const lastScrollYRef = useRef<number>(0);
  const restoredScrollRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // Sync route param /:slug when navigating directly to /app/videos/library/:slug
  useEffect(() => {
    if (routeLibrarySlug) {
      setActiveTopicSlug(routeLibrarySlug);
      setViewMode('library');
    } else if (!searchParams.get('topic') && activeTopicSlug && !savedState?.activeTopicSlug) {
      // keep state cleanly controlled
    }
  }, [routeLibrarySlug]); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Mobile sticky nav auto-hide on scroll down, reveal on scroll up
  useEffect(() => {
    const getScrollContainer = (): HTMLElement | null =>
      rootContainerRef.current?.closest('.md\\:overflow-y-auto') as HTMLElement | null;

    const handleScroll = (currentTop: number) => {
      if (window.innerWidth >= 768) {
        setMobileNavHidden(false);
        return;
      }
      const delta = currentTop - lastScrollYRef.current;
      if (currentTop < 80) {
        setMobileNavHidden(false);
      } else if (delta > 12) {
        setMobileNavHidden(true);
      } else if (delta < -8) {
        setMobileNavHidden(false);
      }
      lastScrollYRef.current = currentTop;
    };

    const onWindowScroll = () => handleScroll(window.scrollY || 0);
    const scrollEl = getScrollContainer();
    const onElScroll = () => handleScroll(scrollEl?.scrollTop || 0);

    window.addEventListener('scroll', onWindowScroll, { passive: true });
    scrollEl?.addEventListener('scroll', onElScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onWindowScroll);
      scrollEl?.removeEventListener('scroll', onElScroll);
    };
  }, []);

  // Load initial user context (or public live preview context when unauthenticated in Preview mode)
  const loadContext = useCallback(async () => {
    if (isPreviewMode) {
      setLoadingContext(true);
      try {
        const res = await fetch('/api/public/knowledge/context');
        if (res.ok) {
          const body = await res.json();
          if (body?.live === true) {
            const ctx = body as KnowledgeSeekerContextResponse;
            setContextData(ctx);
            setPreviewLiveCatalog(true);
            if (ctx.activeProfileId && ctx.activeProfileId !== profileId) {
              setProfileId(ctx.activeProfileId);
            }
            setLoadingContext(false);
            return;
          }
        }
      } catch {
        // Fallback cleanly to local preview fixtures
      }
      const previewCtx = buildPreviewDiscoverContext();
      setContextData(previewCtx);
      setPreviewLiveCatalog(false);
      if (previewCtx.activeProfileId && previewCtx.activeProfileId !== profileId) {
        setProfileId(previewCtx.activeProfileId);
      }
      setLoadingContext(false);
      return;
    }
    setLoadingContext(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        setLoadingContext(false);
        return;
      }
      const qs = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
      const res = await fetch(`/api/knowledge/context${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to load profile context');
      }
      const data = (await res.json()) as KnowledgeSeekerContextResponse;
      setContextData(data);
      if (data.activeProfileId && data.activeProfileId !== profileId) {
        setProfileId(data.activeProfileId);
        try {
          localStorage.setItem(DISCOVER_ACTIVE_PROFILE_KEY, data.activeProfileId);
        } catch {
          // ignore
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load video context.');
    } finally {
      setLoadingContext(false);
    }
  }, [getAccessToken, isPreviewMode, profileId]);

  useEffect(() => {
    void loadContext();
  }, [loadContext]);

  // Load feed or focused library detail
  const loadFeed = useCallback(
    async (targetPage = 1, append = false) => {
      if (isPreviewMode) {
        if (append) setLoadingMore(true);
        else setLoadingFeed(true);

        try {
          if (routeLibrarySlug) {
            const res = await fetch(
              `/api/public/knowledge/library/${encodeURIComponent(routeLibrarySlug)}`
            );
            if (res.ok) {
              const body = await res.json();
              if (body?.live === true && body.library) {
                setFocusedLibraryDetail(body as KnowledgeSeekerLibraryDetailResponse);
                setPreviewLiveCatalog(true);
                setLoadingFeed(false);
                setLoadingMore(false);
                return;
              }
            }
          } else {
            const params = new URLSearchParams();
            params.set('lens', lens);
            params.set('category', activeCategory);
            if (activeTopicSlug) params.set('topicSlug', activeTopicSlug);
            params.set('viewMode', viewMode);
            if (debouncedSearch) params.set('search', debouncedSearch);
            params.set('seed', seed);
            params.set('page', String(targetPage));
            params.set('limit', '24');

            const res = await fetch(`/api/public/knowledge/feed?${params.toString()}`);
            if (res.ok) {
              const body = await res.json();
              if (body?.live === true) {
                const typed = body as KnowledgeSeekerFeedResponse;
                setFocusedLibraryDetail(null);
                setFeedData(typed);
                setPreviewLiveCatalog(true);
                if (append) {
                  setAccumulatedFeedVideos((prev) => {
                    const seen = new Set(prev.map((v) => v.id));
                    return [...prev, ...typed.feedVideos.filter((v) => !seen.has(v.id))];
                  });
                } else {
                  setAccumulatedFeedVideos(typed.feedVideos);
                }
                setLoadingFeed(false);
                setLoadingMore(false);
                return;
              }
            }
          }
        } catch {
          // Fall through cleanly to offline fixtures
        }

        setPreviewLiveCatalog(false);
        if (routeLibrarySlug) {
          const detail = buildPreviewDiscoverLibraryDetail(routeLibrarySlug);
          setFocusedLibraryDetail(detail);
        } else {
          setFocusedLibraryDetail(null);
          const previewFeed = buildPreviewDiscoverFeed({
            lens,
            activeCategory,
            activeTopicSlug,
            viewMode,
            searchQuery: debouncedSearch,
            seed,
          });
          setFeedData(previewFeed);
          setAccumulatedFeedVideos(previewFeed.feedVideos);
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
          const res = await fetch(
            `/api/knowledge/library/${encodeURIComponent(routeLibrarySlug)}${qs}`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          const body = await res.json();
          if (!res.ok) throw new Error(body.error || 'Failed to load topic library.');
          setFocusedLibraryDetail(body as KnowledgeSeekerLibraryDetailResponse);
        } else {
          setFocusedLibraryDetail(null);
          const params = new URLSearchParams();
          if (profileId) params.set('profileId', profileId);
          params.set('lens', lens);
          params.set('category', activeCategory);
          if (activeTopicSlug) params.set('topicSlug', activeTopicSlug);
          params.set('viewMode', viewMode);
          if (debouncedSearch) params.set('search', debouncedSearch);
          params.set('seed', seed);
          params.set('page', String(targetPage));
          params.set('limit', '24');

          const res = await fetch(`/api/knowledge/feed?${params.toString()}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const body = await res.json();
          if (!res.ok) throw new Error(body.error || 'Failed loading video library.');
          const typed = body as KnowledgeSeekerFeedResponse;
          setFeedData(typed);
          if (append) {
            setAccumulatedFeedVideos((prev) => {
              const seen = new Set(prev.map((v) => v.id));
              return [...prev, ...typed.feedVideos.filter((v) => !seen.has(v.id))];
            });
          } else {
            setAccumulatedFeedVideos(typed.feedVideos);
          }
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load videos.');
      } finally {
        setLoadingFeed(false);
        setLoadingMore(false);
      }
    },
    [
      activeCategory,
      activeTopicSlug,
      debouncedSearch,
      getAccessToken,
      isPreviewMode,
      lens,
      profileId,
      routeLibrarySlug,
      seed,
      viewMode,
    ]
  );

  useEffect(() => {
    void loadFeed(1, false);
  }, [loadFeed]);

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
      activeTopicSlug,
      libraryRouteSlug: routeLibrarySlug || null,
      viewMode,
      searchQuery: searchInput,
      seed,
      scrollTop,
    };
    try {
      sessionStorage.setItem(DISCOVER_SAVED_STATE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [activeCategory, activeTopicSlug, lens, profileId, routeLibrarySlug, searchInput, seed, viewMode]);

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
    setPage(1);
    try {
      localStorage.setItem(DISCOVER_ACTIVE_PROFILE_KEY, nextId);
    } catch {
      // ignore
    }
    if (routeLibrarySlug) {
      navigate(`/app/videos/library/${encodeURIComponent(routeLibrarySlug)}?profileId=${encodeURIComponent(nextId)}`);
    }
  };

  const handleSelectLens = (nextLens: KnowledgeDiscoveryLens) => {
    if (routeLibrarySlug) {
      navigate('/app/videos');
    }
    setLens(nextLens);
    setActiveCategory('all');
    setActiveTopicSlug(null);
    setPage(1);
    if (!readStoredViewModePref()) {
      setViewMode(nextLens === 'astrology' ? 'library' : 'feed');
    }
  };

  const handleSelectCategory = (nextCat: string) => {
    if (routeLibrarySlug) {
      navigate('/app/videos');
    }
    setActiveCategory(nextCat);
    setActiveTopicSlug(null);
    setPage(1);
    if (!readStoredViewModePref()) {
      setViewMode(lens === 'astrology' || nextCat !== 'all' ? 'library' : 'feed');
    }
  };

  const handleSelectTopic = (nextTopicSlug: string | null) => {
    if (routeLibrarySlug) {
      navigate('/app/videos');
    }
    setActiveTopicSlug(nextTopicSlug);
    setPage(1);
    if (!readStoredViewModePref()) {
      setViewMode(
        lens === 'astrology' || nextTopicSlug !== null || activeCategory !== 'all'
          ? 'library'
          : 'feed'
      );
    }
  };

  const handleToggleViewMode = (nextMode: KnowledgeDiscoveryViewMode) => {
    setViewMode(nextMode);
    try {
      localStorage.setItem(DISCOVER_VIEW_MODE_PREF_KEY, nextMode);
    } catch {
      // ignore
    }
  };

  const handleRefreshFeed = () => {
    setSeed(makeFreshSeed());
    setPage(1);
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

    // Optimistic update across feed, library sections, focused library, and collection drawer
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

    setAccumulatedFeedVideos(applyFlag);
    setFeedData((prev) =>
      prev
        ? {
            ...prev,
            feedVideos: applyFlag(prev.feedVideos),
            librarySections: prev.librarySections.map((sec) => ({
              ...sec,
              videos: applyFlag(sec.videos),
              foundationalVideos: sec.foundationalVideos
                ? applyFlag(sec.foundationalVideos)
                : sec.foundationalVideos,
            })),
          }
        : prev
    );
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
      void loadFeed(1, false);
    }
  };

  const loadCollectionsList = useCallback(
    async (tab: KnowledgeUserCollectionType) => {
      if (isPreviewMode) return;
      setLoadingCollections(true);
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch(`/api/knowledge/collections?type=${tab}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const body = await res.json();
        if (res.ok && Array.isArray(body.items)) {
          setCollectionVideos(body.items as KnowledgeSeekerVideoCard[]);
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
    focusedLibraryDetail?.profile || feedData?.profile || contextData?.profiles.find((p) => p.id === profileId) || null;

  const isAdminUser = Boolean(appUser?.is_admin && !isPreviewMode);
  const categories = feedData?.categories || [];
  const topics = feedData?.topics || [];
  const topicCards = feedData?.topicCards || [];
  const librarySections = feedData?.librarySections || [];
  const focusedFeedOrLibrarySection: KnowledgeSeekerLibrarySection | null =
    !routeLibrarySlug && activeTopicSlug
      ? librarySections.find((s) => s.slug === activeTopicSlug) || librarySections[0] || null
      : null;
  const savedCountTotal =
    (contextData?.collectionCounts.watchLater || 0) +
    (contextData?.collectionCounts.favourite || 0);

  return (
    <div ref={rootContainerRef} className="w-full min-w-0 pb-14">
      {/* Header */}
      <div className="flex flex-col gap-4 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {routeLibrarySlug ? (
              <button
                type="button"
                onClick={() => {
                  setSearchParams({});
                  navigate('/app/videos');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] mb-1.5 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Discover Yourself</span>
              </button>
            ) : null}
            <h1 className="font-cc-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#3D3830]">
              {focusedLibraryDetail?.library.title || 'Discover Yourself'}
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-[#5C5449]">
              {focusedLibraryDetail?.library
                ? focusedLibraryDetail.library.collectionScope === 'astrology'
                  ? focusedLibraryDetail.library.coverAccent
                    ? `${focusedLibraryDetail.library.coverAccent} · ${
                        focusedLibraryDetail.library.subtitle ||
                        focusedLibraryDetail.library.chartFactLabel
                      }`
                    : focusedLibraryDetail.library.subtitle ||
                      focusedLibraryDetail.library.chartFactLabel
                  : focusedLibraryDetail.library.chartFactLabel || focusedLibraryDetail.library.subtitle
                : lens === 'astrology'
                ? 'Curated collections across symbolism, psychology, mythology & astrological inquiry'
                : activeProfileSummary?.ascendantSign
                ? `Personalised Vedic library for ${
                    activeProfileSummary.isDefault
                      ? 'your'
                      : `${activeProfileSummary.shortName || activeProfileSummary.name}'s`
                  } ${activeProfileSummary.ascendantSign} Ascendant chart`
                : 'Your personal Vedic astrology video library'}
            </p>
          </div>

          {/* Top Right Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowSearchBar((prev) => !prev)}
              aria-label="Search videos"
              aria-expanded={showSearchBar}
              className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                showSearchBar || debouncedSearch
                  ? 'bg-[#4A453D] text-[#FAF7F2] border-[#4A453D]'
                  : 'bg-[#FDFBF7] text-[#3D3830] border-[#3D3830]/12 hover:bg-[#F1ECE3]'
              }`}
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowCollectionsDrawer(true)}
              aria-label="Open My Video Library"
              className="relative inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] px-3 py-2.5 text-xs font-semibold text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              <Bookmark className="h-4 w-4 text-[#8B7355]" />
              <span className="hidden sm:inline">My Library</span>
              {savedCountTotal > 0 && (
                <span className="text-[11px] font-mono tabular-nums text-[#8B8275]">
                  {savedCountTotal}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowLanguageModal(true)}
              aria-label="Video caption & player language"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] px-2.5 py-2.5 text-xs font-semibold text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              <Globe className="h-4 w-4 text-[#8B7355]" />
              <span className="uppercase text-[11px] font-mono">
                {contextData?.preferredVideoLanguage || 'en'}
              </span>
            </button>
          </div>
        </div>

        {/* Profile Selector + Segmented Lens Bar */}
        {!routeLibrarySlug && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 min-w-0">
            {/* Segmented Lens: My Chart | Life Areas | Astrology */}
            <ScrollableTabRow
              rowName="view lenses"
              ariaLabel="Scroll discovery lenses"
              measureKey={lens}
              className="max-w-full"
              innerClassName="gap-1 rounded-2xl bg-[#F1ECE3] border border-[#3D3830]/10 p-1"
            >
              {(
                [
                  { key: 'my_chart', label: 'My Chart' },
                  { key: 'life_areas', label: 'Life Areas' },
                  { key: 'astrology', label: 'Astrology' },
                ] as const
              ).map((item) => {
                const active = lens === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectLens(item.key)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs border border-[#3D3830]/10'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </ScrollableTabRow>

            {/* Compact Profile Switcher (chart-matched lenses only) */}
            {lens !== 'astrology' && profileOptions.length > 0 && (
              <div className="w-44 sm:w-52 shrink-0">
                <CustomSelect
                  value={profileId || ''}
                  onChange={handleSelectProfile}
                  options={profileOptions}
                  placeholder="Select profile"
                  ariaLabel="Active birth profile"
                  size="sm"
                  align="right"
                  minMenuWidth={240}
                  icon={<User className="h-3.5 w-3.5" />}
                />
              </div>
            )}
          </div>
        )}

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
                  ? 'Search Astrology collections, themes, or videos...'
                  : 'Search videos, placements, dashas, yogas, or houses...'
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

      {/* Sticky Two-Row Horizontal Navigation (slides behind mobile header on scroll-down with zero layout jitter) */}
      {!routeLibrarySlug && (
        <div
          className={`sticky top-[58px] md:top-0 z-20 -mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0 py-2.5 bg-[#FAF7F2]/92 backdrop-blur-md border-y border-[#3D3830]/10 transition-transform transition-opacity duration-200 will-change-transform ${
            mobileNavHidden
              ? '-translate-y-full opacity-0 pointer-events-none md:translate-y-0 md:opacity-100 md:pointer-events-auto'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <div className="space-y-2">
            {/* Row 1: Broad Categories / Life Areas */}
            <ScrollableTabRow
              rowName="category tabs"
              ariaLabel="Scroll category tabs"
              measureKey={`${lens}:${categories.map((c) => c.key).join('|')}:${activeCategory}`}
              innerClassName="gap-1.5 pb-0.5"
            >
              {categories.map((cat) => {
                const isActive = activeCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => handleSelectCategory(cat.key)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#4A453D] text-[#FAF7F2]'
                        : 'bg-[#EAE3D7]/70 text-[#5C5449] hover:bg-[#EAE3D7] hover:text-[#3D3830]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </ScrollableTabRow>

            {/* Row 2: Dynamic Chart-Matched Topics within Category */}
            {topics.length > 0 && (
              <ScrollableTabRow
                rowName="topic tabs"
                ariaLabel="Scroll topic tabs"
                measureKey={`${lens}:${activeCategory}:${topics.map((t) => t.slug).join('|')}`}
                innerClassName="gap-1.5 pb-0.5"
              >
                <button
                  type="button"
                  onClick={() => handleSelectTopic(null)}
                  className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    activeTopicSlug === null
                      ? 'bg-[#3D3830]/10 border-[#3D3830]/35 text-[#3D3830] font-semibold'
                      : 'bg-[#FDFBF7] border-[#3D3830]/12 text-[#5C5449] hover:text-[#3D3830]'
                  }`}
                >
                  All Topics
                </button>
                {topics.map((topic) => {
                  const isActive = activeTopicSlug === topic.slug;
                  return (
                    <button
                      key={topic.slug}
                      type="button"
                      onClick={() => handleSelectTopic(isActive ? null : topic.slug)}
                      className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#4A453D] border-[#4A453D] text-[#FAF7F2] font-semibold'
                          : 'bg-[#FDFBF7] border-[#3D3830]/12 text-[#5C5449] hover:border-[#3D3830]/30 hover:text-[#3D3830]'
                      }`}
                    >
                      {topic.title}
                    </button>
                  );
                })}
              </ScrollableTabRow>
            )}

            {/* Sub-bar: Mode Switcher (Feed | By Library | Grid) & Refresh */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="text-[11px] font-medium text-[#8B8275] truncate">
                {viewMode === 'feed'
                  ? `${lens === 'astrology' ? 'Astrology discoveries' : 'Balanced discoveries'}${
                      feedData?.totalFeedVideos ? ` · ${feedData.totalFeedVideos} videos` : ''
                    }`
                  : viewMode === 'grid'
                  ? `${topicCards.length} ${
                      lens === 'astrology'
                        ? topicCards.length === 1
                          ? 'curated collection'
                          : 'curated collections'
                        : topicCards.length === 1
                        ? 'personalised topic'
                        : 'personalised topics'
                    }`
                  : `${librarySections.length} ${
                      lens === 'astrology'
                        ? librarySections.length === 1
                          ? 'curated collection'
                          : 'curated collections'
                        : librarySections.length === 1
                        ? 'curated library'
                        : 'curated libraries'
                    }`}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {viewMode === 'feed' && (
                  <button
                    type="button"
                    onClick={handleRefreshFeed}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7]/60 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                )}

                <div className="inline-flex items-center rounded-xl bg-[#EAE3D7]/80 border border-[#3D3830]/10 p-0.5">
                  <button
                    type="button"
                    onClick={() => handleToggleViewMode('feed')}
                    aria-label="Video feed view"
                    aria-pressed={viewMode === 'feed'}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      viewMode === 'feed'
                        ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    <Film className="h-3.5 w-3.5" />
                    <span>Feed</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleViewMode('library')}
                    aria-label="Grouped by library view"
                    aria-pressed={viewMode === 'library'}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      viewMode === 'library'
                        ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    <ListTree className="h-3.5 w-3.5" />
                    <span>By Library</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleViewMode('grid')}
                    aria-label="Personalised topic cards grid view"
                    aria-pressed={viewMode === 'grid'}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    <Grid2x2 className="h-3.5 w-3.5" />
                    <span>Grid</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inline Preview Auth Prompt / Sample Notice Banner (shown without window.alert) */}
      {isPreviewMode && (previewLoginPrompt || showPreviewSampleBanner) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FDFBF7] border border-[#B8965A]/35 px-4 py-3 text-xs text-[#3D3830] shadow-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-4 w-4 text-[#B8965A] shrink-0" />
            <span>
              {previewLoginPrompt ||
                (previewLiveCatalog
                  ? 'Previewing the live video library for our sample Virgo chart. Sign in to personalise discoveries for your own birth chart.'
                  : 'Preview mode shows a curated 18-video sample offline. Sign in to browse the full live video library matched to your birth chart.')}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/app/login')}
              className="rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] transition-colors cursor-pointer"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                if (previewLoginPrompt) setPreviewLoginPrompt(null);
                else setShowPreviewSampleBanner(false);
              }}
              aria-label="Dismiss preview notice"
              className="p-1 rounded-full text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Error State */}
      {errorMsg && !isPreviewMode && (
        <div className="mt-5 rounded-2xl bg-[#7A3E36]/10 border border-[#7A3E36]/20 px-4 py-3 text-xs text-[#7A3E36]">
          {errorMsg}
        </div>
      )}

      {/* Loading Skeleton */}
      {(loadingFeed || loadingContext) && (!isPreviewMode || (!feedData && !focusedLibraryDetail)) && (
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="space-y-2.5 animate-pulse">
              <div className="aspect-video w-full bg-[#EAE3D7] md:rounded-xl" />
              <div className="h-4 w-4/5 bg-[#EAE3D7] rounded" />
              <div className="h-3 w-1/2 bg-[#EAE3D7]/70 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* MAIN CONTENT BODY (Renders both authenticated and Preview Mode cleanly) */}
      {(!loadingFeed || Boolean(feedData) || Boolean(focusedLibraryDetail)) && (
        <div className="mt-4 space-y-5">
          {/* Expandable / Collapsible Personalised Topic Card Grid inside Feed & Library */}
          {!routeLibrarySlug &&
            (viewMode === 'feed' || viewMode === 'library') &&
            (lens === 'my_chart' || lens === 'life_areas') &&
            topicCards.length > 0 && (
              <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7]/90 px-4 py-3 shadow-xs">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setTopicStripExpanded((prev) => !prev)}
                    aria-expanded={topicStripExpanded}
                    className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer group"
                  >
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#F1ECE3] border border-[#3D3830]/10 text-[#B8965A] shrink-0">
                      <Grid2x2 className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#3D3830] group-hover:text-[#1F1C18] truncate">
                        Your Chart Topics
                        <span className="ml-1.5 font-mono tabular-nums text-[11px] font-normal text-[#8B8275]">
                          ({topicCards.length})
                        </span>
                      </div>
                      <div className="text-[11px] text-[#8B8275] truncate">
                        {topicStripExpanded
                          ? 'Tap any placement card to open its full video library'
                          : 'Expand placement cards for your selected chart'}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {topicStripExpanded && (
                      <button
                        type="button"
                        onClick={() => handleToggleViewMode('grid')}
                        className="hidden sm:inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[#8B7355] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                      >
                        <span>Full Grid</span>
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setTopicStripExpanded((prev) => !prev)}
                      aria-label={topicStripExpanded ? 'Collapse your chart topics' : 'Expand your chart topics'}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] hover:bg-[#F1ECE3] px-2.5 py-1.5 text-[11px] font-semibold text-[#3D3830] transition-colors cursor-pointer"
                    >
                      <span>{topicStripExpanded ? 'Hide' : 'Explore'}</span>
                      {topicStripExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {topicStripExpanded && (
                  <div className="mt-3.5 pt-3 border-t border-[#3D3830]/10">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                      {topicCards.slice(0, 12).map((card) => (
                        <PersonalisedTopicCardItem
                          key={card.slug}
                          card={card}
                          compact
                          onOpen={() => handleExploreLibrary(card.slug)}
                        />
                      ))}
                    </div>
                    {topicCards.length > 12 && (
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleToggleViewMode('grid')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B7355] hover:text-[#3D3830] cursor-pointer"
                        >
                          <span>View all {topicCards.length} topic cards in Grid View</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

          {/* Focused Single Library Route (/app/videos/library/:slug) */}
          {routeLibrarySlug && focusedLibraryDetail ? (
            <div className="space-y-8">
              {focusedLibraryDetail.library.videos.length === 0 ? (
                <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#3D3830]">No published videos in this topic yet</p>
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
                isAdmin={isAdminUser}
                isPreviewMode={isPreviewMode}
                onOpenVideo={openVideoWatchPage}
                onToggleCollection={handleToggleCollection}
                onExploreLibrary={handleExploreLibrary}
                onAskCouncil={handleAskCouncil}
                onShare={handleShareVideo}
                onInspectVideo={handleInspectVideo}
                onCopied={() => showToast('Search phrase copied')}
              />
            </div>
          ) : viewMode === 'grid' ? (
            /* GRID VIEW MODE — Personalised Topic Cards or Curated Astrology Collections */
            topicCards.length === 0 ? (
              <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-[#3D3830]">
                  {lens === 'astrology'
                    ? 'No matching Astrology collections found'
                    : 'No matching chart topics found'}
                </p>
                <p className="text-xs text-[#5C5449]">
                  Try clearing your search filter or switching to All Categories.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {topicCards.map((card) => (
                  <PersonalisedTopicCardItem
                    key={card.slug}
                    card={card}
                    onOpen={() => handleExploreLibrary(card.slug)}
                  />
                ))}
              </div>
            )
          ) : viewMode === 'feed' ? (
            /* VIDEO FEED MODE — Mobile edge-to-edge thumbnails, Desktop clean responsive grid */
            accumulatedFeedVideos.length === 0 ? (
              <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-[#3D3830]">No matching videos found</p>
                <p className="text-xs text-[#5C5449]">
                  Try clearing your search filter or switching to All Categories.
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="-mx-4 sm:-mx-6 md:mx-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-y-6 md:gap-x-5 md:gap-y-7">
                  {accumulatedFeedVideos.map((video) => (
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

                {feedData?.hasMoreFeed && (
                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => {
                        const nextPage = page + 1;
                        setPage(nextPage);
                        void loadFeed(nextPage, true);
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
                    isAdmin={isAdminUser}
                    isPreviewMode={isPreviewMode}
                    onOpenVideo={openVideoWatchPage}
                    onToggleCollection={handleToggleCollection}
                    onExploreLibrary={handleExploreLibrary}
                    onAskCouncil={handleAskCouncil}
                    onShare={handleShareVideo}
                    onInspectVideo={handleInspectVideo}
                    onCopied={() => showToast('Search phrase copied')}
                  />
                )}
              </div>
            )
          ) : (
            /* LIBRARY VIEW MODE — Respects strict editorial ranking, theme grouping for Astrology, mobile horizontal carousels, desktop rows */
            librarySections.length === 0 ? (
              <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-[#3D3830]">
                  {lens === 'astrology'
                    ? 'No curated collections populated in this filter yet'
                    : 'No populated libraries in this filter yet'}
                </p>
                <p className="text-xs text-[#5C5449]">
                  Empty collections are hidden automatically until curated videos arrive.
                </p>
              </div>
            ) : lens === 'astrology' && activeCategory === 'all' && !activeTopicSlug ? (
              <div className="space-y-10">
                {(() => {
                  const themeGroups: Array<{
                    themeGroup: string;
                    sections: KnowledgeSeekerLibrarySection[];
                  }> = [];
                  const groupIndexByName = new Map<string, number>();
                  for (const sec of librarySections) {
                    const groupName = sec.themeGroup?.trim() || 'General Astrology';
                    const existingIdx = groupIndexByName.get(groupName);
                    if (existingIdx === undefined) {
                      groupIndexByName.set(groupName, themeGroups.length);
                      themeGroups.push({ themeGroup: groupName, sections: [sec] });
                    } else {
                      themeGroups[existingIdx].sections.push(sec);
                    }
                  }
                  return themeGroups.map((group) => (
                    <div key={group.themeGroup} className="space-y-6">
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
                              <button
                                type="button"
                                onClick={() => handleExploreLibrary(section.slug)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B7355] hover:text-[#3D3830] whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <span>View all {section.totalVideos}</span>
                                <ChevronRight className="h-3.5 w-3.5" />
                              </button>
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
                {librarySections.map((section: KnowledgeSeekerLibrarySection) => (
                  <section key={section.libraryId} className="space-y-3">
                    <div className="flex items-end justify-between gap-3 border-b border-[#3D3830]/10 pb-2">
                      <div className="min-w-0">
                        {section.collectionScope === 'astrology' && section.themeGroup && (
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#8B7355] mb-0.5 truncate">
                            {section.themeGroup}
                          </div>
                        )}
                        <h2 className="text-base sm:text-lg font-bold text-[#3D3830] truncate">
                          {section.title}
                        </h2>
                        <p className="text-xs text-[#5C5449] truncate">
                          {section.collectionScope === 'astrology'
                            ? section.coverAccent
                              ? `${section.coverAccent} · ${section.subtitle || section.chartFactLabel}`
                              : section.subtitle || section.chartFactLabel
                            : section.chartFactLabel || section.subtitle}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleExploreLibrary(section.slug)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B7355] hover:text-[#3D3830] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>View all {section.totalVideos}</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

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
                ))}

                {focusedFeedOrLibrarySection && (
                  <TopicLibraryFooterBlock
                    section={focusedFeedOrLibrarySection}
                    profileId={profileId}
                    isAdmin={isAdminUser}
                    isPreviewMode={isPreviewMode}
                    onOpenVideo={openVideoWatchPage}
                    onToggleCollection={handleToggleCollection}
                    onExploreLibrary={handleExploreLibrary}
                    onAskCouncil={handleAskCouncil}
                    onShare={handleShareVideo}
                    onInspectVideo={handleInspectVideo}
                    onCopied={() => showToast('Search phrase copied')}
                  />
                )}
              </div>
            )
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
            onClick={() => setShowCollectionsDrawer(false)}
          />
          <aside className="relative z-10 flex w-full max-w-md h-full flex-col bg-[#FAF7F2] border-l border-[#3D3830]/15 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/80">
              <div>
                <h2 className="text-base font-bold text-[#3D3830]">My Video Library</h2>
                <p className="text-[11px] text-[#5C5449]">
                  Saved exclusively inside Discover Yourself
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCollectionsDrawer(false)}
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
                        ? 'bg-[#4A453D] text-[#FAF7F2]'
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
            void loadFeed(1, false);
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

interface PersonalisedTopicCardItemProps {
  card: KnowledgeSeekerTopicCard;
  compact?: boolean;
  onOpen: () => void;
}

const PersonalisedTopicCardItem: React.FC<PersonalisedTopicCardItemProps> = ({
  card,
  compact = false,
  onOpen,
}) => {
  const isAstrologyCollection = card.collectionScope === 'astrology';
  const isDirectPlacement = !isAstrologyCollection && card.tier === 1;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`group w-full text-left rounded-2xl bg-[#FDFBF7] border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
        isDirectPlacement
          ? 'border-[#B8965A]/35 hover:border-[#B8965A]/70 shadow-xs'
          : isAstrologyCollection
          ? 'border-[#3D3830]/14 hover:border-[#B8965A]/55 shadow-xs'
          : 'border-[#3D3830]/12 hover:border-[#3D3830]/30'
      } ${compact ? 'p-3.5' : 'p-4'}`}
    >
      <div className="space-y-1.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8B7355] truncate">
            {isDirectPlacement && (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#B8965A] shrink-0"
              />
            )}
            <span className="truncate">
              {isAstrologyCollection ? card.themeGroup || card.categoryLabel : card.categoryLabel}
            </span>
          </span>
          <span className="text-[11px] font-mono tabular-nums text-[#8B8275] shrink-0">
            {card.videoCount} {card.videoCount === 1 ? 'video' : 'videos'}
          </span>
        </div>

        <h3 className="text-sm font-bold leading-snug text-[#3D3830] group-hover:text-[#1F1C18] line-clamp-2">
          {card.title}
        </h3>

        <p className="text-xs leading-relaxed text-[#5C5449] line-clamp-2">
          {isAstrologyCollection
            ? card.coverAccent
              ? `${card.coverAccent} · ${card.subtitle || card.chartFactLabel}`
              : card.subtitle || card.chartFactLabel
            : card.chartFactLabel || card.subtitle}
        </p>
      </div>

      <div className="pt-2 border-t border-[#3D3830]/8 flex items-center justify-between text-[11px] font-semibold text-[#5C5449] group-hover:text-[#3D3830]">
        <span>{isAstrologyCollection ? 'Explore collection' : 'Open topic library'}</span>
        <ChevronRight className="h-3.5 w-3.5 text-[#8B8275] group-hover:translate-x-0.5 transition-transform" />
      </div>
    </button>
  );
};

interface TopicLibraryFooterBlockProps {
  section: KnowledgeSeekerLibrarySection;
  profileId: string | null;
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
  onCopied: () => void;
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
  onCopied,
}) => {
  const [copied, setCopied] = useState(false);
  const foundationalVideos = section.foundationalVideos || [];
  const exploreLinks = useMemo(
    () =>
      buildExploreFurtherLinks({
        title: section.title,
        searchKeywords: section.searchKeywords,
      }),
    [section.title, section.searchKeywords]
  );

  useEffect(() => {
    setCopied(false);
  }, [section.slug]);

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
  };

  return (
    <div className="space-y-6 pt-2">
      {/* Supporting Beginner / Foundational Videos strictly at end of library */}
      {foundationalVideos.length > 0 && (
        <section className="space-y-3 pt-4 border-t border-[#3D3830]/10">
          <div className="space-y-0.5">
            <h2 className="text-sm sm:text-base font-bold text-[#3D3830]">
              Foundational Context
            </h2>
            <p className="text-xs text-[#5C5449]">
              Beginner primers supporting {section.title}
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

      {/* Explore Further: deterministic Google | YouTube | Copy external links */}
      <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D3830]">
            Explore Further
          </h3>
          <p className="mt-0.5 text-xs text-[#5C5449] truncate">
            Search topic: <span className="font-medium text-[#3D3830]">{exploreLinks.query}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={exploreLinks.googleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#F1ECE3] hover:bg-[#EAE3D7] px-3.5 py-2 text-xs font-semibold text-[#3D3830] whitespace-nowrap shrink-0 transition-colors"
          >
            <Globe className="h-3.5 w-3.5 text-[#8B7355]" />
            <span>Google</span>
            <ExternalLink className="h-3 w-3 text-[#8B8275]" />
          </a>

          <a
            href={exploreLinks.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#F1ECE3] hover:bg-[#EAE3D7] px-3.5 py-2 text-xs font-semibold text-[#3D3830] whitespace-nowrap shrink-0 transition-colors"
          >
            <Play className="h-3.5 w-3.5 text-[#8B7355]" />
            <span>YouTube</span>
            <ExternalLink className="h-3 w-3 text-[#8B8275]" />
          </a>

          <button
            type="button"
            onClick={() => void handleCopyPhrase()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] hover:bg-[#F1ECE3] px-3.5 py-2 text-xs font-semibold text-[#3D3830] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#2D6A4F]" />
                <span className="text-[#2D6A4F]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#8B7355]" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </section>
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
      <button
        type="button"
        onClick={onOpen}
        className={`relative aspect-video w-full overflow-hidden bg-[#EAE3D7] cursor-pointer text-left ${
          edgeToEdgeMobile ? 'rounded-none md:rounded-xl' : 'rounded-xl'
        }`}
      >
        <VideoThumbnailImage
          thumbnailUrl={video.thumbnailUrl}
          youtubeVideoId={video.youtubeVideoId}
          title={video.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />

        {durationLabel && (
          <span className="absolute bottom-2 right-2 rounded-md bg-[#1F2229]/85 px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-[#FAF7F2]">
            {durationLabel}
          </span>
        )}
      </button>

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

          <div className="mt-1 flex items-center gap-1.5 text-xs text-[#8B8275] truncate">
            {showStartHereBadge && (
              <>
                <span className="font-semibold text-[#B8965A]">Start Here</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="truncate">{video.primaryLibraryTitle}</span>
            {video.primaryLifeAreaLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{video.primaryLifeAreaLabel.split(' & ')[0]}</span>
              </>
            )}
          </div>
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
  className?: string;
  innerClassName?: string;
}

const ScrollableTabRow: React.FC<ScrollableTabRowProps> = ({
  children,
  rowName,
  ariaLabel,
  measureKey,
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
      <div
        ref={scrollRef}
        onScroll={updateScrollState}
        className={`flex-1 min-w-0 flex items-center overflow-x-auto no-scrollbar scroll-smooth ${innerClassName}`}
      >
        {children}
      </div>

      {scrollState.hasOverflow && (
        <div
          role="group"
          aria-label={ariaLabel}
          className="inline-flex items-center shrink-0 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-xs overflow-hidden"
        >
          <button
            type="button"
            onClick={() => slideByDirection('left')}
            disabled={!scrollState.canScrollLeft}
            aria-label={`Slide ${rowName} left`}
            title={`Slide ${rowName} left`}
            className="inline-flex items-center justify-center w-9 h-8 md:w-8 md:h-8 text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer border-r border-[#3D3830]/10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => slideByDirection('right')}
            disabled={!scrollState.canScrollRight}
            aria-label={`Slide ${rowName} right`}
            title={`Slide ${rowName} right`}
            className="inline-flex items-center justify-center w-9 h-8 md:w-8 md:h-8 text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default DiscoverVideosPage;
