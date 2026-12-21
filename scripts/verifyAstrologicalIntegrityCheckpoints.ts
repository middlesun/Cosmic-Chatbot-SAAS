/**
 * Offline Regression & Performance Verification — Checkpoints A, B, C, D
 *
 * ZERO live LLM calls, ZERO live DB mutations, ZERO network requests.
 * Run:
 *   npx tsx scripts/verifyAstrologicalIntegrityCheckpoints.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import type { CompiledChartData } from '../server/services/chartCompiler';
import { getNaturalSignRelationship, type PlanetPosition } from '../server/services/jyotishMath';
import {
  computeDirectedForwardAspectProximity,
  getParashariWholeSignAspect,
} from '../server/services/analyticalKernel/r06TemporalRegistry';
import {
  buildSharedMultiInstantForwardEphemerisStub,
  extractForwardTransitMilestones,
} from '../server/services/analyticalKernel/transitEphemerisSeries';
import {
  buildDeterministicTransitSnapshotForDate,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type SavedProfileBridgeInput,
} from '../server/services/chartIntelligence';
import { buildTemporalDedupDocument } from '../server/services/chartIntelligence/dedupBuilder';
import { renderTemporalHybridMarkdown } from '../server/services/chartIntelligence/markdownRenderer';
import { TEMPORAL_MD_ASTRO_EPOCH } from '../server/services/chartIntelligenceSnapshotStore';
import {
  DEFAULT_ADAPTIVE_CI_CONFIG,
  sanitizeAdaptiveCiConfig,
  type ChatbotConfig,
} from '../server/services/platformSettings';
import { runAdaptiveCiVedicConsultation } from '../server/services/adaptiveCiConsultation';
import { sha256HexWeb } from '../server/services/directCiConsultation';
import { prepareInspectorTraceForExport } from '../lib/consultationInspectorTypes';
import type { OrchestrationLlmAdapter, OrchestrationLlmStreamInput } from '../server/services/orchestration/types';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

function approxTokens(chars: number): number {
  return Math.ceil(chars / 4);
}

async function run() {
  const results: string[] = [];

  // =========================================================================
  // 1. CHECKPOINT A — Directed Parashari Whole-Sign Aspects & Orb Separation
  // =========================================================================
  // Sign indices: Ari=0, Tau=1, Gem=2, Can=3, Leo=4, Vir=5, Lib=6, Sco=7, Sag=8, Cap=9, Aqu=10, Pis=11
  assert(
    !getParashariWholeSignAspect('Mars', 4, 1).isParashariAspect,
    'Mars in Leo must NOT cast Parashari drishti onto Taurus (10th offset)'
  );
  assert(
    getParashariWholeSignAspect('Mars', 4, 7).isParashariAspect &&
      getParashariWholeSignAspect('Mars', 4, 7).wholeSignHouseOffset === 4,
    'Mars in Leo must cast 4th special drishti onto Scorpio'
  );
  assert(
    getParashariWholeSignAspect('Mars', 4, 11).isParashariAspect &&
      getParashariWholeSignAspect('Mars', 4, 11).wholeSignHouseOffset === 8,
    'Mars in Leo must cast 8th special drishti onto Pisces'
  );
  assert(
    getParashariWholeSignAspect('Saturn', 11, 1).isParashariAspect &&
      getParashariWholeSignAspect('Saturn', 11, 1).wholeSignHouseOffset === 3,
    'Saturn in Pisces must cast 3rd special drishti onto Taurus'
  );
  assert(
    getParashariWholeSignAspect('Saturn', 11, 8).isParashariAspect &&
      getParashariWholeSignAspect('Saturn', 11, 8).wholeSignHouseOffset === 10,
    'Saturn in Pisces must cast 10th special drishti onto Sagittarius'
  );
  assert(
    getParashariWholeSignAspect('Jupiter', 4, 8).isParashariAspect &&
      getParashariWholeSignAspect('Jupiter', 4, 8).wholeSignHouseOffset === 5,
    'Jupiter in Leo must cast 5th special drishti onto Sagittarius'
  );
  assert(
    getParashariWholeSignAspect('Jupiter', 4, 0).isParashariAspect &&
      getParashariWholeSignAspect('Jupiter', 4, 0).wholeSignHouseOffset === 9,
    'Jupiter in Leo must cast 9th special drishti onto Aries'
  );
  assert(
    getParashariWholeSignAspect('Sun', 4, 10).isParashariAspect &&
      getParashariWholeSignAspect('Sun', 4, 10).wholeSignHouseOffset === 7,
    'Universal 7th drishti Sun Leo→Aquarius'
  );
  assert(
    !getParashariWholeSignAspect('Sun', 4, 8).isParashariAspect,
    'Sun must NOT cast 5th special drishti'
  );

  // Directed forward arc check: Mars 1° Leo (121°) → Taurus 2° (32°) is forward 271° (NOT 89°!)
  const wrongReverse = computeDirectedForwardAspectProximity(121, 32, 90, 5);
  assert(
    !wrongReverse.withinOrb && Math.abs(wrongReverse.directedForwardArcDeg - 271) < 1e-6,
    `Directed forward arc Mars 121°→32° must be 271° (got ${wrongReverse.directedForwardArcDeg})`
  );
  // Cross-sign orb separation: Saturn 29° Aries (29°) → 1° Taurus (31°), conjunction 0° orb 5°
  const crossSignOrb = computeDirectedForwardAspectProximity(29, 31, 0, 5);
  const crossSignWhole = getParashariWholeSignAspect('Saturn', 0, 1);
  assert(
    !crossSignWhole.isParashariAspect &&
      crossSignWhole.aspectKind !== 'parashari_conjunction' &&
      crossSignOrb.withinOrb,
    'Cross-sign 2° conjunction must have wholeSign=false and degreeOrb=true separately'
  );
  results.push('PASS [A1] Directed Parashari Graha Drishti & cross-sign orb separation');

  // =========================================================================
  // 2. CHECKPOINT A — Natural Maitri (Naisargika) & Sign Dignity Isolation
  // =========================================================================
  const jupLeo = getNaturalSignRelationship('Jupiter', 4);
  assert(
    jupLeo.naturalMaitri === 'Friend' &&
      jupLeo.framework === 'naisargika_maitri' &&
      !/adhi/i.test(jupLeo.displayLabel),
    `Jupiter in Leo must be Natural Friend (Naisargika), NEVER Adhi Mitra (got ${JSON.stringify(jupLeo)})`
  );
  const venLib = getNaturalSignRelationship('Venus', 6);
  assert(
    venLib.signDignity === 'Own Sign' && venLib.framework === 'sign_dignity',
    `Venus in Libra must be Own Sign via sign_dignity (got ${JSON.stringify(venLib)})`
  );
  const sunAri = getNaturalSignRelationship('Sun', 0);
  assert(sunAri.signDignity === 'Exalted', `Sun in Aries must be Exalted (got ${sunAri.signDignity})`);
  const marCan = getNaturalSignRelationship('Mars', 3);
  assert(marCan.signDignity === 'Debilitated', `Mars in Cancer must be Debilitated (got ${marCan.signDignity})`);
  const rahLeo = getNaturalSignRelationship('Rahu', 4);
  assert(
    rahLeo.framework === 'node_excluded' && rahLeo.naturalMaitri === null,
    `Rahu must be node_excluded (got ${JSON.stringify(rahLeo)})`
  );
  const ketSco = getNaturalSignRelationship('Ketu', 7);
  assert(
    ketSco.framework === 'node_excluded' && ketSco.naturalMaitri === null,
    `Ketu must be node_excluded (got ${JSON.stringify(ketSco)})`
  );
  results.push('PASS [A2] Natural Maitri (Naisargika only) & Sign Dignity isolation (no Adhi Mitra, nodes excluded)');

  // =========================================================================
  // 3. CHECKPOINT B — Epoch Bump Check
  // =========================================================================
  assert(
    TEMPORAL_MD_ASTRO_EPOCH === 'v3',
    `TEMPORAL_MD_ASTRO_EPOCH must be 'v3' (got '${TEMPORAL_MD_ASTRO_EPOCH}')`
  );
  results.push(`PASS [B1] TEMPORAL_MD_ASTRO_EPOCH bumped to '${TEMPORAL_MD_ASTRO_EPOCH}'`);

  // =========================================================================
  // 4. CHECKPOINT C — Stations vs Sign Ingresses Separation (Real Shared Forward Series)
  // =========================================================================
  const realMilestones = extractForwardTransitMilestones('2026-12-20', 'mean');
  assert(
    realMilestones.sampleCount >= 90,
    `Expected >=90 multi-instant forward samples (got ${realMilestones.sampleCount})`
  );
  assert(
    realMilestones.stations.length > 0 &&
      realMilestones.stations.every((s) => s.stationType === 'SRx' || s.stationType === 'SDir'),
    'All station entries must be genuine SRx or SDir velocity reversals'
  );
  assert(
    realMilestones.ingresses.length > 0 &&
      realMilestones.ingresses.every((ig) => ig.direction === 'forward' || ig.direction === 'backward'),
    'All ingress entries must be forward or backward sign boundary crossings'
  );
  assert(
    realMilestones.ingresses.every((ig) => !('stationType' in ig)) &&
      realMilestones.stations.every((s) => !('toSign' in s)),
    'Stations and sign ingresses must remain strictly structurally separated'
  );
  assert(
    /approximat/i.test(realMilestones.precisionDisclosure),
    'Forward milestones must include approximate astronomical precision disclosure'
  );
  results.push(
    `PASS [C1] Shared forward milestones strictly separate stations (${realMilestones.stations.length}) from ingresses (${realMilestones.ingresses.length}) across ${realMilestones.sampleCount} samples`
  );

  // =========================================================================
  // 5. FULL CHRIS4 PIPELINE: Checkpoints A, B, C + Safeguard 2 Benchmarks
  // =========================================================================
  const fixturePath = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  const chartJson = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as CompiledChartData;
  const targetDateIso = '2026-12-20';
  const bridgeInput: SavedProfileBridgeInput = {
    id: '00000000-0000-4000-8000-000000000004',
    name: chartJson.meta?.name || 'Chris 4',
    short_name: 'Chris4',
    is_default: true,
    birth_date: chartJson.meta?.birthDate || '1985-12-25',
    birth_time: chartJson.meta?.birthTime || '04:33:00',
    birth_city: 'Bardhaman',
    birth_state: 'West Bengal',
    birth_country: 'India',
    latitude: chartJson.meta?.location?.latitude ?? 23.25572,
    longitude: chartJson.meta?.location?.longitude ?? 87.85691,
    timezone_offset: chartJson.meta?.location?.timezoneOffset ?? 5.5,
    is_activated: true,
    updated_at: '2026-12-07T00:00:00.000Z',
    chart_json: chartJson,
  };

  // Cold vs Warm shared ephemeris cache benchmark (use '2026-12-21' for uncached cold sample)
  const tColdStart = performance.now();
  const coldStub = buildSharedMultiInstantForwardEphemerisStub('2026-12-21', {
    nodeConvention: 'mean',
  });
  const coldStubMs = performance.now() - tColdStart;

  const tWarmStart = performance.now();
  const warmStub = buildSharedMultiInstantForwardEphemerisStub('2026-12-21', {
    nodeConvention: 'mean',
  });
  const warmStubMs = performance.now() - tWarmStart;
  assert(
    warmStub.instants.length === coldStub.instants.length,
    'Warm cached forward stub must match cold stub sample count'
  );

  // Run natal + temporal + dedup + micro/full Markdown
  const tNatalStart = performance.now();
  const natalBundle = runChartIntelligenceNatalPipeline(bridgeInput);
  const natalMs = performance.now() - tNatalStart;

  const todayTransit = buildDeterministicTransitSnapshotForDate(targetDateIso);
  const tTempStart = performance.now();
  const engine = runChartIntelligenceTemporalStage(natalBundle, {
    targetDateIso,
    transitSnapshot: todayTransit,
  });
  const temporalMs = performance.now() - tTempStart;

  const tDedupStart = performance.now();
  const dedup = buildTemporalDedupDocument(engine, { natalBundle });
  const dedupMs = performance.now() - tDedupStart;

  const tMicroStart = performance.now();
  const microRes = renderTemporalHybridMarkdown(dedup, { mode: 'micro', profileLabel: 'Chris4' });
  const microMd = microRes.markdown;
  const microMs = performance.now() - tMicroStart;

  const tFullStart = performance.now();
  const fullRes = renderTemporalHybridMarkdown(dedup, { mode: 'full', profileLabel: 'Chris4' });
  const fullMd = fullRes.markdown;
  const fullMs = performance.now() - tFullStart;

  // Verify ZERO western_geometric / TNI04 leakage in T03, K09, Micro, Full
  const t03Contacts = engine.t03?.contacts ?? [];
  const k09Interactions = engine.k09?.transitInteractions ?? [];
  const t03Western = t03Contacts.filter(
    (c) => c.aspectDoctrine === 'western_geometric' || /TNI04/.test(String(c.interactionCode || ''))
  );
  const k09Western = k09Interactions.filter(
    (c) => c.aspectDoctrine === 'western_geometric' || /TNI04/.test(String(c.interactionTypeId || ''))
  );
  assert(t03Western.length === 0, `T03 must have 0 western_geometric/TNI04 rows (found ${t03Western.length})`);
  assert(k09Western.length === 0, `K09 must have 0 western_geometric/TNI04 rows (found ${k09Western.length})`);
  assert(!/TNI04|western_geometric/i.test(microMd), 'Micro Markdown must contain ZERO TNI04/western_geometric rows');
  assert(!/TNI04|western_geometric/i.test(fullMd), 'Full Markdown must contain ZERO TNI04/western_geometric rows');

  // Verify NO raw engineering "T08 precision ceiling capped at" prose
  assert(
    !/T08 precision ceiling capped at/i.test(microMd) && !/T08 precision ceiling capped at/i.test(fullMd),
    'Rendered Markdown must not contain raw "T08 precision ceiling capped at" wording'
  );

  // Verify Checkpoint B semantic markers in Micro & Full
  for (const [label, md] of [['micro', microMd], ['full', fullMd]] as const) {
    assert(md.includes('Tr:'), `${label} Markdown must prefix transit planets with 'Tr:'`);
    assert(
      md.includes('Dignity / Natural Maitri') || md.includes('Naisargika'),
      `${label} Markdown must include Dignity / Natural Maitri labeling`
    );
    assert(
      md.includes('Upcoming Stations') || md.includes('Upcoming Sign Ingresses') || md.includes('Forward Transit Horizon'),
      `${label} Markdown must expose Forward Transit Horizon`
    );
    assert(md.includes('Resolution Cap'), `${label} Markdown must use 'Resolution Cap' header`);
    assert(
      !/\bAdhi\s*Mitra\b/i.test(md),
      `${label} Markdown must never fabricate Adhi Mitra from natural friendship`
    );
  }

  // Verify no T03 row claims wholeSignDrishtiActive=true for an invalid Parashari offset
  for (const c of t03Contacts) {
    if (c.wholeSignDrishtiActive && c.aspectDoctrine === 'parashari_whole_sign_drishti') {
      const validOffsets: Record<string, number[]> = {
        Mars: [1, 4, 7, 8],
        Jupiter: [1, 5, 7, 9],
        Saturn: [1, 3, 7, 10],
      };
      const allowed = validOffsets[c.transitingPlanet] ?? [1, 7];
      assert(
        c.wholeSignHouseOffset !== undefined && c.wholeSignHouseOffset !== null && allowed.includes(c.wholeSignHouseOffset),
        `Invalid whole-sign offset ${c.wholeSignHouseOffset} for ${c.transitingPlanet}`
      );
    }
  }
  results.push(
    `PASS [A3/B2/C2] chris4 full pipeline clean (t03=${t03Contacts.length}, k09=${k09Interactions.length}, 0 western/TNI04, semantic labels + forward horizon in both micro & full)`
  );

  // =========================================================================
  // 6. CHECKPOINT D — Reasoning Effort & Verbatim Admin-Only Injected Evidence
  // =========================================================================
  assert(
    DEFAULT_ADAPTIVE_CI_CONFIG.reasoning_effort === 'none',
    `DEFAULT_ADAPTIVE_CI_CONFIG.reasoning_effort must default to 'none'`
  );
  assert(
    sanitizeAdaptiveCiConfig({ reasoning_effort: 'high' }).reasoning_effort === 'high',
    'sanitizeAdaptiveCiConfig must preserve valid reasoning_effort'
  );
  assert(
    sanitizeAdaptiveCiConfig({ reasoning_effort: 'ultra_invalid' }).reasoning_effort === 'none',
    'sanitizeAdaptiveCiConfig must fall back to none on invalid reasoning_effort'
  );

  const capturedInputs: OrchestrationLlmStreamInput[] = [];
  const mockAdapter: OrchestrationLlmAdapter = {
    async complete() {
      return { text: 'ok', tokensIn: 10, tokensOut: 10 };
    },
    async stream(input) {
      capturedInputs.push(input);
      input.onChunk('Grounded consultation response.');
      return {
        text: 'Grounded consultation response.',
        tokensIn: 100,
        tokensOut: 20,
        finishReason: 'stop',
      };
    },
  };

  const testChatbotCfg = {
    welcome_title: 't',
    welcome_subtitle: 't',
    general_ready_message: 't',
    composer_placeholder: 't',
    default_expert: 'vedic_astrologer',
    default_mode: 'general',
    default_output: 'standard',
    default_language: 'English',
    default_tone: 'friendly',
    default_response_length: 'detailed',
    chat_numeric_font: 'sans',
    expert_order: [],
    mode_order: [],
    language_order: [],
    features: {} as ChatbotConfig['features'],
    conversational_rules: '',
    vedic_execution_mode: 'adaptive_ci',
    adaptive_ci_config: {
      ...DEFAULT_ADAPTIVE_CI_CONFIG,
      master_prompt_slug: 'aci_master_test',
      general_cartridge_slug: 'aci_general_test',
      default_output_format_slug: 'aci_format_test',
      jev_enabled: false,
      reasoning_effort: 'none',
    },
  } as ChatbotConfig;

  const syntheticNatal = '## NATAL TEST\nTr:none | Lagna Aries | Jupiter Leo (Natural Friend — Naisargika Maitri)';
  const syntheticTemporal = '## TEMPORAL TEST\nTr:Saturn Pisces → Natal Venus Virgo (7th) [MD]';
  const syntheticGochar = 'Tr:Jupiter Cancer (Exalted) — Sign Ingresses Only';

  const runTestConsult = (effort: 'none' | 'medium') =>
    runAdaptiveCiVedicConsultation({
      userId: 'u_test',
      conversationId: 'c_test',
      profile: {
        id: 'p_test',
        user_id: 'u_test',
        name: 'Test Native',
        short_name: 'Test',
        birth_date: '1985-12-25',
        birth_time: '04:33',
        birth_city: 'Kolkata',
        birth_state: 'WB',
        birth_country: 'India',
        latitude: 22.57,
        longitude: 88.36,
        timezone_offset: 5.5,
      } as Parameters<typeof runAdaptiveCiVedicConsultation>[0]['profile'],
      chatbotConfig: {
        ...testChatbotCfg,
        adaptive_ci_config: {
          ...testChatbotCfg.adaptive_ci_config!,
          reasoning_effort: effort,
        },
      },
      userPrompt: 'Explain my current phase clearly.',
      finalUserText: 'Explain my current phase clearly.',
      historyMessages: [],
      modeSlug: 'general',
      outputSlug: 'standard',
      languageSlug: 'English',
      toneMode: 'friendly',
      responseLength: 'detailed',
      model: 'deepseek/deepseek-v3.2',
      maxOutputTokens: 1200,
      chatStyle: 'clean',
      gocharFeedText: syntheticGochar,
      captureInspector: true,
      calculateCredits: () => 1,
      consultationMarkdownOverride: {
        microMd: syntheticNatal,
        temporalMd: syntheticTemporal,
        mode: 'micro',
        source: 'snapshot_044',
        natalCacheIdentityHash: 'hash_test_001',
        engineBundleVersion: 'test_bundle',
        bridgeStatus: 'ready',
      },
      llmAdapterOverride: mockAdapter,
      adaptiveCiOverrides: {
        masterPromptText: 'MASTER PROMPT FROZEN',
        generalCartridgeText: 'GENERAL CARTRIDGE FROZEN',
        outputFormatPromptText: 'OUTPUT FORMAT FROZEN',
        skipPromptCache: true,
      },
      abortSignal: new AbortController().signal,
      onChunk: () => {},
    });

  const resNone = await runTestConsult('none');
  const resMed = await runTestConsult('medium');

  assert(
    capturedInputs[0].disableReasoning === true && capturedInputs[0].reasoningEffort === undefined,
    'reasoning_effort=none must pass disableReasoning=true and reasoningEffort=undefined'
  );
  assert(
    capturedInputs[1].disableReasoning === false && capturedInputs[1].reasoningEffort === 'medium',
    'reasoning_effort=medium must pass disableReasoning=false and reasoningEffort=medium'
  );
  assert(
    resNone.adaptiveCiDiagnostics.execution.reasoningCallsCount === 1 &&
      resMed.adaptiveCiDiagnostics.execution.reasoningCallsCount === 1,
    'Both reasoning modes must preserve strictly 1 primary inference call'
  );
  assert(
    resMed.adaptiveCiDiagnostics.execution.reasoningEffortRequested === 'medium',
    'Inspector diagnostics must record requested reasoning effort'
  );

  const ie = resMed.inspectorTrace?.adaptiveCiDiagnostics?.injectedEvidence;
  assert(Boolean(ie), 'captureInspector=true must populate injectedEvidence verbatim');
  assert(
    ie!.captureKind === 'verbatim_consultation_time' &&
      ie!.natalMd.text === syntheticNatal &&
      ie!.temporalMd.text === syntheticTemporal &&
      ie!.gocharFeed?.text === syntheticGochar,
    'injectedEvidence must match exact verbatim strings passed to the LLM'
  );
  const expectedNatalHash = await sha256HexWeb(syntheticNatal);
  assert(
    ie!.natalMd.sha256 === expectedNatalHash,
    `natalMd SHA-256 mismatch (got ${ie!.natalMd.sha256}, expected ${expectedNatalHash})`
  );

  // Privacy-safe vs full-admin export isolation check
  const privExport = prepareInspectorTraceForExport(resMed.inspectorTrace!, 'privacy_safe');
  const adminExport = prepareInspectorTraceForExport(resMed.inspectorTrace!, 'full_admin');
  assert(
    /REDACTED_EXACT_INJECTED_EVIDENCE_ADMIN_ONLY/.test(
      String(privExport.adaptiveCiDiagnostics?.injectedEvidence?.natalMd.text || '')
    ),
    'privacy_safe export must redact exact injectedEvidence text'
  );
  assert(
    adminExport.adaptiveCiDiagnostics?.injectedEvidence?.natalMd.text === syntheticNatal,
    'full_admin export must retain verbatim injectedEvidence text'
  );
  results.push('PASS [D1/D2] Reasoning effort toggle (none vs medium), single-pass invariant, verbatim injectedEvidence + SHA-256, privacy_safe redaction');

  // =========================================================================
  // 7. PRINT CONSOLIDATED MEASUREMENTS (Safeguard 2)
  // =========================================================================
  const forwardMilestones = (dedup as unknown as { transitsT03K09?: { forwardMilestones?: { stations?: unknown[]; ingresses?: unknown[]; meta?: unknown } } })
    ?.transitsT03K09?.forwardMilestones;
  const microBytes = Buffer.byteLength(microMd, 'utf8');
  const fullBytes = Buffer.byteLength(fullMd, 'utf8');
  const dedupBytes = Buffer.byteLength(JSON.stringify(dedup), 'utf8');
  const forwardBytes = forwardMilestones ? Buffer.byteLength(JSON.stringify(forwardMilestones), 'utf8') : 0;

  console.log('\n=== CHECKPOINTS A–D OFFLINE VERIFICATION ===');
  for (const r of results) console.log(r);
  console.log('\n=== PERFORMANCE & PAYLOAD BENCHMARK (chris4 fixture, local Node) ===');
  console.log(
    JSON.stringify(
      {
        targetDateIso,
        sharedForwardStub: {
          sampleCount: coldStub.instants.length,
          coldBuildMs: Number(coldStubMs.toFixed(2)),
          warmCacheHitMs: Number(warmStubMs.toFixed(2)),
        },
        pipelineLatencyMs: {
          natalStageMs: Number(natalMs.toFixed(1)),
          temporalStageMs: Number(temporalMs.toFixed(1)),
          dedupBuildMs: Number(dedupMs.toFixed(1)),
          renderMicroMs: Number(microMs.toFixed(1)),
          renderFullMs: Number(fullMs.toFixed(1)),
        },
        payloadSizes: {
          dedupJsonBytes: dedupBytes,
          dedupJsonKb: Number((dedupBytes / 1024).toFixed(2)),
          forwardMilestonesJsonBytes: forwardBytes,
          forwardMilestonesCount: {
            stations: forwardMilestones?.stations?.length ?? 0,
            ingresses: forwardMilestones?.ingresses?.length ?? 0,
          },
          microMdChars: microMd.length,
          microMdBytes: microBytes,
          microMdApproxTokens: approxTokens(microMd.length),
          fullMdChars: fullMd.length,
          fullMdBytes: fullBytes,
          fullMdApproxTokens: approxTokens(fullMd.length),
        },
        t03ContactsCount: t03Contacts.length,
        k09InteractionsCount: k09Interactions.length,
        westernOrTni04Leaks: t03Western.length + k09Western.length,
      },
      null,
      2
    )
  );
}

run().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
