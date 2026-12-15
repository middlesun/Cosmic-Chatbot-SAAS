/**
 * Targeted Operational Correctness & Security Verification Suite (`scripts/verifyOperationalFixes.ts`)
 *
 * Offline verification of OPS-004, OPS-005, OPS-006, OPS-007, OPS-008, OPS-009, and OPS-014
 * against the actual production modules (0 live paid API calls, 0 live DB mutations).
 *
 * Usage:
 *   npx tsx scripts/verifyOperationalFixes.ts
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  createSupabaseAdminClient,
  setSupabaseAdminOverrideForTest,
} from '../server/lib/supabaseAdmin';
import {
  bridgeSavedProfileToV2Chart,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  computeProfileAnalyticalRevisions,
  invalidateProfileChartIntelligenceCache,
  resolveProfileAnalyticalUpdatedAt,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  setCachedSnapshotRecord,
  setNatalPipelineObserverForTest,
  utf8JsonByteLength,
  type ChartIntelligenceSnapshotRecord,
} from '../server/services/chartIntelligence';
import {
  loadOverviewSnapshotSelectively,
  setSnapshotStoreSupabaseOverrideForTest,
} from '../server/services/chartIntelligenceSnapshotStore';
import { createSupabaseToolkitRepository } from '../server/services/orchestration/supabaseToolkitRepo';
import { createAnalyticalToolkitGateway } from '../server/services/analyticalToolkit/gateway';
import {
  isSnapshotPendingError,
  resolveOrBridgeSnapshotBundle,
} from '../server/services/analyticalToolkit/v2UpgradeBridge';
import { buildTimingRadarForProfile } from '../server/services/timingRadar';
import intelligenceRouter, { hasWarmFullNatalBundle } from '../server/routes/intelligence';
import profilesRouter from '../server/routes/profiles';
import { runWithWaitUntil } from '../server/lib/backgroundTask';
import {
  getPrepQueueBinding,
  notifyPreparationQueueWakeup,
  resetPrepQueueProducerStateForTests,
  setPrepQueueBinding,
  type PrepQueueBinding,
  type PrepQueueWakeupMessage,
} from '../server/lib/prepQueueProducer';
import {
  claimJobByProfile,
  enqueueMissingProfilePreparations,
  handlePreparationQueueSignal,
  persistWorkerCanonicalLayerA,
  runBoundedCronRecoverySweep,
} from '../server/services/preparationJobProcessor';
import {
  claimJob,
  computeRetryBackoffMinutes,
  markJobFailed,
  processJob,
  syncActiveBundleVersion,
} from './runPreparationWorker';
import workerMain, { resetWorkerStateForTests } from '../worker';
import workerPrep, {
  resetPrepWorkerStateForTests,
  setPrepWorkerSupabaseOverrideForTest,
  type CfMessage,
  type CfMessageBatch,
  type CfScheduledController,
  type PrepQueueMessageBody,
} from '../worker.prep';
import {
  timestampsEqual,
  type BackfillProfileRow,
} from './lib/snapshotArtifactBuilder';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import type { CompiledChartData } from '../server/services/chartCompiler';
import {
  computeSlowPlanetTransitPairs,
  computeWesternDailyTransits,
  type PlanetPosition,
} from '../server/services/jyotishMath';
import {
  getOrFetchDailyTransits,
  resetDailyTransitsCacheForTests,
  setDailyTransitsErrorOverrideForTest,
} from '../server/services/dailyTransitsService';
import {
  getFreeAstroRateMs,
  isFreeAstroApiConfigured,
} from '../server/services/astrologyProviders/freeAstroApiAdapter';
import {
  coordinateFreeAstroApiSlot,
  parseFreeAstroRetryAfterMs,
  reportFreeAstroApi429Backoff,
  resetFreeAstroApiRateLimiterForTests,
} from '../server/services/astrologyProviders/freeAstroApiRateLimiter';
import { isAstrologyProviderEnvConfigured } from '../server/services/astrologyProviders/registry';
import { getFreeAstroApiKey } from '../server/services/v2Engine/secretEnv';
import {
  acquireCanonicalLayerAIfNeeded,
  assessCanonicalLayerARecord,
  CANONICAL_REQUIRED_V2_ENDPOINTS,
  getV2FreeAstroRateWaitMs,
} from '../server/services/v2Engine/acquisition';
import { resolveCanonicalBirthInstant } from '../server/services/v2Engine/birthInstant';
import { compileV2FoundationalChart } from '../server/services/v2Engine/compiler';
import {
  compileCanonicalStrengthEngine,
  evaluateCanonicalStrengthSelectionPolicy,
  resolveCanonicalStrengthInputs,
} from '../server/services/v2Engine/canonicalStrength';
import { prepareLayerCAnalyticalInput } from '../server/services/v2Engine/layerCContract';
import { getNakshatraAndSubs, normalizeDeg, SIGNS } from '../server/services/jyotishMath';
import { computeIndependentAstronomicalReference } from '../server/services/v2Engine/verifier';
import { createExpressApp } from '../server/app';

interface QueueRow {
  id: string;
  profile_id: string;
  user_id: string;
  profile_updated_at: string;
  engine_bundle_version: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  attempts: number;
  max_attempts: number;
  error_message: string | null;
  locked_at: string | null;
  locked_by: string | null;
  next_retry_at: string;
  created_at: string;
  updated_at: string;
}

/**
 * In-memory Supabase adapter faithfully replicating Migration 031 SQL semantics
 * (JWT role checks, backoff predicate, post-increment attempts, expired lease reconciliation,
 * `apply_worker_profile_repair` optimistic lock + trigger suppression, narrowed trigger columns).
 */
function createInMemorySupabaseState(initialNowMs = Date.parse('2026-12-08T10:00:00.000Z')) {
  let nowMs = initialNowMs;
  let triggerEnqueueCount = 0;
  let jwtRole: 'service_role' | 'authenticated' | 'anon' | null = 'service_role';
  let simulatePre039Schema = false;

  const configRows = new Map<string, { config_key: string; active_bundle_version: string; updated_at: string }>([
    [
      'default',
      {
        config_key: 'default',
        active_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
        updated_at: new Date(nowMs).toISOString(),
      },
    ],
  ]);
  const users = new Map<string, Record<string, unknown>>();
  const profiles = new Map<string, Record<string, unknown>>();
  const queue = new Map<string, QueueRow>();
  const snapshots = new Map<string, Record<string, unknown>>();
  const temporalSnapshots = new Map<string, Record<string, unknown>>();
  const dailyTransits = new Map<string, Record<string, unknown>>();
  const platformSettings = new Map<string, Record<string, unknown>>();
  const conversations = new Map<string, Record<string, unknown>>();
  const customPrompts = new Map<string, Record<string, unknown>>();
  const reportOrders = new Map<string, Record<string, unknown>>();

  const applyFilters = (
    rows: Record<string, unknown>[],
    filters: Array<{ op: 'eq' | 'is' | 'not_is' | 'in'; col: string; val: unknown }>
  ) =>
    rows.filter((r) =>
      filters.every((f) => {
        if (f.op === 'eq') {
          if (f.col === 'updated_at' && typeof r[f.col] === 'string' && typeof f.val === 'string') {
            return timestampsEqual(r[f.col] as string, f.val);
          }
          return r[f.col] === f.val;
        }
        if (f.op === 'in') {
          return f.val instanceof Set && f.val.has(r[f.col]);
        }
        if (f.op === 'is') return (r[f.col] ?? null) === f.val;
        if (f.op === 'not_is') return (r[f.col] ?? null) !== f.val;
        return true;
      })
    );

  const applyProfileTriggers = (
    op: 'INSERT' | 'UPDATE',
    oldRow: Record<string, unknown> | null,
    newRow: Record<string, unknown>,
    skipEnqueue: boolean
  ) => {
    // Migration 039: invalidate stale canonical_layer_a_json whenever birth inputs change
    if (op === 'UPDATE' && oldRow && !simulatePre039Schema) {
      const birthChanged =
        oldRow.birth_date !== newRow.birth_date ||
        oldRow.birth_time !== newRow.birth_time ||
        oldRow.latitude !== newRow.latitude ||
        oldRow.longitude !== newRow.longitude ||
        oldRow.timezone_offset !== newRow.timezone_offset;
      if (birthChanged && oldRow.canonical_layer_a_json === newRow.canonical_layer_a_json) {
        newRow.canonical_layer_a_json = null;
      }
    }

    // Migration 038: maintain analytical_updated_at cleanly (never bump on metadata or canonical_layer_a_json-only writes)
    if (op === 'INSERT') {
      if (newRow.analytical_updated_at === undefined) {
        newRow.analytical_updated_at =
          newRow.updated_at ?? newRow.created_at ?? new Date(nowMs).toISOString();
      }
    } else if (op === 'UPDATE' && oldRow) {
      const analyticalChanged =
        oldRow.chart_json !== newRow.chart_json ||
        oldRow.birth_date !== newRow.birth_date ||
        oldRow.birth_time !== newRow.birth_time ||
        oldRow.latitude !== newRow.latitude ||
        oldRow.longitude !== newRow.longitude ||
        oldRow.timezone_offset !== newRow.timezone_offset ||
        (oldRow.is_activated !== newRow.is_activated && Boolean(newRow.is_activated) === true);
      if (skipEnqueue) {
        newRow.analytical_updated_at =
          newRow.updated_at ?? oldRow.analytical_updated_at ?? new Date(nowMs).toISOString();
      } else if (analyticalChanged) {
        if (newRow.updated_at === oldRow.updated_at) {
          newRow.updated_at = new Date(nowMs).toISOString();
        }
        newRow.analytical_updated_at = newRow.updated_at ?? new Date(nowMs).toISOString();
      } else {
        newRow.analytical_updated_at =
          oldRow.analytical_updated_at ?? oldRow.updated_at ?? oldRow.created_at ?? new Date(nowMs).toISOString();
      }
    }

    maybeRunEnqueueTrigger(op, oldRow, newRow, skipEnqueue);
  };

  const maybeRunEnqueueTrigger = (
    op: 'INSERT' | 'UPDATE',
    oldRow: Record<string, unknown> | null,
    newRow: Record<string, unknown>,
    skipEnqueue: boolean
  ) => {
    if (skipEnqueue) return;
    if (newRow.chart_json == null) return;
    let shouldEnqueue = op === 'INSERT';
    if (op === 'UPDATE' && oldRow) {
      shouldEnqueue =
        oldRow.chart_json !== newRow.chart_json ||
        oldRow.birth_date !== newRow.birth_date ||
        oldRow.birth_time !== newRow.birth_time ||
        oldRow.latitude !== newRow.latitude ||
        oldRow.longitude !== newRow.longitude ||
        oldRow.timezone_offset !== newRow.timezone_offset ||
        (oldRow.is_activated !== newRow.is_activated && Boolean(newRow.is_activated) === true);
    }
    if (!shouldEnqueue) return;
    triggerEnqueueCount += 1;
    const bundleVersion =
      configRows.get('default')?.active_bundle_version || CHART_INTELLIGENCE_BUNDLE_VERSION;
    const existing = Array.from(queue.values()).find(
      (q) => q.profile_id === newRow.id && q.engine_bundle_version === bundleVersion
    );
    const nowIso = new Date(nowMs).toISOString();
    const id = existing?.id ?? `job_${queue.size + 1}`;
    queue.set(id, {
      id,
      profile_id: String(newRow.id),
      user_id: String(newRow.user_id),
      profile_updated_at: String(newRow.analytical_updated_at || newRow.updated_at || nowIso),
      engine_bundle_version: bundleVersion,
      status: 'pending',
      attempts: 0,
      max_attempts: 5,
      error_message: null,
      locked_at: null,
      locked_by: null,
      next_retry_at: nowIso,
      created_at: existing?.created_at ?? nowIso,
      updated_at: nowIso,
    });
  };

  const getStore = (table: string): Map<string, Record<string, unknown>> => {
    if (table === 'users') return users;
    if (table === 'profiles') return profiles;
    if (table === 'profile_preparation_queue') return queue as unknown as Map<string, Record<string, unknown>>;
    if (table === 'profile_analytical_snapshots') return snapshots;
    if (table === 'profile_temporal_snapshots') return temporalSnapshots;
    if (table === 'preparation_engine_config') return configRows as unknown as Map<string, Record<string, unknown>>;
    if (table === 'daily_transits') return dailyTransits;
    if (table === 'platform_settings') return platformSettings;
    if (table === 'conversations') return conversations;
    if (table === 'custom_prompts') return customPrompts;
    if (table === 'report_orders') return reportOrders;
    throw new Error(`Unsupported mock table: ${table}`);
  };

  const client = {
    auth: {
      async getUser(token: string) {
        const userId = token.replace(/^token-/, '');
        const u = users.get(userId);
        if (!u) return { data: { user: null }, error: { message: 'invalid token' } };
        return {
          data: {
            user: {
              id: u.id,
              email: u.email,
              user_metadata: {},
            },
          },
          error: null,
        };
      },
    },
    async rpc(fnName: string, args: Record<string, unknown>) {
      if (fnName === 'claim_next_preparation_job') {
        if (jwtRole && jwtRole !== 'service_role') {
          return {
            data: null,
            error: { code: '42501', message: 'permission denied for function claim_next_preparation_job' },
          };
        }
        const workerId = String(args.p_worker_id || '').trim();
        const bundleVersion = String(args.p_bundle_version || '').trim();
        if (!workerId || !bundleVersion) {
          return { data: null, error: { code: '22023', message: 'invalid parameter' } };
        }
        const leaseSec = Math.max(30, Number(args.p_lease_duration_sec ?? 300));
        const leaseCutoff = nowMs - leaseSec * 1000;

        // Reconcile expired max-attempt processing rows
        for (const q of queue.values()) {
          if (
            q.engine_bundle_version === bundleVersion &&
            q.status === 'processing' &&
            q.locked_at &&
            Date.parse(q.locked_at) < leaseCutoff &&
            q.attempts >= q.max_attempts
          ) {
            q.status = 'failed';
            q.error_message = q.error_message || 'Lease expired after reaching max_attempts';
            q.locked_at = null;
            q.locked_by = null;
            q.updated_at = new Date(nowMs).toISOString();
          }
        }

        const eligible = Array.from(queue.values())
          .filter((q) => {
            if (q.engine_bundle_version !== bundleVersion) return false;
            if (q.attempts >= q.max_attempts) return false;
            if (q.status === 'pending' && Date.parse(q.next_retry_at) <= nowMs) return true;
            if (q.status === 'processing' && q.locked_at && Date.parse(q.locked_at) < leaseCutoff)
              return true;
            if (q.status === 'failed' && Date.parse(q.next_retry_at) <= nowMs) return true;
            return false;
          })
          .sort(
            (a, b) =>
              Date.parse(a.next_retry_at) - Date.parse(b.next_retry_at) ||
              Date.parse(a.created_at) - Date.parse(b.created_at)
          );

        if (eligible.length === 0) return { data: [], error: null };
        const chosen = eligible[0];
        chosen.status = 'processing';
        chosen.locked_at = new Date(nowMs).toISOString();
        chosen.locked_by = workerId;
        chosen.attempts += 1;
        chosen.updated_at = new Date(nowMs).toISOString();

        return {
          data: [
            {
              job_id: chosen.id,
              profile_id: chosen.profile_id,
              user_id: chosen.user_id,
              profile_updated_at: chosen.profile_updated_at,
              engine_bundle_version: chosen.engine_bundle_version,
              attempts: chosen.attempts,
            },
          ],
          error: null,
        };
      }

      if (fnName === 'claim_preparation_job_by_profile') {
        if (jwtRole && jwtRole !== 'service_role') {
          return {
            data: null,
            error: {
              code: '42501',
              message: 'permission denied for function claim_preparation_job_by_profile',
            },
          };
        }
        const workerId = String(args.p_worker_id || '').trim();
        const profileId = String(args.p_profile_id || '').trim();
        const bundleVersion = String(args.p_bundle_version || '').trim();
        if (!workerId || !profileId || !bundleVersion) {
          return { data: null, error: { code: '22023', message: 'invalid parameter' } };
        }
        const leaseSec = Math.max(30, Number(args.p_lease_duration_sec ?? 300));
        const leaseCutoff = nowMs - leaseSec * 1000;

        for (const q of queue.values()) {
          if (
            q.profile_id === profileId &&
            q.engine_bundle_version === bundleVersion &&
            q.status === 'processing' &&
            q.locked_at &&
            Date.parse(q.locked_at) < leaseCutoff &&
            q.attempts >= q.max_attempts
          ) {
            q.status = 'failed';
            q.error_message = q.error_message || 'Lease expired after reaching max_attempts';
            q.locked_at = null;
            q.locked_by = null;
            q.updated_at = new Date(nowMs).toISOString();
          }
        }

        const chosen = Array.from(queue.values()).find((q) => {
          if (q.profile_id !== profileId || q.engine_bundle_version !== bundleVersion) return false;
          if (q.attempts >= q.max_attempts) return false;
          if (q.status === 'pending' && Date.parse(q.next_retry_at) <= nowMs) return true;
          if (q.status === 'processing' && q.locked_at && Date.parse(q.locked_at) < leaseCutoff)
            return true;
          if (q.status === 'failed' && Date.parse(q.next_retry_at) <= nowMs) return true;
          return false;
        });

        if (!chosen) return { data: [], error: null };
        chosen.status = 'processing';
        chosen.locked_at = new Date(nowMs).toISOString();
        chosen.locked_by = workerId;
        chosen.attempts += 1;
        chosen.updated_at = new Date(nowMs).toISOString();

        return {
          data: [
            {
              job_id: chosen.id,
              profile_id: chosen.profile_id,
              user_id: chosen.user_id,
              profile_updated_at: chosen.profile_updated_at,
              engine_bundle_version: chosen.engine_bundle_version,
              attempts: chosen.attempts,
              max_attempts: chosen.max_attempts,
            },
          ],
          error: null,
        };
      }

      if (fnName === 'enqueue_missing_profile_preparations') {
        if (jwtRole && jwtRole !== 'service_role') {
          return {
            data: null,
            error: {
              code: '42501',
              message: 'permission denied for function enqueue_missing_profile_preparations',
            },
          };
        }
        const bundleVersion = String(args.p_bundle_version || '').trim();
        if (!bundleVersion) {
          return { data: null, error: { code: '22023', message: 'invalid parameter' } };
        }
        const limit = Math.min(100, Math.max(1, Number(args.p_limit ?? 20)));
        const nowIso = new Date(nowMs).toISOString();

        const candidates = Array.from(profiles.values())
          .filter((p) => {
            if (p.is_activated !== true || p.chart_json == null) return false;
            const profUpdatedAt = String(p.analytical_updated_at || p.updated_at || p.created_at || nowIso);
            const profMs = Date.parse(profUpdatedAt);
            const hasFreshSnapshot = Array.from(snapshots.values()).some((s) => {
              if (s.profile_id !== p.id || s.engine_bundle_version !== bundleVersion) return false;
              const prov = (s.dataset_provenance_json ?? {}) as Record<string, unknown>;
              const snapUpdatedAt =
                typeof prov.profileUpdatedAt === 'string' ? prov.profileUpdatedAt : '';
              if (!snapUpdatedAt) return false;
              const snapMs = Date.parse(snapUpdatedAt);
              if (Number.isFinite(snapMs) && Number.isFinite(profMs)) {
                return snapMs >= profMs;
              }
              return timestampsEqual(snapUpdatedAt, profUpdatedAt);
            });
            if (hasFreshSnapshot) return false;

            const existingJob = Array.from(queue.values()).find(
              (q) => q.profile_id === p.id && q.engine_bundle_version === bundleVersion
            );
            if (existingJob && ['pending', 'processing', 'failed'].includes(existingJob.status)) {
              return false;
            }
            return true;
          })
          .sort((a, b) =>
            String(b.analytical_updated_at || b.updated_at || b.created_at || '').localeCompare(
              String(a.analytical_updated_at || a.updated_at || a.created_at || '')
            )
          )
          .slice(0, limit);

        let enqueued = 0;
        for (const p of candidates) {
          const profUpdatedAt = String(p.analytical_updated_at || p.updated_at || p.created_at || nowIso);
          const existing = Array.from(queue.values()).find(
            (q) => q.profile_id === p.id && q.engine_bundle_version === bundleVersion
          );
          if (existing && existing.status !== 'completed') continue;
          const id = existing?.id ?? `job_${queue.size + 1}`;
          queue.set(id, {
            id,
            profile_id: String(p.id),
            user_id: String(p.user_id),
            profile_updated_at: profUpdatedAt,
            engine_bundle_version: bundleVersion,
            status: 'pending',
            attempts: 0,
            max_attempts: existing?.max_attempts ?? 5,
            error_message: null,
            locked_at: null,
            locked_by: null,
            next_retry_at: nowIso,
            created_at: existing?.created_at ?? nowIso,
            updated_at: nowIso,
          });
          enqueued += 1;
        }
        return { data: enqueued, error: null };
      }

      if (fnName === 'apply_worker_profile_repair') {
        if (jwtRole && jwtRole !== 'service_role') {
          return {
            data: null,
            error: { code: '42501', message: 'permission denied for function apply_worker_profile_repair' },
          };
        }
        const pid = String(args.p_profile_id);
        const row = profiles.get(pid);
        if (!row) return { data: [{ applied: false, persisted_updated_at: null }], error: null };
        const expected = args.p_expected_updated_at as string | null;
        const current = (row.updated_at as string | null) ?? null;
        if (
          (expected === null && current !== null) ||
          (expected !== null && !timestampsEqual(expected, current))
        ) {
          return { data: [{ applied: false, persisted_updated_at: current }], error: null };
        }
        // Simulate Postgres timestamptz `+00:00` formatting difference to verify timestampsEqual!
        const newUpdatedAtIso = String(args.p_new_updated_at || new Date(nowMs).toISOString());
        const pgFormattedUpdatedAt = newUpdatedAtIso.replace(/Z$/, '+00:00');
        const oldCopy = { ...row };
        if (args.p_chart_json != null) row.chart_json = args.p_chart_json;
        if (args.p_chart_text_context != null) row.chart_text_context = args.p_chart_text_context;
        if (args.p_dossier_json != null) row.natal_truth_dossier_json = args.p_dossier_json;
        if (args.p_dossier_version != null) row.natal_dossier_version = args.p_dossier_version;
        row.updated_at = pgFormattedUpdatedAt;
        // `skipEnqueue = true` replicates `set_config('cosmic.skip_prep_enqueue', '1', true)`
        applyProfileTriggers('UPDATE', oldCopy, row, true);
        return {
          data: [{ applied: true, persisted_updated_at: pgFormattedUpdatedAt }],
          error: null,
        };
      }

      if (fnName === 'persist_worker_canonical_layer_a') {
        if (simulatePre039Schema) {
          return {
            data: null,
            error: { code: '42883', message: 'function persist_worker_canonical_layer_a does not exist' },
          };
        }
        if (jwtRole && jwtRole !== 'service_role') {
          return {
            data: null,
            error: {
              code: '42501',
              message: 'permission denied for function persist_worker_canonical_layer_a',
            },
          };
        }
        const pid = String(args.p_profile_id || '').trim();
        const jid = String(args.p_job_id || '').trim();
        const wid = String(args.p_worker_id || '').trim();
        const incoming = args.p_canonical_layer_a_json as Record<string, unknown> | null;
        if (!pid || !jid || !wid || !incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
          return { data: null, error: { code: '22023', message: 'invalid parameter' } };
        }
        const qRow = queue.get(jid);
        if (!qRow || qRow.profile_id !== pid || qRow.status !== 'processing' || qRow.locked_by !== wid) {
          return { data: [{ applied: false, reason: 'lease_lost', persisted_updated_at: null }], error: null };
        }
        const row = profiles.get(pid);
        if (!row) {
          return { data: [{ applied: false, reason: 'profile_not_found', persisted_updated_at: null }], error: null };
        }
        const expectedUpdatedAt = (args.p_expected_updated_at as string | null) ?? null;
        const currentUpdatedAt = (row.updated_at as string | null) ?? null;
        const normTime = (v: unknown) => {
          const m = String(v ?? '').trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
          return m ? `${m[1].padStart(2, '0')}:${m[2].padStart(2, '0')}:${(m[3] || '00').padStart(2, '0')}` : String(v ?? '').trim();
        };
        const toNum = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null);

        const matchesBirth =
          timestampsEqual(expectedUpdatedAt, currentUpdatedAt) &&
          String(row.birth_date ?? '').trim() === String(args.p_expected_birth_date ?? '').trim() &&
          normTime(row.birth_time) === normTime(args.p_expected_birth_time) &&
          toNum(row.latitude) === toNum(args.p_expected_latitude) &&
          toNum(row.longitude) === toNum(args.p_expected_longitude) &&
          toNum(row.timezone_offset) === toNum(args.p_expected_timezone_offset);

        if (!matchesBirth) {
          return { data: [{ applied: false, reason: 'stale_profile', persisted_updated_at: currentUpdatedAt }], error: null };
        }

        const existingRec = row.canonical_layer_a_json as Record<string, unknown> | null | undefined;
        if (
          existingRec &&
          typeof existingRec === 'object' &&
          existingRec.inputFingerprint &&
          existingRec.inputFingerprint === incoming.inputFingerprint &&
          existingRec.acquisitionStatus === 'complete' &&
          incoming.acquisitionStatus !== 'complete'
        ) {
          return { data: [{ applied: true, reason: 'already_complete', persisted_updated_at: currentUpdatedAt }], error: null };
        }

        const oldCopy = { ...row };
        row.canonical_layer_a_json = structuredClone(incoming);
        // Column-only update: preserve updated_at & analytical_updated_at, and 031 trigger does not fire
        applyProfileTriggers('UPDATE', oldCopy, row, false);
        return { data: [{ applied: true, reason: 'applied', persisted_updated_at: currentUpdatedAt }], error: null };
      }

      if (fnName === 'get_natal_snapshot_lineage_entry') {
        const rows = Array.from(snapshots.values()).filter(
          (s) =>
            s.profile_id === args.p_profile_id &&
            s.user_id === args.p_user_id &&
            s.engine_bundle_version === args.p_bundle_version
        );
        if (rows.length === 0) return { data: [], error: null };
        const latest = rows[rows.length - 1];
        return {
          data: [
            {
              natal_cache_identity_hash: latest.natal_cache_identity_hash,
              engine_bundle_version: latest.engine_bundle_version,
              dataset_provenance_json: latest.dataset_provenance_json,
              lineage_entry: latest.lineage_index_json,
              updated_at: latest.updated_at,
            },
          ],
          error: null,
        };
      }

      if (fnName === 'get_natal_snapshot_slice') {
        const rows = Array.from(snapshots.values()).filter(
          (s) =>
            s.profile_id === args.p_profile_id &&
            s.user_id === args.p_user_id &&
            s.engine_bundle_version === args.p_bundle_version
        );
        if (rows.length === 0) return { data: [], error: null };
        const latest = rows[rows.length - 1];
        const frame = String(args.p_house_frame || 'whole_sign');
        const key = String(args.p_slice_key);
        const slices = (latest.slices_json ?? {}) as Record<string, unknown>;
        const frameSlices = (latest.frame_slices_json ?? {}) as Record<string, Record<string, unknown>>;
        const payload = frame === 'whole_sign' ? slices[key] : frameSlices[frame]?.[key] ?? slices[key];
        return {
          data: [
            {
              natal_cache_identity_hash: latest.natal_cache_identity_hash,
              engine_bundle_version: latest.engine_bundle_version,
              bridge_status: latest.bridge_status,
              dataset_provenance_json: latest.dataset_provenance_json,
              slice_payload: payload ?? null,
              updated_at: latest.updated_at,
            },
          ],
          error: null,
        };
      }

      return { data: null, error: { code: '42883', message: `function ${fnName} does not exist` } };
    },
    from(table: string) {
      const store = getStore(table);
      const filters: Array<{ op: 'eq' | 'is' | 'not_is' | 'in'; col: string; val: unknown }> = [];
      let orderCol: string | null = null;
      let orderAsc = true;
      let limitVal: number | null = null;
      let mode: 'select' | 'update' | 'upsert' | 'delete' = 'select';
      let patch: Record<string, unknown> | null = null;
      let returnRows = false;
      let selectedCols = '*';
      let headCountOnly = false;

      const sanitizeReturnedRow = (row: Record<string, unknown>): Record<string, unknown> => {
        const copy = { ...row };
        if (
          table === 'profiles' &&
          !selectedCols.includes('canonical_layer_a_json') &&
          !selectedCols.includes('*')
        ) {
          delete copy.canonical_layer_a_json;
        }
        return copy;
      };

      const execute = async (singleMode: 'many' | 'maybeSingle') => {
        // Migration 039 defense-in-depth privilege checks on `public.profiles`
        if (table === 'profiles') {
          const requestsCanonical =
            selectedCols.includes('canonical_layer_a_json') ||
            (patch !== null && Object.prototype.hasOwnProperty.call(patch, 'canonical_layer_a_json'));
          if (simulatePre039Schema && requestsCanonical) {
            return {
              data: null,
              error: { code: '42703', message: 'column profiles.canonical_layer_a_json does not exist' },
            };
          }
          if (!simulatePre039Schema && jwtRole && jwtRole !== 'service_role') {
            if (jwtRole === 'anon') {
              return { data: null, error: { code: '42501', message: 'permission denied for table profiles' } };
            }
            if (
              jwtRole === 'authenticated' &&
              mode !== 'delete' &&
              (requestsCanonical || selectedCols.trim() === '*')
            ) {
              return { data: null, error: { code: '42501', message: 'permission denied for table profiles' } };
            }
          }
        }

        if (mode === 'delete') {
          const matched = applyFilters(Array.from(store.values()), filters);
          for (const row of matched) {
            for (const [k, v] of store.entries()) {
              if (v === row) {
                store.delete(k);
                break;
              }
            }
          }
          return { data: returnRows ? matched.map(sanitizeReturnedRow) : null, error: null };
        }

        if (mode === 'upsert' && patch) {
          let key = String(patch.id || patch.config_key || `${table}_${store.size + 1}`);
          if (table === 'profile_preparation_queue') {
            const match = Array.from(queue.values()).find(
              (q) =>
                q.profile_id === patch!.profile_id &&
                q.engine_bundle_version === patch!.engine_bundle_version
            );
            key = match?.id ?? `job_${queue.size + 1}`;
            const merged: QueueRow = {
              id: key,
              profile_id: String(patch.profile_id),
              user_id: String(patch.user_id),
              profile_updated_at: String(patch.profile_updated_at),
              engine_bundle_version: String(patch.engine_bundle_version),
              status: (patch.status as QueueRow['status']) ?? 'pending',
              attempts: Number(patch.attempts ?? 0),
              max_attempts: Number(patch.max_attempts ?? match?.max_attempts ?? 5),
              error_message: (patch.error_message as string | null) ?? null,
              locked_at: (patch.locked_at as string | null) ?? null,
              locked_by: (patch.locked_by as string | null) ?? null,
              next_retry_at: String(patch.next_retry_at || new Date(nowMs).toISOString()),
              created_at: match?.created_at ?? new Date(nowMs).toISOString(),
              updated_at: String(patch.updated_at || new Date(nowMs).toISOString()),
            };
            queue.set(key, merged);
            return { data: returnRows ? (singleMode === 'maybeSingle' ? merged : [merged]) : null, error: null };
          }
          if (table === 'profile_analytical_snapshots') {
            key = `${patch.profile_id}::${patch.natal_cache_identity_hash}::${patch.engine_bundle_version}`;
          }
          if (table === 'profile_temporal_snapshots') {
            key = `${patch.profile_id}::${patch.natal_cache_identity_hash}::${patch.target_date_iso}::${patch.house_frame}::${patch.transit_variant_key}`;
          }
          if (table === 'daily_transits') {
            key = String(patch.transit_date);
          }
          if (table === 'platform_settings') {
            key = String(patch.key);
          }
          const old = store.get(key) ?? null;
          const next = { ...(old ?? {}), ...patch };
          store.set(key, next);
          if (table === 'profiles') {
            applyProfileTriggers(old ? 'UPDATE' : 'INSERT', old, next, false);
          }
          return {
            data: returnRows
              ? singleMode === 'maybeSingle'
                ? sanitizeReturnedRow(next)
                : [sanitizeReturnedRow(next)]
              : null,
            error: null,
          };
        }

        if (mode === 'update' && patch) {
          const matched = applyFilters(Array.from(store.values()), filters);
          const updated: Record<string, unknown>[] = [];
          for (const row of matched) {
            const oldCopy = { ...row };
            Object.assign(row, patch);
            if (table === 'profiles') {
              applyProfileTriggers('UPDATE', oldCopy, row, false);
            }
            updated.push(sanitizeReturnedRow(row));
          }
          return {
            data: returnRows ? (singleMode === 'maybeSingle' ? updated[0] ?? null : updated) : null,
            error: null,
          };
        }

        let rows = applyFilters(Array.from(store.values()), filters);
        if (headCountOnly) {
          return { data: null, count: rows.length, error: null };
        }
        if (orderCol) {
          const col = orderCol;
          rows = [...rows].sort((a, b) => {
            const av = String(a[col] ?? '');
            const bv = String(b[col] ?? '');
            return orderAsc ? av.localeCompare(bv) : bv.localeCompare(av);
          });
        }
        if (limitVal !== null) rows = rows.slice(0, limitVal);
        if (singleMode === 'maybeSingle') {
          return { data: rows[0] ? sanitizeReturnedRow(rows[0]) : null, error: null };
        }
        return { data: rows.map((r) => sanitizeReturnedRow(r)), error: null };
      };

      const builder: Record<string, unknown> = {
        select(cols = '*', opts?: { count?: string; head?: boolean }) {
          selectedCols = cols;
          returnRows = true;
          if (opts?.head) headCountOnly = true;
          return builder;
        },
        update(values: Record<string, unknown>) {
          mode = 'update';
          patch = values;
          return builder;
        },
        insert(values: Record<string, unknown>) {
          mode = 'upsert';
          patch = values;
          return builder;
        },
        upsert(values: Record<string, unknown>, _opts?: unknown) {
          mode = 'upsert';
          patch = values;
          return builder;
        },
        delete() {
          mode = 'delete';
          return builder;
        },
        eq(col: string, val: unknown) {
          filters.push({ op: 'eq', col, val });
          return builder;
        },
        is(col: string, val: unknown) {
          filters.push({ op: 'is', col, val });
          return builder;
        },
        not(col: string, op: string, val: unknown) {
          if (op === 'is') filters.push({ op: 'not_is', col, val });
          return builder;
        },
        in(col: string, vals: unknown[]) {
          filters.push({ op: 'in', col, val: new Set(vals) });
          return builder;
        },
        order(col: string, opts?: { ascending?: boolean }) {
          orderCol = col;
          orderAsc = opts?.ascending !== false;
          return builder;
        },
        gt(_col: string, _val: unknown) {
          return builder;
        },
        lt(_col: string, _val: unknown) {
          return builder;
        },
        limit(n: number) {
          limitVal = n;
          return builder;
        },
        single() {
          return execute('maybeSingle');
        },
        maybeSingle() {
          return execute('maybeSingle');
        },
        then(resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) {
          return execute('many').then(resolve, reject);
        },
      };
      return builder;
    },
  };

  return {
    client: client as unknown as SupabaseClient,
    users,
    profiles,
    queue,
    snapshots,
    temporalSnapshots,
    dailyTransits,
    platformSettings,
    configRows,
    conversations,
    customPrompts,
    reportOrders,
    getNowMs: () => nowMs,
    advanceMs: (ms: number) => {
      nowMs += ms;
    },
    setJwtRole: (r: 'service_role' | 'authenticated' | 'anon' | null) => {
      jwtRole = r;
    },
    setPre039Schema: (enabled: boolean) => {
      simulatePre039Schema = enabled;
    },
    getTriggerEnqueueCount: () => triggerEnqueueCount,
    insertProfileWithTrigger(row: Record<string, unknown>) {
      profiles.set(String(row.id), row);
      applyProfileTriggers('INSERT', null, row, false);
    },
    updateProfileWithTrigger(id: string, diff: Record<string, unknown>) {
      const row = profiles.get(id)!;
      const old = { ...row };
      Object.assign(row, diff);
      applyProfileTriggers('UPDATE', old, row, false);
    },
  };
}

