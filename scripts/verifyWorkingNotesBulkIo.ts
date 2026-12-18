/**
 * Offline Acceptance Verification Suite — Bulk Analytical Lens Library Import/Export
 *
 * Verifies:
 *  1. Runtime Purity & Query Discipline:
 *     - Zero `node:*` built-in imports in `lib/workingNotesTypes.ts`, `server/services/workingNotes/`,
 *       and `server/routes/adminWorkingNotes.ts`.
 *     - Zero `select('*')` queries during export, dry-run preview, and committed import.
 *     - Zero OpenRouter/LLM calls or credit RPC invocations.
 *  2. Bulk Export (`GET /api/admin/working-notes/lenses/export`):
 *     - Exports both active and inactive lenses under `cosmiccouncil_analytical_lens_library.1.0`.
 *     - Preserves portable definition fields and excludes DB/history/credential/chart fields.
 *  3. Export -> Import Round-Trip:
 *     - Unmodified export re-imported via dry-run and commit classifies every lens `unchanged`,
 *       increments 0 versions, leaves `previous_versions` untouched, and executes 0 upserts.
 *  4. Mixed Batch (`create`, `update`, `unchanged`), Non-Deletion, Broad Sources, Empty System Prompt,
 *     25-Snapshot Cap & Rollback Compatibility.
 *  5. Strict Validation & All-or-Nothing Atomicity:
 *     - Empty `user_prompt_template`, unknown digest path, retired model ID, duplicate sanitized slugs,
 *       mixed valid+invalid batch rejection (`400`), and simulated `.upsert()` DB failure rollback safety.
 *  6. Stale-Preview Concurrency (`409` on version bump / deletion / slug creation) &
 *     Admin Authorization (`403 ADMIN_LAB_FORBIDDEN` + `Cache-Control: private, no-store`).
 *
 * ZERO live DB calls, ZERO OpenRouter/LLM calls, ZERO queue dispatches.
 */

import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
  WORKING_NOTE_CONTEXT_WARNING_TOKENS,
  type AnalyticalLensImportResult,
  type AnalyticalLensLibraryExportPayload,
  type AnalyticalLensRecord,
  type LensVersionSnapshot,
} from '../lib/workingNotesTypes';
import { DEFAULT_OPENROUTER_MODEL, RETIRED_OPENROUTER_MODEL_IDS } from '../lib/modelDefaults';
import adminWorkingNotesRouter from '../server/routes/adminWorkingNotes';
import {
  LENS_COLS,
  rollbackAnalyticalLens,
  setWorkingNotesRepositorySupabaseOverrideForTest,
} from '../server/services/workingNotes/repository';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`BULK IO VERIFICATION FAILED: ${msg}`);
  }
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

function cloneJson<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

interface MockBulkSupabaseOptions {
  lenses?: AnalyticalLensRecord[];
}

