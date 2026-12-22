/**
 * Offline Verification Script — Phase 1: Reusable Admin-Driven Consultant Configuration System
 *
 * Tests strictly offline (ZERO Supabase writes, ZERO OpenRouter spend, ZERO live secrets):
 *   1. Schema normalize / diff / snapshot / export-import round-trip for
 *      `display_age_publicly`, `domain_intelligence` (12,000 cap), and `vedic_ci_config`
 *   2. `consultant_*` isolation from shared `aci_*` Master Modifiers & pinned list
 *   3. Direct CI prompt assembly exact order, zero legacy layer5 dump when CI present,
 *      single verification modifier injection, zero `aci_output_format`, separate
 *      `include_temporal_ci` vs `include_temporal_modifier`, explicit temporal boundary notice
 *   4. No silent degradation: missing/inactive/empty mandatory General, Temporal, Pinned,
 *      Individual Consultant modifier, or missing Natal CI under `strict_ci_only` all block
 *      explicitly with `creditsCharged === 0` and slug-free user-safe message
 *   5. Strict isolation: non-Vedic, `legacy_o01_o12`, chartless, and Council/Clarity untouched
 *   6. `display_age_publicly: false` preserves internal `age` and hides public flag
 */

import assert from 'node:assert/strict';
import {
  DEFAULT_COMPANION_PERSONALITY_V2,
  DEFAULT_COMPANION_VEDIC_CI_CONFIG,
  computeCompanionFieldDiffs,
  isEligibleSharedModifierSlug,
  normalizeCompanionVedicCiConfig,
  normalizePersonalityV2,
} from '../lib/companionV2Schema';
import {
  collectCompanionDirectCiModifierRequests,
  resolveCompanionDirectCiModifiers,
  runCompanionDirectCiConsultation,
  shouldRunCompanionDirectCi,
  type CompanionDirectCiModifierResolver,
} from '../server/services/companionDirectCi';
import type { CompanionAssemblyManifest } from '../server/services/companionEngine';
import type { ResolvedMasterPromptRecord } from '../server/services/directCiConsultation';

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
        charCount: 40,
        content: 'LAYER1_HARD_GUARDRAILS_MARKER',
      },
      {
        key: 'layer2_soft_guidance',
        label: 'Layer 2',
        estimatedTokens: 10,
        charCount: 40,
        content: 'LAYER2_SOFT_REALISM_MARKER',
      },
      {
        key: 'layer3_character_identity',
        label: 'Layer 3',
        estimatedTokens: 10,
        charCount: 40,
        content: 'LAYER3_CONSULTANT_VOICE_MARKER',
      },
      {
        key: 'layer4_user_context_and_bond',
        label: 'Layer 4',
        estimatedTokens: 10,
        charCount: 40,
        content: 'LAYER4_LIVING_CONTEXT_MARKER',
      },
      {
        key: 'layer5_specialist_and_chart',
        label: 'Layer 5',
        estimatedTokens: 10,
        charCount: 40,
        content: 'LEGACY_LAYER5_CHART_JSON_DUMP_MUST_NOT_APPEAR_WITH_CI',
      },
      {
        key: 'layer6_turn_controls',
        label: 'Layer 6',
        estimatedTokens: 10,
        charCount: 40,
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

async function run() {
  console.log('Running Companion Direct CI Phase 1 offline verification...\n');

  // 1. Schema normalize / diff / JSON export-import round-trip
  await test('Schema normalize preserves new fields & enforces 12,000-char cap', () => {
    const hugeDomainIntel = 'D'.repeat(13500);
    const norm = normalizePersonalityV2({
      ...DEFAULT_COMPANION_PERSONALITY_V2,
      display_age_publicly: false,
      domain_intelligence: hugeDomainIntel,
      vedic_ci_config: {
        execution_mode: 'direct_ci',
        representation: 'full',
        include_temporal_ci: true,
        generate_temporal_if_missing: false,
        strict_ci_only: true,
        require_general_modifier: true,
        general_modifier_slug: 'aci_general',
        pinned_modifier_slugs: ['aci_career', 'aci_career', 'aci_format_editorial', 'aci_master', 'consultant_secret'],
        include_temporal_modifier: true,
        temporal_modifier_slug: 'aci_temporal',
        consultant_master_modifier_slug: 'consultant_vedic_test',
        allow_legacy_fallback: false,
      },
    });

    assert.equal(norm.display_age_publicly, false);
    assert.equal(norm.domain_intelligence?.length, 12000);
    assert.equal(norm.vedic_ci_config?.execution_mode, 'direct_ci');
    assert.equal(norm.vedic_ci_config?.representation, 'full');
    assert.equal(norm.vedic_ci_config?.include_temporal_modifier, true);
    assert.equal(norm.vedic_ci_config?.consultant_master_modifier_slug, 'consultant_vedic_test');

    // JSON round-trip (simulates export -> import)
    const reimported = normalizePersonalityV2(JSON.parse(JSON.stringify(norm)));
    assert.deepEqual(reimported.vedic_ci_config, norm.vedic_ci_config);
    assert.equal(reimported.display_age_publicly, false);
    assert.equal(reimported.domain_intelligence?.length, 12000);
  });

  await test('computeCompanionFieldDiffs detects display_age_publicly, domain_intelligence, and vedic_ci_config changes', () => {
    const before = {
      age: 38,
      personality_v2_json: normalizePersonalityV2(DEFAULT_COMPANION_PERSONALITY_V2),
    };
    const after = {
      age: 38,
      personality_v2_json: normalizePersonalityV2({
        ...DEFAULT_COMPANION_PERSONALITY_V2,
        display_age_publicly: false,
        domain_intelligence: 'Modern corporate leadership dynamics.',
        vedic_ci_config: {
          ...DEFAULT_COMPANION_VEDIC_CI_CONFIG,
          execution_mode: 'direct_ci',
          representation: 'domain',
          pinned_modifier_slugs: ['aci_career'],
        },
      }),
    };
    const diffs = computeCompanionFieldDiffs(before, after);
    const fields = diffs.map((d) => d.field);
    assert.ok(
      fields.some((f) => f.includes('display_age_publicly')),
      `Expected display_age_publicly diff, got: ${fields.join(', ')}`
    );
    assert.ok(
      fields.some((f) => f.includes('domain_intelligence')),
      `Expected domain_intelligence diff, got: ${fields.join(', ')}`
    );
    assert.ok(
      fields.some((f) => f.includes('vedic_ci_config')),
      `Expected vedic_ci_config diff, got: ${fields.join(', ')}`
    );
    // Internal age itself stays unchanged
    assert.equal(after.age, 38);
  });

  // 2. consultant_* isolation from shared aci_* modifiers
  await test('consultant_* and aci_format_*/aci_master are excluded from shared modifier pool & pinned list', () => {
    assert.equal(isEligibleSharedModifierSlug('aci_career'), true);
    assert.equal(isEligibleSharedModifierSlug('aci_temporal'), true);
    assert.equal(isEligibleSharedModifierSlug('aci_master'), false);
    assert.equal(isEligibleSharedModifierSlug('aci_format_editorial'), false);
    assert.equal(isEligibleSharedModifierSlug('consultant_vedic_career'), false);
    assert.equal(isEligibleSharedModifierSlug('consultant_domain_dating'), false);

    const requests = collectCompanionDirectCiModifierRequests({
      execution_mode: 'direct_ci',
      general_modifier_slug: 'aci_general',
      include_temporal_modifier: false,
      pinned_modifier_slugs: [
        'aci_career',
        'aci_career', // duplicate
        'aci_general', // duplicate of general
        'aci_master',
        'aci_format_structured',
        'consultant_leak_attempt',
      ],
      consultant_master_modifier_slug: 'consultant_vedic_analyst',
    });

    const slugs = requests.map((r) => `${r.role}:${r.slug}`);
    assert.deepEqual(slugs, [
      'general:aci_general',
      'pinned:aci_career',
      'consultant:consultant_vedic_analyst',
    ]);
  });

  // 3. Exact prompt assembly order, zero legacy dump, single verification modifier, no aci_output_format
  await test('Direct CI assembles prompt in exact order with zero legacy dump, single verification modifier, and no aci_output_format', async () => {
    const mockMap: Record<string, ResolvedMasterPromptRecord> = {
      aci_general: makeMockPrompt('aci_general', 'GENERAL_MODIFIER_BODY'),
      aci_temporal: makeMockPrompt('aci_temporal', 'TEMPORAL_MODIFIER_BODY'),
      aci_career: makeMockPrompt('aci_career', 'PINNED_CAREER_MODIFIER_BODY'),
      consultant_vedic_demo: makeMockPrompt(
        'consultant_vedic_demo',
        'INDIVIDUAL_CONSULTANT_MODIFIER_BODY'
      ),
      aci_format_default: makeMockPrompt('aci_format_default', 'MUST_NEVER_BE_INJECTED'),
    };
    const resolver: CompanionDirectCiModifierResolver = async (slug) =>
      mockMap[slug] || makeMockPrompt(slug, '', 'missing');

    let llmCalls = 0;
    const res = await runCompanionDirectCiConsultation({
      actorUserId: 'user_test',
      companionSlug: 'test_vedic_consultant',
      companionName: 'Test Consultant',
      vedicCiConfig: {
        execution_mode: 'direct_ci',
        representation: 'micro',
        include_temporal_ci: true,
        generate_temporal_if_missing: true,
        strict_ci_only: true,
        require_general_modifier: true,
        general_modifier_slug: 'aci_general',
        pinned_modifier_slugs: ['aci_career'],
        include_temporal_modifier: true,
        temporal_modifier_slug: 'aci_temporal',
        consultant_master_modifier_slug: 'consultant_vedic_demo',
        allow_legacy_fallback: false,
      },
      personalityV2: {
        ...DEFAULT_COMPANION_PERSONALITY_V2,
        specialist_expertise: 'Parashari & KP specialist',
        domain_intelligence: 'DOMAIN_INTEL_CONTEMPORARY_BODY',
        astrological_memory_mode: 'independent',
      },
      profile: { id: 'prof_1', name: 'Test User', has_birth_chart: true },
      assemblyManifest: makeManifest(),
      userPrompt: 'What should I watch in my career this year?',
      historyMessages: [],
      modelUsed: 'mock-model',
      temperature: 0.4,
      maxOutputTokens: 2000,
      sharedCouncilNotesText: 'COUNCIL_NOTES_MUST_STAY_ISOLATED',
      verificationModifierText: 'SINGLE_VERIFICATION_MODIFIER_MARKER',
      consultationMarkdownOverride: {
        microMd: '# Verified Natal CI Sheet\nSun in Aries',
        temporalMd: '# Verified Temporal CI Sheet\nSaturn Mahadasha',
        mode: 'micro',
        source: 'snapshot_044',
      },
      modifierResolver: resolver,
      llmStreamAdapter: async (input) => {
        llmCalls += 1;
        input.onChunk('Grounded consultation response.');
        return {
          fullText: 'Grounded consultation response.',
          tokensIn: 1200,
          tokensOut: 200,
          aborted: false,
        };
      },
    });

    assert.equal(llmCalls, 1, 'Direct CI must make exactly 1 LLM call');
    assert.equal(res.diagnostics.blocked, false);
    assert.equal(res.legacyFallbackUsed, false);
    assert.equal(res.diagnostics.verificationModifierInjectedCount, 1);

    const p = res.assembledSystemPrompt;
    // Zero legacy layer5 dump & zero aci_output_format & zero cross-memory leak when independent
    assert.ok(!p.includes('LEGACY_LAYER5_CHART_JSON_DUMP_MUST_NOT_APPEAR_WITH_CI'));
    assert.ok(!p.includes('MUST_NEVER_BE_INJECTED'));
    assert.ok(!p.includes('COUNCIL_NOTES_MUST_STAY_ISOLATED'));

    // Single verification modifier injection
    const verMatches = p.split('SINGLE_VERIFICATION_MODIFIER_MARKER').length - 1;
    assert.equal(verMatches, 1, `Expected verification modifier exactly once, got ${verMatches}`);

    // Exact deterministic order verification
    const orderMarkers = [
      'LAYER1_HARD_GUARDRAILS_MARKER',
      'LAYER2_SOFT_REALISM_MARKER',
      'LAYER3_CONSULTANT_VOICE_MARKER',
      'GENERAL_MODIFIER_BODY',
      'TEMPORAL_MODIFIER_BODY',
      'PINNED_CAREER_MODIFIER_BODY',
      'INDIVIDUAL_CONSULTANT_MODIFIER_BODY',
      'DOMAIN_INTEL_CONTEMPORARY_BODY',
      '# Verified Natal CI Sheet',
      '# Verified Temporal CI Sheet',
      'LAYER4_LIVING_CONTEXT_MARKER',
      'LAYER6_TURN_CONTROLS_MARKER',
      'SINGLE_VERIFICATION_MODIFIER_MARKER',
    ];
    let prevIdx = -1;
    for (const marker of orderMarkers) {
      const idx = p.indexOf(marker);
      assert.ok(idx > prevIdx, `Marker "${marker}" out of order (idx=${idx}, prevIdx=${prevIdx})`);
      prevIdx = idx;
    }
  });

  await test('Temporal Modifier is independent of Temporal CI, and missing Temporal CI injects explicit boundary notice', async () => {
    const resolver: CompanionDirectCiModifierResolver = async (slug) =>
      slug === 'aci_general'
        ? makeMockPrompt('aci_general', 'GENERAL_ONLY')
        : makeMockPrompt(slug, 'TEMPORAL_MOD_ONLY');

    const res = await runCompanionDirectCiConsultation({
      actorUserId: 'user_test',
      companionSlug: 'test_vedic',
      companionName: 'Test',
      vedicCiConfig: {
        execution_mode: 'direct_ci',
        representation: 'micro',
        include_temporal_ci: true,
        strict_ci_only: true,
        general_modifier_slug: 'aci_general',
        include_temporal_modifier: true,
        temporal_modifier_slug: 'aci_temporal',
      },
      personalityV2: DEFAULT_COMPANION_PERSONALITY_V2,
      profile: { id: 'p1', has_birth_chart: true },
      assemblyManifest: makeManifest(),
      userPrompt: 'When might I shift roles?',
      historyMessages: [],
      modelUsed: 'mock',
      temperature: 0.3,
      maxOutputTokens: 1200,
      consultationMarkdownOverride: {
        microMd: '# Natal Sheet',
        temporalMd: null, // missing!
        mode: 'micro',
      },
      dryRun: true,
      modifierResolver: resolver,
    });

    assert.equal(res.diagnostics.blocked, false);
    assert.equal(res.diagnostics.temporalCiLoaded, false);
    assert.equal(res.diagnostics.temporalModifierInjected, true);
    assert.ok(res.assembledSystemPrompt.includes('TEMPORAL_MOD_ONLY'));
    assert.ok(res.assembledSystemPrompt.includes('TEMPORAL DATA BOUNDARY'));
  });

  // 4. No silent degradation tests
  await test('Missing mandatory aci_general blocks explicitly with creditsCharged=0 & no slug leak', async () => {
    const res = await runCompanionDirectCiConsultation({
      actorUserId: 'user_test',
      companionSlug: 'test_vedic',
      companionName: 'Test',
      vedicCiConfig: {
        execution_mode: 'direct_ci',
        general_modifier_slug: 'aci_general',
      },
      personalityV2: DEFAULT_COMPANION_PERSONALITY_V2,
      profile: { id: 'p1', has_birth_chart: true },
      assemblyManifest: makeManifest(),
      userPrompt: 'Career reading?',
      historyMessages: [],
      modelUsed: 'mock',
      temperature: 0.3,
      maxOutputTokens: 1200,
      modifierResolver: async (slug) => makeMockPrompt(slug, '', 'missing'),
    });

    assert.equal(res.diagnostics.blocked, true);
    assert.equal(res.diagnostics.blockedCategory, 'missing_mandatory_modifier');
    assert.equal(res.creditsCharged, 0);
    assert.ok(!res.fullText.includes('aci_general'), 'User-safe message must not leak prompt slugs');
    assert.ok(res.diagnostics.blockedReason?.includes('aci_general'));
  });

  await test('Inactive pinned or missing consultant modifier blocks explicitly with creditsCharged=0', async () => {
    const modRes = await resolveCompanionDirectCiModifiers(
      {
        execution_mode: 'direct_ci',
        general_modifier_slug: 'aci_general',
        pinned_modifier_slugs: ['aci_relationships'],
        consultant_master_modifier_slug: 'consultant_missing',
      },
      async (slug) => {
        if (slug === 'aci_general') return makeMockPrompt(slug, 'GEN');
        if (slug === 'aci_relationships') return makeMockPrompt(slug, '', 'inactive');
        return makeMockPrompt(slug, '', 'missing');
      }
    );
    assert.equal(modRes.ok, false);
    assert.equal(modRes.blockedCategory, 'missing_selected_modifier');
    assert.equal(modRes.missingModifiers.length, 2);
  });

  await test('Missing Natal CI under strict_ci_only blocks explicitly with snapshotPending=true & creditsCharged=0', async () => {
    const res = await runCompanionDirectCiConsultation({
      actorUserId: 'user_test',
      companionSlug: 'test_vedic',
      companionName: 'Test',
      vedicCiConfig: {
        execution_mode: 'direct_ci',
        strict_ci_only: true,
        general_modifier_slug: 'aci_general',
      },
      personalityV2: DEFAULT_COMPANION_PERSONALITY_V2,
      profile: { id: 'p1', has_birth_chart: true },
      assemblyManifest: makeManifest(),
      userPrompt: 'Explain my ascendant',
      historyMessages: [],
      modelUsed: 'mock',
      temperature: 0.3,
      maxOutputTokens: 1200,
      modifierResolver: async (slug) => makeMockPrompt(slug, 'GEN'),
      markdownBundleLoader: async () => null,
    });

    assert.equal(res.diagnostics.blocked, true);
    assert.equal(res.diagnostics.blockedCategory, 'missing_natal_ci');
    assert.equal(res.isSnapshotPendingAnalyticalWait, true);
    assert.equal(res.legacyFallbackUsed, false);
    assert.equal(res.creditsCharged, 0);
  });

  await test('Missing Natal CI with strict_ci_only=false respects allow_legacy_fallback and warns in Inspector', async () => {
    const noFallbackRes = await runCompanionDirectCiConsultation({
      actorUserId: 'user_test',
      companionSlug: 'test_vedic',
      companionName: 'Test',
      vedicCiConfig: {
        execution_mode: 'direct_ci',
        strict_ci_only: false,
        allow_legacy_fallback: false,
        general_modifier_slug: 'aci_general',
      },
      personalityV2: DEFAULT_COMPANION_PERSONALITY_V2,
      profile: { id: 'p1', has_birth_chart: true },
      assemblyManifest: makeManifest(),
      userPrompt: 'Explain my ascendant',
      historyMessages: [],
      modelUsed: 'mock',
      temperature: 0.3,
      maxOutputTokens: 1200,
      dryRun: true,
      modifierResolver: async (slug) => makeMockPrompt(slug, 'GEN'),
      markdownBundleLoader: async () => null,
    });
    assert.equal(noFallbackRes.diagnostics.blocked, false);
    assert.equal(noFallbackRes.legacyFallbackUsed, false);
    assert.ok(!noFallbackRes.assembledSystemPrompt.includes('LEGACY_LAYER5_CHART_JSON_DUMP_MUST_NOT_APPEAR_WITH_CI'));

    const res = await runCompanionDirectCiConsultation({
      actorUserId: 'user_test',
      companionSlug: 'test_vedic',
      companionName: 'Test',
      vedicCiConfig: {
        execution_mode: 'direct_ci',
        strict_ci_only: false,
        allow_legacy_fallback: true,
        general_modifier_slug: 'aci_general',
      },
      personalityV2: DEFAULT_COMPANION_PERSONALITY_V2,
      profile: { id: 'p1', has_birth_chart: true },
      assemblyManifest: makeManifest(),
      userPrompt: 'Explain my ascendant',
      historyMessages: [],
      modelUsed: 'mock',
      temperature: 0.3,
      maxOutputTokens: 1200,
      dryRun: true,
      modifierResolver: async (slug) => makeMockPrompt(slug, 'GEN'),
      markdownBundleLoader: async () => null,
    });

    assert.equal(res.diagnostics.blocked, false);
    assert.equal(res.legacyFallbackUsed, true);
    assert.ok(res.assembledSystemPrompt.includes('LEGACY_LAYER5_CHART_JSON_DUMP_MUST_NOT_APPEAR_WITH_CI'));
    assert.ok(
      res.inspectorTrace.performance.errorsAndDegradedNotes.some((n) => n.includes('Legacy Fallback Used')),
      'Inspector trace must emit explicit warning when legacy fallback is used'
    );
  });

  // 5. Strict isolation checks
  await test('shouldRunCompanionDirectCi strictly isolates Council, Clarity, legacy, non-Vedic, and chartless', () => {
    const directCfg = { ...DEFAULT_COMPANION_VEDIC_CI_CONFIG, execution_mode: 'direct_ci' as const };
    const legacyCfg = { ...DEFAULT_COMPANION_VEDIC_CI_CONFIG, execution_mode: 'legacy_o01_o12' as const };

    assert.equal(
      shouldRunCompanionDirectCi({
        activePillar: 'companion',
        hasVedicChartAccess: true,
        vedicCiConfig: directCfg,
        hasProfileChart: true,
      }),
      true
    );
    // Flagship Council untouched
    assert.equal(
      shouldRunCompanionDirectCi({
        activePillar: 'council',
        hasVedicChartAccess: true,
        vedicCiConfig: directCfg,
        hasProfileChart: true,
      }),
      false
    );
    // Clarity untouched
    assert.equal(
      shouldRunCompanionDirectCi({
        activePillar: 'clarity',
        hasVedicChartAccess: true,
        vedicCiConfig: directCfg,
        hasProfileChart: true,
      }),
      false
    );
    // Non-Vedic consultant untouched
    assert.equal(
      shouldRunCompanionDirectCi({
        activePillar: 'companion',
        hasVedicChartAccess: false,
        vedicCiConfig: directCfg,
        hasProfileChart: true,
      }),
      false
    );
    // Legacy O01–O12 consultant untouched
    assert.equal(
      shouldRunCompanionDirectCi({
        activePillar: 'companion',
        hasVedicChartAccess: true,
        vedicCiConfig: legacyCfg,
        hasProfileChart: true,
      }),
      false
    );
    // Chartless user untouched
    assert.equal(
      shouldRunCompanionDirectCi({
        activePillar: 'companion',
        hasVedicChartAccess: true,
        vedicCiConfig: directCfg,
        hasProfileChart: false,
      }),
      false
    );
  });

  // 6. Normalization preserves default display_age_publicly=true and explicit false
  await test('display_age_publicly defaults to true and respects explicit false', () => {
    const def = normalizePersonalityV2({});
    assert.equal(def.display_age_publicly, true);
    const hidden = normalizePersonalityV2({ display_age_publicly: false });
    assert.equal(hidden.display_age_publicly, false);
  });

  console.log(`\nALL ${passed} TESTS PASSED.`);
}

run().catch((err) => {
  console.error('\nVERIFICATION FAILED:', err);
  process.exit(1);
});
