/**
 * Time Tracker — Pure-TS Intraday Astronomical & Panchang Engine (Checkpoint 1)
 *
 * Strictly zero `node:*` imports. Safe for Vite browser bundles, Express 5, and
 * Cloudflare Workers.
 *
 * Capabilities:
 * - NOAA / Meeus astronomical Sunrise, Sunset & Solar Noon (-0.833° refraction)
 * - Polar latitude guardrooms (never throws at midnight sun / polar night)
 * - Historical & future IANA Timezone + DST resolution via `Intl.DateTimeFormat`
 * - Vedic Solar Day (Sunrise -> Next Sunrise) with Pre-Sunrise rollback
 * - 24 unequal Planetary Horas (12 diurnal + 12 nocturnal, Chaldean order)
 * - Rahu Kaal, Yamaganda, Gulika Kalam, and Abhijit Muhurta (with Wednesday note)
 * - Deterministic Sidereal Lahiri positions (Meeus high-precision Sun/Moon + Schlyter planets)
 * - Intraday 24h boundary transition detection (Moon Nakshatra/Pada, Tithi, Lagna shifts)
 */

import type {
  IntradayDayBundle,
  IntradayKalaWindow,
  IntradayPanchangSnapshot,
  IntradayProvenance,
  IntradayTransitionEvent,
  PlanetaryHoraBlock,
  SunriseSunsetResult,
  VedicSolarDayContext,
} from '../../../lib/timeTrackerTypes';

export const INTRA_ASTRONOMY_PROVENANCE: IntradayProvenance = 'local_astronomical_ephemeris';
export const INTRA_ASTRONOMY_DISCLOSURE =
  'Computed locally with NOAA/Meeus solar-lunar astronomy & Lahiri ephemeris. Formal T07 Muhurta verification requires provider_series_exact.';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const DAY_MS = 86_400_000;

export const VEDIC_SIGNS = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

export const VEDIC_NAKSHATRAS = [
  'Ashwini',
  'Bharani',
  'Krittika',
  'Rohini',
  'Mrigashira',
  'Ardra',
  'Punarvasu',
  'Pushya',
  'Ashlesha',
  'Magha',
  'Purva Phalguni',
  'Uttara Phalguni',
  'Hasta',
  'Chitra',
  'Swati',
  'Vishakha',
  'Anuradha',
  'Jyeshtha',
  'Mula',
  'Purva Ashadha',
  'Uttara Ashadha',
  'Shravana',
  'Dhanishta',
  'Shatabhisha',
  'Purva Bhadrapada',
  'Uttara Bhadrapada',
  'Revati',
] as const;

const VIMSHOTTARI_LORDS = [
  'Ketu',
  'Venus',
  'Sun',
  'Moon',
  'Mars',
  'Rahu',
  'Jupiter',
  'Saturn',
  'Mercury',
] as const;

const TITHI_NAMES_15 = [
  'Pratipada',
  'Dwitiya',
  'Tritiya',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dwadashi',
  'Trayodashi',
  'Chaturdashi',
] as const;

const NITYA_YOGA_NAMES = [
  'Vishkambha',
  'Priti',
  'Ayushman',
  'Saubhagya',
  'Shobhana',
  'Atiganda',
  'Sukarma',
  'Dhriti',
  'Shoola',
  'Ganda',
  'Vriddhi',
  'Dhruva',
  'Vyaghata',
  'Harshana',
  'Vajra',
  'Siddhi',
  'Vyatipata',
  'Variyan',
  'Parigha',
  'Shiva',
  'Siddha',
  'Sadhya',
  'Shubha',
  'Shukla',
  'Brahma',
  'Indra',
  'Vaidhriti',
] as const;

const MOVABLE_KARANAS = [
  'Bava',
  'Balava',
  'Kaulava',
  'Taitila',
  'Garaja',
  'Vanija',
  'Vishti',
] as const;

// Matches server/services/v2Engine/canonicalStrength/strengthVerification.ts
export const CHALDEAN_HORA_ORDER = [
  'Saturn',
  'Jupiter',
  'Mars',
  'Sun',
  'Venus',
  'Mercury',
  'Moon',
] as const;

export const VEDIC_WEEKDAYS = [
  { weekdayIndex0Sun6Sat: 0, weekdayName: 'Sunday', sanskritVara: 'Ravivara', ruler: 'Sun' },
  { weekdayIndex0Sun6Sat: 1, weekdayName: 'Monday', sanskritVara: 'Somavara', ruler: 'Moon' },
  { weekdayIndex0Sun6Sat: 2, weekdayName: 'Tuesday', sanskritVara: 'Mangalavara', ruler: 'Mars' },
  { weekdayIndex0Sun6Sat: 3, weekdayName: 'Wednesday', sanskritVara: 'Budhavara', ruler: 'Mercury' },
  { weekdayIndex0Sun6Sat: 4, weekdayName: 'Thursday', sanskritVara: 'Guruvara', ruler: 'Jupiter' },
  { weekdayIndex0Sun6Sat: 5, weekdayName: 'Friday', sanskritVara: 'Shukravara', ruler: 'Venus' },
  { weekdayIndex0Sun6Sat: 6, weekdayName: 'Saturday', sanskritVara: 'Shanivara', ruler: 'Saturn' },
] as const;

const HORA_PLAIN_THEMES: Record<string, string> = {
  Sun: 'Visibility, leadership & decisive clarity',
  Moon: 'Quiet reflection, care & adaptability',
  Mars: 'Direct action, momentum & focused effort',
  Mercury: 'Conversations, writing & analytical sorting',
  Jupiter: 'Mentorship, study & expansive decisions',
  Venus: 'Harmony, creative craft & relationship warmth',
  Saturn: 'Deep discipline, boundaries & long-term structure',
};

// 1-indexed 8th-part segments of diurnal span by weekdayIndex (0=Sun..6=Sat)
const RAHU_KAAL_PART: readonly number[] = [8, 2, 7, 5, 6, 4, 3];
const YAMAGANDA_PART: readonly number[] = [5, 4, 3, 2, 1, 7, 6];
const GULIKA_PART: readonly number[] = [7, 6, 5, 4, 3, 2, 1];

