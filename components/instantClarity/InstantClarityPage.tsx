import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../app/AuthContext';
import { SegmentedControl, SurfaceCard } from '../app/ui/primitives';
import UniversalConsultationForm from './UniversalConsultationForm';
import ChatConsultantsPanel from './ChatConsultantsPanel';
import type { UserOrderLightDTO } from './types';
import ConsultationRefBadge from './ConsultationRefBadge';
import { formatFixedUsd } from '../../lib/currency';
import {
  buildCustomerLifecycleView,
  resolveConsultationRef,
  type CustomerLifecycleView,
} from '../../lib/instantClarityLifecycle';

type PrimaryTab = 'ask' | 'packages' | 'chat' | 'history';
type JourneyTab = 'ask' | 'packages' | 'chat';

function getOrderLifecycle(order: UserOrderLightDTO): CustomerLifecycleView {
  if (order.customerLifecycle) return order.customerLifecycle;
  return buildCustomerLifecycleView({
    status: order.status,
    stage_key: order.stage_key,
    progress_step: order.progress_step,
    recovery_hold: order.recovery_hold === true,
    dispatched_at: order.dispatched_at,
    dispatch_state: order.dispatch_state,
    lease_expires_at: order.lease_expires_at,
    has_active_lease: order.has_active_lease,
    last_heartbeat_at: order.last_heartbeat_at,
    last_progress_at: order.last_progress_at,
    attempt_count: order.attempt_count,
    max_attempts: order.max_attempts,
    refunded_at: order.refunded_at,
    cancelled_at: order.cancelled_at,
    refund_request_status: order.refund_request_status,
    queued_at: order.queued_at,
    created_at: order.created_at,
  });
}

function isOrderUnderway(order: UserOrderLightDTO): boolean {
  const view = getOrderLifecycle(order);
  return view.isActivelyRunning || view.phase === 'awaiting_processing' || view.phase === 'confirmed' || view.phase === 'recovery_pending';
}

function formatOrderStatusLabel(order: UserOrderLightDTO): string {
  return getOrderLifecycle(order).shortLabel;
}

function formatPdfStatusLabel(pdfStatus: string | null | undefined): string {
  switch (pdfStatus) {
    case 'ready':
      return 'PDF ready';
    case 'generating':
      return 'Preparing PDF';
    case 'failed':
      return 'PDF retry available';
    default:
      return 'Web edition first';
  }
}

const InstantClarityPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { session, isPreviewMode, getAccessToken } = useAuth();
  const isAuthenticated = Boolean(session && !isPreviewMode);

  const tabParam = searchParams.get('tab');
  const initialTopicSlug = searchParams.get('topic');
  const initialProductSlug = searchParams.get('product');

  const [activeTab, setActiveTab] = useState<PrimaryTab>(() => {
    if (tabParam === 'chat') return 'chat';
    if (tabParam === 'history' && isAuthenticated) return 'history';
    if (tabParam === 'packages' || initialTopicSlug || initialProductSlug) return 'packages';
    return 'ask';
  });

  useEffect(() => {
    if (tabParam === 'chat') {
      setActiveTab('chat');
    } else if (tabParam === 'packages') {
      setActiveTab('packages');
    } else if (tabParam === 'history' && isAuthenticated) {
      setActiveTab('history');
    } else if (tabParam === 'ask') {
      setActiveTab('ask');
    }
  }, [tabParam, isAuthenticated]);

  const [orders, setOrders] = useState<UserOrderLightDTO[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const hasLoadedOrdersRef = useRef(false);

  const fetchMyOrders = useCallback(
    async (silent = false) => {
      if (!isAuthenticated) return;
      if (!silent && !hasLoadedOrdersRef.current) {
        setOrdersLoading(true);
      }
      if (!silent) {
        setOrdersError(null);
      }
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch('/api/instant-clarity/my-orders?limit=50', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not load your analyses.');
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        hasLoadedOrdersRef.current = true;
      } catch (err) {
        if (!silent) {
          setOrdersError(err instanceof Error ? err.message : 'Unable to load your analyses.');
        }
      } finally {
        if (!silent) {
          setOrdersLoading(false);
        }
      }
    },
    [isAuthenticated, getAccessToken]
  );

  // Fetch lightweight order list on mount when signed in (powers active count badge + banner)
  useEffect(() => {
    if (!isAuthenticated) {
      setOrders([]);
      hasLoadedOrdersRef.current = false;
      return;
    }
    void fetchMyOrders(activeTab !== 'history');
  }, [isAuthenticated, activeTab, fetchMyOrders]);

  const activeOrders = useMemo(
    () => orders.filter((ord) => isOrderUnderway(ord)),
    [orders]
  );
  const attentionOrders = useMemo(
    () => orders.filter((ord) => getOrderLifecycle(ord).phase === 'interrupted_or_stalled'),
    [orders]
  );

  // Lightweight background polling only while at least one consultation is underway & tab is visible
  useEffect(() => {
    if (!isAuthenticated || activeOrders.length === 0) return;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      void fetchMyOrders(true);
    }, 12_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchMyOrders(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isAuthenticated, activeOrders.length, fetchMyOrders]);

  const handleSelectTab = useCallback(
    (nextTab: PrimaryTab) => {
      setActiveTab(nextTab);
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextTab === 'ask') {
            next.delete('tab');
            next.delete('topic');
            next.delete('product');
          } else {
            next.set('tab', nextTab);
            if (nextTab !== 'packages') {
              next.delete('topic');
              next.delete('product');
            }
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const handleSelectionChange = useCallback(
    (topicSlug: string | null, productSlug: string | null) => {
      if (activeTab !== 'packages') return;
      setSearchParams(
        (prev) => {
          const prevTopic = prev.get('topic') || null;
          const prevProduct = prev.get('product') || null;
          if (prevTopic === (topicSlug || null) && prevProduct === (productSlug || null)) {
            return prev;
          }
          const next = new URLSearchParams(prev);
          next.set('tab', 'packages');
          if (topicSlug) next.set('topic', topicSlug);
          else next.delete('topic');
          if (productSlug) next.set('product', productSlug);
          else next.delete('product');
          return next;
        },
        { replace: true }
      );
    },
    [activeTab, setSearchParams]
  );

  const primaryActiveOrder = activeOrders[0] || null;
  const primaryActiveView = primaryActiveOrder ? getOrderLifecycle(primaryActiveOrder) : null;
  const primaryAttentionOrder = attentionOrders[0] || null;

  return (
    <div className="w-full max-w-[760px] mx-auto space-y-4 sm:space-y-5 min-w-0">
      {/* Header with prominent elevated Your Analyses button & Aged Brass active badge */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-cc-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#3D3830] [text-wrap:balance] min-w-0">
          Instant Clarity
        </h1>

        {isAuthenticated && (
          <button
            type="button"
            onClick={() => handleSelectTab(activeTab === 'history' ? 'ask' : 'history')}
            aria-pressed={activeTab === 'history'}
            className={`min-h-[42px] inline-flex items-center gap-2 rounded-[12px] border px-3 sm:px-3.5 text-[12.5px] sm:text-[13px] font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer cc-focus-ring ${
              activeTab === 'history'
                ? 'border-[#8B7355]/55 bg-[#F7F1E5] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_3px_rgba(61,56,48,0.08)]'
                : 'border-[rgba(61,56,48,0.16)] bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(61,56,48,0.06)] hover:border-[rgba(61,56,48,0.28)] hover:bg-[#FDFBF7]'
            }`}
          >
            <BookOpen className="h-4 w-4 text-[#8B7355] shrink-0" aria-hidden="true" />
            <span>{activeTab === 'history' ? 'Back to consultation' : 'Your Analyses'}</span>
            {activeOrders.length + attentionOrders.length > 0 && activeTab !== 'history' && (
              <span
                aria-label={`${activeOrders.length + attentionOrders.length} open consultation${activeOrders.length + attentionOrders.length === 1 ? '' : 's'}`}
                className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#B8965A] px-1.5 text-[11px] font-bold tabular-nums text-[#25221E]"
              >
                {activeOrders.length + attentionOrders.length}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Layered Phase 04 segmented 3-tab bar — Ask Question | Packages | Chat */}
      {activeTab !== 'history' && (
        <SegmentedControl<JourneyTab>
          value={activeTab}
          onChange={(nextVal) => handleSelectTab(nextVal)}
          ariaLabel="Consultation journey"
          fullWidth
          size="md"
          options={[
            { value: 'ask', label: 'Ask Question' },
            { value: 'packages', label: 'Packages' },
            { value: 'chat', label: 'Chat' },
          ]}
        />
      )}

      {/* Subtle active / paused consultation banner directly beneath tabs */}
      {isAuthenticated && activeTab !== 'history' && primaryActiveOrder && primaryActiveView && (
        <Link
          to={`/app/reports/${primaryActiveOrder.id}`}
          className="group flex items-center justify-between gap-3 rounded-[16px] border border-[rgba(184,150,90,0.34)] bg-[linear-gradient(155deg,#F7F1E5_0%,#EFE4CF_100%)] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_2px_6px_-2px_rgba(61,56,48,0.08)] hover:border-[#B8965A]/65 transition-all cc-focus-ring"
        >
          <div className="flex items-center gap-3 min-w-0">
            {primaryActiveView.showIndeterminateAnimation ? (
              <Loader2
                className="h-4 w-4 animate-spin text-[#B8965A] shrink-0 motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <Clock className="h-4 w-4 text-[#8B7355] shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-[#3D3830] leading-tight">
                {activeOrders.length > 1
                  ? `${activeOrders.length} consultations in progress`
                  : primaryActiveView.isActivelyRunning
                    ? 'Your consultation is underway'
                    : primaryActiveView.label}
              </p>
              <p className="text-xs text-[#5C5449] truncate mt-0.5">
                {primaryActiveOrder.product_name || 'Instant Clarity Analysis'}
                <span aria-hidden="true"> · </span>
                <span className="font-mono">{resolveConsultationRef(primaryActiveOrder)}</span>
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#3D3830] shrink-0 whitespace-nowrap">
            <span>{primaryActiveView.isActivelyRunning ? 'View progress' : 'View details'}</span>
            <ChevronRight
              className="h-4 w-4 text-[#8B7355] transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </Link>
      )}

      {isAuthenticated && activeTab !== 'history' && !primaryActiveOrder && primaryAttentionOrder && (
        <Link
          to={`/app/reports/${primaryAttentionOrder.id}`}
          className="group flex items-center justify-between gap-3 rounded-[16px] border border-[#7A3E36]/25 bg-[#7A3E36]/6 px-4 py-3 hover:border-[#7A3E36]/45 transition-all cc-focus-ring"
        >
          <div className="flex items-center gap-3 min-w-0">
            <AlertCircle className="h-4 w-4 text-[#7A3E36] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-[#3D3830] leading-tight">
                {attentionOrders.length > 1
                  ? `${attentionOrders.length} consultations paused — review options`
                  : 'Consultation paused — review options'}
              </p>
              <p className="text-xs text-[#5C5449] truncate mt-0.5">
                {primaryAttentionOrder.product_name || 'Instant Clarity Analysis'}
                <span aria-hidden="true"> · </span>
                <span className="font-mono">{resolveConsultationRef(primaryAttentionOrder)}</span>
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#7A3E36] shrink-0 whitespace-nowrap">
            <span>Review</span>
            <ChevronRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </Link>
      )}

      {/* Active View — Identical outer width across Ask Question, Packages, Chat, and Your Analyses */}
      {activeTab === 'ask' || activeTab === 'packages' ? (
        <UniversalConsultationForm
          activeMode={activeTab === 'packages' ? 'package' : 'custom'}
          onModeChange={(nextMode) =>
            handleSelectTab(nextMode === 'package' ? 'packages' : 'ask')
          }
          hideModeSwitcher
          initialTopicSlug={initialTopicSlug}
          initialProductSlug={initialProductSlug}
          fallbackToPreviewSamples
          onSelectionChange={handleSelectionChange}
        />
      ) : activeTab === 'chat' ? (
        <ChatConsultantsPanel />
      ) : (
        <section className="space-y-4" aria-label="Your saved analyses">
          {ordersLoading ? (
            <SurfaceCard level="elevated" radius="2xl" padding="lg" className="text-center space-y-2 py-12">
              <Loader2 className="h-5 w-5 animate-spin text-[#B8965A] mx-auto" />
              <p className="text-xs text-[#6E665B]">Loading your saved analyses…</p>
            </SurfaceCard>
          ) : ordersError ? (
            <div className="rounded-[16px] border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
              {ordersError}
            </div>
          ) : orders.length === 0 ? (
            <SurfaceCard level="elevated" radius="2xl" padding="lg" className="text-center space-y-3 py-10">
              <FileText className="h-6 w-6 text-[#6E665B] mx-auto" />
              <p className="font-cc-display text-xl font-bold text-[#3D3830]">No analyses yet</p>
              <p className="text-xs text-[#5C5449]">
                Ask a question or pick a curated package to generate your first consultation.
              </p>
              <button
                type="button"
                onClick={() => handleSelectTab('ask')}
                className="min-h-[44px] rounded-[12px] bg-[#4A453D] px-5 text-xs font-bold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer cc-focus-ring"
              >
                Ask a question
              </button>
            </SurfaceCard>
          ) : (
            <SurfaceCard
              level="elevated"
              radius="2xl"
              padding="none"
              className="overflow-hidden divide-y divide-[rgba(61,56,48,0.08)]"
            >
              {orders.map((order) => {
                const view = getOrderLifecycle(order);
                const isReady = view.phase === 'completed';
                const isWarning =
                  view.phase === 'failed' || view.phase === 'interrupted_or_stalled';
                const isCancelledOrRefunded =
                  view.phase === 'cancelled' || view.phase === 'refunded';
                const showSpin = view.showIndeterminateAnimation;
                const refCode = resolveConsultationRef(order);
                return (
                  <Link
                    key={order.id}
                    to={`/app/reports/${order.id}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 hover:bg-[#FAF7F2] transition-colors cc-focus-ring"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        {isReady ? (
                          <CheckCircle2 className="h-4 w-4 text-[#2D6A4F] shrink-0" />
                        ) : isWarning ? (
                          <AlertCircle className="h-4 w-4 text-[#7A3E36] shrink-0" />
                        ) : showSpin ? (
                          <Loader2 className="h-4 w-4 text-[#B8965A] animate-spin shrink-0 motion-reduce:animate-none" />
                        ) : (
                          <Clock className="h-4 w-4 text-[#8B7355] shrink-0" />
                        )}
                        <span className="text-sm font-bold text-[#3D3830] truncate">
                          {order.product_name || 'Instant Clarity Analysis'}
                        </span>
                        <ConsultationRefBadge reference={refCode} variant="subtle" compact />
                      </div>
                      <p className="text-xs text-[#6E665B] break-words">
                        <span>{order.profile_name || 'Profile'}</span>
                        {order.partner_profile_name && (
                          <span> + {order.partner_profile_name}</span>
                        )}
                        <span aria-hidden="true"> · </span>
                        <span
                          className={
                            isWarning
                              ? 'font-semibold text-[#7A3E36]'
                              : view.isActivelyRunning
                                ? 'font-semibold text-[#8B7355]'
                                : isCancelledOrRefunded
                                  ? 'font-medium text-[#6E665B]'
                                  : undefined
                          }
                        >
                          {formatOrderStatusLabel(order)}
                        </span>
                        {isReady && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{formatPdfStatusLabel(order.pdf_status)}</span>
                          </>
                        )}
                        {order.batch_id && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono text-[#6E665B]">
                              Group {order.batch_id.slice(0, 8).toUpperCase()}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">
                          {formatFixedUsd(order.credits_charged || 0)}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>
                          {new Date(order.created_at).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </p>
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#3D3830] shrink-0">
                      <span>
                        {isReady
                          ? 'Open'
                          : isCancelledOrRefunded || isWarning
                            ? 'View details'
                            : 'View progress'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                );
              })}
            </SurfaceCard>
          )}
        </section>
      )}
    </div>
  );
};

export default InstantClarityPage;
