/**
 * Provider-Wide FreeAstroAPI Rate-Limit Coordinator & Diagnostic Run Lock
 *
 * Pure Web Fetch + TypeScript + Supabase Admin CAS (Cloudflare Workers safe).
 * Coordinates the shared FREE_ASTRO_API_KEY 1 req/sec limit across:
 *   1. Concurrent requests inside the same Worker isolate (promise-chain mutex)
 *   2. Concurrent requests across separate Cloudflare Worker isolates and normal
 *      production traffic (optimistic CAS lease on public.platform_settings)
 *   3. Global 429 Retry-After backoff propagation across isolates
 *
 * Also manages an isolated diagnostic run lock so duplicate admin laboratory
 * submissions do not stack concurrent 4-6 request bundles on the shared key.
 */

import { getSupabaseAdmin } from '../../lib/supabaseAdmin';

const RATE_LIMIT_SETTINGS_KEY = 'rate_limit:freeastroapi';
const DIAGNOSTIC_LOCK_SETTINGS_KEY = 'lock:v2_diagnostic_run';
const DEFAULT_MIN_INTERVAL_MS = 1150;
export const FREE_ASTRO_PRODUCTION_DEFAULT_RATE_MS = DEFAULT_MIN_INTERVAL_MS;
export const FREE_ASTRO_ADAPTER_DEFAULT_RATE_MS = 1100;
const CAS_MAX_ATTEMPTS = 8;
const LOCK_TTL_MS = 45_000;
const STALE_HEARTBEAT_MS = 20_000;
const SAME_SESSION_ACTIVE_HEARTBEAT_MS = 3_000;

/**
 * Lazily resolves the FreeAstroAPI inter-request interval (ms) after Cloudflare
 * Worker env sync. Empty/invalid env values fall back safely to production
 * defaults, and zero-delay is permitted only when `allowZeroDelay` is explicitly
 * enabled (e.g. isolated mocked transport tests).
 */
export function resolveFreeAstroRateMs(options?: {
  explicitRateMs?: number;
  defaultMs?: number;
  allowZeroDelay?: boolean;
}): number {
  const fallback =
    typeof options?.defaultMs === 'number' && Number.isFinite(options.defaultMs) && options.defaultMs > 0
      ? options.defaultMs
      : DEFAULT_MIN_INTERVAL_MS;

  if (typeof options?.explicitRateMs === 'number' && Number.isFinite(options.explicitRateMs)) {
    if (options.explicitRateMs > 0) return options.explicitRateMs;
    if (options.explicitRateMs === 0 && options.allowZeroDelay) return 0;
    return fallback;
  }

  const rawEnv =
    typeof process !== 'undefined' && process.env
      ? process.env.FREE_ASTRO_RATE_MS
      : undefined;
  const trimmed = typeof rawEnv === 'string' ? rawEnv.trim() : '';
  if (!trimmed) return fallback;

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  if (parsed === 0) {
    return options?.allowZeroDelay ? 0 : fallback;
  }
  return parsed;
}

export type RateLimitCoordinationMode = 'global_supabase_cas' | 'isolate_memory_only';

export interface CoordinatedSlotResult {
  waitedMs: number;
  coordinationMode: RateLimitCoordinationMode;
  dispatchedAtMs: number;
}

interface RateLimitLeaseRecord {
  next_available_ms: number;
  lease_token: string;
  last_caller: string;
  updated_at_ms: number;
}

export interface DiagnosticLockRecord {
  lock_id: string;
  owner_id: string;
  profile_id: string;
  session_id: string | null;
  provider: string;
  status: 'running' | 'released';
  expires_at_ms: number;
  heartbeat_at_ms: number;
  acquired_at_iso: string;
  released_at_iso?: string | null;
}

interface IsolateLockEntry {
  lockId: string;
  ownerId: string;
  profileId: string;
  sessionId: string | null;
  provider: string;
  expiresAtMs: number;
  heartbeatAtMs: number;
}

let isolateNextAvailableMs = 0;
let isolateSlotChain: Promise<void> = Promise.resolve();
const activeIsolateDiagnosticLocks = new Map<string, IsolateLockEntry>();
let testClockOffsetMs = 0;

