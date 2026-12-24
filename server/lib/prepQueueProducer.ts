/**
 * Cloudflare Queue Wake-Up Producer (`server/lib/prepQueueProducer.ts`)
 *
 * Pure Web-Standard lightweight producer for `PREP_QUEUE` (`0 node:*` imports).
 * Cloudflare Queue messages act purely as lightweight wake-up signals (< 512 B);
 * Supabase `public.profile_preparation_queue` remains the single authoritative job store.
 *
 * Degrades cleanly to a no-op when running in Node.js dev or without a Queue binding.
 */

import { logger } from './logger';
import { CHART_INTELLIGENCE_BUNDLE_VERSION } from '../services/chartIntelligence';

export type PrepQueueWakeupReason =
  | 'profile_created'
  | 'profile_birth_updated'
  | 'profile_activated'
  | 'explicit_refresh'
  | 'snapshot_pending_miss'
  | 'stale_profile_resignal'
  | 'cron_recovery';

export interface PrepQueueWakeupMessage {
  profileId: string;
  bundleVersion: string;
  reason: PrepQueueWakeupReason;
  sentAt: string;
}

export interface PrepQueueBinding {
  send(message: PrepQueueWakeupMessage, options?: { delaySeconds?: number }): Promise<void>;
}

export interface NotifyPreparationWakeupParams {
  profileId: string;
  bundleVersion?: string;
  reason: PrepQueueWakeupReason;
  forceReset?: boolean;
  delaySeconds?: number;
  nowMs?: number;
}

export type NotifyPreparationWakeupResult = 'sent' | 'deduped' | 'unavailable' | 'failed';

export const PREP_QUEUE_WAKEUP_COOLDOWN_MS = 20_000;
const MAX_COOLDOWN_ENTRIES = 500;
const MAX_SIGNAL_PAYLOAD_BYTES = 512;

let activePrepQueueBinding: PrepQueueBinding | null = null;
const recentWakeups = new Map<string, number>();

export function setPrepQueueBinding(binding: PrepQueueBinding | null | undefined): void {
  if (binding && typeof binding.send === 'function') {
    activePrepQueueBinding = binding;
  } else {
    activePrepQueueBinding = null;
  }
}

export function getPrepQueueBinding(): PrepQueueBinding | null {
  return activePrepQueueBinding;
}

export function resetPrepQueueProducerStateForTests(): void {
  activePrepQueueBinding = null;
  recentWakeups.clear();
}

function pruneRecentWakeups(nowMs: number): void {
  for (const [key, ts] of recentWakeups.entries()) {
    if (nowMs - ts >= PREP_QUEUE_WAKEUP_COOLDOWN_MS) {
      recentWakeups.delete(key);
    }
  }
  while (recentWakeups.size >= MAX_COOLDOWN_ENTRIES) {
    const oldestKey = recentWakeups.keys().next().value;
    if (oldestKey === undefined) break;
    recentWakeups.delete(oldestKey);
  }
}

function isValidQueueSignalSize(payload: PrepQueueWakeupMessage): boolean {
  try {
    const encoded = new TextEncoder().encode(JSON.stringify(payload));
    return encoded.byteLength <= MAX_SIGNAL_PAYLOAD_BYTES;
  } catch {
    return false;
  }
}

/**
 * Emits a lightweight compact wake-up signal into Cloudflare `PREP_QUEUE`.
 * Enforces an in-isolate per-`(profileId, bundleVersion)` cooldown unless `forceReset` is true.
 * Never throws; failures are logged as non-fatal warnings so Cron recovery remains the safety net.
 */
export async function notifyPreparationQueueWakeup(
  params: NotifyPreparationWakeupParams
): Promise<NotifyPreparationWakeupResult> {
  const profileId = String(params.profileId || '').trim();
  if (!profileId) {
    return 'unavailable';
  }

  const binding = activePrepQueueBinding;
  if (!binding) {
    return 'unavailable';
  }

  const bundleVersion =
    String(params.bundleVersion || '').trim() || CHART_INTELLIGENCE_BUNDLE_VERSION;
  const nowMs = typeof params.nowMs === 'number' ? params.nowMs : Date.now();
  const dedupKey = `${profileId}::${bundleVersion}`;

  if (!params.forceReset && !params.delaySeconds) {
    const lastSentAt = recentWakeups.get(dedupKey);
    if (lastSentAt !== undefined && nowMs - lastSentAt < PREP_QUEUE_WAKEUP_COOLDOWN_MS) {
      return 'deduped';
    }
  }

  const payload: PrepQueueWakeupMessage = {
    profileId,
    bundleVersion,
    reason: params.reason,
    sentAt: new Date(nowMs).toISOString(),
  };

  if (!isValidQueueSignalSize(payload)) {
    logger.warn('[PrepQueueProducer] Wake-up signal rejected due to unexpected payload size', {
      profileId,
      bundleVersion,
      reason: params.reason,
    });
    return 'failed';
  }

  pruneRecentWakeups(nowMs);
  recentWakeups.set(dedupKey, nowMs);

  try {
    if (typeof params.delaySeconds === 'number' && params.delaySeconds > 0) {
      await binding.send(payload, { delaySeconds: Math.floor(params.delaySeconds) });
    } else {
      await binding.send(payload);
    }
    return 'sent';
  } catch (err) {
    recentWakeups.delete(dedupKey);
    logger.warn('[PrepQueueProducer] Non-fatal PREP_QUEUE send error; Cron catch-up remains active', {
      profileId,
      bundleVersion,
      reason: params.reason,
      error: err,
    });
    return 'failed';
  }
}

