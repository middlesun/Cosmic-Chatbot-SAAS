import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  HeartHandshake,
  Lightbulb,
  ListOrdered,
  Loader2,
  Lock,
  Menu,
  MessageSquarePlus,
  PanelLeftOpen,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth, type AstrologyMode } from './AuthContext';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import { useAppShell } from './AppLayout';
import { useOptionalWorkspaceActivity } from './WorkspaceActivityContext';
import { useOptionalWorkspaceDirectory } from './WorkspaceDirectoryContext';
import { useSidebarTheme } from '../../lib/sidebarTheme';
import {
  READER_ATMOSPHERE_STORAGE_KEY,
  buildExperienceAmbientGradient,
  buildExperienceThemeStyle,
  buildExperienceWallpaperLayer,
  hasExperienceAtmosphere,
  resolveEffectiveBackdropMode,
  type ReaderAtmospherePreference,
} from '../../lib/experienceTheme';
import {
  normalizeStorageScope,
  readScopedJson,
  readScopedString,
  writeScopedJson,
  writeScopedString,
} from '../../lib/scopedStorage';
import ChatSidebar from './ChatSidebar';
import MessageThread, {
  type FailedTurnState,
  type InlineChartCreationState,
} from './MessageThread';
import ChatComposer from './ChatComposer';
import CompanionSetupView from './CompanionSetupView';
import CompanionAvatar from './CompanionAvatar';
import AstrologerAvatar, { resolveCouncilExpertAvatarUrl } from './AstrologerAvatar';
import AskAnotherAstrologerModal, { type AskAnotherTarget } from './AskAnotherAstrologerModal';
import CompanionProfileSheet from './CompanionProfileSheet';
import Tooltip from './Tooltip';
import UserAvatar from './UserAvatar';
import MyPromptsModal from './MyPromptsModal';
import {
  CHAT_NUMERIC_FONT_STORAGE_KEY,
  type ChatFontSize,
  type UserNumericFontChoice,
} from './ChatSettingsModal';
import ChatSettingsDrawer from './ChatSettingsDrawer';
import AccountDropdownCard from './AccountDropdownCard';
import BirthChartModal from './BirthChartModal';
import LifeContextModal from './LifeContextModal';
import AskLaterDrawer from './AskLaterDrawer';
import CouncilToCompanionModal, {
  type CouncilHandoffConfirmPayload,
  type CouncilHandoffSource,
} from './CouncilToCompanionModal';
import SharedReadingNotesModal from './SharedReadingNotesModal';
import ChatBirthChartDrawer from './ChatBirthChartDrawer';
import {
  createUniqueTabId,
  normalizeAndDedupeTabs,
  resolveExclusiveActiveTabId,
} from './chatTabUtils';
import EmbeddedChartExplorer from './intelligence/EmbeddedChartExplorer';
import type { ChartIntelligenceSliceKey } from './intelligence/intelligenceTypes';
import ConsultationInspectorView from '../admin/ConsultationInspectorView';
import type { ConsultationInspectorTrace } from '../../lib/consultationInspectorTypes';
import { getUserProfileDisplayLabel, isAffirmativeReply } from './chatUtilities';
import { resolveLanguageMeta } from '../../lib/languageCatalog';
import {
  AUTO_LANGUAGE_SLUG,
  isAutoLanguageValue,
} from '../../lib/languageDetection';
import {
  CHAT_NUMERIC_FONT_OPTIONS,
  COMPANION_LABEL_PLURAL,
  COMPANION_LABEL_SINGULAR,
  DEFAULT_COUNCIL_EXPERT_SLUG,
  isConsultantCatalogEntryAllowed,
  makeChatTranslationKey,
  normalizeCouncilSlug,
  readAccountReadingFont,
  writeAccountReadingFont,
  type ActiveChatTab,
  type AskLaterItem,
  type AuthorizedEntityCitationClient,
  type ChatAttachmentInput,
  type ChatCatalog,
  type ChatMessageRecord,
  type ChatMessageTranslationRecord,
  type ChatNumericFont,
  type ChatPillar,
  type ChatProfile,
  type ChatReadingFont,
  type ChatResponseLength,
  type ChatStyle,
  type ChatToneMode,
  type ClarificationChip,
  type CompanionArchetypeSlug,
  type CompanionChatCue,
  type CompanionPersona,
  type ConversationRecord,
  type CustomPromptRecord,
  type DrawnTarotSpread,
  type FavoriteMessageRecord,
  type LifeContextData,
  type MessageReaction,
  type MessageReferralPayload,
  type MessageSuggestions,
  type OrchestrationMetaPublicClient,
  type PendingBirthProfileDraft,
  type PublicChatbotUiConfig,
  type PublicCompanionCard,
  type PublicSuggestionsUiConfig,
  type SharedReadingNoteRecord,
  type SuggestionItem,
  type TimingProgressWidget,
} from './chatTypes';
import {
  PREVIEW_CHAT_CATALOG,
  PREVIEW_CONVERSATIONS,
  PREVIEW_CUSTOM_PROMPTS,
  PREVIEW_FAVORITES,
  PREVIEW_MESSAGES,
  PREVIEW_PROFILES,
  PREVIEW_PUBLIC_COMPANIONS,
} from './previewFixtures';

const SIDEBAR_LOCK_STORAGE_KEY = 'cc_chat_sidebar_locked';
const ACTIVE_TABS_STORAGE_KEY = 'cc_active_tabs_v1';
const ACTIVE_TAB_ID_STORAGE_KEY = 'cc_active_tab_id_v1';
const LOCAL_CONV_META_STORAGE_KEY = 'cc_conv_pillar_meta_v1';
const CHAT_DRAFTS_STORAGE_KEY = 'cc_chat_drafts_v1';
const SUGGESTIONS_EXPANDED_STORAGE_KEY = 'cc_suggestions_expanded_v1';
const DEFAULT_READING_MODE_STORAGE_KEY = 'cc_default_reading_mode_v1';
const MAX_ACTIVE_TABS = 10;
const MAX_PERSISTED_DRAFTS = 50;

let activeChatStorageScope = 'anon';

function getDraftStorageKey(tabId: string, conversationId?: string | null): string {
  return conversationId ? `conv:${conversationId}` : `tab:${tabId}`;
}

function loadPersistedDrafts(scope: string = activeChatStorageScope): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const parsed = readScopedJson<unknown>(CHAT_DRAFTS_STORAGE_KEY, scope, {});
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
  return parsed as Record<string, string>;
}

function savePersistedDraft(
  key: string,
  value: string,
  scope: string = activeChatStorageScope
): void {
  if (typeof window === 'undefined' || !key) return;
  const current = loadPersistedDrafts(scope);
  if (!value) {
    if (!(key in current)) return;
    delete current[key];
  } else {
    current[key] = value;
    const keys = Object.keys(current);
    if (keys.length > MAX_PERSISTED_DRAFTS) {
      for (const stale of keys.slice(0, keys.length - MAX_PERSISTED_DRAFTS)) {
        delete current[stale];
      }
    }
  }
  writeScopedJson(CHAT_DRAFTS_STORAGE_KEY, scope, current);
}

function removePersistedDraft(key: string, scope: string = activeChatStorageScope): void {
  savePersistedDraft(key, '', scope);
}

interface LocalConvPillarMeta {
  pillar: ChatPillar;
  companion_type?: CompanionArchetypeSlug | null;
  companion_slug?: string | null;
  companion_chat_mode?: CompanionChatCue | null;
  companion_persona_json?: CompanionPersona | null;
}

interface TabStateSnapshot {
  draftText: string;
  attachments?: ChatAttachmentInput[];
  pendingProfileId: string | null;
  pendingMemory: boolean;
  expertSlug: string;
  generalReadyMode: boolean;
  extraProfileIds: string[];
  messages: ChatMessageRecord[];
  conversation: ConversationRecord | null;
  askLaterItems: AskLaterItem[];
  hasMoreMessages: boolean;
}

const DEFAULT_CORE_TABS: ActiveChatTab[] = [
  {
    tabId: 'core-council',
    pillar: 'council',
    conversationId: null,
    label: 'Vedic Astrologer',
    expertSlug: DEFAULT_COUNCIL_EXPERT_SLUG,
    isCore: false,
  },
  {
    tabId: 'core-companion',
    pillar: 'companion',
    conversationId: null,
    label: COMPANION_LABEL_SINGULAR,
    isCore: false,
  },
  {
    tabId: 'core-clarity',
    pillar: 'clarity',
    conversationId: null,
    label: 'Clarity',
    isCore: false,
  },
];

function readLocalConvMetaMap(
  scope: string = activeChatStorageScope
): Record<string, LocalConvPillarMeta> {
  const parsed = readScopedJson<unknown>(LOCAL_CONV_META_STORAGE_KEY, scope, {});
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
    ? (parsed as Record<string, LocalConvPillarMeta>)
    : {};
}

function saveLocalConvMeta(
  convId: string,
  meta: LocalConvPillarMeta,
  scope: string = activeChatStorageScope
): void {
  const map = readLocalConvMetaMap(scope);
  map[convId] = meta;
  writeScopedJson(LOCAL_CONV_META_STORAGE_KEY, scope, map);
}

function enrichConversationWithLocalMeta(conv: ConversationRecord): ConversationRecord {
  const local = readLocalConvMetaMap()[conv.id];
  if (!local) {
    return {
      ...conv,
      pillar: conv.pillar || (conv.companion_persona_json ? 'companion' : 'council'),
    };
  }
  return {
    ...conv,
    pillar: conv.pillar && conv.pillar !== 'council' ? conv.pillar : local.pillar,
    companion_type: conv.companion_type || local.companion_type || null,
    companion_slug: conv.companion_slug || local.companion_slug || null,
    companion_chat_mode: conv.companion_chat_mode || local.companion_chat_mode || null,
    companion_persona_json: conv.companion_persona_json || local.companion_persona_json || null,
  };
}

const COUNCIL_EXPERT_FALLBACK_NAMES: Record<string, string> = {
  [DEFAULT_COUNCIL_EXPERT_SLUG]: 'Vedic Astrologer',
  parashari: 'Parashari Jyotish',
  kp_precision: 'KP Astrology',
  jaimini: 'Jaimini Jyotish',
  western_astrologer: 'Western Astrologer',
  modern_astrologer: 'Modern Astrologer',
  tarot_reader: 'Tarot',
  numerologist: 'Numerology',
  hellenistic_astrologer: 'Hellenistic Astrologer',
  learn_astrology: 'Learn Astrology',
};

function resolveCouncilDisplayName(slug: string, catalog: ChatCatalog | null): string {
  const normalized = normalizeCouncilSlug(slug);
  const match = catalog?.experts?.find((e) => e.slug === normalized)?.displayName?.trim();
  if (match) return match;
  return COUNCIL_EXPERT_FALLBACK_NAMES[normalized] || 'Vedic Astrologer';
}

function buildClientCouncilTitle(
  profile: ChatProfile | null,
  expertSlug: string,
  catalog: ChatCatalog | null
): string {
  const person = profile ? profile.short_name?.trim() || profile.name : 'General';
  return `${person} (${resolveCouncilDisplayName(expertSlug, catalog)})`.slice(0, 80);
}

function isAutoGeneratedCouncilTitleClient(
  title: unknown,
  catalog: ChatCatalog | null
): boolean {
  const clean = typeof title === 'string' ? title.trim().toLowerCase() : '';
  if (!clean || clean === 'new consultation' || clean === 'new chat') return true;
  const match = clean.match(/^.+?\s*\(([^()]+)\)$/);
  if (!match) return false;
  const inner = match[1].trim().toLowerCase();
  const validSet = new Set([
    ...Object.values(COUNCIL_EXPERT_FALLBACK_NAMES).map((v) => v.toLowerCase()),
    ...(catalog?.experts || []).map((e) => e.displayName.trim().toLowerCase()),
  ]);
  return validSet.has(inner);
}

function deriveTabLabelForConversation(
  conv: ConversationRecord,
  profiles: ChatProfile[]
): string {
  const pillar = conv.pillar || (conv.companion_persona_json ? 'companion' : 'council');
  if (pillar === 'clarity') return 'Clarity';
  if (pillar === 'companion') {
    const companionName = conv.companion_persona_json?.name;
    if (
      companionName &&
      (!conv.title ||
        conv.title === 'Companion Chat' ||
        conv.title.startsWith(`${companionName} ·`))
    ) {
      return companionName;
    }
    return (conv.title || companionName || COMPANION_LABEL_SINGULAR).trim();
  }
  const title = (conv.title || '').trim();
  const isGenericTitle =
    !title || title.toLowerCase() === 'new consultation' || title.toLowerCase() === 'new chat';
  if (!isGenericTitle) {
    return title;
  }
  const prof = conv.profile_id ? profiles.find((p) => p.id === conv.profile_id) : null;
  const profShort = prof ? prof.short_name?.trim() || prof.name : 'General';
  const councilFallback =
    conv.mode_type === 'learn_astrology' ? 'Learn Astrology' : 'Vedic Astrologer';
  return `${profShort} (${councilFallback})`;
}

function loadInitialTabs(isPreview: boolean, scope: string): ActiveChatTab[] {
  if (isPreview) {
    const defaultCouncil = PREVIEW_CONVERSATIONS[0];
    return [
      {
        tabId: 'core-council',
        pillar: 'council',
        conversationId: defaultCouncil?.id || null,
        label: defaultCouncil?.title || 'Vedic Astrologer',
        isCore: false,
      },
      {
        tabId: 'core-companion',
        pillar: 'companion',
        conversationId: null,
        label: COMPANION_LABEL_SINGULAR,
        isCore: false,
      },
      {
        tabId: 'core-clarity',
        pillar: 'clarity',
        conversationId: null,
        label: 'Clarity',
        isCore: false,
      },
    ];
  }

  try {
    const parsed = readScopedJson<unknown>(ACTIVE_TABS_STORAGE_KEY, scope, null);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_CORE_TABS;
    const sanitized: ActiveChatTab[] = parsed
      .filter((t): t is ActiveChatTab => Boolean(t && t.tabId && t.pillar))
      .map((t) => ({
        ...t,
        isCore: false,
        label:
          t.pillar === 'companion' &&
          !t.conversationId &&
          !t.customLabel &&
          (t.label === 'Companion' || t.label === 'Consultant')
            ? COMPANION_LABEL_SINGULAR
            : t.label,
      }))
      .slice(0, MAX_ACTIVE_TABS);

    const normalized = normalizeAndDedupeTabs(sanitized, MAX_ACTIVE_TABS);
    return normalized.length > 0 ? normalized : DEFAULT_CORE_TABS;
  } catch {
    return DEFAULT_CORE_TABS;
  }
}

function loadInitialActiveTabId(
  initialTabs: ActiveChatTab[],
  isPreview: boolean,
  scope: string
): string {
  const fallback = initialTabs[0]?.tabId || 'core-council';
  if (isPreview) return fallback;
  const saved = readScopedString(ACTIVE_TAB_ID_STORAGE_KEY, scope)?.trim();
  return resolveExclusiveActiveTabId(initialTabs, saved) || fallback;
}

const getHeaderProfileLabel = (p: ChatProfile | null, _modeType?: string): string => {
  if (p) {
    return p.short_name?.trim() || p.name;
  }
  return 'General';
};

const formatLastChatted = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
};

interface ChatWorkspaceProps {
  embeddedPreview?: boolean;
  /** False when kept mounted in the background while browsing Apps or other workspace routes. */
  isWorkspaceVisible?: boolean;
  /** Conversation id parsed by AppLayout when ChatWorkspace is keep-alive mounted outside the chat Route. */
  routeConversationId?: string;
}

