/**
 * Offline verification suite for Phase 02 — Durable Execution on `cosmiccouncil-prep`,
 * Safe Checkpoint Resume, Incremental Cost Persistence, Stale-Owner Fencing,
 * Per-Stage AbortController Timeouts, Web-Purity & Hold Protection.
 *
 * Run: npx tsx scripts/verifyPhase02DurableExecution.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  enqueueReportOrderSignal,
  REPORT_DLQ_NAME,
  REPORT_QUEUE_NAME,
  resetReportQueueProducerStateForTests,
  setReportQueueBinding,
  type ReportQueueMessage,
} from '../server/lib/prepQueueProducer';
import { createInMemoryToolkitRepository } from '../server/services/analyticalToolkit';
import { DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS } from '../lib/instantClaritySchema';
import {
  enqueueReportOrderAsync,
  handleReportDlqMessage,
  handleReportQueueMessage,
  parseReportRecoveryConfig,
  processReportOrderWithDeps,
  recoverStaleReportOrdersWithDeps,
  resolveReportStageTimeoutMs,
  validatePrimaryStepCheckpoint,
  type ReportCatalogRecord,
  type ReportOrderFence,
  type ReportOrderRecord,
  type ReportProfileRecord,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';

const LIVE_HELD_ORDER_ID = '14ce9d8f-3d71-4dc9-905d-b72d83c2c04b';

let passed = 0;
async function test(label: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`PASS [${passed}] ${label}`);
}

function makeTestProfile(): ReportProfileRecord {
  return {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    user_id: 'user_p02',
    name: 'Meera',
    is_activated: true,
    birth_date: '1992-07-19',
    birth_time: '06:15',
    birth_city: 'Pune',
    birth_country: 'India',
    chart_json: {
      planets: { Sun: { sign: 'Cancer', house: 1 }, Moon: { sign: 'Pisces', house: 9 } },
    },
    chart_text_context: 'Sun in Cancer House 1, Moon in Pisces House 9. Vimshottari Jupiter Mahadasha.',
  };
}

function makeTestCatalog(): ReportCatalogRecord {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    slug: 'marriage-prospects-timing',
    name: 'Marriage Prospects & Timing',
    category: 'Marriage',
    price_credits: 15000,
    is_active: true,
    customer_question: 'When are my strongest marriage timing windows?',
    deliverables_json: [
      {
        id: 'timing_windows',
        title: 'Key Timing Windows',
        description: 'Major timing periods without fabricated probabilities.',
        required_for_verifier: true,
      },
    ],
    ci_config_json: {
      executionStrategy: 'unified',
      includeTemporal: false,
    },
  };
}

function makeLegacyDraft9944Bytes(): string {
  const paragraph =
    '# Marriage Prospects & Timing (Vedic)\n\n## Key Timing Windows\n' +
    'Based strictly on grounded planetary evidence (Sun in Cancer House 1, Moon in Pisces House 9) ' +
    'without fabricating probability percentages or composite scores. Practical real-world readiness always leads. ' +
    'Rahu and Ketu classical Shadbala values remain null / not applicable.\n\n';
  return paragraph.repeat(Math.ceil(9944 / paragraph.length)).slice(0, 9944);
}

function makeBaseAdapter(
  orderRef: { current: ReportOrderRecord },
  overrides: Partial<ReportWorkerPersistenceAdapter> & {
    updatesLog?: Array<{ fields: Record<string, unknown>; fence?: ReportOrderFence }>;
  } = {}
): ReportWorkerPersistenceAdapter {
  const updatesLog = overrides.updatesLog ?? [];
  return {
    isLlmConfigured: async () => true,
    getOrder: async (id) => (id === orderRef.current.id ? { ...orderRef.current } : null),
    getProfile: async () => makeTestProfile(),
    getCatalogItem: async () => makeTestCatalog(),
    getUser: async () => ({ id: 'user_p02', email: 'meera@example.com', full_name: 'Meera' }),
    updateOrder: async (_id, fields) => {
      updatesLog.push({ fields });
      orderRef.current = { ...orderRef.current, ...fields };
    },
    refundCredits: async () => {
      throw new Error('Legacy refundCredits must not be called');
    },
    refundOrderAtomic: async () => ({
      ok: true,
      outcome: 'refunded',
      refundTxId: 'tx_ref_p02',
      creditsRefunded: orderRef.current.credits_charged,
    }),
    getToolkitRepository: () => createInMemoryToolkitRepository([]),
    getTransitsText: async () => '',
    getRuntimeConfig: async () => ({
      consultationModel: 'test/model',
      reportPassMaxTokens: 2048,
    }),
    getGlobalSettings: async () => ({
      ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
      verification_mode: 'full_llm_verify_autocorrect',
    }),
    resolveRecipe: async () => null,
    resolvePromptBodies: async () => ({}),
    completeLlmPass: async () => {
      throw new Error('Unexpected completeLlmPass');
    },
    generateFollowups: async () => ['What should I focus on during this phase?'],
    buildAndUploadPdf: async () => {},
    createReportFollowupConversation: async () => 'convo_p02',
    sendReadyEmail: async () => {},
    scheduleBackgroundTask: (task) => {
      void task();
    },
    ...overrides,
  };
}

async function main() {
  // 1. Valid legacy ~9.9 KB step_outputs_json resumes straight at verification without wiping Pass 1
  await test('Legacy ~9.9KB step_outputs_json resumes straight at verification without regenerating or wiping Pass 1', async () => {
    const legacyContent = makeLegacyDraft9944Bytes();
    const legacyCheck = validatePrimaryStepCheckpoint(
      [
        {
          stepNumber: 1,
          title: 'Pass 1 · Comprehensive Vedic Investigation & Synthesis',
          content: legacyContent,
          completedAt: '2026-12-24T06:50:00.000Z',
        },
      ],
      1
    );
    assert.equal(legacyCheck.status, 'complete');
    assert.equal(legacyCheck.legacySourceDetected, true);
    assert.equal(legacyCheck.validSteps[0].content.length, 9944);

    const orderRef = {
      current: {
        id: '22222222-2222-4222-8222-222222222222',
        user_id: 'user_p02',
        profile_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        report_catalog_id: '11111111-1111-4111-8111-111111111111',
        astrology_mode: 'vedic',
        credits_charged: 15000,
        status: 'processing',
        attempt_count: 1,
        max_attempts: 3,
        recovery_hold: false,
        lease_token: 'tok_resume_1',
        step_outputs_json: [
          {
            stepNumber: 1,
            title: 'Pass 1 · Comprehensive Vedic Investigation & Synthesis',
            content: legacyContent,
            completedAt: '2026-12-24T06:50:00.000Z',
          },
        ],
        generation_tokens_json: {
          promptTokens: 3200,
          completionTokens: 2100,
          totalTokens: 5300,
          synthesisPasses: 1,
          verificationCalls: 0,
        },
        generation_cost_usd: 0.042,
      } as ReportOrderRecord,
    };

    const updatesLog: Array<{ fields: Record<string, unknown>; fence?: ReportOrderFence }> = [];
    const llmPurposes: string[] = [];
    const adapter = makeBaseAdapter(orderRef, {
      updatesLog,
      updateOrderFenced: async (_id, fields, fence) => {
        updatesLog.push({ fields, fence });
        orderRef.current = { ...orderRef.current, ...fields };
        return true;
      },
      completeLlmPassWithUsage: async (params) => {
        llmPurposes.push(params.purpose || 'unknown');
        assert.ok(params.abortSignal instanceof AbortSignal, 'Expected AbortSignal on LLM call');
        if (params.purpose === 'synthesis') {
          throw new Error('Must NOT regenerate Pass 1 when valid legacy checkpoint exists!');
        }
        return {
          text: JSON.stringify({
            passed: true,
            defects: [],
            correctiveInstructions: '',
            reportSummaryCapsule:
              'Key timing windows summary grounded strictly in planetary evidence without fabricated probability percentages. Practical readiness always overrides timing. Rahu and Ketu Shadbala remain null/not applicable. Chart Version verified cleanly for follow-up consultation continuity across future sessions.',
          }),
          promptTokens: 1200,
          completionTokens: 220,
          totalTokens: 1420,
          costUsd: 0.008,
        };
      },
    });

    const res = await processReportOrderWithDeps(orderRef.current.id, adapter);
    assert.equal(res.ok, true);
    assert.deepEqual(llmPurposes, ['verify'], 'Should skip synthesis and go straight to verify');

    // Never wiped step_outputs_json to []
    const wipedToEmpty = updatesLog.some(
      (u) => Array.isArray(u.fields.step_outputs_json) && u.fields.step_outputs_json.length === 0
    );
    assert.equal(wipedToEmpty, false, 'Must NEVER overwrite step_outputs_json with []');

    // Preserved Pass 1 cost & tokens and added verifier tokens/cost
    const finalTokens = orderRef.current.generation_tokens_json;
    assert.equal(finalTokens?.promptTokens, 4400);
    assert.equal(finalTokens?.completionTokens, 2320);
    assert.equal(finalTokens?.totalTokens, 6720);
    assert.equal(orderRef.current.generation_cost_usd, 0.05);
    assert.equal(orderRef.current.cost_is_partial, false);
  });

  // 2. Corrupt legacy checkpoint is archived before rerunning invalidated step
  await test('Corrupt legacy checkpoint archives prior snapshot before rerunning step', async () => {
    const corruptRaw = [{ stepNumber: 1, title: 'Broken', content: 'too short' }];
    const orderRef = {
      current: {
        id: '33333333-3333-4333-8333-333333333333',
        user_id: 'user_p02',
        profile_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        report_catalog_id: '11111111-1111-4111-8111-111111111111',
        astrology_mode: 'vedic',
        credits_charged: 15000,
        status: 'processing',
        attempt_count: 1,
        max_attempts: 3,
        recovery_hold: false,
        lease_token: 'tok_corrupt_1',
        step_outputs_json: corruptRaw,
      } as ReportOrderRecord,
    };
    const updatesLog: Array<{ fields: Record<string, unknown>; fence?: ReportOrderFence }> = [];
    let synthCalled = 0;
    const adapter = makeBaseAdapter(orderRef, {
      updatesLog,
      updateOrderFenced: async (_id, fields, fence) => {
        updatesLog.push({ fields, fence });
        orderRef.current = { ...orderRef.current, ...fields };
        return true;
      },
      completeLlmPassWithUsage: async (params) => {
        if (params.purpose === 'synthesis') {
          synthCalled += 1;
          return {
            text: makeLegacyDraft9944Bytes(),
            promptTokens: 500,
            completionTokens: 400,
            totalTokens: 900,
            costUsd: 0.011,
          };
        }
        return {
          text: JSON.stringify({
            passed: true,
            defects: [],
            correctiveInstructions: '',
            reportSummaryCapsule: '',
          }),
          promptTokens: 300,
          completionTokens: 100,
          totalTokens: 400,
          costUsd: 0.004,
        };
      },
    });

    const res = await processReportOrderWithDeps(orderRef.current.id, adapter);
    assert.equal(res.ok, true);
    assert.equal(synthCalled, 1);
    const archived = orderRef.current.checkpoint_json?.archivedStepOutputs ?? [];
    assert.equal(archived.length, 1, 'Corrupt checkpoint must be archived');
    assert.deepEqual(archived[0].stepOutputs, corruptRaw);
  });

  // 3. Interrupted order preserves Pass 1 tokens with cost_is_partial=true and preserves null cost
  await test('Interrupted order persists Pass 1 tokens with cost_is_partial=true and preserves null cost', async () => {
    const orderRef = {
      current: {
        id: '44444444-4444-4444-8444-444444444444',
        user_id: 'user_p02',
        profile_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        report_catalog_id: '11111111-1111-4111-8111-111111111111',
        astrology_mode: 'vedic',
        credits_charged: 15000,
        status: 'processing',
        attempt_count: 1,
        max_attempts: 3,
        recovery_hold: false,
        lease_token: 'tok_int_1',
      } as ReportOrderRecord,
    };
    const updatesLog: Array<{ fields: Record<string, unknown>; fence?: ReportOrderFence }> = [];
    const adapter = makeBaseAdapter(orderRef, {
      updatesLog,
      updateOrderFenced: async (_id, fields, fence) => {
        updatesLog.push({ fields, fence });
        orderRef.current = { ...orderRef.current, ...fields };
        return true;
      },
      completeLlmPassWithUsage: async (params) => {
        if (params.purpose === 'synthesis') {
          return {
            text: makeLegacyDraft9944Bytes(),
            promptTokens: 2500,
            completionTokens: 1500,
            totalTokens: 4000,
            costUsd: null, // upstream omitted cost -> must remain null, never $0.00!
          };
        }
        throw new Error('Simulated mid-run interruption during verifier');
      },
    });

    const res = await processReportOrderWithDeps(orderRef.current.id, adapter);
    assert.equal(res.ok, false);
    const pass1Persist = updatesLog.find((u) => u.fields.stage_key === 'primary_pass_1_done');
    assert.ok(pass1Persist, 'Must persist immediately after primary_pass_1');
    assert.equal(pass1Persist.fields.cost_is_partial, true);
    assert.equal(pass1Persist.fields.generation_cost_usd, null, 'Must preserve null cost when upstream omits it');
    assert.deepEqual(pass1Persist.fields.generation_tokens_json, {
      promptTokens: 2500,
      completionTokens: 1500,
      totalTokens: 4000,
      synthesisPasses: 1,
      verificationCalls: 0,
      verifierCalls: 0,
      adjudicationCalls: 0,
      autoCorrectCalls: 0,
    });
  });

  // 4. Safeguards protect live order 14ce9d8f-3d71-4dc9-905d-b72d83c2c04b via hold, exclusion, and cutover
  await test('Recovery hold, exclusion IDs, and cutover all protect live order 14ce9d8f-3d71-4dc9-905d-b72d83c2c04b', async () => {
    let mutated = false;
    const baseOrder: ReportOrderRecord = {
      id: LIVE_HELD_ORDER_ID,
      user_id: 'user_live',
      profile_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      report_catalog_id: '11111111-1111-4111-8111-111111111111',
      credits_charged: 15000,
      status: 'processing',
      attempt_count: 1,
      max_attempts: 3,
      recovery_hold: true,
      lease_expires_at: '2026-12-24T07:05:12.085Z',
      created_at: '2026-12-24T06:45:00.000Z',
    };
    const mkAdapter = (order: ReportOrderRecord) =>
      makeBaseAdapter(
        { current: order },
        {
          listExpiredLeaseOrders: async () => [order],
          requeueOrder: async () => {
            mutated = true;
            return true;
          },
          refundOrderAtomic: async () => {
            mutated = true;
            return { ok: true, outcome: 'refunded' };
          },
          updateOrder: async () => {
            mutated = true;
          },
        }
      );

    // a) recovery_hold = true
    const rHold = await recoverStaleReportOrdersWithDeps(mkAdapter(baseOrder), {
      recoveryConfig: {
        mode: 'active',
        cronEnabled: true,
        excludedOrderIds: new Set(),
        minCreatedAtIso: null,
      },
    });
    assert.deepEqual(rHold.heldSkipped, [LIVE_HELD_ORDER_ID]);
    assert.equal(mutated, false);

    // b) excludedOrderIds (even if recovery_hold were false)
    const rExcl = await recoverStaleReportOrdersWithDeps(
      mkAdapter({ ...baseOrder, recovery_hold: false }),
      {
        recoveryConfig: {
          mode: 'active',
          cronEnabled: true,
          excludedOrderIds: new Set([LIVE_HELD_ORDER_ID]),
          minCreatedAtIso: null,
        },
      }
    );
    assert.deepEqual(rExcl.excludedSkipped, [LIVE_HELD_ORDER_ID]);
    assert.equal(mutated, false);

    // c) cutover timestamp (even if recovery_hold were false and unexcluded)
    const rCutover = await recoverStaleReportOrdersWithDeps(
      mkAdapter({ ...baseOrder, recovery_hold: false }),
      {
        recoveryConfig: {
          mode: 'active',
          cronEnabled: true,
          excludedOrderIds: new Set(),
          minCreatedAtIso: '2026-12-24T12:00:00.000Z',
        },
      }
    );
    assert.deepEqual(rCutover.preCutoverSkipped, [LIVE_HELD_ORDER_ID]);
    assert.equal(mutated, false);
  });

  // 5. Default recovery mode is dry_run and makes zero mutations
  await test('REPORT_RECOVERY_MODE defaults to dry_run and makes zero DB mutations', async () => {
    const defaultCfg = parseReportRecoveryConfig({});
    assert.equal(defaultCfg.mode, 'dry_run');
    assert.equal(defaultCfg.cronEnabled, false);

    let mutated = false;
    const staleOrder: ReportOrderRecord = {
      id: '55555555-5555-4555-8555-555555555555',
      user_id: 'user_p02',
      profile_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      report_catalog_id: '11111111-1111-4111-8111-111111111111',
      credits_charged: 15000,
      status: 'processing',
      attempt_count: 1,
      max_attempts: 3,
      recovery_hold: false,
      lease_expires_at: '2026-12-24T01:00:00.000Z',
      created_at: '2026-12-24T00:50:00.000Z',
    };
    const r = await recoverStaleReportOrdersWithDeps(
      makeBaseAdapter(
        { current: staleOrder },
        {
          listExpiredLeaseOrders: async () => [staleOrder],
          requeueOrder: async () => {
            mutated = true;
            return true;
          },
          refundOrderAtomic: async () => {
            mutated = true;
            return { ok: true, outcome: 'refunded' };
          },
        }
      ),
      { recoveryConfig: defaultCfg }
    );
    assert.equal(mutated, false);
    assert.equal(r.dryRunActions.length, 1);
    assert.equal(r.dryRunActions[0].action, 'would_requeue');
  });

  // 6. Queue-send failure leaves order queued cleanly (never throws, compact non-PII message)
  await test('REPORT_QUEUE producer emits compact non-PII signal and fails safe on send error', async () => {
    const sent: ReportQueueMessage[] = [];
    setReportQueueBinding({
      send: async (msg) => {
        sent.push(msg);
      },
    });
    const okRes = await enqueueReportOrderSignal({
      orderId: '66666666-6666-4666-8666-666666666666',
      astrologyMode: 'vedic',
      reason: 'order_created',
      appOrigin: 'https://cosmiccouncil.pro/api/reports?secret=should_strip',
    });
    assert.equal(okRes, 'sent');
    assert.equal(sent.length, 1);
    assert.equal(sent[0].appOrigin, 'https://cosmiccouncil.pro');
    assert.ok(JSON.stringify(sent[0]).length <= 512);

    // Send failure returns 'failed' without throwing
    setReportQueueBinding({
      send: async () => {
        throw new Error('Queue temporarily unavailable');
      },
    });
    const failRes = await enqueueReportOrderAsync(
      '66666666-6666-4666-8666-666666666666',
      'https://cosmiccouncil.pro',
      'vedic',
      'order_created'
    );
    assert.equal(failRes, 'failed');
    resetReportQueueProducerStateForTests();
  });

  // 7. Stale worker write rejected by lease_token fencing (aborts cleanly, no refund)
  await test('Stale worker aborts cleanly with LEASE_LOST when lease_token fencing rejects write', async () => {
    let refundCalled = false;
    const orderRef = {
      current: {
        id: '77777777-7777-4777-8777-777777777777',
        user_id: 'user_p02',
        profile_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        report_catalog_id: '11111111-1111-4111-8111-111111111111',
        astrology_mode: 'vedic',
        credits_charged: 15000,
        status: 'processing',
        attempt_count: 1,
        max_attempts: 3,
        recovery_hold: false,
        lease_token: 'stale_token',
      } as ReportOrderRecord,
    };
    const adapter = makeBaseAdapter(orderRef, {
      updateOrderFenced: async () => false, // Simulate newer worker stole lease!
      refundOrderAtomic: async () => {
        refundCalled = true;
        return { ok: true, outcome: 'refunded' };
      },
    });
    const res = await processReportOrderWithDeps(orderRef.current.id, adapter);
    assert.equal(res.ok, false);
    assert.equal(res.errorCode, 'LEASE_LOST');
    assert.equal(refundCalled, false, 'Stale worker must NEVER refund a superseded order');
  });

  // 8. Dedicated queue routing & DLQ hold safety
  await test('Report queue & DLQ handlers respect recovery_hold and isolate from chart prep queue', async () => {
    const heldOrder: ReportOrderRecord = {
      id: LIVE_HELD_ORDER_ID,
      user_id: 'user_live',
      profile_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      report_catalog_id: '11111111-1111-4111-8111-111111111111',
      credits_charged: 15000,
      status: 'processing',
      attempt_count: 1,
      max_attempts: 3,
      recovery_hold: true,
    };
    let refunded = false;
    const heldAdapter = makeBaseAdapter(
      { current: heldOrder },
      {
        refundOrderAtomic: async () => {
          refunded = true;
          return { ok: true, outcome: 'refunded' };
        },
      }
    );

    const qRes = await handleReportQueueMessage(
      { body: { orderId: LIVE_HELD_ORDER_ID }, attempts: 1 },
      { deps: heldAdapter }
    );
    assert.equal(qRes.action, 'ack');
    assert.equal(qRes.reason, 'recovery_hold');

    const dlqHeldRes = await handleReportDlqMessage(
      { body: { orderId: LIVE_HELD_ORDER_ID } },
      { deps: heldAdapter }
    );
    assert.equal(dlqHeldRes.action, 'ack');
    assert.equal(dlqHeldRes.reason, 'recovery_hold');
    assert.equal(refunded, false);

    // Exhausted non-held order on DLQ triggers atomic refund
    const exhaustedOrder: ReportOrderRecord = {
      ...heldOrder,
      id: '88888888-8888-4888-8888-888888888888',
      recovery_hold: false,
      created_at: '2026-12-25T00:00:00.000Z',
    };
    const dlqRefundRes = await handleReportDlqMessage(
      { body: { orderId: exhaustedOrder.id } },
      {
        deps: makeBaseAdapter(
          { current: exhaustedOrder },
          {
            refundOrderAtomic: async () => {
              refunded = true;
              return { ok: true, outcome: 'refunded' };
            },
          }
        ),
      }
    );
    assert.equal(dlqRefundRes.action, 'ack');
    assert.equal(dlqRefundRes.reason, 'refunded');
    assert.equal(refunded, true);

    assert.equal(REPORT_QUEUE_NAME, 'cosmiccouncil-reports-queue');
    assert.equal(REPORT_DLQ_NAME, 'cosmiccouncil-reports-dlq');
  });

  // 9. Per-stage AbortController timeout resolver honors overrides and bounds
  await test('Per-stage AbortController timeout resolver enforces defaults and env overrides', () => {
    assert.equal(resolveReportStageTimeoutMs('synthesis', {}), 120_000);
    assert.equal(resolveReportStageTimeoutMs('verify', {}), 90_000);
    assert.equal(resolveReportStageTimeoutMs('autocorrect', {}), 120_000);
    assert.equal(
      resolveReportStageTimeoutMs('verify', { REPORT_VERIFY_TIMEOUT_MS: '45000' }),
      45_000
    );
    assert.equal(
      resolveReportStageTimeoutMs('synthesis', { OPENROUTER_STAGE_TIMEOUT_MS: '75000' }),
      75_000
    );
    // Out-of-bounds value falls back safely
    assert.equal(
      resolveReportStageTimeoutMs('synthesis', { REPORT_SYNTHESIS_TIMEOUT_MS: '10' }),
      120_000
    );
  });

  // 10. Static Web-purity audit across worker.prep.ts & report execution modules
  await test('Static Web-purity audit confirms zero node:* imports across worker.prep.ts runtime modules', () => {
    const webPureFiles = [
      'worker.prep.ts',
      'server/lib/prepQueueProducer.ts',
      'server/lib/supabaseAdmin.ts',
      'server/workers/reportWorker.ts',
      'server/services/instantClarityVerification.ts',
      'server/services/openrouter.ts',
      'server/services/pdfGenerator.ts',
      'server/services/email.ts',
    ];
    for (const rel of webPureFiles) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      assert.equal(
        /^\s*(?:import|export)\s.*['"]node:/m.test(content),
        false,
        `${rel} must not contain static node:* imports`
      );
      assert.equal(
        /require\(['"]node:/.test(content),
        false,
        `${rel} must not contain require('node:*')`
      );
    }
  });

  console.log(`\nALL ${passed} PHASE 02 OFFLINE VERIFICATION CHECKS PASSED.`);
}

main().catch((err) => {
  console.error('\nPHASE 02 VERIFICATION FAILED:', err);
  process.exit(1);
});
