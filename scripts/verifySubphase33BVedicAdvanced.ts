/**
 * Subphase 3.3-B Offline Verification Suite:
 * Vedic Advanced (O01–O12), Admin Mode/Model Selection, snapshotPending Honesty,
 * Credit Protection, Tradition/C5 Isolation, & Privacy-Safe Consultation Inspector Exports.
 *
 * Pure offline verification against fixture chart + deterministic mock OrchestrationLlmAdapter.
 * ZERO paid OpenRouter calls, ZERO live DB writes, ZERO deployments.
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  createInMemoryToolkitRepository,
  type ToolkitProfileRepository,
} from '../server/services/analyticalToolkit';
import { invalidateProfileChartIntelligenceCache } from '../server/services/chartIntelligence/snapshotCache';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';
import {
  executeO01O12Orchestration,
  filterMemoryForCompanionC5,
} from '../server/services/orchestration';
import { formatISRBriefForSynthesisWithMeta } from '../server/services/orchestration/isr';
import type {
  OrchestrationExecutionMode,
  OrchestrationLlmAdapter,
  OrchestrationLlmCompletionInput,
  OrchestrationLlmCompletionOutput,
  OrchestrationLlmStreamInput,
  OrchestrationPolicyProfile,
  OrchestrationProfileContext,
} from '../server/services/orchestration/types';
import { resolveSafeTurnCreditCharge } from '../server/services/geminiOrchestrator';
import { buildOrchestratedInspectorTrace } from '../server/services/consultationInspector';
import {
  formatInspectorTraceAsMarkdown,
  prepareInspectorTraceForExport,
} from '../lib/consultationInspectorTypes';
import type { ResolvedOrchestrationStageModels } from '../server/services/platformSettings';

function loadChris4Fixture(): SavedProfileBridgeInput {
  const fixturePath = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  const raw = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as Record<string, unknown>;
  const input = (raw.input ?? raw) as Record<string, unknown>;
  const vedic = (raw.vedic_calculate ?? raw.vedic ?? raw.chart_data ?? raw) as Record<
    string,
    unknown
  >;
  const planets = Array.isArray(vedic.planets) ? vedic.planets : [];
  const houses = Array.isArray(vedic.houses) ? vedic.houses : [];

  return {
    id: 'prof_33b_chris4',
    name: 'Aarav Test Sharma',
    short_name: 'Aarav',
    is_default: true,
    birth_date: String(input.birth_date || '1986-04-15'),
    birth_time: String(input.birth_time || '14:30:00'),
    birth_city: String(input.city || 'Jaipur'),
    birth_state: 'Rajasthan',
    birth_country: String(input.country || 'India'),
    latitude: 26.9124,
    longitude: 75.7873,
    timezone_offset: Number(input.timezone_offset ?? 5.5),
    is_activated: true,
    updated_at: '2026-12-10T00:00:00.000Z',
    chart_json: {
      meta: {
        astrologyProvider: 'freeastroapi',
        nodeConvention: 'mean',
      },
      planets,
      houses,
      ascendant:
        vedic.ascendant ??
        planets.find((p: Record<string, unknown>) => p.name === 'Ascendant'),
      vargas: vedic.vargas,
      ashtakavarga: vedic.ashtakavarga,
      yogas: vedic.yogas,
      vimshottariDasha: vedic.vimshottari_dasha ?? vedic.dashas,
    } as unknown as SavedProfileBridgeInput['chart_json'],
  };
}

function createMockLlmAdapter(): OrchestrationLlmAdapter & { lensCalls: number } {
  const adapter = {
    lensCalls: 0,
    async complete(input: OrchestrationLlmCompletionInput): Promise<OrchestrationLlmCompletionOutput> {
      if (input.stage === 'investigation') {
        adapter.lensCalls += 1;
        return {
          text: 'Isolated specialist lens: Mars and Saturn influence House 10 endurance with D9/KP constraints.',
          tokensIn: 140,
          tokensOut: 40,
          finishReason: 'stop',
        };
      }
      if (input.stage === 'counter_analysis') {
        return {
          text: 'Counter-check: Keep timing claims conditional on cusp sensitivity.',
          tokensIn: 120,
          tokensOut: 32,
          finishReason: 'stop',
        };
      }
      return {
        text: JSON.stringify({ objectives: ['Evaluate House 10 career trajectory'] }),
        tokensIn: 90,
        tokensOut: 24,
        finishReason: 'stop',
      };
    },
    async stream(input: OrchestrationLlmStreamInput): Promise<OrchestrationLlmCompletionOutput> {
      const text =
        'Looking carefully at Mars, Saturn, and House 10 in your chart, career steadiness builds across active timing windows while balancing real-world constraints.';
      input.onChunk(text);
      return {
        text,
        tokensIn: 320,
        tokensOut: 64,
        finishReason: 'stop',
        aborted: false,
      };
    },
  };
  return adapter;
}

function makePolicy(overrides?: Partial<OrchestrationPolicyProfile>): OrchestrationPolicyProfile {
  return {
    pillar: 'council',
    actorSlug: 'vedic_astrologer',
    actorDisplayName: 'Vedic Astrologer',
    tradition: 'vedic',
    constitutionPrompt: 'INTERNAL_SECRET_CONSTITUTION_PHRASE_DO_NOT_EXPORT_VERBATIM',
    realismBaselinePrompt: '',
    empathyGuardrailPrompt: 'Grounded empathetic counsel.',
    conversationalRulesPrompt: 'Pair Jyotish terms with plain English.',
    verificationMode: 'council_vedic',
    methodologicalDirectives: ['Analyze structural promise before timing.'],
    specialistExpertise: 'Parashari, KP, Jaimini, Ashtakavarga',
    signatureMethodology: 'Parashari & KP synthesis with explicit non-composite adjudication.',
    investigationStrategy: 'Start with house promise and strength before narrow KP & timing checks.',
    refinementPhilosophy: 'Keep Support and Constraint separate; downgrade unsupported claims.',
    astrologyEntryRule: 'contextual_invite',
    astrologicalMemoryMode: 'shared',
    advisoryMode: 'esoteric_guide',
    executionMode: 'comprehensive',
    verifyContradictions: true,
    temperature: 0.4,
    coreIdentityCapsule: 'CosmicCouncil Vedic Astrologer',
    characterVoiceBlock: 'Calm, grounded observatory journal.',
    chatStyle: 'editorial',
    chartAccess: {
      vedic: true,
      western: false,
      tarot: false,
      numerology: false,
      past_life: false,
      council_notes: true,
    },
    responseLength: 'detailed',
    toneMode: 'technical',
    outputSlug: 'balanced',
    languageSlug: 'english',
    turnCount: 0,
    ...overrides,
  };
}

async function run() {
  console.log('=== Subphase 3.3-B Verification: Vedic Advanced, Pending Honesty, Credits & Inspector ===');
  const saved = loadChris4Fixture();
  const profileCtx: OrchestrationProfileContext = {
    id: saved.id,
    name: saved.name,
    short_name: saved.short_name,
    birth_date: saved.birth_date,
    birth_time: saved.birth_time,
    birth_city: saved.birth_city,
    birth_state: saved.birth_state,
    birth_country: saved.birth_country,
    latitude: saved.latitude != null ? Number(saved.latitude) : null,
    longitude: saved.longitude != null ? Number(saved.longitude) : null,
    timezone_offset: saved.timezone_offset != null ? Number(saved.timezone_offset) : null,
    chart_json: saved.chart_json as unknown as OrchestrationProfileContext['chart_json'],
  };

  const repo = createInMemoryToolkitRepository([
    { userId: 'user-33b', profile: saved, hasExistingSnapshot: false },
  ]);

  const adminStageModels: ResolvedOrchestrationStageModels = {
    framing: 'google/gemini-2.5-flash',
    investigation: 'openai/gpt-4.1-mini',
    counter_analysis: 'anthropic/claude-sonnet-4',
    refine: 'google/gemini-2.5-flash',
    response_synthesis: 'anthropic/claude-sonnet-4',
    memory_extraction: 'google/gemini-2.5-flash',
  };

  // 1. Vedic Advanced Council (O01-O12 + AT01-AT08 + K10 + EntityRef + Admin stage models)
  const advLlm = createMockLlmAdapter();
  const vedicAdvRes = await executeO01O12Orchestration({
    actorUserId: 'user-33b',
    profile: profileCtx,
    userPrompt:
      'Analyze my career structure, Mars and Saturn strength, 10th house KP sub-lord, and Shadbala timing.',
    historyMessages: [],
    referenceDateIso: '2026-12-14',
    policy: makePolicy({ executionMode: 'comprehensive', defaultDepthOverride: 'D4' }),
    stageModels: adminStageModels,
    maxOutputTokens: 2400,
    toolkitRepository: repo,
    llmAdapter: advLlm,
    abortSignal: new AbortController().signal,
    onChunk: () => {},
  });

  assert(vedicAdvRes.telemetry.toolsExecuted > 0, 'Vedic Advanced must invoke AT01-AT08 tools');
  assert.equal(vedicAdvRes.telemetry.refineExecuted, true, 'Vedic Advanced D4 must execute K10 REFINE');
  assert(
    vedicAdvRes.k10Bundle && vedicAdvRes.k10Bundle.propositionResults.length > 0,
    'K10 bundle must produce adjudicated proposition verdicts'
  );
  assert(
    vedicAdvRes.telemetry.stageModels?.response_synthesis === 'anthropic/claude-sonnet-4',
    'Admin stage model override must be preserved on orchestration telemetry'
  );
  assert(vedicAdvRes.citations.length > 0, 'EntityRef citations mentioned in prose must be emitted');
  console.log('✓ Test 1 passed: Vedic Advanced O01-O12 + AT01-AT08 + K10 + EntityRef + Admin stage models');

  // 2. Strict Tradition Isolation (Western Council) & Companion C5 Memory Isolation
  const westernLlm = createMockLlmAdapter();
  const westernRes = await executeO01O12Orchestration({
    actorUserId: 'user-33b',
    profile: profileCtx,
    userPrompt: 'Examine my Tropical 10th house Midheaven, Saturn sect, and upcoming profection year.',
    historyMessages: [],
    referenceDateIso: '2026-12-14',
    policy: makePolicy({
      actorSlug: 'western_astrologer',
      actorDisplayName: 'Western Astrologer',
      tradition: 'western',
      verificationMode: 'council_western',
      chartAccess: {
        vedic: false,
        western: true,
        tarot: false,
        numerology: false,
        past_life: false,
        council_notes: true,
      },
    }),
    stageModels: adminStageModels,
    maxOutputTokens: 2000,
    toolkitRepository: repo,
    legacyChartContextText: 'TROPICAL WESTERN DOSSIER: Sun in Aries, Midheaven in Capricorn, Diurnal Sect.',
    llmAdapter: westernLlm,
    abortSignal: new AbortController().signal,
    onChunk: () => {},
  });

  assert.equal(westernRes.telemetry.toolsExecuted, 0, 'Western turns must run 0 Vedic AT01-AT08 tools');
  assert.equal(westernRes.telemetry.refineExecuted, false, 'Western turns must never invoke Vedic K10');
  assert.equal(westernRes.citations.length, 0, 'Western turns must emit 0 Vedic EntityRef citations');
  assert(
    westernRes.expressSystemPrompt.includes('TROPICAL WESTERN DOSSIER') &&
      !westernRes.expressSystemPrompt.includes('VERIFIED ANALYTICAL EVIDENCE POINTS'),
    'Western expression prompt must stay strictly Tropical-isolated'
  );

  const companionD0Res = await executeO01O12Orchestration({
    actorUserId: 'user-33b',
    profile: profileCtx,
    userPrompt: 'Hey, how are you?',
    historyMessages: [],
    referenceDateIso: '2026-12-14',
    policy: makePolicy({
      pillar: 'companion',
      actorSlug: 'tara',
      actorDisplayName: 'Tara',
      executionMode: 'comprehensive',
      astrologyEntryRule: 'invite_only',
      astrologicalMemoryMode: 'independent',
      chartAccess: {
        vedic: true,
        western: false,
        tarot: false,
        numerology: false,
        past_life: false,
        council_notes: false,
      },
    }),
    stageModels: adminStageModels,
    maxOutputTokens: 1200,
    toolkitRepository: repo,
    llmAdapter: createMockLlmAdapter(),
    abortSignal: new AbortController().signal,
    onChunk: () => {},
  });
  assert.equal(companionD0Res.telemetry.depth, 'D0', 'Conversational check-in must stay at D0 depth');
  assert.equal(companionD0Res.telemetry.toolsExecuted, 0, 'Companion D0 check-in must execute 0 tools');

  const c5Filtered = filterMemoryForCompanionC5({
    activeCompanionSlug: 'tara',
    memoryMode: 'independent',
    deepProfile: {
      entries: [
        {
          id: 'fact_1',
          category: 'practical_life',
          fact: 'Working toward engineering leadership role',
          source_label: 'User',
          source_slug: 'user',
          is_factual_life_fact: true,
          conversation_id: null,
          captured_at: '2026-12-10T00:00:00.000Z',
          updated_at: '2026-12-10T00:00:00.000Z',
        },
        {
          id: 'note_council_1',
          category: 'practical_life',
          fact: 'Secret Vedic Council note',
          source_label: 'Vedic Astrologer',
          source_slug: 'vedic_astrologer',
          is_factual_life_fact: false,
          conversation_id: null,
          captured_at: '2026-12-10T00:00:00.000Z',
          updated_at: '2026-12-10T00:00:00.000Z',
        },
        {
          id: 'note_tara_1',
          category: 'practical_life',
          fact: 'Companion isolated chart note for Tara',
          source_label: 'Tara',
          source_slug: 'tara',
          is_factual_life_fact: false,
          conversation_id: null,
          captured_at: '2026-12-10T00:00:00.000Z',
          updated_at: '2026-12-10T00:00:00.000Z',
        },
      ],
    },
  });
  assert.equal(c5Filtered.blockedEntriesCount, 1, 'C5 independent companion must block non-self analytical notes');
  assert(
    c5Filtered.visibleEntries.some((e) => e.isFactualLifeFact) &&
      c5Filtered.visibleEntries.some((e) => e.sourceSlug === 'tara') &&
      !c5Filtered.visibleEntries.some((e) => e.sourceSlug === 'vedic_astrologer'),
    'C5 memory isolation must exclude other-practitioner notes while retaining shared facts and own notes'
  );
  console.log('✓ Test 2 passed: Western isolation, Companion D0 zero-tool, and C5 memory isolation');

  // 3. snapshotPending: true Honesty (Even if partial cached data or legacy dump is passed!)
  const prevCfWorker = process.env.CLOUDFLARE_WORKER;
  process.env.CLOUDFLARE_WORKER = '1';
  try {
    const coldProfile: SavedProfileBridgeInput = {
      ...saved,
      id: 'prof_33b_pending_cold',
    };
    invalidateProfileChartIntelligenceCache(coldProfile.id);
    const coldBaseRepo = createInMemoryToolkitRepository([
      { userId: 'user-33b', profile: coldProfile, hasExistingSnapshot: false },
    ]);
    const coldRepo: ToolkitProfileRepository = {
      ...coldBaseRepo,
      async enqueuePreparationIfMissing() {
        return true;
      },
    };
    const pendingLlm = createMockLlmAdapter();
    const pendingRes = await executeO01O12Orchestration({
      actorUserId: 'user-33b',
      profile: { ...profileCtx, id: coldProfile.id },
      userPrompt:
        'Give me a complete career vs marriage prediction using Shadbala, Ashtakavarga, KP sub-lords, and D9 Navamsa.',
      historyMessages: [],
      referenceDateIso: '2026-12-14',
      policy: makePolicy({ executionMode: 'adaptive_multipass' }),
      stageModels: adminStageModels,
      maxOutputTokens: 2000,
      toolkitRepository: coldRepo,
      legacyChartContextText: 'LEGACY_TEXT_SUMMARY_DO_NOT_IMPERSONATE_KQT',
      gocharFeedText: 'GOCHAR_FEED_SUPPRESSED_ON_PENDING',
      llmAdapter: pendingLlm,
      abortSignal: new AbortController().signal,
      onChunk: () => {},
    });

    assert.equal(
      pendingRes.telemetry.mavStoppedReason,
      'snapshot_pending_async_preparation',
      'Missing snapshot on worker must stop MAV with snapshot_pending_async_preparation'
    );
    assert.equal(pendingRes.telemetry.bridgeStatus, 'snapshot_pending');
    assert.equal(pendingLlm.lensCalls, 0, 'Blind investigation lenses must NOT run when snapshotPending');
    assert.equal(pendingRes.telemetry.refineExecuted, false, 'K10 REFINE must NOT execute when snapshotPending');
    assert.equal(pendingRes.citations.length, 0, 'Pending snapshot must emit 0 EntityRef citations');
    assert(
      pendingRes.expressSystemPrompt.includes('ANALYTICAL SNAPSHOT STATUS — PENDING BACKGROUND PREPARATION'),
      'State 3 pending prompt disclosure must be injected'
    );
    assert(
      !pendingRes.expressSystemPrompt.includes('LEGACY_TEXT_SUMMARY_DO_NOT_IMPERSONATE_KQT') &&
        !pendingRes.expressSystemPrompt.includes('GOCHAR_FEED_SUPPRESSED_ON_PENDING') &&
        !pendingRes.expressSystemPrompt.includes('VERIFIED ANALYTICAL EVIDENCE POINTS'),
      'Pending snapshot prompt must NEVER inject legacy summary, gochar timing, or K/Q/T findings'
    );

    // Also verify formatISRBriefForSynthesisWithMeta suppresses any partial findings when snapshot_pending
    pendingRes.isr.establishedFindings.push({
      id: 'partial_cached_finding_1',
      propositionRef: 'p1',
      methodologyRef: 'parashari',
      chartFrame: 'd1_rashi',
      observation: 'PARTIAL_CACHE_SHOULD_NOT_LEAK',
      analyticalClaim: 'Partial claim',
      direction: 'supporting',
      qualificationStatus: 'qualified',
      evidenceRefs: [],
      ruleRefs: [],
      prerequisiteRefs: [],
      contradictionRefs: [],
      limitations: [],
      followUpQuestions: [],
      trustCeiling: 'usable',
      outputCategory: 'classical_astrological_calculation',
      isProvisional: false,
    });
    const pendingBrief = formatISRBriefForSynthesisWithMeta({
      isr: pendingRes.isr,
      blindLensSummaries: [{ lensTitle: 'Parashari', summary: 'SHOULD_NOT_EMIT_LENS' }],
      counterCritiqueSummary: 'SHOULD_NOT_EMIT_COUNTER',
      tradition: 'vedic',
    });
    assert(
      !pendingBrief.brief.includes('PARTIAL_CACHE_SHOULD_NOT_LEAK') &&
        !pendingBrief.brief.includes('SHOULD_NOT_EMIT_LENS') &&
        !pendingBrief.brief.includes('SHOULD_NOT_EMIT_COUNTER'),
      'formatISRBriefForSynthesisWithMeta must suppress partial findings/lenses/counter when snapshot is pending'
    );
  } finally {
    if (prevCfWorker === undefined) delete process.env.CLOUDFLARE_WORKER;
    else process.env.CLOUDFLARE_WORKER = prevCfWorker;
  }
  console.log('✓ Test 3 passed: snapshotPending honesty & zero K/Q/T/AT or legacy summary impersonation');

  // 4. Credit Protection on Failed / Aborted / Pending Analytical Runs
  assert.equal(
    resolveSafeTurnCreditCharge({
      creditsCharged: 120,
      availableBalance: 500,
      wasLeakIntercepted: false,
      aborted: false,
      isSnapshotPendingAnalyticalWait: false,
    }),
    120,
    'Completed run must charge valid credits'
  );
  assert.equal(
    resolveSafeTurnCreditCharge({
      creditsCharged: 120,
      availableBalance: 500,
      aborted: true,
    }),
    0,
    'Aborted run must charge 0 credits'
  );
  assert.equal(
    resolveSafeTurnCreditCharge({
      creditsCharged: 120,
      availableBalance: 500,
      wasLeakIntercepted: true,
    }),
    0,
    'Leak-intercepted run must charge 0 credits'
  );
  assert.equal(
    resolveSafeTurnCreditCharge({
      creditsCharged: 120,
      availableBalance: 500,
      isSnapshotPendingAnalyticalWait: true,
      bridgeStatus: 'snapshot_pending',
      mavStoppedReason: 'snapshot_pending_async_preparation',
      timingWidgetsCount: 0,
    }),
    0,
    'Substantive snapshot_pending wait must charge 0 credits'
  );
  console.log('✓ Test 4 passed: Failed / aborted / snapshot_pending runs never retain user credits');

  // 5. Privacy-Safe Consultation Inspector Exports (coords scrubbed, zero prompt/ISR leaks, v2PublishedVersion tracked)
  const inspectorTrace = buildOrchestratedInspectorTrace({
    storageSource: 'supabase',
    conversationId: '11111111-1111-4111-8111-111111111111',
    messageId: '22222222-2222-4222-8222-222222222222',
    userId: '33333333-3333-4333-8333-333333333333',
    userEmail: 'aarav.sharma@example.com',
    profile: profileCtx,
    originalQuestion: 'How does 26.9124, 75.7873 affect my career?',
    policy: makePolicy({ pillar: 'companion', actorSlug: 'tara', actorDisplayName: 'Tara' }),
    orchResult: vedicAdvRes,
    modelUsed: 'anthropic/claude-sonnet-4',
    stageModels: adminStageModels,
    creditsCharged: 65,
    companionTelemetry: {
      companionSlug: 'tara',
      companionName: 'Tara',
      v2PublishedVersion: 7,
      isActive: true,
      adminPreview: false,
      verificationMode: 'council_vedic',
      executionMode: 'comprehensive',
      defaultDepth: 'D4',
      astrologicalMemoryMode: 'independent',
      greetingMode: 'character_authored',
      familiarityMode: 'warm_progressive',
      familiarityCeiling: 'cordial',
      chatStyle: 'editorial',
      systemPromptChars: 4200,
      activePromptSections: [
        { key: 'core_identity', label: 'Core Identity Capsule', charCount: 1200, estimatedTokens: 300 },
      ],
      chartSystemsInjected: {
        vedic_sidereal: true,
        western_tropical: false,
        vedic_transits: false,
        western_transits: false,
        numerology: false,
        tarot: false,
        missing_or_incomplete: false,
      },
      chartCharCounts: {
        vedic_sidereal_chars: 2100,
        western_tropical_chars: 0,
        vedic_transits_chars: 0,
        western_transits_chars: 0,
        total_chart_block_chars: 2100,
      },
      memorySources: {
        factual_life_context: { injected: true, chars: 120 },
        companion_bond: { injected: true, chars: 85, total_turns: 4 },
        thread_summary: { injected: false, chars: 0, omitted_reason: 'fresh_thread' },
        shared_external_notes: { injected: false, chars: 0, count: 0 },
        council_analyst_notes: { injected: false, chars: 0, count: 0 },
      },
      modelId: 'anthropic/claude-sonnet-4',
      maxOutputTokens: 2400,
      temperature: 0.4,
      analyticalStages: [],
    },
    promptSections: [
      {
        key: 'companion_capsule',
        label: 'Companion V2 Capsule',
        source: 'companion_v2',
        charCount: 400,
        preview: 'SECRET_PROMPT_PREVIEW_DO_NOT_LEAK_IN_PRIVACY_SAFE',
      },
    ],
  });

  // Inject raw coordinate keys inside tool args to verify deep key scrubbing
  if (inspectorTrace.evidenceAndTools.toolExecutions[0]) {
    inspectorTrace.evidenceAndTools.toolExecutions[0].args = {
      latitude: 26.9124,
      longitude: 75.7873,
      houseFocus: 10,
    };
  }
  inspectorTrace.questionUnderstanding.resolvedContextNote = 'Born at (26.9124, 75.7873) near 26.9124, 75.7873';

  assert.equal(
    inspectorTrace.expressionAndConfig.configurationProvenance.companionConfig?.v2PublishedVersion,
    7,
    'Inspector trace must track v2PublishedVersion cleanly'
  );

  const safeExport = prepareInspectorTraceForExport(inspectorTrace, 'privacy_safe');
  const safeJson = JSON.stringify(safeExport);
  const safeMd = formatInspectorTraceAsMarkdown(inspectorTrace, 'privacy_safe');

  assert(!safeJson.includes('26.9124') && !safeJson.includes('75.7873'), 'Coordinates leaked in privacy_safe JSON');
  assert(!safeMd.includes('26.9124') && !safeMd.includes('75.7873'), 'Coordinates leaked in privacy_safe Markdown');
  assert(
    !safeJson.includes('INTERNAL_SECRET_CONSTITUTION_PHRASE_DO_NOT_EXPORT_VERBATIM') &&
      !safeMd.includes('INTERNAL_SECRET_CONSTITUTION_PHRASE_DO_NOT_EXPORT_VERBATIM'),
    'Raw expressSystemPrompt leaked in privacy_safe export'
  );
  assert(
    !safeJson.includes('SECRET_PROMPT_PREVIEW_DO_NOT_LEAK_IN_PRIVACY_SAFE'),
    'Prompt section preview leaked in privacy_safe export'
  );
  assert(!safeJson.includes('aarav.sharma@example.com'), 'Email leaked in privacy_safe export');
  assert.equal(
    safeExport.expressionAndConfig.configurationProvenance.companionConfig?.v2PublishedVersion,
    7,
    'v2PublishedVersion must survive privacy_safe export'
  );
  assert.equal(safeExport.privacyMetadata.containsSensitiveConsultationData, false);
  assert(
    safeExport.privacyMetadata.redactedCategories.includes('coordinates') &&
      safeExport.privacyMetadata.redactedCategories.includes('system_prompts'),
    'Privacy metadata must record redacted coordinates & system_prompts'
  );
  console.log('✓ Test 5 passed: Privacy-safe Inspector export scrubs coordinates/prompts & retains v2PublishedVersion');

  console.log('=== ALL SUBPHASE 3.3-B OFFLINE CHECKS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
