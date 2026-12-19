/**
 * Adaptive CI — Phase 5 Comprehensive Offline Verification Script
 *
 * Strictly OFFLINE:
 * - Zero live OpenRouter calls (mocked `fetch` for Decisions + mock `OrchestrationLlmAdapter`)
 * - Zero live Supabase reads/writes (clearly labelled temporary in-memory test fixtures)
 * - Zero modifications to production prompts, playbooks, cartridges, or SQL migrations
 *
 * Run: npx tsx scripts/verifyAdaptiveCi.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  buildAdaptiveCiSystemPrompt,
  runAdaptiveCiVedicConsultation,
  type AdaptiveCiTestOverrides,
} from '../server/services/adaptiveCiConsultation';
import {
  classifyAdaptiveCiRouting,
  classifyStage1Intent,
} from '../server/services/intentRouter';
import {
  DEFAULT_ADAPTIVE_CI_CONFIG,
  DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES,
  type AdaptiveCiConfig,
  type ChatbotConfig,
} from '../server/services/platformSettings';
import type { OrchestrationLlmAdapter } from '../server/services/orchestration/types';

// Clearly labelled IN-MEMORY TEST FIXTURES (never persisted to any DB)
const TEST_MASTER_PROMPT = '[TEST_FIXTURE] Adaptive CI Master Prompt — analytical counsel.';
const TEST_GENERAL_CARTRIDGE =
  '[TEST_FIXTURE] Mandatory General Vedic Master Cartridge — always present verbatim.';
const TEST_SPECIALISTS: Record<string, string> = {
  aci_marriage: '[TEST_FIXTURE] Marriage Specialist Master Cartridge (D9, 7th house, Venus/Jupiter).',
  aci_career: '[TEST_FIXTURE] Career Specialist Master Cartridge (D10, 10th house, Saturn/Sun).',
  aci_wealth: '[TEST_FIXTURE] Wealth Specialist Master Cartridge (D2, 2nd/11th Dhana Yogas).',
  aci_relocation: '[TEST_FIXTURE] Relocation Specialist Master Cartridge (4th/9th/12th houses).',
  aci_family: '[TEST_FIXTURE] Family Specialist Master Cartridge (2nd/4th houses, Moon).',
};
const TEST_FORMAT_NO_JARGON =
  '[TEST_FIXTURE_FORMAT_NO_JARGON] Write in calm, plain everyday English with zero jargon.';
const TEST_FORMAT_TECHNICAL =
  '[TEST_FIXTURE_FORMAT_TECHNICAL] Present classical Sanskrit terms, house lords, and KP sub-lords.';

const TEST_MICRO_CI_MD =
  '[TEST_FIXTURE_MICRO_CI] Complete Natal Micro Sheet: Lagna=Vrishabha, D10 Sun=10H, D9 Venus=7H, Shadbala=VERIFIED_FULL_BLOCK.';
const TEST_TEMPORAL_CI_MD =
  '[TEST_FIXTURE_TEMPORAL_CI] Complete Temporal Sheet: Mahadasha=Jupiter (2022-2038), Antardasha=Saturn (2025-2027), Gochar=ACTIVE_FULL_BLOCK.';

function makeTestConfig(overrides?: Partial<AdaptiveCiConfig>): AdaptiveCiConfig {
  return {
    ...DEFAULT_ADAPTIVE_CI_CONFIG,
    master_prompt_slug: 'aci_master',
    general_cartridge_slug: 'aci_general',
    default_output_format_slug: 'aci_format_no_jargon',
    max_specialists: 2,
    jev_enabled: true,
    jev_timeout_ms: 2500,
    jev_model: 'typesafe/jev-1.14',
    prompt_budget_warn_chars: 48000,
    toggles: { ...DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES },
    cartridges: [
      {
        slug: 'aci_general',
        label: 'General Astrological Investigation',
        routingDescription: 'Mandatory universal cartridge.',
        mandatory: true,
        enabled: true,
        published: true,
        order: 1,
      },
      {
        slug: 'aci_marriage',
        label: 'Marriage & Relationships',
        routingDescription: 'Marriage timing, spouse traits, marital quality, partnership.',
        mandatory: false,
        enabled: true,
        published: true,
        order: 2,
      },
      {
        slug: 'aci_career',
        label: 'Career & Profession',
        routingDescription: 'Career path, job vs business, promotion, vocation.',
        mandatory: false,
        enabled: true,
        published: true,
        order: 3,
      },
      {
        slug: 'aci_wealth',
        label: 'Wealth & Finance',
        routingDescription: 'Income, savings, prosperity, assets, financial growth.',
        mandatory: false,
        enabled: true,
        published: true,
        order: 4,
      },
      {
        slug: 'aci_relocation',
        label: 'Relocation & Foreign Settlement',
        routingDescription: 'Moving abroad, foreign travel, visas, settlement.',
        mandatory: false,
        enabled: true,
        published: true,
        order: 5,
      },
      {
        slug: 'aci_family',
        label: 'Family & Home',
        routingDescription: 'Parents, siblings, home environment, family harmony.',
        mandatory: false,
        enabled: true,
        published: true,
        order: 6,
      },
      // Non-eligible specialists — MUST NEVER enter Jev's eligible catalogue
      {
        slug: 'aci_unpublished_draft',
        label: 'Unpublished Draft',
        routingDescription: 'Draft domain that must never route.',
        mandatory: false,
        enabled: true,
        published: false,
        order: 7,
      },
      {
        slug: 'aci_disabled_domain',
        label: 'Disabled Domain',
        routingDescription: 'Disabled domain that must never route.',
        mandatory: false,
        enabled: false,
        published: true,
        order: 8,
      },
      {
        slug: 'aci_empty_body',
        label: 'Empty Body Specialist',
        routingDescription: 'Enabled & published but empty body — must never route.',
        mandatory: false,
        enabled: true,
        published: true,
        order: 9,
      },
    ],
    ...overrides,
  };
}

function makeChatbotConfig(adaptiveConfig: AdaptiveCiConfig): ChatbotConfig {
  return {
    welcome_title: 'Test',
    welcome_subtitle: 'Test',
    general_ready_message: 'Ready',
    composer_placeholder: 'Ask',
    default_expert: 'vedic_astrologer',
    default_mode: 'general',
    default_output: 'detailed',
    default_language: 'English',
    default_tone: 'friendly',
    default_response_length: 'detailed',
    chat_numeric_font: 'dm_sans',
    expert_order: [],
    mode_order: [],
    language_order: [],
    features: {
      voice_input: false,
      listen_tts: false,
      whatsapp_share: false,
      attachments: false,
      quick_tools: false,
      followups: false,
      auto_intake: false,
      memory_summary: false,
    },
    conversational_rules: 'TEST_MODULAR_GUIDE_RULE: Keep paragraphs concise and warm.',
    vedic_execution_mode: 'adaptive_ci',
    adaptive_ci_config: adaptiveConfig,
  };
}

interface MockCallStats {
  jevCalls: number;
  jevPayloads: Array<Record<string, unknown>>;
  reasoningCalls: number;
  lastSystemPrompt: string;
}

function makeMockJevFetch(
  stats: MockCallStats,
  responder: (payload: Record<string, unknown>) => Response | Promise<Response>
): typeof fetch {
  return (async (_input: RequestInfo | URL, init?: RequestInit) => {
    stats.jevCalls += 1;
    const payload = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    stats.jevPayloads.push(payload);
    return responder(payload);
  }) as typeof fetch;
}

function decisionsJson(opts: {
  primary?: string;
  secondary?: string;
  tertiary?: string;
  intent?: string;
  fluency?: string;
  cost?: number;
  confidence?: number;
  extraDomains?: Record<string, boolean>;
}): Response {
  const answers: Record<string, unknown> = {
    primary_specialist: {
      choice: opts.primary ?? 'none',
      ...(opts.confidence !== undefined ? { confidence: opts.confidence } : {}),
    },
    secondary_specialist: {
      choice: opts.secondary ?? 'none',
    },
    ...(opts.tertiary !== undefined
      ? { tertiary_specialist: { choice: opts.tertiary } }
      : {}),
    intent: { choice: opts.intent ?? 'STRUCTURAL_EXPLORATORY' },
    fluency: { choice: opts.fluency ?? 'beginner' },
  };
  if (opts.extraDomains) {
    for (const [slug, val] of Object.entries(opts.extraDomains)) {
      answers[`domain_${slug}`] = { choice: val ? 'true' : 'false', confidence: 0.85 };
    }
  }
  return new Response(
    JSON.stringify({
      answers,
      usage: opts.cost !== undefined ? { cost: opts.cost } : {},
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}

function makeMockReasoningAdapter(stats: MockCallStats): OrchestrationLlmAdapter {
  const run = async (req: { system: string; messages?: Array<{ role: string; content: unknown }> }) => {
    stats.reasoningCalls += 1;
    stats.lastSystemPrompt = typeof req.system === 'string' ? req.system : '';
    return {
      text: 'This is a calm, grounded test synthesis based strictly on the verified test chart evidence.',
      tokensIn: 1200,
      tokensOut: 180,
      finishReason: 'stop',
    };
  };
  return {
    complete: run,
    stream: async (req) => {
      const res = await run(req);
      req.onChunk(res.text);
      return res;
    },
  };
}

function baseRunParams(opts: {
  userPrompt: string;
  adaptiveConfig: AdaptiveCiConfig;
  stats: MockCallStats;
  jevFetch: typeof fetch;
  historyMessages?: Array<{ role: 'user' | 'assistant'; content: string }>;
  guideOutputFormatSlug?: string | null;
  outputFormatText?: string;
  generalText?: string | null;
  specialists?: Record<string, string>;
  conversationalRulesText?: string | null;
  technicalDirective?: string | null;
}) {
  const overrides: AdaptiveCiTestOverrides = {
    adaptiveConfig: opts.adaptiveConfig,
    masterPromptText: TEST_MASTER_PROMPT,
    generalCartridgeText: opts.generalText === undefined ? TEST_GENERAL_CARTRIDGE : opts.generalText,
    outputFormatPromptText: opts.outputFormatText ?? TEST_FORMAT_NO_JARGON,
    specialistPromptsBySlug: opts.specialists ?? TEST_SPECIALISTS,
    jevFetchImpl: opts.jevFetch,
    jevApiKeyOverride: 'sk-test-offline-mock-key-000000',
    skipPromptCache: true,
  };
  return {
    userId: 'test-user-offline',
    conversationId: 'test-conv-offline',
    profile: {
      id: 'test-prof-offline',
      user_id: 'test-user-offline',
      name: 'Test Native',
      short_name: 'Native',
      birth_date: '1992-05-14',
      birth_time: '08:30',
      birth_city: 'Pune',
      birth_country: 'India',
      chart_json: { SHOULD_NEVER_BE_INJECTED: 'LEGACY_CHART_JSON_SENTINEL' },
      chart_text_context: 'LEGACY_TEXT_SENTINEL',
    } as any,
    chatbotConfig: makeChatbotConfig(opts.adaptiveConfig),
    guideOutputFormatSlug: opts.guideOutputFormatSlug ?? null,
    conversationalRulesText: opts.conversationalRulesText ?? null,
    expertSlug: 'vedic_astrologer',
    userPrompt: opts.userPrompt,
    finalUserText: opts.userPrompt,
    historyMessages: opts.historyMessages ?? [],
    technicalDirective: opts.technicalDirective ?? null,
    modeSlug: 'general',
    outputSlug: 'detailed',
    languageSlug: 'English',
    toneMode: 'friendly' as const,
    responseLength: 'detailed' as const,
    model: 'mock/test-reasoning-model',
    maxOutputTokens: 2048,
    chatStyle: 'structured' as const,
    captureInspector: true,
    calculateCredits: () => 2,
    consultationMarkdownOverride: {
      microMd: TEST_MICRO_CI_MD,
      temporalMd: TEST_TEMPORAL_CI_MD,
      mode: 'micro' as const,
      source: 'snapshot_044' as const,
      natalCacheIdentityHash: 'hash_test_044_natal',
      engineBundleVersion: 'ci_bundle_v2_test',
      bridgeStatus: 'ready',
    },
    llmAdapterOverride: makeMockReasoningAdapter(opts.stats),
    adaptiveCiOverrides: overrides,
    abortSignal: new AbortController().signal,
    onChunk: () => {},
  };
}

interface ScenarioOutcome {
  id: number;
  name: string;
  passed: boolean;
  detail: string;
}

const results: ScenarioOutcome[] = [];

async function runScenario(id: number, name: string, fn: () => Promise<string>) {
  try {
    const detail = await fn();
    results.push({ id, name, passed: true, detail });
    console.log(`PASS [${String(id).padStart(2, '0')}] ${name} — ${detail}`);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    results.push({ id, name, passed: false, detail });
    console.error(`FAIL [${String(id).padStart(2, '0')}] ${name} — ${detail}`);
  }
}

async function main() {
  console.log('=== Adaptive CI Phase 5 Offline Verification ===\n');

  // --- 12 Core Scenarios ---
  await runScenario(1, 'General chart investigation → General-only', async () => {
    const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
    const cfg = makeTestConfig();
    const res = await runAdaptiveCiVedicConsultation(
      baseRunParams({
        userPrompt: 'Give me an overall picture of my birth chart strengths and patterns.',
        adaptiveConfig: cfg,
        stats,
        jevFetch: makeMockJevFetch(stats, () => decisionsJson({ primary: 'none', secondary: 'none', intent: 'STRUCTURAL_EXPLORATORY', cost: 0.0001 })),
      })
    );
    assert.equal(stats.jevCalls, 1);
    assert.equal(stats.reasoningCalls, 1);
    assert.deepEqual(res.adaptiveCiDiagnostics.jevRouting.selectedSpecialistSlugs, []);
    assert.equal(res.adaptiveCiDiagnostics.ciEvidence.legacyChartEvidenceInjected, false);
    assert.ok(stats.lastSystemPrompt.includes(TEST_GENERAL_CARTRIDGE));
    assert.ok(stats.lastSystemPrompt.includes(TEST_MICRO_CI_MD));
    assert.ok(!stats.lastSystemPrompt.includes('LEGACY_CHART_JSON_SENTINEL'));
    return 'selected=[], primaryCalls=1, legacy=false';
  });

  await runScenario(2, 'Structural/technical question → Technical intent + full Micro CI', async () => {
    const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
    const cfg = makeTestConfig();
    const res = await runAdaptiveCiVedicConsultation(
      baseRunParams({
        userPrompt: 'Audit my Shadbala and Navamsa dispositor strength for the 10th lord.',
        adaptiveConfig: cfg,
        stats,
        jevFetch: makeMockJevFetch(stats, () => decisionsJson({ primary: 'none', intent: 'TECHNICAL_VERIFICATION', fluency: 'practitioner' })),
      })
    );
    assert.equal(res.adaptiveCiDiagnostics.jevRouting.intent, 'TECHNICAL_VERIFICATION');
    assert.equal(res.adaptiveCiDiagnostics.jevRouting.fluency, 'practitioner');
    assert.ok(stats.lastSystemPrompt.includes(TEST_MICRO_CI_MD));
    assert.equal(res.adaptiveCiDiagnostics.ciEvidence.natalChars, TEST_MICRO_CI_MD.length);
    return `intent=TECHNICAL_VERIFICATION, microChars=${TEST_MICRO_CI_MD.length}`;
  });

  await runScenario(3, 'Marriage prospects → General + Marriage + complete Micro CI', async () => {
    const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
    const res = await runAdaptiveCiVedicConsultation(
      baseRunParams({
        userPrompt: 'What does my chart indicate about marriage prospects and spouse nature?',
        adaptiveConfig: makeTestConfig(),
        stats,
        jevFetch: makeMockJevFetch(stats, () => decisionsJson({ primary: 'aci_marriage', intent: 'STRUCTURAL_EXPLORATORY' })),
      })
    );
    assert.deepEqual(res.adaptiveCiDiagnostics.jevRouting.selectedSpecialistSlugs, ['aci_marriage']);
    assert.ok(stats.lastSystemPrompt.includes(TEST_GENERAL_CARTRIDGE));
    assert.ok(stats.lastSystemPrompt.includes(TEST_SPECIALISTS.aci_marriage));
    assert.ok(stats.lastSystemPrompt.includes(TEST_MICRO_CI_MD));
    return 'selected=[aci_marriage], General+Micro verbatim';
  });

  await runScenario(4, 'Marriage timing → General + Marriage + Temporal intent + full Temporal CI', async () => {
    const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
    const res = await runAdaptiveCiVedicConsultation(
      baseRunParams({
        userPrompt: 'When is marriage most supported for me over the next few years?',
        adaptiveConfig: makeTestConfig(),
        stats,
        jevFetch: makeMockJevFetch(stats, () => decisionsJson({ primary: 'aci_marriage', intent: 'TEMPORAL_PREDICTIVE' })),
      })
    );
    assert.deepEqual(res.adaptiveCiDiagnostics.jevRouting.selectedSpecialistSlugs, ['aci_marriage']);
    assert.equal(res.adaptiveCiDiagnostics.jevRouting.intent, 'TEMPORAL_PREDICTIVE');
    assert.equal(res.adaptiveCiDiagnostics.ciEvidence.includesTemporal, true);
    assert.ok(stats.lastSystemPrompt.includes(TEST_TEMPORAL_CI_MD));
    assert.equal(res.adaptiveCiDiagnostics.ciEvidence.temporalChars, TEST_TEMPORAL_CI_MD.length);
    return `intent=TEMPORAL_PREDICTIVE, temporalChars=${TEST_TEMPORAL_CI_MD.length}`;
  });

  await runScenario(5, 'Career potential → General + Career', async () => {
    const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
    const res = await runAdaptiveCiVedicConsultation(
      baseRunParams({
        userPrompt: 'What kind of career path suits my long-term growth?',
        adaptiveConfig: makeTestConfig(),
        stats,
        jevFetch: makeMockJevFetch(stats, () => decisionsJson({ primary: 'aci_career', intent: 'STRUCTURAL_EXPLORATORY' })),
      })
    );
    assert.deepEqual(res.adaptiveCiDiagnostics.jevRouting.selectedSpecialistSlugs, ['aci_career']);
    assert.ok(stats.lastSystemPrompt.includes(TEST_GENERAL_CARTRIDGE));
    assert.ok(stats.lastSystemPrompt.includes(TEST_SPECIALISTS.aci_career));
    return 'selected=[aci_career]';
  });

  await runScenario(6, 'Employment vs business + legacy fallback regex hits CAR_02 (NOT MAR_21)', async () => {
    const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
    const res = await runAdaptiveCiVedicConsultation(
      baseRunParams({
        userPrompt: 'Compare job vs business for me',
        adaptiveConfig: makeTestConfig(),
        stats,
        jevFetch: makeMockJevFetch(stats, () => decisionsJson({ primary: 'aci_career', intent: 'COMPARATIVE_DECISION' })),
      })
    );
    assert.deepEqual(res.adaptiveCiDiagnostics.jevRouting.selectedSpecialistSlugs, ['aci_career']);
    assert.equal(res.adaptiveCiDiagnostics.jevRouting.intent, 'COMPARATIVE_DECISION');
    // Verify legacy deterministic heuristic hits CAR_02, NOT MAR_21
    const legacy = await classifyStage1Intent({ userPrompt: 'Compare job vs business for me' });
    assert.equal(legacy.playbook_id, 'CAR_02', `Expected CAR_02, got ${legacy.playbook_id}`);
    assert.notEqual(legacy.playbook_id, 'MAR_21');
    return `adaptive=[aci_career], intent=COMPARATIVE_DECISION, legacyPlaybook=${legacy.playbook_id}`;
  });

  await runScenario(7, 'Wealth & career interaction → General + Career + Wealth', async () => {
    const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
    const res = await runAdaptiveCiVedicConsultation(
      baseRunParams({
        userPrompt: 'How do my career path and wealth accumulation interact?',
        adaptiveConfig: makeTestConfig(),
        stats,
        jevFetch: makeMockJevFetch(stats, () => decisionsJson({ primary: 'aci_career', secondary: 'aci_wealth', intent: 'EXPLANATORY_DIAGNOSTIC' })),
      })
    );
    assert.deepEqual(res.adaptiveCiDiagnostics.jevRouting.selectedSpecialistSlugs, ['aci_career', 'aci_wealth']);
    assert.deepEqual(res.adaptiveCiDiagnostics.jevRouting.excludedByLimitSlugs, []);
    assert.ok(stats.lastSystemPrompt.includes(TEST_SPECIALISTS.aci_career));
    assert.ok(stats.lastSystemPrompt.includes(TEST_SPECIALISTS.aci_wealth));
    return 'selected=[aci_career, aci_wealth], excluded=[]';
  });

  await runScenario(8, '3 domains (Relocation + career + family) → capped at max_specialists=2, 3rd excluded', async () => {
    const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
    const res = await runAdaptiveCiVedicConsultation(
      baseRunParams({
        userPrompt: 'If I relocate abroad for my career, how will it affect my family harmony?',
        adaptiveConfig: makeTestConfig({ max_specialists: 2 }),
        stats,
        jevFetch: makeMockJevFetch(stats, (payload) => {
          const qs = payload.questions as Record<string, unknown>;
          assert.ok(qs && 'tertiary_specialist' in qs, 'Expected tertiary_specialist choice when max_specialists=2 & eligible>=3');
          return decisionsJson({
            primary: 'aci_relocation',
            secondary: 'aci_career',
            tertiary: 'aci_family',
            intent: 'COMPARATIVE_DECISION',
          });
        }),
      })
    );
    assert.deepEqual(res.adaptiveCiDiagnostics.jevRouting.selectedSpecialistSlugs, ['aci_relocation', 'aci_career']);
    assert.deepEqual(res.adaptiveCiDiagnostics.jevRouting.excludedByLimitSlugs, ['aci_family']);
    assert.ok(!stats.lastSystemPrompt.includes(TEST_SPECIALISTS.aci_family));
    return 'selected=[aci_relocation, aci_career], excluded=[aci_family]';
  });

  await runScenario(9, 'Ambiguous follow-up receives conversation context in Jev input', async () => {
    const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
    const res = await runAdaptiveCiVedicConsultation(
      baseRunParams({
        userPrompt: 'Why has it taken so long?',
        historyMessages: [
          { role: 'user', content: 'When will I get married?' },
          { role: 'assistant', content: 'Your 7th house and Saturn transit suggest a deliberate marriage timeline.' },
        ],
        adaptiveConfig: makeTestConfig(),
        stats,
        jevFetch: makeMockJevFetch(stats, () => decisionsJson({ primary: 'aci_marriage', intent: 'EXPLANATORY_DIAGNOSTIC' })),
      })
    );
    const state = stats.jevPayloads[0]?.state as Record<string, unknown> | undefined;
    assert.ok(state && typeof state.recent_conversation === 'string' && state.recent_conversation.includes('married'));
    assert.equal(res.adaptiveCiDiagnostics.jevRouting.historyTurnsCount, 2);
    assert.deepEqual(res.adaptiveCiDiagnostics.jevRouting.selectedSpecialistSlugs, ['aci_marriage']);
    return 'historyTurnsCount=2, recent_conversation passed to Jev';
  });

  await runScenario(10, 'Bare greeting ("Namaste") → bypasses Jev, General-only', async () => {
    const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
    const res = await runAdaptiveCiVedicConsultation(
      baseRunParams({
        userPrompt: 'Namaste',
        adaptiveConfig: makeTestConfig(),
        stats,
        jevFetch: makeMockJevFetch(stats, () => {
          throw new Error('Jev must NOT be called for bare greetings!');
        }),
      })
    );
    assert.equal(stats.jevCalls, 0);
    assert.equal(res.adaptiveCiDiagnostics.jevRouting.source, 'greeting_bypass');
    assert.equal(res.adaptiveCiDiagnostics.jevRouting.jevAttempted, false);
    assert.deepEqual(res.adaptiveCiDiagnostics.jevRouting.selectedSpecialistSlugs, []);
    return 'source=greeting_bypass, jevCalls=0, General-only';
  });

  await runScenario(11, 'Jev timeout / HTTP 500 / invalid JSON → General-only, 0 secondary LLM calls', async () => {
    const cases: Array<{ label: string; fn: typeof fetch; expectSource: string }> = [
      {
        label: 'HTTP 500',
        fn: makeMockJevFetch({ jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' }, () =>
          new Response('Internal Error', { status: 500 })
        ),
        expectSource: 'fallback_error',
      },
      {
        label: 'Invalid JSON',
        fn: makeMockJevFetch({ jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' }, () =>
          new Response('{broken-json', { status: 200 })
        ),
        expectSource: 'fallback_invalid_response',
      },
      {
        label: 'Timeout',
        fn: (async (_u, init) => {
          return new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(new Error('AbortError: timed out')));
          });
        }) as typeof fetch,
        expectSource: 'fallback_timeout',
      },
    ];
    const details: string[] = [];
    for (const c of cases) {
      const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
      const res = await runAdaptiveCiVedicConsultation(
        baseRunParams({
          userPrompt: 'Tell me about my marriage prospects.',
          adaptiveConfig: makeTestConfig({ jev_timeout_ms: 500 }),
          stats,
          jevFetch: c.fn,
        })
      );
      assert.equal(res.adaptiveCiDiagnostics.jevRouting.source, c.expectSource);
      assert.equal(res.adaptiveCiDiagnostics.jevRouting.fallbackUsed, true);
      assert.ok(Boolean(res.adaptiveCiDiagnostics.jevRouting.fallbackReason));
      assert.deepEqual(res.adaptiveCiDiagnostics.jevRouting.selectedSpecialistSlugs, []);
      assert.equal(stats.reasoningCalls, 1, 'No second classifier LLM call permitted!');
      details.push(`${c.label}=${c.expectSource}`);
    }
    return details.join(', ');
  });

  await runScenario(12, 'Missing mandatory general_cartridge → blocked, 0 model calls', async () => {
    const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
    const res = await runAdaptiveCiVedicConsultation(
      baseRunParams({
        userPrompt: 'How is my career?',
        generalText: '   ',
        adaptiveConfig: makeTestConfig(),
        stats,
        jevFetch: makeMockJevFetch(stats, () => {
          throw new Error('Jev must NOT run when blocked!');
        }),
      })
    );
    assert.equal(res.adaptiveCiDiagnostics.readiness.ready, false);
    assert.ok(Boolean(res.adaptiveCiDiagnostics.readiness.blockedReason));
    assert.equal(stats.jevCalls, 0);
    assert.equal(stats.reasoningCalls, 0);
    assert.equal(res.creditsCharged, 0);
    return `ready=false, jevCalls=0, reasoningCalls=0, credits=0`;
  });

  // --- Architectural Invariants ---
  await runScenario(13, 'Invariant: Unpublished / disabled / empty specialists excluded from Jev catalogue', async () => {
    const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
    const specialistsOnlyNonEmpty = { ...TEST_SPECIALISTS };
    const routing = await classifyAdaptiveCiRouting({
      userPrompt: 'Check my future across areas.',
      cartridges: makeTestConfig().cartridges.map((c) => ({
        ...c,
        charCount: c.slug === 'aci_empty_body' ? 0 : (specialistsOnlyNonEmpty[c.slug]?.length ?? 50),
      })),
      maxSpecialists: 2,
      jevEnabled: true,
      timeoutMs: 1000,
      model: 'typesafe/jev-1.14',
      apiKeyOverride: 'sk-test-offline-mock-key-000000',
      fetchImpl: makeMockJevFetch(stats, () => decisionsJson({ primary: 'none' })),
    });
    assert.ok(!routing.eligibleSlugs.includes('aci_general'), 'Mandatory general must never be selectable specialist');
    assert.ok(!routing.eligibleSlugs.includes('aci_unpublished_draft'));
    assert.ok(!routing.eligibleSlugs.includes('aci_disabled_domain'));
    assert.ok(!routing.eligibleSlugs.includes('aci_empty_body'));
    assert.deepEqual(routing.eligibleSlugs, ['aci_marriage', 'aci_career', 'aci_wealth', 'aci_relocation', 'aci_family']);
    return `eligible=${routing.eligibleSlugs.length} (draft/disabled/empty/mandatory excluded)`;
  });

  await runScenario(14, 'Invariant: Optional toggles flip ON/OFF deterministically in prompt manifest', async () => {
    const togglePairs: Array<{ key: keyof AdaptiveCiConfig['toggles']; componentKey: string }> = [
      { key: 'enable_core_constitution_addon', componentKey: 'aci_core_constitution_addon' },
      { key: 'enable_tier1_laws', componentKey: 'aci_tier1_laws' },
      { key: 'enable_anti_cliche_rules', componentKey: 'aci_anti_cliche_rules' },
      { key: 'enable_modular_rules', componentKey: 'aci_modular_guide_rules' },
      { key: 'enable_intent_contracts', componentKey: 'aci_intent_contract' },
      { key: 'enable_fluency_instructions', componentKey: 'aci_fluency_instructions' },
      { key: 'enable_legacy_format_contracts', componentKey: 'aci_legacy_format_contracts' },
      { key: 'enable_turn_modifier', componentKey: 'aci_turn_verification_modifier' },
    ];
    const mkPrompt = (slug: string, body: string) => ({
      status: 'found' as const,
      slug,
      category: 'master_prompts',
      displayName: slug,
      version: 1,
      updatedAt: null,
      modelId: null,
      promptBody: body,
      charCount: body.length,
      contentHash: 'abc123',
      source: 'override' as const,
      errorMessage: null,
    });
    const buildWith = (toggles: AdaptiveCiConfig['toggles']) =>
      buildAdaptiveCiSystemPrompt({
        adaptiveConfig: makeTestConfig({ toggles }),
        masterPrompt: mkPrompt('aci_master', TEST_MASTER_PROMPT),
        generalCartridge: mkPrompt('aci_general', TEST_GENERAL_CARTRIDGE),
        specialistCartridges: [mkPrompt('aci_career', TEST_SPECIALISTS.aci_career)],
        outputFormatPrompt: mkPrompt('aci_format_no_jargon', TEST_FORMAT_NO_JARGON),
        outputFormatSource: 'global_default',
        natalMarkdown: TEST_MICRO_CI_MD,
        temporalMarkdown: TEST_TEMPORAL_CI_MD,
        natalBundleHash: 'hash_abc',
        natalBundleVersion: 'v2',
        targetDateIso: '2026-12-19',
        profile: { id: 'p1', user_id: 'u1', name: 'Test', short_name: 'T' } as any,
        languageSlug: 'English',
        toneMode: 'friendly',
        responseLength: 'detailed',
        outputSlug: 'detailed',
        effectiveFluency: 'beginner',
        legacyIntent: 'SOFT_HORIZON',
        turnCount: 1,
        conversationalRulesText: 'TEST_MODULAR_GUIDE_RULE: Be warm and concise.',
        technicalDirective: 'Audit 10th house.',
      });

    const allOff = buildWith({ ...DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES });
    for (const pair of togglePairs) {
      assert.ok(!allOff.components.some((c) => c.key === pair.componentKey), `${pair.componentKey} should be OFF by default`);
      const on = buildWith({ ...DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES, [pair.key]: true });
      assert.ok(on.components.some((c) => c.key === pair.componentKey), `${pair.componentKey} should appear when ${pair.key}=true`);
      const backOff = buildWith({ ...DEFAULT_ADAPTIVE_CI_MODULE_TOGGLES, [pair.key]: false });
      assert.ok(!backOff.components.some((c) => c.key === pair.componentKey), `${pair.componentKey} should disappear when ${pair.key}=false`);
    }
    return `${togglePairs.length} toggles verified OFF → ON → OFF`;
  });

  await runScenario(15, 'Invariant: Different per-guide Output Formats change ONLY presentation block', async () => {
    const mkPrompt = (slug: string, body: string) => ({
      status: 'found' as const,
      slug,
      category: 'master_prompts',
      displayName: slug,
      version: 1,
      updatedAt: null,
      modelId: null,
      promptBody: body,
      charCount: body.length,
      contentHash: 'fmt_hash',
      source: 'override' as const,
      errorMessage: null,
    });
    const build = (slug: string, body: string) =>
      buildAdaptiveCiSystemPrompt({
        adaptiveConfig: makeTestConfig(),
        masterPrompt: mkPrompt('aci_master', TEST_MASTER_PROMPT),
        generalCartridge: mkPrompt('aci_general', TEST_GENERAL_CARTRIDGE),
        specialistCartridges: [mkPrompt('aci_marriage', TEST_SPECIALISTS.aci_marriage)],
        outputFormatPrompt: mkPrompt(slug, body),
        outputFormatSource: 'guide_override',
        natalMarkdown: TEST_MICRO_CI_MD,
        temporalMarkdown: TEST_TEMPORAL_CI_MD,
        natalBundleHash: 'hash_abc',
        natalBundleVersion: 'v2',
        targetDateIso: '2026-12-19',
        profile: { id: 'p1', user_id: 'u1', name: 'Test', short_name: 'T' } as any,
        languageSlug: 'English',
        toneMode: 'friendly',
        responseLength: 'detailed',
        outputSlug: 'detailed',
        effectiveFluency: 'beginner',
        legacyIntent: 'SOFT_HORIZON',
        turnCount: 1,
      });

    const a = build('aci_format_no_jargon', TEST_FORMAT_NO_JARGON);
    const b = build('aci_format_technical', TEST_FORMAT_TECHNICAL);
    const nonFmtA = a.components.filter((c) => c.key !== 'aci_output_format');
    const nonFmtB = b.components.filter((c) => c.key !== 'aci_output_format');
    assert.deepEqual(nonFmtA, nonFmtB);
    assert.ok(a.systemPrompt.includes(TEST_FORMAT_NO_JARGON) && !a.systemPrompt.includes(TEST_FORMAT_TECHNICAL));
    assert.ok(b.systemPrompt.includes(TEST_FORMAT_TECHNICAL) && !b.systemPrompt.includes(TEST_FORMAT_NO_JARGON));
    return 'Analytical blocks byte-identical; only presentation block differs';
  });

  await runScenario(16, 'Invariant: promptBudgetWarning fires without truncating any cartridge or CI block', async () => {
    const bigCareer = '[BIG_CAREER] ' + 'X'.repeat(9000);
    const stats: MockCallStats = { jevCalls: 0, jevPayloads: [], reasoningCalls: 0, lastSystemPrompt: '' };
    const res = await runAdaptiveCiVedicConsultation(
      baseRunParams({
        userPrompt: 'Career guidance please.',
        adaptiveConfig: makeTestConfig({ prompt_budget_warn_chars: 8000 }),
        specialists: { ...TEST_SPECIALISTS, aci_career: bigCareer },
        stats,
        jevFetch: makeMockJevFetch(stats, () => decisionsJson({ primary: 'aci_career' })),
      })
    );
    assert.equal(res.adaptiveCiDiagnostics.promptAssembly.promptBudgetWarning, true);
    assert.equal(res.adaptiveCiDiagnostics.promptAssembly.anySilentTruncation, false);
    assert.ok(stats.lastSystemPrompt.includes(bigCareer), 'Specialist cartridge must NOT be truncated!');
    assert.ok(stats.lastSystemPrompt.includes(TEST_MICRO_CI_MD), 'Micro CI must NOT be truncated!');
    return `budgetWarning=true, anySilentTruncation=false, totalChars=${res.adaptiveCiDiagnostics.promptAssembly.totalChars}`;
  });

  await runScenario(17, 'Invariant: Duplicate prompt slugs are never injected twice', async () => {
    const mkPrompt = (slug: string, body: string) => ({
      status: 'found' as const,
      slug,
      category: 'master_prompts',
      displayName: slug,
      version: 1,
      updatedAt: null,
      modelId: null,
      promptBody: body,
      charCount: body.length,
      contentHash: 'dup_hash',
      source: 'override' as const,
      errorMessage: null,
    });
    const built = buildAdaptiveCiSystemPrompt({
      adaptiveConfig: makeTestConfig(),
      masterPrompt: mkPrompt('aci_master', TEST_MASTER_PROMPT),
      generalCartridge: mkPrompt('aci_general', TEST_GENERAL_CARTRIDGE),
      specialistCartridges: [
        mkPrompt('aci_general', 'DUPLICATE_GENERAL_ATTEMPT'),
        mkPrompt('aci_career', TEST_SPECIALISTS.aci_career),
        mkPrompt('aci_career', 'DUPLICATE_CAREER_ATTEMPT'),
      ],
      outputFormatPrompt: mkPrompt('aci_format_no_jargon', TEST_FORMAT_NO_JARGON),
      outputFormatSource: 'global_default',
      natalMarkdown: TEST_MICRO_CI_MD,
      temporalMarkdown: TEST_TEMPORAL_CI_MD,
      natalBundleHash: 'h',
      natalBundleVersion: 'v2',
      targetDateIso: '2026-12-19',
      profile: { id: 'p1', user_id: 'u1', name: 'Test', short_name: 'T' } as any,
      languageSlug: 'English',
      toneMode: 'friendly',
      responseLength: 'detailed',
      outputSlug: 'detailed',
      effectiveFluency: 'beginner',
      legacyIntent: 'SOFT_HORIZON',
      turnCount: 1,
    });
    assert.ok(!built.systemPrompt.includes('DUPLICATE_GENERAL_ATTEMPT'));
    assert.ok(!built.systemPrompt.includes('DUPLICATE_CAREER_ATTEMPT'));
    assert.equal(built.duplicateWarnings.length, 2);
    return `duplicateWarnings=${built.duplicateWarnings.length}, duplicates blocked`;
  });

  await runScenario(18, 'Regression sanity: direct_ci & legacy_o01_o12 intact + 0 node:* imports in adaptiveCiConsultation', async () => {
    const orchSrc = fs.readFileSync('server/services/geminiOrchestrator.ts', 'utf8');
    assert.ok(orchSrc.includes("effectiveVedicExecutionMode === 'direct_ci'"), 'direct_ci branch missing');
    assert.ok(orchSrc.includes("effectiveVedicExecutionMode === 'adaptive_ci'"), 'adaptive_ci branch missing');
    assert.ok(orchSrc.includes("'legacy_o01_o12'"), 'legacy_o01_o12 default missing');
    const aciSrc = fs.readFileSync('server/services/adaptiveCiConsultation.ts', 'utf8');
    assert.equal((aciSrc.match(/from\s+['"]node:[^'"]+['"]/g) || []).length, 0, 'node:* import forbidden');
    const inspSrc = fs.readFileSync('components/admin/ConsultationInspectorView.tsx', 'utf8');
    assert.ok(inspSrc.includes('trace.directCiDiagnostics'), 'direct_ci Inspector view missing');
    assert.ok(inspSrc.includes('trace.adaptiveCiDiagnostics'), 'adaptive_ci Inspector view missing');
    return 'direct_ci + legacy_o01_o12 + web-purity verified';
  });

  const failed = results.filter((r) => !r.passed);
  console.log(`\n=== SUMMARY: ${results.length - failed.length}/${results.length} PASSED ===`);
  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal verification error:', err);
  process.exit(1);
});
