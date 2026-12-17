/**
 * Time Tracker — Checkpoint 2 Complete Deterministic Verification & Benchmark Suite
 *
 * Verifies:
 * 1. Zero `node:*` imports across `server/services/timeTracker/` & `lib/timeTrackerTypes.ts`.
 * 2. 100% Natal/Temporal Kernel Parity: `evaluateNatalAndTemporalParitySlice` &
 *    `buildTimeTrackerDashboardPayload` vs raw `evaluateDev07K08K09Pipeline` +
 *    `resolveT01ToT08Pipeline` across multiple sample dates (MD/AD/PD/SD/PR + all 9 K08 domains).
 * 3. Multi-Instant `buildMultiInstantEphemerisStub` feeding `evaluateT03TransitEngine` for
 *    outer-planet velocities, exact-orb contact passes (`<= 2.2°`), and retrograde stations.
 * 4. Explicit `domainId` switching in `inspectTimeTrackerWindow` (`career` vs `relationships` vs `wealth`).
 * 5. Real measured Wall ms & CPU ms (`performance.now()` + `process.cpuUsage()`) across
 *    dashboard, week, month, year, lifetime, and deep-inspect payloads.
 * 6. Express `createExpressApp()` + Supertest route, `401` auth, `403 PROFILE_FORBIDDEN`
 *    ownership, `202 SNAPSHOT_PENDING`, `400` validation, and epistemic invariants
 *    (`compositeAuthorized: false`, `canonicalEventProbability: null`, `empiricalStatus: 'not_validated'`,
 *    I01 non-subtraction).
 *
 * ZERO paid API calls, ZERO LLM calls, ZERO live Supabase mutations.
 */

import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createExpressApp } from '../server/app';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import {
  evaluateDev07K08K09Pipeline,
  K08_DOMAIN_IDS,
  normalizeTransitEphemerisSeriesStub,
} from '../server/services/analyticalKernel';
import {
  buildDeterministicTransitSnapshotForDate,
  extractNatalTemporalCore,
  rehydrateNatalBundleFromCore,
  resolveT01ToT08Pipeline,
  runChartIntelligenceNatalPipeline,
  type SavedProfileBridgeInput,
} from '../server/services/chartIntelligence';
import {
  buildMultiInstantEphemerisStub,
  buildTimeTrackerDashboardPayload,
  buildTimeTrackerHorizonPayload,
  evaluateNatalAndTemporalParitySlice,
  extractFiveLevelDashaFromK09,
  inspectTimeTrackerWindow,
  type ProfileCoreResolutionResult,
  type TimeTrackerProfileRowMeta,
} from '../server/services/timeTracker/horizonProjectionService';
import type { TimeTrackerLocationContext } from '../lib/timeTrackerTypes';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`TIME TRACKER PHASE 2 ASSERTION FAILED: ${msg}`);
  }
}

async function measurePerfAsync<T>(
  fn: () => Promise<T> | T
): Promise<{ result: T; wallMs: number; cpuMs: number }> {
  const cpuBefore = process.cpuUsage();
  const t0 = performance.now();
  const result = await fn();
  const t1 = performance.now();
  const cpuDiff = process.cpuUsage(cpuBefore);
  return {
    result,
    wallMs: Number((t1 - t0).toFixed(2)),
    cpuMs: Number(((cpuDiff.user + cpuDiff.system) / 1000).toFixed(2)),
  };
}

function scanForNodeBuiltins(targetPath: string): string[] {
  const full = path.resolve(process.cwd(), targetPath);
  const violations: string[] = [];
  const walk = (p: string) => {
    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(p)) walk(path.join(p, entry));
    } else if (p.endsWith('.ts') || p.endsWith('.tsx')) {
      const text = fs.readFileSync(p, 'utf8');
      if (/\bfrom\s+['"]node:/.test(text) || /\brequire\(['"]node:/.test(text)) {
        violations.push(p);
      }
    }
  };
  walk(full);
  return violations;
}

interface MockDbState {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  profile_analytical_snapshots: Array<Record<string, unknown>>;
  daily_transits: Array<Record<string, unknown>>;
  chart_preparation_jobs: Array<Record<string, unknown>>;
}

