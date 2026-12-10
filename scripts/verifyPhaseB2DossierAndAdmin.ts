import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileBirthChartLocalDeterministicFallback, enrichCompiledChart, type CompiledChartData } from '../server/services/chartCompiler';
import {
  DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT,
  DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT,
  RETIRED_OPENROUTER_MODEL_IDS,
} from '../server/services/enginePromptDefaults';
import { SIGNS } from '../server/services/jyotishMath';
import {
  buildDeterministicInsightsInvestigation,
  buildNatalTruthDossierLayerA,
  compileNatalTruthDossierSafe,
  runInsightsDryRunComparison,
  verifyInsightsInvestigationGate1,
  type CompletionRunnerFn,
  type InsightsBundle,
  type InsightsInvestigation,
} from '../server/services/natalDossier';
import {
  appendMethodologySnapshot,
  buildBirthChartMethodologyExportBundle,
  createMethodologySnapshotEntry,
  DEFAULT_BIRTH_CHART_CONVERSION_CONFIG,
  didBirthChartMethodologyChange,
  ENGINE_PROMPT_OVERRIDE_MAX_CHARS,
  sanitizeBirthChartConversionConfig,
  validateAndNormalizeMethodologyImportBundle,
  validateBirthChartModelSelections,
} from '../server/services/platformSettings';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function pickWrongSign(actualSign: string): string {
  return SIGNS.find((s) => s.toLowerCase() !== actualSign.toLowerCase()) || 'Capricorn';
}

