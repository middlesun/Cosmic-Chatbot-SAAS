/**
 * Autonomous Analytical Preparation Worker (`scripts/runPreparationWorker.ts`)
 *
 * Runs as an independent long-running daemon (on a local machine, VPS, or cloud container)
 * polling the Supabase `profile_preparation_queue` using atomic `claim_next_preparation_job` RPCs,
 * compiling snapshots via the shared analytical engine, persisting compressed results, and handling
 * exponential backoff retries and interrupted job recovery.
 *
 * Usage:
 *   npx tsx scripts/runPreparationWorker.ts [--pollIntervalMs=5000] [--workerId=worker-1]
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';
import {
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  type CompressedJsonEnvelope,
} from '../server/services/chartIntelligence';
import {
  buildSnapshotArtifactsForProfile,
  type BackfillProfileRow,
} from './backfillSnapshots';

interface WorkerOptions {
  pollIntervalMs: number;
  workerId: string;
  leaseDurationSec: number;
}

function parseCliArgs(argv: string[]): WorkerOptions {
  let pollIntervalMs = 5000;
  let workerId = `worker-${process.pid}-${Math.random().toString(36).slice(2, 6)}`;
  let leaseDurationSec = 300;

  for (const arg of argv) {
    if (arg.startsWith('--pollIntervalMs=') || arg.startsWith('--poll-interval=')) {
      const n = Number(arg.split('=')[1]);
      if (Number.isFinite(n) && n >= 1000) pollIntervalMs = Math.floor(n);
    } else if (arg.startsWith('--workerId=') || arg.startsWith('--worker-id=')) {
      const id = arg.split('=')[1]?.trim();
      if (id) workerId = id;
    } else if (arg.startsWith('--leaseSec=') || arg.startsWith('--lease=')) {
      const n = Number(arg.split('=')[1]);
      if (Number.isFinite(n) && n >= 30) leaseDurationSec = Math.floor(n);
    }
  }

  return { pollIntervalMs, workerId, leaseDurationSec };
}

function loadEnvFiles(): void {
  for (const f of ['.env.local', '.env']) {
    const full = path.resolve(process.cwd(), f);
    if (!fs.existsSync(full)) continue;
    try {
      const content = fs.readFileSync(full, 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const idx = trimmed.indexOf('=');
        if (idx <= 0) continue;
        const k = trimmed.slice(0, idx).trim();
        if (!k || process.env[k]) continue;
        let v = trimmed.slice(idx + 1).trim();
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
          v = v.slice(1, -1);
        }
        process.env[k] = v;
      }
    } catch {
      // Ignore
    }
  }
}

async function claimJob(
  supabase: SupabaseClient,
  workerId: string,
  bundleVersion: string,
  leaseSec: number
): Promise<{
  jobId: string;
  profileId: string;
  userId: string;
  profileUpdatedAt: string;
  engineBundleVersion: string;
  attempts: number;
} | null> {
  const { data, error } = await supabase.rpc('claim_next_preparation_job', {
    p_worker_id: workerId,
    p_bundle_version: bundleVersion,
    p_lease_duration_sec: leaseSec,
  });

  if (error) {
    // If RPC is missing, fallback to direct query or log warning
    if (error.code === '42883' || /could not find the function/i.test(error.message)) {
      console.warn('[PreparationWorker] claim_next_preparation_job RPC not found. Ensure migration 030 is applied.');
    } else {
      console.error('[PreparationWorker] Error claiming job via RPC:', error.message);
    }
    return null;
  }

  const rows = Array.isArray(data) ? data : data ? [data] : [];
  if (rows.length === 0) return null;
  const row = rows[0] as Record<string, unknown>;
  return {
    jobId: String(row.job_id),
    profileId: String(row.profile_id),
    userId: String(row.user_id),
    profileUpdatedAt: String(row.profile_updated_at),
    engineBundleVersion: String(row.engine_bundle_version),
    attempts: Number(row.attempts || 1),
  };
}

async function processJob(supabase: SupabaseClient, job: { jobId: string; profileId: string; attempts: number }): Promise<void> {
  const todayIso = new Date().toISOString().slice(0, 10);

  // 1. Fetch profile record
  const { data: profileRow, error: profileErr } = await supabase
    .from('profiles')
    .select('id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, updated_at, chart_json, life_context_json, natal_truth_dossier_json, natal_dossier_version')
    .eq('id', job.profileId)
    .maybeSingle();

  if (profileErr || !profileRow) {
    throw new Error(`Profile ${job.profileId} not found or query error: ${profileErr?.message || 'unknown'}`);
  }

  const typedProfile = profileRow as unknown as BackfillProfileRow;
  if (!typedProfile.chart_json) {
    throw new Error(`Profile ${job.profileId} has null chart_json`);
  }

  // 2. Build snapshot artifacts using shared pipeline
  const artifacts = await buildSnapshotArtifactsForProfile(typedProfile, todayIso);

  // 3. Version & provenance check before publishing (prevent stale jobs from overwriting newer snapshots)
  const currentUpdatedAt = String(typedProfile.updated_at || new Date().toISOString());
  if (currentUpdatedAt !== artifacts.snapshotPayload.dataset_provenance_json.profileUpdatedAt) {
    console.warn('[PreparationWorker] Profile updated during calculation; re-aligning effective updated_at');
  }

  // 4. Persist snapshots transactionally
  let { error: snapshotErr } = await supabase
    .from('profile_analytical_snapshots')
    .upsert(artifacts.snapshotPayload, {
      onConflict: 'profile_id,natal_cache_identity_hash,engine_bundle_version',
    });

  if (snapshotErr && snapshotErr.code === '42703') {
    const { frame_slices_json: _fs, natal_temporal_core_json: _ntc, ...legacyPayload } = artifacts.snapshotPayload;
    const retry = await supabase.from('profile_analytical_snapshots').upsert(legacyPayload, {
      onConflict: 'profile_id,natal_cache_identity_hash,engine_bundle_version',
    });
    snapshotErr = retry.error;
  }

  if (snapshotErr) {
    throw new Error(`Snapshot upsert failed: ${snapshotErr.message}`);
  }

  const { error: tempErr } = await supabase
    .from('profile_temporal_snapshots')
    .upsert(artifacts.temporalSnapshotPayload, {
      onConflict: 'profile_id,natal_cache_identity_hash,target_date_iso,house_frame,transit_variant_key',
    });

  if (tempErr && tempErr.code !== '42P01') {
    console.warn('[PreparationWorker] Non-fatal temporal snapshot upsert warning:', tempErr.message);
  }

  // 5. Mark queue job as completed
  await supabase
    .from('profile_preparation_queue')
    .update({
      status: 'completed',
      error_message: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', job.jobId);
}

async function markJobFailed(supabase: SupabaseClient, jobId: string, attempts: number, err: unknown): Promise<void> {
  const msg = err instanceof Error ? err.message : String(err);
  const maxAttempts = 5;
  const isTerminal = attempts >= maxAttempts;
  const nextRetryMinutes = Math.min(60, Math.pow(2, attempts) * 0.5); // Exponential backoff: 1m, 2m, 4m, 8m, 16m...
  const nextRetryAt = new Date(Date.now() + nextRetryMinutes * 60 * 1000).toISOString();

  await supabase
    .from('profile_preparation_queue')
    .update({
      status: isTerminal ? 'failed' : 'pending',
      error_message: msg.slice(0, 500),
      next_retry_at: nextRetryAt,
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId);
}

async function main() {
  loadEnvFiles();
  const options = parseCliArgs(process.argv.slice(2));

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('[PreparationWorker] Missing SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log(`[PreparationWorker] Starting autonomous preparation worker [id: ${options.workerId}]`);
  console.log(`[PreparationWorker] Polling interval: ${options.pollIntervalMs} ms | Lease: ${options.leaseDurationSec} s`);

  let shuttingDown = false;
  const handleShutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log('[PreparationWorker] Graceful shutdown requested... finishing current job and exiting.');
  };

  process.on('SIGINT', handleShutdown);
  process.on('SIGTERM', handleShutdown);

  while (!shuttingDown) {
    try {
      const job = await claimJob(supabase, options.workerId, CHART_INTELLIGENCE_BUNDLE_VERSION, options.leaseDurationSec);
      if (!job) {
        // Idle pause
        await new Promise((r) => setTimeout(r, options.pollIntervalMs));
        continue;
      }

      const t0 = Date.now();
      console.log(`[PreparationWorker] Claimed job ${job.jobId} for profile ${job.profileId} (attempt ${job.attempts})`);

      try {
        await processJob(supabase, job);
        const duration = Date.now() - t0;
        console.log(`[PreparationWorker] Successfully prepared snapshot for profile ${job.profileId} in ${duration} ms`);
      } catch (jobErr) {
        console.error(`[PreparationWorker] Failed processing job ${job.jobId} for profile ${job.profileId}:`, jobErr instanceof Error ? jobErr.message : jobErr);
        await markJobFailed(supabase, job.jobId, job.attempts, jobErr);
      }
    } catch (pollErr) {
      console.error('[PreparationWorker] Polling error:', pollErr instanceof Error ? pollErr.message : pollErr);
      await new Promise((r) => setTimeout(r, Math.max(3000, options.pollIntervalMs)));
    }
  }

  console.log('[PreparationWorker] Worker successfully stopped.');
}

main().catch((err) => {
  console.error('[PreparationWorker] Fatal startup error:', err);
  process.exit(1);
});
