import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import AddFundsConsole, { type AddFundsPackItem } from '../billing/AddFundsConsole';

export interface HomeAddFundsInlinePanelProps {
  isPreviewMode: boolean;
  isForcedDemoMode?: boolean;
  getAccessToken: () => Promise<string | null>;
  onClose: () => void;
}

/**
 * Slim lazy-mounted wrapper around the existing AddFundsConsole.
 * Uses the exact same `/api/payments/catalog` and `/api/payments/checkout`
 * endpoints and gating rules as BillingCredits.tsx.
 */
const HomeAddFundsInlinePanel: React.FC<HomeAddFundsInlinePanelProps> = ({
  isPreviewMode,
  isForcedDemoMode = false,
  getAccessToken,
  onClose,
}) => {
  const [packs, setPacks] = useState<AddFundsPackItem[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(!isPreviewMode && !isForcedDemoMode);
  const [checkoutLoadingSlug, setCheckoutLoadingSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dodoConfigured, setDodoConfigured] = useState<boolean>(true);

  const isRestricted = Boolean(isPreviewMode || isForcedDemoMode);

  useEffect(() => {
    if (isRestricted) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const token = await getAccessToken();
        if (!token || cancelled) {
          if (!cancelled) setLoading(false);
          return;
        }
        const res = await fetch('/api/payments/catalog', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
          signal: controller.signal,
        });
        const data = (await res.json().catch(() => ({}))) as {
          creditPacks?: AddFundsPackItem[];
          dodoConfigured?: boolean;
          canCheckout?: boolean;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error || 'Unable to load funding packs right now.');
          return;
        }
        setPacks(Array.isArray(data.creditPacks) ? data.creditPacks : []);
        setDodoConfigured(
          typeof data.canCheckout === 'boolean'
            ? data.canCheckout
            : Boolean(data.dodoConfigured)
        );
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || cancelled) return;
        setError('Unable to load funding packs right now.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [getAccessToken, isRestricted]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (document.querySelector('[role="menu"], [role="listbox"], [role="dialog"]')) return;
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = useCallback(
    async (slug: string) => {
      if (isRestricted) {
        setError('Sign in to add funds to your wallet.');
        return;
      }
      setError(null);
      setCheckoutLoadingSlug(slug);
      try {
        const token = await getAccessToken();
        if (!token) throw new Error('Authentication required');

        const res = await fetch('/api/payments/checkout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            orderType: 'credit_pack',
            slug,
            currency: 'USD',
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          checkoutUrl?: string;
          error?: string;
        };
        if (!res.ok || !data.checkoutUrl) {
          throw new Error(data.error || 'Could not initiate checkout');
        }
        window.location.assign(data.checkoutUrl);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Checkout failed');
        setCheckoutLoadingSlug(null);
      }
    },
    [getAccessToken, isRestricted]
  );

  return (
    <div
      id="home-add-funds-panel"
      role="region"
      aria-label="Add funds inline console"
      className="space-y-3 rounded-3xl border border-[#3D3830]/14 bg-[#F4EFE6]/70 p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
          Wallet Top-Up
        </span>
        <div className="flex items-center gap-2">
          <Link
            to="/app/billing"
            className="min-h-[40px] inline-flex items-center gap-1 text-[12px] font-semibold text-[#6A5736] hover:text-[#2D2923] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-lg px-1"
          >
            <span>Open full Billing</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Add funds panel"
            className="h-10 w-10 inline-flex items-center justify-center rounded-full border border-[#3D3830]/16 bg-[#FDFBF7] text-[#5C5449] hover:text-[#2D2923] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {isRestricted ? (
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[13.5px] text-[#5C5449]">
            Preview mode is read-only. Sign in to view live funding packs and add wallet funds.
          </p>
          <Link
            to="/app/billing"
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full bg-[#1B2129] px-4 py-1.5 text-[12px] font-semibold text-[#FAF7F2] whitespace-nowrap shrink-0"
          >
            <span>View Billing</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#C9B48C]" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          {error && (
            <div className="rounded-xl border border-[#7A3E36]/20 bg-[#7A3E36]/10 px-4 py-2.5 text-xs text-[#7A3E36]">
              {error}
            </div>
          )}
          {!dodoConfigured && (
            <div className="rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] px-4 py-2.5 text-xs text-[#5C5449]">
              Checkout is currently awaiting payment configuration. Funding packs shown reflect your live catalog.
            </div>
          )}
          <AddFundsConsole
            packs={packs}
            selectedSlug={selectedSlug || undefined}
            onSelectSlug={setSelectedSlug}
            onSubmit={(slug) => void handleSubmit(slug)}
            loadingSlug={checkoutLoadingSlug}
            disabled={!dodoConfigured && packs.length === 0}
            isLoading={loading}
            compact
            checkoutCurrency="USD"
            disclosureNote="Checkout charged in USD"
          />
        </>
      )}
    </div>
  );
};

export default HomeAddFundsInlinePanel;
