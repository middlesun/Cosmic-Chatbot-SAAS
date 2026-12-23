import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  User,
  Users,
  X,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import { useAuth } from '../app/AuthContext';
import { deriveCurrencyEquivalent } from '../../lib/instantClaritySchema';
import PackageDetailSheet from './PackageDetailSheet';
import { searchAndGroupPackages } from './searchPackages';
import { DimensionalIconBadge, renderTopicIcon, resolveTopicTheme } from './topicVisuals';
import type {
  InstantClarityCatalogResponse,
  InstantClarityProductDTO,
  InstantClarityTopicDTO,
  SimpleProfileOption,
} from './types';

const DRAFT_STORAGE_KEY = 'cc_instant_clarity_draft_v2';
const PREVIEW_DRAFT_STORAGE_KEY = 'cc_instant_clarity_preview_draft_v2';
const SESSION_STORAGE_KEY = 'cc_instant_clarity_session_id';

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
  contextByProduct: Record<string, string>;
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

function readDraft(storageKey: string): SavedDraftState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedDraftState>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      mode: parsed.mode === 'custom' ? 'custom' : 'package',
      activeTopicSlug: typeof parsed.activeTopicSlug === 'string' ? parsed.activeTopicSlug : null,
      selectedProductSlug:
        typeof parsed.selectedProductSlug === 'string' ? parsed.selectedProductSlug : null,
      customQuestionText:
        typeof parsed.customQuestionText === 'string' ? parsed.customQuestionText : '',
      contextByProduct:
        parsed.contextByProduct && typeof parsed.contextByProduct === 'object'
          ? (parsed.contextByProduct as Record<string, string>)
          : {},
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
  const initialDraft = useMemo(() => readDraft(draftStorageKey), [draftStorageKey]);

  // Catalog state
  const [catalog, setCatalog] = useState<InstantClarityCatalogResponse | null>(catalogOverride);
  const [loadingCatalog, setLoadingCatalog] = useState(!catalogOverride);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Mode & Discovery state
  const [mode, setMode] = useState<'package' | 'custom'>(
    initialProductSlug || initialTopicSlug ? 'package' : initialDraft?.mode || 'package'
  );
  const [activeTopicSlug, setActiveTopicSlug] = useState<string | null>(
    initialTopicSlug || initialDraft?.activeTopicSlug || null
  );
  const [selectedProductSlug, setSelectedProductSlug] = useState<string | null>(
    initialProductSlug || initialDraft?.selectedProductSlug || null
  );
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(Boolean(initialProductSlug));

  // Predictable Search (title & tags only)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Custom mode state
  const [customQuestionText, setCustomQuestionText] = useState<string>(
    initialDraft?.customQuestionText || ''
  );
  const [customProfileExpanded, setCustomProfileExpanded] = useState(false);
  const [customFeedback, setCustomFeedback] = useState<string | null>(null);

  // Per-package order details
  const [contextByProduct, setContextByProduct] = useState<Record<string, string>>(
    initialDraft?.contextByProduct || {}
  );
  const [intakeByProduct, setIntakeByProduct] = useState<
    Record<string, Record<string, string | number | boolean>>
  >({});
  const [partnerByProduct, setPartnerByProduct] = useState<Record<string, string>>({});

  // Profiles & checkout state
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
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);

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

  // Load catalog (with clean fallback to preview samples when DB isn't seeded)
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

        // Only auto-open a topic/product on deep-link URL or valid saved draft.
        // Default landing state stays at the clean tactile Topic Discovery grid.
        const selectable = (data.products || []).filter((p) => !p.isCustomOrderTemplate);
        const deepProduct = initialProductSlug
          ? selectable.find((p) => p.slug === initialProductSlug) || null
          : null;
        const deepTopic = initialTopicSlug
          ? data.topics.find((t) => t.slug === initialTopicSlug) || null
          : deepProduct?.topicSlug
          ? data.topics.find((t) => t.slug === deepProduct.topicSlug) || null
          : null;

        if (deepProduct) {
          setActiveTopicSlug(deepTopic?.slug || deepProduct.topicSlug || null);
          setSelectedProductSlug(deepProduct.slug);
          setMobileSheetOpen(true);
        } else if (deepTopic) {
          setActiveTopicSlug(deepTopic.slug);
        } else if (!draftLoadedRef.current && initialDraft?.activeTopicSlug) {
          const validTopic = data.topics.find((t) => t.slug === initialDraft.activeTopicSlug);
          if (validTopic) setActiveTopicSlug(validTopic.slug);
          else setActiveTopicSlug(null);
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
  }, [initialTopicSlug, initialProductSlug, previewMode, fallbackToPreviewSamples, catalogOverride]);

  // Persist lightweight draft
  useEffect(() => {
    if (!draftLoadedRef.current) return;
    writeDraft(
      {
        mode,
        activeTopicSlug,
        selectedProductSlug,
        customQuestionText,
        contextByProduct,
      },
      draftStorageKey
    );
  }, [mode, activeTopicSlug, selectedProductSlug, customQuestionText, contextByProduct, draftStorageKey]);

  // Sync URL query params gently
  useEffect(() => {
    if (!draftLoadedRef.current) return;
    onSelectionChange?.(
      mode === 'package' ? activeTopicSlug : null,
      mode === 'package' ? selectedProductSlug : null
    );
  }, [mode, activeTopicSlug, selectedProductSlug]);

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
  }, [previewMode, usingFallbackSamples, isAuthenticated, getAccessToken]);

  const topics = catalog?.topics || [];
  const selectableProducts = useMemo(
    () => (catalog?.products || []).filter((p) => !p.isCustomOrderTemplate),
    [catalog]
  );
  const creditPacks = catalog?.creditPacksSummary || [];

  const topicBySlug = useMemo(() => {
    const map = new Map<string, InstantClarityTopicDTO>();
    for (const t of topics) map.set(t.slug, t);
    return map;
  }, [topics]);

  const activeTopic = activeTopicSlug ? topicBySlug.get(activeTopicSlug) || null : null;

  const selectedProduct = useMemo(
    () =>
      selectedProductSlug
        ? selectableProducts.find((p) => p.slug === selectedProductSlug) || null
        : null,
    [selectableProducts, selectedProductSlug]
  );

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

  const countByTopic = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of selectableProducts) {
      if (!p.topicSlug) continue;
      map.set(p.topicSlug, (map.get(p.topicSlug) || 0) + 1);
    }
    return map;
  }, [selectableProducts]);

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

  const handleSelectTopic = (topicSlug: string) => {
    setMode('package');
    setActiveTopicSlug(topicSlug);
    setSearchQuery('');
    setSubmitError(null);
    setPreviewNotice(null);
    setInsufficientCredits(null);
    // Keep desktop inspector clean or clear product if switching topics
    if (selectedProduct && selectedProduct.topicSlug !== topicSlug) {
      setSelectedProductSlug(null);
      setMobileSheetOpen(false);
    }
    trackEvent('topic_clicked', { topicSlug });
  };

  const handleSelectPackage = (product: InstantClarityProductDTO) => {
    setSelectedProductSlug(product.slug);
    setMobileSheetOpen(true);
    setSubmitError(null);
    setPreviewNotice(null);
    setInsufficientCredits(null);
    setIdempotencyKey(generateIdempotencyKey());
    trackEvent('question_previewed', {
      topicSlug: product.topicSlug || activeTopicSlug,
      productSlug: product.slug,
    });
  };

  const handleCloseSheet = () => {
    setMobileSheetOpen(false);
    // On desktop inspector, allow closing explicitly
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setSelectedProductSlug(null);
    }
  };

  const handleGoToLogin = () => {
    writeDraft(
      {
        mode,
        activeTopicSlug,
        selectedProductSlug,
        customQuestionText,
        contextByProduct,
      },
      draftStorageKey
    );
    const params = new URLSearchParams();
    if (activeTopicSlug) params.set('topic', activeTopicSlug);
    if (selectedProductSlug && mode === 'package') params.set('product', selectedProductSlug);
    const returnPath = `/app/reports${params.toString() ? `?${params.toString()}` : ''}`;
    navigate(`/app/login?redirect=${encodeURIComponent(returnPath)}`);
  };

  const handleSubmitOrder = async () => {
    if (!selectedProduct) return;
    setSubmitError(null);
    setInsufficientCredits(null);
    setPreviewNotice(null);

    const partnerProfileId = partnerByProduct[selectedProduct.slug] || '';
    const userContext = (contextByProduct[selectedProduct.slug] || '').trim();
    const intakeAnswers = intakeByProduct[selectedProduct.slug] || {};

    if (effectivePreviewMode) {
      if (!primaryProfileId) {
        setSubmitError('Please choose a primary birth profile first.');
        return;
      }
      if (selectedProduct.requiresSynastry && !partnerProfileId) {
        setSubmitError(`Please select a Partner Chart for "${selectedProduct.name}".`);
        return;
      }
      if (selectedProduct.requiresSynastry && partnerProfileId === primaryProfileId) {
        setSubmitError('Primary Chart and Partner Chart must be two different people.');
        return;
      }
      setPreviewNotice(
        `Sample preview only — "${selectedProduct.name}" (${selectedProduct.priceCredits.toLocaleString()} credits) validated cleanly. No credits were charged.`
      );
      return;
    }

    if (!isAuthenticated) {
      if (isPreviewMode) {
        setSubmitError('This is a preview. Please sign in to unlock live analyses.');
      } else {
        handleGoToLogin();
      }
      return;
    }

    if (!primaryProfileId) {
      setSubmitError('Please choose a primary birth profile first.');
      return;
    }

    if (selectedProduct.requiresSynastry) {
      if (!partnerProfileId) {
        setSubmitError(`Please select a Partner Chart for "${selectedProduct.name}".`);
        return;
      }
      if (partnerProfileId === primaryProfileId) {
        setSubmitError('Primary Chart and Partner Chart must be two different people.');
        return;
      }
    }

    if (selectedProduct.intakeSchema) {
      for (const field of selectedProduct.intakeSchema) {
        if (!field.required) continue;
        const val = intakeAnswers[field.id];
        if (val === undefined || val === null || String(val).trim() === '') {
          setSubmitError(`Please answer "${field.label}" to continue.`);
          return;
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
          items: [
            {
              reportCatalogId: selectedProduct.id,
              profileId: primaryProfileId,
              partnerProfileId: selectedProduct.requiresSynastry ? partnerProfileId : null,
              userQuestions: userContext || null,
              intakeAnswers,
              astrologyMode,
              sessionId: sessionIdRef.current,
            },
          ],
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.status === 402) {
        setInsufficientCredits({
          required: Number(data.required ?? selectedProduct.priceCredits),
          available: Number(data.available ?? appUser?.credits_balance ?? 0),
        });
        setSubmitError(
          data.error ||
            `Insufficient credits. You need ${selectedProduct.priceCredits.toLocaleString()} credits for this analysis.`
        );
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Could not start your analysis. Please try again.');
      }

      trackEvent('purchased', {
        topicSlug: selectedProduct.topicSlug || activeTopicSlug,
        productSlug: selectedProduct.slug,
        metadata: {
          item_count: 1,
          credits: Number(data.totalCreditsCharged ?? selectedProduct.priceCredits),
        },
      });

      clearDraft(draftStorageKey);
      setMobileSheetOpen(false);
      void refreshUser();

      const orders = Array.isArray(data.orders) ? (data.orders as Array<{ id: string }>) : [];
      if (onOrderCreated) {
        onOrderCreated({
          batchId: data.batchId || null,
          orders,
          totalCreditsCharged: Number(data.totalCreditsCharged ?? selectedProduct.priceCredits),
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

  if (catalogError || !catalog || topics.length === 0) {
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

  const isInDiscovery = mode === 'package' && !activeTopicSlug;
  const isInCatalogue = mode === 'package' && Boolean(activeTopicSlug);

  const renderPackageRow = (product: InstantClarityProductDTO, showTopicLabel = false) => {
    const rowTopic = product.topicSlug ? topicBySlug.get(product.topicSlug) || null : null;
    const isSelected = selectedProductSlug === product.slug;

    return (
      <button
        key={product.slug}
        type="button"
        onClick={() => handleSelectPackage(product)}
        className={`w-full min-h-[50px] px-3 py-2 flex items-center justify-between gap-3 text-left transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.992] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#9A7C44] ${
          isSelected
            ? 'bg-[#E6DEC9]/90 text-[#2E2A24]'
            : 'hover:bg-[#FAF7F2]/90 text-[#3D3830]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <DimensionalIconBadge topic={rowTopic} size="sm" />
          <div className="min-w-0">
            <span className="block text-[14px] font-medium leading-snug truncate">
              {product.name}
            </span>
            {showTopicLabel && rowTopic && (
              <span className="block text-[11px] text-[#8B8275] leading-tight truncate">
                {rowTopic.name}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {product.requiresSynastry && (
            <Users
              className="h-3.5 w-3.5 text-[#8B8275]"
              aria-label="Requires partner chart"
            />
          )}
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

  return (
    <div className="space-y-4">
      {/* Adaptive Width: compact centered console for Discovery/Custom, split Raycast workspace for active Catalogue on desktop */}
      <div
        className={
          isInCatalogue
            ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] gap-5 items-start'
            : 'max-w-[700px]'
        }
      >
        {/* Main Unified Tactile Console */}
        <section
          className="rounded-[24px] border border-[#3D3830]/14 p-4 sm:p-5 space-y-4"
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

          {/* STATE 1 — PACKAGE DISCOVERY: Raised Dimensional Topic Cards */}
          {isInDiscovery && (
            <div className="space-y-3 pt-0.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                {topics.map((topic) => {
                  const theme = resolveTopicTheme(topic);
                  return (
                    <button
                      key={topic.slug}
                      type="button"
                      onClick={() => handleSelectTopic(topic.slug)}
                      className="group min-h-[76px] sm:min-h-[92px] rounded-[16px] px-3.5 py-3 flex sm:flex-col items-center sm:items-start justify-start sm:justify-between gap-2.5 sm:gap-2 text-left transition-[transform,box-shadow,filter] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[1px] active:translate-y-[1px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7C44]"
                      style={{
                        background: theme.cardGradient,
                        border: `1px solid ${theme.borderHex}`,
                        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.85), inset 0 -2px 0 rgba(61,56,48,0.06), 0 4px 10px -4px ${theme.shadowRgba}, 0 1px 2px rgba(56,52,46,0.08)`,
                      }}
                    >
                      <DimensionalIconBadge topic={topic} size="md" />
                      <span
                        className="text-[13.5px] font-semibold leading-tight tracking-[-0.01em]"
                        style={{ color: theme.textHex }}
                      >
                        {topic.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STATE 2 — PACKAGE CATALOGUE: Compact Pills + Integrated Raycast Search & Rows */}
          {isInCatalogue && (
            <div className="space-y-3">
              {/* Compact Horizontally Scrollable Topic Pills (tucked on mobile while keyboard is open) */}
              <div
                className={`flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden transition-opacity duration-150 ${
                  searchFocused ? 'hidden sm:flex' : 'flex'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveTopicSlug(null);
                    setSearchQuery('');
                    setSelectedProductSlug(null);
                    setMobileSheetOpen(false);
                  }}
                  aria-label="Back to all topics"
                  className="min-h-[36px] px-2.5 rounded-[10px] inline-flex items-center gap-1 text-xs font-medium text-[#6E6559] hover:text-[#3D3830] hover:bg-[#EAE3D7]/70 shrink-0 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Topics</span>
                </button>

                {topics.map((topic) => {
                  const selected = topic.slug === activeTopicSlug;
                  const theme = resolveTopicTheme(topic);
                  return (
                    <button
                      key={topic.slug}
                      type="button"
                      onClick={() => handleSelectTopic(topic.slug)}
                      className={`min-h-[36px] px-3 rounded-[10px] inline-flex items-center gap-1.5 text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-[transform,box-shadow,color,background-color] duration-150 active:translate-y-[0.5px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9A7C44] ${
                        selected ? 'text-[#FAF7F2]' : 'text-[#4F473E] hover:text-[#2E2A24]'
                      }`}
                      style={
                        selected
                          ? {
                              background: theme.activePillBg,
                              boxShadow:
                                'inset 0 1px 0 rgba(255,250,240,0.22), 0 3px 7px -2px rgba(45,40,34,0.3)',
                            }
                          : {
                              background: 'linear-gradient(180deg, #FDFBF7 0%, #EFE9DF 100%)',
                              border: '1px solid rgba(61,56,48,0.13)',
                              boxShadow:
                                'inset 0 1px 0 rgba(255,255,255,0.8), 0 1px 2px rgba(56,52,46,0.08)',
                            }
                      }
                    >
                      <span className={selected ? 'text-[#FAF7F2]/85' : 'text-[#8B8275]'}>
                        {renderTopicIcon(topic.slug, 'h-3.5 w-3.5')}
                      </span>
                      <span>{topic.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Integrated Raycast Search + Scrollable Product Tray */}
              <div
                className="rounded-[18px] overflow-hidden border border-[#3D3830]/14"
                style={{
                  background: '#FAF7F2',
                  boxShadow:
                    'inset 0 1.5px 4px rgba(56,52,46,0.08), 0 1px 0 rgba(255,255,255,0.75)',
                }}
              >
                {/* Integrated Search Bar (title & tags ONLY) */}
                <div className="relative flex items-center border-b border-[#3D3830]/10 bg-[#F4EFE6]/70">
                  <Search
                    className="absolute left-3.5 h-4 w-4 text-[#8B8275] pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => {
                      window.setTimeout(() => setSearchFocused(false), 120);
                    }}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${activeTopic?.name || 'packages'} by title or keyword…`}
                    aria-label="Search packages by title or tag"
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

                {/* Single-Unit List Header */}
                <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-[#F1ECE3]/55 border-b border-[#3D3830]/8 text-[11.5px] font-medium text-[#7A7164]">
                  <span>
                    {searchResult.isSearching
                      ? `${activeTopic?.name || 'Topic'} · ${searchResult.primaryMatches.length} match${
                          searchResult.primaryMatches.length === 1 ? '' : 'es'
                        }`
                      : `${activeTopic?.name || 'Packages'} · ${
                          activeTopicSlug
                            ? countByTopic.get(activeTopicSlug) || 0
                            : selectableProducts.length
                        } package${
                          (activeTopicSlug
                            ? countByTopic.get(activeTopicSlug) || 0
                            : selectableProducts.length) === 1
                            ? ''
                            : 's'
                        }`}
                  </span>
                  <span>Credits</span>
                </div>

                {/* Internally Scrollable Product Rows */}
                <div className="max-h-[44dvh] lg:max-h-[52dvh] overflow-y-auto overscroll-contain divide-y divide-[#3D3830]/7">
                  {searchResult.primaryGroups.length > 0 ? (
                    searchResult.primaryGroups.map((group, gIdx) => (
                      <div key={group.groupLabel || `group-${gIdx}`} className="divide-y divide-[#3D3830]/6">
                        {group.groupLabel && (
                          <div className="px-3.5 pt-2.5 pb-1 text-[11px] font-semibold tracking-[0.01em] text-[#8B8275] bg-[#FAF7F2]/95">
                            {group.groupLabel}
                          </div>
                        )}
                        {group.items.map((prod) => renderPackageRow(prod, false))}
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-8 text-center space-y-1">
                      <p className="text-[13px] font-medium text-[#3D3830]">
                        {searchResult.isSearching
                          ? `No matches in ${activeTopic?.name || 'this topic'}`
                          : `No packages listed in ${activeTopic?.name || 'this topic'} yet`}
                      </p>
                      <p className="text-xs text-[#8B8275]">
                        {searchResult.isSearching
                          ? searchResult.otherTopicMatches.length > 0
                            ? 'See matching investigations in other topics below.'
                            : 'Try another keyword, or switch to Custom to write your question.'
                          : 'Try another topic above, or switch to Custom.'}
                      </p>
                    </div>
                  )}

                  {/* Strictly separated secondary matches from other topics */}
                  {searchResult.isSearching && searchResult.otherTopicMatches.length > 0 && (
                    <div className="border-t border-[#3D3830]/12 bg-[#F4EFE6]/45">
                      <div className="px-3.5 py-2 text-[11px] font-semibold text-[#7A7164] border-b border-[#3D3830]/8">
                        Matches in other topics
                      </div>
                      <div className="divide-y divide-[#3D3830]/6">
                        {searchResult.otherTopicMatches.map((prod) => renderPackageRow(prod, true))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Quiet Footer Bar */}
                <div className="px-3.5 py-2 bg-[#F1ECE3]/65 border-t border-[#3D3830]/8 flex items-center justify-between gap-2 text-[11.5px] text-[#8B8275]">
                  <span>{searchResult.isSearching ? 'Searching titles & tags' : 'Tap any row to review'}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('custom');
                      setCustomFeedback(null);
                    }}
                    className="inline-flex items-center gap-0.5 font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                  >
                    <span>Ask custom</span>
                    <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STATE 3 — CUSTOM MODE: Clean, Distraction-Free Writing Surface */}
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
        {isInCatalogue && (
          <PackageDetailSheet
            mode="inspector"
            product={selectedProduct}
            topic={selectedProductTopic}
            onClose={handleCloseSheet}
            isAuthenticated={isAuthenticated}
            effectivePreviewMode={effectivePreviewMode}
            profiles={profiles}
            profilesLoading={profilesLoading}
            primaryProfileId={primaryProfileId}
            onPrimaryProfileChange={setPrimaryProfileId}
            partnerProfileId={selectedProduct ? partnerByProduct[selectedProduct.slug] || '' : ''}
            onPartnerProfileChange={(val) => {
              if (!selectedProduct) return;
              setPartnerByProduct((prev) => ({ ...prev, [selectedProduct.slug]: val }));
            }}
            astrologyMode={astrologyMode}
            onAstrologyModeChange={setAstrologyMode}
            contextText={selectedProduct ? contextByProduct[selectedProduct.slug] || '' : ''}
            onContextTextChange={(val) => {
              if (!selectedProduct) return;
              setContextByProduct((prev) => ({ ...prev, [selectedProduct.slug]: val }));
            }}
            intakeAnswers={selectedProduct ? intakeByProduct[selectedProduct.slug] || {} : {}}
            onIntakeAnswerChange={(fieldId, val) => {
              if (!selectedProduct) return;
              setIntakeByProduct((prev) => ({
                ...prev,
                [selectedProduct.slug]: {
                  ...(prev[selectedProduct.slug] || {}),
                  [fieldId]: val,
                },
              }));
            }}
            priceCreditsText={selectedPrice.creditsText}
            currencyEstimateText={selectedPrice.currencyText}
            creditsBalance={appUser?.credits_balance ?? 0}
            submitting={submitting}
            submitError={submitError}
            insufficientCredits={insufficientCredits}
            previewNotice={previewNotice}
            onSubmitOrder={() => void handleSubmitOrder()}
            onSignIn={handleGoToLogin}
          />
        )}
      </div>

      {/* Mobile Two-State Bottom Sheet */}
      {isInCatalogue && mobileSheetOpen && selectedProduct && (
        <PackageDetailSheet
          mode="sheet"
          product={selectedProduct}
          topic={selectedProductTopic}
          onClose={handleCloseSheet}
          isAuthenticated={isAuthenticated}
          effectivePreviewMode={effectivePreviewMode}
          profiles={profiles}
          profilesLoading={profilesLoading}
          primaryProfileId={primaryProfileId}
          onPrimaryProfileChange={setPrimaryProfileId}
          partnerProfileId={partnerByProduct[selectedProduct.slug] || ''}
          onPartnerProfileChange={(val) =>
            setPartnerByProduct((prev) => ({ ...prev, [selectedProduct.slug]: val }))
          }
          astrologyMode={astrologyMode}
          onAstrologyModeChange={setAstrologyMode}
          contextText={contextByProduct[selectedProduct.slug] || ''}
          onContextTextChange={(val) =>
            setContextByProduct((prev) => ({ ...prev, [selectedProduct.slug]: val }))
          }
          intakeAnswers={intakeByProduct[selectedProduct.slug] || {}}
          onIntakeAnswerChange={(fieldId, val) =>
            setIntakeByProduct((prev) => ({
              ...prev,
              [selectedProduct.slug]: {
                ...(prev[selectedProduct.slug] || {}),
                [fieldId]: val,
              },
            }))
          }
          priceCreditsText={selectedPrice.creditsText}
          currencyEstimateText={selectedPrice.currencyText}
          creditsBalance={appUser?.credits_balance ?? 0}
          submitting={submitting}
          submitError={submitError}
          insufficientCredits={insufficientCredits}
          previewNotice={previewNotice}
          onSubmitOrder={() => void handleSubmitOrder()}
          onSignIn={handleGoToLogin}
        />
      )}
    </div>
  );
};

export default UniversalConsultationForm;
