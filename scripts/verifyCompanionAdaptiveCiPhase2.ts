/**
 * Offline Verification Script — Phase 2: Optional Adaptive CI (JEV Dynamic Routing)
 * for Opted-In Vedic Consultants
 *
 * Tests strictly offline (ZERO Supabase writes, ZERO OpenRouter spend, ZERO live secrets):
 *   1. Full schema lifecycle round-trip (normalize, diffs, export/import JSON,
 *      jev_max_specialists clamping 0..6, default jev_fallback_policy,
 *      require_general_modifier enforced for adaptive_ci)
 *   2. Catalogue isolation: buildEligibleCompanionJevCatalogue strictly excludes
 *      mandatory entries, consultant_*, aci_master, aci_format_*, general/temporal slugs,
 *      and respects jev_allowed_specialist_slugs and jev_use_council_catalogue: false
 *   3. Deduplication & ordering: pinned + JEV-selected specialists never duplicate;
 *      TEMPORAL_PREDICTIVE auto-loads aci_temporal; non-temporal turns only include
 *      aci_temporal when manual include_temporal_modifier === true; exact end-to-end
 *      prompt assembly order, zero aci_output_format, zero legacy layer5 dump,
 *      single verification modifier injection
 *   4. No silent degradation:
 *      - JEV failure with jev_fallback_policy: 'block_turn' blocks with
 *        blockedCategory === 'jev_routing_failed', creditsCharged === 0, slug-free
 *        user-safe message, and full jevRouting diagnostics
 *      - JEV failure with jev_fallback_policy: 'use_pinned_and_warn' continues with
 *        aci_general + pinned (+ manual temporal if enabled), sets fallbackUsed: true,
 *        and records fallbackReason in diagnostics & Inspector trace
 *      - Missing aci_general, missing consultant_* modifier, and missing Natal CI
 *        under strict_ci_only: true all block explicitly with creditsCharged === 0
 *   5. Strict isolation: shouldRunCompanionAdaptiveCi returns false for direct_ci,
 *      legacy_o01_o12, non-Vedic, chartless, council, clarity; shouldRunCompanionDirectCi
 *      returns false for adaptive_ci
 */

