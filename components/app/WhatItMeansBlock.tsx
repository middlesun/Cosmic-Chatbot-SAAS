import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  Loader2,
  MessageSquare,
  RotateCcw,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import QuickLanguagePopover from './QuickLanguagePopover';
import {
  NATAL_TEMPORAL_INTERVAL_SENTINEL,
  makeSubjectLookupKey,
  resolveInterpretationLanguage,
  stripLeadingDuplicateSubjectHeading,
  type SubjectInterpretationPolicyClient,
  type SubjectInterpretationScope,
  type SubjectInterpretationStatusItem,
  type SubjectLookupKeyInput,
} from '../../lib/subjectInterpretationKey';
import { resolveLanguageMeta } from '../../lib/languageCatalog';

export type WhatItMeansThemeVariant = 'ivory' | 'learning' | 'violet';

export interface WhatItMeansRowConfig {
  canonicalSubjectKey: string;
  scope?: SubjectInterpretationScope;
  temporalIntervalKey?: string | null;
  subjectLabel: string;
  subjectSummary?: string | null;
}

export interface WhatItMeansContextValue {
  profileId?: string;
  chartVersion?: string | null;
  conventionsHash?: string | null;
  policy: SubjectInterpretationPolicyClient | null;
  itemsByKey: Record<string, SubjectInterpretationStatusItem>;
  isPreviewMode: boolean;
  isVisible: boolean;
  onStatusChange: (item: SubjectInterpretationStatusItem) => void;
}

export interface WhatItMeansBlockProps {
  profileId?: string;
  chartVersion?: string | null;
  conventionsHash?: string | null;
  canonicalSubjectKey: string;
  scope?: SubjectInterpretationScope;
  temporalIntervalKey?: string | null;
  temporalStart?: string | null;
  temporalEndExcl?: string | null;
  targetDateIso?: string | null;
  periodRangeLabel?: string | null;
  subjectLabel: string;
  subjectSummary?: string | null;
  themeVariant?: WhatItMeansThemeVariant;
  creditCostLabel?: string | null;
  /** Numeric credit cost used strictly for pre-generation disclosure when > 0 (never rendered on the button). */
  creditCost?: number | null;
  /** Marks admin test runs (0 credits) so pre-paid confirmation is skipped. */
  isAdminTestRun?: boolean;
  isPreviewMode?: boolean;
  disabledReason?: string | null;
  initialStatus?: SubjectInterpretationStatusItem | null;
  onStatusChange?: (item: SubjectInterpretationStatusItem) => void;
  /** Optional header content (title/subtitle) rendered to the left of the action bar on desktop while keeping teasers/notices full width below. */
  headerSlot?: React.ReactNode;
  /** Optional sibling actions kept permanently visible on the same bar (e.g. Videos). */
  leadingAction?: React.ReactNode;
  /** Optional sibling actions kept permanently visible on the same bar (e.g. Ask Council). */
  trailingAction?: React.ReactNode;
  /** Compact mode slightly tightens trigger height while maintaining accessible tap targets. */
  compact?: boolean;
  /** 'inline' expands directly below (default); 'sheet' opens a mobile bottom sheet / desktop right reading drawer. */
  presentation?: 'inline' | 'sheet';
  /** Optional handler to show an "Ask Council" CTA inside the Reading Sheet footer. */
  onAskCouncil?: () => void;
  /** Label for the sheet footer Council CTA. */
  askCouncilLabel?: string;
  /** Optional eyebrow displayed inside the Reading Sheet header. */
  sheetEyebrow?: string;
  /** In sheet mode, render a quiet 2-line clickable teaser strip when a reading is saved. */
  showTeaser?: boolean;
  /** Optional class override for the action row wrapper. */
  actionsClassName?: string;
  /** Allow primary button to flex on narrow screens for balanced two-button bars. */
  stretchActions?: boolean;
  /** Place action button bar at the top (default) or bottom of the block. */
  actionsPlacement?: 'top' | 'bottom';
  /** Render smaller, borderless buttons (ideal for dark glass Dasha period panels). */
  subtleActions?: boolean;
  className?: string;
}

export type ObservatoryActionRole =
  | 'videos'
  | 'interpret'
  | 'interpretActive'
  | 'interpretSaved'
  | 'council';

/**
 * Shared tactile 3D styling across Explore Videos, What it means, and Ask Council.
 * Enforces identical height, padding, radius, typography, elevation bevel, and press response.
 */
