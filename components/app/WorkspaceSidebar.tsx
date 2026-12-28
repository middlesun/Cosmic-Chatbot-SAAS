import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  FolderOpen,
  Heart,
  Hourglass,
  LayoutGrid,
  Loader2,
  MessageSquare,
  MessageSquarePlus,
  Orbit,
  PlaySquare,
  ScrollText,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useSidebarTheme } from '../../lib/sidebarTheme';
import {
  STARTER_EXPERIENCE_IDS,
  groupAppExperiences,
  groupChatExperiences,
  groupLightConversations,
  searchExperienceDirectory,
  type ExperienceEntry,
  type ExperienceSearchScope,
} from '../../lib/experienceDirectory';
import { useWorkspaceDirectory } from './WorkspaceDirectoryContext';
import { useWorkspaceActivity } from './WorkspaceActivityContext';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import CompanionAvatar from './CompanionAvatar';
import ChatSidebar from './ChatSidebar';
import SidebarProfileSwitcher from './navigation/SidebarProfileSwitcher';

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
  onNavigate?: () => void;
}

const WorkspaceSidebar: React.FC<WorkspaceSidebarProps> = ({
  inMobileDrawer = false,
  onNavigate,
}) => {
  const sidebarTheme = useSidebarTheme();
  const isDark = sidebarTheme === 'dark_obsidian';
  const navigate = useNavigate();
  const location = useLocation();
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

  const chatGroups = useMemo(() => groupChatExperiences(chatEntries), [chatEntries]);

  const filteredAppEntries = useMemo(() => {
    const cat = sidebarState.appsCategoryFilter;
    if (!cat || cat === 'all') return appEntries;
    return appEntries.filter((e) => e.category === cat);
  }, [appEntries, sidebarState.appsCategoryFilter]);

  const appGroups = useMemo(
    () => groupAppExperiences(filteredAppEntries),
    [filteredAppEntries]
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
    return groupLightConversations(lightConversations, knownProfileIds);
  }, [lightConversations, profileNameMap]);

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
    ? 'bg-[#141413] text-[#ECE7DE] border-[#23221F]'
    : 'bg-[#F3EFE7] text-[#3D3830] border-[rgba(61,56,48,0.12)]';
  const divider = isDark ? 'border-[#23221F]' : 'border-[rgba(61,56,48,0.10)]';
  const mutedText = isDark ? 'text-[#A69E91]' : 'text-[#6E665B]';
  const activeRowClass = isDark
    ? 'bg-[#252420] text-[#ECE7DE] border border-[#3B362C]'
    : 'bg-[#FFFFFF] text-[#3D3830] border border-[rgba(61,56,48,0.14)] shadow-[0_1px_2px_rgba(61,56,48,0.06)]';
  const idleRowClass = isDark
    ? 'text-[#DED7CB] border border-transparent hover:bg-[#1D1C1A]'
    : 'text-[#3D3830] border border-transparent hover:bg-[rgba(255,255,255,0.65)]';
  const trackBg = isDark
    ? 'bg-[#0F0F0E] border border-[#23221F]'
    : 'bg-[#E8E1D4] border border-[rgba(61,56,48,0.10)]';
  const pillSelected = isDark
    ? 'bg-[#2B2924] text-[#ECE7DE] border border-[#403B30]'
    : 'bg-[#FFFFFF] text-[#3D3830] border border-[rgba(61,56,48,0.14)] shadow-[0_1px_2px_rgba(61,56,48,0.07)]';
  const pillIdle = isDark
    ? 'text-[#A69E91] hover:text-[#ECE7DE]'
    : 'text-[#5C5449] hover:text-[#3D3830]';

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
        className={`group flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors ${
          active ? activeRowClass : idleRowClass
        }`}
      >
        <button
          type="button"
          onClick={() => handleOpenEntry(entry)}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
        >
          {/* Visual grammar: Circles = Chat identities, Rounded Squares = Apps */}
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
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                isDark
                  ? 'bg-[#28241E] border-[#3A332A] text-[#D4B47A]'
                  : 'bg-[#FAF7F2] border-[rgba(61,56,48,0.12)] text-[#8B7355]'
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
              {renderAppGlyph(entry.iconKey, 'h-3.5 w-3.5')}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="truncate text-[12.5px] font-semibold leading-tight">
                {entry.title}
              </span>
              {entry.publishStatus === 'admin_preview' && (
                <span className="shrink-0 rounded px-1 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-[#B8965A] text-[#111110]">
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
          className={`shrink-0 rounded-lg p-1.5 transition-colors cursor-pointer ${
            fav
              ? 'text-[#C26D5C] opacity-100'
              : isDark
              ? 'text-[#7F776A] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[#2B2924] hover:text-[#E8C5B8]'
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
    const hasResults = visibleItems.length > 0;

    return (
      <div className="space-y-3">
        {hasResults && (
          <div className="space-y-1">
            <p className={`px-2 text-[10.5px] font-bold uppercase tracking-[0.09em] ${mutedText}`}>
              {isChatScope ? 'Chat' : 'Apps'} ({visibleItems.length})
            </p>
            {visibleItems.map((entry) => renderExperienceRow(entry, false))}
          </div>
        )}

        {!hasResults && (
          <div
            className={`rounded-xl border px-3 py-4 text-center space-y-2 ${
              isDark
                ? 'bg-[#1A1917] border-[#2B2924]'
                : 'bg-[#FAF7F2] border-[rgba(61,56,48,0.12)]'
            }`}
          >
            <p className={`text-xs font-semibold ${isDark ? 'text-[#E8E2D7]' : 'text-[#3D3830]'}`}>
              No matches in {isChatScope ? 'Chat' : 'Apps'}
            </p>
            {crossScopeHint && (
              <button
                type="button"
                onClick={() => setSearchScope(crossScopeHint.type === 'chat' ? 'chat' : 'apps')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-[#2B2720] text-[#DFC592] hover:bg-[#353026]'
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

  return (
    <aside
      aria-label="Chat and Apps workspace sidebar"
      data-sidebar-theme={sidebarTheme}
      style={
        activeExperienceNav
          ? {
              backgroundColor: activeExperienceNav.navBg,
              borderRightColor: isDark ? 'rgba(184, 150, 90, 0.16)' : undefined,
              ['--cc-exp-accent' as string]: activeExperienceNav.accent,
            }
          : undefined
      }
      className={`flex h-full flex-col border-r shrink-0 transition-[background-color,border-color] duration-300 motion-reduce:transition-none ${
        inMobileDrawer ? 'w-full border-r-0' : 'w-[288px]'
      } ${shellBg}`}
    >
      {/* Prominent Active Birth Profile */}
      <div className={`px-3 pt-3 pb-2.5 space-y-2.5 border-b ${divider}`}>
        <div className="rounded-xl overflow-hidden">
          <SidebarProfileSwitcher isDark={isDark} onNavigate={onNavigate} />
        </div>

        {/* Chat | Apps Mode Toggle */}
        <div className={`flex items-center gap-1 rounded-xl p-0.5 ${trackBg}`} role="tablist" aria-label="Workspace mode">
          <button
            type="button"
            role="tab"
            aria-selected={sidebarState.mode === 'chat'}
            onClick={() => setMode('chat')}
            className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              sidebarState.mode === 'chat' ? pillSelected : pillIdle
            }`}
          >
            Chat
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sidebarState.mode === 'apps'}
            onClick={() => setMode('apps')}
            className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              sidebarState.mode === 'apps' ? pillSelected : pillIdle
            }`}
          >
            Apps
          </button>
        </div>

        {/* Explore Chat / Explore Apps action */}
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            navigate(sidebarState.mode === 'chat' ? '/app/consultants' : '/app/apps');
          }}
          className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
            isDark
              ? 'border-[#2B2924] bg-[#191816] text-[#E6DEC9] hover:bg-[#242320]'
              : 'border-[rgba(61,56,48,0.12)] bg-[#FAF7F2] text-[#3D3830] hover:bg-[#FFFFFF]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {sidebarState.mode === 'chat' ? (
              <Compass className="h-3.5 w-3.5 text-[#B8965A]" />
            ) : (
              <LayoutGrid className="h-3.5 w-3.5 text-[#B8965A]" />
            )}
            <span>{sidebarState.mode === 'chat' ? 'Explore Chat' : 'Explore Apps'}</span>
          </span>
          <ArrowUpRight className={`h-3.5 w-3.5 ${mutedText}`} />
        </button>

        {/* Dual-level alias-aware search */}
        <div className="space-y-1.5">
          <div className="relative">
            <Search className={`pointer-events-none h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${mutedText}`} />
            <input
              type="text"
              value={activeQuery}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => {
                window.setTimeout(() => setIsSearchFocused(false), 160);
              }}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                sidebarState.mode === 'chat'
                  ? 'Search experts, topics…'
                  : 'Search apps, money, love…'
              }
              aria-label="Search workspace directory"
              className={`w-full rounded-xl border pl-8 pr-7 py-1.5 text-xs focus:outline-none ${
                isDark
                  ? 'bg-[#0F0F0E] border-[#242320] text-[#ECE7DE] placeholder:text-[#7E7668] focus:border-[#B8965A]'
                  : 'bg-[#FFFFFF] border-[rgba(61,56,48,0.12)] text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#8B7355]'
              }`}
            />
            {activeQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className={`absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 cursor-pointer ${mutedText}`}
              >
                <X className="h-3 w-3" />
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
                  isDark ? 'text-[#DFC592] hover:underline' : 'text-[#7A613A] hover:underline'
                }`}
              >
                Back to {sidebarState.mode === 'chat' ? 'Chat' : 'Apps'}
              </button>
            </div>
          )}
        </div>

        {/* Recent | Favourites | All view tabs (independent per mode) */}
        {!activeQuery.trim() && (
          <div className={`flex items-center gap-1 rounded-xl p-0.5 ${trackBg}`}>
            {(
              [
                { id: 'recent', label: 'Recent' },
                { id: 'favourites', label: 'Favourites' },
                { id: 'all', label: 'All' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                className={`flex-1 rounded-lg py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  activeView === tab.id ? pillSelected : pillIdle
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* New Chat lives exclusively inside Chat mode, directly below Recent | Favourites | All */}
        {sidebarState.mode === 'chat' && !activeQuery.trim() && (
          <button
            type="button"
            onClick={handleNewChat}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#ECE7DE] text-[#111110] hover:bg-[#FFFFFF]'
                : 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
            }`}
          >
            <MessageSquarePlus className="h-3.5 w-3.5 shrink-0" />
            <span>New Chat</span>
          </button>
        )}
      </div>

      {/* Scrollable Directory / Conversations Content */}
      <div
        ref={scrollContainerRef}
        onScroll={(e) => {
          setModeScrollTop(sidebarState.mode, e.currentTarget.scrollTop);
        }}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2.5 py-2.5 space-y-3"
      >
        {activeQuery.trim() ? (
          renderSearchResults()
        ) : activeView === 'recent' ? (
          sidebarState.mode === 'apps' ? (
            /* RECENT — APPS MODE */
            <div className="space-y-3">
              {recentAppEntries.length > 0 ? (
                <div className="space-y-1">
                  <p className={`px-2 text-[10.5px] font-bold uppercase tracking-[0.09em] ${mutedText}`}>
                    Recently Opened
                  </p>
                  {recentAppEntries.map((entry) => renderExperienceRow(entry, false))}
                </div>
              ) : (
                <div className="space-y-1">
                  <p className={`px-2 text-[10.5px] font-bold uppercase tracking-[0.09em] ${mutedText}`}>
                    Suggested Apps
                  </p>
                  {starterEntries.map((entry) => renderExperienceRow(entry, false))}
                </div>
              )}

              {appRuns.length > 0 && (
                <div className={`space-y-1 pt-2 border-t ${divider}`}>
                  <p className={`px-2 text-[10.5px] font-bold uppercase tracking-[0.09em] ${mutedText}`}>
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
                        className={`w-full flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors cursor-pointer ${idleRowClass}`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                            isDark ? 'bg-[#2A251F] text-[#D4B47A]' : 'bg-[#EAE3D7] text-[#8B7355]'
                          }`}
                        >
                          {run.status === 'running' ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <span className="truncate text-[12.5px] font-semibold flex-1">
                          {run.appTitle}
                        </span>
                        {run.status === 'running' && (
                          <span className={`shrink-0 text-[10px] font-medium ${mutedText}`}>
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
            /* RECENT — CHAT MODE: Auto-grouped collapsible folders */
            <div className="space-y-3">
              {(() => {
                const profileEntries = Object.entries(groupedRecentConversations.byProfile).filter(
                  ([, list]) => list.length > 0
                );
                const hasAny =
                  profileEntries.length > 0 ||
                  groupedRecentConversations.learning.length > 0 ||
                  groupedRecentConversations.general.length > 0;

                if (!hasAny) {
                  return (
                    <div
                      className={`rounded-xl border px-3 py-5 text-center space-y-2 ${
                        isDark
                          ? 'bg-[#1A1917] border-[#2B2924]'
                          : 'bg-[#FAF7F2] border-[rgba(61,56,48,0.12)]'
                      }`}
                    >
                      <MessageSquare className="mx-auto h-5 w-5 text-[#B8965A]" />
                      <p className={`text-xs font-semibold ${isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'}`}>
                        No recent conversations yet
                      </p>
                      <p className={`text-[11px] leading-relaxed ${mutedText}`}>
                        Start a new chat to organize threads by birth chart, learning, and general topics.
                      </p>
                    </div>
                  );
                }

                const renderConvRow = (conv: (typeof lightConversations)[number]) => {
                  const isActiveConv =
                    location.pathname === `/app/chat/${conv.id}` ||
                    chatBridge?.activeConversationId === conv.id;
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => handleOpenConversation(conv.id)}
                      className={`w-full flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors cursor-pointer ${
                        isActiveConv ? activeRowClass : idleRowClass
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          isDark ? 'bg-[#26231D] text-[#D4B47A]' : 'bg-[#EAE3D7] text-[#8B7355]'
                        }`}
                      >
                        <MessageSquare className="h-3 w-3" />
                      </span>
                      <span className="truncate text-[12px] font-medium flex-1">
                        {conv.title}
                      </span>
                    </button>
                  );
                };

                const chartsTotal = profileEntries.reduce((acc, [, list]) => acc + list.length, 0);
                const chartsOpen = isSectionOpen('recent-chat:charts', true);
                const learningOpen = isSectionOpen('recent-chat:learning', true);
                const generalOpen = isSectionOpen('recent-chat:general', true);

                return (
                  <>
                    {chartsTotal > 0 && (
                      <section className="space-y-1">
                        <button
                          type="button"
                          onClick={() => toggleSectionExpanded('recent-chat:charts', true)}
                          className={`w-full flex items-center justify-between px-2 py-1 text-[10.5px] font-bold uppercase tracking-[0.09em] cursor-pointer ${mutedText}`}
                        >
                          <span className="inline-flex items-center gap-1">
                            {chartsOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                            <span>Charts</span>
                          </span>
                          <span className="font-mono text-[10px]">{chartsTotal}</span>
                        </button>
                        {chartsOpen && (
                          <div className="space-y-1.5 pl-1">
                            {profileEntries.map(([profileId, list]) => {
                              const folderKey = `recent-chat:profile:${profileId}`;
                              const folderOpen = isSectionOpen(folderKey, true);
                              const label = profileNameMap.get(profileId) || 'Birth Chart';
                              return (
                                <div key={profileId} className="space-y-0.5">
                                  <button
                                    type="button"
                                    onClick={() => toggleSectionExpanded(folderKey, true)}
                                    className={`w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                                      isDark
                                        ? 'text-[#D6CEC0] hover:bg-[#1D1C1A]'
                                        : 'text-[#4A443B] hover:bg-[rgba(255,255,255,0.65)]'
                                    }`}
                                  >
                                    <span className="inline-flex items-center gap-1.5 min-w-0">
                                      <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#B8965A]" />
                                      <span className="truncate">{label}</span>
                                    </span>
                                    <span className={`font-mono text-[10px] ${mutedText}`}>
                                      {list.length}
                                    </span>
                                  </button>
                                  {folderOpen && (
                                    <div className="space-y-0.5 pl-2">
                                      {list.map(renderConvRow)}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    )}

                    {groupedRecentConversations.learning.length > 0 && (
                      <section className={`space-y-1 ${chartsTotal > 0 ? `pt-2 border-t ${divider}` : ''}`}>
                        <button
                          type="button"
                          onClick={() => toggleSectionExpanded('recent-chat:learning', true)}
                          className={`w-full flex items-center justify-between px-2 py-1 text-[10.5px] font-bold uppercase tracking-[0.09em] cursor-pointer ${mutedText}`}
                        >
                          <span className="inline-flex items-center gap-1">
                            {learningOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                            <BookOpen className="h-3 w-3 text-[#B8965A]" />
                            <span>Learning</span>
                          </span>
                          <span className="font-mono text-[10px]">
                            {groupedRecentConversations.learning.length}
                          </span>
                        </button>
                        {learningOpen && (
                          <div className="space-y-0.5">
                            {groupedRecentConversations.learning.map(renderConvRow)}
                          </div>
                        )}
                      </section>
                    )}

                    {groupedRecentConversations.general.length > 0 && (
                      <section
                        className={`space-y-1 ${
                          chartsTotal > 0 || groupedRecentConversations.learning.length > 0
                            ? `pt-2 border-t ${divider}`
                            : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleSectionExpanded('recent-chat:general', true)}
                          className={`w-full flex items-center justify-between px-2 py-1 text-[10.5px] font-bold uppercase tracking-[0.09em] cursor-pointer ${mutedText}`}
                        >
                          <span className="inline-flex items-center gap-1">
                            {generalOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                            <span>General</span>
                          </span>
                          <span className="font-mono text-[10px]">
                            {groupedRecentConversations.general.length}
                          </span>
                        </button>
                        {generalOpen && (
                          <div className="space-y-0.5">
                            {groupedRecentConversations.general.map(renderConvRow)}
                          </div>
                        )}
                      </section>
                    )}
                  </>
                );
              })()}
            </div>
          )
        ) : activeView === 'favourites' ? (
          <div className="space-y-2">
            {favouriteEntries.length === 0 ? (
              <div
                className={`rounded-xl border px-3 py-5 text-center space-y-2.5 ${
                  isDark
                    ? 'bg-[#1A1917] border-[#2B2924]'
                    : 'bg-[#FAF7F2] border-[rgba(61,56,48,0.12)]'
                }`}
              >
                <Heart className="mx-auto h-5 w-5 text-[#B8965A]" />
                <p className={`text-xs font-semibold ${isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'}`}>
                  No pinned {sidebarState.mode === 'chat' ? 'chats' : 'apps'} yet
                </p>
                <p className={`text-[11px] leading-relaxed ${mutedText}`}>
                  Tap the heart next to any {sidebarState.mode === 'chat' ? 'guide' : 'app'} to keep it pinned here.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate?.();
                    navigate(sidebarState.mode === 'chat' ? '/app/consultants' : '/app/apps');
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                    isDark
                      ? 'bg-[#ECE7DE] text-[#111110]'
                      : 'bg-[#4A453D] text-[#FAF7F2]'
                  }`}
                >
                  <span>{sidebarState.mode === 'chat' ? 'Explore Chat' : 'Explore Apps'}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                {favouriteEntries.map((entry) => renderExperienceRow(entry, false))}
              </div>
            )}
          </div>
        ) : sidebarState.mode === 'chat' ? (
          /* ALL — CHAT MODE */
          <div className="space-y-3">
            {chatGroups.map((group) => {
              const open = isSectionOpen(group.key, true);
              return (
                <section key={group.key} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleSectionExpanded(group.key, true)}
                    className={`w-full flex items-center justify-between px-2 py-1 text-[10.5px] font-bold uppercase tracking-[0.09em] cursor-pointer ${mutedText}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                      <span>{group.label}</span>
                    </span>
                    <span className="font-mono text-[10px]">{group.entries.length}</span>
                  </button>
                  {open && (
                    <div className="space-y-0.5">
                      {group.entries.map((entry) => renderExperienceRow(entry, true))}
                    </div>
                  )}
                </section>
              );
            })}

            {/* Unified Your Conversations folders */}
            <section className={`pt-2.5 border-t space-y-1.5 ${divider}`}>
              <button
                type="button"
                onClick={() => toggleSectionExpanded('chat-group:your-conversations', true)}
                className={`w-full flex items-center justify-between px-2 py-1 text-[10.5px] font-bold uppercase tracking-[0.09em] cursor-pointer ${mutedText}`}
              >
                <span className="inline-flex items-center gap-1">
                  {isSectionOpen('chat-group:your-conversations', true) ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronRight className="h-3 w-3" />
                  )}
                  <span>Your Conversations</span>
                </span>
                <span className="font-mono text-[10px]">
                  {chatBridge
                    ? chatBridge.conversations.filter((c) => c.pillar !== 'clarity').length
                    : lightConversations.length}
                </span>
              </button>

              {isSectionOpen('chat-group:your-conversations', true) && (
                chatBridge ? (
                  <div className="rounded-xl overflow-hidden">
                    <ChatSidebar
                      embeddedInWorkspaceSidebar
                      profiles={chatBridge.profiles}
                      conversations={chatBridge.conversations}
                      catalog={chatBridge.catalog}
                      companionCatalog={chatBridge.companionCatalog}
                      activeConversationId={chatBridge.activeConversationId}
                      activeTabConversationIds={chatBridge.activeTabConversationIds}
                      maxActiveTabs={chatBridge.maxActiveTabs}
                      favorites={chatBridge.favorites}
                      searchQuery={chatBridge.searchQuery}
                      sortBy={chatBridge.sortBy}
                      isLocked={false}
                      isCollapsed={false}
                      showMobileDrawer={false}
                      onCloseMobileDrawer={() => onNavigate?.()}
                      onToggleCollapse={() => {}}
                      onToggleLock={() => {}}
                      onSearchChange={chatBridge.onSearchChange}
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
                  </div>
                ) : lightConversations.length > 0 ? (
                  <div className="space-y-0.5">
                    {lightConversations.slice(0, 8).map((conv) => (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => {
                          onNavigate?.();
                          navigate(`/app/chat/${conv.id}`);
                        }}
                        className={`w-full flex items-center gap-2 rounded-xl px-2 py-1.5 text-left transition-colors cursor-pointer ${idleRowClass}`}
                      >
                        <MessageSquare className={`h-3.5 w-3.5 shrink-0 ${mutedText}`} />
                        <span className="truncate text-[12px] font-medium flex-1">
                          {conv.title}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate?.();
                        navigate('/app/chat');
                      }}
                      className={`w-full rounded-xl px-2 py-1.5 text-[11px] font-semibold text-left cursor-pointer ${
                        isDark ? 'text-[#DFC592] hover:bg-[#1D1C1A]' : 'text-[#7A613A] hover:bg-[#EAE3D7]'
                      }`}
                    >
                      Open all folders in Chat →
                    </button>
                  </div>
                ) : (
                  <p className={`px-2 py-1.5 text-[11px] ${mutedText}`}>
                    Start a conversation to organize threads by birth chart.
                  </p>
                )
              )}
            </section>
          </div>
        ) : (
          /* ALL — APPS MODE */
          <div className="space-y-3">
            {/* Account-scoped category filter chips */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
              {appCategoryPills.slice(0, 6).map((pill) => {
                const selected = sidebarState.appsCategoryFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setAppsCategoryFilter(pill.id)}
                    className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors cursor-pointer ${
                      selected
                        ? isDark
                          ? 'bg-[#363026] text-[#ECE7DE] border border-[#524839]'
                          : 'bg-[#4A453D] text-[#FAF7F2] border border-[#4A453D]'
                        : isDark
                        ? 'text-[#A69E91] border border-[#252420] hover:text-[#ECE7DE]'
                        : 'text-[#6E665B] border border-[rgba(61,56,48,0.12)] hover:text-[#3D3830]'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            {appGroups.map((group) => {
              const open = isSectionOpen(group.key, true);
              return (
                <section key={group.key} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleSectionExpanded(group.key, true)}
                    className={`w-full flex items-center justify-between px-2 py-1 text-[10.5px] font-bold uppercase tracking-[0.09em] cursor-pointer ${mutedText}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                      <span>{group.label}</span>
                    </span>
                    <span className="font-mono text-[10px]">{group.entries.length}</span>
                  </button>
                  {open && (
                    <div className="space-y-0.5">
                      {group.entries.map((entry) => renderExperienceRow(entry))}
                    </div>
                  )}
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
              className={`w-full flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                isDark
                  ? 'bg-[#26221C] border-[#3A332A] hover:bg-[#302A22]'
                  : 'bg-[#FFFFFF] border-[rgba(61,56,48,0.14)] hover:bg-[#FAF7F2]'
              }`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  chatActivity.isStreaming ? 'bg-[#B8965A] animate-pulse' : 'bg-[#4B8A61]'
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
              className={`w-full flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                isDark
                  ? 'bg-[#26221C] border-[#3A332A] hover:bg-[#302A22]'
                  : 'bg-[#FFFFFF] border-[rgba(61,56,48,0.14)] hover:bg-[#FAF7F2]'
              }`}
            >
              {liveAppRun.status === 'running' ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#B8965A]" />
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
    </aside>
  );
};

export default WorkspaceSidebar;
