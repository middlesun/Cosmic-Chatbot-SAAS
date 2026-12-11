/**
 * Slim Cloudflare Preparation Worker (`worker.prep.ts`)
 *
 * Dedicated analytical preparation Worker (`cosmiccouncil-prep`, Workers Paid 30s CPU / 128 MB).
 * Deliberately excludes Express, consultation API routes, PDFKit, OpenRouter LLM clients,
 * and Sanity CMS code to minimize cold-start V8 isolate memory and bundle size.
 *
 * Runtime purity: ZERO `node:*` built-in imports.
 * LifecycleHandlers:
 *   - `fetch`: Minimal `/health` probe (`404` otherwise)
 *   - `queue`: Skeleton Queue consumer handler wired to `preparationJobProcessor.ts` (activated in I2-2)
 *   - `scheduled`: Skeleton Cron handler wired to `preparationJobProcessor.ts` (activated in I2-2 / I2-3)
 */

import { createSupabaseAdminClient } from './server/lib/supabaseAdmin';
import { CHART_INTELLIGENCE_BUNDLE_VERSION } from './server/services/chartIntelligence';
import {
  claimJob,
  markJobFailed,
  processJob,
  syncActiveBundleVersion,
} from './server/services/preparationJobProcessor';

export interface PrepWorkerEnv {
  SUPABASE_URL?: string;
  VITE_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  ENVIRONMENT?: string;
}

export interface PrepQueueMessageBody {
  profileId?: string;
  jobId?: string;
  reason?: string;
}

export interface CfMessage<Body = unknown> {
  readonly id: string;
  readonly timestamp: Date;
  readonly body: Body;
  readonly attempts: number;
  ack(): void;
  retry(options?: { delaySeconds?: number }): void;
}

export interface CfMessageBatch<Body = unknown> {
  readonly queue: string;
  readonly messages: readonly CfMessage<Body>[];
  ackAll(): void;
  retryAll(options?: { delaySeconds?: number }): void;
}

export interface CfScheduledController {
  readonly scheduledTime: number;
  readonly cron: string;
  noRetry(): void;
}

const DEFAULT_PREP_LEASE_SEC = 300;
let bundleVersionSyncedForIsolate = false;

function resolveSupabaseConfig(env: PrepWorkerEnv): {
  supabaseUrl: string;
  serviceRoleKey: string;
} | null {
  const supabaseUrl = String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = String(env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!supabaseUrl || !serviceRoleKey) return null;
  return { supabaseUrl, serviceRoleKey };
}

async function ensureBundleVersionSynced(
  supabase: ReturnType<typeof createSupabaseAdminClient>
): Promise<void> {
  if (bundleVersionSyncedForIsolate) return;
  const ok = await syncActiveBundleVersion(supabase, CHART_INTELLIGENCE_BUNDLE_VERSION);
  if (ok) bundleVersionSyncedForIsolate = true;
}

async function processNextQueuedJob(
  supabase: ReturnType<typeof createSupabaseAdminClient>,
  workerId: string
): Promise<'processed' | 'idle' | 'failed'> {
  const claimed = await claimJob(
    supabase,
    workerId,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    DEFAULT_PREP_LEASE_SEC
  );
  if (!claimed) {
    return 'idle';
  }

  try {
    const result = await processJob(supabase, claimed, workerId);
    console.info('[PrepWorker] Job finished', {
      jobId: claimed.jobId,
      profileId: claimed.profileId,
      workerId,
      attempts: claimed.attempts,
      outcome: result.outcome,
      repaired: result.repaired,
      durationMs: result.durationMs,
      bridgeStatus: result.bridgeStatus,
      snapshotBytes: result.snapshotBytes,
    });
    return 'processed';
  } catch (err) {
    const failRes = await markJobFailed(
      supabase,
      claimed.jobId,
      workerId,
      claimed.attempts,
      err,
      { maxAttempts: claimed.maxAttempts }
    );
    console.error('[PrepWorker] Job failed', {
      jobId: claimed.jobId,
      profileId: claimed.profileId,
      workerId,
      attempts: claimed.attempts,
      nextStatus: failRes.status,
      leaseUpdated: failRes.updated,
      error: err instanceof Error ? err.message : String(err),
    });
    return 'failed';
  }
}

export default {
  async fetch(
    request: Request,
    _env: PrepWorkerEnv,
    _ctx: WorkerExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === 'GET' && (url.pathname === '/health' || url.pathname === '/api/health')) {
      return new Response(
        JSON.stringify({
          ok: true,
          worker: 'cosmiccouncil-prep',
          bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
        }),
        {
          status: 200,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        }
      );
    }

    return new Response(JSON.stringify({ ok: false, error: 'Not Found' }), {
      status: 404,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
  },

  async queue(
    batch: CfMessageBatch<PrepQueueMessageBody>,
    env: PrepWorkerEnv,
    _ctx: WorkerExecutionContext
  ): Promise<void> {
    const cfg = resolveSupabaseConfig(env);
    if (!cfg) {
      console.error('[PrepWorker] Queue handler missing Supabase credentials');
      batch.retryAll({ delaySeconds: 60 });
      return;
    }

    const supabase = createSupabaseAdminClient(cfg.supabaseUrl, cfg.serviceRoleKey);
    await ensureBundleVersionSynced(supabase);

    for (const msg of batch.messages) {
      const workerId = `cf-prep-q-${msg.id.slice(0, 8)}`;
      const status = await processNextQueuedJob(supabase, workerId);
      if (status === 'failed') {
        msg.retry({ delaySeconds: 60 });
      } else {
        msg.ack();
      }
    }
  },

  async scheduled(
    controller: CfScheduledController,
    env: PrepWorkerEnv,
    _ctx: WorkerExecutionContext
  ): Promise<void> {
    const cfg = resolveSupabaseConfig(env);
    if (!cfg) {
      console.error('[PrepWorker] Scheduled handler missing Supabase credentials');
      return;
    }

    const supabase = createSupabaseAdminClient(cfg.supabaseUrl, cfg.serviceRoleKey);
    await ensureBundleVersionSynced(supabase);

    const workerId = `cf-prep-cron-${controller.scheduledTime}`;
    await processNextQueuedJob(supabase, workerId);
  },
};
