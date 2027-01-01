import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Compass,
  Download,
  Loader2,
  PenLine,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useActiveProfile } from './ActiveProfileContext';
import CustomSelect from './CustomSelect';
import { formatBalanceUsd, formatFixedUsd } from '../../lib/currency';
import { AppButton, SurfaceCard } from './ui/primitives';
import {
  HOME_BUTTON_STYLES,
  HomeProductPackageCard,
} from './home/HomeVisualPrimitives';
import {
  buildInstantClarityPackageHref,
  buildPexelsCardUrl,
  getCuratedPhotoPool,
} from './home/HomeInstantClaritySection';
import CompanionProfileSheet from './CompanionProfileSheet';
import type { PublicCompanionCard } from './chatTypes';
import AuthorAttributionChip, {
  resolveCompanionCardForProfile,
} from '../instantClarity/AuthorAttributionChip';
import type { ConsultationAuthorSummary } from '../../lib/instantClaritySchema';
import type {
  InstantClarityCatalogResponse,
  InstantClarityProductDTO,
} from '../instantClarity/types';

type StoreCategory = 'reports' | 'downloads' | 'upgrades' | 'credits' | 'plans';
type StoreActionKind =
  | 'route'
  | 'portable_export'
  | 'billing_pack'
  | 'billing_plan'
  | 'report_catalog';

interface StoreOwnershipState {
  owned?: boolean;
  status?: string | null;
  orderId?: string | null;
  isCurrentPlan?: boolean;
  profileId?: string | null;
  temporalRefreshCredits?: number;
  lastTemporalDate?: string | null;
}

interface StoreItem {
  id: string;
  skuRef: string;
  category: StoreCategory;
  title: string;
  shortDescription: string;
  coverImageUrl?: string | null;
  priceLabel?: string | null;
  creditCost?: number | null;
  enabled: boolean;
  featured: boolean;
  sortOrder: number;
  targetRoute: string;
  actionKind: StoreActionKind;
  ownership?: StoreOwnershipState;
  temporalRefreshCredits?: number;
}

type PrimaryTabId = 'all' | 'consultations' | 'credits' | 'upgrades' | 'downloads';

const PRIMARY_TABS: Array<{ id: PrimaryTabId; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'consultations', label: 'Consultations' },
  { id: 'credits', label: 'Credit Packs' },
  { id: 'upgrades', label: 'Upgrades' },
  { id: 'downloads', label: 'Downloads' },
];

const PREVIEW_STORE_ITEMS: StoreItem[] = [
  {
    id: 'preview-upgrade-lp',
    skuRef: 'life_portrait',
    category: 'upgrades',
    title: 'Life Portrait',
    shortDescription:
      'Six editorial chapters exploring personality, relationships, career, wealth, wellbeing, and growth. First Life chapter complimentary.',
    coverImageUrl: null,
    priceLabel: 'From $0.40',
    creditCost: 400,
    enabled: true,
    featured: true,
    sortOrder: 10,
    targetRoute: '/app/life-portrait',
    actionKind: 'route',
  },
  {
    id: 'preview-upgrade-ci',
    skuRef: 'chart_intelligence',
    category: 'upgrades',
    title: 'Chart Intelligence',
    shortDescription:
      'One-time permanent unlock per activated profile covering planetary strength, yogas, divisional charts, and temporal timing.',
    coverImageUrl: null,
    priceLabel: formatFixedUsd(20000),
    creditCost: 20000,
    enabled: true,
    featured: true,
    sortOrder: 15,
    targetRoute: '/app/intelligence',
    actionKind: 'route',
  },
  {
    id: 'preview-upgrade-activation',
    skuRef: 'chart_activation',
    category: 'upgrades',
    title: 'Additional Chart Activation',
    shortDescription:
      'One-time activation per birth profile to unlock deterministic calculations, Overview, and the full Vedic birth chart.',
    coverImageUrl: null,
    priceLabel: formatFixedUsd(5000),
    creditCost: 5000,
    enabled: true,
    featured: false,
    sortOrder: 20,
    targetRoute: '/app/profiles',
    actionKind: 'route',
  },
  {
    id: 'preview-portable',
    skuRef: 'portable_md.v1',
    category: 'downloads',
    title: 'Portable AI Chart Pack (.md)',
    shortDescription:
      'Download your deterministic Vedic natal chart as a structured Markdown dossier for any AI assistant. Includes optional live timing refreshes.',
    coverImageUrl: null,
    priceLabel: formatFixedUsd(2500),
    creditCost: 2500,
    enabled: true,
    featured: true,
    sortOrder: 25,
    targetRoute: '/app/intelligence',
    actionKind: 'portable_export',
    temporalRefreshCredits: 250,
  },
  {
    id: 'preview-credits',
    skuRef: 'credits',
    category: 'credits',
    title: 'Wallet Credit Packs',
    shortDescription:
      'One-time USD wallet funding packs that never expire. Use across consultations, unlocks, chat, and downloadable packs.',
    coverImageUrl: null,
    priceLabel: 'From $5.00',
    creditCost: 5000,
    enabled: true,
    featured: false,
    sortOrder: 30,
    targetRoute: '/app/billing',
    actionKind: 'billing_pack',
  },
];

