/**
 * CosmicCouncil — Working Notes Supabase Repository (Phase 2)
 *
 * Manages persistence & versioning for `analytical_lenses` and lightweight read/list
 * queries for `working_note_generation_runs` + searchable chart profiles.
 *
 * Guarantees:
 *   - Pure TypeScript / Web-standard module (`0 node:*` imports; Cloudflare Workers safe).
 *   - Never uses `select('*')` on heavy text/JSONB columns.
 *   - Automatically derives `scope_classification` on create, update, and rollback.
 *   - Rejects retired OpenRouter models (`isRetiredOpenRouterModel`).
 */

import {
  deriveScopeClassification,
  normalizeSourceSpec,
  type AnalyticalLensRecord,
  type LensModelParams,
  type LensVersionSnapshot,
  type WorkingNoteRunKind,
  type WorkingNoteRunRecord,
  type WorkingNoteRunStatus,
  type WorkingNoteScopeClassification,
  type WorkingNoteSourceSpec,
} from '../../../lib/workingNotesTypes';
import { getSupabaseAdmin } from '../../lib/supabaseAdmin';
import { isRetiredOpenRouterModel } from '../enginePromptDefaults';

export class WorkingNotesRepoError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = 'WorkingNotesRepoError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export const LENS_COLS =
  'id, slug, name, description, scope_classification, source_spec_json, system_prompt, user_prompt_template, model_id, model_params_json, is_active, sort_order, version, previous_versions, updated_by, created_at, updated_at';

export const RUN_LIST_COLS =
  'id, run_kind, collection_run_id, lens_id, lens_slug, lens_name, lens_version, chart_source_kind, profile_id, fixture_key, chart_label, scope_classification, target_date_iso, house_frame, engine_bundle_version, digest_schema_version, evidence_origin, natal_cache_identity_hash, temporal_cache_identity_hash, source_spec_hash, assembled_source_hash, assembled_source_bytes, estimated_input_tokens, status, model_used, tokens_in, tokens_out, actual_cost_usd, latency_ms, error_message, created_by, created_at, completed_at';

export const RUN_DETAIL_COLS = `${RUN_LIST_COLS}, prompt_snapshot_json, output_markdown`;

const PROFILE_SEARCH_COLS =
  'id, user_id, name, short_name, is_default, birth_date, birth_city, birth_state, birth_country, is_activated, updated_at';

const MAX_ARCHIVED_VERSIONS = 25;

let testSupabaseOverride: ReturnType<typeof getSupabaseAdmin> | null = null;

export function setWorkingNotesRepositorySupabaseOverrideForTest(
  client: ReturnType<typeof getSupabaseAdmin> | null
): void {
  testSupabaseOverride = client;
}

function resolveSupabase(): ReturnType<typeof getSupabaseAdmin> {
  return testSupabaseOverride ?? getSupabaseAdmin();
}

function requireSupabase() {
  const client = resolveSupabase();
  if (!client) {
    throw new WorkingNotesRepoError(
      503,
      'SUPABASE_UNAVAILABLE',
      'Supabase admin client is unavailable.'
    );
  }
  return client;
}

