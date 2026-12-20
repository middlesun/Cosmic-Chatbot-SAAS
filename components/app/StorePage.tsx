import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Crown,
  Download,
  FileText,
  Loader2,
  Lock,
  RefreshCw,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useActiveProfile } from './ActiveProfileContext';
import CustomSelect from './CustomSelect';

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

type CategoryFilter = 'all' | StoreCategory;

const CATEGORY_TABS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'reports', label: 'Reports' },
  { id: 'downloads', label: 'Downloads' },
  { id: 'upgrades', label: 'Upgrades' },
  { id: 'credits', label: 'Credits' },
  { id: 'plans', label: 'Plans' },
];

const CATEGORY_LABEL: Record<StoreCategory, string> = {
  reports: 'Deep Report',
  downloads: 'Portable Download',
  upgrades: 'Upgrade',
  credits: 'Credit Pack',
  plans: 'Membership Plan',
};

const PREVIEW_ITEMS: StoreItem[] = [
  {
    id: 'preview-portable',
    skuRef: 'portable_md.v1',
    category: 'downloads',
    title: 'Portable AI Chart Pack (.md)',
    shortDescription:
      'Download your deterministic Vedic natal chart as a structured Markdown dossier for any AI assistant. Includes optional live timing refreshes.',
    coverImageUrl: null,
    priceLabel: '2,500 credits',
    creditCost: 2500,
    enabled: true,
    featured: true,
    sortOrder: 10,
    targetRoute: '/app/intelligence',
    actionKind: 'portable_export',
    temporalRefreshCredits: 250,
  },
  {
    id: 'preview-report',
    skuRef: 'natal-blueprint',
    category: 'reports',
    title: 'Deep Research Chart Reports',
    shortDescription:
      'Multi-pass analytical readings grounded in your deterministic chart data, delivered as readable web editions and downloadable PDFs.',
    coverImageUrl: null,
    priceLabel: 'From your credits',
    creditCost: null,
    enabled: true,
    featured: true,
    sortOrder: 20,
    targetRoute: '/app/reports',
    actionKind: 'report_catalog',
  },
  {
    id: 'preview-credits',
    skuRef: 'credits',
    category: 'credits',
    title: 'Credit Packs & Subscriptions',
    shortDescription:
      'Top up credits for reports, chart downloads, and consultations, or choose a monthly membership plan in Billing.',
    coverImageUrl: null,
    priceLabel: 'View in Billing',
    creditCost: null,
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

function CategoryArtwork({
  item,
  compact = false,
}: {
  item: StoreItem;
  compact?: boolean;
}) {
  const heightClass = compact ? 'h-32' : 'h-40';
  if (item.coverImageUrl) {
    return (
      <div className={`w-full ${heightClass} overflow-hidden rounded-2xl bg-[#F1ECE3] border border-[#3D3830]/8`}>
        <img
          src={item.coverImageUrl}
          alt={item.title}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  const Icon =
    item.category === 'reports'
      ? FileText
      : item.category === 'downloads'
      ? Download
      : item.category === 'credits'
      ? Coins
      : item.category === 'plans'
      ? Crown
      : Sparkles;

  return (
    <div
      className={`w-full ${heightClass} rounded-2xl border border-[#3D3830]/8 bg-gradient-to-br from-[#F1ECE3] via-[#FAF7F2] to-[#EAE3D7] flex flex-col items-center justify-center gap-2 text-[#8B8275]`}
    >
      <div className="h-10 w-10 rounded-full border border-[#3D3830]/12 bg-[#FDFBF7] flex items-center justify-center text-[#B8965A]">
        <Icon className="h-4 w-4" strokeWidth={1.6} />
      </div>
      <span className="text-[11px] uppercase tracking-[0.16em] text-[#8B8275]">
        {CATEGORY_LABEL[item.category]}
      </span>
    </div>
  );
}

const StorePage: React.FC = () => {
  const { appUser, isPreviewMode, getAccessToken, refreshUser } = useAuth();
  const { profiles, activeProfile, activeProfileId, setActiveProfileId } = useActiveProfile();

  const [items, setItems] = useState<StoreItem[]>(isPreviewMode ? PREVIEW_ITEMS : []);
  const [creditsBalance, setCreditsBalance] = useState<number>(
    Number(appUser?.credits_balance || 0)
  );
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [isLoading, setIsLoading] = useState<boolean>(!isPreviewMode);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const [busyItemKey, setBusyItemKey] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    itemId: string;
    mode: 'unlock_natal' | 'refresh_temporal';
  } | null>(null);

  const loadCatalog = useCallback(async () => {
    if (isPreviewMode) {
      setItems(PREVIEW_ITEMS);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        setIsLoading(false);
        return;
      }
      const query = activeProfileId
        ? `?profileId=${encodeURIComponent(activeProfileId)}`
        : '';
      const res = await fetch(`/api/store/catalog${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Unable to load Store catalog.');
      }
      setItems(Array.isArray(data.items) ? (data.items as StoreItem[]) : []);
      if (typeof data.creditsBalance === 'number') {
        setCreditsBalance(data.creditsBalance);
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
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (typeof appUser?.credits_balance === 'number') {
      setCreditsBalance(appUser.credits_balance);
    }
  }, [appUser?.credits_balance]);

  const featuredItems = useMemo(
    () => items.filter((item) => item.featured),
    [items]
  );

  const visibleItems = useMemo(() => {
    if (selectedCategory === 'all') return items;
    return items.filter((item) => item.category === selectedCategory);
  }, [items, selectedCategory]);

  const handlePortableNatal = async (item: StoreItem) => {
    if (isPreviewMode) {
      setNoticeMessage('This is a preview. Sign in to unlock or download your chart pack.');
      return;
    }
    if (!activeProfileId) {
      setErrorMessage('Select or add a birth profile first to download a chart pack.');
      return;
    }
    setBusyItemKey(`${item.id}:natal`);
    setErrorMessage(null);
    setNoticeMessage(null);
    setConfirmAction(null);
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
          ? 'Portable AI Chart Pack downloaded (no additional credits charged).'
          : `Portable AI Chart Pack unlocked and downloaded (${charged.toLocaleString()} credits used).`
      );
      await Promise.all([refreshUser(), loadCatalog()]);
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
    setConfirmAction(null);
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
          : `Timing refresh for ${targetDateIso} downloaded (${charged.toLocaleString()} credits used).`
      );
      await Promise.all([refreshUser(), loadCatalog()]);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to refresh timing pack.'
      );
    } finally {
      setBusyItemKey(null);
    }
  };

  const renderCardActions = (item: StoreItem) => {
    if (isPreviewMode) {
      return (
        <Link
          to="/app/login"
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#4A453D] px-4 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors"
        >
          <Lock className="h-3.5 w-3.5" />
          <span>Sign in to access</span>
        </Link>
      );
    }

    if (item.actionKind === 'report_catalog') {
      if (item.ownership?.owned && item.ownership.orderId) {
        const isDone = item.ownership.status === 'completed';
        return (
          <Link
            to={`/app/reports/${item.ownership.orderId}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#2D6A4F]/30 bg-[#2D6A4F]/8 px-4 py-2.5 text-xs font-medium text-[#2D6A4F] hover:bg-[#2D6A4F]/14 transition-colors"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{isDone ? 'Open Report' : 'View Status'}</span>
          </Link>
        );
      }
      return (
        <Link
          to="/app/reports"
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#4A453D] px-4 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors"
        >
          <span>Get Report</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      );
    }

    if (item.actionKind === 'portable_export') {
      if (!activeProfileId) {
        return (
          <Link
            to="/app/profiles"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#3D3830]/20 bg-[#FAF7F2] px-4 py-2.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors"
          >
            <span>Add Profile First</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        );
      }

      const isOwned = Boolean(item.ownership?.owned);
      const refreshCredits =
        item.ownership?.temporalRefreshCredits ?? item.temporalRefreshCredits ?? 250;
      const isBusyNatal = busyItemKey === `${item.id}:natal`;
      const isBusyTemp = busyItemKey === `${item.id}:temporal`;
      const isConfirmingUnlock =
        confirmAction?.itemId === item.id && confirmAction.mode === 'unlock_natal';
      const isConfirmingRefresh =
        confirmAction?.itemId === item.id && confirmAction.mode === 'refresh_temporal';

      if (isConfirmingUnlock) {
        return (
          <div className="space-y-2 rounded-2xl border border-[#B8965A]/35 bg-[#F1ECE3]/70 p-3">
            <p className="text-[11px] text-[#3D3830]">
              Unlock for <span className="font-medium">{activeProfile?.short_name || activeProfile?.name}</span>{' '}
              using <span className="tabular-nums font-medium">{Number(item.creditCost || 0).toLocaleString()} credits</span>?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isBusyNatal}
                onClick={() => void handlePortableNatal(item)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#4A453D] px-3 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50"
              >
                {isBusyNatal && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Confirm</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#5C5449] hover:text-[#3D3830]"
              >
                Cancel
              </button>
            </div>
          </div>
        );
      }

      if (isConfirmingRefresh) {
        return (
          <div className="space-y-2 rounded-2xl border border-[#B8965A]/35 bg-[#F1ECE3]/70 p-3">
            <p className="text-[11px] text-[#3D3830]">
              Refresh live timing for <span className="tabular-nums">{getTodayIso()}</span>{' '}
              (<span className="tabular-nums font-medium">{refreshCredits.toLocaleString()} credits</span>)?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isBusyTemp}
                onClick={() => void handlePortableTemporal(item)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#4A453D] px-3 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50"
              >
                {isBusyTemp && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Confirm</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#5C5449] hover:text-[#3D3830]"
              >
                Cancel
              </button>
            </div>
          </div>
        );
      }

      if (isOwned) {
        return (
          <div className="space-y-2">
            <button
              type="button"
              disabled={isBusyNatal || isBusyTemp}
              onClick={() => void handlePortableNatal(item)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#2D6A4F]/30 bg-[#2D6A4F]/8 px-4 py-2.5 text-xs font-medium text-[#2D6A4F] hover:bg-[#2D6A4F]/14 transition-colors disabled:opacity-50"
            >
              {isBusyNatal ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>Download Pack</span>
            </button>
            <button
              type="button"
              disabled={isBusyNatal || isBusyTemp}
              onClick={() =>
                setConfirmAction({ itemId: item.id, mode: 'refresh_temporal' })
              }
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-4 py-2 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors disabled:opacity-50"
            >
              <RefreshCw className="h-3 w-3" />
              <span className="tabular-nums">
                Refresh Timing ({refreshCredits.toLocaleString()} credits)
              </span>
            </button>
            {item.ownership?.lastTemporalDate && (
              <p className="text-center text-[11px] text-[#8B8275] tabular-nums">
                Last timing refresh: {item.ownership.lastTemporalDate}
              </p>
            )}
          </div>
        );
      }

      return (
        <button
          type="button"
          disabled={isBusyNatal}
          onClick={() => setConfirmAction({ itemId: item.id, mode: 'unlock_natal' })}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#4A453D] px-4 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Unlock Pack</span>
        </button>
      );
    }

    if (item.actionKind === 'billing_pack') {
      return (
        <Link
          to={item.targetRoute || '/app/billing'}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#4A453D] px-4 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors"
        >
          <Coins className="h-3.5 w-3.5" />
          <span>Buy Credits</span>
        </Link>
      );
    }

    if (item.actionKind === 'billing_plan') {
      if (item.ownership?.isCurrentPlan) {
        return (
          <div className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#2D6A4F]/25 bg-[#2D6A4F]/6 px-4 py-2.5 text-xs font-medium text-[#2D6A4F]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Current Plan</span>
          </div>
        );
      }
      return (
        <Link
          to={item.targetRoute || '/app/billing'}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#3D3830]/20 bg-[#FAF7F2] px-4 py-2.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors"
        >
          <span>View Plan</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      );
    }

    return (
      <Link
        to={item.targetRoute || '/app/store'}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#3D3830]/20 bg-[#FAF7F2] px-4 py-2.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors"
      >
        <span>Open</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    );
  };

  const renderCard = (item: StoreItem, compact = false) => (
    <article
      key={compact ? `feat-${item.id}` : item.id}
      className="flex flex-col rounded-3xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 sm:p-5 transition-colors hover:border-[#3D3830]/20"
    >
      <CategoryArtwork item={item} compact={compact} />

      <div className="mt-4 flex items-center justify-between gap-2 text-[11px] text-[#8B8275]">
        <span className="uppercase tracking-[0.14em]">
          {CATEGORY_LABEL[item.category]}
        </span>
        {item.ownership?.owned && item.actionKind !== 'billing_plan' && (
          <span className="text-[#2D6A4F] font-medium">Owned</span>
        )}
        {item.ownership?.isCurrentPlan && (
          <span className="text-[#2D6A4F] font-medium">Active</span>
        )}
      </div>

      <h3 className="mt-1.5 font-cc-display text-lg font-semibold text-[#3D3830] leading-snug">
        {item.title}
      </h3>
      <p className="mt-1.5 text-xs leading-relaxed text-[#5C5449] flex-1">
        {item.shortDescription}
      </p>

      <div className="mt-4 pt-3 border-t border-[#3D3830]/8 space-y-3">
        {item.priceLabel && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#8B8275]">Price</span>
            <span className="text-xs font-medium text-[#3D3830] tabular-nums">
              {item.priceLabel}
            </span>
          </div>
        )}
        {renderCardActions(item)}
      </div>
    </article>
  );

  return (
    <div className="max-w-6xl space-y-8">
      {/* Editorial Header */}
      <section className="flex flex-col gap-5 border-b border-[#3D3830]/10 pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-1.5 text-xs text-[#8B8275]">
            <ShoppingBag className="h-3.5 w-3.5 text-[#B8965A]" />
            <span>Curated Catalog</span>
          </p>
          <h1 className="font-cc-display text-3xl sm:text-4xl font-semibold text-[#3D3830] tracking-[-0.025em]">
            Store
          </h1>
          <p className="text-sm text-[#5C5449] max-w-xl">
            Browse deep research reports, portable chart packs, credit packs, and membership plans in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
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
              className="inline-flex items-center gap-2 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors"
            >
              <Coins className="h-3.5 w-3.5 text-[#B8965A]" />
              <span className="tabular-nums">
                {creditsBalance.toLocaleString()} credits
              </span>
            </Link>
          )}
        </div>
      </section>

      {/* Feedback Notices */}
      {isPreviewMode && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#3D3830]/10 bg-[#F1ECE3] px-4 py-3 text-xs text-[#5C5449]">
          <span>
            You are viewing a preview of the CosmicCouncil Store. Sign in to see owned items and use credits.
          </span>
          <Link
            to="/app/login"
            className="inline-flex items-center justify-center rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] shrink-0"
          >
            Sign in
          </Link>
        </div>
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
            className="text-[11px] underline shrink-0"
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
            className="text-[11px] underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Category Filter Strip */}
      <nav
        aria-label="Store categories"
        className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
      >
        {CATEGORY_TABS.map((tab) => {
          const active = selectedCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedCategory(tab.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-colors border ${
                active
                  ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                  : 'border-[#3D3830]/12 bg-[#FDFBF7] text-[#5C5449] hover:border-[#3D3830]/25 hover:text-[#3D3830]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-3xl border border-[#3D3830]/10 bg-[#FDFBF7] py-16 text-xs text-[#8B8275]">
          <Loader2 className="h-4 w-4 animate-spin text-[#B8965A]" />
          <span>Loading Store catalog...</span>
        </div>
      ) : (
        <>
          {/* Featured Strip */}
          {selectedCategory === 'all' && featuredItems.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                  Featured
                </h2>
                <Link
                  to="/app/settings?tab=library"
                  className="text-xs text-[#8B8275] hover:text-[#3D3830] underline underline-offset-4"
                >
                  View My Library
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {featuredItems.slice(0, 3).map((item) => renderCard(item, true))}
              </div>
            </section>
          )}

          {/* Main Grid */}
          <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                {selectedCategory === 'all'
                  ? 'All Offerings'
                  : CATEGORY_TABS.find((t) => t.id === selectedCategory)?.label || 'Catalog'}
              </h2>
              <span className="text-xs text-[#8B8275] tabular-nums">
                {visibleItems.length} {visibleItems.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {visibleItems.length === 0 ? (
              <div className="rounded-3xl border border-[#3D3830]/10 bg-[#FDFBF7] px-6 py-12 text-center space-y-2">
                <p className="font-cc-display text-xl text-[#3D3830]">
                  No items in this section yet
                </p>
                <p className="text-xs text-[#8B8275] max-w-md mx-auto">
                  {selectedCategory === 'upgrades'
                    ? 'Future add-ons and upgrades will appear here as they are introduced.'
                    : 'Check back soon or browse another category.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {visibleItems.map((item) => renderCard(item, false))}
              </div>
            )}
          </section>

          {/* Subtle currency note */}
          <section className="rounded-3xl border border-[#3D3830]/10 bg-[#F1ECE3] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#5C5449]">
              Reports and portable downloads use your credit balance. Credit packs and membership subscriptions are managed securely in Billing.
            </p>
            <Link
              to="/app/billing"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3D3830] hover:underline shrink-0"
            >
              <span>Go to Billing</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        </>
      )}
    </div>
  );
};

export default StorePage;