function currentNowMs(): number {
  return Date.now() + testClockOffsetMs;
}

export function setV2DiagnosticLockClockOffsetForTests(offsetMs: number): void {
  testClockOffsetMs = offsetMs;
}

export function resetFreeAstroApiRateLimiterForTests(): void {
  isolateNextAvailableMs = 0;
  isolateSlotChain = Promise.resolve();
}

export function resetV2DiagnosticLockForTests(): void {
  activeIsolateDiagnosticLocks.clear();
  testClockOffsetMs = 0;
}

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomToken(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // fallback below
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function reserveGlobalSupabaseSlot(
  minIntervalMs: number,
  callerTag: string
): Promise<{
  slotAtMs: number;
  mode: RateLimitCoordinationMode;
  reservedNextMs: number;
  leaseToken: string | null;
}> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return {
      slotAtMs: Date.now(),
      mode: 'isolate_memory_only',
      reservedNextMs: Date.now() + minIntervalMs,
      leaseToken: null,
    };
  }

  for (let attempt = 0; attempt < CAS_MAX_ATTEMPTS; attempt++) {
    const now = Date.now();
    try {
      const { data: existingRow, error: selectErr } = await supabaseAdmin
        .from('platform_settings')
        .select('value_json')
        .eq('key', RATE_LIMIT_SETTINGS_KEY)
        .maybeSingle();

      if (selectErr) {
        return {
          slotAtMs: now,
          mode: 'isolate_memory_only',
          reservedNextMs: now + minIntervalMs,
          leaseToken: null,
        };
      }

      if (!existingRow) {
        const slotAtMs = now;
        const leaseToken = randomToken();
        const reservedNextMs = slotAtMs + minIntervalMs;
        const initialLease: RateLimitLeaseRecord = {
          next_available_ms: reservedNextMs,
          lease_token: leaseToken,
          last_caller: callerTag,
          updated_at_ms: now,
        };
        const { error: insertErr } = await supabaseAdmin.from('platform_settings').insert({
          key: RATE_LIMIT_SETTINGS_KEY,
          value_json: initialLease,
          updated_at: new Date(now).toISOString(),
        });

        if (!insertErr) {
          return {
            slotAtMs,
            mode: 'global_supabase_cas',
            reservedNextMs,
            leaseToken,
          };
        }
        // Contended insert; retry via CAS update
        await sleep(35 + attempt * 20);
        continue;
      }

      const prev = (existingRow.value_json || {}) as Partial<RateLimitLeaseRecord>;
      const prevNextMs =
        typeof prev.next_available_ms === 'number' && Number.isFinite(prev.next_available_ms)
          ? prev.next_available_ms
          : 0;
      const prevToken = typeof prev.lease_token === 'string' ? prev.lease_token : '';

      const slotAtMs = Math.max(now, prevNextMs);
      // Safety cap: never reserve further than 30s ahead from stale clock data
      const boundedSlotAtMs = Math.min(slotAtMs, now + 30_000);
      const leaseToken = randomToken();
      const reservedNextMs = boundedSlotAtMs + minIntervalMs;
      const nextLease: RateLimitLeaseRecord = {
        next_available_ms: reservedNextMs,
        lease_token: leaseToken,
        last_caller: callerTag,
        updated_at_ms: now,
      };

      const updateQuery = supabaseAdmin
        .from('platform_settings')
        .update({
          value_json: nextLease,
          updated_at: new Date(now).toISOString(),
        })
        .eq('key', RATE_LIMIT_SETTINGS_KEY);

      const { data: updatedRows, error: updateErr } = prevToken
        ? await updateQuery.eq('value_json->>lease_token', prevToken).select('key')
        : await updateQuery.select('key');

      if (updateErr) {
        return {
          slotAtMs: now,
          mode: 'isolate_memory_only',
          reservedNextMs: now + minIntervalMs,
          leaseToken: null,
        };
      }

      if (Array.isArray(updatedRows) && updatedRows.length > 0) {
        return {
          slotAtMs: boundedSlotAtMs,
          mode: 'global_supabase_cas',
          reservedNextMs,
          leaseToken,
        };
      }

      // CAS contention: another isolate grabbed the slot; retry briefly
      await sleep(45 + attempt * 25);
    } catch {
      const errNow = Date.now();
      return {
        slotAtMs: errNow,
        mode: 'isolate_memory_only',
        reservedNextMs: errNow + minIntervalMs,
        leaseToken: null,
      };
    }
  }

  // Fallback after CAS contention: at least wait minIntervalMs in isolate
  const fallbackSlotAt = Date.now() + minIntervalMs;
  return {
    slotAtMs: fallbackSlotAt,
    mode: 'isolate_memory_only',
    reservedNextMs: fallbackSlotAt + minIntervalMs,
    leaseToken: null,
  };
}

