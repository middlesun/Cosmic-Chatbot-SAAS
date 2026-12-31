import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { EditorialReveal } from './EditorialPrimitives';
import { formatFixedUsd, getFundingPackSavings } from '../../lib/currency';

type PricingCurrency = 'INR' | 'USD' | 'AED' | 'EUR';

interface PublicMembershipTier {
  slug: 'personal' | 'pro' | 'guru';
  name: string;
  profileLimit: number;
  activationCostCredits: number;
  includedMonthlyCredits: number;
  prices: Record<PricingCurrency, number>;
  features: string[];
}

interface PublicCreditPack {
  slug: string;
  name: string;
  subtitle: string;
  credits: number;
  highlight?: string;
  balanceValueUsd?: number;
  savingsUsd?: number;
  bonusLabel?: string | null;
  prices: Record<PricingCurrency, number>;
}

const CURRENCIES: PricingCurrency[] = ['INR', 'USD', 'AED', 'EUR'];
// Hide recurring subscription tiers on the landing page (set true to reinstate).
const SHOW_MEMBERSHIP_PLANS = false;

const CURRENCY_SYMBOLS: Record<PricingCurrency, string> = {
  INR: '₹',
  USD: '$',
  AED: 'AED ',
  EUR: '€',
};

const DEFAULT_PUBLIC_TIERS: PublicMembershipTier[] = [
  {
    slug: 'personal',
    name: 'Personal Plan',
    profileLimit: 20,
    activationCostCredits: 5000,
    includedMonthlyCredits: 0,
    prices: { INR: 0, USD: 0, AED: 0, EUR: 0 },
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
    prices: { INR: 1599, USD: 19, AED: 70, EUR: 18 },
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
    prices: { INR: 6999, USD: 79, AED: 290, EUR: 74 },
    features: [
      'Up to 20 saved birth charts (free)',
      '$80.00 monthly wallet value included',
      '$5.00 one-time activation per chart',
      'Built for practicing astrologers & family archives',
    ],
  },
];

const DEFAULT_PUBLIC_PACKS: PublicCreditPack[] = [
  {
    slug: 'wallet_10',
    name: '$10 Wallet Balance',
    subtitle: 'Pay $10 · Receive $10.00 in your wallet.',
    credits: 10000,
    prices: { INR: 840, USD: 10, AED: 37, EUR: 9 },
  },
  {
    slug: 'wallet_20',
    name: '$20 Wallet Balance',
    subtitle: 'Pay $20 · Receive $20.00 in your wallet.',
    credits: 20000,
    prices: { INR: 1680, USD: 20, AED: 73, EUR: 18 },
  },
  {
    slug: 'wallet_50',
    name: '$50 Wallet Balance',
    subtitle: 'Pay $45 · Receive $50.00 in your wallet.',
    credits: 50000,
    highlight: 'Save $5',
    prices: { INR: 3780, USD: 45, AED: 165, EUR: 42 },
  },
  {
    slug: 'wallet_100',
    name: '$100 Wallet Balance',
    subtitle: 'Pay $85 · Receive $100.00 in your wallet.',
    credits: 100000,
    highlight: 'Save $15',
    prices: { INR: 7140, USD: 85, AED: 312, EUR: 79 },
  },
  {
    slug: 'wallet_150',
    name: '$150 Wallet Balance',
    subtitle: 'Pay $125 · Receive $150.00 in your wallet.',
    credits: 150000,
    highlight: 'Save $25',
    prices: { INR: 10500, USD: 125, AED: 459, EUR: 116 },
  },
  {
    slug: 'wallet_200',
    name: '$200 Wallet Balance',
    subtitle: 'Pay $150 · Receive $200.00 in your wallet.',
    credits: 200000,
    highlight: 'Save $50',
    prices: { INR: 12600, USD: 150, AED: 551, EUR: 139 },
  },
];

function formatCurrencyAmount(amount: number, currency: PricingCurrency): string {
  if (amount === 0) return 'Free';
  return `${CURRENCY_SYMBOLS[currency]}${amount.toLocaleString()}`;
}