export function sanitizeLensSlug(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

export function sanitizeLensModelParams(raw: unknown): LensModelParams {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const obj = raw as Record<string, unknown>;
  const out: LensModelParams = {};

  if (obj.temperature !== undefined && obj.temperature !== null && obj.temperature !== '') {
    const temp = Number(obj.temperature);
    if (!Number.isFinite(temp) || temp < 0 || temp > 2) {
      throw new WorkingNotesRepoError(
        400,
        'INVALID_MODEL_PARAMS',
        'model_params_json.temperature must be between 0 and 2.'
      );
    }
    out.temperature = Number(temp.toFixed(3));
  }

  if (obj.maxTokens !== undefined && obj.maxTokens !== null && obj.maxTokens !== '') {
    const mt = Math.round(Number(obj.maxTokens));
    if (!Number.isFinite(mt) || mt < 128 || mt > 65536) {
      throw new WorkingNotesRepoError(
        400,
        'INVALID_MODEL_PARAMS',
        'model_params_json.maxTokens must be an integer between 128 and 65536.'
      );
    }
    out.maxTokens = mt;
  }

  if (typeof obj.disableReasoning === 'boolean') {
    out.disableReasoning = obj.disableReasoning;
  }

  return out;
}

export function validateAndNormalizeSourceSpec(raw: unknown): WorkingNoteSourceSpec {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new WorkingNotesRepoError(
      400,
      'INVALID_SOURCE_SPEC',
      'source_spec_json must be an object with selectedPaths[].'
    );
  }
  const { spec, invalidPaths } = normalizeSourceSpec(raw as Partial<WorkingNoteSourceSpec>);
  if (invalidPaths.length > 0) {
    throw new WorkingNotesRepoError(
      400,
      'INVALID_SOURCE_SPEC_PATHS',
      `Unknown digest source path(s): ${invalidPaths.slice(0, 5).join(', ')}`
    );
  }
  if (spec.selectedPaths.length === 0) {
    throw new WorkingNotesRepoError(
      400,
      'EMPTY_SOURCE_SPEC',
      'source_spec_json.selectedPaths must contain at least one valid digest path.'
    );
  }
  return spec;
}

function validateModelIdOrThrow(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'string') {
    throw new WorkingNotesRepoError(400, 'INVALID_MODEL_ID', 'model_id must be a string or null.');
  }
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length > 160) {
    throw new WorkingNotesRepoError(400, 'INVALID_MODEL_ID', 'model_id is too long.');
  }
  if (isRetiredOpenRouterModel(trimmed)) {
    throw new WorkingNotesRepoError(
      400,
      'RETIRED_OPENROUTER_MODEL',
      `Model "${trimmed}" is retired on OpenRouter and cannot be assigned.`
    );
  }
  return trimmed;
}

export interface NormalizedLensCreatePayload {
  slug: string;
  name: string;
  description: string;
  scope_classification: WorkingNoteScopeClassification;
  source_spec_json: WorkingNoteSourceSpec;
  system_prompt: string;
  user_prompt_template: string;
  model_id: string | null;
  model_params_json: LensModelParams;
  is_active: boolean;
  sort_order: number;
}

export function validateAndNormalizeLensCreateInput(raw: unknown): NormalizedLensCreatePayload {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new WorkingNotesRepoError(400, 'INVALID_LENS_BODY', 'Request body must be a JSON object.');
  }
  const body = raw as Record<string, unknown>;
  const slug = sanitizeLensSlug(body.slug);
  const name = typeof body.name === 'string' ? body.name.trim() : '';

  if (!slug) {
    throw new WorkingNotesRepoError(400, 'INVALID_LENS_SLUG', 'A valid lens slug is required.');
  }
  if (!name || name.length > 160) {
    throw new WorkingNotesRepoError(
      400,
      'INVALID_LENS_NAME',
      'A non-empty lens name (<= 160 chars) is required.'
    );
  }

  const description =
    typeof body.description === 'string' ? body.description.trim().slice(0, 1000) : '';
  const sourceSpec = validateAndNormalizeSourceSpec(body.source_spec_json);
  const scopeClassification = deriveScopeClassification(sourceSpec);
  const systemPrompt =
    typeof body.system_prompt === 'string' ? body.system_prompt.slice(0, 65536) : '';
  const userPromptTemplate =
    typeof body.user_prompt_template === 'string' ? body.user_prompt_template.slice(0, 65536) : '';
  const modelId = validateModelIdOrThrow(body.model_id);
  const modelParams = sanitizeLensModelParams(body.model_params_json);
  const isActive = body.is_active !== false;
  const sortOrderRaw = Number(body.sort_order);
  const sortOrder = Number.isFinite(sortOrderRaw)
    ? Math.max(0, Math.min(99999, Math.round(sortOrderRaw)))
    : 100;

  return {
    slug,
    name,
    description,
    scope_classification: scopeClassification,
    source_spec_json: sourceSpec,
    system_prompt: systemPrompt,
    user_prompt_template: userPromptTemplate,
    model_id: modelId,
    model_params_json: modelParams,
    is_active: isActive,
    sort_order: sortOrder,
  };
}