/**
 * Monotonically extends the shared Supabase CAS lease floor after a request completes
 * when upstream latency exceeds `minIntervalMs` (preventing cross-isolate bursts).
 */
async function extendGlobalSupabaseLeaseFloor(
  nextAvailableFloorMs: number,
  expectedLeaseToken: string | null,
  callerTag: string
): Promise<void> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !expectedLeaseToken) return;

  try {
    const now = Date.now();
    const nextLease: RateLimitLeaseRecord = {
      next_available_ms: Math.min(nextAvailableFloorMs, now + 30_000),
      lease_token: randomToken(),
      last_caller: `${callerTag}:post_complete`,
      updated_at_ms: now,
    };
    await supabaseAdmin
      .from('platform_settings')
      .update({
        value_json: nextLease,
        updated_at: new Date(now).toISOString(),
      })
      .eq('key', RATE_LIMIT_SETTINGS_KEY)
      .eq('value_json->>lease_token', expectedLeaseToken);
  } catch {
    // Non-fatal: another isolate may have already reserved a newer slot
  }
}

/**
 * Parses `Retry-After` HTTP header (numeric seconds or HTTP-date) and/or JSON
 * error body (`retry_after_ms`, `detail.retry_after_ms`, `retry_after`) into a
 * bounded positive backoff duration in milliseconds.
 */
export function parseFreeAstroRetryAfterMs(params: {
  retryAfterHeader?: string | null;
  body?: unknown;
  fallbackMs: number;
}): number {
  const fallback = Math.max(1000, Math.min(30_000, Math.round(params.fallbackMs)));
  const candidates: number[] = [];

  const hdr = typeof params.retryAfterHeader === 'string' ? params.retryAfterHeader.trim() : '';
  if (hdr) {
    const secNum = Number(hdr);
    if (Number.isFinite(secNum) && secNum > 0) {
      candidates.push(Math.round(secNum * 1000));
    } else {
      const parsedDateMs = Date.parse(hdr);
      if (Number.isFinite(parsedDateMs)) {
        const deltaMs = parsedDateMs - Date.now();
        if (deltaMs > 0) candidates.push(Math.round(deltaMs));
      }
    }
  }

  const readBodyRetryMs = (obj: unknown): number | null => {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    const rec = obj as Record<string, unknown>;
    const rawMs = Number(rec.retry_after_ms ?? NaN);
    if (Number.isFinite(rawMs) && rawMs > 0) return Math.round(rawMs);
    const rawSec = Number(rec.retry_after ?? NaN);
    if (Number.isFinite(rawSec) && rawSec > 0) return Math.round(rawSec * 1000);
    if (rec.detail && typeof rec.detail === 'object') {
      return readBodyRetryMs(rec.detail);
    }
    return null;
  };

  const bodyMs = readBodyRetryMs(params.body);
  if (bodyMs !== null && bodyMs > 0) {
    candidates.push(bodyMs);
  }

  if (candidates.length === 0) return fallback;
  const maxCandidate = Math.max(...candidates);
  return Math.max(1000, Math.min(30_000, maxCandidate));
}

/**
 * Reserves the next available outbound FreeAstroAPI dispatch slot across both
 * isolate-level concurrency (strict FIFO serialization chain) and distributed
 * Cloudflare Worker isolates, executes `fn` inside a `try/finally` boundary that
 * advances the rate floor *after* upstream completion/failure, and returns wait telemetry.
 */
