import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  Download,
  Languages,
  Loader2,
  MessageSquare,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import CustomSelect from './CustomSelect';
import type { OrderEtaDTO } from '../instantClarity/types';
import { formatFixedUsd } from '../../lib/currency';
import {
  LANGUAGE_CATALOG,
  resolveLanguageMeta,
  sortLanguagesEnglishFirst,
} from '../../lib/languageCatalog';
import {
  ensureScriptFontForLanguage,
  getContentTypographyProps,
} from '../../lib/scriptFonts';

interface StepOutputRecord {
  stepNumber: number;
  title: string;
  content: string;
  completedAt: string;
}

interface ReportOrderFull {
  id: string;
  astrology_mode?: 'vedic' | 'western';
  partner_profile_id?: string | null;
  batch_id?: string | null;
  status: 'queued' | 'processing' | 'generating_pdf' | 'completed' | 'failed';
  pdf_status?: 'pending' | 'generating' | 'ready' | 'failed' | null;
  refunded_at?: string | null;
  progress_step: string | null;
  stage_key?: string | null;
  user_questions: string | null;
  credits_charged: number;
  completed_passes?: number;
  step_outputs_json?: StepOutputRecord[];
  final_markdown?: string | null;
  pdf_url: string | null;
  audio_url: string | null;
  linked_conversation_id: string | null;
  error_message: string | null;
  queued_at?: string | null;
  created_at: string;
  completed_at: string | null;
}

interface ReportMeta {
  id: string;
  name: string;
  category: string;
  short_description: string;
  pass_titles: string[];
}

interface ProfileMeta {
  id: string;
  name: string;
  birth_date: string;
  birth_time: string;
  birth_city: string;
  birth_country: string;
}

interface BatchSiblingItem {
  id: string;
  product_name: string;
  status: string;
  pdf_status: string;
  credits_charged: number;
}

interface ConsultantChoice {
  value: string;
  label: string;
  hint: string;
  kind: 'council' | 'companion';
  slug: string;
}

const PROGRESS_STAGES = [
  {
    title: 'Preparing your chart intelligence',
    subtitle: 'Assembling your personal astrological data',
  },
  {
    title: 'Investigating your circumstances',
    subtitle: 'Examining patterns, possibilities and planetary periods',
  },
  {
    title: 'Independently verifying findings',
    subtitle: 'Reviewing the analysis for consistency',
  },
  {
    title: 'Finalising your consultation',
    subtitle: 'Preparing your personalised reading',
  },
] as const;

function deriveProgressStageIndex(order: ReportOrderFull): number {
  const stageKey = String(order.stage_key || '').toLowerCase();
  const step = String(order.progress_step || '').toLowerCase();

  // Check authoritative server stage_key first
  if (stageKey) {
    if (/final|pdf|saving|completed/.test(stageKey)) return 3;
    if (/verify|audit|correct/.test(stageKey)) return 2;
    if (/primary_pass|resumed/.test(stageKey)) return 1;
    if (/prep|queue|snapshot/.test(stageKey)) return 0;
  }

  // Fallback to status and progress_step text
  if (
    order.status === 'generating_pdf' ||
    /finalis|finaliz|pdf|saving|summary|translat/.test(step)
  ) {
    return 3;
  }
  if (/verif|audit|correct|fact/.test(step)) {
    return 2;
  }
  if (
    order.status === 'queued' ||
    /prepar|queue|compil|snapshot|chart intelligence/.test(step)
  ) {
    return 0;
  }
  return 1;
}

function formatElapsedDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  if (totalSec < 60) {
    return `${totalSec}s`;
  }
  const totalMin = Math.floor(totalSec / 60);
  const remSec = totalSec % 60;
  if (totalMin < 60) {
    return `${totalMin}m ${String(remSec).padStart(2, '0')}s`;
  }
  const hrs = Math.floor(totalMin / 60);
  const remMin = totalMin % 60;
  return `${hrs}h ${String(remMin).padStart(2, '0')}m`;
}

function formatSiblingStatus(status: string): string {
  switch (status) {
    case 'completed':
      return 'Ready';
    case 'failed':
      return 'Refunded';
    case 'generating_pdf':
      return 'Finalising';
    case 'processing':
      return 'Preparing';
    default:
      return 'Queued';
  }
}

const COUNCIL_CONSULTANTS: ConsultantChoice[] = [
  {
    value: 'council:vedic_astrologer',
    label: 'Vedic Astrologer',
    hint: 'Council · Sidereal Jyotish synthesis',
    kind: 'council',
    slug: 'vedic_astrologer',
  },
  {
    value: 'council:western_astrologer',
    label: 'Western Astrologer',
    hint: 'Council · Tropical synthesis',
    kind: 'council',
    slug: 'western_astrologer',
  },
];

