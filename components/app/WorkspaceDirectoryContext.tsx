import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { CLIENT_MINI_APPS } from './miniAppsClientData';
import type { MiniAppDefinition } from './miniAppsTypes';
import type {
  ChatCatalog,
  ChatProfile,
  ConversationRecord,
  FavoriteMessageRecord,
  PublicCompanionCard,
} from './chatTypes';
import {
  PREVIEW_CHAT_CATALOG,
  PREVIEW_CONVERSATIONS,
  PREVIEW_PUBLIC_COMPANIONS,
} from './previewFixtures';
import {
  buildExperienceDirectory,
  inferWorkspaceModeFromPath,
  loadScopedFavoriteExperienceKeys,
  loadScopedRecentExperiences,
  loadScopedSidebarUiState,
  makeExperienceKey,
  parseExperienceKey,
  pushScopedRecentExperience,
  saveScopedFavoriteExperienceKeys,
  saveScopedSidebarUiState,
  type ExperienceEntry,
  type ExperienceMode,
  type ExperienceSearchScope,
  type RecentExperienceVisit,
  type WorkspaceSidebarUiState,
  type WorkspaceSidebarView,
} from '../../lib/experienceDirectory';
import { normalizeStorageScope } from '../../lib/scopedStorage';

const DIRECTORY_CACHE_TTL_MS = 5 * 60 * 1000;

export interface PendingChatLaunch {
  nonce: number;
  kind: 'new' | 'expert' | 'companion';
  expertSlug?: string;
  companionSlug?: string;
  profileId?: string | null;
}

export interface ChatSidebarBridge {
  profiles: ChatProfile[];
  conversations: ConversationRecord[];
  catalog: ChatCatalog | null;
  companionCatalog: PublicCompanionCard[];
  activeConversationId: string | null;
  activeTabConversationIds: string[];
  maxActiveTabs: number;
  favorites: FavoriteMessageRecord[];
  searchQuery: string;
  sortBy: 'newest' | 'longest';
  savedConversationIds?: Set<string>;
  onSearchChange: (q: string) => void;
  onSortChange: (sort: 'newest' | 'longest') => void;
  onSelectConversation: (conversationId: string) => void;
  onToggleActiveTab: (conversation: ConversationRecord) => void;
  onCreateConversation: (profileId: string | null, modeType?: 'reading' | 'learn_astrology') => void;
  onStartNewCompanion: () => void;
  onOpenClarity: () => void;
  onToggleBookmark: (conversation: ConversationRecord) => void;
  onRenameConversation?: (conversationId: string, nextTitle: string) => void;
  onSaveConversationToNotes?: (conversation: ConversationRecord) => void;
  onDeleteConversation: (conversationId: string) => void;
  onLoadFavorites: (profileId?: string) => void;
  onOpenAddChartModal?: () => void;
}

export interface LightConversationSummary {
  id: string;
  title: string;
  pillar: 'council' | 'companion' | 'clarity';
  profile_id: string | null;
  mode_type?: 'reading' | 'learn_astrology' | 'report_followup' | null;
  expert_slug?: string | null;
  companion_slug?: string | null;
  companion_name?: string | null;
  updated_at: string;
  is_bookmarked?: boolean;
}

interface WorkspaceDirectoryContextValue {
  entries: ExperienceEntry[];
  chatEntries: ExperienceEntry[];
  appEntries: ExperienceEntry[];
  miniApps: MiniAppDefinition[];
  companions: PublicCompanionCard[];
  chatCatalog: ChatCatalog | null;
  councilExperts: ChatCatalog['experts'];
  isLoadingCatalog: boolean;
  favoriteKeys: Set<string>;
  isFavorite: (id: string) => boolean;
  toggleFavorite: (entry: ExperienceEntry) => void;
  recentVisits: RecentExperienceVisit[];
  recordVisit: (entry: ExperienceEntry, conversationId?: string | null) => void;
  lightConversations: LightConversationSummary[];
  sidebarState: WorkspaceSidebarUiState;
  setMode: (mode: ExperienceMode) => void;
  setView: (view: WorkspaceSidebarView) => void;
  setSearchQuery: (query: string, mode?: ExperienceMode) => void;
  setSearchScope: (scope: ExperienceSearchScope | null) => void;
  setAppsCategoryFilter: (cat: string) => void;
  toggleSectionExpanded: (sectionKey: string, defaultExpanded?: boolean) => void;
  setModeScrollTop: (mode: ExperienceMode, scrollTop: number) => void;
  chatBridge: ChatSidebarBridge | null;
  registerChatBridge: (bridge: ChatSidebarBridge | null) => void;
  isWorkspaceSidebarMounted: boolean;
  setWorkspaceSidebarMounted: (mounted: boolean) => void;
  pendingChatLaunch: PendingChatLaunch | null;
  queueChatLaunch: (launch: Omit<PendingChatLaunch, 'nonce'>) => void;
  clearPendingChatLaunch: () => void;
}

