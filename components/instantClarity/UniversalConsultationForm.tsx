import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import { useAuth } from '../app/AuthContext';
import { deriveCurrencyEquivalent } from '../../lib/instantClaritySchema';
import PackageDetailSheet, {
  formatBirthDateDisplay,
  formatBirthPlaceDisplay,
  formatBirthTimeDisplay,
} from './PackageDetailSheet';
import { searchAndGroupPackages } from './searchPackages';
import TopicDropdown from './TopicDropdown';
import { DimensionalIconBadge } from './topicVisuals';
import type {
  ConsultationTrayItem,
  InstantClarityCatalogResponse,
  InstantClarityProductDTO,
  InstantClarityTopicDTO,
  SimpleProfileOption,
} from './types';

const DRAFT_STORAGE_KEY = 'cc_instant_clarity_draft_v3';
const PREVIEW_DRAFT_STORAGE_KEY = 'cc_instant_clarity_preview_draft_v3';
const SESSION_STORAGE_KEY = 'cc_instant_clarity_session_id';
const MAX_TRAY_ITEMS = 10;

const PREVIEW_SAMPLE_PROFILES: SimpleProfileOption[] = [
  {
    id: 'preview-profile-primary',
    name: 'Aarav Sharma',
    short_name: 'Aarav',
    is_default: true,
    is_activated: true,
    birth_date: '1994-08-19',
    birth_time: '06:45',
    birth_city: 'Mumbai',
    birth_state: 'Maharashtra',
    birth_country: 'India',
  },
  {
    id: 'preview-profile-partner',
    name: 'Meera Nair',
    short_name: 'Meera',
    is_default: false,
    is_activated: true,
    birth_date: '1996-03-11',
    birth_time: '14:20',
    birth_city: 'Bengaluru',
    birth_state: 'Karnataka',
    birth_country: 'India',
  },
];

interface SavedDraftState {
  mode: 'package' | 'custom';
  activeTopicSlug: string | null;
  selectedProductSlug: string | null;
  customQuestionText: string;
  primaryProfileId: string;
  astrologyMode: 'vedic' | 'western';
  trayItems: ConsultationTrayItem[];
}

interface ConfirmedBatchOrder {
  batchId: string | null;
  totalCreditsCharged: number;
  orders: Array<{
    id: string;
    productName: string;
    creditsCharged: number;
    status: string;
    partnerProfileName?: string | null;
  }>;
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

function createLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ic_item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing) return existing;
    const created = createLocalId();
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return `ic_${Date.now().toString(36)}`;
  }
}

function readDraft(storageKey: string): SavedDraftState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedDraftState>;
    if (!parsed || typeof parsed !== 'object') return null;
    const trayItems: ConsultationTrayItem[] = Array.isArray(parsed.trayItems)
      ? parsed.trayItems
          .filter(
            (item): item is ConsultationTrayItem =>
              Boolean(item) &&
              typeof item.localId === 'string' &&
              typeof item.productSlug === 'string' &&
              typeof item.productId === 'string'
          )
          .slice(0, MAX_TRAY_ITEMS)
          .map((item) => ({
            ...item,
            userContext: typeof item.userContext === 'string' ? item.userContext : '',
            partnerProfileId: typeof item.partnerProfileId === 'string' ? item.partnerProfileId : '',
            intakeAnswers:
              item.intakeAnswers && typeof item.intakeAnswers === 'object' ? item.intakeAnswers : {},
          }))
      : [];

    return {
      mode: parsed.mode === 'custom' ? 'custom' : 'package',
      activeTopicSlug:
        typeof parsed.activeTopicSlug === 'string' && parsed.activeTopicSlug !== 'all'
          ? parsed.activeTopicSlug
          : null,
      selectedProductSlug:
        typeof parsed.selectedProductSlug === 'string' ? parsed.selectedProductSlug : null,
      customQuestionText:
        typeof parsed.customQuestionText === 'string' ? parsed.customQuestionText : '',
      primaryProfileId:
        typeof parsed.primaryProfileId === 'string' ? parsed.primaryProfileId : '',
      astrologyMode: parsed.astrologyMode === 'western' ? 'western' : 'vedic',
      trayItems,
    };
  } catch {
    return null;
  }
}

function writeDraft(draft: SavedDraftState, storageKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

function clearDraft(storageKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(storageKey);
  } catch {
    // ignore
  }
}

function formatProfileShort(p: SimpleProfileOption | undefined | null): string {
  if (!p) return 'You';
  if (p.is_default) return 'You';
  return p.short_name?.trim() || p.name;
}

function formatProfileLabel(p: SimpleProfileOption): string {
  const short = p.short_name?.trim();
  if (p.is_default) {
    return short ? `You (${short})` : `You — ${p.name}`;
  }
  return short && short.toLowerCase() !== p.name.toLowerCase() ? `${short} — ${p.name}` : p.name;
}

function computePayloadFingerprint(params: {
  primaryProfileId: string;
  astrologyMode: 'vedic' | 'western';
  items: Array<{
    productId: string;
    partnerProfileId: string;
    userContext: string;
    intakeAnswers: Record<string, string | number | boolean>;
  }>;
}): string {
  return JSON.stringify({
    p: params.primaryProfileId,
    m: params.astrologyMode,
    i: params.items.map((item) => ({
      id: item.productId,
      b: item.partnerProfileId || '',
      q: item.userContext.trim(),
      a: item.intakeAnswers,
    })),
  });
}

function validateItemForOrder(params: {
  product: InstantClarityProductDTO;
  primaryProfileId: string;
  partnerProfileId: string;
  intakeAnswers: Record<string, string | number | boolean>;
  requireProfiles: boolean;
}): string | null {
  const { product, primaryProfileId, partnerProfileId, intakeAnswers, requireProfiles } = params;

  if (requireProfiles && !primaryProfileId) {
    return 'Please choose a primary birth profile first.';
  }

  if (product.requiresSynastry && requireProfiles) {
    if (!partnerProfileId) {
      return `Please select a Partner Chart for "${product.name}".`;
    }
    if (partnerProfileId === primaryProfileId) {
      return `Primary Chart and Partner Chart must be two different people for "${product.name}".`;
    }
  }

  if (Array.isArray(product.intakeSchema)) {
    for (const field of product.intakeSchema) {
      if (!field.required) continue;
      const val = intakeAnswers[field.id];
      if (val === undefined || val === null || String(val).trim() === '') {
        return `Please answer "${field.label}" for "${product.name}".`;
      }
    }
  }

  return null;
}

const CONSOLE_SURFACE_STYLE: React.CSSProperties = {
  background: 'linear-gradient(180deg, #FDFBF7 0%, #F7F2E9 100%)',
  boxShadow:
    'inset 0 1px 0 rgba(255,255,255,0.92), 0 14px 32px -18px rgba(56,52,46,0.22), 0 2px 6px rgba(56,52,46,0.06)',
};

const RECESSED_TRAY_STYLE: React.CSSProperties = {
  background: '#ECE6DB',
  boxShadow: 'inset 0 1.5px 4px rgba(56,52,46,0.10), inset 0 0 0 1px rgba(61,56,48,0.11)',
};