export function normalizeDeg(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

export function circularDeltaDeg(a: number, b: number): number {
  let d = normalizeDeg(a) - normalizeDeg(b);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export function julianDayFromUtcMs(utcMs: number): number {
  return utcMs / DAY_MS + 2440587.5;
}

export function utcMsFromJulianDay(jd: number): number {
  return (jd - 2440587.5) * DAY_MS;
}

export function getLahiriAyanamsaDeg(jd: number): number {
  const t = (jd - 2451545.0) / 36525.0;
  return 23.857092 + 1.39697128 * t - 0.0003088 * t * t;
}

function getDtfParts(utcMs: number, ianaTimezone: string): Intl.DateTimeFormatPart[] {
  const safeTz = ianaTimezone || 'UTC';
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: safeTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      weekday: 'short',
      timeZoneName: 'shortOffset',
    }).formatToParts(new Date(utcMs));
  } catch {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      weekday: 'short',
      timeZoneName: 'shortOffset',
    }).formatToParts(new Date(utcMs));
  }
}

const WEEKDAY_SHORT_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export interface IanaDateTimeParts {
  dateLocalIso: string;
  timeLocalHHMMSS: string;
  timeLocalHHMM: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekdayIndex0Sun6Sat: number;
  utcOffsetMinutes: number;
  utcOffsetHours: number;
}

/**
 * Resolves exact historical/future local wall clock & UTC offset for any instant
 * using the platform's IANA tzdata (`Intl.DateTimeFormat`).
 */
export function resolveIanaDateTimeParts(utcMs: number, ianaTimezone: string): IanaDateTimeParts {
  const parts = getDtfParts(utcMs, ianaTimezone);
  const byType = new Map<string, string>();
  for (const p of parts) {
    byType.set(p.type, p.value);
  }
  const year = Number(byType.get('year') || '2026');
  const month = Number(byType.get('month') || '1');
  const day = Number(byType.get('day') || '1');
  const rawHour = Number(byType.get('hour') || '0');
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(byType.get('minute') || '0');
  const second = Number(byType.get('second') || '0');
  const weekdayStr = byType.get('weekday') || 'Sun';
  const weekdayIndex0Sun6Sat =
    WEEKDAY_SHORT_MAP[weekdayStr] ?? new Date(utcMs).getUTCDay();

  // Exact offset via wall-clock vs UTC comparison (safe across half-hour zones like +05:30 and historical pre-1970 offsets)
  const localWallAsUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  const utcSecondsMs = Math.floor(utcMs / 1000) * 1000;
  const utcOffsetMinutes = Math.round((localWallAsUtcMs - utcSecondsMs) / 60_000);

  const pad2 = (n: number) => String(n).padStart(2, '0');
  return {
    dateLocalIso: `${year}-${pad2(month)}-${pad2(day)}`,
    timeLocalHHMMSS: `${pad2(hour)}:${pad2(minute)}:${pad2(second)}`,
    timeLocalHHMM: `${pad2(hour)}:${pad2(minute)}`,
    year,
    month,
    day,
    hour,
    minute,
    second,
    weekdayIndex0Sun6Sat,
    utcOffsetMinutes,
    utcOffsetHours: Number((utcOffsetMinutes / 60).toFixed(4)),
  };
}

/**
 * Converts a local `YYYY-MM-DD` + `HH:MM:SS` in an IANA timezone to exact UTC ms
 * via fixed-point iteration so DST boundaries resolve accurately.
 */
export function localDateTimeToUtcMs(
  dateLocalIso: string,
  timeLocalStr: string,
  ianaTimezone: string
): number {
  const [y, m, d] = dateLocalIso.split('-').map(Number);
  const [hh = 0, mm = 0, ss = 0] = timeLocalStr.split(':').map(Number);
  const wallUtcGuess = Date.UTC(y || 2026, (m || 1) - 1, d || 1, hh, mm, ss);
  let utcMs = wallUtcGuess;
  for (let i = 0; i < 4; i++) {
    const resolved = resolveIanaDateTimeParts(utcMs, ianaTimezone);
    const resolvedWallMs = Date.UTC(
      resolved.year,
      resolved.month - 1,
      resolved.day,
      resolved.hour,
      resolved.minute,
      resolved.second
    );
    const diff = wallUtcGuess - resolvedWallMs;
    utcMs += diff;
    if (Math.abs(diff) < 1000) break;
  }
  return utcMs;
}