export function buildLensVersionSnapshot(
  existing: AnalyticalLensRecord,
  archivedAtIso = new Date().toISOString()
): LensVersionSnapshot {
  return {
    version: existing.version,
    name: existing.name,
    description: existing.description,
    scope_classification: existing.scope_classification,
    source_spec_json: existing.source_spec_json,
    system_prompt: existing.system_prompt,
    user_prompt_template: existing.user_prompt_template,
    model_id: existing.model_id,
    model_params_json: existing.model_params_json,
    archived_at: archivedAtIso,
  };
}

export function buildLensUpdatePatch(
  raw: unknown,
  existing: AnalyticalLensRecord,
  actorUserId: string | null,
  nowIso = new Date().toISOString()
): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new WorkingNotesRepoError(400, 'INVALID_LENS_BODY', 'Request body must be a JSON object.');
  }
  const body = raw as Record<string, unknown>;

  let nextName = existing.name;
  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 160) {
      throw new WorkingNotesRepoError(
        400,
        'INVALID_LENS_NAME',
        'Lens name must be non-empty and <= 160 characters.'
      );
    }
    nextName = body.name.trim();
  }

  let nextSlug = existing.slug;
  if (body.slug !== undefined) {
    const s = sanitizeLensSlug(body.slug);
    if (!s) {
      throw new WorkingNotesRepoError(400, 'INVALID_LENS_SLUG', 'Lens slug cannot be empty.');
    }
    nextSlug = s;
  }

  const nextDescription =
    body.description !== undefined
      ? typeof body.description === 'string'
        ? body.description.trim().slice(0, 1000)
        : ''
      : existing.description;

  const nextSourceSpec =
    body.source_spec_json !== undefined
      ? validateAndNormalizeSourceSpec(body.source_spec_json)
      : normalizeSourceSpec(existing.source_spec_json).spec;

  const nextScope = deriveScopeClassification(nextSourceSpec);

  const nextSystemPrompt =
    body.system_prompt !== undefined
      ? typeof body.system_prompt === 'string'
        ? body.system_prompt.slice(0, 65536)
        : ''
      : existing.system_prompt;

  const nextUserPromptTemplate =
    body.user_prompt_template !== undefined
      ? typeof body.user_prompt_template === 'string'
        ? body.user_prompt_template.slice(0, 65536)
        : ''
      : existing.user_prompt_template;

  const nextModelId =
    'model_id' in body ? validateModelIdOrThrow(body.model_id) : existing.model_id;

  const nextModelParams =
    body.model_params_json !== undefined
      ? sanitizeLensModelParams(body.model_params_json)
      : existing.model_params_json;

  const nextIsActive = typeof body.is_active === 'boolean' ? body.is_active : existing.is_active;

  let nextSortOrder = existing.sort_order;
  if (body.sort_order !== undefined) {
    const n = Number(body.sort_order);
    if (!Number.isFinite(n)) {
      throw new WorkingNotesRepoError(400, 'INVALID_SORT_ORDER', 'sort_order must be numeric.');
    }
    nextSortOrder = Math.max(0, Math.min(99999, Math.round(n)));
  }

  const priorHistory = Array.isArray(existing.previous_versions) ? existing.previous_versions : [];
  const nextHistory = [buildLensVersionSnapshot(existing, nowIso), ...priorHistory].slice(
    0,
    MAX_ARCHIVED_VERSIONS
  );

  return {
    slug: nextSlug,
    name: nextName,
    description: nextDescription,
    scope_classification: nextScope,
    source_spec_json: nextSourceSpec,
    system_prompt: nextSystemPrompt,
    user_prompt_template: nextUserPromptTemplate,
    model_id: nextModelId,
    model_params_json: nextModelParams,
    is_active: nextIsActive,
    sort_order: nextSortOrder,
    version: existing.version + 1,
    previous_versions: nextHistory,
    updated_by: actorUserId,
    updated_at: nowIso,
  };
}

