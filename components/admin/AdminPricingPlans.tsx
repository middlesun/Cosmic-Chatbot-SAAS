import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  Coins,
  CreditCard,
  Crown,
  Plus,
  RefreshCw,
  Save,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  CHAT_PREVIEW_SCENARIOS,
  calculateWeightedChatTurn,
  estimateChatApiCostUsd,
  type ChatBillingWeights,
} from '../../lib/chatBilling';
import {
  formatBalanceUsd,
  formatFixedUsd,
  getFundingPackSavings,
  unitsToUsd,
  usdToUnits,
} from '../../lib/currency';
import AdminPaywallProductsSection from './AdminPaywallProductsSection';

type SupportedCurrency = 'INR' | 'USD' | 'AED' | 'EUR';

interface CreditPackConfig {
  slug: string;
  name: string;
  subtitle: string;
  credits: number;
  highlight?: string;
  prices: Record<SupportedCurrency, number>;
  dodo_product_id?: string;
  is_active: boolean;
}

interface MembershipTierConfig {
  slug: 'personal' | 'pro' | 'guru';
  name: string;
  profileLimit: number;
  activationCostCredits: number;
  includedMonthlyCredits: number;
  prices: Record<SupportedCurrency, number>;
  features: string[];
  dodo_product_id?: string;
}

interface PricingConfig {
  signup_welcome_credits: number;
  referral_reward_credits: number;
  min_credits_to_chat: number;
  custom_single_chart_credits?: number;
  custom_dual_chart_credits?: number;
  max_profiles_per_account?: number;
  cross_account_duplicate_chart_block_enabled?: boolean;
  subscriptions_enabled?: boolean;
  dodo_enabled?: boolean;
  dodo_credits_product_id?: string;
  min_topup_usd?: number;
  chart_activation_credits?: number;
  chart_intelligence_paywall_enabled?: boolean;
  chart_intelligence_unlock_credits?: number;
  portable_md_pack_credits?: number;
  portable_md_temporal_refresh_credits?: number;
  almanac_credit_cost?: number;
  chat_billing: ChatBillingWeights;
  credit_packs: CreditPackConfig[];
  membership_tiers: MembershipTierConfig[];
}

interface MarginSnapshotResponse {
  configured: boolean;
  days: number;
  sinceIso: string;
  reason?: string;
  chatCostColumnsMigrated?: boolean;
  testOrderColumnMigrated?: boolean;
  chat: {
    sampleSize: number;
    chargedUnits: number;
    revenueUsd: number;
    reportedCostCount: number;
    reportedCostUsd: number;
    estimatedCostCount: number;
    estimatedCostUsd: number;
    combinedApiCostUsd: number;
    ratioToApiCost: number | null;
    tokensIn: number;
    tokensOut: number;
  } | null;
  reports: {
    commercialCount: number;
    commercialCostedCount: number;
    commercialRevenueUnits: number;
    commercialRevenueUsd: number;
    commercialApiCostUsd: number;
    ratioToApiCost: number | null;
    testOrderCount: number;
    testOrderApiCostUsd: number;
  } | null;
}

interface AdminPricingPlansProps {
  getAccessToken: () => Promise<string | null>;
  onNavigateToReports?: () => void;
  onNavigate?: (path: string) => void;
}

const CURRENCIES: SupportedCurrency[] = ['INR', 'USD', 'AED', 'EUR'];