export async function coordinateFreeAstroApiSlot<T>(
  fn: () => Promise<T>,
  options?: {
    minIntervalMs?: number;
    callerTag?: string;
  }
): Promise<{ result: T; slot: CoordinatedSlotResult }> {
  const minIntervalMs =
    typeof options?.minIntervalMs === 'number' && options.minIntervalMs >= 0
      ? options.minIntervalMs
      : DEFAULT_MIN_INTERVAL_MS;
  const callerTag = options?.callerTag || 'shared';

  const prevChain = isolateSlotChain;
  let releaseChain!: () => void;
  isolateSlotChain = new Promise<void>((resolve) => {
    releaseChain = resolve;
  });
  await prevChain;

  try {
    const enterMs = Date.now();
    const globalRes = await reserveGlobalSupabaseSlot(minIntervalMs, callerTag);
    const now = Date.now();
    const reservedAtMs = Math.max(now, globalRes.slotAtMs, isolateNextAvailableMs);
    const waitMs = Math.max(0, reservedAtMs - now);
    if (waitMs > 0) {
      await sleep(waitMs);
    }
    const dispatchedAtMs = Date.now();
    isolateNextAvailableMs = Math.max(
      isolateNextAvailableMs,
      minIntervalMs > 0 ? dispatchedAtMs + minIntervalMs : dispatchedAtMs
    );

    let completedAtMs = dispatchedAtMs;
    try {
      const result = await fn();
      completedAtMs = Date.now();
      return {
        result,
        slot: {
          waitedMs: Math.max(0, dispatchedAtMs - enterMs),
          coordinationMode: globalRes.mode,
          dispatchedAtMs,
        },
      };
    } catch (err) {
      completedAtMs = Date.now();
      throw err;
    } finally {
      const postCompleteFloorMs =
        minIntervalMs > 0 ? completedAtMs + minIntervalMs : completedAtMs;
      isolateNextAvailableMs = Math.max(isolateNextAvailableMs, postCompleteFloorMs);
      if (
        minIntervalMs > 0 &&
        globalRes.mode === 'global_supabase_cas' &&
        postCompleteFloorMs > globalRes.reservedNextMs
      ) {
        await extendGlobalSupabaseLeaseFloor(
          postCompleteFloorMs,
          globalRes.leaseToken,
          callerTag
        );
      }
    }
  } finally {
    releaseChain();
  }
}

/**
 * Pushes the provider-wide next-available timestamp forward when FreeAstroAPI returns HTTP 429.
 */
export async function reportFreeAstroApi429Backoff(backoffMs: number): Promise<void> {
  const boundedBackoff = Math.min(30_000, Math.max(1000, Math.round(backoffMs)));
  const pushedUntil = Date.now() + boundedBackoff;
  isolateNextAvailableMs = Math.max(isolateNextAvailableMs, pushedUntil);

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return;

  try {
    const { data: existingRow } = await supabaseAdmin
      .from('platform_settings')
      .select('value_json')
      .eq('key', RATE_LIMIT_SETTINGS_KEY)
      .maybeSingle();

    const prev = (existingRow?.value_json || {}) as Partial<RateLimitLeaseRecord>;
    const nextMs = Math.max(pushedUntil, Number(prev.next_available_ms || 0));
    const record: RateLimitLeaseRecord = {
      next_available_ms: nextMs,
      lease_token: randomToken(),
      last_caller: '429_backoff',
      updated_at_ms: Date.now(),
    };

    if (existingRow) {
      await supabaseAdmin
        .from('platform_settings')
        .update({
          value_json: record,
          updated_at: new Date().toISOString(),
        })
        .eq('key', RATE_LIMIT_SETTINGS_KEY);
    } else {
      await supabaseAdmin.from('platform_settings').insert({
        key: RATE_LIMIT_SETTINGS_KEY,
        value_json: record,
        updated_at: new Date().toISOString(),
      });
    }
  } catch {
    // Non-fatal; isolate backoff already applied
  }
}

function pruneStaleIsolateLocks(now: number): boolean {
  let prunedAny = false;
  for (const [id, entry] of activeIsolateDiagnosticLocks.entries()) {
    if (entry.expiresAtMs <= now || now - entry.heartbeatAtMs > STALE_HEARTBEAT_MS) {
      activeIsolateDiagnosticLocks.delete(id);
      prunedAny = true;
    }
  }
  return prunedAny;
}