async function testOps004ModuleImportSafety() {
  // Spawn a clean tsx subprocess with empty Supabase env vars. If either CLI had an unguarded
  // top-level `main()`, importing it would log an error and `process.exit(1)`.
  const code = `
    import { buildSnapshotArtifactsForProfile } from './scripts/backfillSnapshots';
    import { claimJob, processJob, markJobFailed } from './scripts/runPreparationWorker';
    if (typeof buildSnapshotArtifactsForProfile !== 'function') process.exit(2);
    if (typeof claimJob !== 'function' || typeof processJob !== 'function' || typeof markJobFailed !== 'function') process.exit(3);
    console.log('IMPORT_SAFE_OK');
  `;
  const proc = spawnSync(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['tsx', '-e', code],
    {
      cwd: process.cwd(),
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        NODE_ENV: 'test',
        SUPABASE_URL: '',
        VITE_SUPABASE_URL: '',
        SUPABASE_SERVICE_ROLE_KEY: '',
      },
      encoding: 'utf8',
      timeout: 30_000,
    }
  );
  assert.equal(proc.status, 0, `Subprocess import failed (status=${proc.status}): ${proc.stderr}`);
  assert.ok(proc.stdout.includes('IMPORT_SAFE_OK'), `Unexpected stdout: ${proc.stdout}`);
  assert.equal(
    proc.stdout.includes('[backfillSnapshots]'),
    false,
    'Importing backfillSnapshots must NOT trigger main() logs'
  );
  assert.equal(
    proc.stdout.includes('[PreparationWorker] Starting'),
    false,
    'Importing runPreparationWorker must NOT start worker daemon'
  );
}

function testOps005Migration031StaticAudit() {
  const mig030 = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/migrations/030_preparation_queue.sql'),
    'utf8'
  );
  const mig031 = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/migrations/031_preparation_queue_hardening.sql'),
    'utf8'
  );

  // Confirm historical Migration 030 was preserved (not silently rewritten)
  assert.ok(
    mig030.includes('TO authenticated, service_role;'),
    'Historical migration 030 should remain untouched (fixes belong in forward migration 031)'
  );

  // Confirm Migration 031 revokes from PUBLIC, anon, authenticated and grants only to service_role
  assert.ok(
    /REVOKE ALL ON FUNCTION public\.claim_next_preparation_job\(text, text, integer\) FROM PUBLIC, anon, authenticated;/i.test(
      mig031
    ),
    'Migration 031 must revoke claim_next_preparation_job from PUBLIC, anon, authenticated'
  );
  assert.ok(
    /GRANT EXECUTE ON FUNCTION public\.claim_next_preparation_job\(text, text, integer\) TO service_role;/i.test(
      mig031
    ),
    'Migration 031 must grant claim_next_preparation_job ONLY to service_role'
  );
  assert.ok(
    /REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public\.profile_preparation_queue FROM PUBLIC, anon, authenticated;/i.test(
      mig031
    ),
    'Migration 031 must revoke direct write privileges on profile_preparation_queue from authenticated/anon'
  );
  assert.ok(
    /REVOKE ALL ON FUNCTION public\.apply_worker_profile_repair\(/i.test(mig031) &&
      /GRANT EXECUTE ON FUNCTION public\.apply_worker_profile_repair\([\s\S]*?\) TO service_role;/i.test(
        mig031
      ),
    'Migration 031 must restrict apply_worker_profile_repair to service_role'
  );
  assert.ok(
    mig031.includes("USING ERRCODE = '42501'"),
    'Migration 031 RPCs must include defense-in-depth 42501 JWT role guard'
  );
  assert.ok(
    mig031.includes("(q.status = 'pending' AND q.next_retry_at <= now())"),
    'Migration 031 must enforce next_retry_at <= now() on pending jobs'
  );
  assert.ok(
    mig031.includes('make_interval(secs => v_lease_sec)'),
    'Migration 031 must use parameterized make_interval instead of string concatenation'
  );
  assert.ok(
    /RETURNING[\s\S]*?q\.attempts[\s\S]*?INTO v_claimed;/i.test(mig031),
    'Migration 031 must return post-increment attempts'
  );
  assert.ok(
    /AFTER INSERT OR UPDATE OF chart_json, birth_date, birth_time, latitude, longitude, timezone_offset, is_activated/i.test(
      mig031
    ) && !/UPDATE OF[^\n]*updated_at/i.test(mig031),
    'Migration 031 trigger must fire ONLY on chart/birth columns, NOT updated_at'
  );
}

async function testOps005And006QueueSemantics() {
  const db = createInMemorySupabaseState();
  db.insertProfileWithTrigger({
    id: 'prof-q1',
    user_id: 'user-1',
    updated_at: '2026-12-08T09:00:00.000Z',
    chart_json: { planets: [{ name: 'Sun' }] },
    birth_date: '1985-12-25',
    birth_time: '04:33:00',
    latitude: 23.25,
    longitude: 87.85,
    timezone_offset: 5.5,
    is_activated: true,
  });
  assert.equal(db.queue.size, 1, 'Insert with chart_json should enqueue 1 job');

  // Non-service role rejected
  db.setJwtRole('authenticated');
  const blocked = await claimJob(db.client, 'evil-user', CHART_INTELLIGENCE_BUNDLE_VERSION, 300);
  assert.equal(blocked, null, 'authenticated role must be denied claim_next_preparation_job');
  db.setJwtRole('service_role');

  // Verify exact backoff schedule & exact 5-attempt cap (no off-by-one 6th attempt!)
  const expectedBackoffMins = [1, 2, 4, 8, 16];
  for (let i = 1; i <= 5; i += 1) {
    assert.equal(computeRetryBackoffMinutes(i), expectedBackoffMins[i - 1]);
    const claimed = await claimJob(db.client, 'worker-a', CHART_INTELLIGENCE_BUNDLE_VERSION, 300);
    assert.ok(claimed, `Expected claim on attempt ${i}`);
    assert.equal(claimed.attempts, i, `Post-increment attempt must be ${i}`);

    const failRes = await markJobFailed(
      db.client,
      claimed.jobId,
      'worker-a',
      claimed.attempts,
      new Error(`boom-${i}`),
      { nowMs: db.getNowMs() }
    );
    assert.equal(failRes.updated, true);

    if (i < 5) {
      assert.equal(failRes.status, 'pending', `Attempt ${i} should re-queue as pending`);
      // Immediately polling (5 s later) must NOT claim before backoff expires!
      db.advanceMs(5_000);
      const premature = await claimJob(db.client, 'worker-a', CHART_INTELLIGENCE_BUNDLE_VERSION, 300);
      assert.equal(premature, null, `Attempt ${i + 1} claimed prematurely during backoff!`);
      // Advance past backoff window
      db.advanceMs(expectedBackoffMins[i - 1] * 60_000);
    } else {
      assert.equal(failRes.status, 'failed', 'Attempt 5 must transition terminally to failed');
      db.advanceMs(60 * 60_000);
      const sixth = await claimJob(db.client, 'worker-a', CHART_INTELLIGENCE_BUNDLE_VERSION, 300);
      assert.equal(sixth, null, 'No 6th attempt may ever be claimed once max_attempts=5 reached');
    }
  }

  // Lease recovery & stale-worker fencing
  db.insertProfileWithTrigger({
    id: 'prof-lease',
    user_id: 'user-1',
    updated_at: '2026-12-08T09:00:00.000Z',
    chart_json: { planets: [{ name: 'Sun' }] },
    birth_date: '1985-12-25',
    birth_time: '04:33:00',
    latitude: 23.25,
    longitude: 87.85,
    timezone_offset: 5.5,
    is_activated: true,
  });
  const w1Claim = await claimJob(db.client, 'worker-1', CHART_INTELLIGENCE_BUNDLE_VERSION, 60);
  assert.ok(w1Claim && w1Claim.attempts === 1);
  // Before lease expiry, worker-2 cannot steal
  db.advanceMs(30_000);
  assert.equal(await claimJob(db.client, 'worker-2', CHART_INTELLIGENCE_BUNDLE_VERSION, 60), null);
  // After lease expiry, worker-2 reclaims (attempt 2)
  db.advanceMs(35_000);
  const w2Claim = await claimJob(db.client, 'worker-2', CHART_INTELLIGENCE_BUNDLE_VERSION, 60);
  assert.ok(w2Claim && w2Claim.attempts === 2 && w2Claim.jobId === w1Claim.jobId);
  // Stale worker-1 late failure write must be rejected by locked_by fence!
  const staleFail = await markJobFailed(
    db.client,
    w1Claim.jobId,
    'worker-1',
    w1Claim.attempts,
    new Error('late timeout'),
    { nowMs: db.getNowMs() }
  );
  assert.equal(staleFail.updated, false, 'Stale worker-1 must not overwrite worker-2 lease');
  assert.equal(db.queue.get(w1Claim.jobId)?.locked_by, 'worker-2');

  // Expired lease at attempts === max_attempts reconciles to terminal failed
  const qRow = db.queue.get(w1Claim.jobId)!;
  qRow.attempts = 5;
  qRow.locked_at = new Date(db.getNowMs() - 120_000).toISOString();
  const afterExpiredFinal = await claimJob(db.client, 'worker-3', CHART_INTELLIGENCE_BUNDLE_VERSION, 60);
  assert.equal(afterExpiredFinal, null);
  assert.equal(db.queue.get(w1Claim.jobId)?.status, 'failed');
  assert.equal(db.queue.get(w1Claim.jobId)?.locked_by, null);
}

async function testOps007WorkerRepairProvenanceTriggerAndSecretKey(chris4Chart: CompiledChartData) {
  const db = createInMemorySupabaseState();
  setSnapshotStoreSupabaseOverrideForTest(db.client);
  try {
    // NULL chart_json draft insert must NOT enqueue
    db.insertProfileWithTrigger({
      id: 'prof-draft',
      user_id: 'user-1',
      updated_at: '2026-12-08T09:00:00.000Z',
      chart_json: null,
    });
    assert.equal(db.getTriggerEnqueueCount(), 0, 'NULL chart_json draft must not enqueue');

    // Sync active bundle version config
    assert.equal(await syncActiveBundleVersion(db.client, CHART_INTELLIGENCE_BUNDLE_VERSION), true);

    // Un-dossiered profile insert enqueues 1 job
    const profId = '00000000-0000-4000-8000-000000000077';
    const userId = '00000000-0000-4000-8000-000000000001';
    const profile: BackfillProfileRow = {
      id: profId,
      user_id: userId,
      name: 'Chris 4 Un-dossiered',
      short_name: 'Chris4',
      is_default: true,
      birth_date: chris4Chart.meta?.birthDate || '1985-12-25',
      birth_time: chris4Chart.meta?.birthTime || '04:33:00',
      birth_city: 'Bardhaman',
      birth_state: 'West Bengal',
      birth_country: 'India',
      latitude: chris4Chart.meta?.location?.latitude ?? 23.25572,
      longitude: chris4Chart.meta?.location?.longitude ?? 87.85691,
      timezone_offset: chris4Chart.meta?.location?.timezoneOffset ?? 5.5,
      is_activated: true,
      updated_at: '2026-12-05T00:00:00.000Z',
      chart_json: chris4Chart,
      life_context_json: null,
      natal_truth_dossier_json: null,
      natal_dossier_version: 0,
    };
    db.insertProfileWithTrigger(profile as unknown as Record<string, unknown>);
    assert.equal(db.getTriggerEnqueueCount(), 1);

    // Metadata-only edit (short_name, is_default, updated_at) must NOT enqueue!
    db.updateProfileWithTrigger(profId, {
      short_name: 'C4',
      is_default: false,
      updated_at: '2026-12-06T00:00:00.000Z',
    });
    assert.equal(db.getTriggerEnqueueCount(), 1, 'Metadata-only edit must NOT trigger re-enqueue');

    // Claim & run real processJob() -> must repair dossier WITHOUT re-looping trigger!
    const claimed = await claimJob(db.client, 'worker-repair', CHART_INTELLIGENCE_BUNDLE_VERSION, 300);
    assert.ok(claimed);
    const res = await processJob(db.client, claimed, 'worker-repair', { todayIso: '2026-12-08' });
    assert.equal(res.outcome, 'completed');
    assert.equal(res.repaired, true);
    assert.equal(db.getTriggerEnqueueCount(), 1, 'Worker repair must NOT re-trigger enqueue loop');
    assert.equal(db.queue.get(claimed.jobId)?.status, 'completed');

    const storedProfile = db.profiles.get(profId)!;
    assert.ok(storedProfile.natal_truth_dossier_json, 'Repaired dossier must be persisted to profiles');
    const persistedUpdatedAt = String(storedProfile.updated_at);
    assert.ok(persistedUpdatedAt.endsWith('+00:00'), 'Test verifies Postgres +00:00 timestamp parity');

    // Now test cold-cache selective read using BOTH +00:00 and .000Z formatting -> must be FRESH!
    invalidateProfileChartIntelligenceCache(profId);
    const isoZ = new Date(Date.parse(persistedUpdatedAt)).toISOString();
    const overviewHit = await loadOverviewSnapshotSelectively(profId, userId, isoZ, 'whole_sign');
    assert.ok(
      overviewHit && overviewHit.cacheTier === 'supabase_hit',
      'Newly repaired snapshot must immediately pass isProvenanceFresh() on cold read'
    );

    // Test concurrent profile edit mid-calculation -> must ABORT without overwriting snapshot!
    db.updateProfileWithTrigger(profId, {
      birth_time: '05:00:00',
      updated_at: '2026-12-08T11:00:00.000Z',
    });
    assert.equal(db.getTriggerEnqueueCount(), 2, 'Birth-time edit MUST trigger re-enqueue');
    const claimed2 = await claimJob(db.client, 'worker-stale', CHART_INTELLIGENCE_BUNDLE_VERSION, 300);
    assert.ok(claimed2);
    const snapCountBefore = db.snapshots.size;
    const staleOutcome = await processJob(db.client, claimed2, 'worker-stale', {
      todayIso: '2026-12-08',
      beforePublishHook: async () => {
        // User edits profile concurrently while worker was computing!
        db.profiles.get(profId)!.updated_at = '2026-12-08T11:05:00.000Z';
      },
    });
    assert.equal(staleOutcome.outcome, 'aborted_stale_profile');
    assert.equal(db.snapshots.size, snapCountBefore, 'Stale job must not overwrite snapshot');
    assert.equal(db.queue.get(claimed2.jobId)?.status, 'pending', 'Stale job must be released back to pending');

    // Verify `createSupabaseAdminClient` strips `Authorization: Bearer sb_secret_...`
    const originalFetch = globalThis.fetch;
    const seenHeaders: Array<{ auth: string | null; apikey: string | null }> = [];
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      const h = new Headers(init?.headers);
      seenHeaders.push({ auth: h.get('Authorization'), apikey: h.get('apikey') });
      return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
    }) as typeof fetch;
    try {
      const opaqueClient = createSupabaseAdminClient('https://example.supabase.co', 'sb_secret_test_key_123');
      await opaqueClient.from('profiles').select('id').limit(1);
      assert.equal(seenHeaders[0]?.auth, null, 'sb_secret_ client must strip Authorization Bearer header');
      assert.equal(seenHeaders[0]?.apikey, 'sb_secret_test_key_123');

      const jwtClient = createSupabaseAdminClient('https://example.supabase.co', 'eyJhbGci.fake.jwt');
      await jwtClient.from('profiles').select('id').limit(1);
      assert.equal(seenHeaders[1]?.auth, 'Bearer eyJhbGci.fake.jwt', 'Legacy JWT key must preserve Authorization header');
    } finally {
      globalThis.fetch = originalFetch;
    }
  } finally {
    setSnapshotStoreSupabaseOverrideForTest(null);
  }
}

async function testOps008ColdIsolatePersistentSnapshotRetrieval(chris4Chart: CompiledChartData) {
  const db = createInMemorySupabaseState();
  setSupabaseAdminOverrideForTest(db.client);
  setSnapshotStoreSupabaseOverrideForTest(db.client);

  let pipelineCalls = 0;
  setNatalPipelineObserverForTest(() => {
    pipelineCalls += 1;
  });

  const prevCf = process.env.CLOUDFLARE_WORKER;
  try {
    const profId = '00000000-0000-4000-8000-000000000088';
    const userId = '00000000-0000-4000-8000-000000000002';
    const updatedAt = '2026-12-08T08:00:00.000Z';

    const profileRec = {
      id: profId,
      user_id: userId,
      name: 'Chris 4 Toolkit',
      short_name: 'C4',
      is_default: true,
      birth_date: chris4Chart.meta?.birthDate || '1985-12-25',
      birth_time: chris4Chart.meta?.birthTime || '04:33:00',
      birth_city: 'Bardhaman',
      birth_state: 'West Bengal',
      birth_country: 'India',
      latitude: chris4Chart.meta?.location?.latitude ?? 23.25572,
      longitude: chris4Chart.meta?.location?.longitude ?? 87.85691,
      timezone_offset: chris4Chart.meta?.location?.timezoneOffset ?? 5.5,
      is_activated: true,
      updated_at: updatedAt,
      chart_json: chris4Chart as unknown as Record<string, unknown>,
    };
    db.profiles.set(profId, profileRec);

    const repo = createSupabaseToolkitRepository(profileRec);
    const gateway = createAnalyticalToolkitGateway(repo);

    // 1. On Node.js (un-snapshotted), run bridge once to persist snapshot & verify fixed profileUpdatedAt provenance!
    delete process.env.CLOUDFLARE_WORKER;
    invalidateProfileChartIntelligenceCache(profId);
    pipelineCalls = 0;
    const authRes = await repo.resolveAuthorizedProfile({ profileId: profId, actorUserId: userId });
    assert.ok(authRes.ok);
    const nodeOut = await resolveOrBridgeSnapshotBundle({
      authorized: authRes.record,
      referenceDateIso: '2026-12-08',
      repository: repo,
    });
    assert.equal(pipelineCalls, 1, 'Node cold un-snapshotted bridge computes once');
    assert.equal(nodeOut.persistedSnapshotRequested, true);
    const savedSnap = Array.from(db.snapshots.values())[0];
    const savedProv = savedSnap.dataset_provenance_json as { profileUpdatedAt?: string };
    assert.equal(
      savedProv.profileUpdatedAt,
      updatedAt,
      'supabaseToolkitRepo must save raw profileUpdatedAt (NOT snapshot.chartVersion!)'
    );

    // 2. Simulate COLD Cloudflare Worker isolate WITH persisted snapshot -> MUST NOT run natal pipeline!
    process.env.CLOUDFLARE_WORKER = '1';
    invalidateProfileChartIntelligenceCache(profId);
    pipelineCalls = 0;
    const coldCfOut = await resolveOrBridgeSnapshotBundle({
      authorized: authRes.record,
      referenceDateIso: '2026-12-08',
      repository: repo,
    });
    assert.equal(pipelineCalls, 0, 'Cold CF Worker with persisted snapshot must run 0 natal pipeline calls');
    assert.equal(coldCfOut.snapshot.persistedSnapshotUsed, true);
    assert.equal(coldCfOut.snapshot.natalBundle.isCoreRehydrated, true);

    // 3. Simulate COLD Cloudflare Worker isolate WITHOUT persisted snapshot -> SnapshotPendingError & clean gateway response!
    db.snapshots.clear();
    db.queue.clear();
    invalidateProfileChartIntelligenceCache(profId);
    pipelineCalls = 0;
    let caughtPending = false;
    try {
      await resolveOrBridgeSnapshotBundle({
        authorized: authRes.record,
        referenceDateIso: '2026-12-08',
        repository: repo,
      });
    } catch (err) {
      caughtPending = isSnapshotPendingError(err);
    }
    assert.equal(caughtPending, true, 'Cold CF Worker missing snapshot must throw SnapshotPendingError');
    assert.equal(pipelineCalls, 0, 'Cold CF Worker missing snapshot must run 0 natal pipeline calls');
    assert.equal(db.queue.size, 1, 'Cold CF Worker miss must best-effort enqueue preparation job');

    // Gateway wraps SnapshotPendingError cleanly into structured unavailable tool response
    const toolResp = await gateway.executeTool({
      actorUserId: userId,
      profileId: profId,
      toolId: 'getCurrentPeriods',
      retrievalDepth: 'R0',
      referenceDateIso: '2026-12-08',
    });
    assert.equal(toolResp.ok, false);
    assert.equal(toolResp.status, 'unavailable');
    assert.equal(toolResp.error?.details?.snapshotPending, true);
    assert.equal(pipelineCalls, 0);

    // Timing Radar on cold un-snapshotted CF Worker throws SNAPSHOT_PENDING without running pipeline
    let radarPending = false;
    try {
      await buildTimingRadarForProfile({
        profileId: profId,
        profileName: 'Chris 4',
        userId,
        chartJson: chris4Chart,
        mode: 'vedic',
        profileMeta: { updated_at: updatedAt },
        referenceDateIso: '2026-12-08',
      });
    } catch (err) {
      radarPending =
        err instanceof Error && (err as Error & { code?: string }).code === 'SNAPSHOT_PENDING';
    }
    assert.equal(radarPending, true, 'Timing Radar on cold un-snapshotted CF Worker must raise SNAPSHOT_PENDING');
    assert.equal(pipelineCalls, 0);
  } finally {
    if (prevCf === undefined) delete process.env.CLOUDFLARE_WORKER;
    else process.env.CLOUDFLARE_WORKER = prevCf;
    setNatalPipelineObserverForTest(null);
    setSupabaseAdminOverrideForTest(null);
    setSnapshotStoreSupabaseOverrideForTest(null);
  }
}

