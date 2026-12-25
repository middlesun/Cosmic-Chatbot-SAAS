/**
 * Offline Regression Suite: Instant Clarity Final Stabilisation & Completion (§07, §09, §10, §11, §15)
 *
 * Covers all 15 verification scenarios:
 *  1. Package consultation retains configured specialistModifiers & never invokes Custom router
 *  2. Custom Vedic single-domain consultation routes via classifyAdaptiveCiRouting contract ($0 extra debit)
 *  3. Custom Vedic multi-domain consultation + checkpoint reuse across retries without re-routing
 *  4. Missing / empty / unavailable required Specialist Modifier fails closed (REQUIRED_PROMPT_MISSING) + refund
 *  5. Complete promptResolution provenance in trace & compact Diagnostic Summary (zero prompt body leaks)
 *  6. AutoCorrect receives exact originally resolved synthesis methodology as subordinate preservation framework
 *  7. Customer questions, intake context, deliverables & follow-up orchestration_meta preserved
 *  8. Compact exception-based partition verification contract intact
 *  9. Bounded overflow continuation RECOVERS unreported defects when continuation sets coverageIncomplete=false
 * 10. Bounded overflow continuation FAILS CLOSED when continuation still overflows or omits explicit false
 * 11. Bounded narrower section-preserving repartitioning on unrecovered multi-section truncation
 * 12. Adjudication contradiction non-discard & bounded adjudication continuation
 * 13. Post-correction verification parity with initial pass overflow continuation
 * 14. Accurate routing/verification telemetry & $0 extra customer charge
 * 15. Dual-chart separation, temporal evidence preservation & zero secret/prompt leakage in Diagnostic Summary
 *
 * ZERO live DB, LLM API spend, or external network calls.
 * Run: npx tsx scripts/verifyInstantClarityCompletion.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  buildReportOrderDiagnosticSummary,
  isWesternReportCatalogConfig,
  resolveEffectiveInstantClarityConfig,
  type ConsultationDeliverable,
  type ReportOrderTrace,
} from '../lib/instantClaritySchema';
import {
  checkVedicReportPromptReadiness,
  invalidatePromptReadinessCache,
  placeBatchOrdersWithDeps,
  placeSingleOrderWithDeps,
  type CheckoutPersistenceAdapter,
} from '../server/services/instantClarityCheckout';
import {
  DEFAULT_ADAPTIVE_CI_CONFIG,
  type AdaptiveCiConfig,
} from '../server/services/platformSettings';
import type { AdaptiveCiRoutingInput, AdaptiveCiRoutingResult } from '../server/services/intentRouter';
import {
  MAX_AUTOCORRECT_METHODOLOGY_CHARS,
  MAX_PARTITION_SUBSPLIT_DEPTH,
  MAX_TOTAL_SUBCHUNKS_PER_PASS,
  VerificationPipelineError,
  buildAutoCorrectMethodologyPreservationBlock,
  verifyAndAutoCorrectConsultation,
} from '../server/services/instantClarityVerification';
import type { ResolvedMasterPromptRecord } from '../server/services/adaptiveCiConsultation';
import { createInMemoryToolkitRepository } from '../server/services/analyticalToolkit';
import {
  handleReportQueueMessage,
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
  { id: 'core_analysis', title: 'Core Analysis', description: 'Primary chart assessment', required_for_verifier: true },
  { id: 'timing_windows', title: 'Timing Windows', description: 'Dasha & Gochar guidance', required_for_verifier: true },
];

const CLEAN_DRAFT = `# Personal Strategic Consultation (Vedic Sidereal)

## Core Analysis
Chart A shows balanced 10th-house and 7th-house structural indicators kept strictly separate from Chart B.

## Timing Windows
During the active 2026-2028 Jupiter MD / Saturn AD window, measured qualitative pacing themes emerge without guaranteed outcomes.

## Personal Question Response
Addressing your specific question on 2027 transition planning: align practical commitments with your readiness.
`;

const CAPSULE =
  'This qualitative Vedic Sidereal review examines Chart A and Chart B separately across structural placements and active 2026-2028 Jupiter MD / Saturn AD timing windows. Supportive themes and honest constraints remain separate without probability claims, composite scores, or medical advice. Chart Version: A:v2|B:v2.';

const MULTI_SECTION_EVIDENCE = [
  '=== CHART A (PRIMARY PROFILE: Ananya) ===',
  '## D1 Planetary Positions & Ascendant\n' + 'Sun Aries 10 deg; Moon Taurus 12 deg; Jupiter Cancer 15 deg.\n'.repeat(65),
  '## D9 Navamsa Assessment\n' + 'D9 Lagna Pisces; Venus Libra 7th house qualitative note.\n'.repeat(65),
  '## D10 Dasamsa Career Structure\n' + 'D10 Lagna Capricorn; Saturn Aquarius 2nd house steady effort.\n'.repeat(65),
  '=== CHART B (PARTNER PROFILE: Rohan) ===',
  '## Temporal Stack & Vimshottari Dasha (2026-2028)\n' + 'Active Jupiter MD / Saturn AD [2026-01-01, 2028-06-01); Jupiter transit Cancer.\n'.repeat(65),
].join('\n\n');

function mkPrompt(slug: string, body: string, version = 4): ResolvedMasterPromptRecord {
  return {
    status: 'found',
    slug,
    category: 'adaptive_ci',
    displayName: slug,
    version,
    updatedAt: '2026-12-20T00:00:00.000Z',
    modelId: null,
    promptBody: body,
    charCount: body.length,
    contentHash: `hash_${slug}_v${version}`,
    source: 'db',
  };
}

function mkMissingPrompt(slug: string): ResolvedMasterPromptRecord {
  return {
    status: 'missing',
    slug,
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
}

function mkProfile(id: string, name: string): ReportProfileRecord {
  return {
    id,
    user_id: 'usr_comp',
    name,
    short_name: name,
    is_default: id === 'prof_a',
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
    life_context_json: { current_role: 'Product leader' } as unknown as ReportProfileRecord['life_context_json'],
  };
}

function mkAdaptiveConfig(enabledSlugs: string[], maxSpecialists = 2): AdaptiveCiConfig {
  return {
    ...DEFAULT_ADAPTIVE_CI_CONFIG,
    jev_enabled: true,
    max_specialists: maxSpecialists,
    cartridges: DEFAULT_ADAPTIVE_CI_CONFIG.cartridges.map((c) => ({
      ...c,
      enabled: c.mandatory || enabledSlugs.includes(c.slug),
      published: c.mandatory || enabledSlugs.includes(c.slug),
    })),
  };
}

function mkRoutingResult(selected: string[], costUsd = 0.0004): AdaptiveCiRoutingResult {
  return {
    source: 'jev',
    jevAttempted: true,
    model: 'typesafe/jev-1.14',
    endpoint: 'https://openrouter.ai/api/v1/decisions',
    catalogueVersion: 'cat_v1_test',
    eligibleSlugs: ['aci_career', 'aci_marriage', 'aci_children'],
    eligibleCatalogue: [],
    rawResponse: { selected },
    rawClassifiedSlugs: selected,
    selectedSpecialistSlugs: selected,
    excludedByLimitSlugs: [],
    intent: 'TEMPORAL_PREDICTIVE',
    legacyIntent: 'TIMING',
    fluency: 'guided_bridge',
    nativeConfidence: { primarySpecialist: 0.91, secondarySpecialist: 0.84, intent: 0.89, fluency: 0.8 },
    latencyMs: 145,
    routingCallsCount: 1,
    estimatedCostUsd: costUsd,
    costBasis: 'reported',
    fallbackUsed: false,
    fallbackReason: null,
    error: null,
    historyTurnsCount: 0,
    questionLength: 64,
    maxSpecialistsApplied: 2,
  };
}

function createWorkerHarness(opts: {
  order: ReportOrderRecord;
  catalogItem: ReportCatalogRecord;
  promptBodies: Record<string, ResolvedMasterPromptRecord>;
  withPartner?: boolean;
  adaptiveConfig?: AdaptiveCiConfig;
  routeFn?: (input: AdaptiveCiRoutingInput) => Promise<AdaptiveCiRoutingResult>;
  onAutoCorrectPrompt?: (prompt: string, system: string) => void;
  forceAutoCorrectOnce?: boolean;
  verificationMode?: 'deterministic_only' | 'full_llm_verify_autocorrect';
  evidenceMarkdown?: string;
  synthesisHandler?: (callIndex: number, prompt: string) => {
    text: string;
    finishReason?: string | null;
  };
}) {
  const savedTraces: ReportOrderTrace[] = [];
  const refunded: number[] = [];
  const synthesisSystems: string[] = [];
  const routingInputs: AdaptiveCiRoutingInput[] = [];
  let followUpPayload: Record<string, unknown> | null = null;
  let verifyCount = 0;
  let synthesisCount = 0;
  let adjudicationCount = 0;
  let autoCorrectCount = 0;

  const profileA = mkProfile('prof_a', 'Ananya');
  const profileB = mkProfile('prof_b', 'Rohan');
  const toolkitRepo = createInMemoryToolkitRepository([]);

  const adapter: ReportWorkerPersistenceAdapter = {
    isLlmConfigured: async () => true,
    getOrder: async () => opts.order,
    getProfile: async (id) => (id === 'prof_b' ? profileB : profileA),
    getCatalogItem: async () => opts.catalogItem,
    getUser: async () => ({ id: 'usr_comp', email: 'ananya@example.com', full_name: 'Ananya' }),
    updateOrder: async (_id, fields) => {
      Object.assign(opts.order, fields);
    },
    refundCredits: async ({ amount }) => {
      refunded.push(amount);
    },
    getToolkitRepository: () => toolkitRepo,
    loadReportMarkdownSheet: async () => ({
      mode: 'domain',
      domain: 'career',
      markdown: opts.evidenceMarkdown ?? MULTI_SECTION_EVIDENCE,
      natalMarkdown: '## D1 Chart\nSun Aries 10 deg; Jupiter Cancer 15 deg.',
      temporalMarkdown: '## Temporal Stack\nActive 2026-2028 Jupiter MD / Saturn AD.',
      bundleHash: 'bundle_hash_comp',
      bundleVersion: 'bundle_v2',
      includesTemporal: true,
    }),
    getGlobalSettings: async () => ({
      ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
      verification_mode: opts.verificationMode ?? 'full_llm_verify_autocorrect',
      trace_retention_days: 90,
      verifier_context_budget_chars: 120_000,
    }),
    resolveMasterPrompt: async (slug) => {
      if (!slug) return mkMissingPrompt('');
      return opts.promptBodies[slug] || mkMissingPrompt(slug);
    },
    getAdaptiveCiConfig: async () => opts.adaptiveConfig ?? mkAdaptiveConfig(['aci_career', 'aci_marriage', 'aci_children']),
    routeCustomSpecialists: async (input) => {
      routingInputs.push(input);
      if (opts.routeFn) return opts.routeFn(input);
      return mkRoutingResult(['aci_career']);
    },
    getTransitsText: async () => 'Gochar Jupiter transit Cancer',
    getRuntimeConfig: async () => ({ consultationModel: 'test/main-model', reportPassMaxTokens: 4096 }),
    resolveRecipe: async () => null,
    resolvePromptBodies: async () => ({}),
    completeLlmPass: async () => CLEAN_DRAFT,
    completeLlmPassWithUsage: async ({ purpose, system, prompt }) => {
      if (purpose === 'synthesis') {
        synthesisCount += 1;
        synthesisSystems.push(system);
        const custom = opts.synthesisHandler?.(synthesisCount, prompt);
        return {
          text: custom?.text ?? CLEAN_DRAFT,
          model: 'test/main-model',
          durationMs: 110,
          promptTokens: 1_500,
          completionTokens: 450,
          totalTokens: 1_950,
          costUsd: 0.003,
          finishReason: custom?.finishReason ?? 'stop',
        };
      }
      if (purpose === 'autocorrect') {
        autoCorrectCount += 1;
        opts.onAutoCorrectPrompt?.(prompt, system);
        return {
          text: CLEAN_DRAFT,
          model: 'test/autocorrect-model',
          durationMs: 100,
          promptTokens: 1_200,
          completionTokens: 420,
          totalTokens: 1_620,
          costUsd: 0.0025,
        };
      }
      if (purpose === 'adjudication') {
        adjudicationCount += 1;
      }
      verifyCount += 1;
      if (opts.forceAutoCorrectOnce && verifyCount === 1) {
        return {
          text: JSON.stringify({
            passed: false,
            defectsFound: [{ code: 'tone_violation', severity: 'major', message: 'Tighten wording in Core Analysis.' }],
            correctiveInstructions: 'Refine Core Analysis tone while keeping personal context.',
            reportSummaryCapsule: '',
          }),
          model: 'test/verifier-model',
          durationMs: 90,
          promptTokens: 900,
          completionTokens: 180,
          totalTokens: 1_080,
          costUsd: 0.001,
        };
      }
      return {
        text: JSON.stringify({
          passed: true,
          defectsFound: [],
          correctiveInstructions: '',
          reportSummaryCapsule: CAPSULE,
        }),
        model: 'test/verifier-model',
        durationMs: 80,
        promptTokens: 900,
        completionTokens: 160,
        totalTokens: 1_060,
        costUsd: 0.001,
      };
    },
    generateFollowups: async () => ['How do 2027 windows compare?'],
    buildAndUploadPdf: async () => {},
    scheduleBackgroundTask: () => {},
    createReportFollowupConversation: async ({ suggestionsPayload }) => {
      followUpPayload = suggestionsPayload;
      return 'convo_comp_1';
    },
    sendReadyEmail: async () => {},
    saveOrderTrace: async (trace) => {
      savedTraces.push(trace);
    },
  };

  return {
    adapter,
    savedTraces,
    refunded,
    synthesisSystems,
    routingInputs,
    getFollowUpPayload: () => followUpPayload,
    getCallCounts: () => ({
      synthesisCount,
      verifyCount,
      adjudicationCount,
      autoCorrectCount,
    }),
  };
}

function basePromptBodies(extra?: Record<string, ResolvedMasterPromptRecord>): Record<string, ResolvedMasterPromptRecord> {
  return {
    jyotish_intelligence_ai_master_prompt: mkPrompt('jyotish_intelligence_ai_master_prompt', 'SECRET_MASTER_DOCTRINE_XYZ'),
    aci_general: mkPrompt('aci_general', 'SECRET_GENERAL_MODIFIER_XYZ'),
    aci_temporal: mkPrompt('aci_temporal', 'SECRET_TEMPORAL_MODIFIER_XYZ'),
    aci_comprehensive_consultation: mkPrompt('aci_comprehensive_consultation', 'SECRET_COMPREHENSIVE_MODIFIER_XYZ'),
    aci_format_editorial: mkPrompt('aci_format_editorial', 'SECRET_OUTPUT_FORMAT_XYZ'),
    aci_career: mkPrompt('aci_career', 'SECRET_SPECIALIST_CAREER_DOCTRINE'),
    aci_marriage: mkPrompt('aci_marriage', 'SECRET_SPECIALIST_MARRIAGE_DOCTRINE'),
    aci_children: mkPrompt('aci_children', 'SECRET_SPECIALIST_CHILDREN_DOCTRINE'),
    ...extra,
  };
}

async function main() {
  // 1. Package consultation retains configured specialistModifiers & never invokes Custom router
  await test('1. Package consultation keeps configured specialistModifiers untouched & skips Custom router', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_pkg_1',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_pkg',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'When should I switch jobs?',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_pkg',
      slug: 'career-blueprint',
      name: 'Career Blueprint',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      is_custom_order_template: false,
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'career',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: ['aci_career'],
      },
    };
    const h = createWorkerHarness({ order, catalogItem, promptBodies: basePromptBodies() });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, true);
    assert.equal(h.routingInputs.length, 0, 'Package order must NEVER invoke Custom router');
    assert.ok(h.synthesisSystems[0].includes('SECRET_SPECIALIST_CAREER_DOCTRINE'));
    const trace = h.savedTraces[h.savedTraces.length - 1];
    assert.equal(trace.promptResolution?.selectionSource, 'package_config');
    assert.deepEqual(trace.promptResolution?.requestedSlugs, ['aci_career']);
    assert.deepEqual(trace.promptResolution?.selectedSlugs, ['aci_career']);
    assert.equal(trace.resolvedConfig.sources.specialistModifiers, 'override');
  });

  // 2. Custom Vedic single-domain routing + $0 extra charge
  await test('2. Custom Vedic single-domain consultation routes via JEV contract with $0 extra charge', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_cust_1',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      partner_profile_id: 'prof_b',
      report_catalog_id: 'cat_cust',
      status: 'queued',
      credits_charged: 10000,
      astrology_mode: 'vedic',
      user_questions: 'Should I take the executive VP offer in 2027?',
      custom_question_text: 'Evaluating relocation and leadership transition.',
      intake_answers_json: { current_stage: 'Mid-career pivot' },
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_cust',
      slug: 'custom-consultation-template',
      name: 'Custom Consultation',
      category: 'Custom',
      price_credits: 10000,
      is_active: true,
      is_custom_order_template: true,
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: [],
      },
    };
    const h = createWorkerHarness({
      order,
      catalogItem,
      promptBodies: basePromptBodies(),
      withPartner: true,
      routeFn: async () => mkRoutingResult(['aci_career'], 0.00042),
    });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, true);
    assert.equal(h.routingInputs.length, 1);
    assert.ok(h.routingInputs[0].userPrompt.includes('executive VP offer in 2027'));
    assert.ok(h.routingInputs[0].userPrompt.includes('Mid-career pivot'));
    assert.ok(h.routingInputs[0].userPrompt.includes('Dual-chart / partner synastry'));
    assert.ok(h.synthesisSystems[0].includes('SECRET_SPECIALIST_CAREER_DOCTRINE'));
    assert.equal(order.credits_charged, 10000, 'Customer must NOT be charged extra for routing');
    assert.deepEqual(h.refunded, []);
    const trace = h.savedTraces[h.savedTraces.length - 1];
    assert.equal(trace.promptResolution?.selectionSource, 'custom_routing');
    assert.deepEqual(trace.promptResolution?.selectedSlugs, ['aci_career']);
    assert.equal(trace.resolvedConfig.sources.specialistModifiers, 'custom_routing');
    const summary = buildReportOrderDiagnosticSummary(trace);
    assert.equal(summary.cost.byPurpose.routingUsd, 0.00042);
    assert.equal(summary.promptResolution?.routingSummary?.source, 'jev');
  });

  // 3. Custom multi-domain + checkpoint reuse across retry
  await test('3. Custom Vedic multi-domain persists routing in checkpoint and reuses on retry without re-calling router', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_cust_multi',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_cust_multi',
      status: 'queued',
      credits_charged: 12000,
      astrology_mode: 'vedic',
      user_questions: 'How will my marriage and career evolve together in 2027?',
      checkpoint_json: {
        version: 1,
        stageKey: 'primary_pass_1',
        updatedAt: '2026-12-20T00:00:00.000Z',
        primaryStepsValid: false,
        primaryCompletedCount: 0,
        expectedPrimarySteps: 1,
        customSpecialistRouting: {
          selectedSlugs: ['aci_marriage', 'aci_career'],
          routingSummary: mkRoutingResult(['aci_marriage', 'aci_career'], 0.0005),
          resolvedAt: '2026-12-20T00:00:00.000Z',
        },
      },
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_cust_multi',
      slug: 'custom-consultation-template',
      name: 'Custom Consultation',
      category: 'Custom',
      price_credits: 12000,
      is_active: true,
      is_custom_order_template: true,
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: [],
      },
    };
    const h = createWorkerHarness({ order, catalogItem, promptBodies: basePromptBodies() });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, true);
    assert.equal(h.routingInputs.length, 0, 'Retry with checkpoint MUST NOT re-invoke router');
    assert.ok(h.synthesisSystems[0].includes('SECRET_SPECIALIST_MARRIAGE_DOCTRINE'));
    assert.ok(h.synthesisSystems[0].includes('SECRET_SPECIALIST_CAREER_DOCTRINE'));
    const trace = h.savedTraces[h.savedTraces.length - 1];
    assert.equal(trace.promptResolution?.routingSummary?.reusedFromCheckpoint, true);
    assert.deepEqual(trace.promptResolution?.selectedSlugs, ['aci_marriage', 'aci_career']);
    const meta = (h.getFollowUpPayload()?.orchestration_meta || {}) as Record<string, unknown>;
    assert.equal(meta.specialistSelectionSource, 'custom_routing');
    assert.deepEqual(meta.selectedSpecialistSlugs, ['aci_marriage', 'aci_career']);
  });

  // 4. Missing & empty required Specialist Modifier fail-safe + atomic refund
  await test('4. Missing or empty required Package Specialist Modifier fails closed with REQUIRED_PROMPT_MISSING and refund', async () => {
    for (const badRecord of [
      mkMissingPrompt('aci_children'),
      mkPrompt('aci_children', '   '),
    ]) {
      const order: ReportOrderRecord = {
        id: 'ord_missing_spec',
        user_id: 'usr_comp',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_miss',
        status: 'queued',
        credits_charged: 15000,
        astrology_mode: 'vedic',
      };
      const catalogItem: ReportCatalogRecord = {
        id: 'cat_miss',
        slug: 'parenthood',
        name: 'Parenthood',
        category: 'Family',
        price_credits: 15000,
        is_active: true,
        deliverables_json: DELIVERABLES,
        ci_config_json: {
          sheetMode: 'domain',
          includeTemporal: true,
          executionStrategy: 'unified',
          specialistModifiers: ['aci_children'],
        },
      };
      const h = createWorkerHarness({
        order,
        catalogItem,
        promptBodies: basePromptBodies({ aci_children: badRecord }),
      });
      const res = await processReportOrderWithDeps(order.id, h.adapter);
      assert.equal(res.ok, false);
      assert.equal(res.errorCode, 'REQUIRED_PROMPT_MISSING');
      assert.deepEqual(h.refunded, [15000], 'Must refund atomically when required prompt fails');
      assert.equal(h.synthesisSystems.length, 0, 'Must NOT silently run synthesis with generic astrology');
      const trace = h.savedTraces[h.savedTraces.length - 1];
      const summary = buildReportOrderDiagnosticSummary(trace);
      if (badRecord.status === 'missing') {
        assert.deepEqual(summary.promptResolution?.missingRequiredSlugs, ['aci_children']);
      } else {
        assert.deepEqual(summary.promptResolution?.emptyRequiredSlugs, ['aci_children']);
      }
    }
  });

  // 5 & 6 & 7 & 15. AutoCorrect receives original resolved methodology + zero prompt leakage in Diagnostic Summary
  await test('5-7 & 15. AutoCorrect receives exact original synthesis methodology; Diagnostic Summary leaks ZERO prompt bodies', async () => {
    let capturedAcPrompt = '';
    let capturedAcSystem = '';
    const order: ReportOrderRecord = {
      id: 'ord_ac_meth',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_ac',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'Should I take the role before June 2027?',
      intake_answers_json: { role_goal: 'VP Engineering' },
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_ac',
      slug: 'career-timing',
      name: 'Career Timing',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: ['aci_career'],
        outputFormatSlug: 'aci_format_editorial',
      },
    };
    const h = createWorkerHarness({
      order,
      catalogItem,
      promptBodies: basePromptBodies(),
      forceAutoCorrectOnce: true,
      onAutoCorrectPrompt: (prompt, system) => {
        capturedAcPrompt = prompt;
        capturedAcSystem = system;
      },
    });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, true);
    assert.ok(capturedAcSystem.includes('Preserve valid discovery, interpretative depth, editorial quality and intended scope'));
    assert.ok(capturedAcPrompt.includes('SUBORDINATE PRESERVATION FRAMEWORK'));
    assert.ok(capturedAcPrompt.includes('SECRET_MASTER_DOCTRINE_XYZ'));
    assert.ok(capturedAcPrompt.includes('SECRET_GENERAL_MODIFIER_XYZ'));
    assert.ok(capturedAcPrompt.includes('SECRET_SPECIALIST_CAREER_DOCTRINE'));
    assert.ok(capturedAcPrompt.includes('SECRET_TEMPORAL_MODIFIER_XYZ'));
    assert.ok(capturedAcPrompt.includes('SECRET_COMPREHENSIVE_MODIFIER_XYZ'));
    assert.ok(capturedAcPrompt.includes('SECRET_OUTPUT_FORMAT_XYZ'));
    assert.ok(capturedAcPrompt.includes('Should I take the role before June 2027?'));
    assert.ok(capturedAcPrompt.includes('VP Engineering'));

    const trace = h.savedTraces[h.savedTraces.length - 1];
    assert.equal(trace.promptResolution?.autoCorrectMethodologyDelivered, true);
    assert.ok(trace.promptResolution?.autoCorrectMethodologyKeys?.includes('specialist:aci_career'));

    const summary = buildReportOrderDiagnosticSummary(trace);
    const summaryStr = JSON.stringify(summary);
    assert.ok(!summaryStr.includes('SECRET_MASTER_DOCTRINE_XYZ'), 'Diagnostic summary must NEVER leak prompt bodies');
    assert.ok(!summaryStr.includes('SECRET_SPECIALIST_CAREER_DOCTRINE'), 'Diagnostic summary must NEVER leak specialist bodies');
    assert.equal(summary.promptResolution?.autoCorrectMethodologyDelivered, true);
    assert.ok(summary.exclusions.includes('full_prompts_and_prompt_components'));
  });

  // 9. Bounded overflow continuation RECOVERS unreported material findings
  await test('9. Bounded overflow continuation recovers unreported defects when continuation explicitly sets coverageIncomplete=false', async () => {
    const stages: string[] = [];
    let acPrompt = '';
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: MULTI_SECTION_EVIDENCE,
      deliverables: DELIVERABLES,
      reportTitle: 'Parenthood & Career Review',
      astrologyMode: 'vedic',
      chartVersion: 'A:v2|B:v2',
      contextBudgetChars: 9_500,
      overflowStrategy: 'multi_pass_section_preserving',
      maxAutoCorrectPasses: 1,
      completeLlm: async (p) => {
        stages.push(p.stage || '');
        if (p.stage === 'verify_initial_chunk_1') {
          return {
            text: JSON.stringify({
              passed: false,
              defectsFound: [{ code: 'factual_grounding', severity: 'major', message: 'Defect 1 from chunk 1 initial.' }],
              coverageIncomplete: true,
              overflowCount: 1,
              correctiveInstructions: 'Fix defect 1.',
              reportSummaryCapsule: '',
            }),
            totalTokens: 100,
          };
        }
        if (p.stage === 'verify_initial_chunk_1_cont_1') {
          assert.ok(p.prompt.includes('BOUNDED OVERFLOW CONTINUATION (1 OF 1)'));
          assert.ok(p.prompt.includes('Defect 1 from chunk 1 initial'));
          return {
            text: JSON.stringify({
              passed: false,
              defectsFound: [{ code: 'nakshatra_lord_error', severity: 'major', message: 'Defect 2 recovered in continuation.' }],
              coverageIncomplete: false,
              overflowCount: 0,
              correctiveInstructions: 'Fix defect 2.',
              reportSummaryCapsule: '',
            }),
            totalTokens: 100,
          };
        }
        if (p.stage === 'autocorrect_pass_1') {
          acPrompt = p.prompt;
          return { text: CLEAN_DRAFT, totalTokens: 120 };
        }
        if (p.stage?.startsWith('adjudicate_global')) {
          return {
            text: JSON.stringify({
              passed: false,
              defectsFound: [
                { code: 'factual_grounding', severity: 'major', message: 'Defect 1 from chunk 1 initial.' },
                { code: 'nakshatra_lord_error', severity: 'major', message: 'Defect 2 recovered in continuation.' },
              ],
              correctiveInstructions: 'Fix defects 1 and 2.',
              reportSummaryCapsule: '',
            }),
            totalTokens: 100,
          };
        }
        return {
          text: JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: CAPSULE }),
          totalTokens: 80,
        };
      },
    });
    assert.ok(stages.includes('verify_initial_chunk_1_cont_1'), 'Expected bounded continuation stage');
    assert.ok(acPrompt.includes('Defect 1 from chunk 1 initial'), 'Must preserve initial defect');
    assert.ok(acPrompt.includes('Defect 2 recovered in continuation'), 'Must preserve recovered continuation defect');
    assert.ok(!acPrompt.includes('Incomplete verification coverage'), 'Recovered overflow must NOT leave false coverage_gap');
    assert.equal(res.verificationJson.passed, true);
  });

  // 10. Bounded overflow continuation FAILS CLOSED when continuation omits explicit false
  await test('10. Overflow continuation fails closed when continuation omits explicit coverageIncomplete=false', async () => {
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: MULTI_SECTION_EVIDENCE,
        deliverables: DELIVERABLES,
        reportTitle: 'Test Fail Closed',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        contextBudgetChars: 9_500,
        overflowStrategy: 'multi_pass_section_preserving',
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          if (p.stage === 'verify_initial_chunk_1' || p.stage === 'verify_post_correction_chunk_1') {
            return {
              text: JSON.stringify({ passed: false, defectsFound: [], coverageIncomplete: true, overflowCount: 2, reportSummaryCapsule: '' }),
              totalTokens: 80,
            };
          }
          if (p.stage === 'verify_initial_chunk_1_cont_1' || p.stage === 'verify_post_correction_chunk_1_cont_1') {
            // Deliberately omits coverageIncomplete: false
            return {
              text: JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: '' }),
              totalTokens: 80,
            };
          }
          if (p.stage === 'autocorrect_pass_1') return { text: CLEAN_DRAFT, totalTokens: 80 };
          return {
            text: JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: CAPSULE }),
            totalTokens: 80,
          };
        },
      });
    } catch (err) {
      caught = err;
    }
    assert.ok(caught instanceof VerificationPipelineError);
    assert.equal(caught.code, 'VERIFICATION_DEFECTS_UNRESOLVED');
    assert.ok(caught.details.remainingDefects.some((d) => d.code === 'coverage_gap'));
  });

  // 11. Narrower section-preserving sub-partitioning on unrecovered multi-section truncation
  await test('11. Unrecovered truncation on multi-section partition triggers bounded sub-partitioning (depth<=1)', async () => {
    const calledStages: string[] = [];
    const res = await verifyAndAutoCorrectConsultation({
      draftMarkdown: CLEAN_DRAFT,
      groundedEvidenceBrief: MULTI_SECTION_EVIDENCE,
      deliverables: DELIVERABLES,
      reportTitle: 'Subsplit Test',
      astrologyMode: 'vedic',
      chartVersion: 'A:v2|B:v2',
      // Budget chosen so Chunk 1 bundles >=2 sections (D1 + D9) while still overflowing total
      contextBudgetChars: 13_500,
      overflowStrategy: 'multi_pass_section_preserving',
      maxVerifierRetries: 1,
      verifyMaxTokens: 8_192,
      completeLlm: async (p) => {
        calledStages.push(p.stage || '');
        if (p.stage === 'verify_initial_chunk_1') {
          return {
            text: '{"passed":false',
            finishReason: 'length',
            completionTokens: 8_192,
            totalTokens: 16_000,
          };
        }
        return {
          text: JSON.stringify({ passed: true, defectsFound: [], claimAttributions: [], reportSummaryCapsule: p.purpose === 'adjudicate' ? CAPSULE : '' }),
          totalTokens: 90,
        };
      },
    });
    assert.equal(res.verificationJson.passed, true);
    assert.ok(calledStages.some((s) => s.includes('_chunk_1_sub_1')), `Expected _sub_1 stage, got: ${calledStages.join(', ')}`);
    assert.ok(calledStages.some((s) => s.includes('_chunk_1_sub_2')), `Expected _sub_2 stage, got: ${calledStages.join(', ')}`);
    assert.equal(MAX_PARTITION_SUBSPLIT_DEPTH, 1);
    assert.equal(MAX_TOTAL_SUBCHUNKS_PER_PASS, 8);
  });

  // 12. Adjudication continuation recovers cleanly only when explicit false & preserves contradictions
  await test('12. Global adjudication continuation preserves contradictions and clears overflow only on explicit false', async () => {
    const stages: string[] = [];
    let caught: unknown = null;
    try {
      await verifyAndAutoCorrectConsultation({
        draftMarkdown: CLEAN_DRAFT,
        groundedEvidenceBrief: MULTI_SECTION_EVIDENCE,
        deliverables: DELIVERABLES,
        reportTitle: 'Adjudication Continuation',
        astrologyMode: 'vedic',
        chartVersion: 'A:v2|B:v2',
        contextBudgetChars: 9_500,
        overflowStrategy: 'multi_pass_section_preserving',
        maxAutoCorrectPasses: 1,
        completeLlm: async (p) => {
          stages.push(p.stage || '');
          if (p.stage === 'verify_initial_chunk_1' || p.stage === 'verify_post_correction_chunk_1') {
            return {
              text: JSON.stringify({
                passed: false,
                defectsFound: [],
                claimAttributions: [{ claim: 'Chart A D1 contradicts D9 Mars placement', status: 'contradicted', evidenceSection: 'Chart A D1' }],
                reportSummaryCapsule: '',
              }),
              totalTokens: 80,
            };
          }
          if (p.stage === 'adjudicate_global' || p.stage === 'adjudicate_post_correction') {
            return {
              text: JSON.stringify({
                passed: true,
                defectsFound: [],
                coverageIncomplete: true,
                overflowCount: 1,
                reportSummaryCapsule: '',
              }),
              totalTokens: 80,
            };
          }
          if (p.stage === 'adjudicate_global_cont_1' || p.stage === 'adjudicate_post_correction_cont_1') {
            return {
              text: JSON.stringify({
                passed: true,
                defectsFound: [],
                coverageIncomplete: false,
                overflowCount: 0,
                reportSummaryCapsule: '',
              }),
              totalTokens: 80,
            };
          }
          if (p.stage === 'autocorrect_pass_1') return { text: CLEAN_DRAFT, totalTokens: 80 };
          return {
            text: JSON.stringify({ passed: true, defectsFound: [], reportSummaryCapsule: CAPSULE }),
            totalTokens: 80,
          };
        },
      });
    } catch (err) {
      caught = err;
    }
    assert.ok(stages.includes('adjudicate_global_cont_1'), 'Expected adjudication continuation call');
    assert.ok(caught instanceof VerificationPipelineError, 'Unresolved contradiction must NEVER be erased');
    assert.ok(
      caught.details.remainingDefects.some((d) => /contradiction/i.test(d.message)),
      'Must preserve contradicted claim blocker'
    );
    assert.ok(
      !caught.details.remainingDefects.some((d) => d.code === 'coverage_gap'),
      'Recovered adjudication overflow must NOT leave false coverage_gap'
    );
  });

  // 13. Methodology preservation: 96k allowance avoids silent truncation & flags pathological overflow
  await test('13. buildAutoCorrectMethodologyPreservationBlock preserves realistic ~55k stack intact and flags overflow non-silently', () => {
    const realistic = buildAutoCorrectMethodologyPreservationBlock({
      masterPrompt: 'M'.repeat(12_000),
      generalModifier: 'G'.repeat(10_000),
      specialistModifiers: [
        { slug: 'aci_career', label: 'Career', body: 'C'.repeat(9_000) },
        { slug: 'aci_business', label: 'Business', body: 'B'.repeat(9_000) },
      ],
      temporalModifier: 'T'.repeat(8_000),
      comprehensiveModifier: 'P'.repeat(4_000),
      outputFormat: 'F'.repeat(3_000),
    });
    assert.equal(realistic.truncated, false, 'Realistic 55k Vedic stack must NOT truncate');
    assert.deepEqual(realistic.truncatedKeys, []);
    assert.equal(realistic.totalRawChars, 55_000);
    assert.equal(realistic.totalRenderedChars, 55_000);
    assert.ok(!realistic.block.includes('METHODOLOGY BUDGET NOTICE'));

    const huge = 'X'.repeat(60_000);
    const overflow = buildAutoCorrectMethodologyPreservationBlock({
      masterPrompt: huge,
      generalModifier: 'GENERAL_OK',
      specialistModifiers: [{ slug: 'aci_career', label: 'Career', body: huge }],
      temporalModifier: 'TEMPORAL_OK',
      comprehensiveModifier: 'COMP_OK',
      outputFormat: 'FORMAT_OK',
    });
    assert.equal(overflow.truncated, true, 'Pathological 120k+ stack must flag truncated=true');
    assert.ok(overflow.truncatedKeys.includes('master_prompt'));
    assert.ok(overflow.truncatedKeys.includes('specialist:aci_career'));
    assert.ok(!overflow.truncatedKeys.includes('general_modifier'), 'Small sections must NOT be shrunk');
    assert.ok(overflow.block.includes('SUBORDINATE PRESERVATION FRAMEWORK'));
    assert.ok(overflow.block.includes('METHODOLOGY BUDGET NOTICE'));
    assert.ok(overflow.block.includes('GENERAL_OK'));
    assert.ok(overflow.block.includes('TEMPORAL_OK'));
    assert.ok(
      overflow.block.length <= MAX_AUTOCORRECT_METHODOLOGY_CHARS + 1_200,
      `Expected bounded preservation block, got ${overflow.block.length} chars`
    );
  });

  // 14. Vedic-exclusive checkout rejects Western single, batch & Western template BEFORE debit
  await test('14. Checkout rejects Western requests and Western templates before debit/activation and defaults omitted mode to vedic', async () => {
    let debitCalls = 0;
    let activateCalls = 0;
    let insertCalls = 0;
    const makeCheckoutDeps = (opts?: { westernTemplate?: boolean }): CheckoutPersistenceAdapter => ({
      isLlmConfigured: async () => true,
      isAstrologyApiConfigured: () => true,
      findOrdersByIdempotencyKeys: async () => [],
      getCatalogItem: async (id) => ({
        id,
        slug: opts?.westernTemplate ? 'western-natal' : 'career-blueprint',
        name: opts?.westernTemplate ? 'Western Natal' : 'Career Blueprint',
        price_credits: 5000,
        is_active: true,
        ci_config_json: opts?.westernTemplate ? { traditionMode: 'western' } : { traditionMode: 'vedic' },
      }),
      getProfileById: async (id) => ({
        id,
        user_id: 'u_vedic_only',
        name: 'Test User',
        is_activated: false,
        birth_date: '1990-01-01',
        birth_time: '10:00',
        birth_city: 'Mumbai',
        birth_country: 'India',
      }),
      compileAndActivateProfile: async () => {
        activateCalls += 1;
      },
      deductCredits: async () => {
        debitCalls += 1;
        return { ok: true };
      },
      refundCredits: async () => ({ ok: true }),
      insertOrder: async (payload) => {
        insertCalls += 1;
        return {
          data: {
            id: `ord_${insertCalls}`,
            user_id: String(payload.user_id),
            profile_id: String(payload.profile_id),
            report_catalog_id: String(payload.report_catalog_id),
            astrology_mode: String(payload.astrology_mode),
            credits_charged: Number(payload.credits_charged),
            status: 'queued',
          },
        };
      },
      recordFunnelEvent: async () => {},
      enqueueOrder: () => {},
    });

    // a) Explicit single Western request
    const rSingleWest = await placeSingleOrderWithDeps(
      {
        item: { reportCatalogId: 'cat_1', profileId: 'p1', astrologyMode: 'western' },
        actor: { id: 'u_vedic_only', creditsBalance: 50000, defaultAstrologyMode: 'vedic' },
        appOrigin: 'https://test.local',
      },
      makeCheckoutDeps()
    );
    assert.equal(rSingleWest.ok, false);
    assert.equal(rSingleWest.code, 'VEDIC_ONLY_REPORT');
    assert.equal(rSingleWest.httpStatus, 400);

    // b) Batch containing 1 Western item fails atomically before debit/activation
    const rBatchMixed = await placeBatchOrdersWithDeps(
      {
        items: [
          { reportCatalogId: 'cat_1', profileId: 'p1', astrologyMode: 'vedic' },
          { reportCatalogId: 'cat_1', profileId: 'p1', astrologyMode: 'western' },
        ],
        actor: { id: 'u_vedic_only', creditsBalance: 50000 },
        appOrigin: 'https://test.local',
      },
      makeCheckoutDeps()
    );
    assert.equal(rBatchMixed.ok, false);
    assert.equal(rBatchMixed.code, 'VEDIC_ONLY_REPORT');

    // c) Western-configured catalog template rejected before debit/activation
    const rWestCat = await placeSingleOrderWithDeps(
      {
        item: { reportCatalogId: 'cat_west', profileId: 'p1', astrologyMode: 'vedic' },
        actor: { id: 'u_vedic_only', creditsBalance: 50000 },
        appOrigin: 'https://test.local',
      },
      makeCheckoutDeps({ westernTemplate: true })
    );
    assert.equal(rWestCat.ok, false);
    assert.equal(rWestCat.code, 'VEDIC_ONLY_REPORT');
    assert.equal(debitCalls, 0, 'Zero debits on any rejected Western checkout');
    assert.equal(activateCalls, 0, 'Zero chart activations on rejected Western checkout');
    assert.equal(insertCalls, 0, 'Zero order inserts on rejected Western checkout');

    // d) Omitted astrologyMode resolves to 'vedic' even if user's Chat default is 'western'
    const rDefault = await placeSingleOrderWithDeps(
      {
        item: { reportCatalogId: 'cat_1', profileId: 'p1' },
        actor: { id: 'u_vedic_only', creditsBalance: 50000, defaultAstrologyMode: 'western' },
        appOrigin: 'https://test.local',
      },
      makeCheckoutDeps()
    );
    assert.equal(rDefault.ok, true);
    assert.equal(rDefault.orders?.[0]?.astrology_mode, 'vedic');
    assert.equal(isWesternReportCatalogConfig({ traditionMode: 'western' }), true);
    assert.equal(isWesternReportCatalogConfig({ traditionMode: 'vedic' }), false);
    assert.equal(isWesternReportCatalogConfig({ traditionMode: 'dual' }), false);
  });

  // 15. Vedic-exclusive queue & worker execution eligibility + Western preserved outside IC
  await test('15. Queue consumer & worker reject unfinalized Western orders without LLM calls and refund cleanly', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_west_q_1',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_west_q_1',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'western',
      user_questions: 'Western test order',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_west_q_1',
      slug: 'career-blueprint',
      name: 'Career Blueprint',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      is_custom_order_template: false,
      deliverables_json: DELIVERABLES,
      ci_config_json: { traditionMode: 'vedic', specialistModifiers: ['aci_career'] },
    };
    const h = createWorkerHarness({ order, catalogItem, promptBodies: basePromptBodies() });
    const qRes = await handleReportQueueMessage(
      { body: { orderId: order.id, astrologyMode: 'western' } },
      { deps: h.adapter }
    );
    assert.equal(qRes.action, 'ack');
    assert.equal(qRes.reason, 'vedic_only_rejected');
    assert.equal(h.synthesisSystems.length, 0, 'Must NEVER invoke synthesis LLM for Western report execution');
    assert.equal(h.refunded.length, 1, 'Must refund unrefunded paid Western order once');
  });

  // 16. Granular Admin configurability matrix & precedence preserved
  await test('16. Admin configurability matrix preserves Micro/Domain/Full CI, temporal toggle, multiple specialists, strategy, format, and model overrides', () => {
    const { effective: microCfg, sources: microSrc } = resolveEffectiveInstantClarityConfig(
      DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
      {
        traditionMode: 'vedic',
        sheetMode: 'micro',
        includeTemporal: false,
        specialistModifiers: ['aci_career', 'aci_business'],
        executionStrategy: 'investigation_and_synthesis',
        outputFormatSlug: 'aci_format_executive',
        generationOverrides: { modelId: 'anthropic/claude-test', temperature: 0.25, reasoningEffort: 'high', maxOutputTokens: 18000 },
        verificationOverrides: { autoCorrectMaxOutputTokens: 20000 },
      },
      {}
    );
    assert.equal(microCfg.sheetMode, 'micro');
    assert.equal(microCfg.includeTemporal, false);
    assert.deepEqual(microCfg.specialistModifiers, ['aci_career', 'aci_business']);
    assert.equal(microSrc.specialistModifiers, 'override');
    assert.equal(microCfg.executionStrategy, 'investigation_and_synthesis');
    assert.equal(microCfg.outputFormatSlug, 'aci_format_executive');
    assert.equal(microCfg.generation.modelId, 'anthropic/claude-test');
    assert.equal(microCfg.generation.temperature, 0.25);
    assert.equal(microCfg.generation.reasoningEffort, 'high');
    assert.equal(microCfg.generation.maxOutputTokens, 18000);
    assert.equal(microCfg.autoCorrect.maxOutputTokens, 20000);
    assert.equal(microSrc.masterPromptSlug, 'locked_inherited');
    assert.equal(microSrc.generalModifierSlug, 'locked_inherited');
    assert.equal(microSrc.comprehensiveModifierSlug, 'locked_inherited');

    const { effective: fullCfg } = resolveEffectiveInstantClarityConfig(
      DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
      {
        traditionMode: 'vedic',
        sheetMode: 'full',
        includeTemporal: true,
        executionStrategy: 'multi_pass',
      },
      {}
    );
    assert.equal(fullCfg.sheetMode, 'full');
    assert.equal(fullCfg.includeTemporal, true);
    assert.equal(fullCfg.executionStrategy, 'multi_pass');
  });

  // 17. Phase 4 — deterministic_only default publishes with 0 verifier/adjudication/AutoCorrect calls & honest summary
  await test('17. deterministic_only default publishes valid Vedic report with 0 LLM verify/adj/AutoCorrect calls and honest Diagnostic Summary', async () => {
    const prevEnv = process.env.INSTANT_CLARITY_VERIFICATION_MODE;
    delete process.env.INSTANT_CLARITY_VERIFICATION_MODE;
    try {
      assert.equal(DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.verification_mode, 'deterministic_only');
      const order: ReportOrderRecord = {
        id: 'ord_det_default_1',
        user_id: 'usr_comp',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_det_1',
        status: 'queued',
        credits_charged: 15000,
        astrology_mode: 'vedic',
        user_questions: 'When should I evaluate marriage readiness?',
      };
      const catalogItem: ReportCatalogRecord = {
        id: 'cat_det_1',
        slug: 'marriage-prospects-timing',
        name: 'Marriage Prospects & Timing',
        category: 'Marriage',
        price_credits: 15000,
        is_active: true,
        deliverables_json: DELIVERABLES,
        ci_config_json: {
          sheetMode: 'domain',
          domain: 'marriage',
          includeTemporal: true,
          executionStrategy: 'unified',
          specialistModifiers: ['aci_marriage'],
        },
      };
      const h = createWorkerHarness({
        order,
        catalogItem,
        promptBodies: basePromptBodies(),
        verificationMode: DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS.verification_mode,
      });
      const res = await processReportOrderWithDeps(order.id, h.adapter);
      assert.equal(res.ok, true);
      assert.deepEqual(h.getCallCounts(), {
        synthesisCount: 1,
        verifyCount: 0,
        adjudicationCount: 0,
        autoCorrectCount: 0,
      });
      assert.deepEqual(h.refunded, []);
      const trace = h.savedTraces[h.savedTraces.length - 1];
      assert.equal(trace.verificationState, 'deterministic_only');
      assert.equal(trace.verificationMode, 'deterministic_only');
      assert.equal(trace.independentLlmVerificationPerformed, false);
      const summary = buildReportOrderDiagnosticSummary(trace);
      assert.equal(summary.verification.state, 'deterministic_only');
      assert.equal(summary.verification.mode, 'deterministic_only');
      assert.equal(summary.verification.independentLlmVerificationPerformed, false);
      assert.equal(summary.verification.verifierRan, false);
      assert.equal(summary.verification.verifierAttempted, false);
      assert.equal(summary.verification.verifierParsed, false);
      assert.equal(summary.tokenTotals.verifierCalls ?? 0, 0);
      assert.equal(summary.tokenTotals.adjudicationCalls ?? 0, 0);
      assert.equal(summary.tokenTotals.autoCorrectCalls ?? 0, 0);
    } finally {
      if (prevEnv === undefined) delete process.env.INSTANT_CLARITY_VERIFICATION_MODE;
      else process.env.INSTANT_CLARITY_VERIFICATION_MODE = prevEnv;
    }
  });

  // 18. Phase 4 — deterministic_only recoverable objective blocker (fabricated_probability + truncation) triggers max 1 retry
  await test('18. deterministic_only retries recoverable objective blockers (fabricated_probability & truncation) at most once and publishes', async () => {
    const scenarios = [
      {
        id: 'ord_det_retry_prob',
        firstText: `${CLEAN_DRAFT}\nThere is a 78% probability of marriage occurring in 2027.\n`,
        firstFinish: 'stop',
      },
      {
        id: 'ord_det_retry_trunc',
        firstText: `${CLEAN_DRAFT}\n## Trailing incomplete note\nThis paragraph cuts off mid`,
        firstFinish: 'length',
      },
    ];
    for (const sc of scenarios) {
      const order: ReportOrderRecord = {
        id: sc.id,
        user_id: 'usr_comp',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_det_retry',
        status: 'queued',
        credits_charged: 15000,
        astrology_mode: 'vedic',
        user_questions: 'Evaluate career transition timing.',
      };
      const catalogItem: ReportCatalogRecord = {
        id: 'cat_det_retry',
        slug: 'career-timing-retry',
        name: 'Career Timing',
        category: 'Career',
        price_credits: 15000,
        is_active: true,
        deliverables_json: DELIVERABLES,
        ci_config_json: {
          sheetMode: 'domain',
          domain: 'career',
          includeTemporal: true,
          executionStrategy: 'unified',
          specialistModifiers: ['aci_career'],
        },
      };
      const h = createWorkerHarness({
        order,
        catalogItem,
        promptBodies: basePromptBodies(),
        verificationMode: 'deterministic_only',
        synthesisHandler: (callIdx) =>
          callIdx === 1
            ? { text: sc.firstText, finishReason: sc.firstFinish }
            : { text: CLEAN_DRAFT, finishReason: 'stop' },
      });
      const res = await processReportOrderWithDeps(order.id, h.adapter);
      assert.equal(res.ok, true, `Expected retry recovery for ${sc.id}`);
      assert.deepEqual(h.getCallCounts(), {
        synthesisCount: 2,
        verifyCount: 0,
        adjudicationCount: 0,
        autoCorrectCount: 0,
      });
      assert.deepEqual(h.refunded, []);
      const trace = h.savedTraces[h.savedTraces.length - 1];
      assert.equal(trace.verificationState, 'deterministic_only');
      assert.equal(trace.independentLlmVerificationPerformed, false);
    }
  });

  // 19. Phase 4 — deterministic_only persistent genuine blocker after retry refunds atomically & persists failed trace
  await test('19. deterministic_only refunds atomically and persists failed trace when blocker persists after 1 bounded retry', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_det_persist_fail',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_det_fail',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'Will I get promoted?',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_det_fail',
      slug: 'career-fail',
      name: 'Career Fail',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'career',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: ['aci_career'],
      },
    };
    const h = createWorkerHarness({
      order,
      catalogItem,
      promptBodies: basePromptBodies(),
      verificationMode: 'deterministic_only',
      synthesisHandler: () => ({
        text: `${CLEAN_DRAFT}\nThere is a 92% probability of promotion within six months.\n`,
        finishReason: 'stop',
      }),
    });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, false);
    assert.equal(res.errorCode, 'DETERMINISTIC_INTEGRITY_BLOCKED');
    assert.deepEqual(h.getCallCounts(), {
      synthesisCount: 2,
      verifyCount: 0,
      adjudicationCount: 0,
      autoCorrectCount: 0,
    });
    assert.deepEqual(h.refunded, [15000]);
    const trace = h.savedTraces[h.savedTraces.length - 1];
    assert.equal(trace.verificationState, 'failed');
    assert.equal(trace.verificationMode, 'deterministic_only');
    assert.equal(trace.independentLlmVerificationPerformed, false);
    assert.equal(trace.errorCode, 'DETERMINISTIC_INTEGRITY_BLOCKED');
  });

  // 20. Phase 4 — non-blocking warnings do NOT trigger refund or retry when objective checks pass
  await test('20. Non-blocking warnings (internal_identifier_leak, temporal_depth_gap, partial missing_deliverable) do NOT trigger refund', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_det_warn_only',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_det_warn',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'When are my timing windows for 2027?',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_det_warn',
      slug: 'career-timing-warn',
      name: 'Career Timing',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      deliverables_json: [
        { id: 'core_analysis', title: 'Core Analysis', description: 'Primary chart assessment', required_for_verifier: true },
        { id: 'relocation_strategy', title: 'Relocation Execution Matrix', description: 'Detailed cross-border logistics', required_for_verifier: true },
      ],
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'career',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: ['aci_career'],
      },
    };
    // Triggers: internal_identifier_leak (`PAC`), temporal_depth_gap (evidence has PD, draft omits PD), partial missing_deliverable (core_analysis matched, relocation_strategy missing)
    const warningDraft = `# Personal Strategic Consultation (Vedic Sidereal)\n\n## Core Analysis\nChart A shows balanced 10th-house indicators (internal tag \`PAC\` note).\n\n## Personal Question Response\nDuring 2026-2028 Jupiter MD / Saturn AD, focus on measured steps.\n`;
    const h = createWorkerHarness({
      order,
      catalogItem,
      promptBodies: basePromptBodies(),
      verificationMode: 'deterministic_only',
      evidenceMarkdown: `${MULTI_SECTION_EVIDENCE}\n\nPratyantardasha: Jupiter MD / Saturn AD / Venus PD [2027-01-01, 2027-05-01).`,
      synthesisHandler: () => ({ text: warningDraft, finishReason: 'stop' }),
    });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, true, 'Non-blocking heuristic warnings must NOT fail or refund valid report');
    assert.deepEqual(h.getCallCounts(), {
      synthesisCount: 1,
      verifyCount: 0,
      adjudicationCount: 0,
      autoCorrectCount: 0,
    });
    assert.deepEqual(h.refunded, []);
    const trace = h.savedTraces[h.savedTraces.length - 1];
    const summary = buildReportOrderDiagnosticSummary(trace);
    const warnCodes = new Set(summary.verification.warningCodes || []);
    assert.ok(warnCodes.has('internal_identifier_leak'), `Expected internal_identifier_leak warning, got ${[...warnCodes]}`);
    assert.ok(warnCodes.has('temporal_depth_gap'), `Expected temporal_depth_gap warning, got ${[...warnCodes]}`);
    assert.ok(warnCodes.has('missing_deliverable'), `Expected partial missing_deliverable warning, got ${[...warnCodes]}`);
  });

  // 21. Phase 4 — preserved full_llm_verify_autocorrect executes cleanly offline via env override
  await test('21. INSTANT_CLARITY_VERIFICATION_MODE=full_llm_verify_autocorrect still runs full preserved verify/AutoCorrect pipeline offline', async () => {
    const prevEnv = process.env.INSTANT_CLARITY_VERIFICATION_MODE;
    process.env.INSTANT_CLARITY_VERIFICATION_MODE = 'full_llm_verify_autocorrect';
    try {
      const order: ReportOrderRecord = {
        id: 'ord_full_env_1',
        user_id: 'usr_comp',
        profile_id: 'prof_a',
        report_catalog_id: 'cat_full_env',
        status: 'queued',
        credits_charged: 15000,
        astrology_mode: 'vedic',
        user_questions: 'Review career direction.',
      };
      const catalogItem: ReportCatalogRecord = {
        id: 'cat_full_env',
        slug: 'career-full-env',
        name: 'Career Blueprint',
        category: 'Career',
        price_credits: 15000,
        is_active: true,
        deliverables_json: DELIVERABLES,
        ci_config_json: {
          sheetMode: 'domain',
          domain: 'career',
          includeTemporal: true,
          executionStrategy: 'unified',
          specialistModifiers: ['aci_career'],
        },
      };
      const h = createWorkerHarness({
        order,
        catalogItem,
        promptBodies: basePromptBodies(),
        verificationMode: 'deterministic_only', // env override MUST take precedence
        forceAutoCorrectOnce: true,
      });
      const res = await processReportOrderWithDeps(order.id, h.adapter);
      assert.equal(res.ok, true);
      const counts = h.getCallCounts();
      assert.equal(counts.synthesisCount, 1);
      assert.ok(counts.verifyCount >= 2, `Expected initial + post-correction verify calls, got ${counts.verifyCount}`);
      assert.equal(counts.autoCorrectCount, 1);
      const trace = h.savedTraces[h.savedTraces.length - 1];
      assert.equal(trace.verificationMode, 'full_llm_verify_autocorrect');
      assert.equal(trace.independentLlmVerificationPerformed, true);
    } finally {
      if (prevEnv === undefined) delete process.env.INSTANT_CLARITY_VERIFICATION_MODE;
      else process.env.INSTANT_CLARITY_VERIFICATION_MODE = prevEnv;
    }
  });

  // 22. Phase 4 — Phase 2 pre-purchase readiness gate rejects missing mandatory prompts BEFORE activation/debit/insert
  await test('22. Pre-purchase readiness gate blocks Packages missing any mandatory prompt before activation/debit/insert while allowing Custom empty specialistModifiers', async () => {
    const missingCases: Array<{ label: string; omitSlug: string; ciConfig: Record<string, unknown> }> = [
      { label: 'masterPromptSlug', omitSlug: 'jyotish_intelligence_ai_master_prompt', ciConfig: { traditionMode: 'vedic', includeTemporal: true, specialistModifiers: ['aci_career'] } },
      { label: 'generalModifierSlug', omitSlug: 'aci_general', ciConfig: { traditionMode: 'vedic', includeTemporal: true, specialistModifiers: ['aci_career'] } },
      { label: 'temporalModifierSlug', omitSlug: 'aci_temporal', ciConfig: { traditionMode: 'vedic', includeTemporal: true, specialistModifiers: ['aci_career'] } },
      { label: 'comprehensiveModifierSlug', omitSlug: 'aci_comprehensive_consultation', ciConfig: { traditionMode: 'vedic', includeTemporal: true, comprehensiveModifierSlug: 'aci_comprehensive_consultation', specialistModifiers: ['aci_career'] } },
      { label: 'specialistModifiers', omitSlug: 'aci_emotional', ciConfig: { traditionMode: 'vedic', includeTemporal: true, specialistModifiers: ['aci_emotional'] } },
    ];

    for (const mc of missingCases) {
      let debitCalls = 0;
      let activateCalls = 0;
      let insertCalls = 0;
      const prompts = basePromptBodies();
      delete prompts[mc.omitSlug];
      const deps: CheckoutPersistenceAdapter = {
        isLlmConfigured: async () => true,
        isAstrologyApiConfigured: () => true,
        findOrdersByIdempotencyKeys: async () => [],
        getGlobalSettings: async () => ({ ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS }),
        resolveMasterPrompt: async (slug) => prompts[slug] ?? mkMissingPrompt(slug),
        getCatalogItem: async (id) => ({
          id,
          slug: 'pkg-readiness-test',
          name: 'Readiness Test Package',
          price_credits: 15000,
          is_active: true,
          is_custom_order_template: false,
          ci_config_json: mc.ciConfig,
        }),
        getProfileById: async (id) => ({
          id,
          user_id: 'u_ready',
          name: 'Test User',
          is_activated: false,
          birth_date: '1990-01-01',
          birth_time: '10:00',
          birth_city: 'Mumbai',
          birth_country: 'India',
        }),
        compileAndActivateProfile: async () => { activateCalls += 1; },
        deductCredits: async () => { debitCalls += 1; return { ok: true }; },
        refundCredits: async () => ({ ok: true }),
        insertOrder: async () => { insertCalls += 1; return { data: { id: 'ord_should_not_exist' } }; },
        recordFunnelEvent: async () => {},
        enqueueOrder: () => {},
      };
      const out = await placeSingleOrderWithDeps(
        {
          item: { reportCatalogId: 'cat_pkg_miss', profileId: 'p1', astrologyMode: 'vedic' },
          actor: { id: 'u_ready', creditsBalance: 50000 },
          appOrigin: 'https://test.local',
        },
        deps
      );
      assert.equal(out.ok, false, `Expected rejection when ${mc.label} missing`);
      assert.equal(out.httpStatus, 400, `Expected HTTP 400 for missing ${mc.label}`);
      assert.equal(out.code, 'REQUIRED_PROMPT_MISSING', `Expected REQUIRED_PROMPT_MISSING for ${mc.label}`);
      assert.equal(debitCalls, 0, `Debit must NOT happen when ${mc.label} missing`);
      assert.equal(activateCalls, 0, `Activation must NOT happen when ${mc.label} missing`);
      assert.equal(insertCalls, 0, `Insert must NOT happen when ${mc.label} missing`);
    }

    // Custom consultation with specialistModifiers: [] and valid core prompts MUST pass
    let customInserts = 0;
    const validPrompts = basePromptBodies();
    const customDeps: CheckoutPersistenceAdapter = {
      isLlmConfigured: async () => true,
      isAstrologyApiConfigured: () => true,
      findOrdersByIdempotencyKeys: async () => [],
      getGlobalSettings: async () => ({ ...DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS }),
      resolveMasterPrompt: async (slug) => validPrompts[slug] ?? mkMissingPrompt(slug),
      getCatalogItem: async (id) => ({
        id,
        slug: 'custom-consultation-template',
        name: 'Custom Consultation',
        price_credits: 5000,
        is_active: true,
        is_custom_order_template: true,
        ci_config_json: { traditionMode: 'vedic', includeTemporal: true, specialistModifiers: [] },
      }),
      getProfileById: async (id) => ({
        id,
        user_id: 'u_ready',
        name: 'Test User',
        is_activated: true,
        birth_date: '1990-01-01',
        birth_time: '10:00',
        birth_city: 'Mumbai',
        birth_country: 'India',
      }),
      compileAndActivateProfile: async () => {},
      deductCredits: async () => ({ ok: true }),
      refundCredits: async () => ({ ok: true }),
      insertOrder: async (payload) => {
        customInserts += 1;
        return {
          data: {
            id: `ord_cust_ok_${customInserts}`,
            user_id: String(payload.user_id),
            profile_id: String(payload.profile_id),
            report_catalog_id: String(payload.report_catalog_id),
            astrology_mode: String(payload.astrology_mode),
            credits_charged: Number(payload.credits_charged),
            status: 'queued',
          },
        };
      },
      recordFunnelEvent: async () => {},
      enqueueOrder: () => {},
    };
    const customOut = await placeSingleOrderWithDeps(
      {
        item: { reportCatalogId: 'cat_custom_ok', profileId: 'p1', astrologyMode: 'vedic', userQuestions: 'Career direction?' },
        actor: { id: 'u_ready', creditsBalance: 50000 },
        appOrigin: 'https://test.local',
      },
      customDeps
    );
    assert.equal(customOut.ok, true, 'Custom template with empty specialistModifiers and valid core prompts must pass');
    assert.equal(customInserts, 1);
  });

  // 23. Final Audit — worker comprehensive_modifier requiredness matches checkout
  await test('23. Worker fails closed with REQUIRED_PROMPT_MISSING and atomic refund when configured comprehensive_modifier is missing or empty', async () => {
    for (const mode of ['missing', 'empty'] as const) {
      const order: ReportOrderRecord = {
        id: `ord_comp_req_${mode}`,
        user_id: 'usr_comp',
        profile_id: 'prof_a',
        report_catalog_id: `cat_comp_req_${mode}`,
        status: 'queued',
        credits_charged: 15000,
        astrology_mode: 'vedic',
        user_questions: 'Career outlook?',
      };
      const catalogItem: ReportCatalogRecord = {
        id: `cat_comp_req_${mode}`,
        slug: `career-comp-${mode}`,
        name: 'Career Comprehensive Parity',
        category: 'Career',
        price_credits: 15000,
        is_active: true,
        deliverables_json: DELIVERABLES,
        ci_config_json: {
          sheetMode: 'domain',
          domain: 'career',
          includeTemporal: true,
          executionStrategy: 'unified',
          comprehensiveModifierSlug: 'aci_comprehensive_consultation',
          specialistModifiers: ['aci_career'],
        },
      };
      const prompts = basePromptBodies();
      if (mode === 'missing') {
        delete prompts.aci_comprehensive_consultation;
      } else {
        prompts.aci_comprehensive_consultation = {
          ...prompts.aci_comprehensive_consultation,
          promptBody: '   ',
          charCount: 0,
        };
      }
      const h = createWorkerHarness({
        order,
        catalogItem,
        promptBodies: prompts,
        verificationMode: 'deterministic_only',
      });
      const res = await processReportOrderWithDeps(order.id, h.adapter);
      assert.equal(res.ok, false, `Expected failure for ${mode} comprehensive_modifier`);
      assert.equal(res.errorCode, 'REQUIRED_PROMPT_MISSING');
      assert.deepEqual(h.refunded, [15000]);
      assert.equal(h.getCallCounts().synthesisCount, 0);
      const trace = h.savedTraces[h.savedTraces.length - 1];
      const compEntry = trace.promptResolution?.components.find(
        (c) => c.role === 'comprehensive_modifier'
      );
      assert.ok(compEntry, 'Expected comprehensive_modifier entry in promptResolution');
      assert.equal(compEntry!.required, true);
      assert.equal(compEntry!.delivered, false);
    }
  });

  // 24. Final Audit — multi_pass / investigation_and_synthesis completing 2 planned passes still gets 1 additional recovery attempt (final pass only)
  await test('24. Multi-pass report completing 2 planned passes gets 1 recovery attempt regenerating only final synthesis pass', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_multipass_recovery',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_multipass_rec',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'Deep career investigation?',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_multipass_rec',
      slug: 'career-multipass',
      name: 'Career Investigation + Synthesis',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      deliverables_json: DELIVERABLES,
      prompt_chain_json: [
        { stepNumber: 1, title: 'Pass 1 Investigation', instruction: 'INVESTIGATION_MARKER_ONLY' },
        { stepNumber: 2, title: 'Pass 2 Final Synthesis', instruction: 'FINAL_SYNTHESIS_MARKER' },
      ],
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'career',
        includeTemporal: true,
        executionStrategy: 'investigation_and_synthesis',
        specialistModifiers: ['aci_career'],
      },
    };
    const seenPrompts: string[] = [];
    const h = createWorkerHarness({
      order,
      catalogItem,
      promptBodies: basePromptBodies(),
      verificationMode: 'deterministic_only',
      synthesisHandler: (callIndex, prompt) => {
        seenPrompts.push(prompt);
        if (callIndex === 1) {
          return { text: '### Investigation Notes\nChart A 10th house analysis.', finishReason: 'stop' };
        }
        if (callIndex === 2) {
          // Final synthesis pass contains a blocking probability claim
          return {
            text: `${CLEAN_DRAFT}\nThere is a 91% probability of a job offer next quarter.\n`,
            finishReason: 'stop',
          };
        }
        // Recovery attempt cleans the final synthesis output
        return { text: CLEAN_DRAFT, finishReason: 'stop' };
      },
    });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, true, 'Multi-pass report should recover with 1 additional attempt beyond 2 planned passes');
    assert.deepEqual(h.getCallCounts(), {
      synthesisCount: 3,
      verifyCount: 0,
      adjudicationCount: 0,
      autoCorrectCount: 0,
    });
    assert.deepEqual(h.refunded, []);
    assert.ok(seenPrompts[0].includes('INVESTIGATION_MARKER_ONLY'));
    assert.ok(seenPrompts[1].includes('FINAL_SYNTHESIS_MARKER'));
    assert.ok(
      seenPrompts[2].includes('FINAL_SYNTHESIS_MARKER'),
      'Recovery attempt must regenerate ONLY the final synthesis pass'
    );
    assert.ok(
      seenPrompts[2].includes('INTEGRITY CORRECTION PASS'),
      'Recovery attempt must include integrity correction directive'
    );
    assert.equal(order.checkpoint_json?.recoveryAttemptsUsed, 1);
  });

  // 25. Final Audit — truncation recovery shares the single recovery allowance with deterministic integrity correction
  await test('25. Truncation recovery consumes the 1 shared recovery attempt so blocking integrity defect does NOT trigger a 3rd synthesis call', async () => {
    const order: ReportOrderRecord = {
      id: 'ord_shared_recovery_cap',
      user_id: 'usr_comp',
      profile_id: 'prof_a',
      report_catalog_id: 'cat_shared_cap',
      status: 'queued',
      credits_charged: 15000,
      astrology_mode: 'vedic',
      user_questions: 'Career trajectory?',
    };
    const catalogItem: ReportCatalogRecord = {
      id: 'cat_shared_cap',
      slug: 'career-shared-cap',
      name: 'Career Unified Cap',
      category: 'Career',
      price_credits: 15000,
      is_active: true,
      deliverables_json: DELIVERABLES,
      ci_config_json: {
        sheetMode: 'domain',
        domain: 'career',
        includeTemporal: true,
        executionStrategy: 'unified',
        specialistModifiers: ['aci_career'],
      },
    };
    const h = createWorkerHarness({
      order,
      catalogItem,
      promptBodies: basePromptBodies(),
      verificationMode: 'deterministic_only',
      synthesisHandler: (callIndex) => {
        if (callIndex === 1) {
          // Truncates -> consumes the 1 shared recovery attempt
          return { text: `${CLEAN_DRAFT}\n[cut off`, finishReason: 'length' };
        }
        // Retry finishes cleanly, but has blocking probability defect -> MUST NOT trigger a 3rd call
        return {
          text: `${CLEAN_DRAFT}\nThere is an 88% probability of promotion.\n`,
          finishReason: 'stop',
        };
      },
    });
    const res = await processReportOrderWithDeps(order.id, h.adapter);
    assert.equal(res.ok, false);
    assert.equal(res.errorCode, 'DETERMINISTIC_INTEGRITY_BLOCKED');
    assert.deepEqual(h.getCallCounts(), {
      synthesisCount: 2,
      verifyCount: 0,
      adjudicationCount: 0,
      autoCorrectCount: 0,
    });
    assert.deepEqual(h.refunded, [15000]);
    assert.equal(order.checkpoint_json?.recoveryAttemptsUsed, 1);
  });

  // 26. Final Audit — prompt readiness cache invalidation & admin route mutation wiring
  await test('26. Prompt readiness cache invalidation & admin Prompt Library + IC settings route wiring', async () => {
    invalidatePromptReadinessCache();
    let resolverCalls = 0;
    const prompts = basePromptBodies();
    const resolvePrompt = async (slug: string): Promise<ResolvedMasterPromptRecord> => {
      resolverCalls += 1;
      return prompts[slug] ?? mkMissingPrompt(slug);
    };
    const ciCfg = {
      traditionMode: 'vedic',
      includeTemporal: true,
      comprehensiveModifierSlug: 'aci_comprehensive_consultation',
      specialistModifiers: ['aci_career'],
    };

    // Custom injected resolvers bypass the global cache (`useGlobalCache = !params.resolver`)
    // so test resolvers never pollute global state, while deduplicating slugs per call.
    const r1 = await checkVedicReportPromptReadiness({
      ciConfig: ciCfg,
      globalSettings: DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
      resolver: resolvePrompt,
    });
    assert.equal(r1.ready, true);
    assert.equal(resolverCalls, 5, 'Expected 5 unique required Vedic slugs resolved once');

    delete prompts.aci_career;
    invalidatePromptReadinessCache();
    const r2 = await checkVedicReportPromptReadiness({
      ciConfig: ciCfg,
      globalSettings: DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
      resolver: resolvePrompt,
    });
    assert.equal(r2.ready, false);
    assert.ok(r2.missingSlugs.includes('aci_career'));
    invalidatePromptReadinessCache();

    // Static cache + route wiring checks
    const checkoutSrc = fs.readFileSync('server/services/instantClarityCheckout.ts', 'utf8');
    assert.ok(
      checkoutSrc.includes('const useGlobalCache = !params.resolver;'),
      'Default resolver must use global readiness cache'
    );
    assert.ok(
      checkoutSrc.includes('promptReadinessCache.clear();'),
      'invalidatePromptReadinessCache must clear promptReadinessCache'
    );
    const icRouteSrc = fs.readFileSync('server/routes/instantClarity.ts', 'utf8');
    assert.ok(
      /export function invalidateInstantClarityCatalogCache\(\): void \{[\s\S]*?invalidatePromptReadinessCache\(\);/.test(
        icRouteSrc
      ),
      'invalidateInstantClarityCatalogCache must call invalidatePromptReadinessCache'
    );
    const adminSrc = fs.readFileSync('server/routes/admin.ts', 'utf8');
    const adminPromptInvalidations = (
      adminSrc.match(/invalidatePromptCache\(\);\s*\n\s*invalidateInstantClarityCatalogCache\(\);/g) || []
    ).length;
    assert.ok(
      adminPromptInvalidations >= 5,
      `Expected >= 5 Prompt Library mutations calling invalidateInstantClarityCatalogCache(), found ${adminPromptInvalidations}`
    );
    const icAdminSrc = fs.readFileSync('server/routes/adminInstantClarity.ts', 'utf8');
    assert.ok(
      /router\.put\('\/settings'[\s\S]*?invalidateInstantClarityCatalogCache\(\);/.test(icAdminSrc),
      'PUT /settings in adminInstantClarity.ts must call invalidateInstantClarityCatalogCache()'
    );
  });

  // 27. Final Audit — Admin ProductEditorialEditor reflects global verification_mode honestly
  await test('27. ProductEditorialEditor reflects deterministic_only honestly without removing stored settings', async () => {
    const editorSrc = fs.readFileSync(
      'components/admin/instantClarity/ProductEditorialEditor.tsx',
      'utf8'
    );
    assert.ok(editorSrc.includes("globalSettings.verification_mode ?? 'deterministic_only'"));
    assert.ok(editorSrc.includes('Essential Integrity Gate Active (LLM Verification Inactive)'));
    assert.ok(editorSrc.includes('Stored per-product verification &amp; AutoCorrect settings remain preserved'));
    assert.ok(editorSrc.includes('Locked ON for paid active consultations'));
  });

  console.log(`\nInstant Clarity completion regression complete: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
