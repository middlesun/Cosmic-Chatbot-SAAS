/**
 * Runtime-Agnostic Analytical Preparation Job Processor
 * (`server/services/preparationJobProcessor.ts`)
 *
 * Pure Web-Standard queue lifecycle & snapshot execution engine (ZERO `node:*` imports).
 * Shared cleanly by:
 *   - `worker.prep.ts` (slim Cloudflare Preparation Worker)
 *   - `scripts/runPreparationWorker.ts` (Node.js CLI polling daemon)
 *
 * Preserves full Migration 030/031 semantics:
 *   - Atomic `claim_next_preparation_job` lease acquisition
 *   - `preparation_engine_config.active_bundle_version` synchronization
 *   - Stale-`updated_at` optimistic concurrency checks & re-queueing
 *   - Strict `locked_by` lease fencing before and during completion/failure writes
 *   - Atomic `apply_worker_profile_repair` RPC without trigger self-enqueue loops
 *   - Compressed natal + multi-frame + temporal snapshot persistence
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import {
  buildCanonicalBirthInputFromProfile,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  resolveProfileAnalyticalUpdatedAt,
  utf8JsonByteLength,
} from './chartIntelligence';
import {
  acquireCanonicalLayerAIfNeeded,
  type CanonicalLayerAAcquisitionResult,
} from './v2Engine/acquisition';
import type { LayerARawProviderRecord } from './v2Engine/types';
import {
  alignSnapshotProvenanceUpdatedAt,
  buildSnapshotArtifactsForProfile,
  CURRENT_NATAL_DOSSIER_VERSION,
  PROFILE_PREPARATION_COLUMNS,
  PROFILE_PREPARATION_COLUMNS_LEGACY,
  PROFILE_PREPARATION_COLUMNS_WITH_ANALYTICAL_TS,
  PROFILE_PREPARATION_COLUMNS_WITH_CANONICAL_ONLY,
  timestampsEqual,
  upsertSnapshotArtifactsToSupabase,
  type BackfillProfileRow,
} from '../../scripts/lib/snapshotArtifactBuilder';

export const DEFAULT_MAX_PREPARATION_ATTEMPTS = 5;

export interface ClaimedPreparationJob {
  jobId: string;
  profileId: string;
  userId: string;
  profileUpdatedAt: string;
  engineBundleVersion: string;
  attempts: number;
  maxAttempts: number;
}

export interface PreparationSnapshotByteSizes {
  totalSnapshotBytes: number;
  slicesBytes: number;
  frameSlicesBytes: number;
  temporalCoreBytes: number;
  lineageIndexBytes: number;
  temporalSnapshotBytes: number;
  natalDedupGzBytes?: number;
  natalMdFullGzBytes?: number;
  natalMdMicroBytes?: number;
  temporalDedupGzBytes?: number;
  temporalMdFullGzBytes?: number;
}

export interface ProcessJobResult {
  outcome: 'completed' | 'aborted_stale_profile' | 'aborted_lease_lost';
  repaired: boolean;
  persistedUpdatedAt: string | null;
  durationMs: number;
  bridgeStatus: string | null;
  snapshotBytes: PreparationSnapshotByteSizes | null;
  canonicalAcquisitionStatus?: CanonicalLayerAAcquisitionResult['status'] | null;
  canonicalHttpRequestsSent?: number;
}

/**
 * Exponential backoff schedule in minutes:
 *   attempt 1 -> 1m, attempt 2 -> 2m, attempt 3 -> 4m, attempt 4 -> 8m, attempt 5 -> 16m (cap 60m).
 */
export function computeRetryBackoffMinutes(attempts: number): number {
  const safeAttempt = Math.max(1, Math.floor(attempts));
  return Math.min(60, Math.pow(2, safeAttempt - 1));
}

function isMissingRpcError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42883' ||
    err.code === 'PGRST202' ||
    /could not find the function/i.test(String(err.message || '')) ||
    /function .* does not exist/i.test(String(err.message || ''))
  );
}

function isMissingTableError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    /relation .* does not exist/i.test(String(err.message || ''))
  );
}

function isMissingColumnError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42703' ||
    err.code === 'PGRST204' ||
    /column .* does not exist/i.test(String(err.message || '')) ||
    /could not find the '.*' column/i.test(String(err.message || ''))
  );
}

function normalizeTimeStrForCompare(raw: unknown): string {
  const m = String(raw ?? '').trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return String(raw ?? '').trim();
  return `${m[1].padStart(2, '0')}:${m[2].padStart(2, '0')}:${(m[3] || '00').padStart(2, '0')}`;
}

