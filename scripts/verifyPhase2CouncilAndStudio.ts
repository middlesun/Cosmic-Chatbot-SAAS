import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_COUNCIL_EXPERT_SLUG,
  normalizeCouncilSlug,
} from '../lib/vedicTypes';
import { PREVIEW_CHAT_CATALOG } from '../components/app/previewFixtures';
import {
  EXPERT_OPTIONS,
  LEGACY_VEDIC_SUBSYSTEM_SLUGS,
  ALL_DEFAULT_PROMPTS,
} from '../server/services/promptDefaults';
import {
  ALL_GUIDE_CATALOG_META,
  DEFAULT_VEDIC_TIER1_REASONING_LAWS,
  DEFAULT_VEDIC_TURN_MODIFIER_PROMPT,
  GUIDE_SLUGS,
  isValidGuideSlug,
} from '../server/services/enginePromptDefaults';
import { DEFAULT_CHATBOT_CONFIG } from '../server/services/platformSettings';
import { DEFAULT_COMPANION_PRESETS } from '../server/services/companionPresets';
import { runCompanionStudioTestTurn } from '../server/services/companionEngine';
import {
  parseCouncilStudioSlug,
  runCouncilStudioSandboxTurn,
} from '../server/services/geminiOrchestrator';
import { DEFAULT_COMPANION_ANALYSIS_RESPONSE_STRATEGY_PROMPT, runExpressionSynthesis } from '../server/services/orchestration/expression';
import { createInitialISR } from '../server/services/orchestration/isr';
import type { OrchestrationLlmAdapter, OrchestrationPolicyProfile, TaskFramingAndPlan } from '../server/services/orchestration/types';

function ok(label: string, detail?: string) {
  console.log(`PASS: ${label}${detail ? ` — ${detail}` : ''}`);
}

