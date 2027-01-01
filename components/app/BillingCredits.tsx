import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Check,
  Coins,
  Copy,
  Gift,
  LayoutGrid,
  Plus,
  Receipt,
  Shield,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import {
  formatBalanceUsd,
  formatFixedUsd,
  formatSignedDeltaUsd,
} from '../../lib/currency';
import { formatLedgerTxLabel } from '../../lib/ledgerClassification';
import AddFundsConsole from './billing/AddFundsConsole';

export type BillingCurrency = 'INR' | 'USD' | 'EUR' | 'AED';

interface CreditPackItem {
  slug: string;
  name: string;
  subtitle: string;
  credits: number;
  highlight?: string;
  balanceValueUsd?: number;
  savingsUsd?: number;
  bonusLabel?: string | null;
  prices: Partial<Record<BillingCurrency, number>> & { USD: number };
}

interface MembershipTierItem {
  slug: 'personal' | 'pro' | 'guru';
  name: string;
  profileLimit: number;
  activationCostCredits: number;
  includedMonthlyCredits: number;
  prices: Partial<Record<BillingCurrency, number>> & { USD: number };
  features: string[];
}

interface CreditTransaction {
  id: string;
  amount: number;
  balance_after: number;
  tx_type: string;
  description: string | null;
  is_sandbox?: boolean;
  created_at: string;
}

interface ReferralItem {
  id: string;
  status: 'pending' | 'rewarded';
  reward_credits: number;
  created_at: string;
  rewarded_at: string | null;
}

interface UsageSummaryResponse {
  periodDays: number;
  creditsBalance: number;
  creditBaseline: number;
  lowCreditsThreshold: number;
  isLowCredits: boolean;
  miniApps: {
    totalRuns: number;
    cachedRuns: number;
    freshRuns: number;
    topApps: Array<{
      slug: string;
      title: string;
      runs: number;
      lastUsedAt: string;
    }>;
  };
  chatQuestions30d: number;
  reportOrders30d: number;
}

const CURRENCY_SYMBOLS: Record<BillingCurrency, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  AED: 'AED ',
};

export const SUPPORTED_CURRENCIES: BillingCurrency[] = ['INR', 'USD', 'EUR', 'AED'];

export function normalizeCurrency(pref?: string | null): BillingCurrency {
  if (pref === 'USD' || pref === 'EUR' || pref === 'INR' || pref === 'AED') return pref;
  return 'INR';
}

const PREVIEW_PACKS: CreditPackItem[] = [
  {
    slug: 'wallet_10',
    name: '$10 Wallet Balance',
    subtitle: 'Funds never expire',
    credits: 10000,
    prices: { INR: 840, USD: 10, EUR: 9 },
  },
  {
    slug: 'wallet_20',
    name: '$20 Wallet Balance',
    subtitle: 'Funds never expire',
    credits: 20000,
    prices: { INR: 1680, USD: 20, EUR: 18 },
  },
  {
    slug: 'wallet_50',
    name: '$50 Wallet Balance',
    subtitle: 'Pay $45 · Receive $50.00 in your wallet',
    credits: 50000,
    highlight: 'Save $5',
    prices: { INR: 3780, USD: 45, EUR: 42 },
  },
  {
    slug: 'wallet_100',
    name: '$100 Wallet Balance',
    subtitle: 'Pay $85 · Receive $100.00 in your wallet',
    credits: 100000,
    highlight: 'Save $15',
    prices: { INR: 7140, USD: 85, EUR: 79 },
  },
  {
    slug: 'wallet_150',
    name: '$150 Wallet Balance',
    subtitle: 'Pay $125 · Receive $150.00 in your wallet',
    credits: 150000,
    highlight: 'Save $25',
    prices: { INR: 10500, USD: 125, EUR: 116 },
  },
  {
    slug: 'wallet_200',
    name: '$200 Wallet Balance',
    subtitle: 'Pay $150 · Receive $200.00 in your wallet',
    credits: 200000,
    highlight: 'Save $50',
    prices: { INR: 12600, USD: 150, EUR: 139 },
  },
];

