/**
 * Autonomous Analytical Preparation Worker CLI (`scripts/runPreparationWorker.ts`)
 *
 * Thin Node.js polling daemon wrapper over the shared runtime-agnostic
 * `server/services/preparationJobProcessor.ts` module.
 *
 * Usage:
 *   npx tsx scripts/runPreparationWorker.ts [--pollIntervalMs=5000] [--workerId=worker-1] [--leaseSec=300]
 */

import { createSupabaseAdminClient } from '../server/lib/supabaseAdmin';
import { CHART_INTELLIGENCE_BUNDLE_VERSION } from '../server/services/chartIntelligence';
import {
  claimJob,
  computeRetryBackoffMinutes,
  DEFAULT_MAX_PREPARATION_ATTEMPTS,
  markJobFailed,
  processJob,
  syncActiveBundleVersion,
  type ClaimedPreparationJob,
  type PreparationSnapshotByteSizes,
  type ProcessJobResult,
} from '../server/services/preparationJobProcessor';
import { isExecutedDirectly, loadOptionalEnvFiles } from './lib/cliEnv';

export {
  claimJob,
  computeRetryBackoffMinutes,
  DEFAULT_MAX_PREPARATION_ATTEMPTS,
  markJobFailed,
  processJob,
  syncActiveBundleVersion,
  type ClaimedPreparationJob,
  type PreparationSnapshotByteSizes,
  type ProcessJobResult,
};

export interface WorkerOptions {
  pollIntervalMs: number;
  workerId: string;
  leaseDurationSec: number;
}

export function parseCliArgs(argv: string[]): WorkerOptions {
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

async function main() {
  loadOptionalEnvFiles();
  const options = parseCliArgs(process.argv.slice(2));

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      '[PreparationWorker] Missing SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.'
    );
    process.exit(1);
  }

  const supabase = createSupabaseAdminClient(supabaseUrl, serviceRoleKey);
  await syncActiveBundleVersion(supabase, CHART_INTELLIGENCE_BUNDLE_VERSION);

  console.log(
    `[PreparationWorker] Starting autonomous preparation worker [id: ${options.workerId}]`
  );
  console.log(
    `[PreparationWorker] Bundle: ${CHART_INTELLIGENCE_BUNDLE_VERSION} | Poll: ${options.pollIntervalMs} ms | Lease: ${options.leaseDurationSec} s`
  );

  let shuttingDown = false;
  const handleShutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(
      '[PreparationWorker] Graceful shutdown requested... finishing current job and exiting.'
    );
  };

  process.on('SIGINT', handleShutdown);
  process.on('SIGTERM', handleShutdown);

  while (!shuttingDown) {
    try {
      const job = await claimJob(
        supabase,
        options.workerId,
        CHART_INTELLIGENCE_BUNDLE_VERSION,
        options.leaseDurationSec
      );
      if (!job) {
        await new Promise((r) => setTimeout(r, options.pollIntervalMs));
        continue;
      }

      console.log(
        `[PreparationWorker] Claimed job ${job.jobId} for profile ${job.profileId} (attempt ${job.attempts}/${job.maxAttempts})`
      );

      try {
        const result = await processJob(supabase, job, options.workerId);
        console.log(
          `[PreparationWorker] Job ${job.jobId} finished (${result.outcome}, repaired=${result.repaired}, bridge=${result.bridgeStatus ?? 'n/a'}, bytes=${result.snapshotBytes?.totalSnapshotBytes ?? 0}) in ${result.durationMs} ms`
        );
      } catch (jobErr) {
        console.error(
          `[PreparationWorker] Failed processing job ${job.jobId} for profile ${job.profileId}:`,
          jobErr instanceof Error ? jobErr.message : jobErr
        );
        const failRes = await markJobFailed(
          supabase,
          job.jobId,
          options.workerId,
          job.attempts,
          jobErr,
          { maxAttempts: job.maxAttempts }
        );
        if (!failRes.updated) {
          console.warn(
            `[PreparationWorker] Skipped failure write for job ${job.jobId}: lease no longer held by ${options.workerId}.`
          );
        }
      }
    } catch (pollErr) {
      console.error(
        '[PreparationWorker] Polling error:',
        pollErr instanceof Error ? pollErr.message : pollErr
      );
      await new Promise((r) => setTimeout(r, Math.max(3000, options.pollIntervalMs)));
    }
  }

  console.log('[PreparationWorker] Worker successfully stopped.');
}

if (isExecutedDirectly(import.meta.url, process.argv)) {
  main().catch((err) => {
    console.error('[PreparationWorker] Fatal startup error:', err);
    process.exit(1);
  });
}
