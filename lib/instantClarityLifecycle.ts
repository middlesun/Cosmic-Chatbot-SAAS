/**
 * CosmicCouncil — Shared Authoritative Consultation Lifecycle & Reference Helpers
 *
 * Pure, zero-dependency, Web-standard module shared between:
 *  - Server API routes (`reports.ts`, `instantClarity.ts`, `account.ts`, `adminInstantClarity.ts`)
 *  - Report worker (`reportWorker.ts`)
 *  - Customer & Admin UI (`ReportOrderDetail.tsx`, `InstantClarityPage.tsx`, `AccountCentrePage.tsx`, `ReportOrderInspectorView.tsx`)
 *
 * Guarantees customers never see internal lease tokens, worker IDs, or misleading
 * "active processing" spinners on held, interrupted, undispatched, or cancelled orders.
 */

export type AuthoritativeCustomerLifecyclePhase =
  | 'confirmed'
  | 'awaiting_processing'
  | 'preparing_chart'
  | 'active_investigation'
  | 'independent_verification'
  | 'finalisation'
  | 'delayed_active'
  | 'interrupted_or_stalled'
  | 'recovery_pending'
  | 'recovering'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'refunded';

export type CustomerCancellationEligibility =
  | 'can_cancel_full_refund'
  | 'can_cancel_stalled_refund'
  | 'cannot_cancel_processing'
  | 'support_review_required'
  | 'completed_support_only'
  | 'already_resolved';

export interface CustomerLifecycleView {
  phase: AuthoritativeCustomerLifecyclePhase;
  label: string;
  shortLabel: string;
  description: string;
  isActivelyRunning: boolean;
  isWaitingQueue: boolean;
  isInterruptedOrHeld: boolean;
  isTerminal: boolean;
  stageIndex: number | null; // 0..3 strictly when genuinely active or completed
  cancellationEligibility: CustomerCancellationEligibility;
  canCancel: boolean;
  canRequestSupportRefund: boolean;
  showIndeterminateAnimation: boolean;
}

/**
 * Deterministic, immutable customer-facing consultation reference matching
 * Postgres `public.derive_consultation_ref(uuid)`.
 * Always prefers persisted `consultation_ref` from the database when available.
 */
export function deriveConsultationRef(orderId: string | null | undefined): string {
  const cleaned = String(orderId || '')
    .replace(/[^a-fA-F0-9]/g, '')
    .slice(0, 12)
    .toUpperCase();
  return cleaned ? `CC-${cleaned}` : 'CC-UNKNOWN';
}

export function resolveConsultationRef(order: {
  id?: string | null;
  consultation_ref?: string | null;
}): string {
  if (typeof order.consultation_ref === 'string' && order.consultation_ref.trim()) {
    return order.consultation_ref.trim();
  }
  return deriveConsultationRef(order.id);
}

/**
 * Maps persisted stage metadata strictly to one of the 4 established generation stages.
 * Returns null when no execution has begun yet unless explicitly completed.
 */
export function resolveActiveGenerationStageIndex(order: {
  status?: string | null;
  stage_key?: string | null;
  progress_step?: string | null;
}): number | null {
  const status = String(order.status || '').toLowerCase();
  const stageKey = String(order.stage_key || '').toLowerCase();
  const step = String(order.progress_step || '').toLowerCase();

  if (status === 'completed') return 3;
  if (status === 'generating_pdf' || stageKey === 'completed' || /pdf|finalis|finaliz|publish|sav/.test(stageKey)) {
    return 3;
  }
  if (/verif|audit|correct|autocorrect/.test(stageKey) || /verif|audit|correct|fact/.test(step)) {
    return 2;
  }
  if (/primary|synth|pass|draft|investigat/.test(stageKey) || /pass|synthes|investigat|draft|explor|read/.test(step)) {
    return 1;
  }
  if (status === 'processing' || /prep|snapshot|chart|lease/.test(stageKey)) {
    return 0;
  }
  return null;
}

export interface CustomerLifecycleInput {
  status?: string | null;
  lifecycle_state?: string | null;
  is_stale?: boolean | null;
  recovery_hold?: boolean | null;
  refunded_at?: string | null;
  cancelled_at?: string | null;
  stage_key?: string | null;
  progress_step?: string | null;
  attempt_count?: number | null;
  max_attempts?: number | null;
  dispatched_at?: string | null;
  dispatch_state?: string | null;
  lease_expires_at?: string | null;
  last_heartbeat_at?: string | null;
  last_progress_at?: string | null;
  queued_at?: string | null;
  created_at?: string | null;
  has_active_lease?: boolean | null;
  is_delayed_active?: boolean | null;
  refund_request_status?: string | null;
}

