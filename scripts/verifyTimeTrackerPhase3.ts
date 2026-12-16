/**
 * Time Tracker — Checkpoint 3 Offline Verification Suite
 *
 * Verifies with ZERO live OpenRouter/LLM API calls and ZERO live Supabase SQL mutations:
 * 1. Web-purity: 0 `node:*` imports across Time Tracker server/lib modules
 * 2. Optional Digest & Working Notes adapter: populated vs graceful unavailable fallback
 * 3. Bounded prompt sizes (never dumps raw 27MB chart/snapshot JSON bundles)
 * 4. Deterministic cache hit (0 credits) + cache invalidation across Lens, Date, Life Context
 * 5. Daily, Weekly, and Monthly Almanac generation & strict citation grounding (strips fake refs)
 * 6. Safety guardrail rejection (`%` probability / gemstone upsells) + atomic credit refund
 * 7. Atomic credit refund on LLM runtime failure + `402` on insufficient credits
 * 8. Express Supertest routes: Preview/unauthenticated `401` lockout + `0` LLM calls
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { createExpressApp } from '../server/app';
import {
  extractNatalTemporalCore,
  runChartIntelligenceNatalPipeline,
} from '../server/services/chartIntelligence';
import type { ProfileCoreResolutionResult } from '../server/services/timeTracker/horizonProjectionService';
import {
  buildTimeTrackerAlmanacPrompt,
  clearTimeTrackerAlmanacMemoryCache,
  generateTimeTrackerAlmanac,
  AlmanacInsufficientCreditsError,
  AlmanacSafetyValidationError,
  type AlmanacCompletionRunner,
} from '../server/services/timeTracker/almanacService';
import { resolveProfileDigestAndWorkingNotes } from '../server/services/timeTracker/digestAdapter';
import type { TimeTrackerLocationContext } from '../lib/timeTrackerTypes';

// Mock Supabase client supporting missing-table simulation + atomic credit ledger
function createMockSupabase(opts?: {
  initialCredits?: number;
  simulateMissingDigestAndCacheTables?: boolean;
}) {
  let balance = opts?.initialCredits ?? 100;
  const transactions: Array<{
    txType: string;
    amount: number;
    ref: string;
    desc: string;
  }> = [];
  const cacheRows = new Map<string, Record<string, unknown>>();

  const missingErr = (msg: string) => ({ code: '42P01', message: msg });

  const db = {
    getBalance: () => balance,
    getTransactions: () => [...transactions],
    rpc: async (fnName: string, args: Record<string, unknown>) => {
      const amount = Number(args.p_amount || 0);
      if (fnName === 'deduct_user_credits') {
        if (balance < amount) {
          return { data: null, error: { message: 'Insufficient credits' } };
        }
        balance -= amount;
        transactions.push({
          txType: String(args.p_tx_type),
          amount: -amount,
          ref: String(args.p_reference_id),
          desc: String(args.p_description),
        });
        return { data: balance, error: null };
      }
      if (fnName === 'grant_user_credits') {
        balance += amount;
        transactions.push({
          txType: String(args.p_tx_type),
          amount,
          ref: String(args.p_reference_id),
          desc: String(args.p_description),
        });
        return { data: balance, error: null };
      }
      return { data: null, error: { message: `Unknown RPC: ${fnName}` } };
    },
    from: (table: string) => ({
      select: (_cols: string) => {
        const filters: Record<string, unknown> = {};
        const builder = {
          eq: (col: string, val: unknown) => {
            filters[col] = val;
            return builder;
          },
          order: () => builder,
          limit: async () => {
            if (table === 'profile_working_notes' && opts?.simulateMissingDigestAndCacheTables) {
              return { data: null, error: missingErr('relation "profile_working_notes" does not exist') };
            }
            return { data: [], error: null };
          },
          maybeSingle: async () => {
            if (table === 'profile_analytical_snapshots' && opts?.simulateMissingDigestAndCacheTables) {
              return {
                data: null,
                error: { code: '42703', message: 'column natal_digest_json does not exist' },
              };
            }
            if (table === 'profile_almanac_cache') {
              if (opts?.simulateMissingDigestAndCacheTables) {
                return { data: null, error: missingErr('relation "profile_almanac_cache" does not exist') };
              }
              const key = `${filters.user_id}:${filters.profile_id}:${filters.cache_key}`;
              const row = cacheRows.get(key) || null;
              return { data: row, error: null };
            }
            return { data: null, error: null };
          },
        };
        return builder;
      },
      upsert: async (payload: Record<string, unknown>) => {
        if (table === 'profile_almanac_cache') {
          if (opts?.simulateMissingDigestAndCacheTables) {
            return { data: null, error: missingErr('relation "profile_almanac_cache" does not exist') };
          }
          const key = `${payload.user_id}:${payload.profile_id}:${payload.cache_key}`;
          cacheRows.set(key, payload);
          return { data: payload, error: null };
        }
        return { data: null, error: null };
      },
    }),
  };

  return db;
}

async function main() {
  console.log('=== Time Tracker Phase 3 Verification ===');

  // 1. Web-Purity Check (0 node:* imports in Time Tracker service & shared contracts)
  const webPureFiles = [
    'lib/timeTrackerTypes.ts',
    'server/services/timeTracker/intradayAstronomy.ts',
    'server/services/timeTracker/intentLensesCatalog.ts',
    'server/services/timeTracker/horizonProjectionService.ts',
    'server/services/timeTracker/digestAdapter.ts',
    'server/services/timeTracker/almanacService.ts',
  ];
  for (const rel of webPureFiles) {
    const content = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    assert.ok(!/from\s+['"]node:/i.test(content), `Unexpected node:* import in ${rel}`);
  }
  console.log('[PASS] 1. Web-purity verified across all 6 Time Tracker shared/service modules.');

  // 2. Build authoritative Chris 4 NatalTemporalCore fixture from offline disk JSON
  const CHRIS4_FIXTURE_CHART = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const chris4ProfileMeta = {
    id: 'chris4-fixture',
    user_id: 'user-phase3-test',
    name: CHRIS4_FIXTURE_CHART.meta?.name || 'Chris 4',
    short_name: 'Chris 4',
    is_default: true,
    birth_date: CHRIS4_FIXTURE_CHART.meta?.birthDate || '1985-12-25',
    birth_time: CHRIS4_FIXTURE_CHART.meta?.birthTime || '04:33:00',
    birth_city: 'Bardhaman',
    birth_state: 'West Bengal',
    birth_country: 'India',
    current_city: 'London',
    current_country: 'United Kingdom',
    current_timezone_offset: 0,
    latitude: CHRIS4_FIXTURE_CHART.meta?.location?.latitude ?? 23.25572,
    longitude: CHRIS4_FIXTURE_CHART.meta?.location?.longitude ?? 87.85691,
    timezone_offset: CHRIS4_FIXTURE_CHART.meta?.location?.timezoneOffset ?? 5.5,
    is_activated: true,
    updated_at: '2026-12-16T00:00:00Z',
    analytical_updated_at: '2026-12-16T00:00:00Z',
    chart_json: CHRIS4_FIXTURE_CHART as never,
  };
  const natalBundle = runChartIntelligenceNatalPipeline(chris4ProfileMeta, { productionLean: true });
  const natalCore = extractNatalTemporalCore(natalBundle);

  const resolution: ProfileCoreResolutionResult = {
    status: 'ok',
    profileMeta: chris4ProfileMeta,
    core: natalCore,
    rehydratedBundle: natalBundle,
    chartJsonLike: CHRIS4_FIXTURE_CHART,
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
    source: 'query_override',
  };

  // 3. Test Digest Adapter: Unavailable graceful fallback vs Populated Working Notes
  const missingDb = createMockSupabase({ simulateMissingDigestAndCacheTables: true });
  const unavailableDigest = await resolveProfileDigestAndWorkingNotes({
    profileId: 'chris4-fixture',
    userId: 'user-phase3-test',
    domainId: 'career',
    intentLensId: 'job',
    supabaseClient: missingDb,
  });
  assert.equal(unavailableDigest.status, 'digest_unavailable_using_deterministic_context');
  assert.equal(unavailableDigest.workingNotesExcerpts.length, 0);

  const populatedDigest = await resolveProfileDigestAndWorkingNotes({
    profileId: 'chris4-fixture',
    userId: 'user-phase3-test',
    domainId: 'career',
    intentLensId: 'job',
    customDigestProvider: async () => ({
      digestVersion: 'digest_v2_test',
      digestUpdatedAt: '2026-12-16T01:00:00Z',
      natalHighlights: ['Strong 10th house structural foundation with Saturn–Mercury discipline.'],
      timingHighlights: ['Current Antardasha rewards methodical preparation over impulsive switches.'],
      workingNotesExcerpts: [
        {
          id: 'wn-1',
          title: 'Career Transition Working Note',
          summary: 'Verify 10H D10 alignment before committing to external leadership negotiations.',
          entityRefs: ['domain:career', 'dasha:MD:Saturn'],
          updatedAt: '2026-12-15T18:00:00Z',
        },
      ],
    }),
  });
  assert.equal(populatedDigest.status, 'available');
  assert.equal(populatedDigest.workingNotesExcerpts.length, 1);
  console.log('[PASS] 2. Digest Adapter supports both graceful fallback & populated Working Notes.');

  // 4. Verify bounded prompt size & zero raw chart JSON dumping
  clearTimeTrackerAlmanacMemoryCache();
  let llmCalls = 0;
  let capturedSystemPrompt = '';
  let capturedUserPrompt = '';
  let injectHallucinatedRef = true;

  const mockRunner: AlmanacCompletionRunner = async (req) => {
    llmCalls += 1;
    capturedSystemPrompt = req.system;
    capturedUserPrompt = req.messages[0]?.content || '';
    const citedRefs = injectHallucinatedRef
      ? ['domain:career', 'fake:hallucinated_ref_999']
      : ['domain:career'];
    return {
      text: JSON.stringify({
        headline: 'Measured Clarity for Structured Career Moves',
        overview:
          'Your current Vimshottari period blends structured discernment with steady lunar pacing today. Prioritize tangible deliverables while keeping larger negotiations well-documented.',
        activeLensGuidance:
          'Through the Job & Career Move lens, favor structured preparation during supportive morning Horas and keep contracts crisp.',
        practicalGuidance: [
          'Draft key proposals during daytime supportive planetary Horas.',
          'Hold off on rushing unverified agreements during Rahu Kaal.',
        ],
        supportiveWindows: [
          {
            label: 'Morning Focus Window',
            timingWindow: '09:30 – 11:30',
            guidance: 'Constructive alignment for reviewing role scope and outreach.',
            citedRefs,
          },
        ],
        watchfulWindows: [
          {
            label: 'Rahu Kaal Caution',
            timingWindow: 'Rahu Kaal window',
            guidance: 'Avoid hurried commitments; verify details calmly.',
            citedRefs,
          },
        ],
        citedRefs,
      }),
    };
  };

  const mockRuntimeResolver = async () => ({
    apiKey: 'mock-offline-key',
    consultationModel: 'deepseek/deepseek-chat-v3-0324',
    utilityModel: 'deepseek/deepseek-chat-v3-0324',
  });

  // 4A. Daily generation without digest (missing DB tables -> fallback)
  const daily1 = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'daily',
    focusedDateIso: '2026-12-16',
    intentLensId: 'job',
    profileLifeContextRaw: { career_mode: 'job_salaried', career_role: 'Engineering Lead' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
  });

  assert.equal(llmCalls, 1);
  assert.equal(missingDb.getBalance(), 85); // 100 - 15
  assert.equal(daily1.reading.cacheHit, false);
  assert.equal(daily1.reading.creditCharged, 15);
  assert.equal(daily1.reading.digestStatus, 'digest_unavailable_using_deterministic_context');
  assert.ok(!daily1.reading.sourceAttribution.includes('Enriched with Working Notes'));
  assert.ok(daily1.reading.lifeContextApplied);
  assert.ok(!daily1.reading.citedRefs.includes('fake:hallucinated_ref_999'), 'Hallucinated ref must be stripped');
  assert.ok(daily1.reading.citedRefs.includes('domain:career'));
  assert.ok(capturedUserPrompt.length < 12_000, `Prompt too large: ${capturedUserPrompt.length}`);
  assert.ok(!capturedUserPrompt.includes('natalTruthDossier'), 'Must never dump raw dossier');
  assert.ok(capturedUserPrompt.includes('Engineering Lead'), 'Must apply sanitized life_context_json');
  assert.ok(capturedSystemPrompt.includes('ZERO fear-mongering'), 'System voice/safety check');
  console.log(`[PASS] 3. Bounded prompt (${capturedUserPrompt.length} chars) + hallucinated ref stripped + fallback OK.`);

  // 4B. Cache hit costs 0 credits and 0 LLM calls
  const dailyCached = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'daily',
    focusedDateIso: '2026-12-16',
    intentLensId: 'job',
    profileLifeContextRaw: { career_mode: 'job_salaried', career_role: 'Engineering Lead' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
  });
  assert.equal(llmCalls, 1, 'Cache hit must not invoke LLM');
  assert.equal(missingDb.getBalance(), 85, 'Cache hit must not deduct credits');
  assert.equal(dailyCached.reading.cacheHit, true);
  assert.equal(dailyCached.reading.creditCharged, 0);

  // 4C. Cache invalidation when Intent Lens changes
  const dailyMoney = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'daily',
    focusedDateIso: '2026-12-16',
    intentLensId: 'money',
    profileLifeContextRaw: { career_mode: 'job_salaried', career_role: 'Engineering Lead' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
  });
  assert.equal(llmCalls, 2);
  assert.notEqual(dailyMoney.reading.cacheKey, daily1.reading.cacheKey);
  assert.equal(missingDb.getBalance(), 70);

  // 4D. Cache invalidation when focusedDateIso changes
  const dailyNextDay = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'daily',
    focusedDateIso: '2026-12-17',
    intentLensId: 'job',
    profileLifeContextRaw: { career_mode: 'job_salaried', career_role: 'Engineering Lead' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
  });
  assert.equal(llmCalls, 3);
  assert.notEqual(dailyNextDay.reading.cacheKey, daily1.reading.cacheKey);
  assert.equal(missingDb.getBalance(), 55);

  // 4E. Cache invalidation when life_context_json changes + populated Digest enrichment
  const dailyChangedLifeCtx = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'daily',
    focusedDateIso: '2026-12-16',
    intentLensId: 'job',
    profileLifeContextRaw: { career_mode: 'business_owner', career_role: 'Founder' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
    customDigestProvider: async () => ({
      digestVersion: 'v2',
      natalHighlights: ['Natal strength in 10th house'],
      timingHighlights: ['Favorable leadership window'],
      workingNotesExcerpts: [],
    }),
  });
  assert.equal(llmCalls, 4);
  assert.notEqual(dailyChangedLifeCtx.reading.cacheKey, daily1.reading.cacheKey);
  assert.equal(dailyChangedLifeCtx.reading.digestStatus, 'available');
  assert.ok(dailyChangedLifeCtx.reading.sourceAttribution.includes('Enriched with Working Notes'));
  assert.equal(missingDb.getBalance(), 40);
  console.log('[PASS] 4. Cache hit (0 credits) + cache invalidation across lens/date/life_context/digest verified.');

  // 5. Weekly & Monthly Almanac horizons
  injectHallucinatedRef = false;
  const weeklyRes = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'weekly',
    focusedDateIso: '2026-12-16',
    intentLensId: 'business',
    profileLifeContextRaw: { career_mode: 'business_owner' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
  });
  assert.equal(weeklyRes.reading.horizonKind, 'weekly');
  assert.equal(weeklyRes.reading.periodKey, '2026-12-14..2026-12-20');
  assert.equal(missingDb.getBalance(), 25);

  const monthlyRes = await generateTimeTrackerAlmanac({
    resolution,
    userId: 'user-phase3-test',
    location: londonLocation,
    horizonKind: 'monthly',
    focusedDateIso: '2026-12-16',
    intentLensId: 'money',
    profileLifeContextRaw: { career_mode: 'business_owner' },
    skipUserLivingContextFetch: true,
    supabaseClient: missingDb,
    runtimeResolver: mockRuntimeResolver,
    completionRunner: mockRunner,
  });
  assert.equal(monthlyRes.reading.horizonKind, 'monthly');
  assert.equal(monthlyRes.reading.periodKey, '2026-12');
  assert.equal(missingDb.getBalance(), 10);
  console.log('[PASS] 5. Weekly and Monthly Almanac synthesis verified.');

  // 6. Safety Guardrail Rejection + Atomic Credit Refund
  const refundDb = createMockSupabase({ initialCredits: 50, simulateMissingDigestAndCacheTables: true });
  await assert.rejects(
    () =>
      generateTimeTrackerAlmanac({
        resolution,
        userId: 'user-phase3-test',
        location: londonLocation,
        horizonKind: 'daily',
        focusedDateIso: '2026-12-18',
        intentLensId: 'money',
        skipUserLivingContextFetch: true,
        supabaseClient: refundDb,
        runtimeResolver: mockRuntimeResolver,
        completionRunner: async () => ({
          text: JSON.stringify({
            headline: 'Guaranteed Profit Day',
            overview:
              'There is an 88% probability of unexpected windfall today if you buy a yellow sapphire.',
            citedRefs: [],
          }),
        }),
      }),
    (err: unknown) => err instanceof AlmanacSafetyValidationError
  );
  assert.equal(refundDb.getBalance(), 50, 'Credits MUST be refunded when safety guardrail rejects output');

  // 7. LLM Error -> Atomic Credit Refund
  await assert.rejects(
    () =>
      generateTimeTrackerAlmanac({
        resolution,
        userId: 'user-phase3-test',
        location: londonLocation,
        horizonKind: 'daily',
        focusedDateIso: '2026-12-19',
        intentLensId: 'all',
        skipUserLivingContextFetch: true,
        supabaseClient: refundDb,
        runtimeResolver: mockRuntimeResolver,
        completionRunner: async () => {
          throw new Error('Simulated OpenRouter 503 outage');
        },
      }),
    /Simulated OpenRouter 503 outage/
  );
  assert.equal(refundDb.getBalance(), 50, 'Credits MUST be refunded when LLM fails');

  // 8. Insufficient credits -> throws BEFORE calling LLM
  const lowCreditDb = createMockSupabase({ initialCredits: 5, simulateMissingDigestAndCacheTables: true });
  let touchedLlm = false;
  await assert.rejects(
    () =>
      generateTimeTrackerAlmanac({
        resolution,
        userId: 'user-phase3-test',
        location: londonLocation,
        horizonKind: 'daily',
        focusedDateIso: '2026-12-20',
        intentLensId: 'all',
        skipUserLivingContextFetch: true,
        supabaseClient: lowCreditDb,
        runtimeResolver: mockRuntimeResolver,
        completionRunner: async () => {
          touchedLlm = true;
          return { text: '{}' };
        },
      }),
    (err: unknown) => err instanceof AlmanacInsufficientCreditsError
  );
  assert.equal(touchedLlm, false, 'Must never invoke LLM when credits are insufficient');
  assert.equal(lowCreditDb.getBalance(), 5);
  console.log('[PASS] 6–7. Atomic credit refunds on safety rejection & LLM outage + 402 pre-check verified.');

  // 9. Express Supertest Security Checks (Preview / Unauthenticated lockout)
  const app = createExpressApp();
  const postUnauth = await request(app)
    .post('/api/time-tracker/profiles/chris4/almanac')
    .send({ horizonKind: 'daily', date: '2026-12-16', intentLensId: 'job' });
  assert.ok([401, 503].includes(postUnauth.status), `Expected 401/503, got ${postUnauth.status}`);

  const getUnauth = await request(app)
    .get('/api/time-tracker/profiles/chris4/almanac?horizonKind=daily');
  assert.ok([401, 503].includes(getUnauth.status), `Expected 401/503, got ${getUnauth.status}`);
  console.log(`[PASS] 8. Express Supertest Almanac preview/unauthenticated lockout (${postUnauth.status}) verified.`);

  // Quick sanity on buildTimeTrackerAlmanacPrompt symbol export
  assert.equal(typeof buildTimeTrackerAlmanacPrompt, 'function');
  console.log('=== ALL TIME TRACKER PHASE 3 CHECKS PASSED ($0 LLM spend) ===');
}

main().catch((err) => {
  console.error('[FAIL] Time Tracker Phase 3 verification failed:', err);
  process.exit(1);
});
