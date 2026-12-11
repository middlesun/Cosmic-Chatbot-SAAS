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
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  utf8JsonByteLength,
} from './chartIntelligence';
import {
  alignSnapshotProvenanceUpdatedAt,
  buildSnapshotArtifactsForProfile,
  CURRENT_NATAL_DOSSIER_VERSION,
  PROFILE_PREPARATION_COLUMNS,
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
}

export interface ProcessJobResult {
  outcome: 'completed' | 'aborted_stale_profile' | 'aborted_lease_lost';
  repaired: boolean;
  persistedUpdatedAt: string | null;
  durationMs: number;
  bridgeStatus: string | null;
  snapshotBytes: PreparationSnapshotByteSizes | null;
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

export async function claimJob(
  supabase: SupabaseClient,
  workerId: string,
  bundleVersion: string,
  leaseSec: number
): Promise<ClaimedPreparationJob | null> {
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
    } else {
      console.error('[PreparationWorker] Error claiming job via RPC:', error.message);
    }
    return null;
  }

  const rows = Array.isArray(data) ? data : data ? [data] : [];
  if (rows.length === 0) return null;
  const row = rows[0] as Record<string, unknown>;
  const rawAttempts = Number(row.attempts);
  // Migration 031 returns post-increment attempts (1..max_attempts).
  // If running temporarily against unpatched Migration 030 (which returned 0 on attempt 1),
  // clamp < 1 up to 1 cleanly without shifting valid >= 1 counts.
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

export async function processJob(
  supabase: SupabaseClient,
  job: Pick<ClaimedPreparationJob, 'jobId' | 'profileId' | 'attempts'>,
  workerId: string,
  options?: { todayIso?: string; beforePublishHook?: () => Promise<void> }
): Promise<ProcessJobResult> {
  const startedAtMs = Date.now();
  const todayIso = options?.todayIso ?? new Date(startedAtMs).toISOString().slice(0, 10);

  // 1. Fetch authoritative profile record
  const { data: profileRow, error: profileErr } = await supabase
    .from('profiles')
    .select(PROFILE_PREPARATION_COLUMNS)
    .eq('id', job.profileId)
    .maybeSingle();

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

  // 5. Persist repaired chart / dossier fields atomically so DB `profiles.updated_at` matches provenance
  let finalProfileUpdatedAt = fetchedUpdatedAt ?? artifacts.effectiveUpdatedAt;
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

    finalProfileUpdatedAt = repairOutcome.persistedUpdatedAt || artifacts.effectiveUpdatedAt;
  }

  alignSnapshotProvenanceUpdatedAt(artifacts, finalProfileUpdatedAt);

  const bridgeStatus = String(artifacts.snapshotPayload.bridge_status || '');
  const snapshotBytes: PreparationSnapshotByteSizes = {
    totalSnapshotBytes: utf8JsonByteLength(artifacts.snapshotPayload),
    slicesBytes: utf8JsonByteLength(artifacts.snapshotPayload.slices_json),
    frameSlicesBytes: utf8JsonByteLength(artifacts.snapshotPayload.frame_slices_json),
    temporalCoreBytes: utf8JsonByteLength(artifacts.snapshotPayload.natal_temporal_core_json),
    lineageIndexBytes: utf8JsonByteLength(artifacts.snapshotPayload.lineage_index_json),
    temporalSnapshotBytes: utf8JsonByteLength(artifacts.temporalSnapshotPayload),
  };

  // 6. Persist compressed natal & temporal snapshot rows
  await upsertSnapshotArtifactsToSupabase(supabase, artifacts, '[PreparationWorker]');

  // 7. Mark queue job as completed with strict lease fencing
  const { data: completedRows, error: completeErr } = await supabase
    .from('profile_preparation_queue')
    .update({
      status: 'completed',
      profile_updated_at: finalProfileUpdatedAt,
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
      persistedUpdatedAt: finalProfileUpdatedAt,
      durationMs: Date.now() - startedAtMs,
      bridgeStatus,
      snapshotBytes,
    };
  }

  return {
    outcome: 'completed',
    repaired: willRepair,
    persistedUpdatedAt: finalProfileUpdatedAt,
    durationMs: Date.now() - startedAtMs,
    bridgeStatus,
    snapshotBytes,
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
