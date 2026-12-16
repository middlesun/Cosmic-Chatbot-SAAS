/**
 * Offline Acceptance Verification Suite — Working Notes Generator Phase 3
 *
 * Verifies:
 *  1. Zero `node:*` built-in imports in `server/services/openrouter.ts`,
 *     `server/services/workingNotes/`, and `server/routes/adminWorkingNotes.ts`,
 *     plus zero user credit mutations.
 *  2. `buildWorkingNoteMessages` epistemic framing & template rendering.
 *  3. Mocked OpenRouter SSE streaming (`streamOpenRouterCompletion` with `usage.cost` & `latencyMs`):
 *     - Single Lens streaming run transitions DB row `running -> completed`
 *     - Records `tokensIn`, `tokensOut`, `actualCostUsd`, `latencyMs`, `assembledSourceHash`
 *  4. OpenRouter HTTP 500 failure transitions DB row `running -> failed` with `error_message`
 *     (zero orphan `running` rows).
 *  5. Sequential Collection test (`2` Lenses: 1 `natal_only`, 1 `timing_dependent`):
 *     - Resolves chart digests once per chart across all lenses
 *     - Creates 2 runs linked by one shared `collection_run_id`
 *     - Computes accurate aggregate totals via `GET /collections/:collectionRunId`
 *  6. Express SSE endpoints (`POST /run`, `POST /run-collection`) and JSON fallback (`stream: false`).
 *
 * ZERO real OpenRouter API calls, ZERO real Supabase network calls.
 */

import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  clearDigestAssemblerCacheForTest,
} from '../server/services/workingNotes/digestAssembler';
import {
  buildWorkingNoteMessages,
  executeCollectionTest,
  executeSingleLensRun,
  WorkingNoteExecutionError,
  type WorkingNoteExecutionEvent,
} from '../server/services/workingNotes/executionEngine';
import {
  setWorkingNotesRepositorySupabaseOverrideForTest,
} from '../server/services/workingNotes/repository';
import adminWorkingNotesRouter from '../server/routes/adminWorkingNotes';
import type { AnalyticalLensRecord, WorkingNoteRunRecord } from '../lib/workingNotesTypes';
import { DEFAULT_OPENROUTER_MODEL } from '../lib/modelDefaults';
import { buildMandatoryEpistemicHeader } from '../server/services/workingNotes/sourceSlicer';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`PHASE 3 VERIFICATION FAILED: ${msg}`);
  }
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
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
      const content = stripComments(fs.readFileSync(target, 'utf8'));
      if (pattern.test(content)) {
        hits.push(target);
      }
    }
  }
  return hits;
}

