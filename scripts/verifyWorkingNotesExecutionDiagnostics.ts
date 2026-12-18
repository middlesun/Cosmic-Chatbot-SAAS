/**
 * Offline Acceptance Verification Suite — Working Notes Execution Telemetry & Diagnostics
 *
 * Verifies cleanly offline (ZERO real OpenRouter or Supabase network calls):
 *  1. Successful streaming & non-streaming execution captures `finishReason`,
 *     `nativeFinishReason`, `reasoningTokens`, `reasoningChars`, `visibleOutputChars`,
 *     and never persists raw reasoning text.
 *  2. Reasoning-only exhaustion (`finish_reason: 'length'`, 12,000 reasoning tokens,
 *     empty visible content) classifies as `failed` / `reasoning_exhausted` instead of `completed`.
 *  3. Partial truncation (`finish_reason: 'length'`, partial visible markdown) preserves
 *     `output_markdown` for inspection, classifies as `failed` / `truncated` with
 *     `usableAsWorkingNote: false`, and renders as `Truncated (Partial)`.
 *  4. Empty output without reasoning (`finish_reason: 'stop'`, empty content) classifies as
 *     `failed` / `empty_output`.
 *  5. Missing provider telemetry (omitted `finish_reason` / `usage` with valid visible output)
 *     classifies as `completed` with `providerTelemetryMissing: true`.
 *  6. Normal provider HTTP 500 failure finalizes cleanly as `failed` with zero orphan `running` rows.
 *  7. `reasoningEffort` ('low'|'medium'|'high'), `disableReasoning` precedence, proactive legacy
 *     model omission, HTTP 400 fallback disclosure, and `sanitizeLensModelParams` compatibility.
 *  8. Sequential Collection test containing mixed completed + truncated + exhausted lenses.
 */

import { DEFAULT_OPENROUTER_MODEL } from '../lib/modelDefaults';
import {
  classifyRunDiagnosticDisplay,
  extractRunExecutionTelemetry,
  type AnalyticalLensRecord,
  type WorkingNoteRunRecord,
} from '../lib/workingNotesTypes';
import {
  createOpenRouterCompletion,
  resolveReasoningPayloadForModel,
} from '../server/services/openrouter';
import { clearDigestAssemblerCacheForTest } from '../server/services/workingNotes/digestAssembler';
import {
  executeCollectionTest,
  executeSingleLensRun,
  WorkingNoteExecutionError,
  type WorkingNoteExecutionEvent,
} from '../server/services/workingNotes/executionEngine';
import {
  sanitizeLensModelParams,
  setWorkingNotesRepositorySupabaseOverrideForTest,
} from '../server/services/workingNotes/repository';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`DIAGNOSTICS VERIFICATION FAILED: ${msg}`);
  }
}