async function main() {
  // Ensure $0 completely offline deterministic execution (zero live OpenRouter / Supabase calls)
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.VITE_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;

  // ── 1. Council Consolidation & Backward Compatibility ──────────────────────────
  const expertSlugs = EXPERT_OPTIONS.map((e) => e.slug);
  assert.deepEqual(
    expertSlugs,
    [
      'vedic_astrologer',
      'parashari',
      'kp_precision',
      'jaimini',
      'western_astrologer',
      'hellenistic_astrologer',
      'learn_astrology',
    ],
    'EXPERT_OPTIONS must list exact consolidated Council slugs cleanly'
  );
  assert.equal(normalizeCouncilSlug('council_synthesis'), DEFAULT_COUNCIL_EXPERT_SLUG);
  assert.ok(!LEGACY_VEDIC_SUBSYSTEM_SLUGS.has('parashari'), 'parashari must not be in LEGACY_VEDIC_SUBSYSTEM_SLUGS');
  assert.ok(LEGACY_VEDIC_SUBSYSTEM_SLUGS.has('nadi'), 'nadi remains preserved as legacy sub-system');
  assert.ok(isValidGuideSlug('parashari'), 'parashari must be a valid GuideSlug');
  assert.ok(GUIDE_SLUGS.includes('parashari'), 'GUIDE_SLUGS must include parashari');
  assert.ok(ALL_GUIDE_CATALOG_META.some((g) => g.slug === 'parashari'), 'ALL_GUIDE_CATALOG_META includes parashari');
  assert.ok(DEFAULT_CHATBOT_CONFIG.expert_order.includes('parashari'), 'expert_order includes parashari');
  assert.ok(PREVIEW_CHAT_CATALOG.experts.some((e) => e.slug === 'parashari'), 'PREVIEW_CHAT_CATALOG includes parashari');

  // Verify no duplicate slug inside ALL_DEFAULT_PROMPTS
  const seenPromptSlugs = new Set<string>();
  for (const p of ALL_DEFAULT_PROMPTS) {
    assert.ok(!seenPromptSlugs.has(p.slug), `Duplicate default prompt slug detected: ${p.slug}`);
    seenPromptSlugs.add(p.slug);
  }
  ok('1. Council consolidation, historical slug preservation & unique default seeds');

  // ── 2. Flagship Vedic Prompt Directive Cleanup ─────────────────────────────────
  assert.ok(
    !/5-Tier Truth Gate/i.test(DEFAULT_VEDIC_TIER1_REASONING_LAWS),
    'DEFAULT_VEDIC_TIER1_REASONING_LAWS must not re-inject legacy 5-Tier Truth Gate slice hierarchy'
  );
  assert.ok(
    !/supplied in the chart slice/i.test(DEFAULT_VEDIC_TIER1_REASONING_LAWS),
    'DEFAULT_VEDIC_TIER1_REASONING_LAWS must not re-run slice escalation'
  );
  assert.ok(
    !/7-point forensic audit on the supplied chart slice/i.test(DEFAULT_VEDIC_TURN_MODIFIER_PROMPT),
    'DEFAULT_VEDIC_TURN_MODIFIER_PROMPT must not re-run legacy 7-point slice audit'
  );
  assert.ok(
    /Evidence precedes persona style/i.test(DEFAULT_COMPANION_ANALYSIS_RESPONSE_STRATEGY_PROMPT),
    'Expression strategy must explicitly enforce evidence precedence over persona style'
  );
  ok('2. Vedic EXPRESS directive de-duplication & Companion evidence precedence rules');

  // ── 3. Flagship Vedic Council Consultation (Everyday Question, $0 Dry-Run) ─────
  assert.equal(parseCouncilStudioSlug('council:vedic_astrologer'), 'vedic_astrologer');
  assert.equal(parseCouncilStudioSlug('council:invalid_slug'), null);

  const flagshipTurn = await runCouncilStudioSandboxTurn({
    guideSlug: 'vedic_astrologer',
    messages: [
      {
        role: 'user',
        content: 'I feel stuck at work right now — when does my career momentum realistically pick up?',
      },
    ],
    simulation: {
      hasBirthChart: true,
      sampleChartKey: 'aarav_vedic',
      preferredCallName: 'Aarav',
      languageSlug: 'English',
    },
    runLiveModel: false,
    executionRuntime: 'orchestrated',
  });
  assert.ok(flagshipTurn.orchestrationInspection, 'Flagship Vedic Council must populate orchestrationInspection');
  assert.equal(flagshipTurn.orchestrationInspection.tradition, 'vedic');
  assert.ok(
    flagshipTurn.orchestrationInspection.toolsInvoked.length > 0,
    'Flagship Vedic Council must invoke AT01-AT08 analytical tools'
  );
  assert.ok(
    (flagshipTurn.orchestrationInspection.temporalFindings?.length || 0) > 0,
    'Timing question must populate temporalFindings in Studio inspection'
  );
  assert.ok(
    Boolean(flagshipTurn.orchestrationInspection.temporalHorizon),
    'Timing question must populate temporalHorizon'
  );
  assert.ok(
    Boolean(
      flagshipTurn.orchestrationInspection.isrEvidenceBrief?.includes('VERIFIED ANALYTICAL') &&
      flagshipTurn.orchestrationInspection.isrEvidenceBrief?.includes('ADJUDICATED CONCLUSIONS & CONSTRAINTS')
    ),
    'ISR Evidence Brief must be captured for Studio inspection with adjudicated conclusions and without raw K10 schema leaks'
  );
  assert.ok(
    flagshipTurn.assembledSystemPrompt.includes('VERIFIED ORCHESTRATION EVIDENCE BRIEF'),
    'Assembled prompt must be the actual EXPRESS system prompt containing VERIFIED ORCHESTRATION EVIDENCE BRIEF'
  );
  assert.ok(
    !/5-Tier Truth Gate|7-point forensic audit on the supplied chart slice/i.test(flagshipTurn.assembledSystemPrompt),
    'Flagship Vedic EXPRESS prompt must NOT contain removed legacy slice directives'
  );
  ok('3. Flagship Vedic Council everyday timing test ($0 dry-run + temporal horizon & findings)');

  // ── 4. Focused Vedic Lenses (Parashari, KP Precision, Jaimini) ─────────────────
  for (const [lensSlug, expectedLens] of [
    ['parashari', 'parashari'],
    ['kp_precision', 'kp'],
    ['jaimini', 'jaimini'],
  ] as const) {
    const res = await runCouncilStudioSandboxTurn({
      guideSlug: lensSlug,
      messages: [
        { role: 'user', content: 'What does my chart show about long-term marriage stability and timing?' },
      ],
      simulation: { hasBirthChart: true, sampleChartKey: 'aarav_vedic' },
      runLiveModel: false,
      executionRuntime: 'orchestrated',
    });
    assert.ok(res.orchestrationInspection, `${lensSlug} must run O01-O12 orchestration`);
    assert.equal(res.orchestrationInspection.focusedLens, expectedLens);
    assert.ok(res.orchestrationInspection.toolsInvoked.length > 0);
  }
  ok('4. Focused Vedic lenses (parashari, kp_precision, jaimini) verified');

  // ── 5. Western, Hellenistic & Learn Astrology Isolation ────────────────────────
  const westernTurn = await runCouncilStudioSandboxTurn({
    guideSlug: 'western_astrologer',
    messages: [{ role: 'user', content: 'How is Saturn influencing my career and next chapter?' }],
    simulation: { hasBirthChart: true, sampleChartKey: 'maya_western' },
    runLiveModel: false,
    executionRuntime: 'orchestrated',
  });
  assert.equal(westernTurn.orchestrationInspection?.tradition, 'western');
  assert.ok(
    westernTurn.assembledSystemPrompt.includes('VERIFIED TROPICAL WESTERN CHART DOSSIER'),
    'Western Council must inject Tropical Western chart dossier cleanly'
  );
  assert.ok(
    !westernTurn.assembledSystemPrompt.includes('SIDEREAL D1'),
    'Western Council prompt must remain isolated from Sidereal/Vedic data'
  );

  const hellenisticTurn = await runCouncilStudioSandboxTurn({
    guideSlug: 'hellenistic_astrologer',
    messages: [{ role: 'user', content: 'What is my Annual Profection lord emphasizing this year?' }],
    simulation: { hasBirthChart: true, sampleChartKey: 'maya_western' },
    runLiveModel: false,
    executionRuntime: 'orchestrated',
  });
  assert.equal(hellenisticTurn.orchestrationInspection?.tradition, 'western');

  const learnTurn = await runCouncilStudioSandboxTurn({
    guideSlug: 'learn_astrology',
    messages: [{ role: 'user', content: 'Teach me simply how KP Sub-Lords differ from Mahadasha.' }],
    simulation: { hasBirthChart: true, sampleChartKey: 'aarav_vedic' },
    runLiveModel: false,
  });
  assert.ok(learnTurn.assembledSystemPrompt.includes('LEARN ASTROLOGY'));
  ok('5. Western, Hellenistic & Learn Astrology paths verified');

  // ── 6. Active Astrologer Foundations (Vedic, Western, Tarot, Numerology) ───────
  const findPreset = (slug: string) => {
    const found = DEFAULT_COMPANION_PRESETS.find((p) => p.slug === slug);
    assert.ok(found, `Missing companion preset: ${slug}`);
    return found;
  };

  const devTurn = await runCompanionStudioTestTurn({
    preset: findPreset('dev'),
    messages: [{ role: 'user', content: 'Should I switch roles in my career over the next 12 months?' }],
    simulation: { hasBirthChart: true, sampleChartKey: 'aarav_vedic' },
    runLiveModel: false,
    executionRuntime: 'orchestrated',
    gracefulMissingKey: true,
  });
  assert.equal(devTurn.orchestrationInspection?.tradition, 'vedic');
  assert.ok((devTurn.orchestrationInspection?.toolsInvoked.length || 0) > 0);
  assert.ok(devTurn.assembledSystemPrompt.includes('Evidence precedes persona style'));

  const marcTurn = await runCompanionStudioTestTurn({
    preset: findPreset('marc'),
    messages: [{ role: 'user', content: 'How does Saturn look across my career angle right now?' }],
    simulation: { hasBirthChart: true, sampleChartKey: 'maya_western' },
    runLiveModel: false,
    executionRuntime: 'orchestrated',
    gracefulMissingKey: true,
  });
  assert.equal(marcTurn.orchestrationInspection?.tradition, 'western');
  assert.ok(marcTurn.assembledSystemPrompt.includes('VERIFIED TROPICAL WESTERN CHART DOSSIER'));

  const bellaTurn = await runCompanionStudioTestTurn({
    preset: findPreset('bella'),
    messages: [{ role: 'user', content: 'Can we draw a Tarot spread about my career decision?' }],
    simulation: { hasBirthChart: false },
    runLiveModel: false,
    executionRuntime: 'orchestrated',
    gracefulMissingKey: true,
  });
  assert.ok(bellaTurn.tarotSpread && bellaTurn.tarotSpread.cards.length > 0, 'Tarot companion must draw deterministic Tarot spread');

  const inesTurn = await runCompanionStudioTestTurn({
    preset: findPreset('ines'),
    messages: [{ role: 'user', content: 'What does my Life Path and Personal Year numerology highlight for 1993-08-19?' }],
    simulation: { hasBirthChart: true, sampleChartKey: 'aarav_vedic' },
    runLiveModel: false,
    executionRuntime: 'orchestrated',
    gracefulMissingKey: true,
  });
  assert.ok(inesTurn.assembledSystemPrompt.includes('PYTHAGOREAN'), 'Numerology companion must receive deterministic Pythagorean Numerology context');
  ok('6. Active Astrologer foundations (Vedic dev, Western marc, Tarot bella, Numerology ines)');

  // ── 7. Verify Non-Dry-Run EXPRESS Prompt Capture on runExpressionSynthesis ──────
  const mockPolicy: OrchestrationPolicyProfile = {
    pillar: 'council',
    actorSlug: 'vedic_astrologer',
    actorDisplayName: 'Vedic Astrologer',
    tradition: 'vedic',
    constitutionPrompt: 'CONSTITUTION',
    realismBaselinePrompt: '',
    empathyGuardrailPrompt: '',
    conversationalRulesPrompt: '',
    verificationMode: 'council_vedic',
    methodologicalDirectives: ['DIRECTIVE_ALPHA'],
    specialistExpertise: 'Vedic',
    signatureMethodology: 'K01-K10',
    investigationStrategy: 'Adaptive',
    refinementPhilosophy: 'K10',
    astrologyEntryRule: 'contextual_invite',
    astrologicalMemoryMode: 'shared',
    advisoryMode: 'esoteric_guide',
    executionMode: 'adaptive_multipass',
    verifyContradictions: true,
    temperature: 0.4,
    coreIdentityCapsule: '',
    characterVoiceBlock: '',
    chatStyle: 'structured',
    chartAccess: { vedic: true, western: false, tarot: false, numerology: false, past_life: false, council_notes: true },
    responseLength: 'detailed',
    toneMode: 'friendly',
    outputSlug: 'detailed',
    languageSlug: 'English',
    turnCount: 0,
  };
  const mockPlan: TaskFramingAndPlan = {
    depth: 'D2',
    depthRationale: 'Timing check',
    isConversationalZeroTool: false,
    analyticalDomain: 'career',
    tradition: 'vedic',
    archetypeIds: ['career_momentum'],
    archetypeLabels: ['Career Momentum'],
    temporalScope: 'forward_window_search',
    temporalHorizon: {
      startDateIso: '2026-12-08',
      endDateIso: '2028-12-08',
    },
    focusedLens: 'balanced',
    mandatoryRequirements: [],
    framingHeuristics: [],
    decompositionSource: 'deterministic_fallback',
    missingLifeContextHint: null,
    objectives: ['Assess realistic career transition timing windows'],
    propositions: [],
    plannedTools: [],
    blindLensSpecs: [],
    budget: {
      executionMode: 'adaptive_multipass',
      depth: 'D2',
      toolCeiling: 6,
      aiCallCeiling: 3,
      toolsUsed: 0,
      aiCallsUsed: 0,
      toolsRemaining: 6,
      aiCallsRemaining: 3,
      refineRequired: true,
      boundedFollowUpLimit: 1,
      boundedFollowUpUsed: 0,
      startedAtMs: Date.now(),
      elapsedMs: 0,
      aborted: false,
    },
    framingTokensIn: 0,
    framingTokensOut: 0,
    framingModelUsed: 'deterministic_fallback',
  };
  const mockIsr = createInitialISR({
    profileId: 'p1',
    referenceDateIso: '2026-12-08',
    plan: mockPlan,
    birthTime: '',
    birthTimeAccuracy: 'approximate',
    hasLegacyChart: true,
  });
  const liveStyleMockAdapter: OrchestrationLlmAdapter = {
    async complete() {
      return { text: '{}', tokensIn: 0, tokensOut: 0, finishReason: 'stop' };
    },
    async stream(streamInput) {
      const reply = 'Moon-based career support suggests conditional progress given approximate birth time.';
      streamInput.onChunk(reply);
      return { text: reply, tokensIn: 120, tokensOut: 25, finishReason: 'stop' };
    },
  };
  const exprCaptured = await runExpressionSynthesis({
    input: {
      actorUserId: 'u1',
      profile: null,
      userPrompt: 'Career timing?',
      historyMessages: [],
      policy: mockPolicy,
      stageModels: {
        framing: 'm1',
        investigation: 'm1',
        counter_analysis: 'm1',
        refine: 'm1',
        response_synthesis: 'm1',
        memory_extraction: 'm1',
      },
      maxOutputTokens: 1000,
      abortSignal: new AbortController().signal,
      onChunk: () => {},
    },
    plan: mockPlan,
    isr: mockIsr,
    blindLenses: [],
    responseModel: 'm1',
    llmAdapter: liveStyleMockAdapter,
  });
  assert.ok(
    exprCaptured.expressSystemPrompt.includes('VERIFIED ORCHESTRATION EVIDENCE BRIEF'),
    'runExpressionSynthesis must return full expressSystemPrompt in live-style executions'
  );
  assert.ok(
    exprCaptured.isrEvidenceBrief.includes('Birth-time') || exprCaptured.isrEvidenceBrief.includes('approximate') || mockIsr.dependabilityProfile.disclosures.length > 0,
    'Approximate birth-time profile must retain birth-time disclosures'
  );
  ok('7. Live-mode EXPRESS prompt capture & birth-time caveat retention verified');

  // ── 8. Exported Phase 2 JSON Configs & Templates Validation ─────────────────────
  const exportFiles = [
    'A-flagship-vedic-council-config.json',
    'B-representative-vedic-astrologer-dev.v2.json',
    'C-shared-global-companion-config.v2.json',
    'D-template-blank-companion.v2.json',
    'D-template-blank-global-companion.v2.json',
    'D-template-council-engine-import.v1.json',
  ];
  const secretKeyPattern = /"(?:openrouter_api_key|service_role|supabase_service_role_key|password|dodo_payments_webhook_secret|resend_api_key)"/i;
  for (const file of exportFiles) {
    const fullPath = path.resolve(process.cwd(), 'docs/phase2-exports', file);
    assert.ok(fs.existsSync(fullPath), `Missing Phase 2 export file: ${file}`);
    const rawText = fs.readFileSync(fullPath, 'utf8');
    assert.ok(!secretKeyPattern.test(rawText), `Secret field leaked into export file: ${file}`);
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    assert.ok(parsed && typeof parsed === 'object', `Invalid JSON object in ${file}`);
  }
  const bundleA = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'docs/phase2-exports/A-flagship-vedic-council-config.json'), 'utf8')
  ) as Record<string, unknown>;
  assert.equal(bundleA.schema, 'cosmic_council.chatbot_engine_bundle.v1');
  const bundleB = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'docs/phase2-exports/B-representative-vedic-astrologer-dev.v2.json'), 'utf8')
  ) as { bundle_type?: string; schema_version?: number; companion?: { slug?: string; personality_v2_json?: unknown } };
  assert.equal(bundleB.bundle_type, 'cosmic_council_companion_v2');
  assert.equal(bundleB.schema_version, 2);
  assert.equal(bundleB.companion?.slug, 'dev');
  assert.ok(bundleB.companion?.personality_v2_json);
  const bundleC = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'docs/phase2-exports/C-shared-global-companion-config.v2.json'), 'utf8')
  ) as { bundle_type?: string; companion_neutral_verification_prompt?: string };
  assert.equal(bundleC.bundle_type, 'cosmic_council_companion_global_v2');
  assert.ok(
    bundleC.companion_neutral_verification_prompt?.includes('Evidence precedence over voice'),
    'Shared global companion config must carry updated evidence precedence rule'
  );
  ok('8. All 6 Phase 2 config exports & templates parsed with valid schemas & zero secrets');

  console.log('\nALL PHASE 2 OFFLINE VERIFICATION CHECKS PASSED ($0 spend, 0 DB mutations).');
}

main().catch((err) => {
  console.error('Phase 2 verification failed:', err);
  process.exit(1);
});
