/**
 * Canonical Strength Calculation Engine — Foundational Input Resolver & Availability Audit
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Normalizes inputs from `LayerBMasterChartRecord` or `LayerCAnalyticalInput` without mutating them.
 * Enforces strict temporal distinctions (UTC instant, local civil time, local astronomical day,
 * sunrise-based astrological weekday vs civil calendar weekday, day/night classification, and
 * planetary hour index) and blocks missing/polar sunrise conditions as `BLOCKED_MISSING_INPUT`
 * rather than inventing approximations.
 */

import { getVargaSignIndex, normalizeDeg } from '../../jyotishMath';
import type { LayerCAnalyticalInput, LayerCNatalInvariantPayload } from '../layerCContract';
import { computePanchadhaMaitri, type PanchadhaMaitriResult } from '../localVedicMath';
import type {
  AstronomicalTelemetryFrame,
  BhavaChalitFrame,
  CanonicalBirthInstant,
  CompiledV2FoundationalChartResult,
  KpPlacidusFrame,
  LayerBMasterChartRecord,
  VedicLahiriFrame,
  WesternTropicalFrame,
} from '../types';
import { computeIndependentAstronomicalReference } from '../verifier';
import {
  circularIntervalContainsDeg,
  normalizeAngle360,
  shortestCircularArcDeg,
} from './mathematicalPrimitives';
import {
  CANONICAL_STRENGTH_SCHEMA_VERSION,
  CLASSICAL_STRENGTH_HOUSES,
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthPlanet,
  type ComponentInputAvailability,
  type NormalizedStrengthInputBundle,
  type ResolvedHouseGeometryInput,
  type ResolvedPlanetInput,
  type SanskritVaraName,
  type TemporalStrengthContext,
  type WeekdayInfo,
  type WeekdayName,
} from './types';

export type StrengthInputSource =
  | CompiledV2FoundationalChartResult
  | LayerBMasterChartRecord
  | LayerCAnalyticalInput
  | {
      canonicalBirthInstant: CanonicalBirthInstant;
      natalInvariant: LayerCNatalInvariantPayload;
      schemaVersion?: string;
      recalculationVersion?: string | null;
      nodeConvention?: { requested: 'mean' | 'true'; vedicObserved: string; isExplicitOnProvider: boolean };
    };

const WEEKDAY_TABLE: readonly WeekdayInfo[] = [
  { weekdayIndex0Sun6Sat: 0, weekdayName: 'Sunday', sanskritVara: 'Ravivara', rulerPlanet: 'Sun' },
  { weekdayIndex0Sun6Sat: 1, weekdayName: 'Monday', sanskritVara: 'Somavara', rulerPlanet: 'Moon' },
  { weekdayIndex0Sun6Sat: 2, weekdayName: 'Tuesday', sanskritVara: 'Mangalavara', rulerPlanet: 'Mars' },
  { weekdayIndex0Sun6Sat: 3, weekdayName: 'Wednesday', sanskritVara: 'Budhavara', rulerPlanet: 'Mercury' },
  { weekdayIndex0Sun6Sat: 4, weekdayName: 'Thursday', sanskritVara: 'Guruvara', rulerPlanet: 'Jupiter' },
  { weekdayIndex0Sun6Sat: 5, weekdayName: 'Friday', sanskritVara: 'Shukravara', rulerPlanet: 'Venus' },
  { weekdayIndex0Sun6Sat: 6, weekdayName: 'Saturday', sanskritVara: 'Shanivara', rulerPlanet: 'Saturn' },
] as const;

// Chaldean descending orbital sequence used for planetary hour (Hora) succession
const CHALDEAN_HORA_SEQUENCE: readonly ClassicalStrengthPlanet[] = [
  'Saturn',
  'Jupiter',
  'Mars',
  'Sun',
  'Venus',
  'Mercury',
  'Moon',
] as const;

const TRACKED_BODIES = [
  ...CLASSICAL_STRENGTH_PLANETS,
  'Rahu',
  'Ketu',
] as const;

const SIGNS_LOWER = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
] as const;

