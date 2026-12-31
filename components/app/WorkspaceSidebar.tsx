import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Clock,
  Coins,
  Compass,
  Heart,
  Home,
  Hourglass,
  Layers,
  LayoutGrid,
  Loader2,
  Lock,
  Menu,
  MessageSquare,
  MessageSquarePlus,
  MessagesSquare,
  Orbit,
  PanelLeftClose,
  PlaySquare,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { useSidebarTheme } from '../../lib/sidebarTheme';
import {
  STARTER_EXPERIENCE_IDS,
  groupAppExperiences,
  groupChatExperiences,
  groupLightConversations,
  isHomeWorkspaceRoute,
  isSettingsWorkspaceRoute,
  searchExperienceDirectory,
  type ExperienceEntry,
  type ExperienceSearchScope,
} from '../../lib/experienceDirectory';
import { useWorkspaceDirectory } from './WorkspaceDirectoryContext';
import { useWorkspaceActivity } from './WorkspaceActivityContext';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import { useAuth } from './AuthContext';
import CompanionAvatar from './CompanionAvatar';
import AstrologerAvatar, { resolveCouncilExpertAvatarUrl } from './AstrologerAvatar';
import ChatSidebar from './ChatSidebar';
import SidebarProfileSwitcher from './navigation/SidebarProfileSwitcher';
import SidebarNavTree, { SidebarCollapseRegion } from './navigation/SidebarNavTree';
import {
  HOME_WORKSPACE_NAV_SCHEMA,
  type SidebarIconName,
  type SidebarTreeNode,
} from './navigation/sidebarNavSchema';
import NotificationBell from './NotificationBell';
import Tooltip from './Tooltip';
import UserAvatar from './UserAvatar';
import { AnimatedBalanceText } from './ui/primitives';
import { getUserProfileDisplayLabel } from './chatUtilities';

