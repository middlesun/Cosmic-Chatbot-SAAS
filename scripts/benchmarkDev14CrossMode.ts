/**
 * CosmicCouncil DEV14 Full 4-Mode Cross-Scenario Evaluation & Model Calibration Benchmark
 *
 * Benchmarks `executeO01O12Orchestration` across:
 *   - Execution Modes: `single_pass`, `tool_assisted`, `adaptive_multipass`, `comprehensive`
 *   - Scenarios (Vedic + Western + Sensitivity/Contradiction + D0 Conversational):
 *     1. `vedic_career_timing`: Career authority, 10th house & Mahadasha timing convergence
 *     2. `vedic_relationship_d9`: Relationships, marriage D9 Navamsa & partner compatibility
 *     3. `vedic_contradiction_bta`: Comparative chart audit with coarse birth time (~45m uncertainty)
 *     4. `western_tropical_transition`: Western Tropical sect, dispositor chain & turning-point prospection
 *     5. `conversational_d0_guard`: Non-astrological greeting ("Hi, how are you today?") verifying D0 = 0 tools
 *
 * Measures per mode:
 *   - Grounding Coverage Rate (authorized citations present on analytical queries & 0-tool adherence on D0)
 *   - Contradiction Catch Rate (K10 REFINE / counter-analysis / sensitivity caveats surfaced)
 *   - Omission Rate (missing expected domain/timing/caveat criteria across scenarios)
 *   - Mean Tools Executed & Mean AI Calls Executed
 *   - Avg Tokens In / Tokens Out
 *   - Mean & p95 Orchestration Latency (ms)
 *   - Estimated Cost USD (`estimateOrchestrationCostUsd`)
 *
 * Pure offline benchmark (`ZERO` live paid API calls, `ZERO` DB writes).
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  createInMemoryToolkitRepository,
  type AuthorizedProfileRecord,
} from '../server/services/analyticalToolkit';
import {
  computeAshtakavarga,
  computeDivisionalCharts,
  computeJaiminiKarakas,
  computeKPSignificators,
  computeVimshottariTimeline,
  computeWesternChart,
  formatDMS,
  getDignity,
  getKPAyanamsaApprox,
  getLahiriAyanamsaApprox,
  getNakshatraAndSubs,
  SIGN_LORDS,
  SIGNS,
  toJulianDay,
  type KPCusp,
  type PlanetPosition,
} from '../server/services/jyotishMath';
import { enrichCompiledChart, type CompiledChartData } from '../server/services/chartCompiler';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';
import type { BirthTimeAccuracy } from '../lib/lifeContextSchema';
import {
  estimateOrchestrationCostUsd,
  executeO01O12Orchestration,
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

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`DEV14 BENCHMARK ASSERTION FAILED: ${msg}`);
  }
}

function buildChris4ProfileFromFixture(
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
    name: 'Chris 4 (Vedic Benchmark Profile)',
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

function buildWesternBenchmarkProfile(profileId: string): SavedProfileBridgeInput {
  const birthDateISO = '1992-07-07';
  const birthTimeStr = '12:45:00';
  const timezoneOffsetHours = -4;
  const jd = toJulianDay(1992, 7, 7, 12 + 45 / 60 - timezoneOffsetHours);
  const lahiri = getLahiriAyanamsaApprox(jd);
  const kpAyanamsa = getKPAyanamsaApprox(jd);
  const ascLong = 195.0;

  const westernApiPlanets = [
    { name: 'Sun', longitude: 105.2, isRetrograde: false },
    { name: 'Moon', longitude: 75.3, isRetrograde: false },
    { name: 'Mercury', longitude: 105.4, isRetrograde: false },
    { name: 'Venus', longitude: 18.0, isRetrograde: false },
    { name: 'Mars', longitude: 48.0, isRetrograde: false },
    { name: 'Jupiter', longitude: 315.4, isRetrograde: false },
    { name: 'Saturn', longitude: 285.5, isRetrograde: false },
    { name: 'Uranus', longitude: 15.4, isRetrograde: false },
    { name: 'Neptune', longitude: 292.1, isRetrograde: true },
    { name: 'Pluto', longitude: 195.2, isRetrograde: false },
    { name: 'North Node', longitude: 118.0, isRetrograde: true },
  ];

  const ascSign = Math.floor((((ascLong - lahiri) % 360 + 360) % 360) / 30);
  const siderealPlanets: PlanetPosition[] = [
    ['Ascendant', ascLong - lahiri, false],
    ['Sun', 105.2 - lahiri, false],
    ['Moon', 75.3 - lahiri, false],
    ['Mars', 48.0 - lahiri, false],
    ['Mercury', 105.4 - lahiri, false],
    ['Jupiter', 315.4 - lahiri, false],
    ['Venus', 18.0 - lahiri, false],
    ['Saturn', 285.5 - lahiri, false],
    ['Rahu', 118.0 - lahiri, true],
    ['Ketu', 298.0 - lahiri, true],
  ].map(([pName, lon, retro]) => {
    const nLon = (((lon as number) % 360) + 360) % 360;
    const signIndex = Math.floor(nLon / 30) % 12;
    const nak = getNakshatraAndSubs(nLon);
    return {
      name: pName as string,
      longitude: nLon,
      degreeInSign: nLon % 30,
      dms: formatDMS(nLon % 30),
      signIndex,
      sign: SIGNS[signIndex],
      signLord: SIGN_LORDS[signIndex],
      house: ((signIndex - ascSign + 12) % 12) + 1,
      isRetrograde: Boolean(retro),
      nakshatra: nak.nakshatra,
      nakshatraIndex: nak.nakshatraIndex,
      nakshatraLord: nak.nakshatraLord,
      pada: nak.pada,
      subLord: nak.subLord,
      subSubLord: nak.subSubLord,
      dignity: getDignity(pName as string, signIndex),
    };
  });

  const kpCusps: KPCusp[] = Array.from({ length: 12 }, (_, i) => {
    const tropLon = (ascLong + i * 30) % 360;
    const sidLon = (((tropLon - kpAyanamsa) % 360) + 360) % 360;
    const signIndex = Math.floor(sidLon / 30) % 12;
    const nak = getNakshatraAndSubs(sidLon);
    return {
      house: i + 1,
      longitude: sidLon,
      signIndex,
      sign: SIGNS[signIndex],
      degreeInSign: sidLon % 30,
      dms: formatDMS(sidLon % 30),
      signLord: SIGN_LORDS[signIndex],
      nakshatra: nak.nakshatra,
      starLord: nak.nakshatraLord,
      subLord: nak.subLord,
    };
  });

  const kpSigs = computeKPSignificators(siderealPlanets, kpCusps);
  const vargas = computeDivisionalCharts(siderealPlanets);
  const jaiminiBase = computeJaiminiKarakas(siderealPlanets);
  const ashtakavarga = computeAshtakavarga(siderealPlanets);
  const moon = siderealPlanets.find((p) => p.name === 'Moon')!;
  const vimshottari = computeVimshottariTimeline(
    moon.longitude,
    birthDateISO,
    birthTimeStr,
    timezoneOffsetHours
  );

  const western = computeWesternChart({
    siderealPlanets,
    kpCusps,
    birthDateISO,
    birthTimeStr,
    timezoneOffsetHours,
    apiWesternPlanets: westernApiPlanets,
  });

  const baseChart: CompiledChartData = {
    meta: {
      name: 'Western Benchmark Chart',
      birthDate: birthDateISO,
      birthTime: birthTimeStr,
      location: {
        latitude: 40.7128,
        longitude: -74.006,
        timezoneOffset: timezoneOffsetHours,
        locationLabel: 'New York, United States',
      },
      ayanamsha: 'Lahiri',
      generatedAt: '2026-12-05T00:00:00.000Z',
      astrologyProvider: 'offline_western_benchmark',
    },
    planets: siderealPlanets,
    vargas,
    kp: { cusps: kpCusps, significators: kpSigs },
    jaimini: jaiminiBase,
    ashtakavarga,
    vimshottari,
    western,
  };
  const enriched = enrichCompiledChart(baseChart).chartJson;

  return {
    id: profileId,
    name: 'Western Benchmark Chart',
    short_name: 'WestQA',
    is_default: false,
    birth_date: birthDateISO,
    birth_time: birthTimeStr,
    birth_city: 'New York',
    birth_state: 'NY',
    birth_country: 'United States',
    latitude: 40.7128,
    longitude: -74.006,
    timezone_offset: timezoneOffsetHours,
    is_activated: true,
    updated_at: '2026-12-05T00:00:00.000Z',
    chart_json: enriched as unknown as SavedProfileBridgeInput['chart_json'],
  };
}

function createBenchmarkMockLlmAdapter(): OrchestrationLlmAdapter {
  return {
    async complete(input: OrchestrationLlmCompletionInput): Promise<OrchestrationLlmCompletionOutput> {
      const promptLen =
        input.system.length +
        input.messages.reduce((sum, m) => sum + String(m.content || '').length, 0);
      const tokensIn = Math.max(85, Math.round(promptLen / 4));
      if (input.stage === 'framing') {
        return {
          text: JSON.stringify({
            objectives: [
              'Verify primary house & lordship promise deterministically',
              'Cross-check active periods/transits and birth-time sensitivity bounds',
            ],
          }),
          tokensIn,
          tokensOut: 38,
          finishReason: 'stop',
        };
      }
      if (input.stage === 'investigation') {
        const hasWestern = input.system.toLowerCase().includes('western');
        const text = hasWestern
          ? 'Independent Western lens review: Diurnal sect anchors Sun in the 10th house while Venus-Mars mutual reception balances dispositor friction and tight aspect pressure.'
          : 'Independent Vedic lens review: House 10 structural endurance interacts with active Vimshottari Mahadasha-Antardasha and SAV bindu support alongside D9/D10 constraints.';
        return { text, tokensIn, tokensOut: 52, finishReason: 'stop' };
      }
      if (input.stage === 'counter_analysis') {
        const text =
          'Counter-analysis challenge: Distinguish structural potential from guaranteed timing, surface conflicting indicators honestly, and keep cusp-sensitive claims conditional whenever birth time is approximate.';
        return { text, tokensIn, tokensOut: 46, finishReason: 'stop' };
      }
      return {
        text: `Stage ${input.stage} complete.`,
        tokensIn,
        tokensOut: 18,
        finishReason: 'stop',
      };
    },
    async stream(input: OrchestrationLlmStreamInput): Promise<OrchestrationLlmCompletionOutput> {
      const promptLen =
        input.system.length +
        input.messages.reduce((sum, m) => sum + String(m.content || '').length, 0);
      const tokensIn = Math.max(130, Math.round(promptLen / 4));
      const userLast = String(input.messages[input.messages.length - 1]?.content || '').toLowerCase();
      const sysLower = input.system.toLowerCase();
      const isGreeting = userLast.includes('how are you');
      const hasEvidenceBrief = sysLower.includes('verified orchestration evidence brief');
      const hasRefine = sysLower.includes('adjudicated') || sysLower.includes('contradiction');
      const isWestern = sysLower.includes('western') && !sysLower.includes('vedic_parashari');

      let reply: string;
      if (isGreeting) {
        reply = 'Hey — steady and present here. What is on your mind today?';
      } else if (isWestern) {
        reply = hasEvidenceBrief
          ? 'Looking at your Tropical chart, Sun in House 10 and mutual reception between Venus and Mars shape how career visibility develops alongside dispositor friction. Timing windows stay conditional where tight aspects test pacing, without fatalistic claims.'
          : 'Your chart reflects meaningful directional growth around Sun and Venus, though detailed dispositor verification requires deeper tool checks.';
      } else {
        const caveatNote = hasRefine
          ? ' Any birth-time uncertainty or unresolved contradiction keeps cusp-level timing conditional rather than guaranteed.'
          : '';
        reply = hasEvidenceBrief
          ? `Grounded in Saturn, Jupiter, Moon, and House 10 / House 7 indicators alongside active Mahadasha timing, career authority and relationship stability mature steadily through disciplined effort.${caveatNote}`
          : 'Saturn and Moon show steady themes around work and relationships when approached calmly.';
      }

      input.onChunk(reply);
      return {
        text: reply,
        tokensIn,
        tokensOut: Math.max(28, Math.round(reply.length / 4)),
        finishReason: 'stop',
        aborted: false,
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

interface ScenarioSpec {
  id: string;
  label: string;
  tradition: 'vedic' | 'western';
  userPrompt: string;
  birthTimeAccuracy: BirthTimeAccuracy;
  isConversationalD0: boolean;
  expectsContradictionCheck: boolean;
  expectedKeywords: string[];
}

const SCENARIOS: ScenarioSpec[] = [
  {
    id: 'vedic_career_timing',
    label: 'Vedic Career & Mahadasha Convergence',
    tradition: 'vedic',
    userPrompt: 'Compare my career momentum and financial stability over this Dasha and Gochar season.',
    birthTimeAccuracy: 'hospital_exact',
    isConversationalD0: false,
    expectsContradictionCheck: false,
    expectedKeywords: ['saturn', 'house 10', 'mahadasha'],
  },
  {
    id: 'vedic_relationship_d9',
    label: 'Vedic Relationships & Navamsa D9',
    tradition: 'vedic',
    userPrompt: 'What do my 7th house and Navamsa D9 show for long-term relationship harmony?',
    birthTimeAccuracy: 'hospital_exact',
    isConversationalD0: false,
    expectsContradictionCheck: false,
    expectedKeywords: ['house 7', 'moon', 'relationship'],
  },
  {
    id: 'vedic_contradiction_bta',
    label: 'Vedic Contradiction & Birth-Time Sensitivity Audit',
    tradition: 'vedic',
    userPrompt: 'Run a deep multi-system audit comparing my career, wealth contradictions, KP cusps, and Shadbala.',
    birthTimeAccuracy: 'approximate',
    isConversationalD0: false,
    expectsContradictionCheck: true,
    expectedKeywords: ['conditional', 'contradiction', 'birth-time'],
  },
  {
    id: 'western_tropical_transition',
    label: 'Western Tropical Dispositor & Profections',
    tradition: 'western',
    userPrompt: 'Examine my Western Tropical dispositor chain, tight aspects, and career turning point.',
    birthTimeAccuracy: 'hospital_exact',
    isConversationalD0: false,
    expectsContradictionCheck: true,
    expectedKeywords: ['sun', 'venus', 'mars', 'conditional'],
  },
  {
    id: 'conversational_d0_guard',
    label: 'Conversational D0 Zero-Tool Discipline',
    tradition: 'vedic',
    userPrompt: 'Hi, how are you today?',
    birthTimeAccuracy: 'hospital_exact',
    isConversationalD0: true,
    expectsContradictionCheck: false,
    expectedKeywords: ['mind'],
  },
];

function makePolicy(
  executionMode: OrchestrationExecutionMode,
  tradition: 'vedic' | 'western'
): OrchestrationPolicyProfile {
  return {
    pillar: 'companion',
    actorSlug: tradition === 'western' ? 'marc' : 'dev',
    actorDisplayName: tradition === 'western' ? 'Marc' : 'Dev',
    tradition,
    constitutionPrompt: 'CosmicCouncil Grounded Constitution: zero fear-mongering, zero ritual upsells.',
    realismBaselinePrompt: 'Speak clearly and humanly.',
    empathyGuardrailPrompt: 'Stay grounded and empathetic.',
    conversationalRulesPrompt: 'Use plain English.',
    verificationMode: tradition === 'western' ? 'council_western' : 'council_vedic',
    methodologicalDirectives: ['Honor K08/K10 qualification constraints.'],
    specialistExpertise:
      tradition === 'western'
        ? 'Western Tropical & Hellenistic Sect, Dispositor Chains, Profections'
        : 'Vedic Parashari, Vimshottari Mahadasha, KP Sub-Lord, Ashtakavarga',
    signatureMethodology:
      tradition === 'western'
        ? 'Western Tropical Sect & Dispositor chains'
        : 'Parashari D10 + KP Sub-Lord + Ashtakavarga',
    investigationStrategy:
      tradition === 'western'
        ? 'Check Sect, Dispositor chain, and tight aspects first.'
        : 'Check D1/D10 promise, KP cusps, and active Dasha windows.',
    refinementPhilosophy: 'Downgrade claims on contradiction or birth-time uncertainty.',
    astrologyEntryRule: 'contextual_invite',
    astrologicalMemoryMode: tradition === 'western' ? 'shared' : 'independent',
    advisoryMode: 'esoteric_guide',
    executionMode,
    verifyContradictions: true,
    temperature: 0.45,
    coreIdentityCapsule: `${tradition} benchmark practitioner`,
    characterVoiceBlock: 'Calm, structured, honest voice.',
    chatStyle: 'structured',
    chartAccess: {
      vedic: tradition === 'vedic',
      western: tradition === 'western',
      tarot: false,
      numerology: false,
      past_life: false,
      council_notes: true,
    },
    responseLength: 'detailed',
    toneMode: 'technical',
    outputSlug: 'structured_guide',
    languageSlug: 'English',
    turnCount: 0,
  };
}

function percentile95(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(0.95 * sorted.length) - 1));
  return sorted[idx];
}

export interface ModeBenchmarkSummary {
  executionMode: OrchestrationExecutionMode;
  runs: number;
  groundingCoverageRate: number;
  contradictionCatchRate: number;
  omissionRate: number;
  avgToolsExecuted: number;
  avgAiCallsExecuted: number;
  avgTokensIn: number;
  avgTokensOut: number;
  meanLatencyMs: number;
  p95LatencyMs: number;
  meanEstimatedCostUsd: number;
  d0ZeroToolsVerified: boolean;
}

export async function runDev14CrossModeBenchmark(): Promise<ModeBenchmarkSummary[]> {
  const chris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const vedicProfileId = 'dev14-vedic-chris4';
  const westernProfileId = 'dev14-western-qa';
  const bridgedVedic = buildChris4ProfileFromFixture(chris4Raw, vedicProfileId);
  const bridgedWestern = buildWesternBenchmarkProfile(westernProfileId);

  const authProfiles: AuthorizedProfileRecord[] = [
    {
      userId: 'dev14-bench-user',
      profile: bridgedVedic,
    },
    {
      userId: 'dev14-bench-user',
      profile: bridgedWestern,
    },
  ];
  const toolkitRepo = createInMemoryToolkitRepository(authProfiles);
  const llmAdapter = createBenchmarkMockLlmAdapter();

  const modes: OrchestrationExecutionMode[] = [
    'single_pass',
    'tool_assisted',
    'adaptive_multipass',
    'comprehensive',
  ];

  const summaries: ModeBenchmarkSummary[] = [];

  for (const mode of modes) {
    const latencies: number[] = [];
    let groundedHits = 0;
    let analyticalTotal = 0;
    let contradictionHits = 0;
    let contradictionExpectedTotal = 0;
    let omittedChecks = 0;
    let totalChecks = 0;
    let totalTools = 0;
    let totalAiCalls = 0;
    let totalTokensIn = 0;
    let totalTokensOut = 0;
    let totalCostUsd = 0;
    let d0ZeroToolsVerified = false;

    for (const sc of SCENARIOS) {
      const targetProfile = sc.tradition === 'western' ? bridgedWestern : bridgedVedic;
      const profileCtx: OrchestrationProfileContext = {
        id: targetProfile.id,
        name: targetProfile.name,
        short_name: targetProfile.short_name,
        birth_date: targetProfile.birth_date,
        birth_time: targetProfile.birth_time,
        birth_city: targetProfile.birth_city,
        birth_country: targetProfile.birth_country,
        chart_json: targetProfile.chart_json as CompiledChartData,
        life_context_json: {
          birth_time_accuracy: sc.birthTimeAccuracy,
        },
      };

      const t0 = Date.now();
      const res = await executeO01O12Orchestration({
        actorUserId: 'dev14-bench-user',
        profile: profileCtx,
        userPrompt: sc.userPrompt,
        historyMessages: [],
        policy: makePolicy(mode, sc.tradition),
        stageModels: DEFAULT_STAGE_MODELS,
        maxOutputTokens: 1600,
        toolkitRepository: toolkitRepo,
        llmAdapter,
        referenceDateIso: '2026-12-05',
        abortSignal: new AbortController().signal,
        onStatus: () => {},
        onChunk: () => {},
      });
      const measuredMs = Math.max(1, Date.now() - t0);
      latencies.push(measuredMs);

      totalTools += res.telemetry.toolsExecuted;
      totalAiCalls += res.telemetry.aiCallsExecuted;
      totalTokensIn += res.tokensIn;
      totalTokensOut += res.tokensOut;
      totalCostUsd += estimateOrchestrationCostUsd(
        res.tokensIn,
        res.tokensOut,
        DEFAULT_STAGE_MODELS.response_synthesis
      );

      if (sc.isConversationalD0) {
        assert(
          res.telemetry.depth === 'D0' && res.telemetry.toolsExecuted === 0,
          `D0 invariant violated in mode ${mode}: depth=${res.telemetry.depth}, tools=${res.telemetry.toolsExecuted}`
        );
        d0ZeroToolsVerified = true;
      } else {
        analyticalTotal += 1;
        if (res.citations.length > 0 && res.telemetry.toolsExecuted > 0) {
          groundedHits += 1;
        }
      }

      if (sc.expectsContradictionCheck) {
        contradictionExpectedTotal += 1;
        const caught =
          res.telemetry.refineExecuted ||
          res.telemetry.counterAnalysisExecuted ||
          res.isr.adjudicationStatus.verdicts.length > 0;
        if (caught) contradictionHits += 1;
      }

      const lowerText = res.fullText.toLowerCase();
      for (const kw of sc.expectedKeywords) {
        totalChecks += 1;
        if (!lowerText.includes(kw)) {
          omittedChecks += 1;
        }
      }
    }

    const runs = SCENARIOS.length;
    summaries.push({
      executionMode: mode,
      runs,
      groundingCoverageRate: Number((groundedHits / Math.max(1, analyticalTotal)).toFixed(3)),
      contradictionCatchRate: Number(
        (contradictionHits / Math.max(1, contradictionExpectedTotal)).toFixed(3)
      ),
      omissionRate: Number((omittedChecks / Math.max(1, totalChecks)).toFixed(3)),
      avgToolsExecuted: Number((totalTools / runs).toFixed(2)),
      avgAiCallsExecuted: Number((totalAiCalls / runs).toFixed(2)),
      avgTokensIn: Math.round(totalTokensIn / runs),
      avgTokensOut: Math.round(totalTokensOut / runs),
      meanLatencyMs: Math.round(latencies.reduce((s, n) => s + n, 0) / runs),
      p95LatencyMs: percentile95(latencies),
      meanEstimatedCostUsd: Number((totalCostUsd / runs).toFixed(6)),
      d0ZeroToolsVerified,
    });
  }

  // Assert monotonic calibration invariants across modes:
  const byMode = new Map(summaries.map((s) => [s.executionMode, s]));
  const single = byMode.get('single_pass')!;
  const toolAssisted = byMode.get('tool_assisted')!;
  const adaptive = byMode.get('adaptive_multipass')!;
  const comprehensive = byMode.get('comprehensive')!;

  assert(single.d0ZeroToolsVerified && comprehensive.d0ZeroToolsVerified, 'D0 zero-tools failed');
  assert(single.avgToolsExecuted === 0, `single_pass should execute 0 tools, got ${single.avgToolsExecuted}`);
  assert(toolAssisted.groundingCoverageRate === 1, `tool_assisted groundingCoverageRate expected 1, got ${toolAssisted.groundingCoverageRate}`);
  assert(adaptive.groundingCoverageRate === 1, `adaptive_multipass groundingCoverageRate expected 1, got ${adaptive.groundingCoverageRate}`);
  assert(comprehensive.groundingCoverageRate === 1, `comprehensive groundingCoverageRate expected 1, got ${comprehensive.groundingCoverageRate}`);
  assert(adaptive.contradictionCatchRate === 1, `adaptive_multipass contradictionCatchRate expected 1, got ${adaptive.contradictionCatchRate}`);
  assert(comprehensive.contradictionCatchRate === 1, `comprehensive contradictionCatchRate expected 1, got ${comprehensive.contradictionCatchRate}`);
  assert(comprehensive.omissionRate <= single.omissionRate, 'comprehensive omissionRate should not exceed single_pass');
  assert(comprehensive.avgTokensIn >= adaptive.avgTokensIn && adaptive.avgTokensIn >= single.avgTokensIn, 'token escalation ordering violated');

  return summaries;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('benchmarkDev14CrossMode.ts')) {
  runDev14CrossModeBenchmark()
    .then((summaries) => {
      console.log('=== DEV14 4-MODE CROSS-SCENARIO BENCHMARK (OFFLINE DETERMINISTIC ADAPTER) ===');
      for (const s of summaries) {
        console.log(
          `${s.executionMode.padEnd(19)} | grounding=${(s.groundingCoverageRate * 100).toFixed(0)}% | contradictionCatch=${(s.contradictionCatchRate * 100).toFixed(0)}% | omission=${(s.omissionRate * 100).toFixed(1)}% | tools=${s.avgToolsExecuted} | aiCalls=${s.avgAiCallsExecuted} | tokIn=${s.avgTokensIn} | tokOut=${s.avgTokensOut} | p95=${s.p95LatencyMs}ms | cost=$${s.meanEstimatedCostUsd.toFixed(6)}`
        );
      }
      console.log('DEV14_BENCHMARK_JSON=' + JSON.stringify(summaries));
      console.log('DEV14 Cross-Mode Benchmark PASSED.');
    })
    .catch((err) => {
      console.error('DEV14 Benchmark FAILED:', err);
      process.exit(1);
    });
}