export function shiftLocalDateIso(dateIso: string, deltaDays: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const ms = Date.UTC(y, m - 1, d) + deltaDays * DAY_MS;
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Evaluates whether DST is currently observed at `utcMs` compared to standard winter baseline
 * (minimum offset between Jan 1 and Jul 1 of that year).
 */
export function isIanaDstActive(utcMs: number, ianaTimezone: string): boolean {
  const cur = resolveIanaDateTimeParts(utcMs, ianaTimezone);
  const jan1 = resolveIanaDateTimeParts(Date.UTC(cur.year, 0, 1, 12, 0, 0), ianaTimezone);
  const jul1 = resolveIanaDateTimeParts(Date.UTC(cur.year, 6, 1, 12, 0, 0), ianaTimezone);
  const stdOffset = Math.min(jan1.utcOffsetMinutes, jul1.utcOffsetMinutes);
  const maxOffset = Math.max(jan1.utcOffsetMinutes, jul1.utcOffsetMinutes);
  return maxOffset > stdOffset && cur.utcOffsetMinutes > stdOffset;
}

/**
 * NOAA Solar Calculator equations for sunrise, sunset & solar noon.
 * Standard solar depression angle: 90.833° (includes -0.833° refraction + solar disc radius).
 */
function computeSolarCycleNoaaRaw(
  dateLocalIso: string,
  latitude: number,
  longitude: number,
  ianaTimezone: string
): {
  sunriseUtcMs: number | null;
  sunsetUtcMs: number | null;
  solarNoonUtcMs: number;
  polarCondition: 'normal' | 'midnight_sun' | 'polar_night';
} {
  // Reference local noon on `dateLocalIso`
  const noonUtcMs = localDateTimeToUtcMs(dateLocalIso, '12:00:00', ianaTimezone);

  // Two-pass NOAA refinement so equation-of-time & solar declination evaluate near actual event
  const calcsolarAtJd = (jd: number) => {
    const t = (jd - 2451545.0) / 36525.0;
    const L0 = normalizeDeg(280.46646 + t * (36000.76983 + 0.0003032 * t));
    const M = normalizeDeg(357.52911 + t * (35999.05029 - 0.0001537 * t));
    const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
    const Mrad = M * DEG_TO_RAD;
    const sunEqCtr =
      Math.sin(Mrad) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
      Math.sin(2 * Mrad) * (0.019993 - 0.000101 * t) +
      Math.sin(3 * Mrad) * 0.000289;
    const sunTrueLon = L0 + sunEqCtr;
    const omega = (125.04 - 1934.136 * t) * DEG_TO_RAD;
    const sunAppLon = sunTrueLon - 0.00569 - 0.00478 * Math.sin(omega);

    const meanObliq =
      23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
    const obliqCorr = meanObliq + 0.00256 * Math.cos(omega);

    const declRad = Math.asin(
      Math.sin(obliqCorr * DEG_TO_RAD) * Math.sin(sunAppLon * DEG_TO_RAD)
    );
    const y = Math.tan((obliqCorr / 2) * DEG_TO_RAD) ** 2;
    const l0Rad = L0 * DEG_TO_RAD;
    const eqOfTimeMin =
      4 *
      RAD_TO_DEG *
      (y * Math.sin(2 * l0Rad) -
        2 * e * Math.sin(Mrad) +
        4 * e * y * Math.sin(Mrad) * Math.cos(2 * l0Rad) -
        0.5 * y * y * Math.sin(4 * l0Rad) -
        1.25 * e * e * Math.sin(2 * Mrad));

    return { declRad, eqOfTimeMin };
  };

  // Base UT midnight on that local calendar date
  const [yr, mo, dy] = dateLocalIso.split('-').map(Number);
  const utcMidnightMs = Date.UTC(yr, mo - 1, dy, 0, 0, 0);

  // Approx solar noon UT minutes = 720 - 4*longitude - eqOfTime
  const jdApproxNoon = julianDayFromUtcMs(noonUtcMs);
  const { eqOfTimeMin: eotNoon } = calcsolarAtJd(jdApproxNoon);
  const solarNoonMinUt = 720 - 4 * longitude - eotNoon;
  const solarNoonUtcMs = utcMidnightMs + solarNoonMinUt * 60_000;

  const latClamped = Math.max(-89.9, Math.min(89.9, latitude));
  const latRad = latClamped * DEG_TO_RAD;
  const zenithRad = 90.833 * DEG_TO_RAD;

  const solveEdge = (isSunrise: boolean): { ms: number | null; polar: 'normal' | 'midnight_sun' | 'polar_night' } => {
    let estimateMs = solarNoonUtcMs + (isSunrise ? -6 : 6) * 3600_000;
    for (let iter = 0; iter < 3; iter++) {
      const { declRad, eqOfTimeMin } = calcsolarAtJd(julianDayFromUtcMs(estimateMs));
      const cosHa =
        Math.cos(zenithRad) / (Math.cos(latRad) * Math.cos(declRad)) -
        Math.tan(latRad) * Math.tan(declRad);

      if (cosHa > 1) {
        return { ms: null, polar: 'polar_night' };
      }
      if (cosHa < -1) {
        return { ms: null, polar: 'midnight_sun' };
      }

      const haDeg = Math.acos(cosHa) * RAD_TO_DEG;
      const deltaLonDeg = isSunrise ? longitude + haDeg : longitude - haDeg;
      const minUt = 720 - 4 * deltaLonDeg - eqOfTimeMin;
      estimateMs = utcMidnightMs + minUt * 60_000;
    }
    return { ms: estimateMs, polar: 'normal' };
  };

  const sr = solveEdge(true);
  const ss = solveEdge(false);

  if (sr.polar !== 'normal') {
    return {
      sunriseUtcMs: null,
      sunsetUtcMs: null,
      solarNoonUtcMs,
      polarCondition: sr.polar,
    };
  }
  if (ss.polar !== 'normal') {
    return {
      sunriseUtcMs: null,
      sunsetUtcMs: null,
      solarNoonUtcMs,
      polarCondition: ss.polar,
    };
  }

  return {
    sunriseUtcMs: sr.ms,
    sunsetUtcMs: ss.ms,
    solarNoonUtcMs,
    polarCondition: 'normal',
  };
}

export function computeSunriseSunsetForDate(
  dateLocalIso: string,
  latitude: number,
  longitude: number,
  ianaTimezone: string
): SunriseSunsetResult {
  const noonUtcMs = localDateTimeToUtcMs(dateLocalIso, '12:00:00', ianaTimezone);
  const noonParts = resolveIanaDateTimeParts(noonUtcMs, ianaTimezone);

  const todayRaw = computeSolarCycleNoaaRaw(dateLocalIso, latitude, longitude, ianaTimezone);
  const prevRaw = computeSolarCycleNoaaRaw(
    shiftLocalDateIso(dateLocalIso, -1),
    latitude,
    longitude,
    ianaTimezone
  );
  const nextRaw = computeSolarCycleNoaaRaw(
    shiftLocalDateIso(dateLocalIso, 1),
    latitude,
    longitude,
    ianaTimezone
  );

  const formatLocalClock = (utcMs: number | null) =>
    utcMs !== null ? resolveIanaDateTimeParts(utcMs, ianaTimezone).timeLocalHHMMSS : null;

  const dayLengthMinutes =
    todayRaw.sunriseUtcMs !== null && todayRaw.sunsetUtcMs !== null
      ? Number(((todayRaw.sunsetUtcMs - todayRaw.sunriseUtcMs) / 60_000).toFixed(2))
      : null;
  const nightLengthMinutes =
    todayRaw.sunsetUtcMs !== null && nextRaw.sunriseUtcMs !== null
      ? Number(((nextRaw.sunriseUtcMs - todayRaw.sunsetUtcMs) / 60_000).toFixed(2))
      : null;

  return {
    dateLocalIso,
    ianaTimezone,
    utcOffsetHours: noonParts.utcOffsetHours,
    isDstActive: isIanaDstActive(noonUtcMs, ianaTimezone),
    sunriseUtcIso: todayRaw.sunriseUtcMs ? new Date(todayRaw.sunriseUtcMs).toISOString() : null,
    sunsetUtcIso: todayRaw.sunsetUtcMs ? new Date(todayRaw.sunsetUtcMs).toISOString() : null,
    nextSunriseUtcIso: nextRaw.sunriseUtcMs ? new Date(nextRaw.sunriseUtcMs).toISOString() : null,
    prevSunsetUtcIso: prevRaw.sunsetUtcMs ? new Date(prevRaw.sunsetUtcMs).toISOString() : null,
    sunriseLocalTime: formatLocalClock(todayRaw.sunriseUtcMs),
    sunsetLocalTime: formatLocalClock(todayRaw.sunsetUtcMs),
    solarNoonLocalTime: formatLocalClock(todayRaw.solarNoonUtcMs),
    dayLengthMinutes,
    nightLengthMinutes,
    polarCondition: todayRaw.polarCondition,
    civilWeekdayIndex: noonParts.weekdayIndex0Sun6Sat,
    civilWeekdayName: VEDIC_WEEKDAYS[noonParts.weekdayIndex0Sun6Sat].weekdayName,
  };
}

export function getExpectedHoraLord(
  vedicWeekdayIndex0Sun6Sat: number,
  horaIndex1To24: number
): string {
  const dayRuler = VEDIC_WEEKDAYS[vedicWeekdayIndex0Sun6Sat].ruler;
  const startPos = CHALDEAN_HORA_ORDER.indexOf(dayRuler as (typeof CHALDEAN_HORA_ORDER)[number]);
  return CHALDEAN_HORA_ORDER[(startPos + (horaIndex1To24 - 1)) % 7];
}

/**
 * Computes Meeus Sun + Moon Tropical & Sidereal Lahiri longitudes plus exact
 * Lahiri Ascendant for any UTC timestamp + geographic coordinates.
 */
export function computeMeeusSunMoonAndLagnaAtUtcMs(
  utcMs: number,
  latitude: number,
  longitude: number
): {
  julianDayUt: number;
  lahiriDeg: number;
  tropicalSunLonDeg: number;
  tropicalMoonLonDeg: number;
  siderealSunLonDeg: number;
  siderealMoonLonDeg: number;
  siderealLagnaDeg: number;
} {
  const jd = julianDayFromUtcMs(utcMs);
  const t = (jd - 2451545.0) / 36525.0;
  const lahiriDeg = getLahiriAyanamsaDeg(jd);

  // Meeus Solar longitude (~0.01 deg)
  const L0 = normalizeDeg(280.46646 + 36000.76983 * t + 0.0003032 * t * t);
  const M = normalizeDeg(357.52911 + 35999.05029 * t - 0.0001537 * t * t);
  const Mrad = M * DEG_TO_RAD;
  const C =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(Mrad) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * Mrad) +
    0.000289 * Math.sin(3 * Mrad);
  const omega = (125.04 - 1934.136 * t) * DEG_TO_RAD;
  const tropicalSunLonDeg = normalizeDeg(L0 + C - 0.00569 - 0.00478 * Math.sin(omega));

  // Meeus Lunar longitude (principal periodic terms, ~0.05 deg)
  const Lp = normalizeDeg(218.3164477 + 481267.88123421 * t - 0.0015786 * t * t);
  const D = normalizeDeg(297.8501921 + 445267.1114034 * t - 0.0018819 * t * t);
  const Mp = normalizeDeg(134.9633964 + 477198.8675055 * t + 0.0087414 * t * t);
  const F = normalizeDeg(93.272095 + 483202.0175233 * t - 0.0036539 * t * t);
  const Drad = D * DEG_TO_RAD;
  const Mprad = Mp * DEG_TO_RAD;
  const Frad = F * DEG_TO_RAD;
  const moonDelta =
    6.288774 * Math.sin(Mprad) +
    1.274027 * Math.sin(2 * Drad - Mprad) +
    0.658314 * Math.sin(2 * Drad) +
    0.213618 * Math.sin(2 * Mprad) -
    0.185116 * Math.sin(Mrad) -
    0.114332 * Math.sin(2 * Frad) +
    0.058793 * Math.sin(2 * Drad - 2 * Mprad) +
    0.057066 * Math.sin(2 * Drad - Mrad - Mprad) +
    0.053322 * Math.sin(2 * Drad + Mprad) +
    0.045758 * Math.sin(2 * Drad - Mrad) -
    0.040923 * Math.sin(Mrad - Mprad) -
    0.03472 * Math.sin(Drad) -
    0.030383 * Math.sin(Mrad + Mprad);
  const tropicalMoonLonDeg = normalizeDeg(Lp + moonDelta - 0.00478 * Math.sin(omega));

  // Obliquity + Sidereal time + Ascendant
  const epsDeg = 23.4392911 - 0.01300416 * t;
  const eps = epsDeg * DEG_TO_RAD;
  const gmstDeg = normalizeDeg(
    280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * t * t - (t * t * t) / 38710000
  );
  const ramcRad = normalizeDeg(gmstDeg + longitude) * DEG_TO_RAD;
  const latRad = Math.max(-66, Math.min(66, latitude)) * DEG_TO_RAD;
  const ascRad = Math.atan2(
    Math.cos(ramcRad),
    -(Math.sin(ramcRad) * Math.cos(eps) + Math.tan(latRad) * Math.sin(eps))
  );
  const tropAscDeg = normalizeDeg(ascRad * RAD_TO_DEG);

  return {
    julianDayUt: jd,
    lahiriDeg,
    tropicalSunLonDeg,
    tropicalMoonLonDeg,
    siderealSunLonDeg: normalizeDeg(tropicalSunLonDeg - lahiriDeg),
    siderealMoonLonDeg: normalizeDeg(tropicalMoonLonDeg - lahiriDeg),
    siderealLagnaDeg: normalizeDeg(tropAscDeg - lahiriDeg),
  };
}