function finiteNumOrNull(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

/**
 * Syncs `public.preparation_engine_config.active_bundle_version` with the worker's
 * compiled `CHART_INTELLIGENCE_BUNDLE_VERSION` (introduced by migration 031) so DB triggers
 * enqueue jobs against the live engine bundle version instead of a stale hardcoded string.
 */
export async function syncActiveBundleVersion(
  supabase: SupabaseClient,
  bundleVersion: string = CHART_INTELLIGENCE_BUNDLE_VERSION
): Promise<boolean> {
  const { error } = await supabase.from('preparation_engine_config').upsert(
    {
      config_key: 'default',
      active_bundle_version: bundleVersion,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'config_key' }
  );

  if (error) {
    if (!isMissingTableError(error)) {
      console.warn(
        '[PreparationWorker] Non-fatal bundle version sync warning:',
        error.message
      );
    }
    return false;
  }
  return true;
}

export interface ClaimJobOutcome {
  job: ClaimedPreparationJob | null;
  transientError: boolean;
}

function mapClaimedJobRow(row: Record<string, unknown>): ClaimedPreparationJob {
  const rawAttempts = Number(row.attempts);
  // Migration 031/037 return post-increment attempts (1..max_attempts).
  // Clamp < 1 up to 1 cleanly if ever run against unpatched Migration 030.
  const attempts = Number.isFinite(rawAttempts) && rawAttempts >= 1 ? Math.floor(rawAttempts) : 1;
  const rawMax = Number(row.max_attempts);
  const maxAttempts =
    Number.isFinite(rawMax) && rawMax >= 1 ? Math.floor(rawMax) : DEFAULT_MAX_PREPARATION_ATTEMPTS;

  return {
    jobId: String(row.job_id),
    profileId: String(row.profile_id),
    userId: String(row.user_id),
    profileUpdatedAt: String(row.profile_updated_at),
    engineBundleVersion: String(row.engine_bundle_version),
    attempts,
    maxAttempts,
  };
}

export async function claimJobWithOutcome(
  supabase: SupabaseClient,
  workerId: string,
  bundleVersion: string,
  leaseSec: number
): Promise<ClaimJobOutcome> {
  const { data, error } = await supabase.rpc('claim_next_preparation_job', {
    p_worker_id: workerId,
    p_bundle_version: bundleVersion,
    p_lease_duration_sec: leaseSec,
  });

  if (error) {
    if (isMissingRpcError(error)) {
      console.warn(
        '[PreparationWorker] claim_next_preparation_job RPC not found. Ensure migrations 030 and 031 are applied.'
      );
      return { job: null, transientError: false };
    }
    console.error('[PreparationWorker] Error claiming job via RPC:', error.message);
    return { job: null, transientError: error.code !== '42501' };
  }

  const rows = Array.isArray(data) ? data : data ? [data] : [];
  if (rows.length === 0) return { job: null, transientError: false };
  return {
    job: mapClaimedJobRow(rows[0] as Record<string, unknown>),
    transientError: false,
  };
}

export async function claimJob(
  supabase: SupabaseClient,
  workerId: string,
  bundleVersion: string,
  leaseSec: number
): Promise<ClaimedPreparationJob | null> {
  const outcome = await claimJobWithOutcome(supabase, workerId, bundleVersion, leaseSec);
  return outcome.job;
}

export async function claimJobByProfile(
  supabase: SupabaseClient,
  workerId: string,
  profileId: string,
  bundleVersion: string,
  leaseSec: number
): Promise<ClaimJobOutcome> {
  const { data, error } = await supabase.rpc('claim_preparation_job_by_profile', {
    p_worker_id: workerId,
    p_profile_id: profileId,
    p_bundle_version: bundleVersion,
    p_lease_duration_sec: leaseSec,
  });

  if (error) {
    if (isMissingRpcError(error)) {
      console.warn(
        '[PreparationWorker] claim_preparation_job_by_profile RPC not found (Migration 037 pending); falling back to general queue claim.'
      );
      return claimJobWithOutcome(supabase, workerId, bundleVersion, leaseSec);
    }
    console.error('[PreparationWorker] Error claiming targeted job via RPC:', error.message);
    return { job: null, transientError: error.code !== '42501' };
  }

  const rows = Array.isArray(data) ? data : data ? [data] : [];
  if (rows.length === 0) return { job: null, transientError: false };
  return {
    job: mapClaimedJobRow(rows[0] as Record<string, unknown>),
    transientError: false,
  };
}

export async function enqueueMissingProfilePreparations(
  supabase: SupabaseClient,
  bundleVersion: string = CHART_INTELLIGENCE_BUNDLE_VERSION,
  limit = 10
): Promise<{ enqueuedCount: number; transientError: boolean }> {
  const { data, error } = await supabase.rpc('enqueue_missing_profile_preparations', {
    p_bundle_version: bundleVersion,
    p_limit: limit,
  });

  if (error) {
    if (isMissingRpcError(error)) {
      console.warn(
        '[PreparationWorker] enqueue_missing_profile_preparations RPC not found (Migration 037 pending).'
      );
      return { enqueuedCount: 0, transientError: false };
    }
    console.error('[PreparationWorker] Error enqueueing missing profile preparations:', error.message);
    return { enqueuedCount: 0, transientError: error.code !== '42501' };
  }

  let enqueuedCount = 0;
  if (typeof data === 'number') {
    enqueuedCount = data;
  } else if (Array.isArray(data) && data.length > 0) {
    const first = data[0] as Record<string, unknown> | number;
    if (typeof first === 'number') {
      enqueuedCount = first;
    } else if (first && typeof first === 'object') {
      enqueuedCount = Number(
        first.enqueued_count ?? first.enqueue_missing_profile_preparations ?? 0
      );
    }
  }
  return {
    enqueuedCount: Number.isFinite(enqueuedCount) ? Math.max(0, Math.floor(enqueuedCount)) : 0,
    transientError: false,
  };
}

export async function verifyWorkerLeaseHeld(
  supabase: SupabaseClient,
  jobId: string,
  workerId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from('profile_preparation_queue')
    .select('id, status, locked_by')
    .eq('id', jobId)
    .maybeSingle();

  if (error || !data) return false;
  const row = data as { status?: string; locked_by?: string | null };
  return row.status === 'processing' && row.locked_by === workerId;
}

export async function releaseJobForNewerProfileVersion(
  supabase: SupabaseClient,
  jobId: string,
  workerId: string,
  liveUpdatedAt: string
): Promise<void> {
  await supabase
    .from('profile_preparation_queue')
    .update({
      status: 'pending',
      profile_updated_at: liveUpdatedAt,
      attempts: 0,
      error_message: null,
      locked_at: null,
      locked_by: null,
      next_retry_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId)
    .eq('status', 'processing')
    .eq('locked_by', workerId);
}

export async function persistRepairedProfileFields(params: {
  supabase: SupabaseClient;
  profileId: string;
  expectedUpdatedAt: string | null;
  newUpdatedAt: string;
  needsChartEnrich: boolean;
  enrichedChart: unknown;
  enrichedChartTextContext: string;
  needsDossier: boolean;
  compiledDossier: Record<string, unknown> | null;
}): Promise<{ applied: boolean; persistedUpdatedAt: string | null }> {
  const { supabase } = params;

  // Prefer Migration 031 atomic repair RPC (suppresses trigger self-enqueue loop & checks optimistic lock)
  const rpcRes = await supabase.rpc('apply_worker_profile_repair', {
    p_profile_id: params.profileId,
    p_expected_updated_at: params.expectedUpdatedAt,
    p_new_updated_at: params.newUpdatedAt,
    p_chart_json: params.needsChartEnrich ? params.enrichedChart : null,
    p_chart_text_context: params.needsChartEnrich ? params.enrichedChartTextContext : null,
    p_dossier_json: params.needsDossier ? params.compiledDossier : null,
    p_dossier_version: params.needsDossier ? CURRENT_NATAL_DOSSIER_VERSION : null,
  });

  if (!rpcRes.error) {
    const rows = Array.isArray(rpcRes.data) ? rpcRes.data : rpcRes.data ? [rpcRes.data] : [];
    const first = rows[0] as { applied?: boolean; persisted_updated_at?: string | null } | undefined;
    return {
      applied: Boolean(first?.applied),
      persistedUpdatedAt: first?.persisted_updated_at ? String(first.persisted_updated_at) : null,
    };
  }

  if (!isMissingRpcError(rpcRes.error)) {
    throw new Error(`Profile repair RPC failed: ${rpcRes.error.message}`);
  }

  // Fallback for pre-031 databases: conditional UPDATE fenced by expected updated_at
  const updatePatch: Record<string, unknown> = {
    updated_at: params.newUpdatedAt,
  };
  if (params.needsChartEnrich) {
    updatePatch.chart_json = params.enrichedChart;
    updatePatch.chart_text_context = params.enrichedChartTextContext;
  }
  if (params.needsDossier && params.compiledDossier) {
    updatePatch.natal_truth_dossier_json = params.compiledDossier;
    updatePatch.natal_dossier_version = CURRENT_NATAL_DOSSIER_VERSION;
  }

  let updateQuery = supabase.from('profiles').update(updatePatch).eq('id', params.profileId);
  if (params.expectedUpdatedAt === null) {
    updateQuery = updateQuery.is('updated_at', null);
  } else {
    updateQuery = updateQuery.eq('updated_at', params.expectedUpdatedAt);
  }

  const { data: updatedRows, error: updateErr } = await updateQuery.select('updated_at');
  if (updateErr) {
    throw new Error(
      `Profile repair update failed (${updateErr.code || 'unknown'}): ${updateErr.message}`
    );
  }

  const matched = Array.isArray(updatedRows) ? updatedRows : updatedRows ? [updatedRows] : [];
  if (matched.length === 0) {
    return { applied: false, persistedUpdatedAt: null };
  }
  const returnedUpdatedAt = (matched[0] as { updated_at?: string | null }).updated_at;
  return {
    applied: true,
    persistedUpdatedAt: returnedUpdatedAt ? String(returnedUpdatedAt) : params.newUpdatedAt,
  };
}

export interface PersistWorkerCanonicalLayerAResult {
  applied: boolean;
  reason:
    | 'applied'
    | 'already_complete'
    | 'stale_profile'
    | 'lease_lost'
    | 'profile_not_found'
    | 'column_missing';
  persistedUpdatedAt: string | null;
}

/**
 * Persists acquired `canonical_layer_a_json` durably using Migration 039's
 * lease-fenced & birth-revision-fenced RPC (`persist_worker_canonical_layer_a`),
 * updating ONLY `canonical_layer_a_json` without modifying `updated_at`,
 * `analytical_updated_at`, or firing `031` enqueue triggers.
 */
export async function persistWorkerCanonicalLayerA(params: {
  supabase: SupabaseClient;
  profileId: string;
  jobId: string;
  workerId: string;
  expectedUpdatedAt: string | null;
  expectedBirthDate: string;
  expectedBirthTime: string;
  expectedLatitude: number | null;
  expectedLongitude: number | null;
  expectedTimezoneOffset: number | null;
  canonicalRecord: LayerARawProviderRecord;
}): Promise<PersistWorkerCanonicalLayerAResult> {
  const { supabase } = params;

  const rpcRes = await supabase.rpc('persist_worker_canonical_layer_a', {
    p_profile_id: params.profileId,
    p_job_id: params.jobId,
    p_worker_id: params.workerId,
    p_expected_updated_at: params.expectedUpdatedAt,
    p_expected_birth_date: params.expectedBirthDate,
    p_expected_birth_time: params.expectedBirthTime,
    p_expected_latitude: params.expectedLatitude,
    p_expected_longitude: params.expectedLongitude,
    p_expected_timezone_offset: params.expectedTimezoneOffset,
    p_canonical_layer_a_json: params.canonicalRecord,
  });

  if (!rpcRes.error) {
    const rows = Array.isArray(rpcRes.data) ? rpcRes.data : rpcRes.data ? [rpcRes.data] : [];
    const first = rows[0] as
      | { applied?: boolean; reason?: string; persisted_updated_at?: string | null }
      | undefined;
    const rawReason = String(first?.reason || (first?.applied ? 'applied' : 'stale_profile'));
    const reason: PersistWorkerCanonicalLayerAResult['reason'] =
      rawReason === 'already_complete' ||
      rawReason === 'stale_profile' ||
      rawReason === 'lease_lost' ||
      rawReason === 'profile_not_found' ||
      rawReason === 'column_missing'
        ? rawReason
        : 'applied';
    return {
      applied: Boolean(first?.applied),
      reason,
      persistedUpdatedAt: first?.persisted_updated_at ? String(first.persisted_updated_at) : null,
    };
  }

  if (isMissingColumnError(rpcRes.error)) {
    return {
      applied: false,
      reason: 'column_missing',
      persistedUpdatedAt: params.expectedUpdatedAt,
    };
  }

  if (!isMissingRpcError(rpcRes.error)) {
    throw new Error(`Canonical Layer A persistence RPC failed: ${rpcRes.error.message}`);
  }

  // Fallback for pre-039 environments: check active lease + birth/updated_at parity, then update column only
  const stillOwnsLease = await verifyWorkerLeaseHeld(supabase, params.jobId, params.workerId);
  if (!stillOwnsLease) {
    return { applied: false, reason: 'lease_lost', persistedUpdatedAt: null };
  }

  const liveRes = await supabase
    .from('profiles')
    .select(
      'updated_at, birth_date, birth_time, latitude, longitude, timezone_offset, canonical_layer_a_json'
    )
    .eq('id', params.profileId)
    .maybeSingle();

  if (liveRes.error) {
    if (isMissingColumnError(liveRes.error)) {
      return {
        applied: false,
        reason: 'column_missing',
        persistedUpdatedAt: params.expectedUpdatedAt,
      };
    }
    throw new Error(`Canonical fallback profile fetch failed: ${liveRes.error.message}`);
  }

  const live = liveRes.data as Record<string, unknown> | null;
  if (!live) {
    return { applied: false, reason: 'profile_not_found', persistedUpdatedAt: null };
  }

  const liveUpdatedAt = live.updated_at ? String(live.updated_at) : null;
  const birthMatches =
    timestampsEqual(params.expectedUpdatedAt, liveUpdatedAt) &&
    String(live.birth_date ?? '').trim() === String(params.expectedBirthDate || '').trim() &&
    normalizeTimeStrForCompare(live.birth_time) ===
      normalizeTimeStrForCompare(params.expectedBirthTime) &&
    finiteNumOrNull(live.latitude) === params.expectedLatitude &&
    finiteNumOrNull(live.longitude) === params.expectedLongitude &&
    finiteNumOrNull(live.timezone_offset) === params.expectedTimezoneOffset;

  if (!birthMatches) {
    return {
      applied: false,
      reason: 'stale_profile',
      persistedUpdatedAt: liveUpdatedAt,
    };
  }

  const existingRec = live.canonical_layer_a_json as Record<string, unknown> | null | undefined;
  if (
    existingRec &&
    typeof existingRec === 'object' &&
    existingRec.inputFingerprint === params.canonicalRecord.inputFingerprint &&
    existingRec.acquisitionStatus === 'complete' &&
    params.canonicalRecord.acquisitionStatus !== 'complete'
  ) {
    return {
      applied: true,
      reason: 'already_complete',
      persistedUpdatedAt: liveUpdatedAt,
    };
  }

  let updateQuery = supabase
    .from('profiles')
    .update({ canonical_layer_a_json: params.canonicalRecord })
    .eq('id', params.profileId);
  if (liveUpdatedAt === null) {
    updateQuery = updateQuery.is('updated_at', null);
  } else {
    updateQuery = updateQuery.eq('updated_at', liveUpdatedAt);
  }

  const { data: updatedRows, error: updateErr } = await updateQuery.select('updated_at');
  if (updateErr) {
    if (isMissingColumnError(updateErr)) {
      return {
        applied: false,
        reason: 'column_missing',
        persistedUpdatedAt: liveUpdatedAt,
      };
    }
    throw new Error(
      `Canonical Layer A fallback update failed (${updateErr.code || 'unknown'}): ${updateErr.message}`
    );
  }

  const matched = Array.isArray(updatedRows) ? updatedRows : updatedRows ? [updatedRows] : [];
  if (matched.length === 0) {
    return { applied: false, reason: 'stale_profile', persistedUpdatedAt: liveUpdatedAt };
  }

  return { applied: true, reason: 'applied', persistedUpdatedAt: liveUpdatedAt };
}

export async function processJob(
  supabase: SupabaseClient,
  job: Pick<ClaimedPreparationJob, 'jobId' | 'profileId' | 'attempts'>,
  workerId: string,
  options?: {
    todayIso?: string;
    beforePublishHook?: () => Promise<void>;
    fetchFn?: typeof fetch;
    maxAcquisitionRetries?: number;
    afterCanonicalEndpointPersistHook?: (
      endpointId: string,
      partialRecord: LayerARawProviderRecord
    ) => Promise<void>;
  }
): Promise<ProcessJobResult> {
  const startedAtMs = Date.now();
  const todayIso = options?.todayIso ?? new Date(startedAtMs).toISOString().slice(0, 10);

  // 1. Fetch authoritative profile record (with pre-038 / pre-039 column fallback)
  let hasCanonicalColumn = true;
  let { data: profileRow, error: profileErr } = await supabase
    .from('profiles')
    .select(PROFILE_PREPARATION_COLUMNS)
    .eq('id', job.profileId)
    .maybeSingle();

  if (profileErr && isMissingColumnError(profileErr)) {
    const errMsg = String(profileErr.message || '');
    const missingCanonical = /canonical_layer_a_json/i.test(errMsg);
    const missingAnalyticalTs = /analytical_updated_at/i.test(errMsg);

    if (missingAnalyticalTs && !missingCanonical) {
      const retryCanonOnly = await supabase
        .from('profiles')
        .select(PROFILE_PREPARATION_COLUMNS_WITH_CANONICAL_ONLY)
        .eq('id', job.profileId)
        .maybeSingle();
      profileRow = retryCanonOnly.data as typeof profileRow;
      profileErr = retryCanonOnly.error;
    } else if (missingCanonical && !missingAnalyticalTs) {
      hasCanonicalColumn = false;
      const retryTsOnly = await supabase
        .from('profiles')
        .select(PROFILE_PREPARATION_COLUMNS_WITH_ANALYTICAL_TS)
        .eq('id', job.profileId)
        .maybeSingle();
      profileRow = retryTsOnly.data as typeof profileRow;
      profileErr = retryTsOnly.error;
    }

    if (profileErr && isMissingColumnError(profileErr)) {
      hasCanonicalColumn = false;
      const legacyRes = await supabase
        .from('profiles')
        .select(PROFILE_PREPARATION_COLUMNS_LEGACY)
        .eq('id', job.profileId)
        .maybeSingle();
      profileRow = legacyRes.data as typeof profileRow;
      profileErr = legacyRes.error;
    }
  }

  if (profileErr || !profileRow) {
    throw new Error(
      `Profile ${job.profileId} not found or query error: ${profileErr?.message || 'unknown'}`
    );
  }

  let typedProfile: BackfillProfileRow | null = profileRow as unknown as BackfillProfileRow;
  if (!typedProfile.chart_json) {
    throw new Error(`Profile ${job.profileId} has null chart_json`);
  }

  const fetchedUpdatedAt = typedProfile.updated_at ? String(typedProfile.updated_at) : null;
  const fetchedAnalyticalUpdatedAt = resolveProfileAnalyticalUpdatedAt(typedProfile) || null;
  const expectedBirthDate = String(typedProfile.birth_date || '').trim();
  const expectedBirthTime = String(typedProfile.birth_time || '').trim();
  const expectedLatitude = finiteNumOrNull(typedProfile.latitude);
  const expectedLongitude = finiteNumOrNull(typedProfile.longitude);
  const expectedTimezoneOffset = finiteNumOrNull(typedProfile.timezone_offset);

  // 1b. Canonical astronomical Layer A acquisition, reuse & durable incremental checkpointing
  let canonicalAcquisitionStatus: CanonicalLayerAAcquisitionResult['status'] | null = null;
  let canonicalHttpRequestsSent = 0;
  let effectiveCanonicalLayerA: LayerARawProviderRecord | Record<string, unknown> | null =
    typedProfile.canonical_layer_a_json ?? null;

  const canonicalBirthResolved = buildCanonicalBirthInputFromProfile(typedProfile);
  if (hasCanonicalColumn && canonicalBirthResolved.birthInput) {
    let lastCheckpointedRef: LayerARawProviderRecord | null = null;

    const acqRes = await acquireCanonicalLayerAIfNeeded({
      birthInput: canonicalBirthResolved.birthInput,
      existingRecord: effectiveCanonicalLayerA,
      maxRetries: options?.maxAcquisitionRetries,
      fetchFn: options?.fetchFn,
      onCheckpoint: async (partialRecord, ctx) => {
        const persistRes = await persistWorkerCanonicalLayerA({
          supabase,
          profileId: job.profileId,
          jobId: job.jobId,
          workerId,
          expectedUpdatedAt: fetchedUpdatedAt,
          expectedBirthDate,
          expectedBirthTime,
          expectedLatitude,
          expectedLongitude,
          expectedTimezoneOffset,
          canonicalRecord: partialRecord,
        });

        if (persistRes.reason === 'column_missing') {
          hasCanonicalColumn = false;
          return { continueAcquisition: false, abortReason: 'column_missing' };
        }
        if (persistRes.reason === 'lease_lost') {
          return { continueAcquisition: false, abortReason: 'aborted_lease_lost' };
        }
        if (!persistRes.applied || persistRes.reason === 'stale_profile' || persistRes.reason === 'profile_not_found') {
          return { continueAcquisition: false, abortReason: 'aborted_stale_profile' };
        }

        lastCheckpointedRef = partialRecord;
        effectiveCanonicalLayerA = partialRecord;

        if (options?.afterCanonicalEndpointPersistHook) {
          await options.afterCanonicalEndpointPersistHook(ctx.endpointId, partialRecord);
        }
      },
    });

    canonicalAcquisitionStatus = acqRes.status;
    canonicalHttpRequestsSent = acqRes.actualHttpRequestsSentThisRun;

    if (acqRes.status === 'aborted' && acqRes.abortedReason !== 'column_missing') {
      if (acqRes.abortedReason === 'aborted_lease_lost') {
        return {
          outcome: 'aborted_lease_lost',
          repaired: false,
          persistedUpdatedAt: null,
          durationMs: Date.now() - startedAtMs,
          bridgeStatus: null,
          snapshotBytes: null,
          canonicalAcquisitionStatus,
          canonicalHttpRequestsSent,
        };
      }
      const { data: liveAfterAbort } = await supabase
        .from('profiles')
        .select('updated_at')
        .eq('id', job.profileId)
        .maybeSingle();
      const liveUpdatedAt =
        (liveAfterAbort as { updated_at?: string | null } | null)?.updated_at ?? null;
      await releaseJobForNewerProfileVersion(
        supabase,
        job.jobId,
        workerId,
        String(liveUpdatedAt || new Date().toISOString())
      );
      return {
        outcome: 'aborted_stale_profile',
        repaired: false,
        persistedUpdatedAt: liveUpdatedAt ? String(liveUpdatedAt) : null,
        durationMs: Date.now() - startedAtMs,
        bridgeStatus: null,
        snapshotBytes: null,
        canonicalAcquisitionStatus,
        canonicalHttpRequestsSent,
      };
    }

    if (
      (acqRes.status === 'acquired_complete' ||
        acqRes.status === 'reused_partial_and_completed' ||
        acqRes.status === 'partial_failure' ||
        acqRes.status === 'provider_failure') &&
      acqRes.layerARecord &&
      hasCanonicalColumn &&
      lastCheckpointedRef !== acqRes.layerARecord
    ) {
      const persistFinalRes = await persistWorkerCanonicalLayerA({
        supabase,
        profileId: job.profileId,
        jobId: job.jobId,
        workerId,
        expectedUpdatedAt: fetchedUpdatedAt,
        expectedBirthDate,
        expectedBirthTime,
        expectedLatitude,
        expectedLongitude,
        expectedTimezoneOffset,
        canonicalRecord: acqRes.layerARecord,
      });

      if (persistFinalRes.reason === 'column_missing') {
        hasCanonicalColumn = false;
      } else if (persistFinalRes.reason === 'lease_lost') {
        return {
          outcome: 'aborted_lease_lost',
          repaired: false,
          persistedUpdatedAt: null,
          durationMs: Date.now() - startedAtMs,
          bridgeStatus: null,
          snapshotBytes: null,
          canonicalAcquisitionStatus,
          canonicalHttpRequestsSent,
        };
      } else if (!persistFinalRes.applied) {
        await releaseJobForNewerProfileVersion(
          supabase,
          job.jobId,
          workerId,
          String(persistFinalRes.persistedUpdatedAt || new Date().toISOString())
        );
        return {
          outcome: 'aborted_stale_profile',
          repaired: false,
          persistedUpdatedAt: persistFinalRes.persistedUpdatedAt,
          durationMs: Date.now() - startedAtMs,
          bridgeStatus: null,
          snapshotBytes: null,
          canonicalAcquisitionStatus,
          canonicalHttpRequestsSent,
        };
      }
    }

    if (acqRes.status === 'partial_failure' || acqRes.status === 'provider_failure') {
      throw new Error(
        `CANONICAL_ACQUISITION_${acqRes.status.toUpperCase()}:missing=${acqRes.missingEndpoints.join(',')}`
      );
    }

    if (acqRes.layerARecord) {
      effectiveCanonicalLayerA = acqRes.layerARecord;
    }
  } else if (!canonicalBirthResolved.birthInput) {
    canonicalAcquisitionStatus = 'invalid_input';
  }

  typedProfile = {
    ...typedProfile,
    canonical_layer_a_json: effectiveCanonicalLayerA,
  };
  effectiveCanonicalLayerA = null;

  // 2. Build snapshot artifacts using pure Web-Standard side-effect-free pipeline
  let artifacts = await buildSnapshotArtifactsForProfile(typedProfile, todayIso);
  typedProfile = null;
  const willRepair = artifacts.needsChartEnrich || artifacts.needsDossier;

  if (options?.beforePublishHook) {
    await options.beforePublishHook();
  }

  // 3. Re-query live DB `profiles.updated_at` to reject concurrent profile edits before mutating anything
  const { data: liveProfileRow, error: liveProfileErr } = await supabase
    .from('profiles')
    .select('updated_at')
    .eq('id', job.profileId)
    .maybeSingle();

  if (liveProfileErr || !liveProfileRow) {
    throw new Error(
      `Profile ${job.profileId} disappeared during calculation: ${liveProfileErr?.message || 'deleted'}`
    );
  }

  const liveUpdatedAt = (liveProfileRow as { updated_at?: string | null }).updated_at ?? null;
  if (!timestampsEqual(fetchedUpdatedAt, liveUpdatedAt)) {
    console.warn(
      `[PreparationWorker] Stale profile detected for ${job.profileId} (fetched=${fetchedUpdatedAt}, live=${liveUpdatedAt}); aborting without overwrite.`
    );
    await releaseJobForNewerProfileVersion(
      supabase,
      job.jobId,
      workerId,
      String(liveUpdatedAt || new Date().toISOString())
    );
    return {
      outcome: 'aborted_stale_profile',
      repaired: false,
      persistedUpdatedAt: liveUpdatedAt ? String(liveUpdatedAt) : null,
      durationMs: Date.now() - startedAtMs,
      bridgeStatus: null,
      snapshotBytes: null,
    };
  }

  // 4. Verify lease is still held by this worker before publishing
  const stillOwnsLease = await verifyWorkerLeaseHeld(supabase, job.jobId, workerId);
  if (!stillOwnsLease) {
    console.warn(
      `[PreparationWorker] Lease lost for job ${job.jobId} (worker=${workerId}); aborting publish.`
    );
    return {
      outcome: 'aborted_lease_lost',
      repaired: false,
      persistedUpdatedAt: null,
      durationMs: Date.now() - startedAtMs,
      bridgeStatus: null,
      snapshotBytes: null,
    };
  }

  // 5. Persist repaired chart / dossier fields atomically so DB `profiles.updated_at` & trigger-synced
  //    `analytical_updated_at` match snapshot provenance
  let finalAnalyticalUpdatedAt =
    fetchedAnalyticalUpdatedAt ?? fetchedUpdatedAt ?? artifacts.effectiveUpdatedAt;
  if (willRepair) {
    const repairOutcome = await persistRepairedProfileFields({
      supabase,
      profileId: job.profileId,
      expectedUpdatedAt: fetchedUpdatedAt,
      newUpdatedAt: artifacts.effectiveUpdatedAt,
      needsChartEnrich: artifacts.needsChartEnrich,
      enrichedChart: artifacts.enrichedChart,
      enrichedChartTextContext: artifacts.enrichedChartTextContext,
      needsDossier: artifacts.needsDossier,
      compiledDossier: artifacts.compiledDossier,
    });

    if (!repairOutcome.applied) {
      console.warn(
        `[PreparationWorker] Concurrent edit blocked repair write for ${job.profileId}; aborting snapshot upsert.`
      );
      if (repairOutcome.persistedUpdatedAt) {
        await releaseJobForNewerProfileVersion(
          supabase,
          job.jobId,
          workerId,
          repairOutcome.persistedUpdatedAt
        );
      }
      return {
        outcome: 'aborted_stale_profile',
        repaired: false,
        persistedUpdatedAt: repairOutcome.persistedUpdatedAt,
        durationMs: Date.now() - startedAtMs,
        bridgeStatus: null,
        snapshotBytes: null,
      };
    }

    finalAnalyticalUpdatedAt = repairOutcome.persistedUpdatedAt || artifacts.effectiveUpdatedAt;
  }

  alignSnapshotProvenanceUpdatedAt(artifacts, finalAnalyticalUpdatedAt);

  const bridgeStatus = String(artifacts.snapshotPayload.bridge_status || '');
  const snapshotBytes: PreparationSnapshotByteSizes = {
    totalSnapshotBytes: utf8JsonByteLength(artifacts.snapshotPayload),
    slicesBytes: utf8JsonByteLength(artifacts.snapshotPayload.slices_json),
    frameSlicesBytes: utf8JsonByteLength(artifacts.snapshotPayload.frame_slices_json),
    temporalCoreBytes: utf8JsonByteLength(artifacts.snapshotPayload.natal_temporal_core_json),
    lineageIndexBytes: utf8JsonByteLength(artifacts.snapshotPayload.lineage_index_json),
    temporalSnapshotBytes: utf8JsonByteLength(artifacts.temporalSnapshotPayload),
    ...(artifacts.snapshotPayload.natal_dedup_gz
      ? { natalDedupGzBytes: utf8JsonByteLength(artifacts.snapshotPayload.natal_dedup_gz) }
      : {}),
    ...(artifacts.snapshotPayload.natal_md_full_gz
      ? { natalMdFullGzBytes: utf8JsonByteLength(artifacts.snapshotPayload.natal_md_full_gz) }
      : {}),
    ...(artifacts.snapshotPayload.natal_md_micro
      ? { natalMdMicroBytes: utf8JsonByteLength(artifacts.snapshotPayload.natal_md_micro) }
      : {}),
    ...(artifacts.temporalSnapshotPayload.temporal_dedup_gz
      ? { temporalDedupGzBytes: utf8JsonByteLength(artifacts.temporalSnapshotPayload.temporal_dedup_gz) }
      : {}),
    ...(artifacts.temporalSnapshotPayload.temporal_md_full_gz
      ? { temporalMdFullGzBytes: utf8JsonByteLength(artifacts.temporalSnapshotPayload.temporal_md_full_gz) }
      : {}),
  };

  // 6. Persist compressed natal & temporal snapshot rows
  await upsertSnapshotArtifactsToSupabase(supabase, artifacts, '[PreparationWorker]');

  // 7. Mark queue job as completed with strict lease fencing
  const { data: completedRows, error: completeErr } = await supabase
    .from('profile_preparation_queue')
    .update({
      status: 'completed',
      profile_updated_at: finalAnalyticalUpdatedAt,
      error_message: null,
      locked_at: null,
      locked_by: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', job.jobId)
    .eq('status', 'processing')
    .eq('locked_by', workerId)
    .select('id');

  if (completeErr) {
    throw new Error(`Failed marking job ${job.jobId} completed: ${completeErr.message}`);
  }

  const completedMatched = Array.isArray(completedRows)
    ? completedRows.length > 0
    : Boolean(completedRows);

  if (!completedMatched) {
    console.warn(
      `[PreparationWorker] Job ${job.jobId} lease changed before completion update (worker=${workerId}).`
    );
    return {
      outcome: 'aborted_lease_lost',
      repaired: willRepair,
      persistedUpdatedAt: finalAnalyticalUpdatedAt,
      durationMs: Date.now() - startedAtMs,
      bridgeStatus,
      snapshotBytes,
    };
  }

  return {
    outcome: 'completed',
    repaired: willRepair,
    persistedUpdatedAt: finalAnalyticalUpdatedAt,
    durationMs: Date.now() - startedAtMs,
    bridgeStatus,
    snapshotBytes,
    canonicalAcquisitionStatus,
    canonicalHttpRequestsSent,
  };
}

export async function markJobFailed(
  supabase: SupabaseClient,
  jobId: string,
  workerId: string,
  attempts: number,
  err: unknown,
  options?: { maxAttempts?: number; nowMs?: number }
): Promise<{ updated: boolean; status: 'pending' | 'failed'; nextRetryAt: string }> {
  const msg = err instanceof Error ? err.message : String(err);
  const maxAttempts = options?.maxAttempts ?? DEFAULT_MAX_PREPARATION_ATTEMPTS;
  const nowMs = options?.nowMs ?? Date.now();
  const isTerminal = attempts >= maxAttempts;
  const nextStatus: 'pending' | 'failed' = isTerminal ? 'failed' : 'pending';
  const nextRetryMinutes = computeRetryBackoffMinutes(attempts);
  const nextRetryAt = new Date(nowMs + nextRetryMinutes * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from('profile_preparation_queue')
    .update({
      status: nextStatus,
      error_message: msg.slice(0, 500),
      locked_at: null,
      locked_by: null,
      next_retry_at: nextRetryAt,
      updated_at: new Date(nowMs).toISOString(),
    })
    .eq('id', jobId)
    .eq('status', 'processing')
    .eq('locked_by', workerId)
    .select('id');

  if (error) {
    console.error('[PreparationWorker] Failed updating error state for job:', error.message);
    return { updated: false, status: nextStatus, nextRetryAt };
  }

  const updated = Array.isArray(data) ? data.length > 0 : Boolean(data);
  return { updated, status: nextStatus, nextRetryAt };
}

export type QueueSignalDisposition =
  | 'completed'
  | 'already_fresh_or_claimed'
  | 'stale_profile_rescheduled'
  | 'lease_lost'
  | 'failed_retryable'
  | 'failed_terminal'
  | 'transient_claim_error';

export interface QueueSignalOutcome {
  action: 'ack' | 'retry';
  delaySeconds?: number;
  disposition: QueueSignalDisposition;
  jobId?: string;
  profileId?: string;
  processResult?: ProcessJobResult;
  nextRetryAt?: string;
}

export async function handlePreparationQueueSignal(
  supabase: SupabaseClient,
  params: {
    workerId: string;
    profileId?: string;
    bundleVersion?: string;
    leaseSec?: number;
    msgAttempts?: number;
    maxQueueRetries?: number;
    todayIso?: string;
    nowMs?: number;
    beforePublishHook?: () => Promise<void>;
    fetchFn?: typeof fetch;
    maxAcquisitionRetries?: number;
    afterCanonicalEndpointPersistHook?: (
      endpointId: string,
      partialRecord: LayerARawProviderRecord
    ) => Promise<void>;
  }
): Promise<QueueSignalOutcome> {
  const activeBundleVersion = CHART_INTELLIGENCE_BUNDLE_VERSION;
  const requestedBundleVersion = String(params.bundleVersion || '').trim();
  if (requestedBundleVersion && requestedBundleVersion !== activeBundleVersion) {
    return { action: 'ack', disposition: 'already_fresh_or_claimed' };
  }

  const leaseSec = params.leaseSec ?? 300;
  const profileId = String(params.profileId || '').trim();
  const claimOutcome = profileId
    ? await claimJobByProfile(supabase, params.workerId, profileId, activeBundleVersion, leaseSec)
    : await claimJobWithOutcome(supabase, params.workerId, activeBundleVersion, leaseSec);

  if (claimOutcome.transientError) {
    return { action: 'retry', delaySeconds: 30, disposition: 'transient_claim_error' };
  }

  const claimed = claimOutcome.job;
  if (!claimed) {
    return { action: 'ack', disposition: 'already_fresh_or_claimed', profileId: profileId || undefined };
  }

  const msgAttempts = params.msgAttempts ?? 1;
  const maxQueueRetries = params.maxQueueRetries ?? DEFAULT_MAX_PREPARATION_ATTEMPTS;

  try {
    const result = await processJob(supabase, claimed, params.workerId, {
      todayIso: params.todayIso,
      beforePublishHook: params.beforePublishHook,
      fetchFn: params.fetchFn,
      maxAcquisitionRetries: params.maxAcquisitionRetries,
      afterCanonicalEndpointPersistHook: params.afterCanonicalEndpointPersistHook,
    });

    console.info('[PrepWorker] Queue job finished', {
      jobId: claimed.jobId,
      profileId: claimed.profileId,
      workerId: params.workerId,
      attempts: claimed.attempts,
      outcome: result.outcome,
      repaired: result.repaired,
      durationMs: result.durationMs,
      bridgeStatus: result.bridgeStatus,
      snapshotBytes: result.snapshotBytes,
      canonicalAcquisitionStatus: result.canonicalAcquisitionStatus ?? null,
      canonicalHttpRequestsSent: result.canonicalHttpRequestsSent ?? 0,
    });

    if (result.outcome === 'aborted_stale_profile') {
      if (msgAttempts < maxQueueRetries) {
        return {
          action: 'retry',
          delaySeconds: 2,
          disposition: 'stale_profile_rescheduled',
          jobId: claimed.jobId,
          profileId: claimed.profileId,
          processResult: result,
        };
      }
      return {
        action: 'ack',
        disposition: 'stale_profile_rescheduled',
        jobId: claimed.jobId,
        profileId: claimed.profileId,
        processResult: result,
      };
    }

    if (result.outcome === 'aborted_lease_lost') {
      return {
        action: 'ack',
        disposition: 'lease_lost',
        jobId: claimed.jobId,
        profileId: claimed.profileId,
        processResult: result,
      };
    }

    return {
      action: 'ack',
      disposition: 'completed',
      jobId: claimed.jobId,
      profileId: claimed.profileId,
      processResult: result,
    };
  } catch (err) {
    const failRes = await markJobFailed(
      supabase,
      claimed.jobId,
      params.workerId,
      claimed.attempts,
      err,
      { maxAttempts: claimed.maxAttempts, nowMs: params.nowMs }
    );

    console.error('[PrepWorker] Queue job failed', {
      jobId: claimed.jobId,
      profileId: claimed.profileId,
      workerId: params.workerId,
      attempts: claimed.attempts,
      nextStatus: failRes.status,
      leaseUpdated: failRes.updated,
      error: err instanceof Error ? err.message : String(err),
    });

    if (!failRes.updated) {
      return {
        action: 'ack',
        disposition: 'lease_lost',
        jobId: claimed.jobId,
        profileId: claimed.profileId,
      };
    }

    if (failRes.status === 'failed') {
      return {
        action: 'ack',
        disposition: 'failed_terminal',
        jobId: claimed.jobId,
        profileId: claimed.profileId,
        nextRetryAt: failRes.nextRetryAt,
      };
    }

    // DB row stays 'pending' with next_retry_at backoff.
    // If CF queue message attempts reached maxQueueRetries, ack cleanly so Cron resumes it
    // after next_retry_at without stranding the message in DLQ.
    if (msgAttempts >= maxQueueRetries) {
      return {
        action: 'ack',
        disposition: 'failed_retryable',
        jobId: claimed.jobId,
        profileId: claimed.profileId,
        nextRetryAt: failRes.nextRetryAt,
      };
    }

    const delaySeconds = Math.max(60, computeRetryBackoffMinutes(claimed.attempts) * 60 + 2);
    return {
      action: 'retry',
      delaySeconds,
      disposition: 'failed_retryable',
      jobId: claimed.jobId,
      profileId: claimed.profileId,
      nextRetryAt: failRes.nextRetryAt,
    };
  }
}

export interface CronRecoverySweepResult {
  enqueuedMissingCount: number;
  claimedCount: number;
  completedCount: number;
  abortedStaleCount: number;
  abortedLeaseCount: number;
  failedCount: number;
  stoppedByBudget: boolean;
}

export async function runBoundedCronRecoverySweep(
  supabase: SupabaseClient,
  params: {
    workerId: string;
    bundleVersion?: string;
    leaseSec?: number;
    catchupLimit?: number;
    maxJobsPerTick?: number;
    maxWallMs?: number;
    todayIso?: string;
    nowMs?: number;
  }
): Promise<CronRecoverySweepResult> {
  const startedAtMs = Date.now();
  const bundleVersion = params.bundleVersion || CHART_INTELLIGENCE_BUNDLE_VERSION;
  const leaseSec = params.leaseSec ?? 300;
  const catchupLimit = Math.max(1, Math.min(100, params.catchupLimit ?? 10));
  const maxJobsPerTick = Math.max(1, Math.min(10, params.maxJobsPerTick ?? 3));
  const maxWallMs = Math.max(1_000, params.maxWallMs ?? 20_000);

  const catchup = await enqueueMissingProfilePreparations(supabase, bundleVersion, catchupLimit);

  let claimedCount = 0;
  let completedCount = 0;
  let abortedStaleCount = 0;
  let abortedLeaseCount = 0;
  let failedCount = 0;
  let stoppedByBudget = false;

  for (let i = 0; i < maxJobsPerTick; i += 1) {
    if (i > 0 && Date.now() - startedAtMs >= maxWallMs) {
      stoppedByBudget = true;
      break;
    }

    const claimed = await claimJob(supabase, params.workerId, bundleVersion, leaseSec);
    if (!claimed) {
      break;
    }
    claimedCount += 1;

    try {
      const res = await processJob(supabase, claimed, params.workerId, {
        todayIso: params.todayIso,
      });
      if (res.outcome === 'completed') {
        completedCount += 1;
      } else if (res.outcome === 'aborted_stale_profile') {
        abortedStaleCount += 1;
      } else if (res.outcome === 'aborted_lease_lost') {
        abortedLeaseCount += 1;
      }
    } catch (err) {
      failedCount += 1;
      await markJobFailed(
        supabase,
        claimed.jobId,
        params.workerId,
        claimed.attempts,
        err,
        { maxAttempts: claimed.maxAttempts, nowMs: params.nowMs }
      );
    }
  }

  return {
    enqueuedMissingCount: catchup.enqueuedCount,
    claimedCount,
    completedCount,
    abortedStaleCount,
    abortedLeaseCount,
    failedCount,
    stoppedByBudget,
  };
}

