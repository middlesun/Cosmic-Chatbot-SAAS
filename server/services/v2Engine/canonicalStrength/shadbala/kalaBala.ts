/**
 * Canonical Strength Calculation Engine — Phase 2: 3. Kala Bala (Temporal Strength)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Exposes all 6 classical Kala Bala subcomponents separately + transparent Abda/Masa/Vara/Hora
 * decomposition without silent coercion or consensus averaging:
 *   1. Natonnata Bala (Solar-cycle apparent noon/midnight vs local mean clock variant)
 *   2. Paksha Bala (Sun–Moon circular elongation with conditional Mercury polarity vs always-benefic variant)
 *   3. Tribhaga Bala (Day/night 3-part division + permanent Jupiter 60V vs strict segment-only variant)
 *   4. Abda, Masa, Vara & Hora Bala (Solar Sankranti vs Kali Ahargana; Sunrise Vara/Hora vs civil midnight)
 *   5. Ayana Bala (Equatorial declination / 24° classical vs true mean obliquity; blocks if declination missing)
 *   6. Yuddha Bala (<= 1.0° Tara Graha war transfer; zero double-counting across K02/Drik/Kala)
 */

import { computeJulianDayUt } from '../../birthInstant';
import { SIGN_LORDS, SIGNS } from '../../../jyotishMath';
import {
  assertFiniteNumber,
  normalizeAngle360,
  shortestCircularArcDeg,
  signedCircularArcDeg,
  validateBoundedRange,
} from '../mathematicalPrimitives';
import {
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthPlanet,
  type NormalizedStrengthInputBundle,
  type StrengthApplicabilityStatus,
  type StrengthCalculationRecord,
  type WeekdayInfo,
} from '../types';
import {
  aggregateMethodologicalVerification,
  buildBlockedShadbalaRecord,
  buildNonApplicableShadbalaRecord,
  createStrengthCalculationRecord,
  SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES,
} from './recordHelper';

export type NatonnataConventionId =
  | 'KALA_NATONNATA_SOLAR_NOON_MIDNIGHT'
  | 'KALA_NATONNATA_LOCAL_MEAN_CLOCK';

export type PakshaConventionId =
  | 'KALA_PAKSHA_ELONGATION_POLARITY'
  | 'KALA_PAKSHA_MERCURY_ALWAYS_BENEFIC';

export type TribhagaConventionId =
  | 'KALA_TRIBHAGA_DAY_NIGHT_THIRDS'
  | 'KALA_TRIBHAGA_NO_JUPITER_CONSTANT';

export type AbdaMasaVaraHoraConventionId =
  | 'KALA_VARSHA_MASA_DINA_HORA_SUNRISE'
  | 'KALA_VARSHA_MASA_AHARGANA_KALI'
  | 'KALA_VARSHA_MASA_DINA_HORA_MIDNIGHT';

export type AyanaConventionId =
  | 'KALA_AYANA_DECLINATION_OBLIQUITY'
  | 'KALA_AYANA_TRUE_OBLIQUITY';

export interface KalaBalaOptions {
  natonnataConventionId?: NatonnataConventionId;
  pakshaConventionId?: PakshaConventionId;
  tribhagaConventionId?: TribhagaConventionId;
  abdaMasaVaraHoraConventionId?: AbdaMasaVaraHoraConventionId;
  ayanaConventionId?: AyanaConventionId;
  /**
   * Pre-Yuddha preliminary Shadbala totals (ST + DG + KL_pre + CH + NS + DR)
   * supplied by shadbalaCompiler.ts when any Tara Graha pair lies within 1.0°.
   */
  preliminaryShadbalaWithoutYuddha?: Partial<Record<ClassicalStrengthPlanet, number | null>>;
}

export interface KalaSubcomponentsForPlanet {
  planet: ClassicalStrengthPlanet;
  natonnata: StrengthCalculationRecord<number | null>;
  paksha: StrengthCalculationRecord<number | null>;
  tribhaga: StrengthCalculationRecord<number | null>;
  abda: StrengthCalculationRecord<number | null>;
  masa: StrengthCalculationRecord<number | null>;
  vara: StrengthCalculationRecord<number | null>;
  hora: StrengthCalculationRecord<number | null>;
  abdaMasaVaraHora: StrengthCalculationRecord<number | null>;
  ayana: StrengthCalculationRecord<number | null>;
  yuddha: StrengthCalculationRecord<number | null>;
  totalWithoutYuddha: StrengthCalculationRecord<number | null>;
  total: StrengthCalculationRecord<number | null>;
  variantComparisons: {
    natonnataSolarMidpointVirupas: number | null;
    natonnataLocalMeanClockVirupas: number | null;
    pakshaConditionalMercuryVirupas: number | null;
    pakshaMercuryAlwaysBeneficVirupas: number | null;
    tribhagaWithJupiterConstantVirupas: number | null;
    tribhagaStrictSegmentOnlyVirupas: number | null;
    abdaMasaVaraHoraSunriseSankrantiVirupas: number | null;
    abdaMasaVaraHoraKaliAharganaVirupas: number | null;
    abdaMasaVaraHoraCivilMidnightVirupas: number | null;
    ayanaClassical24DegVirupas: number | null;
    ayanaTrueObliquityVirupas: number | null;
  };
}

export interface PlanetaryWarPairReport {
  planetA: ClassicalStrengthPlanet;
  planetB: ClassicalStrengthPlanet;
  longitudeADeg: number;
  longitudeBDeg: number;
  separationDeg: number;
  eclipticLatitudeADeg: number | null;
  eclipticLatitudeBDeg: number | null;
  winner: ClassicalStrengthPlanet | null;
  loser: ClassicalStrengthPlanet | null;
  preliminaryTotalWinnerVirupas: number | null;
  preliminaryTotalLoserVirupas: number | null;
  transferredVirupas: number | null;
  status: 'COMPLETE' | 'BLOCKED_MISSING_INPUT' | 'UNRESOLVED';
  missingInputs: string[];
  reason: string;
}

export interface KalaBalaFamilyResult {
  conventions: {
    natonnata: NatonnataConventionId;
    paksha: PakshaConventionId;
    tribhaga: TribhagaConventionId;
    abdaMasaVaraHora: AbdaMasaVaraHoraConventionId;
    ayana: AyanaConventionId;
    yuddha: 'KALA_YUDDHA_PLANETARY_WAR';
    aggregate: 'KALA_BALA_AGGREGATE_BPHS';
  };
  sankrantiDetails: {
    meshaSankrantiUtcIso: string;
    meshaSankrantiWeekday: WeekdayInfo;
    abdaLord: ClassicalStrengthPlanet;
    currentSolarSignIndex: number;
    currentSolarSignName: string;
    masaSankrantiUtcIso: string;
    masaSankrantiWeekday: WeekdayInfo;
    masaLord: ClassicalStrengthPlanet;
    kaliAharganaDays: number;
    kaliAharganaAbdaLord: ClassicalStrengthPlanet;
    kaliAharganaMasaLord: ClassicalStrengthPlanet;
  };
  planetaryWarsDetected: PlanetaryWarPairReport[];
  byPlanet: Record<ClassicalStrengthPlanet, KalaSubcomponentsForPlanet>;
  excludedEntities: Record<
    (typeof SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES)[number],
    StrengthCalculationRecord<null>
  >;
}

const WEEKDAY_RULERS: readonly WeekdayInfo[] = [
  { weekdayIndex0Sun6Sat: 0, weekdayName: 'Sunday', sanskritVara: 'Ravivara', rulerPlanet: 'Sun' },
  { weekdayIndex0Sun6Sat: 1, weekdayName: 'Monday', sanskritVara: 'Somavara', rulerPlanet: 'Moon' },
  { weekdayIndex0Sun6Sat: 2, weekdayName: 'Tuesday', sanskritVara: 'Mangalavara', rulerPlanet: 'Mars' },
  { weekdayIndex0Sun6Sat: 3, weekdayName: 'Wednesday', sanskritVara: 'Budhavara', rulerPlanet: 'Mercury' },
  { weekdayIndex0Sun6Sat: 4, weekdayName: 'Thursday', sanskritVara: 'Guruvara', rulerPlanet: 'Jupiter' },
  { weekdayIndex0Sun6Sat: 5, weekdayName: 'Friday', sanskritVara: 'Shukravara', rulerPlanet: 'Venus' },
  { weekdayIndex0Sun6Sat: 6, weekdayName: 'Saturday', sanskritVara: 'Shanivara', rulerPlanet: 'Saturn' },
] as const;

const DIURNAL_PLANETS = new Set<ClassicalStrengthPlanet>(['Sun', 'Jupiter', 'Venus']);
const NORTHERN_AYANA_PLANETS = new Set<ClassicalStrengthPlanet>(['Sun', 'Mars', 'Jupiter', 'Venus']);
const TARA_GRAHAS: readonly ClassicalStrengthPlanet[] = [
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
] as const;

/**
 * Deterministic Meeus tropical Sun longitude & Lahiri ayanamsha helper (zero Node built-ins).
 */