export function computePanchangAtUtcMs(
  utcMs: number,
  latitude: number,
  longitude: number
): IntradayPanchangSnapshot {
  const { siderealSunLonDeg, siderealMoonLonDeg, siderealLagnaDeg } =
    computeMeeusSunMoonAndLagnaAtUtcMs(utcMs, latitude, longitude);

  const elong = normalizeDeg(siderealMoonLonDeg - siderealSunLonDeg);
  const tithiIndex1To30 = Math.min(30, Math.floor(elong / 12) + 1);
  const paksha: 'Shukla' | 'Krishna' = tithiIndex1To30 <= 15 ? 'Shukla' : 'Krishna';
  const tithiInPaksha = ((tithiIndex1To30 - 1) % 15) + 1;
  const tithiName =
    tithiIndex1To30 === 15
      ? 'Purnima'
      : tithiIndex1To30 === 30
      ? 'Amavasya'
      : `${paksha} ${TITHI_NAMES_15[tithiInPaksha - 1]}`;

  const nakSpan = 360 / 27;
  const padaSpan = nakSpan / 4;
  const moonNakIdx = Math.floor(siderealMoonLonDeg / nakSpan) % 27;
  const moonPada = Math.min(4, Math.floor((siderealMoonLonDeg - moonNakIdx * nakSpan) / padaSpan) + 1);
  const moonSignIndex = Math.floor(siderealMoonLonDeg / 30) % 12;
  const lagnaSignIndex = Math.floor(siderealLagnaDeg / 30) % 12;

  const yogaSum = normalizeDeg(siderealSunLonDeg + siderealMoonLonDeg);
  const yogaIndex1To27 = Math.min(27, Math.floor(yogaSum / nakSpan) + 1);

  const karanaHalfIdx = Math.floor(elong / 6); // 0..59
  let karanaName = 'Bava';
  if (karanaHalfIdx === 0) karanaName = 'Kimstughna';
  else if (karanaHalfIdx === 57) karanaName = 'Shakuni';
  else if (karanaHalfIdx === 58) karanaName = 'Chatushpada';
  else if (karanaHalfIdx === 59) karanaName = 'Naga';
  else karanaName = MOVABLE_KARANAS[(karanaHalfIdx - 1) % 7];

  return {
    tithiIndex1To30,
    tithiName,
    paksha,
    lunarElongationDeg: Number(elong.toFixed(2)),
    moonLonDeg: Number(siderealMoonLonDeg.toFixed(4)),
    sunLonDeg: Number(siderealSunLonDeg.toFixed(4)),
    moonSignIndex,
    moonSign: VEDIC_SIGNS[moonSignIndex],
    moonNakshatraIndex: moonNakIdx,
    moonNakshatra: VEDIC_NAKSHATRAS[moonNakIdx],
    moonNakshatraLord: VIMSHOTTARI_LORDS[moonNakIdx % 9],
    moonPada,
    lagnaSignIndex,
    lagnaSign: VEDIC_SIGNS[lagnaSignIndex],
    lagnaDegreeInSign: Number((siderealLagnaDeg % 30).toFixed(2)),
    yogaIndex1To27,
    yogaName: NITYA_YOGA_NAMES[yogaIndex1To27 - 1],
    karanaName,
  };
}

