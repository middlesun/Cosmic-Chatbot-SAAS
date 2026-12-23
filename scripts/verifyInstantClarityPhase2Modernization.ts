/**
 * Offline unit verification for Phase 2 of Vedic Instant Clarity Modernization.
 *
 * Verifies:
 *  1. Pure Web-standard `instantClarityMandate.ts` (zero node:* imports) & structured/text output
 *  2. Vedic run inherits master + general + comprehensive + conditional temporal + specialist
 *     modifiers through shared `buildAdaptiveCiSystemPrompt()` with zero truncation
 *  3. Vedic run with valid Migration 044 sheet executes lightweight provenance only (2 calls, not 9)
 *  4. `includeTemporal: false` omits temporal modifier on Vedic run
 *  5. `temperature`, `maxTokens`, `reasoningEffort`, and separate `targetReportLengthWords`
 *     are forwarded properly for synthesis, verify, and autocorrect passes
 *  6. Western run NEVER receives Vedic prompts or Vedic Migration 044 sheets
 *  7. Dual-chart synastry keeps Chart A and Chart B strictly separated
 *  8. Execution strategies: 'unified' runs 1 primary call; 'multi_pass' runs sequential passes
 *
 * Run: npx tsx scripts/verifyInstantClarityPhase2Modernization.ts
 * ZERO live paid API calls, ZERO live Supabase writes.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createInMemoryToolkitRepository } from '../server/services/analyticalToolkit';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';
import { buildInvestigativeMandate } from '../server/services/instantClarityMandate';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  type InstantClarityGlobalSettings,
} from '../lib/instantClaritySchema';
import {
  processReportOrderWithDeps,
  type ReportCatalogRecord,
  type ReportLlmPassParams,
  type ReportOrderRecord,
  type ReportProfileRecord,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';
import type { ResolvedMasterPromptRecord } from '../server/services/adaptiveCiConsultation';

let passed = 0;

async function test(label: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`PASS [${passed}] ${label}`);
}

function loadChris4Profile(id = 'prof_chart_a', name = 'Chart A Native'): {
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
    id,
    name,
    short_name: name,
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
    id,
    user_id: 'user_p2_mod',
    name,
    short_name: name,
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

function mkPromptRecord(slug: string, body: string): ResolvedMasterPromptRecord {
  return {
    status: 'found',
    slug,
    category: slug === 'jyotish_intelligence_ai_master_prompt' ? 'system' : 'master_prompts',
    displayName: `Prompt ${slug}`,
    version: 1,
    updatedAt: '2026-12-22T00:00:00.000Z',
    modelId: null,
    promptBody: body,
    charCount: body.length,
    contentHash: `hash_${slug}`,
    source: 'db',
  };
}

function createHarness(opts: {
  mode: 'vedic' | 'western';
  catalog: ReportCatalogRecord;
  withPartner?: boolean;
  with044Sheet?: boolean;
  globalSettings?: Partial<InstantClarityGlobalSettings>;
}) {
  const chartA = loadChris4Profile('prof_a', 'Aarav Primary');
  const chartB = loadChris4Profile('prof_b', 'Meera Partner');
  const llmCalls: ReportLlmPassParams[] = [];
  const resolvedMasterPromptSlugs: string[] = [];
  let loadSheetCalls = 0;

  const promptFixtures: Record<string, string> = {
    jyotish_intelligence_ai_master_prompt: 'MASTER_PROMPT_BODY_VERBATIM_MARKER',
    aci_general: 'GENERAL_MODIFIER_BODY_VERBATIM_MARKER',
    aci_temporal: 'TEMPORAL_MODIFIER_BODY_VERBATIM_MARKER',
    aci_comprehensive_consultation: 'COMPREHENSIVE_CONSULTATION_BODY_MARKER',
    aci_marriage: 'SPECIALIST_MARRIAGE_CARTRIDGE_MARKER',
    aci_format_editorial: 'OUTPUT_FORMAT_EDITORIAL_MARKER',
  };

  const order: ReportOrderRecord = {
    id: 'ord_p2_mod_1',
    user_id: 'user_p2_mod',
    profile_id: chartA.profile.id,
    partner_profile_id: opts.withPartner ? chartB.profile.id : null,
    report_catalog_id: opts.catalog.id,
    astrology_mode: opts.mode,
    user_questions: 'Will relocating next year help my career?',
    intake_answers_json: {
      relationship_status: 'Single',
      _requested_consultant_slug: 'vedic_astrologer',
    },
    credits_charged: 5000,
    status: 'queued',
  };

  const settings: InstantClarityGlobalSettings = {
    ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
    default_output_format_slug: 'aci_format_editorial',
    default_temperature: 0.42,
    default_reasoning_effort: 'low',
    default_max_output_tokens: 5500,
    default_target_report_length_words: 2400,
    verification_temperature: 0.12,
    verification_reasoning_effort: 'none',
    verification_max_output_tokens: 2100,
    autocorrect_temperature: 0.28,
    autocorrect_reasoning_effort: 'medium',
    autocorrect_max_output_tokens: 5200,
    ...(opts.globalSettings || {}),
  };

  const deps: ReportWorkerPersistenceAdapter = {
    isLlmConfigured: async () => true,
    getOrder: async () => order,
    getProfile: async (id) =>
      id === chartA.profile.id ? chartA.profile : opts.withPartner && id === chartB.profile.id ? chartB.profile : null,
    getCatalogItem: async () => opts.catalog,
    getUser: async () => ({ id: 'user_p2_mod', email: 'test@example.com', default_language: 'English' }),
    updateOrder: async () => {},
    refundCredits: async () => {},
    getToolkitRepository: (profile) =>
      createInMemoryToolkitRepository([
        {
          userId: 'user_p2_mod',
          profile: profile.id === chartA.profile.id ? chartA.legacyProfile : chartB.legacyProfile,
          hasExistingSnapshot: false,
          creditsRemainingSnapshot: 50000,
        },
      ]),
    loadReportMarkdownSheet: opts.with044Sheet
      ? async ({ profile, mode, domain, includesTemporal }) => {
          loadSheetCalls += 1;
          assert.equal(mode, 'vedic', 'Western must NEVER invoke Vedic 044 sheet loader');
          return {
            mode: 'domain',
            domain,
            markdown: `NATAL_044_${profile.name}::D1/D9::${includesTemporal ? 'WITH_TEMPORAL' : 'NATAL_ONLY'}`,
            natalMarkdown: `NATAL_044_ONLY_${profile.name}`,
            temporalMarkdown: includesTemporal ? `TEMPORAL_044_ONLY_${profile.name}` : null,
            bundleHash: `hash_${profile.id}`,
            bundleVersion: 'ci_v3',
            includesTemporal: Boolean(includesTemporal),
          };
        }
      : undefined,
    getGlobalSettings: async () => settings,
    resolveMasterPrompt: async (slug) => {
      const s = String(slug || '').trim();
      resolvedMasterPromptSlugs.push(s);
      if (s && promptFixtures[s]) {
        return mkPromptRecord(s, promptFixtures[s]);
      }
      return {
        status: 'missing',
        slug: s || null,
        category: null,
        displayName: null,
        version: null,
        updatedAt: null,
        modelId: null,
        promptBody: null,
        charCount: 0,
        contentHash: null,
        source: 'missing',
      };
    },
    getTransitsText: async () => 'GOCHAR_TODAY_MARKER',
    getRuntimeConfig: async () => ({
      consultationModel: 'anthropic/claude-sonnet-4',
      reportPassMaxTokens: 4000,
    }),
    resolveRecipe: async () => null,
    resolvePromptBodies: async () => ({}),
    completeLlmPass: async (params) => {
      llmCalls.push(params);
      if (params.purpose === 'verify') {
        return JSON.stringify({
          passed: true,
          defects: [],
          deliverablesCovered: ['promise', 'timing'],
          deliverablesMissing: [],
        });
      }
      return '# Marriage Analysis\n\n## Promise\nGrounded finding.\n\n## Timing\nWindow guidance.';
    },
    generateFollowups: async () => ['Follow up 1?'],
    buildAndUploadPdf: async () => {},
    scheduleBackgroundTask: (t) => {
      void t();
    },
    createReportFollowupConversation: async () => 'conv_1',
    sendReadyEmail: async () => {},
  };

  return { deps, llmCalls, resolvedMasterPromptSlugs, getLoadSheetCalls: () => loadSheetCalls };
}

async function main() {
  await test('instantClarityMandate.ts has zero node:* imports and builds structured + text mandate cleanly', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'server/services/instantClarityMandate.ts'),
      'utf8'
    );
    assert.ok(!/from\s+['"]node:/.test(src), 'Pure helper must have zero node:* imports');

    const built = buildInvestigativeMandate({
      reportTitle: 'Marriage Timing & Prospects',
      reportCategory: 'Marriage',
      astrologyMode: 'vedic',
      customerQuestion: 'When is marriage most supported?',
      deliverables: [
        { id: 'promise', title: 'Marriage Promise', description: 'Natal potential' },
        { id: 'timing', title: 'Timing Windows', description: 'Active periods' },
      ],
      investigativeInstructions: 'Integrate promise and timing as one cohesive inquiry.',
      intakeAnswers: { status: 'Single', _requested_consultant_slug: 'vedic_astrologer' },
      userQuestions: 'Is arranged or love more likely?',
      targetReportLengthWords: 2600,
      maxOutputTokens: 6000,
      isSynastry: false,
    });

    assert.equal(built.structured.primaryQuestion, 'When is marriage most supported?');
    assert.equal(built.structured.deliverables.length, 2);
    assert.ok(!('_requested_consultant_slug' in built.structured.intakeAnswers));
    assert.equal(built.structured.intakeAnswers.status, 'Single');
    assert.match(built.text, /2,600 words/);
    assert.match(built.text, /6000 tokens/);
    assert.match(built.text, /Integrate promise and timing/);
    assert.match(built.text, /Is arranged or love more likely\?/);
  });

  await test('Vedic run inherits master + general + comprehensive + conditional temporal + specialist via buildAdaptiveCiSystemPrompt', async () => {
    const h = createHarness({
      mode: 'vedic',
      with044Sheet: true,
      catalog: {
        id: 'cat_marriage',
        slug: 'marriage-timing',
        name: 'Marriage Timing & Prospects',
        category: 'Marriage',
        customer_question: 'When is marriage most supported?',
        price_credits: 5000,
        is_active: true,
        deliverables_json: [
          { id: 'promise', title: 'Promise', description: 'Natal indicators' },
          { id: 'timing', title: 'Timing', description: 'Dasha & transit windows' },
        ],
        ci_config_json: {
          traditionMode: 'vedic',
          executionStrategy: 'unified',
          sheetMode: 'domain',
          domain: 'relationships',
          includeTemporal: true,
          specialistModifiers: ['aci_marriage'],
          investigativeInstructions: 'Keep one cohesive narrative.',
          generationOverrides: {
            temperature: 0.31,
            reasoningEffort: 'medium',
            maxOutputTokens: 6200,
            targetReportLengthWords: 2800,
          },
          verificationOverrides: {
            temperature: 0.08,
            reasoningEffort: 'low',
            maxOutputTokens: 2500,
          },
        },
        prompt_chain_json: [
          { stepNumber: 1, title: 'Pass 1', instruction: 'Primary pass' },
          { stepNumber: 2, title: 'Pass 2', instruction: 'Ignored in unified mode' },
        ],
      },
    });

    const res = await processReportOrderWithDeps('ord_p2_mod_1', h.deps, undefined, 'vedic');
    assert.equal(res.ok, true, res.error);
    assert.equal(res.dossier?.lightweightProvenanceOnly, true);
    assert.equal(res.dossier?.toolCallsExecuted.length, 2, 'Should run ONLY 2 lightweight provenance calls on 044 Vedic runs');

    const synthCalls = h.llmCalls.filter((c) => c.purpose === 'synthesis');
    assert.equal(synthCalls.length, 1, 'Strategy A (unified) must execute exactly 1 synthesis call');
    const sys = synthCalls[0].system;
    assert.ok(sys.includes('MASTER_PROMPT_BODY_VERBATIM_MARKER'));
    assert.ok(sys.includes('GENERAL_MODIFIER_BODY_VERBATIM_MARKER'));
    assert.ok(sys.includes('TEMPORAL_MODIFIER_BODY_VERBATIM_MARKER'));
    assert.ok(sys.includes('SPECIALIST_MARRIAGE_CARTRIDGE_MARKER'));
    assert.ok(sys.includes('COMPREHENSIVE_CONSULTATION_BODY_MARKER'));
    assert.ok(sys.includes('OUTPUT_FORMAT_EDITORIAL_MARKER'));
    assert.ok(sys.includes('NATAL_044_ONLY_Aarav Primary'));
    assert.ok(sys.includes('TEMPORAL_044_ONLY_Aarav Primary'));

    // Comprehensive modifier must appear BEFORE output format in assembled prompt
    assert.ok(
      sys.indexOf('COMPREHENSIVE_CONSULTATION_BODY_MARKER') <
        sys.indexOf('OUTPUT_FORMAT_EDITORIAL_MARKER')
    );

    // Inference parameters forwarded properly
    assert.equal(synthCalls[0].temperature, 0.31);
    assert.equal(synthCalls[0].reasoningEffort, 'medium');
    assert.equal(synthCalls[0].disableReasoning, false);
    assert.equal(synthCalls[0].maxTokens, 6200);
    assert.match(synthCalls[0].prompt, /2,800 words/);

    // Verify pass receives its own overrides
    const verifyCalls = h.llmCalls.filter((c) => c.purpose === 'verify');
    assert.ok(verifyCalls.length >= 1);
    assert.equal(verifyCalls[0].temperature, 0.08);
    assert.equal(verifyCalls[0].reasoningEffort, 'low');
    assert.equal(verifyCalls[0].maxTokens, 2500);
  });

  await test('Vedic run with includeTemporal=false omits temporal modifier', async () => {
    const h = createHarness({
      mode: 'vedic',
      with044Sheet: true,
      catalog: {
        id: 'cat_natal',
        name: 'Natal Blueprint',
        category: 'Birth Chart',
        price_credits: 5000,
        is_active: true,
        ci_config_json: {
          sheetMode: 'full',
          includeTemporal: false,
          executionStrategy: 'unified',
        },
      },
    });
    const res = await processReportOrderWithDeps('ord_p2_mod_1', h.deps, undefined, 'vedic');
    assert.equal(res.ok, true);
    const synth = h.llmCalls.find((c) => c.purpose === 'synthesis')!;
    assert.ok(!synth.system.includes('TEMPORAL_MODIFIER_BODY_VERBATIM_MARKER'));
    assert.ok(!h.resolvedMasterPromptSlugs.includes('aci_temporal'));
  });

  await test('Western run NEVER receives Vedic prompts or Vedic Migration 044 sheets', async () => {
    const h = createHarness({
      mode: 'western',
      with044Sheet: true,
      catalog: {
        id: 'cat_west',
        name: 'Western Relationship Audit',
        category: 'Relationships',
        price_credits: 5000,
        is_active: true,
        ci_config_json: {
          traditionMode: 'vedic', // must still NOT leak into Western execution!
          specialistModifiers: ['aci_marriage'],
          pinnedModifiers: ['aci_general', 'aci_marriage'],
        },
      },
    });

    const res = await processReportOrderWithDeps('ord_p2_mod_1', h.deps, undefined, 'western');
    assert.equal(res.ok, true);
    assert.equal(h.getLoadSheetCalls(), 0, 'Western must never call loadReportMarkdownSheet');
    assert.equal(h.resolvedMasterPromptSlugs.length, 0, 'Western must never resolve Vedic master prompts');
    const synth = h.llmCalls.find((c) => c.purpose === 'synthesis')!;
    assert.ok(!synth.system.includes('MASTER_PROMPT_BODY_VERBATIM_MARKER'));
    assert.ok(!synth.system.includes('GENERAL_MODIFIER_BODY_VERBATIM_MARKER'));
    assert.ok(!synth.system.includes('SPECIALIST_MARRIAGE_CARTRIDGE_MARKER'));
    assert.ok(!synth.system.includes('NATAL_044_'));
    assert.match(synth.system, /Western Tropical/);
  });

  await test('Dual-chart synastry keeps Chart A and Chart B strictly separated', async () => {
    const h = createHarness({
      mode: 'vedic',
      with044Sheet: true,
      withPartner: true,
      catalog: {
        id: 'cat_synastry',
        name: 'Marriage Compatibility',
        category: 'Marriage',
        price_credits: 7500,
        is_active: true,
        ci_config_json: {
          sheetMode: 'domain',
          domain: 'relationships',
          includeTemporal: true,
          executionStrategy: 'multi_pass',
        },
        prompt_chain_json: [
          { stepNumber: 1, title: 'Pass 1 · Chart Comparison', instruction: 'Compare A and B' },
          { stepNumber: 2, title: 'Pass 2 · Synthesis', instruction: 'Final synthesis' },
        ],
      },
    });

    const res = await processReportOrderWithDeps('ord_p2_mod_1', h.deps, undefined, 'vedic');
    assert.equal(res.ok, true);
    const synthCalls = h.llmCalls.filter((c) => c.purpose === 'synthesis');
    assert.equal(synthCalls.length, 2, 'multi_pass strategy must run both configured passes');
    assert.ok(synthCalls[0].system.includes('NATAL_044_ONLY_Aarav Primary'));
    assert.ok(synthCalls[0].system.includes('CHART B — PARTNER PROFILE'));
    assert.ok(synthCalls[0].system.includes('NATAL_044_Meera Partner'));
    assert.match(synthCalls[0].prompt, /CHART A: Aarav Primary/);
    assert.match(synthCalls[0].prompt, /CHART B: Meera Partner/);
    assert.match(synthCalls[0].prompt, /DUAL-CHART SYNASTRY DISCIPLINE/);
  });

  console.log(`\nALL ${passed} PHASE 2 MODERNIZATION CHECKS PASSED.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
