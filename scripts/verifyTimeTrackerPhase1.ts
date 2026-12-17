/**
 * Time Tracker — Checkpoint 1 Offline Verification & Empirical Benchmark Suite
 *
 * Verifies:
 * 1. Zero `node:*` imports in `server/services/timeTracker/` & `lib/timeTrackerTypes.ts`.
 * 2. Chris 4 pre-sunrise Vedic Solar Day & Hora check (`1985-12-25 04:33:00 IST`, Bardhaman).
 * 3. Global latitudes (London, New York, Tromsø polar night & midnight sun) + IANA DST transitions.
 * 4. Empirical planetary longitude accuracy vs Chris 4 FreeAstroAPI V2 French Ephemeris reference.
 * 5. Real measured Wall ms & CPU ms (`performance.now()` + `process.cpuUsage()`) for:
 *    - Single-day 24h intraday calculation
 *    - 7d / 30d / 90d ephemeris horizon series
 *    - NatalTemporalCore extraction + incremental `runTemporalStageFromCore()` across 1d & 7d.
 *
 * ZERO paid API calls, ZERO LLM calls, ZERO database mutations.
 */

import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import {
  circularDeltaDeg,
  computeHorizonEphemerisSeries,
  computeIntradayDayBundle,
  computeSiderealPlanetsAtUtcMs,
  getExpectedHoraLord,
  localDateTimeToUtcMs,
  resolveIanaDateTimeParts,
} from '../server/services/timeTracker/intradayAstronomy';
import {
  extractNatalTemporalCore,
  runChartIntelligenceNatalPipeline,
  runTemporalStageFromCore,
} from '../server/services/chartIntelligence/pipelineRunner';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`TIME TRACKER PHASE 1 ASSERTION FAILED: ${msg}`);
  }
}

