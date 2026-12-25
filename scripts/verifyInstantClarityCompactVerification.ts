/**
 * Offline Regression Suite: Instant Clarity Compact Exception-Based Verification
 *
 * Covers:
 *  1. Compact exception-based partition verifier prompt (no routine confirmed enum, no rationale, capsule="")
 *  2. Partition-aware truncation retry reminder (drops routine confirmed, no "120-200 words" conflict)
 *  3. Overflow / coverageIncomplete fail-closed safeguard (cannot silently omit defects or publish)
 *  4. Incomplete cross-partition coverage is never treated as confirmation
 *  5. Compact claim references preserve Chart A/B identity & temporal context
 *  6. Global adjudication compact serialization (no null,2 bloat), 100% contradicted preservation, retained evidence
 *  7. Post-correction parity (same compact partition contract, retry reminder & overflow blocker)
 *  8. Accurate verifierRan / verifierAttempted / verifierParsed / verificationState='failed' telemetry + refund
 *  9. Customer questions, intake context & mandatory deliverables remain intact
 *
 * ZERO live DB, LLM API spend, or external network calls.
 * Run: npx tsx scripts/verifyInstantClarityCompactVerification.ts
 */

import assert from 'node:assert/strict';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  buildReportOrderDiagnosticSummary,
  type ConsultationDeliverable,
  type ReportOrderTrace,
} from '../lib/instantClaritySchema';
import {
  ADJUDICATION_RESOLVED_PREVIEW_CAP,
  PARTITION_DEFECT_TARGET,
  VerificationPipelineError,
  verifyAndAutoCorrectConsultation,
} from '../server/services/instantClarityVerification';
import type { ResolvedMasterPromptRecord } from '../server/services/adaptiveCiConsultation';
import { createInMemoryToolkitRepository } from '../server/services/analyticalToolkit';
import {
  processReportOrderWithDeps,
  type ReportCatalogRecord,
  type ReportOrderRecord,
  type ReportProfileRecord,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';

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
    console.error(err);
  }
}

const DELIVERABLES: ConsultationDeliverable[] = [
  { id: 'parenthood_potential', title: 'Your Parenthood Potential', description: '5th house & D7', required_for_verifier: true },
  { id: 'timing_windows', title: 'Strongest Family Expansion Windows', description: 'Dasha & Gochar windows', required_for_verifier: true },
];

const CLEAN_DRAFT = `# Parenthood & Family Expansion (Vedic Sidereal)

## Your Parenthood Potential
Chart A shows strong 5th-house support alongside Jupiter's qualitative guidance, while Chart B maintains separate relational context.

## Strongest Family Expansion Windows
During the active 2026-2028 Jupiter MD / Saturn AD window, supportive qualitative family-expansion themes arise; Chart A remains strictly separate from Chart B.

## Personal Question Response
Addressing your specific question on 2027 planning: review your medical readiness alongside this qualitative timing window.
`;

const MULTI_CHUNK_EVIDENCE = [
  '=== CHART A (PRIMARY PROFILE: Ananya) ===',
  '## D1 Planetary Positions & 5th House\n' + 'Sun Aries 10 deg; Jupiter Cancer 15 deg; 5th house Leo.\n'.repeat(90),
  '## D7 Saptamsa Analysis\n' + 'D7 Lagna Aquarius; Jupiter aspects 5th house qualitatively.\n'.repeat(90),
  '=== CHART B (PARTNER PROFILE: Rohan) ===',
  '## Temporal Stack & Vimshottari Dasha (2026-2028)\n' + 'Active Jupiter MD / Saturn AD [2026-01-01, 2028-06-01); Jupiter transit Cancer.\n'.repeat(90),
].join('\n\n');

function makeFoundPrompt(slug: string, body: string): ResolvedMasterPromptRecord {
  return {
    status: 'found',
    slug,
    category: 'adaptive_ci',
    displayName: slug,
    version: 3,
    updatedAt: '2026-12-01T00:00:00.000Z',
    modelId: null,
    promptBody: body,
    charCount: body.length,
    contentHash: `hash_${slug}`,
    source: 'db',
  };
}

