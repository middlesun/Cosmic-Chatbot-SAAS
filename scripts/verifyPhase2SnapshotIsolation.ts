/**
 * Phase 2 Verification Harness — Selective Snapshot Retrieval, Multi-Frame Pre-Projection,
 * Compact NatalTemporalCore, Temporal Cache & Lazy Lineage (ZERO LLM / LIVE API / LIVE DB CALLS)
 *
 * Run:
 *   npx tsx scripts/verifyPhase2SnapshotIsolation.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import type { CompiledChartData } from '../server/services/chartCompiler';
import {
  applyOverviewTimingOverlay,
  buildAllNatalSlicesMap,
  buildDeterministicTransitSnapshotForDate,
  buildLineageIndex,
  buildMultiFrameSlicesMap,
  buildTemporalLineageIndex,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  extractNatalTemporalCore,
  FRAME_DEPENDENT_SLICE_KEYS,
  invalidateProfileChartIntelligenceCache,
  projectChartIntelligenceSlice,
  projectOverviewTimingOverlay,
  resolveLazyHimLineageEntry,
  resolveLineageEntity,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  runTemporalStageFromCore,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligenceSnapshotRecord,
  type SavedProfileBridgeInput,
} from '../server/services/chartIntelligence';
import {
  computeTemporalSnapshotExpiresAtIso,
  loadLineageEntrySelectively,
  loadNatalSliceSelectively,
  loadNatalTemporalCoreSelectively,
  loadOverviewSnapshotSelectively,
  loadSnapshotMetaHeader,
  loadTemporalSnapshotColumns,
  persistSnapshotToSupabase,
  setSnapshotStoreSupabaseOverrideForTest,
  upsertTemporalSnapshotToSupabase,
} from '../server/services/chartIntelligenceSnapshotStore';
import {
  buildTimingRadarForProfile,
  projectTimingRadarFromEngine,
} from '../server/services/timingRadar';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

function jsonBytes(val: unknown): number {
  return Buffer.byteLength(JSON.stringify(val), 'utf8');
}

interface SimulatedDb {
  snapshots: Array<Record<string, unknown>>;
  temporalSnapshots: Array<Record<string, unknown>>;
  egressLog: Array<{ op: string; bytes: number }>;
  simulatePre028MissingRpcsAndCols?: boolean;
}

function createSimulatedSupabaseClient(db: SimulatedDb) {
  const recordEgress = (op: string, payload: unknown) => {
    const bytes = payload === null || payload === undefined ? 0 : jsonBytes(payload);
    db.egressLog.push({ op, bytes });
  };

  return {
    async rpc(fnName: string, args: Record<string, unknown>) {
      if (db.simulatePre028MissingRpcsAndCols) {
        return {
          data: null,
          error: { code: 'PGRST202', message: `Could not find the function public.${fnName}` },
        };
      }
      const row = db.snapshots.find(
        (r) =>
          r.profile_id === args.p_profile_id &&
          r.user_id === args.p_user_id &&
          r.engine_bundle_version === args.p_bundle_version
      );
      if (!row) {
        recordEgress(`rpc:${fnName}`, null);
        return { data: [], error: null };
      }

      if (fnName === 'get_natal_snapshot_slice') {
        const houseFrame = String(args.p_house_frame || 'whole_sign');
        const sliceKey = String(args.p_slice_key);
        const slicesJson = (row.slices_json ?? {}) as Record<string, unknown>;
        const frameSlices = (row.frame_slices_json ?? {}) as Record<string, Record<string, unknown>>;
        const slicePayload =
          houseFrame === 'whole_sign'
            ? slicesJson[sliceKey] ?? null
            : frameSlices?.[houseFrame]?.[sliceKey] ?? slicesJson[sliceKey] ?? null;
        const result = [
          {
            natal_cache_identity_hash: row.natal_cache_identity_hash,
            engine_bundle_version: row.engine_bundle_version,
            bridge_status: row.bridge_status,
            dataset_provenance_json: row.dataset_provenance_json,
            slice_payload: slicePayload,
            updated_at: row.updated_at,
          },
        ];
        recordEgress(`rpc:${fnName}(${houseFrame}:${sliceKey})`, result);
        return { data: result, error: null };
      }

      if (fnName === 'get_natal_snapshot_lineage_entry') {
        const entityRef = String(args.p_entity_ref);
        const idx = (row.lineage_index_json ?? {}) as Record<string, unknown>;
        const result = [
          {
            natal_cache_identity_hash: row.natal_cache_identity_hash,
            engine_bundle_version: row.engine_bundle_version,
            dataset_provenance_json: row.dataset_provenance_json,
            lineage_entry: '__codec' in idx ? idx : idx[entityRef] ?? null,
            updated_at: row.updated_at,
          },
        ];
        recordEgress(`rpc:${fnName}(${entityRef})`, result);
        return { data: result, error: null };
      }

      return { data: null, error: { code: '42883', message: 'Unknown RPC' } };
    },

    from(table: string) {
      const filters: Array<{ op: 'eq' | 'gt' | 'lt' | 'in'; col: string; val: unknown }> = [];
      let selectCols: string[] | null = null;
      let limitVal = 1000;

      const pickCols = (row: Record<string, unknown>): Record<string, unknown> => {
        if (!selectCols || selectCols.includes('*')) return row;
        const out: Record<string, unknown> = {};
        for (const c of selectCols) {
          out[c] = row[c];
        }
        return out;
      };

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
          if (
            db.simulatePre028MissingRpcsAndCols &&
            table === 'profile_analytical_snapshots' &&
            selectCols?.some((c) => c === 'frame_slices_json' || c === 'natal_temporal_core_json')
          ) {
            return {
              data: null,
              error: { code: '42703', message: 'column does not exist' },
            };
          }
          if (db.simulatePre028MissingRpcsAndCols && table === 'profile_temporal_snapshots') {
            return {
              data: null,
              error: { code: '42P01', message: 'relation "profile_temporal_snapshots" does not exist' },
            };
          }

          const source = table === 'profile_temporal_snapshots' ? db.temporalSnapshots : db.snapshots;
          const matched = applyFilters(source).slice(0, 1);
          const projected = matched[0] ? pickCols(matched[0]) : null;
          recordEgress(`select:${table}(${selectCols?.join(',') || '*'})`, projected);
          return { data: projected, error: null };
        },
        then(resolve: (val: unknown) => void) {
          if (db.simulatePre028MissingRpcsAndCols && table === 'profile_temporal_snapshots') {
            resolve({
              data: null,
              error: { code: '42P01', message: 'relation "profile_temporal_snapshots" does not exist' },
            });
            return;
          }
          const source = table === 'profile_temporal_snapshots' ? db.temporalSnapshots : db.snapshots;
          const rows = applyFilters(source).slice(0, limitVal).map(pickCols);
          recordEgress(`select:${table}(${selectCols?.join(',') || '*'})`, rows);
          resolve({ data: rows, error: null });
        },
        async upsert(payload: Record<string, unknown>) {
          if (
            db.simulatePre028MissingRpcsAndCols &&
            table === 'profile_analytical_snapshots' &&
            ('frame_slices_json' in payload || 'natal_temporal_core_json' in payload)
          ) {
            return {
              error: { code: '42703', message: 'column frame_slices_json does not exist' },
            };
          }
          if (db.simulatePre028MissingRpcsAndCols && table === 'profile_temporal_snapshots') {
            return {
              error: { code: '42P01', message: 'relation "profile_temporal_snapshots" does not exist' },
            };
          }

          if (table === 'profile_analytical_snapshots') {
            const idx = db.snapshots.findIndex(
              (r) =>
                r.profile_id === payload.profile_id &&
                r.natal_cache_identity_hash === payload.natal_cache_identity_hash &&
                r.engine_bundle_version === payload.engine_bundle_version
            );
            if (idx >= 0) {
              db.snapshots[idx] = { ...db.snapshots[idx], ...payload };
            } else {
              db.snapshots.push({ ...payload });
            }
          } else if (table === 'profile_temporal_snapshots') {
            const idx = db.temporalSnapshots.findIndex(
              (r) =>
                r.profile_id === payload.profile_id &&
                r.natal_cache_identity_hash === payload.natal_cache_identity_hash &&
                r.target_date_iso === payload.target_date_iso &&
                r.house_frame === payload.house_frame &&
                r.transit_variant_key === payload.transit_variant_key
            );
            if (idx >= 0) {
              db.temporalSnapshots[idx] = { ...db.temporalSnapshots[idx], ...payload };
            } else {
              db.temporalSnapshots.push({
                id: `ts-${db.temporalSnapshots.length + 1}`,
                ...payload,
              });
            }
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

async function main() {
  const fixturePath = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  const chartJson = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as CompiledChartData;

  const profileId = '00000000-0000-4000-8000-000000000004';
  const userId = '00000000-0000-4000-8000-000000000001';
  const profileUpdatedAt = '2026-12-07T00:00:00.000Z';
  const todayIso = new Date().toISOString().slice(0, 10);
  const futureDateIso = '2027-06-15';

  const bridgeInput: SavedProfileBridgeInput = {
    id: profileId,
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
    updated_at: profileUpdatedAt,
    chart_json: chartJson,
  };

  // 1. Build full reference Natal + Temporal engines (baseline oracle)
  const natalBundle = runChartIntelligenceNatalPipeline(bridgeInput);
  const todayTransit = buildDeterministicTransitSnapshotForDate(todayIso);
  const futureTransit = buildDeterministicTransitSnapshotForDate(futureDateIso);

  const engineToday = runChartIntelligenceTemporalStage(natalBundle, {
    targetDateIso: todayIso,
    transitSnapshot: todayTransit,
  });
  const engineFuture = runChartIntelligenceTemporalStage(natalBundle, {
    targetDateIso: futureDateIso,
    transitSnapshot: futureTransit,
  });

  // 2. Verify NatalTemporalCore compaction & bit-exact parity
  const core = extractNatalTemporalCore(natalBundle);
  const coreBytes = jsonBytes(core);
  assert(coreBytes < 256_000, `NatalTemporalCore must be < 250 KB (got ${coreBytes} bytes)`);

  const coreToday = runTemporalStageFromCore(core, {
    targetDateIso: todayIso,
    transitSnapshot: todayTransit,
  });
  const coreFuture = runTemporalStageFromCore(core, {
    targetDateIso: futureDateIso,
    transitSnapshot: futureTransit,
  });

  for (const [label, fullEng, coreEng] of [
    ['today', engineToday, coreToday],
    ['future', engineFuture, coreFuture],
  ] as const) {
    assert(
      coreEng.temporalCacheIdentityHash === fullEng.temporalCacheIdentityHash,
      `${label}: temporalCacheIdentityHash mismatch`
    );
    assert(
      JSON.stringify(projectChartIntelligenceSlice(coreEng, 'temporal')) ===
        JSON.stringify(projectChartIntelligenceSlice(fullEng, 'temporal')),
      `${label}: temporal slice parity failed`
    );
    assert(
      JSON.stringify(projectChartIntelligenceSlice(coreEng, 'domains')) ===
        JSON.stringify(projectChartIntelligenceSlice(fullEng, 'domains')),
      `${label}: domains slice parity failed`
    );
    assert(
      JSON.stringify(projectOverviewTimingOverlay(coreEng)) ===
        JSON.stringify(projectOverviewTimingOverlay(fullEng)),
      `${label}: overviewTimingOverlay parity failed`
    );
    assert(
      JSON.stringify(projectTimingRadarFromEngine({ engine: coreEng, profileName: bridgeInput.name, transitsDate: coreEng.targetDateIso })) ===
        JSON.stringify(projectTimingRadarFromEngine({ engine: fullEng, profileName: bridgeInput.name, transitsDate: fullEng.targetDateIso })),
      `${label}: projectTimingRadarFromEngine parity failed`
    );
    assert(
      JSON.stringify(buildTemporalLineageIndex(coreEng)) ===
        JSON.stringify(buildTemporalLineageIndex(fullEng)),
      `${label}: buildTemporalLineageIndex parity failed`
    );
  }

  // 3. Verify lineage_index_json omits him:* & lazy resolver matches legacy him:* matrix
  const trimmedLineage = buildLineageIndex(engineToday);
  const legacyFullLineage = buildLineageIndex(engineToday, { includeHimMatrix: true });
  const trimmedBytes = jsonBytes(trimmedLineage);
  const legacyLineageBytes = jsonBytes(legacyFullLineage);

  const persistedHimKeys = Object.keys(trimmedLineage).filter((k) => k.startsWith('him:'));
  assert(persistedHimKeys.length === 0, `Expected 0 him:* keys in trimmed lineage, got ${persistedHimKeys.length}`);
  assert(
    trimmedBytes < legacyLineageBytes - 150_000,
    `Expected >150KB lineage savings (${legacyLineageBytes} -> ${trimmedBytes})`
  );

  for (const sampleHim of ['him:1-1', 'him:4-10', 'him:7-11', 'him:12-8']) {
    const lazy = resolveLazyHimLineageEntry(null, sampleHim);
    const resolvedFromTrimmed = resolveLineageEntity(trimmedLineage, sampleHim, { laboratoryActive: false });
    const resolvedFromLegacy = resolveLineageEntity(legacyFullLineage, sampleHim, { laboratoryActive: false });
    assert(
      JSON.stringify(lazy) === JSON.stringify(legacyFullLineage[sampleHim]) &&
        JSON.stringify(resolvedFromTrimmed) === JSON.stringify(resolvedFromLegacy),
      `Lazy HIM parity mismatch for ${sampleHim}`
    );
  }

  // 4. Verify pre-projected sripati & placidus frameSlices parity
  const frameSlices = buildMultiFrameSlicesMap(engineToday);
  for (const frame of ['sripati', 'placidus'] as const) {
    assert(frameSlices[frame], `Missing frameSlices.${frame}`);
    for (const sk of FRAME_DEPENDENT_SLICE_KEYS) {
      const liveProj = projectChartIntelligenceSlice(engineToday, sk, {
        houseFrame: frame,
        laboratoryActive: false,
      });
      const preProj = frameSlices[frame]![sk];
      assert(
        JSON.stringify(preProj) === JSON.stringify({ epistemic: liveProj.epistemic, data: liveProj.data }),
        `Pre-projected frame parity failed for ${frame}:${sk}`
      );
    }
  }

  // 5. Simulate Cold-Isolate Reads via Simulated Supabase & Measure Exact Egress vs Legacy ~2.91 MB
  const natalSlicesRaw = buildAllNatalSlicesMap(engineToday);
  const natalSlicesSerializable: Record<string, Record<string, unknown>> = {};
  for (const [k, v] of Object.entries(natalSlicesRaw)) {
    natalSlicesSerializable[k] = { epistemic: v.epistemic, data: v.data };
  }
  const overviewToday = projectChartIntelligenceSlice(engineToday, 'overview', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });

  const legacyFullSnapshotPayload = {
    profile_id: profileId,
    user_id: userId,
    natal_cache_identity_hash: engineToday.natalCacheIdentityHash,
    engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
    bridge_status: engineToday.bridge.bridgeReport.bridgeStatus,
    dataset_provenance_json: {
      profileUpdatedAt,
      bridgeReport: engineToday.bridge.bridgeReport,
    },
    summary_projection_json: overviewToday.data,
    slices_json: natalSlicesSerializable,
    lineage_index_json: legacyFullLineage,
    updated_at: engineToday.computedAtUtc,
  };
  const legacyEgressBytes = jsonBytes(legacyFullSnapshotPayload);

  const db: SimulatedDb = {
    snapshots: [],
    temporalSnapshots: [],
    egressLog: [],
  };
  const simClient = createSimulatedSupabaseClient(db);
  setSnapshotStoreSupabaseOverrideForTest(simClient as never);

  try {
    const snapshotRecord: ChartIntelligenceSnapshotRecord = {
      profileId,
      userId,
      natalCacheIdentityHash: engineToday.natalCacheIdentityHash,
      engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
      bridgeStatus: engineToday.bridge.bridgeReport.bridgeStatus,
      bridgeReport: engineToday.bridge.bridgeReport,
      summaryProjection: overviewToday.data,
      natalSlices: natalSlicesSerializable,
      frameSlices,
      natalTemporalCore: core,
      lineageIndex: trimmedLineage,
      updatedAtUtc: engineToday.computedAtUtc,
    };

    await persistSnapshotToSupabase(userId, profileUpdatedAt, snapshotRecord);
    assert(db.snapshots.length === 1, 'persistSnapshotToSupabase did not store row');

    // Clear all isolate memory caches to simulate cold worker isolate!
    invalidateProfileChartIntelligenceCache(profileId);
    db.egressLog.length = 0;

    // 5a. Selective summary (whole_sign, sripati, placidus)
    for (const frame of ['whole_sign', 'sripati', 'placidus'] as const) {
      invalidateProfileChartIntelligenceCache(profileId);
      const ov = await loadOverviewSnapshotSelectively(profileId, userId, profileUpdatedAt, frame);
      assert(ov && ov.cacheTier === 'supabase_hit', `Expected supabase_hit for overview ${frame}`);
      const expectedOv = projectChartIntelligenceSlice(engineToday, 'overview', {
        houseFrame: frame,
        laboratoryActive: false,
      });
      assert(
        JSON.stringify(ov.overviewData) === JSON.stringify(expectedOv.data),
        `Selective overview parity failed for ${frame}`
      );
    }

    // 5b. Selective alternate-frame slices via RPC
    for (const frame of ['sripati', 'placidus'] as const) {
      for (const sk of ['planets', 'houses', 'structural'] as const) {
        invalidateProfileChartIntelligenceCache(profileId);
        const sl = await loadNatalSliceSelectively(profileId, userId, profileUpdatedAt, sk, frame);
        assert(sl && sl.cacheTier === 'supabase_hit', `Expected RPC hit for ${frame}:${sk}`);
      }
    }

    // 5c. Selective lineage (`him:3-9` = 0 DB egress, `planet:Saturn` = ~2 KB RPC egress)
    invalidateProfileChartIntelligenceCache(profileId);
    const egressBeforeHim = db.egressLog.length;
    const lazyHim = await loadLineageEntrySelectively(profileId, userId, profileUpdatedAt, 'him:3-9');
    assert(
      lazyHim && db.egressLog.length === egressBeforeHim,
      'him:3-9 must resolve with ZERO Supabase queries'
    );

    const saturnLineage = await loadLineageEntrySelectively(profileId, userId, profileUpdatedAt, 'planet:Saturn');
    assert(
      saturnLineage &&
        JSON.stringify(saturnLineage.lineage) ===
          JSON.stringify(resolveLineageEntity(trimmedLineage, 'planet:Saturn', { laboratoryActive: false })),
      'Selective RPC lineage parity mismatch for planet:Saturn'
    );

    // 5d. Non-today overview timing + temporal cache roundtrip + NatalTemporalCore cold-hit
    invalidateProfileChartIntelligenceCache(profileId);
    const loadedCore = await loadNatalTemporalCoreSelectively(profileId, userId, profileUpdatedAt);
    assert(loadedCore && loadedCore.cacheTier === 'supabase_hit', 'Expected cold load of NatalTemporalCore');
    const reprojectedFuture = runTemporalStageFromCore(loadedCore.core, {
      targetDateIso: futureDateIso,
      transitSnapshot: futureTransit,
    });
    const ovFuture = projectOverviewTimingOverlay(reprojectedFuture);
    const futureRadarProj = projectTimingRadarFromEngine({
      engine: reprojectedFuture,
      profileName: bridgeInput.name,
      transitsDate: futureDateIso,
    });
    await upsertTemporalSnapshotToSupabase({
      profileId,
      userId,
      natalCacheIdentityHash: reprojectedFuture.natalCacheIdentityHash,
      targetDateIso: futureDateIso,
      houseFrame: 'whole_sign',
      transitVariantKey: 'deterministic_local',
      temporalSlice: {
        epistemic: projectChartIntelligenceSlice(reprojectedFuture, 'temporal').epistemic,
        data: projectChartIntelligenceSlice(reprojectedFuture, 'temporal').data,
      },
      domainsSlice: {
        epistemic: projectChartIntelligenceSlice(reprojectedFuture, 'domains').epistemic,
        data: projectChartIntelligenceSlice(reprojectedFuture, 'domains').data,
      },
      overviewTiming: ovFuture,
      timingRadar: futureRadarProj as unknown as Record<string, unknown>,
    });

    const cachedTemporalSlice = await loadTemporalSnapshotColumns({
      profileId,
      userId,
      profileUpdatedAt,
      targetDateIso: futureDateIso,
      houseFrame: 'whole_sign',
      transitVariantKey: 'deterministic_local',
      selectTemporalSlice: true,
    });
    assert(
      cachedTemporalSlice?.temporalSlice &&
        JSON.stringify(cachedTemporalSlice.temporalSlice.data) ===
          JSON.stringify(projectChartIntelligenceSlice(engineFuture, 'temporal').data),
      'Temporal slice cache parity failed for future date'
    );

    // Verify expired temporal rows are NEVER returned
    await upsertTemporalSnapshotToSupabase({
      profileId,
      userId,
      natalCacheIdentityHash: reprojectedFuture.natalCacheIdentityHash,
      targetDateIso: '2026-01-01',
      houseFrame: 'whole_sign',
      transitVariantKey: 'deterministic_local',
      overviewTiming: ovFuture,
    });
    db.temporalSnapshots[db.temporalSnapshots.length - 1].expires_at = '2020-01-01T00:00:00.000Z';
    const expiredLookup = await loadTemporalSnapshotColumns({
      profileId,
      userId,
      profileUpdatedAt,
      natalCacheIdentityHash: reprojectedFuture.natalCacheIdentityHash,
      targetDateIso: '2026-01-01',
      houseFrame: 'whole_sign',
      transitVariantKey: 'deterministic_local',
      selectOverviewTiming: true,
    });
    assert(expiredLookup === null, 'Expired temporal snapshot row must not be returned');

    // 5e. TimingRadar cold-isolate read WITHOUT chart_json (Tier 2 cache hit & Tier 3 Core hit)
    let fallbackChartFetchCount = 0;
    const forbiddenFallback = async (): Promise<CompiledChartData | null> => {
      fallbackChartFetchCount += 1;
      throw new Error('TimingRadar should NOT request chart_json when temporal snapshot or NatalTemporalCore hits!');
    };

    // Tier 2 hit (profile_temporal_snapshots.timing_radar_json)
    invalidateProfileChartIntelligenceCache(profileId);
    const radarTier2 = await buildTimingRadarForProfile({
      profileId,
      profileName: bridgeInput.name,
      chartJson: null,
      userId,
      loadFallbackChartJson: forbiddenFallback,
      mode: 'vedic',
      profileMeta: { ...bridgeInput, chart_json: undefined },
      referenceDateIso: futureDateIso,
      includeProse: false,
    });
    assert(fallbackChartFetchCount === 0, 'Tier 2 TimingRadar must NOT load chart_json');
    assert(
      radarTier2.dashaLadder[0]?.lord ===
        projectTimingRadarFromEngine({ engine: engineFuture, profileName: bridgeInput.name, transitsDate: futureDateIso })
          .dashaLadder[0]?.lord,
      'Tier 2 TimingRadar dashaLadder parity failed'
    );

    // Tier 3 hit (clear temporal cache so TimingRadar computes from NatalTemporalCore without chart_json)
    db.temporalSnapshots = [];
    invalidateProfileChartIntelligenceCache(profileId);
    const radarTier3 = await buildTimingRadarForProfile({
      profileId,
      profileName: bridgeInput.name,
      chartJson: null,
      userId,
      loadFallbackChartJson: forbiddenFallback,
      mode: 'vedic',
      profileMeta: { ...bridgeInput, chart_json: undefined },
      referenceDateIso: futureDateIso,
      includeProse: false,
    });
    assert(fallbackChartFetchCount === 0, 'Tier 3 TimingRadar must NOT load chart_json');
    assert(
      radarTier3.chartVersion === radarTier2.chartVersion &&
        JSON.stringify(radarTier3.slowPlanetShifts) === JSON.stringify(radarTier2.slowPlanetShifts),
      'Tier 3 TimingRadar parity failed'
    );

    // Check egress savings:
    //  1. Every selective natal slice / overview / lineage / core / radar / domains query > 85% smaller than legacy snapshot read
    //  2. Full session total across all sampled operations > 90% smaller than legacy N * 2.6MB reads
    const nonTemporalSliceReads = db.egressLog.filter(
      (e) => !e.op.includes('temporal_slice_json')
    );
    const maxNonTemporalBytes = Math.max(...nonTemporalSliceReads.map((e) => e.bytes));
    const minNonTemporalReductionPct =
      ((legacyEgressBytes - maxNonTemporalBytes) / legacyEgressBytes) * 100;
    assert(
      minNonTemporalReductionPct > 85,
      `Expected >85% egress reduction on all natal/overview/lineage/core/radar queries; worst was ${minNonTemporalReductionPct.toFixed(2)}% (${maxNonTemporalBytes} B vs legacy ${legacyEgressBytes} B)`
    );

    const totalSelectiveBytes = db.egressLog.reduce((sum, e) => sum + e.bytes, 0);
    const totalLegacyEquivalentBytes = db.egressLog.length * legacyEgressBytes;
    const avgSessionReductionPct =
      ((totalLegacyEquivalentBytes - totalSelectiveBytes) / totalLegacyEquivalentBytes) * 100;
    assert(
      avgSessionReductionPct > 90,
      `Expected >90% average session egress reduction; got ${avgSessionReductionPct.toFixed(2)}%`
    );

    // 5f. Verify graceful pre-028 degradation (42703 / PGRST202 / 42P01)
    db.simulatePre028MissingRpcsAndCols = true;
    invalidateProfileChartIntelligenceCache(profileId);
    await persistSnapshotToSupabase(userId, profileUpdatedAt, snapshotRecord);
    const legacyOverview = await loadOverviewSnapshotSelectively(
      profileId,
      userId,
      profileUpdatedAt,
      'whole_sign'
    );
    const legacySlice = await loadNatalSliceSelectively(
      profileId,
      userId,
      profileUpdatedAt,
      'planets',
      'whole_sign'
    );
    const legacyLineage = await loadLineageEntrySelectively(
      profileId,
      userId,
      profileUpdatedAt,
      'planet:Sun'
    );
    const missingCore = await loadNatalTemporalCoreSelectively(profileId, userId, profileUpdatedAt);
    const missingTemp = await loadTemporalSnapshotColumns({
      profileId,
      userId,
      profileUpdatedAt,
      natalCacheIdentityHash: engineToday.natalCacheIdentityHash,
      targetDateIso: futureDateIso,
      houseFrame: 'whole_sign',
      transitVariantKey: 'deterministic_local',
      selectTemporalSlice: true,
    });
    assert(
      legacyOverview && legacySlice && legacyLineage && missingCore === null && missingTemp === null,
      'Pre-028 graceful fallback check failed'
    );

    // 6. Verify 0 node:* imports inside server/services/chartIntelligence/
    const ciDir = path.resolve(process.cwd(), 'server/services/chartIntelligence');
    const ciFiles = fs.readdirSync(ciDir).filter((f) => f.endsWith('.ts'));
    for (const file of ciFiles) {
      const content = fs.readFileSync(path.join(ciDir, file), 'utf8');
      assert(
        !/from\s+['"]node:/.test(content),
        `Found forbidden node:* import inside CF-Worker module chartIntelligence/${file}`
      );
    }

    // Also verify applied overlay parity helper
    const baseOv = overviewToday.data;
    const appliedOv = applyOverviewTimingOverlay(baseOv, projectOverviewTimingOverlay(engineToday));
    assert(
      JSON.stringify(appliedOv.domainPulse) === JSON.stringify(baseOv.domainPulse),
      'applyOverviewTimingOverlay should preserve overview domainPulse on same date'
    );

    const summary = {
      status: 'PASSED',
      legacySnapshotBytes: legacyEgressBytes,
      natalTemporalCoreBytes: coreBytes,
      trimmedLineageBytes: trimmedBytes,
      legacyLineageBytes,
      worstNatalOrCoreOrRadarQueryBytes: maxNonTemporalBytes,
      minNatalOrCoreOrRadarReductionPct: Number(minNonTemporalReductionPct.toFixed(2)),
      avgSessionEgressReductionPct: Number(avgSessionReductionPct.toFixed(2)),
      operationsSampled: db.egressLog.length,
      fallbackChartFetchCount,
      todayTemporalTtlExpiresSample: computeTemporalSnapshotExpiresAtIso(todayIso),
      pureWebStandardChartIntelligenceFiles: ciFiles.length,
    };

    console.log('[verifyPhase2SnapshotIsolation] ALL CHECKS PASSED:', JSON.stringify(summary, null, 2));
  } finally {
    setSnapshotStoreSupabaseOverrideForTest(null);
  }
}

main().catch((err) => {
  console.error('[verifyPhase2SnapshotIsolation] FAILED:', err);
  process.exit(1);
});