import assert from 'node:assert/strict';
import {
  DEFAULT_COMPANION_PERSONALITY_V2,
  DEFAULT_COMPANION_VEDIC_CI_CONFIG,
  computeCompanionFieldDiffs,
  normalizePersonalityV2,
} from '../lib/companionV2Schema';
import {
  buildEligibleCompanionJevCatalogue,
  resolveCompanionVedicCiModifierPlan,
  runCompanionDirectCiConsultation,
  shouldRunCompanionAdaptiveCi,
  shouldRunCompanionDirectCi,
  shouldRunCompanionVedicCi,
  type CompanionDirectCiModifierResolver,
} from '../server/services/companionDirectCi';
import type { CompanionAssemblyManifest } from '../server/services/companionEngine';
import type { ResolvedMasterPromptRecord } from '../server/services/directCiConsultation';
import {
  DEFAULT_ADAPTIVE_CI_CONFIG,
  type AdaptiveCiConfig,
} from '../server/services/platformSettings';

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  PASS  ${name}`);
}

function makeMockPrompt(
  slug: string,
  body: string,
  status: 'found' | 'missing' | 'inactive' | 'error' = 'found'
): ResolvedMasterPromptRecord {
  return {
    status,
    slug,
    category: 'master_prompts',
    displayName: `Display ${slug}`,
    version: '1.0',
    updatedAt: null,
    modelId: null,
    promptBody: status === 'found' ? body : null,
    charCount: status === 'found' ? body.length : 0,
    contentHash: status === 'found' ? `hash_${slug}` : null,
    source: status === 'found' ? 'db_master_prompt' : status,
    ...(status !== 'found' ? { errorMessage: `Mock ${status} for ${slug}` } : {}),
  };
}

function makeManifest(): CompanionAssemblyManifest {
  return {
    layersLoaded: [
      'layer1_hard_rules',
      'layer2_soft_guidance',
      'layer3_character_identity',
      'layer4_user_context_and_bond',
      'layer5_specialist_and_chart',
      'layer6_turn_controls',
    ],
    orderedSections: [
      {
        key: 'layer1_hard_rules',
        label: 'Layer 1',
        estimatedTokens: 10,
        charCount: 30,
        content: 'LAYER1_HARD_GUARDRAILS_MARKER',
      },
      {
        key: 'layer2_soft_guidance',
        label: 'Layer 2',
        estimatedTokens: 10,
        charCount: 30,
        content: 'LAYER2_SOFT_REALISM_MARKER',
      },
      {
        key: 'layer3_character_identity',
        label: 'Layer 3',
        estimatedTokens: 10,
        charCount: 30,
        content: 'LAYER3_CONSULTANT_VOICE_MARKER',
      },
      {
        key: 'layer4_user_context_and_bond',
        label: 'Layer 4',
        estimatedTokens: 10,
        charCount: 30,
        content: 'LAYER4_LIVING_CONTEXT_MARKER',
      },
      {
        key: 'layer5_specialist_and_chart',
        label: 'Layer 5',
        estimatedTokens: 10,
        charCount: 52,
        content: 'LEGACY_LAYER5_CHART_JSON_DUMP_MUST_NOT_APPEAR_WITH_CI',
      },
      {
        key: 'layer6_turn_controls',
        label: 'Layer 6',
        estimatedTokens: 10,
        charCount: 30,
        content: 'LAYER6_TURN_CONTROLS_MARKER',
      },
    ],
    nuancesTriggered: [],
    dialoguesTriggered: [],
    capsuleApplied: false,
    capsuleTokens: 0,
    chartInjected: true,
    transitsInjected: false,
    analystNotesInjected: false,
    tarotDrawn: false,
    esotericRelevance: 'explicit_invite',
    astrologyEntryRule: 'contextual_invite',
    astrologyGateDecision: {
      loaded: true,
      reason: 'test',
      hasAnyEsoteric: true,
      hasProfileChart: true,
      astrologyEntryRule: 'contextual_invite',
      esotericRelevance: 'explicit_invite',
    },
    emotionalWeight: 'calm',
    conversationIntent: 'esoteric_reading',
    aiIdentityQuestion: false,
    estimatedTokensBySection: {},
    totalEstimatedTokens: 60,
    assembledPromptPreview: '',
  };
}

function makeAdaptiveConfig(): AdaptiveCiConfig {
  return {
    ...DEFAULT_ADAPTIVE_CI_CONFIG,
    jev_enabled: true,
    jev_timeout_ms: 2000,
    max_specialists: 2,
    cartridges: [
      {
        slug: 'aci_general',
        label: 'General',
        routingDescription: 'Mandatory general standards.',
        mandatory: true,
        enabled: true,
        published: true,
        order: 1,
      },
      {
        slug: 'aci_temporal',
        label: 'Temporal',
        routingDescription: 'Temporal predictive modifier.',
        mandatory: false,
        enabled: true,
        published: true,
        order: 2,
      },
      {
        slug: 'aci_career',
        label: 'Career',
        routingDescription: 'Career, vocation, promotion, work.',
        mandatory: false,
        enabled: true,
        published: true,
        order: 3,
      },
      {
        slug: 'aci_relationships',
        label: 'Relationships',
        routingDescription: 'Marriage, partnership, dating.',
        mandatory: false,
        enabled: true,
        published: true,
        order: 4,
      },
      {
        slug: 'aci_wealth',
        label: 'Wealth',
        routingDescription: 'Finances, income, assets.',
        mandatory: false,
        enabled: true,
        published: true,
        order: 5,
      },
      {
        slug: 'aci_master',
        label: 'Master (excluded)',
        routingDescription: 'Should never enter JEV pool.',
        mandatory: false,
        enabled: true,
        published: true,
        order: 6,
      },
      {
        slug: 'aci_format_editorial',
        label: 'Format (excluded)',
        routingDescription: 'Should never enter JEV pool.',
        mandatory: false,
        enabled: true,
        published: true,
        order: 7,
      },
      {
        slug: 'consultant_vedic_specialist',
        label: 'Consultant (excluded)',
        routingDescription: 'Should never enter JEV pool.',
        mandatory: false,
        enabled: true,
        published: true,
        order: 8,
      },
      {
        slug: 'aci_mandatory_other',
        label: 'Mandatory other (excluded)',
        routingDescription: 'Mandatory entries excluded from JEV.',
        mandatory: true,
        enabled: true,
        published: true,
        order: 9,
      },
    ],
  };
}

function makeJevOkFetch(payload: {
  primary?: string;
  secondary?: string;
  tertiary?: string;
  intent?: string;
  fluency?: string;
}): typeof fetch {
  return (async () =>
    new Response(
      JSON.stringify({
        answers: {
          primary_specialist: { choice: payload.primary ?? 'none' },
          secondary_specialist: { choice: payload.secondary ?? 'none' },
          tertiary_specialist: { choice: payload.tertiary ?? 'none' },
          intent: { choice: payload.intent ?? 'STRUCTURAL_EXPLORATORY' },
          fluency: { choice: payload.fluency ?? 'guided_bridge' },
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )) as typeof fetch;
}

const BASE_SPECIALIST_PROMPTS: Record<string, string> = {
  aci_career: 'CAREER_MOD_BODY',
  aci_relationships: 'RELATIONSHIPS_MOD_BODY',
  aci_wealth: 'WEALTH_MOD_BODY',
};

function makeDefaultResolver(overrides: Record<string, ResolvedMasterPromptRecord> = {}): CompanionDirectCiModifierResolver {
  const map: Record<string, ResolvedMasterPromptRecord> = {
    aci_general: makeMockPrompt('aci_general', 'GENERAL_MODIFIER_BODY'),
    aci_temporal: makeMockPrompt('aci_temporal', 'TEMPORAL_MODIFIER_BODY'),
    aci_career: makeMockPrompt('aci_career', 'CAREER_MODIFIER_BODY'),
    aci_relationships: makeMockPrompt('aci_relationships', 'RELATIONSHIPS_MODIFIER_BODY'),
    aci_wealth: makeMockPrompt('aci_wealth', 'WEALTH_MODIFIER_BODY'),
    consultant_vedic_test: makeMockPrompt('consultant_vedic_test', 'CONSULTANT_MASTER_MODIFIER_BODY'),
    ...overrides,
  };
  return async (slug: string) => map[slug] || makeMockPrompt(slug, '', 'missing');
}

async function run() {
  console.log('Running Companion Adaptive CI Phase 2 offline verification...\n');

  // 1. Schema lifecycle round-trip, clamping, defaults, diffs
  await test('Schema lifecycle preserves all 6 JEV fields, clamps jev_max_specialists 0..6, defaults policy, enforces require_general_modifier', () => {
    const high = normalizePersonalityV2({
      ...DEFAULT_COMPANION_PERSONALITY_V2,
      vedic_ci_config: {
        ...DEFAULT_COMPANION_VEDIC_CI_CONFIG,
        execution_mode: 'adaptive_ci',
        require_general_modifier: false, // must be forced true for adaptive_ci
        jev_use_council_catalogue: true,
        jev_allowed_specialist_slugs: [
          'aci_career',
          'aci_career', // duplicate
          'consultant_secret',
          'aci_master',
          'aci_format_editorial',
          'aci_general',
          'aci_temporal',
          'aci_wealth',
        ],
        jev_always_include_pinned: false,
        jev_max_specialists: 99, // clamped to 6
        jev_auto_temporal_modifier: true,
        // omit jev_fallback_policy to verify default
      },
    });

    assert.equal(high.vedic_ci_config?.execution_mode, 'adaptive_ci');
    assert.equal(high.vedic_ci_config?.require_general_modifier, true);
    assert.equal(high.vedic_ci_config?.jev_use_council_catalogue, true);
    assert.deepEqual(high.vedic_ci_config?.jev_allowed_specialist_slugs, ['aci_career', 'aci_wealth']);
    assert.equal(high.vedic_ci_config?.jev_always_include_pinned, false);
    assert.equal(high.vedic_ci_config?.jev_max_specialists, 6);
    assert.equal(high.vedic_ci_config?.jev_auto_temporal_modifier, true);
    assert.equal(high.vedic_ci_config?.jev_fallback_policy, 'use_pinned_and_warn');

    const low = normalizePersonalityV2({
      ...DEFAULT_COMPANION_PERSONALITY_V2,
      vedic_ci_config: {
        ...DEFAULT_COMPANION_VEDIC_CI_CONFIG,
        execution_mode: 'adaptive_ci',
        jev_max_specialists: -3,
        jev_fallback_policy: 'block_turn',
      },
    });
    assert.equal(low.vedic_ci_config?.jev_max_specialists, 0);
    assert.equal(low.vedic_ci_config?.jev_fallback_policy, 'block_turn');

    // JSON export -> import round-trip
    const reimported = normalizePersonalityV2(JSON.parse(JSON.stringify(high)));
    assert.deepEqual(reimported.vedic_ci_config, high.vedic_ci_config);

    // Diff detection
    const before = { personality_v2_json: normalizePersonalityV2(DEFAULT_COMPANION_PERSONALITY_V2) };
    const after = { personality_v2_json: high };
    const diffs = computeCompanionFieldDiffs(before, after);
    assert.ok(diffs.some((d) => d.field.includes('vedic_ci_config')));
  });

  // 2. Catalogue isolation
  await test('buildEligibleCompanionJevCatalogue excludes mandatory, consultant_*, aci_master, aci_format_*, general, temporal, and respects whitelist & toggle', () => {
    const adaptiveConfig = makeAdaptiveConfig();

    const fullPool = buildEligibleCompanionJevCatalogue({
      adaptiveConfig,
      vedicCiConfig: {
        execution_mode: 'adaptive_ci',
        jev_use_council_catalogue: true,
        jev_allowed_specialist_slugs: [],
      },
      overridePrompts: {
        ...BASE_SPECIALIST_PROMPTS,
        aci_general: 'GEN',
        aci_temporal: 'TEMP',
        aci_master: 'MASTER',
        aci_format_editorial: 'FMT',
        consultant_vedic_specialist: 'CONS',
        aci_mandatory_other: 'MAND',
      },
    });
    assert.deepEqual(
      fullPool.map((c) => c.slug),
      ['aci_career', 'aci_relationships', 'aci_wealth']
    );

    const whitelisted = buildEligibleCompanionJevCatalogue({
      adaptiveConfig,
      vedicCiConfig: {
        execution_mode: 'adaptive_ci',
        jev_use_council_catalogue: true,
        jev_allowed_specialist_slugs: ['aci_relationships'],
      },
      overridePrompts: BASE_SPECIALIST_PROMPTS,
    });
    assert.deepEqual(whitelisted.map((c) => c.slug), ['aci_relationships']);

    const disabledPool = buildEligibleCompanionJevCatalogue({
      adaptiveConfig,
      vedicCiConfig: {
        execution_mode: 'adaptive_ci',
        jev_use_council_catalogue: false,
      },
      overridePrompts: BASE_SPECIALIST_PROMPTS,
    });
    assert.deepEqual(disabledPool, []);
  });

  // 3. Deduplication & temporal trigger logic
  await test('resolveCompanionVedicCiModifierPlan deduplicates pinned + JEV selections and tracks temporalTriggerReason accurately', () => {
    const autoOnly = resolveCompanionVedicCiModifierPlan({
      vedicCiConfig: {
        execution_mode: 'adaptive_ci',
        include_temporal_modifier: false,
        jev_auto_temporal_modifier: true,
        jev_always_include_pinned: true,
        pinned_modifier_slugs: ['aci_career'],
        consultant_master_modifier_slug: 'consultant_vedic_test',
      },
      jevResult: {
        intent: 'TEMPORAL_PREDICTIVE',
        selectedSpecialistSlugs: ['aci_career', 'aci_wealth', 'consultant_leak'],
      },
    });
    assert.equal(autoOnly.temporalTriggerReason, 'jev_auto_temporal');
    assert.deepEqual(
      autoOnly.requests.map((r) => `${r.role}:${r.slug}`),
      [
        'general:aci_general',
        'temporal:aci_temporal',
        'pinned:aci_career',
        'pinned:aci_wealth',
        'consultant:consultant_vedic_test',
      ]
    );

    const manualAndAuto = resolveCompanionVedicCiModifierPlan({
      vedicCiConfig: {
        execution_mode: 'adaptive_ci',
        include_temporal_modifier: true,
        jev_auto_temporal_modifier: true,
        jev_always_include_pinned: false,
        pinned_modifier_slugs: ['aci_career'],
      },
      jevResult: {
        intent: 'TEMPORAL_PREDICTIVE',
        selectedSpecialistSlugs: ['aci_relationships'],
      },
    });
    assert.equal(manualAndAuto.temporalTriggerReason, 'manual_and_jev_auto');
    assert.deepEqual(
      manualAndAuto.requests.map((r) => r.slug),
      ['aci_general', 'aci_temporal', 'aci_relationships']
    );

    const nonTemporalNoManual = resolveCompanionVedicCiModifierPlan({
      vedicCiConfig: {
        execution_mode: 'adaptive_ci',
        include_temporal_modifier: false,
        jev_auto_temporal_modifier: true,
        pinned_modifier_slugs: ['aci_career'],
      },
      jevResult: {
        intent: 'STRUCTURAL_EXPLORATORY',
        selectedSpecialistSlugs: ['aci_wealth'],
      },
    });
    assert.equal(nonTemporalNoManual.temporalTriggerReason, 'off');
    assert.ok(!nonTemporalNoManual.requests.some((r) => r.role === 'temporal'));
  });

  // 4. End-to-end Adaptive CI assembly order, deduplication, auto-temporal, excluded-by-limit, zero legacy dump
  await test('End-to-end Adaptive CI assembles exact prompt order, respects jev_max_specialists, excludes legacy dump & aci_output_format', async () => {
    let streamedChunks = '';
    const res = await runCompanionDirectCiConsultation({
      actorUserId: 'user_test_1',
      companionSlug: 'test_vedic_consultant',
      companionName: 'Test Vedic Consultant',
      vedicCiConfig: {
        execution_mode: 'adaptive_ci',
        representation: 'micro',
        include_temporal_ci: true,
        strict_ci_only: true,
        general_modifier_slug: 'aci_general',
        include_temporal_modifier: false,
        temporal_modifier_slug: 'aci_temporal',
        pinned_modifier_slugs: ['aci_career'],
        consultant_master_modifier_slug: 'consultant_vedic_test',
        jev_use_council_catalogue: true,
        jev_always_include_pinned: true,
        jev_auto_temporal_modifier: true,
        jev_max_specialists: 2,
        jev_fallback_policy: 'use_pinned_and_warn',
      },
      personalityV2: {
        ...DEFAULT_COMPANION_PERSONALITY_V2,
        domain_intelligence: 'DOMAIN_INTELLIGENCE_MARKER',
      },
      profile: {
        id: 'prof_1',
        name: 'Aarav',
        has_birth_chart: true,
        chart_json: { ascendant: 'Aries' },
      },
      assemblyManifest: makeManifest(),
      userPrompt: 'When will my career shift in the next two years?',
      historyMessages: [],
      modelUsed: 'mock-model',
      temperature: 0.4,
      maxOutputTokens: 1200,
      verificationModifierText: 'VERIFY_ONCE_MARKER',
      consultationMarkdownOverride: {
        microMd: 'CI_NATAL_MICRO_MARKER',
        temporalMd: 'CI_TEMPORAL_MARKER',
        mode: 'micro',
        source: 'snapshot_044',
      },
      modifierResolver: makeDefaultResolver(),
      adaptiveCiOverrides: {
        adaptiveConfigOverride: makeAdaptiveConfig(),
        jevApiKeyOverride: 'mock-key',
        jevFetchImpl: makeJevOkFetch({
          primary: 'aci_career',
          secondary: 'aci_wealth',
          tertiary: 'aci_relationships', // should be excluded by jev_max_specialists=2
          intent: 'TEMPORAL_PREDICTIVE',
          fluency: 'practitioner',
        }),
        specialistPromptsBySlug: BASE_SPECIALIST_PROMPTS,
      },
      llmStreamAdapter: async ({ onChunk }) => {
        onChunk('Grounded adaptive response.');
        return { fullText: 'Grounded adaptive response.', tokensIn: 100, tokensOut: 20, aborted: false };
      },
      onChunk: (c) => {
        streamedChunks += c;
      },
    });

    assert.equal(res.diagnostics.runner, 'companion_adaptive_ci_v2');
    assert.equal(res.diagnostics.blocked, false);
    assert.equal(res.diagnostics.legacyFallbackUsed, false);
    assert.equal(res.diagnostics.aciOutputFormatExcluded, true);
    assert.equal(res.diagnostics.verificationModifierInjectedCount, 1);
    assert.equal(res.diagnostics.temporalModifierInjected, true);
    assert.equal(res.diagnostics.jevRouting?.source, 'jev');
    assert.equal(res.diagnostics.jevRouting?.jevAttempted, true);
    assert.equal(res.diagnostics.jevRouting?.intent, 'TEMPORAL_PREDICTIVE');
    assert.equal(res.diagnostics.jevRouting?.fluency, 'practitioner');
    assert.deepEqual(res.diagnostics.jevRouting?.selectedSpecialistSlugs, ['aci_career', 'aci_wealth']);
    assert.deepEqual(res.diagnostics.jevRouting?.excludedByLimitSlugs, ['aci_relationships']);
    assert.equal(res.diagnostics.jevRouting?.temporalTriggerReason, 'jev_auto_temporal');
    assert.equal(res.diagnostics.jevRouting?.fallbackUsed, false);
    assert.equal(streamedChunks, 'Grounded adaptive response.');

    const prompt = res.assembledSystemPrompt;
    assert.ok(!prompt.includes('LEGACY_LAYER5_CHART_JSON_DUMP_MUST_NOT_APPEAR_WITH_CI'));
    assert.ok(!prompt.includes('aci_format_'));

    // Assert exact ordering
    const markers = [
      'LAYER1_HARD_GUARDRAILS_MARKER',
      'LAYER3_CONSULTANT_VOICE_MARKER',
      'GENERAL_MODIFIER_BODY',
      'TEMPORAL_MODIFIER_BODY',
      'CAREER_MODIFIER_BODY',
      'WEALTH_MODIFIER_BODY',
      'CONSULTANT_MASTER_MODIFIER_BODY',
      'DOMAIN_INTELLIGENCE_MARKER',
      'CI_NATAL_MICRO_MARKER',
      'CI_TEMPORAL_MARKER',
      'LAYER4_LIVING_CONTEXT_MARKER',
      'LAYER6_TURN_CONTROLS_MARKER',
      'VERIFY_ONCE_MARKER',
    ];
    let lastIdx = -1;
    for (const m of markers) {
      const idx = prompt.indexOf(m);
      assert.ok(idx > lastIdx, `Expected marker "${m}" after index ${lastIdx}, got ${idx}`);
      lastIdx = idx;
    }
    // Verify career modifier only appeared once (deduplicated between pinned and JEV)
    assert.equal(prompt.split('CAREER_MODIFIER_BODY').length - 1, 1);
    assert.equal(prompt.split('VERIFY_ONCE_MARKER').length - 1, 1);
  });

  // 5. JEV failure with block_turn
  await test('JEV failure with jev_fallback_policy=block_turn blocks turn with 0 credits and slug-free message', async () => {
    let chunkMsg = '';
    const res = await runCompanionDirectCiConsultation({
      actorUserId: 'user_test_2',
      companionSlug: 'test_vedic_consultant',
      companionName: 'Test Vedic Consultant',
      vedicCiConfig: {
        execution_mode: 'adaptive_ci',
        representation: 'micro',
        strict_ci_only: true,
        jev_fallback_policy: 'block_turn',
      },
      profile: { id: 'prof_1', has_birth_chart: true, chart_json: { ascendant: 'Aries' } },
      assemblyManifest: makeManifest(),
      userPrompt: 'Tell me about my career.',
      historyMessages: [],
      modelUsed: 'mock-model',
      temperature: 0.4,
      maxOutputTokens: 1200,
      consultationMarkdownOverride: { microMd: 'CI_NATAL_MICRO', mode: 'micro', source: 'snapshot_044' },
      modifierResolver: makeDefaultResolver(),
      adaptiveCiOverrides: {
        adaptiveConfigOverride: makeAdaptiveConfig(),
        jevApiKeyOverride: 'mock-key',
        jevFetchImpl: (async () => new Response('boom', { status: 500 })) as typeof fetch,
        specialistPromptsBySlug: BASE_SPECIALIST_PROMPTS,
      },
      onChunk: (c) => {
        chunkMsg += c;
      },
    });

    assert.equal(res.diagnostics.blocked, true);
    assert.equal(res.diagnostics.blockedCategory, 'jev_routing_failed');
    assert.equal(res.creditsCharged, 0);
    assert.equal(res.diagnostics.creditsCharged, 0);
    assert.equal(res.diagnostics.jevRouting?.fallbackUsed, true);
    assert.equal(res.diagnostics.jevRouting?.fallbackPolicy, 'block_turn');
    assert.ok(chunkMsg.length > 0);
    assert.ok(!chunkMsg.includes('aci_'), 'User-safe block message must not leak modifier slugs');
    assert.ok(!chunkMsg.includes('consultant_'), 'User-safe block message must not leak consultant slugs');
  });

  // 6. JEV failure with use_pinned_and_warn
  await test('JEV failure (missing key) with use_pinned_and_warn proceeds with pinned modifiers and records fallback warning', async () => {
    const res = await runCompanionDirectCiConsultation({
      actorUserId: 'user_test_3',
      companionSlug: 'test_vedic_consultant',
      companionName: 'Test Vedic Consultant',
      vedicCiConfig: {
        execution_mode: 'adaptive_ci',
        representation: 'micro',
        include_temporal_modifier: true,
        pinned_modifier_slugs: ['aci_career'],
        strict_ci_only: true,
        jev_fallback_policy: 'use_pinned_and_warn',
      },
      profile: { id: 'prof_1', has_birth_chart: true, chart_json: { ascendant: 'Aries' } },
      assemblyManifest: makeManifest(),
      userPrompt: 'Career guidance please.',
      historyMessages: [],
      modelUsed: 'mock-model',
      temperature: 0.4,
      maxOutputTokens: 1200,
      consultationMarkdownOverride: { microMd: 'CI_NATAL_MICRO', mode: 'micro', source: 'snapshot_044' },
      modifierResolver: makeDefaultResolver(),
      adaptiveCiOverrides: {
        adaptiveConfigOverride: makeAdaptiveConfig(),
        jevApiKeyOverride: '', // triggers missing_api_key failure
        specialistPromptsBySlug: BASE_SPECIALIST_PROMPTS,
      },
      llmStreamAdapter: async ({ onChunk }) => {
        onChunk('Pinned fallback response.');
        return { fullText: 'Pinned fallback response.', tokensIn: 50, tokensOut: 10, aborted: false };
      },
    });

    assert.equal(res.diagnostics.blocked, false);
    assert.equal(res.diagnostics.jevRouting?.source, 'missing_api_key');
    assert.equal(res.diagnostics.jevRouting?.fallbackUsed, true);
    assert.ok(Boolean(res.diagnostics.jevRouting?.fallbackReason));
    assert.ok(res.assembledSystemPrompt.includes('GENERAL_MODIFIER_BODY'));
    assert.ok(res.assembledSystemPrompt.includes('TEMPORAL_MODIFIER_BODY'));
    assert.ok(res.assembledSystemPrompt.includes('CAREER_MODIFIER_BODY'));
    assert.ok(
      res.inspectorTrace.performance.errorsAndDegradedNotes.some((n) => n.includes('JEV Fallback')),
      'Inspector trace must surface JEV fallback warning'
    );
  });

  // 7. Missing aci_general, missing consultant_* modifier, missing Natal CI all block with 0 credits
  await test('Missing aci_general, missing consultant_* modifier, and missing Natal CI all block explicitly with 0 credits', async () => {
    const missingGen = await runCompanionDirectCiConsultation({
      actorUserId: 'u',
      companionSlug: 'c',
      companionName: 'C',
      vedicCiConfig: { execution_mode: 'adaptive_ci', representation: 'micro', strict_ci_only: true },
      profile: { id: 'p', has_birth_chart: true, chart_json: { ascendant: 'Aries' } },
      assemblyManifest: makeManifest(),
      userPrompt: 'Test',
      historyMessages: [],
      modelUsed: 'mock',
      temperature: 0.3,
      maxOutputTokens: 500,
      consultationMarkdownOverride: { microMd: 'CI_NATAL', mode: 'micro', source: 'snapshot_044' },
      modifierResolver: makeDefaultResolver({
        aci_general: makeMockPrompt('aci_general', '', 'missing'),
      }),
      adaptiveCiOverrides: {
        adaptiveConfigOverride: makeAdaptiveConfig(),
        jevApiKeyOverride: 'mock-key',
        jevFetchImpl: makeJevOkFetch({ primary: 'aci_career' }),
        specialistPromptsBySlug: BASE_SPECIALIST_PROMPTS,
      },
    });
    assert.equal(missingGen.diagnostics.blocked, true);
    assert.equal(missingGen.diagnostics.blockedCategory, 'missing_mandatory_modifier');
    assert.equal(missingGen.creditsCharged, 0);

    const missingConsultant = await runCompanionDirectCiConsultation({
      actorUserId: 'u',
      companionSlug: 'c',
      companionName: 'C',
      vedicCiConfig: {
        execution_mode: 'adaptive_ci',
        representation: 'micro',
        strict_ci_only: true,
        consultant_master_modifier_slug: 'consultant_vedic_missing',
      },
      profile: { id: 'p', has_birth_chart: true, chart_json: { ascendant: 'Aries' } },
      assemblyManifest: makeManifest(),
      userPrompt: 'Test',
      historyMessages: [],
      modelUsed: 'mock',
      temperature: 0.3,
      maxOutputTokens: 500,
      consultationMarkdownOverride: { microMd: 'CI_NATAL', mode: 'micro', source: 'snapshot_044' },
      modifierResolver: makeDefaultResolver(),
      adaptiveCiOverrides: {
        adaptiveConfigOverride: makeAdaptiveConfig(),
        jevApiKeyOverride: 'mock-key',
        jevFetchImpl: makeJevOkFetch({ primary: 'none' }),
        specialistPromptsBySlug: BASE_SPECIALIST_PROMPTS,
      },
    });
    assert.equal(missingConsultant.diagnostics.blocked, true);
    assert.equal(missingConsultant.diagnostics.blockedCategory, 'missing_selected_modifier');
    assert.equal(missingConsultant.creditsCharged, 0);

    const missingCi = await runCompanionDirectCiConsultation({
      actorUserId: 'u',
      companionSlug: 'c',
      companionName: 'C',
      vedicCiConfig: {
        execution_mode: 'adaptive_ci',
        representation: 'micro',
        strict_ci_only: true,
        allow_legacy_fallback: false,
      },
      profile: { id: 'p', has_birth_chart: true, chart_json: { ascendant: 'Aries' } },
      assemblyManifest: makeManifest(),
      userPrompt: 'Test',
      historyMessages: [],
      modelUsed: 'mock',
      temperature: 0.3,
      maxOutputTokens: 500,
      modifierResolver: makeDefaultResolver(),
      markdownBundleLoader: async () => null,
      adaptiveCiOverrides: {
        adaptiveConfigOverride: makeAdaptiveConfig(),
        jevApiKeyOverride: 'mock-key',
        jevFetchImpl: makeJevOkFetch({ primary: 'none' }),
        specialistPromptsBySlug: BASE_SPECIALIST_PROMPTS,
      },
    });
    assert.equal(missingCi.diagnostics.blocked, true);
    assert.equal(missingCi.diagnostics.blockedCategory, 'missing_natal_ci');
    assert.equal(missingCi.isSnapshotPendingAnalyticalWait, true);
    assert.equal(missingCi.creditsCharged, 0);
  });

  // 8. Strict isolation checks
  await test('Strict isolation: Adaptive CI only fires for opted-in Vedic Consultants with chart attached', () => {
    const base = {
      activePillar: 'companion',
      hasVedicChartAccess: true,
      vedicCiConfig: { execution_mode: 'adaptive_ci' as const },
      hasProfileChart: true,
    };
    assert.equal(shouldRunCompanionAdaptiveCi(base), true);
    assert.equal(shouldRunCompanionVedicCi(base), true);
    assert.equal(shouldRunCompanionDirectCi(base), false);

    assert.equal(
      shouldRunCompanionAdaptiveCi({ ...base, vedicCiConfig: { execution_mode: 'direct_ci' } }),
      false
    );
    assert.equal(
      shouldRunCompanionAdaptiveCi({ ...base, vedicCiConfig: { execution_mode: 'legacy_o01_o12' } }),
      false
    );
    assert.equal(shouldRunCompanionAdaptiveCi({ ...base, hasVedicChartAccess: false }), false);
    assert.equal(shouldRunCompanionAdaptiveCi({ ...base, hasProfileChart: false }), false);
    assert.equal(shouldRunCompanionAdaptiveCi({ ...base, activePillar: 'council' }), false);
    assert.equal(shouldRunCompanionAdaptiveCi({ ...base, activePillar: 'clarity' }), false);
  });

  console.log(`\nALL ${passed}/${passed} Phase 2 checks PASSED.`);
}

run().catch((err) => {
  console.error('\nPhase 2 verification FAILED:', err);
  process.exit(1);
});
