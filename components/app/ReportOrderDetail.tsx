import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Download,
  Languages,
  Loader2,
  MessageSquare,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import CustomSelect from './CustomSelect';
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
  user_questions: string | null;
  credits_charged: number;
  completed_passes?: number;
  step_outputs_json?: StepOutputRecord[];
  final_markdown?: string | null;
  pdf_url: string | null;
  audio_url: string | null;
  linked_conversation_id: string | null;
  error_message: string | null;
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
  'Preparing your chart intelligence',
  'Investigating your circumstances',
  'Independently verifying findings',
  'Finalising your analysis',
] as const;

function deriveProgressStageIndex(order: ReportOrderFull): number {
  const step = String(order.progress_step || '').toLowerCase();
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
    const timer = setInterval(() => {
      if (!isAnalysisRunning) {
        pdfPollAttemptsRef.current += 1;
        if (pdfPollAttemptsRef.current >= 24) {
          clearInterval(timer);
        }
      }
      void fetchOrder(true);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [order, fetchOrder]);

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
          className="inline-flex items-center gap-1.5 text-xs text-[#5C5449] hover:text-[#3D3830]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Reports</span>
        </Link>
        <p className="text-sm text-[#7A3E36]">
          {error || 'Analysis order not found.'}
        </p>
      </div>
    );
  }

  const modeTag = order.astrology_mode === 'western' ? 'Western' : 'Vedic';
  const activeStageIdx = deriveProgressStageIndex(order);
  const pdfStatus = order.pdf_status ?? (order.pdf_url ? 'ready' : null);
  const isPdfPreparing =
    order.status === 'completed' &&
    (pdfStatus === 'pending' || pdfStatus === 'generating');
  const isPdfFailed = order.status === 'completed' && pdfStatus === 'failed';

  return (
    <div className="max-w-4xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/app/reports"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Reports</span>
        </Link>

        <span className="text-xs font-mono tabular-nums text-[#8B8275]">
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

      {/* Header Status / Action Banner */}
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

          {order.status === 'completed' && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={savingToNotes}
                onClick={() => void handleSaveToNotes()}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-55 ${
                  savedToNotes
                    ? 'border-[#B8965A]/60 bg-[#B8965A]/20 text-[#F4EFE6]'
                    : 'border-[#F4EFE6]/25 bg-[#F4EFE6]/8 text-[#F4EFE6] hover:bg-[#F4EFE6]/16'
                }`}
              >
                {savedToNotes ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#B8965A]" />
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
          )}
        </div>

        {(pdfError || isPdfFailed) && order.status === 'completed' && (
          <p className="text-xs text-[#F4EFE6]/75 border-t border-[#F4EFE6]/10 pt-3">
            {pdfError
              ? `${pdfError} Your web edition is complete below — you can retry the PDF download anytime.`
              : 'PDF preparation hit a brief snag. Your full web edition is ready below, and you can click Retry PDF download anytime.'}
          </p>
        )}

        {/* Calm 4-stage progress UI while analysis is running */}
        {order.status !== 'completed' && order.status !== 'failed' && (
          <div className="space-y-4 pt-4 border-t border-[#F4EFE6]/10">
            <div className="flex items-center gap-2.5 text-xs text-[#F4EFE6]">
              <Loader2 className="h-4 w-4 animate-spin text-[#B8965A] shrink-0" />
              <span>{PROGRESS_STAGES[activeStageIdx]}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {PROGRESS_STAGES.map((stageLabel, idx) => {
                const isDone = idx < activeStageIdx;
                const isActive = idx === activeStageIdx;
                return (
                  <div
                    key={stageLabel}
                    className={`rounded-2xl border p-3.5 text-xs transition-colors ${
                      isDone
                        ? 'border-[#B8965A]/45 bg-[#B8965A]/12 text-[#F4EFE6]'
                        : isActive
                        ? 'border-[#F4EFE6]/30 bg-[#F4EFE6]/10 text-[#F4EFE6]'
                        : 'border-[#F4EFE6]/10 bg-[#F4EFE6]/4 text-[#F4EFE6]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono tabular-nums text-[10px]">
                        0{idx + 1}
                      </span>
                      {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-[#B8965A]" />}
                    </div>
                    <p className="leading-snug">{stageLabel}</p>
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-[#F4EFE6]/70 leading-relaxed">
              {notificationAvailable
                ? 'You can leave this page anytime. Your analysis will be saved to your account, and we will email you when it is ready.'
                : 'You can leave this page anytime. Your analysis will be saved safely in your Reports library — email alerts are currently offline, so check back here for your completed reading.'}
            </p>
          </div>
        )}

        {order.status === 'failed' && (
          <div className="flex items-start gap-3 rounded-2xl bg-[#7A3E36]/25 border border-[#7A3E36]/40 p-4 text-xs text-[#F4EFE6]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">
                {order.refunded_at
                  ? 'Analysis could not be completed — balance refunded'
                  : 'Analysis could not be completed'}
              </p>
              <p className="mt-1 text-[#F4EFE6]/80">
                {order.error_message ||
                  (order.refunded_at
                    ? 'An unexpected interruption occurred. The amount charged has been refunded to your wallet automatically.'
                    : 'An unexpected interruption occurred. Refund status is pending confirmation — contact support if your balance does not update.')}
              </p>
            </div>
          </div>
        )}
      </section>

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
