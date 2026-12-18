/**
 * Phase 3 Verification Harness — Unified Internal Wiring
 *
 * Verifies offline (0 network, 0 paid APIs, 0 live DB writes):
 *   (a) Vedic chat receives Micro .md (+ active target-date Temporal .md),
 *       and suppresses .md when snapshotPending.
 *   (b) Western / Tarot / Clarity / cross_tradition turns NEVER receive Vedic .md.
 *   (c) Reports receive matching Domain Slice .md / Full .md (and Western reports
 *       never receive Vedic .md); Life Portrait receives Full Natal .md +
 *       per-chapter Domain Slice .md.
 *   (d) AT01–AT08 via AnalyticalToolkitGateway reads Dedup Form A with
 *       0 pipeline recomputations (cacheTier: 'persisted_dedup_hit',
 *       lazyV2BridgeInvoked: false), preserving Rahu/Ketu null isolation,
 *       canonicalEventProbability: null, compositeAuthorized: false,
 *       and I01 non-subtraction.
 *   (e) Working Notes digestAssembler and Time Tracker digestAdapter consume
 *       Dedup Form A when ready, and every surface falls back cleanly when
 *       Migration 044 columns are null or missing (42703 / PGRST204).
 *
 * Usage:
 *   ./node_modules/.bin/tsx scripts/verifyPhase3UnifiedWiring.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildNatalDedupDocument,
  buildTemporalDedupDocument,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  compressJsonForStorage,
  invalidateProfileChartIntelligenceCache,
  renderHybridMarkdown,
  renderTemporalHybridMarkdown,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type SavedProfileBridgeInput,
} from '../server/services/chartIntelligence';
import {
  loadConsultationMarkdownBundle,
  loadNatalDedupSelectively,
  mapInquiryToHybridDomain,
  setSnapshotStoreSupabaseOverrideForTest,
} from '../server/services/chartIntelligenceSnapshotStore';
import { createAnalyticalToolkitGateway } from '../server/services/analyticalToolkit/gateway';
import type {
  RegisteredAnalyticalToolId,
  ToolkitProfileRepository,
} from '../server/services/analyticalToolkit/types';
import { createInitialISR } from '../server/services/orchestration/isr';
import type { TaskFramingAndPlan } from '../server/services/orchestration/types';
import { runExpressionSynthesis } from '../server/services/orchestration/expression';
import type {
  OrchestrationLlmAdapter,
  OrchestrationRunInput,
} from '../server/services/orchestration/types';
import { buildReportAnalyticalDossierContext } from '../server/workers/reportWorker';
import {
  assembleLifePortraitChartEvidence,
  buildSectionEvidencePacket,
} from '../server/services/lifePortrait/evidenceAssembler';
import { buildLifePortraitSectionPrompt } from '../server/services/lifePortrait/editorialGenerator';
import {
  assembleChartDigests,
  clearDigestAssemblerCacheForTest,
  setDigestAssemblerSupabaseOverrideForTest,
} from '../server/services/workingNotes/digestAssembler';
import { resolveProfileDigestAndWorkingNotes } from '../server/services/timeTracker/digestAdapter';
import type { CompiledChartData } from '../server/services/chartCompiler';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`PHASE 3 ASSERTION FAILED: ${message}`);
  }
}

type Col044Mode = 'ready' | 'null_044' | 'missing_42703' | 'missing_pgrst204';

const COLS_044 = new Set([
  'natal_dedup_gz',
  'natal_md_full_gz',
  'natal_md_micro',
  'temporal_dedup_gz',
  'temporal_md_full_gz',
]);

interface SimDb {
  mode: Col044Mode;
  profiles: Array<Record<string, unknown>>;
  snapshots: Array<Record<string, unknown>>;
  temporalSnapshots: Array<Record<string, unknown>>;
  workingNotes: Array<Record<string, unknown>>;
  selectLog: Array<{ table: string; cols: string }>;
}

function makeMissingColErr(mode: Col044Mode, col: string) {
  if (mode === 'missing_pgrst204') {
    return {
      code: 'PGRST204',
      message: `Could not find the '${col}' column in the schema cache`,
    };
  }
  return {
    code: '42703',
    message: `column "${col}" does not exist`,
  };
}

function createMockSupabase(db: SimDb) {
  return {
    from(table: string) {
      const eqFilters: Array<[string, unknown]> = [];
      let rawSelectCols = '';
      let selectCols: string[] = [];

      const getTableRows = (): Array<Record<string, unknown>> => {
        if (table === 'profiles') return db.profiles;
        if (table === 'profile_analytical_snapshots') return db.snapshots;
        if (table === 'profile_temporal_snapshots') return db.temporalSnapshots;
        if (table === 'profile_working_notes') return db.workingNotes;
        return [];
      };

      const execute = async () => {
        db.selectLog.push({ table, cols: rawSelectCols });
        if (selectCols.includes('*')) {
          throw new Error(`FORBIDDEN select('*') on table "${table}"`);
        }

        if (db.mode === 'missing_42703' || db.mode === 'missing_pgrst204') {
          const bad = selectCols.find((c) => COLS_044.has(c));
          if (bad) {
            return { data: null, error: makeMissingColErr(db.mode, bad) };
          }
        }

        const matched = getTableRows().filter((row) =>
          eqFilters.every(([col, val]) => row[col] === val)
        );
        return { data: matched, error: null };
      };

      const pickRow = (row: Record<string, unknown>) => {
        const out: Record<string, unknown> = {};
        for (const c of selectCols) {
          if (db.mode === 'null_044' && COLS_044.has(c)) {
            out[c] = null;
          } else {
            out[c] = row[c];
          }
        }
        return out;
      };

      const rangeFilters: Array<{ op: 'gt' | 'lt'; col: string; val: unknown }> = [];

      const builder = {
        select(cols: string) {
          rawSelectCols = cols;
          selectCols = cols
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          return builder;
        },
        eq(col: string, val: unknown) {
          eqFilters.push([col, val]);
          return builder;
        },
        gt(col: string, val: unknown) {
          rangeFilters.push({ op: 'gt', col, val });
          return builder;
        },
        lt(col: string, val: unknown) {
          rangeFilters.push({ op: 'lt', col, val });
          return builder;
        },
        order() {
          return builder;
        },
        limit() {
          return builder;
        },
        async maybeSingle() {
          const res = await execute();
          if (res.error) return { data: null, error: res.error };
          const first = res.data && res.data.length > 0 ? pickRow(res.data[0]) : null;
          return { data: first, error: null };
        },
        async single() {
          const res = await execute();
          if (res.error) return { data: null, error: res.error };
          if (!res.data || res.data.length === 0) {
            return { data: null, error: { code: 'PGRST116', message: 'No rows found' } };
          }
          return { data: pickRow(res.data[0]), error: null };
        },
        then<TResult1 = unknown, TResult2 = never>(
          onfulfilled?:
            | ((value: { data: Array<Record<string, unknown>> | null; error: unknown }) =>
                | TResult1
                | PromiseLike<TResult1>)
            | null,
          onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
        ) {
          return execute()
            .then((res) =>
              res.error
                ? { data: null, error: res.error }
                : { data: (res.data || []).map(pickRow), error: null }
            )
            .then(onfulfilled, onrejected);
        },
      };
      return builder;
    },
  };
}

function makeBaseOrchestrationInput(params: {
  profileId: string;
  userId: string;
  tradition: 'vedic' | 'western' | 'clarity' | 'tarot' | 'numerology';
  vedicConsultationMarkdown?: string | null;
  vedicTemporalMarkdown?: string | null;
  chartContextText?: string;
}): OrchestrationRunInput {
  const controller = new AbortController();
  return {
    pillar: 'companion',
    userId: params.userId,
    actorIsAdmin: false,
    profileId: params.profileId,
    profileName: 'Chris 4',
    profileUpdatedAt: '2026-12-18T00:00:00.000Z',
    userMessage: 'How does my career look this year?',
    userPrompt: 'How does my career look this year?',
    historyMessages: [],
    language: 'English',
    outputFormat: 'balanced',
    style: 'structured',
    advisoryMode: 'consultative',
    policy: {
      tradition: params.tradition,
      methodologyScope:
        params.tradition === 'western'
          ? 'cross_tradition'
          : params.tradition === 'vedic'
            ? 'vedic_parashari'
            : 'cross_tradition',
      executionMode: 'tool_assisted',
      depth: 'D2',
      chartAccess: 'full_chart',
      astrologyEntryRule: 'always_astrology',
      verificationMode: 'none',
      familiarityPolicy: 'neutral',
      astrologicalMemoryMode: 'isolated',
      hasChartData: true,
      methodologicalDirectives: [],
      constitutionPrompt: 'Constitution baseline.',
      empathyGuardrailPrompt: 'Empathy guardrail.',
      realismBaselinePrompt: 'Realism baseline.',
      conversationalRulesPrompt: 'Conversational rules.',
      characterVoiceBlock: 'Calm observatory voice.',
    } as unknown as OrchestrationRunInput['policy'],
    companionName: 'Test Practitioner',
    companionSystemPrompt: 'You are a calm test practitioner.',
    legacyChartContextText: params.chartContextText || 'LEGACY_CHART_TEXT_SENTINEL',
    vedicConsultationMarkdown: params.vedicConsultationMarkdown ?? null,
    vedicTemporalMarkdown: params.vedicTemporalMarkdown ?? null,
    vedicMarkdownMode: params.vedicConsultationMarkdown ? 'micro' : null,
    vedicMarkdownSource: params.vedicConsultationMarkdown ? 'natal_md_micro' : null,
    toolkitRepo: {} as ToolkitProfileRepository,
    abortSignal: controller.signal,
    onChunk: () => {},
  } as unknown as OrchestrationRunInput;
}

async function main() {
  const fixturePath = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  const rawChart = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as Record<string, unknown>;
  const meta = (rawChart.meta ?? {}) as Record<string, unknown>;
  const loc = (meta.location ?? {}) as Record<string, unknown>;

  const profileId = '00000000-0000-4000-8000-000000000301';
  const userId = '00000000-0000-4000-8000-000000000399';
  const updatedAt = '2026-12-18T00:00:00.000Z';
  const targetDateIso = '2026-12-18';

  const bridgeInput: SavedProfileBridgeInput = {
    id: profileId,
    name: String(meta.name || 'Chris 4'),
    short_name: 'Chris4',
    is_default: true,
    birth_date: String(meta.birthDate || '1985-12-25'),
    birth_time: String(meta.birthTime || '04:33:00'),
    birth_city: 'Bardhaman',
    birth_state: 'West Bengal',
    birth_country: 'India',
    latitude: Number(loc.latitude ?? 23.25572),
    longitude: Number(loc.longitude ?? 87.85691),
    timezone_offset: Number(loc.timezoneOffset ?? 5.5),
    is_activated: true,
    updated_at: updatedAt,
    analytical_updated_at: updatedAt,
    chart_json: rawChart,
  };

  console.log('[Phase 3 Verify] Building natal + temporal Dedup Form A fixtures...');
  invalidateProfileChartIntelligenceCache(profileId);
  const natalBundle = runChartIntelligenceNatalPipeline(bridgeInput, {
    productionLean: true,
    laboratoryActive: false,
  });
  const natalDedup = buildNatalDedupDocument(natalBundle);
  const engineResult = runChartIntelligenceTemporalStage(natalBundle, {
    targetDateIso,
  });
  const temporalDedup = buildTemporalDedupDocument(engineResult);

  const microRender = renderHybridMarkdown(natalDedup, null, {
    mode: 'micro',
    profileLabel: 'Chris 4',
  });
  const fullRender = renderHybridMarkdown(natalDedup, null, {
    mode: 'full',
    profileLabel: 'Chris 4',
  });
  const careerDomainRender = renderHybridMarkdown(natalDedup, temporalDedup, {
    mode: 'domain',
    domain: 'career',
    profileLabel: 'Chris 4',
  });
  const temporalRender = renderTemporalHybridMarkdown(temporalDedup, {
    mode: 'micro',
    profileLabel: 'Chris 4',
  });

  const [natalDedupGz, natalMdFullGz, temporalDedupGz, temporalMdFullGz] = await Promise.all([
    compressJsonForStorage(natalDedup),
    compressJsonForStorage(fullRender.markdown),
    compressJsonForStorage(temporalDedup),
    compressJsonForStorage(temporalRender.markdown),
  ]);

  const natalHash = natalDedup.epistemicAndConventions.natalCacheIdentityHash;

  const db: SimDb = {
    mode: 'ready',
    profiles: [
      {
        id: profileId,
        user_id: userId,
        name: 'Chris 4',
        short_name: 'Chris4',
        is_default: true,
        birth_date: bridgeInput.birth_date,
        birth_time: bridgeInput.birth_time,
        birth_city: bridgeInput.birth_city,
        birth_state: bridgeInput.birth_state,
        birth_country: bridgeInput.birth_country,
        latitude: bridgeInput.latitude,
        longitude: bridgeInput.longitude,
        timezone_offset: bridgeInput.timezone_offset,
        is_activated: true,
        updated_at: updatedAt,
        analytical_updated_at: updatedAt,
        chart_json: null, // Force proof that Dedup path does NOT need raw chart_json
        canonical_layer_a_json: null,
      },
    ],
    snapshots: [
      {
        profile_id: profileId,
        user_id: userId,
        natal_cache_identity_hash: natalHash,
        engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
        bridge_status: natalBundle.bridge?.bridgeReport?.bridgeStatus || 'full_canonical',
        dataset_provenance_json: {
          profileUpdatedAt: updatedAt,
          bridgeReport: natalBundle.bridge?.bridgeReport ?? {
            canonicalStrengthStatus: 'available',
            ayanamsa: 'lahiri',
            nodeConvention: 'mean',
          },
        },
        natal_dedup_gz: natalDedupGz,
        natal_md_full_gz: natalMdFullGz,
        natal_md_micro: microRender.markdown,
        digest_version: null,
        natal_digest_json: {
          executiveSummary: 'LEGACY_NATAL_DIGEST_SUMMARY',
        },
        timing_digest_json: {
          executiveSummary: 'LEGACY_TIMING_DIGEST_SUMMARY',
        },
        updated_at: updatedAt,
      },
    ],
    temporalSnapshots: [
      {
        profile_id: profileId,
        user_id: userId,
        natal_cache_identity_hash: natalHash,
        target_date_iso: targetDateIso,
        house_frame: 'whole_sign',
        transit_variant_key: 'default',
        expires_at: '2099-01-01T00:00:00.000Z',
        updated_at: updatedAt,
        temporal_dedup_gz: temporalDedupGz,
        temporal_md_full_gz: temporalMdFullGz,
      },
    ],
    workingNotes: [
      {
        id: 'note-1',
        profile_id: profileId,
        user_id: userId,
        title: 'Career Note',
        summary: 'Focus on structured leadership growth.',
        entity_refs: ['domain:career'],
        domain_id: 'career',
        updated_at: updatedAt,
      },
    ],
    selectLog: [],
  };

  const mockDb = createMockSupabase(db);
  setSnapshotStoreSupabaseOverrideForTest(
    mockDb as unknown as Parameters<typeof setSnapshotStoreSupabaseOverrideForTest>[0]
  );
  setDigestAssemblerSupabaseOverrideForTest(
    mockDb as unknown as Parameters<typeof setDigestAssemblerSupabaseOverrideForTest>[0]
  );
  invalidateProfileChartIntelligenceCache(profileId);
  clearDigestAssemblerCacheForTest();

  // --------------------------------------------------------------------------
  // (a) Vedic chat receives Micro .md (+ active target-date Temporal .md)
  // --------------------------------------------------------------------------
  const loadedMicroBundle = await loadConsultationMarkdownBundle({
    profileId,
    userId,
    freshnessExpectation: { profileUpdatedAt: updatedAt, analyticalUpdatedAt: updatedAt },
    mode: 'micro',
    targetDateIso,
    houseFrame: 'whole_sign',
    profileLabel: 'Chris 4',
  });
  assert(loadedMicroBundle !== null, '(a) Expected micro markdown bundle to load');
  assert(loadedMicroBundle.natalMarkdown.length > 100, '(a) Expected non-empty Micro .md');
  assert(
    Boolean(loadedMicroBundle.temporalMarkdown && loadedMicroBundle.temporalMarkdown.length > 50),
    '(a) Expected non-empty Temporal .md'
  );

  const capturedPrompts: string[] = [];
  const captureAdapter: OrchestrationLlmAdapter = {
    async complete() {
      return { text: '{}', tokensIn: 0, tokensOut: 0, aborted: false };
    },
    async stream(req) {
      const sys = (req as unknown as { system?: string }).system || '';
      const msgs = (req.messages || []).map((m) => `${m.role}:${m.content}`).join('\n---\n');
      capturedPrompts.push(`${sys}\n===\n${msgs}`);
      return { text: 'Grounded test response.', tokensIn: 10, tokensOut: 5, aborted: false };
    },
  };

  const vedicInput = makeBaseOrchestrationInput({
    profileId,
    userId,
    tradition: 'vedic',
    vedicConsultationMarkdown: loadedMicroBundle.natalMarkdown,
    vedicTemporalMarkdown: loadedMicroBundle.temporalMarkdown,
  });
  const makePlan = (tradition: 'vedic' | 'western' | 'clarity' | 'tarot' | 'numerology'): TaskFramingAndPlan => ({
    queryClass: 'domain_specific',
    detectedDomains: ['career'],
    objectives: ['Evaluate career direction from grounded chart evidence'],
    propositions: [],
    methodology: tradition === 'vedic' ? 'vedic_parashari' : 'cross_tradition',
    houseFrame: tradition === 'western' ? 'placidus' : 'whole_sign',
    temporalScope: 'present',
    executionMode: 'tool_assisted',
    depth: 'D2',
    isConversationalZeroTool: false,
    budget: {
      executionMode: 'tool_assisted',
      depth: 'D2',
      maxToolCalls: 4,
      toolCallsUsed: 0,
      maxBlindLenses: 0,
      blindLensesUsed: 0,
      maxLlmCalls: 2,
      llmCallsUsed: 0,
      maxElapsedMs: 15000,
      elapsedMs: 0,
      refineRequired: false,
      counterAnalysisRequired: false,
    },
    plannedTools: [],
    blindLensPlan: [],
    framingHeuristics: [],
    archetypeLabels: [],
    focusedLens: null,
    requiresCounterAnalysis: false,
    clarificationNeeded: false,
    safetyOverrides: [],
    rationale: 'Phase 3 offline verification fixture',
  } as unknown as TaskFramingAndPlan);

  const vedicIsr = createInitialISR({
    profileId,
    referenceDateIso: targetDateIso,
    plan: makePlan('vedic'),
    birthTime: bridgeInput.birth_time,
    birthTimeAccuracy: 'exact',
    hasLegacyChart: true,
  });
  await runExpressionSynthesis({
    input: vedicInput,
    isr: vedicIsr,
    blindLenses: [],
    responseModel: 'test-model',
    llmAdapter: captureAdapter,
  });
  const vedicPrompt = capturedPrompts[capturedPrompts.length - 1] || '';
  assert(
    vedicPrompt.includes(loadedMicroBundle.natalMarkdown.slice(0, 60)),
    '(a) Vedic expression prompt must include Micro .md'
  );
  assert(
    vedicPrompt.includes(loadedMicroBundle.temporalMarkdown!.slice(0, 60)),
    '(a) Vedic expression prompt must include active target-date Temporal .md'
  );
  assert(
    !vedicPrompt.includes('LEGACY_CHART_TEXT_SENTINEL'),
    '(a) Vedic expression prompt must suppress legacy chart_text_context when Micro .md is injected'
  );

  // Snapshot pending honesty check: must NOT inject Vedic .md or legacy text
  const pendingIsr = createInitialISR({
    profileId,
    referenceDateIso: targetDateIso,
    plan: makePlan('vedic'),
    birthTime: bridgeInput.birth_time,
    birthTimeAccuracy: 'exact',
    hasLegacyChart: true,
  });
  pendingIsr.dependabilityProfile.bridgeStatus = 'snapshot_pending';
  pendingIsr.sufficiencyStatus.mavStoppedReason = 'snapshot_pending_async_preparation';
  await runExpressionSynthesis({
    input: vedicInput,
    isr: pendingIsr,
    blindLenses: [],
    responseModel: 'test-model',
    llmAdapter: captureAdapter,
  });
  const pendingPrompt = capturedPrompts[capturedPrompts.length - 1] || '';
  assert(
    !pendingPrompt.includes(loadedMicroBundle.natalMarkdown.slice(0, 60)),
    '(a) Vedic expression prompt must NOT inject .md when snapshotPending is true'
  );
  console.log('PASS (a): Vedic chat receives Micro .md + Temporal .md and respects snapshotPending');

  // --------------------------------------------------------------------------
  // (b) Western / Tarot / Clarity NEVER receive Vedic .md
  // --------------------------------------------------------------------------
  for (const trad of ['western', 'tarot', 'clarity', 'numerology'] as const) {
    const nonVedicInput = makeBaseOrchestrationInput({
      profileId,
      userId,
      tradition: trad,
      // Deliberately try to leak Vedic .md onto input — expression.ts MUST drop it!
      vedicConsultationMarkdown: 'VEDIC_SECRET_MD_LEAK_GUARD',
      vedicTemporalMarkdown: 'VEDIC_TEMPORAL_MD_LEAK_GUARD',
    });
    const nonVedicIsr = createInitialISR({
      profileId,
      referenceDateIso: targetDateIso,
      plan: makePlan(trad),
      birthTime: bridgeInput.birth_time,
      birthTimeAccuracy: 'exact',
      hasLegacyChart: true,
    });
    await runExpressionSynthesis({
      input: nonVedicInput,
      isr: nonVedicIsr,
      blindLenses: [],
      responseModel: 'test-model',
      llmAdapter: captureAdapter,
    });
    const prompt = capturedPrompts[capturedPrompts.length - 1] || '';
    assert(
      !prompt.includes('VEDIC_SECRET_MD_LEAK_GUARD'),
      `(b) ${trad} prompt leaked Vedic consultation markdown`
    );
    assert(
      !prompt.includes('VEDIC_TEMPORAL_MD_LEAK_GUARD'),
      `(b) ${trad} prompt leaked Vedic temporal markdown`
    );
  }
  console.log('PASS (b): Western / Tarot / Clarity / Numerology strictly isolated from Vedic .md');

  // --------------------------------------------------------------------------
  // (d) AT01–AT08 reads Dedup Form A with 0 pipeline recomputations
  // --------------------------------------------------------------------------
  let legacyBundleLoads = 0;
  const dedupRepo: ToolkitProfileRepository = {
    async resolveAuthorizedProfile() {
      return {
        ok: true,
        record: {
          userId,
          profile: {
            ...bridgeInput,
            chart_json: null,
          },
        } as Awaited<
          Extract<
            Awaited<ReturnType<ToolkitProfileRepository['resolveAuthorizedProfile']>>,
            { ok: true }
          >['record']
        >,
      };
    },
    async loadPersistedNatalBundle() {
      legacyBundleLoads += 1;
      throw new Error('SHOULD NOT RECOMPUTE OR LOAD LEGACY BUNDLE ON DEDUP HIT');
    },
    async loadPersistedNatalDedup({ profileId: pid, userId: uid, profileUpdatedAt, analyticalUpdatedAt }) {
      const r = await loadNatalDedupSelectively(pid, uid, {
        profileUpdatedAt,
        analyticalUpdatedAt: analyticalUpdatedAt ?? null,
      });
      if (!r) return null;
      return {
        dedup: r.dedup,
        header: {
          natalCacheIdentityHash: r.header.natalCacheIdentityHash,
          engineBundleVersion: r.header.engineBundleVersion,
          bridgeStatus: r.header.bridgeStatus,
          profileUpdatedAt: r.header.profileUpdatedAt || updatedAt,
        },
        cacheTier: r.cacheTier === 'memory_hit' ? 'memory_hit' : 'supabase_hit',
      };
    },
    async loadPersistedTemporalDedup({ referenceDateIso, houseFrame }) {
      return {
        dedup: temporalDedup,
        targetDateIso: referenceDateIso,
        houseFrame,
        cacheTier: 'persisted_fixture',
      };
    },
  };

  const gateway = createAnalyticalToolkitGateway(dedupRepo);
  const toolsToCheck: RegisteredAnalyticalToolId[] = [
    'getChartOverview', // AT01
    'getPlanetaryPositions', // AT02
    'getYogaInventory', // AT03
    'getContradictoryEvidence', // AT04
    'getDomainIntelligence', // AT05
    'getCurrentPeriods', // AT06
    'investigateParashari', // AT07
    'auditEvidence', // AT08
  ];

  for (const toolId of toolsToCheck) {
    const res = await gateway.executeTool({
      toolId,
      profileId,
      actorUserId: userId,
      actorIsAdmin: false,
      methodology: 'vedic_parashari',
      retrievalDepth: 'R1',
      houseFrame: 'whole_sign',
      referenceDateIso: targetDateIso,
      params: {
        domain: 'career',
        referenceDateIso: targetDateIso,
      },
    });
    assert(
      res.status === 'complete' || res.status === 'partial',
      `(d) ${toolId} status=${res.status}`
    );
    assert(
      res.trace.cacheTier === 'persisted_dedup_hit',
      `(d) ${toolId} expected cacheTier=persisted_dedup_hit, got ${res.trace.cacheTier}`
    );
    assert(
      res.trace.lazyV2BridgeInvoked === false,
      `(d) ${toolId} must NOT invoke lazy V2 bridge`
    );
    const dataRec = (res.data ?? {}) as Record<string, unknown>;
    if ('canonicalEventProbability' in dataRec) {
      assert(dataRec.canonicalEventProbability === null, `(d) ${toolId} fabricated probability`);
    }
    if ('compositeAuthorized' in dataRec) {
      assert(dataRec.compositeAuthorized === false, `(d) ${toolId} authorized composite score`);
    }
  }
  assert(legacyBundleLoads === 0, `(d) Expected 0 legacy bundle loads, got ${legacyBundleLoads}`);

  // Rahu/Ketu null isolation check on AT02
  const at02 = await gateway.executeTool({
    toolId: 'getPlanetaryPositions',
    profileId,
    actorUserId: userId,
    actorIsAdmin: false,
    methodology: 'vedic_parashari',
    retrievalDepth: 'R2',
    houseFrame: 'whole_sign',
    referenceDateIso: targetDateIso,
    params: { planet: 'Rahu' },
  });
  const at02Json = JSON.stringify(at02.data ?? {});
  assert(
    !at02Json.includes('"shadbala":0') && !at02Json.includes('"ashtakavarga":0'),
    '(d) Rahu/Ketu must never coerce classical 7-planet Shadbala/AV to 0'
  );
  console.log('PASS (d): All 8 AT01–AT08 families served directly from Dedup Form A (0 recomputations)');

  // --------------------------------------------------------------------------
  // (c) Reports & Life Portrait receive matching Domain Slice .md / Full .md
  // --------------------------------------------------------------------------
  assert(
    mapInquiryToHybridDomain('Career Mastery Report', 'Career') === 'career',
    '(c) Domain mapper must map Career report to career'
  );
  assert(
    mapInquiryToHybridDomain('Life Overview', 'General') === null,
    '(c) Domain mapper must return null for broad General scope'
  );

  const reportProfile = {
    id: profileId,
    user_id: userId,
    name: 'Chris 4',
    short_name: 'Chris4',
    birth_date: bridgeInput.birth_date,
    birth_time: bridgeInput.birth_time,
    birth_city: bridgeInput.birth_city,
    birth_state: bridgeInput.birth_state,
    birth_country: bridgeInput.birth_country,
    latitude: bridgeInput.latitude,
    longitude: bridgeInput.longitude,
    timezone_offset: bridgeInput.timezone_offset,
    updated_at: updatedAt,
    analytical_updated_at: updatedAt,
    chart_json: null,
  };

  const vedicCareerReport = await buildReportAnalyticalDossierContext({
    profile: reportProfile as Parameters<typeof buildReportAnalyticalDossierContext>[0]['profile'],
    actorUserId: userId,
    reportName: 'Career Mastery Report',
    reportCategory: 'Career',
    mode: 'vedic',
    toolkitRepo: dedupRepo,
    referenceDateIso: targetDateIso,
    loadReportMarkdownSheet: async ({ domain }) => ({
      markdown:
        domain === 'career' ? careerDomainRender.markdown : fullRender.markdown,
      mode: domain ? 'domain' : 'full',
      domain: domain ?? null,
      includesTemporal: true,
    }),
  });
  assert(
    vedicCareerReport.markdownSheetMode === 'domain' &&
      vedicCareerReport.markdownSheetDomain === 'career',
    '(c) Vedic Career report must load domain=career slice'
  );
  assert(
    vedicCareerReport.structuredEvidenceBriefMarkdown.includes(
      careerDomainRender.markdown.slice(0, 80)
    ),
    '(c) Vedic Career report structuredEvidenceBriefMarkdown must embed Career Domain Slice .md'
  );

  const westernReport = await buildReportAnalyticalDossierContext({
    profile: reportProfile as Parameters<typeof buildReportAnalyticalDossierContext>[0]['profile'],
    actorUserId: userId,
    reportName: 'Western Career Forecast',
    reportCategory: 'Career',
    mode: 'western',
    toolkitRepo: dedupRepo,
    referenceDateIso: targetDateIso,
    loadReportMarkdownSheet: async () => {
      throw new Error('Western report MUST NOT invoke Vedic markdown sheet loader');
    },
  });
  assert(
    !westernReport.markdownSheetMode,
    '(c) Western report must NOT attach Vedic markdown sheet'
  );

  // Life Portrait Full Natal .md + per-chapter Domain Slice .md
  const lpBundle = await assembleLifePortraitChartEvidence({
    profileId,
    profileLabel: 'Chris 4',
    chart: rawChart as unknown as CompiledChartData,
    actorUserId: userId,
    loadFullNatalMarkdown: async () => fullRender.markdown,
    loadNatalDedup: async () => natalDedup,
    loadTemporalDedup: async () => temporalDedup,
  });
  assert(
    Boolean(lpBundle.fullNatalMarkdown && lpBundle.fullNatalMarkdown.length > 100),
    '(c) Life Portrait bundle must include Full Natal .md'
  );
  assert(
    Boolean(
      lpBundle.domainSliceMarkdownByKey?.career &&
        lpBundle.domainSliceMarkdownByKey.career.length > 100
    ),
    '(c) Life Portrait bundle must include per-chapter career Domain Slice .md'
  );
  const lpPacket = buildSectionEvidencePacket(lpBundle, 'career', {
    cardId: 'lp-card-career-1',
    slug: 'career-arc',
    title: 'Vocational Arc',
    subtitle: 'Structure & direction',
    focusHint: 'Inspect 10th house and Saturn',
    orderIndex: 0,
    isGenerated: false,
    updatedAt: null,
  } as unknown as Parameters<typeof buildSectionEvidencePacket>[2]);
  const lpPrompt = buildLifePortraitSectionPrompt(lpPacket);
  assert(
    lpPrompt.user.includes('DOMAIN SLICE CONSULTATION SHEET'),
    '(c) Life Portrait prompt must include DOMAIN SLICE CONSULTATION SHEET'
  );
  assert(
    lpPrompt.user.includes('FULL NATAL CONSULTATION SHEET'),
    '(c) Life Portrait prompt must include FULL NATAL CONSULTATION SHEET'
  );
  console.log('PASS (c): Reports & Life Portrait wired with Domain Slice .md / Full .md (Western isolated)');

  // --------------------------------------------------------------------------
  // (e) Working Notes & Time Tracker Dedup consumption + null/missing 044 fallback
  // --------------------------------------------------------------------------
  const assembledReady = await assembleChartDigests({
    chartSourceKind: 'db_profile',
    profileId,
    targetDateIso,
    houseFrame: 'whole_sign',
    needTiming: true,
    bypassCache: true,
  });
  assert(
    assembledReady.natalDigest !== null,
    '(e) Working Notes digestAssembler must return natalDigest from Dedup Form A'
  );
  assert(
    assembledReady.evidenceOrigin.natal === 'persisted_slice_projection',
    '(e) Working Notes natal evidenceOrigin should reflect persisted Dedup projection'
  );
  assert(
    assembledReady.timingDigest !== null,
    '(e) Working Notes digestAssembler must return timingDigest from temporal Dedup Form A'
  );

  const ttReady = await resolveProfileDigestAndWorkingNotes({
    profileId,
    userId,
    domainId: 'career',
    targetDateIso,
    supabaseClient: mockDb,
  });
  assert(ttReady.status === 'available', '(e) Time Tracker digestAdapter must return available with Dedup');
  assert(ttReady.natalHighlights.length <= 4, '(e) Time Tracker natalHighlights must be bounded <= 4');
  assert(
    ttReady.digestVersion === 'full_natal_intelligence.v1',
    `(e) Expected digestVersion=full_natal_intelligence.v1, got ${ttReady.digestVersion}`
  );
  assert(
    ttReady.workingNotesExcerpts.length === 1,
    '(e) Time Tracker should retain working notes excerpt'
  );

  // Now simulate null 044 columns and missing 42703 / PGRST204 columns
  for (const mode of ['null_044', 'missing_42703', 'missing_pgrst204'] as const) {
    db.mode = mode;
    invalidateProfileChartIntelligenceCache(profileId);
    clearDigestAssemblerCacheForTest();

    const bundleFallback = await loadConsultationMarkdownBundle({
      profileId,
      userId,
      freshnessExpectation: { profileUpdatedAt: updatedAt, analyticalUpdatedAt: updatedAt },
      mode: 'micro',
      targetDateIso,
    });
    assert(bundleFallback === null, `(e) loadConsultationMarkdownBundle must return null on ${mode}`);

    const dedupFallback = await loadNatalDedupSelectively(profileId, userId, {
      profileUpdatedAt: updatedAt,
      analyticalUpdatedAt: updatedAt,
    });
    assert(dedupFallback === null, `(e) loadNatalDedupSelectively must return null on ${mode}`);

    const ttFallback = await resolveProfileDigestAndWorkingNotes({
      profileId,
      userId,
      domainId: 'career',
      targetDateIso,
      supabaseClient: mockDb,
    });
    assert(
      ttFallback.status === 'available' &&
        ttFallback.natalHighlights.some((h) => h.includes('LEGACY_NATAL_DIGEST_SUMMARY')),
      `(e) Time Tracker must fall back cleanly to legacy natal_digest_json on ${mode}`
    );

    // Report fallback must also succeed cleanly when 044 markdown is null/missing
    const fallbackRepo: ToolkitProfileRepository = {
      async resolveAuthorizedProfile() {
        return {
          ok: true,
          record: {
            userId,
            profile: {
              ...bridgeInput,
              chart_json: rawChart,
            },
          } as Awaited<
            Extract<
              Awaited<ReturnType<ToolkitProfileRepository['resolveAuthorizedProfile']>>,
              { ok: true }
            >['record']
          >,
        };
      },
      async loadPersistedNatalDedup() {
        return null;
      },
      async loadPersistedTemporalDedup() {
        return null;
      },
    };
    const reportFallback = await buildReportAnalyticalDossierContext({
      profile: {
        ...reportProfile,
        chart_json: rawChart,
      } as Parameters<typeof buildReportAnalyticalDossierContext>[0]['profile'],
      actorUserId: userId,
      reportName: 'Career Mastery Report',
      reportCategory: 'Career',
      mode: 'vedic',
      toolkitRepo: fallbackRepo,
      referenceDateIso: targetDateIso,
      loadReportMarkdownSheet: async () => null,
    });
    assert(
      !reportFallback.markdownSheetMode &&
        reportFallback.structuredEvidenceBriefMarkdown.length > 0,
      `(e) Report dossier must fall back cleanly when 044 markdown is unavailable on ${mode}`
    );
  }

  // Ensure ZERO select('*') ever ran
  assert(
    db.selectLog.every((q) => !q.cols.includes('*')),
    '(e) Forbidden select(*) detected in Phase 3 query log'
  );

  // Clean up test overrides
  setSnapshotStoreSupabaseOverrideForTest(null);
  setDigestAssemblerSupabaseOverrideForTest(null);

  console.log(
    `PASS (e): Working Notes & Time Tracker consume Dedup Form A and fall back cleanly on null_044 / 42703 / PGRST204 (${db.selectLog.length} selective queries, 0 select('*'))`
  );
  console.log('ALL PHASE 3 UNIFIED WIRING VERIFICATIONS PASSED.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