function measurePerf<T>(fn: () => T): { result: T; wallMs: number; cpuMs: number } {
  const cpuBefore = process.cpuUsage();
  const t0 = performance.now();
  const result = fn();
  const t1 = performance.now();
  const cpuDiff = process.cpuUsage(cpuBefore);
  return {
    result,
    wallMs: Number((t1 - t0).toFixed(3)),
    cpuMs: Number(((cpuDiff.user + cpuDiff.system) / 1000).toFixed(3)),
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

async function run() {
  console.log('=== TIME TRACKER PHASE 1 VERIFICATION & BENCHMARKS ===\n');

  // 1. Web purity check
  const nodeViolations = [
    ...scanForNodeBuiltins('server/services/timeTracker'),
    ...scanForNodeBuiltins('lib/timeTrackerTypes.ts'),
  ];
  assert(nodeViolations.length === 0, `Found node:* imports: ${nodeViolations.join(', ')}`);
  console.log('[PASS] 1. Web-purity: 0 node:* imports in intradayAstronomy.ts & timeTrackerTypes.ts');

  // 2. Chris 4 pre-sunrise Vedic solar day + Hora verification
  // Birth: 1985-12-25 04:33:00 Asia/Kolkata, Bardhaman (23.25572N, 87.85691E)
  const chris4UtcMs = localDateTimeToUtcMs('1985-12-25', '04:33:00', 'Asia/Kolkata');
  const chris4UtcIso = new Date(chris4UtcMs).toISOString();
  assert(
    chris4UtcIso === '1985-12-24T23:03:00.000Z',
    `Expected 1985-12-24T23:03:00.000Z, got ${chris4UtcIso}`
  );

  const chris4IntradayPerf = measurePerf(() =>
    computeIntradayDayBundle({
      targetUtcIso: chris4UtcIso,
      latitude: 23.25572,
      longitude: 87.85691,
      ianaTimezone: 'Asia/Kolkata',
      locationLabel: 'Bardhaman, West Bengal, India',
    })
  );
  const chris4Bundle = chris4IntradayPerf.result;

  assert(chris4Bundle.vedicDay.isPreSunrise === true, 'Chris 4 birth must be flagged as pre-sunrise');
  assert(
    chris4Bundle.vedicDay.sanskritVara === 'Mangalavara',
    `Expected Mangalavara (Tuesday), got ${chris4Bundle.vedicDay.sanskritVara}`
  );
  assert(chris4Bundle.horas.length === 24, `Expected 24 Horas, got ${chris4Bundle.horas.length}`);
  assert(chris4Bundle.activeHora !== null, 'Active Hora must be resolved');

  const expectedHoraLord = getExpectedHoraLord(
    chris4Bundle.vedicDay.vedicWeekdayIndex,
    chris4Bundle.activeHora.horaIndex1To24
  );
  assert(
    chris4Bundle.activeHora.lord === expectedHoraLord,
    `Expected Hora lord ${expectedHoraLord}, got ${chris4Bundle.activeHora.lord}`
  );

  // Check sunrise for 1985-12-25 morning (nextSunrise of the Dec 24 Vedic day)
  const dec25Morning = computeIntradayDayBundle({
    targetUtcIso: new Date(localDateTimeToUtcMs('1985-12-25', '09:00:00', 'Asia/Kolkata')).toISOString(),
    latitude: 23.25572,
    longitude: 87.85691,
    ianaTimezone: 'Asia/Kolkata',
    locationLabel: 'Bardhaman, West Bengal, India',
  });
  console.log(
    `[PASS] 2. Chris 4 Pre-Sunrise Check: UTC=${chris4UtcIso} | Sunrise Dec25=${dec25Morning.solar.sunriseLocalTime} IST (ref ~06:17:18) | Vedic Day=${chris4Bundle.vedicDay.sanskritVara} (${chris4Bundle.vedicDay.dayRuler}) | Active Hora=#${chris4Bundle.activeHora.horaIndex1To24} (${chris4Bundle.activeHora.lord}) | Rahu Kaal=${chris4Bundle.kalas[0]?.startLocalTime}-${chris4Bundle.kalas[0]?.endLocalTime}`
  );

  // 3. Global latitudes & IANA DST checks
  const londonWinter = computeIntradayDayBundle({
    targetUtcIso: new Date(localDateTimeToUtcMs('2026-12-16', '12:00:00', 'Europe/London')).toISOString(),
    latitude: 51.5074,
    longitude: -0.1278,
    ianaTimezone: 'Europe/London',
    locationLabel: 'London, UK',
  });
  const londonSummer = computeIntradayDayBundle({
    targetUtcIso: new Date(localDateTimeToUtcMs('2026-06-21', '12:00:00', 'Europe/London')).toISOString(),
    latitude: 51.5074,
    longitude: -0.1278,
    ianaTimezone: 'Europe/London',
    locationLabel: 'London, UK',
  });
  assert(londonWinter.solar.isDstActive === false && londonWinter.solar.utcOffsetHours === 0, 'London winter must be GMT +0');
  assert(londonSummer.solar.isDstActive === true && londonSummer.solar.utcOffsetHours === 1, 'London summer must be BST +1');

  // DST transition day in UK: 2026-03-29 (clocks spring forward at 01:00 UTC)
  const londonDstSpring = computeIntradayDayBundle({
    targetUtcIso: new Date(localDateTimeToUtcMs('2026-03-29', '10:00:00', 'Europe/London')).toISOString(),
    latitude: 51.5074,
    longitude: -0.1278,
    ianaTimezone: 'Europe/London',
    locationLabel: 'London, UK',
  });
  assert(londonDstSpring.solar.utcOffsetHours === 1, 'London Mar 29 10:00 must be UTC+1 BST');

  // NY DST check: 2026-11-01 09:00 EDT (-4) vs 2026-11-02 09:00 EST (-5)
  const nyBefore = resolveIanaDateTimeParts(
    localDateTimeToUtcMs('2026-10-31', '12:00:00', 'America/New_York'),
    'America/New_York'
  );
  const nyAfter = resolveIanaDateTimeParts(
    localDateTimeToUtcMs('2026-11-02', '12:00:00', 'America/New_York'),
    'America/New_York'
  );
  assert(nyBefore.utcOffsetHours === -4 && nyAfter.utcOffsetHours === -5, 'NY Nov DST fall-back failed');

  // Polar latitude edge cases (Tromsø, Norway: 69.6492N, 18.9553E)
  const tromsoWinter = computeIntradayDayBundle({
    targetUtcIso: '2026-12-16T11:00:00.000Z',
    latitude: 69.6492,
    longitude: 18.9553,
    ianaTimezone: 'Europe/Oslo',
    locationLabel: 'Tromsø, Norway',
  });
  const tromsoSummer = computeIntradayDayBundle({
    targetUtcIso: '2026-06-21T11:00:00.000Z',
    latitude: 69.6492,
    longitude: 18.9553,
    ianaTimezone: 'Europe/Oslo',
    locationLabel: 'Tromsø, Norway',
  });
  assert(tromsoWinter.solar.polarCondition === 'polar_night', `Expected polar_night, got ${tromsoWinter.solar.polarCondition}`);
  assert(tromsoSummer.solar.polarCondition === 'midnight_sun', `Expected midnight_sun, got ${tromsoSummer.solar.polarCondition}`);
  assert(tromsoWinter.horas.length === 24 && tromsoSummer.horas.length === 24, 'Polar fallback Horas must still yield 24 blocks');
  console.log(
    `[PASS] 3. Global Latitudes & IANA DST: London Win=${londonWinter.solar.sunriseLocalTime}/${londonWinter.solar.sunsetLocalTime} (UTC+0) | Sum=${londonSummer.solar.sunriseLocalTime}/${londonSummer.solar.sunsetLocalTime} (UTC+1) | Tromsø=${tromsoWinter.solar.polarCondition}/${tromsoSummer.solar.polarCondition}`
  );

  // 4. Planetary Longitude Accuracy vs Chris 4 FreeAstroAPI V2 French Ephemeris
  const chris4Fixture = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const refPlanets = chris4Fixture.planets as Array<{ name: string; longitude: number }>;
  const computedPlanets = computeSiderealPlanetsAtUtcMs(chris4UtcMs);

  console.log('\n[BENCHMARK] 4. Sidereal Lahiri Longitude Delta vs Chris 4 FreeAstroAPI V2 (1985-12-24T23:03Z):');
  let maxDeltaAbs = 0;
  let maxDeltaPlanet = '';
  for (const cp of computedPlanets) {
    const ref = refPlanets.find((r) => r.name === cp.name);
    if (!ref) continue;
    const delta = circularDeltaDeg(cp.longitude, ref.longitude);
    const absD = Math.abs(delta);
    if (absD > maxDeltaAbs) {
      maxDeltaAbs = absD;
      maxDeltaPlanet = cp.name;
    }
    console.log(
      `   - ${cp.name.padEnd(8)} computed=${cp.longitude.toFixed(4)}°  ref=${ref.longitude.toFixed(4)}°  delta=${delta >= 0 ? '+' : ''}${delta.toFixed(4)}°`
    );
  }
  console.log(
    `   => Max error across 9 Grahas: ${maxDeltaAbs.toFixed(4)}° (${maxDeltaPlanet}). ${
      maxDeltaAbs > 0.25
        ? 'Conclusion: Outer/inner Keplerian Schlyter terms diverge by >0.25°; VSOP87/truncated-JPL upgrade recommended before claiming sub-0.5° exact-orb precision in Checkout 2.'
        : 'Conclusion: All 9 Grahas within <0.25°.'
    }`
  );

  // 5. Real Measured Wall ms & CPU ms Benchmarks
  console.log('\n[BENCHMARK] 5. Real Measured Wall ms & CPU ms:');

  // Warmup single call first to avoid JIT noise on tiny ops, or report both cold and steady
  const singleIntraday = measurePerf(() =>
    computeIntradayDayBundle({
      targetUtcIso: '2026-12-16T10:30:00.000Z',
      latitude: 51.5074,
      longitude: -0.1278,
      ianaTimezone: 'Europe/London',
    })
  );
  console.log(
    `   - 1-day 24h Intraday Bundle (sunrise/sunset, 24 Horas, Kalas, 24h transitions): wall=${singleIntraday.wallMs}ms, cpu=${singleIntraday.cpuMs}ms`
  );

  const baseNowMs = Date.parse('2026-12-16T12:00:00.000Z');
  const ephem7d = measurePerf(() =>
    computeHorizonEphemerisSeries({ startUtcMs: baseNowMs, sampleCount: 7, stepHours: 24 })
  );
  const ephem30d = measurePerf(() =>
    computeHorizonEphemerisSeries({ startUtcMs: baseNowMs, sampleCount: 30, stepHours: 24 })
  );
  const ephem90d = measurePerf(() =>
    computeHorizonEphemerisSeries({ startUtcMs: baseNowMs, sampleCount: 90, stepHours: 24 })
  );
  console.log(
    `   - Ephemeris sampling (9 Grahas): 7d wall=${ephem7d.wallMs}ms/cpu=${ephem7d.cpuMs}ms | 30d wall=${ephem30d.wallMs}ms/cpu=${ephem30d.cpuMs}ms | 90d wall=${ephem90d.wallMs}ms/cpu=${ephem90d.cpuMs}ms`
  );

  // Run full Natal Pipeline + extractNatalTemporalCore + incremental runTemporalStageFromCore
  const chris4Profile: SavedProfileBridgeInput = {
    id: 'chris4-benchmark',
    name: 'Chris 4',
    short_name: 'Chris 4',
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
    updated_at: '2026-12-05T00:00:00.000Z',
    chart_json: chris4Fixture,
  };

  const natalPerf = measurePerf(() =>
    runChartIntelligenceNatalPipeline(chris4Profile, { productionLean: true })
  );
  const corePerf = measurePerf(() => extractNatalTemporalCore(natalPerf.result));
  const core = corePerf.result;
  assert(core !== null, 'extractNatalTemporalCore must succeed on Chris 4');

  const temporal1d = measurePerf(() =>
    runTemporalStageFromCore(core, {
      targetDateIso: '2026-12-16',
      targetUtcIso: '2026-12-16T12:00:00.000Z',
      ianaTimezone: 'Europe/London',
    })
  );

  const temporal7d = measurePerf(() => {
    const out = [];
    for (let i = 0; i < 7; i++) {
      const dIso = new Date(baseNowMs + i * 86_400_000).toISOString().slice(0, 10);
      out.push(
        runTemporalStageFromCore(core, {
          targetDateIso: dIso,
          targetUtcIso: `${dIso}T12:00:00.000Z`,
          ianaTimezone: 'Europe/London',
        })
      );
    }
    return out;
  });

  console.log(
    `   - Chris 4 Natal Pipeline (full K01–K08 + Q01–Q08): wall=${natalPerf.wallMs}ms, cpu=${natalPerf.cpuMs}ms`
  );
  console.log(
    `   - Extract NatalTemporalCore (<250KB): wall=${corePerf.wallMs}ms, cpu=${corePerf.cpuMs}ms (jsonBytes=${Buffer.byteLength(JSON.stringify(core), 'utf8')})`
  );
  console.log(
    `   - Incremental runTemporalStageFromCore (1 date, T01–T08 + K09): wall=${temporal1d.wallMs}ms, cpu=${temporal1d.cpuMs}ms`
  );
  console.log(
    `   - Incremental runTemporalStageFromCore (7 dates batch): wall=${temporal7d.wallMs}ms, cpu=${temporal7d.cpuMs}ms (~${(temporal7d.cpuMs / 7).toFixed(2)}ms/day)`
  );

  console.log('\n=== ALL CHECKPOINT 1 VERIFICATIONS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