async function testOps009IntelligenceRouteGuards(chris4Chart: CompiledChartData) {
  const db = createInMemorySupabaseState();
  setSupabaseAdminOverrideForTest(db.client);
  setSnapshotStoreSupabaseOverrideForTest(db.client);
  clearVerifiedTokenCacheForTests();

  const ownerId = 'user-owner';
  const adminId = 'user-admin';
  const otherId = 'user-other';
  const profOwner = '11111111-1111-4111-8111-111111111111';
  const profAdmin = '22222222-2222-4222-8222-222222222222';
  const updatedAt = '2026-12-08T08:00:00.000Z';

  const baseUser = (id: string, isAdmin: boolean) => ({
    id,
    email: `${id}@example.test`,
    full_name: id,
    tier: 'pro',
    credits_balance: 100,
    currency_pref: 'USD',
    default_expert: 'vedic_astrologer',
    default_output: 'balanced',
    default_language: 'english',
    referral_code: `REF-${id}`,
    referred_by: null,
    must_change_password: false,
    is_admin: isAdmin,
    account_status: 'active',
    location_country: null,
    location_city: null,
    last_active_at: null,
    created_at: updatedAt,
  });

  db.users.set(ownerId, baseUser(ownerId, false));
  db.users.set(adminId, baseUser(adminId, true));
  db.users.set(otherId, baseUser(otherId, false));

  const makeProf = (id: string, userId: string) => ({
    id,
    user_id: userId,
    name: `Profile ${id.slice(0, 4)}`,
    short_name: 'P',
    is_default: true,
    birth_date: '1985-12-25',
    birth_time: '04:33:00',
    birth_city: 'Bardhaman',
    birth_state: 'West Bengal',
    birth_country: 'India',
    latitude: 23.25572,
    longitude: 87.85691,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: updatedAt,
    chart_json: chris4Chart,
  });
  db.profiles.set(profOwner, makeProf(profOwner, ownerId));
  db.profiles.set(profAdmin, makeProf(profAdmin, adminId));

  // Verify hasWarmFullNatalBundle does NOT falsely return true when only snapshotRecord is cached!
  invalidateProfileChartIntelligenceCache(profOwner);
  setCachedSnapshotRecord(updatedAt, {
    profileId: profOwner,
    userId: ownerId,
    natalCacheIdentityHash: 'hash_only_record',
    engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
    bridgeStatus: 'partial_bridged',
    bridgeReport: { bridgeStatus: 'partial_bridged' } as unknown as ChartIntelligenceSnapshotRecord['bridgeReport'],
    summaryProjection: {},
    natalSlices: {},
    lineageIndex: {},
    updatedAtUtc: updatedAt,
  });
  assert.equal(
    hasWarmFullNatalBundle(profOwner, updatedAt),
    false,
    'hasWarmFullNatalBundle must return false when only snapshotRecord (not NatalBundle) is cached'
  );
  invalidateProfileChartIntelligenceCache(profOwner);

  const app = express();
  app.use(express.json());
  app.use('/api/intelligence', intelligenceRouter);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}/api/intelligence`;

  let pipelineCalls = 0;
  setNatalPipelineObserverForTest(() => {
    pipelineCalls += 1;
  });

  const prevCf = process.env.CLOUDFLARE_WORKER;
  process.env.CLOUDFLARE_WORKER = '1';

  const reqJson = async (
    method: 'GET' | 'POST',
    urlPath: string,
    token: string,
    body?: Record<string, unknown>
  ) => {
    const res = await fetch(`${baseUrl}${urlPath}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const rawText = await res.text();
    let json: Record<string, unknown>;
    try {
      json = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      throw new Error(`Non-JSON response for ${method} ${urlPath} (status=${res.status}): ${rawText.slice(0, 300)}`);
    }
    return { status: res.status, json };
  };

  try {
    // 1. All un-snapshotted cold reads return 202 SNAPSHOT_PENDING with 0 pipeline calls
    for (const [method, urlPath, body] of [
      ['GET', `/profiles/${profOwner}/summary`, undefined],
      ['GET', `/profiles/${profOwner}/bootstrap`, undefined],
      ['GET', `/profiles/${profOwner}/slice/planets`, undefined],
      ['POST', `/profiles/${profOwner}/slices/batch`, { slices: ['planets', 'houses'] }],
      ['GET', `/profiles/${profOwner}/lineage?entityRef=planet:Sun`, undefined],
      ['GET', `/profiles/${profOwner}/entity-ref?entityRef=planet:Sun`, undefined],
      ['POST', `/entity-ref/resolve`, { profileId: profOwner, entityRef: 'planet:Sun' }],
      ['POST', `/profiles/${profOwner}/transits/acquire`, { targetDateIso: '2026-12-08' }],
    ] as const) {
      const r = await reqJson(method, urlPath, `token-${ownerId}`, body as Record<string, unknown> | undefined);
      assert.equal(r.status, 202, `${method} ${urlPath} expected 202, got ${r.status}: ${JSON.stringify(r.json)}`);
      assert.equal(r.json.code, 'SNAPSHOT_PENDING');
    }

    // 2. Non-owner gets 403 on /refresh & /transits/acquire; non-admin gets 403 on /lab & /lab/provider-diff
    assert.equal(
      (await reqJson('POST', `/profiles/${profOwner}/refresh`, `token-${otherId}`)).status,
      403
    );
    assert.equal(
      (await reqJson('POST', `/profiles/${profOwner}/transits/acquire`, `token-${otherId}`)).status,
      403
    );
    assert.equal(
      (await reqJson('GET', `/profiles/${profOwner}/lab`, `token-${ownerId}`)).status,
      403
    );
    assert.equal(
      (await reqJson('POST', `/profiles/${profOwner}/lab/provider-diff`, `token-${ownerId}`)).status,
      403
    );

    // 3. Admin cold /lab and /lab/provider-diff return 202 SNAPSHOT_PENDING (0 pipeline calls)
    const labRes = await reqJson('GET', `/profiles/${profAdmin}/lab`, `token-${adminId}`);
    assert.equal(labRes.status, 202);
    assert.equal(labRes.json.code, 'SNAPSHOT_PENDING');

    const diffRes = await reqJson('POST', `/profiles/${profAdmin}/lab/provider-diff`, `token-${adminId}`);
    assert.equal(diffRes.status, 202);
    assert.equal(diffRes.json.code, 'SNAPSHOT_PENDING');

    // 4. Owner POST /refresh on CF Worker enqueues job and returns 202 with enqueued: true
    db.queue.clear();
    const refreshRes = await reqJson('POST', `/profiles/${profOwner}/refresh`, `token-${ownerId}`);
    assert.equal(refreshRes.status, 202);
    assert.equal(refreshRes.json.code, 'SNAPSHOT_PENDING');
    assert.equal(refreshRes.json.enqueued, true);
    assert.equal(db.queue.size, 1, 'POST /refresh on CF Worker must enqueue preparation job');

    // 5. Unknown entityRef on a FRESH snapshotted profile returns 404 (not 202, not recompute!)
    db.snapshots.set(`${profOwner}::h1::${CHART_INTELLIGENCE_BUNDLE_VERSION}`, {
      profile_id: profOwner,
      user_id: ownerId,
      natal_cache_identity_hash: 'h1',
      engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      bridge_status: 'partial_bridged',
      dataset_provenance_json: {
        profileUpdatedAt: updatedAt,
        bridgeReport: { bridgeStatus: 'partial_bridged', missingInputs: [], caveats: [] },
      },
      lineage_index_json: {},
      updated_at: updatedAt,
    });
    const missingLineage = await reqJson(
      'GET',
      `/profiles/${profOwner}/lineage?entityRef=planet:NonExistentBody`,
      `token-${ownerId}`
    );
    assert.equal(missingLineage.status, 404, 'Unknown entityRef with fresh snapshot must return 404');

    assert.equal(
      pipelineCalls,
      0,
      `Zero natal pipeline calls permitted across all cold CF Worker routes, got ${pipelineCalls}`
    );
  } finally {
    if (prevCf === undefined) delete process.env.CLOUDFLARE_WORKER;
    else process.env.CLOUDFLARE_WORKER = prevCf;
    setNatalPipelineObserverForTest(null);
    setSupabaseAdminOverrideForTest(null);
    setSnapshotStoreSupabaseOverrideForTest(null);
    clearVerifiedTokenCacheForTests();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

function testI2_2Migration037AndWranglerAudit() {
  const root = process.cwd();
  const mig037 = fs.readFileSync(
    path.resolve(root, 'supabase/migrations/037_preparation_queue_catchup.sql'),
    'utf8'
  );

  assert.ok(
    /REVOKE ALL ON FUNCTION public\.claim_preparation_job_by_profile\(text, uuid, text, integer\) FROM PUBLIC, anon, authenticated;/i.test(
      mig037
    ) &&
      /GRANT EXECUTE ON FUNCTION public\.claim_preparation_job_by_profile\(text, uuid, text, integer\) TO service_role;/i.test(
        mig037
      ),
    'Migration 037 must restrict claim_preparation_job_by_profile strictly to service_role'
  );
  assert.ok(
    /REVOKE ALL ON FUNCTION public\.enqueue_missing_profile_preparations\(text, integer\) FROM PUBLIC, anon, authenticated;/i.test(
      mig037
    ) &&
      /GRANT EXECUTE ON FUNCTION public\.enqueue_missing_profile_preparations\(text, integer\) TO service_role;/i.test(
        mig037
      ),
    'Migration 037 must restrict enqueue_missing_profile_preparations strictly to service_role'
  );
  assert.ok(
    (mig037.match(/USING ERRCODE = '42501'/g) ?? []).length >= 2,
    'Migration 037 must enforce defense-in-depth 42501 JWT role guards on both RPCs'
  );
  assert.ok(
    mig037.includes('FOR UPDATE SKIP LOCKED') &&
      mig037.includes('p.is_activated IS TRUE') &&
      mig037.includes('p.chart_json IS NOT NULL'),
    'Migration 037 must preserve SKIP LOCKED and eligible activated+chart_json filters'
  );

  const mig036 = fs.readFileSync(
    path.resolve(root, 'supabase/migrations/036_knowledge_targeted_retrieval_rpc.sql'),
    'utf8'
  );
  assert.ok(
    mig036.includes('public.get_knowledge_chart_catalog(') &&
      /REVOKE ALL ON FUNCTION public\.get_knowledge_chart_catalog\(text\[\], text\[\], text, text\) FROM PUBLIC, anon, authenticated;/i.test(
        mig036
      ) &&
      /GRANT EXECUTE ON FUNCTION public\.get_knowledge_chart_catalog\(text\[\], text\[\], text, text\) TO service_role;/i.test(
        mig036
      ),
    'Migration 036 must define service_role-only public.get_knowledge_chart_catalog'
  );

  const mig038 = fs.readFileSync(
    path.resolve(root, 'supabase/migrations/038_profile_analytical_updated_at.sql'),
    'utf8'
  );
  assert.ok(
    mig038.includes('ADD COLUMN IF NOT EXISTS analytical_updated_at timestamptz;') &&
      mig038.includes('trg_profiles_maintain_analytical_updated_at') &&
      mig038.includes('>= COALESCE(p.analytical_updated_at, p.updated_at, p.created_at, now())') &&
      /REVOKE ALL ON FUNCTION public\.enqueue_missing_profile_preparations\(text, integer\) FROM PUBLIC, anon, authenticated;/i.test(
        mig038
      ) &&
      /GRANT EXECUTE ON FUNCTION public\.enqueue_missing_profile_preparations\(text, integer\) TO service_role;/i.test(
        mig038
      ) &&
      mig038.includes("USING ERRCODE = '42501'"),
    'Migration 038 must isolate analytical_updated_at, guard enqueue_missing_profile_preparations, and enforce 42501/service_role'
  );

  const wranglerMain = JSON.parse(fs.readFileSync(path.resolve(root, 'wrangler.jsonc'), 'utf8'));
  assert.equal(
    wranglerMain.name,
    'cosmic-chatbot-saas',
    'I2-4: Main wrangler.jsonc worker name must match live cosmic-chatbot-saas'
  );
  assert.equal(wranglerMain.keep_vars, true, 'wrangler.jsonc must preserve keep_vars: true');
  assert.equal(
    wranglerMain.limits?.cpu_ms,
    30000,
    'I2-4: wrangler.jsonc must set Workers Paid limits.cpu_ms = 30000'
  );
  assert.deepStrictEqual(wranglerMain.queues?.producers, [
    { binding: 'PREP_QUEUE', queue: 'cosmiccouncil-prep-queue' },
  ]);

  const wranglerPrepStripped = fs
    .readFileSync(path.resolve(root, 'wrangler.prep.jsonc'), 'utf8')
    .replace(/^\s*\/\/.*$/gm, '');
  const wranglerPrep = JSON.parse(wranglerPrepStripped);
  assert.equal(wranglerPrep.name, 'cosmiccouncil-prep');
  assert.deepStrictEqual(wranglerPrep.queues?.consumers, [
    {
      queue: 'cosmiccouncil-prep-queue',
      max_batch_size: 1,
      max_concurrency: 1,
      max_retries: 5,
      dead_letter_queue: 'cosmiccouncil-prep-dlq',
    },
  ]);
  assert.deepStrictEqual(wranglerPrep.triggers?.crons, ['*/5 * * * *', '5 0 * * *']);

  const profilesRouteSrc = fs.readFileSync(path.resolve(root, 'server/routes/profiles.ts'), 'utf8');
  for (const reason of ['profile_created', 'profile_birth_updated', 'profile_activated']) {
    assert.ok(
      profilesRouteSrc.includes(`reason: '${reason}'`),
      `server/routes/profiles.ts must wire Queue dispatch reason '${reason}'`
    );
  }
  assert.ok(
    (profilesRouteSrc.match(/dispatchPreparationQueueWakeupNonBlocking\(/g) ?? []).length >= 5,
    'server/routes/profiles.ts must dispatch on create, lazy activation, birth edit, activate, and recompute-dossier'
  );
}

async function testI2_2AutonomousQueueAndCronLifecycle(chris4Chart: CompiledChartData) {
  const db = createInMemorySupabaseState(Date.now());
  resetWorkerStateForTests();
  resetPrepWorkerStateForTests();
  resetPrepQueueProducerStateForTests();
  clearVerifiedTokenCacheForTests();
  setSupabaseAdminOverrideForTest(db.client);
  setSnapshotStoreSupabaseOverrideForTest(db.client);
  setPrepWorkerSupabaseOverrideForTest(db.client);

  const sentSignals: PrepQueueWakeupMessage[] = [];
  let shouldFailQueueSend = false;
  const mockPrepQueue: PrepQueueBinding = {
    async send(msg) {
      if (shouldFailQueueSend) {
        throw new Error('CF queue producer transient outage');
      }
      sentSignals.push(msg);
    },
  };

  const userId = '00000000-0000-4000-8000-0000000000a1';
  const profDraftId = '00000000-0000-4000-8000-0000000000b1';
  const profActiveId = '00000000-0000-4000-8000-0000000000b2';
  const profHistoricId = '00000000-0000-4000-8000-0000000000b3';
  const profFreshId = '00000000-0000-4000-8000-0000000000b4';

  db.users.set(userId, {
    id: userId,
    email: 'i22@example.test',
    full_name: 'I22 Seeker',
    tier: 'pro',
    credits_balance: 500,
    currency_pref: 'USD',
    default_expert: 'vedic_astrologer',
    default_output: 'balanced',
    default_language: 'english',
    referral_code: 'REF-I22',
    referred_by: null,
    must_change_password: false,
    is_admin: false,
    account_status: 'active',
    location_country: null,
    location_city: null,
    last_active_at: null,
    created_at: '2026-12-08T00:00:00.000Z',
  });

  // 1. Verify Migration 037 RPC role guards (42501 for non-service_role)
  db.setJwtRole('authenticated');
  const deniedTargetClaim = await claimJobByProfile(
    db.client,
    'evil',
    profActiveId,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    300
  );
  assert.equal(deniedTargetClaim.job, null);
  assert.equal(deniedTargetClaim.transientError, false);
  const deniedCatchup = await enqueueMissingProfilePreparations(
    db.client,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    10
  );
  assert.equal(deniedCatchup.enqueuedCount, 0);
  assert.equal(deniedCatchup.transientError, false);
  db.setJwtRole('service_role');

  // 2. Verify worker.ts syncs PREP_QUEUE binding on fetch without Node/Express bloat
  const workerEnv = {
    VITE_SUPABASE_URL: 'https://example.supabase.co',
    VITE_SUPABASE_ANON_KEY: 'anon-key',
    PREP_QUEUE: mockPrepQueue,
  };
  const workerCtx = {
    waitUntil: () => {},
    passThroughOnException: () => {},
  } as unknown as WorkerExecutionContext;
  const healthRes = await workerMain.fetch(
    new Request('https://cosmiccouncil.pro/api/health'),
    workerEnv,
    workerCtx
  );
  assert.equal(healthRes.status, 200);
  assert.equal(getPrepQueueBinding(), mockPrepQueue, 'worker.ts must bind env.PREP_QUEUE');

  // 3. Producer cooldown deduplication, forceReset bypass, payload budget, & clean failure fallback
  assert.equal(
    await notifyPreparationQueueWakeup({
      profileId: profActiveId,
      reason: 'profile_created',
      nowMs: 1_000,
    }),
    'sent'
  );
  assert.equal(sentSignals.length, 1);
  assert.ok(Buffer.byteLength(JSON.stringify(sentSignals[0]), 'utf8') < 512);
  assert.equal(
    await notifyPreparationQueueWakeup({
      profileId: profActiveId,
      reason: 'snapshot_pending_miss',
      nowMs: 5_000,
    }),
    'deduped'
  );
  assert.equal(sentSignals.length, 1, 'Duplicate signal within 20s cooldown must be deduplicated');
  assert.equal(
    await notifyPreparationQueueWakeup({
      profileId: profActiveId,
      reason: 'explicit_refresh',
      forceReset: true,
      nowMs: 6_000,
    }),
    'sent'
  );
  assert.equal(sentSignals.length, 2, 'forceReset must bypass dedup cooldown');

  shouldFailQueueSend = true;
  assert.equal(
    await notifyPreparationQueueWakeup({
      profileId: profHistoricId,
      reason: 'profile_created',
      nowMs: 7_000,
    }),
    'failed',
    'Queue send failure must return failed cleanly without throwing'
  );
  shouldFailQueueSend = false;

  resetPrepQueueProducerStateForTests();
  assert.equal(
    await notifyPreparationQueueWakeup({
      profileId: profActiveId,
      reason: 'profile_created',
    }),
    'unavailable',
    'Missing PREP_QUEUE binding in Node dev must degrade cleanly to unavailable'
  );
  setPrepQueueBinding(mockPrepQueue);
  sentSignals.length = 0;

  // 4. Real Express Route Dispatch & Zero Metadata Churn
  const pendingWaitUntil: Promise<unknown>[] = [];
  const app = express();
  app.use(express.json());
  app.use((_req, _res, next) => {
    runWithWaitUntil((p) => {
      pendingWaitUntil.push(p);
    }, () => next());
  });
  app.use('/api/profiles', profilesRouter);
  app.use('/api/intelligence', intelligenceRouter);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const baseApi = `http://127.0.0.1:${addr.port}/api`;

  const flushWaitUntil = async () => {
    while (pendingWaitUntil.length > 0) {
      const batch = pendingWaitUntil.splice(0, pendingWaitUntil.length);
      await Promise.all(batch);
    }
  };

  let pipelineCalls = 0;
  setNatalPipelineObserverForTest(() => {
    pipelineCalls += 1;
  });
  const prevCf = process.env.CLOUDFLARE_WORKER;

  try {
    db.profiles.set(profActiveId, {
      id: profActiveId,
      user_id: userId,
      name: 'Active Test Chart',
      short_name: 'ATC',
      is_default: true,
      birth_date: chris4Chart.meta?.birthDate || '1985-12-25',
      birth_time: chris4Chart.meta?.birthTime || '04:33:00',
      birth_city: 'Bardhaman',
      birth_state: 'West Bengal',
      birth_country: 'India',
      latitude: 23.25572,
      longitude: 87.85691,
      timezone_offset: 5.5,
      is_activated: true,
      updated_at: '2026-12-08T09:00:00.000Z',
      created_at: '2026-12-08T09:00:00.000Z',
      chart_json: chris4Chart,
    });

    // Metadata-only PATCH + life-context PATCH -> 0 queue rows, 0 CF Queue wakeups!
    const metaPatch = await fetch(`${baseApi}/profiles/${profActiveId}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer token-${userId}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ short_name: 'Renamed', is_starred: true, tags: ['family'] }),
    });
    assert.equal(metaPatch.status, 200);
    const lcPatch = await fetch(`${baseApi}/profiles/${profActiveId}/life-context`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer token-${userId}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ patch: { marital_status: 'married' } }),
    });
    assert.equal(lcPatch.status, 200);
    await flushWaitUntil();
    assert.equal(db.queue.size, 0, 'Metadata and life-context edits must enqueue 0 DB jobs');
    assert.equal(sentSignals.length, 0, 'Metadata and life-context edits must emit 0 Queue wakeups');

    // Unactivated draft WITH chart_json receives birth_time edit -> DB job + Queue wakeup!
    const profBirthEditId = '00000000-0000-4000-8000-0000000000b5';
    db.profiles.set(profBirthEditId, {
      id: profBirthEditId,
      user_id: userId,
      name: 'Birth Edit Target',
      short_name: 'BET',
      is_default: false,
      birth_date: '1985-12-25',
      birth_time: '04:33:00',
      birth_city: 'Bardhaman',
      birth_state: 'West Bengal',
      birth_country: 'India',
      latitude: 23.25572,
      longitude: 87.85691,
      timezone_offset: 5.5,
      is_activated: false,
      updated_at: '2026-12-08T09:10:00.000Z',
      created_at: '2026-12-08T09:10:00.000Z',
      chart_json: chris4Chart,
    });
    const birthPatch = await fetch(`${baseApi}/profiles/${profBirthEditId}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer token-${userId}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ birth_time: '04:45:00' }),
    });
    assert.equal(birthPatch.status, 200);
    await flushWaitUntil();
    assert.equal(db.queue.size, 1, 'Birth-time edit must enqueue DB preparation job');
    assert.equal(sentSignals.length, 1);
    assert.equal(sentSignals[0].profileId, profBirthEditId);
    assert.equal(sentSignals[0].reason, 'profile_birth_updated');

    // Clear queue & test POST /api/intelligence/profiles/:id/refresh on CF Worker -> 202 + wakeup!
    db.queue.clear();
    sentSignals.length = 0;
    process.env.CLOUDFLARE_WORKER = '1';
    const refreshRes = await fetch(`${baseApi}/intelligence/profiles/${profActiveId}/refresh`, {
      method: 'POST',
      headers: { Authorization: `Bearer token-${userId}` },
    });
    assert.equal(refreshRes.status, 202);
    await flushWaitUntil();
    assert.equal(db.queue.size, 1);
    assert.equal(sentSignals.length, 1);
    assert.equal(sentSignals[0].profileId, profActiveId);
    assert.equal(sentSignals[0].reason, 'explicit_refresh');

    // 5. Real worker.prep.ts Queue Consumer Execution + Duplicate Delivery Idempotency
    const makeBatch = (
      body: PrepQueueMessageBody,
      msgId: string,
      attempts = 1
    ): {
      batch: CfMessageBatch<PrepQueueMessageBody>;
      acked: string[];
      retried: Array<{ id: string; delaySeconds?: number }>;
    } => {
      const acked: string[] = [];
      const retried: Array<{ id: string; delaySeconds?: number }> = [];
      const msg: CfMessage<PrepQueueMessageBody> = {
        id: msgId,
        timestamp: new Date(db.getNowMs()),
        body,
        attempts,
        ack: () => acked.push(msgId),
        retry: (opts) => retried.push({ id: msgId, delaySeconds: opts?.delaySeconds }),
      };
      return {
        batch: {
          queue: 'cosmiccouncil-prep-queue',
          messages: [msg],
          ackAll: () => acked.push(msgId),
          retryAll: (opts) => retried.push({ id: msgId, delaySeconds: opts?.delaySeconds }),
        },
        acked,
        retried,
      };
    };

    const prepEnvGated = {
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_mock',
      PREP_CRON_CATCHUP_ENABLED: 'false',
      PREP_CANARY_PROFILE_ID: profActiveId.toUpperCase(),
    };
    const prepEnv = {
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_mock',
      PREP_CRON_CATCHUP_ENABLED: 'true',
    };
    const prepCtx = { waitUntil: () => {}, passThroughOnException: () => {} } as unknown as WorkerExecutionContext;

    const gatedHealth = await workerPrep.fetch(
      new Request('https://prep.local/health'),
      prepEnvGated,
      prepCtx
    );
    assert.equal(gatedHealth.status, 200);
    const gatedHealthJson = (await gatedHealth.json()) as {
      cronCatchupEnabled: boolean;
      canaryLockActive: boolean;
    };
    assert.equal(gatedHealthJson.cronCatchupEnabled, false);
    assert.equal(gatedHealthJson.canaryLockActive, true);

    db.advanceMs(Math.max(1_000, Date.now() - db.getNowMs() + 1_000));

    // Canary Queue gate: non-canary profileId (and empty payload) must ack with 0 compute, preserving DB pending job
    pipelineCalls = 0;
    const nonCanaryDelivery = makeBatch(
      { profileId: profBirthEditId, bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION },
      'msg-non-canary-0001'
    );
    await workerPrep.queue(nonCanaryDelivery.batch, prepEnvGated, prepCtx);
    assert.deepStrictEqual(nonCanaryDelivery.acked, ['msg-non-canary-0001']);
    assert.equal(pipelineCalls, 0, 'Canary lock must skip non-canary profile queue messages');

    const emptyCanaryDelivery = makeBatch({}, 'msg-non-canary-empty');
    await workerPrep.queue(emptyCanaryDelivery.batch, prepEnvGated, prepCtx);
    assert.deepStrictEqual(emptyCanaryDelivery.acked, ['msg-non-canary-empty']);
    assert.equal(pipelineCalls, 0, 'Canary lock must skip queue messages missing profileId');

    // Allowed canary profileId executes cleanly even while PREP_CANARY_PROFILE_ID is active
    pipelineCalls = 0;
    const firstDelivery = makeBatch(sentSignals[0], 'msg-first-1111');
    await workerPrep.queue(firstDelivery.batch, prepEnvGated, prepCtx);
    assert.deepStrictEqual(firstDelivery.acked, ['msg-first-1111']);
    assert.equal(firstDelivery.retried.length, 0);
    assert.equal(pipelineCalls, 1, 'Queue delivery for matching canary profile must execute preparation once');
    assert.equal(Array.from(db.queue.values())[0]?.status, 'completed');
    assert.equal(db.snapshots.size, 1);

    // Duplicate delivery for same profileId -> idempotent ack with 0 recomputation!
    pipelineCalls = 0;
    const dupDelivery = makeBatch(sentSignals[0], 'msg-dup-2222');
    await workerPrep.queue(dupDelivery.batch, prepEnv, prepCtx);
    assert.deepStrictEqual(dupDelivery.acked, ['msg-dup-2222']);
    assert.equal(pipelineCalls, 0, 'Duplicate queue delivery must perform 0 recomputation');

    // Overlap guard: while job is actively 'processing' (Cron claimed), Queue delivery acks safely with 0 compute!
    const qEntry = Array.from(db.queue.values())[0]!;
    qEntry.status = 'processing';
    qEntry.locked_by = 'cf-prep-cron-active';
    qEntry.locked_at = new Date(db.getNowMs()).toISOString();
    qEntry.attempts = 1;
    pipelineCalls = 0;
    const overlapDelivery = makeBatch({ profileId: profActiveId, bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION }, 'msg-overlap-3333');
    await workerPrep.queue(overlapDelivery.batch, prepEnv, prepCtx);
    assert.deepStrictEqual(overlapDelivery.acked, ['msg-overlap-3333']);
    assert.equal(pipelineCalls, 0, 'Overlapping Queue delivery must NOT double-run an active Cron job');
    qEntry.status = 'completed';
    qEntry.locked_by = null;
    qEntry.locked_at = null;

    // 6. Cron Recovery & Historical Pre-030 Catch-Up (via worker.prep.ts scheduled)
    db.profiles.set(profDraftId, {
      id: profDraftId,
      user_id: userId,
      name: 'Uncompiled Draft',
      birth_date: '1992-01-01',
      birth_time: '10:00:00',
      birth_city: 'Pune',
      birth_country: 'India',
      latitude: 18.52,
      longitude: 73.85,
      timezone_offset: 5.5,
      is_activated: false,
      updated_at: '2026-12-01T00:00:00.000Z',
      chart_json: null,
    });
    // Historical activated profile without queue row or snapshot (pre-030 simulation)
    db.profiles.set(profHistoricId, {
      id: profHistoricId,
      user_id: userId,
      name: 'Historical Pre-030 Activated',
      birth_date: '1985-12-25',
      birth_time: '04:33:00',
      birth_city: 'Bardhaman',
      birth_country: 'India',
      latitude: 23.25572,
      longitude: 87.85691,
      timezone_offset: 5.5,
      is_activated: true,
      updated_at: '2026-11-15T00:00:00.000Z',
      chart_json: chris4Chart,
    });
    // Already up-to-date profile -> catch-up must NOT enqueue it
    db.profiles.set(profFreshId, {
      id: profFreshId,
      user_id: userId,
      name: 'Already Fresh',
      birth_date: '1985-12-25',
      birth_time: '04:33:00',
      birth_city: 'Bardhaman',
      birth_country: 'India',
      latitude: 23.25572,
      longitude: 87.85691,
      timezone_offset: 5.5,
      is_activated: true,
      updated_at: '2026-12-01T00:00:00.000Z',
      chart_json: chris4Chart,
    });
    db.snapshots.set(`${profFreshId}::h_fresh::${CHART_INTELLIGENCE_BUNDLE_VERSION}`, {
      profile_id: profFreshId,
      user_id: userId,
      natal_cache_identity_hash: 'h_fresh',
      engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      bridge_status: 'partial_bridged',
      dataset_provenance_json: {
        profileUpdatedAt: '2026-12-01T00:00:00.000Z',
        bridgeReport: { bridgeStatus: 'partial_bridged', missingInputs: [], caveats: [] },
      },
      updated_at: '2026-12-01T00:00:00.000Z',
    });

    // Missed queue send simulation: existing pending row from failed PREP_QUEUE.send
    db.queue.set('job_missed_send', {
      id: 'job_missed_send',
      profile_id: profBirthEditId,
      user_id: userId,
      profile_updated_at: '2026-12-08T09:10:00.000Z',
      engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      status: 'pending',
      attempts: 0,
      max_attempts: 5,
      error_message: null,
      locked_at: null,
      locked_by: null,
      next_retry_at: new Date(db.getNowMs()).toISOString(),
      created_at: new Date(db.getNowMs()).toISOString(),
      updated_at: new Date(db.getNowMs()).toISOString(),
    });

    // Cron catch-up gate: when PREP_CRON_CATCHUP_ENABLED is unset/'false', scheduled() skips queue drain
    pipelineCalls = 0;
    const cronController: CfScheduledController = {
      scheduledTime: db.getNowMs(),
      cron: '*/5 * * * *',
      noRetry: () => {},
    };
    await workerPrep.scheduled(cronController, prepEnvGated, prepCtx);
    assert.equal(pipelineCalls, 0, 'Gated Cron tick must perform 0 queue/catch-up computations');
    assert.equal(
      db.queue.get('job_missed_send')?.status,
      'pending',
      'Gated Cron tick must leave pre-existing pending jobs untouched'
    );
    assert.equal(
      Array.from(db.queue.values()).some((q) => q.profile_id === profHistoricId),
      false,
      'Gated Cron tick must NOT enqueue historical profiles'
    );

    // Enabling PREP_CRON_CATCHUP_ENABLED='true' recovers missed pending job & historical profile
    await workerPrep.scheduled(cronController, prepEnv, prepCtx);

    assert.equal(pipelineCalls, 2, 'Enabled Cron tick must recover missed pending job AND historical pre-030 profile');
    assert.equal(db.queue.get('job_missed_send')?.status, 'completed');
    const histQueue = Array.from(db.queue.values()).find((q) => q.profile_id === profHistoricId);
    assert.equal(histQueue?.status, 'completed', 'Historical pre-030 profile must complete via Cron');
    assert.equal(
      Array.from(db.queue.values()).some((q) => q.profile_id === profDraftId),
      false,
      'NULL chart_json draft must NEVER be enqueued by catch-up'
    );
    assert.equal(
      Array.from(db.queue.values()).some((q) => q.profile_id === profFreshId),
      false,
      'Up-to-date snapshot profile must NEVER be re-enqueued by catch-up'
    );

    // Second Cron tick (idle) -> 0 compute, 0 enqueues!
    pipelineCalls = 0;
    await workerPrep.scheduled(
      { ...cronController, scheduledTime: db.getNowMs() + 300_000 },
      prepEnv,
      prepCtx
    );
    assert.equal(pipelineCalls, 0, 'Idle Cron tick must perform 0 computations');

    // 7. Cron boundedness + Expired lease recovery + Stale concurrent edit + Queue failure backoff
    // (a) Bounded drain: 5 pending jobs -> maxJobsPerTick=3 processes 3 then 2
    for (let i = 1; i <= 5; i += 1) {
      const pid = `00000000-0000-4000-8000-0000000000c${i}`;
      db.profiles.set(pid, {
        ...db.profiles.get(profActiveId)!,
        id: pid,
        name: `Batch Bound ${i}`,
        updated_at: '2026-12-08T10:00:00.000Z',
      });
      db.queue.set(`job_bound_${i}`, {
        id: `job_bound_${i}`,
        profile_id: pid,
        user_id: userId,
        profile_updated_at: '2026-12-08T10:00:00.000Z',
        engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
        status: 'pending',
        attempts: 0,
        max_attempts: 5,
        error_message: null,
        locked_at: null,
        locked_by: null,
        next_retry_at: new Date(db.getNowMs()).toISOString(),
        created_at: new Date(db.getNowMs() + i).toISOString(),
        updated_at: new Date(db.getNowMs()).toISOString(),
      });
    }
    const sweep1 = await runBoundedCronRecoverySweep(db.client, {
      workerId: 'cron-bound-1',
      maxJobsPerTick: 3,
    });
    assert.equal(sweep1.claimedCount, 3);
    assert.equal(sweep1.completedCount, 3);
    const sweep2 = await runBoundedCronRecoverySweep(db.client, {
      workerId: 'cron-bound-2',
      maxJobsPerTick: 3,
    });
    assert.equal(sweep2.claimedCount, 2);
    assert.equal(sweep2.completedCount, 2);

    // (b) Stale concurrent edit during handlePreparationQueueSignal -> reschedules with delaySeconds: 2 and re-runs cleanly!
    const stalePid = '00000000-0000-4000-8000-0000000000c1';
    db.profiles.get(stalePid)!.updated_at = '2026-12-08T12:00:00.000Z';
    const staleJob = Array.from(db.queue.values()).find((q) => q.profile_id === stalePid)!;
    staleJob.status = 'pending';
    staleJob.attempts = 0;
    staleJob.profile_updated_at = '2026-12-08T12:00:00.000Z';

    const staleSigOut = await handlePreparationQueueSignal(db.client, {
      workerId: 'q-stale-test',
      profileId: stalePid,
      msgAttempts: 1,
      beforePublishHook: async () => {
        db.profiles.get(stalePid)!.updated_at = '2026-12-08T12:05:00.000Z';
      },
    });
    assert.equal(staleSigOut.action, 'retry');
    assert.equal(staleSigOut.delaySeconds, 2);
    assert.equal(staleSigOut.disposition, 'stale_profile_rescheduled');
    assert.equal(staleJob.status, 'pending');
    assert.equal(staleJob.profile_updated_at, '2026-12-08T12:05:00.000Z');

    // Simulate CF Queue 2-second retry delay before re-delivery
    db.advanceMs(Math.max(2_000, Date.now() - db.getNowMs() + 2_000));
    const redeliveredOut = await handlePreparationQueueSignal(db.client, {
      workerId: 'q-stale-retry',
      profileId: stalePid,
      msgAttempts: 2,
    });
    assert.equal(redeliveredOut.action, 'ack');
    assert.equal(redeliveredOut.disposition, 'completed');
    assert.equal(staleJob.status, 'completed');

    // (c) Expired abandoned lease recovered by Cron
    staleJob.status = 'processing';
    staleJob.locked_by = 'crashed-worker';
    staleJob.locked_at = new Date(db.getNowMs() - 600_000).toISOString();
    staleJob.attempts = 1;
    const sweepLease = await runBoundedCronRecoverySweep(db.client, {
      workerId: 'cron-lease-recover',
      leaseSec: 300,
    });
    assert.equal(sweepLease.claimedCount, 1);
    assert.equal(sweepLease.completedCount, 1);
    assert.equal(staleJob.status, 'completed');

    // (d) Transient processing failure -> backoff delay & terminal failure ack (no DLQ strand)
    const missingProfJobId = 'job_missing_prof';
    db.queue.set(missingProfJobId, {
      id: missingProfJobId,
      profile_id: '00000000-0000-4000-8000-0000000000ff',
      user_id: userId,
      profile_updated_at: '2026-12-08T10:00:00.000Z',
      engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      status: 'pending',
      attempts: 0,
      max_attempts: 5,
      error_message: null,
      locked_at: null,
      locked_by: null,
      next_retry_at: new Date(db.getNowMs()).toISOString(),
      created_at: new Date(db.getNowMs()).toISOString(),
      updated_at: new Date(db.getNowMs()).toISOString(),
    });
    const fail1 = await handlePreparationQueueSignal(db.client, {
      workerId: 'q-fail-1',
      profileId: '00000000-0000-4000-8000-0000000000ff',
      msgAttempts: 1,
      maxQueueRetries: 5,
      nowMs: db.getNowMs(),
    });
    assert.equal(fail1.action, 'retry');
    assert.equal(fail1.disposition, 'failed_retryable');
    assert.equal(fail1.delaySeconds, 62);

    // Exhaust attempts -> terminal failed acks cleanly without DLQ poison pill
    const fRow = db.queue.get(missingProfJobId)!;
    fRow.attempts = 4;
    fRow.next_retry_at = new Date(db.getNowMs()).toISOString();
    const fail5 = await handlePreparationQueueSignal(db.client, {
      workerId: 'q-fail-5',
      profileId: '00000000-0000-4000-8000-0000000000ff',
      msgAttempts: 5,
      maxQueueRetries: 5,
      nowMs: db.getNowMs(),
    });
    assert.equal(fail5.action, 'ack');
    assert.equal(fail5.disposition, 'failed_terminal');
    assert.equal(fRow.status, 'failed');
  } finally {
    if (prevCf === undefined) delete process.env.CLOUDFLARE_WORKER;
    else process.env.CLOUDFLARE_WORKER = prevCf;
    setNatalPipelineObserverForTest(null);
    setSupabaseAdminOverrideForTest(null);
    setSnapshotStoreSupabaseOverrideForTest(null);
    setPrepWorkerSupabaseOverrideForTest(null);
    resetWorkerStateForTests();
    resetPrepWorkerStateForTests();
    resetPrepQueueProducerStateForTests();
    clearVerifiedTokenCacheForTests();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

async function testI2_3TransitInfrastructureAndPrewarm(chris4Chart: CompiledChartData) {
  const root = process.cwd();

  // 1. Static audits: admin query column fix, dailyTransitsService purity, /api/transits/today hardening
  const adminSrc = fs.readFileSync(path.resolve(root, 'server/routes/admin.ts'), 'utf8');
  assert.ok(
    adminSrc.includes("from('daily_transits').select('transit_date', { count: 'exact', head: true })"),
    'admin.ts must query transit_date on daily_transits'
  );
  assert.equal(
    /from\(['"]daily_transits['"]\)\.select\(['"]date['"]/.test(adminSrc),
    false,
    'admin.ts must not contain legacy daily_transits.select("date") defect'
  );

  const dailyServiceSrc = fs.readFileSync(
    path.resolve(root, 'server/services/dailyTransitsService.ts'),
    'utf8'
  );
  assert.equal(
    /['"]node:[^'"]+['"]/.test(dailyServiceSrc),
    false,
    'dailyTransitsService.ts must have 0 node:* imports'
  );
  assert.equal(
    /from\s+['"][^'"]*(?:platformSettings|enginePromptDefaults)/.test(dailyServiceSrc),
    false,
    'dailyTransitsService.ts must not import platformSettings or enginePromptDefaults'
  );

  const serverAppSrc = fs.readFileSync(path.resolve(root, 'server/app.ts'), 'utf8');
  assert.ok(
    serverAppSrc.includes("import(\n        './services/dailyTransitsService'\n      )") &&
      serverAppSrc.includes("logger.error('[api/transits/today]"),
    'server/app.ts /api/transits/today must use dailyTransitsService and logger.error'
  );

  // 2. Prepare mocked DB, fetch interceptor, and clean env
  const db = createInMemorySupabaseState(Date.now());
  resetDailyTransitsCacheForTests();
  resetPrepWorkerStateForTests();
  clearVerifiedTokenCacheForTests();
  setSupabaseAdminOverrideForTest(db.client);
  setSnapshotStoreSupabaseOverrideForTest(db.client);
  setPrepWorkerSupabaseOverrideForTest(db.client);

  const prevAstrologyKey = process.env.FREE_ASTROLOGY_API_KEY;
  const prevAstroKey = process.env.FREE_ASTRO_API_KEY;
  const prevAstrologyRate = process.env.FREE_ASTROLOGY_RATE_MS;
  const prevAstroRate = process.env.FREE_ASTRO_RATE_MS;
  const prevNodeEnv = process.env.NODE_ENV;
  const originalFetch = globalThis.fetch;

  const sampleApiPlanetsPayload = {
    output: [
      {
        Ascendant: { name: 'Ascendant', fullDegree: 15.2, isRetro: 'false' },
        Sun: { name: 'Sun', fullDegree: 235.5, isRetro: 'false' },
        Moon: { name: 'Moon', fullDegree: 42.1, isRetro: 'false' },
        Mars: { name: 'Mars', fullDegree: 98.4, isRetro: 'false' },
        Mercury: { name: 'Mercury', fullDegree: 244.8, isRetro: 'false' },
        Jupiter: { name: 'Jupiter', fullDegree: 74.25, isRetro: 'true' },
        Venus: { name: 'Venus', fullDegree: 279.6, isRetro: 'false' },
        Saturn: { name: 'Saturn', fullDegree: 332.15, isRetro: 'false' },
        Rahu: { name: 'Rahu', fullDegree: 318.7, isRetro: 'true' },
        Ketu: { name: 'Ketu', fullDegree: 138.7, isRetro: 'true' },
      },
    ],
  };

  const sampleV2FreeAstroPayload = {
    chart: {
      planets: [
        { name: 'Sun', absolute_degree: 236.1, is_retrograde: false },
        { name: 'Moon', absolute_degree: 55.2, is_retrograde: false },
        { name: 'Mars', absolute_degree: 99.4, is_retrograde: false },
        { name: 'Mercury', absolute_degree: 245.1, is_retrograde: false },
        { name: 'Jupiter', absolute_degree: 74.5, is_retrograde: true },
        { name: 'Venus', absolute_degree: 280.2, is_retrograde: false },
        { name: 'Saturn', absolute_degree: 332.3, is_retrograde: false },
        { name: 'Rahu', absolute_degree: 318.6, is_retrograde: true },
        { name: 'Ketu', absolute_degree: 138.6, is_retrograde: true },
      ],
    },
  };

  let externalFetchCalls = 0;
  let externalShouldFail = false;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (urlStr.startsWith('https://json.freeastrologyapi.com/')) {
      externalFetchCalls += 1;
      if (externalShouldFail) {
        return new Response('Upstream outage secret=FREE_ASTROLOGY_TEST_KEY_SHOULD_NOT_LEAK', {
          status: 502,
        });
      }
      return new Response(JSON.stringify(sampleApiPlanetsPayload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (urlStr.startsWith('https://api.freeastroapi.com/')) {
      externalFetchCalls += 1;
      if (externalShouldFail) {
        return new Response('Upstream V2 outage', { status: 503 });
      }
      return new Response(JSON.stringify(sampleV2FreeAstroPayload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return originalFetch(input, init);
  }) as typeof fetch;

  try {
    process.env.FREE_ASTROLOGY_API_KEY = 'FREE_ASTROLOGY_TEST_KEY_SHOULD_NOT_LEAK';
    delete process.env.FREE_ASTRO_API_KEY;
    process.env.FREE_ASTROLOGY_RATE_MS = '0';
    process.env.FREE_ASTRO_RATE_MS = '0';

    // 3. Authoritative DB hit -> 0 external calls & preserves provenance
    const dayHit = '2026-12-10';
    db.dailyTransits.set(dayHit, {
      transit_date: dayHit,
      transits_json: sampleApiPlanetsPayload.output[0]
        ? Object.entries(sampleApiPlanetsPayload.output[0])
            .filter(([k]) => k !== 'Ascendant')
            .map(([k, v]) => ({
              name: k,
              longitude: v.fullDegree,
              signIndex: Math.floor(v.fullDegree / 30) % 12,
              degreeInSign: v.fullDegree % 30,
              isRetrograde: v.isRetro === 'true',
            }))
        : [],
      transits_text: `GLOBAL GOCHAR (TRANSITS) FOR ${dayHit} (Sidereal Lahiri · Provider: freeastrologyapi):\n- Sun: Scorpio`,
    });
    externalFetchCalls = 0;
    const hitRes = await getOrFetchDailyTransits({
      supabase: db.client,
      todayIso: dayHit,
      nowMs: Date.parse(`${dayHit}T10:00:00.000Z`),
    });
    assert.equal(externalFetchCalls, 0, 'Authoritative DB hit must perform 0 external API calls');
    assert.equal(hitRes.source, 'provider_api');
    assert.equal(hitRes.providerId, 'freeastrologyapi');
    assert.equal(hitRes.slowTransitPairs.length, 4);
    assert.ok(hitRes.westernPlanets.length >= 9);

    // 4. Outage -> deterministic fallback cached with short TTL (never overwrites DB) -> auto-upgrade on recovery!
    resetDailyTransitsCacheForTests();
    const dayOutage = '2026-12-12';
    const t0 = Date.parse(`${dayOutage}T08:00:00.000Z`);
    externalShouldFail = true;
    externalFetchCalls = 0;

    const fallbackRes1 = await getOrFetchDailyTransits({
      supabase: db.client,
      todayIso: dayOutage,
      nowMs: t0,
    });
    assert.equal(externalFetchCalls, 1);
    assert.equal(fallbackRes1.source, 'deterministic_fallback');
    assert.equal(fallbackRes1.providerId, 'deterministic_ephemeris');
    assert.equal(
      db.dailyTransits.has(dayOutage),
      false,
      'Deterministic fallback must NOT be written into authoritative daily_transits DB cache'
    );

    // Within 12-min TTL: returns cached fallback without hammering failing external API
    const fallbackRes2 = await getOrFetchDailyTransits({
      supabase: db.client,
      todayIso: dayOutage,
      nowMs: t0 + 5 * 60_000,
    });
    assert.equal(externalFetchCalls, 1, 'Fallback within short TTL must not re-call external API');
    assert.equal(fallbackRes2.source, 'deterministic_fallback');

    // Past 12-min TTL + provider recovered -> upgrades automatically to provider_api & persists DB row!
    externalShouldFail = false;
    const recoveredRes = await getOrFetchDailyTransits({
      supabase: db.client,
      todayIso: dayOutage,
      nowMs: t0 + 13 * 60_000,
    });
    assert.equal(externalFetchCalls, 2);
    assert.equal(recoveredRes.source, 'provider_api');
    assert.equal(recoveredRes.providerId, 'freeastrologyapi');
    assert.ok(db.dailyTransits.has(dayOutage), 'Recovered authoritative transit must persist to DB');

    // Existing legacy fallback DB row ("— Ephemeris") must also automatically upgrade when provider recovers
    resetDailyTransitsCacheForTests();
    const dayUpgradeDb = '2026-12-13';
    db.dailyTransits.set(dayUpgradeDb, {
      transit_date: dayUpgradeDb,
      transits_json: [{ name: 'Jupiter', longitude: 74.25, signIndex: 2, degreeInSign: 14.25 }],
      transits_text: `GLOBAL GOCHAR (TRANSITS) FOR ${dayUpgradeDb} (Sidereal Lahiri — Ephemeris):\n- Jupiter: Gemini`,
    });
    externalFetchCalls = 0;
    const upgradedDbRes = await getOrFetchDailyTransits({
      supabase: db.client,
      todayIso: dayUpgradeDb,
      nowMs: Date.parse(`${dayUpgradeDb}T01:00:00.000Z`),
    });
    assert.equal(externalFetchCalls, 1, 'Legacy fallback DB row should attempt authoritative upgrade');
    assert.equal(upgradedDbRes.source, 'provider_api');
    assert.ok(
      String(db.dailyTransits.get(dayUpgradeDb)?.transits_text || '').includes('Provider: freeastrologyapi')
    );

    // 5. Defensive math hardening on malformed/stringified/null fields
    const malformedPlanets = [
      null,
      {
        name: 'Jupiter',
        longitude: '74.25',
        signIndex: '2',
        degreeInSign: '14.25',
        isRetrograde: 'R',
      },
      {
        name: 'Saturn',
        longitude: 'not-a-number',
        signIndex: null,
        degreeInSign: { bad: true },
        isRetrograde: 'false',
      },
      {
        name: 'Rahu',
        longitude: null,
        signIndex: 10,
        degreeInSign: 18.7,
        isRetrograde: 1,
      },
    ] as unknown as PlanetPosition[];

    const safeSlow = computeSlowPlanetTransitPairs(malformedPlanets, '2026-12-11');
    assert.equal(safeSlow.length, 4);
    for (const pair of safeSlow) {
      assert.equal(Number.isFinite(pair.currentDegreeInSign), true);
      assert.equal(Number.isFinite(pair.currentSignIndex), true);
      assert.equal(Number.isFinite(pair.daysUntilIngress), true);
    }

    const safeWestern = computeWesternDailyTransits(malformedPlanets, '2026-12-11');
    assert.ok(safeWestern.length >= 6);
    for (const wp of safeWestern) {
      assert.equal(Number.isFinite(wp.longitude), true);
      assert.equal(Number.isFinite(wp.degreeInSign), true);
      assert.equal(Number.isFinite(wp.signIndex), true);
    }

    // 6. Real Express /api/transits/today route test (including freeastroapi DB selection + 503 + sanitized 500)
    const userId = '00000000-0000-4000-8000-0000000000e3';
    db.users.set(userId, {
      id: userId,
      email: 'i23@example.test',
      full_name: 'I23 Tester',
      tier: 'pro',
      credits_balance: 100,
      currency_pref: 'USD',
      default_expert: 'vedic_astrologer',
      default_output: 'balanced',
      default_language: 'english',
      referral_code: 'REF-I23',
      referred_by: null,
      must_change_password: false,
      is_admin: false,
      account_status: 'active',
      location_country: null,
      location_city: null,
      last_active_at: null,
      created_at: '2026-12-08T00:00:00.000Z',
    });

    const app = createExpressApp();
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as { port: number }).port;
    const todayUrl = `http://127.0.0.1:${port}/api/transits/today`;

    try {
      // (a) Active DB provider = freeastroapi with ONLY FREE_ASTRO_API_KEY set -> 200 (no false 503!)
      resetDailyTransitsCacheForTests();
      db.dailyTransits.clear();
      delete process.env.FREE_ASTROLOGY_API_KEY;
      process.env.FREE_ASTRO_API_KEY = 'FREE_ASTRO_TEST_KEY_SHOULD_NOT_LEAK';
      db.platformSettings.set('birth_chart_conversion_config', {
        key: 'birth_chart_conversion_config',
        value_json: { astrology_provider: 'freeastroapi' },
      });

      const okRes = await originalFetch(todayUrl, {
        headers: { Authorization: `Bearer token-${userId}` },
      });
      assert.equal(okRes.status, 200);
      const okJson = (await okRes.json()) as { source: string; providerId: string };
      assert.equal(okJson.source, 'provider_api');
      assert.equal(okJson.providerId, 'freeastroapi');

      // (b) Missing key for active provider -> 503
      resetDailyTransitsCacheForTests();
      delete process.env.FREE_ASTRO_API_KEY;
      const missingRes = await originalFetch(todayUrl, {
        headers: { Authorization: `Bearer token-${userId}` },
      });
      assert.equal(missingRes.status, 503);
      const missingJson = (await missingRes.json()) as { error: string };
      assert.ok(missingJson.error.includes('FREE_ASTRO_API_KEY'));

      // (c) Caught route error logs via logger.error and returns sanitized 500 (zero secret leakage)
      resetDailyTransitsCacheForTests();
      process.env.FREE_ASTRO_API_KEY = 'FREE_ASTRO_TEST_KEY_SHOULD_NOT_LEAK';
      const loggedErrors: string[] = [];
      const origConsoleError = console.error;
      console.error = (...args: unknown[]) => {
        loggedErrors.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' '));
      };

      setDailyTransitsErrorOverrideForTest(
        new Error('Upstream failure FREE_ASTRO_TEST_KEY_SHOULD_NOT_LEAK')
      );
      const errRes = await originalFetch(todayUrl, {
        headers: { Authorization: `Bearer token-${userId}` },
      });
      setDailyTransitsErrorOverrideForTest(null);
      console.error = origConsoleError;

      assert.equal(errRes.status, 500);
      const errJson = (await errRes.json()) as { error: string };
      assert.equal(errJson.error, 'Failed to fetch daily transits');
      assert.equal(JSON.stringify(errJson).includes('FREE_ASTRO_TEST_KEY_SHOULD_NOT_LEAK'), false);
      assert.ok(
        loggedErrors.some((line) => line.includes('[api/transits/today]')),
        'Route error must be logged via logger.error for CF issues visibility'
      );
      assert.equal(
        loggedErrors.some((line) => line.includes('FREE_ASTRO_TEST_KEY_SHOULD_NOT_LEAK')),
        false,
        'Logger must redact FREE_ASTRO_API_KEY in logs'
      );
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }

    // 7. worker.prep.ts scheduled() UTC-daily prewarm ("5 0 * * *") + rollout/outage non-fatal recovery
    resetDailyTransitsCacheForTests();
    resetPrepWorkerStateForTests();
    setPrepWorkerSupabaseOverrideForTest(db.client);
    db.dailyTransits.clear();
    db.platformSettings.clear();
    process.env.FREE_ASTROLOGY_API_KEY = 'FREE_ASTROLOGY_TEST_KEY_SHOULD_NOT_LEAK';
    delete process.env.FREE_ASTRO_API_KEY;

    const prepEnv = {
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_mock',
      FREE_ASTROLOGY_API_KEY: 'FREE_ASTROLOGY_TEST_KEY_SHOULD_NOT_LEAK',
      PREP_CRON_CATCHUP_ENABLED: 'true',
    };
    const prepCtx = { waitUntil: () => {}, passThroughOnException: () => {} } as unknown as WorkerExecutionContext;

    const day1Iso = '2026-12-14';
    const day1Ms = Date.parse(`${day1Iso}T00:05:00.000Z`);
    externalShouldFail = false;
    externalFetchCalls = 0;

    await workerPrep.scheduled(
      { scheduledTime: day1Ms, cron: '5 0 * * *', noRetry: () => {} },
      prepEnv,
      prepCtx
    );
    assert.equal(externalFetchCalls, 1, 'Daily 5 0 * * * cron must prewarm today UTC transits once');
    assert.ok(db.dailyTransits.has(day1Iso));

    // Subsequent 5-min cron on same UTC day performs 0 extra transit API calls
    await workerPrep.scheduled(
      { scheduledTime: day1Ms + 5 * 60_000, cron: '*/5 * * * *', noRetry: () => {} },
      prepEnv,
      prepCtx
    );
    assert.equal(externalFetchCalls, 1, 'Same UTC day */5 cron must reuse warm transit state with 0 API calls');

    // Rollover to day2 during provider outage -> non-fatal! Queue job MUST still be processed!
    const day2Iso = '2026-12-15';
    const day2Ms = Date.parse(`${day2Iso}T00:05:00.000Z`);
    const prepProfId = '00000000-0000-4000-8000-0000000000d2';
    const jobReadyIso = new Date(db.getNowMs() - 1_000).toISOString();
    db.profiles.set(prepProfId, {
      id: prepProfId,
      user_id: userId,
      name: 'Prewarm Outage Queue Safety',
      birth_date: chris4Chart.meta?.birthDate || '1985-12-25',
      birth_time: chris4Chart.meta?.birthTime || '04:33:00',
      birth_city: 'Bardhaman',
      birth_country: 'India',
      latitude: 23.25572,
      longitude: 87.85691,
      timezone_offset: 5.5,
      is_activated: true,
      updated_at: jobReadyIso,
      chart_json: chris4Chart,
    });
    db.queue.clear();
    db.queue.set('job_outage_resilient', {
      id: 'job_outage_resilient',
      profile_id: prepProfId,
      user_id: userId,
      profile_updated_at: jobReadyIso,
      engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      status: 'pending',
      attempts: 0,
      max_attempts: 5,
      error_message: null,
      locked_at: null,
      locked_by: null,
      next_retry_at: jobReadyIso,
      created_at: jobReadyIso,
      updated_at: jobReadyIso,
    });

    externalShouldFail = true;
    externalFetchCalls = 0;
    await workerPrep.scheduled(
      { scheduledTime: day2Ms, cron: '*/5 * * * *', noRetry: () => {} },
      prepEnv,
      prepCtx
    );
    assert.equal(externalFetchCalls, 1);
    assert.equal(
      db.queue.get('job_outage_resilient')?.status,
      'completed',
      'Transit outage must NEVER block queue catch-up sweep in worker.prep.ts'
    );
    assert.equal(db.dailyTransits.has(day2Iso), false);

    // Recover external API and advance past 12m TTL -> */5 cron upgrades day2 daily_transits cleanly!
    externalShouldFail = false;
    await workerPrep.scheduled(
      { scheduledTime: day2Ms + 13 * 60_000, cron: '*/5 * * * *', noRetry: () => {} },
      prepEnv,
      prepCtx
    );
    assert.equal(externalFetchCalls, 2);
    assert.ok(
      db.dailyTransits.has(day2Iso),
      'After provider recovery past fallback TTL, worker.prep.ts must upgrade daily_transits'
    );
  } finally {
    globalThis.fetch = originalFetch;
    if (prevAstrologyKey === undefined) delete process.env.FREE_ASTROLOGY_API_KEY;
    else process.env.FREE_ASTROLOGY_API_KEY = prevAstrologyKey;
    if (prevAstroKey === undefined) delete process.env.FREE_ASTRO_API_KEY;
    else process.env.FREE_ASTRO_API_KEY = prevAstroKey;
    if (prevAstrologyRate === undefined) delete process.env.FREE_ASTROLOGY_RATE_MS;
    else process.env.FREE_ASTROLOGY_RATE_MS = prevAstrologyRate;
    if (prevAstroRate === undefined) delete process.env.FREE_ASTRO_RATE_MS;
    else process.env.FREE_ASTRO_RATE_MS = prevAstroRate;
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;

    resetDailyTransitsCacheForTests();
    resetPrepWorkerStateForTests();
    clearVerifiedTokenCacheForTests();
    setSupabaseAdminOverrideForTest(null);
    setSnapshotStoreSupabaseOverrideForTest(null);
    setPrepWorkerSupabaseOverrideForTest(null);
  }
}

async function testI2_4ConfigHygieneAndWorkerRouting() {
  const root = process.cwd();

  const wranglerMain = JSON.parse(fs.readFileSync(path.resolve(root, 'wrangler.jsonc'), 'utf8'));
  assert.equal(wranglerMain.name, 'cosmic-chatbot-saas');
  assert.equal(wranglerMain.main, './worker.ts');
  assert.equal(wranglerMain.compatibility_date, '2026-09-01');
  assert.deepStrictEqual(wranglerMain.compatibility_flags, ['nodejs_compat']);
  assert.equal(wranglerMain.minify, true);
  assert.equal(wranglerMain.keep_vars, true);
  assert.equal(wranglerMain.limits?.cpu_ms, 30000);
  assert.deepStrictEqual(wranglerMain.assets, {
    directory: './dist',
    binding: 'ASSETS',
    not_found_handling: 'single-page-application',
    run_worker_first: ['/api/*'],
  });
  assert.deepStrictEqual(wranglerMain.queues?.producers, [
    { binding: 'PREP_QUEUE', queue: 'cosmiccouncil-prep-queue' },
  ]);
  assert.equal(wranglerMain.observability?.enabled, true);
  assert.equal(wranglerMain.observability?.redact_query_string, true);

  const wranglerPrepRaw = fs.readFileSync(path.resolve(root, 'wrangler.prep.jsonc'), 'utf8');
  const wranglerPrep = JSON.parse(wranglerPrepRaw.replace(/^\s*\/\/.*$/gm, ''));
  assert.equal(wranglerPrep.name, 'cosmiccouncil-prep');
  assert.equal(wranglerPrep.main, './worker.prep.ts');
  assert.equal(wranglerPrep.keep_vars, true);
  assert.equal(wranglerPrep.limits?.cpu_ms, 30000);
  assert.equal(wranglerPrep.queues?.consumers?.[0]?.queue, 'cosmiccouncil-prep-queue');
  assert.ok(
    wranglerPrepRaw.includes('SUPABASE_SERVICE_ROLE_KEY') &&
      wranglerPrepRaw.includes('FREE_ASTROLOGY_API_KEY'),
    'wrangler.prep.jsonc must document required secret/var names cleanly'
  );

  const pkg = JSON.parse(fs.readFileSync(path.resolve(root, 'package.json'), 'utf8'));
  for (const scriptName of [
    'dev',
    'start',
    'build',
    'preview',
    'lint',
    'cf:dev',
    'cf:deploy',
    'cf:prep:dev',
    'cf:prep:deploy',
    'verify:i2',
  ]) {
    assert.ok(
      typeof pkg.scripts?.[scriptName] === 'string' && pkg.scripts[scriptName].length > 0,
      `package.json missing script '${scriptName}'`
    );
  }

  const envExample = fs.readFileSync(path.resolve(root, '.env.example'), 'utf8');
  assert.ok(envExample.includes('ENABLE_KERNEL_INVARIANT_CHECKS='));
  assert.ok(envExample.includes('FREE_ASTROLOGY_RATE_MS='));
  assert.ok(envExample.includes('FREE_ASTRO_RATE_MS='));
  for (const rawLine of envExample.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    assert.ok(trimmed.endsWith('='), `.env.example must not hardcode values (${trimmed})`);
  }

  // Verify worker.ts forwards env.PREP_QUEUE without blocking static assets or fast paths
  resetWorkerStateForTests();
  resetPrepQueueProducerStateForTests();
  try {
    let assetFetchCalls = 0;
    const fakeBinding: PrepQueueBinding = {
      async send() {},
    };
    const fakeEnv = {
      PREP_QUEUE: fakeBinding,
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_ANON_KEY: 'anon-test-key',
      ASSETS: {
        async fetch(req: Request) {
          assetFetchCalls += 1;
          return new Response(`asset:${new URL(req.url).pathname}`, { status: 200 });
        },
      },
    };
    const fakeCtx = {
      waitUntil() {},
      passThroughOnException() {},
    };

    const healthRes = await workerMain.fetch(
      new Request('https://cosmiccouncil.chat/api/health'),
      fakeEnv,
      fakeCtx
    );
    assert.equal(healthRes.status, 200);
    assert.equal(getPrepQueueBinding(), fakeBinding);

    const cfgRes = await workerMain.fetch(
      new Request('https://cosmiccouncil.chat/api/config/public'),
      fakeEnv,
      fakeCtx
    );
    assert.equal(cfgRes.status, 200);

    const assetRes = await workerMain.fetch(
      new Request('https://cosmiccouncil.chat/app/chat'),
      fakeEnv,
      fakeCtx
    );
    assert.equal(assetRes.status, 200);
    assert.equal(assetFetchCalls, 1);

    const manifestSrc = fs.readFileSync(
      path.resolve(root, 'server/lib/apiRoutesManifest.ts'),
      'utf8'
    );
    assert.ok(
      manifestSrc.includes("'/api/payments/webhook'"),
      'apiRoutesManifest must preserve /api/payments/webhook'
    );
  } finally {
    resetWorkerStateForTests();
    resetPrepQueueProducerStateForTests();
  }
}

async function testC1PrepWorkerQueueEnvPropagation(chris4Chart: CompiledChartData) {
  const db = createInMemorySupabaseState(Date.parse('2026-12-12T10:00:00.000Z'));
  const userId = '00000000-0000-4000-8000-0000000000c1';
  const canaryProfileId = '00000000-0000-4000-8000-000000000c11';
  const nonCanaryProfileId = '00000000-0000-4000-8000-000000000c12';

  const mockServiceRoleKey = 'sb_secret_c1_mock_service_key';
  const mockAstrologyKey = 'c1_mock_freeastrology_secret_val';
  const mockFreeAstroKey = 'c1_mock_freeastro_v2_secret_val';
  const mockSecrets = [mockServiceRoleKey, mockAstrologyKey, mockFreeAstroKey];

  const prevAstrologyKey = process.env.FREE_ASTROLOGY_API_KEY;
  const prevAstroKey = process.env.FREE_ASTRO_API_KEY;
  const prevAstrologyRate = process.env.FREE_ASTROLOGY_RATE_MS;
  const prevAstroRate = process.env.FREE_ASTRO_RATE_MS;

  const originalFetch = globalThis.fetch;
  const origConsoleLog = console.log;
  const origConsoleInfo = console.info;
  const origConsoleWarn = console.warn;
  const origConsoleError = console.error;
  const capturedLogs: string[] = [];

  const captureLog =
    (orig: (...args: unknown[]) => void) =>
    (...args: unknown[]) => {
      capturedLogs.push(
        args
          .map((arg) => {
            if (typeof arg === 'string') return arg;
            try {
              return JSON.stringify(arg);
            } catch {
              return String(arg);
            }
          })
          .join(' ')
      );
      orig(...args);
    };

  const makeBatch = (
    body: PrepQueueMessageBody,
    msgId: string,
    attempts = 1
  ): {
    batch: CfMessageBatch<PrepQueueMessageBody>;
    acked: string[];
    retried: Array<{ id: string; delaySeconds?: number }>;
    batchRetriedAll: Array<{ delaySeconds?: number }>;
  } => {
    const acked: string[] = [];
    const retried: Array<{ id: string; delaySeconds?: number }> = [];
    const batchRetriedAll: Array<{ delaySeconds?: number }> = [];
    const msg: CfMessage<PrepQueueMessageBody> = {
      id: msgId,
      timestamp: new Date(db.getNowMs()),
      body,
      attempts,
      ack: () => acked.push(msgId),
      retry: (opts) => retried.push({ id: msgId, delaySeconds: opts?.delaySeconds }),
    };
    return {
      batch: {
        queue: 'cosmiccouncil-prep-queue',
        messages: [msg],
        ackAll: () => acked.push(msgId),
        retryAll: (opts) => batchRetriedAll.push({ delaySeconds: opts?.delaySeconds }),
      },
      acked,
      retried,
      batchRetriedAll,
    };
  };

  try {
    console.log = captureLog(origConsoleLog);
    console.info = captureLog(origConsoleInfo);
    console.warn = captureLog(origConsoleWarn);
    console.error = captureLog(origConsoleError);

    resetDailyTransitsCacheForTests();
    resetPrepWorkerStateForTests();
    clearVerifiedTokenCacheForTests();
    setSupabaseAdminOverrideForTest(db.client);
    setSnapshotStoreSupabaseOverrideForTest(db.client);
    setPrepWorkerSupabaseOverrideForTest(db.client);

    // Simulate cold Worker isolate: clear all provider env keys BEFORE any scheduled() call
    delete process.env.FREE_ASTROLOGY_API_KEY;
    delete process.env.FREE_ASTRO_API_KEY;
    delete process.env.FREE_ASTROLOGY_RATE_MS;
    delete process.env.FREE_ASTRO_RATE_MS;

    assert.equal(isFreeAstroApiConfigured(), false);
    assert.equal(getFreeAstroApiKey(), null);
    assert.equal(isAstrologyProviderEnvConfigured('freeastrologyapi'), false);
    assert.equal(isAstrologyProviderEnvConfigured('freeastroapi'), false);

    db.users.set(userId, { id: userId, credits_balance: 5, account_status: 'active', is_admin: false });
    const baseProfile = {
      user_id: userId,
      short_name: 'C1',
      is_default: false,
      birth_date: '1985-12-25',
      birth_time: '04:33:00',
      birth_city: 'Bardhaman',
      birth_state: 'West Bengal',
      birth_country: 'India',
      latitude: 23.25572,
      longitude: 87.85691,
      timezone_offset: 5.5,
      is_activated: true,
      updated_at: '2026-12-12T09:30:00.000Z',
      created_at: '2026-12-12T09:30:00.000Z',
      chart_json: chris4Chart,
    };
    db.profiles.set(canaryProfileId, { ...baseProfile, id: canaryProfileId, name: 'Canary C1' });
    db.profiles.set(nonCanaryProfileId, {
      ...baseProfile,
      id: nonCanaryProfileId,
      name: 'Non-Canary C1',
    });

    db.queue.set('job_c1_canary', {
      id: 'job_c1_canary',
      profile_id: canaryProfileId,
      user_id: userId,
      profile_updated_at: '2026-12-12T09:30:00.000Z',
      engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      status: 'pending',
      attempts: 0,
      max_attempts: 5,
      error_message: null,
      locked_at: null,
      locked_by: null,
      next_retry_at: '2026-12-12T09:30:00.000Z',
      created_at: '2026-12-12T09:30:00.000Z',
      updated_at: '2026-12-12T09:30:00.000Z',
    });
    db.queue.set('job_c1_non_canary', {
      id: 'job_c1_non_canary',
      profile_id: nonCanaryProfileId,
      user_id: userId,
      profile_updated_at: '2026-12-12T09:30:00.000Z',
      engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      status: 'pending',
      attempts: 0,
      max_attempts: 5,
      error_message: null,
      locked_at: null,
      locked_by: null,
      next_retry_at: '2026-12-12T09:30:00.000Z',
      created_at: '2026-12-12T09:30:00.000Z',
      updated_at: '2026-12-12T09:30:00.000Z',
    });

    const prepEnvColdCanary = {
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: mockServiceRoleKey,
      FREE_ASTROLOGY_API_KEY: `  ${mockAstrologyKey}  `,
      FREE_ASTRO_API_KEY: `  ${mockFreeAstroKey}  `,
      FREE_ASTROLOGY_RATE_MS: '0',
      FREE_ASTRO_RATE_MS: '25',
      PREP_CRON_CATCHUP_ENABLED: 'false',
      PREP_CANARY_PROFILE_ID: canaryProfileId,
    };
    const prepCtx = {
      waitUntil: () => {},
      passThroughOnException: () => {},
    } as unknown as WorkerExecutionContext;

    const observedDuringQueue: Array<{
      astrologyKey?: string;
      freeAstroKey?: string;
      astrologyRateMs?: string;
      freeAstroRateMs?: string;
      freeAstroConfigured: boolean;
      secretEnvKey: string | null;
      registryAstrologyConfigured: boolean;
      registryFreeAstroConfigured: boolean;
    }> = [];

    let pipelineCalls = 0;
    setNatalPipelineObserverForTest(() => {
      pipelineCalls += 1;
      observedDuringQueue.push({
        astrologyKey: process.env.FREE_ASTROLOGY_API_KEY,
        freeAstroKey: process.env.FREE_ASTRO_API_KEY,
        astrologyRateMs: process.env.FREE_ASTROLOGY_RATE_MS,
        freeAstroRateMs: process.env.FREE_ASTRO_RATE_MS,
        freeAstroConfigured: isFreeAstroApiConfigured(),
        secretEnvKey: getFreeAstroApiKey(),
        registryAstrologyConfigured: isAstrologyProviderEnvConfigured('freeastrologyapi'),
        registryFreeAstroConfigured: isAstrologyProviderEnvConfigured('freeastroapi'),
      });
    });

    // 1. Missing Supabase config fails cleanly without touching process.env
    const missingCfgDelivery = makeBatch(
      { profileId: canaryProfileId, bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION },
      'msg-c1-missing-cfg'
    );
    await workerPrep.queue(missingCfgDelivery.batch, { FREE_ASTRO_API_KEY: mockFreeAstroKey }, prepCtx);
    assert.deepStrictEqual(missingCfgDelivery.batchRetriedAll, [{ delaySeconds: 60 }]);
    assert.equal(process.env.FREE_ASTRO_API_KEY, undefined);

    // 2. Non-canary message is acked & skipped while canary lock is active
    const nonCanaryDelivery = makeBatch(
      { profileId: nonCanaryProfileId, bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION },
      'msg-c1-non-canary'
    );
    await workerPrep.queue(nonCanaryDelivery.batch, prepEnvColdCanary, prepCtx);
    assert.deepStrictEqual(nonCanaryDelivery.acked, ['msg-c1-non-canary']);
    assert.equal(pipelineCalls, 0);
    assert.equal(db.queue.get('job_c1_non_canary')?.status, 'pending');

    // 3. Cold-isolate queue() WITHOUT prior scheduled(): env must be synced BEFORE dependent code runs
    //    Reset env keys again to verify the target queue execution itself propagates them.
    delete process.env.FREE_ASTROLOGY_API_KEY;
    delete process.env.FREE_ASTRO_API_KEY;
    delete process.env.FREE_ASTROLOGY_RATE_MS;
    delete process.env.FREE_ASTRO_RATE_MS;
    resetPrepWorkerStateForTests();
    setPrepWorkerSupabaseOverrideForTest(db.client);

    // Install offline fetch mock covering BOTH FreeAstroAPI (canonical C2-B/C2-C endpoints)
    // and FreeAstrologyAPI (daily transits in step 5) so C1 never emits live network requests.
    let transitPrewarmAuthHeader: string | null = null;
    const c1CanonicalInstant = resolveCanonicalBirthInstant({
      name: 'Canary C1',
      birthDate: '1985-12-25',
      birthTime: '04:33:00',
      latitude: 23.25572,
      longitude: 87.85691,
      ianaTimezone: 'Asia/Kolkata',
    });
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const urlStr =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (urlStr.startsWith('https://api.freeastroapi.com/')) {
        const pathName = new URL(urlStr).pathname;
        if (pathName === '/api/v2/vedic/calculate') {
          return new Response(
            JSON.stringify({ chart: { ascendant: { degree: 221.45 }, planets: [] }, vargas: { d1: {} } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (pathName === '/api/v2/vedic/kp') {
          return new Response(
            JSON.stringify({ cusps: [{ house: 1, sub_lord: 'Mars' }], planets: [] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (pathName === '/api/v1/natal/calculate') {
          return new Response(
            JSON.stringify({ planets: [{ name: 'Sun', abs_pos: 273.5 }], aspects: [] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (pathName === '/api/v1/ephemeris/calculate') {
          return new Response(
            JSON.stringify({
              data: {
                resolved_time: { utc_instant: c1CanonicalInstant.utc.iso },
                subject: { settings: { julian_day: c1CanonicalInstant.utc.julianDayUt } },
                planets: [{ name: 'Sun', speed: 1.019 }],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
      }
      if (urlStr.startsWith('https://json.freeastrologyapi.com/')) {
        const headers = new Headers(init?.headers);
        transitPrewarmAuthHeader = headers.get('x-api-key');
        return new Response(
          JSON.stringify({
            output: [
              {
                Sun: { name: 'Sun', fullDegree: 235.5, isRetro: 'false' },
                Moon: { name: 'Moon', fullDegree: 42.1, isRetro: 'false' },
                Mars: { name: 'Mars', fullDegree: 98.4, isRetro: 'false' },
                Mercury: { name: 'Mercury', fullDegree: 244.8, isRetro: 'false' },
                Jupiter: { name: 'Jupiter', fullDegree: 74.25, isRetro: 'true' },
                Venus: { name: 'Venus', fullDegree: 279.6, isRetro: 'false' },
                Saturn: { name: 'Saturn', fullDegree: 332.15, isRetro: 'false' },
                Rahu: { name: 'Rahu', fullDegree: 318.7, isRetro: 'true' },
                Ketu: { name: 'Ketu', fullDegree: 138.7, isRetro: 'true' },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return originalFetch(input, init);
    }) as typeof fetch;

    const canaryDelivery = makeBatch(
      { profileId: canaryProfileId, bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION },
      'msg-c1-canary'
    );
    await workerPrep.queue(canaryDelivery.batch, prepEnvColdCanary, prepCtx);

    assert.deepStrictEqual(canaryDelivery.acked, ['msg-c1-canary']);
    assert.deepStrictEqual(canaryDelivery.retried, []);
    assert.equal(pipelineCalls, 1);
    assert.equal(observedDuringQueue.length, 1);
    assert.deepStrictEqual(observedDuringQueue[0], {
      astrologyKey: mockAstrologyKey,
      freeAstroKey: mockFreeAstroKey,
      astrologyRateMs: '0',
      freeAstroRateMs: '25',
      freeAstroConfigured: true,
      secretEnvKey: mockFreeAstroKey,
      registryAstrologyConfigured: true,
      registryFreeAstroConfigured: true,
    });
    assert.equal(db.queue.get('job_c1_canary')?.status, 'completed');
    assert.equal(db.snapshots.size, 1);

    // 4. Duplicate queue delivery remains idempotent
    const dupCanaryDelivery = makeBatch(
      { profileId: canaryProfileId, bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION },
      'msg-c1-canary-dup'
    );
    await workerPrep.queue(dupCanaryDelivery.batch, prepEnvColdCanary, prepCtx);
    assert.deepStrictEqual(dupCanaryDelivery.acked, ['msg-c1-canary-dup']);
    assert.equal(pipelineCalls, 1, 'Duplicate queue delivery must not recompute');

    // 5. Existing scheduled() remains functional (gated cron leaves non-canary pending, while daily prewarm works)
    await workerPrep.scheduled(
      { scheduledTime: Date.parse('2026-12-12T00:05:00.000Z'), cron: '5 0 * * *', noRetry: () => {} },
      prepEnvColdCanary,
      prepCtx
    );
    assert.equal(transitPrewarmAuthHeader, mockAstrologyKey);
    assert.equal(db.dailyTransits.has('2026-12-12'), true);
    assert.equal(
      db.queue.get('job_c1_non_canary')?.status,
      'pending',
      'Gated scheduled() must keep non-canary job pending when PREP_CRON_CATCHUP_ENABLED=false'
    );

    const healthRes = await workerPrep.fetch(
      new Request('https://prep.local/health'),
      prepEnvColdCanary,
      prepCtx
    );
    assert.equal(healthRes.status, 200);
    const healthBody = await healthRes.text();

    for (const secret of mockSecrets) {
      assert.equal(
        healthBody.includes(secret),
        false,
        'Prep worker /health response must never expose secrets'
      );
      for (const line of capturedLogs) {
        assert.equal(
          line.includes(secret),
          false,
          'Prep worker logs must never leak secrets'
        );
      }
    }
  } finally {
    console.log = origConsoleLog;
    console.info = origConsoleInfo;
    console.warn = origConsoleWarn;
    console.error = origConsoleError;
    globalThis.fetch = originalFetch;

    if (prevAstrologyKey === undefined) delete process.env.FREE_ASTROLOGY_API_KEY;
    else process.env.FREE_ASTROLOGY_API_KEY = prevAstrologyKey;
    if (prevAstroKey === undefined) delete process.env.FREE_ASTRO_API_KEY;
    else process.env.FREE_ASTRO_API_KEY = prevAstroKey;
    if (prevAstrologyRate === undefined) delete process.env.FREE_ASTROLOGY_RATE_MS;
    else process.env.FREE_ASTROLOGY_RATE_MS = prevAstrologyRate;
    if (prevAstroRate === undefined) delete process.env.FREE_ASTRO_RATE_MS;
    else process.env.FREE_ASTRO_RATE_MS = prevAstroRate;

    setNatalPipelineObserverForTest(null);
    resetDailyTransitsCacheForTests();
    resetPrepWorkerStateForTests();
    clearVerifiedTokenCacheForTests();
    setSupabaseAdminOverrideForTest(null);
    setSnapshotStoreSupabaseOverrideForTest(null);
    setPrepWorkerSupabaseOverrideForTest(null);
  }
}

async function testC2B_CanonicalAcquisitionIntegration(chris4Chart: CompiledChartData) {
  const prevRateMs = process.env.FREE_ASTRO_RATE_MS;
  const prevApiKey = process.env.FREE_ASTRO_API_KEY;
  const prevAstrologyKey = process.env.FREE_ASTROLOGY_API_KEY;

  const mockApiKey = 'secret_c2b_free_astro_test_token';
  const mockServiceRole = 'secret_c2b_supabase_role_token';

  try {
    // 1. Cold-isolate rate-limit config before vs after syncPrepWorkerEnv, plus 0ms bypass protection
    delete process.env.FREE_ASTRO_RATE_MS;
    delete process.env.FREE_ASTRO_API_KEY;
    resetFreeAstroApiRateLimiterForTests();

    assert.equal(getFreeAstroRateMs(), 1100);
    assert.equal(getV2FreeAstroRateWaitMs(), 1150);

    for (const unsafeVal of ['', '   ', '-15', 'invalid', '0']) {
      process.env.FREE_ASTRO_RATE_MS = unsafeVal;
      assert.equal(
        getFreeAstroRateMs(),
        1100,
        `Adapter rate limit must ignore unsafe "${unsafeVal}" when allowZeroDelay is false`
      );
      assert.equal(
        getV2FreeAstroRateWaitMs(),
        1150,
        `V2 rate limit must ignore unsafe "${unsafeVal}" when allowZeroDelay is false`
      );
    }

    process.env.FREE_ASTRO_RATE_MS = '0';
    assert.equal(getFreeAstroRateMs({ allowZeroDelay: false }), 1100);
    assert.equal(getV2FreeAstroRateWaitMs({ allowZeroDelay: false }), 1150);
    assert.equal(getFreeAstroRateMs({ allowZeroDelay: true }), 0);
    assert.equal(getV2FreeAstroRateWaitMs({ allowZeroDelay: true }), 0);

    // Cold workerPrep.queue() updates process.env lazily and adapter + v2Engine read the synced value
    delete process.env.FREE_ASTRO_RATE_MS;
    delete process.env.FREE_ASTRO_API_KEY;
    const db = createInMemorySupabaseState(Date.parse('2026-12-12T10:00:00.000Z'));
    const userId = '00000000-0000-4000-8000-000000000c2b';
    const canaryProfileId = '00000000-0000-4000-8000-000000000c2a';
    db.users.set(userId, { id: userId, credits_balance: 5, account_status: 'active', is_admin: false });
    db.profiles.set(canaryProfileId, {
      id: canaryProfileId,
      user_id: userId,
      short_name: 'C2B',
      is_default: false,
      name: 'Canary C2B',
      birth_date: '1985-12-25',
      birth_time: '04:33:00',
      birth_city: 'Bardhaman',
      birth_state: 'West Bengal',
      birth_country: 'India',
      latitude: 23.25572,
      longitude: 87.85691,
      timezone_offset: 5.5,
      is_activated: true,
      updated_at: '2026-12-12T10:00:00.000Z',
      created_at: '2026-12-12T10:00:00.000Z',
      chart_json: chris4Chart,
    });
    db.queue.set('job_c2b_canary', {
      id: 'job_c2b_canary',
      profile_id: canaryProfileId,
      user_id: userId,
      profile_updated_at: '2026-12-12T10:00:00.000Z',
      engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      status: 'pending',
      attempts: 0,
      max_attempts: 5,
      error_message: null,
      locked_at: null,
      locked_by: null,
      next_retry_at: '2026-12-12T10:00:00.000Z',
      created_at: '2026-12-12T10:00:00.000Z',
      updated_at: '2026-12-12T10:00:00.000Z',
    });

    const makeBatch = (
      body: PrepQueueMessageBody,
      msgId: string,
      attempts = 1
    ): {
      batch: CfMessageBatch<PrepQueueMessageBody>;
      acked: string[];
      retried: Array<{ id: string; delaySeconds?: number }>;
      batchRetriedAll: Array<{ delaySeconds?: number }>;
    } => {
      const acked: string[] = [];
      const retried: Array<{ id: string; delaySeconds?: number }> = [];
      const batchRetriedAll: Array<{ delaySeconds?: number }> = [];
      const msg: CfMessage<PrepQueueMessageBody> = {
        id: msgId,
        timestamp: new Date(db.getNowMs()),
        body,
        attempts,
        ack: () => acked.push(msgId),
        retry: (opts) => retried.push({ id: msgId, delaySeconds: opts?.delaySeconds }),
      };
      return {
        batch: {
          queue: 'cosmiccouncil-prep-queue',
          messages: [msg],
          ackAll: () => acked.push(msgId),
          retryAll: (opts) => batchRetriedAll.push({ delaySeconds: opts?.delaySeconds }),
        },
        acked,
        retried,
        batchRetriedAll,
      };
    };

    resetPrepWorkerStateForTests();
    setSupabaseAdminOverrideForTest(db.client);
    setSnapshotStoreSupabaseOverrideForTest(db.client);
    setPrepWorkerSupabaseOverrideForTest(db.client);

    let syncedAdapterRateMs: number | null = null;
    let syncedV2RateMs: number | null = null;
    let syncedApiKey: string | null = null;
    setNatalPipelineObserverForTest(() => {
      syncedAdapterRateMs = getFreeAstroRateMs();
      syncedV2RateMs = getV2FreeAstroRateWaitMs();
      syncedApiKey = getFreeAstroApiKey();
    });

    const prepCtx = {
      waitUntil: () => {},
      passThroughOnException: () => {},
    } as unknown as WorkerExecutionContext;
    const coldDelivery = makeBatch(
      { profileId: canaryProfileId, bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION },
      'msg-c2b-cold-sync'
    );
    const prevGlobalFetchC2B = globalThis.fetch;
    const c2bColdInstant = resolveCanonicalBirthInstant({
      name: 'Canary C2B',
      birthDate: '1985-12-25',
      birthTime: '04:33:00',
      latitude: 23.25572,
      longitude: 87.85691,
      ianaTimezone: 'Asia/Kolkata',
    });
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const urlStr =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (urlStr.startsWith('https://api.freeastroapi.com/')) {
        const pathName = new URL(urlStr).pathname;
        if (pathName === '/api/v2/vedic/calculate') {
          return new Response(
            JSON.stringify({ chart: { ascendant: { degree: 221.45 }, planets: [] }, vargas: { d1: {} } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (pathName === '/api/v2/vedic/kp') {
          return new Response(
            JSON.stringify({ cusps: [{ house: 1, sub_lord: 'Mars' }], planets: [] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (pathName === '/api/v1/natal/calculate') {
          return new Response(
            JSON.stringify({ planets: [{ name: 'Sun', abs_pos: 273.5 }], aspects: [] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (pathName === '/api/v1/ephemeris/calculate') {
          return new Response(
            JSON.stringify({
              data: {
                resolved_time: { utc_instant: c2bColdInstant.utc.iso },
                subject: { settings: { julian_day: c2bColdInstant.utc.julianDayUt } },
                planets: [{ name: 'Sun', speed: 1.019 }],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
      }
      return prevGlobalFetchC2B(input, init);
    }) as typeof fetch;

    try {
      await workerPrep.queue(
        coldDelivery.batch,
        {
          SUPABASE_URL: 'https://example.supabase.co',
          SUPABASE_SERVICE_ROLE_KEY: mockServiceRole,
          FREE_ASTRO_API_KEY: mockApiKey,
          FREE_ASTRO_RATE_MS: '42',
          PREP_CRON_CATCHUP_ENABLED: 'false',
          PREP_CANARY_PROFILE_ID: canaryProfileId,
        },
        prepCtx
      );
    } finally {
      globalThis.fetch = prevGlobalFetchC2B;
    }
    assert.deepStrictEqual(coldDelivery.acked, ['msg-c2b-cold-sync']);
    assert.equal(syncedAdapterRateMs, 42);
    assert.equal(syncedV2RateMs, 42);
    assert.equal(syncedApiKey, mockApiKey);
    assert.equal(db.queue.get('job_c2b_canary')?.status, 'completed');

    // Canonical birth input + contract-shaped mock provider
    const baseBirthInput = {
      profileId: 'prof_c2b_subject',
      name: 'Canary C2B Subject',
      birthDate: '1985-12-25',
      birthTime: '04:33:00',
      latitude: 23.25572,
      longitude: 87.85691,
      city: 'Bardhaman',
      state: 'West Bengal',
      country: 'India',
      ianaTimezone: 'Asia/Kolkata',
      nodeConvention: 'mean' as const,
    };
    const canonicalInstant = resolveCanonicalBirthInstant(baseBirthInput);

    const makeMockResponses = (overrides?: Partial<Record<string, { status: number; body: unknown }>>) => {
      const invokedPaths: string[] = [];
      let sawApiKeyHeader = false;
      const fetchFn: typeof fetch = async (input, init) => {
        const urlStr =
          typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        const pathName = new URL(urlStr).pathname;
        invokedPaths.push(pathName);
        const headers = new Headers(init?.headers);
        if (headers.get('x-api-key') === mockApiKey) {
          sawApiKeyHeader = true;
        }

        const override = overrides?.[pathName];
        if (override) {
          return new Response(JSON.stringify(override.body), {
            status: override.status,
            headers: { 'Content-Type': 'application/json', 'x-ratelimit-remaining': '97' },
          });
        }

        if (pathName === '/api/v2/vedic/calculate') {
          return new Response(
            JSON.stringify({
              chart: { ascendant: { degree: 221.45 }, planets: [] },
              vargas: { d1: {}, d9: {} },
              shadbala: { Sun: { total: 410 } },
              ashtakavarga: { sav: [28, 30, 29, 27, 31, 26, 28, 30, 25, 29, 32, 27] },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json', 'x-ratelimit-remaining': '99' } }
          );
        }
        if (pathName === '/api/v2/vedic/kp') {
          return new Response(
            JSON.stringify({
              cusps: [{ house: 1, degree: 221.45, sub_lord: 'Mars' }],
              planets: [{ name: 'Moon', sub_lord: 'Saturn' }],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json', 'x-ratelimit-remaining': '98' } }
          );
        }
        if (pathName === '/api/v1/natal/calculate') {
          return new Response(
            JSON.stringify({
              planets: [{ name: 'Sun', abs_pos: 273.5 }],
              aspects: [],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json', 'x-ratelimit-remaining': '97' } }
          );
        }
        if (pathName === '/api/v1/ephemeris/calculate') {
          return new Response(
            JSON.stringify({
              data: {
                resolved_time: { utc_instant: canonicalInstant.utc.iso },
                subject: { settings: { julian_day: canonicalInstant.utc.julianDayUt } },
                planets: [{ name: 'Sun', speed: 1.019 }],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json', 'x-ratelimit-remaining': '96' } }
          );
        }

        return new Response(JSON.stringify({ error: 'unexpected endpoint' }), { status: 404 });
      };

      return { fetchFn, invokedPaths, didSeeApiKeyHeader: () => sawApiKeyHeader };
    };

    // 2. Shared rate-limit coordinator remains active on real positive interval
    resetFreeAstroApiRateLimiterForTests();
    process.env.FREE_ASTRO_RATE_MS = '15';
    const rateCheckMock = makeMockResponses();
    const rateCheckedResult = await acquireCanonicalLayerAIfNeeded({
      birthInput: baseBirthInput,
      apiKey: mockApiKey,
      fetchFn: rateCheckMock.fetchFn,
    });
    assert.equal(rateCheckedResult.status, 'acquired_complete');
    assert.ok(
      (rateCheckedResult.layerARecord?.quotaAndPerformanceSummary.totalRateWaitMs ?? 0) >= 20,
      'Sequential 4-endpoint run with 15ms rate interval must engage isolate rate-limit coordinator'
    );

    // 3. Complete miss with isolated 0ms mocked delay -> exactly 4 endpoints, 0 probes
    resetFreeAstroApiRateLimiterForTests();
    process.env.FREE_ASTRO_RATE_MS = '0';
    const fullMissMock = makeMockResponses();
    const completeResult = await acquireCanonicalLayerAIfNeeded({
      birthInput: baseBirthInput,
      apiKey: mockApiKey,
      fetchFn: fullMissMock.fetchFn,
    });

    assert.equal(completeResult.status, 'acquired_complete');
    assert.equal(completeResult.actualHttpRequestsSentThisRun, 4);
    assert.deepStrictEqual(completeResult.reusedEndpoints, []);
    assert.deepStrictEqual(completeResult.fetchedEndpoints, [...CANONICAL_REQUIRED_V2_ENDPOINTS]);
    assert.deepStrictEqual(completeResult.missingEndpoints, []);
    assert.deepStrictEqual(fullMissMock.invokedPaths, [
      '/api/v2/vedic/calculate',
      '/api/v2/vedic/kp',
      '/api/v1/natal/calculate',
      '/api/v1/ephemeris/calculate',
    ]);
    assert.equal(fullMissMock.didSeeApiKeyHeader(), true);
    assert.equal(completeResult.layerARecord?.acquisitionStatus, 'complete');
    assert.equal(completeResult.layerARecord?.timezoneEquivalenceCheck, null);
    assert.equal(completeResult.layerARecord?.ephemerisTimestampCheck?.exactTimestampMatch, true);
    assert.equal(completeResult.layerARecord?.quotaAndPerformanceSummary.plannedRequestsCount, 4);
    assert.equal(completeResult.layerARecord?.quotaAndPerformanceSummary.actualHttpRequestsSent, 4);
    assert.equal(completeResult.diagnostics.probeExecuted, false);

    // 4. Complete compatible existing record -> 0 provider calls even when FREE_ASTRO_API_KEY is unset
    delete process.env.FREE_ASTRO_API_KEY;
    const throwingFetch: typeof fetch = async () => {
      throw new Error('Must NOT invoke HTTP fetch when LayerARawProviderRecord is complete & reusable');
    };
    const reuseComplete = await acquireCanonicalLayerAIfNeeded({
      birthInput: baseBirthInput,
      existingRecord: completeResult.layerARecord,
      fetchFn: throwingFetch,
    });
    assert.equal(reuseComplete.status, 'reused_complete');
    assert.equal(reuseComplete.actualHttpRequestsSentThisRun, 0);
    assert.deepStrictEqual(reuseComplete.reusedEndpoints, [...CANONICAL_REQUIRED_V2_ENDPOINTS]);
    assert.deepStrictEqual(reuseComplete.fetchedEndpoints, []);
    assert.deepStrictEqual(reuseComplete.missingEndpoints, []);
    assert.equal(reuseComplete.diagnostics.priorClassification, 'complete_reusable');

    // 5. Incompatible contracts & incomplete records are NEVER accepted as complete
    const badSchema = { ...(completeResult.layerARecord as object), schemaVersion: 'v1.0' };
    assert.equal(
      assessCanonicalLayerARecord(canonicalInstant, badSchema).classification,
      'incompatible_contract'
    );
    const badProvider = { ...(completeResult.layerARecord as object), providerId: 'astroway' };
    assert.equal(
      assessCanonicalLayerARecord(canonicalInstant, badProvider).classification,
      'incompatible_contract'
    );
    const badParams = structuredClone(completeResult.layerARecord!);
    badParams.calls.vedic_calculate.sanitizedRequest.vargas = [1];
    assert.equal(
      assessCanonicalLayerARecord(canonicalInstant, badParams).classification,
      'incompatible_contract'
    );
    const emptyRawResponse = structuredClone(completeResult.layerARecord!);
    emptyRawResponse.calls.ephemeris.rawResponse = {};
    assert.equal(
      assessCanonicalLayerARecord(canonicalInstant, emptyRawResponse).classification,
      'incompatible_contract'
    );
    const lyingComplete = structuredClone(completeResult.layerARecord!);
    delete lyingComplete.calls.western_natal;
    assert.equal(
      assessCanonicalLayerARecord(canonicalInstant, lyingComplete).classification,
      'incompatible_contract'
    );

    // Triggering acquireCanonicalLayerAIfNeeded on incompatible record re-fetches all 4 cleanly
    resetFreeAstroApiRateLimiterForTests();
    const refetchedBadSchema = makeMockResponses();
    const badSchemaRes = await acquireCanonicalLayerAIfNeeded({
      birthInput: baseBirthInput,
      existingRecord: badSchema,
      apiKey: mockApiKey,
      fetchFn: refetchedBadSchema.fetchFn,
    });
    assert.equal(badSchemaRes.status, 'acquired_complete');
    assert.equal(badSchemaRes.actualHttpRequestsSentThisRun, 4);
    assert.equal(badSchemaRes.diagnostics.priorClassification, 'incompatible_contract');

    // 6. Changed birth inputs (time +1 min / coord / nodeConvention) invalidate reuse
    const shiftedTimeRes = await acquireCanonicalLayerAIfNeeded({
      birthInput: { ...baseBirthInput, birthTime: '04:34:00' },
      existingRecord: completeResult.layerARecord,
      apiKey: mockApiKey,
      fetchFn: makeMockResponses().fetchFn,
    });
    assert.equal(shiftedTimeRes.diagnostics.priorClassification, 'changed_birth_inputs');
    assert.equal(shiftedTimeRes.status, 'acquired_complete');
    assert.equal(shiftedTimeRes.actualHttpRequestsSentThisRun, 4);

    assert.equal(
      assessCanonicalLayerARecord(
        resolveCanonicalBirthInstant({ ...baseBirthInput, nodeConvention: 'true' }),
        completeResult.layerARecord
      ).classification,
      'changed_birth_inputs'
    );

    // 7. Partial failure preserves valid responses without fabricating missing datasets; retry completes in 2 calls
    resetFreeAstroApiRateLimiterForTests();
    const partialFailMock = makeMockResponses({
      '/api/v2/vedic/kp': { status: 500, body: { detail: `Upstream fault for ${mockApiKey}` } },
      '/api/v1/ephemeris/calculate': { status: 429, body: { detail: 'rate limit' } },
    });
    const partialRes = await acquireCanonicalLayerAIfNeeded({
      birthInput: baseBirthInput,
      apiKey: mockApiKey,
      maxRetries: 0,
      fetchFn: partialFailMock.fetchFn,
    });
    assert.equal(partialRes.status, 'partial_failure');
    assert.equal(partialRes.actualHttpRequestsSentThisRun, 4);
    assert.equal(partialRes.layerARecord?.acquisitionStatus, 'partial');
    assert.deepStrictEqual(partialRes.missingEndpoints, ['vedic_kp', 'ephemeris']);
    assert.equal(partialRes.layerARecord?.missingDatasets.length, 2);
    assert.equal(partialRes.layerARecord?.calls.vedic_kp.ok, false);
    assert.equal(partialRes.layerARecord?.calls.ephemeris.ok, false);

    // Subsequent retry reuses vedic_calculate + western_natal and fetches ONLY vedic_kp + ephemeris
    resetFreeAstroApiRateLimiterForTests();
    const resumeMock = makeMockResponses();
    const resumedRes = await acquireCanonicalLayerAIfNeeded({
      birthInput: baseBirthInput,
      existingRecord: partialRes.layerARecord,
      apiKey: mockApiKey,
      fetchFn: resumeMock.fetchFn,
    });
    assert.equal(resumedRes.status, 'reused_partial_and_completed');
    assert.equal(resumedRes.diagnostics.priorClassification, 'incomplete_acquisition');
    assert.equal(resumedRes.actualHttpRequestsSentThisRun, 2);
    assert.deepStrictEqual(resumedRes.reusedEndpoints, ['vedic_calculate', 'western_natal']);
    assert.deepStrictEqual(resumedRes.fetchedEndpoints, ['vedic_kp', 'ephemeris']);
    assert.deepStrictEqual(resumedRes.missingEndpoints, []);
    assert.deepStrictEqual(resumeMock.invokedPaths, [
      '/api/v2/vedic/kp',
      '/api/v1/ephemeris/calculate',
    ]);
    assert.equal(resumedRes.layerARecord?.acquisitionStatus, 'complete');
    assert.equal(resumedRes.layerARecord?.quotaAndPerformanceSummary.actualHttpRequestsSent, 2);
    assert.equal(resumedRes.layerARecord?.ephemerisTimestampCheck?.exactTimestampMatch, true);
    assert.equal(resumedRes.layerARecord?.timezoneEquivalenceCheck, null);

    // Total failure classification -> prior_failed forces 4 fresh requests
    const totalFailMock = makeMockResponses({
      '/api/v2/vedic/calculate': { status: 502, body: { detail: 'bad gateway' } },
      '/api/v2/vedic/kp': { status: 502, body: { detail: 'bad gateway' } },
      '/api/v1/natal/calculate': { status: 502, body: { detail: 'bad gateway' } },
      '/api/v1/ephemeris/calculate': { status: 502, body: { detail: 'bad gateway' } },
    });
    const failedRes = await acquireCanonicalLayerAIfNeeded({
      birthInput: baseBirthInput,
      apiKey: mockApiKey,
      maxRetries: 0,
      fetchFn: totalFailMock.fetchFn,
    });
    assert.equal(failedRes.status, 'provider_failure');
    assert.equal(failedRes.layerARecord?.acquisitionStatus, 'failed');
    assert.equal(
      assessCanonicalLayerARecord(canonicalInstant, failedRes.layerARecord).classification,
      'prior_failed'
    );

    // Missing API key when fetch is needed -> blocked_missing_api_key, 0 HTTP calls
    delete process.env.FREE_ASTRO_API_KEY;
    const blockedRes = await acquireCanonicalLayerAIfNeeded({
      birthInput: baseBirthInput,
      fetchFn: throwingFetch,
    });
    assert.equal(blockedRes.status, 'blocked_missing_api_key');
    assert.equal(blockedRes.actualHttpRequestsSentThisRun, 0);
    assert.equal(blockedRes.layerARecord, null);

    // Invalid birth input -> invalid_input, 0 HTTP calls
    const invalidInputRes = await acquireCanonicalLayerAIfNeeded({
      birthInput: { ...baseBirthInput, latitude: 999 },
      apiKey: mockApiKey,
      fetchFn: throwingFetch,
    });
    assert.equal(invalidInputRes.status, 'invalid_input');
    assert.equal(invalidInputRes.actualHttpRequestsSentThisRun, 0);

    // 8 & 9. Zero secrets and zero PII in diagnostics, missingDatasets, and record telemetry
    const serializedDiagnostics = JSON.stringify([
      completeResult.diagnostics,
      partialRes.diagnostics,
      resumedRes.diagnostics,
      blockedRes.diagnostics,
      invalidInputRes.diagnostics,
    ]);
    for (const piiToken of [
      mockApiKey,
      'Canary C2B Subject',
      'Bardhaman',
      '1985-12-25',
      '04:33:00',
      '23.25572',
      '87.85691',
    ]) {
      assert.equal(
        serializedDiagnostics.includes(piiToken),
        false,
        `Privacy-safe diagnostics must never expose secret or PII token: ${piiToken}`
      );
    }

    const serializedPartialRecord = JSON.stringify({
      missingDatasets: partialRes.layerARecord?.missingDatasets,
      validationFailures: partialRes.layerARecord?.validationFailures,
      quota: partialRes.layerARecord?.quotaAndPerformanceSummary,
      calls: partialRes.layerARecord?.calls,
    });
    assert.equal(
      serializedPartialRecord.includes(mockApiKey),
      false,
      'Sanitized LayerA record and error messages must redact FREE_ASTRO_API_KEY'
    );
  } finally {
    if (prevRateMs === undefined) delete process.env.FREE_ASTRO_RATE_MS;
    else process.env.FREE_ASTRO_RATE_MS = prevRateMs;
    if (prevApiKey === undefined) delete process.env.FREE_ASTRO_API_KEY;
    else process.env.FREE_ASTRO_API_KEY = prevApiKey;
    if (prevAstrologyKey === undefined) delete process.env.FREE_ASTROLOGY_API_KEY;
    else process.env.FREE_ASTROLOGY_API_KEY = prevAstrologyKey;

    resetFreeAstroApiRateLimiterForTests();
    setNatalPipelineObserverForTest(null);
    resetPrepWorkerStateForTests();
    setSupabaseAdminOverrideForTest(null);
    setSnapshotStoreSupabaseOverrideForTest(null);
    setPrepWorkerSupabaseOverrideForTest(null);
  }
}

async function testC2C_CanonicalPersistenceReuseAndRecovery(chris4Chart: CompiledChartData) {
  const db = createInMemorySupabaseState(Date.parse('2026-12-12T12:00:00.000Z'));
  const userId = '00000000-0000-4000-8000-000000000c2c';
  const mockApiKey = 'secret_c2c_free_astro_key';
  const prevApiKey = process.env.FREE_ASTRO_API_KEY;
  const prevAstrologyKey = process.env.FREE_ASTROLOGY_API_KEY;
  const prevRateMs = process.env.FREE_ASTRO_RATE_MS;
  const origFetch = globalThis.fetch;

  const baseProfileFields = {
    user_id: userId,
    short_name: 'C2C',
    is_default: false,
    birth_date: '1985-12-25',
    birth_time: '04:33:00',
    birth_city: 'Bardhaman',
    birth_state: 'West Bengal',
    birth_country: 'India',
    latitude: 23.25572,
    longitude: 87.85691,
    timezone_offset: 5.5,
    is_activated: true,
    chart_json: chris4Chart as unknown as Record<string, unknown>,
  };

  const makeMockProviderFetch = (opts?: {
    birthDate?: string;
    birthTime?: string;
    overrides?: Partial<Record<string, { status: number; body: unknown }>>;
    onCall?: (pathName: string, callIndex: number) => Promise<void> | void;
  }) => {
    const invokedPaths: string[] = [];
    const instant = resolveCanonicalBirthInstant({
      name: 'C2C Mock Subject',
      birthDate: opts?.birthDate ?? '1985-12-25',
      birthTime: opts?.birthTime ?? '04:33:00',
      latitude: 23.25572,
      longitude: 87.85691,
      ianaTimezone: 'Asia/Kolkata',
    });

    const fetchFn: typeof fetch = async (input) => {
      const urlStr =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const url = new URL(urlStr);
      if (url.hostname !== 'api.freeastroapi.com') {
        throw new Error(`Unexpected live HTTP host in offline C2-C test: ${urlStr}`);
      }
      const pathName = url.pathname;
      const callIdx = invokedPaths.length;
      invokedPaths.push(pathName);

      if (opts?.onCall) {
        await opts.onCall(pathName, callIdx);
      }

      const override = opts?.overrides?.[pathName];
      if (override) {
        return new Response(JSON.stringify(override.body), {
          status: override.status,
          headers: { 'Content-Type': 'application/json', 'x-ratelimit-remaining': '90' },
        });
      }

      if (pathName === '/api/v2/vedic/calculate') {
        return new Response(
          JSON.stringify({
            chart: { ascendant: { degree: 221.45 }, planets: [] },
            vargas: { d1: {}, d9: {} },
            shadbala: { Sun: { total: 410 } },
            ashtakavarga: { sav: [28, 30, 29, 27, 31, 26, 28, 30, 25, 29, 32, 27] },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json', 'x-ratelimit-remaining': '99' } }
        );
      }
      if (pathName === '/api/v2/vedic/kp') {
        return new Response(
          JSON.stringify({
            cusps: [{ house: 1, degree: 221.45, sub_lord: 'Mars' }],
            planets: [{ name: 'Moon', sub_lord: 'Saturn' }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json', 'x-ratelimit-remaining': '98' } }
        );
      }
      if (pathName === '/api/v1/natal/calculate') {
        return new Response(
          JSON.stringify({
            planets: [{ name: 'Sun', abs_pos: 273.5 }],
            aspects: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json', 'x-ratelimit-remaining': '97' } }
        );
      }
      if (pathName === '/api/v1/ephemeris/calculate') {
        return new Response(
          JSON.stringify({
            data: {
              resolved_time: { utc_instant: instant.utc.iso },
              subject: { settings: { julian_day: instant.utc.julianDayUt } },
              planets: [{ name: 'Sun', speed: 1.019 }],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json', 'x-ratelimit-remaining': '96' } }
        );
      }
      return new Response(JSON.stringify({ error: 'unknown path' }), { status: 404 });
    };

    return { fetchFn, invokedPaths };
  };

  try {
    resetFreeAstroApiRateLimiterForTests();
    resetDailyTransitsCacheForTests();
    resetPrepWorkerStateForTests();
    clearVerifiedTokenCacheForTests();
    setSupabaseAdminOverrideForTest(db.client);
    setSnapshotStoreSupabaseOverrideForTest(db.client);
    setPrepWorkerSupabaseOverrideForTest(db.client);

    process.env.FREE_ASTRO_API_KEY = mockApiKey;
    process.env.FREE_ASTRO_RATE_MS = '0';
    delete process.env.FREE_ASTROLOGY_API_KEY;

    db.users.set(userId, {
      id: userId,
      email: 'c2c-test@example.com',
      full_name: 'C2C Test User',
      tier: 'pro',
      credits_balance: 20,
      currency_pref: 'USD',
      default_expert: 'vedic_astrologer',
      default_output: 'balanced',
      default_language: 'English',
      default_astrology_mode: 'vedic',
      referral_code: 'C2CREF01',
      referred_by: null,
      must_change_password: false,
      is_admin: false,
      account_status: 'active',
      location_country: 'India',
      location_city: 'Kolkata',
      last_active_at: null,
      created_at: '2026-12-12T10:00:00.000Z',
    });

    // Block unexpected live fetch calls during entire C2-C suite
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const urlStr =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (urlStr.startsWith('http://127.0.0.1:') || urlStr.startsWith('http://localhost:')) {
        return origFetch(input);
      }
      throw new Error(`Live HTTP disabled in C2-C test: ${urlStr}`);
    }) as typeof fetch;

    // -------------------------------------------------------------------------
    // 1. New profile -> 4 endpoints acquired & persisted BEFORE snapshot build
    // -------------------------------------------------------------------------
    const prof1Id = '00000000-0000-4000-8000-000000c2c001';
    const ts1 = '2026-12-12T12:00:00.000Z';
    db.insertProfileWithTrigger({
      ...baseProfileFields,
      id: prof1Id,
      name: 'C2C Subject 1',
      updated_at: ts1,
      created_at: ts1,
    });
    const job1 = await claimJob(db.client, 'worker-c2c-1', CHART_INTELLIGENCE_BUNDLE_VERSION, 300);
    assert.ok(job1 && job1.profileId === prof1Id);

    let sawPersistedCanonicalBeforePipeline = false;
    let updatedAtBeforeRepair: unknown = null;
    let analyticalUpdatedAtBeforeRepair: unknown = null;
    let triggersBeforeRepair = -1;
    setNatalPipelineObserverForTest(() => {
      const row = db.profiles.get(prof1Id);
      const rec = row?.canonical_layer_a_json as Record<string, unknown> | undefined;
      sawPersistedCanonicalBeforePipeline = rec?.acquisitionStatus === 'complete';
      updatedAtBeforeRepair = row?.updated_at;
      analyticalUpdatedAtBeforeRepair = row?.analytical_updated_at;
      triggersBeforeRepair = db.getTriggerEnqueueCount();
    });

    const triggersBeforeJob1 = db.getTriggerEnqueueCount();
    const mock1 = makeMockProviderFetch();
    const res1 = await processJob(db.client, job1, 'worker-c2c-1', {
      todayIso: '2026-12-12',
      fetchFn: mock1.fetchFn,
    });
    setNatalPipelineObserverForTest(null);

    assert.equal(res1.outcome, 'completed');
    assert.equal(res1.bridgeStatus, 'partial_bridged');
    assert.equal(res1.canonicalAcquisitionStatus, 'acquired_complete');
    assert.equal(res1.canonicalHttpRequestsSent, 4);
    assert.equal(mock1.invokedPaths.length, 4);
    assert.equal(
      sawPersistedCanonicalBeforePipeline,
      true,
      'Canonical Layer A must be durably persisted BEFORE natal snapshot computation begins'
    );
    const storedCanonical1 = db.profiles.get(prof1Id)?.canonical_layer_a_json as Record<string, unknown>;
    assert.equal(storedCanonical1?.acquisitionStatus, 'complete');
    assert.equal(updatedAtBeforeRepair, ts1, 'Canonical persist must not change updated_at');
    assert.equal(
      analyticalUpdatedAtBeforeRepair,
      ts1,
      'Canonical persist must not advance analytical_updated_at'
    );
    assert.equal(
      triggersBeforeRepair,
      triggersBeforeJob1,
      'Canonical persistence must trigger zero recursive preparation enqueues'
    );
    assert.equal(
      db.getTriggerEnqueueCount(),
      triggersBeforeJob1,
      '10. Full job completion must trigger zero recursive preparation enqueues'
    );

    // -------------------------------------------------------------------------
    // 2 & 10. Complete compatible reuse (0 calls) + direct RPC invariance check
    // -------------------------------------------------------------------------
    delete process.env.FREE_ASTRO_API_KEY;
    db.snapshots.clear();
    db.queue.set(job1.jobId, {
      ...(db.queue.get(job1.jobId)!),
      status: 'pending',
      locked_at: null,
      locked_by: null,
    });
    const job1Reuse = await claimJob(db.client, 'worker-c2c-2', CHART_INTELLIGENCE_BUNDLE_VERSION, 300);
    assert.ok(job1Reuse);
    const preDirectPersistRow = db.profiles.get(prof1Id)!;
    const updatedAtBeforeDirect = preDirectPersistRow.updated_at;
    const analyticalBeforeDirect = preDirectPersistRow.analytical_updated_at;
    const directPersistRes = await persistWorkerCanonicalLayerA({
      supabase: db.client,
      profileId: prof1Id,
      jobId: job1Reuse.jobId,
      workerId: 'worker-c2c-2',
      expectedUpdatedAt: String(updatedAtBeforeDirect),
      expectedBirthDate: '1985-12-25',
      expectedBirthTime: '04:33:00',
      expectedLatitude: 23.25572,
      expectedLongitude: 87.85691,
      expectedTimezoneOffset: 5.5,
      canonicalRecord: storedCanonical1 as unknown as Parameters<typeof persistWorkerCanonicalLayerA>[0]['canonicalRecord'],
    });
    assert.equal(directPersistRes.applied, true);
    assert.equal(db.profiles.get(prof1Id)?.updated_at, updatedAtBeforeDirect);
    assert.equal(db.profiles.get(prof1Id)?.analytical_updated_at, analyticalBeforeDirect);
    assert.equal(db.getTriggerEnqueueCount(), triggersBeforeJob1);

    const throwingFetch: typeof fetch = async () => {
      throw new Error('Reuse run must make ZERO HTTP requests');
    };
    const resReuse = await processJob(db.client, job1Reuse, 'worker-c2c-2', {
      todayIso: '2026-12-12',
      fetchFn: throwingFetch,
    });
    assert.equal(resReuse.outcome, 'completed');
    assert.equal(resReuse.canonicalAcquisitionStatus, 'reused_complete');
    assert.equal(resReuse.canonicalHttpRequestsSent, 0);
    assert.equal(db.snapshots.size, 1);

    // -------------------------------------------------------------------------
    // 5. Duplicate queue delivery & overlapping workers -> 0 redundant acquisition
    // -------------------------------------------------------------------------
    const dupSignal = await handlePreparationQueueSignal(db.client, {
      workerId: 'worker-c2c-dup',
      profileId: prof1Id,
      bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
      fetchFn: throwingFetch,
      todayIso: '2026-12-12',
      nowMs: db.getNowMs(),
    });
    assert.equal(dupSignal.disposition, 'already_fresh_or_claimed');
    assert.equal(dupSignal.action, 'ack');

    // Also while another job IS actively processing, second worker gets no claim
    const profDupLockId = '00000000-0000-4000-8000-000000c2c002';
    db.insertProfileWithTrigger({
      ...baseProfileFields,
      id: profDupLockId,
      name: 'C2C Concurrent Guard',
      updated_at: ts1,
      created_at: ts1,
    });
    const claimedLockARes = await claimJobByProfile(
      db.client,
      'worker-lock-A',
      profDupLockId,
      CHART_INTELLIGENCE_BUNDLE_VERSION,
      300
    );
    assert.ok(claimedLockARes.job);
    const claimedLockBRes = await claimJobByProfile(
      db.client,
      'worker-lock-B',
      profDupLockId,
      CHART_INTELLIGENCE_BUNDLE_VERSION,
      300
    );
    assert.equal(claimedLockBRes.job, null, 'Overlapping worker B must not claim job already leased by worker A');
    // Finish A cleanly so queue stays tidy
    await processJob(db.client, claimedLockARes.job, 'worker-lock-A', {
      todayIso: '2026-12-12',
      fetchFn: makeMockProviderFetch().fetchFn,
    });

    // -------------------------------------------------------------------------
    // 6. Metadata-only edits -> 0 trigger enqueues, 0 catch-up, canonical intact
    // -------------------------------------------------------------------------
    const triggersBeforeMeta = db.getTriggerEnqueueCount();
    db.updateProfileWithTrigger(prof1Id, {
      short_name: 'UpdatedAlias',
      is_default: true,
      life_context_json: { careerFocus: 'Research' },
    });
    assert.equal(db.getTriggerEnqueueCount(), triggersBeforeMeta);
    assert.equal(
      (db.profiles.get(prof1Id)?.canonical_layer_a_json as Record<string, unknown>)?.acquisitionStatus,
      'complete',
      'Metadata edits must keep canonical_layer_a_json intact'
    );
    const catchupAfterMeta = await enqueueMissingProfilePreparations(
      db.client,
      CHART_INTELLIGENCE_BUNDLE_VERSION,
      10
    );
    assert.equal(catchupAfterMeta.enqueuedCount, 0, 'Metadata edit must not provoke catch-up enqueue');

    // -------------------------------------------------------------------------
    // 8. Engine bundle version upgrade -> reuses canonical_layer_a_json (0 calls)
    // -------------------------------------------------------------------------
    const upgradedBundle = 'chart_intelligence.dev08b.1.2-c2c-test';
    db.configRows.set('default', {
      config_key: 'default',
      active_bundle_version: upgradedBundle,
      updated_at: new Date(db.getNowMs()).toISOString(),
    });
    const upgradeEnqueue = await enqueueMissingProfilePreparations(db.client, upgradedBundle, 10);
    assert.equal(upgradeEnqueue.enqueuedCount, 2);
    const upgradeJobRes = await claimJobByProfile(
      db.client,
      'worker-c2c-upg',
      prof1Id,
      upgradedBundle,
      300
    );
    assert.ok(upgradeJobRes.job);
    const upgradeRes = await processJob(db.client, upgradeJobRes.job, 'worker-c2c-upg', {
      todayIso: '2026-12-12',
      fetchFn: throwingFetch,
    });
    assert.equal(upgradeRes.outcome, 'completed');
    assert.equal(upgradeRes.canonicalAcquisitionStatus, 'reused_complete');
    assert.equal(upgradeRes.canonicalHttpRequestsSent, 0);

    // Restore default bundle version
    db.configRows.set('default', {
      config_key: 'default',
      active_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      updated_at: new Date(db.getNowMs()).toISOString(),
    });
    // Mark remaining upgraded job completed/removed so later claimJob targets test subjects
    for (const [jid, q] of db.queue.entries()) {
      if (q.engine_bundle_version === upgradedBundle) {
        db.queue.delete(jid);
      }
    }

    // -------------------------------------------------------------------------
    // 7. Actual birth-input change invalidates canonical_layer_a_json & re-acquires
    // -------------------------------------------------------------------------
    process.env.FREE_ASTRO_API_KEY = mockApiKey;
    const birthEditIso = '2026-12-12T12:15:00.000Z';
    db.advanceMs(15 * 60 * 1000);
    db.updateProfileWithTrigger(prof1Id, {
      birth_time: '04:34:00',
      updated_at: birthEditIso,
    });
    assert.equal(
      db.profiles.get(prof1Id)?.canonical_layer_a_json,
      null,
      'DB birth_time change trigger must nullify stale canonical_layer_a_json'
    );
    const birthEditJobRes = await claimJobByProfile(
      db.client,
      'worker-c2c-birth-edit',
      prof1Id,
      CHART_INTELLIGENCE_BUNDLE_VERSION,
      300
    );
    assert.ok(birthEditJobRes.job);
    const birthEditMock = makeMockProviderFetch({ birthTime: '04:34:00' });
    const birthEditRes = await processJob(db.client, birthEditJobRes.job, 'worker-c2c-birth-edit', {
      todayIso: '2026-12-12',
      fetchFn: birthEditMock.fetchFn,
    });
    assert.equal(birthEditRes.outcome, 'completed');
    assert.equal(birthEditRes.canonicalAcquisitionStatus, 'acquired_complete');
    assert.equal(birthEditRes.canonicalHttpRequestsSent, 4);

    // -------------------------------------------------------------------------
    // 3. Partial failure recovery: 2 succeed + 2 fail -> retry requests ONLY 2
    // -------------------------------------------------------------------------
    const profPartialId = '00000000-0000-4000-8000-000000c2c003';
    const tsPartial = '2026-12-12T12:20:00.000Z';
    db.insertProfileWithTrigger({
      ...baseProfileFields,
      id: profPartialId,
      name: 'C2C Partial Recovery',
      updated_at: tsPartial,
      created_at: tsPartial,
    });
    const partialFailMock = makeMockProviderFetch({
      overrides: {
        '/api/v2/vedic/kp': { status: 500, body: { detail: `err ${mockApiKey}` } },
        '/api/v1/ephemeris/calculate': { status: 429, body: { detail: 'rate limit' } },
      },
    });
    const partialSignal = await handlePreparationQueueSignal(db.client, {
      workerId: 'worker-c2c-partial-1',
      profileId: profPartialId,
      bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
      todayIso: '2026-12-12',
      nowMs: db.getNowMs(),
      fetchFn: partialFailMock.fetchFn,
      maxAcquisitionRetries: 0,
    });
    assert.equal(partialSignal.disposition, 'failed_retryable');
    assert.equal(partialSignal.action, 'retry');
    const persistedPartial = db.profiles.get(profPartialId)?.canonical_layer_a_json as Record<string, unknown>;
    assert.equal(persistedPartial?.acquisitionStatus, 'partial');
    assert.equal((persistedPartial?.missingDatasets as unknown[])?.length, 2);
    const partialAssessment = assessCanonicalLayerARecord(
      resolveCanonicalBirthInstant({
        name: 'C2C Partial Recovery',
        birthDate: '1985-12-25',
        birthTime: '04:33:00',
        latitude: 23.25572,
        longitude: 87.85691,
        ianaTimezone: 'Asia/Kolkata',
      }),
      persistedPartial
    );
    assert.equal(partialAssessment.classification, 'incomplete_acquisition');
    assert.deepStrictEqual(partialAssessment.missingOrFailedEndpoints, ['vedic_kp', 'ephemeris']);
    assert.equal(JSON.stringify(persistedPartial).includes(mockApiKey), false);
    const partialJob = Array.from(db.queue.values()).find((q) => q.profile_id === profPartialId)!;
    assert.equal(partialJob.status, 'pending');
    assert.equal(String(partialJob.error_message || '').includes(mockApiKey), false);

    // Advance past retry backoff -> retry fetches ONLY vedic_kp + ephemeris (2 calls)
    db.advanceMs(5 * 60 * 1000);
    const resumeMock = makeMockProviderFetch();
    const resumeSignal = await handlePreparationQueueSignal(db.client, {
      workerId: 'worker-c2c-partial-2',
      profileId: profPartialId,
      bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
      todayIso: '2026-12-12',
      nowMs: db.getNowMs(),
      fetchFn: resumeMock.fetchFn,
    });
    assert.equal(resumeSignal.disposition, 'completed');
    assert.equal(resumeSignal.action, 'ack');
    assert.equal(resumeSignal.processResult?.canonicalAcquisitionStatus, 'reused_partial_and_completed');
    assert.equal(resumeSignal.processResult?.canonicalHttpRequestsSent, 2);
    assert.deepStrictEqual(resumeMock.invokedPaths, [
      '/api/v2/vedic/kp',
      '/api/v1/ephemeris/calculate',
    ]);
    assert.equal(
      (db.profiles.get(profPartialId)?.canonical_layer_a_json as Record<string, unknown>)?.acquisitionStatus,
      'complete'
    );

    // -------------------------------------------------------------------------
    // 4. Interrupted mid-bundle (after endpoint 2 persisted) -> retry fetches ONLY 2
    // -------------------------------------------------------------------------
    const profInterruptId = '00000000-0000-4000-8000-000000c2c004';
    const tsInterrupt = '2026-12-12T12:30:00.000Z';
    db.insertProfileWithTrigger({
      ...baseProfileFields,
      id: profInterruptId,
      name: 'C2C Interrupted',
      updated_at: tsInterrupt,
      created_at: tsInterrupt,
    });
    const interruptMock = makeMockProviderFetch();
    const interruptSignal = await handlePreparationQueueSignal(db.client, {
      workerId: 'worker-c2c-int-1',
      profileId: profInterruptId,
      bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
      todayIso: '2026-12-12',
      nowMs: db.getNowMs(),
      fetchFn: interruptMock.fetchFn,
      afterCanonicalEndpointPersistHook: async (endpointId) => {
        if (endpointId === 'vedic_kp') {
          throw new Error('simulated_isolate_crash_after_endpoint_2');
        }
      },
    });
    assert.equal(interruptSignal.disposition, 'failed_retryable');
    assert.equal(interruptSignal.action, 'retry');
    assert.equal(interruptMock.invokedPaths.length, 2);
    const savedAfterCrash = db.profiles.get(profInterruptId)?.canonical_layer_a_json as Record<string, unknown>;
    assert.equal(savedAfterCrash?.acquisitionStatus, 'partial');
    const crashAssessment = assessCanonicalLayerARecord(
      resolveCanonicalBirthInstant({
        name: 'C2C Interrupted',
        birthDate: '1985-12-25',
        birthTime: '04:33:00',
        latitude: 23.25572,
        longitude: 87.85691,
        ianaTimezone: 'Asia/Kolkata',
      }),
      savedAfterCrash
    );
    assert.equal(crashAssessment.classification, 'incomplete_acquisition');
    assert.deepStrictEqual(crashAssessment.missingOrFailedEndpoints, ['western_natal', 'ephemeris']);

    db.advanceMs(5 * 60 * 1000);
    const postCrashMock = makeMockProviderFetch();
    const postCrashSignal = await handlePreparationQueueSignal(db.client, {
      workerId: 'worker-c2c-int-2',
      profileId: profInterruptId,
      bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
      todayIso: '2026-12-12',
      nowMs: db.getNowMs(),
      fetchFn: postCrashMock.fetchFn,
    });
    assert.equal(postCrashSignal.disposition, 'completed');
    assert.equal(postCrashSignal.action, 'ack');
    assert.equal(postCrashSignal.processResult?.canonicalAcquisitionStatus, 'reused_partial_and_completed');
    assert.deepStrictEqual(postCrashMock.invokedPaths, [
      '/api/v1/natal/calculate',
      '/api/v1/ephemeris/calculate',
    ]);

    // -------------------------------------------------------------------------
    // 9a. Expired lease / Worker B takeover mid-acquisition aborts Worker A early
    // -------------------------------------------------------------------------
    const profFenceLeaseId = '00000000-0000-4000-8000-000000c2c005';
    db.insertProfileWithTrigger({
      ...baseProfileFields,
      id: profFenceLeaseId,
      name: 'C2C Lease Fence',
      updated_at: tsInterrupt,
      created_at: tsInterrupt,
    });
    const jobLeaseRes = await claimJobByProfile(
      db.client,
      'worker-A-stale',
      profFenceLeaseId,
      CHART_INTELLIGENCE_BUNDLE_VERSION,
      300
    );
    assert.ok(jobLeaseRes.job);
    const jobLease = jobLeaseRes.job;
    const leaseFenceMock = makeMockProviderFetch({
      onCall: async (_path, callIdx) => {
        // After Worker A fetches endpoint 1 (and persists it), simulate lease expiry & Worker B takeover
        // BEFORE endpoint 2 tries to persist!
        if (callIdx === 1) {
          const qRow = db.queue.get(jobLease.jobId)!;
          qRow.locked_by = 'worker-B-active';
        }
      },
    });
    const resLeaseAbort = await processJob(db.client, jobLease, 'worker-A-stale', {
      todayIso: '2026-12-12',
      fetchFn: leaseFenceMock.fetchFn,
    });
    assert.equal(resLeaseAbort.outcome, 'aborted_lease_lost');
    assert.equal(resLeaseAbort.canonicalAcquisitionStatus, 'aborted');
    assert.equal(
      leaseFenceMock.invokedPaths.length,
      2,
      'Stale worker must abort after endpoint 2 lease check without fetching endpoints 3 & 4'
    );

    // -------------------------------------------------------------------------
    // 9b. Concurrent birth-revision edit mid-acquisition aborts Worker & preserves NULL
    // -------------------------------------------------------------------------
    const profFenceBirthId = '00000000-0000-4000-8000-000000c2c006';
    db.insertProfileWithTrigger({
      ...baseProfileFields,
      id: profFenceBirthId,
      name: 'C2C Birth Fence',
      updated_at: tsInterrupt,
      created_at: tsInterrupt,
    });
    const jobBirthFenceRes = await claimJobByProfile(
      db.client,
      'worker-birth-fence',
      profFenceBirthId,
      CHART_INTELLIGENCE_BUNDLE_VERSION,
      300
    );
    assert.ok(jobBirthFenceRes.job);
    const newerBirthTs = '2026-12-12T12:35:00.000Z';
    const birthFenceMock = makeMockProviderFetch({
      onCall: async (_path, callIdx) => {
        if (callIdx === 1) {
          // Concurrent user edit updates birth_time & invalidates canonical_layer_a_json
          db.updateProfileWithTrigger(profFenceBirthId, {
            birth_time: '04:40:00',
            updated_at: newerBirthTs,
          });
        }
      },
    });
    const resBirthAbort = await processJob(db.client, jobBirthFenceRes.job, 'worker-birth-fence', {
      todayIso: '2026-12-12',
      fetchFn: birthFenceMock.fetchFn,
    });
    assert.equal(resBirthAbort.outcome, 'aborted_lease_lost');
    assert.equal(resBirthAbort.canonicalAcquisitionStatus, 'aborted');
    assert.equal(
      db.profiles.get(profFenceBirthId)?.canonical_layer_a_json,
      null,
      'Stale worker must never overwrite newer birth revision with older canonical inputs'
    );
    const fencedQueueRow = db.queue.get(jobBirthFenceRes.job.jobId)!;
    assert.equal(fencedQueueRow.status, 'pending');
    assert.equal(timestampsEqual(fencedQueueRow.profile_updated_at, newerBirthTs), true);

    // Direct birth-revision fence test: even when holding a valid processing lease,
    // persist_worker_canonical_layer_a rejects mismatched expectedBirthTime/expectedUpdatedAt (`stale_profile`)
    const birthFenceClaim2 = await claimJobByProfile(
      db.client,
      'worker-birth-fence-2',
      profFenceBirthId,
      CHART_INTELLIGENCE_BUNDLE_VERSION,
      300
    );
    assert.ok(birthFenceClaim2.job);
    const staleRpcReject = await persistWorkerCanonicalLayerA({
      supabase: db.client,
      profileId: profFenceBirthId,
      jobId: birthFenceClaim2.job.jobId,
      workerId: 'worker-birth-fence-2',
      expectedUpdatedAt: tsInterrupt,
      expectedBirthDate: '1985-12-25',
      expectedBirthTime: '04:33:00',
      expectedLatitude: 23.25572,
      expectedLongitude: 87.85691,
      expectedTimezoneOffset: 5.5,
      canonicalRecord: storedCanonical1 as unknown as Parameters<typeof persistWorkerCanonicalLayerA>[0]['canonicalRecord'],
    });
    assert.equal(staleRpcReject.applied, false);
    assert.equal(staleRpcReject.reason, 'stale_profile');
    assert.equal(db.profiles.get(profFenceBirthId)?.canonical_layer_a_json, null);

    // -------------------------------------------------------------------------
    // 11. Legacy/missing-key & pre-039 schema fallbacks preserve partial_bridged
    // -------------------------------------------------------------------------
    delete process.env.FREE_ASTRO_API_KEY;
    const profMissingKeyId = '00000000-0000-4000-8000-000000c2c007';
    db.insertProfileWithTrigger({
      ...baseProfileFields,
      id: profMissingKeyId,
      name: 'C2C Missing Key',
      updated_at: newerBirthTs,
      created_at: newerBirthTs,
    });
    const missingKeyJobRes = await claimJobByProfile(
      db.client,
      'worker-no-key',
      profMissingKeyId,
      CHART_INTELLIGENCE_BUNDLE_VERSION,
      300
    );
    assert.ok(missingKeyJobRes.job);
    const missingKeyRes = await processJob(db.client, missingKeyJobRes.job, 'worker-no-key', {
      todayIso: '2026-12-12',
      fetchFn: throwingFetch,
    });
    assert.equal(missingKeyRes.outcome, 'completed');
    assert.equal(missingKeyRes.bridgeStatus, 'partial_bridged');
    assert.equal(missingKeyRes.canonicalAcquisitionStatus, 'blocked_missing_api_key');
    assert.equal(missingKeyRes.canonicalHttpRequestsSent, 0);

    // Pre-039 schema (42703 on canonical_layer_a_json) skips provider calls cleanly without crashing
    process.env.FREE_ASTRO_API_KEY = mockApiKey;
    db.setPre039Schema(true);
    const profPre039Id = '00000000-0000-4000-8000-000000c2c008';
    db.insertProfileWithTrigger({
      ...baseProfileFields,
      id: profPre039Id,
      name: 'C2C Pre-039',
      updated_at: newerBirthTs,
      created_at: newerBirthTs,
    });
    const pre039JobRes = await claimJobByProfile(
      db.client,
      'worker-pre-039',
      profPre039Id,
      CHART_INTELLIGENCE_BUNDLE_VERSION,
      300
    );
    assert.ok(pre039JobRes.job);
    const pre039Res = await processJob(db.client, pre039JobRes.job, 'worker-pre-039', {
      todayIso: '2026-12-12',
      fetchFn: throwingFetch,
    });
    assert.equal(pre039Res.outcome, 'completed');
    assert.equal(pre039Res.bridgeStatus, 'partial_bridged');
    assert.equal(pre039Res.canonicalAcquisitionStatus, null);
    assert.equal(pre039Res.canonicalHttpRequestsSent, 0);
    db.setPre039Schema(false);

    // -------------------------------------------------------------------------
    // 12. Real Express endpoints: canonical_layer_a_json excluded from client GET
    //     & /api/app/data/export, PATCH unactivated birth invalidates canonical,
    //     DELETE /api/profiles/:id deletes cleanly.
    // -------------------------------------------------------------------------
    delete process.env.FREE_ASTRO_API_KEY;
    const profUnactivatedId = '00000000-0000-4000-8000-000000c2c009';
    db.insertProfileWithTrigger({
      ...baseProfileFields,
      id: profUnactivatedId,
      name: 'C2C Unactivated',
      is_activated: false,
      canonical_layer_a_json: structuredClone(storedCanonical1),
      updated_at: newerBirthTs,
      created_at: newerBirthTs,
    });

    const expressApp = createExpressApp();
    const server = http.createServer(expressApp);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as { port: number };
    const baseUrl = `http://127.0.0.1:${addr.port}`;
    const authHeaders = {
      Authorization: `Bearer token-${userId}`,
      'Content-Type': 'application/json',
    };

    try {
      const listResp = await origFetch(`${baseUrl}/api/profiles`, { headers: authHeaders });
      assert.equal(listResp.status, 200);
      const listText = await listResp.text();
      assert.equal(listText.includes('canonical_layer_a_json'), false);

      const detailResp = await origFetch(`${baseUrl}/api/profiles/${prof1Id}`, { headers: authHeaders });
      assert.equal(detailResp.status, 200);
      const detailText = await detailResp.text();
      assert.equal(detailText.includes('canonical_layer_a_json'), false);

      const chartResp = await origFetch(`${baseUrl}/api/profiles/${prof1Id}?includeChart=1`, {
        headers: authHeaders,
      });
      assert.equal(chartResp.status, 200);
      const chartText = await chartResp.text();
      assert.equal(chartText.includes('canonical_layer_a_json'), false);
      const chartJson = JSON.parse(chartText) as { profile?: { chart_json?: unknown } };
      assert.ok(chartJson.profile?.chart_json);

      const exportResp = await origFetch(`${baseUrl}/api/app/data/export`, { headers: authHeaders });
      assert.equal(exportResp.status, 200);
      const exportText = await exportResp.text();
      assert.equal(exportText.includes('canonical_layer_a_json'), false);

      // PATCH birth_time on unactivated profile clears canonical_layer_a_json
      const patchBirthResp = await origFetch(`${baseUrl}/api/profiles/${profUnactivatedId}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ birth_time: '05:15' }),
      });
      assert.equal(patchBirthResp.status, 200);
      assert.equal(
        db.profiles.get(profUnactivatedId)?.canonical_layer_a_json,
        null,
        'Express PATCH birth_time on unactivated profile must clear canonical_layer_a_json'
      );

      // DELETE profile removes row cleanly even when canonical_layer_a_json was populated
      const deleteResp = await origFetch(`${baseUrl}/api/profiles/${profPartialId}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      assert.equal(deleteResp.status, 200);
      assert.equal(db.profiles.has(profPartialId), false);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }

    // -------------------------------------------------------------------------
    // 13. Migration 039 static & privilege-isolation audit + canary lock intact
    // -------------------------------------------------------------------------
    const mig039Path = path.resolve(
      process.cwd(),
      'supabase/migrations/039_profile_canonical_layer_a.sql'
    );
    assert.equal(fs.existsSync(mig039Path), true, 'Migration 039 file must exist');
    const mig039Sql = fs.readFileSync(mig039Path, 'utf8');
    assert.equal(/REVOKE\s+ALL\s+ON\s+TABLE\s+public\.profiles\s+FROM\s+PUBLIC,\s*anon,\s*authenticated/i.test(mig039Sql), true);
    assert.equal(/attname\s*<>\s*'canonical_layer_a_json'/i.test(mig039Sql), true);
    assert.equal(/GRANT\s+EXECUTE\s+ON\s+FUNCTION\s+public\.persist_worker_canonical_layer_a[\s\S]*?TO\s+service_role/i.test(mig039Sql), true);

    db.setJwtRole('authenticated');
    const wildcardDenied = await db.client.from('profiles').select('*').eq('id', prof1Id).maybeSingle();
    assert.equal(wildcardDenied.error?.code, '42501', 'authenticated wildcard SELECT * on profiles must fail with 42501 under 039');
    const directCanonDenied = await db.client
      .from('profiles')
      .select('id, canonical_layer_a_json')
      .eq('id', prof1Id)
      .maybeSingle();
    assert.equal(directCanonDenied.error?.code, '42501', 'authenticated direct canonical_layer_a_json read must fail with 42501');
    const safeColsOk = await db.client
      .from('profiles')
      .select('id, name, short_name, is_default')
      .eq('id', prof1Id)
      .maybeSingle();
    assert.equal(safeColsOk.error, null);
    const rpcDenied = await db.client.rpc('persist_worker_canonical_layer_a', {
      p_profile_id: prof1Id,
      p_job_id: job1.jobId,
      p_worker_id: 'attacker',
      p_expected_updated_at: birthEditIso,
      p_expected_birth_date: '1985-12-25',
      p_expected_birth_time: '04:34:00',
      p_expected_latitude: 23.25572,
      p_expected_longitude: 87.85691,
      p_expected_timezone_offset: 5.5,
      p_canonical_layer_a_json: storedCanonical1,
    });
    assert.equal(rpcDenied.error?.code, '42501', 'authenticated role must be denied persist_worker_canonical_layer_a');

    db.setJwtRole('anon');
    const anonDenied = await db.client.from('profiles').select('id').eq('id', prof1Id).maybeSingle();
    assert.equal(anonDenied.error?.code, '42501');
    db.setJwtRole('service_role');

    // Canary lock & cron catch-up safety intact in wrangler.prep.jsonc & worker.prep.ts
    const wranglerPrepRaw = fs.readFileSync(path.resolve(process.cwd(), 'wrangler.prep.jsonc'), 'utf8');
    assert.equal(wranglerPrepRaw.includes('"keep_vars": true'), true);
    assert.equal(wranglerPrepRaw.includes('PREP_CRON_CATCHUP_ENABLED'), true);
    assert.equal(wranglerPrepRaw.includes('PREP_CANARY_PROFILE_ID'), true);
    const workerPrepRaw = fs.readFileSync(path.resolve(process.cwd(), 'worker.prep.ts'), 'utf8');
    assert.equal(workerPrepRaw.includes('isPrepCronCatchupEnabled'), true);
    assert.equal(workerPrepRaw.includes('parseCanaryProfileAllowlist'), true);

    // -------------------------------------------------------------------------
    // 14. Mocked canonical_layer_a_json byte-size telemetry (NOT real provider size)
    // -------------------------------------------------------------------------
    const mockedCanonicalLayerABytes = utf8JsonByteLength(storedCanonical1);
    const profileChartJsonBytes = utf8JsonByteLength(chris4Chart);
    console.log(
      JSON.stringify({
        metricScope: 'MOCKED_FIXTURE_ONLY_NOT_REAL_PROVIDER_SIZE',
        test: 'C2-C',
        mockedCanonicalLayerABytes,
        profileChartJsonBytes,
        ratioOfChartJson: Number((mockedCanonicalLayerABytes / Math.max(1, profileChartJsonBytes)).toFixed(4)),
      })
    );
  } finally {
    globalThis.fetch = origFetch;
    if (prevApiKey === undefined) delete process.env.FREE_ASTRO_API_KEY;
    else process.env.FREE_ASTRO_API_KEY = prevApiKey;
    if (prevAstrologyKey === undefined) delete process.env.FREE_ASTROLOGY_API_KEY;
    else process.env.FREE_ASTROLOGY_API_KEY = prevAstrologyKey;
    if (prevRateMs === undefined) delete process.env.FREE_ASTRO_RATE_MS;
    else process.env.FREE_ASTRO_RATE_MS = prevRateMs;

    resetFreeAstroApiRateLimiterForTests();
    setNatalPipelineObserverForTest(null);
    resetDailyTransitsCacheForTests();
    resetPrepWorkerStateForTests();
    clearVerifiedTokenCacheForTests();
    setSupabaseAdminOverrideForTest(null);
    setSnapshotStoreSupabaseOverrideForTest(null);
    setPrepWorkerSupabaseOverrideForTest(null);
  }
}

async function testC2D_GenuineSanitizedFixtureAndAudit() {
  const fixturePath = path.resolve(
    process.cwd(),
    'scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json'
  );
  assert.equal(fs.existsSync(fixturePath), true, 'C2-D sanitized fixture file must exist');
  const fixtureText = fs.readFileSync(fixturePath, 'utf8');

  // Strict zero-secret / zero-PII scan on saved fixture
  for (const forbidden of [
    /x-api-key/i,
    /bearer\s+[a-z0-9\-_.]{8,}/i,
    /set-cookie/i,
    /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i,
    /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/,
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i,
    /5349d2ff|e6fff7a7/i,
  ]) {
    assert.equal(
      forbidden.test(fixtureText),
      false,
      `Sanitized C2-D fixture must not match forbidden pattern ${forbidden}`
    );
  }

  const fixture = JSON.parse(fixtureText) as {
    schemaVersion: string;
    originType: string;
    targetDateIso: string;
    canonicalInput: {
      name: string;
      birthDate: string;
      birthTime: string;
      latitude: number;
      longitude: number;
      city: string;
      country: string;
      ianaTimezone: string;
      birthTimePrecision: 'exact';
      nodeConvention: 'mean';
    };
    captureMetadata: {
      maxAuthorizedHttpRequests: number;
      actualHttpRequestsSent: number;
      rawLayerAMinifiedBytes: number;
    };
    layerA: Parameters<typeof compileV2FoundationalChart>[0]['primaryLayerA'];
  };

  assert.equal(fixture.schemaVersion, 'v2.freeastroapi_sanitized_fixture.1.0');
  assert.equal(fixture.captureMetadata.maxAuthorizedHttpRequests, 4);
  assert.equal(fixture.captureMetadata.actualHttpRequestsSent, 4);

  const instant = resolveCanonicalBirthInstant(fixture.canonicalInput);
  assert.equal(instant.inputFingerprint, '399a96eb682f1181dc50b280');
  assert.equal(instant.utc.iso, '1996-03-20T04:45:00.000Z');

  // Assess partial genuine Layer A record and verify 0 outbound calls when key is unset
  const assessment = assessCanonicalLayerARecord(instant, fixture.layerA);
  assert.equal(assessment.classification, 'incomplete_acquisition');
  assert.deepStrictEqual(assessment.validEndpoints, [
    'vedic_calculate',
    'western_natal',
    'ephemeris',
  ]);
  assert.deepStrictEqual(assessment.missingOrFailedEndpoints, ['vedic_kp']);
  assert.deepStrictEqual(assessment.contractIssues, []);

  const prevApiKey = process.env.FREE_ASTRO_API_KEY;
  const prevAstrologyKey = process.env.FREE_ASTROLOGY_API_KEY;
  delete process.env.FREE_ASTRO_API_KEY;
  delete process.env.FREE_ASTROLOGY_API_KEY;

  const throwingFetch: typeof fetch = async () => {
    throw new Error('LIVE_FETCH_FORBIDDEN_IN_OFFLINE_C2D_TEST');
  };

  try {
    const resumeCheck = await acquireCanonicalLayerAIfNeeded({
      instant,
      existingRecord: fixture.layerA,
      referenceDateIso: fixture.targetDateIso,
      fetchFn: throwingFetch,
    });
    assert.equal(resumeCheck.status, 'blocked_missing_api_key');
    assert.equal(resumeCheck.actualHttpRequestsSentThisRun, 0);
    assert.deepStrictEqual(resumeCheck.reusedEndpoints, [
      'vedic_calculate',
      'western_natal',
      'ephemeris',
    ]);
    assert.deepStrictEqual(resumeCheck.missingEndpoints, ['vedic_kp']);

    // Run full offline Layer B compilation, canonical strength, & Layer C readiness audit
    const compiled = compileV2FoundationalChart({
      instant,
      primaryLayerA: fixture.layerA,
      options: {
        targetDateIso: fixture.targetDateIso,
        includeLocalModules: true,
      },
    });

    assert.equal(compiled.layerBMaster.frames.vedicLahiri.canonicalStatus, 'available');
    assert.equal(compiled.layerBMaster.frames.vedicLahiri.data?.vargas?.supportedCount, 17);
    assert.equal(compiled.layerBMaster.frames.kpPlacidus.canonicalStatus, 'unavailable');
    assert.equal(compiled.layerBMaster.frames.bhavaChalit.canonicalStatus, 'internally_verified');
    assert.equal(compiled.layerBMaster.frames.westernTropical.canonicalStatus, 'available');
    assert.equal(compiled.layerBMaster.frames.astronomicalTelemetry.canonicalStatus, 'internally_verified');
    assert.equal(
      compiled.layerBMaster.frames.astronomicalTelemetry.data?.timestampVerification?.exactTimestampMatch,
      true
    );

    // Authoritative manifest & external validation honesty gates (C3.3 resolves Vimshottari 5/5 readiness,
    // while comprehensive completeness & external validation remain honestly incomplete/not validated)
    assert.equal(compiled.manifest.minimumChartReadiness.ready, true);
    assert.equal(compiled.manifest.minimumChartReadiness.satisfiedCount, 5);
    assert.deepStrictEqual(compiled.manifest.minimumChartReadiness.missingKeys, []);
    assert.equal(compiled.manifest.comprehensiveFoundationalCompleteness.ready, false);
    assert.equal(compiled.manifest.countsByStatus.independently_validated, 0);
    assert.ok(compiled.externalValidationBlockers.length >= 1);

    const strengthInputs = resolveCanonicalStrengthInputs(compiled);
    assert.ok(strengthInputs.temporal.localAstronomicalDay.sunriseUtcIso);
    assert.ok(strengthInputs.temporal.localAstronomicalDay.sunsetUtcIso);
    assert.equal(strengthInputs.temporal.dayNightClassification.classification, 'day');
    assert.equal(strengthInputs.planets.Sun.declinationDeg, -0.054912);
    assert.equal(strengthInputs.planets.Sun.speedDegPerDay, 0.9938);
    assert.equal(strengthInputs.planets.Ketu.declinationDeg, null);
    assert.equal(strengthInputs.planets.Ketu.speedDegPerDay, null);

    const strengthEngine = compileCanonicalStrengthEngine(compiled);
    const strengthPolicy = evaluateCanonicalStrengthSelectionPolicy(strengthEngine, compiled.layerBMaster);
    assert.equal(strengthPolicy.empiricalStatus, 'not_validated');
    assert.equal(strengthEngine.shadbala.byPlanet.Sun.applicabilityStatus, 'COMPLETE');
    assert.equal(strengthEngine.bhavabala.canonical.byHouse[1].applicabilityStatus, 'COMPLETE');
    assert.equal(strengthEngine.shadbala.excludedEntities.Ketu.rawResult, null);

    const layerCInput = prepareLayerCAnalyticalInput(compiled);
    assert.equal(layerCInput.epistemicTrustBoundary.externalValidationAchieved, false);
    assert.equal(layerCInput.readinessSummary.minimumChartReady, true);
    assert.equal(layerCInput.layerCShell.status, 'deferred_by_scope');
  } finally {
    if (prevApiKey === undefined) delete process.env.FREE_ASTRO_API_KEY;
    else process.env.FREE_ASTRO_API_KEY = prevApiKey;
    if (prevAstrologyKey === undefined) delete process.env.FREE_ASTROLOGY_API_KEY;
    else process.env.FREE_ASTROLOGY_API_KEY = prevAstrologyKey;
  }
}

async function testC3CanonicalBridgeRateLimitAndFreshness(chris4Chart: CompiledChartData) {
  // ---------------------------------------------------------------------------
  // C3.1: Provider rate limiter FIFO serialization, post-completion pacing, Retry-After & 429 lease
  // ---------------------------------------------------------------------------
  resetFreeAstroApiRateLimiterForTests();
  const prevRateEnv = process.env.FREE_ASTRO_RATE_MS;
  delete process.env.FREE_ASTRO_RATE_MS;
  try {
    // 1. FIFO serialization & post-completion pacing (no Supabase -> isolate_memory_only)
    setSupabaseAdminOverrideForTest(null);
    const events: Array<{ slot: number; phase: 'start' | 'end'; t: number }> = [];
    const delayMs = 60;

    const p1 = coordinateFreeAstroApiSlot(
      async () => {
        events.push({ slot: 1, phase: 'start', t: Date.now() });
        await new Promise((r) => setTimeout(r, 45));
        events.push({ slot: 1, phase: 'end', t: Date.now() });
        return 'ok1';
      },
      { callerTag: 'c3_test_1', minIntervalMs: delayMs }
    );
    const p2 = coordinateFreeAstroApiSlot(
      async () => {
        events.push({ slot: 2, phase: 'start', t: Date.now() });
        events.push({ slot: 2, phase: 'end', t: Date.now() });
        return 'ok2';
      },
      { callerTag: 'c3_test_2', minIntervalMs: delayMs }
    );

    const [r1, r2] = await Promise.all([p1, p2]);
    assert.equal(r1.result, 'ok1');
    assert.equal(r2.result, 'ok2');
    const slot1End = events.find((e) => e.slot === 1 && e.phase === 'end')!.t;
    const slot2Start = events.find((e) => e.slot === 2 && e.phase === 'start')!.t;
    assert.ok(
      slot2Start - slot1End >= delayMs - 10,
      `Expected slot 2 to start >= ${delayMs}ms after slot 1 completion (got ${slot2Start - slot1End}ms)`
    );

    // 2. Error recovery: failing callback must NOT stall isolateSlotChain
    let errCaught = false;
    const pFail = coordinateFreeAstroApiSlot(
      async () => {
        throw new Error('SIMULATED_PROVIDER_FAIL');
      },
      { callerTag: 'c3_fail', minIntervalMs: 30 }
    ).catch((err) => {
      errCaught = true;
      assert.match(String(err), /SIMULATED_PROVIDER_FAIL/);
    });
    const pAfterFail = coordinateFreeAstroApiSlot(
      async () => 'recovered',
      { callerTag: 'c3_after_fail', minIntervalMs: 30 }
    );
    await pFail;
    const recovered = await pAfterFail;
    assert.equal(errCaught, true);
    assert.equal(recovered.result, 'recovered');

    // 3. Retry-After parsing (seconds header, HTTP date header, JSON body, default floor)
    assert.equal(
      parseFreeAstroRetryAfterMs({
        retryAfterHeader: '3',
        fallbackMs: 2500,
      }),
      3000
    );
    assert.equal(
      parseFreeAstroRetryAfterMs({
        retryAfterHeader: null,
        body: { retry_after: 4.5 },
        fallbackMs: 2500,
      }),
      4500
    );
    const futureIso = new Date(Date.now() + 5000).toUTCString();
    const parsedHttpDateMs = parseFreeAstroRetryAfterMs({
      retryAfterHeader: futureIso,
      fallbackMs: 1000,
    });
    assert.ok(parsedHttpDateMs >= 3000 && parsedHttpDateMs <= 6500);

    // 4. Global CAS 429 lease extension
    const db = createInMemorySupabaseState();
    setSupabaseAdminOverrideForTest(db.client as unknown as SupabaseClient);
    await reportFreeAstroApi429Backoff(1500);
    const leaseRow = db.platformSettings.get('rate_limit:freeastroapi') as
      | { key?: string; value_json?: { next_available_ms?: number } }
      | undefined;
    assert.ok(leaseRow?.value_json && typeof leaseRow.value_json.next_available_ms === 'number');
    assert.ok(leaseRow.value_json.next_available_ms >= Date.now() + 1000);
  } finally {
    resetFreeAstroApiRateLimiterForTests();
    setSupabaseAdminOverrideForTest(null);
    if (prevRateEnv === undefined) delete process.env.FREE_ASTRO_RATE_MS;
    else process.env.FREE_ASTRO_RATE_MS = prevRateEnv;
  }

  // ---------------------------------------------------------------------------
  // C3.3 / C3.4: Genuine partial fixture schema compatibility & missing/conflicting guards
  // ---------------------------------------------------------------------------
  const fixturePath = path.resolve(
    process.cwd(),
    'scripts/fixtures/freeastroapi-v2-synthetic-layer-a-sanitized.json'
  );
  const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as {
    targetDateIso: string;
    canonicalInput: {
      name?: string;
      birthDate: string;
      birthTime: string;
      latitude: number;
      longitude: number;
      city: string;
      country: string;
      ianaTimezone: string;
      timezoneOffsetHours?: number;
      birthTimePrecision: 'exact';
      nodeConvention: 'mean';
    };
    layerA: Parameters<typeof compileV2FoundationalChart>[0]['primaryLayerA'];
  };
  const instant = resolveCanonicalBirthInstant({
    name: fixture.canonicalInput.name ?? 'Synthetic C3',
    ...fixture.canonicalInput,
  });
  const compiledGenuine = compileV2FoundationalChart({
    instant,
    primaryLayerA: fixture.layerA,
    options: { targetDateIso: fixture.targetDateIso, includeLocalModules: true },
  });

  // C3.3: 5/5 minimum chart readiness achieved from genuine partial fixture
  assert.equal(compiledGenuine.manifest.minimumChartReadiness.ready, true);
  assert.equal(compiledGenuine.manifest.minimumChartReadiness.satisfiedCount, 5);
  assert.deepStrictEqual(compiledGenuine.manifest.minimumChartReadiness.missingKeys, []);

  // C3.3: Vimshottari 5-level normalization & date-bound active_periods
  const vedicData = compiledGenuine.layerBMaster.frames.vedicLahiri.data!;
  const genuineMahas = (vedicData.vimshottariDasha?.mahadashas as Array<Record<string, unknown>> | undefined) || [];
  const genuineActive = (vedicData.vimshottariDasha?.active_periods as Array<Record<string, unknown>> | undefined) || [];
  assert.equal(genuineMahas.length, 9);
  assert.equal(genuineActive[0]?.lord, 'Venus');
  assert.equal(genuineActive[1]?.lord, 'Moon');
  assert.equal(genuineActive[2]?.lord, 'Mercury');

  // Date-bound safety: out-of-range targetDateIso must NOT leak cached 2026 active_periods!
  const compiledFutureDate = compileV2FoundationalChart({
    instant,
    primaryLayerA: fixture.layerA,
    options: { targetDateIso: '2055-06-01', includeLocalModules: true },
  });
  const futureActive =
    (compiledFutureDate.layerBMaster.frames.vedicLahiri.data?.vimshottariDasha?.active_periods as
      | Array<Record<string, unknown>>
      | undefined) || [];
  assert.equal(futureActive[0]?.lord, 'Moon');
  assert.notEqual(futureActive[0]?.lord, 'Venus');

  // C3.3: Dosha vs Yoga separation & Sade Sati preservation
  assert.equal(vedicData.yogas?.items.length, 6);
  assert.equal(vedicData.yogas?.doshaItems?.length, 3);
  assert.equal(vedicData.sadeSati?.active, true);
  assert.equal(vedicData.yogas?.doshaItems?.find((d) => d.id === 'sade_sati')?.active, true);

  // C3.3 / C3.4: Verifier checks remain honest (Vimshottari fixed; D4/D5 & Western errors kept failing)
  const checkById = new Map(compiledGenuine.verification.checks.map((c) => [c.id, c]));
  assert.equal(checkById.get('vimshottari_balance_consistency')?.passed, true);
  assert.equal(checkById.get('vimshottari_nakshatra_arc_and_5level_sums')?.passed, true);
  assert.equal(checkById.get('cross_endpoint_vedic_ephemeris_delta')?.severity, 'info');
  assert.equal(checkById.get('vargas_d4_d5_methodology_audit')?.passed, false);
  assert.equal(checkById.get('western_angles_occupancy_aspects')?.passed, false);

  // C3.4: FreeAstroAPI Sun telemetry resolves cleanly while missing Ketu & nodal Shadbala stay null (never 0)
  const strengthInputs = resolveCanonicalStrengthInputs(compiledGenuine);
  assert.equal(strengthInputs.planets.Sun.declinationDeg, -0.054912);
  assert.equal(strengthInputs.planets.Sun.speedDegPerDay, 0.9938);
  assert.equal(strengthInputs.planets.Sun.eclipticLatitudeDeg, 0.000096);
  assert.equal(strengthInputs.planets.Ketu.declinationDeg, null);
  assert.equal(strengthInputs.planets.Ketu.speedDegPerDay, null);
  const strengthEngine = compileCanonicalStrengthEngine(compiledGenuine);
  assert.equal(strengthEngine.shadbala.byPlanet.Sun.applicabilityStatus, 'COMPLETE');
  assert.equal(strengthEngine.bhavabala.canonical.byHouse[1].applicabilityStatus, 'COMPLETE');
  assert.equal(strengthEngine.shadbala.excludedEntities.Rahu.rawResult, null);
  assert.equal(strengthEngine.shadbala.excludedEntities.Ketu.rawResult, null);

  // ---------------------------------------------------------------------------
  // C3.5: Canonical Bridge Precedence & Strict 4-Endpoint Gating + Q03 N06 Compatibility
  // ---------------------------------------------------------------------------
  const partialProfileInput = {
    id: 'c3-partial-profile',
    name: 'Synthetic C3',
    birth_date: fixture.canonicalInput.birthDate,
    birth_time: fixture.canonicalInput.birthTime,
    birth_city: fixture.canonicalInput.city,
    birth_country: fixture.canonicalInput.country,
    latitude: fixture.canonicalInput.latitude,
    longitude: fixture.canonicalInput.longitude,
    timezone_offset: fixture.canonicalInput.timezoneOffsetHours ?? 5.5,
    is_activated: true,
    updated_at: '2026-12-12T00:00:00.000Z',
    analytical_updated_at: '2026-12-10T00:00:00.000Z',
    chart_json: null,
    canonical_layer_a_json: fixture.layerA,
  };

  const bridgedPartial = bridgeSavedProfileToV2Chart(partialProfileInput);
  assert.equal(bridgedPartial.bridgeReport.canonicalLayerAUsed, true);
  assert.deepStrictEqual(bridgedPartial.bridgeReport.canonicalEndpointsUsed, [
    'vedic_calculate',
    'western_natal',
    'ephemeris',
  ]);
  assert.equal(bridgedPartial.bridgeReport.bridgeStatus, 'partial_bridged');

  // Full end-to-end Chart Intelligence natal + temporal pipeline on genuine partial canonical fixture
  const natalCanonical = runChartIntelligenceNatalPipeline(partialProfileInput);
  assert.equal(natalCanonical.profileUpdatedAt, '2026-12-10T00:00:00.000Z');
  assert.ok(natalCanonical.k01ToK07);
  const temporalCanonical = runChartIntelligenceTemporalStage(natalCanonical, {
    targetDateIso: fixture.targetDateIso,
  });
  assert.ok(temporalCanonical.k08k09);
  assert.ok(temporalCanonical.t01);
  assert.ok(temporalCanonical.t08);

  // 4-endpoint complete canonical record (adding valid non-stub 12-cusp + 9-planet KP endpoint) -> full_canonical
  const kpRef = computeIndependentAstronomicalReference(instant);
  const kpAyDeg = normalizeDeg(kpRef.tropicalAscendantDeg - kpRef.kpAscendantDeg);
  const kpCuspsDeg = kpRef.kpPlacidusCuspsDeg;
  const kpCusps = kpCuspsDeg.map((deg, i) => {
    const nak = getNakshatraAndSubs(deg);
    const sIdx = Math.floor(deg / 30) % 12;
    const signLords = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
    return {
      house: i + 1,
      cusp_degree: Number(deg.toFixed(6)),
      sign: SIGNS[sIdx],
      sign_lord: signLords[sIdx],
      star_lord: nak.nakshatraLord,
      sub_lord: nak.subLord,
      sub_sub_lord: nak.subSubLord,
    };
  });
  const findKpHouseForLon = (lon: number): number => {
    for (let i = 0; i < 12; i++) {
      const s = kpCuspsDeg[i];
      const e = kpCuspsDeg[(i + 1) % 12];
      if (s < e ? lon >= s && lon < e : lon >= s || lon < e) return i + 1;
    }
    return 1;
  };
  const kpPlanets = [
    { name: 'Sun', lon: normalizeDeg(kpRef.tropicalSunLonDeg - kpAyDeg) },
    { name: 'Moon', lon: normalizeDeg(kpRef.tropicalMoonLonDeg - kpAyDeg) },
    ...vedicData.planets
      .filter((p) => !['Sun', 'Moon', 'Ascendant'].includes(String(p.name)))
      .map((p) => ({
        name: String(p.name === 'North Node' ? 'Rahu' : p.name),
        lon: normalizeDeg(Number(p.absolute_degree ?? p.degree ?? 0)),
      })),
  ].map((p) => {
    const nak = getNakshatraAndSubs(p.lon);
    const sIdx = Math.floor(p.lon / 30) % 12;
    const kpH = findKpHouseForLon(p.lon);
    const signLords = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
    return {
      name: p.name,
      absolute_degree: Number(p.lon.toFixed(6)),
      sign: SIGNS[sIdx],
      kp_house: kpH,
      sign_lord: signLords[sIdx],
      star_lord: nak.nakshatraLord,
      sub_lord: nak.subLord,
      sub_sub_lord: nak.subSubLord,
    };
  });
  const kpOcc = new Map(kpPlanets.map((p) => [p.name, p.kp_house]));
  const kpOwned = (pl: string) => kpCusps.filter((c) => c.sign_lord === pl).map((c) => c.house);
  const fullLayerA = JSON.parse(JSON.stringify(fixture.layerA)) as Record<string, unknown>;
  const fullCalls = fullLayerA.calls as Record<string, Record<string, unknown>>;
  fullCalls.vedic_kp = {
    id: 'vedic_kp',
    endpoint: '/api/v2/vedic/kp',
    method: 'POST',
    timestampUtc: '2026-12-12T00:00:00.000Z',
    sanitizedRequest: {
      ayanamsa: 'kp',
      house_system: 'placidus',
      node_type: 'mean',
    },
    httpStatus: 200,
    ok: true,
    attempts: 1,
    rateWaitMs: 0,
    coordinationMode: 'isolate_memory_only',
    latencyMs: 100,
    payloadBytes: 2400,
    quotaAndMetaHeaders: {},
    acquisitionClassification: 'successfully_acquired',
    rawResponse: {
      ayanamsha: { id: 'kp', name: 'Krishnamurti (KP)', value_degrees: Number(kpAyDeg.toFixed(4)) },
      cusps: kpCusps,
      planets: kpPlanets,
      planet_significators: kpPlanets.map((p) => ({
        planet: p.name,
        level_1: kpOcc.get(p.star_lord) ? [kpOcc.get(p.star_lord)!] : [],
        level_2: [p.kp_house],
        level_3: kpOwned(p.star_lord),
        level_4: kpOwned(p.name),
      })),
      metadata: { node_type: 'mean' },
    },
    errorMessage: null,
  };
  const fullBridge = bridgeSavedProfileToV2Chart({
    ...partialProfileInput,
    canonical_layer_a_json: fullLayerA,
  });
  assert.equal(fullBridge.bridgeReport.canonicalLayerAUsed, true);
  assert.equal(fullBridge.bridgeReport.canonicalEndpointsUsed?.length, 4);
  assert.equal(fullBridge.bridgeReport.bridgeStatus, 'full_canonical');
  const fullKpChecks = new Map(
    (fullBridge.compiledFoundationalChart?.verification.checks || []).map((c) => [c.id, c])
  );
  assert.equal(fullKpChecks.get('kp_12_cusp_sequence')?.passed, true);
  assert.equal(fullKpChecks.get('kp_cusps_occupancy_significators')?.passed, true);
  assert.equal(fullKpChecks.get('cross_endpoint_vedic_ephemeris_delta')?.passed, true);

  // Stub canonical payload must NOT override chart_json or promote to canonicalLayerAUsed=true
  const stubLayerA = {
    schemaVersion: 'v2.raw.1.0',
    inputFingerprint: instant.inputFingerprint,
    calls: {
      vedic_calculate: {
        id: 'vedic_calculate',
        ok: true,
        httpStatus: 200,
        rawResponse: { chart: { planets: [{ name: 'Sun', sign: 'Sagittarius' }] } },
      },
    },
  };
  const stubBridge = bridgeSavedProfileToV2Chart({
    ...partialProfileInput,
    birth_date: '1985-12-25',
    birth_time: '04:33:00',
    latitude: 23.25572,
    longitude: 87.85691,
    timezone_offset: 5.5,
    chart_json: chris4Chart,
    canonical_layer_a_json: stubLayerA,
  });
  assert.equal(stubBridge.bridgeReport.canonicalLayerAUsed, false);
  assert.equal(stubBridge.bridgeReport.bridgeStatus, 'partial_bridged');

  // Pre-canonical revision hash stability on chris4Chart
  const baseRevLegacy = computeProfileAnalyticalRevisions({
    birth_date: '1985-12-25',
    birth_time: '04:33:00',
    latitude: 23.25572,
    longitude: 87.85691,
    timezone_offset: 5.5,
    is_activated: true,
    chart_json: chris4Chart,
    canonical_layer_a_json: null,
  });
  const revWithStub = computeProfileAnalyticalRevisions({
    birth_date: '1985-12-25',
    birth_time: '04:33:00',
    latitude: 23.25572,
    longitude: 87.85691,
    timezone_offset: 5.5,
    is_activated: true,
    chart_json: chris4Chart,
    canonical_layer_a_json: stubLayerA,
  });
  assert.equal(revWithStub.chartInputRevision, baseRevLegacy.chartInputRevision);

  const revWithUsable = computeProfileAnalyticalRevisions({
    ...partialProfileInput,
    chart_json: chris4Chart,
    canonical_layer_a_json: fixture.layerA,
  });
  assert.notEqual(revWithUsable.chartInputRevision, baseRevLegacy.chartInputRevision);

  // ---------------------------------------------------------------------------
  // C3.6: Analytical freshness isolation (`analytical_updated_at`) & `42703` fallback
  // ---------------------------------------------------------------------------
  assert.equal(
    resolveProfileAnalyticalUpdatedAt({
      analytical_updated_at: '2026-12-01T00:00:00.000Z',
      updated_at: '2026-12-12T00:00:00.000Z',
    }),
    '2026-12-01T00:00:00.000Z'
  );
  assert.equal(
    resolveProfileAnalyticalUpdatedAt({
      analytical_updated_at: null,
      updated_at: '2026-12-12T00:00:00.000Z',
    }),
    '2026-12-12T00:00:00.000Z'
  );

  // Toolkit repository 42703 fallback when DB lacks analytical_updated_at / canonical_layer_a_json
  const toolkitDb = {
    from(table: string) {
      assert.equal(table, 'profiles');
      let selectedCols = '';
      const chain = {
        select(cols: string) {
          selectedCols = cols;
          return chain;
        },
        eq() {
          return chain;
        },
        async maybeSingle() {
          if (selectedCols.includes('analytical_updated_at') || selectedCols.includes('canonical_layer_a_json')) {
            return {
              data: null,
              error: { code: '42703', message: 'column profiles.analytical_updated_at does not exist' },
            };
          }
          return {
            data: {
              id: 'p-42703',
              user_id: 'u-42703',
              name: 'Legacy Profile',
              short_name: 'Leg',
              is_default: true,
              birth_date: '1985-12-25',
              birth_time: '04:33:00',
              birth_city: 'Bardhaman',
              birth_state: null,
              birth_country: 'India',
              latitude: 23.25572,
              longitude: 87.85691,
              timezone_offset: 5.5,
              is_activated: true,
              updated_at: '2026-12-08T00:00:00.000Z',
              chart_json: chris4Chart,
            },
            error: null,
          };
        },
      };
      return chain;
    },
  } as unknown as SupabaseClient;

  setSupabaseAdminOverrideForTest(toolkitDb);
  try {
    const repo = createSupabaseToolkitRepository();
    const resolved = await repo.resolveAuthorizedProfile({
      profileId: 'p-42703',
      actorUserId: 'u-42703',
      actorIsAdmin: false,
    });
    assert.equal(resolved.ok, true);
    if (resolved.ok) {
      assert.equal(resolved.record.profile.id, 'p-42703');
      assert.equal(resolved.record.profile.analytical_updated_at, null);
    }
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }
}

async function run() {
  const startedAt = Date.now();
  const chris4Path = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  const chris4Chart = JSON.parse(fs.readFileSync(chris4Path, 'utf8')) as CompiledChartData;

  await testOps004ModuleImportSafety();
  testOps005Migration031StaticAudit();
  await testOps005And006QueueSemantics();
  await testOps007WorkerRepairProvenanceTriggerAndSecretKey(chris4Chart);
  await testOps008ColdIsolatePersistentSnapshotRetrieval(chris4Chart);
  await testOps009IntelligenceRouteGuards(chris4Chart);
  testI2_2Migration037AndWranglerAudit();
  await testI2_2AutonomousQueueAndCronLifecycle(chris4Chart);
  await testI2_3TransitInfrastructureAndPrewarm(chris4Chart);
  await testI2_4ConfigHygieneAndWorkerRouting();
  await testC1PrepWorkerQueueEnvPropagation(chris4Chart);
  await testC2B_CanonicalAcquisitionIntegration(chris4Chart);
  await testC2C_CanonicalPersistenceReuseAndRecovery(chris4Chart);
  await testC2D_GenuineSanitizedFixtureAndAudit();
  await testC3CanonicalBridgeRateLimitAndFreshness(chris4Chart);

  // Confirm positive pipeline observer still works after all suites
  let obsHits = 0;
  setNatalPipelineObserverForTest(() => {
    obsHits += 1;
  });
  runChartIntelligenceNatalPipeline({
    id: 'obs-check',
    name: 'Obs',
    birth_date: '1985-12-25',
    birth_time: '04:33:00',
    birth_city: 'Bardhaman',
    birth_country: 'India',
    latitude: 23.25572,
    longitude: 87.85691,
    timezone_offset: 5.5,
    is_activated: true,
    updated_at: '2026-12-08T00:00:00.000Z',
    chart_json: chris4Chart as unknown as Record<string, unknown>,
  });
  setNatalPipelineObserverForTest(null);
  assert.equal(obsHits, 1);

  console.log(
    JSON.stringify(
      {
        suite: 'verifyOperationalFixes',
        status: 'PASSED',
        verifiedOffline: [
          'OPS-004:module_import_safety',
          'OPS-005:migration_031_permissions_and_role_guard',
          'OPS-006:backoff_attempts_lease_recovery_and_fencing',
          'OPS-007:stale_profile_abort_repair_persistence_provenance_parity_trigger_scope_sb_secret',
          'OPS-008:cold_cf_worker_persistent_snapshot_and_pending_fallback',
          'OPS-009:all_cold_intelligence_routes_202_and_access_control',
          'OPS-014:real_pipeline_observer',
          'I2-2:migration_037_queue_signals_dedup_overlap_cron_catchup_and_recovery',
          'I2-3:admin_transit_date_query_provenance_recovery_defensive_math_route_and_cron_prewarm',
          'I2-4:wrangler_alignment_limits_env_hygiene_and_worker_fast_paths',
          'C1:prep_worker_queue_cold_isolate_env_propagation_and_secret_redaction',
          'C2-B:canonical_acquisition_runtime_and_reuse',
          'C2-C:canonical_persistence_reuse_and_recovery',
          'C2-D:genuine_sanitized_fixture_and_completeness_audit',
          'C3:rate_limiter_schema_compat_canonical_bridge_and_analytical_freshness',
        ],
        durationMs: Date.now() - startedAt,
      },
      null,
      2
    )
  );
}

run().catch((err) => {
  console.error('[verifyOperationalFixes] FAILED:', err);
  process.exit(1);
});
