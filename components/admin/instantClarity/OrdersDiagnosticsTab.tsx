import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  FileCode2,
  FlaskConical,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import ReportOrderInspectorView from './ReportOrderInspectorView';
import type { AdminOrderDetail, AdminOrderListItem } from './types';

interface OrdersDiagnosticsTabProps {
  getAccessToken: () => Promise<string | null>;
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'queued', label: 'Queued' },
  { value: 'active', label: 'Active' },
  { value: 'processing', label: 'Processing' },
  { value: 'recovering', label: 'Recovering' },
  { value: 'stalled', label: 'Stalled' },
  { value: 'held', label: 'Held' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
];

const PDF_STATUS_OPTIONS = [
  { value: 'all', label: 'All PDF states' },
  { value: 'pending', label: 'Pending' },
  { value: 'generating', label: 'Generating' },
  { value: 'ready', label: 'Ready' },
  { value: 'failed', label: 'Failed' },
];

const ORDER_SCOPE_OPTIONS = [
  { value: 'all', label: 'All orders' },
  { value: 'false', label: 'Live customer only' },
  { value: 'only', label: 'Admin tests only' },
];

function formatUsd(amount: number | null | undefined): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return 'Not recorded';
  if (amount < 0.0001 && amount > 0) return `$${amount.toFixed(6)}`;
  return `$${amount.toFixed(4)}`;
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusChipClasses(status: string): string {
  switch (status) {
    case 'completed':
    case 'ready':
      return 'bg-[#2D6A4F]/10 text-[#2D6A4F] border-[#2D6A4F]/20';
    case 'active':
    case 'processing':
    case 'generating':
    case 'queued':
      return 'bg-[#B8965A]/15 text-[#7A5E28] border-[#B8965A]/30';
    case 'recovering':
      return 'bg-[#2D6A4F]/8 text-[#2D6A4F] border-[#2D6A4F]/25';
    case 'held':
      return 'bg-[#25221E] text-[#F4EFE6] border-[#B8965A]/50';
    case 'stalled':
    case 'failed':
    case 'refunded':
      return 'bg-[#7A3E36]/10 text-[#7A3E36] border-[#7A3E36]/25';
    default:
      return 'bg-[#3D3830]/6 text-[#5C5449] border-[#3D3830]/12';
  }
}