function isLockStaleOrReleased(prev: Partial<DiagnosticLockRecord>, now: number): boolean {
  const prevLockId = typeof prev.lock_id === 'string' ? prev.lock_id.trim() : '';
  if (!prevLockId || prev.status === 'released') return true;
  const prevExpires = Number(prev.expires_at_ms || 0);
  if (!Number.isFinite(prevExpires) || prevExpires <= now) return true;
  const prevHeartbeat = Number(prev.heartbeat_at_ms || 0);
  if (Number.isFinite(prevHeartbeat) && prevHeartbeat > 0 && now - prevHeartbeat > STALE_HEARTBEAT_MS) {
    return true;
  }
  return false;
}

export interface AcquireV2DiagnosticLockParams {
  adminUserId: string;
  profileId: string;
  sessionId?: string | null;
  provider?: string;
  allowSameSessionResume?: boolean;
  lockTtlMs?: number;
}

export interface AcquireV2DiagnosticLockResult {
  acquired: boolean;
  lockId: string | null;
  recoveredStaleLock?: boolean;
  retryAfterMs?: number;
  code?: 'DIAGNOSTIC_RUN_IN_PROGRESS' | 'SAME_SESSION_BATCH_IN_PROGRESS';
  reason?: string;
}

export async function acquireV2DiagnosticRunLock(
  params: AcquireV2DiagnosticLockParams
): Promise<AcquireV2DiagnosticLockResult> {
  const requestedSessionId =
    typeof params.sessionId === 'string' && params.sessionId.trim()
      ? params.sessionId.trim()
      : null;
  const provider = params.provider || 'freeastroapi';
  const ttlMs = Math.max(10_000, params.lockTtlMs ?? LOCK_TTL_MS);

  // Brief settle retry if the same session's previous batch is still flushing its release
  const maxIsolateChecks = requestedSessionId ? 3 : 1;
  let recoveredIsolateStale = false;

  for (let check = 0; check < maxIsolateChecks; check++) {
    const now = currentNowMs();
    if (pruneStaleIsolateLocks(now)) {
      recoveredIsolateStale = true;
    }

    const activeEntries = Array.from(activeIsolateDiagnosticLocks.values());
    if (activeEntries.length === 0) break;

    const sameSessionEntry = requestedSessionId
      ? activeEntries.find((e) => e.sessionId === requestedSessionId)
      : undefined;
    const otherEntry = activeEntries.find(
      (e) => !requestedSessionId || e.sessionId !== requestedSessionId
    );

    if (otherEntry) {
      const remainingMs = Math.max(2000, otherEntry.expiresAtMs - now);
      return {
        acquired: false,
        lockId: null,
        retryAfterMs: remainingMs,
        code: 'DIAGNOSTIC_RUN_IN_PROGRESS',
        reason: `Another V2 Engine diagnostic run (${otherEntry.provider}) is currently in progress. Please wait for it to finish.`,
      };
    }

    if (sameSessionEntry) {
      const hbAgeMs = now - sameSessionEntry.heartbeatAtMs;
      const canTakeover =
        params.allowSameSessionResume && hbAgeMs >= SAME_SESSION_ACTIVE_HEARTBEAT_MS;
      if (canTakeover) {
        activeIsolateDiagnosticLocks.delete(sameSessionEntry.lockId);
        recoveredIsolateStale = true;
        break;
      }
      if (check < maxIsolateChecks - 1) {
        await sleep(300);
        continue;
      }
      return {
        acquired: false,
        lockId: null,
        retryAfterMs: 3500,
        code: 'SAME_SESSION_BATCH_IN_PROGRESS',
        reason: `Batch for diagnostic session ${requestedSessionId} is still finishing. Retrying momentarily.`,
      };
    }
  }

  const lockId = randomToken();
  const nowInitial = currentNowMs();
  const isolateEntry: IsolateLockEntry = {
    lockId,
    ownerId: params.adminUserId,
    profileId: params.profileId,
    sessionId: requestedSessionId,
    provider,
    expiresAtMs: nowInitial + ttlMs,
    heartbeatAtMs: nowInitial,
  };
  activeIsolateDiagnosticLocks.set(lockId, isolateEntry);

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return {
      acquired: true,
      lockId,
      ...(recoveredIsolateStale ? { recoveredStaleLock: true } : {}),
    };
  }

  try {
    const maxAttempts = requestedSessionId ? 4 : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const now = currentNowMs();
      const { data: existingRow } = await supabaseAdmin
        .from('platform_settings')
        .select('value_json')
        .eq('key', DIAGNOSTIC_LOCK_SETTINGS_KEY)
        .maybeSingle();

      const lockRecord: DiagnosticLockRecord = {
        lock_id: lockId,
        owner_id: params.adminUserId,
        profile_id: params.profileId,
        session_id: requestedSessionId,
        provider,
        status: 'running',
        expires_at_ms: now + ttlMs,
        heartbeat_at_ms: now,
        acquired_at_iso: new Date(now).toISOString(),
        released_at_iso: null,
      };

      if (!existingRow) {
        const { error: insErr } = await supabaseAdmin.from('platform_settings').insert({
          key: DIAGNOSTIC_LOCK_SETTINGS_KEY,
          value_json: lockRecord,
          updated_at: new Date(now).toISOString(),
        });
        if (insErr) {
          if (attempt < maxAttempts - 1) {
            await sleep(250);
            continue;
          }
          activeIsolateDiagnosticLocks.delete(lockId);
          return {
            acquired: false,
            lockId: null,
            retryAfterMs: 4000,
            code: 'DIAGNOSTIC_RUN_IN_PROGRESS',
            reason:
              'Another V2 Engine diagnostic run is currently acquiring provider data. Please retry in a few seconds.',
          };
        }
        return {
          acquired: true,
          lockId,
          ...(recoveredIsolateStale ? { recoveredStaleLock: true } : {}),
        };
      }

      const prev = (existingRow.value_json || {}) as Partial<DiagnosticLockRecord>;
      const prevLockId = typeof prev.lock_id === 'string' ? prev.lock_id : '';
      const prevSessionId =
        typeof prev.session_id === 'string' && prev.session_id.trim()
          ? prev.session_id.trim()
          : null;
      const prevHeartbeat = Number(prev.heartbeat_at_ms || 0);
      const staleOrReleased = isLockStaleOrReleased(prev, now);
      const sameSession = Boolean(requestedSessionId && prevSessionId === requestedSessionId);

      if (!staleOrReleased) {
        if (!sameSession) {
          activeIsolateDiagnosticLocks.delete(lockId);
          return {
            acquired: false,
            lockId: null,
            retryAfterMs: Math.max(3000, Math.min(20_000, Number(prev.expires_at_ms || now) - now)),
            code: 'DIAGNOSTIC_RUN_IN_PROGRESS',
            reason: `Another V2 Engine diagnostic run (${prev.provider || 'active'}) is currently in progress across the server. Please wait for it to complete.`,
          };
        }

        // Same session still shows a live row: allow brief wait for release or takeover if manual resume & stale heartbeat
        const hbAgeMs = prevHeartbeat > 0 ? now - prevHeartbeat : STALE_HEARTBEAT_MS + 1;
        const canTakeoverSameSession =
          params.allowSameSessionResume &&
          prev.owner_id === params.adminUserId &&
          hbAgeMs >= SAME_SESSION_ACTIVE_HEARTBEAT_MS;

        if (!canTakeoverSameSession) {
          if (attempt < maxAttempts - 1) {
            await sleep(350);
            continue;
          }
          activeIsolateDiagnosticLocks.delete(lockId);
          return {
            acquired: false,
            lockId: null,
            retryAfterMs: 3500,
            code: 'SAME_SESSION_BATCH_IN_PROGRESS',
            reason:
              'The previous batch for this diagnostic session is still completing on the server. Retrying shortly.',
          };
        }
      }

      const recoveredStale =
        recoveredIsolateStale ||
        Boolean(prevLockId && prev.status !== 'released' && (staleOrReleased || sameSession));

      const updateQuery = supabaseAdmin
        .from('platform_settings')
        .update({
          value_json: lockRecord,
          updated_at: new Date(now).toISOString(),
        })
        .eq('key', DIAGNOSTIC_LOCK_SETTINGS_KEY);

      const { data: updatedRows, error: updErr } = prevLockId
        ? await updateQuery.eq('value_json->>lock_id', prevLockId).select('key')
        : await updateQuery.select('key');

      if (updErr || !Array.isArray(updatedRows) || updatedRows.length === 0) {
        if (attempt < maxAttempts - 1) {
          await sleep(250);
          continue;
        }
        activeIsolateDiagnosticLocks.delete(lockId);
        return {
          acquired: false,
          lockId: null,
          retryAfterMs: 4000,
          code: 'DIAGNOSTIC_RUN_IN_PROGRESS',
          reason:
            'Concurrent V2 Engine diagnostic submission detected. Please wait for the active run to complete.',
        };
      }

      return {
        acquired: true,
        lockId,
        ...(recoveredStale ? { recoveredStaleLock: true } : {}),
      };
    }

    activeIsolateDiagnosticLocks.delete(lockId);
    return {
      acquired: false,
      lockId: null,
      retryAfterMs: 4000,
      code: 'DIAGNOSTIC_RUN_IN_PROGRESS',
      reason: 'Unable to acquire V2 diagnostic execution lock after retries.',
    };
  } catch {
    return { acquired: true, lockId };
  }
}

