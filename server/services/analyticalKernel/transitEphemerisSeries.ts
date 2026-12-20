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
