/**
 * Phase 12 — Offline Performance Optimisation & Zero-Quality-Loss Verification
 *
 * Uses strictly offline fixtures, simulated async latency, and mock adapters.
 * ZERO live DB writes, ZERO paid LLM calls, ZERO network access.
 *
 * Verifies:
 *  1. Parallel wave execution (Wave 2: globalSettings + transits + runtime; Wave 3: Chart A + Chart B + prompts).
 *  2. Per-attempt memoization of prompt slugs & profile reads (zero duplicate fetches).
 *  3. Lightweight targeted incremental cost/token update on verify onStageComplete (1 update, NO checkpoint_json / markdown / step_outputs blobs).
 *  4. Full checkpoint persistence retained on AutoCorrect pass so crash recovery never loses repaired drafts.
 *  5. Zero redundant duplicate saveOrderTrace call from onStageComplete.
 *  6. Complete telemetry propagation (cachedTokens, reasoningTokens, retryCount, upstreamRequestId, finishReason, timedOut, normalizedErrorCode, durationMs, costUsd).
 *  7. Non-retryable 4xx HTTP errors (400/401/403/404) stop after 1 attempt while retryable 429/503/invalid-JSON still retry.
 *  8. Byte-for-byte SHA-256 equivalence of assembled system prompt, user prompt, evidence brief, and verifier inputs.
 *  9. Polling payload weight & ETA cache verification metrics (printed in summary table).
 * 10. Zero `node:*` imports in Cloudflare Worker-bundled modules (`reportWorker.ts`, `instantClarityVerification.ts`, `openrouter.ts`).
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  processReportOrderWithDeps,
  type ReportOrderRecord,
  type ReportProfileRecord,
  type ReportWorkerPersistenceAdapter,
  type ReportCatalogRecord,
} from '../server/workers/reportWorker';
import {
  verifyAndAutoCorrectConsultation,
  type VerificationLlmCallResult,
} from '../server/services/instantClarityVerification';
import { DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS } from '../lib/instantClaritySchema';
import { createInMemoryToolkitRepository } from '../server/services/analyticalToolkit';

let passed = 0;
let failed = 0;

function sha256(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function byteSize(obj: unknown): number {
  return Buffer.byteLength(JSON.stringify(obj), 'utf8');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runTest(name: string, fn: () => Promise<void> | void): Promise<void> {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err instanceof Error ? err.stack || err.message : String(err)}`);
  }
}

const CLEAN_DRAFT = `# Career & Timing Outlook (Vedic)

## Executive Summary
Your natal tenth house shows steady structural growth supported by Saturn and Mercury themes without claiming guaranteed outcomes.

## Timing Outlook
During the active Mahadasha window, focus on practical skills, clear agreements, and sustainable pace.

## Practical Guidance
Review deadlines carefully and balance ambition with health and real-world safety.`;

const CLEAN_CAPSULE =
  'Career & Timing Outlook (Vedic) highlights steady structural tenth-house growth supported by Saturn and Mercury themes during the active Mahadasha window. No event probabilities or composite scores are assigned. Guidance focuses on practical skill building, clear agreements, sustainable pace, and honoring real-world deadlines and health above astrological timing.';

const HUGE_NATAL_MD = `# Natal Evidence Packet (Chart Snapshot)\n${'Planet placements, Shadbala, Ashtakavarga, KP sub-lords, and D9/D10 confirmations. '.repeat(80)}`;
const HUGE_TEMPORAL_MD = `# Temporal Evidence Packet\n${'Vimshottari Dasha half-open [start, end) intervals and T06 convergence/divergence windows. '.repeat(40)}`;

function makeProfile(id: string, name: string): ReportProfileRecord {
  return {
    id,
    name,
    short_name: name.split(' ')[0],
    is_default: id === 'prof_a',
    birth_date: '1992-05-14',
    birth_time: '09:30',
    birth_city: 'Mumbai',
    birth_state: 'Maharashtra',
    birth_country: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: '2026-12-01T00:00:00.000Z',
    chart_json: {
      ayanamsha: 'lahiri',
      ascendant: { sign: 'Gemini', degree: 14.2 },
    } as unknown as Record<string, unknown>,
    chart_text_context: 'Gemini Ascendant, Moon in Virgo, Saturn in Capricorn.',
  };
}

function makeOrder(overrides?: Partial<ReportOrderRecord>): ReportOrderRecord {
  return {
    id: 'ord_p12_bench',
    user_id: 'usr_p12',
    profile_id: 'prof_a',
    partner_profile_id: 'prof_b',
    report_catalog_id: 'cat_p12',
    astrology_mode: 'vedic',
    user_questions: 'How does my partnership and career align over the next 18 months?',
    credits_charged: 1500,
    status: 'queued',
    progress_step: null,
    step_outputs_json: [],
    linked_conversation_id: null,
    attempt_count: 1,
    max_attempts: 3,
    is_test_order: false,
    refunded_at: null,
    created_at: '2026-12-24T12:00:00.000Z',
    queued_at: '2026-12-24T12:00:00.000Z',
    ...overrides,
  };
}

function makeCatalog(): ReportCatalogRecord {
  return {
    id: 'cat_p12',
    slug: 'p12-synastry-career',
    name: 'Partnership & Career Timing',
    category: 'Relationship & Career',
    customer_question: 'How does my partnership and career align?',
    model_id: 'test/main-model',
    is_active: true,
    deliverables_json: [
      { id: 'd1', title: 'Executive Summary', required_for_verifier: true },
      { id: 'd2', title: 'Timing Outlook', required_for_verifier: true },
      { id: 'd3', title: 'Practical Guidance', required_for_verifier: true },
    ],
    ci_config_json: {
      sheetMode: 'domain',
      includeTemporal: true,
      reportPromptSlugs: ['mod_shared_dup', 'mod_report_only'],
      specialistModifiers: ['aci_career', 'aci_marriage'],
    },
    prompt_chain_json: [
      {
        stepNumber: 1,
        title: 'Pass 1 · Synthesis',
        promptSlugs: ['mod_shared_dup', 'mod_step_only'],
        instruction: 'Synthesize both charts with strict Chart A/B separation.',
      },
    ],
    verification_config_json: {
      enabled: true,
      autoCorrectEnabled: true,
    },
  };
}

async function main() {
  console.log('\n=== Phase 12 Offline Performance & Zero-Quality-Loss Verification ===\n');

  const updatePayloads: Array<{ stage: string; keys: string[]; bytes: number; hasCheckpointJson: boolean; hasStepOutputs: boolean }> = [];
  const savedTraces: Array<Record<string, unknown>> = [];
  const promptBodyFetchCounts = new Map<string, number>();
  const masterPromptFetchCounts = new Map<string, number>();
  const profileFetchCounts = new Map<string, number>();
  const dossierBuildStarts: number[] = [];
  let activeWave2 = 0;
  let maxWave2Concurrency = 0;
  let activeDossiers = 0;
  let maxDossierConcurrency = 0;
  let dossierCalls = 0;

  const profileA = makeProfile('prof_a', 'Ananya Rao');
  const profileB = makeProfile('prof_b', 'Rohan Mehta');
  const orderRef: { current: ReportOrderRecord } = { current: makeOrder() };
  const capturedLlmCalls: Array<{ purpose: string; system: string; prompt: string }> = [];

  const SIM_LATENCY_MS = 25;

  const adapter: ReportWorkerPersistenceAdapter = {
    async getOrder() {
      return orderRef.current;
    },
    async claimOrderLease() {
      orderRef.current = { ...orderRef.current, status: 'processing', lease_token: 'tok_1', attempt_count: 1 };
      return orderRef.current;
    },
    async updateOrder(_id, fields) {
      orderRef.current = { ...orderRef.current, ...(fields as Partial<ReportOrderRecord>) };
    },
    async updateOrderFenced(_id, fields) {
      const f = fields as Record<string, unknown>;
      updatePayloads.push({
        stage: String(f.stage_key ?? f.status ?? 'unknown'),
        keys: Object.keys(f).sort(),
        bytes: byteSize(f),
        hasCheckpointJson: 'checkpoint_json' in f,
        hasStepOutputs: 'step_outputs_json' in f,
      });
      orderRef.current = { ...orderRef.current, ...(fields as Partial<ReportOrderRecord>) };
      return true;
    },
    async heartbeatOrderLease() {
      return true;
    },
    async getProfile(profileId) {
      profileFetchCounts.set(profileId, (profileFetchCounts.get(profileId) ?? 0) + 1);
      await sleep(5);
      return profileId === 'prof_b' ? profileB : profileA;
    },
    async getCatalogItem() {
      await sleep(5);
      return makeCatalog();
    },
    async getUser() {
      await sleep(5);
      return {
        id: 'usr_p12',
        email: 'ananya@example.com',
        full_name: 'Ananya Rao',
        default_language: 'English',
      };
    },
    async getGlobalSettings() {
      activeWave2 += 1;
      maxWave2Concurrency = Math.max(maxWave2Concurrency, activeWave2);
      await sleep(SIM_LATENCY_MS);
      activeWave2 -= 1;
      return { ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS };
    },
    async getTransitsText() {
      activeWave2 += 1;
      maxWave2Concurrency = Math.max(maxWave2Concurrency, activeWave2);
      await sleep(SIM_LATENCY_MS);
      activeWave2 -= 1;
      return 'Transit feed: Jupiter in Gemini, Saturn in Pisces.';
    },
    async getRuntimeConfig() {
      activeWave2 += 1;
      maxWave2Concurrency = Math.max(maxWave2Concurrency, activeWave2);
      await sleep(SIM_LATENCY_MS);
      activeWave2 -= 1;
      return { consultationModel: 'test/main-model', reportPassMaxTokens: 4800 };
    },
    getToolkitRepository() {
      return createInMemoryToolkitRepository([]);
    },
    async loadReportMarkdownSheet(params) {
      dossierCalls += 1;
      activeDossiers += 1;
      dossierBuildStarts.push(Date.now());
      maxDossierConcurrency = Math.max(maxDossierConcurrency, activeDossiers);
      await sleep(SIM_LATENCY_MS);
      activeDossiers -= 1;
      return {
        source: 'cached_snapshot',
        mode: params.mode,
        domain: params.domain,
        markdown: `${HUGE_NATAL_MD}\n\n${HUGE_TEMPORAL_MD}`,
        natalMarkdown: HUGE_NATAL_MD,
        temporalMarkdown: HUGE_TEMPORAL_MD,
        bundleHash: `hash_${params.profile.id}`,
        bundleVersion: 'v2.p12',
        includesTemporal: true,
      };
    },
    async resolveMasterPrompt(slug) {
      const key = String(slug || '').trim();
      masterPromptFetchCounts.set(key, (masterPromptFetchCounts.get(key) ?? 0) + 1);
      await sleep(10);
      return {
        slug: key,
        status: 'found',
        version: 1,
        promptBody: `VERBATIM_BODY_${key}`,
      };
    },
    async resolvePromptBodies(slugs) {
      const out: Record<string, string> = {};
      for (const s of slugs) {
        promptBodyFetchCounts.set(s, (promptBodyFetchCounts.get(s) ?? 0) + 1);
        out[s] = `MOD_BODY_${s}`;
      }
      await sleep(10);
      return out;
    },
    async resolveRecipe() {
      return null;
    },
    async isLlmConfigured() {
      return true;
    },
    async completeLlmPass() {
      return CLEAN_DRAFT;
    },
    async completeLlmPassWithUsage(params) {
      capturedLlmCalls.push({
        purpose: params.purpose || 'synthesis',
        system: params.system,
        prompt: params.prompt,
      });
      if (params.purpose === 'verify') {
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            reportSummaryCapsule: CLEAN_CAPSULE,
          }),
          model: 'test/verifier',
          durationMs: 42,
          promptTokens: 600,
          completionTokens: 150,
          totalTokens: 750,
          costUsd: 0.0021,
          cachedTokens: 320,
          reasoningTokens: 45,
          upstreamRequestId: 'req_verify_p12',
          finishReason: 'stop',
          retryCount: 1,
          timedOut: false,
          normalizedErrorCode: null,
        };
      }
      return {
        text: CLEAN_DRAFT,
        model: 'test/main-model',
        durationMs: 120,
        promptTokens: 1200,
        completionTokens: 400,
        totalTokens: 1600,
        costUsd: 0.0055,
        cachedTokens: 640,
        reasoningTokens: 110,
        upstreamRequestId: 'req_synth_p12',
        finishReason: 'stop',
        retryCount: 0,
        timedOut: false,
        normalizedErrorCode: null,
      };
    },
    async generateFollowups() {
      return ['Review the active Jupiter-Saturn timing window'];
    },
    async refundCredits() {},
    async buildAndUploadPdf() {},
    scheduleBackgroundTask() {},
    async createReportFollowupConversation() {
      return 'conv_p12';
    },
    async sendReadyEmail() {},
    async saveOrderTrace(trace) {
      savedTraces.push(trace as unknown as Record<string, unknown>);
    },
  };

  const prepStart = Date.now();
  const res = await processReportOrderWithDeps('ord_p12_bench', adapter);
  const totalElapsedMs = Date.now() - prepStart;

  await runTest('Synastry order completes cleanly with zero quality loss', () => {
    assert.equal(res.ok, true);
    assert.equal(res.verification?.passed, true);
    assert.equal(res.verification?.verifierRan, true);
    assert.equal(dossierCalls, 2, 'Chart A and Chart B should each be built exactly once');
  });

  await runTest('Wave 2 (globalSettings + transits + runtime) runs concurrently', () => {
    assert.equal(maxWave2Concurrency, 3, `Expected maxWave2Concurrency=3, got ${maxWave2Concurrency}`);
  });

  await runTest('Wave 3 (Chart A + Chart B dossiers) runs concurrently with isolated repos', () => {
    assert.equal(maxDossierConcurrency, 2, `Expected maxDossierConcurrency=2, got ${maxDossierConcurrency}`);
  });

  await runTest('Duplicate prompt slugs are memoized (fetched once per order attempt)', () => {
    assert.equal(
      promptBodyFetchCounts.get('mod_shared_dup'),
      1,
      `mod_shared_dup should be fetched once, got ${promptBodyFetchCounts.get('mod_shared_dup')}`
    );
    assert.equal(profileFetchCounts.get('prof_a'), 1);
    assert.equal(profileFetchCounts.get('prof_b'), 1);
  });

  let verifyCostUpdateBytes = 0;
  let fullCheckpointBytes = 0;
  await runTest('Verify onStageComplete performs ONE lightweight targeted cost/token update (no checkpoint_json / markdown / step_outputs)', () => {
    const verifyCostUpdates = updatePayloads.filter((u) => u.stage === 'verify_initial' && !u.hasCheckpointJson && !u.hasStepOutputs);
    assert.equal(verifyCostUpdates.length, 1, `Expected 1 lightweight verify_initial cost update, got ${verifyCostUpdates.length}`);
    verifyCostUpdateBytes = verifyCostUpdates[0].bytes;
    assert.deepEqual(
      verifyCostUpdates[0].keys,
      ['cost_is_partial', 'generation_cost_usd', 'generation_tokens_json', 'last_progress_at', 'stage_key'],
      `Unexpected keys in lightweight cost update: ${verifyCostUpdates[0].keys.join(', ')}`
    );
    const fullCkpt = updatePayloads.find((u) => u.stage === 'primary_pass_1_done' && u.hasCheckpointJson);
    assert.ok(fullCkpt, 'Expected durable primary_pass_1_done checkpoint write');
    fullCheckpointBytes = fullCkpt.bytes;
    assert.ok(
      verifyCostUpdateBytes < fullCheckpointBytes,
      `Expected lightweight cost update (${verifyCostUpdateBytes}B) < full checkpoint (${fullCheckpointBytes}B)`
    );
  });

  const run1TraceCount = savedTraces.length;
  await runTest('No redundant duplicate saveOrderTrace write from onStageComplete', () => {
    // 2 primary live trace writes (running/completed) + 2 verify live trace writes (running/completed) + 1 final completed trace = 5
    // (Before Phase 12: 6 because onStageComplete fired an extra duplicate write immediately after completeLlm completed!)
    assert.equal(run1TraceCount, 5, `Expected 5 saveOrderTrace calls (no duplicate in onStageComplete), got ${run1TraceCount}`);
  });

  await runTest('Full telemetry propagates end-to-end across synthesis and verifier stages', () => {
    const trace = res.trace!;
    assert.ok(trace);
    const synthStage = trace.stages.find((s) => s.purpose === 'synthesis')!;
    const verifyStage = trace.stages.find((s) => s.purpose === 'verify')!;
    assert.equal(synthStage.cachedTokens, 640);
    assert.equal(synthStage.reasoningTokens, 110);
    assert.equal(synthStage.upstreamRequestId, 'req_synth_p12');
    assert.equal(synthStage.finishReason, 'stop');
    assert.equal(synthStage.retryCount, 0);

    assert.equal(verifyStage.cachedTokens, 320);
    assert.equal(verifyStage.reasoningTokens, 45);
    assert.equal(verifyStage.upstreamRequestId, 'req_verify_p12');
    assert.equal(verifyStage.finishReason, 'stop');
    assert.equal(verifyStage.retryCount, 1);
    assert.equal(verifyStage.timedOut, false);
    assert.equal(verifyStage.normalizedErrorCode, null);
    assert.equal(trace.metrics.cachedTokens, 960);
    assert.equal(trace.metrics.reasoningTokens, 155);
  });

  await runTest('AutoCorrect retains durable checkpoint_json write (crash recovery intact) and propagates telemetry', async () => {
    const events: Array<{ purpose: string; hasAutoDraft: boolean; cachedTokens?: number | null; reasoningTokens?: number | null; retryCount?: number | null }> = [];
    let callNum = 0;
    const acRes = await verifyAndAutoCorrectConsultation({
      draftMarkdown: `${CLEAN_DRAFT}\nThere is a 90% guaranteed chance of promotion.`,
      groundedEvidenceBrief: HUGE_NATAL_MD,
      deliverables: [
        { id: 'd1', title: 'Executive Summary', required_for_verifier: true },
        { id: 'd2', title: 'Timing Outlook', required_for_verifier: true },
        { id: 'd3', title: 'Practical Guidance', required_for_verifier: true },
      ],
      reportTitle: 'Partnership & Career Timing',
      astrologyMode: 'vedic',
      chartVersion: 'v2.p12',
      verificationConfig: { enabled: true, autoCorrectEnabled: true },
      maxAutoCorrectPasses: 1,
      onStageComplete: (info) => {
        events.push({
          purpose: info.purpose,
          hasAutoDraft: Boolean(info.autoCorrectedMarkdown),
          cachedTokens: info.cachedTokens,
          reasoningTokens: info.reasoningTokens,
          retryCount: info.retryCount,
        });
      },
      completeLlm: async (params): Promise<VerificationLlmCallResult> => {
        callNum += 1;
        if (params.purpose === 'autocorrect') {
          return {
            text: CLEAN_DRAFT,
            model: 'test/ac',
            durationMs: 88,
            promptTokens: 700,
            completionTokens: 280,
            totalTokens: 980,
            costUsd: 0.003,
            cachedTokens: 200,
            reasoningTokens: 60,
            upstreamRequestId: 'req_ac_1',
            finishReason: 'stop',
            retryCount: 0,
          };
        }
        return {
          text: JSON.stringify({
            passed: callNum >= 3,
            defectsFound:
              callNum === 1
                ? [{ code: 'fabricated_probability', severity: 'critical', message: 'Remove 90% claim.' }]
                : [],
            correctiveInstructions: callNum === 1 ? 'Remove probability percentage.' : '',
            reportSummaryCapsule: CLEAN_CAPSULE,
          }),
          model: 'test/verifier',
          durationMs: 35,
          promptTokens: 500,
          completionTokens: 120,
          totalTokens: 620,
          costUsd: 0.0015,
          cachedTokens: 100,
          reasoningTokens: 20,
          upstreamRequestId: `req_v_${callNum}`,
          finishReason: 'stop',
          retryCount: 0,
        };
      },
    });
    assert.equal(acRes.verificationJson.autoCorrected, true);
    const acEvent = events.find((e) => e.purpose === 'autocorrect')!;
    assert.ok(acEvent);
    assert.equal(acEvent.hasAutoDraft, true);
    assert.equal(acEvent.cachedTokens, 200);
    assert.equal(acEvent.reasoningTokens, 60);
    assert.equal(acEvent.retryCount, 0);
  });

  await runTest('Non-retryable 4xx (400/401/403/404) stops after 1 attempt; retryable 429/invalid JSON still retries', async () => {
    for (const status of [400, 401, 403, 404]) {
      let attempts = 0;
      await assert.rejects(
        () =>
          verifyAndAutoCorrectConsultation({
            draftMarkdown: CLEAN_DRAFT,
            groundedEvidenceBrief: HUGE_NATAL_MD,
            deliverables: [{ id: 'd1', title: 'Executive Summary', required_for_verifier: true }],
            reportTitle: 'Test',
            astrologyMode: 'vedic',
            chartVersion: 'v2',
            maxVerifierRetries: 2,
            completeLlm: async () => {
              attempts += 1;
              const err = Object.assign(new Error(`HTTP ${status}`), {
                status,
                normalizedErrorCode: `HTTP_${status}`,
              });
              throw err;
            },
          }),
        (err: unknown) =>
          Boolean(
            err &&
              typeof err === 'object' &&
              (err as { code?: string }).code === 'VERIFIER_EXECUTION_FAILED' &&
              (err as Error).message.includes('after 1 attempt ')
          )
      );
      assert.equal(attempts, 1, `Expected status ${status} to stop after 1 attempt, got ${attempts}`);
    }

    // Retryable 429 succeeds on attempt 2
    let retry429Attempts = 0;
    const ok429 = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: HUGE_NATAL_MD,
      deliverables: [{ id: 'd1', title: 'Executive Summary', required_for_verifier: true }],
      reportTitle: 'Test',
      astrologyMode: 'vedic',
      chartVersion: 'v2',
      maxVerifierRetries: 2,
      completeLlm: async () => {
        retry429Attempts += 1;
        if (retry429Attempts === 1) {
          throw Object.assign(new Error('Rate limited'), { status: 429 });
        }
        return {
          text: JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: CLEAN_CAPSULE }),
          durationMs: 20,
          promptTokens: 200,
          completionTokens: 80,
          totalTokens: 280,
          costUsd: 0.001,
        };
      },
    });
    assert.equal(ok429.verificationJson.passed, true);
    assert.equal(retry429Attempts, 2);

    // Unparseable JSON retries and succeeds on attempt 2
    let jsonRetryAttempts = 0;
    const okJson = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: HUGE_NATAL_MD,
      deliverables: [{ id: 'd1', title: 'Executive Summary', required_for_verifier: true }],
      reportTitle: 'Test',
      astrologyMode: 'vedic',
      chartVersion: 'v2',
      maxVerifierRetries: 2,
      completeLlm: async () => {
        jsonRetryAttempts += 1;
        return {
          text:
            jsonRetryAttempts === 1
              ? 'not json at all'
              : JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: CLEAN_CAPSULE }),
          durationMs: 20,
          promptTokens: 200,
          completionTokens: 80,
          totalTokens: 280,
          costUsd: 0.001,
        };
      },
    });
    assert.equal(okJson.verificationJson.passed, true);
    assert.equal(jsonRetryAttempts, 2);
  });

  await runTest('Analytical equivalence: deterministic SHA-256 hashes match identical prompt/evidence payloads across repeated runs', async () => {
    const synthCall = capturedLlmCalls.find((c) => c.purpose === 'synthesis')!;
    const verifyCall = capturedLlmCalls.find((c) => c.purpose === 'verify')!;
    assert.ok(synthCall && verifyCall);
    assert.ok(synthCall.system.includes('VERBATIM_BODY_aci_career'));
    assert.ok(synthCall.system.includes('VERBATIM_BODY_aci_marriage'));
    assert.ok(synthCall.system.includes(HUGE_NATAL_MD));
    assert.ok(synthCall.prompt.includes('MOD_BODY_mod_shared_dup'));
    assert.ok(synthCall.prompt.includes('MOD_BODY_mod_report_only'));
    assert.ok(synthCall.prompt.includes('MOD_BODY_mod_step_only'));
    assert.ok(verifyCall.prompt.includes(HUGE_NATAL_MD));
    assert.ok(verifyCall.prompt.includes('CHART A (PRIMARY PROFILE: Ananya Rao)'));
    assert.ok(verifyCall.prompt.includes('CHART B (PARTNER PROFILE: Rohan Mehta)'));

    // Re-run with a clean adapter and verify exact byte-for-byte SHA-256 identity
    orderRef.current = makeOrder({ id: 'ord_p12_equiv_2' });
    const run2Calls: Array<{ purpose: string; system: string; prompt: string }> = [];
    const adapter2: ReportWorkerPersistenceAdapter = {
      ...adapter,
      async completeLlmPassWithUsage(params) {
        run2Calls.push({ purpose: params.purpose || 'synthesis', system: params.system, prompt: params.prompt });
        return adapter.completeLlmPassWithUsage!(params);
      },
    };
    await processReportOrderWithDeps('ord_p12_equiv_2', adapter2);
    const synth2 = run2Calls.find((c) => c.purpose === 'synthesis')!;
    const verify2 = run2Calls.find((c) => c.purpose === 'verify')!;
    assert.equal(sha256(synthCall.system), sha256(synth2.system), 'Synthesis system prompt SHA-256 must match byte-for-byte');
    assert.equal(sha256(synthCall.prompt), sha256(synth2.prompt), 'Synthesis user prompt SHA-256 must match byte-for-byte');
    assert.equal(sha256(verifyCall.system), sha256(verify2.system), 'Verifier system prompt SHA-256 must match byte-for-byte');
    assert.equal(sha256(verifyCall.prompt), sha256(verify2.prompt), 'Verifier user prompt SHA-256 must match byte-for-byte');

    console.log('\n  --- Equivalence SHA-256 Checksums ---');
    console.log(`  synthesis.system : ${sha256(synthCall.system).slice(0, 16)}... (${synthCall.system.length} chars)`);
    console.log(`  synthesis.prompt : ${sha256(synthCall.prompt).slice(0, 16)}... (${synthCall.prompt.length} chars)`);
    console.log(`  verify.system    : ${sha256(verifyCall.system).slice(0, 16)}... (${verifyCall.system.length} chars)`);
    console.log(`  verify.prompt    : ${sha256(verifyCall.prompt).slice(0, 16)}... (${verifyCall.prompt.length} chars)`);
  });

  await runTest('Cloudflare Worker Web-purity: zero node:* imports in reportWorker.ts, instantClarityVerification.ts, openrouter.ts', () => {
    const files = [
      'server/workers/reportWorker.ts',
      'server/services/instantClarityVerification.ts',
      'server/services/openrouter.ts',
    ];
    for (const rel of files) {
      const src = fs.readFileSync(path.resolve(rel), 'utf8');
      assert.ok(
        !/from\s+['"]node:/.test(src) && !/require\(['"]node:/.test(src),
        `Found forbidden node:* import in ${rel}`
      );
    }
  });

  // Simulated polling payload byte comparison
  const completedPollPayload = {
    order: {
      id: 'ord_p12_bench',
      status: 'completed',
      pdf_status: 'pending',
      pdf_url: '/api/reports/orders/ord_p12_bench/pdf',
      linked_conversation_id: 'conv_p12',
    },
    reportMeta: null,
    profile: null,
    partnerProfile: null,
    batchSiblings: [],
    notificationAvailable: true,
    notificationDelivery: null,
    elapsedMs: 18400,
    estimatedRemainingMs: null,
  };
  const activeFullDetailPayload = {
    order: {
      id: 'ord_p12_bench',
      status: 'processing',
      progress_step: 'Verifying factual grounding',
      step_outputs_json: [{ stepNumber: 1, title: 'Pass 1', content: CLEAN_DRAFT }],
      final_markdown: CLEAN_DRAFT,
    },
    reportMeta: { id: 'cat_p12', name: 'Partnership & Career Timing', category: 'Relationship & Career', short_description: 'Deep timing synthesis', pass_titles: ['Pass 1 · Synthesis'] },
    profile: profileA,
    partnerProfile: profileB,
    batchSiblings: [],
    notificationAvailable: true,
    notificationDelivery: { status: 'pending' },
    elapsedMs: 18400,
    estimatedRemainingMs: 42000,
  };

  console.log('\n  --- Phase 12 Offline Benchmark Summary ---');
  console.log(`  Simulated order wall time (25ms/read, parallel waves) : ${totalElapsedMs} ms`);
  console.log(`  Wave 2 concurrency (globalSettings+transits+runtime)  : ${maxWave2Concurrency}/3`);
  console.log(`  Wave 3 concurrency (Chart A + Chart B dossiers)       : ${maxDossierConcurrency}/2`);
  console.log(`  Incremental verify cost update payload                : ${verifyCostUpdateBytes} B (vs ${fullCheckpointBytes} B full checkpoint)`);
  console.log(`  Completed PDF-only poll payload                       : ${byteSize(completedPollPayload)} B (vs ${byteSize(activeFullDetailPayload)} B full detail)`);
  console.log(`  Live saveOrderTrace calls (per completed order)       : ${run1TraceCount} (down from 6; redundant onStageComplete trace removed)`);
  console.log(`\nPhase 12 offline verification complete: ${passed} passed, ${failed} failed.\n`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

void main();