/**
 * Pure deterministic Sidereal Lahiri positions for all 9 Grahas at any UTC ms.
 * Uses Meeus periodic terms for Sun & Moon and Schlyter/Meeus elements for Mars–Saturn & Mean Node.
 */
export function computeSiderealPlanetsAtUtcMs(utcMs: number): Array<{
  name: 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';
  longitude: number;
  signIndex: number;
  sign: string;
  degreeInSign: number;
  nakshatra: string;
  pada: number;
  dailySpeedDeg: number;
  isRetrograde: boolean;
}> {
  const computeLonSet = (ms: number) => {
    const jd = julianDayFromUtcMs(ms);
    const d = jd - 2451543.5;
    const lahiri = getLahiriAyanamsaDeg(jd);
    const meeus = computeMeeusSunMoonAndLagnaAtUtcMs(ms, 0, 0);

    const solveKepler = (Mdeg: number, e: number): number => {
      const M = normalizeDeg(Mdeg) * DEG_TO_RAD;
      let E = M + e * Math.sin(M) * (1 + e * Math.cos(M));
      for (let k = 0; k < 6; k++) {
        E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      }
      return E;
    };

    const helioXY = (N: number, i: number, w: number, a: number, e: number, M: number) => {
      const E = solveKepler(M, e);
      const xv = a * (Math.cos(E) - e);
      const yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
      const v = Math.atan2(yv, xv);
      const r = Math.hypot(xv, yv);
      const Nrad = N * DEG_TO_RAD;
      const irad = i * DEG_TO_RAD;
      const vw = v + w * DEG_TO_RAD;
      return {
        xh: r * (Math.cos(Nrad) * Math.cos(vw) - Math.sin(Nrad) * Math.sin(vw) * Math.cos(irad)),
        yh: r * (Math.sin(Nrad) * Math.cos(vw) + Math.cos(Nrad) * Math.sin(vw) * Math.cos(irad)),
      };
    };

    const wSun = 282.9404 + 4.70935e-5 * d;
    const eSun = 0.016709 - 1.151e-9 * d;
    const MSun = 356.047 + 0.9856002585 * d;
    const ESun = solveKepler(MSun, eSun);
    const xvS = Math.cos(ESun) - eSun;
    const yvS = Math.sqrt(1 - eSun * eSun) * Math.sin(ESun);
    const lSun = Math.atan2(yvS, xvS) + wSun * DEG_TO_RAD;
    const rSun = Math.hypot(xvS, yvS);
    const xe = -rSun * Math.cos(lSun);
    const ye = -rSun * Math.sin(lSun);

    // Schlyter elements are already in the mean ecliptic/equinox of date; subtract Lahiri directly (no extra precession).
    const siderealGeo = (xh: number, yh: number) =>
      normalizeDeg(Math.atan2(yh - ye, xh - xe) * RAD_TO_DEG - lahiri);

    const me = helioXY(48.3313 + 3.24587e-5 * d, 7.0047 + 5.0e-8 * d, 29.1241 + 1.01444e-5 * d, 0.387098, 0.205635 + 5.59e-10 * d, 168.6562 + 4.0923344368 * d);
    const ve = helioXY(76.6799 + 2.4659e-5 * d, 3.3946 + 2.75e-8 * d, 54.891 + 1.38374e-5 * d, 0.72333, 0.006773 - 1.302e-9 * d, 48.0052 + 1.6021302244 * d);
    const ma = helioXY(49.5574 + 2.11081e-5 * d, 1.8497 - 1.78e-8 * d, 286.5016 + 2.92961e-5 * d, 1.523688, 0.093405 + 2.516e-9 * d, 18.6021 + 0.5240207766 * d);
    const ju = helioXY(100.4542 + 2.76854e-5 * d, 1.303 - 1.557e-7 * d, 273.8777 + 1.64505e-5 * d, 5.20256, 0.048498 + 4.469e-9 * d, 19.895 + 0.0830853001 * d);
    const sa = helioXY(113.6634 + 2.3898e-5 * d, 2.4886 - 1.081e-7 * d, 339.3939 + 2.97661e-5 * d, 9.55475, 0.055546 - 9.499e-9 * d, 316.967 + 0.0334442282 * d);

    const tCent = (jd - 2451545.0) / 36525.0;
    const rahuTrop = normalizeDeg(125.04452 - 1934.136261 * tCent + 0.0020708 * tCent * tCent);
    const rahuSid = normalizeDeg(rahuTrop - lahiri);

    return {
      Sun: meeus.siderealSunLonDeg,
      Moon: meeus.siderealMoonLonDeg,
      Mars: siderealGeo(ma.xh, ma.yh),
      Mercury: siderealGeo(me.xh, me.yh),
      Jupiter: siderealGeo(ju.xh, ju.yh),
      Venus: siderealGeo(ve.xh, ve.yh),
      Saturn: siderealGeo(sa.xh, sa.yh),
      Rahu: rahuSid,
      Ketu: normalizeDeg(rahuSid + 180),
    };
  };

  const now = computeLonSet(utcMs);
  const prev = computeLonSet(utcMs - DAY_MS);
  const names = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;
  const nakSpan = 360 / 27;

  return names.map((name) => {
    const lon = now[name];
    const signIndex = Math.floor(lon / 30) % 12;
    const nakIdx = Math.floor(lon / nakSpan) % 27;
    const pada = Math.min(4, Math.floor((lon - nakIdx * nakSpan) / (nakSpan / 4)) + 1);
    const speed = circularDeltaDeg(lon, prev[name]);
    const isRetrograde = name === 'Rahu' || name === 'Ketu' ? true : name === 'Sun' || name === 'Moon' ? false : speed < 0;
    return {
      name,
      longitude: Number(lon.toFixed(4)),
      signIndex,
      sign: VEDIC_SIGNS[signIndex],
      degreeInSign: Number((lon % 30).toFixed(4)),
      nakshatra: VEDIC_NAKSHATRAS[nakIdx],
      pada,
      dailySpeedDeg: Number(speed.toFixed(4)),
      isRetrograde,
    };
  });
}

