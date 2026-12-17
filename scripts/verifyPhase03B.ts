/**
 * Phase 03B.1 Verification Harness — Snapshot Lifecycle & Analytical Provenance
 * (ZERO LLM / LIVE API / LIVE DB CALLS)
 *
 * Run:
 *   npx tsx scripts/verifyPhase03B.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import type { CompiledChartData } from '../server/services/chartCompiler';
import {
  buildAllNatalSlicesMap,
  buildDeterministicTransitSnapshotForDate,
  buildLineageIndex,
  buildMultiFrameSlicesMap,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  computeNatalInputRevisionHash,
  computeProfileAnalyticalRevisions,
  extractNatalTemporalCore,
  getCachedNatalBundle,
  invalidateProfileChartIntelligenceCache,
  projectChartIntelligenceSlice,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  setCachedNatalBundle,
  setCachedSnapshotRecord,
  type ChartIntelligenceSnapshotRecord,
  type SavedProfileBridgeInput,
} from '../server/services/chartIntelligence';
import {
  isProvenanceFresh,
  loadLineageEntrySelectively,
  loadNatalSliceSelectively,
  loadNatalTemporalCoreSelectively,
  loadOverviewSnapshotSelectively,
  loadSnapshotMetaHeader,
  persistSnapshotToSupabase,
  setSnapshotStoreSupabaseOverrideForTest,
} from '../server/services/chartIntelligenceSnapshotStore';
import {
  createInMemoryToolkitRepository,
  resolveOrBridgeSnapshotBundle,
} from '../server/services/analyticalToolkit';
import { executeO01O12Orchestration } from '../server/services/orchestration/orchestrator';
import { isDeterministicFactualChartLookup } from '../server/services/orchestration/framing';
import type {
  OrchestrationLlmAdapter,
  OrchestrationPolicyProfile,
  OrchestrationProfileContext,
} from '../server/services/orchestration/types';
import { sanitizeLegacyAnalyticalRules } from '../server/services/platformSettings';
import { DEFAULT_VEDIC_ANTI_CLICHE_RULES } from '../server/services/enginePromptDefaults';
import type { ResolvedOrchestrationStageModels } from '../server/services/platformSettings';
import {
  formatInspectorTraceAsMarkdown,
  prepareInspectorTraceForExport,
} from '../lib/consultationInspectorTypes';
import { buildOrchestratedInspectorTrace } from '../server/services/consultationInspector';
import {
  getConsultationInspectorLog,
  recordChatbotPipelineLog,
} from '../server/services/pipelineLogger';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

function buildSampleProfile(overrides?: Partial<SavedProfileBridgeInput>): SavedProfileBridgeInput {
  const baseChart: CompiledChartData = {
    meta: {
      name: 'Phase03B Test Subject',
      birthDate: '1991-07-18',
      birthTime: '06:42:00',
      birthPlace: 'Bengaluru, Karnataka, India',
      latitude: 12.9716,
      longitude: 77.5946,
      timezoneOffset: 5.5,
      generatedAt: '2026-10-01T00:00:00.000Z',
      ayanamsha: 'Lahiri',
      nodeConvention: 'mean',
      astrologyProvider: 'freeastrologyapi',
    },
    ascendant: {
      sign: 'Cancer',
      sign_index: 3,
      degree: 14.25,
      fullDegree: 104.25,
      nakshatra: 'Pushya',
      pada: 4,
    },
    planets: [
      { name: 'Sun', sign: 'Cancer', sign_index: 3, degree: 1.5, fullDegree: 91.5, house: 1, isRetrograde: false },
      { name: 'Moon', sign: 'Virgo', sign_index: 5, degree: 22.4, fullDegree: 172.4, house: 3, isRetrograde: false },
      { name: 'Mars', sign: 'Leo', sign_index: 4, degree: 11.1, fullDegree: 131.1, house: 2, isRetrograde: false },
      { name: 'Mercury', sign: 'Cancer', sign_index: 3, degree: 19.8, fullDegree: 109.8, house: 1, isRetrograde: false },
      { name: 'Jupiter', sign: 'Cancer', sign_index: 3, degree: 26.9, fullDegree: 116.9, house: 1, isRetrograde: false },
      { name: 'Venus', sign: 'Leo', sign_index: 4, degree: 9.2, fullDegree: 129.2, house: 2, isRetrograde: false },
      { name: 'Saturn', sign: 'Capricorn', sign_index: 9, degree: 10.6, fullDegree: 280.6, house: 7, isRetrograde: true },
      { name: 'Rahu', sign: 'Sagittarius', sign_index: 8, degree: 24.0, fullDegree: 264.0, house: 6, isRetrograde: true },
      { name: 'Ketu', sign: 'Gemini', sign_index: 2, degree: 24.0, fullDegree: 84.0, house: 12, isRetrograde: true },
    ],
  } as unknown as CompiledChartData;

  return {
    id: 'prof_03b_test',
    name: 'Phase03B Test Subject',
    short_name: 'Tester',
    is_default: true,
    birth_date: '1991-07-18',
    birth_time: '06:42:00',
    birth_city: 'Bengaluru',
    birth_state: 'Karnataka',
    birth_country: 'India',
    latitude: 12.9716,
    longitude: 77.5946,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: '2026-12-01T10:00:00.000Z',
    chart_json: baseChart,
    ...overrides,
  };
}

function createMockSupabase(initialRow?: Record<string, unknown>) {
  const rows: Array<Record<string, unknown>> = initialRow ? [initialRow] : [];
  return {
    rows,
    client: {
      async rpc(fnName: string, args: Record<string, unknown>) {
        const row = rows.find(
          (r) =>
            r.profile_id === args.p_profile_id &&
            r.user_id === args.p_user_id &&
            r.engine_bundle_version === args.p_bundle_version
        );
        if (!row) return { data: [], error: null };
        if (fnName === 'get_natal_snapshot_slice') {
          const houseFrame = String(args.p_house_frame || 'whole_sign');
          const sliceKey = String(args.p_slice_key);
          const slicesJson = (row.slices_json ?? {}) as Record<string, unknown>;
          const frameSlices = (row.frame_slices_json ?? {}) as Record<string, Record<string, unknown>>;
          const slicePayload =
            houseFrame === 'whole_sign'
              ? slicesJson[sliceKey] ?? null
              : frameSlices?.[houseFrame]?.[sliceKey] ?? slicesJson[sliceKey] ?? null;
          return {
            data: [
              {
                natal_cache_identity_hash: row.natal_cache_identity_hash,
                engine_bundle_version: row.engine_bundle_version,
                bridge_status: row.bridge_status,
                dataset_provenance_json: row.dataset_provenance_json,
                slice_payload: slicePayload,
                updated_at: row.updated_at,
              },
            ],
            error: null,
          };
        }
        if (fnName === 'get_natal_snapshot_lineage_entry') {
          const entityRef = String(args.p_entity_ref);
          const idx = (row.lineage_index_json ?? {}) as Record<string, unknown>;
          return {
            data: [
              {
                natal_cache_identity_hash: row.natal_cache_identity_hash,
                engine_bundle_version: row.engine_bundle_version,
                dataset_provenance_json: row.dataset_provenance_json,
                lineage_entry: '__codec' in idx ? idx : idx[entityRef] ?? null,
                updated_at: row.updated_at,
              },
            ],
            error: null,
          };
        }
        return { data: [], error: null };
      },
      from(table: string) {
        const filters: Array<{ op: 'eq'; col: string; val: unknown }> = [];
        let selectCols: string[] | null = null;
        const builder = {
          select(cols: string) {
            selectCols = cols.split(',').map((s) => s.trim()).filter(Boolean);
            return builder;
          },
          eq(col: string, val: unknown) {
            filters.push({ op: 'eq', col, val });
            return builder;
          },
          order() {
            return builder;
          },
          limit() {
            return builder;
          },
          async maybeSingle() {
            if (table !== 'profile_analytical_snapshots') return { data: null, error: null };
            const hit = rows.find((r) => filters.every((f) => r[f.col] === f.val)) ?? null;
            if (!hit) return { data: null, error: null };
            if (!selectCols || selectCols.includes('*')) return { data: hit, error: null };
            const out: Record<string, unknown> = {};
            for (const c of selectCols) out[c] = hit[c];
            return { data: out, error: null };
          },
          async upsert(payload: Record<string, unknown>) {
            if (table !== 'profile_analytical_snapshots') return { error: null };
            const idx = rows.findIndex(
              (r) =>
                r.profile_id === payload.profile_id &&
                r.natal_cache_identity_hash === payload.natal_cache_identity_hash &&
                r.engine_bundle_version === payload.engine_bundle_version
            );
            if (idx >= 0) rows[idx] = payload;
            else rows.push(payload);
            return { error: null };
          },
        };
        return builder;
      },
    },
  };
}

async function run(): Promise<void> {
  console.log('1. Checking analytical input revision determinism & memory/metadata invariance...');
  const base = buildSampleProfile();
  const baseRevs = computeProfileAnalyticalRevisions(base);
  assert(baseRevs.birthInputRevision.startsWith('bir_'), 'Expected bir_ prefix for birthInputRevision');
  assert(
    typeof baseRevs.chartInputRevision === 'string' && baseRevs.chartInputRevision.startsWith('cir_'),
    'Expected cir_ prefix for chartInputRevision'
  );

  // Simulate metadata / conversational-memory-only changes + updated_at bump
  const memoryUpdated = buildSampleProfile({
    name: 'Tester Renamed',
    short_name: 'Nick',
    is_default: false,
    birth_city: 'Bengaluru (Urban)',
    updated_at: '2026-12-08T18:30:00.000Z',
    // Extra non-analytical memory properties mimicking DB row payloads
    ...({
      life_context_json: { goals: ['Switch careers'], current_city: 'London' },
      deep_profile_json: { buckets: { career: ['Led product team'] } },
      analyst_notes_json: [{ summary: 'User asked about Jupiter Mahadasha' }],
    } as Record<string, unknown>),
  });
  const memRevs = computeProfileAnalyticalRevisions(memoryUpdated);
  assert(
    memRevs.birthInputRevision === baseRevs.birthInputRevision,
    'Non-analytical edits must not change birthInputRevision'
  );
  assert(
    memRevs.chartInputRevision === baseRevs.chartInputRevision,
    'Non-analytical edits must not change chartInputRevision'
  );
  assert(
    computeNatalInputRevisionHash(memoryUpdated) === computeNatalInputRevisionHash(base),
    'Combined natal input revision hash must remain stable across non-analytical edits'
  );

  console.log('2. Checking analytical edits invalidate revisions even without updated_at change...');
  const timeChanged = buildSampleProfile({ birth_time: '06:48:00' });
  assert(
    computeProfileAnalyticalRevisions(timeChanged).birthInputRevision !== baseRevs.birthInputRevision,
    'Changing birth_time must change birthInputRevision'
  );

  const coordChanged = buildSampleProfile({ latitude: 13.05 });
  assert(
    computeProfileAnalyticalRevisions(coordChanged).birthInputRevision !== baseRevs.birthInputRevision,
    'Changing latitude must change birthInputRevision'
  );

  const chartEdited = buildSampleProfile();
  const moonEntry = (chartEdited.chart_json as CompiledChartData).planets[1] as unknown as Record<
    string,
    unknown
  >;
  moonEntry.fullDegree = 173.9;
  moonEntry.degree = 23.9;
  assert(
    computeProfileAnalyticalRevisions(chartEdited).chartInputRevision !== baseRevs.chartInputRevision,
    'Changing chart_json planet longitude must change chartInputRevision'
  );

  console.log('3. Checking snapshot freshness survives updated_at bump across memory & Supabase...');
  invalidateProfileChartIntelligenceCache(base.id);
  const natalBundle = runChartIntelligenceNatalPipeline(base);
  const engine = runChartIntelligenceTemporalStage(natalBundle, {
    targetDateIso: '2026-12-08',
    transitSnapshot: buildDeterministicTransitSnapshotForDate('2026-12-08'),
  });
  const overviewProj = projectChartIntelligenceSlice(engine, 'overview', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });
  const natalSlicesRaw = buildAllNatalSlicesMap(engine);
  const natalSlices: Record<string, Record<string, unknown>> = {};
  for (const [k, v] of Object.entries(natalSlicesRaw)) {
    natalSlices[k] = { epistemic: v.epistemic, data: v.data };
  }
  const natalTemporalCore = extractNatalTemporalCore(natalBundle);
  const snapshotRecord: ChartIntelligenceSnapshotRecord = {
    profileId: base.id,
    userId: 'user_03b',
    natalCacheIdentityHash: natalBundle.natalCacheIdentityHash,
    engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
    birthInputRevision: natalBundle.birthInputRevision ?? null,
    chartInputRevision: natalBundle.chartInputRevision ?? null,
    bridgeStatus: engine.bridge.bridgeReport.bridgeStatus,
    bridgeReport: engine.bridge.bridgeReport,
    summaryProjection: overviewProj.data,
    natalSlices,
    frameSlices: buildMultiFrameSlicesMap(engine),
    natalTemporalCore,
    lineageIndex: buildLineageIndex(engine),
    updatedAtUtc: '2026-12-01T10:05:00.000Z',
  };

  const mockDb = createMockSupabase();
  setSnapshotStoreSupabaseOverrideForTest(mockDb.client as never);
  try {
    await persistSnapshotToSupabase('user_03b', base.updated_at || '', snapshotRecord);
    assert(mockDb.rows.length === 1, 'Expected persisted snapshot row in mock DB');
    const savedProv = mockDb.rows[0].dataset_provenance_json;

    // Provenance freshness must hold when updated_at changed but analytical inputs did not
    const freshAfterMemoryBump = isProvenanceFresh(savedProv, {
      profileUpdatedAt: memoryUpdated.updated_at,
      ...memRevs,
    });
    assert(
      freshAfterMemoryBump.fresh === true,
      'Snapshot provenance must stay fresh when only updated_at / memory changes'
    );

    // Provenance freshness must ALSO hold on PROFILE_META_COLUMNS (no chart_json fetched)
    const freshMetaOnly = isProvenanceFresh(savedProv, {
      profileUpdatedAt: memoryUpdated.updated_at,
      birthInputRevision: memRevs.birthInputRevision,
      chartInputRevision: null,
    });
    assert(
      freshMetaOnly.fresh === true,
      'Meta-only routes (without chart_json) must stay fresh when birthInputRevision matches'
    );

    // Provenance freshness must FAIL when analytical inputs change even if updated_at stayed identical
    const staleAfterChartEdit = isProvenanceFresh(savedProv, {
      profileUpdatedAt: base.updated_at,
      ...computeProfileAnalyticalRevisions(chartEdited),
    });
    assert(
      staleAfterChartEdit.fresh === false,
      'Snapshot provenance must invalidate when chart_json changes even with unchanged updated_at'
    );

    const staleAfterTimeEdit = isProvenanceFresh(savedProv, {
      profileUpdatedAt: base.updated_at,
      birthInputRevision: computeProfileAnalyticalRevisions(timeChanged).birthInputRevision,
      chartInputRevision: null,
    });
    assert(
      staleAfterTimeEdit.fresh === false,
      'Snapshot provenance must invalidate when birth_time changes even with unchanged updated_at'
    );

    // Cold-isolate Supabase lookup with bumped updated_at
    invalidateProfileChartIntelligenceCache(base.id);
    const coldHeader = await loadSnapshotMetaHeader(base.id, 'user_03b', {
      profileUpdatedAt: memoryUpdated.updated_at,
      birthInputRevision: memRevs.birthInputRevision,
      chartInputRevision: null,
    });
    assert(coldHeader !== null && coldHeader.chartInputRevision === baseRevs.chartInputRevision, 'Cold header must resolve');

    const coldOverview = await loadOverviewSnapshotSelectively(
      base.id,
      'user_03b',
      {
        profileUpdatedAt: memoryUpdated.updated_at,
        birthInputRevision: memRevs.birthInputRevision,
        chartInputRevision: null,
      },
      'whole_sign'
    );
    assert(coldOverview !== null, 'Cold overview snapshot must hit despite updated_at bump');

    const coldSlice = await loadNatalSliceSelectively(
      base.id,
      'user_03b',
      {
        profileUpdatedAt: memoryUpdated.updated_at,
        birthInputRevision: memRevs.birthInputRevision,
        chartInputRevision: null,
      },
      'planets',
      'whole_sign'
    );
    assert(coldSlice !== null, 'Cold natal slice must hit despite updated_at bump');

    const coldLineage = await loadLineageEntrySelectively(
      base.id,
      'user_03b',
      {
        profileUpdatedAt: memoryUpdated.updated_at,
        birthInputRevision: memRevs.birthInputRevision,
        chartInputRevision: null,
      },
      'planet:Sun'
    );
    assert(coldLineage !== null, 'Cold lineage entry must hit despite updated_at bump');

    const coldCore = await loadNatalTemporalCoreSelectively(base.id, 'user_03b', {
      profileUpdatedAt: memoryUpdated.updated_at,
      birthInputRevision: memRevs.birthInputRevision,
      chartInputRevision: null,
    });
    assert(coldCore !== null, 'Cold NatalTemporalCore must hit despite updated_at bump');

    // Warm cache must serve memoryUpdated without recomputing, and reject chartEdited even with base updated_at!
    invalidateProfileChartIntelligenceCache(base.id);
    setCachedNatalBundle(natalBundle);
    setCachedSnapshotRecord(base.updated_at || '', snapshotRecord);

    const warmHit = getCachedNatalBundle(
      base.id,
      memoryUpdated.updated_at || '',
      CHART_INTELLIGENCE_BUNDLE_VERSION,
      memRevs
    );
    assert(warmHit !== null, 'Warm natalBundle cache must hit when updated_at bumped via memory edit');

    const staleCacheBypass = getCachedNatalBundle(
      base.id,
      base.updated_at || '',
      CHART_INTELLIGENCE_BUNDLE_VERSION,
      computeProfileAnalyticalRevisions(chartEdited)
    );
    assert(
      staleCacheBypass === null,
      'Warm natalBundle cache must reject stale entry when chart_json changed without updated_at bump'
    );
  } finally {
    setSnapshotStoreSupabaseOverrideForTest(null);
  }

  console.log('4. Checking Toolkit v2UpgradeBridge stability across updated_at bumps...');
  invalidateProfileChartIntelligenceCache(base.id);
  const repo = createInMemoryToolkitRepository([
    { userId: 'user_03b', profile: memoryUpdated },
  ]);
  // Prime cache with base profile
  const firstBridge = await resolveOrBridgeSnapshotBundle({
    authorized: { userId: 'user_03b', profile: base },
    referenceDateIso: '2026-12-08',
    repository: repo,
  });
  // Resolve again with memoryUpdated (different updated_at, identical analytical inputs)
  const secondBridge = await resolveOrBridgeSnapshotBundle({
    authorized: { userId: 'user_03b', profile: memoryUpdated },
    referenceDateIso: '2026-12-08',
    repository: repo,
  });
  assert(
    secondBridge.snapshot.lazyV2BridgeInvoked === false,
    'Toolkit bridge must reuse warm natal bundle without recomputation after updated_at bump'
  );
  assert(
    secondBridge.snapshot.chartVersion === firstBridge.snapshot.chartVersion,
    'Toolkit chartVersion must remain stable across non-analytical updated_at bumps'
  );

  console.log('5. Running static audit on non-analytical updated_at writes and CF Worker purity...');
  const memoryArchivistSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/services/memoryArchivist.ts'),
    'utf8'
  );
  // Extract each function updating profiles and verify no updated_at writes in profile payloads
  const archivistFns = [
    ['extractAndPersistDeepProfileFacts', memoryArchivistSrc.slice(
      memoryArchivistSrc.indexOf('export async function extractAndPersistDeepProfileFacts'),
      memoryArchivistSrc.indexOf('export async function updateCompanionProfileMemoryAfterTurn')
    )],
    ['updateCompanionProfileMemoryAfterTurn', memoryArchivistSrc.slice(
      memoryArchivistSrc.indexOf('export async function updateCompanionProfileMemoryAfterTurn'),
      memoryArchivistSrc.indexOf('async function updateSilentUserIntelligence')
    )],
    ['rebuildProfileMemory', memoryArchivistSrc.slice(
      memoryArchivistSrc.indexOf('export async function rebuildProfileMemory'),
      memoryArchivistSrc.indexOf('export async function compactConversationThreadMemory')
    )],
    ['extractAndPersistCouncilAnalystNotes', memoryArchivistSrc.slice(
      memoryArchivistSrc.indexOf('export async function extractAndPersistCouncilAnalystNotes'),
      memoryArchivistSrc.indexOf('// COMPANIONS v2:')
    )],
    ['updateUserMemorySnapshot', memoryArchivistSrc.slice(
      memoryArchivistSrc.indexOf("if (defaultProf && (patch.livingContext !== undefined"),
      memoryArchivistSrc.indexOf('return getUserMemorySnapshot(userId);')
    )],
  ] as const;

  for (const [fnName, body] of archivistFns) {
    // Strip the `users` table update block in extractAndPersistDeepProfileFacts
    const cleaned = body.replace(/if \(isSelfUserTarget[\s\S]*?return stressAreas;/g, '');
    assert(
      !/updated_at\s*:/.test(cleaned),
      `${fnName} must not bump profiles.updated_at on conversational memory writes`
    );
  }

  const profilesSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/routes/profiles.ts'),
    'utf8'
  );
  const lifeContextHandler = profilesSrc.slice(
    profilesSrc.indexOf("router.patch('/:id/life-context'"),
    profilesSrc.indexOf("router.post('/:id/recompute-dossier'")
  );
  const lifeContextProfileOnly = lifeContextHandler.replace(
    /if \(existing\.is_default === true\)[\s\S]*?res\.json\(/,
    'res.json('
  );
  assert(
    !/updated_at\s*:/.test(lifeContextProfileOnly),
    'PATCH /api/profiles/:id/life-context must not bump profiles.updated_at'
  );

  const patchProfileHandler = profilesSrc.slice(
    profilesSrc.indexOf("router.patch('/:id', requireAuth"),
    profilesSrc.indexOf("router.post('/:id/activate'")
  );
  assert(
    !/const updates:\s*Record<string,\s*unknown>\s*=\s*\{\s*updated_at/.test(patchProfileHandler),
    'PATCH /api/profiles/:id must not unconditionally initialize updates.updated_at'
  );

  // Verify CF Worker purity in chartIntelligence, analyticalToolkit & orchestration
  const pureDirs = [
    path.resolve(process.cwd(), 'server/services/chartIntelligence'),
    path.resolve(process.cwd(), 'server/services/analyticalToolkit'),
    path.resolve(process.cwd(), 'server/services/orchestration'),
  ];
  for (const dir of pureDirs) {
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.ts')) continue;
      const content = fs.readFileSync(path.join(dir, file), 'utf8');
      assert(
        !/from\s+['"]node:/.test(content),
        `Pure Web-standard module ${file} must not import node:*`
      );
    }
  }

  console.log('6. Checking deterministic factual D1 lookup vs D2+ promotion...');
  assert(
    isDeterministicFactualChartLookup('which dasha am I currently running') === true,
    '"which dasha am I currently running" must classify as deterministic factual lookup'
  );
  assert(
    isDeterministicFactualChartLookup('What is my Moon sign and Nakshatra?') === true,
    '"What is my Moon sign and Nakshatra?" must classify as deterministic factual lookup'
  );
  assert(
    isDeterministicFactualChartLookup('Compare my career timing vs marriage stability and check Shadbala and D9') === false,
    'Substantive multi-system query must NOT classify as deterministic factual lookup'
  );

  const stageModels: ResolvedOrchestrationStageModels = {
    framing: 'deepseek/deepseek-utility-mock',
    investigation: 'deepseek/deepseek-v4.1-flash-1017',
    counter_analysis: 'deepseek/deepseek-v4.1-flash-1017',
    refine: 'deepseek/deepseek-v4.1-flash-1017',
    response_synthesis: 'deepseek/deepseek-v4.1-flash-1017',
    memory_extraction: 'deepseek/deepseek-utility-mock',
  };
  const makePolicy = (
    overrides?: Partial<OrchestrationPolicyProfile>
  ): OrchestrationPolicyProfile => ({
    pillar: 'council',
    actorSlug: 'vedic_astrologer',
    actorDisplayName: 'Vedic astrologer',
    tradition: 'vedic',
    constitutionPrompt: 'Cosmic Council grounded constitution.',
    realismBaselinePrompt: '',
    empathyGuardrailPrompt: 'Stay grounded and calm.',
    conversationalRulesPrompt: 'Use plain English.',
    verificationMode: 'council_vedic',
    methodologicalDirectives: ['Respect K08 and K10 boundaries.'],
    specialistExpertise: 'Unified Parashari, KP, and Jaimini Jyotish synthesis.',
    signatureMethodology: 'Cross-system Vedic timing verification.',
    investigationStrategy: 'Check D1 promise, divisional confirmation, and active Dasha.',
    refinementPhilosophy: 'Preserve contradictions honestly.',
    astrologyEntryRule: 'contextual_invite',
    astrologicalMemoryMode: 'shared',
    advisoryMode: 'esoteric_guide',
    executionMode: 'adaptive_multipass',
    verifyContradictions: true,
    temperature: 0.4,
    coreIdentityCapsule: 'Calm, empathetic Vedic strategist.',
    characterVoiceBlock: 'Speak clearly across the table.',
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
    outputSlug: 'structured',
    languageSlug: 'English',
    turnCount: 0,
    ...overrides,
  });

  const makeMockLlm = (): OrchestrationLlmAdapter => ({
    async complete(input) {
      if (input.stage === 'framing') {
        return {
          text: JSON.stringify({ objectives: ['Check active chart question'] }),
          tokensIn: 50,
          tokensOut: 20,
          finishReason: 'stop',
        };
      }
      return {
        text: 'Analysis completed cleanly.',
        tokensIn: 40,
        tokensOut: 20,
        finishReason: 'stop',
      };
    },
    async stream(input) {
      const reply = 'Verified response delivered calmly.';
      input.onChunk(reply);
      return {
        text: reply,
        tokensIn: 120,
        tokensOut: 25,
        finishReason: 'stop',
      };
    },
  });

  const warmProfile = buildSampleProfile({ id: 'prof_03b2_warm' });
  invalidateProfileChartIntelligenceCache(warmProfile.id);
  const warmRepo = createInMemoryToolkitRepository([
    { userId: 'user_03b', profile: warmProfile, hasExistingSnapshot: true },
  ]);
  const warmProfileCtx: OrchestrationProfileContext = {
    id: warmProfile.id,
    name: warmProfile.name,
    short_name: warmProfile.short_name,
    birth_date: warmProfile.birth_date,
    birth_time: warmProfile.birth_time,
    birth_city: warmProfile.birth_city,
    birth_country: warmProfile.birth_country,
    latitude: typeof warmProfile.latitude === 'number' ? warmProfile.latitude : Number(warmProfile.latitude ?? 12.9716),
    longitude: typeof warmProfile.longitude === 'number' ? warmProfile.longitude : Number(warmProfile.longitude ?? 77.5946),
    timezone_offset: typeof warmProfile.timezone_offset === 'number' ? warmProfile.timezone_offset : Number(warmProfile.timezone_offset ?? 5.5),
    chart_json: warmProfile.chart_json as unknown as OrchestrationProfileContext['chart_json'],
  };

  const warmDashaRes = await executeO01O12Orchestration({
    actorUserId: 'user_03b',
    profile: warmProfileCtx,
    userPrompt: 'which dasha am I currently running',
    historyMessages: [],
    referenceDateIso: '2026-12-08',
    policy: makePolicy(),
    stageModels,
    maxOutputTokens: 1200,
    toolkitRepository: warmRepo,
    legacyChartContextText: 'SHOULD_NEVER_INJECT_LEGACY_CHART_JSON_DUMP',
    llmAdapter: makeMockLlm(),
    abortSignal: new AbortController().signal,
    onChunk: () => {},
  });
  assert(
    warmDashaRes.plan?.isDeterministicFactualChartLookup === true,
    'Expected isDeterministicFactualChartLookup=true on warm dasha turn'
  );
  assert(warmDashaRes.telemetry.depth === 'D1', `Expected D1 depth, got ${warmDashaRes.telemetry.depth}`);
  assert(
    warmDashaRes.telemetry.toolsExecutedList?.some((t) => t.toolId === 'getChartOverview') &&
      warmDashaRes.telemetry.toolsExecutedList?.some((t) => t.toolId === 'getCurrentPeriods'),
    'Expected getChartOverview + getCurrentPeriods execution on factual dasha lookup'
  );
  assert(
    warmDashaRes.isr.establishedFindings.length > 0,
    'Expected healthy ISR findings when warm snapshot exists'
  );
  assert(
    !warmDashaRes.expressSystemPrompt.includes('SHOULD_NEVER_INJECT_LEGACY_CHART_JSON_DUMP'),
    'Healthy ISR findings must never inject legacy chart_json dump'
  );

  console.log('7. Checking CLOUDFLARE_WORKER=1 snapshot_pending States 2 & 3...');
  const prevCfWorker = process.env.CLOUDFLARE_WORKER;
  process.env.CLOUDFLARE_WORKER = '1';
  try {
    const coldProfile = buildSampleProfile({ id: 'prof_03b2_cold_cf' });
    invalidateProfileChartIntelligenceCache(coldProfile.id);
    const coldBaseRepo = createInMemoryToolkitRepository([
      { userId: 'user_03b', profile: coldProfile, hasExistingSnapshot: false },
    ]);
    let enqueueCalled = 0;
    const coldRepo = {
      ...coldBaseRepo,
      async enqueuePreparationIfMissing() {
        enqueueCalled += 1;
        return true;
      },
    };
    const coldProfileCtx: OrchestrationProfileContext = {
      ...warmProfileCtx,
      id: coldProfile.id,
    };

    // State 2: Deterministic factual lookup under snapshot_pending
    const coldDashaRes = await executeO01O12Orchestration({
      actorUserId: 'user_03b',
      profile: coldProfileCtx,
      userPrompt: 'which dasha am I currently running',
      historyMessages: [],
      referenceDateIso: '2026-12-08',
      policy: makePolicy(),
      stageModels,
      maxOutputTokens: 1200,
      toolkitRepository: coldRepo,
      legacyChartContextText: 'SHOULD_NEVER_INJECT_RAW_12K_DUMP',
      llmAdapter: makeMockLlm(),
      abortSignal: new AbortController().signal,
      onChunk: () => {},
    });
    assert(
      enqueueCalled > 0,
      'Missing snapshot on CLOUDFLARE_WORKER=1 must trigger background enqueuePreparationIfMissing'
    );
    assert(
      coldDashaRes.telemetry.bridgeStatus === 'snapshot_pending',
      `Expected bridgeStatus=snapshot_pending, got ${coldDashaRes.telemetry.bridgeStatus}`
    );
    assert(
      coldDashaRes.expressSystemPrompt.includes('VERIFIED BASIC FACTUAL CHART LOOKUP'),
      'State 2 must supply VERIFIED BASIC FACTUAL CHART LOOKUP'
    );
    assert(
      coldDashaRes.expressSystemPrompt.includes('Mahadasha') &&
        coldDashaRes.expressSystemPrompt.includes('Antardasha'),
      'State 2 factual lookup must compute Vimshottari MD/AD from verified Moon'
    );
    const factualDataIdx = coldDashaRes.expressSystemPrompt.indexOf('D1 Sidereal Planetary Placements');
    assert(factualDataIdx > 0, 'State 2 factual lookup must include D1 Sidereal Planetary Placements');
    const factualDataSlice = coldDashaRes.expressSystemPrompt.slice(factualDataIdx);
    assert(
      !coldDashaRes.expressSystemPrompt.includes('SHOULD_NEVER_INJECT_RAW_12K_DUMP') &&
        !/\b(shadbala|ashtakavarga|lalKitab|vargas_d1_d60|kpCusps|subLord)\b/i.test(factualDataSlice),
      'State 2 factual block must strictly exclude Shadbala/Ashtakavarga/Lal Kitab/Vargas/KP data'
    );

    // State 3: Substantive analytical query under snapshot_pending
    invalidateProfileChartIntelligenceCache(coldProfile.id);
    const coldSubstantiveRes = await executeO01O12Orchestration({
      actorUserId: 'user_03b',
      profile: coldProfileCtx,
      userPrompt: 'Compare my career timing vs marriage stability and check Shadbala and D9',
      historyMessages: [],
      referenceDateIso: '2026-12-08',
      policy: makePolicy(),
      stageModels,
      maxOutputTokens: 1600,
      toolkitRepository: coldRepo,
      legacyChartContextText: 'VERIFIED CANONICAL VEDIC CHART JSON SHOULD_NOT_DUMP',
      llmAdapter: makeMockLlm(),
      abortSignal: new AbortController().signal,
      onChunk: () => {},
    });
    assert(
      coldSubstantiveRes.telemetry.bridgeStatus === 'snapshot_pending',
      `Expected substantive cold bridgeStatus=snapshot_pending, got ${coldSubstantiveRes.telemetry.bridgeStatus}`
    );
    assert(
      coldSubstantiveRes.expressSystemPrompt.includes('ANALYTICAL SNAPSHOT STATUS — PENDING BACKGROUND PREPARATION'),
      'State 3 must inject explicit pending background preparation boundary'
    );
    assert(
      !coldSubstantiveRes.expressSystemPrompt.includes('VERIFIED CANONICAL VEDIC CHART JSON') &&
        !coldSubstantiveRes.expressSystemPrompt.includes('SHOULD_NOT_DUMP'),
      'State 3 must NEVER fall back to legacy 12k chart_json dump'
    );
  } finally {
    if (prevCfWorker === undefined) delete process.env.CLOUDFLARE_WORKER;
    else process.env.CLOUDFLARE_WORKER = prevCfWorker;
  }

  console.log('8. Checking prompt sanitization & deduplication invariants...');
  const dirtyPrompt = [
    'RULE #1 (Legacy Conflicting Format):',
    'STRUCTURE OF RESPONSE:',
    ':::prediction',
    'Always provide direct reading.',
    ':::',
    'End every reply with [CONFIDENCE: 85%].',
    'If the data only provides Mahadashas, always calculate approximate Antardashas using standard proportions.',
    'Append [FOLLOWUP] with 5 questions at the bottom.',
    '',
    'RULE #2 (Persona Voice):',
    'Warm, calm, human tone across every turn.',
    '',
    DEFAULT_VEDIC_ANTI_CLICHE_RULES,
  ].join('\n');
  const sanitized = sanitizeLegacyAnalyticalRules(dirtyPrompt);
  assert(
    sanitized.includes('Warm, calm, human tone across every turn.'),
    'Sanitizer must preserve companion/astrologer personality & tone rules'
  );
  assert(
    !/\[CONFIDENCE/i.test(sanitized) &&
      !/calculate approximate Antardashas/i.test(sanitized) &&
      !/\[FOLLOWUP\]/i.test(sanitized),
    'Sanitizer must strip conflicting [CONFIDENCE], calculate approximate Antardashas, and [FOLLOWUP] directives'
  );
  assert(
    !/^:::prediction$/m.test(sanitized),
    'Sanitizer must strip :::prediction directive blocks'
  );
  assert(
    sanitized.includes('NEVER start with "Prediction", "Prediction:", ":::prediction", ":::analysis"'),
    'Sanitizer must preserve explicit NEVER negative guardrails'
  );
  assert(
    !/RULE #1 \(Legacy Conflicting Format\):/.test(sanitized),
    'Sanitizer must drop orphaned RULE #N headers whose body was completely stripped'
  );

  const geminiOrchSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/services/geminiOrchestrator.ts'),
    'utf8'
  );
  const councilDirectivesSlice = geminiOrchSrc.slice(
    geminiOrchSrc.indexOf('const councilDirectives: string[] = ['),
    geminiOrchSrc.indexOf('const councilPolicy: OrchestrationPolicyProfile = {')
  );
  assert(
    !councilDirectivesSlice.includes('sanitizedGuideRules') &&
      !councilDirectivesSlice.includes('combined_rules_text'),
    'geminiOrchestrator must NOT duplicate guideCfg.combined_rules_text inside councilDirectives (already passed via conversationalRulesPrompt)'
  );

  console.log('9. Checking Western dossier safety invariant...');
  const westernRes = await executeO01O12Orchestration({
    actorUserId: 'user_03b',
    profile: warmProfileCtx,
    userPrompt: 'How do my Western transits shape my career this quarter?',
    historyMessages: [],
    referenceDateIso: '2026-12-08',
    policy: makePolicy({
      tradition: 'western',
      verificationMode: 'council_western',
      actorSlug: 'western_astrologer',
      actorDisplayName: 'Western astrologer',
      chartAccess: {
        vedic: false,
        western: true,
        tarot: false,
        numerology: false,
        past_life: false,
        council_notes: false,
      },
    }),
    stageModels,
    maxOutputTokens: 1600,
    toolkitRepository: warmRepo,
    legacyChartContextText: 'WESTERN_DOSSIER_INTACT_CHECK_MARKER',
    llmAdapter: makeMockLlm(),
    abortSignal: new AbortController().signal,
    onChunk: () => {},
  });
  assert(
    westernRes.expressSystemPrompt.includes('VERIFIED TROPICAL WESTERN CHART DOSSIER & FORMULAS') &&
      westernRes.expressSystemPrompt.includes('WESTERN_DOSSIER_INTACT_CHECK_MARKER'),
    'Western path must preserve full Tropical dossier block untouched'
  );

  console.log('10. Checking Phase 03B.3 Inspector privacy redaction, status labels & Dev companion trace persistence...');
  {
    const sampleProf = buildSampleProfile();
    const coordLeakBrief = [
      'Birth Place: Bengaluru, Karnataka, India',
      'lat: 12.9716, lon: 77.5946',
      'Lat/Lon: 12.97 / 77.59',
      'Coordinates: (12.9716, 77.5946) and 12.97° N, 77.59° E',
      'JSON fragment: {"latitude": 12.9716, "longitude": 77.5946}',
      'Raw float echo: 12.9716 and 77.5946',
    ].join('\n');

    const devPolicy = makePolicy({
      pillar: 'companion',
      actorSlug: 'dev',
      actorDisplayName: 'Dev',
      tradition: 'vedic',
      verificationMode: 'council_vedic',
      chartAccess: {
        vedic: true,
        western: false,
        tarot: false,
        numerology: false,
        past_life: false,
        council_notes: true,
      },
    });

    const devOrchRes = await executeO01O12Orchestration({
      actorUserId: 'admin_dev_test',
      actorIsAdmin: true,
      profile: warmProfileCtx,
      userPrompt: 'What is my current Mahadasha right now?',
      historyMessages: [],
      referenceDateIso: '2026-12-08',
      policy: devPolicy,
      stageModels,
      maxOutputTokens: 1600,
      toolkitRepository: warmRepo,
      llmAdapter: makeMockLlm(),
      abortSignal: new AbortController().signal,
      onChunk: () => {},
    });

    const devLat = Number(sampleProf.latitude ?? 12.9716);
    const devLon = Number(sampleProf.longitude ?? 77.5946);

    const devTrace = buildOrchestratedInspectorTrace({
      storageSource: 'memory',
      conversationId: 'conv_dev_03b3',
      messageId: 'msg_dev_03b3',
      userId: 'admin_dev_test',
      userEmail: 'admin@example.com',
      profile: {
        id: sampleProf.id,
        name: sampleProf.name,
        short_name: sampleProf.short_name ?? null,
        birth_date: sampleProf.birth_date,
        birth_time: sampleProf.birth_time,
        birth_city: sampleProf.birth_city,
        birth_state: sampleProf.birth_state ?? null,
        birth_country: sampleProf.birth_country,
        latitude: devLat,
        longitude: devLon,
      },
      originalQuestion: 'Where was I born (lat: 12.9716, lon: 77.5946)?',
      policy: devPolicy,
      orchResult: {
        ...devOrchRes,
        isrEvidenceBrief: `${coordLeakBrief}\n${devOrchRes.isrEvidenceBrief || ''}`,
        isr: {
          ...devOrchRes.isr,
          completedInvestigations: [
            ...(devOrchRes.isr.completedInvestigations || []),
            {
              stepIndex: 99,
              toolId: 'getChartOverview',
              retrievalDepth: 'R1',
              status: 'complete',
              ok: true,
              cacheTier: 'c4_memory_hit',
              latencyMs: 2,
              findingsAdded: 1,
              reason: 'Test coordinate scrubbing',
              limitations: [],
              toolArgs: { latitude: 12.9716, longitude: 77.5946, house: 10 },
            },
          ],
        },
      },
      modelUsed: 'google/gemini-2.5-flash',
      stageModels,
      maxOutputTokens: 1600,
      creditsCharged: 1,
      totalLatencyMs: 240,
      firstDoneLatencyMs: 210,
      assemblyManifest: {
        layersLoaded: ['layer1_core', 'layer4_chart'],
        orderedSections: [
          {
            key: 'layer4_chart',
            label: 'Chart Anchor',
            estimatedTokens: 20,
            charCount: coordLeakBrief.length,
            content: coordLeakBrief,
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
          reason: 'Direct D1 factual query.',
          hasAnyEsoteric: true,
          hasProfileChart: true,
          astrologyEntryRule: 'contextual_invite',
          esotericRelevance: 'explicit_invite',
        },
        emotionalWeight: 'calm',
        conversationIntent: 'esoteric_reading',
        aiIdentityQuestion: false,
        estimatedTokensBySection: { layer4_chart: 20 },
        totalEstimatedTokens: 20,
        assembledPromptPreview: 'Test',
        fullAssembledPrompt: 'Test prompt',
      },
      extraNotes: ['Coordinate privacy & Dev persistence verification note.'],
    });

    assert(
      devTrace.overview.adjudicationStatusLabel.includes('Direct D1 factual lookup'),
      `Expected Direct D1 adjudication label, got ${devTrace.overview.adjudicationStatusLabel}`
    );

    const safeExport = prepareInspectorTraceForExport(devTrace, 'privacy_safe');
    const safeJson = JSON.stringify(safeExport);
    const safeMd = formatInspectorTraceAsMarkdown(devTrace, 'privacy_safe');
    assert(
      !safeJson.includes('12.9716') &&
        !safeJson.includes('77.5946') &&
        !safeJson.includes('12.97') &&
        !safeJson.includes('77.59'),
      'Privacy-safe JSON export must redact all lat/lon coordinates and numeric tool args'
    );
    assert(
      !safeMd.includes('12.9716') &&
        !safeMd.includes('77.5946') &&
        !safeMd.includes('12.97') &&
        !safeMd.includes('77.59'),
      'Privacy-safe Markdown export must redact all lat/lon coordinates'
    );
    assert(
      safeMd.includes('**Execution & Completeness Notes**') &&
        !safeMd.includes('**Unavailable / Missing Trace Notes**'),
      'Complete/partial traces must use Execution & Completeness Notes header instead of Unavailable'
    );
    assert(
      safeExport.privacyMetadata.redactedCategories.includes('coordinates'),
      'Privacy-safe export must record coordinates in redactedCategories'
    );

    const fullExport = prepareInspectorTraceForExport(devTrace, 'full_admin');
    assert(
      JSON.stringify(fullExport).includes('12.9716') &&
        JSON.stringify(fullExport).includes('77.5946'),
      'full_admin export must retain exact coordinates for authorized admin inspection'
    );

    // Offline persistence & retrieval check for Dev companion trace
    await recordChatbotPipelineLog({
      user_id: 'admin_dev_test',
      conversation_id: 'conv_dev_03b3',
      profile_id: sampleProf.id,
      message_id: 'msg_dev_03b3',
      isAdminActor: true,
      pillar: 'companion',
      expert_slug: 'companion:dev',
      mode_slug: 'general',
      response_length: 'detailed',
      user_prompt_preview: 'What is my current Mahadasha right now?',
      action_taken: 'proceed',
      stage1_json: {
        pillar: 'companion',
        companion_slug: 'dev',
        companion_name: 'Dev',
      },
      inspector_trace: devTrace,
      total_latency_ms: 240,
    });

    const retrieved = await getConsultationInspectorLog({
      conversationId: 'conv_dev_03b3',
      messageId: 'msg_dev_03b3',
      adminUserId: 'admin_dev_test',
    });
    assert(
      retrieved.trace !== null &&
        retrieved.trace.overview.actorSlug === 'dev' &&
        retrieved.trace.overview.pillar === 'companion',
      'getConsultationInspectorLog must retrieve persisted Dev companion trace cleanly'
    );
    assert(
      !JSON.stringify(retrieved.trace).includes('[truncated_depth]'),
      'Admin inspector trace persistence must preserve deep nested companion fields without [truncated_depth]'
    );

    // Source invariant: chat.ts persists admin trace before emitting SSE 'done'
    const chatRouteSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'server/routes/chat.ts'),
      'utf8'
    );
    const persistIdx = chatRouteSrc.indexOf('await recordChatbotPipelineLog(');
    const doneIdx = chatRouteSrc.indexOf("// Unlock client composer & action bar the instant prose + DB persistence (+ admin trace) complete");
    assert(
      persistIdx > 0 && doneIdx > persistIdx,
      'chat.ts must await recordChatbotPipelineLog before emitting SSE done on admin turns'
    );
  }

  console.log('ALL PHASE 03B.1, 03B.2 & 03B.3 VERIFICATION CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