const ReportOrderDetail: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { getAccessToken, refreshUser } = useAuth();

  const [order, setOrder] = useState<ReportOrderFull | null>(null);
  const [reportMeta, setReportMeta] = useState<ReportMeta | null>(null);
  const [profile, setProfile] = useState<ProfileMeta | null>(null);
  const [partnerProfile, setPartnerProfile] = useState<ProfileMeta | null>(null);
  const [batchSiblings, setBatchSiblings] = useState<BatchSiblingItem[]>([]);
  const [notificationAvailable, setNotificationAvailable] = useState<boolean>(false);
  const [eta, setEta] = useState<OrderEtaDTO | null>(null);
  const [serverElapsedMs, setServerElapsedMs] = useState<number | null>(null);
  const [etaFetchedAtMs, setEtaFetchedAtMs] = useState<number>(() => Date.now());
  const [isPreliminaryEta, setIsPreliminaryEta] = useState<boolean>(true);
  const [isExtendedProcessing, setIsExtendedProcessing] = useState<boolean>(false);
  const [nowTickMs, setNowTickMs] = useState<number>(() => Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [savingToNotes, setSavingToNotes] = useState(false);
  const [savedToNotes, setSavedToNotes] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Continue in Chat consultant picker state
  const [companions, setCompanions] = useState<ConsultantChoice[]>([]);
  const [selectedConsultant, setSelectedConsultant] = useState<string>('council:vedic_astrologer');
  const [startingChat, setStartingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const pdfPollAttemptsRef = useRef(0);

  // Free cached web-reader translation editions
  const [enabledLangSlugs, setEnabledLangSlugs] = useState<string[] | null>(null);
  const [cachedEditions, setCachedEditions] = useState<
    Array<{ language_code: string; language_name: string; dir: 'ltr' | 'rtl'; created_at: string }>
  >([]);
  const [loadedTranslations, setLoadedTranslations] = useState<Record<string, string>>({});
  const [activeEditionCode, setActiveEditionCode] = useState<string>('original');
  const [translatingLangName, setTranslatingLangName] = useState<string | null>(null);
  const [translationError, setTranslationError] = useState<string | null>(null);

  const fetchOrder = useCallback(async (pollOnly = false) => {
    if (!orderId) return;
    try {
      const token = await getAccessToken();
      if (!token) return;

      const endpoint = pollOnly
        ? `/api/reports/orders/${orderId}?mode=poll`
        : `/api/reports/orders/${orderId}`;

      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to load report order');
      }

      if (pollOnly && data.order?.status === 'completed') {
        if (order?.status === 'completed') {
          setOrder((prev) =>
            prev
              ? {
                  ...prev,
                  pdf_status: data.order.pdf_status ?? prev.pdf_status,
                  pdf_url: data.order.pdf_url ?? prev.pdf_url,
                  linked_conversation_id:
                    data.order.linked_conversation_id ?? prev.linked_conversation_id,
                }
              : data.order
          );
          if (Array.isArray(data.batchSiblings)) {
            setBatchSiblings(data.batchSiblings);
          }
          return;
        }
        await fetchOrder(false);
        return;
      }

      setOrder(data.order);
      setReportMeta(data.reportMeta);
      setProfile(data.profile);
      setPartnerProfile(data.partnerProfile || null);
      setBatchSiblings(Array.isArray(data.batchSiblings) ? data.batchSiblings : []);
      setNotificationAvailable(Boolean(data.notificationAvailable));
      setEta(data.eta || null);
      if (typeof data.elapsedMs === 'number' && Number.isFinite(data.elapsedMs)) {
        setServerElapsedMs(data.elapsedMs);
        setEtaFetchedAtMs(Date.now());
      } else if (typeof data.eta?.elapsedMs === 'number') {
        setServerElapsedMs(data.eta.elapsedMs);
        setEtaFetchedAtMs(Date.now());
      }
      setIsPreliminaryEta(
        typeof data.isPreliminary === 'boolean'
          ? data.isPreliminary
          : Boolean(data.eta?.isPreliminary ?? true)
      );
      setIsExtendedProcessing(
        typeof data.isExtendedProcessing === 'boolean'
          ? data.isExtendedProcessing
          : Boolean(data.eta?.isExtendedProcessing ?? false)
      );

      if (data.order?.status === 'failed') {
        void refreshUser();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch report');
    } finally {
      setIsLoading(false);
    }
  }, [orderId, getAccessToken, refreshUser, order?.status]);

  useEffect(() => {
    pdfPollAttemptsRef.current = 0;
    setPdfError(null);
    setChatError(null);
    setActiveEditionCode('original');
    setSavedToNotes(false);
    void fetchOrder(false);
    // Reset only when navigating between distinct orders
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  useEffect(() => {
    if (!order?.astrology_mode) return;
    setSelectedConsultant((prev) => {
      if (prev.startsWith('companion:')) return prev;
      return order.astrology_mode === 'western'
        ? 'council:western_astrologer'
        : 'council:vedic_astrologer';
    });
  }, [order?.astrology_mode]);

  // Load enabled language list from /api/chat/config (respects Admin enable/disable toggles)
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch('/api/chat/config', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        const langs = data?.catalog?.languages;
        if (Array.isArray(langs) && langs.length > 0) {
          setEnabledLangSlugs(
            langs.map((l: { slug?: string }) => String(l.slug || '')).filter(Boolean)
          );
        }
      } catch {
        // Fallback to full catalog
      }
    })();
    return () => {
      active = false;
    };
  }, [getAccessToken]);

  // Load lightweight list of cached translation editions once order is completed
  useEffect(() => {
    if (!order?.id || order.status !== 'completed') return;
    let active = true;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch(`/api/reports/orders/${order.id}/translations`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (Array.isArray(data?.translations)) {
          setCachedEditions(data.translations);
        }
      } catch {
        // Non-blocking
      }
    })();
    return () => {
      active = false;
    };
  }, [order?.id, order?.status, getAccessToken]);

  // Load active consultants for the Continue in Chat picker once order is completed
  useEffect(() => {
    if (!order?.id || order.status !== 'completed') return;
    let active = true;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch('/api/chat/companions', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        const cards = Array.isArray(data?.companions) ? data.companions : [];
        const customCards = Array.isArray(data?.customCompanions) ? data.customCompanions : [];
        const mapped: ConsultantChoice[] = [];
        for (const c of [...cards, ...customCards]) {
          const slug = String(c?.slug || '').trim();
          const name = String(c?.name || '').trim();
          if (!slug || !name) continue;
          if (mapped.some((item) => item.slug === slug)) continue;
          mapped.push({
            value: `companion:${slug}`,
            label: name,
            hint: String(c?.primary_expertise || 'Consultant').trim(),
            kind: 'companion',
            slug,
          });
        }
        if (active) {
          setCompanions(mapped);
        }
      } catch {
        // Non-blocking — Council defaults remain available
      }
    })();
    return () => {
      active = false;
    };
  }, [order?.id, order?.status, getAccessToken]);

  const consultantOptions = useMemo(() => {
    return [...COUNCIL_CONSULTANTS, ...companions].map((c) => ({
      value: c.value,
      label: c.label,
      hint: c.hint,
    }));
  }, [companions]);

  // Load Noto script font on demand for active translated edition
  useEffect(() => {
    if (activeEditionCode !== 'original') {
      ensureScriptFontForLanguage(activeEditionCode);
    }
  }, [activeEditionCode]);

  const handleSelectReaderLanguage = async (nextCode: string) => {
    setTranslationError(null);
    if (nextCode === 'original' || nextCode === 'en') {
      setActiveEditionCode('original');
      return;
    }
    if (!order) return;

    const meta = resolveLanguageMeta(nextCode);
    if (!meta) return;

    // Instant switch when already loaded in session memory
    if (loadedTranslations[meta.code]) {
      ensureScriptFontForLanguage(meta.code);
      setActiveEditionCode(meta.code);
      return;
    }

    const isCached = cachedEditions.some((e) => e.language_code === meta.code);
    setTranslatingLangName(meta.englishName);

    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');

      const res = isCached
        ? await fetch(`/api/reports/orders/${order.id}/translations/${meta.code}`, {
            headers: { Authorization: `Bearer ${token}` },
          })
        : await fetch(`/api/reports/orders/${order.id}/translations`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ languageCode: meta.code }),
          });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.translation?.translated_markdown) {
        throw new Error(data.error || `Could not prepare ${meta.englishName} edition.`);
      }

      setLoadedTranslations((prev) => ({
        ...prev,
        [meta.code]: String(data.translation.translated_markdown),
      }));
      setCachedEditions((prev) => {
        if (prev.some((e) => e.language_code === meta.code)) return prev;
        return [
          ...prev,
          {
            language_code: meta.code,
            language_name: meta.englishName,
            dir: meta.dir,
            created_at: data.translation.created_at || new Date().toISOString(),
          },
        ];
      });
      ensureScriptFontForLanguage(meta.code);
      setActiveEditionCode(meta.code);
    } catch (err) {
      setTranslationError(
        err instanceof Error ? err.message : `Could not prepare ${meta.englishName} edition.`
      );
    } finally {
      setTranslatingLangName(null);
    }
  };

  // Live polling while analysis runs in background or PDF finalises asynchronously
  useEffect(() => {
    if (!order || order.status === 'failed') {
      return;
    }

    const isAnalysisRunning = order.status !== 'completed';
    const isPdfPreparing =
      order.status === 'completed' &&
      (order.pdf_status === 'pending' || order.pdf_status === 'generating') &&
      pdfPollAttemptsRef.current < 24;

    if (!isAnalysisRunning && !isPdfPreparing) {
      return;
    }

    const intervalMs = isAnalysisRunning ? 3500 : 5000;
    const runPoll = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      if (!isAnalysisRunning) {
        pdfPollAttemptsRef.current += 1;
        if (pdfPollAttemptsRef.current >= 24) {
          clearInterval(timer);
        }
      }
      void fetchOrder(true);
    };
    const timer = setInterval(runPoll, intervalMs);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        runPoll();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [order, fetchOrder]);

  // Gentle 1s tick ONLY for displaying real elapsed time while active & tab visible (never a fake countdown)
  useEffect(() => {
    if (!order || order.status === 'completed' || order.status === 'failed') return;
    setNowTickMs(Date.now());
    const tick = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      setNowTickMs(Date.now());
    }, 1000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setNowTickMs(Date.now());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [order?.id, order?.status]);

  const handleDownloadPdf = async () => {
    if (!order) return;
    setIsDownloadingPdf(true);
    setPdfError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');

      const res = await fetch(`/api/reports/orders/${order.id}/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Could not download PDF');
      }

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${(reportMeta?.name || 'cosmic-council-analysis')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);

      setOrder((prev) => (prev ? { ...prev, pdf_status: 'ready' } : prev));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'PDF download failed';
      setPdfError(message);
      setOrder((prev) => (prev ? { ...prev, pdf_status: 'failed' } : prev));
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleStartFollowupChat = async () => {
    if (!order || startingChat) return;
    setStartingChat(true);
    setChatError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');

      const allChoices = [...COUNCIL_CONSULTANTS, ...companions];
      const chosen =
        allChoices.find((c) => c.value === selectedConsultant) || COUNCIL_CONSULTANTS[0];

      const payload =
        chosen.kind === 'companion'
          ? { companionSlug: chosen.slug }
          : { expertSlug: chosen.slug };

      const res = await fetch(`/api/reports/orders/${order.id}/followup-chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.conversation?.id) {
        throw new Error(data.error || 'Could not open follow-up chat.');
      }

      if (!order.linked_conversation_id) {
        setOrder((prev) =>
          prev ? { ...prev, linked_conversation_id: String(data.conversation.id) } : prev
        );
      }

      navigate(`/app/chat/${data.conversation.id}`);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Could not open follow-up chat.');
    } finally {
      setStartingChat(false);
    }
  };

  const handleSaveToNotes = async () => {
    if (!order?.final_markdown || savingToNotes) return;
    setSavingToNotes(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');

      const mode = order.astrology_mode === 'western' ? 'western' : 'vedic';
      const modeTag = mode === 'western' ? 'Western' : 'Vedic';
      const title = `${reportMeta?.name || 'Research Dossier'} (${modeTag})`;

      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          content: order.final_markdown,
          source_type: 'reports',
          source_ref_id: order.id,
          profile_id: profile?.id || null,
          astrology_mode: mode,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Could not save report to Notes');
      }
      setSavedToNotes(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save to Notes');
    } finally {
      setSavingToNotes(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-12 text-sm text-[#5C5449]">
        Loading your analysis…
      </div>
    );
  }

  if (!order) {
    return (
      <div className="space-y-4">
        <Link
          to="/app/reports"
          className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-semibold text-[#5C5449] hover:text-[#3D3830]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Your Analyses</span>
        </Link>
        <p className="text-sm text-[#7A3E36]">
          {error || 'Analysis order not found.'}
        </p>
      </div>
    );
  }

  const modeTag = order.astrology_mode === 'western' ? 'Western' : 'Vedic';
  const activeStageIdx = deriveProgressStageIndex(order);
  const isActiveOrder = order.status !== 'completed' && order.status !== 'failed';
  const liveElapsedMs = (() => {
    if (serverElapsedMs !== null) {
      return Math.max(0, serverElapsedMs + (isActiveOrder ? Math.max(0, nowTickMs - etaFetchedAtMs) : 0));
    }
    const startMs = Date.parse(order.queued_at || order.created_at);
    return Number.isFinite(startMs) ? Math.max(0, nowTickMs - startMs) : 0;
  })();
  const extendedBeyondThreshold =
    isExtendedProcessing ||
    Boolean(eta?.extendedThresholdMs && isActiveOrder && liveElapsedMs > eta.extendedThresholdMs);
  const pdfStatus = order.pdf_status ?? (order.pdf_url ? 'ready' : null);
  const isPdfPreparing =
    order.status === 'completed' &&
    (pdfStatus === 'pending' || pdfStatus === 'generating');
  const isPdfFailed = order.status === 'completed' && pdfStatus === 'failed';

  return (
    <div className={`${isActiveOrder || order.status === 'failed' ? 'max-w-[680px] mx-auto' : 'max-w-4xl'} space-y-5 sm:space-y-6 pb-12 min-w-0`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/app/reports"
          className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] transition-colors cc-focus-ring rounded-lg px-1 -ml-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Your Analyses</span>
        </Link>

        <span className="text-xs font-mono tabular-nums text-[#6E665B]">
          Order {order.id.slice(0, 8)} · {modeTag} · {formatFixedUsd(order.credits_charged)}
        </span>
      </div>

      {/* Batch sibling navigation strip when order belongs to a multi-consultation batch */}
      {batchSiblings.length > 1 && (
        <section
          aria-label="Consultations in this order"
          className="rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 px-4 py-3 space-y-2.5"
        >
          <p className="text-[11px] font-medium text-[#8B8275]">
            Other consultations in this order ({batchSiblings.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {batchSiblings.map((sib) => {
              const isCurrent = sib.id === order.id;
              const statusText = formatSiblingStatus(sib.status);
              return (
                <Link
                  key={sib.id}
                  to={`/app/reports/${sib.id}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                    isCurrent
                      ? 'border-[#B8965A]/60 bg-[#FDFBF7] text-[#3D3830] font-medium'
                      : 'border-[#3D3830]/10 bg-[#FDFBF7]/65 text-[#5C5449] hover:bg-[#FDFBF7] hover:text-[#3D3830]'
                  }`}
                >
                  <span className="truncate max-w-[220px]">{sib.product_name}</span>
                  <span className="text-[11px] tabular-nums text-[#8B8275]">
                    {statusText}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Warm Obsidian Confirmation & Connected 4-Stage Progress Card (active orders) */}
      {isActiveOrder ? (
        <div className="space-y-4">
          <section
            aria-label="Consultation confirmation and progress"
            className="rounded-[24px] border border-[#B8965A]/28 bg-gradient-to-br from-[#25221E] to-[#2F2B26] p-5 sm:p-8 text-[#F4EFE6] shadow-[inset_0_1px_0_rgba(244,239,230,0.10),0_18px_40px_-14px_rgba(37,34,30,0.45)] space-y-6"
          >
            {/* Orbital brass checkmark ring + confirmation headline */}
            <div className="flex flex-col items-center text-center space-y-3.5">
              <div className="relative flex h-16 w-16 items-center justify-center" aria-hidden="true">
                <span className="absolute inset-0 rounded-full border border-[#B8965A]/25" />
                <span className="absolute inset-1.5 rounded-full border border-[#B8965A]/45" />
                <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#B8965A]/18 border border-[#B8965A]/75 text-[#DFC592]">
                  <Check className="h-5 w-5" strokeWidth={2.5} />
                </span>
              </div>

              <div className="space-y-1.5 max-w-lg">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8965A]">
                  Your consultation has been confirmed
                </p>
                <h1 className="font-cc-display text-2xl sm:text-[32px] font-bold tracking-[-0.025em] text-[#F4EFE6] leading-tight text-balance">
                  Your journey to clarity begins.
                </h1>
                <p className="text-[15px] sm:text-base font-semibold text-[#F4EFE6]/92 pt-1 break-words">
                  {reportMeta?.name || `${modeTag} Analysis`}
                </p>
                <p className="text-xs text-[#C8C0B4]">
                  {profile ? profile.name : 'Your chart'}
                  {partnerProfile ? ` + ${partnerProfile.name}` : ''}
                  {` · ${modeTag}`}
                </p>
              </div>
            </div>

            {/* Stage header + 4 segmented brass progress lines */}
            <div className="space-y-3 pt-4 border-t border-[#F4EFE6]/12">
              <div className="flex items-center justify-between gap-3 text-xs sm:text-[13px]">
                <span className="font-semibold text-[#F4EFE6]">
                  Your analysis is underway
                </span>
                <span
                  aria-live="polite"
                  className="font-mono tabular-nums font-bold text-[#DFC592] shrink-0"
                >
                  Stage {activeStageIdx + 1} of 4
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2" aria-hidden="true">
                {PROGRESS_STAGES.map((st, idx) => {
                  const isDone = idx < activeStageIdx;
                  const isActive = idx === activeStageIdx;
                  return (
                    <div
                      key={st.title}
                      className={`h-1.5 rounded-full transition-colors duration-300 ${
                        isDone
                          ? 'bg-[#B8965A]'
                          : isActive
                          ? 'bg-[#DFC592]/75 animate-pulse motion-reduce:animate-none'
                          : 'bg-[#F4EFE6]/14'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Connected vertical 4-stage list */}
            <ol className="relative space-y-0" aria-label="Analysis stages">
              {PROGRESS_STAGES.map((stage, idx) => {
                const isDone = idx < activeStageIdx;
                const isActive = idx === activeStageIdx;
                const isLast = idx === PROGRESS_STAGES.length - 1;
                return (
                  <li key={stage.title} className="relative flex gap-3.5 pb-5 last:pb-0">
                    {/* Vertical connector line */}
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={`absolute left-[13px] top-7 bottom-0 w-px ${
                          isDone ? 'bg-[#B8965A]/65' : 'bg-[#F4EFE6]/14'
                        }`}
                      />
                    )}

                    {/* Stage node indicator */}
                    <span
                      aria-hidden="true"
                      className={`relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isDone
                          ? 'border-[#B8965A] bg-[#B8965A]/22 text-[#DFC592]'
                          : isActive
                          ? 'border-[#DFC592] bg-[#B8965A]/14 text-[#DFC592]'
                          : 'border-[#F4EFE6]/20 bg-[#25221E] text-[#C8C0B4]/55'
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                      ) : isActive ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-[#F4EFE6]/25" />
                      )}
                    </span>

                    {/* Stage text */}
                    <div className="min-w-0 flex-1 pt-0.5 space-y-0.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p
                          className={`text-[13.5px] sm:text-sm leading-snug ${
                            isDone || isActive
                              ? 'font-bold text-[#F4EFE6]'
                              : 'font-semibold text-[#C8C0B4]/65'
                          }`}
                        >
                          {stage.title}
                        </p>
                        {isActive && (
                          <span className="text-[11px] font-bold text-[#DFC592] shrink-0">
                            In progress
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-xs leading-relaxed ${
                          isDone || isActive ? 'text-[#C8C0B4]' : 'text-[#C8C0B4]/45'
                        }`}
                      >
                        {stage.subtitle}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            {/* Footer ETA & elapsed box */}
            <div className="rounded-[18px] border border-[#F4EFE6]/12 bg-[#1E1B17]/70 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <Clock className="h-4 w-4 text-[#B8965A] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-bold text-[#F4EFE6]">Estimated completion</p>
                    {extendedBeyondThreshold ? (
                      <p className="text-xs text-[#DFC592] leading-relaxed">
                        Your consultation is taking a little longer than expected. We are continuing carefully — there is no need to reorder.
                      </p>
                    ) : (
                      <p className="text-xs text-[#C8C0B4] leading-relaxed">
                        {isPreliminaryEta ? 'A few minutes' : eta?.label || 'A few minutes'}
                      </p>
                    )}
                  </div>
                </div>
                <div className="sm:text-right shrink-0 pl-6 sm:pl-0">
                  <p className="text-[11px] text-[#C8C0B4]/80">Elapsed</p>
                  <p className="font-mono tabular-nums text-xs font-bold text-[#F4EFE6]">
                    {formatElapsedDuration(liveElapsedMs)}
                  </p>
                </div>
              </div>

              <p className="pt-2.5 border-t border-[#F4EFE6]/10 text-xs text-[#C8C0B4] leading-relaxed">
                You don&apos;t need to keep this page open. Your consultation will be saved to Your Analyses.
                {notificationAvailable && ' We will also notify you by email when it is ready.'}
              </p>
            </div>
          </section>

          <Link
            to="/app/reports?tab=history"
            className="w-full min-h-[48px] rounded-[14px] border border-[rgba(61,56,48,0.16)] bg-[#FFFFFF] hover:bg-[#FDFBF7] px-5 inline-flex items-center justify-center gap-2 text-sm font-bold text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(61,56,48,0.06)] cc-focus-ring transition-colors"
          >
            <span>View Your Analyses</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : order.status === 'failed' ? (
        <div className="space-y-4">
          <section
            aria-label="Consultation could not be completed"
            className="rounded-[24px] border border-[#7A3E36]/45 bg-gradient-to-br from-[#25221E] to-[#2F2B26] p-5 sm:p-8 text-[#F4EFE6] shadow-[inset_0_1px_0_rgba(244,239,230,0.10),0_18px_40px_-14px_rgba(37,34,30,0.45)] space-y-5"
          >
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E8A59D]/40 bg-[#7A3E36]/30 text-[#E8A59D]">
                <AlertCircle className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#E8A59D]">
                  {order.refunded_at ? 'Balance refunded automatically' : 'Refund pending confirmation'}
                </p>
                <h1 className="font-cc-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#F4EFE6]">
                  We couldn&apos;t complete this consultation
                </h1>
                <p className="text-sm text-[#C8C0B4] leading-relaxed">
                  {reportMeta?.name || `${modeTag} Analysis`}
                </p>
              </div>
            </div>

            <div className="rounded-[16px] border border-[#7A3E36]/40 bg-[#7A3E36]/22 p-4 text-xs sm:text-[13px] text-[#F4EFE6]/90 leading-relaxed">
              {order.error_message ||
                (order.refunded_at
                  ? `An unexpected interruption occurred before your analysis could finish. ${formatFixedUsd(
                      order.credits_charged
                    )} has been refunded to your wallet automatically, so you can try again anytime.`
                  : 'An unexpected interruption occurred before your analysis could finish. Your refund is pending confirmation — please contact support if your balance does not update shortly.')}
            </div>
          </section>

          <Link
            to="/app/reports?tab=history"
            className="w-full min-h-[48px] rounded-[14px] border border-[rgba(61,56,48,0.16)] bg-[#FFFFFF] hover:bg-[#FDFBF7] px-5 inline-flex items-center justify-center gap-2 text-sm font-bold text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(61,56,48,0.06)] cc-focus-ring transition-colors"
          >
            <span>View Your Analyses</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        /* Completed Header Status / Action Banner */
        <section className="rounded-3xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] p-6 sm:p-8 text-[#F4EFE6] space-y-6">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="min-w-0">
              <p className="text-xs text-[#B8965A] mb-1.5">
                {reportMeta?.category || 'Instant Clarity'}
                {profile ? ` · ${profile.name}` : ''}
                {partnerProfile ? ` + ${partnerProfile.name}` : ''}
                {` · ${modeTag}`}
              </p>
              <h1 className="font-cc-display text-2xl sm:text-3xl md:text-4xl font-semibold tracking-[-0.025em] text-[#F4EFE6] text-balance">
                {reportMeta?.name || `${modeTag} Analysis`}
              </h1>
              {profile && (
                <p className="mt-2 text-xs text-[#F4EFE6]/70">
                  {profile.name}: {profile.birth_date} {profile.birth_time} · {profile.birth_city},{' '}
                  {profile.birth_country}
                </p>
              )}
              {partnerProfile && (
                <p className="mt-1 text-xs text-[#F4EFE6]/65">
                  {partnerProfile.name}: {partnerProfile.birth_date} {partnerProfile.birth_time} ·{' '}
                  {partnerProfile.birth_city}, {partnerProfile.birth_country}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={savingToNotes}
                onClick={() => void handleSaveToNotes()}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium cc-control-transition cc-btn-press cursor-pointer disabled:opacity-55 ${
                  savedToNotes
                    ? 'border-[#B8965A]/60 bg-[#B8965A]/20 text-[#F4EFE6]'
                    : 'border-[#F4EFE6]/25 bg-[#F4EFE6]/8 text-[#F4EFE6] hover:bg-[#F4EFE6]/16'
                }`}
              >
                {savedToNotes ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#B8965A] animate-cc-check-pop" />
                    <span>Saved to Notes</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>{savingToNotes ? 'Saving…' : 'Save to Notes'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isDownloadingPdf}
                onClick={() => void handleDownloadPdf()}
                title={
                  isPdfPreparing
                    ? 'PDF is being prepared in the background — click to generate and download now'
                    : undefined
                }
                className="inline-flex items-center gap-2 rounded-full border border-[#F4EFE6]/25 bg-[#F4EFE6]/10 px-4 py-2.5 text-xs font-medium text-[#F4EFE6] hover:bg-[#F4EFE6]/18 transition-colors disabled:opacity-55 cursor-pointer"
              >
                {isDownloadingPdf ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : isPdfFailed ? (
                  <RefreshCw className="h-3.5 w-3.5" />
                ) : isPdfPreparing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>
                  {isDownloadingPdf
                    ? 'Downloading PDF…'
                    : isPdfFailed
                    ? 'Retry PDF download'
                    : isPdfPreparing
                    ? 'Preparing PDF…'
                    : 'Download PDF'}
                </span>
              </button>

              {order.linked_conversation_id ? (
                <Link
                  to={`/app/chat/${order.linked_conversation_id}`}
                  className="inline-flex items-center gap-2 rounded-full bg-[#B8965A] px-5 py-2.5 text-xs font-semibold text-[#25221E] hover:opacity-90 transition-opacity"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Continue conversation</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={startingChat}
                  onClick={() => void handleStartFollowupChat()}
                  className="inline-flex items-center gap-2 rounded-full bg-[#B8965A] px-5 py-2.5 text-xs font-semibold text-[#25221E] hover:opacity-90 transition-opacity disabled:opacity-55 cursor-pointer"
                >
                  {startingChat ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <MessageSquare className="h-3.5 w-3.5" />
                  )}
                  <span>{startingChat ? 'Opening chat…' : 'Continue conversation'}</span>
                </button>
              )}
            </div>
          </div>

          {(pdfError || isPdfFailed) && (
            <p className="text-xs text-[#F4EFE6]/75 border-t border-[#F4EFE6]/10 pt-3">
              {pdfError
                ? `${pdfError} Your web edition is complete below — you can retry the PDF download anytime.`
                : 'PDF preparation hit a brief snag. Your full web edition is ready below, and you can click Retry PDF download anytime.'}
            </p>
          )}
        </section>
      )}

      {error && (
        <div className="rounded-2xl bg-[#7A3E36]/10 border border-[#7A3E36]/20 px-5 py-3 text-xs text-[#7A3E36]">
          {error}
        </div>
      )}

      {order.user_questions && (
        <section className="rounded-3xl bg-[#F1ECE3] border border-[#3D3830]/10 p-6 space-y-1.5">
          <p className="text-[11px] font-medium text-[#8B8275]">
            Your Submitted Questions
          </p>
          <p className="text-sm text-[#3D3830] leading-relaxed whitespace-pre-wrap">
            {order.user_questions}
          </p>
        </section>
      )}

      {/* Completed Dossier Reading View */}
      {order.status === 'completed' && order.final_markdown && (() => {
        const cachedCodeSet = new Set(cachedEditions.map((e) => e.language_code));
        const availableLangs = sortLanguagesEnglishFirst(
          LANGUAGE_CATALOG.filter((lang) => {
            if (lang.code === 'en') return false;
            if (!enabledLangSlugs) return true;
            return enabledLangSlugs.some(
              (s) => s.toLowerCase() === lang.slug.toLowerCase()
            );
          }).map((lang) => ({ ...lang, slug: lang.slug, englishName: lang.englishName }))
        );

        const languageOptions = [
          { value: 'original', label: 'Original (English)', hint: 'Source edition · PDF available' },
          ...availableLangs.map((lang) => ({
            value: lang.code,
            label:
              lang.nativeName === lang.englishName
                ? lang.englishName
                : `${lang.nativeName} — ${lang.englishName}`,
            hint: cachedCodeSet.has(lang.code) ? 'Saved · instant' : 'Free edition',
          })),
        ];

        const activeTranslationText =
          activeEditionCode !== 'original' ? loadedTranslations[activeEditionCode] : null;
        const displayedMarkdown = activeTranslationText || order.final_markdown;
        const isViewingTranslation = Boolean(activeTranslationText);
        const activeMeta = isViewingTranslation
          ? resolveLanguageMeta(activeEditionCode)
          : null;
        const typography = getContentTypographyProps(
          isViewingTranslation ? activeEditionCode : 'en'
        );

        return (
          <div className="space-y-4">
            {/* Web-Reader Language Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/80 px-4 py-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Languages className="h-4 w-4 text-[#8B7355] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#3D3830]">
                    Read this report in another language
                  </p>
                  <p className="text-[11px] text-[#8B8275]">
                    {translatingLangName
                      ? `Preparing ${translatingLangName} edition…`
                      : isViewingTranslation
                      ? `Viewing ${activeMeta?.englishName || activeEditionCode} web edition · PDF download remains English for now.`
                      : 'Free web editions — prepared once and saved for instant reading.'}
                  </p>
                </div>
              </div>

              <div className="w-full sm:w-64 shrink-0 flex items-center gap-2">
                {translatingLangName && (
                  <Loader2 className="h-4 w-4 animate-spin text-[#B8965A] shrink-0" />
                )}
                <CustomSelect
                  value={activeEditionCode}
                  onChange={(val) => void handleSelectReaderLanguage(val)}
                  ariaLabel="Read this report in another language"
                  size="sm"
                  surface="elevated"
                  searchable
                  searchPlaceholder="Search language…"
                  disabled={Boolean(translatingLangName)}
                  className="w-full"
                  options={languageOptions}
                />
              </div>
            </div>

            {translationError && (
              <div className="rounded-2xl bg-[#7A3E36]/10 border border-[#7A3E36]/20 px-4 py-2.5 text-xs text-[#7A3E36]">
                {translationError}
              </div>
            )}

            <article
              dir={typography.dir}
              lang={typography.lang}
              style={typography.fontFamily ? { fontFamily: typography.fontFamily } : undefined}
              className={`rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-7 md:p-10 space-y-4 ${
                typography.dir === 'rtl' ? 'text-right' : 'text-left'
              }`}
            >
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ children }) => (
                    <h2 className="font-cc-display text-3xl font-medium text-[#3D3830] pt-3 pb-1 border-b border-[#3D3830]/10">
                      {children}
                    </h2>
                  ),
              h2: ({ children }) => (
                <h3 className="font-cc-display text-2xl font-medium text-[#3D3830] pt-4">
                  {children}
                </h3>
              ),
              h3: ({ children }) => (
                <h4 className="font-cc-display text-xl font-medium text-[#3D3830] pt-2">
                  {children}
                </h4>
              ),
              p: ({ children }) => (
                <p className="text-sm text-[#3D3830] leading-[1.78]">{children}</p>
              ),
              ul: ({ children }) => (
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#3D3830]">{children}</ul>
              ),
              ol: ({ children }) => (
                <ol className="list-decimal pl-5 space-y-1.5 text-sm text-[#3D3830]">{children}</ol>
              ),
              li: ({ children }) => <li className="leading-[1.7]">{children}</li>,
              strong: ({ children }) => (
                <strong className="font-semibold text-[#3D3830]">{children}</strong>
              ),
              blockquote: ({ children }) => (
                <blockquote className="border-l-2 border-[#B8965A] pl-4 py-1 text-sm text-[#5C5449] italic">
                  {children}
                </blockquote>
              ),
              table: ({ children }) => (
                <div className="overflow-x-auto my-4 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2]">
                  <table className="w-full text-xs text-left border-collapse">
                    {children}
                  </table>
                </div>
              ),
              thead: ({ children }) => (
                <thead className="bg-[#F1ECE3] text-[#3D3830]">{children}</thead>
              ),
              th: ({ children }) => (
                <th className="px-4 py-2.5 font-medium border-b border-[#3D3830]/12">
                  {children}
                </th>
              ),
              td: ({ children }) => (
                <td className="px-4 py-2.5 border-b border-[#3D3830]/8 text-[#5C5449]">
                  {children}
                </td>
              ),
            }}
          >
            {displayedMarkdown}
          </ReactMarkdown>
            </article>

            {/* Continue in Chat Consultant Picker */}
            <section
              aria-label="Continue in Chat"
              className="rounded-3xl border border-[#3D3830]/12 bg-[#F1ECE3]/85 p-6 sm:p-7 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1 max-w-xl">
                  <h2 className="font-cc-display text-xl sm:text-2xl font-medium text-[#3D3830]">
                    Ask follow-up questions
                  </h2>
                  <p className="text-sm text-[#5C5449] leading-relaxed">
                    {order.linked_conversation_id
                      ? 'Your analysis is saved above and ready inside your linked conversation. Continue there anytime, or open a separate thread with another consultant.'
                      : 'Carry this analysis straight into a multi-turn conversation to unpack timing windows, test scenarios, or explore practical next steps.'}
                  </p>
                </div>
                {order.linked_conversation_id && (
                  <Link
                    to={`/app/chat/${order.linked_conversation_id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] shrink-0 transition-colors"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Continue conversation</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-2 border-t border-[#3D3830]/10">
                <div className="flex-1 min-w-0 space-y-1.5">
                  <p className="text-xs font-medium text-[#5C5449]">
                    {order.linked_conversation_id
                      ? 'Or ask another consultant'
                      : 'Choose a consultant'}
                  </p>
                  <CustomSelect
                    value={selectedConsultant}
                    onChange={setSelectedConsultant}
                    ariaLabel="Choose a consultant for follow-up chat"
                    size="md"
                    surface="elevated"
                    searchable={consultantOptions.length > 5}
                    searchPlaceholder="Search consultants…"
                    className="w-full"
                    options={consultantOptions}
                  />
                </div>

                <button
                  type="button"
                  disabled={startingChat}
                  onClick={() => void handleStartFollowupChat()}
                  className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-medium transition-colors disabled:opacity-55 cursor-pointer shrink-0 ${
                    order.linked_conversation_id && selectedConsultant.startsWith('companion:')
                      ? 'border border-[#3D3830]/20 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#FAF7F2]'
                      : 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
                  }`}
                >
                  {startingChat ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <MessageSquare className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {startingChat
                      ? 'Opening chat…'
                      : order.linked_conversation_id && selectedConsultant.startsWith('companion:')
                      ? 'Ask this consultant'
                      : 'Continue conversation'}
                  </span>
                </button>
              </div>

              {chatError && (
                <p className="text-xs text-[#7A3E36]">{chatError}</p>
              )}
            </section>
          </div>
        );
      })()}
    </div>
  );
};

export default ReportOrderDetail;