export async function renewV2DiagnosticRunLock(params: {
  lockId: string | null;
  sessionId?: string | null;
  extendMs?: number;
}): Promise<boolean> {
  if (!params.lockId) return false;
  const now = currentNowMs();
  const extendMs = Math.max(10_000, params.extendMs ?? LOCK_TTL_MS);

  const memEntry = activeIsolateDiagnosticLocks.get(params.lockId);
  if (memEntry) {
    memEntry.heartbeatAtMs = now;
    memEntry.expiresAtMs = now + extendMs;
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return Boolean(memEntry);

  try {
    const { data: existingRow } = await supabaseAdmin
      .from('platform_settings')
      .select('value_json')
      .eq('key', DIAGNOSTIC_LOCK_SETTINGS_KEY)
      .maybeSingle();

    const prev = (existingRow?.value_json || {}) as Partial<DiagnosticLockRecord>;
    if (prev.lock_id !== params.lockId || prev.status === 'released') {
      return false;
    }

    const renewed: DiagnosticLockRecord = {
      lock_id: params.lockId,
      owner_id: String(prev.owner_id || ''),
      profile_id: String(prev.profile_id || ''),
      session_id: params.sessionId ?? prev.session_id ?? null,
      provider: String(prev.provider || 'astroway'),
      status: 'running',
      expires_at_ms: now + extendMs,
      heartbeat_at_ms: now,
      acquired_at_iso: String(prev.acquired_at_iso || new Date(now).toISOString()),
      released_at_iso: null,
    };

    const { data: updatedRows, error } = await supabaseAdmin
      .from('platform_settings')
      .update({
        value_json: renewed,
        updated_at: new Date(now).toISOString(),
      })
      .eq('key', DIAGNOSTIC_LOCK_SETTINGS_KEY)
      .eq('value_json->>lock_id', params.lockId)
      .select('key');

    return !error && Array.isArray(updatedRows) && updatedRows.length > 0;
  } catch {
    return Boolean(memEntry);
  }
}

export async function releaseV2DiagnosticRunLock(params: {
  adminUserId: string;
  profileId: string;
  lockId: string | null;
  sessionId?: string | null;
}): Promise<void> {
  if (params.lockId) {
    activeIsolateDiagnosticLocks.delete(params.lockId);
  }
  if (!params.lockId) return;

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return;

  const now = currentNowMs();
  try {
    const releasedRecord: DiagnosticLockRecord = {
      lock_id: '',
      owner_id: params.adminUserId,
      profile_id: params.profileId,
      session_id: params.sessionId ?? null,
      provider: '',
      status: 'released',
      expires_at_ms: 0,
      heartbeat_at_ms: now,
      acquired_at_iso: '',
      released_at_iso: new Date(now).toISOString(),
    };
    await supabaseAdmin
      .from('platform_settings')
      .update({
        value_json: releasedRecord,
        updated_at: new Date(now).toISOString(),
      })
      .eq('key', DIAGNOSTIC_LOCK_SETTINGS_KEY)
      .eq('value_json->>lock_id', params.lockId);
  } catch {
    // TTL + stale heartbeat safety expiry handles stale lock if release fails
  }
}