export function buildLensRollbackPatch(
  existing: AnalyticalLensRecord,
  targetVersion: number,
  actorUserId: string | null,
  nowIso = new Date().toISOString()
): Record<string, unknown> {
  if (!Number.isFinite(targetVersion) || targetVersion < 1) {
    throw new WorkingNotesRepoError(400, 'INVALID_VERSION', 'A valid positive version is required.');
  }
  const history = Array.isArray(existing.previous_versions) ? existing.previous_versions : [];
  const match = history.find((v) => v.version === targetVersion);
  if (!match) {
    throw new WorkingNotesRepoError(
      404,
      'VERSION_NOT_FOUND',
      `Archived version ${targetVersion} not found for lens "${existing.slug}".`
    );
  }

  validateModelIdOrThrow(match.model_id);
  const restoredSpec = normalizeSourceSpec(match.source_spec_json).spec;
  const restoredScope = deriveScopeClassification(restoredSpec);
  const nextHistory = [buildLensVersionSnapshot(existing, nowIso), ...history].slice(
    0,
    MAX_ARCHIVED_VERSIONS
  );

  return {
    name: match.name,
    description: match.description,
    scope_classification: restoredScope,
    source_spec_json: restoredSpec,
    system_prompt: match.system_prompt,
    user_prompt_template: match.user_prompt_template,
    model_id: match.model_id,
    model_params_json: match.model_params_json ?? {},
    version: existing.version + 1,
    previous_versions: nextHistory,
    updated_by: actorUserId,
    updated_at: nowIso,
  };
}

export async function listAnalyticalLenses(filters?: {
  isActive?: boolean;
  scopeClassification?: WorkingNoteScopeClassification;
}): Promise<AnalyticalLensRecord[]> {
  const db = requireSupabase();
  let query = db
    .from('analytical_lenses')
    .select(LENS_COLS)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (typeof filters?.isActive === 'boolean') {
    query = query.eq('is_active', filters.isActive);
  }
  if (
    filters?.scopeClassification === 'natal_only' ||
    filters?.scopeClassification === 'timing_dependent'
  ) {
    query = query.eq('scope_classification', filters.scopeClassification);
  }

  const { data, error } = await query;
  if (error) {
    throw new WorkingNotesRepoError(
      500,
      'LENS_LIST_FAILED',
      `Failed loading analytical lenses: ${error.message}`
    );
  }
  return (Array.isArray(data) ? data : []) as unknown as AnalyticalLensRecord[];
}

export async function getAnalyticalLensById(lensId: string): Promise<AnalyticalLensRecord | null> {
  const id = String(lensId || '').trim();
  if (!id) return null;
  const db = requireSupabase();
  const { data, error } = await db
    .from('analytical_lenses')
    .select(LENS_COLS)
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new WorkingNotesRepoError(
      500,
      'LENS_GET_FAILED',
      `Failed fetching analytical lens: ${error.message}`
    );
  }
  return (data as unknown as AnalyticalLensRecord | null) ?? null;
}

export async function getAnalyticalLensesByIds(
  lensIds: string[]
): Promise<AnalyticalLensRecord[]> {
  const orderedIds = Array.from(
    new Set(lensIds.map((id) => String(id || '').trim()).filter(Boolean))
  );
  if (orderedIds.length === 0) return [];

  const db = requireSupabase();
  const { data, error } = await db
    .from('analytical_lenses')
    .select(LENS_COLS)
    .in('id', orderedIds);

  if (error) {
    throw new WorkingNotesRepoError(
      500,
      'LENS_BATCH_GET_FAILED',
      `Failed fetching analytical lenses: ${error.message}`
    );
  }

  const rows = (Array.isArray(data) ? data : []) as unknown as AnalyticalLensRecord[];
  const byId = new Map(rows.map((r) => [r.id, r]));
  const result: AnalyticalLensRecord[] = [];
  for (const id of orderedIds) {
    const found = byId.get(id);
    if (found) result.push(found);
  }
  return result;
}

