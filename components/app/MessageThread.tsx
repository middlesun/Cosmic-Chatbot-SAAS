import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Eye,
  EyeOff,
  Heart,
  HeartHandshake,
  Languages,
  Layers,
  Lightbulb,
  ListOrdered,
  Loader2,
  Pencil,
  Plus,
  Reply,
  RotateCcw,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ensureScriptFontForLanguage,
  getContentTypographyProps,
} from '../../lib/scriptFonts';
import {
  LANGUAGE_CATALOG,
  resolveLanguageMeta,
  sortLanguagesEnglishFirst,
} from '../../lib/languageCatalog';
import { isAutoLanguageValue } from '../../lib/languageDetection';
import { formatBalanceUsd } from '../../lib/currency';
import { resolveDisplayedReading } from '../../lib/dualReading';
import {
  CHAT_NUMERIC_FONT_CLASSES,
  COMPANION_LABEL_SINGULAR,
  DEFAULT_COUNCIL_EXPERT_SLUG,
  makeChatTranslationKey,
  normalizeCouncilSlug,
  resolveProseReadingFontFamily,
  type AskLaterItem,
  type AuthorizedEntityCitationClient,
  type ChatCatalog,
  type ChatMessageRecord,
  type ChatMessageTranslationRecord,
  type ChatNumericFont,
  type ChatPillar,
  type ChatProfile,
  type ChatReadingFont,
  type ChatStyle,
  type ClarificationChip,
  type CompanionPersona,
  type ConversationRecord,
  type MessageReaction,
  type PendingBirthProfileDraft,
  type PublicCompanionCard,
  type PublicGuideUiConfig,
  type SuggestionItem,
  type TimingProgressWidget,
  type DrawnTarotSpread,
} from './chatTypes';
import type { ChatFontSize } from './ChatSettingsModal';
import { WaitingDots } from './ui/WaitingDots';
import { ReadingModeButton } from './ui/ReadingModeButton';
import CompanionAvatar from './CompanionAvatar';
import AstrologerAvatar, { resolveCouncilExpertAvatarUrl } from './AstrologerAvatar';
import {
  TIMING_BAR_TOKEN_RE,
  TIMING_BAR_ANY_RE,
  stripTimingBarTokens,
  splitMarkdownWithTimingWidgets,
  TimingProgressBar,
} from './TimingProgressCard';
import Tooltip from './Tooltip';
import SuggestionsPanel from './SuggestionsPanel';
import TarotCardSpread from './TarotCardSpread';
import { ChartCreationProgress } from './BirthChartModal';
import {
  cleanCompanionMarkupText,
  getWhatsAppShareUrl,
  isSpeechSynthesisSupported,
  speakMessageText,
  stopSpeaking,
} from './chatUtilities';
import { getAmbientStartersForCompanion } from './companionStarters';

export interface InlineChartCreationState {
  status: 'creating' | 'success' | 'error';
  name: string;
  draft: PendingBirthProfileDraft;
  errorMessage?: string;
}

export interface FailedTurnState {
  userMessageId: string | null;
  conversationId: string;
  promptText: string;
  technicalDirective?: string | null;
  errorMessage: string;
  code?: string;
  retryable: boolean;
  wasCreatedConv?: boolean;
  creditsCharged?: number;
  creditsRefunded?: number;
  billingStatus?: 'not_charged' | 'refunded' | 'charged';
  pipelineLogId?: string | null;
}

interface MessageThreadProps {
  activePillar?: ChatPillar;
  activeCompanionPersona?: CompanionPersona | null;
  activeCompanionCard?: PublicCompanionCard | null;
  companionCatalog?: PublicCompanionCard[];
  activeGuideUi?: PublicGuideUiConfig | null;
  onOpenCompanionProfile?: (card?: PublicCompanionCard) => void;
  onReactToMessage?: (
    message: ChatMessageRecord,
    nextReaction: MessageReaction | null
  ) => void;
  onSwitchToReferredCompanion?: (
    slug: string,
    options?: {
      mode: 'fresh' | 'handoff';
      handoffNote?: string;
      fromName?: string;
    }
  ) => void;
  onSelectClarityPrompt?: (prompt: string) => void;
  conversation: ConversationRecord | null;
  profile: ChatProfile | null;
  profiles: ChatProfile[];
  generalReadyMode: boolean;
  messages: ChatMessageRecord[];
  hasMoreMessages?: boolean;
  loadingEarlierMessages?: boolean;
  streamingText: string;
  streamingStatus?: string | null;
  streamingTimingWidgets?: TimingProgressWidget[];
  streamingTarotSpread?: DrawnTarotSpread | null;
  freshTarotMsgIds?: Set<string>;
  isStreaming: boolean;
  catalog: ChatCatalog | null;
  fontSize?: ChatFontSize;
  readingFont?: ChatReadingFont;
  numericFont?: ChatNumericFont;
  languageSlug?: string;
  responseMode?: 'simple' | 'detailed';
  searchQuery?: string;
  activeMatchMessageId?: string | null;
  pendingProfileConfirm?: { messageId: string; draft: PendingBirthProfileDraft } | null;
  inlineChartCreation?: InlineChartCreationState | null;
  onLoadEarlierMessages?: () => void;
  onReplyToMessage: (message: ChatMessageRecord) => void;
  onToggleStar: (message: ChatMessageRecord) => void;
  onToggleExclude: (message: ChatMessageRecord) => void;
  onDeleteMessage: (messageId: string) => void;
  onSelectFollowUp: (question: string) => void;
  onSubmitSuggestion?: (item: SuggestionItem) => void;
  onInsertSuggestion?: (item: SuggestionItem) => void;
  onInsertSuggestions?: (items: SuggestionItem[]) => void;
  onToggleAskLater?: (
    item: SuggestionItem,
    tier: 'followup' | 'deeper_analysis',
    messageId: string
  ) => void;
  onBookmarkSuggestions?: (
    entries: Array<{ item: SuggestionItem; tier: 'followup' | 'deeper_analysis' }>,
    messageId: string
  ) => void;
  onLoadMoreSuggestions?: (messageId: string) => Promise<void> | void;
  askLaterItems?: AskLaterItem[];
  suggestionsDefaultExpanded?: boolean;
  onToggleSuggestionsExpanded?: (nextExpanded: boolean) => void;
  onSelectProfile: (profileId: string) => void;
  onOpenAddChartModal: () => void;
  onSelectGeneralChart: () => void;
  onConfirmPendingProfile: (draft: PendingBirthProfileDraft) => void;
  onEditPendingProfile: (draft: PendingBirthProfileDraft) => void;
  welcomeTitle?: string;
  welcomeSubtitle?: string;
  generalReadyMessage?: string;
  enableListen?: boolean;
  enableWhatsappShare?: boolean;
  enableFollowups?: boolean;
  astrologyMode?: 'vedic' | 'western';
  expertSlug?: string;
  onChangeExpert?: (slug: string) => void;
  onSelectClarificationChip?: (chip: ClarificationChip, messageId: string) => void;
  onSelectPartnerProfileForClarification?: (partnerId: string, originalQuestion: string) => void;
  onContinueWithoutDetails?: (originalQuestion: string, messageId: string) => void;
  onSaveToNotes?: (message: ChatMessageRecord) => void;
  savedNoteMsgIds?: Set<string>;
  savingNoteMsgId?: string | null;
  onHandoffToCompanion?: (message: ChatMessageRecord) => void;
  onInspectEntityCitation?: (
    citation: AuthorizedEntityCitationClient,
    message: ChatMessageRecord
  ) => void;
  isAdmin?: boolean;
  onInspectMessage?: (message: ChatMessageRecord) => void;
  failedTurn?: FailedTurnState | null;
  onRetryFailedTurn?: () => void;
  onEditFailedTurn?: () => void;
  onDismissFailedTurn?: () => void;
  onInspectFailedTurn?: (failedTurn: FailedTurnState) => void;
  onAskAnotherAstrologer?: (message: ChatMessageRecord) => void;
  highlightedMsgId?: string | null;
  translationsByKey?: Record<string, ChatMessageTranslationRecord>;
  translatingMsgKeys?: Set<string>;
  translationErrors?: Record<string, string>;
  activeLangOverrideByMsg?: Record<string, string | null>;
  onTranslateMessage?: (
    message: ChatMessageRecord,
    readingMode: 'simple' | 'detailed',
    targetLangSlug: string
  ) => void;
  onShowOriginalMessage?: (messageId: string) => void;
  /** Optional floating right-rail actions (Birth Chart & Question Index above scroll arrows). */
  onOpenBirthChart?: () => void;
  birthChartOpen?: boolean;
  questionCount?: number;
  onToggleQuestionIndex?: () => void;
  questionIndexOpen?: boolean;
  floatingRailBottomClass?: string;
  isComposerMinimized?: boolean;
}


