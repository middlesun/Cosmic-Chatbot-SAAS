/**
 * CosmicCouncil — Authoritative Transit Tracker Snapshot Service
 *
 * Pure TypeScript / Web-Standard module (`0 node:*` imports; Cloudflare Workers safe).
 * Reuses CosmicCouncil's canonical Lahiri sidereal ephemeris in `server/services/jyotishMath.ts`
 * with zero duplicate astronomical engines, zero `astronomy-engine`, and zero hardcoded lookup tables.
 *
 * Capabilities:
 * - Exact-instant timestamp computation (UTC ISO-8601 + validated IANA timezone)
 * - Symmetric finite-difference velocity & stationary detection
 * - Adaptive forward/backward sign ingress boundary scans with bisection refinement
 *   handling retrograde motion, repeated sign crossings, station events, and 360° wraparound
 * - Bounded in-memory LRU caching for both instant snapshots and ingress boundaries
 * - Non-blocking read-only consistency comparison against cached `daily_transits` (never calls paid APIs)
 */

import type {
  TransitIngressBoundary,
  TransitMotionState,
  TransitPlanetName,
  TransitPlanetSnapshot,
  TransitProviderComparisonPlanet,
  TransitProviderConsistency,
  TransitSnapshotResponse,
  TransitStationEvent,
} from '../../../lib/transitTrackerTypes';
import {
  computeDeterministicSidereal9PlanetsAtJD,
  getNaturalSignRelationship,
  normalizeDeg,
  SIGNS,
  toJulianDay,
} from '../jyotishMath';
import { getSupabaseAdmin } from '../../lib/supabaseAdmin';

export const TRANSIT_PLANET_ORDER: readonly TransitPlanetName[] = [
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

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;
const MIN_ALLOWED_YEAR = 1900;
const MAX_ALLOWED_YEAR = 2100;
const PROVIDER_MATCH_TOLERANCE_DEG = 0.5;

const PLANET_SCAN_CONFIG: Record<
  TransitPlanetName,
  {
    /** Step size in days for coarse scan. Chosen smaller than shortest retrograde stay. */
    stepDays: number;
    /** Max scan horizon in days. */
    maxDays: number;
    /** Finite-difference half-window in days for speed calculation. */
    velHalfDays: number;
    /** Speed threshold (deg/day) below which planet is flagged stationary. */
    stationThresholdDegPerDay: number;
  }
> = {
  Sun: { stepDays: 3, maxDays: 45, velHalfDays: 0.25, stationThresholdDegPerDay: 0 },
  Moon: { stepDays: 0.125, maxDays: 6, velHalfDays: 0.04, stationThresholdDegPerDay: 0 },
  Mars: { stepDays: 2, maxDays: 400, velHalfDays: 0.25, stationThresholdDegPerDay: 0.03 },
  Mercury: { stepDays: 1, maxDays: 180, velHalfDays: 0.125, stationThresholdDegPerDay: 0.08 },
  Jupiter: { stepDays: 7, maxDays: 700, velHalfDays: 0.5, stationThresholdDegPerDay: 0.015 },
  Venus: { stepDays: 2, maxDays: 260, velHalfDays: 0.25, stationThresholdDegPerDay: 0.04 },
  Saturn: { stepDays: 10, maxDays: 1300, velHalfDays: 0.5, stationThresholdDegPerDay: 0.008 },
  Rahu: { stepDays: 14, maxDays: 800, velHalfDays: 0.5, stationThresholdDegPerDay: 0 },
  Ketu: { stepDays: 14, maxDays: 800, velHalfDays: 0.5, stationThresholdDegPerDay: 0 },
};

const MAX_SNAPSHOT_CACHE = 96;
const MAX_INGRESS_CACHE = 240;

const snapshotCache = new Map<string, TransitSnapshotResponse>();
const ingressBoundaryCache = new Map<
  string,
  {
    prevIngress: TransitIngressBoundary | null;
    nextIngress: TransitIngressBoundary | null;
    upcomingStationInSign: TransitStationEvent | null;
  }
>();

function setBoundedLru<K, V>(map: Map<K, V>, key: K, value: V, limit: number): void {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  while (map.size > limit) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
}

export function isValidTransitTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function parseAndValidateTransitInstant(rawAt?: string | null): Date {
  if (!rawAt || !rawAt.trim()) {
    return new Date();
  }
  const trimmed = rawAt.trim();
  // Support YYYY-MM-DD directly as UTC midnight-safe noon? Better: parse ISO; for date-only use 12:00Z explicitly.
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  let parsed: Date;
  if (dateOnlyMatch) {
    const y = Number(dateOnlyMatch[1]);
    const m = Number(dateOnlyMatch[2]);
    const d = Number(dateOnlyMatch[3]);
    parsed = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  } else {
    parsed = new Date(trimmed);
  }
  if (!Number.isFinite(parsed.getTime())) {
    throw new Error('Invalid reference timestamp format. Provide ISO-8601 UTC or YYYY-MM-DD.');
  }
  const year = parsed.getUTCFullYear();
  if (year < MIN_ALLOWED_YEAR || year > MAX_ALLOWED_YEAR) {
    throw new Error(`Reference date must be between ${MIN_ALLOWED_YEAR} and ${MAX_ALLOWED_YEAR}.`);
  }
  return parsed;
}

export function dateToJulianDayUt(dt: Date): number {
  const utcHours =
    dt.getUTCHours() +
    dt.getUTCMinutes() / 60 +
    dt.getUTCSeconds() / 3600 +
    dt.getUTCMilliseconds() / 3_600_000;
  return toJulianDay(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), utcHours);
}