export function getObservatoryActionButtonClass(params: {
  role: ObservatoryActionRole;
  theme?: WhatItMeansThemeVariant;
  compact?: boolean;
  subtle?: boolean;
}): string {
  const theme = params.theme || 'ivory';
  const sizeClass = params.subtle
    ? 'min-h-[30px] px-2.5 py-1 text-[11px] gap-1.5'
    : params.compact
    ? 'min-h-[40px] px-3.5 py-2 text-xs gap-2'
    : 'min-h-[44px] px-4 sm:px-5 py-2.5 text-[13px] gap-2';
  const borderBase = params.subtle ? 'border-0' : 'border';
  const baseClass =
    `max-w-full inline-flex items-center justify-center rounded-full ${borderBase} font-semibold tracking-[0.01em] leading-none whitespace-nowrap shrink-0 cursor-pointer select-none transition-all duration-150 ease-out hover:-translate-y-[1px] active:translate-y-[1px] motion-reduce:transform-none disabled:opacity-55 disabled:cursor-not-allowed disabled:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2`;

  if (theme === 'violet') {
    const focusViolet = 'focus-visible:outline-[#E0BF7A]';
    if (params.subtle) {
      switch (params.role) {
        case 'videos':
          return `${baseClass} ${sizeClass} ${focusViolet} bg-[#2F2644]/90 text-[#EAE3D7] hover:bg-[#3B3054] hover:text-[#FAF7F2]`;
        case 'interpretSaved':
          return `${baseClass} ${sizeClass} ${focusViolet} bg-[#1E4036]/95 text-[#D8FCE9] hover:bg-[#255044]`;
        case 'interpretActive':
        case 'interpret':
          return `${baseClass} ${sizeClass} ${focusViolet} bg-[#3B2E54]/95 text-[#FAF7F2] hover:bg-[#493A68]`;
        case 'council':
          return `${baseClass} ${sizeClass} ${focusViolet} bg-gradient-to-b from-[#E6C580] to-[#C29A52] text-[#1E182B] hover:brightness-[1.04]`;
      }
    }
    switch (params.role) {
      case 'videos':
        return `${baseClass} ${sizeClass} ${focusViolet} border-[#E0BF7A]/28 bg-gradient-to-b from-[#3A2F52]/95 to-[#271F3A]/95 text-[#FAF7F2] shadow-[inset_0_1px_0_rgba(255,244,225,0.18),0_2px_0_rgba(14,10,24,0.85),0_7px_16px_-6px_rgba(6,4,14,0.65)] hover:from-[#453861] hover:to-[#2F2546] hover:border-[#E0BF7A]/45 active:shadow-[inset_0_1px_2px_rgba(10,7,18,0.55),0_1px_0_rgba(14,10,24,0.75)]`;
      case 'interpretSaved':
        return `${baseClass} ${sizeClass} ${focusViolet} border-[#7EE0B0]/40 bg-gradient-to-b from-[#254B40] to-[#17322B] text-[#E4FDF0] shadow-[inset_0_1px_0_rgba(210,255,232,0.28),0_2px_0_rgba(11,28,23,0.9),0_7px_16px_-6px_rgba(6,4,14,0.65)] hover:from-[#2C594C] hover:to-[#1C3D34] active:shadow-[inset_0_1px_2px_rgba(8,20,16,0.55),0_1px_0_rgba(11,28,23,0.8)]`;
      case 'interpretActive':
      case 'interpret':
        return `${baseClass} ${sizeClass} ${focusViolet} border-[#E0BF7A]/42 bg-gradient-to-b from-[#43335D] to-[#2B2040] text-[#FAF7F2] shadow-[inset_0_1px_0_rgba(255,244,225,0.22),0_2px_0_rgba(16,11,28,0.9),0_7px_16px_-6px_rgba(6,4,14,0.68)] hover:from-[#4E3C6C] hover:to-[#34274E] hover:border-[#E0BF7A]/60 active:shadow-[inset_0_1px_2px_rgba(10,7,18,0.55),0_1px_0_rgba(16,11,28,0.8)]`;
      case 'council':
        return `${baseClass} ${sizeClass} ${focusViolet} border-[#9E7835]/65 bg-gradient-to-b from-[#ECCB88] to-[#BE964E] text-[#1E182B] shadow-[inset_0_1px_0_rgba(255,250,235,0.72),0_2px_0_rgba(116,85,30,0.65),0_8px_18px_-6px_rgba(6,4,14,0.58)] hover:brightness-[1.04] active:shadow-[inset_0_1px_2px_rgba(116,85,30,0.45),0_1px_0_rgba(116,85,30,0.6)]`;
    }
  }

  const focusWarm = 'focus-visible:outline-[#7A634C]';
  switch (params.role) {
    case 'videos':
      return `${baseClass} ${sizeClass} ${focusWarm} border-[#92775B]/38 bg-gradient-to-b from-[#FFFDF9] to-[#EFE6D8] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_0_rgba(138,113,86,0.28),0_7px_16px_-7px_rgba(61,56,48,0.26)] hover:from-[#FFFFFF] hover:to-[#E8DCC8] hover:border-[#7A634C]/52 active:shadow-[inset_0_1px_2px_rgba(61,56,48,0.16),0_1px_0_rgba(138,113,86,0.26)]`;
    case 'interpretSaved':
      return `${baseClass} ${sizeClass} ${focusWarm} border-[#35674C]/40 bg-gradient-to-b from-[#F5FBF2] to-[#DCEAD4] text-[#224532] shadow-[inset_0_1px_0_rgba(255,255,255,0.88),0_2px_0_rgba(53,103,76,0.32),0_7px_16px_-7px_rgba(34,69,50,0.28)] hover:from-[#F9FDF7] hover:to-[#D2E4C9] hover:border-[#35674C]/55 active:shadow-[inset_0_1px_2px_rgba(34,69,50,0.18),0_1px_0_rgba(53,103,76,0.28)]`;
    case 'interpretActive':
      return `${baseClass} ${sizeClass} ${focusWarm} border-[#7A634C]/52 bg-gradient-to-b from-[#F3E9D8] to-[#E2D2B6] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,252,245,0.85),0_2px_0_rgba(122,99,76,0.32),0_6px_14px_-6px_rgba(61,56,48,0.28)] active:shadow-[inset_0_1px_2px_rgba(61,56,48,0.16),0_1px_0_rgba(122,99,76,0.28)]`;
    case 'interpret':
      return `${baseClass} ${sizeClass} ${focusWarm} border-[#8B704F]/42 bg-gradient-to-b from-[#FCF6EA] to-[#E7D8BE] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,252,245,0.92),0_2px_0_rgba(122,99,76,0.3),0_7px_16px_-7px_rgba(61,56,48,0.28)] hover:from-[#FFFBF2] hover:to-[#E0CFAF] hover:border-[#7A634C]/58 active:shadow-[inset_0_1px_2px_rgba(61,56,48,0.16),0_1px_0_rgba(122,99,76,0.28)]`;
    case 'council':
      return `${baseClass} ${sizeClass} ${focusWarm} border-[#544230]/60 bg-gradient-to-b from-[#8D7257] to-[#65503B] text-[#FAF7F2] shadow-[inset_0_1px_0_rgba(255,244,225,0.36),0_2px_0_rgba(66,50,35,0.52),0_8px_18px_-7px_rgba(61,56,48,0.38)] hover:from-[#967B5F] hover:to-[#6E5842] active:shadow-[inset_0_1px_2px_rgba(38,29,21,0.36),0_1px_0_rgba(66,50,35,0.48)]`;
  }
}

export function getObservatoryActionIconClass(params: {
  role: ObservatoryActionRole;
  theme?: WhatItMeansThemeVariant;
  compact?: boolean;
  subtle?: boolean;
}): string {
  const size = params.subtle
    ? 'h-3 w-3 shrink-0'
    : params.compact
    ? 'h-3.5 w-3.5 shrink-0'
    : 'h-4 w-4 shrink-0';
  if (params.theme === 'violet') {
    if (params.role === 'interpretSaved') return `${size} text-[#7EE0B0]`;
    if (params.role === 'council') return `${size} text-[#1E182B]`;
    return `${size} text-[#E0BF7A]`;
  }
  if (params.role === 'interpretSaved') return `${size} text-[#2D6A4F]`;
  if (params.role === 'council') return `${size} text-[#F5E6C8]`;
  if (params.role === 'videos') return `${size} text-[#8B704F]`;
  return `${size} text-[#7A634C]`;
}

export type EditorialActionRole =
  | 'interpret'
  | 'interpretActive'
  | 'interpretSaved'
  | 'council'
  | 'utility';

/**
 * Calm flat editorial button grammar for Modern Observatory Journal headers (e.g. Discover Videos & Watch Page).
 * Matches height, border weight, radius, and typography across personal actions and web-search utilities.
 */
export function getEditorialActionButtonClass(params: {
  role: EditorialActionRole;
  compact?: boolean;
}): string {
  const sizeClass = params.compact
    ? 'min-h-[32px] px-2.5 py-1 text-[11px] sm:min-h-[34px] sm:px-3 sm:py-1.5 sm:text-xs'
    : 'min-h-[34px] px-2.5 py-1 text-[11.5px] sm:min-h-[36px] sm:px-3.5 sm:py-1.5 sm:text-xs';
  const baseClass =
    'max-w-full inline-flex items-center justify-center gap-1.5 rounded-xl border font-semibold leading-none whitespace-nowrap shrink-0 cursor-pointer select-none transition-colors duration-150 disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7E6549]';

  switch (params.role) {
    case 'interpretSaved':
      return `${baseClass} ${sizeClass} border-[#35674C]/28 bg-[#F2F6EE] text-[#234733] hover:bg-[#E7EFE2] hover:border-[#35674C]/42`;
    case 'interpretActive':
      return `${baseClass} ${sizeClass} border-[#7E6549]/45 bg-[#EFE6D6] text-[#3D3830]`;
    case 'interpret':
      return `${baseClass} ${sizeClass} border-[#8B7355]/32 bg-[#FAF4E8] text-[#3D3830] hover:bg-[#F1E8D7] hover:border-[#7E6549]/48`;
    case 'council':
      return `${baseClass} ${sizeClass} border-[#71593F] bg-[#7E6549] text-[#FAF7F2] hover:bg-[#71593F] shadow-[inset_0_1px_0_rgba(255,250,242,0.18)]`;
    case 'utility':
      return `${baseClass} ${sizeClass} border-[#3D3830]/16 bg-[#FDFBF7] text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830]`;
  }
}

export function getEditorialActionIconClass(params: {
  role: EditorialActionRole;
}): string {
  const size = 'h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0';
  if (params.role === 'interpretSaved') return `${size} text-[#2D6A4F]`;
  if (params.role === 'council') return `${size} text-[#F5E6C8]`;
  if (params.role === 'utility') return `${size} text-[#8B7355]`;
  return `${size} text-[#7A634C]`;
}

function buildReadingExcerpt(markdown: string, maxLen = 165): string {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/^\s*>\s+/gm, '')
    .replace(/(\*\*|__|\*|_)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plain) return '';
  if (plain.length <= maxLen) return plain;
  const clipped = plain.slice(0, maxLen);
  const lastSpace = clipped.lastIndexOf(' ');
  return `${(lastSpace > 80 ? clipped.slice(0, lastSpace) : clipped).trim()}…`;
}

interface ThemeTokens {
  triggerIdle: string;
  triggerActive: string;
  triggerSaved: string;
  iconColor: string;
  panelSurface: string;
  headerBorder: string;
  metaText: string;
  bodyText: string;
  headingText: string;
  noticeSurface: string;
  noticeText: string;
  errorSurface: string;
  errorText: string;
}