const PREVIEW_TIERS: MembershipTierItem[] = [
  {
    slug: 'personal',
    name: 'Personal Plan',
    profileLimit: 20,
    activationCostCredits: 5000,
    includedMonthlyCredits: 0,
    prices: { INR: 0, USD: 0, EUR: 0 },
    features: [
      'Up to 20 saved birth charts (free)',
      '$5.00 welcome balance on signup',
      '$5.00 one-time activation per chart',
      'Full access to all platform features',
    ],
  },
  {
    slug: 'pro',
    name: 'Professional Plan',
    profileLimit: 20,
    activationCostCredits: 5000,
    includedMonthlyCredits: 25000,
    prices: { INR: 1599, USD: 19, EUR: 18 },
    features: [
      'Up to 20 saved birth charts (free)',
      '$25.00 monthly wallet value included',
      '$5.00 one-time activation per chart',
      'Full access to all platform features',
    ],
  },
  {
    slug: 'guru',
    name: 'Guru Plan',
    profileLimit: 20,
    activationCostCredits: 5000,
    includedMonthlyCredits: 80000,
    prices: { INR: 6999, USD: 79, EUR: 74 },
    features: [
      'Up to 20 saved birth charts (free)',
      '$80.00 monthly wallet value included',
      '$5.00 one-time activation per chart',
      'Built for practicing astrologers & family archives',
    ],
  },
];

const PREVIEW_TRANSACTIONS: CreditTransaction[] = [
  {
    id: 'preview-tx-1',
    amount: 5000,
    balance_after: 14500,
    tx_type: 'signup_bonus',
    description: 'Welcome balance allocation ($5.00)',
    created_at: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'preview-tx-2',
    amount: -150,
    balance_after: 14350,
    tx_type: 'consultation',
    description: 'Career Pivot Timing & D10 Alignment',
    created_at: '2026-11-17T18:22:18.000Z',
  },
];

interface BillingCreditsProps {
  embedded?: boolean;
  currencyOverride?: BillingCurrency;
  onCurrencyChange?: (next: BillingCurrency) => void | Promise<void>;
}

