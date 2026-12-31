import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Download,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  formatFixedUsd,
  unitsToUsd,
  usdToUnits,
} from '../../lib/currency';
import type {
  LifePortraitAdminConfig,
  LifePortraitDomainKey,
} from '../../lib/lifePortraitTypes';

export interface PaywallPricingFields {
  chart_activation_credits?: number;
  chart_intelligence_paywall_enabled?: boolean;
  chart_intelligence_unlock_credits?: number;
  portable_md_pack_credits?: number;
  portable_md_temporal_refresh_credits?: number;
}

interface AdminPaywallProductsSectionProps {
  getAccessToken: () => Promise<string | null>;
  values: PaywallPricingFields;
  onChange: (patch: Partial<PaywallPricingFields>) => void;
  onNavigate?: (path: string) => void;
}

const DOMAIN_ORDER: readonly LifePortraitDomainKey[] = [
  'life',
  'relationships',
  'career',
  'wealth',
  'wellbeing',
  'evolution',
];

const AdminPaywallProductsSection: React.FC<AdminPaywallProductsSectionProps> = ({
  getAccessToken,
  values,
  onChange,
  onNavigate,
}) => {
  const [lpConfig, setLpConfig] = useState<LifePortraitAdminConfig | null>(null);
  const [lpLoading, setLpLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) {
          if (!cancelled) setLpLoading(false);
          return;
        }
        const res = await fetch('/api/admin/life-portrait/config', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { config?: LifePortraitAdminConfig };
          if (!cancelled && data?.config) {
            setLpConfig(data.config);
          }
        }
      } catch {
        // Non-blocking read-only summary
      } finally {
        if (!cancelled) setLpLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [getAccessToken]);

  const ciPaywallEnabled = values.chart_intelligence_paywall_enabled !== false;
  const ciUnlockUnits = values.chart_intelligence_unlock_credits ?? 20000;
  const activationUnits = values.chart_activation_credits ?? 5000;
  const portableUnits = values.portable_md_pack_credits ?? 2500;
  const temporalUnits = values.portable_md_temporal_refresh_credits ?? 250;

  return (
    <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-2xl bg-[#EAE3D7]/80 flex items-center justify-center text-[#3D3830]">
            <Lock className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#3D3830]">
              Paywall Products &amp; Permanent Unlocks
            </h3>
            <p className="text-xs text-[#8B8275]">
              Centralised USD pricing for one-time unlocks and portable downloads. Changes apply immediately after clicking Save Pricing &amp; Plans.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Chart Intelligence Paywall */}
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Compass className="h-4 w-4 text-[#8B7355] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#3D3830]">
                  Chart Intelligence
                </p>
                <p className="text-[11px] text-[#8B8275]">
                  One-time permanent unlock per activated profile. Overview &amp; Birth Chart stay accessible.
                </p>
              </div>
            </div>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#3D3830] shrink-0 cursor-pointer">
              <input
                type="checkbox"
                checked={ciPaywallEnabled}
                onChange={(e) =>
                  onChange({ chart_intelligence_paywall_enabled: e.target.checked })
                }
                className="h-4 w-4 accent-[#4A453D]"
              />
              <span>{ciPaywallEnabled ? 'Paywall On' : 'Free Access'}</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                One-Time Unlock (USD)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={unitsToUsd(ciUnlockUnits)}
                onChange={(e) =>
                  onChange({
                    chart_intelligence_unlock_credits: Math.max(0, usdToUnits(e.target.value)),
                  })
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
              <p className="mt-0.5 text-[10px] font-mono tabular-nums text-[#8B8275]">
                {ciUnlockUnits.toLocaleString()} units ({formatFixedUsd(ciUnlockUnits)})
              </p>
            </div>
            <div className="flex flex-col justify-center rounded-xl border border-[#3D3830]/8 bg-[#FDFBF7] px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                Entitlement Scope
              </span>
              <span className="text-[11px] font-medium text-[#3D3830] mt-0.5">
                Per profile · Atomic RPC unlock
              </span>
            </div>
          </div>
        </div>

        {/* Additional Chart Activation */}
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="h-4 w-4 text-[#8B7355] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#3D3830]">
                  Additional Chart Activation
                </p>
                <p className="text-[11px] text-[#8B8275]">
                  Global one-time activation fee per birth profile, independent of membership tiers.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                Activation Fee (USD)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={unitsToUsd(activationUnits)}
                onChange={(e) =>
                  onChange({
                    chart_activation_credits: Math.max(0, usdToUnits(e.target.value)),
                  })
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
              <p className="mt-0.5 text-[10px] font-mono tabular-nums text-[#8B8275]">
                {activationUnits.toLocaleString()} units ({formatFixedUsd(activationUnits)})
              </p>
            </div>
            <div className="flex flex-col justify-center rounded-xl border border-[#3D3830]/8 bg-[#FDFBF7] px-3 py-2">
              <span className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                Applies To
              </span>
              <span className="text-[11px] font-medium text-[#3D3830] mt-0.5">
                All non-admin accounts
              </span>
            </div>
          </div>
        </div>

        {/* Portable AI Chart Pack (.md) */}
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4 text-[#8B7355] shrink-0" />
            <div>
              <p className="text-xs font-semibold text-[#3D3830]">
                Portable AI Chart Pack (.md)
              </p>
              <p className="text-[11px] text-[#8B8275]">
                One-time natal Markdown export per profile plus optional live timing refreshes.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                Natal Pack (USD)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={unitsToUsd(portableUnits)}
                onChange={(e) =>
                  onChange({
                    portable_md_pack_credits: Math.max(0, usdToUnits(e.target.value)),
                  })
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
              <p className="mt-0.5 text-[10px] font-mono tabular-nums text-[#8B8275]">
                {portableUnits.toLocaleString()} units ({formatFixedUsd(portableUnits)})
              </p>
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                Temporal Refresh (USD)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={unitsToUsd(temporalUnits)}
                onChange={(e) =>
                  onChange({
                    portable_md_temporal_refresh_credits: Math.max(
                      0,
                      usdToUnits(e.target.value)
                    ),
                  })
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830]"
              />
              <p className="mt-0.5 text-[10px] font-mono tabular-nums text-[#8B8275]">
                {temporalUnits.toLocaleString()} units ({formatFixedUsd(temporalUnits)})
              </p>
            </div>
          </div>
        </div>

        {/* Life Portrait (authoritative config lives in Life Portrait Studio) */}
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="h-4 w-4 text-[#8B7355] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#3D3830]">
                    Life Portrait (6 Domains)
                  </p>
                  <p className="text-[11px] text-[#8B8275]">
                    Managed authoritatively in Life Portrait Studio (no duplicate config).
                  </p>
                </div>
              </div>
              {lpConfig && (
                <span className="shrink-0 text-[10px] font-medium text-[#2D6A4F] bg-[#2D6A4F]/10 px-2 py-0.5 rounded-full">
                  {lpConfig.complimentaryFirstLifeEnabled
                    ? '1st Life free'
                    : 'Paid Life'}
                </span>
              )}
            </div>

            {lpLoading ? (
              <p className="text-[11px] text-[#8B8275]">Loading Life Portrait pricing…</p>
            ) : lpConfig ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {DOMAIN_ORDER.map((key) => {
                  const dom = lpConfig.domains?.[key];
                  if (!dom) return null;
                  return (
                    <div
                      key={key}
                      className="rounded-lg border border-[#3D3830]/8 bg-[#FDFBF7] px-2.5 py-1.5 flex items-center justify-between gap-1 text-[11px]"
                    >
                      <span className="capitalize text-[#5C5449] truncate">{key}</span>
                      <span className="font-mono tabular-nums font-semibold text-[#3D3830] shrink-0">
                        {formatFixedUsd(dom.creditCost)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-[11px] text-[#8B8275]">
                Open Life Portrait Studio to review domain unlock pricing and complimentary access rules.
              </p>
            )}
          </div>

          {onNavigate && (
            <div className="pt-2 border-t border-[#3D3830]/8 flex items-center justify-end">
              <button
                type="button"
                onClick={() => onNavigate('/app/admin/life-portrait')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-1.5 text-[11px] font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 transition-colors cursor-pointer"
              >
                <span>Open Life Portrait Studio</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default AdminPaywallProductsSection;