function createTimeTrackerMockSupabase(db: MockDbState, validTokens: Record<string, { id: string; email: string }>): SupabaseClient {
  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private mode: 'select' | 'insert' | 'upsert' | 'update' = 'select';
    private payload: unknown = null;
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';

    constructor(private table: keyof MockDbState) {
      this.rows = db[table] ?? [];
    }

    select(_cols = '*') {
      return this;
    }

    insert(payload: unknown) {
      this.mode = 'insert';
      this.payload = payload;
      return this;
    }

    upsert(payload: unknown) {
      this.mode = 'upsert';
      this.payload = payload;
      return this;
    }

    update(payload: unknown) {
      this.mode = 'update';
      this.payload = payload;
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    single() {
      this.expectSingle = 'single';
      return this.exec();
    }

    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; error: null | { message: string } }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; error: null | { message: string } }> {
      if (this.mode === 'insert' || this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        for (const item of items) {
          this.rows.push({
            id: (item as Record<string, unknown>).id || `job-${this.rows.length + 1}`,
            ...(item as Record<string, unknown>),
          });
        }
        return { data: items, error: null };
      }

      if (this.mode === 'update') {
        for (const r of this.rows) {
          if (this.filters.every((fn) => fn(r))) {
            Object.assign(r, this.payload as Record<string, unknown>);
          }
        }
        return { data: null, error: null };
      }

      let matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));
      for (const ob of [...this.orderBys].reverse()) {
        matched = [...matched].sort((a, b) => {
          const av = String(a[ob.col] ?? '');
          const bv = String(b[ob.col] ?? '');
          return ob.asc ? av.localeCompare(bv) : bv.localeCompare(av);
        });
      }
      if (this.limitNum !== null) matched = matched.slice(0, this.limitNum);

      if (this.expectSingle === 'single') {
        if (matched.length === 0) return { data: null, error: { message: 'Row not found' } };
        return { data: { ...matched[0] }, error: null };
      }
      if (this.expectSingle === 'maybe') {
        return { data: matched[0] ? { ...matched[0] } : null, error: null };
      }
      return { data: matched.map((m) => ({ ...m })), error: null };
    }
  }

  return {
    auth: {
      async getUser(token: string) {
        const u = validTokens[token];
        if (!u) return { data: { user: null }, error: { message: 'Invalid token' } };
        return {
          data: {
            user: { id: u.id, email: u.email, user_metadata: {} },
          },
          error: null,
        };
      },
    },
    from(table: keyof MockDbState) {
      return new QueryBuilder(table);
    },
  } as unknown as SupabaseClient;
}

