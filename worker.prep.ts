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
import {
  REPORT_DLQ_NAME,
  REPORT_QUEUE_NAME,
  setReportQueueBinding,
  type ReportQueueBinding,
} from './server/lib/prepQueueProducer';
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
import {
  handleReportDlqMessage,
  handleReportQueueMessage,
  parseReportRecoveryConfig,
  reconcileUndispatchedReportOrders,
  recoverStaleReportOrders,
} from './server/workers/reportWorker';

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
  OPENROUTER_API_KEY?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  APP_URL?: string;
  OPENROUTER_STAGE_TIMEOUT_MS?: string;
  REPORT_SYNTHESIS_TIMEOUT_MS?: string;
  REPORT_VERIFY_TIMEOUT_MS?: string;
  REPORT_AUTOCORRECT_TIMEOUT_MS?: string;
  REPORT_CRON_RECOVERY_ENABLED?: string;
  REPORT_RECOVERY_MODE?: string;
  REPORT_RECOVERY_EXCLUDED_ORDER_IDS?: string;
  REPORT_RECOVERY_MIN_CREATED_AT?: string;
  REPORT_QUEUE?: ReportQueueBinding;
  ENVIRONMENT?: string;
}

export interface PrepQueueMessageBody {
  profileId?: string;
  bundleVersion?: string;
  reason?: string;
  sentAt?: string;
  jobId?: string;
  orderId?: string;
  astrologyMode?: 'vedic' | 'western';
  appOrigin?: string;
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
  if (process.env.CLOUDFLARE_WORKER !== '1') {
    process.env.CLOUDFLARE_WORKER = '1';
  }
  setReportQueueBinding(env.REPORT_QUEUE ?? null);
  const stringKeys: Array<Exclude<keyof PrepWorkerEnv, 'REPORT_QUEUE'>> = [
    'SUPABASE_URL',
    'VITE_SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY',
    'FREE_ASTROLOGY_API_KEY',
    'FREE_ASTRO_API_KEY',
    'FREE_ASTROLOGY_RATE_MS',
    'FREE_ASTRO_RATE_MS',
    'OPENROUTER_API_KEY',
    'RESEND_API_KEY',
    'RESEND_FROM_EMAIL',
    'APP_URL',
    'OPENROUTER_STAGE_TIMEOUT_MS',
    'REPORT_SYNTHESIS_TIMEOUT_MS',
    'REPORT_VERIFY_TIMEOUT_MS',
    'REPORT_AUTOCORRECT_TIMEOUT_MS',
    'REPORT_CRON_RECOVERY_ENABLED',
    'REPORT_RECOVERY_MODE',
    'REPORT_RECOVERY_EXCLUDED_ORDER_IDS',
    'REPORT_RECOVERY_MIN_CREATED_AT',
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
      const reportRecoveryCfg = parseReportRecoveryConfig(env as Record<string, string | undefined>);
      return new Response(
        JSON.stringify({
          ok: true,
          worker: 'cosmiccouncil-prep',
          bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
          cronCatchupEnabled: isPrepCronCatchupEnabled(env),
          canaryLockActive: parseCanaryProfileAllowlist(env) !== null,
          reportCronRecoveryEnabled: reportRecoveryCfg.cronEnabled,
          reportRecoveryMode: reportRecoveryCfg.mode,
          reportExclusionCount: reportRecoveryCfg.excludedOrderIds.size,
          reportQueueProducerBound: Boolean(env.REPORT_QUEUE),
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

    // Strict queue isolation: route dedicated report queue & DLQ separately from chart prep queue
    if (batch.queue === REPORT_QUEUE_NAME) {
      const recoveryConfig = parseReportRecoveryConfig(env as Record<string, string | undefined>);
      for (const msg of batch.messages) {
        const body =
          msg.body && typeof msg.body === 'object' ? (msg.body as PrepQueueMessageBody) : {};
        const outcome = await handleReportQueueMessage(
          {
            body: {
              orderId: body.orderId,
              astrologyMode: body.astrologyMode,
              appOrigin: body.appOrigin || env.APP_URL,
            },
            attempts: typeof msg.attempts === 'number' ? msg.attempts : 1,
          },
          {
            recoveryConfig,
            maxRetries: 3,
            workerId: `cf-report-q-${msg.id.slice(0, 8)}`,
          }
        );
        if (outcome.action === 'retry') {
          msg.retry({ delaySeconds: outcome.delaySeconds ?? 60 });
        } else {
          msg.ack();
        }
      }
      return;
    }

    if (batch.queue === REPORT_DLQ_NAME) {
      const recoveryConfig = parseReportRecoveryConfig(env as Record<string, string | undefined>);
      for (const msg of batch.messages) {
        const body =
          msg.body && typeof msg.body === 'object' ? (msg.body as PrepQueueMessageBody) : {};
        const outcome = await handleReportDlqMessage(
          { body: { orderId: body.orderId } },
          { recoveryConfig }
        );
        if (outcome.action === 'retry') {
          msg.retry({ delaySeconds: outcome.delaySeconds ?? 120 });
        } else {
          msg.ack();
        }
      }
      return;
    }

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
    } else {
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
    }

    // Isolated bounded Instant Clarity report recovery sweep (never blocks transit prewarm or chart prep!)
    const reportRecoveryConfig = parseReportRecoveryConfig(env as Record<string, string | undefined>);
    if (reportRecoveryConfig.cronEnabled && reportRecoveryConfig.mode !== 'off') {
      try {
        const reportSummary = await recoverStaleReportOrders({
          limit: 10,
          autoEnqueue: reportRecoveryConfig.mode === 'active' && Boolean(env.REPORT_QUEUE),
          skipUndispatchedQueued: true,
          recoveryConfig: reportRecoveryConfig,
        });
        if (
          reportSummary.scanned > 0 ||
          reportSummary.requeued.length > 0 ||
          reportSummary.refunded.length > 0 ||
          reportSummary.dryRunActions.length > 0
        ) {
          console.info('[PrepWorker] Report recovery sweep summary', {
            mode: reportRecoveryConfig.mode,
            scanned: reportSummary.scanned,
            requeued: reportSummary.requeued.length,
            refunded: reportSummary.refunded.length,
            heldSkipped: reportSummary.heldSkipped.length,
            excludedSkipped: reportSummary.excludedSkipped.length,
            preCutoverSkipped: reportSummary.preCutoverSkipped.length,
            dryRunCount: reportSummary.dryRunActions.length,
          });
        }
      } catch (err) {
        logger.warn('[PrepWorker] Non-fatal report recovery sweep error', {
          error: err instanceof Error ? err.message : String(err),
        });
      }

      if (reportRecoveryConfig.mode === 'dry_run' || Boolean(env.REPORT_QUEUE)) {
        try {
          const dispatchSummary = await reconcileUndispatchedReportOrders({
            limit: 10,
            recoveryConfig: reportRecoveryConfig,
          });
          if (
            dispatchSummary.scanned > 0 ||
            dispatchSummary.dispatched.length > 0 ||
            dispatchSummary.uncertainAck.length > 0 ||
            dispatchSummary.failedDispatch.length > 0 ||
            dispatchSummary.dryRunOrderIds.length > 0
          ) {
            console.info('[PrepWorker] Report undispatched reconciliation summary', {
              mode: reportRecoveryConfig.mode,
              scanned: dispatchSummary.scanned,
              dispatched: dispatchSummary.dispatched.length,
              uncertainAck: dispatchSummary.uncertainAck.length,
              failedDispatch: dispatchSummary.failedDispatch.length,
              heldSkipped: dispatchSummary.heldSkipped.length,
              excludedSkipped: dispatchSummary.excludedSkipped.length,
              preCutoverSkipped: dispatchSummary.preCutoverSkipped.length,
              dryRunCount: dispatchSummary.dryRunOrderIds.length,
            });
          }
        } catch (err) {
          logger.warn('[PrepWorker] Non-fatal report undispatched reconciliation error', {
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    }
  },
};
