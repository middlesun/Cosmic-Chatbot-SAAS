import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  Download,
  Languages,
  List,
  Loader2,
  MessageSquare,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import CustomSelect from './CustomSelect';
import type { ChatFontSize } from './ChatSettingsModal';
import { getDossierCoverArtwork } from './reports/dossierArtwork';
import SignatureDossierReader, {
  buildChapterFollowupPrompt,
  type DossierViewMode,
} from './reports/SignatureDossierReader';
import ConsultationRefBadge from '../instantClarity/ConsultationRefBadge';
import AuthorAttributionChip, {
  resolveCompanionCardForProfile,
} from '../instantClarity/AuthorAttributionChip';
import CompanionProfileSheet from './CompanionProfileSheet';
import type { PublicCompanionCard } from './chatTypes';
import type { ConsultationAuthorSummary } from '../../lib/instantClaritySchema';
import ReportOrderInspectorView from '../admin/instantClarity/ReportOrderInspectorView';
import type { OrderEtaDTO } from '../instantClarity/types';
import { formatFixedUsd } from '../../lib/currency';
import {
  buildCustomerLifecycleView,
  resolveConsultationRef,
  type CustomerLifecycleView,
} from '../../lib/instantClarityLifecycle';
import {
  LANGUAGE_CATALOG,
  resolveLanguageMeta,
  sortLanguagesEnglishFirst,
} from '../../lib/languageCatalog';
import {
  ensureScriptFontForLanguage,
  getContentTypographyProps,
} from '../../lib/scriptFonts';
import {
  buildDossierIndex,
  parseSignatureDossier,
  type DossierChapter,
} from '../../lib/signatureDossier';

const DOSSIER_FONT_SIZE_STORAGE_KEY = 'cc_dossier_font_size_v1';
const DOSSIER_VIEW_MODE_STORAGE_KEY = 'cc_dossier_view_mode_v1';
const CHAT_DRAFTS_STORAGE_KEY = 'cc_chat_drafts_v1';
const MAX_PERSISTED_CHAT_DRAFTS = 50;

