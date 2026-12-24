/**
 * Offline verification suite for Phase 01 — Migration 053, Explicit Ledger Links,
 * Operator Recovery Hold & Atomic Financial Integrity.
 *
 * IMPORTANT: All runtime tests below use in-memory/mocked adapters.
 * Genuine isolated PostgreSQL transaction tests (atomicity, rollback, concurrency,
 * deadlock-safety, anon/authenticated RPC rejection) remain UNVERIFIED_EXTERNAL
 * until run against a real isolated PostgreSQL instance.
 *
 * Run: npx tsx scripts/verifyPhase01AtomicFinance.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  placeBatchOrdersWithDeps,
  placeSingleOrderWithDeps,
  type CheckoutCatalogRow,
  type CheckoutOrderRecord,
  type CheckoutPersistenceAdapter,
  type CheckoutProfileRow,
} from '../server/services/instantClarityCheckout';
import {
  processReportOrderWithDeps,
  recoverStaleReportOrdersWithDeps,
  type ReportOrderRecord,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';
import { createInMemoryToolkitRepository } from '../server/services/analyticalToolkit';

let passed = 0;

async function test(label: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`PASS [${passed}] ${label}`);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function makeBaseCatalog(): Record<string, CheckoutCatalogRow> {
  return {
    cat_1: {
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'marriage-timing',
      name: 'Marriage Timing',
      category: 'Marriage',
      price_credits: 15000,
      is_active: true,
      topic_slug: 'marriage',
      requires_synastry: false,
      intake_schema_json: [],
    },
    cat_2: {
      id: '22222222-2222-4222-8222-222222222222',
      slug: 'career-timing',
      name: 'Career Timing',
      category: 'Career',
      price_credits: 10000,
      is_active: true,
      topic_slug: 'career',
      requires_synastry: false,
      intake_schema_json: [],
    },
  };
}

function makeBaseProfile(): CheckoutProfileRow {
  return {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    user_id: 'user_p01',
    name: 'Aarav',
    is_activated: true,
    birth_date: '1991-05-14',
    birth_time: '08:30',
    birth_city: 'Jaipur',
    birth_country: 'India',
  };
}

function makeMinimalWorkerAdapter(
  overrides: Partial<ReportWorkerPersistenceAdapter>
): ReportWorkerPersistenceAdapter {
  return {
    isLlmConfigured: async () => true,
    getOrder: async () => null,
    getProfile: async () => null,
    getCatalogItem: async () => null,
    getUser: async () => null,
    updateOrder: async () => {},
    refundCredits: async () => {
      throw new Error('Unexpected legacy refundCredits call');
    },
    getToolkitRepository: () => createInMemoryToolkitRepository([]),
    getTransitsText: async () => '',
    getRuntimeConfig: async () => ({ consultationModel: 'test', reportPassMaxTokens: 1000 }),
    resolveRecipe: async () => null,
    resolvePromptBodies: async () => ({}),
    completeLlmPass: async () => {
      throw new Error('Unexpected LLM call');
    },
    generateFollowups: async () => [],
    buildAndUploadPdf: async () => {},
    createReportFollowupConversation: async () => null,
    sendReadyEmail: async () => {},
    ...overrides,
  };
}

async function main() {
  const migrationPath = path.resolve(
    process.cwd(),
    'supabase/migrations/053_instant_clarity_durable_execution_and_atomic_finance.sql'
  );
  const migrationSql = fs.readFileSync(migrationPath, 'utf8');
  const workerSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/workers/reportWorker.ts'),
    'utf8'
  );
  const adminSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/routes/adminInstantClarity.ts'),
    'utf8'
  );
  const checkoutSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/services/instantClarityCheckout.ts'),
    'utf8'
  );
  const migration051 = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/migrations/051_lock_wallet_rpcs_and_privileges.sql'),
    'utf8'
  );

  // ── 1. Static SQL security & schema assertions ─────────────────────────────
  await test('Migration 053 includes all required ledger, recovery_hold, durable, notification & ETA columns', () => {
    for (const col of [
      'charge_tx_id',
      'charge_reference_id',
      'refund_tx_id',
      'recovery_hold',
      'recovery_hold_reason',
      'recovery_hold_at',
      'queued_at',
      'dispatched_at',
      'last_progress_at',
      'stage_key',
      'stage_started_at',
      'lease_token',
      'checkpoint_json',
      'cost_is_partial',
      'notification_status',
      'notification_attempt_count',
      'notification_last_attempt_at',
      'notification_sent_at',
      'notification_provider_message_id',
      'notification_idempotency_key',
      'notification_last_error',
      'estimated_duration_ms',
      'eta_computed_at',
    ]) {
      assert.match(migrationSql, new RegExp(`ADD COLUMN IF NOT EXISTS\\s+${col}\\b`), `Missing column ${col}`);
    }
    assert.match(migrationSql, /to_regclass\('public\.report_order_traces'\)/);
    assert.match(migrationSql, /ADD COLUMN IF NOT EXISTS\s+is_final\b/);
    assert.match(migrationSql, /ADD COLUMN IF NOT EXISTS\s+updated_at\b/);
    assert.match(migrationSql, /ADD COLUMN IF NOT EXISTS\s+attempt_number\b/);
    assert.match(migrationSql, /trg_prevent_final_report_order_trace_mutation/);
    assert.match(
      migrationSql,
      /idx_report_orders_unheld_recovery_scan[\s\S]*recovery_hold\s*=\s*false/
    );
    assert.match(migrationSql, /idx_report_orders_eta_history/);
    assert.match(migrationSql, /idx_report_orders_charge_tx_id/);
    assert.match(migrationSql, /idx_report_orders_refund_tx_id/);
  });

  await test('Migration 053 RPCs enforce SECURITY DEFINER, safe search_path, deadlock-safe lock order, and service_role-only EXECUTE', () => {
    for (const fnSig of [
      'public.refund_report_order_atomic(uuid, text, text, timestamptz, boolean)',
      'public.create_report_orders_atomic(uuid, jsonb, text, boolean, text)',
    ]) {
      const escaped = fnSig.replace(/[().]/g, '\\$&').replace(/,\s*/g, ',\\s*');
      assert.match(
        migrationSql,
        new RegExp(`REVOKE EXECUTE ON FUNCTION\\s+${escaped}\\s+FROM PUBLIC,\\s*anon,\\s*authenticated;`),
        `Missing REVOKE on ${fnSig}`
      );
      assert.match(
        migrationSql,
        new RegExp(`GRANT EXECUTE ON FUNCTION\\s+${escaped}\\s+TO service_role;`),
        `Missing GRANT service_role on ${fnSig}`
      );
    }

    // Both RPCs must be SECURITY DEFINER + SET search_path = public
    const secDefMatches = migrationSql.match(/SECURITY DEFINER/g) || [];
    assert.ok(secDefMatches.length >= 2, 'Both atomic RPCs must be SECURITY DEFINER');
    const searchPathMatches = migrationSql.match(/SET search_path = public/g) || [];
    assert.ok(searchPathMatches.length >= 3, 'RPCs and trigger fn must set search_path = public');

    // Verify deadlock-safe lock order inside refund_report_order_atomic: users FOR UPDATE before report_orders FOR UPDATE
    const refundBody = migrationSql.slice(
      migrationSql.indexOf('CREATE OR REPLACE FUNCTION public.refund_report_order_atomic')
    );
    const usersLockIdx = refundBody.indexOf('FROM public.users');
    const ordersLockIdx = refundBody.indexOf('FROM public.report_orders\n  WHERE id = p_order_id\n  FOR UPDATE');
    assert.ok(usersLockIdx > 0 && ordersLockIdx > usersLockIdx, 'users row must be locked before report_orders row');

    // Verify advisory lock for concurrent idempotency in checkout RPC
    assert.match(migrationSql, /pg_advisory_xact_lock\(/);

    // Verify Migration 051 locks remain untouched on disk
    assert.match(migration051, /REVOKE EXECUTE ON FUNCTION public\.deduct_user_credits/);
    assert.match(migration051, /REVOKE EXECUTE ON FUNCTION public\.grant_user_credits/);
  });

  // ── 2. Atomic Checkout Tests (mocked adapter) ──────────────────────────────
  await test('Single atomic checkout links charge_tx_id & charge_reference_id = order.id and enqueues once', async () => {
    const catalog = makeBaseCatalog();
    const profile = makeBaseProfile();
    const enqueued: string[] = [];
    const funnelEvents: number[] = [];
    let legacyDeductCalled = false;
    let legacyInsertCalled = false;
    const atomicOrderId = '99999999-9999-4999-8999-999999999991';
    const atomicTxId = '88888888-8888-4888-8888-888888888881';

    const deps: CheckoutPersistenceAdapter = {
      isLlmConfigured: async () => true,
      isAstrologyApiConfigured: () => true,
      findOrdersByIdempotencyKeys: async () => [],
      getCatalogItem: async (id) => Object.values(catalog).find((c) => c.id === id) ?? null,
      getProfileById: async () => ({ ...profile }),
      compileAndActivateProfile: async () => {},
      executeAtomicCheckout: async ({ isBatch, items, idempotencyKey }) => {
        assert.equal(isBatch, false);
        assert.equal(items.length, 1);
        assert.equal(idempotencyKey, 'idem_single_1');
        return {
          ok: true,
          idempotentReplay: false,
          batchId: null,
          totalCreditsCharged: 15000,
          chargeTxId: atomicTxId,
          chargeReferenceId: atomicOrderId,
          orders: [
            {
              id: atomicOrderId,
              user_id: 'user_p01',
              profile_id: profile.id,
              report_catalog_id: catalog.cat_1.id,
              astrology_mode: 'vedic',
              credits_charged: 15000,
              status: 'queued',
              charge_tx_id: atomicTxId,
              charge_reference_id: atomicOrderId,
            },
          ],
        };
      },
      deductCredits: async () => {
        legacyDeductCalled = true;
        return { ok: true };
      },
      refundCredits: async () => {},
      insertOrder: async () => {
        legacyInsertCalled = true;
        return { data: null };
      },
      recordFunnelEvent: async () => {
        funnelEvents.push(1);
      },
      enqueueOrder: (oid) => enqueued.push(oid),
    };

    const res = await placeSingleOrderWithDeps(
      {
        item: { reportCatalogId: catalog.cat_1.id, profileId: profile.id },
        actor: { id: 'user_p01', creditsBalance: 50000 },
        idempotencyKey: 'idem_single_1',
        appOrigin: 'https://app.cosmiccouncil.pro',
      },
      deps
    );

    assert.equal(res.ok, true);
    assert.equal(res.httpStatus, 201);
    assert.equal(res.chargeTxId, atomicTxId);
    assert.equal(res.chargeReferenceId, atomicOrderId);
    assert.equal(res.orders?.[0].charge_reference_id, res.orders?.[0].id);
    assert.equal(legacyDeductCalled, false);
    assert.equal(legacyInsertCalled, false);
    assert.deepEqual(enqueued, [atomicOrderId]);
    assert.equal(funnelEvents.length, 1);
  });

  await test('Batch atomic checkout shares batch_id, charge_tx_id, and charge_reference_id = batch_id', async () => {
    const catalog = makeBaseCatalog();
    const profile = makeBaseProfile();
    const enqueued: string[] = [];
    const batchId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const chargeTxId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

    const deps: CheckoutPersistenceAdapter = {
      isLlmConfigured: async () => true,
      isAstrologyApiConfigured: () => true,
      findOrdersByIdempotencyKeys: async () => [],
      getCatalogItem: async (id) => Object.values(catalog).find((c) => c.id === id) ?? null,
      getProfileById: async () => ({ ...profile }),
      compileAndActivateProfile: async () => {},
      executeAtomicCheckout: async ({ isBatch, items }) => {
        assert.equal(isBatch, true);
        assert.equal(items.length, 2);
        return {
          ok: true,
          idempotentReplay: false,
          batchId,
          totalCreditsCharged: 25000,
          chargeTxId,
          chargeReferenceId: batchId,
          orders: [
            {
              id: 'ord_b1',
              user_id: 'user_p01',
              profile_id: profile.id,
              report_catalog_id: catalog.cat_1.id,
              batch_id: batchId,
              charge_tx_id: chargeTxId,
              charge_reference_id: batchId,
              credits_charged: 15000,
              status: 'queued',
            },
            {
              id: 'ord_b2',
              user_id: 'user_p01',
              profile_id: profile.id,
              report_catalog_id: catalog.cat_2.id,
              batch_id: batchId,
              charge_tx_id: chargeTxId,
              charge_reference_id: batchId,
              credits_charged: 10000,
              status: 'queued',
            },
          ],
        };
      },
      deductCredits: async () => {
        throw new Error('Legacy deductCredits must not run when executeAtomicCheckout is present');
      },
      refundCredits: async () => {},
      insertOrder: async () => {
        throw new Error('Legacy insertOrder must not run when executeAtomicCheckout is present');
      },
      recordFunnelEvent: async () => {},
      enqueueOrder: (oid) => enqueued.push(oid),
    };

    const res = await placeBatchOrdersWithDeps(
      {
        items: [
          { reportCatalogId: catalog.cat_1.id, profileId: profile.id },
          { reportCatalogId: catalog.cat_2.id, profileId: profile.id },
        ],
        actor: { id: 'user_p01', creditsBalance: 50000 },
        idempotencyKey: 'idem_batch_1',
        appOrigin: 'https://app.cosmiccouncil.pro',
      },
      deps
    );

    assert.equal(res.ok, true);
    assert.equal(res.httpStatus, 201);
    assert.equal(res.batchId, batchId);
    assert.equal(res.chargeReferenceId, batchId);
    assert.equal(res.chargeTxId, chargeTxId);
    assert.equal(res.orders?.length, 2);
    assert.equal(res.orders?.[0].charge_tx_id, res.orders?.[1].charge_tx_id);
    assert.deepEqual(enqueued, ['ord_b1', 'ord_b2']);
  });

  await test('Atomic checkout RPC error fails closed (500) without falling back to non-atomic two-step deduction', async () => {
    const catalog = makeBaseCatalog();
    const profile = makeBaseProfile();
    let deductCalled = false;
    let insertCalled = false;
    let enqueued = 0;

    const deps: CheckoutPersistenceAdapter = {
      isLlmConfigured: async () => true,
      isAstrologyApiConfigured: () => true,
      findOrdersByIdempotencyKeys: async () => [],
      getCatalogItem: async (id) => Object.values(catalog).find((c) => c.id === id) ?? null,
      getProfileById: async () => ({ ...profile }),
      compileAndActivateProfile: async () => {},
      executeAtomicCheckout: async () => ({
        ok: false,
        outcome: 'rpc_error',
        httpStatus: 500,
        error: 'Simulated DB rollback',
      }),
      deductCredits: async () => {
        deductCalled = true;
        return { ok: true };
      },
      refundCredits: async () => {},
      insertOrder: async () => {
        insertCalled = true;
        return { data: null };
      },
      recordFunnelEvent: async () => {},
      enqueueOrder: () => {
        enqueued += 1;
      },
    };

    const res = await placeSingleOrderWithDeps(
      {
        item: { reportCatalogId: catalog.cat_1.id, profileId: profile.id },
        actor: { id: 'user_p01', creditsBalance: 50000 },
        appOrigin: 'https://app.cosmiccouncil.pro',
      },
      deps
    );

    assert.equal(res.ok, false);
    assert.equal(res.httpStatus, 500);
    assert.equal(deductCalled, false);
    assert.equal(insertCalled, false);
    assert.equal(enqueued, 0);
  });

  await test('Atomic checkout idempotent replay returns 200 and does NOT re-enqueue or double-emit funnel events', async () => {
    const catalog = makeBaseCatalog();
    const profile = makeBaseProfile();
    let enqueued = 0;
    let funnelCalls = 0;

    const deps: CheckoutPersistenceAdapter = {
      isLlmConfigured: async () => true,
      isAstrologyApiConfigured: () => true,
      findOrdersByIdempotencyKeys: async () => [],
      getCatalogItem: async (id) => Object.values(catalog).find((c) => c.id === id) ?? null,
      getProfileById: async () => ({ ...profile }),
      compileAndActivateProfile: async () => {},
      executeAtomicCheckout: async () => ({
        ok: true,
        idempotentReplay: true,
        batchId: null,
        totalCreditsCharged: 15000,
        chargeTxId: 'tx_existing',
        chargeReferenceId: 'ord_existing',
        orders: [
          {
            id: 'ord_existing',
            user_id: 'user_p01',
            profile_id: profile.id,
            report_catalog_id: catalog.cat_1.id,
            charge_tx_id: 'tx_existing',
            charge_reference_id: 'ord_existing',
            credits_charged: 15000,
            status: 'queued',
          },
        ],
      }),
      deductCredits: async () => ({ ok: true }),
      refundCredits: async () => {},
      insertOrder: async () => ({ data: null }),
      recordFunnelEvent: async () => {
        funnelCalls += 1;
      },
      enqueueOrder: () => {
        enqueued += 1;
      },
    };

    const res = await placeSingleOrderWithDeps(
      {
        item: { reportCatalogId: catalog.cat_1.id, profileId: profile.id },
        actor: { id: 'user_p01', creditsBalance: 50000 },
        idempotencyKey: 'idem_replay',
        appOrigin: 'https://app.cosmiccouncil.pro',
      },
      deps
    );

    assert.equal(res.ok, true);
    assert.equal(res.httpStatus, 200);
    assert.equal(res.idempotentReplay, true);
    assert.equal(enqueued, 0);
    assert.equal(funnelCalls, 0);
  });

  await test('Legacy mock checkout path uses pre-generated order UUID (never catalogItem.id) as charge reference', async () => {
    const catalog = makeBaseCatalog();
    const profile = makeBaseProfile();
    let deductRef = '';
    let insertedId = '';
    let insertedChargeRef = '';

    const deps: CheckoutPersistenceAdapter = {
      isLlmConfigured: async () => true,
      isAstrologyApiConfigured: () => true,
      findOrdersByIdempotencyKeys: async () => [],
      getCatalogItem: async (id) => Object.values(catalog).find((c) => c.id === id) ?? null,
      getProfileById: async () => ({ ...profile }),
      compileAndActivateProfile: async () => {},
      deductCredits: async ({ referenceId }) => {
        deductRef = referenceId;
        return { ok: true };
      },
      refundCredits: async () => {},
      insertOrder: async (payload) => {
        insertedId = String(payload.id || '');
        insertedChargeRef = String(payload.charge_reference_id || '');
        return {
          data: {
            id: insertedId,
            user_id: String(payload.user_id),
            profile_id: String(payload.profile_id),
            report_catalog_id: String(payload.report_catalog_id),
            charge_reference_id: insertedChargeRef,
            credits_charged: Number(payload.credits_charged),
            status: 'queued',
          },
        };
      },
      recordFunnelEvent: async () => {},
      enqueueOrder: () => {},
    };

    const res = await placeSingleOrderWithDeps(
      {
        item: { reportCatalogId: catalog.cat_1.id, profileId: profile.id },
        actor: { id: 'user_p01', creditsBalance: 50000 },
        appOrigin: 'https://app.cosmiccouncil.pro',
      },
      deps
    );

    assert.equal(res.ok, true);
    assert.match(deductRef, UUID_RE);
    assert.notEqual(deductRef, catalog.cat_1.id);
    assert.equal(deductRef, insertedId);
    assert.equal(deductRef, insertedChargeRef);
  });

  // ── 3. Atomic Refund & Recovery Hold Tests (mocked adapter) ────────────────
  await test('recoverStaleReportOrdersWithDeps skips recovery_hold=true, blocks test order refunds, uses atomic refund RPC, and handles already_refunded', async () => {
    const staleHeld: ReportOrderRecord = {
      id: '14ce9d8f-3d71-4dc9-905d-b72d83c2c04b',
      user_id: 'user_live',
      profile_id: 'prof_live',
      report_catalog_id: 'cat_marriage',
      credits_charged: 15000,
      status: 'processing',
      attempt_count: 3,
      max_attempts: 3,
      recovery_hold: true,
    };
    const staleTestOrder: ReportOrderRecord = {
      id: 'ord_test_exhausted',
      user_id: 'user_admin',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_marriage',
      credits_charged: 0,
      status: 'processing',
      attempt_count: 3,
      max_attempts: 3,
      is_test_order: true,
      recovery_hold: false,
    };
    const staleNormal: ReportOrderRecord = {
      id: 'ord_normal_exhausted',
      user_id: 'user_1',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_marriage',
      credits_charged: 5000,
      status: 'processing',
      attempt_count: 3,
      max_attempts: 3,
      recovery_hold: false,
    };
    const staleAlreadyRefunded: ReportOrderRecord = {
      id: 'ord_already_refunded',
      user_id: 'user_1',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_marriage',
      credits_charged: 5000,
      status: 'processing',
      attempt_count: 3,
      max_attempts: 3,
      recovery_hold: false,
    };
    const staleRpcFail: ReportOrderRecord = {
      id: 'ord_rpc_fail',
      user_id: 'user_1',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_marriage',
      credits_charged: 5000,
      status: 'processing',
      attempt_count: 3,
      max_attempts: 3,
      recovery_hold: false,
    };

    const requeuedCalls: string[] = [];
    const atomicRefundCalls: string[] = [];
    const testOrderUpdates: Array<{ id: string; fields: Record<string, unknown> }> = [];
    let legacyTryMarkCalled = false;

    const deps = makeMinimalWorkerAdapter({
      listExpiredLeaseOrders: async () => [
        staleHeld,
        staleTestOrder,
        staleNormal,
        staleAlreadyRefunded,
        staleRpcFail,
      ],
      requeueOrder: async (oid) => {
        requeuedCalls.push(oid);
        return true;
      },
      updateOrder: async (oid, fields) => {
        testOrderUpdates.push({ id: oid, fields });
      },
      tryMarkRefunded: async () => {
        legacyTryMarkCalled = true;
        return true;
      },
      refundOrderAtomic: async ({ orderId }) => {
        atomicRefundCalls.push(orderId);
        if (orderId === staleNormal.id) {
          return {
            ok: true,
            outcome: 'refunded',
            refundTxId: 'tx_ref_1',
            creditsRefunded: 5000,
            balanceAfter: 10000,
          };
        }
        if (orderId === staleAlreadyRefunded.id) {
          return { ok: false, outcome: 'already_refunded' };
        }
        return { ok: false, outcome: 'rpc_error', error: 'Simulated transient DB failure' };
      },
    });

    const summary = await recoverStaleReportOrdersWithDeps(deps, {
      recoveryConfig: {
        mode: 'active',
        cronEnabled: true,
        excludedOrderIds: new Set(),
        minCreatedAtIso: null,
      },
    });
    assert.deepEqual(summary.heldSkipped, [staleHeld.id]);
    assert.deepEqual(summary.requeued, []);
    assert.deepEqual(summary.refunded, [staleNormal.id]);
    assert.deepEqual(summary.alreadyFinalized, [staleTestOrder.id, staleAlreadyRefunded.id]);
    assert.deepEqual(requeuedCalls, []);
    assert.deepEqual(atomicRefundCalls, [
      staleNormal.id,
      staleAlreadyRefunded.id,
      staleRpcFail.id,
    ]);
    assert.equal(legacyTryMarkCalled, false);
    assert.equal(testOrderUpdates.length, 1);
    assert.equal(testOrderUpdates[0].id, staleTestOrder.id);
    assert.equal(testOrderUpdates[0].fields.status, 'failed');
  });

  await test('processReportOrderWithDeps refuses to execute orders on recovery_hold', async () => {
    const heldOrder: ReportOrderRecord = {
      id: '14ce9d8f-3d71-4dc9-905d-b72d83c2c04b',
      user_id: 'user_live',
      profile_id: 'prof_live',
      report_catalog_id: 'cat_marriage',
      credits_charged: 15000,
      status: 'processing',
      recovery_hold: true,
    };
    const res = await processReportOrderWithDeps(
      heldOrder.id,
      makeMinimalWorkerAdapter({
        getOrder: async () => heldOrder,
      })
    );
    assert.equal(res.ok, false);
    assert.match(res.error || '', /recovery hold/i);
  });

  await test('Static verification: reportWorker & adminInstantClarity enforce fail-closed recovery_hold and atomic refund RPC', () => {
    // listExpiredLeaseOrders must filter recovery_hold=false and return [] on missing column
    assert.match(
      workerSrc,
      /async listExpiredLeaseOrders[\s\S]*?\.eq\('recovery_hold',\s*false\)[\s\S]*?fail-closed[\s\S]*?return \[\];/
    );
    // requeueOrder must filter recovery_hold=false
    assert.match(
      workerSrc,
      /async requeueOrder[\s\S]*?\.eq\('recovery_hold',\s*false\)/
    );
    // adminInstantClarity retry must return 409 RECOVERY_HOLD_ACTIVE
    assert.match(adminSrc, /RECOVERY_HOLD_ACTIVE/);
    // adminInstantClarity refund must use refund_report_order_atomic and NOT fall back to grant_user_credits
    const refundRouteIdx = adminSrc.indexOf("router.post('/orders/:id/refund'");
    const recoverRouteIdx = adminSrc.indexOf("router.post('/orders/recover-stale'");
    const refundRouteBody = adminSrc.slice(refundRouteIdx, recoverRouteIdx);
    assert.match(refundRouteBody, /refund_report_order_atomic/);
    assert.doesNotMatch(refundRouteBody, /grant_user_credits/);
    // checkout adapter must call create_report_orders_atomic and fail closed on RPC error
    assert.match(checkoutSrc, /create_report_orders_atomic/);
    assert.match(checkoutSrc, /Atomic checkout RPC failed \(no fallback\)/);
  });

  console.log(`\nALL ${passed} PHASE 01 OFFLINE CHECKS PASSED`);
  console.log('NOTE: Genuine isolated PostgreSQL transaction tests remain UNVERIFIED_EXTERNAL.');
}

main().catch((err) => {
  console.error('PHASE 01 VERIFICATION FAILED:', err);
  process.exit(1);
});