const THEME_TOKENS: Record<WhatItMeansThemeVariant, ThemeTokens> = {
  ivory: {
    triggerIdle:
      'border-[#92775B]/38 bg-[#FAF7F2] text-[#3D3830] hover:bg-[#EFE7DA] hover:border-[#7A634C]/55',
    triggerActive:
      'border-[#7A634C]/55 bg-[#EFE7DA] text-[#3D3830]',
    triggerSaved:
      'border-[#35674C]/38 bg-[#EEF4EA] text-[#28513B] hover:bg-[#E4EEE0]',
    iconColor: 'text-[#7A634C]',
    panelSurface: 'bg-[#F5EFE4]/75 border-[#92775B]/28',
    headerBorder: 'border-[#92775B]/18',
    metaText: 'text-[#6E665B]',
    bodyText: 'text-[#3D3830]',
    headingText: 'text-[#3D3830]',
    noticeSurface: 'bg-[#F5EBD6]/80 border-[#C0A36C]/45',
    noticeText: 'text-[#6B501E]',
    errorSurface: 'bg-[#F8EAE6] border-[#A45E50]/35',
    errorText: 'text-[#844539]',
  },
  learning: {
    triggerIdle:
      'border-[#8B7355]/35 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#F3ECE0] hover:border-[#7A634C]/55',
    triggerActive:
      'border-[#7A634C]/55 bg-[#F3ECE0] text-[#3D3830]',
    triggerSaved:
      'border-[#35674C]/35 bg-[#EDF3E9] text-[#28513B] hover:bg-[#E3EDE0]',
    iconColor: 'text-[#8B7355]',
    panelSurface: 'bg-[#F7F1E5]/80 border-[#B8965A]/28',
    headerBorder: 'border-[#B8965A]/22',
    metaText: 'text-[#6E665B]',
    bodyText: 'text-[#3D3830]',
    headingText: 'text-[#3D3830]',
    noticeSurface: 'bg-[#F5EBD6]/80 border-[#C0A36C]/45',
    noticeText: 'text-[#6B501E]',
    errorSurface: 'bg-[#F8EAE6] border-[#A45E50]/35',
    errorText: 'text-[#844539]',
  },
  violet: {
    triggerIdle:
      'border-[#E0BF7A]/30 bg-white/[0.06] text-[#FAF7F2] hover:bg-white/[0.12] hover:border-[#E0BF7A]/52',
    triggerActive:
      'border-[#E0BF7A]/55 bg-[#2A2040] text-[#FAF7F2]',
    triggerSaved:
      'border-[#7EE0B0]/35 bg-[#19332D]/75 text-[#D4F8E6] hover:bg-[#204038]',
    iconColor: 'text-[#E0BF7A]',
    panelSurface: 'bg-[#161124]/92 border-white/[0.10] shadow-[0_18px_42px_-26px_rgba(6,4,14,0.85)]',
    headerBorder: 'border-white/[0.10]',
    metaText: 'text-[#B8AECB]',
    bodyText: 'text-[#ECE6F2]',
    headingText: 'text-[#FAF7F2]',
    noticeSurface: 'bg-[#2B2018]/80 border-[#E0BF7A]/32',
    noticeText: 'text-[#FBE4B4]',
    errorSurface: 'bg-[rgba(90,33,38,0.42)] border-[#FCA5A5]/30',
    errorText: 'text-[#FCA5A5]',
  },
};

const POLL_INTERVAL_MS = 1200;
const MAX_POLL_ATTEMPTS = 75;

function getAdaptivePollDelayMs(attempt: number): number {
  if (attempt < 10) return POLL_INTERVAL_MS;
  if (attempt < 25) return 2000;
  return 3500;
}

interface DetailFetchResponse {
  ok?: boolean;
  interpretation?: SubjectInterpretationStatusItem;
  activeLanguage?: string;
  activeDir?: 'ltr' | 'rtl';
  activeContent?: string | null;
  cachedLanguages?: string[];
  error?: string;
}

interface TranslateResponse {
  ok?: boolean;
  outcome?: 'original' | 'cached' | 'translated' | 'in_progress';
  languageSlug?: string;
  dir?: 'ltr' | 'rtl';
  translatedMarkdown?: string | null;
  error?: string;
}

/**
 * Shared batched status loader for host views (zero N+1 requests, zero `select('*')`).
 * Never calls live endpoints in Preview mode.
 */