const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  embeddedPreview = false,
  isWorkspaceVisible = true,
  routeConversationId: routeConversationIdProp,
}) => {
  const { conversationId: paramsConversationId } = useParams<{ conversationId?: string }>();
  const routeConversationId = isWorkspaceVisible
    ? routeConversationIdProp ?? paramsConversationId
    : undefined;
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    appUser,
    session,
    isPreviewMode,
    getAccessToken,
    refreshUser,
    astrologyMode,
    setAstrologyMode,
  } = useAuth();
  const workspaceStorageScope = normalizeStorageScope(
    appUser?.id || session?.user?.id,
    isPreviewMode
  );
  activeChatStorageScope = workspaceStorageScope;
  const isWorkspaceVisibleRef = useRef<boolean>(isWorkspaceVisible);
  isWorkspaceVisibleRef.current = isWorkspaceVisible;
  const workspaceActivity = useOptionalWorkspaceActivity();
  const workspaceDir = useOptionalWorkspaceDirectory();
  const {
    openMobileNav,
    closeMobileNav,
    isMobileNavOpen,
    mobileChatsHostEl,
  } = useAppShell();
  const activeProfileCtx = useOptionalActiveProfile();
  const sharedActiveProfileId = activeProfileCtx?.activeProfileId || '';

  const [catalog, setCatalog] = useState<ChatCatalog | null>(() => workspaceDir?.chatCatalog || null);
  const [chatbotConfig, setChatbotConfig] = useState<PublicChatbotUiConfig | null>(null);
  const [suggestionsConfig, setSuggestionsConfig] = useState<PublicSuggestionsUiConfig | null>(null);
  const [profiles, setProfiles] = useState<ChatProfile[]>([]);
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [activeConversation, setActiveConversation] = useState<ConversationRecord | null>(null);
  const [pendingProfileId, setPendingProfileId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [customPrompts, setCustomPrompts] = useState<CustomPromptRecord[]>([]);
  const [favorites, setFavorites] = useState<FavoriteMessageRecord[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'longest'>('newest');
  const [isSidebarLocked, setIsSidebarLocked] = useState<boolean>(() => {
    if (embeddedPreview) return false;
    return localStorage.getItem(SIDEBAR_LOCK_STORAGE_KEY) !== 'false';
  });
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(embeddedPreview);
  const [showMobileDrawer, setShowMobileDrawer] = useState(false);

  // Active consultation parameters
  const [expertSlug, setExpertSlug] = useState(
    normalizeCouncilSlug(appUser?.default_expert)
  );
  const [languageSlug, setLanguageSlug] = useState<string>(() => {
    const saved = appUser?.default_language;
    if (saved && !isAutoLanguageValue(saved) && saved.trim().toLowerCase() !== 'english') {
      return saved;
    }
    return AUTO_LANGUAGE_SLUG;
  });
  const [toneMode, setToneMode] = useState<ChatToneMode>('technical');
  const [responseLength, setResponseLength] = useState<ChatResponseLength>('detailed');
  const [defaultReadingMode, setDefaultReadingMode] = useState<'simple' | 'detailed'>(() => {
    if (typeof window !== 'undefined' && !isPreviewMode && !embeddedPreview) {
      try {
        const stored = localStorage.getItem(DEFAULT_READING_MODE_STORAGE_KEY);
        if (stored === 'simple' || stored === 'detailed') return stored;
      } catch {
        // Ignore storage access errors
      }
    }
    return appUser?.default_reading_mode === 'simple' ? 'simple' : 'detailed';
  });
  const responseMode: 'simple' | 'detailed' = defaultReadingMode;
  const handleChangeResponseMode = useCallback(
    (nextMode: 'simple' | 'detailed') => {
      // Phase 09: switching Simple | Detailed updates display preference only —
      // zero LLM calls, zero credit charges, and never degrades investigation depth.
      setDefaultReadingMode(nextMode);
      if (isPreviewMode || embeddedPreview) return;
      try {
        localStorage.setItem(DEFAULT_READING_MODE_STORAGE_KEY, nextMode);
      } catch {
        // Ignore storage quota errors
      }
      void (async () => {
        try {
          const token = await getAccessToken();
          if (!token) return;
          await fetch('/api/app/me/preferences', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ default_reading_mode: nextMode }),
          });
        } catch {
          // Local preference remains intact
        }
      })();
    },
    [embeddedPreview, getAccessToken, isPreviewMode]
  );
  const [pendingMemory, setPendingMemory] = useState<boolean>(true);
  const [chatFontSize, setChatFontSize] = useState<ChatFontSize>(appUser?.chat_font_size || 'base');
  const [userNumericFont, setUserNumericFont] = useState<UserNumericFontChoice>(() => {
    const valid = new Set<string>(CHAT_NUMERIC_FONT_OPTIONS.map((o) => o.value));
    if (appUser?.chat_numeric_font && valid.has(appUser.chat_numeric_font)) {
      return appUser.chat_numeric_font;
    }
    const stored =
      typeof window !== 'undefined' ? localStorage.getItem(CHAT_NUMERIC_FONT_STORAGE_KEY) : null;
    return stored && valid.has(stored) ? (stored as ChatNumericFont) : 'default';
  });
  const [suggestionsAutoExpand, setSuggestionsAutoExpand] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && !isPreviewMode && !embeddedPreview) {
      try {
        const stored = localStorage.getItem(SUGGESTIONS_EXPANDED_STORAGE_KEY);
        if (stored === 'true') return true;
        if (stored === 'false') return false;
      } catch {
        // Ignore storage access errors
      }
    }
    return appUser?.suggestions_auto_expand ?? true;
  });

  useEffect(() => {
    if (appUser?.chat_numeric_font) {
      setUserNumericFont(appUser.chat_numeric_font);
    }
  }, [appUser?.chat_numeric_font]);

  useEffect(() => {
    if (appUser?.chat_font_size) {
      setChatFontSize(appUser.chat_font_size);
    }
  }, [appUser?.chat_font_size]);

  const [readingFont, setReadingFont] = useState<ChatReadingFont>(() =>
    isPreviewMode || embeddedPreview ? 'default' : readAccountReadingFont(appUser?.id)
  );
  useEffect(() => {
    if (isPreviewMode || embeddedPreview) {
      setReadingFont('default');
      return;
    }
    setReadingFont(readAccountReadingFont(appUser?.id));
  }, [appUser?.id, embeddedPreview, isPreviewMode]);

  const handleChangeReadingFont = useCallback(
    (nextFont: ChatReadingFont) => {
      setReadingFont(nextFont);
      if (isPreviewMode || embeddedPreview) return;
      writeAccountReadingFont(appUser?.id, nextFont);
    },
    [appUser?.id, embeddedPreview, isPreviewMode]
  );

  const handleChangeChatFontSize = useCallback(
    (nextSize: ChatFontSize) => {
      setChatFontSize(nextSize);
      if (isPreviewMode || embeddedPreview) return;
      void (async () => {
        try {
          const token = await getAccessToken();
          if (!token) return;
          await fetch('/api/app/me/preferences', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ chat_font_size: nextSize }),
          });
        } catch {
          // Keep live preference applied
        }
      })();
    },
    [embeddedPreview, getAccessToken, isPreviewMode]
  );

  const handleChangeChatNumericFont = useCallback(
    (nextNumeric: ChatNumericFont) => {
      setUserNumericFont(nextNumeric);
      if (isPreviewMode || embeddedPreview) return;
      try {
        localStorage.setItem(CHAT_NUMERIC_FONT_STORAGE_KEY, nextNumeric);
      } catch {
        // Ignore storage quota errors
      }
      void (async () => {
        try {
          const token = await getAccessToken();
          if (!token) return;
          await fetch('/api/app/me/preferences', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ chat_numeric_font: nextNumeric }),
          });
        } catch {
          // Keep live preference applied
        }
      })();
    },
    [embeddedPreview, getAccessToken, isPreviewMode]
  );

  // Persisted Save Chat snapshot revisions keyed by conversationId
  const [savedTranscriptRevisions, setSavedTranscriptRevisions] = useState<
    Record<string, { messageCount: number; lastMessageId: string | null; noteId: string; savedAt: string }>
  >({});

  const loadSavedTranscriptRevisions = useCallback(async () => {
    if (isPreviewMode || embeddedPreview) return;
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/notes?noteType=conversation', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      const notes = Array.isArray(data.notes) ? data.notes : [];
      const nextMap: Record<
        string,
        { messageCount: number; lastMessageId: string | null; noteId: string; savedAt: string }
      > = {};
      for (const note of notes) {
        const refId = typeof note?.source_ref_id === 'string' ? note.source_ref_id : '';
        if (!refId.startsWith('conv:')) continue;
        const convId = refId.slice(5);
        if (!convId || nextMap[convId]) continue; // list is DESC by created_at; keep latest
        const snap = note?.transcript_json;
        const msgs = Array.isArray(snap?.messages) ? snap.messages : [];
        const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
        nextMap[convId] = {
          messageCount: typeof snap?.messageCount === 'number' ? snap.messageCount : msgs.length,
          lastMessageId: typeof lastMsg?.id === 'string' ? lastMsg.id : null,
          noteId: String(note.id || ''),
          savedAt: String(snap?.savedAt || note.created_at || ''),
        };
      }
      setSavedTranscriptRevisions(nextMap);
    } catch {
      // Non-blocking UI hint
    }
  }, [embeddedPreview, getAccessToken, isPreviewMode]);

  useEffect(() => {
    void loadSavedTranscriptRevisions();
  }, [loadSavedTranscriptRevisions]);

  const savedConversationIds = useMemo(
    () => new Set(Object.keys(savedTranscriptRevisions)),
    [savedTranscriptRevisions]
  );

  const [draftText, setDraftText] = useState<string>(() => {
    if (isPreviewMode || embeddedPreview || typeof window === 'undefined') return '';
    const initialTabs = loadInitialTabs(false, workspaceStorageScope);
    const savedTabId = loadInitialActiveTabId(initialTabs, false, workspaceStorageScope);
    const matchedTab = initialTabs.find((t) => t.tabId === savedTabId);
    const key = getDraftStorageKey(savedTabId, matchedTab?.conversationId);
    return loadPersistedDrafts(workspaceStorageScope)[key] || '';
  });
  const [pendingTechnicalDirective, setPendingTechnicalDirective] = useState<{
    label: string;
    directive: string;
  } | null>(null);
  const [askLaterItems, setAskLaterItems] = useState<AskLaterItem[]>([]);
  const [showAskLaterDrawer, setShowAskLaterDrawer] = useState(false);
  const [extraProfileIds, setExtraProfileIds] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<ChatAttachmentInput[]>([]);
  const [replyTarget, setReplyTarget] = useState<ChatMessageRecord | null>(null);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [loadingEarlierMessages, setLoadingEarlierMessages] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingTabId, setStreamingTabId] = useState<string | null>(null);
  const [streamingText, setStreamingText] = useState('');
  const [streamingStatus, setStreamingStatus] = useState<string | null>(null);
  const [streamingTimingWidgets, setStreamingTimingWidgets] = useState<TimingProgressWidget[]>([]);
  const [streamingTarotSpread, setStreamingTarotSpread] = useState<DrawnTarotSpread | null>(null);
  const [freshTarotMsgIds, setFreshTarotMsgIds] = useState<Set<string>>(() => new Set());
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [failedTurn, setFailedTurn] = useState<FailedTurnState | null>(null);

  // Phase B: Unified zero-credit message translation state (Council, Consultants, Clarity follow-ups)
  const [messageTranslations, setMessageTranslations] = useState<
    Record<string, ChatMessageTranslationRecord>
  >({});
  const messageTranslationsRef = useRef<Record<string, ChatMessageTranslationRecord>>({});
  const [translatingMsgKeys, setTranslatingMsgKeys] = useState<Set<string>>(() => new Set());
  const translatingMsgKeysRef = useRef<Set<string>>(new Set());
  const [translationErrors, setTranslationErrors] = useState<Record<string, string>>({});
  const [activeLangOverrideByMsg, setActiveLangOverrideByMsg] = useState<
    Record<string, string | null>
  >({});

  const handleShowOriginalMessage = useCallback((messageId: string) => {
    setActiveLangOverrideByMsg((prev) => ({ ...prev, [messageId]: null }));
  }, []);

  const handleTranslateMessage = useCallback(
    async (
      msg: ChatMessageRecord,
      readingMode: 'simple' | 'detailed',
      targetLangSlug: string
    ) => {
      if (isPreviewMode || embeddedPreview) {
        setErrorBanner('This is a preview — log in to translate replies.');
        return;
      }
      if (!targetLangSlug || isAutoLanguageValue(targetLangSlug)) return;
      const targetMeta = resolveLanguageMeta(targetLangSlug);
      if (!targetMeta) return;

      const effectiveMode: 'simple' | 'detailed' =
        readingMode === 'simple' && msg.simple_content?.trim() ? 'simple' : 'detailed';
      const key = makeChatTranslationKey(msg.id, effectiveMode, targetMeta.code);

      // Clear any previous error for this key
      setTranslationErrors((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });

      // Instant switch if already cached in client state (zero API calls, zero credits)
      const existing = messageTranslationsRef.current[key];
      if (existing) {
        setActiveLangOverrideByMsg((prev) => ({
          ...prev,
          [msg.id]: existing.sameAsOriginal ? null : existing.languageSlug,
        }));
        return;
      }

      // Deduplicate in-flight requests for the same (msg, mode, language)
      if (translatingMsgKeysRef.current.has(key)) return;
      translatingMsgKeysRef.current.add(key);
      setTranslatingMsgKeys(new Set(translatingMsgKeysRef.current));

      try {
        const token = await getAccessToken();
        const res = await fetch(
          `/api/chat/messages/${encodeURIComponent(msg.id)}/translate`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
              targetLanguage: targetMeta.slug,
              readingMode: effectiveMode,
            }),
          }
        );

        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.translation) {
          throw new Error(
            (data && typeof data.error === 'string' && data.error) ||
              'Could not translate this message right now.'
          );
        }

        const record = data.translation as ChatMessageTranslationRecord;
        const storedMode = record.effectiveReadingMode || record.readingMode || effectiveMode;
        const storedKey = makeChatTranslationKey(msg.id, storedMode, record.languageCode);

        const nextMap = {
          ...messageTranslationsRef.current,
          [key]: record,
          [storedKey]: record,
        };
        messageTranslationsRef.current = nextMap;
        setMessageTranslations(nextMap);

        setActiveLangOverrideByMsg((prev) => ({
          ...prev,
          [msg.id]: record.sameAsOriginal ? null : record.languageSlug,
        }));
      } catch (err) {
        const errMsg =
          err instanceof Error && err.message
            ? err.message
            : 'Could not translate this message right now.';
        setTranslationErrors((prev) => ({ ...prev, [key]: errMsg }));
      } finally {
        translatingMsgKeysRef.current.delete(key);
        setTranslatingMsgKeys(new Set(translatingMsgKeysRef.current));
      }
    },
    [embeddedPreview, getAccessToken, isPreviewMode]
  );

  // Manual language switch: auto-translate ONLY the LATEST assistant reply in its displayed mode.
  // Older replies stay untouched (users can translate any older reply on demand).
  const handleQuickLanguageChange = useCallback(
    (nextLangSlug: string) => {
      setLanguageSlug(nextLangSlug);
      if (isAutoLanguageValue(nextLangSlug)) {
        return;
      }
      const targetMeta = resolveLanguageMeta(nextLangSlug);
      if (!targetMeta) return;

      let latestAssistant: ChatMessageRecord | null = null;
      for (let i = messages.length - 1; i >= 0; i -= 1) {
        if (messages[i]?.role === 'assistant') {
          latestAssistant = messages[i];
          break;
        }
      }
      if (!latestAssistant) return;

      const originalMeta = resolveLanguageMeta(latestAssistant.language_used || 'English');
      if (originalMeta && originalMeta.code.toLowerCase() === targetMeta.code.toLowerCase()) {
        setActiveLangOverrideByMsg((prev) => ({ ...prev, [latestAssistant!.id]: null }));
        return;
      }

      if (isPreviewMode || embeddedPreview) {
        return;
      }

      const displayMode: 'simple' | 'detailed' =
        defaultReadingMode === 'simple' && latestAssistant.simple_content?.trim()
          ? 'simple'
          : 'detailed';
      void handleTranslateMessage(latestAssistant, displayMode, targetMeta.slug);
    },
    [defaultReadingMode, embeddedPreview, handleTranslateMessage, isPreviewMode, messages]
  );

  // Phase 2: Multi-Thread Tabs (Closable; structurally deduped by tabId & conversationId)
  const [initialTabsOnce] = useState<ActiveChatTab[]>(() =>
    loadInitialTabs(isPreviewMode, workspaceStorageScope)
  );
  const [tabs, setRawTabs] = useState<ActiveChatTab[]>(initialTabsOnce);
  const setTabs = useCallback(
    (updater: React.SetStateAction<ActiveChatTab[]>) => {
      setRawTabs((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        return normalizeAndDedupeTabs(next, MAX_ACTIVE_TABS);
      });
    },
    []
  );
  const [activeTabId, setActiveTabId] = useState<string>(() =>
    loadInitialActiveTabId(initialTabsOnce, isPreviewMode, workspaceStorageScope)
  );
  const [companionSetupArchetype, setCompanionSetupArchetype] =
    useState<CompanionArchetypeSlug | null>(null);
  const [companionSetupKey, setCompanionSetupKey] = useState<number>(0);
  const [companionCatalog, setCompanionCatalog] = useState<PublicCompanionCard[]>(() =>
    isPreviewMode
      ? PREVIEW_PUBLIC_COMPANIONS
      : workspaceDir?.companions?.length
        ? workspaceDir.companions
        : []
  );
  const [profileSheetCompanion, setProfileSheetCompanion] =
    useState<PublicCompanionCard | null>(null);

  const [showMyPrompts, setShowMyPrompts] = useState(false);
  const [showChatSettings, setShowChatSettings] = useState(false);
  const [showAccountCard, setShowAccountCard] = useState(false);
  const [isComposerMinimized, setIsComposerMinimized] = useState(false);
  const [readerAtmosphere, setReaderAtmosphere] = useState<ReaderAtmospherePreference>(() => {
    const saved = readScopedString(READER_ATMOSPHERE_STORAGE_KEY, workspaceStorageScope);
    return saved === 'calm' ? 'calm' : 'on';
  });
  useEffect(() => {
    const saved = readScopedString(READER_ATMOSPHERE_STORAGE_KEY, workspaceStorageScope);
    setReaderAtmosphere(saved === 'calm' ? 'calm' : 'on');
  }, [workspaceStorageScope]);
  const handleToggleReaderAtmosphere = useCallback(() => {
    setReaderAtmosphere((prev) => {
      const next: ReaderAtmospherePreference = prev === 'calm' ? 'on' : 'calm';
      writeScopedString(READER_ATMOSPHERE_STORAGE_KEY, workspaceStorageScope, next);
      return next;
    });
  }, [workspaceStorageScope]);
  const accountBtnRef = useRef<HTMLButtonElement | null>(null);
  const [showMemoryInspector, setShowMemoryInspector] = useState(false);
  const [showHeaderThreadMenu, setShowHeaderThreadMenu] = useState(false);
  const [showCompanionChartMenu, setShowCompanionChartMenu] = useState(false);

  // Phase 2 & Phase 3 states
  const [generalReadyMode, setGeneralReadyMode] = useState(false);
  const [showAddChartModal, setShowAddChartModal] = useState(false);
  const [addChartInitialValues, setAddChartInitialValues] = useState<
    Partial<PendingBirthProfileDraft> | undefined
  >(undefined);
  const [editingPendingChatDraft, setEditingPendingChatDraft] = useState(false);
  const [composerFocusTrigger, setComposerFocusTrigger] = useState(0);
  const [pendingProfileConfirm, setPendingProfileConfirm] = useState<{
    messageId: string;
    draft: PendingBirthProfileDraft;
  } | null>(null);
  const [inlineChartCreation, setInlineChartCreation] =
    useState<InlineChartCreationState | null>(null);

  // In-chat keyword search
  const [showInChatSearch, setShowInChatSearch] = useState(false);
  const [inChatQuery, setInChatQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  const [savedNoteMsgIds, setSavedNoteMsgIds] = useState<Set<string>>(() => new Set());
  const [savingNoteMsgId, setSavingNoteMsgId] = useState<string | null>(null);
  const [showQuestionIndex, setShowQuestionIndex] = useState(false);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const questionIndexRef = useRef<HTMLDivElement | null>(null);
  const [askAnotherInitialQuestion, setAskAnotherInitialQuestion] = useState<string | null>(null);
  const [askAnotherSubmitting, setAskAnotherSubmitting] = useState(false);
  const [savingTranscriptConvId, setSavingTranscriptConvId] = useState<string | null>(null);
  const [savedTranscriptToast, setSavedTranscriptToast] = useState<string | null>(null);
  const savedTranscriptToastTimerRef = useRef<number | null>(null);
  const [handoffSource, setHandoffSource] = useState<CouncilHandoffSource | null>(null);
  const [handoffSubmittingSlug, setHandoffSubmittingSlug] = useState<string | null>(null);
  const [sharedReadingNotes, setSharedReadingNotes] = useState<SharedReadingNoteRecord[]>([]);
  const [showSharedReadingNotesModal, setShowSharedReadingNotesModal] = useState(false);
  const [deletingReadingNoteId, setDeletingReadingNoteId] = useState<string | null>(null);
  const [explorerOpen, setExplorerOpen] = useState(false);
  const [birthChartOpen, setBirthChartOpen] = useState(false);
  const [birthChartTarget, setBirthChartTarget] = useState<{
    profileId: string;
    profileLabel?: string | null;
  } | null>(null);
  const [explorerFocus, setExplorerFocus] = useState<{
    profileId: string;
    profileLabel?: string | null;
    expectedChartVersion?: string | null;
    entityRef?: string | null;
    sliceKey?: ChartIntelligenceSliceKey | null;
    pillarId?: string | null;
    viewId?: string | null;
  } | null>(null);
  const [seededEntityContext, setSeededEntityContext] = useState<{
    entityRef: string;
    formationId?: string | null;
    chartVersion?: string | null;
    profileId?: string | null;
  } | null>(null);

  // Phase 02B Admin-Only Consultation Intelligence Inspector Drawer state (lazy on-click lookup, 0 LLM calls)
  const canUseAdminInspector = Boolean(appUser?.is_admin && !isPreviewMode && !embeddedPreview);
  // UI restriction only — server-side authorization on /api/chat/prompts must be audited separately (deferred security finding).
  const canManagePrompts = Boolean(appUser?.is_admin && !isPreviewMode);
  const [inspectingMessage, setInspectingMessage] = useState<ChatMessageRecord | null>(null);
  const [inspectingFailedTurn, setInspectingFailedTurn] = useState<FailedTurnState | null>(null);
  const [inspectorLoading, setInspectorLoading] = useState(false);
  const [inspectorError, setInspectorError] = useState<string | null>(null);
  const [inspectorTrace, setInspectorTrace] = useState<ConsultationInspectorTrace | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const bookmarkInFlightRef = useRef<Set<string>>(new Set());
  const starInFlightRef = useRef<Set<string>>(new Set());
  const excludeInFlightRef = useRef<Set<string>>(new Set());
  const memoryInFlightRef = useRef<boolean>(false);
  const saveNoteInFlightRef = useRef<Set<string>>(new Set());
  const inChatSearchInputRef = useRef<HTMLInputElement | null>(null);
  const headerThreadMenuRef = useRef<HTMLDivElement | null>(null);
  const companionChartMenuRef = useRef<HTMLDivElement | null>(null);
  const seededQueryRef = useRef<string>('');
  const pendingSeedCompanionRef = useRef<string | null>(null);
  const pendingSeedNewRef = useRef<boolean>(false);
  const seededExpertRef = useRef<boolean>(false);
  const seededCouncilFreshRef = useRef<boolean>(false);
  const didLoadInitialTabConvRef = useRef<boolean>(false);
  const tabCacheRef = useRef<Record<string, TabStateSnapshot>>({});
  const previewConvStoreRef = useRef<Record<string, ConversationRecord>>({});
  const previewMsgStoreRef = useRef<Record<string, ChatMessageRecord[]>>({});
  const didHydrateDbTabsRef = useRef(false);
  const pendingSavedTabIdRef = useRef<string | null>(
    !isPreviewMode && !embeddedPreview && typeof window !== 'undefined'
      ? (() => {
          const saved =
            readScopedString(ACTIVE_TAB_ID_STORAGE_KEY, workspaceStorageScope)?.trim() || null;
          if (saved && initialTabsOnce.some((t) => t.tabId === saved)) return null;
          return saved;
        })()
      : null
  );
  const prevSharedProfileIdRef = useRef<string>(sharedActiveProfileId);
  const hasExplicitSeedProfileRef = useRef<boolean>(Boolean(searchParams.get('profileId')));

  const activeTab = useMemo(
    () => tabs.find((t) => t.tabId === activeTabId) || tabs[0] || DEFAULT_CORE_TABS[0],
    [tabs, activeTabId]
  );
  const activePillar: ChatPillar = activeTab.pillar;
  const activeCompanionPersona: CompanionPersona | null =
    activePillar === 'companion'
      ? activeConversation?.companion_persona_json || null
      : null;

  const activeCompanionCard = useMemo(() => {
    if (activePillar !== 'companion') return null;
    const slug = activeConversation?.companion_slug || activeCompanionPersona?.slug;
    if (!slug) return null;
    return companionCatalog.find((c) => c.slug === slug) || null;
  }, [
    activePillar,
    activeConversation?.companion_slug,
    activeCompanionPersona?.slug,
    companionCatalog,
  ]);

  const buildSheetCardFromPersona = useCallback(
    (persona: CompanionPersona, existingCard?: PublicCompanionCard | null): PublicCompanionCard => {
      if (existingCard) return existingCard;
      return {
        id: persona.id || `custom_${persona.slug || 'companion'}`,
        slug: persona.slug || persona.id,
        name: persona.name,
        age: persona.age,
        display_age_publicly: persona.display_age_publicly,
        sex: persona.gender === 'M' ? 'M' : persona.gender === 'NB' ? 'NB' : 'F',
        tagline: persona.tagline,
        short_bio: persona.bio,
        full_bio:
          [persona.background, persona.conversation_style].filter(Boolean).join('\n\n') ||
          persona.bio,
        primary_expertise: persona.role_label || 'Companion',
        secondary_expertise: [],
        category_tag: 'support',
        cultural_fluency: 'Personalized companion',
        avatar_url: persona.avatar_url ?? null,
        monogram_palette: persona.monogram_palette || {
          bg: '#EAE3D7',
          ring: '#8B7355',
          ink: '#3D3830',
        },
        ...(persona.appearance ? { appearance: persona.appearance } : {}),
        skill_level: persona.skill_level || 'none_emotional',
        chat_style: persona.chat_style || 'chat_bubbles',
        tts_voice_profile: persona.tts_voice_profile || { rate: 0.98, pitch: 1.0 },
        supports_listening_cue: persona.supports_listening_cue ?? true,
        suggestions_enabled: true,
        sort_order: 999,
        ...(activeConversation?.is_admin_preview || activeConversation?.companion_is_active === false
          ? { is_active: false, is_admin_preview: true }
          : {}),
        last_conversation_id: activeConversation?.id || null,
      };
    },
    [activeConversation?.id, activeConversation?.is_admin_preview, activeConversation?.companion_is_active]
  );

  // Persist active tabs locally (account-scoped for non-preview reloads and pre-migration 006 fallback)
  useEffect(() => {
    if (isPreviewMode || embeddedPreview) return;
    writeScopedJson(ACTIVE_TABS_STORAGE_KEY, workspaceStorageScope, tabs);
  }, [tabs, isPreviewMode, embeddedPreview, workspaceStorageScope]);

  // Persist activeTabId locally (waiting for DB-pinned tab hydration before overwriting an unresolved saved tabId)
  useEffect(() => {
    if (isPreviewMode || embeddedPreview) return;
    if (pendingSavedTabIdRef.current && !didHydrateDbTabsRef.current) {
      return;
    }
    const exclusiveId = resolveExclusiveActiveTabId(tabs, activeTabId);
    if (exclusiveId && exclusiveId !== activeTabId) {
      setActiveTabId(exclusiveId);
      return;
    }
    writeScopedString(ACTIVE_TAB_ID_STORAGE_KEY, workspaceStorageScope, activeTabId);
  }, [activeTabId, tabs, isPreviewMode, embeddedPreview, workspaceStorageScope]);

  // Report live Chat streaming activity to persistent WorkspaceActivityContext (so Apps see live status)
  const updateChatActivity = workspaceActivity?.updateChatActivity;
  const markChatViewed = workspaceActivity?.markChatViewed;
  useEffect(() => {
    if (embeddedPreview || !updateChatActivity) return;
    const activeLabel =
      activeConversation?.companion_persona_json?.name ||
      activeConversation?.title ||
      activeTab?.label ||
      'Chat';
    updateChatActivity({
      isStreaming,
      conversationId: activeConversation?.id || activeTab?.conversationId || null,
      label: activeLabel,
      isChatVisible: isWorkspaceVisible,
    });
  }, [
    activeConversation?.companion_persona_json?.name,
    activeConversation?.id,
    activeConversation?.title,
    activeTab?.conversationId,
    activeTab?.label,
    embeddedPreview,
    isStreaming,
    isWorkspaceVisible,
    updateChatActivity,
  ]);

  useEffect(() => {
    if (embeddedPreview || !markChatViewed || !isWorkspaceVisible) return;
    markChatViewed();
  }, [embeddedPreview, isWorkspaceVisible, markChatViewed]);

  // Persist composer draft per conversation/tab across switches and page refreshes (account-scoped)
  const draftPersistKey = getDraftStorageKey(
    activeTabId,
    activeConversation?.id || activeTab.conversationId
  );
  const prevDraftPersistKeyRef = useRef<string>(draftPersistKey);
  useEffect(() => {
    if (isPreviewMode || embeddedPreview) return;
    if (prevDraftPersistKeyRef.current !== draftPersistKey) {
      prevDraftPersistKeyRef.current = draftPersistKey;
      const stored = loadPersistedDrafts(workspaceStorageScope)[draftPersistKey];
      if (!draftText && stored) {
        setDraftText(stored);
      }
      return;
    }
    savePersistedDraft(draftPersistKey, draftText, workspaceStorageScope);
  }, [draftPersistKey, draftText, isPreviewMode, embeddedPreview, workspaceStorageScope]);

  // Sync defaults once appUser loads
  useEffect(() => {
    if (appUser) {
      setExpertSlug((prev) => prev || normalizeCouncilSlug(appUser.default_expert));
      setLanguageSlug((prev) => {
        if (prev) return prev;
        const saved = appUser.default_language;
        if (saved && !isAutoLanguageValue(saved) && saved.trim().toLowerCase() !== 'english') {
          return saved;
        }
        return AUTO_LANGUAGE_SLUG;
      });
      if (
        appUser.chat_font_size === 'sm' ||
        appUser.chat_font_size === 'base' ||
        appUser.chat_font_size === 'lg'
      ) {
        setChatFontSize(appUser.chat_font_size);
      }
      if (typeof appUser.suggestions_auto_expand === 'boolean') {
        const hasLocalPref =
          !isPreviewMode &&
          !embeddedPreview &&
          typeof window !== 'undefined' &&
          (() => {
            try {
              const v = localStorage.getItem(SUGGESTIONS_EXPANDED_STORAGE_KEY);
              return v === 'true' || v === 'false';
            } catch {
              return false;
            }
          })();
        if (!hasLocalPref) {
          setSuggestionsAutoExpand(appUser.suggestions_auto_expand);
        }
      }
      if (appUser.default_reading_mode === 'simple' || appUser.default_reading_mode === 'detailed') {
        const hasLocalReadingPref =
          !isPreviewMode &&
          !embeddedPreview &&
          typeof window !== 'undefined' &&
          (() => {
            try {
              const v = localStorage.getItem(DEFAULT_READING_MODE_STORAGE_KEY);
              return v === 'simple' || v === 'detailed';
            } catch {
              return false;
            }
          })();
        if (!hasLocalReadingPref) {
          setDefaultReadingMode(appUser.default_reading_mode);
        }
      }
    }
  }, [appUser, isPreviewMode, embeddedPreview]);

  // Close header thread switcher on outside click or Escape (only when workspace is visible)
  useEffect(() => {
    if (!showHeaderThreadMenu || !isWorkspaceVisible) return;
    const handlePointer = (e: MouseEvent) => {
      if (
        headerThreadMenuRef.current &&
        !headerThreadMenuRef.current.contains(e.target as Node)
      ) {
        setShowHeaderThreadMenu(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowHeaderThreadMenu(false);
    };
    document.addEventListener('mousedown', handlePointer);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [showHeaderThreadMenu, isWorkspaceVisible]);

  // Close companion chart focus popover on outside click, Escape, or tab switch
  useEffect(() => {
    setShowCompanionChartMenu(false);
    setInspectingMessage(null);
    setInspectingFailedTurn(null);
    setInspectorTrace(null);
    setInspectorError(null);
  }, [activeTabId, activeConversation?.id]);

  const handleInspectMessage = useCallback(
    async (msg: ChatMessageRecord) => {
      if (!canUseAdminInspector) return;
      const convId = msg.conversation_id || activeConversation?.id;
      if (!convId || !msg.id) return;
      setInspectingFailedTurn(null);
      setInspectingMessage(msg);
      setInspectorLoading(true);
      setInspectorError(null);
      setInspectorTrace(null);
      try {
        const token = await getAccessToken();
        if (!token) {
          throw new Error('Authentication session unavailable.');
        }
        const params = new URLSearchParams({
          conversationId: convId,
          messageId: msg.id,
        });
        const res = await fetch(`/api/admin/consultation-inspector?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Failed to load consultation diagnostic trace.');
        }
        setInspectorTrace((data.trace || null) as ConsultationInspectorTrace | null);
      } catch (err) {
        setInspectorError(
          err instanceof Error ? err.message : 'Unable to load consultation diagnostic trace.'
        );
      } finally {
        setInspectorLoading(false);
      }
    },
    [activeConversation?.id, canUseAdminInspector, getAccessToken]
  );

  const handleInspectFailedTurn = useCallback(
    async (ft: FailedTurnState) => {
      if (!canUseAdminInspector) return;
      const convId = ft.conversationId || activeConversation?.id;
      if (!convId) return;
      setInspectingMessage(null);
      setInspectingFailedTurn(ft);
      setInspectorLoading(true);
      setInspectorError(null);
      setInspectorTrace(null);
      try {
        const token = await getAccessToken();
        if (!token) {
          throw new Error('Authentication session unavailable.');
        }
        const params = new URLSearchParams({ conversationId: convId });
        if (ft.pipelineLogId) {
          params.set('pipelineLogId', ft.pipelineLogId);
        }
        if (ft.userMessageId && !ft.userMessageId.startsWith('failed-local-')) {
          params.set('messageId', ft.userMessageId);
        }
        if (!params.get('pipelineLogId') && !params.get('messageId')) {
          throw new Error('No diagnostic trace identifier was captured for this failure.');
        }
        const res = await fetch(`/api/admin/consultation-inspector?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Failed to load failed-turn diagnostic trace.');
        }
        setInspectorTrace((data.trace || null) as ConsultationInspectorTrace | null);
      } catch (err) {
        setInspectorError(
          err instanceof Error ? err.message : 'Unable to load failed-turn diagnostic trace.'
        );
      } finally {
        setInspectorLoading(false);
      }
    },
    [activeConversation?.id, canUseAdminInspector, getAccessToken]
  );

  useEffect(() => {
    if ((!inspectingMessage && !inspectingFailedTurn) || !isWorkspaceVisible) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectingMessage(null);
        setInspectingFailedTurn(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [inspectingMessage, inspectingFailedTurn, isWorkspaceVisible]);

  useEffect(() => {
    if (!showCompanionChartMenu || !isWorkspaceVisible) return;
    const handlePointer = (e: MouseEvent) => {
      if (
        companionChartMenuRef.current &&
        !companionChartMenuRef.current.contains(e.target as Node)
      ) {
        setShowCompanionChartMenu(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowCompanionChartMenu(false);
    };
    document.addEventListener('mousedown', handlePointer);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [showCompanionChartMenu, isWorkspaceVisible]);

  const loadConfigAndPrompts = useCallback(async () => {
    if (isPreviewMode) {
      setCatalog(PREVIEW_CHAT_CATALOG);
      setCustomPrompts(PREVIEW_CUSTOM_PROMPTS);
      return;
    }
    const token = await getAccessToken();
    if (!token) return;

    const [cfgRes, promptRes] = await Promise.all([
      fetch('/api/chat/config', { headers: { Authorization: `Bearer ${token}` } }),
      fetch('/api/chat/custom-prompts', { headers: { Authorization: `Bearer ${token}` } }),
    ]);

    if (cfgRes.ok) {
      const cfg = await cfgRes.json();
      setCatalog(cfg.catalog || null);
      if (cfg.suggestionsConfig) {
        setSuggestionsConfig(cfg.suggestionsConfig as PublicSuggestionsUiConfig);
      }
      if (cfg.chatbotConfig) {
        const uiCfg = cfg.chatbotConfig as PublicChatbotUiConfig;
        setChatbotConfig(uiCfg);
        // Phase 09: single authoritative investigation always runs at full Detailed depth.
        setToneMode('technical');
        setResponseLength('detailed');
        if (embeddedPreview) {
          if (uiCfg.default_expert) setExpertSlug(uiCfg.default_expert);
        } else {
          if (!appUser?.default_expert && uiCfg.default_expert) {
            setExpertSlug(uiCfg.default_expert);
          }
          if (
            appUser?.default_language &&
            !isAutoLanguageValue(appUser.default_language) &&
            appUser.default_language.trim().toLowerCase() !== 'english'
          ) {
            setLanguageSlug((prev) =>
              isAutoLanguageValue(prev) ? appUser.default_language! : prev
            );
          }
        }
      }
    }
    if (promptRes.ok) {
      const pr = await promptRes.json();
      setCustomPrompts(pr.prompts || []);
    }
  }, [getAccessToken, isPreviewMode, embeddedPreview, appUser?.default_expert, appUser?.default_language]);

  const loadCompanionCatalog = useCallback(async () => {
    if (isPreviewMode) {
      setCompanionCatalog(PREVIEW_PUBLIC_COMPANIONS.filter(isConsultantCatalogEntryAllowed));
      return;
    }
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/chat/companions', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (Array.isArray(data.companions)) {
          setCompanionCatalog(
            (data.companions as PublicCompanionCard[]).filter(
              (c) => isConsultantCatalogEntryAllowed(c) || Boolean(c.is_admin_preview)
            )
          );
        }
      }
    } catch {
      // Non-fatal; CompanionSetupView also fetches when mounted
    }
  }, [getAccessToken, isPreviewMode]);

  const loadSharedReadingNotes = useCallback(
    async (profileId?: string | null) => {
      if (isPreviewMode || embeddedPreview) return;
      try {
        const token = await getAccessToken();
        if (!token) return;
        const params = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
        const res = await fetch(`/api/chat/reading-notes${params}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          if (Array.isArray(data.notes)) {
            setSharedReadingNotes(data.notes as SharedReadingNoteRecord[]);
          }
        }
      } catch {
        // Non-fatal
      }
    },
    [getAccessToken, isPreviewMode, embeddedPreview]
  );

  const loadConversations = useCallback(async () => {
    if (isPreviewMode) {
      const q = searchQuery.trim().toLowerCase();
      const dynamicPreviewConvs = Object.values(previewConvStoreRef.current);
      const merged = [
        ...dynamicPreviewConvs,
        ...PREVIEW_CONVERSATIONS.filter((c) => !previewConvStoreRef.current[c.id]),
      ];
      const filtered = merged.filter((c) => {
        if (q && !c.title.toLowerCase().includes(q)) return false;
        if (c.pillar === 'companion' || c.companion_persona_json) {
          const slug = c.companion_slug || c.companion_persona_json?.slug;
          const card = slug
            ? PREVIEW_PUBLIC_COMPANIONS.find((p) => p.slug === slug)
            : undefined;
          if (card && !isConsultantCatalogEntryAllowed(card)) return false;
        }
        return true;
      });
      setConversations(filtered);
      setProfiles(PREVIEW_PROFILES);
      return;
    }
    const token = await getAccessToken();
    if (!token) return;

    const params = new URLSearchParams({ sort: sortBy });
    if (searchQuery.trim()) params.set('q', searchQuery.trim());

    const res = await fetch(`/api/chat/conversations?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.ok) {
      const data = await res.json();
      const rawConvs = (data.conversations || []) as ConversationRecord[];
      const enrichedConvs = rawConvs.map(enrichConversationWithLocalMeta);
      const loadedProfiles = (data.profiles || []) as ChatProfile[];
      setConversations(enrichedConvs);
      setProfiles(loadedProfiles);

      // Reconcile tab labels & hydrate DB-pinned tabs only on unfiltered loads (never detach tabs during sidebar search)
      if (!searchQuery.trim()) {
        setTabs((prevTabs) => {
          const convById = new Map(enrichedConvs.map((c) => [c.id, c]));
          let nextTabs = prevTabs
            .map((t) => {
              if (!t.conversationId) return t;
              const match = convById.get(t.conversationId);
              if (!match) {
                return null;
              }
              return {
                ...t,
                label: t.customLabel
                  ? t.label
                  : deriveTabLabelForConversation(match, loadedProfiles),
              };
            })
            .filter((t): t is ActiveChatTab => Boolean(t));

          if (!didHydrateDbTabsRef.current) {
            didHydrateDbTabsRef.current = true;
            const dbPinned = enrichedConvs
              .filter((c) => c.is_active_tab)
              .sort((a, b) => (a.active_tab_order ?? 0) - (b.active_tab_order ?? 0));
            for (const pinned of dbPinned) {
              if (nextTabs.some((t) => t.conversationId === pinned.id)) continue;
              const p: ChatPillar =
                pinned.pillar || (pinned.companion_persona_json ? 'companion' : 'council');
              const canUseEmpty = !(p === 'council' && seededCouncilFreshRef.current);
              const emptyIdx = canUseEmpty
                ? nextTabs.findIndex((t) => t.pillar === p && !t.conversationId)
                : -1;
              if (emptyIdx >= 0) {
                nextTabs[emptyIdx] = {
                  ...nextTabs[emptyIdx],
                  conversationId: pinned.id,
                  label: nextTabs[emptyIdx].customLabel
                    ? nextTabs[emptyIdx].label
                    : deriveTabLabelForConversation(pinned, loadedProfiles),
                };
              } else if (nextTabs.length < MAX_ACTIVE_TABS) {
                nextTabs = [
                  ...nextTabs,
                  {
                    tabId: createUniqueTabId(`pinned-${pinned.id.slice(0, 8)}`),
                    pillar: p,
                    conversationId: pinned.id,
                    label: deriveTabLabelForConversation(pinned, loadedProfiles),
                    isCore: false,
                  },
                ];
              }
            }
          }

          if (nextTabs.length === 0) {
            nextTabs = [DEFAULT_CORE_TABS[0]];
          }

          if (pendingSavedTabIdRef.current) {
            const targetId = pendingSavedTabIdRef.current;
            pendingSavedTabIdRef.current = null;
            if (nextTabs.some((t) => t.tabId === targetId)) {
              setActiveTabId(targetId);
            }
          }
          return nextTabs;
        });
      }
    }
  }, [getAccessToken, sortBy, searchQuery, isPreviewMode]);

  const loadConversationMessages = useCallback(
    async (convId: string) => {
      if (isPreviewMode) {
        const foundConv =
          previewConvStoreRef.current[convId] ||
          PREVIEW_CONVERSATIONS.find((c) => c.id === convId) ||
          PREVIEW_CONVERSATIONS[0];
        const foundMsgs =
          previewMsgStoreRef.current[foundConv.id] || PREVIEW_MESSAGES[foundConv.id] || [];
        setActiveConversation(foundConv);
        setAskLaterItems(Array.isArray(foundConv.ask_later_json) ? foundConv.ask_later_json : []);
        setMessages(foundMsgs);
        setHasMoreMessages(false);
        setReplyTarget(null);
        setPendingTechnicalDirective(null);
        if (foundConv.mode_type === 'learn_astrology') {
          setExpertSlug('learn_astrology');
        }
        return foundConv;
      }
      const token = await getAccessToken();
      if (!token) return null;

      const res = await fetch(`/api/chat/conversations/${convId}/messages?limit=40`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        const rawConv = (data.conversation || null) as ConversationRecord | null;
        const loadedConv = rawConv ? enrichConversationWithLocalMeta(rawConv) : null;
        const loadedMsgs = (data.messages || []) as ChatMessageRecord[];
        setActiveConversation(loadedConv);
        setAskLaterItems(
          Array.isArray(loadedConv?.ask_later_json) ? loadedConv!.ask_later_json! : []
        );
        setMessages(loadedMsgs);
        setHasMoreMessages(Boolean(data.hasMore));
        setReplyTarget(null);
        setPendingTechnicalDirective(null);

        const firstAssistant = loadedMsgs.find((m) => m.role === 'assistant');
        if (loadedConv?.pillar === 'council' || !loadedConv?.pillar) {
          if (firstAssistant?.expert_used) {
            setExpertSlug(firstAssistant.expert_used);
          } else if (loadedConv?.mode_type === 'learn_astrology') {
            setExpertSlug('learn_astrology');
          }
        }
        return loadedConv;
      }
      if (res.status === 403) {
        const errData = await res.json().catch(() => ({}));
        setErrorBanner(errData.error || 'This consultant is currently unavailable.');
      }
      return null;
    },
    [getAccessToken, isPreviewMode]
  );

  const handleLoadEarlierMessages = useCallback(async () => {
    if (isPreviewMode || !activeConversation || loadingEarlierMessages || messages.length === 0) {
      return;
    }
    const oldest = messages[0];
    if (!oldest?.created_at) return;

    const token = await getAccessToken();
    if (!token) return;

    setLoadingEarlierMessages(true);
    try {
      const params = new URLSearchParams({
        limit: '40',
        before: oldest.created_at,
      });
      const res = await fetch(
        `/api/chat/conversations/${activeConversation.id}/messages?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        const data = await res.json();
        const olderRows = (data.messages || []) as ChatMessageRecord[];
        setMessages((prev) => {
          const existingIds = new Set(prev.map((m) => m.id));
          const uniqueOlder = olderRows.filter((m) => !existingIds.has(m.id));
          return [...uniqueOlder, ...prev];
        });
        setHasMoreMessages(Boolean(data.hasMore));
      }
    } finally {
      setLoadingEarlierMessages(false);
    }
  }, [isPreviewMode, activeConversation, loadingEarlierMessages, messages, getAccessToken]);

  const loadFavorites = useCallback(
    async (profileId?: string) => {
      if (isPreviewMode) {
        setFavorites(
          profileId
            ? PREVIEW_FAVORITES.filter((f) => f.profile_id === profileId)
            : PREVIEW_FAVORITES
        );
        return;
      }
      const token = await getAccessToken();
      if (!token) return;
      const params = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
      const res = await fetch(`/api/chat/favorites${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setFavorites(data.favorites || []);
      }
    },
    [getAccessToken, isPreviewMode]
  );

  useEffect(() => {
    void loadConfigAndPrompts();
    void loadCompanionCatalog();
  }, [loadConfigAndPrompts, loadCompanionCatalog]);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (activePillar !== 'companion') return;
    void loadSharedReadingNotes(activeConversation?.profile_id || null);
  }, [activePillar, activeConversation?.id, activeConversation?.profile_id, loadSharedReadingNotes]);

  useEffect(() => {
    if (embeddedPreview || isPreviewMode) return;
    const handleOnboardingProfileReady = (event: Event) => {
      const detail = (
        event as CustomEvent<{ profile?: ChatProfile; conversationId?: string }>
      ).detail;
      const incomingProfile = detail?.profile;
      if (incomingProfile?.id) {
        setProfiles((prev) => {
          const exists = prev.some((p) => p.id === incomingProfile.id);
          return exists
            ? prev.map((p) => (p.id === incomingProfile.id ? incomingProfile : p))
            : [incomingProfile, ...prev];
        });
        if (!detail?.conversationId) {
          setPendingProfileId((prevId) => prevId || incomingProfile.id);
        }
      }
      void loadConversations();
    };
    window.addEventListener('cc-onboarding-profile-ready', handleOnboardingProfileReady);
    return () => {
      window.removeEventListener('cc-onboarding-profile-ready', handleOnboardingProfileReady);
    };
  }, [embeddedPreview, isPreviewMode, loadConversations]);

  // Snapshot helper for instant zero-flicker multi-tab switching
  const snapshotActiveTabState = useCallback(
    (tabIdToSave: string) => {
      tabCacheRef.current[tabIdToSave] = {
        draftText,
        attachments,
        pendingProfileId,
        pendingMemory,
        expertSlug,
        generalReadyMode,
        extraProfileIds,
        messages,
        conversation: activeConversation,
        askLaterItems,
        hasMoreMessages,
      };
    },
    [
      draftText,
      attachments,
      pendingProfileId,
      pendingMemory,
      expertSlug,
      generalReadyMode,
      extraProfileIds,
      messages,
      activeConversation,
      askLaterItems,
      hasMoreMessages,
    ]
  );

  // Persist active tab pin state to backend (fails gracefully pre-migration 006)
  const syncTabPinBackend = useCallback(
    async (convId: string, isPinned: boolean, tabOrder?: number) => {
      if (isPreviewMode) return;
      try {
        const token = await getAccessToken();
        if (!token) return;
        await fetch(`/api/chat/conversations/${convId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            is_active_tab: isPinned,
            ...(typeof tabOrder === 'number' ? { active_tab_order: tabOrder } : {}),
          }),
        });
      } catch {
        // Pre-migration or transient network error — local state remains intact
      }
    },
    [getAccessToken, isPreviewMode]
  );

  const activateTab = useCallback(
    (nextTab: ActiveChatTab, options?: { skipSnapshot?: boolean; forceReload?: boolean }) => {
      if (!options?.skipSnapshot && activeTabId && activeTabId !== nextTab.tabId) {
        snapshotActiveTabState(activeTabId);
      }

      setActiveTabId(nextTab.tabId);
      setErrorBanner(null);
      setFailedTurn(null);
      setInChatQuery('');
      setActiveMatchIdx(0);
      setReplyTarget(null);
      setPendingTechnicalDirective(null);
      setPendingProfileConfirm(null);
      setInlineChartCreation(null);
      const cached = tabCacheRef.current[nextTab.tabId];
      setAttachments(cached?.attachments || []);
      const persistedDraft =
        !isPreviewMode && !embeddedPreview
          ? loadPersistedDrafts(workspaceStorageScope)[
              getDraftStorageKey(nextTab.tabId, nextTab.conversationId)
            ] || ''
          : '';
      setDraftText(cached?.draftText ?? persistedDraft);
      setExtraProfileIds(nextTab.pillar === 'council' ? cached?.extraProfileIds || [] : []);

      if (nextTab.pillar === 'clarity') {
        setPendingProfileId(null);
        setGeneralReadyMode(false);
        setPendingMemory(cached ? cached.pendingMemory : false);
      } else if (nextTab.pillar === 'companion') {
        setPendingProfileId(null);
        setGeneralReadyMode(false);
        setPendingMemory(cached ? cached.pendingMemory : true);
      } else {
        setPendingProfileId(cached?.pendingProfileId ?? null);
        setGeneralReadyMode(cached?.generalReadyMode ?? false);
        setPendingMemory(cached ? cached.pendingMemory : true);
        if (nextTab.expertSlug && !nextTab.conversationId) {
          setExpertSlug(nextTab.expertSlug);
        } else if (cached?.expertSlug) {
          setExpertSlug(cached.expertSlug);
        }
      }

      if (nextTab.conversationId) {
        const hasCachedMatch =
          !options?.forceReload &&
          cached &&
          cached.conversation?.id === nextTab.conversationId &&
          cached.messages.length > 0;
        if (hasCachedMatch) {
          setActiveConversation(cached.conversation);
          setMessages(cached.messages);
          setAskLaterItems(cached.askLaterItems || []);
          setHasMoreMessages(Boolean(cached.hasMoreMessages));
        } else {
          void loadConversationMessages(nextTab.conversationId);
        }
      } else {
        setActiveConversation(null);
        setMessages([]);
        setAskLaterItems([]);
        setHasMoreMessages(false);
      }
    },
    [activeTabId, snapshotActiveTabState, loadConversationMessages, workspaceStorageScope, isPreviewMode, embeddedPreview]
  );

  // Sync direct URL navigation (/app/chat/:conversationId) into the matching pillar tab
  useEffect(() => {
    if (embeddedPreview) {
      return;
    }
    if (routeConversationId) {
      if (activeConversation?.id === routeConversationId) return;
      setPendingProfileId(null);
      void loadConversationMessages(routeConversationId).then((loaded) => {
        if (!loaded) return;
        const convPillar: ChatPillar =
          loaded.pillar || (loaded.companion_persona_json ? 'companion' : 'council');
        setTabs((prev) => {
          const existing = prev.find((t) => t.conversationId === loaded.id);
          if (existing) {
            setActiveTabId(existing.tabId);
            return prev;
          }
          const convSlug =
            loaded.companion_slug || loaded.companion_persona_json?.slug || undefined;
          const matchingEmpty = prev.find((t) => t.pillar === convPillar && !t.conversationId);
          if (matchingEmpty) {
            delete tabCacheRef.current[matchingEmpty.tabId];
            setActiveTabId(matchingEmpty.tabId);
            return prev.map((t) =>
              t.tabId === matchingEmpty.tabId
                ? {
                    ...t,
                    conversationId: loaded.id,
                    companionSlug: convSlug,
                    label: deriveTabLabelForConversation(loaded, profiles),
                  }
                : t
            );
          }
          if (prev.length < MAX_ACTIVE_TABS) {
            const newTab: ActiveChatTab = {
              tabId: createUniqueTabId(`conv-${loaded.id.slice(0, 8)}`),
              pillar: convPillar,
              conversationId: loaded.id,
              companionSlug: convSlug,
              label: deriveTabLabelForConversation(loaded, profiles),
              isCore: false,
            };
            setActiveTabId(newTab.tabId);
            return [...prev, newTab];
          }
          const matchingPillar = prev.find((t) => t.pillar === convPillar);
          if (matchingPillar) {
            delete tabCacheRef.current[matchingPillar.tabId];
            setActiveTabId(matchingPillar.tabId);
            return prev.map((t) =>
              t.tabId === matchingPillar.tabId
                ? {
                    ...t,
                    conversationId: loaded.id,
                    companionSlug: convSlug,
                    label: deriveTabLabelForConversation(loaded, profiles),
                  }
                : t
            );
          }
          const fallbackTarget = prev[0] || DEFAULT_CORE_TABS[0];
          setActiveTabId(fallbackTarget.tabId);
          return prev.map((t) =>
            t.tabId === fallbackTarget.tabId
              ? {
                  ...t,
                  pillar: convPillar,
                  conversationId: loaded.id,
                  label: deriveTabLabelForConversation(loaded, profiles),
                }
              : t
          );
        });
      });
    } else if (isPreviewMode && activeTabId === 'core-council' && !activeConversation) {
      const defaultConv = PREVIEW_CONVERSATIONS[0];
      setActiveConversation(defaultConv);
      setAskLaterItems(Array.isArray(defaultConv.ask_later_json) ? defaultConv.ask_later_json : []);
      setMessages(PREVIEW_MESSAGES[defaultConv.id] || []);
      setHasMoreMessages(false);
      setReplyTarget(null);
    }
  }, [embeddedPreview, routeConversationId, isPreviewMode]);

  useEffect(() => {
    if (embeddedPreview || !isWorkspaceVisible || routeConversationId) return;
    const seedProfileId = searchParams.get('profileId');
    const seedPrompt = searchParams.get('prompt');
    const seedPillar = searchParams.get('pillar');
    const seedExpert = searchParams.get('expert');
    const seedSystem = searchParams.get('system');
    const seedCompanion = searchParams.get('companion');
    const seedEntityRef = searchParams.get('entityRef');
    const seedFormationId = searchParams.get('formationId');
    const seedChartVersion = searchParams.get('chartVersion');
    const seedAppReadingId = searchParams.get('appReadingId');
    const seedNew = searchParams.get('new') === '1';
    if (
      !seedProfileId &&
      !seedPrompt &&
      !seedPillar &&
      !seedExpert &&
      !seedSystem &&
      !seedCompanion &&
      !seedEntityRef &&
      !seedFormationId &&
      !seedAppReadingId &&
      !seedNew
    ) {
      return;
    }

    const queryKey = `${seedProfileId || ''}::${seedPrompt || ''}::${seedPillar || ''}::${seedExpert || ''}::${seedSystem || ''}::${seedCompanion || ''}::${seedEntityRef || ''}::${seedFormationId || ''}::${seedChartVersion || ''}::${seedAppReadingId || ''}::${seedNew ? '1' : '0'}`;
    if (seededQueryRef.current === queryKey) return;
    seededQueryRef.current = queryKey;

    if (seedCompanion?.trim()) {
      pendingSeedCompanionRef.current = seedCompanion.trim().toLowerCase();
      pendingSeedNewRef.current = seedNew;
    }

    if (seedPillar === 'companion' || seedCompanion) {
      const compTab = tabs.find((t) => t.pillar === 'companion');
      if (compTab) {
        activateTab(compTab, { skipSnapshot: true });
      } else {
        const newCompTab: ActiveChatTab = {
          tabId: createUniqueTabId('companion'),
          pillar: 'companion',
          conversationId: null,
          label: COMPANION_LABEL_SINGULAR,
          isCore: false,
        };
        setTabs((prev) => (prev.length < MAX_ACTIVE_TABS ? [...prev, newCompTab] : prev));
        activateTab(newCompTab, { skipSnapshot: true });
      }
    } else if (seedPillar === 'clarity') {
      const clarityTab = tabs.find((t) => t.pillar === 'clarity');
      if (clarityTab) {
        activateTab(clarityTab, { skipSnapshot: true });
      } else {
        const newClarityTab: ActiveChatTab = {
          tabId: createUniqueTabId('clarity'),
          pillar: 'clarity',
          conversationId: null,
          label: 'Clarity',
          isCore: false,
        };
        setTabs((prev) => (prev.length < MAX_ACTIVE_TABS ? [...prev, newClarityTab] : prev));
        activateTab(newClarityTab, { skipSnapshot: true });
      }
    } else if (
      seedPillar === 'council' ||
      seedExpert ||
      seedSystem ||
      seedProfileId ||
      seedPrompt ||
      seedAppReadingId ||
      seedNew
    ) {
      const normalizedSeedExpert = seedExpert ? normalizeCouncilSlug(seedExpert) : null;
      const defaultLabel = seedExpert
        ? resolveCouncilDisplayName(seedExpert, catalog)
        : seedSystem === 'western'
        ? 'Western Astrologer'
        : 'Vedic Astrologer';
      const emptyCouncilTab = tabs.find((t) => t.pillar === 'council' && !t.conversationId);
      const anyCouncilTab = tabs.find((t) => t.pillar === 'council');
      const anyCouncilConv = anyCouncilTab?.conversationId
        ? conversations.find((c) => c.id === anyCouncilTab.conversationId) || null
        : null;
      const seedProfileConflictsWithTab = Boolean(
        seedProfileId &&
          anyCouncilTab?.conversationId &&
          (!anyCouncilConv || anyCouncilConv.profile_id !== seedProfileId)
      );
      const wantsFreshThread = Boolean(
        seedExpert ||
          seedSystem ||
          seedPrompt ||
          seedAppReadingId ||
          seedNew ||
          seedProfileConflictsWithTab
      );

      if (emptyCouncilTab && (wantsFreshThread || !anyCouncilTab)) {
        setActiveTabId(emptyCouncilTab.tabId);
        if (wantsFreshThread) {
          seededCouncilFreshRef.current = true;
          setActiveConversation(null);
          setMessages([]);
          setAskLaterItems([]);
          setTabs((prev) =>
            prev.map((t) =>
              t.tabId === emptyCouncilTab.tabId
                ? {
                    ...t,
                    conversationId: null,
                    label: defaultLabel,
                    expertSlug: normalizedSeedExpert || t.expertSlug,
                  }
                : t
            )
          );
        }
      } else if (anyCouncilTab && !wantsFreshThread) {
        setActiveTabId(anyCouncilTab.tabId);
      } else {
        // Never clobber an existing active conversation — spawn a new council tab instead
        const newCouncilTab: ActiveChatTab = {
          tabId: createUniqueTabId('council'),
          pillar: 'council',
          conversationId: null,
          label: defaultLabel,
          expertSlug:
            normalizedSeedExpert ||
            (seedSystem === 'western' ? 'western_astrologer' : DEFAULT_COUNCIL_EXPERT_SLUG),
          isCore: false,
        };
        seededCouncilFreshRef.current = true;
        setActiveConversation(null);
        setMessages([]);
        setAskLaterItems([]);
        setTabs((prev) => {
          if (prev.length < MAX_ACTIVE_TABS) return [...prev, newCouncilTab];
          // Evict oldest inactive non-streaming tab to stay within MAX_ACTIVE_TABS
          const evictIdx = prev.findIndex(
            (t) => t.tabId !== activeTabId && t.tabId !== streamingTabId
          );
          if (evictIdx >= 0) {
            const next = prev.slice();
            next.splice(evictIdx, 1);
            return [...next, newCouncilTab];
          }
          return [...prev.slice(1), newCouncilTab];
        });
        setActiveTabId(newCouncilTab.tabId);
      }
    }

    if (seedSystem === 'western' || seedSystem === 'vedic') {
      setAstrologyMode(seedSystem);
      if (!seedExpert) {
        seededExpertRef.current = false;
        setExpertSlug(seedSystem === 'western' ? 'western_astrologer' : DEFAULT_COUNCIL_EXPERT_SLUG);
      }
    }
    if (seedExpert) {
      const normalizedSeed = normalizeCouncilSlug(seedExpert);
      seededExpertRef.current = true;
      setExpertSlug(normalizedSeed);
      if (
        normalizedSeed === 'western_astrologer' ||
        normalizedSeed === 'modern_astrologer' ||
        normalizedSeed === 'hellenistic_astrologer'
      ) {
        setAstrologyMode('western');
      } else if (
        normalizedSeed === DEFAULT_COUNCIL_EXPERT_SLUG ||
        normalizedSeed === 'parashari' ||
        normalizedSeed === 'kp_precision' ||
        normalizedSeed === 'jaimini'
      ) {
        setAstrologyMode('vedic');
      }
    }
    if (seedAppReadingId && !isPreviewMode) {
      if (seedPrompt) setDraftText(seedPrompt);
      void (async () => {
        try {
          const token = await getAccessToken();
          if (!token) return;
          const res = await fetch(`/api/apps/readings/${encodeURIComponent(seedAppReadingId)}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) return;
          const payload = (await res.json()) as {
            reading?: {
              app_title?: string;
              title?: string | null;
              astrology_mode?: 'vedic' | 'western';
              markdown?: string;
            };
          };
          const fullMarkdown = payload?.reading?.markdown?.trim();
          if (!fullMarkdown) return;
          const headingLabel =
            payload.reading?.title?.trim() ||
            payload.reading?.app_title?.trim() ||
            'Saved App Reading';
          const modeLabel =
            payload.reading?.astrology_mode === 'western' ? 'Western Tropical' : 'Vedic Sidereal';
          const questionLine =
            seedPrompt?.trim() ||
            `I’d like to continue discussing this ${headingLabel} reading in more depth.`;
          const handoffText = [
            questionLine,
            '',
            `---`,
            `Full reading context — ${headingLabel} (${modeLabel}):`,
            '',
            fullMarkdown,
          ].join('\n');
          setDraftText(handoffText);
        } catch {
          // Keep seedPrompt fallback already set in draft
        }
      })();
    } else if (seedPrompt) {
      setDraftText(seedPrompt);
    }
    if (seedProfileId) setPendingProfileId(seedProfileId);
    if (seedEntityRef || seedFormationId) {
      setSeededEntityContext({
        entityRef: seedEntityRef || (seedFormationId ? `formation:${seedFormationId}` : ''),
        formationId: seedFormationId || null,
        chartVersion: seedChartVersion || null,
        profileId: seedProfileId || null,
      });
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('profileId');
    nextParams.delete('prompt');
    nextParams.delete('pillar');
    nextParams.delete('expert');
    nextParams.delete('system');
    nextParams.delete('companion');
    nextParams.delete('entityRef');
    nextParams.delete('formationId');
    nextParams.delete('chartVersion');
    nextParams.delete('appReadingId');
    nextParams.delete('new');
    setSearchParams(nextParams, { replace: true });
  }, [
    embeddedPreview,
    isPreviewMode,
    getAccessToken,
    isWorkspaceVisible,
    routeConversationId,
    searchParams,
    setSearchParams,
    tabs,
    conversations,
    activateTab,
    setAstrologyMode,
  ]);

  // On fresh /app/chat reload (no URL conversationId and no deep-link seed), load messages for the hydrated active tab
  useEffect(() => {
    if (
      embeddedPreview ||
      isPreviewMode ||
      routeConversationId ||
      didLoadInitialTabConvRef.current ||
      seededQueryRef.current ||
      activeConversation ||
      conversations.length === 0
    ) {
      return;
    }
    if (activeTab.conversationId && conversations.some((c) => c.id === activeTab.conversationId)) {
      didLoadInitialTabConvRef.current = true;
      void loadConversationMessages(activeTab.conversationId);
    }
  }, [
    embeddedPreview,
    isPreviewMode,
    routeConversationId,
    activeConversation,
    conversations,
    activeTab.conversationId,
    loadConversationMessages,
  ]);

  // Sync global ActiveProfileContext changes into pendingProfileId ONLY when no active conversation is open
  // (preserves Chat's strict conversation-context integrity lock on existing threads)
  useEffect(() => {
    if (embeddedPreview) return;
    if (!sharedActiveProfileId) return;

    const changedExternally = sharedActiveProfileId !== prevSharedProfileIdRef.current;
    if (changedExternally) {
      prevSharedProfileIdRef.current = sharedActiveProfileId;
    }

    if (activeConversation || generalReadyMode) return;
    if (profiles.length > 0 && !profiles.some((p) => p.id === sharedActiveProfileId)) {
      return;
    }

    if (changedExternally) {
      setPendingProfileId(sharedActiveProfileId);
    } else if (
      !pendingProfileId &&
      !routeConversationId &&
      !hasExplicitSeedProfileRef.current &&
      !seededQueryRef.current &&
      profiles.length > 0
    ) {
      setPendingProfileId(sharedActiveProfileId);
    } else {
      return;
    }

    if (activePillar === 'council') {
      const selectedProf = profiles.find((p) => p.id === sharedActiveProfileId) || null;
      const previewTitle = buildClientCouncilTitle(selectedProf, expertSlug, catalog);
      setTabs((prev) =>
        prev.map((t) =>
          t.tabId === activeTabId && t.pillar === 'council' && !t.conversationId && !t.customLabel
            ? { ...t, label: previewTitle }
            : t
        )
      );
    }
  }, [
    activeConversation,
    activePillar,
    activeTabId,
    catalog,
    embeddedPreview,
    expertSlug,
    generalReadyMode,
    pendingProfileId,
    profiles,
    routeConversationId,
    sharedActiveProfileId,
  ]);

  const effectiveProfileId = activeConversation
    ? activeConversation.profile_id
    : pendingProfileId;

  const activeProfile = useMemo(() => {
    if (!effectiveProfileId) return null;
    return profiles.find((p) => p.id === effectiveProfileId) || null;
  }, [effectiveProfileId, profiles]);

  const activeFollowups = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.role !== 'assistant') continue;
      const structured = [
        ...(m.suggestions_json?.followups || []),
        ...(m.suggestions_json?.deeper_analysis || []),
      ]
        .map((s) => s.text)
        .filter(Boolean);
      if (structured.length > 0) return structured;
      if (Array.isArray(m.followups_json) && m.followups_json.length > 0) {
        return m.followups_json;
      }
    }
    return [];
  }, [messages]);

  const activeGuideSlug =
    activePillar === 'companion'
      ? 'companion'
      : activePillar === 'clarity'
      ? 'clarity'
      : expertSlug;
  const activeGuideUi = chatbotConfig?.guide_overrides?.[activeGuideSlug] || null;

  const handleToggleSuggestionsExpanded = useCallback(
    (nextExpanded: boolean) => {
      setSuggestionsAutoExpand(nextExpanded);
      if (isPreviewMode || embeddedPreview) return;
      try {
        localStorage.setItem(SUGGESTIONS_EXPANDED_STORAGE_KEY, String(nextExpanded));
      } catch {
        // Ignore storage quota errors
      }
      void (async () => {
        try {
          const token = await getAccessToken();
          if (!token) return;
          await fetch('/api/app/me/preferences', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ suggestions_auto_expand: nextExpanded }),
          });
        } catch {
          // Local preference remains intact
        }
      })();
    },
    [embeddedPreview, getAccessToken, isPreviewMode]
  );

  const suggestionsDefaultExpanded = suggestionsAutoExpand;

  const isThreadLocked = messages.length > 0 || isStreaming;

  const defaultCouncilMode: AstrologyMode = useMemo(() => {
    if (!isPreviewMode && appUser?.default_astrology_mode) {
      return appUser.default_astrology_mode === 'western' ? 'western' : 'vedic';
    }
    if (
      !isPreviewMode &&
      (appUser?.default_expert === 'western_astrologer' ||
        appUser?.default_expert === 'modern_astrologer' ||
        appUser?.default_expert === 'hellenistic_astrologer')
    ) {
      return 'western';
    }
    return astrologyMode === 'western' ? 'western' : 'vedic';
  }, [isPreviewMode, appUser?.default_astrology_mode, appUser?.default_expert, astrologyMode]);

  // Keep fresh Council consultations synced with the user's active AstrologyMode (and update unlocked tab label)
  useEffect(() => {
    if (isThreadLocked || activeConversation || activePillar !== 'council' || seededExpertRef.current) {
      return;
    }
    const nextExpert =
      astrologyMode === 'western'
        ? expertSlug === 'modern_astrologer' || expertSlug === 'hellenistic_astrologer'
          ? expertSlug
          : 'western_astrologer'
        : expertSlug === 'parashari' || expertSlug === 'kp_precision' || expertSlug === 'jaimini'
        ? expertSlug
        : DEFAULT_COUNCIL_EXPERT_SLUG;
    const nextLabel = resolveCouncilDisplayName(nextExpert, catalog);
    if (
      astrologyMode === 'western' &&
      (normalizeCouncilSlug(expertSlug) === DEFAULT_COUNCIL_EXPERT_SLUG ||
        expertSlug === 'parashari' ||
        expertSlug === 'kp_precision' ||
        expertSlug === 'jaimini')
    ) {
      setExpertSlug('western_astrologer');
    } else if (
      astrologyMode === 'vedic' &&
      (expertSlug === 'western_astrologer' ||
        expertSlug === 'modern_astrologer' ||
        expertSlug === 'hellenistic_astrologer')
    ) {
      setExpertSlug(DEFAULT_COUNCIL_EXPERT_SLUG);
    }
    setTabs((prev) =>
      prev.map((t) =>
        t.tabId === activeTabId &&
        t.pillar === 'council' &&
        !t.conversationId &&
        !t.customLabel &&
        (t.label === 'Council' ||
          t.label === 'Vedic Astrologer' ||
          t.label === 'Parashari Jyotish' ||
          t.label === 'Western Astrologer' ||
          t.label === 'KP Astrology' ||
          t.label === 'Jaimini Jyotish')
          ? { ...t, label: nextLabel, expertSlug: nextExpert }
          : t
      )
    );
  }, [astrologyMode, isThreadLocked, activeConversation, activePillar, expertSlug, activeTabId, catalog]);

  const handleChangeChatAstrologyMode = (nextMode: AstrologyMode) => {
    seededExpertRef.current = false;
    setAstrologyMode(nextMode);
    if (!isThreadLocked) {
      const nextExpert =
        nextMode === 'western'
          ? expertSlug === 'modern_astrologer' || expertSlug === 'hellenistic_astrologer'
            ? expertSlug
            : 'western_astrologer'
          : expertSlug === 'parashari' || expertSlug === 'kp_precision' || expertSlug === 'jaimini'
          ? expertSlug
          : DEFAULT_COUNCIL_EXPERT_SLUG;
      if (nextMode === 'western') {
        if (expertSlug !== 'modern_astrologer' && expertSlug !== 'hellenistic_astrologer') {
          setExpertSlug('western_astrologer');
        }
      } else {
        if (
          expertSlug !== 'parashari' &&
          expertSlug !== 'kp_precision' &&
          expertSlug !== 'jaimini'
        ) {
          setExpertSlug(DEFAULT_COUNCIL_EXPERT_SLUG);
        }
      }
      const nextLabel = resolveCouncilDisplayName(nextExpert, catalog);
      setTabs((prev) =>
        prev.map((t) =>
          t.tabId === activeTabId && t.pillar === 'council' && !t.conversationId && !t.customLabel
            ? { ...t, label: nextLabel, expertSlug: nextExpert }
            : t
        )
      );
    }
  };

  // In-chat keyword search match tracking
  const matchedMessageIds = useMemo(() => {
    const q = inChatQuery.trim().toLowerCase();
    if (!q) return [];
    return messages
      .filter((m) => m.content.toLowerCase().includes(q))
      .map((m) => m.id);
  }, [messages, inChatQuery]);

  const activeMatchMessageId =
    matchedMessageIds.length > 0
      ? matchedMessageIds[activeMatchIdx % matchedMessageIds.length]
      : null;

  useEffect(() => {
    if (!activeMatchMessageId) return;
    const node = document.querySelector(`[data-msg-id="${activeMatchMessageId}"]`);
    node?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeMatchMessageId]);

  const handleOpenInChatSearch = () => {
    setShowInChatSearch((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => inChatSearchInputRef.current?.focus(), 60);
      } else {
        setInChatQuery('');
        setActiveMatchIdx(0);
      }
      return next;
    });
  };

  const handleStepMatch = (delta: number) => {
    if (matchedMessageIds.length === 0) return;
    setActiveMatchIdx((prev) => {
      const len = matchedMessageIds.length;
      return (prev + delta + len) % len;
    });
  };

  const handleCreateConversation = async (
    profileId: string | null,
    modeType: 'reading' | 'learn_astrology' = 'reading',
    pillarOverride?: ChatPillar,
    signal?: AbortSignal,
    options?: { preserveMessages?: boolean }
  ): Promise<ConversationRecord | null> => {
    setErrorBanner(null);
    const token = await getAccessToken();
    if (!token) return null;
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const targetPillar: ChatPillar = pillarOverride || activePillar;
    const isClarity = targetPillar === 'clarity';

    const res = await fetch('/api/chat/conversations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        profile_id: isClarity ? null : profileId,
        mode_type: isClarity ? 'reading' : modeType,
        expert_slug:
          targetPillar === 'council'
            ? modeType === 'learn_astrology'
              ? 'learn_astrology'
              : expertSlug
            : undefined,
        pillar: targetPillar,
        is_active_tab: true,
        use_full_profile_memory: isClarity ? pendingMemory : pendingMemory,
      }),
      signal,
    });

    const data = await res.json();
    if (!res.ok || !data.conversation) {
      setErrorBanner(data.error || 'Could not start consultation');
      return null;
    }

    const rawCreated = data.conversation as ConversationRecord;
    saveLocalConvMeta(rawCreated.id, { pillar: targetPillar });
    const created: ConversationRecord = {
      ...rawCreated,
      pillar: targetPillar,
      is_active_tab: true,
    };

    if (targetPillar !== 'clarity') {
      setConversations((prev) => [created, ...prev]);
    }
    setActiveConversation(created);
    setPendingProfileId(null);
    if (!options?.preserveMessages) {
      setMessages([]);
    }
    if (targetPillar === 'council') {
      if (modeType === 'learn_astrology') {
        seededExpertRef.current = true;
        setExpertSlug('learn_astrology');
      } else if (expertSlug === 'learn_astrology') {
        seededExpertRef.current = false;
        setExpertSlug(
          normalizeCouncilSlug(appUser?.default_expert || chatbotConfig?.default_expert)
        );
      }
    }

    // Bind created conversation to active tab
    setTabs((prev) =>
      prev.map((t) => {
        if (t.tabId === activeTabId && t.pillar === targetPillar) {
          return {
            ...t,
            conversationId: created.id,
            label: t.customLabel
              ? t.label
              : targetPillar === 'clarity'
              ? 'Clarity'
              : deriveTabLabelForConversation(created, profiles),
          };
        }
        return t;
      })
    );

    if (!embeddedPreview && isWorkspaceVisibleRef.current && targetPillar === 'council') {
      navigate(`/app/chat/${created.id}`, { replace: true });
    }
    return created;
  };

  // Multi-thread Tab & Companion Handlers
  const handleSelectTab = (nextTabId: string) => {
    if (nextTabId === activeTabId) return;
    const target = tabs.find((t) => t.tabId === nextTabId);
    if (!target) return;
    activateTab(target);
  };

  const handleCloseTab = (tabIdToClose: string) => {
    const target = tabs.find((t) => t.tabId === tabIdToClose);
    if (!target || tabs.length <= 1) return;

    if (streamingTabId === tabIdToClose) {
      abortControllerRef.current?.abort();
    }
    if (target.conversationId) {
      void syncTabPinBackend(target.conversationId, false);
    }
    delete tabCacheRef.current[tabIdToClose];

    const remaining = tabs.filter((t) => t.tabId !== tabIdToClose);
    setTabs(remaining);

    if (activeTabId === tabIdToClose) {
      const fallback = remaining[0] || DEFAULT_CORE_TABS[0];
      activateTab(fallback, { skipSnapshot: true });
    }
  };

  const handleReorderTabs = (orderedTabIds: string[]) => {
    setTabs((prev) => {
      const byId = new Map(prev.map((t) => [t.tabId, t]));
      const reordered: ActiveChatTab[] = [];
      for (const id of orderedTabIds) {
        const match = byId.get(id);
        if (match) {
          reordered.push(match);
          byId.delete(id);
        }
      }
      for (const leftover of byId.values()) {
        reordered.push(leftover);
      }

      if (!isPreviewMode) {
        const prevIndexById = new Map(prev.map((t, i) => [t.tabId, i]));
        reordered.forEach((tab, idx) => {
          if (tab.conversationId && prevIndexById.get(tab.tabId) !== idx) {
            void syncTabPinBackend(tab.conversationId, true, idx);
          }
        });
      }
      return reordered;
    });
  };

  const handleRenameConversation = (convId: string, rawTitle: string) => {
    const clean = rawTitle.trim().slice(0, 80);
    if (!clean) return;

    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, title: clean } : c))
    );
    setActiveConversation((prev) =>
      prev && prev.id === convId ? { ...prev, title: clean } : prev
    );
    setTabs((prev) =>
      prev.map((t) =>
        t.conversationId === convId ? { ...t, label: clean, customLabel: true } : t
      )
    );
    for (const [tabKey, cached] of Object.entries(tabCacheRef.current)) {
      if (cached?.conversation && cached.conversation.id === convId) {
        tabCacheRef.current[tabKey] = {
          ...cached,
          conversation: { ...cached.conversation, title: clean },
        };
      }
    }

    if (!isPreviewMode) {
      void getAccessToken().then((token) => {
        if (!token) return;
        return fetch(`/api/chat/conversations/${convId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ title: clean }),
        });
      });
    }
  };

  const handleRenameTab = (tabId: string, rawLabel: string) => {
    const clean = rawLabel.trim().slice(0, 80);
    if (!clean) return;
    const targetTab = tabs.find((t) => t.tabId === tabId);
    if (!targetTab) return;

    setTabs((prev) =>
      prev.map((t) =>
        t.tabId === tabId ? { ...t, label: clean, customLabel: true } : t
      )
    );

    if (targetTab.conversationId) {
      const convId = targetTab.conversationId;
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, title: clean } : c))
      );
      setActiveConversation((prev) =>
        prev && prev.id === convId ? { ...prev, title: clean } : prev
      );
      const cached = tabCacheRef.current[tabId];
      if (cached?.conversation && cached.conversation.id === convId) {
        tabCacheRef.current[tabId] = {
          ...cached,
          conversation: { ...cached.conversation, title: clean },
        };
      }

      if (!isPreviewMode) {
        void getAccessToken().then((token) => {
          if (!token) return;
          return fetch(`/api/chat/conversations/${convId}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ title: clean }),
          });
        });
      }
    }
  };

  // Instant '+' tab creation: opens Vedic Astrologer or Western Astrologer based on ongoing chat or global Default Council
  const handleQuickAddTab = () => {
    if (tabs.length >= MAX_ACTIVE_TABS) {
      setErrorBanner(`Up to ${MAX_ACTIVE_TABS} active tabs can be open at once. Close a tab to add another.`);
      return;
    }

    let targetTradition: AstrologyMode = defaultCouncilMode;
    if (activePillar === 'council') {
      if (
        expertSlug === 'western_astrologer' ||
        expertSlug === 'modern_astrologer' ||
        expertSlug === 'hellenistic_astrologer'
      ) {
        targetTradition = 'western';
      } else if (expertSlug) {
        targetTradition = 'vedic';
      }
    }

    const nextExpert =
      targetTradition === 'western' ? 'western_astrologer' : DEFAULT_COUNCIL_EXPERT_SLUG;
    const nextLabel =
      targetTradition === 'western' ? 'Western Astrologer' : 'Vedic Astrologer';

    const newTab: ActiveChatTab = {
      tabId: createUniqueTabId('council'),
      pillar: 'council',
      conversationId: null,
      label: nextLabel,
      expertSlug: nextExpert,
      isCore: false,
    };

    seededExpertRef.current = true;
    snapshotActiveTabState(activeTabId);
    setAstrologyMode(targetTradition);
    setExpertSlug(nextExpert);
    setTabs((prev) => [...prev, newTab]);
    activateTab(newTab, { skipSnapshot: true });
    setComposerFocusTrigger((n) => n + 1);
  };

  const handleReplaceTabWithCouncil = (targetTabId: string, guideSlug: string) => {
    const normalizedGuideSlug = normalizeCouncilSlug(guideSlug);
    const targetTab = tabs.find((t) => t.tabId === targetTabId);
    if (!targetTab) return;
    const guide = catalog?.experts.find((e) => e.slug === normalizedGuideSlug);
    const guideLabel = guide?.displayName || 'Vedic Astrologer';

    const updatedTab: ActiveChatTab = {
      ...targetTab,
      pillar: 'council',
      conversationId: null,
      label: guideLabel,
      expertSlug: normalizedGuideSlug,
      customLabel: false,
      isCore: false,
    };

    seededExpertRef.current = true;
    if (
      normalizedGuideSlug === 'western_astrologer' ||
      normalizedGuideSlug === 'modern_astrologer' ||
      normalizedGuideSlug === 'hellenistic_astrologer'
    ) {
      setAstrologyMode('western');
    } else if (
      normalizedGuideSlug === DEFAULT_COUNCIL_EXPERT_SLUG ||
      normalizedGuideSlug === 'parashari' ||
      normalizedGuideSlug === 'kp_precision' ||
      normalizedGuideSlug === 'jaimini'
    ) {
      setAstrologyMode('vedic');
    }

    delete tabCacheRef.current[targetTabId];
    setTabs((prev) => prev.map((t) => (t.tabId === targetTabId ? updatedTab : t)));
    setExpertSlug(normalizedGuideSlug);
    activateTab(updatedTab, { skipSnapshot: activeTabId === targetTabId });
    setComposerFocusTrigger((n) => n + 1);
  };

  const handleReplaceTabWithClarity = (targetTabId: string) => {
    const existingClarity = tabs.find(
      (t) => t.pillar === 'clarity' && t.tabId !== targetTabId
    );
    if (existingClarity) {
      if (tabs.length > 1) {
        delete tabCacheRef.current[targetTabId];
        setTabs((prev) => prev.filter((t) => t.tabId !== targetTabId));
      }
      activateTab(existingClarity, { skipSnapshot: activeTabId === targetTabId });
      setComposerFocusTrigger((n) => n + 1);
      return;
    }

    const targetTab = tabs.find((t) => t.tabId === targetTabId);
    if (!targetTab) return;
    const updatedTab: ActiveChatTab = {
      ...targetTab,
      pillar: 'clarity',
      conversationId: null,
      label: 'Clarity',
      expertSlug: undefined,
      customLabel: false,
      isCore: false,
    };
    delete tabCacheRef.current[targetTabId];
    setTabs((prev) => prev.map((t) => (t.tabId === targetTabId ? updatedTab : t)));
    activateTab(updatedTab, { skipSnapshot: activeTabId === targetTabId });
    setPendingMemory(false);
    setComposerFocusTrigger((n) => n + 1);
  };

  const handleReplaceTabWithCompanionArchetype = (
    targetTabId: string,
    archetype: CompanionArchetypeSlug
  ) => {
    const targetTab = tabs.find((t) => t.tabId === targetTabId);
    if (!targetTab) return;
    setCompanionSetupArchetype(archetype);
    setCompanionSetupKey((k) => k + 1);

    const updatedTab: ActiveChatTab = {
      ...targetTab,
      pillar: 'companion',
      conversationId: null,
      label: COMPANION_LABEL_SINGULAR,
      expertSlug: undefined,
      companionType: archetype,
      customLabel: false,
      isCore: false,
    };
    delete tabCacheRef.current[targetTabId];
    setTabs((prev) => prev.map((t) => (t.tabId === targetTabId ? updatedTab : t)));
    activateTab(updatedTab, { skipSnapshot: activeTabId === targetTabId });
  };

  const handleReplaceTabWithConversation = (
    targetTabId: string,
    conv: ConversationRecord
  ) => {
    const enriched = enrichConversationWithLocalMeta(conv);
    const existingTab = tabs.find((t) => t.conversationId === enriched.id);
    if (existingTab) {
      if (existingTab.tabId !== targetTabId && tabs.length > 1) {
        delete tabCacheRef.current[targetTabId];
        setTabs((prev) => prev.filter((t) => t.tabId !== targetTabId));
      }
      activateTab(existingTab, { skipSnapshot: activeTabId === targetTabId });
      return;
    }

    const targetTab = tabs.find((t) => t.tabId === targetTabId);
    if (!targetTab) {
      handleOpenExistingConversationAsTab(enriched);
      return;
    }

    const pillar: ChatPillar =
      enriched.pillar || (enriched.companion_persona_json ? 'companion' : 'council');
    const nextLabel = deriveTabLabelForConversation(enriched, profiles);

    const updatedTab: ActiveChatTab = {
      ...targetTab,
      pillar,
      conversationId: enriched.id,
      label: nextLabel,
      expertSlug: undefined,
      customLabel: false,
      isCore: false,
    };

    delete tabCacheRef.current[targetTabId];
    setTabs((prev) => prev.map((t) => (t.tabId === targetTabId ? updatedTab : t)));
    void syncTabPinBackend(enriched.id, true);
    activateTab(updatedTab, {
      skipSnapshot: activeTabId === targetTabId,
      forceReload: true,
    });
  };

  const handleOpenNewCompanionSetup = (archetype?: CompanionArchetypeSlug | null) => {
    setCompanionSetupArchetype(archetype || null);
    setCompanionSetupKey((k) => k + 1);

    const emptyComp = tabs.find((t) => t.pillar === 'companion' && !t.conversationId);
    if (emptyComp) {
      activateTab(emptyComp);
      return;
    }

    // If active tab is already a companion tab and user clicked "New Companion", reset it to setup
    if (activeTab.pillar === 'companion' && !archetype) {
      if (activeTab.conversationId) {
        void syncTabPinBackend(activeTab.conversationId, false);
      }
      const resetTab: ActiveChatTab = {
        ...activeTab,
        conversationId: null,
        label: COMPANION_LABEL_SINGULAR,
      };
      setTabs((prev) => prev.map((t) => (t.tabId === activeTab.tabId ? resetTab : t)));
      delete tabCacheRef.current[activeTab.tabId];
      activateTab(resetTab, { skipSnapshot: true });
      return;
    }

    // Otherwise open a fresh Companion tab if under cap, else repurpose first companion tab
    if (tabs.length < MAX_ACTIVE_TABS) {
      const newTab: ActiveChatTab = {
        tabId: createUniqueTabId('companion'),
        pillar: 'companion',
        conversationId: null,
        label: COMPANION_LABEL_SINGULAR,
        isCore: false,
      };
      snapshotActiveTabState(activeTabId);
      setTabs((prev) => [...prev, newTab]);
      activateTab(newTab, { skipSnapshot: true });
    } else {
      const anyComp = tabs.find((t) => t.pillar === 'companion');
      if (anyComp) {
        if (anyComp.conversationId) {
          void syncTabPinBackend(anyComp.conversationId, false);
        }
        const resetComp: ActiveChatTab = {
          ...anyComp,
          conversationId: null,
          label: COMPANION_LABEL_SINGULAR,
        };
        setTabs((prev) => prev.map((t) => (t.tabId === anyComp.tabId ? resetComp : t)));
        delete tabCacheRef.current[anyComp.tabId];
        activateTab(resetComp);
      } else if (!activeTab.conversationId) {
        const resetActive: ActiveChatTab = {
          ...activeTab,
          pillar: 'companion',
          conversationId: null,
          label: COMPANION_LABEL_SINGULAR,
          expertSlug: undefined,
          customLabel: false,
        };
        setTabs((prev) => prev.map((t) => (t.tabId === activeTab.tabId ? resetActive : t)));
        delete tabCacheRef.current[activeTab.tabId];
        activateTab(resetActive, { skipSnapshot: true });
      } else {
        setErrorBanner(
          `Up to ${MAX_ACTIVE_TABS} active tabs can be open at once. Close a tab to browse ${COMPANION_LABEL_PLURAL.toLowerCase()} in chat.`
        );
      }
    }
  };

  const handleOpenClarityTab = () => {
    const clarityTab = tabs.find((t) => t.pillar === 'clarity');
    if (clarityTab) {
      activateTab(clarityTab);
      setComposerFocusTrigger((n) => n + 1);
      return;
    }
    if (tabs.length >= MAX_ACTIVE_TABS) {
      setErrorBanner(`Up to ${MAX_ACTIVE_TABS} active tabs can be open at once. Close a tab to open Clarity.`);
      return;
    }
    const newClarity: ActiveChatTab = {
      tabId: createUniqueTabId('clarity'),
      pillar: 'clarity',
      conversationId: null,
      label: 'Clarity',
      isCore: false,
    };
    snapshotActiveTabState(activeTabId);
    setTabs((prev) => [...prev, newClarity]);
    activateTab(newClarity, { skipSnapshot: true });
    setPendingMemory(false);
    setComposerFocusTrigger((n) => n + 1);
  };

  const handleResetClarity = () => {
    const clarityTab = tabs.find((t) => t.pillar === 'clarity');
    if (!clarityTab) {
      handleOpenClarityTab();
      return;
    }
    if (clarityTab.conversationId) {
      void syncTabPinBackend(clarityTab.conversationId, false);
    }
    const freshClarity: ActiveChatTab = {
      ...clarityTab,
      conversationId: null,
      label: 'Clarity',
    };
    delete tabCacheRef.current[clarityTab.tabId];
    setTabs((prev) => prev.map((t) => (t.tabId === clarityTab.tabId ? freshClarity : t)));
    activateTab(freshClarity, { skipSnapshot: true });
    setPendingMemory(false);
    setComposerFocusTrigger((n) => n + 1);
  };

  const handleOpenExistingConversationAsTab = (conv: ConversationRecord) => {
    const enriched = enrichConversationWithLocalMeta(conv);
    const existingTab = tabs.find((t) => t.conversationId === enriched.id);
    if (existingTab) {
      activateTab(existingTab);
      return;
    }

    const pillar: ChatPillar =
      enriched.pillar || (enriched.companion_persona_json ? 'companion' : 'council');
    const emptyMatching = tabs.find((t) => t.pillar === pillar && !t.conversationId);
    const nextLabel = deriveTabLabelForConversation(enriched, profiles);

    if (emptyMatching) {
      const bound: ActiveChatTab = {
        ...emptyMatching,
        conversationId: enriched.id,
        label: nextLabel,
      };
      snapshotActiveTabState(activeTabId);
      setTabs((prev) => prev.map((t) => (t.tabId === emptyMatching.tabId ? bound : t)));
      void syncTabPinBackend(enriched.id, true);
      activateTab(bound, { skipSnapshot: true, forceReload: true });
      return;
    }

    if (tabs.length >= MAX_ACTIVE_TABS) {
      setErrorBanner(
        `Up to ${MAX_ACTIVE_TABS} active tabs can stay open at once. Close or unpin a tab to pin another.`
      );
      return;
    }

    const newTab: ActiveChatTab = {
      tabId: createUniqueTabId(`conv-${enriched.id.slice(0, 8)}`),
      pillar,
      conversationId: enriched.id,
      label: nextLabel,
      isCore: false,
    };
    snapshotActiveTabState(activeTabId);
    setTabs((prev) => {
      const next = [...prev, newTab];
      void syncTabPinBackend(enriched.id, true, prev.length);
      return next;
    });
    activateTab(newTab, { skipSnapshot: true, forceReload: true });
  };

  const handleToggleActiveTabFromSidebar = (conv: ConversationRecord) => {
    const existingTab = tabs.find((t) => t.conversationId === conv.id);
    if (existingTab) {
      void syncTabPinBackend(conv.id, false);
      if (tabs.length > 1) {
        handleCloseTab(existingTab.tabId);
      } else {
        const defaultLabel =
          existingTab.pillar === 'companion'
            ? COMPANION_LABEL_SINGULAR
            : existingTab.pillar === 'clarity'
            ? 'Clarity'
            : defaultCouncilMode === 'western'
            ? 'Western Astrologer'
            : 'Vedic Astrologer';
        const cleared: ActiveChatTab = {
          ...existingTab,
          conversationId: null,
          label: defaultLabel,
        };
        delete tabCacheRef.current[existingTab.tabId];
        setTabs((prev) =>
          prev.map((t) => (t.tabId === existingTab.tabId ? cleared : t))
        );
        if (activeTabId === existingTab.tabId) {
          activateTab(cleared, { skipSnapshot: true });
        }
      }
      return;
    }

    handleOpenExistingConversationAsTab(conv);
  };

  const handleSelectSidebarConversation = (convId: string) => {
    const existingTab = tabs.find((t) => t.conversationId === convId);
    if (existingTab) {
      activateTab(existingTab);
      return;
    }

    const conv = conversations.find((c) => c.id === convId);
    const pillar: ChatPillar = conv
      ? conv.pillar || (conv.companion_persona_json ? 'companion' : 'council')
      : 'council';

    const emptyMatching = tabs.find((t) => t.pillar === pillar && !t.conversationId);
    const targetTab = emptyMatching || tabs.find((t) => t.pillar === pillar);
    const nextLabel = conv ? deriveTabLabelForConversation(conv, profiles) : 'Vedic Astrologer';

    if (targetTab) {
      const updatedTab: ActiveChatTab = {
        ...targetTab,
        conversationId: convId,
        label: nextLabel,
      };
      snapshotActiveTabState(activeTabId);
      setTabs((prev) => prev.map((t) => (t.tabId === targetTab.tabId ? updatedTab : t)));
      activateTab(updatedTab, { skipSnapshot: true, forceReload: true });
    } else if (tabs.length < MAX_ACTIVE_TABS) {
      const newTab: ActiveChatTab = {
        tabId: createUniqueTabId(`conv-${convId.slice(0, 8)}`),
        pillar,
        conversationId: convId,
        label: nextLabel,
        isCore: false,
      };
      snapshotActiveTabState(activeTabId);
      setTabs((prev) => [...prev, newTab]);
      activateTab(newTab, { skipSnapshot: true, forceReload: true });
    } else {
      const fallbackTab = tabs[0] || DEFAULT_CORE_TABS[0];
      const updatedTab: ActiveChatTab = {
        ...fallbackTab,
        pillar,
        conversationId: convId,
        label: nextLabel,
      };
      snapshotActiveTabState(activeTabId);
      setTabs((prev) => prev.map((t) => (t.tabId === fallbackTab.tabId ? updatedTab : t)));
      activateTab(updatedTab, { skipSnapshot: true, forceReload: true });
    }

    if (!embeddedPreview && isWorkspaceVisibleRef.current && pillar === 'council') {
      navigate(`/app/chat/${convId}`, { replace: true });
    }
  };

  const activateStartedCompanionThread = useCallback(
    async (
      startedConv: ConversationRecord,
      displayName: string,
      companionSlug: string | null,
      openingMsg: ChatMessageRecord | null,
      resumed: boolean,
      targetTabId?: string
    ) => {
      const destTabId = targetTabId || activeTabId;
      setConversations((prev) => [startedConv, ...prev.filter((c) => c.id !== startedConv.id)]);
      setActiveConversation(startedConv);

      if (resumed) {
        await loadConversationMessages(startedConv.id);
      } else {
        setMessages(openingMsg ? [openingMsg] : []);
        setHasMoreMessages(false);
        setAskLaterItems([]);
        setReplyTarget(null);
        setPendingTechnicalDirective(null);
      }

      delete tabCacheRef.current[destTabId];
      setTabs((prev) =>
        prev.map((t) =>
          t.tabId === destTabId
            ? {
                ...t,
                pillar: 'companion',
                conversationId: startedConv.id,
                companionSlug,
                label: displayName,
                customLabel: false,
              }
            : t
        )
      );
      if (destTabId !== activeTabId) {
        setActiveTabId(destTabId);
      }
      if (!embeddedPreview && isWorkspaceVisibleRef.current && routeConversationId) {
        navigate(`/app/chat/${encodeURIComponent(startedConv.id)}`, { replace: true });
      }
      setComposerFocusTrigger((n) => n + 1);
      void loadCompanionCatalog();
      void loadSharedReadingNotes(startedConv.profile_id || null);
    },
    [
      activeTabId,
      embeddedPreview,
      loadCompanionCatalog,
      loadConversationMessages,
      loadSharedReadingNotes,
      navigate,
      routeConversationId,
    ]
  );

  const handleStartWithCompanion = async (
    persona: CompanionPersona,
    options?: { forceNew?: boolean; profileId?: string | null }
  ) => {
    setErrorBanner(null);

    if (isPreviewMode) {
      const previewId = `preview-comp-${Date.now()}`;
      const nowIso = new Date().toISOString();
      const previewConv: ConversationRecord = {
        id: previewId,
        user_id: 'preview-user',
        profile_id: options?.profileId ?? null,
        linked_report_id: null,
        title: `${persona.name} · ${persona.role_label}`,
        mode_type: 'reading',
        pillar: 'companion',
        is_active_tab: true,
        companion_type: persona.companion_type,
        companion_slug: persona.slug || null,
        companion_chat_mode: 'natural',
        companion_persona_json: persona,
        is_bookmarked: false,
        use_full_profile_memory: true,
        total_word_count: persona.opening_message.split(/\s+/).length,
        created_at: nowIso,
        updated_at: nowIso,
      };
      const openingMsg: ChatMessageRecord = {
        id: `preview-msg-open-${Date.now()}`,
        conversation_id: previewId,
        role: 'assistant',
        content: persona.opening_message,
        expert_used: 'companion',
        mode_used: persona.companion_type,
        output_format_used: null,
        language_used: languageSlug,
        is_starred: false,
        excluded_from_context: false,
        render_style: persona.chat_style || 'chat_bubbles',
        word_count: persona.opening_message.split(/\s+/).length,
        parent_message_id: null,
        followups_json: [],
        created_at: nowIso,
      };
      previewConvStoreRef.current[previewId] = previewConv;
      previewMsgStoreRef.current[previewId] = [openingMsg];
      await activateStartedCompanionThread(
        previewConv,
        persona.name,
        persona.slug || null,
        openingMsg,
        false
      );
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      throw new Error(
        `Please sign in to start chatting with a ${COMPANION_LABEL_SINGULAR.toLowerCase()}.`
      );
    }

    const res = await fetch('/api/chat/companions/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        companionSlug: persona.slug || undefined,
        persona,
        forceNew: options?.forceNew,
        profileId: options?.profileId ?? undefined,
        clientLocalHour: new Date().getHours(),
        pinAsTab: true,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.conversation) {
      throw new Error(
        data.error || `Could not start ${COMPANION_LABEL_SINGULAR.toLowerCase()} conversation.`
      );
    }

    const rawConv = data.conversation as ConversationRecord;
    const resolvedSlug = rawConv.companion_slug || persona.slug || null;
    saveLocalConvMeta(rawConv.id, {
      pillar: 'companion',
      companion_type: persona.companion_type,
      companion_slug: resolvedSlug,
      companion_chat_mode: rawConv.companion_chat_mode || 'natural',
      companion_persona_json: rawConv.companion_persona_json || persona,
    });
    const startedConv: ConversationRecord = {
      ...rawConv,
      pillar: 'companion',
      is_active_tab: true,
      companion_type: rawConv.companion_type || persona.companion_type,
      companion_slug: resolvedSlug,
      companion_chat_mode: rawConv.companion_chat_mode || 'natural',
      companion_persona_json: rawConv.companion_persona_json || persona,
    };
    const openingMsg = (data.openingMessage || null) as ChatMessageRecord | null;
    await activateStartedCompanionThread(
      startedConv,
      persona.name,
      resolvedSlug,
      openingMsg,
      Boolean(data.resumed)
    );
  };

  const handleStartPresetCompanion = async (
    card: PublicCompanionCard,
    options?: {
      forceNew?: boolean;
      handoffNote?: string;
      fromName?: string;
      targetTabId?: string;
      profileId?: string | null;
      handoffFullContext?: string;
      handoffTitle?: string;
      handoffExpertLabel?: string;
      handoffExpertSlug?: string | null;
      handoffMessageId?: string | null;
      handoffConversationId?: string | null;
      handoffAstrologyMode?: AstrologyMode | null;
      rememberReadingNote?: boolean;
    }
  ) => {
    setErrorBanner(null);

    if (isPreviewMode) {
      if (!options?.forceNew && !options?.handoffNote && card.last_conversation_id) {
        const existing =
          previewConvStoreRef.current[card.last_conversation_id] ||
          PREVIEW_CONVERSATIONS.find((c) => c.id === card.last_conversation_id);
        if (existing) {
          handleSelectSidebarConversation(existing.id);
          return;
        }
      }

      const previewId = `preview-preset-${card.slug}-${Date.now()}`;
      const nowIso = new Date().toISOString();
      const openingText = options?.handoffNote
        ? `Hey — ${options.fromName ? `${options.fromName} mentioned you wanted to talk through this: ` : ''}${options.handoffNote}${
            card.chat_style === 'chat_bubbles' ? ' [[BUBBLE]] ' : '\n\n'
          }No need to repeat your whole story. Where would you like to pick up?`
        : card.tagline
        ? `Hey — glad you stopped by. ${card.tagline}`
        : `Hey, I'm ${card.name}. Good to have you here.`;
      const previewPersona: CompanionPersona = {
        id: card.id,
        slug: card.slug,
        name: card.name,
        age: card.age,
        display_age_publicly: card.display_age_publicly,
        gender: card.sex,
        companion_type: 'friend',
        role_label: card.primary_expertise,
        background: card.full_bio,
        tagline: card.tagline,
        bio: card.short_bio,
        conversation_style: '',
        opening_message: openingText,
        system_prompt: '',
        avatar_url: card.avatar_url,
        monogram_palette: card.monogram_palette,
        ...(card.appearance ? { appearance: card.appearance } : {}),
        chat_style: card.chat_style,
        skill_level: card.skill_level,
        tts_voice_profile: card.tts_voice_profile,
        supports_listening_cue: card.supports_listening_cue,
      };
      const previewConv: ConversationRecord = {
        id: previewId,
        user_id: 'preview-user',
        profile_id: options?.profileId ?? null,
        linked_report_id: null,
        title: card.name,
        mode_type: 'reading',
        pillar: 'companion',
        is_active_tab: true,
        companion_type: 'friend',
        companion_slug: card.slug,
        companion_chat_mode: 'natural',
        companion_persona_json: previewPersona,
        is_bookmarked: false,
        use_full_profile_memory: true,
        total_word_count: openingText.split(/\s+/).length,
        created_at: nowIso,
        updated_at: nowIso,
      };
      const openingMsg: ChatMessageRecord = {
        id: `preview-msg-preset-${Date.now()}`,
        conversation_id: previewId,
        role: 'assistant',
        content: openingText,
        expert_used: 'companion',
        mode_used: card.slug,
        output_format_used: null,
        language_used: languageSlug,
        is_starred: false,
        excluded_from_context: false,
        render_style: card.chat_style,
        word_count: openingText.split(/\s+/).length,
        parent_message_id: null,
        followups_json: [],
        created_at: nowIso,
      };
      previewConvStoreRef.current[previewId] = previewConv;
      previewMsgStoreRef.current[previewId] = [openingMsg];
      if (options?.handoffFullContext && options?.rememberReadingNote !== false) {
        const previewNote: SharedReadingNoteRecord = {
          id: `preview-rn-${Date.now()}`,
          title: options.handoffTitle || 'Council Reading Note',
          summary: options.handoffFullContext,
          expert_slug: options.handoffExpertSlug || null,
          expert_label: options.handoffExpertLabel || options.fromName || 'Astrology Council',
          astrology_mode: options.handoffAstrologyMode || null,
          profile_id: options.profileId ?? null,
          profile_label:
            options.profileId
              ? profiles.find((p) => p.id === options.profileId)?.name || null
              : null,
          conversation_id: options.handoffConversationId || null,
          message_id: options.handoffMessageId || null,
          created_at: nowIso,
          origin: 'shared_handoff',
        };
        setSharedReadingNotes((prev) => [previewNote, ...prev].slice(0, 15));
      }
      setCompanionCatalog((prev) =>
        prev.map((c) =>
          c.slug === card.slug
            ? { ...c, last_conversation_id: previewId, thread_count: (c.thread_count || 0) + 1 }
            : c
        )
      );
      await activateStartedCompanionThread(
        previewConv,
        card.name,
        card.slug,
        openingMsg,
        false,
        options?.targetTabId
      );
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      setErrorBanner(
        `Please sign in to chat with a ${COMPANION_LABEL_SINGULAR.toLowerCase()}.`
      );
      return;
    }

    const res = await fetch('/api/chat/companions/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        companionSlug: card.slug,
        forceNew: options?.forceNew,
        profileId: options?.profileId ?? undefined,
        handoffNote: options?.handoffNote,
        handoffFromName: options?.fromName,
        handoffFullContext: options?.handoffFullContext,
        handoffTitle: options?.handoffTitle,
        handoffExpertLabel: options?.handoffExpertLabel,
        handoffExpertSlug: options?.handoffExpertSlug,
        handoffMessageId: options?.handoffMessageId,
        handoffConversationId: options?.handoffConversationId,
        handoffAstrologyMode: options?.handoffAstrologyMode,
        rememberReadingNote: options?.rememberReadingNote,
        clientLocalHour: new Date().getHours(),
        pinAsTab: true,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.conversation) {
      setErrorBanner(data.error || `Could not open ${card.name} right now.`);
      return;
    }

    const rawConv = data.conversation as ConversationRecord;
    const personaForMeta: CompanionPersona = rawConv.companion_persona_json || {
      id: card.id,
      slug: card.slug,
      name: card.name,
      age: card.age,
      display_age_publicly: card.display_age_publicly,
      gender: card.sex,
      companion_type: 'friend',
      role_label: card.primary_expertise,
      background: card.full_bio,
      tagline: card.tagline,
      bio: card.short_bio,
      conversation_style: '',
      opening_message: '',
      system_prompt: '',
      avatar_url: card.avatar_url,
      monogram_palette: card.monogram_palette,
      ...(card.appearance ? { appearance: card.appearance } : {}),
      chat_style: card.chat_style,
      skill_level: card.skill_level,
      tts_voice_profile: card.tts_voice_profile,
      supports_listening_cue: card.supports_listening_cue,
    };

    saveLocalConvMeta(rawConv.id, {
      pillar: 'companion',
      companion_type: rawConv.companion_type || 'friend',
      companion_slug: card.slug,
      companion_chat_mode: rawConv.companion_chat_mode || 'natural',
      companion_persona_json: personaForMeta,
    });

    const startedConv: ConversationRecord = {
      ...rawConv,
      pillar: 'companion',
      is_active_tab: true,
      companion_slug: rawConv.companion_slug || card.slug,
      companion_chat_mode: rawConv.companion_chat_mode || 'natural',
      companion_persona_json: personaForMeta,
    };

    if (data.companionCard && typeof data.companionCard === 'object') {
      const freshCard = data.companionCard as PublicCompanionCard;
      setCompanionCatalog((prev) =>
        prev.some((c) => c.slug === freshCard.slug)
          ? prev.map((c) => (c.slug === freshCard.slug ? { ...c, ...freshCard } : c))
          : [...prev, freshCard]
      );
    }

    const openingRaw = (data.openingMessage || null) as ChatMessageRecord | null;
    const effectiveCardStyle = (data.companionCard as PublicCompanionCard | undefined)?.chat_style || card.chat_style;
    const openingMsg = openingRaw
      ? { ...openingRaw, render_style: openingRaw.render_style || effectiveCardStyle }
      : null;

    await activateStartedCompanionThread(
      startedConv,
      card.name,
      card.slug,
      openingMsg,
      Boolean(data.resumed),
      options?.targetTabId
    );
  };

  const handleReplaceTabWithPresetCompanion = (
    targetTabId: string,
    card: PublicCompanionCard
  ) => {
    const existingTab = tabs.find(
      (t) =>
        t.pillar === 'companion' &&
        ((card.last_conversation_id && t.conversationId === card.last_conversation_id) ||
          (t.companionSlug && t.companionSlug.toLowerCase() === card.slug.toLowerCase() && t.conversationId))
    );
    if (existingTab) {
      if (existingTab.tabId !== targetTabId && tabs.length > 1) {
        const target = tabs.find((t) => t.tabId === targetTabId);
        if (target && !target.conversationId) {
          delete tabCacheRef.current[targetTabId];
          setTabs((prev) => prev.filter((t) => t.tabId !== targetTabId));
        }
      }
      activateTab(existingTab, { skipSnapshot: activeTabId === targetTabId });
      return;
    }

    if (targetTabId !== activeTabId) {
      const targetTab = tabs.find((t) => t.tabId === targetTabId);
      if (targetTab) {
        activateTab(targetTab);
      }
    }
    void handleStartPresetCompanion(card, { targetTabId });
  };

  const handleStartCustomBySlug = async (
    slug: string,
    persona: CompanionPersona,
    options?: { forceNew?: boolean; profileId?: string | null }
  ) => {
    setErrorBanner(null);

    if (isPreviewMode) {
      await handleStartWithCompanion({ ...persona, slug }, options);
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      setErrorBanner(
        `Please sign in to open this ${COMPANION_LABEL_SINGULAR.toLowerCase()}.`
      );
      return;
    }

    const res = await fetch('/api/chat/companions/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        companionSlug: slug,
        persona: { ...persona, slug },
        forceNew: options?.forceNew,
        profileId: options?.profileId ?? undefined,
        clientLocalHour: new Date().getHours(),
        pinAsTab: true,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.conversation) {
      setErrorBanner(data.error || `Could not open ${persona.name} right now.`);
      return;
    }

    const rawConv = data.conversation as ConversationRecord;
    const mergedPersona = rawConv.companion_persona_json || { ...persona, slug };
    saveLocalConvMeta(rawConv.id, {
      pillar: 'companion',
      companion_type: mergedPersona.companion_type,
      companion_slug: slug,
      companion_chat_mode: rawConv.companion_chat_mode || 'natural',
      companion_persona_json: mergedPersona,
    });
    const startedConv: ConversationRecord = {
      ...rawConv,
      pillar: 'companion',
      is_active_tab: true,
      companion_slug: rawConv.companion_slug || slug,
      companion_chat_mode: rawConv.companion_chat_mode || 'natural',
      companion_persona_json: mergedPersona,
    };
    const openingMsg = (data.openingMessage || null) as ChatMessageRecord | null;

    await activateStartedCompanionThread(
      startedConv,
      persona.name,
      slug,
      openingMsg,
      Boolean(data.resumed)
    );
  };


  const defaultYouProfile = useMemo(
    () => profiles.find((p) => p.is_default) || profiles[0] || null,
    [profiles]
  );

  const companionFocusedProfile = useMemo(() => {
    if (activeConversation?.profile_id) {
      return (
        profiles.find((p) => p.id === activeConversation.profile_id) || defaultYouProfile
      );
    }
    return defaultYouProfile;
  }, [activeConversation?.profile_id, profiles, defaultYouProfile]);

  const handleSwitchCompanionChart = async (nextProfileId: string | null) => {
    if (!activeConversation) return;
    setShowCompanionChartMenu(false);
    if ((activeConversation.profile_id || null) === nextProfileId) return;

    const isEstablished =
      messages.length > 0 ||
      isStreaming ||
      Boolean(activeConversation.linked_report_id) ||
      activeConversation.mode_type === 'report_followup' ||
      Number(activeConversation.total_word_count || 0) > 0;

    // Never silently mutate an established conversation's chart context —
    // open a separate conversation with the same companion and chosen chart.
    const startFreshWithChart = async () => {
      if (activeCompanionCard) {
        await handleStartPresetCompanion(activeCompanionCard, {
          forceNew: true,
          profileId: nextProfileId,
        });
        return;
      }
      if (activeCompanionPersona?.slug) {
        await handleStartCustomBySlug(activeCompanionPersona.slug, activeCompanionPersona, {
          forceNew: true,
          profileId: nextProfileId,
        });
        return;
      }
      if (activeCompanionPersona) {
        await handleStartWithCompanion(activeCompanionPersona, {
          forceNew: true,
          profileId: nextProfileId,
        });
      }
    };

    if (isEstablished) {
      await startFreshWithChart();
      return;
    }

    const targetId = activeConversation.id;
    if (isPreviewMode) {
      setActiveConversation((prev) =>
        prev && prev.id === targetId ? { ...prev, profile_id: nextProfileId } : prev
      );
      setConversations((prev) =>
        prev.map((c) => (c.id === targetId ? { ...c, profile_id: nextProfileId } : c))
      );
      const cached = tabCacheRef.current[activeTabId];
      if (cached?.conversation && cached.conversation.id === targetId) {
        tabCacheRef.current[activeTabId] = {
          ...cached,
          conversation: { ...cached.conversation, profile_id: nextProfileId },
        };
      }
      const stored = previewConvStoreRef.current[targetId];
      if (stored) {
        previewConvStoreRef.current[targetId] = { ...stored, profile_id: nextProfileId };
      }
      return;
    }

    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(`/api/chat/conversations/${targetId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ profile_id: nextProfileId }),
      });

      if (res.status === 409) {
        // Server enforces chart immutability (e.g. race with first message); preserve original and open a new chat
        await startFreshWithChart();
        return;
      }

      if (res.ok) {
        setActiveConversation((prev) =>
          prev && prev.id === targetId ? { ...prev, profile_id: nextProfileId } : prev
        );
        setConversations((prev) =>
          prev.map((c) => (c.id === targetId ? { ...c, profile_id: nextProfileId } : c))
        );
        const cached = tabCacheRef.current[activeTabId];
        if (cached?.conversation && cached.conversation.id === targetId) {
          tabCacheRef.current[activeTabId] = {
            ...cached,
            conversation: { ...cached.conversation, profile_id: nextProfileId },
          };
        }
      }
    } catch {
      setErrorBanner('Could not switch chart right now. Please try again.');
    }
  };

  const handleStartNewTopicWithCurrentCompanion = () => {
    if (activeCompanionCard) {
      void handleStartPresetCompanion(activeCompanionCard, { forceNew: true });
      return;
    }
    if (activeCompanionPersona?.slug) {
      void handleStartCustomBySlug(activeCompanionPersona.slug, activeCompanionPersona, {
        forceNew: true,
      });
      return;
    }
    if (activeCompanionPersona) {
      void handleStartWithCompanion(activeCompanionPersona, { forceNew: true });
    }
  };

  const handleReactToMessage = async (
    msg: ChatMessageRecord,
    nextReaction: MessageReaction | null
  ) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, reaction: nextReaction } : m))
    );
    for (const [tabKey, cached] of Object.entries(tabCacheRef.current)) {
      if (cached?.messages?.some((m) => m.id === msg.id)) {
        tabCacheRef.current[tabKey] = {
          ...cached,
          messages: cached.messages.map((m) =>
            m.id === msg.id ? { ...m, reaction: nextReaction } : m
          ),
        };
      }
    }

    if (isPreviewMode) return;
    try {
      const token = await getAccessToken();
      if (!token) return;
      await fetch(`/api/chat/messages/${msg.id}/reaction`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reaction: nextReaction }),
      });
    } catch {
      // Keep optimistic reaction state
    }
  };

  const handleSwitchToReferredCompanion = async (
    slug: string,
    options?: {
      mode: 'fresh' | 'handoff';
      handoffNote?: string;
      fromName?: string;
    }
  ) => {
    const cleanSlug = slug.trim().toLowerCase();
    if (!cleanSlug) return;
    const forceNew = options?.mode === 'fresh';
    const handoffNote = options?.mode === 'handoff' ? options.handoffNote : undefined;
    const fromName = options?.mode === 'handoff' ? options.fromName : undefined;
    const matched = companionCatalog.find((c) => c.slug.toLowerCase() === cleanSlug);
    if (matched) {
      await handleStartPresetCompanion(matched, {
        forceNew,
        handoffNote,
        fromName,
      });
      return;
    }
    if (isPreviewMode) {
      handleOpenNewCompanionSetup(null);
      return;
    }
    try {
      const token = await getAccessToken();
      if (!token) {
        setErrorBanner(
          `Please sign in to start chatting with a ${COMPANION_LABEL_SINGULAR.toLowerCase()}.`
        );
        return;
      }
      const res = await fetch('/api/chat/companions/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          companionSlug: cleanSlug,
          forceNew,
          handoffNote,
          handoffFromName: fromName,
          clientLocalHour: new Date().getHours(),
          pinAsTab: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.conversation) {
        setErrorBanner(data.error || 'This consultant is currently unavailable.');
        handleOpenNewCompanionSetup(null);
        return;
      }
      const rawConv = data.conversation as ConversationRecord;
      const persona = rawConv.companion_persona_json;
      saveLocalConvMeta(rawConv.id, {
        pillar: 'companion',
        companion_type: rawConv.companion_type || 'friend',
        companion_slug: cleanSlug,
        companion_chat_mode: rawConv.companion_chat_mode || 'natural',
        companion_persona_json: persona || null,
      });
      await activateStartedCompanionThread(
        {
          ...rawConv,
          pillar: 'companion',
          is_active_tab: true,
          companion_slug: rawConv.companion_slug || cleanSlug,
        },
        persona?.name || cleanSlug,
        cleanSlug,
        (data.openingMessage || null) as ChatMessageRecord | null,
        Boolean(data.resumed)
      );
    } catch {
      handleOpenNewCompanionSetup(null);
    }
  };

  // Complete ?pillar=companion&companion=<slug> deep-links cleanly once companionCatalog is hydrated
  useEffect(() => {
    const targetSlug = pendingSeedCompanionRef.current;
    if (!targetSlug) return;
    const forceNew = pendingSeedNewRef.current;
    if (isPreviewMode) {
      pendingSeedCompanionRef.current = null;
      pendingSeedNewRef.current = false;
      const matched = PREVIEW_PUBLIC_COMPANIONS.find(
        (c) => c.slug.toLowerCase() === targetSlug
      );
      if (matched) {
        void handleStartPresetCompanion(matched, { forceNew });
      }
      return;
    }
    if (companionCatalog.length === 0) return;
    pendingSeedCompanionRef.current = null;
    pendingSeedNewRef.current = false;
    void handleSwitchToReferredCompanion(targetSlug, forceNew ? { mode: 'fresh' } : undefined);
  }, [companionCatalog, isPreviewMode]);

  // Handle matched custom persona or onboarding profile handoff via navigation state
  useEffect(() => {
    if (embeddedPreview || !isWorkspaceVisible) return;
    const navState = location.state as
      | {
          startCompanionPersona?: CompanionPersona;
          forceNew?: boolean;
          selectedProfileId?: string;
          councilHandoff?: CouncilHandoffConfirmPayload;
        }
      | null;
    if (navState?.councilHandoff) {
      const payload = navState.councilHandoff;
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
      let destTabId =
        tabs.find((t) => t.pillar === 'companion' && t.companionSlug === payload.card.slug)
          ?.tabId ||
        tabs.find((t) => t.pillar === 'companion' && !t.conversationId)?.tabId ||
        tabs.find((t) => t.pillar === 'companion')?.tabId;
      if (!destTabId && tabs.length < MAX_ACTIVE_TABS) {
        const newCompTab: ActiveChatTab = {
          tabId: createUniqueTabId('companion'),
          pillar: 'companion',
          conversationId: null,
          companionSlug: payload.card.slug,
          label: payload.card.name,
          isCore: false,
        };
        setTabs((prev) => (prev.length < MAX_ACTIVE_TABS ? [...prev, newCompTab] : prev));
        destTabId = newCompTab.tabId;
      }
      void handleStartPresetCompanion(payload.card, {
        forceNew: true,
        targetTabId: destTabId,
        profileId: payload.source.profileId ?? null,
        handoffNote: payload.handoffNote,
        fromName: payload.source.expertLabel,
        handoffFullContext: payload.fullContext,
        handoffTitle: payload.title,
        handoffExpertLabel: payload.source.expertLabel,
        handoffExpertSlug: payload.source.expertSlug ?? null,
        handoffMessageId: payload.source.messageId ?? null,
        handoffConversationId: payload.source.conversationId ?? null,
        handoffAstrologyMode: payload.source.astrologyMode ?? null,
        rememberReadingNote: payload.rememberReadingNote,
      });
      return;
    }
    if (navState?.selectedProfileId && !navState.startCompanionPersona) {
      setPendingProfileId(navState.selectedProfileId);
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
      return;
    }
    const incomingPersona = navState?.startCompanionPersona;
    if (!incomingPersona) return;

    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });

    const existingComp = tabs.find((t) => t.pillar === 'companion' && !t.conversationId);
    if (existingComp) {
      activateTab(existingComp, { skipSnapshot: true });
    } else if (tabs.length < MAX_ACTIVE_TABS) {
      const newTab: ActiveChatTab = {
        tabId: createUniqueTabId('companion'),
        pillar: 'companion',
        conversationId: null,
        label: incomingPersona.name || COMPANION_LABEL_SINGULAR,
        isCore: false,
      };
      setTabs((prev) => [...prev, newTab]);
      setActiveTabId(newTab.tabId);
    }

    void handleStartWithCompanion(incomingPersona, { forceNew: navState?.forceNew });
  }, [embeddedPreview, isWorkspaceVisible, location.state, location.pathname, location.search, navigate]);

  const handleToggleBookmark = async (conv: ConversationRecord) => {
    if (bookmarkInFlightRef.current.has(conv.id)) return;
    const prevVal = Boolean(conv.is_bookmarked);
    const nextVal = !prevVal;

    setConversations((prev) =>
      prev.map((c) => (c.id === conv.id ? { ...c, is_bookmarked: nextVal } : c))
    );
    if (activeConversation?.id === conv.id) {
      setActiveConversation((prev) =>
        prev ? { ...prev, is_bookmarked: nextVal } : prev
      );
    }

    if (isPreviewMode) {
      if (previewConvStoreRef.current[conv.id]) {
        previewConvStoreRef.current[conv.id] = {
          ...previewConvStoreRef.current[conv.id],
          is_bookmarked: nextVal,
        };
      }
      return;
    }

    const revert = () => {
      setConversations((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, is_bookmarked: prevVal } : c))
      );
      setActiveConversation((prev) =>
        prev && prev.id === conv.id ? { ...prev, is_bookmarked: prevVal } : prev
      );
    };

    bookmarkInFlightRef.current.add(conv.id);
    try {
      const token = await getAccessToken();
      if (!token) {
        revert();
        setErrorBanner('Session expired. Could not update bookmark.');
        return;
      }
      const res = await fetch(`/api/chat/conversations/${conv.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_bookmarked: nextVal }),
      });
      if (!res.ok) {
        revert();
        const errData = await res.json().catch(() => ({}));
        setErrorBanner(errData.error || 'Could not update bookmark.');
      }
    } catch {
      revert();
      setErrorBanner('Network error while updating bookmark.');
    } finally {
      bookmarkInFlightRef.current.delete(conv.id);
    }
  };

  const handleDeleteConversation = async (convId: string) => {
    setErrorBanner(null);

    if (isPreviewMode) {
      delete previewConvStoreRef.current[convId];
      delete previewMsgStoreRef.current[convId];
    } else {
      const token = await getAccessToken();
      if (!token) {
        setErrorBanner('Please sign in again to delete this chat.');
        return;
      }
      try {
        const res = await fetch(`/api/chat/conversations/${convId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setErrorBanner(errData.error || 'Could not delete this chat. Please try again.');
          return;
        }
      } catch {
        setErrorBanner('Network error while deleting chat. Please try again.');
        return;
      }
    }

    // Abort if currently streaming on a tab linked to this conversation
    if (
      streamingTabId &&
      tabs.some((t) => t.tabId === streamingTabId && t.conversationId === convId)
    ) {
      abortControllerRef.current?.abort();
    }

    // Clear tab cache entries holding this conversation
    for (const [tabKey, cached] of Object.entries(tabCacheRef.current)) {
      if (cached?.conversation?.id === convId) {
        delete tabCacheRef.current[tabKey];
      }
    }

    setConversations((prev) => prev.filter((c) => c.id !== convId));

    const remainingTabs = tabs.filter((t) => t.conversationId !== convId);
    const activeWasDeleted = tabs.some(
      (t) => t.tabId === activeTabId && t.conversationId === convId
    );

    if (remainingTabs.length > 0) {
      setTabs(remainingTabs);
      if (activeWasDeleted) {
        const fallbackTab = remainingTabs[0];
        activateTab(fallbackTab, { skipSnapshot: true });
      }
    } else {
      const first = tabs[0] || DEFAULT_CORE_TABS[0];
      const resetTab: ActiveChatTab = {
        ...first,
        conversationId: null,
        label:
          first.pillar === 'companion'
            ? COMPANION_LABEL_SINGULAR
            : first.pillar === 'clarity'
            ? 'Clarity'
            : defaultCouncilMode === 'western'
            ? 'Western Astrologer'
            : 'Vedic Astrologer',
      };
      delete tabCacheRef.current[resetTab.tabId];
      setTabs([resetTab]);
      activateTab(resetTab, { skipSnapshot: true });
    }

    if (activeConversation?.id === convId) {
      setActiveConversation(null);
      setMessages([]);
      setAskLaterItems([]);
      setHasMoreMessages(false);
    }

    if (!embeddedPreview && isWorkspaceVisibleRef.current && routeConversationId === convId) {
      navigate('/app/chat', { replace: true });
    }
  };

  const handleSwitchProfileBeforeStart = async (nextProfileId: string | null) => {
    if (isThreadLocked) return;
    if (!activeConversation) {
      await handleCreateConversation(nextProfileId, 'reading');
      return;
    }

    const token = await getAccessToken();
    if (!token) return;
    const targetProf = nextProfileId
      ? profiles.find((p) => p.id === nextProfileId) || null
      : null;
    const shouldUpdateTitle = isAutoGeneratedCouncilTitleClient(
      activeConversation.title,
      catalog
    );
    const nextTitle = shouldUpdateTitle
      ? buildClientCouncilTitle(targetProf, expertSlug, catalog)
      : undefined;

    const res = await fetch(`/api/chat/conversations/${activeConversation.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        profile_id: nextProfileId,
        ...(nextTitle ? { title: nextTitle } : {}),
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const updated = data.conversation as ConversationRecord;
      setActiveConversation(updated);
      if (nextTitle) {
        setTabs((prev) =>
          prev.map((t) =>
            t.conversationId === updated.id && !t.customLabel
              ? { ...t, label: nextTitle }
              : t
          )
        );
      }
      await loadConversations();
    }
  };

  const effectiveMemory = activeConversation
    ? activeConversation.use_full_profile_memory
    : pendingMemory;

  const handleToggleMemory = async () => {
    if (!activeConversation) {
      setPendingMemory((prev) => !prev);
      return;
    }
    const convId = activeConversation.id;
    const prevVal = Boolean(activeConversation.use_full_profile_memory);
    const nextVal = !prevVal;

    if (isPreviewMode) {
      setActiveConversation((prev) =>
        prev && prev.id === convId ? { ...prev, use_full_profile_memory: nextVal } : prev
      );
      if (previewConvStoreRef.current[convId]) {
        previewConvStoreRef.current[convId] = {
          ...previewConvStoreRef.current[convId],
          use_full_profile_memory: nextVal,
        };
      }
      return;
    }

    if (memoryInFlightRef.current) return;

    setActiveConversation((prev) =>
      prev && prev.id === convId ? { ...prev, use_full_profile_memory: nextVal } : prev
    );

    const revert = () => {
      setActiveConversation((prev) =>
        prev && prev.id === convId ? { ...prev, use_full_profile_memory: prevVal } : prev
      );
    };

    memoryInFlightRef.current = true;
    try {
      const token = await getAccessToken();
      if (!token) {
        revert();
        setErrorBanner('Session expired. Could not update memory setting.');
        return;
      }
      const res = await fetch(`/api/chat/conversations/${convId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ use_full_profile_memory: nextVal }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.conversation) {
          setActiveConversation((prev) =>
            prev && prev.id === convId ? data.conversation : prev
          );
        }
      } else {
        revert();
        const errData = await res.json().catch(() => ({}));
        setErrorBanner(errData.error || 'Could not update memory setting.');
      }
    } catch {
      revert();
      setErrorBanner('Network error while updating memory setting.');
    } finally {
      memoryInFlightRef.current = false;
    }
  };

  const handleNewChat = () => {
    setErrorBanner(null);
    setFailedTurn(null);
    if (isPreviewMode) {
      setErrorBanner('This is a preview, login to start a new consultation');
      return;
    }
    if (activePillar === 'companion') {
      handleOpenNewCompanionSetup(null);
      return;
    }
    if (activePillar === 'clarity') {
      handleResetClarity();
      return;
    }
    seededExpertRef.current = false;
    setActiveConversation(null);
    setAskLaterItems([]);
    setPendingProfileId(null);
    setPendingMemory(true);
    setGeneralReadyMode(false);
    setPendingProfileConfirm(null);
    setInlineChartCreation(null);
    setMessages([]);
    setReplyTarget(null);
    setDraftText('');
    setPendingTechnicalDirective(null);
    setSeededEntityContext(null);
    setExtraProfileIds([]);
    setAttachments([]);
    const freshExpert =
      expertSlug === 'learn_astrology'
        ? defaultCouncilMode === 'western'
          ? 'western_astrologer'
          : DEFAULT_COUNCIL_EXPERT_SLUG
        : expertSlug;
    if (expertSlug === 'learn_astrology') {
      seededExpertRef.current = false;
      setExpertSlug(freshExpert);
    }
    const freshGuideName =
      catalog?.experts.find((e) => e.slug === freshExpert)?.displayName ||
      (defaultCouncilMode === 'western' ? 'Western Astrologer' : 'Vedic Astrologer');
    setTabs((prev) =>
      prev.map((t) =>
        t.tabId === activeTabId
          ? {
              ...t,
              conversationId: null,
              expertSlug: freshExpert,
              label: freshGuideName,
              customLabel: false,
            }
          : t
      )
    );
    delete tabCacheRef.current[activeTabId];
    if (!embeddedPreview && isWorkspaceVisibleRef.current) {
      navigate('/app/chat', { replace: true });
    }
  };

  const handleOpenAddChartModal = (
    initialDraft?: Partial<PendingBirthProfileDraft>,
    fromPendingChat = false
  ) => {
    if (isPreviewMode) {
      setErrorBanner('This is a preview, login to save birth charts');
      return;
    }
    setAddChartInitialValues(initialDraft);
    setEditingPendingChatDraft(fromPendingChat);
    setShowAddChartModal(true);
  };

  const handleSelectProfileFromEmpty = (profileId: string) => {
    setGeneralReadyMode(false);
    if (activeConversation && messages.length === 0) {
      void handleSwitchProfileBeforeStart(profileId);
    } else {
      setPendingProfileId(profileId);
      const selectedProf = profiles.find((p) => p.id === profileId) || null;
      const previewTitle = buildClientCouncilTitle(selectedProf, expertSlug, catalog);
      setTabs((prev) =>
        prev.map((t) =>
          t.tabId === activeTabId && t.pillar === 'council' && !t.conversationId && !t.customLabel
            ? { ...t, label: previewTitle }
            : t
        )
      );
    }
    setComposerFocusTrigger((n) => n + 1);
  };

  const handleSelectGeneralChartFromEmpty = () => {
    if (activeConversation && messages.length === 0 && activeConversation.profile_id) {
      void handleSwitchProfileBeforeStart(null);
    } else {
      setPendingProfileId(null);
      const previewTitle = buildClientCouncilTitle(null, expertSlug, catalog);
      setTabs((prev) =>
        prev.map((t) =>
          t.tabId === activeTabId && t.pillar === 'council' && !t.conversationId && !t.customLabel
            ? { ...t, label: previewTitle }
            : t
        )
      );
    }
    setGeneralReadyMode(true);
    setComposerFocusTrigger((n) => n + 1);
  };

  const pendingPartnerPromptRef = useRef<string | null>(null);

  const handleSendMessage = async (
    overrideText?: string,
    overrideConversation?: ConversationRecord,
    overrideTechnicalDirective?: string,
    vedicOptions?: {
      bypassClarification?: boolean;
      clarifiedPlaybookId?: string;
      clarifiedContextPatch?: Partial<LifeContextData>;
      overrideExtraProfileIds?: string[];
      overrideDeepAudit?: boolean;
      curatedStarter?: boolean;
      reuseUserMessageId?: string;
    }
  ) => {
    const promptToSend = (overrideText ?? draftText).trim();
    const pendingAttachments = overrideText ? [] : attachments;
    if ((!promptToSend && pendingAttachments.length === 0) || isStreaming) return;

    if (isPreviewMode) {
      setErrorBanner('This is a preview, login to start chatting');
      return;
    }

    // Phase 3: If the user types "Yes" / "Correct" / "Confirm" to the AI's birth-detail confirmation prompt,
    // immediately trigger one-step chart creation and attach to this chat!
    if (
      !overrideConversation &&
      pendingProfileConfirm &&
      pendingAttachments.length === 0 &&
      isAffirmativeReply(promptToSend)
    ) {
      if (!overrideText) setDraftText('');
      void handleConfirmPendingProfile(pendingProfileConfirm.draft);
      return;
    }

    // Clarification escape hatch: if user types "continue", "skip", "proceed", etc. right after
    // a clarification card, bypass clarification and answer the original question directly.
    if (
      !overrideConversation &&
      !overrideText &&
      !vedicOptions?.bypassClarification &&
      pendingAttachments.length === 0 &&
      /^(?:continue|skip|proceed|go ahead|just answer|answer anyway|continue without details|no details|skip details)[.!]?$/i.test(
        promptToSend
      )
    ) {
      const lastMsg = messages[messages.length - 1];
      const activeClarification =
        lastMsg?.role === 'assistant' ? lastMsg.suggestions_json?.clarification : null;
      if (activeClarification) {
        const resolvedQ =
          activeClarification.originalQuestion?.trim() ||
          findPrecedingUserMessageText(messages, lastMsg.id);
        if (resolvedQ) {
          setDraftText('');
          void handleSendMessage(resolvedQ, undefined, undefined, {
            bypassClarification: true,
          });
          return;
        }
      }
    }

    setErrorBanner(null);
    setFailedTurn(null);
    const sendPillar: ChatPillar = activePillar;
    const sendTabId = activeTabId;

    if (sendPillar === 'companion' && !overrideConversation && !activeConversation) {
      setErrorBanner('Please choose a companion first to begin chatting.');
      return;
    }

    const savedDraftOnAbort = !overrideText ? (draftText ?? promptToSend) : null;
    const savedAttachmentsOnAbort = !overrideText ? pendingAttachments : [];
    const priorPendingProfileId = pendingProfileId;
    const priorGeneralReadyMode = generalReadyMode;
    const priorTabSnapshot = tabs.find((t) => t.tabId === sendTabId) || null;
    const currentReplyTarget = replyTarget;
    const currentExtraProfiles =
      sendPillar === 'council'
        ? vedicOptions?.overrideExtraProfileIds ?? extraProfileIds
        : [];
    const directiveToSend =
      sendPillar === 'council'
        ? overrideTechnicalDirective ??
          (!overrideText ? pendingTechnicalDirective?.directive : undefined)
        : undefined;
    const savedDirectiveOnAbort = pendingTechnicalDirective;

    setGeneralReadyMode(false);
    if (!overrideText) {
      setDraftText('');
      removePersistedDraft(
        getDraftStorageKey(sendTabId, priorTabSnapshot?.conversationId),
        workspaceStorageScope
      );
      setAttachments([]);
    }
    setPendingTechnicalDirective(null);
    setReplyTarget(null);
    setPendingProfileConfirm(null);

    // Flip Send -> Stop immediately on click and render optimistic user bubble with zero delay
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const optimisticUserMsgId = !vedicOptions?.reuseUserMessageId
      ? `temp-user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      : null;
    setIsStreaming(true);
    setStreamingTabId(sendTabId);
    setStreamingText('');
    setStreamingStatus(null);
    setStreamingTimingWidgets([]);
    setStreamingTarotSpread(null);

    if (optimisticUserMsgId) {
      const optimisticMsg: ChatMessageRecord = {
        id: optimisticUserMsgId,
        conversation_id: (overrideConversation || activeConversation)?.id || 'pending',
        parent_message_id: currentReplyTarget?.id || null,
        role: 'user',
        content: promptToSend,
        word_count: promptToSend.split(/\s+/).filter(Boolean).length,
        expert_used: sendPillar === 'council' ? expertSlug : null,
        mode_used: null,
        output_format_used: null,
        language_used: languageSlug,
        is_starred: false,
        excluded_from_context: false,
        followups_json: [],
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticMsg]);
    }

    let createdConvForTurn: ConversationRecord | null = null;
    let serverUserMsgId: string | null = null;
    let hasReceivedAssistantChunk = false;
    let hasCompletedTurn = false;
    let authTokenForCleanup: string | null = null;
    let activeTargetConv: ConversationRecord | null = overrideConversation || activeConversation;
    let streamErrorMeta: {
      code?: string;
      retryable: boolean;
      failedUserMessageId?: string | null;
      creditsCharged?: number;
      creditsRefunded?: number;
      billingStatus?: 'not_charged' | 'refunded' | 'charged';
      pipelineLogId?: string | null;
    } | null = null;

    const rollbackAbortedPreReplyTurn = () => {
      if (savedDraftOnAbort !== null) {
        setDraftText(savedDraftOnAbort);
      }
      if (savedAttachmentsOnAbort.length > 0) {
        setAttachments(savedAttachmentsOnAbort);
      }
      if (savedDirectiveOnAbort) {
        setPendingTechnicalDirective(savedDirectiveOnAbort);
      }
      if (currentReplyTarget) {
        setReplyTarget(currentReplyTarget);
      }
      if (optimisticUserMsgId || serverUserMsgId) {
        const msgIdToRemove = serverUserMsgId;
        setMessages((prev) =>
          prev.filter((m) => m.id !== optimisticUserMsgId && m.id !== msgIdToRemove)
        );
        if (msgIdToRemove && authTokenForCleanup && !createdConvForTurn) {
          void fetch(`/api/chat/messages/${msgIdToRemove}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authTokenForCleanup}` },
          }).catch(() => null);
        }
      }
      if (createdConvForTurn) {
        const orphanId = createdConvForTurn.id;
        setActiveConversation(null);
        setPendingProfileId(priorPendingProfileId);
        setGeneralReadyMode(priorGeneralReadyMode);
        setMessages([]);
        setConversations((prev) => prev.filter((c) => c.id !== orphanId));
        if (priorTabSnapshot) {
          setTabs((prev) =>
            prev.map((t) =>
              t.tabId === sendTabId
                ? {
                    ...t,
                    conversationId: null,
                    label: priorTabSnapshot.label,
                    expertSlug: priorTabSnapshot.expertSlug,
                    customLabel: priorTabSnapshot.customLabel,
                  }
                : t
            )
          );
        }
        delete tabCacheRef.current[sendTabId];
        if (!embeddedPreview && isWorkspaceVisibleRef.current && sendPillar === 'council') {
          navigate('/app/chat', { replace: true });
        }
        if (authTokenForCleanup) {
          void fetch(`/api/chat/conversations/${orphanId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${authTokenForCleanup}` },
          }).catch(() => null);
        }
      }
    };

    try {
      const token = await getAccessToken();
      if (controller.signal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      if (!token) {
        rollbackAbortedPreReplyTurn();
        return;
      }
      authTokenForCleanup = token;

      if (!activeTargetConv) {
        const inferredMode =
          sendPillar === 'council' && expertSlug === 'learn_astrology'
            ? 'learn_astrology'
            : 'reading';
        const created = await handleCreateConversation(
          sendPillar === 'council' ? priorPendingProfileId : null,
          inferredMode,
          sendPillar,
          controller.signal,
          { preserveMessages: true }
        );
        if (controller.signal.aborted) {
          if (created) createdConvForTurn = created;
          throw new DOMException('Aborted', 'AbortError');
        }
        if (!created) {
          rollbackAbortedPreReplyTurn();
          return;
        }
        if (!overrideText) {
          removePersistedDraft(getDraftStorageKey(sendTabId, null), workspaceStorageScope);
          removePersistedDraft(
            getDraftStorageKey(sendTabId, created.id),
            workspaceStorageScope
          );
        }
        createdConvForTurn = created;
        activeTargetConv = created;
      }

      const targetConversation = activeTargetConv;

      const response = await fetch(`/api/chat/conversations/${targetConversation.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: promptToSend,
          pillar: sendPillar,
          companionSlug:
            sendPillar === 'companion'
              ? targetConversation.companion_slug || activeCompanionPersona?.slug || undefined
              : undefined,
          companionPersona:
            sendPillar === 'companion'
              ? targetConversation.companion_persona_json || activeCompanionPersona || undefined
              : undefined,
          clientLocalHour: new Date().getHours(),
          technicalDirective: directiveToSend || undefined,
          expert: sendPillar === 'council' ? expertSlug : undefined,
          language: languageSlug,
          toneMode: sendPillar === 'council' ? 'technical' : toneMode,
          responseLength: sendPillar === 'council' ? 'detailed' : responseLength,
          readingModeDefault: responseMode,
          extraProfileIds: currentExtraProfiles,
          deepAudit:
            sendPillar === 'council' &&
            Boolean(targetConversation.profile_id) &&
            expertSlug !== 'tarot_reader' &&
            expertSlug !== 'numerologist' &&
            expertSlug !== 'learn_astrology' &&
            targetConversation.mode_type !== 'learn_astrology' &&
            targetConversation.mode_type !== 'report_followup' &&
            pendingAttachments.length === 0 &&
            Boolean(vedicOptions?.overrideDeepAudit)
              ? true
              : undefined,
          bypassClarification: vedicOptions?.bypassClarification || undefined,
          clarifiedPlaybookId: vedicOptions?.clarifiedPlaybookId || undefined,
          clarifiedContextPatch: vedicOptions?.clarifiedContextPatch || undefined,
          curatedStarter: vedicOptions?.curatedStarter || undefined,
          reuseUserMessageId: vedicOptions?.reuseUserMessageId || undefined,
          attachments: pendingAttachments.map((a) => ({
            kind: a.kind,
            name: a.name,
            mimeType: a.mimeType,
            dataUrl: a.dataUrl,
          })),
          parentMessageId: currentReplyTarget?.id || null,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to start consultation response');
      }

      if (!response.body) {
        throw new Error('Streaming response body missing');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let streamedEntityCitations: AuthorizedEntityCitationClient[] | null = null;
      let streamedOrchestrationMeta: OrchestrationMetaPublicClient | null = null;

      const processSseEventBlock = (rawEvent: string) => {
        const line = rawEvent.trim();
        if (!line.startsWith('data:')) return;
        const jsonText = line.slice(5).trim();
        if (!jsonText) return;

        const evt = JSON.parse(jsonText) as {
          type: string;
          message?: ChatMessageRecord;
          assistantMessage?: ChatMessageRecord;
          messageId?: string | null;
          conversationId?: string;
          followups?: string[];
          suggestions?: MessageSuggestions | null;
          techBreakdown?: string | null;
          timingWidgets?: TimingProgressWidget[];
          tarotSpread?: DrawnTarotSpread | null;
          orchestrationMeta?: OrchestrationMetaPublicClient | null;
          entityCitations?: AuthorizedEntityCitationClient[] | null;
          entityRefContract?: string | null;
          render_style?: ChatStyle | null;
          referral?: MessageReferralPayload | null;
          title?: string;
          conversation?: ConversationRecord;
          pendingProfile?: PendingBirthProfileDraft | null;
          text?: string;
          error?: string;
          code?: string;
          retryable?: boolean;
          failedUserMessageId?: string | null;
          creditsCharged?: number;
          creditsRefunded?: number;
          billingStatus?: 'not_charged' | 'refunded' | 'charged';
          pipelineLogId?: string | null;
        };

        const isCurrentStreamOwner = abortControllerRef.current === controller;

        if (evt.type === 'user_message' && evt.message) {
          const confirmedMsg = evt.message;
          serverUserMsgId = confirmedMsg.id;
          setMessages((prev) => {
            const hasConfirmed = prev.some((m) => m.id === confirmedMsg.id);
            if (hasConfirmed) {
              return prev
                .filter((m) => !optimisticUserMsgId || m.id !== optimisticUserMsgId)
                .map((m) => (m.id === confirmedMsg.id ? confirmedMsg : m));
            }
            if (optimisticUserMsgId && prev.some((m) => m.id === optimisticUserMsgId)) {
              return prev.map((m) => (m.id === optimisticUserMsgId ? confirmedMsg : m));
            }
            return [...prev, confirmedMsg];
          });
        } else if (evt.type === 'status' && typeof evt.text === 'string') {
          if (isCurrentStreamOwner) {
            setStreamingStatus(evt.text || null);
          }
        } else if (evt.type === 'timing_widgets' && Array.isArray(evt.timingWidgets)) {
          if (isCurrentStreamOwner) {
            setStreamingTimingWidgets(evt.timingWidgets);
          }
        } else if (evt.type === 'tarot_spread' && evt.tarotSpread) {
          if (isCurrentStreamOwner) {
            setStreamingTarotSpread(evt.tarotSpread);
          }
        } else if (evt.type === 'orchestration_meta') {
          if (Array.isArray(evt.entityCitations) && evt.entityCitations.length > 0) {
            streamedEntityCitations = evt.entityCitations;
          }
          if (evt.orchestrationMeta) {
            streamedOrchestrationMeta = evt.orchestrationMeta;
          }
        } else if (evt.type === 'chunk' && evt.text) {
          hasReceivedAssistantChunk = true;
          accumulated += evt.text;
          if (isCurrentStreamOwner) {
            setStreamingStatus(null);
            setStreamingText(accumulated);
          }
        } else if (evt.type === 'aborted') {
          if (!hasReceivedAssistantChunk) {
            rollbackAbortedPreReplyTurn();
          }
        } else if (evt.type === 'done') {
          hasCompletedTurn = true;
          if (evt.assistantMessage) {
            const baseSuggestions =
              evt.assistantMessage.suggestions_json ?? evt.suggestions ?? null;
            const eventTimingWidgets =
              Array.isArray(evt.timingWidgets) && evt.timingWidgets.length > 0
                ? evt.timingWidgets
                : undefined;
            const eventTarotSpread =
              evt.tarotSpread &&
              Array.isArray(evt.tarotSpread.cards) &&
              evt.tarotSpread.cards.length > 0
                ? evt.tarotSpread
                : undefined;
            const resolvedCitations =
              (Array.isArray(evt.entityCitations) && evt.entityCitations.length > 0
                ? evt.entityCitations
                : null) ??
              (Array.isArray(baseSuggestions?.entity_citations) &&
              baseSuggestions!.entity_citations!.length > 0
                ? baseSuggestions!.entity_citations!
                : null) ??
              streamedEntityCitations;
            const resolvedOrchMeta =
              evt.orchestrationMeta ??
              baseSuggestions?.orchestration_meta ??
              streamedOrchestrationMeta;
            const citationExtras = {
              ...(resolvedCitations && resolvedCitations.length > 0
                ? {
                    entity_ref_contract:
                      baseSuggestions?.entity_ref_contract || 'entity_ref.frozen.1.0',
                    entity_citations: resolvedCitations,
                  }
                : {}),
              ...(resolvedOrchMeta ? { orchestration_meta: resolvedOrchMeta } : {}),
            };
            const mergedSuggestions: MessageSuggestions | null =
              sendPillar === 'council' && baseSuggestions
                ? {
                    ...baseSuggestions,
                    ...(evt.techBreakdown && !baseSuggestions.tech_breakdown
                      ? { tech_breakdown: evt.techBreakdown }
                      : {}),
                    ...(eventTimingWidgets && !baseSuggestions.timing_widgets?.length
                      ? { timing_widgets: eventTimingWidgets }
                      : {}),
                    ...(eventTarotSpread && !baseSuggestions.tarot_spread
                      ? { tarot_spread: eventTarotSpread }
                      : {}),
                    ...citationExtras,
                  }
                : sendPillar === 'council' &&
                  (evt.techBreakdown ||
                    eventTimingWidgets ||
                    eventTarotSpread ||
                    Boolean(resolvedCitations?.length) ||
                    Boolean(resolvedOrchMeta))
                ? {
                    followups: [],
                    deeper_analysis: [],
                    ...(evt.techBreakdown ? { tech_breakdown: evt.techBreakdown } : {}),
                    ...(eventTimingWidgets ? { timing_widgets: eventTimingWidgets } : {}),
                    ...(eventTarotSpread ? { tarot_spread: eventTarotSpread } : {}),
                    ...citationExtras,
                  }
                : null;
            const companionSuggestions: MessageSuggestions | null =
              sendPillar === 'companion'
                ? (() => {
                    const compBase: MessageSuggestions | null =
                      baseSuggestions ||
                      (Array.isArray(evt.followups) && evt.followups.length > 0
                        ? {
                            followups: evt.followups.map((text, idx) => ({
                              id: `comp_f_${idx}`,
                              text,
                            })),
                            deeper_analysis: [],
                          }
                        : null);
                    if (compBase) {
                      return {
                        ...compBase,
                        ...(eventTarotSpread && !compBase.tarot_spread
                          ? { tarot_spread: eventTarotSpread }
                          : {}),
                        ...citationExtras,
                      };
                    }
                    if (
                      eventTarotSpread ||
                      Boolean(resolvedCitations?.length) ||
                      Boolean(resolvedOrchMeta)
                    ) {
                      return {
                        followups: [],
                        deeper_analysis: [],
                        ...(eventTarotSpread ? { tarot_spread: eventTarotSpread } : {}),
                        ...citationExtras,
                      };
                    }
                    return null;
                  })()
                : null;
            const finalSuggestions =
              sendPillar === 'council' ? mergedSuggestions : companionSuggestions;
            const enrichedAssistant: ChatMessageRecord = {
              ...evt.assistantMessage,
              suggestions_json: finalSuggestions,
              render_style:
                evt.assistantMessage.render_style ?? evt.render_style ?? null,
              referral_json:
                evt.assistantMessage.referral_json ?? evt.referral ?? null,
            };
            if (finalSuggestions?.tarot_spread?.cards?.length) {
              setFreshTarotMsgIds((prev) => {
                const next = new Set(prev);
                next.add(enrichedAssistant.id);
                return next;
              });
            }
            setMessages((prev) => [...prev, enrichedAssistant]);
            if (sendPillar === 'council' && evt.pendingProfile) {
              setPendingProfileConfirm({
                messageId: enrichedAssistant.id,
                draft: evt.pendingProfile,
              });
            } else {
              setPendingProfileConfirm(null);
            }
          }
          if (evt.conversation) {
            const mergedConv = enrichConversationWithLocalMeta({
              ...evt.conversation,
              pillar: sendPillar,
              companion_slug:
                evt.conversation.companion_slug ||
                targetConversation.companion_slug ||
                null,
              companion_chat_mode:
                evt.conversation.companion_chat_mode ||
                targetConversation.companion_chat_mode ||
                null,
              companion_persona_json:
                evt.conversation.companion_persona_json ||
                targetConversation.companion_persona_json ||
                null,
            });
            setActiveConversation((prev) => ({
              ...mergedConv,
              ask_later_json:
                mergedConv.ask_later_json ?? prev?.ask_later_json ?? askLaterItems,
            }));
            setConversations((prev) =>
              prev.map((c) =>
                c.id === mergedConv.id
                  ? { ...c, title: mergedConv.title, updated_at: mergedConv.updated_at }
                  : c
              )
            );
            setTabs((prev) =>
              prev.map((t) =>
                t.tabId === sendTabId
                  ? {
                      ...t,
                      conversationId: mergedConv.id,
                      label: t.customLabel
                        ? t.label
                        : deriveTabLabelForConversation(mergedConv, profiles),
                    }
                  : t
              )
            );
          }
          if (isCurrentStreamOwner) {
            setStreamingText('');
            setStreamingStatus(null);
            setStreamingTimingWidgets([]);
            setStreamingTarotSpread(null);
            setIsStreaming(false);
            setStreamingTabId(null);
            abortControllerRef.current = null;
          }
          void Promise.all([loadConversations(), refreshUser()]);
        } else if (evt.type === 'post_meta') {
          if (evt.messageId) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === evt.messageId
                  ? {
                      ...m,
                      followups_json: Array.isArray(evt.followups)
                        ? evt.followups
                        : m.followups_json,
                      suggestions_json:
                        evt.suggestions !== undefined
                          ? evt.suggestions
                            ? {
                                ...evt.suggestions,
                                ...(m.suggestions_json?.tarot_spread &&
                                !evt.suggestions.tarot_spread
                                  ? { tarot_spread: m.suggestions_json.tarot_spread }
                                  : {}),
                                ...(m.suggestions_json?.entity_citations?.length &&
                                !evt.suggestions.entity_citations?.length
                                  ? {
                                      entity_ref_contract:
                                        m.suggestions_json.entity_ref_contract ||
                                        'entity_ref.frozen.1.0',
                                      entity_citations: m.suggestions_json.entity_citations,
                                    }
                                  : {}),
                                ...(m.suggestions_json?.orchestration_meta &&
                                !evt.suggestions.orchestration_meta
                                  ? { orchestration_meta: m.suggestions_json.orchestration_meta }
                                  : {}),
                              }
                            : m.suggestions_json?.tarot_spread ||
                              m.suggestions_json?.entity_citations?.length ||
                              m.suggestions_json?.orchestration_meta
                            ? {
                                followups: [],
                                deeper_analysis: [],
                                ...(m.suggestions_json.tarot_spread
                                  ? { tarot_spread: m.suggestions_json.tarot_spread }
                                  : {}),
                                ...(m.suggestions_json.entity_citations?.length
                                  ? {
                                      entity_ref_contract:
                                        m.suggestions_json.entity_ref_contract ||
                                        'entity_ref.frozen.1.0',
                                      entity_citations: m.suggestions_json.entity_citations,
                                    }
                                  : {}),
                                ...(m.suggestions_json.orchestration_meta
                                  ? { orchestration_meta: m.suggestions_json.orchestration_meta }
                                  : {}),
                              }
                            : null
                          : m.suggestions_json,
                    }
                  : m
              )
            );
          }
          if (evt.title && evt.conversationId) {
            const nextTitle = evt.title;
            const targetConvId = evt.conversationId;
            setActiveConversation((prev) =>
              prev && prev.id === targetConvId ? { ...prev, title: nextTitle } : prev
            );
            setConversations((prev) =>
              prev.map((c) => (c.id === targetConvId ? { ...c, title: nextTitle } : c))
            );
            setTabs((prev) =>
              prev.map((t) =>
                t.conversationId === targetConvId && !t.customLabel
                  ? { ...t, label: nextTitle }
                  : t
              )
            );
          }
        } else if (evt.type === 'error') {
          streamErrorMeta = {
            code: evt.code,
            retryable: evt.retryable !== false,
            failedUserMessageId: evt.failedUserMessageId ?? serverUserMsgId,
            creditsCharged: evt.creditsCharged,
            creditsRefunded: evt.creditsRefunded,
            billingStatus: evt.billingStatus,
            pipelineLogId: canUseAdminInspector ? (evt.pipelineLogId ?? null) : null,
          };
          throw new Error(
            evt.error || 'Something interrupted this reply before it could finish.'
          );
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const rawEvent of events) {
          processSseEventBlock(rawEvent);
        }
      }

      buffer += decoder.decode();
      if (buffer.trim()) {
        for (const rawEvent of buffer.split('\n\n')) {
          processSseEventBlock(rawEvent);
        }
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        if (!hasReceivedAssistantChunk) {
          rollbackAbortedPreReplyTurn();
        } else if (activeTargetConv?.id) {
          const convIdToRefresh = activeTargetConv.id;
          window.setTimeout(() => {
            void loadConversationMessages(convIdToRefresh);
          }, 260);
        }
      } else if (!hasCompletedTurn && activeTargetConv) {
        const rawErrMsg =
          err instanceof Error && err.message
            ? err.message
            : 'Something interrupted this reply before it could finish. No balance was charged.';
        const resolvedFailedUserMsgId =
          streamErrorMeta?.failedUserMessageId ||
          serverUserMsgId ||
          `failed-local-${Date.now()}`;

        if (!serverUserMsgId && !vedicOptions?.reuseUserMessageId) {
          const syntheticUserMsg: ChatMessageRecord = {
            id: resolvedFailedUserMsgId,
            conversation_id: activeTargetConv.id,
            parent_message_id: currentReplyTarget?.id || null,
            role: 'user',
            content: promptToSend,
            word_count: promptToSend.split(/\s+/).filter(Boolean).length,
            expert_used: expertSlug,
            mode_used: null,
            output_format_used: null,
            language_used: languageSlug,
            is_starred: false,
            excluded_from_context: false,
            followups_json: [],
            created_at: new Date().toISOString(),
          };
          setMessages((prev) => {
            if (optimisticUserMsgId && prev.some((m) => m.id === optimisticUserMsgId)) {
              return prev.map((m) => (m.id === optimisticUserMsgId ? syntheticUserMsg : m));
            }
            return prev.some((m) => m.id === syntheticUserMsg.id)
              ? prev
              : [...prev, syntheticUserMsg];
          });
        }

        setErrorBanner(null);
        setFailedTurn({
          userMessageId: resolvedFailedUserMsgId,
          conversationId: activeTargetConv.id,
          promptText: promptToSend,
          technicalDirective: directiveToSend || null,
          errorMessage: rawErrMsg,
          code: streamErrorMeta?.code,
          retryable: streamErrorMeta?.retryable ?? true,
          wasCreatedConv: Boolean(createdConvForTurn),
          creditsCharged: streamErrorMeta?.creditsCharged,
          creditsRefunded: streamErrorMeta?.creditsRefunded,
          billingStatus: streamErrorMeta?.billingStatus,
          pipelineLogId: canUseAdminInspector ? (streamErrorMeta?.pipelineLogId ?? null) : null,
        });
      } else {
        setErrorBanner(
          err instanceof Error
            ? err.message
            : 'Something interrupted this reply before it could finish.'
        );
      }
    } finally {
      if (abortControllerRef.current === controller) {
        setIsStreaming(false);
        setStreamingTabId(null);
        setStreamingText('');
        setStreamingStatus(null);
        setStreamingTimingWidgets([]);
        setStreamingTarotSpread(null);
        abortControllerRef.current = null;
      }
    }
  };

  const handleRetryFailedTurn = async () => {
    if (!failedTurn || isStreaming) return;
    const retryInfo = failedTurn;
    setFailedTurn(null);
    setErrorBanner(null);

    const isLocalTempMsg = Boolean(retryInfo.userMessageId?.startsWith('failed-local-'));
    if (isLocalTempMsg && retryInfo.userMessageId) {
      setMessages((prev) => prev.filter((m) => m.id !== retryInfo.userMessageId));
    }

    const targetConv =
      activeConversation?.id === retryInfo.conversationId
        ? activeConversation
        : conversations.find((c) => c.id === retryInfo.conversationId);

    await handleSendMessage(
      retryInfo.promptText,
      targetConv,
      retryInfo.technicalDirective || undefined,
      !isLocalTempMsg && retryInfo.userMessageId
        ? { reuseUserMessageId: retryInfo.userMessageId }
        : undefined
    );
  };

  const cleanupFailedUserMessageAndOrphanConv = async (info: FailedTurnState) => {
    const isLocalTemp = Boolean(info.userMessageId?.startsWith('failed-local-'));
    if (info.userMessageId) {
      setMessages((prev) => prev.filter((m) => m.id !== info.userMessageId));
    }
    const token = await getAccessToken().catch(() => null);
    if (!token) return;

    if (info.userMessageId && !isLocalTemp) {
      await fetch(`/api/chat/messages/${info.userMessageId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null);
    }

    const remainingCount = messages.filter((m) => m.id !== info.userMessageId).length;
    if (info.wasCreatedConv && remainingCount === 0) {
      setActiveConversation(null);
      setConversations((prev) => prev.filter((c) => c.id !== info.conversationId));
      setTabs((prev) =>
        prev.map((t) =>
          t.conversationId === info.conversationId ? { ...t, conversationId: null } : t
        )
      );
      await fetch(`/api/chat/conversations/${info.conversationId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null);
    }
  };

  const handleEditFailedTurn = async () => {
    if (!failedTurn || isStreaming) return;
    const info = failedTurn;
    setFailedTurn(null);
    setDraftText(info.promptText);
    if (info.technicalDirective) {
      setPendingTechnicalDirective({
        label: 'Focused check',
        directive: info.technicalDirective,
      });
    }
    await cleanupFailedUserMessageAndOrphanConv(info);
    setComposerFocusTrigger((n) => n + 1);
  };

  const handleDismissFailedTurn = async () => {
    if (!failedTurn || isStreaming) return;
    const info = failedTurn;
    setFailedTurn(null);
    await cleanupFailedUserMessageAndOrphanConv(info);
  };

  const handleSelectClarificationChip = async (chip: ClarificationChip) => {
    if (isStreaming) return;
    if (chip.action === 'open_partner_picker') {
      pendingPartnerPromptRef.current =
        chip.clarifiedQuestion || 'Please evaluate our synastry compatibility and timing.';
      handleOpenAddChartModal();
      return;
    }

    if (chip.contextPatch && activeProfile) {
      const patch = chip.contextPatch;
      // Optimistically reflect patch locally and update Desh-Kaal-Patra completeness in background
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === activeProfile.id
            ? {
                ...p,
                life_context_json: {
                  ...(p.life_context_json || {}),
                  ...patch,
                },
              }
            : p
        )
      );
      void (async () => {
        try {
          const token = await getAccessToken();
          if (!token) return;
          const patchRes = await fetch(`/api/profiles/${activeProfile.id}/life-context`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ patch }),
          });
          if (patchRes.ok) {
            const data = await patchRes.json();
            if (data.profile) {
              const updatedProf = data.profile as ChatProfile;
              setProfiles((prev) =>
                prev.map((p) => (p.id === updatedProf.id ? { ...p, ...updatedProf } : p))
              );
            }
          }
        } catch {
          // Chat route also persists clarifiedContextPatch cleanly as backup
        }
      })();
    }

    await handleSendMessage(chip.clarifiedQuestion, undefined, undefined, {
      bypassClarification: true,
      clarifiedPlaybookId: chip.playbookId,
      clarifiedContextPatch: chip.contextPatch,
    });
  };

  const handleSelectPartnerProfileForClarification = (
    partnerProfileId: string,
    originalQuestion: string
  ) => {
    if (isStreaming) return;
    const nextExtra = Array.from(
      new Set([
        ...extraProfileIds.filter((id) => id !== partnerProfileId && id !== activeProfile?.id),
        partnerProfileId,
      ])
    ).slice(0, 3);
    setExtraProfileIds(nextExtra);

    const partnerObj = profiles.find((p) => p.id === partnerProfileId);
    const questionText =
      originalQuestion.trim() ||
      `Compare compatibility between my chart and ${partnerObj?.name || 'the attached chart'}.`;

    void handleSendMessage(questionText, undefined, undefined, {
      bypassClarification: true,
      overrideExtraProfileIds: nextExtra,
    });
  };

  const findPrecedingUserMessageText = (
    list: ChatMessageRecord[],
    beforeMessageId?: string
  ): string => {
    const startIdx = beforeMessageId
      ? list.findIndex((m) => m.id === beforeMessageId)
      : list.length;
    const upper = startIdx >= 0 ? startIdx : list.length;
    for (let i = upper - 1; i >= 0; i--) {
      if (list[i].role === 'user' && list[i].content.trim()) {
        return list[i].content.trim();
      }
    }
    return '';
  };

  const handleContinueWithoutDetails = (originalQuestion: string, messageId: string) => {
    if (isStreaming) return;
    const resolvedQ =
      originalQuestion.trim() || findPrecedingUserMessageText(messages, messageId);
    if (!resolvedQ) return;
    void handleSendMessage(resolvedQ, undefined, undefined, {
      bypassClarification: true,
    });
  };

  const attachCreatedProfileAndResumeReading = async (
    createdProfile: ChatProfile,
    originalQuestion?: string
  ) => {
    const token = await getAccessToken();
    if (!token) return;

    let updatedConv = activeConversation;
    if (activeConversation) {
      const nextAutoTitle = isAutoGeneratedCouncilTitleClient(
        activeConversation.title,
        catalog
      )
        ? buildClientCouncilTitle(createdProfile, expertSlug, catalog)
        : undefined;
      const patchRes = await fetch(`/api/chat/conversations/${activeConversation.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          profile_id: createdProfile.id,
          ...(nextAutoTitle ? { title: nextAutoTitle } : {}),
        }),
      });
      if (patchRes.ok) {
        const patchData = await patchRes.json();
        if (patchData.conversation) {
          updatedConv = patchData.conversation as ConversationRecord;
          setActiveConversation(updatedConv);
          if (nextAutoTitle) {
            setTabs((prev) =>
              prev.map((t) =>
                t.conversationId === updatedConv!.id && !t.customLabel
                  ? { ...t, label: nextAutoTitle }
                  : t
              )
            );
          }
        }
      }
    }

    await loadConversations();

    const isWesternExpert =
      expertSlug === 'western_astrologer' ||
      expertSlug === 'modern_astrologer' ||
      expertSlug === 'hellenistic_astrologer' ||
      (astrologyMode === 'western' && normalizeCouncilSlug(expertSlug) === DEFAULT_COUNCIL_EXPERT_SLUG);
    const systemWord =
      expertSlug === 'hellenistic_astrologer'
        ? 'Hellenistic'
        : isWesternExpert
        ? 'Western'
        : 'Vedic';

    const readingPrompt = originalQuestion
      ? `The birth chart for ${createdProfile.name} is now saved and attached to this consultation. Please provide the full ${systemWord} astrology reading for: ${originalQuestion}`
      : `The birth chart for ${createdProfile.name} is now saved and attached to this consultation. Please proceed with a detailed ${systemWord} astrology reading.`;

    void handleSendMessage(readingPrompt, updatedConv || undefined);
  };

  const handleConfirmPendingProfile = async (draft: PendingBirthProfileDraft) => {
    setErrorBanner(null);
    setPendingProfileConfirm(null);
    setInlineChartCreation({
      status: 'creating',
      name: draft.name,
      draft,
    });

    try {
      const token = await getAccessToken();
      if (!token) {
        setInlineChartCreation({
          status: 'error',
          name: draft.name,
          draft,
          errorMessage: 'Please sign in to create and save this birth chart.',
        });
        return;
      }

      const res = await fetch('/api/profiles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: draft.name,
          birth_date: draft.birth_date,
          birth_time: draft.birth_time,
          place_query: draft.place_query,
          birth_city: draft.birth_city,
          birth_state: draft.birth_state,
          birth_country: draft.birth_country,
          gender: draft.gender,
          relationship: draft.relationship || (profiles.length === 0 ? 'Self' : 'Other'),
          is_default: profiles.length === 0,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.profile) {
        setInlineChartCreation({
          status: 'error',
          name: draft.name,
          draft,
          errorMessage:
            data.error ||
            'Could not calculate this birth chart. Please check the place of birth and try again.',
        });
        return;
      }

      const createdProfile = data.profile as ChatProfile;
      setProfiles((prev) => [
        createdProfile,
        ...prev.filter((p) => p.id !== createdProfile.id),
      ]);
      void activeProfileCtx?.refreshProfiles();
      setInlineChartCreation({
        status: 'success',
        name: createdProfile.name,
        draft,
      });

      window.setTimeout(() => {
        setInlineChartCreation(null);
        void attachCreatedProfileAndResumeReading(
          createdProfile,
          draft.original_question
        );
      }, 950);
    } catch (err) {
      setInlineChartCreation({
        status: 'error',
        name: draft.name,
        draft,
        errorMessage:
          err instanceof Error ? err.message : 'Network error while creating your birth chart.',
      });
    }
  };

  const handleChartCreatedFromModal = (createdProfile: ChatProfile) => {
    setProfiles((prev) => {
      const cleaned = createdProfile.is_default
        ? prev.map((p) => ({ ...p, is_default: false }))
        : prev;
      return [createdProfile, ...cleaned.filter((p) => p.id !== createdProfile.id)];
    });
    void activeProfileCtx?.refreshProfiles();

    const originalQuestion = addChartInitialValues?.original_question;
    const wasEditingChatDraft = editingPendingChatDraft;
    const pendingPartnerPrompt = pendingPartnerPromptRef.current;
    pendingPartnerPromptRef.current = null;
    setEditingPendingChatDraft(false);
    setAddChartInitialValues(undefined);

    if (wasEditingChatDraft && activeConversation) {
      setPendingProfileConfirm(null);
      setInlineChartCreation(null);
      void attachCreatedProfileAndResumeReading(createdProfile, originalQuestion);
      return;
    }

    if (pendingPartnerPrompt && activeConversation) {
      const nextExtra = Array.from(
        new Set([
          ...extraProfileIds.filter((id) => id !== createdProfile.id && id !== activeProfile?.id),
          createdProfile.id,
        ])
      ).slice(0, 3);
      setExtraProfileIds(nextExtra);
      void handleSendMessage(pendingPartnerPrompt, undefined, undefined, {
        bypassClarification: true,
        overrideExtraProfileIds: nextExtra,
      });
      return;
    }

    setGeneralReadyMode(false);
    if (activeConversation && messages.length === 0) {
      void handleSwitchProfileBeforeStart(createdProfile.id);
    } else if (!activeConversation) {
      setPendingProfileId(createdProfile.id);
    }
    void loadConversations();
    setComposerFocusTrigger((n) => n + 1);
  };

  const handleStopGeneration = () => {
    abortControllerRef.current?.abort();
  };

  const handleToggleStar = async (msg: ChatMessageRecord) => {
    if (starInFlightRef.current.has(msg.id)) return;
    const prevVal = Boolean(msg.is_starred);
    const nextVal = !prevVal;

    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, is_starred: nextVal } : m))
    );

    if (isPreviewMode) {
      const convId = activeConversation?.id;
      if (convId && previewMsgStoreRef.current[convId]) {
        previewMsgStoreRef.current[convId] = previewMsgStoreRef.current[convId].map((m) =>
          m.id === msg.id ? { ...m, is_starred: nextVal } : m
        );
      }
      return;
    }

    const revert = () => {
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, is_starred: prevVal } : m))
      );
    };

    starInFlightRef.current.add(msg.id);
    try {
      const token = await getAccessToken();
      if (!token) {
        revert();
        setErrorBanner('Session expired. Could not update star status.');
        return;
      }
      const res = await fetch(`/api/chat/messages/${msg.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_starred: nextVal }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.message) {
          setMessages((prev) => prev.map((m) => (m.id === msg.id ? data.message : m)));
        }
      } else {
        revert();
        const errData = await res.json().catch(() => ({}));
        setErrorBanner(errData.error || 'Could not update star status.');
      }
    } catch {
      revert();
      setErrorBanner('Network error while updating star status.');
    } finally {
      starInFlightRef.current.delete(msg.id);
    }
  };

  const handleToggleExclude = async (msg: ChatMessageRecord) => {
    if (excludeInFlightRef.current.has(msg.id)) return;
    const prevVal = Boolean(msg.excluded_from_context);
    const nextVal = !prevVal;

    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, excluded_from_context: nextVal } : m))
    );

    if (isPreviewMode) {
      const convId = activeConversation?.id;
      if (convId && previewMsgStoreRef.current[convId]) {
        previewMsgStoreRef.current[convId] = previewMsgStoreRef.current[convId].map((m) =>
          m.id === msg.id ? { ...m, excluded_from_context: nextVal } : m
        );
      }
      return;
    }

    const revert = () => {
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, excluded_from_context: prevVal } : m))
      );
    };

    excludeInFlightRef.current.add(msg.id);
    try {
      const token = await getAccessToken();
      if (!token) {
        revert();
        setErrorBanner('Session expired. Could not update message exclusion.');
        return;
      }
      const res = await fetch(`/api/chat/messages/${msg.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ excluded_from_context: nextVal }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.message) {
          setMessages((prev) => prev.map((m) => (m.id === msg.id ? data.message : m)));
        }
      } else {
        revert();
        const errData = await res.json().catch(() => ({}));
        setErrorBanner(errData.error || 'Could not update message exclusion.');
      }
    } catch {
      revert();
      setErrorBanner('Network error while updating message exclusion.');
    } finally {
      excludeInFlightRef.current.delete(msg.id);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    const token = await getAccessToken();
    if (!token) return;
    const res = await fetch(`/api/chat/messages/${msgId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== msgId));
      await loadConversations();
    }
  };

  const handleSaveMessageToNotes = async (msg: ChatMessageRecord) => {
    if (
      saveNoteInFlightRef.current.has(msg.id) ||
      savingNoteMsgId === msg.id ||
      savedNoteMsgIds.has(msg.id)
    ) {
      return;
    }

    if (isPreviewMode) {
      setSavedNoteMsgIds((prev) => {
        const next = new Set(prev);
        next.add(msg.id);
        return next;
      });
      return;
    }

    // Immediate saving indicator BEFORE awaiting getAccessToken(); confirmed saved ONLY after server OK.
    saveNoteInFlightRef.current.add(msg.id);
    setSavingNoteMsgId(msg.id);
    try {
      const token = await getAccessToken();
      if (!token) {
        setErrorBanner('Session expired. Could not save this message to Notes.');
        return;
      }

      const sourceType =
        activePillar === 'companion'
          ? 'companion'
          : activePillar === 'clarity'
          ? 'personal'
          : 'council';

      const firstLine = msg.content
        .replace(/^#+\s*/gm, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .split('\n')
        .find((line) => line.trim().length > 0)
        ?.trim()
        .slice(0, 90);

      const convTitle = activeConversation?.title?.trim();
      const noteTitle =
        convTitle &&
        convTitle.toLowerCase() !== 'new consultation' &&
        convTitle.toLowerCase() !== 'new chat'
          ? convTitle.slice(0, 120)
          : firstLine || 'Saved Insight';

      const msgExpert = msg.expert_used || expertSlug;
      const inferredMode: AstrologyMode | null =
        sourceType === 'council'
          ? msgExpert === 'western_astrologer' ||
            msgExpert === 'modern_astrologer' ||
            msgExpert === 'hellenistic_astrologer'
            ? 'western'
            : normalizeCouncilSlug(msgExpert) === DEFAULT_COUNCIL_EXPERT_SLUG
            ? 'vedic'
            : astrologyMode
          : null;

      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: noteTitle,
          content: msg.content,
          source_type: sourceType,
          source_ref_id: msg.id,
          profile_id: activePillar === 'council' ? effectiveProfileId || null : null,
          astrology_mode: inferredMode,
        }),
      });

      if (res.ok) {
        setSavedNoteMsgIds((prev) => {
          const next = new Set(prev);
          next.add(msg.id);
          return next;
        });
      } else {
        const errData = await res.json().catch(() => ({}));
        setErrorBanner(errData.error || 'Could not save this message to Notes.');
      }
    } catch {
      setErrorBanner('Network error while saving to Notes.');
    } finally {
      saveNoteInFlightRef.current.delete(msg.id);
      setSavingNoteMsgId((prev) => (prev === msg.id ? null : prev));
    }
  };

  const userQuestions = useMemo(
    () =>
      messages.filter(
        (m) => m.role === 'user' && typeof m.content === 'string' && m.content.trim().length > 0
      ),
    [messages]
  );

  useEffect(() => {
    if (!showQuestionIndex || !isWorkspaceVisible) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('[data-question-index-trigger="true"]')) return;
      if (
        questionIndexRef.current &&
        !questionIndexRef.current.contains(target as Node)
      ) {
        setShowQuestionIndex(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowQuestionIndex(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showQuestionIndex, isWorkspaceVisible]);

  const handleJumpToQuestion = useCallback((msgId: string) => {
    setShowQuestionIndex(false);
    const safeId =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(msgId)
        : msgId.replace(/"/g, '\\"');
    const target = document.querySelector(`[data-msg-id="${safeId}"]`) as HTMLElement | null;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setHighlightedMsgId(msgId);
    if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedMsgId((prev) => (prev === msgId ? null : prev));
    }, 2200);
  }, []);

  const showTranscriptNotice = useCallback((text: string) => {
    setSavedTranscriptToast(text);
    if (savedTranscriptToastTimerRef.current) {
      window.clearTimeout(savedTranscriptToastTimerRef.current);
    }
    savedTranscriptToastTimerRef.current = window.setTimeout(() => {
      setSavedTranscriptToast(null);
    }, 2800);
  }, []);

  const handleSaveConversationToNotes = async (convOverride?: ConversationRecord) => {
    const targetConv = convOverride || activeConversation;
    if (!targetConv || savingTranscriptConvId === targetConv.id) return;

    if (isPreviewMode) {
      showTranscriptNotice('Login to save full conversations to Notes.');
      return;
    }

    const token = await getAccessToken();
    if (!token) return;

    setSavingTranscriptConvId(targetConv.id);
    setShowHeaderThreadMenu(false);
    try {
      let threadMessages: ChatMessageRecord[] =
        activeConversation && activeConversation.id === targetConv.id ? messages : [];

      if (threadMessages.length === 0) {
        const msgRes = await fetch(
          `/api/chat/conversations/${encodeURIComponent(targetConv.id)}/messages?limit=200`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (msgRes.ok) {
          const msgData = await msgRes.json().catch(() => ({}));
          if (Array.isArray(msgData.messages)) {
            threadMessages = msgData.messages as ChatMessageRecord[];
          }
        }
      }

      if (threadMessages.length === 0) {
        setErrorBanner('There are no messages to save in this conversation yet.');
        return;
      }

      const lastMsgId = threadMessages[threadMessages.length - 1]?.id || null;
      const existingRev = savedTranscriptRevisions[targetConv.id];
      if (
        existingRev &&
        existingRev.messageCount === threadMessages.length &&
        existingRev.lastMessageId === lastMsgId
      ) {
        showTranscriptNotice('Already saved to Notes');
        return;
      }

      const isComp = targetConv.pillar === 'companion' || Boolean(targetConv.companion_persona_json);
      const isClar = targetConv.pillar === 'clarity';
      const sourceType = isComp ? 'companion' : isClar ? 'personal' : 'council';
      const convExpertSlug = isComp
        ? targetConv.companion_slug || targetConv.companion_persona_json?.slug || 'companion'
        : isClar
        ? 'clarity'
        : targetConv.expert_slug || expertSlug;
      const expertName = isComp
        ? targetConv.companion_persona_json?.name ||
          companionCatalog.find((c) => c.slug === convExpertSlug)?.name ||
          COMPANION_LABEL_SINGULAR
        : isClar
        ? 'Clarity'
        : resolveCouncilDisplayName(convExpertSlug, catalog);
      const avatarUrl = isComp
        ? companionCatalog.find((c) => c.slug === convExpertSlug)?.avatar_url ??
          targetConv.companion_persona_json?.avatar_url ??
          null
        : isClar
        ? null
        : resolveCouncilExpertAvatarUrl(convExpertSlug, catalog);

      const firstUserMsg = threadMessages.find((m) => m.role === 'user' && m.content.trim());
      const rawTitle = (targetConv.title || '').trim();
      const lowerTitle = rawTitle.toLowerCase();
      const isGeneric =
        !rawTitle ||
        lowerTitle === 'new chat' ||
        lowerTitle === 'new consultation' ||
        lowerTitle === 'companion chat' ||
        lowerTitle === 'untitled' ||
        lowerTitle === 'untitled chat';
      const derivedFromFirstQ = firstUserMsg
        ? firstUserMsg.content.replace(/\s+/g, ' ').trim().slice(0, 58)
        : '';
      const cleanTitle = (
        !isGeneric
          ? rawTitle
          : derivedFromFirstQ
          ? `${derivedFromFirstQ}${firstUserMsg && firstUserMsg.content.trim().length > 58 ? '…' : ''}`
          : `${expertName} Conversation`
      ).slice(0, 120);

      const profObj = targetConv.profile_id
        ? profiles.find((p) => p.id === targetConv.profile_id) || null
        : null;
      const profileLabel = profObj
        ? profObj.short_name?.trim() || profObj.name
        : targetConv.profile_id
        ? null
        : 'General';

      const inferredMode: AstrologyMode | null =
        sourceType === 'council'
          ? convExpertSlug === 'western_astrologer' ||
            convExpertSlug === 'modern_astrologer' ||
            convExpertSlug === 'hellenistic_astrologer'
            ? 'western'
            : normalizeCouncilSlug(convExpertSlug) === DEFAULT_COUNCIL_EXPERT_SLUG
            ? 'vedic'
            : astrologyMode
          : null;

      const savedAt = new Date().toISOString();
      const markdownLines: string[] = [
        `# ${cleanTitle}`,
        `_${expertName}${profileLabel ? ` · ${profileLabel}` : ''} · ${threadMessages.length} messages · Saved ${new Date(savedAt).toLocaleDateString()}_`,
        '',
      ];
      for (const m of threadMessages) {
        const speaker = m.role === 'user' ? 'You' : expertName;
        markdownLines.push(`### ${speaker}`);
        markdownLines.push(m.content.trim());
        markdownLines.push('');
      }

      const transcriptSnapshot = {
        conversationTitle: cleanTitle,
        expertSlug: convExpertSlug,
        expertName,
        avatarUrl,
        astrologyMode: inferredMode,
        profileId: targetConv.profile_id || null,
        profileLabel,
        savedAt,
        messageCount: threadMessages.length,
        messages: threadMessages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          expert_used: m.expert_used || null,
          created_at: m.created_at || null,
          timingWidgets: m.suggestions_json?.timing_widgets || null,
          tarotSpread: m.suggestions_json?.tarot_spread || null,
          entityCitations: m.suggestions_json?.entity_citations || null,
        })),
      };

      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: cleanTitle,
          content: markdownLines.join('\n').trim(),
          source_type: sourceType,
          source_ref_id: `conv:${targetConv.id}`,
          profile_id: targetConv.profile_id || null,
          astrology_mode: inferredMode,
          note_type: 'conversation',
          transcript_json: transcriptSnapshot,
        }),
      });

      if (res.ok) {
        const savedData = await res.json().catch(() => ({}));
        setSavedTranscriptRevisions((prev) => ({
          ...prev,
          [targetConv.id]: {
            messageCount: threadMessages.length,
            lastMessageId: lastMsgId,
            noteId: String(savedData?.note?.id || ''),
            savedAt,
          },
        }));
        showTranscriptNotice(
          savedData?.unchanged ? 'Already saved to Notes' : 'Conversation saved to Notes'
        );
      } else {
        const errData = await res.json().catch(() => ({}));
        setErrorBanner(errData.error || 'Could not save conversation to Notes.');
      }
    } catch {
      setErrorBanner('Network error while saving conversation to Notes.');
    } finally {
      setSavingTranscriptConvId(null);
    }
  };

  const handleAskAnotherAstrologer = async ({
    target,
    questionText,
  }: {
    target: AskAnotherTarget;
    questionText: string;
  }) => {
    const cleanQ = questionText.trim();
    if (!cleanQ || askAnotherSubmitting) return;
    if (isPreviewMode) {
      setAskAnotherInitialQuestion(null);
      setErrorBanner('This is a preview, login to start chatting');
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      setErrorBanner('Please sign in to ask another astrologer.');
      return;
    }

    const inheritedProfileId =
      effectiveProfileId || activeConversation?.profile_id || null;

    setAskAnotherSubmitting(true);
    setErrorBanner(null);
    try {
      const nextTabId =
        tabs.length < MAX_ACTIVE_TABS
          ? `tab_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
          : activeTabId;

      if (target.kind === 'council') {
        const res = await fetch('/api/chat/conversations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            profile_id: inheritedProfileId,
            mode_type: 'reading',
            expert_slug: target.slug,
            pillar: 'council',
            is_active_tab: true,
            use_full_profile_memory: pendingMemory,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.conversation) {
          setErrorBanner(data.error || `Could not start chat with ${target.displayName}.`);
          return;
        }
        const rawCreated = data.conversation as ConversationRecord;
        saveLocalConvMeta(rawCreated.id, { pillar: 'council' });
        const createdConv: ConversationRecord = {
          ...rawCreated,
          pillar: 'council',
          expert_slug: target.slug,
          is_active_tab: true,
        };
        const targetMode: AstrologyMode = target.astrologyMode || 'vedic';
        const tabLabel = buildClientCouncilTitle(
          inheritedProfileId ? profiles.find((p) => p.id === inheritedProfileId) || null : null,
          target.slug,
          catalog
        );

        setConversations((prev) => [createdConv, ...prev.filter((c) => c.id !== createdConv.id)]);
        seededExpertRef.current = true;
        setExpertSlug(target.slug);
        setAstrologyMode(targetMode);
        setActiveConversation(createdConv);
        setPendingProfileId(null);
        setMessages([]);
        setHasMoreMessages(false);
        setAskLaterItems([]);
        setReplyTarget(null);
        setPendingTechnicalDirective(null);
        setSeededEntityContext(null);
        setPendingProfileConfirm(null);

        const newTab: ActiveChatTab = {
          tabId: nextTabId,
          pillar: 'council',
          conversationId: createdConv.id,
          label: tabLabel,
          expertSlug: target.slug,
        };
        setTabs((prev) => {
          if (prev.length < MAX_ACTIVE_TABS) {
            return [...prev, newTab];
          }
          return prev.map((t) => (t.tabId === activeTabId ? newTab : t));
        });
        setActiveTabId(nextTabId);
        setAskAnotherInitialQuestion(null);
        void handleSendMessage(cleanQ, createdConv);
      } else {
        const res = await fetch('/api/chat/companions/start', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            companionSlug: target.slug,
            forceNew: true,
            profileId: inheritedProfileId ?? undefined,
            clientLocalHour: new Date().getHours(),
            pinAsTab: true,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.conversation) {
          setErrorBanner(data.error || `Could not open ${target.displayName} right now.`);
          return;
        }
        const rawConv = data.conversation as ConversationRecord;
        const card = target.companionCard;
        const personaForMeta: CompanionPersona | null =
          rawConv.companion_persona_json ||
          (card
            ? {
                id: card.id,
                slug: card.slug,
                name: card.name,
                age: card.age,
                display_age_publicly: card.display_age_publicly,
                gender: card.sex,
                companion_type: 'friend',
                role_label: card.primary_expertise,
                background: card.full_bio,
                tagline: card.tagline,
                bio: card.short_bio,
                conversation_style: '',
                opening_message: '',
                system_prompt: '',
                avatar_url: card.avatar_url,
                monogram_palette: card.monogram_palette,
                ...(card.appearance ? { appearance: card.appearance } : {}),
                chat_style: card.chat_style,
                skill_level: card.skill_level,
                tts_voice_profile: card.tts_voice_profile,
                supports_listening_cue: card.supports_listening_cue,
              }
            : null);

        saveLocalConvMeta(rawConv.id, {
          pillar: 'companion',
          companion_type: rawConv.companion_type || 'friend',
          companion_slug: target.slug,
          companion_chat_mode: rawConv.companion_chat_mode || 'natural',
          companion_persona_json: personaForMeta,
        });

        const startedConv: ConversationRecord = {
          ...rawConv,
          pillar: 'companion',
          is_active_tab: true,
          companion_slug: rawConv.companion_slug || target.slug,
          companion_chat_mode: rawConv.companion_chat_mode || 'natural',
          companion_persona_json: personaForMeta,
        };

        const newTab: ActiveChatTab = {
          tabId: nextTabId,
          pillar: 'companion',
          conversationId: startedConv.id,
          label: target.displayName,
          companionSlug: target.slug,
          companionPersona: personaForMeta,
        };
        setTabs((prev) => {
          if (prev.length < MAX_ACTIVE_TABS) {
            return [...prev, newTab];
          }
          return prev.map((t) => (t.tabId === activeTabId ? newTab : t));
        });
        setActiveTabId(nextTabId);
        setSeededEntityContext(null);
        setPendingProfileConfirm(null);
        await activateStartedCompanionThread(
          startedConv,
          target.displayName,
          target.slug,
          null,
          false,
          nextTabId
        );
        setAskAnotherInitialQuestion(null);
        void handleSendMessage(cleanQ, startedConv);
      }
    } catch {
      setErrorBanner('Network error while starting a new consultation.');
    } finally {
      setAskAnotherSubmitting(false);
    }
  };

  const handleOpenHandoffFromCouncilMessage = useCallback(
    (msg: ChatMessageRecord) => {
      const msgExpert = msg.expert_used || expertSlug;
      const expertLabel = resolveCouncilDisplayName(msgExpert, catalog);
      const inferredMode: AstrologyMode =
        msgExpert === 'western_astrologer' ||
        msgExpert === 'modern_astrologer' ||
        msgExpert === 'hellenistic_astrologer'
          ? 'western'
          : normalizeCouncilSlug(msgExpert) === DEFAULT_COUNCIL_EXPERT_SLUG
          ? 'vedic'
          : astrologyMode;
      const firstLine = msg.content
        .replace(/^#+\s*/gm, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .split('\n')
        .find((line) => line.trim().length > 0)
        ?.trim()
        .slice(0, 90);
      const convTitle = activeConversation?.title?.trim();
      const title =
        convTitle &&
        convTitle.toLowerCase() !== 'new consultation' &&
        convTitle.toLowerCase() !== 'new chat'
          ? convTitle.slice(0, 110)
          : firstLine || `${expertLabel} Reading`;
      const profileLabel = activeProfile
        ? activeProfile.is_default
          ? activeProfile.short_name?.trim()
            ? `You (${activeProfile.short_name.trim()})`
            : 'You'
          : activeProfile.short_name?.trim() || activeProfile.name
        : null;

      setHandoffSource({
        title,
        rawContent: msg.content,
        expertSlug: msgExpert,
        expertLabel,
        astrologyMode: inferredMode,
        profileId: effectiveProfileId || null,
        profileLabel,
        conversationId: activeConversation?.id || null,
        messageId: msg.id,
      });
    },
    [
      activeConversation?.id,
      activeConversation?.title,
      activeProfile,
      astrologyMode,
      catalog,
      effectiveProfileId,
      expertSlug,
    ]
  );

  const handleConfirmCouncilHandoff = async (payload: CouncilHandoffConfirmPayload) => {
    setHandoffSubmittingSlug(payload.card.slug);
    try {
      snapshotActiveTabState(activeTabId);
      let destTabId =
        tabs.find(
          (t) => t.pillar === 'companion' && t.companionSlug === payload.card.slug
        )?.tabId ||
        tabs.find((t) => t.pillar === 'companion' && !t.conversationId)?.tabId ||
        tabs.find((t) => t.pillar === 'companion')?.tabId;

      if (!destTabId && tabs.length < MAX_ACTIVE_TABS) {
        const newCompTab: ActiveChatTab = {
          tabId: createUniqueTabId('companion'),
          pillar: 'companion',
          conversationId: null,
          companionSlug: payload.card.slug,
          label: payload.card.name,
          isCore: false,
        };
        setTabs((prev) => (prev.length < MAX_ACTIVE_TABS ? [...prev, newCompTab] : prev));
        destTabId = newCompTab.tabId;
      }

      await handleStartPresetCompanion(payload.card, {
        forceNew: false,
        targetTabId: destTabId,
        profileId: payload.source.profileId ?? null,
        handoffNote: payload.handoffNote,
        fromName: payload.source.expertLabel,
        handoffFullContext: payload.fullContext,
        handoffTitle: payload.title,
        handoffExpertLabel: payload.source.expertLabel,
        handoffExpertSlug: payload.source.expertSlug ?? null,
        handoffMessageId: payload.source.messageId ?? null,
        handoffConversationId: payload.source.conversationId ?? null,
        handoffAstrologyMode: payload.source.astrologyMode ?? null,
        rememberReadingNote: payload.rememberReadingNote,
      });

      setHandoffSource(null);
      if (!isPreviewMode) {
        await loadSharedReadingNotes(payload.source.profileId ?? null);
      }
    } finally {
      setHandoffSubmittingSlug(null);
    }
  };

  const handleDeleteSharedReadingNote = async (noteId: string) => {
    if (isPreviewMode) {
      setSharedReadingNotes((prev) => prev.filter((n) => n.id !== noteId));
      return;
    }
    const token = await getAccessToken();
    if (!token) return;
    setDeletingReadingNoteId(noteId);
    try {
      const res = await fetch(`/api/chat/reading-notes/${encodeURIComponent(noteId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setSharedReadingNotes((prev) => prev.filter((n) => n.id !== noteId));
      }
    } finally {
      setDeletingReadingNoteId(null);
    }
  };

  const handleSubmitSuggestion = (item: SuggestionItem) => {
    void handleSendMessage(item.text, undefined, item.technical_directive, {
      bypassClarification: Boolean(
        item.technical_directive || item.action === 'deep_audit' || item.playbook_id
      ),
      clarifiedPlaybookId: item.playbook_id,
      overrideDeepAudit: item.action === 'deep_audit',
      curatedStarter: true,
    });
  };

  const handleInsertSuggestion = (item: SuggestionItem) => {
    setDraftText(item.text);
    if (item.technical_directive) {
      setPendingTechnicalDirective({
        label: item.text,
        directive: item.technical_directive,
      });
    } else {
      setPendingTechnicalDirective(null);
    }
    setComposerFocusTrigger((n) => n + 1);
  };

  const handleInsertSuggestions = (items: SuggestionItem[]) => {
    const valid = items.filter((it) => it && typeof it.text === 'string' && it.text.trim());
    if (valid.length === 0) return;
    if (valid.length === 1) {
      handleInsertSuggestion(valid[0]);
      return;
    }
    const combinedText = valid
      .map((it, idx) => `${idx + 1}. ${it.text.trim()}`)
      .join('\n');
    setDraftText(combinedText);
    const directives = valid
      .map((it) => it.technical_directive?.trim())
      .filter((d): d is string => Boolean(d));
    if (directives.length > 0) {
      setPendingTechnicalDirective({
        label: `${valid.length} selected questions`,
        directive: directives.join(' | '),
      });
    } else {
      setPendingTechnicalDirective(null);
    }
    setComposerFocusTrigger((n) => n + 1);
  };

  const handleBookmarkSuggestions = async (
    entries: Array<{ item: SuggestionItem; tier: 'followup' | 'deeper_analysis' }>,
    sourceMessageId: string
  ) => {
    const incomingEntries = entries.filter(
      (entry) => entry?.item && typeof entry.item.text === 'string' && entry.item.text.trim()
    );
    if (incomingEntries.length === 0) return;

    const existingKeys = new Set(
      askLaterItems.map((entry) => entry.text.trim().toLowerCase())
    );
    const existingIds = new Set(askLaterItems.map((entry) => entry.id));

    const toAdd: AskLaterItem[] = [];
    for (const { item, tier } of incomingEntries) {
      const cleanText = item.text.trim();
      const key = cleanText.toLowerCase();
      const itemId =
        item.id || `ask_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      if (existingKeys.has(key) || existingIds.has(itemId)) continue;
      existingKeys.add(key);
      existingIds.add(itemId);
      toAdd.push({
        id: itemId,
        text: cleanText,
        tier,
        technical_directive: item.technical_directive,
        source_message_id: sourceMessageId,
        saved_at: new Date().toISOString(),
      });
    }

    if (toAdd.length === 0) return;

    const optimisticNext = [...toAdd, ...askLaterItems].slice(0, 50);
    setAskLaterItems(optimisticNext);
    setActiveConversation((prev) =>
      prev ? { ...prev, ask_later_json: optimisticNext } : prev
    );

    if (isPreviewMode || !activeConversation?.id) return;

    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(`/api/chat/conversations/${activeConversation.id}/ask-later`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'add_many',
          items: toAdd.map((entry) => ({
            id: entry.id,
            text: entry.text,
            tier: entry.tier,
            technical_directive: entry.technical_directive,
            source_message_id: entry.source_message_id,
          })),
        }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.persisted !== false && Array.isArray(data.items)) {
          setAskLaterItems(data.items as AskLaterItem[]);
          setActiveConversation((prev) =>
            prev ? { ...prev, ask_later_json: data.items as AskLaterItem[] } : prev
          );
        }
      }
    } catch {
      // Retain optimistic state on transient error
    }
  };

  const handleLoadMoreSuggestions = async (messageId: string) => {
    const applyUpdatedSuggestions = (nextSuggestions: MessageSuggestions) => {
      const nextFollowups = (nextSuggestions.followups || []).map((f) => f.text);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? { ...m, suggestions_json: nextSuggestions, followups_json: nextFollowups }
            : m
        )
      );
      for (const [tabKey, cached] of Object.entries(tabCacheRef.current)) {
        if (cached?.messages?.some((m) => m.id === messageId)) {
          tabCacheRef.current[tabKey] = {
            ...cached,
            messages: cached.messages.map((m) =>
              m.id === messageId
                ? { ...m, suggestions_json: nextSuggestions, followups_json: nextFollowups }
                : m
            ),
          };
        }
      }
    };

    if (isPreviewMode) {
      const targetMsg = messages.find((m) => m.id === messageId);
      const existingFollowups = targetMsg?.suggestions_json?.followups || [];
      const existingDeeper = targetMsg?.suggestions_json?.deeper_analysis || [];
      const seen = new Set(
        [...existingFollowups, ...existingDeeper].map((s) => s.text.trim().toLowerCase())
      );

      const sampleFollowups: SuggestionItem[] = [
        {
          id: `pf_${Date.now()}_1`,
          text: 'Which specific dates next month favor key conversations?',
        },
        {
          id: `pf_${Date.now()}_2`,
          text: 'What small daily habit best supports this planetary period?',
        },
        {
          id: `pf_${Date.now()}_3`,
          text: 'How might this transit show up in close partnerships?',
        },
        {
          id: `pf_${Date.now()}_4`,
          text: 'Where should I conserve energy over the coming quarter?',
        },
      ];
      const sampleDeeper: SuggestionItem[] = [
        {
          id: `pd_${Date.now()}_1`,
          text: 'Check D9 Navamsa strength and aspect on the 7th lord',
          technical_directive:
            'Inspect D9 Navamsa dignity and planetary aspects on the 7th house and its lord.',
        },
        {
          id: `pd_${Date.now()}_2`,
          text: 'Evaluate Ashtakavarga bindus for upcoming transit houses',
          technical_directive:
            'Review Bhinnashtakavarga and Sarvashtakavarga scores for active Gochar houses.',
        },
        {
          id: `pd_${Date.now()}_3`,
          text: 'Cross-check Pratyantardasha ruler via KP Sub-Lord cusps',
          technical_directive:
            'Analyze the active Pratyantardasha planet as KP Sub-Lord and its star-lord significations.',
        },
        {
          id: `pd_${Date.now()}_4`,
          text: 'Inspect Jaimini Chara Karakas for career and support shifts',
          technical_directive:
            'Examine Amatyakaraka and Atmakaraka placements in Rasi and Navamsa.',
        },
      ];

      const uniqueFollowups = sampleFollowups.filter(
        (item) => !seen.has(item.text.trim().toLowerCase())
      );
      const uniqueDeeper = sampleDeeper.filter(
        (item) => !seen.has(item.text.trim().toLowerCase())
      );
      applyUpdatedSuggestions({
        followups: [...existingFollowups, ...uniqueFollowups],
        deeper_analysis: [...existingDeeper, ...uniqueDeeper],
      });
      return;
    }

    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(`/api/chat/messages/${messageId}/suggestions/more`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setErrorBanner(errData.error || 'Could not generate more suggestions.');
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (data?.suggestions) {
        applyUpdatedSuggestions(data.suggestions as MessageSuggestions);
      }
    } catch {
      setErrorBanner('Network error while generating more suggestions.');
    }
  };

  const handleToggleAskLater = async (
    item: SuggestionItem,
    tier: 'followup' | 'deeper_analysis',
    sourceMessageId: string
  ) => {
    const normalizedText = item.text.trim().toLowerCase();
    const exists = askLaterItems.some(
      (entry) =>
        entry.id === item.id ||
        entry.text.trim().toLowerCase() === normalizedText
    );

    const optimisticNext: AskLaterItem[] = exists
      ? askLaterItems.filter(
          (entry) =>
            entry.id !== item.id &&
            entry.text.trim().toLowerCase() !== normalizedText
        )
      : [
          {
            id: item.id || `ask_${Date.now()}`,
            text: item.text.trim(),
            tier,
            technical_directive: item.technical_directive,
            source_message_id: sourceMessageId,
            saved_at: new Date().toISOString(),
          },
          ...askLaterItems,
        ].slice(0, 50);

    setAskLaterItems(optimisticNext);
    setActiveConversation((prev) =>
      prev ? { ...prev, ask_later_json: optimisticNext } : prev
    );

    if (isPreviewMode || !activeConversation?.id) return;

    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(`/api/chat/conversations/${activeConversation.id}/ask-later`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'toggle',
          item: {
            id: item.id,
            text: item.text,
            tier,
            technical_directive: item.technical_directive,
            source_message_id: sourceMessageId,
          },
        }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.persisted !== false && Array.isArray(data.items)) {
          setAskLaterItems(data.items as AskLaterItem[]);
          setActiveConversation((prev) =>
            prev ? { ...prev, ask_later_json: data.items as AskLaterItem[] } : prev
          );
        }
      }
    } catch {
      // Retain optimistic state on transient error
    }
  };

  const handleRemoveAskLaterItem = async (item: AskLaterItem) => {
    const normalizedText = item.text.trim().toLowerCase();
    const optimisticNext = askLaterItems.filter(
      (entry) =>
        entry.id !== item.id &&
        entry.text.trim().toLowerCase() !== normalizedText
    );
    setAskLaterItems(optimisticNext);
    setActiveConversation((prev) =>
      prev ? { ...prev, ask_later_json: optimisticNext } : prev
    );

    if (isPreviewMode || !activeConversation?.id) return;

    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(`/api/chat/conversations/${activeConversation.id}/ask-later`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'remove',
          item: { id: item.id, text: item.text },
        }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.persisted !== false && Array.isArray(data.items)) {
          setAskLaterItems(data.items as AskLaterItem[]);
          setActiveConversation((prev) =>
            prev ? { ...prev, ask_later_json: data.items as AskLaterItem[] } : prev
          );
        }
      }
    } catch {
      // Retain optimistic state on transient error
    }
  };

  const handleToggleLock = () => {
    const next = !isSidebarLocked;
    setIsSidebarLocked(next);
    localStorage.setItem(SIDEBAR_LOCK_STORAGE_KEY, String(next));
    if (next) {
      setIsSidebarCollapsed(false);
    }
  };

  const headerProfileName = getHeaderProfileLabel(
    activeProfile,
    activeConversation?.mode_type ||
      (expertSlug === 'learn_astrology' ? 'learn_astrology' : 'reading')
  );

  const activeTabConversationIds = useMemo(
    () =>
      tabs
        .map((t) => t.conversationId)
        .filter((id): id is string => Boolean(id)),
    [tabs]
  );

  const pastCompanionConversations = useMemo(
    () =>
      conversations.filter(
        (c) => c.pillar === 'companion' || Boolean(c.companion_persona_json)
      ),
    [conversations]
  );

  const recentPinnableConversations = useMemo(
    () => conversations.filter((c) => c.pillar !== 'clarity'),
    [conversations]
  );

  const isCompanionSetupMode = activePillar === 'companion' && !activeConversation;

  const sameProfileConversations = useMemo(() => {
    const targetProfileId = activeConversation
      ? activeConversation.profile_id || null
      : effectiveProfileId || null;
    const targetMode = activeConversation?.mode_type;

    return conversations
      .filter((c) => {
        if (c.pillar === 'companion' || c.pillar === 'clarity' || c.companion_persona_json) {
          return false;
        }
        const cid = c.profile_id || null;
        if (cid !== targetProfileId) return false;
        if (!targetProfileId && targetMode) {
          return c.mode_type === targetMode;
        }
        return true;
      })
      .sort((a, b) => {
        const tA = new Date(a.updated_at || a.created_at).getTime();
        const tB = new Date(b.updated_at || b.created_at).getTime();
        return tB - tA;
      });
  }, [conversations, activeConversation, effectiveProfileId]);

  const chatBridgeActionsRef = useRef<{
    onSelectConversation: (conversationId: string) => void;
    onToggleActiveTab: (conversation: ConversationRecord) => void;
    onCreateConversation: (
      profileId: string | null,
      modeType?: 'reading' | 'learn_astrology',
      expertSlugOverride?: string
    ) => void;
    onStartNewCompanion: () => void;
    onOpenClarity: () => void;
    onToggleBookmark: (conversation: ConversationRecord) => void;
    onRenameConversation: (conversationId: string, nextTitle: string) => void;
    onSaveConversationToNotes: (conversation: ConversationRecord) => void;
    onDeleteConversation: (conversationId: string) => void;
    onLoadFavorites: (profileId?: string) => void;
    onOpenAddChartModal: () => void;
    onStartCompanionBySlug: (slug: string) => void;
  }>({
    onSelectConversation: () => {},
    onToggleActiveTab: () => {},
    onCreateConversation: () => {},
    onStartNewCompanion: () => {},
    onOpenClarity: () => {},
    onToggleBookmark: () => {},
    onRenameConversation: () => {},
    onSaveConversationToNotes: () => {},
    onDeleteConversation: () => {},
    onLoadFavorites: () => {},
    onOpenAddChartModal: () => {},
    onStartCompanionBySlug: () => {},
  });

  chatBridgeActionsRef.current = {
    onSelectConversation: handleSelectSidebarConversation,
    onToggleActiveTab: handleToggleActiveTabFromSidebar,
    onCreateConversation: (pid, modeType, expertSlugOverride) => {
      if (expertSlugOverride) {
        setExpertSlug(normalizeCouncilSlug(expertSlugOverride));
      }
      const emptyCouncil = tabs.find((t) => t.pillar === 'council' && !t.conversationId);
      const anyCouncil = emptyCouncil || tabs.find((t) => t.pillar === 'council');
      if (anyCouncil && activeTabId !== anyCouncil.tabId) {
        activateTab(anyCouncil);
      } else if (!anyCouncil) {
        handleQuickAddTab();
      }
      void handleCreateConversation(pid, modeType, 'council');
    },
    onStartNewCompanion: () => handleOpenNewCompanionSetup(null),
    onOpenClarity: handleOpenClarityTab,
    onToggleBookmark: handleToggleBookmark,
    onRenameConversation: handleRenameConversation,
    onSaveConversationToNotes: (conv) => void handleSaveConversationToNotes(conv),
    onDeleteConversation: handleDeleteConversation,
    onLoadFavorites: loadFavorites,
    onOpenAddChartModal: () => handleOpenAddChartModal(),
    onStartCompanionBySlug: (slug) => void handleSwitchToReferredCompanion(slug, { mode: 'fresh' }),
  };

  useEffect(() => {
    if (!workspaceDir) return;
    workspaceDir.registerChatBridge({
      profiles,
      conversations,
      catalog,
      companionCatalog,
      activeConversationId: activeConversation?.id || null,
      activeTabConversationIds,
      maxActiveTabs: MAX_ACTIVE_TABS,
      favorites,
      searchQuery,
      sortBy,
      savedConversationIds,
      onSearchChange: setSearchQuery,
      onSortChange: setSortBy,
      onSelectConversation: (id) => chatBridgeActionsRef.current.onSelectConversation(id),
      onToggleActiveTab: (conv) => chatBridgeActionsRef.current.onToggleActiveTab(conv),
      onCreateConversation: (pid, modeType) => chatBridgeActionsRef.current.onCreateConversation(pid, modeType),
      onStartNewCompanion: () => chatBridgeActionsRef.current.onStartNewCompanion(),
      onOpenClarity: () => chatBridgeActionsRef.current.onOpenClarity(),
      onToggleBookmark: (conv) => chatBridgeActionsRef.current.onToggleBookmark(conv),
      onRenameConversation: (id, nextTitle) => chatBridgeActionsRef.current.onRenameConversation(id, nextTitle),
      onSaveConversationToNotes: (conv) => chatBridgeActionsRef.current.onSaveConversationToNotes(conv),
      onDeleteConversation: (id) => chatBridgeActionsRef.current.onDeleteConversation(id),
      onLoadFavorites: (pid) => chatBridgeActionsRef.current.onLoadFavorites(pid),
      onOpenAddChartModal: () => chatBridgeActionsRef.current.onOpenAddChartModal(),
    });
  }, [
    workspaceDir?.registerChatBridge,
    profiles,
    conversations,
    catalog,
    companionCatalog,
    activeConversation?.id,
    activeTabConversationIds,
    favorites,
    searchQuery,
    sortBy,
    savedConversationIds,
  ]);

  useEffect(() => {
    return () => {
      workspaceDir?.registerChatBridge(null);
    };
  }, [workspaceDir?.registerChatBridge]);

  useEffect(() => {
    if (!isWorkspaceVisible || !workspaceDir?.pendingChatLaunch) return;
    const launch = workspaceDir.pendingChatLaunch;
    workspaceDir.clearPendingChatLaunch();
    if (launch.kind === 'companion' && launch.companionSlug) {
      chatBridgeActionsRef.current.onStartCompanionBySlug(launch.companionSlug);
    } else if (launch.kind === 'expert' && launch.expertSlug) {
      chatBridgeActionsRef.current.onCreateConversation(
        launch.profileId ?? null,
        'reading',
        launch.expertSlug
      );
    } else {
      chatBridgeActionsRef.current.onCreateConversation(launch.profileId ?? null, 'reading');
    }
  }, [isWorkspaceVisible, workspaceDir?.pendingChatLaunch]);

  const hostedInWorkspaceSidebar = Boolean(workspaceDir?.isWorkspaceSidebarMounted);
  const activeSidebarTheme = useSidebarTheme();
  const activeExperienceAppearance =
    activePillar === 'companion'
      ? activeCompanionCard?.appearance ?? activeCompanionPersona?.appearance ?? null
      : null;
  const activeExperiencePalette =
    activePillar === 'companion'
      ? activeCompanionCard?.monogram_palette ?? activeCompanionPersona?.monogram_palette ?? null
      : null;
  const companionHasAtmosphere =
    activePillar === 'companion' && hasExperienceAtmosphere(activeExperienceAppearance);
  const effectiveBackdropMode =
    activePillar === 'companion'
      ? resolveEffectiveBackdropMode(activeExperienceAppearance, readerAtmosphere)
      : 'monograph';
  const hasCustomExperienceTheme =
    readerAtmosphere === 'on' &&
    Boolean(activeExperienceAppearance?.color_theme) &&
    activeExperienceAppearance?.color_theme?.mode !== 'default' &&
    Boolean(activeExperienceAppearance?.color_theme?.palette);
  const experienceThemeStyle = useMemo(
    () =>
      activePillar === 'companion'
        ? buildExperienceThemeStyle(
            activeExperienceAppearance,
            activeExperiencePalette,
            activeSidebarTheme,
            readerAtmosphere
          )
        : undefined,
    [activePillar, activeExperienceAppearance, activeExperiencePalette, activeSidebarTheme, readerAtmosphere]
  );
  const experienceWallpaperLayer = useMemo(
    () =>
      activePillar === 'companion'
        ? buildExperienceWallpaperLayer(activeExperienceAppearance, readerAtmosphere)
        : null,
    [activePillar, activeExperienceAppearance, readerAtmosphere]
  );
  const experienceAmbientGradient = useMemo(
    () =>
      activePillar === 'companion'
        ? buildExperienceAmbientGradient(
            activeExperienceAppearance,
            activeExperiencePalette,
            readerAtmosphere
          )
        : null,
    [activePillar, activeExperienceAppearance, activeExperiencePalette, readerAtmosphere]
  );

  // Gently tint the sidebar rail with the active companion's extracted palette (equality-guarded, zero loops)
  const setActiveExperienceNav = workspaceActivity?.setActiveExperienceNav;
  const activeNavBgVar = (experienceThemeStyle as Record<string, string> | undefined)?.['--cc-exp-nav-bg'] || '';
  const activeNavInkVar = (experienceThemeStyle as Record<string, string> | undefined)?.['--cc-exp-nav-ink'] || '';
  const activeAccentVar = (experienceThemeStyle as Record<string, string> | undefined)?.['--cc-exp-accent'] || '';
  useEffect(() => {
    if (embeddedPreview || !setActiveExperienceNav) return;
    if (isWorkspaceVisible && activePillar === 'companion' && hasCustomExperienceTheme && activeNavBgVar) {
      setActiveExperienceNav({
        navBg: activeNavBgVar,
        navInk: activeNavInkVar,
        accent: activeAccentVar,
      });
    } else if (isWorkspaceVisible) {
      setActiveExperienceNav(null);
    }
    return () => {
      // Cleared cleanly by next mounted workspace view
    };
  }, [
    embeddedPreview,
    isWorkspaceVisible,
    activePillar,
    hasCustomExperienceTheme,
    activeNavBgVar,
    activeNavInkVar,
    activeAccentVar,
    setActiveExperienceNav,
  ]);

  return (
    <div className="flex-1 min-h-0 flex w-full max-w-full overflow-hidden bg-[#FAF7F2]">
      {/* Profile-Grouped & Companion Collapsible/Lockable Sidebar (hidden on desktop when hosted inside unified WorkspaceSidebar) */}
      <ChatSidebar
        hideDesktopRail={hostedInWorkspaceSidebar}
        profiles={profiles}
        conversations={conversations}
        catalog={catalog}
        companionCatalog={companionCatalog}
        activeConversationId={activeConversation?.id || null}
        activeTabConversationIds={activeTabConversationIds}
        maxActiveTabs={MAX_ACTIVE_TABS}
        favorites={favorites}
        searchQuery={searchQuery}
        sortBy={sortBy}
        isLocked={isSidebarLocked}
        isCollapsed={isSidebarCollapsed}
        showMobileDrawer={isMobileNavOpen}
        onCloseMobileDrawer={closeMobileNav}
        portalContainerEl={mobileChatsHostEl}
        onToggleCollapse={() => setIsSidebarCollapsed(true)}
        onToggleLock={handleToggleLock}
        onSearchChange={setSearchQuery}
        onSortChange={setSortBy}
        onSelectConversation={handleSelectSidebarConversation}
        onToggleActiveTab={handleToggleActiveTabFromSidebar}
        onCreateConversation={(pid, modeType) => {
          const emptyCouncil = tabs.find((t) => t.pillar === 'council' && !t.conversationId);
          const anyCouncil = emptyCouncil || tabs.find((t) => t.pillar === 'council');
          if (anyCouncil && activeTabId !== anyCouncil.tabId) {
            activateTab(anyCouncil);
          } else if (!anyCouncil) {
            handleQuickAddTab();
          }
          void handleCreateConversation(pid, modeType, 'council');
        }}
        onStartNewCompanion={() => handleOpenNewCompanionSetup(null)}
        onOpenClarity={handleOpenClarityTab}
        onOpenAddChartModal={() => handleOpenAddChartModal()}
        onToggleBookmark={handleToggleBookmark}
        onRenameConversation={handleRenameConversation}
        onSaveConversationToNotes={(conv) => void handleSaveConversationToNotes(conv)}
        savedConversationIds={savedConversationIds}
        onDeleteConversation={handleDeleteConversation}
        onLoadFavorites={loadFavorites}
      />

      {/* Main Consultation Studio Pane (scoped CSS custom properties isolate each experience cleanly) */}
      <div
        data-experience-themed={hasCustomExperienceTheme ? 'custom' : 'default'}
        data-backdrop-mode={effectiveBackdropMode}
        style={{
          ...experienceThemeStyle,
          backgroundColor: 'var(--cc-exp-surface, #FAF7F2)',
          backgroundImage:
            !experienceWallpaperLayer && experienceAmbientGradient
              ? experienceAmbientGradient
              : undefined,
        }}
        className="relative isolate flex-1 flex flex-col min-w-0 h-full overflow-hidden"
      >
        {/* Lightweight static wallpaper + smart scrim (dark smoked or warm ivory, pointer-events-none) */}
        {experienceWallpaperLayer && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden"
          >
            <img
              src={experienceWallpaperLayer.url}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
              style={{
                opacity: experienceWallpaperLayer.opacity,
                filter:
                  experienceWallpaperLayer.blur > 0
                    ? `blur(${experienceWallpaperLayer.blur}px)`
                    : undefined,
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                backgroundColor: experienceWallpaperLayer.scrimRgba,
              }}
            />
          </div>
        )}

        {/* Slim Single-Line Pillar-Aware Header Strip + Flush Pull-Down Settings Drawer */}
        <div className="relative z-40 shrink-0">
        <div
          className="cc-exp-header-bar relative z-40 flex items-center justify-between gap-1.5 sm:gap-3 border-b border-[rgba(61,56,48,0.10)] px-2.5 sm:px-4 md:px-6 py-2"
          style={{
            backgroundColor: 'var(--cc-exp-header-bg, #FAF7F2)',
            borderBottomColor:
              hasCustomExperienceTheme || effectiveBackdropMode === 'observatory'
                ? 'var(--cc-exp-hairline, rgba(184, 150, 90, 0.28))'
                : undefined,
          }}
        >
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={openMobileNav}
              className="lg:hidden p-1.5 rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] text-[#3D3830] active:scale-[0.97] transition-all shrink-0 cursor-pointer"
              aria-label="Open chats and navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            {isSidebarCollapsed && !hostedInWorkspaceSidebar && (
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed(false)}
                aria-label="Expand consultation folders"
                className="hidden lg:inline-flex p-1.5 rounded-xl border border-[#3D3830]/12 text-[#5C5449] hover:text-[#3D3830] shrink-0 cursor-pointer"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}

            {/* Pillar-Aware Title Region */}
            {activePillar === 'companion' ? (
              <div ref={headerThreadMenuRef} className="relative flex items-center gap-1 min-w-0 flex-1">
                {activeCompanionPersona ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setProfileSheetCompanion(
                          buildSheetCardFromPersona(activeCompanionPersona, activeCompanionCard)
                        )
                      }
                      className="hidden md:flex group items-center gap-2.5 min-w-0 rounded-xl px-1.5 py-0.5 -ml-1.5 hover:bg-[#F1ECE3]/80 transition-colors text-left cursor-pointer"
                      aria-label={`View ${activeCompanionPersona.name}'s profile`}
                    >
                      <CompanionAvatar
                        name={activeCompanionPersona.name}
                        avatarUrl={
                          activeCompanionCard?.avatar_url ?? activeCompanionPersona.avatar_url
                        }
                        palette={
                          activeCompanionCard?.monogram_palette ??
                          activeCompanionPersona.monogram_palette
                        }
                        size="sm"
                        shape="circle"
                      />
                      <div className="min-w-0 flex items-center gap-2">
                        <h1 className="font-cc-display text-[15px] sm:text-base font-medium text-[#3D3830] truncate">
                          <span className="font-bold text-[#3D3830] group-hover:underline underline-offset-2">
                            {activeCompanionPersona.name}
                          </span>{' '}
                          <span className="text-[#5C5449]">
                            ·{' '}
                            {activeCompanionCard?.primary_expertise ||
                              activeCompanionPersona.role_label}
                          </span>
                        </h1>
                        {(activeCompanionCard?.is_admin_preview ||
                          activeCompanionCard?.is_active === false ||
                          activeConversation?.is_admin_preview ||
                          activeConversation?.companion_is_active === false) && (
                          <span className="inline-flex items-center rounded-md border border-[#8B7355]/30 bg-[#EAE3D7] px-2 py-0.5 text-[10px] font-medium text-[#8B7355] shrink-0">
                            Admin Preview · Inactive
                          </span>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowHeaderThreadMenu((v) => !v)}
                      aria-expanded={showHeaderThreadMenu}
                      aria-label={`${activeCompanionPersona.name} options`}
                      className="md:hidden group inline-flex items-center gap-1.5 min-w-0 max-w-full rounded-xl px-1.5 py-0.5 -ml-1 hover:bg-[#F1ECE3]/80 transition-colors text-left cursor-pointer"
                    >
                      <CompanionAvatar
                        name={activeCompanionPersona.name}
                        avatarUrl={
                          activeCompanionCard?.avatar_url ?? activeCompanionPersona.avatar_url
                        }
                        palette={
                          activeCompanionCard?.monogram_palette ??
                          activeCompanionPersona.monogram_palette
                        }
                        size="sm"
                        shape="circle"
                      />
                      <h1 className="font-cc-display text-[15px] font-bold text-[#3D3830] truncate min-w-0">
                        {activeCompanionPersona.name}
                      </h1>
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 text-[#8B8275] transition-transform duration-150 ${
                          showHeaderThreadMenu ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {showHeaderThreadMenu && (
                      <div className="md:hidden animate-cc-dropdown-down absolute left-0 top-full mt-1.5 z-40 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-xl overflow-hidden">
                        <div className="p-1.5 space-y-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setShowHeaderThreadMenu(false);
                              setProfileSheetCompanion(
                                buildSheetCardFromPersona(activeCompanionPersona, activeCompanionCard)
                              );
                            }}
                            className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 cursor-pointer"
                          >
                            <HeartHandshake className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
                            <span className="truncate">View {activeCompanionPersona.name}&apos;s profile</span>
                          </button>

                          {activeConversation && profiles.length > 0 && (
                            <div className="border-t border-[#3D3830]/10 pt-1 mt-1">
                              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8B8275]">
                                Charts
                              </p>
                              <div className="max-h-40 overflow-y-auto space-y-0.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowHeaderThreadMenu(false);
                                    void handleSwitchCompanionChart(null);
                                  }}
                                  className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs cursor-pointer ${
                                    !activeConversation.profile_id
                                      ? 'bg-[#F1ECE3] font-medium text-[#3D3830]'
                                      : 'text-[#5C5449] hover:bg-[#F1ECE3]/65'
                                  }`}
                                >
                                  <span className="truncate">Auto (You)</span>
                                  {!activeConversation.profile_id && (
                                    <Check className="h-3.5 w-3.5 text-[#2D6A4F] shrink-0" />
                                  )}
                                </button>
                                {profiles.map((p) => {
                                  const isSelected = activeConversation.profile_id === p.id;
                                  return (
                                    <button
                                      key={p.id}
                                      type="button"
                                      onClick={() => {
                                        setShowHeaderThreadMenu(false);
                                        void handleSwitchCompanionChart(p.id);
                                      }}
                                      className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs cursor-pointer ${
                                        isSelected
                                          ? 'bg-[#F1ECE3] font-medium text-[#3D3830]'
                                          : 'text-[#5C5449] hover:bg-[#F1ECE3]/65'
                                      }`}
                                    >
                                      <span className="truncate">
                                        {p.short_name?.trim() || p.name}
                                        {p.is_default ? ' · You' : ''}
                                      </span>
                                      {isSelected && (
                                        <Check className="h-3.5 w-3.5 text-[#2D6A4F] shrink-0" />
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {activeConversation && sharedReadingNotes.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowHeaderThreadMenu(false);
                                setShowSharedReadingNotesModal(true);
                              }}
                              className="w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 cursor-pointer"
                            >
                              <span className="inline-flex items-center gap-2 truncate">
                                <BookOpen className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
                                <span>Council notes</span>
                              </span>
                              <span className="font-mono text-[10px] tabular-nums text-[#8B8275]">
                                {sharedReadingNotes.length}
                              </span>
                            </button>
                          )}

                          {activeConversation && messages.length > 0 && (
                            <button
                              type="button"
                              disabled={savingTranscriptConvId === activeConversation.id}
                              onClick={() => {
                                setShowHeaderThreadMenu(false);
                                void handleSaveConversationToNotes(activeConversation);
                              }}
                              className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 disabled:opacity-50 cursor-pointer"
                            >
                              <BookmarkPlus className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
                              <span>Save chat to Notes</span>
                            </button>
                          )}

                          {activeConversation && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowHeaderThreadMenu(false);
                                handleStartNewTopicWithCurrentCompanion();
                              }}
                              className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 cursor-pointer"
                            >
                              <MessageSquarePlus className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
                              <span>New topic</span>
                            </button>
                          )}

                          {activeConversation && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowHeaderThreadMenu(false);
                                handleOpenNewCompanionSetup(null);
                              }}
                              className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 cursor-pointer"
                            >
                              <RefreshCw className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
                              <span>All {COMPANION_LABEL_PLURAL.toLowerCase()}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex items-center gap-2 min-w-0">
                    <HeartHandshake className="h-4 w-4 text-[#8B7355] shrink-0" />
                    <h1 className="font-cc-display text-[15px] sm:text-base font-medium text-[#3D3830] truncate">
                      <span className="font-bold text-[#3D3830]">{COMPANION_LABEL_PLURAL}</span>{' '}
                      <span className="hidden sm:inline text-[#5C5449]">· Choose someone to talk to</span>
                    </h1>
                  </div>
                )}
              </div>
            ) : activePillar === 'clarity' ? (
              <div ref={headerThreadMenuRef} className="relative flex items-center gap-2 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => {
                    if (messages.length > 0) setShowHeaderThreadMenu((v) => !v);
                  }}
                  aria-expanded={messages.length > 0 ? showHeaderThreadMenu : undefined}
                  className={`inline-flex items-center gap-1.5 min-w-0 rounded-xl px-1 py-0.5 -ml-1 ${
                    messages.length > 0 ? 'md:pointer-events-none hover:bg-[#F1ECE3]/80 cursor-pointer' : ''
                  }`}
                >
                  <Lightbulb className="h-4 w-4 text-[#B8965A] shrink-0" />
                  <h1 className="font-cc-display text-[15px] sm:text-base font-medium text-[#3D3830] truncate">
                    <span className="font-bold text-[#3D3830]">Clarity</span>{' '}
                    <span className="hidden sm:inline text-[#5C5449]">(Off-record sidekick)</span>
                  </h1>
                  {messages.length > 0 && (
                    <ChevronDown
                      className={`md:hidden h-3.5 w-3.5 shrink-0 text-[#8B8275] transition-transform duration-150 ${
                        showHeaderThreadMenu ? 'rotate-180' : ''
                      }`}
                    />
                  )}
                </button>
                {showHeaderThreadMenu && messages.length > 0 && (
                  <div className="md:hidden animate-cc-dropdown-down absolute left-0 top-full mt-1.5 z-40 w-52 rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-xl p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowHeaderThreadMenu(false);
                        handleResetClarity();
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
                      <span>Clear Clarity chat</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Council: Single-Line Profile (Chat Title) + Same-Profile Last-Chatted Switcher */
              <div ref={headerThreadMenuRef} className="relative flex items-center min-w-0 flex-1 max-w-2xl">
                <button
                  type="button"
                  onClick={() => setShowHeaderThreadMenu((v) => !v)}
                  aria-expanded={showHeaderThreadMenu}
                  aria-label="Switch conversations for this profile"
                  className="group inline-flex items-center gap-1 sm:gap-1.5 min-w-0 max-w-full rounded-xl px-1.5 sm:px-2 py-1 -ml-1.5 sm:-ml-2 hover:bg-[#F1ECE3]/80 transition-colors cursor-pointer text-left"
                >
                  <AstrologerAvatar
                    name={resolveCouncilDisplayName(expertSlug, catalog)}
                    slug={expertSlug}
                    avatarUrl={resolveCouncilExpertAvatarUrl(expertSlug, catalog)}
                    size="xs"
                  />
                  <h1 className="font-cc-display text-[15px] sm:text-base font-medium text-[#3D3830] truncate min-w-0">
                    {(() => {
                      const councilName = resolveCouncilDisplayName(expertSlug, catalog);
                      const fallbackDisplay = `${headerProfileName} (${councilName})`;
                      const rawConvTitle = activeConversation?.title?.trim() || '';
                      const isGenericOrEmpty =
                        !rawConvTitle ||
                        rawConvTitle.toLowerCase() === 'new consultation' ||
                        rawConvTitle.toLowerCase() === 'new chat';
                      const fullHeaderTitle = isGenericOrEmpty ? fallbackDisplay : rawConvTitle;
                      const parenMatch = fullHeaderTitle.match(/^(.+?)\s*(\([^()]+\))$/);
                      if (parenMatch) {
                        return (
                          <>
                            <span className="font-bold text-[#3D3830]">{parenMatch[1]}</span>
                            <span className="hidden sm:inline text-[#5C5449]"> {parenMatch[2]}</span>
                          </>
                        );
                      }
                      return (
                        <span className="font-bold text-[#3D3830]">{fullHeaderTitle}</span>
                      );
                    })()}
                  </h1>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 text-[#8B8275] group-hover:text-[#3D3830] transition-transform duration-150 ${
                      showHeaderThreadMenu ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {activeConversation?.profile_id && activeProfile && expertSlug !== 'learn_astrology' && (
                  <span
                    title={`This conversation is locked to ${headerProfileName}`}
                    className="ml-1.5 inline-flex items-center gap-1 rounded-full border border-[#8B7355]/30 bg-[#F3ECE0] px-2 py-0.5 text-[10px] font-semibold text-[#5C4A2C] shrink-0 max-w-[140px] sm:max-w-[200px]"
                  >
                    <Lock className="h-2.5 w-2.5 shrink-0 text-[#8B7355]" aria-hidden="true" />
                    <span className="truncate">
                      <span className="hidden sm:inline">Locked to </span>
                      {headerProfileName}
                    </span>
                  </span>
                )}

                {showHeaderThreadMenu && (
                  <div className="animate-cc-dropdown-down absolute left-0 top-full mt-1.5 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3.5 py-2 bg-[#F1ECE3]/80 border-b border-[#3D3830]/10">
                      <span className="text-[11px] font-medium text-[#5C5449] truncate">
                        {headerProfileName} · Last chatted
                      </span>
                      <span className="text-[10px] font-mono text-[#8B8275]">
                        {sameProfileConversations.length}
                      </span>
                    </div>

                    <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
                      {sameProfileConversations.length === 0 ? (
                        <p className="px-3 py-3 text-xs text-[#8B8275]">
                          No saved chats for {headerProfileName} yet.
                        </p>
                      ) : (
                        sameProfileConversations.map((conv) => {
                          const isActive = conv.id === activeConversation?.id;
                          return (
                            <button
                              key={conv.id}
                              type="button"
                              onClick={() => {
                                setShowHeaderThreadMenu(false);
                                handleSelectSidebarConversation(conv.id);
                              }}
                              className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-[#F1ECE3] text-[#3D3830]'
                                  : 'text-[#5C5449] hover:bg-[#F1ECE3]/60 hover:text-[#3D3830]'
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-[#3D3830] truncate">
                                  {conv.title}
                                </p>
                                <p className="text-[10px] text-[#8B8275] font-mono">
                                  {formatLastChatted(conv.updated_at || conv.created_at)}
                                </p>
                              </div>
                              {isActive && (
                                <Check className="h-3.5 w-3.5 text-[#2D6A4F] shrink-0" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>

                    <div className="border-t border-[#3D3830]/10 p-1.5 bg-[#FAF7F2] space-y-0.5">
                      {activeConversation && messages.length > 0 && (() => {
                        const rev = savedTranscriptRevisions[activeConversation.id];
                        const latestMsgId = messages[messages.length - 1]?.id || null;
                        const isSavedCurrent = Boolean(
                          rev &&
                            rev.messageCount === messages.length &&
                            rev.lastMessageId === latestMsgId
                        );
                        const isSavingThis = savingTranscriptConvId === activeConversation.id;
                        return (
                          <button
                            type="button"
                            disabled={isSavingThis}
                            onClick={() => void handleSaveConversationToNotes(activeConversation)}
                            className={`w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold hover:bg-[#EAE3D7]/70 disabled:opacity-50 transition-colors cursor-pointer ${
                              isSavedCurrent ? 'text-[#2D6A4F]' : 'text-[#3D3830]'
                            }`}
                          >
                            {isSavingThis ? (
                              <Loader2 className="h-3.5 w-3.5 text-[#8B7355] animate-spin shrink-0" />
                            ) : isSavedCurrent ? (
                              <BookmarkCheck className="h-3.5 w-3.5 text-[#2D6A4F] shrink-0" />
                            ) : (
                              <BookmarkPlus className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
                            )}
                            <span className="truncate">
                              {isSavingThis
                                ? 'Saving chat…'
                                : isSavedCurrent
                                  ? 'Saved to Notes'
                                  : 'Save chat to Notes'}
                            </span>
                          </button>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => {
                          setShowHeaderThreadMenu(false);
                          setShowAskLaterDrawer(true);
                        }}
                        className="w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 truncate">
                          <Star
                            className={`h-3.5 w-3.5 shrink-0 ${
                              askLaterItems.length > 0
                                ? 'text-[#D4A017] fill-[#D4A017]'
                                : 'text-[#8B7355]'
                            }`}
                          />
                          <span>Ask later</span>
                        </span>
                        {askLaterItems.length > 0 && (
                          <span className="font-mono text-[10px] tabular-nums font-semibold text-[#5C5449] bg-[#EAE3D7] rounded-full px-1.5 py-0.5">
                            {askLaterItems.length}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowHeaderThreadMenu(false);
                          if (isPreviewMode) {
                            handleNewChat();
                          } else {
                            void handleCreateConversation(
                              effectiveProfileId || null,
                              activeConversation?.mode_type === 'learn_astrology' ||
                              expertSlug === 'learn_astrology'
                                ? 'learn_astrology'
                                : 'reading',
                              'council'
                            );
                          }
                        }}
                        className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 transition-colors cursor-pointer"
                      >
                        <MessageSquarePlus className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
                        <span className="truncate">New chat for {headerProfileName}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">

            {activePillar === 'companion' && activeConversation && profiles.length > 0 && (
              <div ref={companionChartMenuRef} className="hidden md:block relative shrink-0">
                <Tooltip
                  content={
                    messages.length > 0
                      ? 'Charts — selecting another chart starts a new chat'
                      : 'Charts — choose chart for this conversation'
                  }
                  placement="bottom"
                >
                  <button
                    type="button"
                    aria-expanded={showCompanionChartMenu}
                    aria-haspopup="listbox"
                    onClick={() => setShowCompanionChartMenu((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] px-2 sm:px-2.5 py-1.5 text-[11px] font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <UserCheck className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
                    <span className="hidden sm:inline truncate max-w-[125px]">
                      Charts
                      {companionFocusedProfile
                        ? `: ${companionFocusedProfile.short_name?.trim() || companionFocusedProfile.name}`
                        : ''}
                    </span>
                    <span className="sm:hidden truncate max-w-[54px]">
                      Charts
                    </span>
                    <ChevronDown
                      className={`h-3 w-3 text-[#8B8275] shrink-0 transition-transform duration-150 ${
                        showCompanionChartMenu ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </Tooltip>

                {showCompanionChartMenu && (
                  <div
                    role="listbox"
                    aria-label="Charts"
                    className="animate-cc-dropdown-down absolute right-0 top-full mt-1.5 z-40 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-xl overflow-hidden"
                  >
                    <div className="px-3.5 py-2 bg-[#F1ECE3]/80 border-b border-[#3D3830]/10">
                      <p className="text-[11px] font-bold text-[#3D3830] truncate">
                        Charts
                      </p>
                      <p className="text-[10.5px] text-[#6E665B]">
                        {messages.length > 0
                          ? `Selecting another chart starts a new chat with ${activeCompanionPersona?.name || 'this consultant'}.`
                          : `Choose a chart for ${activeCompanionPersona?.name || 'this consultant'}.`}
                      </p>
                    </div>
                    <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
                      <button
                        type="button"
                        role="option"
                        aria-selected={!activeConversation.profile_id}
                        onClick={() => void handleSwitchCompanionChart(null)}
                        className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                          !activeConversation.profile_id
                            ? 'bg-[#F1ECE3] text-[#3D3830] font-medium'
                            : 'text-[#5C5449] hover:bg-[#F1ECE3]/65 hover:text-[#3D3830]'
                        }`}
                      >
                        <span className="truncate">
                          Auto (You
                          {defaultYouProfile
                            ? ` — ${defaultYouProfile.short_name?.trim() || defaultYouProfile.name}`
                            : ''}
                          )
                        </span>
                        {!activeConversation.profile_id && (
                          <Check className="h-3.5 w-3.5 text-[#2D6A4F] shrink-0" />
                        )}
                      </button>

                      {profiles.map((p) => {
                        const isSelected = activeConversation.profile_id === p.id;
                        const label = p.short_name?.trim() || p.name;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => void handleSwitchCompanionChart(p.id)}
                            className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#F1ECE3] text-[#3D3830] font-medium'
                                : 'text-[#5C5449] hover:bg-[#F1ECE3]/65 hover:text-[#3D3830]'
                            }`}
                          >
                            <span className="truncate">
                              {label}
                              {p.is_default ? ' · You' : ''}
                            </span>
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 text-[#2D6A4F] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activePillar === 'companion' &&
              activeConversation &&
              sharedReadingNotes.length > 0 && (
                <Tooltip
                  content={`View Council reading notes shared with ${COMPANION_LABEL_PLURAL.toLowerCase()}`}
                  placement="bottom"
                >
                  <button
                    type="button"
                    onClick={() => setShowSharedReadingNotesModal(true)}
                    aria-label="Council reading notes"
                    className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] px-2 sm:px-2.5 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#8B7355]" />
                    <span className="hidden md:inline">Council notes</span>
                    <span className="font-mono tabular-nums text-[10px] text-[#8B8275]">
                      {sharedReadingNotes.length}
                    </span>
                  </button>
                </Tooltip>
              )}

            {activePillar === 'companion' && activeConversation && (
              <Tooltip content="Start a fresh topic thread" placement="bottom">
                <button
                  type="button"
                  onClick={handleStartNewTopicWithCurrentCompanion}
                  aria-label="Start a fresh topic thread"
                  className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] px-2 sm:px-2.5 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5 text-[#8B7355]" />
                  <span className="hidden sm:inline">New topic</span>
                </button>
              </Tooltip>
            )}

            {activePillar === 'companion' && activeConversation && (
              <Tooltip content={`Browse all ${COMPANION_LABEL_PLURAL.toLowerCase()}`} placement="bottom">
                <button
                  type="button"
                  onClick={() => handleOpenNewCompanionSetup(null)}
                  className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#8B7355]" />
                  <span className="hidden sm:inline">All {COMPANION_LABEL_PLURAL.toLowerCase()}</span>
                </button>
              </Tooltip>
            )}

            {activePillar === 'clarity' && messages.length > 0 && (
              <Tooltip content="Clear Clarity sidekick chat" placement="bottom">
                <button
                  type="button"
                  onClick={handleResetClarity}
                  className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#8B7355]" />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              </Tooltip>
            )}


            {activePillar === 'companion' && activeConversation && messages.length > 0 && (() => {
              const rev = savedTranscriptRevisions[activeConversation.id];
              const latestMsgId = messages[messages.length - 1]?.id || null;
              const isSavedCurrent = Boolean(
                rev &&
                  rev.messageCount === messages.length &&
                  rev.lastMessageId === latestMsgId
              );
              const isSavingThis = savingTranscriptConvId === activeConversation.id;
              return (
                <Tooltip
                  content={
                    isSavingThis
                      ? 'Saving chat…'
                      : isSavedCurrent
                        ? 'Saved to Notes'
                        : 'Save chat to Notes'
                  }
                  placement="bottom"
                >
                  <button
                    type="button"
                    disabled={isSavingThis}
                    onClick={() => void handleSaveConversationToNotes(activeConversation)}
                    aria-label={isSavedCurrent ? 'Saved to Notes' : 'Save chat to Notes'}
                    className={`hidden md:inline-flex p-1.5 rounded-xl border transition-all disabled:opacity-50 active:scale-[0.96] cursor-pointer ${
                      isSavedCurrent
                        ? 'border-[rgba(45,106,79,0.32)] bg-[#F2F7F4] text-[#2D6A4F]'
                        : 'border-[#3D3830]/12 bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3]'
                    }`}
                  >
                    {isSavingThis ? (
                      <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
                    ) : isSavedCurrent ? (
                      <BookmarkCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    ) : (
                      <BookmarkPlus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    )}
                  </button>
                </Tooltip>
              );
            })()}

            {!isCompanionSetupMode && (
              <Tooltip content="Search within conversation" placement="bottom">
                <button
                  type="button"
                  onClick={handleOpenInChatSearch}
                  aria-label="Search within conversation"
                  className={`p-1.5 rounded-xl border transition-all active:scale-[0.96] cursor-pointer ${
                    showInChatSearch
                      ? 'border-[#3D3830]/25 bg-[#F1ECE3] text-[#3D3830]'
                      : 'border-[#3D3830]/12 bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830]'
                  }`}
                >
                  <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              </Tooltip>
            )}

            <div className="relative shrink-0">
              <Tooltip
                content={
                  isPreviewMode
                    ? 'Design Preview Mode'
                    : appUser?.email
                    ? `Signed in as ${appUser.email}`
                    : 'Account'
                }
                placement="bottom"
              >
                <button
                  ref={accountBtnRef}
                  type="button"
                  aria-expanded={showAccountCard}
                  aria-haspopup="dialog"
                  onClick={() => {
                    setShowAccountCard((prev) => {
                      const next = !prev;
                      if (next) setShowChatSettings(false);
                      return next;
                    });
                  }}
                  aria-label={
                    isPreviewMode
                      ? 'Account preview settings'
                      : appUser?.email
                      ? `Signed in as ${appUser.email}`
                      : 'Open account settings'
                  }
                  className="inline-flex items-center gap-2 rounded-full border border-[#3D3830]/12 bg-[#FDFBF7] p-0.5 md:pr-2.5 text-[#3D3830] hover:border-[#8B7355]/45 active:scale-[0.97] transition-all cursor-pointer cc-focus-ring"
                >
                  <UserAvatar size="xs" />
                  <span className="hidden md:inline max-w-[160px] lg:max-w-[200px] truncate text-[11px] font-medium text-[#5C5449]">
                    {isPreviewMode
                      ? 'Preview'
                      : getUserProfileDisplayLabel(appUser, 'Signed in')}
                  </span>
                </button>
              </Tooltip>

              <AccountDropdownCard
                isOpen={showAccountCard}
                onClose={() => setShowAccountCard(false)}
                triggerRef={accountBtnRef}
                catalog={catalog}
              />
            </div>
          </div>
        </div>

        {/* Animated Pull-Down Settings Handle & Drawer (overlay — never shifts scroll) */}
        <ChatSettingsDrawer
          isOpen={showChatSettings}
          onToggle={() => {
            setShowChatSettings((prev) => {
              const next = !prev;
              if (next) setShowAccountCard(false);
              return next;
            });
          }}
          onClose={() => setShowChatSettings(false)}
          activePillar={activePillar}
          isThreadLocked={isThreadLocked}
          catalog={catalog}
          profiles={profiles}
          activeProfileId={effectiveProfileId}
          expertSlug={expertSlug}
          astrologyMode={astrologyMode}
          responseMode={responseMode}
          readingFont={readingFont}
          fontSize={chatFontSize}
          userNumericFont={userNumericFont}
          platformNumericFont={chatbotConfig?.chat_numeric_font || 'dm_sans'}
          languageSlug={languageSlug}
          suggestionsAutoExpand={suggestionsAutoExpand}
          useFullProfileMemory={effectiveMemory}
          onSwitchProfile={handleSwitchProfileBeforeStart}
          onChangeExpert={(nextExpert) => {
            seededExpertRef.current = true;
            setExpertSlug(nextExpert);
          }}
          onChangeAstrologyMode={handleChangeChatAstrologyMode}
          onChangeResponseMode={handleChangeResponseMode}
          onChangeReadingFont={handleChangeReadingFont}
          onChangeFontSize={handleChangeChatFontSize}
          onChangeNumericFont={handleChangeChatNumericFont}
          onChangeLanguage={handleQuickLanguageChange}
          onToggleSuggestionsExpanded={handleToggleSuggestionsExpanded}
          onToggleMemory={handleToggleMemory}
          onOpenMemoryInspector={() => setShowMemoryInspector(true)}
          hasExperienceAtmosphere={companionHasAtmosphere}
          readerAtmosphere={readerAtmosphere}
          onToggleReaderAtmosphere={handleToggleReaderAtmosphere}
        />
        </div>

        {/* In-Chat Keyword Search Bar */}
        {showInChatSearch && !isCompanionSetupMode && (
          <div className="animate-cc-drawer-in flex items-center gap-2 border-b border-[#3D3830]/10 bg-[#F1ECE3]/80 px-4 md:px-7 py-2">
            <Search className="h-3.5 w-3.5 text-[#8B8275] shrink-0" />
            <input
              ref={inChatSearchInputRef}
              type="text"
              value={inChatQuery}
              onChange={(e) => {
                setInChatQuery(e.target.value);
                setActiveMatchIdx(0);
              }}
              placeholder="Find keywords in this conversation..."
              className="flex-1 min-w-0 bg-transparent text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none"
            />

            {inChatQuery.trim() && (
              <span className="text-[11px] font-mono tabular-nums text-[#8B8275] shrink-0">
                {matchedMessageIds.length > 0
                  ? `${(activeMatchIdx % matchedMessageIds.length) + 1} of ${matchedMessageIds.length}`
                  : '0 matches'}
              </span>
            )}

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={matchedMessageIds.length === 0}
                onClick={() => handleStepMatch(-1)}
                aria-label="Previous match"
                className="p-1 rounded-lg text-[#5C5449] hover:bg-[#FAF7F2] disabled:opacity-35"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={matchedMessageIds.length === 0}
                onClick={() => handleStepMatch(1)}
                aria-label="Next match"
                className="p-1 rounded-lg text-[#5C5449] hover:bg-[#FAF7F2] disabled:opacity-35"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowInChatSearch(false);
                  setInChatQuery('');
                  setActiveMatchIdx(0);
                }}
                aria-label="Close in-chat search"
                className="p-1 rounded-lg text-[#8B8275] hover:text-[#3D3830]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Error Notification */}
        {errorBanner && (
          <div className="mx-4 md:mx-8 mt-3 flex items-center justify-between gap-3 rounded-2xl bg-[#7A3E36]/10 border border-[#7A3E36]/20 px-4 py-2.5 text-xs text-[#7A3E36]">
            <span>{errorBanner}</span>
            <div className="flex items-center gap-3 shrink-0">
              {isPreviewMode ? (
                <Link to="/app/login" className="underline font-medium">
                  Login
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setErrorBanner(null)}
                  className="text-[#7A3E36]/75 hover:text-[#7A3E36] cursor-pointer"
                  aria-label="Dismiss error"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Main Viewport: Companion Matching Engine OR Message Thread */}
        {isCompanionSetupMode ? (
          <CompanionSetupView
            key={`${activeTabId}-${companionSetupKey}`}
            initialArchetype={companionSetupArchetype}
            pastCompanionConversations={pastCompanionConversations}
            archetypeConfigs={chatbotConfig?.companion_archetypes}
            companionCatalog={companionCatalog}
            isPreviewMode={isPreviewMode}
            getAccessToken={getAccessToken}
            onSelectPastCompanion={(convId) => handleSelectSidebarConversation(convId)}
            onStartWithCompanion={handleStartWithCompanion}
            onStartPresetCompanion={handleStartPresetCompanion}
            onStartCustomBySlug={handleStartCustomBySlug}
            onCatalogLoaded={(cards) => setCompanionCatalog(cards)}
          />
        ) : (
          <div
            className={`cc-exp-thread-surface flex-1 min-h-0 flex flex-col w-full ${
              effectiveBackdropMode === 'framed'
                ? 'px-2 sm:px-4 md:px-6 pt-2.5 pb-1'
                : ''
            }`}
          >
          <div
            className={
              effectiveBackdropMode === 'framed'
                ? 'cc-exp-reading-sheet flex-1 min-h-0 flex flex-col w-full max-w-4xl mx-auto rounded-2xl overflow-hidden'
                : 'flex-1 min-h-0 flex flex-col w-full'
            }
          >
          <MessageThread
            activePillar={activePillar}
            activeCompanionPersona={activeCompanionPersona}
            activeCompanionCard={activeCompanionCard}
            companionCatalog={companionCatalog}
            activeGuideUi={activeGuideUi}
            onOpenCompanionProfile={(card) => {
              if (card) {
                setProfileSheetCompanion(card);
              } else if (activeCompanionPersona) {
                setProfileSheetCompanion(
                  buildSheetCardFromPersona(activeCompanionPersona, activeCompanionCard)
                );
              }
            }}
            onReactToMessage={(msg, nextReaction) =>
              void handleReactToMessage(msg, nextReaction)
            }
            onSwitchToReferredCompanion={(slug, options) =>
              void handleSwitchToReferredCompanion(slug, options)
            }
            onSelectClarityPrompt={(prompt) => void handleSendMessage(prompt)}
            conversation={activeConversation}
            profile={activePillar === 'council' ? activeProfile : null}
            profiles={profiles}
            generalReadyMode={generalReadyMode}
            messages={messages}
            hasMoreMessages={hasMoreMessages}
            loadingEarlierMessages={loadingEarlierMessages}
            streamingText={streamingText}
            streamingStatus={streamingStatus}
            streamingTimingWidgets={streamingTimingWidgets}
            streamingTarotSpread={streamingTarotSpread}
            freshTarotMsgIds={freshTarotMsgIds}
            isStreaming={isStreaming}
            catalog={catalog}
            fontSize={chatFontSize}
            readingFont={readingFont}
            numericFont={
              userNumericFont === 'default'
                ? chatbotConfig?.chat_numeric_font || 'dm_sans'
                : userNumericFont
            }
            languageSlug={languageSlug}
            responseMode={responseMode}
            translationsByKey={messageTranslations}
            translatingMsgKeys={translatingMsgKeys}
            translationErrors={translationErrors}
            activeLangOverrideByMsg={activeLangOverrideByMsg}
            onTranslateMessage={(msg, mode, targetLang) =>
              void handleTranslateMessage(msg, mode, targetLang)
            }
            onShowOriginalMessage={handleShowOriginalMessage}
            searchQuery={inChatQuery}
            activeMatchMessageId={activeMatchMessageId}
            pendingProfileConfirm={pendingProfileConfirm}
            inlineChartCreation={inlineChartCreation}
            onLoadEarlierMessages={() => void handleLoadEarlierMessages()}
            onReplyToMessage={(msg) => setReplyTarget(msg)}
            onToggleStar={handleToggleStar}
            onToggleExclude={handleToggleExclude}
            onDeleteMessage={handleDeleteMessage}
            onSelectFollowUp={(q) =>
              void handleSendMessage(q, undefined, undefined, { curatedStarter: true })
            }
            onSubmitSuggestion={handleSubmitSuggestion}
            onInsertSuggestion={handleInsertSuggestion}
            onInsertSuggestions={handleInsertSuggestions}
            onToggleAskLater={(item, tier, msgId) =>
              void handleToggleAskLater(item, tier, msgId)
            }
            onBookmarkSuggestions={(entries, msgId) =>
              void handleBookmarkSuggestions(entries, msgId)
            }
            onLoadMoreSuggestions={handleLoadMoreSuggestions}
            askLaterItems={askLaterItems}
            suggestionsDefaultExpanded={suggestionsDefaultExpanded}
            onToggleSuggestionsExpanded={handleToggleSuggestionsExpanded}
            onSelectProfile={handleSelectProfileFromEmpty}
            onOpenAddChartModal={() => handleOpenAddChartModal()}
            onSelectGeneralChart={handleSelectGeneralChartFromEmpty}
            onConfirmPendingProfile={(draft) => void handleConfirmPendingProfile(draft)}
            onEditPendingProfile={(draft) => handleOpenAddChartModal(draft, true)}
            welcomeTitle={activeGuideUi?.welcome_title ?? chatbotConfig?.welcome_title}
            welcomeSubtitle={activeGuideUi?.welcome_subtitle ?? chatbotConfig?.welcome_subtitle}
            generalReadyMessage={
              activeGuideUi?.general_ready_message ?? chatbotConfig?.general_ready_message
            }
            enableListen={
              activeGuideUi?.features?.listen_tts ?? chatbotConfig?.features?.listen_tts ?? true
            }
            enableWhatsappShare={
              activeGuideUi?.features?.whatsapp_share ??
              chatbotConfig?.features?.whatsapp_share ??
              true
            }
            enableFollowups={
              activePillar === 'companion'
                ? (activeCompanionCard?.suggestions_enabled ?? true) &&
                  (activeGuideUi
                    ? activeGuideUi.suggestions_enabled &&
                      activeGuideUi.features?.followups !== false
                    : chatbotConfig?.features?.followups ?? true)
                : activeGuideUi
                ? activeGuideUi.suggestions_enabled && activeGuideUi.features?.followups !== false
                : activePillar === 'council' &&
                  (chatbotConfig?.features?.followups ?? true) &&
                  ((suggestionsConfig?.followups_enabled ?? true) ||
                    (suggestionsConfig?.deeper_analysis_enabled ?? true))
            }
            astrologyMode={astrologyMode}
            expertSlug={expertSlug}
            onChangeExpert={(nextExpert) => {
              const normalizedNext = normalizeCouncilSlug(nextExpert);
              seededExpertRef.current = true;
              setExpertSlug(normalizedNext);
              if (!isThreadLocked) {
                if (
                  normalizedNext === 'western_astrologer' ||
                  normalizedNext === 'modern_astrologer' ||
                  normalizedNext === 'hellenistic_astrologer'
                ) {
                  setAstrologyMode('western');
                } else if (
                  normalizedNext === DEFAULT_COUNCIL_EXPERT_SLUG ||
                  normalizedNext === 'parashari' ||
                  normalizedNext === 'kp_precision' ||
                  normalizedNext === 'jaimini'
                ) {
                  setAstrologyMode('vedic');
                }
                const nextLabel =
                  activeConversation || activeProfile || generalReadyMode
                    ? buildClientCouncilTitle(activeProfile, normalizedNext, catalog)
                    : resolveCouncilDisplayName(normalizedNext, catalog);
                setTabs((prev) =>
                  prev.map((t) =>
                    t.tabId === activeTabId &&
                    t.pillar === 'council' &&
                    !t.customLabel
                      ? { ...t, label: nextLabel, expertSlug: normalizedNext }
                      : t
                  )
                );
              }
            }}
            onSelectClarificationChip={(chip) => void handleSelectClarificationChip(chip)}
            onSelectPartnerProfileForClarification={(partnerId, originalQ) =>
              handleSelectPartnerProfileForClarification(partnerId, originalQ)
            }
            onContinueWithoutDetails={handleContinueWithoutDetails}
            onSaveToNotes={(msg) => void handleSaveMessageToNotes(msg)}
            savedNoteMsgIds={savedNoteMsgIds}
            savingNoteMsgId={savingNoteMsgId}
            onHandoffToCompanion={handleOpenHandoffFromCouncilMessage}
            onInspectEntityCitation={(citation) => {
              const targetProf =
                activePillar === 'companion' ? companionFocusedProfile : activeProfile;
              const resolvedPid = citation.profileId || targetProf?.id;
              if (!resolvedPid) return;
              const matchedProf = profiles.find((p) => p.id === resolvedPid) || targetProf;
              setExplorerFocus({
                profileId: resolvedPid,
                profileLabel: matchedProf?.short_name?.trim() || matchedProf?.name || null,
                expectedChartVersion: citation.chartVersion || null,
                entityRef: citation.uri,
                sliceKey: (citation.sliceKey as ChartIntelligenceSliceKey) || null,
                pillarId: citation.pillarId || null,
                viewId: citation.viewId || null,
              });
              setExplorerOpen(true);
            }}
            isAdmin={canUseAdminInspector}
            onInspectMessage={
              canUseAdminInspector ? (msg) => void handleInspectMessage(msg) : undefined
            }
            failedTurn={failedTurn}
            onRetryFailedTurn={() => void handleRetryFailedTurn()}
            onEditFailedTurn={() => void handleEditFailedTurn()}
            onDismissFailedTurn={() => void handleDismissFailedTurn()}
            onInspectFailedTurn={
              canUseAdminInspector ? (ft) => void handleInspectFailedTurn(ft) : undefined
            }
            onAskAnotherAstrologer={(msg) => setAskAnotherInitialQuestion(msg.content)}
            highlightedMsgId={highlightedMsgId}
            onOpenBirthChart={
              (activePillar === 'council' && activeProfile) ||
              (activePillar === 'companion' && activeConversation && companionFocusedProfile)
                ? () => {
                    const targetProf =
                      activePillar === 'companion' ? companionFocusedProfile : activeProfile;
                    if (!targetProf) return;
                    setBirthChartTarget({
                      profileId: targetProf.id,
                      profileLabel: targetProf.short_name?.trim() || targetProf.name,
                    });
                    setBirthChartOpen(true);
                  }
                : undefined
            }
            birthChartOpen={birthChartOpen}
            questionCount={userQuestions.length}
            onToggleQuestionIndex={
              !isCompanionSetupMode ? () => setShowQuestionIndex((v) => !v) : undefined
            }
            questionIndexOpen={showQuestionIndex}
            isComposerMinimized={isComposerMinimized}
            floatingRailBottomClass={
              isComposerMinimized ? 'bottom-14 sm:bottom-16' : 'bottom-32 sm:bottom-36'
            }
          />
          </div>
          </div>
        )}

        {/* Question Index Overlay (opened from floating right reading rail — available from 1st question) */}
        {!isCompanionSetupMode && showQuestionIndex && userQuestions.length >= 1 && (
          <div ref={questionIndexRef}>
            {/* Mobile bottom sheet */}
            <div
              className="md:hidden fixed inset-0 z-50 flex items-end bg-[#3D3830]/40 backdrop-blur-[1px]"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowQuestionIndex(false);
              }}
            >
              <div className="w-full max-h-[70dvh] flex flex-col rounded-t-3xl border-t border-[#3D3830]/15 bg-[#FAF7F2] shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#3D3830]/10 bg-[#FDFBF7]">
                  <span className="text-xs font-medium text-[#3D3830]">
                    Questions ({userQuestions.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowQuestionIndex(false)}
                    aria-label="Close question index"
                    className="p-1 rounded-lg text-[#8B8275] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
                  {userQuestions.map((q, i) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => handleJumpToQuestion(q.id)}
                      className="w-full flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-left hover:bg-[#F1ECE3] active:bg-[#EAE3D7] transition-colors cursor-pointer"
                    >
                      <span className="font-mono tabular-nums text-[11px] font-medium text-[#B8965A] shrink-0 mt-0.5">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="text-xs text-[#3D3830] line-clamp-2 leading-relaxed">
                        {q.content.replace(/\s+/g, ' ').trim()}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Desktop popover anchored beside the floating right reading rail */}
            <div
              className={`hidden md:flex flex-col animate-cc-dropdown-down fixed right-14 ${
                isComposerMinimized ? 'bottom-24' : 'bottom-44'
              } z-40 w-80 max-h-80 rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-xl overflow-hidden transition-[bottom] duration-200 motion-reduce:transition-none`}
            >
              <div className="flex items-center justify-between px-3.5 py-2 bg-[#F1ECE3]/80 border-b border-[#3D3830]/10">
                <span className="text-[11px] font-medium text-[#5C5449]">
                  Conversation questions
                </span>
                <span className="font-mono tabular-nums text-[10px] text-[#8B8275]">
                  {userQuestions.length}
                </span>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto p-1.5 space-y-0.5">
                {userQuestions.map((q, i) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleJumpToQuestion(q.id)}
                    className="w-full flex items-start gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                  >
                    <span className="font-mono tabular-nums text-[11px] font-medium text-[#B8965A] shrink-0 mt-0.5">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="text-xs text-[#3D3830] line-clamp-2 leading-snug">
                      {q.content.replace(/\s+/g, ' ').trim()}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {seededEntityContext && !isCompanionSetupMode && (
          <div className="mx-3 sm:mx-6 mb-1.5 flex items-center justify-between gap-2 rounded-xl border border-[#B8965A]/30 bg-[#FDFBF7] px-3 py-1.5 text-[11px] text-[#5C5449]">
            <div className="flex items-center gap-1.5 min-w-0">
              <Compass className="h-3.5 w-3.5 text-[#B8965A] shrink-0" />
              <span className="truncate">
                Focused from Chart Intelligence:{' '}
                <strong className="font-medium text-[#3D3830]">
                  {seededEntityContext.entityRef}
                </strong>
                {seededEntityContext.formationId && (
                  <span className="ml-1.5 text-[#8B7355]">
                    · {seededEntityContext.formationId}
                  </span>
                )}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {(seededEntityContext.profileId || effectiveProfileId) && (
                <button
                  type="button"
                  onClick={() => {
                    const pid = seededEntityContext.profileId || effectiveProfileId;
                    if (!pid) return;
                    const matched = profiles.find((p) => p.id === pid);
                    setExplorerFocus({
                      profileId: pid,
                      profileLabel: matched?.short_name?.trim() || matched?.name || null,
                      expectedChartVersion: seededEntityContext.chartVersion || null,
                      entityRef: seededEntityContext.entityRef,
                    });
                    setExplorerOpen(true);
                  }}
                  className="font-medium text-[#3D3830] hover:underline cursor-pointer"
                >
                  Inspect
                </button>
              )}
              <button
                type="button"
                onClick={() => setSeededEntityContext(null)}
                aria-label="Clear focused entity context"
                className="text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Adaptive Multi-Thread Composer */}
        <ChatComposer
          activePillar={activePillar}
          activeCompanionPersona={activeCompanionPersona}
          activeCompanionCard={activeCompanionCard}
          onOpenCompanionProfile={
            activeCompanionPersona
              ? () =>
                  setProfileSheetCompanion(
                    buildSheetCardFromPersona(activeCompanionPersona, activeCompanionCard)
                  )
              : undefined
          }
          tabs={tabs}
          activeTabId={activeTabId}
          maxActiveTabs={MAX_ACTIVE_TABS}
          companionCatalog={companionCatalog}
          pastCompanionConversations={pastCompanionConversations}
          recentConversations={recentPinnableConversations}
          defaultAstrologyMode={defaultCouncilMode}
          isStreamingTabId={streamingTabId}
          composerDisabled={isCompanionSetupMode}
          composerDisabledHint={`Choose a ${COMPANION_LABEL_SINGULAR.toLowerCase()} above to begin talking...`}
          onSelectTab={handleSelectTab}
          onCloseTab={handleCloseTab}
          onReorderTabs={handleReorderTabs}
          onRenameTab={handleRenameTab}
          onQuickAddTab={handleQuickAddTab}
          onReplaceTabWithCouncil={handleReplaceTabWithCouncil}
          onReplaceTabWithCompanionArchetype={handleReplaceTabWithCompanionArchetype}
          onReplaceTabWithPresetCompanion={handleReplaceTabWithPresetCompanion}
          onOpenCompanionsDirectory={() => handleOpenNewCompanionSetup(null)}
          onReplaceTabWithConversation={handleReplaceTabWithConversation}
          onReplaceTabWithClarity={handleReplaceTabWithClarity}
          onResetClarity={handleResetClarity}
          onStartNewCompanion={() => handleOpenNewCompanionSetup(null)}
          draftText={draftText}
          onDraftChange={setDraftText}
          catalog={catalog}
          profiles={profiles}
          activeProfileId={effectiveProfileId}
          extraProfileIds={extraProfileIds}
          attachments={attachments}
          expertSlug={expertSlug}
          languageSlug={languageSlug}
          useFullProfileMemory={effectiveMemory}
          responseMode={responseMode}
          replyTarget={replyTarget}
          activeFollowups={activeFollowups}
          customPrompts={customPrompts}
          canManagePrompts={canManagePrompts}
          isStreaming={isStreaming}
          isThreadLocked={isThreadLocked}
          isPreviewMode={isPreviewMode}
          getAccessToken={getAccessToken}
          onToggleMemory={handleToggleMemory}
          onChangeResponseMode={handleChangeResponseMode}
          onSwitchProfile={handleSwitchProfileBeforeStart}
          onAddExtraProfile={(pid) =>
            setExtraProfileIds((prev) =>
              prev.includes(pid) || prev.length >= 3 ? prev : [...prev, pid]
            )
          }
          onRemoveExtraProfile={(pid) =>
            setExtraProfileIds((prev) => prev.filter((id) => id !== pid))
          }
          onAddAttachments={(newFiles) =>
            setAttachments((prev) => [...prev, ...newFiles].slice(0, 4))
          }
          onRemoveAttachment={(attId) =>
            setAttachments((prev) => prev.filter((a) => a.id !== attId))
          }
          onClearReply={() => setReplyTarget(null)}
          onOpenMyPrompts={() => setShowMyPrompts(true)}
          onOpenSettings={() => setShowChatSettings(true)}
          onOpenMemoryInspector={() => setShowMemoryInspector(true)}
          onOpenAddChartModal={() => handleOpenAddChartModal()}
          onNewChat={handleNewChat}
          onSendMessage={(overrideText, composerOpts) =>
            void handleSendMessage(overrideText, undefined, undefined, composerOpts)
          }
          onStopGeneration={handleStopGeneration}
          pendingDirectiveLabel={pendingTechnicalDirective?.label || null}
          onClearPendingDirective={() => setPendingTechnicalDirective(null)}
          focusTrigger={composerFocusTrigger}
          composerPlaceholder={
            activeGuideUi?.composer_placeholder ?? chatbotConfig?.composer_placeholder
          }
          enableVoiceInput={
            activeGuideUi?.features?.voice_input ?? chatbotConfig?.features?.voice_input ?? true
          }
          enableAttachments={
            activeGuideUi?.features?.attachments ?? chatbotConfig?.features?.attachments ?? true
          }
          enableQuickTools={
            activeGuideUi?.features?.quick_tools ?? chatbotConfig?.features?.quick_tools ?? true
          }
          isComposerMinimized={isComposerMinimized}
          onToggleComposerMinimized={() => setIsComposerMinimized((prev) => !prev)}
        />
      </div>

      {/* One-Step Add Birth Details Modal */}
      <BirthChartModal
        isOpen={showAddChartModal}
        onClose={() => {
          setShowAddChartModal(false);
          setEditingPendingChatDraft(false);
          setAddChartInitialValues(undefined);
        }}
        onCreated={handleChartCreatedFromModal}
        getAccessToken={getAccessToken}
        isPreviewMode={isPreviewMode}
        isFirstChart={profiles.length === 0}
        initialValues={addChartInitialValues}
        title={editingPendingChatDraft ? 'Edit Birth Details' : 'Add Birth Details'}
      />

      {/* User Custom Prompts Modal ("My Prompts", max 10) — admin-only UI gate; backend auth deferred */}
      {canManagePrompts && (
        <MyPromptsModal
          isOpen={showMyPrompts}
          prompts={customPrompts}
          maxLimit={10}
          getAccessToken={getAccessToken}
          onPromptsUpdated={setCustomPrompts}
          onInsertPrompt={(text) => setDraftText(text)}
          onClose={() => setShowMyPrompts(false)}
        />
      )}

      {/* Per-Conversation Ask Later Drawer */}
      <AskLaterDrawer
        isOpen={showAskLaterDrawer}
        items={askLaterItems}
        disabled={isStreaming}
        onClose={() => setShowAskLaterDrawer(false)}
        onSubmitItem={handleSubmitSuggestion}
        onInsertItem={handleInsertSuggestion}
        onRemoveItem={(item) => void handleRemoveAskLaterItem(item)}
      />


      {/* User-Facing Living Context & Companion Memory Inspector */}
      <LifeContextModal
        isOpen={showMemoryInspector}
        profileId={null}
        profileName={getUserProfileDisplayLabel(appUser)}
        mode="user_memory"
        initialTab="memory"
        getAccessToken={getAccessToken}
        isPreviewMode={isPreviewMode}
        onClose={() => setShowMemoryInspector(false)}
        onPreferencesUpdated={() => {
          if (!isPreviewMode) {
            void refreshUser();
          }
        }}
        onSaved={() => {}}
      />

      {/* Companion Profile Sheet */}
      <CompanionProfileSheet
        companion={profileSheetCompanion}
        isOpen={Boolean(profileSheetCompanion)}
        onClose={() => setProfileSheetCompanion(null)}
        onStartChat={(card, opts) => {
          setProfileSheetCompanion(null);
          if (companionCatalog.some((c) => c.slug === card.slug)) {
            void handleStartPresetCompanion(card, opts);
          } else if (activeCompanionPersona) {
            void handleStartCustomBySlug(card.slug, activeCompanionPersona, opts);
          }
        }}
      />

      {/* Council Reading -> Companion Handoff Modal */}
      <CouncilToCompanionModal
        isOpen={Boolean(handoffSource)}
        source={handoffSource}
        companions={companionCatalog}
        submittingSlug={handoffSubmittingSlug}
        onClose={() => {
          if (!handoffSubmittingSlug) setHandoffSource(null);
        }}
        onConfirm={handleConfirmCouncilHandoff}
      />

      {/* Shared Council Reading Notes Viewer */}
      <SharedReadingNotesModal
        isOpen={showSharedReadingNotesModal}
        notes={sharedReadingNotes}
        deletingId={deletingReadingNoteId}
        onDeleteNote={handleDeleteSharedReadingNote}
        onClose={() => setShowSharedReadingNotesModal(false)}
      />

      {/* Main Birth Chart Drawer (friendly default when clicking Explore Chart) */}
      <ChatBirthChartDrawer
        isOpen={birthChartOpen}
        profileId={
          birthChartTarget?.profileId ||
          (activePillar === 'companion'
            ? companionFocusedProfile?.id || null
            : effectiveProfileId || null)
        }
        profileLabel={
          birthChartTarget?.profileLabel ||
          (activePillar === 'companion'
            ? companionFocusedProfile?.short_name?.trim() || companionFocusedProfile?.name
            : activeProfile?.short_name?.trim() || activeProfile?.name) ||
          null
        }
        initialMode={astrologyMode === 'western' ? 'western' : 'vedic'}
        onClose={() => setBirthChartOpen(false)}
      />

      {/* Embedded Chart Explorer Drawer (Zero-LLM Deterministic Chart & Lineage View) */}
      <EmbeddedChartExplorer
        isOpen={explorerOpen}
        profileId={
          explorerFocus?.profileId ||
          (activePillar === 'companion'
            ? companionFocusedProfile?.id || null
            : effectiveProfileId || null)
        }
        profileLabel={
          explorerFocus?.profileLabel ||
          (activePillar === 'companion'
            ? companionFocusedProfile?.short_name?.trim() || companionFocusedProfile?.name
            : activeProfile?.short_name?.trim() || activeProfile?.name) ||
          null
        }
        expectedChartVersion={explorerFocus?.expectedChartVersion || null}
        initialEntityRef={explorerFocus?.entityRef || null}
        initialSliceKey={explorerFocus?.sliceKey || null}
        initialPillarId={explorerFocus?.pillarId || null}
        initialViewId={explorerFocus?.viewId || null}
        onClose={() => setExplorerOpen(false)}
        onAskAboutEntity={({ entityRef, chartVersion, prompt }) => {
          setExplorerOpen(false);
          setDraftText(prompt);
          setSeededEntityContext({
            entityRef,
            chartVersion,
            profileId:
              explorerFocus?.profileId ||
              (activePillar === 'companion'
                ? companionFocusedProfile?.id || null
                : effectiveProfileId || null),
          });
          setComposerFocusTrigger((n) => n + 1);
        }}
      />

      {/* Phase 02B Admin-Only Consultation Intelligence Inspector Drawer */}
      {canUseAdminInspector && (inspectingMessage || inspectingFailedTurn) && (
        <div
          className="fixed inset-0 z-50 flex justify-end items-stretch"
          role="dialog"
          aria-modal="true"
          aria-label="Admin Consultation Intelligence Inspector"
        >
          <div
            aria-hidden="true"
            onClick={() => {
              setInspectingMessage(null);
              setInspectingFailedTurn(null);
            }}
            className="fixed inset-0 bg-[#3D3830]/40 backdrop-blur-[1px] transition-opacity"
          />
          <aside className="relative z-10 flex h-[100dvh] w-full max-w-full min-w-0 flex-col bg-[#FAF7F2] shadow-2xl md:h-full md:w-[680px] lg:w-[780px] md:rounded-l-3xl md:border-l md:border-[#3D3830]/15 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-[#3D3830]/12 bg-[#EAE3D7]/75 backdrop-blur-md px-4 sm:px-5 py-3 shrink-0">
              <div className="min-w-0">
                <h2 className="font-cc-display text-lg font-semibold text-[#3D3830] truncate">
                  Consultation Intelligence Inspector
                </h2>
                <p className="text-[11px] font-mono text-[#5C5449] truncate">
                  {inspectingFailedTurn
                    ? 'Failed-turn trace lookup · Admin only · 0 extra LLM calls'
                    : 'Admin-only trace lookup · 0 extra LLM calls'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setInspectingMessage(null);
                  setInspectingFailedTurn(null);
                }}
                aria-label="Close Consultation Inspector"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto">
              <ConsultationInspectorView
                variant="drawer"
                trace={inspectorTrace}
                loading={inspectorLoading}
                error={inspectorError}
                onRetry={() => {
                  if (inspectingMessage) {
                    void handleInspectMessage(inspectingMessage);
                  } else if (inspectingFailedTurn) {
                    void handleInspectFailedTurn(inspectingFailedTurn);
                  }
                }}
              />
            </div>
          </aside>
        </div>
      )}

      <AskAnotherAstrologerModal
        isOpen={askAnotherInitialQuestion !== null}
        initialQuestion={askAnotherInitialQuestion || ''}
        currentPillar={activePillar}
        currentExpertSlug={activeConversation?.expert_slug || expertSlug}
        currentCompanionSlug={
          activeConversation?.companion_slug ||
          activeConversation?.companion_persona_json?.slug ||
          null
        }
        activeTabs={tabs}
        catalog={catalog}
        companionCatalog={companionCatalog}
        profileLabel={headerProfileName}
        isSubmitting={askAnotherSubmitting}
        onClose={() => {
          if (!askAnotherSubmitting) setAskAnotherInitialQuestion(null);
        }}
        onConfirm={(payload) => void handleAskAnotherAstrologer(payload)}
      />

      {savedTranscriptToast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full border border-[#2D6A4F]/30 bg-[#FDFBF7] px-4 py-2 text-xs font-medium text-[#2D6A4F] shadow-lg"
        >
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>{savedTranscriptToast}</span>
        </div>
      )}
    </div>
  );
};

export default ChatWorkspace;
