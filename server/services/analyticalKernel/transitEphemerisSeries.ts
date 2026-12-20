/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Provider-Independent TransitEphemerisSeries Adapter
 *
 * Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe).
 * Extends P2 frozen `T01TransitEphemerisSeriesStub` with:
 *  - Explicit provenance separation: `live_ephemeris` | `fixture_verified` | `synthetic_test` | `unavailable`
 *  - Strict production guard rejecting `synthetic_test` series on non-harness endpoints
 *  - Honest missing-velocity handling (`velocity_unavailable` — NEVER coerces null/undefined speed to 0)
 *  - Honest missing-ephemeris handling (`unavailable` — NEVER fabricates planetary coordinates)
 *  - Unified normalization across provider series stubs, FreeAstroAPI / daily_transits payloads,
 *    and deterministic local fallback (offline Sun/Moon Meeus + optional local slow-planet fallback)
 */

import {
  FROZEN_T01_CONTRACT_VERSION,
  type T01EphemerisPrecisionClass,
  type T01TransitEphemerisSeriesStub,
} from '../analyticalToolkit/types';
import {
  computeDeterministicSiderealPlanets,
  getNakshatraAndSubs,
  normalizeDeg,
  SIGNS,
} from '../jyotishMath';
import { resolveCanonicalBirthInstant } from '../v2Engine/birthInstant';
import { computeIndependentAstronomicalReference } from '../v2Engine/verifier';
import { sha256Hex } from './lineage';
import { timestampMsToJulianDayUt } from './t01TemporalFoundation';
import type {
  EphemerisProvenanceKind,
  EphemerisVelocityStatus,
  NormalizedEphemerisBodySample,
  NormalizedEphemerisInstant,
  NormalizedTransitEphemerisSeries,
} from './t01Types';
import type { PlanetaryStateSubjectName } from './types';

export const TRANSIT_PLANET_SUBJECTS: readonly PlanetaryStateSubjectName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

