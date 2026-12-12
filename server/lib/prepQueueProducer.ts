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
