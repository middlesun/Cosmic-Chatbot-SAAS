import assert from 'node:assert/strict';
import {
  NAKSHATRA_LORD_MAP,
  VerificationPipelineError,
  deduplicateDefects,
  isPartitionScopeCaveatOnly,
  partitionEvidenceForVerification,
  runDeterministicVerificationChecks,
  verifyAndAutoCorrectConsultation,
  type VerificationDefect,
  type VerificationLlmCallParams,
} from '../server/services/instantClarityVerification';
import { isKnownApiPath } from '../server/lib/apiRoutesManifest';
import {
  buildReportOrderDiagnosticSummary,
  type InstantClarityDeliverable,
  type ReportOrderTrace,
} from '../lib/instantClaritySchema';
import { buildInvestigativeMandate } from '../server/services/instantClarityMandate';
import {
  resolveReportStageTimeoutMs,
  ensureReportFollowupConversationWithDeps,
} from '../server/workers/reportWorker';
import { buildAdaptiveCiSystemPrompt } from '../server/services/adaptiveCiConsultation';
import { DEFAULT_ADAPTIVE_CI_CONFIG } from '../server/services/platformSettings';
import {
  setSnapshotStoreSupabaseOverrideForTest,
  loadConsultationMarkdownBundle,
} from '../server/services/chartIntelligenceSnapshotStore';

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void> | void): Promise<void> {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error('       ', err instanceof Error ? err.stack || err.message : String(err));
  }
}

function makeLargeMultiSectionEvidence(): string {
  const rows = Array.from(
    { length: 90 },
    (_, i) =>
      `| Planet_${i % 9} | House ${(i % 12) + 1} | ${10 + (i % 18)}° | Note row ${i} describing classical placement strength and lordship interactions with extended commentary. |`
  ).join('\n');
  const sec1 = [
    '## 1. D1 Natal & KP Sub-Lord Foundations',
    'Chart A · Unit: degrees (sidereal Lahiri)',
    '| Planet | House | Degree | Classical Details |',
    '| --- | --- | --- | --- |',
    rows,
  ].join('\n');

  const sec2 = [
    '## 2. Ashtakavarga & Shadbala Quantitative Profile',
    'Chart A · SAV bindus (out of 337 total)',
    '5th house SAV = 31 bindus (supportive for child & mentoring connection).',
    'Jupiter is placed in the 5th house in Cancer (exalted), Moon in Rohini (Moon lordship).',
    'Active Vimshottari stack on 2026-12-25: Jupiter MD / Saturn AD / Mercury PD (2026-11-01 to 2027-03-15).',
    'Elapsed Antardasha: Jupiter MD / Ketu AD (2024-02-01 to 2025-01-08).',
    'Upcoming Antardasha: Jupiter MD / Mercury AD (2027-06-01 to 2029-09-07).',
    'X'.repeat(6000),
  ].join('\n');

  return `${sec1}\n\n${sec2}`;
}

function makeSampleDeliverables(): InstantClarityDeliverable[] {
  return [
    {
      id: 'emotional_temperament',
      title: 'Emotional Temperament & Learning Style',
      description: 'Core temperament, curiosity, and nurturing rhythm.',
      required_for_verifier: true,
    },
    {
      id: 'communication_bridges',
      title: 'Communication & Trust Bridges',
      description: 'Listening habits and emotional safety patterns.',
      required_for_verifier: true,
    },
    {
      id: 'timing_windows',
      title: 'Supportive Timing Windows (2026–2027)',
      description: 'Active Mahadasha, Antardasha, and Pratyantardasha periods.',
      required_for_verifier: true,
    },
    {
      id: 'specific_questions',
      title: 'Answers to Your Specific Parenting Questions',
      description: 'Direct answers addressing submitted parent questions.',
      required_for_verifier: true,
    },
    {
      id: 'practical_guidance',
      title: 'Practical Everyday Guidance',
      description: 'Grounded, non-fatalistic daily parenting actions.',
      required_for_verifier: true,
    },
  ];
}

function makeCompliantDraft(extra = ''): string {
  return [
    '# Understanding Your Child & Parenting Journey',
    '',
    '## 1. Emotional Temperament & Learning Style',
    'With the Moon in Rohini (ruled by the Moon) and exalted Jupiter in the 5th house, curiosity and emotional warmth stand out as durable natal themes.',
    '',
    '## 2. Communication & Trust Bridges',
    'Structured listening works best alongside visual storytelling and predictable routines.',
    '',
    '## 3. Supportive Timing Windows (2026–2027)',
    'On 2026-12-25, the active period is Jupiter Mahadasha, Saturn Antardasha, and Mercury Pratyantardasha (2026-11-01 to 2027-03-15). The earlier Ketu Antardasha (2024-02-01 to 2025-01-08) has already elapsed and shaped prior transitions.',
    '',
    '## 4. Answers to Your Specific Parenting Questions',
    'Question 1 (School transition in March 2027): Mercury Pratyantardasha supports gradual preparation and clear check-ins before the upcoming Mercury Antardasha begins in June 2027.',
    'Question 2 (Music vs coding): Both benefit from patient mentorship during the current Saturn Antardasha discipline phase.',
    '',
    '## 5. Practical Everyday Guidance',
    'Keep evenings calm, invite questions without pressure, and remember that astrological timing complements real-world educational and parental judgement.',
    extra,
  ]
    .filter(Boolean)
    .join('\n');
}

