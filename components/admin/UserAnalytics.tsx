import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Cpu,
  CreditCard,
  Eye,
  FileText,
  Loader2,
  MapPin,
  Receipt,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import {
  ADMIN_CREDIT_CLASSIFICATION_OPTIONS,
  MANUAL_PAYMENT_METHOD_OPTIONS,
  formatLedgerTxLabel,
  type AdminCreditClassification,
  type ManualPaymentMethod,
} from '../../lib/ledgerClassification';

export interface AdminUserRow {
  id: string;
  email: string;
  full_name: string | null;
  tier: 'personal' | 'pro' | 'guru';
  credits_balance: number;
  account_status: 'active' | 'suspended';
  is_admin: boolean;
  location_country: string | null;
  location_city: string | null;
  last_active_at: string | null;
  created_at: string;
  profile_count: number;
  activated_profile_count: number;
  conversation_count: number;
  ip_cluster_size?: number;
  ip_cluster_id?: string | null;
  duplicate_chart_count?: number;
}

interface CreditModuleBreakdown {
  module: string;
  spent: number;
  refunded: number;
  net_spent: number;
  tx_count: number;
}

interface CreditTransactionRow {
  id: string;
  created_at: string;
  tx_type: string;
  module: string;
  description: string | null;
  reference_id: string | null;
  amount: number;
  balance_after: number;
}

interface AiModuleBreakdown {
  module: string;
  calls: number;
  tokens_in: number;
  tokens_out: number;
  reasoning_tokens: number | null;
  reported_cost_usd: number | null;
  reported_cost_calls: number;
}

interface AiModelBreakdown {
  model: string;
  calls: number;
  tokens_in: number;
  tokens_out: number;
  reasoning_tokens: number | null;
  reported_cost_usd: number | null;
  reported_cost_calls: number;
}

interface RecentAiUsageRow {
  id: string;
  created_at: string;
  module: string;
  expert_slug: string | null;
  mode_slug: string | null;
  model: string | null;
  tokens_in: number;
  tokens_out: number;
  reasoning_tokens: number | null;
  reported_cost_usd: number | null;
  estimated_cost_usd: number | null;
  cost_status: 'reported' | 'estimated' | 'unavailable';
  action_taken: string;
  total_latency_ms: number;
  error_message: string | null;
}

interface AppUsageRun {
  id?: string;
  app_slug: string;
  cache_hit: boolean;
  tokens_in: number;
  tokens_out: number;
  model_used: string | null;
  created_at: string;
}

interface PaymentOrderRow {
  id: string;
  dodo_payment_id: string | null;
  order_type: string | null;
  package_slug: string | null;
  amount_paid: number | null;
  currency: string | null;
  credits_granted: number | null;
  tax_amount_minor?: number | null;
  refunded_amount_minor?: number | null;
  failure_reason?: string | null;
  status: string | null;
  is_sandbox?: boolean;
  created_at: string;
}

interface ReportOrderRow {
  id: string;
  report_catalog_id: string | null;
  credits_charged: number | null;
  status: string | null;
  progress_step: string | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}

interface UserEconomicsPayload {
  account: {
    id: string;
    email: string;
    full_name: string | null;
    tier: 'personal' | 'pro' | 'guru';
    credits_balance: number;
    account_status: 'active' | 'suspended';
    is_admin: boolean;
    currency_pref: string;
    location_country: string | null;
    location_city: string | null;
    created_at: string;
    last_active_at: string | null;
    profile_count: number;
    activated_profile_count: number;
    conversation_count: number;
    report_order_count: number;
  };
  credits: {
    current_balance: number;
    lifetime_purchased: number;
    lifetime_online_purchased?: number;
    lifetime_manual_topup?: number;
    lifetime_granted: number;
    external_payments?: number;
    complimentary_credits?: number;
    refunds?: number;
    adjustments_net?: number;
    lifetime_purchased_or_granted: number;
    lifetime_spent: number;
    lifetime_refunded: number;
    admin_adjustment_net: number;
    breakdown_by_module: CreditModuleBreakdown[];
    ledger_sample_capped: boolean;
  };
  ai_usage: {
    total_calls: number;
    pipeline_calls_logged: number;
    pipeline_logs_unavailable: boolean;
    tokens_in: number;
    tokens_out: number;
    reasoning_tokens: number | null;
    reasoning_coverage_calls: number;
    reported_cost_usd: number | null;
    reported_cost_calls: number;
    estimated_cost_usd: number | null;
    estimated_cost_calls: number;
    unavailable_cost_calls: number;
    messages_fallback: {
      assistant_messages: number;
      tokens_in: number;
      tokens_out: number;
      credits_charged: number;
    };
    app_usage_summary: {
      total_runs: number;
      live_runs: number;
      cache_hits: number;
      tokens_in: number;
      tokens_out: number;
      recent_runs: AppUsageRun[];
    };
    by_module: AiModuleBreakdown[];
    by_model: AiModelBreakdown[];
  };
  purchases: {
    payment_orders: PaymentOrderRow[];
    report_orders: ReportOrderRow[];
  };
  pagination: {
    limit: number;
    offset: number;
    credit_transactions_total: number;
    ai_usage_total: number;
  };
  credit_transactions: CreditTransactionRow[];
  recent_ai_usage: RecentAiUsageRow[];
}

type DrawerTab = 'ledger' | 'purchases' | 'ai' | 'manage';

const PAGE_SIZE = 30;

function formatDate(iso: string | null | undefined, withTime = false): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  if (withTime) {
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatUsd(val: number | null | undefined, decimals = 4): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  return `$${val.toFixed(decimals)}`;
}

function formatCurrencyAmount(amount: number | null | undefined, currency: string | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return '—';
  const code = (currency || 'USD').toUpperCase();
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
}

function formatTxType(txType: string, description?: string | null): string {
  return formatLedgerTxLabel(txType, description);
}

function statusToneClass(status: string | null | undefined): string {
  const s = (status || '').toLowerCase();
  if (s === 'paid' || s === 'completed' || s === 'succeeded' || s === 'active') {
    return 'bg-[#2D6A4F]/12 text-[#2D6A4F] border-[#2D6A4F]/25';
  }
  if (s === 'failed' || s === 'cancelled' || s === 'canceled' || s === 'refunded' || s === 'suspended') {
    return 'bg-[#7A3E36]/12 text-[#7A3E36] border-[#7A3E36]/25';
  }
  return 'bg-[#B8965A]/15 text-[#5C5449] border-[#B8965A]/30';
}

interface UserAnalyticsProps {
  users: AdminUserRow[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  getAccessToken: () => Promise<string | null>;
  onUserUpdated: (user: AdminUserRow) => void;
}

const UserAnalytics: React.FC<UserAnalyticsProps> = ({
  users,
  searchQuery,
  onSearchChange,
  getAccessToken,
  onUserUpdated,
}) => {
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [creditDelta, setCreditDelta] = useState<string>('5000');
  const [creditClassification, setCreditClassification] =
    useState<AdminCreditClassification>('manual_topup');
  const [paymentMethod, setPaymentMethod] = useState<ManualPaymentMethod>('PayPal');
  const [referenceNote, setReferenceNote] = useState<string>('');
  const [adjustmentNote, setAdjustmentNote] = useState<string>('');
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showFlaggedOnly, setShowFlaggedOnly] = useState(false);

