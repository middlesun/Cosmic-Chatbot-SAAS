import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import { useAuth } from '../app/AuthContext';
import { deriveCurrencyEquivalent } from '../../lib/instantClaritySchema';
import type {
  CommercialMatchSuggestionDTO,
  ConsultationTrayItem,
  InstantClarityCatalogResponse,
  InstantClarityProductDTO,
  InstantClarityTopicDTO,
  SimpleProfileOption,
} from './types';

const DRAFT_STORAGE_KEY = 'cc_instant_clarity_draft_v1';
const PREVIEW_DRAFT_STORAGE_KEY = 'cc_instant_clarity_preview_draft_v1';
const SESSION_STORAGE_KEY = 'cc_instant_clarity_session_id';

const PREVIEW_SAMPLE_PROFILES: SimpleProfileOption[] = [
  {
    id: 'preview-profile-primary',
    name: 'Aarav Sharma',
    short_name: 'Aarav',
    is_default: true,
    is_activated: true,
    birth_date: '1994-08-19',
    birth_city: 'Mumbai',
    birth_country: 'India',
  },
  {
    id: 'preview-profile-partner',
    name: 'Meera Nair',
    short_name: 'Meera',
    is_default: false,
    is_activated: true,
    birth_date: '1996-03-11',
    birth_city: 'Bengaluru',
    birth_country: 'India',
  },
];

interface SavedDraftState {
  stage: 'explore' | 'personalise';
  activeTopicSlug: string | null;
  activeProductSlug: string | null;
  customMode: boolean;
  customQuestionText: string;
  contextText: string;
  tray: ConsultationTrayItem[];
}

