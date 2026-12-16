/**
 * Offline Acceptance Verification Suite — Working Notes Generator Phase 2
 *
 * Verifies:
 *  1. Zero `node:*` built-in imports in `server/services/workingNotes/` & `server/routes/adminWorkingNotes.ts`
 *     and zero fixture imports in `components/` or `lib/`.
 *  2. Fixture registry metadata & privacy isolation (`astroway_chris4`, `freeastroapi_chris4_v2`, `freeastroapi_synthetic_v2`).
 *  3. Digest Assembler:
 *     - On-demand timing skip when `needTiming: false` vs upgrade reuse when `needTiming: true`
 *     - Bounded LRU cache (max 8 entries, hit/miss behavior)
 *     - Inspection tree privacy (no lat/lon in `identitySummary`) + module slicing
 *     - Strict `uploaded_digest` validation (400 on malformed JSON, missing blocks, epistemic locks, `__proto__`)
 *     - `db_profile` + Mode B `persisted_slice_projection` fallback via mocked Supabase
 *  4. Repository CRUD, automatic `scope_classification` derivation, retired model rejection on create/update/rollback,
 *     and zero heavy-column `select('*')` queries.
 *  5. Express Admin Working Notes REST APIs (`/catalog`, `/lenses`, `/charts`, `/inspect-digest`, `/preview-source`, `/runs`)
 *     and `403 ADMIN_LAB_FORBIDDEN` + `Cache-Control: private, no-store`.
 *
 * ZERO live DB calls, ZERO OpenRouter/LLM calls, ZERO queue dispatches.
 */

import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  buildAllNatalSlicesMap,
  projectChartIntelligenceSlice,
  projectOverviewTimingOverlay,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
} from '../server/services/chartIntelligence';
import { setSnapshotStoreSupabaseOverrideForTest } from '../server/services/chartIntelligenceSnapshotStore';
import {
  assembleChartDigests,
  buildDigestInspectionTree,
  clearDigestAssemblerCacheForTest,
  DigestAssemblyError,
  extractDigestModuleSlice,
  getDigestAssemblerCacheStatsForTest,
  setDigestAssemblerSupabaseOverrideForTest,
} from '../server/services/workingNotes/digestAssembler';
import {
  getBenchmarkFixtureEntry,
  listBenchmarkFixtures,
} from '../server/services/workingNotes/fixtureRegistry';
import {
  createAnalyticalLens,
  deleteAnalyticalLens,
  LENS_COLS,
  listChartProfilesForWorkingNotes,
  listWorkingNoteRuns,
  rollbackAnalyticalLens,
  RUN_LIST_COLS,
  setWorkingNotesRepositorySupabaseOverrideForTest,
  updateAnalyticalLens,
  WorkingNotesRepoError,
} from '../server/services/workingNotes/repository';
import { assembleDigestSourcePayload } from '../server/services/workingNotes/sourceSlicer';
import adminWorkingNotesRouter from '../server/routes/adminWorkingNotes';
import type { AnalyticalLensRecord, WorkingNoteRunRecord } from '../lib/workingNotesTypes';
import { DEFAULT_OPENROUTER_MODEL, RETIRED_OPENROUTER_MODEL_IDS } from '../lib/modelDefaults';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`PHASE 2 VERIFICATION FAILED: ${msg}`);
  }
}

async function assertRejectsWithStatus(
  fn: () => Promise<unknown>,
  expectedStatus: number,
  label: string
): Promise<void> {
  let caught: unknown = null;
  try {
    await fn();
  } catch (err) {
    caught = err;
  }
  assert(caught !== null, `${label}: expected rejection but resolved`);
  const status = (caught as { statusCode?: number }).statusCode;
  assert(
    status === expectedStatus,
    `${label}: expected statusCode ${expectedStatus}, got ${String(status)} (${String(caught)})`
  );
}

function scanFilesForPattern(targets: string[], pattern: RegExp): string[] {
  const hits: string[] = [];
  for (const target of targets) {
    if (!fs.existsSync(target)) continue;
    const stat = fs.statSync(target);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
        hits.push(...scanFilesForPattern([path.join(target, entry.name)], pattern));
      }
    } else if (target.endsWith('.ts') || target.endsWith('.tsx')) {
      const content = fs.readFileSync(target, 'utf8');
      if (pattern.test(content)) {
        hits.push(target);
      }
    }
  }
  return hits;
}

/**
 * Minimal in-memory Supabase query builder mock supporting `.from()`, `.select()`,
 * `.insert()`, `.update()`, `.delete()`, `.eq()`, `.or()`, `.gt()`, `.order()`,
 * `.limit()`, `.range()`, `.maybeSingle()`, `.single()`, and `.rpc()`.
 */
