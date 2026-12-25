/**
 * Offline Deterministic Failure-Injection Regression Suite:
 * Instant Clarity — Critical Operational Stabilisation
 *
 * Verifies WITHOUT live DB/Queue/LLM calls:
 *  1. Queue send failure after bounded retry (persists failed state, zero auto-refund)
 *  2. Queue send succeeds + DB dispatched_at ack fails (sent_ack_uncertain, zero auto-refund)
 *  3. Local fallback executes when REPORT_QUEUE binding is absent
 *  4. Single & batch checkout await enqueueOrderAsync; partial batch failure never blocks siblings
 *  5. Bounded, idempotent reconciliation for undispatched orders (dry_run, hold, exclusion, cutover, cancelled, refunded)
 *  6. Authoritative lifecycle projection for historical held order 14ce9d8f-... (zero spinner, held guard)
 *  7. Authoritative lifecycle projection for stranded queued order 9b7c4cbf-... (never Stage 1 active, cancellable)
 *  8. Full 14-phase authoritative lifecycle matrix & cancellation eligibility rules
 *  9. Permanent immutable consultation_ref format, determinism & batch sibling uniqueness
 * 10. Recovery safety: cancelled/refunded/held/excluded orders never requeued or double-refunded
 * 11. Inspector fallback trace honesty (telemetryRecorded: false vs confirmed zero usage)
 * 12. Migration 057 structural safety (canonical custom template guard, immutable trigger, cancel RPC, idempotent SQL)
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildCustomerLifecycleView,
  deriveConsultationRef,
  resolveActiveGenerationStageIndex,
  resolveConsultationRef,
} from '../lib/instantClarityLifecycle';
import {
  deriveOrderLifecycleState,
  enqueueReportOrderAsync,
  reconcileUndispatchedReportOrdersWithDeps,
  recoverStaleReportOrdersWithDeps,
  type ReportOrderRecord,
} from '../server/workers/reportWorker';
import {
  placeBatchOrdersWithDeps,
  placeSingleOrderWithDeps,
  type CheckoutCatalogRow,
  type CheckoutOrderRecord,
  type CheckoutPersistenceAdapter,
  type CheckoutProfileRow,
} from '../server/services/instantClarityCheckout';
import { buildLiveOrFallbackOrderTrace } from '../server/routes/adminInstantClarity';

function makeOrder(overrides: Partial<ReportOrderRecord> = {}): ReportOrderRecord {
  return {
    id: overrides.id ?? '11111111-2222-3333-4444-555555555555',
    user_id: overrides.user_id ?? 'user-1',
    profile_id: overrides.profile_id ?? 'prof-1',
    report_catalog_id: overrides.report_catalog_id ?? 'cat-1',
    astrology_mode: overrides.astrology_mode ?? 'vedic',
    user_questions: null,
    credits_charged: 12000,
    status: 'queued',
    progress_step: null,
    linked_conversation_id: null,
    attempt_count: 0,
    max_attempts: 3,
    recovery_hold: false,
    refunded_at: null,
    created_at: '2026-12-24T10:00:00.000Z',
    ...overrides,
  };
}

function makeMockCheckoutAdapter(options: {
  enqueueOrderAsync: CheckoutPersistenceAdapter['enqueueOrderAsync'];
}): { adapter: CheckoutPersistenceAdapter; refundCalls: number; orderIds: string[] } {
  const catalog: CheckoutCatalogRow = {
    id: 'cat-love',
    slug: 'love-opportunities',
    name: 'Love & Romantic Opportunities',
    category: 'love',
    price_credits: 12000,
    is_active: true,
  };
  const profile: CheckoutProfileRow = {
    id: 'prof-1',
    user_id: 'user-1',
    name: 'Test User',
    is_activated: true,
    birth_date: '1992-05-15',
    birth_time: '09:30',
    birth_city: 'Mumbai',
    birth_country: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezone_offset: 5.5,
  };
  let refundCalls = 0;
  const orderIds: string[] = [];

  const adapter: CheckoutPersistenceAdapter = {
    isLlmConfigured: async () => true,
    isAstrologyApiConfigured: () => true,
    findOrdersByIdempotencyKeys: async () => [],
    getCatalogItem: async (id) => (id === catalog.id ? catalog : null),
    getCustomTemplateCatalogItem: async () => null,
    getProfileById: async (id) => (id === profile.id ? profile : null),
    compileAndActivateProfile: async () => {},
    executeAtomicCheckout: async ({ items, isBatch }) => {
      const batchId = isBatch ? 'batch-aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' : null;
      const orders: CheckoutOrderRecord[] = items.map((_, idx) => {
        const id =
          idx === 0
            ? 'aaaa1111-1111-4111-8111-111111111111'
            : 'bbbb2222-2222-4222-8222-222222222222';
        orderIds.push(id);
        return {
          id,
          user_id: 'user-1',
          profile_id: 'prof-1',
          report_catalog_id: catalog.id,
          astrology_mode: 'vedic',
          batch_id: batchId,
          charge_tx_id: 'tx-charge-1',
          charge_reference_id: batchId || id,
          credits_charged: 12000,
          status: 'queued',
          created_at: '2026-12-24T12:00:00.000Z',
        };
      });
      return {
        ok: true,
        idempotentReplay: false,
        batchId,
        totalCreditsCharged: orders.reduce((s, o) => s + o.credits_charged, 0),
        chargeTxId: 'tx-charge-1',
        chargeReferenceId: batchId || orders[0].id,
        orders,
      };
    },
    deductCredits: async () => ({ ok: true }),
    refundCredits: async () => {
      refundCalls += 1;
    },
    insertOrder: async () => ({ data: null, error: 'unused' }),
    recordFunnelEvent: async () => {},
    enqueueOrder: () => {
      throw new Error('Legacy fire-and-forget enqueueOrder should NOT be called when enqueueOrderAsync is provided');
    },
    enqueueOrderAsync: options.enqueueOrderAsync,
  };

  return {
    adapter,
    get refundCalls() {
      return refundCalls;
    },
    orderIds,
  };
}

async function main() {
  const results: string[] = [];
  const pass = (label: string) => {
    results.push(`PASS: ${label}`);
    console.log(`  PASS  ${label}`);
  };

  console.log('Running Instant Clarity Operational Stabilisation Regression Suite...\n');

  // 1. Queue send failure after bounded retry -> failed, persisted, never auto-refunded
  {
    const persisted: Array<Record<string, unknown>> = [];
    let sendCalls = 0;
    const outcome = await enqueueReportOrderAsync('order-fail-1', 'https://cosmiccouncil.pro', 'vedic', 'order_created', {
      hasQueueBinding: () => true,
      maxSendAttempts: 2,
      retryDelayMs: 0,
      sendSignal: async () => {
        sendCalls += 1;
        throw new Error('Queue timeout');
      },
      onPersistDispatchState: async (patch) => {
        persisted.push(patch);
        return { ok: true };
      },
    });
    assert.equal(outcome, 'failed');
    assert.equal(sendCalls, 2, 'must perform exactly 2 bounded send attempts');
    assert.equal(persisted[persisted.length - 1]?.dispatch_state, 'failed');
    pass('1. Queue send failure retries within bound and records dispatch_state=failed');
  }

  // 2. Queue send succeeds, DB ack fails -> sent_ack_uncertain
  {
    let sendCalls = 0;
    const outcome = await enqueueReportOrderAsync('order-uncertain-1', 'https://cosmiccouncil.pro', 'vedic', 'order_created', {
      hasQueueBinding: () => true,
      maxSendAttempts: 2,
      retryDelayMs: 0,
      sendSignal: async () => {
        sendCalls += 1;
        return 'sent';
      },
      onPersistDispatchState: async (patch) => {
        if (patch.dispatch_state === 'sent') {
          return { ok: false, error: 'DB connection reset' };
        }
        return { ok: true };
      },
    });
    assert.equal(outcome, 'sent_ack_uncertain');
    assert.equal(sendCalls, 1, 'must NOT re-send after queue accepted the message');
    pass('2. Successful queue send with failed DB ack returns sent_ack_uncertain without duplicate send');
  }

  // 3. No queue binding -> local_fallback runs via waitUntil-safe scheduler
  {
    let runnerInvoked = false;
    const outcome = await enqueueReportOrderAsync('order-local-1', 'http://localhost:3000', 'vedic', 'order_created', {
      hasQueueBinding: () => false,
      localFallbackRunner: async () => {
        runnerInvoked = true;
      },
      onPersistDispatchState: async () => ({ ok: true }),
    });
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(outcome, 'local_fallback');
    assert.equal(runnerInvoked, true);
    pass('3. Missing REPORT_QUEUE binding falls back safely to waitUntil-aware runner');
  }

  // 4. Single & batch checkout await enqueueOrderAsync; partial batch failure keeps sibling dispatching
  {
    const dispatched: string[] = [];
    const mock = makeMockCheckoutAdapter({
      enqueueOrderAsync: async (orderId) => {
        dispatched.push(orderId);
        if (dispatched.length === 1) return 'failed';
        return 'sent';
      },
    });

    const singleRes = await placeSingleOrderWithDeps(
      {
        item: { reportCatalogId: 'cat-love', profileId: 'prof-1' },
        actor: { id: 'user-1', creditsBalance: 50000 },
        appOrigin: 'https://cosmiccouncil.pro',
      },
      mock.adapter
    );
    assert.equal(singleRes.ok, true);
    assert.equal(singleRes.dispatchOutcomes?.[0]?.outcome, 'failed');
    assert.equal(mock.refundCalls, 0, 'failed dispatch must NOT auto-refund');
    assert.match(singleRes.orders?.[0]?.consultation_ref || '', /^CC-[0-9A-F]{12}$/);

    dispatched.length = 0;
    const batchRes = await placeBatchOrdersWithDeps(
      {
        items: [
          { reportCatalogId: 'cat-love', profileId: 'prof-1' },
          { reportCatalogId: 'cat-love', profileId: 'prof-1' },
        ],
        actor: { id: 'user-1', creditsBalance: 50000 },
        appOrigin: 'https://cosmiccouncil.pro',
      },
      mock.adapter
    );
    assert.equal(batchRes.ok, true);
    assert.equal(batchRes.orders?.length, 2);
    assert.equal(dispatched.length, 2, 'batch must still attempt sibling dispatch after first failure');
    assert.equal(batchRes.dispatchOutcomes?.[0]?.outcome, 'failed');
    assert.equal(batchRes.dispatchOutcomes?.[1]?.outcome, 'sent');
    assert.notEqual(
      batchRes.orders?.[0]?.consultation_ref,
      batchRes.orders?.[1]?.consultation_ref,
      'batch siblings must have distinct permanent consultation_ref values'
    );
    assert.equal(mock.refundCalls, 0);
    pass('4. Single & batch checkout await dispatch; partial batch failure preserves sibling dispatch & distinct refs');
  }

  // 5. Reconciliation respects dry_run, hold, exclusion, cutover, cancelled, refunded, grace, maxDispatchAttempts
  {
    const nowIso = '2026-12-24T18:00:00.000Z';
    const eligible = makeOrder({ id: 'eligible-1', created_at: '2026-12-24T17:00:00.000Z', dispatched_at: null });
    const held = makeOrder({ id: 'held-1', recovery_hold: true, created_at: '2026-12-24T17:00:00.000Z' });
    const excluded = makeOrder({ id: 'excl-1', created_at: '2026-12-24T17:00:00.000Z' });
    const preCutover = makeOrder({ id: 'old-1', created_at: '2026-12-20T17:00:00.000Z' });
    const cancelled = makeOrder({ id: 'cancel-1', status: 'cancelled', cancelled_at: nowIso });
    const refunded = makeOrder({ id: 'ref-1', refunded_at: nowIso });
    const tooRecent = makeOrder({ id: 'fresh-1', created_at: '2026-12-24T17:59:30.000Z' });
    const exhausted = makeOrder({ id: 'maxed-1', created_at: '2026-12-24T17:00:00.000Z', dispatch_attempts: 5 });

    const dryRes = await reconcileUndispatchedReportOrdersWithDeps(
      [eligible, held, excluded, preCutover, cancelled, refunded, tooRecent, exhausted],
      {
        nowIso,
        graceSeconds: 180,
        maxDispatchAttempts: 5,
        recoveryConfig: {
          mode: 'dry_run',
          excludedOrderIds: new Set(['excl-1']),
          minCreatedAtIso: '2026-12-24T00:00:00.000Z',
        },
        dispatch: async () => {
          throw new Error('dry_run must NEVER dispatch');
        },
      }
    );
    assert.deepEqual(dryRes.dryRunOrderIds, ['eligible-1']);
    assert.deepEqual(dryRes.heldSkipped, ['held-1']);
    assert.deepEqual(dryRes.excludedSkipped, ['excl-1']);
    assert.deepEqual(dryRes.preCutoverSkipped, ['old-1']);

    const sentIds: string[] = [];
    const activeRes = await reconcileUndispatchedReportOrdersWithDeps(
      [eligible, held, excluded, preCutover, cancelled, refunded, tooRecent, exhausted],
      {
        nowIso,
        graceSeconds: 180,
        maxDispatchAttempts: 5,
        recoveryConfig: {
          mode: 'active',
          excludedOrderIds: new Set(['excl-1']),
          minCreatedAtIso: '2026-12-24T00:00:00.000Z',
        },
        dispatch: async (o) => {
          sentIds.push(o.id);
          return 'sent';
        },
      }
    );
    assert.deepEqual(sentIds, ['eligible-1']);
    assert.deepEqual(activeRes.dispatched, ['eligible-1']);
    pass('5. Undispatched reconciliation honors dry_run, holds, exclusions, cutover, grace & terminal guards');
  }

  // 6. Historical held order 14ce9d8f-3d71-4dc9-905d-b72d83c2c04b
  {
    const nowMs = Date.parse('2026-12-25T12:00:00.000Z');
    const heldOrder = {
      id: '14ce9d8f-3d71-4dc9-905d-b72d83c2c04b',
      status: 'processing',
      stage_key: 'independent_verification',
      credits_charged: 15000,
      charge_tx_id: null,
      recovery_hold: true,
      attempt_count: 1,
      lease_expires_at: '2026-12-24T16:00:00.000Z',
      refunded_at: null,
      created_at: '2026-12-24T15:00:00.000Z',
    };
    const view = buildCustomerLifecycleView(heldOrder, nowMs);
    assert.equal(view.phase, 'interrupted_or_stalled');
    assert.equal(view.showIndeterminateAnimation, false, 'held order MUST NEVER show active spinner');
    assert.equal(view.isActivelyRunning, false);
    assert.equal(view.canCancel, false, 'held order must block self-serve cancel');
    assert.equal(view.canRequestSupportRefund, true, 'held order must allow support review');
    assert.equal(view.cancellationEligibility, 'support_review_required');
    assert.equal(resolveConsultationRef(heldOrder), deriveConsultationRef(heldOrder.id));
    pass('6. Historical held order 14ce9d8f-... renders paused without spinner & blocks auto-cancel');
  }

  // 7. Stranded undispatched order 9b7c4cbf-01ba-484a-908c-be9ef4db3934
  {
    const nowMs = Date.parse('2026-12-25T12:00:00.000Z');
    const strandedOrder = {
      id: '9b7c4cbf-01ba-484a-908c-be9ef4db3934',
      status: 'queued',
      credits_charged: 12000,
      charge_tx_id: 'fd35fa1c-71d4-4c4b-aa65-9fce7c10f91f',
      dispatched_at: null,
      lease_expires_at: null,
      attempt_count: 0,
      stage_key: null,
      last_heartbeat_at: null,
      last_progress_at: null,
      recovery_hold: false,
      refunded_at: null,
      created_at: '2026-12-25T11:50:00.000Z',
    };
    const view = buildCustomerLifecycleView(strandedOrder, nowMs);
    assert.equal(view.phase, 'awaiting_processing');
    assert.equal(view.showIndeterminateAnimation, false, 'undispatched order MUST NOT spin');
    assert.equal(view.isActivelyRunning, false);
    assert.equal(view.stageIndex, null, 'undispatched order MUST NOT claim Stage 1 active');
    assert.equal(view.canCancel, true, 'verified-debit undispatched order MUST allow safe cancellation');
    assert.equal(view.cancellationEligibility, 'can_cancel_full_refund');
    assert.equal(resolveConsultationRef(strandedOrder), deriveConsultationRef(strandedOrder.id));
    pass('7. Stranded undispatched order 9b7c4cbf-... renders awaiting_processing with safe cancellation');
  }

  // 8. All 14 authoritative lifecycle phases covered
  {
    const nowMs = Date.parse('2026-12-25T12:00:00.000Z');
    const activeLease = '2026-12-25T12:10:00.000Z';
    const expiredLease = '2026-12-25T11:00:00.000Z';
    const cases: Array<[string, Record<string, unknown>, string]> = [
      ['confirmed', { status: 'queued', created_at: '2026-12-25T11:59:45.000Z', dispatched_at: null }, 'confirmed'],
      ['awaiting_processing', { status: 'queued', created_at: '2026-12-25T11:50:00.000Z', dispatched_at: null }, 'awaiting_processing'],
      ['preparing_chart', { status: 'processing', stage_key: 'preparing_chart', lease_expires_at: activeLease, last_heartbeat_at: '2026-12-25T11:59:50.000Z' }, 'preparing_chart'],
      ['active_investigation', { status: 'processing', stage_key: 'primary_pass_1', lease_expires_at: activeLease, last_heartbeat_at: '2026-12-25T11:59:50.000Z' }, 'active_investigation'],
      ['independent_verification', { status: 'processing', stage_key: 'independent_verification', lease_expires_at: activeLease, last_heartbeat_at: '2026-12-25T11:59:50.000Z' }, 'independent_verification'],
      ['finalisation', { status: 'generating_pdf', stage_key: 'finalising', lease_expires_at: activeLease, last_heartbeat_at: '2026-12-25T11:59:50.000Z' }, 'finalisation'],
      ['delayed_active', { status: 'processing', stage_key: 'primary_pass_2', lease_expires_at: activeLease, last_heartbeat_at: '2026-12-25T11:59:50.000Z', queued_at: '2026-12-25T11:40:00.000Z', is_delayed_active: true }, 'delayed_active'],
      ['interrupted_or_stalled', { status: 'processing', stage_key: 'primary_pass_1', lease_expires_at: expiredLease, attempt_count: 3, max_attempts: 3 }, 'interrupted_or_stalled'],
      ['recovery_pending', { status: 'queued', attempt_count: 1, max_attempts: 3, dispatched_at: null, created_at: '2026-12-25T11:40:00.000Z' }, 'recovery_pending'],
      ['recovering', { status: 'processing', attempt_count: 2, stage_key: 'primary_pass_1', lease_expires_at: activeLease, last_heartbeat_at: '2026-12-25T11:59:50.000Z' }, 'recovering'],
      ['completed', { status: 'completed' }, 'completed'],
      ['failed', { status: 'failed', refunded_at: null }, 'failed'],
      ['cancelled', { status: 'cancelled', cancelled_at: '2026-12-25T11:55:00.000Z', refunded_at: null }, 'cancelled'],
      ['refunded', { status: 'cancelled', cancelled_at: '2026-12-25T11:55:00.000Z', refunded_at: '2026-12-25T11:55:00.000Z' }, 'refunded'],
    ];

    for (const [name, patch, expected] of cases) {
      const view = buildCustomerLifecycleView(patch, nowMs);
      assert.equal(view.phase, expected, `phase mismatch for ${name}`);
    }

    // Held order requires support review (debit verification enforced server-side in cancel_report_order_atomic)
    const heldInterrupted = buildCustomerLifecycleView(
      {
        status: 'processing',
        recovery_hold: true,
        lease_expires_at: expiredLease,
      },
      nowMs
    );
    assert.equal(heldInterrupted.canCancel, false);
    assert.equal(heldInterrupted.cancellationEligibility, 'support_review_required');

    // Non-held expired-lease stalled order permits cancel/refund (server RPC verifies debit)
    const stalledOrder = buildCustomerLifecycleView(
      {
        status: 'processing',
        attempt_count: 3,
        max_attempts: 3,
        lease_expires_at: expiredLease,
      },
      nowMs
    );
    assert.equal(stalledOrder.canCancel, true);
    assert.equal(stalledOrder.cancellationEligibility, 'can_cancel_stalled_refund');

    // Active processing guard
    const activeOrder = buildCustomerLifecycleView(
      {
        status: 'processing',
        lease_expires_at: activeLease,
      },
      nowMs
    );
    assert.equal(activeOrder.canCancel, false);
    assert.equal(activeOrder.cancellationEligibility, 'cannot_cancel_processing');
    pass('8. All 14 lifecycle phases and cancellation guards verified accurately');
  }

  // 9. Recovery strictly skips cancelled & refunded orders (never double-refund or resurrect)
  {
    const cancelled = makeOrder({
      id: 'cancelled-skip-1',
      status: 'cancelled',
      cancelled_at: '2026-12-24T17:00:00.000Z',
      lease_expires_at: '2026-12-24T16:00:00.000Z',
    });
    const refunded = makeOrder({
      id: 'refunded-skip-1',
      status: 'failed',
      refunded_at: '2026-12-24T17:00:00.000Z',
      lease_expires_at: '2026-12-24T16:00:00.000Z',
    });
    let requeueCalls = 0;
    let refundCalls = 0;
    const rec = await recoverStaleReportOrdersWithDeps(
      {
        isLlmConfigured: async () => true,
        getOrder: async () => null,
        getProfile: async () => null,
        getCatalogItem: async () => null,
        updateOrder: async () => {},
        refundCredits: async () => {
          refundCalls += 1;
        },
        createFollowupConversation: async () => null,
        listExpiredLeaseOrders: async () => [cancelled, refunded],
        requeueOrder: async () => {
          requeueCalls += 1;
          return true;
        },
      },
      {
        nowIso: '2026-12-24T18:00:00.000Z',
        recoveryConfig: { mode: 'active', excludedOrderIds: new Set(), minCreatedAtIso: null },
      }
    );
    assert.equal(requeueCalls, 0);
    assert.equal(refundCalls, 0);
    assert.deepEqual(rec.alreadyFinalized, ['cancelled-skip-1', 'refunded-skip-1']);
    assert.equal(deriveOrderLifecycleState(cancelled).lifecycleState, 'cancelled');
    assert.equal(deriveOrderLifecycleState(refunded).lifecycleState, 'refunded');
    pass('9. Recovery never requeues or double-refunds cancelled/refunded orders');
  }

  // 10. Permanent consultation_ref determinism & format
  {
    const id = '9b7c4cbf-01ba-484a-908c-be9ef4db3934';
    assert.equal(deriveConsultationRef(id), 'CC-9B7C4CBF01BA');
    assert.equal(
      resolveConsultationRef({ id, consultation_ref: 'CC-CUSTOMREF123' }),
      'CC-CUSTOMREF123'
    );
    assert.equal(resolveConsultationRef({ id, consultation_ref: null }), 'CC-9B7C4CBF01BA');
    pass('10. Permanent consultation_ref format and fallback resolution verified');
  }

  // 11. Inspector fallback trace distinguishes unrecorded telemetry from zero usage
  {
    const trace = buildLiveOrFallbackOrderTrace(
      {
        id: '9b7c4cbf-01ba-484a-908c-be9ef4db3934',
        user_id: 'user-1',
        profile_id: 'prof-1',
        report_catalog_id: 'cat-1',
        status: 'queued',
        dispatch_state: 'failed',
        dispatch_attempts: 2,
        dispatch_last_error: 'Queue timeout',
        credits_charged: 12000,
        created_at: '2026-12-24T12:00:00.000Z',
      },
      { nowMs: Date.parse('2026-12-24T12:10:00.000Z') }
    );
    assert.equal(trace.consultationRef, 'CC-9B7C4CBF01BA');
    assert.equal(trace.dispatchState, 'failed');
    assert.equal(trace.dispatchAttempts, 2);
    assert.equal(trace.telemetryRecorded, false, 'unstarted order must mark telemetryRecorded=false');
    pass('11. Inspector fallback trace preserves consultationRef, dispatchState & telemetryRecorded=false');
  }

  // 12. Migration 057 structural assertions & stage-mapping coverage (incl. AutoCorrect)
  {
    const sqlPath = path.resolve('supabase/migrations/057_instant_clarity_operational_stabilisation.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    assert.match(sql, /derive_consultation_ref/);
    assert.match(sql, /idx_report_orders_consultation_ref_unique/);
    assert.match(sql, /custom-consultation-template/);
    assert.match(
      sql,
      /WHERE NOT EXISTS\s*\(\s*SELECT 1\s+FROM public\.report_catalog\s+WHERE is_custom_order_template = true/i
    );
    assert.match(sql, /cancel_report_order_atomic/);
    assert.match(sql, /REVOKE ALL ON FUNCTION public\.derive_consultation_ref/);
    assert.match(sql, /REVOKE ALL ON FUNCTION public\.enforce_report_order_consultation_ref/);
    assert.match(sql, /REVOKE ALL ON FUNCTION public\.cancel_report_order_atomic/);
    assert.match(sql, /REVOKE ALL ON FUNCTION public\.refund_report_order_atomic/);
    assert.match(sql, /status IN \('processing', 'generating_pdf'\)/);
    assert.doesNotMatch(sql, /COALESCE\(v_order\.charge_reference_id,\s*''\)/);
    assert.doesNotMatch(sql, /COALESCE\(v_order\.batch_id::text,\s*''\)/);
    assert.match(sql, /'cancelled'/);
    assert.match(sql, /REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public\.report_orders/);

    // Verify every stage_key emitted by reportWorker maps to the exact 0..3 stage index
    const stageChecks: Array<[{ status: string; stage_key: string | null; progress_step?: string | null }, number | null]> = [
      [{ status: 'queued', stage_key: null }, null],
      [{ status: 'processing', stage_key: 'prep' }, 0],
      [{ status: 'processing', stage_key: 'snapshot' }, 0],
      [{ status: 'processing', stage_key: 'resumed_from_checkpoint' }, 0],
      [{ status: 'processing', stage_key: 'primary_pass_1' }, 1],
      [{ status: 'processing', stage_key: 'primary_pass_1_done' }, 1],
      [{ status: 'processing', stage_key: 'resumed_primary_pass_2' }, 1],
      [{ status: 'processing', stage_key: 'verify_initial' }, 2],
      [{ status: 'processing', stage_key: 'verify_call_1' }, 2],
      [{ status: 'processing', stage_key: 'verify_failed' }, 2],
      [{ status: 'processing', stage_key: 'independent_verification' }, 2],
      [{ status: 'processing', stage_key: 'autocorrect_call_1' }, 2],
      [{ status: 'processing', stage_key: 'finalising' }, 3],
      [{ status: 'generating_pdf', stage_key: null }, 3],
      [{ status: 'processing', stage_key: 'completed' }, 3],
      [{ status: 'completed', stage_key: null }, 3],
    ];
    for (const [sample, expectedIdx] of stageChecks) {
      const got = resolveActiveGenerationStageIndex(sample);
      assert.equal(
        got,
        expectedIdx,
        `stage mapping mismatch for status=${sample.status}, stage_key=${sample.stage_key}: got ${got}, expected ${expectedIdx}`
      );
    }

    pass('12. Migration 057 hardening, RPC grants, RLS re-assertion & all stage mappings (incl. verify/AutoCorrect) verified');
  }

  // 13. Monotonic dispatch_attempts across repeated enqueueReportOrderAsync sweeps + bounded stop
  {
    const persistedAttempts: number[] = [];
    const hints: number[] = [];
    const outcome1 = await enqueueReportOrderAsync(
      'order-mono-1',
      'https://cosmiccouncil.pro',
      'vedic',
      'cron_recovery',
      {
        hasQueueBinding: () => true,
        initialDispatchAttempts: 3,
        maxSendAttempts: 2,
        retryDelayMs: 0,
        sendSignal: async ({ attemptHint }) => {
          hints.push(attemptHint ?? -1);
          return 'failed';
        },
        onPersistDispatchState: async (patch) => {
          if (typeof patch.dispatch_attempts === 'number') {
            persistedAttempts.push(patch.dispatch_attempts);
          }
          return { ok: true };
        },
      }
    );
    assert.equal(outcome1, 'failed');
    assert.deepEqual(hints, [4, 5], 'attemptHint must continue monotonically from initialDispatchAttempts');
    assert.deepEqual(
      persistedAttempts,
      [4, 5],
      'persisted dispatch_attempts must NOT reset to 1 across Cron sweeps'
    );

    // Subsequent sweep sees dispatch_attempts === 5 and stops without dispatching again
    let extraDispatchCalled = false;
    const boundedRes = await reconcileUndispatchedReportOrdersWithDeps(
      [
        makeOrder({
          id: 'order-mono-1',
          created_at: '2026-12-24T10:00:00.000Z',
          dispatched_at: null,
          dispatch_attempts: 5,
        }),
      ],
      {
        nowIso: '2026-12-24T18:00:00.000Z',
        graceSeconds: 180,
        maxDispatchAttempts: 5,
        recoveryConfig: { mode: 'active', excludedOrderIds: new Set(), minCreatedAtIso: null },
        dispatch: async () => {
          extraDispatchCalled = true;
          return 'sent';
        },
      }
    );
    assert.equal(extraDispatchCalled, false);
    assert.deepEqual(boundedRes.failedDispatch, ['order-mono-1']);

    // Uncertain ack still persists monotonic attempt count before send
    const uncertainAttempts: number[] = [];
    const outcome2 = await enqueueReportOrderAsync(
      'order-mono-2',
      'https://cosmiccouncil.pro',
      'vedic',
      'cron_recovery',
      {
        hasQueueBinding: () => true,
        initialDispatchAttempts: 2,
        maxSendAttempts: 2,
        retryDelayMs: 0,
        sendSignal: async () => 'sent',
        onPersistDispatchState: async (patch) => {
          if (typeof patch.dispatch_attempts === 'number') {
            uncertainAttempts.push(patch.dispatch_attempts);
          }
          if (patch.dispatch_state === 'sent') {
            return { ok: false, error: 'DB ack timeout' };
          }
          return { ok: true };
        },
      }
    );
    assert.equal(outcome2, 'sent_ack_uncertain');
    assert.deepEqual(uncertainAttempts, [3, 3]);
    pass('13. Monotonic dispatch_attempts, max-attempt bounding & uncertain-ack persistence verified');
  }

  // 14. recoverStaleReportOrdersWithDeps skips undispatched queued rows when skipUndispatchedQueued=true
  {
    const undispatched = makeOrder({
      id: 'undisp-queued-1',
      status: 'queued',
      dispatched_at: null,
      lease_expires_at: null,
      attempt_count: 0,
    });
    const expiredProcessing = makeOrder({
      id: 'expired-proc-1',
      status: 'processing',
      dispatched_at: '2026-12-24T12:00:00.000Z',
      lease_expires_at: '2026-12-24T13:00:00.000Z',
      lease_token: 'tok-live-1',
      attempt_count: 1,
      max_attempts: 3,
    });
    const requeuedIds: string[] = [];
    const resSkip = await recoverStaleReportOrdersWithDeps(
      {
        isLlmConfigured: async () => true,
        getOrder: async () => null,
        getProfile: async () => null,
        getCatalogItem: async () => null,
        updateOrder: async () => {},
        refundCredits: async () => {},
        createFollowupConversation: async () => null,
        listExpiredLeaseOrders: async () => [undispatched, expiredProcessing],
        requeueOrder: async (id) => {
          requeuedIds.push(id);
          return true;
        },
      },
      {
        nowIso: '2026-12-24T18:00:00.000Z',
        skipUndispatchedQueued: true,
        recoveryConfig: { mode: 'active', excludedOrderIds: new Set(), minCreatedAtIso: null },
      }
    );
    assert.deepEqual(requeuedIds, ['expired-proc-1']);
    assert.deepEqual(resSkip.requeued, ['expired-proc-1']);

    // Also verify refundOrderAtomic receives lease_token & attempt_count when exhausted
    const exhaustedExpired = makeOrder({
      id: 'exhausted-fenced-1',
      status: 'processing',
      dispatched_at: '2026-12-24T12:00:00.000Z',
      lease_expires_at: '2026-12-24T13:00:00.000Z',
      lease_token: 'tok-stale-99',
      attempt_count: 3,
      max_attempts: 3,
    });
    let capturedFence: { expectedLeaseToken?: string | null; expectedAttemptCount?: number | null } | null = null;
    const resFence = await recoverStaleReportOrdersWithDeps(
      {
        isLlmConfigured: async () => true,
        getOrder: async () => null,
        getProfile: async () => null,
        getCatalogItem: async () => null,
        updateOrder: async () => {},
        refundCredits: async () => {},
        createFollowupConversation: async () => null,
        listExpiredLeaseOrders: async () => [exhaustedExpired],
        refundOrderAtomic: async (params) => {
          capturedFence = {
            expectedLeaseToken: params.expectedLeaseToken,
            expectedAttemptCount: params.expectedAttemptCount,
          };
          return { ok: true, outcome: 'refunded' };
        },
      },
      {
        nowIso: '2026-12-24T18:00:00.000Z',
        skipUndispatchedQueued: true,
        recoveryConfig: { mode: 'active', excludedOrderIds: new Set(), minCreatedAtIso: null },
      }
    );
    assert.deepEqual(resFence.refunded, ['exhausted-fenced-1']);
    assert.deepEqual(capturedFence, {
      expectedLeaseToken: 'tok-stale-99',
      expectedAttemptCount: 3,
    });
    pass('14. skipUndispatchedQueued prevents double-send and stale-lease refunds carry lease/attempt fencing');
  }

  // 15. Scheduled recovery wiring (worker.prep.ts Cron + Node interval)
  {
    const prepSrc = fs.readFileSync(path.resolve('worker.prep.ts'), 'utf8');
    const workerSrc = fs.readFileSync(path.resolve('server/workers/reportWorker.ts'), 'utf8');
    assert.match(prepSrc, /import[\s\S]*reconcileUndispatchedReportOrders[\s\S]*from '\.\/server\/workers\/reportWorker'/);
    assert.match(prepSrc, /skipUndispatchedQueued:\s*true/);
    assert.match(prepSrc, /reportRecoveryConfig\.mode === 'dry_run' \|\| Boolean\(env\.REPORT_QUEUE\)/);
    assert.match(prepSrc, /await reconcileUndispatchedReportOrders\(\{/);
    assert.match(workerSrc, /initialDispatchAttempts:\s*Number\(order\.dispatch_attempts \?\? 0\)/);
    assert.match(workerSrc, /await reconcileUndispatchedReportOrders\(\{\s*limit:\s*20\s*\}\)/);
    assert.match(workerSrc, /p_expected_lease_token:/);
    assert.match(workerSrc, /p_expected_attempt_count:/);
    assert.match(workerSrc, /p_is_admin_override:\s*false/);
    pass('15. Scheduled Cron (worker.prep.ts) and Node interval wire reconcileUndispatchedReportOrders & fenced refunds');
  }

  // 16. Admin refund route requires actor identity & explicit auditable override
  {
    const adminSrc = fs.readFileSync(path.resolve('server/routes/adminInstantClarity.ts'), 'utf8');
    assert.match(adminSrc, /ADMIN_ACTOR_REQUIRED/);
    assert.match(adminSrc, /p_is_admin_override:\s*true/);
    assert.match(adminSrc, /p_actor_id:\s*actorId/);
    for (const outcome of [
      'recovery_hold_active',
      'currently_processing',
      'already_cancelled',
      'already_completed',
      'debit_unverified',
      'debit_cap_exceeded',
      'stale_lease_token',
      'stale_attempt_count',
    ]) {
      assert.match(adminSrc, new RegExp(`outcome === '${outcome}'`), `missing outcome mapping for ${outcome}`);
    }
    pass('16. Admin refund route enforces actor identity, explicit override & conflict outcome mapping');
  }

  // 17. Revised Migration 057 static SQL invariants (Items 1–4)
  {
    const sqlPath = path.resolve('supabase/migrations/057_instant_clarity_operational_stabilisation.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    // Item 1: shared verified-debit helper used by both cancel + refund RPCs
    assert.match(sql, /CREATE OR REPLACE FUNCTION public\.verify_report_order_debit\(/);
    assert.match(sql, /ct\.tx_type = 'report_order'/);
    assert.match(sql, /ct\.user_id = p_owner_id/);
    assert.match(sql, /ct\.amount < 0/);
    assert.match(sql, /ct\.tx_type = 'refund'/);
    assert.match(sql, /REVOKE ALL ON FUNCTION public\.verify_report_order_debit\(public\.report_orders, uuid, integer\)/);
    const verifyCallMatches = sql.match(/public\.verify_report_order_debit\(/g) || [];
    assert.ok(verifyCallMatches.length >= 2, 'both cancel and refund RPCs must call verify_report_order_debit');
    assert.match(sql, /ct\.reference_id = p_order\.batch_id::text/);

    // Item 2: drop exact 5-arg overload + 9-arg fenced/auditable refund RPC
    assert.match(
      sql,
      /DROP FUNCTION IF EXISTS public\.refund_report_order_atomic\(uuid,\s*text,\s*text,\s*timestamptz,\s*boolean\);/
    );
    assert.match(sql, /p_expected_lease_token text DEFAULT NULL/);
    assert.match(sql, /p_expected_attempt_count integer DEFAULT NULL/);
    assert.match(sql, /p_is_admin_override boolean DEFAULT false/);
    assert.match(sql, /p_actor_id uuid DEFAULT NULL/);
    assert.match(sql, /'admin_actor_required'/);
    assert.match(sql, /'recovery_hold_active'/);
    assert.match(sql, /'already_cancelled'/);
    assert.match(sql, /'stale_lease_token'/);
    assert.match(sql, /'stale_attempt_count'/);
    assert.match(sql, /Admin refund \[actor=/);

    // Item 3: collision-safe consultation_ref expansion
    assert.match(sql, /LEAST\(32,\s*12 \+ v_attempt \* 4\)/);
    assert.match(sql, /gen_random_uuid\(\)::text/);

    // Item 4: non-restrictive adaptive ci_config_json for canonical Custom Consultation template
    const ciJsonMatch = sql.match(/'(\{"domain":null,(?:[^']|'')+\})'::jsonb/);
    assert.ok(ciJsonMatch, 'custom template ci_config_json literal must exist');
    const ciJson = JSON.parse(ciJsonMatch[1].replace(/''/g, "'")) as Record<string, unknown>;
    assert.equal(ciJson.domain, null);
    assert.equal(ciJson.requiresTimingStack, false);
    assert.deepEqual(ciJson.pinnedModifiers, []);
    assert.deepEqual(ciJson.requiredVargas, []);
    assert.deepEqual(ciJson.requiredHouses, []);
    assert.deepEqual(ciJson.requiredKpCusps, []);
    assert.deepEqual(ciJson.requiredKarakas, []);
    assert.equal('sheetMode' in ciJson, false, 'ci_config_json must not hardcode sheetMode');
    assert.equal('includeTemporal' in ciJson, false, 'ci_config_json must not hardcode includeTemporal');
    assert.equal('traditionMode' in ciJson, false, 'ci_config_json must not hardcode traditionMode');

    pass('17. Revised Migration 057 static SQL invariants verified (NOT isolated PostgreSQL concurrency test)');
  }

  console.log(`\nAll ${results.length} stabilisation checks PASSED (offline mocks + static SQL assertions only).`);
  console.log('NOTE: Isolated PostgreSQL transaction/concurrency execution remains UNVERIFIED_EXTERNAL until run against a real PG/Supabase database.');
}

main().catch((err) => {
  console.error('\nFAIL:', err);
  process.exit(1);
});