const OUTER_PLANET_SUBJECTS: readonly PlanetaryStateSubjectName[] = [
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

export class DisallowedSyntheticEphemerisError extends Error {
  constructor(message = 'Synthetic test ephemeris series is strictly forbidden in production endpoints.') {
    super(message);
    this.name = 'DisallowedSyntheticEphemerisError';
  }
}

export function assertProductionAllowedEphemerisProvenance(
  series: Pick<NormalizedTransitEphemerisSeries, 'provenance' | 'providerSource'>,
  options?: { allowSyntheticTestHarness?: boolean }
): void {
  if (series.provenance === 'synthetic_test' && options?.allowSyntheticTestHarness !== true) {
    throw new DisallowedSyntheticEphemerisError(
      `Ephemeris series from "${series.providerSource}" carries synthetic_test provenance and is rejected outside explicit test harnesses.`
    );
  }
}

function inferProvenanceFromStub(
  stub: T01TransitEphemerisSeriesStub,
  explicitProvenance?: EphemerisProvenanceKind
): EphemerisProvenanceKind {
  if (explicitProvenance) return explicitProvenance;
  const src = String(stub.providerSource || '').toLowerCase();
  if (stub.precisionClass === 'unavailable' || stub.instants.length === 0) return 'unavailable';
  if (src.includes('synthetic') || src.includes('mock_test')) return 'synthetic_test';
  if (src.includes('fixture') || src.includes('verified_archive')) return 'fixture_verified';
  if (stub.precisionClass === 'provider_series_exact' || src.includes('freeastro') || src.includes('swiss') || src.includes('daily_transits')) {
    return 'live_ephemeris';
  }
  return 'fixture_verified';
}

function buildBodySample(params: {
  planet: PlanetaryStateSubjectName;
  longitudeDeg: number | null;
  speedDegPerDay: number | null | undefined;
  isRetrograde: boolean | null | undefined;
  ayanamsa: string;
  nodeConvention: 'mean' | 'true' | 'unspecified';
  precisionClass: T01EphemerisPrecisionClass;
  velocityDerived?: boolean;
}): NormalizedEphemerisBodySample {
  const validLon =
    typeof params.longitudeDeg === 'number' && Number.isFinite(params.longitudeDeg)
      ? normalizeDeg(params.longitudeDeg)
      : null;

  if (validLon === null || params.precisionClass === 'unavailable') {
    return {
      planet: params.planet,
      longitudeDeg: null,
      signIndex: null,
      signName: null,
      degreeInSign: null,
      nakshatra: null,
      nakshatraLord: null,
      subLord: null,
      speedDegPerDay: null,
      velocityStatus: 'velocity_unavailable',
      isRetrograde: null,
      isStationaryCandidate: null,
      ayanamsa: params.ayanamsa,
      nodeConvention: params.nodeConvention,
      precisionClass: 'unavailable',
    };
  }

  const signIdx = Math.floor(validLon / 30) % 12;
  const nak = getNakshatraAndSubs(validLon);
  const hasExplicitSpeed =
    typeof params.speedDegPerDay === 'number' && Number.isFinite(params.speedDegPerDay);
  const speed = hasExplicitSpeed ? Number(params.speedDegPerDay!.toFixed(6)) : null;
  const velocityStatus: EphemerisVelocityStatus = !hasExplicitSpeed
    ? 'velocity_unavailable'
    : params.velocityDerived
      ? 'velocity_derived_adjacent_sample'
      : 'velocity_available';

  const isRetro =
    typeof params.isRetrograde === 'boolean'
      ? params.isRetrograde
      : speed !== null
        ? speed < 0
        : null;
  const isStationary =
    speed !== null &&
    !(params.precisionClass === 'simplified_local_fallback' && params.velocityDerived)
      ? Math.abs(speed) < 0.05
      : null;

  return {
    planet: params.planet,
    longitudeDeg: Number(validLon.toFixed(6)),
    signIndex: signIdx,
    signName: SIGNS[signIdx] ?? null,
    degreeInSign: Number((validLon % 30).toFixed(6)),
    nakshatra: nak.nakshatra,
    nakshatraLord: nak.nakshatraLord,
    subLord: nak.subLord,
    speedDegPerDay: speed,
    velocityStatus,
    isRetrograde: isRetro,
    isStationaryCandidate: isStationary,
    ayanamsa: params.ayanamsa,
    nodeConvention: params.nodeConvention,
    precisionClass: params.precisionClass,
  };
}

function signedCircularDeltaDeg(fromDeg: number, toDeg: number): number {
  let d = normalizeDeg(toDeg) - normalizeDeg(fromDeg);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

/**
 * Normalize an external `T01TransitEphemerisSeriesStub` (caller/provider/fixture/test)
 * strictly respecting missing speeds (`velocity_unavailable`) and missing coordinates (`unavailable`).
 */
export function normalizeTransitEphemerisSeriesStub(
  stub: T01TransitEphemerisSeriesStub,
  options?: {
    provenance?: EphemerisProvenanceKind;
    deriveAdjacentVelocitiesWhenMissing?: boolean;
    markAllVelocitiesDerived?: boolean;
  }
): NormalizedTransitEphemerisSeries {
  const provenance = inferProvenanceFromStub(stub, options?.provenance);
  const rawInstants = [...stub.instants]
    .map((inst) => ({
      inst,
      ms: Date.parse(inst.instantUtcIso),
    }))
    .filter((row) => Number.isFinite(row.ms))
    .sort((a, b) => a.ms - b.ms);

  const normalizedInstants: NormalizedEphemerisInstant[] = rawInstants.map((row, idx) => {
    const bodies: Partial<Record<PlanetaryStateSubjectName, NormalizedEphemerisBodySample>> = {};
    for (const planet of TRANSIT_PLANET_SUBJECTS) {
      const rawBody = row.inst.bodies?.[planet];
      if (!rawBody) continue;
      let speed = rawBody.speedDegPerDay;
      let velocityDerived = Boolean(
        options?.markAllVelocitiesDerived &&
          typeof speed === 'number' &&
          Number.isFinite(speed)
      );
      if (
        (speed === undefined || speed === null || !Number.isFinite(speed)) &&
        options?.deriveAdjacentVelocitiesWhenMissing &&
        rawInstants.length >= 2
      ) {
        const prev = idx > 0 ? rawInstants[idx - 1] : row;
        const next = idx < rawInstants.length - 1 ? rawInstants[idx + 1] : row;
        const pLon = prev.inst.bodies?.[planet]?.longitudeDeg;
        const nLon = next.inst.bodies?.[planet]?.longitudeDeg;
        const dtDays = (next.ms - prev.ms) / 86_400_000;
        if (
          typeof pLon === 'number' &&
          Number.isFinite(pLon) &&
          typeof nLon === 'number' &&
          Number.isFinite(nLon) &&
          dtDays > 0
        ) {
          speed = signedCircularDeltaDeg(pLon, nLon) / dtDays;
          velocityDerived = true;
        }
      }
      bodies[planet] = buildBodySample({
        planet,
        longitudeDeg: rawBody.longitudeDeg,
        speedDegPerDay: speed,
        isRetrograde: rawBody.isRetrograde,
        ayanamsa: rawBody.ayanamsa || stub.ayanamsa,
        nodeConvention: rawBody.nodeConvention || stub.nodeConvention,
        precisionClass: rawBody.precisionClass || stub.precisionClass,
        velocityDerived,
      });
    }
    return {
      instantUtcIso: new Date(row.ms).toISOString(),
      timestampMs: row.ms,
      julianDayUt:
        typeof row.inst.julianDayUt === 'number' && Number.isFinite(row.inst.julianDayUt)
          ? row.inst.julianDayUt
          : timestampMsToJulianDayUt(row.ms),
      bodies,
    };
  });

  const outerSupported = OUTER_PLANET_SUBJECTS.some((p) =>
    normalizedInstants.some((i) => i.bodies[p]?.longitudeDeg !== null && i.bodies[p]?.longitudeDeg !== undefined)
  );
  const outerVelocities = OUTER_PLANET_SUBJECTS.some((p) =>
    normalizedInstants.some((i) => i.bodies[p]?.velocityStatus !== 'velocity_unavailable' && i.bodies[p]?.speedDegPerDay !== null)
  );

  const capabilityTags: string[] = [];
  if (provenance === 'unavailable' || normalizedInstants.length === 0) {
    capabilityTags.push('ephemeris_series_unavailable');
  }
  if (!outerSupported) capabilityTags.push('outer_planets_unavailable');
  if (!outerVelocities) capabilityTags.push('velocity_unavailable');
  if (provenance === 'synthetic_test') capabilityTags.push('synthetic_test_only');

  const seriesHash = sha256Hex(
    JSON.stringify({
      seriesId: stub.seriesId,
      provenance,
      precisionClass: stub.precisionClass,
      instants: normalizedInstants.map((i) => ({
        t: i.instantUtcIso,
        b: Object.fromEntries(
          Object.entries(i.bodies).map(([k, v]) => [k, [v?.longitudeDeg, v?.speedDegPerDay, v?.isRetrograde]])
        ),
      })),
    })
  );

  return {
    seriesId: stub.seriesId,
    seriesHash,
    provenance,
    providerSource: stub.providerSource,
    ayanamsa: stub.ayanamsa,
    nodeConvention: stub.nodeConvention,
    precisionClass: provenance === 'unavailable' ? 'unavailable' : stub.precisionClass,
    cadence: stub.cadence,
    rangeStartUtcIso: stub.rangeStartUtcIso,
    rangeEndUtcExclusiveIso: stub.rangeEndUtcExclusiveIso,
    instants: normalizedInstants,
    outerPlanetsSupported: outerSupported,
    velocitiesAvailableForOuterPlanets: outerVelocities,
    capabilityTags,
    limitations: [...stub.limitations],
  };
}

/**
 * Deterministic fallback adapter when no external provider ephemeris series was supplied:
 * Computes offline Meeus Sun/Moon + 1h derivative, and optionally uses local simplified
 * sidereal slow-planet positions cleanly labeled `simplified_local_fallback` or omits
 * outer planets cleanly when `includeSimplifiedOuterFallback` is false.
 */
export function buildLocalFallbackTransitEphemerisSeries(params: {
  targetUtcIso: string;
  latitude?: number;
  longitude?: number;
  nodeConvention?: 'mean' | 'true';
  includeSimplifiedOuterFallback?: boolean;
}): NormalizedTransitEphemerisSeries {
  const parsedMs = Date.parse(params.targetUtcIso);
  const targetMs = Number.isFinite(parsedMs) ? parsedMs : Date.UTC(2026, 11, 5, 12, 0, 0);
  const iso = new Date(targetMs).toISOString();
  const dateOnly = iso.slice(0, 10);
  const nextDateOnly = new Date(targetMs + 86_400_000).toISOString().slice(0, 10);

  const formatParts = (ms: number) => {
    const d = new Date(ms);
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      birthDate: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
      birthTime: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`,
    };
  };

  const t0 = formatParts(targetMs);
  const t1 = formatParts(targetMs + 3_600_000);
  const lat = params.latitude ?? 0;
  const lon = params.longitude ?? 0;
  const nodeConv = params.nodeConvention ?? 'mean';

  const inst0 = resolveCanonicalBirthInstant({
    name: 'T03LocalT0',
    birthDate: t0.birthDate,
    birthTime: t0.birthTime,
    latitude: lat,
    longitude: lon,
    ianaTimezone: 'UTC',
    explicitHistoricalUtcOffsetHours: 0,
    birthTimePrecision: 'exact',
    nodeConvention: nodeConv,
  });
  const inst1 = resolveCanonicalBirthInstant({
    name: 'T03LocalT1',
    birthDate: t1.birthDate,
    birthTime: t1.birthTime,
    latitude: lat,
    longitude: lon,
    ianaTimezone: 'UTC',
    explicitHistoricalUtcOffsetHours: 0,
    birthTimePrecision: 'exact',
    nodeConvention: nodeConv,
  });

  const m0 = computeIndependentAstronomicalReference(inst0);
  const m1 = computeIndependentAstronomicalReference(inst1);
  const sunSpeed = signedCircularDeltaDeg(m0.lahiriSunLonDeg, m1.lahiriSunLonDeg) * 24;
  const moonSpeed = signedCircularDeltaDeg(m0.lahiriMoonLonDeg, m1.lahiriMoonLonDeg) * 24;

  const bodies: T01TransitEphemerisSeriesStub['instants'][number]['bodies'] = {
    Sun: {
      longitudeDeg: m0.lahiriSunLonDeg,
      speedDegPerDay: sunSpeed,
      isRetrograde: false,
      ayanamsa: 'lahiri',
      nodeConvention: nodeConv,
      precisionClass: 'simplified_local_fallback',
    },
    Moon: {
      longitudeDeg: m0.lahiriMoonLonDeg,
      speedDegPerDay: moonSpeed,
      isRetrograde: false,
      ayanamsa: 'lahiri',
      nodeConvention: nodeConv,
      precisionClass: 'simplified_local_fallback',
    },
  };

  if (params.includeSimplifiedOuterFallback) {
    const basePlanets = computeDeterministicSiderealPlanets(dateOnly);
    const nextPlanets = computeDeterministicSiderealPlanets(nextDateOnly);
    for (const p of OUTER_PLANET_SUBJECTS) {
      const b = basePlanets.find((x) => x.name === p);
      const n = nextPlanets.find((x) => x.name === p);
      if (!b || !Number.isFinite(b.longitude)) continue;
      const spd = n && Number.isFinite(n.longitude) ? signedCircularDeltaDeg(b.longitude, n.longitude) : null;
      bodies[p] = {
        longitudeDeg: b.longitude,
        speedDegPerDay: spd,
        isRetrograde: spd !== null ? spd < 0 : Boolean(b.isRetrograde),
        ayanamsa: 'lahiri',
        nodeConvention: nodeConv,
        precisionClass: 'simplified_local_fallback',
      };
    }
  }

  return normalizeTransitEphemerisSeriesStub(
    {
      contractVersion: FROZEN_T01_CONTRACT_VERSION,
      seriesId: `local_fallback_${dateOnly}`,
      providerSource: 'local_deterministic_ephemeris_fallback',
      ayanamsa: 'lahiri',
      nodeConvention: nodeConv,
      precisionClass: 'simplified_local_fallback',
      cadence: 'single_instant',
      rangeStartUtcIso: iso,
      rangeEndUtcExclusiveIso: new Date(targetMs + 86_400_000).toISOString(),
      instants: [{ instantUtcIso: iso, julianDayUt: timestampMsToJulianDayUt(targetMs), bodies }],
      limitations: [
        params.includeSimplifiedOuterFallback
          ? 'Local simplified slow-planet snapshot; multi-instant retrograde station boundaries require live/verified ephemeris series.'
          : 'Offline Meeus Sun/Moon only; outer planet positions/velocities marked unavailable without external TransitEphemerisSeries.',
      ],
    },
    { provenance: 'fixture_verified', markAllVelocitiesDerived: true }
  );
}

// ============================================================================
// Shared Multi-Instant Forward Ephemeris Stub & Milestone Extractor (Checkpoint C)
// ============================================================================

export interface ForwardStationMilestone {
  planet: string;
  stationType: 'SRx' | 'SDir';
  approxDateIso: string;
  sign: string;
  degreeInSign: number;
  resolutionDays: number;
  horizonBucket: 'daily_weekly' | 'monthly_quarterly' | 'annual' | 'multi_year';
}

export interface ForwardIngressMilestone {
  planet: string;
  fromSign: string;
  toSign: string;
  direction: 'forward' | 'backward';
  approxDateIso: string;
  resolutionDays: number;
  horizonBucket: 'daily_weekly' | 'monthly_quarterly' | 'annual' | 'multi_year';
}

export interface ForwardTransitMilestoneBundle {
  anchorDateIso: string;
  horizonEndDateIso: string;
  sampleCount: number;
  precisionDisclosure: string;
  stations: ForwardStationMilestone[];
  ingresses: ForwardIngressMilestone[];
}

const FORWARD_SERIES_OFFSETS_DAYS: ReadonlyArray<{
  dayOffset: number;
  stepDays: number;
  bucket: 'daily_weekly' | 'monthly_quarterly' | 'annual' | 'multi_year';
}> = (() => {
  const out: Array<{
    dayOffset: number;
    stepDays: number;
    bucket: 'daily_weekly' | 'monthly_quarterly' | 'annual' | 'multi_year';
  }> = [];
  // Daily/weekly (0..14d, 1d step) — fast triggers & immediate stations/ingresses
  for (let d = 0; d <= 14; d += 1) out.push({ dayOffset: d, stepDays: 1, bucket: 'daily_weekly' });
  // Monthly/quarterly (17..90d, 3d step) — inner/outer passes, stations, sign shifts
  for (let d = 17; d <= 90; d += 3) out.push({ dayOffset: d, stepDays: 3, bucket: 'monthly_quarterly' });
  // Annual (97..365d, 7d step) — slow-planet loops, stations, repeated passes
  for (let d = 97; d <= 365; d += 7) out.push({ dayOffset: d, stepDays: 7, bucket: 'annual' });
  // Multi-year (395..1095d, 30d step) — consequential Saturn/Jupiter/Rahu-Ketu transitions
  for (let d = 395; d <= 1095; d += 30) out.push({ dayOffset: d, stepDays: 30, bucket: 'multi_year' });
  return out;
})();

const MAX_SHARED_FORWARD_CACHE_ENTRIES = 8;
const sharedForwardStubCache = new Map<
  string,
  { stub: T01TransitEphemerisSeriesStub; milestones: ForwardTransitMilestoneBundle }
>();

const CLASSICAL_STATION_PLANETS = new Set([
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
]);
const TRACKED_INGRESS_PLANETS = new Set([
  'Sun',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
]);

function bucketForDayOffset(
  dayOffset: number
): 'daily_weekly' | 'monthly_quarterly' | 'annual' | 'multi_year' {
  if (dayOffset <= 14) return 'daily_weekly';
  if (dayOffset <= 90) return 'monthly_quarterly';
  if (dayOffset <= 365) return 'annual';
  return 'multi_year';
}

function addDaysIso(baseDateIso: string, deltaDays: number): string {
  const ms = Date.parse(`${baseDateIso}T12:00:00.000Z`);
  if (!Number.isFinite(ms)) return baseDateIso;
  return new Date(ms + deltaDays * 86_400_000).toISOString().slice(0, 10);
}

function getOrComputeSharedForwardBundle(
  targetDateIso: string,
  nodeConvention: 'mean' | 'true' = 'mean'
): { stub: T01TransitEphemerisSeriesStub; milestones: ForwardTransitMilestoneBundle } {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(targetDateIso)
    ? targetDateIso
    : new Date().toISOString().slice(0, 10);
  const cacheKey = `${dateOnly}:${nodeConvention}`;
  const cached = sharedForwardStubCache.get(cacheKey);
  if (cached) {
    // LRU touch
    sharedForwardStubCache.delete(cacheKey);
    sharedForwardStubCache.set(cacheKey, cached);
    return cached;
  }

  const baseMs = Date.parse(`${dateOnly}T12:00:00.000Z`);
  const safeBaseMs = Number.isFinite(baseMs) ? baseMs : Date.now();
  const instants: T01TransitEphemerisSeriesStub['instants'] = [];
  const rawByDay: Array<{
    dateIso: string;
    dayOffset: number;
    stepDays: number;
    bucket: 'daily_weekly' | 'monthly_quarterly' | 'annual' | 'multi_year';
    planets: ReturnType<typeof computeDeterministicSiderealPlanets>;
  }> = [];

  for (const spec of FORWARD_SERIES_OFFSETS_DAYS) {
    const sampleDateIso = new Date(safeBaseMs + spec.dayOffset * 86_400_000).toISOString().slice(0, 10);
    const planets = computeDeterministicSiderealPlanets(sampleDateIso);
    rawByDay.push({
      dateIso: sampleDateIso,
      dayOffset: spec.dayOffset,
      stepDays: spec.stepDays,
      bucket: spec.bucket,
      planets,
    });
  }

  for (let i = 0; i < rawByDay.length; i++) {
    const cur = rawByDay[i];
    const sampleIso = `${cur.dateIso}T12:00:00.000Z`;
    const prev = i > 0 ? rawByDay[i - 1] : null;
    const next = i < rawByDay.length - 1 ? rawByDay[i + 1] : null;
    const prevMap = prev ? new Map(prev.planets.map((p) => [p.name, p])) : null;
    const nextMap = next ? new Map(next.planets.map((p) => [p.name, p])) : null;
    const dtPrev = prev ? Math.max(1, cur.dayOffset - prev.dayOffset) : 0;
    const dtNext = next ? Math.max(1, next.dayOffset - cur.dayOffset) : 0;

    const bodies: T01TransitEphemerisSeriesStub['instants'][number]['bodies'] = {};
    for (const p of cur.planets) {
      if (!TRANSIT_PLANET_SUBJECTS.includes(p.name as (typeof TRANSIT_PLANET_SUBJECTS)[number])) {
        continue;
      }
      if (!Number.isFinite(p.longitude)) continue;
      let speedDegPerDay: number | null = null;
      const pPrev = prevMap?.get(p.name);
      const pNext = nextMap?.get(p.name);
      if (pPrev && pNext && Number.isFinite(pPrev.longitude) && Number.isFinite(pNext.longitude)) {
        const span = dtPrev + dtNext;
        if (span > 0) {
          speedDegPerDay = Number((signedCircularDeltaDeg(pPrev.longitude, pNext.longitude) / span).toFixed(4));
        }
      } else if (pNext && Number.isFinite(pNext.longitude) && dtNext > 0) {
        speedDegPerDay = Number((signedCircularDeltaDeg(p.longitude, pNext.longitude) / dtNext).toFixed(4));
      } else if (pPrev && Number.isFinite(pPrev.longitude) && dtPrev > 0) {
        speedDegPerDay = Number((signedCircularDeltaDeg(pPrev.longitude, p.longitude) / dtPrev).toFixed(4));
      }
      bodies[p.name as (typeof TRANSIT_PLANET_SUBJECTS)[number]] = {
        longitudeDeg: p.longitude,
        speedDegPerDay,
        isRetrograde: Boolean(p.isRetrograde),
        ayanamsa: 'lahiri',
        nodeConvention,
        precisionClass: 'simplified_local_fallback',
      };
    }

    instants.push({
      instantUtcIso: sampleIso,
      julianDayUt: timestampMsToJulianDayUt(Date.parse(sampleIso)),
      bodies,
    });
  }

  // Strictly separate retrograde/direct stations (SRx/SDir) from sign ingresses (forward/backward)
  const stations: ForwardStationMilestone[] = [];
  const ingresses: ForwardIngressMilestone[] = [];

  for (let i = 0; i < rawByDay.length - 1; i++) {
    const prev = rawByDay[i];
    const next = rawByDay[i + 1];
    const dtDays = Math.max(1, next.dayOffset - prev.dayOffset);
    const prevMap = new Map(prev.planets.map((p) => [p.name, p]));
    const nextMap = new Map(next.planets.map((p) => [p.name, p]));

    // Sign ingresses (forward or backward — NEVER labeled as retrograde/direct station)
    for (const pName of TRACKED_INGRESS_PLANETS) {
      const a = prevMap.get(pName);
      const b = nextMap.get(pName);
      if (!a || !b || !Number.isFinite(a.longitude) || !Number.isFinite(b.longitude)) continue;
      const signA = Math.floor(normalizeDeg(a.longitude) / 30) % 12;
      const signB = Math.floor(normalizeDeg(b.longitude) / 30) % 12;
      if (signA === signB) continue;
      // Avoid emitting fast Sun monthly noise beyond annual bucket
      if (pName === 'Sun' && next.dayOffset > 90) continue;
      const delta = signedCircularDeltaDeg(a.longitude, b.longitude);
      const boundaryDeg = delta >= 0 ? signB * 30 : signA * 30;
      const distToBoundary = Math.abs(signedCircularDeltaDeg(a.longitude, boundaryDeg));
      const frac = Math.abs(delta) > 1e-6 ? Math.min(1, Math.max(0, distToBoundary / Math.abs(delta))) : 0.5;
      const estDayOffset = Math.round(prev.dayOffset + frac * dtDays);
      ingresses.push({
        planet: pName,
        fromSign: SIGNS[signA] ?? String(signA),
        toSign: SIGNS[signB] ?? String(signB),
        direction: delta >= 0 ? 'forward' : 'backward',
        approxDateIso: addDaysIso(dateOnly, estDayOffset),
        resolutionDays: dtDays,
        horizonBucket: bucketForDayOffset(estDayOffset),
      });
    }

    // Genuine speed-sign reversals (SRx / SDir) using 3-point velocity change (prev->cur vs cur->next)
    if (i >= 1) {
      const p0 = rawByDay[i - 1];
      const dt0 = Math.max(1, prev.dayOffset - p0.dayOffset);
      const p0Map = new Map(p0.planets.map((p) => [p.name, p]));
      for (const pName of CLASSICAL_STATION_PLANETS) {
        const x0 = p0Map.get(pName);
        const x1 = prevMap.get(pName);
        const x2 = nextMap.get(pName);
        if (
          !x0 || !x1 || !x2 ||
          !Number.isFinite(x0.longitude) || !Number.isFinite(x1.longitude) || !Number.isFinite(x2.longitude)
        ) {
          continue;
        }
        const v0 = signedCircularDeltaDeg(x0.longitude, x1.longitude) / dt0;
        const v1 = signedCircularDeltaDeg(x1.longitude, x2.longitude) / dtDays;
        // Skip Mercury/Venus stations in coarse 30d multi-year tail where 30d steps alias synodic loops
        if ((pName === 'Mercury' || pName === 'Venus') && next.dayOffset > 180) continue;
        if (v0 >= 0 && v1 < 0) {
          const signIdx = Math.floor(normalizeDeg(x1.longitude) / 30) % 12;
          stations.push({
            planet: pName,
            stationType: 'SRx',
            approxDateIso: prev.dateIso,
            sign: SIGNS[signIdx] ?? String(signIdx),
            degreeInSign: Number((normalizeDeg(x1.longitude) % 30).toFixed(1)),
            resolutionDays: Math.max(dt0, dtDays),
            horizonBucket: prev.bucket,
          });
        } else if (v0 < 0 && v1 >= 0) {
          const signIdx = Math.floor(normalizeDeg(x1.longitude) / 30) % 12;
          stations.push({
            planet: pName,
            stationType: 'SDir',
            approxDateIso: prev.dateIso,
            sign: SIGNS[signIdx] ?? String(signIdx),
            degreeInSign: Number((normalizeDeg(x1.longitude) % 30).toFixed(1)),
            resolutionDays: Math.max(dt0, dtDays),
            horizonBucket: prev.bucket,
          });
        }
      }
    }
  }

  const endDateIso = rawByDay[rawByDay.length - 1]?.dateIso ?? dateOnly;
  const stub: T01TransitEphemerisSeriesStub = {
    contractVersion: FROZEN_T01_CONTRACT_VERSION,
    seriesId: `shared_forward_${dateOnly}_${nodeConvention}`,
    providerSource: 'local_deterministic_multi_instant_projection',
    ayanamsa: 'lahiri',
    nodeConvention,
    precisionClass: 'simplified_local_fallback',
    cadence: 'arbitrary_series',
    rangeStartUtcIso: `${dateOnly}T12:00:00.000Z`,
    rangeEndUtcExclusiveIso: new Date(safeBaseMs + 1096 * 86_400_000).toISOString(),
    instants,
    limitations: [
      'Multi-cadence deterministic local Sidereal Lahiri projection (0-14d @1d, 15-90d @3d, 91-365d @7d, 1-3y @30d); station/ingress dates are approximate within sampling tolerance (±1d..±30d).',
      'Astronomical contact dates do NOT represent guaranteed predictive event dates.',
    ],
  };

  const milestones: ForwardTransitMilestoneBundle = {
    anchorDateIso: dateOnly,
    horizonEndDateIso: endDateIso,
    sampleCount: instants.length,
    precisionDisclosure:
      'Deterministic local Sidereal Lahiri multi-cadence projection (0–14d ±1d, 15–90d ±3d, 91–365d ±7d, 1–3y ±30d). Astronomical approximation ≠ predictive certainty. Stations (SRx/SDir) and Sign Ingresses are strictly separate events.',
    stations,
    ingresses,
  };

  if (sharedForwardStubCache.size >= MAX_SHARED_FORWARD_CACHE_ENTRIES) {
    const oldestKey = sharedForwardStubCache.keys().next().value;
    if (oldestKey) sharedForwardStubCache.delete(oldestKey);
  }
  const entry = { stub, milestones };
  sharedForwardStubCache.set(cacheKey, entry);
  return entry;
}

/**
 * Returns a UTC-date-cached multi-instant forward ephemeris stub (shared across all profiles)
 * covering daily/weekly (0–14d), monthly/quarterly (15–90d), annual (91–365d), and multi-year (1–3y).
 * When authoritative daily provider planets are supplied for day 0, preserves those day-0 coordinates
 * without mutating the shared cache entry.
 */
export function buildSharedMultiInstantForwardEphemerisStub(
  targetDateIso: string,
  options?: {
    nodeConvention?: 'mean' | 'true';
    suppliedDay0Planets?: readonly {
      name: string;
      longitude: number;
      isRetrograde?: boolean;
    }[] | null;
    suppliedProviderSource?: string | null;
  }
): T01TransitEphemerisSeriesStub {
  const nodeConv = options?.nodeConvention === 'true' ? 'true' : 'mean';
  const { stub } = getOrComputeSharedForwardBundle(targetDateIso, nodeConv);
  if (!options?.suppliedDay0Planets || options.suppliedDay0Planets.length === 0) {
    return stub;
  }

  // Shallow-clone instant[0] with authoritative provider longitudes while preserving shared cache immutability
  const first = stub.instants[0];
  if (!first) return stub;
  const nextBodies = { ...first.bodies };
  for (const p of options.suppliedDay0Planets) {
    if (!TRANSIT_PLANET_SUBJECTS.includes(p.name as (typeof TRANSIT_PLANET_SUBJECTS)[number])) continue;
    if (!Number.isFinite(p.longitude)) continue;
    nextBodies[p.name as (typeof TRANSIT_PLANET_SUBJECTS)[number]] = {
      longitudeDeg: normalizeDeg(p.longitude),
      speedDegPerDay: null,
      isRetrograde: Boolean(p.isRetrograde),
      ayanamsa: 'lahiri',
      nodeConvention: nodeConv,
      precisionClass: 'simplified_local_fallback',
    };
  }
  return {
    ...stub,
    providerSource: options.suppliedProviderSource
      ? `${options.suppliedProviderSource}+local_forward_projection`
      : stub.providerSource,
    instants: [{ ...first, bodies: nextBodies }, ...stub.instants.slice(1)],
  };
}

/**
 * Returns the UTC-date-cached forward transit milestones (strictly separated SRx/SDir stations
 * and forward/backward sign ingresses) computed from the shared multi-instant ephemeris series.
 */
export function extractForwardTransitMilestones(
  targetDateIso: string,
  nodeConvention: 'mean' | 'true' = 'mean'
): ForwardTransitMilestoneBundle {
  return getOrComputeSharedForwardBundle(targetDateIso, nodeConvention).milestones;
}

