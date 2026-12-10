import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { enrichCompiledChart, type CompiledChartData } from '../server/services/chartCompiler';
import {
  buildNatalTruthDossierLayerA,
  compileNatalTruthDossierSafe,
  computeBirthSignature,
  computeBirthSignatureFromChart,
  verifyInsightsBundleGate2,
  verifyInsightsInvestigationGate1,
  type CompletionRunnerFn,
  type InsightsBundle,
  type InsightsInvestigation,
} from '../server/services/natalDossier';
import { SIGNS } from '../server/services/jyotishMath';
import {
  DEFAULT_BIRTH_CHART_CONVERSION_CONFIG,
  ENGINE_PROMPT_OVERRIDE_MAX_CHARS,
  getEnginePromptDefaultsBundle,
  sanitizeBirthChartConversionConfig,
} from '../server/services/platformSettings';
import { executeCoalescedDossierRecompute } from '../server/routes/profiles';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const FIXTURE_PATH = path.resolve(__dirname, 'fixtures', 'charts', 'chris-4-birth-chart_8e64429a.json');

function pickWrongSign(actualSign: string): string {
  return SIGNS.find((s) => s.toLowerCase() !== actualSign.toLowerCase()) || 'Capricorn';
}

function pickWrongHouse(actualHouse: number, chalitHouse: number): number {
  for (let h = 1; h <= 12; h++) {
    if (h !== actualHouse && h !== chalitHouse) return h;
  }
  return actualHouse === 1 ? 2 : 1;
}

