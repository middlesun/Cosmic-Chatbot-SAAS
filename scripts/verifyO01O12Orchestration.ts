/**
 * Acceptance Verification Suite for Phase P3 (Batch B.1 / DEV11–DEV13 + Targeted DEV14):
 * Shared O01–O12 Orchestrator Runtime, 4 Execution Modes, D0–D5 Depth, Companion Independence & C5 Isolation.
 *
 * Pure offline verification against real Chris 4 fixture chart + deterministic mock OrchestrationLlmAdapter.
 * ZERO paid API calls, ZERO database writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  createInMemoryToolkitRepository,
  type AuthorizedProfileRecord,
} from '../server/services/analyticalToolkit';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';
import {
  executeO01O12Orchestration,
  filterMemoryForCompanionC5,
} from '../server/services/orchestration';
import type {
  OrchestrationExecutionMode,
  OrchestrationLlmAdapter,
  OrchestrationLlmCompletionInput,
  OrchestrationLlmCompletionOutput,
  OrchestrationLlmStreamInput,
  OrchestrationPolicyProfile,
  OrchestrationProfileContext,
} from '../server/services/orchestration/types';
import type { ResolvedOrchestrationStageModels } from '../server/services/platformSettings';
import type { DeepProfileData } from '../lib/lifeContextSchema';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`P3 O01–O12 ACCEPTANCE ASSERTION FAILED: ${msg}`);
  }
}

function scanDirectoryForNodeBuiltins(dirPath: string): string[] {
  const violations: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      violations.push(...scanDirectoryForNodeBuiltins(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      const content = fs.readFileSync(full, 'utf8');
      if (
        /\bfrom\s+['"]node:/.test(content) ||
        /\bimport\s*\(\s*['"]node:/.test(content) ||
        /\brequire\(\s*['"]node:/.test(content)
      ) {
        violations.push(full);
      }
    }
  }
  return violations;
}

function buildLegacyProfileFromFreeAstroRaw(
  rawExportJson: Record<string, unknown>,
  profileId: string
): SavedProfileBridgeInput {
  const input = (rawExportJson.input ?? rawExportJson) as Record<string, unknown>;
  const vedic = (rawExportJson.vedic_calculate ??
    rawExportJson.vedic ??
    rawExportJson.chart_data ??
    rawExportJson) as Record<string, unknown>;
  const planets = Array.isArray(vedic.planets) ? vedic.planets : [];
  const houses = Array.isArray(vedic.houses) ? vedic.houses : [];

  return {
    id: profileId,
    name: 'Chris 4 (Legacy Bridged Profile)',
    short_name: 'Chris4',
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

function createDeterministicMockLlmAdapter(options?: {
  abortAfterChunks?: number;
  abortController?: AbortController;
  voiceTag?: string;
}): OrchestrationLlmAdapter {
  const voiceTag = options?.voiceTag || 'Grounded Strategic Counsel';
  return {
    async complete(input: OrchestrationLlmCompletionInput): Promise<OrchestrationLlmCompletionOutput> {
      const promptLen = input.system.length + input.messages.reduce((s, m) => s + String(m.content || '').length, 0);
      const tokensIn = Math.max(80, Math.round(promptLen / 4));
      if (input.stage === 'framing') {
        const text = JSON.stringify({
          objectives: ['Evaluate career and wealth structural deliverability and active timing'],
        });
        return { text, tokensIn, tokensOut: 32, finishReason: 'stop' };
      }
      if (input.stage === 'investigation') {
        const text = `Independent lens review (${voiceTag}): Saturn and 10th-house career indicators show structured endurance alongside 2nd/11th wealth friction that improves with timing.`;
        return { text, tokensIn, tokensOut: 48, finishReason: 'stop' };
      }
      if (input.stage === 'counter_analysis') {
        const text = `Counter-analysis check: 10th-house momentum faces real timing bottlenecks and birth-time cusp sensitivity must remain stated as conditional rather than guaranteed.`;
        return { text, tokensIn, tokensOut: 42, finishReason: 'stop' };
      }
      return {
        text: `Stage ${input.stage} completed.`,
        tokensIn,
        tokensOut: 16,
        finishReason: 'stop',
      };
    },
    async stream(input: OrchestrationLlmStreamInput): Promise<OrchestrationLlmCompletionOutput> {
      const promptLen = input.system.length + input.messages.reduce((s, m) => s + String(m.content || '').length, 0);
      const tokensIn = Math.max(120, Math.round(promptLen / 4));
      const userLast = String(input.messages[input.messages.length - 1]?.content || '').toLowerCase();
      const isGreeting = userLast.includes('how are you');
      const chunks = isGreeting
        ? [
            'Hey — ',
            'doing steady over here. ',
            'What is on your mind today?',
          ]
        : [
            `[${voiceTag}] Looking at your chart, Saturn and Jupiter shape how career authority `,
            'and financial consistency develop together over time. ',
            'Because career structure builds gradually rather than overnight, House 10 and House 11 timing windows reward steady execution while honoring real constraints.',
          ];

      let emitted = '';
      let count = 0;
      for (const ch of chunks) {
        if (input.abortSignal?.aborted) {
          return {
            text: emitted,
            tokensIn,
            tokensOut: Math.max(12, Math.round(emitted.length / 4)),
            finishReason: 'abort',
            aborted: true,
          };
        }
        emitted += ch;
        input.onChunk(ch);
        count += 1;
        if (
          options?.abortAfterChunks &&
          options.abortController &&
          count >= options.abortAfterChunks
        ) {
          options.abortController.abort();
        }
      }

      return {
        text: emitted,
        tokensIn,
        tokensOut: Math.max(30, Math.round(emitted.length / 4)),
        finishReason: input.abortSignal?.aborted ? 'abort' : 'stop',
        aborted: Boolean(input.abortSignal?.aborted),
      };
    },
  };
}

const DEFAULT_STAGE_MODELS: ResolvedOrchestrationStageModels = {
  framing: 'google/gemini-2.5-flash',
  investigation: 'google/gemini-2.5-flash',
  counter_analysis: 'google/gemini-2.5-flash',
  refine: 'google/gemini-2.5-flash',
  response_synthesis: 'google/gemini-2.5-flash',
  memory_extraction: 'google/gemini-2.5-flash',
};

function makeBasePolicy(overrides?: Partial<OrchestrationPolicyProfile>): OrchestrationPolicyProfile {
  return {
    pillar: 'companion',
    actorSlug: 'vedic_strategist',
    actorDisplayName: 'Acharya Vikram (Vedic Strategist)',
    tradition: 'vedic',
    constitutionPrompt: 'CosmicCouncil Grounded Constitution: Zero fear-mongering, zero ritual upsells.',
    realismBaselinePrompt: 'Speak clearly and calmly.',
    empathyGuardrailPrompt: 'Stay grounded and empathetic.',
    conversationalRulesPrompt: 'Use plain English.',
    verificationMode: 'council_vedic',
    methodologicalDirectives: ['Respect K08 deliverability and K10 conditional boundaries.'],
    specialistExpertise: 'Career, wealth, and timing strategy via Parashari + KP cuspal verification.',
    signatureMethodology: 'KP Placidus sub-lords paired with Parashari D10 and Ashtakavarga bindu stamina.',
    investigationStrategy: 'Check house promise first, then KP cusps, then divisional confirmation.',
    refinementPhilosophy: 'Preserve contradictions honestly and downgrade birth-time sensitive claims.',
    astrologyEntryRule: 'contextual_invite',
    astrologicalMemoryMode: 'independent',
    advisoryMode: 'esoteric_guide',
    executionMode: 'comprehensive',
    verifyContradictions: true,
    temperature: 0.45,
    coreIdentityCapsule: 'Calm Vedic practitioner blending Parashari and KP precision.',
    characterVoiceBlock: 'Speak in a composed, clear analytical voice.',
    chatStyle: 'structured',
    chartAccess: {
      vedic: true,
      western: false,
      tarot: false,
      numerology: false,
      past_life: false,
      council_notes: false,
    },
    responseLength: 'detailed',
    toneMode: 'technical',
    outputSlug: 'structured_guide',
    languageSlug: 'English',
    turnCount: 0,
    ...overrides,
  };
}

async function run() {
  const startedAt = Date.now();

  // 0. Enforce 0 node:* built-ins across /server/services/orchestration/
  const orchestrationDir = path.resolve(process.cwd(), 'server/services/orchestration');
  const nodeViolations = scanDirectoryForNodeBuiltins(orchestrationDir);
  assert(
    nodeViolations.length === 0,
    `Workers purity violation: found node:* import in ${nodeViolations.join(', ')}`
  );

  // Load real Chris 4 fixture
  const chris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const chris4ProfileId = 'prof_chris4_o01_o12';
  const bridgedLegacy = buildLegacyProfileFromFreeAstroRaw(chris4Raw, chris4ProfileId);
  const authorizedRecords: AuthorizedProfileRecord[] = [
    {
      userId: 'user_p3_test',
      profile: bridgedLegacy,
      hasExistingSnapshot: false,
      creditsRemainingSnapshot: 100,
    },
  ];
  const toolkitRepo = createInMemoryToolkitRepository(authorizedRecords);
  const profileContext: OrchestrationProfileContext = {
    id: chris4ProfileId,
    name: 'Chris 4',
    short_name: 'Chris4',
    birth_date: bridgedLegacy.birth_date,
    birth_time: bridgedLegacy.birth_time,
    birth_city: bridgedLegacy.birth_city,
    birth_country: bridgedLegacy.birth_country,
    chart_json: bridgedLegacy.chart_json as unknown as OrchestrationProfileContext['chart_json'],
  };

  // ── SCENARIO 1: D0 Conversational Zero-Tool Turn even in 'comprehensive' mode ──
  const s1Chunks: string[] = [];
  const s1 = await executeO01O12Orchestration({
    actorUserId: 'user_p3_test',
    profile: profileContext,
    userPrompt: 'Hey, how are you today?',
    historyMessages: [],
    referenceDateIso: '2026-12-05',
    policy: makeBasePolicy({
      executionMode: 'comprehensive',
      astrologyEntryRule: 'invite_only',
    }),
    stageModels: DEFAULT_STAGE_MODELS,
    maxOutputTokens: 1200,
    toolkitRepository: toolkitRepo,
    llmAdapter: createDeterministicMockLlmAdapter(),
    abortSignal: new AbortController().signal,
    onChunk: (c) => s1Chunks.push(c),
  });
  assert(s1.telemetry.depth === 'D0', `Scenario 1 expected D0, got ${s1.telemetry.depth}`);
  assert(s1.telemetry.toolsExecuted === 0, `Scenario 1 expected 0 tools, got ${s1.telemetry.toolsExecuted}`);
  assert(s1.telemetry.refineExecuted === false, 'Scenario 1 expected refineExecuted=false');
  assert(s1.telemetry.aiCallsExecuted === 1, `Scenario 1 expected 1 AI call, got ${s1.telemetry.aiCallsExecuted}`);
  assert(s1.fullText.length > 10 && s1Chunks.length >= 1, 'Scenario 1 expected streamed reply');

  // ── SCENARIO 2: D4 Comparative Career + Wealth Audit on Chris 4 ────────────────
  const s2 = await executeO01O12Orchestration({
    actorUserId: 'user_p3_test',
    profile: profileContext,
    userPrompt: 'Compare my career prospects vs wealth stability over the next 2 years and reconcile any conflicting yogas.',
    historyMessages: [],
    referenceDateIso: '2026-12-05',
    policy: makeBasePolicy({
      executionMode: 'comprehensive',
      defaultDepthOverride: 'D4',
    }),
    stageModels: DEFAULT_STAGE_MODELS,
    maxOutputTokens: 2800,
    toolkitRepository: toolkitRepo,
    llmAdapter: createDeterministicMockLlmAdapter({ voiceTag: 'Council Comprehensive' }),
    abortSignal: new AbortController().signal,
    onChunk: () => {},
  });
  assert(s2.telemetry.depth === 'D4', `Scenario 2 expected D4, got ${s2.telemetry.depth}`);
  assert(s2.telemetry.toolsExecuted >= 3, `Scenario 2 expected >=3 tools, got ${s2.telemetry.toolsExecuted}`);
  assert(s2.telemetry.blindLensesRun >= 2, `Scenario 2 expected >=2 blind lenses, got ${s2.telemetry.blindLensesRun}`);
  assert(s2.telemetry.counterAnalysisExecuted === true, 'Scenario 2 expected counterAnalysisExecuted=true');
  assert(s2.telemetry.refineExecuted === true, 'Scenario 2 expected refineExecuted=true');
  assert(s2.k10Bundle !== null, 'Scenario 2 expected K10 bundle');
  assert(
    s2.k10Bundle.compositeAuthorized === false &&
      s2.k10Bundle.empiricalStatus === 'not_validated',
    'Scenario 2 violated K10 epistemic governance invariant'
  );
  assert(
    !/InvestigationStateRecord|canonicalComposite|R09_EVIDENCE/i.test(s2.fullText),
    'Scenario 2 leaked internal ISR/kernel schema into final prose'
  );
  assert(
    s2.citations.length > 0 && s2.citations.every((c) => c.profileId === chris4ProfileId),
    'Scenario 2 expected authorized EntityRef citations bound to Chris 4 profile'
  );

  // ── SCENARIO 3: O08 Birth-Time Sensitivity + O12 AbortSignal ───────────────────
  const approxProfile: OrchestrationProfileContext = {
    ...profileContext,
    life_context_json: {
      birth_time_accuracy: 'approximate',
    },
  };
  const s3a = await executeO01O12Orchestration({
    actorUserId: 'user_p3_test',
    profile: approxProfile,
    userPrompt: 'Check my career direction and divisional chart strength.',
    historyMessages: [],
    referenceDateIso: '2026-12-05',
    policy: makeBasePolicy({ executionMode: 'comprehensive', defaultDepthOverride: 'D3' }),
    stageModels: DEFAULT_STAGE_MODELS,
    maxOutputTokens: 2000,
    toolkitRepository: toolkitRepo,
    llmAdapter: createDeterministicMockLlmAdapter(),
    abortSignal: new AbortController().signal,
    onChunk: () => {},
  });
  assert(
    s3a.isr.dependabilityProfile.sensitivityRiskDowngrade === true,
    'Scenario 3a expected sensitivityRiskDowngrade=true for approximate birth time'
  );
  assert(
    s3a.isr.dependabilityProfile.trustCeiling === 'provisional',
    `Scenario 3a expected provisional trustCeiling, got ${s3a.isr.dependabilityProfile.trustCeiling}`
  );
  assert(
    s3a.counterAnalysis.challenges.some((c) => c.category === 'precision_challenge'),
    'Scenario 3a expected K10 precision_challenge for approximate birth time'
  );

  const abortCtrl = new AbortController();
  const s3b = await executeO01O12Orchestration({
    actorUserId: 'user_p3_test',
    profile: profileContext,
    userPrompt: 'Analyze my career growth.',
    historyMessages: [],
    referenceDateIso: '2026-12-05',
    policy: makeBasePolicy({ executionMode: 'tool_assisted', defaultDepthOverride: 'D2' }),
    stageModels: DEFAULT_STAGE_MODELS,
    maxOutputTokens: 2000,
    toolkitRepository: toolkitRepo,
    llmAdapter: createDeterministicMockLlmAdapter({
      abortAfterChunks: 1,
      abortController: abortCtrl,
    }),
    abortSignal: abortCtrl.signal,
    onChunk: () => {},
  });
  assert(s3b.aborted === true && s3b.telemetry.aborted === true, 'Scenario 3b expected clean AbortSignal cancellation');
  assert(
    s3b.telemetry.stageTelemetry.some((s) => s.status === 'aborted'),
    'Scenario 3b expected O12 telemetry to record aborted stage'
  );

  // ── SCENARIO 4: DEV12 Companion Independence + O11 C5 Memory Isolation ─────────
  const sharedQuestion = 'What is blocking my career momentum right now and how should I approach the next 6 months?';
  const compA = await executeO01O12Orchestration({
    actorUserId: 'user_p3_test',
    profile: profileContext,
    userPrompt: sharedQuestion,
    historyMessages: [],
    referenceDateIso: '2026-12-05',
    policy: makeBasePolicy({
      actorSlug: 'acharya_kp_vedic',
      actorDisplayName: 'Acharya KP Scholar',
      tradition: 'vedic',
      executionMode: 'adaptive_multipass',
      defaultDepthOverride: 'D3',
      astrologicalMemoryMode: 'independent',
      signatureMethodology: 'KP Placidus cuspal sub-lord rules and Nakshatra star lords',
      investigationStrategy: 'Verify KP cusp promises first, then Ashtakavarga delivery',
      chartAccess: { vedic: true, western: false, tarot: false, numerology: false, past_life: false, council_notes: false },
    }),
    stageModels: DEFAULT_STAGE_MODELS,
    maxOutputTokens: 2000,
    toolkitRepository: toolkitRepo,
    llmAdapter: createDeterministicMockLlmAdapter({ voiceTag: 'KP Scholar' }),
    abortSignal: new AbortController().signal,
    onChunk: () => {},
  });

  const compB = await executeO01O12Orchestration({
    actorUserId: 'user_p3_test',
    profile: profileContext,
    userPrompt: sharedQuestion,
    historyMessages: [],
    referenceDateIso: '2026-12-05',
    policy: makeBasePolicy({
      actorSlug: 'clara_western_humanist',
      actorDisplayName: 'Clara (Western Humanist)',
      tradition: 'western',
      executionMode: 'adaptive_multipass',
      defaultDepthOverride: 'D3',
      astrologicalMemoryMode: 'independent',
      signatureMethodology: 'Western Tropical aspect patterns, Dispositor network, and Psychological life cycles',
      investigationStrategy: 'Explore planetary dispositor chains and domain patterns before timing',
      chartAccess: { vedic: false, western: true, tarot: false, numerology: false, past_life: false, council_notes: false },
    }),
    stageModels: DEFAULT_STAGE_MODELS,
    maxOutputTokens: 2000,
    toolkitRepository: toolkitRepo,
    llmAdapter: createDeterministicMockLlmAdapter({ voiceTag: 'Western Humanist' }),
    abortSignal: new AbortController().signal,
    onChunk: () => {},
  });

  const toolsA = compA.isr.completedInvestigations.map((t) => t.toolId);
  const toolsB = compB.isr.completedInvestigations.map((t) => t.toolId);
  assert(
    toolsA.includes('investigateKP') && toolsB.length === 0,
    `Scenario 4 expected KP tools for Vedic and 0 Vedic Lahiri tools for Western (A=${toolsA.join(',')} vs B=${toolsB.join(',')})`
  );
  assert(
    compA.citations.length > 0 && compA.citations[0]?.profileId === chris4ProfileId,
    'Scenario 4 expected Vedic companion A to ground EntityRef citations on Chris 4'
  );
  assert(
    compB.citations.length === 0 && compB.k10Bundle === null,
    `Scenario 4 expected Western companion B to emit 0 Vedic Lahiri citations and skip Vedic K10 adjudication (got citations=${compB.citations.length})`
  );
  assert(
    compA.memoryExtraction.isolatedCompanionAnalyticalNotes.every((n) => n.includes('acharya_kp_vedic')) &&
      compB.memoryExtraction.isolatedCompanionAnalyticalNotes.every((n) => n.includes('clara_western_humanist')),
    'Scenario 4 expected O11 C5 isolated analytical notes tagged by practitioner slug'
  );

  // Verify C5 filter isolates A's notes from B while keeping factual life facts shared
  const syntheticDeepProfile: DeepProfileData = {
    entries: [
      {
        id: 'fact_user_1',
        category: 'practical_life',
        fact: 'Works as a product architect in London planning a leadership move',
        source_label: 'User Profile',
        source_slug: 'user',
        is_factual_life_fact: true,
        conversation_id: null,
        captured_at: '2026-12-05T00:00:00.000Z',
        updated_at: '2026-12-05T00:00:00.000Z',
      },
      {
        id: 'note_comp_a',
        category: 'practical_life',
        fact: compA.memoryExtraction.isolatedCompanionAnalyticalNotes[0] || '[acharya_kp_vedic] KP 10th sub-lord conditional',
        source_label: 'Acharya KP Scholar',
        source_slug: 'acharya_kp_vedic',
        is_factual_life_fact: false,
        conversation_id: null,
        captured_at: '2026-12-05T00:00:00.000Z',
        updated_at: '2026-12-05T00:00:00.000Z',
      },
      {
        id: 'note_comp_b',
        category: 'practical_life',
        fact: compB.memoryExtraction.isolatedCompanionAnalyticalNotes[0] || '[clara_western_humanist] Dispositor tension',
        source_label: 'Clara (Western Humanist)',
        source_slug: 'clara_western_humanist',
        is_factual_life_fact: false,
        conversation_id: null,
        captured_at: '2026-12-05T00:00:00.000Z',
        updated_at: '2026-12-05T00:00:00.000Z',
      },
    ],
  };
  const visibleToB = filterMemoryForCompanionC5({
    deepProfile: syntheticDeepProfile,
    activeCompanionSlug: 'clara_western_humanist',
    memoryMode: 'independent',
  });
  assert(
    visibleToB.blockedEntriesCount === 1 &&
      visibleToB.visibleEntries.some((e) => e.isFactualLifeFact) &&
      !visibleToB.visibleEntries.some((e) => e.sourceSlug === 'acharya_kp_vedic'),
    'Scenario 4 C5 isolation check failed: Companion B saw Companion A analytical notes'
  );

  // ── SCENARIO 5: Targeted DEV14 4-Mode Comparison Scorecard ─────────────────────
  const modes: OrchestrationExecutionMode[] = [
    'single_pass',
    'tool_assisted',
    'adaptive_multipass',
    'comprehensive',
  ];
  const scorecard: Array<Record<string, unknown>> = [];

  for (const mode of modes) {
    const res = await executeO01O12Orchestration({
      actorUserId: 'user_p3_test',
      profile: profileContext,
      userPrompt:
        'Assess my career growth and wealth build-up over the next 18 months, including any planetary contradictions.',
      historyMessages: [],
      referenceDateIso: '2026-12-05',
      policy: makeBasePolicy({
        executionMode: mode,
        defaultDepthOverride:
          mode === 'single_pass'
            ? 'D1'
            : mode === 'tool_assisted'
            ? 'D2'
            : mode === 'adaptive_multipass'
            ? 'D3'
            : 'D4',
      }),
      stageModels: DEFAULT_STAGE_MODELS,
      maxOutputTokens: 2400,
      toolkitRepository: toolkitRepo,
      llmAdapter: createDeterministicMockLlmAdapter({ voiceTag: `DEV14-${mode}` }),
      abortSignal: new AbortController().signal,
      onChunk: () => {},
    });

    scorecard.push({
      executionMode: mode,
      depth: res.telemetry.depth,
      toolsExecuted: res.telemetry.toolsExecuted,
      blindLensesRun: res.telemetry.blindLensesRun,
      counterAnalysisExecuted: res.telemetry.counterAnalysisExecuted,
      refineExecuted: res.telemetry.refineExecuted,
      contradictionsPreserved: res.isr.adjudicationStatus.contradictionsPreservedCount,
      citationsCount: res.citations.length,
      tokensIn: res.tokensIn,
      tokensOut: res.tokensOut,
      latencyMs: res.telemetry.totalLatencyMs,
      estimatedCostUsd: res.telemetry.estimatedCostUsd,
    });
  }

  const byMode = Object.fromEntries(scorecard.map((r) => [String(r.executionMode), r]));
  assert(Number(byMode.single_pass.toolsExecuted) === 0, 'DEV14 single_pass expected 0 tools');
  assert(Number(byMode.tool_assisted.toolsExecuted) >= 1 && Number(byMode.tool_assisted.blindLensesRun) === 0, 'DEV14 tool_assisted invariant');
  assert(Number(byMode.adaptive_multipass.toolsExecuted) >= 2 && Number(byMode.adaptive_multipass.blindLensesRun) >= 1, 'DEV14 adaptive_multipass invariant');
  assert(
    Number(byMode.comprehensive.toolsExecuted) >= 3 &&
      Number(byMode.comprehensive.blindLensesRun) >= 2 &&
      byMode.comprehensive.refineExecuted === true,
    'DEV14 comprehensive invariant'
  );

  console.log('=== PHASE P3 O01–O12 VERIFICATION SUMMARY ===');
  console.log(`workerPureNodeBuiltinViolations=${nodeViolations.length}`);
  console.log(`S1_D0(tools=${s1.telemetry.toolsExecuted}, ai=${s1.telemetry.aiCallsExecuted}, refine=${s1.telemetry.refineExecuted})`);
  console.log(
    `S2_D4(tools=${s2.telemetry.toolsExecuted}, lenses=${s2.telemetry.blindLensesRun}, refine=${s2.telemetry.refineExecuted}, citations=${s2.citations.length})`
  );
  console.log(
    `S3_O08_O12(sensitivityDowngrade=${s3a.isr.dependabilityProfile.sensitivityRiskDowngrade}, ceiling=${s3a.isr.dependabilityProfile.trustCeiling}, aborted=${s3b.aborted})`
  );
  console.log(
    `S4_DEV12_C5(toolsA=${toolsA.join('|')}, toolsB=${toolsB.join('|')}, c5Blocked=${visibleToB.blockedEntriesCount})`
  );
  console.log('=== TARGETED DEV14 4-MODE SCORECARD ===');
  console.log(JSON.stringify(scorecard, null, 2));
  console.log(`ALL PHASE P3 O01–O12 ACCEPTANCE CHECKS PASSED (${Date.now() - startedAt}ms)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