const splitCompanionBubbles = (raw: string): string[] => {
  if (!raw) return [];
  const codeBlocks: string[] = [];
  let working = raw.replace(/```[\s\S]*?```/g, (match) => {
    const idx = codeBlocks.length;
    codeBlocks.push(match);
    return `__CC_BUBBLE_CODE_${idx}__`;
  });

  working = working
    .replace(/<<<REFERRAL:[\s\S]*?(?:>>>|$)/gi, '')
    .replace(/<<<REFERRAL[^\n]*$/i, '')
    .replace(/\[\[BUBB?L?E?\]?$/i, '');

  const parts = working
    .split(/\s*\[\[BUBBLE\]\]\s*/gi)
    .map((part) => {
      const restored =
        codeBlocks.length > 0
          ? part.replace(/__CC_BUBBLE_CODE_(\d+)__/g, (_, i) => codeBlocks[Number(i)] || '')
          : part;
      return restored.trim();
    })
    .filter(Boolean);

  return parts;
};

const getCouncilSpeakerLabel = (expertSlug?: string | null): string => {
  switch (normalizeCouncilSlug(expertSlug)) {
    case 'parashari':
      return 'Parashari Jyotish';
    case 'kp_precision':
      return 'KP Astrology';
    case 'jaimini':
      return 'Jaimini Jyotish';
    case 'western_astrologer':
      return 'Western Astrologer';
    case 'modern_astrologer':
      return 'Modern Astrologer';
    case 'hellenistic_astrologer':
      return 'Hellenistic Astrologer';
    case 'tarot_reader':
      return 'Tarot';
    case 'numerologist':
      return 'Numerology';
    case 'learn_astrology':
      return 'Learn Astrology';
    default:
      return 'Vedic Astrologer';
  }
};

const stripInlineTechBreakdown = (text: string): string => {
  const withoutBreakdown = text.replace(/<<<TECH_BREAKDOWN[\s\S]*$/i, '');
  const codeBlocks: string[] = [];
  let working = withoutBreakdown.replace(/```[\s\S]*?```/g, (match) => {
    const idx = codeBlocks.length;
    codeBlocks.push(match);
    return `__CC_MD_CODE_BLOCK_${idx}__`;
  });

  working = working
    .replace(/^[ \t]*:::[a-zA-Z0-9_-]*[ \t]*(?:\r?\n|$)/gm, '')
    .replace(/:::(?:prediction|analysis)\b[ \t]*/gi, '')
    .replace(/^(?:prediction|ediction)\s*[:\-]?\s+/i, '')
    .replace(/[ \t]*:::[ \t]*$/gm, '')
    .replace(/\[CONFIDENCE\s*:[^\]]*\][ \t]*/gi, '')
    .replace(/^[ \t]*\[FOLLOWUP\][^\n]*(?:\r?\n|$)/gim, '')
    .replace(/\[FOLLOWUP\][ \t]*/gi, '')
    .replace(/\[\[?TIMING_BAR[^\]]*$/i, '')
    .replace(/\n{3,}/g, '\n\n');

  if (codeBlocks.length > 0) {
    working = working.replace(/__CC_MD_CODE_BLOCK_(\d+)__/g, (_, i) => codeBlocks[Number(i)] || '');
  }

  return working.trimEnd();
};


const escapeRegExp = (str: string) =>
  str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const highlightString = (text: string, query: string): React.ReactNode => {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const regex = new RegExp(`(${escapeRegExp(trimmed)})`, 'gi');
  const parts = text.split(regex);
  if (parts.length <= 1) return text;
  const lower = trimmed.toLowerCase();
  return parts.map((part, idx) =>
    part.toLowerCase() === lower ? (
      <mark
        key={idx}
        className="rounded bg-[#B8965A]/30 px-0.5 text-[#3D3830]"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
};

const NUMERIC_FONT_CLASSES: Record<ChatNumericFont, string> = CHAT_NUMERIC_FONT_CLASSES;

// Matches ISO dates (2026-11-21), planetary degrees (14°22', 14°22'10", 14.5°), and standalone numeric tokens (2028, 10th, 5/5, 82%, 14:30, 2-3) without altering month words or chart codes (D9, H7)
const NUMERIC_TELEMETRY_TOKEN_RE =
  /(\b\d{4}-\d{2}-\d{2}\b|(?<![A-Za-z0-9_])(?:[+-]?\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)(?:°(?:\d{1,2}'(?:\d{1,2}")?)?|%|st|nd|rd|th|\/\d+|:\d{2}(?::\d{2})?|[-–—]\d+(?:\.\d+)?(?:°|%|st|nd|rd|th)?)?(?![A-Za-z0-9_]))/g;

const formatStringWithTelemetryAndHighlight = (
  text: string,
  query: string,
  numericFontClass: string
): React.ReactNode => {
  const parts = text.split(NUMERIC_TELEMETRY_TOKEN_RE);
  if (parts.length <= 1) {
    return highlightString(text, query);
  }
  return parts.map((part, idx) => {
    if (!part) return null;
    if (idx % 2 === 1) {
      return (
        <span key={idx} className={numericFontClass}>
          {highlightString(part, query)}
        </span>
      );
    }
    return <React.Fragment key={idx}>{highlightString(part, query)}</React.Fragment>;
  });
};

const formatTelemetryAndHighlightNodes = (
  children: React.ReactNode,
  query: string,
  numericFontClass: string
): React.ReactNode => {
  return React.Children.map(children, (child) => {
    if (typeof child === 'string') {
      return formatStringWithTelemetryAndHighlight(child, query, numericFontClass);
    }
    if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.props.children) {
      return React.cloneElement(child, {
        ...child.props,
        children: formatTelemetryAndHighlightNodes(child.props.children, query, numericFontClass),
      });
    }
    return child;
  });
};

const splitMarkdownIntoDetailedSections = (
  markdown: string
): {
  intro: string;
  sections: Array<{ title: string; body: string }>;
} => {
  const lines = markdown.split(/\r?\n/);

  const scanWithHeadingPrefix = (prefixRe: RegExp) => {
    let inFence = false;
    const introLines: string[] = [];
    const sections: Array<{ title: string; lines: string[] }> = [];
    let currentSection: { title: string; lines: string[] } | null = null;

    for (const line of lines) {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
      }
      if (!inFence) {
        const match = prefixRe.exec(line);
        if (match) {
          if (currentSection) {
            sections.push(currentSection);
          }
          currentSection = { title: match[1].trim(), lines: [] };
          continue;
        }
      }
      if (currentSection) {
        currentSection.lines.push(line);
      } else {
        introLines.push(line);
      }
    }

    if (currentSection) {
      sections.push(currentSection);
    }

    return {
      intro: introLines.join('\n').trim(),
      sections: sections.map((s) => ({
        title: s.title,
        body: s.lines.join('\n').trim(),
      })),
    };
  };

  const h2Split = scanWithHeadingPrefix(/^##\s+(.+?)\s*$/);
  if (h2Split.sections.length > 0) {
    return h2Split;
  }

  // Fallback for preview or legacy messages that use ### for top-level sections without ##
  const h3Split = scanWithHeadingPrefix(/^###\s+(.+?)\s*$/);
  if (h3Split.sections.length >= 2) {
    return h3Split;
  }

  return { intro: markdown.trim(), sections: [] };
};

const getProfileDisplayLabel = (p: ChatProfile): string => {
  const short = p.short_name?.trim();
  if (p.is_default) {
    return short ? `You (${short})` : 'You';
  }
  return short || p.name;
};

const formatReadableDate = (isoDate: string): string => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11) return isoDate;
  return `${day} ${months[monthIdx]} ${match[1]}`;
};

const format12HourTime = (hhmm: string): string => {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
};

/** Brand-matched monochrome WhatsApp outline icon (warm umber/brass, zero neon green) */
const WhatsAppOutlineIcon: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    <path d="M9.5 9.2c.2-.4.4-.4.6-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4-.1.6l-.5.6c-.1.1-.1.3 0 .5.4.8 1.2 1.5 2 1.9.2.1.4.1.5 0l.6-.5c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3-.2.6-.6.8-.5.2-1.2.3-2.1 0-1.1-.3-2.4-1.1-3.4-2.1-1-1-1.8-2.3-2.1-3.4-.2-.9-.1-1.6.1-2.1z" />
  </svg>
);

const FONT_SIZE_STYLES: Record<
  ChatFontSize,
  {
    body: string;
    h1: string;
    h2: string;
    h3: string;
    table: string;
    th: string;
  }
> = {
  sm: {
    body: 'text-[12.5px] sm:text-[13px] leading-[1.6] sm:leading-[1.64]',
    h1: 'text-[17px] sm:text-xl',
    h2: 'text-[15.5px] sm:text-lg',
    h3: 'text-[14px] sm:text-base',
    table: 'text-[10.5px] sm:text-[11px] leading-relaxed',
    th: 'text-[10px] sm:text-[11px]',
  },
  base: {
    body: 'text-[13.5px] sm:text-[15px] leading-[1.64] sm:leading-[1.74]',
    h1: 'text-[19px] sm:text-2xl',
    h2: 'text-[16.5px] sm:text-xl',
    h3: 'text-[15px] sm:text-lg',
    table: 'text-[11.5px] sm:text-xs leading-relaxed',
    th: 'text-[10.5px] sm:text-xs',
  },
  lg: {
    body: 'text-[15px] sm:text-[17px] leading-[1.7] sm:leading-[1.82]',
    h1: 'text-[21px] sm:text-[27px]',
    h2: 'text-[18.5px] sm:text-[23px]',
    h3: 'text-[16.5px] sm:text-xl',
    table: 'text-[12.5px] sm:text-[14px] leading-relaxed',
    th: 'text-[11.5px] sm:text-[14px]',
  },
};

const CLARITY_STARTERS = [
  {
    title: 'Explain a Jyotish concept simply',
    prompt: 'Explain Mahadasha and Antardasha in plain, everyday English without jargon.',
  },
  {
    title: 'Craft a sharper Council question',
    prompt: 'Help me turn a vague worry about my career direction into a focused question I can ask the Council.',
  },
  {
    title: 'Think through a tough decision',
    prompt: 'Help me untangle a practical life decision calmly, step by step.',
  },
];

const MessageThread: React.FC<MessageThreadProps> = ({
  activePillar = 'council',
  activeCompanionPersona = null,
  activeCompanionCard = null,
  companionCatalog = [],
  activeGuideUi = null,
  onOpenCompanionProfile,
  onReactToMessage,
  onSwitchToReferredCompanion,
  onSelectClarityPrompt,
  conversation,
  profile,
  profiles,
  generalReadyMode,
  messages,
  hasMoreMessages = false,
  loadingEarlierMessages = false,
  streamingText,
  streamingStatus = null,
  streamingTimingWidgets = [],
  streamingTarotSpread = null,
  freshTarotMsgIds,
  isStreaming,
  catalog,
  fontSize = 'base',
  readingFont = 'default',
  numericFont = 'dm_sans',
  languageSlug = 'English',
  responseMode = 'detailed',
  searchQuery = '',
  activeMatchMessageId = null,
  pendingProfileConfirm = null,
  inlineChartCreation = null,
  onLoadEarlierMessages,
  onReplyToMessage,
  onToggleStar,
  onToggleExclude,
  onDeleteMessage,
  onSelectFollowUp,
  onSubmitSuggestion,
  onInsertSuggestion,
  onInsertSuggestions,
  onToggleAskLater,
  onBookmarkSuggestions,
  onLoadMoreSuggestions,
  askLaterItems = [],
  suggestionsDefaultExpanded = true,
  onToggleSuggestionsExpanded,
  onSelectProfile,
  onOpenAddChartModal,
  onSelectGeneralChart,
  onConfirmPendingProfile,
  onEditPendingProfile,
  welcomeTitle = "I'm ready",
  welcomeSubtitle = '',
  generalReadyMessage = "Great, I'm ready to answer any question you may have regarding Vedic Astrology.",
  enableListen = true,
  enableWhatsappShare = true,
  enableFollowups = true,
  astrologyMode = 'vedic',
  expertSlug = DEFAULT_COUNCIL_EXPERT_SLUG,
  onChangeExpert,
  onSelectClarificationChip,
  onSelectPartnerProfileForClarification,
  onContinueWithoutDetails,
  onSaveToNotes,
  savedNoteMsgIds,
  savingNoteMsgId = null,
  onHandoffToCompanion,
  onInspectEntityCitation,
  isAdmin = false,
  onInspectMessage,
  failedTurn = null,
  onRetryFailedTurn,
  onEditFailedTurn,
  onDismissFailedTurn,
  onInspectFailedTurn,
  onAskAnotherAstrologer,
  highlightedMsgId = null,
  translationsByKey,
  translatingMsgKeys,
  translationErrors,
  activeLangOverrideByMsg,
  onTranslateMessage,
  onShowOriginalMessage,
  onOpenBirthChart,
  birthChartOpen = false,
  questionCount = 0,
  onToggleQuestionIndex,
  questionIndexOpen = false,
  floatingRailBottomClass = 'bottom-32 sm:bottom-36',
  isComposerMinimized = false,
}) => {
  const normalizedExpertSlug = normalizeCouncilSlug(expertSlug);
  const isWesternSystem =
    normalizedExpertSlug === 'western_astrologer' ||
    normalizedExpertSlug === 'modern_astrologer' ||
    normalizedExpertSlug === 'hellenistic_astrologer' ||
    (astrologyMode === 'western' &&
      normalizedExpertSlug !== DEFAULT_COUNCIL_EXPERT_SLUG &&
      normalizedExpertSlug !== 'tarot_reader' &&
      normalizedExpertSlug !== 'numerologist' &&
      normalizedExpertSlug !== 'learn_astrology');
  const [confirmDeleteMsgId, setConfirmDeleteMsgId] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [activeUserMsgId, setActiveUserMsgId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [openEmptyDropdown, setOpenEmptyDropdown] = useState<'council' | 'profile' | null>(null);
  const [expandedBreakdownIds, setExpandedBreakdownIds] = useState<Record<string, boolean>>({});
  const [messageReadingModes, setMessageReadingModes] = useState<
    Record<string, 'simple' | 'detailed'>
  >({});
  const [expandedDetailedIds, setExpandedDetailedIds] = useState<Record<string, boolean>>({});
  const [openTranslatePickerMsgId, setOpenTranslatePickerMsgId] = useState<string | null>(null);

  const sortedTranslateLanguages = useMemo(
    () =>
      sortLanguagesEnglishFirst(
        LANGUAGE_CATALOG.map((entry) => ({
          slug: entry.slug,
          englishName: entry.englishName,
          nativeName: entry.nativeName,
          code: entry.code,
          dir: entry.dir,
        }))
      ),
    []
  );

  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const [isScrollable, setIsScrollable] = useState(false);
  const [isScrollingActive, setIsScrollingActive] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastScrollTopRef = useRef<number>(0);
  const emptyDropdownRef = useRef<HTMLDivElement | null>(null);
  const emptyCouncilBtnRef = useRef<HTMLButtonElement | null>(null);
  const emptyProfileBtnRef = useRef<HTMLButtonElement | null>(null);
  const emptyPortalMenuRef = useRef<HTMLDivElement | null>(null);
  const [emptyMenuCoords, setEmptyMenuCoords] = useState<{
    left: number;
    width: number;
    top?: number;
    bottom?: number;
    maxHeight: number;
    direction: 'up' | 'down';
  } | null>(null);
  const holdRafRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const scrollIdleTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const isScrollHoveredRef = useRef(false);
  const didHoldScrollRef = useRef(false);

  const speechSupported = useMemo(() => isSpeechSynthesisSupported(), []);
  const sizeTokens = FONT_SIZE_STYLES[fontSize] || FONT_SIZE_STYLES.base;
  const numericFontClass = NUMERIC_FONT_CLASSES[numericFont] || NUMERIC_FONT_CLASSES.dm_sans;

  // Stop active voice playback when switching threads or unmounting
  useEffect(() => {
    stopSpeaking();
    setSpeakingMsgId(null);
    setOpenEmptyDropdown(null);
    setActiveUserMsgId(null);
    setOpenTranslatePickerMsgId(null);
  }, [conversation?.id]);

  const computeEmptyMenuCoords = useCallback((kind: 'council' | 'profile') => {
    if (typeof window === 'undefined') return null;
    const anchorEl =
      kind === 'council' ? emptyCouncilBtnRef.current : emptyProfileBtnRef.current;
    if (!anchorEl) return null;

    const rect = anchorEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const gap = 8;
    const isNarrow = vw < 640;

    const width = Math.min(isNarrow ? 304 : 288, vw - margin * 2);
    let left = isNarrow ? Math.round((vw - width) / 2) : rect.left;
    if (kind === 'profile' && !isNarrow) {
      left = rect.right - width;
    }
    if (left + width > vw - margin) {
      left = vw - margin - width;
    }
    if (left < margin) {
      left = margin;
    }

    const spaceBelow = vh - rect.bottom - margin - gap;
    const spaceAbove = rect.top - margin - gap;
    const direction: 'up' | 'down' =
      spaceBelow < 220 && spaceAbove > spaceBelow ? 'up' : 'down';
    const availableV = direction === 'up' ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(150, Math.min(280, availableV));

    return direction === 'up'
      ? { left, width, bottom: vh - rect.top + gap, maxHeight, direction }
      : { left, width, top: rect.bottom + gap, maxHeight, direction };
  }, []);

  // Keep portaled empty-state dropdown positioned on open/resize/scroll; dismiss on outside click or Escape
  useEffect(() => {
    if (!openEmptyDropdown) {
      setEmptyMenuCoords(null);
      return;
    }

    const syncCoords = () => {
      const next = computeEmptyMenuCoords(openEmptyDropdown);
      if (next) setEmptyMenuCoords(next);
    };
    syncCoords();

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (emptyDropdownRef.current?.contains(target)) return;
      if (emptyPortalMenuRef.current?.contains(target)) return;
      setOpenEmptyDropdown(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const trigger =
          openEmptyDropdown === 'council'
            ? emptyCouncilBtnRef.current
            : emptyProfileBtnRef.current;
        setOpenEmptyDropdown(null);
        trigger?.focus();
      }
    };
    const handleScrollOrResize = (e: Event) => {
      if (e.target instanceof Node && emptyPortalMenuRef.current?.contains(e.target)) {
        return;
      }
      syncCoords();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [openEmptyDropdown, computeEmptyMenuCoords]);

  // Dismiss per-message translate picker on outside pointerdown or Escape
  useEffect(() => {
    if (!openTranslatePickerMsgId) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('[data-translate-picker-root="true"]')) return;
      setOpenTranslatePickerMsgId(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenTranslatePickerMsgId(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openTranslatePickerMsgId]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Dismiss tapped user bubble actions on outside click
  useEffect(() => {
    if (!activeUserMsgId) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (target?.closest(`[data-user-bubble="${activeUserMsgId}"]`)) return;
      setActiveUserMsgId(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [activeUserMsgId]);

  const handleCopyMessage = useCallback(async (msgId: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMsgId(msgId);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedMsgId((prev) => (prev === msgId ? null : prev));
      }, 1800);
    } catch {
      // Clipboard denied silently
    }
  }, []);

  const companionVoiceProfile =
    activeCompanionCard?.tts_voice_profile || activeCompanionPersona?.tts_voice_profile;

  const activeCompanionChatStyle: ChatStyle =
    activeCompanionCard?.chat_style || activeCompanionPersona?.chat_style || 'chat_bubbles';

  const activeThreadChatStyle: ChatStyle =
    activePillar === 'companion'
      ? activeCompanionChatStyle
      : activePillar === 'council'
      ? activeGuideUi?.chat_style || (responseMode === 'detailed' ? 'structured' : 'editorial')
      : 'editorial';

  const isBubbleThread =
    activePillar !== 'clarity' && activeThreadChatStyle === 'chat_bubbles';

  const [revealedBubbleCount, setRevealedBubbleCount] = useState(1);

  useEffect(() => {
    if (!isStreaming) {
      setRevealedBubbleCount(1);
      return;
    }
    if (!isBubbleThread) return;
    const count = splitCompanionBubbles(streamingText).length;
    if (count > revealedBubbleCount) {
      const timer = window.setTimeout(() => {
        setRevealedBubbleCount((c) => c + 1);
      }, 780);
      return () => window.clearTimeout(timer);
    }
  }, [isStreaming, isBubbleThread, streamingText, revealedBubbleCount]);

  useEffect(() => {
    if (!isAutoLanguageValue(languageSlug)) {
      ensureScriptFontForLanguage(languageSlug);
    }
    for (const m of messages) {
      if (m.language_used) {
        ensureScriptFontForLanguage(m.language_used);
      }
      const override = activeLangOverrideByMsg?.[m.id];
      if (override) {
        ensureScriptFontForLanguage(override);
      }
    }
  }, [languageSlug, messages, activeLangOverrideByMsg]);

  const companionCatalogBySlug = useMemo(() => {
    const map = new Map<string, PublicCompanionCard>();
    for (const c of companionCatalog) {
      map.set(c.slug, c);
    }
    return map;
  }, [companionCatalog]);

  const handleToggleListen = useCallback(
    (msg: ChatMessageRecord, textOverride?: string, langOverride?: string) => {
      if (speakingMsgId === msg.id) {
        stopSpeaking();
        setSpeakingMsgId(null);
        return;
      }
      const rawText = typeof textOverride === 'string' ? textOverride : msg.content;
      const cleanText = cleanCompanionMarkupText(stripTimingBarTokens(rawText));
      const companionGender =
        activePillar === 'companion'
          ? activeCompanionCard?.sex || activeCompanionPersona?.gender
          : undefined;
      const started = speakMessageText(
        cleanText,
        langOverride || msg.language_used || languageSlug,
        {
          rate: activePillar === 'companion' ? companionVoiceProfile?.rate : undefined,
          pitch: activePillar === 'companion' ? companionVoiceProfile?.pitch : undefined,
          gender: companionGender,
          onEnd: () => setSpeakingMsgId((prev) => (prev === msg.id ? null : prev)),
          onError: () => setSpeakingMsgId((prev) => (prev === msg.id ? null : prev)),
        }
      );
      if (started) {
        setSpeakingMsgId(msg.id);
      }
    },
    [
      activeCompanionCard?.sex,
      activeCompanionPersona?.gender,
      activePillar,
      companionVoiceProfile?.pitch,
      companionVoiceProfile?.rate,
      languageSlug,
      speakingMsgId,
    ]
  );

  const updateScrollState = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const overflow = el.scrollHeight > el.clientHeight + 24;
    setIsScrollable(overflow);
    setCanScrollUp(el.scrollTop > 32);
    setCanScrollDown(el.scrollTop + el.clientHeight < el.scrollHeight - 32);
  }, []);

  const scheduleHideScrollControls = useCallback(() => {
    if (scrollIdleTimerRef.current !== null) {
      window.clearTimeout(scrollIdleTimerRef.current);
      scrollIdleTimerRef.current = null;
    }
    scrollIdleTimerRef.current = window.setTimeout(() => {
      if (
        !isScrollHoveredRef.current &&
        holdTimerRef.current === null &&
        holdRafRef.current === null
      ) {
        setIsScrollingActive(false);
      }
    }, 1400);
  }, []);

  const handleThreadScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (el) {
      lastScrollTopRef.current = el.scrollTop;
    }
    updateScrollState();
    setIsScrollingActive(true);
    scheduleHideScrollControls();
  }, [updateScrollState, scheduleHideScrollControls]);

  // Preserve reading scroll position synchronously when composer minimizes/restores
  useLayoutEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const savedTop = lastScrollTopRef.current;
    if (Math.abs(el.scrollTop - savedTop) > 1) {
      el.scrollTop = savedTop;
    }
    updateScrollState();
  }, [isComposerMinimized, updateScrollState]);

  useEffect(() => {
    updateScrollState();
  }, [
    messages.length,
    streamingText,
    conversation?.id,
    pendingProfileConfirm?.messageId,
    inlineChartCreation?.status,
    updateScrollState,
  ]);

  // Smoothly scroll to bottom when inline chart creation or confirmation card appears
  useEffect(() => {
    if (pendingProfileConfirm || inlineChartCreation) {
      const el = scrollContainerRef.current;
      if (el) {
        window.setTimeout(() => {
          el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
        }, 80);
      }
    }
  }, [pendingProfileConfirm, inlineChartCreation]);

  const stopHoldScroll = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdRafRef.current !== null) {
      window.cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    scheduleHideScrollControls();
  }, [scheduleHideScrollControls]);

  useEffect(() => {
    return () => {
      stopHoldScroll();
      if (scrollIdleTimerRef.current !== null) {
        window.clearTimeout(scrollIdleTimerRef.current);
        scrollIdleTimerRef.current = null;
      }
    };
  }, [stopHoldScroll]);

  const startHoldScroll = (direction: 'up' | 'down') => {
    stopHoldScroll();
    setIsScrollingActive(true);
    didHoldScrollRef.current = false;

    holdTimerRef.current = window.setTimeout(() => {
      didHoldScrollRef.current = true;
      const step = () => {
        const el = scrollContainerRef.current;
        if (!el) return;
        el.scrollTop += direction === 'up' ? -9 : 9;
        updateScrollState();
        holdRafRef.current = window.requestAnimationFrame(step);
      };
      holdRafRef.current = window.requestAnimationFrame(step);
    }, 180);
  };

  const handleScrollTap = (direction: 'up' | 'down') => {
    const wasHold = didHoldScrollRef.current;
    stopHoldScroll();
    didHoldScrollRef.current = false;
    if (wasHold) return;

    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({
      top: direction === 'up' ? 0 : el.scrollHeight,
      behavior: 'smooth',
    });
  };

  const messageMap = useMemo(() => {
    const map = new Map<string, ChatMessageRecord>();
    for (const m of messages) {
      map.set(m.id, m);
    }
    return map;
  }, [messages]);

  const latestAssistantWithFollowups = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.role !== 'assistant') continue;
      const hasStructured =
        (Array.isArray(m.suggestions_json?.followups) && m.suggestions_json!.followups.length > 0) ||
        (Array.isArray(m.suggestions_json?.deeper_analysis) &&
          m.suggestions_json!.deeper_analysis.length > 0);
      const hasLegacy = Array.isArray(m.followups_json) && m.followups_json.length > 0;
      if (hasStructured || hasLegacy) {
        return m;
      }
    }
    return null;
  }, [messages]);

  const profileLabel = profile ? getProfileDisplayLabel(profile) : null;
  const activeExpertOption = useMemo(
    () => (catalog?.experts || []).find((opt) => opt.slug === expertSlug) || null,
    [catalog?.experts, expertSlug]
  );
  const activeExpertLabel = activeExpertOption?.displayName || 'Vedic Astrologer';
  const activeProfileButtonLabel = profile ? getProfileDisplayLabel(profile) : 'Select Chart';

  const buildMarkdownComponents = useCallback(
    (inCard: boolean) => ({
      h1: ({ children }: { children?: React.ReactNode }) => (
        <h2 className={`font-cc-display ${sizeTokens.h1} font-semibold tracking-[-0.02em] text-[#3D3830] pt-1`}>
          {formatTelemetryAndHighlightNodes(children, searchQuery, numericFontClass)}
        </h2>
      ),
      h2: ({ children }: { children?: React.ReactNode }) => (
        <h3 className={`font-cc-display ${sizeTokens.h2} font-semibold tracking-[-0.02em] text-[#3D3830] pt-1`}>
          {formatTelemetryAndHighlightNodes(children, searchQuery, numericFontClass)}
        </h3>
      ),
      h3: ({ children }: { children?: React.ReactNode }) => (
        <h4 className={`font-cc-display ${sizeTokens.h3} font-semibold tracking-[-0.015em] text-[#3D3830] pt-1.5`}>
          {formatTelemetryAndHighlightNodes(children, searchQuery, numericFontClass)}
        </h4>
      ),
      p: ({ children }: { children?: React.ReactNode }) => (
        <p className={`${sizeTokens.body} text-[#5C5449]`}>
          {formatTelemetryAndHighlightNodes(children, searchQuery, numericFontClass)}
        </p>
      ),
      ul: ({ children }: { children?: React.ReactNode }) => (
        <ul className={`list-disc pl-5 space-y-1.5 ${sizeTokens.body} text-[#5C5449]`}>
          {children}
        </ul>
      ),
      ol: ({ children }: { children?: React.ReactNode }) => (
        <ol className={`list-decimal pl-5 space-y-1.5 ${sizeTokens.body} text-[#5C5449]`}>
          {children}
        </ol>
      ),
      li: ({ children }: { children?: React.ReactNode }) => (
        <li className="leading-[1.68]">
          {formatTelemetryAndHighlightNodes(children, searchQuery, numericFontClass)}
        </li>
      ),
      strong: ({ children }: { children?: React.ReactNode }) => (
        <strong className="font-semibold text-[#3D3830]">
          {formatTelemetryAndHighlightNodes(children, searchQuery, numericFontClass)}
        </strong>
      ),
      blockquote: ({ children }: { children?: React.ReactNode }) => (
        <blockquote className={`border-l-2 border-[#B8965A]/70 pl-4 py-1 ${sizeTokens.body} text-[#5C5449] italic`}>
          {formatTelemetryAndHighlightNodes(children, searchQuery, numericFontClass)}
        </blockquote>
      ),
      code: ({ children }: { children?: React.ReactNode }) => (
        <code className={`${numericFontClass} text-[0.9em] bg-[#F1ECE3] px-1.5 py-0.5 rounded text-[#3D3830]`}>
          {children}
        </code>
      ),
      table: ({ children }: { children?: React.ReactNode }) => (
        <div
          className={`w-full max-w-full overflow-x-auto my-2.5 rounded-xl border border-[#3D3830]/12 ${
            inCard ? 'bg-[#FAF7F2]/60' : 'bg-[#FDFBF7]'
          }`}
        >
          <table className={`w-full min-w-[440px] ${sizeTokens.table} text-left border-collapse`}>
            {children}
          </table>
        </div>
      ),
      thead: ({ children }: { children?: React.ReactNode }) => (
        <thead className="bg-[#F1ECE3]/40 text-[#3D3830]">{children}</thead>
      ),
      th: ({ children }: { children?: React.ReactNode }) => (
        <th className={`px-3 sm:px-3.5 py-2 ${sizeTokens.th} font-semibold text-[#3D3830] border-b border-[#3D3830]/12 whitespace-nowrap`}>
          {formatTelemetryAndHighlightNodes(children, searchQuery, numericFontClass)}
        </th>
      ),
      td: ({ children }: { children?: React.ReactNode }) => (
        <td className={`px-3 sm:px-3.5 py-2 ${sizeTokens.table} text-[#5C5449] border-b border-[#3D3830]/8 align-top`}>
          {formatTelemetryAndHighlightNodes(children, searchQuery, numericFontClass)}
        </td>
      ),
    }),
    [numericFontClass, searchQuery, sizeTokens]
  );

  const markdownComponents = useMemo(
    () => buildMarkdownComponents(false),
    [buildMarkdownComponents]
  );

  const cardMarkdownComponents = useMemo(
    () => buildMarkdownComponents(true),
    [buildMarkdownComponents]
  );

  const renderMarkdownWithWidgets = useCallback(
    (
      markdown: string,
      components: ReturnType<typeof buildMarkdownComponents>,
      widgetMap: Map<string, TimingProgressWidget>,
      inCard: boolean,
      className: string
    ) => {
      const segments = splitMarkdownWithTimingWidgets(markdown, widgetMap);
      if (segments.length === 0) return null;
      return (
        <div className={className}>
          {segments.map((seg, idx) =>
            seg.kind === 'widget' ? (
              <TimingProgressBar
                key={`tw-${seg.widget.id}-${idx}`}
                widget={seg.widget}
                inCard={inCard}
                numericFontClass={numericFontClass}
              />
            ) : (
              <ReactMarkdown
                key={`md-${idx}`}
                remarkPlugins={[remarkGfm]}
                components={components}
              >
                {seg.text}
              </ReactMarkdown>
            )
          )}
        </div>
      );
    },
    [numericFontClass]
  );

  const renderEditorialContent = useCallback(
    (
      rawMarkdown: string,
      useDetailedCards: boolean,
      timingWidgets?: TimingProgressWidget[] | null
    ) => {
      const clean = stripInlineTechBreakdown(rawMarkdown);
      const widgetMap = new Map<string, TimingProgressWidget>();
      if (Array.isArray(timingWidgets)) {
        for (const w of timingWidgets) {
          if (w && w.id) widgetMap.set(w.id.toLowerCase(), w);
        }
      }

      if (!useDetailedCards) {
        return renderMarkdownWithWidgets(
          clean,
          markdownComponents,
          widgetMap,
          false,
          `space-y-3 min-w-0 ${sizeTokens.body} text-[#5C5449]`
        );
      }

      const { intro, sections } = splitMarkdownIntoDetailedSections(clean);
      if (sections.length === 0) {
        return renderMarkdownWithWidgets(
          clean,
          markdownComponents,
          widgetMap,
          false,
          `space-y-3 min-w-0 ${sizeTokens.body} text-[#5C5449]`
        );
      }

      return (
        <div className="space-y-3 min-w-0">
          {intro &&
            renderMarkdownWithWidgets(
              intro,
              markdownComponents,
              widgetMap,
              false,
              `space-y-3 min-w-0 ${sizeTokens.body} text-[#5C5449]`
            )}
          {sections.map((sec, sIdx) => (
            <section
              key={`${sIdx}-${sec.title}`}
              className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] px-4 py-3.5 sm:px-5 sm:py-4 my-3 shadow-[0_1px_2px_rgba(61,56,48,0.03)] min-w-0"
            >
              <h3
                className={`font-cc-display ${sizeTokens.h2} font-semibold tracking-[-0.02em] text-[#3D3830] pb-2 mb-2.5 border-b border-[#3D3830]/10`}
              >
                {formatStringWithTelemetryAndHighlight(sec.title, searchQuery, numericFontClass)}
              </h3>
              {sec.body &&
                renderMarkdownWithWidgets(
                  sec.body,
                  cardMarkdownComponents,
                  widgetMap,
                  true,
                  `space-y-2.5 min-w-0 ${sizeTokens.body} text-[#5C5449]`
                )}
            </section>
          ))}
        </div>
      );
    },
    [
      cardMarkdownComponents,
      markdownComponents,
      numericFontClass,
      renderMarkdownWithWidgets,
      searchQuery,
      sizeTokens,
    ]
  );

  // Minimal Calm Empty State for New Chat
  if (messages.length === 0 && !isStreaming && !inlineChartCreation) {
    if (activePillar === 'clarity') {
      return (
        <div
          key={conversation?.id || 'empty-clarity'}
          className="animate-cc-tab-panel flex-1 min-h-0 overflow-y-auto px-5 md:px-8 pt-8 pb-36 sm:pb-40 flex flex-col items-center"
        >
          <div className="w-full max-w-lg my-auto flex flex-col items-center text-center space-y-6">
            <div className="space-y-2.5">
              <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F1ECE3] border border-[#3D3830]/10 text-[#B8965A]">
                <Lightbulb className="h-5 w-5" />
              </div>
              <h2 className="font-cc-display text-3xl sm:text-4xl font-semibold text-[#3D3830] tracking-[-0.02em]">
                {welcomeTitle && welcomeTitle !== "I'm ready" ? welcomeTitle : 'Clarity'}
              </h2>
              <p className="text-xs sm:text-sm text-[#5C5449] max-w-md mx-auto leading-relaxed">
                {welcomeSubtitle ||
                  'Your off-record sidekick for quick doubts, prompt drafting, and everyday questions — kept completely separate from your birth chart memory.'}
              </p>
            </div>

            <div className="w-full space-y-2 text-left">
              {CLARITY_STARTERS.map((starter) => (
                <button
                  key={starter.title}
                  type="button"
                  onClick={() => onSelectClarityPrompt?.(starter.prompt)}
                  className="group w-full flex items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-3 text-left hover:border-[#3D3830]/28 hover:bg-[#F1ECE3]/55 transition-all cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#3D3830]">{starter.title}</p>
                    <p className="text-[11px] text-[#8B8275] truncate mt-0.5">{starter.prompt}</p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-[#8B8275] group-hover:text-[#3D3830] group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    const emptyDropdownPortal =
      openEmptyDropdown && emptyMenuCoords && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={emptyPortalMenuRef}
              role="listbox"
              aria-label={
                openEmptyDropdown === 'council'
                  ? 'Choose Council Guide'
                  : 'Choose Birth Chart Profile'
              }
              onKeyDown={(e) => {
                if (
                  e.key !== 'ArrowDown' &&
                  e.key !== 'ArrowUp' &&
                  e.key !== 'Home' &&
                  e.key !== 'End'
                ) {
                  return;
                }
                const items = Array.from(
                  emptyPortalMenuRef.current?.querySelectorAll<HTMLButtonElement>(
                    '[role="option"]'
                  ) || []
                );
                if (items.length === 0) return;
                e.preventDefault();
                const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);
                let nextIdx = 0;
                if (e.key === 'ArrowDown') {
                  nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % items.length;
                } else if (e.key === 'ArrowUp') {
                  nextIdx = currentIdx <= 0 ? items.length - 1 : currentIdx - 1;
                } else if (e.key === 'Home') {
                  nextIdx = 0;
                } else if (e.key === 'End') {
                  nextIdx = items.length - 1;
                }
                items[nextIdx]?.focus();
              }}
              style={{
                position: 'fixed',
                left: `${emptyMenuCoords.left}px`,
                width: `${emptyMenuCoords.width}px`,
                zIndex: 240,
                ...(emptyMenuCoords.direction === 'up'
                  ? { bottom: `${emptyMenuCoords.bottom}px` }
                  : { top: `${emptyMenuCoords.top}px` }),
              }}
              className={`${
                emptyMenuCoords.direction === 'up'
                  ? 'animate-cc-dropdown-up'
                  : 'animate-cc-dropdown-down'
              } motion-reduce:animate-none rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-[0_20px_48px_-12px_rgba(61,56,48,0.24),0_4px_12px_-4px_rgba(61,56,48,0.08)] overflow-hidden text-left`}
            >
              {openEmptyDropdown === 'council' ? (
                <div
                  style={{ maxHeight: `${emptyMenuCoords.maxHeight}px` }}
                  className="overflow-y-auto overscroll-contain p-1.5 space-y-0.5"
                >
                  {(catalog?.experts || []).map((opt) => {
                    const isSelected = expertSlug === opt.slug;
                    return (
                      <button
                        key={opt.slug}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setOpenEmptyDropdown(null);
                          onChangeExpert?.(opt.slug);
                        }}
                        className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#F1ECE3] text-[#3D3830]'
                            : 'hover:bg-[#F1ECE3]/75 text-[#3D3830]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-[#3D3830] truncate">
                            {opt.displayName}
                          </p>
                          {opt.subtitle && (
                            <p className="text-[11px] text-[#8B8275] truncate mt-0.5">
                              {opt.subtitle}
                            </p>
                          )}
                        </div>
                        {isSelected && <Check className="h-3.5 w-3.5 text-[#2D6A4F] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <>
                  <div
                    style={{ maxHeight: `${Math.max(120, emptyMenuCoords.maxHeight - 58)}px` }}
                    className="overflow-y-auto overscroll-contain p-1.5 space-y-0.5"
                  >
                    {profiles.length === 0 ? (
                      <p className="px-3 py-3 text-xs text-[#8B8275] text-center">
                        No saved birth charts yet — optional for companionship, used for natal astrology readings.
                      </p>
                    ) : (
                      profiles.map((p) => {
                        const isSelected = profile?.id === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setOpenEmptyDropdown(null);
                              onSelectProfile(p.id);
                            }}
                            className={`w-full min-h-[42px] flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#F1ECE3] text-[#3D3830]'
                                : 'hover:bg-[#F1ECE3]/75 text-[#3D3830]'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium text-[#3D3830] truncate">
                                {getProfileDisplayLabel(p)}
                              </p>
                              <p className="text-[11px] text-[#8B8275] truncate">
                                {formatReadableDate(p.birth_date)} · {p.birth_city}
                                {p.birth_country ? `, ${p.birth_country}` : ''}
                              </p>
                            </div>
                            {isSelected && <Check className="h-3.5 w-3.5 text-[#2D6A4F] shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="border-t border-[#3D3830]/10 p-1.5 bg-[#FAF7F2]">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenEmptyDropdown(null);
                        onOpenAddChartModal();
                      }}
                      className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A453D] px-3 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span>Add New</span>
                    </button>
                  </div>
                </>
              )}
            </div>,
            document.body
          )
        : null;

    const newChatActionButtons = (
      <div
        ref={emptyDropdownRef}
        className="flex flex-col items-center gap-2.5 pt-1 w-full max-w-md mx-auto"
      >
        {/* Row 1: Primary Council Guide + Birth Profile pair cleanly side-by-side */}
        <div className="flex items-center justify-center gap-2 w-full">
          <button
            ref={emptyCouncilBtnRef}
            type="button"
            onClick={() =>
              setOpenEmptyDropdown((prev) => (prev === 'council' ? null : 'council'))
            }
            aria-expanded={openEmptyDropdown === 'council'}
            aria-haspopup="listbox"
            className={`flex-1 sm:flex-initial min-w-0 min-h-[44px] inline-flex items-center justify-between sm:justify-center gap-2 rounded-full border px-3.5 sm:px-4 py-2 text-xs font-medium transition-colors cursor-pointer cc-focus-ring ${
              openEmptyDropdown === 'council'
                ? 'border-[#3D3830]/35 bg-[#F1ECE3] text-[#3D3830]'
                : 'border-[#3D3830]/15 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#F1ECE3]'
            }`}
          >
            <span className="truncate">{activeExpertLabel}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#8B7355] shrink-0 transition-transform duration-150 ${
                openEmptyDropdown === 'council' ? 'rotate-180' : ''
              }`}
            />
          </button>

          <button
            ref={emptyProfileBtnRef}
            type="button"
            onClick={() =>
              setOpenEmptyDropdown((prev) => (prev === 'profile' ? null : 'profile'))
            }
            aria-expanded={openEmptyDropdown === 'profile'}
            aria-haspopup="listbox"
            className={`flex-1 sm:flex-initial min-w-0 min-h-[44px] inline-flex items-center justify-between sm:justify-center gap-2 rounded-full border px-3.5 sm:px-4 py-2 text-xs font-medium transition-colors cursor-pointer cc-focus-ring ${
              profile
                ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
                : openEmptyDropdown === 'profile'
                ? 'border-[#3D3830]/35 bg-[#F1ECE3] text-[#3D3830]'
                : 'border-[#3D3830]/15 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#F1ECE3]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <UserCheck
                className={`h-3.5 w-3.5 shrink-0 ${
                  profile ? 'text-[#FAF7F2]/85' : 'text-[#8B7355]'
                }`}
              />
              <span className="truncate">{activeProfileButtonLabel}</span>
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                profile ? 'text-[#FAF7F2]/80' : 'text-[#8B7355]'
              } ${openEmptyDropdown === 'profile' ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        {/* Row 2: Quiet General Chart secondary action tucked cleanly beneath */}
        <button
          type="button"
          onClick={() => {
            setOpenEmptyDropdown(null);
            onSelectGeneralChart();
          }}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-colors cursor-pointer cc-focus-ring ${
            generalReadyMode && !profile
              ? 'bg-[#F1ECE3] text-[#3D3830] border border-[#4A453D]/30'
              : 'text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3]/70'
          }`}
        >
          <Sparkles className="h-3 w-3 text-[#8B7355] shrink-0" />
          <span>General Chart</span>
        </button>

        {emptyDropdownPortal}
      </div>
    );

    return (
      <div
        key={conversation?.id || 'empty'}
        className="animate-cc-tab-panel flex-1 min-h-0 overflow-y-auto px-5 md:px-8 pt-8 pb-36 sm:pb-40 flex flex-col items-center"
      >
        <div className="w-full max-w-xl my-auto flex flex-col items-center text-center space-y-6">
          {generalReadyMode && !profile ? (
            <div className="w-full max-w-lg space-y-5">
              <div className="rounded-3xl border border-[#3D3830]/10 bg-[#FDFBF7] px-6 py-6 text-left shadow-xs">
                <p className={`${sizeTokens.body} text-[#3D3830]`}>
                  {isWesternSystem &&
                  (!generalReadyMessage ||
                    generalReadyMessage ===
                      "Great, I'm ready to answer any question you may have regarding Vedic Astrology.")
                    ? "Great, I'm ready to answer any question you may have regarding Western Astrology."
                    : generalReadyMessage ||
                      "Great, I'm ready to answer any question you may have regarding Vedic Astrology."}
                </p>
              </div>
              {newChatActionButtons}
            </div>
          ) : profile ? (
            <div className="space-y-4">
              <p className="text-xs text-[#8B8275]">
                {profileLabel} · {formatReadableDate(profile.birth_date)} · {profile.birth_city}
              </p>
              <h2 className="font-cc-display text-4xl sm:text-[42px] font-semibold text-[#3D3830] tracking-[-0.025em]">
                {welcomeTitle || "I'm ready"}
              </h2>
              {welcomeSubtitle && (
                <p className="text-sm text-[#5C5449] max-w-md mx-auto leading-relaxed">
                  {welcomeSubtitle}
                </p>
              )}
              {newChatActionButtons}
            </div>
          ) : (
            <div className="space-y-6 w-full">
              <div className="space-y-2">
                <h2 className="font-cc-display text-4xl sm:text-[44px] font-semibold text-[#3D3830] tracking-[-0.025em]">
                  {welcomeTitle || "I'm ready"}
                </h2>
                {welcomeSubtitle && (
                  <p className="text-sm text-[#5C5449] max-w-md mx-auto leading-relaxed">
                    {welcomeSubtitle}
                  </p>
                )}
              </div>

              {newChatActionButtons}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex-1 min-h-0 flex flex-col">
      <div
        ref={scrollContainerRef}
        onScroll={handleThreadScroll}
        key={conversation?.id || 'thread'}
        className={`animate-cc-tab-panel flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 ${
          onOpenBirthChart || (onToggleQuestionIndex && questionCount >= 1)
            ? 'pr-12 sm:px-6 sm:pr-14 md:px-8'
            : 'md:px-8'
        } pt-6 ${isComposerMinimized ? 'pb-20 sm:pb-24' : 'pb-36 sm:pb-40'}`}
      >
        <div className={`mx-auto max-w-2xl ${isBubbleThread ? 'space-y-4' : 'space-y-7'}`}>
          {/* Quiet Companion Identity Strip at top of Companion conversations */}
          {activePillar === 'companion' && activeCompanionPersona && (
            <div className="rounded-3xl border border-[#3D3830]/10 bg-[#FDFBF7] px-4 sm:px-5 py-3.5 sm:py-4 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onOpenCompanionProfile?.(activeCompanionCard || undefined)}
                  className="flex items-center gap-3 min-w-0 text-left hover:opacity-85 transition-opacity cursor-pointer"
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
                    size="md"
                    shape="circle"
                  />
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <h3 className="font-cc-display text-lg font-semibold text-[#3D3830] truncate">
                        {activeCompanionPersona.name}
                      </h3>
                      {(activeCompanionCard?.display_age_publicly ??
                        activeCompanionPersona.display_age_publicly) !== false && (
                        <span className="text-xs font-mono tabular-nums text-[#8B8275]">
                          {activeCompanionPersona.age}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5C5449] truncate">
                      {activeCompanionCard?.primary_expertise ||
                        activeCompanionPersona.role_label}
                      {activeCompanionCard?.cultural_fluency
                        ? ` · ${activeCompanionCard.cultural_fluency}`
                        : activeCompanionPersona.background
                        ? ` · ${activeCompanionPersona.background}`
                        : ''}
                    </p>
                  </div>
                </button>

                {onOpenCompanionProfile && (
                  <button
                    type="button"
                    onClick={() => onOpenCompanionProfile(activeCompanionCard || undefined)}
                    className="shrink-0 min-h-[36px] rounded-full border border-[#3D3830]/12 bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                  >
                    Profile
                  </button>
                )}
              </div>
              <p className="text-xs text-[#5C5449] leading-relaxed">
                {activeCompanionCard?.short_bio || activeCompanionPersona.bio}
              </p>
            </div>
          )}

          {hasMoreMessages && onLoadEarlierMessages && (
            <div className="flex justify-center">
              <button
                type="button"
                disabled={loadingEarlierMessages}
                onClick={onLoadEarlierMessages}
                className="rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-4 py-1.5 text-xs font-medium text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors disabled:opacity-50"
              >
                {loadingEarlierMessages ? 'Loading earlier messages...' : 'Load earlier messages'}
              </button>
            </div>
          )}

          {messages.map((msg, idx) => {
            const parentMsg = msg.parent_message_id
              ? messageMap.get(msg.parent_message_id)
              : null;
            const isUser = msg.role === 'user';
            const isLatestFollowupHolder =
              latestAssistantWithFollowups?.id === msg.id &&
              !isStreaming &&
              !pendingProfileConfirm &&
              !inlineChartCreation;
            const isActiveMatch = activeMatchMessageId === msg.id || highlightedMsgId === msg.id;
            const isCopied = copiedMsgId === msg.id;

            if (isUser) {
              const showUserActions =
                activeUserMsgId === msg.id ||
                confirmDeleteMsgId === msg.id ||
                isCopied;

              return (
                <div
                  key={msg.id}
                  data-msg-id={msg.id}
                  data-user-bubble={msg.id}
                  className={`group animate-cc-message-in flex flex-col items-end space-y-1 transition-all duration-300 ${
                    msg.excluded_from_context ? 'opacity-50' : ''
                  } ${
                    highlightedMsgId === msg.id
                      ? 'ring-2 ring-[#B8965A]/80 bg-[#B8965A]/[0.07] rounded-2xl p-2 -mx-2'
                      : isActiveMatch
                      ? 'ring-1 ring-[#B8965A]/70 bg-[#B8965A]/[0.05] rounded-2xl p-2 -mx-2'
                      : ''
                  }`}
                >
                  {parentMsg && parentMsg.role === 'assistant' && (
                    <div className="max-w-[85%] rounded-xl border-l-2 border-[#8B7355] bg-[#F1ECE3]/70 px-3 py-1.5 text-[11px] text-[#5C5449]">
                      <span className="font-medium text-[#3D3830]">Replying to insight: </span>
                      <span className="line-clamp-2">
                        {cleanCompanionMarkupText(stripTimingBarTokens(parentMsg.content))}
                      </span>
                    </div>
                  )}

                  <div
                    onClick={() =>
                      setActiveUserMsgId((prev) => (prev === msg.id ? null : msg.id))
                    }
                    style={{
                      backgroundColor: isBubbleThread
                        ? 'var(--cc-exp-user-bubble-bg, #EAE3D7)'
                        : 'var(--cc-exp-user-bubble-editorial-bg, #F1ECE3)',
                      color: 'var(--cc-exp-user-bubble-ink, #3D3830)',
                      borderColor: 'var(--cc-exp-user-bubble-border, rgba(61, 56, 48, 0.12))',
                    }}
                    className={`${
                      isBubbleThread
                        ? 'max-w-[82%] sm:max-w-[75%] rounded-2xl rounded-br-sm border px-4 py-2.5'
                        : 'max-w-[85%] rounded-3xl rounded-tr-md border px-5 py-3.5'
                    } ${sizeTokens.body} whitespace-pre-wrap cursor-pointer`}
                  >
                    {highlightString(msg.content, searchQuery)}
                  </div>

                  {/* Hover / Single-Tap Revealed Icon-Only Controls */}
                  <div className="flex items-center gap-2 px-1 min-h-[28px]">
                    {msg.excluded_from_context && (
                      <span className="text-[11px] text-[#7A3E36]">
                        Excluded from context
                      </span>
                    )}

                    <div
                      className={`flex items-center gap-1 text-[#8B8275] transition-opacity duration-150 ${
                        showUserActions
                          ? 'opacity-100 pointer-events-auto'
                          : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto'
                      }`}
                    >
                      <Tooltip content={isCopied ? 'Copied' : 'Copy'} placement="top">
                        <button
                          type="button"
                          onClick={() => void handleCopyMessage(msg.id, msg.content)}
                          aria-label={isCopied ? 'Copied' : 'Copy message'}
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#F1ECE3] transition-colors cursor-pointer ${
                            isCopied ? 'text-[#2D6A4F]' : 'hover:text-[#3D3830]'
                          }`}
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </Tooltip>

                      {onAskAnotherAstrologer && activePillar !== 'clarity' && msg.content.trim().length > 0 && (
                        <Tooltip content="Ask another astrologer" placement="top">
                          <button
                            type="button"
                            onClick={() => onAskAnotherAstrologer(msg)}
                            aria-label="Ask another astrologer"
                            className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-medium text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors cursor-pointer"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5 text-[#8B7355]" />
                            <span className="hidden sm:inline">Ask another</span>
                          </button>
                        </Tooltip>
                      )}

                      <Tooltip
                        content={msg.excluded_from_context ? 'Include' : 'Exclude'}
                        placement="top"
                      >
                        <button
                          type="button"
                          onClick={() => onToggleExclude(msg)}
                          aria-label={
                            msg.excluded_from_context
                              ? 'Include message in context'
                              : 'Exclude message from context'
                          }
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors cursor-pointer"
                        >
                          {msg.excluded_from_context ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </Tooltip>

                      {confirmDeleteMsgId === msg.id ? (
                        <span className="inline-flex items-center gap-1.5 pl-1 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteMessage(msg.id);
                              setConfirmDeleteMsgId(null);
                              setActiveUserMsgId(null);
                            }}
                            className="text-[#7A3E36] font-medium hover:underline cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteMsgId(null)}
                            className="text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </span>
                      ) : (
                        <Tooltip content="Delete" placement="top">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteMsgId(msg.id)}
                            aria-label="Delete message"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#F1ECE3] hover:text-[#7A3E36] transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </Tooltip>
                      )}
                    </div>
                  </div>
                </div>
              );
            }

            // Assistant Editorial Prose Card
            const isSpeaking = speakingMsgId === msg.id;
            const showConfirmCard =
              activePillar === 'council' &&
              pendingProfileConfirm?.messageId === msg.id &&
              !inlineChartCreation;
            const clarificationData =
              activePillar === 'council' ? msg.suggestions_json?.clarification || null : null;
            const isActiveClarificationCard =
              Boolean(clarificationData && clarificationData.chips?.length) &&
              idx === messages.length - 1 &&
              !isStreaming;
            const availablePartnerProfiles =
              clarificationData?.kind === 'partner_required'
                ? profiles.filter((p) => p.id !== profile?.id).slice(0, 3)
                : [];

            const showSuggestionsFooter =
              enableFollowups &&
              isLatestFollowupHolder &&
              idx === messages.length - 1;

            const msgRenderStyle: ChatStyle =
              activePillar === 'companion'
                ? activeCompanionCard?.chat_style ||
                  msg.render_style ||
                  activeCompanionChatStyle
                : msg.render_style ||
                  activeGuideUi?.chat_style ||
                  (responseMode === 'detailed' ? 'structured' : 'editorial');

            const isBubbleMsg =
              activePillar !== 'clarity' && msgRenderStyle === 'chat_bubbles';
            const requestedMsgMode = messageReadingModes[msg.id] ?? responseMode;
            const readingView =
              activePillar === 'council' && msg.role === 'assistant'
                ? resolveDisplayedReading({
                    detailedContent: msg.content,
                    simpleContent: msg.simple_content,
                    requestedMode: requestedMsgMode,
                  })
                : {
                    effectiveMode: 'detailed' as const,
                    text: msg.content,
                    hasSimpleReading: false,
                    showUnavailableNotice: false,
                  };
            const visibleReadingMode = readingView.effectiveMode;
            const originalLangSlug = msg.language_used || 'English';
            const originalLangMeta = resolveLanguageMeta(originalLangSlug);
            const activeLangOverride = activeLangOverrideByMsg?.[msg.id] || null;
            const activeOverrideMeta = activeLangOverride
              ? resolveLanguageMeta(activeLangOverride)
              : null;
            const activeTranslationKey = activeOverrideMeta
              ? makeChatTranslationKey(msg.id, visibleReadingMode, activeOverrideMeta.code)
              : null;
            const activeTranslation =
              activeTranslationKey && translationsByKey
                ? translationsByKey[activeTranslationKey] || null
                : null;
            const isViewingTranslation = Boolean(
              activeTranslation && !activeTranslation.sameAsOriginal
            );
            const displayedText = activeTranslation
              ? activeTranslation.translatedContent
              : readingView.text;
            const displayedLang = activeTranslation
              ? activeTranslation.languageSlug
              : originalLangSlug;
            const displayedLangMeta = resolveLanguageMeta(displayedLang);

            // Preferred 1-tap target language when Translate button is clicked.
            const preferredHeaderMeta = !isAutoLanguageValue(languageSlug)
              ? resolveLanguageMeta(languageSlug)
              : null;
            const isHeaderLangDifferent = Boolean(
              preferredHeaderMeta &&
                (!originalLangMeta ||
                  preferredHeaderMeta.code.toLowerCase() !== originalLangMeta.code.toLowerCase())
            );
            const quickTranslateSlug = isHeaderLangDifferent
              ? preferredHeaderMeta!.slug
              : null;
            const quickTranslateMeta = quickTranslateSlug
              ? resolveLanguageMeta(quickTranslateSlug)
              : null;
            const pendingTranslateKey = activeTranslationKey
              ? activeTranslationKey
              : quickTranslateMeta
              ? makeChatTranslationKey(msg.id, visibleReadingMode, quickTranslateMeta.code)
              : null;
            const isTranslatingThisMsg = Boolean(
              pendingTranslateKey && translatingMsgKeys?.has(pendingTranslateKey)
            );
            const msgTranslationError =
              (activeTranslationKey && translationErrors?.[activeTranslationKey]) ||
              (pendingTranslateKey && translationErrors?.[pendingTranslateKey]) ||
              null;

            const cleanShareText = cleanCompanionMarkupText(
              stripTimingBarTokens(displayedText)
            );
            const hasFeltReaction = msg.reaction === 'heart' || msg.reaction === 'felt';

            const utilityFooterContent = (
              <div className="flex flex-wrap items-center justify-center sm:justify-end gap-0.5 text-[#8B8275]">
                {msg.excluded_from_context && (
                  <span className="mr-1.5 text-[11px] text-[#7A3E36]">
                    Excluded from context
                  </span>
                )}

                {activePillar === 'companion' && onReactToMessage && (
                  <Tooltip
                    content={hasFeltReaction ? 'Remove Felt reaction' : 'Felt this'}
                    placement="top"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onReactToMessage(msg, hasFeltReaction ? null : 'heart')
                      }
                      aria-label={hasFeltReaction ? 'Remove reaction' : 'React with heart'}
                      aria-pressed={hasFeltReaction}
                      className={`inline-flex h-7 items-center gap-1 rounded-full px-2 transition-colors cursor-pointer ${
                        hasFeltReaction
                          ? 'bg-[#F1E3E6] text-[#A36673]'
                          : 'hover:bg-[#F1ECE3] hover:text-[#3D3830]'
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${hasFeltReaction ? 'fill-current' : ''}`}
                      />
                      {hasFeltReaction && (
                        <span className="text-[10px] font-medium">Felt</span>
                      )}
                    </button>
                  </Tooltip>
                )}

                <Tooltip content={isCopied ? 'Copied' : 'Copy'} placement="top">
                  <button
                    type="button"
                    onClick={() => void handleCopyMessage(msg.id, cleanShareText)}
                    aria-label={isCopied ? 'Copied' : 'Copy response'}
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#F1ECE3] transition-colors cursor-pointer ${
                      isCopied ? 'text-[#2D6A4F]' : 'hover:text-[#3D3830]'
                    }`}
                  >
                    {isCopied ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </Tooltip>

                {enableListen && speechSupported && (
                  <Tooltip
                    content={isSpeaking ? 'Stop reading' : 'Listen'}
                    placement="top"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleListen(msg, displayedText, displayedLang)}
                      aria-label={isSpeaking ? 'Stop reading aloud' : 'Listen to response'}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#F1ECE3] transition-colors cursor-pointer ${
                        isSpeaking
                          ? 'bg-[#F1ECE3] text-[#8B7355]'
                          : 'hover:text-[#3D3830]'
                      }`}
                    >
                      {isSpeaking ? (
                        <VolumeX className="h-3.5 w-3.5 animate-pulse" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </Tooltip>
                )}

                {msg.role === 'assistant' && onTranslateMessage && (
                  <div
                    data-translate-picker-root="true"
                    className="relative inline-flex items-center"
                  >
                    {isViewingTranslation && onShowOriginalMessage ? (
                      <Tooltip
                        content={`Showing ${displayedLangMeta?.nativeName || displayedLang} · Tap for original`}
                        placement="top"
                      >
                        <button
                          type="button"
                          onClick={() => onShowOriginalMessage(msg.id)}
                          aria-label="Show original message language"
                          className="inline-flex h-7 items-center gap-1 rounded-full border border-[#B8965A]/40 bg-[#F7F1E5] px-2 text-[10.5px] font-semibold text-[#3D3830] hover:bg-[#EFE4CF] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="h-3 w-3 text-[#8B7355]" aria-hidden="true" />
                          <span>Original</span>
                        </button>
                      </Tooltip>
                    ) : (
                      <Tooltip
                        content={
                          isTranslatingThisMsg
                            ? 'Translating…'
                            : quickTranslateMeta
                            ? `Translate to ${quickTranslateMeta.nativeName}`
                            : 'Translate reply'
                        }
                        placement="top"
                      >
                        <button
                          type="button"
                          disabled={isTranslatingThisMsg}
                          onClick={() => {
                            if (quickTranslateSlug) {
                              onTranslateMessage(msg, visibleReadingMode, quickTranslateSlug);
                            } else {
                              setOpenTranslatePickerMsgId((prev) =>
                                prev === msg.id ? null : msg.id
                              );
                            }
                          }}
                          aria-label={
                            quickTranslateMeta
                              ? `Translate reply to ${quickTranslateMeta.englishName}`
                              : 'Choose language to translate reply'
                          }
                          aria-expanded={openTranslatePickerMsgId === msg.id}
                          className={`inline-flex h-7 items-center gap-1 rounded-full px-2 text-[10.5px] font-medium transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                            isTranslatingThisMsg || openTranslatePickerMsgId === msg.id
                              ? 'bg-[#F1ECE3] text-[#3D3830]'
                              : 'hover:bg-[#F1ECE3] hover:text-[#3D3830]'
                          }`}
                        >
                          {isTranslatingThisMsg ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B8965A]" />
                          ) : (
                            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span className="hidden sm:inline">
                            {isTranslatingThisMsg ? 'Translating…' : 'Translate'}
                          </span>
                        </button>
                      </Tooltip>
                    )}

                    {openTranslatePickerMsgId === msg.id && (
                      <div
                        role="listbox"
                        aria-label="Translate this reply into"
                        className="absolute bottom-full right-0 z-40 mb-1.5 w-48 max-h-56 overflow-y-auto rounded-xl border border-[#3D3830]/15 bg-[#FFFFFF] p-1 shadow-[0_14px_32px_-12px_rgba(61,56,48,0.28)]"
                      >
                        <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]">
                          Translate to
                        </p>
                        {sortedTranslateLanguages
                          .filter(
                            (lang) =>
                              !originalLangMeta ||
                              lang.code.toLowerCase() !== originalLangMeta.code.toLowerCase()
                          )
                          .map((lang) => (
                            <button
                              key={lang.slug}
                              type="button"
                              role="option"
                              aria-selected={false}
                              onClick={() => {
                                setOpenTranslatePickerMsgId(null);
                                onTranslateMessage(msg, visibleReadingMode, lang.slug);
                              }}
                              className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                            >
                              <span dir={lang.dir} className="truncate font-medium">
                                {lang.nativeName}
                              </span>
                              <span className="shrink-0 text-[10px] uppercase text-[#8B8275]">
                                {lang.code.split('-')[0]}
                              </span>
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                )}

                {enableWhatsappShare && (
                  <Tooltip content="Share on WhatsApp" placement="top">
                    <a
                      href={getWhatsAppShareUrl(cleanShareText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Share on WhatsApp"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors cursor-pointer"
                    >
                      <WhatsAppOutlineIcon className="h-3.5 w-3.5" />
                    </a>
                  </Tooltip>
                )}

                {onSaveToNotes && (
                  <Tooltip
                    content={
                      savedNoteMsgIds?.has(msg.id)
                        ? 'Saved to Notes'
                        : 'Save to Notes'
                    }
                    placement="top"
                  >
                    <button
                      type="button"
                      disabled={savingNoteMsgId === msg.id}
                      onClick={() => onSaveToNotes(msg)}
                      aria-label={
                        savedNoteMsgIds?.has(msg.id)
                          ? 'Saved to Notes'
                          : 'Save insight to Notes'
                      }
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#F1ECE3] transition-colors cursor-pointer disabled:opacity-50 ${
                        savedNoteMsgIds?.has(msg.id)
                          ? 'text-[#2D6A4F]'
                          : 'hover:text-[#3D3830]'
                      }`}
                    >
                      {savingNoteMsgId === msg.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Bookmark
                          className={`h-3.5 w-3.5 ${
                            savedNoteMsgIds?.has(msg.id) ? 'fill-current' : ''
                          }`}
                        />
                      )}
                    </button>
                  </Tooltip>
                )}

                {activePillar === 'council' &&
                  msg.role === 'assistant' &&
                  onHandoffToCompanion && (
                    <Tooltip content={`Discuss with a ${COMPANION_LABEL_SINGULAR}`} placement="top">
                      <button
                        type="button"
                        onClick={() => onHandoffToCompanion(msg)}
                        aria-label={`Discuss this reading with a ${COMPANION_LABEL_SINGULAR}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors cursor-pointer"
                      >
                        <HeartHandshake className="h-3.5 w-3.5" />
                      </button>
                    </Tooltip>
                  )}

                <Tooltip
                  content={msg.is_starred ? 'Unstar' : 'Star'}
                  placement="top"
                >
                  <button
                    type="button"
                    onClick={() => onToggleStar(msg)}
                    aria-label={msg.is_starred ? 'Unstar response' : 'Star response'}
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#F1ECE3] transition-colors cursor-pointer ${
                      msg.is_starred ? 'text-[#8B7355]' : 'hover:text-[#3D3830]'
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${msg.is_starred ? 'fill-current' : ''}`}
                    />
                  </button>
                </Tooltip>

                <Tooltip content="Reply" placement="top">
                  <button
                    type="button"
                    onClick={() => onReplyToMessage(msg)}
                    aria-label="Reply to response"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors cursor-pointer"
                  >
                    <Reply className="h-3.5 w-3.5" />
                  </button>
                </Tooltip>

                <Tooltip
                  content={msg.excluded_from_context ? 'Include' : 'Exclude'}
                  placement="top"
                >
                  <button
                    type="button"
                    onClick={() => onToggleExclude(msg)}
                    aria-label={
                      msg.excluded_from_context
                        ? 'Include response in context'
                        : 'Exclude response from context'
                    }
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors cursor-pointer"
                  >
                    {msg.excluded_from_context ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
                  </button>
                </Tooltip>

                {confirmDeleteMsgId === msg.id ? (
                  <span className="inline-flex items-center gap-1.5 pl-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteMessage(msg.id);
                        setConfirmDeleteMsgId(null);
                      }}
                      className="text-[#7A3E36] font-medium hover:underline cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteMsgId(null)}
                      className="text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </span>
                ) : (
                  <Tooltip content="Delete" placement="top">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteMsgId(msg.id)}
                      aria-label="Delete response"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#F1ECE3] hover:text-[#7A3E36] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </Tooltip>
                )}

                {isAdmin && onInspectMessage && msg.role === 'assistant' && (
                  <Tooltip content="Inspect consultation trace (Admin)" placement="top">
                    <button
                      type="button"
                      onClick={() => onInspectMessage(msg)}
                      aria-label="Inspect consultation trace (Admin)"
                      className="ml-0.5 inline-flex h-7 items-center gap-1 rounded-full border border-[#B8965A]/45 bg-[#1F2229] px-2 text-[10px] font-medium text-[#F4EFE6] hover:bg-[#292D36] transition-colors cursor-pointer"
                    >
                      <Layers className="h-3 w-3 text-[#B8965A]" />
                      <span className="hidden sm:inline">Inspect</span>
                    </button>
                  </Tooltip>
                )}
              </div>
            );

            const referralPayload =
              activePillar === 'companion' ? msg.referral_json || null : null;
            const referredCard = referralPayload?.slug
              ? companionCatalogBySlug.get(referralPayload.slug) || null
              : null;
            const isDetailedPeekOpen = Boolean(expandedDetailedIds[msg.id]);

            return (
              <article
                key={msg.id}
                data-msg-id={msg.id}
                className={`animate-cc-message-in transition-all ${
                  isBubbleMsg
                    ? 'space-y-2 pb-1'
                    : 'space-y-3 border-b border-[#3D3830]/10 pb-6'
                } ${msg.excluded_from_context ? 'opacity-50' : ''} ${
                  isActiveMatch
                    ? 'ring-1 ring-[#B8965A]/70 bg-[#B8965A]/[0.05] rounded-2xl p-3 -mx-3'
                    : ''
                }`}
              >
                {activePillar === 'companion' && activeCompanionPersona && !isBubbleMsg && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenCompanionProfile?.(activeCompanionCard || undefined)
                      }
                      className="inline-flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
                    >
                      <CompanionAvatar
                        name={activeCompanionPersona.name}
                        avatarUrl={
                          activeCompanionCard?.avatar_url ??
                          activeCompanionPersona.avatar_url
                        }
                        palette={
                          activeCompanionCard?.monogram_palette ??
                          activeCompanionPersona.monogram_palette
                        }
                        size="xs"
                        shape="circle"
                      />
                      <span className="text-[11.5px] font-bold text-[#3D3830]">
                        {activeCompanionPersona.name}
                      </span>
                    </button>
                  </div>
                )}
                {activePillar === 'clarity' && (
                  <p className="text-[11px] font-medium text-[#8B8275]">Clarity</p>
                )}
                {activePillar === 'council' && msg.expert_used && (() => {
                  const vedicMeta =
                    msg.suggestions_json?.vedic_meta || msg.suggestions_json?.sutra_meta;
                  const showBadge =
                    Boolean(vedicMeta) &&
                    vedicMeta!.executionPath !== 'direct_ci' &&
                    vedicMeta!.executionPath !== 'adaptive_ci' &&
                    Boolean(vedicMeta!.convergenceBandLabel && vedicMeta!.convergenceBandLabel.trim()) &&
                    (vedicMeta!.isDeepAudit ||
                      vedicMeta!.intent === 'HARD_DECISION' ||
                      vedicMeta!.intent === 'TIMING' ||
                      vedicMeta!.intent === 'SOFT_HORIZON' ||
                      vedicMeta!.intent === 'PEER_AUDIT');
                  return (
                    <div className="flex flex-wrap items-center gap-2">
                      {!isBubbleMsg && (
                        <div className="inline-flex items-center gap-1.5">
                          <AstrologerAvatar
                            name={getCouncilSpeakerLabel(msg.expert_used)}
                            slug={msg.expert_used}
                            avatarUrl={resolveCouncilExpertAvatarUrl(msg.expert_used, catalog)}
                            size="2xs"
                          />
                          <p className="text-[11.5px] font-bold text-[#3D3830]">
                            {msg.expert_used === 'parashari'
                              ? 'Parashari Jyotish (Parashari)'
                              : msg.expert_used === 'kp_precision'
                              ? 'KP Astrology (KP)'
                              : msg.expert_used === 'jaimini'
                              ? 'Jaimini Jyotish (Jaimini)'
                              : msg.expert_used === 'western_astrologer'
                              ? 'Western Astrologer (Western)'
                              : msg.expert_used === 'modern_astrologer'
                              ? 'Modern Astrologer (Western)'
                              : msg.expert_used === 'hellenistic_astrologer'
                              ? 'Hellenistic Astrologer (Hellenistic)'
                              : msg.expert_used === 'tarot_reader'
                              ? 'Tarot'
                              : msg.expert_used === 'numerologist'
                              ? 'Numerology'
                              : 'Vedic Astrologer (Vedic)'}
                          </p>
                        </div>
                      )}
                      {showBadge && vedicMeta && (
                        <Tooltip
                          content={
                            vedicMeta.isDeepAudit
                              ? `Deep Council Audit (${vedicMeta.lensesSucceeded ?? 4}/4 specialist checks adjudicated across ${vedicMeta.convergenceBandLabel})`
                              : `Multi-system Observatory check (${vedicMeta.convergenceBandLabel}${
                                  vedicMeta.cancellationsCount > 0
                                    ? ` · ${vedicMeta.cancellationsCount} cancellation${
                                        vedicMeta.cancellationsCount === 1 ? '' : 's'
                                      } checked`
                                    : ''
                                })`
                          }
                          placement="top"
                        >
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wide ${
                              vedicMeta.isDeepAudit
                                ? 'border-[#B8965A]/45 bg-[#292D36] text-[#F4EFE6]'
                                : 'border-[#3D3830]/12 bg-[#F1ECE3] text-[#5C5449]'
                            }`}
                          >
                            <Sparkles
                              className={`h-2.5 w-2.5 ${
                                vedicMeta.isDeepAudit ? 'text-[#B8965A]' : 'text-[#8B7355]'
                              }`}
                            />
                            <span>
                              {vedicMeta.isDeepAudit
                                ? `Deep Council Audit · ${vedicMeta.convergenceBandLabel}`
                                : vedicMeta.convergenceBandLabel}
                            </span>
                          </span>
                        </Tooltip>
                      )}

                      {/* Compact stateful per-message ReadingModeButton (0 API calls, 0 credits) */}
                      <div className="ml-auto shrink-0">
                        <ReadingModeButton
                          variant="compact"
                          effectiveMode={readingView.effectiveMode}
                          unavailableReason={
                            !readingView.hasSimpleReading
                              ? 'Essence view is unavailable for this earlier response — showing full Analysis.'
                              : null
                          }
                          onToggle={(nextMode) => {
                            setMessageReadingModes((prev) => ({ ...prev, [msg.id]: nextMode }));
                            if (activeLangOverride && activeOverrideMeta && onTranslateMessage) {
                              const nextKey = makeChatTranslationKey(
                                msg.id,
                                nextMode,
                                activeOverrideMeta.code
                              );
                              if (!translationsByKey?.[nextKey]) {
                                onTranslateMessage(msg, nextMode, activeLangOverride);
                              }
                            }
                          }}
                        />
                      </div>
                    </div>
                  );
                })()}

                {/* Quiet translation state strip when showing a translated edition or translating */}
                {msg.role === 'assistant' &&
                  (isViewingTranslation || isTranslatingThisMsg || msgTranslationError) && (
                    <div className="flex flex-wrap items-center gap-2 px-0.5 text-[11px] text-[#6E665B]">
                      {isTranslatingThisMsg && (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#5C5449]">
                          <Loader2 className="h-3 w-3 animate-spin text-[#B8965A]" />
                          Translating…
                        </span>
                      )}
                      {!isTranslatingThisMsg && isViewingTranslation && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="font-medium text-[#5C5449]">
                            Translated · {displayedLangMeta?.nativeName || displayedLang}
                          </span>
                          {onShowOriginalMessage && (
                            <button
                              type="button"
                              onClick={() => onShowOriginalMessage(msg.id)}
                              className="font-semibold text-[#8B7355] hover:text-[#3D3830] hover:underline cursor-pointer"
                            >
                              Show Original
                            </button>
                          )}
                        </span>
                      )}
                      {!isTranslatingThisMsg && msgTranslationError && (
                        <span className="inline-flex items-center gap-1.5 text-[#7A3E36]">
                          <span>{msgTranslationError}</span>
                          {onTranslateMessage && (activeLangOverride || quickTranslateSlug) && (
                            <button
                              type="button"
                              onClick={() =>
                                onTranslateMessage(
                                  msg,
                                  visibleReadingMode,
                                  activeLangOverride || quickTranslateSlug!
                                )
                              }
                              className="font-semibold underline hover:text-[#3D3830] cursor-pointer"
                            >
                              Retry
                            </button>
                          )}
                        </span>
                      )}
                    </div>
                  )}

                {/* Honest notice when a historical/fallback message lacks a stored Essence reading */}
                {activePillar === 'council' && readingView.showUnavailableNotice && (
                  <p className="text-[11px] text-[#6E665B] italic px-0.5">
                    Essence view unavailable for earlier responses — showing full Analysis.
                  </p>
                )}

                {/* 5-Style Adaptive Message Body Renderer */}
                {(() => {
                  const hasTechBreakdown = Boolean(msg.suggestions_json?.tech_breakdown);
                  const cleanText = cleanCompanionMarkupText(displayedText);
                  const msgTypography = getContentTypographyProps(displayedLang);
                  const effectiveMsgFontFamily = resolveProseReadingFontFamily(
                    readingFont,
                    msgTypography.fontFamily
                  );
                  const msgProseStyle = effectiveMsgFontFamily
                    ? { fontFamily: effectiveMsgFontFamily }
                    : undefined;
                  const msgDirClass = msgTypography.dir === 'rtl' ? 'text-right' : '';
                  const msgTarotSpread =
                    msg.suggestions_json?.tarot_spread &&
                    Array.isArray(msg.suggestions_json.tarot_spread.cards) &&
                    msg.suggestions_json.tarot_spread.cards.length > 0
                      ? msg.suggestions_json.tarot_spread
                      : null;
                  const tarotStartRevealed = !freshTarotMsgIds?.has(msg.id);

                  if (isBubbleMsg) {
                    const bubbles = splitCompanionBubbles(displayedText);
                    const bubbleList = bubbles.length > 0 ? bubbles : [cleanText || displayedText];
                    const bubbleWidgetMap = new Map<string, TimingProgressWidget>();
                    if (Array.isArray(msg.suggestions_json?.timing_widgets)) {
                      for (const w of msg.suggestions_json.timing_widgets) {
                        if (w && w.id) bubbleWidgetMap.set(w.id.toLowerCase(), w);
                      }
                    }
                    const bubbleSpeakerName =
                      activePillar === 'companion' && activeCompanionPersona
                        ? activeCompanionPersona.name
                        : getCouncilSpeakerLabel(msg.expert_used || expertSlug);

                    return (
                      <div className="flex items-start gap-2.5 min-w-0">
                        {activePillar === 'companion' && activeCompanionPersona ? (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenCompanionProfile?.(activeCompanionCard || undefined)
                            }
                            aria-label={`View ${activeCompanionPersona.name}'s profile`}
                            className="mt-0.5 shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] cursor-pointer"
                          >
                            <CompanionAvatar
                              name={activeCompanionPersona.name}
                              avatarUrl={
                                activeCompanionCard?.avatar_url ??
                                activeCompanionPersona.avatar_url
                              }
                              palette={
                                activeCompanionCard?.monogram_palette ??
                                activeCompanionPersona.monogram_palette
                              }
                              size="sm"
                              shape="circle"
                            />
                          </button>
                        ) : (
                          <div
                            aria-hidden="true"
                            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#B8965A]/30 bg-[#F1ECE3] text-[#8B7355]"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                          </div>
                        )}
                        <div className="flex flex-col items-start gap-1.5 min-w-0 flex-1">
                          <span className="px-1 text-[11.5px] font-bold text-[#3D3830]">
                            {bubbleSpeakerName}
                          </span>
                          {msgTarotSpread && (
                            <div className="w-full max-w-xl">
                              <TarotCardSpread
                                spread={msgTarotSpread}
                                initialRevealed={tarotStartRevealed}
                                compact
                              />
                            </div>
                          )}
                          {bubbleList.map((bubbleText, bIdx) => (
                            <div
                              key={`${msg.id}-b-${bIdx}`}
                              dir={msgTypography.dir}
                              lang={msgTypography.lang}
                              style={msgProseStyle}
                              className={`w-fit max-w-[90%] sm:max-w-[80%] rounded-2xl rounded-tl-sm border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-2.5 shadow-[0_1px_2px_rgba(61,56,48,0.03)] min-w-0 ${msgDirClass}`}
                            >
                              {renderMarkdownWithWidgets(
                                stripInlineTechBreakdown(bubbleText),
                                cardMarkdownComponents,
                                bubbleWidgetMap,
                                true,
                                `space-y-1.5 min-w-0 ${sizeTokens.body} text-[#3D3830]`
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  const spreadBanner = msgTarotSpread ? (
                    <TarotCardSpread
                      spread={msgTarotSpread}
                      initialRevealed={tarotStartRevealed}
                    />
                  ) : null;

                  if (msgRenderStyle === 'dialogue') {
                    return (
                      <div className="space-y-3 min-w-0">
                        {spreadBanner}
                        <div
                          dir={msgTypography.dir}
                          lang={msgTypography.lang}
                          style={msgProseStyle}
                          className={`rounded-3xl border border-[#B8965A]/25 border-l-[3px] border-l-[#B8965A] bg-[#FDFBF7] px-5 sm:px-6 py-4 sm:py-5 shadow-[0_1px_2px_rgba(61,56,48,0.03)] min-w-0 ${msgDirClass}`}
                        >
                          {renderEditorialContent(
                            cleanText,
                            false,
                            msg.suggestions_json?.timing_widgets
                          )}
                        </div>
                      </div>
                    );
                  }

                  if (msgRenderStyle === 'concise_brief') {
                    return (
                      <div className="space-y-3 min-w-0">
                        {spreadBanner}
                        <div
                          dir={msgTypography.dir}
                          lang={msgTypography.lang}
                          style={msgProseStyle}
                          className={`rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] px-4 py-3.5 shadow-[0_1px_2px_rgba(61,56,48,0.03)] min-w-0 ${msgDirClass}`}
                        >
                          <p className="text-[10px] font-semibold uppercase tracking-[0.11em] text-[#8B8275] mb-1.5">
                            Quick Brief
                          </p>
                          {renderEditorialContent(
                            cleanText,
                            false,
                            msg.suggestions_json?.timing_widgets
                          )}
                        </div>
                      </div>
                    );
                  }

                  if (msgRenderStyle === 'editorial') {
                    return (
                      <div
                        dir={msgTypography.dir}
                        lang={msgTypography.lang}
                        style={msgProseStyle}
                        className={`space-y-3 min-w-0 ${msgDirClass}`}
                      >
                        {spreadBanner}
                        {renderEditorialContent(
                          cleanText,
                          false,
                          msg.suggestions_json?.timing_widgets
                        )}
                      </div>
                    );
                  }

                  const useDetailedCards =
                    !hasTechBreakdown &&
                    (msgRenderStyle === 'structured' ||
                      (msg.output_format_used !== 'short' &&
                        msg.output_format_used !== 'concise' &&
                        msg.output_format_used !== 'conversational' &&
                        (msg.output_format_used === 'detailed' ||
                          msg.output_format_used === 'bullets' ||
                          msg.output_format_used === 'marriage_master' ||
                          msg.output_format_used === 'dual_view' ||
                          responseMode === 'detailed')));
                  return (
                    <div
                      dir={msgTypography.dir}
                      lang={msgTypography.lang}
                      style={msgProseStyle}
                      className={`space-y-3 min-w-0 ${msgDirClass}`}
                    >
                      {spreadBanner}
                      {renderEditorialContent(
                        cleanText,
                        useDetailedCards,
                        msg.suggestions_json?.timing_widgets
                      )}
                    </div>
                  );
                })()}

                {/* Soft Specialist Companion Referral Handoff Card */}
                {referralPayload?.slug && (() => {
                  const targetName =
                    referralPayload.name ||
                    referredCard?.name ||
                    referralPayload.slug;
                  const handoffContext =
                    referralPayload.handoff_note || referralPayload.reason;
                  return (
                    <div className="mt-2 rounded-2xl border border-[#B8965A]/30 bg-[#F1ECE3]/65 px-4 py-3.5 space-y-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <CompanionAvatar
                          name={targetName}
                          avatarUrl={referredCard?.avatar_url}
                          palette={referredCard?.monogram_palette}
                          size="sm"
                          shape="circle"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#3D3830] truncate">
                            {targetName}
                            {referredCard?.primary_expertise
                              ? ` · ${referredCard.primary_expertise}`
                              : ''}
                          </p>
                          <p className="text-[11px] text-[#5C5449] leading-snug line-clamp-2">
                            {referralPayload.reason ||
                              referredCard?.tagline ||
                              'Can help with a specialist look at this.'}
                          </p>
                        </div>
                      </div>
                      {onSwitchToReferredCompanion && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onSwitchToReferredCompanion(referralPayload.slug, {
                                mode: 'handoff',
                                handoffNote: handoffContext,
                                fromName: activeCompanionPersona?.name,
                              })
                            }
                            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                          >
                            <span>Let {targetName} know what we talked about</span>
                            <ArrowRight className="h-3 w-3 shrink-0" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onSwitchToReferredCompanion(referralPayload.slug, {
                                mode: 'fresh',
                              })
                            }
                            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
                          >
                            <span>Start fresh</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {Array.isArray(msg.suggestions_json?.entity_citations) &&
                  msg.suggestions_json!.entity_citations!.length > 0 &&
                  onInspectEntityCitation && (
                    <div className="pt-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10.5px] font-medium text-[#8B8275] mr-1">
                          Chart References ·
                        </span>
                        {msg.suggestions_json!.entity_citations!.slice(0, 8).map((cit) => (
                          <button
                            key={`${msg.id}-${cit.uri}`}
                            type="button"
                            onClick={() => onInspectEntityCitation(cit, msg)}
                            title={`Inspect ${cit.displayLabel} in Chart Explorer`}
                            className="min-h-[30px] inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#3D3830] hover:border-[#B8965A] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                          >
                            <Compass className="h-3 w-3 text-[#B8965A] shrink-0" />
                            <span className="truncate max-w-[180px]">{cit.displayLabel}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Phase 09: Expandable Detailed grounding disclosure when viewing Simple mode */}
                {activePillar === 'council' &&
                  readingView.effectiveMode === 'simple' &&
                  readingView.hasSimpleReading && (
                    <div className="pt-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDetailedIds((prev) => ({
                            ...prev,
                            [msg.id]: !prev[msg.id],
                          }))
                        }
                        aria-expanded={isDetailedPeekOpen}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                      >
                        {isDetailedPeekOpen ? (
                          <ChevronUp className="h-3.5 w-3.5 text-[#8B7355]" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-[#8B7355]" />
                        )}
                        <span>
                          {isDetailedPeekOpen
                            ? 'Hide technical analysis & grounding'
                            : 'View technical analysis & grounding'}
                        </span>
                      </button>

                      {isDetailedPeekOpen && (() => {
                        const detailedTransKey = activeOverrideMeta
                          ? makeChatTranslationKey(msg.id, 'detailed', activeOverrideMeta.code)
                          : null;
                        const detailedTrans =
                          detailedTransKey && translationsByKey
                            ? translationsByKey[detailedTransKey] || null
                            : null;
                        const isDetailedTranslating = Boolean(
                          detailedTransKey && translatingMsgKeys?.has(detailedTransKey)
                        );
                        const peekText = detailedTrans
                          ? detailedTrans.translatedContent
                          : msg.content;
                        const peekLang = detailedTrans
                          ? detailedTrans.languageSlug
                          : originalLangSlug;
                        const peekTypo = getContentTypographyProps(peekLang);
                        const peekFontFamily = resolveProseReadingFontFamily(
                          readingFont,
                          peekTypo.fontFamily
                        );

                        return (
                          <div className="mt-2.5 rounded-2xl border border-[#3D3830]/12 bg-[#FFFFFF] px-4 py-3.5 space-y-2 shadow-[0_1px_4px_rgba(61,56,48,0.05)]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#6E665B]">
                                Full Analysis &amp; Grounding
                              </p>
                              {activeLangOverride &&
                                !detailedTrans &&
                                onTranslateMessage && (
                                  <button
                                    type="button"
                                    disabled={isDetailedTranslating}
                                    onClick={() =>
                                      onTranslateMessage(msg, 'detailed', activeLangOverride)
                                    }
                                    className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/14 bg-[#FAF7F2] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer disabled:opacity-60"
                                  >
                                    {isDetailedTranslating ? (
                                      <Loader2 className="h-3 w-3 animate-spin text-[#B8965A]" />
                                    ) : (
                                      <Languages className="h-3 w-3 text-[#B8965A]" />
                                    )}
                                    <span>
                                      {isDetailedTranslating
                                        ? 'Translating…'
                                        : `Translate to ${activeOverrideMeta?.nativeName || activeLangOverride}`}
                                    </span>
                                  </button>
                                )}
                            </div>
                            <div
                              dir={peekTypo.dir}
                              lang={peekTypo.lang}
                              style={peekFontFamily ? { fontFamily: peekFontFamily } : undefined}
                              className={`space-y-2.5 ${sizeTokens.body} text-[#3D3830] ${
                                peekTypo.dir === 'rtl' ? 'text-right' : ''
                              }`}
                            >
                              <ReactMarkdown
                                remarkPlugins={[remarkGfm]}
                                components={markdownComponents}
                              >
                                {cleanCompanionMarkupText(peekText)}
                              </ReactMarkdown>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                {activePillar === 'council' && msg.suggestions_json?.tech_breakdown && (
                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedBreakdownIds((prev) => ({
                          ...prev,
                          [msg.id]: !prev[msg.id],
                        }))
                      }
                      aria-expanded={Boolean(expandedBreakdownIds[msg.id])}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/14 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                    >
                      {expandedBreakdownIds[msg.id] ? (
                        <ChevronUp className="h-3.5 w-3.5 text-[#8B7355]" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-[#8B7355]" />
                      )}
                      <span>
                        {expandedBreakdownIds[msg.id]
                          ? 'Hide technical breakdown'
                          : 'View technical breakdown'}
                      </span>
                    </button>

                    {expandedBreakdownIds[msg.id] && (
                      <div className="mt-2.5 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-3.5 space-y-2">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                          Astrological Evidence &amp; Verification
                        </p>
                        <div className={`space-y-2.5 ${sizeTokens.body} text-[#3D3830]`}>
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={markdownComponents}
                          >
                            {msg.suggestions_json.tech_breakdown}
                          </ReactMarkdown>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Phase 3: One-Tap Birth Details Confirmation Card */}
                {showConfirmCard && pendingProfileConfirm && (
                  <div className="mt-4 rounded-2xl border border-[#B8965A]/35 bg-[#FDFBF7] p-4 sm:p-5 space-y-4 shadow-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#8B7355]">
                        Confirm Birth Details
                      </span>
                      <span className="text-[11px] text-[#8B8275]">
                        Saved once permanently
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Name
                        </span>
                        <span className="font-medium text-[#3D3830] mt-0.5 block">
                          {pendingProfileConfirm.draft.name}
                        </span>
                      </div>
                      <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Date of Birth
                        </span>
                        <span className="font-medium text-[#3D3830] mt-0.5 block">
                          {formatReadableDate(pendingProfileConfirm.draft.birth_date)}
                        </span>
                      </div>
                      <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Time of Birth
                        </span>
                        <span className="font-medium text-[#3D3830] mt-0.5 block">
                          {pendingProfileConfirm.draft.birth_time_display ||
                            format12HourTime(pendingProfileConfirm.draft.birth_time)}
                        </span>
                      </div>
                      <div className="rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3 py-2">
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Place of Birth
                        </span>
                        <span className="font-medium text-[#3D3830] mt-0.5 block">
                          {pendingProfileConfirm.draft.place_query}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onConfirmPendingProfile(pendingProfileConfirm.draft)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A453D] px-5 py-2 text-xs sm:text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] active:scale-[0.98] transition-all cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                        <span>Yes, Create Chart</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditPendingProfile(pendingProfileConfirm.draft)}
                        className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-5 py-2 text-xs sm:text-sm font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                      >
                        <span>Edit Details</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Vedic Astrologer Stage 1 Interactive Clarification Chips */}
                {clarificationData && clarificationData.chips?.length > 0 && (
                  <div
                    className={`mt-3 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3.5 sm:p-4 space-y-2.5 transition-opacity ${
                      isActiveClarificationCard ? 'opacity-100' : 'opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                        {clarificationData.kind === 'partner_required'
                          ? 'Partner Chart Needed'
                          : 'Quick Context Check'}
                      </span>
                      {!isActiveClarificationCard && (
                        <span className="text-[11px] text-[#8B8275]">Answered</span>
                      )}
                    </div>

                    {isActiveClarificationCard && availablePartnerProfiles.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {availablePartnerProfiles.map((partner) => (
                          <button
                            key={partner.id}
                            type="button"
                            onClick={() =>
                              onSelectPartnerProfileForClarification?.(
                                partner.id,
                                clarificationData.chips[0]?.clarifiedQuestion || ''
                              )
                            }
                            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-[#B8965A]/45 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                          >
                            <UserCheck className="h-3.5 w-3.5 text-[#8B7355]" />
                            <span>Compare with {partner.short_name || partner.name}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      {clarificationData.chips.map((chip) => {
                        const isPrimaryAction = chip.action === 'open_partner_picker';
                        return (
                          <button
                            key={chip.id}
                            type="button"
                            disabled={!isActiveClarificationCard || !onSelectClarificationChip}
                            onClick={() => onSelectClarificationChip?.(chip, msg.id)}
                            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                              isPrimaryAction
                                ? 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
                                : 'border border-[#3D3830]/18 bg-[#FAF7F2] text-[#3D3830] hover:bg-[#F1ECE3]'
                            } disabled:opacity-60 disabled:cursor-default cursor-pointer`}
                          >
                            <span>{chip.label}</span>
                            {isActiveClarificationCard && (
                              <ArrowRight className="h-3 w-3 opacity-70" />
                            )}
                          </button>
                        );
                      })}

                      {isActiveClarificationCard && onContinueWithoutDetails && (
                        <button
                          type="button"
                          onClick={() =>
                            onContinueWithoutDetails(
                              clarificationData.originalQuestion || '',
                              msg.id
                            )
                          }
                          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#3D3830]/20 bg-transparent px-3.5 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3]/65 transition-colors cursor-pointer"
                        >
                          <span>Continue without details</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Unified Option-A Message Footer (Suggestions Left + Utility Icons Right) */}
                {showSuggestionsFooter ? (
                  <SuggestionsPanel
                    messageId={msg.id}
                    suggestions={msg.suggestions_json}
                    legacyFollowups={msg.followups_json}
                    askLaterItems={askLaterItems}
                    defaultExpanded={suggestionsDefaultExpanded}
                    onToggleExpanded={onToggleSuggestionsExpanded}
                    disabled={isStreaming}
                    utilityBar={utilityFooterContent}
                    triggerLabel={activePillar === 'companion' ? 'Continue' : 'Suggestions'}
                    followupHeading={
                      activePillar === 'companion' ? 'Suggested replies' : 'Followup'
                    }
                    actionVerb={activePillar === 'companion' ? 'Send' : 'Ask'}
                    onSubmitSuggestion={(item) => {
                      if (onSubmitSuggestion) {
                        onSubmitSuggestion(item);
                      } else {
                        onSelectFollowUp(item.text);
                      }
                    }}
                    onInsertSuggestion={(item) => {
                      onInsertSuggestion?.(item);
                    }}
                    onInsertSuggestions={onInsertSuggestions}
                    onToggleAskLater={(item, tier, sourceMsgId) => {
                      onToggleAskLater?.(item, tier, sourceMsgId);
                    }}
                    onBookmarkSuggestions={onBookmarkSuggestions}
                    onLoadMoreSuggestions={onLoadMoreSuggestions}
                  />
                ) : (
                  <div
                    className={
                      isBubbleMsg
                        ? 'pl-11 flex flex-wrap items-center justify-center sm:justify-between gap-2 pt-0.5'
                        : 'mt-2 border-t border-[#3D3830]/[0.08] pt-2.5 flex flex-wrap items-center justify-center sm:justify-end gap-2'
                    }
                  >
                    {utilityFooterContent}
                  </div>
                )}
              </article>
            );
          })}

          {/* Companion-specific "Talk about nothing" & ambient starters before Turn 1 */}
          {activePillar === 'companion' &&
            activeCompanionPersona &&
            !isStreaming &&
            messages.length > 0 &&
            messages.every((m) => m.role === 'assistant') && (() => {
              const starters = getAmbientStartersForCompanion(
                activeCompanionPersona,
                activeCompanionCard
              );
              if (!starters.length) return null;
              return (
                <div
                  className={`${
                    isBubbleThread ? 'pl-11' : ''
                  } pt-1 space-y-2 animate-cc-message-in`}
                >
                  <p className="text-[11px] text-[#8B8275]">
                    Start anywhere — even about nothing at all
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {starters.map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        onClick={() => onSelectFollowUp(starter)}
                        className="min-h-[36px] rounded-full border border-[#3D3830]/14 bg-[#FDFBF7] px-3.5 py-1.5 text-xs text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] hover:border-[#3D3830]/25 active:scale-[0.99] transition-all text-left cursor-pointer"
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

          {/* Phase 3: Inline Chart Creation Status & Progress */}
          {activePillar === 'council' && inlineChartCreation && (
            <article className="animate-cc-message-in space-y-3 pb-4">
              {inlineChartCreation.status === 'creating' && (
                <p className={`${sizeTokens.body} text-[#3D3830]`}>
                  Ok, give me a minute...
                </p>
              )}
              <ChartCreationProgress
                compact
                status={inlineChartCreation.status}
                subjectName={inlineChartCreation.name}
                errorMessage={inlineChartCreation.errorMessage}
                onRetryEdit={() => onEditPendingProfile(inlineChartCreation.draft)}
              />
            </article>
          )}

          {/* Calm Inline Failed-Turn Recovery */}
          {failedTurn &&
            !isStreaming &&
            !inlineChartCreation &&
            (!conversation || failedTurn.conversationId === conversation.id) && (
              <article
                role="alert"
                className="animate-cc-message-in rounded-2xl border border-[#7A3E36]/22 bg-[#FDFBF7] px-4 py-3.5 sm:px-5 sm:py-4 shadow-[0_1px_2px_rgba(61,56,48,0.03)] space-y-2.5"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#7A3E36]">
                    Unable to complete this consultation
                  </p>
                  <p className="text-xs sm:text-[13px] leading-relaxed text-[#5C5449]">
                    {failedTurn.errorMessage} Your question has been preserved.
                  </p>
                  <p className="text-[11px] text-[#8B8275]">
                    {failedTurn.billingStatus === 'refunded'
                      ? `${formatBalanceUsd(failedTurn.creditsRefunded ?? 0)} automatically refunded.`
                      : failedTurn.billingStatus === 'charged'
                        ? `${formatBalanceUsd(failedTurn.creditsCharged ?? 0)} charged — automatic refund could not be confirmed.`
                        : 'No balance was charged for this attempt.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {failedTurn.retryable !== false && onRetryFailedTurn && (
                    <button
                      type="button"
                      onClick={onRetryFailedTurn}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                      <span>Retry</span>
                    </button>
                  )}
                  {onEditFailedTurn && (
                    <button
                      type="button"
                      onClick={onEditFailedTurn}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5 shrink-0" />
                      <span>Edit prompt</span>
                    </button>
                  )}
                  {isAdmin && onInspectFailedTurn && (
                    <button
                      type="button"
                      onClick={() => onInspectFailedTurn(failedTurn)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-[#B8965A]/40 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5 shrink-0 text-[#B8965A]" />
                      <span>Inspect</span>
                    </button>
                  )}
                  {onDismissFailedTurn && (
                    <button
                      type="button"
                      onClick={onDismissFailedTurn}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[#8B8275] hover:text-[#7A3E36] hover:bg-[#7A3E36]/8 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </article>
            )}

          {/* Live Streaming Response */}
          {isStreaming && (
            <article className="animate-cc-message-in space-y-3 pb-6">
              {isBubbleThread ? (() => {
                const liveSpeakerName =
                  activePillar === 'companion' && activeCompanionPersona
                    ? activeCompanionPersona.name
                    : getCouncilSpeakerLabel(expertSlug);
                const liveBubbles = splitCompanionBubbles(streamingText);
                const visibleBubbles = liveBubbles.slice(0, revealedBubbleCount);
                const liveTimingMap = new Map<string, TimingProgressWidget>();
                if (Array.isArray(streamingTimingWidgets)) {
                  for (const w of streamingTimingWidgets) {
                    if (w && w.id) liveTimingMap.set(w.id.toLowerCase(), w);
                  }
                }
                const showTrailingTyping =
                  !streamingText ||
                  liveBubbles.length > revealedBubbleCount ||
                  /\[\[BUBBLE\]\]\s*$/i.test(streamingText);

                return (
                  <div className="flex items-start gap-2.5 min-w-0">
                    {activePillar === 'companion' && activeCompanionPersona ? (
                      <CompanionAvatar
                        name={activeCompanionPersona.name}
                        avatarUrl={
                          activeCompanionCard?.avatar_url ??
                          activeCompanionPersona.avatar_url
                        }
                        palette={
                          activeCompanionCard?.monogram_palette ??
                          activeCompanionPersona.monogram_palette
                        }
                        size="sm"
                        shape="circle"
                        className="mt-0.5"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#B8965A]/30 bg-[#F1ECE3] text-[#8B7355]"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                      </div>
                    )}
                    <div className="flex flex-col items-start gap-1.5 min-w-0 flex-1">
                      <span className="px-1 text-[11px] font-medium text-[#8B8275]">
                        {liveSpeakerName}
                      </span>
                      {streamingTarotSpread && streamingTarotSpread.cards?.length > 0 && (
                        <div className="w-full max-w-xl">
                          <TarotCardSpread
                            spread={streamingTarotSpread}
                            initialRevealed={false}
                            compact
                          />
                        </div>
                      )}
                      {visibleBubbles.map((bubbleText, bIdx) => (
                        <div
                          key={`live-b-${bIdx}`}
                          className="animate-cc-message-in w-fit max-w-[90%] sm:max-w-[80%] rounded-2xl rounded-tl-sm border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-2.5 shadow-[0_1px_2px_rgba(61,56,48,0.03)] min-w-0"
                        >
                          {renderMarkdownWithWidgets(
                            stripInlineTechBreakdown(bubbleText),
                            cardMarkdownComponents,
                            liveTimingMap,
                            true,
                            `space-y-1.5 min-w-0 ${sizeTokens.body} text-[#3D3830]`
                          )}
                        </div>
                      ))}
                      {showTrailingTyping && (
                        <div
                          className="inline-flex items-center gap-2.5 rounded-2xl rounded-tl-sm border border-[#3D3830]/12 bg-[#FDFBF7] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(61,56,48,0.03)]"
                          aria-label={`${liveSpeakerName} is typing`}
                        >
                          <span className="inline-flex items-center gap-1" aria-hidden="true">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#8B8275] animate-bounce [animation-delay:-0.25s]" />
                            <span className="h-1.5 w-1.5 rounded-full bg-[#8B8275] animate-bounce [animation-delay:-0.12s]" />
                            <span className="h-1.5 w-1.5 rounded-full bg-[#8B8275] animate-bounce" />
                          </span>
                          <span className="text-[11px] text-[#8B8275]">
                            {liveSpeakerName} is typing…
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })() : (
                <>
                  {activePillar === 'companion' && activeCompanionPersona && (
                    <div className="flex items-center gap-2">
                      <CompanionAvatar
                        name={activeCompanionPersona.name}
                        avatarUrl={
                          activeCompanionCard?.avatar_url ??
                          activeCompanionPersona.avatar_url
                        }
                        palette={
                          activeCompanionCard?.monogram_palette ??
                          activeCompanionPersona.monogram_palette
                        }
                        size="xs"
                        shape="circle"
                      />
                      <span className="text-[11.5px] font-bold text-[#3D3830]">
                        {activeCompanionPersona.name}
                      </span>
                    </div>
                  )}
                  {activePillar === 'clarity' && (
                    <p className="text-[11px] font-medium text-[#8B8275]">Clarity</p>
                  )}
                  {streamingTarotSpread && streamingTarotSpread.cards?.length > 0 && (
                    <TarotCardSpread
                      spread={streamingTarotSpread}
                      initialRevealed={false}
                    />
                  )}
                  {streamingText ? (() => {
                    const streamTypo = getContentTypographyProps(languageSlug);
                    const effectiveStreamFontFamily = resolveProseReadingFontFamily(
                      readingFont,
                      streamTypo.fontFamily
                    );
                    const streamStyle = effectiveStreamFontFamily
                      ? { fontFamily: effectiveStreamFontFamily }
                      : undefined;
                    const streamDirClass = streamTypo.dir === 'rtl' ? 'text-right' : '';
                    return activeThreadChatStyle === 'dialogue' ? (
                      <div
                        dir={streamTypo.dir}
                        lang={streamTypo.lang}
                        style={streamStyle}
                        className={`rounded-3xl border border-[#B8965A]/25 border-l-[3px] border-l-[#B8965A] bg-[#FDFBF7] px-5 sm:px-6 py-4 sm:py-5 shadow-[0_1px_2px_rgba(61,56,48,0.03)] min-w-0 ${streamDirClass}`}
                      >
                        {renderEditorialContent(
                          cleanCompanionMarkupText(streamingText),
                          false,
                          streamingTimingWidgets
                        )}
                      </div>
                    ) : activeThreadChatStyle === 'concise_brief' ? (
                      <div
                        dir={streamTypo.dir}
                        lang={streamTypo.lang}
                        style={streamStyle}
                        className={`rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] px-4 py-3.5 shadow-[0_1px_2px_rgba(61,56,48,0.03)] min-w-0 ${streamDirClass}`}
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-[0.11em] text-[#8B8275] mb-1.5">
                          Quick Brief
                        </p>
                        {renderEditorialContent(
                          cleanCompanionMarkupText(streamingText),
                          false,
                          streamingTimingWidgets
                        )}
                      </div>
                    ) : (
                      <div
                        dir={streamTypo.dir}
                        lang={streamTypo.lang}
                        style={streamStyle}
                        className={`min-w-0 ${streamDirClass}`}
                      >
                        {renderEditorialContent(
                          cleanCompanionMarkupText(streamingText),
                          activeThreadChatStyle === 'structured',
                          streamingTimingWidgets
                        )}
                      </div>
                    );
                  })() : (
                    <div className="flex items-center gap-2 text-xs text-[#6E665B]">
                      {streamingStatus &&
                      !/^(consulting|analysing|analyzing)\s+your\s+chart/i.test(streamingStatus.trim()) ? (
                        <>
                          <WaitingDots size="sm" label={streamingStatus} />
                          <span>{streamingStatus}</span>
                        </>
                      ) : (
                        <WaitingDots
                          label={
                            activePillar === 'companion'
                              ? `${activeCompanionPersona?.name || COMPANION_LABEL_SINGULAR} is preparing a reply`
                              : activePillar === 'clarity'
                                ? 'Thinking through your question'
                                : 'Preparing your reading'
                          }
                        />
                      )}
                    </div>
                  )}
                </>
              )}
            </article>
          )}
        </div>
      </div>

      {/* Floating Right Reading Rail: Birth Chart + Question Index (always visible) above Scroll Arrows (fade-on-idle, fixed anchor so icons above never jump) */}
      {(onOpenBirthChart ||
        (onToggleQuestionIndex && questionCount >= 1) ||
        (isScrollable && messages.length > 0 && (canScrollUp || canScrollDown))) && (
        <div
          className={`absolute right-2 sm:right-3.5 ${floatingRailBottomClass} z-20 flex flex-col items-center gap-2 pointer-events-none transition-[bottom] duration-200 motion-reduce:transition-none`}
        >
          {onOpenBirthChart && (
            <Tooltip content="Open main birth chart (no charge)" placement="left">
              <button
                type="button"
                onClick={onOpenBirthChart}
                aria-label="Open main birth chart"
                className={`pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-2xl border backdrop-blur-md shadow-md transition-all active:scale-[0.95] cursor-pointer ${
                  birthChartOpen
                    ? 'border-[#B8965A] bg-[#F1ECE3] text-[#3D3830]'
                    : 'border-[#3D3830]/15 bg-[#EAE3D7]/90 text-[#5C5449] hover:text-[#3D3830] hover:bg-[#FAF7F2]'
                }`}
              >
                <Compass className="h-4 w-4 text-[#B8965A]" />
              </button>
            </Tooltip>
          )}

          {onToggleQuestionIndex && questionCount >= 1 && (
            <Tooltip content="Jump to any question" placement="left">
              <button
                type="button"
                data-question-index-trigger="true"
                onClick={onToggleQuestionIndex}
                aria-expanded={questionIndexOpen}
                aria-label={`Question index (${questionCount} ${questionCount === 1 ? 'question' : 'questions'})`}
                className={`pointer-events-auto relative inline-flex h-9 w-9 items-center justify-center rounded-2xl border backdrop-blur-md shadow-md transition-all active:scale-[0.95] cursor-pointer ${
                  questionIndexOpen
                    ? 'border-[#B8965A] bg-[#F1ECE3] text-[#3D3830]'
                    : 'border-[#3D3830]/15 bg-[#EAE3D7]/90 text-[#5C5449] hover:text-[#3D3830] hover:bg-[#FAF7F2]'
                }`}
              >
                <ListOrdered className="h-4 w-4 text-[#8B7355]" />
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#3D3830] text-[#FAF7F2] font-mono text-[9.5px] leading-[16px] text-center font-bold tabular-nums">
                  {questionCount > 99 ? '99+' : questionCount}
                </span>
              </button>
            </Tooltip>
          )}

          {/* Fixed-height slot keeps Birth Chart & Question Index stationary while scroll arrows fade in/out */}
          <div className="h-[68px] flex items-end justify-center">
            {isScrollable && messages.length > 0 && (canScrollUp || canScrollDown) && (
              <div
                onMouseEnter={() => {
                  isScrollHoveredRef.current = true;
                  if (scrollIdleTimerRef.current !== null) {
                    window.clearTimeout(scrollIdleTimerRef.current);
                    scrollIdleTimerRef.current = null;
                  }
                }}
                onMouseLeave={() => {
                  isScrollHoveredRef.current = false;
                  scheduleHideScrollControls();
                }}
                className={`transition-all duration-200 ${
                  isScrollingActive
                    ? 'opacity-100 pointer-events-auto translate-y-0'
                    : 'opacity-0 pointer-events-none translate-y-1'
                }`}
              >
                <Tooltip content="Tap to jump top/bottom · Hold to glide smoothly" placement="left">
                  <div className="flex flex-col rounded-2xl bg-[#EAE3D7]/90 backdrop-blur-md border border-[#3D3830]/15 shadow-md overflow-hidden">
                    <button
                      type="button"
                      disabled={!canScrollUp}
                      onPointerDown={() => startHoldScroll('up')}
                      onPointerUp={() => handleScrollTap('up')}
                      onPointerLeave={stopHoldScroll}
                      onPointerCancel={stopHoldScroll}
                      aria-label="Scroll to top or hold to scroll up"
                      className="h-[33px] w-9 flex items-center justify-center text-[#3D3830] hover:bg-[#FAF7F2]/70 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <div className="h-px bg-[#3D3830]/10" />
                    <button
                      type="button"
                      disabled={!canScrollDown}
                      onPointerDown={() => startHoldScroll('down')}
                      onPointerUp={() => handleScrollTap('down')}
                      onPointerLeave={stopHoldScroll}
                      onPointerCancel={stopHoldScroll}
                      aria-label="Scroll to bottom or hold to scroll down"
                      className="h-[33px] w-9 flex items-center justify-center text-[#3D3830] hover:bg-[#FAF7F2]/70 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>
                </Tooltip>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MessageThread;