function build8PartKala(params: {
  kind: IntradayKalaWindow['kind'];
  label: string;
  category: 'caution' | 'auspicious';
  partIndex1To8: number;
  sunriseMs: number;
  sunsetMs: number;
  targetUtcMs: number;
  ianaTimezone: string;
  note: string;
}): IntradayKalaWindow {
  const segDur = (params.sunsetMs - params.sunriseMs) / 8;
  const startMs = params.sunriseMs + (params.partIndex1To8 - 1) * segDur;
  const endMs = startMs + segDur;
  return {
    kind: params.kind,
    label: params.label,
    category: params.category,
    eighthPartIndex: params.partIndex1To8,
    startUtcIso: new Date(startMs).toISOString(),
    endUtcIso: new Date(endMs).toISOString(),
    startLocalTime: resolveIanaDateTimeParts(startMs, params.ianaTimezone).timeLocalHHMM,
    endLocalTime: resolveIanaDateTimeParts(endMs, params.ianaTimezone).timeLocalHHMM,
    isActive: params.targetUtcMs >= startMs && params.targetUtcMs < endMs,
    isWednesdayException: false,
    note: params.note,
  };
}

function detectIntradayBoundaryCrossings(params: {
  windowStartMs: number;
  windowEndMs: number;
  latitude: number;
  longitude: number;
  ianaTimezone: string;
}): IntradayTransitionEvent[] {
  const { windowStartMs, windowEndMs, latitude, longitude, ianaTimezone } = params;
  const spanMs = Math.max(60_000, windowEndMs - windowStartMs);
  const stepMs = 15 * 60_000; // 15-minute scan, refined via binary search to ~15s
  const events: IntradayTransitionEvent[] = [];

  const bisectBoundary = <T,>(
    aMs: number,
    bMs: number,
    evalFn: (ms: number) => T,
    eqFn: (x: T, y: T) => boolean
  ): { ms: number; after: T } => {
    const startVal = evalFn(aMs);
    let lo = aMs;
    let hi = bMs;
    for (let i = 0; i < 8; i++) {
      const mid = (lo + hi) / 2;
      if (eqFn(evalFn(mid), startVal)) lo = mid;
      else hi = mid;
    }
    return { ms: hi, after: evalFn(hi) };
  };

  let prevMs = windowStartMs;
  let prevP = computePanchangAtUtcMs(prevMs, latitude, longitude);

  for (let ms = windowStartMs + stepMs; ms <= windowEndMs + 1000; ms += stepMs) {
    const sampleMs = Math.min(ms, windowEndMs);
    const curP = computePanchangAtUtcMs(sampleMs, latitude, longitude);

    // Moon Nakshatra boundary
    if (curP.moonNakshatraIndex !== prevP.moonNakshatraIndex) {
      const hit = bisectBoundary(
        prevMs,
        sampleMs,
        (t) => computePanchangAtUtcMs(t, latitude, longitude),
        (a, b) => a.moonNakshatraIndex === b.moonNakshatraIndex
      );
      const tParts = resolveIanaDateTimeParts(hit.ms, ianaTimezone);
      events.push({
        id: `nak-${Math.round(hit.ms)}`,
        kind: 'moon_nakshatra',
        label: `Moon enters ${hit.after.moonNakshatra}`,
        detail: `${hit.after.moonSign} · ${hit.after.moonNakshatra} Pada ${hit.after.moonPada}`,
        utcIso: new Date(hit.ms).toISOString(),
        localTime: tParts.timeLocalHHMM,
        positionPct: Number((((hit.ms - windowStartMs) / spanMs) * 100).toFixed(2)),
        category: 'lunar',
      });
    } else if (curP.moonPada !== prevP.moonPada) {
      const hit = bisectBoundary(
        prevMs,
        sampleMs,
        (t) => computePanchangAtUtcMs(t, latitude, longitude),
        (a, b) => a.moonPada === b.moonPada
      );
      const tParts = resolveIanaDateTimeParts(hit.ms, ianaTimezone);
      events.push({
        id: `pada-${Math.round(hit.ms)}`,
        kind: 'moon_pada',
        label: `${hit.after.moonNakshatra} Pada ${hit.after.moonPada}`,
        detail: `Lunar quarter shift within ${hit.after.moonNakshatra}`,
        utcIso: new Date(hit.ms).toISOString(),
        localTime: tParts.timeLocalHHMM,
        positionPct: Number((((hit.ms - windowStartMs) / spanMs) * 100).toFixed(2)),
        category: 'lunar',
      });
    }

    // Tithi boundary
    if (curP.tithiIndex1To30 !== prevP.tithiIndex1To30) {
      const hit = bisectBoundary(
        prevMs,
        sampleMs,
        (t) => computePanchangAtUtcMs(t, latitude, longitude),
        (a, b) => a.tithiIndex1To30 === b.tithiIndex1To30
      );
      const tParts = resolveIanaDateTimeParts(hit.ms, ianaTimezone);
      events.push({
        id: `tithi-${Math.round(hit.ms)}`,
        kind: 'tithi',
        label: `${hit.after.tithiName} begins`,
        detail: `Lunar phase angle ${hit.after.lunarElongationDeg}°`,
        utcIso: new Date(hit.ms).toISOString(),
        localTime: tParts.timeLocalHHMM,
        positionPct: Number((((hit.ms - windowStartMs) / spanMs) * 100).toFixed(2)),
        category: 'lunar',
      });
    }

    // Rising Lagna sign shift (~every 2 hours)
    if (curP.lagnaSignIndex !== prevP.lagnaSignIndex) {
      const hit = bisectBoundary(
        prevMs,
        sampleMs,
        (t) => computePanchangAtUtcMs(t, latitude, longitude),
        (a, b) => a.lagnaSignIndex === b.lagnaSignIndex
      );
      const tParts = resolveIanaDateTimeParts(hit.ms, ianaTimezone);
      events.push({
        id: `lagna-${Math.round(hit.ms)}`,
        kind: 'lagna_shift',
        label: `${hit.after.lagnaSign} Lagna rises`,
        detail: `Local ascendant enters ${hit.after.lagnaSign}`,
        utcIso: new Date(hit.ms).toISOString(),
        localTime: tParts.timeLocalHHMM,
        positionPct: Number((((hit.ms - windowStartMs) / spanMs) * 100).toFixed(2)),
        category: 'lagna',
      });
    }

    prevMs = sampleMs;
    prevP = curP;
  }

  return events;
}