export function useSubjectInterpretationsBatch(params: {
  profileId?: string;
  keys: SubjectLookupKeyInput[];
  enabled?: boolean;
}) {
  const { appUser, isPreviewMode, getAccessToken } = useAuth();
  const isAdmin = Boolean(appUser?.is_admin);
  const [policy, setPolicy] = useState<SubjectInterpretationPolicyClient | null>(null);
  const [chartVersion, setChartVersion] = useState<string | null>(null);
  const [conventionsHash, setConventionsHash] = useState<string | null>(null);
  const [itemsByKey, setItemsByKey] = useState<Record<string, SubjectInterpretationStatusItem>>({});
  const [isLoading, setIsLoading] = useState(false);
  const lastProfileIdRef = useRef<string | undefined>(params.profileId);

  const normalizedKeys = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<{ canonicalSubjectKey: string; scope: SubjectInterpretationScope; temporalIntervalKey: string }> = [];
    for (const raw of params.keys) {
      const canonicalSubjectKey = String(raw.canonicalSubjectKey || '').trim().toLowerCase();
      if (!canonicalSubjectKey) continue;
      const scope: SubjectInterpretationScope = raw.scope || 'natal';
      const temporalIntervalKey = (raw.temporalIntervalKey || NATAL_TEMPORAL_INTERVAL_SENTINEL)
        .trim()
        .toLowerCase();
      const mapKey = makeSubjectLookupKey({ canonicalSubjectKey, scope, temporalIntervalKey });
      if (seen.has(mapKey)) continue;
      seen.add(mapKey);
      out.push({ canonicalSubjectKey, scope, temporalIntervalKey });
    }
    return out;
  }, [params.keys]);

  const normalizedKeysRef = useRef(normalizedKeys);
  normalizedKeysRef.current = normalizedKeys;

  const keysSignature = useMemo(
    () =>
      normalizedKeys
        .map((k) => `${k.scope}|${k.canonicalSubjectKey}|${k.temporalIntervalKey}`)
        .sort()
        .join(','),
    [normalizedKeys]
  );

  useEffect(() => {
    if (params.enabled === false) return;
    if (isPreviewMode || !params.profileId) {
      lastProfileIdRef.current = params.profileId;
      setPolicy(null);
      setItemsByKey({});
      setChartVersion(null);
      setConventionsHash(null);
      setIsLoading(false);
      return;
    }

    const profileChanged = lastProfileIdRef.current !== params.profileId;
    if (profileChanged) {
      lastProfileIdRef.current = params.profileId;
      setItemsByKey({});
      setChartVersion(null);
      setConventionsHash(null);
    }

    let active = true;
    (async () => {
      setIsLoading(true);
      try {
        const token = await getAccessToken();
        if (!token || !active) {
          if (active) setIsLoading(false);
          return;
        }

        // Keep GET URLs compact across CDNs/Workers (20 keys per request, parallelized).
        const currentKeys = normalizedKeysRef.current;
        const chunks: Array<typeof currentKeys> = [];
        if (currentKeys.length === 0) {
          chunks.push([]);
        } else {
          for (let i = 0; i < currentKeys.length; i += 20) {
            chunks.push(currentKeys.slice(i, i + 20));
          }
        }

        const mergedItems: Record<string, SubjectInterpretationStatusItem> = {};
        let resolvedPolicy: SubjectInterpretationPolicyClient | null = null;
        let resolvedVersion: string | null = null;
        let resolvedHash: string | null = null;
        let sawSuccess = false;

        await Promise.all(
          chunks.map(async (chunk) => {
            const qs = new URLSearchParams({
              profileId: params.profileId!,
              keys: JSON.stringify(chunk),
            });
            const res = await fetch(`/api/interpretations/status?${qs.toString()}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) {
              if (isAdmin) {
                const errBody = await res.json().catch(() => ({}));
                console.warn('[WhatItMeans] Status lookup failed:', res.status, errBody);
              }
              return;
            }
            const data = (await res.json().catch(() => ({}))) as {
              ok?: boolean;
              policy?: SubjectInterpretationPolicyClient;
              chartVersion?: string;
              conventionsHash?: string;
              items?: Record<string, SubjectInterpretationStatusItem>;
            };
            sawSuccess = true;
            if (data.policy) resolvedPolicy = data.policy;
            if (data.chartVersion) resolvedVersion = data.chartVersion;
            if (data.conventionsHash) resolvedHash = data.conventionsHash;
            if (data.items && typeof data.items === 'object') {
              Object.assign(mergedItems, data.items);
            }
          })
        );

        if (!active) return;
        if (sawSuccess) {
          setPolicy(resolvedPolicy);
          setChartVersion(resolvedVersion);
          setConventionsHash(resolvedHash);
          setItemsByKey((prev) => (profileChanged ? mergedItems : { ...prev, ...mergedItems }));
        }
      } catch (err) {
        if (isAdmin) {
          console.warn('[WhatItMeans] Status lookup error:', err);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [params.enabled, params.profileId, appUser?.id, isAdmin, isPreviewMode, getAccessToken, keysSignature]);

  const onStatusChange = useCallback((item: SubjectInterpretationStatusItem) => {
    const key = makeSubjectLookupKey({
      canonicalSubjectKey: item.canonical_subject_key,
      scope: item.scope,
      temporalIntervalKey: item.temporal_interval_key,
    });
    setItemsByKey((prev) => ({ ...prev, [key]: item }));
  }, []);

  // Hide trigger cleanly for non-admin users when feature flag is OFF or admin_only_testing is ON.
  const isVisible = useMemo(() => {
    if (isPreviewMode) return true;
    if (!policy) return false;
    if (isAdmin || policy.isAdminTestRun) return policy.allowed;
    return Boolean(policy.allowed && policy.enabled && !policy.adminOnlyTesting);
  }, [isPreviewMode, isAdmin, policy]);

  return {
    policy,
    chartVersion,
    conventionsHash,
    itemsByKey,
    isLoading,
    isVisible,
    onStatusChange,
  };
}

export const WhatItMeansBlock: React.FC<WhatItMeansBlockProps> = ({
  profileId,
  chartVersion,
  conventionsHash,
  canonicalSubjectKey,
  scope = 'natal',
  temporalIntervalKey,
  temporalStart,
  temporalEndExcl,
  targetDateIso,
  periodRangeLabel,
  subjectLabel,
  subjectSummary,
  themeVariant = 'ivory',
  creditCostLabel,
  creditCost,
  isAdminTestRun,
  isPreviewMode: isPreviewProp,
  disabledReason,
  initialStatus = null,
  onStatusChange,
  headerSlot,
  leadingAction,
  trailingAction,
  compact = false,
  presentation = 'inline',
  onAskCouncil,
  askCouncilLabel = 'Ask Council',
  sheetEyebrow = 'Your Chart Reading',
  showTeaser = false,
  actionsClassName,
  stretchActions = false,
  actionsPlacement = 'top',
  subtleActions = false,
  className = '',
}) => {
  const { appUser, isPreviewMode: authPreviewMode, getAccessToken } = useAuth();
  const isPreviewMode = isPreviewProp ?? authPreviewMode;
  const resolvedIntervalKey = (temporalIntervalKey || NATAL_TEMPORAL_INTERVAL_SENTINEL)
    .trim()
    .toLowerCase();
  const theme = THEME_TOKENS[themeVariant];

  const defaultLang = useMemo(
    () =>
      resolveInterpretationLanguage({
        userDefaultLanguage: appUser?.default_language,
        fallbackLanguage: 'English',
      }),
    [appUser?.default_language]
  );

  const [record, setRecord] = useState<SubjectInterpretationStatusItem | null>(initialStatus);
  const [expanded, setExpanded] = useState(false);
  const [confirmingPaid, setConfirmingPaid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeLanguage, setActiveLanguage] = useState<string>(defaultLang);
  const [activeContent, setActiveContent] = useState<string | null>(
    initialStatus?.content_markdown || null
  );
  const [activeDir, setActiveDir] = useState<'ltr' | 'rtl'>(
    resolveLanguageMeta(defaultLang)?.dir || 'ltr'
  );
  const [translationNote, setTranslationNote] = useState<string | null>(null);
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [sheetEntered, setSheetEntered] = useState(false);
  const isSheetMode = presentation === 'sheet';
  const isSheetOpen = isSheetMode && (isPreviewMode ? previewExpanded : expanded);

  const pollAttemptsRef = useRef(0);
  const pollTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const translationPollRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (pollTimerRef.current !== null) window.clearTimeout(pollTimerRef.current);
      if (translationPollRef.current !== null) window.clearTimeout(translationPollRef.current);
    };
  }, []);

  // Reading sheet slide-in transition, Escape handling, and body scroll lock
  useEffect(() => {
    if (!isSheetOpen) {
      setSheetEntered(false);
      return;
    }
    const raf = window.requestAnimationFrame(() => setSheetEntered(true));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isPreviewMode) {
          setPreviewExpanded(false);
        } else {
          setExpanded(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isSheetOpen, isPreviewMode]);

  const identityKey = `${profileId || ''}|${scope}|${canonicalSubjectKey}|${resolvedIntervalKey}`;
  const lastIdentityKeyRef = useRef<string>(identityKey);

  // Reset local view state when switching profiles or subject identities to prevent stale readings
  useEffect(() => {
    if (lastIdentityKeyRef.current === identityKey) return;
    lastIdentityKeyRef.current = identityKey;
    pollAttemptsRef.current = 0;
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (translationPollRef.current !== null) {
      window.clearTimeout(translationPollRef.current);
      translationPollRef.current = null;
    }
    setRecord(initialStatus || null);
    setExpanded(false);
    setConfirmingPaid(false);
    setPreviewExpanded(false);
    setSubmitting(false);
    setLoadingDetail(false);
    setTranslating(false);
    setErrorMsg(null);
    setTranslationNote(null);
    setActiveLanguage(defaultLang);
    setActiveDir(resolveLanguageMeta(defaultLang)?.dir || 'ltr');
    setActiveContent(initialStatus?.content_markdown || null);
  }, [identityKey, initialStatus, defaultLang]);

  // Sync parent batched status without clobbering freshly loaded markdown detail
  useEffect(() => {
    if (!initialStatus) return;
    setRecord((prev) => {
      if (!prev) return initialStatus;
      if (prev.id === initialStatus.id) {
        return {
          ...prev,
          ...initialStatus,
          content_markdown: initialStatus.content_markdown || prev.content_markdown || null,
        };
      }
      return initialStatus;
    });
    if (initialStatus.content_markdown) {
      setActiveContent((prev) => prev || initialStatus.content_markdown || null);
    }
  }, [initialStatus]);

  const updateRecord = useCallback(
    (next: SubjectInterpretationStatusItem) => {
      setRecord(next);
      onStatusChange?.(next);
    },
    [onStatusChange]
  );

  const fetchDetailAndDisplay = useCallback(
    async (interpretationId: string, preferredLanguage?: string | null) => {
      if (isPreviewMode) return;
      setLoadingDetail(true);
      setErrorMsg(null);
      try {
        const token = await getAccessToken();
        if (!token || !mountedRef.current) return;
        const langToAsk = preferredLanguage || defaultLang;
        const qs = langToAsk ? `?lang=${encodeURIComponent(langToAsk)}` : '';
        const res = await fetch(
          `/api/interpretations/${encodeURIComponent(interpretationId)}${qs}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const data = (await res.json().catch(() => ({}))) as DetailFetchResponse;
        if (!mountedRef.current) return;
        if (!res.ok || !data.interpretation) {
          setErrorMsg(data.error || 'Unable to load this reading right now.');
          return;
        }
        const interp = data.interpretation;
        const effectiveLang = data.activeLanguage || interp.original_language || defaultLang;
        setActiveLanguage(effectiveLang);
        setActiveDir(data.activeDir || resolveLanguageMeta(effectiveLang)?.dir || 'ltr');
        setActiveContent(data.activeContent || interp.content_markdown || null);
        updateRecord({
          ...interp,
          applicability_mismatch:
            Boolean(
              chartVersion && interp.chart_version && interp.chart_version !== chartVersion
            ) ||
            Boolean(
              conventionsHash &&
                interp.conventions_hash &&
                interp.conventions_hash !== conventionsHash
            ),
        });
      } catch {
        if (mountedRef.current) {
          setErrorMsg('Network issue while loading this reading.');
        }
      } finally {
        if (mountedRef.current) setLoadingDetail(false);
      }
    },
    [isPreviewMode, getAccessToken, defaultLang, chartVersion, conventionsHash, updateRecord]
  );

  // Resume polling automatically whenever an in-flight job is active (survives navigation/reload)
  const isInFlight = record?.status === 'queued' || record?.status === 'generating';

  useEffect(() => {
    if (isPreviewMode || !profileId || !isInFlight) {
      pollAttemptsRef.current = 0;
      if (pollTimerRef.current !== null) {
        window.clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    const schedulePoll = () => {
      if (cancelled || !mountedRef.current) return;
      if (pollAttemptsRef.current >= MAX_POLL_ATTEMPTS) {
        setErrorMsg('This reading is taking longer than expected. Refresh to check status.');
        return;
      }
      pollTimerRef.current = window.setTimeout(async () => {
        if (cancelled || !mountedRef.current) return;
        pollAttemptsRef.current += 1;
        try {
          const token = await getAccessToken();
          if (!token || cancelled || !mountedRef.current) return;
          const keysPayload = JSON.stringify([
            {
              canonicalSubjectKey,
              scope,
              temporalIntervalKey: resolvedIntervalKey,
            },
          ]);
          const qs = new URLSearchParams({
            profileId,
            keys: keysPayload,
          });
          const res = await fetch(`/api/interpretations/status?${qs.toString()}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) {
            schedulePoll();
            return;
          }
          const data = (await res.json().catch(() => ({}))) as {
            items?: Record<string, SubjectInterpretationStatusItem>;
          };
          const lookupKey = makeSubjectLookupKey({
            canonicalSubjectKey,
            scope,
            temporalIntervalKey: resolvedIntervalKey,
          });
          const latest = data.items?.[lookupKey];
          if (!latest || cancelled || !mountedRef.current) {
            schedulePoll();
            return;
          }
          updateRecord(latest);
          if (latest.status === 'ready') {
            pollAttemptsRef.current = 0;
            setExpanded(true);
            void fetchDetailAndDisplay(latest.id, defaultLang);
            return;
          }
          if (latest.status === 'failed' || latest.status === 'refunded') {
            pollAttemptsRef.current = 0;
            setErrorMsg(
              latest.error_message_safe ||
                (latest.status === 'refunded'
                  ? 'Generation did not complete and any credits were refunded.'
                  : 'Generation did not complete. Please try again.')
            );
            return;
          }
          schedulePoll();
        } catch {
          if (!cancelled && mountedRef.current) schedulePoll();
        }
      }, getAdaptivePollDelayMs(pollAttemptsRef.current));
    };

    schedulePoll();
    return () => {
      cancelled = true;
      if (pollTimerRef.current !== null) {
        window.clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [
    isPreviewMode,
    profileId,
    isInFlight,
    canonicalSubjectKey,
    scope,
    resolvedIntervalKey,
    getAccessToken,
    updateRecord,
    fetchDetailAndDisplay,
    defaultLang,
  ]);

  const handleGenerate = useCallback(async () => {
    if (isPreviewMode) {
      setPreviewExpanded((prev) => !prev);
      return;
    }
    if (disabledReason || !profileId || submitting || isInFlight) return;
    setSubmitting(true);
    setErrorMsg(null);
    setTranslationNote(null);

    try {
      const token = await getAccessToken();
      if (!token) {
        setErrorMsg('Please sign in to view personal interpretations.');
        return;
      }
      const res = await fetch('/api/interpretations/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          profileId,
          expectedChartVersion: chartVersion || undefined,
          canonicalSubjectKey,
          scope,
          temporalIntervalKey: resolvedIntervalKey,
          temporalStart: temporalStart || undefined,
          temporalEndExcl: temporalEndExcl || undefined,
          targetDateIso: targetDateIso || undefined,
          subjectLabel,
          subjectSummary: subjectSummary || undefined,
          language: defaultLang,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        id?: string;
        status?: SubjectInterpretationStatusItem['status'];
        error?: string;
        code?: string;
      };
      if (!mountedRef.current) return;
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'Unable to prepare this interpretation right now.');
        return;
      }
      const nextStatus = data.status || 'generating';
      const nextRec: SubjectInterpretationStatusItem = {
        ...(record || {}),
        id: String(data.id || record?.id || ''),
        canonical_subject_key: canonicalSubjectKey,
        scope,
        temporal_interval_key: resolvedIntervalKey,
        subject_label: subjectLabel,
        status: nextStatus,
        original_language: record?.original_language || defaultLang,
      };
      updateRecord(nextRec);
      setExpanded(true);
      if (nextStatus === 'ready' && nextRec.id) {
        await fetchDetailAndDisplay(nextRec.id, defaultLang);
      }
    } catch {
      if (mountedRef.current) {
        setErrorMsg('Network issue while starting this reading.');
      }
    } finally {
      if (mountedRef.current) setSubmitting(false);
    }
  }, [
    isPreviewMode,
    disabledReason,
    profileId,
    submitting,
    isInFlight,
    getAccessToken,
    chartVersion,
    canonicalSubjectKey,
    scope,
    resolvedIntervalKey,
    temporalStart,
    temporalEndExcl,
    targetDateIso,
    subjectLabel,
    subjectSummary,
    defaultLang,
    record,
    updateRecord,
    fetchDetailAndDisplay,
  ]);

  const handleToggleSaved = useCallback(() => {
    if (isPreviewMode) {
      setPreviewExpanded((prev) => !prev);
      return;
    }
    const nextOpen = !expanded;
    setExpanded(nextOpen);
    if (nextOpen && record?.id && record.status === 'ready' && !activeContent && !loadingDetail) {
      void fetchDetailAndDisplay(record.id, activeLanguage || defaultLang);
    }
  }, [
    isPreviewMode,
    expanded,
    record,
    activeContent,
    loadingDetail,
    fetchDetailAndDisplay,
    activeLanguage,
    defaultLang,
  ]);

  const paidDisclosureText = useMemo(() => {
    if (isAdminTestRun || isPreviewMode) return null;
    if (typeof creditCost === 'number' && creditCost > 0) {
      return `${creditCost} ${creditCost === 1 ? 'credit' : 'credits'}`;
    }
    if (
      creditCostLabel &&
      !/preview|test mode|0\s*credits?/i.test(creditCostLabel)
    ) {
      return creditCostLabel.trim();
    }
    return null;
  }, [isAdminTestRun, isPreviewMode, creditCost, creditCostLabel]);

  const handlePrimaryClick = () => {
    if (isPreviewMode) {
      setPreviewExpanded((prev) => !prev);
      return;
    }
    if (record?.status === 'ready') {
      handleToggleSaved();
      return;
    }
    if (isInFlight) {
      setExpanded((prev) => !prev);
      return;
    }
    if (paidDisclosureText && !confirmingPaid) {
      setConfirmingPaid(true);
      setErrorMsg(null);
      return;
    }
    setConfirmingPaid(false);
    void handleGenerate();
  };

  // Zero-credit cached translation — NEVER modifies user's global default_language
  const handleSelectLanguage = useCallback(
    async (nextLanguageSlug: string) => {
      if (isPreviewMode || !record?.id || translating) return;
      if (nextLanguageSlug.toLowerCase() === activeLanguage.toLowerCase()) return;
      setTranslating(true);
      setTranslationNote(null);
      setErrorMsg(null);
      try {
        const token = await getAccessToken();
        if (!token || !mountedRef.current) return;
        const res = await fetch(
          `/api/interpretations/${encodeURIComponent(record.id)}/translate`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ language: nextLanguageSlug }),
          }
        );
        const data = (await res.json().catch(() => ({}))) as TranslateResponse;
        if (!mountedRef.current) return;
        if (!res.ok || !data.ok) {
          setErrorMsg(data.error || 'Could not translate this reading right now.');
          return;
        }
        if (data.outcome === 'in_progress') {
          setTranslationNote('Translation already in progress — checking again shortly.');
          translationPollRef.current = window.setTimeout(() => {
            if (mountedRef.current && record.id) {
              void fetchDetailAndDisplay(record.id, nextLanguageSlug);
            }
          }, 3000);
          return;
        }
        if (data.translatedMarkdown) {
          const langSlug = data.languageSlug || nextLanguageSlug;
          setActiveLanguage(langSlug);
          setActiveDir(data.dir || resolveLanguageMeta(langSlug)?.dir || 'ltr');
          setActiveContent(data.translatedMarkdown);
          if (data.outcome === 'translated') {
            setTranslationNote('Translated and saved (0 credits).');
          }
        }
      } catch {
        if (mountedRef.current) {
          setErrorMsg('Network issue while translating this reading.');
        }
      } finally {
        if (mountedRef.current) setTranslating(false);
      }
    },
    [isPreviewMode, record?.id, translating, activeLanguage, getAccessToken, fetchDetailAndDisplay]
  );

  const isSaved = record?.status === 'ready';
  const isFailedOrRefunded = record?.status === 'failed' || record?.status === 'refunded';
  const isBusy = submitting || isInFlight;
  const triggerDisabled = !isPreviewMode && Boolean(disabledReason) && !isSaved;
  const showMismatchNotice = Boolean(
    isSaved &&
      (record?.applicability_mismatch ||
        (chartVersion && record?.chart_version && record.chart_version !== chartVersion) ||
        (conventionsHash &&
          record?.conventions_hash &&
          record.conventions_hash !== conventionsHash))
  );

  const triggerRole: ObservatoryActionRole = isSaved
    ? 'interpretSaved'
    : isBusy || expanded || previewExpanded || confirmingPaid
    ? 'interpretActive'
    : 'interpret';

  const closeSheet = useCallback(() => {
    if (isPreviewMode) {
      setPreviewExpanded(false);
    } else {
      setExpanded(false);
    }
  }, [isPreviewMode]);

  const openSavedReading = useCallback(() => {
    if (isPreviewMode) {
      setPreviewExpanded(true);
      return;
    }
    setExpanded(true);
    if (record?.id && record.status === 'ready' && !activeContent && !loadingDetail) {
      void fetchDetailAndDisplay(record.id, activeLanguage || defaultLang);
    }
  }, [
    isPreviewMode,
    record,
    activeContent,
    loadingDetail,
    fetchDetailAndDisplay,
    activeLanguage,
    defaultLang,
  ]);

  const triggerButton = isSheetMode ? (
    <button
      type="button"
      disabled={triggerDisabled}
      aria-expanded={isSheetOpen || confirmingPaid}
      aria-haspopup="dialog"
      title={disabledReason || undefined}
      onClick={handlePrimaryClick}
      className={`${getEditorialActionButtonClass({
        role: triggerRole === 'interpretSaved'
          ? 'interpretSaved'
          : triggerRole === 'interpretActive'
          ? 'interpretActive'
          : 'interpret',
        compact,
      })} ${stretchActions ? 'flex-1 sm:flex-none' : ''}`}
    >
      {isBusy ? (
        <Loader2
          className={`animate-spin ${getEditorialActionIconClass({ role: 'interpretActive' })}`}
          aria-hidden="true"
        />
      ) : (
        <BookOpen
          className={getEditorialActionIconClass({
            role: isSaved ? 'interpretSaved' : 'interpret',
          })}
          aria-hidden="true"
        />
      )}
      <span>
        {isBusy ? 'Preparing…' : isSaved ? 'Read analysis' : 'What it means'}
      </span>
      {isSaved && !isBusy && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-[#2D6A4F] shrink-0"
        />
      )}
    </button>
  ) : (
    <button
      type="button"
      disabled={triggerDisabled}
      aria-expanded={isPreviewMode ? previewExpanded : expanded || confirmingPaid}
      title={disabledReason || undefined}
      onClick={handlePrimaryClick}
      className={getObservatoryActionButtonClass({
        role: triggerRole,
        theme: themeVariant,
        compact,
        subtle: subtleActions,
      })}
    >
      {isBusy ? (
        <Loader2
          className={`animate-spin ${getObservatoryActionIconClass({
            role: triggerRole,
            theme: themeVariant,
            compact,
            subtle: subtleActions,
          })}`}
          aria-hidden="true"
        />
      ) : (
        <BookOpen
          className={getObservatoryActionIconClass({
            role: triggerRole,
            theme: themeVariant,
            compact,
            subtle: subtleActions,
          })}
          aria-hidden="true"
        />
      )}
      <span>{isBusy ? 'Preparing…' : 'What it means'}</span>
      {isSaved &&
        (expanded ? (
          <ChevronUp className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
        ))}
    </button>
  );

  const displayContent = useMemo(
    () =>
      activeContent
        ? stripLeadingDuplicateSubjectHeading(activeContent, subjectLabel)
        : null,
    [activeContent, subjectLabel]
  );

  const savedExcerpt = useMemo(
    () => (displayContent ? buildReadingExcerpt(displayContent, 165) : ''),
    [displayContent]
  );

  const hasSiblingBar = Boolean(leadingAction || trailingAction);

  const sheetPortal =
    isSheetOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`What it means: ${subjectLabel}`}
            className="fixed inset-0 z-[260] flex flex-col justify-end md:flex-row md:justify-end"
          >
            {/* Backdrop — lighter on desktop so Watch Page video remains viewable alongside reading */}
            <div
              aria-hidden="true"
              onClick={closeSheet}
              className={`absolute inset-0 bg-[#3D3830]/35 backdrop-blur-[2px] lg:bg-[#3D3830]/14 lg:backdrop-blur-none transition-opacity duration-200 motion-reduce:transition-none ${
                sheetEntered ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Bottom Sheet on Mobile / Right Editorial Drawer on Desktop */}
            <div
              className={`relative flex flex-col w-full max-h-[86dvh] md:max-h-none md:h-dvh md:max-w-[520px] lg:max-w-[560px] rounded-t-3xl md:rounded-none md:rounded-l-2xl border-t md:border-t-0 md:border-l border-[#3D3830]/14 bg-[#FAF7F2] text-[#3D3830] shadow-2xl overflow-hidden transition-transform duration-300 ease-out motion-reduce:transition-none ${
                sheetEntered
                  ? 'translate-y-0 md:translate-x-0'
                  : 'translate-y-full md:translate-y-0 md:translate-x-full'
              }`}
            >
              {/* Mobile drag handle indicator */}
              <div className="flex justify-center pt-2.5 pb-1 md:hidden shrink-0" aria-hidden="true">
                <span className="h-1 w-10 rounded-full bg-[#3D3830]/20" />
              </div>

              {/* Sticky slim header */}
              <header className="flex items-start justify-between gap-3 border-b border-[#3D3830]/10 bg-[#FDFBF7]/95 px-5 py-3.5 md:px-6 md:py-4 shrink-0">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                    {sheetEyebrow}
                  </p>
                  <h2 className="font-cc-display text-lg md:text-xl font-bold leading-snug text-[#3D3830] break-words">
                    {subjectLabel}
                  </h2>
                  {periodRangeLabel && (
                    <p className="font-mono tabular-nums text-[11px] text-[#6E665B]">
                      {periodRangeLabel}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-0.5">
                  {!isPreviewMode && isSaved && (
                    <>
                      {translating && (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin text-[#8B7355]"
                          aria-label="Translating reading"
                        />
                      )}
                      <QuickLanguagePopover
                        value={activeLanguage}
                        onChange={(slug) => void handleSelectLanguage(slug)}
                        variant="pill"
                        portal
                        showAuto={false}
                        disabled={translating || loadingDetail}
                        ariaLabel={`Switch reading language for ${subjectLabel}`}
                      />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={closeSheet}
                    aria-label="Close reading panel"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449] hover:bg-[#EFEAE0] hover:text-[#3D3830] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </header>

              {/* Scrollable editorial reading canvas */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 md:px-7 md:py-6">
                <div className="mx-auto max-w-[62ch] space-y-4">
                  {isPreviewMode ? (
                    <div className="space-y-3">
                      <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
                        Preview mode
                      </span>
                      <p className="text-[15px] leading-[1.72] text-[#3D3830]">
                        In a signed-in chart, this opens a persistent, chart-grounded reading of{' '}
                        <strong className="font-semibold">{subjectLabel}</strong> with cached
                        multilingual switching. Preview mode never runs live AI generation or
                        deducts credits.
                      </p>
                      {subjectSummary && (
                        <p className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-4 py-3 text-xs leading-relaxed text-[#5C5449]">
                          {subjectSummary}
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      {showMismatchNotice && (
                        <div
                          className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed flex items-start gap-2 ${theme.noticeSurface} ${theme.noticeText}`}
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>
                            {record?.applicability_reason ||
                              'Generated for an earlier version of this chart.'}{' '}
                            Your saved reading remains available below.
                          </span>
                        </div>
                      )}

                      {translationNote && (
                        <p className="text-[11px] text-[#6E665B]">{translationNote}</p>
                      )}

                      {isInFlight && (
                        <div className="space-y-4 py-3">
                          <div className="flex items-start gap-3 text-sm text-[#5C5449]">
                            <Loader2
                              className="h-4 w-4 animate-spin shrink-0 mt-0.5 text-[#8B7355]"
                              aria-hidden="true"
                            />
                            <p className="leading-relaxed">
                              Preparing this personal interpretation from your verified chart. Feel
                              free to close this sheet and keep exploring or watching — it will be
                              ready here when you return.
                            </p>
                          </div>
                          <div className="space-y-2.5 animate-pulse pt-2" aria-hidden="true">
                            <div className="h-3.5 w-11/12 rounded bg-[#EFEAE0]" />
                            <div className="h-3.5 w-full rounded bg-[#EFEAE0]" />
                            <div className="h-3.5 w-4/5 rounded bg-[#EFEAE0]" />
                            <div className="h-3.5 w-5/6 rounded bg-[#EFEAE0]/70 pt-2" />
                            <div className="h-3.5 w-2/3 rounded bg-[#EFEAE0]/70" />
                          </div>
                        </div>
                      )}

                      {!isInFlight && loadingDetail && !activeContent && (
                        <div className="space-y-3 py-3">
                          <div className="flex items-center gap-2.5 text-sm text-[#6E665B]">
                            <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                            <span>Loading your saved reading…</span>
                          </div>
                          <div className="space-y-2 animate-pulse pt-1" aria-hidden="true">
                            <div className="h-3.5 w-full rounded bg-[#EFEAE0]" />
                            <div className="h-3.5 w-10/12 rounded bg-[#EFEAE0]" />
                            <div className="h-3.5 w-3/4 rounded bg-[#EFEAE0]/70" />
                          </div>
                        </div>
                      )}

                      {errorMsg && (
                        <div
                          className={`rounded-xl border px-3.5 py-3 text-xs flex flex-wrap items-center justify-between gap-2 ${theme.errorSurface} ${theme.errorText}`}
                        >
                          <span className="break-words">{errorMsg}</span>
                          <div className="flex items-center gap-3 shrink-0">
                            {Boolean(appUser?.is_admin) && record?.id && (
                              <a
                                href={`/app/admin/what-it-means?inspect=${encodeURIComponent(record.id)}`}
                                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 cursor-pointer"
                              >
                                <Eye className="h-3 w-3" aria-hidden="true" />
                                <span>Inspect</span>
                              </a>
                            )}
                            {!isInFlight && (isFailedOrRefunded || !activeContent) && (
                              <button
                                type="button"
                                onClick={() => void handleGenerate()}
                                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 cursor-pointer"
                              >
                                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                                <span>Try again</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {displayContent && (
                        <div
                          dir={activeDir}
                          className="text-[15px] md:text-[15.5px] leading-[1.78] break-words space-y-3 text-[#3D3830] [&_h2]:font-cc-display [&_h2]:text-[17px] [&_h2]:font-bold [&_h2]:text-[#3D3830] [&_h2]:mt-6 [&_h2]:mb-1.5 [&_h3]:text-[15px] [&_h3]:font-semibold [&_h3]:text-[#3D3830] [&_h3]:mt-4 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1.5 [&_strong]:font-semibold [&_blockquote]:border-l-2 [&_blockquote]:border-[#B8965A]/55 [&_blockquote]:pl-4 [&_blockquote]:text-[#5C5449]"
                        >
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {displayContent}
                          </ReactMarkdown>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Sticky footer with saved metadata + Council handoff */}
              <footer className="border-t border-[#3D3830]/10 bg-[#FDFBF7]/95 backdrop-blur-sm px-5 py-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:px-6 shrink-0">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="min-w-0 text-[11px] text-[#6E665B]">
                    {isPreviewMode ? (
                      <span>Preview mode · no live credits used</span>
                    ) : isSaved && record?.original_language ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate">
                          Saved to this chart · {record.original_language}
                          {record.is_admin_test_run ? ' · Admin test run' : ''}
                        </span>
                        {Boolean(appUser?.is_admin) && record?.id && (
                          <a
                            href={`/app/admin/what-it-means?inspect=${encodeURIComponent(record.id)}`}
                            className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 text-[#5C5449] hover:text-[#3D3830]"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            <span>Inspect</span>
                          </a>
                        )}
                      </div>
                    ) : (
                      <span>Grounded in your verified chart</span>
                    )}
                  </div>

                  {onAskCouncil && (
                    <button
                      type="button"
                      onClick={() => {
                        closeSheet();
                        onAskCouncil();
                      }}
                      className={getEditorialActionButtonClass({ role: 'council' })}
                    >
                      <MessageSquare
                        className={getEditorialActionIconClass({ role: 'council' })}
                        aria-hidden="true"
                      />
                      <span>{askCouncilLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </footer>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className={`min-w-0 max-w-full ${className}`}>
      {actionsPlacement !== 'bottom' && (
        headerSlot ? (
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 min-w-0">
            <div className="min-w-0">{headerSlot}</div>
            <div
              className={
                actionsClassName ||
                'flex flex-wrap items-center gap-2 shrink-0 md:justify-end min-w-0'
              }
            >
              {leadingAction}
              {triggerButton}
              {trailingAction}
            </div>
          </div>
        ) : hasSiblingBar ? (
          <div className={actionsClassName || 'flex flex-wrap items-center gap-2 min-w-0'}>
            {leadingAction}
            {triggerButton}
            {trailingAction}
          </div>
        ) : (
          triggerButton
        )
      )}

      {/* Quiet 2-line teaser strip in sheet mode once reading is saved */}
      {isSheetMode && !isPreviewMode && showTeaser && isSaved && !confirmingPaid && (
        <button
          type="button"
          onClick={openSavedReading}
          className="mt-2.5 w-full group flex items-start justify-between gap-3 rounded-xl border border-[#35674C]/22 bg-[#F4F7F1]/85 hover:bg-[#ECF2E8] hover:border-[#35674C]/35 px-3.5 py-2.5 text-left transition-colors cursor-pointer"
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.11em] text-[#2D6A4F]">
              Your reading is ready
            </p>
            <p className="text-xs leading-relaxed text-[#3D3830] line-clamp-2">
              {savedExcerpt ||
                `Saved personal interpretation for ${subjectLabel} on this chart.`}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#234733] whitespace-nowrap shrink-0 self-center">
            <span>Read</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </button>
      )}

      {/* Pre-generation pricing disclosure (only shown for paid generations; button itself stays free of price/test labels) */}
      {!isPreviewMode && confirmingPaid && paidDisclosureText && !isSaved && !isBusy && (
        <div
          className={`mt-2.5 rounded-2xl border px-4 py-3 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 ${theme.panelSurface} ${theme.bodyText}`}
        >
          <p className="min-w-0 leading-relaxed">
            Generating <strong className="font-semibold">{subjectLabel}</strong> uses{' '}
            <strong className="font-semibold">{paidDisclosureText}</strong> and remains saved to
            this chart.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmingPaid(false)}
              className={`min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                themeVariant === 'violet'
                  ? 'border-white/15 bg-white/5 text-[#FAF7F2] hover:bg-white/12'
                  : 'border-[#92775B]/35 bg-[#FAF7F2] text-[#5C5449] hover:bg-[#EFE7DA]'
              }`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmingPaid(false);
                void handleGenerate();
              }}
              className={
                isSheetMode
                  ? getEditorialActionButtonClass({ role: 'council', compact: true })
                  : getObservatoryActionButtonClass({
                      role: 'council',
                      theme: themeVariant,
                      compact: true,
                    })
              }
            >
              <span>Generate · {paidDisclosureText}</span>
            </button>
          </div>
        </div>
      )}

      {/* Preview Mode inline notice — ZERO live API calls or debits (inline mode only) */}
      {!isSheetMode && isPreviewMode && previewExpanded && (
        <div
          className={`mt-2.5 rounded-2xl border px-4 py-3.5 text-sm leading-relaxed space-y-1.5 ${theme.panelSurface} ${theme.bodyText}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <span className={`block text-xs font-semibold uppercase tracking-[0.1em] ${theme.metaText}`}>
                What it means · {subjectLabel}
              </span>
              {periodRangeLabel && (
                <span className={`block font-mono tabular-nums text-[11px] ${theme.metaText}`}>
                  {periodRangeLabel}
                </span>
              )}
            </div>
            <span className={`text-xs font-medium shrink-0 ${theme.metaText}`}>Preview mode</span>
          </div>
          <p className="text-sm leading-relaxed">
            In a signed-in chart, this opens a persistent, chart-grounded interpretation of{' '}
            <strong className="font-semibold">{subjectLabel}</strong> with cached multilingual
            switching. Preview mode never runs live AI generation or deducts credits.
          </p>
        </div>
      )}

      {/* Inline error feedback (non-blocking) */}
      {!isPreviewMode && errorMsg && !expanded && (
        <div
          className={`mt-2 rounded-xl border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${theme.errorSurface} ${theme.errorText}`}
        >
          <span className="inline-flex items-start gap-1.5 min-w-0">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="break-words">{errorMsg}</span>
          </span>
          {!isInFlight && (
            <button
              type="button"
              onClick={() => void handleGenerate()}
              className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Inline Generating / Saved Reading Panel (inline mode only) */}
      {!isSheetMode && !isPreviewMode && expanded && (
        <div
          className={`mt-2.5 rounded-2xl border px-4 py-3.5 sm:px-5 sm:py-4 space-y-3 min-w-0 max-w-full ${theme.panelSurface}`}
        >
          <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 ${theme.headerBorder}`}>
            <div className="min-w-0 space-y-0.5">
              <p className={`text-[11px] font-semibold uppercase tracking-[0.11em] ${theme.metaText}`}>
                What it means
              </p>
              <p className={`text-sm font-semibold truncate ${theme.headingText}`}>
                {subjectLabel}
              </p>
              {periodRangeLabel && (
                <p className={`font-mono tabular-nums text-[11px] ${theme.metaText}`}>
                  {periodRangeLabel}
                </p>
              )}
            </div>

            {isSaved && (
              <div className="flex items-center gap-2 shrink-0">
                {translating && (
                  <span className={`inline-flex items-center gap-1 text-[11px] ${theme.metaText}`}>
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    <span>Translating…</span>
                  </span>
                )}
                <QuickLanguagePopover
                  value={activeLanguage}
                  onChange={(slug) => void handleSelectLanguage(slug)}
                  variant="pill"
                  portal
                  showAuto={false}
                  disabled={translating || loadingDetail}
                  triggerClassName={
                    themeVariant === 'violet'
                      ? '!border-white/[0.14] !bg-white/[0.07] !text-[#FAF7F2] hover:!bg-white/[0.14]'
                      : ''
                  }
                  ariaLabel={`Switch reading language for ${subjectLabel}`}
                />
              </div>
            )}
          </div>

          {/* Honest applicability notice when chart version or conventions changed */}
          {showMismatchNotice && (
            <div
              className={`rounded-xl border px-3 py-2 text-xs leading-relaxed flex items-start gap-2 ${theme.noticeSurface} ${theme.noticeText}`}
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {record?.applicability_reason ||
                  'Generated for an earlier version of this chart.'}{' '}
                Your saved reading remains available below.
              </span>
            </div>
          )}

          {translationNote && (
            <p className={`text-[11px] ${theme.metaText}`}>{translationNote}</p>
          )}

          {isInFlight && (
            <div className={`py-2 flex items-center gap-2.5 text-sm ${theme.metaText}`}>
              <Loader2 className={`h-4 w-4 animate-spin shrink-0 ${theme.iconColor}`} aria-hidden="true" />
              <span>
                Preparing this personal interpretation from your verified chart. You can keep
                exploring — it will be ready here when you return.
              </span>
            </div>
          )}

          {!isInFlight && loadingDetail && !activeContent && (
            <div className={`py-2 flex items-center gap-2 text-sm ${theme.metaText}`}>
              <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
              <span>Loading saved reading…</span>
            </div>
          )}

          {errorMsg && (
            <div
              className={`rounded-xl border px-3 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${theme.errorSurface} ${theme.errorText}`}
            >
              <span className="break-words">{errorMsg}</span>
              <div className="flex items-center gap-3 shrink-0">
                {Boolean(appUser?.is_admin) && record?.id && (
                  <a
                    href={`/app/admin/what-it-means?inspect=${encodeURIComponent(record.id)}`}
                    className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 cursor-pointer"
                  >
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    <span>Inspect</span>
                  </a>
                )}
                {!isInFlight && (isFailedOrRefunded || !activeContent) && (
                  <button
                    type="button"
                    onClick={() => void handleGenerate()}
                    className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Try again</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {displayContent && (
            <div
              dir={activeDir}
              className={`text-[15px] leading-[1.68] break-words space-y-2.5 ${theme.bodyText} [&_h2]:text-base [&_h2]:font-semibold [&_h2]:mt-3 [&_h2]:mb-1 [&_h3]:text-[15px] [&_h3]:font-semibold [&_h3]:mt-2.5 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_strong]:font-semibold`}
            >
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{displayContent}</ReactMarkdown>
            </div>
          )}

          {isSaved && record?.original_language && (
            <div className={`flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 ${theme.metaText}`}>
              <p>
                Saved to this chart · Originally written in {record.original_language}
                {record.is_admin_test_run ? ' · Admin test run (0 credits)' : ''}
              </p>
              {Boolean(appUser?.is_admin) && record?.id && (
                <a
                  href={`/app/admin/what-it-means?inspect=${encodeURIComponent(record.id)}`}
                  className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:opacity-80"
                >
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  <span>Inspect</span>
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {actionsPlacement === 'bottom' && (
        <div className={actionsClassName || 'mt-2.5 flex flex-wrap items-center justify-end gap-1.5 min-w-0'}>
          {leadingAction}
          {triggerButton}
          {trailingAction}
        </div>
      )}

      {sheetPortal}
    </div>
  );
};

export default WhatItMeansBlock;