async function run(): Promise<void> {
  console.log('--- Phase B2 Backend Dual-Stage Insights Pipeline Offline Verification ---');

  const rawFixture = JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8')) as CompiledChartData;
  const enriched = enrichCompiledChart(rawFixture);
  const layerA = buildNatalTruthDossierLayerA(enriched.chartJson);
  const pFacts = layerA.planetary_facts || [];
  assert.ok(pFacts.length >= 7, 'Expected Layer A planetary_facts to be populated');
  assert.ok(layerA.fact_index && Object.keys(layerA.fact_index).length > 5, 'Expected fact_index to be populated');

  const sun = pFacts.find((p) => p.planet === 'Sun')!;
  const moon = pFacts.find((p) => p.planet === 'Moon')!;
  const nonCombustPlanet = pFacts.find((p) => p.planet !== 'Sun' && !p.isCombust) || moon;
  const nonGandantaPlanet = pFacts.find((p) => !p.isGandanta) || sun;

  // Pick a Pancha Mahapurusha planet whose placement violates Kendra + Own/Exalted
  const mahapurushaCandidates: Array<{ yoga: string; planet: string }> = [
    { yoga: 'Ruchaka Yoga', planet: 'Mars' },
    { yoga: 'Bhadra Yoga', planet: 'Mercury' },
    { yoga: 'Hamsa Yoga', planet: 'Jupiter' },
    { yoga: 'Malavya Yoga', planet: 'Venus' },
    { yoga: 'Sasa Yoga', planet: 'Saturn' },
  ];
  const violatingMahapurusha = mahapurushaCandidates.find((c) => {
    const pf = pFacts.find((p) => p.planet === c.planet);
    if (!pf) return false;
    const inKendra = [1, 4, 7, 10].includes(pf.house);
    const ownOrExalt = pf.isOwnSign || pf.isExalted;
    return !inKendra || !ownOrExalt;
  });
  assert.ok(violatingMahapurusha, 'Expected at least one non-qualifying Pancha Mahapurusha planet in fixture');

  const sunWrongSign = pickWrongSign(sun.sign);
  const moonWrongHouse = pickWrongHouse(moon.house, moon.chalitHouse);

  // ---------------------------------------------------------------------------
  // TEST 1: Gate 1 Rejections & Exclusion from Stage 2 Input (< 1 ms)
  // ---------------------------------------------------------------------------
  let capturedStage2Prompt = '';
  const validStage1PriorityId = 'priority_valid_1';
  const validStage1YogaId = 'yoga_valid_1';
  const rejectedMahapurushaId = 'yoga_bad_mahapurusha';
  const rejectedSignId = 'weakness_bad_sign';
  const rejectedHouseId = 'priority_bad_house';
  const rejectedConditionId = 'weakness_bad_condition';
  const rejectedRefId = 'formation_bad_factref';

  const mockRunnerTest1: CompletionRunnerFn = async (params) => {
    if (params.stage === 'stage1_investigation') {
      const payload: Partial<InsightsInvestigation> = {
        ysis_or_formations_version: 'stage1_v1',
        yogas: [
          {
            id: validStage1YogaId,
            title: layerA.validated_yogas[0]?.name || 'Grounded Sun Structural Anchor',
            category: 'yoga',
            involvedPlanets: ['Sun'],
            citedFactRefs: [sun.factRef],
            qualificationNotes: `Sun placed in ${sun.sign} House ${sun.house} (${sun.dignity}) anchors visible vitality.`,
            mitigatingConditions: [],
            verificationStatus: 'ai_investigated',
          },
          {
            id: rejectedMahapurushaId,
            title: violatingMahapurusha.yoga,
            category: 'yoga',
            involvedPlanets: [violatingMahapurusha.planet],
            citedFactRefs: [pFacts.find((p) => p.planet === violatingMahapurusha.planet)!.factRef],
            qualificationNotes: `Claims ${violatingMahapurusha.yoga} without Kendra Own/Exalted criteria.`,
            mitigatingConditions: [],
            verificationStatus: 'ai_investigated',
          },
        ],
        doshas: [],
        hidden_weaknesses: [
          {
            id: rejectedSignId,
            title: 'RejectedWrongSignWeakness',
            category: 'hidden_weakness',
            involvedPlanets: ['Sun'],
            citedFactRefs: [sun.factRef],
            qualificationNotes: `Sun sits in ${sunWrongSign} causing friction.`,
            mitigatingConditions: [],
            verificationStatus: 'ai_investigated',
          },
          {
            id: rejectedConditionId,
            title: `RejectedInvalidCondition: ${nonCombustPlanet.planet} Combust`,
            category: 'hidden_weakness',
            involvedPlanets: [nonCombustPlanet.planet],
            citedFactRefs: [nonCombustPlanet.factRef],
            qualificationNotes: `${nonCombustPlanet.planet} is combust and ${nonGandantaPlanet.planet} is Gandanta.`,
            mitigatingConditions: [],
            verificationStatus: 'ai_investigated',
          },
        ],
        special_formations: [
          {
            id: rejectedRefId,
            title: 'RejectedFabricatedFactRefFormation',
            category: 'special_formation',
            involvedPlanets: ['Moon'],
            citedFactRefs: ['fact:planet:Moon:imaginary_999'],
            qualificationNotes: `Moon in ${moon.sign} House ${moon.house}.`,
            mitigatingConditions: [],
            verificationStatus: 'ai_investigated',
          },
        ],
        contradictions_resolved: [],
        functional_priorities: [
          {
            id: validStage1PriorityId,
            title: `Moon in ${moon.sign} House ${moon.house}`,
            category: 'functional_priority',
            involvedPlanets: ['Moon'],
            citedFactRefs: [moon.factRef],
            qualificationNotes: `Moon operates from ${moon.sign} in House ${moon.house} (${moon.dignity}), while in D9 it shifts sign.`,
            mitigatingConditions: ['Grounding rhythm helps steady focus.'],
            verificationStatus: 'ai_investigated',
          },
          {
            id: rejectedHouseId,
            title: 'RejectedWrongHousePriority',
            category: 'functional_priority',
            involvedPlanets: ['Moon'],
            citedFactRefs: [moon.factRef],
            qualificationNotes: `Moon sits in House ${moonWrongHouse} steering emotions.`,
            mitigatingConditions: [],
            verificationStatus: 'ai_investigated',
          },
        ],
      };
      return {
        text: JSON.stringify(payload),
        tokensIn: 300,
        tokensOut: 220,
        usage: {
          promptTokens: 300,
          completionTokens: 220,
          totalTokens: 520,
          actualCostUsd: 0.001,
          latencyMs: 12,
        },
      };
    }

    capturedStage2Prompt = params.userContent;
    const validStage2Bundle: Partial<InsightsBundle> = {
      chart_at_a_glance: `Your ${layerA.lagnesh_profile.ascendant_sign} Ascendant works closely with Sun in ${sun.sign} and Moon in ${moon.sign}.`,
      natural_strengths: [
        {
          id: 'strength_1',
          title: 'Anchored Vitality',
          summary: `Sun in ${sun.sign} House ${sun.house} builds steady leadership.`,
          citedFactRefs: [sun.factRef],
        },
      ],
      areas_to_navigate: [],
      formation_insights_by_id: {
        [validStage1YogaId]: {
          summary: `Grounded expression through ${sun.sign}.`,
          practical_guidance: 'Pace goals methodically.',
          citedFactRefs: [sun.factRef],
          verificationStatus: 'ai_investigated',
        },
      },
      dosha_insights_by_id: {},
      planet_summaries_by_name: {
        Sun: `Sun in ${sun.sign} (House ${sun.house}) shapes core confidence.`,
        Moon: `Moon in ${moon.sign} (House ${moon.house}) shapes emotional cadence.`,
      },
      house_summaries_by_num: {
        '1': `House 1 in ${layerA.lagnesh_profile.ascendant_sign} defines personal presence.`,
      },
      navamsa_summary: `D9 shows inner maturation from ${layerA.lagnesh_profile.d1_state} toward ${layerA.lagnesh_profile.d9_state}.`,
      life_areas: {
        career: 'Steady specialist craft yields durable traction.',
        wealth: 'Disciplined saving strengthens long-term stability.',
        relationships: 'Balanced dialogue supports trust.',
        health_and_mind: 'Consistent sleep supports vitality.',
        growth_and_relocation: 'Focused learning expands horizons.',
      },
      final_synthesis: `Grounded synthesis for your ${layerA.lagnesh_profile.ascendant_sign} Ascendant centering steady agency and thoughtful pacing.`,
      suggested_questions_by_id: {
        strength_1: ['How does my Sun placement express during key Dashas?'],
      },
    };
    return {
      text: JSON.stringify(validStage2Bundle),
      tokensIn: 400,
      tokensOut: 280,
      usage: {
        promptTokens: 400,
        completionTokens: 280,
        totalTokens: 680,
        actualCostUsd: 0.0005,
        latencyMs: 18,
      },
    };
  };

  const t1Result = await compileNatalTruthDossierSafe(enriched.chartJson, {
    completionRunner: mockRunnerTest1,
  });
  assert.equal(
    t1Result.ok,
    true,
    `Test 1 expected compileNatalTruthDossierSafe to succeed: ${t1Result.ok ? '' : t1Result.error}`
  );
  if (!t1Result.ok) return;

  const inv = t1Result.dossier.insights_investigation!;
  assert.ok(inv, 'Expected insights_investigation on dossier');
  const findItem = (id: string) =>
    [
      ...inv.yogas,
      ...inv.doshas,
      ...inv.hidden_weaknesses,
      ...inv.special_formations,
      ...inv.contradictions_resolved,
      ...inv.functional_priorities,
    ].find((item) => item.id === id);

  assert.equal(findItem(rejectedMahapurushaId)?.verificationStatus, 'rejected_fact_mismatch');
  assert.equal(findItem(rejectedSignId)?.verificationStatus, 'rejected_fact_mismatch');
  assert.equal(findItem(rejectedHouseId)?.verificationStatus, 'rejected_fact_mismatch');
  assert.equal(findItem(rejectedConditionId)?.verificationStatus, 'rejected_fact_mismatch');
  assert.equal(findItem(rejectedRefId)?.verificationStatus, 'rejected_fact_mismatch');
  assert.notEqual(findItem(validStage1YogaId)?.verificationStatus, 'rejected_fact_mismatch');
  assert.notEqual(findItem(validStage1PriorityId)?.verificationStatus, 'rejected_fact_mismatch');

  assert.ok(
    (inv.verification_summary?.latency_ms ?? 999) < 15,
    `Expected cold Gate 1 latency < 15ms, got ${inv.verification_summary?.latency_ms}`
  );
  assert.ok(capturedStage2Prompt.includes(validStage1PriorityId), 'Approved Stage 1 item must reach Stage 2');
  for (const rejectedId of [
    rejectedMahapurushaId,
    rejectedSignId,
    rejectedHouseId,
    rejectedConditionId,
    rejectedRefId,
  ]) {
    assert.ok(
      !capturedStage2Prompt.includes(rejectedId),
      `Rejected item ${rejectedId} must be excluded from Stage 2 prompt`
    );
  }
  console.log('✓ Test 1 passed: Gate 1 rejected mismatched claims/factRefs and excluded them from Stage 2 prompt');

  // ---------------------------------------------------------------------------
  // TEST 2: Gate 2 Stripping & Verification Report (< 1 ms)
  // ---------------------------------------------------------------------------
  const gate1Direct = verifyInsightsInvestigationGate1(inv, layerA);
  assert.ok(
    (gate1Direct.investigation.verification_summary?.latency_ms ?? 999) < 2,
    `Expected warm Gate 1 latency < 2ms, got ${gate1Direct.investigation.verification_summary?.latency_ms}`
  );
  const ungroundedClassicName = !layerA.validated_yogas.some((y) => y.name.toLowerCase().includes('kaal sarp')) &&
    !layerA.doshas_and_hidden_risks.some((d) => d.name.toLowerCase().includes('kaal sarp'))
    ? 'Kaal Sarp Dosha'
    : 'Kemadruma Yoga';

  const noisyStage2: Partial<InsightsBundle> = {
    chart_at_a_glance: `Your ${layerA.lagnesh_profile.ascendant_sign} Ascendant guides steady growth. There is an 84% chance of major success this decade. Overall chart score is 88/100.`,
    natural_strengths: [
      {
        id: 'strength_1',
        title: 'Grounded Strength',
        summary: `Sun in ${sun.sign} House ${sun.house} builds steady clarity. Sun in ${sunWrongSign} causes false drama.`,
        citedFactRefs: [sun.factRef, 'fact:fabricated:hallucinated_ref'],
      },
    ],
    areas_to_navigate: [
      {
        id: 'nav_1',
        title: 'Pacing Edge',
        summary: `${ungroundedClassicName} creates sudden obstacles. Mind benefits from consistent daily routine.`,
        safeguard: 'Protect steady sleep.',
        citedFactRefs: [moon.factRef],
      },
    ],
    formation_insights_by_id: {
      [validStage1YogaId]: {
        summary: 'Grounded structural leadership.',
        practical_guidance: 'Stay disciplined.',
        citedFactRefs: [sun.factRef],
        verificationStatus: 'ai_investigated',
      },
      [rejectedMahapurushaId]: {
        summary: 'Hallucinated yoga entry that must be stripped.',
        practical_guidance: 'Should never survive Gate 2.',
        citedFactRefs: [sun.factRef],
        verificationStatus: 'ai_investigated',
      },
    },
    dosha_insights_by_id: {
      rejected_dosha_unknown: {
        summary: 'Ungrounded dosha entry.',
        mitigating_context: 'None',
        practical_safeguard: 'None',
        citedFactRefs: [],
      },
    },
    planet_summaries_by_name: {
      Sun: `Sun in ${sun.sign} House ${sun.house} provides focused direction.`,
    },
    house_summaries_by_num: {
      '1': `Ascendant in ${layerA.lagnesh_profile.ascendant_sign} sets the tone.`,
    },
    navamsa_summary: `D9 Venus sits at 14°22' in Ashwini supporting inner reflection. Inner balance matures with age.`,
    life_areas: {
      career: 'Career rewards steady craft without shortcuts.',
      wealth: 'Consistent budgeting builds lasting reserves.',
      relationships: 'Honest communication builds trust.',
      health_and_mind: 'Grounded routines stabilize energy.',
      growth_and_relocation: 'Study and travel broaden perspective.',
    },
    final_synthesis: `Practical integration anchors your ${layerA.lagnesh_profile.ascendant_sign} chart with steady personal agency.`,
    suggested_questions_by_id: {},
  };

  const gate2Res = verifyInsightsBundleGate2(noisyStage2, layerA, gate1Direct.approved);
  assert.equal(gate2Res.verification.passed, true, 'Gate 2 should pass cleanly after sanitization');
  assert.ok(
    gate2Res.verification.strippedClaimsCount >= 6,
    `Expected >= 6 stripped claims in Gate 2, got ${gate2Res.verification.strippedClaimsCount}`
  );
  assert.ok(gate2Res.verification.latencyMs < 5, `Expected Gate 2 latency < 5ms, got ${gate2Res.verification.latencyMs}`);
  assert.ok(!gate2Res.bundle.chart_at_a_glance.includes('84%'), 'Probability % should be stripped');
  assert.ok(!gate2Res.bundle.chart_at_a_glance.includes('88/100'), 'Overall score /100 should be stripped');
  assert.ok(!gate2Res.bundle.navamsa_summary.includes('14°22'), 'D9 degree claim should be stripped');
  assert.ok(!gate2Res.bundle.natural_strengths[0].summary.includes(sunWrongSign), 'Wrong D1 sign sentence should be stripped');
  assert.ok(
    !gate2Res.bundle.natural_strengths[0].citedFactRefs.includes('fact:fabricated:hallucinated_ref'),
    'Fabricated factRef must be stripped'
  );
  assert.ok(
    !gate2Res.bundle.areas_to_navigate[0].summary.includes(ungroundedClassicName),
    `Ungrounded formation "${ungroundedClassicName}" should be stripped`
  );
  assert.equal(
    gate2Res.bundle.formation_insights_by_id[rejectedMahapurushaId],
    undefined,
    'Rejected Stage 1 formation ID must be dropped from formation_insights_by_id'
  );
  assert.equal(
    gate2Res.bundle.dosha_insights_by_id.rejected_dosha_unknown,
    undefined,
    'Unknown dosha ID must be dropped from dosha_insights_by_id'
  );
  console.log('✓ Test 2 passed: Gate 2 stripped percentages, scores, D9 degrees, ungrounded formations, bad factRefs, and rejected IDs');

  // ---------------------------------------------------------------------------
  // TEST 3: Failed Regeneration Preserves Existing Bundle
  // ---------------------------------------------------------------------------
  const existingDossier = t1Result.dossier;
  const originalInsightsBundleJson = JSON.stringify(existingDossier.insights_bundle);

  const stage1ThrowRunner: CompletionRunnerFn = async () => {
    throw new Error('Simulated Stage 1 upstream timeout');
  };
  const failStage1Res = await compileNatalTruthDossierSafe(enriched.chartJson, {
    existingDossier,
    completionRunner: stage1ThrowRunner,
  });
  assert.equal(failStage1Res.ok, false, 'Expected failed Stage 1 regeneration to return ok: false');
  if (!failStage1Res.ok) {
    assert.equal(failStage1Res.preservedExisting, true);
  }
  assert.equal(
    JSON.stringify(existingDossier.insights_bundle),
    originalInsightsBundleJson,
    'Existing insights_bundle must remain unchanged on Stage 1 error'
  );

  const stage2InvalidRunner: CompletionRunnerFn = async (params) => {
    if (params.stage === 'stage1_investigation') {
      return mockRunnerTest1(params);
    }
    return {
      text: '{}',
      tokensIn: 100,
      tokensOut: 5,
      usage: {
        promptTokens: 100,
        completionTokens: 5,
        totalTokens: 105,
        actualCostUsd: null,
        latencyMs: 5,
      },
    };
  };
  const failStage2Res = await compileNatalTruthDossierSafe(enriched.chartJson, {
    existingDossier,
    completionRunner: stage2InvalidRunner,
  });
  assert.equal(failStage2Res.ok, false, 'Expected invalid Stage 2 regeneration to return ok: false');
  if (!failStage2Res.ok) {
    assert.equal(failStage2Res.preservedExisting, true);
  }
  assert.equal(
    JSON.stringify(existingDossier.insights_bundle),
    originalInsightsBundleJson,
    'Existing insights_bundle must remain unchanged on Stage 2 invalid JSON'
  );
  console.log('✓ Test 3 passed: Failed Stage 1 / Stage 2 regeneration returns failure and preserves existing dossier');

  // ---------------------------------------------------------------------------
  // TEST 4: Concurrent Coalescing Keyed by (profileId, birth_signature, methodology_version)
  // ---------------------------------------------------------------------------
  const birthSig = computeBirthSignatureFromChart(enriched.chartJson);
  assert.equal(birthSig.length, 16, 'Expected deterministic 16-char hex birth signature');
  assert.equal(
    birthSig,
    computeBirthSignature({
      birthDate: enriched.chartJson.meta.birthDate,
      birthTime: enriched.chartJson.meta.birthTime,
      latitude: enriched.chartJson.meta.location.latitude,
      longitude: enriched.chartJson.meta.location.longitude,
      ayanamsha: enriched.chartJson.meta.ayanamsha,
    }),
    'Birth signature must be deterministic'
  );

  let taskExecutions = 0;
  const runCoalescedPair = () =>
    Promise.all([
      executeCoalescedDossierRecompute({
        profileId: 'prof_coalesce_1',
        birthSignature: birthSig,
        methodologyVersion: 1,
        task: async () => {
          taskExecutions++;
          await new Promise((r) => setTimeout(r, 25));
          return compileNatalTruthDossierSafe(enriched.chartJson, {
            completionRunner: mockRunnerTest1,
          });
        },
      }),
      executeCoalescedDossierRecompute({
        profileId: 'prof_coalesce_1',
        birthSignature: birthSig,
        methodologyVersion: 1,
        task: async () => {
          taskExecutions++;
          return compileNatalTruthDossierSafe(enriched.chartJson, {
            completionRunner: mockRunnerTest1,
          });
        },
      }),
    ]);

  const [callA, callB] = await runCoalescedPair();
  assert.equal(taskExecutions, 1, `Expected concurrent requests to coalesce into 1 execution, got ${taskExecutions}`);
  assert.equal(callA.coalesced, false);
  assert.equal(callB.coalesced, true);
  assert.equal(callA.outcome.ok, true);
  assert.equal(callB.outcome.ok, true);
  console.log('✓ Test 4 passed: Concurrent recompute-dossier calls coalesced into single execution');

  // ---------------------------------------------------------------------------
  // TEST 5: OpenRouter Telemetry & Null-Cost Propagation via createOpenRouterCompletion
  // ---------------------------------------------------------------------------
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = 'sk-or-offline-verification-dummy';

  let fetchStageCall = 0;
  try {
    // 5a: Explicit OpenRouter usage.cost propagation
    globalThis.fetch = (async () => {
      fetchStageCall++;
      if (fetchStageCall === 1) {
        const res1 = await mockRunnerTest1({
          stage: 'stage1_investigation',
          model: 'mock/stage1',
          temperature: 0.15,
          maxTokens: 2000,
          jsonMode: true,
          system: '',
          userContent: '',
        });
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: res1.text } }],
            usage: {
              prompt_tokens: 410,
              completion_tokens: 190,
              total_tokens: 600,
              cost: 0.00125,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      const res2 = await mockRunnerTest1({
        stage: 'stage2_understanding',
        model: 'mock/stage2',
        temperature: 0.3,
        maxTokens: 2500,
        jsonMode: true,
        system: '',
        userContent: '',
      });
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: res2.text } }],
          usage: {
            prompt_tokens: 520,
            completion_tokens: 310,
            total_tokens: 830,
            cost: 0.00085,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    const telemetryRes = await compileNatalTruthDossierSafe(enriched.chartJson, {
      includeNarrativeKernel: true,
    });
    assert.equal(telemetryRes.ok, true, 'Expected mocked fetch pipeline to succeed');
    if (telemetryRes.ok) {
      const ct = telemetryRes.dossier.cost_telemetry!;
      assert.equal(ct.stage1?.promptTokens, 410);
      assert.equal(ct.stage1?.completionTokens, 190);
      assert.equal(ct.stage1?.actualCostUsd, 0.00125);
      assert.equal(ct.stage2?.promptTokens, 520);
      assert.equal(ct.stage2?.completionTokens, 310);
      assert.equal(ct.stage2?.actualCostUsd, 0.00085);
      assert.equal(ct.totalTokens, 1430);
      assert.equal(ct.totalActualCostUsd, 0.0021);
      assert.ok(ct.totalLatencyMs >= 0);
    }

    // 5b: Absent cost -> must stay null (never fabricated)
    fetchStageCall = 0;
    globalThis.fetch = (async () => {
      fetchStageCall++;
      const res = await mockRunnerTest1({
        stage: fetchStageCall === 1 ? 'stage1_investigation' : 'stage2_understanding',
        model: 'mock/no-cost',
        temperature: 0.2,
        maxTokens: 2000,
        jsonMode: true,
        system: '',
        userContent: '',
      });
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: res.text } }],
          usage: {
            prompt_tokens: 200,
            completion_tokens: 100,
            total_tokens: 300,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    const nullCostRes = await compileNatalTruthDossierSafe(enriched.chartJson, {
      includeNarrativeKernel: true,
    });
    assert.equal(nullCostRes.ok, true);
    if (nullCostRes.ok) {
      assert.equal(nullCostRes.dossier.cost_telemetry?.stage1?.actualCostUsd, null);
      assert.equal(nullCostRes.dossier.cost_telemetry?.stage2?.actualCostUsd, null);
      assert.equal(nullCostRes.dossier.cost_telemetry?.totalActualCostUsd, null);
    }
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) {
      delete process.env.OPENROUTER_API_KEY;
    } else {
      process.env.OPENROUTER_API_KEY = originalApiKey;
    }
  }
  console.log('✓ Test 5 passed: OpenRouter usage telemetry and null-cost preservation propagated cleanly');

  // ---------------------------------------------------------------------------
  // TEST 6: Config Bounds, Route Hygiene & Workers Purity Guards
  // ---------------------------------------------------------------------------
  const sanitizedCfg = sanitizeBirthChartConversionConfig({
    methodology_version: 3,
    insights_investigation_max_tokens: 5800,
    insights_understanding_max_tokens: 6500, // clamped to 6000
    insights_investigation_model_id: 'anthropic/claude-sonnet-4',
  });
  assert.equal(DEFAULT_BIRTH_CHART_CONVERSION_CONFIG.methodology_version, 1);
  assert.equal(sanitizedCfg.methodology_version, 3);
  assert.equal(sanitizedCfg.insights_investigation_max_tokens, 5800);
  assert.equal(sanitizedCfg.insights_understanding_max_tokens, 6000);
  assert.equal(ENGINE_PROMPT_OVERRIDE_MAX_CHARS, 32000);

  const defaultsBundle = getEnginePromptDefaultsBundle();
  assert.ok(defaultsBundle.insights_investigation_system_prompt.length > 100);
  assert.ok(defaultsBundle.insights_understanding_user_prompt.includes('{{VERIFIED_STAGE1_JSON}}'));

  for (const rel of [
    'server/services/natalDossier.ts',
    'server/services/enginePromptDefaults.ts',
    'server/services/openrouter.ts',
  ]) {
    const content = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
    assert.ok(!/from\s+['"]node:/.test(content), `${rel} must contain zero node:* imports`);
  }

  const profilesSrc = fs.readFileSync(path.join(ROOT_DIR, 'server/routes/profiles.ts'), 'utf8');
  assert.ok(profilesSrc.includes('staleMethodology'), 'GET /api/profiles/:id must surface staleMethodology');
  assert.ok(
    !profilesSrc.includes('includeNarrativeKernel: true\n      }).catch') &&
      profilesSrc.includes('includeNarrativeKernel: false'),
    'GET /:id and POST /:id/activate must pass includeNarrativeKernel: false'
  );
  console.log('✓ Test 6 passed: Config bounds, zero node:* imports, and profiles.ts hygiene verified');

  console.log('ALL PHASE B2 BACKEND VERIFICATION CHECKS PASSED [VERIFIED_OFFLINE]');
}

run().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
