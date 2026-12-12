/**
 * Slim Cloudflare Preparation Worker (`worker.prep.ts`)
 *
 * Dedicated analytical preparation Worker (`cosmiccouncil-prep`, Workers Paid 30s CPU / 128 MB).
 * Deliberately excludes Express, consultation API routes, PDFKit, OpenRouter LLM clients,
 * `backgroundTask.ts`, and Sanity CMS code to minimize cold-start V8 isolate memory and bundle size.
 *
 * Runtime purity: ZERO `node:*` built-in imports.
 * LifecycleHandlers:
 *   - `fetch`: Minimal `/health` probe (`404` otherwise)
 *   - `queue`: Targeted Cloudflare Queue consumer backed by authoritative Supabase `profile_preparation_queue`
 *   - `scheduled`: Bounded 5-minute Cron catch-up/recovery sweep + UTC-daily `daily_transits` prewarming
 */

import { logger } from './server/lib/logger';
import { createSupabaseAdminClient } from './server/lib/supabaseAdmin';
import { CHART_INTELLIGENCE_BUNDLE_VERSION } from './server/services/chartIntelligence';
import {
  DAILY_TRANSIT_FALLBACK_TTL_MS,
  getOrFetchDailyTransits,
} from './server/services/dailyTransitsService';
import {
  handlePreparationQueueSignal,
  runBoundedCronRecoverySweep,
  syncActiveBundleVersion,
} from './server/services/preparationJobProcessor';

export interface PrepWorkerEnv {
  SUPABASE_URL?: string;
  VITE_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  FREE_ASTROLOGY_API_KEY?: string;
  FREE_ASTRO_API_KEY?: string;
  FREE_ASTROLOGY_RATE_MS?: string;
  FREE_ASTRO_RATE_MS?: string;
  PREP_CRON_CATCHUP_ENABLED?: string;
  PREP_CANARY_PROFILE_ID?: string;
  ENVIRONMENT?: string;
}

export interface PrepQueueMessageBody {
  profileId?: string;
  bundleVersion?: string;
  reason?: string;
  sentAt?: string;
  jobId?: string;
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
const DEFAULT_MAX_QUEUE_RETRIES = 5;
const DEFAULT_CRON_CATCHUP_LIMIT = 10;
const DEFAULT_CRON_MAX_JOBS_PER_TICK = 3;
const DEFAULT_CRON_WALL_BUDGET_MS = 20_000;

let bundleVersionSyncedForIsolate = false;
let dailyTransitsWarmedUtcDate: string | null = null;
let dailyTransitsNextRetryAfterMs = 0;
let testPrepSupabaseOverride: ReturnType<typeof createSupabaseAdminClient> | null = null;

export function resetPrepWorkerStateForTests(): void {
  bundleVersionSyncedForIsolate = false;
  dailyTransitsWarmedUtcDate = null;
  dailyTransitsNextRetryAfterMs = 0;
  testPrepSupabaseOverride = null;
}

export function setPrepWorkerSupabaseOverrideForTest(
  client: ReturnType<typeof createSupabaseAdminClient> | null
): void {
  testPrepSupabaseOverride = client;
}

function syncPrepWorkerEnv(env: PrepWorkerEnv): void {
  if (!env || typeof env !== 'object') return;
  const stringKeys: Array<keyof PrepWorkerEnv> = [
    'FREE_ASTROLOGY_API_KEY',
    'FREE_ASTRO_API_KEY',
    'FREE_ASTROLOGY_RATE_MS',
    'FREE_ASTRO_RATE_MS',
  ];
  for (const key of stringKeys) {
    const val = env[key];
    if (typeof val === 'string' && val.trim().length > 0 && !process.env[key]) {
      process.env[key] = val.trim();
    }
  }
}

function resolveSupabaseConfig(env: PrepWorkerEnv): {
  supabaseUrl: string;
  serviceRoleKey: string;
} | null {
  if (!env || typeof env !== 'object') return null;
  const supabaseUrl = String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = String(env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!supabaseUrl || !serviceRoleKey) return null;
  return { supabaseUrl, serviceRoleKey };
}

function isPrepCronCatchupEnabled(env: PrepWorkerEnv): boolean {
  const raw = String(env.PREP_CRON_CATCHUP_ENABLED || '').trim().toLowerCase();
  return raw === 'true' || raw === '1' || raw === 'yes';
}

function parseCanaryProfileAllowlist(env: PrepWorkerEnv): Set<string> | null {
  const raw = String(env.PREP_CANARY_PROFILE_ID || '').trim();
  if (!raw) return null;
  const ids = raw
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.length > 0);
  return ids.length > 0 ? new Set(ids) : null;
}

async function ensureBundleVersionSynced(
  supabase: ReturnType<typeof createSupabaseAdminClient>
): Promise<void> {
  if (bundleVersionSyncedForIsolate) return;
  const ok = await syncActiveBundleVersion(supabase, CHART_INTELLIGENCE_BUNDLE_VERSION);
  if (ok) bundleVersionSyncedForIsolate = true;
}

