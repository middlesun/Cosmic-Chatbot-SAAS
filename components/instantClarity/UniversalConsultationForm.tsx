import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Loader2,
  Plus,
  Trash2,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import { SurfaceCard } from '../app/ui/primitives';
import { useAuth } from '../app/AuthContext';
import { formatBalanceUsd, formatFixedUsd } from '../../lib/currency';
import {
  formatBirthDateDisplay,
  formatBirthPlaceDisplay,
  formatBirthTimeDisplay,
} from './PackageDetailSheet';
import InlinePackageCard from './InlinePackageCard';
import CompanionProfileSheet from '../app/CompanionProfileSheet';
import type { PublicCompanionCard } from '../app/chatTypes';
import { resolveCompanionCardForProfile } from './AuthorAttributionChip';
import type { ConsultationAuthorSummary } from '../../lib/instantClaritySchema';
import {
  MAX_CUSTOM_QUESTIONS,
  MAX_PACKAGE_SLOTS,
  clearConsultationDraft,
  clearGuestConsultationDraft,
  createEmptyCustomDraft,
  createEmptyPackagesDraft,
  getDraftStorageKey,
  hasAnyDraftContent,
  hasCustomDraftContent,
  hasPackagesDraftContent,
  readConsultationDraft,
  readGuestConsultationDraft,
  summarizeDraftForPrompt,
  writeConsultationDraft,
  type ConsultationDraftEnvelope,
  type CustomConsultationDraft,
  type DraftScope,
  type PackageDraftSlot,
  type PackagesConsultationDraft,
} from './consultationDraftStorage';
import type {
  InstantClarityCatalogResponse,
  InstantClarityProductDTO,
  SimpleProfileOption,
} from './types';

const SESSION_STORAGE_KEY = 'cc_instant_clarity_session_id';

const CUSTOM_CONTEXT_HELPER_VERBATIM =
  "Feel free to provide as much context and detail as you'd like. The more context you provide, the more accurate and relevant my analysis is likely to be.";