const CAPSULE =
  'This qualitative Vedic Sidereal review examines Chart A (Ananya) and Chart B (Rohan) separately across D1, D7 Saptamsa, and active 2026-2028 Jupiter MD / Saturn AD timing windows. Key supportive themes and honest constraints are kept strictly separate without probabilities or medical claims. Chart Version: A:v2|B:v2.';

async function main() {
  // 1. Compact exception-based partition prompt contract
  await test('1. Partition prompt enforces exception-based compact contract without routine enumeration or rationale', async () => {
    let chunkSystem = '';
    let chunkUser = '';
    await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: MULTI_CHUNK_EVIDENCE,
      deliverables: DELIVERABLES,
      reportTitle: 'Parenthood & Family Expansion',
      astrologyMode: 'vedic',
      chartVersion: 'A:v2|B:v2',
      contextBudgetChars: 9_000,
      overflowStrategy: 'multi_pass_section_preserving',
      completeLlm: async (p) => {
        if (p.stage === 'verify_initial_chunk_1') {
          chunkSystem = p.system;
          chunkUser = p.prompt;
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            claimAttributions: [],
            correctiveInstructions: '',
            reportSummaryCapsule: p.purpose === 'adjudicate' ? CAPSULE : '',
          }),
          totalTokens: 80,
        };
      },
    });
    assert.ok(/Do NOT enumerate routine "confirmed" claims/i.test(chunkSystem), 'Must forbid routine confirmed enumeration');
    assert.ok(/Do NOT include "rationale"/i.test(chunkSystem), 'Must forbid rationale field');
    assert.ok(/"reportSummaryCapsule":\s*""/i.test(chunkSystem), 'Schema must force empty capsule on partition calls');
    assert.ok(/ALWAYS set "reportSummaryCapsule" to ""/i.test(chunkSystem), 'Must instruct empty capsule');
    assert.ok(/coverageIncomplete/i.test(chunkSystem) && /overflowCount/i.test(chunkSystem), 'Must specify overflow flags');
    assert.ok(/Omitted claims are NOT treated as confirmed/i.test(chunkSystem), 'Must clarify omitted != confirmed');
    assert.ok(/Chart A\/B/i.test(chunkSystem) && /temporal period/i.test(chunkSystem), 'Must preserve chart identity & temporal precision');
    assert.ok(chunkUser.includes('EXCEPTION-BASED PARTITION AUDIT'), 'Chunk note must reinforce exception-based contract');
    assert.ok(!chunkSystem.includes('120-200 words'), 'Partition prompt must not ask for 120-200 word capsule');
  });

  // 2. Partition truncation retry reminder drops routine confirmed & removes 120-200 word conflict
  await test('2. Truncation retry reminder on partition chunks forces compactness and removes 120-200 words conflict', async () => {
    let chunk1Attempt1 = 0;
    let attempt2Prompt = '';
    await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: MULTI_CHUNK_EVIDENCE,
      deliverables: DELIVERABLES,
      reportTitle: 'Parenthood & Family Expansion',
      astrologyMode: 'vedic',
      chartVersion: 'A:v2|B:v2',
      contextBudgetChars: 9_000,
      overflowStrategy: 'multi_pass_section_preserving',
      maxVerifierRetries: 2,
      verifyMaxTokens: 8_192,
      completeLlm: async (p) => {
        if (p.stage === 'verify_initial_chunk_1') {
          chunk1Attempt1 += 1;
          if (chunk1Attempt1 === 1) {
            return {
              text: '{"passed":false,"claimAttributions":[{"claim":"Truncated',
              finishReason: 'length',
              completionTokens: 10_240,
              totalTokens: 25_000,
            };
          }
          attempt2Prompt = p.prompt;
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            claimAttributions: [],
            correctiveInstructions: '',
            reportSummaryCapsule: p.purpose === 'adjudicate' ? CAPSULE : '',
          }),
          totalTokens: 80,
        };
      },
    });
    assert.equal(chunk1Attempt1, 2, 'Expected 2 attempts on Chunk 1');
    assert.ok(/PARTITION TRUNCATION RECOVERY/i.test(attempt2Prompt), 'Must send partition-specific retry note');
    assert.ok(/Omit ALL routine "confirmed" entries/i.test(attempt2Prompt), 'Must instruct omitting routine confirmed entries');
    assert.ok(/Omit "rationale"/i.test(attempt2Prompt), 'Must instruct omitting rationale');
    assert.ok(/ALWAYS set "reportSummaryCapsule": ""/i.test(attempt2Prompt), 'Must force empty capsule on retry');
    assert.ok(/coverageIncomplete/i.test(attempt2Prompt), 'Must preserve overflow flag instruction on retry');
    assert.ok(!/120-200 words/i.test(attempt2Prompt), 'Must NOT contain conflicting 120-200 word capsule instruction');
  });

  // 3. Overflow / > target material defects & coverageIncomplete block publication
  await test('3. coverageIncomplete / overflowCount > 0 blocks publication even if adjudicator returns passed: true', async () => {
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: MULTI_CHUNK_EVIDENCE,
        deliverables: DELIVERABLES,
        reportTitle: 'Parenthood & Family Expansion',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        contextBudgetChars: 9_000,
        overflowStrategy: 'multi_pass_section_preserving',
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          if (p.stage?.includes('_chunk_1')) {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: Array.from({ length: PARTITION_DEFECT_TARGET + 1 }, (_, i) => ({
                  code: 'factual_grounding',
                  severity: 'major',
                  message: `Material defect ${i + 1} in Chart A D7.`,
                })),
                coverageIncomplete: true,
                overflowCount: 3,
                correctiveInstructions: 'Resolve all overflow findings.',
                reportSummaryCapsule: '',
              }),
              totalTokens: 120,
            };
          }
          if (p.stage?.startsWith('autocorrect_pass_')) {
            return { text: CLEAN_DRAFT, totalTokens: 100 };
          }
          // Even a falsely approving adjudicator MUST NOT override incomplete coverage!
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              correctiveInstructions: '',
              reportSummaryCapsule: CAPSULE,
            }),
            totalTokens: 100,
          };
        },
      });
    } catch (err) {
      caught = err;
    }
    assert.ok(caught instanceof VerificationPipelineError, 'Overflow/incomplete coverage must fail closed');
    assert.equal(caught.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
    assert.ok(
      caught.details.remainingDefects.some(
        (d) => d.code === 'coverage_gap' && /incomplete verification coverage/i.test(d.message) && /3 additional/i.test(d.message)
      ),
      'Must preserve explicit incomplete-coverage blocker with overflow count'
    );
  });

  // 4. Compact claim serialization, 100% contradiction preservation, omitted != confirmed, retained evidence
  await test('4. Adjudication uses compact JSON, keeps 100% contradictions, caps confirmed preview, and retains evidence', async () => {
    const anchorWords = [
      'alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel', 'india', 'juliet',
      'kilo', 'lima', 'mike', 'november', 'oscar', 'papa', 'quebec', 'romeo', 'sierra', 'tango',
      'uniform', 'victor', 'whiskey', 'xray', 'yankee',
    ];
    let adjPrompt = '';
    let adjSystem = '';
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: MULTI_CHUNK_EVIDENCE,
        deliverables: DELIVERABLES,
        reportTitle: 'Parenthood & Family Expansion',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        contextBudgetChars: 12_000,
        overflowStrategy: 'multi_pass_section_preserving',
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          if (p.stage?.includes('_chunk_1')) {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [],
                claimAttributions: [
                  { claim: 'Chart A 2027 Jupiter AD lordship conflicts with D1 evidence', status: 'contradicted', evidenceSection: 'Chart A D1' },
                  ...anchorWords.slice(0, ADJUDICATION_RESOLVED_PREVIEW_CAP + 5).map((word) => ({
                    claim: `Chart A anchor ${word} window`,
                    status: 'cross_partition_dependent',
                    evidenceSection: 'Chart B Temporal',
                  })),
                ],
                correctiveInstructions: '',
                reportSummaryCapsule: '',
              }),
              totalTokens: 120,
            };
          }
          if (p.stage?.includes('_chunk_2')) {
            return {
              text: JSON.stringify({
                passed: true,
                defectsFound: [],
                claimAttributions: [
                  { claim: 'Chart A 2027 Jupiter AD lordship conflicts with D1 evidence', status: 'confirmed', evidenceSection: 'Chart B Temporal' },
                  ...anchorWords.slice(0, ADJUDICATION_RESOLVED_PREVIEW_CAP + 5).map((word) => ({
                    claim: `Chart A anchor ${word} window`,
                    status: 'confirmed',
                    evidenceSection: 'Chart B Temporal',
                  })),
                ],
                correctiveInstructions: '',
                reportSummaryCapsule: '',
              }),
              totalTokens: 120,
            };
          }
          if (p.stage === 'adjudicate_global') {
            adjPrompt = p.prompt;
            adjSystem = p.system;
          }
          if (p.stage?.startsWith('autocorrect_pass_')) {
            return { text: CLEAN_DRAFT, totalTokens: 100 };
          }
          return {
            text: JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: CAPSULE }),
            totalTokens: 100,
          };
        },
      });
    } catch (err) {
      caught = err;
    }
    assert.ok(adjPrompt.includes('omitted claims are NOT confirmed'), 'Must warn adjudicator omitted claims != confirmed');
    assert.ok(adjPrompt.includes('Chart A 2027 Jupiter AD lordship conflicts with D1 evidence'), 'Must retain contradicted claim with Chart A + temporal context');
    assert.ok(adjPrompt.includes('(+5 additional confirmed anchor(s))'), 'Must cap confirmed anchors preview with count');
    assert.ok(adjPrompt.includes('AUTHORITATIVE EVIDENCE (ADJUDICATION VIEW):'), 'Must retain authoritative evidence section');
    assert.ok(!adjPrompt.includes('\n  {\n    "claim":'), 'Must serialize compactly (no null, 2 pretty-printing bloat)');
    assert.ok(/Omitted claims from partition audits are NOT confirmed/i.test(adjSystem), 'Adjudicator system prompt must state omitted != confirmed');
    assert.ok(caught instanceof VerificationPipelineError, 'Contradiction must still block publication');
  });

  // 5. Post-correction parity & customer questions/intake preserved in AutoCorrect
  await test('5. Post-correction chunks enforce compact contract, retry note & overflow block; AutoCorrect keeps customer context', async () => {
    let autoCorrectPrompt = '';
    let postChunk1RetryPrompt = '';
    let postChunk1Attempts = 0;
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: MULTI_CHUNK_EVIDENCE,
        deliverables: DELIVERABLES,
        reportTitle: 'Parenthood & Family Expansion',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        customerQuestionsText: 'Should we plan around late 2027 relocation?',
        intakeSummaryText: 'Family stage: Planning first child',
        contextBudgetChars: 9_000,
        overflowStrategy: 'multi_pass_section_preserving',
        maxVerifierRetries: 2,
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          if (p.stage === 'verify_initial_chunk_1') {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [{ code: 'personalisation_gap', severity: 'major', message: 'Expand late 2027 relocation tie-in.' }],
                claimAttributions: [],
                correctiveInstructions: 'Tie 2027 question directly to Chart A D7.',
                reportSummaryCapsule: '',
              }),
              totalTokens: 90,
            };
          }
          if (p.stage === 'adjudicate_global') {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [{ code: 'personalisation_gap', severity: 'major', message: 'Expand late 2027 relocation tie-in.' }],
                correctiveInstructions: 'Tie 2027 question directly to Chart A D7.',
                reportSummaryCapsule: '',
              }),
              totalTokens: 90,
            };
          }
          if (p.stage === 'autocorrect_pass_1') {
            autoCorrectPrompt = p.prompt;
            return { text: CLEAN_DRAFT, totalTokens: 120 };
          }
          if (p.stage === 'verify_post_correction_chunk_1') {
            postChunk1Attempts += 1;
            if (postChunk1Attempts === 1) {
              return { text: '{"passed":false', finishReason: 'length', completionTokens: 10_240, totalTokens: 20_000 };
            }
            postChunk1RetryPrompt = p.prompt;
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [],
                coverageIncomplete: true,
                overflowCount: 1,
                correctiveInstructions: '',
                reportSummaryCapsule: '',
              }),
              totalTokens: 90,
            };
          }
          return {
            text: JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: CAPSULE }),
            totalTokens: 90,
          };
        },
      });
    } catch (err) {
      caught = err;
    }
    assert.ok(autoCorrectPrompt.includes('Should we plan around late 2027 relocation?'), 'AutoCorrect must keep customer questions');
    assert.ok(autoCorrectPrompt.includes('Family stage: Planning first child'), 'AutoCorrect must keep intake summary');
    assert.ok(autoCorrectPrompt.includes('Your Parenthood Potential'), 'AutoCorrect must keep mandatory deliverables');
    assert.equal(postChunk1Attempts, 2, 'Post-correction chunk 1 should retry once after truncation');
    assert.ok(/PARTITION TRUNCATION RECOVERY/i.test(postChunk1RetryPrompt), 'Post-correction retry must use compact partition note');
    assert.ok(!/120-200 words/i.test(postChunk1RetryPrompt), 'Post-correction retry must not ask for 120-200 word capsule');
    assert.ok(caught instanceof VerificationPipelineError, 'Post-correction overflow must block publication');
  });

  // 6. Accurate verifierRan / verifierAttempted / verifierParsed / verificationState='failed' telemetry + refund
  await test('6. Two truncated verifier calls report verificationState=failed (NOT skipped), verifierAttempted=true, verifierParsed=false, and refund', async () => {
    const savedTraces: ReportOrderTrace[] = [];
    const refunded: number[] = [];
    const orderUpdates: Array<Record<string, unknown>> = [];
    const order: ReportOrderRecord = {
      id: '9aa6fb5f-6ec3-446b-8a0b-78e087d50c72',
      user_id: 'usr_compact',
      profile_id: 'prof_compact',
      partner_profile_id: null,
      report_catalog_id: 'cat_compact',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'What about late 2027?',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_compact',
      slug: 'parenthood-family-expansion',
      name: 'Parenthood & Family Expansion',
      category: 'Children & Parenthood',
      price_credits: 15000,
      is_active: true,
      customer_question: 'When are our strongest family expansion windows?',
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'family',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: ['aci_children'],
      },
      verification_config_json: {
        enabled: true,
        autoCorrectEnabled: true,
        maxAutoCorrectPasses: 1,
        maxVerifierRetries: 2,
        contextBudgetChars: 9_000,
        verificationMaxOutputTokens: 8_192,
      },
    };
    const profile: ReportProfileRecord = {
      id: 'prof_compact',
      user_id: 'usr_compact',
      name: 'Ananya',
      short_name: 'Ananya',
      is_default: true,
      birth_date: '1992-05-14',
      birth_time: '08:30',
      birth_city: 'Mumbai',
      birth_state: 'Maharashtra',
      birth_country: 'India',
      latitude: 19.076,
      longitude: 72.8777,
      timezone_offset: 5.5,
      is_activated: true,
      updated_at: '2026-12-20T00:00:00.000Z',
      analytical_updated_at: '2026-12-20T00:00:00.000Z',
      chart_json: { version: 'v2' },
      chart_text_context: 'Minimal fallback chart text',
    };
    const toolkitRepo = createInMemoryToolkitRepository([]);
    const adapter: ReportWorkerPersistenceAdapter = {
      isLlmConfigured: async () => true,
      getOrder: async () => order,
      getProfile: async () => profile,
      getCatalogItem: async () => catalogItem,
      getUser: async () => ({ id: 'usr_compact', email: 'ananya@example.com', full_name: 'Ananya' }),
      updateOrder: async (_id, fields) => {
        orderUpdates.push(fields);
        Object.assign(order, fields);
      },
      refundCredits: async ({ amount }) => {
        refunded.push(amount);
      },
      getToolkitRepository: () => toolkitRepo,
      loadReportMarkdownSheet: async () => ({
        mode: 'domain',
        domain: 'family',
        markdown: MULTI_CHUNK_EVIDENCE,
        natalMarkdown: MULTI_CHUNK_EVIDENCE,
        temporalMarkdown: '## Temporal Stack\nActive 2026-2028 Jupiter MD / Saturn AD.',
        bundleHash: 'bundle_hash_compact',
        bundleVersion: 'bundle_v2',
        includesTemporal: true,
      }),
      getGlobalSettings: async () => ({
        ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
        verification_mode: 'full_llm_verify_autocorrect',
        trace_retention_days: 90,
        verifier_context_budget_chars: 9_000,
        verification_max_output_tokens: 8_192,
        max_verifier_retries: 2,
      }),
      resolveMasterPrompt: async (slug) => {
        if (!slug) return makeFoundPrompt('none', '');
        return makeFoundPrompt(slug, `PROMPT_BODY_${slug}`);
      },
      getTransitsText: async () => 'Daily Gochar Transit Summary',
      getRuntimeConfig: async () => ({ consultationModel: 'test/main-model', reportPassMaxTokens: 4096 }),
      resolveRecipe: async () => null,
      resolvePromptBodies: async (slugs) => {
        const out: Record<string, string> = {};
        for (const s of slugs) out[s] = `BODY_${s}`;
        return out;
      },
      completeLlmPass: async () => CLEAN_DRAFT,
      completeLlmPassWithUsage: async ({ purpose }) => {
        if (purpose === 'verify') {
          return {
            text: '{"passed":false,"claimAttributions":[{"claim":"trunc',
            model: 'test/verifier-model',
            durationMs: 120,
            finishReason: 'length',
            promptTokens: 30_000,
            completionTokens: 10_240,
            totalTokens: 40_240,
            reasoningTokens: 0,
            costUsd: 0.01,
          };
        }
        return {
          text: CLEAN_DRAFT,
          model: 'test/main-model',
          durationMs: 140,
          promptTokens: 1_200,
          completionTokens: 400,
          totalTokens: 1_600,
          costUsd: 0.002,
        };
      },
      generateFollowups: async () => ['Explore 2027 planning window'],
      buildAndUploadPdf: async () => {},
      scheduleBackgroundTask: () => {},
      createReportFollowupConversation: async () => 'convo_compact_1',
      sendReadyEmail: async () => {},
      saveOrderTrace: async (trace) => {
        savedTraces.push(trace);
      },
    };

    const result = await processReportOrderWithDeps(order.id, adapter);
    assert.equal(result.ok, false);
    assert.equal(result.errorCode, 'VERIFIER_EXECUTION_FAILED');
    assert.deepEqual(refunded, [15000], 'Must issue full automatic refund');

    const finalTrace = savedTraces[savedTraces.length - 1];
    assert.ok(finalTrace, 'Expected persisted final trace');
    assert.equal(finalTrace.isFinal, true);
    assert.equal(finalTrace.verificationState, 'failed', 'Must NOT report skipped after attempted verifier calls');
    assert.equal(finalTrace.verifierRan, true);
    assert.equal(finalTrace.verifierAttempted, true);
    assert.equal(finalTrace.verifierParsed, false);
    assert.equal(
      finalTrace.metrics.verifierCalls,
      4,
      'Expected 2 attempts on multi-section chunk_1 + 2 bounded attempts on sub_1 before failing closed'
    );
    assert.ok(
      finalTrace.stages.some((s) => s.stage === 'verify_initial_chunk_1_sub_1'),
      'Expected §07 bounded narrower sub-partitioning on multi-section chunk_1'
    );

    const summary = buildReportOrderDiagnosticSummary(finalTrace, { order });
    assert.equal(summary.verification.state, 'failed');
    assert.equal(summary.verification.verifierRan, true);
    assert.equal(summary.verification.verifierAttempted, true);
    assert.equal(summary.verification.verifierParsed, false);
    assert.equal(summary.verification.failureClassification, 'output_truncated');
  });

  console.log(`\nCompact verification regression complete: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