/**
 * Primary Checkpoint 1 Intraday Bundle builder for any instant + geographic coordinates + IANA timezone.
 */
export function computeIntradayDayBundle(params: {
  targetUtcIso: string;
  latitude: number;
  longitude: number;
  ianaTimezone: string;
  locationLabel?: string;
}): IntradayDayBundle {
  const targetMs = Date.parse(params.targetUtcIso);
  const safeTargetMs = Number.isFinite(targetMs) ? targetMs : Date.now();
  const localParts = resolveIanaDateTimeParts(safeTargetMs, params.ianaTimezone);

  const civilSolarRaw = computeSolarCycleNoaaRaw(
    localParts.dateLocalIso,
    params.latitude,
    params.longitude,
    params.ianaTimezone
  );

  // Determine pre-sunrise state (Vedic solar day rolls back to yesterday's sunrise)
  const isPreSunrise =
    civilSolarRaw.polarCondition === 'normal' &&
    civilSolarRaw.sunriseUtcMs !== null &&
    safeTargetMs < civilSolarRaw.sunriseUtcMs;

  const activeVedicDateIso = isPreSunrise
    ? shiftLocalDateIso(localParts.dateLocalIso, -1)
    : localParts.dateLocalIso;

  const solar = computeSunriseSunsetForDate(
    activeVedicDateIso,
    params.latitude,
    params.longitude,
    params.ianaTimezone
  );

  const vedicWeekdayIndex = solar.civilWeekdayIndex;
  const weekdayMeta = VEDIC_WEEKDAYS[vedicWeekdayIndex];

  const vedicDay: VedicSolarDayContext = {
    targetUtcIso: new Date(safeTargetMs).toISOString(),
    targetLocalDateIso: localParts.dateLocalIso,
    targetLocalTime: localParts.timeLocalHHMMSS,
    isPreSunrise,
    vedicWeekdayIndex,
    vedicWeekdayName: weekdayMeta.weekdayName,
    sanskritVara: weekdayMeta.sanskritVara,
    dayRuler: weekdayMeta.ruler,
    preDawnNote: isPreSunrise
      ? `Before local sunrise (${civilSolarRaw.sunriseUtcMs ? resolveIanaDateTimeParts(civilSolarRaw.sunriseUtcMs, params.ianaTimezone).timeLocalHHMM : '—'}) — Vedic day remains ${weekdayMeta.sanskritVara} (${weekdayMeta.ruler}).`
      : null,
  };

  const horas: PlanetaryHoraBlock[] = [];
  const kalas: IntradayKalaWindow[] = [];
  const transitions: IntradayTransitionEvent[] = [];

  const sunriseMs = solar.sunriseUtcIso ? Date.parse(solar.sunriseUtcIso) : null;
  const sunsetMs = solar.sunsetUtcIso ? Date.parse(solar.sunsetUtcIso) : null;
  const nextSunriseMs = solar.nextSunriseUtcIso ? Date.parse(solar.nextSunriseUtcIso) : null;

  if (
    solar.polarCondition === 'normal' &&
    sunriseMs !== null &&
    sunsetMs !== null &&
    nextSunriseMs !== null &&
    sunsetMs > sunriseMs + 60_000 &&
    nextSunriseMs > sunsetMs + 60_000
  ) {
    const dayDur = sunsetMs - sunriseMs;
    const nightDur = nextSunriseMs - sunsetMs;
    const spanMs = nextSunriseMs - sunriseMs;

    // 12 Diurnal + 12 Nocturnal Horas
    for (let i = 1; i <= 24; i++) {
      const isDayHora = i <= 12;
      const segIdx = isDayHora ? i : i - 12;
      const segDur = (isDayHora ? dayDur : nightDur) / 12;
      const baseStart = isDayHora ? sunriseMs : sunsetMs;
      const startMs = baseStart + (segIdx - 1) * segDur;
      const endMs = startMs + segDur;
      const lord = getExpectedHoraLord(vedicWeekdayIndex, i);

      horas.push({
        horaIndex1To24: i,
        periodSegment1To12: segIdx,
        isDayHora,
        lord,
        startUtcIso: new Date(startMs).toISOString(),
        endUtcIso: new Date(endMs).toISOString(),
        startLocalTime: resolveIanaDateTimeParts(startMs, params.ianaTimezone).timeLocalHHMM,
        endLocalTime: resolveIanaDateTimeParts(endMs, params.ianaTimezone).timeLocalHHMM,
        durationMinutes: Number((segDur / 60_000).toFixed(2)),
        isActive: safeTargetMs >= startMs && safeTargetMs < endMs,
        plainTheme: HORA_PLAIN_THEMES[lord] || 'Measured daily pacing',
      });
    }

    // Kalas: Rahu Kaal, Yamaganda, Gulika, Abhijit Muhurta
    const rahuKala = build8PartKala({
      kind: 'rahu_kaal',
      label: 'Rahu Kaal',
      category: 'caution',
      partIndex1To8: RAHU_KAAL_PART[vedicWeekdayIndex],
      sunriseMs,
      sunsetMs,
      targetUtcMs: safeTargetMs,
      ianaTimezone: params.ianaTimezone,
      note: 'Traditionally avoided for initiating new commitments or formal agreements.',
    });
    const yamagandaKala = build8PartKala({
      kind: 'yamaganda',
      label: 'Yamaganda',
      category: 'caution',
      partIndex1To8: YAMAGANDA_PART[vedicWeekdayIndex],
      sunriseMs,
      sunsetMs,
      targetUtcMs: safeTargetMs,
      ianaTimezone: params.ianaTimezone,
      note: 'Pause window suited to routine upkeep rather than new launches.',
    });
    const gulikaKala = build8PartKala({
      kind: 'gulika_kalam',
      label: 'Gulika Kalam',
      category: 'caution',
      partIndex1To8: GULIKA_PART[vedicWeekdayIndex],
      sunriseMs,
      sunsetMs,
      targetUtcMs: safeTargetMs,
      ianaTimezone: params.ianaTimezone,
      note: 'Repeating-habit window; avoid high-stakes risk.',
    });

    const solarNoonMs = (sunriseMs + sunsetMs) / 2;
    const abhijitHalfMs = dayDur / 30; // total 1/15th of day length (~48 min near equinox)
    const abhijitStartMs = solarNoonMs - abhijitHalfMs;
    const abhijitEndMs = solarNoonMs + abhijitHalfMs;
    const isWed = vedicWeekdayIndex === 3;
    const abhijitKala: IntradayKalaWindow = {
      kind: 'abhijit_muhurta',
      label: 'Abhijit Muhurta',
      category: 'auspicious',
      eighthPartIndex: null,
      startUtcIso: new Date(abhijitStartMs).toISOString(),
      endUtcIso: new Date(abhijitEndMs).toISOString(),
      startLocalTime: resolveIanaDateTimeParts(abhijitStartMs, params.ianaTimezone).timeLocalHHMM,
      endLocalTime: resolveIanaDateTimeParts(abhijitEndMs, params.ianaTimezone).timeLocalHHMM,
      isActive: safeTargetMs >= abhijitStartMs && safeTargetMs < abhijitEndMs,
      isWednesdayException: isWed,
      note: isWed
        ? 'Solar midday window (classical texts note caution around Abhijit on Wednesdays).'
        : 'Midday solar peak traditionally supportive for purposeful starts and clear focus.',
    };

    kalas.push(rahuKala, abhijitKala, yamagandaKala, gulikaKala);

    // Solar + Kala + Panchang boundary transitions across the Vedic Solar Day
    transitions.push({
      id: 'solar-sunrise',
      kind: 'sunrise',
      label: 'Sunrise · Day Ruler Begins',
      detail: `${weekdayMeta.sanskritVara} (${weekdayMeta.ruler} Hora opens)`,
      utcIso: new Date(sunriseMs).toISOString(),
      localTime: resolveIanaDateTimeParts(sunriseMs, params.ianaTimezone).timeLocalHHMM,
      positionPct: 0,
      category: 'solar',
    });

    transitions.push({
      id: 'solar-sunset',
      kind: 'sunset',
      label: 'Sunset · Night Horas Begin',
      detail: 'Evening transition to 12 nocturnal planetary hours',
      utcIso: new Date(sunsetMs).toISOString(),
      localTime: resolveIanaDateTimeParts(sunsetMs, params.ianaTimezone).timeLocalHHMM,
      positionPct: Number((((sunsetMs - sunriseMs) / spanMs) * 100).toFixed(2)),
      category: 'solar',
    });

    transitions.push({
      id: 'kala-rahu',
      kind: 'rahu_kaal',
      label: 'Rahu Kaal',
      detail: `${rahuKala.startLocalTime}–${rahuKala.endLocalTime}`,
      utcIso: rahuKala.startUtcIso,
      localTime: rahuKala.startLocalTime,
      positionPct: Number((((Date.parse(rahuKala.startUtcIso) - sunriseMs) / spanMs) * 100).toFixed(2)),
      category: 'caution',
    });

    transitions.push({
      id: 'kala-abhijit',
      kind: 'abhijit_muhurta',
      label: isWed ? 'Abhijit (Wed note)' : 'Abhijit Muhurta',
      detail: `${abhijitKala.startLocalTime}–${abhijitKala.endLocalTime}`,
      utcIso: abhijitKala.startUtcIso,
      localTime: abhijitKala.startLocalTime,
      positionPct: Number((((abhijitStartMs - sunriseMs) / spanMs) * 100).toFixed(2)),
      category: 'auspicious',
    });

    const detected = detectIntradayBoundaryCrossings({
      windowStartMs: sunriseMs,
      windowEndMs: nextSunriseMs,
      latitude: params.latitude,
      longitude: params.longitude,
      ianaTimezone: params.ianaTimezone,
    });
    transitions.push(...detected);
    transitions.sort((a, b) => Date.parse(a.utcIso) - Date.parse(b.utcIso));
  } else {
    // Polar fallback: equal 60-minute hours anchored at local 06:00 for graceful non-crashing output
    const baseMs = localDateTimeToUtcMs(activeVedicDateIso, '06:00:00', params.ianaTimezone);
    for (let i = 1; i <= 24; i++) {
      const startMs = baseMs + (i - 1) * 3600_000;
      const endMs = startMs + 3600_000;
      const lord = getExpectedHoraLord(vedicWeekdayIndex, i);
      horas.push({
        horaIndex1To24: i,
        periodSegment1To12: i <= 12 ? i : i - 12,
        isDayHora: i <= 12,
        lord,
        startUtcIso: new Date(startMs).toISOString(),
        endUtcIso: new Date(endMs).toISOString(),
        startLocalTime: resolveIanaDateTimeParts(startMs, params.ianaTimezone).timeLocalHHMM,
        endLocalTime: resolveIanaDateTimeParts(endMs, params.ianaTimezone).timeLocalHHMM,
        durationMinutes: 60,
        isActive: safeTargetMs >= startMs && safeTargetMs < endMs,
        plainTheme: `${HORA_PLAIN_THEMES[lord] || 'Measured pacing'} (polar 60m civil fallback)`,
      });
    }
  }

  const activeHora = horas.find((h) => h.isActive) || horas[0] || null;
  const panchang = computePanchangAtUtcMs(safeTargetMs, params.latitude, params.longitude);

  return {
    provenance: INTRA_ASTRONOMY_PROVENANCE,
    provenanceDisclosure: INTRA_ASTRONOMY_DISCLOSURE,
    location: {
      label: params.locationLabel || params.ianaTimezone,
      latitude: params.latitude,
      longitude: params.longitude,
      ianaTimezone: params.ianaTimezone,
    },
    solar,
    vedicDay,
    horas,
    activeHora,
    kalas,
    panchang,
    transitions,
  };
}

/**
 * Multi-day deterministic ephemeris sampler for Time Tracker horizons & CPU benchmarking.
 */
export function computeHorizonEphemerisSeries(params: {
  startUtcMs: number;
  sampleCount: number;
  stepHours: number;
}): Array<{
  utcIso: string;
  planets: ReturnType<typeof computeSiderealPlanetsAtUtcMs>;
}> {
  const stepMs = Math.max(60_000, params.stepHours * 3600_000);
  const out: Array<{
    utcIso: string;
    planets: ReturnType<typeof computeSiderealPlanetsAtUtcMs>;
  }> = [];
  for (let i = 0; i < params.sampleCount; i++) {
    const ms = params.startUtcMs + i * stepMs;
    out.push({
      utcIso: new Date(ms).toISOString(),
      planets: computeSiderealPlanetsAtUtcMs(ms),
    });
  }
  return out;
}