  // Slide-over drawer state
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DrawerTab>('ledger');
  const [economics, setEconomics] = useState<UserEconomicsPayload | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);

  // Independent pagination & filters for Credit Ledger & AI Token Usage tabs
  const [creditOffset, setCreditOffset] = useState(0);
  const [creditRows, setCreditRows] = useState<CreditTransactionRow[]>([]);
  const [creditLoading, setCreditLoading] = useState(false);
  const [creditModuleFilter, setCreditModuleFilter] = useState<string>('all');
  const [creditTypeFilter, setCreditTypeFilter] = useState<string>('all');

  const [aiOffset, setAiOffset] = useState(0);
  const [aiRows, setAiRows] = useState<RecentAiUsageRow[]>([]);
  const [aiLoading, setAiLoading] = useState(false);

  // Manage tab local feedback & adjustment inputs
  const [drawerDelta, setDrawerDelta] = useState<string>('5000');
  const [drawerClassification, setDrawerClassification] =
    useState<AdminCreditClassification>('manual_topup');
  const [drawerPaymentMethod, setDrawerPaymentMethod] = useState<ManualPaymentMethod>('PayPal');
  const [drawerReferenceNote, setDrawerReferenceNote] = useState<string>('');
  const [drawerNote, setDrawerNote] = useState<string>('');
  const [drawerFeedback, setDrawerFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const isFlaggedAccount = (u: AdminUserRow) =>
    (u.ip_cluster_size || 0) >= 2 || (u.duplicate_chart_count || 0) > 0;

  const flaggedCount = useMemo(
    () => users.filter((u) => isFlaggedAccount(u)).length,
    [users]
  );

  const visibleUsers = useMemo(
    () => (showFlaggedOnly ? users.filter((u) => isFlaggedAccount(u)) : users),
    [showFlaggedOnly, users]
  );

  const selectedDirectoryUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) || null,
    [users, selectedUserId]
  );

  const fetchEconomics = useCallback(
    async (
      userId: string,
      opts?: { offset?: number; mode?: 'full' | 'credits' | 'ai' }
    ) => {
      const mode = opts?.mode || 'full';
      const offset = opts?.offset ?? 0;
      if (mode === 'full') {
        setDrawerLoading(true);
        setDrawerError(null);
      } else if (mode === 'credits') {
        setCreditLoading(true);
      } else {
        setAiLoading(true);
      }

      try {
        const token = await getAccessToken();
        if (!token) throw new Error('Authentication required');
        const params = new URLSearchParams({
          limit: String(PAGE_SIZE),
          offset: String(offset),
        });
        const res = await fetch(`/api/admin/users/${userId}/economics?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load user economics');
        const payload = data as UserEconomicsPayload;

        if (mode === 'full') {
          setEconomics(payload);
          setCreditRows(payload.credit_transactions || []);
          setAiRows(payload.recent_ai_usage || []);
          setCreditOffset(offset);
          setAiOffset(offset);
        } else if (mode === 'credits') {
          setCreditRows(payload.credit_transactions || []);
          setCreditOffset(offset);
          setEconomics((prev) =>
            prev
              ? {
                  ...prev,
                  account: payload.account,
                  credits: payload.credits,
                  pagination: {
                    ...prev.pagination,
                    credit_transactions_total: payload.pagination.credit_transactions_total,
                  },
                }
              : payload
          );
        } else {
          setAiRows(payload.recent_ai_usage || []);
          setAiOffset(offset);
          setEconomics((prev) =>
            prev
              ? {
                  ...prev,
                  ai_usage: payload.ai_usage,
                  pagination: {
                    ...prev.pagination,
                    ai_usage_total: payload.pagination.ai_usage_total,
                  },
                }
              : payload
          );
        }
      } catch (err) {
        if (mode === 'full') {
          setDrawerError(err instanceof Error ? err.message : 'Unable to load user economics');
        } else {
          setDrawerFeedback({
            kind: 'err',
            text: err instanceof Error ? err.message : 'Pagination request failed',
          });
        }
      } finally {
        if (mode === 'full') setDrawerLoading(false);
        else if (mode === 'credits') setCreditLoading(false);
        else setAiLoading(false);
      }
    },
    [getAccessToken]
  );

  const openUserDrawer = (userId: string, tab: DrawerTab = 'ledger') => {
    setSelectedUserId(userId);
    setActiveTab(tab);
    setCreditModuleFilter('all');
    setCreditTypeFilter('all');
    setCreditOffset(0);
    setAiOffset(0);
    setDrawerFeedback(null);
    setEconomics(null);
    setCreditRows([]);
    setAiRows([]);
    void fetchEconomics(userId, { offset: 0, mode: 'full' });
  };

  const closeDrawer = () => {
    setSelectedUserId(null);
    setEconomics(null);
    setDrawerError(null);
    setDrawerFeedback(null);
  };

  useEffect(() => {
    if (!selectedUserId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedUserId]);

  const patchUser = async (
    userId: string,
    payload: Record<string, unknown>,
    successMsg: string,
    fromDrawer = false
  ) => {
    setBusyUserId(userId);
    if (fromDrawer) setDrawerFeedback(null);
    else setFeedback(null);

    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');

      const existing = users.find((u) => u.id === userId);
      if (existing && data.user) {
        onUserUpdated({
          ...existing,
          ...data.user,
        });
      }

      if (fromDrawer) {
        setDrawerFeedback({ kind: 'ok', text: successMsg });
      } else {
        setFeedback(successMsg);
        setEditingUserId(null);
      }

      if (selectedUserId === userId) {
        await fetchEconomics(userId, { offset: 0, mode: 'full' });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update user';
      if (fromDrawer) setDrawerFeedback({ kind: 'err', text: msg });
      else setFeedback(msg);
    } finally {
      setBusyUserId(null);
    }
  };

  // Filtered ledger rows (current page)
  const moduleOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of creditRows) set.add(row.module);
    for (const b of economics?.credits.breakdown_by_module || []) set.add(b.module);
    return [
      { value: 'all', label: 'All modules' },
      ...Array.from(set)
        .sort()
        .map((m) => ({ value: m, label: m })),
    ];
  }, [creditRows, economics]);

  const txTypeOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of creditRows) set.add(row.tx_type);
    return [
      { value: 'all', label: 'All types' },
      ...Array.from(set)
        .sort()
        .map((t) => ({ value: t, label: formatTxType(t) })),
    ];
  }, [creditRows]);

  const filteredCreditRows = useMemo(() => {
    return creditRows.filter((row) => {
      if (creditModuleFilter !== 'all' && row.module !== creditModuleFilter) return false;
      if (creditTypeFilter !== 'all' && row.tx_type !== creditTypeFilter) return false;
      return true;
    });
  }, [creditRows, creditModuleFilter, creditTypeFilter]);

  const maxModuleSpent = useMemo(() => {
    const vals = (economics?.credits.breakdown_by_module || []).map((b) => b.net_spent);
    return Math.max(1, ...vals);
  }, [economics]);

  const maxAiModuleTokens = useMemo(() => {
    const vals = (economics?.ai_usage.by_module || []).map((b) => b.tokens_in + b.tokens_out);
    return Math.max(1, ...vals);
  }, [economics]);

  const maxAiModelTokens = useMemo(() => {
    const vals = (economics?.ai_usage.by_model || []).map((b) => b.tokens_in + b.tokens_out);
    return Math.max(1, ...vals);
  }, [economics]);

  const creditTotal = economics?.pagination.credit_transactions_total || 0;
  const aiTotal = economics?.pagination.ai_usage_total || 0;
  const hasMessagesFallbackGap =
    Boolean(economics) &&
    (economics!.ai_usage.messages_fallback.assistant_messages >
      economics!.ai_usage.pipeline_calls_logged ||
      economics!.ai_usage.pipeline_logs_unavailable);

  const drawerAccount = economics?.account || selectedDirectoryUser;

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#8B8275] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter users by email or name..."
            className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FDFBF7] pl-10 pr-4 py-2.5 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {flaggedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowFlaggedOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                showFlaggedOnly
                  ? 'border-[#7A3E36] bg-[#7A3E36]/10 text-[#7A3E36]'
                  : 'border-[#3D3830]/15 bg-[#FDFBF7] text-[#7A3E36] hover:bg-[#F1ECE3]'
              }`}
            >
              <AlertTriangle className="h-3 w-3" />
              <span>
                {flaggedCount} flagged cluster{flaggedCount === 1 ? '' : 's'}
                {showFlaggedOnly ? ' · Showing flagged' : ''}
              </span>
            </button>
          )}
          <span className="text-xs font-mono tabular-nums text-[#8B8275]">
            {visibleUsers.length} member accounts shown
          </span>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-2xl bg-[#F1ECE3] border border-[#3D3830]/12 px-4 py-2.5 text-xs text-[#3D3830]">
          <Check className="h-3.5 w-3.5 text-[#2D6A4F]" />
          <span>{feedback}</span>
        </div>
      )}

      {/* User Directory Table */}
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F1ECE3] text-[#3D3830] border-b border-[#3D3830]/10">
              <tr>
                <th className="px-5 py-3.5 font-bold">Member</th>
                <th className="px-5 py-3.5 font-bold">Location</th>
                <th className="px-5 py-3.5 font-bold">Tier</th>
                <th className="px-5 py-3.5 font-bold text-right">Credits</th>
                <th className="px-5 py-3.5 font-bold text-right">Profiles / Chats</th>
                <th className="px-5 py-3.5 font-bold">Status</th>
                <th className="px-5 py-3.5 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3830]/8">
              {visibleUsers.map((u) => (
                <React.Fragment key={u.id}>
                  <tr
                    onClick={() => openUserDrawer(u.id)}
                    className={`cursor-pointer transition-colors hover:bg-[#F1ECE3]/55 ${
                      selectedUserId === u.id ? 'bg-[#F1ECE3]/70' : ''
                    }`}
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#3D3830]">
                        {u.full_name || 'Seeker'}
                        {u.is_admin && (
                          <span className="ml-2 text-[10px] font-mono text-[#B8965A]">
                            [ADMIN]
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-[#8B8275]">{u.email}</p>
                      {((u.ip_cluster_size || 0) >= 2 || (u.duplicate_chart_count || 0) > 0) && (
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-mono text-[#7A3E36]">
                          {(u.ip_cluster_size || 0) >= 2 && (
                            <span>
                              IP cluster: {u.ip_cluster_size} accts
                              {u.ip_cluster_id ? ` (#${u.ip_cluster_id})` : ''}
                            </span>
                          )}
                          {(u.duplicate_chart_count || 0) > 0 && (
                            <span>· Duplicate chart match</span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-[#5C5449] whitespace-nowrap">
                      {u.location_city || u.location_country ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-[#8B8275]" />
                          {[u.location_city, u.location_country].filter(Boolean).join(', ')}
                        </span>
                      ) : (
                        <span className="text-[#8B8275]">—</span>
                      )}
                    </td>

                    <td
                      className="px-5 py-3.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <CustomSelect
                        value={u.tier}
                        disabled={busyUserId === u.id}
                        onChange={(val) =>
                          void patchUser(
                            u.id,
                            { tier: val },
                            `Updated ${u.email} to ${val} tier.`
                          )
                        }
                        ariaLabel={`Change tier for ${u.email}`}
                        size="sm"
                        surface="canvas"
                        minMenuWidth={135}
                        triggerClassName="capitalize py-1.5"
                        options={[
                          { value: 'personal', label: 'Personal' },
                          { value: 'pro', label: 'Pro' },
                          { value: 'guru', label: 'Guru' },
                        ]}
                      />
                    </td>

                    <td className="px-5 py-3.5 text-right font-mono tabular-nums font-semibold text-[#3D3830]">
                      {u.credits_balance.toLocaleString()}
                    </td>

                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#5C5449]">
                      {u.activated_profile_count}/{u.profile_count} · {u.conversation_count} chats
                    </td>

                    <td
                      className="px-5 py-3.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        disabled={busyUserId === u.id}
                        onClick={() =>
                          void patchUser(
                            u.id,
                            {
                              account_status:
                                u.account_status === 'active' ? 'suspended' : 'active',
                            },
                            `${u.email} status set to ${
                              u.account_status === 'active' ? 'suspended' : 'active'
                            }.`
                          )
                        }
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          u.account_status === 'active'
                            ? 'text-[#2D6A4F]'
                            : 'text-[#7A3E36]'
                        }`}
                      >
                        {u.account_status === 'active' ? (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        ) : (
                          <ShieldAlert className="h-3.5 w-3.5" />
                        )}
                        <span className="capitalize">{u.account_status}</span>
                      </button>
                    </td>

                    <td
                      className="px-5 py-3.5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openUserDrawer(u.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#4A453D] px-3 py-1 text-[11px] font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors"
                        >
                          <Eye className="h-3 w-3" />
                          <span>View Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingUserId((prev) => (prev === u.id ? null : u.id))
                          }
                          className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/20 px-3 py-1 text-[11px] font-semibold text-[#3D3830] hover:bg-[#F1ECE3] transition-colors"
                        >
                          <Coins className="h-3 w-3" />
                          <span>Adjust Credits</span>
                        </button>
                      </div>
                    </td>
                  </tr>

                  {editingUserId === u.id && (
                    <tr className="bg-[#F1ECE3]/65">
                      <td colSpan={7} className="px-5 py-4">
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                            <div className="space-y-1">
                              <label className="block text-[11px] font-bold text-[#3D3830]">
                                Fund Classification
                              </label>
                              <CustomSelect
                                value={creditClassification}
                                onChange={(val) =>
                                  setCreditClassification(val as AdminCreditClassification)
                                }
                                ariaLabel="Fund classification"
                                size="sm"
                                surface="canvas"
                                className="w-full"
                                options={ADMIN_CREDIT_CLASSIFICATION_OPTIONS.map((o) => ({
                                  value: o.value,
                                  label: o.label,
                                  hint: o.hint,
                                }))}
                              />
                            </div>
                            {creditClassification === 'manual_topup' && (
                              <div className="space-y-1">
                                <label className="block text-[11px] font-bold text-[#3D3830]">
                                  Payment Method
                                </label>
                                <CustomSelect
                                  value={paymentMethod}
                                  onChange={(val) =>
                                    setPaymentMethod(val as ManualPaymentMethod)
                                  }
                                  ariaLabel="Payment method"
                                  size="sm"
                                  surface="canvas"
                                  className="w-full"
                                  options={MANUAL_PAYMENT_METHOD_OPTIONS}
                                />
                              </div>
                            )}
                            <div className="space-y-1">
                              <label className="block text-[11px] font-bold text-[#3D3830]">
                                Credit Delta
                              </label>
                              <input
                                type="number"
                                value={creditDelta}
                                onChange={(e) => setCreditDelta(e.target.value)}
                                placeholder="+5000 or -1000"
                                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-mono tabular-nums text-[#3D3830]"
                              />
                            </div>
                            {creditClassification === 'manual_topup' && (
                              <div className="space-y-1">
                                <label className="block text-[11px] font-bold text-[#3D3830]">
                                  Reference ID (Optional)
                                </label>
                                <input
                                  type="text"
                                  value={referenceNote}
                                  onChange={(e) => setReferenceNote(e.target.value)}
                                  placeholder="PayPal / wire ref"
                                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#3D3830]"
                                />
                              </div>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            <input
                              type="text"
                              value={adjustmentNote}
                              onChange={(e) => setAdjustmentNote(e.target.value)}
                              placeholder="Optional note / ledger description"
                              className="flex-1 min-w-[200px] rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#3D3830]"
                            />
                            <button
                              type="button"
                              disabled={busyUserId === u.id}
                              onClick={() =>
                                void patchUser(
                                  u.id,
                                  {
                                    creditAdjustment: Number(creditDelta),
                                    creditClassification,
                                    ...(creditClassification === 'manual_topup'
                                      ? {
                                          paymentMethod,
                                          referenceNote: referenceNote.trim() || undefined,
                                        }
                                      : {}),
                                    adjustmentNote,
                                  },
                                  `Recorded ${formatTxType(
                                    creditClassification,
                                    creditClassification === 'manual_topup'
                                      ? `Manual top-up · ${paymentMethod}`
                                      : undefined
                                  )} (${Number(creditDelta).toLocaleString()} units) for ${u.email}.`
                                )
                              }
                              className="rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E]"
                            >
                              Apply Entry
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingUserId(null)}
                              className="text-xs text-[#8B8275] hover:text-[#3D3830]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-Over Member Economics Drawer */}
      {selectedUserId && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Member economics details"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-[#3D3830]/35 backdrop-blur-[2px]"
            onClick={closeDrawer}
          />

          {/* Panel */}
          <div className="relative z-10 flex h-full w-full max-w-4xl flex-col bg-[#FAF7F2] border-l border-[#3D3830]/15 shadow-2xl">
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#3D3830]/12 bg-[#F1ECE3]/80 px-6 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-[#3D3830] truncate">
                    {drawerAccount?.full_name || 'Seeker'}
                  </h2>
                  {drawerAccount?.is_admin && (
                    <span className="rounded-md border border-[#B8965A]/40 bg-[#B8965A]/15 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#5C5449]">
                      ADMIN
                    </span>
                  )}
                  {drawerAccount?.account_status && (
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold capitalize ${statusToneClass(
                        drawerAccount.account_status
                      )}`}
                    >
                      {drawerAccount.account_status}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#5C5449] truncate">
                  {drawerAccount?.email || 'Loading account...'}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#8B8275]">
                  {(drawerAccount?.location_city || drawerAccount?.location_country) && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {[drawerAccount.location_city, drawerAccount.location_country]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  )}
                  <span>Joined {formatDate(drawerAccount?.created_at)}</span>
                  <span>Last active {formatDate(drawerAccount?.last_active_at, true)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={drawerLoading}
                  onClick={() => void fetchEconomics(selectedUserId, { offset: 0, mode: 'full' })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-semibold text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${drawerLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close member drawer"
                  className="rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] p-1.5 text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {drawerLoading && !economics && (
                <div className="flex flex-col items-center justify-center py-20 text-[#8B8275] gap-3">
                  <Loader2 className="h-6 w-6 animate-spin text-[#B8965A]" />
                  <p className="text-xs font-medium">Loading member economics...</p>
                </div>
              )}

              {drawerError && !drawerLoading && (
                <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
                  {drawerError}
                </div>
              )}

              {economics && (
                <>
                  {/* Two-Half Top Metric Strip: strictly separating User Credits vs AI Consumption */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {/* Left Half: User Credits */}
                      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2">
                          <div className="flex items-center gap-2">
                            <Coins className="h-4 w-4 text-[#B8965A]" />
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D3830]">
                              User Credits
                            </h3>
                          </div>
                          <span className="text-[10px] font-medium text-[#8B8275]">
                            Member balance &amp; spend
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/8 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-[#8B8275]">
                              Current Balance
                            </p>
                            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#3D3830]">
                              {economics.credits.current_balance.toLocaleString()}
                            </p>
                          </div>
                          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/8 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-[#8B8275]">
                              External Payments
                            </p>
                            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#2D6A4F]">
                              {(
                                economics.credits.external_payments ??
                                economics.credits.lifetime_purchased
                              ).toLocaleString()}
                            </p>
                            <p className="mt-0.5 text-[10px] font-mono tabular-nums text-[#8B8275]">
                              Bonus:{' '}
                              {(
                                economics.credits.complimentary_credits ??
                                economics.credits.lifetime_granted
                              ).toLocaleString()}
                              {(economics.credits.admin_adjustment_net ?? 0) !== 0
                                ? ` · Adj: ${
                                    (economics.credits.admin_adjustment_net ?? 0) > 0 ? '+' : ''
                                  }${economics.credits.admin_adjustment_net.toLocaleString()}`
                                : ''}
                              {(economics.credits.lifetime_refunded ?? 0) > 0
                                ? ` · Ref: +${economics.credits.lifetime_refunded.toLocaleString()}`
                                : ''}
                            </p>
                          </div>
                          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/8 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-[#8B8275]">
                              Lifetime Used
                            </p>
                            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#7A3E36]">
                              {economics.credits.lifetime_spent.toLocaleString()}
                            </p>
                          </div>
                          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/8 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-[#8B8275]">
                              Plan / Tier
                            </p>
                            <p className="mt-1 text-lg font-bold capitalize text-[#3D3830]">
                              {economics.account.tier}
                            </p>
                            <p className="mt-0.5 text-[10px] font-mono text-[#8B8275]">
                              {economics.account.currency_pref || 'USD'}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Right Half: AI Consumption */}
                      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2">
                          <div className="flex items-center gap-2">
                            <Cpu className="h-4 w-4 text-[#4A453D]" />
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[#3D3830]">
                              AI Consumption
                            </h3>
                          </div>
                          <span className="text-[10px] font-medium text-[#8B8275]">
                            Provider tokens &amp; USD cost
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/8 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-[#8B8275]">
                              Input / Output Tokens
                            </p>
                            <p className="mt-1 text-sm font-bold font-mono tabular-nums text-[#3D3830]">
                              {economics.ai_usage.tokens_in.toLocaleString()}{' '}
                              <span className="text-[#8B8275] font-normal">/</span>{' '}
                              {economics.ai_usage.tokens_out.toLocaleString()}
                            </p>
                            <p className="mt-0.5 text-[10px] font-mono tabular-nums text-[#8B8275]">
                              Total:{' '}
                              {(
                                economics.ai_usage.tokens_in + economics.ai_usage.tokens_out
                              ).toLocaleString()}
                            </p>
                          </div>
                          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/8 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-[#8B8275]">
                              Reasoning Tokens
                            </p>
                            <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[#3D3830]">
                              {economics.ai_usage.reasoning_tokens !== null
                                ? economics.ai_usage.reasoning_tokens.toLocaleString()
                                : '—'}
                            </p>
                            <p className="mt-0.5 text-[10px] font-mono tabular-nums text-[#8B8275]">
                              {economics.ai_usage.reasoning_coverage_calls > 0
                                ? `${economics.ai_usage.reasoning_coverage_calls}/${economics.ai_usage.pipeline_calls_logged} calls logged`
                                : 'Not reported'}
                            </p>
                          </div>
                          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/8 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-[#8B8275]">
                              Reported Provider Cost
                            </p>
                            <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[#3D3830]">
                              {economics.ai_usage.reported_cost_usd !== null
                                ? formatUsd(economics.ai_usage.reported_cost_usd, 4)
                                : '—'}
                            </p>
                            <p className="mt-0.5 text-[10px] font-mono tabular-nums text-[#8B8275]">
                              {economics.ai_usage.reported_cost_calls}/{economics.ai_usage.total_calls}{' '}
                              calls reported
                            </p>
                            {economics.ai_usage.estimated_cost_usd !== null && (
                              <p className="mt-0.5 text-[10px] font-mono tabular-nums text-[#B8965A]">
                                Est. {formatUsd(economics.ai_usage.estimated_cost_usd, 4)} (
                                {economics.ai_usage.estimated_cost_calls} calls)
                              </p>
                            )}
                          </div>
                          <div className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/8 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-[#8B8275]">
                              Consultations
                            </p>
                            <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[#3D3830]">
                              {economics.account.conversation_count.toLocaleString()}
                              <span className="ml-1 text-xs font-medium text-[#8B8275]">
                                chats
                              </span>
                            </p>
                            <p className="mt-0.5 text-[10px] font-mono tabular-nums text-[#8B8275]">
                              {economics.ai_usage.total_calls.toLocaleString()} AI calls ·{' '}
                              {economics.account.report_order_count.toLocaleString()} reports
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#8B8275] px-1">
                      User Credits (billed/granted to the member) and AI Tokens / Provider Cost
                      (LLM usage paid by CosmicCouncil) are tracked in separate units and are never
                      combined. Missing provider cost is displayed as — rather than $0.00.
                    </p>
                  </div>

                  {/* Drawer Tabs */}
                  <div className="flex flex-wrap items-center gap-1.5 border-b border-[#3D3830]/12 pb-2">
                    {(
                      [
                        { id: 'ledger', label: 'Credit Ledger', icon: Receipt },
                        { id: 'purchases', label: 'Purchases & Subscriptions', icon: CreditCard },
                        { id: 'ai', label: 'AI Token Usage', icon: Cpu },
                        { id: 'manage', label: 'Manage Account', icon: Settings2 },
                      ] as Array<{ id: DrawerTab; label: string; icon: React.ComponentType<{ className?: string }> }>
                    ).map((tab) => {
                      const Icon = tab.icon;
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-[#4A453D] text-[#FAF7F2]'
                              : 'text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* TAB 1: Credit Ledger */}
                  {activeTab === 'ledger' && (
                    <div className="space-y-4">
                      {/* Spend Breakdown by Module */}
                      {economics.credits.breakdown_by_module.length > 0 && (
                        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-[#3D3830]">
                              Net Credit Spend by Module
                            </h4>
                            {economics.credits.ledger_sample_capped && (
                              <span className="text-[10px] text-[#B8965A]">
                                Latest 5,000 entries sampled
                              </span>
                            )}
                          </div>
                          <div className="space-y-2">
                            {economics.credits.breakdown_by_module.map((b) => {
                              const pct = Math.max(
                                2,
                                Math.round((b.net_spent / maxModuleSpent) * 100)
                              );
                              return (
                                <div key={b.module} className="space-y-1">
                                  <div className="flex items-center justify-between text-[11px]">
                                    <span className="font-semibold text-[#3D3830]">
                                      {b.module}
                                    </span>
                                    <span className="font-mono tabular-nums text-[#5C5449]">
                                      {b.net_spent.toLocaleString()} net
                                      {b.refunded > 0
                                        ? ` (${b.refunded.toLocaleString()} refunded)`
                                        : ''}{' '}
                                      · {b.tx_count} tx
                                    </span>
                                  </div>
                                  <div className="h-2 w-full rounded-full bg-[#EAE3D7] overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-[#4A453D]"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Filters */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="w-44">
                            <CustomSelect
                              value={creditModuleFilter}
                              onChange={setCreditModuleFilter}
                              ariaLabel="Filter credit ledger by module"
                              size="sm"
                              surface="canvas"
                              options={moduleOptions}
                            />
                          </div>
                          <div className="w-44">
                            <CustomSelect
                              value={creditTypeFilter}
                              onChange={setCreditTypeFilter}
                              ariaLabel="Filter credit ledger by transaction type"
                              size="sm"
                              surface="canvas"
                              options={txTypeOptions}
                            />
                          </div>
                        </div>
                        <span className="text-[11px] font-mono tabular-nums text-[#8B8275]">
                          {creditTotal.toLocaleString()} total entries
                        </span>
                      </div>

                      {/* Ledger Table */}
                      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-[#F1ECE3] text-[#3D3830] border-b border-[#3D3830]/10">
                              <tr>
                                <th className="px-4 py-2.5 font-bold">Date</th>
                                <th className="px-4 py-2.5 font-bold">Type</th>
                                <th className="px-4 py-2.5 font-bold">Module</th>
                                <th className="px-4 py-2.5 font-bold">Description</th>
                                <th className="px-4 py-2.5 font-bold text-right">Amount</th>
                                <th className="px-4 py-2.5 font-bold text-right">Balance</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#3D3830]/8">
                              {creditLoading ? (
                                <tr>
                                  <td colSpan={6} className="px-4 py-8 text-center text-[#8B8275]">
                                    <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                                    Loading credit entries...
                                  </td>
                                </tr>
                              ) : filteredCreditRows.length === 0 ? (
                                <tr>
                                  <td colSpan={6} className="px-4 py-8 text-center text-[#8B8275]">
                                    No credit transactions match this view.
                                  </td>
                                </tr>
                              ) : (
                                filteredCreditRows.map((tx) => {
                                  const positive = tx.amount >= 0;
                                  return (
                                    <tr key={tx.id} className="hover:bg-[#FAF7F2]/60">
                                      <td className="px-4 py-2.5 whitespace-nowrap text-[#5C5449] font-mono tabular-nums text-[11px]">
                                        {formatDate(tx.created_at, true)}
                                      </td>
                                      <td className="px-4 py-2.5 whitespace-nowrap font-medium text-[#3D3830]">
                                        {formatTxType(tx.tx_type)}
                                      </td>
                                      <td className="px-4 py-2.5 whitespace-nowrap text-[#5C5449]">
                                        {tx.module}
                                      </td>
                                      <td className="px-4 py-2.5 text-[#5C5449] max-w-[260px] truncate">
                                        {tx.description || '—'}
                                      </td>
                                      <td
                                        className={`px-4 py-2.5 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                                          positive ? 'text-[#2D6A4F]' : 'text-[#7A3E36]'
                                        }`}
                                      >
                                        {positive
                                          ? `+${tx.amount.toLocaleString()}`
                                          : `−${Math.abs(tx.amount).toLocaleString()}`}
                                      </td>
                                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#3D3830] whitespace-nowrap">
                                        {tx.balance_after.toLocaleString()}
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Ledger Pagination */}
                      <div className="flex items-center justify-between text-xs text-[#5C5449]">
                        <span className="font-mono tabular-nums text-[11px] text-[#8B8275]">
                          {creditTotal === 0
                            ? '0 entries'
                            : `Showing ${creditOffset + 1}–${Math.min(
                                creditOffset + PAGE_SIZE,
                                creditTotal
                              )} of ${creditTotal.toLocaleString()}`}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={creditOffset === 0 || creditLoading}
                            onClick={() =>
                              void fetchEconomics(selectedUserId, {
                                offset: Math.max(0, creditOffset - PAGE_SIZE),
                                mode: 'credits',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1 text-[11px] font-semibold text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-40"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                            Prev
                          </button>
                          <button
                            type="button"
                            disabled={creditOffset + PAGE_SIZE >= creditTotal || creditLoading}
                            onClick={() =>
                              void fetchEconomics(selectedUserId, {
                                offset: creditOffset + PAGE_SIZE,
                                mode: 'credits',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1 text-[11px] font-semibold text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-40"
                          >
                            Next
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: Purchases & Subscriptions */}
                  {activeTab === 'purchases' && (
                    <div className="space-y-5">
                      {/* Plan Summary Strip */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5">
                          <p className="text-[10px] font-bold uppercase text-[#8B8275]">Plan Tier</p>
                          <p className="mt-1 text-base font-bold capitalize text-[#3D3830]">
                            {economics.account.tier}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5">
                          <p className="text-[10px] font-bold uppercase text-[#8B8275]">Status</p>
                          <p className="mt-1 text-base font-bold capitalize text-[#3D3830]">
                            {economics.account.account_status}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5">
                          <p className="text-[10px] font-bold uppercase text-[#8B8275]">Currency</p>
                          <p className="mt-1 text-base font-bold font-mono text-[#3D3830]">
                            {economics.account.currency_pref || 'USD'}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5">
                          <p className="text-[10px] font-bold uppercase text-[#8B8275]">
                            Profiles Activated
                          </p>
                          <p className="mt-1 text-base font-bold font-mono tabular-nums text-[#3D3830]">
                            {economics.account.activated_profile_count}/
                            {economics.account.profile_count}
                          </p>
                        </div>
                      </div>

                      {/* Payment Orders */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-[#3D3830]">
                            Payment Orders ({economics.purchases.payment_orders.length})
                          </h4>
                        </div>
                        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-[#F1ECE3] text-[#3D3830] border-b border-[#3D3830]/10">
                                <tr>
                                  <th className="px-4 py-2.5 font-bold">Date</th>
                                  <th className="px-4 py-2.5 font-bold">Type</th>
                                  <th className="px-4 py-2.5 font-bold">Package</th>
                                  <th className="px-4 py-2.5 font-bold text-right">Amount</th>
                                  <th className="px-4 py-2.5 font-bold text-right">Credits</th>
                                  <th className="px-4 py-2.5 font-bold">Status</th>
                                  <th className="px-4 py-2.5 font-bold">Reference</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#3D3830]/8">
                                {economics.purchases.payment_orders.length === 0 ? (
                                  <tr>
                                    <td colSpan={7} className="px-4 py-8 text-center text-[#8B8275]">
                                      No payment orders recorded for this account.
                                    </td>
                                  </tr>
                                ) : (
                                  economics.purchases.payment_orders.map((po) => {
                                    const st = String(po.status || '').toLowerCase();
                                    const isGranted =
                                      st === 'succeeded' ||
                                      st === 'partially_refunded' ||
                                      st === 'refunded' ||
                                      st === 'disputed';
                                    const refundMinor = Math.max(0, Math.round(Number(po.refunded_amount_minor || 0)));
                                    return (
                                    <tr key={po.id} className="hover:bg-[#FAF7F2]/60">
                                      <td className="px-4 py-2.5 whitespace-nowrap font-mono tabular-nums text-[11px] text-[#5C5449]">
                                        {formatDate(po.created_at, true)}
                                      </td>
                                      <td className="px-4 py-2.5 whitespace-nowrap capitalize text-[#3D3830] font-medium">
                                        <span className="inline-flex items-center gap-1.5">
                                          <span>{po.order_type ? formatTxType(po.order_type) : '—'}</span>
                                          {po.is_sandbox && (
                                            <span className="inline-block rounded-md border border-[#B8965A]/40 bg-[#F7F1E5] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#5C5449] normal-case">
                                              Test
                                            </span>
                                          )}
                                        </span>
                                      </td>
                                      <td className="px-4 py-2.5 whitespace-nowrap text-[#5C5449]">
                                        {po.package_slug || '—'}
                                      </td>
                                      <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-[#3D3830] whitespace-nowrap">
                                        <div>{formatCurrencyAmount(po.amount_paid, po.currency)}</div>
                                        {refundMinor > 0 && (
                                          <div className="text-[10px] font-normal text-[#7A3E36]">
                                            -{formatCurrencyAmount(refundMinor / 100, po.currency)} ref
                                          </div>
                                        )}
                                      </td>
                                      <td className="px-4 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                                        {isGranted && po.credits_granted !== null && po.credits_granted !== undefined ? (
                                          <span className="text-[#2D6A4F]">
                                            +{Number(po.credits_granted).toLocaleString()}
                                          </span>
                                        ) : po.credits_granted ? (
                                          <span className="text-[#8B8275]" title="Intended allocation only; no wallet credits granted">
                                            0 ({Number(po.credits_granted).toLocaleString()} intended)
                                          </span>
                                        ) : (
                                          <span className="text-[#8B8275]">—</span>
                                        )}
                                      </td>
                                      <td className="px-4 py-2.5 whitespace-nowrap">
                                        <span
                                          className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-semibold capitalize ${statusToneClass(
                                            po.status
                                          )}`}
                                        >
                                          {po.status ? po.status.replace(/_/g, ' ') : 'unknown'}
                                        </span>
                                      </td>
                                      <td className="px-4 py-2.5 font-mono text-[10px] text-[#8B8275] max-w-[140px] truncate">
                                        {po.dodo_payment_id || po.id.slice(0, 8)}
                                      </td>
                                    </tr>
                                    );
                                  })
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>

                      {/* Report Orders */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-[#5C5449]" />
                          <h4 className="text-xs font-bold text-[#3D3830]">
                            Report Orders ({economics.purchases.report_orders.length})
                          </h4>
                        </div>
                        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="bg-[#F1ECE3] text-[#3D3830] border-b border-[#3D3830]/10">
                                <tr>
                                  <th className="px-4 py-2.5 font-bold">Date</th>
                                  <th className="px-4 py-2.5 font-bold">Status</th>
                                  <th className="px-4 py-2.5 font-bold">Progress / Error</th>
                                  <th className="px-4 py-2.5 font-bold text-right">
                                    Credits Charged
                                  </th>
                                  <th className="px-4 py-2.5 font-bold">Completed</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#3D3830]/8">
                                {economics.purchases.report_orders.length === 0 ? (
                                  <tr>
                                    <td colSpan={5} className="px-4 py-8 text-center text-[#8B8275]">
                                      No report orders placed yet.
                                    </td>
                                  </tr>
                                ) : (
                                  economics.purchases.report_orders.map((ro) => (
                                    <tr key={ro.id} className="hover:bg-[#FAF7F2]/60">
                                      <td className="px-4 py-2.5 whitespace-nowrap font-mono tabular-nums text-[11px] text-[#5C5449]">
                                        {formatDate(ro.created_at, true)}
                                      </td>
                                      <td className="px-4 py-2.5 whitespace-nowrap">
                                        <span
                                          className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-semibold capitalize ${statusToneClass(
                                            ro.status
                                          )}`}
                                        >
                                          {ro.status || 'unknown'}
                                        </span>
                                      </td>
                                      <td className="px-4 py-2.5 text-[#5C5449] max-w-[260px]">
                                        <p className="truncate">{ro.progress_step || '—'}</p>
                                        {ro.error_message && (
                                          <p className="text-[10px] text-[#7A3E36] truncate mt-0.5">
                                            {ro.error_message}
                                          </p>
                                        )}
                                      </td>
                                      <td className="px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-[#3D3830] whitespace-nowrap">
                                        {ro.credits_charged !== null && ro.credits_charged !== undefined
                                          ? Number(ro.credits_charged).toLocaleString()
                                          : '—'}
                                      </td>
                                      <td className="px-4 py-2.5 whitespace-nowrap font-mono tabular-nums text-[11px] text-[#8B8275]">
                                        {formatDate(ro.completed_at, true)}
                                      </td>
                                    </tr>
                                  ))
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: AI Token Usage */}
                  {activeTab === 'ai' && (
                    <div className="space-y-4">
                      {/* Coverage / Fallback Disclosure */}
                      {hasMessagesFallbackGap && (
                        <div className="rounded-2xl border border-[#B8965A]/40 bg-[#B8965A]/12 px-4 py-3 text-xs text-[#3D3830] space-y-1">
                          <p className="font-bold">
                            {economics.ai_usage.pipeline_logs_unavailable
                              ? 'Pipeline telemetry table unavailable — showing message-level cross-check'
                              : 'Partial pipeline telemetry coverage'}
                          </p>
                          <p className="text-[#5C5449] font-mono tabular-nums text-[11px]">
                            Assistant messages recorded:{' '}
                            {economics.ai_usage.messages_fallback.assistant_messages.toLocaleString()}{' '}
                            · Pipeline calls logged:{' '}
                            {economics.ai_usage.pipeline_calls_logged.toLocaleString()} · Message
                            tokens: {economics.ai_usage.messages_fallback.tokens_in.toLocaleString()}{' '}
                            in / {economics.ai_usage.messages_fallback.tokens_out.toLocaleString()}{' '}
                            out
                          </p>
                        </div>
                      )}

                      {/* Cost Coverage Summary Strip */}
                      <div className="grid grid-cols-3 gap-3">
                        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                          <p className="text-[10px] font-bold uppercase text-[#8B8275]">
                            Reported Cost Calls
                          </p>
                          <p className="mt-1 text-base font-bold font-mono tabular-nums text-[#2D6A4F]">
                            {economics.ai_usage.reported_cost_calls.toLocaleString()}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                          <p className="text-[10px] font-bold uppercase text-[#8B8275]">
                            Estimated Cost Calls
                          </p>
                          <p className="mt-1 text-base font-bold font-mono tabular-nums text-[#B8965A]">
                            {economics.ai_usage.estimated_cost_calls.toLocaleString()}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                          <p className="text-[10px] font-bold uppercase text-[#8B8275]">
                            Cost Unavailable
                          </p>
                          <p className="mt-1 text-base font-bold font-mono tabular-nums text-[#5C5449]">
                            {economics.ai_usage.unavailable_cost_calls.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {/* By Module & By Model Bars */}
                      {(economics.ai_usage.by_module.length > 0 ||
                        economics.ai_usage.by_model.length > 0) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 space-y-2.5">
                            <h4 className="text-xs font-bold text-[#3D3830]">Tokens by Module</h4>
                            <div className="space-y-2">
                              {economics.ai_usage.by_module.map((m) => {
                                const totalTok = m.tokens_in + m.tokens_out;
                                const pct = Math.max(
                                  2,
                                  Math.round((totalTok / maxAiModuleTokens) * 100)
                                );
                                return (
                                  <div key={m.module} className="space-y-1">
                                    <div className="flex items-center justify-between gap-2 text-[11px]">
                                      <span className="font-semibold text-[#3D3830] truncate">
                                        {m.module}
                                      </span>
                                      <span className="font-mono tabular-nums text-[#5C5449] whitespace-nowrap">
                                        {totalTok.toLocaleString()} · {m.calls} calls ·{' '}
                                        {m.reported_cost_usd !== null
                                          ? formatUsd(m.reported_cost_usd, 4)
                                          : '—'}
                                      </span>
                                    </div>
                                    <div className="h-2 w-full rounded-full bg-[#EAE3D7] overflow-hidden">
                                      <div
                                        className="h-full rounded-full bg-[#4A453D]"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 space-y-2.5">
                            <h4 className="text-xs font-bold text-[#3D3830]">Tokens by Model</h4>
                            <div className="space-y-2">
                              {economics.ai_usage.by_model.map((m) => {
                                const totalTok = m.tokens_in + m.tokens_out;
                                const pct = Math.max(
                                  2,
                                  Math.round((totalTok / maxAiModelTokens) * 100)
                                );
                                return (
                                  <div key={m.model} className="space-y-1">
                                    <div className="flex items-center justify-between gap-2 text-[11px]">
                                      <span
                                        className="font-semibold text-[#3D3830] truncate"
                                        title={m.model}
                                      >
                                        {m.model}
                                      </span>
                                      <span className="font-mono tabular-nums text-[#5C5449] whitespace-nowrap">
                                        {totalTok.toLocaleString()} · {m.calls} ·{' '}
                                        {m.reported_cost_usd !== null
                                          ? formatUsd(m.reported_cost_usd, 4)
                                          : '—'}
                                      </span>
                                    </div>
                                    <div className="h-2 w-full rounded-full bg-[#EAE3D7] overflow-hidden">
                                      <div
                                        className="h-full rounded-full bg-[#B8965A]"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Recent AI Calls Table */}
                      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-[#F1ECE3] text-[#3D3830] border-b border-[#3D3830]/10">
                              <tr>
                                <th className="px-4 py-2.5 font-bold">Timestamp</th>
                                <th className="px-4 py-2.5 font-bold">Module / Guide</th>
                                <th className="px-4 py-2.5 font-bold">Model</th>
                                <th className="px-4 py-2.5 font-bold text-right">In / Out</th>
                                <th className="px-4 py-2.5 font-bold text-right">Reasoning</th>
                                <th className="px-4 py-2.5 font-bold text-right">Provider Cost</th>
                                <th className="px-4 py-2.5 font-bold">Status</th>
                                <th className="px-4 py-2.5 font-bold text-right">Latency</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#3D3830]/8">
                              {aiLoading ? (
                                <tr>
                                  <td colSpan={8} className="px-4 py-8 text-center text-[#8B8275]">
                                    <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
                                    Loading AI call logs...
                                  </td>
                                </tr>
                              ) : aiRows.length === 0 ? (
                                <tr>
                                  <td colSpan={8} className="px-4 py-8 text-center text-[#8B8275]">
                                    No pipeline AI calls recorded for this account.
                                  </td>
                                </tr>
                              ) : (
                                aiRows.map((call) => (
                                  <tr key={call.id} className="hover:bg-[#FAF7F2]/60">
                                    <td className="px-4 py-2.5 whitespace-nowrap font-mono tabular-nums text-[11px] text-[#5C5449]">
                                      {formatDate(call.created_at, true)}
                                    </td>
                                    <td className="px-4 py-2.5 max-w-[160px]">
                                      <p className="font-semibold text-[#3D3830] truncate">
                                        {call.module}
                                      </p>
                                      {call.expert_slug && (
                                        <p className="text-[10px] text-[#8B8275] truncate">
                                          {call.expert_slug}
                                        </p>
                                      )}
                                    </td>
                                    <td className="px-4 py-2.5 max-w-[150px]">
                                      <p
                                        className="font-mono text-[11px] text-[#5C5449] truncate"
                                        title={call.model || 'Unknown'}
                                      >
                                        {call.model || '—'}
                                      </p>
                                    </td>
                                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#3D3830] whitespace-nowrap">
                                      {call.tokens_in.toLocaleString()} /{' '}
                                      {call.tokens_out.toLocaleString()}
                                    </td>
                                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#5C5449] whitespace-nowrap">
                                      {call.reasoning_tokens !== null
                                        ? call.reasoning_tokens.toLocaleString()
                                        : '—'}
                                    </td>
                                    <td className="px-4 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                                      {call.cost_status === 'reported' ? (
                                        <span className="font-semibold text-[#2D6A4F]">
                                          {formatUsd(call.reported_cost_usd, 6)}
                                        </span>
                                      ) : call.cost_status === 'estimated' ? (
                                        <span
                                          className="text-[#B8965A]"
                                          title="Estimated cost (provider did not return actual cost)"
                                        >
                                          ~{formatUsd(call.estimated_cost_usd, 6)} (est.)
                                        </span>
                                      ) : (
                                        <span className="text-[#8B8275]">—</span>
                                      )}
                                    </td>
                                    <td className="px-4 py-2.5 max-w-[140px]">
                                      <p
                                        className={`text-[11px] font-medium truncate ${
                                          call.error_message ? 'text-[#7A3E36]' : 'text-[#5C5449]'
                                        }`}
                                        title={call.error_message || call.action_taken}
                                      >
                                        {call.error_message ? 'Error' : call.action_taken}
                                      </p>
                                      {call.error_message && (
                                        <p
                                          className="text-[10px] text-[#7A3E36] truncate"
                                          title={call.error_message}
                                        >
                                          {call.error_message}
                                        </p>
                                      )}
                                    </td>
                                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#8B8275] whitespace-nowrap">
                                      {call.total_latency_ms > 0
                                        ? `${call.total_latency_ms.toLocaleString()} ms`
                                        : '—'}
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* AI Table Pagination */}
                      <div className="flex items-center justify-between text-xs text-[#5C5449]">
                        <span className="font-mono tabular-nums text-[11px] text-[#8B8275]">
                          {aiTotal === 0
                            ? '0 logged calls'
                            : `Showing ${aiOffset + 1}–${Math.min(
                                aiOffset + PAGE_SIZE,
                                aiTotal
                              )} of ${aiTotal.toLocaleString()}`}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={aiOffset === 0 || aiLoading}
                            onClick={() =>
                              void fetchEconomics(selectedUserId, {
                                offset: Math.max(0, aiOffset - PAGE_SIZE),
                                mode: 'ai',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1 text-[11px] font-semibold text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-40"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                            Prev
                          </button>
                          <button
                            type="button"
                            disabled={aiOffset + PAGE_SIZE >= aiTotal || aiLoading}
                            onClick={() =>
                              void fetchEconomics(selectedUserId, {
                                offset: aiOffset + PAGE_SIZE,
                                mode: 'ai',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1 text-[11px] font-semibold text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-40"
                          >
                            Next
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Mini-App Usage Summary */}
                      <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-xs font-bold text-[#3D3830]">Mini-App Runs</h4>
                          <span className="text-[11px] font-mono tabular-nums text-[#8B8275]">
                            {economics.ai_usage.app_usage_summary.total_runs} total ·{' '}
                            {economics.ai_usage.app_usage_summary.live_runs} live ·{' '}
                            {economics.ai_usage.app_usage_summary.cache_hits} cached ·{' '}
                            {economics.ai_usage.app_usage_summary.tokens_in.toLocaleString()} in /{' '}
                            {economics.ai_usage.app_usage_summary.tokens_out.toLocaleString()} out
                          </span>
                        </div>
                        {economics.ai_usage.app_usage_summary.recent_runs.length === 0 ? (
                          <p className="text-xs text-[#8B8275]">No mini-app runs recorded.</p>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-[11px]">
                              <thead className="text-[#3D3830] border-b border-[#3D3830]/10">
                                <tr>
                                  <th className="py-1.5 pr-3 font-bold">Date</th>
                                  <th className="py-1.5 pr-3 font-bold">App</th>
                                  <th className="py-1.5 pr-3 font-bold">Model</th>
                                  <th className="py-1.5 pr-3 font-bold">Source</th>
                                  <th className="py-1.5 text-right font-bold">In / Out</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#3D3830]/6">
                                {economics.ai_usage.app_usage_summary.recent_runs.map((run, idx) => (
                                  <tr key={run.id || `${run.app_slug}-${idx}`}>
                                    <td className="py-1.5 pr-3 font-mono tabular-nums text-[#8B8275] whitespace-nowrap">
                                      {formatDate(run.created_at, true)}
                                    </td>
                                    <td className="py-1.5 pr-3 font-medium text-[#3D3830]">
                                      {run.app_slug}
                                    </td>
                                    <td className="py-1.5 pr-3 font-mono text-[#5C5449] truncate max-w-[160px]">
                                      {run.model_used || '—'}
                                    </td>
                                    <td className="py-1.5 pr-3 text-[#5C5449]">
                                      {run.cache_hit ? 'Cache hit' : 'Live call'}
                                    </td>
                                    <td className="py-1.5 text-right font-mono tabular-nums text-[#3D3830] whitespace-nowrap">
                                      {run.tokens_in.toLocaleString()} /{' '}
                                      {run.tokens_out.toLocaleString()}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 4: Manage Account */}
                  {activeTab === 'manage' && (
                    <div className="space-y-4">
                      {drawerFeedback && (
                        <div
                          className={`rounded-2xl border px-4 py-2.5 text-xs ${
                            drawerFeedback.kind === 'ok'
                              ? 'border-[#2D6A4F]/25 bg-[#2D6A4F]/8 text-[#2D6A4F]'
                              : 'border-[#7A3E36]/25 bg-[#7A3E36]/8 text-[#7A3E36]'
                          }`}
                        >
                          {drawerFeedback.text}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Tier Control */}
                        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2.5">
                          <label className="block text-xs font-bold text-[#3D3830]">
                            Account Tier
                          </label>
                          <p className="text-[11px] text-[#8B8275]">
                            Changes the member&apos;s plan entitlement immediately.
                          </p>
                          <CustomSelect
                            value={economics.account.tier}
                            disabled={busyUserId === economics.account.id}
                            onChange={(val) =>
                              void patchUser(
                                economics.account.id,
                                { tier: val },
                                `Updated ${economics.account.email} to ${val} tier.`,
                                true
                              )
                            }
                            ariaLabel={`Change tier for ${economics.account.email}`}
                            size="sm"
                            surface="canvas"
                            triggerClassName="capitalize"
                            options={[
                              { value: 'personal', label: 'Personal' },
                              { value: 'pro', label: 'Pro' },
                              { value: 'guru', label: 'Guru' },
                            ]}
                          />
                        </div>

                        {/* Status Control */}
                        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-2.5">
                          <label className="block text-xs font-bold text-[#3D3830]">
                            Account Status
                          </label>
                          <p className="text-[11px] text-[#8B8275]">
                            Suspend or restore access for this member account.
                          </p>
                          <button
                            type="button"
                            disabled={busyUserId === economics.account.id}
                            onClick={() =>
                              void patchUser(
                                economics.account.id,
                                {
                                  account_status:
                                    economics.account.account_status === 'active'
                                      ? 'suspended'
                                      : 'active',
                                },
                                `${economics.account.email} status set to ${
                                  economics.account.account_status === 'active'
                                    ? 'suspended'
                                    : 'active'
                                }.`,
                                true
                              )
                            }
                            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                              economics.account.account_status === 'active'
                                ? 'border-[#7A3E36]/30 bg-[#7A3E36]/8 text-[#7A3E36] hover:bg-[#7A3E36]/15'
                                : 'border-[#2D6A4F]/30 bg-[#2D6A4F]/8 text-[#2D6A4F] hover:bg-[#2D6A4F]/15'
                            }`}
                          >
                            {economics.account.account_status === 'active' ? (
                              <>
                                <ShieldAlert className="h-3.5 w-3.5" />
                                <span>Suspend Account</span>
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5" />
                                <span>Restore Account</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Manual Credit Adjustment */}
                      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4">
                        <div>
                          <h4 className="text-xs font-bold text-[#3D3830]">
                            Manual Credit Adjustment
                          </h4>
                          <p className="mt-0.5 text-[11px] text-[#8B8275]">
                            Applies an atomic credit ledger entry and refreshes drawer totals
                            immediately. Current balance:{' '}
                            <span className="font-mono tabular-nums font-semibold text-[#3D3830]">
                              {economics.credits.current_balance.toLocaleString()}
                            </span>
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-[#3D3830]">
                              Fund Classification
                            </label>
                            <CustomSelect
                              value={drawerClassification}
                              onChange={(val) =>
                                setDrawerClassification(val as AdminCreditClassification)
                              }
                              ariaLabel="Drawer fund classification"
                              size="sm"
                              surface="canvas"
                              className="w-full"
                              options={ADMIN_CREDIT_CLASSIFICATION_OPTIONS.map((o) => ({
                                value: o.value,
                                label: o.label,
                                hint: o.hint,
                              }))}
                            />
                          </div>
                          {drawerClassification === 'manual_topup' && (
                            <div className="space-y-1">
                              <label className="block text-[11px] font-bold text-[#3D3830]">
                                Payment Method
                              </label>
                              <CustomSelect
                                value={drawerPaymentMethod}
                                onChange={(val) =>
                                  setDrawerPaymentMethod(val as ManualPaymentMethod)
                                }
                                ariaLabel="Drawer payment method"
                                size="sm"
                                surface="canvas"
                                className="w-full"
                                options={MANUAL_PAYMENT_METHOD_OPTIONS}
                              />
                            </div>
                          )}
                          <div className="space-y-1">
                            <label
                              htmlFor="drawer-credit-delta"
                              className="block text-[11px] font-bold text-[#3D3830]"
                            >
                              Credit Delta
                            </label>
                            <input
                              id="drawer-credit-delta"
                              type="number"
                              value={drawerDelta}
                              onChange={(e) => setDrawerDelta(e.target.value)}
                              placeholder="+5000 or -1000"
                              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs font-mono tabular-nums text-[#3D3830] focus:outline-none focus:border-[#3D3830]/40"
                            />
                          </div>
                          {drawerClassification === 'manual_topup' && (
                            <div className="space-y-1">
                              <label
                                htmlFor="drawer-credit-ref"
                                className="block text-[11px] font-bold text-[#3D3830]"
                              >
                                Reference ID (Optional)
                              </label>
                              <input
                                id="drawer-credit-ref"
                                type="text"
                                value={drawerReferenceNote}
                                onChange={(e) => setDrawerReferenceNote(e.target.value)}
                                placeholder="PayPal / bank transfer ref"
                                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] focus:outline-none focus:border-[#3D3830]/40"
                              />
                            </div>
                          )}
                          <div className="sm:col-span-2 space-y-1">
                            <label
                              htmlFor="drawer-credit-note"
                              className="block text-[11px] font-bold text-[#3D3830]"
                            >
                              Ledger Description
                            </label>
                            <input
                              id="drawer-credit-note"
                              type="text"
                              value={drawerNote}
                              onChange={(e) => setDrawerNote(e.target.value)}
                              placeholder="Optional note or reason"
                              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] focus:outline-none focus:border-[#3D3830]/40"
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-end">
                          <button
                            type="button"
                            disabled={
                              busyUserId === economics.account.id ||
                              !Number.isFinite(Number(drawerDelta)) ||
                              Number(drawerDelta) === 0
                            }
                            onClick={() =>
                              void patchUser(
                                economics.account.id,
                                {
                                  creditAdjustment: Number(drawerDelta),
                                  creditClassification: drawerClassification,
                                  ...(drawerClassification === 'manual_topup'
                                    ? {
                                        paymentMethod: drawerPaymentMethod,
                                        referenceNote: drawerReferenceNote.trim() || undefined,
                                      }
                                    : {}),
                                  adjustmentNote: drawerNote,
                                },
                                `Recorded ${formatTxType(
                                  drawerClassification,
                                  drawerClassification === 'manual_topup'
                                    ? `Manual top-up · ${drawerPaymentMethod}`
                                    : undefined
                                )} (${Number(drawerDelta).toLocaleString()} units) for ${
                                  economics.account.email
                                }.`,
                                true
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-5 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50"
                          >
                            {busyUserId === economics.account.id && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            )}
                            <span>Apply Classified Entry</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserAnalytics;