export async function createAnalyticalLens(
  raw: unknown,
  actorUserId: string | null
): Promise<AnalyticalLensRecord> {
  const payload = validateAndNormalizeLensCreateInput(raw);
  const db = requireSupabase();
  const { data, error } = await db
    .from('analytical_lenses')
    .insert({
      ...payload,
      version: 1,
      previous_versions: [],
      updated_by: actorUserId,
    })
    .select(LENS_COLS)
    .single();

  if (error || !data) {
    const status = error?.code === '23505' ? 409 : 400;
    throw new WorkingNotesRepoError(
      status,
      error?.code === '23505' ? 'LENS_SLUG_CONFLICT' : 'LENS_CREATE_FAILED',
      error?.message || 'Failed to create analytical lens.'
    );
  }
  return data as unknown as AnalyticalLensRecord;
}

export async function updateAnalyticalLens(
  lensId: string,
  raw: unknown,
  actorUserId: string | null
): Promise<AnalyticalLensRecord> {
  const existing = await getAnalyticalLensById(lensId);
  if (!existing) {
    throw new WorkingNotesRepoError(404, 'LENS_NOT_FOUND', 'Analytical lens not found.');
  }

  const patch = buildLensUpdatePatch(raw, existing, actorUserId);
  const db = requireSupabase();
  const { data, error } = await db
    .from('analytical_lenses')
    .update(patch)
    .eq('id', existing.id)
    .select(LENS_COLS)
    .single();

  if (error || !data) {
    const status = error?.code === '23505' ? 409 : 400;
    throw new WorkingNotesRepoError(
      status,
      error?.code === '23505' ? 'LENS_SLUG_CONFLICT' : 'LENS_UPDATE_FAILED',
      error?.message || 'Failed to update analytical lens.'
    );
  }
  return data as unknown as AnalyticalLensRecord;
}

export async function rollbackAnalyticalLens(
  lensId: string,
  targetVersion: number,
  actorUserId: string | null
): Promise<AnalyticalLensRecord> {
  const existing = await getAnalyticalLensById(lensId);
  if (!existing) {
    throw new WorkingNotesRepoError(404, 'LENS_NOT_FOUND', 'Analytical lens not found.');
  }

  const patch = buildLensRollbackPatch(existing, targetVersion, actorUserId);
  const db = requireSupabase();
  const { data, error } = await db
    .from('analytical_lenses')
    .update(patch)
    .eq('id', existing.id)
    .select(LENS_COLS)
    .single();

  if (error || !data) {
    throw new WorkingNotesRepoError(
      500,
      'LENS_ROLLBACK_FAILED',
      error?.message || 'Failed to rollback analytical lens.'
    );
  }
  return data as unknown as AnalyticalLensRecord;
}

export async function deleteAnalyticalLens(lensId: string): Promise<{ deleted: true; id: string }> {
  const existing = await getAnalyticalLensById(lensId);
  if (!existing) {
    throw new WorkingNotesRepoError(404, 'LENS_NOT_FOUND', 'Analytical lens not found.');
  }

  const db = requireSupabase();
  const { error } = await db.from('analytical_lenses').delete().eq('id', existing.id);
  if (error) {
    throw new WorkingNotesRepoError(
      500,
      'LENS_DELETE_FAILED',
      error.message || 'Failed to delete analytical lens.'
    );
  }
  return { deleted: true, id: existing.id };
}

export interface ListWorkingNoteRunsParams {
  lensId?: string | null;
  collectionRunId?: string | null;
  profileId?: string | null;
  status?: WorkingNoteRunStatus | null;
  runKind?: WorkingNoteRunKind | null;
  limit?: number;
  offset?: number;
}

export type WorkingNoteRunListItem = Omit<
  WorkingNoteRunRecord,
  'prompt_snapshot_json' | 'output_markdown'
>;

