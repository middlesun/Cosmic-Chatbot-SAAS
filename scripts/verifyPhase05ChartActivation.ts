/**
 * Offline Verification Suite — Phase 05: $5 Chart Activation & 20-Chart Entitlements
 *
 * Uses an in-memory mocked Supabase Admin client (`setSupabaseAdminOverrideForTest`)
 * and `supertest` against the real Express routers (`profilesRouter`, `intelligenceRouter`,
 * `adminRouter`) with ZERO live DB mutations, ZERO paid API calls, and ZERO Worker deploys.
 *
 * Run: npx tsx scripts/verifyPhase05ChartActivation.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import {
  compileBirthChartLocalDeterministicFallback,
  setBirthChartCompilerForTest,
} from '../server/services/chartCompiler';
import profilesRouter from '../server/routes/profiles';
import intelligenceRouter from '../server/routes/intelligence';
import adminRouter from '../server/routes/admin';
import {
  DEFAULT_CHART_ACTIVATION_CREDITS,
  DEFAULT_MAX_PROFILES_PER_ACCOUNT,
  DEFAULT_PRICING_CONFIG,
} from '../server/services/platformSettings';
import {
  CHART_ACTIVATION_BENEFITS,
  DEFAULT_SAVED_CHART_LIMIT,
  detectSubstantiveBirthDetailChanges,
  resolveChartEntitlementState,
} from '../lib/chartEntitlements';
import {
  clearChartLifecycleListenersForTest,
  subscribeChartLifecycleEvent,
  type ChartLifecycleEventPayload,
} from '../server/services/chartLifecycleEvents';

interface MockUserRow {
  id: string;
  email: string;
  full_name: string;
  tier: 'personal' | 'pro' | 'guru';
  credits_balance: number;
  currency_pref: 'USD';
  default_expert: string;
  default_output: string;
  default_language: string;
  is_admin: boolean;
  account_status: 'active';
  referral_code: string;
  referred_by: string | null;
  must_change_password: boolean;
  location_country: string | null;
  location_city: string | null;
  last_active_at: string | null;
  created_at: string;
}

interface MockProfileRow {
  id: string;
  user_id: string;
  name: string;
  short_name: string | null;
  is_default: boolean;
  is_starred: boolean;
  tags: string[];
  birth_date: string;
  birth_time: string;
  birth_city: string;
  birth_state: string | null;
  birth_country: string;
  latitude: number;
  longitude: number;
  timezone_offset: number;
  gender: string | null;
  relationship: string | null;
  birth_chart_pdf_url: string | null;
  chart_json: Record<string, unknown> | null;
  chart_text_context: string | null;
  chart_fingerprint: string | null;
  canonical_layer_a_json: Record<string, unknown> | null;
  is_activated: boolean;
  activated_at: string | null;
  created_at: string;
  updated_at: string;
  analytical_updated_at?: string | null;
}

function createMockDb() {
  const users = new Map<string, MockUserRow>();
  const profiles = new Map<string, MockProfileRow>();
  const prepJobs = new Map<string, { profile_id: string; status: string; updated_at: string }>();
  const deductCalls: Array<{ p_user_id: string; p_amount: number; p_tx_type: string; p_ref_id?: string }> = [];
  const grantCalls: Array<{ p_user_id: string; p_amount: number; p_tx_type: string; p_ref_id?: string }> = [];
  let forceCompileFailureForProfileId: string | null = null;
  let profileSeq = 100;

  const matchesFilters = (
    row: Record<string, unknown>,
    filters: Array<{ op: 'eq' | 'neq' | 'in' | 'ilike'; col: string; val: unknown }>
  ) =>
    filters.every((f) => {
      const actual = row[f.col];
      if (f.op === 'eq') return actual === f.val;
      if (f.op === 'neq') return actual !== f.val;
      if (f.op === 'in') return Array.isArray(f.val) && f.val.includes(actual);
      if (f.op === 'ilike') {
        const needle = String(f.val || '').replace(/%/g, '').toLowerCase();
        return String(actual || '').toLowerCase().includes(needle);
      }
      return true;
    });

  const makeQuery = (table: string) => {
    const filters: Array<{ op: 'eq' | 'neq' | 'in' | 'ilike'; col: string; val: unknown }> = [];
    let action: 'select' | 'insert' | 'update' | 'delete' = 'select';
    let payload: unknown = null;
    let isCountHead = false;
    let orderCol: string | null = null;
    let orderAsc = true;
    let limitCount: number | null = null;

    const getStore = () => {
      if (table === 'users') return users as unknown as Map<string, Record<string, unknown>>;
      if (table === 'profiles') return profiles as unknown as Map<string, Record<string, unknown>>;
      if (table === 'profile_preparation_jobs') {
        return prepJobs as unknown as Map<string, Record<string, unknown>>;
      }
      return new Map<string, Record<string, unknown>>();
    };

    const execute = async (): Promise<{ data: unknown; error: unknown; count?: number }> => {
      if (table === 'platform_settings') {
        return { data: null, error: null };
      }

      const store = getStore();

      if (action === 'select') {
        let rows = Array.from(store.values()).filter((r) => matchesFilters(r, filters));
        if (orderCol) {
          rows = rows.sort((a, b) => {
            const av = a[orderCol!];
            const bv = b[orderCol!];
            if (av === bv) return 0;
            const cmp = String(av ?? '') < String(bv ?? '') ? -1 : 1;
            return orderAsc ? cmp : -cmp;
          });
        }
        const total = rows.length;
        if (typeof limitCount === 'number') {
          rows = rows.slice(0, limitCount);
        }
        if (isCountHead) {
          return { data: null, error: null, count: total };
        }
        return { data: rows.map((r) => ({ ...r })), error: null, count: total };
      }

      if (action === 'insert') {
        const items = Array.isArray(payload) ? payload : [payload];
        const inserted: Record<string, unknown>[] = [];
        for (const raw of items) {
          const obj = { ...(raw as Record<string, unknown>) };
          if (!obj.id && table === 'profiles') {
            obj.id = `00000000-0000-4000-8000-${String(profileSeq++).padStart(12, '0')}`;
          }
          if (table === 'profiles') {
            const now = new Date().toISOString();
            obj.created_at = obj.created_at || now;
            obj.updated_at = obj.updated_at || now;
            obj.tags = Array.isArray(obj.tags) ? obj.tags : [];
            obj.is_default = Boolean(obj.is_default);
            obj.is_starred = Boolean(obj.is_starred);
            obj.is_activated = Boolean(obj.is_activated);
            if (forceCompileFailureForProfileId && obj.id === forceCompileFailureForProfileId) {
              return { data: null, error: { message: 'Simulated DB error' } };
            }
          }
          const key = String(obj.id || obj.profile_id || Math.random());
          store.set(key, obj);
          inserted.push({ ...obj });
        }
        return { data: Array.isArray(payload) ? inserted : inserted[0], error: null };
      }

      if (action === 'update') {
        const rows = Array.from(store.values()).filter((r) => matchesFilters(r, filters));
        const updated: Record<string, unknown>[] = [];
        for (const row of rows) {
          if (
            table === 'profiles' &&
            forceCompileFailureForProfileId &&
            row.id === forceCompileFailureForProfileId &&
            (payload as Record<string, unknown>).is_activated === true
          ) {
            return { data: null, error: { message: 'Simulated activation persist failure' } };
          }
          Object.assign(row, payload as Record<string, unknown>);
          updated.push({ ...row });
        }
        return { data: updated, error: null };
      }

      if (action === 'delete') {
        const rows = Array.from(store.entries()).filter(([, r]) => matchesFilters(r, filters));
        for (const [k] of rows) store.delete(k);
        return { data: rows.map(([, r]) => ({ ...r })), error: null };
      }

      return { data: null, error: null };
    };

    const builder: Record<string, unknown> = {
      select: (_cols?: string, opts?: { count?: string; head?: boolean }) => {
        if (opts?.head && opts?.count) isCountHead = true;
        return builder;
      },
      insert: (data: unknown) => {
        action = 'insert';
        payload = data;
        return builder;
      },
      update: (data: unknown) => {
        action = 'update';
        payload = data;
        return builder;
      },
      upsert: (data: unknown) => {
        action = 'insert';
        payload = data;
        return builder;
      },
      delete: () => {
        action = 'delete';
        return builder;
      },
      eq: (col: string, val: unknown) => {
        filters.push({ op: 'eq', col, val });
        return builder;
      },
      neq: (col: string, val: unknown) => {
        filters.push({ op: 'neq', col, val });
        return builder;
      },
      in: (col: string, val: unknown[]) => {
        filters.push({ op: 'in', col, val });
        return builder;
      },
      ilike: (col: string, val: string) => {
        filters.push({ op: 'ilike', col, val });
        return builder;
      },
      or: () => builder,
      order: (col: string, opts?: { ascending?: boolean }) => {
        orderCol = col;
        orderAsc = opts?.ascending !== false;
        return builder;
      },
      limit: (n: number) => {
        limitCount = n;
        return builder;
      },
      maybeSingle: async () => {
        const res = await execute();
        if (res.error) return res;
        const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
        return { data: arr[0] ?? null, error: null };
      },
      single: async () => {
        const res = await execute();
        if (res.error) return res;
        const arr = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
        if (arr.length === 0) {
          return { data: null, error: { code: 'PGRST116', message: '0 rows' } };
        }
        return { data: arr[0], error: null };
      },
      then: (
        onFulfilled?: (val: { data: unknown; error: unknown; count?: number }) => unknown,
        onRejected?: (err: unknown) => unknown
      ) => execute().then(onFulfilled, onRejected),
    };

    return builder;
  };

  const client = {
    auth: {
      getUser: async (token: string) => {
        const user = users.get(token);
        if (!user) {
          return { data: { user: null }, error: { message: 'Invalid token' } };
        }
        return {
          data: {
            user: {
              id: user.id,
              email: user.email,
              user_metadata: { full_name: user.full_name },
            },
          },
          error: null,
        };
      },
    },
    from: (table: string) => makeQuery(table),
    rpc: async (fnName: string, args: Record<string, unknown>) => {
      if (fnName === 'deduct_user_credits') {
        const userId = String(args.p_user_id);
        const amount = Number(args.p_amount);
        const user = users.get(userId);
        if (!user) return { data: { ok: false, error: 'USER_NOT_FOUND' }, error: null };
        if (user.credits_balance < amount) {
          return {
            data: {
              ok: false,
              error: 'INSUFFICIENT_CREDITS',
              balance: user.credits_balance,
            },
            error: null,
          };
        }
        user.credits_balance -= amount;
        deductCalls.push({
          p_user_id: userId,
          p_amount: amount,
          p_tx_type: String(args.p_tx_type || ''),
          p_ref_id: typeof args.p_ref_id === 'string' ? args.p_ref_id : undefined,
        });
        return {
          data: { ok: true, balance: user.credits_balance },
          error: null,
        };
      }
      if (fnName === 'grant_user_credits') {
        const userId = String(args.p_user_id);
        const amount = Number(args.p_amount);
        const user = users.get(userId);
        if (!user) return { data: { ok: false }, error: { message: 'USER_NOT_FOUND' } };
        user.credits_balance += amount;
        grantCalls.push({
          p_user_id: userId,
          p_amount: amount,
          p_tx_type: String(args.p_tx_type || ''),
          p_ref_id: typeof args.p_ref_id === 'string' ? args.p_ref_id : undefined,
        });
        return { data: { ok: true, balance: user.credits_balance }, error: null };
      }
      return { data: null, error: null };
    },
  } as unknown as SupabaseClient;

  return {
    client,
    users,
    profiles,
    prepJobs,
    deductCalls,
    grantCalls,
    setForceCompileFailure: (id: string | null) => {
      forceCompileFailureForProfileId = id;
    },
  };
}

function seedUser(
  db: ReturnType<typeof createMockDb>,
  overrides: Partial<MockUserRow> & { id: string; email: string }
): MockUserRow {
  const row: MockUserRow = {
    full_name: 'Test User',
    tier: 'personal',
    credits_balance: 10000, // $10.00
    currency_pref: 'USD',
    default_expert: 'vedic_astrologer',
    default_output: 'detailed',
    default_language: 'English',
    is_admin: false,
    account_status: 'active',
    referral_code: `REF-${overrides.id.slice(0, 6)}`,
    referred_by: null,
    must_change_password: false,
    location_country: 'India',
    location_city: 'Mumbai',
    last_active_at: null,
    created_at: new Date().toISOString(),
    ...overrides,
  };
  db.users.set(row.id, row);
  return row;
}

async function run() {
  const prevAstroKey = process.env.FREE_ASTROLOGY_API_KEY;
  process.env.FREE_ASTROLOGY_API_KEY = 'offline-test-dummy-key-never-sent';
  const db = createMockDb();
  setSupabaseAdminOverrideForTest(db.client);
  setBirthChartCompilerForTest(async (input) => {
    const chartJson = compileBirthChartLocalDeterministicFallback(input);
    return {
      location: {
        latitude: input.latitude ?? 19.076,
        longitude: input.longitude ?? 72.8777,
        timezoneOffset: input.timezoneOffset ?? 5.5,
        locationLabel: [input.birthCity, input.birthState, input.birthCountry]
          .filter(Boolean)
          .join(', '),
      },
      chartJson,
      chartTextContext: 'Offline deterministic chart context',
    };
  });
  clearChartLifecycleListenersForTest();

  const events: ChartLifecycleEventPayload[] = [];
  subscribeChartLifecycleEvent('*', (ev) => {
    events.push(ev);
  });

  const app = express();
  app.use(express.json());
  app.use('/api/profiles', profilesRouter);
  app.use('/api/intelligence', intelligenceRouter);
  app.use('/api/admin', adminRouter);

  const user = seedUser(db, {
    id: 'user-regular-1',
    email: 'regular@example.com',
    credits_balance: 12000, // $12.00
  });
  const poorUser = seedUser(db, {
    id: 'user-poor-1',
    email: 'poor@example.com',
    credits_balance: 1000, // $1.00
  });
  const adminUser = seedUser(db, {
    id: 'user-admin-1',
    email: 'admin@example.com',
    credits_balance: 2000,
    is_admin: true,
  });

  // ── 0. Defaults & Shared Model Assertions ──
  assert.equal(DEFAULT_MAX_PROFILES_PER_ACCOUNT, 20);
  assert.equal(DEFAULT_SAVED_CHART_LIMIT, 20);
  assert.equal(DEFAULT_CHART_ACTIVATION_CREDITS, 5000);
  assert.equal(CHART_ACTIVATION_BENEFITS.length, 6);
  for (const tier of DEFAULT_PRICING_CONFIG.membership_tiers) {
    assert.equal(tier.profileLimit, 20);
    assert.equal(tier.activationCostCredits, 5000);
  }
  const savedState = resolveChartEntitlementState({ is_activated: false, chart_json: null });
  assert.equal(savedState.commercialStatus, 'saved');
  assert.equal(savedState.preparationStatus, 'not_started');
  assert.equal(savedState.canEditBirthDetails, true);
  assert.equal(savedState.canAccessChartIntelligence, false);

  const activatedPreparing = resolveChartEntitlementState({
    is_activated: true,
    chart_json: null,
    preparation_status: 'preparing',
  });
  assert.equal(activatedPreparing.commercialStatus, 'activated');
  assert.equal(activatedPreparing.preparationStatus, 'preparing');
  assert.equal(activatedPreparing.canEditBirthDetails, false);
  assert.equal(activatedPreparing.canAccessChartIntelligence, true);

  // ── 1. Save 20 charts free; 21st blocked with 403 PROFILE_LIMIT_REACHED ──
  // Seed first 15 saved-but-unactivated charts in DB (so we test 20-chart limit cleanly
  // without tripping the 12/min production anti-spam rate limiter), then POST #16-#20.
  const createdIds: string[] = [];
  for (let i = 1; i <= 15; i++) {
    const id = `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
    const day = String((i % 28) + 1).padStart(2, '0');
    const now = new Date().toISOString();
    db.profiles.set(id, {
      id,
      user_id: user.id,
      name: `Chart ${i}`,
      short_name: null,
      is_default: i === 1,
      is_starred: false,
      tags: [],
      birth_date: `1990-05-${day}`,
      birth_time: '08:30:00',
      birth_city: 'Mumbai',
      birth_state: null,
      birth_country: 'India',
      latitude: 19.076 + i * 0.01,
      longitude: 72.8777 + i * 0.01,
      timezone_offset: 5.5,
      gender: null,
      relationship: null,
      birth_chart_pdf_url: null,
      chart_json: null,
      chart_text_context: null,
      chart_fingerprint: null,
      canonical_layer_a_json: null,
      is_activated: false,
      activated_at: null,
      created_at: now,
      updated_at: now,
    });
    createdIds.push(id);
  }
  for (let i = 16; i <= 20; i++) {
    const day = String((i % 28) + 1).padStart(2, '0');
    const res = await request(app)
      .post('/api/profiles')
      .set('Authorization', `Bearer ${user.id}`)
      .send({
        name: `Chart ${i}`,
        birth_date: `1990-05-${day}`,
        birth_time: '08:30',
        birth_city: 'Mumbai',
        birth_country: 'India',
        latitude: 19.076 + i * 0.01,
        longitude: 72.8777 + i * 0.01,
        timezone_offset: 5.5,
      });
    assert.equal(res.status, 201, `Expected 201 for chart #${i}, got ${res.status}: ${JSON.stringify(res.body)}`);
    assert.equal(res.body.profile.is_activated, false);
    assert.equal(res.body.requiresActivation, true);
    assert.equal(res.body.activationCost, 5000);
    createdIds.push(res.body.profile.id);
  }
  assert.equal(user.credits_balance, 12000, 'Saving 20 charts must cost $0.00');
  assert.equal(events.filter((e) => e.eventType === 'chart.saved').length, 5);

  const res21 = await request(app)
    .post('/api/profiles')
    .set('Authorization', `Bearer ${user.id}`)
    .send({
      name: 'Chart 21',
      birth_date: '1991-06-15',
      birth_time: '10:00',
      birth_city: 'Pune',
      birth_country: 'India',
      latitude: 18.5204,
      longitude: 73.8567,
      timezone_offset: 5.5,
    });
  assert.equal(res21.status, 403, '21st chart must be blocked for regular user');
  console.log('✓ Test 1: 20 saved charts free, 21st blocked');

  // ── 2. Viewing unactivated chart does NOT silently compile or activate ──
  const firstId = createdIds[0];
  const viewRes = await request(app)
    .get(`/api/profiles/${firstId}`)
    .set('Authorization', `Bearer ${user.id}`);
  assert.equal(viewRes.status, 200);
  assert.equal(viewRes.body.entitlementRequired, true);
  assert.equal(viewRes.body.profile.is_activated, false);
  assert.equal(viewRes.body.profile.chart_json, null);
  assert.equal(db.profiles.get(firstId)?.is_activated, false);
  console.log('✓ Test 2: Viewing unactivated chart returns entitlementRequired without silent compile');

  // ── 3. Chart Intelligence route returns 402 ENTITLEMENT_REQUIRED for unactivated chart ──
  const ciRes = await request(app)
    .get(`/api/intelligence/profiles/${firstId}/summary`)
    .set('Authorization', `Bearer ${user.id}`);
  assert.equal(ciRes.status, 402);
  assert.equal(ciRes.body.code, 'ENTITLEMENT_REQUIRED');
  assert.equal(ciRes.body.entitlementRequired, true);
  assert.equal(ciRes.body.activationCostCredits, 5000);
  assert.equal(ciRes.body.addFundsUrl, '/app/billing');
  console.log('✓ Test 3: Chart Intelligence returns 402 ENTITLEMENT_REQUIRED for unactivated chart');

  // ── 4. Concurrent activation requests charge ONCE ──
  const deductBefore = db.deductCalls.length;
  const [actA, actB] = await Promise.all([
    request(app)
      .post(`/api/profiles/${firstId}/activate`)
      .set('Authorization', `Bearer ${user.id}`),
    request(app)
      .post(`/api/profiles/${firstId}/activate`)
      .set('Authorization', `Bearer ${user.id}`),
  ]);
  assert.equal(actA.status, 200, `actA failed: ${JSON.stringify(actA.body)}`);
  assert.equal(actB.status, 200, `actB failed: ${JSON.stringify(actB.body)}`);
  assert.equal(db.deductCalls.length - deductBefore, 1, 'Concurrent activations must charge once');
  assert.equal(user.credits_balance, 7000, 'Balance should drop from $12.00 to $7.00 once');
  assert.equal(db.profiles.get(firstId)?.is_activated, true);
  console.log('✓ Test 4: Concurrent activation requests charge exactly once');

  // ── 5. Already-activated (grandfathered) chart stays permanently free ──
  const repeatRes = await request(app)
    .post(`/api/profiles/${firstId}/activate`)
    .set('Authorization', `Bearer ${user.id}`);
  assert.equal(repeatRes.status, 200);
  assert.equal(repeatRes.body.alreadyActivated, true);
  assert.equal(repeatRes.body.creditsCharged, 0);
  assert.equal(user.credits_balance, 7000, 'Already-activated chart must never be re-charged');
  console.log('✓ Test 5: Already-activated chart stays permanently free');

  // ── 6. Insufficient balance returns 402 INSUFFICIENT_CREDITS with Add Funds link ──
  const poorProfileRes = await request(app)
    .post('/api/profiles')
    .set('Authorization', `Bearer ${poorUser.id}`)
    .send({
      name: 'Poor User Chart',
      birth_date: '1995-03-10',
      birth_time: '11:20',
      birth_city: 'Delhi',
      birth_country: 'India',
      latitude: 28.6139,
      longitude: 77.209,
      timezone_offset: 5.5,
    });
  assert.equal(poorProfileRes.status, 201);
  const poorProfileId = poorProfileRes.body.profile.id;
  const poorActRes = await request(app)
    .post(`/api/profiles/${poorProfileId}/activate`)
    .set('Authorization', `Bearer ${poorUser.id}`);
  assert.equal(poorActRes.status, 402);
  assert.equal(poorActRes.body.code, 'INSUFFICIENT_CREDITS');
  assert.equal(poorActRes.body.addFundsUrl, '/app/billing');
  assert.equal(poorUser.credits_balance, 1000, 'Insufficient balance must not deduct');
  console.log('✓ Test 6: Insufficient balance returns 402 INSUFFICIENT_CREDITS with /app/billing');

  // ── 7. Failed activation persistence triggers automatic atomic refund ──
  const failTargetId = createdIds[1];
  const balanceBeforeFail = user.credits_balance;
  const grantsBeforeFail = db.grantCalls.length;
  db.setForceCompileFailure(failTargetId);
  const failActRes = await request(app)
    .post(`/api/profiles/${failTargetId}/activate`)
    .set('Authorization', `Bearer ${user.id}`);
  db.setForceCompileFailure(null);
  assert.equal(failActRes.status, 500);
  assert.equal(user.credits_balance, balanceBeforeFail, 'Failed activation must refund wallet balance');
  assert.equal(db.grantCalls.length, grantsBeforeFail + 1, 'Expected automatic grant_user_credits refund');
  assert.equal(db.grantCalls[db.grantCalls.length - 1].p_tx_type, 'refund');
  assert.equal(db.profiles.get(failTargetId)?.is_activated, false);
  console.log('✓ Test 7: Failed activation triggers automatic atomic refund');

  // ── 8. Post-activation substantive birth-detail edit locked for user; rename allowed ──
  const lockedEditRes = await request(app)
    .patch(`/api/profiles/${firstId}`)
    .set('Authorization', `Bearer ${user.id}`)
    .send({ birth_time: '23:59' });
  assert.equal(lockedEditRes.status, 403);
  assert.equal(lockedEditRes.body.code, 'BIRTH_DETAILS_LOCKED');
  assert.match(String(lockedEditRes.body.error || ''), /Contact support/i);

  const safeRenameRes = await request(app)
    .patch(`/api/profiles/${firstId}`)
    .set('Authorization', `Bearer ${user.id}`)
    .send({
      name: 'Renamed Chart 1',
      short_name: 'Me',
      is_default: true,
      birth_time: '08:30', // echoed unchanged value must NOT be blocked
    });
  assert.equal(safeRenameRes.status, 200, `Rename failed: ${JSON.stringify(safeRenameRes.body)}`);
  assert.equal(safeRenameRes.body.profile.name, 'Renamed Chart 1');
  assert.equal(safeRenameRes.body.profile.short_name, 'Me');
  assert.deepEqual(
    detectSubstantiveBirthDetailChanges(
      { birth_time: '08:30', latitude: 19.086 },
      { birth_time: '08:30:00', latitude: 19.086 }
    ),
    []
  );
  console.log('✓ Test 8: Substantive birth edit locked post-activation; rename/short_name/is_default allowed');

  // ── 9. Admin-only correction route preserves activation with zero charge ──
  const balanceBeforeAdminFix = user.credits_balance;
  const nonAdminFixRes = await request(app)
    .patch(`/api/admin/profiles/${firstId}/correct-birth-details`)
    .set('Authorization', `Bearer ${user.id}`)
    .send({ birth_time: '09:45', reason: 'Unauthorized attempt' });
  assert.equal(nonAdminFixRes.status, 403, 'Regular user must be blocked from admin correction route');

  const adminFixRes = await request(app)
    .patch(`/api/admin/profiles/${firstId}/correct-birth-details`)
    .set('Authorization', `Bearer ${adminUser.id}`)
    .send({ birth_time: '09:45', reason: 'Verified birth certificate correction' });
  assert.equal(adminFixRes.status, 200, `Admin correction failed: ${JSON.stringify(adminFixRes.body)}`);
  assert.equal(adminFixRes.body.corrected, true);
  assert.equal(adminFixRes.body.creditsCharged, 0);
  assert.equal(adminFixRes.body.profile.is_activated, true);
  assert.equal(adminFixRes.body.profile.birth_time, '09:45');
  assert.equal(adminFixRes.body.auditRecord.adminUserId, adminUser.id);
  assert.equal(adminFixRes.body.auditRecord.reason, 'Verified birth certificate correction');
  assert.equal(user.credits_balance, balanceBeforeAdminFix, 'Admin correction must not re-charge user');
  console.log('✓ Test 9: Admin correction route logs audit record, preserves activation, charges $0.00');

  // ── 10. Admin test profile activation exempt from real charges ──
  const adminCreateRes = await request(app)
    .post('/api/profiles')
    .set('Authorization', `Bearer ${adminUser.id}`)
    .send({
      name: 'Admin Test Chart',
      birth_date: '1988-01-20',
      birth_time: '14:15',
      birth_city: 'Bengaluru',
      birth_country: 'India',
      latitude: 12.9716,
      longitude: 77.5946,
      timezone_offset: 5.5,
    });
  assert.equal(adminCreateRes.status, 201);
  const adminProfileId = adminCreateRes.body.profile.id;
  const adminActRes = await request(app)
    .post(`/api/profiles/${adminProfileId}/activate`)
    .set('Authorization', `Bearer ${adminUser.id}`);
  assert.equal(adminActRes.status, 200);
  assert.equal(adminActRes.body.creditsCharged, 0);
  assert.equal(adminActRes.body.adminExempt, true);
  assert.equal(adminUser.credits_balance, 2000, 'Admin test activation must deduct 0 credits');
  console.log('✓ Test 10: Admin test profile activation exempt from real charges');

  // ── 11. Lifecycle events emitted cleanly ──
  const eventTypes = new Set(events.map((e) => e.eventType));
  assert.ok(eventTypes.has('chart.saved'), 'Expected chart.saved event');
  assert.ok(eventTypes.has('chart.activated'), 'Expected chart.activated event');
  assert.ok(
    eventTypes.has('chart.preparation.completed') || eventTypes.has('chart.preparation.failed'),
    'Expected preparation lifecycle event'
  );
  console.log('✓ Test 11: Lifecycle events emitted:', Array.from(eventTypes).join(', '));

  if (prevAstroKey === undefined) delete process.env.FREE_ASTROLOGY_API_KEY;
  else process.env.FREE_ASTROLOGY_API_KEY = prevAstroKey;
  setSupabaseAdminOverrideForTest(null);
  setBirthChartCompilerForTest(null);
  clearChartLifecycleListenersForTest();
  console.log('\nALL PHASE 05 OFFLINE VERIFICATION TESTS PASSED (11/11).');
}

run().catch((err) => {
  setSupabaseAdminOverrideForTest(null);
  setBirthChartCompilerForTest(null);
  console.error('\nPHASE 05 VERIFICATION FAILED:', err);
  process.exit(1);
});