function renderAppGlyph(iconKey: string | undefined, className = 'h-4 w-4') {
  switch (iconKey) {
    case 'scroll-text':
      return <ScrollText className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'calendar-days':
      return <CalendarDays className={className} />;
    case 'hourglass':
      return <Hourglass className={className} />;
    case 'orbit':
      return <Orbit className={className} />;
    case 'play-square':
      return <PlaySquare className={className} />;
    case 'layout-grid':
      return <LayoutGrid className={className} />;
    case 'compass':
      return <Compass className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

interface WorkspaceSidebarProps {
  /** True when rendered inside AppLayout's mobile drawer */
  inMobileDrawer?: boolean;
  /** Desktop narrow icon-rail mode */
  collapsed?: boolean;
  /** Preserved desktop sidebar lock state */
  isSidebarLocked?: boolean;
  onToggleCollapse?: () => void;
  onToggleLock?: () => void;
  /** Show the Cosmic Council brand header with collapse/lock (desktop) or close button (mobile) */
  showBrandHeader?: boolean;
  showNotificationBell?: boolean;
  onCloseMobileDrawer?: () => void;
  /** Injected Account & Settings panel rendered under the 4th (Settings) icon tab */
  settingsPanel?: React.ReactNode;
  displayBalanceLabel?: string;
  isLowCredits?: boolean;
  showAdminLink?: boolean;
  onNavigate?: () => void;
  /** Keeps the mobile drawer open across top-level room switches (Home / Chat / Apps / Settings) */
  onPreserveMobileDrawerOnNavigate?: () => void;
}

const WorkspaceSidebar: React.FC<WorkspaceSidebarProps> = ({
  inMobileDrawer = false,
  collapsed = false,
  isSidebarLocked = false,
  onToggleCollapse,
  onToggleLock,
  showBrandHeader = false,
  showNotificationBell = false,
  onCloseMobileDrawer,
  settingsPanel,
  displayBalanceLabel = '—',
  isLowCredits = false,
  showAdminLink = false,
  onNavigate,
  onPreserveMobileDrawerOnNavigate,
}) => {
  const sidebarTheme = useSidebarTheme();
  const isDark = sidebarTheme === 'dark_obsidian';
  const navigate = useNavigate();
  const location = useLocation();
  const { appUser, isPreviewMode } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const { chatActivity, appRuns, activeExperienceNav } = useWorkspaceActivity();

  const {
    entries,
    chatEntries,
    appEntries,
    isFavorite,
    toggleFavorite,
    recentVisits,
    recordVisit,
    lightConversations,
    sidebarState,
    setMode,
    setView,
    setSearchQuery,
    setSearchScope,
    setAppsCategoryFilter,
    toggleSectionExpanded,
    setModeScrollTop,
    chatBridge,
    queueChatLaunch,
    setWorkspaceSidebarMounted,
  } = useWorkspaceDirectory();

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [homeQuery, setHomeQuery] = useState('');
  const [conversationQuery, setConversationQuery] = useState('');
  const [guideQuery, setGuideQuery] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const prevModeRef = useRef(sidebarState.mode);

  useEffect(() => {
    if (inMobileDrawer) return;
    setWorkspaceSidebarMounted(true);
    return () => setWorkspaceSidebarMounted(false);
  }, [inMobileDrawer, setWorkspaceSidebarMounted]);

  // Restore saved scrollTop when switching between Chat and Apps modes
  useEffect(() => {
    if (prevModeRef.current === sidebarState.mode) return;
    prevModeRef.current = sidebarState.mode;
    const el = scrollContainerRef.current;
    if (el) {
      window.requestAnimationFrame(() => {
        el.scrollTop = sidebarState.scrollTopByMode[sidebarState.mode] || 0;
      });
    }
  }, [sidebarState.mode, sidebarState.scrollTopByMode]);

  const isRailCollapsed = !inMobileDrawer && collapsed;
  const isSettingsRoute = isSettingsWorkspaceRoute(location.pathname);
  const [isSettingsTabOpen, setIsSettingsTabOpen] = useState<boolean>(isSettingsRoute);
  const prevPathnameRef = useRef(location.pathname);

  useEffect(() => {
    if (prevPathnameRef.current === location.pathname) return;
    prevPathnameRef.current = location.pathname;
    if (isSettingsWorkspaceRoute(location.pathname)) {
      setIsSettingsTabOpen(true);
    } else {
      setIsSettingsTabOpen(false);
    }
  }, [location.pathname]);

  const isHomeActive = !isSettingsTabOpen && isHomeWorkspaceRoute(location.pathname);
  const isChatTabActive = !isSettingsTabOpen && !isHomeActive && sidebarState.mode === 'chat';
  const isAppsTabActive = !isSettingsTabOpen && !isHomeActive && sidebarState.mode === 'apps';
  const activeView = sidebarState.viewByMode?.[sidebarState.mode] ?? sidebarState.view;
  const activeQuery =
    sidebarState.mode === 'chat' ? sidebarState.chatSearch : sidebarState.appsSearch;
  const effectiveSearchScope: ExperienceSearchScope =
    sidebarState.searchScope === 'chat' || sidebarState.searchScope === 'apps'
      ? sidebarState.searchScope
      : sidebarState.mode;
  const showSearchChips =
    (isSearchFocused || activeQuery.trim().length > 0) &&
    sidebarState.searchScope !== null &&
    sidebarState.searchScope !== sidebarState.mode;

  const searchResult = useMemo(
    () => searchExperienceDirectory(entries, activeQuery, effectiveSearchScope),
    [entries, activeQuery, effectiveSearchScope]
  );

  // Flattened index of all Home / website modules (Chart Intelligence, Insights, Time Tracker, Discover, About, etc.)
  const homeNavIndex = useMemo(() => {
    const items: Array<{
      id: string;
      label: string;
      to: string;
      breadcrumb: string;
      icon?: SidebarIconName;
    }> = [];
    const seenRoutes = new Set<string>();

    const walk = (nodes: SidebarTreeNode[], trail: string[], parentIcon?: SidebarIconName) => {
      for (const node of nodes) {
        const icon = node.icon ?? parentIcon;
        if (node.kind === 'link') {
          if (!seenRoutes.has(node.to)) {
            seenRoutes.add(node.to);
            items.push({
              id: node.id,
              label: node.label,
              to: node.to,
              breadcrumb: trail.join(' · '),
              icon,
            });
          }
        } else {
          if (node.to && !seenRoutes.has(node.to)) {
            seenRoutes.add(node.to);
            items.push({
              id: node.id,
              label: node.label,
              to: node.to,
              breadcrumb: trail.join(' · '),
              icon,
            });
          }
          walk(node.children, [...trail, node.label], icon);
        }
      }
    };

    walk(HOME_WORKSPACE_NAV_SCHEMA.topShortcuts, []);
    for (const sec of HOME_WORKSPACE_NAV_SCHEMA.sections) {
      walk(sec.children, []);
    }
    walk(HOME_WORKSPACE_NAV_SCHEMA.bottomGroups, []);
    if (showAdminLink && !seenRoutes.has('/app/admin')) {
      items.push({
        id: 'admin-panel',
        label: 'Admin',
        to: '/app/admin',
        breadcrumb: 'Workspace',
        icon: 'star',
      });
    }
    return items;
  }, [showAdminLink]);

  const chatEntryBySlug = useMemo(() => {
    const map = new Map<string, ExperienceEntry>();
    for (const e of chatEntries) {
      map.set(e.slug.toLowerCase(), e);
      if (e.expertSlug) map.set(e.expertSlug.toLowerCase(), e);
    }
    return map;
  }, [chatEntries]);

  const homeUniversalResults = useMemo(() => {
    const raw = homeQuery.trim();
    if (!raw) return null;
    const q = raw.toLowerCase();

    const pageMatches = homeNavIndex
      .filter((item) => {
        const l = item.label.toLowerCase();
        const b = item.breadcrumb.toLowerCase();
        return l.includes(q) || b.includes(q);
      })
      .slice(0, 14);

    const chatExp = searchExperienceDirectory(entries, raw, 'chat');
    const appExp = searchExperienceDirectory(entries, raw, 'apps');

    const convMatches = (
      chatBridge
        ? chatBridge.conversations
            .filter((c) => {
              if (c.pillar === 'clarity') return false;
              const title = (c.title || '').toLowerCase();
              const comp = (c.companion_persona_json?.name || '').toLowerCase();
              const expert = (c.expert_slug || '').toLowerCase();
              return title.includes(q) || comp.includes(q) || expert.includes(q);
            })
            .map((c) => {
              const isCompanion = c.pillar === 'companion' || Boolean(c.companion_persona_json);
              const compSlug = (c.companion_slug || c.companion_persona_json?.slug || '').toLowerCase();
              const compCard = compSlug
                ? chatBridge.companionCatalog.find((k) => k.slug.toLowerCase() === compSlug)
                : undefined;
              const expertSlug = c.expert_slug || 'vedic_astrologer';
              return {
                id: c.id,
                title: c.title || compCard?.name || 'Untitled conversation',
                isCompanion,
                avatarUrl: isCompanion
                  ? compCard?.avatar_url ?? c.companion_persona_json?.avatar_url ?? null
                  : resolveCouncilExpertAvatarUrl(expertSlug, chatBridge.catalog),
                avatarName: isCompanion
                  ? compCard?.name || c.companion_persona_json?.name || c.title || 'Companion'
                  : 'Astrologer',
                palette: isCompanion
                  ? compCard?.monogram_palette ?? c.companion_persona_json?.monogram_palette ?? undefined
                  : undefined,
                expertSlug,
              };
            })
        : lightConversations
            .filter((c) => {
              if (c.pillar === 'clarity') return false;
              const title = (c.title || '').toLowerCase();
              const comp = (c.companion_name || '').toLowerCase();
              return title.includes(q) || comp.includes(q);
            })
            .map((c) => {
              const isCompanion = c.pillar === 'companion';
              const resolvedExpertSlug = !isCompanion
                ? (c.expert_slug || 'vedic_astrologer').trim()
                : '';
              const match = c.companion_slug
                ? chatEntryBySlug.get(c.companion_slug.toLowerCase())
                : !isCompanion
                ? chatEntryBySlug.get(resolvedExpertSlug.toLowerCase()) ||
                  chatEntryBySlug.get('vedic_astrologer')
                : undefined;
              return {
                id: c.id,
                title: c.title || c.companion_name || 'Untitled conversation',
                isCompanion,
                avatarUrl: match?.avatarUrl ?? null,
                avatarName: c.companion_name || match?.title || (isCompanion ? 'Companion' : 'Astrologer'),
                palette: match?.monogramPalette ?? undefined,
                expertSlug: resolvedExpertSlug || 'vedic_astrologer',
              };
            })
    ).slice(0, 8);

    return {
      pageMatches,
      convMatches,
      chatMatches: chatExp.chatMatches.slice(0, 8),
      appMatches: appExp.appMatches.slice(0, 10),
    };
  }, [homeQuery, homeNavIndex, entries, chatBridge, lightConversations, chatEntryBySlug]);

  const chatGroups = useMemo(() => groupChatExperiences(chatEntries), [chatEntries]);

  const appGroups = useMemo(
    () => groupAppExperiences(appEntries),
    [appEntries]
  );

  const appCategoryPills = useMemo(() => {
    const groups = groupAppExperiences(appEntries);
    return [
      { id: 'all', label: 'All' },
      ...groups.map((g) => ({
        id: g.key.replace('app-group:', ''),
        label: g.label,
      })),
    ];
  }, [appEntries]);

  const favouriteEntries = useMemo(() => {
    const pool = sidebarState.mode === 'chat' ? chatEntries : appEntries;
    return pool.filter((e) => isFavorite(e.id));
  }, [sidebarState.mode, chatEntries, appEntries, isFavorite]);

  const recentAppEntries = useMemo(() => {
    const byId = new Map(appEntries.map((e) => [e.id, e]));
    return recentVisits
      .filter((v) => v.type === 'app')
      .map((v) => byId.get(v.id))
      .filter((e): e is ExperienceEntry => Boolean(e));
  }, [recentVisits, appEntries]);

  const profileNameMap = useMemo(() => {
    const map = new Map<string, string>();
    const list =
      chatBridge?.profiles && chatBridge.profiles.length > 0
        ? chatBridge.profiles
        : activeProfileCtx?.profiles || [];
    for (const p of list) {
      map.set(p.id, p.short_name?.trim() || p.name?.trim() || 'Birth Chart');
    }
    return map;
  }, [chatBridge?.profiles, activeProfileCtx?.profiles]);

  const groupedRecentConversations = useMemo(() => {
    const knownProfileIds = Array.from(profileNameMap.keys());
    const q = conversationQuery.trim().toLowerCase();
    const pool = q
      ? lightConversations.filter((c) => {
          const title = (c.title || '').toLowerCase();
          const comp = (c.companion_name || '').toLowerCase();
          return title.includes(q) || comp.includes(q);
        })
      : lightConversations;
    return groupLightConversations(pool, knownProfileIds);
  }, [lightConversations, profileNameMap, conversationQuery]);

  const filteredBridgeConversations = useMemo(() => {
    if (!chatBridge) return [];
    const q = conversationQuery.trim().toLowerCase();
    if (!q) return chatBridge.conversations;
    return chatBridge.conversations.filter((c) => {
      if (c.pillar === 'clarity') return false;
      const title = (c.title || '').toLowerCase();
      const compName = (c.companion_persona_json?.name || '').toLowerCase();
      const expertSlug = (c.expert_slug || '').toLowerCase();
      return title.includes(q) || compName.includes(q) || expertSlug.includes(q);
    });
  }, [chatBridge, conversationQuery]);

  const filteredLightTopRecent = useMemo(() => {
    const q = conversationQuery.trim().toLowerCase();
    const pool = lightConversations.filter((c) => {
      if (c.pillar === 'clarity') return false;
      if (!q) return true;
      const title = (c.title || '').toLowerCase();
      const comp = (c.companion_name || '').toLowerCase();
      return title.includes(q) || comp.includes(q);
    });
    return pool
      .slice()
      .sort((a, b) => {
        const bmDiff = Number(Boolean(b.is_bookmarked)) - Number(Boolean(a.is_bookmarked));
        if (bmDiff !== 0) return bmDiff;
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      })
      .slice(0, 5);
  }, [lightConversations, conversationQuery]);

  const filteredGuideMatches = useMemo(() => {
    const q = guideQuery.trim();
    if (!q) return null;
    return searchExperienceDirectory(chatEntries, q, 'chat').chatMatches;
  }, [chatEntries, guideQuery]);

  const pinnedFavouriteConversations = useMemo(() => {
    if (chatBridge) {
      return chatBridge.conversations
        .filter((c) => c.pillar !== 'clarity' && Boolean(c.is_bookmarked))
        .slice()
        .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
        .map((c) => {
          const isCompanion = c.pillar === 'companion' || Boolean(c.companion_persona_json);
          const compSlug = (c.companion_slug || c.companion_persona_json?.slug || '').toLowerCase();
          const compCard = compSlug ? chatBridge.companionCatalog.find((k) => k.slug.toLowerCase() === compSlug) : undefined;
          const expertSlug = c.expert_slug || 'vedic_astrologer';
          const expertMeta = chatBridge.catalog?.experts?.find((e) => e.slug === expertSlug);
          const displayTitle =
            isCompanion && compCard?.name && (!c.title || c.title === 'Companion Chat')
              ? compCard.name
              : c.title || 'Untitled conversation';
          return {
            id: c.id,
            title: displayTitle,
            isCompanion,
            avatarUrl: isCompanion
              ? compCard?.avatar_url ?? c.companion_persona_json?.avatar_url ?? null
              : resolveCouncilExpertAvatarUrl(expertSlug, chatBridge.catalog),
            avatarName: isCompanion
              ? compCard?.name || c.companion_persona_json?.name || displayTitle
              : expertMeta?.displayName || 'Astrologer',
            palette: isCompanion
              ? compCard?.monogram_palette ?? c.companion_persona_json?.monogram_palette ?? undefined
              : undefined,
            expertSlug,
          };
        });
    }
    return lightConversations
      .filter((c) => c.pillar !== 'clarity' && Boolean(c.is_bookmarked))
      .slice()
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      .map((c) => {
        const isCompanion = c.pillar === 'companion';
        const resolvedExpertSlug = !isCompanion
          ? (c.expert_slug || 'vedic_astrologer').trim()
          : '';
        const matchEntry = c.companion_slug
          ? chatEntryBySlug.get(c.companion_slug.toLowerCase())
          : !isCompanion
          ? chatEntryBySlug.get(resolvedExpertSlug.toLowerCase()) ||
            chatEntryBySlug.get('vedic_astrologer')
          : undefined;
        return {
          id: c.id,
          title: c.title || c.companion_name || 'Untitled conversation',
          isCompanion,
          avatarUrl: matchEntry?.avatarUrl ?? null,
          avatarName: c.companion_name || matchEntry?.title || (isCompanion ? 'Companion' : 'Astrologer'),
          palette: matchEntry?.monogramPalette ?? undefined,
          expertSlug: resolvedExpertSlug || 'vedic_astrologer',
        };
      });
  }, [chatBridge, lightConversations, chatEntryBySlug]);

  const starterEntries = useMemo(() => {
    const pool = sidebarState.mode === 'chat' ? chatEntries : appEntries;
    const ids = STARTER_EXPERIENCE_IDS[sidebarState.mode];
    return ids
      .map((id) => pool.find((e) => e.id === id))
      .filter((e): e is ExperienceEntry => Boolean(e));
  }, [chatEntries, appEntries, sidebarState.mode]);

  const handleOpenEntry = (entry: ExperienceEntry) => {
    recordVisit(entry);
    onNavigate?.();
    if (entry.type === 'chat') {
      if (entry.expertSlug) {
        queueChatLaunch({
          kind: 'expert',
          expertSlug: entry.expertSlug,
          profileId: activeProfileCtx?.activeProfileId || null,
        });
        navigate(entry.destination);
      } else {
        queueChatLaunch({
          kind: 'companion',
          companionSlug: entry.slug,
          profileId: activeProfileCtx?.activeProfileId || null,
        });
        navigate(entry.destination);
      }
      return;
    }
    navigate(entry.destination);
  };

  const handleNewChat = () => {
    onNavigate?.();
    if (location.pathname.startsWith('/app/chat') && chatBridge) {
      chatBridge.onCreateConversation(activeProfileCtx?.activeProfileId || null, 'reading');
      return;
    }
    queueChatLaunch({
      kind: 'new',
      profileId: activeProfileCtx?.activeProfileId || null,
    });
    navigate('/app/chat?new=1');
  };

  const isEntryActive = (entry: ExperienceEntry): boolean => {
    const cleanDest = entry.destination.split('?')[0];
    if (entry.type === 'app') {
      return location.pathname === cleanDest || location.pathname.startsWith(`${cleanDest}/`);
    }
    const params = new URLSearchParams(location.search);
    if (location.pathname.startsWith('/app/chat')) {
      if (entry.expertSlug && params.get('expert') === entry.expertSlug) return true;
      if (params.get('companion') === entry.slug) return true;
    }
    return false;
  };

  const isSectionOpen = (key: string, defaultOpen = true): boolean => {
    return sidebarState.expandedSections[key] !== undefined
      ? sidebarState.expandedSections[key]
      : defaultOpen;
  };

  // Footer live return / background status dock (reusing WorkspaceActivityContext)
  const isOnChat = location.pathname.startsWith('/app/chat');
  const showChatLive = !isOnChat && (chatActivity.isStreaming || chatActivity.completedUnread);
  const liveAppRun = appRuns.find((run) => {
    const viewingThis = location.pathname === `/app/apps/${run.appSlug}`;
    if (run.status === 'running') return !viewingThis;
    return !run.viewed && !viewingThis;
  });

  // Theme tokens using explicit hex/rgba (safe for Tailwind Play CDN v3)
  const shellBg = isDark
    ? 'cc-sidebar-shell-dark text-[#E6E0D4]'
    : 'bg-[#F3EFE7] text-[#3D3830] border-[rgba(61,56,48,0.12)]';
  const divider = isDark ? 'border-[rgba(204,187,152,0.08)]' : 'border-[rgba(61,56,48,0.10)]';
  const mutedText = isDark ? 'text-[#8C867C]' : 'text-[#6E665B]';
  const sectionLabelClass = isDark ? 'text-[#726C63]' : 'text-[#7A7165]';
  const activeRowClass = isDark
    ? 'cc-sidebar-row-active-dark font-semibold text-[#FAF7F2]'
    : 'bg-[#FFFFFF] text-[#2F2A22] font-bold border border-[rgba(61,56,48,0.14)] shadow-[0_1px_2px_rgba(61,56,48,0.06)]';
  const idleRowClass = isDark
    ? 'text-[#969087] font-medium hover:bg-white/[0.045] hover:text-[#DFD8CC]'
    : 'text-[#5A5247] font-medium border border-transparent hover:bg-[rgba(255,255,255,0.68)] hover:text-[#2F2A22]';
  const trackBg = isDark
    ? 'bg-black/35 border border-[rgba(204,187,152,0.08)]'
    : 'bg-[#E8E1D4] border border-[rgba(61,56,48,0.10)]';
  const primaryPillSelected = isDark
    ? 'bg-gradient-to-b from-[#D2BD96] to-[#BFA67A] text-[#171512] border-0 shadow-none'
    : 'bg-[#FFFFFF] text-[#2F2A22] border border-[rgba(61,56,48,0.14)] shadow-[0_1px_2px_rgba(61,56,48,0.07)]';
  const secondaryPillSelected = isDark
    ? 'bg-[#25272B] text-[#F2ECE0] border-0 shadow-none'
    : 'bg-[#FFFFFF] text-[#2F2A22] border border-[rgba(61,56,48,0.14)] shadow-[0_1px_2px_rgba(61,56,48,0.07)]';
  const pillIdle = isDark
    ? 'text-[#969087] hover:text-[#EFEAE0] hover:bg-white/[0.04] border-0'
    : 'text-[#5C5449] hover:text-[#2F2A22] border border-transparent';
  const searchInputClass = `w-full h-9 rounded-xl pl-9 pr-8 text-[13px] font-medium transition-[background-color,border-color,box-shadow,color] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus:outline-none ${
    isDark
      ? 'bg-white/[0.04] border border-[rgba(204,187,152,0.10)] text-[#F2ECE0] placeholder:text-[#787268] focus:bg-white/[0.06] focus:border-[#CBB894]/40 focus:ring-1 focus:ring-[#CBB894]/20'
      : 'bg-[#FFFFFF] border border-[rgba(61,56,48,0.16)] text-[#2F2A22] placeholder:text-[#8B8275] shadow-[0_1px_2px_rgba(61,56,48,0.04)] focus:border-[#8B7355] focus:ring-1 focus:ring-[#8B7355]/25'
  }`;
  const footerAccountLabel = isPreviewMode
    ? 'Preview'
    : getUserProfileDisplayLabel(appUser, 'Account');

  const newChatButton = (
    <button
      type="button"
      onClick={handleNewChat}
      className={`group cc-sidebar-row w-full h-9 inline-flex items-center justify-center gap-2 rounded-xl px-3 text-[13px] font-bold cursor-pointer ${
        isDark
          ? 'bg-[#1B2129] border border-[rgba(204,187,152,0.16)] text-[#EAE3D7] shadow-[inset_0_1px_0_rgba(244,236,220,0.07)] hover:bg-[#222933] hover:border-[rgba(204,187,152,0.30)] hover:text-[#F8F4EC]'
          : 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
      }`}
    >
      <MessageSquarePlus
        className={`h-[15px] w-[15px] shrink-0 transition-transform duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 ${
          isDark ? 'text-[#CBB894]' : ''
        }`}
      />
      <span>New Chat</span>
    </button>
  );

  const handleOpenConversation = (conversationId: string) => {
    onNavigate?.();
    if (location.pathname.startsWith('/app/chat') && chatBridge) {
      chatBridge.onSelectConversation(conversationId);
      return;
    }
    navigate(`/app/chat/${conversationId}`);
  };

  const renderExperienceRow = (entry: ExperienceEntry, showSubtitle = false) => {
    const active = isEntryActive(entry);
    const fav = isFavorite(entry.id);
    const isChat = entry.type === 'chat';
    // Keep all App rows strictly single-line; only show specialty subtitle when explicitly enabled on Chat rows
    const shouldShowSubtitle = isChat && showSubtitle && Boolean(entry.subtitle);

    return (
      <div
        key={entry.id}
        className={`group cc-sidebar-row flex min-h-[42px] items-center gap-2.5 rounded-xl px-2 py-1.5 ${
          active ? activeRowClass : idleRowClass
        }`}
      >
        <button
          type="button"
          onClick={() => handleOpenEntry(entry)}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
        >
          {/* Visual grammar: Circles = Chat identities (DPs preserved), Rounded Squares = Apps (.cc-glass-orb) */}
          {isChat ? (
            <div className="shrink-0">
              <CompanionAvatar
                name={entry.title}
                avatarUrl={entry.avatarUrl || undefined}
                palette={entry.monogramPalette || undefined}
                size="sm"
                shape="circle"
              />
            </div>
          ) : (
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] ${
                isDark
                  ? active
                    ? 'cc-glass-orb cc-sidebar-orb cc-sidebar-orb-active text-[#E6D1A5]'
                    : 'cc-glass-orb cc-sidebar-orb text-[#8D949E] group-hover:text-[#D5C096]'
                  : active
                  ? 'cc-glass-orb-light cc-sidebar-orb-light cc-sidebar-orb-light-active text-[#6E5327]'
                  : 'bg-[#FAF7F2] border border-[rgba(61,56,48,0.12)] text-[#8B7355] cc-sidebar-orb-light'
              }`}
              style={
                !isDark && entry.monogramPalette
                  ? {
                      backgroundColor: entry.monogramPalette.bg,
                      borderColor: `${entry.monogramPalette.ring}55`,
                      color: entry.monogramPalette.ink,
                    }
                  : undefined
              }
            >
              {renderAppGlyph(entry.iconKey, 'h-[15px] w-[15px]')}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`truncate text-[13.5px] leading-tight ${
                  active ? 'font-bold' : 'font-semibold'
                }`}
              >
                {entry.title}
              </span>
              {entry.publishStatus === 'admin_preview' && (
                <span className="shrink-0 rounded px-1 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-[#CBB894] text-[#111418]">
                  Draft
                </span>
              )}
            </div>
            {shouldShowSubtitle && (
              <span className={`block truncate text-[11px] leading-tight mt-0.5 ${mutedText}`}>
                {entry.subtitle}
              </span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(entry);
          }}
          aria-pressed={fav}
          aria-label={fav ? `Remove ${entry.title} from favourites` : `Pin ${entry.title} to favourites`}
          className={`shrink-0 rounded-lg p-1.5 transition-colors motion-reduce:transition-none cursor-pointer ${
            fav
              ? 'text-[#C26D5C] opacity-100'
              : isDark
              ? 'text-[#9AA2AC] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#1B2027] hover:text-[#E8C5B8]'
              : 'text-[#8B8275] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#EFEAE0] hover:text-[#B85A47]'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${fav ? 'fill-current' : ''}`} />
        </button>
      </div>
    );
  };

  const renderSearchResults = () => {
    const { chatMatches, appMatches, crossScopeHint } = searchResult;
    const isChatScope = effectiveSearchScope === 'chat';
    const visibleItems = isChatScope ? chatMatches : appMatches;
    const qLower = activeQuery.trim().toLowerCase();
    const convMatches = isChatScope && qLower
      ? (chatBridge
          ? chatBridge.conversations
              .filter((c) => c.pillar !== 'clarity' && (c.title || '').toLowerCase().includes(qLower))
              .map((c) => ({ id: c.id, title: c.title || 'Untitled conversation' }))
          : lightConversations
              .filter((c) => (c.title || '').toLowerCase().includes(qLower))
              .map((c) => ({ id: c.id, title: c.title })))
      : [];
    const hasResults = visibleItems.length > 0 || convMatches.length > 0;

    return (
      <div className="space-y-3">
        {convMatches.length > 0 && (
          <div className="space-y-1">
            <p className={`px-2 text-[10.5px] font-bold uppercase tracking-[0.09em] ${mutedText}`}>
              Conversations
            </p>
            {convMatches.slice(0, 12).map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => handleOpenConversation(conv.id)}
                className={`w-full flex items-center gap-2 rounded-xl px-2 py-1.5 text-left transition-colors cursor-pointer ${idleRowClass}`}
              >
                <MessageSquare className={`h-3.5 w-3.5 shrink-0 ${mutedText}`} />
                <span className="truncate text-[12px] font-medium flex-1">{conv.title}</span>
              </button>
            ))}
          </div>
        )}

        {visibleItems.length > 0 && (
          <div className="space-y-1">
            <p className={`px-2 text-[10.5px] font-bold uppercase tracking-[0.09em] ${mutedText}`}>
              {isChatScope ? 'Chat' : 'Apps'}
            </p>
            {visibleItems.map((entry) => renderExperienceRow(entry, false))}
          </div>
        )}

        {!hasResults && (
          <div
            className={`rounded-xl px-3 py-4 text-center space-y-2 ${
              isDark
                ? 'bg-[#181D23]'
                : 'bg-[#FAF7F2] border border-[rgba(61,56,48,0.12)]'
            }`}
          >
            <p className={`text-xs font-semibold ${isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'}`}>
              No matches in {isChatScope ? 'Chat' : 'Apps'}
            </p>
            {crossScopeHint && (
              <button
                type="button"
                onClick={() => setSearchScope(crossScopeHint.type === 'chat' ? 'chat' : 'apps')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
                  isDark
                    ? 'bg-[rgba(194,176,139,0.14)] text-[#D6BF94] hover:bg-[rgba(194,176,139,0.22)]'
                    : 'bg-[#EFEAE0] text-[#5C4A2C] hover:bg-[#E5DCCB]'
                }`}
              >
                <span>
                  {crossScopeHint.count} found in {crossScopeHint.type === 'chat' ? 'Chat' : 'Apps'} — view
                </span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            )}
            {!crossScopeHint && (
              <p className={`text-[11px] ${mutedText}`}>
                Try a direct name or keyword like &ldquo;{isChatScope ? 'vedic' : 'portrait'}&rdquo;.
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  const hasSettingsTab = Boolean(settingsPanel);

  const handleSelectHomeTab = () => {
    setIsSettingsTabOpen(false);
    if (isRailCollapsed) onToggleCollapse?.();
    onPreserveMobileDrawerOnNavigate?.();
    navigate('/app/home');
  };

  const handleSelectChatTab = () => {
    setIsSettingsTabOpen(false);
    setMode('chat');
    setView('recent');
    if (isRailCollapsed) onToggleCollapse?.();
    onPreserveMobileDrawerOnNavigate?.();
    if (!location.pathname.startsWith('/app/chat')) {
      navigate('/app/chat');
    }
  };

  const handleSelectAppsTab = () => {
    setIsSettingsTabOpen(false);
    setMode('apps');
    setView('recent');
    if (isRailCollapsed) onToggleCollapse?.();
    onPreserveMobileDrawerOnNavigate?.();
    navigate('/app/apps');
  };

  const handleSelectSettingsTab = () => {
    setIsSettingsTabOpen(true);
    if (isRailCollapsed) onToggleCollapse?.();
  };

  const iconTabBtnClass = (active: boolean) =>
    `cc-sidebar-row relative flex flex-col items-center justify-center gap-1 rounded-xl h-[52px] px-1 cursor-pointer ${
      active
        ? primaryPillSelected
        : isDark
        ? 'bg-white/[0.04] border-0 text-[#9A9388] hover:bg-white/[0.08] hover:text-[#FAF7F2]'
        : 'bg-[#FAF7F2] border border-[rgba(61,56,48,0.12)] text-[#5C5449] hover:bg-[#FFFFFF] hover:text-[#2F2A22]'
    }`;

  if (isRailCollapsed) {
    const railIconBtn = (active: boolean) =>
      `group relative flex h-9 w-9 items-center justify-center rounded-[10px] cc-sidebar-orb cursor-pointer ${
        active
          ? isDark
            ? 'cc-brass-pill shadow-[inset_0_1px_0_rgba(255,250,240,0.42),0_4px_14px_-4px_rgba(196,168,118,0.34)]'
            : primaryPillSelected
          : isDark
          ? 'cc-glass-orb text-[#8D949E] hover:text-[#D5C096]'
          : pillIdle
      }`;

    return (
      <aside
        aria-label="Workspace navigation"
        data-sidebar-theme={sidebarTheme}
        className={`flex h-full w-[62px] flex-col items-center border-r shrink-0 transition-[width,background-color] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${shellBg}`}
      >
        <div className={`flex w-full flex-col items-center gap-1.5 px-2 py-2.5 border-b ${divider}`}>
          {showNotificationBell && (
            <NotificationBell placement="sidebar" isDarkSidebar={isDark} />
          )}
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand navigation menu"
              title="Expand navigation menu"
              className={`p-2 rounded-[10px] active:translate-y-[0.5px] cc-control-transition cc-focus-ring motion-reduce:transition-none cursor-pointer shrink-0 ${
                isDark
                  ? 'bg-[#181D23] text-[#ECE7DE] hover:bg-[#1B2027]'
                  : 'border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.05)] hover:border-[rgba(61,56,48,0.22)] hover:bg-[#FDFBF7]'
              }`}
            >
              <Menu className="h-4 w-4" />
            </button>
          )}
          {onToggleLock && (
            <button
              type="button"
              onClick={onToggleLock}
              aria-pressed={isSidebarLocked}
              aria-label={isSidebarLocked ? 'Unlock sidebar state' : 'Lock sidebar state across pages'}
              title={isSidebarLocked ? 'Unlock sidebar state' : 'Lock sidebar state across pages'}
              className={`p-2 rounded-[10px] cc-control-transition cc-focus-ring motion-reduce:transition-none cursor-pointer shrink-0 ${
                isSidebarLocked
                  ? isDark
                    ? 'bg-[rgba(194,176,139,0.14)] text-[#D6BF94] hover:bg-[rgba(194,176,139,0.20)]'
                    : 'border border-[#8B7355]/45 bg-[#F7F1E5] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_2px_rgba(61,56,48,0.06)] hover:bg-[#EFE4CF]'
                  : isDark
                  ? 'bg-[#181D23] text-[#9AA2AC] hover:text-[#ECE7DE] hover:bg-[#1B2027]'
                  : 'border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF]/80 text-[#6E665B] hover:text-[#3D3830] hover:bg-[#FFFFFF] hover:border-[rgba(61,56,48,0.20)]'
              }`}
            >
              {isSidebarLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        <SidebarProfileSwitcher collapsed isDark={isDark} onNavigate={onNavigate} />

        <div
          className="flex flex-1 flex-col items-center gap-1.5 px-2 py-2.5"
          role="tablist"
          aria-orientation="vertical"
          aria-label="Workspace destination"
        >
          <Tooltip content="Home" placement="right">
            <button
              type="button"
              role="tab"
              aria-selected={isHomeActive}
              aria-label="Home"
              onClick={handleSelectHomeTab}
              className={railIconBtn(isHomeActive)}
            >
              <Home className="h-4 w-4" />
            </button>
          </Tooltip>
          <Tooltip content="Chat" placement="right">
            <button
              type="button"
              role="tab"
              aria-selected={isChatTabActive}
              aria-label="Chat"
              onClick={handleSelectChatTab}
              className={railIconBtn(isChatTabActive)}
            >
              <MessageSquare className="h-4 w-4" />
            </button>
          </Tooltip>
          <Tooltip content="Apps" placement="right">
            <button
              type="button"
              role="tab"
              aria-selected={isAppsTabActive}
              aria-label="Apps"
              onClick={handleSelectAppsTab}
              className={railIconBtn(isAppsTabActive)}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </Tooltip>
          {hasSettingsTab && (
            <Tooltip content={isLowCredits ? 'Settings (Low balance)' : 'Settings'} placement="right">
              <button
                type="button"
                role="tab"
                aria-selected={isSettingsTabOpen}
                aria-label={isLowCredits ? 'Settings (Low balance)' : 'Settings'}
                onClick={handleSelectSettingsTab}
                className={railIconBtn(isSettingsTabOpen)}
              >
                <Settings className="h-4 w-4" />
                {isLowCredits && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ${
                      isDark ? 'bg-[#E09589] ring-2 ring-[#0E1114]' : 'bg-[#7A3E36] ring-2 ring-[#EFEAE0]'
                    }`}
                  />
                )}
              </button>
            </Tooltip>
          )}
        </div>

        <div className={`flex w-full flex-col items-center gap-1.5 px-2 py-2.5 border-t ${divider}`}>
          {showAdminLink && (
            <Tooltip content="Admin" placement="right">
              <NavLink
                to="/app/admin"
                onClick={onNavigate}
                aria-label="Admin"
                className={({ isActive }) =>
                  `group relative flex h-9 w-9 items-center justify-center rounded-[10px] cc-sidebar-orb cursor-pointer ${
                    isActive
                      ? isDark
                        ? 'cc-glass-orb cc-sidebar-orb-active text-[#E6D1A5]'
                        : primaryPillSelected
                      : isDark
                      ? 'cc-glass-orb text-[#8D949E] hover:text-[#D5C096]'
                      : pillIdle
                  }`
                }
              >
                <ShieldCheck className="h-[15px] w-[15px] shrink-0" />
              </NavLink>
            </Tooltip>
          )}
          {hasSettingsTab && (
            <Tooltip
              content={`${footerAccountLabel} · ${displayBalanceLabel}`}
              placement="right"
            >
              <button
                type="button"
                onClick={handleSelectSettingsTab}
                aria-label="Open account & settings"
                className="relative flex h-9 w-9 items-center justify-center rounded-full transition-opacity hover:opacity-90 cursor-pointer"
              >
                <UserAvatar size="sm" />
                {isLowCredits && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 right-0 h-2.5 w-2.5 rounded-full ${
                      isDark ? 'bg-[#E09589] ring-2 ring-[#13171B]' : 'bg-[#7A3E36] ring-2 ring-[#F3EFE7]'
                    }`}
                  />
                )}
              </button>
            </Tooltip>
          )}
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Workspace navigation"
      data-sidebar-theme={sidebarTheme}
      style={
        activeExperienceNav && !isSettingsTabOpen
          ? {
              backgroundColor: activeExperienceNav.navBg,
              borderRightColor: isDark ? 'rgba(204, 187, 152, 0.14)' : undefined,
              ['--cc-exp-accent' as string]: activeExperienceNav.accent,
            }
          : undefined
      }
      className={`flex h-full flex-col border-r shrink-0 transition-[width,background-color,border-color] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        inMobileDrawer ? 'w-full border-r-0' : 'w-[288px]'
      } ${shellBg}`}
    >
      {/* Preserved Cosmic Council Header: Wordmark + Bell + Collapse/Expand + Lock (or Close on mobile) */}
      {showBrandHeader && (
        <div className="flex items-center justify-between gap-2 px-3.5 pt-2.5 pb-1 shrink-0">
          <Link
            to="/app/home"
            onClick={() => {
              setIsSettingsTabOpen(false);
              onNavigate?.();
            }}
            className={`font-['Plus_Jakarta_Sans',sans-serif] text-xl font-bold tracking-[-0.025em] truncate ${
              isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'
            }`}
          >
            CosmicCouncil
          </Link>
          <div className="flex items-center gap-1.5 shrink-0">
            {showNotificationBell && (
              <NotificationBell
                placement="sidebar"
                isDarkSidebar={isDark}
                onAfterNavigate={onNavigate}
              />
            )}
            {!inMobileDrawer && onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse navigation menu"
                title="Collapse navigation menu"
                className={`p-2 rounded-[10px] active:translate-y-[0.5px] cc-control-transition cc-focus-ring motion-reduce:transition-none cursor-pointer shrink-0 ${
                  isDark
                    ? 'bg-[#181D23] text-[#ECE7DE] hover:bg-[#1B2027]'
                    : 'border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.05)] hover:border-[rgba(61,56,48,0.22)] hover:bg-[#FDFBF7]'
                }`}
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )}
            {!inMobileDrawer && onToggleLock && (
              <button
                type="button"
                onClick={onToggleLock}
                aria-pressed={isSidebarLocked}
                aria-label={isSidebarLocked ? 'Unlock sidebar state' : 'Lock sidebar state across pages'}
                title={isSidebarLocked ? 'Unlock sidebar state' : 'Lock sidebar state across pages'}
                className={`p-2 rounded-[10px] cc-control-transition cc-focus-ring motion-reduce:transition-none cursor-pointer shrink-0 ${
                  isSidebarLocked
                    ? isDark
                      ? 'bg-[rgba(194,176,139,0.14)] text-[#D6BF94] hover:bg-[rgba(194,176,139,0.20)]'
                      : 'border border-[#8B7355]/45 bg-[#F7F1E5] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_2px_rgba(61,56,48,0.06)] hover:bg-[#EFE4CF]'
                    : isDark
                    ? 'bg-[#181D23] text-[#9AA2AC] hover:text-[#ECE7DE] hover:bg-[#1B2027]'
                    : 'border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF]/80 text-[#6E665B] hover:text-[#3D3830] hover:bg-[#FFFFFF] hover:border-[rgba(61,56,48,0.20)]'
                }`}
              >
                {isSidebarLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
              </button>
            )}
            {inMobileDrawer && onCloseMobileDrawer && (
              <button
                type="button"
                onClick={onCloseMobileDrawer}
                aria-label="Close navigation menu"
                className={`p-1.5 rounded-full cc-control-transition cc-focus-ring motion-reduce:transition-none cursor-pointer ${
                  isDark
                    ? 'text-[#9AA2AC] hover:text-[#ECE7DE] hover:bg-[#1B2027]'
                    : 'text-[#6E665B] hover:text-[#3D3830] hover:bg-[#FFFFFF]/70'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Prominent Active Birth Profile (no overflow-hidden so dropdown renders freely) */}
      <div className={`px-3 pt-0 pb-2 space-y-2 border-b ${divider}`}>
        <div className="-mx-2.5 -mt-1.5">
          <SidebarProfileSwitcher isDark={isDark} onNavigate={onNavigate} />
        </div>

        {/* Rounded-Square Destination Tabs with Labels: Home | Chat | Apps (Settings moved to footer) */}
        <div
          className="grid grid-cols-3 gap-1.5"
          role="tablist"
          aria-label="Workspace destination"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isHomeActive}
            aria-label="Home"
            onClick={handleSelectHomeTab}
            className={iconTabBtnClass(isHomeActive)}
          >
            <Home className="h-[18px] w-[18px] shrink-0" strokeWidth={isHomeActive ? 2.2 : 1.85} />
            <span className="text-[11px] font-bold leading-none tracking-[0.01em]">
              Home
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isChatTabActive}
            aria-label="Chat"
            onClick={handleSelectChatTab}
            className={iconTabBtnClass(isChatTabActive)}
          >
            <MessageSquare className="h-[18px] w-[18px] shrink-0" strokeWidth={isChatTabActive ? 2.2 : 1.85} />
            <span className="text-[11px] font-bold leading-none tracking-[0.01em]">
              Chat
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isAppsTabActive}
            aria-label="Apps"
            onClick={handleSelectAppsTab}
            className={iconTabBtnClass(isAppsTabActive)}
          >
            <LayoutGrid className="h-[18px] w-[18px] shrink-0" strokeWidth={isAppsTabActive ? 2.2 : 1.85} />
            <span className="text-[11px] font-bold leading-none tracking-[0.01em]">
              Apps
            </span>
          </button>
        </div>

        {/* Universal Search + New Chat action on Home */}
        {!isSettingsTabOpen && isHomeActive && (
          <div className="space-y-2">
            <div className="relative">
              <Search className={`pointer-events-none h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
              <input
                type="text"
                value={homeQuery}
                onChange={(e) => setHomeQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && homeQuery) {
                    e.preventDefault();
                    setHomeQuery('');
                  }
                }}
                placeholder="Search apps, chats, pages…"
                aria-label="Search everything"
                className={searchInputClass}
              />
              {homeQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setHomeQuery('')}
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 cursor-pointer transition-colors ${mutedText} ${
                    isDark ? 'hover:text-[#F2ECE0]' : 'hover:text-[#2F2A22]'
                  }`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {newChatButton}
          </div>
        )}

        {/* Mode-specific view tabs with compact labels smaller than top destination tabs */}
        {!isSettingsTabOpen && !isHomeActive && (
          <div
            className={`grid grid-cols-3 gap-1 rounded-xl p-1 ${trackBg}`}
            role="tablist"
            aria-label={sidebarState.mode === 'chat' ? 'Chat directory view' : 'Apps directory view'}
          >
            {(sidebarState.mode === 'chat'
              ? ([
                  { id: 'recent', label: 'Chats', Icon: MessagesSquare },
                  { id: 'favourites', label: 'Favorites', Icon: Heart },
                  { id: 'all', label: 'Guides', Icon: Users },
                ] as const)
              : ([
                  { id: 'recent', label: 'Recent', Icon: Clock },
                  { id: 'favourites', label: 'Favorites', Icon: Heart },
                  { id: 'all', label: 'All', Icon: Layers },
                ] as const)
            ).map(({ id, label, Icon }) => {
              const isSelected = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={label}
                  onClick={() => {
                    setView(id);
                    if (sidebarState.mode === 'chat') {
                      if (id === 'recent') {
                        onPreserveMobileDrawerOnNavigate?.();
                        if (!location.pathname.startsWith('/app/chat')) {
                          navigate('/app/chat');
                        }
                      } else if (id === 'all') {
                        onPreserveMobileDrawerOnNavigate?.();
                        navigate('/app/consultants');
                      }
                    }
                  }}
                  className={`cc-sidebar-row w-full flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 min-h-[42px] px-1 cursor-pointer ${
                    isSelected ? secondaryPillSelected : pillIdle
                  }`}
                >
                  <Icon
                    className="h-[14px] w-[14px] shrink-0"
                    strokeWidth={isSelected ? 2.1 : 1.75}
                  />
                  <span className="text-[9.5px] font-semibold leading-none tracking-[0.015em] whitespace-nowrap">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Direct New Chat action on Chat Favourites tab (no search field on that tab) */}
        {!isSettingsTabOpen && !isHomeActive && sidebarState.mode === 'chat' && activeView === 'favourites' && newChatButton}

        {/* Dual-level alias-aware search (Apps mode — placed below the segmented tab group to match Chat) */}
        {!isSettingsTabOpen && !isHomeActive && sidebarState.mode === 'apps' && (
          <div className="space-y-1.5">
            <div className="relative">
              <Search className={`pointer-events-none h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
              <input
                type="text"
                value={activeQuery}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => {
                  window.setTimeout(() => setIsSearchFocused(false), 160);
                }}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search apps, money, love…"
                aria-label="Search workspace directory"
                className={searchInputClass}
              />
              {activeQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 cursor-pointer ${mutedText}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {showSearchChips && (
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span className={`text-[10.5px] font-medium ${mutedText}`}>
                  Showing {effectiveSearchScope === 'chat' ? 'Chat' : 'Apps'} matches
                </span>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setSearchScope(null)}
                  className={`text-[10.5px] font-semibold cursor-pointer ${
                    isDark ? 'text-[#D6BF94] hover:underline' : 'text-[#7A613A] hover:underline'
                  }`}
                >
                  Back to {sidebarState.mode === 'chat' ? 'Chat' : 'Apps'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Scrollable Directory / Conversations / Home Outline Content */}
      <div
        ref={scrollContainerRef}
        onScroll={(e) => {
          if (!isHomeActive && !isSettingsTabOpen) {
            setModeScrollTop(sidebarState.mode, e.currentTarget.scrollTop);
          }
        }}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain cc-sidebar-scroll px-2.5 py-2.5 space-y-3"
      >
        {isSettingsTabOpen && settingsPanel ? (
          <div key="panel-settings" className="cc-sidebar-panel-enter">
            {settingsPanel}
          </div>
        ) : isHomeActive ? (
          homeUniversalResults ? (
            <div key="panel-home-search" className="space-y-3.5 cc-sidebar-panel-enter">
              {homeUniversalResults.pageMatches.length > 0 && (
                <div className="space-y-1">
                  <p className={`px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${sectionLabelClass}`}>
                    Pages &amp; Modules
                  </p>
                  {homeUniversalResults.pageMatches.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setHomeQuery('');
                        onNavigate?.();
                        navigate(item.to);
                      }}
                      className={`group cc-sidebar-row w-full flex min-h-[42px] items-center gap-2.5 rounded-xl px-2 py-1.5 text-left cursor-pointer ${idleRowClass}`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] ${
                          isDark
                            ? 'cc-glass-orb cc-sidebar-orb text-[#8D949E] group-hover:text-[#D5C096]'
                            : 'cc-glass-orb-light cc-sidebar-orb-light text-[#7E6B4C] group-hover:text-[#5B492D]'
                        }`}
                      >
                        {renderAppGlyph(item.icon, 'h-[15px] w-[15px]')}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-semibold leading-tight">
                          {item.label}
                        </span>
                        {item.breadcrumb && (
                          <span className={`block truncate text-[10.5px] font-medium mt-0.5 ${mutedText}`}>
                            {item.breadcrumb}
                          </span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {homeUniversalResults.appMatches.length > 0 && (
                <div className={`space-y-1 ${homeUniversalResults.pageMatches.length > 0 ? `pt-2.5 border-t ${divider}` : ''}`}>
                  <p className={`px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${sectionLabelClass}`}>
                    Apps
                  </p>
                  {homeUniversalResults.appMatches.map((entry) => renderExperienceRow(entry, false))}
                </div>
              )}

              {homeUniversalResults.chatMatches.length > 0 && (
                <div
                  className={`space-y-1 ${
                    homeUniversalResults.pageMatches.length > 0 || homeUniversalResults.appMatches.length > 0
                      ? `pt-2.5 border-t ${divider}`
                      : ''
                  }`}
                >
                  <p className={`px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${sectionLabelClass}`}>
                    Chat Guides
                  </p>
                  {homeUniversalResults.chatMatches.map((entry) => renderExperienceRow(entry, true))}
                </div>
              )}

              {homeUniversalResults.convMatches.length > 0 && (
                <div
                  className={`space-y-1 ${
                    homeUniversalResults.pageMatches.length > 0 ||
                    homeUniversalResults.appMatches.length > 0 ||
                    homeUniversalResults.chatMatches.length > 0
                      ? `pt-2.5 border-t ${divider}`
                      : ''
                  }`}
                >
                  <p className={`px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${sectionLabelClass}`}>
                    Conversations
                  </p>
                  {homeUniversalResults.convMatches.map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => {
                        setHomeQuery('');
                        handleOpenConversation(conv.id);
                      }}
                      className={`cc-sidebar-row w-full flex min-h-[40px] items-center gap-2.5 rounded-xl px-2 py-1.5 text-left cursor-pointer ${
                        location.pathname === `/app/chat/${conv.id}` ? activeRowClass : idleRowClass
                      }`}
                    >
                      {conv.isCompanion ? (
                        <CompanionAvatar
                          name={conv.avatarName}
                          avatarUrl={conv.avatarUrl}
                          palette={conv.palette}
                          size="xs"
                          shape="circle"
                        />
                      ) : (
                        <AstrologerAvatar
                          name={conv.avatarName}
                          slug={conv.expertSlug}
                          avatarUrl={conv.avatarUrl}
                          size="xs"
                        />
                      )}
                      <span className="truncate text-[13px] font-semibold flex-1">
                        {conv.title}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {homeUniversalResults.pageMatches.length === 0 &&
                homeUniversalResults.appMatches.length === 0 &&
                homeUniversalResults.chatMatches.length === 0 &&
                homeUniversalResults.convMatches.length === 0 && (
                  <div
                    className={`rounded-xl px-3 py-5 text-center space-y-1.5 ${
                      isDark
                        ? 'bg-[#171C23]'
                        : 'bg-[#FAF7F2] border border-[rgba(61,56,48,0.12)]'
                    }`}
                  >
                    <p className={`text-[13px] font-bold ${isDark ? 'text-[#F2ECE0]' : 'text-[#2F2A22]'}`}>
                      No matches found
                    </p>
                    <p className={`text-[11.5px] leading-relaxed ${mutedText}`}>
                      Try &ldquo;dasha&rdquo;, &ldquo;wealth&rdquo;, &ldquo;vedic&rdquo;, or &ldquo;navamsa&rdquo;.
                    </p>
                  </div>
                )}
            </div>
          ) : (
          <div key="panel-home" className="space-y-3 cc-sidebar-panel-enter">
            <SidebarNavTree
              schema={HOME_WORKSPACE_NAV_SCHEMA}
              isDark={isDark}
              embedded
              onNavigate={onNavigate}
            />

            {chatBridge?.activeConversationId && (
              <div className={`pt-2.5 border-t space-y-1 ${divider}`}>
                <p className={`px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${sectionLabelClass}`}>
                  Active Thread
                </p>
                <button
                  type="button"
                  onClick={() => handleOpenConversation(chatBridge.activeConversationId!)}
                  className={`cc-sidebar-row w-full flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left cursor-pointer ${idleRowClass}`}
                >
                  <MessageSquare className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#CBB894]' : 'text-[#8B7355]'}`} />
                  <span className="truncate text-[13px] font-semibold flex-1">
                    Return to conversation
                  </span>
                </button>
              </div>
            )}
          </div>
          )
        ) : sidebarState.mode === 'apps' && activeQuery.trim() ? (
          renderSearchResults()
        ) : activeView === 'recent' ? (
          sidebarState.mode === 'apps' ? (
            /* RECENT — APPS MODE */
            <div className="space-y-3">
              {recentAppEntries.length > 0 ? (
                <div className="space-y-1 cc-sidebar-panel-enter">
                  <p className={`px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${sectionLabelClass}`}>
                    Recently Opened
                  </p>
                  {recentAppEntries.map((entry) => renderExperienceRow(entry, false))}
                </div>
              ) : (
                <div className="space-y-1 cc-sidebar-panel-enter">
                  <p className={`px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${sectionLabelClass}`}>
                    Suggested Apps
                  </p>
                  {starterEntries.map((entry) => renderExperienceRow(entry, false))}
                </div>
              )}

              {appRuns.length > 0 && (
                <div className={`space-y-1 pt-2.5 border-t ${divider}`}>
                  <p className={`px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${sectionLabelClass}`}>
                    Recent App Runs
                  </p>
                  {appRuns.slice(0, 5).map((run) => {
                    const qs = new URLSearchParams();
                    if (run.profileId) qs.set('profileId', run.profileId);
                    if (run.partnerProfileId) qs.set('partnerProfileId', run.partnerProfileId);
                    const queryString = qs.toString();
                    const target = queryString
                      ? `/app/apps/${run.appSlug}?${queryString}`
                      : `/app/apps/${run.appSlug}`;
                    return (
                      <button
                        key={run.runKey}
                        type="button"
                        onClick={() => {
                          onNavigate?.();
                          navigate(target);
                        }}
                        className={`group cc-sidebar-row w-full flex min-h-[42px] items-center gap-2.5 rounded-xl px-2 py-1.5 text-left cursor-pointer ${idleRowClass} ${
                          isDark && run.status === 'running' ? 'cc-filament-ice' : ''
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] ${
                            isDark
                              ? run.status === 'running'
                                ? 'cc-glass-orb cc-sidebar-orb text-[#9FD4E4]'
                                : 'cc-glass-orb cc-sidebar-orb text-[#CBB894]'
                              : 'bg-[#EAE3D7] text-[#8B7355]'
                          }`}
                        >
                          {run.status === 'running' ? (
                            <Loader2 className="h-[15px] w-[15px] animate-spin" />
                          ) : (
                            <Sparkles className="h-[15px] w-[15px]" />
                          )}
                        </span>
                        <span className="truncate text-[13.5px] font-semibold flex-1">
                          {run.appTitle}
                        </span>
                        {run.status === 'running' && (
                          <span className={`shrink-0 text-[10px] font-medium ${isDark ? 'text-[#9FD4E4]' : mutedText}`}>
                            Running
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* CONVERSATIONS — CHAT MODE: Dedicated search + RECENT (with DPs & ... menu) + flat Chart Folders (no "Charts" wrapper header) */
            <div className="space-y-2.5">
              <div className="relative">
                <Search className={`pointer-events-none h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
                <input
                  type="text"
                  value={conversationQuery}
                  onChange={(e) => setConversationQuery(e.target.value)}
                  placeholder="Search conversations…"
                  aria-label="Search conversations"
                  className={searchInputClass}
                />
                {conversationQuery && (
                  <button
                    type="button"
                    aria-label="Clear conversations search"
                    onClick={() => setConversationQuery('')}
                    className={`absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 cursor-pointer ${mutedText}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {newChatButton}

              {chatBridge ? (
                <ChatSidebar
                  embeddedInWorkspaceSidebar
                  profiles={chatBridge.profiles}
                  conversations={filteredBridgeConversations}
                  catalog={chatBridge.catalog}
                  companionCatalog={chatBridge.companionCatalog}
                  activeConversationId={chatBridge.activeConversationId}
                  activeTabConversationIds={chatBridge.activeTabConversationIds}
                  maxActiveTabs={chatBridge.maxActiveTabs}
                  favorites={chatBridge.favorites}
                  searchQuery={conversationQuery}
                  sortBy={chatBridge.sortBy}
                  isLocked={false}
                  isCollapsed={false}
                  showMobileDrawer={false}
                  onCloseMobileDrawer={() => onNavigate?.()}
                  onToggleCollapse={() => {}}
                  onToggleLock={() => {}}
                  onSearchChange={setConversationQuery}
                  onSortChange={chatBridge.onSortChange}
                  onSelectConversation={(id) => {
                    onNavigate?.();
                    if (!location.pathname.startsWith('/app/chat')) {
                      navigate(`/app/chat/${id}`);
                    }
                    chatBridge.onSelectConversation(id);
                  }}
                  onToggleActiveTab={chatBridge.onToggleActiveTab}
                  onCreateConversation={(pid, modeType) => {
                    onNavigate?.();
                    if (!location.pathname.startsWith('/app/chat')) {
                      navigate('/app/chat');
                    }
                    chatBridge.onCreateConversation(pid, modeType);
                  }}
                  onStartNewCompanion={() => {
                    onNavigate?.();
                    navigate('/app/consultants');
                  }}
                  onOpenClarity={chatBridge.onOpenClarity}
                  onOpenAddChartModal={chatBridge.onOpenAddChartModal}
                  onToggleBookmark={chatBridge.onToggleBookmark}
                  onRenameConversation={chatBridge.onRenameConversation}
                  onSaveConversationToNotes={chatBridge.onSaveConversationToNotes}
                  savedConversationIds={chatBridge.savedConversationIds}
                  onDeleteConversation={chatBridge.onDeleteConversation}
                  onLoadFavorites={chatBridge.onLoadFavorites}
                />
              ) : (() => {
                const profileEntries = Object.entries(groupedRecentConversations.byProfile).filter(
                  ([, list]) => list.length > 0
                );
                const hasAny =
                  filteredLightTopRecent.length > 0 ||
                  profileEntries.length > 0 ||
                  groupedRecentConversations.learning.length > 0 ||
                  groupedRecentConversations.general.length > 0;

                if (!hasAny) {
                  return (
                    <div
                      className={`rounded-xl px-3 py-5 text-center space-y-2 ${
                        isDark
                          ? 'bg-[#181D23]'
                          : 'bg-[#FAF7F2] border border-[rgba(61,56,48,0.12)]'
                      }`}
                    >
                      <MessageSquare className={`mx-auto h-5 w-5 ${isDark ? 'text-[#CBB894]' : 'text-[#B8965A]'}`} />
                      <p className={`text-xs font-semibold ${isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'}`}>
                        {conversationQuery.trim() ? 'No matching conversations' : 'No conversations yet'}
                      </p>
                      <p className={`text-[11px] leading-relaxed ${mutedText}`}>
                        {conversationQuery.trim()
                          ? 'Try a different keyword.'
                          : 'Start a new chat to organize threads by birth chart.'}
                      </p>
                    </div>
                  );
                }

                const renderLightConvRow = (conv: (typeof lightConversations)[number], keyPrefix = '') => {
                  const isActiveConv = location.pathname === `/app/chat/${conv.id}`;
                  const isCompanion = conv.pillar === 'companion';
                  const resolvedExpertSlug = !isCompanion
                    ? (conv.expert_slug || 'vedic_astrologer').trim()
                    : '';
                  const matchEntry = conv.companion_slug
                    ? chatEntryBySlug.get(conv.companion_slug.toLowerCase())
                    : !isCompanion
                    ? chatEntryBySlug.get(resolvedExpertSlug.toLowerCase()) ||
                      chatEntryBySlug.get('vedic_astrologer')
                    : undefined;
                  return (
                    <button
                      key={`${keyPrefix}${conv.id}`}
                      type="button"
                      onClick={() => handleOpenConversation(conv.id)}
                      className={`w-full flex items-center gap-2 rounded-xl px-2 py-1.5 text-left transition-colors motion-reduce:transition-none cursor-pointer ${
                        isActiveConv ? activeRowClass : idleRowClass
                      }`}
                    >
                      {isCompanion ? (
                        <CompanionAvatar
                          name={conv.companion_name || matchEntry?.title || conv.title}
                          avatarUrl={matchEntry?.avatarUrl ?? null}
                          palette={matchEntry?.monogramPalette ?? undefined}
                          size="xs"
                          shape="circle"
                        />
                      ) : (
                        <AstrologerAvatar
                          name={matchEntry?.title || 'Astrologer'}
                          slug={matchEntry?.expertSlug || resolvedExpertSlug || 'vedic_astrologer'}
                          avatarUrl={matchEntry?.avatarUrl ?? null}
                          size="xs"
                        />
                      )}
                      <span className="flex items-center gap-1.5 min-w-0 flex-1">
                        {conv.is_bookmarked && (
                          <Bookmark
                            aria-label="Pinned conversation"
                            className={`h-3 w-3 shrink-0 ${
                              isDark ? 'fill-[#CBB894] text-[#CBB894]' : 'fill-[#8B7355] text-[#8B7355]'
                            }`}
                          />
                        )}
                        <span
                          className={`truncate text-[13px] flex-1 ${
                            isActiveConv
                              ? isDark
                                ? 'font-semibold text-[#FAF7F2]'
                                : 'font-semibold text-[#2F2A22]'
                              : isDark
                              ? 'font-medium text-[#969087] group-hover:text-[#DFD8CC]'
                              : 'font-medium text-[#5A5247]'
                          }`}
                        >
                          {conv.title}
                        </span>
                      </span>
                    </button>
                  );
                };

                const recentOpen = isSectionOpen('recent-chat:top-recent', true);
                const learningOpen = isSectionOpen('recent-chat:learning', true);
                const generalOpen = isSectionOpen('recent-chat:general', true);

                return (
                  <div key="panel-chat-recent-list" className="space-y-2.5 cc-sidebar-panel-enter">
                    {/* Top 5 Recent Chats directly with Astrologer / Companion DPs */}
                    {filteredLightTopRecent.length > 0 && (
                      <section className="space-y-1">
                        <button
                          type="button"
                          onClick={() => toggleSectionExpanded('recent-chat:top-recent', true)}
                          className={`cc-sidebar-row w-full flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer ${
                            isDark
                              ? 'text-[#7A7268] hover:text-[#CBB894]'
                              : 'text-[#7A7165] hover:text-[#2F2A22]'
                          }`}
                        >
                          <ChevronRight
                            className={`h-3 w-3 shrink-0 transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                              recentOpen ? 'rotate-90' : 'rotate-0'
                            }`}
                          />
                          <span>Recent</span>
                        </button>
                        <SidebarCollapseRegion isExpanded={recentOpen} innerClassName="space-y-0.5 pt-0.5">
                          {filteredLightTopRecent.map((conv) => renderLightConvRow(conv, 'light-top-'))}
                        </SidebarCollapseRegion>
                      </section>
                    )}

                    {/* Chart Folders directly — warm brown folder headers for clear visual hierarchy */}
                    {profileEntries.map(([profileId, list]) => {
                      const folderKey = `recent-chat:profile:${profileId}`;
                      const folderOpen = isSectionOpen(folderKey, false);
                      const label = profileNameMap.get(profileId) || 'Birth Chart';
                      return (
                        <div
                          key={profileId}
                          className={`rounded-2xl p-2 space-y-1 ${
                            isDark
                              ? 'bg-white/[0.025] border border-[rgba(204,187,152,0.08)]'
                              : 'border bg-[#EAE3D7]/60 border-[#3D3830]/10'
                          }`}
                        >
                          <div className="flex items-center justify-between px-1">
                            <button
                              type="button"
                              onClick={() => toggleSectionExpanded(folderKey, false)}
                              className={`cc-sidebar-row flex items-center gap-1.5 text-left min-w-0 flex-1 py-1 text-[12.5px] font-semibold cursor-pointer ${
                                isDark
                                  ? 'text-[#C2A67E] hover:text-[#DFC7A0]'
                                  : 'text-[#7A5E36] hover:text-[#3D3830]'
                              }`}
                            >
                              <ChevronRight
                                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                                  folderOpen ? 'rotate-90' : 'rotate-0'
                                } ${isDark ? 'text-[#8E7C63]' : 'text-[#8B7355]'}`}
                              />
                              <span className="truncate">{label}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onNavigate?.();
                                queueChatLaunch({ kind: 'new', profileId });
                                navigate(`/app/chat?profileId=${encodeURIComponent(profileId)}&new=1`);
                              }}
                              aria-label={`New chat for ${label}`}
                              className={`p-1 rounded cursor-pointer ${
                                isDark
                                  ? 'text-[#7E7467] hover:text-[#DFC7A0]'
                                  : 'text-[#8B8275] hover:text-[#3D3830]'
                              }`}
                            >
                              <MessageSquarePlus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <SidebarCollapseRegion isExpanded={folderOpen} innerClassName="space-y-0.5 pl-1 pt-0.5">
                            {list.map((conv) => renderLightConvRow(conv, `light-prof-${profileId}-`))}
                          </SidebarCollapseRegion>
                        </div>
                      );
                    })}

                    {groupedRecentConversations.learning.length > 0 && (
                      <div
                        className={`rounded-2xl p-2 space-y-1 ${
                          isDark
                            ? 'bg-white/[0.025] border border-[rgba(204,187,152,0.08)]'
                            : 'border bg-[#EAE3D7]/60 border-[#3D3830]/10'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleSectionExpanded('recent-chat:learning', false)}
                          className={`cc-sidebar-row w-full flex items-center gap-1.5 px-1 py-1 text-[12.5px] font-semibold cursor-pointer ${
                            isDark ? 'text-[#C2A67E] hover:text-[#DFC7A0]' : 'text-[#7A5E36] hover:text-[#3D3830]'
                          }`}
                        >
                          <ChevronRight
                            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                              learningOpen ? 'rotate-90' : 'rotate-0'
                            } ${isDark ? 'text-[#8E7C63]' : 'text-[#8B7355]'}`}
                          />
                          <span>Learning</span>
                        </button>
                        <SidebarCollapseRegion isExpanded={learningOpen} innerClassName="space-y-0.5 pl-1 pt-0.5">
                          {groupedRecentConversations.learning.map((conv) => renderLightConvRow(conv, 'light-learn-'))}
                        </SidebarCollapseRegion>
                      </div>
                    )}

                    {groupedRecentConversations.general.length > 0 && (
                      <div
                        className={`rounded-2xl p-2 space-y-1 ${
                          isDark
                            ? 'bg-white/[0.025] border border-[rgba(204,187,152,0.08)]'
                            : 'border bg-[#EAE3D7]/60 border-[#3D3830]/10'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleSectionExpanded('recent-chat:general', false)}
                          className={`cc-sidebar-row w-full flex items-center gap-1.5 px-1 py-1 text-[12.5px] font-semibold cursor-pointer ${
                            isDark ? 'text-[#C2A67E] hover:text-[#DFC7A0]' : 'text-[#7A5E36] hover:text-[#3D3830]'
                          }`}
                        >
                          <ChevronRight
                            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                              generalOpen ? 'rotate-90' : 'rotate-0'
                            } ${isDark ? 'text-[#8E7C63]' : 'text-[#8B7355]'}`}
                          />
                          <span>General Conversations</span>
                        </button>
                        <SidebarCollapseRegion isExpanded={generalOpen} innerClassName="space-y-0.5 pl-1 pt-0.5">
                          {groupedRecentConversations.general.map((conv) => renderLightConvRow(conv, 'light-gen-'))}
                        </SidebarCollapseRegion>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )
        ) : activeView === 'favourites' ? (
          sidebarState.mode === 'chat' ? (
            /* FAVOURITES — CHAT MODE: Two clean groups (Conversations + Guides) */
            <div key="panel-chat-favs" className="space-y-3 cc-sidebar-panel-enter">
              {pinnedFavouriteConversations.length === 0 && favouriteEntries.length === 0 ? (
                <div
                  className={`rounded-xl px-3 py-5 text-center space-y-2.5 ${
                    isDark
                      ? 'bg-[#181D23]'
                      : 'bg-[#FAF7F2] border border-[rgba(61,56,48,0.12)]'
                  }`}
                >
                  <Heart className={`mx-auto h-5 w-5 ${isDark ? 'text-[#CBB894]' : 'text-[#B8965A]'}`} />
                  <p className={`text-xs font-semibold ${isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'}`}>
                    No favourites yet
                  </p>
                  <p className={`text-[11px] leading-relaxed ${mutedText}`}>
                    Pin a conversation from its menu or tap the heart next to any guide to keep it here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setView('all')}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                      isDark ? 'cc-new-chat-glass' : 'bg-[#4A453D] text-[#FAF7F2]'
                    }`}
                  >
                    <span>Browse Guides</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <>
                  {pinnedFavouriteConversations.length > 0 && (
                    <section className="space-y-1">
                      <p className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${sectionLabelClass}`}>
                        Conversations
                      </p>
                      <div className="space-y-0.5">
                        {pinnedFavouriteConversations.map((conv) => (
                          <button
                            key={conv.id}
                            type="button"
                            onClick={() => handleOpenConversation(conv.id)}
                            className={`cc-sidebar-row w-full flex min-h-[40px] items-center gap-2 rounded-xl px-2 py-1.5 text-left cursor-pointer ${
                              location.pathname === `/app/chat/${conv.id}` ? activeRowClass : idleRowClass
                            }`}
                          >
                            {conv.isCompanion ? (
                              <CompanionAvatar
                                name={conv.avatarName}
                                avatarUrl={conv.avatarUrl}
                                palette={conv.palette}
                                size="xs"
                                shape="circle"
                              />
                            ) : (
                              <AstrologerAvatar
                                name={conv.avatarName}
                                slug={conv.expertSlug}
                                avatarUrl={conv.avatarUrl}
                                size="xs"
                              />
                            )}
                            <span className="flex items-center gap-1.5 min-w-0 flex-1">
                              <Bookmark
                                className={`h-3 w-3 shrink-0 ${
                                  isDark ? 'fill-[#CBB894] text-[#CBB894]' : 'fill-[#8B7355] text-[#8B7355]'
                                }`}
                              />
                              <span className={`truncate text-[13px] flex-1 ${location.pathname === `/app/chat/${conv.id}` ? 'font-bold' : 'font-semibold'}`}>
                                {conv.title}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {favouriteEntries.length > 0 && (
                    <section
                      className={`space-y-1 ${
                        pinnedFavouriteConversations.length > 0 ? `pt-2.5 border-t ${divider}` : ''
                      }`}
                    >
                      <p className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${sectionLabelClass}`}>
                        Guides
                      </p>
                      <div className="space-y-0.5">
                        {favouriteEntries.map((entry) => renderExperienceRow(entry, false))}
                      </div>
                    </section>
                  )}
                </>
              )}
            </div>
          ) : (
            /* FAVOURITES — APPS MODE */
            <div key="panel-apps-favs" className="space-y-2 cc-sidebar-panel-enter">
              {favouriteEntries.length === 0 ? (
                <div
                  className={`rounded-xl px-3 py-5 text-center space-y-2.5 ${
                    isDark
                      ? 'bg-[#181D23]'
                      : 'bg-[#FAF7F2] border border-[rgba(61,56,48,0.12)]'
                  }`}
                >
                  <Heart className={`mx-auto h-5 w-5 ${isDark ? 'text-[#CBB894]' : 'text-[#B8965A]'}`} />
                  <p className={`text-xs font-semibold ${isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'}`}>
                    No pinned apps yet
                  </p>
                  <p className={`text-[11px] leading-relaxed ${mutedText}`}>
                    Tap the heart next to any app to keep it pinned here.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate?.();
                      navigate('/app/apps');
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                      isDark ? 'cc-new-chat-glass' : 'bg-[#4A453D] text-[#FAF7F2]'
                    }`}
                  >
                    <span>Explore Apps</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <div className="space-y-1">
                  {favouriteEntries.map((entry) => renderExperienceRow(entry, false))}
                </div>
              )}
            </div>
          )
        ) : sidebarState.mode === 'chat' ? (
          /* GUIDES — CHAT MODE: Strictly Astrologers, Guides & Companions with its own Search (zero conversations) */
          <div key="panel-chat-guides" className="space-y-3 cc-sidebar-panel-enter">
            <div className="relative">
              <Search className={`pointer-events-none h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`} />
              <input
                type="text"
                value={guideQuery}
                onChange={(e) => setGuideQuery(e.target.value)}
                placeholder="Search guides, companions…"
                aria-label="Search guides and companions"
                className={searchInputClass}
              />
              {guideQuery && (
                <button
                  type="button"
                  aria-label="Clear guides search"
                  onClick={() => setGuideQuery('')}
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 cursor-pointer ${mutedText}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {newChatButton}

            {filteredGuideMatches ? (
              filteredGuideMatches.length > 0 ? (
                <div className="space-y-0.5 cc-sidebar-panel-enter">
                  {filteredGuideMatches.map((entry) => renderExperienceRow(entry, true))}
                </div>
              ) : (
                <div
                  className={`rounded-xl px-3 py-5 text-center space-y-1.5 ${
                    isDark
                      ? 'bg-[#181D23]'
                      : 'bg-[#FAF7F2] border border-[rgba(61,56,48,0.12)]'
                  }`}
                >
                  <p className={`text-xs font-semibold ${isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'}`}>
                    No matching guides
                  </p>
                  <p className={`text-[11px] ${mutedText}`}>
                    Try searching by name or specialty like &ldquo;vedic&rdquo; or &ldquo;tarot&rdquo;.
                  </p>
                </div>
              )
            ) : (
              chatGroups.map((group, groupIdx) => {
                const open = isSectionOpen(group.key, true);
                return (
                  <section
                    key={group.key}
                    className={`space-y-1 ${groupIdx > 0 ? `pt-3 border-t ${divider}` : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSectionExpanded(group.key, true)}
                      className={`group cc-sidebar-row w-full flex items-center justify-between rounded-lg px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer ${sectionLabelClass} ${
                        isDark ? 'hover:text-[#EAE3D7]' : 'hover:text-[#2F2A22]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ChevronRight
                          className={`h-3 w-3 shrink-0 transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                            open ? 'rotate-90' : 'rotate-0'
                          }`}
                        />
                        <span>{group.label}</span>
                      </span>
                    </button>
                    <SidebarCollapseRegion isExpanded={open} innerClassName="space-y-0.5 pt-0.5">
                      {group.entries.map((entry) => renderExperienceRow(entry, true))}
                    </SidebarCollapseRegion>
                  </section>
                );
              })
            )}
          </div>
        ) : (
          /* ALL — APPS MODE */
          <div key="panel-apps-all" className="space-y-3 cc-sidebar-panel-enter">
            {appGroups.map((group) => {
              const open = isSectionOpen(group.key, true);
              return (
                <section key={group.key} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleSectionExpanded(group.key, true)}
                    className={`group cc-sidebar-row w-full flex items-center justify-between rounded-lg px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] cursor-pointer ${sectionLabelClass} ${
                      isDark ? 'hover:text-[#EAE3D7]' : 'hover:text-[#2F2A22]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ChevronRight
                        className={`h-3 w-3 shrink-0 transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                          open ? 'rotate-90' : 'rotate-0'
                        }`}
                      />
                      <span>{group.label}</span>
                    </span>
                  </button>
                  <SidebarCollapseRegion isExpanded={open} innerClassName="space-y-0.5 pt-0.5">
                    {group.entries.map((entry) => renderExperienceRow(entry))}
                  </SidebarCollapseRegion>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Live Active Experience / Return Dock */}
      {(showChatLive || liveAppRun) && (
        <div className={`shrink-0 border-t px-2.5 py-2 space-y-1.5 ${divider}`}>
          {showChatLive && (
            <button
              type="button"
              onClick={() => {
                onNavigate?.();
                navigate(
                  chatActivity.conversationId
                    ? `/app/chat/${chatActivity.conversationId}`
                    : '/app/chat'
                );
              }}
              className={`w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left transition-colors motion-reduce:transition-none cursor-pointer ${
                isDark
                  ? `bg-[#181D23] hover:bg-[#1B2027] ${chatActivity.isStreaming ? 'cc-filament-ice' : ''}`
                  : 'border border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] hover:bg-[#FAF7F2]'
              }`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  chatActivity.isStreaming
                    ? isDark
                      ? 'cc-ice-dot animate-pulse'
                      : 'bg-[#B8965A] animate-pulse'
                    : 'bg-[#4B8A61]'
                }`}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11.5px] font-semibold leading-tight">
                  {chatActivity.label}
                </span>
                <span className={`block truncate text-[10.5px] ${mutedText}`}>
                  {chatActivity.isStreaming ? 'Writing reply…' : 'Reply ready · Return'}
                </span>
              </span>
            </button>
          )}

          {liveAppRun && (
            <button
              type="button"
              onClick={() => {
                onNavigate?.();
                const qs = new URLSearchParams();
                if (liveAppRun.profileId) qs.set('profileId', liveAppRun.profileId);
                if (liveAppRun.partnerProfileId) qs.set('partnerProfileId', liveAppRun.partnerProfileId);
                const queryString = qs.toString();
                navigate(
                  queryString
                    ? `/app/apps/${liveAppRun.appSlug}?${queryString}`
                    : `/app/apps/${liveAppRun.appSlug}`
                );
              }}
              className={`w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left transition-colors motion-reduce:transition-none cursor-pointer ${
                isDark
                  ? `bg-[#181D23] hover:bg-[#1B2027] ${liveAppRun.status === 'running' ? 'cc-filament-ice' : ''}`
                  : 'border border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] hover:bg-[#FAF7F2]'
              }`}
            >
              {liveAppRun.status === 'running' ? (
                <Loader2 className={`h-3.5 w-3.5 shrink-0 animate-spin ${isDark ? 'text-[#9FD4E4]' : 'text-[#B8965A]'}`} />
              ) : (
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    liveAppRun.status === 'error' ? 'bg-[#B85A47]' : 'bg-[#4B8A61]'
                  }`}
                />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11.5px] font-semibold leading-tight">
                  {liveAppRun.appTitle}
                </span>
                <span className={`block truncate text-[10.5px] ${mutedText}`}>
                  {liveAppRun.status === 'running'
                    ? 'Generating…'
                    : liveAppRun.status === 'ready'
                    ? 'Analysis ready · Open'
                    : 'Could not finish · View'}
                </span>
              </span>
            </button>
          )}
        </div>
      )}

      {/* Conditional Admin Panel Link (visible across Home, Chat & Apps; Settings panel already renders it) */}
      {showAdminLink && !isSettingsTabOpen && (
        <div className={`shrink-0 border-t px-2.5 py-2 ${divider}`}>
          <NavLink
            to="/app/admin"
            onClick={onNavigate}
            aria-label="Admin"
            className={({ isActive }) =>
              `group cc-sidebar-row cc-focus-ring w-full flex min-h-[44px] items-center gap-2.5 rounded-xl px-2 py-1.5 text-[14px] whitespace-nowrap ${
                isActive
                  ? isDark
                    ? 'cc-sidebar-row-active-dark font-bold'
                    : 'bg-[#FFFFFF] text-[#2F2A22] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(61,56,48,0.08)] border border-[rgba(61,56,48,0.12)]'
                  : isDark
                  ? 'text-[#B5AEA3] font-semibold hover:bg-[#191E26]/85 hover:text-[#F2ECE0]'
                  : 'text-[#4C453B] font-semibold border border-transparent hover:bg-[rgba(255,255,255,0.68)] hover:text-[#2F2A22]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] ${
                    isDark
                      ? isActive
                        ? 'cc-glass-orb cc-sidebar-orb cc-sidebar-orb-active text-[#E6D1A5]'
                        : 'cc-glass-orb cc-sidebar-orb text-[#8D949E] group-hover:text-[#D5C096]'
                      : isActive
                      ? 'cc-glass-orb-light cc-sidebar-orb-light cc-sidebar-orb-light-active text-[#6E5327]'
                      : 'cc-glass-orb-light cc-sidebar-orb-light text-[#7E6B4C] group-hover:text-[#5B492D]'
                  }`}
                >
                  <ShieldCheck className="h-[15px] w-[15px] shrink-0" />
                </span>
                <span className="whitespace-nowrap">Admin</span>
              </>
            )}
          </NavLink>
        </div>
      )}

      {/* Slim Footer: [Avatar · Name] + Settings gear + Live Balance Pill */}
      <div className={`shrink-0 border-t px-2.5 py-2 flex items-center justify-between gap-1.5 ${divider}`}>
        <button
          type="button"
          onClick={handleSelectSettingsTab}
          disabled={!hasSettingsTab}
          aria-label="Open account & settings"
          className={`cc-sidebar-row flex min-w-0 flex-1 items-center gap-2 rounded-xl px-1.5 py-1 text-left ${
            hasSettingsTab ? 'cursor-pointer' : 'cursor-default'
          } ${
            isSettingsTabOpen
              ? isDark
                ? 'cc-sidebar-row-active-dark font-bold'
                : 'bg-[#FFFFFF] text-[#2F2A22] font-bold shadow-[0_1px_2px_rgba(61,56,48,0.06)] border border-[rgba(61,56,48,0.12)]'
              : isDark
              ? 'text-[#D6CFC3] hover:bg-[#191E26]/85 hover:text-[#F7F3EA]'
              : 'text-[#3D3830] hover:bg-[rgba(255,255,255,0.65)]'
          }`}
        >
          <UserAvatar size="xs" />
          <span className="truncate text-[13px] font-semibold">
            {footerAccountLabel}
          </span>
        </button>

        {hasSettingsTab && (
          <Tooltip content={isLowCredits ? 'Settings (Low balance)' : 'Settings'} placement="top">
            <button
              type="button"
              onClick={handleSelectSettingsTab}
              aria-label={isLowCredits ? 'Settings (Low balance)' : 'Settings'}
              aria-pressed={isSettingsTabOpen}
              className={`group cc-sidebar-row relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg cursor-pointer ${
                isSettingsTabOpen
                  ? isDark
                    ? 'bg-[#232A35] text-[#E6D1A5]'
                    : 'bg-[#FFFFFF] text-[#6E5327] border border-[rgba(61,56,48,0.14)] shadow-[0_1px_2px_rgba(61,56,48,0.06)]'
                  : isDark
                  ? 'text-[#9E988E] hover:bg-[#1B212A] hover:text-[#F2ECE0]'
                  : 'text-[#6E665B] hover:bg-[rgba(255,255,255,0.72)] hover:text-[#2F2A22]'
              }`}
            >
              <Settings className="h-[15px] w-[15px] transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-45 motion-reduce:transition-none" />
              {isLowCredits && (
                <span
                  aria-hidden="true"
                  className={`absolute top-1 right-1 h-2 w-2 rounded-full ${
                    isDark ? 'bg-[#E09589] ring-2 ring-[#12161B]' : 'bg-[#7A3E36] ring-2 ring-[#F3EFE7]'
                  }`}
                />
              )}
            </button>
          </Tooltip>
        )}

        <Link
          to="/app/billing"
          onClick={onNavigate}
          aria-label={isLowCredits ? 'Wallet balance low' : 'Wallet balance'}
          className={`cc-sidebar-row shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-mono tabular-nums whitespace-nowrap ${
            isLowCredits
              ? isDark
                ? 'bg-[#7A3E36]/30 text-[#F2B8AF] border border-[#E09589]/30 font-semibold hover:bg-[#7A3E36]/40'
                : 'border border-[#7A3E36]/25 bg-[#F9EFEA] text-[#7A3E36] font-semibold hover:bg-[#F3E2D8]'
              : isDark
              ? 'bg-[#171C23] border border-[rgba(204,187,152,0.16)] text-[#D6C093] hover:bg-[#1C222B] hover:border-[rgba(214,191,148,0.34)] hover:text-[#E8D5AD]'
              : 'border border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] text-[#3D3830] font-semibold shadow-[0_1px_2px_rgba(61,56,48,0.04)] hover:border-[rgba(61,56,48,0.26)]'
          }`}
        >
          <Coins
            className={`h-3 w-3 shrink-0 ${
              isLowCredits
                ? isDark
                  ? 'text-[#E09589]'
                  : 'text-[#7A3E36]'
                : isDark
                ? 'text-[#CBB894]'
                : 'text-[#8B7355]'
            }`}
          />
          <span>
            {isLowCredits ? 'Low · ' : ''}
            <AnimatedBalanceText value={displayBalanceLabel} />
          </span>
        </Link>
      </div>
    </aside>
  );
};

export default WorkspaceSidebar;