async function run(): Promise<void> {
  console.log('--- Phase B2 Admin Studio, Versioning, Import/Export & Dry-Run Verification ---');

  // ---------------------------------------------------------------------------
  // 1. Config Sanitization & Retired Model Guard
  // ---------------------------------------------------------------------------
  const clamped = sanitizeBirthChartConversionConfig({
    methodology_version: 4,
    insights_investigation_temperature: 2.5,
    insights_investigation_max_tokens: 25000,
    insights_understanding_temperature: -1,
    insights_understanding_max_tokens: 12000,
    narrative_kernel_max_tokens: 9999,
  });
  assert.equal(clamped.insights_investigation_temperature, 1);
  assert.equal(clamped.insights_investigation_max_tokens, 6000);
  assert.equal(clamped.insights_understanding_temperature, 0);
  assert.equal(clamped.insights_understanding_max_tokens, 6000);
  assert.equal(clamped.narrative_kernel_max_tokens, 3000);
  assert.equal(ENGINE_PROMPT_OVERRIDE_MAX_CHARS, 32000);

  const retiredId = RETIRED_OPENROUTER_MODEL_IDS[0];
  assert.ok(retiredId, 'Expected at least one retired model ID in RETIRED_OPENROUTER_MODEL_IDS');
  assert.ok(
    validateBirthChartModelSelections({ insights_investigation_model_id: retiredId }),
    'Expected retired Stage 1 model selection to be rejected'
  );
  assert.ok(
    validateBirthChartModelSelections({ insights_understanding_model_id: retiredId }),
    'Expected retired Stage 2 model selection to be rejected'
  );
  assert.equal(
    validateBirthChartModelSelections({
      insights_investigation_model_id: 'google/gemini-2.5-pro',
      insights_understanding_model_id: 'openai/gpt-4o-mini',
    }),
    null,
    'Active non-retired models should pass validation'
  );
  console.log('PASS 1: Sanitization caps (32000 chars, 6000 tokens) & retired model rejection.');

  // ---------------------------------------------------------------------------
  // 2. Versioning Snapshot, Change Detection & Export/Import Roundtrip
  // ---------------------------------------------------------------------------
  const v1Cfg = { ...DEFAULT_BIRTH_CHART_CONVERSION_CONFIG, methodology_version: 1 };
  const v1Prompts = {};
  const onlyProviderChanged = { ...v1Cfg, fetch_api_shadbala: !v1Cfg.fetch_api_shadbala };
  assert.equal(
    didBirthChartMethodologyChange({
      prevConfig: v1Cfg,
      nextConfig: onlyProviderChanged,
      prevEngineOverrides: v1Prompts,
      nextEngineOverrides: v1Prompts,
    }),
    false,
    'Changing ephemeris API fetch toggle alone should not bump AI methodology version'
  );

  const v2Cfg = {
    ...v1Cfg,
    methodology_version: 2,
    insights_investigation_temperature: 0.25,
    insights_investigation_model_id: 'google/gemini-2.5-pro',
  };
  const v2Prompts = {
    insights_investigation_user_prompt: `${DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT}\n# Custom note v2`,
  };
  assert.equal(
    didBirthChartMethodologyChange({
      prevConfig: v1Cfg,
      nextConfig: v2Cfg,
      prevEngineOverrides: v1Prompts,
      nextEngineOverrides: v2Prompts,
    }),
    true,
    'Prompt or Stage 1/2 setting change must trigger methodology bump'
  );

  const snap1 = createMethodologySnapshotEntry({
    methodology_version: 1,
    savedBy: 'admin@cosmiccouncil.pro',
    label: 'Baseline v1',
    config: v1Cfg,
    engineOverrides: v1Prompts,
  });
  const snap2 = createMethodologySnapshotEntry({
    methodology_version: 2,
    savedBy: 'admin@cosmiccouncil.pro',
    label: 'Tighter investigation',
    config: v2Cfg,
    engineOverrides: v2Prompts,
  });
  let versions = appendMethodologySnapshot([], snap1, 30);
  versions = appendMethodologySnapshot(versions, snap2, 30);
  assert.equal(versions.length, 2);
  assert.equal(versions[0].methodology_version, 2, 'Newest snapshot must be first');

  const exportBundle = buildBirthChartMethodologyExportBundle({
    config: v2Cfg,
    engineOverrides: v2Prompts,
    versions,
  });
  assert.equal(exportBundle.schema, 'cosmic_insights_methodology_v1');
  assert.equal(exportBundle.methodology_version, 2);
  assert.ok(exportBundle.prompts.insights_investigation_user_prompt.includes('# Custom note v2'));

  // Reject invalid schema or retired model on import
  const badSchema = validateAndNormalizeMethodologyImportBundle({ schema: 'wrong_v0' }, v2Cfg);
  assert.equal(badSchema.ok, false);

  const badModelImport = validateAndNormalizeMethodologyImportBundle(
    {
      ...exportBundle,
      config: { ...exportBundle.config, insights_understanding_model_id: retiredId },
    },
    v2Cfg
  );
  assert.equal(badModelImport.ok, false);

  // Oversized prompt & max_tokens clamped with warnings on valid import
  const oversizedPrompt = 'X'.repeat(ENGINE_PROMPT_OVERRIDE_MAX_CHARS + 500);
  const validImport = validateAndNormalizeMethodologyImportBundle(
    {
      ...exportBundle,
      config: {
        ...exportBundle.config,
        insights_investigation_max_tokens: 9500,
      },
      prompts: {
        ...exportBundle.prompts,
        insights_understanding_system_prompt: oversizedPrompt,
      },
    },
    v2Cfg
  );
  assert.equal(validImport.ok, true);
  if (validImport.ok) {
    assert.equal(validImport.config.methodology_version, 3, 'Import should bump version monotonically');
    assert.equal(validImport.config.insights_investigation_max_tokens, 6000);
    assert.equal(
      validImport.promptOverrides.insights_understanding_system_prompt?.length,
      ENGINE_PROMPT_OVERRIDE_MAX_CHARS
    );
    assert.ok(validImport.warnings.length >= 2);
  }
  console.log('PASS 2: Methodology change detection, snapshot cap, export & import validation.');

  // ---------------------------------------------------------------------------
  // 3. Offline Side-by-Side Dry-Run Comparison (Mocked OpenRouter, Zero DB Writes)
  // ---------------------------------------------------------------------------
  const sample = compileBirthChartLocalDeterministicFallback({
    name: 'Sample DryRun Native',
    birthDate: '1988-08-15',
    birthTime: '09:30',
    birthCity: 'New Delhi',
    birthCountry: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });
  const chart = enrichCompiledChart(sample.chartJson).chartJson;
  const chartBeforeSnapshot = JSON.stringify(chart);
  const layerA = buildNatalTruthDossierLayerA(chart);
  const sun = layerA.planetary_facts!.find((p) => p.planet === 'Sun')!;
  const moon = layerA.planetary_facts!.find((p) => p.planet === 'Moon')!;
  const wrongSunSign = pickWrongSign(sun.sign);

  const mockRunner: CompletionRunnerFn = async (params) => {
    const isDraftPrompt =
      params.userContent.includes('DRAFT_MARKER_V2') ||
      params.system.includes('DRAFT_MARKER_V2');

    if (params.stage === 'stage1_investigation') {
      const payload: Partial<InsightsInvestigation> = {
        ysis_or_formations_version: 'stage1_v1',
        yogas: [
          {
            id: 'yoga_grounded_1',
            title: isDraftPrompt ? 'Draft Grounded Solar Anchor' : 'Active Solar Anchor',
            category: 'yoga',
            involvedPlanets: ['Sun'],
            citedFactRefs: [sun.factRef],
            qualificationNotes: `Sun placed in ${sun.sign} House ${sun.house} (${sun.dignity}).`,
            mitigatingConditions: [],
            verificationStatus: 'ai_investigated',
          },
          {
            id: 'yoga_bad_sign_1',
            title: 'Hallucinated Sun Placement',
            category: 'yoga',
            involvedPlanets: ['Sun'],
            citedFactRefs: [sun.factRef],
            qualificationNotes: `Sun in ${wrongSunSign} gives sudden fame.`,
            mitigatingConditions: [],
            verificationStatus: 'ai_investigated',
          },
        ],
        doshas: [],
        hidden_weaknesses: [],
        special_formations: [],
        contradictions_resolved: [],
        functional_priorities: [
          {
            id: 'priority_1',
            title: 'Lunar Emotional Pacing',
            category: 'functional_priority',
            involvedPlanets: ['Moon'],
            citedFactRefs: [moon.factRef],
            qualificationNotes: `Moon sits in ${moon.sign} House ${moon.house}.`,
            mitigatingConditions: ['Consistent daily rhythm stabilizes focus'],
            verificationStatus: 'ai_investigated',
          },
        ],
      };
      return {
        text: JSON.stringify(payload),
        tokensIn: 450,
        tokensOut: 220,
        usage: {
          promptTokens: 450,
          completionTokens: 220,
          totalTokens: 670,
          actualCostUsd: isDraftPrompt ? 0.0021 : null,
          latencyMs: 185,
        },
      };
    }

    const bundle: Partial<InsightsBundle> = {
      chart_at_a_glance: `${
        isDraftPrompt ? 'Draft clarity summary:' : 'Active summary:'
      } ${layerA.lagnesh_profile.ascendant_sign} Ascendant with Sun in ${sun.sign}. There is an 80% probability of huge success.`,
      natural_strengths: [
        {
          id: 'strength_1',
          title: 'Focused Leadership',
          summary: `Sun in ${sun.sign} supports steady personal initiative.`,
          citedFactRefs: [sun.factRef],
        },
      ],
      areas_to_navigate: [
        {
          id: 'nav_1',
          title: 'Emotional Pacing',
          summary: `Moon in ${moon.sign} benefits from grounded routine.`,
          safeguard: 'Keep regular sleep hours during demanding cycles.',
          citedFactRefs: [moon.factRef],
        },
      ],
      formation_insights_by_id: {
        yoga_grounded_1: {
          summary: `Sun in ${sun.sign} House ${sun.house} anchors practical confidence.`,
          practical_guidance: 'Commit to steady long-term craft.',
          citedFactRefs: [sun.factRef],
          verificationStatus: 'ai_investigated',
        },
      },
      dosha_insights_by_id: {},
      planet_summaries_by_name: {
        Sun: `Sun occupies ${sun.sign} in House ${sun.house}.`,
      },
      house_summaries_by_num: {},
      navamsa_summary: `D9 context aligns ${layerA.lagnesh_profile.lagnesh} without degree invention.`,
      life_areas: {
        career: 'Consistent leadership grows through patience.',
        wealth: 'Gradual compounding rewards discipline.',
        relationships: 'Clear communication balances sensitivity.',
        health_and_mind: 'Grounded routines support steady vitality.',
        growth_and_relocation: 'Study and travel deepen perspective.',
      },
      final_synthesis: `With ${layerA.lagnesh_profile.ascendant_sign} rising and Sun in ${sun.sign}, steady self-direction works best.`,
      suggested_questions_by_id: {},
    };

    return {
      text: JSON.stringify(bundle),
      tokensIn: 520,
      tokensOut: 310,
      usage: {
        promptTokens: 520,
        completionTokens: 310,
        totalTokens: 830,
        actualCostUsd: isDraftPrompt ? 0.0014 : null,
        latencyMs: 215,
      },
    };
  };

  const dryRun = await runInsightsDryRunComparison({
    chart,
    versions,
    baseConfig: v1Cfg,
    completionRunner: mockRunner,
    variantA: {
      mode: 'version',
      versionId: snap1.versionId,
    },
    variantB: {
      mode: 'draft',
      label: 'Draft v3 Challenger',
      config: {
        ...v2Cfg,
        methodology_version: 3,
        insights_investigation_model_id: 'google/gemini-2.5-pro',
        insights_understanding_model_id: 'openai/gpt-4o-mini',
      },
      prompts: {
        insights_investigation_user_prompt: `${DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT}\nDRAFT_MARKER_V2`,
        insights_understanding_user_prompt: `${DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT}\nDRAFT_MARKER_V2`,
      },
    },
  });

  assert.equal(dryRun.variantA.ok, true);
  assert.equal(dryRun.variantB?.ok, true);
  assert.equal(dryRun.variantA.methodology_version, 1);
  assert.equal(dryRun.variantB?.methodology_version, 3);

  // Verify Gate 1 caught the hallucinated wrong Sun sign in both runs
  assert.ok(
    (dryRun.variantA.stage1_findings?.rejected.length || 0) >= 1,
    'Gate 1 should report rejected hallucination in Dry Run'
  );
  assert.ok(
    dryRun.variantA.stage1_findings?.rejected[0].rejectionReason,
    'Rejected Gate 1 finding should carry explicit rejectionReason'
  );

  // Verify Gate 2 stripped the fabricated 80% probability percentage
  assert.ok(
    (dryRun.variantB?.stage2_verification?.strippedClaimsCount || 0) >= 1,
    'Gate 2 should report stripped probability claim in Dry Run'
  );
  assert.ok(
    !dryRun.variantB?.insights_bundle?.chart_at_a_glance.includes('80%'),
    'Stage 2 bundle output must not contain stripped 80% claim'
  );

  // Verify OpenRouter telemetry: null preserved when unreported, real sum when reported
  assert.equal(dryRun.variantA.cost_telemetry?.totalTokens, 1500);
  assert.equal(
    dryRun.variantA.cost_telemetry?.totalActualCostUsd,
    null,
    'Must preserve null cost rather than fabricating dollar amounts'
  );
  assert.equal(dryRun.variantB?.cost_telemetry?.totalTokens, 1500);
  assert.equal(dryRun.variantB?.cost_telemetry?.totalActualCostUsd, 0.0035);
  assert.equal(
    dryRun.variantB?.investigation_model,
    'google/gemini-2.5-pro',
    'Draft Stage 1 model override should apply in-memory'
  );
  assert.equal(
    dryRun.variantB?.understanding_model,
    'openai/gpt-4o-mini',
    'Draft Stage 2 model override should apply in-memory'
  );
  assert.equal(JSON.stringify(chart), chartBeforeSnapshot, 'Dry-run must never mutate input chart');
  console.log('PASS 3: Side-by-side Dry-Run A/B comparison, Gate 1/2 audits & OpenRouter telemetry.');

  // ---------------------------------------------------------------------------
  // 4. Static Architectural & UI Hygiene Checks
  // ---------------------------------------------------------------------------
  const studioUiSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'components', 'admin', 'AdminBirthChartCompiler.tsx'),
    'utf8'
  );
  assert.ok(!/<select[\s>]/i.test(studioUiSrc), 'AdminBirthChartCompiler must not contain raw <select> elements');
  assert.ok(!studioUiSrc.includes('window.alert('), 'AdminBirthChartCompiler must not call window.alert');
  assert.ok(!studioUiSrc.includes('window.open('), 'AdminBirthChartCompiler must not call window.open');
  assert.ok(studioUiSrc.includes('CustomSelect'), 'AdminBirthChartCompiler must use CustomSelect');

  const dossierSrc = fs.readFileSync(path.join(ROOT_DIR, 'server', 'services', 'natalDossier.ts'), 'utf8');
  assert.ok(!/from\s+['"]node:/i.test(dossierSrc), 'natalDossier.ts must keep 0 node:* imports');

  const adminRoutesSrc = fs.readFileSync(path.join(ROOT_DIR, 'server', 'routes', 'admin.ts'), 'utf8');
  const dryRunIdx = adminRoutesSrc.indexOf("router.post('/settings/birth-chart/dry-run'");
  const pocIdx = adminRoutesSrc.indexOf("router.post('/settings/birth-chart/poc-benchmark'");
  assert.ok(dryRunIdx > 0 && pocIdx > dryRunIdx, 'Expected /settings/birth-chart/dry-run route in admin.ts');
  const dryRunBlock = adminRoutesSrc.slice(dryRunIdx, pocIdx);
  assert.ok(!dryRunBlock.includes('.update('), 'Dry-run handler must never write/update DB tables');
  assert.ok(!dryRunBlock.includes('deduct_user_credits'), 'Dry-run handler must never touch user credits');

  console.log('PASS 4: UI hygiene (no raw <select>, no window.alert/open), 0 node:* imports, read-only dry-run guard.');

  // ---------------------------------------------------------------------------
  // 5. Phase 1 Deterministic Completeness: No .slice(0,6), Vargottama Ascendant,
  //    D9 Exalted/Own Sign, Lagnesh D1->D9 Elevation & Stage 1 Merge
  // ---------------------------------------------------------------------------
  const richLayerA = structuredClone(layerA);
  // Configure a synthetic rich Layer A with >6 special formations including Vargottama Ascendant,
  // D9 Exaltation (even when D1 debilitated without Neecha Bhanga), D9 Own Sign, Lagnesh D1->D9 elevation,
  // Pushkara, Parivartana, and Stellium.
  richLayerA.ascendant_fact = {
    ...(richLayerA.ascendant_fact!),
    sign: 'Scorpio',
    signIndex: 7,
    lagnesh: 'Mars',
    signLord: 'Mars',
    d9Sign: 'Scorpio',
    d9SignIndex: 7,
    isPushkaraNavamsha: true,
    isPushkaraBhaga: false,
  };
  richLayerA.planetary_facts = (richLayerA.planetary_facts || []).map((pf) => {
    if (pf.planet === 'Mars') {
      return {
        ...pf,
        sign: 'Cancer',
        signIndex: 3,
        house: 9,
        dignity: 'Debilitated',
        isDebilitated: true,
        isNeechaBhanga: false,
        isVargottama: false,
        isPushkaraNavamsha: true,
      };
    }
    if (pf.planet === 'Sun') {
      return { ...pf, isVargottama: true, isPushkaraBhaga: true };
    }
    if (pf.planet === 'Moon') {
      return { ...pf, isVargottama: true };
    }
    if (pf.planet === 'Venus') {
      return { ...pf, isVargottama: true, isPushkaraNavamsha: true };
    }
    return pf;
  });
  richLayerA.d1_lord_in_varga_house = [
    {
      factRef: 'fact:d1_1l_in_d9_h5',
      indexKey: 'd1_1l_in_d9_h5',
      d1House: 1,
      lordPlanet: 'Mars',
      varga: 'D9',
      vargaHouse: 5,
      vargaSign: 'Capricorn',
      vargaSignIndex: 9,
      vargaDignity: 'Exalted',
    },
    {
      factRef: 'fact:d1_9l_in_d9_h2',
      indexKey: 'd1_9l_in_d9_h2',
      d1House: 9,
      lordPlanet: 'Jupiter',
      varga: 'D9',
      vargaHouse: 2,
      vargaSign: 'Cancer',
      vargaSignIndex: 3,
      vargaDignity: 'Exalted',
    },
    {
      factRef: 'fact:d1_10l_in_d9_h10',
      indexKey: 'd1_10l_in_d9_h10',
      d1House: 10,
      lordPlanet: 'Saturn',
      varga: 'D9',
      vargaHouse: 10,
      vargaSign: 'Aquarius',
      vargaSignIndex: 10,
      vargaDignity: 'Own Sign',
    },
  ];
  richLayerA.fact_index = {
    ...(richLayerA.fact_index || {}),
    'fact:ascendant': 'Ascendant in Scorpio (Vargottama, Pushkara Navamsha)',
    'fact:d1_1l_in_d9_h5': 'D1 H1 lord Mars sits in D9 H5 (Capricorn, Exalted)',
    'fact:d1_9l_in_d9_h2': 'D1 H9 lord Jupiter sits in D9 H2 (Cancer, Exalted)',
    'fact:d1_10l_in_d9_h10': 'D1 H10 lord Saturn sits in D9 H10 (Aquarius, Own Sign)',
  };
  richLayerA.aspects_matrix = {
    ...(richLayerA.aspects_matrix || {
      planet_to_planet: [],
      planet_to_house: [],
      mutual_aspects: [],
      conjunctions: [],
      graha_yuddha: [],
      parivartana_exchanges: [],
    }),
    parivartana_exchanges: [
      {
        factRef: 'fact:parivartana:sun_moon',
        planets: ['Sun', 'Moon'],
        houses: [1, 5],
        signs: ['Cancer', 'Leo'],
      },
    ],
  };
  richLayerA.fact_index['fact:parivartana:sun_moon'] = 'Parivartana exchange: Sun <-> Moon';

  const detRich = buildDeterministicInsightsInvestigation(richLayerA);
  assert.ok(
    detRich.special_formations.length > 6,
    `Expected > 6 special_formations without slice(0,6) truncation, got ${detRich.special_formations.length}`
  );
  assert.ok(
    detRich.special_formations.some((f) => /Vargottama Ascendant/i.test(f.title)),
    'Expected Vargottama Ascendant in deterministic special_formations'
  );
  const marsD9Form = detRich.special_formations.find((f) =>
    /D9 Exalted:\s*Mars/i.test(f.title)
  );
  assert.ok(marsD9Form, 'Expected D9 Exalted: Mars in special_formations');
  assert.ok(
    /rather than classical D1 Neecha Bhanga|does not replace classical D1 Neecha Bhanga/i.test(
      `${marsD9Form.qualificationNotes} ${marsD9Form.mitigatingConditions.join(' ')}`
    ),
    'D9 Exaltation on D1 debilitated planet without Neecha Bhanga must distinguish D9 elevation from classical D1 Neecha Bhanga'
  );
  assert.ok(
    detRich.special_formations.some((f) => /D9 Exalted:\s*Jupiter/i.test(f.title)),
    'Expected D9 Exalted: Jupiter in special_formations'
  );
  assert.ok(
    detRich.special_formations.some((f) => /D9 Own Sign:\s*Saturn/i.test(f.title)),
    'Expected D9 Own Sign: Saturn in special_formations'
  );
  assert.ok(
    detRich.special_formations.some((f) => /Lagnesh D1→D9 Elevation:\s*Mars/i.test(f.title)),
    'Expected Lagnesh D1->D9 Elevation for Mars in special_formations'
  );

  // Verify Gate 1 approves all deterministic special_formations including Vargottama Ascendant
  const gate1Rich = verifyInsightsInvestigationGate1(detRich, richLayerA);
  assert.equal(
    gate1Rich.rejectedCount,
    0,
    `Gate 1 should reject 0 deterministic items (got ${gate1Rich.rejectedCount})`
  );
  assert.equal(
    gate1Rich.approved.special_formations.length,
    detRich.special_formations.length,
    'Gate 1 must approve all deterministic special_formations'
  );

  // Verify Stage 1 AI merge preserves deterministic special_formations even when Stage 1 omits them
  const safeRes = await compileNatalTruthDossierSafe(chart, {
    configOverride: v2Cfg,
    completionRunner: mockRunner,
  });
  assert.equal(safeRes.ok, true);
  if (safeRes.ok) {
    const detCount = buildDeterministicInsightsInvestigation(safeRes.dossier.layer_a).special_formations.length;
    assert.ok(
      (safeRes.dossier.insights_investigation?.special_formations.length ?? 0) >= detCount,
      'Stage 1 merge must retain all deterministic special_formations when Stage 1 AI returns empty special_formations'
    );
  }
  console.log('PASS 5: special_formations untruncated (>6), Vargottama Ascendant Gate 1 pass, D9 Exaltation/Own Sign, Lagnesh elevation & Stage 1 merge.');
  console.log('ALL PHASE B2 ADMIN STUDIO VERIFICATION CHECKS PASSED (VERIFIED_OFFLINE).');
}

run().catch((err) => {
  console.error('Phase B2 Admin Studio verification failed:', err);
  process.exit(1);
});
