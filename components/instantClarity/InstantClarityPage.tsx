import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Clock, FileText, Loader2 } from 'lucide-react';
import { useAuth } from '../app/AuthContext';
import UniversalConsultationForm from './UniversalConsultationForm';
import ChatConsultantsPanel from './ChatConsultantsPanel';
import type { UserOrderLightDTO } from './types';
import { formatFixedUsd } from '../../lib/currency';

type PrimaryTab = 'ask' | 'packages' | 'chat' | 'history';

function formatOrderStatusLabel(status: string): string {
  switch (status) {
    case 'completed':
      return 'Ready';
    case 'processing':
      return 'Preparing';
    case 'generating_pdf':
      return 'Finalising';
    case 'queued':
      return 'Queued';
    case 'failed':
      return 'Refunded / Failed';
    default:
      return status;
  }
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

  const fetchMyOrders = useCallback(async () => {
    if (!isAuthenticated) return;
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/instant-clarity/my-orders?limit=50', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load your analyses.');
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Unable to load your analyses.');
    } finally {
      setOrdersLoading(false);
    }
  }, [isAuthenticated, getAccessToken]);

  useEffect(() => {
    if (isAuthenticated && activeTab === 'history') {
      void fetchMyOrders();
    }
  }, [isAuthenticated, activeTab, fetchMyOrders]);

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

  return (
    <div className="w-full max-w-[760px] mx-auto space-y-5">
      {/* Header with quiet secondary Your Analyses link for signed-in users */}
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="font-cc-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#3D3830] [text-wrap:balance]">
          Instant Clarity
        </h1>

        {isAuthenticated && (
          <button
            type="button"
            onClick={() => handleSelectTab(activeTab === 'history' ? 'ask' : 'history')}
            className={`text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
              activeTab === 'history'
                ? 'text-[#3D3830] underline underline-offset-4'
                : 'text-[#6E6559] hover:text-[#3D3830]'
            }`}
          >
            {activeTab === 'history' ? 'Back to consultation' : 'Your Analyses'}
          </button>
        )}
      </div>

      {/* Primary navigation — Ask Question | Packages | Chat (consistent full width) */}
      <div
        role="tablist"
        aria-label="Consultation journey"
        className="w-full grid grid-cols-3 gap-1 rounded-[15px] bg-[#EAE3D7]/80 border border-[#3D3830]/12 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ask'}
          onClick={() => handleSelectTab('ask')}
          className={`min-h-[44px] rounded-[11px] px-2 sm:px-4 text-[13.5px] sm:text-[14px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'ask'
              ? 'bg-[#4A453D] text-[#FAF7F2]'
              : 'text-[#5C5449] hover:text-[#3D3830]'
          }`}
        >
          Ask Question
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'packages'}
          onClick={() => handleSelectTab('packages')}
          className={`min-h-[44px] rounded-[11px] px-2 sm:px-4 text-[13.5px] sm:text-[14px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'packages'
              ? 'bg-[#4A453D] text-[#FAF7F2]'
              : 'text-[#5C5449] hover:text-[#3D3830]'
          }`}
        >
          Packages
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'chat'}
          onClick={() => handleSelectTab('chat')}
          className={`min-h-[44px] rounded-[11px] px-2 sm:px-4 text-[13.5px] sm:text-[14px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'chat'
              ? 'bg-[#4A453D] text-[#FAF7F2]'
              : 'text-[#5C5449] hover:text-[#3D3830]'
          }`}
        >
          Chat
        </button>
      </div>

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
            <div className="rounded-[24px] border border-[#3D3830]/12 bg-[#FDFBF7] p-12 text-center space-y-2">
              <Loader2 className="h-5 w-5 animate-spin text-[#B8965A] mx-auto" />
              <p className="text-xs text-[#8B8275]">Loading your saved analyses…</p>
            </div>
          ) : ordersError ? (
            <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
              {ordersError}
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-[24px] border border-[#3D3830]/12 bg-[#FDFBF7] p-10 text-center space-y-3">
              <FileText className="h-6 w-6 text-[#8B8275] mx-auto" />
              <p className="font-cc-display text-xl text-[#3D3830]">No analyses yet</p>
              <p className="text-xs text-[#5C5449]">
                Ask a question or pick a curated package to generate your first consultation.
              </p>
              <button
                type="button"
                onClick={() => handleSelectTab('ask')}
                className="min-h-[42px] rounded-xl bg-[#4A453D] px-5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
              >
                Ask a question
              </button>
            </div>
          ) : (
            <div className="rounded-[24px] border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden divide-y divide-[#3D3830]/8">
              {orders.map((order) => {
                const isReady = order.status === 'completed';
                const isFailed = order.status === 'failed';
                return (
                  <Link
                    key={order.id}
                    to={`/app/reports/${order.id}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 hover:bg-[#FAF7F2] transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        {isReady ? (
                          <CheckCircle2 className="h-4 w-4 text-[#2D6A4F] shrink-0" />
                        ) : isFailed ? (
                          <AlertCircle className="h-4 w-4 text-[#7A3E36] shrink-0" />
                        ) : (
                          <Clock className="h-4 w-4 text-[#9A7C44] shrink-0" />
                        )}
                        <span className="text-sm font-medium text-[#3D3830] truncate">
                          {order.product_name || 'Instant Clarity Analysis'}
                        </span>
                      </div>
                      <p className="text-xs text-[#8B8275]">
                        <span>{order.profile_name || 'Profile'}</span>
                        {order.partner_profile_name && (
                          <span> + {order.partner_profile_name}</span>
                        )}
                        <span aria-hidden="true"> · </span>
                        <span>{formatOrderStatusLabel(order.status)}</span>
                        {isReady && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{formatPdfStatusLabel(order.pdf_status)}</span>
                          </>
                        )}
                        {order.batch_id && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono text-[#6E6559]">
                              Order {order.batch_id.slice(0, 8)}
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

                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3D3830] shrink-0">
                      <span>{isReady ? 'Open' : 'View status'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default InstantClarityPage;