const AdminPricingPlans: React.FC<AdminPricingPlansProps> = ({
  getAccessToken,
  onNavigateToReports,
  onNavigate,
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pricing, setPricing] = useState<PricingConfig | null>(null);
  const [previewModelId, setPreviewModelId] = useState('google/gemini-2.5-flash');
  const [newModelOverrideKey, setNewModelOverrideKey] = useState('');
  const [newModelOverrideVal, setNewModelOverrideVal] = useState('1.0');
  const [marginSnapshot, setMarginSnapshot] = useState<MarginSnapshotResponse | null>(null);
  const [marginLoading, setMarginLoading] = useState(false);
  const [marginError, setMarginError] = useState<string | null>(null);

  const loadPricing = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/pricing', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load pricing settings');
      setPricing(data.pricing);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load pricing settings');
    } finally {
      setLoading(false);
    }
  };

  const loadMarginSnapshot = async () => {
    setMarginLoading(true);
    setMarginError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/margin-snapshot?days=30', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load margin snapshot');
      setMarginSnapshot(data as MarginSnapshotResponse);
    } catch (err) {
      setMarginError(err instanceof Error ? err.message : 'Unable to load margin snapshot');
    } finally {
      setMarginLoading(false);
    }
  };

  useEffect(() => {
    void loadPricing();
    void loadMarginSnapshot();
  }, []);

  const handleSave = async () => {
    if (!pricing) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/settings/pricing', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(pricing),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save pricing');
      setPricing(data.pricing);
      setFeedback('Pricing, wallet packs, and membership settings are now live across the platform.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save pricing settings');
    } finally {
      setSaving(false);
    }
  };

  const updatePack = (index: number, patch: Partial<CreditPackConfig>) => {
    setPricing((prev) => {
      if (!prev) return prev;
      const next = [...prev.credit_packs];
      next[index] = { ...next[index], ...patch };
      return { ...prev, credit_packs: next };
    });
  };

  const updatePackPrice = (index: number, currency: SupportedCurrency, value: number) => {
    setPricing((prev) => {
      if (!prev) return prev;
      const next = [...prev.credit_packs];
      next[index] = {
        ...next[index],
        prices: { ...next[index].prices, [currency]: Math.max(0, value) },
      };
      return { ...prev, credit_packs: next };
    });
  };

  const addPack = () => {
    setPricing((prev) => {
      if (!prev) return prev;
      const idx = prev.credit_packs.length + 1;
      return {
        ...prev,
        credit_packs: [
          ...prev.credit_packs,
          {
            slug: `wallet_custom_${idx}`,
            name: `$15 Wallet Balance`,
            subtitle: 'Pay $15 · Receive $15.00 in your wallet.',
            credits: 15000,
            prices: { INR: 1260, USD: 15, AED: 55, EUR: 14 },
            is_active: true,
          },
        ],
      };
    });
  };

  const removePack = (index: number) => {
    setPricing((prev) => {
      if (!prev || prev.credit_packs.length <= 1) return prev;
      return {
        ...prev,
        credit_packs: prev.credit_packs.filter((_, i) => i !== index),
      };
    });
  };

  const updateTier = (index: number, patch: Partial<MembershipTierConfig>) => {
    setPricing((prev) => {
      if (!prev) return prev;
      const next = [...prev.membership_tiers];
      next[index] = { ...next[index], ...patch };
      return { ...prev, membership_tiers: next };
    });
  };

  const updateTierPrice = (index: number, currency: SupportedCurrency, value: number) => {
    setPricing((prev) => {
      if (!prev) return prev;
      const next = [...prev.membership_tiers];
      next[index] = {
        ...next[index],
        prices: { ...next[index].prices, [currency]: Math.max(0, value) },
      };
      return { ...prev, membership_tiers: next };
    });
  };

  if (loading || !pricing) {
    return (
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-10 text-center text-sm text-[#8B8275]">
        Loading Pricing & Plans configuration...
      </div>
    );
  }

  const addOrUpdateModelMultiplier = () => {
    const trimmed = newModelOverrideKey.trim();
    const numeric = Number(newModelOverrideVal);
    if (!trimmed || !Number.isFinite(numeric) || numeric <= 0) return;
    setPricing((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        chat_billing: {
          ...prev.chat_billing,
          model_multipliers: {
            ...(prev.chat_billing.model_multipliers || {}),
            [trimmed]: Number(Math.min(100, numeric).toFixed(4)),
          },
        },
      };
    });
    setNewModelOverrideKey('');
    setNewModelOverrideVal('1.0');
  };

  const removeModelMultiplier = (modelId: string) => {
    setPricing((prev) => {
      if (!prev) return prev;
      const next = { ...(prev.chat_billing.model_multipliers || {}) };
      delete next[modelId];
      return {
        ...prev,
        chat_billing: {
          ...prev.chat_billing,
          model_multipliers: next,
        },
      };
    });
  };

  const modelMultiplierEntries = Object.entries(pricing.chat_billing.model_multipliers || {});
  const standardPreview = calculateWeightedChatTurn({
    tokensIn: 2200,
    tokensOut: 900,
    weights: pricing.chat_billing,
    modelId: previewModelId,
    deepAudit: false,
  });
  const sampleDetailedCredits = standardPreview.units;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">Pricing & Plans</h2>
          <p className="mt-1 text-xs text-[#5C5449]">
            Configure USD wallet funding packs, membership tiers, welcome/referral bonuses, Custom consultation prices, and chat rates. (Fixed ledger scale: 1,000 units = $1.00.)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadPricing()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reload
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Pricing & Plans'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F] flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* 0. Payment Gateway & Commercial Mode */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-2xl bg-[#EAE3D7]/80 flex items-center justify-center text-[#3D3830]">
              <CreditCard className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#3D3830]">
                Payment Gateway &amp; Commercial Mode
              </h3>
              <p className="text-xs text-[#8B8275]">
                Credit-only launch runs through a single Dodo PWYW credits product. Server credentials stay in environment variables.
              </p>
            </div>
          </div>
          {onNavigate && (
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: 'Instant Clarity', path: '/app/admin/reports' },
                { label: 'Life Portrait', path: '/app/admin/life-portrait' },
                { label: 'Store', path: '/app/admin/store' },
              ].map((link) => (
                <button
                  key={link.path}
                  type="button"
                  onClick={() => onNavigate(link.path)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 transition-colors cursor-pointer"
                >
                  <span>{link.label}</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <label className="flex items-start gap-2.5 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={pricing.dodo_enabled !== false}
              onChange={(e) =>
                setPricing((prev) => (prev ? { ...prev, dodo_enabled: e.target.checked } : prev))
              }
              className="mt-0.5 h-4 w-4 accent-[#4A453D]"
            />
            <span className="text-xs text-[#3D3830]">
              <span className="font-semibold block">Dodo Payments Checkout</span>
              <span className="text-[11px] text-[#8B8275]">
                Disable to pause new wallet checkouts immediately.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(pricing.subscriptions_enabled)}
              onChange={(e) =>
                setPricing((prev) =>
                  prev ? { ...prev, subscriptions_enabled: e.target.checked } : prev
                )
              }
              className="mt-0.5 h-4 w-4 accent-[#4A453D]"
            />
            <span className="text-xs text-[#3D3830]">
              <span className="font-semibold block">Subscriptions Enabled</span>
              <span className="text-[11px] text-[#8B8275]">
                Off for credit-only launch (hides Plans UI &amp; blocks checkout).
              </span>
            </span>
          </label>

          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Platform Min Top-Up (USD, min $2)
            </label>
            <input
              type="number"
              min={2}
              step="1"
              value={pricing.min_topup_usd ?? 5}
              onChange={(e) =>
                setPricing((prev) =>
                  prev
                    ? { ...prev, min_topup_usd: Math.max(2, Number(e.target.value) || 2) }
                    : prev
                )
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
            />
            <p className="mt-0.5 text-[10px] text-[#8B8275]">
              Dodo PWYW floor is $2.00; packs below this floor fail validation.
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Single Dodo Credits Product ID
            </label>
            <input
              type="text"
              value={pricing.dodo_credits_product_id || ''}
              onChange={(e) =>
                setPricing((prev) =>
                  prev ? { ...prev, dodo_credits_product_id: e.target.value } : prev
                )
              }
              placeholder="pdt_... (fallback to env)"
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#5C5449]"
            />
            <p className="mt-0.5 text-[10px] text-[#8B8275]">
              PWYW one-time product ID; leave blank to use DODO_CREDITS_PRODUCT_ID env var.
            </p>
          </div>
        </div>
      </section>

      {/* 0B. Paywall Products & Permanent Unlocks */}
      <AdminPaywallProductsSection
        getAccessToken={getAccessToken}
        values={{
          chart_activation_credits: pricing.chart_activation_credits,
          chart_intelligence_paywall_enabled: pricing.chart_intelligence_paywall_enabled,
          chart_intelligence_unlock_credits: pricing.chart_intelligence_unlock_credits,
          portable_md_pack_credits: pricing.portable_md_pack_credits,
          portable_md_temporal_refresh_credits: pricing.portable_md_temporal_refresh_credits,
        }}
        onChange={(patch) => setPricing((prev) => (prev ? { ...prev, ...patch } : prev))}
        onNavigate={onNavigate}
      />

      {/* 1. Credit Economy & Chat Metering */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-2xl bg-[#EAE3D7]/80 flex items-center justify-center text-[#3D3830]">
              <Coins className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#3D3830]">Wallet Economy, Custom Pricing &amp; Chat Metering</h3>
              <p className="text-xs text-[#8B8275]">
                Enter amounts in USD. Stored automatically as integer units (1,000 units = $1.00). Set Referral Bonus to $0.00 to pause referrals.
              </p>
            </div>
          </div>
          <div className="text-xs text-[#5C5449] rounded-xl bg-[#F1ECE3]/75 px-3 py-1.5 font-mono tabular-nums">
            Sample 900-tok reply ≈ <strong>{formatBalanceUsd(sampleDetailedCredits)}</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Signup Welcome Balance (USD)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={unitsToUsd(pricing.signup_welcome_credits)}
              onChange={(e) =>
                setPricing((prev) =>
                  prev ? { ...prev, signup_welcome_credits: Math.max(0, usdToUnits(e.target.value)) } : prev
                )
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
            />
            <p className="mt-0.5 text-[10px] text-[#8B8275] font-mono tabular-nums">
              {pricing.signup_welcome_credits.toLocaleString()} units
            </p>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Referral Bonus (USD each · 0 = paused)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={unitsToUsd(pricing.referral_reward_credits)}
              onChange={(e) =>
                setPricing((prev) =>
                  prev ? { ...prev, referral_reward_credits: Math.max(0, usdToUnits(e.target.value)) } : prev
                )
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
            />
            <p className="mt-0.5 text-[10px] text-[#8B8275] font-mono tabular-nums">
              {pricing.referral_reward_credits === 0
                ? 'Disabled'
                : `${pricing.referral_reward_credits.toLocaleString()} units`}
            </p>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Min Balance to Send Chat (USD)
            </label>
            <input
              type="number"
              min={0}
              step="0.001"
              value={unitsToUsd(pricing.min_credits_to_chat)}
              onChange={(e) =>
                setPricing((prev) =>
                  prev ? { ...prev, min_credits_to_chat: Math.max(0, usdToUnits(e.target.value)) } : prev
                )
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
            />
            <p className="mt-0.5 text-[10px] text-[#8B8275] font-mono tabular-nums">
              {pricing.min_credits_to_chat.toLocaleString()} units
            </p>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Min / Max per Chat Reply (USD)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                step="0.001"
                value={unitsToUsd(pricing.chat_billing.min_credits_per_reply)}
                onChange={(e) =>
                  setPricing((prev) =>
                    prev
                      ? {
                          ...prev,
                          chat_billing: {
                            ...prev.chat_billing,
                            min_credits_per_reply: Math.max(0, usdToUnits(e.target.value)),
                          },
                        }
                      : prev
                  )
                }
                className="w-1/2 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
              <input
                type="number"
                min={0.01}
                step="0.001"
                value={unitsToUsd(pricing.chat_billing.max_credits_per_reply)}
                onChange={(e) =>
                  setPricing((prev) =>
                    prev
                      ? {
                          ...prev,
                          chat_billing: {
                            ...prev.chat_billing,
                            max_credits_per_reply: Math.max(10, usdToUnits(e.target.value)),
                          },
                        }
                      : prev
                  )
                }
                className="w-1/2 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Ask Question Single Chart (USD)
            </label>
            <input
              type="number"
              min={0.01}
              step="0.01"
              value={unitsToUsd(pricing.custom_single_chart_credits ?? 5000)}
              onChange={(e) =>
                setPricing((prev) =>
                  prev
                    ? {
                        ...prev,
                        custom_single_chart_credits: Math.max(1, usdToUnits(e.target.value)),
                      }
                    : prev
                )
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
            />
            <p className="mt-0.5 text-[10px] text-[#8B8275] font-mono tabular-nums">
              {(pricing.custom_single_chart_credits ?? 5000).toLocaleString()} units
            </p>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Ask Question Dual Chart (USD)
            </label>
            <input
              type="number"
              min={0.01}
              step="0.01"
              value={unitsToUsd(pricing.custom_dual_chart_credits ?? 10000)}
              onChange={(e) =>
                setPricing((prev) =>
                  prev
                    ? {
                        ...prev,
                        custom_dual_chart_credits: Math.max(1, usdToUnits(e.target.value)),
                      }
                    : prev
                )
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
            />
            <p className="mt-0.5 text-[10px] text-[#8B8275] font-mono tabular-nums">
              {(pricing.custom_dual_chart_credits ?? 10000).toLocaleString()} units
            </p>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Output Token Weight
            </label>
            <input
              type="number"
              step="0.001"
              min={0}
              value={pricing.chat_billing.output_token_weight}
              onChange={(e) =>
                setPricing((prev) =>
                  prev
                    ? {
                        ...prev,
                        chat_billing: {
                          ...prev.chat_billing,
                          output_token_weight: Number(e.target.value) || 0,
                        },
                      }
                    : prev
                )
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Input Token Weight
            </label>
            <input
              type="number"
              step="0.0001"
              min={0}
              value={pricing.chat_billing.input_token_weight}
              onChange={(e) =>
                setPricing((prev) =>
                  prev
                    ? {
                        ...prev,
                        chat_billing: {
                          ...prev.chat_billing,
                          input_token_weight: Number(e.target.value) || 0,
                        },
                      }
                    : prev
                )
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Almanac Request Cost (USD)
            </label>
            <input
              type="number"
              step="0.001"
              min={0}
              value={unitsToUsd(pricing.almanac_credit_cost ?? 15)}
              onChange={(e) =>
                setPricing((prev) =>
                  prev
                    ? {
                        ...prev,
                        almanac_credit_cost: Math.max(0, usdToUnits(e.target.value)),
                      }
                    : prev
                )
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
            />
            <p className="mt-0.5 text-[10px] text-[#8B8275] font-mono tabular-nums">
              {(pricing.almanac_credit_cost ?? 15).toLocaleString()} units
            </p>
          </div>
        </div>

        {onNavigateToReports && (
          <div className="pt-2 border-t border-[#3D3830]/10 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-[#5C5449]">
              Pre-built Instant Clarity package prices are managed alongside each package definition.
            </p>
            <button
              type="button"
              onClick={onNavigateToReports}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
            >
              Open Package Pricing
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        )}
      </section>

      {/* 1a. Weighted-Token Multipliers, Per-Model Overrides & Live Preview */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-2xl bg-[#EAE3D7]/80 flex items-center justify-center text-[#3D3830]">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#3D3830]">
                Weighted-Token Scaling &amp; Effective Pricing Preview
              </h3>
              <p className="text-xs text-[#8B8275]">
                Runtime billing stays predictable via weighted tokens (never raw API cost × 50). Use the ~50× benchmark below strictly to calibrate weights prospectively.
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#5C5449] bg-[#F1ECE3] px-2.5 py-1 rounded-full">
            Prospective Only
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Global Multiplier (default 1.0)
            </label>
            <input
              type="number"
              step="0.05"
              min={0.05}
              max={100}
              value={pricing.chat_billing.global_multiplier ?? 1.0}
              onChange={(e) =>
                setPricing((prev) =>
                  prev
                    ? {
                        ...prev,
                        chat_billing: {
                          ...prev.chat_billing,
                          global_multiplier: Math.max(0.05, Number(e.target.value) || 1.0),
                        },
                      }
                    : prev
                )
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Deep Audit Multiplier (default 2.0)
            </label>
            <input
              type="number"
              step="0.1"
              min={0.5}
              max={20}
              value={pricing.chat_billing.deep_audit_multiplier ?? 2.0}
              onChange={(e) =>
                setPricing((prev) =>
                  prev
                    ? {
                        ...prev,
                        chat_billing: {
                          ...prev.chat_billing,
                          deep_audit_multiplier: Math.max(0.5, Number(e.target.value) || 2.0),
                        },
                      }
                    : prev
                )
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Preview Model ID
            </label>
            <input
              type="text"
              value={previewModelId}
              onChange={(e) => setPreviewModelId(e.target.value)}
              placeholder="google/gemini-2.5-flash"
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830]"
            />
          </div>
        </div>

        {/* Optional per-model multiplier overrides */}
        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 space-y-2.5">
          <p className="text-[11px] font-medium text-[#3D3830]">
            Optional Per-Model Multiplier Overrides
          </p>
          {modelMultiplierEntries.length === 0 ? (
            <p className="text-[11px] text-[#8B8275]">
              No per-model overrides set. Every model uses the Global Multiplier ({pricing.chat_billing.global_multiplier ?? 1.0}×).
            </p>
          ) : (
            <div className="space-y-1.5">
              {modelMultiplierEntries.map(([modelKey, mult]) => (
                <div
                  key={modelKey}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FDFBF7] border border-[#3D3830]/10 px-3 py-1.5"
                >
                  <span className="font-mono text-[11px] text-[#3D3830] break-all">{modelKey}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] tabular-nums text-[#5C5449]">{mult}×</span>
                    <button
                      type="button"
                      onClick={() => removeModelMultiplier(modelKey)}
                      className="rounded-lg p-1 text-[#7A3E36] hover:bg-[#7A3E36]/10 cursor-pointer"
                      aria-label={`Remove override for ${modelKey}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              type="text"
              value={newModelOverrideKey}
              onChange={(e) => setNewModelOverrideKey(e.target.value)}
              placeholder="e.g. anthropic/claude-sonnet-4"
              className="flex-1 min-w-[200px] rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 font-mono text-[11px] text-[#3D3830]"
            />
            <input
              type="number"
              step="0.05"
              min={0.05}
              max={100}
              value={newModelOverrideVal}
              onChange={(e) => setNewModelOverrideVal(e.target.value)}
              className="w-24 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 font-mono text-[11px] tabular-nums text-[#3D3830]"
            />
            <button
              type="button"
              onClick={addOrUpdateModelMultiplier}
              className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              Add Override
            </button>
          </div>
        </div>

        {/* Live Effective Pricing Preview table */}
        <div className="overflow-x-auto rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#3D3830]/10 text-[10px] uppercase tracking-wider text-[#8B8275]">
                <th className="py-2.5 px-3 font-medium">Turn Scenario</th>
                <th className="py-2.5 px-3 font-medium">Tokens</th>
                <th className="py-2.5 px-3 font-medium text-right">Customer Charge</th>
                <th className="py-2.5 px-3 font-medium text-right">Est. API Cost</th>
                <th className="py-2.5 px-3 font-medium text-right">Rev / API Ratio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3830]/8">
              {CHAT_PREVIEW_SCENARIOS.map((sc) => {
                const res = calculateWeightedChatTurn({
                  tokensIn: sc.tokensIn,
                  tokensOut: sc.tokensOut,
                  weights: pricing.chat_billing,
                  modelId: previewModelId,
                  deepAudit: sc.deepAudit,
                });
                const estApi = estimateChatApiCostUsd(sc.tokensIn, sc.tokensOut, previewModelId);
                const chargeUsd = unitsToUsd(res.units);
                const ratio = estApi && estApi > 0 ? chargeUsd / estApi : null;
                return (
                  <tr key={sc.key}>
                    <td className="py-2.5 px-3 text-[#3D3830] font-medium">
                      {sc.label}
                      {sc.deepAudit ? (
                        <span className="ml-1.5 text-[10px] font-mono text-[#7A3E36]">
                          ({res.snapshot.deep_audit_multiplier}×)
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#5C5449] tabular-nums">
                      {sc.description}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#3D3830] font-semibold text-right tabular-nums">
                      {formatBalanceUsd(res.units)}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#5C5449] text-right tabular-nums">
                      {estApi !== null ? `$${estApi.toFixed(5)}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-right tabular-nums">
                      {ratio !== null ? (
                        <span className={ratio >= 35 ? 'text-[#2D6A4F]' : 'text-[#7A3E36]'}>
                          {ratio.toFixed(1)}×
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-[#8B8275]">
          Preview uses the exact same runtime formula (<span className="font-mono">calculateWeightedChatTurn</span>) as live chat billing. Estimated API cost uses heuristic rates ($0.15/$0.60 per 1M for economy models; $2.50/$10.00 per 1M for Pro/Sonnet/Opus/GPT-4.1).
        </p>
      </section>

      {/* 1b. Compact Cost vs. Revenue / Margin Snapshot */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-2xl bg-[#EAE3D7]/80 flex items-center justify-center text-[#3D3830]">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#3D3830]">
                Cost vs. Revenue Snapshot (Last 30 Days)
              </h3>
              <p className="text-xs text-[#8B8275]">
                Tracks provider-reported chat cost independently from weighted-token charges. Test orders (<span className="font-mono">is_test_order</span>) are excluded from commercial revenue.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadMarginSnapshot()}
            disabled={marginLoading}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3 w-3 ${marginLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {marginError && (
          <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-3.5 py-2.5 text-xs text-[#7A3E36]">
            {marginError}
          </div>
        )}

        {!marginSnapshot && marginLoading && (
          <p className="text-xs text-[#8B8275]">Loading cost snapshot...</p>
        )}

        {marginSnapshot && !marginSnapshot.configured && (
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-4 py-3 text-xs text-[#5C5449]">
            {marginSnapshot.reason || 'Live database is not connected in this environment.'} Cost logging and margin snapshots activate automatically once Supabase credentials are configured and the additive <span className="font-mono">messages</span> cost columns draft migration is applied.
          </div>
        )}

        {marginSnapshot && marginSnapshot.configured && marginSnapshot.chat && marginSnapshot.reports && (
          <div className="space-y-3">
            {marginSnapshot.chatCostColumnsMigrated === false && (
              <div className="rounded-2xl border border-[#B8965A]/35 bg-[#B8965A]/10 px-3.5 py-2 text-[11px] text-[#5C5449]">
                Draft migration pending: <span className="font-mono">messages.actual_cost_usd</span> is not yet present in Supabase. Chat revenue below reflects existing turns; provider cost will populate once the migration is applied.
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B8275]">
                  Chat Follow-Ups ({marginSnapshot.chat.sampleSize} turns)
                </p>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-lg font-mono font-semibold text-[#3D3830] tabular-nums">
                    {formatBalanceUsd(marginSnapshot.chat.chargedUnits)}
                  </span>
                  <span className="text-xs font-mono text-[#5C5449] tabular-nums">
                    API cost: ${marginSnapshot.chat.combinedApiCostUsd.toFixed(4)}
                  </span>
                </div>
                <p className="text-[11px] text-[#5C5449]">
                  Reported: {marginSnapshot.chat.reportedCostCount} turns (${marginSnapshot.chat.reportedCostUsd.toFixed(4)}) · Estimated fallback: {marginSnapshot.chat.estimatedCostCount} turns (${marginSnapshot.chat.estimatedCostUsd.toFixed(4)})
                </p>
                <p className="text-[11px] font-mono text-[#2D6A4F] tabular-nums">
                  {marginSnapshot.chat.ratioToApiCost !== null
                    ? `Realized ratio: ${marginSnapshot.chat.ratioToApiCost}× API cost`
                    : 'Realized ratio: awaiting costed turns'}
                </p>
              </div>

              <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-1.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B8275]">
                  Commercial Reports ({marginSnapshot.reports.commercialCount} orders)
                </p>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-lg font-mono font-semibold text-[#3D3830] tabular-nums">
                    {formatFixedUsd(marginSnapshot.reports.commercialRevenueUnits)}
                  </span>
                  <span className="text-xs font-mono text-[#5C5449] tabular-nums">
                    API cost: ${marginSnapshot.reports.commercialApiCostUsd.toFixed(4)}
                  </span>
                </div>
                <p className="text-[11px] text-[#5C5449]">
                  Costed orders: {marginSnapshot.reports.commercialCostedCount}/{marginSnapshot.reports.commercialCount}
                  {marginSnapshot.reports.testOrderCount > 0
                    ? ` · Excluded test orders: ${marginSnapshot.reports.testOrderCount} ($${marginSnapshot.reports.testOrderApiCostUsd.toFixed(4)} API cost)`
                    : ' · No test orders in window'}
                </p>
                <p className="text-[11px] font-mono text-[#2D6A4F] tabular-nums">
                  {marginSnapshot.reports.ratioToApiCost !== null
                    ? `Realized ratio: ${marginSnapshot.reports.ratioToApiCost}× API cost`
                    : 'Realized ratio: awaiting costed orders'}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 1b. Birth Chart Limits & Duplicate-Chart Safeguard */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#3D3830]">Birth Chart Limits & Safeguards</h3>
          <p className="text-xs text-[#8B8275] mt-0.5">
            Applies across all non-admin accounts (Admin accounts remain exempt). Existing charts over the limit are preserved.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          <div>
            <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
              Max Saved Birth Charts per Non-Admin Account
            </label>
            <input
              type="number"
              min={1}
              value={pricing.max_profiles_per_account ?? 5}
              onChange={(e) =>
                setPricing((prev) =>
                  prev
                    ? {
                        ...prev,
                        max_profiles_per_account: Math.max(1, Math.round(Number(e.target.value) || 5)),
                      }
                    : prev
                )
              }
              className="w-full max-w-[200px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
            />
            <p className="mt-1 text-[11px] text-[#8B8275]">
              Concurrent saved chart cap (default 5). Deleting a chart frees a slot immediately.
            </p>
          </div>

          <label className="flex items-start gap-3 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(pricing.cross_account_duplicate_chart_block_enabled)}
              onChange={(e) =>
                setPricing((prev) =>
                  prev
                    ? {
                        ...prev,
                        cross_account_duplicate_chart_block_enabled: e.target.checked,
                      }
                    : prev
                )
              }
              className="mt-0.5 h-4 w-4 accent-[#4A453D]"
            />
            <span className="text-xs text-[#3D3830] leading-relaxed">
              <span className="font-medium block">Block duplicate birth charts across different accounts</span>
              <span className="text-[11px] text-[#8B8275]">
                Off by default so families, shared networks, and customers with identical birth details are never blocked. Toggle on to restore network-based duplicate checking.
              </span>
            </span>
          </label>
        </div>
      </section>

      {/* 2. Credit Top-Up Packs */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-2xl bg-[#EAE3D7]/80 flex items-center justify-center text-[#3D3830]">
              <CreditCard className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#3D3830]">Wallet Funding Packs</h3>
              <p className="text-xs text-[#8B8275]">
                Wallet funding packs settle in USD. Customers receive the full Wallet Balance Value and see auto-calculated savings against Price (USD).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={addPack}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Funding Pack
          </button>
        </div>

        <div className="space-y-4">
          {pricing.credit_packs.map((pack, idx) => (
            <div
              key={`${pack.slug}-${idx}`}
              className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] text-[#8B8275]">#{idx + 1}</span>
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#3D3830] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pack.is_active !== false}
                      onChange={(e) => updatePack(idx, { is_active: e.target.checked })}
                      className="accent-[#4A453D]"
                    />
                    Active in store
                  </label>
                </div>
                {pricing.credit_packs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removePack(idx)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[#7A3E36] hover:bg-[#7A3E36]/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                    Pack Name
                  </label>
                  <input
                    type="text"
                    value={pack.name}
                    onChange={(e) => updatePack(idx, { name: e.target.value })}
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                    Slug
                  </label>
                  <input
                    type="text"
                    value={pack.slug}
                    onChange={(e) => updatePack(idx, { slug: e.target.value })}
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 font-mono text-xs text-[#5C5449]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                    Wallet Value Granted (USD)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={unitsToUsd(pack.credits)}
                    onChange={(e) => updatePack(idx, { credits: Math.max(0, usdToUnits(e.target.value)) })}
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
                  />
                  <p className="mt-0.5 text-[10px] font-mono tabular-nums text-[#2D6A4F]">
                    {pack.credits.toLocaleString()} units
                    {(() => {
                      const sav = getFundingPackSavings(pack.credits, Number(pack.prices?.USD ?? 0));
                      return sav.savingsLabel ? ` · ${sav.savingsLabel}` : '';
                    })()}
                  </p>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                    Highlight Label (optional)
                  </label>
                  <input
                    type="text"
                    value={pack.highlight || ''}
                    onChange={(e) => updatePack(idx, { highlight: e.target.value })}
                    placeholder="Most Popular"
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={pack.subtitle}
                    onChange={(e) => updatePack(idx, { subtitle: e.target.value })}
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                    Dodo Product ID (optional override)
                  </label>
                  <input
                    type="text"
                    value={pack.dodo_product_id || ''}
                    onChange={(e) => updatePack(idx, { dodo_product_id: e.target.value })}
                    placeholder="pdt_..."
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 font-mono text-xs text-[#5C5449]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {CURRENCIES.map((curr) => (
                  <div key={curr}>
                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                      Price ({curr})
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={pack.prices[curr] ?? 0}
                      onChange={(e) => updatePackPrice(idx, curr, Number(e.target.value) || 0)}
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Membership Tiers */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-2xl bg-[#EAE3D7]/80 flex items-center justify-center text-[#3D3830]">
              <Crown className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#3D3830]">Membership Plans (Personal · Pro · Guru)</h3>
              <p className="text-xs text-[#8B8275]">
                {pricing.subscriptions_enabled
                  ? 'Active: prices and included monthly wallet value apply to Dodo upgrades.'
                  : 'Paused for credit-only launch (enable Subscriptions above to activate). Underlying tiers remain preserved.'}
              </p>
            </div>
          </div>
          {!pricing.subscriptions_enabled && (
            <span className="rounded-full border border-[#8B7355]/25 bg-[#F1ECE3] px-3 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#6A5736]">
              Paused
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {pricing.membership_tiers.map((tier, idx) => (
            <div
              key={tier.slug}
              className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#8B7355]">
                  {tier.slug}
                </span>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                  Plan Name
                </label>
                <input
                  type="text"
                  value={tier.name}
                  onChange={(e) => updateTier(idx, { name: e.target.value })}
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs font-medium text-[#3D3830]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                    Profile Limit
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={tier.profileLimit}
                    onChange={(e) =>
                      updateTier(idx, { profileLimit: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                    Monthly Value (USD)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={unitsToUsd(tier.includedMonthlyCredits)}
                    onChange={(e) =>
                      updateTier(idx, { includedMonthlyCredits: Math.max(0, usdToUnits(e.target.value)) })
                    }
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
                  />
                  <p className="mt-0.5 text-[10px] font-mono tabular-nums text-[#8B8275]">
                    {formatFixedUsd(tier.includedMonthlyCredits)} / mo
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {CURRENCIES.map((curr) => (
                  <div key={curr}>
                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                      {curr}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={tier.prices[curr] ?? 0}
                      onChange={(e) => updateTierPrice(idx, curr, Number(e.target.value) || 0)}
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#3D3830]"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                  Dodo Product ID (optional)
                </label>
                <input
                  type="text"
                  value={tier.dodo_product_id || ''}
                  onChange={(e) => updateTier(idx, { dodo_product_id: e.target.value })}
                  placeholder="pdt_..."
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 font-mono text-[11px] text-[#5C5449]"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                  Features (one per line)
                </label>
                <textarea
                  rows={4}
                  value={(tier.features || []).join('\n')}
                  onChange={(e) =>
                    updateTier(idx, {
                      features: e.target.value
                        .split('\n')
                        .map((line) => line.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830] leading-relaxed"
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default AdminPricingPlans;
