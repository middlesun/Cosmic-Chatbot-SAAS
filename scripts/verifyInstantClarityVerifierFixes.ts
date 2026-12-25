/**
 * Instant Clarity — Targeted Offline Verification Suite for:
 *  - Verifier & AutoCorrect output-truncation detection & failure-aware retry/escalation
 *  - Concise verifier JSON contract & deterministic fallback capsule
 *  - Post-correction re-verification truncation inheritance
 *  - Compact PII-free Diagnostic Summary export & terminal vs published immutability distinction
 *  - Zero node:* imports in pure Web-Standard modules
 *
 * Run: npx tsx scripts/verifyInstantClarityVerifierFixes.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AUTOCORRECT_ADAPTIVE_CEILING,
  buildReportOrderDiagnosticSummary,
  clampTokenBudgetToModel,
  DEFAULT_AUTOCORRECT_MAX_TOKENS,
  DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS,
  DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS,
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  DEFAULT_POST_CORRECTION_VERIFICATION_MAX_TOKENS,
  DEFAULT_PRIMARY_SYNTHESIS_MAX_TOKENS,
  DEFAULT_VERIFICATION_MAX_TOKENS,
  resolveEffectiveInstantClarityConfig,
  resolveModelOutputTokenLimit,
  SYNTHESIS_ADAPTIVE_CEILING,
  VERIFIER_ADAPTIVE_CEILING,
  type ReportOrderTrace,
} from '../lib/instantClaritySchema';
import {
  AUTOCORRECT_ESCALATION_HARD_CAP,
  computeAdaptiveAutoCorrectMaxTokens,
  computeAdaptiveVerificationMaxTokens,
  computeEscalatedAutoCorrectMaxTokens,
  computeEscalatedSynthesisMaxTokens,
  computeEscalatedVerifierMaxTokens,
  DEFAULT_AUTOCORRECT_MAX_OUTPUT_TOKENS,
  DEFAULT_POST_VERIFY_MAX_OUTPUT_TOKENS,
  DEFAULT_VERIFY_MAX_OUTPUT_TOKENS,
  isFinishReasonTruncated,
  looksLikeTruncatedJson,
  VERIFIER_ESCALATION_HARD_CAP,
  VerificationPipelineError,
  verifyAndAutoCorrectConsultation,
  type VerificationLlmCallParams,
} from '../server/services/instantClarityVerification';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL  ${name}`);
    console.error(err instanceof Error ? err.stack || err.message : err);
  }
}

const CLEAN_DRAFT = `# Executive Synthesis
Your natal 7th house dynamics point to measured relational commitments maturing over Saturn and Venus sub-periods.

## Timing Windows
Between late 2026 and mid-2027, transit factors support deliberate conversation and clearer boundaries. Practical circumstances and personal readiness govern decisions.

## Practical Guidance
Focus on steady communication, financial alignment, and realistic timelines. This analysis is grounded in deterministic chart calculations and is not empirically validated predictive certainty.`;

const DELIVERABLES = [
  {
    id: 'exec_synth',
    title: 'Executive Synthesis',
    description: 'Core relational synthesis',
    required_for_verifier: true,
  },
  {
    id: 'timing',
    title: 'Timing Windows',
    description: 'Major timing periods',
    required_for_verifier: true,
  },
  {
    id: 'guidance',
    title: 'Practical Guidance',
    description: 'Grounded recommendations',
    required_for_verifier: true,
  },
];

function makeBaseTrace(overrides: Partial<ReportOrderTrace> = {}): ReportOrderTrace {
  const effective = resolveEffectiveInstantClarityConfig(
    DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
    null,
    { astrologyMode: 'vedic', hasSynastry: false }
  );
  return {
    schemaVersion: 'ic_order_trace.1.0',
    orderId: '9b7c4cbf-0000-0000-0000-000000000001',
    userId: 'user-secret-uuid-1234',
    productId: 'prod-1',
    productSlug: 'custom-consultation-template',
    productName: 'Custom Consultation',
    astrologyMode: 'vedic',
    capturedAt: '2026-12-25T00:00:00.000Z',
    retentionExpiresAt: '2027-03-25T00:00:00.000Z',
    finalStatus: 'failed',
    isFinal: true,
    lifecycleState: 'refunded',
    costIsPartial: false,
    costDisplayState: 'final',
    verificationState: 'skipped',
    errorCode: 'VERIFIER_EXECUTION_FAILED',
    errorMessage:
      'Independent verifier output was truncated (finish_reason=length, maxTokens=2400) contact user@example.com at 28.6139, 77.2090.',
    failureClassification: 'output_truncated',
    consultationRef: 'CC-TEST1234ABCD',
    dispatchState: 'sent',
    dispatchAttempts: 1,
    attemptNumber: 1,
    investigativeMandate: {
      structured: { question: 'PRIVATE_USER_QUESTION_DO_NOT_EXPORT' },
      text: 'PRIVATE_MANDATE_TEXT_DO_NOT_EXPORT',
    },
    profileSnapshots: {
      chartA: {
        id: 'profile-secret-a',
        name: 'Alice SecretName',
        shortName: 'Alice',
        birthDate: '1992-05-14',
        birthTime: '08:42',
        birthCity: 'Jaipur',
        birthState: 'Rajasthan',
        birthCountry: 'India',
        latitude: 26.9124,
        longitude: 75.7873,
        timezoneOffset: 5.5,
        updatedAt: '2026-12-01T00:00:00.000Z',
        analyticalUpdatedAt: '2026-12-01T00:00:00.000Z',
      },
      chartB: null,
    },
    resolvedConfig: {
      globalDefaults: {
        ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
        verification_max_output_tokens: 2400,
      },
      productOverrides: null,
      effective: {
        ...effective.effective,
        verification: {
          ...effective.effective.verification,
          maxOutputTokens: 2400,
        },
      },
      sources: effective.sources,
      runtimeModels: {
        baseModel: 'google/gemini-2.5-flash',
        verifyModel: 'google/gemini-2.5-flash',
        autoCorrectModel: 'google/gemini-2.5-flash',
      },
    },
    promptAssembly: {
      totalChars: 80000,
      totalApproxTokens: 20000,
      assembledSystemPrompt: 'TOP_SECRET_SYSTEM_PROMPT_BODY',
      assembledUserPrompt: 'TOP_SECRET_USER_PROMPT_BODY',
      components: [],
      reportOnlyModifiers: [],
      legacyPinnedDirectiveText: null,
    },
    evidencePayload: {
      sourcePipeline: 'ci_ti_v2',
      mode: 'vedic',
      domain: 'general',
      sheetMode: 'domain',
      sheetSource: 'canonical',
      includeTemporal: true,
      chartVersion: 'v2.1.0',
      partnerChartVersion: null,
      k10Hash: 'k10hash',
      t08Hash: 't08hash',
      partnerK10Hash: null,
      partnerT08Hash: null,
      natalChars: 30000,
      temporalChars: 20000,
      combinedChars: 50000,
      combinedMarkdown: 'MASSIVE_CI_TI_EVIDENCE_PAYLOAD_'.repeat(500),
      natalMarkdown: 'MASSIVE_NATAL_PAYLOAD_'.repeat(300),
      temporalMarkdown: 'MASSIVE_TEMPORAL_PAYLOAD_'.repeat(300),
      partnerMarkdown: null,
      transitsText: 'MASSIVE_TRANSITS_TEXT_'.repeat(200),
      overflowLog: [],
    },
    stages: [
      {
        stage: 'primary_synthesis_1',
        purpose: 'synthesis',
        attempt: 1,
        chunkIndex: null,
        totalChunks: null,
        requestParams: {
          model: 'google/gemini-2.5-flash',
          temperature: 0.4,
          reasoningEffort: 'none',
          disableReasoning: true,
          maxTokens: 4800,
          jsonMode: false,
        },
        systemPrompt: 'SECRET_SYNTH_SYS_PROMPT',
        userPrompt: 'SECRET_SYNTH_USER_PROMPT',
        rawResponse: 'FULL_DRAFT_REPORT_BODY_'.repeat(400),
        parsedJson: null,
        durationMs: 25000,
        promptTokens: 59551,
        completionTokens: 4625,
        totalTokens: 64176,
        costUsd: 0.0085,
        error: null,
        startedAt: '2026-12-25T00:00:00.000Z',
        completedAt: '2026-12-25T00:00:25.000Z',
        status: 'completed',
        cachedTokens: 20000,
        reasoningTokens: 0,
        finishReason: 'stop',
      },
      {
        stage: 'verify_initial',
        purpose: 'verify',
        attempt: 1,
        chunkIndex: null,
        totalChunks: null,
        requestParams: {
          model: 'google/gemini-2.5-flash',
          temperature: 0.1,
          reasoningEffort: 'none',
          disableReasoning: true,
          maxTokens: 2400,
          jsonMode: true,
        },
        systemPrompt: 'SECRET_VERIF_SYS_PROMPT',
        userPrompt: 'SECRET_VERIF_USER_PROMPT',
        rawResponse: '{"passed":false,"defectsFound":[',
        parsedJson: null,
        durationMs: 9000,
        promptTokens: 31184,
        completionTokens: 2400,
        totalTokens: 33584,
        costUsd: 0.0019,
        error: 'Independent verifier output was truncated (finish_reason=length, maxTokens=2400)',
        startedAt: '2026-12-25T00:00:25.000Z',
        completedAt: '2026-12-25T00:00:34.000Z',
        status: 'failed',
        cachedTokens: 14000,
        reasoningTokens: 0,
        finishReason: 'length',
        normalizedErrorCode: 'VERIFIER_OUTPUT_TRUNCATED',
        failureKind: 'output_truncated',
      },
    ],
    deterministicFindings: {
      initial: {
        passed: true,
        checksRun: ['prob', 'composite'],
        defectsFound: [],
        deliverablesCovered: ['exec_synth'],
        deliverablesMissing: [],
      },
      final: {
        passed: true,
        checksRun: ['prob', 'composite'],
        defectsFound: [],
        deliverablesCovered: ['exec_synth'],
        deliverablesMissing: [],
      },
    },
    defectsFound: [],
    remainingDefects: [],
    autoCorrected: false,
    autoCorrectPasses: 0,
    verifierRan: false,
    finalMarkdown: null,
    reportSummaryCapsule: null,
    metrics: {
      promptTokens: 90735,
      completionTokens: 7025,
      totalTokens: 97760,
      synthesisPasses: 1,
      verificationCalls: 1,
      costUsd: 0.0104,
      totalDurationMs: 34000,
      cachedTokens: 34000,
      reasoningTokens: 0,
    },
    privacyMetadata: {
      exportMode: 'full_admin',
      redactedCategories: [],
      secretRedactionApplied: true,
      containsSensitiveConsultationData: true,
    },
    checkpointInventory: {
      hasStepOutputs: true,
      stepOutputsCount: 1,
      stepOutputsByteSize: 18500,
      checkpointType: 'phase02_structured',
      primaryStepsValid: true,
      primaryCompletedCount: 1,
      expectedPrimarySteps: 1,
      hasAutoCorrectedDraft: false,
      autoCorrectPasses: 0,
      savedStages: [],
    },
    reconciliation: {
      status: 'refunded',
      chargeMatchConfidence: 'exact_fk',
      refundMatchConfidence: 'exact_fk',
      chargeTxId: 'tx-charge-secret-1',
      chargeReferenceId: 'order:9b7c4cbf',
      refundTxId: 'tx-refund-secret-1',
      creditsCharged: 5000,
      expectedNetCredits: 0,
      matchedChargeAmount: -5000,
      matchedRefundAmount: 5000,
      batchId: null,
      batchSiblingCount: null,
      batchTotalCredits: null,
      batchRefundedCredits: null,
      ambiguousCandidateCount: 0,
      transactions: [],
      notes: [],
    },
    orderMeta: {
      batchId: null,
      chargeTxId: 'tx-charge-secret-1',
      chargeReferenceId: 'order:9b7c4cbf',
      refundTxId: 'tx-refund-secret-1',
      recoveryHold: false,
      recoveryHoldReason: null,
      recoveryHoldAt: null,
      isTestOrder: false,
      creditsCharged: 5000,
      refundedAt: '2026-12-25T00:01:00.000Z',
      attemptCount: 1,
      maxAttempts: 3,
      leaseOwner: null,
      leaseExpiresAt: null,
      lastHeartbeatAt: null,
      lastProgressAt: '2026-12-25T00:00:34.000Z',
      queuedAt: '2026-12-24T23:59:58.000Z',
      dispatchedAt: '2026-12-24T23:59:59.000Z',
      stageKey: 'verify_failed',
      stageStartedAt: '2026-12-25T00:00:00.000Z',
      progressStep: 'Verification failed',
      linkedConversationId: 'conv-secret-1',
      createdAt: '2026-12-24T23:59:58.000Z',
      completedAt: null,
    },
    ...overrides,
  };
}

async function main() {
  await test('approved starting output budgets & adaptive ceilings match across schema and verifier', () => {
    assert.equal(DEFAULT_PRIMARY_SYNTHESIS_MAX_TOKENS, 16_384);
    assert.equal(DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS, 24_576);
    assert.equal(DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS, 16_384);
    assert.equal(DEFAULT_VERIFICATION_MAX_TOKENS, 8_192);
    assert.equal(DEFAULT_POST_CORRECTION_VERIFICATION_MAX_TOKENS, 8_192);
    assert.equal(DEFAULT_AUTOCORRECT_MAX_TOKENS, 16_384);
    assert.equal(SYNTHESIS_ADAPTIVE_CEILING, 32_768);
    assert.equal(VERIFIER_ADAPTIVE_CEILING, 16_384);
    assert.equal(AUTOCORRECT_ADAPTIVE_CEILING, 32_768);

    assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.default_max_output_tokens, 16_384);
    assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.comprehensive_max_output_tokens, 24_576);
    assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.editorial_synthesis_max_output_tokens, 16_384);
    assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.verification_max_output_tokens, 8_192);
    assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.post_correction_verification_max_output_tokens, 8_192);
    assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.autocorrect_max_output_tokens, 16_384);

    assert.equal(DEFAULT_VERIFY_MAX_OUTPUT_TOKENS, 8_192);
    assert.equal(DEFAULT_POST_VERIFY_MAX_OUTPUT_TOKENS, 8_192);
    assert.equal(DEFAULT_AUTOCORRECT_MAX_OUTPUT_TOKENS, 16_384);
    assert.equal(VERIFIER_ESCALATION_HARD_CAP, 16_384);
    assert.equal(AUTOCORRECT_ESCALATION_HARD_CAP, 32_768);

    assert.equal(computeEscalatedSynthesisMaxTokens(16_384), 24_576);
    assert.equal(computeEscalatedSynthesisMaxTokens(24_576), 32_768);
    assert.equal(computeEscalatedSynthesisMaxTokens(32_768), 32_768);

    assert.equal(computeEscalatedVerifierMaxTokens(2_400), 6_496);
    assert.equal(computeEscalatedVerifierMaxTokens(4_800), 9_600);
    assert.equal(computeEscalatedVerifierMaxTokens(8_192), VERIFIER_ESCALATION_HARD_CAP);
    assert.equal(computeEscalatedVerifierMaxTokens(VERIFIER_ESCALATION_HARD_CAP), VERIFIER_ESCALATION_HARD_CAP);

    assert.equal(computeEscalatedAutoCorrectMaxTokens(4_800), 12_992);
    assert.equal(computeEscalatedAutoCorrectMaxTokens(16_384), 24_576);
    assert.equal(computeEscalatedAutoCorrectMaxTokens(24_576), AUTOCORRECT_ESCALATION_HARD_CAP);
    assert.equal(computeEscalatedAutoCorrectMaxTokens(AUTOCORRECT_ESCALATION_HARD_CAP), AUTOCORRECT_ESCALATION_HARD_CAP);
  });

  await test('truncation helpers detect finish_reason variants and unclosed JSON', () => {
    assert.equal(isFinishReasonTruncated('length'), true);
    assert.equal(isFinishReasonTruncated('max_tokens'), true);
    assert.equal(isFinishReasonTruncated('max_output_tokens'), true);
    assert.equal(isFinishReasonTruncated('incomplete'), true);
    assert.equal(isFinishReasonTruncated('stop'), false);
    assert.equal(isFinishReasonTruncated(null), false);
    assert.equal(looksLikeTruncatedJson('{"passed": false, "defectsFound": [{"code": "foo"'), true);
    assert.equal(looksLikeTruncatedJson('{"passed": true, "defectsFound": [], "correctiveInstructions": "", "reportSummaryCapsule": ""}'), false);
    assert.equal(looksLikeTruncatedJson('NOT_VALID_JSON{{{{'), false);
  });

  await test('verifier escalates maxTokens on finish_reason=length and succeeds without repeating 2400', async () => {
    const seenMaxTokens: number[] = [];
    const seenPrompts: string[] = [];
    const result = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: 'Grounded chart facts: Saturn in 7th house, Venus sub-period 2026-2027.',
      deliverables: DELIVERABLES,
      reportTitle: 'Custom Consultation',
      astrologyMode: 'vedic',
      chartVersion: 'v2.1.0',
      verifyMaxTokens: 2400,
      maxVerifierRetries: 2,
      completeLlm: async (p: VerificationLlmCallParams) => {
        seenMaxTokens.push(p.maxTokens);
        seenPrompts.push(p.prompt);
        if (seenMaxTokens.length === 1) {
          return {
            text: '{"passed":false,"defectsFound":[{"code":"coverage_gap"',
            finishReason: 'length',
            promptTokens: 31184,
            completionTokens: 2400,
            totalTokens: 33584,
            costUsd: 0.002,
          };
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            correctiveInstructions: '',
            reportSummaryCapsule: '',
          }),
          finishReason: 'stop',
          promptTokens: 31184,
          completionTokens: 180,
          totalTokens: 31364,
          costUsd: 0.001,
        };
      },
    });
    assert.deepEqual(seenMaxTokens, [2400, 6496]);
    assert.ok(seenPrompts[1].includes('OUTPUT TRUNCATION RECOVERY'));
    assert.equal(result.traceStages[0].failureKind, 'output_truncated');
    assert.equal(result.traceStages[0].normalizedErrorCode, 'VERIFIER_OUTPUT_TRUNCATED');
    assert.equal(result.traceStages[0].requestParams.maxTokens, 2400);
    assert.equal(result.traceStages[1].requestParams.maxTokens, 6496);
    assert.equal(result.verificationJson.passed, true);
    // Fallback capsule guarantees grounded summary when verifier returns empty capsule
    assert.ok(result.reportSummaryCapsule.includes('v2.1.0'));
  });

  await test('verifier stops immediately when already at hard cap (zero identical truncation retries)', async () => {
    let calls = 0;
    let caught: VerificationPipelineError | null = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: 'Grounded chart facts.',
        deliverables: DELIVERABLES,
        reportTitle: 'Custom Consultation',
        astrologyMode: 'vedic',
        chartVersion: 'v2.1.0',
        verifyMaxTokens: VERIFIER_ESCALATION_HARD_CAP,
        maxVerifierRetries: 3,
        completeLlm: async () => {
          calls += 1;
          return {
            text: '{"passed": true}', // EVEN partial valid JSON MUST be rejected when finish_reason=length!
            finishReason: 'length',
            promptTokens: 1000,
            completionTokens: VERIFIER_ESCALATION_HARD_CAP,
          };
        },
      });
    } catch (err) {
      caught = err as VerificationPipelineError;
    }
    assert.ok(caught instanceof VerificationPipelineError);
    assert.equal(caught!.code, 'VERIFIER_EXECUTION_FAILED');
    assert.equal(caught!.details.failureClassification, 'output_truncated');
    assert.equal(calls, 1);
  });

  await test('verifier detects unclosed JSON without finishReason and escalates maxTokens', async () => {
    const seenMaxTokens: number[] = [];
    const result = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: 'Grounded chart facts.',
      deliverables: DELIVERABLES,
      reportTitle: 'Package Consultation',
      astrologyMode: 'vedic',
      chartVersion: 'v2.1.0',
      verifyMaxTokens: 2400,
      maxVerifierRetries: 2,
      completeLlm: async (p) => {
        seenMaxTokens.push(p.maxTokens);
        if (seenMaxTokens.length === 1) {
          return {
            text: '{"passed": false, "defectsFound": [{"code": "coverage_gap", "severity": "minor", "message": "cutoff',
            finishReason: null,
          };
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            correctiveInstructions: '',
            reportSummaryCapsule: '',
          }),
          finishReason: 'stop',
        };
      },
    });
    assert.deepEqual(seenMaxTokens, [2400, 6496]);
    assert.equal(result.traceStages[0].failureKind, 'output_truncated');
    assert.equal(result.verificationJson.passed, true);
  });

  await test('verifier classifies malformed non-JSON and HTTP 400 properly', async () => {
    let malformedCalls = 0;
    let errMalformed: VerificationPipelineError | null = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: 'Evidence.',
        deliverables: DELIVERABLES,
        reportTitle: 'Malformed Test',
        astrologyMode: 'vedic',
        chartVersion: 'v2.1.0',
        maxVerifierRetries: 2,
        completeLlm: async () => {
          malformedCalls += 1;
          return { text: 'NOT_VALID_JSON{{{{', finishReason: 'stop' };
        },
      });
    } catch (err) {
      errMalformed = err as VerificationPipelineError;
    }
    assert.ok(errMalformed instanceof VerificationPipelineError);
    assert.equal(malformedCalls, 3);
    assert.equal(errMalformed!.details.failureClassification, 'malformed_response');
    assert.equal(errMalformed!.details.traceStages[0].normalizedErrorCode, 'VERIFIER_MALFORMED_JSON');

    let nonRetryCalls = 0;
    let err400: VerificationPipelineError | null = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: 'Evidence.',
        deliverables: DELIVERABLES,
        reportTitle: '400 Test',
        astrologyMode: 'vedic',
        chartVersion: 'v2.1.0',
        maxVerifierRetries: 2,
        completeLlm: async () => {
          nonRetryCalls += 1;
          const e = new Error('Bad request') as Error & { status?: number };
          e.status = 400;
          throw e;
        },
      });
    } catch (err) {
      err400 = err as VerificationPipelineError;
    }
    assert.ok(err400 instanceof VerificationPipelineError);
    assert.equal(nonRetryCalls, 1);
    assert.equal(err400!.details.failureClassification, 'non_retryable_provider_error');
  });

  await test('AutoCorrect detects truncation, escalates once, and re-verification inherits escalation', async () => {
    const log: Array<{ purpose: string; maxTokens: number; attempt?: number }> = [];
    const result = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: 'Evidence.',
      deliverables: DELIVERABLES,
      reportTitle: 'AutoCorrect Escalation Test',
      astrologyMode: 'vedic',
      chartVersion: 'v2.1.0',
      verifyMaxTokens: 2400,
      autoCorrectMaxTokens: 4800,
      maxVerifierRetries: 2,
      completeLlm: async (p) => {
        log.push({ purpose: p.purpose, maxTokens: p.maxTokens, attempt: p.attempt });
        if (p.purpose === 'verify' && p.stage === 'verify_initial') {
          return {
            text: JSON.stringify({
              passed: false,
              defectsFound: [
                {
                  code: 'factual_grounding',
                  severity: 'major',
                  message: 'Clarify Saturn period dates.',
                },
              ],
              correctiveInstructions: 'Refine timing wording.',
              reportSummaryCapsule: '',
            }),
            finishReason: 'stop',
          };
        }
        if (p.purpose === 'autocorrect') {
          if (p.attempt === 1) {
            return { text: `${CLEAN_DRAFT}\n\nTRUNCATED_END`, finishReason: 'length' };
          }
          return { text: `${CLEAN_DRAFT}\n\nSaturn period refined accurately.`, finishReason: 'stop' };
        }
        if (p.purpose === 'verify' && p.stage === 'verify_post_correction') {
          if (p.attempt === 1) {
            return { text: '{"passed": true, "defectsFound": [', finishReason: 'length' };
          }
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              correctiveInstructions: '',
              reportSummaryCapsule: '',
            }),
            finishReason: 'stop',
          };
        }
        throw new Error(`Unexpected call: ${p.purpose} / ${p.stage}`);
      },
    });
    assert.deepEqual(log, [
      { purpose: 'verify', maxTokens: 2400, attempt: 1 },
      { purpose: 'autocorrect', maxTokens: 4800, attempt: 1 },
      { purpose: 'autocorrect', maxTokens: 12992, attempt: 2 },
      { purpose: 'verify', maxTokens: 2400, attempt: 1 },
      { purpose: 'verify', maxTokens: 6496, attempt: 2 },
    ]);
    assert.equal(result.verificationJson.passed, true);
    assert.equal(result.verificationJson.autoCorrected, true);
    assert.equal(result.verificationJson.autoCorrectPasses, 1);
  });

  await test('double-truncated AutoCorrect is rejected without running post-correction verify', async () => {
    let postVerifyCalled = false;
    let caught: VerificationPipelineError | null = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: 'Evidence.',
        deliverables: DELIVERABLES,
        reportTitle: 'AutoCorrect Fail Test',
        astrologyMode: 'vedic',
        chartVersion: 'v2.1.0',
        autoCorrectMaxTokens: 4800,
        completeLlm: async (p) => {
          if (p.purpose === 'verify' && p.stage === 'verify_initial') {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [{ code: 'tone_violation', severity: 'major', message: 'Tone too blunt.' }],
                correctiveInstructions: 'Soften tone.',
                reportSummaryCapsule: '',
              }),
              finishReason: 'stop',
            };
          }
          if (p.purpose === 'autocorrect') {
            return { text: `${CLEAN_DRAFT} CUTOFF`, finishReason: 'length' };
          }
          postVerifyCalled = true;
          return { text: '{}', finishReason: 'stop' };
        },
      });
    } catch (err) {
      caught = err as VerificationPipelineError;
    }
    assert.ok(caught instanceof VerificationPipelineError);
    assert.equal(caught!.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
    assert.equal(caught!.details.failureClassification, 'output_truncated');
    assert.equal(postVerifyCalled, false);
  });

  await test('buildReportOrderDiagnosticSummary produces compact PII-free summary distinguishing terminal states', () => {
    const refundedSummary = buildReportOrderDiagnosticSummary(makeBaseTrace(), {
      exportedAt: '2026-12-25T01:00:00.000Z',
    });
    const json = JSON.stringify(refundedSummary);
    const bytes = Buffer.byteLength(json, 'utf8');
    assert.ok(bytes < 8_192, `Expected compact summary < 8 KB, got ${bytes} bytes`);
    assert.equal(refundedSummary.schemaVersion, 'ic_diagnostic_summary.1.0');
    assert.equal(refundedSummary.isImmutablePublishedReport, false);
    assert.equal(refundedSummary.isTerminalRefunded, true);
    assert.equal(refundedSummary.terminalStateLabel, 'Terminal · Refunded');
    assert.equal(refundedSummary.verification.failureClassification, 'output_truncated');
    assert.equal(refundedSummary.effectiveTokenLimits.verificationMaxOutputTokens, 2400);
    assert.equal(refundedSummary.effectiveTokenLimits.comprehensiveMaxOutputTokens, 24_576);
    assert.equal(refundedSummary.effectiveTokenLimits.editorialMaxOutputTokens, 16_384);
    assert.equal(refundedSummary.effectiveTokenLimits.synthesisAdaptiveCeiling, 32_768);
    assert.equal(refundedSummary.effectiveTokenLimits.verificationAdaptiveCeiling, 16_384);
    assert.equal(refundedSummary.effectiveTokenLimits.autoCorrectAdaptiveCeiling, 32_768);
    assert.equal(refundedSummary.effectiveTokenLimits.modelOutputCaps.baseModelMaxOutputTokens, 65_536);
    assert.equal(refundedSummary.effectiveTokenLimits.modelOutputCaps.baseModelCapSource, 'known_model_cap');
    assert.equal(refundedSummary.cost.byPurpose.synthesisUsd, 0.0085);
    assert.equal(refundedSummary.cost.byPurpose.verifyUsd, 0.0019);
    assert.equal(refundedSummary.checkpoints?.primaryStepsValid, true);

    // Ensure zero sensitive/massive payloads leak
    for (const forbidden of [
      'PRIVATE_USER_QUESTION_DO_NOT_EXPORT',
      'PRIVATE_MANDATE_TEXT_DO_NOT_EXPORT',
      'TOP_SECRET_SYSTEM_PROMPT_BODY',
      'TOP_SECRET_USER_PROMPT_BODY',
      'MASSIVE_CI_TI_EVIDENCE_PAYLOAD_',
      'FULL_DRAFT_REPORT_BODY_',
      'Alice SecretName',
      '1992-05-14',
      'Jaipur',
      '26.9124',
      '28.6139',
      'user@example.com',
      'user-secret-uuid-1234',
      'profile-secret-a',
      'tx-charge-secret-1',
      'tx-refund-secret-1',
    ]) {
      assert.equal(json.includes(forbidden), false, `Forbidden string leaked into diagnostic summary: ${forbidden}`);
    }

    const publishedSummary = buildReportOrderDiagnosticSummary(
      makeBaseTrace({
        finalStatus: 'completed',
        lifecycleState: 'completed',
        isFinal: true,
        orderMeta: {
          ...makeBaseTrace().orderMeta!,
          refundedAt: null,
        },
        reconciliation: {
          ...makeBaseTrace().reconciliation!,
          status: 'reconciled',
        },
      })
    );
    assert.equal(publishedSummary.isImmutablePublishedReport, true);
    assert.equal(publishedSummary.isTerminalRefunded, false);
    assert.equal(publishedSummary.terminalStateLabel, 'Published (Immutable)');

    const failedSummary = buildReportOrderDiagnosticSummary(
      makeBaseTrace({
        finalStatus: 'failed',
        lifecycleState: 'failed',
        isFinal: true,
        orderMeta: {
          ...makeBaseTrace().orderMeta!,
          refundedAt: null,
        },
        reconciliation: {
          ...makeBaseTrace().reconciliation!,
          status: 'reconciled',
        },
      })
    );
    assert.equal(failedSummary.isImmutablePublishedReport, false);
    assert.equal(failedSummary.isTerminalFailed, true);
    assert.equal(failedSummary.terminalStateLabel, 'Terminal · Failed');
  });

  await test('adaptive AutoCorrect & verifier scaling handles long reports and respects model caps', () => {
    // ~18,000-token source draft (68,400 chars) on Gemini 2.5 Pro scales AutoCorrect headroom well above 16,384
    const longAc = computeAdaptiveAutoCorrectMaxTokens({
      baseMaxTokens: 16_384,
      draftChars: 68_400,
      actualDraftCompletionTokens: 18_000,
      defectCount: 5,
      modelId: 'google/gemini-2.5-pro',
    });
    assert.equal(longAc.estimatedSourceTokens, 18_000);
    assert.ok(longAc.effectiveTokens >= 26_348, `Expected >=26348, got ${longAc.effectiveTokens}`);
    assert.ok(longAc.effectiveTokens <= 32_768);
    assert.equal(longAc.clampedByModel, false);
    assert.ok(longAc.upliftReasons.includes('source_report_reconstruction_headroom'));
    assert.ok(longAc.upliftReasons.includes('multi_defect_repair_headroom'));

    // Same long report on GPT-4o Mini is cleanly clamped to 16,384
    const miniAc = computeAdaptiveAutoCorrectMaxTokens({
      baseMaxTokens: 16_384,
      draftChars: 68_400,
      actualDraftCompletionTokens: 18_000,
      defectCount: 5,
      modelId: 'openai/gpt-4o-mini',
    });
    assert.equal(miniAc.effectiveTokens, 16_384);
    assert.equal(miniAc.adaptiveCeiling, 16_384);
    assert.equal(miniAc.clampedByModel, true);

    // Claude 3.5 Sonnet & Gemini 2.0 Flash clamp verifier & synthesis to 8,192
    assert.equal(resolveModelOutputTokenLimit('anthropic/claude-3.5-sonnet').maxOutputTokens, 8_192);
    assert.equal(resolveModelOutputTokenLimit('google/gemini-2.0-flash').maxOutputTokens, 8_192);
    assert.equal(clampTokenBudgetToModel(24_576, 'google/gemini-2.0-flash', 32_768).effectiveTokens, 8_192);
    assert.equal(clampTokenBudgetToModel(32_768, 'anthropic/claude-sonnet-4', 32_768).effectiveTokens, 32_768);
    assert.equal(clampTokenBudgetToModel(32_768, 'vendor/custom-unknown-model', 32_768).effectiveTokens, 32_768);

    // Chunked + high-deliverable + long-draft verifier uplifts safely up to 16,384
    const longVerify = computeAdaptiveVerificationMaxTokens({
      baseMaxTokens: 8_192,
      draftChars: 40_000,
      evidenceChars: 90_000,
      deliverableCount: 10,
      chunkCount: 3,
      deterministicDefectCount: 4,
      isPostCorrection: false,
      modelId: 'google/gemini-2.5-flash',
    });
    assert.ok(longVerify.effectiveTokens >= 14_336);
    assert.ok(longVerify.effectiveTokens <= 16_384);
    assert.equal(longVerify.clampedByModel, false);
    assert.ok(longVerify.upliftReasons.includes('chunked_evidence_verification'));
    assert.ok(longVerify.upliftReasons.includes('high_deliverable_count'));

    // Same complex verification on Claude 3.5 Sonnet clamps cleanly to 8,192
    const clampedVerify = computeAdaptiveVerificationMaxTokens({
      baseMaxTokens: 8_192,
      draftChars: 40_000,
      evidenceChars: 90_000,
      deliverableCount: 10,
      chunkCount: 3,
      deterministicDefectCount: 4,
      isPostCorrection: false,
      modelId: 'anthropic/claude-3.5-sonnet',
    });
    assert.equal(clampedVerify.effectiveTokens, 8_192);
    assert.equal(clampedVerify.adaptiveCeiling, 8_192);
    assert.equal(clampedVerify.clampedByModel, true);
  });

  await test('chunked verification (verify_initial_chunk_2) uplifts capacity, escalates on truncation, and succeeds', async () => {
    const chunkCalls: Array<{ stage?: string; maxTokens: number; attempt?: number }> = [];
    const bigEvidence = [
      '## D1 Natal Chart Foundations\n' + 'Planetary placement line with exact Sidereal degrees.\n'.repeat(120),
      '## D9 Navamsa & Marriage Analysis\n' + 'Navamsa lordship and Venus-Jupiter relationship note.\n'.repeat(120),
    ].join('\n\n');

    const result = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: bigEvidence,
      deliverables: DELIVERABLES,
      reportTitle: 'Understanding Your Child & Parenting Journey',
      astrologyMode: 'vedic',
      chartVersion: 'v2.1.0',
      contextBudgetChars: 9_000,
      overflowStrategy: 'multi_pass_section_preserving',
      verifyModel: 'google/gemini-2.5-flash',
      verifyMaxTokens: 8_192,
      completeLlm: async (p) => {
        chunkCalls.push({ stage: p.stage, maxTokens: p.maxTokens, attempt: p.attempt });
        if (p.stage === 'verify_initial_chunk_2' && p.attempt === 1) {
          return {
            text: '{"passed":false,"defectsFound":[{"code":"coverage_gap"',
            finishReason: 'length',
          };
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            correctiveInstructions: '',
            reportSummaryCapsule: '',
          }),
          finishReason: 'stop',
        };
      },
    });

    assert.ok(
      chunkCalls.some((c) => c.stage === 'verify_initial_chunk_2'),
      `Expected chunked verify_initial_chunk_2 call, got ${JSON.stringify(chunkCalls)}`
    );
    const chunk2Calls = chunkCalls.filter((c) => c.stage === 'verify_initial_chunk_2');
    assert.equal(chunk2Calls.length, 2);
    // Chunked verification starts adaptively at >= 10,240 and escalates to 16,384 on truncation
    assert.ok(chunk2Calls[0].maxTokens >= 10_240);
    assert.equal(chunk2Calls[1].maxTokens, 16_384);
    assert.equal(result.verificationJson.passed, true);
    assert.ok(result.overflowLogs.some((l) => l.overflowed && l.totalChunks >= 2));
  });

  await test('static checks: admin route, inspector badge/button, synthesis truncation guard, admin clamps, max_tokens only, and zero node:* imports', () => {
    const schemaSrc = fs.readFileSync(path.resolve('lib/instantClaritySchema.ts'), 'utf8');
    const verifSrc = fs.readFileSync(path.resolve('server/services/instantClarityVerification.ts'), 'utf8');
    const workerSrc = fs.readFileSync(path.resolve('server/workers/reportWorker.ts'), 'utf8');
    const platformSrc = fs.readFileSync(path.resolve('server/services/platformSettings.ts'), 'utf8');
    const openrouterSrc = fs.readFileSync(path.resolve('server/services/openrouter.ts'), 'utf8');
    const globalTabSrc = fs.readFileSync(path.resolve('components/admin/instantClarity/GlobalSettingsTab.tsx'), 'utf8');
    const editorSrc = fs.readFileSync(path.resolve('components/admin/instantClarity/ProductEditorialEditor.tsx'), 'utf8');
    const adminRouteSrc = fs.readFileSync(path.resolve('server/routes/adminInstantClarity.ts'), 'utf8');
    const inspectorSrc = fs.readFileSync(
      path.resolve('components/admin/instantClarity/ReportOrderInspectorView.tsx'),
      'utf8'
    );

    assert.equal(/from ['"]node:/.test(schemaSrc), false, 'lib/instantClaritySchema.ts must have 0 node:* imports');
    assert.equal(/from ['"]node:/.test(verifSrc), false, 'instantClarityVerification.ts must have 0 node:* imports');
    assert.ok(workerSrc.includes('SYNTHESIS_OUTPUT_TRUNCATED'));
    assert.ok(workerSrc.includes('computeEscalatedSynthesisMaxTokens'));
    assert.ok(workerSrc.includes('postVerifyMaxTokens'));
    assert.ok(workerSrc.includes('draftCompletionTokens: lastPrimaryCompletionTokens'));
    assert.ok(platformSrc.includes('report_pass: 16384'));
    assert.equal(openrouterSrc.includes('max_completion_tokens'), false, 'Do not send unsupported max_completion_tokens to OpenRouter');
    assert.ok(globalTabSrc.includes('max={64000}'));
    assert.ok(globalTabSrc.includes('max={32768}'));
    assert.ok(globalTabSrc.includes('comprehensive_max_output_tokens'));
    assert.ok(globalTabSrc.includes('editorial_synthesis_max_output_tokens'));
    assert.ok(globalTabSrc.includes('post_correction_verification_max_output_tokens'));
    assert.ok(editorSrc.includes('max={64000}'));
    assert.ok(editorSrc.includes('max={32768}'));
    assert.ok(editorSrc.includes('comprehensiveMaxOutputTokens'));
    assert.ok(editorSrc.includes('editorialMaxOutputTokens'));
    assert.ok(editorSrc.includes('postCorrectionMaxOutputTokens'));
    assert.ok(editorSrc.includes('autoCorrectMaxOutputTokens'));
    assert.ok(adminRouteSrc.includes("modeParam === 'diagnostic-summary'"));
    assert.ok(adminRouteSrc.includes('buildReportOrderDiagnosticSummary'));
    assert.ok(inspectorSrc.includes("handleDownloadJson('diagnostic-summary')"));
    assert.ok(inspectorSrc.includes('Diagnostic Summary'));
    assert.ok(inspectorSrc.includes('Published (Immutable)'));
    assert.ok(inspectorSrc.includes('Terminal · Refunded'));
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

void main();