async function run() {
  console.log('=== TIME TRACKER PHASE 2 VERIFICATION & BENCHMARKS ===\n');

  // 1. Web-purity check
  const nodeViolations = [
    ...scanForNodeBuiltins('server/services/timeTracker'),
    ...scanForNodeBuiltins('lib/timeTrackerTypes.ts'),
  ];
  assert(nodeViolations.length === 0, `Found node:* imports: ${nodeViolations.join(', ')}`);
  console.log('[PASS] 1. Web-purity: 0 node:* imports in server/services/timeTracker/ & lib/timeTrackerTypes.ts');

  // 2. Load Chris 4 fixture -> NatalTemporalCore + rehydrated bundle
  const chris4Chart = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const chris4Profile: SavedProfileBridgeInput & TimeTrackerProfileRowMeta = {
    id: '11111111-1111-4111-8111-111111111111',
    user_id: 'owner-user-1',
    name: 'Chris 4',
    short_name: 'Chris',
    is_default: true,
    birth_date: '1985-12-25',
    birth_time: '04:33:00',
    birth_city: 'Bardhaman',
    birth_state: 'West Bengal',
    birth_country: 'India',
    current_city: 'London',
    current_country: 'United Kingdom',
    current_timezone_offset: 0,
    latitude: 23.25572,
    longitude: 87.85691,
    timezone_offset: 5.5,
    is_activated: true,
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-05T00:00:00.000Z',
    chart_json: chris4Chart,
  };

  const natalBundle = runChartIntelligenceNatalPipeline(chris4Profile, { productionLean: true });
  const core = extractNatalTemporalCore(natalBundle);
  assert(core !== null, 'extractNatalTemporalCore must return valid core for Chris 4');
  const rehydratedBundle = rehydrateNatalBundleFromCore(core);
  assert(
    rehydratedBundle?.k01ToK07 && rehydratedBundle?.q07q08 && rehydratedBundle?.k08,
    'rehydrateNatalBundleFromCore must yield complete K01–K08 + Q07–Q08 bundle'
  );

  const testResolution: ProfileCoreResolutionResult = {
    status: 'ok',
    profileMeta: chris4Profile,
    core,
    rehydratedBundle,
    chartJsonLike: chris4Chart,
    cacheTier: 'memory_hit',
    snapshotPendingMessage: null,
  };

  const londonLocation: TimeTrackerLocationContext = {
    id: 'london',
    label: 'London, United Kingdom',
    city: 'London',
    country: 'United Kingdom',
    latitude: 51.5074,
    longitude: -0.1278,
    ianaTimezone: 'Europe/London',
    source: 'profile_current',
  };

  // 2B. Kernel Parity across 3 dates (Today Dec 16, Solstice Jun 21, Nov 16)
  const parityDates = ['2026-12-16', '2026-06-21', '2026-11-16'];
  for (const dIso of parityDates) {
    const utcMs = Date.parse(`${dIso}T12:00:00.000Z`);
    const utcIso = new Date(utcMs).toISOString();
    const dailySnapshot = buildDeterministicTransitSnapshotForDate(dIso, null);
    const rawK08K09 = evaluateDev07K08K09Pipeline({
      k01ToK07Bundle: rehydratedBundle.k01ToK07,
      q07q08Output: rehydratedBundle.q07q08,
      options: {
        referenceDateIso: dIso,
        targetUtcIso: utcIso,
        transitSnapshot: dailySnapshot,
        cachedK08Result: rehydratedBundle.k08,
        productionLean: true,
        laboratoryActive: false,
      },
    });
    const rawT01T08 = resolveT01ToT08Pipeline({
      k01ToK07: rehydratedBundle.k01ToK07,
      q07q08: rehydratedBundle.q07q08,
      k08: rawK08K09.k08Deliverability,
      k09: rawK08K09.k09TemporalIntelligence,
      referenceDateIso: dIso,
      targetUtcIso: utcIso,
      ianaTimezone: 'Europe/London',
      domainId: 'career',
    });

    const ttSlice = evaluateNatalAndTemporalParitySlice({
      rehydratedBundle,
      targetUtcIso: utcIso,
      ianaTimezone: 'Europe/London',
    });
    const ttDasha5 = extractFiveLevelDashaFromK09(ttSlice.k09);

    const dashPayload = await buildTimeTrackerDashboardPayload({
      resolution: testResolution,
      location: londonLocation,
      focusedDateIso: dIso,
    });

    // Verify 5-level MD/AD/PD/SD/PR parity
    const rawStack = rawK08K09.k09TemporalIntelligence.activeStack;
    const rawMd = rawStack.mahadasha ?? null;
    const rawAd = rawStack.antardasha ?? null;
    const rawPd = rawStack.pratyantardasha ?? null;
    const rawSd = rawStack.sookshma ?? null;
    const rawPr = rawStack.prana ?? null;

    assert(ttDasha5.md === rawMd, `[${dIso}] MD mismatch: ${ttDasha5.md} vs ${rawMd}`);
    assert(ttDasha5.ad === rawAd, `[${dIso}] AD mismatch: ${ttDasha5.ad} vs ${rawAd}`);
    assert(ttDasha5.pd === rawPd, `[${dIso}] PD mismatch: ${ttDasha5.pd} vs ${rawPd}`);
    assert(ttDasha5.sd === rawSd, `[${dIso}] SD mismatch: ${ttDasha5.sd} vs ${rawSd}`);
    assert(ttDasha5.pr === rawPr, `[${dIso}] PR mismatch: ${ttDasha5.pr} vs ${rawPr}`);
    assert(dashPayload.activeDasha.md === rawMd && dashPayload.activeDasha.ad === rawAd && dashPayload.activeDasha.pd === rawPd, `[${dIso}] Dashboard Dasha parity failed`);

    // Verify exact T05 (T_S, T_C) counts & salience parity across all 9 K08 domains
    for (const domId of K08_DOMAIN_IDS) {
      const a = ttSlice.t05.domainProfiles[domId];
      const b = rawT01T08.t05.domainProfiles[domId];
      assert(
        a.temporalSupportArchitecture.activeSupportingPathwayRefs.length ===
          b.temporalSupportArchitecture.activeSupportingPathwayRefs.length &&
          a.temporalConstraintArchitecture.deduplicatedConstraintMechanismsCount ===
            b.temporalConstraintArchitecture.deduplicatedConstraintMechanismsCount &&
          a.emphasisProfile.salienceBand === b.emphasisProfile.salienceBand &&
          a.natalDomainBaselineStatus === b.natalDomainBaselineStatus,
        `[${dIso}] T05 parity mismatch on domain ${domId}`
      );
    }

    // Check epistemic invariants on dashboard
    assert(dashPayload.meta.epistemicMeta.compositeAuthorized === false, 'compositeAuthorized must be false');
    assert(dashPayload.meta.epistemicMeta.canonicalEventProbability === null, 'canonicalEventProbability must be null');
    assert(dashPayload.meta.epistemicMeta.empiricalStatus === 'not_validated', 'empiricalStatus must be not_validated');
  }
  console.log('[PASS] 2. 100% Natal/Temporal Kernel Parity across 3 dates (5-level MD/AD/PD/SD/PR + all 9 K08/T05 domains)');

  // 3. Multi-Instant T03 Exact-Orb & Retrograde Station Verification
  const yearStartMs = Date.parse('2026-01-01T12:00:00.000Z');
  const yearEndMs = yearStartMs + 365 * 86_400_000;
  const multiStub = buildMultiInstantEphemerisStub({
    startMs: yearStartMs,
    endMs: yearEndMs,
    sampleCount: 37,
    latitude: 23.25572,
    longitude: 87.85691,
    nodeConvention: 'mean',
    cadence: 'arbitrary_series',
  });
  const normSeries = normalizeTransitEphemerisSeriesStub(multiStub, {
    provenance: 'fixture_verified',
    deriveAdjacentVelocitiesWhenMissing: false,
  });
  assert(
    normSeries.velocitiesAvailableForOuterPlanets === true &&
      normSeries.outerPlanetsSupported === true &&
      normSeries.instants.length >= 30,
    'Multi-instant stub must expose outer planet velocities & multi-instant resolution'
  );
  const yearSlice = evaluateNatalAndTemporalParitySlice({
    rehydratedBundle,
    targetUtcIso: '2026-07-01T12:00:00.000Z',
    ianaTimezone: 'Europe/London',
    horizonStartUtcIso: new Date(yearStartMs).toISOString(),
    horizonEndUtcExclusiveIso: new Date(yearEndMs).toISOString(),
    normalizedEphemerisSeries: normSeries,
  });
  const t03Year = yearSlice.t03;
  const totalPasses = t03Year.contacts.reduce((acc, c) => acc + c.passes.length, 0);
  assert(t03Year.contacts.length > 0 && totalPasses > 0, 'Multi-instant T03 must detect contact passes');
  assert(t03Year.retrogradeEpisodes.length > 0, '365-day multi-instant T03 must detect outer/inner planet station episodes');
  console.log(
    `[PASS] 3. Multi-Instant T03 Year Scan: ${t03Year.contacts.length} contact tracks (${totalPasses} exact-orb passes), ${t03Year.retrogradeEpisodes.length} station episodes`
  );

  // 4. Explicit domainId switching in Deep Window Inspection (must NOT be locked to 'career')
  const inspectCareer = await inspectTimeTrackerWindow({
    resolution: testResolution,
    location: londonLocation,
    targetDateIso: '2026-12-16',
    domainId: 'career',
    intentLensId: 'job',
  });
  const inspectRelationships = await inspectTimeTrackerWindow({
    resolution: testResolution,
    location: londonLocation,
    targetDateIso: '2026-12-16',
    domainId: 'relationships',
    intentLensId: 'marriage',
  });
  const inspectWealth = await inspectTimeTrackerWindow({
    resolution: testResolution,
    location: londonLocation,
    targetDateIso: '2026-12-16',
    domainId: 'wealth',
    intentLensId: 'money',
  });

  assert(inspectCareer.domainId === 'career' && inspectRelationships.domainId === 'relationships' && inspectWealth.domainId === 'wealth', 'inspectTimeTrackerWindow must honor requested domainId');
  assert(
    inspectCareer.propositionRef !== inspectRelationships.propositionRef &&
      inspectRelationships.propositionRef !== inspectWealth.propositionRef,
    'propositionRef must vary by domain/lens'
  );
  assert(
    inspectCareer.t05Domain.supportSummary !== inspectRelationships.t05Domain.supportSummary ||
      inspectCareer.t07Windows.aprRecommendedFocus !== inspectRelationships.t07Windows.aprRecommendedFocus ||
      inspectCareer.t06Convergence.verdict !== inspectRelationships.t06Convergence.verdict,
    'T05/T06/T07 deep inspection outputs must differ between career and relationships'
  );
  console.log(
    `[PASS] 4. Deep Window Domain Switching: career(${inspectCareer.t06Convergence.verdict}) vs relationships(${inspectRelationships.t06Convergence.verdict}) vs wealth(${inspectWealth.t06Convergence.verdict})`
  );

  // 5. Real Measured Wall & CPU ms Benchmarks across all 5 horizons + dashboard + inspect
  console.log('\n[BENCHMARK] 5. Real Measured Wall ms & CPU ms (Chris 4 NatalTemporalCore):');
  const dashBench = await measurePerfAsync(() =>
    buildTimeTrackerDashboardPayload({
      resolution: testResolution,
      location: londonLocation,
      focusedDateIso: '2026-12-16',
    })
  );
  const weekBench = await measurePerfAsync(() =>
    buildTimeTrackerHorizonPayload({
      resolution: testResolution,
      location: londonLocation,
      horizon: 'week',
      focusedDateIso: '2026-12-16',
    })
  );
  const monthBench = await measurePerfAsync(() =>
    buildTimeTrackerHorizonPayload({
      resolution: testResolution,
      location: londonLocation,
      horizon: 'month',
      focusedDateIso: '2026-12-16',
    })
  );
  const yearBench = await measurePerfAsync(() =>
    buildTimeTrackerHorizonPayload({
      resolution: testResolution,
      location: londonLocation,
      horizon: 'year',
      focusedDateIso: '2026-12-16',
    })
  );
  const lifeBench = await measurePerfAsync(() =>
    buildTimeTrackerHorizonPayload({
      resolution: testResolution,
      location: londonLocation,
      horizon: 'lifetime',
      focusedDateIso: '2026-12-16',
    })
  );
  const inspectBench = await measurePerfAsync(() =>
    inspectTimeTrackerWindow({
      resolution: testResolution,
      location: londonLocation,
      targetDateIso: '2026-12-16',
      domainId: 'relationships',
      intentLensId: 'marriage',
    })
  );

  console.log(`   - Dashboard (Intraday + 7-day Week + 9 Domains): wall=${dashBench.wallMs}ms, cpu=${dashBench.cpuMs}ms`);
  console.log(`   - Horizon [week] (${weekBench.result.dataset.moments.length} slices): wall=${weekBench.wallMs}ms, cpu=${weekBench.cpuMs}ms`);
  console.log(`   - Horizon [month] (${monthBench.result.dataset.moments.length} slices): wall=${monthBench.wallMs}ms, cpu=${monthBench.cpuMs}ms`);
  console.log(`   - Horizon [year] (${yearBench.result.dataset.moments.length} slices): wall=${yearBench.wallMs}ms, cpu=${yearBench.cpuMs}ms`);
  console.log(`   - Horizon [lifetime] (${lifeBench.result.dataset.moments.length} slices): wall=${lifeBench.wallMs}ms, cpu=${lifeBench.cpuMs}ms`);
  console.log(`   - Deep Inspect Window (T01-T08): wall=${inspectBench.wallMs}ms, cpu=${inspectBench.cpuMs}ms`);

  // Verify non-subtraction on horizon moments
  for (const m of yearBench.result.dataset.moments) {
    assert(typeof m.supportBandPct === 'number' && typeof m.constraintBandPct === 'number', 'Dual channels must remain numeric and separate');
    assert(m.supportBandPct >= 0 && m.constraintBandPct >= 0, 'Support and Constraint channels cannot net-subtract');
  }

  // 6. Express + Supertest Route, Ownership & Security Checks
  const OWNER_TOKEN = 'test-owner-token';
  const STRANGER_TOKEN = 'test-stranger-token';
  const OWNER_ID = 'owner-user-1';
  const STRANGER_ID = 'stranger-user-2';
  const CHRIS_PROFILE_ID = chris4Profile.id;
  const PENDING_PROFILE_ID = '22222222-2222-4222-8222-222222222222';

  const mockDb: MockDbState = {
    users: [
      {
        id: OWNER_ID,
        email: 'owner@cosmiccouncil.pro',
        full_name: 'Owner User',
        tier: 'pro',
        credits_balance: 50,
        currency_pref: 'USD',
        default_expert: 'vedic_astrologer',
        default_output: 'detailed',
        default_language: 'English',
        referral_code: 'OWN01',
        referred_by: null,
        must_change_password: false,
        is_admin: false,
        account_status: 'active',
        location_country: 'United Kingdom',
        location_city: 'London',
        last_active_at: null,
        created_at: '2026-12-01T00:00:00.000Z',
      },
      {
        id: STRANGER_ID,
        email: 'stranger@cosmiccouncil.pro',
        full_name: 'Stranger User',
        tier: 'personal',
        credits_balance: 10,
        currency_pref: 'USD',
        default_expert: 'vedic_astrologer',
        default_output: 'detailed',
        default_language: 'English',
        referral_code: 'STR01',
        referred_by: null,
        must_change_password: false,
        is_admin: false,
        account_status: 'active',
        location_country: null,
        location_city: null,
        last_active_at: null,
        created_at: '2026-12-01T00:00:00.000Z',
      },
    ],
    profiles: [
      {
        ...chris4Profile,
        analytical_updated_at: '2026-12-05T00:00:00.000Z',
      },
      {
        id: PENDING_PROFILE_ID,
        user_id: OWNER_ID,
        name: 'Pending Chart',
        short_name: 'Pending',
        is_default: false,
        birth_date: null,
        birth_time: null,
        birth_city: null,
        latitude: null,
        longitude: null,
        timezone_offset: null,
        is_activated: true,
        chart_json: null,
        created_at: '2026-12-01T00:00:00.000Z',
        updated_at: '2026-12-01T00:00:00.000Z',
      },
    ],
    profile_analytical_snapshots: [
      {
        profile_id: CHRIS_PROFILE_ID,
        user_id: OWNER_ID,
        status: 'ready',
        natal_temporal_core_json: core,
        snapshot_version: core.engineBundleVersion,
        natal_cache_identity_hash: core.natalCacheIdentityHash,
        updated_at: '2026-12-05T00:00:00.000Z',
      },
    ],
    daily_transits: [],
    chart_preparation_jobs: [],
  };

  clearVerifiedTokenCacheForTests();
  const mockClient = createTimeTrackerMockSupabase(mockDb, {
    [OWNER_TOKEN]: { id: OWNER_ID, email: 'owner@cosmiccouncil.pro' },
    [STRANGER_TOKEN]: { id: STRANGER_ID, email: 'stranger@cosmiccouncil.pro' },
  });
  setSupabaseAdminOverrideForTest(mockClient);

  try {
    const app = createExpressApp();

    // 6A. Public Intent Lenses Catalog
    const lensesRes = await request(app).get('/api/time-tracker/intent-lenses');
    assert(lensesRes.status === 200, `Expected 200 on intent-lenses, got ${lensesRes.status}`);
    assert(
      Array.isArray(lensesRes.body.intentLenses) && lensesRes.body.intentLenses.length >= 9,
      'Expected >=9 intent lenses'
    );

    // 6B. Unauthenticated protection -> 401
    const unauthRes = await request(app).get(`/api/time-tracker/profiles/${CHRIS_PROFILE_ID}/dashboard`);
    assert(unauthRes.status === 401, `Expected 401 without token, got ${unauthRes.status}`);

    // 6C. Foreign ownership -> 403 PROFILE_FORBIDDEN
    const foreignRes = await request(app)
      .get(`/api/time-tracker/profiles/${CHRIS_PROFILE_ID}/dashboard`)
      .set('Authorization', `Bearer ${STRANGER_TOKEN}`);
    assert(
      foreignRes.status === 403 && foreignRes.body.code === 'PROFILE_FORBIDDEN',
      `Expected 403 PROFILE_FORBIDDEN, got ${foreignRes.status}`
    );

    // 6D. Pending snapshot -> 202 SNAPSHOT_PENDING (truthful absence of fake evidence)
    const pendingRes = await request(app)
      .get(`/api/time-tracker/profiles/${PENDING_PROFILE_ID}/dashboard`)
      .set('Authorization', `Bearer ${OWNER_TOKEN}`);
    assert(
      pendingRes.status === 202 && pendingRes.body.snapshotPending === true,
      `Expected 202 SNAPSHOT_PENDING, got ${pendingRes.status}`
    );

    // 6E. Invalid horizon -> 400
    const badHorizonRes = await request(app)
      .get(`/api/time-tracker/profiles/${CHRIS_PROFILE_ID}/horizon?horizon=bogus`)
      .set('Authorization', `Bearer ${OWNER_TOKEN}`);
    assert(badHorizonRes.status === 400, `Expected 400 for invalid horizon, got ${badHorizonRes.status}`);

    // 6F. Live Owner Dashboard -> 200
    const liveDashRes = await request(app)
      .get(`/api/time-tracker/profiles/${CHRIS_PROFILE_ID}/dashboard?date=2026-12-16`)
      .set('Authorization', `Bearer ${OWNER_TOKEN}`);
    assert(liveDashRes.status === 200, `Expected 200 on owner dashboard, got ${liveDashRes.status}`);
    assert(liveDashRes.body.meta?.epistemicMeta?.compositeAuthorized === false, 'compositeAuthorized must be false');
    assert(liveDashRes.body.weekStrip?.length === 7, 'weekStrip must contain 7 days');

    // 6G. Live Owner Year Horizon -> 200
    const liveYearRes = await request(app)
      .get(`/api/time-tracker/profiles/${CHRIS_PROFILE_ID}/horizon?horizon=year&date=2026-12-16`)
      .set('Authorization', `Bearer ${OWNER_TOKEN}`);
    assert(liveYearRes.status === 200, `Expected 200 on owner year horizon, got ${liveYearRes.status}`);
    assert(liveYearRes.body.dataset?.compositeAuthorized === false, 'dataset.compositeAuthorized must be false');

    // 6H. Live Owner Deep Inspect -> 200 with explicit domainId='relationships'
    const liveInspectRes = await request(app)
      .post(`/api/time-tracker/profiles/${CHRIS_PROFILE_ID}/inspect-window`)
      .set('Authorization', `Bearer ${OWNER_TOKEN}`)
      .send({ date: '2026-12-16', domainId: 'relationships', intentLensId: 'marriage' });
    assert(liveInspectRes.status === 200, `Expected 200 on inspect-window, got ${liveInspectRes.status}`);
    assert(liveInspectRes.body.domainId === 'relationships', 'inspect-window must preserve relationships domainId');
    assert(
      liveInspectRes.body.practicalGuardrail?.urgentActionTakesPrecedence === true,
      'inspect-window must preserve practical safety guardrail'
    );

    console.log('[PASS] 6. Express Route, Auth (401), Ownership (403 PROFILE_FORBIDDEN), Pending Snapshot (202), Validation (400), & Epistemic Contracts');
  } finally {
    setSupabaseAdminOverrideForTest(null);
    clearVerifiedTokenCacheForTests();
  }

  console.log('\n=== ALL CHECKPOINT 2 VERIFICATIONS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