const PREVIEW_SAMPLE_PROFILES: SimpleProfileOption[] = [
  {
    id: 'preview-profile-primary',
    name: 'Aman Sharma',
    short_name: 'Aman',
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
  activeMode?: 'custom' | 'package';
  onModeChange?: (mode: 'custom' | 'package') => void;
  hideModeSwitcher?: boolean;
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

const DEFAULT_CUSTOM_SINGLE_CREDITS = 5000;
const DEFAULT_CUSTOM_DUAL_CREDITS = 10000;
const CUSTOM_CONTEXT_MAX_CHARS = 50_000;

function createLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ic_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function createEmptyPackageSlot(topicSlug: string | null = null): PackageDraftSlot {
  return {
    localId: createLocalId(),
    topicSlug,
    productSlug: null,
    productId: null,
    name: null,
    priceCredits: 0,
    requiresSynastry: false,
    userContext: '',
    intakeAnswers: {},
    partnerProfileId: '',
    collapsed: false,
    detailsExpanded: false,
  };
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
    return 'Please select your primary birth profile before placing your order.';
  }

  if (product.requiresSynastry && requireProfiles) {
    if (!partnerProfileId) {
      return `Please select a partner birth chart for "${product.name}".`;
    }
    if (partnerProfileId === primaryProfileId) {
      return `Primary and partner birth charts must be two different people for "${product.name}".`;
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

const UniversalConsultationForm: React.FC<UniversalConsultationFormProps> = ({
  activeMode,
  onModeChange,
  hideModeSwitcher = false,
  initialTopicSlug = null,
  initialProductSlug = null,
  previewMode = false,
  fallbackToPreviewSamples = false,
  catalogOverride = null,
  onOrderCreated,
  onSelectionChange,
  embedded = false,
}) => {
  const navigate = useNavigate();
  const { session, appUser, isPreviewMode, getAccessToken, refreshUser } = useAuth();
  const isAuthenticated = Boolean(session && !isPreviewMode);

  const [usingFallbackSamples, setUsingFallbackSamples] = useState(false);
  const [activeAuthorCard, setActiveAuthorCard] = useState<PublicCompanionCard | null>(null);
  const effectivePreviewMode = previewMode || usingFallbackSamples;

  const handleOpenAuthorProfile = useCallback(
    (author: ConsultationAuthorSummary) => {
      void (async () => {
        const card = await resolveCompanionCardForProfile(
          author,
          effectivePreviewMode ? undefined : getAccessToken
        );
        setActiveAuthorCard(card);
      })();
    },
    [effectivePreviewMode, getAccessToken]
  );

  const handleStartAuthorChat = useCallback(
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

  // Instant Clarity is Vedic-exclusive (independent of Chat Western preference).
  const defaultAstrologyMode: 'vedic' = 'vedic';

  // Strict draft scope separation: account | guest | preview
  const draftScope: DraftScope = useMemo(() => {
    if (previewMode || isPreviewMode) return { kind: 'preview' };
    if (isAuthenticated && appUser?.id) return { kind: 'user', userId: appUser.id };
    return { kind: 'guest' };
  }, [previewMode, isPreviewMode, isAuthenticated, appUser?.id]);
  const draftScopeKey = useMemo(() => getDraftStorageKey(draftScope), [draftScope]);

  const sessionIdRef = useRef<string>(getOrCreateSessionId());
  const catalogInitializedRef = useRef(false);
  const loadedScopeKeyRef = useRef<string | null>(null);
  const initialTopicRef = useRef<string | null>(
    initialTopicSlug && initialTopicSlug !== 'all' ? initialTopicSlug : null
  );
  const initialProductRef = useRef<string | null>(initialProductSlug || null);
  const lastEmittedSelectionRef = useRef<{ topic: string | null; product: string | null }>({
    topic: initialTopicRef.current,
    product: initialProductRef.current,
  });

  // Catalog state — fetched ONCE per mount/override change, never on URL sync
  const [catalog, setCatalog] = useState<InstantClarityCatalogResponse | null>(catalogOverride);
  const [loadingCatalog, setLoadingCatalog] = useState(!catalogOverride);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Consultation mode: controlled by top-level 3-tab nav when `activeMode` is passed
  const [internalMode, setInternalMode] = useState<'custom' | 'package'>(
    initialProductSlug || initialTopicSlug ? 'package' : 'custom'
  );
  const mode: 'custom' | 'package' = activeMode ?? internalMode;
  const setMode = useCallback(
    (nextMode: 'custom' | 'package') => {
      if (activeMode === undefined) {
        setInternalMode(nextMode);
      }
      onModeChange?.(nextMode);
    },
    [activeMode, onModeChange]
  );

  // Independent drafts for Custom and Packages
  const [customDraft, setCustomDraft] = useState<CustomConsultationDraft>(() =>
    createEmptyCustomDraft(defaultAstrologyMode)
  );
  const [packagesDraft, setPackagesDraft] = useState<PackagesConsultationDraft>(() => ({
    ...createEmptyPackagesDraft(defaultAstrologyMode),
    slots: [createEmptyPackageSlot(initialTopicRef.current)],
  }));

  // Draft status & guest-to-account transition prompt
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [pendingGuestTransfer, setPendingGuestTransfer] = useState<{
    guestDraft: ConsultationDraftEnvelope;
    hasExistingAccountDraft: boolean;
  } | null>(null);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  // Custom mode checkout & validation feedback
  const [customFeedback, setCustomFeedback] = useState<string | null>(null);
  const [customSubmitting, setCustomSubmitting] = useState(false);
  const [customPreviewNotice, setCustomPreviewNotice] = useState<string | null>(null);
  const [customInsufficient, setCustomInsufficient] = useState<{
    required?: number;
    available?: number;
  } | null>(null);

  // Profiles
  const [profiles, setProfiles] = useState<SimpleProfileOption[]>([]);
  const [profilesLoading, setProfilesLoading] = useState(false);
  const [editingCustomProfile, setEditingCustomProfile] = useState(false);
  const [editingSharedProfile, setEditingSharedProfile] = useState(false);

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

  // Hydrate drafts strictly when scope changes (account sign-in, sign-out, preview switch)
  useEffect(() => {
    if (loadedScopeKeyRef.current === draftScopeKey) return;
    loadedScopeKeyRef.current = draftScopeKey;
    setConfirmDiscardOpen(false);
    setCustomFeedback(null);
    setCustomPreviewNotice(null);
    setCustomInsufficient(null);
    setSubmitError(null);
    setPreviewNotice(null);

    const stored = readConsultationDraft(draftScope);
    if (stored) {
      setCustomDraft(
        stored.custom.questions.length > 0
          ? stored.custom
          : { ...stored.custom, questions: [''] }
      );
      setPackagesDraft({
        ...stored.packages,
        slots:
          stored.packages.slots.length > 0
            ? stored.packages.slots
            : [createEmptyPackageSlot(initialTopicRef.current)],
      });
      setDraftSavedAt(hasAnyDraftContent(stored) ? stored.updatedAt : null);
    } else {
      // Clear in-memory sensitive state immediately on scope change (e.g. sign-out / account switch)
      setCustomDraft(createEmptyCustomDraft(defaultAstrologyMode));
      setPackagesDraft({
        ...createEmptyPackagesDraft(defaultAstrologyMode),
        slots: [createEmptyPackageSlot(initialTopicRef.current)],
      });
      setDraftSavedAt(null);
    }

    // Guest-to-account transition: NEVER silently overwrite existing account draft
    if (draftScope.kind === 'user') {
      const guestDraft = readGuestConsultationDraft();
      if (guestDraft) {
        setPendingGuestTransfer({
          guestDraft,
          hasExistingAccountDraft: hasAnyDraftContent(stored),
        });
      } else {
        setPendingGuestTransfer(null);
      }
    } else {
      setPendingGuestTransfer(null);
    }
  }, [draftScope, draftScopeKey, defaultAstrologyMode]);

  // Automatic debounced draft persistence (localStorage only — never sent to backend)
  useEffect(() => {
    if (loadedScopeKeyRef.current !== draftScopeKey) return;
    const envelope: ConsultationDraftEnvelope = {
      version: 4,
      updatedAt: new Date().toISOString(),
      custom: customDraft,
      packages: packagesDraft,
    };

    const timer = window.setTimeout(() => {
      const hasContent = hasAnyDraftContent(envelope);
      const ok = writeConsultationDraft(draftScope, envelope);
      if (ok) {
        setDraftSavedAt(hasContent ? envelope.updatedAt : null);
      }
    }, 320);

    return () => window.clearTimeout(timer);
  }, [customDraft, packagesDraft, draftScope, draftScopeKey]);

  const trackEvent = useCallback(
    (
      eventName: 'topic_clicked' | 'question_previewed' | 'personalise_started' | 'purchased',
      payload?: {
        topicSlug?: string | null;
        productSlug?: string | null;
        metadata?: Record<string, string | number | boolean | null>;
      }
    ) => {
      if (effectivePreviewMode) return;
      const body = {
        session_id: sessionIdRef.current,
        event_name: eventName,
        topic_slug: payload?.topicSlug || null,
        product_slug: payload?.productSlug || null,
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

        const selectable = (data.products || []).filter((p) => !p.isCustomOrderTemplate);
        const deepProduct = initialProductRef.current
          ? selectable.find((p) => p.slug === initialProductRef.current) || null
          : null;
        const deepTopic = initialTopicRef.current
          ? data.topics.find((t) => t.slug === initialTopicRef.current) || null
          : null;

        if (!catalogInitializedRef.current) {
          catalogInitializedRef.current = true;

          if (deepProduct) {
            setMode('package');
            setPackagesDraft((prev) => {
              const existingIdx = prev.slots.findIndex((s) => s.productSlug === deepProduct.slug);
              if (existingIdx >= 0) {
                return {
                  ...prev,
                  slots: prev.slots.map((s, idx) =>
                    idx === existingIdx ? { ...s, collapsed: false } : s
                  ),
                };
              }
              const nextSlot: PackageDraftSlot = {
                ...createEmptyPackageSlot(deepTopic?.slug || deepProduct.topicSlug || null),
                productSlug: deepProduct.slug,
                productId: deepProduct.id,
                name: deepProduct.name,
                priceCredits: deepProduct.priceCredits,
                requiresSynastry: deepProduct.requiresSynastry,
              };
              const populated = prev.slots.filter((s) => Boolean(s.productSlug));
              return { ...prev, slots: [...populated, nextSlot] };
            });
          } else if (deepTopic) {
            setMode('package');
            setPackagesDraft((prev) => {
              const hasSlots = prev.slots.length > 0;
              if (!hasSlots) {
                return { ...prev, slots: [createEmptyPackageSlot(deepTopic.slug)] };
              }
              const firstEmpty = prev.slots.findIndex((s) => !s.productSlug);
              if (firstEmpty >= 0) {
                return {
                  ...prev,
                  slots: prev.slots.map((s, idx) =>
                    idx === firstEmpty ? { ...s, topicSlug: deepTopic.slug } : s
                  ),
                };
              }
              return prev;
            });
          } else if (selectable.length > 0) {
            // Silently strip any restored package slot whose product no longer exists in catalog
            setPackagesDraft((prev) => {
              const cleaned = prev.slots.filter(
                (s) => !s.productSlug || selectable.some((p) => p.slug === s.productSlug)
              );
              return {
                ...prev,
                slots: cleaned.length > 0 ? cleaned : [createEmptyPackageSlot(null)],
              };
            });
          }
        }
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
  }, [previewMode, fallbackToPreviewSamples, catalogOverride]);

  // Sync URL query params without triggering catalog refetch
  useEffect(() => {
    if (!catalogInitializedRef.current) return;
    const primarySlot = packagesDraft.slots.find((s) => Boolean(s.productSlug)) || packagesDraft.slots[0];
    const nextTopic = mode === 'package' ? primarySlot?.topicSlug || null : null;
    const nextProduct = mode === 'package' ? primarySlot?.productSlug || null : null;
    const last = lastEmittedSelectionRef.current;
    if (last.topic === nextTopic && last.product === nextProduct) return;
    lastEmittedSelectionRef.current = { topic: nextTopic, product: nextProduct };
    onSelectionChange?.(nextTopic, nextProduct);
  }, [mode, packagesDraft.slots, onSelectionChange]);

  // Load profiles (when authenticated or using preview sample profiles)
  useEffect(() => {
    if (previewMode) {
      setProfiles(PREVIEW_SAMPLE_PROFILES);
      const fallbackId = PREVIEW_SAMPLE_PROFILES[0].id;
      setCustomDraft((prev) =>
        prev.primaryProfileId && PREVIEW_SAMPLE_PROFILES.some((p) => p.id === prev.primaryProfileId)
          ? prev
          : { ...prev, primaryProfileId: fallbackId }
      );
      setPackagesDraft((prev) =>
        prev.primaryProfileId && PREVIEW_SAMPLE_PROFILES.some((p) => p.id === prev.primaryProfileId)
          ? prev
          : { ...prev, primaryProfileId: fallbackId }
      );
      return;
    }

    if (!isAuthenticated) {
      if (usingFallbackSamples) {
        setProfiles(PREVIEW_SAMPLE_PROFILES);
        const fallbackId = PREVIEW_SAMPLE_PROFILES[0].id;
        setCustomDraft((prev) => (prev.primaryProfileId ? prev : { ...prev, primaryProfileId: fallbackId }));
        setPackagesDraft((prev) =>
          prev.primaryProfileId ? prev : { ...prev, primaryProfileId: fallbackId }
        );
      } else {
        setProfiles([]);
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
        const def =
          finalList.find((p) => p.is_default) ||
          finalList.find((p) => p.is_activated) ||
          finalList[0];
        const defId = def?.id || '';

        setCustomDraft((prev) =>
          prev.primaryProfileId && finalList.some((p) => p.id === prev.primaryProfileId)
            ? prev
            : { ...prev, primaryProfileId: defId }
        );
        setPackagesDraft((prev) =>
          prev.primaryProfileId && finalList.some((p) => p.id === prev.primaryProfileId)
            ? prev
            : { ...prev, primaryProfileId: defId }
        );
      } catch {
        if (usingFallbackSamples && active) {
          setProfiles(PREVIEW_SAMPLE_PROFILES);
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

  // Only show populated topics in the dropdown (defensive guard without exposing counts)
  const topics = useMemo(() => {
    const populatedSlugs = new Set<string>();
    for (const p of selectableProducts) {
      if (p.topicSlug) populatedSlugs.add(p.topicSlug);
    }
    return (catalog?.topics || []).filter((t) => populatedSlugs.has(t.slug));
  }, [catalog, selectableProducts]);

  const productBySlug = useMemo(() => {
    const map = new Map<string, InstantClarityProductDTO>();
    for (const p of selectableProducts) map.set(p.slug, p);
    return map;
  }, [selectableProducts]);

  const creditPacks = catalog?.creditPacksSummary || [];

  const selectedSlots = useMemo(
    () => packagesDraft.slots.filter((s) => Boolean(s.productSlug && productBySlug.has(s.productSlug))),
    [packagesDraft.slots, productBySlug]
  );

  const totalCredits = useMemo(
    () =>
      selectedSlots.reduce((sum, slot) => {
        const live = slot.productSlug ? productBySlug.get(slot.productSlug) : null;
        return sum + (live ? live.priceCredits : slot.priceCredits);
      }, 0),
    [selectedSlots, productBySlug]
  );

  const totalPrice = useMemo(
    () => ({
      creditsText: formatFixedUsd(totalCredits),
      currencyText: null as string | null,
    }),
    [totalCredits]
  );
  const creditsBalance = appUser?.credits_balance ?? 0;
  const localShortfall =
    isAuthenticated && !effectivePreviewMode && totalCredits > creditsBalance
      ? totalCredits - creditsBalance
      : 0;

  const customPricing = useMemo(
    () => ({
      singleChartCredits:
        catalog?.customPricing?.singleChartCredits && catalog.customPricing.singleChartCredits > 0
          ? catalog.customPricing.singleChartCredits
          : DEFAULT_CUSTOM_SINGLE_CREDITS,
      dualChartCredits:
        catalog?.customPricing?.dualChartCredits && catalog.customPricing.dualChartCredits > 0
          ? catalog.customPricing.dualChartCredits
          : DEFAULT_CUSTOM_DUAL_CREDITS,
    }),
    [catalog?.customPricing]
  );

  const customTemplateUnavailable = useMemo(() => {
    if (!catalog || effectivePreviewMode) return false;
    if (catalog.customTemplateAvailable === false) return true;
    if (catalog.customTemplateAvailable === true) return false;
    return !(catalog.products || []).some((p) => p.isCustomOrderTemplate);
  }, [catalog, effectivePreviewMode]);

  const customPriceCredits =
    customDraft.chartScope === 'dual'
      ? customPricing.dualChartCredits
      : customPricing.singleChartCredits;
  const customPriceUsd = formatFixedUsd(customPriceCredits);
  const customLocalShortfall =
    isAuthenticated && !effectivePreviewMode && customPriceCredits > creditsBalance
      ? customPriceCredits - creditsBalance
      : 0;

  const customContinueState = useMemo(() => {
    const hasRequiredText =
      customDraft.contextText.trim().length >= 5 ||
      customDraft.questions.some((q) => q.trim().length >= 5);
    if (customTemplateUnavailable) {
      return { canContinue: false, missingReason: null as string | null };
    }
    if (!hasRequiredText) {
      return {
        canContinue: false,
        missingReason: 'Share your situation or add a question to continue.',
      };
    }
    if (isAuthenticated || effectivePreviewMode) {
      if (!customDraft.primaryProfileId) {
        return {
          canContinue: false,
          missingReason: 'Select your birth chart to continue.',
        };
      }
      if (customDraft.chartScope === 'dual') {
        if (!customDraft.partnerProfileId) {
          return {
            canContinue: false,
            missingReason: 'Select a second birth chart to continue.',
          };
        }
        if (customDraft.partnerProfileId === customDraft.primaryProfileId) {
          return {
            canContinue: false,
            missingReason: 'Choose two different birth charts to continue.',
          };
        }
      }
    }
    return { canContinue: true, missingReason: null as string | null };
  }, [
    customDraft.chartScope,
    customDraft.contextText,
    customDraft.partnerProfileId,
    customDraft.primaryProfileId,
    customDraft.questions,
    customTemplateUnavailable,
    effectivePreviewMode,
    isAuthenticated,
  ]);

  const packagesContinueState = useMemo(() => {
    if (selectedSlots.length === 0) {
      return {
        canContinue: false,
        missingReason: 'Select a consultation package to continue.',
      };
    }
    if (isAuthenticated || effectivePreviewMode) {
      if (!packagesDraft.primaryProfileId) {
        return {
          canContinue: false,
          missingReason: 'Select your birth chart to continue.',
        };
      }
      for (const slot of selectedSlots) {
        const product = slot.productSlug ? productBySlug.get(slot.productSlug) : null;
        if (!product) {
          return {
            canContinue: false,
            missingReason: 'Remove unavailable consultations to continue.',
          };
        }
        if (product.requiresSynastry) {
          if (!slot.partnerProfileId) {
            return {
              canContinue: false,
              missingReason: `Select a partner birth chart for "${product.name}".`,
            };
          }
          if (slot.partnerProfileId === packagesDraft.primaryProfileId) {
            return {
              canContinue: false,
              missingReason: `Choose a different partner chart for "${product.name}".`,
            };
          }
        }
        if (Array.isArray(product.intakeSchema)) {
          for (const field of product.intakeSchema) {
            if (!field.required) continue;
            const val = slot.intakeAnswers[field.id];
            if (val === undefined || val === null || String(val).trim() === '') {
              return {
                canContinue: false,
                missingReason: `Complete required details for "${product.name}".`,
              };
            }
          }
        }
      }
    }
    return { canContinue: true, missingReason: null as string | null };
  }, [
    effectivePreviewMode,
    isAuthenticated,
    packagesDraft.primaryProfileId,
    productBySlug,
    selectedSlots,
  ]);

  const activeDraftHasContent =
    mode === 'custom'
      ? hasCustomDraftContent(customDraft)
      : hasPackagesDraftContent(packagesDraft);

  // Guest-to-account transfer actions
  const handleAcceptGuestDraft = () => {
    if (!pendingGuestTransfer) return;
    const g = pendingGuestTransfer.guestDraft;
    setCustomDraft({
      ...g.custom,
      questions: g.custom.questions.length > 0 ? g.custom.questions : [''],
      primaryProfileId: g.custom.primaryProfileId || customDraft.primaryProfileId,
    });
    setPackagesDraft({
      ...g.packages,
      slots:
        g.packages.slots.length > 0 ? g.packages.slots : [createEmptyPackageSlot(null)],
      primaryProfileId: g.packages.primaryProfileId || packagesDraft.primaryProfileId,
    });
    writeConsultationDraft(draftScope, g);
    clearGuestConsultationDraft();
    setDraftSavedAt(new Date().toISOString());
    setPendingGuestTransfer(null);
  };

  const handleDismissGuestDraft = () => {
    clearGuestConsultationDraft();
    setPendingGuestTransfer(null);
  };

  const handleDiscardActiveDraft = () => {
    if (mode === 'custom') {
      const nextCustom = {
        ...createEmptyCustomDraft(defaultAstrologyMode),
        primaryProfileId: customDraft.primaryProfileId,
      };
      setCustomDraft(nextCustom);
      setCustomFeedback(null);
      writeConsultationDraft(draftScope, {
        version: 4,
        updatedAt: new Date().toISOString(),
        custom: nextCustom,
        packages: packagesDraft,
      });
      if (!hasPackagesDraftContent(packagesDraft)) setDraftSavedAt(null);
    } else {
      const nextPackages: PackagesConsultationDraft = {
        ...createEmptyPackagesDraft(defaultAstrologyMode),
        primaryProfileId: packagesDraft.primaryProfileId,
        slots: [createEmptyPackageSlot(null)],
      };
      setPackagesDraft(nextPackages);
      setSubmitError(null);
      setInsufficientCredits(null);
      setPreviewNotice(null);
      writeConsultationDraft(draftScope, {
        version: 4,
        updatedAt: new Date().toISOString(),
        custom: customDraft,
        packages: nextPackages,
      });
      if (!hasCustomDraftContent(customDraft)) setDraftSavedAt(null);
    }
    setConfirmDiscardOpen(false);
  };

  // Custom question list helpers (up to 5 related questions)
  const handleCustomQuestionChange = (idx: number, value: string) => {
    setCustomDraft((prev) => {
      const next = [...prev.questions];
      next[idx] = value;
      return { ...prev, questions: next };
    });
    if (customFeedback) setCustomFeedback(null);
  };

  const handleAddCustomQuestion = () => {
    setCustomDraft((prev) => {
      if (prev.questions.length >= MAX_CUSTOM_QUESTIONS) return prev;
      return { ...prev, questions: [...prev.questions, ''] };
    });
  };

  const handleRemoveCustomQuestion = (idx: number) => {
    setCustomDraft((prev) => {
      if (prev.questions.length <= 1) return { ...prev, questions: [''] };
      return { ...prev, questions: prev.questions.filter((_, i) => i !== idx) };
    });
  };

  const handleRequestCustomAnalysis = async () => {
    setCustomFeedback(null);
    setCustomPreviewNotice(null);
    setCustomInsufficient(null);

    const trimmedContext = customDraft.contextText.trim();
    const nonEmptyQuestions = customDraft.questions
      .map((q) => q.trim())
      .filter(Boolean)
      .slice(0, MAX_CUSTOM_QUESTIONS);

    const hasContext = trimmedContext.length >= 5;
    const hasQuestion = nonEmptyQuestions.some((q) => q.length >= 5);
    if (!hasContext && !hasQuestion) {
      setCustomFeedback(
        'Please describe what you would like to understand or add at least one specific question.'
      );
      return;
    }

    const combinedLength =
      trimmedContext.length +
      (nonEmptyQuestions.length > 0
        ? nonEmptyQuestions.join('\n').length + 40
        : 0);
    if (combinedLength > CUSTOM_CONTEXT_MAX_CHARS) {
      setCustomFeedback(
        `Your consultation text exceeds the ${CUSTOM_CONTEXT_MAX_CHARS.toLocaleString()}-character limit. Please shorten it slightly and try again.`
      );
      return;
    }

    if (effectivePreviewMode) {
      if (customDraft.chartScope === 'dual') {
        if (!customDraft.partnerProfileId) {
          setCustomFeedback('Please select a second birth profile for a dual-chart consultation.');
          return;
        }
        if (customDraft.partnerProfileId === customDraft.primaryProfileId) {
          setCustomFeedback('Please choose two different birth profiles for a dual-chart consultation.');
          return;
        }
      }
      setCustomPreviewNotice(
        `Sample preview only — ${
          customDraft.chartScope === 'dual' ? 'Dual-chart' : 'Single-chart'
        } analysis (${customPriceUsd}) validated cleanly. No balance was charged.`
      );
      return;
    }

    if (!isAuthenticated) {
      handleGoToLogin();
      return;
    }

    if (!customDraft.primaryProfileId) {
      setCustomFeedback('Please select your birth profile before requesting your analysis.');
      return;
    }

    const isDual = customDraft.chartScope === 'dual';
    if (isDual) {
      if (!customDraft.partnerProfileId) {
        setCustomFeedback('Please select a second birth profile for a dual-chart consultation.');
        return;
      }
      if (customDraft.partnerProfileId === customDraft.primaryProfileId) {
        setCustomFeedback('Please choose two different birth profiles for a dual-chart consultation.');
        return;
      }
    }

    const fingerprint = JSON.stringify({
      type: 'custom',
      p: customDraft.primaryProfileId,
      b: isDual ? customDraft.partnerProfileId : '',
      m: customDraft.astrologyMode,
      ctx: trimmedContext,
      qs: nonEmptyQuestions,
    });
    const idempotencyKey = getIdempotencyKeyForPayload(fingerprint);

    setCustomSubmitting(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required. Please sign in again.');

      // Flush draft synchronously before network request so transient failures never lose work
      writeConsultationDraft(draftScope, {
        version: 4,
        updatedAt: new Date().toISOString(),
        custom: customDraft,
        packages: packagesDraft,
      });

      const res = await fetch('/api/reports/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          idempotencyKey,
          sessionId: sessionIdRef.current,
          profileId: customDraft.primaryProfileId,
          partnerProfileId: isDual ? customDraft.partnerProfileId : null,
          astrologyMode: 'vedic',
          customQuestionText: trimmedContext || null,
          customQuestions: nonEmptyQuestions,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.status === 402) {
        const reqCredits = Number(data.requiredCredits ?? data.required ?? customPriceCredits);
        const availCredits = Number(data.availableCredits ?? data.available ?? creditsBalance);
        setCustomInsufficient({ required: reqCredits, available: availCredits });
        setCustomFeedback(
          data.error ||
            `Insufficient balance. You need ${formatFixedUsd(reqCredits)} (available: ${formatBalanceUsd(availCredits)}).`
        );
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Could not start your consultation. Please try again.');
      }

      const order = data.order as { id?: string; credits_charged?: number } | null;
      if (!order?.id) {
        throw new Error('Could not confirm your order was saved. Your draft has been kept safely.');
      }
      const chargedCredits = Number(order.credits_charged ?? customPriceCredits);

      trackEvent('purchased', {
        metadata: {
          is_custom: true,
          chart_scope: isDual ? 'dual' : 'single',
          credits: chargedCredits,
        },
      });

      // Clear ONLY the Custom draft after confirmed server acceptance; preserve Packages draft untouched
      const nextCustom: CustomConsultationDraft = {
        ...createEmptyCustomDraft(defaultAstrologyMode),
        primaryProfileId: customDraft.primaryProfileId,
      };
      setCustomDraft(nextCustom);
      if (hasPackagesDraftContent(packagesDraft)) {
        writeConsultationDraft(draftScope, {
          version: 4,
          updatedAt: new Date().toISOString(),
          custom: nextCustom,
          packages: packagesDraft,
        });
      } else {
        clearConsultationDraft(draftScope);
        setDraftSavedAt(null);
      }
      idempotencyRef.current = { fingerprint: '', key: createLocalId() };
      void refreshUser();

      if (onOrderCreated) {
        onOrderCreated({
          batchId: null,
          orders: [{ id: order.id }],
          totalCreditsCharged: chargedCredits,
        });
        return;
      }

      navigate(`/app/reports/${order.id}`, { state: { justConfirmed: true } });
      return;
    } catch (err) {
      setCustomFeedback(
        err instanceof Error ? err.message : 'Could not start your consultation. Please try again.'
      );
    } finally {
      setCustomSubmitting(false);
    }
  };

  // Package slot helpers
  const handleUpdateSlot = useCallback((localId: string, patch: Partial<PackageDraftSlot>) => {
    setPackagesDraft((prev) => ({
      ...prev,
      slots: prev.slots.map((s) => (s.localId === localId ? { ...s, ...patch } : s)),
    }));
    setSubmitError(null);
    setInsufficientCredits(null);
    setPreviewNotice(null);
    if (patch.topicSlug !== undefined) {
      trackEvent('topic_clicked', { topicSlug: patch.topicSlug });
    }
  }, [trackEvent]);

  const handleSelectSlotProduct = useCallback(
    (localId: string, product: InstantClarityProductDTO) => {
      setPackagesDraft((prev) => ({
        ...prev,
        slots: prev.slots.map((s) => {
          if (s.localId !== localId) return s;
          const changingProduct = s.productSlug !== product.slug;
          return {
            ...s,
            productSlug: product.slug,
            productId: product.id,
            name: product.name,
            priceCredits: product.priceCredits,
            requiresSynastry: product.requiresSynastry,
            // Preserve context when re-selecting same product; reset intake only on product change
            intakeAnswers: changingProduct ? {} : s.intakeAnswers,
            partnerProfileId: product.requiresSynastry ? s.partnerProfileId : '',
            collapsed: false,
            detailsExpanded: false,
          };
        }),
      }));
      setSubmitError(null);
      setInsufficientCredits(null);
      setPreviewNotice(null);
      setConfirmedBatch(null);
      trackEvent('question_previewed', {
        topicSlug: product.topicSlug || null,
        productSlug: product.slug,
      });
    },
    [trackEvent]
  );

  const handleAddPackageSlot = () => {
    setPackagesDraft((prev) => {
      if (prev.slots.length >= MAX_PACKAGE_SLOTS) return prev;
      // Collapse previously selected slots into clean editable summaries for calm focus
      const collapsedExisting = prev.slots.map((s) =>
        s.productSlug ? { ...s, collapsed: true } : s
      );
      return {
        ...prev,
        slots: [...collapsedExisting, createEmptyPackageSlot(null)],
      };
    });
    setSubmitError(null);
    setInsufficientCredits(null);
    setPreviewNotice(null);
  };

  const handleRemovePackageSlot = useCallback((localId: string) => {
    setPackagesDraft((prev) => {
      const remaining = prev.slots.filter((s) => s.localId !== localId);
      return {
        ...prev,
        slots: remaining.length > 0 ? remaining : [createEmptyPackageSlot(null)],
      };
    });
    setSubmitError(null);
    setInsufficientCredits(null);
    setPreviewNotice(null);
  }, []);

  const handleGoToLogin = useCallback(() => {
    writeConsultationDraft(draftScope, {
      version: 4,
      updatedAt: new Date().toISOString(),
      custom: customDraft,
      packages: packagesDraft,
    });
    const params = new URLSearchParams();
    if (mode === 'package') {
      const firstSelected = packagesDraft.slots.find((s) => Boolean(s.productSlug));
      if (firstSelected?.topicSlug) params.set('topic', firstSelected.topicSlug);
      if (firstSelected?.productSlug) params.set('product', firstSelected.productSlug);
    }
    const returnPath = `/app/reports${params.toString() ? `?${params.toString()}` : ''}`;
    navigate(`/app/login?redirect=${encodeURIComponent(returnPath)}`);
  }, [draftScope, customDraft, packagesDraft, mode, navigate]);

  const getIdempotencyKeyForPayload = (fingerprint: string): string => {
    if (idempotencyRef.current.fingerprint !== fingerprint) {
      idempotencyRef.current = { fingerprint, key: createLocalId() };
    }
    return idempotencyRef.current.key;
  };

  // Preserve existing single & multi-package consolidated checkout
  const handlePlaceOrder = async () => {
    setSubmitError(null);
    setInsufficientCredits(null);
    setPreviewNotice(null);

    if (selectedSlots.length === 0) {
      setSubmitError('Please select at least one consultation package before placing your order.');
      return;
    }

    const itemsToOrder: Array<{
      slotLocalId: string;
      product: InstantClarityProductDTO;
      partnerProfileId: string;
      userContext: string;
      intakeAnswers: Record<string, string | number | boolean>;
    }> = [];

    for (const slot of selectedSlots) {
      const product = slot.productSlug ? productBySlug.get(slot.productSlug) : null;
      if (!product) {
        setSubmitError(`"${slot.name || 'Consultation'}" is no longer available. Please remove it.`);
        return;
      }
      const err = validateItemForOrder({
        product,
        primaryProfileId: packagesDraft.primaryProfileId,
        partnerProfileId: slot.partnerProfileId,
        intakeAnswers: slot.intakeAnswers,
        requireProfiles: true,
      });
      if (err) {
        // Auto-expand the slot requiring attention so the user sees it immediately
        setPackagesDraft((prev) => ({
          ...prev,
          slots: prev.slots.map((s) =>
            s.localId === slot.localId ? { ...s, collapsed: false } : s
          ),
        }));
        setSubmitError(err);
        return;
      }
      itemsToOrder.push({
        slotLocalId: slot.localId,
        product,
        partnerProfileId: slot.partnerProfileId,
        userContext: slot.userContext,
        intakeAnswers: slot.intakeAnswers,
      });
    }

    if (effectivePreviewMode) {
      setPreviewNotice(
        itemsToOrder.length === 1
          ? `Sample preview only — "${itemsToOrder[0].product.name}" (${formatFixedUsd(totalCredits)}) validated cleanly. No balance was charged.`
          : `Sample preview only — ${itemsToOrder.length} consultations (${formatFixedUsd(totalCredits)} total) validated cleanly. No balance was charged.`
      );
      return;
    }

    if (!isAuthenticated) {
      handleGoToLogin();
      return;
    }

    const fingerprint = computePayloadFingerprint({
      primaryProfileId: packagesDraft.primaryProfileId,
      astrologyMode: packagesDraft.astrologyMode,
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
              profileId: packagesDraft.primaryProfileId,
              partnerProfileId: entry.product.requiresSynastry ? entry.partnerProfileId : null,
              userQuestions: entry.userContext.trim() || null,
              intakeAnswers: entry.intakeAnswers,
              astrologyMode: 'vedic',
              sessionId: sessionIdRef.current,
            })),
          }
        : {
            idempotencyKey,
            sessionId: sessionIdRef.current,
            reportCatalogId: itemsToOrder[0].product.id,
            profileId: packagesDraft.primaryProfileId,
            partnerProfileId: itemsToOrder[0].product.requiresSynastry
              ? itemsToOrder[0].partnerProfileId
              : null,
            userQuestions: itemsToOrder[0].userContext.trim() || null,
            intakeAnswers: itemsToOrder[0].intakeAnswers,
            astrologyMode: 'vedic',
          };

      // Flush draft synchronously before network request so transient failures never lose work
      writeConsultationDraft(draftScope, {
        version: 4,
        updatedAt: new Date().toISOString(),
        custom: customDraft,
        packages: packagesDraft,
      });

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
        setSubmitError(
          data.error ||
            `Insufficient balance. You need ${formatFixedUsd(reqCredits)} (available: ${formatBalanceUsd(availCredits)}).`
        );
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Could not start your consultation order. Please try again.');
      }

      const returnedOrders = isBatch
        ? Array.isArray(data.orders)
          ? (data.orders as Array<{ id: string; status?: string; credits_charged?: number }>)
          : []
        : data.order
        ? [data.order as { id: string; status?: string; credits_charged?: number }]
        : [];

      if (
        returnedOrders.length === 0 ||
        !returnedOrders.every((ord) => Boolean(ord?.id))
      ) {
        throw new Error('Could not confirm your order was saved. Your draft has been kept safely.');
      }

      const totalCharged = Number(data.totalCreditsCharged ?? totalCredits);

      trackEvent('purchased', {
        topicSlug: itemsToOrder[0].product.topicSlug || null,
        productSlug: itemsToOrder[0].product.slug,
        metadata: {
          item_count: itemsToOrder.length,
          credits: totalCharged,
          is_batch: isBatch,
        },
      });

      // Remove ONLY the submitted package draft items after confirmed server acceptance; keep Custom draft intact
      const submittedIds = new Set(itemsToOrder.map((e) => e.slotLocalId));
      const remainingSlots = packagesDraft.slots.filter((s) => !submittedIds.has(s.localId));
      const nextPackagesDraft: PackagesConsultationDraft = {
        ...packagesDraft,
        slots: remainingSlots.length > 0 ? remainingSlots : [createEmptyPackageSlot(null)],
      };
      setPackagesDraft(nextPackagesDraft);
      if (hasCustomDraftContent(customDraft) || hasPackagesDraftContent(nextPackagesDraft)) {
        writeConsultationDraft(draftScope, {
          version: 4,
          updatedAt: new Date().toISOString(),
          custom: customDraft,
          packages: nextPackagesDraft,
        });
      } else {
        clearConsultationDraft(draftScope);
        setDraftSavedAt(null);
      }
      idempotencyRef.current = { fingerprint: '', key: createLocalId() };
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
        navigate(`/app/reports/${returnedOrders[0].id}`, { state: { justConfirmed: true } });
        return;
      }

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
      setSubmitError(err instanceof Error ? err.message : 'Checkout failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const profileOptions = profiles.map((p) => ({
    value: p.id,
    label: formatProfileLabel(p),
  }));

  const customProfile = profiles.find((p) => p.id === customDraft.primaryProfileId) || null;
  const packageProfile = profiles.find((p) => p.id === packagesDraft.primaryProfileId) || null;

  // Consolidated multi-package Warm Obsidian confirmation view
  if (confirmedBatch) {
    return (
      <div className="w-full space-y-4">
        <section
          className="w-full rounded-[24px] border border-[#B8965A]/28 bg-gradient-to-br from-[#25221E] to-[#2F2B26] p-5 sm:p-8 text-[#F4EFE6] shadow-[inset_0_1px_0_rgba(244,239,230,0.10),0_18px_40px_-14px_rgba(37,34,30,0.45)] space-y-6"
          aria-label="Order confirmation"
        >
          <div className="flex flex-col items-center text-center space-y-3.5">
            <div className="relative flex h-16 w-16 items-center justify-center" aria-hidden="true">
              <span className="absolute inset-0 rounded-full border border-[#B8965A]/25" />
              <span className="absolute inset-1.5 rounded-full border border-[#B8965A]/45" />
              <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#B8965A]/18 border border-[#B8965A]/75 text-[#DFC592]">
                <Check className="h-5 w-5" strokeWidth={2.5} />
              </span>
            </div>

            <div className="space-y-1.5 max-w-md">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8965A]">
                Your consultations have been confirmed
              </p>
              <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#F4EFE6] leading-tight">
                Your journey to clarity begins.
              </h2>
              <p className="text-xs sm:text-[13px] text-[#C8C0B4] leading-relaxed">
                All {confirmedBatch.orders.length} consultations are running independently. Open any consultation below to follow its progress.
                {confirmedBatch.batchId && (
                  <>
                    {' '}
                    Ref:{' '}
                    <span className="font-mono text-[#F4EFE6]">
                      {confirmedBatch.batchId.slice(0, 8)}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="rounded-[18px] border border-[#F4EFE6]/12 bg-[#1F1C18]/65 divide-y divide-[#F4EFE6]/10 overflow-hidden">
            {confirmedBatch.orders.map((ord) => (
              <Link
                key={ord.id}
                to={`/app/reports/${ord.id}`}
                className="flex items-center justify-between gap-3 p-4 hover:bg-[#F4EFE6]/6 transition-colors cc-focus-ring-dark"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-bold text-[#F4EFE6] break-words">
                    {ord.productName}
                  </p>
                  <p className="text-xs text-[#C8C0B4]">
                    <span className="capitalize">{ord.status}</span>
                    {ord.partnerProfileName && <span> · Partner: {ord.partnerProfileName}</span>}
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums text-[#DFC592]">
                      {formatFixedUsd(ord.creditsCharged)}
                    </span>
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#DFC592] shrink-0">
                  <span>View progress</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 pt-1 border-t border-[#F4EFE6]/12">
            <span className="text-xs font-medium text-[#C8C0B4]">Total charged</span>
            <span className="font-mono tabular-nums text-base font-bold text-[#F4EFE6]">
              {formatFixedUsd(confirmedBatch.totalCreditsCharged)}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmedBatch(null)}
              className="flex-1 min-h-[46px] rounded-[12px] border border-[#F4EFE6]/20 bg-[#332E28] hover:bg-[#3D3730] px-5 text-sm font-semibold text-[#F4EFE6] cc-focus-ring-dark cursor-pointer transition-colors"
            >
              Start Another Consultation
            </button>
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
    );
  }

  return (
    <div className={embedded ? 'w-full space-y-3' : 'w-full space-y-5'}>
      {/* Guest-to-account draft transfer prompt (never silently overwrites existing account draft) */}
      {pendingGuestTransfer && (
        <div className="rounded-2xl border border-[#B8965A]/35 bg-[#FBF6EB] p-4 space-y-3">
          <div className="space-y-1">
            <p className="text-[13.5px] font-semibold text-[#3D3830]">
              {pendingGuestTransfer.hasExistingAccountDraft
                ? 'Choose which consultation draft to keep'
                : 'Restore your guest draft?'}
            </p>
            <p className="text-xs leading-relaxed text-[#5E4A24]">
              {pendingGuestTransfer.hasExistingAccountDraft
                ? `You have both an account draft and a guest draft saved on this device (${summarizeDraftForPrompt(
                    pendingGuestTransfer.guestDraft
                  )}). Nothing has been overwritten.`
                : `We found a draft saved on this device before you signed in: ${summarizeDraftForPrompt(
                    pendingGuestTransfer.guestDraft
                  )}.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleAcceptGuestDraft}
              className="min-h-[38px] rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-3.5 text-xs font-semibold text-[#FAF7F2] cursor-pointer"
            >
              {pendingGuestTransfer.hasExistingAccountDraft
                ? 'Use guest draft'
                : 'Restore guest draft'}
            </button>
            <button
              type="button"
              onClick={handleDismissGuestDraft}
              className="min-h-[38px] rounded-xl border border-[#3D3830]/16 bg-[#FDFBF7] hover:bg-[#F1ECE3] px-3.5 text-xs font-semibold text-[#3D3830] cursor-pointer"
            >
              {pendingGuestTransfer.hasExistingAccountDraft
                ? 'Keep account draft'
                : 'Discard guest draft'}
            </button>
          </div>
        </div>
      )}

      {/* Mode switcher (only rendered when embedded standalone without top-level 3-tab bar) */}
      {(!hideModeSwitcher || activeDraftHasContent) && (
        <div
          className={`flex flex-wrap items-center gap-3 ${
            hideModeSwitcher ? 'justify-end' : 'justify-between'
          }`}
        >
          {!hideModeSwitcher && (
            <div
              role="tablist"
              aria-label="Consultation type"
              className="inline-flex items-center rounded-xl border border-[#3D3830]/12 bg-[#F1ECE3]/80 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'custom'}
                onClick={() => setMode('custom')}
                className={`min-h-[36px] rounded-lg px-4 text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  mode === 'custom'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                    : 'text-[#6E6559] hover:text-[#3D3830]'
                }`}
              >
                Custom
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'package'}
                onClick={() => setMode('package')}
                className={`min-h-[36px] rounded-lg px-4 text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  mode === 'package'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                    : 'text-[#6E6559] hover:text-[#3D3830]'
                }`}
              >
                Packages
              </button>
            </div>
          )}

          {/* Subtle saved-on-this-device indicator + Discard draft option */}
          {activeDraftHasContent && (
            <div className="flex items-center gap-2.5 text-[11.5px] text-[#8B8275]">
              {draftSavedAt && (
                <span className="inline-flex items-center gap-1">
                  <Check className="h-3 w-3 text-[#2D6A4F]" aria-hidden="true" />
                  <span>Saved on this device</span>
                </span>
              )}
              {!confirmDiscardOpen ? (
                <button
                  type="button"
                  onClick={() => setConfirmDiscardOpen(true)}
                  className="underline underline-offset-2 hover:text-[#7A3E36] cursor-pointer"
                >
                  Discard draft
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDiscardActiveDraft}
                    className="font-semibold text-[#7A3E36] hover:underline cursor-pointer"
                  >
                    Confirm
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setConfirmDiscardOpen(false)}
                    className="hover:text-[#3D3830] cursor-pointer"
                  >
                    Cancel
                  </button>
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* ASK QUESTION (CUSTOM CONSULTATION — DEFAULT) */}
      {mode === 'custom' && (
        <SurfaceCard
          as="section"
          level="elevated"
          radius="2xl"
          padding="none"
          className="w-full flex flex-col border-[rgba(61,56,48,0.14)]"
          aria-label="Custom consultation"
        >
          {/* Console Header */}
          <div
            className={`rounded-t-[24px] border-b border-[rgba(61,56,48,0.08)] ${
              embedded ? 'px-4 pt-4 pb-3.5 sm:px-5 sm:pt-5 sm:pb-4 space-y-1' : 'p-5 sm:p-6 space-y-1.5'
            }`}
          >
            <h2
              className={`font-cc-display font-bold tracking-[-0.02em] text-[#3D3830] leading-tight ${
                embedded ? 'text-[22px] sm:text-2xl' : 'text-2xl sm:text-[26px]'
              }`}
            >
              What&apos;s on your mind?
            </h2>
            <p className="text-[13.5px] leading-relaxed text-[#5C5449]">
              A personalised investigation into your life, circumstances, and decisions — followed by an ongoing conversation.
            </p>
          </div>

          <div className={embedded ? 'p-3.5 sm:p-4 space-y-3' : 'p-4 sm:p-6 space-y-4'}>
            {/* Region 1: Principal Situation & Context */}
            <div
              className={`rounded-[18px] border border-[rgba(61,56,48,0.10)] bg-[#F5F1E9] ${
                embedded ? 'p-3.5 sm:p-4 space-y-2' : 'p-4 sm:p-5 space-y-2.5'
              }`}
            >
              <label
                htmlFor="cc-custom-context"
                className="block text-[13.5px] font-bold tracking-[-0.01em] text-[#3D3830]"
              >
                Tell us what you would like to understand
              </label>
              <textarea
                id="cc-custom-context"
                rows={embedded ? 4 : 7}
                value={customDraft.contextText}
                onChange={(e) => {
                  setCustomDraft((prev) => ({ ...prev, contextText: e.target.value }));
                  if (customFeedback) setCustomFeedback(null);
                  if (customPreviewNotice) setCustomPreviewNotice(null);
                  if (customInsufficient) setCustomInsufficient(null);
                }}
                placeholder="Share your situation, background, timeline, key people involved, and what outcome or clarity you are hoping for…"
                className={`w-full rounded-[14px] border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] px-3.5 py-3 sm:px-4 sm:py-3.5 text-[15px] leading-[1.6] text-[#3D3830] placeholder:text-[#6E665B]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.04)] hover:border-[rgba(61,56,48,0.28)] focus:outline-none focus:border-[#8B7355] focus:ring-2 focus:ring-[#B8965A]/25 transition-colors resize-y ${
                  embedded ? 'min-h-[120px]' : 'min-h-[190px]'
                }`}
              />
              <p className="text-[12.5px] leading-relaxed text-[#5C5449]">
                {CUSTOM_CONTEXT_HELPER_VERBATIM}
              </p>
            </div>

            {/* Region 2: Optional Specific Questions */}
            <div
              className={`rounded-[18px] border border-[rgba(61,56,48,0.10)] bg-[#F5F1E9] ${
                embedded ? 'p-3.5 sm:p-4 space-y-2.5' : 'p-4 sm:p-5 space-y-3'
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label className="text-[13.5px] font-bold tracking-[-0.01em] text-[#3D3830]">
                  Additional context · Specific questions
                  <span className="font-normal text-[#6E665B]">
                    {' '}
                    (optional, up to {MAX_CUSTOM_QUESTIONS})
                  </span>
                </label>
              </div>

              <div className="space-y-2">
                {customDraft.questions.map((qText, idx) => (
                  <div key={`cq-${idx}`} className="flex items-start gap-2">
                    <input
                      type="text"
                      value={qText}
                      onChange={(e) => handleCustomQuestionChange(idx, e.target.value)}
                      placeholder={
                        idx === 0
                          ? 'e.g., Should I accept the leadership role or wait for a better fit?'
                          : `Related question ${idx + 1}`
                      }
                      aria-label={`Specific question ${idx + 1}`}
                      className="w-full min-h-[48px] rounded-[12px] border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] px-4 py-2.5 text-[14.5px] text-[#3D3830] placeholder:text-[#6E665B]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.04)] hover:border-[rgba(61,56,48,0.28)] focus:outline-none focus:border-[#8B7355] focus:ring-2 focus:ring-[#B8965A]/25 transition-colors"
                    />
                    {customDraft.questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomQuestion(idx)}
                        aria-label={`Remove question ${idx + 1}`}
                        className="min-h-[48px] w-11 shrink-0 rounded-[12px] inline-flex items-center justify-center text-[#6E665B] hover:text-[#7A3E36] hover:bg-[#7A3E36]/10 cursor-pointer cc-focus-ring"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {customDraft.questions.length < MAX_CUSTOM_QUESTIONS && (
                <button
                  type="button"
                  onClick={handleAddCustomQuestion}
                  className="inline-flex items-center gap-1.5 min-h-[40px] rounded-[10px] px-2 -ml-2 text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7]/80 transition-colors cursor-pointer cc-focus-ring"
                >
                  <Plus className="h-3.5 w-3.5 text-[#8B7355]" aria-hidden="true" />
                  <span>Add another question</span>
                </button>
              )}
            </div>

            {/* Region 3: Select your birth chart + Single / Dual Chart Selection */}
            <div
              className={`rounded-[18px] border border-[rgba(61,56,48,0.10)] bg-[#F5F1E9] ${
                embedded ? 'p-3.5 sm:p-4 space-y-3' : 'p-4 sm:p-5 space-y-3.5'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <User className="h-4 w-4 text-[#8B7355] shrink-0" aria-hidden="true" />
                  <p className="text-[13.5px] font-bold tracking-[-0.01em] text-[#3D3830]">
                    Select your birth chart
                  </p>
                </div>
                {(isAuthenticated || effectivePreviewMode) && profiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setEditingCustomProfile((prev) => !prev)}
                    className="min-h-[36px] rounded-[10px] border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#3D3830] hover:bg-[#FDFBF7] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.04)] cursor-pointer cc-focus-ring"
                  >
                    {editingCustomProfile ? 'Done' : 'Change'}
                  </button>
                )}
              </div>

              {isAuthenticated || effectivePreviewMode ? (
                profilesLoading ? (
                  <p className="text-xs text-[#6E665B] inline-flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Loading birth profiles…
                  </p>
                ) : profiles.length === 0 ? (
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5C5449]">
                    <span>No birth profile yet.</span>
                    <Link
                      to="/app/profiles"
                      className="inline-flex items-center gap-1 font-bold text-[#3D3830] underline underline-offset-2"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Add profile
                    </Link>
                  </div>
                ) : !editingCustomProfile && customProfile ? (
                  <div className="rounded-[12px] border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] px-3.5 py-3 text-xs text-[#5C5449] leading-relaxed">
                    <strong className="font-bold text-[#3D3830]">{customProfile.name}</strong>
                    {customProfile.is_default && ' (You)'} · Vedic Lahiri ·{' '}
                    <span className="tabular-nums">
                      {formatBirthDateDisplay(customProfile.birth_date)}
                    </span>
                    ,{' '}
                    <span className="tabular-nums">
                      {formatBirthTimeDisplay(customProfile.birth_time)}
                    </span>
                    , {formatBirthPlaceDisplay(customProfile)}
                  </div>
                ) : (
                  <div className="pt-1 max-w-md">
                    <label className="block text-[12px] font-bold text-[#3D3830] mb-1.5">
                      Birth profile
                    </label>
                    <CustomSelect
                      value={customDraft.primaryProfileId}
                      onChange={(val) => {
                        setCustomDraft((prev) => ({
                          ...prev,
                          primaryProfileId: val,
                          partnerProfileId: prev.partnerProfileId === val ? '' : prev.partnerProfileId,
                        }));
                        setEditingCustomProfile(false);
                      }}
                      options={profileOptions}
                      placeholder="Select birth profile"
                      searchable={profileOptions.length > 5}
                      boldTrigger
                      surface="elevated"
                      triggerClassName="border-[rgba(61,56,48,0.18)]"
                    />
                    <p className="mt-1.5 text-[11px] text-[#6E665B]">
                      Vedic Astrology · Sidereal (Lahiri)
                    </p>
                  </div>
                )
              ) : (
                <button
                  type="button"
                  onClick={handleGoToLogin}
                  className="min-h-[40px] text-xs font-bold text-[#3D3830] underline underline-offset-2 cursor-pointer"
                >
                  Sign in to select your birth profile
                </button>
              )}

              {/* Chart scope: Single chart vs Dual chart */}
              <div className="pt-3 border-t border-[rgba(61,56,48,0.10)] space-y-2.5">
                <div className="grid grid-cols-2 gap-1 rounded-[12px] bg-[#E8E1D5] border border-[rgba(61,56,48,0.10)] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setCustomDraft((prev) => ({ ...prev, chartScope: 'single', partnerProfileId: '' }));
                      setCustomFeedback(null);
                      setCustomPreviewNotice(null);
                    }}
                    className={`min-h-[40px] rounded-[9px] px-2 py-1.5 text-[11.5px] sm:text-xs leading-tight transition-all cursor-pointer cc-focus-ring ${
                      customDraft.chartScope === 'single'
                        ? 'bg-[#FFFFFF] text-[#3D3830] font-bold border border-[rgba(61,56,48,0.10)] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(61,56,48,0.08)]'
                        : 'text-[#5C5449] font-semibold hover:text-[#3D3830]'
                    }`}
                  >
                    Single chart · {formatFixedUsd(customPricing.singleChartCredits)}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomDraft((prev) => ({ ...prev, chartScope: 'dual' }));
                      setCustomFeedback(null);
                      setCustomPreviewNotice(null);
                    }}
                    className={`min-h-[40px] rounded-[9px] px-2 py-1.5 text-[11.5px] sm:text-xs leading-tight transition-all cursor-pointer cc-focus-ring ${
                      customDraft.chartScope === 'dual'
                        ? 'bg-[#FFFFFF] text-[#3D3830] font-bold border border-[rgba(61,56,48,0.10)] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(61,56,48,0.08)]'
                        : 'text-[#5C5449] font-semibold hover:text-[#3D3830]'
                    }`}
                  >
                    Dual chart · {formatFixedUsd(customPricing.dualChartCredits)}
                  </button>
                </div>

                {customDraft.chartScope === 'dual' && (
                  <div>
                    <label className="block text-[12px] font-bold text-[#3D3830] mb-1.5">
                      Second birth profile (partner, family member, or collaborator)
                    </label>
                    {isAuthenticated || effectivePreviewMode ? (
                      profiles.filter((p) => p.id !== customDraft.primaryProfileId).length > 0 ? (
                        <CustomSelect
                          value={customDraft.partnerProfileId}
                          onChange={(val) => {
                            setCustomDraft((prev) => ({ ...prev, partnerProfileId: val }));
                            if (customFeedback) setCustomFeedback(null);
                          }}
                          options={profiles
                            .filter((p) => p.id !== customDraft.primaryProfileId)
                            .map((p) => ({ value: p.id, label: formatProfileLabel(p) }))}
                          placeholder="Select second birth profile"
                          searchable={profiles.length > 5}
                          boldTrigger
                          surface="elevated"
                          triggerClassName="border-[rgba(61,56,48,0.18)]"
                        />
                      ) : (
                        <div className="flex items-center justify-between gap-2 text-xs text-[#5C5449]">
                          <span>Add a second birth profile for dual-chart analysis.</span>
                          <Link
                            to="/app/profiles"
                            className="inline-flex items-center gap-1 font-bold text-[#3D3830] underline underline-offset-2 shrink-0"
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                            Add profile
                          </Link>
                        </div>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={handleGoToLogin}
                        className="text-xs font-bold text-[#3D3830] underline underline-offset-2 cursor-pointer"
                      >
                        Sign in to select a second birth profile
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {customPreviewNotice && (
              <div className="rounded-[14px] border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#1F4B37]">
                {customPreviewNotice}
              </div>
            )}

            {customFeedback && (
              <div className="rounded-[14px] border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36] space-y-2 leading-relaxed">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{customFeedback}</span>
                </div>
                {customInsufficient && (
                  <Link
                    to="/app/billing"
                    className="inline-flex items-center justify-center rounded-[10px] bg-[#4A453D] px-3.5 py-2 text-xs font-bold text-[#FAF7F2]"
                  >
                    Add funds
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Compact Persistent Consultation footer — opaque background, stacked cleanly when embedded */}
          <div className="sticky bottom-0 z-20 rounded-b-[24px] border-t border-[rgba(61,56,48,0.12)] bg-[#FAF7F2] px-3.5 sm:px-5 py-3 sm:py-3.5 space-y-2.5 shadow-[0_-10px_24px_-18px_rgba(61,56,48,0.22)]">
            {customLocalShortfall > 0 && !customFeedback && (
              <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[#7A3E36]/20 bg-[#7A3E36]/6 px-3 py-1.5 text-[11.5px] text-[#7A3E36]">
                <span className="truncate">
                  Short by {formatBalanceUsd(customLocalShortfall)}
                </span>
                <Link
                  to="/app/billing"
                  className="shrink-0 rounded-[8px] bg-[#4A453D] px-2.5 py-1 text-[11px] font-bold text-[#FAF7F2]"
                >
                  Add funds
                </Link>
              </div>
            )}

            {customTemplateUnavailable && (
              <div className="flex items-center justify-between gap-2.5 rounded-[10px] border border-[#8B7355]/25 bg-[#F7F1E5] px-3 py-2 text-[11.5px] text-[#5C5449]">
                <span>Custom consultations are temporarily unavailable.</span>
                <button
                  type="button"
                  onClick={() => setMode('package')}
                  className="shrink-0 rounded-[8px] border border-[#3D3830]/18 bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-bold text-[#3D3830] hover:bg-[#FAF7F2] cursor-pointer cc-focus-ring"
                >
                  Packages
                </button>
              </div>
            )}

            {embedded ? (
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 min-w-0">
                  <p className="text-[12.5px] font-bold text-[#3D3830] leading-tight">
                    {customDraft.chartScope === 'dual' ? 'Dual-chart consultation' : 'Single-chart consultation'}
                  </p>
                  {isAuthenticated && !effectivePreviewMode ? (
                    <p
                      className={`text-[11px] font-mono tabular-nums ${
                        customLocalShortfall > 0 ? 'text-[#7A3E36] font-semibold' : 'text-[#6E665B]'
                      }`}
                    >
                      Balance {formatBalanceUsd(creditsBalance)}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#6E665B] leading-snug">
                      Includes verification &amp; follow-up chat
                    </p>
                  )}
                </div>

                <div className="flex flex-col-reverse min-[420px]:flex-row min-[420px]:flex-wrap items-stretch min-[420px]:items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('package')}
                    className="min-[420px]:flex-1 min-h-[44px] inline-flex items-center justify-center rounded-[12px] border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] hover:bg-[#FDFBF7] px-2.5 text-[12.5px] font-semibold text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.04)] transition-colors whitespace-nowrap cursor-pointer cc-focus-ring"
                  >
                    Or browse packages
                  </button>
                  <button
                    type="button"
                    disabled={
                      customSubmitting || customTemplateUnavailable || !customContinueState.canContinue
                    }
                    onClick={
                      isAuthenticated || effectivePreviewMode
                        ? () => void handleRequestCustomAnalysis()
                        : handleGoToLogin
                    }
                    className="min-[420px]:flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[12px] bg-[#4A453D] hover:bg-[#38342E] px-3 text-[13px] font-bold text-[#FAF7F2] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_6px_-1px_rgba(61,56,48,0.22)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer cc-focus-ring whitespace-nowrap"
                  >
                    {customSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Starting…</span>
                      </>
                    ) : customTemplateUnavailable ? (
                      <span>Unavailable</span>
                    ) : isAuthenticated || effectivePreviewMode ? (
                      <>
                        <span className="tabular-nums">Continue · {customPriceUsd}</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        <span className="tabular-nums">Sign in · {customPriceUsd}</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 md:gap-3">
                <div className="hidden sm:block min-w-0">
                  <p className="text-[12.5px] font-bold text-[#3D3830] leading-tight">
                    {customDraft.chartScope === 'dual' ? 'Dual-chart consultation' : 'Single-chart consultation'}
                  </p>
                  {isAuthenticated && !effectivePreviewMode ? (
                    <p
                      className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                        customLocalShortfall > 0 ? 'text-[#7A3E36] font-semibold' : 'text-[#6E665B]'
                      }`}
                    >
                      Balance {formatBalanceUsd(creditsBalance)}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#6E665B] mt-0.5">
                      Includes verification &amp; follow-up chat
                    </p>
                  )}
                </div>

                <div className="flex flex-1 md:flex-initial items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('package')}
                    className="hidden sm:inline-flex min-h-[46px] items-center justify-center rounded-[12px] border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] hover:bg-[#FDFBF7] px-4 text-[13px] font-semibold text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.04)] transition-colors whitespace-nowrap cursor-pointer cc-focus-ring"
                  >
                    Or browse packages
                  </button>
                  <button
                    type="button"
                    disabled={
                      customSubmitting || customTemplateUnavailable || !customContinueState.canContinue
                    }
                    onClick={
                      isAuthenticated || effectivePreviewMode
                        ? () => void handleRequestCustomAnalysis()
                        : handleGoToLogin
                    }
                    className="flex-1 md:flex-initial md:min-w-[196px] min-h-[46px] inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#4A453D] hover:bg-[#38342E] px-5 text-[14.5px] font-bold text-[#FAF7F2] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_6px_-1px_rgba(61,56,48,0.22)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer cc-focus-ring whitespace-nowrap"
                  >
                    {customSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Starting…</span>
                      </>
                    ) : customTemplateUnavailable ? (
                      <span>Unavailable</span>
                    ) : isAuthenticated || effectivePreviewMode ? (
                      <>
                        <span className="tabular-nums">Continue · {customPriceUsd}</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        <span className="tabular-nums">Sign in · {customPriceUsd}</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </SurfaceCard>
      )}

      {/* PACKAGES MODE — Unified Elevated Pure White Console */}
      {mode === 'package' && (
        <SurfaceCard
          as="section"
          level="elevated"
          radius="2xl"
          padding="none"
          className="w-full flex flex-col border-[rgba(61,56,48,0.14)]"
          aria-label="Consultation packages console"
        >
          {loadingCatalog ? (
            <div className="w-full px-6 py-16 text-center space-y-2.5">
              <Loader2 className="h-5 w-5 animate-spin text-[#B8965A] mx-auto" />
              <p className="text-sm text-[#5C5449]">Loading consultations…</p>
            </div>
          ) : catalogError || !catalog || selectableProducts.length === 0 ? (
            <div className="w-full px-6 py-12 text-center space-y-1.5">
              <p className="font-cc-display text-xl font-semibold text-[#3D3830]">
                Consultations are temporarily unavailable
              </p>
              <p className="text-xs text-[#6E665B]">
                {catalogError || 'No active consultation topics are configured yet.'}
              </p>
            </div>
          ) : (
            <>
              <div className="p-4 sm:p-6 space-y-4">
                <div className="space-y-4">
                  {packagesDraft.slots.map((slot, idx) => (
                    <InlinePackageCard
                      key={slot.localId}
                      slot={slot}
                      index={idx}
                      totalSlots={packagesDraft.slots.length}
                      topics={topics}
                      products={selectableProducts}
                      product={slot.productSlug ? productBySlug.get(slot.productSlug) || null : null}
                      profiles={profiles}
                      primaryProfileId={packagesDraft.primaryProfileId}
                      isAuthenticated={isAuthenticated}
                      effectivePreviewMode={effectivePreviewMode}
                      canRemove={packagesDraft.slots.length > 1 || Boolean(slot.productSlug)}
                      onUpdateSlot={handleUpdateSlot}
                      onSelectProduct={handleSelectSlotProduct}
                      onRemoveSlot={handleRemovePackageSlot}
                      onOpenAuthorProfile={handleOpenAuthorProfile}
                    />
                  ))}
                </div>

                {/* Add Another Package control */}
                {packagesDraft.slots.length < MAX_PACKAGE_SLOTS && (
                  <button
                    type="button"
                    onClick={handleAddPackageSlot}
                    className="w-full min-h-[48px] rounded-[14px] border border-dashed border-[rgba(61,56,48,0.24)] bg-[#FAF7F2] hover:bg-[#F1ECE3] px-4 inline-flex items-center justify-center gap-2 text-[13.5px] font-semibold text-[#3D3830] transition-colors cursor-pointer cc-focus-ring"
                  >
                    <Plus className="h-4 w-4 text-[#8B7355]" aria-hidden="true" />
                    <span>Add another package</span>
                  </button>
                )}

                {/* Shared Primary Birth Details — persistently visible even before package selection */}
                <div className="rounded-[18px] border border-[rgba(61,56,48,0.10)] bg-[#F5F1E9] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <User className="h-4 w-4 text-[#8B7355] shrink-0" aria-hidden="true" />
                      <p className="text-[13.5px] font-bold tracking-[-0.01em] text-[#3D3830]">
                        Select your birth chart
                      </p>
                    </div>
                    {(isAuthenticated || effectivePreviewMode) && profiles.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setEditingSharedProfile((prev) => !prev)}
                        className="min-h-[36px] rounded-[10px] border border-[rgba(61,56,48,0.18)] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#3D3830] hover:bg-[#FDFBF7] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.04)] cursor-pointer cc-focus-ring"
                      >
                        {editingSharedProfile ? 'Done' : 'Change'}
                      </button>
                    )}
                  </div>

                  {isAuthenticated || effectivePreviewMode ? (
                    profilesLoading ? (
                      <p className="text-xs text-[#6E665B] inline-flex items-center gap-2">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Loading profiles…
                      </p>
                    ) : profiles.length === 0 ? (
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5C5449]">
                        <span>No birth profile yet.</span>
                        <Link
                          to="/app/profiles"
                          className="inline-flex items-center gap-1 font-bold text-[#3D3830] underline underline-offset-2"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Add profile
                        </Link>
                      </div>
                    ) : !editingSharedProfile && packageProfile ? (
                      <div className="rounded-[12px] border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] px-3.5 py-3 text-xs text-[#5C5449] leading-relaxed">
                        <strong className="font-bold text-[#3D3830]">
                          {packageProfile.name}
                        </strong>
                        {packageProfile.is_default && ' (You)'} · Vedic Lahiri ·{' '}
                        <span className="tabular-nums">
                          {formatBirthDateDisplay(packageProfile.birth_date)}
                        </span>
                        ,{' '}
                        <span className="tabular-nums">
                          {formatBirthTimeDisplay(packageProfile.birth_time)}
                        </span>
                        , {formatBirthPlaceDisplay(packageProfile)}
                      </div>
                    ) : (
                      <div className="pt-1 max-w-md">
                        <label className="block text-[12px] font-bold text-[#3D3830] mb-1.5">
                          Primary birth profile
                        </label>
                        <CustomSelect
                          value={packagesDraft.primaryProfileId}
                          onChange={(val) => {
                            setPackagesDraft((prev) => ({ ...prev, primaryProfileId: val }));
                            setEditingSharedProfile(false);
                          }}
                          options={profileOptions}
                          placeholder="Select birth profile"
                          searchable={profileOptions.length > 5}
                          boldTrigger
                          surface="elevated"
                          triggerClassName="border-[rgba(61,56,48,0.18)]"
                        />
                        <p className="mt-1.5 text-[11px] text-[#6E665B]">
                          Vedic Astrology · Sidereal (Lahiri)
                        </p>
                      </div>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={handleGoToLogin}
                      className="min-h-[40px] text-xs font-bold text-[#3D3830] underline underline-offset-2 cursor-pointer"
                    >
                      Sign in to select your birth profile
                    </button>
                  )}
                </div>

                {previewNotice && (
                  <div className="rounded-[14px] border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#1F4B37]">
                    {previewNotice}
                  </div>
                )}

                {submitError && (
                  <div className="rounded-[14px] border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36] space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{submitError}</span>
                    </div>
                    {insufficientCredits && (
                      <Link
                        to="/app/billing"
                        className="inline-flex items-center justify-center rounded-[10px] bg-[#4A453D] px-3.5 py-2 text-xs font-bold text-[#FAF7F2]"
                      >
                        Add funds
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {/* Compact Persistent Consultation footer — opaque background, stacked cleanly when embedded */}
              <div className="sticky bottom-0 z-20 rounded-b-[24px] border-t border-[rgba(61,56,48,0.12)] bg-[#FAF7F2] px-3.5 sm:px-5 py-3 sm:py-3.5 space-y-2.5 shadow-[0_-10px_24px_-18px_rgba(61,56,48,0.22)]">
                {localShortfall > 0 && !submitError && (
                  <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[#7A3E36]/20 bg-[#7A3E36]/6 px-3 py-1.5 text-[11.5px] text-[#7A3E36]">
                    <span className="truncate">
                      Short by {formatBalanceUsd(localShortfall)}
                    </span>
                    <Link
                      to="/app/billing"
                      className="shrink-0 rounded-[8px] bg-[#4A453D] px-2.5 py-1 text-[11px] font-bold text-[#FAF7F2]"
                    >
                      Add funds
                    </Link>
                  </div>
                )}

                <div
                  className={
                    embedded
                      ? 'flex flex-col gap-2.5'
                      : 'flex items-center justify-between gap-3'
                  }
                >
                  <div
                    className={
                      embedded
                        ? 'flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 min-w-0'
                        : 'hidden sm:block min-w-0'
                    }
                  >
                    <p className="text-[12.5px] font-bold text-[#3D3830] leading-tight">
                      {selectedSlots.length === 0
                        ? '0 selected'
                        : `${selectedSlots.length} selected consultation${
                            selectedSlots.length === 1 ? '' : 's'
                          }`}
                    </p>
                    {isAuthenticated && !effectivePreviewMode ? (
                      <p
                        className={`text-[11px] font-mono tabular-nums ${
                          embedded ? '' : 'mt-0.5'
                        } ${
                          localShortfall > 0 ? 'text-[#7A3E36] font-semibold' : 'text-[#6E665B]'
                        }`}
                      >
                        Balance {formatBalanceUsd(creditsBalance)}
                      </p>
                    ) : (
                      <p
                        className={`text-[11px] font-mono tabular-nums text-[#6E665B] ${
                          embedded ? '' : 'mt-0.5'
                        }`}
                      >
                        {selectedSlots.length === 0 ? '—' : totalPrice.creditsText}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={submitting || !packagesContinueState.canContinue}
                    onClick={
                      isAuthenticated || effectivePreviewMode
                        ? () => void handlePlaceOrder()
                        : handleGoToLogin
                    }
                    className={`${
                      embedded ? 'w-full min-h-[44px]' : 'flex-1 sm:flex-initial sm:min-w-[200px] min-h-[46px]'
                    } inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#4A453D] hover:bg-[#38342E] px-5 text-[14px] sm:text-[14.5px] font-bold text-[#FAF7F2] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_6px_-1px_rgba(61,56,48,0.22)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer cc-focus-ring whitespace-nowrap`}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Starting…</span>
                      </>
                    ) : selectedSlots.length === 0 ? (
                      <>
                        <span>Continue</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </>
                    ) : isAuthenticated || effectivePreviewMode ? (
                      <>
                        <span className="tabular-nums">Continue · {formatFixedUsd(totalCredits)}</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        <span className="tabular-nums">Sign in · {formatFixedUsd(totalCredits)}</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
                {selectedSlots.length > 0 && packagesContinueState.missingReason && !submitError && (
                  <p className="text-[11px] text-[#6E665B] leading-snug">
                    {packagesContinueState.missingReason}
                  </p>
                )}
              </div>
            </>
          )}
        </SurfaceCard>
      )}
      <CompanionProfileSheet
        companion={activeAuthorCard}
        isOpen={Boolean(activeAuthorCard)}
        onClose={() => setActiveAuthorCard(null)}
        onStartChat={handleStartAuthorChat}
        assignedPackages={selectableProducts}
        onSelectPackage={(pkg) => {
          setPackagesDraft((prev) => {
            // If already in a slot, expand it without disturbing any input
            const existingIdx = prev.slots.findIndex((s) => s.productSlug === pkg.slug);
            if (existingIdx >= 0) {
              return {
                ...prev,
                slots: prev.slots.map((s, idx) => ({
                  ...s,
                  collapsed: idx !== existingIdx && Boolean(s.productSlug),
                })),
              };
            }
            // If an empty slot exists, fill it while keeping all other slots intact
            const emptyIdx = prev.slots.findIndex((s) => !s.productSlug);
            if (emptyIdx >= 0) {
              return {
                ...prev,
                slots: prev.slots.map((s, idx) =>
                  idx === emptyIdx
                    ? {
                        ...s,
                        topicSlug: pkg.topicSlug || s.topicSlug,
                        productSlug: pkg.slug,
                        productId: pkg.id,
                        productName: pkg.name,
                        priceCredits: pkg.priceCredits,
                        requiresSynastry: pkg.requiresSynastry,
                        collapsed: false,
                      }
                    : s
                ),
              };
            }
            // Otherwise append a new slot so existing draft inputs stay completely intact
            if (prev.slots.length < MAX_PACKAGE_SLOTS) {
              return {
                ...prev,
                slots: [
                  ...prev.slots.map((s) => (s.productSlug ? { ...s, collapsed: true } : s)),
                  {
                    ...createEmptyPackageSlot(pkg.topicSlug || null),
                    productSlug: pkg.slug,
                    productId: pkg.id,
                    productName: pkg.name,
                    priceCredits: pkg.priceCredits,
                    requiresSynastry: pkg.requiresSynastry,
                    collapsed: false,
                  },
                ],
              };
            }
            return prev;
          });
          setSubmitError(null);
          setInsufficientCredits(null);
          setPreviewNotice(null);
          if (activeMode !== 'packages') {
            onModeChange?.('packages');
          }
          trackEvent('question_previewed', {
            topicSlug: pkg.topicSlug || null,
            productSlug: pkg.slug,
          });
        }}
      />
    </div>
  );
};

export default UniversalConsultationForm;
