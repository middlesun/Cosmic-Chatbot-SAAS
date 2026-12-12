/**
 * Non-Blocking Preparation Queue Dispatch Helper (`server/lib/prepQueueDispatch.ts`)
 *
 * Wraps `notifyPreparationQueueWakeup` inside `scheduleBackgroundTask` (`waitUntil` in
 * Cloudflare Workers, `queueMicrotask` in Node) so HTTP request handlers never block on Queue I/O.
 *
 * Intentionally separated from `prepQueueProducer.ts` so `worker.prep.ts` and pure analytical
 * preparation modules never import `server/lib/backgroundTask.ts` (`node:async_hooks`).
 */

import { scheduleBackgroundTask } from './backgroundTask';
import {
  notifyPreparationQueueWakeup,
  type NotifyPreparationWakeupParams,
} from './prepQueueProducer';

export function dispatchPreparationQueueWakeupNonBlocking(
  params: NotifyPreparationWakeupParams
): void {
  const profileId = String(params.profileId || '').trim();
  if (!profileId) return;

  scheduleBackgroundTask(async () => {
    await notifyPreparationQueueWakeup(params);
  });
}