export interface UniversalConsultationFormProps {
  initialTopicSlug?: string | null;
  initialProductSlug?: string | null;
  embedded?: boolean;
  previewMode?: boolean;
  fallbackToPreviewSamples?: boolean;
  catalogOverride?: InstantClarityCatalogResponse | null;
  onOrderCreated?: (result: {
    batchId: string | null;
    orders: Array<{ id: string }>;
    totalCreditsCharged: number;
  }) => void;
  onSelectionChange?: (topicSlug: string | null, productSlug: string | null) => void;
}

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `ic_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return `ic_${Date.now().toString(36)}`;
  }
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ic_ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function readDraft(storageKey = DRAFT_STORAGE_KEY): SavedDraftState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedDraftState>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      stage: parsed.stage === 'personalise' ? 'personalise' : 'explore',
      activeTopicSlug: typeof parsed.activeTopicSlug === 'string' ? parsed.activeTopicSlug : null,
      activeProductSlug: typeof parsed.activeProductSlug === 'string' ? parsed.activeProductSlug : null,
      customMode: parsed.customMode === true,
      customQuestionText: typeof parsed.customQuestionText === 'string' ? parsed.customQuestionText : '',
      contextText: typeof parsed.contextText === 'string' ? parsed.contextText : '',
      tray: Array.isArray(parsed.tray) ? parsed.tray : [],
    };
  } catch {
    return null;
  }
}

function writeDraft(draft: SavedDraftState, storageKey = DRAFT_STORAGE_KEY): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(draft));
  } catch {
    // Ignore storage quota issues
  }
}

function clearDraft(storageKey = DRAFT_STORAGE_KEY): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(storageKey);
  } catch {
    // ignore
  }
}

function safeArtworkUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) return trimmed;
  return null;
}

function formatProfileLabel(p: SimpleProfileOption): string {
  const short = p.short_name?.trim();
  if (p.is_default) {
    return short ? `You (${short})` : `You — ${p.name}`;
  }
  return short && short.toLowerCase() !== p.name.toLowerCase() ? `${short} — ${p.name}` : p.name;
}

function buildTrayItemFromProduct(
  product: InstantClarityProductDTO,
  contextText: string
): ConsultationTrayItem {
  return {
    localId: generateIdempotencyKey(),
    productSlug: product.slug,
    productId: product.id,
    name: product.name,
    topicName: product.topicName,
    customerQuestion: product.customerQuestion || product.name,
    priceCredits: product.priceCredits,
    requiresSynastry: product.requiresSynastry,
    userContext: contextText,
    intakeAnswers: {},
    partnerProfileId: '',
  };
}

const UniversalConsultationForm: React.FC<UniversalConsultationFormProps> = ({
  initialTopicSlug = null,
  initialProductSlug = null,
  embedded = false,
  previewMode = false,
  fallbackToPreviewSamples = false,
  catalogOverride = null,
  onOrderCreated,
  onSelectionChange,
}) => {
  const navigate = useNavigate();
  const { session, appUser, isPreviewMode, getAccessToken, refreshUser } = useAuth();
  const isAuthenticated = Boolean(session && !isPreviewMode);
  const [usingFallbackSamples, setUsingFallbackSamples] = useState(false);
  const effectivePreviewMode = previewMode || usingFallbackSamples;
  const canPersonaliseDirectly = effectivePreviewMode || isAuthenticated;
  const draftStorageKey = previewMode ? PREVIEW_DRAFT_STORAGE_KEY : DRAFT_STORAGE_KEY;

  const sessionIdRef = useRef<string>(getOrCreateSessionId());
  const draftLoadedRef = useRef(false);
  const initialDraft = useMemo(() => readDraft(draftStorageKey), [draftStorageKey]);

  // Catalog state (public, zero auth required!)
  const [catalog, setCatalog] = useState<InstantClarityCatalogResponse | null>(catalogOverride);
  const [loadingCatalog, setLoadingCatalog] = useState(!catalogOverride);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);

  // Stage & selection state
  const [stage, setStage] = useState<'explore' | 'personalise'>(() => {
    if (initialDraft?.stage === 'personalise' && canPersonaliseDirectly) return 'personalise';
    return 'explore';
  });
  const [activeTopicSlug, setActiveTopicSlug] = useState<string | null>(
    initialTopicSlug || initialDraft?.activeTopicSlug || null
  );
  const [activeProductSlug, setActiveProductSlug] = useState<string | null>(
    initialProductSlug || initialDraft?.activeProductSlug || null
  );
  const [customMode, setCustomMode] = useState<boolean>(
    !initialProductSlug && Boolean(initialDraft?.customMode)
  );
  const [showAllQuestions, setShowAllQuestions] = useState(false);
  const [salesExpanded, setSalesExpanded] = useState(false);
  const [artworkFailed, setArtworkFailed] = useState(false);

  // Layer 4 context + custom question matcher
  const [contextText, setContextText] = useState<string>(initialDraft?.contextText || '');
  const [customQuestionText, setCustomQuestionText] = useState<string>(
    initialDraft?.customQuestionText || ''
  );
  const [matchSuggestions, setMatchSuggestions] = useState<CommercialMatchSuggestionDTO[]>([]);
  const [matchPolicyNote, setMatchPolicyNote] = useState<string>(
    'No credits are charged until your investigative scope and price are confirmed.'
  );
  const [matching, setMatching] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);

  // Complementary suggestion (from context text)
  const [contextComplementary, setContextComplementary] = useState<{
    suggestion: CommercialMatchSuggestionDTO;
    matchedTheme: string | null;
  } | null>(null);

  // Multi-consultation tray
  const [tray, setTray] = useState<ConsultationTrayItem[]>(initialDraft?.tray || []);
  const [trayExpanded, setTrayExpanded] = useState(false);

  // Stage 2 personalisation state (loaded ONLY when authenticated!)
  const [profiles, setProfiles] = useState<SimpleProfileOption[]>([]);
  const [profilesLoading, setProfilesLoading] = useState(false);
  const [primaryProfileId, setPrimaryProfileId] = useState<string>('');
  const [astrologyMode, setAstrologyMode] = useState<'vedic' | 'western'>(
    appUser?.default_astrology_mode === 'western' ? 'western' : 'vedic'
  );
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateIdempotencyKey());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [insufficientCredits, setInsufficientCredits] = useState<{
    required?: number;
    available?: number;
  } | null>(null);

  const trackEvent = useCallback(
    (
      eventName:
        | 'topic_clicked'
        | 'question_previewed'
        | 'sales_expanded'
        | 'personalise_started'
        | 'abandoned_step'
        | 'purchased',
      payload?: {
        topicSlug?: string | null;
        productSlug?: string | null;
        stepName?: string | null;
        metadata?: Record<string, string | number | boolean | null>;
      }
    ) => {
      if (effectivePreviewMode) return;
      // Strictly privacy-safe: never send raw context text or birth details!
      const body = {
        session_id: sessionIdRef.current,
        event_name: eventName,
        topic_slug: payload?.topicSlug || null,
        product_slug: payload?.productSlug || null,
        step_name: payload?.stepName || null,
        metadata_json: payload?.metadata || {},
      };
      void (async () => {
        try {
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (isAuthenticated) {
            const token = await getAccessToken();
            if (token) headers.Authorization = `Bearer ${token}`;
          }
          await fetch('/api/instant-clarity/events', {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
          });
        } catch {
          // non-blocking analytics
        }
      })();
    },
    [effectivePreviewMode, isAuthenticated, getAccessToken]
  );

  // Load catalog — falls back cleanly to sample preview reports in dashboard Reports when DB is unseeded
  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      setCatalogError(null);
      try {
        let data: InstantClarityCatalogResponse | null = null;
        let fellBack = false;
        if (catalogOverride) {
          data = catalogOverride;
          setLoadingCatalog(false);
        } else {
          setLoadingCatalog(true);
          if (previewMode) {
            const res = await fetch('/api/instant-clarity/preview-samples');
            const json = (await res.json()) as InstantClarityCatalogResponse & { error?: string };
            if (!res.ok) throw new Error(json.error || 'Unable to load sample consultations.');
            data = json;
          } else {
            const res = await fetch('/api/instant-clarity/catalog');
            const json = (await res.json().catch(() => ({}))) as InstantClarityCatalogResponse & { error?: string };
            if (res.ok && Array.isArray(json.topics) && json.topics.length > 0) {
              data = json;
            } else if (fallbackToPreviewSamples) {
              const sampleRes = await fetch('/api/instant-clarity/preview-samples');
              const sampleJson = (await sampleRes.json()) as InstantClarityCatalogResponse & { error?: string };
              if (!sampleRes.ok) {
                throw new Error(sampleJson.error || 'Unable to load consultations right now.');
              }
              data = sampleJson;
              fellBack = true;
            } else if (!res.ok) {
              throw new Error(json.error || 'Unable to load consultations right now.');
            } else {
              data = json;
            }
          }
        }
        if (!active || !data) return;
        setUsingFallbackSamples(fellBack);
        setCatalog(data);

        // Apply deep-link URL props > restored draft > DB defaultSelection
        const selectableProducts = (data.products || []).filter((p) => !p.isCustomOrderTemplate);
        let nextProduct =
          (initialProductSlug && selectableProducts.find((p) => p.slug === initialProductSlug)) ||
          null;
        let nextTopic =
          (initialTopicSlug && data.topics.find((t) => t.slug === initialTopicSlug)) ||
          (nextProduct?.topicSlug && data.topics.find((t) => t.slug === nextProduct!.topicSlug)) ||
          null;

        if (!nextProduct && !nextTopic && !draftLoadedRef.current && initialDraft) {
          if (initialDraft.activeTopicSlug) {
            nextTopic = data.topics.find((t) => t.slug === initialDraft.activeTopicSlug) || null;
          }
          if (initialDraft.activeProductSlug) {
            nextProduct =
              selectableProducts.find((p) => p.slug === initialDraft.activeProductSlug) || null;
          }
        }

        if (!nextTopic) {
          nextTopic =
            (data.defaultSelection.topicSlug &&
              data.topics.find((t) => t.slug === data.defaultSelection.topicSlug)) ||
            data.topics[0] ||
            null;
        }
        if (!nextProduct) {
          if (
            nextTopic?.defaultProductSlug &&
            selectableProducts.some((p) => p.slug === nextTopic!.defaultProductSlug)
          ) {
            nextProduct =
              selectableProducts.find((p) => p.slug === nextTopic!.defaultProductSlug) || null;
          } else if (nextTopic) {
            nextProduct =
              selectableProducts.find((p) => p.topicSlug === nextTopic!.slug) || null;
          }
          if (!nextProduct && data.defaultSelection.productSlug) {
            nextProduct =
              selectableProducts.find((p) => p.slug === data.defaultSelection.productSlug) || null;
          }
          if (!nextProduct) {
            nextProduct = selectableProducts[0] || null;
          }
        }

        draftLoadedRef.current = true;
        setActiveTopicSlug(nextTopic?.slug || null);
        setActiveProductSlug(nextProduct?.slug || null);
      } catch (err) {
        if (!active) return;
        setCatalogError(err instanceof Error ? err.message : 'Unable to load consultations.');
      } finally {
        if (active) setLoadingCatalog(false);
      }
    };
    void loadCatalog();
    return () => {
      active = false;
    };
  }, [initialTopicSlug, initialProductSlug, previewMode, fallbackToPreviewSamples, catalogOverride]);

  // Persist draft in sessionStorage cleanly (without triggering auth)
  useEffect(() => {
    if (!draftLoadedRef.current) return;
    writeDraft(
      {
        stage,
        activeTopicSlug,
        activeProductSlug,
        customMode,
        customQuestionText,
        contextText,
        tray,
      },
      draftStorageKey
    );
  }, [stage, activeTopicSlug, activeProductSlug, customMode, customQuestionText, contextText, tray, draftStorageKey]);

  // Sync URL query params gently when hosted inside /app/reports
  useEffect(() => {
    if (!draftLoadedRef.current) return;
    onSelectionChange?.(activeTopicSlug, customMode ? null : activeProductSlug);
  }, [activeTopicSlug, activeProductSlug, customMode]);

  // Load authenticated user profiles ONLY when in Stage 2 AND signed in (or sample profiles in previewMode)
  useEffect(() => {
    if (stage !== 'personalise') return;
    if (previewMode) {
      setProfiles(PREVIEW_SAMPLE_PROFILES);
      setPrimaryProfileId((prev) =>
        prev && PREVIEW_SAMPLE_PROFILES.some((p) => p.id === prev)
          ? prev
          : PREVIEW_SAMPLE_PROFILES[0].id
      );
      return;
    }
    if (!isAuthenticated) {
      if (usingFallbackSamples) {
        setProfiles(PREVIEW_SAMPLE_PROFILES);
        setPrimaryProfileId((prev) =>
          prev && PREVIEW_SAMPLE_PROFILES.some((p) => p.id === prev)
            ? prev
            : PREVIEW_SAMPLE_PROFILES[0].id
        );
      }
      return;
    }
    let active = true;
    const loadProfiles = async () => {
      setProfilesLoading(true);
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch('/api/profiles', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok || !active) return;
        const list: SimpleProfileOption[] = Array.isArray(data.profiles) ? data.profiles : [];
        const finalList =
          list.length > 0 || !usingFallbackSamples ? list : PREVIEW_SAMPLE_PROFILES;
        setProfiles(finalList);
        setPrimaryProfileId((prev) => {
          if (prev && finalList.some((p) => p.id === prev)) return prev;
          const def =
            finalList.find((p) => p.is_default) ||
            finalList.find((p) => p.is_activated) ||
            finalList[0];
          return def?.id || '';
        });
      } catch {
        if (usingFallbackSamples && active) {
          setProfiles(PREVIEW_SAMPLE_PROFILES);
          setPrimaryProfileId(PREVIEW_SAMPLE_PROFILES[0].id);
        }
      } finally {
        if (active) setProfilesLoading(false);
      }
    };
    void loadProfiles();
    return () => {
      active = false;
    };
  }, [stage, previewMode, usingFallbackSamples, isAuthenticated, getAccessToken]);

  const topics = catalog?.topics || [];
  const selectableProducts = useMemo(
    () => (catalog?.products || []).filter((p) => !p.isCustomOrderTemplate),
    [catalog]
  );
  const creditPacks = catalog?.creditPacksSummary || [];

  const activeTopic: InstantClarityTopicDTO | null = useMemo(
    () => topics.find((t) => t.slug === activeTopicSlug) || topics[0] || null,
    [topics, activeTopicSlug]
  );

  const productsForActiveTopic = useMemo(() => {
    if (!activeTopic) return selectableProducts;
    return selectableProducts.filter((p) => p.topicSlug === activeTopic.slug);
  }, [selectableProducts, activeTopic]);

  const visibleProducts = useMemo(() => {
    const cap = activeTopic?.maxVisibleQuestions || 8;
    if (showAllQuestions) return productsForActiveTopic;
    return productsForActiveTopic.slice(0, cap);
  }, [productsForActiveTopic, activeTopic, showAllQuestions]);

  const activeProduct: InstantClarityProductDTO | null = useMemo(() => {
    if (customMode) return null;
    return (
      selectableProducts.find((p) => p.slug === activeProductSlug) ||
      productsForActiveTopic[0] ||
      selectableProducts[0] ||
      null
    );
  }, [customMode, selectableProducts, activeProductSlug, productsForActiveTopic]);

  // Reset sales expansion & artwork error when switching products
  useEffect(() => {
    setSalesExpanded(false);
    setArtworkFailed(false);
  }, [activeProduct?.slug]);

  // Debounced commercial question matcher for "I have a different question"
  useEffect(() => {
    if (!customMode) return;
    const q = customQuestionText.trim();
    if (q.length < 4) {
      setMatchSuggestions([]);
      setMatchError(null);
      setMatching(false);
      return;
    }

    const timer = window.setTimeout(() => {
      void (async () => {
        setMatching(true);
        setMatchError(null);
        try {
          const res = await fetch('/api/instant-clarity/match-question', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              query: q,
              session_id: sessionIdRef.current,
              ...(effectivePreviewMode ? { preview: true } : {}),
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Could not match your question.');
          setMatchSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
          if (typeof data.customPolicyNote === 'string' && data.customPolicyNote.trim()) {
            setMatchPolicyNote(data.customPolicyNote);
          }
        } catch (err) {
          setMatchError(err instanceof Error ? err.message : 'Unable to check matching consultations.');
          setMatchSuggestions([]);
        } finally {
          setMatching(false);
        }
      })();
    }, 400);

    return () => window.clearTimeout(timer);
  }, [customMode, customQuestionText, effectivePreviewMode]);

  // Debounced secondary-topic complementary suggestion from user context text
  useEffect(() => {
    if (!activeProduct || contextText.trim().length < 18) {
      setContextComplementary(null);
      return;
    }
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const excludeSlugs = tray.map((t) => t.productSlug);
          const res = await fetch('/api/instant-clarity/suggest-complementary', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contextText: contextText.trim().slice(0, 800),
              currentProductSlug: activeProduct.slug,
              excludeSlugs,
              ...(effectivePreviewMode ? { preview: true } : {}),
            }),
          });
          if (!res.ok) return;
          const data = await res.json();
          if (data?.suggestion?.slug) {
            setContextComplementary({
              suggestion: data.suggestion,
              matchedTheme: data.matchedTheme || null,
            });
          } else {
            setContextComplementary(null);
          }
        } catch {
          // non-blocking
        }
      })();
    }, 650);
    return () => window.clearTimeout(timer);
  }, [contextText, activeProduct?.slug, tray, effectivePreviewMode]);

  // Determine single best unobtrusive complementary product (context match or Admin-curated)
  const complementaryProduct: {
    slug: string;
    name: string;
    customerQuestion: string;
    priceCredits: number;
    requiresSynastry: boolean;
    reason: string;
  } | null = useMemo(() => {
    if (!activeProduct) return null;
    const traySlugs = new Set(tray.map((t) => t.productSlug));
    if (
      contextComplementary?.suggestion &&
      contextComplementary.suggestion.slug !== activeProduct.slug &&
      !traySlugs.has(contextComplementary.suggestion.slug)
    ) {
      return {
        slug: contextComplementary.suggestion.slug,
        name: contextComplementary.suggestion.name,
        customerQuestion: contextComplementary.suggestion.customerQuestion,
        priceCredits: contextComplementary.suggestion.priceCredits,
        requiresSynastry: contextComplementary.suggestion.requiresSynastry,
        reason:
          contextComplementary.suggestion.relevanceReason ||
          (contextComplementary.matchedTheme
            ? `Pairs well with your note on ${contextComplementary.matchedTheme}`
            : 'Complementary consultation'),
      };
    }

    const curatedSlug = (activeProduct.complementarySlugs || []).find(
      (s) => s !== activeProduct.slug && !traySlugs.has(s)
    );
    if (!curatedSlug) return null;
    const found = selectableProducts.find((p) => p.slug === curatedSlug);
    if (!found) return null;
    return {
      slug: found.slug,
      name: found.name,
      customerQuestion: found.customerQuestion,
      priceCredits: found.priceCredits,
      requiresSynastry: found.requiresSynastry,
      reason: 'Often paired together for fuller clarity',
    };
  }, [activeProduct, contextComplementary, tray, selectableProducts]);

  // Reset idempotency key whenever tray membership changes
  const trayFingerprint = useMemo(
    () => tray.map((t) => `${t.productSlug}:${t.partnerProfileId}`).join('|'),
    [tray]
  );
  useEffect(() => {
    setIdempotencyKey(generateIdempotencyKey());
  }, [trayFingerprint]);

  const formatPriceWithCurrency = useCallback(
    (credits: number) => {
      const fx = deriveCurrencyEquivalent(credits, creditPacks, 'USD');
      return {
        creditsText: `${credits.toLocaleString()} credits`,
        currencyText: fx ? `≈ $${fx.amount.toFixed(2)} USD` : null,
      };
    },
    [creditPacks]
  );

  const handleSelectTopic = (topic: InstantClarityTopicDTO) => {
    setCustomMode(false);
    setShowAllQuestions(false);
    setActiveTopicSlug(topic.slug);
    const inTopic = selectableProducts.filter((p) => p.topicSlug === topic.slug);
    const nextProd =
      (topic.defaultProductSlug && inTopic.find((p) => p.slug === topic.defaultProductSlug)) ||
      inTopic[0] ||
      null;
    if (nextProd) {
      setActiveProductSlug(nextProd.slug);
    }
    trackEvent('topic_clicked', { topicSlug: topic.slug, productSlug: nextProd?.slug || null });
  };

  const handleSelectProduct = (product: InstantClarityProductDTO) => {
    setCustomMode(false);
    setActiveProductSlug(product.slug);
    if (product.topicSlug) setActiveTopicSlug(product.topicSlug);
    trackEvent('question_previewed', {
      topicSlug: product.topicSlug || activeTopicSlug,
      productSlug: product.slug,
    });
  };

  const handleAddToTray = (product: InstantClarityProductDTO, withContext?: string) => {
    setTray((prev) => {
      if (prev.some((item) => item.productSlug === product.slug)) return prev;
      return [...prev, buildTrayItemFromProduct(product, withContext ?? '')];
    });
    setTrayExpanded(true);
  };

  const handleRemoveFromTray = (localId: string) => {
    setTray((prev) => prev.filter((item) => item.localId !== localId));
  };

  const handleProceedToPersonalise = () => {
    if (customMode) return;
    if (!activeProduct && tray.length === 0) return;

    let nextTray = tray;
    if (activeProduct) {
      const existingIdx = tray.findIndex((i) => i.productSlug === activeProduct.slug);
      if (existingIdx >= 0) {
        nextTray = tray.map((item, idx) =>
          idx === existingIdx
            ? { ...item, userContext: contextText || item.userContext }
            : item
        );
      } else {
        nextTray = [...tray, buildTrayItemFromProduct(activeProduct, contextText)];
      }
      setTray(nextTray);
    }

    setSubmitError(null);
    setInsufficientCredits(null);
    setStage('personalise');
    trackEvent('personalise_started', {
      topicSlug: activeTopicSlug,
      productSlug: activeProduct?.slug || nextTray[0]?.productSlug || null,
      metadata: { tray_count: nextTray.length },
    });
  };

  const handleBackToExplore = () => {
    trackEvent('abandoned_step', {
      topicSlug: activeTopicSlug,
      productSlug: activeProduct?.slug || null,
      stepName: 'personalise',
    });
    setStage('explore');
  };

  const handleGoToLogin = () => {
    writeDraft({
      stage: 'personalise',
      activeTopicSlug,
      activeProductSlug,
      customMode,
      customQuestionText,
      contextText,
      tray,
    });
    const params = new URLSearchParams();
    if (activeTopicSlug) params.set('topic', activeTopicSlug);
    if (activeProductSlug && !customMode) params.set('product', activeProductSlug);
    const returnPath = `/app/reports${params.toString() ? `?${params.toString()}` : ''}`;
    navigate(`/app/login?redirect=${encodeURIComponent(returnPath)}`);
  };

  const effectiveTotalCredits = useMemo(() => {
    if (stage === 'personalise') {
      return tray.reduce((sum, item) => sum + item.priceCredits, 0);
    }
    const base = tray.reduce((sum, item) => sum + item.priceCredits, 0);
    if (activeProduct && !tray.some((t) => t.productSlug === activeProduct.slug)) {
      return base + activeProduct.priceCredits;
    }
    return base;
  }, [stage, tray, activeProduct]);

  const totalPriceFormatted = formatPriceWithCurrency(effectiveTotalCredits);

  const handleSubmitBatchOrder = async () => {
    setSubmitError(null);
    setInsufficientCredits(null);
    setPreviewNotice(null);

    if (effectivePreviewMode) {
      if (tray.length === 0) {
        setSubmitError('Please select at least one consultation to continue.');
        return;
      }
      if (!primaryProfileId) {
        setSubmitError('Please choose a primary birth chart profile first.');
        return;
      }
      for (const item of tray) {
        if (item.requiresSynastry && !item.partnerProfileId) {
          setSubmitError(`Please select a Partner Chart for "${item.name}".`);
          return;
        }
        if (item.requiresSynastry && item.partnerProfileId === primaryProfileId) {
          setSubmitError(`Primary Chart and Partner Chart cannot be the same profile for "${item.name}".`);
          return;
        }
      }
      setPreviewNotice(
        `Design preview only — ${tray.length} consultation${tray.length > 1 ? 's' : ''} (${effectiveTotalCredits.toLocaleString()} credits) validated cleanly. No credits were charged or order created.`
      );
      return;
    }

    if (!isAuthenticated) {
      if (isPreviewMode) {
        setSubmitError('This is a preview. Please sign in to unlock and run live consultations.');
      } else {
        handleGoToLogin();
      }
      return;
    }

    if (tray.length === 0) {
      setSubmitError('Please select at least one consultation to continue.');
      return;
    }

    if (!primaryProfileId) {
      setSubmitError('Please choose a primary birth chart profile first.');
      return;
    }

    // Validate synastry partner profiles & required intake fields
    for (const item of tray) {
      if (item.requiresSynastry) {
        if (!item.partnerProfileId) {
          setSubmitError(`Please select a Partner Chart for "${item.name}".`);
          return;
        }
        if (item.partnerProfileId === primaryProfileId) {
          setSubmitError(
            `Primary Chart and Partner Chart cannot be the same profile for "${item.name}".`
          );
          return;
        }
      }
      const prod = selectableProducts.find((p) => p.slug === item.productSlug);
      if (prod?.intakeSchema) {
        for (const field of prod.intakeSchema) {
          if (!field.required) continue;
          const val = item.intakeAnswers[field.id];
          if (val === undefined || val === null || String(val).trim() === '') {
            setSubmitError(`Please answer "${field.label}" for "${item.name}".`);
            return;
          }
        }
      }
    }

    setSubmitting(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required. Please sign in again.');

      const res = await fetch('/api/reports/orders/batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          idempotencyKey,
          sessionId: sessionIdRef.current,
          items: tray.map((item) => ({
            reportCatalogId: item.productId,
            profileId: primaryProfileId,
            partnerProfileId: item.requiresSynastry ? item.partnerProfileId : null,
            userQuestions: item.userContext.trim() || null,
            intakeAnswers: item.intakeAnswers,
            astrologyMode,
            sessionId: sessionIdRef.current,
          })),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.status === 402) {
        setInsufficientCredits({
          required: Number(data.required ?? effectiveTotalCredits),
          available: Number(data.available ?? appUser?.credits_balance ?? 0),
        });
        setSubmitError(
          data.error ||
            `Insufficient credits. You need ${effectiveTotalCredits.toLocaleString()} credits for this order.`
        );
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Could not start your consultation. Please try again.');
      }

      trackEvent('purchased', {
        topicSlug: activeTopicSlug,
        productSlug: tray[0]?.productSlug || null,
        metadata: {
          item_count: tray.length,
          credits: Number(data.totalCreditsCharged ?? effectiveTotalCredits),
        },
      });

      clearDraft();
      setTray([]);
      void refreshUser();

      const orders = Array.isArray(data.orders) ? (data.orders as Array<{ id: string }>) : [];
      if (onOrderCreated) {
        onOrderCreated({
          batchId: data.batchId || null,
          orders,
          totalCreditsCharged: Number(data.totalCreditsCharged ?? effectiveTotalCredits),
        });
      } else if (orders[0]?.id) {
        navigate(`/app/reports/${orders[0].id}`);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Checkout failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingCatalog) {
    return (
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] px-6 py-14 text-center space-y-2">
        <Loader2 className="h-5 w-5 animate-spin text-[#B8965A] mx-auto" />
        <p className="text-sm text-[#5C5449]">Loading consultations…</p>
      </div>
    );
  }

  if (catalogError || !catalog || topics.length === 0) {
    return (
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] px-6 py-12 text-center space-y-1.5">
        <p className="font-cc-display text-xl text-[#3D3830]">Consultations are temporarily unavailable</p>
        <p className="text-xs text-[#8B8275]">
          {catalogError || 'No active consultation topics are configured yet.'}
        </p>
      </div>
    );
  }

  const profileOptions = profiles.map((p) => ({
    value: p.id,
    label: formatProfileLabel(p),
    hint: p.birth_city ? `${p.birth_date || ''} · ${p.birth_city}` : p.birth_date || undefined,
  }));

  const activeArtwork = safeArtworkUrl(activeProduct?.artworkUrl);

  return (
    <div
      className={`w-full max-w-full overflow-x-clip ${
        embedded ? 'space-y-5' : 'space-y-6'
      }`}
    >
      {usingFallbackSamples && (
        <div className="rounded-2xl border border-[#B8965A]/30 bg-[#F5EFE3]/70 px-4 py-2.5 text-xs text-[#5E4A24]">
          Sample reports preview — explore the form and design freely. No credits are charged until migration 047 is applied to the live database.
        </div>
      )}
      {/* ─── STAGE 1: EXPLORE (100% guest-accessible) ──────────────────────── */}
      {stage === 'explore' && (
        <div className="space-y-5">
          {/* Layer 1 — Colourful Topic Pills */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#8B8275]">
              1. Choose a life area
            </p>
            <div className="relative">
              <div
                className="flex items-center gap-2 overflow-x-auto pb-1.5 snap-x snap-mandatory sm:flex-wrap sm:overflow-visible [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pr-8 sm:pr-0"
                role="tablist"
                aria-label="Consultation topics"
              >
                {topics.map((topic) => {
                  const selected = !customMode && activeTopic?.slug === topic.slug;
                  return (
                    <button
                      key={topic.slug}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => handleSelectTopic(topic)}
                      style={
                        selected
                          ? {
                              backgroundColor: topic.tintBgHex,
                              borderColor: topic.borderHex,
                              color: topic.textHex,
                            }
                          : undefined
                      }
                      className={`snap-start shrink-0 min-h-[40px] rounded-full border px-4 py-2 text-[13px] font-medium transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                        selected
                          ? 'shadow-xs'
                          : 'border-[#3D3830]/12 bg-[#FDFBF7] text-[#5C5449] hover:border-[#3D3830]/25 hover:text-[#3D3830]'
                      }`}
                    >
                      {topic.name}
                    </button>
                  );
                })}
              </div>
              {/* Subtle mobile scroll fade affordance */}
              <div
                aria-hidden="true"
                className="pointer-events-none sm:hidden absolute right-0 top-0 bottom-1.5 w-10 bg-gradient-to-l from-[#FAF7F2] to-transparent"
              />
            </div>
          </div>

          {/* Layer 2 — Natural-Language Question Bubbles (FULL text, ZERO truncation!) */}
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-[#8B8275]">
              2. Pick the question closest to yours
            </p>
            <div className="flex flex-wrap gap-2.5">
              {visibleProducts.map((prod) => {
                const selected = !customMode && activeProduct?.slug === prod.slug;
                const inTray = tray.some((t) => t.productSlug === prod.slug);
                return (
                  <button
                    key={prod.slug}
                    type="button"
                    onClick={() => handleSelectProduct(prod)}
                    style={
                      selected && activeTopic
                        ? {
                            backgroundColor: activeTopic.tintBgHex,
                            borderColor: activeTopic.borderHex,
                            color: activeTopic.textHex,
                          }
                        : undefined
                    }
                    className={`min-h-[42px] max-w-full rounded-2xl border px-4 py-2.5 text-left text-[13.5px] leading-snug transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                      selected
                        ? 'font-medium shadow-xs'
                        : 'border-[#3D3830]/12 bg-[#FDFBF7] text-[#3D3830] hover:border-[#3D3830]/28 hover:bg-[#F1ECE3]/55'
                    }`}
                  >
                    <span>{prod.customerQuestion || prod.name}</span>
                    {inTray && (
                      <span className="ml-2 text-[11px] font-medium opacity-75">
                        · Added
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Always-pinned custom question bubble */}
              <button
                type="button"
                onClick={() => {
                  setCustomMode(true);
                  setMatchError(null);
                }}
                className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-2xl border px-4 py-2.5 text-left text-[13.5px] leading-snug transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                  customMode
                    ? 'border-[#B8965A] bg-[#F5EFE3] text-[#5E4A24] font-medium shadow-xs'
                    : 'border-dashed border-[#3D3830]/25 bg-transparent text-[#5C5449] hover:border-[#3D3830]/40 hover:text-[#3D3830]'
                }`}
              >
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span>I have a different question</span>
              </button>
            </div>

            {productsForActiveTopic.length > (activeTopic?.maxVisibleQuestions || 8) && (
              <button
                type="button"
                onClick={() => setShowAllQuestions((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer pt-0.5"
              >
                {showAllQuestions ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    Show fewer questions
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    Show more questions ({productsForActiveTopic.length - visibleProducts.length})
                  </>
                )}
              </button>
            )}
          </div>

          {/* ── Custom Question Matcher View (same calm frame) ── */}
          {customMode ? (
            <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-7 space-y-5">
              <div className="space-y-1">
                <h3 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                  Describe what is on your mind
                </h3>
                <p className="text-sm text-[#5C5449]">
                  We will show the closest ready-to-run consultations first. If none fit, you can still ask as a custom inquiry.
                </p>
              </div>

              <textarea
                rows={3}
                value={customQuestionText}
                onChange={(e) => setCustomQuestionText(e.target.value)}
                placeholder="e.g. Will I get a promotion or switch jobs before the end of next year?"
                className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] px-4 py-3 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:ring-2 focus:ring-[#B8965A]"
              />

              {matching && (
                <div className="flex items-center gap-2 text-xs text-[#8B8275]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B8965A]" />
                  <span>Finding closest consultations…</span>
                </div>
              )}

              {matchError && (
                <p className="text-xs text-[#7A3E36]">{matchError}</p>
              )}

              {matchSuggestions.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#8B8275]">
                    Closest ready consultations
                  </p>
                  <div className="space-y-2.5">
                    {matchSuggestions.map((sug) => {
                      const price = formatPriceWithCurrency(sug.priceCredits);
                      return (
                        <div
                          key={sug.slug}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-4 py-3.5"
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="text-sm font-medium text-[#3D3830]">
                              {sug.customerQuestion}
                            </p>
                            <p className="text-xs text-[#5C5449]">
                              {sug.relevanceReason}
                              {' · '}
                              <span className="font-mono tabular-nums text-[#3D3830]">
                                {price.creditsText}
                              </span>
                              {price.currencyText ? ` (${price.currencyText})` : ''}
                              {sug.requiresSynastry ? ' · Two charts' : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const found = selectableProducts.find((p) => p.slug === sug.slug);
                              if (found) handleSelectProduct(found);
                            }}
                            className="shrink-0 min-h-[40px] rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Open this consultation
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-[#3D3830]/10 bg-[#F1ECE3]/65 p-4 space-y-2">
                <p className="text-xs font-medium text-[#3D3830]">
                  Prefer a custom consultation?
                </p>
                <p className="text-xs text-[#5C5449] leading-relaxed">
                  {matchPolicyNote}
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-3">
                  {(() => {
                    const carryTarget =
                      (activeProductSlug &&
                        selectableProducts.find((p) => p.slug === activeProductSlug)) ||
                      (activeTopic?.defaultProductSlug &&
                        selectableProducts.find((p) => p.slug === activeTopic.defaultProductSlug)) ||
                      productsForActiveTopic[0] ||
                      selectableProducts[0] ||
                      null;
                    if (!carryTarget) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          setContextText((prev) =>
                            customQuestionText.trim()
                              ? `${customQuestionText.trim()}${prev ? `\n\n${prev}` : ''}`
                              : prev
                          );
                          setActiveProductSlug(carryTarget.slug);
                          if (carryTarget.topicSlug) {
                            setActiveTopicSlug(carryTarget.topicSlug);
                          }
                          setCustomMode(false);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3D3830] underline underline-offset-4 hover:opacity-75 cursor-pointer"
                      >
                        Carry this question into &ldquo;{carryTarget.name}&rdquo;
                      </button>
                    );
                  })()}
                  <span className="text-[#8B8275]" aria-hidden="true">·</span>
                  <Link
                    to="/app/chat"
                    className="text-xs font-medium text-[#5C5449] underline underline-offset-4 hover:text-[#3D3830]"
                  >
                    Ask live in Chat instead
                  </Link>
                </div>
              </div>
            </div>
          ) : activeProduct ? (
            <>
              {/* Layer 3 — 3-Part Micro Sales Page */}
              <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
                {activeArtwork && !artworkFailed && (
                  <div className="relative h-40 sm:h-48 w-full bg-[#F1ECE3] overflow-hidden">
                    <img
                      src={activeArtwork}
                      alt={activeProduct.name}
                      referrerPolicy="no-referrer"
                      onError={() => setArtworkFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <div className="p-5 sm:p-7 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs text-[#8B8275]">
                        <span>{activeProduct.topicName || activeTopic?.name || 'Instant Clarity'}</span>
                        {activeProduct.requiresSynastry && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>Dual-chart analysis</span>
                          </>
                        )}
                        {activeProduct.estimatedDurationLabel && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{activeProduct.estimatedDurationLabel}</span>
                          </>
                        )}
                      </p>
                      <h3 className="font-cc-display text-2xl sm:text-[28px] font-medium leading-tight text-[#3D3830] [text-wrap:balance]">
                        {activeProduct.name}
                      </h3>
                    </div>
                  </div>

                  {/* Scrollable / Expandable 3-part editorial body */}
                  <div className="relative">
                    <div
                      className={`space-y-6 transition-all duration-200 ${
                        salesExpanded
                          ? ''
                          : 'max-h-[300px] sm:max-h-[340px] overflow-y-auto pr-1'
                      }`}
                    >
                      {/* 01 — About your analysis */}
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold text-[#5C5449]">
                          01. About your analysis
                        </h4>
                        <div className="text-sm leading-relaxed text-[#3D3830] space-y-2 max-w-[70ch]">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {activeProduct.aboutMarkdown || activeProduct.shortDescription}
                          </ReactMarkdown>
                        </div>
                      </div>

                      {/* 02 — What you will discover */}
                      {activeProduct.deliverables.length > 0 && (
                        <div className="space-y-2.5 border-t border-[#3D3830]/8 pt-5">
                          <h4 className="text-xs font-semibold text-[#5C5449]">
                            02. What you will discover
                          </h4>
                          <ul className="space-y-2.5">
                            {activeProduct.deliverables.map((d) => (
                              <li key={d.id} className="flex items-start gap-2.5 text-sm">
                                <Check className="h-4 w-4 text-[#2D6A4F] shrink-0 mt-0.5" />
                                <div className="space-y-0.5">
                                  <span className="font-medium text-[#3D3830]">{d.title}</span>
                                  {d.description && (
                                    <p className="text-xs leading-relaxed text-[#5C5449]">
                                      {d.description}
                                    </p>
                                  )}
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* 03 — How we investigate */}
                      {activeProduct.methodologyMarkdown && (
                        <div className="space-y-2 border-t border-[#3D3830]/8 pt-5">
                          <h4 className="text-xs font-semibold text-[#5C5449]">
                            03. How we investigate
                          </h4>
                          <div className="text-sm leading-relaxed text-[#5C5449] space-y-2 max-w-[70ch]">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {activeProduct.methodologyMarkdown}
                            </ReactMarkdown>
                          </div>
                        </div>
                      )}
                    </div>

                    {!salesExpanded && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#FDFBF7] to-transparent"
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSalesExpanded((prev) => {
                          const next = !prev;
                          if (next) {
                            trackEvent('sales_expanded', {
                              topicSlug: activeTopicSlug,
                              productSlug: activeProduct.slug,
                            });
                          }
                          return next;
                        });
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3D3830] underline underline-offset-4 hover:opacity-75 cursor-pointer"
                    >
                      {salesExpanded ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" />
                          Collapse scope
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" />
                          Read full analysis scope
                        </>
                      )}
                    </button>

                    {activeProduct.deliveryCopy && (
                      <p className="text-xs text-[#8B8275]">
                        {activeProduct.deliveryCopy}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* Layer 4 — Context & Questions */}
              <div className="space-y-3">
                <label
                  htmlFor="ic-context-input"
                  className="block text-xs font-medium text-[#8B8275]"
                >
                  3. Share your context (optional)
                </label>
                <textarea
                  id="ic-context-input"
                  rows={3}
                  value={contextText}
                  onChange={(e) => setContextText(e.target.value)}
                  placeholder="Tell us about your circumstances and anything specific you would like us to investigate…"
                  className="w-full rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-3 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:ring-2 focus:ring-[#B8965A]"
                />

                {/* Unobtrusive complementary suggestion */}
                {complementaryProduct && (() => {
                  const compPrice = formatPriceWithCurrency(complementaryProduct.priceCredits);
                  return (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/10 bg-[#F1ECE3]/55 px-4 py-3">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs text-[#8B8275] flex items-center gap-1.5">
                          <Sparkles className="h-3 w-3 text-[#9A7C44]" />
                          <span>{complementaryProduct.reason}</span>
                        </p>
                        <p className="text-sm font-medium text-[#3D3830]">
                          {complementaryProduct.name}
                        </p>
                        <p className="text-xs text-[#5C5449]">
                          <span className="font-mono tabular-nums">{compPrice.creditsText}</span>
                          {compPrice.currencyText ? ` · ${compPrice.currencyText}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const found = selectableProducts.find(
                            (p) => p.slug === complementaryProduct.slug
                          );
                          if (found) handleAddToTray(found);
                        }}
                        className="shrink-0 min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/20 bg-[#FDFBF7] px-4 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>
                  );
                })()}
              </div>

              {/* Layer 5 — Price & Continue Bar + Multi-Consultation Tray */}
              <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-4">
                {tray.length > 0 && (
                  <div className="space-y-2 border-b border-[#3D3830]/10 pb-3">
                    <button
                      type="button"
                      onClick={() => setTrayExpanded((prev) => !prev)}
                      className="w-full flex items-center justify-between text-xs font-medium text-[#3D3830] cursor-pointer"
                    >
                      <span>
                        Selected consultations ({tray.length})
                      </span>
                      <span className="text-[#8B8275]">
                        {trayExpanded ? 'Hide' : 'Review'}
                      </span>
                    </button>
                    {trayExpanded && (
                      <div className="space-y-2 pt-1">
                        {tray.map((item) => (
                          <div
                            key={item.localId}
                            className="flex items-center justify-between gap-3 rounded-xl bg-[#FAF7F2] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-medium text-[#3D3830] truncate block">
                                {item.name}
                              </span>
                              <span className="font-mono tabular-nums text-[#8B8275]">
                                {item.priceCredits.toLocaleString()} credits
                                {item.requiresSynastry ? ' · Two charts' : ''}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveFromTray(item.localId)}
                              aria-label={`Remove ${item.name}`}
                              className="p-1.5 text-[#7A3E36] hover:opacity-75 cursor-pointer shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <p className="text-lg font-medium text-[#3D3830] font-mono tabular-nums">
                      {totalPriceFormatted.creditsText}
                    </p>
                    {totalPriceFormatted.currencyText && (
                      <p className="text-xs text-[#8B8275]">
                        {totalPriceFormatted.currencyText}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        handleAddToTray(activeProduct, contextText);
                        setContextText('');
                      }}
                      disabled={tray.some((t) => t.productSlug === activeProduct.slug)}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[#3D3830]/20 bg-transparent px-4 py-2.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {tray.some((t) => t.productSlug === activeProduct.slug)
                        ? 'In your selection'
                        : 'Add another consultation'}
                    </button>

                    <button
                      type="button"
                      onClick={handleProceedToPersonalise}
                      className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A453D] px-6 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>Personalise & Continue</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* ─── STAGE 2: PERSONALISE & UNLOCK ─────────────────────────────────── */}
      {stage === 'personalise' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBackToExplore}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to questions
            </button>
            <span className="text-xs text-[#8B8275]">
              Step 2 of 2 · Personalise & Unlock
            </span>
          </div>

          {!canPersonaliseDirectly ? (
            <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-6 sm:p-8 text-center space-y-4">
              <h3 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                Sign in to personalise your analysis and save it to your account
              </h3>
              <p className="text-sm text-[#5C5449] max-w-md mx-auto">
                Your selected consultation{tray.length > 1 ? 's' : ''} and context are saved in this browser tab and will be waiting right after you sign in.
              </p>
              <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleGoToLogin}
                  className="min-h-[44px] rounded-full bg-[#4A453D] px-7 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                >
                  Continue to Sign In
                </button>
                <button
                  type="button"
                  onClick={handleBackToExplore}
                  className="min-h-[44px] rounded-full border border-[#3D3830]/20 px-5 py-2.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                >
                  Keep exploring
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Primary Birth Chart Profile + Astrology Tradition */}
              <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                      Primary Chart
                    </h3>
                    <p className="text-xs text-[#8B8275]">
                      Choose whose birth chart this consultation is calculated for.
                    </p>
                  </div>
                  <Link
                    to="/app/profiles"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3D3830] underline underline-offset-4 hover:opacity-75"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Add or edit profile
                  </Link>
                </div>

                {profilesLoading ? (
                  <p className="text-xs text-[#8B8275]">Loading your profiles…</p>
                ) : profiles.length === 0 ? (
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="text-[#5C5449]">
                      You do not have any saved birth profiles yet.
                    </span>
                    <Link
                      to="/app/profiles"
                      className="rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2]"
                    >
                      Create birth profile
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_200px] gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                        Primary Birth Profile
                      </label>
                      <CustomSelect
                        value={primaryProfileId}
                        onChange={setPrimaryProfileId}
                        options={profileOptions}
                        placeholder="Select a birth profile"
                        searchable={profileOptions.length > 5}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                        Tradition
                      </label>
                      <CustomSelect
                        value={astrologyMode}
                        onChange={(val) =>
                          setAstrologyMode(val === 'western' ? 'western' : 'vedic')
                        }
                        options={[
                          { value: 'vedic', label: 'Vedic (Sidereal)' },
                          { value: 'western', label: 'Western (Tropical)' },
                        ]}
                      />
                    </div>
                  </div>
                )}
              </section>

              {/* Per-Consultation Important Note, Partner Picker & Intake Fields */}
              {tray.map((item) => {
                const prod = selectableProducts.find((p) => p.slug === item.productSlug);
                const sameAsPrimary =
                  item.requiresSynastry &&
                  Boolean(item.partnerProfileId) &&
                  item.partnerProfileId === primaryProfileId;
                return (
                  <section
                    key={item.localId}
                    className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-[#8B8275]">
                          {item.topicName || 'Instant Clarity'}
                          {' · '}
                          <span className="font-mono tabular-nums">
                            {item.priceCredits.toLocaleString()} credits
                          </span>
                        </p>
                        <h4 className="font-cc-display text-xl font-medium text-[#3D3830]">
                          {item.name}
                        </h4>
                      </div>
                      {tray.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveFromTray(item.localId)}
                          aria-label={`Remove ${item.name}`}
                          className="p-2 text-[#7A3E36] hover:bg-[#7A3E36]/8 rounded-xl cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* Product-specific warm tinted Important callout */}
                    {prod?.importantNoteMarkdown && (
                      <div className="rounded-2xl border border-[#B8965A]/30 bg-[#F5EFE3]/70 px-4 py-3 text-xs leading-relaxed text-[#5E4A24]">
                        <strong className="font-semibold text-[#3D3830]">Important: </strong>
                        {prod.importantNoteMarkdown}
                      </div>
                    )}

                    {/* Conditional Partner Chart picker for synastry */}
                    {item.requiresSynastry && (
                      <div className="space-y-2 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#3D3830]">
                          <Users className="h-4 w-4 text-[#8B7355]" />
                          <span>Partner Chart (Required for dual-chart comparison)</span>
                        </div>
                        <CustomSelect
                          value={item.partnerProfileId}
                          onChange={(val) =>
                            setTray((prev) =>
                              prev.map((t) =>
                                t.localId === item.localId ? { ...t, partnerProfileId: val } : t
                              )
                            )
                          }
                          options={[
                            { value: '', label: 'Select partner profile…' },
                            ...profileOptions,
                          ]}
                          placeholder="Choose partner birth profile"
                          searchable={profileOptions.length > 5}
                        />
                        {sameAsPrimary && (
                          <p className="text-xs text-[#7A3E36]">
                            Primary Chart and Partner Chart should be two different people.
                          </p>
                        )}
                      </div>
                    )}

                    {/* Structured intake fields */}
                    {prod?.intakeSchema && prod.intakeSchema.length > 0 && (
                      <div className="space-y-3.5">
                        {prod.intakeSchema.map((field) => {
                          const val = item.intakeAnswers[field.id];
                          const updateAnswer = (nextVal: string | number | boolean) => {
                            setTray((prev) =>
                              prev.map((t) =>
                                t.localId === item.localId
                                  ? {
                                      ...t,
                                      intakeAnswers: { ...t.intakeAnswers, [field.id]: nextVal },
                                    }
                                  : t
                              )
                            );
                          };

                          return (
                            <div key={field.id} className="space-y-1">
                              <label className="block text-xs font-medium text-[#3D3830]">
                                {field.label}
                                {field.required && (
                                  <span className="text-[#7A3E36] ml-1">*</span>
                                )}
                              </label>
                              {field.type === 'select' ? (
                                <CustomSelect
                                  value={typeof val === 'string' ? val : ''}
                                  onChange={updateAnswer}
                                  options={[
                                    { value: '', label: field.placeholder || 'Select an option…' },
                                    ...(field.options || []).map((opt) => ({
                                      value: opt,
                                      label: opt,
                                    })),
                                  ]}
                                />
                              ) : field.type === 'textarea' ? (
                                <textarea
                                  rows={2}
                                  value={typeof val === 'string' ? val : ''}
                                  onChange={(e) => updateAnswer(e.target.value)}
                                  placeholder={field.placeholder || ''}
                                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
                                />
                              ) : field.type === 'boolean' ? (
                                <label className="inline-flex items-center gap-2 text-xs text-[#5C5449] cursor-pointer pt-0.5">
                                  <input
                                    type="checkbox"
                                    checked={val === true}
                                    onChange={(e) => updateAnswer(e.target.checked)}
                                    className="accent-[#4A453D]"
                                  />
                                  <span>{field.placeholder || 'Yes'}</span>
                                </label>
                              ) : field.type === 'number' ? (
                                <input
                                  type="number"
                                  value={typeof val === 'number' || typeof val === 'string' ? val : ''}
                                  onChange={(e) => updateAnswer(e.target.value)}
                                  placeholder={field.placeholder || ''}
                                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830]"
                                />
                              ) : (
                                <input
                                  type="text"
                                  value={typeof val === 'string' ? val : ''}
                                  onChange={(e) => updateAnswer(e.target.value)}
                                  placeholder={field.placeholder || ''}
                                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
                                />
                              )}
                              {field.help_text && (
                                <p className="text-[11px] text-[#8B8275]">{field.help_text}</p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Per-item context note */}
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-[#5C5449]">
                        Circumstances & questions for this analysis
                      </label>
                      <textarea
                        rows={2}
                        value={item.userContext}
                        onChange={(e) =>
                          setTray((prev) =>
                            prev.map((t) =>
                              t.localId === item.localId
                                ? { ...t, userContext: e.target.value }
                                : t
                            )
                          )
                        }
                        placeholder="Optional context to ground your analysis…"
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
                      />
                    </div>
                  </section>
                );
              })}

              {/* Preview notice */}
              {previewNotice && (
                <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F]">
                  {previewNotice}
                </div>
              )}

              {/* Error / Insufficient Credits notice */}
              {submitError && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                  {insufficientCredits && (
                    <Link
                      to="/app/billing"
                      className="shrink-0 rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-medium text-[#FAF7F2] whitespace-nowrap"
                    >
                      Top up credits
                    </Link>
                  )}
                </div>
              )}

              {/* Final Checkout Summary */}
              <section className="rounded-3xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 p-5 sm:p-6 space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#8B8275]">Order summary</p>
                  {tray.map((item) => {
                    const primaryName = profiles.find((p) => p.id === primaryProfileId)?.name;
                    const partnerName = item.partnerProfileId
                      ? profiles.find((p) => p.id === item.partnerProfileId)?.name
                      : null;
                    return (
                      <div
                        key={item.localId}
                        className="flex items-center justify-between gap-3 text-xs text-[#3D3830]"
                      >
                        <div className="min-w-0">
                          <span className="font-medium">{item.name}</span>
                          {primaryName && (
                            <span className="text-[#8B8275]">
                              {' · '}
                              {primaryName}
                              {partnerName ? ` + ${partnerName}` : ''}
                            </span>
                          )}
                        </div>
                        <span className="font-mono tabular-nums shrink-0">
                          {item.priceCredits.toLocaleString()} cr
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-[#3D3830]/12 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-base font-semibold font-mono tabular-nums text-[#3D3830]">
                      Total: {totalPriceFormatted.creditsText}
                    </p>
                    <p className="text-xs text-[#8B8275]">
                      {totalPriceFormatted.currencyText
                        ? `${totalPriceFormatted.currencyText} · `
                        : ''}
                      Balance: {(appUser?.credits_balance ?? 0).toLocaleString()} credits · Single atomic charge
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={submitting || tray.length === 0 || !primaryProfileId}
                    onClick={() => void handleSubmitBatchOrder()}
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A453D] px-7 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Starting analysis…</span>
                      </>
                    ) : (
                      <span>
                        Unlock {tray.length > 1 ? `${tray.length} Analyses` : 'Analysis'}
                      </span>
                    )}
                  </button>
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default UniversalConsultationForm;
