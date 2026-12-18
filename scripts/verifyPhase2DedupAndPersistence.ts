/**
 * Phase 2 Verification Harness — Source-Level Bloat Elimination,
 * Pure Web-Standard Dedup Builder, Pre-Rendered Hybrid `.md` Snapshots,
 * Migration 044 Selective Read/Write & Pre-044 Fallback (42703 / PGRST204)
 *
 * Usage:
 *   node --max-old-space-size=128 --import tsx scripts/verifyPhase2DedupAndPersistence.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  buildNatalDedupDocument,
  buildTemporalDedupDocument,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  decompressJsonFromStorage,
  HYBRID_MD_K08_DOMAINS,
  invalidateProfileChartIntelligenceCache,
  renderHybridMarkdown,
  renderTemporalHybridMarkdown,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type ChartIntelligenceSnapshotRecord,
  type SavedProfileBridgeInput,
} from '../server/services/chartIntelligence';
import {
  loadNatalDedupSelectively,
  loadNatalMarkdownSelectively,
  loadTemporalSnapshotColumns,
  persistSnapshotToSupabase,
  setSnapshotStoreSupabaseOverrideForTest,
  upsertTemporalSnapshotToSupabase,
} from '../server/services/chartIntelligenceSnapshotStore';
import {
  buildSnapshotArtifactsForProfile,
  upsertSnapshotArtifactsToSupabase,
  type BackfillProfileRow,
} from './lib/snapshotArtifactBuilder';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`PHASE 2 ASSERTION FAILED: ${message}`);
  }
}

function jsonBytes(val: unknown): number {
  return Buffer.byteLength(typeof val === 'string' ? val : JSON.stringify(val), 'utf8');
}

type MissingColMode = 'none' | 'pre044_pgrst204' | 'pre044_42703' | 'pre028_42703';

interface SimDb {
  snapshots: Array<Record<string, unknown>>;
  temporalSnapshots: Array<Record<string, unknown>>;
  queries: Array<{ table: string; op: string; cols?: string[] }>;
  missingColMode: MissingColMode;
}

const COLS_044_NATAL = new Set(['natal_dedup_gz', 'natal_md_full_gz', 'natal_md_micro']);
const COLS_044_TEMPORAL = new Set(['temporal_dedup_gz', 'temporal_md_full_gz']);
const COLS_028_NATAL = new Set(['frame_slices_json', 'natal_temporal_core_json']);

function makeMissingColumnError(mode: MissingColMode, colName: string) {
  if (mode === 'pre044_pgrst204') {
    return {
      code: 'PGRST204',
      message: `Could not find the '${colName}' column of 'table' in the schema cache`,
    };
  }
  return {
    code: '42703',
    message: `column "${colName}" does not exist`,
  };
}

function createSimSupabase(db: SimDb) {
  return {
    from(table: string) {
      const filters: Array<{ op: 'eq' | 'gt' | 'lt' | 'in'; col: string; val: unknown }> = [];
      let selectCols: string[] | null = null;
      let limitVal = 1000;

      const applyFilters = (rows: Array<Record<string, unknown>>) =>
        rows.filter((r) =>
          filters.every((f) => {
            if (f.op === 'eq') return r[f.col] === f.val;
            if (f.op === 'gt') return String(r[f.col] || '') > String(f.val || '');
            if (f.op === 'lt') return String(r[f.col] || '') < String(f.val || '');
            if (f.op === 'in') return Array.isArray(f.val) && f.val.includes(r[f.col]);
            return true;
          })
        );

      const pickCols = (row: Record<string, unknown>) => {
        if (!selectCols || selectCols.includes('*')) return row;
        const out: Record<string, unknown> = {};
        for (const c of selectCols) out[c] = row[c];
        return out;
      };

      const checkSelectColumns = (): { code: string; message: string } | null => {
        if (!selectCols) return null;
        if (selectCols.includes('*')) {
          throw new Error(`FORBIDDEN select('*') detected on ${table}`);
        }
        const cols044 = table === 'profile_temporal_snapshots' ? COLS_044_TEMPORAL : COLS_044_NATAL;
        if (db.missingColMode === 'pre044_pgrst204' || db.missingColMode === 'pre044_42703') {
          const bad = selectCols.find((c) => cols044.has(c));
          if (bad) return makeMissingColumnError(db.missingColMode, bad);
        }
        if (db.missingColMode === 'pre028_42703') {
          const bad = selectCols.find((c) => cols044.has(c) || COLS_028_NATAL.has(c));
          if (bad) return makeMissingColumnError(db.missingColMode, bad);
        }
        return null;
      };

      const builder = {
        select(cols: string) {
          selectCols = cols
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          return builder;
        },
        eq(col: string, val: unknown) {
          filters.push({ op: 'eq', col, val });
          return builder;
        },
        gt(col: string, val: unknown) {
          filters.push({ op: 'gt', col, val });
          return builder;
        },
        lt(col: string, val: unknown) {
          filters.push({ op: 'lt', col, val });
          return builder;
        },
        in(col: string, val: unknown[]) {
          filters.push({ op: 'in', col, val });
          return builder;
        },
        order() {
          return builder;
        },
        limit(n: number) {
          limitVal = n;
          return builder;
        },
        async maybeSingle() {
          db.queries.push({ table, op: 'select', cols: selectCols ?? undefined });
          const colErr = checkSelectColumns();
          if (colErr) return { data: null, error: colErr };
          const source = table === 'profile_temporal_snapshots' ? db.temporalSnapshots : db.snapshots;
          const match = applyFilters(source).slice(0, 1);
          return { data: match[0] ? pickCols(match[0]) : null, error: null };
        },
        then(resolve: (val: unknown) => void) {
          db.queries.push({ table, op: 'select', cols: selectCols ?? undefined });
          const source = table === 'profile_temporal_snapshots' ? db.temporalSnapshots : db.snapshots;
          const rows = applyFilters(source).slice(0, limitVal).map(pickCols);
          resolve({ data: rows, error: null });
        },
        async upsert(payload: Record<string, unknown>) {
          const keys = Object.keys(payload);
          db.queries.push({ table, op: 'upsert', cols: keys });
          const cols044 = table === 'profile_temporal_snapshots' ? COLS_044_TEMPORAL : COLS_044_NATAL;

          if (db.missingColMode === 'pre044_pgrst204' || db.missingColMode === 'pre044_42703') {
            const bad = keys.find((k) => cols044.has(k));
            if (bad) return { error: makeMissingColumnError(db.missingColMode, bad) };
          }
          if (db.missingColMode === 'pre028_42703') {
            const bad = keys.find((k) => cols044.has(k) || COLS_028_NATAL.has(k));
            if (bad) return { error: makeMissingColumnError(db.missingColMode, bad) };
          }

          if (table === 'profile_analytical_snapshots') {
            const idx = db.snapshots.findIndex(
              (r) =>
                r.profile_id === payload.profile_id &&
                r.natal_cache_identity_hash === payload.natal_cache_identity_hash &&
                r.engine_bundle_version === payload.engine_bundle_version
            );
            if (idx >= 0) db.snapshots[idx] = { ...db.snapshots[idx], ...payload };
            else db.snapshots.push({ ...payload });
          } else if (table === 'profile_temporal_snapshots') {
            const idx = db.temporalSnapshots.findIndex(
              (r) =>
                r.profile_id === payload.profile_id &&
                r.natal_cache_identity_hash === payload.natal_cache_identity_hash &&
                r.target_date_iso === payload.target_date_iso &&
                r.house_frame === payload.house_frame &&
                r.transit_variant_key === payload.transit_variant_key
            );
            if (idx >= 0) db.temporalSnapshots[idx] = { ...db.temporalSnapshots[idx], ...payload };
            else db.temporalSnapshots.push({ id: `ts-${db.temporalSnapshots.length + 1}`, ...payload });
          }
          return { error: null };
        },
        delete() {
          return {
            in(col: string, vals: unknown[]) {
              if (table === 'profile_temporal_snapshots') {
                db.temporalSnapshots = db.temporalSnapshots.filter((r) => !vals.includes(r[col]));
              }
              return Promise.resolve({ error: null });
            },
          };
        },
      };
      return builder;
    },
  };
}

function auditWorkerPrepBundle(): { bundledBytes: number; gzipBytes: number; nodeBuiltinsFound: number } {
  const esbuildBin = path.resolve(process.cwd(), 'node_modules/.bin/esbuild');
  const tmpOut = '/tmp/verify_worker_prep_audit.mjs';
  execFileSync(
    esbuildBin,
    ['worker.prep.ts', '--bundle', '--format=esm', '--platform=browser', '--minify', `--outfile=${tmpOut}`],
    { stdio: 'pipe' }
  );
  const code = fs.readFileSync(tmpOut, 'utf8');
  const nodeMatches = code.match(/(?:from\s+|import\s*\(|require\s*\()\s*["']node:[^"']+["']/g) ?? [];
  fs.unlinkSync(tmpOut);
  assert(
    nodeMatches.length === 0,
    `worker.prep.ts browser bundle contains forbidden node:* references: ${nodeMatches.join(', ')}`
  );
  return {
    bundledBytes: Buffer.byteLength(code, 'utf8'),
    gzipBytes: Buffer.byteLength(
      execFileSync('gzip', ['-c'], { input: code }),
    ),
    nodeBuiltinsFound: nodeMatches.length,
  };
}

async function main() {
  const fixturePath = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  const rawChart = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as Record<string, unknown>;
  const meta = (rawChart.meta ?? {}) as Record<string, unknown>;
  const loc = (meta.location ?? {}) as Record<string, unknown>;

  const profileId = '00000000-0000-4000-8000-000000000044';
  const userId = '00000000-0000-4000-8000-000000000099';
  const updatedAt = '2026-12-18T00:00:00.000Z';
  const todayIso = new Date().toISOString().slice(0, 10);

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

  // 1. Source-level bloat elimination check on natal pipeline
  invalidateProfileChartIntelligenceCache(profileId);
  const prevInvariantEnv = process.env.ENABLE_KERNEL_INVARIANT_CHECKS;
  process.env.ENABLE_KERNEL_INVARIANT_CHECKS = 'false';
  let natalMs = 0;
  let dedupAndTempMs = 0;
  let buildMs = 0;
  let peakHeapBytes = 0;
  let afterHeapBytes = 0;
  let natalDedup!: ReturnType<typeof buildNatalDedupDocument>;
  let engine!: ReturnType<typeof runChartIntelligenceTemporalStage>;
  let temporalDedup!: ReturnType<typeof buildTemporalDedupDocument>;
  let standaloneTempMd = '';
  let artifacts!: Awaited<ReturnType<typeof buildSnapshotArtifactsForProfile>>;
  let backfillRow!: BackfillProfileRow;

  try {
    const natalStart = performance.now();
    const natalBundle = runChartIntelligenceNatalPipeline(bridgeInput, {
      productionLean: true,
      laboratoryActive: false,
    });
    natalMs = performance.now() - natalStart;

    assert(
      natalBundle.k01ToK07!.k03Authority.ruleExecutionTraces.length === 0,
      'k03Authority.ruleExecutionTraces must be pruned under productionLean'
    );
    assert(
      natalBundle.k01ToK07!.k03Authority.exclusionAndLimitationRecords.length === 0,
      'k03Authority.exclusionAndLimitationRecords must be pruned under productionLean'
    );
    assert(
      natalBundle.k01ToK07!.k03Authority.r04RegistrySnapshot.totalRules === 0,
      'k03Authority.r04RegistrySnapshot must be pruned under productionLean'
    );
    assert(
      (natalBundle.k01ToK07 as unknown as Record<string, unknown>).enrichmentProjection === null,
      'k01ToK07.enrichmentProjection must be pruned under productionLean'
    );
    assert(
      natalBundle.q07q08!.sharedMetadata.carryForwardRegister === null,
      'q07q08.sharedMetadata.carryForwardRegister must be pruned under productionLean'
    );
    assert(
      natalBundle.q07q08!.expandedForensic.q07Baseline === null,
      'q07q08.expandedForensic.q07Baseline must be pruned under productionLean'
    );
    assert(
      Boolean(natalBundle.q07q08!.projections && natalBundle.q07q08!.expandedForensic.q08DependabilityAndScenarios),
      'Dependability slice sources (projections & q08DependabilityAndScenarios) must remain intact'
    );

    // 2. Pure Web-Standard Dedup Builder + Temporal parity checks
    const dedupStart = performance.now();
    natalDedup = buildNatalDedupDocument(natalBundle);
    engine = runChartIntelligenceTemporalStage(natalBundle, { targetDateIso: todayIso });
    temporalDedup = buildTemporalDedupDocument(engine);
    dedupAndTempMs = performance.now() - dedupStart;

    assert(
      natalDedup.epistemicAndConventions.schemaVersion === 'full_natal_intelligence.v1',
      'Invalid natal dedup schemaVersion'
    );
    assert(
      Object.keys(natalDedup.chartFoundation.planets).length === 9,
      'NatalDedup must contain all 9 Grahas'
    );
    assert(
      natalDedup.chartFoundation.houses.length === 12,
      'NatalDedup must contain all 12 houses'
    );
    assert(
      natalDedup.natalK10Complete.propositions.length >= 19,
      `Expected full charter K10 propositions (>=19), got ${natalDedup.natalK10Complete.propositions.length}`
    );
    for (const node of ['Rahu', 'Ketu']) {
      const pObj = natalDedup.chartFoundation.planets[node];
      assert(pObj && pObj.shadbala === null, `${node} shadbala must remain null in NatalDedup`);
    }
    for (const dom of HYBRID_MD_K08_DOMAINS) {
      assert(
        Boolean(temporalDedup.multiClockConvergenceAndAdjudicationAll9DomainsT06ToT08.byDomain[dom]),
        `TemporalDedup missing domain ${dom}`
      );
    }

    standaloneTempMd = renderTemporalHybridMarkdown(temporalDedup, { mode: 'full' }).markdown;
    assert(
      standaloneTempMd.includes('## §4 Temporal Intelligence Module') &&
        standaloneTempMd.includes('#### Temporal Domain `career`'),
      'renderTemporalHybridMarkdown missing expected temporal sections'
    );

    // 3. Measure full buildSnapshotArtifactsForProfile CPU & peak V8 heap under --max-old-space-size=128
    invalidateProfileChartIntelligenceCache(profileId);
    backfillRow = {
      id: profileId,
      user_id: userId,
      name: bridgeInput.name,
      short_name: bridgeInput.short_name ?? null,
      is_default: true,
      birth_date: bridgeInput.birth_date,
      birth_time: bridgeInput.birth_time,
      birth_city: bridgeInput.birth_city,
      birth_state: bridgeInput.birth_state ?? null,
      birth_country: bridgeInput.birth_country,
      latitude: bridgeInput.latitude,
      longitude: bridgeInput.longitude,
      timezone_offset: bridgeInput.timezone_offset,
      is_activated: true,
      updated_at: updatedAt,
      analytical_updated_at: updatedAt,
      chart_json: rawChart as unknown as BackfillProfileRow['chart_json'],
    };

    peakHeapBytes = process.memoryUsage().heapUsed;
    const sampler = setInterval(() => {
      const used = process.memoryUsage().heapUsed;
      if (used > peakHeapBytes) peakHeapBytes = used;
    }, 10);

    const buildStart = performance.now();
    try {
      artifacts = await buildSnapshotArtifactsForProfile(backfillRow, todayIso);
    } finally {
      clearInterval(sampler);
    }
    buildMs = performance.now() - buildStart;
    afterHeapBytes = process.memoryUsage().heapUsed;
    if (afterHeapBytes > peakHeapBytes) peakHeapBytes = afterHeapBytes;
  } finally {
    if (prevInvariantEnv === undefined) {
      delete process.env.ENABLE_KERNEL_INVARIANT_CHECKS;
    } else {
      process.env.ENABLE_KERNEL_INVARIANT_CHECKS = prevInvariantEnv;
    }
  }

  assert(
    peakHeapBytes < 120 * 1024 * 1024,
    `Peak V8 heap (${(peakHeapBytes / (1024 * 1024)).toFixed(2)} MB) exceeded safety headroom below 128 MB`
  );
  assert(
    artifacts.snapshotPayload.natal_dedup_gz &&
      artifacts.snapshotPayload.natal_md_full_gz &&
      typeof artifacts.snapshotPayload.natal_md_micro === 'string' &&
      artifacts.temporalSnapshotPayload.temporal_dedup_gz &&
      artifacts.temporalSnapshotPayload.temporal_md_full_gz,
    'buildSnapshotArtifactsForProfile must populate all Migration 044 artifacts'
  );

  const decodedFullMdFromArtifact = await decompressJsonFromStorage<string>(
    artifacts.snapshotPayload.natal_md_full_gz
  );
  const decodedTempMdFromArtifact = await decompressJsonFromStorage<string>(
    artifacts.temporalSnapshotPayload.temporal_md_full_gz
  );
  const expectedFullNatalMd = renderHybridMarkdown(natalDedup, null, { mode: 'full' }).markdown;
  assert(
    decodedFullMdFromArtifact === expectedFullNatalMd,
    'Compressed natal_md_full_gz did not round-trip to exact renderHybridMarkdown(natal, null, full)'
  );
  assert(
    decodedTempMdFromArtifact === standaloneTempMd,
    'Compressed temporal_md_full_gz did not round-trip to exact renderTemporalHybridMarkdown'
  );

  // 4. Simulated Supabase round-trip + selective readers + pre-044 fallback (PGRST204 & 42703)
  const db: SimDb = {
    snapshots: [],
    temporalSnapshots: [],
    queries: [],
    missingColMode: 'none',
  };
  setSnapshotStoreSupabaseOverrideForTest(createSimSupabase(db) as never);

  try {
    // 4a. Full Migration 044 upsert + selective cold reads
    await upsertSnapshotArtifactsToSupabase(createSimSupabase(db) as never, artifacts, '[Verify044]');
    assert(db.snapshots.length === 1 && db.temporalSnapshots.length === 1, 'Expected 1 natal + 1 temporal row');

    invalidateProfileChartIntelligenceCache(profileId);
    const loadedDedup = await loadNatalDedupSelectively(profileId, userId, artifacts.effectiveUpdatedAt);
    const loadedFullMd = await loadNatalMarkdownSelectively(
      profileId,
      userId,
      artifacts.effectiveUpdatedAt,
      'full'
    );
    const loadedMicroMd = await loadNatalMarkdownSelectively(
      profileId,
      userId,
      artifacts.effectiveUpdatedAt,
      'micro'
    );
    const loadedTempCols = await loadTemporalSnapshotColumns({
      profileId,
      userId,
      profileUpdatedAt: artifacts.effectiveUpdatedAt,
      natalCacheIdentityHash: artifacts.snapshotPayload.natal_cache_identity_hash,
      targetDateIso: todayIso,
      houseFrame: 'whole_sign',
      transitVariantKey: 'deterministic_local',
      selectOverviewTiming: true,
      selectTemporalDedup: true,
      selectTemporalMdFull: true,
    });

    assert(
      loadedDedup?.cacheTier === 'supabase_hit' &&
        loadedDedup.dedup.epistemicAndConventions.natalCacheIdentityHash ===
          artifacts.snapshotPayload.natal_cache_identity_hash,
      'loadNatalDedupSelectively cold Supabase read failed'
    );
    assert(
      loadedFullMd?.cacheTier === 'supabase_hit' && loadedFullMd.markdown === expectedFullNatalMd,
      'loadNatalMarkdownSelectively(full) cold Supabase read failed'
    );
    assert(
      loadedMicroMd?.cacheTier === 'supabase_hit' &&
        loadedMicroMd.markdown === artifacts.snapshotPayload.natal_md_micro,
      'loadNatalMarkdownSelectively(micro) cold Supabase read failed'
    );
    assert(
      loadedTempCols?.temporalDedup?.epistemicAndNatalReference.targetDateIso === todayIso &&
        loadedTempCols.temporalMdFull === standaloneTempMd &&
        Boolean(loadedTempCols.overviewTiming),
      'loadTemporalSnapshotColumns Migration 044 selective read failed'
    );

    // 4b. Pre-044 DB returning PGRST204 AND 42703
    for (const mode of ['pre044_pgrst204', 'pre044_42703'] as const) {
      db.snapshots = [];
      db.temporalSnapshots = [];
      db.missingColMode = mode;
      invalidateProfileChartIntelligenceCache(profileId);

      await upsertSnapshotArtifactsToSupabase(createSimSupabase(db) as never, artifacts, `[Verify_${mode}]`);
      assert(
        db.snapshots.length === 1 &&
          db.snapshots[0].frame_slices_json &&
          db.snapshots[0].natal_temporal_core_json &&
          !('natal_dedup_gz' in db.snapshots[0]),
        `${mode}: upsertSnapshotArtifactsToSupabase must fall back to 028 columns preserving frame_slices_json & natal_temporal_core_json`
      );
      assert(
        db.temporalSnapshots.length === 1 &&
          db.temporalSnapshots[0].overview_timing_json &&
          !('temporal_dedup_gz' in db.temporalSnapshots[0]),
        `${mode}: temporal upsert must fall back cleanly stripping 044 columns`
      );

      // Also test store's persistSnapshotToSupabase & upsertTemporalSnapshotToSupabase
      await persistSnapshotToSupabase(userId, updatedAt, {
        profileId,
        userId,
        natalCacheIdentityHash: artifacts.snapshotPayload.natal_cache_identity_hash,
        engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
        bridgeStatus: 'partial_bridged',
        bridgeReport: engine.bridge.bridgeReport,
        summaryProjection: artifacts.snapshotPayload.summary_projection_json,
        natalSlices: {},
        lineageIndex: {},
        natalDedup,
        natalMdFull: expectedFullNatalMd,
        natalMdMicro: artifacts.snapshotPayload.natal_md_micro,
        updatedAtUtc: updatedAt,
      });
      await upsertTemporalSnapshotToSupabase({
        profileId,
        userId,
        natalCacheIdentityHash: artifacts.snapshotPayload.natal_cache_identity_hash,
        targetDateIso: todayIso,
        houseFrame: 'whole_sign',
        transitVariantKey: 'deterministic_local',
        temporalDedup,
        temporalMdFull: standaloneTempMd,
      });

      invalidateProfileChartIntelligenceCache(profileId);
      const missingDedup = await loadNatalDedupSelectively(profileId, userId, artifacts.effectiveUpdatedAt);
      const missingMd = await loadNatalMarkdownSelectively(
        profileId,
        userId,
        artifacts.effectiveUpdatedAt,
        'micro'
      );
      const fallbackTempCols = await loadTemporalSnapshotColumns({
        profileId,
        userId,
        profileUpdatedAt: artifacts.effectiveUpdatedAt,
        natalCacheIdentityHash: artifacts.snapshotPayload.natal_cache_identity_hash,
        targetDateIso: todayIso,
        houseFrame: 'whole_sign',
        transitVariantKey: 'deterministic_local',
        selectOverviewTiming: true,
        selectTemporalDedup: true,
        selectTemporalMdFull: true,
      });
      assert(missingDedup === null && missingMd === null, `${mode}: missing 044 reads must return null cleanly`);
      assert(
        fallbackTempCols !== null &&
          Boolean(fallbackTempCols.overviewTiming) &&
          fallbackTempCols.temporalDedup === null &&
          fallbackTempCols.temporalMdFull === null,
        `${mode}: loadTemporalSnapshotColumns must still return overviewTiming when 044 temporal columns are missing`
      );
    }

    // 4c. Pre-028 cascading fallback (044 -> 028 -> 025)
    db.snapshots = [];
    db.missingColMode = 'pre028_42703';
    invalidateProfileChartIntelligenceCache(profileId);
    await upsertSnapshotArtifactsToSupabase(createSimSupabase(db) as never, artifacts, '[Verify_pre028]');
    assert(
      db.snapshots.length === 1 &&
        !('natal_dedup_gz' in db.snapshots[0]) &&
        !('frame_slices_json' in db.snapshots[0]),
      'pre028_42703: cascading fallback to 025 columns failed'
    );
  } finally {
    setSnapshotStoreSupabaseOverrideForTest(null);
  }

  // 5. Audit worker.prep.ts bundle for 0 node:* imports
  const workerBundleAudit = auditWorkerPrepBundle();

  console.log(
    JSON.stringify(
      {
        suite: 'verifyPhase2DedupAndPersistence',
        status: 'PASSED',
        timingsMs: {
          natalLeanMs: Number(natalMs.toFixed(1)),
          dedupPlusTemporalMs: Number(dedupAndTempMs.toFixed(1)),
          fullBuildSnapshotArtifactsMs: Number(buildMs.toFixed(1)),
        },
        memoryMB: {
          peakHeapDuringBuildMB: Number((peakHeapBytes / (1024 * 1024)).toFixed(2)),
          afterHeapMB: Number((afterHeapBytes / (1024 * 1024)).toFixed(2)),
          maxOldSpaceLimitMB: 128,
        },
        artifactBytes: {
          natalDedupGzBytes: jsonBytes(artifacts.snapshotPayload.natal_dedup_gz),
          natalMdFullGzBytes: jsonBytes(artifacts.snapshotPayload.natal_md_full_gz),
          natalMdMicroBytes: jsonBytes(artifacts.snapshotPayload.natal_md_micro),
          temporalDedupGzBytes: jsonBytes(artifacts.temporalSnapshotPayload.temporal_dedup_gz),
          temporalMdFullGzBytes: jsonBytes(artifacts.temporalSnapshotPayload.temporal_md_full_gz),
        },
        workerPrepBundle: workerBundleAudit,
        pre044FallbacksVerified: ['PGRST204', '42703', 'pre028_cascade'],
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('[verifyPhase2DedupAndPersistence] FAILED:', err);
  process.exit(1);
});