export async function listWorkingNoteRuns(params?: ListWorkingNoteRunsParams): Promise<{
  runs: WorkingNoteRunListItem[];
  total: number;
  limit: number;
  offset: number;
}> {
  const db = requireSupabase();
  const limit = Math.max(1, Math.min(100, Math.round(Number(params?.limit) || 25)));
  const offset = Math.max(0, Math.round(Number(params?.offset) || 0));

  let query = db
    .from('working_note_generation_runs')
    .select(RUN_LIST_COLS, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (params?.lensId) {
    query = query.eq('lens_id', params.lensId.trim());
  }
  if (params?.collectionRunId) {
    query = query.eq('collection_run_id', params.collectionRunId.trim());
  }
  if (params?.profileId) {
    query = query.eq('profile_id', params.profileId.trim());
  }
  if (params?.status) {
    query = query.eq('status', params.status);
  }
  if (params?.runKind) {
    query = query.eq('run_kind', params.runKind);
  }

  const { data, error, count } = await query;
  if (error) {
    throw new WorkingNotesRepoError(
      500,
      'RUN_LIST_FAILED',
      `Failed loading working note runs: ${error.message}`
    );
  }

  const runs = (Array.isArray(data) ? data : []) as unknown as WorkingNoteRunListItem[];
  return {
    runs,
    total: typeof count === 'number' ? count : runs.length,
    limit,
    offset,
  };
}

export async function getWorkingNoteRunById(
  runId: string
): Promise<WorkingNoteRunRecord | null> {
  const id = String(runId || '').trim();
  if (!id) return null;

  const db = requireSupabase();
  const { data, error } = await db
    .from('working_note_generation_runs')
    .select(RUN_DETAIL_COLS)
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new WorkingNotesRepoError(
      500,
      'RUN_GET_FAILED',
      `Failed loading working note run: ${error.message}`
    );
  }
  return (data as unknown as WorkingNoteRunRecord | null) ?? null;
}

export interface CreateWorkingNoteRunInput {
  run_kind?: WorkingNoteRunKind;
  collection_run_id?: string | null;
  lens_id?: string | null;
  lens_slug: string;
  lens_name: string;
  lens_version: number;
  chart_source_kind: WorkingNoteRunRecord['chart_source_kind'];
  profile_id?: string | null;
  fixture_key?: string | null;
  chart_label: string;
  scope_classification: WorkingNoteScopeClassification;
  target_date_iso?: string | null;
  house_frame?: string | null;
  engine_bundle_version?: string | null;
  digest_schema_version?: string | null;
  evidence_origin?: string | null;
  natal_cache_identity_hash?: string | null;
  temporal_cache_identity_hash?: string | null;
  source_spec_hash?: string | null;
  assembled_source_hash?: string | null;
  assembled_source_bytes: number;
  estimated_input_tokens: number;
  model_used?: string | null;
  prompt_snapshot_json: Record<string, unknown>;
  created_by?: string | null;
}

export async function insertWorkingNoteRunRunning(
  input: CreateWorkingNoteRunInput
): Promise<WorkingNoteRunRecord> {
  const db = requireSupabase();
  const { data, error } = await db
    .from('working_note_generation_runs')
    .insert({
      run_kind: input.run_kind ?? 'experimental',
      collection_run_id: input.collection_run_id ?? null,
      lens_id: input.lens_id ?? null,
      lens_slug: input.lens_slug,
      lens_name: input.lens_name,
      lens_version: input.lens_version,
      chart_source_kind: input.chart_source_kind,
      profile_id: input.profile_id ?? null,
      fixture_key: input.fixture_key ?? null,
      chart_label: input.chart_label,
      scope_classification: input.scope_classification,
      target_date_iso: input.target_date_iso ?? null,
      house_frame: input.house_frame ?? 'whole_sign',
      engine_bundle_version: input.engine_bundle_version ?? null,
      digest_schema_version: input.digest_schema_version ?? null,
      evidence_origin: input.evidence_origin ?? null,
      natal_cache_identity_hash: input.natal_cache_identity_hash ?? null,
      temporal_cache_identity_hash: input.temporal_cache_identity_hash ?? null,
      source_spec_hash: input.source_spec_hash ?? null,
      assembled_source_hash: input.assembled_source_hash ?? null,
      assembled_source_bytes: Math.max(0, Math.round(input.assembled_source_bytes)),
      estimated_input_tokens: Math.max(0, Math.round(input.estimated_input_tokens)),
      status: 'running',
      model_used: input.model_used ?? null,
      prompt_snapshot_json: input.prompt_snapshot_json ?? {},
      output_markdown: '',
      tokens_in: 0,
      tokens_out: 0,
      actual_cost_usd: null,
      latency_ms: 0,
      error_message: null,
      created_by: input.created_by ?? null,
      completed_at: null,
    })
    .select(RUN_DETAIL_COLS)
    .single();

  if (error || !data) {
    throw new WorkingNotesRepoError(
      500,
      'RUN_INSERT_FAILED',
      error?.message || 'Failed creating working note run record.'
    );
  }
  return data as unknown as WorkingNoteRunRecord;
}

