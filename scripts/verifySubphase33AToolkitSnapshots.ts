/**
 * Subphase 3.3-A Offline Verification Suite:
 * Analytical Toolkit (AT01–AT08) & Cached Snapshot Grounding
 *
 * Strictly offline (0 live DB writes, 0 live API calls, 0 LLM calls, 0 credit mutations).
 *
 * Verifies:
 *  1. Pure Web-standard ESM (`0 node:*` imports) across analyticalToolkit & chartIntelligence & orchestration.
 *  2. Cold `createSupabaseToolkitRepository -> createAnalyticalToolkitGateway` with persisted gzipped snapshots
 *     (`profile_analytical_snapshots` + `profile_temporal_snapshots`) on BOTH Node.js and Cloudflare Worker
 *     (`CLOUDFLARE_WORKER=1`) executes R0–R3 slices across `whole_sign`, `sripati`, and `placidus` with
 *     ZERO calls to `runChartIntelligenceNatalPipeline()`.
 *  3. Monotonic R0 <= R1 <= R2 <= R3 payload scaling on persisted slices + frozen `EntityRef` contracts + zero `__core_stub__`.
 *  4. `getEvidenceLineage` resolves selectively via `loadPersistedLineageEntry` (`lineage_index_json` / RPC),
 *     including honest `found: false` partial disclosure on legitimately missing URIs.
 *  5. `AT05` (`domains`) & `AT06` (`temporal`) read persisted gzipped temporal/domains slices cleanly and also degrade
 *     honestly without throwing when temporal cache rows for an uncached future date are absent.
 *  6. Exhaustive all-82-tool sweep over persisted-snapshot `supabaseToolkitRepo` on Node.js and Worker (`0` recomputations).
 *  7. Fail-closed `snapshotPending: true` gating on missing snapshot (`CLOUDFLARE_WORKER=1` or `allowLazyV2Bridge: false`),
 *     stale `analytical_updated_at` (both warm cache and persisted store, even when `chartInputRevision` matches!),
 *     and persisted slices marked `measurementState: 'unavailable'`.
 *  8. Memory-only `updated_at` bump (unchanged `analytical_updated_at`) still hits persisted snapshot with 0 recomputations.
 *
 * Run:
 *   npx tsx scripts/verifySubphase33AToolkitSnapshots.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  ANALYTICAL_TOOLKIT_CAPABILITY_LIST,
  createAnalyticalToolkitGateway,
  FROZEN_ENTITY_REF_CONTRACT_VERSION,
  invalidateToolkitProfileCache,
  parseEntityRefUri,
} from '../server/services/analyticalToolkit';
import { adaptPersistedSliceToToolResult } from '../server/services/analyticalToolkit/snapshotSliceFallback';
import { resolveOrBridgeSnapshotBundle } from '../server/services/analyticalToolkit/v2UpgradeBridge';
import { createSupabaseToolkitRepository } from '../server/services/orchestration/supabaseToolkitRepo';
import {
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  computeProfileAnalyticalRevisions,
  getCachedLineageEntry,
  getCachedNatalBundle,
  getCachedNatalTemporalCore,
  getCachedSelectiveSlice,
  invalidateProfileChartIntelligenceCache,
  setNatalPipelineObserverForTest,
} from '../server/services/chartIntelligence';
import {
  isProvenanceFresh,
  loadLineageEntrySelectively,
  loadNatalSliceSelectively,
  loadNatalTemporalCoreSelectively,
  setSnapshotStoreSupabaseOverrideForTest,
} from '../server/services/chartIntelligenceSnapshotStore';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import {
  buildSnapshotArtifactsForProfile,
  type BackfillProfileRow,
} from './lib/snapshotArtifactBuilder';
import type { CompiledChartData } from '../server/services/chartCompiler';

function scanDirectoryForNodeBuiltins(dirPath: string): string[] {
  const violations: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      violations.push(...scanDirectoryForNodeBuiltins(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      const content = fs.readFileSync(full, 'utf8');
      if (/\bfrom\s+['"]node:/.test(content) || /\brequire\(['"]node:/.test(content)) {
        violations.push(full);
      }
    }
  }
  return violations;
}

function createInMemorySupabaseForToolkit() {
  const profiles = new Map<string, Record<string, unknown>>();
  const snapshots = new Map<string, Record<string, unknown>>();
  const temporalSnapshots = new Map<string, Record<string, unknown>>();
  const prepQueue = new Map<string, Record<string, unknown>>();

  const snapshotsKey = (r: Record<string, unknown>) =>
    `${r.profile_id}::${r.natal_cache_identity_hash}::${r.engine_bundle_version}`;
  const temporalKey = (r: Record<string, unknown>) =>
    `${r.profile_id}::${r.natal_cache_identity_hash}::${r.target_date_iso}::${r.house_frame}::${r.transit_variant_key}`;

  const client = {
    async rpc(fnName: string, args: Record<string, unknown>) {
      if (fnName === 'get_natal_snapshot_slice') {
        const rows = Array.from(snapshots.values()).filter(
          (r) =>
            r.profile_id === args.p_profile_id &&
            r.user_id === args.p_user_id &&
            r.engine_bundle_version === args.p_bundle_version
        );
        if (rows.length === 0) return { data: [], error: null };
        const row = rows[0];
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
        const rows = Array.from(snapshots.values()).filter(
          (r) =>
            r.profile_id === args.p_profile_id &&
            r.user_id === args.p_user_id &&
            r.engine_bundle_version === args.p_bundle_version
        );
        if (rows.length === 0) return { data: [], error: null };
        const row = rows[0];
        const idx = (row.lineage_index_json ?? {}) as Record<string, unknown>;
        const entityRef = String(args.p_entity_ref);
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

      if (fnName === 'enqueue_profile_preparation') {
        const key = `${args.p_profile_id}::${args.p_bundle_version}`;
        prepQueue.set(key, {
          id: `job_${prepQueue.size + 1}`,
          profile_id: args.p_profile_id,
          user_id: args.p_user_id,
          engine_bundle_version: args.p_bundle_version,
          profile_updated_at: args.p_profile_updated_at,
          status: 'pending',
          updated_at: new Date().toISOString(),
        });
        return { data: null, error: null };
      }

      return { data: null, error: { code: '42883', message: `Unknown RPC ${fnName}` } };
    },

    from(table: string) {
      const filters: Array<{ op: 'eq' | 'gt' | 'lt' | 'in'; col: string; val: unknown }> = [];
      let selectCols: string[] | null = null;
      let limitVal = 1000;
      let orderByCol: string | null = null;
      let orderAsc = true;

      const storeForTable = () => {
        if (table === 'profiles') return profiles;
        if (table === 'profile_analytical_snapshots') return snapshots;
        if (table === 'profile_temporal_snapshots') return temporalSnapshots;
        if (table === 'profile_preparation_queue') return prepQueue;
        return new Map<string, Record<string, unknown>>();
      };

      const pickCols = (row: Record<string, unknown>) => {
        if (!selectCols || selectCols.includes('*')) return { ...row };
        const out: Record<string, unknown> = {};
        for (const c of selectCols) {
          if (c in row) out[c] = row[c];
        }
        return out;
      };

      const queryRows = () => {
        let rows = Array.from(storeForTable().values()).filter((r) =>
          filters.every((f) => {
            if (f.op === 'eq') return r[f.col] === f.val;
            if (f.op === 'gt') return String(r[f.col] || '') > String(f.val || '');
            if (f.op === 'lt') return String(r[f.col] || '') < String(f.val || '');
            if (f.op === 'in') return Array.isArray(f.val) && f.val.includes(r[f.col]);
            return true;
          })
        );
        if (orderByCol) {
          const col = orderByCol;
          rows = rows.sort((a, b) => {
            const av = String(a[col] || '');
            const bv = String(b[col] || '');
            return orderAsc ? av.localeCompare(bv) : bv.localeCompare(av);
          });
        }
        return rows.slice(0, limitVal).map(pickCols);
      };

      const builder: Record<string, unknown> = {
        select(cols = '*') {
          selectCols = cols === '*' ? null : cols.split(',').map((s) => s.trim()).filter(Boolean);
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
        in(col: string, val: unknown) {
          filters.push({ op: 'in', col, val });
          return builder;
        },
        order(col: string, opts?: { ascending?: boolean }) {
          orderByCol = col;
          orderAsc = opts?.ascending !== false;
          return builder;
        },
        limit(n: number) {
          limitVal = n;
          return builder;
        },
        async maybeSingle() {
          const rows = queryRows();
          return { data: rows[0] ?? null, error: null };
        },
        async single() {
          const rows = queryRows();
          return rows[0]
            ? { data: rows[0], error: null }
            : { data: null, error: { code: 'PGRST116', message: 'Not found' } };
        },
        async upsert(payload: Record<string, unknown> | Array<Record<string, unknown>>) {
          const list = Array.isArray(payload) ? payload : [payload];
          const store = storeForTable();
          const nowIso = new Date().toISOString();
          for (const item of list) {
            const row: Record<string, unknown> = { ...item, updated_at: item.updated_at ?? nowIso };
            if (table === 'profile_analytical_snapshots') {
              store.set(snapshotsKey(row), row);
            } else if (table === 'profile_temporal_snapshots') {
              store.set(temporalKey(row), row);
            } else if (table === 'profile_preparation_queue') {
              store.set(`${row.profile_id}::${row.engine_bundle_version}`, row);
            } else {
              store.set(String(row.id ?? `${store.size + 1}`), row);
            }
          }
          return { data: null, error: null };
        },
        async insert(payload: Record<string, unknown>) {
          return (builder.upsert as (p: Record<string, unknown>) => Promise<unknown>)(payload);
        },
        update(patch: Record<string, unknown>) {
          return {
            async eq(col: string, val: unknown) {
              for (const row of storeForTable().values()) {
                if (row[col] === val) Object.assign(row, patch);
              }
              return { data: null, error: null };
            },
          };
        },
      };
      return builder;
    },
  };

  return {
    client: client as unknown as SupabaseClient,
    profiles,
    snapshots,
    temporalSnapshots,
    prepQueue,
  };
}

async function run() {
  const startedAt = Date.now();
  const prevCf = process.env.CLOUDFLARE_WORKER;

  // 1. Verify Web-ESM purity (`0 node:*` imports) across toolkit, chartIntelligence, orchestration
  const purityDirs = [
    path.resolve(process.cwd(), 'server/services/analyticalToolkit'),
    path.resolve(process.cwd(), 'server/services/chartIntelligence'),
    path.resolve(process.cwd(), 'server/services/orchestration'),
  ];
  const nodeBuiltinViolations = purityDirs.flatMap(scanDirectoryForNodeBuiltins);
  assert.equal(
    nodeBuiltinViolations.length,
    0,
    `Forbidden node:* imports: ${nodeBuiltinViolations.join(', ')}`
  );

  // 2. Build genuine compressed snapshot artifacts from real Chris 4 chart fixture
  const fixturePath = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  const rawChart = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as Record<string, unknown>;
  const meta = (rawChart.meta ?? {}) as Record<string, unknown>;
  const loc = (meta.location ?? {}) as Record<string, unknown>;
  const input = (rawChart.inputDetails ?? rawChart.input_details ?? {}) as Record<string, unknown>;

  const profileId = '00000000-0000-4000-8000-0000000033a1';
  const userId = '00000000-0000-4000-8000-0000000033a0';
  const targetDateIso = '2026-12-14';
  const baseUpdatedAt = '2026-12-05T12:00:00.000Z';

  const backfillRow: BackfillProfileRow = {
    id: profileId,
    user_id: userId,
    name: String(meta.name || input.name || 'Chris 4 Fixture'),
    short_name: 'Chris4',
    is_default: true,
    birth_date: String(meta.birthDate || input.dateOfBirth || '1985-12-25'),
    birth_time: String(meta.birthTime || input.timeOfBirth || '04:33:00'),
    birth_city: String(input.place || input.birthPlace || 'Bardhaman'),
    birth_state: 'West Bengal',
    birth_country: 'India',
    latitude: Number(loc.latitude ?? input.latitude ?? 23.25572),
    longitude: Number(loc.longitude ?? input.longitude ?? 87.85691),
    timezone_offset: Number(loc.timezoneOffset ?? input.timezone ?? 5.5),
    is_activated: true,
    updated_at: baseUpdatedAt,
    analytical_updated_at: baseUpdatedAt,
    chart_json: rawChart as unknown as CompiledChartData,
    life_context_json: null,
    natal_truth_dossier_json: null,
    natal_dossier_version: null,
  };

  // Build snapshot artifacts first (before wiring observer so build phase isn't counted as hot read)
  const artifacts = await buildSnapshotArtifactsForProfile(backfillRow, targetDateIso);
  // Align snapshot provenance timestamp to baseUpdatedAt cleanly
  artifacts.snapshotPayload.dataset_provenance_json = {
    ...artifacts.snapshotPayload.dataset_provenance_json,
    profileUpdatedAt: baseUpdatedAt,
  };

  const db = createInMemorySupabaseForToolkit();
  db.profiles.set(profileId, {
    ...backfillRow,
    chart_json: artifacts.enrichedChart,
  });
  await db.client.from('profile_analytical_snapshots').upsert(artifacts.snapshotPayload);
  await db.client.from('profile_temporal_snapshots').upsert({
    ...artifacts.temporalSnapshotPayload,
    expires_at: '2099-12-31T00:00:00.000Z',
  });

  let pipelineCalls = 0;
  setNatalPipelineObserverForTest(() => {
    pipelineCalls += 1;
  });
  setSupabaseAdminOverrideForTest(db.client);
  setSnapshotStoreSupabaseOverrideForTest(db.client);

  try {
    const repo = createSupabaseToolkitRepository();
    const gateway = createAnalyticalToolkitGateway(repo);

    // 3. Verify BOTH Node.js and Cloudflare Worker execute cold persisted snapshot reads with 0 natal recomputations
    for (const runtimeMode of ['node', 'worker'] as const) {
      if (runtimeMode === 'worker') {
        process.env.CLOUDFLARE_WORKER = '1';
      } else {
        delete process.env.CLOUDFLARE_WORKER;
      }

      invalidateToolkitProfileCache(profileId);
      pipelineCalls = 0;

      // 3a. Verify R0-R3 scaling and frame isolation across whole_sign, sripati, placidus
      for (const frame of ['whole_sign', 'sripati', 'placidus'] as const) {
        const depthBytes: number[] = [];
        for (const depth of ['R0', 'R1', 'R2', 'R3'] as const) {
          invalidateToolkitProfileCache(profileId);
          const overview = await gateway.executeTool({
            actorUserId: userId,
            profileId,
            toolId: 'getChartOverview',
            houseFrame: frame,
            retrievalDepth: depth,
            referenceDateIso: targetDateIso,
          });
          assert.equal(overview.ok, true, `${runtimeMode} ${frame} ${depth} overview failed: ${overview.error?.message}`);
          assert.equal(overview.trace.cacheTier, 'persisted_slice_hit', `${runtimeMode} ${frame} should hit persisted slice`);
          assert.equal(overview.trace.llmCallsExecuted, 0);
          assert.equal(overview.trace.creditsMutated, 0);
          assert.equal(overview.verification.canonicalCompositesAuthorized, false);
          assert.equal(JSON.stringify(overview).includes('__core_stub__'), false, '__core_stub__ leaked');
          depthBytes.push(JSON.stringify(overview.data).length);
        }
        assert(
          depthBytes[0] <= depthBytes[1] && depthBytes[1] <= depthBytes[2] && depthBytes[2] <= depthBytes[3],
          `${runtimeMode} ${frame} R0<=R1<=R2<=R3 invariant failed: ${depthBytes.join(' <= ')}`
        );
      }

      // 3b. Verify selective lineage entry retrieval (valid hit & honest missing key)
      invalidateToolkitProfileCache(profileId);
      const lineageHit = await gateway.executeTool({
        actorUserId: userId,
        profileId,
        toolId: 'getEvidenceLineage',
        subject: 'Jupiter',
        retrievalDepth: 'R2',
        referenceDateIso: targetDateIso,
      });
      assert.equal(lineageHit.ok, true, `${runtimeMode} getEvidenceLineage failed: ${lineageHit.error?.message}`);
      assert.equal(lineageHit.trace.cacheTier, 'persisted_slice_hit');
      assert.equal(lineageHit.data?.source, 'persisted_lineage_index');
      assert.equal(lineageHit.data?.entityRef, 'planet:Jupiter');
      assert(
        lineageHit.entityRefs.length === 1 &&
          lineageHit.entityRefs[0].contractVersion === FROZEN_ENTITY_REF_CONTRACT_VERSION &&
          parseEntityRefUri(lineageHit.entityRefs[0].canonicalUri)?.entityId === 'Jupiter',
        `${runtimeMode} getEvidenceLineage must return frozen EntityRef`
      );

      const lineageMiss = await gateway.executeTool({
        actorUserId: userId,
        profileId,
        toolId: 'getEvidenceLineage',
        params: { entityRef: 'planet:NonExistentBody' },
        retrievalDepth: 'R1',
        referenceDateIso: targetDateIso,
      });
      assert.equal(lineageMiss.ok, true);
      assert.equal(lineageMiss.status, 'partial');
      assert.equal(lineageMiss.data?.found, false);

      // 3c. Verify AT05 domains read persisted gzipped domains_slice_json from profile_temporal_snapshots
      invalidateToolkitProfileCache(profileId);
      const domainPersisted = await gateway.executeTool({
        actorUserId: userId,
        profileId,
        toolId: 'getDomainIntelligence',
        domainId: 'career',
        retrievalDepth: 'R2',
        referenceDateIso: targetDateIso,
      });
      assert.equal(domainPersisted.ok, true, `${runtimeMode} persisted AT05 getDomainIntelligence failed`);
      assert.equal(domainPersisted.trace.cacheTier, 'persisted_slice_hit');
      assert.equal(domainPersisted.data?.sliceKey, 'domains');
      assert(
        domainPersisted.entityRefs.some((r) => r.canonicalUri === 'domain:career'),
        'AT05 persisted domain must include frozen domain:career EntityRef'
      );

      // 3d. Verify AT05 degrades cleanly (0 TypeErrors, 0 natal recomputations) on uncached future date
      invalidateToolkitProfileCache(profileId);
      const domainUncachedDate = await gateway.executeTool({
        actorUserId: userId,
        profileId,
        toolId: 'getDomainMatrix',
        domainId: 'career',
        retrievalDepth: 'R3',
        referenceDateIso: '2028-06-15',
      });
      assert.equal(domainUncachedDate.ok, true, `${runtimeMode} uncached-date AT05 getDomainMatrix should succeed via NatalTemporalCore k08`);
      assert.equal(domainUncachedDate.status, 'partial');

      // 3e. Verify AT06 temporal tools execute cleanly from NatalTemporalCore with 0 natal recomputations
      invalidateToolkitProfileCache(profileId);
      const periods = await gateway.executeTool({
        actorUserId: userId,
        profileId,
        toolId: 'getCurrentPeriods',
        retrievalDepth: 'R2',
        referenceDateIso: targetDateIso,
      });
      assert.equal(periods.ok, true, `${runtimeMode} getCurrentPeriods failed`);
      const dynDomain = await gateway.executeTool({
        actorUserId: userId,
        profileId,
        toolId: 'getDynamicDomainProfile',
        domainId: 'career',
        retrievalDepth: 'R2',
        referenceDateIso: targetDateIso,
      });
      assert.equal(dynDomain.ok, true, `${runtimeMode} getDynamicDomainProfile failed`);

      // 3f. Sweep ALL 82 registered tools against cold persisted snapshot repo
      invalidateToolkitProfileCache(profileId);
      for (const spec of ANALYTICAL_TOOLKIT_CAPABILITY_LIST) {
        const res = await gateway.executeTool({
          actorUserId: userId,
          profileId,
          toolId: spec.toolId,
          retrievalDepth: 'R2',
          dimension: spec.requiresExplicitDimension ? 'bav_natal_bindus' : undefined,
          subject: 'Jupiter',
          targetHouse: 10,
          domainId: 'career',
          referenceDateIso: targetDateIso,
        });
        assert.equal(res.trace.llmCallsExecuted, 0, `${spec.toolId} must execute 0 LLM calls`);
        assert.equal(res.trace.creditsMutated, 0, `${spec.toolId} must mutate 0 credits`);
        assert.equal(res.verification.canonicalCompositesAuthorized, false);
        assert.equal(JSON.stringify(res).includes('__core_stub__'), false, `${spec.toolId} leaked __core_stub__`);
      }

      assert.equal(
        pipelineCalls,
        0,
        `${runtimeMode}: expected ZERO runChartIntelligenceNatalPipeline() calls across all 82 tools + frame sweeps, got ${pipelineCalls}`
      );
    }

    // 4. Verify non-analytical updated_at bump (with matching analytical_updated_at) stays warm/fresh
    delete process.env.CLOUDFLARE_WORKER;
    const profileRow = db.profiles.get(profileId)!;
    profileRow.updated_at = '2026-12-10T00:00:00.000Z';
    invalidateToolkitProfileCache(profileId);
    pipelineCalls = 0;
    const afterMemoryBump = await gateway.executeTool({
      actorUserId: userId,
      profileId,
      toolId: 'getHouseIntelligence',
      targetHouse: 10,
      retrievalDepth: 'R1',
      referenceDateIso: targetDateIso,
    });
    assert.equal(afterMemoryBump.ok, true);
    assert.equal(afterMemoryBump.trace.cacheTier, 'persisted_slice_hit');
    assert.equal(pipelineCalls, 0, 'updated_at-only bump must NOT trigger natal recomputation');

    // 5. Verify stale analytical_updated_at fails closed EVEN WHEN chartInputRevision matches!
    const matchingRevs = computeProfileAnalyticalRevisions(backfillRow);
    const staleAnalyticalAt = '2026-12-14T20:00:00.000Z';
    const provCheckStale = isProvenanceFresh(artifacts.snapshotPayload.dataset_provenance_json, {
      profileUpdatedAt: staleAnalyticalAt,
      analyticalUpdatedAt: staleAnalyticalAt,
      birthInputRevision: matchingRevs.birthInputRevision,
      chartInputRevision: matchingRevs.chartInputRevision,
    });
    assert.equal(
      provCheckStale.fresh,
      false,
      'isProvenanceFresh must fail closed when analyticalUpdatedAt > saved snapshot timestamp even if chartInputRevision matches'
    );

    // Also verify warm cache rejects stale analyticalUpdatedAt even though previous calls warmed it!
    assert.equal(
      getCachedNatalBundle(profileId, staleAnalyticalAt, CHART_INTELLIGENCE_BUNDLE_VERSION, {
        ...matchingRevs,
        analyticalUpdatedAt: staleAnalyticalAt,
      }),
      null,
      'Warm natalBundleCache must fail closed on newer analyticalUpdatedAt'
    );
    assert.equal(
      getCachedNatalTemporalCore(profileId, staleAnalyticalAt, CHART_INTELLIGENCE_BUNDLE_VERSION, {
        ...matchingRevs,
        analyticalUpdatedAt: staleAnalyticalAt,
      }),
      null,
      'Warm natalTemporalCoreCache must fail closed on newer analyticalUpdatedAt'
    );
    assert.equal(
      getCachedSelectiveSlice(profileId, staleAnalyticalAt, CHART_INTELLIGENCE_BUNDLE_VERSION, 'houses', 'whole_sign', {
        ...matchingRevs,
        analyticalUpdatedAt: staleAnalyticalAt,
      }),
      null,
      'Warm selectiveSliceCache must fail closed on newer analyticalUpdatedAt'
    );
    assert.equal(
      getCachedLineageEntry(profileId, staleAnalyticalAt, CHART_INTELLIGENCE_BUNDLE_VERSION, 'planet:Jupiter', {
        ...matchingRevs,
        analyticalUpdatedAt: staleAnalyticalAt,
      }),
      null,
      'Warm lineageEntryCache must fail closed on newer analyticalUpdatedAt'
    );

    // Check selective store loaders reject stale analytical_updated_at
    assert.equal(
      await loadNatalTemporalCoreSelectively(profileId, userId, {
        profileUpdatedAt: staleAnalyticalAt,
        analyticalUpdatedAt: staleAnalyticalAt,
        ...matchingRevs,
      }),
      null
    );
    assert.equal(
      await loadNatalSliceSelectively(
        profileId,
        userId,
        { profileUpdatedAt: staleAnalyticalAt, analyticalUpdatedAt: staleAnalyticalAt, ...matchingRevs },
        'planets',
        'whole_sign'
      ),
      null
    );
    assert.equal(
      await loadLineageEntrySelectively(
        profileId,
        userId,
        { profileUpdatedAt: staleAnalyticalAt, analyticalUpdatedAt: staleAnalyticalAt, ...matchingRevs },
        'planet:Jupiter'
      ),
      null
    );

    // Gateway with stale analytical_updated_at & allowLazyV2Bridge: false MUST fail closed with snapshotPending: true!
    profileRow.analytical_updated_at = staleAnalyticalAt;
    profileRow.updated_at = staleAnalyticalAt;
    db.prepQueue.clear();
    pipelineCalls = 0;
    const staleBlocked = await gateway.executeTool({
      actorUserId: userId,
      profileId,
      toolId: 'getPlanetaryHealth',
      subject: 'Jupiter',
      retrievalDepth: 'R1',
      referenceDateIso: targetDateIso,
      allowLazyV2Bridge: false,
    });
    assert.equal(staleBlocked.ok, false);
    assert.equal(staleBlocked.status, 'unavailable');
    assert.equal(staleBlocked.error?.code, 'CAPABILITY_UNAVAILABLE');
    assert.equal(staleBlocked.error?.details?.snapshotPending, true);
    assert.equal(db.prepQueue.size, 1, 'Stale snapshot fail-closed must best-effort enqueue prep job');
    assert.equal(pipelineCalls, 0);

    // 6. Missing snapshot with allowLazyV2Bridge: false + hasExistingSnapshot: true MUST fail closed with snapshotPending: true
    db.snapshots.clear();
    db.prepQueue.clear();
    invalidateToolkitProfileCache(profileId);
    pipelineCalls = 0;
    const noBridgeMissing = await gateway.executeTool({
      actorUserId: userId,
      profileId,
      toolId: 'getChartOverview',
      retrievalDepth: 'R1',
      referenceDateIso: targetDateIso,
      allowLazyV2Bridge: false,
    });
    assert.equal(noBridgeMissing.ok, false);
    assert.equal(noBridgeMissing.status, 'unavailable');
    assert.equal(noBridgeMissing.error?.details?.snapshotPending, true);
    assert.equal(pipelineCalls, 0);

    // Even resolveOrBridgeSnapshotBundle directly with hasExistingSnapshot: true & allowLazyV2Bridge: false fails closed
    let threwSnapshotPending = false;
    try {
      await resolveOrBridgeSnapshotBundle({
        authorized: {
          userId,
          profile: profileRow as unknown as BackfillProfileRow,
          hasExistingSnapshot: true,
        },
        referenceDateIso: targetDateIso,
        allowLazyV2Bridge: false,
        repository: repo,
      });
    } catch (err) {
      threwSnapshotPending =
        err instanceof Error && (err as Error & { code?: string }).code === 'SNAPSHOT_PENDING';
    }
    assert.equal(threwSnapshotPending, true, 'allowLazyV2Bridge=false with hasExistingSnapshot=true must throw SnapshotPendingError when snapshot is absent/stale');
    assert.equal(pipelineCalls, 0);

    // 7. Unavailable persisted slice never masquerades as provisional finding
    const fakeBundle = await resolveOrBridgeSnapshotBundle({
      authorized: {
        userId,
        profile: { ...backfillRow, updated_at: baseUpdatedAt, analytical_updated_at: baseUpdatedAt },
      },
      referenceDateIso: targetDateIso,
      allowLazyV2Bridge: true,
      repository: repo,
    });
    const unavailableAdapt = adaptPersistedSliceToToolResult({
      spec: ANALYTICAL_TOOLKIT_CAPABILITY_LIST.find((s) => s.toolId === 'getHouseIntelligence')!,
      request: { actorUserId: userId, profileId, toolId: 'getHouseIntelligence' },
      snapshot: fakeBundle.snapshot,
      depth: 'R1',
      houseFrame: 'whole_sign',
      slice: {
        sliceKey: 'houses',
        houseFrame: 'whole_sign',
        epistemic: { measurementState: 'unavailable', trustCeiling: 'unavailable' },
        data: { insufficientInputs: true },
        cacheTier: 'supabase_hit',
      },
    });
    assert.equal(unavailableAdapt.status, 'unavailable');
    assert.equal(unavailableAdapt.data, null);
    assert.equal(unavailableAdapt.findings.length, 0);
    assert.equal(unavailableAdapt.verification.trustCeiling, 'unavailable');

    console.log(
      JSON.stringify(
        {
          status: 'PASSED',
          subphase: '3.3-A (Analytical Toolkit AT01-AT08 & Cached Snapshot Grounding)',
          toolsVerifiedPerRuntime: ANALYTICAL_TOOLKIT_CAPABILITY_LIST.length,
          runtimesVerified: ['node', 'cloudflare_worker_simulated'],
          framesVerified: ['whole_sign', 'sripati', 'placidus'],
          depthsVerified: ['R0', 'R1', 'R2', 'R3'],
          hotReadNatalPipelineCalls: 0,
          staleAnalyticalGateVerified: true,
          snapshotPendingFailClosedVerified: true,
          workerPureNodeBuiltinViolations: nodeBuiltinViolations.length,
          durationMs: Date.now() - startedAt,
        },
        null,
        2
      )
    );
  } finally {
    if (prevCf === undefined) delete process.env.CLOUDFLARE_WORKER;
    else process.env.CLOUDFLARE_WORKER = prevCf;
    setNatalPipelineObserverForTest(null);
    setSupabaseAdminOverrideForTest(null);
    setSnapshotStoreSupabaseOverrideForTest(null);
    invalidateToolkitProfileCache(profileId);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