function createMockSupabase(config: {
  profiles?: Array<Record<string, unknown>>;
  snapshots?: Array<Record<string, unknown>>;
  temporalSnapshots?: Array<Record<string, unknown>>;
  slicesByKey?: Record<string, unknown>;
  lenses?: AnalyticalLensRecord[];
  runs?: WorkingNoteRunRecord[];
  recordedSelects?: Array<{ table: string; columns: string }>;
}) {
  const lenses: AnalyticalLensRecord[] = [...(config.lenses ?? [])];
  const runs: WorkingNoteRunRecord[] = [...(config.runs ?? [])];
  const profiles = config.profiles ?? [];
  const snapshots = config.snapshots ?? [];
  const temporalSnapshots = config.temporalSnapshots ?? [];
  const slicesByKey = config.slicesByKey ?? {};
  const recordedSelects = config.recordedSelects ?? [];
  let lensSeq = 1;

  function makeTableBuilder(table: string) {
    let op: 'select' | 'insert' | 'update' | 'delete' = 'select';
    let selectCols = '*';
    let selectOpts: { count?: string } | undefined;
    let insertPayload: Record<string, unknown> | null = null;
    let updatePayload: Record<string, unknown> | null = null;
    const eqFilters: Array<[string, unknown]> = [];
    let orExpr: string | null = null;
    let rangeBounds: [number, number] | null = null;
    let limitCount: number | null = null;
    let orderSpec: { col: string; asc: boolean } | null = null;

    const execute = async (expectSingleMode: 'many' | 'maybeSingle' | 'single') => {
      if (op === 'select') {
        recordedSelects.push({ table, columns: selectCols });
        let rows: Array<Record<string, unknown>> = [];
        if (table === 'profiles') rows = [...profiles];
        else if (table === 'profile_analytical_snapshots') rows = [...snapshots];
        else if (table === 'profile_temporal_snapshots') rows = [...temporalSnapshots];
        else if (table === 'analytical_lenses') rows = lenses.map((l) => ({ ...l }));
        else if (table === 'working_note_generation_runs') rows = runs.map((r) => ({ ...r }));

        for (const [k, v] of eqFilters) {
          rows = rows.filter((r) => r[k] === v);
        }
        if (orExpr) {
          const m = orExpr.match(/%([^%]+)%/);
          const q = m ? m[1].toLowerCase() : '';
          if (q) {
            rows = rows.filter((r) =>
              ['name', 'short_name', 'birth_city', 'birth_country'].some((field) =>
                String(r[field] || '')
                  .toLowerCase()
                  .includes(q)
              )
            );
          }
        }
        if (orderSpec) {
          const { col, asc } = orderSpec;
          rows.sort((a, b) => {
            const av = a[col] ?? '';
            const bv = b[col] ?? '';
            if (av === bv) return 0;
            return (av < bv ? -1 : 1) * (asc ? 1 : -1);
          });
        }
        const total = rows.length;
        if (rangeBounds) {
          rows = rows.slice(rangeBounds[0], rangeBounds[1] + 1);
        }
        if (limitCount !== null) {
          rows = rows.slice(0, limitCount);
        }

        if (expectSingleMode === 'maybeSingle') {
          return { data: rows[0] ?? null, error: null };
        }
        if (expectSingleMode === 'single') {
          return rows[0]
            ? { data: rows[0], error: null }
            : { data: null, error: { code: 'PGRST116', message: 'Not found' } };
        }
        return { data: rows, error: null, count: selectOpts?.count === 'exact' ? total : undefined };
      }

      if (op === 'insert' && table === 'analytical_lenses' && insertPayload) {
        const now = new Date().toISOString();
        const created: AnalyticalLensRecord = {
          id: `00000000-0000-4000-8000-${String(lensSeq++).padStart(12, '0')}`,
          slug: String(insertPayload.slug),
          name: String(insertPayload.name),
          description: String(insertPayload.description ?? ''),
          scope_classification: insertPayload.scope_classification as AnalyticalLensRecord['scope_classification'],
          source_spec_json: insertPayload.source_spec_json as AnalyticalLensRecord['source_spec_json'],
          system_prompt: String(insertPayload.system_prompt ?? ''),
          user_prompt_template: String(insertPayload.user_prompt_template ?? ''),
          model_id: (insertPayload.model_id as string | null) ?? null,
          model_params_json: (insertPayload.model_params_json as AnalyticalLensRecord['model_params_json']) ?? {},
          is_active: insertPayload.is_active !== false,
          sort_order: Number(insertPayload.sort_order ?? 100),
          version: Number(insertPayload.version ?? 1),
          previous_versions: (insertPayload.previous_versions as AnalyticalLensRecord['previous_versions']) ?? [],
          updated_by: (insertPayload.updated_by as string | null) ?? null,
          created_at: now,
          updated_at: now,
        };
        if (lenses.some((l) => l.slug === created.slug)) {
          return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } };
        }
        lenses.push(created);
        return { data: { ...created }, error: null };
      }

      if (op === 'update' && table === 'analytical_lenses' && updatePayload) {
        const idEq = eqFilters.find(([k]) => k === 'id')?.[1];
        const idx = lenses.findIndex((l) => l.id === idEq);
        if (idx === -1) {
          return { data: null, error: { code: 'PGRST116', message: 'Lens not found' } };
        }
        const next = { ...lenses[idx], ...updatePayload } as AnalyticalLensRecord;
        lenses[idx] = next;
        return { data: { ...next }, error: null };
      }

      if (op === 'delete' && table === 'analytical_lenses') {
        const idEq = eqFilters.find(([k]) => k === 'id')?.[1];
        const idx = lenses.findIndex((l) => l.id === idEq);
        if (idx !== -1) lenses.splice(idx, 1);
        return { data: null, error: null };
      }

      return { data: null, error: { code: 'UNSUPPORTED_MOCK', message: `Unsupported ${op} on ${table}` } };
    };

    const builder: any = {
      select(cols: string, opts?: { count?: string }) {
        selectCols = cols;
        selectOpts = opts;
        return builder;
      },
      insert(payload: Record<string, unknown>) {
        op = 'insert';
        insertPayload = payload;
        return builder;
      },
      update(payload: Record<string, unknown>) {
        op = 'update';
        updatePayload = payload;
        return builder;
      },
      delete() {
        op = 'delete';
        return builder;
      },
      eq(col: string, val: unknown) {
        eqFilters.push([col, val]);
        return builder;
      },
      or(expr: string) {
        orExpr = expr;
        return builder;
      },
      gt() {
        return builder;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        orderSpec = { col, asc: opts?.ascending !== false };
        return builder;
      },
      range(from: number, to: number) {
        rangeBounds = [from, to];
        return builder;
      },
      limit(n: number) {
        limitCount = n;
        return builder;
      },
      maybeSingle() {
        return execute('maybeSingle');
      },
      single() {
        return execute('single');
      },
      then(resolve: (val: unknown) => void, reject?: (err: unknown) => void) {
        return execute('many').then(resolve, reject);
      },
    };
    return builder;
  }

  return {
    from(table: string) {
      return makeTableBuilder(table);
    },
    async rpc(fnName: string, args: Record<string, unknown>) {
      if (fnName === 'get_natal_snapshot_slice') {
        const snap = snapshots[0];
        const sliceKey = String(args.p_slice_key || '');
        const slicePayload = slicesByKey[sliceKey];
        if (!snap || !slicePayload) {
          return { data: [], error: null };
        }
        return {
          data: [
            {
              natal_cache_identity_hash: snap.natal_cache_identity_hash,
              engine_bundle_version: snap.engine_bundle_version,
              dataset_provenance_json: snap.dataset_provenance_json,
              updated_at: snap.updated_at,
              slice_payload: slicePayload,
            },
          ],
          error: null,
        };
      }
      return { data: null, error: { code: '42883', message: `function ${fnName} does not exist` } };
    },
  } as any;
}