function createDiagnosticsMockSupabase(lenses: AnalyticalLensRecord[]) {
  const runs: WorkingNoteRunRecord[] = [];
  let seq = 1;

  function makeBuilder(table: string) {
    let op: 'select' | 'insert' | 'update' = 'select';
    let insertPayload: Record<string, unknown> | null = null;
    let updatePayload: Record<string, unknown> | null = null;
    const eqFilters: Array<[string, unknown]> = [];
    let inFilter: [string, unknown[]] | null = null;

    const execute = async (mode: 'many' | 'maybeSingle' | 'single') => {
      if (op === 'select') {
        let rows: Array<Record<string, unknown>> =
          table === 'analytical_lenses'
            ? lenses.map((l) => ({ ...l }))
            : table === 'working_note_generation_runs'
              ? runs.map((r) => ({ ...r }))
              : [];

        for (const [k, v] of eqFilters) rows = rows.filter((r) => r[k] === v);
        if (inFilter) {
          const [col, vals] = inFilter;
          const set = new Set(vals);
          rows = rows.filter((r) => set.has(r[col]));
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
        const row: WorkingNoteRunRecord = {
          id: `20000000-0000-4000-8000-${String(seq++).padStart(12, '0')}`,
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
          created_at: new Date().toISOString(),
          completed_at: (insertPayload.completed_at as string | null) ?? null,
        };
        runs.push(row);
        return { data: { ...row }, error: null };
      }

      if (op === 'update' && table === 'working_note_generation_runs' && updatePayload) {
        const idEq = eqFilters.find(([k]) => k === 'id')?.[1];
        const idx = runs.findIndex((r) => r.id === idEq);
        if (idx === -1) return { data: null, error: { code: 'PGRST116', message: 'Not found' } };
        const next = { ...runs[idx], ...updatePayload } as WorkingNoteRunRecord;
        runs[idx] = next;
        return { data: { ...next }, error: null };
      }

      return { data: null, error: { code: 'UNSUPPORTED', message: `Unsupported ${op} on ${table}` } };
    };

    const builder: any = {
      select: () => builder,
      insert: (payload: Record<string, unknown>) => {
        op = 'insert';
        insertPayload = payload;
        return builder;
      },
      update: (payload: Record<string, unknown>) => {
        op = 'update';
        updatePayload = payload;
        return builder;
      },
      eq: (col: string, val: unknown) => {
        eqFilters.push([col, val]);
        return builder;
      },
      in: (col: string, vals: unknown[]) => {
        inFilter = [col, vals];
        return builder;
      },
      order: () => builder,
      maybeSingle: () => execute('maybeSingle'),
      single: () => execute('single'),
      then: (resolve: (val: unknown) => void, reject?: (err: unknown) => void) =>
        execute('many').then(resolve, reject),
    };
    return builder;
  }

  return {
    runs,
    client: { from: (t: string) => makeBuilder(t) } as any,
  };
}

function makeRawSseResponse(events: Array<Record<string, unknown>>) {
  const encoder = new TextEncoder();
  const payload = events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('') + 'data: [DONE]\n\n';
  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(payload));
        controller.close();
      },
    }),
    { status: 200, headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } }
  );
}