export interface FinalizeWorkingNoteRunInput {
  status: Exclude<WorkingNoteRunStatus, 'running'>;
  output_markdown?: string;
  tokens_in?: number;
  tokens_out?: number;
  actual_cost_usd?: number | null;
  latency_ms?: number;
  error_message?: string | null;
  completed_at?: string;
}

export async function finalizeWorkingNoteRun(
  runId: string,
  patch: FinalizeWorkingNoteRunInput
): Promise<WorkingNoteRunRecord> {
  const id = String(runId || '').trim();
  if (!id) {
    throw new WorkingNotesRepoError(400, 'MISSING_RUN_ID', 'Run ID is required to finalize.');
  }

  const db = requireSupabase();
  const updateBody: Record<string, unknown> = {
    status: patch.status,
    latency_ms: Math.max(0, Math.round(Number(patch.latency_ms ?? 0))),
    completed_at: patch.completed_at ?? new Date().toISOString(),
    error_message:
      typeof patch.error_message === 'string' && patch.error_message.trim()
        ? patch.error_message.trim().slice(0, 2000)
        : null,
  };
  if (patch.output_markdown !== undefined) {
    updateBody.output_markdown = patch.output_markdown;
  }
  if (patch.tokens_in !== undefined) {
    updateBody.tokens_in = Math.max(0, Math.round(Number(patch.tokens_in) || 0));
  }
  if (patch.tokens_out !== undefined) {
    updateBody.tokens_out = Math.max(0, Math.round(Number(patch.tokens_out) || 0));
  }
  if (patch.actual_cost_usd !== undefined) {
    updateBody.actual_cost_usd =
      patch.actual_cost_usd !== null && Number.isFinite(Number(patch.actual_cost_usd))
        ? Number(patch.actual_cost_usd)
        : null;
  }

  const { data, error } = await db
    .from('working_note_generation_runs')
    .update(updateBody)
    .eq('id', id)
    .select(RUN_DETAIL_COLS)
    .single();

  if (error || !data) {
    throw new WorkingNotesRepoError(
      500,
      'RUN_FINALIZE_FAILED',
      error?.message || 'Failed updating working note run record.'
    );
  }
  return data as unknown as WorkingNoteRunRecord;
}

export interface WorkingNoteCollectionSummary {
  collectionRunId: string;
  totalRuns: number;
  completedCount: number;
  failedCount: number;
  abortedCount: number;
  runningCount: number;
  totalTokensIn: number;
  totalTokensOut: number;
  totalCostUsd: number | null;
  totalLatencyMs: number;
  chartLabel: string | null;
  chartSourceKind: WorkingNoteRunRecord['chart_source_kind'] | null;
  profileId: string | null;
  fixtureKey: string | null;
  targetDateIso: string | null;
  houseFrame: string | null;
  createdAt: string | null;
}