export const PREP_QUEUE_NAME = 'cosmiccouncil-prep-queue';
export const REPORT_QUEUE_NAME = 'cosmiccouncil-reports-queue';
export const REPORT_DLQ_NAME = 'cosmiccouncil-reports-dlq';

export type ReportQueueWakeupReason =
  | 'order_created'
  | 'batch_order_created'
  | 'admin_test_order'
  | 'admin_retry'
  | 'cron_recovery'
  | 'manual_requeue';

/**
 * Compact non-PII wake-up message for `cosmiccouncil-reports-queue` (<= 512 bytes).
 * Never includes user emails, names, birth details, prompts, or report content.
 */
export interface ReportQueueMessage {
  orderId: string;
  astrologyMode: 'vedic' | 'western';
  reason: ReportQueueWakeupReason;
  attemptHint?: number;
  appOrigin?: string;
  sentAt: string;
}

export interface ReportQueueBinding {
  send(message: ReportQueueMessage, options?: { delaySeconds?: number }): Promise<void>;
}

export interface EnqueueReportOrderSignalParams {
  orderId: string;
  astrologyMode?: 'vedic' | 'western';
  reason?: ReportQueueWakeupReason;
  attemptHint?: number;
  appOrigin?: string;
  delaySeconds?: number;
  nowMs?: number;
}

export type EnqueueReportOrderSignalResult = 'sent' | 'unavailable' | 'failed';

let activeReportQueueBinding: ReportQueueBinding | null = null;

export function setReportQueueBinding(binding: ReportQueueBinding | null | undefined): void {
  if (binding && typeof binding.send === 'function') {
    activeReportQueueBinding = binding;
  } else {
    activeReportQueueBinding = null;
  }
}

export function getReportQueueBinding(): ReportQueueBinding | null {
  return activeReportQueueBinding;
}

export function resetReportQueueProducerStateForTests(): void {
  activeReportQueueBinding = null;
}

function sanitizeOrigin(rawOrigin: string | undefined): string | undefined {
  if (!rawOrigin || typeof rawOrigin !== 'string') return undefined;
  try {
    const parsed = new URL(rawOrigin.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return undefined;
    return parsed.origin;
  } catch {
    return undefined;
  }
}

function isValidReportSignalSize(payload: ReportQueueMessage): boolean {
  try {
    const encoded = new TextEncoder().encode(JSON.stringify(payload));
    return encoded.byteLength <= MAX_SIGNAL_PAYLOAD_BYTES;
  } catch {
    return false;
  }
}

/**
 * Emits a lightweight durable dispatch signal onto `cosmiccouncil-reports-queue`.
 * Never throws; returns `'unavailable'` in local Node dev or `'failed'` on Queue send errors
 * so the database order stays `queued` for Cron recovery.
 */
export async function enqueueReportOrderSignal(
  params: EnqueueReportOrderSignalParams
): Promise<EnqueueReportOrderSignalResult> {
  const orderId = String(params.orderId || '').trim();
  if (!orderId) return 'unavailable';

  const binding = activeReportQueueBinding;
  if (!binding) return 'unavailable';

  const nowMs = typeof params.nowMs === 'number' ? params.nowMs : Date.now();
  const safeOrigin = sanitizeOrigin(params.appOrigin);
  const payload: ReportQueueMessage = {
    orderId,
    astrologyMode: params.astrologyMode === 'western' ? 'western' : 'vedic',
    reason: params.reason ?? 'order_created',
    ...(typeof params.attemptHint === 'number' && Number.isFinite(params.attemptHint)
      ? { attemptHint: Math.max(0, Math.floor(params.attemptHint)) }
      : {}),
    ...(safeOrigin ? { appOrigin: safeOrigin } : {}),
    sentAt: new Date(nowMs).toISOString(),
  };

  if (!isValidReportSignalSize(payload) && payload.appOrigin) {
    delete payload.appOrigin;
  }

  if (!isValidReportSignalSize(payload)) {
    logger.warn('[ReportQueueProducer] Report wake-up signal rejected due to size limit', {
      orderId,
      reason: payload.reason,
    });
    return 'failed';
  }

  try {
    if (typeof params.delaySeconds === 'number' && params.delaySeconds > 0) {
      await binding.send(payload, { delaySeconds: Math.floor(params.delaySeconds) });
    } else {
      await binding.send(payload);
    }
    return 'sent';
  } catch (err) {
    logger.warn(
      '[ReportQueueProducer] Non-fatal REPORT_QUEUE send error; order stays queued for Cron recovery',
      {
        orderId,
        reason: payload.reason,
        error: err,
      }
    );
    return 'failed';
  }
}