export const PricingSection: React.FC = () => {
  const [currency, setCurrency] = useState<PricingCurrency>(() => {
    if (typeof window === 'undefined') return 'INR';
    try {
      const saved = localStorage.getItem('cc_currency');
      if (saved === 'INR' || saved === 'USD' || saved === 'AED' || saved === 'EUR') {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'INR';
  });
  const [tiers, setTiers] = useState<PublicMembershipTier[]>(DEFAULT_PUBLIC_TIERS);
  const [creditPacks, setCreditPacks] = useState<PublicCreditPack[]>(DEFAULT_PUBLIC_PACKS);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/public/pricing')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            tiers?: PublicMembershipTier[];
            creditPacks?: PublicCreditPack[];
          } | null
        ) => {
          if (cancelled || !data) return;
          if (Array.isArray(data.tiers) && data.tiers.length > 0) {
            setTiers(data.tiers);
          }
          if (Array.isArray(data.creditPacks) && data.creditPacks.length > 0) {
            setCreditPacks(data.creditPacks);
          }
        }
      )
      .catch(() => {
        // Keep default existing pricing cleanly
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectCurrency = (next: PricingCurrency) => {
    setCurrency(next);
    try {
      localStorage.setItem('cc_currency', next);
    } catch {
      // Ignore storage access errors
    }
  };

  return (
    <section
      id="pricing"
      className="scroll-mt-24 bg-gradient-to-b from-[#FAF7F2] via-[#F7F2EA] to-[#F4EFE6] pt-16 sm:pt-24 pb-20 sm:pb-28 border-t border-[#3D3830]/10"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 space-y-14 sm:space-y-16">
        {/* Section Header + Currency Selector */}
        <EditorialReveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3.5">
              <span className="inline-flex items-center rounded-full border border-[#3D3830]/14 bg-[#EAE2D3]/75 px-3.5 py-1 text-xs font-medium text-[#6B5A45]">
                Pricing
              </span>
              <h2
                className="font-sans text-[clamp(2rem,4.2vw,3.35rem)] font-bold leading-[1.08] tracking-[-0.028em] text-[#3D3830]"
                style={{ textWrap: 'balance' }}
              >
                Pay as you go
              </h2>
              <p className="text-base sm:text-lg leading-[1.65] text-[#5C5449]">
                No monthly subscription, pay only when you need
              </p>
            </div>

            <div
              role="group"
              aria-label="Select pricing currency"
              className="inline-flex items-center gap-1 rounded-2xl bg-[#EFE8DC] p-1 border border-[#3D3830]/12 self-start lg:self-auto"
            >
              {CURRENCIES.map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => handleSelectCurrency(curr)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    currency === curr
                      ? 'bg-[#4A453D] text-[#FAF7F2]'
                      : 'text-[#5C5449] hover:text-[#3D3830]'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
          </div>
        </EditorialReveal>

        {/* Membership Plans (hidden when SHOW_MEMBERSHIP_PLANS is false) */}
        {SHOW_MEMBERSHIP_PLANS && (
        <div className="space-y-6">
          <EditorialReveal>
            <div className="space-y-1">
              <h3 className="font-cc-recoleta text-2xl sm:text-3xl font-semibold tracking-[-0.015em] text-[#3D3830]">
                Membership Plans
              </h3>
              <p className="text-xs sm:text-sm text-[#5C5449]">
                Receive included monthly wallet value with recurring renewals.
              </p>
            </div>
          </EditorialReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {tiers.map((tier, idx) => {
              const price = tier.prices[currency] ?? tier.prices.INR;
              const isHighlighted = tier.slug === 'pro';
              return (
                <EditorialReveal
                  key={tier.slug}
                  delay={idx * 70}
                  className="h-full"
                >
                  <div
                    className={`h-full rounded-3xl border p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors duration-200 ${
                      isHighlighted
                        ? 'bg-[#F1ECE3] border-[#3D3830]/25'
                        : 'bg-[#FDFBF7] border-[#3D3830]/12'
                    }`}
                  >
                    <div className="space-y-5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#8B8275]">
                        <span className="font-mono tabular-nums">
                          {tier.profileLimit} Profiles
                        </span>
                        {tier.includedMonthlyCredits > 0 && (
                          <span className="font-mono tabular-nums text-[#6B5A45]">
                            +{formatFixedUsd(tier.includedMonthlyCredits)}/mo
                          </span>
                        )}
                      </div>

                      <div>
                        <h4 className="font-cc-display text-2xl font-semibold tracking-[-0.015em] text-[#3D3830]">
                          {tier.name}
                        </h4>
                        <p className="mt-2 font-mono tabular-nums text-2xl font-medium text-[#3D3830]">
                          {formatCurrencyAmount(price, currency)}
                          {price > 0 && (
                            <span className="font-sans text-xs font-normal text-[#8B8275]">
                              {' '}
                              / month
                            </span>
                          )}
                        </p>
                      </div>

                      <ul className="space-y-2.5 text-sm text-[#5C5449]">
                        {tier.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5">
                            <Check className="h-4 w-4 text-[#8B7355] shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-4 border-t border-[#3D3830]/10">
                      <Link
                        to={tier.slug === 'personal' ? '/app/login' : '/app/billing'}
                        className={`w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          tier.slug === 'personal'
                            ? 'border border-[#3D3830]/20 bg-[#FAF7F2] text-[#3D3830] hover:bg-[#EAE3D7]'
                            : 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
                        }`}
                      >
                        <span>
                          {tier.slug === 'personal'
                            ? 'Start Free'
                            : `Choose ${tier.name.replace(' Plan', '')}`}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </EditorialReveal>
              );
            })}
          </div>
        </div>
        )}

        {/* Wallet Funding Packs */}
        <div className={`space-y-6 ${SHOW_MEMBERSHIP_PLANS ? 'pt-4 border-t border-[#3D3830]/10' : ''}`}>
          <EditorialReveal>
            <div className="space-y-1">
              <h3 className="font-cc-recoleta text-2xl sm:text-3xl font-semibold tracking-[-0.015em] text-[#3D3830]">
                Wallet Funding Packs
              </h3>
              <p className="text-xs sm:text-sm text-[#5C5449]">
                Funds never expire, settle in USD, and work across Chat, Ask Question, Packages, and Reports.
              </p>
            </div>
          </EditorialReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {creditPacks.map((pack, idx) => {
              const usdPrice = Number(pack.prices?.USD ?? 0);
              const savings = getFundingPackSavings(pack.credits, usdPrice);
              const badge = pack.bonusLabel ?? savings.savingsLabel ?? (pack.highlight || null);
              return (
                <EditorialReveal
                  key={pack.slug}
                  delay={idx * 50}
                  className="h-full"
                >
                  <div className="h-full rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-6 sm:p-7 flex flex-col justify-between gap-6 hover:border-[#8B7355]/45 transition-colors">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs min-h-[18px]">
                        <span className="text-[#8B8275]">Wallet balance</span>
                        {badge && (
                          <span className="font-semibold text-[#2D6A4F]">{badge}</span>
                        )}
                      </div>

                      <div>
                        <p className="font-mono tabular-nums text-3xl font-medium text-[#3D3830] leading-tight">
                          {formatFixedUsd(pack.credits)}
                        </p>
                        <p className="text-sm font-medium text-[#5C5449] mt-0.5">
                          Added to your balance
                        </p>
                      </div>

                      <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed">
                        {savings.savingsUsd > 0
                          ? `Pay ${formatFixedUsd(usdPrice, { isUsd: true })} and receive ${formatFixedUsd(pack.credits)} in full wallet value.`
                          : 'Pay face value in USD. Funds never expire.'}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#3D3830]/10 flex items-center justify-between gap-4">
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#8B8275]">
                          Pay
                        </span>
                        <span className="font-mono tabular-nums text-xl font-medium text-[#3D3830]">
                          {formatFixedUsd(usdPrice, { isUsd: true })}
                        </span>
                      </div>
                      <Link
                        to="/app/billing"
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Add funds</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </EditorialReveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
