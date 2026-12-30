import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  BookmarkPlus,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  HeartHandshake,
  Layers,
  Lightbulb,
  Lock,
  MessageSquarePlus,
  MoreHorizontal,
  PanelLeftClose,
  Pencil,
  Search,
  Sparkles,
  Star,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  COMPANION_LABEL_PLURAL,
  COMPANION_LABEL_SINGULAR,
  type ChatCatalog,
  type ChatProfile,
  type ConversationRecord,
  type FavoriteMessageRecord,
  type PublicCompanionCard,
} from './chatTypes';
import CompanionAvatar from './CompanionAvatar';
import AstrologerAvatar, { resolveCouncilExpertAvatarUrl } from './AstrologerAvatar';
import CustomSelect from './CustomSelect';
import Tooltip from './Tooltip';
import { SidebarCollapseRegion } from './navigation/SidebarNavTree';
import { useSidebarTheme } from '../../lib/sidebarTheme';

interface ChatSidebarProps {
  profiles: ChatProfile[];
  conversations: ConversationRecord[];
  catalog?: ChatCatalog | null;
  companionCatalog?: PublicCompanionCard[];
  activeConversationId: string | null;
  activeTabConversationIds: string[];
  maxActiveTabs?: number;
  favorites: FavoriteMessageRecord[];
  searchQuery: string;
  sortBy: 'newest' | 'longest';
  isLocked: boolean;
  isCollapsed: boolean;
  showMobileDrawer: boolean;
  onCloseMobileDrawer: () => void;
  onToggleCollapse: () => void;
  onToggleLock: () => void;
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
  savedConversationIds?: Set<string>;
  onDeleteConversation: (conversationId: string) => void;
  onLoadFavorites: (profileId?: string) => void;
  onOpenAddChartModal?: () => void;
  /** Optional portal target inside AppLayout's unified mobile drawer (reuses this single instance to preserve state). */
  portalContainerEl?: HTMLDivElement | null;
  /** True when embedded inside WorkspaceSidebar's "Your Conversations" accordion */
  embeddedInWorkspaceSidebar?: boolean;
  /** True when desktop rail is hosted by WorkspaceSidebar (suppresses duplicate desktop aside) */
  hideDesktopRail?: boolean;
}

const getProfileDisplayLabel = (p: ChatProfile): string => {
  const short = p.short_name?.trim();
  if (p.is_default) {
    return short ? `You (${short})` : 'You';
  }
  return short || p.name;
};