function triggerMarkdownDownload(filename: string, markdown: string) {
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || 'cosmiccouncil-chart-pack.md';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function renderEditorialPlate(opts: {
  icon: React.ReactNode;
  eyebrow: string;
  accentLabel?: string;
  tone?: 'ivory' | 'obsidian' | 'brass';
}) {
  const toneClass =
    opts.tone === 'obsidian'
      ? 'bg-gradient-to-br from-[#1F2229] via-[#262A32] to-[#302C25] text-[#FAF7F2]'
      : opts.tone === 'brass'
      ? 'bg-gradient-to-br from-[#EFE7D8] via-[#F7F1E5] to-[#E5D6BC] text-[#3D3830]'
      : 'bg-gradient-to-br from-[#F1ECE2] via-[#FAF7F2] to-[#EAE1D1] text-[#3D3830]';

  const iconWrapClass =
    opts.tone === 'obsidian'
      ? 'border-[#C9B48C]/35 bg-[#FAF7F2]/10 text-[#C9B48C]'
      : 'border-[#B8965A]/30 bg-[#FDFBF7] text-[#8B7355]';

  const eyebrowClass =
    opts.tone === 'obsidian' ? 'text-[#C9B48C]' : 'text-[#8B7355]';

  return (
    <div className={`h-full w-full flex flex-col items-center justify-center gap-2 px-4 text-center ${toneClass}`}>
      <div className={`h-10 w-10 rounded-full border flex items-center justify-center ${iconWrapClass}`}>
        {opts.icon}
      </div>
      <span className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${eyebrowClass}`}>
        {opts.eyebrow}
      </span>
      {opts.accentLabel && (
        <span
          className={`text-[11px] font-mono tabular-nums ${
            opts.tone === 'obsidian' ? 'text-[#FAF7F2]/75' : 'text-[#5C5449]'
          }`}
        >
          {opts.accentLabel}
        </span>
      )}
    </div>
  );
}

const StorePage: React.FC = () => {
  const navigate = useNavigate();
  const { appUser, isPreviewMode, getAccessToken, refreshUser } = useAuth();
  const { profiles, activeProfile, activeProfileId, setActiveProfileId } = useActiveProfile();
  const [activeAuthorCard, setActiveAuthorCard] = useState<PublicCompanionCard | null>(null);

  const handleOpenAuthor = useCallback(
    (author: ConsultationAuthorSummary) => {
      void (async () => {
        const card = await resolveCompanionCardForProfile(
          author,
          isPreviewMode ? undefined : getAccessToken
        );
        setActiveAuthorCard(card);
      })();
    },
    [getAccessToken, isPreviewMode]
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

  const [storeItems, setStoreItems] = useState<StoreItem[]>(
    isPreviewMode ? PREVIEW_STORE_ITEMS : []
  );
  const [icCatalog, setIcCatalog] = useState<InstantClarityCatalogResponse | null>(null);
  const [creditsBalance, setCreditsBalance] = useState<number>(
    Number(appUser?.credits_balance || 0)
  );
  const [primaryTab, setPrimaryTab] = useState<PrimaryTabId>('all');
  const [activeTopicSlug, setActiveTopicSlug] = useState<string>('all');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const [busyItemKey, setBusyItemKey] = useState<string | null>(null);
  const [portableModal, setPortableModal] = useState<{
    item: StoreItem;
    mode: 'unlock_natal' | 'manage';
  } | null>(null);
  const [imageSeed] = useState<number>(() => Math.random());

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      // Load Instant Clarity catalog (public or preview fallback)
      const icPromise = (async (): Promise<InstantClarityCatalogResponse | null> => {
        if (isPreviewMode) {
          const r = await fetch('/api/instant-clarity/preview-samples').catch(() => null);
          return r && r.ok ? ((await r.json().catch(() => null)) as InstantClarityCatalogResponse | null) : null;
        }
        const r = await fetch('/api/instant-clarity/catalog').catch(() => null);
        if (r && r.ok) {
          return (await r.json().catch(() => null)) as InstantClarityCatalogResponse | null;
        }
        const fallback = await fetch('/api/instant-clarity/preview-samples').catch(() => null);
        return fallback && fallback.ok
          ? ((await fallback.json().catch(() => null)) as InstantClarityCatalogResponse | null)
          : null;
      })();

      if (isPreviewMode) {
        const ic = await icPromise;
        setIcCatalog(ic);
        setStoreItems(PREVIEW_STORE_ITEMS);
        setIsLoading(false);
        return;
      }

      const token = await getAccessToken();
      const storePromise = token
        ? fetch(
            `/api/store/catalog${
              activeProfileId ? `?profileId=${encodeURIComponent(activeProfileId)}` : ''
            }`,
            { headers: { Authorization: `Bearer ${token}` } }
          ).catch(() => null)
        : Promise.resolve(null);

      const [ic, storeRes] = await Promise.all([icPromise, storePromise]);
      setIcCatalog(ic);

      if (storeRes) {
        const data = await storeRes.json().catch(() => ({}));
        if (!storeRes.ok) {
          throw new Error(data.error || 'Unable to load Store catalog.');
        }
        setStoreItems(Array.isArray(data.items) ? (data.items as StoreItem[]) : []);
        if (typeof data.creditsBalance === 'number') {
          setCreditsBalance(data.creditsBalance);
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to load Store right now.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeProfileId, getAccessToken, isPreviewMode]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (typeof appUser?.credits_balance === 'number') {
      setCreditsBalance(appUser.credits_balance);
    }
  }, [appUser?.credits_balance]);

  // Sorted consultation topics matching Homepage ordering
  const topics = useMemo(() => {
    const list = [...(icCatalog?.topics || [])];
    const getOrderRank = (slug: string, name: string): number => {
      const s = slug.toLowerCase().trim();
      const n = name.toLowerCase().trim();
      if (s === 'love' || n.includes('love')) return 0;
      if (s === 'marriage' || n === 'marriage') return 1;
      if (s === 'married-life' || n.includes('married life')) return 2;
      if (s === 'career' || n === 'career' || (n.includes('career') && !n.includes('profession'))) return 3;
      if (s === 'children' || n.includes('children') || n.includes('parenthood')) return 4;
      if (s.includes('profession') || s.includes('business') || n.includes('profession') || n.includes('business')) return 5;
      return 99;
    };
    return list.sort((a, b) => {
      const ra = getOrderRank(a.slug || '', a.name || '');
      const rb = getOrderRank(b.slug || '', b.name || '');
      if (ra !== rb) return ra - rb;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [icCatalog?.topics]);

  const icProducts = useMemo<InstantClarityProductDTO[]>(
    () => (icCatalog?.products || []).filter((p) => !p.isCustomOrderTemplate),
    [icCatalog?.products]
  );

  // Pick curated Pexels photo per Instant Clarity product (reusing Homepage helper)
  const icImageMap = useMemo(() => {
    const map: Record<string, string | null> = {};
    let state = Math.floor(imageSeed * 0xffffffff) || 0x9e3779b9;
    const nextRand = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 0x100000000;
    };
    for (const pkg of icProducts) {
      const key = pkg.id || pkg.slug;
      const pool = getCuratedPhotoPool(pkg);
      if (pool.length > 0) {
        const idx = Math.floor(nextRand() * pool.length);
        map[key] = buildPexelsCardUrl(pool[idx]);
      } else {
        map[key] = pkg.artworkUrl || null;
      }
    }
    return map;
  }, [icProducts, imageSeed]);

  // Custom Consultation card (sourced from Store catalog or live Instant Clarity customPricing)
  const customConsultationItem = useMemo<StoreItem | null>(() => {
    const fromStore = storeItems.find((i) => i.skuRef === 'custom_consultation');
    if (fromStore) return fromStore;
    const singleCredits = icCatalog?.customPricing?.singleChartCredits;
    if (icCatalog?.customTemplateAvailable === false && !isPreviewMode) return null;
    return {
      id: 'derived-custom-consultation',
      skuRef: 'custom_consultation',
      category: 'reports',
      title: 'Custom Consultation',
      shortDescription:
        'Ask any specific question for a tailored, chart-grounded written reading prepared for one or two birth charts.',
      priceLabel:
        typeof singleCredits === 'number' && singleCredits > 0
          ? `From ${formatFixedUsd(singleCredits)}`
          : 'From $5.00',
      creditCost: typeof singleCredits === 'number' ? singleCredits : 5000,
      enabled: true,
      featured: true,
      sortOrder: 5,
      targetRoute: '/app/reports?tab=ask',
      actionKind: 'route',
    };
  }, [icCatalog?.customPricing?.singleChartCredits, icCatalog?.customTemplateAvailable, isPreviewMode, storeItems]);

  // Partition Store items (exclude plans for credit-only launch & avoid duplicating IC packages)
  const creditPackItems = useMemo(
    () => storeItems.filter((i) => i.category === 'credits'),
    [storeItems]
  );
  const upgradeItems = useMemo(
    () => storeItems.filter((i) => i.category === 'upgrades'),
    [storeItems]
  );
  const downloadItems = useMemo(
    () => storeItems.filter((i) => i.category === 'downloads'),
    [storeItems]
  );

  const filteredIcProducts = useMemo(() => {
    if (activeTopicSlug === 'all') return icProducts;
    return icProducts.filter((p) => p.topicSlug === activeTopicSlug);
  }, [activeTopicSlug, icProducts]);

  const showConsultations = primaryTab === 'all' || primaryTab === 'consultations';
  const showCredits = primaryTab === 'all' || primaryTab === 'credits';
  const showUpgrades = primaryTab === 'all' || primaryTab === 'upgrades';
  const showDownloads = primaryTab === 'all' || primaryTab === 'downloads';

  const handlePortableNatal = async (item: StoreItem) => {
    if (isPreviewMode) {
      setNoticeMessage('This is a preview. Sign in to unlock or download your chart pack.');
      setPortableModal(null);
      return;
    }
    if (!activeProfileId) {
      setErrorMessage('Select or add a birth profile first to download a chart pack.');
      return;
    }
    setBusyItemKey(`${item.id}:natal`);
    setErrorMessage(null);
    setNoticeMessage(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch(
        `/api/intelligence/profiles/${encodeURIComponent(activeProfileId)}/portable-export/natal`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ includeCoordinates: false }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not export Portable AI Chart Pack.');
      }
      if (typeof data.markdown === 'string') {
        triggerMarkdownDownload(
          typeof data.filename === 'string' ? data.filename : 'cosmiccouncil-chart-pack.md',
          data.markdown
        );
      }
      const charged = Number(data.creditsCharged || 0);
      setNoticeMessage(
        data.idempotentRedownload || charged === 0
          ? 'Portable AI Chart Pack downloaded (no additional charge).'
          : `Portable AI Chart Pack unlocked and downloaded (${formatBalanceUsd(charged)} used).`
      );
      setPortableModal(null);
      await Promise.all([refreshUser(), loadAll()]);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to download chart pack.'
      );
    } finally {
      setBusyItemKey(null);
    }
  };

  const handlePortableTemporal = async (item: StoreItem) => {
    if (isPreviewMode) {
      setNoticeMessage('This is a preview. Sign in to refresh live timing.');
      setPortableModal(null);
      return;
    }
    if (!activeProfileId) {
      setErrorMessage('Select or add a birth profile first.');
      return;
    }
    const targetDateIso = getTodayIso();
    setBusyItemKey(`${item.id}:temporal`);
    setErrorMessage(null);
    setNoticeMessage(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch(
        `/api/intelligence/profiles/${encodeURIComponent(activeProfileId)}/portable-export/temporal`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ targetDateIso, includeCoordinates: false }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not refresh timing pack.');
      }
      if (typeof data.markdown === 'string') {
        triggerMarkdownDownload(
          typeof data.filename === 'string'
            ? data.filename
            : `cosmiccouncil-timing-${targetDateIso}.md`,
          data.markdown
        );
      }
      const charged = Number(data.creditsCharged || 0);
      setNoticeMessage(
        data.idempotentRedownload || charged === 0
          ? `Timing refresh for ${targetDateIso} downloaded.`
          : `Timing refresh for ${targetDateIso} downloaded (${formatBalanceUsd(charged)} used).`
      );
      setPortableModal(null);
      await Promise.all([refreshUser(), loadAll()]);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to refresh timing pack.'
      );
    } finally {
      setBusyItemKey(null);
    }
  };

  const renderStoreCardPlate = (item: StoreItem) => {
    if (item.coverImageUrl) return undefined;
    if (item.skuRef === 'custom_consultation') {
      return renderEditorialPlate({
        icon: <PenLine className="h-4 w-4" strokeWidth={1.6} />,
        eyebrow: 'Bespoke Reading',
        accentLabel: '1 or 2 Birth Charts',
        tone: 'obsidian',
      });
    }
    if (item.skuRef === 'chart_intelligence') {
      return renderEditorialPlate({
        icon: <Compass className="h-4 w-4" strokeWidth={1.6} />,
        eyebrow: 'Permanent Unlock',
        accentLabel: 'Per Activated Profile',
        tone: 'obsidian',
      });
    }
    if (item.skuRef === 'life_portrait') {
      return renderEditorialPlate({
        icon: <BookOpen className="h-4 w-4" strokeWidth={1.6} />,
        eyebrow: 'Six Chapters',
        accentLabel: 'Life · Love · Career',
        tone: 'brass',
      });
    }
    if (item.skuRef === 'chart_activation') {
      return renderEditorialPlate({
        icon: <Sparkles className="h-4 w-4" strokeWidth={1.6} />,
        eyebrow: 'Profile Unlock',
        accentLabel: 'One-Time Fee',
        tone: 'ivory',
      });
    }
    if (item.category === 'downloads') {
      const refreshCredits =
        item.ownership?.temporalRefreshCredits ?? item.temporalRefreshCredits ?? 250;
      return renderEditorialPlate({
        icon: <Download className="h-4 w-4" strokeWidth={1.6} />,
        eyebrow: 'Markdown Dossier',
        accentLabel: `Timing Refresh ${formatFixedUsd(refreshCredits)}`,
        tone: 'brass',
      });
    }
    if (item.category === 'credits') {
      return renderEditorialPlate({
        icon: <Coins className="h-4 w-4" strokeWidth={1.6} />,
        eyebrow: 'USD Wallet Credit',
        accentLabel: 'Never Expires',
        tone: 'obsidian',
      });
    }
    return renderEditorialPlate({
      icon: <Sparkles className="h-4 w-4" strokeWidth={1.6} />,
      eyebrow: 'CosmicCouncil',
      tone: 'ivory',
    });
  };

  const totalVisibleCount =
    (showConsultations ? filteredIcProducts.length + (customConsultationItem ? 1 : 0) : 0) +
    (showCredits ? creditPackItems.length : 0) +
    (showUpgrades ? upgradeItems.length : 0) +
    (showDownloads ? downloadItems.length : 0);

  return (
    <div className="max-w-6xl space-y-6">
      {/* Editorial Header */}
      <section className="flex flex-col gap-4 border-b border-[#3D3830]/10 pb-5 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-1.5 text-xs text-[#8B8275]">
            <ShoppingBag className="h-3.5 w-3.5 text-[#B8965A]" />
            <span>Curated Showcase</span>
          </p>
          <h1 className="font-cc-display text-3xl sm:text-4xl font-bold text-[#3D3830] tracking-[-0.025em]">
            Store
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isPreviewMode && profiles.length > 0 && (
            <div className="w-48">
              <CustomSelect
                value={activeProfileId}
                onChange={setActiveProfileId}
                ariaLabel="Active profile for ownership status"
                size="sm"
                surface="canvas"
                options={profiles.map((p) => ({
                  value: p.id,
                  label: p.short_name || p.name,
                }))}
              />
            </div>
          )}

          {!isPreviewMode && (
            <Link
              to="/app/billing"
              className="inline-flex items-center gap-2 rounded-full border border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.05)] hover:bg-[#F7F1E5] transition-colors"
            >
              <Coins className="h-3.5 w-3.5 text-[#B8965A]" />
              <span className="tabular-nums">{formatBalanceUsd(creditsBalance)}</span>
            </Link>
          )}
        </div>
      </section>

      {/* Notices */}
      {isPreviewMode && (
        <SurfaceCard
          level="structural"
          radius="lg"
          padding="sm"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#5C5449]"
        >
          <span>
            You are viewing a preview of the CosmicCouncil Store. Sign in to see owned items and use your USD wallet balance.
          </span>
          <Link
            to="/app/login"
            className="inline-flex items-center justify-center rounded-[10px] bg-[#4A453D] px-4 py-1.5 text-xs font-bold text-[#FAF7F2] hover:bg-[#38342E] shrink-0"
          >
            Sign in
          </Link>
        </SurfaceCard>
      )}

      {noticeMessage && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#2D6A4F]/20 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{noticeMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setNoticeMessage(null)}
            className="text-[11px] underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#7A3E36]/20 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-[11px] underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Primary Category Pills (matching Homepage pill visual language) */}
      <div className="space-y-2.5">
        <div
          role="tablist"
          aria-label="Store categories"
          className="flex items-center gap-1.5 overflow-x-auto overscroll-x-contain pb-1 no-scrollbar"
        >
          {PRIMARY_TABS.map((tab) => {
            const isSelected = primaryTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setPrimaryTab(tab.id);
                  if (tab.id !== 'consultations' && tab.id !== 'all') {
                    setActiveTopicSlug('all');
                  }
                }}
                className={`shrink-0 h-8 px-3.5 text-[12px] transition-all duration-200 ease-out cursor-pointer ${
                  isSelected ? HOME_BUTTON_STYLES.obsidian : HOME_BUTTON_STYLES.ivory
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Secondary Consultation Topic Filter Pills */}
        {primaryTab === 'consultations' && topics.length > 0 && (
          <div
            role="tablist"
            aria-label="Consultation topics"
            className="flex items-center gap-1.5 overflow-x-auto overscroll-x-contain pb-1 no-scrollbar"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTopicSlug === 'all'}
              onClick={() => setActiveTopicSlug('all')}
              className={`shrink-0 h-7 px-3 inline-flex items-center justify-center rounded-full border text-[11.5px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980] ${
                activeTopicSlug === 'all'
                  ? 'border-[#8E7648]/[0.42] bg-gradient-to-b from-[#CCBB98] to-[#B8A680] text-[#111418]'
                  : 'border-[#3D3830]/[0.14] bg-[#FDFBF7] text-[#3D3830] hover:bg-[#FFFFFF] hover:border-[#3D3830]/[0.24]'
              }`}
            >
              All Topics
            </button>
            {topics.map((topic) => {
              const isSelected = activeTopicSlug === topic.slug;
              return (
                <button
                  key={topic.slug}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTopicSlug(topic.slug)}
                  className={`shrink-0 h-7 px-3 inline-flex items-center justify-center rounded-full border text-[11.5px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980] ${
                    isSelected
                      ? 'border-[#8E7648]/[0.42] bg-gradient-to-b from-[#CCBB98] to-[#B8A680] text-[#111418]'
                      : 'border-[#3D3830]/[0.14] bg-[#FDFBF7] text-[#3D3830] hover:bg-[#FFFFFF] hover:border-[#3D3830]/[0.24]'
                  }`}
                >
                  {topic.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] animate-pulse"
            >
              <div className="aspect-[16/10] w-full bg-[#EAE3D7]" />
              <div className="space-y-2.5 px-3 py-2.5 sm:px-3.5 sm:py-3">
                <div className="h-3.5 w-4/5 rounded bg-[#EAE3D7]" />
                <div className="h-3 w-1/3 rounded bg-[#F1ECE2]" />
              </div>
            </div>
          ))}
        </div>
      ) : totalVisibleCount === 0 ? (
        <div className="rounded-3xl border border-[#3D3830]/10 bg-[#FDFBF7] px-6 py-12 text-center space-y-2">
          <p className="font-cc-display text-xl text-[#3D3830]">
            No items in this category yet
          </p>
          <p className="text-xs text-[#8B8275] max-w-md mx-auto">
            Switch to another category above to explore available consultations, credit packs, upgrades, and downloads.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Consultations Grid (reuses exact Homepage Instant Clarity cards + Custom Consultation) */}
          {showConsultations && (filteredIcProducts.length > 0 || customConsultationItem) && (
            <section className="space-y-3">
              {primaryTab === 'all' && (
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                    Consultations
                  </h2>
                  <button
                    type="button"
                    onClick={() => setPrimaryTab('consultations')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#6A5736] hover:text-[#2D2923] cursor-pointer"
                  >
                    <span>Filter by topic</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 items-stretch gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4">
                {activeTopicSlug === 'all' && customConsultationItem && (
                  <HomeProductPackageCard
                    key={customConsultationItem.id}
                    imageUrl={customConsultationItem.coverImageUrl}
                    mediaSlot={renderStoreCardPlate(customConsultationItem)}
                    title={customConsultationItem.title}
                    subtitle={customConsultationItem.shortDescription}
                    priceLabel={customConsultationItem.priceLabel || 'From $5.00'}
                    badgeLabel="Custom Consultation"
                    allowTitleWrap
                    aspectClassName="aspect-[16/10]"
                    to={customConsultationItem.targetRoute || '/app/reports?tab=ask'}
                  />
                )}
                {filteredIcProducts.map((pkg) => (
                  <HomeProductPackageCard
                    key={pkg.id || pkg.slug}
                    imageUrl={icImageMap[pkg.id || pkg.slug] ?? null}
                    title={pkg.name}
                    subtitle={pkg.shortDescription || undefined}
                    priceLabel={formatFixedUsd(pkg.priceCredits)}
                    badgeLabel={pkg.topicName || undefined}
                    allowTitleWrap
                    aspectClassName="aspect-[16/10]"
                    to={buildInstantClarityPackageHref(pkg)}
                    footerSlot={
                      pkg.author ? (
                        <AuthorAttributionChip
                          author={pkg.author}
                          onSelect={handleOpenAuthor}
                          variant="card"
                        />
                      ) : undefined
                    }
                  />
                ))}
              </div>
            </section>
          )}

          {/* Upgrades Grid (Life Portrait, Chart Intelligence, Chart Activation) */}
          {showUpgrades && upgradeItems.length > 0 && (
            <section className="space-y-3">
              {primaryTab === 'all' && (
                <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                  Upgrades
                </h2>
              )}
              <div className="grid grid-cols-2 items-stretch gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4">
                {upgradeItems.map((item) => (
                  <HomeProductPackageCard
                    key={item.id}
                    imageUrl={item.coverImageUrl}
                    mediaSlot={renderStoreCardPlate(item)}
                    title={item.title}
                    subtitle={item.shortDescription}
                    priceLabel={item.priceLabel || 'Open'}
                    badgeLabel={item.ownership?.owned ? 'Unlocked' : 'Upgrade'}
                    footerNote={
                      item.ownership?.owned
                        ? 'Already active for this profile'
                        : undefined
                    }
                    allowTitleWrap
                    aspectClassName="aspect-[16/10]"
                    to={isPreviewMode ? '/app/login' : item.targetRoute}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Downloads Grid (Portable AI Chart Pack .md + temporal refresh) */}
          {showDownloads && downloadItems.length > 0 && (
            <section className="space-y-3">
              {primaryTab === 'all' && (
                <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                  Downloads
                </h2>
              )}
              <div className="grid grid-cols-2 items-stretch gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4">
                {downloadItems.map((item) => {
                  const isPortable = item.actionKind === 'portable_export';
                  const isOwned = Boolean(item.ownership?.owned);
                  const refreshCredits =
                    item.ownership?.temporalRefreshCredits ?? item.temporalRefreshCredits ?? 250;
                  const footerNote = isOwned
                    ? `Owned · Timing refresh ${formatFixedUsd(refreshCredits)}`
                    : `Optional timing refresh ${formatFixedUsd(refreshCredits)}`;

                  if (isPortable && !isPreviewMode) {
                    return (
                      <HomeProductPackageCard
                        key={item.id}
                        imageUrl={item.coverImageUrl}
                        mediaSlot={renderStoreCardPlate(item)}
                        title={item.title}
                        subtitle={item.shortDescription}
                        priceLabel={
                          isOwned ? 'Download' : item.priceLabel || formatFixedUsd(item.creditCost || 2500)
                        }
                        badgeLabel={isOwned ? 'Owned' : 'Download'}
                        footerNote={footerNote}
                        allowTitleWrap
                        aspectClassName="aspect-[16/10]"
                        onClick={() =>
                          setPortableModal({
                            item,
                            mode: isOwned ? 'manage' : 'unlock_natal',
                          })
                        }
                      />
                    );
                  }

                  return (
                    <HomeProductPackageCard
                      key={item.id}
                      imageUrl={item.coverImageUrl}
                      mediaSlot={renderStoreCardPlate(item)}
                      title={item.title}
                      subtitle={item.shortDescription}
                      priceLabel={item.priceLabel || formatFixedUsd(item.creditCost || 2500)}
                      badgeLabel="Download"
                      footerNote={footerNote}
                      allowTitleWrap
                      aspectClassName="aspect-[16/10]"
                      to={isPreviewMode ? '/app/login' : item.targetRoute}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* Credit Packs Grid */}
          {showCredits && creditPackItems.length > 0 && (
            <section className="space-y-3">
              {primaryTab === 'all' && (
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                    Credit Packs
                  </h2>
                  <Link
                    to="/app/billing"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#6A5736] hover:text-[#2D2923]"
                  >
                    <span>Open Wallet</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              )}
              <div className="grid grid-cols-2 items-stretch gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4">
                {creditPackItems.map((item) => (
                  <HomeProductPackageCard
                    key={item.id}
                    imageUrl={item.coverImageUrl}
                    mediaSlot={renderStoreCardPlate(item)}
                    title={item.title}
                    subtitle={item.shortDescription}
                    priceLabel={item.priceLabel || 'View in Billing'}
                    badgeLabel="Wallet Pack"
                    allowTitleWrap
                    aspectClassName="aspect-[16/10]"
                    to={isPreviewMode ? '/app/login' : item.targetRoute || '/app/billing'}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Credit-Only Billing Footer */}
          <SurfaceCard
            level="structural"
            radius="2xl"
            padding="md"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <p className="text-xs text-[#5C5449]">
              Consultations, upgrades, and portable downloads deduct from your USD wallet balance. One-time credit packs are purchased securely in Billing.
            </p>
            <Link
              to="/app/billing"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3D3830] hover:underline shrink-0"
            >
              <span>Go to Billing</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </SurfaceCard>
        </div>
      )}

      {/* Portable AI Chart Pack Action Modal */}
      {portableModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="store-portable-modal-title"
        >
          <div
            aria-hidden="true"
            onClick={() => setPortableModal(null)}
            className="fixed inset-0 bg-[#3D3830]/45 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
                  Portable Download
                </p>
                <h3
                  id="store-portable-modal-title"
                  className="font-cc-display text-2xl font-semibold text-[#3D3830] mt-0.5"
                >
                  {portableModal.item.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPortableModal(null)}
                aria-label="Close modal"
                className="rounded-full p-1.5 text-[#8B8275] hover:bg-[#F1ECE3] hover:text-[#3D3830] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!activeProfileId ? (
              <div className="space-y-3">
                <p className="text-xs text-[#5C5449]">
                  Select or create a birth profile first to unlock and download this chart pack.
                </p>
                <Link
                  to="/app/profiles"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#4A453D] px-4 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E]"
                >
                  <span>Open Profiles</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : portableModal.mode === 'unlock_natal' ? (
              <div className="space-y-4">
                <p className="text-xs text-[#5C5449] leading-relaxed">
                  Unlock the structured natal Markdown dossier for{' '}
                  <strong className="text-[#3D3830]">
                    {activeProfile?.short_name || activeProfile?.name || 'this profile'}
                  </strong>{' '}
                  for{' '}
                  <strong className="font-mono tabular-nums text-[#3D3830]">
                    {formatFixedUsd(Number(portableModal.item.creditCost || 2500))}
                  </strong>
                  . Re-downloads of the natal pack are free; optional live timing refreshes are{' '}
                  <span className="font-mono tabular-nums">
                    {formatFixedUsd(
                      portableModal.item.ownership?.temporalRefreshCredits ??
                        portableModal.item.temporalRefreshCredits ??
                        250
                    )}
                  </span>
                  .
                </p>
                <div className="flex items-center justify-between rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 px-4 py-2.5 text-xs">
                  <span className="text-[#8B8275]">Wallet balance</span>
                  <span className="font-mono tabular-nums font-semibold text-[#3D3830]">
                    {formatBalanceUsd(creditsBalance)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <AppButton
                    variant="primary"
                    size="sm"
                    fullWidth
                    loading={busyItemKey === `${portableModal.item.id}:natal`}
                    leadingIcon={<Download className="h-3.5 w-3.5" />}
                    onClick={() => void handlePortableNatal(portableModal.item)}
                  >
                    Unlock &amp; Download
                  </AppButton>
                  <AppButton
                    variant="secondary"
                    size="sm"
                    onClick={() => setPortableModal(null)}
                  >
                    Cancel
                  </AppButton>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#5C5449] leading-relaxed">
                  Your natal pack for{' '}
                  <strong className="text-[#3D3830]">
                    {activeProfile?.short_name || activeProfile?.name || 'this profile'}
                  </strong>{' '}
                  is already unlocked. Re-download anytime or generate a fresh timing addendum for today ({getTodayIso()}).
                </p>
                {portableModal.item.ownership?.lastTemporalDate && (
                  <p className="text-[11px] text-[#8B8275] tabular-nums">
                    Last timing refresh: {portableModal.item.ownership.lastTemporalDate}
                  </p>
                )}
                <div className="space-y-2 pt-1">
                  <AppButton
                    variant="primary"
                    size="sm"
                    fullWidth
                    loading={busyItemKey === `${portableModal.item.id}:natal`}
                    disabled={Boolean(busyItemKey)}
                    leadingIcon={<Download className="h-3.5 w-3.5" />}
                    onClick={() => void handlePortableNatal(portableModal.item)}
                  >
                    Download Natal Pack (Free)
                  </AppButton>
                  <AppButton
                    variant="secondary"
                    size="sm"
                    fullWidth
                    loading={busyItemKey === `${portableModal.item.id}:temporal`}
                    disabled={Boolean(busyItemKey)}
                    leadingIcon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={() => void handlePortableTemporal(portableModal.item)}
                  >
                    {`Refresh Live Timing (${formatFixedUsd(
                      portableModal.item.ownership?.temporalRefreshCredits ??
                        portableModal.item.temporalRefreshCredits ??
                        250
                    )})`}
                  </AppButton>
                </div>
                {busyItemKey && (
                  <div className="flex items-center justify-center gap-2 text-[11px] text-[#8B8275]">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Preparing Markdown dossier…</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      <CompanionProfileSheet
        companion={activeAuthorCard}
        isOpen={Boolean(activeAuthorCard)}
        onClose={() => setActiveAuthorCard(null)}
        onStartChat={handleStartAuthorChat}
        assignedPackages={icProducts}
        getPackageThumbnailUrl={(pkg) => icImageMap[pkg.id || pkg.slug] ?? pkg.artworkUrl ?? null}
      />
    </div>
  );
};

export default StorePage;