export function computeMeeusSiderealSunLonDeg(jdUt: number, fixedLahiriDeg?: number | null): number {
  const degToRad = Math.PI / 180;
  const t = (jdUt - 2451545.0) / 36525.0;
  const L0 = normalizeAngle360(280.46646 + 36000.76983 * t + 0.0003032 * t * t);
  const M = normalizeAngle360(357.52911 + 35999.05029 * t - 0.0001537 * t * t);
  const Mrad = M * degToRad;
  const C =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(Mrad) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * Mrad) +
    0.000289 * Math.sin(3 * Mrad);
  const omega = (125.04 - 1934.136 * t) * degToRad;
  const tropSun = normalizeAngle360(L0 + C - 0.00569 - 0.00478 * Math.sin(omega));
  const lahiri =
    fixedLahiriDeg !== undefined && fixedLahiriDeg !== null && Number.isFinite(fixedLahiriDeg)
      ? fixedLahiriDeg
      : 23.85708 + 1.39697128 * t + 0.0003086 * t * t;
  return normalizeAngle360(tropSun - lahiri);
}

function jdUtToMs(jdUt: number): number {
  return (jdUt - 2440587.5) * 86400 * 1000;
}

function solveSunSiderealIngressJdBefore(
  referenceJd: number,
  targetSiderealLonDeg: number,
  fixedLahiriDeg?: number | null
): number {
  const currentLon = computeMeeusSiderealSunLonDeg(referenceJd, fixedLahiriDeg);
  const forwardPassed = normalizeAngle360(currentLon - targetSiderealLonDeg);
  let jd = referenceJd - forwardPassed / 0.98564736;
  for (let i = 0; i < 6; i++) {
    const lon = computeMeeusSiderealSunLonDeg(jd, fixedLahiriDeg);
    const errDeg = signedCircularArcDeg(targetSiderealLonDeg, lon);
    if (Math.abs(errDeg) < 1e-6) break;
    jd -= errDeg / 0.98564736;
  }
  return jd;
}

function getWeekdayAtOffsetFromMs(utcMs: number, offsetSeconds: number): WeekdayInfo {
  const shifted = new Date(utcMs + offsetSeconds * 1000);
  return WEEKDAY_RULERS[shifted.getUTCDay()];
}

/**
 * Pure Mercury malefic-association evaluator for Paksha / Drik polarity:
 * Classical BPHS rule treats Mercury as benefic unless conjunct (same D1 sign) with
 * natural malefics (Sun, Mars, Saturn, Rahu, Ketu).
 */
export function resolveMercuryMaleficAssociation(bundle: NormalizedStrengthInputBundle): {
  isAssociatedWithMalefic: boolean;
  mercurySignIndex: number | null;
  coOccupyingMalefics: string[];
} {
  const mercury = bundle.planets.Mercury;
  const mercurySign = mercury?.signIndex ?? mercury?.divisionalSigns?.D1 ?? null;
  if (mercurySign === null) {
    return {
      isAssociatedWithMalefic: false,
      mercurySignIndex: null,
      coOccupyingMalefics: [],
    };
  }
  const naturalMalefics = ['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu'];
  const coOccupyingMalefics: string[] = [];
  for (const m of naturalMalefics) {
    const p = bundle.planets[m];
    const s = p?.signIndex ?? p?.divisionalSigns?.D1 ?? null;
    if (s !== null && s === mercurySign) {
      coOccupyingMalefics.push(m);
    }
  }
  return {
    isAssociatedWithMalefic: coOccupyingMalefics.length > 0,
    mercurySignIndex: mercurySign,
    coOccupyingMalefics,
  };
}

export function resolvePlanetaryNaturalPolarityForStrength(
  planet: ClassicalStrengthPlanet,
  bundle: NormalizedStrengthInputBundle,
  options: {
    mercuryAlwaysBenefic?: boolean;
    moonThresholdMode?: 'shukla_krishna_paksha' | 'bright_third_gt_120';
  } = {}
): {
  isBenefic: boolean;
  polaritySign: 1 | -1;
  basisNote: string;
} {
  if (planet === 'Jupiter' || planet === 'Venus') {
    return { isBenefic: true, polaritySign: 1, basisNote: 'Unconditional natural benefic.' };
  }
  if (planet === 'Sun' || planet === 'Mars' || planet === 'Saturn') {
    return { isBenefic: false, polaritySign: -1, basisNote: 'Unconditional natural malefic.' };
  }
  if (planet === 'Moon') {
    const elong = bundle.lunarSolarPhase.lunarElongationDeg;
    const paksha = bundle.lunarSolarPhase.paksha;
    if (elong === null || paksha === null) {
      return {
        isBenefic: true,
        polaritySign: 1,
        basisNote: 'Moon elongation unavailable; default benefic placeholder (parent record must block).',
      };
    }
    if (options.moonThresholdMode === 'bright_third_gt_120') {
      const bright = elong >= 120;
      return {
        isBenefic: bright,
        polaritySign: bright ? 1 : -1,
        basisNote: `Moon elongation=${elong.toFixed(2)}° (${bright ? '>= 120° bright' : '< 120° dark'}).`,
      };
    }
    const isShukla = paksha === 'shukla';
    return {
      isBenefic: isShukla,
      polaritySign: isShukla ? 1 : -1,
      basisNote: `Moon paksha=${paksha} (elongation=${elong.toFixed(2)}°).`,
    };
  }
  // Mercury
  if (options.mercuryAlwaysBenefic) {
    return {
      isBenefic: true,
      polaritySign: 1,
      basisNote: 'Mercury treated unconditionally as natural benefic per variant convention.',
    };
  }
  const assoc = resolveMercuryMaleficAssociation(bundle);
  if (assoc.isAssociatedWithMalefic) {
    return {
      isBenefic: false,
      polaritySign: -1,
      basisNote: `Mercury in ${SIGNS[assoc.mercurySignIndex!]} co-occupies sign with malefic(s): ${assoc.coOccupyingMalefics.join(', ')}.`,
    };
  }
  return {
    isBenefic: true,
    polaritySign: 1,
    basisNote:
      assoc.mercurySignIndex !== null
        ? `Mercury in ${SIGNS[assoc.mercurySignIndex]} has no malefic co-occupants -> natural benefic.`
        : 'Mercury sign unavailable -> treated as natural benefic.',
  };
}

