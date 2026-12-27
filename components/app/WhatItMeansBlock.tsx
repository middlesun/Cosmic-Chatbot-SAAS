import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import QuickLanguagePopover from './QuickLanguagePopover';
import {
  NATAL_TEMPORAL_INTERVAL_SENTINEL,
  makeSubjectLookupKey,
  resolveInterpretationLanguage,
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
  isPreviewMode?: boolean;
  disabledReason?: string | null;
  initialStatus?: SubjectInterpretationStatusItem | null;
  onStatusChange?: (item: SubjectInterpretationStatusItem) => void;
  /** Optional sibling actions kept permanently visible on the same bar (e.g. Videos). */
  leadingAction?: React.ReactNode;
  /** Optional sibling actions kept permanently visible on the same bar (e.g. Ask Council). */
  trailingAction?: React.ReactNode;
  /** Compact mode slightly tightens trigger height while maintaining accessible tap targets. */
  compact?: boolean;
  className?: string;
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

const POLL_INTERVAL_MS = 3500;
const MAX_POLL_ATTEMPTS = 60;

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
  isPreviewMode: isPreviewProp,
  disabledReason,
  initialStatus = null,
  onStatusChange,
  leadingAction,
  trailingAction,
  compact = false,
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
      }, POLL_INTERVAL_MS);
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

  const triggerToneClass = isSaved
    ? theme.triggerSaved
    : isBusy || expanded || previewExpanded
    ? theme.triggerActive
    : theme.triggerIdle;

  const minHeightClass = compact ? 'min-h-[40px]' : 'min-h-[44px]';

  const triggerButton = (
    <button
      type="button"
      disabled={triggerDisabled}
      aria-expanded={isPreviewMode ? previewExpanded : expanded}
      title={disabledReason || undefined}
      onClick={handlePrimaryClick}
      className={`${minHeightClass} max-w-full inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap shrink-0 ${triggerToneClass}`}
    >
      {isBusy ? (
        <Loader2 className={`h-3.5 w-3.5 animate-spin shrink-0 ${theme.iconColor}`} aria-hidden="true" />
      ) : (
        <BookOpen
          className={`h-3.5 w-3.5 shrink-0 ${
            isSaved
              ? themeVariant === 'violet'
                ? 'text-[#7EE0B0]'
                : 'text-[#35674C]'
              : theme.iconColor
          }`}
          aria-hidden="true"
        />
      )}
      <span>What it means</span>
      {!isSaved && !isBusy && creditCostLabel && (
        <span className={`font-medium ${theme.metaText}`}>· {creditCostLabel}</span>
      )}
      {isBusy && (
        <span className={`font-medium ${theme.metaText}`}>· Preparing</span>
      )}
      {isSaved &&
        (expanded ? (
          <ChevronUp className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
        ))}
    </button>
  );

  const hasSiblingBar = Boolean(leadingAction || trailingAction);

  return (
    <div className={`min-w-0 max-w-full ${className}`}>
      {hasSiblingBar ? (
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {leadingAction}
          {triggerButton}
          {trailingAction}
        </div>
      ) : (
        triggerButton
      )}

      {/* Preview Mode inline notice — ZERO live API calls or debits */}
      {isPreviewMode && previewExpanded && (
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

      {/* Inline Generating / Saved Reading Panel (NO modal, NO popup, NO nested heavy white box) */}
      {!isPreviewMode && expanded && (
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

          {activeContent && (
            <div
              dir={activeDir}
              className={`text-[15px] leading-[1.68] break-words space-y-2.5 ${theme.bodyText} [&_h2]:text-base [&_h2]:font-semibold [&_h2]:mt-3 [&_h2]:mb-1 [&_h3]:text-[15px] [&_h3]:font-semibold [&_h3]:mt-2.5 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_strong]:font-semibold`}
            >
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{activeContent}</ReactMarkdown>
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
    </div>
  );
};

export default WhatItMeansBlock;
