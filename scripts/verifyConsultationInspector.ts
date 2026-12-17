/**
 * Acceptance Verification Suite for Phase 02B (Subphase 02B-1 + Subphase 02B-2):
 * Admin-Exclusive Consultation Intelligence Inspector.
 *
 * Pure offline verification against real Chris 4 fixture chart + deterministic mock OrchestrationLlmAdapter.
 * ZERO paid API calls, ZERO real database writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  formatInspectorTraceAsMarkdown,
  prepareInspectorTraceForExport,
  scrubOperationalSecretsFromString,
} from '../lib/consultationInspectorTypes';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';
import {
  createInMemoryToolkitRepository,
  type AuthorizedProfileRecord,
} from '../server/services/analyticalToolkit';
import { executeO01O12Orchestration } from '../server/services/orchestration';
import type {
  OrchestrationLlmAdapter,
  OrchestrationPolicyProfile,
  OrchestrationProfileContext,
} from '../server/services/orchestration/types';
import type { ResolvedOrchestrationStageModels } from '../server/services/platformSettings';
import {
  buildLightPathInspectorTrace,
  buildOrchestratedInspectorTrace,
  buildSandboxInspectorTrace,
  buildUnavailableInspectorTrace,
  INSPECTOR_MAX_SYSTEM_PROMPT_CHARS,
} from '../server/services/consultationInspector';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import {
  invalidateAllPlatformCaches,
  savePlatformSetting,
} from '../server/services/platformSettings';
import {
  getChatbotPipelineLogs,
  getConsultationInspectorLog,
  recordChatbotPipelineLog,
} from '../server/services/pipelineLogger';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`PHASE 02B INSPECTOR VERIFICATION FAILED: ${msg}`);
  }
}

function scanFileForNodeBuiltins(filePath: string): string[] {
  const content = fs.readFileSync(filePath, 'utf8');
  const violations: string[] = [];
  if (
    /\bfrom\s+['"]node:/.test(content) ||
    /\bimport\s*\(\s*['"]node:/.test(content) ||
    /\brequire\(\s*['"]node:/.test(content)
  ) {
    violations.push(filePath);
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

  return {
    id: profileId,
    name: 'Aarav Sharma',
    short_name: 'Aarav',
    is_default: true,
    birth_date: String(input.birth_date || '1991-08-19'),
    birth_time: String(input.birth_time || '09:42:00'),
    birth_city: String(input.city || 'Jaipur'),
    birth_state: 'Rajasthan',
    birth_country: String(input.country || 'India'),
    latitude: Number(input.latitude ?? 26.9124),
    longitude: Number(input.longitude ?? 75.7873),
    timezone_offset: Number(input.timezone_offset ?? 5.5),
    chart_json: vedic as unknown as SavedProfileBridgeInput['chart_json'],
  };
}

function createInMemoryMockSupabaseAdmin(initialAiConfig: Record<string, unknown>): SupabaseClient {
  const platformSettings = new Map<string, Record<string, unknown>>([
    ['ai_config', initialAiConfig],
  ]);
  const pipelineRows: Array<Record<string, unknown>> = [];

  const mock = {
    from: (table: string) => {
      if (table === 'platform_settings') {
        let eqKey: string | null = null;
        return {
          select: () => ({
            eq: (_col: string, val: string) => {
              eqKey = val;
              return {
                maybeSingle: async () => ({
                  data:
                    eqKey && platformSettings.has(eqKey)
                      ? { value_json: platformSettings.get(eqKey) }
                      : null,
                  error: null,
                }),
              };
            },
          }),
          upsert: async (payload: { key: string; value_json: Record<string, unknown> }) => {
            platformSettings.set(payload.key, payload.value_json);
            return { error: null };
          },
        };
      }

      if (table === 'chatbot_pipeline_logs') {
        const filters: Array<[string, unknown]> = [];
        let maxLimit = 100;
        const queryObj = {
          select: () => queryObj,
          eq: (col: string, val: unknown) => {
            filters.push([col, val]);
            return queryObj;
          },
          order: () => queryObj,
          limit: (n: number) => {
            maxLimit = n;
            return Promise.resolve({
              data: pipelineRows
                .filter((row) => filters.every(([col, val]) => row[col] === val))
                .slice(0, maxLimit),
              error: null,
            });
          },
          insert: async (row: Record<string, unknown>) => {
            pipelineRows.unshift(row);
            return { error: null };
          },
          delete: () => ({
            lt: async () => ({ error: null }),
            gte: async () => {
              pipelineRows.length = 0;
              return { error: null };
            },
            lte: async () => ({ error: null }),
          }),
          range: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        };
        return queryObj;
      }

      throw new Error(`Unexpected mock table access: ${table}`);
    },
  };

  return mock as unknown as SupabaseClient;
}

const DEFAULT_STAGE_MODELS: ResolvedOrchestrationStageModels = {
  framing: 'google/gemini-2.5-flash',
  investigation: 'google/gemini-2.5-flash',
  counter_analysis: 'google/gemini-2.5-flash',
  refine: 'google/gemini-2.5-flash',
  response_synthesis: 'google/gemini-2.5-flash',
  memory_extraction: 'google/gemini-2.5-flash',
};

function createDeterministicMockLlmAdapter(): OrchestrationLlmAdapter {
  return {
    async complete(input) {
      if (input.stage === 'framing') {
        return {
          text: JSON.stringify({
            intent: 'predictive_timing',
            primaryDomain: 'career',
            userFluency: 'practical_seeker',
            complexityTier: 'D3',
            archetypes: ['career_vocation', 'dasha_timing'],
            temporalScope: 'annual_12m',
            propositions: [
              {
                id: 'P1',
                title: '10th house & Dashamsha career trajectory',
                domain: 'career',
                statement: 'Assess Venus-Saturn dasha support for steady career momentum in 2026.',
                falsifiableBy: ['No supporting planetary period activation'],
                requiredCategories: ['dasha_timing', 'd10_career'],
              },
            ],
            analyticalObjectives: ['Check 10th lord placement', 'Inspect current Mahadasha'],
            targetedHouses: [10, 6],
            targetedPlanetsOrSubjects: ['Saturn', 'Mercury', 'Venus'],
            targetedDivisions: ['D1', 'D10'],
          }),
          tokensIn: 210,
          tokensOut: 140,
          finishReason: 'stop',
        };
      }
      if (input.stage === 'investigation') {
        return {
          text: JSON.stringify({
            lensFocus: 'Career & Timing',
            summary: '10th house structural factors favor disciplined compounding rather than abrupt change.',
            salientSignals: ['D10 structural balance', 'Current Mahadasha activation'],
            cautions: ['Mind birth-time sensitivity on divisional cusps'],
          }),
          tokensIn: 180,
          tokensOut: 90,
          finishReason: 'stop',
        };
      }
      if (input.stage === 'counter_analysis') {
        return {
          text: JSON.stringify({
            challenges: [
              {
                targetId: 'P1',
                objection: 'Consider workload friction before promising rapid promotion.',
                materialDowngrade: false,
                suggestedStatus: 'conditional',
              },
            ],
            overallCritique: 'Temper abrupt leap claims; favor steady execution.',
          }),
          tokensIn: 160,
          tokensOut: 80,
          finishReason: 'stop',
        };
      }
      return {
        text: '[]',
        tokensIn: 120,
        tokensOut: 30,
        finishReason: 'stop',
      };
    },
    async stream(input) {
      const responseText =
        'Your career momentum during this planetary period favors steady structural building rather than abrupt leaps. Key 10th house and D10 indicators align with methodical execution over 2026.';
      await input.onChunk(responseText);
      return {
        text: responseText,
        tokensIn: 540,
        tokensOut: 120,
        finishReason: 'stop',
        aborted: false,
      };
    },
  };
}

function makeBasePolicy(overrides?: Partial<OrchestrationPolicyProfile>): OrchestrationPolicyProfile {
  return {
    pillar: 'council',
    actorSlug: 'council_synthesis',
    actorDisplayName: 'Vedic astrologer',
    tradition: 'vedic',
    constitutionPrompt: 'CosmicCouncil Grounded Constitution: sk-or-v1-secret1234567890 must never leak.',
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
    astrologicalMemoryMode: 'shared',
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
    toneMode: 'friendly',
    outputSlug: 'structured_insight',
    languageSlug: 'English',
    turnCount: 1,
    ...overrides,
  };
}

async function run(): Promise<void> {
  console.log('=== Phase 02B Consultation Intelligence Inspector Offline Verification ===');

  // 1. Cloudflare Workers purity check (zero node:* imports)
  const workerViolations = [
    ...scanFileForNodeBuiltins(path.resolve('lib/consultationInspectorTypes.ts')),
    ...scanFileForNodeBuiltins(path.resolve('server/services/consultationInspector.ts')),
  ];
  assert(
    workerViolations.length === 0,
    `Cloudflare Workers violation (node:* import found in): ${workerViolations.join(', ')}`
  );
  console.log('✓ Test 1 passed: zero node:* imports in inspector core modules (Workers safe)');

  // 2. Orchestrated Vedic trace (toolArgs, ISR brief meta, K10 verdicts, exact vs truncated label)
  const chris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const profileId = '11111111-1111-4111-8111-111111111111';
  const userId = '22222222-2222-4222-8222-222222222222';
  const bridgedLegacy = buildLegacyProfileFromFreeAstroRaw(chris4Raw, profileId);
  const repo = createInMemoryToolkitRepository([
    {
      userId,
      profile: bridgedLegacy,
      hasExistingSnapshot: false,
      creditsRemainingSnapshot: 100,
    },
  ]);

  const profileContext: OrchestrationProfileContext = {
    id: profileId,
    name: bridgedLegacy.name,
    short_name: bridgedLegacy.short_name,
    birth_date: bridgedLegacy.birth_date,
    birth_time: bridgedLegacy.birth_time,
    birth_city: bridgedLegacy.birth_city,
    birth_country: bridgedLegacy.birth_country,
    chart_json: bridgedLegacy.chart_json as unknown as OrchestrationProfileContext['chart_json'],
  };

  const policy = makeBasePolicy({ defaultDepthOverride: 'D4' });
  const orchResult = await executeO01O12Orchestration({
    actorUserId: userId,
    profile: profileContext,
    userPrompt:
      'Hi, I am Aarav Sharma born 1991-08-19 in Jaipur. Compare my career prospects vs wealth stability over the next year.',
    historyMessages: [],
    referenceDateIso: '2026-12-05',
    policy,
    stageModels: DEFAULT_STAGE_MODELS,
    maxOutputTokens: 2400,
    toolkitRepository: repo,
    llmAdapter: createDeterministicMockLlmAdapter(),
    abortSignal: new AbortController().signal,
    onChunk: () => {},
  });

  const orchestratedTrace = buildOrchestratedInspectorTrace({
    storageSource: 'supabase',
    conversationId: '33333333-3333-4333-8333-333333333333',
    messageId: '44444444-4444-4444-8444-444444444444',
    userId,
    userEmail: 'aarav.sharma@example.com',
    profile: {
      id: profileId,
      name: bridgedLegacy.name,
      short_name: bridgedLegacy.short_name,
      birth_date: bridgedLegacy.birth_date,
      birth_time: bridgedLegacy.birth_time,
      birth_city: bridgedLegacy.birth_city,
      birth_state: bridgedLegacy.birth_state,
      birth_country: bridgedLegacy.birth_country,
      current_city: 'Bengaluru',
    },
    originalQuestion:
      'Hi, I am Aarav Sharma born 1991-08-19 in Jaipur. Compare my career prospects vs wealth stability over the next year.',
    policy,
    orchResult,
    modelUsed: 'google/gemini-2.5-flash',
    creditsCharged: 12,
  });

  assert(orchestratedTrace.schemaVersion === 'cc_inspector.1.0', 'Invalid schemaVersion');
  assert(orchestratedTrace.overview.orchestrationApplicable === true, 'Expected orchestrated trace');
  assert(
    orchestratedTrace.evidenceAndTools.toolExecutions.length > 0,
    'Expected orchestrated toolExecutions'
  );
  assert(
    orchestratedTrace.evidenceAndTools.toolExecutions.some((t) => t.args !== undefined),
    'Expected compact toolArgs captured on toolExecutions'
  );
  assert(
    orchestratedTrace.expressionAndConfig.isrEvidenceBriefMeta !== null,
    'Expected isrEvidenceBriefMeta populated'
  );
  assert(
    orchestratedTrace.lensesAndAdjudication.k10Verdicts.length > 0,
    'Expected K10 REFINE verdicts captured'
  );
  assert(
    orchestratedTrace.expressionAndConfig.expressPromptMeta.label === 'complete_exact_prompt',
    `Expected complete_exact_prompt, got ${orchestratedTrace.expressionAndConfig.expressPromptMeta.label}`
  );
  assert(
    !(orchestratedTrace.expressionAndConfig.expressSystemPrompt || '').includes(
      'sk-or-v1-secret1234567890'
    ),
    'Operational secret sk-or-v1- was not scrubbed from expressSystemPrompt'
  );
  console.log('✓ Test 2 passed: Orchestrated O01–O12 trace, toolArgs, brief meta, K10 verdicts, secret scrub');

  // 2b. Verify oversized EXPRESS prompt is explicitly flagged truncated and NEVER labeled complete_exact_prompt
  const hugePrompt = 'X'.repeat(INSPECTOR_MAX_SYSTEM_PROMPT_CHARS + 2500);
  const truncatedTrace = buildOrchestratedInspectorTrace({
    storageSource: 'supabase',
    originalQuestion: 'Test huge prompt truncation',
    policy,
    orchResult: {
      ...orchResult,
      expressSystemPrompt: hugePrompt,
    },
    modelUsed: 'google/gemini-2.5-flash',
  });
  assert(
    truncatedTrace.expressionAndConfig.expressPromptMeta.label === 'truncated_stored_prompt',
    `Expected truncated_stored_prompt for oversized prompt, got ${truncatedTrace.expressionAndConfig.expressPromptMeta.label}`
  );
  assert(
    truncatedTrace.expressionAndConfig.expressPromptMeta.isTruncated === true,
    'Expected isTruncated === true'
  );
  assert(
    truncatedTrace.truncatedFields.some(
      (tf) => tf.field === 'expressionAndConfig.expressSystemPrompt'
    ),
    'Expected truncatedFields entry for expressSystemPrompt'
  );
  console.log('✓ Test 2b passed: Oversized EXPRESS prompt explicitly marked truncated_stored_prompt');

  // 3. Lightweight Tarot & Pythagorean Numerology traces (zero fabricated O01–O12 or AT tools)
  const tarotTrace = buildLightPathInspectorTrace({
    storageSource: 'supabase',
    pillar: 'council',
    actorSlug: 'tarot_reader',
    actorDisplayName: 'Tarot Guide',
    tradition: 'tarot',
    executionMode: 'council_tarot_direct',
    originalQuestion: 'What energy surrounds my career transition?',
    actionTaken: 'tarot_direct',
    modelUsed: 'google/gemini-2.5-flash',
    systemPrompt: 'Draw and interpret the 3-card spread faithfully.',
    finalResponse: 'The Chariot upright signals focused momentum...',
    tokensIn: 300,
    tokensOut: 220,
    totalLatencyMs: 910,
    tarotSpread: {
      spreadName: 'Three-Card Spread (Past · Present · Advice)',
      cards: [
        { card: 'The Hermit', position: 'Past', orientation: 'Upright', arcana: 'Major' },
        { card: 'Two of Pentacles', position: 'Present', orientation: 'Reversed', arcana: 'Minor' },
        { card: 'The Chariot', position: 'Advice', orientation: 'Upright', arcana: 'Major' },
      ],
    },
    deterministicNote: 'Deterministic 3-card Tarot draw passed into direct Tarot prompt.',
  });
  assert(tarotTrace.overview.orchestrationApplicable === false, 'Tarot direct must set orchestrationApplicable=false');
  assert(tarotTrace.evidenceAndTools.toolExecutions.length === 0, 'Tarot direct must not fabricate AT tools');
  assert(
    tarotTrace.evidenceAndTools.deterministicArtifacts?.kind === 'tarot' &&
      tarotTrace.evidenceAndTools.deterministicArtifacts?.tarotSpread?.cards.length === 3,
    'Tarot deterministic cards must be preserved'
  );
  assert(tarotTrace.lensesAndAdjudication.k10Verdicts.length === 0, 'Tarot direct must have zero K10 verdicts');

  const numerologyTrace = buildLightPathInspectorTrace({
    storageSource: 'supabase',
    pillar: 'council',
    actorSlug: 'numerologist',
    actorDisplayName: 'Numerology Expert',
    tradition: 'numerology',
    executionMode: 'council_numerology_direct',
    originalQuestion: 'How is my 2026 Personal Year looking?',
    actionTaken: 'numerology_direct',
    modelUsed: 'google/gemini-2.5-flash',
    systemPrompt: 'Explain Pythagorean numbers cleanly.',
    finalResponse: 'Personal Year 5 invites adaptability...',
    numerologySummary: 'Life Path: 7 | Expression: 3 | Soul Urge: 9 | 2026 Personal Year: 5',
    deterministicNote: 'Deterministic Pythagorean numerology calculation injected.',
  });
  assert(
    numerologyTrace.evidenceAndTools.deterministicArtifacts?.kind === 'numerology' &&
      numerologyTrace.evidenceAndTools.deterministicArtifacts?.numerologySummary?.includes('Personal Year: 5'),
    'Pythagorean numerology summary must be captured accurately'
  );
  console.log('✓ Test 3 passed: Tarot & Numerology lightweight paths accurately captured without fabricated orchestration');

  // 4. Companion D0 conversational turn trace + Studio prompt-only preview check
  const companionD0Policy = makeBasePolicy({
    pillar: 'companion',
    actorSlug: 'tara',
    actorDisplayName: 'Tara',
    executionMode: 'comprehensive',
    astrologyEntryRule: 'invite_only',
  });
  const d0OrchResult = await executeO01O12Orchestration({
    actorUserId: userId,
    profile: profileContext,
    userPrompt: 'Hey, how are you today?',
    historyMessages: [],
    referenceDateIso: '2026-12-05',
    policy: companionD0Policy,
    stageModels: DEFAULT_STAGE_MODELS,
    maxOutputTokens: 1200,
    toolkitRepository: repo,
    llmAdapter: createDeterministicMockLlmAdapter(),
    abortSignal: new AbortController().signal,
    onChunk: () => {},
  });
  const d0Trace = buildOrchestratedInspectorTrace({
    storageSource: 'supabase',
    originalQuestion: 'Hey, how are you today?',
    policy: companionD0Policy,
    orchResult: d0OrchResult,
    modelUsed: 'google/gemini-2.5-flash',
  });
  assert(d0Trace.overview.depth === 'D0', `Expected D0 depth, got ${d0Trace.overview.depth}`);
  assert(d0Trace.evidenceAndTools.toolExecutions.length === 0, 'D0 turn must execute 0 AT tools');
  assert(
    d0Trace.unavailableReasons.some((r) => r.includes('D0')),
    'D0 turn should clearly state intentional bypass of analytical tools & K10'
  );

  const studioPreviewTrace = buildSandboxInspectorTrace({
    originalQuestion: 'Preview prompt test',
    sandboxResult: {
      companionSlug: 'tara',
      companionName: 'Tara',
      executionRuntime: 'prompt_only',
      replyText: '',
      assembledSystemPrompt: 'Tara system prompt preview',
      assemblyManifest: {
        layersLoaded: ['core_identity'],
        orderedSections: [
          {
            key: 'core',
            label: 'Core Identity',
            charCount: 26,
            estimatedTokens: 7,
            content: 'Tara system prompt preview',
          },
        ],
        nuancesTriggered: [],
        dialoguesTriggered: [],
        capsuleApplied: true,
        capsuleTokens: 7,
        chartInjected: false,
        transitsInjected: false,
        analystNotesInjected: false,
        tarotDrawn: false,
        esotericRelevance: 'none',
        astrologyEntryRule: 'invite_only',
        astrologyGateDecision: {
          loaded: false,
          reason: 'No esoteric triggers in prompt preview',
          hasAnyEsoteric: false,
          hasProfileChart: false,
          astrologyEntryRule: 'invite_only',
          esotericRelevance: 'none',
        },
        emotionalWeight: 'calm',
        conversationIntent: 'casual_checkin',
        aiIdentityQuestion: false,
        estimatedTokensBySection: { core: 7 },
        totalEstimatedTokens: 7,
        assembledPromptPreview: 'Tara system prompt preview',
        fullAssembledPrompt: 'Tara system prompt preview',
      },
      modelUsed: 'google/gemini-2.5-flash',
      chatStyle: 'structured',
      invitedEsoteric: false,
      verificationMode: 'council_vedic',
      appliedVerificationMode: 'skipped',
      temperatureUsed: 0.45,
      openrouterConfigured: true,
      tokenBreakdown: {
        totalEstimatedTokens: 7,
        capsuleEstimatedTokens: 7,
        characterChars: 26,
        sectionsCount: 1,
      },
    },
  });
  assert(
    studioPreviewTrace.expressionAndConfig.expressPromptMeta.label === 'preview_only',
    `Expected preview_only for Studio prompt_only mode, got ${studioPreviewTrace.expressionAndConfig.expressPromptMeta.label}`
  );
  console.log('✓ Test 4 passed: Companion D0 zero-tool & Studio prompt-only preview attribution');

  // 5. Unavailable fallback trace
  const unavailTrace = buildUnavailableInspectorTrace({
    conversation: {
      id: 'conv-old-1',
      user_id: 'admin-1',
      pillar: 'council',
      mode_type: 'career',
    },
    message: {
      id: 'msg-old-1',
      content: 'Older message prior to capture.',
      tokens_in: 120,
      tokens_out: 240,
    },
    reason: 'No diagnostic trace was captured for this message (pre-Phase 02B turn).',
  });
  assert(unavailTrace.traceCompleteness === 'unavailable', 'Expected unavailable completeness');
  assert(
    unavailTrace.expressionAndConfig.expressPromptMeta.label === 'unavailable',
    'Expected expressPromptMeta.label === unavailable'
  );
  console.log('✓ Test 5 passed: Unavailable trace fallback marks completeness and prompt unavailable honestly');

  // 6. Privacy-Safe Export vs Full Admin Export (deep nested PII redaction + analytical retention)
  orchestratedTrace.evidenceAndTools.toolExecutions[0].args = {
    querentName: 'Aarav Sharma',
    birthDate: bridgedLegacy.birth_date,
    birthCity: bridgedLegacy.birth_city,
    clientIp: '192.168.14.22',
    houseFocus: 10,
  };
  orchestratedTrace.expressionAndConfig.isrEvidenceBrief =
    `Aarav Sharma (aarav.sharma@example.com, born ${bridgedLegacy.birth_date} in ${bridgedLegacy.birth_city}): Venus-Saturn Mahadasha supports 10th house career steadiness and D10 Saturn in Aquarius.`;

  const privacyExport = prepareInspectorTraceForExport(orchestratedTrace, 'privacy_safe');
  const privacyJson = JSON.stringify(privacyExport);
  assert(!privacyJson.includes('Aarav Sharma'), 'Privacy export leaked profile full name in JSON');
  assert(!privacyJson.includes(bridgedLegacy.birth_date), 'Privacy export leaked birth date in JSON');
  assert(!privacyJson.includes(bridgedLegacy.birth_city), 'Privacy export leaked birth city in JSON');
  assert(!privacyJson.includes('aarav.sharma@example.com'), 'Privacy export leaked email in JSON');
  assert(!privacyJson.includes('192.168.14.22'), 'Privacy export leaked IP address in JSON');
  assert(
    !privacyJson.includes('33333333-3333-4333-8333-333333333333'),
    'Privacy export leaked conversationId UUID'
  );
  assert(
    !privacyJson.includes('44444444-4444-4444-8444-444444444444'),
    'Privacy export leaked messageId UUID'
  );
  assert(
    privacyExport.privacyMetadata.containsSensitiveConsultationData === false,
    'Privacy-safe export must set containsSensitiveConsultationData = false'
  );
  assert(
    privacyExport.privacyMetadata.remainingLimitations.length >= 1,
    'Privacy-safe export must disclose remaining limitations'
  );
  // Ensure astrological evidence survived redaction!
  assert(
    privacyJson.includes('Venus') && privacyJson.includes('Aquarius'),
    'Privacy-safe export must preserve astrological evidence & D10/Dasha findings'
  );

  const mdSafe = formatInspectorTraceAsMarkdown(orchestratedTrace, 'privacy_safe');
  assert(mdSafe.includes('# CosmicCouncil Consultation Intelligence Diagnostic Bundle'), 'Markdown missing title');
  assert(!mdSafe.includes('Aarav Sharma'), 'Markdown privacy export leaked profile name');
  assert(!mdSafe.includes('sk-or-v1-secret1234567890'), 'Markdown leaked OpenRouter secret');
  assert(mdSafe.includes('## 8. Privacy & Limitations Notice'), 'Markdown missing Privacy & Limitations Notice');

  const fullExport = prepareInspectorTraceForExport(
    {
      ...orchestratedTrace,
      expressionAndConfig: {
        ...orchestratedTrace.expressionAndConfig,
        finalResponse: `${orchestratedTrace.expressionAndConfig.finalResponse} Authorization: Bearer supersecretjwtvalue123456`,
      },
    },
    'full_admin'
  );
  assert(
    fullExport.privacyMetadata.containsSensitiveConsultationData === true,
    'Full admin export must disclose containsSensitiveConsultationData = true'
  );
  assert(
    !(fullExport.expressionAndConfig.finalResponse || '').includes('supersecretjwtvalue123456'),
    'Full admin export must still scrub operational Bearer tokens'
  );
  assert(
    scrubOperationalSecretsFromString('sb_secret_abcdefgh12345678').includes('[REDACTED_KEY]'),
    'Operational Supabase secret pattern must be scrubbed'
  );
  console.log('✓ Test 6 passed: Privacy-Safe & Full Admin JSON/Markdown exports & deep nested PII redaction');

  // 7. Strict Isolation in pipelineLogger.ts:
  //    (a) Global logging ON + non-admin => no inspector_trace, systemPromptPreview stripped, <=1500 char cap
  //    (b) Global logging OFF + Admin Inspector Capture ON + Admin actor => inspector_trace captured!
  //    (c) Global logging OFF + Admin Inspector Capture OFF + Admin actor => nothing captured!
  const mockSb = createInMemoryMockSupabaseAdmin({
    chatbot_pipeline_logging_enabled: true,
    admin_inspector_capture_enabled: true,
  });
  setSupabaseAdminOverrideForTest(mockSb);
  invalidateAllPlatformCaches();

  await recordChatbotPipelineLog({
    user_id: 'regular-user-1',
    conversation_id: 'conv-user-1',
    message_id: 'msg-user-1',
    isAdminActor: false,
    pillar: 'council',
    expert_slug: 'council_synthesis',
    action_taken: 'proceed_orchestrated',
    stage4_json: {
      systemPromptPreview: 'TOP SECRET SYSTEM PROMPT SHOULD BE OMITTED FOR NON ADMIN',
      system_prompt_preview: 'ALSO OMITTED',
      longDebugNote: 'A'.repeat(2400),
      inspector_trace: orchestratedTrace, // even if mistakenly passed, must be stripped for non-admin!
    },
    inspector_trace: orchestratedTrace,
    total_latency_ms: 420,
  });

  const nonAdminLogs = await getChatbotPipelineLogs({ limit: 10 });
  const nonAdminEntry = nonAdminLogs.logs.find((l) => l.conversation_id === 'conv-user-1');
  assert(nonAdminEntry, 'Expected regular user log when global logging is ON');
  assert(
    nonAdminEntry.stage4_json?.inspector_trace === undefined,
    'CRITICAL PRIVACY BREACH: non-admin log retained inspector_trace!'
  );
  assert(
    nonAdminEntry.stage4_json?.systemPromptPreview === '[omitted_non_admin_privacy_guard]',
    'Non-admin log did not strip systemPromptPreview!'
  );
  assert(
    String(nonAdminEntry.stage4_json?.longDebugNote || '').includes('[truncated at 1500 chars]'),
    'Non-admin log did not enforce 1500-char ceiling!'
  );

  // Flip Global Logging OFF while keeping Admin Inspector Capture ON
  await savePlatformSetting('ai_config', {
    chatbot_pipeline_logging_enabled: false,
    admin_inspector_capture_enabled: true,
  });
  invalidateAllPlatformCaches();

  await recordChatbotPipelineLog({
    user_id: 'admin-user-1',
    conversation_id: 'conv-admin-1',
    message_id: 'msg-admin-1',
    isAdminActor: true,
    pillar: 'council',
    expert_slug: 'council_synthesis',
    action_taken: 'proceed_orchestrated',
    inspector_trace: orchestratedTrace,
    total_latency_ms: 510,
  });

  const adminCapture = await getConsultationInspectorLog({
    conversationId: 'conv-admin-1',
    messageId: 'msg-admin-1',
    adminUserId: 'admin-user-1',
  });
  assert(
    adminCapture.trace !== null && adminCapture.trace.schemaVersion === 'cc_inspector.1.0',
    'Admin Inspector trace must be captured when Global Logging is OFF and Admin Inspector Capture is ON'
  );

  // Verify wrong userId cannot read another admin's trace via getConsultationInspectorLog
  const wrongAdminRead = await getConsultationInspectorLog({
    conversationId: 'conv-admin-1',
    messageId: 'msg-admin-1',
    adminUserId: 'other-admin-999',
  });
  assert(
    wrongAdminRead.trace === null,
    'Ownership isolation check failed: different userId retrieved trace'
  );

  // Flip Admin Inspector Capture OFF and confirm Admin turn is NOT captured
  await savePlatformSetting('ai_config', {
    chatbot_pipeline_logging_enabled: false,
    admin_inspector_capture_enabled: false,
  });
  invalidateAllPlatformCaches();

  await recordChatbotPipelineLog({
    user_id: 'admin-user-1',
    conversation_id: 'conv-admin-off',
    message_id: 'msg-admin-off',
    isAdminActor: true,
    pillar: 'council',
    expert_slug: 'council_synthesis',
    action_taken: 'proceed_orchestrated',
    inspector_trace: orchestratedTrace,
    total_latency_ms: 300,
  });
  const afterOff = await getConsultationInspectorLog({
    conversationId: 'conv-admin-off',
    messageId: 'msg-admin-off',
    adminUserId: 'admin-user-1',
  });
  assert(
    afterOff.trace === null,
    'Admin Inspector trace should NOT be captured when admin_inspector_capture_enabled is false'
  );

  setSupabaseAdminOverrideForTest(null);
  invalidateAllPlatformCaches();
  console.log('✓ Test 7 passed: Strict global logging vs Admin Inspector isolation & ownership checks');

  console.log('=== ALL PHASE 02B CONSULTATION INSPECTOR CHECKS PASSED ===');
}

run().catch((err) => {
  setSupabaseAdminOverrideForTest(null);
  console.error(err);
  process.exit(1);
});