export function computeKalaBala(
  bundle: NormalizedStrengthInputBundle,
  options: KalaBalaOptions = {}
): KalaBalaFamilyResult {
  const natonnataConventionId: NatonnataConventionId =
    options.natonnataConventionId ?? 'KALA_NATONNATA_SOLAR_NOON_MIDNIGHT';
  const pakshaConventionId: PakshaConventionId =
    options.pakshaConventionId ?? 'KALA_PAKSHA_ELONGATION_POLARITY';
  const tribhagaConventionId: TribhagaConventionId =
    options.tribhagaConventionId ?? 'KALA_TRIBHAGA_DAY_NIGHT_THIRDS';
  const abdaMasaVaraHoraConventionId: AbdaMasaVaraHoraConventionId =
    options.abdaMasaVaraHoraConventionId ?? 'KALA_VARSHA_MASA_DINA_HORA_SUNRISE';
  const ayanaConventionId: AyanaConventionId =
    options.ayanaConventionId ?? 'KALA_AYANA_DECLINATION_OBLIQUITY';

  // --- Shared Temporal & Sankranti Derivations ---
  const jdUt = bundle.temporal.utcBirthInstant.julianDayUt;
  const birthMs = bundle.temporal.utcBirthInstant.timestampMs;
  const birthUtcHourFloat =
    bundle.temporal.utcBirthInstant.hour +
    bundle.temporal.utcBirthInstant.minute / 60 +
    bundle.temporal.utcBirthInstant.second / 3600;
  let solarOffsetHours =
    bundle.temporal.localAstronomicalDay.localMeanSolarHour - birthUtcHourFloat;
  if (solarOffsetHours > 12) solarOffsetHours -= 24;
  if (solarOffsetHours <= -12) solarOffsetHours += 24;
  const solarAnchorOffsetSec = Math.round(solarOffsetHours * 3600);
  const lahiriAy = bundle.ayanamsha.vedicValueDeg;

  // Solar-cycle noon/midnight basis for Natonnata
  const dayInfo = bundle.temporal.localAstronomicalDay;
  const sunriseMs = dayInfo.sunriseUtcIso ? Date.parse(dayInfo.sunriseUtcIso) : Number.NaN;
  const sunsetMs = dayInfo.sunsetUtcIso ? Date.parse(dayInfo.sunsetUtcIso) : Number.NaN;
  const hasValidSolarCycle =
    Number.isFinite(sunriseMs) &&
    Number.isFinite(sunsetMs) &&
    !dayInfo.isPolarOrInvalidSolarCycle;

  let solarCycleDiurnalBase: number | null = null;
  let solarMidpointInfo: Record<string, unknown> = {};
  if (hasValidSolarCycle) {
    // Apparent solar noon is midpoint between active sunrise & sunset; apparent midnight is noon - 12h
    const apparentNoonMs = (sunriseMs + sunsetMs) / 2;
    const apparentMidnightMs = apparentNoonMs - 12 * 3600 * 1000;
    const rawDeltaHours = Math.abs(birthMs - apparentNoonMs) / (3600 * 1000);
    // Reduce modulo 24h to [0, 12] distance from apparent noon
    const cycHours = ((rawDeltaHours % 24) + 24) % 24;
    const distFromNoonHours = cycHours > 12 ? 24 - cycHours : cycHours;
    const distFromMidnightHours = 12 - distFromNoonHours;
    solarCycleDiurnalBase = validateBoundedRange(
      (distFromMidnightHours / 12) * 60,
      0,
      60,
      'natonnata.solarCycleDiurnal'
    );
    solarMidpointInfo = {
      sunriseUtcIso: dayInfo.sunriseUtcIso,
      sunsetUtcIso: dayInfo.sunsetUtcIso,
      apparentNoonUtcIso: new Date(apparentNoonMs).toISOString(),
      apparentMidnightUtcIso: new Date(apparentMidnightMs).toISOString(),
      distFromNoonHours,
      distFromMidnightHours,
    };
  }

  // Local mean solar clock basis for Natonnata alternative
  const lmtHour = dayInfo.localMeanSolarHour;
  const distFromMeanMidnightHours = lmtHour <= 12 ? lmtHour : 24 - lmtHour;
  const lmtDiurnalBase = validateBoundedRange(
    (distFromMeanMidnightHours / 12) * 60,
    0,
    60,
    'natonnata.lmtDiurnal'
  );

  // Sankranti & Kali Ahargana calculations for Abda / Masa
  const sunSidAtBirth =
    bundle.planets.Sun?.siderealLonDeg ?? computeMeeusSiderealSunLonDeg(jdUt, lahiriAy);
  const currentSolarSignIndex = Math.floor(normalizeAngle360(sunSidAtBirth) / 30) % 12;
  const meshaSankrantiJd = solveSunSiderealIngressJdBefore(jdUt, 0, lahiriAy);
  const masaSankrantiJd = solveSunSiderealIngressJdBefore(
    jdUt,
    currentSolarSignIndex * 30,
    lahiriAy
  );
  const meshaSankrantiMs = jdUtToMs(meshaSankrantiJd);
  const masaSankrantiMs = jdUtToMs(masaSankrantiJd);
  const meshaSankrantiWeekday = getWeekdayAtOffsetFromMs(meshaSankrantiMs, solarAnchorOffsetSec);
  const masaSankrantiWeekday = getWeekdayAtOffsetFromMs(masaSankrantiMs, solarAnchorOffsetSec);
  const sankrantiAbdaLord = meshaSankrantiWeekday.rulerPlanet;
  const sankrantiMasaLord = masaSankrantiWeekday.rulerPlanet;

  // Kali Yuga epoch: JD 588465.5 (Julian Friday 3102 BCE Feb 18 00:00 -> weekday index 5)
  const KALI_EPOCH_JD = 588465.5;
  const kaliAharganaDays = Math.floor(jdUt - KALI_EPOCH_JD);
  const kaliAbdaDay = Math.floor(kaliAharganaDays / 360) * 360;
  const kaliMasaDay = Math.floor(kaliAharganaDays / 30) * 30;
  const kaliAbdaWeekday = WEEKDAY_RULERS[((5 + kaliAbdaDay) % 7 + 7) % 7];
  const kaliMasaWeekday = WEEKDAY_RULERS[((5 + kaliMasaDay) % 7 + 7) % 7];

  const sankrantiDetails: KalaBalaFamilyResult['sankrantiDetails'] = {
    meshaSankrantiUtcIso: new Date(meshaSankrantiMs).toISOString(),
    meshaSankrantiWeekday,
    abdaLord: sankrantiAbdaLord,
    currentSolarSignIndex,
    currentSolarSignName: SIGNS[currentSolarSignIndex],
    masaSankrantiUtcIso: new Date(masaSankrantiMs).toISOString(),
    masaSankrantiWeekday,
    masaLord: sankrantiMasaLord,
    kaliAharganaDays,
    kaliAharganaAbdaLord: kaliAbdaWeekday.rulerPlanet,
    kaliAharganaMasaLord: kaliMasaWeekday.rulerPlanet,
  };

  // True obliquity (from birth instant) vs classical 24° Kranti
  const birthYear = bundle.temporal.utcBirthInstant.year;
  const birthMonth = bundle.temporal.utcBirthInstant.month;
  const birthDay = bundle.temporal.utcBirthInstant.day;
  const birthUtcHr =
    bundle.temporal.utcBirthInstant.hour +
    bundle.temporal.utcBirthInstant.minute / 60 +
    bundle.temporal.utcBirthInstant.second / 3600;
  const jdForObliq = computeJulianDayUt(birthYear, birthMonth, birthDay, birthUtcHr);
  const tObliq = (jdForObliq - 2451545.0) / 36525.0;
  const trueObliquityDeg = 23.4392911 - 0.01300416 * tObliq;

  // Mercury malefic association check
  const mercuryAssoc = resolveMercuryMaleficAssociation(bundle);

  // Tribhaga segment calculation
  const dayNightRes = bundle.temporal.dayNightClassification;
  let tribhagaActiveLord: ClassicalStrengthPlanet | null = null;
  let tribhagaSegmentLabel: string | null = null;
  if (
    dayNightRes.status === 'COMPLETE' &&
    dayNightRes.classification !== null &&
    dayNightRes.fractionElapsedInSegment !== null
  ) {
    const partIdx = Math.min(2, Math.max(0, Math.floor(dayNightRes.fractionElapsedInSegment * 3)));
    const dayRulers: readonly ClassicalStrengthPlanet[] = ['Mercury', 'Sun', 'Saturn'];
    const nightRulers: readonly ClassicalStrengthPlanet[] = ['Moon', 'Venus', 'Mars'];
    tribhagaActiveLord =
      dayNightRes.classification === 'day' ? dayRulers[partIdx] : nightRulers[partIdx];
    tribhagaSegmentLabel = `${dayNightRes.classification === 'day' ? 'Day' : 'Night'} part ${partIdx + 1}/3`;
  }

  // First pass: build all subcomponents except Yuddha & final total
  const preYuddhaTotals: Record<ClassicalStrengthPlanet, number | null> = {} as Record<
    ClassicalStrengthPlanet,
    number | null
  >;
  const partialBundles = {} as Record<
    ClassicalStrengthPlanet,
    Omit<KalaSubcomponentsForPlanet, 'yuddha' | 'total'>
  >;

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const pInput = bundle.planets[planet];

    // 1. Natonnata Bala
    const isMercury = planet === 'Mercury';
    const isDiurnal = DIURNAL_PLANETS.has(planet);
    const natSolarVal =
      solarCycleDiurnalBase !== null
        ? isMercury
          ? 60
          : isDiurnal
          ? solarCycleDiurnalBase
          : 60 - solarCycleDiurnalBase
        : null;
    const natLmtVal = isMercury ? 60 : isDiurnal ? lmtDiurnalBase : 60 - lmtDiurnalBase;

    let natRecord: StrengthCalculationRecord<number | null>;
    if (natonnataConventionId === 'KALA_NATONNATA_SOLAR_NOON_MIDNIGHT' && natSolarVal === null) {
      natRecord = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'natonnata_bala',
        conventionId: natonnataConventionId,
        mathematicalModelRef: 'bphs_natonnata_solar_cycle',
        resolvedInputRefs: ['temporal.localAstronomicalDay.localMeanSolarHour'],
        missingInputs: [...dayInfo.missingSolarInputs],
        reason: `Natonnata Bala blocked under ${natonnataConventionId}: missing or polar solar sunrise/sunset (${dayInfo.missingSolarInputs.join(', ')}). Never approximates sunrise as 06:00.`,
        birthTimeSensitive: true,
        conventionSensitive: true,
        intermediateValues: { localMeanClockVariantVirupas: natLmtVal },
      });
    } else {
      const natActive =
        natonnataConventionId === 'KALA_NATONNATA_SOLAR_NOON_MIDNIGHT' ? natSolarVal! : natLmtVal;
      natRecord = createStrengthCalculationRecord<number>({
        calculationId: `shadbala_kala:natonnata_bala:${planet}:${natonnataConventionId}`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'planet',
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'natonnata_bala',
        conventionId: natonnataConventionId,
        applicabilityStatus: 'COMPLETE',
        resolvedInputRefs:
          natonnataConventionId === 'KALA_NATONNATA_SOLAR_NOON_MIDNIGHT'
            ? ['temporal.utcBirthInstant', 'temporal.localAstronomicalDay.sunriseUtcIso', 'temporal.localAstronomicalDay.sunsetUtcIso']
            : ['temporal.localAstronomicalDay.localMeanSolarHour'],
        missingInputs: [],
        sourceEvidenceRefs: ['temporal:natonnata'],
        mathematicalModelRef: 'bphs_natonnata_solar_cycle',
        intermediateValues: {
          group: isMercury ? 'permanent_60' : isDiurnal ? 'diurnal' : 'nocturnal',
          solarCycleDiurnalBase,
          localMeanSolarHour: lmtHour,
          solarCycleVariantVirupas: natSolarVal,
          localMeanClockVariantVirupas: natLmtVal,
          ...solarMidpointInfo,
        },
        rawResult: natActive,
        resultUnit: 'virupas',
        displayPrecision: 2,
        computationalVerification: 'verified_internal',
        sensitivity: {
          birthTimeSensitive: !isMercury,
          sandhiOrBoundaryRisk: false,
          conventionSensitive:
            !isMercury && natSolarVal !== null && Math.abs(natSolarVal - natLmtVal) > 0.25,
          uncertaintySources: !isMercury ? ['methodological_variation', 'input_uncertainty'] : [],
          notes:
            !isMercury && natSolarVal !== null && Math.abs(natSolarVal - natLmtVal) > 0.25
              ? [
                  `Solar-cycle midpoint (${natSolarVal.toFixed(2)}V) vs local mean clock (${natLmtVal.toFixed(2)}V) delta=${(natSolarVal - natLmtVal).toFixed(2)}V.`,
                ]
              : [],
        },
      });
    }

    // 2. Paksha Bala
    let pakshaRecord: StrengthCalculationRecord<number | null>;
    let pakshaCondVal: number | null = null;
    let pakshaAlwaysBenVal: number | null = null;

    if (
      !bundle.lunarSolarPhase.available ||
      bundle.lunarSolarPhase.lunarElongationDeg === null
    ) {
      pakshaRecord = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'paksha_bala',
        conventionId: pakshaConventionId,
        mathematicalModelRef: 'circular_shortest_arc_deg',
        resolvedInputRefs: [],
        missingInputs: ['lunarSolarPhase.sunSiderealLonDeg', 'lunarSolarPhase.moonSiderealLonDeg'],
        reason: `Paksha Bala blocked: missing Sun/Moon sidereal longitude.`,
        birthTimeSensitive: true,
        conventionSensitive: true,
      });
    } else {
      const elong = bundle.lunarSolarPhase.lunarElongationDeg;
      const beneficBase = validateBoundedRange(elong / 3, 0, 60, 'paksha.beneficBase');
      const maleficBase = validateBoundedRange((180 - elong) / 3, 0, 60, 'paksha.maleficBase');

      const condPol = resolvePlanetaryNaturalPolarityForStrength(planet, bundle, {
        mercuryAlwaysBenefic: false,
      });
      const alwaysBenPol = resolvePlanetaryNaturalPolarityForStrength(planet, bundle, {
        mercuryAlwaysBenefic: true,
      });

      pakshaCondVal =
        planet === 'Moon' ? 2 * beneficBase : condPol.isBenefic ? beneficBase : maleficBase;
      pakshaAlwaysBenVal =
        planet === 'Moon' ? 2 * beneficBase : alwaysBenPol.isBenefic ? beneficBase : maleficBase;

      const activePaksha =
        pakshaConventionId === 'KALA_PAKSHA_ELONGATION_POLARITY'
          ? pakshaCondVal
          : pakshaAlwaysBenVal;
      const activePol =
        pakshaConventionId === 'KALA_PAKSHA_ELONGATION_POLARITY' ? condPol : alwaysBenPol;

      pakshaRecord = createStrengthCalculationRecord<number>({
        calculationId: `shadbala_kala:paksha_bala:${planet}:${pakshaConventionId}`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'planet',
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'paksha_bala',
        conventionId: pakshaConventionId,
        applicabilityStatus: 'COMPLETE',
        resolvedInputRefs: ['lunarSolarPhase.sunSiderealLonDeg', 'lunarSolarPhase.moonSiderealLonDeg'],
        missingInputs: [],
        sourceEvidenceRefs: ['vedic_lahiri:Sun:longitude', 'vedic_lahiri:Moon:longitude'],
        mathematicalModelRef: 'circular_shortest_arc_deg',
        intermediateValues: {
          lunarElongationDeg: elong,
          paksha: bundle.lunarSolarPhase.paksha,
          beneficBaseVirupas: beneficBase,
          maleficBaseVirupas: maleficBase,
          moonDoubledRuleApplied: planet === 'Moon',
          activePolarityIsBenefic: activePol.isBenefic,
          polarityNote: activePol.basisNote,
          mercuryCoOccupyingMalefics: planet === 'Mercury' ? mercuryAssoc.coOccupyingMalefics : [],
          conditionalMercuryVariantVirupas: pakshaCondVal,
          mercuryAlwaysBeneficVariantVirupas: pakshaAlwaysBenVal,
        },
        rawResult: activePaksha,
        resultUnit: 'virupas',
        displayPrecision: 2,
        computationalVerification: 'verified_internal',
        sensitivity: {
          birthTimeSensitive: true,
          sandhiOrBoundaryRisk: elong <= 2 || elong >= 178,
          conventionSensitive: pakshaCondVal !== pakshaAlwaysBenVal,
          uncertaintySources:
            pakshaCondVal !== pakshaAlwaysBenVal
              ? ['methodological_variation', 'input_uncertainty']
              : ['input_uncertainty'],
          notes:
            pakshaCondVal !== pakshaAlwaysBenVal
              ? [
                  `Mercury malefic-association (${mercuryAssoc.coOccupyingMalefics.join(', ')}) shifts Paksha from ${pakshaAlwaysBenVal.toFixed(2)}V to ${pakshaCondVal.toFixed(2)}V.`,
                ]
              : [],
        },
      });
    }

    // 3. Tribhaga Bala
    let tribhagaRecord: StrengthCalculationRecord<number | null>;
    let tribWithJup: number | null = null;
    let tribStrict: number | null = null;

    if (tribhagaActiveLord === null || tribhagaSegmentLabel === null) {
      tribhagaRecord = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'tribhaga_bala',
        conventionId: tribhagaConventionId,
        mathematicalModelRef: 'bphs_tribhaga_day_night_thirds',
        resolvedInputRefs: [],
        missingInputs: [...dayNightRes.missingInputs],
        reason: `Tribhaga Bala blocked: sunrise/sunset instants missing or polar (${dayNightRes.missingInputs.join(', ')}).`,
        birthTimeSensitive: true,
        conventionSensitive: true,
      });
    } else {
      tribStrict = planet === tribhagaActiveLord ? 60 : 0;
      tribWithJup = planet === 'Jupiter' || planet === tribhagaActiveLord ? 60 : 0;
      const activeTrib =
        tribhagaConventionId === 'KALA_TRIBHAGA_DAY_NIGHT_THIRDS' ? tribWithJup : tribStrict;

      tribhagaRecord = createStrengthCalculationRecord<number>({
        calculationId: `shadbala_kala:tribhaga_bala:${planet}:${tribhagaConventionId}`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'planet',
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'tribhaga_bala',
        conventionId: tribhagaConventionId,
        applicabilityStatus: 'COMPLETE',
        resolvedInputRefs: ['temporal.dayNightClassification'],
        missingInputs: [],
        sourceEvidenceRefs: ['temporal:day_night_thirds'],
        mathematicalModelRef: 'bphs_tribhaga_day_night_thirds',
        intermediateValues: {
          dayNightClassification: dayNightRes.classification,
          fractionElapsedInSegment: dayNightRes.fractionElapsedInSegment,
          activeSegmentLabel: tribhagaSegmentLabel,
          activeSegmentLord: tribhagaActiveLord,
          permanentJupiterRuleActive: tribhagaConventionId === 'KALA_TRIBHAGA_DAY_NIGHT_THIRDS',
          withJupiterConstantVirupas: tribWithJup,
          strictSegmentOnlyVirupas: tribStrict,
        },
        rawResult: activeTrib,
        resultUnit: 'virupas',
        displayPrecision: 0,
        computationalVerification: 'verified_internal',
        sensitivity: {
          birthTimeSensitive: true,
          sandhiOrBoundaryRisk:
            dayNightRes.fractionElapsedInSegment !== null &&
            (Math.abs(dayNightRes.fractionElapsedInSegment - 1 / 3) < 0.02 ||
              Math.abs(dayNightRes.fractionElapsedInSegment - 2 / 3) < 0.02),
          conventionSensitive: tribWithJup !== tribStrict,
          uncertaintySources: tribWithJup !== tribStrict ? ['methodological_variation'] : [],
          notes:
            tribWithJup !== tribStrict
              ? ['Jupiter 60V permanent Tribhaga grant differs between canonical BPHS and strict segment variant.']
              : [],
        },
      });
    }

    // 4a. Abda (Varsha) Bala (15V)
    const activeAbdaLord =
      abdaMasaVaraHoraConventionId === 'KALA_VARSHA_MASA_AHARGANA_KALI'
        ? kaliAbdaWeekday.rulerPlanet
        : sankrantiAbdaLord;
    const abdaVal = planet === activeAbdaLord ? 15 : 0;
    const abdaRecord = createStrengthCalculationRecord<number>({
      calculationId: `shadbala_kala:abda_bala:${planet}:${abdaMasaVaraHoraConventionId}`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'shadbala_kala',
      componentId: 'abda_bala',
      conventionId: abdaMasaVaraHoraConventionId,
      applicabilityStatus: 'COMPLETE',
      resolvedInputRefs: ['temporal.utcBirthInstant.julianDayUt'],
      missingInputs: [],
      sourceEvidenceRefs: ['ephemeris:solar_sankranti_mesha'],
      mathematicalModelRef: 'bphs_varsha_abda_lordship',
      intermediateValues: {
        activeAbdaLord,
        sankrantiAbdaLord,
        meshaSankrantiUtcIso: sankrantiDetails.meshaSankrantiUtcIso,
        meshaSankrantiWeekday: meshaSankrantiWeekday.sanskritVara,
        kaliAharganaAbdaLord: kaliAbdaWeekday.rulerPlanet,
        kaliAharganaDays,
      },
      rawResult: abdaVal,
      resultUnit: 'virupas',
      displayPrecision: 0,
      computationalVerification: 'verified_internal',
      sensitivity: {
        birthTimeSensitive: false,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: sankrantiAbdaLord !== kaliAbdaWeekday.rulerPlanet,
        uncertaintySources: ['methodological_variation'],
        notes: [
          `Abda lord: Sankranti=${sankrantiAbdaLord} (${meshaSankrantiWeekday.sanskritVara}) vs KaliAhargana=${kaliAbdaWeekday.rulerPlanet}.`,
        ],
      },
    });

    // 4b. Masa Bala (30V)
    const activeMasaLord =
      abdaMasaVaraHoraConventionId === 'KALA_VARSHA_MASA_AHARGANA_KALI'
        ? kaliMasaWeekday.rulerPlanet
        : sankrantiMasaLord;
    const masaVal = planet === activeMasaLord ? 30 : 0;
    const masaRecord = createStrengthCalculationRecord<number>({
      calculationId: `shadbala_kala:masa_bala:${planet}:${abdaMasaVaraHoraConventionId}`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'shadbala_kala',
      componentId: 'masa_bala',
      conventionId: abdaMasaVaraHoraConventionId,
      applicabilityStatus: 'COMPLETE',
      resolvedInputRefs: ['temporal.utcBirthInstant.julianDayUt'],
      missingInputs: [],
      sourceEvidenceRefs: ['ephemeris:solar_sankranti_masa'],
      mathematicalModelRef: 'bphs_masa_lordship',
      intermediateValues: {
        activeMasaLord,
        sankrantiMasaLord,
        currentSolarSignName: SIGNS[currentSolarSignIndex],
        masaSankrantiUtcIso: sankrantiDetails.masaSankrantiUtcIso,
        masaSankrantiWeekday: masaSankrantiWeekday.sanskritVara,
        kaliAharganaMasaLord: kaliMasaWeekday.rulerPlanet,
      },
      rawResult: masaVal,
      resultUnit: 'virupas',
      displayPrecision: 0,
      computationalVerification: 'verified_internal',
      sensitivity: {
        birthTimeSensitive: false,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: sankrantiMasaLord !== kaliMasaWeekday.rulerPlanet,
        uncertaintySources: ['methodological_variation'],
        notes: [
          `Masa lord: Sankranti=${sankrantiMasaLord} (${masaSankrantiWeekday.sanskritVara}) vs KaliAhargana=${kaliMasaWeekday.rulerPlanet}.`,
        ],
      },
    });

    // 4c. Vara (Dina) Bala (45V)
    const sunriseVaraRes = bundle.temporal.sunriseBasedAstrologicalWeekday;
    const civilVaraInfo = bundle.temporal.civilCalendarWeekday;
    const useCivilMidnightVara =
      abdaMasaVaraHoraConventionId === 'KALA_VARSHA_MASA_DINA_HORA_MIDNIGHT';

    let varaRecord: StrengthCalculationRecord<number | null>;
    const varaSunriseVal =
      sunriseVaraRes.status === 'COMPLETE' && sunriseVaraRes.weekday
        ? planet === sunriseVaraRes.weekday.rulerPlanet
          ? 45
          : 0
        : null;
    const varaMidnightVal = planet === civilVaraInfo.rulerPlanet ? 45 : 0;

    if (!useCivilMidnightVara && (sunriseVaraRes.status !== 'COMPLETE' || !sunriseVaraRes.weekday)) {
      varaRecord = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'vara_bala',
        conventionId: abdaMasaVaraHoraConventionId,
        mathematicalModelRef: 'bphs_dina_vara_lordship',
        resolvedInputRefs: ['temporal.civilCalendarWeekday'],
        missingInputs: [...sunriseVaraRes.missingInputs],
        reason: `Vara (Dina) Bala blocked under ${abdaMasaVaraHoraConventionId}: sunrise/sunset missing or polar (${sunriseVaraRes.missingInputs.join(', ')}).`,
        birthTimeSensitive: true,
        conventionSensitive: true,
        intermediateValues: { civilMidnightVariantVirupas: varaMidnightVal },
      });
    } else {
      const activeVaraLord = useCivilMidnightVara
        ? civilVaraInfo.rulerPlanet
        : sunriseVaraRes.weekday!.rulerPlanet;
      const activeVaraVal = planet === activeVaraLord ? 45 : 0;
      const divergesFromCivil =
        sunriseVaraRes.weekday !== null &&
        sunriseVaraRes.weekday.rulerPlanet !== civilVaraInfo.rulerPlanet;

      varaRecord = createStrengthCalculationRecord<number>({
        calculationId: `shadbala_kala:vara_bala:${planet}:${abdaMasaVaraHoraConventionId}`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'planet',
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'vara_bala',
        conventionId: abdaMasaVaraHoraConventionId,
        applicabilityStatus: 'COMPLETE',
        resolvedInputRefs: useCivilMidnightVara
          ? ['temporal.civilCalendarWeekday']
          : ['temporal.sunriseBasedAstrologicalWeekday'],
        missingInputs: [],
        sourceEvidenceRefs: ['temporal:astrological_vara'],
        mathematicalModelRef: 'bphs_dina_vara_lordship',
        intermediateValues: {
          activeVaraLord,
          sunriseVara: sunriseVaraRes.weekday?.sanskritVara ?? null,
          sunriseVaraLord: sunriseVaraRes.weekday?.rulerPlanet ?? null,
          civilVara: civilVaraInfo.sanskritVara,
          civilVaraLord: civilVaraInfo.rulerPlanet,
          rolledBackFromCivilDay: sunriseVaraRes.rolledBackFromCivilDay,
          sunriseVariantVirupas: varaSunriseVal,
          civilMidnightVariantVirupas: varaMidnightVal,
        },
        rawResult: activeVaraVal,
        resultUnit: 'virupas',
        displayPrecision: 0,
        computationalVerification: 'verified_internal',
        sensitivity: {
          birthTimeSensitive: true,
          sandhiOrBoundaryRisk: Boolean(sunriseVaraRes.rolledBackFromCivilDay),
          conventionSensitive: divergesFromCivil,
          uncertaintySources: divergesFromCivil
            ? ['methodological_variation', 'boundary_sensitivity']
            : [],
          notes: divergesFromCivil
            ? [
                `Issue #4 pre-sunrise rollover: sunrise Vara=${sunriseVaraRes.weekday?.rulerPlanet} vs civil midnight=${civilVaraInfo.rulerPlanet}.`,
              ]
            : [],
        },
      });
    }

    // 4d. Hora Bala (60V)
    const horaRes = bundle.temporal.planetaryHourIndex;
    let horaRecord: StrengthCalculationRecord<number | null>;
    if (horaRes.status !== 'COMPLETE' || !horaRes.horaLord) {
      horaRecord = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'hora_bala',
        conventionId: abdaMasaVaraHoraConventionId,
        mathematicalModelRef: 'bphs_planetary_hora_lordship',
        resolvedInputRefs: [],
        missingInputs: [...horaRes.missingInputs],
        reason: `Hora Bala blocked: sunrise-anchored planetary hour unavailable (${horaRes.missingInputs.join(', ')}).`,
        birthTimeSensitive: true,
        conventionSensitive: true,
      });
    } else {
      const horaVal = planet === horaRes.horaLord ? 60 : 0;
      horaRecord = createStrengthCalculationRecord<number>({
        calculationId: `shadbala_kala:hora_bala:${planet}:${abdaMasaVaraHoraConventionId}`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'planet',
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'hora_bala',
        conventionId: abdaMasaVaraHoraConventionId,
        applicabilityStatus: 'COMPLETE',
        resolvedInputRefs: ['temporal.planetaryHourIndex'],
        missingInputs: [],
        sourceEvidenceRefs: ['temporal:planetary_hora'],
        mathematicalModelRef: 'bphs_planetary_hora_lordship',
        intermediateValues: {
          horaIndex1To24: horaRes.horaIndex1To24,
          segmentHoraIndex1To12: horaRes.segmentHoraIndex1To12,
          isDayHora: horaRes.isDayHora,
          horaLord: horaRes.horaLord,
        },
        rawResult: horaVal,
        resultUnit: 'virupas',
        displayPrecision: 0,
        computationalVerification: 'verified_internal',
        sensitivity: {
          birthTimeSensitive: true,
          sandhiOrBoundaryRisk: false,
          conventionSensitive: false,
          uncertaintySources: ['input_uncertainty'],
          notes: [],
        },
      });
    }

    // 4. Combined Abda/Masa/Vara/Hora aggregate record (preserves individual parts + total)
    const amvhSub = [abdaRecord, masaRecord, varaRecord, horaRecord];
    const amvhMissing = amvhSub.filter((r) => r.applicabilityStatus !== 'COMPLETE');
    const amvhResolved = amvhSub.filter(
      (r): r is StrengthCalculationRecord<number> =>
        r.applicabilityStatus === 'COMPLETE' && typeof r.rawResult === 'number'
    );
    const amvhSubtotal = amvhResolved.reduce((acc, r) => acc + r.rawResult, 0);
    const amvhAllComplete = amvhMissing.length === 0;

    const amvhSunriseVariant =
      varaSunriseVal !== null && horaRes.status === 'COMPLETE' && horaRes.horaLord
        ? (planet === sankrantiAbdaLord ? 15 : 0) +
          (planet === sankrantiMasaLord ? 30 : 0) +
          varaSunriseVal +
          (planet === horaRes.horaLord ? 60 : 0)
        : null;
    const amvhKaliVariant =
      varaSunriseVal !== null && horaRes.status === 'COMPLETE' && horaRes.horaLord
        ? (planet === kaliAbdaWeekday.rulerPlanet ? 15 : 0) +
          (planet === kaliMasaWeekday.rulerPlanet ? 30 : 0) +
          varaSunriseVal +
          (planet === horaRes.horaLord ? 60 : 0)
        : null;
    const amvhMidnightVariant =
      horaRes.status === 'COMPLETE' && horaRes.horaLord
        ? (planet === sankrantiAbdaLord ? 15 : 0) +
          (planet === sankrantiMasaLord ? 30 : 0) +
          varaMidnightVal +
          (planet === horaRes.horaLord ? 60 : 0)
        : null;

    const abdaMasaVaraHoraRecord = createStrengthCalculationRecord<number | null>({
      calculationId: `shadbala_kala:abda_masa_vara_hora:${planet}:${abdaMasaVaraHoraConventionId}`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'shadbala_kala',
      componentId: 'abda_masa_vara_hora_bala',
      conventionId: abdaMasaVaraHoraConventionId,
      applicabilityStatus: amvhAllComplete
        ? 'COMPLETE'
        : amvhResolved.length > 0
        ? 'PARTIALLY_CALCULATED'
        : 'BLOCKED_MISSING_INPUT',
      resolvedInputRefs: amvhResolved.map((r) => r.calculationId),
      missingInputs: amvhMissing.flatMap((r) => r.missingInputs),
      sourceEvidenceRefs: amvhSub.flatMap((r) => r.sourceEvidenceRefs),
      mathematicalModelRef: 'bphs_abda_masa_vara_hora_sum',
      intermediateValues: {
        abdaVirupas: abdaRecord.rawResult,
        masaVirupas: masaRecord.rawResult,
        varaVirupas: varaRecord.rawResult,
        horaVirupas: horaRecord.rawResult,
        knownSubtotalVirupas: amvhSubtotal,
        sunriseSankrantiVariantVirupas: amvhSunriseVariant,
        kaliAharganaVariantVirupas: amvhKaliVariant,
        civilMidnightVariantVirupas: amvhMidnightVariant,
      },
      rawResult: amvhAllComplete ? amvhSubtotal : null,
      resultUnit: 'virupas',
      displayPrecision: 0,
      computationalVerification: amvhAllComplete ? 'verified_internal' : 'blocked',
      sensitivity: {
        birthTimeSensitive: true,
        sandhiOrBoundaryRisk: Boolean(sunriseVaraRes.rolledBackFromCivilDay),
        conventionSensitive: true,
        uncertaintySources: ['methodological_variation'],
        notes: amvhAllComplete
          ? []
          : [
              `Abda/Masa/Vara/Hora partial (${amvhResolved.length}/4): missing vara/hora due to solar sunrise/sunset gap; rawResult kept null.`,
            ],
      },
      limitations: amvhAllComplete
        ? []
        : ['Incomplete Abda/Masa/Vara/Hora because sunrise-dependent Vara/Hora is blocked.'],
      dependencyRefs: amvhSub.map((r) => r.calculationId),
    });

    // 5. Ayana Bala
    let ayanaRecord: StrengthCalculationRecord<number | null>;
    let ayana24Val: number | null = null;
    let ayanaTrueVal: number | null = null;

    if (!pInput || pInput.declinationDeg === null) {
      ayanaRecord = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'ayana_bala',
        conventionId: ayanaConventionId,
        mathematicalModelRef: 'bphs_ayana_declination_kranti',
        resolvedInputRefs: [],
        missingInputs: [`${planet}.declinationDeg`],
        reason: `Ayana Bala blocked: equatorial declination unavailable for ${planet}. Never coerces missing declination to 0.`,
        birthTimeSensitive: planet === 'Moon',
        conventionSensitive: true,
      });
    } else {
      const decl = assertFiniteNumber(pInput.declinationDeg, `${planet}.declinationDeg`);
      const computeAyanaFromDivisor = (divisorDeg: number): number => {
        const base =
          planet === 'Mercury'
            ? 30 * (1 + Math.abs(decl) / divisorDeg)
            : NORTHERN_AYANA_PLANETS.has(planet)
            ? 30 * (1 + decl / divisorDeg)
            : 30 * (1 - decl / divisorDeg);
        return planet === 'Sun' ? base * 2 : base;
      };
      ayana24Val = computeAyanaFromDivisor(24);
      ayanaTrueVal = computeAyanaFromDivisor(trueObliquityDeg);
      const activeAyana =
        ayanaConventionId === 'KALA_AYANA_DECLINATION_OBLIQUITY' ? ayana24Val : ayanaTrueVal;
      const declExceedsDivisor =
        Math.abs(decl) >
        (ayanaConventionId === 'KALA_AYANA_DECLINATION_OBLIQUITY' ? 24 : trueObliquityDeg);

      ayanaRecord = createStrengthCalculationRecord<number>({
        calculationId: `shadbala_kala:ayana_bala:${planet}:${ayanaConventionId}`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'planet',
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'ayana_bala',
        conventionId: ayanaConventionId,
        applicabilityStatus: 'COMPLETE',
        resolvedInputRefs: [`planets.${planet}.declinationDeg`],
        missingInputs: [],
        sourceEvidenceRefs: [`astronomical_ephemeris:${planet}:declination`],
        mathematicalModelRef: 'bphs_ayana_declination_kranti',
        intermediateValues: {
          declinationDeg: decl,
          polarityGroup:
            planet === 'Mercury'
              ? 'neutral_abs_declination'
              : NORTHERN_AYANA_PLANETS.has(planet)
              ? 'northern_plus_declination'
              : 'southern_minus_declination',
          sunDoubled: planet === 'Sun',
          classicalMaxKrantiDeg: 24,
          trueMeanObliquityDeg: trueObliquityDeg,
          classical24DegVariantVirupas: ayana24Val,
          trueObliquityVariantVirupas: ayanaTrueVal,
          declinationExceedsDivisor: declExceedsDivisor,
        },
        rawResult: activeAyana,
        resultUnit: 'virupas',
        displayPrecision: 2,
        computationalVerification: 'verified_internal',
        sensitivity: {
          birthTimeSensitive: planet === 'Moon',
          sandhiOrBoundaryRisk: Math.abs(decl) < 0.5 || declExceedsDivisor,
          conventionSensitive: Math.abs(ayana24Val - ayanaTrueVal) > 0.05,
          uncertaintySources: ['methodological_variation'],
          notes: declExceedsDivisor
            ? [`Planet latitude pushed |decl|=${Math.abs(decl).toFixed(2)}° slightly past obliquity divisor.`]
            : [],
        },
      });
    }

    // Preliminary Kala total (excluding Yuddha)
    const preSubs = [
      { key: 'natonnata', rec: natRecord },
      { key: 'paksha', rec: pakshaRecord },
      { key: 'tribhaga', rec: tribhagaRecord },
      { key: 'abdaMasaVaraHora', rec: abdaMasaVaraHoraRecord },
      { key: 'ayana', rec: ayanaRecord },
    ];
    const resolvedPre = preSubs.filter(
      (s): s is { key: string; rec: StrengthCalculationRecord<number> } =>
        s.rec.applicabilityStatus === 'COMPLETE' && typeof s.rec.rawResult === 'number'
    );
    const missingPre = preSubs
      .filter((s) => s.rec.applicabilityStatus !== 'COMPLETE')
      .map((s) => s.key);
    const preAllComplete = missingPre.length === 0;
    const preKnownSubtotal = resolvedPre.reduce((acc, s) => acc + s.rec.rawResult, 0);
    preYuddhaTotals[planet] = preAllComplete ? preKnownSubtotal : null;

    const totalWithoutYuddhaRecord = createStrengthCalculationRecord<number | null>({
      calculationId: `shadbala_kala:total_without_yuddha:${planet}:KALA_BALA_AGGREGATE_BPHS`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'shadbala_kala',
      componentId: 'kala_bala_without_yuddha',
      conventionId: 'KALA_BALA_AGGREGATE_BPHS',
      applicabilityStatus: preAllComplete
        ? 'COMPLETE'
        : resolvedPre.length > 0
        ? 'PARTIALLY_CALCULATED'
        : 'BLOCKED_MISSING_INPUT',
      resolvedInputRefs: resolvedPre.map((s) => s.rec.calculationId),
      missingInputs: preSubs.flatMap((s) => s.rec.missingInputs),
      sourceEvidenceRefs: preSubs.flatMap((s) => s.rec.sourceEvidenceRefs),
      mathematicalModelRef: 'bphs_kala_pre_yuddha_sum',
      intermediateValues: {
        natonnataVirupas: natRecord.rawResult,
        pakshaVirupas: pakshaRecord.rawResult,
        tribhagaVirupas: tribhagaRecord.rawResult,
        abdaMasaVaraHoraVirupas: abdaMasaVaraHoraRecord.rawResult,
        ayanaVirupas: ayanaRecord.rawResult,
        knownSubtotalVirupas: resolvedPre.length > 0 ? preKnownSubtotal : null,
        missingSubcomponents: missingPre,
      },
      rawResult: preAllComplete ? preKnownSubtotal : null,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: preAllComplete ? 'verified_internal' : 'blocked',
      sensitivity: {
        birthTimeSensitive: true,
        sandhiOrBoundaryRisk: preSubs.some((s) => s.rec.sensitivity.sandhiOrBoundaryRisk),
        conventionSensitive: true,
        uncertaintySources: Array.from(
          new Set(preSubs.flatMap((s) => s.rec.sensitivity.uncertaintySources))
        ),
        notes: preAllComplete
          ? []
          : [`Pre-Yuddha Kala partial: missing [${missingPre.join(', ')}].`],
      },
      limitations: preAllComplete
        ? []
        : [`Incomplete pre-Yuddha Kala Bala: missing [${missingPre.join(', ')}].`],
      dependencyRefs: preSubs.map((s) => s.rec.calculationId),
    });

    partialBundles[planet] = {
      planet,
      natonnata: natRecord,
      paksha: pakshaRecord,
      tribhaga: tribhagaRecord,
      abda: abdaRecord,
      masa: masaRecord,
      vara: varaRecord,
      hora: horaRecord,
      abdaMasaVaraHora: abdaMasaVaraHoraRecord,
      ayana: ayanaRecord,
      totalWithoutYuddha: totalWithoutYuddhaRecord,
      variantComparisons: {
        natonnataSolarMidpointVirupas: natSolarVal,
        natonnataLocalMeanClockVirupas: natLmtVal,
        pakshaConditionalMercuryVirupas: pakshaCondVal,
        pakshaMercuryAlwaysBeneficVirupas: pakshaAlwaysBenVal,
        tribhagaWithJupiterConstantVirupas: tribWithJup,
        tribhagaStrictSegmentOnlyVirupas: tribStrict,
        abdaMasaVaraHoraSunriseSankrantiVirupas: amvhSunriseVariant,
        abdaMasaVaraHoraKaliAharganaVirupas: amvhKaliVariant,
        abdaMasaVaraHoraCivilMidnightVirupas: amvhMidnightVariant,
        ayanaClassical24DegVirupas: ayana24Val,
        ayanaTrueObliquityVirupas: ayanaTrueVal,
      },
    };
  }

  // 6. Planetary War (Yuddha Bala) check across all pairs of Tara Grahas (<= 1.0° circular separation)
  const planetaryWarsDetected: PlanetaryWarPairReport[] = [];
  const yuddhaDeltaByPlanet: Record<ClassicalStrengthPlanet, number | null> = {
    Sun: 0,
    Moon: 0,
    Mars: 0,
    Mercury: 0,
    Jupiter: 0,
    Venus: 0,
    Saturn: 0,
  };
  const yuddhaBlockedMissingByPlanet: Record<ClassicalStrengthPlanet, string[]> = {
    Sun: [],
    Moon: [],
    Mars: [],
    Mercury: [],
    Jupiter: [],
    Venus: [],
    Saturn: [],
  };
  const yuddhaNotesByPlanet: Record<ClassicalStrengthPlanet, string[]> = {
    Sun: ['Sun never participates in Graha Yuddha (luminaries exempt).'],
    Moon: ['Moon never participates in Graha Yuddha (luminaries exempt).'],
    Mars: [],
    Mercury: [],
    Jupiter: [],
    Venus: [],
    Saturn: [],
  };

  for (let i = 0; i < TARA_GRAHAS.length; i++) {
    for (let j = i + 1; j < TARA_GRAHAS.length; j++) {
      const pA = TARA_GRAHAS[i];
      const pB = TARA_GRAHAS[j];
      const lonA = bundle.planets[pA]?.siderealLonDeg ?? null;
      const lonB = bundle.planets[pB]?.siderealLonDeg ?? null;
      if (lonA === null || lonB === null) continue;

      const sepDeg = shortestCircularArcDeg(lonA, lonB);
      if (sepDeg > 1.0) continue;

      const latA = bundle.planets[pA]?.eclipticLatitudeDeg ?? null;
      const latB = bundle.planets[pB]?.eclipticLatitudeDeg ?? null;
      const preA = options.preliminaryShadbalaWithoutYuddha?.[pA] ?? null;
      const preB = options.preliminaryShadbalaWithoutYuddha?.[pB] ?? null;

      const missingInputs: string[] = [];
      if (latA === null) missingInputs.push(`${pA}.eclipticLatitudeDeg`);
      if (latB === null) missingInputs.push(`${pB}.eclipticLatitudeDeg`);
      if (preA === null || !Number.isFinite(preA)) {
        missingInputs.push(`preliminaryShadbalaWithoutYuddha.${pA}`);
      }
      if (preB === null || !Number.isFinite(preB)) {
        missingInputs.push(`preliminaryShadbalaWithoutYuddha.${pB}`);
      }

      if (missingInputs.length > 0) {
        const reason = `Graha Yuddha detected between ${pA} and ${pB} (separation=${sepDeg.toFixed(4)}° <= 1.0°), but blocked due to missing [${missingInputs.join(', ')}].`;
        planetaryWarsDetected.push({
          planetA: pA,
          planetB: pB,
          longitudeADeg: lonA,
          longitudeBDeg: lonB,
          separationDeg: sepDeg,
          eclipticLatitudeADeg: latA,
          eclipticLatitudeBDeg: latB,
          winner: null,
          loser: null,
          preliminaryTotalWinnerVirupas: null,
          preliminaryTotalLoserVirupas: null,
          transferredVirupas: null,
          status: 'BLOCKED_MISSING_INPUT',
          missingInputs,
          reason,
        });
        yuddhaDeltaByPlanet[pA] = null;
        yuddhaDeltaByPlanet[pB] = null;
        yuddhaBlockedMissingByPlanet[pA].push(...missingInputs);
        yuddhaBlockedMissingByPlanet[pB].push(...missingInputs);
        yuddhaNotesByPlanet[pA].push(reason);
        yuddhaNotesByPlanet[pB].push(reason);
        continue;
      }

      // Northernmost latitude wins; exact latitude tie marked UNRESOLVED
      if (Math.abs(latA! - latB!) < 1e-9) {
        const reason = `Graha Yuddha between ${pA} and ${pB} (${sepDeg.toFixed(4)}°) has exact ecliptic latitude tie (${latA}°); winner UNRESOLVED.`;
        planetaryWarsDetected.push({
          planetA: pA,
          planetB: pB,
          longitudeADeg: lonA,
          longitudeBDeg: lonB,
          separationDeg: sepDeg,
          eclipticLatitudeADeg: latA,
          eclipticLatitudeBDeg: latB,
          winner: null,
          loser: null,
          preliminaryTotalWinnerVirupas: null,
          preliminaryTotalLoserVirupas: null,
          transferredVirupas: null,
          status: 'UNRESOLVED',
          missingInputs: [],
          reason,
        });
        yuddhaDeltaByPlanet[pA] = null;
        yuddhaDeltaByPlanet[pB] = null;
        yuddhaNotesByPlanet[pA].push(reason);
        yuddhaNotesByPlanet[pB].push(reason);
        continue;
      }

      const winner = latA! > latB! ? pA : pB;
      const loser = latA! > latB! ? pB : pA;
      const preW = winner === pA ? preA! : preB!;
      const preL = loser === pA ? preA! : preB!;
      const transfer = Math.abs(preW - preL);

      const reason = `Graha Yuddha between ${pA} (${lonA.toFixed(3)}°, lat=${latA!.toFixed(3)}°) and ${pB} (${lonB.toFixed(3)}°, lat=${latB!.toFixed(3)}°): separation=${sepDeg.toFixed(4)}° <= 1.0°. Northernmost ${winner} wins +${transfer.toFixed(2)}V from ${loser} (zero double counting across K02/Drik).`;
      planetaryWarsDetected.push({
        planetA: pA,
        planetB: pB,
        longitudeADeg: lonA,
        longitudeBDeg: lonB,
        separationDeg: sepDeg,
        eclipticLatitudeADeg: latA,
        eclipticLatitudeBDeg: latB,
        winner,
        loser,
        preliminaryTotalWinnerVirupas: preW,
        preliminaryTotalLoserVirupas: preL,
        transferredVirupas: transfer,
        status: 'COMPLETE',
        missingInputs: [],
        reason,
      });

      if (yuddhaDeltaByPlanet[winner] !== null) {
        yuddhaDeltaByPlanet[winner] = yuddhaDeltaByPlanet[winner]! + transfer;
      }
      if (yuddhaDeltaByPlanet[loser] !== null) {
        yuddhaDeltaByPlanet[loser] = yuddhaDeltaByPlanet[loser]! - transfer;
      }
      yuddhaNotesByPlanet[winner].push(reason);
      yuddhaNotesByPlanet[loser].push(reason);
    }
  }

  // Finalize Yuddha records and aggregate Kala totals
  const byPlanet = {} as Record<ClassicalStrengthPlanet, KalaSubcomponentsForPlanet>;
  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const partial = partialBundles[planet];
    const missingForYuddha = Array.from(new Set(yuddhaBlockedMissingByPlanet[planet]));
    const yuddhaDelta = yuddhaDeltaByPlanet[planet];
    const involvedWars = planetaryWarsDetected.filter(
      (w) => w.planetA === planet || w.planetB === planet
    );

    let yuddhaRecord: StrengthCalculationRecord<number | null>;
    if (yuddhaDelta === null) {
      yuddhaRecord = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'yuddha_bala',
        conventionId: 'KALA_YUDDHA_PLANETARY_WAR',
        mathematicalModelRef: 'bphs_yuddha_war_transfer',
        resolvedInputRefs: bundle.planets[planet]?.siderealLonDeg !== null ? [`planets.${planet}.siderealLonDeg`] : [],
        missingInputs: missingForYuddha,
        reason: yuddhaNotesByPlanet[planet].join(' '),
        birthTimeSensitive: true,
        conventionSensitive: true,
        intermediateValues: { involvedWars },
      });
    } else {
      const warActive = involvedWars.length > 0;
      yuddhaRecord = createStrengthCalculationRecord<number>({
        calculationId: `shadbala_kala:yuddha_bala:${planet}:KALA_YUDDHA_PLANETARY_WAR`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'planet',
        entityId: planet,
        calculationFamily: 'shadbala_kala',
        componentId: 'yuddha_bala',
        conventionId: 'KALA_YUDDHA_PLANETARY_WAR',
        applicabilityStatus: warActive ? 'PROVISIONAL' : 'COMPLETE',
        resolvedInputRefs:
          planet === 'Sun' || planet === 'Moon'
            ? [`subject:${planet}`]
            : ['taraGrahaLongitudes', ...(warActive ? ['taraGrahaEclipticLatitudes', 'preliminaryShadbalaWithoutYuddha'] : [])],
        missingInputs: [],
        sourceEvidenceRefs: ['vedic_lahiri:tara_graha_conjunctions'],
        mathematicalModelRef: 'bphs_yuddha_war_transfer',
        intermediateValues: {
          warActive,
          involvedWars,
          notes: yuddhaNotesByPlanet[planet],
        },
        rawResult: yuddhaDelta,
        resultUnit: 'virupas',
        displayPrecision: 2,
        computationalVerification: warActive ? 'provisional' : 'verified_internal',
        sensitivity: {
          birthTimeSensitive: warActive,
          sandhiOrBoundaryRisk: warActive,
          conventionSensitive: warActive,
          uncertaintySources: warActive ? ['methodological_variation', 'source_disagreement'] : [],
          notes: yuddhaNotesByPlanet[planet],
        },
        limitations: warActive
          ? ['Issue #4: Graha Yuddha differential transfer convention remains marked provisional pending external JHora/PyJHora validation.']
          : [],
      });
    }

    // Kala Bala 6-Subcomponent Aggregate (never coerces missing/blocked subcomponents)
    const all6 = [
      { key: 'natonnata', rec: partial.natonnata },
      { key: 'paksha', rec: partial.paksha },
      { key: 'tribhaga', rec: partial.tribhaga },
      { key: 'abdaMasaVaraHora', rec: partial.abdaMasaVaraHora },
      { key: 'ayana', rec: partial.ayana },
      { key: 'yuddha', rec: yuddhaRecord },
    ];
    const resolved6 = all6.filter(
      (s): s is { key: string; rec: StrengthCalculationRecord<number> } =>
        (s.rec.applicabilityStatus === 'COMPLETE' || s.rec.applicabilityStatus === 'PROVISIONAL') &&
        typeof s.rec.rawResult === 'number'
    );
    const missing6 = all6
      .filter((s) => s.rec.applicabilityStatus !== 'COMPLETE' && s.rec.applicabilityStatus !== 'PROVISIONAL')
      .map((s) => s.key);
    const all6Resolved = missing6.length === 0;
    const anyProvisional = resolved6.some((s) => s.rec.applicabilityStatus === 'PROVISIONAL');
    const totalSubtotal = resolved6.reduce((acc, s) => acc + s.rec.rawResult, 0);

    const kalaStatus: StrengthApplicabilityStatus = all6Resolved
      ? anyProvisional
        ? 'PROVISIONAL'
        : 'COMPLETE'
      : resolved6.length > 0
      ? 'PARTIALLY_CALCULATED'
      : 'BLOCKED_MISSING_INPUT';

    const yuddhaActiveOrUncertain =
      yuddhaRecord.applicabilityStatus !== 'COMPLETE' ||
      Boolean((yuddhaRecord.intermediateValues as { warActive?: boolean }).warActive);
    const activeKalaDeps = [
      partial.natonnata.methodologicalVerification,
      partial.paksha.methodologicalVerification,
      partial.tribhaga.methodologicalVerification,
      partial.abdaMasaVaraHora.methodologicalVerification,
      partial.ayana.methodologicalVerification,
      ...(yuddhaActiveOrUncertain ? [yuddhaRecord.methodologicalVerification] : []),
    ];
    const inheritedKalaMethodological = aggregateMethodologicalVerification(
      'classical_standard',
      activeKalaDeps
    );

    const totalRecord = createStrengthCalculationRecord<number | null>({
      calculationId: `shadbala_kala:total:${planet}:KALA_BALA_AGGREGATE_BPHS`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'shadbala_kala',
      componentId: 'kala_bala_total',
      conventionId: 'KALA_BALA_AGGREGATE_BPHS',
      applicabilityStatus: kalaStatus,
      resolvedInputRefs: resolved6.map((s) => s.rec.calculationId),
      missingInputs: all6.flatMap((s) => s.rec.missingInputs),
      sourceEvidenceRefs: all6.flatMap((s) => s.rec.sourceEvidenceRefs),
      mathematicalModelRef: 'bphs_kala_6_fold_sum',
      intermediateValues: {
        natonnataVirupas: partial.natonnata.rawResult,
        pakshaVirupas: partial.paksha.rawResult,
        tribhagaVirupas: partial.tribhaga.rawResult,
        abdaVirupas: partial.abda.rawResult,
        masaVirupas: partial.masa.rawResult,
        varaVirupas: partial.vara.rawResult,
        horaVirupas: partial.hora.rawResult,
        abdaMasaVaraHoraVirupas: partial.abdaMasaVaraHora.rawResult,
        ayanaVirupas: partial.ayana.rawResult,
        yuddhaVirupas: yuddhaRecord.rawResult,
        knownSubtotalVirupas: resolved6.length > 0 ? totalSubtotal : null,
        missingSubcomponents: missing6,
        inheritedMethodologicalVerification: inheritedKalaMethodological,
      },
      rawResult: all6Resolved ? totalSubtotal : null,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: all6Resolved
        ? anyProvisional
          ? 'provisional'
          : 'verified_internal'
        : 'blocked',
      methodologicalVerificationOverride: inheritedKalaMethodological,
      sensitivity: {
        birthTimeSensitive: true,
        sandhiOrBoundaryRisk: all6.some((s) => s.rec.sensitivity.sandhiOrBoundaryRisk),
        conventionSensitive: true,
        uncertaintySources: Array.from(
          new Set(all6.flatMap((s) => s.rec.sensitivity.uncertaintySources))
        ),
        notes: all6Resolved
          ? []
          : [
              `Kala Bala partial only: missing subcomponent(s) [${missing6.join(', ')}]. rawResult kept null; knownSubtotal=${totalSubtotal.toFixed(2)}V.`,
            ],
      },
      limitations: Array.from(
        new Set([
          ...(all6Resolved
            ? []
            : [`Incomplete Kala Bala: missing [${missing6.join(', ')}]; partial subtotal never masquerades as COMPLETE.`]),
          ...all6.flatMap((s) => s.rec.limitations),
        ])
      ),
      dependencyRefs: all6.map((s) => s.rec.calculationId),
      additionalAlternativeConventions: [
        natonnataConventionId,
        pakshaConventionId,
        tribhagaConventionId,
        abdaMasaVaraHoraConventionId,
        ayanaConventionId,
      ],
    });

    byPlanet[planet] = {
      ...partial,
      yuddha: yuddhaRecord,
      total: totalRecord,
    };
  }

  const excludedEntities = {} as KalaBalaFamilyResult['excludedEntities'];
  for (const entity of SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES) {
    excludedEntities[entity] = buildNonApplicableShadbalaRecord({
      chartVersion: bundle.chartFingerprint,
      entityId: entity,
      calculationFamily: 'shadbala_kala',
      componentId: 'kala_bala_total',
      conventionId: 'KALA_BALA_AGGREGATE_BPHS',
      mathematicalModelRef: 'bphs_kala_6_fold_sum',
    });
  }

  return {
    conventions: {
      natonnata: natonnataConventionId,
      paksha: pakshaConventionId,
      tribhaga: tribhagaConventionId,
      abdaMasaVaraHora: abdaMasaVaraHoraConventionId,
      ayana: ayanaConventionId,
      yuddha: 'KALA_YUDDHA_PLANETARY_WAR',
      aggregate: 'KALA_BALA_AGGREGATE_BPHS',
    },
    sankrantiDetails,
    planetaryWarsDetected,
    byPlanet,
    excludedEntities,
  };
}
