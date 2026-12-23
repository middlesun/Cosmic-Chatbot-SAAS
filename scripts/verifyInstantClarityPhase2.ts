/**
 * Offline verification suite for Instant Clarity — Phase 2
 *
 * Tests all 3 commercial launch blocker fixes + mandatory Verification/AutoCorrect
 * + decoupled PDF + persistent Turn 2+ Report-to-Chat context:
 *  (a) Duplicate idempotency_key returns HTTP 200 existing order without double-charging
 *  (b) Atomic 2-order batch checkout + independent terminal failure refund (zero double-refund)
 *  (c) Custom consultation without accepted scope returns 409 CUSTOM_SCOPE_NOT_ACCEPTED (0 charges)
 *  (d) Durable DB lease claim & expired lease recovery (re-queue vs exhausted terminal refund)
 *  (e) Mandatory Verifier/AutoCorrect catches (0-100 score), 85% probability, Rahu/Ketu 0, missing deliverable
 *  (f) Decoupled web-first completion succeeds (status=completed, capsule populated) even when PDF fails (pdf_status=failed) + token/cost capture
 *  (g) Persistent multi-turn Report-to-Chat loader uses conversations.linked_report_id, enforces ownership, omits step_outputs_json, injects PRIOR INSTANT CLARITY ANALYSIS CONTEXT
 *
 * Run: npx tsx scripts/verifyInstantClarityPhase2.ts
 * ZERO live paid API calls, ZERO live Supabase writes.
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
  createInMemoryToolkitRepository,
} from '../server/services/analyticalToolkit';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';
import {
  claimReportOrderLeaseWithDeps,
  processReportOrderWithDeps,
  recoverStaleReportOrdersWithDeps,
  type ReportCatalogRecord,
  type ReportOrderRecord,
  type ReportProfileRecord,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';
import {
  verifyAndAutoCorrectConsultation,
} from '../server/services/instantClarityVerification';
import {
  loadLinkedReportContextForTurn,
  type LinkedReportLookupAdapter,
} from '../server/routes/chat';
import {
  formatPriorInstantClarityContextBlock,
} from '../server/services/geminiOrchestrator';
import type { ConsultationDeliverable } from '../lib/instantClaritySchema';

let passed = 0;

async function test(label: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`PASS [${passed}] ${label}`);
}

function loadChris4Fixture(): {
  profile: ReportProfileRecord;
  legacyProfile: SavedProfileBridgeInput;
} {
  const raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  ) as Record<string, unknown>;
  const input = (raw.input ?? raw) as Record<string, unknown>;
  const vedic = (raw.vedic_calculate ?? raw.vedic ?? raw.chart_data ?? raw) as Record<string, unknown>;
  const planets = Array.isArray(vedic.planets) ? vedic.planets : [];
  const houses = Array.isArray(vedic.houses) ? vedic.houses : [];

  const chartJson = {
    meta: { astrologyProvider: 'freeastroapi', nodeConvention: 'mean' },
    planets,
    houses,
    ascendant: vedic.ascendant ?? planets.find((p: Record<string, unknown>) => p.name === 'Ascendant'),
    vargas: vedic.vargas,
    ashtakavarga: vedic.ashtakavarga,
    yogas: vedic.yogas,
    vimshottariDasha: vedic.vimshottari_dasha ?? vedic.dashas,
  };

  const legacyProfile: SavedProfileBridgeInput = {
    id: 'prof_chris4_ic_p2',
    name: 'Chris 4',
    short_name: 'Chris4',
    is_default: true,
    birth_date: String(input.birth_date || '1986-04-15'),
    birth_time: String(input.birth_time || '14:30:00'),
    birth_city: String(input.city || 'London'),
    birth_state: null,
    birth_country: String(input.country || 'United Kingdom'),
    latitude: Number(input.latitude ?? 51.5074),
    longitude: Number(input.longitude ?? -0.1278),
    timezone_offset: Number(input.timezone_offset ?? 1),
    is_activated: true,
    updated_at: '2026-12-05T00:00:00.000Z',
    chart_json: chartJson as unknown as SavedProfileBridgeInput['chart_json'],
  };

  const profile: ReportProfileRecord = {
    id: legacyProfile.id,
    user_id: 'user_ic_p2',
    name: legacyProfile.name,
    short_name: legacyProfile.short_name,
    is_default: true,
    birth_date: legacyProfile.birth_date,
    birth_time: legacyProfile.birth_time,
    birth_city: legacyProfile.birth_city,
    birth_state: legacyProfile.birth_state,
    birth_country: legacyProfile.birth_country,
    latitude: legacyProfile.latitude,
    longitude: legacyProfile.longitude,
    timezone_offset: legacyProfile.timezone_offset,
    is_activated: true,
    updated_at: legacyProfile.updated_at,
    chart_json: chartJson as Record<string, unknown>,
  };

  return { profile, legacyProfile };
}

function createInMemoryCheckoutHarness() {
  const orders: CheckoutOrderRecord[] = [];
  const deductCalls: Array<{ userId: string; amount: number; referenceId: string }> = [];
  const refundCalls: Array<{ userId: string; amount: number; referenceId: string }> = [];
  const enqueued: string[] = [];
  const events: Array<{ productSlug?: string | null; metadata?: Record<string, unknown> }> = [];
  let seq = 0;

  const catalog: Record<string, CheckoutCatalogRow> = {
    cat_marriage: {
      id: 'cat_marriage',
      slug: 'marriage-timing',
      name: 'Marriage Timing Deep Analysis',
      category: 'Marriage',
      price_credits: 5000,
      is_active: true,
      topic_slug: 'marriage',
      requires_synastry: false,
      intake_schema_json: [
        { id: 'relationship_status', label: 'Current relationship status', type: 'text', required: true },
      ],
    },
    cat_synastry: {
      id: 'cat_synastry',
      slug: 'synastry-compatibility',
      name: 'Dual-Chart Synastry Audit',
      category: 'Marriage',
      price_credits: 7500,
      is_active: true,
      topic_slug: 'married-life',
      requires_synastry: true,
      intake_schema_json: [],
    },
    cat_custom: {
      id: 'cat_custom',
      slug: 'custom-question',
      name: 'Custom Consultation',
      category: 'Custom',
      price_credits: 0,
      is_active: true,
      is_custom_order_template: true,
      intake_schema_json: [],
    },
  };

  const profiles: Record<string, CheckoutProfileRow> = {
    prof_a: {
      id: 'prof_a',
      user_id: 'user_1',
      name: 'Aarav',
      is_activated: true,
      birth_date: '1991-05-14',
      birth_time: '08:30',
      birth_city: 'Jaipur',
      birth_country: 'India',
    },
    prof_b: {
      id: 'prof_b',
      user_id: 'user_1',
      name: 'Meera',
      is_activated: false,
      birth_date: '1993-09-22',
      birth_time: '16:10',
      birth_city: 'Pune',
      birth_country: 'India',
    },
    prof_other: {
      id: 'prof_other',
      user_id: 'user_stranger',
      name: 'Stranger',
      is_activated: true,
      birth_date: '1990-01-01',
      birth_time: '10:00',
      birth_city: 'Delhi',
      birth_country: 'India',
    },
  };

  const compiledProfiles: string[] = [];

  const deps: CheckoutPersistenceAdapter = {
    isLlmConfigured: async () => true,
    isAstrologyApiConfigured: () => true,
    findOrdersByIdempotencyKeys: async (userId, keys) =>
      orders.filter((o) => o.user_id === userId && o.idempotency_key && keys.includes(o.idempotency_key)),
    getCatalogItem: async (id) => catalog[id] ?? null,
    getCustomTemplateCatalogItem: async () => catalog.cat_custom,
    getProfileById: async (id) => (profiles[id] ? { ...profiles[id] } : null),
    compileAndActivateProfile: async (p) => {
      compiledProfiles.push(p.id);
      profiles[p.id].is_activated = true;
    },
    deductCredits: async ({ userId, amount, referenceId }) => {
      deductCalls.push({ userId, amount, referenceId });
      return { ok: true };
    },
    refundCredits: async ({ userId, amount, referenceId }) => {
      refundCalls.push({ userId, amount, referenceId });
    },
    insertOrder: async (payload) => {
      seq += 1;
      const rec: CheckoutOrderRecord = {
        id: `ord_${seq}`,
        user_id: String(payload.user_id),
        profile_id: String(payload.profile_id),
        partner_profile_id: (payload.partner_profile_id as string | null) ?? null,
        report_catalog_id: String(payload.report_catalog_id),
        astrology_mode: (payload.astrology_mode as string | null) ?? 'vedic',
        user_questions: (payload.user_questions as string | null) ?? null,
        intake_answers_json: (payload.intake_answers_json as Record<string, unknown> | null) ?? null,
        custom_question_text: (payload.custom_question_text as string | null) ?? null,
        custom_scope_accepted_at: (payload.custom_scope_accepted_at as string | null) ?? null,
        idempotency_key: (payload.idempotency_key as string | null) ?? null,
        batch_id: (payload.batch_id as string | null) ?? null,
        credits_charged: Number(payload.credits_charged || 0),
        status: String(payload.status || 'queued'),
        pdf_status: String(payload.pdf_status || 'pending'),
        created_at: new Date().toISOString(),
      };
      orders.push(rec);
      return { data: rec };
    },
    deleteOrdersByIds: async (ids) => {
      for (const id of ids) {
        const idx = orders.findIndex((o) => o.id === id);
        if (idx >= 0) orders.splice(idx, 1);
      }
    },
    recordFunnelEvent: async ({ productSlug, metadata }) => {
      events.push({ productSlug, metadata });
    },
    enqueueOrder: (orderId) => {
      enqueued.push(orderId);
    },
  };

  return { orders, deductCalls, refundCalls, enqueued, events, compiledProfiles, deps };
}

function createInMemoryWorkerStore(initialOrders: ReportOrderRecord[]) {
  const store = new Map<string, Record<string, unknown>>();
  for (const o of initialOrders) {
    store.set(o.id, { ...o });
  }
  const refunds: Array<{ orderId: string; userId: string; amount: number }> = [];
  const heartbeats: string[] = [];

  const getRow = (id: string) => store.get(id) ?? null;

  const methods: Pick<
    ReportWorkerPersistenceAdapter,
    | 'getOrder'
    | 'updateOrder'
    | 'refundCredits'
    | 'tryMarkRefunded'
    | 'claimOrderLease'
    | 'heartbeatOrderLease'
    | 'listExpiredLeaseOrders'
    | 'requeueOrder'
  > = {
    getOrder: async (id) => {
      const r = getRow(id);
      return r ? ({ ...r } as unknown as ReportOrderRecord) : null;
    },
    updateOrder: async (id, fields) => {
      const r = getRow(id);
      if (!r) return;
      Object.assign(r, fields);
    },
    refundCredits: async ({ userId, amount, orderId }) => {
      refunds.push({ orderId, userId, amount });
    },
    tryMarkRefunded: async (orderId, reason, refundedAtIso) => {
      const r = getRow(orderId);
      if (!r || r.refunded_at) return false;
      r.status = 'failed';
      r.progress_step = 'Failed — credits refunded automatically';
      r.error_message = reason;
      r.refunded_at = refundedAtIso;
      r.lease_owner = null;
      r.lease_expires_at = null;
      return true;
    },
    claimOrderLease: async (orderId, workerId, leaseSeconds) => {
      const r = getRow(orderId);
      if (!r) return null;
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const expiresMs = r.lease_expires_at ? Date.parse(String(r.lease_expires_at)) : NaN;
      const isExpired = !Number.isFinite(expiresMs) || expiresMs < nowMs;
      const attempts = Number(r.attempt_count || 0);
      const maxAttempts = Math.max(1, Number(r.max_attempts || 3));
      const canClaim =
        (r.status === 'queued' && (isExpired || !r.lease_owner)) ||
        (r.status === 'processing' && isExpired);
      if (!canClaim || attempts >= maxAttempts) return null;
      r.status = 'processing';
      r.lease_owner = workerId;
      r.lease_expires_at = new Date(nowMs + leaseSeconds * 1000).toISOString();
      r.last_heartbeat_at = nowIso;
      r.attempt_count = attempts + 1;
      return { ...r } as unknown as ReportOrderRecord;
    },
    heartbeatOrderLease: async (orderId, workerId, leaseSeconds) => {
      const r = getRow(orderId);
      if (!r || r.lease_owner !== workerId) return false;
      const nowMs = Date.now();
      r.last_heartbeat_at = new Date(nowMs).toISOString();
      r.lease_expires_at = new Date(nowMs + leaseSeconds * 1000).toISOString();
      heartbeats.push(orderId);
      return true;
    },
    listExpiredLeaseOrders: async (nowIso, limit = 25) => {
      const nowMs = Date.parse(nowIso);
      const out: ReportOrderRecord[] = [];
      for (const r of store.values()) {
        if (r.status !== 'processing' && r.status !== 'queued') continue;
        if (!r.lease_expires_at) continue;
        if (Date.parse(String(r.lease_expires_at)) < nowMs) {
          out.push({ ...r } as unknown as ReportOrderRecord);
        }
        if (out.length >= limit) break;
      }
      return out;
    },
    requeueOrder: async (orderId, nextStep) => {
      const r = getRow(orderId);
      if (!r || (r.status !== 'processing' && r.status !== 'queued')) return false;
      r.status = 'queued';
      r.lease_owner = null;
      r.lease_expires_at = null;
      r.progress_step = nextStep;
      return true;
    },
  };

  return { store, refunds, heartbeats, methods };
}

async function main() {
  // Purity check: zero node:* imports in instantClarityVerification.ts
  await test('instantClarityVerification.ts has zero node:* imports (Worker-pure)', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'server/services/instantClarityVerification.ts'),
      'utf8'
    );
    assert.ok(!/from\s+['"]node:/.test(src), 'Verification engine must not import node:*');
  });

  // Case (a): Duplicate idempotency_key returns HTTP 200 without double-charging
  await test('(a) Duplicate idempotency_key replays HTTP 200 existing order without double-charging', async () => {
    const h = createInMemoryCheckoutHarness();
    const actor = { id: 'user_1', creditsBalance: 50000, defaultAstrologyMode: 'vedic' };

    const first = await placeSingleOrderWithDeps(
      {
        actor,
        idempotencyKey: 'idem_single_001',
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          reportCatalogId: 'cat_marriage',
          profileId: 'prof_a',
          intakeAnswers: { relationship_status: 'Single' },
          userQuestions: 'When is a favorable commitment window?',
        },
      },
      h.deps
    );
    assert.equal(first.ok, true);
    assert.equal(first.httpStatus, 201);
    assert.equal(first.idempotentReplay, false);
    assert.equal(h.deductCalls.length, 1);
    assert.equal(h.deductCalls[0].amount, 5000);
    assert.equal(h.enqueued.length, 1);
    assert.equal(h.events.length, 1);
    assert.ok(!('user_questions' in (h.events[0].metadata || {})), 'Funnel event must stay privacy-safe');

    const replay = await placeSingleOrderWithDeps(
      {
        actor,
        idempotencyKey: 'idem_single_001',
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          reportCatalogId: 'cat_marriage',
          profileId: 'prof_a',
          intakeAnswers: { relationship_status: 'Single' },
        },
      },
      h.deps
    );
    assert.equal(replay.ok, true);
    assert.equal(replay.httpStatus, 200);
    assert.equal(replay.idempotentReplay, true);
    assert.equal(replay.orders?.[0].id, first.orders?.[0].id);
    assert.equal(h.deductCalls.length, 1, 'Duplicate idempotency_key must NEVER deduct credits twice');
    assert.equal(h.enqueued.length, 1, 'Replay must not re-enqueue duplicate generation job');
  });

  // Case (b): Atomic batch of 2 (with synastry activation + ownership) + independent failure refund
  await test('(b) Batch of 2 charges atomically once; terminal failure of order 2 refunds ONLY order 2 (no double-refund)', async () => {
    const h = createInMemoryCheckoutHarness();
    const actor = { id: 'user_1', creditsBalance: 50000, defaultAstrologyMode: 'vedic' };

    // Missing required intake answer rejected cleanly before charging
    const badIntake = await placeSingleOrderWithDeps(
      {
        actor,
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          reportCatalogId: 'cat_marriage',
          profileId: 'prof_a',
          intakeAnswers: {},
        },
      },
      h.deps
    );
    assert.equal(badIntake.ok, false);
    assert.equal(badIntake.httpStatus, 400);
    assert.equal(badIntake.code, 'INVALID_INTAKE_ANSWERS');
    assert.equal(h.deductCalls.length, 0);

    // Synastry with another user's profile rejected (403)
    const badSynastry = await placeSingleOrderWithDeps(
      {
        actor,
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          reportCatalogId: 'cat_synastry',
          profileId: 'prof_a',
          partnerProfileId: 'prof_other',
        },
      },
      h.deps
    );
    assert.equal(badSynastry.ok, false);
    assert.equal(badSynastry.httpStatus, 403);
    assert.equal(badSynastry.code, 'PROFILE_FORBIDDEN');
    assert.equal(h.deductCalls.length, 0);

    // Valid batch of 2 (ignores client-supplied price!)
    const batchRes = await placeBatchOrdersWithDeps(
      {
        actor,
        idempotencyKey: 'idem_batch_001',
        appOrigin: 'https://app.cosmiccouncil.pro',
        items: [
          {
            reportCatalogId: 'cat_marriage',
            profileId: 'prof_a',
            intakeAnswers: { relationship_status: 'Dating' },
            agreedPriceCredits: 1, // ignored server-side!
          },
          {
            reportCatalogId: 'cat_synastry',
            profileId: 'prof_a',
            partnerProfileId: 'prof_b',
            agreedPriceCredits: 1, // ignored server-side!
          },
        ],
      },
      h.deps
    );
    assert.equal(batchRes.ok, true);
    assert.equal(batchRes.httpStatus, 201);
    assert.ok(batchRes.batchId, 'Batch orders must share batch_id');
    assert.equal(batchRes.orders?.length, 2);
    assert.equal(batchRes.orders?.[0].batch_id, batchRes.batchId);
    assert.equal(batchRes.orders?.[1].batch_id, batchRes.batchId);
    assert.equal(h.deductCalls.length, 1, 'Batch checkout must charge atomically ONCE');
    assert.equal(h.deductCalls[0].amount, 12500, 'Server must charge sum of catalog prices (5000 + 7500)');
    assert.deepEqual(h.compiledProfiles, ['prof_b'], 'Unactivated partner profile must be compiled before charging');
    assert.equal(h.enqueued.length, 2);

    // Replay batch returns HTTP 200 without charging
    const batchReplay = await placeBatchOrdersWithDeps(
      {
        actor,
        idempotencyKey: 'idem_batch_001',
        appOrigin: 'https://app.cosmiccouncil.pro',
        items: [
          { reportCatalogId: 'cat_marriage', profileId: 'prof_a', intakeAnswers: { relationship_status: 'Dating' } },
          { reportCatalogId: 'cat_synastry', profileId: 'prof_a', partnerProfileId: 'prof_b' },
        ],
      },
      h.deps
    );
    assert.equal(batchReplay.ok, true);
    assert.equal(batchReplay.httpStatus, 200);
    assert.equal(batchReplay.idempotentReplay, true);
    assert.equal(h.deductCalls.length, 1);

    // Independent worker failure on item 2 refunds ONLY item 2; item 1 stays completed
    const { profile, legacyProfile } = loadChris4Fixture();
    const toolkitRepo = createInMemoryToolkitRepository([
      {
        userId: 'user_1',
        profile: { ...legacyProfile, id: 'prof_a' },
        hasExistingSnapshot: false,
        creditsRemainingSnapshot: 50000,
      },
    ]);
    const workerStore = createInMemoryWorkerStore([
      {
        id: batchRes.orders![0].id,
        user_id: 'user_1',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_marriage',
        credits_charged: 5000,
        status: 'queued',
        batch_id: batchRes.batchId,
        attempt_count: 0,
        max_attempts: 3,
      },
      {
        id: batchRes.orders![1].id,
        user_id: 'user_1',
        profile_id: 'prof_a',
        partner_profile_id: 'prof_b',
        report_catalog_id: 'cat_synastry',
        credits_charged: 7500,
        status: 'queued',
        batch_id: batchRes.batchId,
        attempt_count: 0,
        max_attempts: 3,
      },
    ]);

    const makeWorkerDeps = (failLlm: boolean): ReportWorkerPersistenceAdapter => ({
      isLlmConfigured: async () => true,
      ...workerStore.methods,
      getProfile: async (pid) => ({ ...profile, id: pid, user_id: 'user_1' }),
      getCatalogItem: async (cid) => ({
        id: cid,
        name: cid === 'cat_synastry' ? 'Dual-Chart Synastry' : 'Marriage Timing',
        category: 'Marriage',
        price_credits: cid === 'cat_synastry' ? 7500 : 5000,
        is_active: true,
        deliverables_json: [
          { id: 'overview', title: 'Core Dynamics Overview', required_for_verifier: true },
        ],
      }),
      getUser: async () => ({ id: 'user_1', email: 'user@example.com', full_name: 'Aarav', default_language: 'en' }),
      getToolkitRepository: () => toolkitRepo,
      getTransitsText: async () => 'Gochar Snapshot',
      getRuntimeConfig: async () => ({ consultationModel: 'test/mock', reportPassMaxTokens: 2048 }),
      resolveRecipe: async () => null,
      resolvePromptBodies: async () => ({}),
      completeLlmPass: async ({ jsonMode }) => {
        if (failLlm) throw new Error('Simulated OpenRouter failure on item 2');
        if (jsonMode) {
          return JSON.stringify({
            passed: true,
            defectsFound: [],
            reportSummaryCapsule: 'Core Dynamics Overview summary for Marriage Timing chartVersion=v2. '.repeat(6),
          });
        }
        return '## Core Dynamics Overview\n\nGrounded synthesis without fabricated percentages or scores.';
      },
      generateFollowups: async () => ['Explore 7th house timing'],
      buildAndUploadPdf: async () => {},
      scheduleBackgroundTask: () => {},
      createReportFollowupConversation: async () => 'convo_batch_1',
      sendReadyEmail: async () => {},
    });

    const item1Res = await processReportOrderWithDeps(batchRes.orders![0].id, makeWorkerDeps(false));
    assert.equal(item1Res.ok, true);
    assert.equal(workerStore.store.get(batchRes.orders![0].id)?.status, 'completed');

    const item2Res = await processReportOrderWithDeps(batchRes.orders![1].id, makeWorkerDeps(true));
    assert.equal(item2Res.ok, false);
    assert.equal(workerStore.store.get(batchRes.orders![1].id)?.status, 'failed');
    assert.equal(workerStore.store.get(batchRes.orders![0].id)?.status, 'completed', 'Item 1 MUST remain completed');
    assert.equal(workerStore.refunds.length, 1);
    assert.equal(workerStore.refunds[0].orderId, batchRes.orders![1].id);
    assert.equal(workerStore.refunds[0].amount, 7500);

    // Calling failure/recovery again must NOT double-refund item 2
    const retryRes = await processReportOrderWithDeps(batchRes.orders![1].id, makeWorkerDeps(true));
    assert.equal(retryRes.ok, false);
    assert.equal(workerStore.refunds.length, 1, 'refunded_at guard must prevent double-refund');
  });

  // Case (c): Custom order without accepted scope blocked with 409 CUSTOM_SCOPE_NOT_ACCEPTED
  await test('(c) Custom consultation without accepted scope returns 409 CUSTOM_SCOPE_NOT_ACCEPTED and deducts 0 credits', async () => {
    const h = createInMemoryCheckoutHarness();
    const actor = { id: 'user_1', creditsBalance: 50000 };

    const blockedNoCatalog = await placeSingleOrderWithDeps(
      {
        actor,
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          profileId: 'prof_a',
          customQuestionText: 'Should I relocate to Singapore and change industries?',
        },
      },
      h.deps
    );
    assert.equal(blockedNoCatalog.ok, false);
    assert.equal(blockedNoCatalog.httpStatus, 409);
    assert.equal(blockedNoCatalog.code, 'CUSTOM_SCOPE_NOT_ACCEPTED');

    const blockedTemplate = await placeSingleOrderWithDeps(
      {
        actor,
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          reportCatalogId: 'cat_custom',
          profileId: 'prof_a',
          customQuestionText: 'Deep dive on family business transition',
          scopeAccepted: false,
          agreedPriceCredits: 6000,
        },
      },
      h.deps
    );
    assert.equal(blockedTemplate.ok, false);
    assert.equal(blockedTemplate.httpStatus, 409);
    assert.equal(blockedTemplate.code, 'CUSTOM_SCOPE_NOT_ACCEPTED');
    assert.equal(h.deductCalls.length, 0, 'Unaccepted custom order must deduct 0 credits');

    const accepted = await placeSingleOrderWithDeps(
      {
        actor,
        appOrigin: 'https://app.cosmiccouncil.pro',
        item: {
          reportCatalogId: 'cat_custom',
          profileId: 'prof_a',
          customQuestionText: 'Deep dive on family business transition',
          scopeAccepted: true,
          agreedPriceCredits: 6000,
        },
      },
      h.deps
    );
    assert.equal(accepted.ok, true);
    assert.equal(accepted.httpStatus, 201);
    assert.equal(h.deductCalls.length, 1);
    assert.equal(h.deductCalls[0].amount, 6000);
  });

  // Case (d): Durable lease claim + expired lease recovery sweep
  await test('(d) Expired leases are reclaimed/re-queued; exhausted orders are failed and refunded exactly once', async () => {
    const pastIso = new Date(Date.now() - 600_000).toISOString();
    const nowIso = new Date().toISOString();

    const ws = createInMemoryWorkerStore([
      {
        id: 'ord_retryable',
        user_id: 'user_1',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_marriage',
        credits_charged: 5000,
        status: 'processing',
        lease_owner: 'dead-worker-1',
        lease_expires_at: pastIso,
        attempt_count: 1,
        max_attempts: 3,
      },
      {
        id: 'ord_exhausted',
        user_id: 'user_1',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_marriage',
        credits_charged: 5000,
        status: 'processing',
        lease_owner: 'dead-worker-2',
        lease_expires_at: pastIso,
        attempt_count: 3,
        max_attempts: 3,
      },
    ]);

    const dummyDeps = {
      ...ws.methods,
    } as ReportWorkerPersistenceAdapter;

    // Direct lease claim on expired retryable order succeeds
    const claimed = await claimReportOrderLeaseWithDeps('ord_retryable', 'worker-new', 120, ws.methods);
    assert.ok(claimed, 'Expired lease with remaining attempts must be claimable');
    assert.equal(claimed?.lease_owner, 'worker-new');
    assert.equal(claimed?.attempt_count, 2);

    // Second worker cannot steal active fresh lease
    const stolen = await claimReportOrderLeaseWithDeps('ord_retryable', 'worker-intruder', 120, ws.methods);
    assert.equal(stolen, null, 'Active unexpired lease must block concurrent duplicate execution');

    // Expire ord_retryable again and run recovery sweep
    ws.store.get('ord_retryable')!.lease_expires_at = pastIso;
    const requeuedIds: string[] = [];
    const sweep1 = await recoverStaleReportOrdersWithDeps(dummyDeps, {
      nowIso,
      onRequeue: (o) => requeuedIds.push(o.id),
    });
    assert.deepEqual(sweep1.requeued, ['ord_retryable']);
    assert.deepEqual(sweep1.refunded, ['ord_exhausted']);
    assert.deepEqual(requeuedIds, ['ord_retryable']);
    assert.equal(ws.store.get('ord_retryable')?.status, 'queued');
    assert.equal(ws.store.get('ord_exhausted')?.status, 'failed');
    assert.ok(ws.store.get('ord_exhausted')?.refunded_at);
    assert.equal(ws.refunds.length, 1);

    // Second sweep must skip already-finalized/re-queued orders (zero double-refund)
    const sweep2 = await recoverStaleReportOrdersWithDeps(dummyDeps, { nowIso });
    assert.equal(sweep2.refunded.length, 0);
    assert.equal(ws.refunds.length, 1);
  });

  // Case (e): Mandatory Verifier + AutoCorrect catches injected defects & repairs draft
  await test('(e) Mandatory Verifier/AutoCorrect catches (0-100 score), 85% probability, Rahu/Ketu 0, and missing deliverable', async () => {
    const deliverables: ConsultationDeliverable[] = [
      { id: 'timing_windows', title: 'Timing Windows', required_for_verifier: true },
      { id: 'risk_factors', title: 'Key Constraints and Risks', required_for_verifier: true },
      { id: 'remedial_guidance', title: 'Grounded Practical Guidance', required_for_verifier: true },
    ];

    const badDraft = `
# Marriage Outlook

Overall compatibility score (0-100 score) looks strong, with an 85% probability of marriage this year.
Rahu's Shadbala is 0 and Ketu Ashtakavarga is 0 in this chart.

## Timing Windows
Jupiter and Venus period opens constructive relational focus.
`.trim();

    let autocorrectCalled = false;
    let verifyCalls = 0;
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: badDraft,
      groundedEvidenceBrief: 'Grounded CI evidence brief: Saturn/Jupiter constraints separated from Venus support.',
      deliverables,
      reportTitle: 'Marriage Timing Deep Analysis',
      astrologyMode: 'vedic',
      chartVersion: 'v2-test-123',
      priceCredits: 5000,
      isActive: true,
      completeLlm: async ({ purpose }) => {
        if (purpose === 'verify') {
          verifyCalls += 1;
          if (verifyCalls === 1) {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [
                  { code: 'fabricated_probability', severity: 'critical', message: 'Contains 85% probability.' },
                ],
                correctiveInstructions: 'Remove prohibited probability, scalar score, Rahu/Ketu 0s, and add missing sections.',
                reportSummaryCapsule: 'Bad draft capsule mentioning 85% probability should be discarded.',
              }),
              promptTokens: 200,
              completionTokens: 100,
              totalTokens: 300,
              costUsd: 0.002,
            };
          }
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              correctiveInstructions: '',
              reportSummaryCapsule:
                'Marriage Timing Deep Analysis summary for chartVersion v2-test-123. Venus and Jupiter periods highlight constructive commitment windows while Saturn places pacing constraints on the seventh house. Rahu and Ketu remain excluded from classical seven-planet Shadbala and Ashtakavarga calculations. Practical guidance emphasizes clear communication, shared expectations, and real-world readiness. Empirical status is not_validated and no event probabilities or composite scores are asserted.',
            }),
            promptTokens: 200,
            completionTokens: 100,
            totalTokens: 300,
            costUsd: 0.002,
          };
        }
        autocorrectCalled = true;
        return {
          text: `
# Marriage Timing Deep Analysis

## Timing Windows
Venus and Jupiter periods highlight constructive commitment windows without claiming predictive percentages.

## Key Constraints and Risks
Saturn places pacing constraints on the seventh house. Rahu and Ketu are excluded from classical seven-planet Shadbala and Ashtakavarga calculations (not applicable).

## Grounded Practical Guidance
Focus on clear communication, shared expectations, and real-world readiness.
`.trim(),
          promptTokens: 400,
          completionTokens: 250,
          totalTokens: 650,
          costUsd: 0.005,
        };
      },
    });

    assert.equal(verifyCalls, 2, 'Phase 3 requires independent LLM re-verification after AutoCorrect');
    assert.equal(autocorrectCalled, true, 'AutoCorrect must trigger automatically when defects are found');
    assert.equal(res.verificationJson.autoCorrected, true);
    assert.equal(res.verificationJson.passed, true);
    assert.equal(res.verificationJson.remainingDefects.length, 0);
    const codes = new Set(res.verificationJson.defectsFound.map((d) => d.code));
    assert.ok(codes.has('composite_score'), 'Must catch (0-100 score)');
    assert.ok(codes.has('fabricated_probability'), 'Must catch 85% probability');
    assert.ok(codes.has('rahu_ketu_isolation'), 'Must catch Rahu/Ketu 0');
    assert.ok(codes.has('missing_deliverable'), 'Must catch missing required deliverable');
    assert.ok(!res.finalMarkdown.includes('85% probability'));
    assert.ok(!res.finalMarkdown.includes('0-100 score'));
    assert.ok(res.reportSummaryCapsule.includes('v2-test-123'), 'Capsule must carry chartVersion');
    assert.ok(!res.reportSummaryCapsule.includes('85% probability'), 'Capsule must not retain defective text');
    assert.equal(res.usage.totalTokens, 1250);
    assert.equal(res.usage.costUsd, 0.009);
  });

  // Case (f): Decoupled PDF failure leaves web edition completed + captures tokens/cost
  await test('(f) Web edition completes (status=completed, capsule populated) even when PDF upload fails (pdf_status=failed)', async () => {
    const { profile, legacyProfile } = loadChris4Fixture();
    const toolkitRepo = createInMemoryToolkitRepository([
      {
        userId: 'user_ic_p2',
        profile: legacyProfile,
        hasExistingSnapshot: false,
        creditsRemainingSnapshot: 50000,
      },
    ]);
    const ws = createInMemoryWorkerStore([
      {
        id: 'ord_pdf_fail',
        user_id: 'user_ic_p2',
        profile_id: profile.id,
        report_catalog_id: 'cat_career',
        credits_charged: 5000,
        status: 'queued',
        attempt_count: 0,
        max_attempts: 3,
      },
    ]);

    const pendingTasks: Array<() => Promise<void>> = [];
    const adapter: ReportWorkerPersistenceAdapter = {
      isLlmConfigured: async () => true,
      ...ws.methods,
      getProfile: async () => profile,
      getCatalogItem: async (): Promise<ReportCatalogRecord> => ({
        id: 'cat_career',
        name: 'Career Direction Audit',
        category: 'Career',
        price_credits: 5000,
        is_active: true,
        prompt_chain_json: [
          { stepNumber: 1, title: 'Pass 1 · Structural Brief', instruction: 'Summarize grounded career drivers.' },
          { stepNumber: 2, title: 'Pass 2 · Final Synthesis', instruction: 'Deliver the final Career Drivers dossier.' },
        ],
        deliverables_json: [
          { id: 'career_drivers', title: 'Career Drivers', required_for_verifier: true },
        ],
      }),
      getUser: async () => ({ id: 'user_ic_p2', email: 'test@example.com', full_name: 'Chris' }),
      getToolkitRepository: () => toolkitRepo,
      getTransitsText: async () => 'Daily Gochar Mock',
      getRuntimeConfig: async () => ({ consultationModel: 'test/mock', reportPassMaxTokens: 2048 }),
      resolveRecipe: async () => null,
      resolvePromptBodies: async () => ({}),
      completeLlmPass: async () => 'unused',
      completeLlmPassWithUsage: async ({ jsonMode }) => {
        if (jsonMode) {
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              reportSummaryCapsule:
                'Career Direction Audit grounded summary highlighting tenth house structural drivers, active dasha timeline, and explicit empirical limitations. '.repeat(4),
            }),
            promptTokens: 300,
            completionTokens: 120,
            totalTokens: 420,
            costUsd: 0.003,
          };
        }
        return {
          text: '## Career Drivers\n\nGrounded synthesis discussing tenth house authority, timing windows, and practical steps.',
          promptTokens: 500,
          completionTokens: 200,
          totalTokens: 700,
          costUsd: 0.004,
        };
      },
      generateFollowups: async () => ['Review next career timing window'],
      buildAndUploadPdf: async () => {
        throw new Error('Simulated Supabase Storage 503 during PDF upload');
      },
      scheduleBackgroundTask: (task) => {
        pendingTasks.push(task);
      },
      createReportFollowupConversation: async () => 'convo_pdf_fail',
      sendReadyEmail: async () => {},
    };

    const runRes = await processReportOrderWithDeps('ord_pdf_fail', adapter);
    assert.equal(runRes.ok, true);
    assert.equal(ws.store.get('ord_pdf_fail')?.status, 'completed', 'Web edition must complete BEFORE async PDF');
    assert.equal(ws.store.get('ord_pdf_fail')?.pdf_status, 'pending');
    assert.ok(String(ws.store.get('ord_pdf_fail')?.report_summary_capsule || '').length > 40);
    assert.equal(ws.store.get('ord_pdf_fail')?.generation_cost_usd, 0.011, '2 synthesis passes (0.004*2) + 1 verifier (0.003)');
    const tokenTotals = ws.store.get('ord_pdf_fail')?.generation_tokens_json as {
      totalTokens: number;
      synthesisPasses: number;
      verificationCalls: number;
    };
    assert.equal(tokenTotals.totalTokens, 1820);
    assert.equal(tokenTotals.synthesisPasses, 2);
    assert.equal(tokenTotals.verificationCalls, 1);
    assert.ok(ws.heartbeats.length >= 2, 'Lease heartbeat must renew between passes and verifier');
    assert.equal(ws.refunds.length, 0, 'PDF failure must NEVER refund a completed verified web report');

    // Run deferred PDF task and verify pdf_status transitions to 'failed' without affecting status='completed'
    assert.equal(pendingTasks.length, 1);
    await pendingTasks[0]();
    assert.equal(ws.store.get('ord_pdf_fail')?.pdf_status, 'failed');
    assert.equal(ws.store.get('ord_pdf_fail')?.status, 'completed');
  });

  // Case (g): Persistent Turn 2+ Report-to-Chat context loader & prompt block
  await test('(g) Turn 2+ Report-to-Chat loader reuses linked_report_id, enforces ownership, and injects summary capsule', async () => {
    const adapter: LinkedReportLookupAdapter = {
      getOrderSummary: async (orderId, userId) => {
        if (orderId !== 'ord_linked_1' || userId !== 'user_owner') return null;
        return {
          id: 'ord_linked_1',
          user_id: 'user_owner',
          report_catalog_id: 'cat_marriage',
          astrology_mode: 'vedic',
          partner_profile_id: 'prof_partner',
          report_summary_capsule:
            'Report: Marriage Timing Deep Analysis (Vedic Sidereal)\nChart Version: v2-2026-12-05\nCore Summary: Venus period supports commitment planning while Saturn requires steady pacing.',
          created_at: '2026-12-05T10:00:00.000Z',
          completed_at: '2026-12-05T10:03:00.000Z',
        };
      },
      getCatalogName: async () => 'Marriage Timing Deep Analysis',
    };

    // Wrong user cannot read capsule
    const forbidden = await loadLinkedReportContextForTurn(
      { linkedReportId: 'ord_linked_1', userId: 'user_other' },
      adapter
    );
    assert.equal(forbidden, null);

    // Owner gets grounded summary capsule
    const ctx = await loadLinkedReportContextForTurn(
      { linkedReportId: 'ord_linked_1', userId: 'user_owner' },
      adapter
    );
    assert.ok(ctx);
    assert.equal(ctx?.reportName, 'Marriage Timing Deep Analysis');
    assert.equal(ctx?.chartVersion, 'v2-2026-12-05');
    assert.equal(ctx?.partnerProfileId, 'prof_partner');

    const block = formatPriorInstantClarityContextBlock(ctx!);
    assert.ok(block.includes('PRIOR INSTANT CLARITY ANALYSIS CONTEXT'));
    assert.ok(block.includes('Marriage Timing Deep Analysis'));
    assert.ok(block.includes('v2-2026-12-05'));
    assert.ok(block.includes('Venus period supports commitment planning'));

    // Guard against accidental heavy column loading in chat.ts
    const chatSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/routes/chat.ts'), 'utf8');
    const loaderIdx = chatSrc.indexOf('loadLinkedReportContextForTurn');
    assert.ok(loaderIdx > 0);
    assert.ok(
      !chatSrc.slice(loaderIdx, loaderIdx + 1200).includes("select('*')"),
      'Linked report loader must never use select(*)'
    );
    const callIdx = chatSrc.indexOf("from('report_orders')");
    assert.ok(callIdx > 0);
    const selectSnippet = chatSrc.slice(callIdx, callIdx + 260);
    assert.ok(!selectSnippet.includes('step_outputs_json'), 'Linked report loader must never fetch step_outputs_json');
  });

  console.log(`\nALL ${passed} INSTANT CLARITY PHASE 2 CHECKS PASSED.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