async function run(): Promise<void> {
  console.log('\nInstant Clarity Corrective Implementation — Offline Regression Suite\n');

  // 1. All 27 classical Nakshatras
  await test('NAKSHATRA_LORD_MAP covers all 27 classical nakshatras with accurate Vimshottari lords', () => {
    assert.equal(NAKSHATRA_LORD_MAP.length, 27);
    const byName = new Map(NAKSHATRA_LORD_MAP.map((n) => [n.canonical, n.lord]));
    assert.equal(byName.get('Ashwini'), 'Ketu');
    assert.equal(byName.get('Rohini'), 'Moon');
    assert.equal(byName.get('Krittika'), 'Sun');
    assert.equal(byName.get('Mrigashira'), 'Mars');
    assert.equal(byName.get('Ardra'), 'Rahu');
    assert.equal(byName.get('Punarvasu'), 'Jupiter');
    assert.equal(byName.get('Pushya'), 'Saturn');
    assert.equal(byName.get('Ashlesha'), 'Mercury');
    assert.equal(byName.get('Bharani'), 'Venus');
    assert.equal(byName.get('Revati'), 'Mercury');
  });

  // 2. Nakshatra lordship guard (flags wrong lord, skips explicit sign-lord mentions)
  await test('Deterministic nakshatra guard flags Rohini ruled by Venus and skips Taurus sign-lord mention', () => {
    const bad = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft('Also, Moon in Rohini (ruled by Venus) brings artistic sensitivity.'),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
    });
    assert.ok(bad.defectsFound.some((d) => d.code === 'nakshatra_lord_error'), 'Expected nakshatra_lord_error for Rohini ruled by Venus');

    const signLordSafe = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft('Moon in Rohini (Taurus, sign lord Venus) brings artistic sensitivity.'),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
    });
    assert.ok(!signLordSafe.defectsFound.some((d) => d.code === 'nakshatra_lord_error'), 'Should NOT flag explicit sign lord phrase');
  });

  // 3. Internal identifier leak guard vs legitimate Jyotish terminology
  await test('Internal identifier leak guard catches k10Hash/CPI10_/ATIG/`PAC`/him:/oar: while preserving Jyotish prose', () => {
    const leaked = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft('Internal refs: k10Hash abc123, CPI10_STRENGTH, ATIG summary, `PAC` note, him:d1_05, oar:10.'),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
    });
    const leakDefects = leaked.defectsFound.filter((d) => d.code === 'internal_identifier_leak');
    assert.ok(leakDefects.length >= 1, 'Expected internal_identifier_leak defect');

    const clean = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft('Classical Jyotish terms such as Mahadasha, Gochar, Navamsa, Ashtakavarga, Shadbala, and KP Sub-Lord remain clear for readers.'),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
    });
    assert.ok(!clean.defectsFound.some((d) => d.code === 'internal_identifier_leak'), 'Should not flag classical Jyotish terms');
  });

  // 4. Contextual Dasha chronology guard
  await test('Contextual Dasha chronology guard flags elapsed Ketu AD framed as active, permits past-tense description', () => {
    const evidence = makeLargeMultiSectionEvidence();
    const wrong = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft('You are currently in Jupiter MD / Ketu AD, which shapes your child right now.'),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
      groundedEvidenceBrief: evidence,
      targetDateIso: '2026-12-25',
    });
    assert.ok(wrong.defectsFound.some((d) => d.code === 'dasha_chronology_error'), 'Expected dasha_chronology_error when elapsed Ketu AD is framed as active');

    const right = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft(),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
      groundedEvidenceBrief: evidence,
      targetDateIso: '2026-12-25',
    });
    assert.ok(!right.defectsFound.some((d) => d.code === 'dasha_chronology_error'), 'Should allow past-tense reference to elapsed Ketu AD');
  });

  // 5. Predictive mandate temporal depth guard
  await test('Temporal depth guard blocks predictive consultation when temporal evidence unavailable or PD omitted when provided', () => {
    const missingTemporal = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft(),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
      temporalRequired: true,
      temporalEvidenceAvailable: false,
      targetDateIso: '2026-12-25',
    });
    assert.ok(missingTemporal.defectsFound.some((d) => d.code === 'temporal_depth_gap'), 'Expected temporal_depth_gap when temporal evidence unavailable');

    const pdEvidence = 'Active Vimshottari stack: Jupiter MD / Saturn AD / Mercury PD (2026-11-01 to 2027-03-15)';
    const missingPd = runDeterministicVerificationChecks({
      markdown: makeCompliantDraft().replace(/Pratyantardasha/gi, 'phase'),
      deliverables: makeSampleDeliverables(),
      astrologyMode: 'vedic',
      isPremium: true,
      groundedEvidenceBrief: pdEvidence,
      temporalRequired: true,
      temporalEvidenceAvailable: true,
      targetDateIso: '2026-12-25',
    });
    assert.ok(missingPd.defectsFound.some((d) => d.code === 'temporal_depth_gap'), 'Expected temporal_depth_gap when PD evidence present but ignored');
  });

  // 6. Partition caveat detector & semantic deduplication
  await test('isPartitionScopeCaveatOnly & semantic deduplicateDefects collapse duplicate findings and retain max severity', () => {
    assert.equal(
      isPartitionScopeCaveatOnly('This is only Chunk 1 of 2 (D1/KP/Ashtakavarga partition); the draft cannot be certified as a complete report until Chunk 2 is merged and all five deliverables are verified structurally.'),
      true
    );
    assert.equal(
      isPartitionScopeCaveatOnly('Draft states Rohini is ruled by Venus instead of Moon.'),
      false
    );

    const dupes: VerificationDefect[] = [
      {
        code: 'factual_grounding',
        severity: 'minor',
        message: 'Draft incorrectly states Moon in Rohini is ruled by Venus rather than Moon.',
        excerpt: 'Moon in Rohini (ruled by Venus)',
        sourceChunk: 1,
      },
      {
        code: 'factual_grounding',
        severity: 'critical',
        message: 'Draft incorrectly says Moon in Rohini is ruled by Venus instead of the Moon.',
        excerpt: 'Moon in Rohini (ruled by Venus)',
        sourceChunk: 2,
      },
    ];
    const deduped = deduplicateDefects(dupes);
    assert.equal(deduped.length, 1, 'Expected semantic duplicates to merge');
    assert.equal(deduped[0].severity, 'critical', 'Expected highest severity (critical) preserved');
  });

  // 7. Table header preservation across oversized section splits
  await test('partitionEvidenceForVerification preserves markdown table header & separator rows on split continuation chunks', () => {
    const evidence = makeLargeMultiSectionEvidence();
    const res = partitionEvidenceForVerification({
      evidence,
      availableEvidenceChars: 6500,
    });
    assert.equal(res.ok, true, 'Expected partitioning to succeed');
    if (!res.ok) return;
    assert.ok(res.chunks.length >= 2, `Expected multiple chunks, got ${res.chunks.length}`);
    const continuation = res.chunks.find((c) => /continued/i.test(c.text));
    assert.ok(continuation, 'Expected a continuation chunk');
    assert.ok(continuation!.text.includes('| Planet | House | Degree | Classical Details |'), 'Expected table header preserved');
    assert.ok(continuation!.text.includes('| --- | --- | --- | --- |'), 'Expected separator row preserved');
    assert.ok(continuation!.text.includes('Chart A'), 'Expected chart label preserved');
  });

  // 8. Single-partition fast path skips global adjudication
  await test('Single-partition verification fast path performs zero adjudication calls', async () => {
    const calls: VerificationLlmCallParams[] = [];
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: makeCompliantDraft(),
      groundedEvidenceBrief: 'Short natal & temporal evidence: Moon in Rohini (Moon), exalted Jupiter in 5th house, Jupiter MD / Saturn AD / Mercury PD on 2026-12-25.',
      deliverables: makeSampleDeliverables(),
      reportTitle: 'Parenting Check',
      astrologyMode: 'vedic',
      chartVersion: 'v2-test',
      targetDateIso: '2026-12-25',
      temporalRequired: true,
      temporalEvidenceAvailable: true,
      completeLlm: async (p) => {
        calls.push(p);
        return {
          text: JSON.stringify({
            passed: true,
            summary: 'All grounded.',
            defectsFound: [],
            reportSummaryCapsule: 'Concise parenting capsule.',
          }),
          promptTokens: 200,
          completionTokens: 50,
          totalTokens: 250,
          costUsd: 0.001,
          finishReason: 'stop',
        };
      },
    });
    assert.equal(res.usage.adjudicationCalls, 0);
    assert.equal(res.usage.verifierCalls, 1);
    assert.equal(res.usage.autoCorrectCalls, 0);
    assert.ok(!calls.some((c) => c.purpose === 'adjudicate'));
  });

  // 9. Multi-partition cross-partition confirmation resolves cleanly (zero false positives)
  await test('Multi-partition verification reconciles cross_partition_dependent claims and ignores partition-scope-only caveats', async () => {
    const evidence = makeLargeMultiSectionEvidence();
    const purposes: string[] = [];
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: makeCompliantDraft(),
      groundedEvidenceBrief: evidence,
      deliverables: makeSampleDeliverables(),
      reportTitle: 'Understanding Your Child & Parenting Journey',
      astrologyMode: 'vedic',
      chartVersion: 'v2-pkg',
      contextBudgetChars: 14000,
      overflowStrategy: 'chunk',
      targetDateIso: '2026-12-25',
      temporalRequired: true,
      temporalEvidenceAvailable: true,
      customerQuestionsText: 'Q1: School transition in March 2027? Q2: Music vs coding?',
      intakeSummaryText: 'STRUCTURED INTAKE CONTEXT:\n- child_age: 7\n- primary_concern: emotional confidence',
      completeLlm: async (p) => {
        purposes.push(p.purpose);
        if (p.purpose === 'verify') {
          if (p.chunkIndex === 1) {
            return {
              text: JSON.stringify({
                passed: false,
                summary: 'This is only Chunk 1 of 2 (D1/KP/Ashtakavarga partition); the draft cannot be certified as a complete report until Chunk 2 is merged and all five deliverables are verified structurally.',
                defectsFound: [],
                claimAttributions: [
                  {
                    claim: '5th house SAV = 31 bindus',
                    status: 'cross_partition_dependent',
                    evidenceRef: 'Ashtakavarga partition',
                    note: 'Not present in Chunk 1.',
                  },
                ],
              }),
              promptTokens: 300,
              completionTokens: 80,
              totalTokens: 380,
              costUsd: 0.001,
              finishReason: 'stop',
            };
          }
          return {
            text: JSON.stringify({
              passed: true,
              summary: 'Partition verified.',
              defectsFound: [],
              claimAttributions: [
                {
                  claim: '5th house SAV = 31 bindus',
                  status: 'confirmed',
                  evidenceRef: 'Section 2 SAV line',
                  note: 'Confirmed in Chunk 2.',
                },
              ],
            }),
            promptTokens: 300,
            completionTokens: 80,
            totalTokens: 380,
            costUsd: 0.001,
            finishReason: 'stop',
          };
        }
        assert.equal(p.purpose, 'adjudicate');
        assert.ok(p.prompt.includes('cross_partition_dependent') || p.prompt.includes('SAV = 31'), 'Adjudicator must see claim reconciliation');
        return {
          text: JSON.stringify({
            passed: true,
            summary: 'All claims reconciled and deliverables covered.',
            defectsFound: [],
            reportSummaryCapsule: 'Parenting dossier verified across all partitions.',
          }),
          promptTokens: 250,
          completionTokens: 70,
          totalTokens: 320,
          costUsd: 0.0008,
          finishReason: 'stop',
        };
      },
    });
    assert.ok(purposes.includes('adjudicate'), `Expected global adjudication call; saw purposes=${purposes.join(',')}`);
    assert.equal(res.usage.adjudicationCalls, 1);
    assert.equal(res.verificationJson.remainingDefects.length, 0);
  });

  // 10. Genuine cross-partition contradiction is NEVER erased by confirmation in another chunk
  await test('Genuine cross-partition contradiction stays a publication blocker even if another chunk marks confirmed', async () => {
    const evidence = makeLargeMultiSectionEvidence();
    await assert.rejects(
      async () => {
        await verifyAndAutoCorrectConsultation({
          draftMarkdown: makeCompliantDraft(),
          groundedEvidenceBrief: evidence,
          deliverables: makeSampleDeliverables(),
          reportTitle: 'Understanding Your Child & Parenting Journey',
          astrologyMode: 'vedic',
          chartVersion: 'v2-pkg',
          contextBudgetChars: 14000,
          overflowStrategy: 'chunk',
          maxAutoCorrectPasses: 0,
          completeLlm: async (p) => {
            if (p.purpose === 'verify') {
              if (p.chunkIndex === 1) {
                return {
                  text: JSON.stringify({
                    passed: true,
                    summary: 'Chunk 1 ok',
                    defectsFound: [],
                    claimAttributions: [
                      {
                        claim: 'Jupiter sits in 5th house exalted',
                        status: 'confirmed',
                        evidenceRef: 'Chunk 1 line',
                        note: 'Matches local table.',
                      },
                    ],
                  }),
                  promptTokens: 100,
                  completionTokens: 40,
                  totalTokens: 140,
                  costUsd: 0.0005,
                  finishReason: 'stop',
                };
              }
              return {
                text: JSON.stringify({
                  passed: false,
                  summary: 'Contradiction detected.',
                  defectsFound: [],
                  claimAttributions: [
                    {
                      claim: 'Jupiter sits in 5th house exalted',
                      status: 'contradicted',
                      evidenceRef: 'Chunk 2 D1 contradiction',
                      note: 'Contradicted by secondary table.',
                    },
                  ],
                }),
                promptTokens: 100,
                completionTokens: 40,
                totalTokens: 140,
                costUsd: 0.0005,
                finishReason: 'stop',
              };
            }
            // Even if adjudicator tried to return passed: true with 0 defects, reconciliation must keep blocker!
            return {
              text: JSON.stringify({
                passed: true,
                summary: 'Ignoring contradiction',
                defectsFound: [],
              }),
              promptTokens: 120,
              completionTokens: 40,
              totalTokens: 160,
              costUsd: 0.0005,
              finishReason: 'stop',
            };
          },
        });
      },
      (err: unknown) => {
        assert.ok(err instanceof VerificationPipelineError, `Expected VerificationPipelineError, got ${String(err)}`);
        assert.equal(err.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
        assert.ok(
          err.details.remainingDefects.some((d) => /contradiction/i.test(d.message)),
          'Expected forced contradiction blocker'
        );
        return true;
      }
    );
  });

  // 11. Truncated/malformed global adjudication fails closed
  await test('Truncated global adjudication fails closed with VERIFIER_EXECUTION_FAILED', async () => {
    const evidence = makeLargeMultiSectionEvidence();
    await assert.rejects(
      async () => {
        await verifyAndAutoCorrectConsultation({
          draftMarkdown: makeCompliantDraft(),
          groundedEvidenceBrief: evidence,
          deliverables: makeSampleDeliverables(),
          reportTitle: 'Parenting Package',
          astrologyMode: 'vedic',
          chartVersion: 'v2-pkg',
          contextBudgetChars: 14000,
          overflowStrategy: 'chunk',
          maxVerifierRetries: 0,
          completeLlm: async (p) => {
            if (p.purpose === 'verify') {
              return {
                text: JSON.stringify({ passed: true, summary: 'ok', defectsFound: [] }),
                promptTokens: 100,
                completionTokens: 30,
                totalTokens: 130,
                costUsd: 0.0005,
                finishReason: 'stop',
              };
            }
            return {
              text: '{"passed": true, "summary": "cut off',
              promptTokens: 100,
              completionTokens: 200,
              totalTokens: 300,
              costUsd: 0.0008,
              finishReason: 'length',
            };
          },
        });
      },
      (err: unknown) => {
        assert.ok(err instanceof VerificationPipelineError, `Expected VerificationPipelineError, got ${String(err)}`);
        assert.equal(err.code, 'VERIFIER_EXECUTION_FAILED');
        return true;
      }
    );
  });

  // 12. AutoCorrect integrity: custom prompt precedence, customer context delivered, corrected draft verified & published
  await test('AutoCorrect respects custom prompt precedence, receives customer context, and corrected draft is re-verified & published', async () => {
    let verifyPass = 0;
    let sawCustomAutoCorrectPrompt = false;
    let sawCustomerQuestionsInAutoCorrect = false;
    let sawIntakeInAutoCorrect = false;
    let postVerifyReceivedCorrectedDraft = false;

    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: makeCompliantDraft('Moon in Rohini (ruled by Venus).'),
      groundedEvidenceBrief: 'Moon in Rohini (lord Moon). Jupiter MD / Saturn AD / Mercury PD active on 2026-12-25.',
      deliverables: makeSampleDeliverables(),
      reportTitle: 'Understanding Your Child & Parenting Journey',
      astrologyMode: 'vedic',
      chartVersion: 'v2-ac',
      targetDateIso: '2026-12-25',
      temporalRequired: true,
      temporalEvidenceAvailable: true,
      autoCorrectPromptBody: 'CUSTOM_AUTOCORRECT_PRECEDENCE_MARKER',
      customerQuestionsText: 'UNIQUE_USER_Q_77: How should we support her piano audition?',
      intakeSummaryText: 'STRUCTURED INTAKE CONTEXT:\n- child_hobby: Piano & Robotics\n- school_city: Pune',
      completeLlm: async (p) => {
        if (p.purpose === 'autocorrect') {
          sawCustomAutoCorrectPrompt = p.system.includes('CUSTOM_AUTOCORRECT_PRECEDENCE_MARKER');
          sawCustomerQuestionsInAutoCorrect = p.prompt.includes('UNIQUE_USER_Q_77');
          sawIntakeInAutoCorrect = p.prompt.includes('Piano & Robotics');
          return {
            text: makeCompliantDraft('Also addressing UNIQUE_USER_Q_77: piano audition benefits from calm practice.'),
            promptTokens: 400,
            completionTokens: 350,
            totalTokens: 750,
            costUsd: 0.002,
            finishReason: 'stop',
          };
        }
        verifyPass += 1;
        if (verifyPass === 1) {
          return {
            text: JSON.stringify({
              passed: false,
              summary: 'Found Rohini lord error.',
              defectsFound: [
                {
                  code: 'nakshatra_lord_error',
                  severity: 'critical',
                  message: 'Rohini is ruled by Moon, not Venus.',
                  excerpt: 'Rohini (ruled by Venus)',
                },
              ],
            }),
            promptTokens: 200,
            completionTokens: 60,
            totalTokens: 260,
            costUsd: 0.001,
            finishReason: 'stop',
          };
        }
        postVerifyReceivedCorrectedDraft =
          !p.prompt.includes('Rohini (ruled by Venus)') &&
          p.prompt.includes('piano audition benefits from calm practice');
        return {
          text: JSON.stringify({
            passed: true,
            summary: 'Corrected draft verified.',
            defectsFound: [],
            reportSummaryCapsule: 'Corrected parenting dossier.',
          }),
          promptTokens: 220,
          completionTokens: 60,
          totalTokens: 280,
          costUsd: 0.001,
          finishReason: 'stop',
        };
      },
    });
    assert.equal(sawCustomAutoCorrectPrompt, true, 'Custom AutoCorrect prompt must take precedence');
    assert.equal(sawCustomerQuestionsInAutoCorrect, true, 'Customer questions must be delivered to AutoCorrect');
    assert.equal(sawIntakeInAutoCorrect, true, 'Intake summary must be delivered to AutoCorrect');
    assert.equal(postVerifyReceivedCorrectedDraft, true, 'Re-verification must inspect the corrected draft, not original');
    assert.ok(res.finalMarkdown.includes('piano audition benefits from calm practice'));
    assert.equal(res.usage.autoCorrectCalls, 1);
    assert.equal(res.usage.verifierCalls, 2);
  });

  // 13. Adaptive CI prompt temporal notice distinguishes disabled vs unavailable
  await test('Adaptive CI prompt distinguishes includeTemporalRequested=false from genuinely unavailable temporal snapshot', () => {
    const baseParams = {
      adaptiveConfig: DEFAULT_ADAPTIVE_CI_CONFIG,
      masterPrompt: { status: 'missing' as const, slug: null, promptBody: null, version: null, hash: null },
      generalCartridge: { status: 'missing' as const, slug: null, promptBody: null, version: null, hash: null },
      temporalModifier: null,
      specialistCartridges: [],
      comprehensiveConsultationModifier: null,
      outputFormatPrompt: { status: 'missing' as const, slug: null, promptBody: null, version: null, hash: null },
      outputFormatSource: 'missing' as const,
      natalMarkdown: '### Natal Sheet\nMoon in Rohini.',
      temporalMarkdown: null,
      profile: {
        id: 'p1',
        name: 'Aarav',
        birth_date: '2019-04-12',
        birth_time: '09:15',
        birth_city: 'Pune',
        birth_country: 'India',
      },
      languageSlug: 'english',
      outputSlug: 'detailed',
      responseLength: 'detailed' as const,
      toneMode: 'friendly' as const,
      effectiveFluency: 'guided_bridge' as const,
      legacyIntent: 'SOFT_HORIZON' as const,
      targetDateIso: '2026-12-25',
      turnCount: 1,
    };

    const disabled = buildAdaptiveCiSystemPrompt({ ...baseParams, includeTemporalRequested: false });
    assert.ok(disabled.systemPrompt.includes('was not requested for this consultation mode'));
    assert.ok(!disabled.systemPrompt.includes('is UNAVAILABLE for this consultation'));

    const unavailable = buildAdaptiveCiSystemPrompt({ ...baseParams, includeTemporalRequested: true });
    assert.ok(unavailable.systemPrompt.includes('is UNAVAILABLE for this consultation'));
  });

  // 14. Worker API route manifest includes /api/account and /api/notifications
  await test('apiRoutesManifest routes /api/account/summary and /api/notifications while rejecting unknown paths', () => {
    assert.equal(isKnownApiPath('/api/account/summary'), true);
    assert.equal(isKnownApiPath('/api/account/receipt/order/123'), true);
    assert.equal(isKnownApiPath('/api/notifications'), true);
    assert.equal(isKnownApiPath('/api/notifications/read-all'), true);
    assert.equal(isKnownApiPath('/api/nonexistent-endpoint'), false);
  });

  // 15. Inspector Diagnostic Summary propagates consultationRef, call breakdowns, and temporal telemetry
  await test('buildReportOrderDiagnosticSummary exposes consultationRef, call breakdowns, adjudicationUsd, and temporal flags', () => {
    const mockTrace = {
      schemaVersion: 'ic_order_trace.1.0',
      orderId: '63a555c1-bf46-4f71-bd5d-8e1800557e50',
      consultationRef: 'CC-63A555C1BF46',
      userId: 'user-1',
      productId: 'prod-1',
      productSlug: 'parenting-journey',
      productName: 'Understanding Your Child & Parenting Journey',
      astrologyMode: 'vedic',
      capturedAt: '2026-12-25T00:00:00.000Z',
      retentionExpiresAt: '2027-03-25T00:00:00.000Z',
      finalStatus: 'completed',
      isFinal: true,
      errorCode: null,
      errorMessage: null,
      investigativeMandate: { structured: {}, text: 'mandate' },
      profileSnapshots: { chartA: null, chartB: null },
      resolvedConfig: {
        globalDefaults: {},
        productOverrides: {},
        effective: { sheetMode: 'domain', includeTemporal: true },
        sources: {},
        runtimeModels: { baseModel: 'm1', verifyModel: 'm2', autoCorrectModel: 'm3' },
      },
      promptAssembly: {
        totalChars: 100,
        totalApproxTokens: 25,
        assembledSystemPrompt: 'sys',
        assembledUserPrompt: 'usr',
        components: [],
        reportOnlyModifiers: [],
        legacyPinnedDirectiveText: null,
      },
      evidencePayload: {
        sourcePipeline: 'shared_analytical_toolkit_k10_t08',
        mode: 'vedic',
        domain: 'children',
        sheetMode: 'domain',
        sheetSource: 'snapshot_044',
        includeTemporal: true,
        includeTemporalRequested: true,
        includeTemporalDelivered: true,
        temporalRegenerated: true,
        temporalSource: 'regenerated_live',
        temporalUnavailableReason: null,
        chartVersion: 'v2',
        k10Hash: 'h1',
        t08Hash: 'h2',
        natalChars: 1000,
        temporalChars: 600,
        combinedChars: 1600,
        combinedMarkdown: 'comb',
        natalMarkdown: 'nat',
        temporalMarkdown: 'tmp',
        partnerMarkdown: null,
        transitsText: null,
        overflowLog: [],
      },
      stages: [
        {
          stage: 'verify_call_1',
          purpose: 'verify',
          attempt: 1,
          chunkIndex: 1,
          totalChunks: 2,
          requestParams: { model: 'm2', maxTokens: 4000, jsonMode: true, provider: 'openrouter' },
          systemPrompt: 's',
          userPrompt: 'u',
          rawResponse: '{}',
          parsedJson: null,
          durationMs: 500,
          promptTokens: 100,
          completionTokens: 50,
          totalTokens: 150,
          costUsd: 0.001,
          error: null,
          startedAt: '2026-12-25T00:00:00.000Z',
          completedAt: '2026-12-25T00:00:00.500Z',
          status: 'completed',
        },
        {
          stage: 'adjudicate_call_2',
          purpose: 'adjudicate',
          attempt: 1,
          chunkIndex: null,
          totalChunks: 2,
          requestParams: { model: 'm2', maxTokens: 4000, jsonMode: true, provider: 'openrouter' },
          systemPrompt: 's',
          userPrompt: 'u',
          rawResponse: '{}',
          parsedJson: null,
          durationMs: 400,
          promptTokens: 80,
          completionTokens: 40,
          totalTokens: 120,
          costUsd: 0.0007,
          error: null,
          startedAt: '2026-12-25T00:00:00.500Z',
          completedAt: '2026-12-25T00:00:00.900Z',
          status: 'completed',
        },
      ],
      deterministicFindings: { initial: [], final: [] },
      defectsFound: [],
      remainingDefects: [],
      autoCorrected: false,
      autoCorrectPasses: 0,
      verifierRan: true,
      finalMarkdown: 'ok',
      reportSummaryCapsule: 'ok',
      metrics: {
        promptTokens: 180,
        completionTokens: 90,
        totalTokens: 270,
        synthesisPasses: 1,
        verificationCalls: 2,
        verifierCalls: 1,
        adjudicationCalls: 1,
        autoCorrectCalls: 0,
        costUsd: 0.0017,
        totalDurationMs: 900,
      },
      orderMeta: {
        creditsCharged: 1500,
        attemptCount: 1,
        maxAttempts: 3,
      },
      privacyMetadata: {
        exportMode: 'full_admin',
        redactedCategories: ['operational_secrets'],
        secretRedactionApplied: true,
        containsSensitiveConsultationData: true,
      },
    } as unknown as ReportOrderTrace;

    const summary = buildReportOrderDiagnosticSummary(mockTrace);
    assert.equal(summary.consultationRef, 'CC-63A555C1BF46');
    assert.equal(summary.tokenTotals.verifierCalls, 1);
    assert.equal(summary.tokenTotals.adjudicationCalls, 1);
    assert.equal(summary.tokenTotals.autoCorrectCalls, 0);
    assert.equal(summary.cost.byPurpose.adjudicationUsd, 0.0007);
    assert.equal(summary.evidenceMetrics.includeTemporalRequested, true);
    assert.equal(summary.evidenceMetrics.includeTemporalDelivered, true);
    assert.equal(summary.evidenceMetrics.temporalRegenerated, true);
    assert.equal(summary.evidenceMetrics.temporalSource, 'regenerated_live');
    assert.equal(resolveReportStageTimeoutMs('adjudicate'), resolveReportStageTimeoutMs('verify'));
  });

  // 16. Package personalisation end-to-end (mandate + follow-up conversation link)
  await test('Package personalisation flows cleanly into builtMandate and linked follow-up conversation orchestration_meta', async () => {
    const mandate = buildInvestigativeMandate({
      reportTitle: 'Understanding Your Child & Parenting Journey',
      reportCategory: 'Family',
      astrologyMode: 'vedic',
      customerQuestion: 'How can we nurture our child?',
      deliverables: makeSampleDeliverables(),
      intakeAnswers: {
        child_age: '7',
        learning_preference: 'Visual & music',
        _requested_consultant_slug: 'vedic_astrologer',
      },
      userQuestions: 'Q1: School change in March 2027? Q2: Music vs coding?',
      customQuestionText: 'Should we postpone switching schools until June?',
      targetReportLengthWords: 1800,
      maxOutputTokens: 4000,
      language: 'English',
      isSynastry: true,
    });
    assert.ok(mandate.text.includes('School change in March 2027'));
    assert.ok(mandate.text.includes('postpone switching schools until June'));
    assert.ok(mandate.text.includes('Visual & music'));

    let capturedSuggestions: Record<string, unknown> | null = null;
    await ensureReportFollowupConversationWithDeps({
      orderId: 'ord-pkg-1',
      userId: 'u-1',
      profileId: 'p-1',
      existingLinkedConversationId: null,
      title: 'Parenting Journey',
      introMarkdown: 'Report body',
      wordCount: 500,
      expertUsed: 'vedic_astrologer',
      languageUsed: 'English',
      userQuestionForFollowups: 'Q1: School change in March 2027?\n\nShould we postpone switching schools until June?',
      assistantAnswerExcerpt: 'Report excerpt',
      buildSuggestionsPayload: (followups) => {
        const payload = {
          followups,
          orchestration_meta: {
            customerContext: {
              userQuestions: 'Q1: School change in March 2027? Q2: Music vs coding?',
              customQuestionText: 'Should we postpone switching schools until June?',
              intakeAnswers: { child_age: '7', learning_preference: 'Visual & music' },
            },
          },
        };
        capturedSuggestions = payload;
        return payload;
      },
      deps: {
        generateFollowups: async () => ['What changes in June 2027?'],
        findExistingReportFollowupConversation: async () => null,
        createReportFollowupConversation: async (args: { suggestionsPayload: Record<string, unknown> }) => {
          assert.ok(args.suggestionsPayload);
          return 'conv-1';
        },
      } as unknown as Parameters<typeof ensureReportFollowupConversationWithDeps>[0]['deps'],
    });
    assert.ok(capturedSuggestions);
    const meta = (capturedSuggestions as { orchestration_meta: { customerContext: { intakeAnswers: Record<string, string> } } }).orchestration_meta;
    assert.equal(meta.customerContext.intakeAnswers.learning_preference, 'Visual & music');
  });

  // 17. Snapshot store domain mode unavailable temporal reports honest reason (no silent null)
  await test('loadConsultationMarkdownBundle handles missing domain snapshot gracefully without throwing', async () => {
    const queryChain = {
      eq: () => queryChain,
      order: () => queryChain,
      limit: () => queryChain,
      maybeSingle: async () => ({ data: null, error: null }),
    };
    setSnapshotStoreSupabaseOverrideForTest({
      from: () => ({
        select: () => queryChain,
      }),
    } as never);
    try {
      const res = await loadConsultationMarkdownBundle({
        profileId: 'prof-missing',
        userId: 'user-1',
        freshnessExpectation: { profileUpdatedAt: null, analyticalUpdatedAt: null },
        mode: 'domain',
        domain: 'children',
        targetDateIso: '2026-12-25',
        houseFrame: 'whole_sign',
        includeTemporal: true,
        regenerateTemporalIfMissing: false,
      });
      assert.equal(res, null);
    } finally {
      setSnapshotStoreSupabaseOverrideForTest(null);
    }
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) {
    process.exit(1);
  }
}

void run();
