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
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  invalidateProfileChartIntelligenceCache,
  runChartIntelligenceNatalPipeline,
  setCachedSnapshotRecord,
  setNatalPipelineObserverForTest,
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
import {
  claimJob,
  computeRetryBackoffMinutes,
  markJobFailed,
  processJob,
  syncActiveBundleVersion,
} from './runPreparationWorker';
import {
  timestampsEqual,
  type BackfillProfileRow,
} from './lib/snapshotArtifactBuilder';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import type { CompiledChartData } from '../server/services/chartCompiler';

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

  const applyFilters = (
    rows: Record<string, unknown>[],
    filters: Array<{ op: 'eq' | 'is' | 'not_is'; col: string; val: unknown }>
  ) =>
    rows.filter((r) =>
      filters.every((f) => {
        if (f.op === 'eq') {
          if (f.col === 'updated_at' && typeof r[f.col] === 'string' && typeof f.val === 'string') {
            return timestampsEqual(r[f.col] as string, f.val);
          }
          return r[f.col] === f.val;
        }
        if (f.op === 'is') return (r[f.col] ?? null) === f.val;
        if (f.op === 'not_is') return (r[f.col] ?? null) !== f.val;
        return true;
      })
    );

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
      profile_updated_at: String(newRow.updated_at || nowIso),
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
        maybeRunEnqueueTrigger('UPDATE', oldCopy, row, true);
        return {
          data: [{ applied: true, persisted_updated_at: pgFormattedUpdatedAt }],
          error: null,
        };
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
      const filters: Array<{ op: 'eq' | 'is' | 'not_is'; col: string; val: unknown }> = [];
      let orderCol: string | null = null;
      let orderAsc = true;
      let limitVal: number | null = null;
      let mode: 'select' | 'update' | 'upsert' = 'select';
      let patch: Record<string, unknown> | null = null;
      let returnRows = false;

      const execute = async (singleMode: 'many' | 'maybeSingle') => {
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
          const old = store.get(key) ?? null;
          const next = { ...(old ?? {}), ...patch };
          store.set(key, next);
          if (table === 'profiles') {
            maybeRunEnqueueTrigger(old ? 'UPDATE' : 'INSERT', old, next, false);
          }
          return { data: returnRows ? (singleMode === 'maybeSingle' ? next : [next]) : null, error: null };
        }

        if (mode === 'update' && patch) {
          const matched = applyFilters(Array.from(store.values()), filters);
          const updated: Record<string, unknown>[] = [];
          for (const row of matched) {
            const oldCopy = { ...row };
            Object.assign(row, patch);
            updated.push({ ...row });
            if (table === 'profiles') {
              maybeRunEnqueueTrigger('UPDATE', oldCopy, row, false);
            }
          }
          return {
            data: returnRows ? (singleMode === 'maybeSingle' ? updated[0] ?? null : updated) : null,
            error: null,
          };
        }

        let rows = applyFilters(Array.from(store.values()), filters);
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
          return { data: rows[0] ? { ...rows[0] } : null, error: null };
        }
        return { data: rows.map((r) => ({ ...r })), error: null };
      };

      const builder: Record<string, unknown> = {
        select(_cols?: string) {
          returnRows = true;
          return builder;
        },
        update(values: Record<string, unknown>) {
          mode = 'update';
          patch = values;
          return builder;
        },
        upsert(values: Record<string, unknown>, _opts?: unknown) {
          mode = 'upsert';
          patch = values;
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
    configRows,
    getNowMs: () => nowMs,
    advanceMs: (ms: number) => {
      nowMs += ms;
    },
    setJwtRole: (r: 'service_role' | 'authenticated' | 'anon' | null) => {
      jwtRole = r;
    },
    getTriggerEnqueueCount: () => triggerEnqueueCount,
    insertProfileWithTrigger(row: Record<string, unknown>) {
      profiles.set(String(row.id), row);
      maybeRunEnqueueTrigger('INSERT', null, row, false);
    },
    updateProfileWithTrigger(id: string, diff: Record<string, unknown>) {
      const row = profiles.get(id)!;
      const old = { ...row };
      Object.assign(row, diff);
      maybeRunEnqueueTrigger('UPDATE', old, row, false);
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