const BillingCredits: React.FC<BillingCreditsProps> = ({
  embedded = false,
  currencyOverride,
  onCurrencyChange,
}) => {
  const { appUser, isPreviewMode, getAccessToken, refreshUser } = useAuth();
  const [internalCurrency, setInternalCurrency] = useState<BillingCurrency>(() =>
    normalizeCurrency(appUser?.currency_pref)
  );
  const currency = currencyOverride ?? internalCurrency;
  const [creditPacks, setCreditPacks] = useState<CreditPackItem[]>([]);
  const [selectedPackSlug, setSelectedPackSlug] = useState<string>('');
  const [tiers, setTiers] = useState<MembershipTierItem[]>([]);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [referrals, setReferrals] = useState<ReferralItem[]>([]);
  const [usageSummary, setUsageSummary] = useState<UsageSummaryResponse | null>(null);
  const [referralRewardCredits, setReferralRewardCredits] = useState<number>(0);
  const [dodoConfigured, setDodoConfigured] = useState(true);
  const [subscriptionsEnabled, setSubscriptionsEnabled] = useState(false);
  const [dodoEnabled, setDodoEnabled] = useState(true);
  const [globalDodoEnabled, setGlobalDodoEnabled] = useState(true);
  const [canCheckout, setCanCheckout] = useState(true);
  const [sandboxAdminOverride, setSandboxAdminOverride] = useState(false);
  const [dodoReady, setDodoReady] = useState(true);
  const [dodoEnvironment, setDodoEnvironment] = useState<'live' | 'test' | null>(null);
  const [viewerIsAdmin, setViewerIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [checkoutLoadingSlug, setCheckoutLoadingSlug] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedReferral, setCopiedReferral] = useState(false);

  useEffect(() => {
    if (currencyOverride === undefined && appUser?.currency_pref) {
      setInternalCurrency(normalizeCurrency(appUser.currency_pref));
    }
  }, [appUser?.currency_pref, currencyOverride]);

  const loadBillingData = useCallback(async () => {
    setIsLoading(true);
    try {
      if (isPreviewMode) {
        setCreditPacks(PREVIEW_PACKS);
        setTiers(PREVIEW_TIERS);
        setTransactions(PREVIEW_TRANSACTIONS);
        setUsageSummary({
          periodDays: 30,
          creditsBalance: appUser?.credits_balance ?? 14500,
          creditBaseline: 25000,
          lowCreditsThreshold: 2500,
          isLowCredits: (appUser?.credits_balance ?? 14500) < 2500,
          miniApps: {
            totalRuns: 9,
            cachedRuns: 6,
            freshRuns: 3,
            topApps: [
              {
                slug: 'daily-horoscope',
                title: 'Daily Horoscope',
                runs: 4,
                lastUsedAt: new Date().toISOString(),
              },
              {
                slug: 'current-transits',
                title: 'Current Transits',
                runs: 3,
                lastUsedAt: new Date().toISOString(),
              },
              {
                slug: 'dasha-analysis',
                title: 'Dasha Analysis',
                runs: 2,
                lastUsedAt: new Date().toISOString(),
              },
            ],
          },
          chatQuestions30d: 14,
          reportOrders30d: 1,
        });
        setIsLoading(false);
        return;
      }

      const token = await getAccessToken();
      if (!token) {
        setIsLoading(false);
        return;
      }

      const [res, usageRes] = await Promise.all([
        fetch('/api/payments/catalog', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        }),
        fetch('/api/apps/usage-summary', {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => null),
      ]);

      if (res.ok) {
        const data = await res.json();
        const nextConfigured = Boolean(data.dodoConfigured);
        const nextEnabled = data.dodoEnabled !== false;
        const nextCanCheckout =
          typeof data.canCheckout === 'boolean'
            ? data.canCheckout
            : nextConfigured && nextEnabled;
        setCreditPacks(data.creditPacks || []);
        setTiers(data.tiers || []);
        setTransactions(data.transactions || []);
        setReferrals(data.referrals || []);
        setReferralRewardCredits(Number(data.referralRewardCredits ?? 0));
        setDodoConfigured(nextConfigured);
        setSubscriptionsEnabled(Boolean(data.subscriptionsEnabled));
        setDodoEnabled(nextEnabled);
        setGlobalDodoEnabled(
          typeof data.globalDodoEnabled === 'boolean' ? data.globalDodoEnabled : nextEnabled
        );
        setCanCheckout(nextCanCheckout);
        setSandboxAdminOverride(Boolean(data.sandboxAdminOverride));
        setDodoReady(typeof data.dodoReady === 'boolean' ? data.dodoReady : nextConfigured);
        setDodoEnvironment(
          data.dodoEnvironment === 'live' || data.dodoEnvironment === 'test'
            ? data.dodoEnvironment
            : null
        );
        setViewerIsAdmin(Boolean(data.viewerIsAdmin || appUser?.is_admin));
      }
      if (usageRes && usageRes.ok) {
        const uData = (await usageRes.json()) as UsageSummaryResponse;
        setUsageSummary(uData);
      }
    } catch {
      setErrorMessage('Unable to load billing catalog.');
    } finally {
      setIsLoading(false);
    }
  }, [appUser?.credits_balance, getAccessToken, isPreviewMode]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const returned = params.get('payment') === 'returned';
    const orderRef =
      params.get('payment_id') || params.get('ref') || params.get('order_id');
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    if (returned) {
      setStatusMessage(
        'Returned from checkout. Confirming your payment status automatically…'
      );
      void refreshUser();

      if (!isPreviewMode && orderRef) {
        let attempts = 0;
        const pollStatus = async () => {
          attempts += 1;
          try {
            const token = await getAccessToken();
            if (!token) return;
            const r = await fetch(`/api/payments/orders/${encodeURIComponent(orderRef)}/status`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (r.ok) {
              const s = (await r.json()) as {
                order?: { status?: string; credits_granted?: number };
                creditsBalance?: number;
              };
              const orderStatus = s.order?.status;
              const creditsGranted = s.order?.credits_granted;
              if (orderStatus === 'succeeded') {
                setStatusMessage(
                  `Payment confirmed. Your wallet balance has been updated${
                    creditsGranted ? ` (+${formatFixedUsd(creditsGranted)})` : ''
                  }.`
                );
                void refreshUser();
                void loadBillingData();
                if (pollTimer) clearInterval(pollTimer);
              } else if (orderStatus === 'failed' || orderStatus === 'cancelled') {
                setStatusMessage('Checkout did not complete. No funds were added to your wallet.');
                if (pollTimer) clearInterval(pollTimer);
              }
            }
          } catch {
            // keep polling briefly
          }
          if (attempts >= 8 && pollTimer) {
            clearInterval(pollTimer);
            setStatusMessage(
              'Payment is still confirming. Your balance updates automatically as soon as the webhook arrives.'
            );
          }
        };
        void pollStatus();
        pollTimer = setInterval(() => void pollStatus(), 3000);
      }
    }
    void loadBillingData();
    return () => {
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [getAccessToken, isPreviewMode, loadBillingData, refreshUser]);

  const handleCurrencySwitch = async (next: BillingCurrency) => {
    if (onCurrencyChange) {
      await onCurrencyChange(next);
      return;
    }
    setInternalCurrency(next);
    if (isPreviewMode) return;
    const token = await getAccessToken();
    if (!token) return;
    await fetch('/api/app/me/preferences', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currency_pref: next }),
    }).catch(() => null);
    await refreshUser();
  };

  const handleStartCheckout = async (
    orderType: 'credit_pack' | 'subscription',
    slug: string
  ) => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (isPreviewMode) {
      setErrorMessage('This is a preview, login to add funds or upgrade your plan.');
      return;
    }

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
          orderType,
          slug,
          currency: orderType === 'credit_pack' ? 'USD' : currency,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.checkoutUrl) {
        throw new Error(data.error || 'Could not initiate checkout');
      }

      window.location.assign(data.checkoutUrl);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Checkout failed');
      setCheckoutLoadingSlug(null);
    }
  };

  const resolveTierPrice = (tier: MembershipTierItem, preferred: BillingCurrency) => {
    const preferredPrice = tier.prices[preferred];
    if (typeof preferredPrice === 'number' && Number.isFinite(preferredPrice)) {
      return { amount: preferredPrice, currency: preferred, isFallbackUsd: false };
    }
    const usdPrice = Number(tier.prices.USD ?? 0);
    return {
      amount: Number.isFinite(usdPrice) ? usdPrice : 0,
      currency: 'USD' as BillingCurrency,
      isFallbackUsd: preferred !== 'USD',
    };
  };

  const formatPrice = (amount: number, displayCurrency: BillingCurrency) => {
    if (amount === 0) return 'Free';
    return `${CURRENCY_SYMBOLS[displayCurrency]}${amount.toLocaleString()}`;
  };

  const pendingReferralsCount = referrals.filter((r) => r.status === 'pending').length;
  const rewardedReferralsCount = referrals.filter((r) => r.status === 'rewarded').length;

  const referralUrl = appUser?.referral_code
    ? `${window.location.origin}/app/login?ref=${appUser.referral_code}`
    : `${window.location.origin}/app/login`;

  const tierProfileLimit =
    tiers.find((t) => t.slug === appUser?.tier)?.profileLimit ?? 20;

  const currentTierLabel =
    appUser?.tier === 'guru'
      ? 'Guru Plan'
      : appUser?.tier === 'pro'
      ? 'Professional Plan'
      : 'Personal Plan';

  const creditBaseline =
    appUser?.tier === 'guru' ? 80000 : appUser?.tier === 'pro' ? 25000 : 5000;
  const lowCreditsThreshold =
    usageSummary?.lowCreditsThreshold ?? Math.round(creditBaseline * 0.1);
  const isLowCredits =
    typeof appUser?.credits_balance === 'number' &&
    appUser.credits_balance < lowCreditsThreshold;
  const isReferralRewardActive = referralRewardCredits > 0;

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyReferral = async () => {
    await navigator.clipboard.writeText(referralUrl);
    setCopiedReferral(true);
    setTimeout(() => setCopiedReferral(false), 2000);
  };

  const showSubscriptionsUi = subscriptionsEnabled && tiers.length > 0;

  return (
    <div className={embedded ? 'space-y-8' : 'min-h-full bg-[#FAF7F2] px-4 sm:px-6 lg:px-10 py-6 sm:py-8'}>
      <div className={embedded ? 'space-y-8' : 'mx-auto max-w-6xl space-y-8'}>
        {/* Header + Top Section Jump Navigation */}
        {!embedded && (
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#3D3830]/10 pb-6">
          <div>
            <h1 className="font-cc-display text-3xl sm:text-4xl font-semibold text-[#3D3830] tracking-[-0.025em]">
              Billing
            </h1>
            <p className="mt-1 text-sm text-[#5C5449]">
              {showSubscriptionsUi
                ? 'Manage your wallet balance, funding packs, plan settings, usage summary, and account activity.'
                : 'Manage your USD wallet balance, one-time funding packs, usage summary, and account activity.'}
            </p>
          </div>

          <nav
            aria-label="Billing sections"
            className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-1 self-start md:self-auto"
          >
            {[
              { id: 'top-up', label: 'Add funds' },
              ...(showSubscriptionsUi ? [{ id: 'upgrade', label: 'Upgrade' }] : []),
              { id: 'usage', label: 'Usage' },
              { id: 'history', label: 'Activity' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="rounded-xl px-3.5 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer whitespace-nowrap"
              >
                {item.label}
              </button>
            ))}
          </nav>
        </section>
        )}

        {/* 3-Card KPI Row */}
        {!embedded && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1: Available Balance + Top up */}
          <div className="rounded-3xl bg-gradient-to-br from-[#1F2229] to-[#292D36] p-6 text-[#F4EFE6] flex flex-col justify-between min-h-[168px]">
            <div className="flex items-center justify-between gap-3">
              <Coins className="h-5 w-5 text-[#B8965A]" />
              <button
                type="button"
                onClick={() => scrollToSection('top-up')}
                className="inline-flex items-center gap-1 rounded-xl bg-[#F4EFE6]/12 hover:bg-[#F4EFE6]/20 border border-[#F4EFE6]/15 px-3 py-1.5 text-xs font-medium text-[#F4EFE6] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-[#B8965A]" />
                <span>Add funds</span>
              </button>
            </div>
            <div className="mt-4">
              <p className="text-xs text-[#F4EFE6]/70">Available balance</p>
              <p className="mt-1 font-mono tabular-nums text-3xl font-medium text-[#F4EFE6]">
                {formatBalanceUsd(appUser?.credits_balance ?? 0)}
              </p>
              <p className="mt-0.5 text-xs text-[#F4EFE6]/75">USD wallet · Never expires</p>
              {isLowCredits && (
                <p className="mt-1.5 text-xs font-medium text-[#E5B391] inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>Below 10% remaining</span>
                </p>
              )}
            </div>
          </div>

          {/* Card 2: Current Plan / Account Access */}
          <div className="rounded-3xl bg-[#FDFBF7] p-6 border border-[#3D3830]/12 flex flex-col justify-between min-h-[168px]">
            <div className="flex items-center justify-between gap-2">
              <Shield className="h-5 w-5 text-[#8B7355]" />
              {showSubscriptionsUi && appUser?.tier !== 'guru' && (
                <button
                  type="button"
                  onClick={() => scrollToSection('upgrade')}
                  className="text-xs font-medium text-[#5C5449] hover:text-[#3D3830] underline underline-offset-4 cursor-pointer"
                >
                  Upgrade
                </button>
              )}
            </div>
            <div className="mt-4">
              <p className="text-xs text-[#8B8275]">
                {showSubscriptionsUi ? 'Current Plan' : 'Account Access'}
              </p>
              <h2 className="mt-1 font-cc-display text-2xl font-medium text-[#3D3830]">
                {showSubscriptionsUi ? currentTierLabel : 'Pay-As-You-Go Wallet'}
              </h2>
              <p className="mt-1 text-xs text-[#5C5449]">
                {showSubscriptionsUi
                  ? `Up to ${tierProfileLimit} saved birth profiles`
                  : 'One-time USD funding packs · No recurring fees'}
              </p>
            </div>
          </div>

          {/* Card 3: Referrals */}
          <div className="rounded-3xl bg-[#FDFBF7] p-6 border border-[#3D3830]/12 flex flex-col justify-between min-h-[168px]">
            <Gift className="h-5 w-5 text-[#8B7355]" />
            <div className="mt-4">
              <p className="text-xs text-[#8B8275]">Referrals</p>
              <p className="mt-1 font-mono tabular-nums text-2xl font-medium text-[#3D3830]">
                {rewardedReferralsCount}{' '}
                <span className="font-sans text-sm font-normal text-[#5C5449]">rewarded</span>
              </p>
              <p className="mt-1 text-xs text-[#5C5449]">
                {isReferralRewardActive
                  ? `${pendingReferralsCount} pending · +${formatFixedUsd(referralRewardCredits)} each`
                  : 'Referral rewards are currently paused'}
              </p>
            </div>
          </div>
        </section>
        )}

        {/* Refer & Earn Banner (shown only when referral rewards are active) */}
        {isReferralRewardActive && (
          <section
            id="refer-and-earn"
            className="rounded-3xl bg-[#F1ECE3] border border-[#3D3830]/12 px-5 py-4 sm:px-6 sm:py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3 min-w-0">
              <Gift className="h-5 w-5 text-[#8B7355] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <h2 className="font-cc-display text-xl font-medium text-[#3D3830]">
                  Refer &amp; Earn +{formatFixedUsd(referralRewardCredits)}
                </h2>
                <p className="text-xs text-[#5C5449] mt-0.5 leading-relaxed">
                  Share your referral link. When a friend completes their first{' '}
                  {showSubscriptionsUi ? 'paid wallet funding or plan upgrade' : 'paid wallet funding'}, you both receive{' '}
                  {formatFixedUsd(referralRewardCredits)} in wallet balance.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 lg:w-[420px]">
              <input
                type="text"
                readOnly
                value={referralUrl}
                aria-label="Your personal referral link"
                className="flex-1 min-w-0 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830] truncate"
              />
              <button
                type="button"
                onClick={() => void handleCopyReferral()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-4 py-2 text-xs font-medium text-[#FAF7F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedReferral ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedReferral ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </section>
        )}

        {isLowCredits && (
          <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#7A3E36]">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                Your balance is below 10% ({formatBalanceUsd(appUser?.credits_balance ?? 0)} remaining). Add funds below whenever you are ready to continue consultations or reports.
              </span>
            </div>
            <button
              type="button"
              onClick={() => scrollToSection('top-up')}
              className="font-medium underline underline-offset-4 whitespace-nowrap cursor-pointer"
            >
              Add funds
            </button>
          </div>
        )}

        {statusMessage && (
          <div className="rounded-2xl bg-[#F1ECE3] border border-[#3D3830]/15 px-5 py-3.5 text-xs text-[#3D3830]">
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div className="rounded-2xl bg-[#7A3E36]/10 border border-[#7A3E36]/20 px-5 py-3.5 text-xs text-[#7A3E36]">
            {errorMessage}
          </div>
        )}

        {sandboxAdminOverride && canCheckout && !isPreviewMode && (
          <div className="rounded-2xl bg-[#F4EFE4] border border-[#9E824C]/35 px-5 py-3.5 text-xs text-[#3D3830]">
            Admin sandbox test mode is active (DODO_ENVIRONMENT=test). Global wallet checkout remains paused for regular users.
          </div>
        )}

        {!canCheckout && !isPreviewMode && (
          <div className="rounded-2xl bg-[#F1ECE3] border border-[#3D3830]/15 px-5 py-3.5 text-xs text-[#5C5449]">
            {viewerIsAdmin && !globalDodoEnabled && dodoEnvironment !== 'test'
              ? `Admin sandbox checkout unavailable: server sees DODO_ENVIRONMENT=${dodoEnvironment ?? 'unconfigured'} (must be "test" for Admin-only checkout while dodo_enabled is false).`
              : viewerIsAdmin && !dodoReady
              ? 'Admin sandbox checkout unavailable: one or more required Dodo server variables are missing (DODO_API_KEY, DODO_WEBHOOK_SECRET, DODO_ENVIRONMENT, DODO_CREDITS_PRODUCT_ID).'
              : !dodoEnabled
              ? 'Wallet checkout is temporarily paused. Existing wallet balances remain active for consultations and unlocks.'
              : 'Checkout is currently awaiting payment configuration in backend environment settings. Pricing shown below reflects your live catalog.'}
          </div>
        )}

        {/* Add Funds — Compact Reusable Transaction Console (USD Checkout) */}
        <section id="top-up" className="scroll-mt-8">
          <AddFundsConsole
            packs={creditPacks}
            selectedSlug={selectedPackSlug || undefined}
            onSelectSlug={setSelectedPackSlug}
            onSubmit={(slug) => void handleStartCheckout('credit_pack', slug)}
            loadingSlug={checkoutLoadingSlug}
            disabled={!isPreviewMode && !canCheckout}
            isLoading={isLoading}
            checkoutCurrency="USD"
            disclosureNote={
              sandboxAdminOverride && canCheckout
                ? 'Sandbox test purchase · Charged in USD (test mode)'
                : 'One-time purchase · Checkout charged in USD'
            }
          />
        </section>

        {/* Plans for Consultants (hidden for credit-only launch) */}
        {showSubscriptionsUi && (
        <section id="upgrade" className="space-y-4 scroll-mt-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-cc-display text-2xl sm:text-3xl font-medium text-[#3D3830]">
                Plans for Consultants
              </h2>
              <p className="mt-1 text-xs text-[#5C5449]">
                Receive included monthly wallet value with recurring renewals.
              </p>
            </div>

            {!embedded && (
              <div className="inline-flex items-center gap-1 rounded-2xl bg-[#F1ECE3] p-1 border border-[#3D3830]/10 self-start sm:self-auto">
                {SUPPORTED_CURRENCIES.map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => void handleCurrencySwitch(curr)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-mono font-medium transition-colors cursor-pointer ${
                      currency === curr
                        ? 'bg-[#4A453D] text-[#FAF7F2]'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {tiers.map((tier) => {
              const isCurrent = appUser?.tier === tier.slug;
              const resolvedPrice = resolveTierPrice(tier, currency);
              return (
                <div
                  key={tier.slug}
                  className={`rounded-3xl border p-6 flex flex-col justify-between space-y-6 ${
                    isCurrent
                      ? 'bg-[#F1ECE3] border-[#3D3830]/25'
                      : 'bg-[#FDFBF7] border-[#3D3830]/12'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-[#8B8275]">
                      <span className="font-mono tabular-nums">{tier.profileLimit} Profiles</span>
                      {isCurrent && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#3D3830]">
                          <Shield className="h-3.5 w-3.5" /> Active
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                        {tier.name}
                      </h3>
                      <p className="mt-1 font-mono tabular-nums text-xl font-medium text-[#3D3830]">
                        {formatPrice(resolvedPrice.amount, resolvedPrice.currency)}
                        {resolvedPrice.amount > 0 && (
                          <span className="font-sans text-xs font-normal text-[#8B8275]">
                            {resolvedPrice.isFallbackUsd ? ' USD' : ''} / month
                          </span>
                        )}
                      </p>
                    </div>

                    <ul className="space-y-2 text-xs text-[#5C5449]">
                      {tier.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="h-3.5 w-3.5 text-[#8B7355] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-[#3D3830]/10">
                    {tier.slug === 'personal' ? (
                      <span className="text-xs text-[#8B8275]">Included base tier</span>
                    ) : isCurrent ? (
                      <button
                        type="button"
                        disabled={checkoutLoadingSlug === tier.slug}
                        onClick={() => void handleStartCheckout('subscription', tier.slug)}
                        className="w-full rounded-2xl border border-[#3D3830]/25 px-4 py-2.5 text-xs font-medium text-[#3D3830] hover:bg-[#FAF7F2] transition-colors cursor-pointer"
                      >
                        Renew / Add Cycle
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={checkoutLoadingSlug === tier.slug}
                        onClick={() => void handleStartCheckout('subscription', tier.slug)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#4A453D] px-4 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                      >
                        <span>
                          {checkoutLoadingSlug === tier.slug
                            ? 'Redirecting...'
                            : `Upgrade to ${tier.name.replace(' Plan', '')}`}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        )}

        {/* 30-Day Usage Summary */}
        {usageSummary && (
          <section id="usage" className="space-y-4 scroll-mt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#8B7355]" />
                  <h2 className="font-cc-display text-2xl sm:text-3xl font-medium text-[#3D3830]">
                    Usage Summary
                  </h2>
                </div>
                <p className="mt-1 text-xs text-[#5C5449]">
                  Your activity across the last {usageSummary.periodDays} days. Chart Mini-Apps are included; your wallet balance powers Chat consultations and Deep Research reports.
                </p>
              </div>
              <Link
                to="/app/apps"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] transition-colors whitespace-nowrap"
              >
                <LayoutGrid className="h-3.5 w-3.5 text-[#8B7355]" />
                <span>Explore Apps</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 space-y-1.5">
                <p className="text-xs text-[#8B8275]">Mini-Apps Opened</p>
                <p className="font-mono tabular-nums text-2xl font-medium text-[#3D3830]">
                  {usageSummary.miniApps.totalRuns.toLocaleString()}
                </p>
                <p className="text-xs text-[#5C5449]">
                  {usageSummary.miniApps.freshRuns} fresh · {usageSummary.miniApps.cachedRuns} instant cached
                </p>
              </div>

              <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 space-y-1.5">
                <p className="text-xs text-[#8B8275]">Chat Questions</p>
                <p className="font-mono tabular-nums text-2xl font-medium text-[#3D3830]">
                  {usageSummary.chatQuestions30d.toLocaleString()}
                </p>
                <p className="text-xs text-[#5C5449]">
                  Across Council, Companions &amp; Clarity threads
                </p>
              </div>

              <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 space-y-1.5">
                <p className="text-xs text-[#8B8275]">Research Reports</p>
                <p className="font-mono tabular-nums text-2xl font-medium text-[#3D3830]">
                  {usageSummary.reportOrders30d.toLocaleString()}
                </p>
                <p className="text-xs text-[#5C5449]">
                  Multi-pass dossiers generated this month
                </p>
              </div>
            </div>

            {usageSummary.miniApps.topApps.length > 0 && (
              <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 space-y-3">
                <p className="text-xs font-medium text-[#8B8275]">
                  Most Reopened Mini-Apps (Last {usageSummary.periodDays} Days)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {usageSummary.miniApps.topApps.map((item) => (
                    <Link
                      key={item.slug}
                      to={`/app/apps/${item.slug}`}
                      className="group flex items-center justify-between gap-2 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3.5 py-2.5 text-xs hover:border-[#3D3830]/25 hover:bg-[#F1ECE3]/70 transition-colors"
                    >
                      <span className="font-medium text-[#3D3830] truncate">{item.title}</span>
                      <span className="font-mono tabular-nums text-[#8B8275] group-hover:text-[#3D3830] shrink-0">
                        {item.runs}×
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Account Activity Ledger */}
        <section id="history" className="space-y-4 scroll-mt-8">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-[#8B7355]" />
            <h2 className="font-cc-display text-2xl sm:text-3xl font-medium text-[#3D3830]">
              Account activity
            </h2>
          </div>

          <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 overflow-hidden">
            {transactions.length === 0 ? (
              <p className="p-6 text-xs text-[#8B8275]">
                No account transactions recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F1ECE3] text-[#5C5449] border-b border-[#3D3830]/10">
                    <tr>
                      <th className="px-5 py-3 font-medium">Date</th>
                      <th className="px-5 py-3 font-medium">Type</th>
                      <th className="px-5 py-3 font-medium">Description</th>
                      <th className="px-5 py-3 font-medium text-right">Amount</th>
                      <th className="px-5 py-3 font-medium text-right">Balance After</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3D3830]/10">
                    {transactions.map((tx) => {
                      const isFixedTx =
                        tx.tx_type === 'purchase' ||
                        tx.tx_type === 'topup' ||
                        tx.tx_type === 'manual_topup' ||
                        tx.tx_type === 'welcome_bonus' ||
                        tx.tx_type === 'signup_bonus' ||
                        tx.tx_type === 'referral_bonus' ||
                        tx.tx_type === 'admin_bonus' ||
                        tx.tx_type === 'promo_bonus' ||
                        tx.tx_type === 'report_order' ||
                        tx.tx_type === 'report_refund' ||
                        tx.tx_type === 'profile_activation' ||
                        tx.tx_type === 'life_portrait_unlock' ||
                        tx.tx_type === 'chart_intelligence_unlock' ||
                        tx.tx_type === 'portable_md_pack' ||
                        tx.tx_type === 'portable_md_temporal' ||
                        tx.tx_type === 'refund' ||
                        tx.tx_type === 'account_adjustment';
                      return (
                        <tr key={tx.id}>
                          <td className="px-5 py-3 font-mono tabular-nums text-[#8B8275] whitespace-nowrap">
                            {new Date(tx.created_at).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="px-5 py-3 text-[#3D3830] whitespace-nowrap font-medium">
                            <span className="inline-flex items-center gap-1.5">
                              <span>{formatLedgerTxLabel(tx.tx_type, tx.description)}</span>
                              {tx.is_sandbox && (
                                <span className="inline-flex items-center rounded-full border border-[#B8965A]/40 bg-[#F7F1E5] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#5C5449]">
                                  Test
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-[#5C5449]">
                            {tx.description || '—'}
                          </td>
                          <td
                            className={`px-5 py-3 text-right font-mono tabular-nums whitespace-nowrap ${
                              tx.amount >= 0 ? 'text-[#2D6A4F]' : 'text-[#3D3830]'
                            }`}
                          >
                            {formatSignedDeltaUsd(tx.amount, isFixedTx)}
                          </td>
                          <td className="px-5 py-3 text-right font-mono tabular-nums text-[#3D3830] whitespace-nowrap">
                            {formatBalanceUsd(tx.balance_after)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default BillingCredits;