function createMockSupabase(options: MockBulkSupabaseOptions) {
  const lenses: AnalyticalLensRecord[] = cloneJson(options.lenses ?? []);
  const recordedSelects: Array<{ table: string; columns: string }> = [];
  const recordedRpcs: string[] = [];
  let upsertCallCount = 0;
  let simulateNextUpsertFailure = false;
  let lensSeq = 1;

  function makeTableBuilder(table: string) {
    let op: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
    let selectCols = '*';
    let insertPayload: Record<string, unknown> | null = null;
    let updatePayload: Record<string, unknown> | null = null;
    let upsertRows: Array<Record<string, unknown>> | null = null;
    let upsertOnConflict = '';
    const eqFilters: Array<[string, unknown]> = [];
    let orderSpecs: Array<{ col: string; asc: boolean }> = [];
    let limitCount: number | null = null;

    const execute = async (expectSingleMode: 'many' | 'maybeSingle' | 'single') => {
      if (op === 'select') {
        recordedSelects.push({ table, columns: selectCols });
        let rows: Array<Record<string, unknown>> = [];
        if (table === 'analytical_lenses') {
          rows = lenses.map((l) => cloneJson(l) as unknown as Record<string, unknown>);
        }
        for (const [k, v] of eqFilters) {
          rows = rows.filter((r) => r[k] === v);
        }
        if (orderSpecs.length > 0) {
          rows.sort((a, b) => {
            for (const { col, asc } of orderSpecs) {
              const av = a[col] ?? '';
              const bv = b[col] ?? '';
              if (av !== bv) {
                return (av < bv ? -1 : 1) * (asc ? 1 : -1);
              }
            }
            return 0;
          });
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
        return { data: rows, error: null };
      }

      if (op === 'insert' && table === 'analytical_lenses' && insertPayload) {
        const now = new Date().toISOString();
        const created: AnalyticalLensRecord = {
          id: `00000000-0000-4000-9000-${String(lensSeq++).padStart(12, '0')}`,
          slug: String(insertPayload.slug),
          name: String(insertPayload.name),
          description: String(insertPayload.description ?? ''),
          scope_classification: insertPayload.scope_classification as AnalyticalLensRecord['scope_classification'],
          source_spec_json: cloneJson(
            insertPayload.source_spec_json as AnalyticalLensRecord['source_spec_json']
          ),
          system_prompt: String(insertPayload.system_prompt ?? ''),
          user_prompt_template: String(insertPayload.user_prompt_template ?? ''),
          model_id: (insertPayload.model_id as string | null) ?? null,
          model_params_json: cloneJson(
            (insertPayload.model_params_json as AnalyticalLensRecord['model_params_json']) ?? {}
          ),
          is_active: insertPayload.is_active !== false,
          sort_order: Number(insertPayload.sort_order ?? 100),
          version: Number(insertPayload.version ?? 1),
          previous_versions: cloneJson(
            (insertPayload.previous_versions as AnalyticalLensRecord['previous_versions']) ?? []
          ),
          updated_by: (insertPayload.updated_by as string | null) ?? null,
          created_at: now,
          updated_at: now,
        };
        if (lenses.some((l) => l.slug === created.slug)) {
          return {
            data: null,
            error: { code: '23505', message: 'duplicate key value violates unique constraint' },
          };
        }
        lenses.push(created);
        return { data: cloneJson(created), error: null };
      }

      if (op === 'update' && table === 'analytical_lenses' && updatePayload) {
        const idEq = eqFilters.find(([k]) => k === 'id')?.[1];
        const idx = lenses.findIndex((l) => l.id === idEq);
        if (idx === -1) {
          return { data: null, error: { code: 'PGRST116', message: 'Lens not found' } };
        }
        const next = cloneJson({ ...lenses[idx], ...updatePayload }) as AnalyticalLensRecord;
        lenses[idx] = next;
        return { data: cloneJson(next), error: null };
      }

      if (op === 'upsert' && table === 'analytical_lenses' && upsertRows) {
        recordedSelects.push({ table, columns: selectCols });
        upsertCallCount += 1;

        if (simulateNextUpsertFailure) {
          simulateNextUpsertFailure = false;
          return {
            data: null,
            error: { code: 'XX000', message: 'Simulated atomic PostgREST upsert failure' },
          };
        }

        const conflictCol = upsertOnConflict || 'slug';
        // Apply atomically onto a working copy first so failure simulation leaves 0 partial state
        const nextTable = cloneJson(lenses);
        const applied: AnalyticalLensRecord[] = [];

        for (const rawRow of upsertRows) {
          const row = cloneJson(rawRow) as unknown as AnalyticalLensRecord;
          const existingIdx = nextTable.findIndex(
            (l) => (l as unknown as Record<string, unknown>)[conflictCol] === rawRow[conflictCol]
          );
          if (existingIdx >= 0) {
            nextTable[existingIdx] = row;
          } else {
            nextTable.push(row);
          }
          applied.push(cloneJson(row));
        }

        lenses.length = 0;
        lenses.push(...nextTable);
        return { data: applied, error: null };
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
      select(cols: string) {
        selectCols = cols;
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
      upsert(rows: Array<Record<string, unknown>>, opts?: { onConflict?: string }) {
        op = 'upsert';
        upsertRows = rows;
        upsertOnConflict = opts?.onConflict ?? '';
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
      order(col: string, opts?: { ascending?: boolean }) {
        orderSpecs.push({ col, asc: opts?.ascending !== false });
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
    lenses,
    recordedSelects,
    recordedRpcs,
    getUpsertCallCount: () => upsertCallCount,
    resetUpsertCallCount: () => {
      upsertCallCount = 0;
    },
    triggerNextUpsertFailure: () => {
      simulateNextUpsertFailure = true;
    },
    client: {
      from(table: string) {
        return makeTableBuilder(table);
      },
      async rpc(fnName: string) {
        recordedRpcs.push(fnName);
        return { data: null, error: { code: '42883', message: `Unexpected RPC call ${fnName}` } };
      },
    } as any,
  };
}

async function dispatchRouterRequest(params: {
  router: express.Router;
  method: 'GET' | 'POST';
  url: string;
  body?: unknown;
  isAdmin?: boolean;
}): Promise<{ status: number; headers: Record<string, string>; body: any }> {
  const app = express();
  app.use(express.json({ limit: '12mb' }));
  app.use((req: any, _res, next) => {
    req.appUser = {
      id: 'admin-bulk-verifier',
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

function makeSeedSnapshot(version: number, name: string): LensVersionSnapshot {
  return {
    version,
    name,
    description: `Snapshot v${version}`,
    scope_classification: 'natal_only',
    source_spec_json: {
      selectedPaths: ['natal.classicalDossier.ascendant'],
      includeAvailabilityFlags: true,
    },
    system_prompt: `System prompt v${version}`,
    user_prompt_template: `Analyze {{chart_label}} v${version}`,
    model_id: DEFAULT_OPENROUTER_MODEL,
    model_params_json: {},
    archived_at: '2026-12-01T00:00:00.000Z',
  };
}

async function run() {
  const startedAt = Date.now();
  const root = process.cwd();

  // --------------------------------------------------------------------------
  // 1. Runtime Purity & Static Discipline
  // --------------------------------------------------------------------------
  const nodeViolations = scanFilesForPattern(
    [
      path.resolve(root, 'lib/workingNotesTypes.ts'),
      path.resolve(root, 'server/services/workingNotes'),
      path.resolve(root, 'server/routes/adminWorkingNotes.ts'),
    ],
    /(?:from\s+['"]node:|require\(['"]node:)/
  );
  assert(
    nodeViolations.length === 0,
    `Forbidden node:* imports detected in: ${nodeViolations.join(', ')}`
  );
  console.log('[1/6] Web-purity (0 node:* imports in lib/workingNotesTypes, workingNotes service, adminWorkingNotes) verified.');

  // Seed initial analytical lenses
  const seededHistory25: LensVersionSnapshot[] = Array.from({ length: 25 }, (_, i) =>
    makeSeedSnapshot(25 - i, `Seed History ${25 - i}`)
  );

  const initialLenses: AnalyticalLensRecord[] = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'lagna-core',
      name: 'Lagna Core Architecture',
      description: 'Foundational ascendant assessment',
      scope_classification: 'natal_only',
      source_spec_json: {
        selectedPaths: ['natal.classicalDossier.ascendant'],
        includeAvailabilityFlags: true,
      },
      system_prompt: 'Ground strictly in Ascendant JSON.',
      user_prompt_template: 'Analyze Lagna for {{chart_label}}:\n{{source_json}}',
      model_id: DEFAULT_OPENROUTER_MODEL,
      model_params_json: { temperature: 0.2, maxTokens: 2048 },
      is_active: true,
      sort_order: 10,
      version: 26,
      previous_versions: seededHistory25,
      updated_by: 'admin-seed-secret-uid',
      created_at: '2026-11-01T00:00:00.000Z',
      updated_at: '2026-12-01T00:00:00.000Z',
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      slug: 'inactive-dasha-draft',
      name: 'Inactive Dasha Draft',
      description: 'Paused timing template',
      scope_classification: 'timing_dependent',
      source_spec_json: {
        selectedPaths: ['timing.chronologicalIntelligence.activeIntervals'],
        includeAvailabilityFlags: true,
      },
      system_prompt: '',
      user_prompt_template: 'Summarize active Dasha stack:\n{{source_json}}',
      model_id: null,
      model_params_json: {}, // equivalent to { disableReasoning: false }
      is_active: false,
      sort_order: 20,
      version: 3,
      previous_versions: [makeSeedSnapshot(2, 'Inactive v2'), makeSeedSnapshot(1, 'Inactive v1')],
      updated_by: 'admin-seed-secret-uid',
      created_at: '2026-11-05T00:00:00.000Z',
      updated_at: '2026-12-05T00:00:00.000Z',
    },
    {
      id: '33333333-3333-4333-8333-333333333333',
      slug: 'omitted-untouched-lens',
      name: 'Untouched Existing Lens',
      description: 'Must survive partial library imports intact',
      scope_classification: 'natal_only',
      source_spec_json: {
        selectedPaths: ['natal.epistemicFoundation.identity'],
        includeAvailabilityFlags: true,
      },
      system_prompt: 'Keep intact.',
      user_prompt_template: 'Identity check:\n{{source_json}}',
      model_id: null,
      model_params_json: {},
      is_active: true,
      sort_order: 30,
      version: 1,
      previous_versions: [],
      updated_by: null,
      created_at: '2026-11-10T00:00:00.000Z',
      updated_at: '2026-11-10T00:00:00.000Z',
    },
  ];

  const mockDb = createMockSupabase({ lenses: initialLenses });
  setWorkingNotesRepositorySupabaseOverrideForTest(mockDb.client);
  const originalFetch = globalThis.fetch;
  const externalFetchUrls: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (!urlStr.startsWith('http://127.0.0.1:')) {
      externalFetchUrls.push(urlStr);
      throw new Error(`Unexpected external fetch call during offline Bulk IO test: ${urlStr}`);
    }
    return originalFetch(input, init);
  }) as typeof fetch;

  try {
    // ------------------------------------------------------------------------
    // 2. Bulk Export Verification
    // ------------------------------------------------------------------------
    const exportRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/lenses/export',
    });
    assert(exportRes.status === 200, `GET /lenses/export expected 200, got ${exportRes.status}`);
    assert(
      exportRes.headers['cache-control'] === 'private, no-store',
      'GET /lenses/export must set Cache-Control: private, no-store'
    );

    const exported = exportRes.body as AnalyticalLensLibraryExportPayload;
    assert(
      exported.formatVersion === ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
      `Unexpected export formatVersion: ${exported.formatVersion}`
    );
    assert(exported.lensCount === 3 && exported.lenses.length === 3, 'Export must include both active and inactive lenses');

    const exportedActive = exported.lenses.find((l) => l.slug === 'lagna-core');
    const exportedInactive = exported.lenses.find((l) => l.slug === 'inactive-dasha-draft');
    assert(exportedActive && exportedActive.is_active === true, 'Active lens missing from export');
    assert(exportedInactive && exportedInactive.is_active === false, 'Inactive lens missing from export');
    assert(
      exportedActive.model_id === DEFAULT_OPENROUTER_MODEL &&
        exportedActive.model_params_json.temperature === 0.2 &&
        exportedActive.sort_order === 10,
      'Exported fields mismatch'
    );

    for (const item of exported.lenses) {
      const rec = item as unknown as Record<string, unknown>;
      for (const forbidden of ['id', 'previous_versions', 'updated_by', 'created_at', 'updated_at']) {
        assert(!(forbidden in rec), `Export must exclude internal DB field "${forbidden}"`);
      }
      assert('slug' in rec && 'name' in rec && 'description' in rec, 'Missing identity fields');
      assert('source_spec_json' in rec && 'system_prompt' in rec && 'user_prompt_template' in rec, 'Missing prompt/source fields');
      assert('model_id' in rec && 'model_params_json' in rec && 'is_active' in rec && 'sort_order' in rec, 'Missing config fields');
    }
    console.log('[2/6] Bulk Export (active + inactive lenses, portable schema, excluded internal fields) verified.');

    // ------------------------------------------------------------------------
    // 3. Full Export -> Import Round-Trip (Unchanged, 0 Version Bumps, 0 Upserts)
    // ------------------------------------------------------------------------
    mockDb.resetUpsertCallCount();
    const roundTripDry = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: { ...exported, dryRun: true },
    });
    assert(roundTripDry.status === 200, `Round-trip dry-run expected 200, got ${roundTripDry.status}`);
    const dryBody = roundTripDry.body as AnalyticalLensImportResult;
    assert(
      dryBody.dryRun === true &&
        dryBody.committed === false &&
        dryBody.hasErrors === false &&
        dryBody.summary.create === 0 &&
        dryBody.summary.update === 0 &&
        dryBody.summary.unchanged === 3 &&
        dryBody.summary.error === 0,
      `Round-trip dry-run summary mismatch: ${JSON.stringify(dryBody.summary)}`
    );

    const beforeRoundTripSnapshot = cloneJson(mockDb.lenses);
    const roundTripCommit = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: {
        ...exported,
        dryRun: false,
        concurrencyToken: dryBody.concurrencyToken,
      },
    });
    assert(roundTripCommit.status === 200, `Round-trip commit expected 200, got ${roundTripCommit.status}`);
    const commitBody = roundTripCommit.body as AnalyticalLensImportResult;
    assert(
      commitBody.committed === false &&
        commitBody.summary.unchanged === 3 &&
        commitBody.summary.create === 0 &&
        commitBody.summary.update === 0,
      'Unchanged round-trip commit should report committed: false and 0 mutations'
    );
    assert(mockDb.getUpsertCallCount() === 0, `Expected 0 upserts on unchanged round-trip, got ${mockDb.getUpsertCallCount()}`);
    assert(
      JSON.stringify(mockDb.lenses) === JSON.stringify(beforeRoundTripSnapshot),
      'Unchanged round-trip modified DB lenses or previous_versions'
    );
    console.log('[3/6] Full Export -> Import round-trip (all unchanged, 0 version bumps, 0 upserts) verified.');

    // ------------------------------------------------------------------------
    // 4. Create + Update + Unchanged + Non-Deletion + Rollback Compatibility
    // ------------------------------------------------------------------------
    const mixedBatchPayload = {
      formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
      lenses: [
        // CREATE: broad selection + empty system_prompt
        {
          slug: 'Whole Chart Broad Audit', // tests sanitization -> 'whole-chart-broad-audit'
          name: 'Whole Chart Broad Audit',
          description: 'Broad natal+timing lens with empty system prompt',
          source_spec_json: { selectedPaths: ['natal', 'timing'], includeAvailabilityFlags: true },
          system_prompt: '',
          user_prompt_template: 'Synthesize {{chart_label}} on {{target_date_iso}}:\n{{source_json}}',
          model_id: null,
          model_params_json: {},
          is_active: true,
          sort_order: 5,
        },
        // UPDATE: lagna-core (currently v26 with 25 snapshots)
        {
          slug: 'lagna-core',
          name: 'Lagna Core Architecture vNext',
          description: 'Updated description',
          source_spec_json: {
            selectedPaths: ['natal.classicalDossier.ascendant', 'natal.epistemicFoundation.birthTimeAndBoundarySensitivity'],
            includeAvailabilityFlags: true,
          },
          system_prompt: 'Updated Lagna system guidance.',
          user_prompt_template: 'Updated template for {{chart_label}}:\n{{source_json}}',
          model_id: DEFAULT_OPENROUTER_MODEL,
          model_params_json: { temperature: 0.2, maxTokens: 2048 },
          is_active: true,
          sort_order: 10,
        },
        // UNCHANGED: inactive-dasha-draft with cosmetic { disableReasoning: false } vs DB {}
        {
          slug: 'inactive-dasha-draft',
          name: 'Inactive Dasha Draft',
          description: 'Paused timing template',
          source_spec_json: {
            selectedPaths: ['timing.chronologicalIntelligence.activeIntervals'],
            includeAvailabilityFlags: true,
          },
          system_prompt: '',
          user_prompt_template: 'Summarize active Dasha stack:\n{{source_json}}',
          model_id: null,
          model_params_json: { disableReasoning: false },
          is_active: false,
          sort_order: 20,
        },
        // NOTE: 'omitted-untouched-lens' intentionally omitted
      ],
    };

    const mixedPreviewRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: { ...mixedBatchPayload, dryRun: true },
    });
    assert(mixedPreviewRes.status === 200, 'Mixed batch dry-run failed');
    const mixedPreview = mixedPreviewRes.body as AnalyticalLensImportResult;
    assert(
      !mixedPreview.hasErrors &&
        mixedPreview.summary.create === 1 &&
        mixedPreview.summary.update === 1 &&
        mixedPreview.summary.unchanged === 1,
      `Mixed batch preview summary mismatch: ${JSON.stringify(mixedPreview.summary)}`
    );

    const createPreviewItem = mixedPreview.items.find((i) => i.classification === 'create');
    assert(
      createPreviewItem &&
        createPreviewItem.slug === 'whole-chart-broad-audit' &&
        createPreviewItem.scopeClassification === 'timing_dependent' &&
        createPreviewItem.warnings.some((w) => w.includes(WORKING_NOTE_CONTEXT_WARNING_TOKENS.toLocaleString())),
      'Create item should derive timing_dependent and include 400,000-token broad source warning'
    );

    const updatePreviewItem = mixedPreview.items.find((i) => i.slug === 'lagna-core');
    assert(
      updatePreviewItem &&
        updatePreviewItem.classification === 'update' &&
        updatePreviewItem.existingVersion === 26 &&
        updatePreviewItem.nextVersion === 27 &&
        updatePreviewItem.changedFields.includes('name') &&
        updatePreviewItem.changedFields.includes('source_spec_json') &&
        updatePreviewItem.changedFields.includes('system_prompt'),
      `Update preview item mismatch: ${JSON.stringify(updatePreviewItem)}`
    );

    const untouchedBefore = cloneJson(
      mockDb.lenses.find((l) => l.slug === 'omitted-untouched-lens')!
    );
    const unchangedBefore = cloneJson(
      mockDb.lenses.find((l) => l.slug === 'inactive-dasha-draft')!
    );

    mockDb.resetUpsertCallCount();
    const mixedCommitRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: {
        ...mixedBatchPayload,
        dryRun: false,
        expectedVersions: mixedPreview.concurrencyToken.expectedVersions,
        expectedAbsentSlugs: mixedPreview.concurrencyToken.expectedAbsentSlugs,
      },
    });
    assert(mixedCommitRes.status === 200, `Mixed batch commit expected 200, got ${mixedCommitRes.status}`);
    const mixedCommit = mixedCommitRes.body as AnalyticalLensImportResult;
    assert(mixedCommit.committed === true, 'Mixed batch commit must set committed: true');
    assert(mockDb.getUpsertCallCount() === 1, `Expected single atomic upsert call, got ${mockDb.getUpsertCallCount()}`);

    const createdRow = mockDb.lenses.find((l) => l.slug === 'whole-chart-broad-audit');
    assert(
      createdRow &&
        createdRow.version === 1 &&
        createdRow.previous_versions.length === 0 &&
        createdRow.scope_classification === 'timing_dependent' &&
        createdRow.system_prompt === '',
      'Created lens state invalid'
    );

    const updatedRow = mockDb.lenses.find((l) => l.slug === 'lagna-core');
    assert(
      updatedRow &&
        updatedRow.id === '11111111-1111-4111-8111-111111111111' &&
        updatedRow.created_at === '2026-11-01T00:00:00.000Z' &&
        updatedRow.version === 27 &&
        updatedRow.previous_versions.length === 25 &&
        updatedRow.previous_versions[0].version === 26 &&
        updatedRow.previous_versions[0].name === 'Lagna Core Architecture',
      'Updated lens did not preserve id/created_at or archive snapshot properly (capped at 25)'
    );

    const unchangedAfter = mockDb.lenses.find((l) => l.slug === 'inactive-dasha-draft');
    assert(
      JSON.stringify(unchangedAfter) === JSON.stringify(unchangedBefore),
      'Unchanged lens with equivalent defaults must remain untouched'
    );

    const omittedAfter = mockDb.lenses.find((l) => l.slug === 'omitted-untouched-lens');
    assert(
      omittedAfter && JSON.stringify(omittedAfter) === JSON.stringify(untouchedBefore),
      'Omitted DB lens must NOT be deleted or mutated'
    );

    // Rollback compatibility check: restore v26 on lagna-core -> becomes v28 with v26 name/prompt
    const rolledBack = await rollbackAnalyticalLens(
      updatedRow.id,
      26,
      'admin-bulk-verifier'
    );
    assert(
      rolledBack.version === 28 &&
        rolledBack.name === 'Lagna Core Architecture' &&
        rolledBack.system_prompt === 'Ground strictly in Ascendant JSON.' &&
        rolledBack.previous_versions[0].version === 27,
      'Rollback after bulk import failed to restore v26 into v28'
    );
    console.log('[4/6] Mixed batch (create, update, unchanged, non-deletion, empty system_prompt, broad source warning, 25-cap & rollback) verified.');

    // ------------------------------------------------------------------------
    // 5. Strict Validation & All-or-Nothing Atomicity (+ simulated DB failure)
    // ------------------------------------------------------------------------
    const preValidationState = cloneJson(mockDb.lenses);

    const invalidCases: Array<{ label: string; payload: unknown }> = [
      {
        label: 'Empty user_prompt_template',
        payload: {
          formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
          lenses: [
            {
              slug: 'empty-user-prompt',
              name: 'Empty User Prompt',
              source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
              system_prompt: 'sys',
              user_prompt_template: '   ',
            },
          ],
        },
      },
      {
        label: 'Unknown digest path',
        payload: {
          formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
          lenses: [
            {
              slug: 'bad-path-lens',
              name: 'Bad Path Lens',
              source_spec_json: { selectedPaths: ['natal.invalid.path'] },
              system_prompt: 'sys',
              user_prompt_template: 'Analyze {{chart_label}}',
            },
          ],
        },
      },
      {
        label: 'Retired OpenRouter model ID',
        payload: {
          formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
          lenses: [
            {
              slug: 'retired-model-bulk',
              name: 'Retired Model Bulk',
              source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
              system_prompt: 'sys',
              user_prompt_template: 'Analyze {{chart_label}}',
              model_id: RETIRED_OPENROUTER_MODEL_IDS[0],
            },
          ],
        },
      },
      {
        label: 'Duplicate sanitized slugs',
        payload: {
          formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
          lenses: [
            {
              slug: 'Career D10',
              name: 'Career D10 A',
              source_spec_json: { selectedPaths: ['natal.classicalDossier.vargas'] },
              user_prompt_template: 'A {{source_json}}',
            },
            {
              slug: 'career-d10',
              name: 'Career D10 B',
              source_spec_json: { selectedPaths: ['natal.classicalDossier.vargas'] },
              user_prompt_template: 'B {{source_json}}',
            },
          ],
        },
      },
      {
        label: 'Mixed valid + invalid batch (all-or-nothing)',
        payload: {
          formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
          lenses: [
            {
              slug: 'valid-new-sibling',
              name: 'Valid New Sibling',
              source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
              user_prompt_template: 'Valid {{source_json}}',
            },
            {
              slug: 'omitted-untouched-lens',
              name: 'Updated Untouched Name',
              source_spec_json: { selectedPaths: ['natal.epistemicFoundation.identity'] },
              user_prompt_template: 'Updated {{source_json}}',
            },
            {
              slug: 'broken-sibling',
              name: 'Broken Sibling',
              source_spec_json: { selectedPaths: ['natal.invalid.path'] },
              user_prompt_template: '',
            },
          ],
        },
      },
    ];

    for (const tc of invalidCases) {
      mockDb.resetUpsertCallCount();
      const dryRes = await dispatchRouterRequest({
        router: adminWorkingNotesRouter,
        method: 'POST',
        url: '/lenses/import',
        body: { ...(tc.payload as Record<string, unknown>), dryRun: true },
      });
      assert(dryRes.status === 200, `${tc.label}: dry-run expected 200 with error items, got ${dryRes.status}`);
      const dryResult = dryRes.body as AnalyticalLensImportResult;
      assert(
        dryResult.hasErrors === true && dryResult.summary.error > 0,
        `${tc.label}: dry-run must flag hasErrors: true`
      );
      if (tc.label.includes('Mixed valid + invalid')) {
        assert(
          dryResult.summary.create === 1 &&
            dryResult.summary.update === 1 &&
            dryResult.summary.error === 1,
          `Mixed invalid batch should report create=1, update=1, error=1 (got ${JSON.stringify(dryResult.summary)})`
        );
      }

      const commitRes = await dispatchRouterRequest({
        router: adminWorkingNotesRouter,
        method: 'POST',
        url: '/lenses/import',
        body: { ...(tc.payload as Record<string, unknown>), dryRun: false },
      });
      assert(commitRes.status === 400, `${tc.label}: commit expected 400, got ${commitRes.status}`);
      assert(commitRes.body?.code === 'IMPORT_VALIDATION_FAILED', `${tc.label}: expected IMPORT_VALIDATION_FAILED`);
      assert(mockDb.getUpsertCallCount() === 0, `${tc.label}: commit must perform 0 upserts`);
      assert(
        JSON.stringify(mockDb.lenses) === JSON.stringify(preValidationState),
        `${tc.label}: DB mutated despite rejection`
      );
    }

    // Simulated .upsert() DB failure leaves 0 partial state
    const validUpsertFailPayload = {
      formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
      lenses: [
        {
          slug: 'upsert-fail-new',
          name: 'Upsert Fail New',
          source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
          user_prompt_template: 'New {{source_json}}',
        },
        {
          slug: 'omitted-untouched-lens',
          name: 'Upsert Fail Update',
          source_spec_json: { selectedPaths: ['natal.epistemicFoundation.identity'] },
          user_prompt_template: 'Updated {{source_json}}',
        },
      ],
    };
    const failPreviewRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: { ...validUpsertFailPayload, dryRun: true },
    });
    const failPreview = failPreviewRes.body as AnalyticalLensImportResult;
    mockDb.triggerNextUpsertFailure();
    const failCommitRes = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: {
        ...validUpsertFailPayload,
        dryRun: false,
        concurrencyToken: failPreview.concurrencyToken,
      },
    });
    assert(failCommitRes.status === 500, `Simulated upsert failure expected 500, got ${failCommitRes.status}`);
    assert(
      JSON.stringify(mockDb.lenses) === JSON.stringify(preValidationState),
      'Simulated upsert DB failure must leave 0 partial mutations'
    );
    console.log('[5/6] Strict validation, all-or-nothing atomicity, and simulated upsert failure verified.');

    // ------------------------------------------------------------------------
    // 6. Stale-Preview Concurrency (409) & Admin Authorization (403)
    // ------------------------------------------------------------------------
    // 6a. Version bump between preview & commit -> 409
    const staleVersionPayload = {
      formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
      lenses: [
        {
          slug: 'omitted-untouched-lens',
          name: 'Concurrent Edit Test',
          source_spec_json: { selectedPaths: ['natal.epistemicFoundation.identity'] },
          user_prompt_template: 'Concurrent {{source_json}}',
        },
      ],
    };
    const previewBeforeBump = (
      await dispatchRouterRequest({
        router: adminWorkingNotesRouter,
        method: 'POST',
        url: '/lenses/import',
        body: { ...staleVersionPayload, dryRun: true },
      })
    ).body as AnalyticalLensImportResult;

    // Simulate concurrent version bump
    const targetForBump = mockDb.lenses.find((l) => l.slug === 'omitted-untouched-lens')!;
    targetForBump.version += 1;

    mockDb.resetUpsertCallCount();
    const bumpedCommit = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: {
        ...staleVersionPayload,
        dryRun: false,
        concurrencyToken: previewBeforeBump.concurrencyToken,
      },
    });
    assert(
      bumpedCommit.status === 409 && bumpedCommit.body?.code === 'IMPORT_CONFLICT_STALE_PREVIEW',
      `Version bump between preview & commit expected 409 IMPORT_CONFLICT_STALE_PREVIEW, got ${bumpedCommit.status}`
    );
    assert(mockDb.getUpsertCallCount() === 0, 'Stale version conflict must perform 0 upserts');

    // 6b. Deletion between preview & commit -> 409
    const previewBeforeDelete = (
      await dispatchRouterRequest({
        router: adminWorkingNotesRouter,
        method: 'POST',
        url: '/lenses/import',
        body: { ...staleVersionPayload, dryRun: true },
      })
    ).body as AnalyticalLensImportResult;

    const delIdx = mockDb.lenses.findIndex((l) => l.slug === 'omitted-untouched-lens');
    const [removedLens] = mockDb.lenses.splice(delIdx, 1);

    const deletedCommit = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: {
        ...staleVersionPayload,
        dryRun: false,
        concurrencyToken: previewBeforeDelete.concurrencyToken,
      },
    });
    assert(
      deletedCommit.status === 409 && deletedCommit.body?.code === 'IMPORT_CONFLICT_STALE_PREVIEW',
      `Deletion between preview & commit expected 409, got ${deletedCommit.status}`
    );
    mockDb.lenses.push(removedLens);

    // 6c. New slug created between preview & commit -> 409
    const staleCreatePayload = {
      formatVersion: ANALYTICAL_LENS_LIBRARY_FORMAT_VERSION,
      lenses: [
        {
          slug: 'race-new-lens',
          name: 'Race New Lens',
          source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'] },
          user_prompt_template: 'Race {{source_json}}',
        },
      ],
    };
    const previewBeforeCreate = (
      await dispatchRouterRequest({
        router: adminWorkingNotesRouter,
        method: 'POST',
        url: '/lenses/import',
        body: { ...staleCreatePayload, dryRun: true },
      })
    ).body as AnalyticalLensImportResult;

    mockDb.lenses.push({
      ...cloneJson(removedLens),
      id: '44444444-4444-4444-8444-444444444444',
      slug: 'race-new-lens',
      name: 'Created Concurrently',
      version: 1,
    });

    const racedCreateCommit = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: {
        ...staleCreatePayload,
        dryRun: false,
        concurrencyToken: previewBeforeCreate.concurrencyToken,
      },
    });
    assert(
      racedCreateCommit.status === 409 &&
        racedCreateCommit.body?.code === 'IMPORT_CONFLICT_STALE_PREVIEW',
      `Concurrent slug creation expected 409, got ${racedCreateCommit.status}`
    );

    // 6d. Non-admin authorization checks
    const nonAdminExport = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'GET',
      url: '/lenses/export',
      isAdmin: false,
    });
    assert(
      nonAdminExport.status === 403 &&
        nonAdminExport.body?.code === 'ADMIN_LAB_FORBIDDEN' &&
        nonAdminExport.headers['cache-control'] === 'private, no-store',
      'Non-admin GET /lenses/export must return 403 ADMIN_LAB_FORBIDDEN with private, no-store'
    );

    const nonAdminImport = await dispatchRouterRequest({
      router: adminWorkingNotesRouter,
      method: 'POST',
      url: '/lenses/import',
      body: { ...exported, dryRun: false },
      isAdmin: false,
    });
    assert(
      nonAdminImport.status === 403 &&
        nonAdminImport.body?.code === 'ADMIN_LAB_FORBIDDEN' &&
        nonAdminImport.headers['cache-control'] === 'private, no-store',
      'Non-admin POST /lenses/import must return 403 ADMIN_LAB_FORBIDDEN with private, no-store'
    );

    // Query discipline & zero RPC / OpenRouter checks
    assert(mockDb.recordedSelects.length > 0, 'Expected recorded SELECT queries');
    for (const sel of mockDb.recordedSelects) {
      assert(!sel.columns.includes('*'), `Forbidden select('*') detected on ${sel.table}: ${sel.columns}`);
      if (sel.table === 'analytical_lenses') {
        assert(sel.columns === LENS_COLS, `Expected LENS_COLS on analytical_lenses, got ${sel.columns}`);
      }
    }
    assert(mockDb.recordedRpcs.length === 0, `Expected 0 Supabase RPC calls (credit/other), got ${mockDb.recordedRpcs.join(', ')}`);
    assert(externalFetchUrls.length === 0, `Expected 0 external/OpenRouter fetch calls, got ${externalFetchUrls.join(', ')}`);

    console.log(
      `[6/6] Stale-preview concurrency (409), Admin auth (403), 0 select('*'), and 0 OpenRouter/credit RPC calls verified in ${Date.now() - startedAt} ms.`
    );
  } finally {
    globalThis.fetch = originalFetch;
    setWorkingNotesRepositorySupabaseOverrideForTest(null);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