const ChatSidebar: React.FC<ChatSidebarProps> = ({
  profiles,
  conversations,
  catalog = null,
  companionCatalog = [],
  activeConversationId,
  activeTabConversationIds,
  maxActiveTabs = 10,
  favorites,
  searchQuery,
  sortBy,
  isLocked,
  isCollapsed,
  showMobileDrawer,
  onCloseMobileDrawer,
  onToggleCollapse,
  onToggleLock,
  onSearchChange,
  onSortChange,
  onSelectConversation,
  onToggleActiveTab,
  onCreateConversation,
  onStartNewCompanion,
  onOpenClarity,
  onToggleBookmark,
  onRenameConversation,
  onSaveConversationToNotes,
  savedConversationIds,
  onDeleteConversation,
  onLoadFavorites,
  onOpenAddChartModal,
  portalContainerEl = null,
  embeddedInWorkspaceSidebar = false,
  hideDesktopRail = false,
}) => {
  const sidebarTheme = useSidebarTheme();
  const isDark = sidebarTheme === 'dark_obsidian';
  const [sidebarTab, setSidebarTab] = useState<'folders' | 'favorites'>('folders');
  const [pillarFilter, setPillarFilter] = useState<'all' | 'council' | 'companion'>('all');
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    general: true,
    companions: true,
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editingConvTitle, setEditingConvTitle] = useState<string>('');
  const [favFilterProfile, setFavFilterProfile] = useState<string>('');
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [openRowMenu, setOpenRowMenu] = useState<{
    rowId: string;
    conv: ConversationRecord;
    displayTitle: string;
    top: number;
    left: number;
    placeAbove: boolean;
  } | null>(null);
  const newMenuRef = useRef<HTMLDivElement | null>(null);
  const rowMenuRef = useRef<HTMLDivElement | null>(null);
  const rowMenuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const deleteCancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);

  const companionCatalogBySlug = useMemo(() => {
    const map = new Map<string, PublicCompanionCard>();
    for (const c of companionCatalog) {
      map.set(c.slug, c);
    }
    return map;
  }, [companionCatalog]);

  useEffect(() => {
    if (!editingRowId) return;
    const raf = window.requestAnimationFrame(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [editingRowId]);

  useEffect(() => {
    if (!confirmDeleteId) return;
    const raf = window.requestAnimationFrame(() => {
      deleteCancelBtnRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [confirmDeleteId]);

  useEffect(() => {
    if (!openRowMenu) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (rowMenuRef.current?.contains(target)) return;
      if (rowMenuTriggerRef.current?.contains(target)) return;
      setOpenRowMenu(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const trigger = rowMenuTriggerRef.current;
        setOpenRowMenu(null);
        trigger?.focus();
      }
    };
    const handleClose = () => setOpenRowMenu(null);
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleClose);
    window.addEventListener('scroll', handleClose, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleClose);
      window.removeEventListener('scroll', handleClose, true);
    };
  }, [openRowMenu]);

  useEffect(() => {
    if (!showNewMenu) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (newMenuRef.current && !newMenuRef.current.contains(e.target as Node)) {
        setShowNewMenu(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowNewMenu(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showNewMenu]);

  const startRenameConversation = (rowId: string, convId: string, currentTitle: string) => {
    setConfirmDeleteId(null);
    setEditingRowId(rowId);
    setEditingConvId(convId);
    setEditingConvTitle(currentTitle);
  };

  const commitRenameConversation = () => {
    if (!editingConvId) return;
    const clean = editingConvTitle.trim();
    if (clean && onRenameConversation) {
      onRenameConversation(editingConvId, clean);
    }
    setEditingConvId(null);
    setEditingRowId(null);
    setEditingConvTitle('');
  };

  const cancelRenameConversation = () => {
    setEditingConvId(null);
    setEditingRowId(null);
    setEditingConvTitle('');
  };

  const toggleFolder = (key: string) => {
    setExpandedFolders((prev) => ({
      ...prev,
      [key]: prev[key] === undefined ? false : !prev[key],
    }));
  };

  const isFolderOpen = (key: string) => expandedFolders[key] !== false;

  const sortConversations = (list: ConversationRecord[]) => {
    if (sortBy === 'longest') {
      // Preserve server-returned longest ordering within bookmarked vs regular groups
      return list
        .slice()
        .sort((a, b) => Number(Boolean(b.is_bookmarked)) - Number(Boolean(a.is_bookmarked)));
    }
    return list.slice().sort((a, b) => {
      const bmDiff = Number(Boolean(b.is_bookmarked)) - Number(Boolean(a.is_bookmarked));
      if (bmDiff !== 0) return bmDiff;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
  };

  const groupedConversations = useMemo(() => {
    const general: ConversationRecord[] = [];
    const companions: ConversationRecord[] = [];
    const byProfile: Record<string, ConversationRecord[]> = {};
    for (const p of profiles) {
      byProfile[p.id] = [];
    }

    for (const conv of conversations) {
      // Keep Clarity off-record threads out of the saved astrology & companion library
      if (conv.pillar === 'clarity') continue;

      const isCompanion = conv.pillar === 'companion' || Boolean(conv.companion_persona_json);

      // Unified Chart Folders: any chart-linked conversation (Council or Companion)
      // sits inside its birth chart folder. Unlinked threads go to General Conversations.
      if (conv.profile_id && byProfile[conv.profile_id]) {
        byProfile[conv.profile_id].push(conv);
        continue;
      }

      if (isCompanion) {
        companions.push(conv);
        general.push(conv);
      } else {
        general.push(conv);
      }
    }

    for (const key of Object.keys(byProfile)) {
      byProfile[key] = sortConversations(byProfile[key]);
    }

    return {
      general: sortConversations(general),
      companions: sortConversations(companions),
      byProfile,
    };
  }, [conversations, profiles, sortBy]);

  const recentConversations = useMemo(() => {
    return sortConversations(
      conversations.filter((conv) => {
        if (conv.pillar === 'clarity') return false;
        const isComp = conv.pillar === 'companion' || Boolean(conv.companion_persona_json);
        if (pillarFilter === 'companion' && !isComp) return false;
        if (pillarFilter === 'council' && isComp) return false;
        return true;
      })
    ).slice(0, 5);
  }, [conversations, pillarFilter, sortBy]);

  const handleOpenFavoritesTab = () => {
    setSidebarTab('favorites');
    onLoadFavorites(favFilterProfile || undefined);
  };

  if (isCollapsed && !showMobileDrawer && !embeddedInWorkspaceSidebar) {
    return null;
  }

  const renderConversationRow = (
    conv: ConversationRecord,
    rowKeyPrefix = '',
    options?: { inPersonGroup?: boolean }
  ) => {
    const rowId = `${rowKeyPrefix}${conv.id}`;
    const isActive = conv.id === activeConversationId;
    const isConfirming = confirmDeleteId === rowId;
    const isEditing = editingRowId === rowId;
    const isPinnedTab = activeTabConversationIds.includes(conv.id);
    const isCompanion = conv.pillar === 'companion' || Boolean(conv.companion_persona_json);
    const companionSlug = conv.companion_slug || conv.companion_persona_json?.slug || null;
    const catalogCard = companionSlug ? companionCatalogBySlug.get(companionSlug) : undefined;
    const companionName = catalogCard?.name || conv.companion_persona_json?.name;
    const previewSnippet = (conv.last_message_preview || '').trim();
    const rawTitle = (conv.title || '').trim();
    const isGenericCompanionTitle =
      !rawTitle ||
      rawTitle === 'Companion Chat' ||
      (Boolean(companionName) && rawTitle.toLowerCase() === companionName!.toLowerCase());
    const strippedTopicTitle =
      companionName && rawTitle.startsWith(`${companionName} ·`)
        ? rawTitle.slice(`${companionName} ·`.length).trim()
        : rawTitle;
    const isGenericCouncilTitle =
      !rawTitle ||
      rawTitle.toLowerCase() === 'new chat' ||
      rawTitle.toLowerCase() === 'new consultation' ||
      rawTitle.toLowerCase() === 'untitled' ||
      rawTitle.toLowerCase() === 'untitled chat';
    const displayTitle = isCompanion
      ? options?.inPersonGroup
        ? isGenericCompanionTitle
          ? previewSnippet
            ? previewSnippet.slice(0, 48) + (previewSnippet.length > 48 ? '…' : '')
            : 'Conversation'
          : strippedTopicTitle || 'Conversation'
        : companionName &&
          (!rawTitle ||
            rawTitle === 'Companion Chat' ||
            rawTitle.startsWith(`${companionName} ·`))
        ? companionName
        : conv.title
      : isGenericCouncilTitle && previewSnippet
      ? previewSnippet.slice(0, 48) + (previewSnippet.length > 48 ? '…' : '')
      : conv.title;
    const councilExpertSlug = conv.expert_slug || 'vedic_astrologer';
    const councilExpertMeta = catalog?.experts?.find((e) => e.slug === councilExpertSlug);
    const councilExpertName = councilExpertMeta?.displayName || 'Astrologer';
    const councilAvatarUrl = resolveCouncilExpertAvatarUrl(councilExpertSlug, catalog);

    return (
      <div
        key={rowId}
        className={`group flex ${
          embeddedInWorkspaceSidebar ? 'items-center px-2 py-1.5' : 'items-start px-2.5 py-2'
        } justify-between gap-1.5 rounded-xl text-left transition-all ${
          isActive
            ? isDark
              ? 'cc-sidebar-row-active-dark text-[#FAF7F2]'
              : 'bg-[#FAF7F2] text-[#2F2A22] shadow-[0_1px_2px_rgba(61,56,48,0.06)] border border-[rgba(61,56,48,0.12)]'
            : isDark
              ? 'text-[#969087] hover:bg-white/[0.045] hover:text-[#DFD8CC]'
              : 'text-[#5C5449] hover:bg-[#FAF7F2]/60'
        }`}
      >
        {isEditing ? (
          <div className="flex-1 min-w-0 py-0.5">
            <input
              ref={renameInputRef}
              type="text"
              value={editingConvTitle}
              maxLength={80}
              onChange={(e) => setEditingConvTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitRenameConversation();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  cancelRenameConversation();
                }
              }}
              onBlur={commitRenameConversation}
              onClick={(e) => e.stopPropagation()}
              aria-label={`Rename ${displayTitle}`}
              className={`w-full rounded-lg border px-2 py-1 text-xs font-medium focus:outline-none ${
                isDark
                  ? 'border-[#CBB894]/50 bg-[#0B0E11] text-[#ECE7DE]'
                  : 'border-[rgba(184,150,90,0.65)] bg-[#FDFBF7] text-[#3D3830]'
              }`}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              onSelectConversation(conv.id);
              onCloseMobileDrawer();
            }}
            onDoubleClick={(e) => {
              if (!onRenameConversation) return;
              e.stopPropagation();
              startRenameConversation(rowId, conv.id, displayTitle);
            }}
            className="flex flex-1 items-center gap-2 min-w-0 text-left cursor-pointer"
          >
            {isCompanion ? (
              !options?.inPersonGroup && (
                <CompanionAvatar
                  name={companionName || displayTitle}
                  avatarUrl={catalogCard?.avatar_url ?? conv.companion_persona_json?.avatar_url}
                  palette={
                    catalogCard?.monogram_palette ??
                    conv.companion_persona_json?.monogram_palette
                  }
                  size="xs"
                  shape="circle"
                />
              )
            ) : conv.pillar === 'clarity' ? (
              <span
                className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center ${
                  isDark ? 'cc-glass-orb cc-brass-ring text-[#CBB894]' : 'bg-[#F1ECE3] text-[#B8965A]'
                }`}
                style={
                  isDark
                    ? undefined
                    : {
                        backgroundImage:
                          'linear-gradient(145deg, rgba(255,252,245,0.6) 0%, rgba(61,56,48,0.06) 100%)',
                        boxShadow:
                          '0 2px 5px rgba(61,56,48,0.12), inset 0 1px 0 rgba(255,252,245,0.7), inset 0 0 0 1px rgba(184,150,90,0.28)',
                      }
                }
                aria-hidden="true"
              >
                <Lightbulb className="h-3.5 w-3.5" />
              </span>
            ) : (
              <AstrologerAvatar
                name={councilExpertName}
                slug={councilExpertSlug}
                avatarUrl={councilAvatarUrl}
                size="xs"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                {conv.is_bookmarked && (
                  <Bookmark
                    aria-label="Pinned conversation"
                    className={`h-3 w-3 shrink-0 ${
                      isDark ? 'fill-[#CBB894] text-[#CBB894]' : 'fill-[#8B7355] text-[#8B7355]'
                    }`}
                  />
                )}
                <span
                  className={`truncate ${
                    embeddedInWorkspaceSidebar ? 'text-[12.5px]' : 'text-[14px]'
                  } leading-snug ${
                    isActive
                      ? isDark
                        ? 'font-semibold text-[#FAF7F2]'
                        : 'font-semibold text-[#2F2A22]'
                      : isDark
                        ? 'font-medium text-[#969087] group-hover:text-[#DFD8CC]'
                        : 'font-medium text-[#5A5247]'
                  }`}
                >
                  {displayTitle}
                </span>
              </div>
              {isCompanion && previewSnippet && (
                <p
                  className={`mt-0.5 text-[11px] leading-snug line-clamp-1 ${
                    isDark
                      ? isActive
                        ? 'text-[#AEA79B]'
                        : 'text-[#6F6960]'
                      : 'text-[rgba(92,84,73,0.8)]'
                  }`}
                >
                  {previewSnippet}
                </p>
              )}
            </div>
          </button>
        )}

        {!isEditing && (
          <div className="flex items-center shrink-0 pt-0.5">
            {isConfirming ? (
              <div
                role="alert"
                aria-live="polite"
                className="flex items-center gap-1"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteConversation(conv.id);
                    setConfirmDeleteId(null);
                  }}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold text-[#FAF7F2] hover:opacity-90 cursor-pointer ${
                    isDark ? 'bg-[#A84E43]' : 'bg-[#7A3E36]'
                  }`}
                >
                  Delete
                </button>
                <button
                  ref={deleteCancelBtnRef}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmDeleteId(null);
                  }}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium cursor-pointer ${
                    isDark
                      ? 'text-[#9AA2AC] hover:text-[#ECE7DE] hover:bg-[#1B2027]'
                      : 'text-[#5C5449] hover:text-[#3D3830] hover:bg-[#3D3830]/10'
                  }`}
                >
                  No
                </button>
              </div>
            ) : (
              <button
                type="button"
                aria-label={`More actions for ${displayTitle}`}
                aria-haspopup="menu"
                aria-expanded={openRowMenu?.rowId === rowId}
                onClick={(e) => {
                  e.stopPropagation();
                  if (openRowMenu?.rowId === rowId) {
                    setOpenRowMenu(null);
                    return;
                  }
                  const btn = e.currentTarget;
                  rowMenuTriggerRef.current = btn;
                  const rect = btn.getBoundingClientRect();
                  const menuWidth = 184;
                  const spaceBelow = window.innerHeight - rect.bottom;
                  const placeAbove = spaceBelow < 220;
                  const rawLeft = rect.right - menuWidth;
                  const left = Math.max(8, Math.min(rawLeft, window.innerWidth - menuWidth - 8));
                  const top = placeAbove ? rect.top - 4 : rect.bottom + 4;
                  setOpenRowMenu({
                    rowId,
                    conv,
                    displayTitle,
                    top,
                    left,
                    placeAbove,
                  });
                }}
                className={`inline-flex h-6 w-6 items-center justify-center rounded-lg transition-opacity cursor-pointer ${
                  isDark
                    ? 'text-[#9AA2AC] hover:text-[#ECE7DE] hover:bg-[#1B2027]'
                    : 'text-[#5C5449] hover:text-[#3D3830] hover:bg-[#3D3830]/10'
                } ${
                  openRowMenu?.rowId === rowId
                    ? isDark
                      ? 'opacity-100 bg-[#1B2027] text-[#ECE7DE]'
                      : 'opacity-100 bg-[#3D3830]/10 text-[#3D3830]'
                    : 'opacity-55 sm:opacity-35 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
                }`}
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const sidebarBody = (
    <aside
      data-sidebar-theme={sidebarTheme}
      className={
        embeddedInWorkspaceSidebar
          ? `flex w-full flex-col ${isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'}`
            : `flex h-full w-full flex-col border-r transition-colors duration-200 motion-reduce:transition-none ${
              isDark
                ? 'bg-[#13171B] border-[rgba(236,231,222,0.06)] text-[#ECE7DE]'
                : 'bg-[#F1ECE3] border-[#3D3830]/10'
            }`
      }
    >
      {/* Header Controls */}
      {!embeddedInWorkspaceSidebar && (
      <div
        className={`flex items-center justify-between gap-2 px-4 py-3.5 border-b ${
          isDark ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
        }`}
      >
        <div ref={newMenuRef} className="relative flex-1 min-w-0">
          <button
            type="button"
            onClick={() => setShowNewMenu((v) => !v)}
            aria-expanded={showNewMenu}
            aria-haspopup="menu"
            className={`w-full inline-flex items-center justify-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold active:scale-[0.98] transition-all motion-reduce:transition-none cursor-pointer ${
              isDark
                ? 'cc-new-chat-glass'
                : 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
            }`}
          >
            <MessageSquarePlus className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#CBB894]' : ''}`} />
            <span className="truncate">New</span>
          </button>

          {showNewMenu && (
            <div
              role="menu"
              aria-label="Create new conversation"
              className={`animate-cc-dropdown-down absolute left-0 right-0 top-11 z-30 rounded-2xl border shadow-lg p-2 space-y-1 max-h-80 overflow-y-auto ${
                isDark
                  ? 'bg-[#13171B] border-[rgba(236,231,222,0.08)] shadow-[0_18px_42px_-12px_rgba(8,10,12,0.65)]'
                  : 'bg-[#FDFBF7] border-[#3D3830]/15'
              }`}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowNewMenu(false);
                  onCreateConversation(null, 'reading');
                  onCloseMobileDrawer();
                }}
                className={`w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold cursor-pointer ${
                  isDark
                    ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
                    : 'text-[#3D3830] hover:bg-[#F1ECE3]'
                }`}
              >
                <Sparkles className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#CBB894]' : 'text-[#8B8275]'}`} />
                <span>New Chat</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowNewMenu(false);
                  onCreateConversation(null, 'learn_astrology');
                  onCloseMobileDrawer();
                }}
                className={`w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold cursor-pointer ${
                  isDark
                    ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
                    : 'text-[#3D3830] hover:bg-[#F1ECE3]'
                }`}
              >
                <FolderOpen className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#CBB894]' : 'text-[#8B8275]'}`} />
                <span>Learn Astrology</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowNewMenu(false);
                  onStartNewCompanion();
                  onCloseMobileDrawer();
                }}
                className={`w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold cursor-pointer ${
                  isDark
                    ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
                    : 'text-[#3D3830] hover:bg-[#F1ECE3]'
                }`}
              >
                <HeartHandshake className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#D6BF94]' : 'text-[#8B7355]'}`} />
                <span>{COMPANION_LABEL_PLURAL}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowNewMenu(false);
                  onOpenClarity();
                  onCloseMobileDrawer();
                }}
                className={`w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold cursor-pointer ${
                  isDark
                    ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
                    : 'text-[#3D3830] hover:bg-[#F1ECE3]'
                }`}
              >
                <Lightbulb className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#D6BF94]' : 'text-[#B8965A]'}`} />
                <span>Clarity</span>
              </button>
              {profiles.length > 0 && (
                <div
                  className={`border-t my-1 pt-1 space-y-0.5 ${
                    isDark ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
                  }`}
                >
                  <p
                    className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'
                    }`}
                  >
                    Profiles
                  </p>
                  {profiles.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowNewMenu(false);
                        onCreateConversation(p.id, 'reading');
                        onCloseMobileDrawer();
                      }}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold cursor-pointer ${
                        isDark
                          ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
                          : 'text-[#3D3830] hover:bg-[#F1ECE3]'
                      }`}
                    >
                      <span className="truncate font-bold">
                        {getProfileDisplayLabel(p)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <div
                className={`border-t my-1 pt-1 ${
                  isDark ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
                }`}
              >
                {onOpenAddChartModal ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowNewMenu(false);
                      onOpenAddChartModal();
                      onCloseMobileDrawer();
                    }}
                    className={`w-full min-h-[40px] flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold transition-colors cursor-pointer ${
                      isDark
                        ? 'text-[#ECE7DE] bg-[#181D23] hover:bg-[#1B2027]'
                        : 'text-[#3D3830] bg-[#F1ECE3]/75 hover:bg-[#EAE3D7]'
                    }`}
                  >
                    <UserPlus className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#D6BF94]' : 'text-[#8B7355]'}`} />
                    <span>Add Birth Details</span>
                  </button>
                ) : (
                  <Link
                    to="/app/profiles"
                    role="menuitem"
                    onClick={() => {
                      setShowNewMenu(false);
                      onCloseMobileDrawer();
                    }}
                    className={`w-full min-h-[40px] flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold transition-colors cursor-pointer ${
                      isDark
                        ? 'text-[#ECE7DE] bg-[#181D23] hover:bg-[#1B2027]'
                        : 'text-[#3D3830] bg-[#F1ECE3]/75 hover:bg-[#EAE3D7]'
                    }`}
                  >
                    <UserPlus className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#D6BF94]' : 'text-[#8B7355]'}`} />
                    <span>Add Birth Details</span>
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleLock}
          aria-label={isLocked ? 'Unlock sidebar width' : 'Lock sidebar open'}
          className={`hidden lg:inline-flex p-2 rounded-xl transition-colors motion-reduce:transition-none ${
            isLocked
              ? isDark
                ? 'bg-[rgba(194,176,139,0.14)] text-[#D6BF94]'
                : 'border border-[#3D3830]/25 bg-[#FAF7F2] text-[#3D3830]'
              : isDark
                ? 'text-[#9AA2AC] hover:bg-[#1B2027] hover:text-[#ECE7DE]'
                : 'border border-transparent text-[#8B8275] hover:bg-[#EAE3D7] hover:text-[#3D3830]'
          }`}
        >
          {isLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
        </button>

        {!isLocked && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className={`hidden lg:inline-flex p-2 rounded-xl transition-colors motion-reduce:transition-none ${
              isDark
                ? 'text-[#9AA2AC] hover:bg-[#1B2027] hover:text-[#ECE7DE]'
                : 'text-[#8B8275] hover:bg-[#EAE3D7] hover:text-[#3D3830]'
            }`}
          >
            <PanelLeftClose className="h-3.5 w-3.5" />
          </button>
        )}

        {!portalContainerEl && (
          <button
            type="button"
            onClick={onCloseMobileDrawer}
            className={`lg:hidden p-2 rounded-xl ${
              isDark
                ? 'text-[#9AA2AC] hover:bg-[#1B2027] hover:text-[#ECE7DE]'
                : 'text-[#8B8275] hover:text-[#3D3830]'
            }`}
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      )}

      {/* Mode Switch: Folders vs Starred Favorites (standalone only) */}
      {!embeddedInWorkspaceSidebar && (
        <div className="flex items-center gap-1 px-4 pt-3 pb-2">
          <button
            type="button"
            onClick={() => setSidebarTab('folders')}
            className={`flex-1 rounded-xl py-1.5 text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
              sidebarTab === 'folders'
                ? isDark
                  ? 'cc-brass-pill'
                  : 'bg-[#FAF7F2] text-[#3D3830] border border-[#3D3830]/10'
                : isDark
                  ? 'text-[#9AA2AC] hover:text-[#ECE7DE]'
                  : 'text-[#8B8275] hover:text-[#3D3830]'
            }`}
          >
            Consultations
          </button>
          <button
            type="button"
            onClick={handleOpenFavoritesTab}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
              sidebarTab === 'favorites'
                ? isDark
                  ? 'cc-brass-pill'
                  : 'bg-[#FAF7F2] text-[#3D3830] border border-[#3D3830]/10'
                : isDark
                  ? 'text-[#9AA2AC] hover:text-[#ECE7DE]'
                  : 'text-[#8B8275] hover:text-[#3D3830]'
            }`}
          >
            <Star className="h-3 w-3" />
            <span>Starred</span>
          </button>
        </div>
      )}

      {/* Embedded compact micro-row: Newest · Longest  |  ★ Starred */}
      {embeddedInWorkspaceSidebar && (
        <div
          className={`flex items-center justify-between gap-2 px-1.5 pb-1.5 text-[11px] ${
            isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'
          }`}
        >
          {sidebarTab === 'folders' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSortChange('newest')}
                className={`transition-colors cursor-pointer ${
                  sortBy === 'newest'
                    ? isDark
                      ? 'text-[#ECE7DE] font-semibold underline underline-offset-4'
                      : 'text-[#3D3830] font-semibold underline underline-offset-4'
                    : isDark
                      ? 'hover:text-[#ECE7DE]'
                      : 'hover:text-[#3D3830]'
                }`}
              >
                Newest
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onSortChange('longest')}
                className={`transition-colors cursor-pointer ${
                  sortBy === 'longest'
                    ? isDark
                      ? 'text-[#ECE7DE] font-semibold underline underline-offset-4'
                      : 'text-[#3D3830] font-semibold underline underline-offset-4'
                    : isDark
                      ? 'hover:text-[#ECE7DE]'
                      : 'hover:text-[#3D3830]'
                }`}
              >
                Longest
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarTab('folders')}
              className={`font-semibold transition-colors cursor-pointer ${
                isDark ? 'text-[#D6BF94] hover:text-[#ECE7DE]' : 'text-[#7A613A] hover:text-[#3D3830]'
              }`}
            >
              ← Conversations
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (sidebarTab === 'favorites') {
                setSidebarTab('folders');
              } else {
                handleOpenFavoritesTab();
              }
            }}
            aria-pressed={sidebarTab === 'favorites'}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10.5px] font-semibold transition-colors motion-reduce:transition-none cursor-pointer ${
              sidebarTab === 'favorites'
                ? isDark
                  ? 'cc-slate-glass-pill text-[#ECE7DE]'
                  : 'bg-[#FAF7F2] text-[#3D3830] border border-[#3D3830]/15'
                : isDark
                  ? 'hover:bg-[#1B2027] hover:text-[#ECE7DE]'
                  : 'hover:bg-[#EAE3D7] hover:text-[#3D3830]'
            }`}
          >
            <Star className={`h-3 w-3 ${sidebarTab === 'favorites' ? 'fill-current text-[#CBB894]' : ''}`} />
            <span>Starred</span>
          </button>
        </div>
      )}

      {sidebarTab === 'folders' ? (
        <>
          {/* Pillar Filter + Search & Sort Strip (standalone only — embedded uses unified header above) */}
          {!embeddedInWorkspaceSidebar && (
            <div
              className={`px-4 pb-3 space-y-2 border-b ${
                isDark ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
              }`}
            >
              {/* Segmented All | Council | Companion Toggle */}
              <div
                className={`flex items-center gap-1 rounded-xl p-0.5 ${
                  isDark
                    ? 'bg-[#0B0E11]'
                    : 'bg-[#EAE3D7]/80 border border-[rgba(61,56,48,0.08)]'
                }`}
              >
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'council', label: 'Council' },
                    { id: 'companion', label: COMPANION_LABEL_SINGULAR },
                  ] as const
                ).map((seg) => (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => setPillarFilter(seg.id)}
                    className={`flex-1 rounded-lg py-1 text-[11px] font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
                      pillarFilter === seg.id
                        ? isDark
                          ? 'cc-slate-glass-pill'
                          : 'bg-[#FAF7F2] text-[#3D3830] shadow-[0_1px_2px_rgba(61,56,48,0.06)] border border-[#3D3830]/10'
                        : isDark
                          ? 'text-[#9AA2AC] hover:text-[#ECE7DE]'
                          : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    {seg.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search
                  className={`h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${
                    isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'
                  }`}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search threads..."
                  className={`w-full rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none ${
                    isDark
                      ? 'bg-[#0B0E11] text-[#ECE7DE] placeholder:text-[#9AA2AC]/70 focus:ring-1 focus:ring-[#CBB894]/40'
                      : 'border border-[rgba(61,56,48,0.12)] bg-[#FAF7F2] text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#3D3830]/35'
                  }`}
                />
              </div>

              <div
                className={`flex items-center justify-between text-[11px] ${
                  isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'
                }`}
              >
                <span>Sort folders by</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSortChange('newest')}
                    className={`transition-colors cursor-pointer ${
                      sortBy === 'newest'
                        ? isDark
                          ? 'text-[#ECE7DE] font-medium underline underline-offset-4'
                          : 'text-[#3D3830] font-medium underline underline-offset-4'
                        : isDark
                          ? 'hover:text-[#ECE7DE]'
                          : 'hover:text-[#3D3830]'
                    }`}
                  >
                    Newest
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => onSortChange('longest')}
                    className={`transition-colors cursor-pointer ${
                      sortBy === 'longest'
                        ? isDark
                          ? 'text-[#ECE7DE] font-medium underline underline-offset-4'
                          : 'text-[#3D3830] font-medium underline underline-offset-4'
                        : isDark
                          ? 'hover:text-[#ECE7DE]'
                          : 'hover:text-[#3D3830]'
                    }`}
                  >
                    Longest
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Root Recent 5 Chats + Profile-Grouped Folders & Companions Library */}
          <div
            className={`cc-sidebar-panel-enter ${
              embeddedInWorkspaceSidebar
                ? 'space-y-2.5 pt-1'
                : 'flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3 space-y-3'
            }`}
          >
            {/* Last 5 Recent Chats in Root */}
            {recentConversations.length > 0 && (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleFolder('recent')}
                  className={`cc-sidebar-row flex items-center gap-1.5 w-full rounded-lg px-1.5 py-1 text-left text-[10.5px] font-semibold uppercase tracking-[0.12em] cursor-pointer ${
                    isDark
                      ? 'text-[#7D776D] hover:text-[#EAE3D7]'
                      : 'text-[#8B8275] hover:text-[#3D3830]'
                  }`}
                >
                  <ChevronRight
                    className={`h-3 w-3 shrink-0 transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      isFolderOpen('recent') ? 'rotate-90' : 'rotate-0'
                    }`}
                  />
                  <span>Recent</span>
                </button>
                <SidebarCollapseRegion isExpanded={isFolderOpen('recent')} innerClassName="space-y-1 pt-0.5">
                  {recentConversations.map((conv) => renderConversationRow(conv, 'recent-'))}
                </SidebarCollapseRegion>
              </div>
            )}

            {/* Unlinked Companion threads are now unified inside General Conversations below; keep standalone section only when Companion filter is explicitly selected */}
            {pillarFilter === 'companion' && (
              <div
                className={`rounded-2xl p-2 space-y-1.5 ${
                  isDark
                    ? 'bg-white/[0.025] border border-[rgba(204,187,152,0.08)]'
                    : 'border border-[#3D3830]/10 bg-[#EAE3D7]/60'
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={() => toggleFolder('companions')}
                    className={`cc-sidebar-row flex items-center gap-1.5 text-left min-w-0 flex-1 py-1 text-[12.5px] font-semibold cursor-pointer ${
                      isDark
                        ? 'text-[#C2A67E] hover:text-[#DFC7A0]'
                        : 'text-[#7A5E36] hover:text-[#3D3830]'
                    }`}
                  >
                    <ChevronRight
                      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                        isFolderOpen('companions') ? 'rotate-90' : 'rotate-0'
                      } ${isDark ? 'text-[#8E7C63]' : 'text-[#8B7355]'}`}
                    />
                    <HeartHandshake className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#BFA682]' : 'text-[#8B7355]'}`} />
                    <span className="truncate">{COMPANION_LABEL_PLURAL}</span>
                  </button>
                  <Tooltip content={`Browse all ${COMPANION_LABEL_PLURAL.toLowerCase()}`} placement="top">
                    <button
                      type="button"
                      onClick={() => {
                        onStartNewCompanion();
                        onCloseMobileDrawer();
                      }}
                      aria-label={`Browse all ${COMPANION_LABEL_PLURAL.toLowerCase()}`}
                      className={`p-1 rounded cursor-pointer ${
                        isDark
                          ? 'text-[#7E7467] hover:text-[#DFC7A0]'
                          : 'text-[#8B8275] hover:text-[#3D3830]'
                      }`}
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                    </button>
                  </Tooltip>
                </div>

                <SidebarCollapseRegion isExpanded={isFolderOpen('companions')} innerClassName="space-y-2 pl-1 pt-0.5">
                    {groupedConversations.companions.length === 0 ? (
                      <div className="px-2.5 py-2 space-y-2">
                        <p className={`text-[11px] ${isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'}`}>
                          No {COMPANION_LABEL_SINGULAR.toLowerCase()} chats yet.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            onStartNewCompanion();
                            onCloseMobileDrawer();
                          }}
                          className={`w-full rounded-xl px-3 py-1.5 text-[11px] font-medium transition-colors motion-reduce:transition-none cursor-pointer ${
                            isDark
                              ? 'bg-[#181D23] text-[#ECE7DE] hover:bg-[#1B2027]'
                              : 'border border-[#3D3830]/15 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#FAF7F2]'
                          }`}
                        >
                          Find a {COMPANION_LABEL_SINGULAR}
                        </button>
                      </div>
                    ) : (() => {
                      const personGroups: Array<{
                        key: string;
                        name: string;
                        role?: string;
                        avatarUrl?: string | null;
                        palette?: typeof groupedConversations.companions[0]['companion_persona_json'] extends infer P
                          ? P extends { monogram_palette?: infer M }
                            ? M
                            : undefined
                          : undefined;
                        items: ConversationRecord[];
                      }> = [];
                      const groupMap = new Map<string, (typeof personGroups)[number]>();

                      for (const conv of groupedConversations.companions) {
                        const slug =
                          conv.companion_slug ||
                          conv.companion_persona_json?.slug ||
                          null;
                        const card = slug ? companionCatalogBySlug.get(slug) : undefined;
                        const name =
                          card?.name ||
                          conv.companion_persona_json?.name ||
                          conv.title ||
                          COMPANION_LABEL_SINGULAR;
                        const key = (slug || name).toLowerCase();
                        let group = groupMap.get(key);
                        if (!group) {
                          group = {
                            key,
                            name,
                            role:
                              card?.primary_expertise ||
                              conv.companion_persona_json?.role_label,
                            avatarUrl:
                              card?.avatar_url ??
                              conv.companion_persona_json?.avatar_url,
                            palette:
                              card?.monogram_palette ??
                              conv.companion_persona_json?.monogram_palette,
                            items: [],
                          };
                          groupMap.set(key, group);
                          personGroups.push(group);
                        }
                        group.items.push(conv);
                      }

                      return personGroups.map((group, gIdx) => {
                        const folderKey = `comp-person:${group.key}`;
                        const containsActive = group.items.some(
                          (c) => c.id === activeConversationId
                        );
                        const isOpen =
                          expandedFolders[folderKey] !== undefined
                            ? expandedFolders[folderKey]
                            : containsActive || gIdx < 5;

                        return (
                          <div key={group.key} className="space-y-1">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedFolders((prev) => ({
                                  ...prev,
                                  [folderKey]: !isOpen,
                                }))
                              }
                              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-left transition-colors cursor-pointer ${
                                isDark ? 'hover:bg-[#1B2027]' : 'hover:bg-[#FAF7F2]/60'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <CompanionAvatar
                                  name={group.name}
                                  avatarUrl={group.avatarUrl}
                                  palette={group.palette}
                                  size="xs"
                                  shape="circle"
                                />
                                <div className="min-w-0 flex items-center gap-1.5">
                                  <span
                                    className={`truncate text-[11px] font-bold ${
                                      isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'
                                    }`}
                                  >
                                    {group.name}
                                  </span>
                                  {group.items.length === 1 && group.role ? (
                                    <span
                                      className={`truncate text-[10px] ${
                                        isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'
                                      }`}
                                    >
                                      · {group.role}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                              <ChevronRight
                                className={`h-3 w-3 shrink-0 transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                                  isOpen ? 'rotate-90' : 'rotate-0'
                                } ${isDark ? 'text-[#8C867C]' : 'text-[#8B8275]'}`}
                              />
                            </button>
                            <SidebarCollapseRegion
                              isExpanded={isOpen}
                              innerClassName={`space-y-1 pl-2.5 ml-3 border-l pt-0.5 ${
                                isDark ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
                              }`}
                            >
                              {group.items.map((conv) =>
                                renderConversationRow(conv, 'folder-comp-', {
                                  inPersonGroup: true,
                                })
                              )}
                            </SidebarCollapseRegion>
                          </div>
                        );
                      });
                    })()}

                    {groupedConversations.companions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onStartNewCompanion();
                          onCloseMobileDrawer();
                        }}
                        className={`w-full flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer motion-reduce:transition-none ${
                          isDark
                            ? 'bg-[#1B2027] text-[#9AA2AC] hover:bg-[#1F252D] hover:text-[#ECE7DE]'
                            : 'border border-[rgba(61,56,48,0.12)] bg-[#FAF7F2]/80 text-[#5C5449] hover:bg-[#FDFBF7] hover:text-[#3D3830]'
                        }`}
                      >
                        <HeartHandshake className={`h-3 w-3 ${isDark ? 'text-[#CBB894]' : 'text-[#8B7355]'}`} />
                        <span>Browse all {COMPANION_LABEL_PLURAL.toLowerCase()}</span>
                      </button>
                    )}
                </SidebarCollapseRegion>
              </div>
            )}

            {/* Council Folders (shown in All & Council filters) */}
            {(pillarFilter === 'all' || pillarFilter === 'council') && (
              <>
                {/* Prominent Add Birth Details CTA (Council filter only) */}
                {pillarFilter === 'council' && profiles.length === 0 && (
                  <div
                    className={`rounded-2xl p-3.5 space-y-2.5 ${
                      isDark
                        ? 'bg-[#181D23]'
                        : 'border bg-[#FDFBF7] border-[rgba(61,56,48,0.12)]'
                    }`}
                  >
                    <p className={`text-xs font-medium ${isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'}`}>
                      No birth chart saved yet
                    </p>
                    <p className={`text-[11px] leading-relaxed ${isDark ? 'text-[#9AA2AC]' : 'text-[#5C5449]'}`}>
                      Add birth details when you want natal astrology readings in Council.
                    </p>
                    {onOpenAddChartModal ? (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenAddChartModal();
                          onCloseMobileDrawer();
                        }}
                        className={`w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer motion-reduce:transition-none ${
                          isDark
                            ? 'cc-new-chat-glass'
                            : 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
                        }`}
                      >
                        <UserPlus className={`h-3.5 w-3.5 ${isDark ? 'text-[#CBB894]' : ''}`} />
                        <span>Add Birth Details</span>
                      </button>
                    ) : (
                      <Link
                        to="/app/profiles"
                        onClick={onCloseMobileDrawer}
                        className={`w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors motion-reduce:transition-none ${
                          isDark
                            ? 'cc-new-chat-glass'
                            : 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
                        }`}
                      >
                        <UserPlus className={`h-3.5 w-3.5 ${isDark ? 'text-[#CBB894]' : ''}`} />
                        <span>Add Birth Details</span>
                      </Link>
                    )}
                  </div>
                )}

                {/* Profile Folders */}
                {profiles.map((profile) => {
                  const items = groupedConversations.byProfile[profile.id] || [];
                  const open = isFolderOpen(profile.id);
                  const displayLabel = getProfileDisplayLabel(profile);

                  return (
                    <div
                      key={profile.id}
                      className={`rounded-2xl p-2 space-y-1.5 ${
                        isDark
                          ? 'bg-white/[0.025] border border-[rgba(204,187,152,0.08)]'
                          : 'border bg-[#EAE3D7]/60 border-[#3D3830]/10'
                      }`}
                    >
                      <div className="flex items-center justify-between px-1">
                        <button
                          type="button"
                          onClick={() => toggleFolder(profile.id)}
                          className={`cc-sidebar-row flex items-center gap-1.5 text-left min-w-0 flex-1 py-1 text-[12.5px] font-semibold cursor-pointer ${
                            isDark
                              ? 'text-[#C2A67E] hover:text-[#DFC7A0]'
                              : 'text-[#7A5E36] hover:text-[#3D3830]'
                          }`}
                        >
                          <ChevronRight
                            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                              open ? 'rotate-90' : 'rotate-0'
                            } ${isDark ? 'text-[#8E7C63]' : 'text-[#8B7355]'}`}
                          />
                          <span className="truncate">{displayLabel}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onCreateConversation(profile.id, 'reading');
                            onCloseMobileDrawer();
                          }}
                          aria-label={`New consultation for ${displayLabel}`}
                          className={`p-1 rounded cursor-pointer ${
                            isDark
                              ? 'text-[#7E7467] hover:text-[#DFC7A0]'
                              : 'text-[#8B8275] hover:text-[#3D3830]'
                          }`}
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <SidebarCollapseRegion isExpanded={open} innerClassName="space-y-1 pl-1 pt-0.5">
                        {items.length === 0 ? (
                          <p className={`px-3 py-1.5 text-[11px] ${isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'}`}>
                            No consultations yet.
                          </p>
                        ) : (
                          items.map((conv) => renderConversationRow(conv, `folder-prof-${profile.id}-`))
                        )}
                      </SidebarCollapseRegion>
                    </div>
                  );
                })}

                {/* General Conversations Folder (unlinked Council & Companion threads) */}
                <div
                  className={`rounded-2xl p-2 space-y-1.5 ${
                    isDark
                      ? 'bg-white/[0.025] border border-[rgba(204,187,152,0.08)]'
                      : 'border bg-[#EAE3D7]/60 border-[#3D3830]/10'
                  }`}
                >
                  <div className="flex items-center justify-between px-1">
                    <button
                      type="button"
                      onClick={() => toggleFolder('general')}
                      className={`cc-sidebar-row flex items-center gap-1.5 text-left min-w-0 flex-1 py-1 text-[12.5px] font-semibold cursor-pointer ${
                        isDark
                          ? 'text-[#C2A67E] hover:text-[#DFC7A0]'
                          : 'text-[#7A5E36] hover:text-[#3D3830]'
                      }`}
                    >
                      <ChevronRight
                        className={`h-3.5 w-3.5 shrink-0 transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                          isFolderOpen('general') ? 'rotate-90' : 'rotate-0'
                        } ${isDark ? 'text-[#8E7C63]' : 'text-[#8B7355]'}`}
                      />
                      <span className="truncate">General Conversations</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCreateConversation(null, 'reading');
                        onCloseMobileDrawer();
                      }}
                      aria-label="New general conversation"
                      className={`p-1 rounded cursor-pointer ${
                        isDark
                          ? 'text-[#7E7467] hover:text-[#DFC7A0]'
                          : 'text-[#8B8275] hover:text-[#3D3830]'
                      }`}
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <SidebarCollapseRegion isExpanded={isFolderOpen('general')} innerClassName="space-y-1 pl-1 pt-0.5">
                    {groupedConversations.general.length === 0 ? (
                      <p className={`px-3 py-1.5 text-[11px] ${isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'}`}>
                        Start a general conversation, reading, or Jyotish lesson.
                      </p>
                    ) : (
                      groupedConversations.general.map((conv) =>
                        renderConversationRow(conv, 'folder-gen-')
                      )
                    )}
                  </SidebarCollapseRegion>
                </div>
              </>
            )}
          </div>
        </>
      ) : (
        /* Starred Favorites Filterable per Profile */
        <div className={embeddedInWorkspaceSidebar ? 'flex flex-col space-y-2' : 'flex-1 min-h-0 flex flex-col overflow-hidden'}>
          <div
            className={
              embeddedInWorkspaceSidebar
                ? `pb-2 border-b ${isDark ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'}`
                : `px-4 pb-3 border-b ${isDark ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'}`
            }
          >
            <CustomSelect
              value={favFilterProfile}
              onChange={(next) => {
                setFavFilterProfile(next);
                onLoadFavorites(next || undefined);
              }}
              ariaLabel="Filter starred insights by profile"
              size="sm"
              variant={isDark ? 'dark' : 'light'}
              surface="canvas"
              className="w-full"
              options={[
                { value: '', label: 'All Profiles & General' },
                { value: 'general', label: 'General Conversations' },
                ...profiles.map((p) => ({
                  value: p.id,
                  label: getProfileDisplayLabel(p),
                })),
              ]}
            />
          </div>

          <div className={embeddedInWorkspaceSidebar ? 'space-y-2 pt-1' : 'flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3 space-y-2.5'}>
            {favorites.length === 0 ? (
              <p
                className={`px-3 py-6 text-center text-xs leading-relaxed ${
                  isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'
                }`}
              >
                Star any Council response in a consultation to save it here as a permanent profile bookmark.
              </p>
            ) : (
              favorites.map((fav) => (
                <button
                  key={fav.id}
                  type="button"
                  onClick={() => {
                    onSelectConversation(fav.conversation_id);
                    onCloseMobileDrawer();
                  }}
                  className={`w-full rounded-2xl p-3 text-left transition-colors motion-reduce:transition-none ${
                    isDark
                      ? 'bg-[#181D23] hover:bg-[#1F252D]'
                      : 'border bg-[#FAF7F2] border-[#3D3830]/10 hover:border-[#3D3830]/25'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between gap-2 text-[10px] ${
                      isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'
                    }`}
                  >
                    <span
                      className={`truncate font-medium ${
                        isDark ? 'text-[#ECE7DE]' : 'text-[#3D3830]'
                      }`}
                    >
                      {fav.conversation_title}
                    </span>
                    <Star
                      className={`h-3 w-3 shrink-0 ${
                        isDark ? 'fill-[#CBB894] text-[#CBB894]' : 'fill-[#8B7355] text-[#8B7355]'
                      }`}
                    />
                  </div>
                  <p
                    className={`mt-1.5 text-xs line-clamp-3 leading-relaxed ${
                      isDark ? 'text-[#9AA2AC]' : 'text-[#5C5449]'
                    }`}
                  >
                    {fav.content}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </aside>
  );

  return (
    <>
      {embeddedInWorkspaceSidebar ? (
        sidebarBody
      ) : (
        <>
          {/* Desktop Rail (stays empty while portaled into the unified mobile drawer below lg, or hidden when hosted by WorkspaceSidebar) */}
          {!hideDesktopRail && !(portalContainerEl && showMobileDrawer) && (
            <div className="hidden lg:block w-80 shrink-0 h-full">{sidebarBody}</div>
          )}

          {/* Unified AppLayout Mobile/Tablet Drawer Portal Target */}
          {!hideDesktopRail && portalContainerEl && showMobileDrawer && createPortal(sidebarBody, portalContainerEl)}

          {/* Standalone Fallback Mobile & Tablet Slide-Over Drawer */}
          {!hideDesktopRail && !portalContainerEl && showMobileDrawer && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div
                className="fixed inset-0 bg-[#1F2229]/40 backdrop-blur-[2px]"
                onClick={onCloseMobileDrawer}
              />
              <div className="relative z-10 w-80 max-w-[85vw] h-full shadow-2xl">
                {sidebarBody}
              </div>
            </div>
          )}
        </>
      )}

      {/* Portaled Row Overflow Menu (prevents clipping inside scrollable sidebar) */}
      {openRowMenu &&
        typeof document !== 'undefined' &&
        (() => {
          const { rowId, conv, displayTitle, top, left, placeAbove } = openRowMenu;
          const isPinnedTab = activeTabConversationIds.includes(conv.id);
          const isSaved = Boolean(savedConversationIds?.has(conv.id));
          return createPortal(
            <div
              ref={rowMenuRef}
              role="menu"
              aria-label={`Actions for ${displayTitle}`}
              style={{
                position: 'fixed',
                top: `${top}px`,
                left: `${left}px`,
                transform: placeAbove ? 'translateY(-100%)' : undefined,
                width: '184px',
              }}
              className={`z-[240] rounded-xl border p-1 shadow-xl space-y-0.5 ${
                isDark
                  ? 'border-[rgba(236,231,222,0.08)] bg-[#13171B] text-[#ECE7DE] shadow-[0_18px_42px_-12px_rgba(8,10,12,0.65)]'
                  : 'border-[#3D3830]/15 bg-[#FDFBF7]'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpenRowMenu(null);
                  onToggleActiveTab(conv);
                }}
                className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors motion-reduce:transition-none cursor-pointer ${
                  isPinnedTab
                    ? isDark
                      ? 'text-[#D6BF94] bg-[rgba(194,176,139,0.14)] hover:bg-[rgba(194,176,139,0.22)]'
                      : 'text-[#B8965A] bg-[rgba(184,150,90,0.12)] hover:bg-[rgba(184,150,90,0.18)]'
                    : isDark
                      ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
                      : 'text-[#3D3830] hover:bg-[#F1ECE3]'
                }`}
              >
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {isPinnedTab ? 'Remove from chat' : 'Add to chat'}
                </span>
              </button>

              {onRenameConversation && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpenRowMenu(null);
                    startRenameConversation(rowId, conv.id, displayTitle);
                  }}
                  className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors motion-reduce:transition-none cursor-pointer ${
                    isDark
                      ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
                      : 'text-[#3D3830] hover:bg-[#F1ECE3]'
                  }`}
                >
                  <Pencil className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'}`} />
                  <span>Rename</span>
                </button>
              )}

              {onSaveConversationToNotes && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpenRowMenu(null);
                    onSaveConversationToNotes(conv);
                  }}
                  className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors motion-reduce:transition-none cursor-pointer ${
                    isSaved
                      ? isDark
                        ? 'text-[#86C9A5] hover:bg-[#1B2027]'
                        : 'text-[#2D6A4F] hover:bg-[#F1ECE3]'
                      : isDark
                        ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
                        : 'text-[#3D3830] hover:bg-[#F1ECE3]'
                  }`}
                >
                  {isSaved ? (
                    <BookmarkCheck className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <BookmarkPlus className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-[#9AA2AC]' : 'text-[#8B8275]'}`} />
                  )}
                  <span className="truncate">
                    {isSaved ? 'Saved to Notes' : 'Save chat to Notes'}
                  </span>
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpenRowMenu(null);
                  onToggleBookmark(conv);
                }}
                className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors motion-reduce:transition-none cursor-pointer ${
                  conv.is_bookmarked
                    ? isDark
                      ? 'text-[#D6BF94] hover:bg-[#1B2027]'
                      : 'text-[#8B7355] hover:bg-[#F1ECE3]'
                    : isDark
                      ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
                      : 'text-[#3D3830] hover:bg-[#F1ECE3]'
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 shrink-0 ${
                    conv.is_bookmarked
                      ? 'fill-current'
                      : isDark
                        ? 'text-[#9AA2AC]'
                        : 'text-[#8B8275]'
                  }`}
                />
                <span>{conv.is_bookmarked ? 'Remove bookmark' : 'Pin to top'}</span>
              </button>

              <div className={`my-1 border-t ${isDark ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'}`} />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpenRowMenu(null);
                  setConfirmDeleteId(rowId);
                }}
                className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                  isDark
                    ? 'text-[#E09589] hover:bg-[#7A3E36]/25 hover:text-[#F2B8AF]'
                    : 'text-[#7A3E36] hover:bg-[#EAE3D7]/60'
                }`}
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                <span>Delete chat</span>
              </button>
            </div>,
            document.body
          );
        })()}
    </>
  );
};

export default ChatSidebar;
