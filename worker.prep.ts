/**
 * Dedicated Chart Intelligence Preparation Worker (`worker.prep.ts`)
 *
 * Pure Web-Standard Queue consumer + Cron scheduler (`0 node:*` imports):
 * - Consumes lightweight wake-up signals from `cosmiccouncil-prep-queue`
 * - Prewarms daily transits and runs bounded Cron catch-up sweeps (fail-closed)
 * - Propagates required runtime/provider env vars into `process.env` on cold isolates
 *   without ever logging secret values
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from './server/lib/supabaseAdmin';
import { getOrFetchDailyTransits } from './server/services/dailyTransitsService';
import {
  handlePreparationQueueSignal,
  runBoundedCronRecoverySweep,
} from './server/services/preparationJobProcessor';

export interface PrepQueueMessageBody {
  profileId?: string;
  bundleVersion?: string;
  reason?: string;
  sentAt?: string;
}

export interface CfMessage<T = unknown> {
  id: string;
  timestamp: Date;
  body: T;
  attempts: number;
  ack(): void;
  retry(options?: { delaySeconds?: number }): void;
}

export interface CfMessageBatch<T = unknown> {
  queue: string;
  messages: readonly CfMessage<T>[];
  ackAll(): void;
  retryAll(options?: { delaySeconds?: number }): void;
}

export interface CfScheduledEvent {
  cron: string;
  scheduledTime: number;
  noRetry(): void;
}

export interface PrepWorkerEnv {
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  FREE_ASTROLOGY_API_KEY?: string;
  FREE_ASTRO_API_KEY?: string;
  FREE_ASTROLOGY_RATE_MS?: string;
  FREE_ASTRO_RATE_MS?: string;
  OPENROUTER_API_KEY?: string;
  LOG_LEVEL?: string;
  VERBOSE_LOGGING?: string;
  ENABLE_KERNEL_INVARIANT_CHECKS?: string;
  PREP_CRON_CATCHUP_ENABLED?: string;
  PREP_CANARY_PROFILE_ID?: string;
  [key: string]: unknown;
}

const SYNCED_ENV_KEYS = [
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'FREE_ASTROLOGY_API_KEY',
  'FREE_ASTRO_API_KEY',
  'FREE_ASTROLOGY_RATE_MS',
  'FREE_ASTRO_RATE_MS',
  'OPENROUTER_API_KEY',
  'LOG_LEVEL',
  'VERBOSE_LOGGING',
  'ENABLE_KERNEL_INVARIANT_CHECKS',
  'PREP_CRON_CATCHUP_ENABLED',
  'PREP_CANARY_PROFILE_ID',
] as const;

let supabaseOverrideForTest: SupabaseClient | null = null;
let isolateBootedAtMs = Date.now();

export function setPrepWorkerSupabaseOverrideForTest(client: SupabaseClient | null): void {
  supabaseOverrideForTest = client;
}

export function resetPrepWorkerStateForTests(): void {
  supabaseOverrideForTest = null;
  isolateBootedAtMs = Date.now();
}

function syncPrepWorkerEnv(env: PrepWorkerEnv): void {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  if (!proc?.env) return;

  proc.env.CLOUDFLARE_WORKER = '1';
  for (const key of SYNCED_ENV_KEYS) {
    const raw = env[key];
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (trimmed.length > 0) {
        proc.env[key] = trimmed;
      } else {
        delete proc.env[key];
      }
    }
  }
}

function getPrepSupabaseClient(): SupabaseClient | null {
  if (supabaseOverrideForTest) {
    return supabaseOverrideForTest;
  }
  return getSupabaseAdmin();
}

function normalizeId(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function isCronCatchupEnabled(env: PrepWorkerEnv): boolean {
  return String(env.PREP_CRON_CATCHUP_ENABLED ?? '').trim().toLowerCase() === 'true';
}

function getCanaryProfileId(env: PrepWorkerEnv): string {
  return normalizeId(env.PREP_CANARY_PROFILE_ID);
}

function buildWorkerId(prefix: string): string {
  return `cf-prep-${prefix}-${isolateBootedAtMs.toString(36)}`;
}

const workerPrep = {
  async fetch(
    request: Request,
    env: PrepWorkerEnv,
    _ctx: WorkerExecutionContext
  ): Promise<Response> {
    syncPrepWorkerEnv(env);
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return new Response(
        JSON.stringify({
          status: 'ok',
          worker: 'cosmiccouncil-prep',
          cronCatchupEnabled: isCronCatchupEnabled(env),
          canaryLockActive: getCanaryProfileId(env).length > 0,
          timestamp: new Date().toISOString(),
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  },

  async queue(
    batch: CfMessageBatch<PrepQueueMessageBody>,
    env: PrepWorkerEnv,
    _ctx: WorkerExecutionContext
  ): Promise<void> {
    syncPrepWorkerEnv(env);
    const canaryProfileId = getCanaryProfileId(env);
    const supabase = getPrepSupabaseClient();
    if (!supabase) {
      console.error('[PrepWorker] Supabase admin client unavailable for queue batch', {
        queue: batch.queue,
        count: batch.messages.length,
      });
      batch.retryAll({ delaySeconds: 60 });
      return;
    }

    for (const msg of batch.messages) {
      const body = msg.body && typeof msg.body === 'object' ? msg.body : {};
      const msgProfileIdRaw = typeof body.profileId === 'string' ? body.profileId.trim() : '';
      const msgProfileIdNorm = msgProfileIdRaw.toLowerCase();

      if (canaryProfileId && msgProfileIdNorm !== canaryProfileId) {
        console.info('[PrepWorker] Skipping non-canary queue message (canary lock active)', {
          msgId: msg.id,
          hasProfileId: msgProfileIdNorm.length > 0,
        });
        msg.ack();
        continue;
      }

      try {
        const outcome = await handlePreparationQueueSignal(supabase, {
          workerId: buildWorkerId('queue'),
          profileId: msgProfileIdRaw || undefined,
          bundleVersion:
            typeof body.bundleVersion === 'string' ? body.bundleVersion.trim() || undefined : undefined,
          msgAttempts: msg.attempts,
        });

        if (outcome.action === 'retry') {
          msg.retry({ delaySeconds: outcome.delaySeconds ?? 60 });
        } else {
          msg.ack();
        }
      } catch (err) {
        console.error('[PrepWorker] Unexpected queue handler error', {
          msgId: msg.id,
          error: err instanceof Error ? err.message : String(err),
        });
        msg.retry({ delaySeconds: 60 });
      }
    }
  },

  async scheduled(
    event: CfScheduledEvent,
    env: PrepWorkerEnv,
    _ctx: WorkerExecutionContext
  ): Promise<void> {
    syncPrepWorkerEnv(env);
    const nowMs = typeof event.scheduledTime === 'number' && Number.isFinite(event.scheduledTime)
      ? event.scheduledTime
      : Date.now();
    const todayIso = new Date(nowMs).toISOString().slice(0, 10);
    const supabase = getPrepSupabaseClient();

    try {
      await getOrFetchDailyTransits({
        todayIso,
        nowMs,
        supabase,
      });
    } catch (err) {
      console.warn('[PrepWorker] Non-fatal daily transit prewarm error', {
        cron: event.cron,
        todayIso,
        error: err instanceof Error ? err.message : String(err),
      });
    }

    if (!isCronCatchupEnabled(env)) {
      console.info('[PrepWorker] Cron catch-up sweep skipped (PREP_CRON_CATCHUP_ENABLED !== true)', {
        cron: event.cron,
      });
      return;
    }

    if (!supabase) {
      console.error('[PrepWorker] Supabase admin client unavailable for scheduled catch-up');
      return;
    }

    try {
      const result = await runBoundedCronRecoverySweep(supabase, {
        workerId: buildWorkerId('cron'),
        todayIso,
        nowMs,
      });
      console.info('[PrepWorker] Cron recovery sweep completed', {
        cron: event.cron,
        ...result,
      });
    } catch (err) {
      console.error('[PrepWorker] Cron recovery sweep error', {
        cron: event.cron,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  },
};

export default workerPrep;
