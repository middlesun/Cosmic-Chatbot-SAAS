/**
 * Phase 03 Offline Verification Suite
 * ---------------------------------------------------------------------------
 * Tests ALL Phase 03 invariants offline (zero live DB, zero live deploys, zero paid APIs):
 *   1. Web-purity check (0 direct `node:*` imports in `lib/instantClaritySchema.ts` & `server/workers/reportWorker.ts`)
 *   2. Router Auth Enforcement (`requireAuth` + `requireAdmin` mounted on adminInstantClarityRouter)
 *   3. Honest Lifecycle & Cost Display (`deriveOrderLifecycleState`)
 *   4. Non-404 Live & Fallback Traces (`buildLiveOrFallbackOrderTrace` + `buildCheckpointInventoryFromRow`)
 *   5. Terminal Trace Immutability & Pre-053 Fallback (`saveOrderTraceWithStore`)
 *   6. Financial Reconciliation Confidence & Batch/Legacy/Ambiguous/Refund Rules (`reconcileOrderTransactions`)
 *   7. Independent Privacy-Safe Export Leak Test (`sanitizeReportOrderTracePrivacySafe`)
 *
 * Run: npx tsx scripts/verifyPhase03Inspector.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  PRIVACY_SAFE_REDACTED_CATEGORIES,
  sanitizeReportOrderTracePrivacySafe,
  type ReportOrderTrace,
  type ReportOrderTracePiiContext,
} from '../lib/instantClaritySchema';
import {
  computeUtf8ByteSize,
  deriveOrderLifecycleState,
  saveOrderTraceWithStore,
} from '../server/workers/reportWorker';
import {
  buildCheckpointInventoryFromRow,
  buildLiveOrFallbackOrderTrace,
  reconcileOrderTransactions,
} from '../server/routes/adminInstantClarity';

interface TestResult {
  name: string;
  passed: boolean;
  detail?: string;
}

const results: TestResult[] = [];

async function runTest(name: string, fn: () => void | Promise<void>): Promise<void> {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    const message = err instanceof Error ? err.stack || err.message : String(err);
    results.push({ name, passed: false, detail: message });
    console.error(`  [FAIL] ${name}\n         ${message}`);
  }
}

function makeFakeTraceForLeakTest(): {
  trace: ReportOrderTrace;
  piiContext: ReportOrderTracePiiContext;
  extraSecrets: Array<{ name: string; value: string }>;
  mustNotLeak: string[];
} {
  const userId = '11111111-2222-3333-4444-555555555555';
  const profileId = 'aaaa1111-bbbb-2222-cccc-333333333333';
  const partnerProfileId = 'dddd1111-eeee-2222-ffff-444444444444';
  const convoId = '99991111-8888-7777-6666-555544443333';

  const primaryName = 'Aarav Mehta';
  const primaryShort = 'Aaru';
  const partnerName = 'Priya Sharma';
  const partnerShort = 'Priy';
  const dob = '1991-07-14';
  const tob = '06:42:00';
  const birthCity = 'Jaipur';
  const birthState = 'Rajasthan';
  const birthCountry = 'India';
  const lat = '26.9124';
  const lon = '75.7873';
  const email = 'aarav.mehta@example.com';
  const phone = '+91 98765 43210';
  const ipv4 = '203.0.113.42';
  const openRouterKey = 'sk-or-v1-supersecretkey1234567890';
  const resendKey = 're_secret_key_9999998888';
  const sbSecret = 'sb_secret_abcdef1234567890';
  const bearerToken = 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
  const jwtOnly = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyIjoiYWFyYXYifQ.abcd1234efgh5678';
  const cookieVal = 'session=xyz123secretcookievalue; HttpOnly';
  const envSecret = 'ULTRA_SECRET_CUSTOM_SIGNING_TOKEN_98765';

  const piiContext: ReportOrderTracePiiContext = {
    userId,
    email,
    phone,
    ipAddresses: [ipv4],
    linkedConversationId: convoId,
    primary: {
      profileId,
      name: primaryName,
      shortName: primaryShort,
      birthDate: dob,
      birthTime: tob,
      birthCity,
      birthState,
      birthCountry,
      latitude: Number(lat),
      longitude: Number(lon),
    },
    partner: {
      profileId: partnerProfileId,
      name: partnerName,
      shortName: partnerShort,
      birthDate: '1993-11-28',
      birthTime: '14:15:00',
      birthCity: 'Pune',
      birthState: 'Maharashtra',
      birthCountry: 'Sri Lanka',
      latitude: 18.5204,
      longitude: 73.8567,
    },
  };

  const trace = {
    schemaVersion: 'ic_order_trace.1.0',
    orderId: 'order-test-leak-001',
    userId,
    productId: 'prod-001',
    productSlug: 'marriage-prospects',
    productName: 'Marriage Prospects & Timing',
    astrologyMode: 'vedic',
    capturedAt: '2026-12-24T00:00:00.000Z',
    retentionExpiresAt: '2027-01-24T00:00:00.000Z',
    finalStatus: 'completed',
    isFinal: true,
    attemptNumber: 1,
    errorCode: null,
    errorMessage: `Upstream failed for ${primaryName} (${email}) from IP ${ipv4} using ${openRouterKey} and ${envSecret}`,
    authorization: 'Bearer should-be-redacted-header',
    cookie: cookieVal,
    orderMeta: {
      batchId: null,
      chargeTxId: 'tx-charge-1',
      chargeReferenceId: 'order-test-leak-001',
      refundTxId: null,
      recoveryHold: false,
      recoveryHoldReason: null,
      recoveryHoldAt: null,
      isTestOrder: false,
      creditsCharged: 1500,
      refundedAt: null,
      attemptCount: 1,
      maxAttempts: 3,
      linkedConversationId: convoId,
      createdAt: '2026-12-24T00:00:00.000Z',
      completedAt: '2026-12-24T00:02:00.000Z',
    },
    profileSnapshots: {
      chartA: {
        id: profileId,
        name: primaryName,
        shortName: primaryShort,
        birthDate: dob,
        birthTime: tob,
        birthCity,
        birthState,
        birthCountry,
        latitude: Number(lat),
        longitude: Number(lon),
        timezoneOffset: 5.5,
      },
      chartB: {
        id: partnerProfileId,
        name: partnerName,
        shortName: partnerShort,
        birthDate: '1993-11-28',
        birthTime: '14:15:00',
        birthCity: 'Pune',
        birthState: 'Maharashtra',
        birthCountry: 'Sri Lanka',
        latitude: 18.5204,
        longitude: 73.8567,
        timezoneOffset: 5.5,
      },
    },
    inputs: {
      userQuestion: `Will ${primaryName} (call me ${primaryShort}) marry ${partnerName} (${partnerShort})? Reach me at ${phone} or ${email}.`,
      systemPrompt: `Context for ${primaryName} born ${dob} at ${tob} in ${birthCity}, ${birthState}, ${birthCountry} (${lat}, ${lon}). Header Cookie: ${cookieVal}. Key ${sbSecret}.`,
      userPrompt: `Compare ${primaryName} (${profileId}) and ${partnerName} (${partnerProfileId}). Auth: ${bearerToken}`,
      assembledSystemPrompt: `System instructions containing ${birthCity}, latitude=${lat}, longitude=${lon}, jwt=${jwtOnly}`,
      assembledUserPrompt: `Assembled prompt mentioning ${partnerName}, born 1993-11-28, phone ${phone}, resend ${resendKey}`,
      evidence: {
        combinedMarkdown: `Chart A (${primaryName}, ${dob}, ${tob}, ${birthCity}) vs Chart B (${partnerName}, Pune). IP=${ipv4}`,
        natalMarkdown: `Natal record for ${primaryName} / ${primaryShort} at coords ${lat}, ${lon}.`,
        partnerMarkdown: `Partner record for ${partnerName} / ${partnerShort} email ${email}.`,
        parsedJson: {
          ownerId: userId,
          client_ip: ipv4,
          note: `Raw note for ${primaryName} (${convoId})`,
          nestedArray: [
            `secret=${openRouterKey}`,
            { email, phone, lat: Number(lat), lon: Number(lon), Authorization: 'Basic abcdef' },
          ],
        },
        overflowLog: [`Overflow hit for ${partnerName} in ${birthState}, ${birthCountry}`],
      },
    },
    stages: [
      {
        stageKey: 'primary_pass_1',
        label: 'Pass 1 Synthesis',
        model: 'anthropic/claude-sonnet-4',
        status: 'completed',
        provider: 'openrouter',
        rawResponse: `Dear ${primaryName} (${primaryShort}), your alignment with ${partnerName} born in Pune near 18.5204, 73.8567 is grounded.`,
        error: `Transient error with ${openRouterKey} and Authorization: Bearer secret123456`,
        requestParams: {
          temperature: 0.3,
          authorization: 'Bearer param-secret',
        },
      },
    ],
    finalMarkdown: `Final report prepared for ${primaryName} (user ${userId}, ${email}, ${phone}) and ${partnerName} (${partnerShort}), born ${dob} at ${tob} in ${birthCity}, ${birthState}, ${birthCountry}.`,
    metrics: {
      totalInputTokens: 1200,
      totalOutputTokens: 800,
      cachedTokens: 200,
      reasoningTokens: 100,
      totalCostUsd: 0.12,
      totalDurationMs: 4200,
    },
    privacyMetadata: {
      exportMode: 'full_admin',
      redactedCategories: [],
      secretRedactionApplied: true,
      containsSensitiveConsultationData: true,
    },
  } as unknown as ReportOrderTrace;

  const extraSecrets = [{ name: 'CUSTOM_TOKEN', value: envSecret }];

  const mustNotLeak = [
    userId,
    profileId,
    partnerProfileId,
    convoId,
    primaryName,
    'Aarav',
    'Mehta',
    primaryShort,
    partnerName,
    'Priya',
    'Sharma',
    partnerShort,
    dob,
    '14/07/1991',
    tob,
    '06:42',
    '1993-11-28',
    '14:15',
    birthCity,
    birthState,
    birthCountry,
    'Pune',
    'Maharashtra',
    lat,
    lon,
    '18.5204',
    '73.8567',
    email,
    phone,
    ipv4,
    openRouterKey,
    resendKey,
    sbSecret,
    jwtOnly,
    'xyz123secretcookievalue',
    envSecret,
    'should-be-redacted-header',
    'param-secret',
    'secret123456',
    'Basic abcdef',
  ];

  return { trace, piiContext, extraSecrets, mustNotLeak };
}

async function main() {
  console.log('\n=== CosmicCouncil Phase 03 Offline Verification ===\n');

  // 1. Web-purity check
  await runTest('Web-purity: 0 direct node:* imports in instantClaritySchema.ts & reportWorker.ts', () => {
    const files = ['lib/instantClaritySchema.ts', 'server/workers/reportWorker.ts'];
    const nodeImportRe = /(?:from\s+['"]node:|require\(\s*['"]node:)/;
    for (const rel of files) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
      assert.equal(
        nodeImportRe.test(content),
        false,
        `Unexpected node:* import detected in ${rel}`
      );
    }
    assert.equal(computeUtf8ByteSize({ hello: 'world' }), 17);
  });

  // 2. Router Auth Enforcement
  await runTest('Auth: adminInstantClarity router enforces requireAuth + requireAdmin & no select(*) on orders/traces/reconciliation', () => {
    const routeSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'server/routes/adminInstantClarity.ts'),
      'utf8'
    );
    assert.match(routeSrc, /router\.use\(\s*requireAuth\s*,\s*requireAdmin\s*\)/);
    const phase03Section = routeSrc.split('\n').slice(1699).join('\n');
    assert.equal(
      /\.select\(\s*['"]\*['"]\s*\)/.test(phase03Section),
      false,
      'Found forbidden select(*) in order/trace/reconciliation section of adminInstantClarity.ts'
    );
    assert.match(routeSrc, /modeParam\s*===\s*['"]privacy-safe['"]/);
    assert.match(routeSrc, /sanitizeReportOrderTracePrivacySafe/);
  });

  // 3. Honest lifecycle & cost display
  await runTest('Lifecycle & honest cost display: not_recorded / partial / final / held / stalled / recovering', () => {
    const now = Date.parse('2026-12-24T12:00:00.000Z');

    const legacyNull = deriveOrderLifecycleState(
      { status: 'failed', generation_cost_usd: null, cost_is_partial: false },
      now
    );
    assert.equal(legacyNull.lifecycleState, 'failed');
    assert.equal(legacyNull.costDisplayState, 'not_recorded');

    const activePartial = deriveOrderLifecycleState(
      {
        status: 'processing',
        generation_cost_usd: 0.042,
        cost_is_partial: true,
        lease_expires_at: '2026-12-24T12:10:00.000Z',
        last_heartbeat_at: '2026-12-24T11:59:00.000Z',
        attempt_count: 1,
      },
      now
    );
    assert.equal(activePartial.lifecycleState, 'active');
    assert.equal(activePartial.isStale, false);
    assert.equal(activePartial.costDisplayState, 'partial');

    const stalledLease = deriveOrderLifecycleState(
      {
        status: 'processing',
        generation_cost_usd: 0.03,
        cost_is_partial: true,
        lease_expires_at: '2026-12-24T11:30:00.000Z',
        attempt_count: 1,
      },
      now
    );
    assert.equal(stalledLease.lifecycleState, 'stalled');
    assert.equal(stalledLease.isStale, true);
    assert.match(stalledLease.staleReason || '', /Lease expired/i);
    assert.equal(stalledLease.costDisplayState, 'partial');

    const recovering = deriveOrderLifecycleState(
      {
        status: 'processing',
        generation_cost_usd: 0.08,
        cost_is_partial: true,
        lease_expires_at: '2026-12-24T12:10:00.000Z',
        last_heartbeat_at: '2026-12-24T11:59:30.000Z',
        attempt_count: 2,
      },
      now
    );
    assert.equal(recovering.lifecycleState, 'recovering');

    const held = deriveOrderLifecycleState(
      {
        status: 'processing',
        recovery_hold: true,
        lease_expires_at: '2026-12-24T07:05:12.085Z',
        generation_cost_usd: null,
      },
      now
    );
    assert.equal(held.lifecycleState, 'held');
    assert.equal(held.isStale, false);
    assert.equal(held.costDisplayState, 'not_recorded');

    const completedFinal = deriveOrderLifecycleState(
      { status: 'completed', generation_cost_usd: 0.19, cost_is_partial: false },
      now
    );
    assert.equal(completedFinal.lifecycleState, 'completed');
    assert.equal(completedFinal.costDisplayState, 'final');
  });

  // 4. Non-404 live & fallback traces
  await runTest('Non-404 live/fallback trace: queued, active, stalled, held, legacy step_outputs_json', () => {
    const nowMs = Date.parse('2026-12-24T12:00:00.000Z');

    const queued = buildLiveOrFallbackOrderTrace(
      {
        id: 'ord-q',
        user_id: 'usr-1',
        report_catalog_id: 'cat-1',
        status: 'queued',
        queued_at: '2026-12-24T11:59:30.000Z',
        created_at: '2026-12-24T11:59:00.000Z',
        credits_charged: 1500,
      },
      { nowMs }
    );
    assert.equal(queued.isFinal, false);
    assert.equal(queued.lifecycleState, 'queued');
    assert.ok(queued.lastPersistedProgressAt);

    const active = buildLiveOrFallbackOrderTrace(
      {
        id: 'ord-a',
        user_id: 'usr-1',
        report_catalog_id: 'cat-1',
        status: 'processing',
        lease_expires_at: '2026-12-24T12:15:00.000Z',
        last_heartbeat_at: '2026-12-24T11:59:45.000Z',
        last_progress_at: '2026-12-24T11:59:40.000Z',
        generation_cost_usd: 0.05,
        cost_is_partial: true,
        attempt_count: 1,
      },
      { nowMs }
    );
    assert.equal(active.isFinal, false);
    assert.equal(active.lifecycleState, 'active');
    assert.equal(active.stale, false);
    assert.equal(active.costDisplayState, 'partial');

    const stalled = buildLiveOrFallbackOrderTrace(
      {
        id: 'ord-s',
        user_id: 'usr-1',
        report_catalog_id: 'cat-1',
        status: 'processing',
        lease_expires_at: '2026-12-24T11:00:00.000Z',
        last_progress_at: '2026-12-24T10:55:00.000Z',
        attempt_count: 1,
      },
      { nowMs }
    );
    assert.equal(stalled.isFinal, false);
    assert.equal(stalled.lifecycleState, 'stalled');
    assert.equal(stalled.stale, true);
    assert.equal(stalled.lastPersistedProgressAt, '2026-12-24T10:55:00.000Z');

    const held = buildLiveOrFallbackOrderTrace(
      {
        id: 'ord-h',
        user_id: 'usr-1',
        report_catalog_id: 'cat-1',
        status: 'processing',
        recovery_hold: true,
        recovery_hold_reason: 'Pre-deploy inspection hold',
        lease_expires_at: '2026-12-24T07:05:12.085Z',
        last_progress_at: '2026-12-24T07:01:00.000Z',
        step_outputs_json: [
          { stepNumber: 1, title: 'Pass 1 Analysis', content: 'A'.repeat(2400), completedAt: '2026-12-24T07:00:55.000Z' },
        ],
      },
      { nowMs }
    );
    assert.equal(held.isFinal, false);
    assert.equal(held.lifecycleState, 'held');
    assert.equal(held.isLegacyFallback, true);
    assert.equal(held.checkpointInventory?.checkpointType, 'legacy_step_outputs');
    assert.equal(held.checkpointInventory?.stepOutputsCount, 1);
    assert.ok((held.checkpointInventory?.stepOutputsByteSize || 0) > 2400);

    const inv = buildCheckpointInventoryFromRow({
      step_outputs_json: [{ stepNumber: 1, title: 'P1', content: 'abc' }],
      checkpoint_json: {
        primaryStepsValid: true,
        primaryCompletedCount: 1,
        expectedPrimarySteps: 2,
        lastAutoCorrectedMarkdown: 'draft',
        autoCorrectPasses: 1,
      },
    });
    assert.equal(inv.checkpointType, 'phase02_structured');
    assert.equal(inv.hasAutoCorrectedDraft, true);
    assert.equal(inv.autoCorrectPasses, 1);
  });

  // 5. Terminal immutability & pre-053 fallback
  await runTest('Immutability: saveOrderTraceWithStore updates live rows, blocks overwrite after is_final=true, handles pre-053 fallback', async () => {
    const db = new Map<string, Record<string, unknown>>();
    let seq = 1;
    let simulateMissing053Cols = false;

    const makeStore = () => ({
      async findLatestByOrderId(orderId: string) {
        const rows = Array.from(db.values()).filter((r) => r.report_order_id === orderId);
        if (rows.length === 0) return null;
        const latest = rows[rows.length - 1];
        return {
          id: String(latest.id),
          is_final: (latest.is_final as boolean | undefined) ?? null,
          final_status: (latest.final_status as string | undefined) ?? null,
          attempt_number: (latest.attempt_number as number | undefined) ?? null,
        };
      },
      async updateById(id: string, payload: Record<string, unknown>) {
        if (simulateMissing053Cols && ('is_final' in payload || 'attempt_number' in payload || 'updated_at' in payload)) {
          return { error: { code: '42703', message: 'column "is_final" does not exist' } };
        }
        const cur = db.get(id);
        if (!cur) return { error: { message: 'not found' } };
        db.set(id, { ...cur, ...payload });
        return { error: null };
      },
      async insert(payload: Record<string, unknown>) {
        if (simulateMissing053Cols && ('is_final' in payload || 'attempt_number' in payload || 'updated_at' in payload)) {
          return { error: { code: '42703', message: 'column "is_final" does not exist' } };
        }
        const id = `trace-${seq++}`;
        db.set(id, { id, ...payload });
        return { error: null };
      },
    });

    const baseTrace = {
      schemaVersion: 'ic_order_trace.1.0',
      orderId: 'ord-imm-1',
      userId: 'usr-1',
      productId: 'prod-1',
      productSlug: 'test',
      productName: 'Test Report',
      astrologyMode: 'vedic',
      capturedAt: '2026-12-24T10:00:00.000Z',
      retentionExpiresAt: '2027-01-24T10:00:00.000Z',
      finalStatus: 'processing',
      isFinal: false,
      attemptNumber: 1,
      errorCode: null,
      errorMessage: null,
    } as unknown as ReportOrderTrace;

    const store = makeStore();
    const r1 = await saveOrderTraceWithStore(baseTrace, store);
    assert.equal(r1.action, 'inserted');
    assert.equal(r1.saved, true);

    const r2 = await saveOrderTraceWithStore({ ...baseTrace, capturedAt: '2026-12-24T10:01:00.000Z' }, store);
    assert.equal(r2.action, 'updated');

    const r3 = await saveOrderTraceWithStore(
      { ...baseTrace, finalStatus: 'completed', isFinal: true, capturedAt: '2026-12-24T10:02:00.000Z' },
      store
    );
    assert.equal(r3.action, 'updated');
    const savedFinal = db.get('trace-1');
    assert.equal(savedFinal?.is_final, true);
    assert.equal(savedFinal?.final_status, 'completed');

    // Attempt stale live overwrite
    const r4 = await saveOrderTraceWithStore(
      { ...baseTrace, finalStatus: 'processing', isFinal: false, capturedAt: '2026-12-24T10:03:00.000Z' },
      store
    );
    assert.equal(r4.action, 'rejected_immutable');
    assert.equal(r4.saved, false);

    // Attempt final overwrite
    const r5 = await saveOrderTraceWithStore(
      { ...baseTrace, finalStatus: 'failed', isFinal: true, capturedAt: '2026-12-24T10:04:00.000Z' },
      store
    );
    assert.equal(r5.action, 'rejected_immutable');
    assert.equal(db.get('trace-1')?.final_status, 'completed');
    assert.equal(db.get('trace-1')?.captured_at, '2026-12-24T10:02:00.000Z');

    // Pre-053 missing column fallback
    simulateMissing053Cols = true;
    const pre053Insert = await saveOrderTraceWithStore({ ...baseTrace, orderId: 'ord-pre053' }, store);
    assert.equal(pre053Insert.action, 'inserted');
    const pre053Update = await saveOrderTraceWithStore({ ...baseTrace, orderId: 'ord-pre053', finalStatus: 'completed', isFinal: true }, store);
    assert.equal(pre053Update.action, 'updated');
  });

  // 6. Financial reconciliation rules
  await runTest('Reconciliation: exact_fk, exact_order_ref, batch_ref, legacy_catalog_ref_inferred, ambiguous, refund, test_order', () => {
    // exact_fk
    const recFk = reconcileOrderTransactions(
      {
        id: 'o1',
        user_id: 'u1',
        charge_tx_id: 'tx-fk-1',
        credits_charged: 1500,
        created_at: '2026-12-24T10:00:00.000Z',
      },
      [{ id: 'tx-fk-1', user_id: 'u1', tx_type: 'report_order', amount: -1500, balance_after: 500, reference_id: 'o1', created_at: '2026-12-24T10:00:00.000Z' }]
    );
    assert.equal(recFk.status, 'reconciled');
    assert.equal(recFk.chargeMatchConfidence, 'exact_fk');
    assert.equal(recFk.matchedChargeAmount, 1500);

    // exact_order_ref
    const recOrderRef = reconcileOrderTransactions(
      { id: 'o2', user_id: 'u1', credits_charged: 2000, created_at: '2026-12-24T10:00:00.000Z' },
      [{ id: 'tx-ref-2', user_id: 'u1', tx_type: 'report_order', amount: -2000, reference_id: 'o2', created_at: '2026-12-24T10:00:00.000Z' }]
    );
    assert.equal(recOrderRef.status, 'reconciled');
    assert.equal(recOrderRef.chargeMatchConfidence, 'exact_order_ref');

    // batch_ref with siblings + totals
    const recBatch = reconcileOrderTransactions(
      { id: 'o3a', user_id: 'u1', batch_id: 'batch-1', credits_charged: 1500, created_at: '2026-12-24T10:00:00.000Z' },
      [{ id: 'tx-b1', user_id: 'u1', tx_type: 'report_order', amount: -3500, reference_id: 'batch-1', created_at: '2026-12-24T10:00:00.000Z' }],
      [
        { id: 'o3a', credits_charged: 1500, refunded_at: null, status: 'completed' },
        { id: 'o3b', credits_charged: 2000, refunded_at: '2026-12-24T10:05:00.000Z', status: 'failed' },
      ]
    );
    assert.equal(recBatch.status, 'reconciled_batch');
    assert.equal(recBatch.chargeMatchConfidence, 'batch_ref');
    assert.equal(recBatch.batchSiblingCount, 2);
    assert.equal(recBatch.batchTotalCredits, 3500);
    assert.equal(recBatch.batchRefundedCredits, 2000);

    // legacy_catalog_ref_inferred (single within +-10m)
    const recLegacy = reconcileOrderTransactions(
      {
        id: 'o4',
        user_id: 'u1',
        report_catalog_id: 'cat-marriage',
        credits_charged: 1500,
        created_at: '2026-12-24T10:00:00.000Z',
      },
      [
        { id: 'tx-leg-1', user_id: 'u1', tx_type: 'report_order', amount: -1500, reference_id: 'cat-marriage', created_at: '2026-12-24T10:02:00.000Z' },
        // Outside +-10m window: should be ignored
        { id: 'tx-leg-old', user_id: 'u1', tx_type: 'report_order', amount: -1500, reference_id: 'cat-marriage', created_at: '2026-12-24T09:00:00.000Z' },
      ]
    );
    assert.equal(recLegacy.status, 'reconciled_inferred');
    assert.equal(recLegacy.chargeMatchConfidence, 'legacy_catalog_ref_inferred');

    // ambiguous (2 matches within +-10m)
    const recAmbig = reconcileOrderTransactions(
      {
        id: 'o5',
        user_id: 'u1',
        report_catalog_id: 'cat-marriage',
        credits_charged: 1500,
        created_at: '2026-12-24T10:00:00.000Z',
      },
      [
        { id: 'tx-a1', user_id: 'u1', tx_type: 'report_order', amount: -1500, reference_id: 'cat-marriage', created_at: '2026-12-24T10:01:00.000Z' },
        { id: 'tx-a2', user_id: 'u1', tx_type: 'report_order', amount: -1500, reference_id: 'cat-marriage', created_at: '2026-12-24T10:03:00.000Z' },
      ]
    );
    assert.equal(recAmbig.status, 'ambiguous');
    assert.equal(recAmbig.chargeMatchConfidence, 'ambiguous');
    assert.equal(recAmbig.ambiguousCandidateCount, 2);

    // Individual refund via exact_fk
    const recRefundFk = reconcileOrderTransactions(
      {
        id: 'o6',
        user_id: 'u1',
        charge_tx_id: 'tx-c6',
        refund_tx_id: 'tx-r6',
        credits_charged: 1500,
        refunded_at: '2026-12-24T10:10:00.000Z',
        created_at: '2026-12-24T10:00:00.000Z',
      },
      [
        { id: 'tx-c6', user_id: 'u1', tx_type: 'report_order', amount: -1500, reference_id: 'o6', created_at: '2026-12-24T10:00:00.000Z' },
        { id: 'tx-r6', user_id: 'u1', tx_type: 'refund', amount: 1500, reference_id: 'o6', created_at: '2026-12-24T10:10:00.000Z' },
      ]
    );
    assert.equal(recRefundFk.status, 'refunded');
    assert.equal(recRefundFk.refundMatchConfidence, 'exact_fk');
    assert.equal(recRefundFk.matchedRefundAmount, 1500);
    assert.equal(recRefundFk.expectedNetCredits, 0);

    // Individual refund via exact_order_ref
    const recRefundRef = reconcileOrderTransactions(
      {
        id: 'o7',
        user_id: 'u1',
        credits_charged: 1500,
        refunded_at: '2026-12-24T10:10:00.000Z',
        created_at: '2026-12-24T10:00:00.000Z',
      },
      [
        { id: 'tx-c7', user_id: 'u1', tx_type: 'report_order', amount: -1500, reference_id: 'o7', created_at: '2026-12-24T10:00:00.000Z' },
        { id: 'tx-r7', user_id: 'u1', tx_type: 'refund', amount: 1500, reference_id: 'o7', created_at: '2026-12-24T10:10:00.000Z' },
      ]
    );
    assert.equal(recRefundRef.status, 'refunded');
    assert.equal(recRefundRef.refundMatchConfidence, 'exact_order_ref');

    // Test order
    const recTest = reconcileOrderTransactions(
      { id: 'o8', user_id: 'u1', is_test_order: true, credits_charged: 0 },
      []
    );
    assert.equal(recTest.status, 'test_order');
    assert.equal(recTest.creditsCharged, 0);
  });

  // 7. Independent Privacy-Safe Export Leak Test
  await runTest('Privacy-Safe Export Leak Test: 0 leaks across prompts, model outputs, errors, and nested evidence', () => {
    const { trace, piiContext, extraSecrets, mustNotLeak } = makeFakeTraceForLeakTest();
    const sanitized = sanitizeReportOrderTracePrivacySafe(trace, piiContext, extraSecrets);
    const serialized = JSON.stringify(sanitized);

    const leaks: string[] = [];
    for (const needle of mustNotLeak) {
      if (serialized.toLowerCase().includes(needle.toLowerCase())) {
        leaks.push(needle);
      }
    }
    assert.deepEqual(leaks, [], `Privacy-Safe export leaked sensitive values: ${leaks.join(', ')}`);
    assert.equal(sanitized.privacyMetadata.exportMode, 'privacy_safe');
    assert.equal(sanitized.privacyMetadata.containsSensitiveConsultationData, false);
    assert.equal(
      sanitized.privacyMetadata.redactedCategories.length,
      PRIVACY_SAFE_REDACTED_CATEGORIES.length
    );
    // Structural fields remain intact for diagnostic utility
    assert.equal(sanitized.orderId, 'order-test-leak-001');
    assert.equal(sanitized.productName, 'Marriage Prospects & Timing');
    assert.equal(sanitized.finalStatus, 'completed');
  });

  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;
  console.log(`\nSummary: ${passed}/${results.length} passed, ${failed} failed.\n`);
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