export default {
  async fetch(
    request: Request,
    env: PrepWorkerEnv,
    _ctx: WorkerExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === 'GET' && (url.pathname === '/health' || url.pathname === '/api/health')) {
      return new Response(
        JSON.stringify({
          ok: true,
          worker: 'cosmiccouncil-prep',
          bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
          cronCatchupEnabled: isPrepCronCatchupEnabled(env),
          canaryLockActive: parseCanaryProfileAllowlist(env) !== null,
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

    syncPrepWorkerEnv(env);

    const supabase =
      testPrepSupabaseOverride ?? createSupabaseAdminClient(cfg.supabaseUrl, cfg.serviceRoleKey);
    await ensureBundleVersionSynced(supabase);
    const canaryAllowlist = parseCanaryProfileAllowlist(env);

    for (const msg of batch.messages) {
      const workerId = `cf-prep-q-${msg.id.slice(0, 8)}`;
      const body =
        msg.body && typeof msg.body === 'object' ? (msg.body as PrepQueueMessageBody) : {};
      const rawProfileId = typeof body.profileId === 'string' ? body.profileId.trim() : '';

      if (canaryAllowlist && (!rawProfileId || !canaryAllowlist.has(rawProfileId.toLowerCase()))) {
        console.info('[PrepWorker] Skipping non-canary queue message during canary lock', {
          msgId: msg.id,
          hasProfileId: Boolean(rawProfileId),
        });
        msg.ack();
        continue;
      }

      const outcome = await handlePreparationQueueSignal(supabase, {
        workerId,
        profileId: rawProfileId || undefined,
        bundleVersion: typeof body.bundleVersion === 'string' ? body.bundleVersion : undefined,
        leaseSec: DEFAULT_PREP_LEASE_SEC,
        msgAttempts: typeof msg.attempts === 'number' ? msg.attempts : 1,
        maxQueueRetries: DEFAULT_MAX_QUEUE_RETRIES,
      });

      if (outcome.action === 'retry') {
        msg.retry({ delaySeconds: outcome.delaySeconds ?? 60 });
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

    syncPrepWorkerEnv(env);

    const supabase =
      testPrepSupabaseOverride ?? createSupabaseAdminClient(cfg.supabaseUrl, cfg.serviceRoleKey);
    await ensureBundleVersionSynced(supabase);

    const nowMs =
      typeof controller.scheduledTime === 'number' && Number.isFinite(controller.scheduledTime)
        ? controller.scheduledTime
        : Date.now();
    const todayIso = new Date(nowMs).toISOString().slice(0, 10);
    const isDedicatedDailyCron = controller.cron === '5 0 * * *';
    const needsUtcRolloverCheck = dailyTransitsWarmedUtcDate !== todayIso;
    const retryWindowReady = nowMs >= dailyTransitsNextRetryAfterMs;

    if (isDedicatedDailyCron || (needsUtcRolloverCheck && retryWindowReady)) {
      try {
        const transitOutcome = await getOrFetchDailyTransits({
          supabase,
          todayIso,
          nowMs,
        });
        if (transitOutcome.source === 'provider_api') {
          dailyTransitsWarmedUtcDate = todayIso;
          dailyTransitsNextRetryAfterMs = 0;
        } else {
          dailyTransitsNextRetryAfterMs = nowMs + DAILY_TRANSIT_FALLBACK_TTL_MS;
        }
      } catch (err) {
        dailyTransitsNextRetryAfterMs = nowMs + DAILY_TRANSIT_FALLBACK_TTL_MS;
        logger.warn('[PrepWorker] Non-fatal daily transit prewarm error; continuing queue sweep', {
          error: err,
          transitDate: todayIso,
        });
      }
    }

    if (!isPrepCronCatchupEnabled(env)) {
      console.info(
        '[PrepWorker] Scheduled catch-up sweep skipped (PREP_CRON_CATCHUP_ENABLED != true)',
        {
          cron: controller.cron,
          todayIso,
        }
      );
      return;
    }

    const workerId = `cf-prep-cron-${controller.scheduledTime}`;
    const summary = await runBoundedCronRecoverySweep(supabase, {
      workerId,
      bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
      leaseSec: DEFAULT_PREP_LEASE_SEC,
      catchupLimit: DEFAULT_CRON_CATCHUP_LIMIT,
      maxJobsPerTick: DEFAULT_CRON_MAX_JOBS_PER_TICK,
      maxWallMs: DEFAULT_CRON_WALL_BUDGET_MS,
    });

    if (
      summary.enqueuedMissingCount > 0 ||
      summary.claimedCount > 0 ||
      summary.failedCount > 0
    ) {
      console.info('[PrepWorker] Scheduled catch-up summary', {
        workerId,
        ...summary,
      });
    }
  },
};
