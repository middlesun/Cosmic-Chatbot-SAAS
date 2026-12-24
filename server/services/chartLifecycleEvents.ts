/**
 * CosmicCouncil — Chart Lifecycle Event Hooks (Phase 06 Event Bus Ready)
 *
 * Lightweight, web-pure typed event hooks emitted across chart lifecycle transitions:
 *   - `chart.saved`
 *   - `chart.activated`
 *   - `chart.preparation.completed`
 *   - `chart.preparation.failed`
 *
 * Listeners run error-isolated and non-blockingly so future Phase 06 subscribers
 * (notifications, analytics, webhook dispatch, email confirmations) can attach
 * without modifying route handlers.
 */

import { logger } from '../lib/logger';

export type ChartLifecycleEventType =
  | 'chart.saved'
  | 'chart.activated'
  | 'chart.preparation.completed'
  | 'chart.preparation.failed';

export interface ChartLifecycleEventPayload {
  eventType: ChartLifecycleEventType;
  occurredAt: string;
  profileId: string;
  userId: string;
  creditsCharged?: number;
  adminExempt?: boolean;
  alreadyActivated?: boolean;
  preparationStatus?: 'not_started' | 'preparing' | 'ready' | 'failed';
  errorMessage?: string | null;
  reason?: string;
  metadata?: Record<string, unknown>;
}

export type ChartLifecycleListener = (
  event: ChartLifecycleEventPayload
) => void | Promise<void>;

const listeners = new Map<ChartLifecycleEventType | '*', Set<ChartLifecycleListener>>();
const recentEventsBuffer: ChartLifecycleEventPayload[] = [];
const MAX_RECENT_EVENTS = 100;

export function subscribeChartLifecycleEvent(
  eventType: ChartLifecycleEventType | '*',
  listener: ChartLifecycleListener
): () => void {
  let set = listeners.get(eventType);
  if (!set) {
    set = new Set();
    listeners.set(eventType, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
  };
}

export function getRecentChartLifecycleEvents(limit = 20): ChartLifecycleEventPayload[] {
  const safeLimit = Math.max(1, Math.min(MAX_RECENT_EVENTS, limit));
  return recentEventsBuffer.slice(-safeLimit);
}

export function clearChartLifecycleListenersForTest(): void {
  listeners.clear();
  recentEventsBuffer.length = 0;
}

export function emitChartLifecycleEvent(
  eventType: ChartLifecycleEventType,
  data: Omit<ChartLifecycleEventPayload, 'eventType' | 'occurredAt'>
): ChartLifecycleEventPayload {
  const payload: ChartLifecycleEventPayload = {
    eventType,
    occurredAt: new Date().toISOString(),
    ...data,
  };

  recentEventsBuffer.push(payload);
  if (recentEventsBuffer.length > MAX_RECENT_EVENTS) {
    recentEventsBuffer.shift();
  }

  logger.info(`[chart-lifecycle] ${eventType}`, {
    profileId: payload.profileId,
    userId: payload.userId,
    creditsCharged: payload.creditsCharged,
    adminExempt: payload.adminExempt,
    preparationStatus: payload.preparationStatus,
    reason: payload.reason,
  });

  const specific = listeners.get(eventType);
  const wildcard = listeners.get('*');
  const targets = [
    ...(specific ? Array.from(specific) : []),
    ...(wildcard ? Array.from(wildcard) : []),
  ];

  for (const fn of targets) {
    try {
      const result = fn(payload);
      if (result && typeof (result as Promise<void>).catch === 'function') {
        void (result as Promise<void>).catch((err) => {
          logger.warn(`[chart-lifecycle] Async listener failed for ${eventType}`, {
            profileId: payload.profileId,
            error: err instanceof Error ? err.message : String(err),
          });
        });
      }
    } catch (err) {
      logger.warn(`[chart-lifecycle] Listener threw for ${eventType}`, {
        profileId: payload.profileId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return payload;
}