function createPhase3MockSupabase(lenses: AnalyticalLensRecord[]) {
  const runs: WorkingNoteRunRecord[] = [];
  const statusHistory: Array<{ runId: string; status: string }> = [];
  let runSeq = 1;

  function makeTableBuilder(table: string) {
    let op: 'select' | 'insert' | 'update' = 'select';
    let insertPayload: Record<string, unknown> | null = null;
    let updatePayload: Record<string, unknown> | null = null;
    const eqFilters: Array<[string, unknown]> = [];
    let inFilter: [string, unknown[]] | null = null;
    let orderSpec: { col: string; asc: boolean } | null = null;

    const execute = async (mode: 'many' | 'maybeSingle' | 'single') => {
      if (op === 'select') {
        let rows: Array<Record<string, unknown>> = [];
        if (table === 'analytical_lenses') rows = lenses.map((l) => ({ ...l }));
        else if (table === 'working_note_generation_runs') rows = runs.map((r) => ({ ...r }));

        for (const [k, v] of eqFilters) {
          rows = rows.filter((r) => r[k] === v);
        }
        if (inFilter) {
          const [col, vals] = inFilter;
          const set = new Set(vals);
          rows = rows.filter((r) => set.has(r[col]));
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
        if (mode === 'maybeSingle') return { data: rows[0] ?? null, error: null };
        if (mode === 'single') {
          return rows[0]
            ? { data: rows[0], error: null }
            : { data: null, error: { code: 'PGRST116', message: 'Not found' } };
        }
        return { data: rows, error: null, count: rows.length };
      }

      if (op === 'insert' && table === 'working_note_generation_runs' && insertPayload) {
        const now = new Date(Date.now() + runSeq * 10).toISOString();
        const created: WorkingNoteRunRecord = {
          id: `10000000-0000-4000-8000-${String(runSeq++).padStart(12, '0')}`,
          run_kind: (insertPayload.run_kind as WorkingNoteRunRecord['run_kind']) ?? 'experimental',
          collection_run_id: (insertPayload.collection_run_id as string | null) ?? null,
          lens_id: (insertPayload.lens_id as string | null) ?? null,
          lens_slug: String(insertPayload.lens_slug ?? ''),
          lens_name: String(insertPayload.lens_name ?? ''),
          lens_version: Number(insertPayload.lens_version ?? 1),
          chart_source_kind: insertPayload.chart_source_kind as WorkingNoteRunRecord['chart_source_kind'],
          profile_id: (insertPayload.profile_id as string | null) ?? null,
          fixture_key: (insertPayload.fixture_key as string | null) ?? null,
          chart_label: String(insertPayload.chart_label ?? ''),
          scope_classification: insertPayload.scope_classification as WorkingNoteRunRecord['scope_classification'],
          target_date_iso: (insertPayload.target_date_iso as string | null) ?? null,
          house_frame: (insertPayload.house_frame as string | null) ?? 'whole_sign',
          engine_bundle_version: (insertPayload.engine_bundle_version as string | null) ?? null,
          digest_schema_version: (insertPayload.digest_schema_version as string | null) ?? null,
          evidence_origin: (insertPayload.evidence_origin as string | null) ?? null,
          natal_cache_identity_hash: (insertPayload.natal_cache_identity_hash as string | null) ?? null,
          temporal_cache_identity_hash: (insertPayload.temporal_cache_identity_hash as string | null) ?? null,
          source_spec_hash: (insertPayload.source_spec_hash as string | null) ?? null,
          assembled_source_hash: (insertPayload.assembled_source_hash as string | null) ?? null,
          assembled_source_bytes: Number(insertPayload.assembled_source_bytes ?? 0),
          estimated_input_tokens: Number(insertPayload.estimated_input_tokens ?? 0),
          status: (insertPayload.status as WorkingNoteRunRecord['status']) ?? 'running',
          model_used: (insertPayload.model_used as string | null) ?? null,
          prompt_snapshot_json: (insertPayload.prompt_snapshot_json as Record<string, unknown>) ?? {},
          output_markdown: String(insertPayload.output_markdown ?? ''),
          tokens_in: Number(insertPayload.tokens_in ?? 0),
          tokens_out: Number(insertPayload.tokens_out ?? 0),
          actual_cost_usd:
            insertPayload.actual_cost_usd !== undefined
              ? (insertPayload.actual_cost_usd as number | null)
              : null,
          latency_ms: Number(insertPayload.latency_ms ?? 0),
          error_message: (insertPayload.error_message as string | null) ?? null,
          created_by: (insertPayload.created_by as string | null) ?? null,
          created_at: now,
          completed_at: (insertPayload.completed_at as string | null) ?? null,
        };
        runs.push(created);
        statusHistory.push({ runId: created.id, status: created.status });
        return { data: { ...created }, error: null };
      }

      if (op === 'update' && table === 'working_note_generation_runs' && updatePayload) {
        const idEq = eqFilters.find(([k]) => k === 'id')?.[1];
        const idx = runs.findIndex((r) => r.id === idEq);
        if (idx === -1) {
          return { data: null, error: { code: 'PGRST116', message: 'Run not found' } };
        }
        const next = { ...runs[idx], ...updatePayload } as WorkingNoteRunRecord;
        runs[idx] = next;
        statusHistory.push({ runId: next.id, status: next.status });
        return { data: { ...next }, error: null };
      }

      return { data: null, error: { code: 'UNSUPPORTED', message: `Unsupported ${op} on ${table}` } };
    };

    const builder: any = {
      select() {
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
      eq(col: string, val: unknown) {
        eqFilters.push([col, val]);
        return builder;
      },
      in(col: string, vals: unknown[]) {
        inFilter = [col, vals];
        return builder;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        orderSpec = { col, asc: opts?.ascending !== false };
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
    runs,
    statusHistory,
    client: {
      from(table: string) {
        return makeTableBuilder(table);
      },
    } as any,
  };
}

function makeSseResponse(chunks: Array<{ content?: string; usage?: Record<string, unknown> }>) {
  const encoder = new TextEncoder();
  const lines = chunks.map((chunk) => {
    const payload: Record<string, unknown> = {
      id: 'gen-mock-1',
      choices: chunk.content
        ? [{ index: 0, delta: { content: chunk.content }, finish_reason: null }]
        : [{ index: 0, delta: {}, finish_reason: 'stop' }],
    };
    if (chunk.usage) {
      payload.usage = chunk.usage;
    }
    return `data: ${JSON.stringify(payload)}\n\n`;
  });
  lines.push('data: [DONE]\n\n');

  let idx = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (idx < lines.length) {
        controller.enqueue(encoder.encode(lines[idx++]));
      } else {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
  });
}

async function dispatchAppRequest(params: {
  method: 'GET' | 'POST';
  url: string;
  body?: unknown;
  headers?: Record<string, string>;
  realFetch: typeof fetch;
}): Promise<{ status: number; headers: Record<string, string>; text: string }> {
  const app = express();
  app.use(express.json({ limit: '4mb' }));
  app.use((req: any, _res, next) => {
    req.appUser = {
      id: 'admin-phase3-tester',
      email: 'admin@cosmiccouncil.pro',
      is_admin: true,
    };
    next();
  });
  app.use('/api/admin/working-notes', adminWorkingNotesRouter);

  return new Promise((resolve, reject) => {
    const server = app.listen(0, '127.0.0.1', async () => {
      try {
        const addr = server.address() as { port: number };
        const res = await params.realFetch(
          `http://127.0.0.1:${addr.port}/api/admin/working-notes${params.url}`,
          {
            method: params.method,
            headers: {
              ...(params.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
              ...(params.headers ?? {}),
            },
            body: params.body !== undefined ? JSON.stringify(params.body) : undefined,
          }
        );
        const headers: Record<string, string> = {};
        res.headers.forEach((v, k) => {
          headers[k.toLowerCase()] = v;
        });
        const text = await res.text();
        resolve({ status: res.status, headers, text });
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

  // 1. Web-purity & zero credit mutation checks
  const nodeViolations = scanFilesForPattern(
    [
      path.resolve(root, 'server/services/openrouter.ts'),
      path.resolve(root, 'server/services/workingNotes'),
      path.resolve(root, 'server/routes/adminWorkingNotes.ts'),
    ],
    /(?:from\s+['"]node:|require\(['"]node:)/
  );
  assert(
    nodeViolations.length === 0,
    `Forbidden node:* imports detected in: ${nodeViolations.join(', ')}`
  );

  const creditLeaks = scanFilesForPattern(
    [
      path.resolve(root, 'server/services/workingNotes'),
      path.resolve(root, 'server/routes/adminWorkingNotes.ts'),
    ],
    /deduct_user_credits|grant_user_credits/
  );
  assert(
    creditLeaks.length === 0,
    `Credit mutation helpers referenced in Working Notes code: ${creditLeaks.join(', ')}`
  );
  console.log('[1/6] Web-purity (0 node:* imports) & zero credit mutations verified.');

  // 2. Prompt framing helper check
  const header = buildMandatoryEpistemicHeader(null, null);
  const framedDefault = buildWorkingNoteMessages({
    systemPrompt: 'Focus on classical natal architecture.',
    userPromptTemplate: 'Examine {{chart_label}} ({{house_frame}}).',
    compactJson: '{"hello":"world"}',
    mandatoryEpistemicHeader: header,
    chartLabel: 'Chris 4 Fixture',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    lensName: 'Natal Structure',
    lensSlug: 'natal-structure',
    scopeClassification: 'natal_only',
  });
  assert(
    framedDefault.system.includes('compositeAuthorized=false') &&
      framedDefault.system.includes("empiricalStatus='not_validated'") &&
      !framedDefault.system.includes('{"hello":"world"}'),
    'System prompt must include epistemic guards and exclude chart JSON'
  );
  assert(
    !framedDefault.embeddedSourceInTemplate &&
      typeof framedDefault.messages[0]?.content === 'string' &&
      framedDefault.messages[0].content.includes('Examine Chris 4 Fixture (whole_sign).') &&
      framedDefault.messages[0].content.includes('{"hello":"world"}'),
    'User prompt template must render placeholders and attach compactJson'
  );

  const framedEmbedded = buildWorkingNoteMessages({
    systemPrompt: '',
    userPromptTemplate: 'Data:\n{{source_json}}\nEnd.',
    compactJson: '{"a":1}',
    mandatoryEpistemicHeader: header,
    chartLabel: 'Chris 4',
    targetDateIso: '2026-12-15',
    houseFrame: 'whole_sign',
    lensName: 'Test',
    lensSlug: 'test',
    scopeClassification: 'natal_only',
  });
  assert(
    framedEmbedded.embeddedSourceInTemplate &&
      framedEmbedded.messages[0].content === 'Data:\n{"a":1}\nEnd.',
    '{{source_json}} placeholder must embed compactJson inline'
  );
  console.log('[2/6] buildWorkingNoteMessages epistemic framing & template substitution verified.');

  // Prepare mocked OpenRouter + Supabase environment
  const originalFetch = globalThis.fetch;
  const originalOpenRouterKey = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = 'sk-or-v1-offline-phase3-mock';

  const natalLens: AnalyticalLensRecord = {
    id: '20000000-0000-4000-8000-000000000001',
    slug: 'natal-foundations',
    name: 'Natal Foundations Lens',
    description: 'Natal only test lens',
    scope_classification: 'natal_only',
    source_spec_json: {
      selectedPaths: ['natal.classicalDossier.ascendant'],
      includeAvailabilityFlags: true,
    },
    system_prompt: 'Analyze the Ascendant foundation.',
    user_prompt_template: 'Chart: {{chart_label}} ({{house_frame}})',
    model_id: DEFAULT_OPENROUTER_MODEL,
    model_params_json: { temperature: 0.2, maxTokens: 1024, disableReasoning: true },
    is_active: true,
    sort_order: 10,
    version: 1,
    previous_versions: [],
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
  };

  const timingLens: AnalyticalLensRecord = {
    id: '20000000-0000-4000-8000-000000000002',
    slug: 'timing-convergence',
    name: 'Timing Convergence Lens',
    description: 'Timing dependent test lens',
    scope_classification: 'timing_dependent',
    source_spec_json: {
      selectedPaths: ['timing.convergenceAndAdjudicationAll9Domains.crossDomainSummaryTable'],
      includeAvailabilityFlags: true,
    },
    system_prompt: 'Analyze active convergence.',
    user_prompt_template: 'Chart: {{chart_label}} as of {{target_date_iso}}',
    model_id: DEFAULT_OPENROUTER_MODEL,
    model_params_json: { temperature: 0.25, maxTokens: 2048 },
    is_active: true,
    sort_order: 20,
    version: 2,
    previous_versions: [],
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-02T00:00:00.000Z',
  };

  const mockRepo = createPhase3MockSupabase([natalLens, timingLens]);
  setWorkingNotesRepositorySupabaseOverrideForTest(mockRepo.client);

  let openRouterCallMode: 'stream_ok' | 'json_ok' | 'http_500' = 'stream_ok';
  let openRouterCallCount = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (!url.startsWith('https://openrouter.ai/')) {
      return originalFetch(input, init);
    }

    openRouterCallCount += 1;
    if (openRouterCallMode === 'http_500') {
      return new Response('Upstream OpenRouter failure', { status: 500 });
    }
    if (openRouterCallMode === 'json_ok') {
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: '## Non-Stream Note\nVerified JSON fallback.' } }],
          usage: { prompt_tokens: 1100, completion_tokens: 45, cost: 0.00125 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    const callIdx = openRouterCallCount;
    return makeSseResponse([
      { content: `## Working Note #${callIdx}\n` },
      { content: 'Evidence grounded strictly in digest.' },
      {
        usage: {
          prompt_tokens: 1500 + callIdx * 100,
          completion_tokens: 60 + callIdx * 10,
          cost: 0.002 + callIdx * 0.001,
        },
      },
    ]);
  }) as typeof fetch;

  try {
    clearDigestAssemblerCacheForTest();

    // 3. Single Lens streaming run (draft override)
    const singleEvents: WorkingNoteExecutionEvent[] = [];
    const singleRes = await executeSingleLensRun({
      lensOverride: {
        name: 'Draft Natal Ascendant',
        sourceSpec: { selectedPaths: ['natal.classicalDossier.ascendant'] },
        systemPrompt: 'Evaluate Ascendant.',
        userPromptTemplate: 'Inspect {{chart_label}}',
        modelId: DEFAULT_OPENROUTER_MODEL,
        modelParams: { temperature: 0.1, maxTokens: 1024 },
      },
      chartSourceKind: 'fixture',
      fixtureKey: 'astroway_chris4',
      houseFrame: 'whole_sign',
      stream: true,
      actorUserId: 'admin-phase3-tester',
      onEvent: (ev) => singleEvents.push(ev),
    });

    assert(singleRes.run.status === 'completed', 'Single lens run must complete');
    assert(singleRes.run.profile_id === null, 'Fixture run must leave profile_id null for FK safety');
    assert(singleRes.run.fixture_key === 'astroway_chris4', 'Fixture key must persist');
    assert(singleRes.run.tokens_in === 1600, `Expected tokens_in 1600, got ${singleRes.run.tokens_in}`);
    assert(singleRes.run.tokens_out === 70, `Expected tokens_out 70, got ${singleRes.run.tokens_out}`);
    assert(
      singleRes.run.actual_cost_usd !== null && Math.abs(singleRes.run.actual_cost_usd - 0.003) < 1e-9,
      `Expected actual_cost_usd 0.003, got ${String(singleRes.run.actual_cost_usd)}`
    );
    assert(singleRes.run.assembled_source_hash && singleRes.run.assembled_source_bytes > 100, 'Assembled source hash/bytes missing');
    assert(
      singleRes.run.output_markdown.includes('Evidence grounded strictly in digest.'),
      'Streamed markdown mismatch'
    );

    const singleTransitions = mockRepo.statusHistory
      .filter((h) => h.runId === singleRes.run.id)
      .map((h) => h.status);
    assert(
      singleTransitions.length === 2 &&
        singleTransitions[0] === 'running' &&
        singleTransitions[1] === 'completed',
      `Expected running -> completed transition, got ${singleTransitions.join(' -> ')}`
    );
    assert(
      singleEvents.some((e) => e.type === 'source_ready') &&
        singleEvents.filter((e) => e.type === 'chunk').length === 2 &&
        singleEvents.some((e) => e.type === 'completed'),
      'Expected source_ready, 2 chunk events, and completed event'
    );
    console.log('[3/6] Single Lens streaming run (running -> completed, usage/cost/hash) verified.');

    // 4. OpenRouter HTTP 500 failure -> running -> failed
    openRouterCallMode = 'http_500';
    let caughtFail: unknown = null;
    try {
      await executeSingleLensRun({
        lensId: natalLens.id,
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        stream: true,
        actorUserId: 'admin-phase3-tester',
      });
    } catch (err) {
      caughtFail = err;
    }
    assert(caughtFail instanceof WorkingNoteExecutionError, 'Expected WorkingNoteExecutionError on HTTP 500');
    assert(caughtFail.run?.status === 'failed', 'Failed run must finalize status to failed');
    assert(
      Boolean(caughtFail.run?.error_message && caughtFail.run.error_message.includes('500')),
      'Failed run must record error_message'
    );
    assert(
      !mockRepo.runs.some((r) => r.status === 'running'),
      'Zero orphan running rows allowed after error'
    );
    console.log('[4/6] OpenRouter HTTP 500 -> DB running -> failed transition verified.');

    // 5. Sequential Collection Test (1 natal_only + 1 timing_dependent, shared digest + shared collection_run_id)
    openRouterCallMode = 'stream_ok';
    clearDigestAssemblerCacheForTest();
    const callCountBeforeCollection = openRouterCallCount;
    const collectionEvents: WorkingNoteExecutionEvent[] = [];

    const collectionRes = await executeCollectionTest({
      lensIds: [natalLens.id, timingLens.id],
      chartSourceKind: 'fixture',
      fixtureKey: 'astroway_chris4',
      targetDateIso: '2026-12-15',
      houseFrame: 'whole_sign',
      actorUserId: 'admin-phase3-tester',
      onEvent: (ev) => collectionEvents.push(ev),
    });

    assert(openRouterCallCount - callCountBeforeCollection === 2, 'Expected 2 sequential OpenRouter calls');
    assert(collectionRes.runs.length === 2, 'Collection must produce 2 runs');
    assert(
      collectionRes.runs.every((r) => r.collection_run_id === collectionRes.collectionRunId && r.status === 'completed'),
      'Both collection runs must share collection_run_id and complete'
    );
    assert(
      collectionRes.runs[0].scope_classification === 'natal_only' &&
        collectionRes.runs[0].temporal_cache_identity_hash === null &&
        collectionRes.runs[1].scope_classification === 'timing_dependent' &&
        Boolean(collectionRes.runs[1].temporal_cache_identity_hash),
      'Collection must keep natal_only temporal hash null while preserving timing_dependent hash'
    );
    assert(
      collectionRes.summary.completedCount === 2 &&
        collectionRes.summary.failedCount === 0 &&
        collectionRes.summary.totalTokensIn === collectionRes.runs[0].tokens_in + collectionRes.runs[1].tokens_in &&
        collectionRes.summary.totalTokensOut === collectionRes.runs[0].tokens_out + collectionRes.runs[1].tokens_out &&
        collectionRes.summary.totalCostUsd !== null,
      'Collection summary totals mismatch'
    );
    assert(
      collectionEvents.filter((e) => e.type === 'assembling_digest').length === 1,
      'Digest must be resolved once per chart across entire sequential collection'
    );
    assert(
      collectionEvents.filter((e) => e.type === 'lens_started').length === 2 &&
        collectionEvents.filter((e) => e.type === 'lens_completed').length === 2 &&
        collectionEvents.some((e) => e.type === 'collection_completed'),
      'Collection must emit per-lens start/complete and collection_completed events'
    );
    console.log('[5/6] Sequential Collection test (shared digest once, shared collection_run_id, aggregated totals) verified.');

    // 6. Express SSE & JSON fallback routes + GET /collections/:collectionRunId
    openRouterCallMode = 'json_ok';
    const nonStreamRes = await dispatchAppRequest({
      method: 'POST',
      url: '/run',
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        lensId: natalLens.id,
        stream: false,
      },
      realFetch: originalFetch,
    });
    assert(nonStreamRes.status === 200, `POST /run non-stream failed with ${nonStreamRes.status}`);
    const nonStreamJson = JSON.parse(nonStreamRes.text);
    assert(
      nonStreamJson.run?.status === 'completed' &&
        nonStreamJson.run?.output_markdown.includes('Verified JSON fallback.'),
      'POST /run JSON fallback failed'
    );

    openRouterCallMode = 'stream_ok';
    const sseSingleRes = await dispatchAppRequest({
      method: 'POST',
      url: '/run',
      headers: { Accept: 'text/event-stream' },
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        lensId: natalLens.id,
      },
      realFetch: originalFetch,
    });
    assert(
      sseSingleRes.status === 200 &&
        sseSingleRes.headers['content-type']?.includes('text/event-stream') &&
        sseSingleRes.text.includes('"type":"source_ready"') &&
        sseSingleRes.text.includes('"type":"chunk"') &&
        sseSingleRes.text.includes('"type":"completed"'),
      'POST /run SSE streaming failed'
    );

    const sseColRes = await dispatchAppRequest({
      method: 'POST',
      url: '/run-collection',
      headers: { Accept: 'text/event-stream' },
      body: {
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        lensIds: [natalLens.id, timingLens.id],
      },
      realFetch: originalFetch,
    });
    assert(
      sseColRes.status === 200 &&
        sseColRes.headers['content-type']?.includes('text/event-stream') &&
        sseColRes.text.includes('"type":"collection_completed"'),
      'POST /run-collection SSE streaming failed'
    );

    const colGetRes = await dispatchAppRequest({
      method: 'GET',
      url: `/collections/${collectionRes.collectionRunId}`,
      realFetch: originalFetch,
    });
    assert(colGetRes.status === 200, 'GET /collections/:collectionRunId failed');
    const colGetJson = JSON.parse(colGetRes.text);
    assert(
      colGetJson.collectionRunId === collectionRes.collectionRunId &&
        colGetJson.runs?.length === 2 &&
        colGetJson.summary?.completedCount === 2,
      'GET /collections/:collectionRunId payload mismatch'
    );

    console.log(`[6/6] Express SSE & Collection endpoints verified offline in ${Date.now() - startedAt} ms.`);
  } finally {
    globalThis.fetch = originalFetch;
    setWorkingNotesRepositorySupabaseOverrideForTest(null);
    clearDigestAssemblerCacheForTest();
    if (originalOpenRouterKey === undefined) {
      delete process.env.OPENROUTER_API_KEY;
    } else {
      process.env.OPENROUTER_API_KEY = originalOpenRouterKey;
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