const UniversalConsultationForm: React.FC<UniversalConsultationFormProps> = ({
  initialTopicSlug = null,
  initialProductSlug = null,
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
  const draftStorageKey = previewMode ? PREVIEW_DRAFT_STORAGE_KEY : DRAFT_STORAGE_KEY;

  const sessionIdRef = useRef<string>(getOrCreateSessionId());
  const draftLoadedRef = useRef(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const orderSummaryRef = useRef<HTMLElement | null>(null);
  const lastEmittedSelectionRef = useRef<{ topic: string | null; product: string | null }>({
    topic: initialTopicSlug && initialTopicSlug !== 'all' ? initialTopicSlug : null,
    product: initialProductSlug || null,
  });
  const initialTopicRef = useRef<string | null>(
    initialTopicSlug && initialTopicSlug !== 'all' ? initialTopicSlug : null
  );
  const initialProductRef = useRef<string | null>(initialProductSlug || null);
  const addClickGuardRef = useRef<number>(0);

  const initialDraft = useMemo(() => readDraft(draftStorageKey), [draftStorageKey]);

  // Catalog state — fetched ONCE per mount/override change, NEVER on URL sync or clicks
  const [catalog, setCatalog] = useState<InstantClarityCatalogResponse | null>(catalogOverride);
  const [loadingCatalog, setLoadingCatalog] = useState(!catalogOverride);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Mode & Discovery state (`activeTopicSlug === null` means All Topics)
  const [mode, setMode] = useState<'package' | 'custom'>(
    initialProductSlug || initialTopicSlug ? 'package' : initialDraft?.mode || 'package'
  );
  const [activeTopicSlug, setActiveTopicSlug] = useState<string | null>(
    initialTopicSlug && initialTopicSlug !== 'all'
      ? initialTopicSlug
      : initialDraft?.activeTopicSlug || null
  );
  const [selectedProductSlug, setSelectedProductSlug] = useState<string | null>(
    initialProductSlug || initialDraft?.selectedProductSlug || null
  );
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(Boolean(initialProductSlug));
  const [editingTrayLocalId, setEditingTrayLocalId] = useState<string | null>(null);

  // Search state (preserved when switching topics)
  const [searchQuery, setSearchQuery] = useState('');

  // Multi-package order tray (keyed by unique localId so duplicate products stay independent)
  const [trayItems, setTrayItems] = useState<ConsultationTrayItem[]>(
    initialDraft?.trayItems || []
  );

  // Draft values inside the currently open sheet/inspector
  const [sheetContext, setSheetContext] = useState('');
  const [sheetIntake, setSheetIntake] = useState<Record<string, string | number | boolean>>({});
  const [sheetPartnerId, setSheetPartnerId] = useState('');
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [sheetNotice, setSheetNotice] = useState<string | null>(null);
  const [trayNotice, setTrayNotice] = useState<string | null>(null);

  // Custom mode state
  const [customQuestionText, setCustomQuestionText] = useState<string>(
    initialDraft?.customQuestionText || ''
  );
  const [customProfileExpanded, setCustomProfileExpanded] = useState(false);
  const [customFeedback, setCustomFeedback] = useState<string | null>(null);

  // Shared primary profile & tradition
  const [profiles, setProfiles] = useState<SimpleProfileOption[]>([]);
  const [profilesLoading, setProfilesLoading] = useState(false);
  const [primaryProfileId, setPrimaryProfileId] = useState<string>(
    initialDraft?.primaryProfileId || ''
  );
  const [editingSharedProfile, setEditingSharedProfile] = useState(false);
  const [astrologyMode, setAstrologyMode] = useState<'vedic' | 'western'>(
    initialDraft?.astrologyMode ||
      (appUser?.default_astrology_mode === 'western' ? 'western' : 'vedic')
  );

  // Checkout state & payload-bound idempotency key
  const idempotencyRef = useRef<{ fingerprint: string; key: string }>({
    fingerprint: '',
    key: createLocalId(),
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [insufficientCredits, setInsufficientCredits] = useState<{
    required?: number;
    available?: number;
  } | null>(null);
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);
  const [confirmedBatch, setConfirmedBatch] = useState<ConfirmedBatchOrder | null>(null);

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

  // Load catalog ONCE — completely decoupled from URL search-param updates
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
            const json = (await res.json().catch(() => ({}))) as InstantClarityCatalogResponse & {
              error?: string;
            };
            if (res.ok && Array.isArray(json.topics) && json.topics.length > 0) {
              data = json;
            } else if (fallbackToPreviewSamples) {
              const sampleRes = await fetch('/api/instant-clarity/preview-samples');
              const sampleJson = (await sampleRes.json()) as InstantClarityCatalogResponse & {
                error?: string;
              };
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

        // Apply deep-link URL params on initial load only
        const selectable = (data.products || []).filter((p) => !p.isCustomOrderTemplate);
        const deepProductSlug = initialProductRef.current;
        const deepTopicSlug = initialTopicRef.current;
        const deepProduct = deepProductSlug
          ? selectable.find((p) => p.slug === deepProductSlug) || null
          : null;
        const deepTopic = deepTopicSlug
          ? data.topics.find((t) => t.slug === deepTopicSlug) || null
          : null;

        if (deepProduct) {
          setActiveTopicSlug(deepTopic?.slug || deepProduct.topicSlug || null);
          setSelectedProductSlug(deepProduct.slug);
          setMobileSheetOpen(true);
        } else if (deepTopic) {
          setActiveTopicSlug(deepTopic.slug);
        } else if (!draftLoadedRef.current && initialDraft?.activeTopicSlug) {
          const validTopic = data.topics.find((t) => t.slug === initialDraft.activeTopicSlug);
          setActiveTopicSlug(validTopic ? validTopic.slug : null);
        } else {
          // Default to All Topics
          setActiveTopicSlug(null);
        }

        // Prune stale tray items whose catalog product no longer exists
        if (!draftLoadedRef.current) {
          setTrayItems((prev) =>
            prev.filter((item) => selectable.some((p) => p.id === item.productId || p.slug === item.productSlug))
          );
        }

        draftLoadedRef.current = true;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewMode, fallbackToPreviewSamples, catalogOverride]);

  // React to genuinely external prop navigation changes (NOT our own URL sync echoes)
  useEffect(() => {
    if (!draftLoadedRef.current || !catalog) return;
    const incomingTopic = initialTopicSlug && initialTopicSlug !== 'all' ? initialTopicSlug : null;
    const incomingProduct = initialProductSlug || null;
    const last = lastEmittedSelectionRef.current;
    if (incomingTopic === last.topic && incomingProduct === last.product) {
      return;
    }
    const validTopic =
      incomingTopic && catalog.topics.some((t) => t.slug === incomingTopic) ? incomingTopic : null;
    const validProduct =
      incomingProduct && catalog.products.some((p) => !p.isCustomOrderTemplate && p.slug === incomingProduct)
        ? incomingProduct
        : null;
    setMode('package');
    setActiveTopicSlug(validTopic);
    if (validProduct) {
      setSelectedProductSlug(validProduct);
      setEditingTrayLocalId(null);
      setMobileSheetOpen(true);
    }
  }, [initialTopicSlug, initialProductSlug, catalog]);

  // Persist draft in sessionStorage (zero parent re-render or refetch)
  useEffect(() => {
    if (!draftLoadedRef.current) return;
    writeDraft(
      {
        mode,
        activeTopicSlug,
        selectedProductSlug,
        customQuestionText,
        primaryProfileId,
        astrologyMode,
        trayItems,
      },
      draftStorageKey
    );
  }, [
    mode,
    activeTopicSlug,
    selectedProductSlug,
    customQuestionText,
    primaryProfileId,
    astrologyMode,
    trayItems,
    draftStorageKey,
  ]);

  // Sync URL query params without re-triggering catalog load
  useEffect(() => {
    if (!draftLoadedRef.current) return;
    const nextTopic = mode === 'package' ? activeTopicSlug : null;
    const nextProduct = mode === 'package' ? selectedProductSlug : null;
    const last = lastEmittedSelectionRef.current;
    if (last.topic === nextTopic && last.product === nextProduct) return;
    lastEmittedSelectionRef.current = { topic: nextTopic, product: nextProduct };
    onSelectionChange?.(nextTopic, nextProduct);
  }, [mode, activeTopicSlug, selectedProductSlug, onSelectionChange]);

  // Load profiles (when authenticated or using preview sample profiles)
  useEffect(() => {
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
          setPrimaryProfileId((prev) => prev || PREVIEW_SAMPLE_PROFILES[0].id);
        }
      } finally {
        if (active) setProfilesLoading(false);
      }
    };
    void loadProfiles();
    return () => {
      active = false;
    };
  }, [previewMode, usingFallbackSamples, isAuthenticated, getAccessToken]);

  const selectableProducts = useMemo(
    () => (catalog?.products || []).filter((p) => !p.isCustomOrderTemplate),
    [catalog]
  );

  // Only show populated topics in the dropdown (defensive client guard matching backend)
  const countByTopic = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of selectableProducts) {
      if (!p.topicSlug) continue;
      map.set(p.topicSlug, (map.get(p.topicSlug) || 0) + 1);
    }
    return map;
  }, [selectableProducts]);

  const topics = useMemo(
    () => (catalog?.topics || []).filter((t) => (countByTopic.get(t.slug) || 0) > 0),
    [catalog, countByTopic]
  );

  const creditPacks = catalog?.creditPacksSummary || [];

  const topicBySlug = useMemo(() => {
    const map = new Map<string, InstantClarityTopicDTO>();
    for (const t of catalog?.topics || []) map.set(t.slug, t);
    return map;
  }, [catalog]);

  const productBySlug = useMemo(() => {
    const map = new Map<string, InstantClarityProductDTO>();
    for (const p of selectableProducts) map.set(p.slug, p);
    return map;
  }, [selectableProducts]);

  const activeTopic = activeTopicSlug ? topicBySlug.get(activeTopicSlug) || null : null;
  const selectedProduct = selectedProductSlug ? productBySlug.get(selectedProductSlug) || null : null;
  const selectedProductTopic = selectedProduct?.topicSlug
    ? topicBySlug.get(selectedProduct.topicSlug) || activeTopic
    : activeTopic;

  const searchResult = useMemo(
    () =>
      searchAndGroupPackages({
        products: selectableProducts,
        activeTopicSlug,
        query: searchQuery,
      }),
    [selectableProducts, activeTopicSlug, searchQuery]
  );

  // Count how many times each product slug is currently in the tray
  const trayCountBySlug = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of trayItems) {
      map.set(item.productSlug, (map.get(item.productSlug) || 0) + 1);
    }
    return map;
  }, [trayItems]);

  const totalTrayCredits = useMemo(
    () =>
      trayItems.reduce((sum, item) => {
        const live = productBySlug.get(item.productSlug);
        return sum + (live ? live.priceCredits : item.priceCredits);
      }, 0),
    [trayItems, productBySlug]
  );

  const formatPriceWithCurrency = useCallback(
    (credits: number): { creditsText: string; currencyText: string | null } => {
      const creditsText = `${credits.toLocaleString()} credits`;
      if (credits <= 0 || creditPacks.length === 0) {
        return { creditsText, currencyText: null };
      }
      const usd = deriveCurrencyEquivalent(credits, creditPacks, 'USD');
      const inr = deriveCurrencyEquivalent(credits, creditPacks, 'INR');
      if (usd && inr) {
        return {
          creditsText,
          currencyText: `≈ $${usd.amount.toFixed(2)} / ₹${Math.round(inr.amount).toLocaleString()}`,
        };
      }
      if (usd) return { creditsText, currencyText: `≈ $${usd.amount.toFixed(2)}` };
      if (inr) return { creditsText, currencyText: `≈ ₹${Math.round(inr.amount).toLocaleString()}` };
      return { creditsText, currencyText: null };
    },
    [creditPacks]
  );

  const selectedPrice = selectedProduct
    ? formatPriceWithCurrency(selectedProduct.priceCredits)
    : { creditsText: '', currencyText: null };

  const totalPrice = formatPriceWithCurrency(totalTrayCredits);
  const creditsBalance = appUser?.credits_balance ?? 0;
  const localShortfall =
    isAuthenticated && !effectivePreviewMode && totalTrayCredits > creditsBalance
      ? totalTrayCredits - creditsBalance
      : 0;

  const getIdempotencyKeyForPayload = (fingerprint: string): string => {
    if (idempotencyRef.current.fingerprint !== fingerprint) {
      idempotencyRef.current = {
        fingerprint,
        key: createLocalId(),
      };
    }
    return idempotencyRef.current.key;
  };

  // Topic dropdown handler — filters package list immediately, NEVER resets selection or refetches
  const handleSelectTopic = useCallback(
    (topicSlug: string | null) => {
      setMode('package');
      setActiveTopicSlug(topicSlug && topicSlug !== 'all' ? topicSlug : null);
      setSubmitError(null);
      setPreviewNotice(null);
      setTrayNotice(null);
      setInsufficientCredits(null);
      if (topicSlug) {
        trackEvent('topic_clicked', { topicSlug });
      }
    },
    [trackEvent]
  );

  // Select a package from the compact list to preview / configure
  const handleSelectPackage = useCallback(
    (product: InstantClarityProductDTO) => {
      setEditingTrayLocalId(null);
      setSelectedProductSlug(product.slug);
      setSheetContext('');
      setSheetIntake({});
      setSheetPartnerId('');
      setSheetError(null);
      setSheetNotice(null);
      setMobileSheetOpen(true);
      setConfirmedBatch(null);
      trackEvent('question_previewed', {
        topicSlug: product.topicSlug || activeTopicSlug,
        productSlug: product.slug,
      });
    },
    [trackEvent, activeTopicSlug]
  );

  // Open an existing tray item inside the inspector / mobile bottom sheet for editing
  const handleEditTrayItem = useCallback((item: ConsultationTrayItem) => {
    setMode('package');
    setEditingTrayLocalId(item.localId);
    setSelectedProductSlug(item.productSlug);
    setSheetContext(item.userContext || '');
    setSheetIntake({ ...(item.intakeAnswers || {}) });
    setSheetPartnerId(item.partnerProfileId || '');
    setSheetError(null);
    setSheetNotice(null);
    setMobileSheetOpen(true);
  }, []);

  const handleRemoveTrayItem = useCallback(
    (localId: string) => {
      setTrayItems((prev) => prev.filter((item) => item.localId !== localId));
      setSubmitError(null);
      setInsufficientCredits(null);
      setPreviewNotice(null);
      if (editingTrayLocalId === localId) {
        setEditingTrayLocalId(null);
        setSelectedProductSlug(null);
        setMobileSheetOpen(false);
      }
    },
    [editingTrayLocalId]
  );

  const handleCloseSheet = useCallback(() => {
    setMobileSheetOpen(false);
    setSheetError(null);
    setSheetNotice(null);
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setSelectedProductSlug(null);
      setEditingTrayLocalId(null);
    }
  }, []);

  const handleGoToLogin = useCallback(() => {
    writeDraft(
      {
        mode,
        activeTopicSlug,
        selectedProductSlug,
        customQuestionText,
        primaryProfileId,
        astrologyMode,
        trayItems,
      },
      draftStorageKey
    );
    const params = new URLSearchParams();
    if (activeTopicSlug) params.set('topic', activeTopicSlug);
    if (selectedProductSlug && mode === 'package') params.set('product', selectedProductSlug);
    const returnPath = `/app/reports${params.toString() ? `?${params.toString()}` : ''}`;
    navigate(`/app/login?redirect=${encodeURIComponent(returnPath)}`);
  }, [
    mode,
    activeTopicSlug,
    selectedProductSlug,
    customQuestionText,
    primaryProfileId,
    astrologyMode,
    trayItems,
    draftStorageKey,
    navigate,
  ]);

  // Add current sheet draft to the tray (or save changes if editing an existing card)
  const handleAddOrSaveToOrder = () => {
    if (!selectedProduct) return;
    const now = Date.now();
    if (now - addClickGuardRef.current < 320) return;
    addClickGuardRef.current = now;

    setSheetError(null);
    setSheetNotice(null);
    setSubmitError(null);
    setPreviewNotice(null);
    setInsufficientCredits(null);

    const validationError = validateItemForOrder({
      product: selectedProduct,
      primaryProfileId,
      partnerProfileId: sheetPartnerId,
      intakeAnswers: sheetIntake,
      requireProfiles: isAuthenticated || effectivePreviewMode,
    });
    if (validationError) {
      setSheetError(validationError);
      return;
    }

    const rowTopic = selectedProduct.topicSlug ? topicBySlug.get(selectedProduct.topicSlug) : null;

    if (editingTrayLocalId) {
      setTrayItems((prev) =>
        prev.map((item) =>
          item.localId === editingTrayLocalId
            ? {
                ...item,
                userContext: sheetContext.trim(),
                intakeAnswers: { ...sheetIntake },
                partnerProfileId: selectedProduct.requiresSynastry ? sheetPartnerId : '',
                priceCredits: selectedProduct.priceCredits,
              }
            : item
        )
      );
      setTrayNotice(`Updated "${selectedProduct.name}" in your order.`);
      setEditingTrayLocalId(null);
      setMobileSheetOpen(false);
      if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
        setSelectedProductSlug(null);
      }
      return;
    }

    if (trayItems.length >= MAX_TRAY_ITEMS) {
      setSheetError(`You can include up to ${MAX_TRAY_ITEMS} consultations in one order.`);
      return;
    }

    const newItem: ConsultationTrayItem = {
      localId: createLocalId(),
      productSlug: selectedProduct.slug,
      productId: selectedProduct.id,
      name: selectedProduct.name,
      topicName: rowTopic?.name || selectedProduct.topicName || null,
      customerQuestion: selectedProduct.customerQuestion,
      priceCredits: selectedProduct.priceCredits,
      requiresSynastry: selectedProduct.requiresSynastry,
      userContext: sheetContext.trim(),
      intakeAnswers: { ...sheetIntake },
      partnerProfileId: selectedProduct.requiresSynastry ? sheetPartnerId : '',
    };

    setTrayItems((prev) => [...prev, newItem]);
    setSheetContext('');
    setSheetIntake({});
    setSheetPartnerId('');
    setMobileSheetOpen(false);
    setTrayNotice(`Added "${selectedProduct.name}" to your order. Add another package or place your order below.`);
    setConfirmedBatch(null);
    trackEvent('personalise_started', {
      topicSlug: selectedProduct.topicSlug || activeTopicSlug,
      productSlug: selectedProduct.slug,
      metadata: { tray_size: trayItems.length + 1 },
    });

    // Gently bring order summary into view on desktop/mobile when adding the first item
    if (trayItems.length === 0) {
      window.setTimeout(() => {
        orderSummaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 120);
    }
  };

  // Shared server submission runner for both 1-item fast order and multi-package batch order
  const submitItems = async (
    itemsToOrder: Array<{
      product: InstantClarityProductDTO;
      partnerProfileId: string;
      userContext: string;
      intakeAnswers: Record<string, string | number | boolean>;
    }>,
    errorTarget: 'sheet' | 'summary'
  ) => {
    const setErr = errorTarget === 'sheet' ? setSheetError : setSubmitError;
    setErr(null);
    setInsufficientCredits(null);
    setPreviewNotice(null);
    setSheetNotice(null);

    if (itemsToOrder.length === 0) {
      setErr('Add at least one consultation package to place an order.');
      return;
    }

    for (const entry of itemsToOrder) {
      const validationError = validateItemForOrder({
        product: entry.product,
        primaryProfileId,
        partnerProfileId: entry.partnerProfileId,
        intakeAnswers: entry.intakeAnswers,
        requireProfiles: true,
      });
      if (validationError) {
        setErr(validationError);
        return;
      }
    }

    const totalCredits = itemsToOrder.reduce((sum, e) => sum + e.product.priceCredits, 0);

    if (effectivePreviewMode) {
      const notice =
        itemsToOrder.length === 1
          ? `Sample preview only — "${itemsToOrder[0].product.name}" (${totalCredits.toLocaleString()} credits) validated cleanly. No credits were charged.`
          : `Sample preview only — ${itemsToOrder.length} consultations (${totalCredits.toLocaleString()} credits total) validated cleanly. No credits were charged.`;
      if (errorTarget === 'sheet') setSheetNotice(notice);
      else setPreviewNotice(notice);
      return;
    }

    if (!isAuthenticated) {
      if (isPreviewMode) {
        setErr('This is a preview. Please sign in to unlock live analyses.');
      } else {
        handleGoToLogin();
      }
      return;
    }

    const fingerprint = computePayloadFingerprint({
      primaryProfileId,
      astrologyMode,
      items: itemsToOrder.map((e) => ({
        productId: e.product.id,
        partnerProfileId: e.product.requiresSynastry ? e.partnerProfileId : '',
        userContext: e.userContext,
        intakeAnswers: e.intakeAnswers,
      })),
    });
    const idempotencyKey = getIdempotencyKeyForPayload(fingerprint);

    setSubmitting(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required. Please sign in again.');

      const isBatch = itemsToOrder.length > 1;
      const endpoint = isBatch ? '/api/reports/orders/batch' : '/api/reports/orders';
      const payload = isBatch
        ? {
            idempotencyKey,
            sessionId: sessionIdRef.current,
            items: itemsToOrder.map((entry) => ({
              reportCatalogId: entry.product.id,
              profileId: primaryProfileId,
              partnerProfileId: entry.product.requiresSynastry ? entry.partnerProfileId : null,
              userQuestions: entry.userContext.trim() || null,
              intakeAnswers: entry.intakeAnswers,
              astrologyMode,
              sessionId: sessionIdRef.current,
            })),
          }
        : {
            idempotencyKey,
            sessionId: sessionIdRef.current,
            reportCatalogId: itemsToOrder[0].product.id,
            profileId: primaryProfileId,
            partnerProfileId: itemsToOrder[0].product.requiresSynastry
              ? itemsToOrder[0].partnerProfileId
              : null,
            userQuestions: itemsToOrder[0].userContext.trim() || null,
            intakeAnswers: itemsToOrder[0].intakeAnswers,
            astrologyMode,
          };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (res.status === 402) {
        const reqCredits = Number(data.requiredCredits ?? data.required ?? totalCredits);
        const availCredits = Number(data.availableCredits ?? data.available ?? creditsBalance);
        setInsufficientCredits({ required: reqCredits, available: availCredits });
        setErr(
          data.error ||
            `Insufficient credits. You need ${reqCredits.toLocaleString()} credits (available: ${availCredits.toLocaleString()}).`
        );
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Could not start your consultation order. Please try again.');
      }

      const returnedOrders = isBatch
        ? Array.isArray(data.orders)
          ? (data.orders as Array<{ id: string; status?: string; credits_charged?: number; report_catalog_id?: string; partner_profile_id?: string | null }>)
          : []
        : data.order
        ? [data.order as { id: string; status?: string; credits_charged?: number; report_catalog_id?: string; partner_profile_id?: string | null }]
        : [];

      const totalCharged = Number(data.totalCreditsCharged ?? totalCredits);

      trackEvent('purchased', {
        topicSlug: itemsToOrder[0].product.topicSlug || activeTopicSlug,
        productSlug: itemsToOrder[0].product.slug,
        metadata: {
          item_count: itemsToOrder.length,
          credits: totalCharged,
          is_batch: isBatch,
        },
      });

      // Reset draft + rotate idempotency key for any future separate order
      clearDraft(draftStorageKey);
      idempotencyRef.current = { fingerprint: '', key: createLocalId() };
      setTrayItems([]);
      setTrayNotice(null);
      setMobileSheetOpen(false);
      setSelectedProductSlug(null);
      setEditingTrayLocalId(null);
      void refreshUser();

      if (onOrderCreated) {
        onOrderCreated({
          batchId: data.batchId || null,
          orders: returnedOrders,
          totalCreditsCharged: totalCharged,
        });
        return;
      }

      if (!isBatch && returnedOrders[0]?.id) {
        navigate(`/app/reports/${returnedOrders[0].id}`);
        return;
      }

      // Multi-package consolidated confirmation screen
      setConfirmedBatch({
        batchId: typeof data.batchId === 'string' ? data.batchId : null,
        totalCreditsCharged: totalCharged,
        orders: returnedOrders.map((ord, idx) => {
          const matchedInput = itemsToOrder[idx];
          const partnerProf = matchedInput?.partnerProfileId
            ? profiles.find((p) => p.id === matchedInput.partnerProfileId)
            : null;
          return {
            id: ord.id,
            productName: matchedInput?.product.name || `Consultation ${idx + 1}`,
            creditsCharged: Number(ord.credits_charged ?? matchedInput?.product.priceCredits ?? 0),
            status: ord.status || 'queued',
            partnerProfileName: partnerProf?.name || null,
          };
        }),
      });
    } catch (err) {
      setErr(err instanceof Error ? err.message : 'Checkout failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOrderNowFromSheet = () => {
    if (!selectedProduct) return;
    void submitItems(
      [
        {
          product: selectedProduct,
          partnerProfileId: sheetPartnerId,
          userContext: sheetContext,
          intakeAnswers: sheetIntake,
        },
      ],
      'sheet'
    );
  };

  const handlePlaceConsolidatedOrder = () => {
    const resolved: Array<{
      product: InstantClarityProductDTO;
      partnerProfileId: string;
      userContext: string;
      intakeAnswers: Record<string, string | number | boolean>;
    }> = [];

    for (const item of trayItems) {
      const product = productBySlug.get(item.productSlug);
      if (!product) {
        setSubmitError(`"${item.name}" is no longer available. Please remove it to continue.`);
        return;
      }
      resolved.push({
        product,
        partnerProfileId: item.partnerProfileId,
        userContext: item.userContext,
        intakeAnswers: item.intakeAnswers,
      });
    }

    void submitItems(resolved, 'summary');
  };

  const handleCustomContinue = () => {
    setCustomFeedback(null);
    const trimmed = customQuestionText.trim();
    if (trimmed.length < 10) {
      setCustomFeedback('Write a short sentence describing what you would like to understand.');
      return;
    }
    setCustomFeedback(
      'Your custom question is saved here. Custom scope confirmation and pricing will be connected next — no credits have been charged.'
    );
  };

  if (loadingCatalog) {
    return (
      <div
        className="max-w-[720px] rounded-[24px] border border-[#3D3830]/12 px-6 py-16 text-center space-y-2.5"
        style={CONSOLE_SURFACE_STYLE}
      >
        <Loader2 className="h-5 w-5 animate-spin text-[#9A7C44] mx-auto" />
        <p className="text-sm text-[#5C5449]">Loading investigations…</p>
      </div>
    );
  }

  if (catalogError || !catalog || selectableProducts.length === 0) {
    return (
      <div
        className="max-w-[720px] rounded-[24px] border border-[#3D3830]/12 px-6 py-12 text-center space-y-1.5"
        style={CONSOLE_SURFACE_STYLE}
      >
        <p className="font-cc-display text-xl text-[#3D3830]">Reports are temporarily unavailable</p>
        <p className="text-xs text-[#8B8275]">
          {catalogError || 'No active report topics are configured yet.'}
        </p>
      </div>
    );
  }

  const primaryProfile = profiles.find((p) => p.id === primaryProfileId) || null;
  const profileOptions = profiles.map((p) => ({
    value: p.id,
    label: formatProfileLabel(p),
  }));

  const currentListLabel = activeTopic ? activeTopic.name : 'All Topics';
  const currentListCount = activeTopic
    ? countByTopic.get(activeTopic.slug) || 0
    : selectableProducts.length;

  const renderPackageRow = (product: InstantClarityProductDTO, showTopicLabel = false) => {
    const rowTopic = product.topicSlug ? topicBySlug.get(product.topicSlug) || null : null;
    const isSelected = selectedProductSlug === product.slug && !editingTrayLocalId;
    const inOrderCount = trayCountBySlug.get(product.slug) || 0;

    return (
      <button
        key={product.slug}
        type="button"
        onClick={() => handleSelectPackage(product)}
        className={`w-full min-h-[54px] px-3 py-2.5 flex items-center justify-between gap-3 text-left transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.992] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#9A7C44] ${
          isSelected
            ? 'bg-[#E6DEC9]/90 text-[#2E2A24]'
            : 'hover:bg-[#FAF7F2]/90 text-[#3D3830]'
        }`}
      >
        <div className="flex items-start gap-3 min-w-0">
          <DimensionalIconBadge topic={rowTopic} size="sm" className="mt-0.5" />
          <div className="min-w-0">
            <span className="block text-[14px] font-medium leading-snug line-clamp-2 break-words">
              {product.name}
            </span>
            <span className="flex items-center gap-1.5 text-[11px] text-[#8B8275] leading-tight mt-0.5 flex-wrap">
              {showTopicLabel && rowTopic && <span>{rowTopic.name}</span>}
              {product.requiresSynastry && (
                <>
                  {showTopicLabel && rowTopic && <span aria-hidden="true">·</span>}
                  <span className="inline-flex items-center gap-1 text-[#6E6559]">
                    <Users className="h-3 w-3" />
                    Dual chart
                  </span>
                </>
              )}
              {inOrderCount > 0 && (
                <>
                  {(showTopicLabel && rowTopic) || product.requiresSynastry ? (
                    <span aria-hidden="true">·</span>
                  ) : null}
                  <span className="font-medium text-[#2D6A4F]">
                    {inOrderCount === 1 ? 'In order' : `In order ×${inOrderCount}`}
                  </span>
                </>
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`font-mono tabular-nums text-[13px] ${
              isSelected ? 'font-semibold text-[#3D3830]' : 'font-medium text-[#7A7164]'
            }`}
          >
            {product.priceCredits.toLocaleString()}
          </span>
        </div>
      </button>
    );
  };

  // Multi-package consolidated confirmation state
  if (confirmedBatch) {
    return (
      <section
        className="max-w-[680px] rounded-[24px] border border-[#2D6A4F]/25 p-5 sm:p-6 space-y-5"
        style={CONSOLE_SURFACE_STYLE}
        aria-label="Order confirmation"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 text-[#2D6A4F] shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-1">
            <h2 className="font-cc-display text-2xl font-semibold text-[#3D3830] leading-tight">
              Your {confirmedBatch.orders.length} consultations are queued
            </h2>
            <p className="text-xs text-[#5C5449] leading-relaxed">
              Each consultation runs independently with its own verification and history entry.
              {confirmedBatch.batchId && (
                <>
                  {' '}
                  Order ref:{' '}
                  <span className="font-mono text-[#3D3830]">
                    {confirmedBatch.batchId.slice(0, 8)}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] divide-y divide-[#3D3830]/8 overflow-hidden">
          {confirmedBatch.orders.map((ord) => (
            <Link
              key={ord.id}
              to={`/app/reports/${ord.id}`}
              className="flex items-center justify-between gap-3 p-4 hover:bg-[#F4EFE6] transition-colors"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-semibold text-[#3D3830] break-words">
                  {ord.productName}
                </p>
                <p className="text-xs text-[#8B8275]">
                  <span className="capitalize">{ord.status}</span>
                  {ord.partnerProfileName && <span> · Partner: {ord.partnerProfileName}</span>}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">
                    {ord.creditsCharged.toLocaleString()} credits
                  </span>
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3D3830] shrink-0">
                Open
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1 border-t border-[#3D3830]/10">
          <span className="text-xs text-[#5C5449]">Total charged</span>
          <span className="font-mono tabular-nums text-base font-semibold text-[#3D3830]">
            {confirmedBatch.totalCreditsCharged.toLocaleString()} credits
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <Link
            to="/app/reports?tab=history"
            className="flex-1 min-h-[46px] rounded-[14px] px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#FAF7F2]"
            style={{
              background: 'linear-gradient(180deg, #5A5248 0%, #443E37 52%, #35302A 100%)',
            }}
          >
            View Your Analyses
          </Link>
          <button
            type="button"
            onClick={() => setConfirmedBatch(null)}
            className="min-h-[46px] rounded-[14px] border border-[#3D3830]/16 bg-[#FDFBF7] px-5 text-sm font-semibold text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
          >
            Start Another Order
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {/* Preserved Raycast Desktop Split Architecture + Reliable Portal Bottom Sheet on Mobile */}
      <div
        className={
          mode === 'package'
            ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] gap-5 items-start'
            : 'max-w-[700px]'
        }
      >
        {/* Main Unified Tactile Console */}
        <section
          className="rounded-[24px] border border-[#3D3830]/14 p-4 sm:p-5 space-y-4 min-w-0"
          style={CONSOLE_SURFACE_STYLE}
        >
          {/* Prominent Tactile Mode Switcher: Package | Custom */}
          <div
            role="tablist"
            aria-label="Analysis mode"
            className="grid grid-cols-2 gap-1 p-1 rounded-[15px]"
            style={RECESSED_TRAY_STYLE}
          >
            {(['package', 'custom'] as const).map((tabKey) => {
              const active = mode === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setMode(tabKey);
                    setCustomFeedback(null);
                  }}
                  className={`min-h-[42px] rounded-[11px] px-4 text-[13.5px] font-semibold tracking-[-0.01em] whitespace-nowrap transition-[transform,background-color,color,box-shadow] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:translate-y-[0.5px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7C44] ${
                    active ? 'text-[#FAF7F2]' : 'text-[#6E6559] hover:text-[#3D3830]'
                  }`}
                  style={
                    active
                      ? {
                          background:
                            'linear-gradient(180deg, #5A5248 0%, #443E37 58%, #36312B 100%)',
                          boxShadow:
                            'inset 0 1px 0 rgba(255,250,240,0.22), 0 3px 8px -2px rgba(45,40,34,0.34), 0 1px 2px rgba(45,40,34,0.2)',
                        }
                      : undefined
                  }
                >
                  {tabKey === 'package' ? 'Package' : 'Custom'}
                </button>
              );
            })}
          </div>

          {/* PACKAGE MODE — Full-Width Topic Dropdown + Compact Searchable List */}
          {mode === 'package' && (
            <div className="space-y-3">
              {/* Full-Width Topic Dropdown (replaces horizontal topic pills; never hidden on focus) */}
              <TopicDropdown
                topics={topics}
                value={activeTopicSlug}
                totalCount={selectableProducts.length}
                countByTopic={countByTopic}
                onChange={handleSelectTopic}
              />

              {/* Integrated Raycast Search + Scrollable Product Tray */}
              <div
                className="rounded-[18px] overflow-hidden border border-[#3D3830]/14"
                style={{
                  background: '#FAF7F2',
                  boxShadow:
                    'inset 0 1.5px 4px rgba(56,52,46,0.08), 0 1px 0 rgba(255,255,255,0.75)',
                }}
              >
                {/* Search Bar (titles, tags, opening hooks & deliverables) */}
                <div className="relative flex items-center border-b border-[#3D3830]/10 bg-[#F4EFE6]/70">
                  <Search
                    className="absolute left-3.5 h-4 w-4 text-[#8B8275] pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      activeTopic
                        ? `Search ${activeTopic.name}…`
                        : 'Search all consultations…'
                    }
                    aria-label="Search consultation packages"
                    className="w-full min-h-[48px] bg-transparent pl-10 pr-10 text-[14px] text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        searchInputRef.current?.focus();
                      }}
                      aria-label="Clear search"
                      className="absolute right-2 h-8 w-8 rounded-full inline-flex items-center justify-center text-[#8B8275] hover:text-[#3D3830] hover:bg-[#3D3830]/8 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* List Header */}
                <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-[#F1ECE3]/55 border-b border-[#3D3830]/8 text-[11.5px] font-medium text-[#7A7164]">
                  <span className="truncate">
                    {searchResult.isSearching
                      ? `${currentListLabel} · ${searchResult.primaryMatches.length} match${
                          searchResult.primaryMatches.length === 1 ? '' : 'es'
                        }`
                      : `${currentListLabel} · ${currentListCount} package${
                          currentListCount === 1 ? '' : 's'
                        }`}
                  </span>
                  <span className="shrink-0">Credits</span>
                </div>

                {/* Internally Scrollable Product Rows */}
                <div className="max-h-[46dvh] lg:max-h-[52dvh] overflow-y-auto overscroll-contain divide-y divide-[#3D3830]/7">
                  {searchResult.primaryGroups.length > 0 ? (
                    searchResult.primaryGroups.map((group, gIdx) => (
                      <div
                        key={group.groupLabel || `group-${gIdx}`}
                        className="divide-y divide-[#3D3830]/6"
                      >
                        {group.groupLabel && (
                          <div className="px-3.5 pt-2.5 pb-1 text-[11px] font-semibold tracking-[0.01em] text-[#8B8275] bg-[#FAF7F2]/95">
                            {group.groupLabel}
                          </div>
                        )}
                        {group.items.map((prod) =>
                          renderPackageRow(prod, !activeTopic)
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-8 text-center space-y-1">
                      <p className="text-[13px] font-medium text-[#3D3830]">
                        {searchResult.isSearching
                          ? `No matches in ${currentListLabel}`
                          : `No packages listed in ${currentListLabel} yet`}
                      </p>
                      <p className="text-xs text-[#8B8275]">
                        {searchResult.isSearching
                          ? searchResult.otherTopicMatches.length > 0
                            ? 'See matching investigations in other topics below.'
                            : 'Try another keyword, switch to All Topics, or ask a custom question.'
                          : 'Choose another topic above, or switch to Custom.'}
                      </p>
                    </div>
                  )}

                  {/* Secondary matches from other topics when filtered to a single topic */}
                  {searchResult.isSearching && searchResult.otherTopicMatches.length > 0 && (
                    <div className="border-t border-[#3D3830]/12 bg-[#F4EFE6]/45">
                      <div className="px-3.5 py-2 text-[11px] font-semibold text-[#7A7164] border-b border-[#3D3830]/8">
                        Matches in other topics
                      </div>
                      <div className="divide-y divide-[#3D3830]/6">
                        {searchResult.otherTopicMatches.map((prod) =>
                          renderPackageRow(prod, true)
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Quiet Footer Bar */}
                <div className="px-3.5 py-2 bg-[#F1ECE3]/65 border-t border-[#3D3830]/8 flex items-center justify-between gap-2 text-[11.5px] text-[#8B8275]">
                  <span>
                    {trayItems.length > 0
                      ? `${trayItems.length} in your order · tap to add more`
                      : 'Tap any package to review & add'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('custom');
                      setCustomFeedback(null);
                    }}
                    className="inline-flex items-center gap-0.5 font-medium text-[#5C5449] hover:text-[#3D3830] shrink-0 cursor-pointer"
                  >
                    <span>Ask custom</span>
                    <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {/* Quiet inline feedback when item added/updated */}
              {trayNotice && (
                <div className="rounded-xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-3.5 py-2.5 text-xs text-[#1F4B37] flex items-center justify-between gap-2">
                  <span>{trayNotice}</span>
                  <button
                    type="button"
                    onClick={() => setTrayNotice(null)}
                    aria-label="Dismiss notice"
                    className="text-[#1F4B37]/70 hover:text-[#1F4B37] shrink-0 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* CUSTOM MODE: Clean, Distraction-Free Writing Surface */}
          {mode === 'custom' && (
            <div className="space-y-4 pt-1">
              <div className="space-y-2">
                <label
                  htmlFor="cc-custom-question"
                  className="block font-cc-display text-lg font-semibold tracking-[-0.015em] text-[#3D3830]"
                >
                  What would you like to understand?
                </label>
                <textarea
                  id="cc-custom-question"
                  rows={5}
                  value={customQuestionText}
                  onChange={(e) => {
                    setCustomQuestionText(e.target.value);
                    if (customFeedback) setCustomFeedback(null);
                  }}
                  placeholder="Write your question in your own words…"
                  className="w-full rounded-[16px] border border-[#3D3830]/16 px-4 py-3.5 text-[14.5px] leading-relaxed text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#4A453D]/45 transition-colors resize-y"
                  style={RECESSED_TRAY_STYLE}
                />
              </div>

              {/* Compact Profile Row */}
              <div className="space-y-2">
                {isAuthenticated || effectivePreviewMode ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setCustomProfileExpanded((prev) => !prev)}
                      className="w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 -mx-2.5 text-[13px] text-[#3D3830] hover:bg-[#3D3830]/5 transition-colors cursor-pointer min-h-[42px]"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <User className="h-3.5 w-3.5 text-[#8B8275] shrink-0" />
                        <span className="font-medium truncate">
                          Profile: {formatProfileShort(primaryProfile)}
                        </span>
                      </span>
                      <ChevronRight
                        className={`h-3.5 w-3.5 text-[#8B8275] transition-transform duration-150 ${
                          customProfileExpanded ? 'rotate-90' : ''
                        }`}
                      />
                    </button>
                    {customProfileExpanded && profileOptions.length > 0 && (
                      <div className="pt-1">
                        <CustomSelect
                          value={primaryProfileId}
                          onChange={setPrimaryProfileId}
                          options={profileOptions}
                          placeholder="Select birth profile"
                          searchable={profileOptions.length > 5}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleGoToLogin}
                    className="text-xs font-medium text-[#5C5449] hover:text-[#3D3830] underline underline-offset-2 cursor-pointer"
                  >
                    Sign in to select your birth profile
                  </button>
                )}
              </div>

              {customFeedback && (
                <div className="rounded-xl border border-[#B8965A]/30 bg-[#F5EFE3] px-3.5 py-2.5 text-xs text-[#5E4A24] leading-relaxed">
                  {customFeedback}
                </div>
              )}

              <button
                type="button"
                onClick={handleCustomContinue}
                className="w-full min-h-[48px] inline-flex items-center justify-center rounded-[14px] px-5 py-3 text-[14.5px] font-semibold text-[#FAF7F2] whitespace-nowrap transition-[transform,box-shadow] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:translate-y-[1.5px] cursor-pointer"
                style={{
                  background: 'linear-gradient(180deg, #5A5248 0%, #443E37 52%, #35302A 100%)',
                  boxShadow:
                    'inset 0 1px 0 rgba(255,250,240,0.22), inset 0 -1.5px 0 rgba(28,24,20,0.45), 0 6px 14px -4px rgba(45,40,34,0.38), 0 2px 4px rgba(45,40,34,0.18)',
                }}
              >
                Continue
              </button>
            </div>
          )}
        </section>

        {/* Desktop Raycast Split Inspector Pane */}
        {mode === 'package' && (
          <PackageDetailSheet
            mode="inspector"
            product={selectedProduct}
            topic={selectedProductTopic}
            instanceKey={editingTrayLocalId || selectedProduct?.slug || null}
            isEditingExisting={Boolean(editingTrayLocalId)}
            existingCopyCount={
              selectedProduct ? trayCountBySlug.get(selectedProduct.slug) || 0 : 0
            }
            onClose={handleCloseSheet}
            isAuthenticated={isAuthenticated}
            effectivePreviewMode={effectivePreviewMode}
            profiles={profiles}
            profilesLoading={profilesLoading}
            primaryProfileId={primaryProfileId}
            onPrimaryProfileChange={setPrimaryProfileId}
            partnerProfileId={sheetPartnerId}
            onPartnerProfileChange={setSheetPartnerId}
            astrologyMode={astrologyMode}
            onAstrologyModeChange={setAstrologyMode}
            contextText={sheetContext}
            onContextTextChange={setSheetContext}
            intakeAnswers={sheetIntake}
            onIntakeAnswerChange={(fieldId, val) =>
              setSheetIntake((prev) => ({ ...prev, [fieldId]: val }))
            }
            priceCreditsText={selectedPrice.creditsText}
            currencyEstimateText={selectedPrice.currencyText}
            creditsBalance={creditsBalance}
            submitting={submitting}
            sheetError={sheetError}
            insufficientCredits={insufficientCredits}
            previewNotice={sheetNotice}
            onAddOrSaveToOrder={handleAddOrSaveToOrder}
            onOrderNow={handleOrderNowFromSheet}
            trayCount={trayItems.length}
            trayFull={trayItems.length >= MAX_TRAY_ITEMS}
            onSignIn={handleGoToLogin}
          />
        )}
      </div>

      {/* Compact Multi-Package Order Tray + Shared Birth Details + Consolidated Summary */}
      {mode === 'package' && trayItems.length > 0 && (
        <section
          ref={orderSummaryRef}
          aria-label="Your consultation order"
          className="rounded-[24px] border border-[#3D3830]/14 p-4 sm:p-5 space-y-5 max-w-[780px]"
          style={CONSOLE_SURFACE_STYLE}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-cc-display text-lg sm:text-xl font-semibold text-[#3D3830] leading-tight">
                Your Order ({trayItems.length})
              </h2>
              <p className="text-xs text-[#8B8275] mt-0.5">
                Each package runs independently with its own context, verification, and report.
              </p>
            </div>
            {trayItems.length < MAX_TRAY_ITEMS && (
              <button
                type="button"
                onClick={() => {
                  searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  searchInputRef.current?.focus();
                }}
                className="min-h-[38px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7] shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add another</span>
              </button>
            )}
          </div>

          {/* Compact Editable Consultation Cards */}
          <div className="space-y-2.5">
            {trayItems.map((item, idx) => {
              const liveProduct = productBySlug.get(item.productSlug);
              const itemTopic = liveProduct?.topicSlug
                ? topicBySlug.get(liveProduct.topicSlug) || null
                : null;
              const partnerProfile = item.partnerProfileId
                ? profiles.find((p) => p.id === item.partnerProfileId) || null
                : null;
              const itemPrice = liveProduct ? liveProduct.priceCredits : item.priceCredits;
              const synastryIssue =
                item.requiresSynastry &&
                (isAuthenticated || effectivePreviewMode) &&
                (!item.partnerProfileId || item.partnerProfileId === primaryProfileId);
              const intakeCount = Object.values(item.intakeAnswers || {}).filter(
                (v) => v !== undefined && v !== null && String(v).trim() !== ''
              ).length;

              return (
                <div
                  key={item.localId}
                  className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <DimensionalIconBadge topic={itemTopic} size="sm" className="mt-0.5" />
                    <div className="min-w-0 space-y-1">
                      <p className="text-[13.5px] font-semibold text-[#3D3830] leading-snug break-words">
                        {item.name}
                      </p>
                      <p className="text-[11.5px] text-[#8B8275] flex items-center gap-1.5 flex-wrap">
                        <span>#{idx + 1}</span>
                        {item.topicName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.topicName}</span>
                          </>
                        )}
                        {item.requiresSynastry && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className={synastryIssue ? 'text-[#7A3E36] font-medium' : 'text-[#5C5449]'}>
                              {partnerProfile
                                ? `Partner: ${partnerProfile.name}`
                                : 'Partner chart needed'}
                            </span>
                          </>
                        )}
                        {intakeCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {intakeCount} intake detail{intakeCount === 1 ? '' : 's'}
                            </span>
                          </>
                        )}
                      </p>
                      {item.userContext.trim() && (
                        <p className="text-xs text-[#5C5449] line-clamp-2 leading-relaxed pt-0.5">
                          “{item.userContext.trim()}”
                        </p>
                      )}
                      {synastryIssue && (
                        <p className="text-[11.5px] font-medium text-[#7A3E36]">
                          Tap Edit to pick a distinct partner profile for this consultation.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-[#3D3830]/8">
                    <span className="font-mono tabular-nums text-[13.5px] font-semibold text-[#3D3830]">
                      {itemPrice.toLocaleString()} credits
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEditTrayItem(item)}
                        aria-label={`Edit ${item.name}`}
                        className="min-h-[36px] px-2.5 rounded-lg border border-[#3D3830]/14 bg-[#FAF7F2] hover:bg-[#EAE3D7] inline-flex items-center gap-1 text-xs font-medium text-[#3D3830] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveTrayItem(item.localId)}
                        aria-label={`Remove ${item.name}`}
                        className="min-h-[36px] w-9 rounded-lg hover:bg-[#7A3E36]/10 inline-flex items-center justify-center text-[#8B8275] hover:text-[#7A3E36] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Shared Primary Birth Details */}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <User className="h-4 w-4 text-[#8B7355] shrink-0" />
                <p className="text-xs font-semibold text-[#3D3830]">
                  Shared Primary Birth Details
                </p>
              </div>
              {(isAuthenticated || effectivePreviewMode) && profiles.length > 0 && (
                <button
                  type="button"
                  onClick={() => setEditingSharedProfile((prev) => !prev)}
                  className="min-h-[34px] rounded-lg border border-[#3D3830]/14 bg-[#FDFBF7] px-3 text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
                >
                  {editingSharedProfile ? 'Done' : 'Change'}
                </button>
              )}
            </div>

            {isAuthenticated || effectivePreviewMode ? (
              profilesLoading ? (
                <p className="text-xs text-[#8B8275] inline-flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Loading profiles…
                </p>
              ) : profiles.length === 0 ? (
                <div className="flex items-center justify-between gap-2 text-xs text-[#5C5449]">
                  <span>No birth profile yet.</span>
                  <Link
                    to="/app/profiles"
                    className="inline-flex items-center gap-1 font-semibold text-[#3D3830] underline underline-offset-2"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Add profile
                  </Link>
                </div>
              ) : !editingSharedProfile && primaryProfile ? (
                <p className="text-xs text-[#5C5449] leading-relaxed">
                  <strong className="font-semibold text-[#3D3830]">{primaryProfile.name}</strong>
                  {primaryProfile.is_default && ' (You)'} ·{' '}
                  {astrologyMode === 'western' ? 'Western Tropical' : 'Vedic Lahiri'} ·{' '}
                  <span className="tabular-nums">
                    {formatBirthDateDisplay(primaryProfile.birth_date)}
                  </span>
                  ,{' '}
                  <span className="tabular-nums">
                    {formatBirthTimeDisplay(primaryProfile.birth_time)}
                  </span>
                  , {formatBirthPlaceDisplay(primaryProfile)}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <div>
                    <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                      Primary birth profile
                    </label>
                    <CustomSelect
                      value={primaryProfileId}
                      onChange={(val) => {
                        setPrimaryProfileId(val);
                        setEditingSharedProfile(false);
                      }}
                      options={profileOptions}
                      placeholder="Select birth profile"
                      searchable={profileOptions.length > 5}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                      Tradition
                    </label>
                    <CustomSelect
                      value={astrologyMode}
                      onChange={(val) => setAstrologyMode(val === 'western' ? 'western' : 'vedic')}
                      options={[
                        { value: 'vedic', label: 'Vedic Astrology · Lahiri' },
                        { value: 'western', label: 'Western Astrology · Tropical' },
                      ]}
                    />
                  </div>
                </div>
              )
            ) : (
              <button
                type="button"
                onClick={handleGoToLogin}
                className="text-xs font-semibold text-[#3D3830] underline underline-offset-2 cursor-pointer"
              >
                Sign in to select your birth profile
              </button>
            )}
          </div>

          {/* Notices & Errors */}
          {previewNotice && (
            <div className="rounded-xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-3.5 py-2.5 text-xs text-[#1F4B37]">
              {previewNotice}
            </div>
          )}

          {submitError && (
            <div className="rounded-xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-3.5 py-2.5 text-xs text-[#7A3E36] space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
              {insufficientCredits && (
                <Link
                  to="/app/billing"
                  className="inline-flex items-center justify-center rounded-lg bg-[#4A453D] px-3 py-1.5 text-xs font-medium text-[#FAF7F2]"
                >
                  Top up credits
                </Link>
              )}
            </div>
          )}

          {/* Consolidated Total & Single Checkout Button */}
          <div className="border-t border-[#3D3830]/10 pt-4 space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#5C5449]">
                  Total · {trayItems.length} consultation{trayItems.length === 1 ? '' : 's'}
                </p>
                {totalPrice.currencyText && (
                  <p className="text-[11px] text-[#8B8275] mt-0.5">{totalPrice.currencyText}</p>
                )}
              </div>
              <div className="text-right">
                <p className="font-mono tabular-nums text-lg font-semibold text-[#3D3830]">
                  {totalPrice.creditsText}
                </p>
                {isAuthenticated && !effectivePreviewMode && (
                  <p
                    className={`text-[11px] font-mono tabular-nums ${
                      localShortfall > 0 ? 'text-[#7A3E36] font-medium' : 'text-[#8B8275]'
                    }`}
                  >
                    Balance {creditsBalance.toLocaleString()}
                    {localShortfall > 0
                      ? ` · Short by ${localShortfall.toLocaleString()}`
                      : ''}
                  </p>
                )}
              </div>
            </div>

            {localShortfall > 0 && !submitError && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#7A3E36]/20 bg-[#7A3E36]/6 px-3.5 py-2.5 text-xs text-[#7A3E36]">
                <span>You need {localShortfall.toLocaleString()} more credits to place this order.</span>
                <Link
                  to="/app/billing"
                  className="shrink-0 rounded-lg bg-[#4A453D] px-3 py-1.5 text-xs font-medium text-[#FAF7F2]"
                >
                  Top up
                </Link>
              </div>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={
                isAuthenticated || effectivePreviewMode
                  ? handlePlaceConsolidatedOrder
                  : handleGoToLogin
              }
              className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-[14px] px-5 py-3 text-[15px] font-semibold text-[#FAF7F2] whitespace-nowrap transition-[transform,box-shadow,filter] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:translate-y-[1.5px] disabled:opacity-55 cursor-pointer"
              style={{
                background: 'linear-gradient(180deg, #5A5248 0%, #443E37 52%, #35302A 100%)',
                boxShadow:
                  'inset 0 1px 0 rgba(255,250,240,0.22), inset 0 -1.5px 0 rgba(28,24,20,0.45), 0 6px 14px -4px rgba(45,40,34,0.38), 0 2px 4px rgba(45,40,34,0.18)',
              }}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Placing your order…</span>
                </>
              ) : isAuthenticated || effectivePreviewMode ? (
                <span>
                  Place Order · {totalTrayCredits.toLocaleString()} credits
                </span>
              ) : (
                <span>Sign in to Place Order</span>
              )}
            </button>
          </div>
        </section>
      )}

      {/* Mobile Bottom Sheet (Portal-mounted, fixed pricing/action footer) */}
      {mode === 'package' && mobileSheetOpen && selectedProduct && (
        <PackageDetailSheet
          mode="sheet"
          product={selectedProduct}
          topic={selectedProductTopic}
          instanceKey={editingTrayLocalId || selectedProduct.slug}
          isEditingExisting={Boolean(editingTrayLocalId)}
          existingCopyCount={trayCountBySlug.get(selectedProduct.slug) || 0}
          onClose={handleCloseSheet}
          isAuthenticated={isAuthenticated}
          effectivePreviewMode={effectivePreviewMode}
          profiles={profiles}
          profilesLoading={profilesLoading}
          primaryProfileId={primaryProfileId}
          onPrimaryProfileChange={setPrimaryProfileId}
          partnerProfileId={sheetPartnerId}
          onPartnerProfileChange={setSheetPartnerId}
          astrologyMode={astrologyMode}
          onAstrologyModeChange={setAstrologyMode}
          contextText={sheetContext}
          onContextTextChange={setSheetContext}
          intakeAnswers={sheetIntake}
          onIntakeAnswerChange={(fieldId, val) =>
            setSheetIntake((prev) => ({ ...prev, [fieldId]: val }))
          }
          priceCreditsText={selectedPrice.creditsText}
          currencyEstimateText={selectedPrice.currencyText}
          creditsBalance={creditsBalance}
          submitting={submitting}
          sheetError={sheetError}
          insufficientCredits={insufficientCredits}
          previewNotice={sheetNotice}
          onAddOrSaveToOrder={handleAddOrSaveToOrder}
          onOrderNow={handleOrderNowFromSheet}
          trayCount={trayItems.length}
          trayFull={trayItems.length >= MAX_TRAY_ITEMS}
          onSignIn={handleGoToLogin}
        />
      )}
    </div>
  );
};

export default UniversalConsultationForm;