/**
 * Computes the single authoritative customer-facing lifecycle summary from safe
 * server-projected fields (never exposes internal lease tokens or worker IDs).
 */
export function buildCustomerLifecycleView(
  order: CustomerLifecycleInput,
  nowMs = Date.now()
): CustomerLifecycleView {
  const status = String(order.status || '').toLowerCase();
  const serverLifecycle = String(order.lifecycle_state || '').toLowerCase();
  const attemptCount = Math.max(0, Number(order.attempt_count || 0));
  const maxAttempts = Math.max(1, Number(order.max_attempts || 3));
  const leaseExpMs = order.lease_expires_at ? Date.parse(order.lease_expires_at) : NaN;
  const hasLiveLease =
    order.has_active_lease === true ||
    (Number.isFinite(leaseExpMs) && leaseExpMs > nowMs);
  const isLeaseExpired = Number.isFinite(leaseExpMs) && leaseExpMs <= nowMs;
  const isStale = Boolean(order.is_stale) || serverLifecycle === 'stalled' || isLeaseExpired;
  const isHeld = order.recovery_hold === true || serverLifecycle === 'held';
  const dispatchState = String(order.dispatch_state || '').toLowerCase();
  const queueAnchorMs = Date.parse(order.queued_at || order.dispatched_at || order.created_at || '');
  const queuedAgeMs = Number.isFinite(queueAnchorMs) ? Math.max(0, nowMs - queueAnchorMs) : 0;

  // Terminal: Refunded / Cancelled / Completed / Failed
  if (status === 'cancelled' && order.refunded_at) {
    return {
      phase: 'refunded',
      label: 'Cancelled · Refunded',
      shortLabel: 'Refunded',
      description: 'This consultation was cancelled and the full balance has been returned to your wallet.',
      isActivelyRunning: false,
      isWaitingQueue: false,
      isInterruptedOrHeld: false,
      isTerminal: true,
      stageIndex: null,
      cancellationEligibility: 'already_resolved',
      canCancel: false,
      canRequestSupportRefund: false,
      showIndeterminateAnimation: false,
    };
  }

  if (status === 'cancelled') {
    return {
      phase: 'cancelled',
      label: 'Cancelled',
      shortLabel: 'Cancelled',
      description: 'This consultation has been cancelled.',
      isActivelyRunning: false,
      isWaitingQueue: false,
      isInterruptedOrHeld: false,
      isTerminal: true,
      stageIndex: null,
      cancellationEligibility: 'already_resolved',
      canCancel: false,
      canRequestSupportRefund: false,
      showIndeterminateAnimation: false,
    };
  }

  if (order.refunded_at && status !== 'completed') {
    return {
      phase: 'refunded',
      label: 'Refunded',
      shortLabel: 'Refunded',
      description: 'This consultation could not be completed and the full balance has been refunded to your wallet.',
      isActivelyRunning: false,
      isWaitingQueue: false,
      isInterruptedOrHeld: false,
      isTerminal: true,
      stageIndex: null,
      cancellationEligibility: 'already_resolved',
      canCancel: false,
      canRequestSupportRefund: false,
      showIndeterminateAnimation: false,
    };
  }

  if (status === 'completed') {
    return {
      phase: 'completed',
      label: 'Completed',
      shortLabel: 'Ready',
      description: 'Your verified consultation is ready to read.',
      isActivelyRunning: false,
      isWaitingQueue: false,
      isInterruptedOrHeld: false,
      isTerminal: true,
      stageIndex: 3,
      cancellationEligibility: 'completed_support_only',
      canCancel: false,
      canRequestSupportRefund: true,
      showIndeterminateAnimation: false,
    };
  }

  if (status === 'failed') {
    return {
      phase: 'failed',
      label: 'Failed · Refund pending',
      shortLabel: 'Failed',
      description: 'This consultation could not be completed. You can request a refund or cancel safely if your balance has not yet been returned.',
      isActivelyRunning: false,
      isWaitingQueue: false,
      isInterruptedOrHeld: true,
      isTerminal: true,
      stageIndex: null,
      cancellationEligibility: 'can_cancel_stalled_refund',
      canCancel: true,
      canRequestSupportRefund: true,
      showIndeterminateAnimation: false,
    };
  }

  // Operator hold (NEVER show active spinner!)
  if (isHeld) {
    return {
      phase: 'interrupted_or_stalled',
      label: 'Paused for review',
      shortLabel: 'Paused',
      description:
        'Processing was paused and this consultation is being held for careful review. No further automatic attempts are running.',
      isActivelyRunning: false,
      isWaitingQueue: false,
      isInterruptedOrHeld: true,
      isTerminal: false,
      stageIndex: resolveActiveGenerationStageIndex(order),
      cancellationEligibility: 'support_review_required',
      canCancel: false,
      canRequestSupportRefund: true,
      showIndeterminateAnimation: false,
    };
  }

  // Interrupted / expired lease / stale processing
  if (status === 'processing' && isStale && !hasLiveLease) {
    const canRetryOrRecover = attemptCount < maxAttempts;
    return {
      phase: canRetryOrRecover ? 'recovery_pending' : 'interrupted_or_stalled',
      label: canRetryOrRecover ? 'Interrupted · Recovery pending' : 'Interrupted',
      shortLabel: 'Interrupted',
      description:
        'Processing stopped responding before completion. No active worker is currently running on this consultation. You may cancel for a full refund or wait for support assistance.',
      isActivelyRunning: false,
      isWaitingQueue: false,
      isInterruptedOrHeld: true,
      isTerminal: false,
      stageIndex: resolveActiveGenerationStageIndex(order),
      cancellationEligibility: 'can_cancel_stalled_refund',
      canCancel: true,
      canRequestSupportRefund: true,
      showIndeterminateAnimation: false,
    };
  }

  // Genuinely active processing (or recovering with live lease)
  if (status === 'processing' || status === 'generating_pdf') {
    if (status === 'generating_pdf') {
      return {
        phase: 'finalisation',
        label: 'Finalising',
        shortLabel: 'Finalising',
        description: 'Formatting and saving your completed consultation.',
        isActivelyRunning: true,
        isWaitingQueue: false,
        isInterruptedOrHeld: false,
        isTerminal: false,
        stageIndex: 3,
        cancellationEligibility: 'cannot_cancel_processing',
        canCancel: false,
        canRequestSupportRefund: false,
        showIndeterminateAnimation: true,
      };
    }

    if (order.is_delayed_active) {
      return {
        phase: 'delayed_active',
        label: 'Delayed · Still processing',
        shortLabel: 'Still processing',
        description: 'Your consultation is taking longer than usual, but it is still actively progressing.',
        isActivelyRunning: true,
        isWaitingQueue: false,
        isInterruptedOrHeld: false,
        isTerminal: false,
        stageIndex: resolveActiveGenerationStageIndex(order) ?? 1,
        cancellationEligibility: 'cannot_cancel_processing',
        canCancel: false,
        canRequestSupportRefund: false,
        showIndeterminateAnimation: true,
      };
    }

    if (attemptCount > 1 || serverLifecycle === 'recovering') {
      return {
        phase: 'recovering',
        label: 'Recovering',
        shortLabel: 'Recovering',
        description: 'We are resuming your consultation from its latest saved checkpoint.',
        isActivelyRunning: true,
        isWaitingQueue: false,
        isInterruptedOrHeld: false,
        isTerminal: false,
        stageIndex: resolveActiveGenerationStageIndex(order) ?? 0,
        cancellationEligibility: 'cannot_cancel_processing',
        canCancel: false,
        canRequestSupportRefund: false,
        showIndeterminateAnimation: true,
      };
    }

    const stageIdx = resolveActiveGenerationStageIndex(order) ?? 0;
    if (stageIdx === 3) {
      return {
        phase: 'finalisation',
        label: 'Finalising',
        shortLabel: 'Finalising',
        description: 'Preparing your finished reading for delivery.',
        isActivelyRunning: true,
        isWaitingQueue: false,
        isInterruptedOrHeld: false,
        isTerminal: false,
        stageIndex: 3,
        cancellationEligibility: 'cannot_cancel_processing',
        canCancel: false,
        canRequestSupportRefund: false,
        showIndeterminateAnimation: true,
      };
    }
    if (stageIdx === 2) {
      return {
        phase: 'independent_verification',
        label: 'Independently verifying',
        shortLabel: 'Verifying',
        description: 'Cross-checking factual grounding, deliverables, and accuracy.',
        isActivelyRunning: true,
        isWaitingQueue: false,
        isInterruptedOrHeld: false,
        isTerminal: false,
        stageIndex: 2,
        cancellationEligibility: 'cannot_cancel_processing',
        canCancel: false,
        canRequestSupportRefund: false,
        showIndeterminateAnimation: true,
      };
    }
    if (stageIdx === 1) {
      return {
        phase: 'active_investigation',
        label: 'Active investigation',
        shortLabel: 'In progress',
        description: 'Synthesising your personalised chart findings and timing windows.',
        isActivelyRunning: true,
        isWaitingQueue: false,
        isInterruptedOrHeld: false,
        isTerminal: false,
        stageIndex: 1,
        cancellationEligibility: 'cannot_cancel_processing',
        canCancel: false,
        canRequestSupportRefund: false,
        showIndeterminateAnimation: true,
      };
    }
    return {
      phase: 'preparing_chart',
      label: 'Preparing chart intelligence',
      shortLabel: 'Preparing',
      description: 'Loading your chart intelligence and evidence context.',
      isActivelyRunning: true,
      isWaitingQueue: false,
      isInterruptedOrHeld: false,
      isTerminal: false,
      stageIndex: 0,
      cancellationEligibility: 'cannot_cancel_processing',
      canCancel: false,
      canRequestSupportRefund: false,
      showIndeterminateAnimation: true,
    };
  }

  // Queued state (NEVER claim Stage 1 is actively processing without an execution lease!)
  if (dispatchState === 'failed' || (Boolean(order.is_stale) && !order.dispatched_at && !hasLiveLease)) {
    return {
      phase: 'interrupted_or_stalled',
      label: 'Queued · Awaiting dispatch',
      shortLabel: 'Awaiting start',
      description:
        'Your order is confirmed and saved, but processing has not started yet. You can cancel right now for an instant full wallet refund, or keep it queued for retry.',
      isActivelyRunning: false,
      isWaitingQueue: true,
      isInterruptedOrHeld: true,
      isTerminal: false,
      stageIndex: null,
      cancellationEligibility: 'can_cancel_full_refund',
      canCancel: true,
      canRequestSupportRefund: true,
      showIndeterminateAnimation: false,
    };
  }

  if (attemptCount > 0 && !hasLiveLease) {
    return {
      phase: 'recovery_pending',
      label: 'Recovery pending',
      shortLabel: 'Recovery pending',
      description:
        'Your consultation is queued to resume after an earlier interruption. You can cancel anytime before processing restarts for a full refund.',
      isActivelyRunning: false,
      isWaitingQueue: true,
      isInterruptedOrHeld: false,
      isTerminal: false,
      stageIndex: null,
      cancellationEligibility: 'can_cancel_full_refund',
      canCancel: true,
      canRequestSupportRefund: true,
      showIndeterminateAnimation: false,
    };
  }

  const isFreshlyConfirmed = !order.dispatched_at && dispatchState !== 'sent' && queuedAgeMs < 30_000;
  if (isFreshlyConfirmed) {
    return {
      phase: 'confirmed',
      label: 'Order confirmed',
      shortLabel: 'Confirmed',
      description: 'Your consultation order is confirmed and waiting to enter processing.',
      isActivelyRunning: false,
      isWaitingQueue: true,
      isInterruptedOrHeld: false,
      isTerminal: false,
      stageIndex: null,
      cancellationEligibility: 'can_cancel_full_refund',
      canCancel: true,
      canRequestSupportRefund: false,
      showIndeterminateAnimation: false,
    };
  }

  return {
    phase: 'awaiting_processing',
    label: 'Awaiting processing',
    shortLabel: 'Queued',
    description:
      'Your consultation is confirmed in the queue. Execution has not begun yet, so you may cancel for a full wallet refund if you change your mind.',
    isActivelyRunning: false,
    isWaitingQueue: true,
    isInterruptedOrHeld: false,
    isTerminal: false,
    stageIndex: null,
    cancellationEligibility: 'can_cancel_full_refund',
    canCancel: true,
    canRequestSupportRefund: false,
    showIndeterminateAnimation: false,
  };
}

/**
 * Formats a concise human-readable duration (e.g. "2m 14s", "1h 12m", "20h 4m").
 */
export function formatConsultationDuration(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${String(secs).padStart(2, '0')}s`;
  return `${secs}s`;
}