async function dispatchRouterRequest(params: {
  router: express.Router;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  url: string;
  body?: unknown;
  isAdmin?: boolean;
}): Promise<{ status: number; headers: Record<string, string>; body: any }> {
  const app = express();
  app.use(express.json({ limit: '12mb' }));
  app.use((req: any, _res, next) => {
    req.appUser = {
      id: 'admin-test-user-1',
      email: 'admin@cosmiccouncil.pro',
      is_admin: params.isAdmin !== false,
    };
    next();
  });
  app.use('/api/admin/working-notes', params.router);

  return new Promise((resolve, reject) => {
    const server = app.listen(0, '127.0.0.1', async () => {
      try {
        const addr = server.address() as { port: number };
        const res = await fetch(`http://127.0.0.1:${addr.port}/api/admin/working-notes${params.url}`, {
          method: params.method,
          headers: params.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
          body: params.body !== undefined ? JSON.stringify(params.body) : undefined,
        });
        const headers: Record<string, string> = {};
        res.headers.forEach((v, k) => {
          headers[k.toLowerCase()] = v;
        });
        const text = await res.text();
        const parsed = text ? JSON.parse(text) : null;
        resolve({ status: res.status, headers, body: parsed });
      } catch (err) {
        reject(err);
      } finally {
        server.close();
      }
    });
  });
}

