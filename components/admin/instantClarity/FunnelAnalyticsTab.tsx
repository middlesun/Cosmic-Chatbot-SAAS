import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import type { FunnelAnalyticsPayload } from './types';

interface FunnelAnalyticsTabProps {
  getAccessToken: () => Promise<string | null>;
}

const WINDOW_OPTIONS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: '365', label: 'Last 12 months' },
];

const FunnelAnalyticsTab: React.FC<FunnelAnalyticsTabProps> = ({ getAccessToken }) => {
  const [days, setDays] = useState('30');
  const [data, setData] = useState<FunnelAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = async (windowDays: string) => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/instant-clarity/analytics?days=${encodeURIComponent(windowDays)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load analytics');
      setData(json as FunnelAnalyticsPayload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load funnel analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAnalytics(days);
  }, [days]);

  const fc = data?.funnelCounts || {};

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#5C5449]">
          Privacy-safe aggregate funnel counts, unit economics, and coarse search intent tags (zero personal context or birth data).
        </p>
        <div className="flex items-center gap-2">
          <div className="w-40">
            <CustomSelect value={days} onChange={setDays} options={WINDOW_OPTIONS} size="sm" />
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAnalytics(days)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/60 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4">
          <p className="text-xs font-semibold text-[#3D3830]">Purchases</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#3D3830]">
            {(fc.purchased ?? 0).toLocaleString()}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#8B8275]">
            {data?.totals.completedOrders ?? 0} completed orders
          </p>
        </div>
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4">
          <p className="text-xs font-semibold text-[#3D3830]">Credits Earned</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#3D3830]">
            {(data?.totals.totalCreditsEarned ?? 0).toLocaleString()}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#8B8275]">Active non-refunded</p>
        </div>
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4">
          <p className="text-xs font-semibold text-[#3D3830]">Generation Cost</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#3D3830]">
            ${(data?.totals.totalGenerationCostUsd ?? 0).toFixed(4)}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#8B8275]">Captured LLM spend</p>
        </div>
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4">
          <p className="text-xs font-semibold text-[#3D3830]">Follow-up Chat Rate</p>
          <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-[#2D6A4F]">
            {data?.totals.followupChatConversionRate !== null && data?.totals.followupChatConversionRate !== undefined
              ? `${data.totals.followupChatConversionRate}%`
              : '—'}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#8B8275]">
            {fc.followup_chat_started ?? 0} chat starts
          </p>
        </div>
      </div>

      {/* Funnel Step Strip */}
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5">
        <h3 className="text-sm font-semibold text-[#3D3830] mb-3">Discovery Funnel</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            ['Topic Clicks', fc.topic_clicked ?? 0],
            ['Previews', fc.question_previewed ?? 0],
            ['Sales Expanded', fc.sales_expanded ?? 0],
            ['Searches', fc.custom_search_intent ?? 0],
            ['Personalise', fc.personalise_started ?? 0],
            ['Abandoned', fc.abandoned_step ?? 0],
            ['Purchased', fc.purchased ?? 0],
          ].map(([label, val]) => (
            <div key={String(label)} className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 p-3">
              <p className="text-[10px] uppercase tracking-wider text-[#8B8275]">{label}</p>
              <p className="mt-1 font-mono text-lg tabular-nums text-[#3D3830]">{Number(val).toLocaleString()}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Product Economics Table */}
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 overflow-x-auto">
        <h3 className="text-sm font-semibold text-[#3D3830] mb-3">Per-Product Performance & Cost</h3>
        {!data || data.productMetrics.length === 0 ? (
          <p className="text-xs text-[#8B8275] py-4">No consultation activity recorded in this window yet.</p>
        ) : (
          <table className="w-full text-xs text-left min-w-[680px]">
            <thead>
              <tr className="border-b border-[#3D3830]/10 text-[10px] uppercase tracking-wider text-[#8B8275]">
                <th className="py-2 pr-3 font-medium">Product</th>
                <th className="py-2 px-2 text-right font-medium">Previews</th>
                <th className="py-2 px-2 text-right font-medium">Expanded</th>
                <th className="py-2 px-2 text-right font-medium">Orders</th>
                <th className="py-2 px-2 text-right font-medium">Conv. %</th>
                <th className="py-2 px-2 text-right font-medium">Credits</th>
                <th className="py-2 px-2 text-right font-medium">Cost (USD)</th>
                <th className="py-2 pl-2 text-right font-medium">Refunds</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3830]/8">
              {data.productMetrics.map((row) => (
                <tr key={row.slug} className="text-[#3D3830]">
                  <td className="py-2.5 pr-3">
                    <div className="font-medium">{row.name}</div>
                    <div className="font-mono text-[10px] text-[#8B8275]">{row.slug}</div>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">{row.previews}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">{row.salesExpanded}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">{row.purchases}</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {row.previewToPurchaseRate !== null ? `${row.previewToPurchaseRate}%` : '—'}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {row.creditsEarned.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    ${row.generationCostUsd.toFixed(4)}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-[#7A3E36]">
                    {row.refundedCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Bottom grid: Top Intent Tags + Abandonment per Step */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5">
          <h3 className="text-sm font-semibold text-[#3D3830] mb-3">Top Search Intent Tags (Top 25)</h3>
          {!data || data.topIntentTags.length === 0 ? (
            <p className="text-xs text-[#8B8275]">No search intents logged yet.</p>
          ) : (
            <div className="divide-y divide-[#3D3830]/8 max-h-72 overflow-y-auto">
              {data.topIntentTags.map((item) => (
                <div key={item.tag} className="flex items-center justify-between py-2 text-xs">
                  <span className="text-[#3D3830]">{item.tag}</span>
                  <span className="font-mono tabular-nums text-[#8B7355]">{item.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5">
          <h3 className="text-sm font-semibold text-[#3D3830] mb-3">Abandonment by Step</h3>
          {!data || data.abandonmentBreakdown.length === 0 ? (
            <p className="text-xs text-[#8B8275]">No step abandonment recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#3D3830]/8">
              {data.abandonmentBreakdown.map((item) => (
                <div key={item.step} className="flex items-center justify-between py-2 text-xs">
                  <span className="font-mono text-[#3D3830]">{item.step}</span>
                  <span className="font-mono tabular-nums text-[#7A3E36]">{item.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FunnelAnalyticsTab;