const WorkspaceDirectoryContext = createContext<WorkspaceDirectoryContextValue | null>(null);

export const useWorkspaceDirectory = (): WorkspaceDirectoryContextValue => {
  const ctx = useContext(WorkspaceDirectoryContext);
  if (!ctx) {
    throw new Error('useWorkspaceDirectory must be used inside WorkspaceDirectoryProvider');
  }
  return ctx;
};

export const useOptionalWorkspaceDirectory = (): WorkspaceDirectoryContextValue | null => {
  return useContext(WorkspaceDirectoryContext);
};

interface CachedCatalogSnapshot {
  scopeKey: string;
  fetchedAt: number;
  miniApps: MiniAppDefinition[];
  companions: PublicCompanionCard[];
  chatCatalog: ChatCatalog | null;
  serverFavoriteKeys: Set<string> | null;
  lightConversations: LightConversationSummary[];
}

export const WorkspaceDirectoryProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { appUser, session, isPreviewMode, getAccessToken } = useAuth();
  const location = useLocation();
  const scopeKey = normalizeStorageScope(appUser?.id || session?.user?.id, isPreviewMode);
  const isAdmin = Boolean(appUser?.is_admin && !isPreviewMode);

  const [miniApps, setMiniApps] = useState<MiniAppDefinition[]>(CLIENT_MINI_APPS);
  const [companions, setCompanions] = useState<PublicCompanionCard[]>(
    isPreviewMode ? PREVIEW_PUBLIC_COMPANIONS : []
  );
  const [chatCatalog, setChatCatalog] = useState<ChatCatalog | null>(
    isPreviewMode ? PREVIEW_CHAT_CATALOG : null
  );
  const [lightConversations, setLightConversations] = useState<LightConversationSummary[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState<boolean>(false);

  const [favoriteKeys, setFavoriteKeys] = useState<Set<string>>(() =>
    loadScopedFavoriteExperienceKeys(scopeKey)
  );
  const [recentVisits, setRecentVisits] = useState<RecentExperienceVisit[]>(() =>
    loadScopedRecentExperiences(scopeKey)
  );
  const [sidebarState, setSidebarState] = useState<WorkspaceSidebarUiState>(() => {
    const loaded = loadScopedSidebarUiState(scopeKey);
    const inferred = inferWorkspaceModeFromPath(window.location.pathname);
    return inferred ? { ...loaded, mode: inferred } : loaded;
  });

  const [chatBridge, setChatBridge] = useState<ChatSidebarBridge | null>(null);
  const [isWorkspaceSidebarMounted, setWorkspaceSidebarMounted] = useState<boolean>(false);
  const [pendingChatLaunch, setPendingChatLaunch] = useState<PendingChatLaunch | null>(null);

  const cacheRef = useRef<CachedCatalogSnapshot | null>(null);
  const fetchInFlightRef = useRef<string | null>(null);
  const prevScopeRef = useRef<string>(scopeKey);

  // Cleanly re-hydrate scoped preferences & invalidate stale memory cache on account change
  useEffect(() => {
    if (prevScopeRef.current !== scopeKey) {
      prevScopeRef.current = scopeKey;
      cacheRef.current = null;
      fetchInFlightRef.current = null;
      setFavoriteKeys(loadScopedFavoriteExperienceKeys(scopeKey));
      setRecentVisits(loadScopedRecentExperiences(scopeKey));
      const loaded = loadScopedSidebarUiState(scopeKey);
      const inferred = inferWorkspaceModeFromPath(location.pathname);
      setSidebarState(inferred ? { ...loaded, mode: inferred } : loaded);
      setLightConversations([]);
      setCompanions(isPreviewMode ? PREVIEW_PUBLIC_COMPANIONS : []);
      setChatCatalog(isPreviewMode ? PREVIEW_CHAT_CATALOG : null);
      setMiniApps(CLIENT_MINI_APPS);
      setPendingChatLaunch(null);
    }
  }, [scopeKey, isPreviewMode, location.pathname]);

  // Keep sidebar mode loosely aligned when user navigates directly to a Chat or App route
  useEffect(() => {
    const inferred = inferWorkspaceModeFromPath(location.pathname);
    if (!inferred) return;
    setSidebarState((prev) => {
      if (prev.mode === inferred) return prev;
      const viewByMode = prev.viewByMode ?? { chat: prev.view, apps: prev.view };
      const next = {
        ...prev,
        mode: inferred,
        view: viewByMode[inferred],
        viewByMode,
        searchScope: null,
      };
      saveScopedSidebarUiState(scopeKey, next);
      return next;
    });
  }, [location.pathname, scopeKey]);

  // Persist sidebar UI state changes per account
  const updateSidebarState = useCallback(
    (updater: (prev: WorkspaceSidebarUiState) => WorkspaceSidebarUiState) => {
      setSidebarState((prev) => {
        const next = updater(prev);
        saveScopedSidebarUiState(scopeKey, next);
        return next;
      });
    },
    [scopeKey]
  );

  // TTL-cached fetch of catalogue, companions, durable favourites, and lightweight recents
  useEffect(() => {
    const now = Date.now();
    const cached = cacheRef.current;
    if (
      cached &&
      cached.scopeKey === scopeKey &&
      now - cached.fetchedAt < DIRECTORY_CACHE_TTL_MS
    ) {
      return;
    }

    if (isPreviewMode) {
      const previewLightConvs: LightConversationSummary[] = PREVIEW_CONVERSATIONS.filter(
        (c) => c.pillar !== 'clarity'
      )
        .slice(0, 12)
        .map((c) => ({
          id: c.id,
          title: c.title,
          pillar: c.pillar || 'council',
          profile_id: c.profile_id || null,
          mode_type: c.mode_type || 'reading',
          expert_slug: c.expert_slug || null,
          companion_slug: c.companion_slug || null,
          companion_name: c.companion_persona_json?.name || null,
          updated_at: c.updated_at,
          is_bookmarked: Boolean(c.is_bookmarked),
        }));
      setMiniApps(CLIENT_MINI_APPS);
      setCompanions(PREVIEW_PUBLIC_COMPANIONS);
      setChatCatalog(PREVIEW_CHAT_CATALOG);
      setLightConversations(previewLightConvs);
      cacheRef.current = {
        scopeKey,
        fetchedAt: Date.now(),
        miniApps: CLIENT_MINI_APPS,
        companions: PREVIEW_PUBLIC_COMPANIONS,
        chatCatalog: PREVIEW_CHAT_CATALOG,
        serverFavoriteKeys: null,
        lightConversations: previewLightConvs,
      };
      return;
    }

    if (fetchInFlightRef.current === scopeKey) return;
    fetchInFlightRef.current = scopeKey;
    let cancelled = false;
    setIsLoadingCatalog(true);

    (async () => {
      try {
        const token = await getAccessToken();
        if (!token || cancelled) return;

        const headers = { Authorization: `Bearer ${token}` };
        const [appsRes, compRes, favExpRes, convRes, chatCfgRes] = await Promise.allSettled([
          fetch('/api/apps/catalog', { headers }),
          fetch('/api/chat/companions', { headers }),
          fetch('/api/favourites/experiences', { headers }),
          fetch('/api/chat/conversations?sort=newest', { headers }),
          fetch('/api/chat/config', { headers }),
        ]);

        if (cancelled) return;

        let nextMiniApps = CLIENT_MINI_APPS;
        if (appsRes.status === 'fulfilled' && appsRes.value.ok) {
          const json = (await appsRes.value.json().catch(() => ({}))) as {
            apps?: MiniAppDefinition[];
            favoriteSlugs?: string[];
          };
          if (Array.isArray(json.apps) && json.apps.length > 0) {
            nextMiniApps = json.apps;
          }
          if (Array.isArray(json.favoriteSlugs) && json.favoriteSlugs.length > 0) {
            // Merge legacy favorite app slugs only if experiences endpoint wasn't available
            if (!(favExpRes.status === 'fulfilled' && favExpRes.value.ok)) {
              setFavoriteKeys((prev) => {
                const next = new Set(prev);
                for (const s of json.favoriteSlugs!) {
                  next.add(makeExperienceKey('app', s));
                }
                saveScopedFavoriteExperienceKeys(scopeKey, next);
                return next;
              });
            }
          }
        }

        let nextCompanions: PublicCompanionCard[] = [];
        if (compRes.status === 'fulfilled' && compRes.value.ok) {
          const json = (await compRes.value.json().catch(() => ({}))) as {
            companions?: PublicCompanionCard[];
          };
          if (Array.isArray(json.companions)) {
            nextCompanions = json.companions;
          }
        } else {
          // Public fallback if auth companion catalog fails transiently
          const pubRes = await fetch('/api/public/companions').catch(() => null);
          if (pubRes && pubRes.ok) {
            const pubJson = (await pubRes.json().catch(() => ({}))) as {
              companions?: PublicCompanionCard[];
            };
            if (Array.isArray(pubJson.companions)) {
              nextCompanions = pubJson.companions;
            }
          }
        }

        let serverFavSet: Set<string> | null = null;
        if (favExpRes.status === 'fulfilled' && favExpRes.value.ok) {
          const json = (await favExpRes.value.json().catch(() => ({}))) as {
            keys?: string[];
            persistedTableAvailable?: boolean;
          };
          if (Array.isArray(json.keys)) {
            const localFavs = loadScopedFavoriteExperienceKeys(scopeKey);
            if (json.persistedTableAvailable) {
              serverFavSet = new Set(
                json.keys.filter((k) => parseExperienceKey(k) !== null)
              );
            } else {
              // Merge legacy app favourites into local pinned set so chat pins aren't lost pre-migration
              serverFavSet = new Set(localFavs);
              for (const k of json.keys) {
                if (parseExperienceKey(k)) serverFavSet.add(k);
              }
            }
            setFavoriteKeys(serverFavSet);
            saveScopedFavoriteExperienceKeys(scopeKey, serverFavSet);
          }
        }

        let nextLightConvs: LightConversationSummary[] = [];
        if (convRes.status === 'fulfilled' && convRes.value.ok) {
          const json = (await convRes.value.json().catch(() => ({}))) as {
            conversations?: ConversationRecord[];
          };
          if (Array.isArray(json.conversations)) {
            nextLightConvs = json.conversations
              .filter((c) => c.pillar !== 'clarity')
              .slice(0, 12)
              .map((c) => ({
                id: c.id,
                title: c.title || 'Consultation',
                pillar: c.pillar || 'council',
                profile_id: c.profile_id || null,
                mode_type: c.mode_type || 'reading',
                expert_slug: c.expert_slug || null,
                companion_slug: c.companion_slug || c.companion_persona_json?.slug || null,
                companion_name: c.companion_persona_json?.name || null,
                updated_at: c.updated_at || c.created_at,
                is_bookmarked: Boolean(c.is_bookmarked),
              }));
          }
        }

        let nextChatCatalog: ChatCatalog | null = null;
        if (chatCfgRes.status === 'fulfilled' && chatCfgRes.value.ok) {
          const json = (await chatCfgRes.value.json().catch(() => ({}))) as {
            catalog?: ChatCatalog | null;
          };
          if (json.catalog && Array.isArray(json.catalog.experts)) {
            nextChatCatalog = json.catalog;
          }
        }

        if (cancelled) return;
        setMiniApps(nextMiniApps);
        setCompanions(nextCompanions);
        if (nextChatCatalog) setChatCatalog(nextChatCatalog);
        setLightConversations(nextLightConvs);

        cacheRef.current = {
          scopeKey,
          fetchedAt: Date.now(),
          miniApps: nextMiniApps,
          companions: nextCompanions,
          chatCatalog: nextChatCatalog,
          serverFavoriteKeys: serverFavSet,
          lightConversations: nextLightConvs,
        };
      } finally {
        if (!cancelled) {
          setIsLoadingCatalog(false);
        }
        if (fetchInFlightRef.current === scopeKey) {
          fetchInFlightRef.current = null;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [scopeKey, isPreviewMode, getAccessToken]);

  const effectiveCompanions = useMemo(() => {
    if (chatBridge && chatBridge.companionCatalog.length > 0) {
      return chatBridge.companionCatalog;
    }
    return companions;
  }, [chatBridge, companions]);

  const effectiveChatCatalog = useMemo(() => {
    if (chatBridge?.catalog && Array.isArray(chatBridge.catalog.experts) && chatBridge.catalog.experts.length > 0) {
      return chatBridge.catalog;
    }
    return chatCatalog;
  }, [chatBridge, chatCatalog]);

  const councilExperts = useMemo(
    () => effectiveChatCatalog?.experts || [],
    [effectiveChatCatalog]
  );

  const entries = useMemo(
    () =>
      buildExperienceDirectory({
        companions: effectiveCompanions,
        miniApps,
        councilExperts: effectiveChatCatalog ? effectiveChatCatalog.experts : undefined,
        isAdmin,
      }),
    [effectiveCompanions, miniApps, effectiveChatCatalog, isAdmin]
  );

  const chatEntries = useMemo(() => entries.filter((e) => e.type === 'chat'), [entries]);
  const appEntries = useMemo(() => entries.filter((e) => e.type === 'app'), [entries]);

  const recordVisit = useCallback(
    (entry: ExperienceEntry, conversationId?: string | null) => {
      const visit: RecentExperienceVisit = {
        id: entry.id,
        slug: entry.slug,
        type: entry.type,
        title: entry.title,
        subtitle: entry.subtitle,
        destination:
          conversationId && entry.type === 'chat'
            ? `/app/chat/${conversationId}`
            : entry.destination,
        visitedAt: Date.now(),
        avatarUrl: entry.avatarUrl,
        monogramPalette: entry.monogramPalette,
        iconKey: entry.iconKey,
        conversationId: conversationId || null,
      };
      setRecentVisits((prev) => pushScopedRecentExperience(scopeKey, prev, visit));
    },
    [scopeKey]
  );

  // Automatically record visits when pathname/query matches a known directory experience
  useEffect(() => {
    if (entries.length === 0) return;
    const path = location.pathname;
    const params = new URLSearchParams(location.search);

    let matched: ExperienceEntry | undefined;
    if (path.startsWith('/app/apps/')) {
      const slug = decodeURIComponent(path.slice('/app/apps/'.length).split('/')[0] || '');
      matched = entries.find((e) => e.type === 'app' && e.slug === slug);
    } else if (path.startsWith('/app/reports') || path.startsWith('/app/instant-clarity')) {
      matched = entries.find((e) => e.id === 'app:instant-clarity');
    } else if (path.startsWith('/app/life-portrait')) {
      matched = entries.find((e) => e.id === 'app:life-portrait');
    } else if (path.startsWith('/app/your-time')) {
      matched = entries.find((e) => e.id === 'app:your-time');
    } else if (path.startsWith('/app/timing/time-tracker')) {
      matched = entries.find((e) => e.id === 'app:time-tracker');
    } else if (path.startsWith('/app/timing/dasha-tracker')) {
      matched = entries.find((e) => e.id === 'app:dasha-tracker');
    } else if (path.startsWith('/app/timing/transit-tracker')) {
      matched = entries.find((e) => e.id === 'app:transit-tracker');
    } else if (path.startsWith('/app/videos')) {
      matched = entries.find((e) => e.id === 'app:discover-yourself');
    } else if (path.startsWith('/app/insights')) {
      matched = entries.find((e) => e.id === 'app:chart-breakdown');
    } else if (path.startsWith('/app/chat')) {
      const compSlug = params.get('companion');
      const expertSlug = params.get('expert');
      if (compSlug) {
        matched = entries.find((e) => e.type === 'chat' && e.slug === compSlug);
      } else if (expertSlug) {
        matched = entries.find((e) => e.type === 'chat' && e.slug === expertSlug);
      }
    }

    if (matched) {
      recordVisit(matched);
    }
  }, [location.pathname, location.search, entries, recordVisit]);

  const isFavorite = useCallback((id: string) => favoriteKeys.has(id), [favoriteKeys]);

  const toggleFavorite = useCallback(
    (entry: ExperienceEntry) => {
      const key = entry.id;
      const parsed = parseExperienceKey(key);
      if (!parsed) return;

      const currentlyFavorite = favoriteKeys.has(key);
      const desired = !currentlyFavorite;

      setFavoriteKeys((prev) => {
        const next = new Set(prev);
        if (desired) next.add(key);
        else next.delete(key);
        saveScopedFavoriteExperienceKeys(scopeKey, next);
        return next;
      });

      if (isPreviewMode) return;

      (async () => {
        try {
          const token = await getAccessToken();
          if (!token) return;
          const res = await fetch('/api/favourites/experiences/toggle', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              experienceType: parsed.type,
              experienceKey: parsed.slug,
              desired,
            }),
          });
          if (!res.ok) {
            // Keep optimistic local pin if endpoint is unavailable, revert only on explicit 400 validation errors
            if (res.status === 400) {
              setFavoriteKeys((prev) => {
                const reverted = new Set(prev);
                if (currentlyFavorite) reverted.add(key);
                else reverted.delete(key);
                saveScopedFavoriteExperienceKeys(scopeKey, reverted);
                return reverted;
              });
            }
          }
        } catch {
          // Offline / transient network: retain local scoped preference
        }
      })();
    },
    [favoriteKeys, scopeKey, isPreviewMode, getAccessToken]
  );

  const registerChatBridge = useCallback((bridge: ChatSidebarBridge | null) => {
    setChatBridge(bridge);
  }, []);

  const queueChatLaunch = useCallback((launch: Omit<PendingChatLaunch, 'nonce'>) => {
    setPendingChatLaunch({ ...launch, nonce: Date.now() + Math.random() });
  }, []);

  const clearPendingChatLaunch = useCallback(() => {
    setPendingChatLaunch(null);
  }, []);

  const setMode = useCallback(
    (mode: ExperienceMode) => {
      updateSidebarState((prev) => {
        const viewByMode = prev.viewByMode ?? { chat: prev.view, apps: prev.view };
        return {
          ...prev,
          mode,
          view: viewByMode[mode],
          viewByMode,
          searchScope: null,
        };
      });
    },
    [updateSidebarState]
  );

  const setView = useCallback(
    (view: WorkspaceSidebarView) => {
      updateSidebarState((prev) => {
        const currentByMode = prev.viewByMode ?? { chat: prev.view, apps: prev.view };
        return {
          ...prev,
          view,
          viewByMode: {
            ...currentByMode,
            [prev.mode]: view,
          },
        };
      });
    },
    [updateSidebarState]
  );

  const setSearchQuery = useCallback(
    (query: string, modeOverride?: ExperienceMode) => {
      updateSidebarState((prev) => {
        const target = modeOverride || prev.mode;
        return target === 'chat'
          ? { ...prev, chatSearch: query }
          : { ...prev, appsSearch: query };
      });
    },
    [updateSidebarState]
  );

  const setSearchScope = useCallback(
    (scope: ExperienceSearchScope | null) => {
      updateSidebarState((prev) => ({ ...prev, searchScope: scope }));
    },
    [updateSidebarState]
  );

  const setAppsCategoryFilter = useCallback(
    (cat: string) => {
      updateSidebarState((prev) => ({ ...prev, appsCategoryFilter: cat }));
    },
    [updateSidebarState]
  );

  const toggleSectionExpanded = useCallback(
    (sectionKey: string, defaultExpanded = true) => {
      updateSidebarState((prev) => {
        const current =
          prev.expandedSections[sectionKey] !== undefined
            ? prev.expandedSections[sectionKey]
            : defaultExpanded;
        return {
          ...prev,
          expandedSections: {
            ...prev.expandedSections,
            [sectionKey]: !current,
          },
        };
      });
    },
    [updateSidebarState]
  );

  const setModeScrollTop = useCallback(
    (mode: ExperienceMode, scrollTop: number) => {
      updateSidebarState((prev) => {
        if (Math.abs(prev.scrollTopByMode[mode] - scrollTop) < 8) return prev;
        return {
          ...prev,
          scrollTopByMode: {
            ...prev.scrollTopByMode,
            [mode]: scrollTop,
          },
        };
      });
    },
    [updateSidebarState]
  );

  const mergedLightConversations = useMemo(() => {
    if (chatBridge && chatBridge.conversations.length > 0) {
      return chatBridge.conversations
        .filter((c) => c.pillar !== 'clarity')
        .slice(0, 12)
        .map((c) => ({
          id: c.id,
          title: c.title || 'Consultation',
          pillar: c.pillar || 'council',
          profile_id: c.profile_id || null,
          mode_type: c.mode_type || 'reading',
          expert_slug: c.expert_slug || null,
          companion_slug: c.companion_slug || c.companion_persona_json?.slug || null,
          companion_name: c.companion_persona_json?.name || null,
          updated_at: c.updated_at || c.created_at,
          is_bookmarked: Boolean(c.is_bookmarked),
        }));
    }
    if (isPreviewMode && lightConversations.length === 0) {
      return PREVIEW_CONVERSATIONS.filter((c) => c.pillar !== 'clarity')
        .slice(0, 12)
        .map((c) => ({
          id: c.id,
          title: c.title,
          pillar: c.pillar || 'council',
          profile_id: c.profile_id || null,
          mode_type: c.mode_type || 'reading',
          expert_slug: c.expert_slug || null,
          companion_slug: c.companion_slug || null,
          companion_name: c.companion_persona_json?.name || null,
          updated_at: c.updated_at,
          is_bookmarked: Boolean(c.is_bookmarked),
        }));
    }
    return lightConversations;
  }, [chatBridge, lightConversations, isPreviewMode]);

  const value = useMemo<WorkspaceDirectoryContextValue>(
    () => ({
      entries,
      chatEntries,
      appEntries,
      miniApps,
      companions: effectiveCompanions,
      chatCatalog: effectiveChatCatalog,
      councilExperts,
      isLoadingCatalog,
      favoriteKeys,
      isFavorite,
      toggleFavorite,
      recentVisits,
      recordVisit,
      lightConversations: mergedLightConversations,
      sidebarState,
      setMode,
      setView,
      setSearchQuery,
      setSearchScope,
      setAppsCategoryFilter,
      toggleSectionExpanded,
      setModeScrollTop,
      chatBridge,
      registerChatBridge,
      isWorkspaceSidebarMounted,
      setWorkspaceSidebarMounted,
      pendingChatLaunch,
      queueChatLaunch,
      clearPendingChatLaunch,
    }),
    [
      entries,
      chatEntries,
      appEntries,
      miniApps,
      effectiveCompanions,
      effectiveChatCatalog,
      councilExperts,
      isLoadingCatalog,
      favoriteKeys,
      isFavorite,
      toggleFavorite,
      recentVisits,
      recordVisit,
      mergedLightConversations,
      sidebarState,
      setMode,
      setView,
      setSearchQuery,
      setSearchScope,
      setAppsCategoryFilter,
      toggleSectionExpanded,
      setModeScrollTop,
      chatBridge,
      registerChatBridge,
      isWorkspaceSidebarMounted,
      pendingChatLaunch,
      queueChatLaunch,
      clearPendingChatLaunch,
    ]
  );

  return (
    <WorkspaceDirectoryContext.Provider value={value}>
      {children}
    </WorkspaceDirectoryContext.Provider>
  );
};