const OrdersDiagnosticsTab: React.FC<OrdersDiagnosticsTabProps> = ({ getAccessToken }) => {
  const [orders, setOrders] = useState<AdminOrderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [pdfStatusFilter, setPdfStatusFilter] = useState('all');
  const [includeTestsFilter, setIncludeTestsFilter] = useState('all');
  const [batchIdFilter, setBatchIdFilter] = useState('');

  const [recovering, setRecovering] = useState(false);

  // Admin credit-free test runner modal state
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testProducts, setTestProducts] = useState<Array<{ id: string; name: string; requires_synastry?: boolean; is_active?: boolean }>>([]);
  const [testProfiles, setTestProfiles] = useState<Array<{ id: string; name: string; is_default?: boolean }>>([]);
  const [testMetaLoading, setTestMetaLoading] = useState(false);
  const [testProductId, setTestProductId] = useState('');
  const [testProfileId, setTestProfileId] = useState('');
  const [testPartnerProfileId, setTestPartnerProfileId] = useState('');
  const [testMode, setTestMode] = useState<'vedic' | 'western'>('vedic');
  const [testQuestions, setTestQuestions] = useState('');
  const [testSubmitting, setTestSubmitting] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [inspectOrderId, setInspectOrderId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminOrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [actionBusy, setActionBusy] = useState<'retry' | 'refund' | null>(null);
  const [retryOverrideNeeded, setRetryOverrideNeeded] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [confirmRefund, setConfirmRefund] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (pdfStatusFilter !== 'all') params.set('pdf_status', pdfStatusFilter);
      if (includeTestsFilter !== 'all') params.set('include_tests', includeTestsFilter);
      if (batchIdFilter.trim()) params.set('batch_id', batchIdFilter.trim());
      params.set('limit', '100');

      const res = await fetch(`/api/admin/instant-clarity/orders?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load orders');
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [getAccessToken, statusFilter, pdfStatusFilter, includeTestsFilter, batchIdFilter]);

  const openTestModal = useCallback(async () => {
    setTestModalOpen(true);
    setTestError(null);
    setTestMetaLoading(true);
    try {
      const token = await getAccessToken();
      const headers = { Authorization: `Bearer ${token}` };
      const [prodRes, profRes] = await Promise.all([
        fetch('/api/admin/instant-clarity/products', { headers }),
        fetch('/api/profiles', { headers }),
      ]);
      const prodJson = await prodRes.json().catch(() => ({}));
      const profJson = await profRes.json().catch(() => ({}));
      const prods = Array.isArray(prodJson.products) ? prodJson.products : [];
      const profs = Array.isArray(profJson.profiles) ? profJson.profiles : [];
      setTestProducts(prods);
      setTestProfiles(profs);
      setTestProductId((prev) => prev || prods[0]?.id || '');
      const defProf = profs.find((p: { is_default?: boolean }) => p.is_default) || profs[0];
      setTestProfileId((prev) => prev || defProf?.id || '');
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'Could not load products or profiles.');
    } finally {
      setTestMetaLoading(false);
    }
  }, [getAccessToken]);

  const handleRunTestOrder = async () => {
    if (!testProductId || !testProfileId) {
      setTestError('Select both a consultation product and a primary birth profile.');
      return;
    }
    const selectedProd = testProducts.find((p) => p.id === testProductId);
    if (selectedProd?.requires_synastry && (!testPartnerProfileId || testPartnerProfileId === testProfileId)) {
      setTestError('Select a distinct partner profile for this dual-chart product.');
      return;
    }
    setTestSubmitting(true);
    setTestError(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/admin/instant-clarity/products/${encodeURIComponent(testProductId)}/test-order`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            profileId: testProfileId,
            partnerProfileId: selectedProd?.requires_synastry ? testPartnerProfileId : null,
            astrologyMode: testMode,
            userQuestions: testQuestions.trim() || null,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not queue test order.');
      }
      setTestModalOpen(false);
      setTestQuestions('');
      setFeedback('Queued credit-free Admin test order through the production pipeline.');
      await loadOrders();
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'Failed to start test order.');
    } finally {
      setTestSubmitting(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const openDetail = async (orderId: string) => {
    setSelectedOrderId(orderId);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    setRetryOverrideNeeded(false);
    setConfirmRefund(false);
    setRefundReason('');
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/instant-clarity/orders/${orderId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load order details');
      setDetail(data.order || null);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Failed to inspect order');
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setSelectedOrderId(null);
    setDetail(null);
    setDetailError(null);
    setRetryOverrideNeeded(false);
    setConfirmRefund(false);
    setRefundReason('');
  };

  const handleRecoverStale = async () => {
    setRecovering(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/instant-clarity/orders/recover-stale', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ limit: 25, autoEnqueue: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to recover stale leases');
      const recovered = Number(data.recoveredCount ?? data.requeued ?? 0);
      const refunded = Number(data.refundedCount ?? 0);
      setFeedback(
        `Stale lease recovery complete (${recovered} re-queued${refunded > 0 ? `, ${refunded} refunded` : ''}).`
      );
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Stale recovery failed');
    } finally {
      setRecovering(false);
    }
  };

  const handleRetry = async (override: boolean) => {
    if (!detail) return;
    setActionBusy('retry');
    setDetailError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/instant-clarity/orders/${detail.id}/retry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ override }),
      });
      const data = await res.json();
      if (res.status === 409 && data.code === 'RETRY_BLOCKED') {
        setRetryOverrideNeeded(true);
        setDetailError(data.error || 'Explicit override confirmation required.');
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Retry request failed');
      setFeedback(`Order ${detail.id.slice(0, 8)} queued for retry.`);
      setRetryOverrideNeeded(false);
      await Promise.all([loadOrders(), openDetail(detail.id)]);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Retry failed');
    } finally {
      setActionBusy(null);
    }
  };

  const handleRefund = async () => {
    if (!detail) return;
    setActionBusy('refund');
    setDetailError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/instant-clarity/orders/${detail.id}/refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reason: refundReason.trim() || 'Manual administrator refund',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Refund failed');
      setFeedback(
        `Refunded ${Number(data.creditsRefunded || 0).toLocaleString()} credits for order ${detail.id.slice(0, 8)}.`
      );
      setConfirmRefund(false);
      setRefundReason('');
      await Promise.all([loadOrders(), openDetail(detail.id)]);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Refund failed');
    } finally {
      setActionBusy(null);
    }
  };

  const summary = useMemo(() => {
    let totalCost = 0;
    let passed = 0;
    let autoCorrected = 0;
    let defects = 0;
    let refunded = 0;
    for (const o of orders) {
      if (typeof o.generation_cost_usd === 'number' && Number.isFinite(o.generation_cost_usd)) {
        totalCost += o.generation_cost_usd;
      }
      if (o.refunded_at) refunded += 1;
      if (o.verification_summary?.passed) passed += 1;
      if (o.verification_summary?.autoCorrected) autoCorrected += 1;
      if ((o.verification_summary?.remainingDefectsCount ?? 0) > 0) defects += 1;
    }
    return { totalCost, passed, autoCorrected, defects, refunded };
  }, [orders]);

  const selectedListItem = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-3">
          <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">Loaded Orders</div>
          <div className="mt-1 font-mono text-lg font-medium tabular-nums text-[#3D3830]">
            {orders.length}
          </div>
        </div>
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-3">
          <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#8B8275]">
            <DollarSign className="h-3 w-3" />
            Gen Cost (USD)
          </div>
          <div className="mt-1 font-mono text-lg font-medium tabular-nums text-[#3D3830]">
            {formatUsd(summary.totalCost)}
          </div>
        </div>
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-3">
          <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">Verified Clean</div>
          <div className="mt-1 font-mono text-lg font-medium tabular-nums text-[#2D6A4F]">
            {summary.passed}
          </div>
        </div>
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-3">
          <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">Auto-Corrected</div>
          <div className="mt-1 font-mono text-lg font-medium tabular-nums text-[#7A5E28]">
            {summary.autoCorrected}
          </div>
        </div>
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-3">
          <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">
            Defects / Refunded
          </div>
          <div className="mt-1 font-mono text-lg font-medium tabular-nums text-[#7A3E36]">
            {summary.defects} / {summary.refunded}
          </div>
        </div>
      </div>

      {/* Filter & Recovery Bar */}
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-44">
            <label className="block text-xs font-semibold text-[#3D3830]">Order Status</label>
            <p className="text-[11px] text-[#8B8275] mb-1">Filter queue lifecycle</p>
            <CustomSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={STATUS_OPTIONS}
              size="sm"
            />
          </div>
          <div className="w-44">
            <label className="block text-xs font-semibold text-[#3D3830]">PDF Status</label>
            <p className="text-[11px] text-[#8B8275] mb-1">Filter export rendering</p>
            <CustomSelect
              value={pdfStatusFilter}
              onChange={setPdfStatusFilter}
              options={PDF_STATUS_OPTIONS}
              size="sm"
            />
          </div>
          <div className="w-44">
            <label className="block text-xs font-semibold text-[#3D3830]">Order Type</label>
            <p className="text-[11px] text-[#8B8275] mb-1">Separate tests &amp; live</p>
            <CustomSelect
              value={includeTestsFilter}
              onChange={setIncludeTestsFilter}
              options={ORDER_SCOPE_OPTIONS}
              size="sm"
            />
          </div>
          <div className="w-56">
            <label className="block text-xs font-semibold text-[#3D3830]">Batch ID</label>
            <p className="text-[11px] text-[#8B8275] mb-1">Optional UUID filter</p>
            <input
              type="text"
              value={batchIdFilter}
              onChange={(e) => setBatchIdFilter(e.target.value)}
              placeholder="UUID filter..."
              className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-3 py-1.5 font-mono text-xs text-[#3D3830] focus:border-[#4A453D] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void openTestModal()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#B8965A]/45 bg-[#FBF6EB] px-3.5 py-2 text-xs font-medium text-[#5E4A24] hover:bg-[#F3E9D3] cursor-pointer"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Run Test Order
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadOrders()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7]/70 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            disabled={recovering}
            onClick={() => void handleRecoverStale()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
          >
            <Wrench className="h-3.5 w-3.5" />
            {recovering ? 'Recovering…' : 'Recover Stale Leases'}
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

      {/* Orders Table */}
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-[#8B8275]">Loading consultation orders…</div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#8B8275]">
            No orders match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#3D3830]/10 bg-[#F1ECE3]/55 text-[10px] uppercase tracking-wider text-[#8B8275]">
                  <th className="py-3 px-4 font-medium">Consultation & Profile</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-3 font-medium">PDF</th>
                  <th className="py-3 px-3 font-medium">Tries</th>
                  <th className="py-3 px-3 font-medium">Cost USD</th>
                  <th className="py-3 px-3 font-medium">Verification</th>
                  <th className="py-3 px-3 font-medium">Credits</th>
                  <th className="py-3 px-3 font-medium">Created</th>
                  <th className="py-3 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3D3830]/8">
                {orders.map((order) => {
                  const vs = order.verification_summary;
                  return (
                    <tr key={order.id} className="hover:bg-[#FAF7F2]/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 max-w-[260px]">
                          <span className="font-medium text-[#3D3830] truncate">
                            {order.product_name}
                          </span>
                          {order.is_test_order && (
                            <span className="shrink-0 inline-flex items-center rounded border border-[#B8965A]/45 bg-[#FBF6EB] px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-[#5E4A24]">
                              Test
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#8B8275] mt-0.5">
                          {order.profile_name}
                          {order.partner_profile_name
                            ? ` + ${order.partner_profile_name}`
                            : ''}
                          {order.batch_id ? ` · Batch ${order.batch_id.slice(0, 6)}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {(() => {
                          const displayState = order.lifecycle_state || order.status;
                          return (
                            <>
                              <span
                                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium capitalize ${statusChipClasses(
                                  displayState
                                )}`}
                              >
                                {displayState}
                              </span>
                              {order.recovery_hold && (
                                <div
                                  className="mt-1 text-[10px] font-semibold text-[#5E4A24]"
                                  title={order.recovery_hold_reason || 'Operator recovery hold'}
                                >
                                  Recovery Hold
                                </div>
                              )}
                              {order.is_stale && !order.recovery_hold && (
                                <div
                                  className="mt-1 text-[10px] font-medium text-[#7A3E36]"
                                  title={order.stale_reason || 'Lease or progress stale'}
                                >
                                  Stale lease
                                </div>
                              )}
                              {order.refunded_at && displayState !== 'refunded' && (
                                <div className="mt-1 text-[10px] font-medium text-[#7A3E36]">
                                  Refunded
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium capitalize ${statusChipClasses(
                            order.pdf_status
                          )}`}
                        >
                          {order.pdf_status}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-[#5C5449]">
                        {order.attempt_count}/{order.max_attempts}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-[#3D3830]">
                        {order.cost_display_state === 'not_recorded' || order.generation_cost_usd === null ? (
                          <span className="font-sans text-[11px] text-[#8B8275]">Not recorded</span>
                        ) : (
                          <div>
                            <span>{formatUsd(order.generation_cost_usd)}</span>
                            <div className="font-sans text-[10px] text-[#8B8275]">
                              {order.cost_display_state === 'partial' || order.cost_is_partial
                                ? 'Partial'
                                : 'Final'}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {!vs ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#8B8275]">
                            <Clock className="h-3 w-3" />
                            Pending
                          </span>
                        ) : vs.remainingDefectsCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7A3E36]">
                            <AlertTriangle className="h-3 w-3" />
                            {vs.remainingDefectsCount} defect{vs.remainingDefectsCount === 1 ? '' : 's'}
                          </span>
                        ) : vs.autoCorrected ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7A5E28]">
                            <ShieldCheck className="h-3 w-3" />
                            Auto-corrected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2D6A4F]">
                            <CheckCircle2 className="h-3 w-3" />
                            Passed
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-[#5C5449]">
                        {order.credits_charged.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-[11px] text-[#8B8275] whitespace-nowrap">
                        {formatDateTime(order.created_at)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectOrderId(order.id)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#4A453D] px-3 py-1 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                            title="Open full execution trace & prompt inspector"
                          >
                            <FileCode2 className="h-3 w-3" />
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => void openDetail(order.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
                            title="Order diagnostics, retry, and refund controls"
                          >
                            <Eye className="h-3 w-3" />
                            Controls
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspection Modal */}
      {selectedOrderId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D3830]/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Inspect Consultation Order"
        >
          <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-3xl border border-[#3D3830]/15 bg-[#FAF7F2] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#3D3830]/10 bg-[#FDFBF7]">
              <div className="min-w-0">
                <h3 className="font-cc-display text-xl font-medium text-[#3D3830] truncate">
                  {selectedListItem?.product_name || 'Order Diagnostics'}
                </h3>
                <p className="font-mono text-[11px] text-[#8B8275] mt-0.5 truncate">
                  Order {selectedOrderId}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedOrderId;
                    closeDetail();
                    setInspectOrderId(id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  Inspect
                </button>
                <button
                  type="button"
                  onClick={closeDetail}
                  className="rounded-full p-2 text-[#5C5449] hover:bg-[#EAE3D7] cursor-pointer"
                  aria-label="Close inspection dialog"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {detailError && (
                <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
                  {detailError}
                </div>
              )}

              {detailLoading ? (
                <div className="py-10 text-center text-xs text-[#8B8275]">
                  Loading order diagnostics…
                </div>
              ) : detail ? (
                <>
                  {/* Metadata Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                        Status
                      </div>
                      <div className="mt-1 text-xs font-semibold capitalize text-[#3D3830]">
                        {detail.status}
                        {detail.refunded_at ? ' (Refunded)' : ''}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                        PDF State
                      </div>
                      <div className="mt-1 text-xs font-semibold capitalize text-[#3D3830]">
                        {detail.pdf_status}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                        Cost USD
                      </div>
                      <div className="mt-1 font-mono text-xs font-semibold tabular-nums text-[#3D3830]">
                        {formatUsd(detail.generation_cost_usd)}
                        {detail.generation_cost_usd !== null && (
                          <span className="ml-1.5 font-sans text-[10px] font-normal text-[#8B8275]">
                            ({detail.cost_display_state === 'partial' || detail.cost_is_partial ? 'Partial' : 'Final'})
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                      <div className="text-[10px] uppercase tracking-wider text-[#8B8275]">
                        Credits
                      </div>
                      <div className="mt-1 font-mono text-xs font-semibold tabular-nums text-[#3D3830]">
                        {Number(detail.credits_charged || 0).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Lease & Heartbeat */}
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 space-y-1.5 text-xs">
                    <div className="font-semibold text-[#3D3830]">Lease & Runtime</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-[#5C5449]">
                      <div>
                        <span className="text-[#8B8275]">Owner:</span>{' '}
                        <span className="font-mono">{detail.lease_owner || 'none'}</span>
                      </div>
                      <div>
                        <span className="text-[#8B8275]">Expires:</span>{' '}
                        <span>{formatDateTime(detail.lease_expires_at)}</span>
                      </div>
                      <div>
                        <span className="text-[#8B8275]">Heartbeat:</span>{' '}
                        <span>{formatDateTime(detail.last_heartbeat_at)}</span>
                      </div>
                    </div>
                    {detail.error_message && (
                      <div className="mt-2 rounded-xl bg-[#7A3E36]/8 border border-[#7A3E36]/20 px-3 py-2 text-[11px] text-[#7A3E36]">
                        {detail.error_message}
                      </div>
                    )}
                  </div>

                  {/* Custom Question & Scope Acceptance */}
                  {detail.custom_question_text && (
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 text-xs space-y-1">
                      <div className="font-semibold text-[#3D3830]">Custom Consultation Question</div>
                      <p className="text-[#5C5449]">{detail.custom_question_text}</p>
                      <div className="text-[11px] text-[#8B8275]">
                        Scope accepted:{' '}
                        {detail.custom_scope_accepted_at
                          ? formatDateTime(detail.custom_scope_accepted_at)
                          : 'Not recorded'}
                      </div>
                    </div>
                  )}

                  {/* Tokens */}
                  {detail.generation_tokens_json && (
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 text-xs">
                      <div className="font-semibold text-[#3D3830] mb-2">Token Usage</div>
                      <div className="flex flex-wrap gap-4 font-mono text-[11px] text-[#5C5449]">
                        {Object.entries(detail.generation_tokens_json).map(([k, v]) => (
                          <div key={k}>
                            <span className="text-[#8B8275]">{k}:</span>{' '}
                            <span className="text-[#3D3830] tabular-nums">{String(v ?? '—')}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Verification Trace */}
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 text-xs space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-[#3D3830]">
                        Verification & AutoCorrect Trace
                      </div>
                      {detail.verification_json ? (
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                            detail.verification_json.passed
                              ? 'bg-[#2D6A4F]/10 text-[#2D6A4F] border-[#2D6A4F]/20'
                              : 'bg-[#7A3E36]/10 text-[#7A3E36] border-[#7A3E36]/20'
                          }`}
                        >
                          {detail.verification_json.passed ? 'Passed' : 'Failed'}
                          {detail.verification_json.autoCorrected ? ' · Auto-corrected' : ''}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#8B8275]">Not yet verified</span>
                      )}
                    </div>

                    {detail.verification_json && (
                      <div className="space-y-2.5 text-[11px]">
                        {Array.isArray(detail.verification_json.checksRun) &&
                          detail.verification_json.checksRun.length > 0 && (
                            <div className="text-[#5C5449]">
                              <span className="text-[#8B8275]">Checks run:</span>{' '}
                              {detail.verification_json.checksRun.join(', ')}
                            </div>
                          )}
                        {Array.isArray(detail.verification_json.deliverablesCovered) && (
                          <div className="text-[#5C5449]">
                            <span className="text-[#8B8275]">Deliverables covered:</span>{' '}
                            {detail.verification_json.deliverablesCovered.length > 0
                              ? detail.verification_json.deliverablesCovered.join(', ')
                              : 'None'}
                          </div>
                        )}
                        {Array.isArray(detail.verification_json.deliverablesMissing) &&
                          detail.verification_json.deliverablesMissing.length > 0 && (
                            <div className="text-[#7A3E36]">
                              <span className="font-medium">Deliverables missing:</span>{' '}
                              {detail.verification_json.deliverablesMissing.join(', ')}
                            </div>
                          )}
                        {Array.isArray(detail.verification_json.defectsFound) &&
                          detail.verification_json.defectsFound.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="font-medium text-[#3D3830]">Defects detected:</div>
                              {detail.verification_json.defectsFound.map((def, i) => (
                                <div
                                  key={`${def.code}-${i}`}
                                  className="rounded-xl border border-[#B8965A]/30 bg-[#F5EFE3]/60 px-3 py-2 text-[#5C5449]"
                                >
                                  <span className="font-mono font-semibold text-[#7A5E28]">
                                    [{def.code}]
                                  </span>{' '}
                                  <span>{def.message}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        {Array.isArray(detail.verification_json.remainingDefects) &&
                          detail.verification_json.remainingDefects.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="font-medium text-[#7A3E36]">
                                Remaining defects after AutoCorrect:
                              </div>
                              {detail.verification_json.remainingDefects.map((def, i) => (
                                <div
                                  key={`${def.code}-${i}`}
                                  className="rounded-xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-3 py-2 text-[#7A3E36]"
                                >
                                  <span className="font-mono font-semibold">[{def.code}]</span>{' '}
                                  <span>{def.message}</span>
                                </div>
                              ))}
                            </div>
                          )}
                      </div>
                    )}
                  </div>

                  {/* Step Metadata */}
                  {Array.isArray(detail.step_metadata) && detail.step_metadata.length > 0 && (
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 text-xs space-y-2">
                      <div className="font-semibold text-[#3D3830]">Synthesis Passes Completed</div>
                      <div className="divide-y divide-[#3D3830]/8">
                        {detail.step_metadata.map((step) => (
                          <div
                            key={step.stepNumber}
                            className="flex items-center justify-between gap-3 py-1.5 text-[11px]"
                          >
                            <span className="text-[#3D3830]">
                              <span className="font-mono text-[#8B7355] mr-1.5">
                                Pass {step.stepNumber}
                              </span>
                              {step.title}
                            </span>
                            <span className="font-mono text-[#8B8275] tabular-nums">
                              {step.charLength.toLocaleString()} chars ·{' '}
                              {formatDateTime(step.completedAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Admin Recovery Actions */}
                  <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-[#3D3830]">Safe Retry</div>
                        <p className="text-[11px] text-[#8B8275]">
                          Re-queues execution and clears stale leases. Completed or refunded orders require explicit override.
                        </p>
                      </div>
                      {retryOverrideNeeded ? (
                        <button
                          type="button"
                          disabled={actionBusy !== null}
                          onClick={() => void handleRetry(true)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#7A3E36] px-4 py-2 text-xs font-medium text-[#FAF7F2] disabled:opacity-50 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {actionBusy === 'retry' ? 'Queuing…' : 'Confirm Override Retry'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={actionBusy !== null}
                          onClick={() => void handleRetry(false)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {actionBusy === 'retry' ? 'Queuing…' : 'Retry Order'}
                        </button>
                      )}
                    </div>

                    <div className="border-t border-[#3D3830]/10 pt-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-[#3D3830]">Manual Refund</div>
                          <p className="text-[11px] text-[#8B8275]">
                            {detail.is_test_order
                              ? 'Credit-free Admin test order — excluded from revenue analytics and refunds.'
                              : (
                                <>
                                  Atomic idempotent refund guarded by <code>refunded_at IS NULL</code>.
                                </>
                              )}
                          </p>
                        </div>
                        {detail.refunded_at && (
                          <span className="text-[11px] font-medium text-[#7A3E36]">
                            Already refunded {formatDateTime(detail.refunded_at)}
                          </span>
                        )}
                      </div>

                      {!detail.refunded_at && !detail.is_test_order && (
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={refundReason}
                            onChange={(e) => setRefundReason(e.target.value)}
                            placeholder="Reason for manual refund (e.g. incomplete analysis)"
                            className="flex-1 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830]"
                          />
                          {confirmRefund ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={actionBusy !== null}
                                onClick={() => void handleRefund()}
                                className="rounded-full bg-[#7A3E36] px-4 py-2 text-xs font-medium text-[#FAF7F2] disabled:opacity-50 cursor-pointer"
                              >
                                {actionBusy === 'refund'
                                  ? 'Refunding…'
                                  : `Refund ${Number(detail.credits_charged || 0).toLocaleString()} cr`}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRefund(false)}
                                className="rounded-full border border-[#3D3830]/15 px-3 py-2 text-xs text-[#5C5449] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRefund(true)}
                              className="rounded-full border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-4 py-2 text-xs font-medium text-[#7A3E36] hover:bg-[#7A3E36]/15 cursor-pointer"
                            >
                              Issue Refund
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Admin Credit-Free Test Order Modal */}
      {testModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#25221E]/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Run credit-free Admin test consultation"
        >
          <div className="w-full max-w-lg rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
                  Run Credit-Free Test Order
                </h3>
                <p className="text-xs text-[#8B8275] mt-0.5">
                  Executes the exact production pipeline and records real token/cost telemetry with 0 credits charged. Excluded from commercial analytics.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTestModalOpen(false)}
                aria-label="Close test modal"
                className="h-8 w-8 rounded-full inline-flex items-center justify-center text-[#8B8275] hover:bg-[#3D3830]/8 hover:text-[#3D3830] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {testMetaLoading ? (
              <div className="py-6 text-center text-xs text-[#8B8275]">
                Loading products and admin profiles…
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[#3D3830] mb-1">
                    Consultation product
                  </label>
                  <CustomSelect
                    value={testProductId}
                    onChange={(val) => {
                      setTestProductId(val);
                      setTestError(null);
                    }}
                    searchable
                    options={testProducts.map((p) => ({
                      value: p.id,
                      label: p.is_active === false ? `${p.name} (Inactive)` : p.name,
                    }))}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#3D3830] mb-1">
                      Primary profile
                    </label>
                    <CustomSelect
                      value={testProfileId}
                      onChange={setTestProfileId}
                      searchable={testProfiles.length > 5}
                      options={testProfiles.map((p) => ({
                        value: p.id,
                        label: p.is_default ? `${p.name} (You)` : p.name,
                      }))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D3830] mb-1">
                      Tradition
                    </label>
                    <CustomSelect
                      value={testMode}
                      onChange={(v) => setTestMode(v === 'western' ? 'western' : 'vedic')}
                      options={[
                        { value: 'vedic', label: 'Vedic · Lahiri' },
                        { value: 'western', label: 'Western · Tropical' },
                      ]}
                    />
                  </div>
                </div>

                {testProducts.find((p) => p.id === testProductId)?.requires_synastry && (
                  <div>
                    <label className="block text-xs font-medium text-[#3D3830] mb-1">
                      Partner profile (required for dual-chart)
                    </label>
                    <CustomSelect
                      value={testPartnerProfileId}
                      onChange={setTestPartnerProfileId}
                      searchable={testProfiles.length > 5}
                      options={[
                        { value: '', label: 'Select partner profile…' },
                        ...testProfiles.map((p) => ({
                          value: p.id,
                          label: p.is_default ? `${p.name} (You)` : p.name,
                        })),
                      ]}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#3D3830] mb-1">
                    Optional test context / questions
                  </label>
                  <textarea
                    rows={2}
                    value={testQuestions}
                    onChange={(e) => setTestQuestions(e.target.value)}
                    placeholder="Optional scenario notes passed into the consultation…"
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] focus:border-[#4A453D] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {testError && (
              <div className="rounded-xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-3 py-2 text-xs text-[#7A3E36]">
                {testError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setTestModalOpen(false)}
                className="rounded-full border border-[#3D3830]/15 px-4 py-2 text-xs font-medium text-[#5C5449] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={testSubmitting || testMetaLoading || testProducts.length === 0 || testProfiles.length === 0}
                onClick={() => void handleRunTestOrder()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
              >
                <FlaskConical className="h-3.5 w-3.5" />
                {testSubmitting ? 'Queuing…' : 'Queue Test Order (0 cr)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Forensic Reports Inspector Modal */}
      {inspectOrderId && (
        <ReportOrderInspectorView
          orderId={inspectOrderId}
          orderSummary={orders.find((o) => o.id === inspectOrderId) || null}
          getAccessToken={getAccessToken}
          onClose={() => setInspectOrderId(null)}
          onOpenLegacyDiagnostics={(id) => {
            setInspectOrderId(null);
            void openDetail(id);
          }}
        />
      )}
    </div>
  );
};

export default OrdersDiagnosticsTab;