function writeChatComposerDraft(conversationId: string, text: string): void {
  if (typeof window === 'undefined' || !conversationId || !text.trim()) return;
  try {
    const raw = localStorage.getItem(CHAT_DRAFTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const drafts: Record<string, string> =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? { ...parsed } : {};
    drafts[`conv:${conversationId}`] = text.trim();
    const keys = Object.keys(drafts);
    if (keys.length > MAX_PERSISTED_CHAT_DRAFTS) {
      for (const stale of keys.slice(0, keys.length - MAX_PERSISTED_CHAT_DRAFTS)) {
        delete drafts[stale];
      }
    }
    localStorage.setItem(CHAT_DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
  } catch {
    // Ignore storage quota errors
  }
}

function formatDossierPreparedDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  try {
    return new Intl.DateTimeFormat(undefined, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

interface StepOutputRecord {
  stepNumber: number;
  title: string;
  content: string;
  completedAt: string;
}

interface ReportOrderFull {
  id: string;
  consultation_ref?: string | null;
  astrology_mode?: 'vedic' | 'western';
  partner_profile_id?: string | null;
  batch_id?: string | null;
  status: 'queued' | 'processing' | 'generating_pdf' | 'completed' | 'failed' | 'cancelled';
  pdf_status?: 'pending' | 'generating' | 'ready' | 'failed' | null;
  recovery_hold?: boolean | null;
  dispatch_state?: string | null;
  dispatched_at?: string | null;
  lease_expires_at?: string | null;
  has_active_lease?: boolean;
  last_heartbeat_at?: string | null;
  last_progress_at?: string | null;
  attempt_count?: number | null;
  max_attempts?: number | null;
  charge_tx_id?: string | null;
  charge_reference_id?: string | null;
  refunded_at?: string | null;
  cancelled_at?: string | null;
  cancellation_reason?: string | null;
  refund_request_status?: string | null;
  refund_requested_at?: string | null;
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
  lifecycle_state?: string | null;
  is_stale?: boolean;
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
  consultation_ref?: string | null;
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
    case 'cancelled':
      return 'Cancelled';
    case 'failed':
      return 'Failed';
    case 'generating_pdf':
      return 'Finalising';
    case 'processing':
      return 'In progress';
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
  const { appUser, isPreviewMode, getAccessToken, refreshUser } = useAuth();
  const canInspectAdmin = Boolean(appUser?.is_admin && !isPreviewMode);

  const [order, setOrder] = useState<ReportOrderFull | null>(null);
  const [serverLifecycleView, setServerLifecycleView] = useState<CustomerLifecycleView | null>(null);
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

  // Admin Inspector modal state
  const [inspectorOpen, setInspectorOpen] = useState(false);

  // Customer cancellation & support review state
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSuccessMsg, setCancelSuccessMsg] = useState<string | null>(null);
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportReason, setSupportReason] = useState('');
  const [supportBusy, setSupportBusy] = useState(false);
  const [supportMessage, setSupportMessage] = useState<string | null>(null);
  const [supportError, setSupportError] = useState<string | null>(null);

  // Continue in Chat consultant picker state
  const [companions, setCompanions] = useState<ConsultantChoice[]>([]);
  const [orderAuthor, setOrderAuthor] = useState<ConsultationAuthorSummary | null>(null);
  const [activeAuthorCard, setActiveAuthorCard] = useState<PublicCompanionCard | null>(null);
  const [selectedConsultant, setSelectedConsultant] = useState<string>('council:vedic_astrologer');
  const consultantDefaultedForOrderRef = useRef<string | null>(null);
  const [startingChat, setStartingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const pdfPollAttemptsRef = useRef(0);

  const handleOpenOrderAuthor = useCallback(
    (author: ConsultationAuthorSummary) => {
      void (async () => {
        const card = await resolveCompanionCardForProfile(author, getAccessToken);
        setActiveAuthorCard(card);
      })();
    },
    [getAccessToken]
  );

  const handleStartAuthorChatFromProfile = useCallback(
    (companion: PublicCompanionCard, options?: { forceNew?: boolean }) => {
      setActiveAuthorCard(null);
      if (companion.last_conversation_id && !options?.forceNew) {
        navigate(`/app/chat/${companion.last_conversation_id}`);
      } else {
        navigate(`/app/chat?companion=${encodeURIComponent(companion.slug)}`);
      }
    },
    [navigate]
  );

  // Free cached web-reader translation editions
  const [enabledLangSlugs, setEnabledLangSlugs] = useState<string[] | null>(null);
  const [cachedEditions, setCachedEditions] = useState<
    Array<{ language_code: string; language_name: string; dir: 'ltr' | 'rtl'; created_at: string }>
  >([]);
  const [loadedTranslations, setLoadedTranslations] = useState<Record<string, string>>({});
  const [activeEditionCode, setActiveEditionCode] = useState<string>('original');
  const [translatingLangName, setTranslatingLangName] = useState<string | null>(null);
  const [translationError, setTranslationError] = useState<string | null>(null);

  // Signature Dossier reader controls (new visits ALWAYS default to Full dossier)
  const [viewMode, setViewMode] = useState<DossierViewMode>('full');
  const [readingFontSize, setReadingFontSize] = useState<ChatFontSize>(() => {
    const userPref = appUser?.chat_font_size;
    if (userPref === 'sm' || userPref === 'base' || userPref === 'lg') return userPref;
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(DOSSIER_FONT_SIZE_STORAGE_KEY);
        if (stored === 'sm' || stored === 'base' || stored === 'lg') return stored;
      } catch {
        // ignore storage errors
      }
    }
    return 'base';
  });
  const [scrollProgressPct, setScrollProgressPct] = useState(0);
  const [desktopIndexOpen, setDesktopIndexOpen] = useState(true);
  const [mobileIndexOpen, setMobileIndexOpen] = useState(false);
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [discussingChapterId, setDiscussingChapterId] = useState<string | null>(null);
  const readerContainerRef = useRef<HTMLDivElement | null>(null);

  const handleChangeViewMode = (next: DossierViewMode) => {
    setViewMode(next);
    try {
      localStorage.setItem(DOSSIER_VIEW_MODE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const handleChangeReadingFontSize = (next: ChatFontSize) => {
    setReadingFontSize(next);
    try {
      localStorage.setItem(DOSSIER_FONT_SIZE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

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
      const nextAuthor: ConsultationAuthorSummary | null =
        data.author && typeof data.author === 'object' && data.author.slug
          ? (data.author as ConsultationAuthorSummary)
          : null;
      setOrderAuthor(nextAuthor);
      if (data.order?.id && consultantDefaultedForOrderRef.current !== data.order.id) {
        consultantDefaultedForOrderRef.current = data.order.id;
        setSelectedConsultant(
          nextAuthor
            ? `companion:${nextAuthor.slug}`
            : data.order.astrology_mode === 'western'
            ? 'council:western_astrologer'
            : 'council:vedic_astrologer'
        );
      }
      setServerLifecycleView(data.customerLifecycle || null);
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

      if (data.order?.status === 'failed' || data.order?.status === 'cancelled') {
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
    setCancelConfirmOpen(false);
    setCancelError(null);
    setCancelSuccessMsg(null);
    setSupportOpen(false);
    setSupportReason('');
    setSupportMessage(null);
    setSupportError(null);
    setServerLifecycleView(null);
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

  // Memoize parsed Signature Dossier + dynamic Index across original or translated edition
  const activeMarkdownRaw =
    (activeEditionCode !== 'original' ? loadedTranslations[activeEditionCode] : null) ||
    order?.final_markdown ||
    '';
  const parsedDossier = useMemo(
    () => parseSignatureDossier(activeMarkdownRaw),
    [activeMarkdownRaw]
  );
  const dossierIndex = useMemo(() => buildDossierIndex(parsedDossier), [parsedDossier]);
  const hasTwoLayerContent = useMemo(
    () =>
      parsedDossier.isStructured &&
      parsedDossier.chapters.some((ch) => Boolean(ch.foundations?.body)),
    [parsedDossier]
  );

  // Subtle hairline scroll progress bar across the completed dossier
  useEffect(() => {
    if (order?.status !== 'completed' || !order.final_markdown) {
      setScrollProgressPct(0);
      return;
    }
    const updateProgress = () => {
      const el = readerContainerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportH = window.innerHeight || 800;
      const totalScrollable = Math.max(1, el.offsetHeight - viewportH * 0.4);
      const passed = Math.max(0, -rect.top + viewportH * 0.12);
      setScrollProgressPct(Math.min(100, Math.max(0, (passed / totalScrollable) * 100)));
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [order?.status, order?.final_markdown, viewMode, activeEditionCode]);

  // Track active chapter for Index highlight
  useEffect(() => {
    if (order?.status !== 'completed' || dossierIndex.length === 0) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const nodes = dossierIndex
      .map((entry) => document.getElementById(entry.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (nodes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveChapterId(visible[0].target.id);
        }
      },
      { rootMargin: '-18% 0px -62% 0px', threshold: [0, 0.25, 0.6] }
    );
    for (const node of nodes) observer.observe(node);
    return () => observer.disconnect();
  }, [order?.status, dossierIndex, viewMode, activeEditionCode]);

  const scrollToChapter = useCallback((chapterId: string) => {
    setMobileIndexOpen(false);
    setActiveChapterId(chapterId);
    const el = document.getElementById(chapterId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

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

    const phase = serverLifecycleView?.phase;
    const isTerminal =
      order.status === 'completed' ||
      order.status === 'failed' ||
      order.status === 'cancelled' ||
      Boolean(order.refunded_at);
    const isPausedOrHeld =
      order.recovery_hold === true || phase === 'interrupted_or_stalled';
    const isWaitingSlowly =
      phase === 'awaiting_processing' || phase === 'recovery_pending';
    const isAnalysisRunning = !isTerminal && !isPausedOrHeld;
    const isPdfPreparing =
      order.status === 'completed' &&
      (order.pdf_status === 'pending' || order.pdf_status === 'generating') &&
      pdfPollAttemptsRef.current < 24;

    if (!isAnalysisRunning && !isPdfPreparing) {
      return;
    }

    const intervalMs = isWaitingSlowly ? 12_000 : isAnalysisRunning ? 3500 : 5000;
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
  }, [order, serverLifecycleView?.phase, fetchOrder]);

  // Gentle 1s tick ONLY for displaying real elapsed time while genuinely active & tab visible
  useEffect(() => {
    const isRunning = Boolean(
      order &&
        order.status !== 'completed' &&
        order.status !== 'failed' &&
        order.status !== 'cancelled' &&
        !order.refunded_at &&
        order.recovery_hold !== true &&
        serverLifecycleView?.phase !== 'interrupted_or_stalled'
    );
    if (!isRunning) return;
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
  }, [order?.id, order?.status, order?.recovery_hold, order?.refunded_at, serverLifecycleView?.phase]);

  const handleCancelOrder = async () => {
    if (!order) return;
    setCancelBusy(true);
    setCancelError(null);
    setCancelSuccessMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch(`/api/reports/orders/${order.id}/cancel`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: 'Cancelled by customer from consultation detail view' }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Could not cancel this consultation automatically.');
      }
      setCancelConfirmOpen(false);
      setCancelSuccessMsg(
        Number(body.refundedCredits || 0) > 0
          ? `Consultation cancelled. ${formatFixedUsd(Number(body.refundedCredits))} has been refunded to your wallet.`
          : 'Consultation cancelled.'
      );
      await Promise.all([fetchOrder(false), refreshUser()]);
    } catch (err) {
      setCancelError(
        err instanceof Error ? err.message : 'Unable to cancel this consultation right now.'
      );
    } finally {
      setCancelBusy(false);
    }
  };

  const handleSubmitSupportReview = async () => {
    if (!order) return;
    const trimmed = supportReason.trim();
    if (trimmed.length < 6) {
      setSupportError('Please share a brief note (at least a few words) so our team can help.');
      return;
    }
    setSupportBusy(true);
    setSupportError(null);
    setSupportMessage(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch(`/api/reports/orders/${order.id}/refund-request`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: trimmed }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Unable to submit your request right now.');
      }
      setSupportOpen(false);
      setSupportReason('');
      setSupportMessage(body.message || 'Your review request has been logged.');
      await fetchOrder(false);
    } catch (err) {
      setSupportError(
        err instanceof Error ? err.message : 'Unable to submit your request right now.'
      );
    } finally {
      setSupportBusy(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!order) return;
    setIsDownloadingPdf(true);
    setPdfError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');

      const isTranslated = activeEditionCode !== 'original';
      const pdfEndpoint = isTranslated
        ? `/api/reports/orders/${order.id}/pdf?lang=${encodeURIComponent(activeEditionCode)}`
        : `/api/reports/orders/${order.id}/pdf`;

      const res = await fetch(pdfEndpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const errMessage = body.error || 'Could not download PDF';
        if (body.code === 'PDF_SCRIPT_UNSUPPORTED' || isTranslated) {
          setPdfError(errMessage);
          return;
        }
        throw new Error(errMessage);
      }

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      const baseSlug = (reportMeta?.name || 'cosmic-council-analysis')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      a.download = isTranslated ? `${baseSlug}-${activeEditionCode}.pdf` : `${baseSlug}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);

      if (!isTranslated) {
        setOrder((prev) => (prev ? { ...prev, pdf_status: 'ready' } : prev));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'PDF download failed';
      setPdfError(message);
      setOrder((prev) => (prev ? { ...prev, pdf_status: 'failed' } : prev));
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleStartFollowupChat = async (prefillPrompt?: string): Promise<string | null> => {
    if (!order || startingChat) return null;
    const defaultConsultantForOrder = orderAuthor
      ? `companion:${orderAuthor.slug}`
      : order.astrology_mode === 'western'
      ? 'council:western_astrologer'
      : 'council:vedic_astrologer';

    // If continuing the already-linked default thread, open it straight away.
    if (order.linked_conversation_id && selectedConsultant === defaultConsultantForOrder) {
      if (prefillPrompt) {
        writeChatComposerDraft(order.linked_conversation_id, prefillPrompt);
      }
      navigate(`/app/chat/${order.linked_conversation_id}`);
      return order.linked_conversation_id;
    }

    setStartingChat(true);
    setChatError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');

      const allChoices = [...COUNCIL_CONSULTANTS, ...companions];
      const chosen = allChoices.find((c) => c.value === selectedConsultant);

      const payload = chosen
        ? chosen.kind === 'companion'
          ? { companionSlug: chosen.slug }
          : { expertSlug: chosen.slug }
        : selectedConsultant.startsWith('companion:')
        ? { companionSlug: selectedConsultant.slice('companion:'.length) }
        : { expertSlug: COUNCIL_CONSULTANTS[0].slug };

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

      const convId = String(data.conversation.id);
      if (!order.linked_conversation_id) {
        setOrder((prev) =>
          prev ? { ...prev, linked_conversation_id: convId } : prev
        );
      }
      if (prefillPrompt) {
        writeChatComposerDraft(convId, prefillPrompt);
      }

      navigate(`/app/chat/${convId}`);
      return convId;
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Could not open follow-up chat.');
      return null;
    } finally {
      setStartingChat(false);
    }
  };

  const handleDiscussChapter = async (chapter: DossierChapter) => {
    if (!order || discussingChapterId) return;
    setDiscussingChapterId(chapter.id);
    try {
      const prompt = buildChapterFollowupPrompt(
        reportMeta?.name || `${modeTag} Analysis`,
        chapter.title
      );
      await handleStartFollowupChat(prompt);
    } finally {
      setDiscussingChapterId(null);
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
  const consultationRef = resolveConsultationRef(order);
  const lifecycleView: CustomerLifecycleView =
    serverLifecycleView || buildCustomerLifecycleView(order, nowTickMs);
  const isCompletedView = lifecycleView.phase === 'completed';
  const isActiveProgressCard =
    lifecycleView.isActivelyRunning ||
    lifecycleView.phase === 'confirmed' ||
    lifecycleView.phase === 'awaiting_processing' ||
    lifecycleView.phase === 'recovery_pending';
  const isNonCompletedCard = !isCompletedView;
  const activeStageIdx =
    lifecycleView.stageIndex !== null ? lifecycleView.stageIndex : -1;
  const liveElapsedMs = (() => {
    if (serverElapsedMs !== null) {
      return Math.max(
        0,
        serverElapsedMs +
          (lifecycleView.isActivelyRunning ? Math.max(0, nowTickMs - etaFetchedAtMs) : 0)
      );
    }
    const startMs = Date.parse(order.queued_at || order.created_at);
    return Number.isFinite(startMs) ? Math.max(0, nowTickMs - startMs) : 0;
  })();
  const extendedBeyondThreshold =
    lifecycleView.isActivelyRunning &&
    (isExtendedProcessing ||
      Boolean(eta?.extendedThresholdMs && liveElapsedMs > eta.extendedThresholdMs));
  const pdfStatus = order.pdf_status ?? (order.pdf_url ? 'ready' : null);
  const isPdfPreparing =
    order.status === 'completed' &&
    (pdfStatus === 'pending' || pdfStatus === 'generating');
  const isPdfFailed = order.status === 'completed' && pdfStatus === 'failed';
  const canShowCancelAction = lifecycleView.canCancel;
  const canShowSupportReview =
    !order.refund_request_status &&
    (lifecycleView.canRequestSupportRefund ||
      lifecycleView.phase === 'awaiting_processing');

  const defaultConsultantForOrder = orderAuthor
    ? `companion:${orderAuthor.slug}`
    : order.astrology_mode === 'western'
    ? 'council:western_astrologer'
    : 'council:vedic_astrologer';
  const isSwitchingConsultant = Boolean(
    order.linked_conversation_id && selectedConsultant !== defaultConsultantForOrder
  );
  const coverArtwork = getDossierCoverArtwork({
    category: reportMeta?.category,
    reportName: reportMeta?.name,
    seed: order.id,
  });
  const preparedOnLabel = formatDossierPreparedDate(order.completed_at || order.created_at);

  return (
    <div
      className={`${
        isNonCompletedCard ? 'max-w-[680px] mx-auto' : 'max-w-[1160px] mx-auto'
      } space-y-5 sm:space-y-6 pb-16 min-w-0 overflow-x-clip`}
    >
      {/* Hairline Aged Brass reading progress bar */}
      {isCompletedView && order.final_markdown && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 z-40 h-[2px] bg-[#3D3830]/10 pointer-events-none"
        >
          <div
            className="h-full bg-[#B8965A] transition-[width] duration-150 ease-out"
            style={{ width: `${scrollProgressPct}%` }}
          />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <Link
          to="/app/reports"
          className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] transition-colors cc-focus-ring rounded-lg px-1 -ml-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Your Analyses</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <ConsultationRefBadge reference={consultationRef} label="Ref" />
          <span className="text-xs font-mono tabular-nums text-[#6E665B]">
            {modeTag} · {formatFixedUsd(order.credits_charged)}
          </span>
          {canInspectAdmin && (
            <button
              type="button"
              onClick={() => setInspectorOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D6A4F]/30 bg-[#2D6A4F]/10 px-2.5 py-1 text-[11.5px] font-semibold text-[#2D6A4F] hover:bg-[#2D6A4F]/16 transition-colors cursor-pointer cc-focus-ring"
              title="Open Admin Consultation Inspector"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Open Inspector</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline cancellation / support feedback banners */}
      {cancelSuccessMsg && (
        <div className="rounded-2xl border border-[#2D6A4F]/30 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F]">
          {cancelSuccessMsg}
        </div>
      )}
      {supportMessage && (
        <div className="rounded-2xl border border-[#2D6A4F]/30 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F]">
          {supportMessage}
        </div>
      )}

      {/* Batch sibling navigation strip when order belongs to a multi-consultation batch */}
      {batchSiblings.length > 1 && (
        <section
          aria-label="Consultations in this order"
          className="rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 px-4 py-3 space-y-2.5"
        >
          <p className="text-[11px] font-medium text-[#8B8275]">
            Consultations in this group ({batchSiblings.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {batchSiblings.map((sib) => {
              const isCurrent = sib.id === order.id;
              const statusText = formatSiblingStatus(sib.status);
              const sibRef = resolveConsultationRef(sib);
              return (
                <Link
                  key={sib.id}
                  to={`/app/reports/${sib.id}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`inline-flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                    isCurrent
                      ? 'border-[#B8965A]/60 bg-[#FDFBF7] text-[#3D3830] font-medium'
                      : 'border-[#3D3830]/10 bg-[#FDFBF7]/65 text-[#5C5449] hover:bg-[#FDFBF7] hover:text-[#3D3830]'
                  }`}
                >
                  <span className="truncate max-w-[200px]">{sib.product_name}</span>
                  <span className="font-mono text-[10.5px] text-[#6E665B]">{sibRef}</span>
                  <span className="text-[11px] tabular-nums text-[#8B8275]">
                    {statusText}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Warm Obsidian Confirmation & Authoritative 4-Stage Progress Card */}
      {isActiveProgressCard ? (
        <div className="space-y-4">
          <section
            aria-label="Consultation status and progress"
            className="rounded-[24px] border border-[#B8965A]/28 bg-gradient-to-br from-[#25221E] to-[#2F2B26] p-5 sm:p-8 text-[#F4EFE6] shadow-[inset_0_1px_0_rgba(244,239,230,0.10),0_18px_40px_-14px_rgba(37,34,30,0.45)] space-y-6"
          >
            <div className="flex flex-col items-center text-center space-y-3.5">
              <div className="relative flex h-16 w-16 items-center justify-center" aria-hidden="true">
                <span className="absolute inset-0 rounded-full border border-[#B8965A]/25" />
                <span className="absolute inset-1.5 rounded-full border border-[#B8965A]/45" />
                <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#B8965A]/18 border border-[#B8965A]/75 text-[#DFC592]">
                  {lifecycleView.isActivelyRunning ? (
                    <Check className="h-5 w-5" strokeWidth={2.5} />
                  ) : (
                    <Clock className="h-5 w-5" strokeWidth={2.2} />
                  )}
                </span>
              </div>

              <div className="space-y-1.5 max-w-lg">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8965A]">
                  {lifecycleView.shortLabel}
                </p>
                <h1 className="font-cc-display text-2xl sm:text-[32px] font-bold tracking-[-0.025em] text-[#F4EFE6] leading-tight text-balance">
                  {lifecycleView.label}
                </h1>
                <p className="text-[15px] sm:text-base font-semibold text-[#F4EFE6]/92 pt-1 break-words">
                  {reportMeta?.name || `${modeTag} Analysis`}
                </p>
                <p className="text-xs text-[#C8C0B4]">
                  {profile ? profile.name : 'Your chart'}
                  {partnerProfile ? ` + ${partnerProfile.name}` : ''}
                  {` · ${modeTag}`}
                </p>
                {orderAuthor && (
                  <div className="pt-1 flex justify-center">
                    <AuthorAttributionChip
                      author={orderAuthor}
                      onSelect={handleOpenOrderAuthor}
                      variant="inline"
                      tone="dark"
                    />
                  </div>
                )}
                <div className="pt-1 flex justify-center">
                  <ConsultationRefBadge reference={consultationRef} label="Reference" variant="dark" compact />
                </div>
              </div>
            </div>

            {/* Stage header + 4 segmented brass progress lines (only animate when lease is genuinely active) */}
            <div className="space-y-3 pt-4 border-t border-[#F4EFE6]/12">
              <div className="flex items-center justify-between gap-3 text-xs sm:text-[13px]">
                <span className="font-semibold text-[#F4EFE6]">
                  {lifecycleView.isActivelyRunning
                    ? 'Your analysis is underway'
                    : 'Waiting for processing to start'}
                </span>
                <span
                  aria-live="polite"
                  className="font-mono tabular-nums font-bold text-[#DFC592] shrink-0"
                >
                  {activeStageIdx >= 0 ? `Stage ${activeStageIdx + 1} of 4` : 'Queued'}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2" aria-hidden="true">
                {PROGRESS_STAGES.map((st, idx) => {
                  const isDone = activeStageIdx >= 0 && idx < activeStageIdx;
                  const isActive =
                    lifecycleView.isActivelyRunning && idx === activeStageIdx;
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
                const isDone = activeStageIdx >= 0 && idx < activeStageIdx;
                const isActive =
                  lifecycleView.isActivelyRunning && idx === activeStageIdx;
                const isLast = idx === PROGRESS_STAGES.length - 1;
                return (
                  <li key={stage.title} className="relative flex gap-3.5 pb-5 last:pb-0">
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={`absolute left-[13px] top-7 bottom-0 w-px ${
                          isDone ? 'bg-[#B8965A]/65' : 'bg-[#F4EFE6]/14'
                        }`}
                      />
                    )}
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
                      ) : isActive && lifecycleView.showIndeterminateAnimation ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-[#F4EFE6]/25" />
                      )}
                    </span>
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

            {/* Footer ETA & truthful status description */}
            <div className="rounded-[18px] border border-[#F4EFE6]/12 bg-[#1E1B17]/70 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <Clock className="h-4 w-4 text-[#B8965A] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-bold text-[#F4EFE6]">
                      {lifecycleView.isActivelyRunning ? 'Estimated completion' : 'Current status'}
                    </p>
                    {!lifecycleView.isActivelyRunning ? (
                      <p className="text-xs text-[#DFC592] leading-relaxed">
                        {lifecycleView.description}
                      </p>
                    ) : extendedBeyondThreshold ? (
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
                {lifecycleView.isActivelyRunning && (
                  <div className="sm:text-right shrink-0 pl-6 sm:pl-0">
                    <p className="text-[11px] text-[#C8C0B4]/80">Elapsed</p>
                    <p className="font-mono tabular-nums text-xs font-bold text-[#F4EFE6]">
                      {formatElapsedDuration(liveElapsedMs)}
                    </p>
                  </div>
                )}
              </div>

              <p className="pt-2.5 border-t border-[#F4EFE6]/10 text-xs text-[#C8C0B4] leading-relaxed">
                You don&apos;t need to keep this page open. Your consultation will be saved to Your Analyses.
                {notificationAvailable && lifecycleView.isActivelyRunning
                  ? ' We will also notify you by email when it is ready.'
                  : ''}
              </p>
            </div>
          </section>

          {/* Actions: cancel (when eligible), support review, history */}
          {canShowCancelAction && (
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FFFFFF] p-4 space-y-3">
              {!cancelConfirmOpen ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[#5C5449]">
                    Changed your mind before processing begins? You can cancel for a full wallet refund.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCancelConfirmOpen(true)}
                    className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#7A3E36]/30 bg-[#7A3E36]/6 px-3.5 py-2 text-xs font-semibold text-[#7A3E36] hover:bg-[#7A3E36]/12 cursor-pointer cc-focus-ring"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Cancel &amp; refund</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#3D3830]">
                    Cancel {consultationRef} and refund {formatFixedUsd(order.credits_charged)} to your wallet?
                  </p>
                  {cancelError && <p className="text-xs text-[#7A3E36]">{cancelError}</p>}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={cancelBusy}
                      onClick={() => void handleCancelOrder()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#7A3E36] px-4 py-2 text-xs font-bold text-[#FAF7F2] hover:bg-[#64322B] disabled:opacity-55 cursor-pointer"
                    >
                      {cancelBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>Confirm cancellation</span>
                    </button>
                    <button
                      type="button"
                      disabled={cancelBusy}
                      onClick={() => setCancelConfirmOpen(false)}
                      className="rounded-xl border border-[#3D3830]/16 px-4 py-2 text-xs font-semibold text-[#5C5449] hover:bg-[#FAF7F2] cursor-pointer"
                    >
                      Keep consultation
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <Link
            to="/app/reports?tab=history"
            className="w-full min-h-[48px] rounded-[14px] border border-[rgba(61,56,48,0.16)] bg-[#FFFFFF] hover:bg-[#FDFBF7] px-5 inline-flex items-center justify-center gap-2 text-sm font-bold text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(61,56,48,0.06)] cc-focus-ring transition-colors"
          >
            <span>View Your Analyses</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : !isCompletedView ? (
        /* Paused / Interrupted / Failed / Cancelled / Refunded Honest Status Card — zero active spinners */
        <div className="space-y-4">
          <section
            aria-label={lifecycleView.label}
            className="rounded-[24px] border border-[#7A3E36]/40 bg-gradient-to-br from-[#25221E] to-[#2F2B26] p-5 sm:p-8 text-[#F4EFE6] shadow-[inset_0_1px_0_rgba(244,239,230,0.10),0_18px_40px_-14px_rgba(37,34,30,0.45)] space-y-5"
          >
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#DFC592]/35 bg-[#F4EFE6]/8 text-[#DFC592]">
                {lifecycleView.phase === 'refunded' ? (
                  <Check className="h-6 w-6 text-[#A3D9B1]" aria-hidden="true" />
                ) : lifecycleView.phase === 'cancelled' ? (
                  <XCircle className="h-6 w-6 text-[#C8C0B4]" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-6 w-6 text-[#E8A59D]" aria-hidden="true" />
                )}
              </div>
              <div className="space-y-1.5 max-w-md">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#DFC592]">
                  {lifecycleView.shortLabel}
                </p>
                <h1 className="font-cc-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#F4EFE6]">
                  {lifecycleView.label}
                </h1>
                <p className="text-sm text-[#C8C0B4] leading-relaxed">
                  {reportMeta?.name || `${modeTag} Analysis`}
                </p>
                {orderAuthor && (
                  <div className="pt-1 flex justify-center">
                    <AuthorAttributionChip
                      author={orderAuthor}
                      onSelect={handleOpenOrderAuthor}
                      variant="inline"
                      tone="dark"
                    />
                  </div>
                )}
                <div className="pt-1 flex justify-center">
                  <ConsultationRefBadge reference={consultationRef} label="Reference" variant="dark" compact />
                </div>
              </div>
            </div>

            <div className="rounded-[16px] border border-[#F4EFE6]/12 bg-[#1E1B17]/65 p-4 text-xs sm:text-[13px] text-[#F4EFE6]/90 leading-relaxed space-y-2">
              <p>{lifecycleView.description}</p>
              {order.refund_request_status && (
                <p className="text-[#DFC592] text-xs font-medium pt-1">
                  Support review status: {order.refund_request_status.replace(/_/g, ' ')}
                </p>
              )}
            </div>
          </section>

          {canShowCancelAction && (
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FFFFFF] p-4 space-y-3">
              {!cancelConfirmOpen ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[#5C5449]">
                    You can cancel this paused consultation for a full refund of {formatFixedUsd(order.credits_charged)}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCancelConfirmOpen(true)}
                    className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#7A3E36] px-4 py-2 text-xs font-bold text-[#FAF7F2] hover:bg-[#64322B] cursor-pointer cc-focus-ring"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Cancel &amp; refund</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#3D3830]">
                    Confirm cancellation and refund for {consultationRef}?
                  </p>
                  {cancelError && <p className="text-xs text-[#7A3E36]">{cancelError}</p>}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={cancelBusy}
                      onClick={() => void handleCancelOrder()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#7A3E36] px-4 py-2 text-xs font-bold text-[#FAF7F2] disabled:opacity-55 cursor-pointer"
                    >
                      {cancelBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>Confirm cancellation</span>
                    </button>
                    <button
                      type="button"
                      disabled={cancelBusy}
                      onClick={() => setCancelConfirmOpen(false)}
                      className="rounded-xl border border-[#3D3830]/16 px-4 py-2 text-xs font-semibold text-[#5C5449] cursor-pointer"
                    >
                      Keep waiting
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {canShowSupportReview && (
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FFFFFF] p-4 space-y-3">
              {!supportOpen ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[#5C5449]">
                    Need help resolving this consultation or requesting a manual refund review?
                  </p>
                  <button
                    type="button"
                    onClick={() => setSupportOpen(true)}
                    className="shrink-0 rounded-xl border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer cc-focus-ring"
                  >
                    Request support review
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-[#3D3830]">
                    Note for support regarding {consultationRef}
                  </label>
                  <textarea
                    rows={3}
                    value={supportReason}
                    onChange={(e) => setSupportReason(e.target.value)}
                    placeholder="Share what happened or how you would like us to help…"
                    className="w-full rounded-xl border border-[#3D3830]/16 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] focus:outline-none focus:border-[#8B7355]"
                  />
                  {supportError && <p className="text-xs text-[#7A3E36]">{supportError}</p>}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={supportBusy}
                      onClick={() => void handleSubmitSupportReview()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] px-4 py-2 text-xs font-bold text-[#FAF7F2] disabled:opacity-55 cursor-pointer"
                    >
                      {supportBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>Submit request</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSupportOpen(false)}
                      className="rounded-xl border border-[#3D3830]/16 px-4 py-2 text-xs font-semibold text-[#5C5449] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <Link
            to="/app/reports?tab=history"
            className="w-full min-h-[48px] rounded-[14px] border border-[rgba(61,56,48,0.16)] bg-[#FFFFFF] hover:bg-[#FDFBF7] px-5 inline-flex items-center justify-center gap-2 text-sm font-bold text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(61,56,48,0.06)] cc-focus-ring transition-colors"
          >
            <span>View Your Analyses</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        /* Completed Atmospheric Warm Obsidian Publication Cover Header */
        <section className="relative overflow-hidden rounded-[24px] sm:rounded-[28px] border border-[#B8965A]/22 bg-gradient-to-br from-[#25221E] via-[#2A2621] to-[#2F2B26] px-6 py-7 sm:px-9 sm:py-10 text-[#F4EFE6] shadow-[inset_0_1px_0_rgba(244,239,230,0.08),0_20px_48px_-24px_rgba(37,34,30,0.55)]">
          {/* Subtle desaturated Life Portrait artwork confined to rightmost 35–45% */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-y-0 right-0 w-[44%] sm:w-[42%] overflow-hidden"
          >
            <img
              src={coverArtwork.url}
              alt=""
              loading="eager"
              decoding="async"
              className="h-full w-full object-cover object-center grayscale contrast-[1.08] sepia-[0.44] brightness-[0.62] opacity-55"
            />
            {/* Warm umber/sepia tint + faint golden glow */}
            <div className="absolute inset-0 bg-[#3B2E1E]/42 mix-blend-multiply" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_38%,rgba(184,150,90,0.22),transparent_62%)]" />
            {/* Seamless horizontal fade from solid Warm Obsidian on left into artwork on right */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#25221E] via-[#25221E]/72 to-[#25221E]/18" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#25221E]/55 via-transparent to-[#25221E]/35" />
          </div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="min-w-0 max-w-2xl space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D2B47C]">
                {reportMeta?.category || 'Signature Dossier'}
                {profile ? ` · ${modeTag}` : ''}
              </p>
              <h1 className="font-cc-recoleta text-[30px] sm:text-[38px] lg:text-[42px] font-medium tracking-[-0.015em] text-[#F4EFE6] leading-[1.12] text-balance">
                {reportMeta?.name || `${modeTag} Analysis`}
              </h1>
              {orderAuthor && (
                <div className="pt-0.5">
                  <AuthorAttributionChip
                    author={orderAuthor}
                    onSelect={handleOpenOrderAuthor}
                    variant="inline"
                    tone="dark"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[12.5px] text-[#D8CFC0]/90">
                {profile && (
                  <span>
                    Prepared for <strong className="font-semibold text-[#F4EFE6]">{profile.name}</strong>
                    {partnerProfile ? ` & ${partnerProfile.name}` : ''}
                  </span>
                )}
                {preparedOnLabel && (
                  <span className="text-[#C8C0B4]">
                    Prepared on {preparedOnLabel}
                  </span>
                )}
                <ConsultationRefBadge reference={consultationRef} label="Ref" variant="dark" compact />
              </div>

              {profile && (
                <p className="text-[11.5px] text-[#C8C0B4]/75">
                  {profile.birth_date} · {profile.birth_time} · {profile.birth_city}, {profile.birth_country}
                  {partnerProfile
                    ? `  |  ${partnerProfile.name}: ${partnerProfile.birth_date} · ${partnerProfile.birth_time}`
                    : ''}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={savingToNotes}
                onClick={() => void handleSaveToNotes()}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium cc-control-transition cc-btn-press cursor-pointer disabled:opacity-55 ${
                  savedToNotes
                    ? 'border-[#B8965A]/60 bg-[#B8965A]/20 text-[#F4EFE6]'
                    : 'border-[#F4EFE6]/22 bg-[#25221E]/55 text-[#F4EFE6] hover:bg-[#F4EFE6]/14'
                }`}
              >
                {savedToNotes ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#D2B47C]" />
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
                className="inline-flex items-center gap-2 rounded-full border border-[#B8965A]/45 bg-[#B8965A]/14 px-4 py-2 text-xs font-medium text-[#F4EFE6] hover:bg-[#B8965A]/24 transition-colors disabled:opacity-55 cursor-pointer"
              >
                {isDownloadingPdf || isPdfPreparing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D2B47C]" />
                ) : isPdfFailed ? (
                  <RefreshCw className="h-3.5 w-3.5" />
                ) : (
                  <Download className="h-3.5 w-3.5 text-[#D2B47C]" />
                )}
                <span>
                  {isDownloadingPdf
                    ? 'Downloading…'
                    : isPdfFailed
                    ? 'Retry PDF'
                    : isPdfPreparing
                    ? 'Preparing PDF…'
                    : 'Download PDF'}
                </span>
              </button>
            </div>
          </div>

          {(pdfError || isPdfFailed) && (
            <p className="relative z-10 mt-4 text-xs text-[#E7DDD0]/85 border-t border-[#F4EFE6]/12 pt-3">
              {pdfError
                ? `${pdfError} Your web edition is complete below — you can retry the PDF download anytime.`
                : 'PDF preparation hit a brief snag. Your full web edition is ready below, and you can retry anytime.'}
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
        <section className="max-w-[820px] mx-auto rounded-2xl bg-[#F4EFE6]/75 border border-[#3D3830]/10 px-5 py-4 sm:px-6 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
            Your question
          </p>
          <p className="text-[14.5px] text-[#3D3830] leading-relaxed whitespace-pre-wrap">
            {order.user_questions}
          </p>
        </section>
      )}

      {/* Completed Signature Dossier Reading Experience */}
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
          { value: 'original', label: 'English', hint: 'Original · PDF available' },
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
        const isViewingTranslation = Boolean(activeTranslationText);
        const activeMeta = isViewingTranslation
          ? resolveLanguageMeta(activeEditionCode)
          : null;
        const typography = getContentTypographyProps(
          isViewingTranslation ? activeEditionCode : 'en'
        );

        return (
          <div className="space-y-5">
            {/* Compact Sticky Reading Toolbar (replaces oversized translation strip) */}
            <div className="sticky top-0 z-30 -mx-1 px-1 sm:mx-0 sm:px-0 py-2 bg-[#FAF7F2]/92 backdrop-blur-md border-b border-[#3D3830]/12">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Left cluster: Index + View toggle */}
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  {dossierIndex.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== 'undefined' && window.innerWidth >= 1280) {
                          setDesktopIndexOpen((prev) => !prev);
                        } else {
                          setMobileIndexOpen(true);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/14 bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer cc-focus-ring shrink-0"
                    >
                      <List className="h-3.5 w-3.5 text-[#8B7355]" aria-hidden="true" />
                      <span>Index</span>
                    </button>
                  )}

                  {hasTwoLayerContent && (
                    <div
                      role="group"
                      aria-label="Reading depth"
                      className="inline-flex items-center rounded-xl border border-[#3D3830]/12 bg-[#EFEAE0] p-0.5 shrink-0"
                    >
                      <button
                        type="button"
                        aria-pressed={viewMode === 'full'}
                        onClick={() => handleChangeViewMode('full')}
                        className={`rounded-[10px] px-2.5 sm:px-3 py-1 text-[11.5px] transition-all cursor-pointer cc-focus-ring whitespace-nowrap ${
                          viewMode === 'full'
                            ? 'bg-[#FFFFFF] text-[#3D3830] font-bold shadow-[0_1px_2px_rgba(61,56,48,0.1)]'
                            : 'text-[#5C5449] font-semibold hover:text-[#3D3830]'
                        }`}
                      >
                        Full dossier
                      </button>
                      <button
                        type="button"
                        aria-pressed={viewMode === 'personal'}
                        onClick={() => handleChangeViewMode('personal')}
                        className={`rounded-[10px] px-2.5 sm:px-3 py-1 text-[11.5px] transition-all cursor-pointer cc-focus-ring whitespace-nowrap ${
                          viewMode === 'personal'
                            ? 'bg-[#FFFFFF] text-[#3D3830] font-bold shadow-[0_1px_2px_rgba(61,56,48,0.1)]'
                            : 'text-[#5C5449] font-semibold hover:text-[#3D3830]'
                        }`}
                      >
                        Personal reading
                      </button>
                    </div>
                  )}
                </div>

                {/* Right cluster: Language + Aa size + PDF */}
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-[138px] max-w-[190px] sm:w-[175px]">
                    {translatingLangName ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B8965A] shrink-0" />
                    ) : (
                      <Languages className="h-3.5 w-3.5 text-[#8B7355] shrink-0 hidden sm:inline" aria-hidden="true" />
                    )}
                    <CustomSelect
                      value={activeEditionCode}
                      onChange={(val) => void handleSelectReaderLanguage(val)}
                      ariaLabel="Reading language"
                      size="sm"
                      surface="elevated"
                      searchable
                      searchPlaceholder="Search language…"
                      disabled={Boolean(translatingLangName)}
                      className="w-full"
                      options={languageOptions}
                    />
                  </div>

                  {/* Aa Reading size selector */}
                  <div
                    role="group"
                    aria-label="Reading text size"
                    className="inline-flex items-center rounded-xl border border-[#3D3830]/12 bg-[#EFEAE0] p-0.5 shrink-0"
                    title="Reading text size"
                  >
                    {(
                      [
                        { value: 'sm', label: 'A−', title: 'Compact text' },
                        { value: 'base', label: 'Aa', title: 'Normal text' },
                        { value: 'lg', label: 'A+', title: 'Large text' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        title={opt.title}
                        aria-label={opt.title}
                        aria-pressed={readingFontSize === opt.value}
                        onClick={() => handleChangeReadingFontSize(opt.value)}
                        className={`rounded-[9px] px-2 py-1 text-[11.5px] transition-all cursor-pointer cc-focus-ring ${
                          readingFontSize === opt.value
                            ? 'bg-[#FFFFFF] text-[#3D3830] font-bold shadow-[0_1px_2px_rgba(61,56,48,0.1)]'
                            : 'text-[#5C5449] font-semibold hover:text-[#3D3830]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={isDownloadingPdf}
                    onClick={() => void handleDownloadPdf()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/14 bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#F1ECE3] transition-colors disabled:opacity-55 cursor-pointer cc-focus-ring shrink-0"
                    title="Download PDF edition"
                  >
                    {isDownloadingPdf || isPdfPreparing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B7355]" />
                    ) : (
                      <Download className="h-3.5 w-3.5 text-[#8B7355]" aria-hidden="true" />
                    )}
                    <span>PDF</span>
                  </button>
                </div>
              </div>

              {(translatingLangName || isViewingTranslation) && (
                <p className="mt-1.5 text-[11px] text-[#6E665B]">
                  {translatingLangName
                    ? `Preparing ${translatingLangName} edition…`
                    : `Viewing ${activeMeta?.englishName || activeEditionCode} web edition · PDF download supports Latin-script editions.`}
                </p>
              )}
            </div>

            {translationError && (
              <div className="max-w-[820px] mx-auto rounded-2xl bg-[#7A3E36]/10 border border-[#7A3E36]/20 px-4 py-2.5 text-xs text-[#7A3E36]">
                {translationError}
              </div>
            )}

            {/* Mobile / Tablet Slide-Over Index Sheet */}
            {mobileIndexOpen && dossierIndex.length > 0 && (
              <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#25221E]/45 backdrop-blur-[2px] p-0 sm:p-4 xl:hidden">
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Dossier Index"
                  className="w-full sm:max-w-md max-h-[78vh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#3D3830]/14 bg-[#FAF7F2] shadow-2xl overflow-hidden"
                >
                  <div className="flex items-center justify-between px-5 py-4 border-b border-[#3D3830]/10">
                    <p className="font-cc-recoleta text-xl font-medium text-[#3D3830]">Index</p>
                    <button
                      type="button"
                      onClick={() => setMobileIndexOpen(false)}
                      aria-label="Close Index"
                      className="rounded-lg p-1.5 text-[#5C5449] hover:bg-[#EFEAE0] cursor-pointer cc-focus-ring"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <nav className="overflow-y-auto p-3 space-y-1">
                    {dossierIndex.map((entry) => {
                      const isActive = activeChapterId === entry.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => scrollToChapter(entry.id)}
                          className={`w-full text-left rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer cc-focus-ring ${
                            isActive
                              ? 'bg-[#EFEAE0] text-[#3D3830]'
                              : 'text-[#5C5449] hover:bg-[#F4EFE6] hover:text-[#3D3830]'
                          }`}
                        >
                          <div className="flex items-baseline gap-2.5">
                            {entry.number && (
                              <span className="font-mono text-[11px] tabular-nums text-[#8B7355] shrink-0">
                                {entry.number}
                              </span>
                            )}
                            <span className={`text-[13.5px] leading-snug ${isActive ? 'font-bold' : 'font-medium'}`}>
                              {entry.title}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </nav>
                </div>
              </div>
            )}

            {/* Main Reading Layout: Discreet Desktop Index Rail + Centered 820px Publication Column */}
            <div ref={readerContainerRef} className="flex items-start gap-8 pt-2">
              {desktopIndexOpen && dossierIndex.length > 0 && (
                <aside
                  aria-label="Dossier Index"
                  className="hidden xl:block w-56 shrink-0 sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355] mb-3 px-2">
                    Index
                  </p>
                  <nav className="space-y-1 border-l border-[#3D3830]/10">
                    {dossierIndex.map((entry) => {
                      const isActive = activeChapterId === entry.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => scrollToChapter(entry.id)}
                          className={`w-full text-left pl-3 pr-2 py-1.5 -ml-px border-l-2 transition-colors cursor-pointer cc-focus-ring ${
                            isActive
                              ? 'border-[#B8965A] text-[#3D3830] font-semibold'
                              : 'border-transparent text-[#6E665B] hover:text-[#3D3830] hover:border-[#3D3830]/25'
                          }`}
                        >
                          <div className="flex items-baseline gap-2">
                            {entry.number && (
                              <span className="font-mono text-[10.5px] tabular-nums text-[#8B7355] shrink-0">
                                {entry.number}
                              </span>
                            )}
                            <span className="text-[12.5px] leading-snug line-clamp-2">
                              {entry.title}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </nav>
                </aside>
              )}

              <div className="flex-1 min-w-0 max-w-[820px] mx-auto space-y-10">
                <SignatureDossierReader
                  parsed={parsedDossier}
                  reportTitle={reportMeta?.name || `${modeTag} Analysis`}
                  viewMode={hasTwoLayerContent ? viewMode : 'full'}
                  fontSize={readingFontSize}
                  dir={typography.dir}
                  lang={typography.lang}
                  fontFamily={typography.fontFamily}
                  onDiscussChapter={handleDiscussChapter}
                  discussingChapterId={discussingChapterId}
                />

                {/* Single-Row Continue Your Consultation Follow-Up Card (zero duplicate buttons) */}
                <section
                  aria-label="Continue your consultation"
                  className="rounded-[24px] border border-[#3D3830]/12 bg-[#F4EFE6]/85 px-5 py-5 sm:px-7 sm:py-6 space-y-3"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="min-w-0 space-y-0.5">
                      <h2 className="font-cc-recoleta text-[22px] sm:text-[24px] font-medium text-[#3D3830] leading-tight">
                        Continue your consultation
                      </h2>
                      <p className="text-[13.5px] text-[#5C5449]">
                        Explore your report in greater depth.{' '}
                        <span className="text-[12px] text-[#6E665B]">
                          Follow-up messages use standard chat credits.
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 lg:min-w-[380px]">
                      <div className="flex-1 min-w-0 sm:min-w-[200px]">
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
                        className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-colors disabled:opacity-55 cursor-pointer shrink-0 whitespace-nowrap cc-focus-ring ${
                          isSwitchingConsultant
                            ? 'border border-[#3D3830]/20 bg-[#FDFBF7] text-[#3D3830] hover:bg-[#FAF7F2]'
                            : 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
                        }`}
                      >
                        {startingChat ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {startingChat
                            ? 'Opening…'
                            : isSwitchingConsultant
                            ? 'Ask this consultant'
                            : 'Continue conversation'}
                        </span>
                        {!startingChat && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                      </button>
                    </div>
                  </div>

                  {chatError && (
                    <p className="text-xs text-[#7A3E36]">{chatError}</p>
                  )}
                </section>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Admin-only Direct Consultation Inspector Modal (never rendered for standard customers) */}
      {canInspectAdmin && inspectorOpen && order && (
        <ReportOrderInspectorView
          orderId={order.id}
          getAccessToken={getAccessToken}
          onClose={() => setInspectorOpen(false)}
        />
      )}
      <CompanionProfileSheet
        companion={activeAuthorCard}
        isOpen={Boolean(activeAuthorCard)}
        onClose={() => setActiveAuthorCard(null)}
        onStartChat={handleStartAuthorChatFromProfile}
      />
    </div>
  );
};

export default ReportOrderDetail;
