/**
 * Offline Phase 3 Verification Suite:
 *  - Verification & AutoCorrect hardening (zero silent truncation, bounded retries,
 *    section-preserving chunk overflow, fail_overflow, renewed post-correction verification)
 *  - Complete immutable un-truncated ReportOrderTrace capture & secret redaction
 *  - Worker failure/refund behavior + trace persistence on both completed & failed runs
 *  - Customer-facing isolation & Admin-only trace endpoint registration checks
 *
 * ZERO live DB or LLM API spend.
 * Run: npx tsx scripts/verifyInstantClarityVerificationAndTrace.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  scrubReportOrderTraceSecrets,
  type ConsultationDeliverable,
  type ReportOrderTrace,
} from '../lib/instantClaritySchema';
import {
  VerificationPipelineError,
  verifyAndAutoCorrectConsultation,
  type VerificationLlmCallParams,
} from '../server/services/instantClarityVerification';
import {
  processReportOrderWithDeps,
  type ReportCatalogRecord,
  type ReportOrderRecord,
  type ReportProfileRecord,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';
import type { ResolvedMasterPromptRecord } from '../server/services/adaptiveCiConsultation';
import { createInMemoryToolkitRepository } from '../server/services/analyticalToolkit';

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

function makeMinimalProfile(id: string, name: string): ReportProfileRecord {
  return {
    id,
    user_id: 'user_p3',
    name,
    short_name: name.split(' ')[0],
    is_default: id === 'prof_a',
    birth_date: '1991-06-14',
    birth_time: '08:30',
    birth_city: 'Bengaluru',
    birth_state: 'Karnataka',
    birth_country: 'India',
    latitude: 12.9716,
    longitude: 77.5946,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: '2026-12-10T00:00:00.000Z',
    analytical_updated_at: '2026-12-10T00:00:00.000Z',
    chart_json: { mock: true },
    chart_text_context: 'Minimal fallback chart text',
  };
}

const DEFAULT_DELIVERABLES: ConsultationDeliverable[] = [
  { id: 'career_trajectory', title: 'Career Trajectory', required_for_verifier: true },
  { id: 'timing_windows', title: 'Timing Windows', required_for_verifier: true },
];

const CLEAN_DRAFT = `
# Career Clarity Dossier (Vedic)

## Career Trajectory
Tenth house structure points to methodical leadership and steady growth in systems architecture. Rahu and Ketu are excluded from classical seven-planet Shadbala and Ashtakavarga calculations (not applicable).

## Timing Windows
Active Jupiter-Saturn periods frame paced responsibility rather than abrupt leaps. Empirical status is not_validated; no probability percentages or composite scores are asserted.
`.trim();

const CLEAN_CAPSULE =
  'Career Clarity Dossier summary for chartVersion v2-p3-001. Tenth house structure indicates methodical leadership and steady growth in systems architecture. Active Jupiter-Saturn periods emphasize paced responsibility. Rahu and Ketu remain excluded from classical seven-planet Shadbala and Ashtakavarga calculations. Empirical status is not_validated and no event probability percentages or scalar composite scores are authorized. Practical agency and real-world obligations always take precedence over timing guidance.';

async function main() {
  // 1. Clean draft -> 0 AutoCorrect calls, 1 verify call
  await test('1. Clean draft publishes directly with 0 AutoCorrect calls and 1 verify_initial call', async () => {
    const calls: VerificationLlmCallParams[] = [];
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: 'D1 Lagna: Cancer. 10th house Aries. Jupiter Mahadasha, Saturn Antardasha.',
      deliverables: DEFAULT_DELIVERABLES,
      reportTitle: 'Career Clarity Dossier',
      astrologyMode: 'vedic',
      chartVersion: 'v2-p3-001',
      investigativeMandateText: 'INVESTIGATIVE MANDATE\n- Primary Question: How should I navigate the next 18 months?\n- Required Deliverables: Career Trajectory, Timing Windows',
      priceCredits: 5000,
      isActive: true,
      verifyModel: 'test/verifier-model',
      verifyTemperature: 0.1,
      verifyMaxTokens: 2000,
      completeLlm: async (p) => {
        calls.push(p);
        assert.equal(p.purpose, 'verify');
        assert.ok(p.prompt.includes('How should I navigate the next 18 months?'), 'Mandate must be passed into verifier');
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            correctiveInstructions: '',
            reportSummaryCapsule: CLEAN_CAPSULE,
          }),
          model: 'test/verifier-model',
          durationMs: 42,
          promptTokens: 210,
          completionTokens: 90,
          totalTokens: 300,
          costUsd: 0.0015,
        };
      },
    });

    assert.equal(calls.length, 1);
    assert.equal(res.verificationJson.autoCorrected, false);
    assert.equal(res.verificationJson.autoCorrectPasses, 0);
    assert.equal(res.verificationJson.passed, true);
    assert.equal(res.traceStages.length, 1);
    assert.equal(res.traceStages[0].stage, 'verify_initial');
    assert.equal(res.traceStages[0].durationMs, 42);
    assert.equal(res.traceStages[0].requestParams.model, 'test/verifier-model');
    assert.equal(res.overflowLogs.length, 1);
    assert.equal(res.overflowLogs[0].overflowed, false);
  });

  // 2a. Defective draft -> AutoCorrect + renewed independent verification (passes)
  await test('2a. Defective draft triggers AutoCorrect AND renewed verify_post_correction', async () => {
    const stagesSeen: string[] = [];
    const badDraft = `
# Career Clarity Dossier (Vedic)

## Career Trajectory
There is an 88% probability of promotion and an overall score of 82/100.
`.trim();

    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: badDraft,
      groundedEvidenceBrief: 'Grounded evidence: Saturn pacing 10th house; Rahu/Ketu Shadbala is null.',
      deliverables: DEFAULT_DELIVERABLES,
      reportTitle: 'Career Clarity Dossier',
      astrologyMode: 'vedic',
      chartVersion: 'v2-p3-002',
      maxAutoCorrectPasses: 1,
      priceCredits: 5000,
      isActive: true,
      verifyModel: 'test/verifier',
      autoCorrectModel: 'test/autocorrect',
      completeLlm: async (p) => {
        stagesSeen.push(p.stage || p.purpose);
        if (p.stage === 'verify_initial') {
          return {
            text: JSON.stringify({
              passed: false,
              defectsFound: [
                { code: 'fabricated_probability', severity: 'critical', message: '88% probability detected' },
              ],
              correctiveInstructions: 'Remove probabilities/scores and add Timing Windows.',
              reportSummaryCapsule: '',
            }),
            promptTokens: 150,
            completionTokens: 80,
            totalTokens: 230,
            costUsd: 0.001,
          };
        }
        if (p.purpose === 'autocorrect') {
          return {
            text: CLEAN_DRAFT,
            promptTokens: 300,
            completionTokens: 200,
            totalTokens: 500,
            costUsd: 0.004,
          };
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            reportSummaryCapsule: CLEAN_CAPSULE,
          }),
          promptTokens: 160,
          completionTokens: 70,
          totalTokens: 230,
          costUsd: 0.001,
        };
      },
    });

    assert.deepEqual(stagesSeen, ['verify_initial', 'autocorrect_pass_1', 'verify_post_correction']);
    assert.equal(res.verificationJson.autoCorrected, true);
    assert.equal(res.verificationJson.autoCorrectPasses, 1);
    assert.equal(res.verificationJson.passed, true);
    assert.equal(res.usage.totalTokens, 960);
    assert.equal(res.usage.costUsd, 0.006);
  });

  // 2b. Unresolved critical/major defects after maxAutoCorrectPasses -> throws VERIFICATION_DEFECTS_UNRESOLVED
  await test('2b. Unresolved critical/major defects after maxAutoCorrectPasses fail controlled', async () => {
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: 'Evidence: Mars combust in D9.',
        deliverables: DEFAULT_DELIVERABLES,
        reportTitle: 'Career Clarity Dossier',
        astrologyMode: 'vedic',
        chartVersion: 'v2-p3-003',
        maxAutoCorrectPasses: 1,
        priceCredits: 5000,
        isActive: true,
        completeLlm: async (p) => {
          if (p.purpose === 'verify') {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [
                  { code: 'factual_grounding', severity: 'major', message: 'Still contradicts Mars combustion in D9.' },
                ],
                correctiveInstructions: 'Fix Mars combustion claim.',
              }),
              totalTokens: 100,
            };
          }
          return { text: CLEAN_DRAFT, totalTokens: 150 };
        },
      });
    } catch (err) {
      caught = err;
    }

    assert.ok(caught instanceof VerificationPipelineError);
    assert.equal(caught.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
    assert.equal(caught.details.traceStages.length, 3);
    assert.equal(caught.details.remainingDefects.length, 1);
    assert.equal(caught.details.remainingDefects[0].code, 'factual_grounding');
  });

  // 3. Verifier failure / unparseable JSON retries up to maxVerifierRetries and NEVER publishes unverified
  await test('3. Verifier error / unparseable JSON retries up to maxVerifierRetries and throws VERIFIER_EXECUTION_FAILED', async () => {
    let attempts = 0;
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: 'Evidence brief.',
        deliverables: DEFAULT_DELIVERABLES,
        reportTitle: 'Career Clarity Dossier',
        astrologyMode: 'vedic',
        chartVersion: 'v2-p3-004',
        maxVerifierRetries: 2,
        priceCredits: 5000,
        isActive: true,
        completeLlm: async () => {
          attempts += 1;
          if (attempts === 1) throw new Error('Simulated 502 upstream timeout');
          if (attempts === 2) return { text: 'NOT_VALID_JSON{{{{', totalTokens: 50 };
          return { text: '   ', totalTokens: 20 };
        },
      });
    } catch (err) {
      caught = err;
    }

    assert.equal(attempts, 3, 'Must attempt 1 initial + 2 retries');
    assert.ok(caught instanceof VerificationPipelineError);
    assert.equal(caught.code, 'VERIFIER_EXECUTION_FAILED');
    assert.equal(caught.details.traceStages.length, 3);
    assert.equal(caught.details.traceStages[0].attempt, 1);
    assert.equal(caught.details.traceStages[1].attempt, 2);
    assert.equal(caught.details.traceStages[2].attempt, 3);
    assert.ok(caught.details.traceStages[0].error?.includes('502 upstream timeout'));
  });

  // 4a. Large evidence (>14,000 chars) & draft (>18,000 chars) inside budget -> single call with ZERO slicing
  await test('4a. Large evidence (>14k) and draft (>18k) fit inside budget with ZERO silent truncation', async () => {
    const lateEvidenceMarker = 'LATE_EVIDENCE_MARKER_BEYOND_18K_T06_SATURN_RETURN';
    const lateDraftMarker = 'LATE_DRAFT_MARKER_BEYOND_19K_ACTION_PLAN';
    const largeEvidence =
      '=== CHART A (PRIMARY PROFILE: Ananya) ===\n## D1 Natal\n' +
      'Detailed planetary evidence line for D1 natal placement.\n'.repeat(280) +
      `\n## T06 Temporal Windows\n${lateEvidenceMarker}\n`;
    const largeDraft =
      CLEAN_DRAFT +
      '\n\n' +
      'Additional grounded synthesis paragraph examining real-world career agency and constraints. '.repeat(220) +
      `\n\n${lateDraftMarker}`;

    assert.ok(largeEvidence.length > 14_000, `Expected evidence > 14000, got ${largeEvidence.length}`);
    assert.ok(largeDraft.length > 18_000, `Expected draft > 18000, got ${largeDraft.length}`);

    let capturedPrompt = '';
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: largeDraft,
      groundedEvidenceBrief: largeEvidence,
      deliverables: DEFAULT_DELIVERABLES,
      reportTitle: 'Career Clarity Dossier',
      astrologyMode: 'vedic',
      chartVersion: 'v2-p3-005',
      contextBudgetChars: 120_000,
      completeLlm: async (p) => {
        capturedPrompt = p.prompt;
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            reportSummaryCapsule: CLEAN_CAPSULE,
          }),
          totalTokens: 500,
        };
      },
    });

    assert.ok(capturedPrompt.includes(lateEvidenceMarker), 'Evidence past 14,000 chars must NOT be sliced');
    assert.ok(capturedPrompt.includes(lateDraftMarker), 'Draft past 18,000 chars must NOT be sliced');
    assert.equal(res.traceStages.length, 1);
    assert.equal(res.overflowLogs[0].overflowed, false);
    assert.equal(res.overflowLogs[0].totalChunks, 1);
  });

  // 4b. Over budget with multi_pass_section_preserving -> chunks keep Chart A/B headers, adjudicator receives findings, and cannot silently discard contradictions or missing deliverables
  await test('4b. Over-budget evidence partitions by section, preserving Chart A/B headers and preventing silent adjudication discard', async () => {
    const lateMarker = 'CHART_B_LATE_MARKER_T08_PRECISION';
    const chartEvidence = [
      '=== CHART A (PRIMARY PROFILE: Ananya) ===',
      '## D1 Lagna & Houses (Chart A)',
      'Chart A D1 structured evidence line for natal analysis.\n'.repeat(60),
      '## D9 Navamsa (Chart A)',
      'Chart A D9 divisional evidence line for commitment analysis.\n'.repeat(60),
      '=== CHART B (PARTNER PROFILE: Rohan) ===',
      '## D1 Lagna & Houses (Chart B)',
      'Chart B D1 structured evidence line for partner analysis.\n'.repeat(60),
      '## T08 Temporal Window (Chart B)',
      `${lateMarker}\n` + 'Chart B T08 temporal convergence line.\n'.repeat(30),
    ].join('\n\n');

    // Part 1: Chunk findings reach adjudicate_global; resolved non-contradicted partition findings pass cleanly
    const chunkPrompts: string[] = [];
    let adjudicationPromptSeen = '';
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: chartEvidence,
      deliverables: DEFAULT_DELIVERABLES,
      reportTitle: 'Synastry Relationship Audit',
      astrologyMode: 'vedic',
      chartVersion: 'A:v2|B:v2',
      contextBudgetChars: 7_500,
      overflowStrategy: 'multi_pass_section_preserving',
      completeLlm: async (p) => {
        if (p.stage?.startsWith('verify_initial_chunk_')) {
          chunkPrompts.push(p.prompt);
          const idx = p.chunkIndex || 1;
          return {
            text: JSON.stringify({
              passed: idx !== 1 && idx !== 2,
              defectsFound:
                idx === 1
                  ? [{ code: 'factual_grounding', severity: 'major', message: 'Defect discovered in chunk 1.' }]
                  : idx === 2
                    ? [{ code: 'coverage_gap', severity: 'minor', message: 'Minor note discovered in chunk 2.' }]
                    : [],
              correctiveInstructions: idx === 1 ? 'Fix chunk 1 defect.' : '',
            }),
            totalTokens: 120,
          };
        }
        if (p.purpose === 'adjudicate') {
          adjudicationPromptSeen = p.prompt;
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              reportSummaryCapsule: CLEAN_CAPSULE,
            }),
            totalTokens: 140,
          };
        }
        if (p.purpose === 'autocorrect') {
          return { text: CLEAN_DRAFT, totalTokens: 200 };
        }
        return {
          text: JSON.stringify({
            passed: true,
            defectsFound: [],
            reportSummaryCapsule: CLEAN_CAPSULE,
          }),
          totalTokens: 120,
        };
      },
    });

    assert.ok(chunkPrompts.length >= 2, `Expected >=2 chunks, got ${chunkPrompts.length}`);
    for (const cp of chunkPrompts) {
      assert.ok(cp.includes('=== CHART A (PRIMARY PROFILE: Ananya) ==='), 'Every chunk must preserve Chart A banner');
      assert.ok(cp.includes('=== CHART B (PARTNER PROFILE: Rohan) ==='), 'Every chunk must preserve Chart B banner');
      assert.ok(cp.includes('Career Trajectory'), 'Every chunk must preserve complete draft');
    }
    assert.ok(
      chunkPrompts.some((cp) => cp.includes(lateMarker)),
      'Late Chart B evidence marker must be present in a verification chunk'
    );
    assert.ok(res.overflowLogs[0].overflowed, 'Overflow log must record overflowed=true');
    assert.equal(res.overflowLogs[0].totalChunks, chunkPrompts.length);
    assert.ok(adjudicationPromptSeen.includes('chunk 1'), 'Global adjudicator must receive chunk 1 finding');
    assert.ok(adjudicationPromptSeen.includes('chunk 2'), 'Global adjudicator must receive chunk 2 finding');

    // Part 2: Global adjudicator (initial & post-correction) CANNOT silently discard a genuine material contradiction
    let contradictionAdjudicated = false;
    let contradictionPostAdjudicated = false;
    let contradictionErr: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: chartEvidence,
        deliverables: DEFAULT_DELIVERABLES,
        reportTitle: 'Synastry Relationship Audit',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        contextBudgetChars: 7_500,
        overflowStrategy: 'multi_pass_section_preserving',
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          if (p.stage?.includes('_chunk_')) {
            const idx = p.chunkIndex || 1;
            return {
              text: JSON.stringify({
                passed: idx !== 1,
                defectsFound: [],
                claimAttributions:
                  idx === 1
                    ? [{ claim: 'Chart A D9 lordship placement contradicts D1 evidence', status: 'contradicted', evidenceSection: 'Chart A D9', rationale: 'Direct contradiction' }]
                    : [{ claim: 'Chart A D9 lordship placement contradicts D1 evidence', status: 'confirmed', evidenceSection: 'Chart B', rationale: 'Cannot erase contradiction' }],
              }),
              totalTokens: 100,
            };
          }
          if (p.stage?.startsWith('autocorrect_pass_')) {
            return { text: CLEAN_DRAFT, totalTokens: 100 };
          }
          if (p.stage === 'adjudicate_global') {
            contradictionAdjudicated = true;
          }
          if (p.stage === 'adjudicate_post_correction') {
            contradictionPostAdjudicated = true;
          }
          // Intentionally misleading adjudicator attempt to approve despite contradiction
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              reportSummaryCapsule: CLEAN_CAPSULE,
            }),
            totalTokens: 100,
          };
        },
      });
    } catch (err) {
      contradictionErr = err;
    }
    assert.ok(contradictionAdjudicated, 'Part 2 must actually invoke adjudicate_global');
    assert.ok(contradictionPostAdjudicated, 'Part 2 must actually invoke adjudicate_post_correction');
    assert.ok(contradictionErr instanceof VerificationPipelineError, 'Genuine contradiction must fail publication');
    assert.equal(contradictionErr.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
    assert.ok(
      contradictionErr.details.remainingDefects.some((d) => /contradiction/i.test(d.message)),
      'Forced contradiction blocker must remain in remainingDefects'
    );

    // Part 3: Global adjudicator (initial & post-correction) CANNOT silently discard a genuinely missing required deliverable
    let missingDelivAdjudicated = false;
    let missingDelivErr: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: '# Brief Note\n\nGeneral reflection without the required sections.',
        groundedEvidenceBrief: chartEvidence,
        deliverables: DEFAULT_DELIVERABLES,
        reportTitle: 'Synastry Relationship Audit',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        contextBudgetChars: 7_500,
        overflowStrategy: 'multi_pass_section_preserving',
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          if (p.stage?.startsWith('autocorrect_pass_')) {
            return { text: '# Brief Note\n\nStill missing all required sections.', totalTokens: 100 };
          }
          if (p.stage === 'adjudicate_global') {
            missingDelivAdjudicated = true;
          }
          return {
            text: JSON.stringify({
              passed: true,
              defectsFound: [],
              reportSummaryCapsule: CLEAN_CAPSULE,
            }),
            totalTokens: 100,
          };
        },
      });
    } catch (err) {
      missingDelivErr = err;
    }
    assert.ok(missingDelivAdjudicated, 'Part 3 must actually invoke adjudicate_global');
    assert.ok(missingDelivErr instanceof VerificationPipelineError, 'Missing required deliverable must fail publication even if adjudicator returns passed: true');
    assert.equal(missingDelivErr.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
    assert.ok(
      missingDelivErr.details.remainingDefects.some((d) => d.code === 'missing_deliverable'),
      'Deterministic missing_deliverable blocker must remain in remainingDefects'
    );
  });

  // 4c. Over budget with fail_overflow -> throws VERIFIER_CONTEXT_OVERFLOW
  await test('4c. Over-budget evidence with fail_overflow throws VERIFIER_CONTEXT_OVERFLOW', async () => {
    const bigEvidence = 'Evidence line for overflow test.\n'.repeat(300);
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: bigEvidence,
        deliverables: DEFAULT_DELIVERABLES,
        reportTitle: 'Career Clarity Dossier',
        astrologyMode: 'vedic',
        chartVersion: 'v2-p3-006',
        contextBudgetChars: 4_500,
        overflowStrategy: 'fail_overflow',
        completeLlm: async () => {
          throw new Error('Should not call LLM on fail_overflow');
        },
      });
    } catch (err) {
      caught = err;
    }

    assert.ok(caught instanceof VerificationPipelineError);
    assert.equal(caught.code, 'VERIFIER_CONTEXT_OVERFLOW');
    assert.equal(caught.details.overflowLogs[0].overflowed, true);
    assert.equal(caught.details.overflowLogs[0].strategy, 'fail_overflow');
  });

  // 5a. Complete processReportOrderWithDeps trace capture + secret redaction WITHOUT truncation
  await test('5a. Worker captures complete un-truncated ReportOrderTrace with operational secrets redacted', async () => {
    const prevKey = process.env.OPENROUTER_API_KEY;
    const fakeSecret = 'sk-or-v1-testsecretkey9988776655443322';
    process.env.OPENROUTER_API_KEY = fakeSecret;

    try {
      const profileA = makeMinimalProfile('prof_a', 'Ananya Rao');
      const profileB = makeMinimalProfile('prof_b', 'Rohan Mehta');
      const hugeNatalMarker = 'UNTRUNCATED_NATAL_EVIDENCE_END_MARKER_24000';
      const hugeNatal =
        '# Micro CI Natal Evidence\n' +
        'Planetary dignity and Ashtakavarga detail line.\n'.repeat(420) +
        `\n${hugeNatalMarker}`;
      assert.ok(hugeNatal.length > 20_000);

      const savedTraces: ReportOrderTrace[] = [];
      const orderUpdates: Array<Record<string, unknown>> = [];
      const refunds: number[] = [];

      const order: ReportOrderRecord = {
        id: 'ord_trace_full',
        user_id: 'user_p3',
        profile_id: 'prof_a',
        partner_profile_id: 'prof_b',
        report_catalog_id: 'cat_synastry',
        astrology_mode: 'vedic',
        user_questions: `Evaluate compatibility with Bearer eyFakeTokenValue12345 and ${fakeSecret}`,
        credits_charged: 8000,
        status: 'queued',
      };

      const catalog: ReportCatalogRecord = {
        id: 'cat_synastry',
        slug: 'synastry-deep',
        name: 'Synastry Deep Investigation',
        category: 'Relationships',
        price_credits: 8000,
        is_active: true,
        customer_question: 'How do our charts interact over the next two years?',
        deliverables_json: DEFAULT_DELIVERABLES,
        ci_config_json: {
          sheetMode: 'domain',
          domain: 'relationships',
          includeTemporal: true,
          executionStrategy: 'unified',
          specialistModifiers: ['aci_spec_rel'],
          reportPromptSlugs: ['report_synastry_extra'],
        },
      };

      const toolkitRepo = createInMemoryToolkitRepository([]);
      const adapter: ReportWorkerPersistenceAdapter = {
        isLlmConfigured: async () => true,
        getOrder: async () => order,
        getProfile: async (id) => (id === 'prof_b' ? profileB : profileA),
        getCatalogItem: async () => catalog,
        getUser: async () => ({ id: 'user_p3', email: 'ananya@example.com', full_name: 'Ananya Rao' }),
        updateOrder: async (_id, fields) => {
          orderUpdates.push(fields);
        },
        refundCredits: async ({ amount }) => {
          refunds.push(amount);
        },
        getToolkitRepository: () => toolkitRepo,
        loadReportMarkdownSheet: async () => ({
          mode: 'domain',
          domain: 'relationships',
          markdown: hugeNatal,
          natalMarkdown: hugeNatal,
          temporalMarkdown: '## Temporal T06\nJupiter-Venus window.',
          bundleHash: 'bundle_hash_abc',
          bundleVersion: 'bundle_v2',
          includesTemporal: true,
        }),
        getGlobalSettings: async () => ({
          ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
          verification_mode: 'full_llm_verify_autocorrect',
          trace_retention_days: 90,
        }),
        resolveMasterPrompt: async (slug) => {
          if (!slug) return makeFoundPrompt('none', '');
          return makeFoundPrompt(slug, `VERBATIM_PROMPT_BODY_FOR_${slug}_FULL_TEXT`);
        },
        getTransitsText: async () => 'Daily Gochar Transit Summary',
        getRuntimeConfig: async () => ({ consultationModel: 'test/main-model', reportPassMaxTokens: 4096 }),
        resolveRecipe: async () => null,
        resolvePromptBodies: async (slugs) => {
          const out: Record<string, string> = {};
          for (const s of slugs) out[s] = `VERBATIM_REPORT_ONLY_MODIFIER_${s}`;
          return out;
        },
        completeLlmPass: async () => 'unused',
        completeLlmPassWithUsage: async ({ purpose }) => {
          if (purpose === 'verify') {
            return {
              text: JSON.stringify({
                passed: true,
                defectsFound: [],
                reportSummaryCapsule: CLEAN_CAPSULE,
              }),
              model: 'test/verifier-override',
              durationMs: 55,
              promptTokens: 400,
              completionTokens: 120,
              totalTokens: 520,
              costUsd: 0.0025,
            };
          }
          return {
            text: CLEAN_DRAFT,
            model: 'test/main-model',
            durationMs: 140,
            promptTokens: 900,
            completionTokens: 300,
            totalTokens: 1200,
            costUsd: 0.006,
          };
        },
        generateFollowups: async () => ['Explore Jupiter-Venus timing window'],
        buildAndUploadPdf: async () => {},
        scheduleBackgroundTask: () => {},
        createReportFollowupConversation: async () => 'convo_p3_1',
        sendReadyEmail: async () => {},
        saveOrderTrace: async (trace) => {
          savedTraces.push(trace);
        },
      };

      const runRes = await processReportOrderWithDeps('ord_trace_full', adapter);
      assert.equal(runRes.ok, true);
      assert.equal(refunds.length, 0);
      assert.ok(savedTraces.length >= 1, 'At least one trace snapshot must be saved');
      const finalTraces = savedTraces.filter((t) => t.isFinal === true);
      assert.equal(finalTraces.length, 1, 'Exactly one terminal final trace (isFinal=true) must be persisted');
      const intermediateTraces = savedTraces.slice(0, -1);
      for (const it of intermediateTraces) {
        assert.equal(it.isFinal, false, 'Incremental live traces must remain non-final');
        assert.notEqual(it.finalStatus, 'completed', 'Intermediate trace must not mark completed prematurely');
        const itSerialized = JSON.stringify(it);
        assert.ok(!itSerialized.includes(fakeSecret), 'Intermediate live traces must redact OPENROUTER_API_KEY');
        assert.ok(!itSerialized.includes('eyFakeTokenValue12345'), 'Intermediate live traces must redact Bearer token');
      }

      const trace = savedTraces[savedTraces.length - 1];
      assert.equal(trace.isFinal, true, 'Last saved trace must be the terminal final trace');
      assert.equal(trace.schemaVersion, 'ic_order_trace.1.0');
      assert.equal(trace.finalStatus, 'completed');
      assert.ok(typeof trace.consultationRef === 'string' && trace.consultationRef.startsWith('CC-'), 'Final trace must propagate consultationRef');
      assert.equal(trace.profileSnapshots.chartA.name, 'Ananya Rao');
      assert.equal(trace.profileSnapshots.chartB?.name, 'Rohan Mehta');
      assert.ok(trace.evidencePayload.combinedMarkdown.includes(hugeNatalMarker), 'Evidence must NOT be truncated in trace');
      assert.ok(
        trace.promptAssembly.assembledSystemPrompt.includes(
          `VERBATIM_PROMPT_BODY_FOR_${DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.master_prompt_slug}_FULL_TEXT`
        ),
        'Assembled system prompt must include verbatim master prompt body'
      );
      assert.ok(
        trace.promptAssembly.components.some((c) => c.body.includes('VERBATIM_PROMPT_BODY_FOR_aci_general_FULL_TEXT')),
        'Prompt components must carry verbatim bodies'
      );
      assert.equal(trace.promptAssembly.reportOnlyModifiers.length, 1);
      assert.equal(trace.promptAssembly.reportOnlyModifiers[0].body, 'VERBATIM_REPORT_ONLY_MODIFIER_report_synastry_extra');
      assert.equal(trace.stages.length, 2);
      assert.equal(trace.stages[0].stage, 'primary_pass_1');
      assert.equal(trace.stages[1].stage, 'verify_initial');
      assert.equal(trace.metrics.totalTokens, 1720);
      assert.equal(trace.metrics.costUsd, 0.0085);

      const serialized = JSON.stringify(trace);
      assert.ok(!serialized.includes(fakeSecret), 'OPENROUTER_API_KEY must be redacted');
      assert.ok(!serialized.includes('eyFakeTokenValue12345'), 'Bearer token must be redacted');
      assert.ok(serialized.includes('[REDACTED_KEY]') || serialized.includes('[REDACTED_OPENROUTER_API_KEY]'));
      assert.ok(serialized.includes('Bearer [REDACTED]'));

      const retentionMs = Date.parse(trace.retentionExpiresAt) - Date.parse(trace.capturedAt);
      const retentionDays = retentionMs / 86_400_000;
      assert.ok(retentionDays > 89 && retentionDays < 91, `Expected ~90d retention, got ${retentionDays}`);
      assert.ok(orderUpdates.some((u) => u.status === 'completed'));
    } finally {
      if (prevKey === undefined) delete process.env.OPENROUTER_API_KEY;
      else process.env.OPENROUTER_API_KEY = prevKey;
    }
  });

  // 5b. Worker failure during verification triggers refund AND persists failed trace
  await test('5b. Worker verifier exhaustion refunds credits and persists failed trace', async () => {
    const profileA = makeMinimalProfile('prof_a', 'Ananya Rao');
    const savedTraces: ReportOrderTrace[] = [];
    const refunds: number[] = [];

    const adapter: ReportWorkerPersistenceAdapter = {
      isLlmConfigured: async () => true,
      getOrder: async () => ({
        id: 'ord_trace_fail',
        user_id: 'user_p3',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_career',
        astrology_mode: 'vedic',
        credits_charged: 5000,
        status: 'queued',
      }),
      getProfile: async () => profileA,
      getCatalogItem: async () => ({
        id: 'cat_career',
        name: 'Career Audit',
        category: 'Career',
        price_credits: 5000,
        is_active: true,
        deliverables_json: DEFAULT_DELIVERABLES,
      }),
      getUser: async () => ({ id: 'user_p3', email: 'ananya@example.com' }),
      updateOrder: async () => {},
      refundCredits: async ({ amount }) => {
        refunds.push(amount);
      },
      getToolkitRepository: () => createInMemoryToolkitRepository([]),
      getGlobalSettings: async () => ({
        ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
        verification_mode: 'full_llm_verify_autocorrect',
        max_verifier_retries: 1,
      }),
      resolveMasterPrompt: async (slug) => makeFoundPrompt(slug || 'default', 'body'),
      getTransitsText: async () => '',
      getRuntimeConfig: async () => ({ consultationModel: 'test/main', reportPassMaxTokens: 2048 }),
      resolveRecipe: async () => null,
      resolvePromptBodies: async () => ({}),
      completeLlmPass: async () => 'unused',
      completeLlmPassWithUsage: async ({ purpose }) => {
        if (purpose === 'verify') {
          throw new Error('Upstream verifier 503');
        }
        return { text: CLEAN_DRAFT, totalTokens: 500, costUsd: 0.003 };
      },
      generateFollowups: async () => [],
      buildAndUploadPdf: async () => {},
      createReportFollowupConversation: async () => null,
      sendReadyEmail: async () => {},
      saveOrderTrace: async (t) => {
        savedTraces.push(t);
      },
    };

    const runRes = await processReportOrderWithDeps('ord_trace_fail', adapter);
    assert.equal(runRes.ok, false);
    assert.equal(runRes.errorCode, 'VERIFIER_EXECUTION_FAILED');
    assert.deepEqual(refunds, [5000], 'Credits must be refunded when verification fails');
    assert.ok(savedTraces.length >= 1, 'Failed trace must be persisted');
    const finalFailTraces = savedTraces.filter((t) => t.isFinal === true);
    assert.equal(finalFailTraces.length, 1, 'Exactly one terminal failed trace (isFinal=true) must be persisted');
    for (const it of savedTraces.slice(0, -1)) {
      assert.equal(it.isFinal, false, 'Incremental live traces must remain non-final');
    }
    const finalFailTrace = savedTraces[savedTraces.length - 1];
    assert.equal(finalFailTrace.isFinal, true, 'Last saved trace must be the terminal failed trace');
    assert.equal(finalFailTrace.finalStatus, 'failed');
    assert.equal(finalFailTrace.errorCode, 'VERIFIER_EXECUTION_FAILED');
    assert.ok(typeof finalFailTrace.consultationRef === 'string' && finalFailTrace.consultationRef.startsWith('CC-'), 'Failed trace must propagate consultationRef');
    assert.equal(finalFailTrace.stages.length, 3, '1 primary pass + 2 failed verify attempts');
  });

  // 6. Customer-facing isolation & Admin route hardening checks
  await test('6. reports.ts never exposes report_order_traces; adminInstantClarity.ts protects trace & download behind requireAdmin', async () => {
    const reportsSrc = fs.readFileSync(path.resolve('server/routes/reports.ts'), 'utf8');
    assert.ok(!reportsSrc.includes('report_order_traces'), 'Customer-facing reports.ts must never access report_order_traces');

    const adminSrc = fs.readFileSync(path.resolve('server/routes/adminInstantClarity.ts'), 'utf8');
    assert.ok(adminSrc.includes('router.use(requireAuth, requireAdmin)'), 'adminInstantClarity must enforce requireAuth + requireAdmin');
    assert.ok(adminSrc.includes("router.get('/orders/:id/trace'"), 'Missing GET /orders/:id/trace');
    assert.ok(adminSrc.includes("router.get('/orders/:id/trace/download'"), 'Missing GET /orders/:id/trace/download');
    assert.ok(adminSrc.includes('Content-Disposition'), 'Download endpoint must set Content-Disposition attachment header');
    assert.ok(adminSrc.includes('scrubReportOrderTraceSecrets'), 'Admin trace endpoints must scrub operational secrets');

    // Direct secret scrubbing unit check (no truncation on >20k string)
    const longValue = 'X'.repeat(21_000) + ' Authorization: Bearer abc.def.ghi sk-or-v1-secret1234567890';
    const scrubbed = scrubReportOrderTraceSecrets({ body: longValue, authorization: 'secret' });
    assert.equal(scrubbed.authorization, '[REDACTED]');
    assert.ok(scrubbed.body.length > 21_000, 'Secret scrubbing must never truncate long payloads');
    assert.ok(!scrubbed.body.includes('abc.def.ghi'));
    assert.ok(!scrubbed.body.includes('sk-or-v1-secret1234567890'));
  });

  console.log(`\nPhase 3 verification complete: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