function jdToDate(jd: number): Date {
  const unixMs = (jd - 2440587.5) * MS_PER_DAY;
  return new Date(Math.round(unixMs));
}

function signedCircularDeltaDeg(fromDeg: number, toDeg: number): number {
  let d = normalizeDeg(toDeg) - normalizeDeg(fromDeg);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

function getSignIndex(lon: number): number {
  return Math.floor(normalizeDeg(lon) / 30) % 12;
}

function evalPlanetLongitudeAtJd(planet: TransitPlanetName, jd: number): number {
  const list = computeDeterministicSidereal9PlanetsAtJD(jd);
  const found = list.find((p) => p.name === planet);
  return found ? normalizeDeg(found.longitude) : 0;
}

function evalPlanetSpeedDegPerDay(planet: TransitPlanetName, jd: number): number {
  if (planet === 'Rahu' || planet === 'Ketu') {
    const h = PLANET_SCAN_CONFIG[planet].velHalfDays;
    return signedCircularDeltaDeg(
      evalPlanetLongitudeAtJd(planet, jd - h),
      evalPlanetLongitudeAtJd(planet, jd + h)
    ) / (2 * h);
  }
  const h = PLANET_SCAN_CONFIG[planet].velHalfDays;
  const lonPrev = evalPlanetLongitudeAtJd(planet, jd - h);
  const lonNext = evalPlanetLongitudeAtJd(planet, jd + h);
  return signedCircularDeltaDeg(lonPrev, lonNext) / (2 * h);
}

/**
 * Bisection refinement for exact sign boundary crossing between jdA and jdB.
 */
function refineCrossingJd(
  planet: TransitPlanetName,
  jdA: number,
  signA: number,
  jdB: number,
  iterations = 10
): number {
  let lo = jdA;
  let hi = jdB;
  for (let i = 0; i < iterations; i++) {
    const mid = (lo + hi) * 0.5;
    const midSign = getSignIndex(evalPlanetLongitudeAtJd(planet, mid));
    if (midSign === signA) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return hi;
}

function refineStationJd(
  planet: TransitPlanetName,
  jdA: number,
  speedA: number,
  jdB: number,
  iterations = 9
): number {
  let lo = jdA;
  let hi = jdB;
  const signA = speedA >= 0 ? 1 : -1;
  for (let i = 0; i < iterations; i++) {
    const mid = (lo + hi) * 0.5;
    const midSpd = evalPlanetSpeedDegPerDay(planet, mid);
    if ((midSpd >= 0 ? 1 : -1) === signA) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) * 0.5;
}

function buildIngressBoundary(params: {
  planet: TransitPlanetName;
  crossingJd: number;
  refJd: number;
  enteredSignIndex: number;
  fromSignIndex: number;
  isPast: boolean;
}): TransitIngressBoundary {
  const { planet, crossingJd, refJd, enteredSignIndex, fromSignIndex, isPast } = params;
  const crossingDate = jdToDate(crossingJd);
  const speedAtCrossing = evalPlanetSpeedDegPerDay(planet, crossingJd);
  const direction: 'direct' | 'retrograde' =
    planet === 'Rahu' || planet === 'Ketu'
      ? 'retrograde'
      : speedAtCrossing < 0
      ? 'retrograde'
      : 'direct';

  // Detect retrograde re-entry: leaving backwards into previous sign OR entering forwards after retrograde exit.
  const forwardStep = (enteredSignIndex - fromSignIndex + 12) % 12;
  const isRetrogradeReentry =
    planet !== 'Rahu' &&
    planet !== 'Ketu' &&
    planet !== 'Sun' &&
    planet !== 'Moon' &&
    (direction === 'retrograde' || (isPast && forwardStep === 11));

  const hoursFromReference = Number(((crossingJd - refJd) * 24).toFixed(2));
  const daysFromReference =
    crossingJd >= refJd
      ? Math.max(0, Math.floor(crossingJd - refJd))
      : Math.floor(crossingJd - refJd);

  return {
    utcIso: crossingDate.toISOString(),
    signIndex: enteredSignIndex,
    signName: SIGNS[enteredSignIndex],
    direction,
    isRetrogradeReentry,
    hoursFromReference,
    daysFromReference,
    precision: 'exact_bisection',
  };
}

function scanIngressBoundaries(
  planet: TransitPlanetName,
  refJd: number,
  currentSign: number,
  currentSpeed: number
): {
  prevIngress: TransitIngressBoundary | null;
  nextIngress: TransitIngressBoundary | null;
  upcomingStationInSign: TransitStationEvent | null;
} {
  // Reuse cached boundary scan whenever the reference falls strictly inside a known [prev, next] stay
  // for this planet & sign (avoids repeating boundary scans while stepping day-by-day!).
  const signCacheKeyPrefix = `${planet}:${currentSign}:`;
  for (const [key, entry] of ingressBoundaryCache.entries()) {
    if (!key.startsWith(signCacheKeyPrefix)) continue;
    const prevMs = entry.prevIngress ? Date.parse(entry.prevIngress.utcIso) : -Infinity;
    const nextMs = entry.nextIngress ? Date.parse(entry.nextIngress.utcIso) : Infinity;
    const refMs = jdToDate(refJd).getTime();
    if (refMs > prevMs + 60_000 && refMs < nextMs - 60_000) {
      const recomputeOffset = (b: TransitIngressBoundary | null): TransitIngressBoundary | null => {
        if (!b) return null;
        const bMs = Date.parse(b.utcIso);
        const diffDays = (bMs - refMs) / MS_PER_DAY;
        return {
          ...b,
          hoursFromReference: Number((diffDays * 24).toFixed(2)),
          daysFromReference: diffDays >= 0 ? Math.max(0, Math.floor(diffDays)) : Math.floor(diffDays),
        };
      };
      const st = entry.upcomingStationInSign;
      const stationOut =
        st && Date.parse(st.utcIso) > refMs
          ? {
              ...st,
              daysFromReference: Number(((Date.parse(st.utcIso) - refMs) / MS_PER_DAY).toFixed(1)),
            }
          : null;
      return {
        prevIngress: recomputeOffset(entry.prevIngress),
        nextIngress: recomputeOffset(entry.nextIngress),
        upcomingStationInSign: stationOut,
      };
    }
  }

  const cfg = PLANET_SCAN_CONFIG[planet];

  // 1. Forward scan for upcoming sign exit (+ first station event inside the current sign)
  let nextIngress: TransitIngressBoundary | null = null;
  let upcomingStationInSign: TransitStationEvent | null = null;
  let prevSampleJd = refJd;
  let prevSampleSpeed = currentSpeed;
  const canStation =
    planet !== 'Sun' && planet !== 'Moon' && planet !== 'Rahu' && planet !== 'Ketu';

  for (let delta = cfg.stepDays; delta <= cfg.maxDays; delta += cfg.stepDays) {
    const sampleJd = refJd + delta;
    const sampleSign = getSignIndex(evalPlanetLongitudeAtJd(planet, sampleJd));

    if (canStation && !upcomingStationInSign && sampleSign === currentSign) {
      const sampleSpeed = evalPlanetSpeedDegPerDay(planet, sampleJd);
      if ((prevSampleSpeed >= 0 && sampleSpeed < 0) || (prevSampleSpeed < 0 && sampleSpeed >= 0)) {
        const stJd = refineStationJd(planet, prevSampleJd, prevSampleSpeed, sampleJd);
        const stLon = evalPlanetLongitudeAtJd(planet, stJd);
        upcomingStationInSign = {
          utcIso: jdToDate(stJd).toISOString(),
          kind: sampleSpeed < 0 ? 'station_retrograde' : 'station_direct',
          longitudeDeg: Number(stLon.toFixed(4)),
          degreeInSign: Number((stLon % 30).toFixed(4)),
          daysFromReference: Number((stJd - refJd).toFixed(1)),
        };
      }
      prevSampleSpeed = sampleSpeed;
    }

    if (sampleSign !== currentSign) {
      const crossingJd = refineCrossingJd(planet, prevSampleJd, currentSign, sampleJd);
      const enteredSign = getSignIndex(evalPlanetLongitudeAtJd(planet, crossingJd + 0.0005));
      nextIngress = buildIngressBoundary({
        planet,
        crossingJd,
        refJd,
        enteredSignIndex: enteredSign === currentSign ? sampleSign : enteredSign,
        fromSignIndex: currentSign,
        isPast: false,
      });
      break;
    }
    prevSampleJd = sampleJd;
  }

  // 2. Backward scan for previous ingress into the current sign
  let prevIngress: TransitIngressBoundary | null = null;
  let laterSampleJd = refJd;
  for (let delta = cfg.stepDays; delta <= cfg.maxDays; delta += cfg.stepDays) {
    const sampleJd = refJd - delta;
    const sampleSign = getSignIndex(evalPlanetLongitudeAtJd(planet, sampleJd));
    if (sampleSign !== currentSign) {
      // Refine moving forward from sampleJd -> laterSampleJd? We want the crossing out of sampleSign into currentSign.
      const crossingJd = refineCrossingJd(planet, sampleJd, sampleSign, laterSampleJd);
      prevIngress = buildIngressBoundary({
        planet,
        crossingJd,
        refJd,
        enteredSignIndex: currentSign,
        fromSignIndex: sampleSign,
        isPast: true,
      });
      break;
    }
    laterSampleJd = sampleJd;
  }

  const bucketDay = Math.floor(refJd);
  const cacheKey = `${planet}:${currentSign}:${bucketDay}`;
  setBoundedLru(
    ingressBoundaryCache,
    cacheKey,
    { prevIngress, nextIngress, upcomingStationInSign },
    MAX_INGRESS_CACHE
  );

  return { prevIngress, nextIngress, upcomingStationInSign };
}

async function readCachedDailyProviderComparison(
  refDate: Date,
  detPlanets: TransitPlanetSnapshot[]
): Promise<TransitProviderConsistency> {
  const todayUtcIso = new Date().toISOString().slice(0, 10);
  const refUtcIso = refDate.toISOString().slice(0, 10);
  if (refUtcIso !== todayUtcIso) {
    return {
      status: 'not_requested',
      providerSource: null,
      providerId: null,
      providerReferenceUtcIso: null,
      maxDeltaDeg: null,
      toleranceDeg: PROVIDER_MATCH_TOLERANCE_DEG,
      signMismatches: [],
      planets: [],
      note: 'Historical/future instants use CosmicCouncil deterministic Lahiri ephemeris directly (no paid API calls).',
    };
  }

  try {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return {
        status: 'not_available',
        providerSource: null,
        providerId: null,
        providerReferenceUtcIso: null,
        maxDeltaDeg: null,
        toleranceDeg: PROVIDER_MATCH_TOLERANCE_DEG,
        signMismatches: [],
        planets: [],
        note: 'Provider cache unavailable offline; displaying canonical deterministic Lahiri ephemeris.',
      };
    }

    const { data, error } = await supabase
      .from('daily_transits')
      .select('transit_date, planets_json, created_at')
      .eq('transit_date', todayUtcIso)
      .maybeSingle();

    if (error || !data || !Array.isArray(data.planets_json) || data.planets_json.length === 0) {
      return {
        status: 'not_available',
        providerSource: null,
        providerId: null,
        providerReferenceUtcIso: null,
        maxDeltaDeg: null,
        toleranceDeg: PROVIDER_MATCH_TOLERANCE_DEG,
        signMismatches: [],
        planets: [],
        note: 'No cached provider daily_transits row exists for today; displaying canonical deterministic Lahiri ephemeris.',
      };
    }

    const providerMap = new Map<string, { lon: number; signIdx: number }>();
    for (const raw of data.planets_json as Array<Record<string, unknown>>) {
      const name = typeof raw?.name === 'string' ? raw.name : '';
      const lon = Number(raw?.longitude);
      if (!name || !Number.isFinite(lon)) continue;
      const normLon = normalizeDeg(lon);
      providerMap.set(name, { lon: normLon, signIdx: Math.floor(normLon / 30) % 12 });
    }

    const comparisons: TransitProviderComparisonPlanet[] = [];
    const signMismatches: TransitPlanetName[] = [];
    let maxDelta = 0;

    for (const det of detPlanets) {
      const prov = providerMap.get(det.name);
      if (!prov) continue;
      const deltaDeg = Number(Math.abs(signedCircularDeltaDeg(prov.lon, det.longitude)).toFixed(4));
      const signMismatch = prov.signIdx !== det.signIndex;
      if (deltaDeg > maxDelta) maxDelta = deltaDeg;
      if (signMismatch) signMismatches.push(det.name);
      comparisons.push({
        name: det.name,
        providerLongitude: Number(prov.lon.toFixed(4)),
        deterministicLongitude: det.longitude,
        deltaDeg,
        signMismatch,
      });
    }

    if (comparisons.length === 0) {
      return {
        status: 'not_available',
        providerSource: null,
        providerId: null,
        providerReferenceUtcIso: null,
        maxDeltaDeg: null,
        toleranceDeg: PROVIDER_MATCH_TOLERANCE_DEG,
        signMismatches: [],
        planets: [],
        note: 'Cached daily_transits payload lacked planetary longitudes; displaying deterministic Lahiri ephemeris.',
      };
    }

    const diverged = maxDelta > PROVIDER_MATCH_TOLERANCE_DEG || signMismatches.length > 0;
    return {
      status: diverged ? 'diverged' : 'matched',
      providerSource: 'provider_api',
      providerId: 'daily_transits_cache',
      providerReferenceUtcIso:
        typeof data.created_at === 'string' ? data.created_at : `${todayUtcIso}T00:00:00.000Z`,
      maxDeltaDeg: Number(maxDelta.toFixed(4)),
      toleranceDeg: PROVIDER_MATCH_TOLERANCE_DEG,
      signMismatches,
      planets: comparisons,
      note: diverged
        ? `Cached provider snapshot differs from instant deterministic ephemeris (max Δ ${maxDelta.toFixed(2)}°${
            signMismatches.length ? `; sign diff on ${signMismatches.join(', ')}` : ''
          }). This may reflect provider timestamp offset or ephemeris approximation.`
        : `Consistent with today’s cached daily_transits snapshot within ${PROVIDER_MATCH_TOLERANCE_DEG}° (max Δ ${maxDelta.toFixed(2)}°).`,
    };
  } catch {
    return {
      status: 'not_available',
      providerSource: null,
      providerId: null,
      providerReferenceUtcIso: null,
      maxDeltaDeg: null,
      toleranceDeg: PROVIDER_MATCH_TOLERANCE_DEG,
      signMismatches: [],
      planets: [],
      note: 'Unable to verify provider cache right now; displaying canonical deterministic Lahiri ephemeris.',
    };
  }
}

export async function buildTransitSnapshot(params: {
  atUtc?: string | null;
  timezone?: string | null;
  compareProvider?: boolean;
}): Promise<TransitSnapshotResponse> {
  const refDate = parseAndValidateTransitInstant(params.atUtc);
  const rawTz = (params.timezone || 'UTC').trim();
  const timezone = isValidTransitTimezone(rawTz) ? rawTz : 'UTC';
  const compareProvider = params.compareProvider !== false;

  // Bucket snapshot cache by minute so Real-Time/intraday stepping stays crisp and avoids thrashing.
  const minuteIso = `${refDate.toISOString().slice(0, 16)}:00.000Z`;
  const cacheKey = `${minuteIso}|${timezone}|${compareProvider ? 1 : 0}`;
  const cached = snapshotCache.get(cacheKey);
  if (cached) {
    return {
      ...cached,
      cacheHit: true,
    };
  }

  const refJd = dateToJulianDayUt(refDate);
  const basePlanets = computeDeterministicSidereal9PlanetsAtJD(refJd);
  const baseByName = new Map(basePlanets.map((p) => [p.name, p]));

  const planets: TransitPlanetSnapshot[] = TRANSIT_PLANET_ORDER.map((planetName) => {
    const pos = baseByName.get(planetName)!;
    const speedDegPerDay = Number(evalPlanetSpeedDegPerDay(planetName, refJd).toFixed(5));
    const cfg = PLANET_SCAN_CONFIG[planetName];

    const isRetrograde =
      planetName === 'Rahu' || planetName === 'Ketu'
        ? true
        : planetName === 'Sun' || planetName === 'Moon'
        ? false
        : speedDegPerDay < 0;

    const isStationary =
      cfg.stationThresholdDegPerDay > 0 && Math.abs(speedDegPerDay) < cfg.stationThresholdDegPerDay;

    const motionState: TransitMotionState = isStationary
      ? 'stationary'
      : isRetrograde
      ? 'retrograde'
      : 'direct';

    const rel = getNaturalSignRelationship(planetName, pos.signIndex);
    const { prevIngress, nextIngress, upcomingStationInSign } = scanIngressBoundaries(
      planetName,
      refJd,
      pos.signIndex,
      speedDegPerDay
    );

    let stayProgressPct: number | null = null;
    if (prevIngress && nextIngress) {
      const startMs = Date.parse(prevIngress.utcIso);
      const endMs = Date.parse(nextIngress.utcIso);
      const curMs = refDate.getTime();
      if (endMs > startMs) {
        stayProgressPct = Number(
          Math.max(0, Math.min(100, ((curMs - startMs) / (endMs - startMs)) * 100)).toFixed(1)
        );
      }
    }

    return {
      name: planetName,
      longitude: pos.longitude,
      signIndex: pos.signIndex,
      signName: SIGNS[pos.signIndex],
      degreeInSign: pos.degreeInSign,
      dms: pos.dms,
      nakshatra: pos.nakshatra,
      nakshatraIndex: pos.nakshatraIndex,
      nakshatraLord: pos.nakshatraLord,
      pada: pos.pada,
      subLord: pos.subLord,
      subSubLord: pos.subSubLord,
      speedDegPerDay,
      isRetrograde,
      isStationary,
      motionState,
      signDignity: rel.signDignity === 'Lagna' ? 'None' : rel.signDignity,
      naturalMaitri: rel.naturalMaitri,
      signLord: (rel.signLord || 'Sun') as TransitPlanetName,
      dignityFramework: rel.framework === 'lagna' ? 'sign_dignity' : rel.framework,
      dignityLabel: rel.displayLabel,
      prevIngress,
      nextIngress,
      upcomingStationInSign,
      stayProgressPct,
    };
  });

  const providerConsistency = compareProvider
    ? await readCachedDailyProviderComparison(refDate, planets)
    : {
        status: 'not_requested' as const,
        providerSource: null,
        providerId: null,
        providerReferenceUtcIso: null,
        maxDeltaDeg: null,
        toleranceDeg: PROVIDER_MATCH_TOLERANCE_DEG,
        signMismatches: [],
        planets: [],
        note: 'Provider consistency check skipped for this request.',
      };

  const todayUtcIso = new Date().toISOString().slice(0, 10);
  const response: TransitSnapshotResponse = {
    referenceUtcIso: refDate.toISOString(),
    timezone,
    isTodayUtc: refDate.toISOString().slice(0, 10) === todayUtcIso,
    ephemerisSource: 'deterministic_lahiri_canonical',
    ayanamsaConvention: 'lahiri',
    nodeConvention: 'mean_node',
    aspectConvention: 'parashari_whole_sign_k04_k09',
    aspectDisclosure:
      'Follows CosmicCouncil K04/K09 Parashari whole-sign drishti: all grahas aspect 7th; Mars 4th & 8th; Jupiter 5th & 9th; Saturn 3rd & 10th. Rahu & Ketu cast 7th universal aspect only.',
    methodologyNote:
      'Positions and ingress scans reuse CosmicCouncil’s canonical Lahiri sidereal mean-node ephemeris (jyotishMath.ts). Zero hardcoded transit lookup tables or third-party engines.',
    planets,
    providerConsistency,
    cacheHit: false,
  };

  setBoundedLru(snapshotCache, cacheKey, response, MAX_SNAPSHOT_CACHE);
  return response;
}