export function summarizeWorkingNoteCollection(
  collectionRunId: string,
  runs: WorkingNoteRunRecord[]
): WorkingNoteCollectionSummary {
  let completedCount = 0;
  let failedCount = 0;
  let abortedCount = 0;
  let runningCount = 0;
  let totalTokensIn = 0;
  let totalTokensOut = 0;
  let totalLatencyMs = 0;
  let costSum = 0;
  let hasAnyCost = false;

  for (const r of runs) {
    if (r.status === 'completed') completedCount += 1;
    else if (r.status === 'failed') failedCount += 1;
    else if (r.status === 'aborted') abortedCount += 1;
    else runningCount += 1;

    totalTokensIn += Number(r.tokens_in) || 0;
    totalTokensOut += Number(r.tokens_out) || 0;
    totalLatencyMs += Number(r.latency_ms) || 0;
    if (r.actual_cost_usd !== null && r.actual_cost_usd !== undefined) {
      const c = Number(r.actual_cost_usd);
      if (Number.isFinite(c)) {
        costSum += c;
        hasAnyCost = true;
      }
    }
  }

  const first = runs[0] ?? null;
  return {
    collectionRunId,
    totalRuns: runs.length,
    completedCount,
    failedCount,
    abortedCount,
    runningCount,
    totalTokensIn,
    totalTokensOut,
    totalCostUsd: hasAnyCost ? Number(costSum.toFixed(8)) : null,
    totalLatencyMs,
    chartLabel: first?.chart_label ?? null,
    chartSourceKind: first?.chart_source_kind ?? null,
    profileId: first?.profile_id ?? null,
    fixtureKey: first?.fixture_key ?? null,
    targetDateIso: first?.target_date_iso ?? null,
    houseFrame: first?.house_frame ?? null,
    createdAt: first?.created_at ?? null,
  };
}

export async function listWorkingNoteRunsByCollection(collectionRunId: string): Promise<{
  collectionRunId: string;
  runs: WorkingNoteRunRecord[];
  summary: WorkingNoteCollectionSummary;
}> {
  const id = String(collectionRunId || '').trim();
  if (!id) {
    throw new WorkingNotesRepoError(
      400,
      'MISSING_COLLECTION_RUN_ID',
      'collectionRunId is required.'
    );
  }

  const db = requireSupabase();
  const { data, error } = await db
    .from('working_note_generation_runs')
    .select(RUN_DETAIL_COLS)
    .eq('collection_run_id', id)
    .order('created_at', { ascending: true });

  if (error) {
    throw new WorkingNotesRepoError(
      500,
      'COLLECTION_RUNS_FAILED',
      `Failed loading collection runs: ${error.message}`
    );
  }

  const runs = (Array.isArray(data) ? data : []) as unknown as WorkingNoteRunRecord[];
  return {
    collectionRunId: id,
    runs,
    summary: summarizeWorkingNoteCollection(id, runs),
  };
}

export interface WorkingNotesProfileChartSummary {
  id: string;
  user_id: string;
  name: string;
  short_name: string | null;
  is_default: boolean;
  birth_date: string;
  birth_city: string;
  birth_state: string | null;
  birth_country: string;
  is_activated: boolean;
  updated_at: string;
}

export async function listChartProfilesForWorkingNotes(params?: {
  q?: string;
  limit?: number;
}): Promise<WorkingNotesProfileChartSummary[]> {
  const db = requireSupabase();
  const rawQ = String(params?.q || '').trim().slice(0, 80);
  const safeFilterQ = rawQ.replace(/[,()%*]/g, ' ').trim();
  const limit = Math.max(1, Math.min(100, Math.round(Number(params?.limit) || 50)));

  let query = db
    .from('profiles')
    .select(PROFILE_SEARCH_COLS)
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (safeFilterQ.length > 0) {
    query = query.or(
      `name.ilike.%${safeFilterQ}%,short_name.ilike.%${safeFilterQ}%,birth_city.ilike.%${safeFilterQ}%,birth_country.ilike.%${safeFilterQ}%`
    );
  }

  const { data, error } = await query;
  if (error) {
    throw new WorkingNotesRepoError(
      500,
      'PROFILE_LIST_FAILED',
      `Failed listing chart profiles: ${error.message}`
    );
  }

  const rows = Array.isArray(data) ? data : [];
  return rows.map((row) => {
    const r = row as unknown as Record<string, unknown>;
    return {
      id: String(r.id),
      user_id: String(r.user_id),
      name: String(r.name || ''),
      short_name: typeof r.short_name === 'string' ? r.short_name : null,
      is_default: Boolean(r.is_default),
      birth_date: String(r.birth_date || ''),
      birth_city: String(r.birth_city || ''),
      birth_state: typeof r.birth_state === 'string' ? r.birth_state : null,
      birth_country: String(r.birth_country || ''),
      is_activated: Boolean(r.is_activated),
      updated_at: String(r.updated_at || ''),
    };
  });
}