function asObj(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asObjArr(val: unknown): Array<Record<string, unknown>> {
  return Array.isArray(val)
    ? (val.filter((x) => x && typeof x === 'object' && !Array.isArray(x)) as Array<Record<string, unknown>>)
    : [];
}

function finiteOrNull(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? n : null;
}

function normalizeBodyName(raw: unknown): string | null {
  const s = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ');
  if (!s) return null;
  if (s === 'sun' || s === 'surya') return 'Sun';
  if (s === 'moon' || s === 'chandra') return 'Moon';
  if (s === 'mars' || s === 'mangal' || s === 'mangala' || s === 'kuja') return 'Mars';
  if (s === 'mercury' || s === 'budha' || s === 'budh') return 'Mercury';
  if (s === 'jupiter' || s === 'guru' || s === 'brihaspati') return 'Jupiter';
  if (s === 'venus' || s === 'shukra') return 'Venus';
  if (s === 'saturn' || s === 'shani') return 'Saturn';
  if (s === 'rahu' || s === 'mean node' || s === 'true node' || s === 'north node') return 'Rahu';
  if (s === 'ketu' || s === 'south node' || s === 'mean south node' || s === 'true south node') return 'Ketu';
  return null;
}

function resolveSignIndexFromEntry(entry: Record<string, unknown> | null | undefined): number | null {
  if (!entry) return null;
  const lon = finiteOrNull(
    entry.absolute_degree ?? entry.longitude ?? entry.longitude_deg ?? entry.degree ?? entry.abs_pos
  );
  if (lon !== null) {
    return Math.floor(normalizeAngle360(lon) / 30) % 12;
  }
  const idx = finiteOrNull(entry.signIndex ?? entry.sign_index);
  if (idx !== null && Number.isInteger(idx) && idx >= 0 && idx < 12) {
    return idx;
  }
  const rawSign = typeof entry.sign === 'string' ? entry.sign : typeof entry.signName === 'string' ? entry.signName : '';
  if (rawSign.trim()) {
    const found = SIGNS_LOWER.indexOf(rawSign.trim().toLowerCase() as (typeof SIGNS_LOWER)[number]);
    if (found >= 0) return found;
  }
  return null;
}

function findDivisionChart(
  chartsByDivision: Record<string, Record<string, unknown>> | null | undefined,
  divKey: string
): Record<string, unknown> | null {
  if (!chartsByDivision) return null;
  const numPart = divKey.replace(/^D/i, '');
  for (const [k, v] of Object.entries(chartsByDivision)) {
    const ku = k.trim().toUpperCase();
    if (ku === divKey.toUpperCase() || ku === numPart) {
      return asObj(v);
    }
  }
  return null;
}

function formatUtcDate(ms: number): string {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatClockFromMsInOffset(ms: number, offsetSeconds: number): string {
  const shifted = new Date(ms + offsetSeconds * 1000);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  const ss = String(shifted.getUTCSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/**
 * Parses a provider sunrise/sunset value (either ISO-8601 timestamp with offset/Z
 * or clock-only HH:MM[:SS] anchored to the local civil birth date + historical UTC offset)
 * into a physical UTC timestamp in milliseconds.
 */
function parseSolarEventToUtcMs(
  rawValue: unknown,
  localBirthDate: string,
  historicalUtcOffsetSeconds: number
): { utcMs: number; isClockOnly: boolean } | null {
  if (typeof rawValue !== 'string') return null;
  const raw = rawValue.trim();
  if (!raw || raw.toLowerCase() === 'null' || raw.toLowerCase() === 'none' || raw === '--:--') {
    return null;
  }

  // Case 1: Full ISO timestamp (contains 'T' or date prefix + offset/Z)
  if (/^\d{4}-\d{2}-\d{2}T/.test(raw)) {
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) {
      return { utcMs: parsed, isClockOnly: false };
    }
    return null;
  }

  // Case 2: Clock-only HH:MM or HH:MM:SS in the birth's local civil timezone
  const clockMatch = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(raw);
  if (clockMatch) {
    const hh = Number(clockMatch[1]);
    const mm = Number(clockMatch[2]);
    const ss = clockMatch[3] !== undefined ? Number(clockMatch[3]) : 0;
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59 || ss < 0 || ss > 59) return null;
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(localBirthDate);
    if (!dateMatch) return null;
    const wallUtcMs = Date.UTC(
      Number(dateMatch[1]),
      Number(dateMatch[2]) - 1,
      Number(dateMatch[3]),
      hh,
      mm,
      ss
    );
    return { utcMs: wallUtcMs - historicalUtcOffsetSeconds * 1000, isClockOnly: true };
  }

  return null;
}

function getWeekdayFromYmd(year: number, month: number, day: number): WeekdayInfo {
  const idx = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return WEEKDAY_TABLE[idx];
}

function getWeekdayFromUtcMsAtOffset(utcMs: number, offsetSeconds: number): WeekdayInfo {
  const shifted = new Date(utcMs + offsetSeconds * 1000);
  return WEEKDAY_TABLE[shifted.getUTCDay()];
}

function normalizeProviderVaraLabel(rawVara: unknown): string | null {
  if (typeof rawVara === 'string' && rawVara.trim()) {
    return rawVara.trim();
  }
  const obj = asObj(rawVara);
  if (!obj) return null;
  const candidate = obj.name ?? obj.vara ?? obj.weekday ?? obj.ruler;
  return typeof candidate === 'string' && candidate.trim() ? candidate.trim() : null;
}

function resolveTemporalStrengthContext(
  instant: CanonicalBirthInstant,
  vedicData: VedicLahiriFrame | null
): TemporalStrengthContext {
  const { utc, input, timezone } = instant;
  const birthMs = utc.timestampMs;

  // Local Mean Solar Time depends purely on UTC instant + longitude (invariant across TZ representations)
  const localMeanSolarOffsetMs = (input.longitude / 15) * 3600 * 1000;
  const lmtMs = birthMs + localMeanSolarOffsetMs;
  const lmtDate = new Date(lmtMs);
  const localMeanSolarHour =
    lmtDate.getUTCHours() + lmtDate.getUTCMinutes() / 60 + lmtDate.getUTCSeconds() / 3600;
  const localMeanSolarDate = formatUtcDate(lmtMs);

  const civilCalendarWeekday = getWeekdayFromYmd(input.year, input.month, input.day);

  const panchang = asObj(vedicData?.panchang);
  const reqTimePanchang = asObj(panchang?.request_time_panchang);

  const rawSunrise = panchang?.sunrise ?? reqTimePanchang?.sunrise ?? null;
  const rawSunset = panchang?.sunset ?? reqTimePanchang?.sunset ?? null;
  const providerVaraRaw = panchang?.vara ?? reqTimePanchang?.vara ?? null;
  const providerReportedVara = normalizeProviderVaraLabel(providerVaraRaw);

  const sunriseParsed = parseSolarEventToUtcMs(
    rawSunrise,
    input.birthDate,
    timezone.historicalUtcOffsetSeconds
  );
  const sunsetParsed = parseSolarEventToUtcMs(
    rawSunset,
    input.birthDate,
    timezone.historicalUtcOffsetSeconds
  );

  const missingSolarInputs: string[] = [];
  if (!sunriseParsed) missingSolarInputs.push('sunriseInstant');
  if (!sunsetParsed) missingSolarInputs.push('sunsetInstant');

  let sunriseUtcMs = sunriseParsed?.utcMs ?? null;
  let sunsetUtcMs = sunsetParsed?.utcMs ?? null;

  // Check polar / degenerate solar cycle conditions (explicitly block, never invent 06:00/18:00)
  let isPolarOrInvalidSolarCycle = false;
  let dayLengthSeconds: number | null = null;
  let nightLengthSeconds: number | null = null;

  if (sunriseUtcMs !== null && sunsetUtcMs !== null) {
    // If both are clock-only and sunset < sunrise (e.g. UTC clock representation of a far-east/west site),
    // adjust sunset by +24h ONLY if both came from same local date clock and span < 24h; otherwise check polar
    if (sunsetUtcMs <= sunriseUtcMs && sunriseParsed?.isClockOnly && sunsetParsed?.isClockOnly) {
      sunsetUtcMs += 86400 * 1000;
    }

    const rawDaySec = (sunsetUtcMs - sunriseUtcMs) / 1000;
    if (!Number.isFinite(rawDaySec) || rawDaySec <= 60 || rawDaySec >= 86400 - 60) {
      isPolarOrInvalidSolarCycle = true;
      missingSolarInputs.push('nonPolarSolarDayLength');
    } else {
      dayLengthSeconds = rawDaySec;
      nightLengthSeconds = 86400 - rawDaySec;
    }
  }

  const solarReady =
    sunriseUtcMs !== null &&
    sunsetUtcMs !== null &&
    dayLengthSeconds !== null &&
    nightLengthSeconds !== null &&
    !isPolarOrInvalidSolarCycle;

  // Align the active solar cycle window containing `birthMs`
  // If inputs were ISO timestamps from an adjacent day, shift 24h window cleanly for boundary comparison
  let activeSunriseUtcMs = sunriseUtcMs;
  let activeSunsetUtcMs = sunsetUtcMs;
  if (solarReady && activeSunriseUtcMs !== null && activeSunsetUtcMs !== null) {
    while (birthMs < activeSunriseUtcMs - 86400 * 1000) {
      activeSunriseUtcMs -= 86400 * 1000;
      activeSunsetUtcMs -= 86400 * 1000;
    }
    while (birthMs >= activeSunriseUtcMs + 86400 * 1000) {
      activeSunriseUtcMs += 86400 * 1000;
      activeSunsetUtcMs += 86400 * 1000;
    }
  }

  const isPreSunriseBirth =
    solarReady && activeSunriseUtcMs !== null ? birthMs < activeSunriseUtcMs : null;

  const sunriseLocalClock =
    activeSunriseUtcMs !== null
      ? formatClockFromMsInOffset(activeSunriseUtcMs, timezone.historicalUtcOffsetSeconds)
      : null;
  const sunsetLocalClock =
    activeSunsetUtcMs !== null
      ? formatClockFromMsInOffset(activeSunsetUtcMs, timezone.historicalUtcOffsetSeconds)
      : null;

  // Sunrise-based Astrological Weekday (Vara)
  let sunriseWeekdayResult: TemporalStrengthContext['sunriseBasedAstrologicalWeekday'];
  if (!solarReady || activeSunriseUtcMs === null || isPreSunriseBirth === null) {
    sunriseWeekdayResult = {
      status: 'BLOCKED_MISSING_INPUT',
      weekday: null,
      rolledBackFromCivilDay: null,
      providerReportedVara,
      providerVaraMatchesSunriseRollover: null,
      missingInputs: [...missingSolarInputs],
      notes: [
        isPolarOrInvalidSolarCycle
          ? 'Polar or degenerate solar cycle detected; sunrise-based weekday blocked instead of fabricating an approximation.'
          : `Missing solar ephemeris input(s): ${missingSolarInputs.join(', ')}.`,
      ],
    };
  } else {
    // Anchor weekday on the solar day's sunrise instant (in local astronomical / solar longitude frame
    // or local civil timezone when sunrise belongs to that local date).
    // Importantly: when sunrise is expressed in UTC vs local IANA, the sunrise physical instant's
    // solar-longitude calendar weekday is invariant!
    const solarAnchorOffsetSec = Math.round((input.longitude / 15) * 3600);
    const sunriseDayWeekday = getWeekdayFromUtcMsAtOffset(activeSunriseUtcMs, solarAnchorOffsetSec);
    const astrologicalWeekday = isPreSunriseBirth
      ? WEEKDAY_TABLE[(sunriseDayWeekday.weekdayIndex0Sun6Sat + 6) % 7]
      : sunriseDayWeekday;

    const rolledBackFromCivilDay =
      astrologicalWeekday.weekdayIndex0Sun6Sat !== civilCalendarWeekday.weekdayIndex0Sun6Sat;

    const providerMatches = providerReportedVara
      ? providerReportedVara.toLowerCase() === astrologicalWeekday.sanskritVara.toLowerCase() ||
        providerReportedVara.toLowerCase() === astrologicalWeekday.weekdayName.toLowerCase() ||
        providerReportedVara.toLowerCase() === astrologicalWeekday.rulerPlanet.toLowerCase()
      : null;

    const notes: string[] = [];
    if (isPreSunriseBirth) {
      notes.push(
        `Pre-sunrise birth (${input.birthTime} < sunrise ${sunriseLocalClock}): astrological Vara rolled back from civil ${civilCalendarWeekday.sanskritVara} (${civilCalendarWeekday.weekdayName}) to ${astrologicalWeekday.sanskritVara} (${astrologicalWeekday.weekdayName}, lord ${astrologicalWeekday.rulerPlanet}).`
      );
    } else {
      notes.push(
        `Post-sunrise birth: astrological Vara is ${astrologicalWeekday.sanskritVara} (${astrologicalWeekday.weekdayName}, lord ${astrologicalWeekday.rulerPlanet}).`
      );
    }
    if (providerMatches === false && providerReportedVara) {
      notes.push(
        `Provider panchang.vara reported "${providerReportedVara}", which follows civil midnight date instead of sunrise rollover.`
      );
    }

    sunriseWeekdayResult = {
      status: 'COMPLETE',
      weekday: astrologicalWeekday,
      rolledBackFromCivilDay,
      providerReportedVara,
      providerVaraMatchesSunriseRollover: providerMatches,
      missingInputs: [],
      notes,
    };
  }

  // Day/Night classification & Planetary Hour (Hora) index
  let dayNightClassification: TemporalStrengthContext['dayNightClassification'];
  let planetaryHourIndex: TemporalStrengthContext['planetaryHourIndex'];

  if (
    !solarReady ||
    activeSunriseUtcMs === null ||
    activeSunsetUtcMs === null ||
    dayLengthSeconds === null ||
    nightLengthSeconds === null ||
    sunriseWeekdayResult.weekday === null
  ) {
    dayNightClassification = {
      status: 'BLOCKED_MISSING_INPUT',
      classification: null,
      fractionElapsedInSegment: null,
      missingInputs: [...missingSolarInputs],
      notes: ['Day/night classification blocked because sunrise/sunset instants are missing or polar.'],
    };
    planetaryHourIndex = {
      status: 'BLOCKED_MISSING_INPUT',
      horaIndex1To24: null,
      segmentHoraIndex1To12: null,
      isDayHora: null,
      horaDurationMinutes: null,
      horaLord: null,
      missingInputs: [...missingSolarInputs],
      notes: ['Planetary hour (Hora) index blocked because sunrise/sunset instants are missing or polar.'],
    };
  } else {
    const isDay = birthMs >= activeSunriseUtcMs && birthMs < activeSunsetUtcMs;
    const classification: 'day' | 'night' = isDay ? 'day' : 'night';

    let elapsedSec: number;
    let segmentDurationSec: number;
    if (isDay) {
      elapsedSec = (birthMs - activeSunriseUtcMs) / 1000;
      segmentDurationSec = dayLengthSeconds;
    } else if (birthMs < activeSunriseUtcMs) {
      // Pre-sunrise night belonging to previous sunrise's astrological day
      const prevSunsetUtcMs = activeSunsetUtcMs - 86400 * 1000;
      segmentDurationSec = (activeSunriseUtcMs - prevSunsetUtcMs) / 1000;
      elapsedSec = (birthMs - prevSunsetUtcMs) / 1000;
    } else {
      // Post-sunset night belonging to current astrological day
      const nextSunriseUtcMs = activeSunriseUtcMs + 86400 * 1000;
      segmentDurationSec = (nextSunriseUtcMs - activeSunsetUtcMs) / 1000;
      elapsedSec = (birthMs - activeSunsetUtcMs) / 1000;
    }

    const fraction = Math.max(0, Math.min(1, elapsedSec / segmentDurationSec));
    const segHora0To11 = Math.min(11, Math.max(0, Math.floor(fraction * 12)));
    const segmentHoraIndex1To12 = segHora0To11 + 1;
    const horaIndex1To24 = isDay ? segmentHoraIndex1To12 : 12 + segmentHoraIndex1To12;
    const horaDurationMinutes = segmentDurationSec / 12 / 60;

    const varaLord = sunriseWeekdayResult.weekday.rulerPlanet;
    const startChaldeanIdx = CHALDEAN_HORA_SEQUENCE.indexOf(varaLord);
    const horaLord = CHALDEAN_HORA_SEQUENCE[(startChaldeanIdx + (horaIndex1To24 - 1)) % 7];

    dayNightClassification = {
      status: 'COMPLETE',
      classification,
      fractionElapsedInSegment: fraction,
      missingInputs: [],
      notes: [
        isDay
          ? `Daytime birth (${(fraction * 100).toFixed(2)}% elapsed between sunrise and sunset).`
          : `Nighttime birth (${(fraction * 100).toFixed(2)}% elapsed between sunset and next sunrise).`,
      ],
    };

    planetaryHourIndex = {
      status: 'COMPLETE',
      horaIndex1To24,
      segmentHoraIndex1To12,
      isDayHora: isDay,
      horaDurationMinutes,
      horaLord,
      missingInputs: [],
      notes: [
        `Hora ${horaIndex1To24}/24 (${classification} hora ${segmentHoraIndex1To12}/12), ruled by ${horaLord} (anchored on ${sunriseWeekdayResult.weekday.sanskritVara} sunrise ruler ${varaLord}).`,
      ],
    };
  }

  return {
    utcBirthInstant: {
      iso: utc.iso,
      timestampMs: utc.timestampMs,
      julianDayUt: utc.julianDayUt,
      year: utc.components.year,
      month: utc.components.month,
      day: utc.components.day,
      hour: utc.components.hour,
      minute: utc.components.minute,
      second: utc.components.second,
    },
    localCivilBirthTime: {
      birthDate: input.birthDate,
      birthTime: input.birthTime,
      year: input.year,
      month: input.month,
      day: input.day,
      hour: input.hour,
      minute: input.minute,
      second: input.second,
      ianaTimezone: timezone.ianaTimezone,
      historicalUtcOffsetSeconds: timezone.historicalUtcOffsetSeconds,
      historicalUtcOffsetHours: timezone.historicalUtcOffsetHours,
      isDst: timezone.isDst,
    },
    localAstronomicalDay: {
      localMeanSolarHour,
      localMeanSolarDate,
      sunriseSource: rawSunrise !== null ? 'vedic_panchang.sunrise' : null,
      sunsetSource: rawSunset !== null ? 'vedic_panchang.sunset' : null,
      sunriseUtcIso: activeSunriseUtcMs !== null ? new Date(activeSunriseUtcMs).toISOString() : null,
      sunsetUtcIso: activeSunsetUtcMs !== null ? new Date(activeSunsetUtcMs).toISOString() : null,
      sunriseLocalClock,
      sunsetLocalClock,
      dayLengthSeconds,
      nightLengthSeconds,
      isPolarOrInvalidSolarCycle,
      isPreSunriseBirth,
      missingSolarInputs,
    },
    civilCalendarWeekday,
    sunriseBasedAstrologicalWeekday: sunriseWeekdayResult,
    dayNightClassification,
    planetaryHourIndex,
  };
}

function buildInputAvailabilityAudit(params: {
  temporal: TemporalStrengthContext;
  ascendantSiderealLon: number | null;
  planets: Record<string, ResolvedPlanetInput>;
  houseGeometry: ResolvedHouseGeometryInput;
  panchadhaMaitriAvailable: boolean;
  lunarSolarPhaseAvailable: boolean;
}): Record<string, ComponentInputAvailability> {
  const {
    temporal,
    ascendantSiderealLon,
    planets,
    houseGeometry,
    panchadhaMaitriAvailable,
    lunarSolarPhaseAvailable,
  } = params;

  const classical7 = CLASSICAL_STRENGTH_PLANETS.map((p) => planets[p]);
  const all7LonPresent = classical7.every((p) => p?.siderealLonDeg !== null);
  const all7D1D9Present = classical7.every(
    (p) => p?.divisionalSigns.D1 !== undefined && p?.divisionalSigns.D9 !== undefined
  );
  const all7SaptavargaPresent = classical7.every((p) =>
    (['D1', 'D2', 'D3', 'D7', 'D9', 'D12', 'D30'] as const).every(
      (div) => p?.divisionalSigns[div] !== undefined
    )
  );
  const all7DeclPresent = classical7.every((p) => p?.declinationDeg !== null);
  const all7LatPresent = classical7.every((p) => p?.eclipticLatitudeDeg !== null);
  const all7SpeedPresent = classical7.every((p) => p?.speedDegPerDay !== null);

  const mkStatus = (resolved: string[], required: string[]): ComponentInputAvailability['status'] => {
    if (resolved.length === required.length) return 'AVAILABLE';
    if (resolved.length === 0) return 'MISSING';
    return 'PARTIAL';
  };

  const entries: ComponentInputAvailability[] = [];
  const register = (
    componentId: string,
    calculationFamily: ComponentInputAvailability['calculationFamily'],
    requiredInputs: string[],
    resolvedInputs: string[],
    applicableEntities: string[],
    notes: string[]
  ) => {
    const missingInputs = requiredInputs.filter((r) => !resolvedInputs.includes(r));
    entries.push({
      componentId,
      calculationFamily,
      status: mkStatus(resolvedInputs, requiredInputs),
      requiredInputs,
      resolvedInputs,
      missingInputs,
      applicableEntities,
      notes,
    });
  };

  // Temporal foundations
  register(
    'temporal_sunrise_weekday_and_hora',
    'temporal_foundation',
    ['utcBirthInstant', 'sunriseInstant', 'sunsetInstant'],
    [
      'utcBirthInstant',
      ...(temporal.localAstronomicalDay.sunriseUtcIso ? ['sunriseInstant'] : []),
      ...(temporal.localAstronomicalDay.sunsetUtcIso ? ['sunsetInstant'] : []),
    ],
    ['chart'],
    temporal.sunriseBasedAstrologicalWeekday.notes
  );

  // Sthana Bala components
  register(
    'sthana_uchcha_bala',
    'shadbala_sthana',
    ['classical7SiderealLongitudes'],
    all7LonPresent ? ['classical7SiderealLongitudes'] : [],
    [...CLASSICAL_STRENGTH_PLANETS],
    all7LonPresent ? ['All 7 classical planet sidereal longitudes resolved.'] : ['Missing D1 sidereal longitudes.']
  );

  register(
    'sthana_saptavargaja_bala',
    'shadbala_sthana',
    ['saptavarga_D1_D2_D3_D7_D9_D12_D30', 'panchadhaMaitriMatrix'],
    [
      ...(all7SaptavargaPresent ? ['saptavarga_D1_D2_D3_D7_D9_D12_D30'] : []),
      ...(panchadhaMaitriAvailable ? ['panchadhaMaitriMatrix'] : []),
    ],
    [...CLASSICAL_STRENGTH_PLANETS],
    all7SaptavargaPresent
      ? ['All 7 Saptavarga divisions resolved.']
      : ['One or more Saptavarga charts (D1/D2/D3/D7/D9/D12/D30) unavailable from provider payload.']
  );

  register(
    'sthana_ojayugma_bala',
    'shadbala_sthana',
    ['varga_D1_D9_signs'],
    all7D1D9Present ? ['varga_D1_D9_signs'] : [],
    [...CLASSICAL_STRENGTH_PLANETS],
    all7D1D9Present ? ['D1 and D9 signs resolved for all 7 planets.'] : ['D1 or D9 signs incomplete.']
  );

  register(
    'sthana_kendradi_bala',
    'shadbala_sthana',
    ['wholeSignHouses', 'sripatiBhavaHouses', 'placidusHouses'],
    [
      ...(houseGeometry.wholeSignAscSignIndex !== null ? ['wholeSignHouses'] : []),
      ...(houseGeometry.sripatiBhavaMadhyasDeg !== null ? ['sripatiBhavaHouses'] : []),
      ...(houseGeometry.placidusSiderealCuspsDeg !== null ? ['placidusHouses'] : []),
    ],
    [...CLASSICAL_STRENGTH_PLANETS],
    ['Supports Whole-Sign, Sripati Bhava, and Placidus cusp house assignments separately.']
  );

  register(
    'sthana_drekkana_bala',
    'shadbala_sthana',
    ['classical7DegreeInSign'],
    all7LonPresent ? ['classical7DegreeInSign'] : [],
    [...CLASSICAL_STRENGTH_PLANETS],
    ['Uses D1 degree in sign [0, 30).']
  );

  // Dig Bala
  register(
    'dig_bala',
    'shadbala_dig',
    ['classical7SiderealLongitudes', 'ascendantSiderealLon', 'placidusOrSripatiAngles'],
    [
      ...(all7LonPresent ? ['classical7SiderealLongitudes'] : []),
      ...(ascendantSiderealLon !== null ? ['ascendantSiderealLon'] : []),
      ...(houseGeometry.sripatiBhavaMadhyasDeg !== null || houseGeometry.placidusSiderealCuspsDeg !== null
        ? ['placidusOrSripatiAngles']
        : []),
    ],
    [...CLASSICAL_STRENGTH_PLANETS],
    ['Supports Placidus/Sripati angle basis and Equal-90° angle variant.']
  );

  // Kala Bala
  register(
    'kala_natonnata_tribhaga_vara_hora',
    'shadbala_kala',
    ['utcBirthInstant', 'sunriseInstant', 'sunsetInstant'],
    [
      'utcBirthInstant',
      ...(temporal.localAstronomicalDay.sunriseUtcIso && !temporal.localAstronomicalDay.isPolarOrInvalidSolarCycle
        ? ['sunriseInstant']
        : []),
      ...(temporal.localAstronomicalDay.sunsetUtcIso && !temporal.localAstronomicalDay.isPolarOrInvalidSolarCycle
        ? ['sunsetInstant']
        : []),
    ],
    [...CLASSICAL_STRENGTH_PLANETS],
    ['Sunrise/sunset required for Natonnata, Tribhaga, Vara, and Hora subcomponents.']
  );

  register(
    'kala_paksha_bala',
    'shadbala_kala',
    ['sunSiderealLon', 'moonSiderealLon'],
    lunarSolarPhaseAvailable ? ['sunSiderealLon', 'moonSiderealLon'] : [],
    [...CLASSICAL_STRENGTH_PLANETS],
    lunarSolarPhaseAvailable ? ['Solar-lunar elongation available.'] : ['Sun or Moon longitude missing.']
  );

  register(
    'kala_ayana_bala',
    'shadbala_kala',
    ['classical7Declinations', 'meanObliquityDeg'],
    [
      'meanObliquityDeg',
      ...(all7DeclPresent ? ['classical7Declinations'] : []),
    ],
    [...CLASSICAL_STRENGTH_PLANETS],
    all7DeclPresent
      ? ['Equatorial declinations available from astronomical telemetry.']
      : ['Equatorial declinations missing from astronomical telemetry.']
  );

  register(
    'kala_yuddha_bala',
    'shadbala_kala',
    ['taraGrahaLongitudes', 'taraGrahaEclipticLatitudes'],
    [
      ...(all7LonPresent ? ['taraGrahaLongitudes'] : []),
      ...(all7LatPresent ? ['taraGrahaEclipticLatitudes'] : []),
    ],
    ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'],
    ['Requires ecliptic latitudes when any two Tara Grahas lie within 1.0°.']
  );

  // Cheshta Bala
  register(
    'cheshta_bala',
    'shadbala_cheshta',
    ['classical7SiderealLongitudes', 'planetarySpeedDegPerDay', 'sunSiderealLon'],
    [
      ...(all7LonPresent ? ['classical7SiderealLongitudes'] : []),
      ...(all7SpeedPresent ? ['planetarySpeedDegPerDay'] : []),
      ...(planets.Sun?.siderealLonDeg !== null ? ['sunSiderealLon'] : []),
    ],
    [...CLASSICAL_STRENGTH_PLANETS],
    ['Tracks Tara Graha motion telemetry and luminary Cheshta convention variants separately.']
  );

  // Naisargika Bala
  register(
    'naisargika_bala',
    'shadbala_naisargika',
    ['classical7SubjectList'],
    ['classical7SubjectList'],
    [...CLASSICAL_STRENGTH_PLANETS],
    ['Fixed classical natural strength constants; no chart ephemeris dependency.']
  );

  // Drik Bala
  register(
    'drik_bala',
    'shadbala_drik',
    ['classical7SiderealLongitudes', 'pakshaPolarity'],
    [
      ...(all7LonPresent ? ['classical7SiderealLongitudes'] : []),
      ...(lunarSolarPhaseAvailable ? ['pakshaPolarity'] : []),
    ],
    [...CLASSICAL_STRENGTH_PLANETS],
    ['Requires all 7 classical planet longitudes for continuous directed Parashari aspect strength.']
  );

  // Bhavabala
  register(
    'bhavabala',
    'bhavabala',
    ['sripatiBhavaMadhyasDeg', 'classical7SiderealLongitudes', 'shadbalaTotals'],
    [
      ...(houseGeometry.sripatiBhavaMadhyasDeg !== null ? ['sripatiBhavaMadhyasDeg'] : []),
      ...(all7LonPresent ? ['classical7SiderealLongitudes'] : []),
    ],
    CLASSICAL_STRENGTH_HOUSES.map((h) => `H${h}`),
    ['shadbalaTotals is an upstream Phase 2 dependency resolved dynamically at strength compilation time.']
  );

  // Associated
  register(
    'ishta_kashta_phala',
    'ishta_kashta',
    ['uchchaBala', 'cheshtaBala'],
    all7LonPresent ? ['uchchaBala'] : [],
    [...CLASSICAL_STRENGTH_PLANETS],
    ['Depends on Uchcha Bala and Cheshta Bala (sensitive to luminary Cheshta convention).']
  );

  register(
    'minimum_strength_thresholds',
    'minimum_strength',
    ['shadbalaTotals'],
    [],
    [...CLASSICAL_STRENGTH_PLANETS],
    ['Evaluated against both BPHS 6.5R Sun and Modern 5.0R Sun conventions once Shadbala totals exist.']
  );

  return Object.fromEntries(entries.map((e) => [e.componentId, e]));
}

export function resolveCanonicalStrengthInputs(
  rawSource: StrengthInputSource
): NormalizedStrengthInputBundle {
  const source = 'layerBMaster' in rawSource ? rawSource.layerBMaster : rawSource;
  const isLayerB = 'frames' in source;
  const instant = source.canonicalBirthInstant;
  const frames = isLayerB ? source.frames : source.natalInvariant.frames;
  const vedicFrame: VedicLahiriFrame | null = frames.vedicLahiri?.data ?? null;
  const kpFrame: KpPlacidusFrame | null = frames.kpPlacidus?.data ?? null;
  const bhavaChalitFrame: BhavaChalitFrame | null = frames.bhavaChalit?.data ?? null;
  const westernFrame: WesternTropicalFrame | null = frames.westernTropical?.data ?? null;
  const telemetryFrame: AstronomicalTelemetryFrame | null = frames.astronomicalTelemetry?.data ?? null;

  const limitations: string[] = [];
  if (!vedicFrame) limitations.push('Vedic Lahiri D1 frame unavailable.');
  if (!telemetryFrame) limitations.push('Astronomical telemetry frame unavailable (latitudes/declinations/velocities may be missing).');

  // Compute independent astrological reference (pure deterministic Sripati + Placidus check)
  const indepRef = computeIndependentAstronomicalReference(instant);

  // Ascendant resolution
  const ascSidRaw = finiteOrNull(
    vedicFrame?.ascendant?.absolute_degree ?? vedicFrame?.ascendant?.degree
  );
  const ascendantSiderealLonDeg = ascSidRaw !== null ? normalizeAngle360(ascSidRaw) : null;
  const ascSignIndex =
    ascendantSiderealLonDeg !== null
      ? Math.floor(ascendantSiderealLonDeg / 30) % 12
      : resolveSignIndexFromEntry(vedicFrame?.ascendant);
  const ascDegreeInSign =
    ascendantSiderealLonDeg !== null ? ascendantSiderealLonDeg % 30 : null;

  const westAngles = asObj(westernFrame?.angles);
  const westAscRaw = westAngles?.ascendant ?? westAngles?.asc;
  const westAscObj = asObj(westAscRaw);
  const ascTropRaw = finiteOrNull(westAscObj?.abs_pos ?? westAscObj?.degree ?? westAscRaw);
  const ascendantTropicalLonDeg = ascTropRaw !== null ? normalizeAngle360(ascTropRaw) : null;

  // House Geometry Resolution (never conflates Whole-Sign, Sripati Bhava, or Placidus)
  const wholeSignCuspsDeg =
    ascSignIndex !== null
      ? Array.from({ length: 12 }, (_, idx) => normalizeAngle360((ascSignIndex + idx) * 30))
      : null;

  // Placidus sidereal cusps: prefer KP frame converted to Lahiri? Wait — KP uses KP ayanamsha whereas
  // Western Tropical cusps - Lahiri ayanamsha (or KP cusps + (kpAy - lahiriAy)) gives Lahiri Placidus.
  // We extract Lahiri Placidus cusps cleanly from KP cusps if kp/lahiri ayanamsha known, or independent reference!
  const lahiriAyDeg =
    finiteOrNull(vedicFrame?.ayanamshaValueDegrees ?? vedicFrame?.ayanamsha?.valueDegrees) ??
    instant.astronomy.lahiriAyanamsaApproxDeg;
  const kpAyDeg =
    finiteOrNull(kpFrame?.ayanamsha?.valueDegrees) ??
    instant.astronomy.kpAyanamsaApproxDeg;

  let placidusSiderealCuspsDeg: number[] | null = null;
  if (kpFrame && Array.isArray(kpFrame.cusps) && kpFrame.cusps.length === 12) {
    const rawKp = kpFrame.cusps.map((c) =>
      finiteOrNull(c.cusp_degree ?? c.absolute_degree ?? c.degree ?? c.longitude ?? c.abs_pos)
    );
    if (rawKp.every((v): v is number => v !== null)) {
      const ayDiff = kpAyDeg - lahiriAyDeg;
      placidusSiderealCuspsDeg = rawKp.map((d) => normalizeAngle360(d + ayDiff));
    }
  } else if (westernFrame && Array.isArray(westernFrame.houses) && westernFrame.houses.length === 12) {
    const rawTrop = westernFrame.houses.map((h) =>
      finiteOrNull(h.abs_pos ?? h.absolute_degree ?? h.degree ?? h.cusp_degree ?? h.longitude)
    );
    if (rawTrop.every((v): v is number => v !== null)) {
      placidusSiderealCuspsDeg = rawTrop.map((d) => normalizeAngle360(d - lahiriAyDeg));
    }
  }

  const placidusSiderealMcDeg = placidusSiderealCuspsDeg ? placidusSiderealCuspsDeg[9] : null;
  const sripatiBhavaMadhyasDeg = [...indepRef.sripatiLahiriBhavaMadhyasDeg];
  const sripatiSandhisDeg = indepRef.sripatiLahiriSandhisDeg.map((s) => ({ ...s }));

  const houseGeoMissing: string[] = [];
  if (ascSignIndex === null) houseGeoMissing.push('wholeSignAscSignIndex');
  if (!placidusSiderealCuspsDeg) houseGeoMissing.push('placidusSiderealCuspsDeg');

  const houseGeometry: ResolvedHouseGeometryInput = {
    wholeSignAscSignIndex: ascSignIndex,
    wholeSignCuspsDeg,
    sripatiBhavaMadhyasDeg,
    sripatiSandhisDeg,
    placidusSiderealCuspsDeg,
    placidusSiderealMcDeg,
    placidusPolarCircleFallbackApplied: indepRef.placidusPolarCircleFallbackApplied,
    providerBhavaChalitCompatibleWithSripati:
      bhavaChalitFrame?.methodologyAudit?.compatibleWithIntendedClassicalMethodology ?? null,
    missingFields: houseGeoMissing,
  };

  // Pre-index lookup tables for planets across frames
  const vedicPlanetByName = new Map<string, Record<string, unknown>>();
  for (const p of vedicFrame?.planets ?? []) {
    const name = normalizeBodyName(p.name ?? p.planet ?? p.raw_name);
    if (name && !vedicPlanetByName.has(name)) vedicPlanetByName.set(name, p);
  }

  const westPlanetByName = new Map<string, Record<string, unknown>>();
  for (const p of westernFrame?.planets ?? []) {
    const name = normalizeBodyName(p.name ?? p.id);
    if (name && !westPlanetByName.has(name)) westPlanetByName.set(name, p);
  }

  const telBodies = telemetryFrame?.bodies ?? {};
  const telBodyByName = new Map<string, Record<string, unknown>>();
  for (const [k, v] of Object.entries(telBodies)) {
    const name = normalizeBodyName(k);
    const obj = asObj(v);
    if (name && obj) telBodyByName.set(name, obj);
  }

  // Pre-index divisional chart signs (D1, D2, D3, D7, D9, D12, D30)
  const saptavargaDivs = ['D1', 'D2', 'D3', 'D7', 'D9', 'D12', 'D30'] as const;
  const divSignLookup = new Map<string, Map<string, number>>();
  for (const div of saptavargaDivs) {
    const map = new Map<string, number>();
    const chart = findDivisionChart(vedicFrame?.vargas?.chartsByDivision, div);
    const list = chart && asObjArr(chart.planets).length > 0 ? asObjArr(chart.planets) : div === 'D1' ? vedicFrame?.planets ?? [] : [];
    for (const p of list) {
      const name = normalizeBodyName(p.name ?? p.planet ?? p.raw_name);
      const sIdx = resolveSignIndexFromEntry(p);
      if (name && sIdx !== null && !map.has(name)) {
        map.set(name, sIdx);
      }
    }
    divSignLookup.set(div, map);
  }

  // Resolve planets
  const planets: Record<string, ResolvedPlanetInput> = {};
  for (const body of TRACKED_BODIES) {
    const isClassical7 = (CLASSICAL_STRENGTH_PLANETS as readonly string[]).includes(body);
    const isNode = body === 'Rahu' || body === 'Ketu';
    const vp = vedicPlanetByName.get(body);
    const wp = westPlanetByName.get(body);
    const tp = telBodyByName.get(body);

    const rawSidLon = finiteOrNull(
      vp?.absolute_degree ??
        vp?.degree ??
        vp?.longitude ??
        vp?.longitude_deg ??
        tp?.longitude ??
        tp?.longitude_deg ??
        tp?.abs_pos ??
        tp?.absolute_degree
    );
    const siderealLonDeg = rawSidLon !== null ? normalizeAngle360(rawSidLon) : null;
    const rawTropLon = finiteOrNull(wp?.abs_pos ?? wp?.absolute_degree ?? wp?.degree ?? wp?.longitude);
    const tropicalLonDeg = rawTropLon !== null ? normalizeAngle360(rawTropLon) : null;

    const signIndex =
      siderealLonDeg !== null
        ? Math.floor(siderealLonDeg / 30) % 12
        : resolveSignIndexFromEntry(vp);
    const degreeInSignDeg = siderealLonDeg !== null ? siderealLonDeg % 30 : null;

    const wholeSignHouse =
      signIndex !== null && ascSignIndex !== null
        ? ((signIndex - ascSignIndex + 12) % 12) + 1
        : null;

    let sripatiHouse: number | null = null;
    if (siderealLonDeg !== null) {
      const matched = sripatiSandhisDeg.find((s) =>
        circularIntervalContainsDeg(s.start, s.end, siderealLonDeg)
      );
      sripatiHouse = matched ? matched.house : null;
    }

    let placidusHouse: number | null = null;
    if (siderealLonDeg !== null && placidusSiderealCuspsDeg) {
      for (let i = 0; i < 12; i++) {
        if (
          circularIntervalContainsDeg(
            placidusSiderealCuspsDeg[i],
            placidusSiderealCuspsDeg[(i + 1) % 12],
            siderealLonDeg
          )
        ) {
          placidusHouse = i + 1;
          break;
        }
      }
    }

    const eclipticLatitudeDeg = finiteOrNull(
      tp?.latitude_deg ?? tp?.latitude ?? vp?.latitude_deg ?? vp?.latitude
    );
    const declinationDeg = finiteOrNull(
      tp?.declination_deg ?? tp?.declination ?? vp?.declination_deg ?? vp?.declination
    );
    const speedDegPerDay = finiteOrNull(
      tp?.speed_deg_per_day ?? tp?.speed ?? vp?.speed_deg_per_day ?? vp?.speed
    );

    const rawRetro = vp?.is_retrograde ?? vp?.isRetrograde ?? tp?.is_retrograde;
    const isRetrograde = typeof rawRetro === 'boolean' ? rawRetro : null;

    let meanMotionStatus: ResolvedPlanetInput['meanMotionStatus'] = 'unknown';
    if (isNode) {
      meanMotionStatus = 'mean_retrograde_node';
    } else if (speedDegPerDay !== null && Math.abs(speedDegPerDay) <= 0.05) {
      meanMotionStatus = 'stationary';
    } else if (isRetrograde === true || (speedDegPerDay !== null && speedDegPerDay < 0)) {
      meanMotionStatus = 'retrograde';
    } else if (isRetrograde === false || (speedDegPerDay !== null && speedDegPerDay > 0.05)) {
      meanMotionStatus = 'direct';
    }

    const divisionalSigns: ResolvedPlanetInput['divisionalSigns'] = {};
    for (const div of saptavargaDivs) {
      const divMap = divSignLookup.get(div);
      const fromProvider = divMap?.get(body);
      if (fromProvider !== undefined) {
        divisionalSigns[div] = fromProvider;
      } else if (siderealLonDeg !== null && div !== 'D1') {
        // Fallback deterministic BPHS Varga sign ONLY if D1 longitude is present?
        // Wait: preserve strict provenance! Only record provider-resolved divisional signs in inputResolver
        // unless explicitly flagged; let's check D1 directly from signIndex and keep missing vargas explicit!
        void getVargaSignIndex;
      } else if (div === 'D1' && signIndex !== null) {
        divisionalSigns.D1 = signIndex;
      }
    }

    const missingFields: string[] = [];
    if (siderealLonDeg === null) missingFields.push('siderealLonDeg');
    if (eclipticLatitudeDeg === null) missingFields.push('eclipticLatitudeDeg');
    if (declinationDeg === null) missingFields.push('declinationDeg');
    if (speedDegPerDay === null) missingFields.push('speedDegPerDay');
    for (const div of saptavargaDivs) {
      if (divisionalSigns[div] === undefined) missingFields.push(`divisionalSign:${div}`);
    }

    planets[body] = {
      planet: body,
      isClassical7,
      isNode,
      siderealLonDeg,
      tropicalLonDeg,
      signIndex,
      degreeInSignDeg,
      wholeSignHouse,
      sripatiHouse,
      placidusHouse,
      eclipticLatitudeDeg,
      declinationDeg,
      speedDegPerDay,
      isRetrograde,
      meanMotionStatus,
      divisionalSigns,
      missingFields,
    };
  }

  // Panchadha Maitri resolution
  const localModules = isLayerB ? source.localModules : source.natalInvariant.localModules;
  const existingPm = asObj(localModules?.panchadhaMaitri?.data) as unknown as PanchadhaMaitriResult | null;
  const computedPm = existingPm?.valid ? existingPm : computePanchadhaMaitri(vedicFrame);
  const panchadhaMaitriAvailable = Boolean(computedPm?.valid && computedPm.matrix);

  // Temporal resolution
  const temporal = resolveTemporalStrengthContext(instant, vedicFrame);

  // Lunar-solar phase resolution
  const sunLon = planets.Sun?.siderealLonDeg ?? null;
  const moonLon = planets.Moon?.siderealLonDeg ?? null;
  let lunarElongationDeg: number | null = null;
  let paksha: 'shukla' | 'krishna' | null = null;
  if (sunLon !== null && moonLon !== null) {
    lunarElongationDeg = shortestCircularArcDeg(moonLon, sunLon);
    const forward = normalizeDeg(moonLon - sunLon);
    paksha = forward < 180 ? 'shukla' : 'krishna';
  }

  const availabilityByComponent = buildInputAvailabilityAudit({
    temporal,
    ascendantSiderealLon: ascendantSiderealLonDeg,
    planets,
    houseGeometry,
    panchadhaMaitriAvailable,
    lunarSolarPhaseAvailable: lunarElongationDeg !== null,
  });

  const calcConv = isLayerB
    ? source.calculationConventions
    : 'calculationConventions' in source
    ? source.calculationConventions
    : null;

  return {
    schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
    chartFingerprint: instant.inputFingerprint,
    recalculationVersion:
      ('recalculationVersion' in source ? source.recalculationVersion : null) ?? null,
    sourceLayerSchemaVersion:
      ('sourceSchemaVersion' in source ? source.sourceSchemaVersion : undefined) ??
      ('schemaVersion' in source ? source.schemaVersion : undefined) ??
      'unknown',
    ayanamsha: {
      vedicLabel: vedicFrame?.ayanamshaLabel ?? vedicFrame?.ayanamsha?.name ?? 'Lahiri',
      vedicValueDeg: lahiriAyDeg,
      kpLabel: kpFrame?.ayanamsha?.name ?? 'KP',
      kpValueDeg: kpAyDeg,
    },
    nodeConvention: {
      requested: calcConv?.nodeConvention?.requested ?? instant.input.nodeConvention,
      vedicObserved: calcConv?.nodeConvention?.vedicObserved ?? vedicFrame?.nodeType ?? instant.input.nodeConvention,
      isExplicitOnProvider: calcConv?.nodeConvention?.isExplicitOnProvider ?? false,
    },
    temporal,
    ascendant: {
      siderealLonDeg: ascendantSiderealLonDeg,
      tropicalLonDeg: ascendantTropicalLonDeg,
      signIndex: ascSignIndex,
      degreeInSignDeg: ascDegreeInSign,
    },
    planets,
    houseGeometry,
    panchadhaMaitriAvailable,
    panchadhaMaitriSource: existingPm?.valid
      ? 'localModules.panchadhaMaitri'
      : computedPm?.valid
      ? 'computed:localVedicMath.computePanchadhaMaitri'
      : null,
    panchadhaMaitriMatrix: computedPm?.matrix
      ? (computedPm.matrix as unknown as Record<
          string,
          Record<string, { compoundScore: number; compoundRelation: string }>
        >)
      : null,
    lunarSolarPhase: {
      available: lunarElongationDeg !== null,
      sunSiderealLonDeg: sunLon,
      moonSiderealLonDeg: moonLon,
      lunarElongationDeg,
      paksha,
    },
    availabilityByComponent,
    limitations,
  };
}