async function run() {
  const startedAt = Date.now();

  // 1. Reasoning payload & validator checks
  assert(
    JSON.stringify(resolveReasoningPayloadForModel('deepseek/deepseek-v4.1-flash-1017', false, 'low')) ===
      '{"effort":"low"}',
    'reasoningEffort=low must map to { effort: "low" }'
  );
  assert(
    JSON.stringify(resolveReasoningPayloadForModel('deepseek/deepseek-v4.1-flash-1017', true, 'high')) ===
      '{"effort":"none"}',
    'disableReasoning=true must override reasoningEffort for hybrid model'
  );
  assert(
    JSON.stringify(resolveReasoningPayloadForModel('openai/o3-mini', true, 'high')) ===
      '{"effort":"low"}',
    'disableReasoning=true must keep mandatory reasoning model at { effort: "low" }'
  );
  assert(
    resolveReasoningPayloadForModel('openai/gpt-4o', false, 'medium') === undefined,
    'Known non-reasoning model must proactively omit reasoning effort'
  );
  const sanitized = sanitizeLensModelParams({
    temperature: 0.25,
    maxTokens: 12000,
    disableReasoning: false,
    reasoningEffort: 'MEDIUM',
  });
  assert(sanitized.reasoningEffort === 'medium', 'sanitizeLensModelParams must normalize reasoningEffort');
  console.log('[1/8] reasoningEffort parameter normalization & disableReasoning precedence verified.');

  const lensA: AnalyticalLensRecord = {
    id: '30000000-0000-4000-8000-000000000001',
    slug: 'diag-lens-a',
    name: 'Diagnostic Lens A',
    description: 'Primary test lens',
    scope_classification: 'natal_only',
    source_spec_json: { selectedPaths: ['natal.classicalDossier.ascendant'], includeAvailabilityFlags: true },
    system_prompt: 'Analyze Ascendant.',
    user_prompt_template: 'Chart: {{chart_label}}',
    model_id: 'deepseek/deepseek-v4.1-flash-1017',
    model_params_json: { temperature: 0.25, maxTokens: 12000, disableReasoning: false, reasoningEffort: 'low' },
    is_active: true,
    sort_order: 10,
    version: 1,
    previous_versions: [],
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
  };
  const lensB: AnalyticalLensRecord = {
    ...lensA,
    id: '30000000-0000-4000-8000-000000000002',
    slug: 'diag-lens-b',
    name: 'Diagnostic Lens B',
    sort_order: 20,
  };
  const lensC: AnalyticalLensRecord = {
    ...lensA,
    id: '30000000-0000-4000-8000-000000000003',
    slug: 'diag-lens-c',
    name: 'Diagnostic Lens C',
    sort_order: 30,
  };

  const mockRepo = createDiagnosticsMockSupabase([lensA, lensB, lensC]);
  setWorkingNotesRepositorySupabaseOverrideForTest(mockRepo.client);

  const originalFetch = globalThis.fetch;
  const originalKey = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = 'sk-or-offline-diag-mock';

  type MockBehavior =
    | 'success_stream'
    | 'reasoning_exhausted'
    | 'partial_truncated'
    | 'empty_stop'
    | 'missing_telemetry_nonstream'
    | 'http_500'
    | 'http_400_fallback';

  let behavior: MockBehavior = 'success_stream';
  let capturedBodies: Array<Record<string, unknown>> = [];
  let attemptInRun = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (!url.startsWith('https://openrouter.ai/')) {
      return originalFetch(input, init);
    }

    const parsedBody = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    capturedBodies.push(parsedBody);
    attemptInRun += 1;

    if (behavior === 'http_500') {
      return new Response('Upstream 500 Internal Server Error', { status: 500 });
    }

    if (behavior === 'http_400_fallback') {
      if (attemptInRun === 1) {
        return new Response('Unsupported parameter: reasoning.effort is not enabled on this endpoint', {
          status: 400,
        });
      }
      return makeRawSseResponse([
        { choices: [{ delta: { content: '## Fallback Note\nCompleted cleanly after removing reasoning.' }, finish_reason: 'stop', native_finish_reason: 'stop' }] },
        { usage: { prompt_tokens: 900, completion_tokens: 40, cost: 0.0005 } },
      ]);
    }

    if (behavior === 'reasoning_exhausted') {
      return makeRawSseResponse([
        {
          choices: [
            {
              delta: {
                reasoning: 'SECRET_INTERNAL_CHAIN_OF_THOUGHT_DO_NOT_LEAK',
                reasoning_content: 'MORE_PRIVATE_REASONING',
              },
              finish_reason: null,
            },
          ],
        },
        {
          choices: [
            {
              delta: {},
              finish_reason: 'length',
              native_finish_reason: 'length',
            },
          ],
          usage: {
            prompt_tokens: 145970,
            completion_tokens: 12000,
            completion_tokens_details: { reasoning_tokens: 12000 },
            cost: 0.0109,
          },
        },
      ]);
    }

    if (behavior === 'partial_truncated') {
      return makeRawSseResponse([
        {
          choices: [
            {
              delta: {
                reasoning: 'INTERNAL_THOUGHT_CHARS',
              },
              finish_reason: null,
            },
          ],
        },
        {
          choices: [
            {
              delta: { content: '## N01 Partial Working Note\nTruncated mid-sentence' },
              finish_reason: null,
            },
          ],
        },
        {
          choices: [
            {
              delta: {},
              finish_reason: 'length',
              native_finish_reason: 'MAX_TOKENS',
            },
          ],
          usage: {
            prompt_tokens: 202598,
            completion_tokens: 12000,
            completion_tokens_details: { reasoning_tokens: 7400 },
            cost: 0.0209,
          },
        },
      ]);
    }

    if (behavior === 'empty_stop') {
      return makeRawSseResponse([
        {
          choices: [{ delta: {}, finish_reason: 'stop', native_finish_reason: 'stop' }],
          usage: { prompt_tokens: 500, completion_tokens: 0, cost: 0.0001 },
        },
      ]);
    }

    if (behavior === 'missing_telemetry_nonstream') {
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: '## Complete Without Provider Telemetry\nAll good.' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // success_stream
    return makeRawSseResponse([
      {
        choices: [
          {
            delta: { reasoning: 'PRIVATE_REASONING_NEVER_STORED' },
            finish_reason: null,
          },
        ],
      },
      {
        choices: [
          {
            delta: { content: '## Complete Working Note\nGrounded evidence confirmed.' },
            finish_reason: null,
          },
        ],
      },
      {
        choices: [
          {
            delta: {},
            finish_reason: 'stop',
            native_finish_reason: 'end_turn',
          },
        ],
        usage: {
          prompt_tokens: 1200,
          completion_tokens: 320,
          completion_tokens_details: { reasoning_tokens: 180 },
          cost: 0.0018,
        },
      },
    ]);
  }) as typeof fetch;

  try {
    clearDigestAssemblerCacheForTest();

    // 2. Successful stream run + telemetry + zero leaked raw reasoning
    behavior = 'success_stream';
    capturedBodies = [];
    attemptInRun = 0;
    const okRes = await executeSingleLensRun({
      lensId: lensA.id,
      chartSourceKind: 'fixture',
      fixtureKey: 'astroway_chris4',
      stream: true,
    });
    assert(
      (capturedBodies[0]?.reasoning as Record<string, unknown>)?.effort === 'low',
      'Configured reasoningEffort=low must be sent to OpenRouter'
    );
    const okTelem = extractRunExecutionTelemetry(okRes.run);
    assert(okRes.run.status === 'completed', 'Valid run must complete');
    assert(okTelem?.outcomeClassification === 'completed' && okTelem.usableAsWorkingNote === true, 'Outcome must be usable completed');
    assert(okTelem.finishReason === 'stop' && okTelem.nativeFinishReason === 'end_turn', 'Finish reasons must persist');
    assert(okTelem.reasoningTokens === 180 && okTelem.reasoningChars === 'PRIVATE_REASONING_NEVER_STORED'.length, 'Reasoning counts must persist');
    assert(okTelem.visibleOutputChars === okRes.run.output_markdown.length, 'Visible output chars must match markdown length');
    assert(
      !JSON.stringify(okRes.run).includes('PRIVATE_REASONING_NEVER_STORED'),
      'Raw reasoning text must NEVER be persisted in run record'
    );
    console.log('[2/8] Successful run telemetry & non-persistence of raw reasoning verified.');

    // 3. Reasoning-only exhaustion
    behavior = 'reasoning_exhausted';
    attemptInRun = 0;
    let errExhausted: WorkingNoteExecutionError | null = null;
    try {
      await executeSingleLensRun({
        lensId: lensA.id,
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        stream: true,
      });
    } catch (e) {
      errExhausted = e as WorkingNoteExecutionError;
    }
    assert(errExhausted instanceof WorkingNoteExecutionError && errExhausted.run, 'Reasoning exhaustion must throw with run');
    const exhTelem = extractRunExecutionTelemetry(errExhausted.run);
    const exhDiag = classifyRunDiagnosticDisplay(errExhausted.run);
    assert(errExhausted.run.status === 'failed', 'Reasoning exhaustion must never mark run Completed');
    assert(exhTelem?.outcomeClassification === 'reasoning_exhausted', 'Must classify as reasoning_exhausted');
    assert(exhTelem.usableAsWorkingNote === false && exhTelem.truncated === true, 'Must flag truncated and non-usable');
    assert(exhTelem.reasoningTokens === 12000 && exhTelem.visibleOutputChars === 0, 'Must capture 12000 reasoning tokens & 0 visible chars');
    assert(exhDiag.label === 'Reasoning Exhausted', 'UI classifier must display Reasoning Exhausted');
    assert(
      !JSON.stringify(errExhausted.run).includes('SECRET_INTERNAL_CHAIN_OF_THOUGHT_DO_NOT_LEAK'),
      'Raw reasoning text must NEVER leak into exhausted run record'
    );
    console.log('[3/8] Reasoning-only exhaustion classified as failed (never completed) verified.');

    // 4. Partial truncation preserves partial output as non-usable
    behavior = 'partial_truncated';
    attemptInRun = 0;
    let errTrunc: WorkingNoteExecutionError | null = null;
    try {
      await executeSingleLensRun({
        lensId: lensA.id,
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        stream: true,
      });
    } catch (e) {
      errTrunc = e as WorkingNoteExecutionError;
    }
    assert(errTrunc instanceof WorkingNoteExecutionError && errTrunc.run, 'Partial truncation must throw with run');
    const truncTelem = extractRunExecutionTelemetry(errTrunc.run);
    const truncDiag = classifyRunDiagnosticDisplay(errTrunc.run);
    assert(errTrunc.statusCode === 422 && errTrunc.run.status === 'failed', 'Truncated run must not be status=completed');
    assert(errTrunc.run.output_markdown.includes('Truncated mid-sentence'), 'Partial output must be preserved for inspection');
    assert(truncTelem?.outcomeClassification === 'truncated' && truncTelem.usableAsWorkingNote === false, 'Must classify as truncated and unusable');
    assert(truncTelem.finishReason === 'length' && truncTelem.nativeFinishReason === 'MAX_TOKENS', 'Must capture finish & native finish reasons');
    assert(truncDiag.label === 'Truncated (Partial)' && truncDiag.tone === 'amber', 'UI classifier must label Truncated (Partial)');
    console.log('[4/8] Partial truncation preserves output for inspection without marking Completed verified.');

    // 5. Empty output without reasoning
    behavior = 'empty_stop';
    attemptInRun = 0;
    let errEmpty: WorkingNoteExecutionError | null = null;
    try {
      await executeSingleLensRun({
        lensId: lensA.id,
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        stream: true,
      });
    } catch (e) {
      errEmpty = e as WorkingNoteExecutionError;
    }
    assert(errEmpty instanceof WorkingNoteExecutionError && errEmpty.run, 'Empty output must throw with run');
    const emptyTelem = extractRunExecutionTelemetry(errEmpty.run);
    assert(errEmpty.run.status === 'failed' && emptyTelem?.outcomeClassification === 'empty_output', 'Must classify as empty_output');
    console.log('[5/8] Empty output classification verified.');

    // 6. Missing provider telemetry (non-stream) + HTTP 500 failure
    behavior = 'missing_telemetry_nonstream';
    attemptInRun = 0;
    const missingTelRes = await executeSingleLensRun({
      lensId: lensA.id,
      chartSourceKind: 'fixture',
      fixtureKey: 'astroway_chris4',
      stream: false,
    });
    const missingTel = extractRunExecutionTelemetry(missingTelRes.run);
    assert(missingTelRes.run.status === 'completed', 'Valid non-empty output with omitted telemetry must still complete');
    assert(missingTel?.providerTelemetryMissing === true && missingTel.usableAsWorkingNote === true, 'Must flag providerTelemetryMissing=true');

    behavior = 'http_500';
    attemptInRun = 0;
    let err500: WorkingNoteExecutionError | null = null;
    try {
      await executeSingleLensRun({
        lensId: lensA.id,
        chartSourceKind: 'fixture',
        fixtureKey: 'astroway_chris4',
        stream: true,
      });
    } catch (e) {
      err500 = e as WorkingNoteExecutionError;
    }
    assert(err500 instanceof WorkingNoteExecutionError && err500.run?.status === 'failed', 'HTTP 500 must finalize as failed');
    assert(!mockRepo.runs.some((r) => r.status === 'running'), 'Zero orphan running rows allowed');
    console.log('[6/8] Missing provider telemetry & normal HTTP 500 failure verified.');

    // 7. HTTP 400 reasoning fallback disclosure & proactive omission disclosure
    behavior = 'http_400_fallback';
    attemptInRun = 0;
    capturedBodies = [];
    const fallbackRes = await executeSingleLensRun({
      lensId: lensA.id,
      chartSourceKind: 'fixture',
      fixtureKey: 'astroway_chris4',
      stream: true,
    });
    const fbTelem = extractRunExecutionTelemetry(fallbackRes.run);
    assert(
      capturedBodies.length === 2 &&
        'reasoning' in capturedBodies[0] &&
        !('reasoning' in capturedBodies[1]),
      '400 fallback must strip reasoning on retry'
    );
    assert(
      fbTelem?.reasoningFallbackApplied === true && Boolean(fbTelem.reasoningFallbackReason),
      '400 fallback must be disclosed in executionTelemetry'
    );

    // Also test non-streaming proactive omission disclosure for legacy non-reasoning model
    behavior = 'missing_telemetry_nonstream';
    const legacyComp = await createOpenRouterCompletion({
      model: 'openai/gpt-4o',
      messages: [{ role: 'user', content: 'Hello' }],
      reasoningEffort: 'high',
    });
    assert(
      legacyComp.reasoningFallbackApplied === true &&
        Boolean(legacyComp.reasoningFallbackReason?.includes('does not support')),
      'Proactive non-reasoning model omission must disclose reasoningFallbackApplied'
    );
    console.log('[7/8] HTTP 400 & proactive reasoning fallback disclosures verified.');

    // 8. Sequential collection with mixed completed + partial truncated + reasoning exhausted
    let callIdx = 0;
    const collectionEvents: WorkingNoteExecutionEvent[] = [];
    const prevFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (!url.startsWith('https://openrouter.ai/')) return prevFetch(input, init);
      callIdx += 1;
      if (callIdx === 1) {
        return makeRawSseResponse([
          { choices: [{ delta: { content: '## Lens A Complete' }, finish_reason: 'stop', native_finish_reason: 'stop' }] },
          { usage: { prompt_tokens: 1000, completion_tokens: 50, cost: 0.001 } },
        ]);
      }
      if (callIdx === 2) {
        return makeRawSseResponse([
          { choices: [{ delta: { content: '## Lens B Partial' }, finish_reason: 'length', native_finish_reason: 'length' }] },
          { usage: { prompt_tokens: 1000, completion_tokens: 12000, completion_tokens_details: { reasoning_tokens: 8000 }, cost: 0.01 } },
        ]);
      }
      return makeRawSseResponse([
        { choices: [{ delta: { reasoning: 'ALL_THOUGHT' }, finish_reason: 'length', native_finish_reason: 'length' }] },
        { usage: { prompt_tokens: 1000, completion_tokens: 12000, completion_tokens_details: { reasoning_tokens: 12000 }, cost: 0.01 } },
      ]);
    }) as typeof fetch;

    const colRes = await executeCollectionTest({
      lensIds: [lensA.id, lensB.id, lensC.id],
      chartSourceKind: 'fixture',
      fixtureKey: 'astroway_chris4',
      onEvent: (ev) => collectionEvents.push(ev),
    });

    assert(colRes.runs.length === 3, 'Collection must record all 3 runs');
    assert(colRes.summary.completedCount === 1 && colRes.summary.failedCount === 2, 'Summary must count 1 completed and 2 failed/partial');
    assert(
      colRes.runs[1].output_markdown.includes('Lens B Partial') &&
        extractRunExecutionTelemetry(colRes.runs[1])?.outcomeClassification === 'truncated',
      'Collection must preserve partial output of truncated lens'
    );
    assert(
      collectionEvents.filter((e) => e.type === 'lens_failed' && Boolean(e.run)).length === 2,
      'lens_failed events must include run payload for UI diagnostics'
    );

    console.log(`[8/8] Sequential Collection mixed-outcome diagnostics verified in ${Date.now() - startedAt} ms.`);
  } finally {
    globalThis.fetch = originalFetch;
    setWorkingNotesRepositorySupabaseOverrideForTest(null);
    clearDigestAssemblerCacheForTest();
    if (originalKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalKey;
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