async function run() {
  const startedAt = Date.now();
  const root = process.cwd();

  // 1. Web-purity & client isolation checks
  const nodeViolations = scanFilesForPattern(
    [
      path.resolve(root, 'server/services/workingNotes'),
      path.resolve(root, 'server/routes/adminWorkingNotes.ts'),
    ],
    /(?:from\s+['"]node:|require\(['"]node:)/
  );
  assert(
    nodeViolations.length === 0,
    `Forbidden node:* imports detected in: ${nodeViolations.join(', ')}`
  );

  const clientFixtureLeaks = scanFilesForPattern(
    [path.resolve(root, 'components'), path.resolve(root, 'lib')],
    /(?:from\s+['"][^'"]*(?:fixtureRegistry|scripts\/fixtures|astroway-chris4-sanitized|freeastroapi-v2-synthetic-layer-a-sanitized|chris-4-birth-chart_8e64429a)|(?:import|require)\s*\([^)]*(?:fixtureRegistry|scripts\/fixtures))/
  );
  assert(
    clientFixtureLeaks.length === 0,
    `Raw fixtures or fixtureRegistry leaked into client bundle: ${clientFixtureLeaks.join(', ')}`
  );
  console.log('[1/6] Web-purity (0 node:* imports) & zero client fixture leakage verified.');

  // 2. Benchmark fixture registry
  const fixtures = listBenchmarkFixtures();
  assert(fixtures.length === 3, `Expected 3 benchmark fixtures, got ${fixtures.length}`);
  for (const f of fixtures) {
    assert(f.fixtureKey && f.label && f.description && f.expectedOrigin, `Incomplete fixture metadata: ${JSON.stringify(f)}`);
    assert(!('latitude' in (f as unknown as Record<string, unknown>)), 'Fixture metadata must not leak latitude');
    assert(!('longitude' in (f as unknown as Record<string, unknown>)), 'Fixture metadata must not leak longitude');
  }
  const awEntry = getBenchmarkFixtureEntry('astroway_chris4');
  const faChris4 = getBenchmarkFixtureEntry('freeastroapi_chris4_v2');
  const faSynth = getBenchmarkFixtureEntry('freeastroapi_synthetic_v2');
  assert(awEntry?.executionKind === 'astroway_layer_a', 'astroway_chris4 kind mismatch');
  assert(faChris4?.executionKind === 'saved_profile_bridge', 'freeastroapi_chris4_v2 kind mismatch');
  assert(faSynth?.executionKind === 'saved_profile_bridge', 'freeastroapi_synthetic_v2 kind mismatch');
  assert(getBenchmarkFixtureEntry('nonexistent') === null, 'Unknown fixture should return null');
  console.log('[2/6] Benchmark fixture registry verified (3 fixtures, privacy-safe metadata).');

  // 3. Digest Assembler: on-demand timing skip, cache hit, upgrade reuse, tree & slice, LRU limit, uploaded JSON
  clearDigestAssemblerCacheForTest();

  const awNatalOnly = await assembleChartDigests({
    chartSourceKind: 'fixture',
    fixtureKey: 'astroway_chris4',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    needTiming: false,
  });
  assert(awNatalOnly.natalDigest !== null, 'Expected natalDigest for astroway_chris4');
  assert(awNatalOnly.timingDigest === null, 'timingDigest must be null when needTiming is false');
  assert(awNatalOnly.evidenceOrigin.natal === 'full_canonical', `Expected full_canonical, got ${awNatalOnly.evidenceOrigin.natal}`);
  assert(awNatalOnly.cacheHit === false, 'First call must not be cacheHit');

  const awNatalCacheHit = await assembleChartDigests({
    chartSourceKind: 'fixture',
    fixtureKey: 'astroway_chris4',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    needTiming: false,
  });
  assert(awNatalCacheHit.cacheHit === true, 'Second identical natal-only call must hit LRU cache');
  assert(awNatalCacheHit.timingDigest === null, 'Cached natal-only call should still omit timingDigest when needTiming=false');

  const awUpgradedTiming = await assembleChartDigests({
    chartSourceKind: 'fixture',
    fixtureKey: 'astroway_chris4',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    needTiming: true,
  });
  assert(awUpgradedTiming.natalDigest !== null, 'Upgraded call must retain natalDigest');
  assert(awUpgradedTiming.timingDigest !== null, 'Upgraded call must compute timingDigest');
  assert(awUpgradedTiming.natalReusedFromCache === true, 'Timing upgrade must reuse cached natalBundle');
  assert(awUpgradedTiming.evidenceOrigin.timing === 'full_canonical', 'Expected full_canonical timing origin');

  const awTimingCacheHit = await assembleChartDigests({
    chartSourceKind: 'fixture',
    fixtureKey: 'astroway_chris4',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    needTiming: true,
  });
  assert(awTimingCacheHit.cacheHit === true, 'Subsequent timing call must be full LRU cacheHit');

  // Check FreeAstroAPI Chris 4 + inspection tree privacy + slice extraction
  const faRes = await assembleChartDigests({
    chartSourceKind: 'fixture',
    fixtureKey: 'freeastroapi_chris4_v2',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    needTiming: true,
  });
  assert(faRes.evidenceOrigin.natal === 'partial_bridged', `Expected partial_bridged, got ${faRes.evidenceOrigin.natal}`);
  const tree = buildDigestInspectionTree(faRes);
  assert(tree.groups.length === 2, 'Inspection tree should have natal and timing groups');
  assert(!('latitude' in (tree.identitySummary as unknown as Record<string, unknown>)), 'identitySummary must omit latitude');
  assert(!('longitude' in (tree.identitySummary as unknown as Record<string, unknown>)), 'identitySummary must omit longitude');
  const planetSlice = extractDigestModuleSlice({
    assembled: faRes,
    modulePath: 'natal.classicalDossier.planetsAll9',
  });
  assert(planetSlice.bytes > 200, 'Expected non-empty planetsAll9 slice');
  let badSliceErr: unknown = null;
  try {
    extractDigestModuleSlice({ assembled: faRes, modulePath: 'natal.nonExistent.field' });
  } catch (err) {
    badSliceErr = err;
  }
  assert(
    badSliceErr instanceof DigestAssemblyError && badSliceErr.statusCode === 400,
    'Invalid modulePath must throw DigestAssemblyError(400)'
  );

  // Synthetic fixture check
  const synthRes = await assembleChartDigests({
    chartSourceKind: 'fixture',
    fixtureKey: 'freeastroapi_synthetic_v2',
    targetDateIso: '2026-12-12',
    needTiming: false,
  });
  assert(synthRes.evidenceOrigin.natal === 'partial_bridged', 'Expected partial_bridged for synthetic fixture');

  // Verify LRU eviction at max 8 entries
  for (let i = 1; i <= 10; i++) {
    await assembleChartDigests({
      chartSourceKind: 'fixture',
      fixtureKey: 'freeastroapi_synthetic_v2',
      targetDateIso: `2026-12-${String(10 + i).padStart(2, '0')}`,
      needTiming: false,
    });
  }
  const lruStats = getDigestAssemblerCacheStatsForTest();
  assert(lruStats.size <= 8, `LRU cache exceeded max 8 entries (got ${lruStats.size})`);

  // Uploaded digest validation (valid + invalid)
  const uploadedSingle = await assembleChartDigests({
    chartSourceKind: 'uploaded_digest',
    uploadedDigest: awUpgradedTiming.natalDigest,
    needTiming: false,
  });
  assert(uploadedSingle.natalDigest !== null && uploadedSingle.timingDigest === null, 'Uploaded single natal digest failed');

  const uploadedBundle = await assembleChartDigests({
    chartSourceKind: 'uploaded_digest',
    uploadedDigest: JSON.stringify({
      natalDigest: awUpgradedTiming.natalDigest,
      timingDigest: awUpgradedTiming.timingDigest,
    }),
    needTiming: true,
  });
  assert(uploadedBundle.natalDigest !== null && uploadedBundle.timingDigest !== null, 'Uploaded bundle failed');

  await assertRejectsWithStatus(
    () => assembleChartDigests({ chartSourceKind: 'uploaded_digest', uploadedDigest: '{bad json' }),
    400,
    'Malformed JSON upload'
  );
  await assertRejectsWithStatus(
    () =>
      assembleChartDigests({
        chartSourceKind: 'uploaded_digest',
        uploadedDigest: { digestKind: 'natal_analytical_digest', schemaVersion: '1.0' },
      }),
    400,
    'Missing required blocks upload'
  );
  const badLockDigest = JSON.parse(JSON.stringify(awUpgradedTiming.natalDigest));
  badLockDigest.epistemicFoundation.epistemicLocks.compositeAuthorized = true;
  await assertRejectsWithStatus(
    () => assembleChartDigests({ chartSourceKind: 'uploaded_digest', uploadedDigest: badLockDigest }),
    400,
    'Epistemic lock violation upload'
  );
  const protoJson = '{"__proto__":{"polluted":true},"digestKind":"natal_analytical_digest"}';
  await assertRejectsWithStatus(
    () => assembleChartDigests({ chartSourceKind: 'uploaded_digest', uploadedDigest: protoJson }),
    400,
    'Prototype pollution key upload'
  );
  console.log('[3/6] Digest Assembler (fixtures, on-demand timing, LRU<=8, uploaded JSON validation) verified.');

  // 4. db_profile + Mode B persisted_slice_projection fallback via mocked Supabase
  assert(faChris4.executionKind === 'saved_profile_bridge', 'Need bridgeInput');
  const faBridge = faChris4.bridgeInput;
  const natalBundleForModeB = runChartIntelligenceNatalPipeline(faBridge, {
    productionLean: false,
    laboratoryActive: true,
  });
  const temporalEngineForModeB = runChartIntelligenceTemporalStage(natalBundleForModeB, {
    targetDateIso: '2026-12-15',
    targetUtcIso: '2026-12-15T12:00:00.000Z',
    productionLean: false,
    laboratoryActive: true,
  });
  const natalSlicesMap = buildAllNatalSlicesMap(temporalEngineForModeB);
  const temporalSlice = projectChartIntelligenceSlice(temporalEngineForModeB, 'temporal', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });
  const domainsSlice = projectChartIntelligenceSlice(temporalEngineForModeB, 'domains', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });
  const overviewTiming = projectOverviewTimingOverlay(temporalEngineForModeB);

  const modeBSlicesByKey: Record<string, unknown> = {
    ...natalSlicesMap,
    domains: domainsSlice,
    temporal: temporalSlice,
  };
  const modeBUpdatedAt = '2026-12-15T10:00:00.000Z';
  const modeBMockDb = createMockSupabase({
    profiles: [
      {
        id: 'mode-b-profile-1',
        user_id: 'user-mode-b',
        name: 'Mode B Test Profile',
        short_name: 'Mode B',
        is_default: false,
        birth_date: faBridge.birth_date,
        birth_time: faBridge.birth_time,
        birth_city: faBridge.birth_city,
        birth_state: faBridge.birth_state,
        birth_country: faBridge.birth_country,
        latitude: faBridge.latitude,
        longitude: faBridge.longitude,
        timezone_offset: faBridge.timezone_offset,
        is_activated: true,
        updated_at: modeBUpdatedAt,
        analytical_updated_at: modeBUpdatedAt,
        chart_json: null,
        canonical_layer_a_json: null,
      },
    ],
    snapshots: [
      {
        profile_id: 'mode-b-profile-1',
        user_id: 'user-mode-b',
        natal_cache_identity_hash: natalBundleForModeB.natalCacheIdentityHash,
        engine_bundle_version: natalBundleForModeB.engineBundleVersion,
        bridge_status: 'partial_bridged',
        updated_at: modeBUpdatedAt,
        dataset_provenance_json: {
          profileUpdatedAt: modeBUpdatedAt,
          analyticalUpdatedAt: modeBUpdatedAt,
          bridgeReport: natalBundleForModeB.bridge.bridgeReport,
        },
      },
    ],
    temporalSnapshots: [
      {
        profile_id: 'mode-b-profile-1',
        user_id: 'user-mode-b',
        natal_cache_identity_hash: natalBundleForModeB.natalCacheIdentityHash,
        target_date_iso: '2026-12-15',
        house_frame: 'whole_sign',
        transit_variant_key: 'default',
        expires_at: '2099-01-01T00:00:00.000Z',
        updated_at: modeBUpdatedAt,
        overview_timing_json: overviewTiming,
        temporal_slice_json: temporalSlice,
        domains_slice_json: domainsSlice,
      },
    ],
    slicesByKey: modeBSlicesByKey,
  });

  setDigestAssemblerSupabaseOverrideForTest(modeBMockDb);
  setSnapshotStoreSupabaseOverrideForTest(modeBMockDb);
  try {
    const modeBRes = await assembleChartDigests({
      chartSourceKind: 'db_profile',
      profileId: 'mode-b-profile-1',
      targetDateIso: '2026-12-15',
      houseFrame: 'whole_sign',
      mode: 'mode_b_persisted_slices',
      needTiming: true,
      bypassCache: true,
    });
    assert(
      modeBRes.evidenceOrigin.natal === 'persisted_slice_projection',
      `Expected Mode B natal origin persisted_slice_projection, got ${modeBRes.evidenceOrigin.natal}`
    );
    assert(
      modeBRes.evidenceOrigin.timing === 'persisted_slice_projection',
      `Expected Mode B timing origin persisted_slice_projection, got ${modeBRes.evidenceOrigin.timing}`
    );
    assert(
      (modeBRes.natalDigest?.epistemicFoundation?.omissionsAndLimitations?.structuredOmissions?.length ?? 0) > 0,
      'Mode B persisted slice projection must honestly disclose omissions'
    );
  } finally {
    setDigestAssemblerSupabaseOverrideForTest(null);
    setSnapshotStoreSupabaseOverrideForTest(null);
  }

  // Dry-run source preview check
  const natalOnlyPreview = assembleDigestSourcePayload({
    natalDigest: awUpgradedTiming.natalDigest,
    timingDigest: null,
    sourceSpec: { selectedPaths: ['natal.classicalDossier.planetsAll9'] },
  });
  assert(natalOnlyPreview.scopeClassification === 'natal_only', 'Expected natal_only preview');
  assert(natalOnlyPreview.assembledSourceBytes > 500, 'Expected non-empty natal preview');

  const timingPreview = assembleDigestSourcePayload({
    natalDigest: awUpgradedTiming.natalDigest,
    timingDigest: awUpgradedTiming.timingDigest,
    sourceSpec: {
      selectedPaths: [
        'natal.natalK10Adjudication.summaryCounts',
        'timing.convergenceAndAdjudicationAll9Domains.crossDomainSummaryTable',
      ],
    },
  });
  assert(timingPreview.scopeClassification === 'timing_dependent', 'Expected timing_dependent preview');
  assert(timingPreview.missingRequestedPaths.length === 0, 'Unexpected missing paths in timing preview');
  console.log('[4/6] Mode B persisted_slice_projection & dry-run source preview verified.');

  // 5. Repository CRUD, versioning, rollback, retired model rejection, zero select('*')
  const recordedSelects: Array<{ table: string; columns: string }> = [];
  const seededRetiredHistoryLens: AnalyticalLensRecord = {
    id: '00000000-0000-4000-8000-999999999999',
    slug: 'retired-history-lens',
    name: 'Retired History Test',
    description: '',
    scope_classification: 'natal_only',
    source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'], includeAvailabilityFlags: true },
    system_prompt: 'sys',
    user_prompt_template: 'usr',
    model_id: DEFAULT_OPENROUTER_MODEL,
    model_params_json: {},
    is_active: true,
    sort_order: 10,
    version: 2,
    previous_versions: [
      {
        version: 1,
        name: 'Retired History Test v1',
        description: '',
        scope_classification: 'natal_only',
        source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'], includeAvailabilityFlags: true },
        system_prompt: 'sys',
        user_prompt_template: 'usr',
        model_id: RETIRED_OPENROUTER_MODEL_IDS[0],
        model_params_json: {},
        archived_at: '2026-12-01T00:00:00.000Z',
      },
    ],
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-02T00:00:00.000Z',
  };

  const repoMockDb = createMockSupabase({
    lenses: [seededRetiredHistoryLens],
    profiles: [
      {
        id: 'prof-1',
        user_id: 'u-1',
        name: 'Aarav Sharma',
        short_name: 'Aarav',
        is_default: true,
        birth_date: '1990-05-14',
        birth_city: 'Jaipur',
        birth_state: 'Rajasthan',
        birth_country: 'India',
        latitude: 26.9124,
        longitude: 75.7873,
        is_activated: true,
        updated_at: '2026-12-10T00:00:00.000Z',
      },
    ],
    runs: [
      {
        id: 'run-1',
        run_kind: 'experimental',
        collection_run_id: null,
        lens_id: 'lens-1',
        lens_slug: 'natal-dossier',
        lens_name: 'Natal Dossier',
        lens_version: 1,
        chart_source_kind: 'fixture',
        profile_id: null,
        fixture_key: 'astroway_chris4',
        chart_label: 'Chris 4',
        scope_classification: 'natal_only',
        target_date_iso: '2026-12-15',
        house_frame: 'whole_sign',
        engine_bundle_version: 'v2',
        digest_schema_version: '1.0',
        evidence_origin: 'full_canonical',
        natal_cache_identity_hash: 'abc',
        temporal_cache_identity_hash: null,
        source_spec_hash: 'def',
        assembled_source_hash: 'ghi',
        assembled_source_bytes: 1200,
        estimated_input_tokens: 300,
        status: 'completed',
        model_used: DEFAULT_OPENROUTER_MODEL,
        prompt_snapshot_json: { system: 'secret' },
        output_markdown: '# Full Markdown Output',
        tokens_in: 300,
        tokens_out: 150,
        actual_cost_usd: 0.001,
        latency_ms: 900,
        error_message: null,
        created_by: 'admin-test-user-1',
        created_at: '2026-12-10T00:00:00.000Z',
        completed_at: '2026-12-10T00:00:01.000Z',
      },
    ],
    recordedSelects,
  });

  setWorkingNotesRepositorySupabaseOverrideForTest(repoMockDb);
  try {
    // Reject retired model on create
    await assertRejectsWithStatus(
      () =>
        createAnalyticalLens(
          {
            slug: 'bad-model-lens',
            name: 'Bad Model Lens',
            source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
            model_id: RETIRED_OPENROUTER_MODEL_IDS[0],
          },
          'admin-test-user-1'
        ),
      400,
      'Create lens with retired model'
    );

    // Create valid natal_only lens
    const created = await createAnalyticalLens(
      {
        slug: 'foundational-strength',
        name: 'Foundational Strength',
        source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
        system_prompt: 'Analyze foundational strength.',
        user_prompt_template: 'Focus on {{chartLabel}}',
        model_id: DEFAULT_OPENROUTER_MODEL,
        model_params_json: { temperature: 0.2, maxTokens: 2048 },
      },
      'admin-test-user-1'
    );
    assert(created.scope_classification === 'natal_only', 'Created lens should derive natal_only');
    assert(created.version === 1, 'Initial lens version must be 1');

    // Reject retired model on update
    await assertRejectsWithStatus(
      () =>
        updateAnalyticalLens(
          created.id,
          { model_id: RETIRED_OPENROUTER_MODEL_IDS[0] },
          'admin-test-user-1'
        ),
      400,
      'Update lens with retired model'
    );

    // Update adding timing path -> flips to timing_dependent & increments version
    const updated = await updateAnalyticalLens(
      created.id,
      {
        source_spec_json: {
          selectedPaths: [
            'natal.classicalDossier.ascendant',
            'timing.chronologicalIntelligence.activeIntervals',
          ],
        },
      },
      'admin-test-user-1'
    );
    assert(
      updated.scope_classification === 'timing_dependent',
      'Update adding timing.* must flip scope_classification to timing_dependent'
    );
    assert(updated.version === 2, 'Updated lens version must be 2');
    assert(updated.previous_versions.length === 1 && updated.previous_versions[0].version === 1, 'Version 1 must be archived');

    // Rollback to version 1 -> restores natal_only & increments version to 3
    const rolledBack = await rollbackAnalyticalLens(created.id, 1, 'admin-test-user-1');
    assert(rolledBack.scope_classification === 'natal_only', 'Rollback must restore natal_only');
    assert(rolledBack.version === 3, 'Rollback must increment version to 3');
    assert(rolledBack.previous_versions[0].version === 2, 'Version 2 must be archived on rollback');

    // Reject rollback to retired model snapshot
    await assertRejectsWithStatus(
      () => rollbackAnalyticalLens(seededRetiredHistoryLens.id, 1, 'admin-test-user-1'),
      400,
      'Rollback to retired model snapshot'
    );

    // Verify list queries never use select('*') or heavy columns
    await listWorkingNoteRuns({ limit: 10 });
    await listChartProfilesForWorkingNotes({ q: 'Aarav', limit: 10 });

    const runSelect = recordedSelects.find((s) => s.table === 'working_note_generation_runs');
    assert(runSelect && runSelect.columns === RUN_LIST_COLS, 'listWorkingNoteRuns must use RUN_LIST_COLS');
    assert(!runSelect.columns.includes('output_markdown'), 'RUN_LIST_COLS must omit output_markdown');
    assert(!runSelect.columns.includes('prompt_snapshot_json'), 'RUN_LIST_COLS must omit prompt_snapshot_json');

    const profileSelect = recordedSelects.find((s) => s.table === 'profiles');
    assert(profileSelect && !profileSelect.columns.includes('*'), 'profiles list must never use select(*)');
    assert(!profileSelect.columns.includes('chart_json'), 'profiles list must omit chart_json');
    assert(!profileSelect.columns.includes('canonical_layer_a_json'), 'profiles list must omit canonical_layer_a_json');
    assert(!profileSelect.columns.includes('latitude') && !profileSelect.columns.includes('longitude'), 'profiles list must omit lat/lon');

    const lensSelect = recordedSelects.find((s) => s.table === 'analytical_lenses');
    assert(lensSelect && lensSelect.columns === LENS_COLS, 'lens queries must use LENS_COLS');

    // 6. Admin REST router verification
    const denied = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/catalog',
      isAdmin: false,
    });
    assert(denied.status === 403 && denied.body?.code === 'ADMIN_LAB_FORBIDDEN', 'Non-admin must receive 403 ADMIN_LAB_FORBIDDEN');
    assert(denied.headers['cache-control'] === 'private, no-store', 'Expected private, no-store header');

    const catalogRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/catalog',
    });
    assert(catalogRes.status === 200 && Array.isArray(catalogRes.body?.catalog), 'GET /catalog failed');
    assert(catalogRes.headers['cache-control'] === 'private, no-store', 'GET /catalog missing no-store header');

    const inspectTreeRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/inspect-digest',
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        includeTiming: false,
      },
    });
    assert(
      inspectTreeRes.status === 200 && inspectTreeRes.body?.inspectionKind === 'tree',
      'POST /inspect-digest tree failed'
    );

    const inspectSliceRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/inspect-digest',
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        modulePath: 'natal.classicalDossier.ascendant',
      },
    });
    assert(
      inspectSliceRes.status === 200 && inspectSliceRes.body?.inspectionKind === 'slice',
      'POST /inspect-digest slice failed'
    );

    const previewDraftRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/preview-source',
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        sourceSpec: { selectedPaths: ['natal.natalK10Adjudication.summaryCounts'] },
      },
    });
    assert(
      previewDraftRes.status === 200 &&
        previewDraftRes.body?.scopeClassification === 'natal_only' &&
        previewDraftRes.body?.assembledSourceBytes > 200,
      'POST /preview-source with draft sourceSpec failed'
    );

    const previewLensRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/preview-source',
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        lensId: created.id,
      },
    });
    assert(previewLensRes.status === 200 && previewLensRes.body?.lensId === created.id, 'POST /preview-source with lensId failed');

    const chartsRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/charts?q=Aarav',
    });
    assert(chartsRes.status === 200 && chartsRes.body?.profiles?.length === 1, 'GET /charts failed');

    const runsRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/runs',
    });
    assert(runsRes.status === 200 && runsRes.body?.runs?.length === 1, 'GET /runs failed');

    const runDetailRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/runs/run-1',
    });
    assert(
      runDetailRes.status === 200 &&
        runDetailRes.body?.run?.output_markdown === '# Full Markdown Output',
      'GET /runs/:id failed'
    );

    const delRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'DELETE',
      url: `/lenses/${created.id}`,
    });
    assert(delRes.status === 200 && delRes.body?.ok === true, 'DELETE /lenses/:id failed');
  } finally {
    setWorkingNotesRepositorySupabaseOverrideForTest(null);
  }

  // Also ensure deleteAnalyticalLens error behavior works if needed
  assert(typeof deleteAnalyticalLens === 'function', 'deleteAnalyticalLens exported');
  assert(WorkingNotesRepoError.name === 'WorkingNotesRepoError', 'WorkingNotesRepoError exported');

  console.log('[5/6] Repository CRUD, versioning/rollback, retired model guards, and lightweight queries verified.');
  console.log(`[6/6] All Admin REST endpoints verified offline in ${Date.now() - startedAt} ms.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
