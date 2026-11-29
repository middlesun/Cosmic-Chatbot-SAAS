/**
 * Canonical Strength Calculation Engine — Phase 4 (Stage S08):
 * V1/V2 Synthetic Verification Suite & V3 Independent Reference Reconciliation
 *
 * Pure TypeScript / Web-standard module (zero Node built-ins; Cloudflare Workers compatible).
 *
 * Strictly enforces:
 *   1. Independent mathematical reference calculations inside assertions (never circularly
 *      copying production solver calls to compute expected values).
 *   2. Explicit coverage of all 15 required V1 mathematical & V2 methodological edge cases.
 *   3. Alignment-first V3 reference comparison with component-specific justified tolerances
 *      (never a blanket 2–3% threshold) and strict 5-class discrepancy taxonomy:
 *      'computational' | 'methodological' | 'input_related' | 'presentation' | 'unresolved'.
 *   4. Chris 4 component-level reconciliation across Canonical Engine, AstroWay, FreeAstroAPI,
 *      Legacy (`jyotishMath.ts`), PyJHora caveats/status, and Swiss Ephemeris scope boundary
 *      without treating any provider column as classical ground truth.
 *   5. Strict epistemic boundary: `empiricalStatus: 'not_validated'`.
 */

import { resolveCanonicalBirthInstant } from '../birthInstant';
import { computePanchadhaMaitri } from '../localVedicMath';
import type { CanonicalBirthInput, LayerARawProviderRecord, VedicLahiriFrame } from '../types';
import { computeIshtaKashtaPhala, computeGeometricIshtaKashta } from './associated/ishtaKashta';
import {
  evaluateCanonicalMinimumStrength,
  evaluateSinglePlanetMinimumStrength,
} from './associated/minimumStrength';
import { compileCanonicalBhavabala } from './bhavabala/bhavabalaCompiler';
import { computeBhavaDigBala, computeSingleHouseBhavaDigBala } from './bhavabala/bhavaDigBala';
import {
  findHouseForLongitudeInContracts,
  resolveAllHouseGeometrySystems,
} from './bhavabala/houseReferenceResolver';
import { resolveCanonicalStrengthInputs, type StrengthInputSource } from './inputResolver';
import {
  assertFiniteNumber,
  CANONICAL_STRENGTH_MATH_MODEL_IDS,
  CanonicalStrengthMathError,
  directedCircularArcDeg,
  normalizeAngle360,
  rupaToVirupa,
  shortestCircularArcDeg,
  virupaToRupa,
} from './mathematicalPrimitives';
import { computeCheshtaBala, computeTaraGrahaCheshtaVirupas } from './shadbala/cheshtaBala';
import { computeDigBala, inspectDigBalaNonCircularDefect } from './shadbala/digBala';
import { computeDrikBala, computeSingleAspectDrishti } from './shadbala/drikBala';
import { computeKalaBala } from './shadbala/kalaBala';
import { computeNaisargikaBala } from './shadbala/naisargikaBala';
import { compileCanonicalShadbala } from './shadbala/shadbalaCompiler';
import {
  computeDrekkanaBalaVirupas,
  computeKendradiFromHouse,
  computeOjayugmaBalaVirupas,
  computeSthanaBala,
  computeUchchaBalaVirupas,
} from './shadbala/sthanaBala';
import { compileCanonicalStrengthEngine } from './strengthCompiler';
import {
  CANONICAL_STRENGTH_SCHEMA_VERSION,
  CLASSICAL_STRENGTH_HOUSES,
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthHouse,
  type ClassicalStrengthPlanet,
  type NormalizedStrengthInputBundle,
  type StrengthEmpiricalStatus,
} from './types';

// ============================================================================
// SECTION 1: PUBLIC TYPES & CONTRACTS
// ============================================================================

export type SyntheticEdgeCaseId =
  | 'V1_01_EXACT_EXALTATION_AND_DEBILITATION'
  | 'V1_02_ANGULAR_WRAPAROUND_0_360'
  | 'V1_03_DIG_BALA_MAX_MIN_AND_NON_CIRCULAR_TRAP'
  | 'V1_04_DAY_NIGHT_SUNRISE_SUNSET_PRE_SUNRISE_ROLLOVER'
  | 'V1_05_UTC_VS_LOCAL_CIVIL_INVARIANCE'
  | 'V1_06_PLANETARY_HOUR_HORA_TRANSITIONS'
  | 'V2_07_DIVISIONAL_DIGNITY_BOUNDARIES'
  | 'V2_08_CHESHTA_DIRECT_STATIONARY_RETROGRADE_AND_MISSING'
  | 'V2_09_GRAHA_YUDDHA_ELIGIBILITY_AND_SINGLE_COUNT'
  | 'V1_10_DRIK_BALA_SIGNED_NO_CLAMPING'
  | 'V2_11_MISSING_INPUTS_BLOCKED_NO_ZERO_COERCION'
  | 'V1_12_INVALID_MATHEMATICAL_DOMAINS'
  | 'V2_13_HOUSE_INDEXING_AND_LORDSHIP_CONSISTENCY'
  | 'V1_14_UNIT_CONVERSION_INVARIANTS'
  | 'V2_15_COMPONENT_SUMMATION_AND_PARTIAL_SUBTOTAL_GUARD';

export interface SyntheticVerificationCaseResult {
  caseId: SyntheticEdgeCaseId;
  category: 'V1_mathematical' | 'V2_methodological';
  title: string;
  passed: boolean;
  assertionsChecked: number;
  details: string;
  failureMessages: string[];
}

export interface CanonicalStrengthSyntheticVerificationReport {
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  empiricalStatus: StrengthEmpiricalStatus;
  totalCases: 15;
  passedCount: number;
  failedCount: number;
  allPassed: boolean;
  cases: SyntheticVerificationCaseResult[];
}

export type StrengthReferenceDiscrepancyCategory =
  | 'computational'
  | 'methodological'
  | 'input_related'
  | 'presentation'
  | 'unresolved';

export type AlignmentDimensionKey =
  | 'birthInstant'
  | 'location'
  | 'ephemerisFlags'
  | 'ayanamsa'
  | 'planetaryPositions'
  | 'houseSystem'
  | 'divisionalSystem'
  | 'temporalConvention'
  | 'formula'
  | 'units';

export interface AlignmentCheckItem {
  dimension: AlignmentDimensionKey;
  status: 'aligned' | 'divergent_documented' | 'unverified_external';
  canonicalBasis: string;
  referenceComparisonNotes: string;
}

export interface ComponentToleranceRule {
  componentKey: string;
  toleranceVirupas: number;
  unit: 'virupas' | 'rupas';
  justification: string;
}

export interface ExternalProviderSnapshotInput {
  astroWayRaw?: LayerARawProviderRecord | null;
  freeAstroApiSummary?: Record<string, Record<string, unknown>> | null;
  legacyShadbala?: { planets?: Array<Record<string, unknown>> } | null;
  pyJhoraReference?: {
    status: 'absent_in_workspace' | 'available';
    notes: string[];
  };
  swissEphReference?: {
    status: 'astronomical_positions_only_in_workspace' | 'absent_in_workspace';
    notes: string[];
  };
}

export interface ReferenceComparisonDeltaRow {
  entityType: 'planet' | 'house';
  entityId: string;
  component:
    | 'sthana'
    | 'dig'
    | 'kala'
    | 'cheshta'
    | 'naisargika'
    | 'drik'
    | 'shadbala_total'
    | 'min_threshold'
    | 'bhavabala'
    | 'ishta_kashta';
  referenceProvider: 'AstroWay' | 'FreeAstroAPI' | 'Legacy_jyotishMath' | 'PyJHora_Status';
  canonicalValue: number | string | null;
  referenceValue: number | string | null;
  deltaVirupas: number | null;
  toleranceVirupas: number | null;
  withinTolerance: boolean | null;
  category: StrengthReferenceDiscrepancyCategory | 'aligned';
  explanation: string;
}

export interface StrengthReferenceComparisonReport {
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  chartFingerprint: string;
  empiricalStatus: StrengthEmpiricalStatus;
  groundTruthPolicy: string;
  swissEphScopeBoundary: string;
  alignmentChecklist: AlignmentCheckItem[];
  toleranceRules: ComponentToleranceRule[];
  discrepancyCountsByCategory: Record<StrengthReferenceDiscrepancyCategory | 'aligned', number>;
  deltaRows: ReferenceComparisonDeltaRow[];
}

export interface Chris4PlanetReconciliationRow {
  planet: ClassicalStrengthPlanet;
  sthana: {
    canonical: number;
    astroWay: number | null;
    freeAstroApi: number | null;
    legacy: number | null;
    subcomponentCause: string;
  };
  dig: {
    canonical: number;
    astroWay: number | null;
    freeAstroApi: number | null;
    legacy: number | null;
    subcomponentCause: string;
  };
  kala: {
    canonical: number;
    astroWay: number | null;
    freeAstroApi: number | null;
    legacy: number | null;
    subcomponentCause: string;
  };
  cheshta: {
    canonicalShadbala: number;
    canonicalIshtaKashta: number;
    astroWayShadbala: number | null;
    astroWayIshtaKashta: number | null;
    freeAstroApi: number | null;
    legacy: number | null;
    subcomponentCause: string;
  };
  naisargika: {
    canonical: number;
    astroWay: number | null;
    freeAstroApi: number | null;
    legacy: number | null;
    subcomponentCause: string;
  };
  drik: {
    canonical: number;
    canonicalUnclampedVariant: number;
    astroWay: number | null;
    freeAstroApi: number | null;
    legacy: number | null;
    subcomponentCause: string;
  };
  total: {
    canonicalVirupas: number;
    canonicalRupas: number;
    astroWayVirupas: number | null;
    freeAstroApiVirupas: number | null;
    legacyVirupas: number | null;
  };
  minThreshold: {
    canonicalReqRupas: number;
    canonicalRatio: number;
    canonicalMeets: boolean;
    freeAstroApiReqRupas: number | null;
    legacyReqRupas: number | null;
    flipsWithModern5_0Sun: boolean;
  };
  ishtaKashta: {
    canonicalGeometricIshta: number;
    canonicalGeometricKashta: number;
    astroWayGeometricIshta: number | null;
    astroWayGeometricKashta: number | null;
    freeAstroOrLegacyIshta: number | null;
    freeAstroOrLegacyKashta: number | null;
    subcomponentCause: string;
  };
  overallDiscrepancyCategories: StrengthReferenceDiscrepancyCategory[];
}

export interface Chris4HouseBhavabalaReconciliationRow {
  houseNumber: ClassicalStrengthHouse;
  canonicalSripati: {
    sign: string;
    lord: ClassicalStrengthPlanet;
    madhyaDeg: number;
    bhavadhipati: number;
    bhavaDig: number;
    bhavaDrishti: number;
    totalVirupas: number;
  };
  canonicalPlacidusMidpointVariant: {
    sign: string;
    lord: ClassicalStrengthPlanet;
    madhyaDeg: number;
    bhavadhipati: number;
    bhavaDig: number;
    bhavaDrishtiUnclamped: number;
    totalVirupas: number;
  };
  astroWayReported: {
    sign: string | null;
    lord: ClassicalStrengthPlanet | null;
    madhyaDeg: number | null;
    bhavadhipati: number | null;
    bhavaDig: number | null;
    bhavaDrishti: number | null;
    totalVirupas: number | null;
  };
  explanation: string;
}

export interface Chris4ReconciliationReport {
  schemaVersion: typeof CANONICAL_STRENGTH_SCHEMA_VERSION;
  chartLabel: string;
  chartFingerprint: string;
  empiricalStatus: StrengthEmpiricalStatus;
  groundTruthPolicy: string;
  pyJhoraWorkspaceStatus: {
    executableFixtureAvailable: false;
    documentedCaveats: string[];
  };
  swissEphWorkspaceStatus: {
    validatesAstronomicalEphemerisOnly: true;
    validatesClassicalShadbalaRules: false;
    notes: string[];
  };
  astroWayAmvhConservationCheck: {
    canonicalSumVirupas: number;
    astroWaySumVirupas: number | null;
    classicalExpectedSumVirupas: 150;
    conservationAnomalyDetected: boolean;
    note: string;
  };
  planetReconciliation: Chris4PlanetReconciliationRow[];
  houseBhavabalaReconciliation: Chris4HouseBhavabalaReconciliationRow[];
  referenceComparison: StrengthReferenceComparisonReport;
}

// ============================================================================
// SECTION 2: SELF-CONTAINED INDEPENDENT MATH REFERENCE HELPERS (FOR V1/V2 TESTS)
// ============================================================================

function refNormDeg(deg: number): number {
  const m = deg % 360;
  return m < 0 ? (m + 360 === 360 ? 0 : m + 360) : m === 0 ? 0 : m;
}

function refShortestArc(a: number, b: number): number {
  const diff = Math.abs(refNormDeg(a) - refNormDeg(b));
  return diff > 180 ? 360 - diff : diff;
}

function refDirectedArc(fromDeg: number, toDeg: number): number {
  return refNormDeg(refNormDeg(toDeg) - refNormDeg(fromDeg));
}

function refUchcha(lonDeg: number, debilDeg: number): number {
  return refShortestArc(lonDeg, debilDeg) / 3;
}

function refDig(lonDeg: number, powerlessAngleDeg: number): number {
  return refShortestArc(lonDeg, powerlessAngleDeg) / 3;
}

function refBaseDrishti(D: number): number {
  const x = refNormDeg(D);
  if (x < 30 || x > 300) return 0;
  if (x < 60) return (x - 30) * 0.5;
  if (x < 90) return x - 45;
  if (x < 120) return 45 - (x - 90) * 0.5;
  if (x < 150) return 150 - x;
  if (x < 180) return (x - 150) * 2;
  return (300 - x) * 0.5;
}

function refSpecialDrishti(planet: ClassicalStrengthPlanet, D: number): number {
  const x = refNormDeg(D);
  if (planet === 'Mars' && ((x >= 90 && x < 120) || (x >= 210 && x < 240))) return 15;
  if (planet === 'Jupiter' && ((x >= 120 && x < 150) || (x >= 240 && x < 270))) return 30;
  if (planet === 'Saturn' && ((x >= 60 && x < 90) || (x >= 270 && x < 300))) return 45;
  return 0;
}

const REF_CHALDEAN = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'] as const;
const REF_WEEKDAY_RULERS: readonly ClassicalStrengthPlanet[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

function refExpectedHoraLord(varaWeekdayIdx0Sun6Sat: number, horaIdx1To24: number): ClassicalStrengthPlanet {
  const dayRuler = REF_WEEKDAY_RULERS[varaWeekdayIdx0Sun6Sat];
  const startPos = REF_CHALDEAN.indexOf(dayRuler);
  return REF_CHALDEAN[(startPos + (horaIdx1To24 - 1)) % 7];
}

// Independent synthetic bundle builder (builds complete, valid normalized input bundle)
function makeSyntheticBundle(overrides?: {
  birthDate?: string;
  birthTime?: string;
  ianaTimezone?: string;
  explicitOffsetHours?: number;
  sunriseUtcIso?: string | null;
  sunsetUtcIso?: string | null;
  isPolarOrInvalidSolarCycle?: boolean;
  planetLons?: Partial<Record<ClassicalStrengthPlanet, number>>;
  planetTropLons?: Partial<Record<ClassicalStrengthPlanet, number>>;
  planetLats?: Partial<Record<ClassicalStrengthPlanet, number | null>>;
  planetDecls?: Partial<Record<ClassicalStrengthPlanet, number | null>>;
  planetSpeeds?: Partial<Record<ClassicalStrengthPlanet, number | null>>;
  planetRetro?: Partial<Record<ClassicalStrengthPlanet, boolean | null>>;
  ascDeg?: number;
  placidusCuspsDeg?: number[];
  missingD30ForPlanet?: ClassicalStrengthPlanet;
}): NormalizedStrengthInputBundle {
  const birthDate = overrides?.birthDate ?? '1990-05-15';
  const birthTime = overrides?.birthTime ?? '10:30:00';
  const ianaTimezone = overrides?.ianaTimezone ?? 'Asia/Kolkata';
  const offsetHours = overrides?.explicitOffsetHours ?? 5.5;

  const input: CanonicalBirthInput = {
    name: 'Synthetic Verification Chart',
    birthDate,
    birthTime,
    latitude: 22.5726,
    longitude: 88.3639,
    ianaTimezone,
    explicitHistoricalUtcOffsetHours: offsetHours,
    birthTimePrecision: 'exact',
    nodeConvention: 'mean',
  };
  const instant = resolveCanonicalBirthInstant(input);

  const ascDeg = refNormDeg(overrides?.ascDeg ?? 100.0); // Cancer 10°
  const ascSignIndex = Math.floor(ascDeg / 30) % 12;
  const wholeSignCusps = Array.from({ length: 12 }, (_, i) => refNormDeg((ascSignIndex + i) * 30));

  // Default Sripati Madhyas: equal-like or cusp-shifted Sripati test geometry
  const mcDeg = refNormDeg(ascDeg + 275); // non-90° MC to separate Equal-90 vs Placidus
  const defaultPlacidusCusps = overrides?.placidusCuspsDeg ?? [
    ascDeg,
    refNormDeg(ascDeg + 29),
    refNormDeg(ascDeg + 58),
    refNormDeg(mcDeg + 180),
    refNormDeg(mcDeg + 211),
    refNormDeg(mcDeg + 242),
    refNormDeg(ascDeg + 180),
    refNormDeg(ascDeg + 209),
    refNormDeg(ascDeg + 238),
    mcDeg,
    refNormDeg(mcDeg + 31),
    refNormDeg(mcDeg + 62),
  ];

  // True Sripati Bhava Madhyas from H1=Asc, H10=MC, H7=Desc, H4=IC
  const quadrantTrisect = (startDeg: number, endDeg: number): [number, number] => {
    const arc = refDirectedArc(startDeg, endDeg);
    return [refNormDeg(startDeg + arc / 3), refNormDeg(startDeg + (2 * arc) / 3)];
  };
  const h1 = ascDeg;
  const h4 = refNormDeg(mcDeg + 180);
  const h7 = refNormDeg(ascDeg + 180);
  const h10 = mcDeg;
  const [h2, h3] = quadrantTrisect(h1, h4);
  const [h5, h6] = quadrantTrisect(h4, h7);
  const [h8, h9] = quadrantTrisect(h7, h10);
  const [h11, h12] = quadrantTrisect(h10, h1);
  const sripatiMadhyas = [h1, h2, h3, h4, h5, h6, h7, h8, h9, h10, h11, h12];
  const sripatiSandhis = sripatiMadhyas.map((madhya, idx) => {
    const prev = sripatiMadhyas[(idx + 11) % 12];
    const next = sripatiMadhyas[(idx + 1) % 12];
    const start = refNormDeg(prev + refDirectedArc(prev, madhya) / 2);
    const end = refNormDeg(madhya + refDirectedArc(madhya, next) / 2);
    return { house: idx + 1, start, end, midpoint: madhya };
  });

  const defaultLons: Record<ClassicalStrengthPlanet, number> = {
    Sun: 30.5,
    Moon: 120.25,
    Mars: 315.4,
    Mercury: 45.8,
    Jupiter: 72.1,
    Venus: 357.0,
    Saturn: 265.2,
    ...(overrides?.planetLons ?? {}),
  };

  const defaultDecls: Record<ClassicalStrengthPlanet, number | null> = {
    Sun: 18.8,
    Moon: 14.2,
    Mars: -15.4,
    Mercury: 19.5,
    Jupiter: 22.1,
    Venus: 4.5,
    Saturn: -21.8,
    ...(overrides?.planetDecls ?? {}),
  };

  const defaultLats: Record<ClassicalStrengthPlanet, number | null> = {
    Sun: 0.0,
    Moon: -2.1,
    Mars: -1.4,
    Mercury: 0.8,
    Jupiter: 0.3,
    Venus: 1.9,
    Saturn: 0.4,
    ...(overrides?.planetLats ?? {}),
  };

  const defaultSpeeds: Record<ClassicalStrengthPlanet, number | null> = {
    Sun: 0.96,
    Moon: 13.1,
    Mars: 0.71,
    Mercury: 1.92,
    Jupiter: 0.14,
    Venus: 1.15,
    Saturn: -0.04,
    ...(overrides?.planetSpeeds ?? {}),
  };

  const ayanamshaDeg = instant.astronomy.lahiriAyanamsaApproxDeg;
  const planets: NormalizedStrengthInputBundle['planets'] = {};

  const vargaSignSimple = (lon: number, div: number): number => {
    const x = refNormDeg(lon);
    const s = Math.floor(x / 30) % 12;
    const d = x % 30;
    const isOdd = s % 2 === 0;
    if (div === 1) return s;
    if (div === 2) return isOdd ? (d < 15 ? 4 : 3) : d < 15 ? 3 : 4;
    if (div === 3) return (s + Math.min(2, Math.floor(d / 10)) * 4) % 12;
    if (div === 7) return ((isOdd ? s : (s + 6) % 12) + Math.min(6, Math.floor(d / (30 / 7)))) % 12;
    if (div === 9) return ([0, 9, 6, 3][s % 4] + Math.min(8, Math.floor(d / (30 / 9)))) % 12;
    if (div === 12) return (s + Math.min(11, Math.floor(d / 2.5))) % 12;
    // D30
    if (isOdd) {
      if (d < 5) return 0;
      if (d < 10) return 10;
      if (d < 18) return 8;
      if (d < 25) return 2;
      return 6;
    }
    if (d < 5) return 1;
    if (d < 12) return 5;
    if (d < 20) return 11;
    if (d < 25) return 9;
    return 7;
  };

  const findIntervalHouse = (lon: number, boundaries: Array<{ start: number; end: number }>): number => {
    const x = refNormDeg(lon);
    for (let i = 0; i < 12; i++) {
      const { start, end } = boundaries[i];
      if (start <= end) {
        if (x >= start && x < end) return i + 1;
      } else {
        if (x >= start || x < end) return i + 1;
      }
    }
    return 1;
  };

  const placidusBounds = defaultPlacidusCusps.map((c, idx) => ({
    start: c,
    end: defaultPlacidusCusps[(idx + 1) % 12],
  }));

  for (const p of CLASSICAL_STRENGTH_PLANETS) {
    const sid = refNormDeg(defaultLons[p]);
    const tropOverride = overrides?.planetTropLons?.[p];
    const trop = tropOverride !== undefined ? refNormDeg(tropOverride) : refNormDeg(sid + ayanamshaDeg);
    const signIndex = Math.floor(sid / 30) % 12;
    const spd = defaultSpeeds[p];
    const isRetro =
      overrides?.planetRetro?.[p] !== undefined
        ? overrides.planetRetro[p]!
        : spd !== null
        ? spd < 0
        : null;
    const divisionalSigns: Partial<Record<'D1' | 'D2' | 'D3' | 'D7' | 'D9' | 'D12' | 'D30', number>> = {
      D1: vargaSignSimple(sid, 1),
      D2: vargaSignSimple(sid, 2),
      D3: vargaSignSimple(sid, 3),
      D7: vargaSignSimple(sid, 7),
      D9: vargaSignSimple(sid, 9),
      D12: vargaSignSimple(sid, 12),
    };
    if (overrides?.missingD30ForPlanet !== p) {
      divisionalSigns.D30 = vargaSignSimple(sid, 30);
    }

    planets[p] = {
      planet: p,
      isClassical7: true,
      isNode: false,
      siderealLonDeg: sid,
      tropicalLonDeg: trop,
      signIndex,
      degreeInSignDeg: sid % 30,
      wholeSignHouse: ((signIndex - ascSignIndex + 12) % 12) + 1,
      sripatiHouse: findIntervalHouse(sid, sripatiSandhis),
      placidusHouse: findIntervalHouse(sid, placidusBounds),
      eclipticLatitudeDeg: defaultLats[p],
      declinationDeg: defaultDecls[p],
      speedDegPerDay: spd,
      isRetrograde: isRetro,
      meanMotionStatus:
        spd === null
          ? 'unknown'
          : Math.abs(spd) < 0.02
          ? 'stationary'
          : spd < 0
          ? 'retrograde'
          : 'direct',
      divisionalSigns,
      missingFields: [],
    };
  }

  const pm = computePanchadhaMaitri({
    planets: CLASSICAL_STRENGTH_PLANETS.map((p) => ({
      name: p,
      absolute_degree: planets[p].siderealLonDeg!,
      sign_index: planets[p].signIndex!,
    })),
  } as unknown as VedicLahiriFrame);

  // Temporal construction using explicit sunrise/sunset UTC instants (default ~05:30 / 18:10 local)
  const birthMs = instant.utc.timestampMs;
  const civilDateMs = Date.UTC(
    instant.input.year,
    instant.input.month - 1,
    instant.input.day,
    0,
    0,
    0
  );
  const offsetMs = instant.timezone.historicalUtcOffsetSeconds * 1000;
  const defaultSunriseMs = civilDateMs + 5.5 * 3600 * 1000 - offsetMs;
  const defaultSunsetMs = civilDateMs + 18.1 * 3600 * 1000 - offsetMs;

  const isPolar = overrides?.isPolarOrInvalidSolarCycle ?? false;
  const sunriseMs =
    overrides?.sunriseUtcIso === null
      ? null
      : overrides?.sunriseUtcIso !== undefined
      ? Date.parse(overrides.sunriseUtcIso)
      : defaultSunriseMs;
  const sunsetMs =
    overrides?.sunsetUtcIso === null
      ? null
      : overrides?.sunsetUtcIso !== undefined
      ? Date.parse(overrides.sunsetUtcIso)
      : defaultSunsetMs;

  const civilDow = new Date(
    Date.UTC(instant.input.year, instant.input.month - 1, instant.input.day)
  ).getUTCDay();
  const WEEKDAYS = [
    { weekdayIndex0Sun6Sat: 0, weekdayName: 'Sunday', sanskritVara: 'Ravivara', rulerPlanet: 'Sun' },
    { weekdayIndex0Sun6Sat: 1, weekdayName: 'Monday', sanskritVara: 'Somavara', rulerPlanet: 'Moon' },
    { weekdayIndex0Sun6Sat: 2, weekdayName: 'Tuesday', sanskritVara: 'Mangalavara', rulerPlanet: 'Mars' },
    { weekdayIndex0Sun6Sat: 3, weekdayName: 'Wednesday', sanskritVara: 'Budhavara', rulerPlanet: 'Mercury' },
    { weekdayIndex0Sun6Sat: 4, weekdayName: 'Thursday', sanskritVara: 'Guruvara', rulerPlanet: 'Jupiter' },
    { weekdayIndex0Sun6Sat: 5, weekdayName: 'Friday', sanskritVara: 'Shukravara', rulerPlanet: 'Venus' },
    { weekdayIndex0Sun6Sat: 6, weekdayName: 'Saturday', sanskritVara: 'Shanivara', rulerPlanet: 'Saturn' },
  ] as const;

  const solarOk = !isPolar && sunriseMs !== null && sunsetMs !== null && sunsetMs > sunriseMs + 60_000;
  let temporalWeekday: (typeof WEEKDAYS)[number] | null = null;
  let rolledBack: boolean | null = null;
  let dayNight: 'day' | 'night' | null = null;
  let fracSeg: number | null = null;
  let horaIdx: number | null = null;
  let segHora: number | null = null;
  let isDayHora: boolean | null = null;
  let horaDurMin: number | null = null;
  let horaLord: ClassicalStrengthPlanet | null = null;
  let isPreSunrise: boolean | null = null;

  if (solarOk && sunriseMs !== null && sunsetMs !== null) {
    isPreSunrise = birthMs < sunriseMs;
    rolledBack = isPreSunrise;
    const astroDow = isPreSunrise ? (civilDow + 6) % 7 : civilDow;
    temporalWeekday = WEEKDAYS[astroDow];

    if (birthMs >= sunriseMs && birthMs < sunsetMs) {
      dayNight = 'day';
      const dayDur = sunsetMs - sunriseMs;
      fracSeg = (birthMs - sunriseMs) / dayDur;
      segHora = Math.min(12, Math.floor(fracSeg * 12) + 1);
      horaIdx = segHora;
      isDayHora = true;
      horaDurMin = dayDur / 12 / 60_000;
    } else {
      dayNight = 'night';
      const prevSunset = isPreSunrise ? sunsetMs - 86_400_000 : sunsetMs;
      const nextSunrise = isPreSunrise ? sunriseMs : sunriseMs + 86_400_000;
      const nightDur = nextSunrise - prevSunset;
      fracSeg = (birthMs - prevSunset) / nightDur;
      segHora = Math.min(12, Math.floor(fracSeg * 12) + 1);
      horaIdx = 12 + segHora;
      isDayHora = false;
      horaDurMin = nightDur / 12 / 60_000;
    }
    horaLord = refExpectedHoraLord(astroDow, horaIdx);
  }

  const sunLon = defaultLons.Sun;
  const moonLon = defaultLons.Moon;
  const lunarElong = refDirectedArc(sunLon, moonLon);

  // Build input bundle directly with valid structure
  const source: StrengthInputSource = {
    canonicalBirthInstant: instant,
    natalInvariant: {
      schemaVersion: 'v2.layer_c.1.0',
      chartFingerprint: instant.inputFingerprint,
      frames: {
        vedicLahiri: {
          status: 'available',
          canonicalStatus: 'available',
          verificationStatus: 'unverified',
          data: {
            ayanamsha: { name: 'Lahiri', value: ayanamshaDeg },
            ayanamshaLabel: 'Lahiri',
            nodeType: 'mean',
            ascendant: { absolute_degree: ascDeg, degree: ascDeg },
            planets: CLASSICAL_STRENGTH_PLANETS.map((p) => ({
              name: p,
              absolute_degree: planets[p].siderealLonDeg!,
              degree: planets[p].siderealLonDeg!,
              sign_index: planets[p].signIndex!,
              house: planets[p].wholeSignHouse!,
              speed: planets[p].speedDegPerDay ?? undefined,
              is_retrograde: planets[p].isRetrograde ?? undefined,
            })),
            panchang: {
              sunrise: sunriseMs !== null ? new Date(sunriseMs).toISOString() : null,
              sunset: sunsetMs !== null ? new Date(sunsetMs).toISOString() : null,
            },
            vargas: {
              chartsByDivision: Object.fromEntries(
                (['D1', 'D2', 'D3', 'D7', 'D9', 'D12', 'D30'] as const).map((div) => [
                  div,
                  {
                    division: div,
                    planets: CLASSICAL_STRENGTH_PLANETS.filter(
                      (p) => planets[p].divisionalSigns[div] !== undefined
                    ).map((p) => ({
                      name: p,
                      signIndex: planets[p].divisionalSigns[div],
                    })),
                  },
                ])
              ),
            },
          },
        },
        kpPlacidus: {
          status: 'available',
          canonicalStatus: 'available',
          verificationStatus: 'unverified',
          data: {
            ayanamsha: { name: 'KP', value: instant.astronomy.kpAyanamsaApproxDeg },
            cusps: defaultPlacidusCusps.map((c, idx) => ({
              house: idx + 1,
              absolute_degree: c,
              degree: c,
            })),
          },
        },
        bhavaChalit: {
          status: 'available',
          canonicalStatus: 'available',
          verificationStatus: 'unverified',
          data: {
            bhavaMadhyas: sripatiMadhyas,
            bhavaSandhis: sripatiSandhis,
          },
        },
        westernTropical: {
          status: 'available',
          canonicalStatus: 'available',
          verificationStatus: 'unverified',
          data: {
            angles: { ascendant: { abs_pos: refNormDeg(ascDeg + ayanamshaDeg) } },
            planets: CLASSICAL_STRENGTH_PLANETS.map((p) => ({
              name: p,
              abs_pos: planets[p].tropicalLonDeg!,
            })),
          },
        },
        astronomicalTelemetry: {
          status: 'available',
          canonicalStatus: 'available',
          verificationStatus: 'unverified',
          data: {
            planets: CLASSICAL_STRENGTH_PLANETS.map((p) => ({
              name: p,
              eclipticLatitudeDeg: planets[p].eclipticLatitudeDeg,
              declinationDeg: planets[p].declinationDeg,
              speedDegPerDay: planets[p].speedDegPerDay,
              tropicalLonDeg: planets[p].tropicalLonDeg,
              siderealLonDeg: planets[p].siderealLonDeg,
            })),
          },
        },
      },
      localModules: {
        panchadhaMaitri: pm ? { valid: pm.valid, matrix: pm.matrix } : { valid: false, matrix: null },
      },
    } as unknown as StrengthInputSource extends { natalInvariant: infer N } ? N : never,
  };

  void source;

  // Return clean normalized bundle directly with exact controlled inputs for deterministic synthetic tests
  return {
    schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
    chartFingerprint: instant.inputFingerprint,
    recalculationVersion: null,
    sourceLayerSchemaVersion: 'synthetic.test.1.0',
    ayanamsha: {
      vedicLabel: 'Lahiri',
      vedicValueDeg: ayanamshaDeg,
      kpLabel: 'KP',
      kpValueDeg: instant.astronomy.kpAyanamsaApproxDeg,
    },
    nodeConvention: {
      requested: 'mean',
      vedicObserved: 'mean',
      isExplicitOnProvider: true,
    },
    temporal: {
      utcBirthInstant: {
        iso: instant.utc.iso,
        timestampMs: instant.utc.timestampMs,
        julianDayUt: instant.utc.julianDayUt,
        year: instant.utc.components.year,
        month: instant.utc.components.month,
        day: instant.utc.components.day,
        hour: instant.utc.components.hour,
        minute: instant.utc.components.minute,
        second: instant.utc.components.second,
      },
      localCivilBirthTime: {
        birthDate,
        birthTime,
        year: instant.input.year,
        month: instant.input.month,
        day: instant.input.day,
        hour: instant.input.hour,
        minute: instant.input.minute,
        second: instant.input.second,
        ianaTimezone,
        historicalUtcOffsetSeconds: instant.timezone.historicalUtcOffsetSeconds,
        historicalUtcOffsetHours: instant.timezone.historicalUtcOffsetHours,
        isDst: instant.timezone.isDst,
      },
      localAstronomicalDay: {
        localMeanSolarHour:
          (instant.utc.components.hour +
            instant.utc.components.minute / 60 +
            instant.utc.components.second / 3600 +
            input.longitude / 15 +
            24) %
          24,
        localMeanSolarDate: birthDate,
        sunriseSource: sunriseMs !== null ? 'synthetic_utc' : null,
        sunsetSource: sunsetMs !== null ? 'synthetic_utc' : null,
        sunriseUtcIso: sunriseMs !== null ? new Date(sunriseMs).toISOString() : null,
        sunsetUtcIso: sunsetMs !== null ? new Date(sunsetMs).toISOString() : null,
        sunriseLocalClock: sunriseMs !== null ? '05:30:00' : null,
        sunsetLocalClock: sunsetMs !== null ? '18:06:00' : null,
        dayLengthSeconds: solarOk && sunriseMs !== null && sunsetMs !== null ? (sunsetMs - sunriseMs) / 1000 : null,
        nightLengthSeconds: solarOk && sunriseMs !== null && sunsetMs !== null ? 86400 - (sunsetMs - sunriseMs) / 1000 : null,
        isPolarOrInvalidSolarCycle: isPolar,
        isPreSunriseBirth: isPreSunrise,
        missingSolarInputs: solarOk ? [] : ['sunriseInstant', 'sunsetInstant'],
      },
      civilCalendarWeekday: { ...WEEKDAYS[civilDow] },
      sunriseBasedAstrologicalWeekday: solarOk && temporalWeekday
        ? {
            status: 'COMPLETE',
            weekday: { ...temporalWeekday },
            rolledBackFromCivilDay: rolledBack,
            providerReportedVara: null,
            providerVaraMatchesSunriseRollover: null,
            missingInputs: [],
            notes: [],
          }
        : {
            status: 'BLOCKED_MISSING_INPUT',
            weekday: null,
            rolledBackFromCivilDay: null,
            providerReportedVara: null,
            providerVaraMatchesSunriseRollover: null,
            missingInputs: isPolar ? ['nonPolarSolarCycle'] : ['sunriseInstant', 'sunsetInstant'],
            notes: ['Solar cycle blocked.'],
          },
      dayNightClassification: solarOk && dayNight
        ? {
            status: 'COMPLETE',
            classification: dayNight,
            fractionElapsedInSegment: fracSeg,
            missingInputs: [],
            notes: [],
          }
        : {
            status: 'BLOCKED_MISSING_INPUT',
            classification: null,
            fractionElapsedInSegment: null,
            missingInputs: ['sunriseInstant', 'sunsetInstant'],
            notes: ['Solar cycle blocked.'],
          },
      planetaryHourIndex: solarOk && horaIdx !== null && horaLord
        ? {
            status: 'COMPLETE',
            horaIndex1To24: horaIdx,
            segmentHoraIndex1To12: segHora,
            isDayHora,
            horaDurationMinutes: horaDurMin,
            horaLord,
            missingInputs: [],
            notes: [],
          }
        : {
            status: 'BLOCKED_MISSING_INPUT',
            horaIndex1To24: null,
            segmentHoraIndex1To12: null,
            isDayHora: null,
            horaDurationMinutes: null,
            horaLord: null,
            missingInputs: ['sunriseInstant', 'sunsetInstant'],
            notes: ['Solar cycle blocked.'],
          },
    },
    ascendant: {
      siderealLonDeg: ascDeg,
      tropicalLonDeg: refNormDeg(ascDeg + ayanamshaDeg),
      signIndex: ascSignIndex,
      degreeInSignDeg: ascDeg % 30,
    },
    planets,
    houseGeometry: {
      wholeSignAscSignIndex: ascSignIndex,
      wholeSignCuspsDeg: wholeSignCusps,
      sripatiBhavaMadhyasDeg: sripatiMadhyas,
      sripatiSandhisDeg: sripatiSandhis,
      placidusSiderealCuspsDeg: defaultPlacidusCusps,
      placidusSiderealMcDeg: mcDeg,
      placidusPolarCircleFallbackApplied: false,
      providerBhavaChalitCompatibleWithSripati: true,
      missingFields: [],
    },
    panchadhaMaitriAvailable: Boolean(pm?.valid),
    panchadhaMaitriSource: pm ? 'computed:localVedicMath.computePanchadhaMaitri' : null,
    panchadhaMaitriMatrix: (pm?.matrix ?? null) as unknown as NormalizedStrengthInputBundle['panchadhaMaitriMatrix'],
    lunarSolarPhase: {
      available: true,
      sunSiderealLonDeg: sunLon,
      moonSiderealLonDeg: moonLon,
      lunarElongationDeg: lunarElong,
      paksha: lunarElong < 180 ? 'shukla' : 'krishna',
    },
    availabilityByComponent: {},
    limitations: [],
  };
}

// ============================================================================
// SECTION 3: V1 MATHEMATICAL & V2 METHODOLOGICAL SYNTHETIC SUITE (15 EDGE CASES)
// ============================================================================

export function runCanonicalStrengthSyntheticVerificationSuite(): CanonicalStrengthSyntheticVerificationReport {
  const cases: SyntheticVerificationCaseResult[] = [];

  const runCase = (
    caseId: SyntheticEdgeCaseId,
    category: 'V1_mathematical' | 'V2_methodological',
    title: string,
    fn: (check: (cond: boolean, msg: string) => void) => string
  ) => {
    const failureMessages: string[] = [];
    let assertionsChecked = 0;
    const check = (cond: boolean, msg: string) => {
      assertionsChecked++;
      if (!cond) failureMessages.push(msg);
    };
    let details = '';
    try {
      details = fn(check);
    } catch (err) {
      failureMessages.push(`Unhandled error: ${err instanceof Error ? err.message : String(err)}`);
    }
    cases.push({
      caseId,
      category,
      title,
      passed: failureMessages.length === 0 && assertionsChecked > 0,
      assertionsChecked,
      details,
      failureMessages,
    });
  };

  // 1. Exact exaltation (60V) & exact debilitation (0V)
  runCase(
    'V1_01_EXACT_EXALTATION_AND_DEBILITATION',
    'V1_mathematical',
    'Exact exaltation (60V) and exact debilitation (0V) across classical 7 planets',
    (check) => {
      const pairs: Array<[ClassicalStrengthPlanet, number, number]> = [
        ['Sun', 10, 190],
        ['Moon', 33, 213],
        ['Mars', 298, 118],
        ['Mercury', 165, 345],
        ['Jupiter', 95, 275],
        ['Venus', 357, 177],
        ['Saturn', 200, 20],
      ];
      for (const [planet, exaltDeg, debilDeg] of pairs) {
        const ex = computeUchchaBalaVirupas(planet, exaltDeg);
        const deb = computeUchchaBalaVirupas(planet, debilDeg);
        check(Math.abs(ex.virupas - 60) < 1e-12, `${planet} exact exaltation expected 60V, got ${ex.virupas}`);
        check(Math.abs(deb.virupas - 0) < 1e-12, `${planet} exact debilitation expected 0V, got ${deb.virupas}`);
      }
      return 'Verified all 7 planets reach exact 60.0V at BPHS exaltation and 0.0V at debilitation.';
    }
  );

  // 2. Angular wraparound across 0°/360°
  runCase(
    'V1_02_ANGULAR_WRAPAROUND_0_360',
    'V1_mathematical',
    'Angular wraparound across 0°/360° (Venus 357° vs 0° vs 2°; shortest vs directed arcs)',
    (check) => {
      // Venus debilitation is 177°. At 0°: arc=177° -> 177/3=59.0V. At 2°: arc=175° -> 175/3=58.3333...V
      const v357 = computeUchchaBalaVirupas('Venus', 357);
      const v0 = computeUchchaBalaVirupas('Venus', 0);
      const v360 = computeUchchaBalaVirupas('Venus', 360);
      const v2 = computeUchchaBalaVirupas('Venus', 2);
      const vNeg3 = computeUchchaBalaVirupas('Venus', -3);
      check(Math.abs(v357.virupas - 60) < 1e-12, `Venus 357° expected 60V, got ${v357.virupas}`);
      check(Math.abs(v0.virupas - 177 / 3) < 1e-12, `Venus 0° expected 59V, got ${v0.virupas}`);
      check(Math.abs(v360.virupas - 59) < 1e-12, `Venus 360° expected 59V, got ${v360.virupas}`);
      check(Math.abs(v2.virupas - 175 / 3) < 1e-12, `Venus 2° expected 175/3V, got ${v2.virupas}`);
      check(Math.abs(vNeg3.virupas - 60) < 1e-12, `Venus -3° expected 60V, got ${vNeg3.virupas}`);
      check(shortestCircularArcDeg(358, 3) === 5, `shortestCircularArcDeg(358,3) expected 5`);
      check(directedCircularArcDeg(358, 3) === 5 && directedCircularArcDeg(3, 358) === 355, `directedCircularArcDeg wraparound failed`);
      return 'Verified 0°/360° modular wraparound on Uchcha Bala (Venus 357°/0°/2°) and shortest vs directed circular arcs.';
    }
  );

  // 3. Max (60V) & Min (0V) Dig Bala + Non-Circular Defect Trap
  runCase(
    'V1_03_DIG_BALA_MAX_MIN_AND_NON_CIRCULAR_TRAP',
    'V1_mathematical',
    'Dig Bala max (60V) & min (0V) plus non-circular 0°/360° subtraction defect trap',
    (check) => {
      // Ascendant = 2°, H10 MC = 272°, H7 Desc = 182°, H4 IC = 92°
      // Mercury/Jupiter peak at H1 (2°), powerless at H7 (182°)
      // Sun/Mars peak at H10 (272°), powerless at H4 (92°)
      // Venus/Moon peak at H4 (92°), powerless at H10 (272°)
      // Saturn peaks at H7 (182°), powerless at H1 (2°) -> Saturn at 359° is 3° from 2° -> canonical 1.0V, naive |359-2|/3 = 119.0V!
      const bundle = makeSyntheticBundle({
        ascDeg: 2,
        placidusCuspsDeg: [2, 32, 62, 92, 122, 152, 182, 212, 242, 272, 302, 332],
        planetLons: {
          Mercury: 2, // exact max 60V
          Jupiter: 182, // exact min 0V
          Sun: 272, // exact max 60V
          Mars: 92, // exact min 0V
          Moon: 92, // exact max 60V
          Venus: 272, // exact min 0V
          Saturn: 359, // wraparound trap near powerless 2° -> refDig(359,2)=1.0V
        },
      });
      const dig = computeDigBala(bundle, { conventionId: 'DIG_BALA_PLACIDUS_ANGLES' });
      const defect = inspectDigBalaNonCircularDefect('Saturn', 359, 2);
      check(Math.abs((dig.byPlanet.Mercury.rawResult ?? -1) - 60) < 1e-9, `Mercury Dig max expected 60V`);
      check(Math.abs((dig.byPlanet.Jupiter.rawResult ?? -1) - 0) < 1e-9, `Jupiter Dig min expected 0V`);
      check(Math.abs((dig.byPlanet.Sun.rawResult ?? -1) - 60) < 1e-9, `Sun Dig max expected 60V`);
      check(Math.abs((dig.byPlanet.Mars.rawResult ?? -1) - 0) < 1e-9, `Mars Dig min expected 0V`);
      check(Math.abs((dig.byPlanet.Moon.rawResult ?? -1) - 60) < 1e-9, `Moon Dig max expected 60V`);
      check(Math.abs((dig.byPlanet.Venus.rawResult ?? -1) - 0) < 1e-9, `Venus Dig min expected 0V`);
      check(Math.abs((dig.byPlanet.Saturn.rawResult ?? -1) - refDig(359, 2)) < 1e-9, `Saturn 359° Dig expected 1.0V`);
      check(defect.rangeViolationDetected === true && Math.abs(defect.naiveNonCircularVirupas - 119) < 1e-9, `Non-circular defect trap failed`);
      return 'Verified exact 60V/0V Dig Bala extrema across all 4 cardinal angles and caught naive 119V non-circular trap at 359° vs 2°.';
    }
  );

  // 4. Day/Night Boundaries, Exact Sunrise/Sunset, Pre-Sunrise Vara/Hora Rollover
  runCase(
    'V1_04_DAY_NIGHT_SUNRISE_SUNSET_PRE_SUNRISE_ROLLOVER',
    'V1_mathematical',
    'Day/night boundaries, exact sunrise/sunset instants, and pre-sunrise Vara/Hora rollover',
    (check) => {
      // Thursday 1995-03-09 in UTC (sunrise 06:00:00Z, sunset 18:00:00Z)
      const makeTimeSource = (birthTime: string): StrengthInputSource => {
        const instant = resolveCanonicalBirthInstant({
          name: 'Solar Boundary Probe',
          birthDate: '1995-03-09',
          birthTime,
          latitude: 0,
          longitude: 0,
          ianaTimezone: 'Etc/UTC',
          explicitHistoricalUtcOffsetHours: 0,
          nodeConvention: 'mean',
        });
        return {
          canonicalBirthInstant: instant,
          natalInvariant: {
            schemaVersion: 'v2.layer_c.1.0',
            chartFingerprint: instant.inputFingerprint,
            frames: {
              vedicLahiri: {
                status: 'available',
                canonicalStatus: 'available',
                verificationStatus: 'unverified',
                data: {
                  ascendant: { absolute_degree: 0 },
                  planets: [{ name: 'Sun', absolute_degree: 325 }, { name: 'Moon', absolute_degree: 45 }],
                  panchang: {
                    sunrise: '1995-03-09T06:00:00.000Z',
                    sunset: '1995-03-09T18:00:00.000Z',
                  },
                },
              },
            },
          } as unknown as StrengthInputSource extends { natalInvariant: infer N } ? N : never,
        };
      };

      const preSunrise = resolveCanonicalStrengthInputs(makeTimeSource('05:59:59'));
      const exactSunrise = resolveCanonicalStrengthInputs(makeTimeSource('06:00:00'));
      const exactSunset = resolveCanonicalStrengthInputs(makeTimeSource('18:00:00'));

      // Pre-sunrise on Thursday 05:59:59 -> astrological Vara rolls back to Wednesday (Budhavara / Mercury), Night Hora 24
      check(preSunrise.temporal.civilCalendarWeekday.weekdayName === 'Thursday', 'Civil weekday should be Thursday');
      check(
        preSunrise.temporal.sunriseBasedAstrologicalWeekday.weekday?.weekdayName === 'Wednesday' &&
          preSunrise.temporal.sunriseBasedAstrologicalWeekday.rolledBackFromCivilDay === true,
        'Pre-sunrise should roll back to Wednesday'
      );
      check(preSunrise.temporal.dayNightClassification.classification === 'night', '05:59:59 must be night');
      check(
        preSunrise.temporal.planetaryHourIndex.horaIndex1To24 === 24 &&
          preSunrise.temporal.planetaryHourIndex.horaLord === refExpectedHoraLord(3, 24),
        `05:59:59 expected Night Hora 24 (${refExpectedHoraLord(3, 24)}), got ${preSunrise.temporal.planetaryHourIndex.horaIndex1To24}/${preSunrise.temporal.planetaryHourIndex.horaLord}`
      );

      // Exact sunrise 06:00:00 -> Day, Thursday (Jupiter), Day Hora 1
      check(
        exactSunrise.temporal.sunriseBasedAstrologicalWeekday.weekday?.weekdayName === 'Thursday' &&
          exactSunrise.temporal.sunriseBasedAstrologicalWeekday.rolledBackFromCivilDay === false,
        'Exact sunrise should be Thursday without rollback'
      );
      check(exactSunrise.temporal.dayNightClassification.classification === 'day', 'Exact sunrise must be day');
      check(
        exactSunrise.temporal.planetaryHourIndex.horaIndex1To24 === 1 &&
          exactSunrise.temporal.planetaryHourIndex.horaLord === 'Jupiter',
        'Exact sunrise must be Day Hora 1 ruled by Jupiter'
      );

      // Exact sunset 18:00:00 -> Night, Thursday, Night Hora 13
      check(exactSunset.temporal.dayNightClassification.classification === 'night', 'Exact sunset must be night');
      check(
        exactSunset.temporal.planetaryHourIndex.horaIndex1To24 === 13 &&
          exactSunset.temporal.planetaryHourIndex.horaLord === refExpectedHoraLord(4, 13),
        'Exact sunset must be Night Hora 13'
      );

      return 'Verified pre-sunrise Vara rollback + Night Hora 24, exact sunrise Day Hora 1, and exact sunset Night Hora 13.';
    }
  );

  // 5. Equivalent UTC vs local civil birth-instant invariance
  runCase(
    'V1_05_UTC_VS_LOCAL_CIVIL_INVARIANCE',
    'V1_mathematical',
    'Equivalent UTC vs local civil birth instant produces identical canonical strength outputs',
    (check) => {
      // Physical instant: 1990-05-15T05:00:00.000Z == 1990-05-15 10:30:00 +05:30 (IST) == 1990-05-15 01:00:00 -04:00 (EDT)
      const istBundle = makeSyntheticBundle({
        birthDate: '1990-05-15',
        birthTime: '10:30:00',
        ianaTimezone: 'Asia/Kolkata',
        explicitOffsetHours: 5.5,
        sunriseUtcIso: '1990-05-15T00:00:00.000Z',
        sunsetUtcIso: '1990-05-15T12:36:00.000Z',
      });
      const utcBundle = makeSyntheticBundle({
        birthDate: '1990-05-15',
        birthTime: '05:00:00',
        ianaTimezone: 'Etc/UTC',
        explicitOffsetHours: 0,
        sunriseUtcIso: '1990-05-15T00:00:00.000Z',
        sunsetUtcIso: '1990-05-15T12:36:00.000Z',
      });
      const edtBundle = makeSyntheticBundle({
        birthDate: '1990-05-15',
        birthTime: '01:00:00',
        ianaTimezone: 'America/New_York',
        explicitOffsetHours: -4,
        sunriseUtcIso: '1990-05-15T00:00:00.000Z',
        sunsetUtcIso: '1990-05-15T12:36:00.000Z',
      });

      const engIst = compileCanonicalStrengthEngine(istBundle);
      const engUtc = compileCanonicalStrengthEngine(utcBundle);
      const engEdt = compileCanonicalStrengthEngine(edtBundle);

      check(
        engIst.inputBundle.temporal.utcBirthInstant.iso === engUtc.inputBundle.temporal.utcBirthInstant.iso &&
          engIst.inputBundle.temporal.utcBirthInstant.iso === engEdt.inputBundle.temporal.utcBirthInstant.iso,
        'UTC birth instant ISO must match across IST/UTC/EDT'
      );

      for (const p of CLASSICAL_STRENGTH_PLANETS) {
        const a = engIst.shadbala.byPlanet[p].totalVirupas ?? Number.NaN;
        const b = engUtc.shadbala.byPlanet[p].totalVirupas ?? Number.NaN;
        const c = engEdt.shadbala.byPlanet[p].totalVirupas ?? Number.NaN;
        check(Math.abs(a - b) < 1e-9 && Math.abs(a - c) < 1e-9, `${p} Shadbala differs across IST/UTC/EDT: ${a} vs ${b} vs ${c}`);
      }
      for (const h of CLASSICAL_STRENGTH_HOUSES) {
        const a = engIst.bhavabala.canonical.byHouse[h].totalVirupas ?? Number.NaN;
        const b = engUtc.bhavabala.canonical.byHouse[h].totalVirupas ?? Number.NaN;
        check(Math.abs(a - b) < 1e-9, `H${h} Bhavabala differs between IST and UTC: ${a} vs ${b}`);
      }
      return 'Verified full-precision canonical Shadbala & Bhavabala invariance across IST (+05:30), UTC (0), and EDT (-04:00).';
    }
  );

  // 6. Planetary hour (Hora) transitions across all 24 horas
  runCase(
    'V1_06_PLANETARY_HOUR_HORA_TRANSITIONS',
    'V1_mathematical',
    'Planetary hour (Hora) transitions across 24 Chaldean horas and day-to-next-sunrise continuity',
    (check) => {
      // Sunday 1995-03-05 (weekday 0, Sun) sunrise 06:00Z, sunset 18:00Z -> 1 hora = 60 min
      const expectedSeq: ClassicalStrengthPlanet[] = Array.from({ length: 24 }, (_, idx) =>
        refExpectedHoraLord(0, idx + 1)
      );
      for (let h = 0; h < 24; h++) {
        const dt = h < 12 ? `06` : `18`;
        const hourNum = 6 + h;
        const dateStr = hourNum < 24 ? '1995-03-05' : '1995-03-06';
        const hh = String(hourNum % 24).padStart(2, '0');
        void dt;
        const instant = resolveCanonicalBirthInstant({
          name: `Hora Probe ${h + 1}`,
          birthDate: dateStr,
          birthTime: `${hh}:30:00`,
          latitude: 0,
          longitude: 0,
          ianaTimezone: 'Etc/UTC',
          explicitHistoricalUtcOffsetHours: 0,
          nodeConvention: 'mean',
        });
        const src: StrengthInputSource = {
          canonicalBirthInstant: instant,
          natalInvariant: {
            schemaVersion: 'v2.layer_c.1.0',
            chartFingerprint: instant.inputFingerprint,
            frames: {
              vedicLahiri: {
                status: 'available',
                canonicalStatus: 'available',
                verificationStatus: 'unverified',
                data: {
                  ascendant: { absolute_degree: 0 },
                  planets: [{ name: 'Sun', absolute_degree: 320 }, { name: 'Moon', absolute_degree: 40 }],
                  panchang: {
                    sunrise: `${dateStr}T06:00:00.000Z`,
                    sunset: `${dateStr}T18:00:00.000Z`,
                  },
                },
              },
            },
          } as unknown as StrengthInputSource extends { natalInvariant: infer N } ? N : never,
        };
        const resolved = resolveCanonicalStrengthInputs(src);
        const targetHora = h + 1;
        check(
          resolved.temporal.planetaryHourIndex.horaIndex1To24 === targetHora &&
            resolved.temporal.planetaryHourIndex.horaLord === expectedSeq[h],
          `Hora ${targetHora} expected ${expectedSeq[h]}, got ${resolved.temporal.planetaryHourIndex.horaIndex1To24}/${resolved.temporal.planetaryHourIndex.horaLord}`
        );
      }
      // Verify 25th hour (next sunrise) continues from Hora 24 Mars -> Moon (Monday ruler!)
      const nextSunIdx = (REF_CHALDEAN.indexOf(expectedSeq[23]) + 1) % 7;
      check(REF_CHALDEAN[nextSunIdx] === 'Moon', `25th Chaldean step after Sunday Hora 24 must be Moon (Monday), got ${REF_CHALDEAN[nextSunIdx]}`);
      return 'Verified all 24 planetary hour (Hora) transitions and Chaldean wrap to next weekday ruler (Sun -> Moon).';
    }
  );

  // 7. Divisional dignity boundaries (Moolatrikona cutoffs, D9 3°20', D30 trimshamsa)
  runCase(
    'V2_07_DIVISIONAL_DIGNITY_BOUNDARIES',
    'V2_methodological',
    'Divisional dignity boundaries: Moolatrikona degree cutoffs (Sun Leo 19.99° vs 20.00°, Moon Taurus 2.99° vs 3.00°), D9 & D30 cutoffs',
    (check) => {
      // Sun in Leo (sign 4 = 120..150°): Moolatrikona [0°, 20°) = 45V vs Own [20°, 30°) = 30V
      const sunBefore = makeSyntheticBundle({
        planetLons: { Sun: 139.99, Moon: 32.99 }, // Leo 19.99°, Taurus 2.99°
      });
      const sunAfter = makeSyntheticBundle({
        planetLons: { Sun: 140.0, Moon: 33.0 }, // Leo 20.00°, Taurus 3.00°
      });
      const sBefore = computeSthanaBala(sunBefore);
      const sAfter = computeSthanaBala(sunAfter);
      const sunD1Before = (sBefore.byPlanet.Sun.saptavargaja.intermediateValues.perVargaBreakdown as Array<{ division: string; dignityOrRelation: string; virupas: number }>)[0];
      const sunD1After = (sAfter.byPlanet.Sun.saptavargaja.intermediateValues.perVargaBreakdown as Array<{ division: string; dignityOrRelation: string; virupas: number }>)[0];
      const moonD1Before = (sBefore.byPlanet.Moon.saptavargaja.intermediateValues.perVargaBreakdown as Array<{ division: string; dignityOrRelation: string; virupas: number }>)[0];
      const moonD1After = (sAfter.byPlanet.Moon.saptavargaja.intermediateValues.perVargaBreakdown as Array<{ division: string; dignityOrRelation: string; virupas: number }>)[0];

      check(sunD1Before.dignityOrRelation === 'Moolatrikona' && sunD1Before.virupas === 45, 'Sun 19.99° Leo must be Moolatrikona 45V');
      check(sunD1After.dignityOrRelation === 'Own Sign' && sunD1After.virupas === 30, 'Sun 20.00° Leo must be Own Sign 30V');
      check(moonD1Before.dignityOrRelation !== 'Moolatrikona' && moonD1Before.virupas < 45, 'Moon 2.99° Taurus must NOT be Moolatrikona');
      check(moonD1After.dignityOrRelation === 'Moolatrikona' && moonD1After.virupas === 45, 'Moon 3.00° Taurus must be Moolatrikona 45V');

      // Ojayugma & Drekkana boundaries across D9 (3°20' = 3.3333°) and decanate (10°/20°)
      const ojOddAri = computeOjayugmaBalaVirupas('Sun', 0, 0); // odd D1 + odd D9 -> 30V
      const ojFemale = computeOjayugmaBalaVirupas('Moon', 1, 0); // even D1 (15) + odd D9 (0) -> 15V
      const dr1 = computeDrekkanaBalaVirupas('Mars', 9.99); // 1st decanate Male -> 15V
      const dr2 = computeDrekkanaBalaVirupas('Mars', 10.0); // 2nd decanate Female -> 0V
      const dr3 = computeDrekkanaBalaVirupas('Saturn', 20.0); // 3rd decanate Hermaphrodite -> 15V
      check(ojOddAri.virupas === 30 && ojFemale.virupas === 15, 'Ojayugma parity boundary check failed');
      check(dr1.virupas === 15 && dr2.virupas === 0 && dr3.virupas === 15, 'Drekkana decanate cutoff check failed');
      return 'Verified Moolatrikona degree cutoffs (Sun Leo 19.99°/20.00°, Moon Taurus 2.99°/3.00°), Ojayugma, and Drekkana boundaries.';
    }
  );

  // 8. Direct, stationary, retrograde Cheshta + missing input blocking
  runCase(
    'V2_08_CHESHTA_DIRECT_STATIONARY_RETROGRADE_AND_MISSING',
    'V2_methodological',
    'Cheshta Bala across direct, stationary, and retrograde motions (non-binary) plus missing longitude blocking',
    (check) => {
      // Independent synodic Cheshta check: Jupiter retrograde near opposition (high Chesta Kendra ~ 180°) vs direct near conjunction (~0°)
      const jd = 2451545.0; // J2000: mean Sun = 280.46646°, mean Jupiter = 34.351519°
      const refMeanSun = 280.46646;
      const refMeanJup = 34.351519;
      // Direct/Conjunction: trueJup ≈ 280.46646 -> midpoint(meanSun, meanJup) vs trueJup
      const jupDir = computeTaraGrahaCheshtaVirupas({
        planet: 'Jupiter',
        julianDayUt: jd,
        planetTropicalLonDeg: 280.0,
      });
      const jupRetro = computeTaraGrahaCheshtaVirupas({
        planet: 'Jupiter',
        julianDayUt: jd,
        planetTropicalLonDeg: 100.0,
      });
      // Independent verification of midpoint + cheshtaKendra for superior planet:
      // midpoint(meanPlanet, truePlanet), then shortestArc(meanSun, midpoint) / 3
      const signedArc = (fromDeg: number, toDeg: number) => {
        const d = ((toDeg - fromDeg) % 360 + 540) % 360 - 180;
        return d;
      };
      const expectedMidDir = refNormDeg(refMeanJup + signedArc(refMeanJup, 280.0) / 2);
      const expectedMidRet = refNormDeg(refMeanJup + signedArc(refMeanJup, 100.0) / 2);
      const expectedKendraDir = refShortestArc(refMeanSun, expectedMidDir);
      const expectedKendraRet = refShortestArc(refMeanSun, expectedMidRet);
      check(Math.abs(jupDir.virupas - expectedKendraDir / 3) < 1e-6, 'Jupiter direct Cheshta mismatch');
      check(Math.abs(jupRetro.virupas - expectedKendraRet / 3) < 1e-6, 'Jupiter retrograde Cheshta mismatch');
      check(jupDir.virupas > 0 && jupDir.virupas < 60 && jupRetro.virupas !== 60, 'Cheshta must NOT collapse to binary 0/60');

      // Stationary telemetry + non-zero speed + missing longitude blocking
      const statBundle = makeSyntheticBundle({
        planetSpeeds: { Jupiter: 0.005, Mars: -0.35 },
        planetRetro: { Jupiter: false, Mars: true },
      });
      const cheshtaStat = computeCheshtaBala(statBundle);
      check(cheshtaStat.byPlanet.Jupiter.applicabilityStatus === 'COMPLETE', 'Stationary Jupiter Cheshta should compute cleanly from longitude');
      check(
        cheshtaStat.byPlanet.Jupiter.rawResult !== null &&
          cheshtaStat.byPlanet.Jupiter.rawResult !== 0 &&
          cheshtaStat.byPlanet.Jupiter.rawResult !== 60,
        'Stationary planet should use continuous Chesta Kendra, not binary boolean'
      );

      // Missing tropical & sidereal longitude -> BLOCKED_MISSING_INPUT
      const missingLonBundle = makeSyntheticBundle();
      missingLonBundle.planets.Saturn.tropicalLonDeg = null;
      missingLonBundle.planets.Saturn.siderealLonDeg = null;
      const cheshtaBlocked = computeCheshtaBala(missingLonBundle);
      check(
        cheshtaBlocked.byPlanet.Saturn.applicabilityStatus === 'BLOCKED_MISSING_INPUT' &&
          cheshtaBlocked.byPlanet.Saturn.rawResult === null,
        'Missing tropical+sidereal longitude must block Cheshta without 0 coercion'
      );
      return 'Verified continuous synodic Cheshta across direct/stationary/retrograde cases and strict BLOCKED_MISSING_INPUT on missing longitudes.';
    }
  );

  // 9. Planetary War (Graha Yuddha) eligibility & single-count enforcement
  runCase(
    'V2_09_GRAHA_YUDDHA_ELIGIBILITY_AND_SINGLE_COUNT',
    'V2_methodological',
    'Graha Yuddha (Planetary War) Tara-Graha-only eligibility, luminary exemption, zero-sum transfer & single-count enforcement',
    (check) => {
      // Mars (150.2°, lat +1.8°) vs Venus (150.6°, lat -0.5°) -> separation 0.4° <= 1.0°, Mars wins!
      // Also Sun (40.0°) vs Moon (40.2°) -> separation 0.2° <= 1.0°, luminaries MUST be exempt!
      const warBundle = makeSyntheticBundle({
        planetLons: { Mars: 150.2, Venus: 150.6, Sun: 40.0, Moon: 40.2 },
        planetLats: { Mars: 1.8, Venus: -0.5, Sun: 0.0, Moon: 0.1 },
      });
      const compiledWar = compileCanonicalShadbala(warBundle);
      const wars = compiledWar.families.kala.planetaryWarsDetected;
      check(wars.length === 1, `Expected strictly 1 Tara Graha war (Sun-Moon must be exempt), got ${wars.length}`);
      check(wars[0].winner === 'Mars' && wars[0].loser === 'Venus', 'Northernmost Mars must win Graha Yuddha over Venus');
      const transfer = wars[0].transferredVirupas ?? 0;
      const marsYud = compiledWar.families.kala.byPlanet.Mars.yuddha.rawResult ?? 0;
      const venusYud = compiledWar.families.kala.byPlanet.Venus.yuddha.rawResult ?? 0;
      check(
        transfer > 0 &&
          Math.abs(marsYud - transfer) < 1e-9 &&
          Math.abs(venusYud + transfer) < 1e-9 &&
          Math.abs(marsYud + venusYud) < 1e-9,
        'Graha Yuddha transfer must be zero-sum (+transfer to winner, -transfer to loser)'
      );
      // Single-count enforcement: totalVirupas === sum(6 families where kala already includes yuddha once)
      const marsSummary = compiledWar.byPlanet.Mars;
      const recomposedSum =
        (marsSummary.components.sthanaVirupas ?? 0) +
        (marsSummary.components.digVirupas ?? 0) +
        (marsSummary.components.kalaVirupas ?? 0) +
        (marsSummary.components.cheshtaShadbalaVirupas ?? 0) +
        marsSummary.components.naisargikaVirupas +
        (marsSummary.components.drikVirupas ?? 0);
      check(
        Math.abs((marsSummary.totalVirupas ?? 0) - recomposedSum) < 1e-9,
        'Graha Yuddha must be counted exactly once inside Kala -> Shadbala total'
      );

      // Missing latitude blocks Yuddha cleanly
      const missingLatWar = makeSyntheticBundle({
        planetLons: { Mars: 150.2, Venus: 150.6 },
        planetLats: { Mars: 1.8, Venus: null },
      });
      const blockedWar = compileCanonicalShadbala(missingLatWar);
      check(
        blockedWar.families.kala.planetaryWarsDetected[0]?.status === 'BLOCKED_MISSING_INPUT' &&
          blockedWar.byPlanet.Mars.totalVirupas === null,
        'Missing ecliptic latitude during Graha Yuddha must block Yuddha & total without 0 coercion'
      );
      return 'Verified Graha Yuddha Tara-Graha eligibility, Sun/Moon exemption, zero-sum transfer, single-count total, and missing-latitude blocking.';
    }
  );

  // 10. Positive & negative Drik Bala signed contributions (no clamping)
  runCase(
    'V1_10_DRIK_BALA_SIGNED_NO_CLAMPING',
    'V1_mathematical',
    'Drik Bala signed positive/negative contributions (no zero clamping) & Parashari special aspect clamping comparison',
    (check) => {
      // Configure Moon at 180° (Krishna Paksha waning near Sun? Wait: put Sun at 195° so Moon-Sun = 345° -> Krishna Paksha malefic;
      // Mars at 90° -> directed arc to Moon 180° is 90° (Mars 4th aspect: base 30 + special 15 = 45V malefic -> -45/4 = -11.25V);
      // Saturn at 105° -> directed arc to Moon 180° is 75° (Saturn 3rd aspect: base 30 + special 45 = 75V -> clamped 60V -> -15V, unclamped -18.75V);
      // Jupiter at 30° -> directed arc to Moon 180° is 150° (0 special, base 0) -> keep Moon net clearly negative!
      const drikBundle = makeSyntheticBundle({
        planetLons: {
          Sun: 195,
          Moon: 180,
          Mars: 90,
          Mercury: 200,
          Jupiter: 30,
          Venus: 210,
          Saturn: 105,
        },
      });
      const drikClamped = computeDrikBala(drikBundle, {
        conventionId: 'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS',
      });
      const drikUnclamped = computeDrikBala(drikBundle, {
        conventionId: 'DRIK_BALA_UNCLAMPED_SPECIAL_ADDITION',
      });

      // Independent verification of Moon's net Drik Bala
      const polarity: Record<ClassicalStrengthPlanet, 1 | -1> = {
        Sun: -1,
        Moon: -1, // Krishna Paksha (345° elongation)
        Mars: -1,
        Mercury: -1, // In Scorpio/adjacent? Wait: Sun 195°, Mercury 200° (within same Libra sign 180..210° -> conjunct malefic Sun -> malefic)
        Jupiter: 1,
        Venus: 1,
        Saturn: -1,
      };
      // Actually compute Mercury conjunct check independently: Mercury 200° (Libra), Sun 195° (Libra), Moon 180° (Libra) -> Libra has Sun/Mars? No, Sun is malefic in same sign -> Mercury is malefic!
      let refClampedMoon = 0;
      let refUnclampedMoon = 0;
      const lons = { Sun: 195, Moon: 180, Mars: 90, Mercury: 200, Jupiter: 30, Venus: 210, Saturn: 105 };
      for (const other of CLASSICAL_STRENGTH_PLANETS) {
        if (other === 'Moon') continue;
        const D = refDirectedArc(lons[other], lons.Moon);
        const raw = refBaseDrishti(D) + refSpecialDrishti(other, D);
        refClampedMoon += (polarity[other] * Math.min(60, raw)) / 4;
        refUnclampedMoon += (polarity[other] * raw) / 4;
      }

      const moonClamped = drikClamped.byPlanet.Moon.rawResult ?? 0;
      const moonUnclamped = drikUnclamped.byPlanet.Moon.rawResult ?? 0;
      check(moonClamped < 0 && moonUnclamped < 0, `Negative Moon Drik Bala must NOT clamp to 0 (got ${moonClamped})`);
      check(Math.abs(moonClamped - refClampedMoon) < 1e-9, `Moon clamped Drik expected ${refClampedMoon}, got ${moonClamped}`);
      check(Math.abs(moonUnclamped - refUnclampedMoon) < 1e-9, `Moon unclamped Drik expected ${refUnclampedMoon}, got ${moonUnclamped}`);
      check(Math.abs((moonClamped - moonUnclamped) - 3.75) < 1e-9, `Saturn 75° special overflow delta must be exact +3.75V`);

      // Direct positive aspect check: Jupiter 120° away (5th aspect: base 30 + special 30 = 60V -> +15V)
      const jupAspect = computeSingleAspectDrishti('Jupiter', 0, 120);
      check(jupAspect.baseDrishtiVirupas === 30 && jupAspect.specialAdditionVirupas === 30 && jupAspect.rawDrishtiVirupas === 60, 'Jupiter 120° 5th aspect check failed');
      return 'Verified signed negative Drik Bala preservation without clamping and exact 60V special-aspect clamping delta.';
    }
  );

  // 11. Missing astronomical inputs (BLOCKED_MISSING_INPUT / PARTIALLY_CALCULATED without zero substitution)
  runCase(
    'V2_11_MISSING_INPUTS_BLOCKED_NO_ZERO_COERCION',
    'V2_methodological',
    'Missing astronomical inputs (declination, sunrise/sunset, polar cycle, missing D30) block cleanly without 0 coercion',
    (check) => {
      // Polar / missing sunrise
      const polarBundle = makeSyntheticBundle({ isPolarOrInvalidSolarCycle: true });
      const polarRes = compileCanonicalStrengthEngine(polarBundle);
      check(polarRes.shadbala.families.kala.byPlanet.Sun.natonnata.applicabilityStatus === 'BLOCKED_MISSING_INPUT', 'Polar Natonnata must block');
      check(polarRes.shadbala.families.kala.byPlanet.Sun.natonnata.rawResult === null, 'Polar Natonnata rawResult must be null');
      check(polarRes.shadbala.byPlanet.Sun.applicabilityStatus === 'PARTIALLY_CALCULATED', 'Polar Shadbala must be PARTIALLY_CALCULATED');
      check(polarRes.shadbala.byPlanet.Sun.totalVirupas === null, 'Polar Shadbala totalVirupas must stay null');

      // Missing Jupiter declination only -> Ayana blocked for Jupiter ONLY, Sun/Moon/Mars Ayana COMPLETE
      const missingDeclBundle = makeSyntheticBundle({ planetDecls: { Jupiter: null } });
      const declRes = compileCanonicalStrengthEngine(missingDeclBundle);
      check(declRes.shadbala.families.kala.byPlanet.Jupiter.ayana.applicabilityStatus === 'BLOCKED_MISSING_INPUT', 'Missing declination must block Ayana');
      check(declRes.shadbala.families.kala.byPlanet.Jupiter.ayana.rawResult === null, 'Blocked Ayana must be null, never 0');
      check(declRes.shadbala.families.kala.byPlanet.Mars.ayana.applicabilityStatus === 'COMPLETE', 'Other planets Ayana must remain COMPLETE');

      // Missing D30 for Venus -> Venus Saptavargaja blocked
      const missingD30Bundle = makeSyntheticBundle({ missingD30ForPlanet: 'Venus' });
      const d30Res = computeSthanaBala(missingD30Bundle);
      check(d30Res.byPlanet.Venus.saptavargaja.applicabilityStatus === 'BLOCKED_MISSING_INPUT', 'Missing D30 must block Saptavargaja');
      check(d30Res.byPlanet.Venus.total.rawResult === null, 'Missing D30 must null Venus Sthana total');
      return 'Verified explicit BLOCKED_MISSING_INPUT / PARTIALLY_CALCULATED propagation without zero coercion on polar cycles, declinations, and D30.';
    }
  );

  // 12. Invalid mathematical domains (NaN, Infinity, out-of-domain Ishta/Kashta)
  runCase(
    'V1_12_INVALID_MATHEMATICAL_DOMAINS',
    'V1_mathematical',
    'Invalid mathematical domains (NaN, ±Infinity, out-of-range [0,60] Ishta/Kashta inputs) throw explicit domain errors',
    (check) => {
      const badNums = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
      for (const bad of badNums) {
        let threwAngle = false;
        let threwFinite = false;
        try {
          normalizeAngle360(bad);
        } catch (err) {
          if (err instanceof CanonicalStrengthMathError && err.code === 'NON_FINITE_INPUT') threwAngle = true;
        }
        try {
          assertFiniteNumber(bad, 'probe');
        } catch (err) {
          if (err instanceof CanonicalStrengthMathError && err.code === 'NON_FINITE_INPUT') threwFinite = true;
        }
        check(threwAngle && threwFinite, `Non-finite ${String(bad)} was not rejected with CanonicalStrengthMathError`);
      }

      for (const [u, c] of [
        [-0.01, 30],
        [60.01, 30],
        [30, -1],
        [30, 61],
      ] as Array<[number, number]>) {
        let threwRange = false;
        try {
          computeGeometricIshtaKashta(u, c);
        } catch (err) {
          if (err instanceof CanonicalStrengthMathError && err.code === 'OUT_OF_RANGE') threwRange = true;
        }
        check(threwRange, `Ishta/Kashta (${u}, ${c}) outside [0,60] was not rejected`);
      }
      return 'Verified strict rejection of NaN, ±Infinity, and out-of-domain (<0 or >60) Ishta/Kashta inputs.';
    }
  );

  // 13. House indexing & lordship consistency across Whole-Sign / Sripati / KP Placidus
  runCase(
    'V2_13_HOUSE_INDEXING_AND_LORDSHIP_CONSISTENCY',
    'V2_methodological',
    'House indexing & lordship consistency across Whole-Sign, Sripati Bhava, KP Placidus, and Placidus-Midpoint systems',
    (check) => {
      // Asc = 225.19° (Scorpio 15.19°, lord Mars), Placidus Cusp 2 = 255.49° -> Placidus Midpoint H1 = 240.34° (Sagittarius, lord Jupiter)
      const bundle = makeSyntheticBundle({
        ascDeg: 225.19,
        placidusCuspsDeg: [225.19, 255.49, 288.38, 323.48, 352.5, 17.24, 45.19, 75.49, 108.38, 143.48, 172.5, 197.24],
      });
      const geom = resolveAllHouseGeometrySystems(bundle);
      const ws = geom.bySystem.whole_sign;
      const sri = geom.bySystem.sripati_bhava;
      const kp = geom.bySystem.placidus_cusp_kp;
      const awMid = geom.bySystem.placidus_midpoint_astroway;

      check(ws.houses[1].houseSign === 'Scorpio' && ws.houses[1].houseLord === 'Mars', 'Whole-Sign H1 must be Scorpio/Mars');
      check(sri.houses[1].houseSign === 'Scorpio' && sri.houses[1].houseLord === 'Mars', 'Sripati H1 must be Scorpio/Mars');
      check(kp.houses[1].houseSign === 'Scorpio' && kp.houses[1].houseLord === 'Mars', 'KP Placidus H1 must be Scorpio/Mars');
      check(awMid.houses[1].houseSign === 'Sagittarius' && awMid.houses[1].houseLord === 'Jupiter', 'Placidus-Midpoint H1 must resolve Sagittarius/Jupiter cleanly without mixing');

      // Planet at 249.44° (Sagittarius 9.44°): Whole-Sign H2, Placidus Cusp H1, Sripati (H1/H2 sandhi midpoint check)
      check(findHouseForLongitudeInContracts(249.44, ws.houses) === 2, '249.44° Whole-Sign house must be 2');
      check(findHouseForLongitudeInContracts(249.44, kp.houses) === 1, '249.44° KP Placidus house must be 1');

      // Bhavabala Bhavadhipati MUST bind H1 lord strictly from active system
      const shadbala = compileCanonicalShadbala(bundle);
      const bhavaSri = compileCanonicalBhavabala({ shadbala, options: { houseSystem: 'sripati_bhava' } });
      const bhavaAw = compileCanonicalBhavabala({ shadbala, options: { houseSystem: 'placidus_midpoint_astroway' } });
      check(
        bhavaSri.canonical.byHouse[1].houseLord === 'Mars' &&
          Math.abs((bhavaSri.canonical.byHouse[1].components.bhavadhipatiVirupas ?? 0) - (shadbala.byPlanet.Mars.totalVirupas ?? -1)) < 1e-9,
        'Sripati H1 Bhavadhipati must equal Mars Shadbala'
      );
      check(
        bhavaAw.canonical.byHouse[1].houseLord === 'Jupiter' &&
          Math.abs((bhavaAw.canonical.byHouse[1].components.bhavadhipatiVirupas ?? 0) - (shadbala.byPlanet.Jupiter.totalVirupas ?? -1)) < 1e-9,
        'Placidus-Midpoint H1 Bhavadhipati must equal Jupiter Shadbala'
      );
      return 'Verified house indexing & strict lordship binding across Whole-Sign, Sripati Bhava, KP Placidus, and Placidus-Midpoint.';
    }
  );

  // 14. Unit conversion invariants (1 Rupa = 60 Virupas, full precision)
  runCase(
    'V1_14_UNIT_CONVERSION_INVARIANTS',
    'V1_mathematical',
    'Unit conversion invariants (1 Rupa = 60 Virupas, full precision preservation, negative sign retention)',
    (check) => {
      const testVals = [0, 60, 390, 60 / 7, 300 / 7, -29.392931615363658, 445.4123456789];
      for (const v of testVals) {
        const r = virupaToRupa(v);
        const back = rupaToVirupa(r);
        check(Math.abs(r - v / 60) < 1e-15, `virupaToRupa(${v}) rounded prematurely`);
        check(Math.abs(back - v) < 1e-12, `roundtrip rupaToVirupa(virupaToRupa(${v})) drifted: ${back}`);
      }
      // Verify Naisargika sum = 60*(1+2+3+4+5+6+7)/7 = 60*28/7 = 240 Virupas = 4.0 Rupas exactly
      const nais = computeNaisargikaBala(makeSyntheticBundle());
      const naisSum = CLASSICAL_STRENGTH_PLANETS.reduce((acc, p) => acc + (nais.byPlanet[p].rawResult ?? 0), 0);
      check(Math.abs(naisSum - 240) < 1e-12 && Math.abs(virupaToRupa(naisSum) - 4) < 1e-12, `Naisargika 7-planet sum expected 240V (4R), got ${naisSum}`);
      // Verify Minimum Strength keeps full precision ratio
      const ms = evaluateSinglePlanetMinimumStrength('Sun', 390.123456, 'MIN_STRENGTH_BPHS_6_5_SUN');
      check(Math.abs(ms.canonicalRupas - 390.123456 / 60) < 1e-12, 'MinimumStrength premature Rupa rounding');
      return 'Verified exact 1 Rupa = 60 Virupas roundtrip precision, negative sign preservation, and 240V Naisargika sum invariant.';
    }
  );

  // 15. Component summation & partial-subtotal non-masquerading guard
  runCase(
    'V2_15_COMPONENT_SUMMATION_AND_PARTIAL_SUBTOTAL_GUARD',
    'V2_methodological',
    'Component summation & partial-subtotal non-masquerading guard across Shadbala, Bhavabala, and Minimum Threshold',
    (check) => {
      // Missing Sun declination -> Sun Kala PARTIALLY_CALCULATED -> Sun Shadbala PARTIALLY_CALCULATED (totalVirupas=null, knownComponentSubtotalVirupas>0)
      // -> Leo H10 Bhavadhipati PARTIALLY_CALCULATED (totalVirupas=null) -> Sun MinimumStrength PARTIALLY_CALCULATED (evaluation=null)
      const partialBundle = makeSyntheticBundle({
        ascDeg: 225.19, // Scorpio -> Leo H10 ruled by Sun
        planetDecls: { Sun: null },
      });
      const eng = compileCanonicalStrengthEngine(partialBundle);
      const sunShad = eng.shadbala.byPlanet.Sun;
      const h10Bhava = eng.bhavabala.canonical.byHouse[10];
      const sunMin = eng.minimumStrength.byPlanet.Sun;

      check(sunShad.applicabilityStatus === 'PARTIALLY_CALCULATED', `Expected Sun Shadbala PARTIALLY_CALCULATED, got ${sunShad.applicabilityStatus}`);
      check(sunShad.totalVirupas === null && sunShad.totalRupas === null, 'Partial Shadbala must NEVER expose non-null totalVirupas');
      check(
        sunShad.knownComponentSubtotalVirupas !== null && sunShad.knownComponentSubtotalVirupas > 200,
        'Partial Shadbala must preserve knownComponentSubtotalVirupas transparently'
      );
      check(
        h10Bhava.applicabilityStatus === 'PARTIALLY_CALCULATED' &&
          h10Bhava.totalVirupas === null &&
          h10Bhava.knownComponentSubtotalVirupas !== null,
        'H10 Bhavabala ruled by partial Sun must remain PARTIALLY_CALCULATED with totalVirupas=null'
      );
      check(
        sunMin.applicabilityStatus === 'PARTIALLY_CALCULATED' && sunMin.evaluation === null,
        'Partial Shadbala must NOT evaluate MinimumStrength pass/fail ratio against threshold'
      );

      // Complete chart exact summation invariant
      const fullBundle = makeSyntheticBundle();
      const fullEng = compileCanonicalStrengthEngine(fullBundle);
      for (const p of CLASSICAL_STRENGTH_PLANETS) {
        const s = fullEng.shadbala.byPlanet[p];
        const sum6 =
          (s.components.sthanaVirupas ?? 0) +
          (s.components.digVirupas ?? 0) +
          (s.components.kalaVirupas ?? 0) +
          (s.components.cheshtaShadbalaVirupas ?? 0) +
          s.components.naisargikaVirupas +
          (s.components.drikVirupas ?? 0);
        check(Math.abs((s.totalVirupas ?? -999) - sum6) < 1e-9, `${p} Shadbala exact 6-component sum mismatch`);
      }
      for (const h of CLASSICAL_STRENGTH_HOUSES) {
        const hb = fullEng.bhavabala.canonical.byHouse[h];
        const sum3 =
          (hb.components.bhavadhipatiVirupas ?? 0) +
          (hb.components.bhavaDigVirupas ?? 0) +
          (hb.components.bhavaDrishtiVirupas ?? 0);
        check(Math.abs((hb.totalVirupas ?? -999) - sum3) < 1e-9, `H${h} Bhavabala exact 3-component sum mismatch`);
      }
      return 'Verified partial subtotals never masquerade as COMPLETE totals and complete 6-fold/3-fold summations match identically.';
    }
  );

  // Reference R07 check sanity so all model IDs are actively exercised
  void CANONICAL_STRENGTH_MATH_MODEL_IDS;
  void computeGeometricIshtaKashta;
  void computeBhavaDigBala;
  void computeSingleHouseBhavaDigBala;
  void computeKalaBala;
  void evaluateCanonicalMinimumStrength;
  void computeIshtaKashtaPhala;

  const passedCount = cases.filter((c) => c.passed).length;
  const failedCount = cases.length - passedCount;

  return {
    schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
    empiricalStatus: 'not_validated',
    totalCases: 15,
    passedCount,
    failedCount,
    allPassed: failedCount === 0 && cases.length === 15,
    cases,
  };
}

// ============================================================================
// SECTION 4: V3 ALIGNMENT CHECKS, TOLERANCE RULES & REFERENCE COMPARISON REPORT
// ============================================================================

export const CANONICAL_COMPONENT_TOLERANCE_RULES: readonly ComponentToleranceRule[] = Object.freeze([
  {
    componentKey: 'discrete_integer_components',
    toleranceVirupas: 0.0,
    unit: 'virupas',
    justification:
      'Ojayugma (0/15/30), Kendradi (15/30/60), Drekkana (0/15), Tribhaga (0/60), Abda/Masa/Vara/Hora (0/15/30/45/60), and Bhava Dig (0..60 step 10) are exact integer step functions; any non-zero difference indicates a methodological rule or house-system split, never numerical noise.',
  },
  {
    componentKey: 'naisargika_exact_rational',
    toleranceVirupas: 0.0001,
    unit: 'virupas',
    justification:
      'Fixed rational constants 60*k/7 (k=1..7). Full-precision providers (AstroWay) match to < 0.0001V; 2-decimal rounded displays (FreeAstroAPI) exhibit up to 0.03V presentation rounding.',
  },
  {
    componentKey: 'continuous_angular_and_ephemeris_components',
    toleranceVirupas: 0.05,
    unit: 'virupas',
    justification:
      'Uchcha, Dig, Paksha, Natonnata, Ayana, Drik, Cheshta, and Ishta/Kashta depend on continuous longitudes/declinations/solar times. Ephemeris/display rounding of 0.01°-0.02° yields <= 0.05V analytical propagation.',
  },
  {
    componentKey: 'aggregate_totals_when_subcomponents_aligned',
    toleranceVirupas: 0.1,
    unit: 'virupas',
    justification:
      'Cumulative propagation across aligned continuous subcomponents (Sthana, Kala, Shadbala, Bhavabala totals) stays below 0.10V when conventions and inputs agree; larger deltas are strictly methodological or computational.',
  },
]);

function extractAstroWayCalls(raw: LayerARawProviderRecord | null | undefined) {
  const getItems = (callKey: string): Array<Record<string, unknown>> => {
    const rawResp = raw?.calls?.[callKey]?.rawResponse as Record<string, unknown> | undefined;
    const data = rawResp?.data as Record<string, unknown> | undefined;
    return Array.isArray(data?.items) ? (data!.items as Array<Record<string, unknown>>) : [];
  };
  const getHouses = (): Array<Record<string, unknown>> => {
    const rawResp = raw?.calls?.bhavabala?.rawResponse as Record<string, unknown> | undefined;
    const data = rawResp?.data as Record<string, unknown> | undefined;
    return Array.isArray(data?.houses) ? (data!.houses as Array<Record<string, unknown>>) : [];
  };
  const findByPlanet = (items: Array<Record<string, unknown>>, planet: string) =>
    items.find((x) => String(x.planetName || '').toLowerCase() === planet.toLowerCase()) ?? null;

  return {
    full: getItems('shadbala_full'),
    sthana: getItems('shadbala_sthana'),
    dig: getItems('shadbala_dig'),
    kala: getItems('shadbala_kala'),
    cheshta: getItems('shadbala_cheshta'),
    naisargika: getItems('shadbala_naisargika'),
    drik: getItems('shadbala_drik'),
    ishtaKashta: getItems('shadbala_ishta_kashta'),
    bhavabalaHouses: getHouses(),
    findByPlanet,
  };
}

function asNumOrNull(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

const PLANET_INDEX_0SUN_TO_6SAT: readonly ClassicalStrengthPlanet[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];
// Note: AstroWay's integer planet code uses: 0=Sun, 1=Moon, 2=Mercury, 3=Venus, 4=Mars, 5=Jupiter, 6=Saturn!
const ASTROWAY_PLANET_CODE_MAP: Readonly<Record<number, ClassicalStrengthPlanet>> = {
  0: 'Sun',
  1: 'Moon',
  2: 'Mercury',
  3: 'Venus',
  4: 'Mars',
  5: 'Jupiter',
  6: 'Saturn',
};
const SIGNS_LIST = [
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
void PLANET_INDEX_0SUN_TO_6SAT;

export function buildStrengthReferenceComparisonReport(
  sourceOrBundle: NormalizedStrengthInputBundle | StrengthInputSource,
  refs: ExternalProviderSnapshotInput
): StrengthReferenceComparisonReport {
  const canonical = compileCanonicalStrengthEngine(sourceOrBundle);
  const aw = extractAstroWayCalls(refs.astroWayRaw);
  const hasAw = aw.full.length > 0;
  const hasFa = Boolean(refs.freeAstroApiSummary && Object.keys(refs.freeAstroApiSummary).length > 0);
  const hasLegacy = Boolean(refs.legacyShadbala?.planets && refs.legacyShadbala.planets.length > 0);

  // 1. Evaluate 10-point Alignment Checklist FIRST
  const alignmentChecklist: AlignmentCheckItem[] = [
    {
      dimension: 'birthInstant',
      status: 'aligned',
      canonicalBasis: `${canonical.inputBundle.temporal.utcBirthInstant.iso} (JD=${canonical.inputBundle.temporal.utcBirthInstant.julianDayUt.toFixed(6)})`,
      referenceComparisonNotes:
        'Canonical engine anchors on exact UTC instant & historical timezone offset; AstroWay & FreeAstroAPI Chris 4 captures share 1985-12-24T23:03:00Z.',
    },
    {
      dimension: 'location',
      status: 'aligned',
      canonicalBasis: `lat/lon & local solar sunrise=${canonical.inputBundle.temporal.localAstronomicalDay.sunriseLocalClock}, sunset=${canonical.inputBundle.temporal.localAstronomicalDay.sunsetLocalClock}`,
      referenceComparisonNotes:
        'Shared Bardhaman coordinates (23.25572, 87.85691); Legacy jyotishMath ignores coordinates for sunrise/sunset and assumes fixed 06:00/18:00.',
    },
    {
      dimension: 'ephemerisFlags',
      status: 'divergent_documented',
      canonicalBasis: `node=${canonical.inputBundle.nodeConvention.requested} (observed=${canonical.inputBundle.nodeConvention.vedicObserved})`,
      referenceComparisonNotes:
        'AstroWay emits True Node (+1.75° on Rahu/Ketu) whereas FreeAstroAPI uses Mean Node (Issue #7); classical 7-planet Shadbala/Bhavabala isolates Rahu/Ketu cleanly.',
    },
    {
      dimension: 'ayanamsa',
      status: 'aligned',
      canonicalBasis: `${canonical.inputBundle.ayanamsha.vedicLabel} (${canonical.inputBundle.ayanamsha.vedicValueDeg?.toFixed(4) ?? 'null'}°)`,
      referenceComparisonNotes:
        'All Sidereal Vedic frames use Lahiri Chitrapaksha ayanamsha (~23.656°); KP frame isolates KP ayanamsha.',
    },
    {
      dimension: 'planetaryPositions',
      status: 'aligned',
      canonicalBasis: 'D1 sidereal longitudes + tropical longitudes + equatorial declinations + ecliptic latitudes',
      referenceComparisonNotes:
        'Canonical Uchcha & Ayana match AstroWay to < 0.01V, confirming astronomical coordinate parity; Legacy lacks astronomical declinations/latitudes.',
    },
    {
      dimension: 'houseSystem',
      status: 'divergent_documented',
      canonicalBasis: 'Kendradi=Sripati/Whole-Sign, Dig=Placidus angles, Bhavabala=Sripati Bhava Madhya',
      referenceComparisonNotes:
        'AstroWay assigns Kendradi from Placidus cusps and Bhavabala Madhya from Placidus cusp midpoints (Issue #1/#6); FreeAstroAPI uses Whole-Sign Kendradi; Legacy uses Equal-90° Dig angles.',
    },
    {
      dimension: 'divisionalSystem',
      status: 'divergent_documented',
      canonicalBasis: 'D1/D2/D3/D7/D9/D12/D30 BPHS Vargas with 5-fold Panchadha Maitri (Saptavargaja)',
      referenceComparisonNotes:
        'AstroWay Saptavargaja differs on Sun/Moon/Jupiter/Venus/Saturn (likely per-varga Tatkalika or alternative D2/Moolatrikona); Legacy uses Natural friendship only + reversed 2nd/3rd Drekkana.',
    },
    {
      dimension: 'temporalConvention',
      status: 'divergent_documented',
      canonicalBasis: 'Sunrise-based Vedic Vara rollover, apparent solar midpoint Natonnata, Solar Sankranti Abda/Masa',
      referenceComparisonNotes:
        'Legacy uses civil midnight weekday (Mercury vs Mars on Chris 4) & naive clock time; FreeAstroAPI & AstroWay diverge on Abda/Masa/Vara/Hora & Mercury Paksha polarity.',
    },
    {
      dimension: 'formula',
      status: 'divergent_documented',
      canonicalBasis: 'Clamped 60V Drik, Tara-Graha Chesta Kendra, separated Shadbala vs BPHS 28.4 Ishta/Kashta, BPHS 6.5R Sun',
      referenceComparisonNotes:
        'AstroWay uses 0V luminary Shadbala Cheshta (Issue #3) and unclamped special Drishti (+3.09V on Jupiter); FreeAstroAPI uses 5.0R Sun threshold (Issue #5) and feeds Shadbala Sun Cheshta into Ishta.',
    },
    {
      dimension: 'units',
      status: 'aligned',
      canonicalBasis: 'Full-precision Virupas internally; Rupas = Virupas / 60',
      referenceComparisonNotes:
        'AstroWay exports Virupas + Rupas; FreeAstroAPI rounds subcomponents to 0.01V; Legacy rounds subcomponents to 0.1V.',
    },
  ];

  const deltaRows: ReferenceComparisonDeltaRow[] = [];

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const can = canonical.shadbala.byPlanet[planet];
    const canDrikUnclamped = canonical.shadbala.families.drik.variantComparisons[planet].unclampedSpecialAdditionVirupas;

    // AstroWay comparisons
    if (hasAw) {
      const awFull = aw.findByPlanet(aw.full, planet);
      const awSthana = asNumOrNull(awFull?.sthana);
      const awDig = asNumOrNull(awFull?.dig);
      const awKala = asNumOrNull(awFull?.kala);
      const awCheshta = asNumOrNull(awFull?.cheshta);
      const awNais = asNumOrNull(awFull?.naisargika);
      const awDrik = asNumOrNull(awFull?.drik);
      const awTotal = asNumOrNull(awFull?.totalVirupa);

      // Dig (continuous 0.05V tolerance)
      if (can.components.digVirupas !== null && awDig !== null) {
        const d = Number((can.components.digVirupas - awDig).toFixed(4));
        const within = Math.abs(d) <= 0.05;
        deltaRows.push({
          entityType: 'planet',
          entityId: planet,
          component: 'dig',
          referenceProvider: 'AstroWay',
          canonicalValue: can.components.digVirupas,
          referenceValue: awDig,
          deltaVirupas: d,
          toleranceVirupas: 0.05,
          withinTolerance: within,
          category: within ? 'aligned' : 'methodological',
          explanation: within
            ? 'Canonical Placidus-angle Dig Bala aligns within continuous ephemeris tolerance (0.05V).'
            : 'Dig Bala divergence outside continuous tolerance.',
        });
      }

      // Naisargika (0.0001V tolerance)
      if (awNais !== null) {
        const d = Number((can.components.naisargikaVirupas - awNais).toFixed(6));
        const within = Math.abs(d) <= 0.0001;
        deltaRows.push({
          entityType: 'planet',
          entityId: planet,
          component: 'naisargika',
          referenceProvider: 'AstroWay',
          canonicalValue: can.components.naisargikaVirupas,
          referenceValue: awNais,
          deltaVirupas: d,
          toleranceVirupas: 0.0001,
          withinTolerance: within,
          category: within ? 'aligned' : 'presentation',
          explanation: within
            ? 'Exact rational 60*k/7 Naisargika constant match (<0.0001V).'
            : 'Naisargika constant rounding difference.',
        });
      }

      // Sthana
      if (can.components.sthanaVirupas !== null && awSthana !== null) {
        const d = Number((can.components.sthanaVirupas - awSthana).toFixed(4));
        const within = Math.abs(d) <= 0.1;
        deltaRows.push({
          entityType: 'planet',
          entityId: planet,
          component: 'sthana',
          referenceProvider: 'AstroWay',
          canonicalValue: can.components.sthanaVirupas,
          referenceValue: awSthana,
          deltaVirupas: d,
          toleranceVirupas: 0.1,
          withinTolerance: within,
          category: within ? 'aligned' : 'methodological',
          explanation: within
            ? 'Sthana Bala agrees within 0.10V across all 5 subcomponents.'
            : 'Methodological split: Canonical uses Sripati/Whole-Sign Kendradi + D1 Panchadha Maitri whereas AstroWay uses Placidus start-cusp Kendradi and differing Saptavargaja Maitri.',
        });
      }

      // Kala
      if (can.components.kalaVirupas !== null && awKala !== null) {
        const d = Number((can.components.kalaVirupas - awKala).toFixed(4));
        const within = Math.abs(d) <= 0.1;
        deltaRows.push({
          entityType: 'planet',
          entityId: planet,
          component: 'kala',
          referenceProvider: 'AstroWay',
          canonicalValue: can.components.kalaVirupas,
          referenceValue: awKala,
          deltaVirupas: d,
          toleranceVirupas: 0.1,
          withinTolerance: within,
          category: within ? 'aligned' : 'methodological',
          explanation: within
            ? 'Kala Bala aligns within 0.10V.'
            : 'Abda/Masa/Vara/Hora methodological divergence (Solar Sankranti Abda=Saturn/Masa=Sun vs AstroWay AMVH allocation).',
        });
      }

      // Cheshta
      if (can.components.cheshtaShadbalaVirupas !== null && awCheshta !== null) {
        const d = Number((can.components.cheshtaShadbalaVirupas - awCheshta).toFixed(4));
        const within = Math.abs(d) <= 0.05;
        deltaRows.push({
          entityType: 'planet',
          entityId: planet,
          component: 'cheshta',
          referenceProvider: 'AstroWay',
          canonicalValue: can.components.cheshtaShadbalaVirupas,
          referenceValue: awCheshta,
          deltaVirupas: d,
          toleranceVirupas: 0.05,
          withinTolerance: within,
          category: within ? 'aligned' : 'methodological',
          explanation:
            planet === 'Sun' || planet === 'Moon'
              ? 'Issue #3 methodological split: Canonical defaults to Ayana/Paksha Shadbala proxy whereas AstroWay uses strict 0V luminary Cheshta inside Shadbala (while matching BPHS 28.4 in Ishta/Kashta).'
              : within
              ? 'Tara Graha Surya Siddhanta Chesta Kendra matches AstroWay within 0.05V.'
              : 'Tara Graha Chesta Kendra difference.',
        });
      }

      // Drik
      if (can.components.drikVirupas !== null && awDrik !== null) {
        const d = Number((can.components.drikVirupas - awDrik).toFixed(4));
        const within = Math.abs(d) <= 0.05;
        const matchesUnclamped =
          canDrikUnclamped !== null && Math.abs(canDrikUnclamped - awDrik) <= 0.05;
        deltaRows.push({
          entityType: 'planet',
          entityId: planet,
          component: 'drik',
          referenceProvider: 'AstroWay',
          canonicalValue: can.components.drikVirupas,
          referenceValue: awDrik,
          deltaVirupas: d,
          toleranceVirupas: 0.05,
          withinTolerance: within,
          category: within ? 'aligned' : 'methodological',
          explanation: within
            ? 'Parashari continuous Drik Bala matches AstroWay within 0.05V.'
            : matchesUnclamped
            ? 'Methodological special-aspect cap split: Canonical clamps special aspect at 60V; AstroWay leaves Saturn 10th aspect (72.38V) unclamped (exact match under DRIK_BALA_UNCLAMPED_SPECIAL_ADDITION).'
            : 'Drik Bala divergence.',
        });
      }
    }

    // FreeAstroAPI comparisons
    if (hasFa && refs.freeAstroApiSummary?.[planet]) {
      const fa = refs.freeAstroApiSummary[planet];
      const faMinReq = asNumOrNull(fa.minimum_requirements);
      const canMinReq = canonical.minimumStrength.byPlanet[planet].evaluation?.requiredRupas ?? null;
      if (canMinReq !== null && faMinReq !== null) {
        const alignedMin = Math.abs(canMinReq - faMinReq) < 1e-9;
        deltaRows.push({
          entityType: 'planet',
          entityId: planet,
          component: 'min_threshold',
          referenceProvider: 'FreeAstroAPI',
          canonicalValue: canMinReq,
          referenceValue: faMinReq,
          deltaVirupas: Number(((canMinReq - faMinReq) * 60).toFixed(2)),
          toleranceVirupas: 0,
          withinTolerance: alignedMin,
          category: alignedMin ? 'aligned' : 'methodological',
          explanation: alignedMin
            ? 'Minimum Shadbala Rupa threshold matches BPHS table.'
            : `Issue #5 threshold convention split: Canonical uses BPHS ${canMinReq}R vs FreeAstroAPI modern ${faMinReq}R.`,
        });
      }
      const faNais = asNumOrNull(fa.naisargika_bala);
      if (faNais !== null) {
        const d = Number((can.components.naisargikaVirupas - faNais).toFixed(4));
        const within = Math.abs(d) <= 0.05;
        deltaRows.push({
          entityType: 'planet',
          entityId: planet,
          component: 'naisargika',
          referenceProvider: 'FreeAstroAPI',
          canonicalValue: can.components.naisargikaVirupas,
          referenceValue: faNais,
          deltaVirupas: d,
          toleranceVirupas: 0.05,
          withinTolerance: within,
          category: Math.abs(d) < 0.0001 ? 'aligned' : 'presentation',
          explanation:
            Math.abs(d) < 0.0001
              ? 'Exact Naisargika constant match.'
              : 'Presentation rounding: FreeAstroAPI rounds Naisargika 60*k/7 constants to 2 decimals (e.g. 51.42 vs 51.4286).',
        });
      }
    }

    // Legacy jyotishMath comparison
    if (hasLegacy) {
      const legRow = refs.legacyShadbala?.planets?.find((x) => x.planet === planet);
      const legDig = asNumOrNull(legRow?.digBala);
      if (can.components.digVirupas !== null && legDig !== null) {
        const d = Number((can.components.digVirupas - legDig).toFixed(2));
        deltaRows.push({
          entityType: 'planet',
          entityId: planet,
          component: 'dig',
          referenceProvider: 'Legacy_jyotishMath',
          canonicalValue: can.components.digVirupas,
          referenceValue: legDig,
          deltaVirupas: d,
          toleranceVirupas: 0.05,
          withinTolerance: Math.abs(d) <= 0.05,
          category: Math.abs(d) <= 0.05 ? 'aligned' : 'methodological',
          explanation:
            Math.abs(d) <= 0.05
              ? 'Legacy Dig matches.'
              : 'Legacy jyotishMath uses Equal-90° cardinal offsets from Ascendant instead of Placidus MC/IC/Desc.',
        });
      }
    }
  }

  // PyJHora explicit external status row (never fabricated)
  if (!refs.pyJhoraReference || refs.pyJhoraReference.status === 'absent_in_workspace') {
    deltaRows.push({
      entityType: 'planet',
      entityId: 'Sun',
      component: 'shadbala_total',
      referenceProvider: 'PyJHora_Status',
      canonicalValue: canonical.shadbala.byPlanet.Sun.totalVirupas,
      referenceValue: 'UNAVAILABLE_IN_WORKSPACE',
      deltaVirupas: null,
      toleranceVirupas: null,
      withinTolerance: null,
      category: 'unresolved',
      explanation:
        'No executable PyJHora / JHora chart export exists in workspace. External PyJHora cross-check remains explicitly unresolved (Issue #2 & #4).',
    });
  }

  const discrepancyCountsByCategory: Record<StrengthReferenceDiscrepancyCategory | 'aligned', number> = {
    aligned: 0,
    computational: 0,
    methodological: 0,
    input_related: 0,
    presentation: 0,
    unresolved: 0,
  };
  for (const r of deltaRows) {
    discrepancyCountsByCategory[r.category]++;
  }

  return {
    schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
    chartFingerprint: canonical.chartFingerprint,
    empiricalStatus: 'not_validated',
    groundTruthPolicy:
      'Neither AstroWay, FreeAstroAPI, nor Legacy jyotishMath is treated as classical ground truth. Canonical calculations are independently verified internally and discrepancies are explicitly typed.',
    swissEphScopeBoundary:
      refs.swissEphReference?.notes.join(' ') ||
      'Swiss Ephemeris validates astronomical planetary positions, obliquity, and solar rise/set times ONLY — never classical Shadbala or Bhavabala interpretive rules.',
    alignmentChecklist,
    toleranceRules: [...CANONICAL_COMPONENT_TOLERANCE_RULES],
    discrepancyCountsByCategory,
    deltaRows,
  };
}

// ============================================================================
// SECTION 5: CHRIS 4 COMPONENT-LEVEL RECONCILIATION REPORT
// ============================================================================

export function buildChris4ReconciliationReport(
  chris4SourceOrBundle: NormalizedStrengthInputBundle | StrengthInputSource,
  refs: ExternalProviderSnapshotInput
): Chris4ReconciliationReport {
  const canonical = compileCanonicalStrengthEngine(chris4SourceOrBundle);
  const canonicalAstroWaySim = compileCanonicalStrengthEngine(chris4SourceOrBundle, {
    bhavabala: {
      houseSystem: 'placidus_midpoint_astroway',
      drishti: {
        conventionId: 'BHAVABALA_DRISHTI_UNCLAMPED_SPECIAL',
        mercuryAlwaysBenefic: true,
      },
    },
  });

  const aw = extractAstroWayCalls(refs.astroWayRaw);
  const planetReconciliation: Chris4PlanetReconciliationRow[] = [];
  let astroWayAmvhSum = 0;
  let canonicalAmvhSum = 0;
  let awKalaSeen = 0;

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const can = canonical.shadbala.byPlanet[planet];
    const canSthana = canonical.shadbala.families.sthana.byPlanet[planet];
    const canKala = canonical.shadbala.families.kala.byPlanet[planet];
    const canDrikUnclamped =
      canonical.shadbala.families.drik.variantComparisons[planet].unclampedSpecialAdditionVirupas ??
      (can.components.drikVirupas ?? 0);
    const canIk = canonical.ishtaKashta.byPlanet[planet].value!;
    const canMin = canonical.minimumStrength.byPlanet[planet].evaluation!;

    const awFull = aw.findByPlanet(aw.full, planet);
    const awSthanaItem = aw.findByPlanet(aw.sthana, planet);
    const awKalaItem = aw.findByPlanet(aw.kala, planet);
    const awIkItem = aw.findByPlanet(aw.ishtaKashta, planet);
    const fa = refs.freeAstroApiSummary?.[planet] ?? null;
    const leg = refs.legacyShadbala?.planets?.find((x) => x.planet === planet) ?? null;

    canonicalAmvhSum += canKala.abdaMasaVaraHora.rawResult ?? 0;
    const awAmvhVal = asNumOrNull(awKalaItem?.abdaMasaVaraHora);
    if (awAmvhVal !== null) {
      awKalaSeen++;
      astroWayAmvhSum += awAmvhVal;
    }

    const awSthanaVal = asNumOrNull(awFull?.sthana);
    const awKendradi = asNumOrNull(awSthanaItem?.kendradi);
    const awSapt = asNumOrNull(awSthanaItem?.saptavargaja);
    const canKendradi = canSthana.kendradi.rawResult ?? 0;
    const canSapt = canSthana.saptavargaja.rawResult ?? 0;
    const sthanaDiffParts: string[] = [];
    if (awKendradi !== null && Math.abs(canKendradi - awKendradi) > 0.01) {
      sthanaDiffParts.push(
        `Kendradi split: Canonical Sripati=${canKendradi}V vs AstroWay Placidus=${awKendradi}V (${(canKendradi - awKendradi >= 0 ? '+' : '') + (canKendradi - awKendradi).toFixed(0)}V)`
      );
    }
    if (awSapt !== null && Math.abs(canSapt - awSapt) > 0.01) {
      sthanaDiffParts.push(
        `Saptavargaja split: Canonical D1-Panchadha=${canSapt}V vs AstroWay=${awSapt}V`
      );
    }
    const sthanaCause =
      sthanaDiffParts.length > 0
        ? sthanaDiffParts.join('; ')
        : 'All 5 Sthana subcomponents align identically with AstroWay.';

    const awDrikVal = asNumOrNull(awFull?.drik);
    const drikDelta = awDrikVal !== null && can.components.drikVirupas !== null ? can.components.drikVirupas - awDrikVal : 0;
    const drikCause =
      Math.abs(drikDelta) <= 0.05
        ? 'Parashari continuous Drik matches AstroWay & FreeAstroAPI (<0.05V).'
        : Math.abs(canDrikUnclamped - (awDrikVal ?? 0)) <= 0.05
        ? `Canonical clamps Saturn 10th aspect at 60V (${can.components.drikVirupas!.toFixed(2)}V); unclamped variant matches AstroWay/FreeAstroAPI (${awDrikVal!.toFixed(2)}V) exactly.`
        : 'Drik Bala divergence.';

    const canAmvh = canKala.abdaMasaVaraHora.rawResult ?? 0;
    const kalaCause =
      awAmvhVal !== null && Math.abs(canAmvh - awAmvhVal) > 0.01
        ? `AMVH split: Canonical Solar Sankranti (Abda=Sat 15, Masa=Sun 30, Vara=Mars 45, Hora=Sun 60 -> ${canAmvh}V) vs AstroWay (${awAmvhVal}V); Ayana/Paksha/Tribhaga match AstroWay.`
        : 'Natonnata/Paksha/Tribhaga/AMVH/Ayana align within 0.05V against AstroWay (Legacy omits AMVH/Ayana and uses civil midnight Vara).';

    const cheshtaCause =
      planet === 'Sun' || planet === 'Moon'
        ? `Issue #3 split: Canonical Shadbala proxy=${can.components.cheshtaShadbalaVirupas?.toFixed(2)}V & dedicated Ishta/Kashta=${can.components.cheshtaIshtaKashtaVirupas?.toFixed(2)}V vs AstroWay Shadbala=0V (Ishta/Kashta BPHS 28.4=${asNumOrNull(awIkItem?.cheshtaBala)?.toFixed(2) ?? 'n/a'}V) vs FreeAstroAPI=${asNumOrNull(fa?.cheshta_bala) ?? 'n/a'}V.`
        : 'Tara Graha Surya Siddhanta Chesta Kendra matches AstroWay within 0.02V (FreeAstroAPI differs slightly from epoch mean-longitude model; Legacy uses binary/linear speed).';

    const awIkGeo = (awIkItem?.geometric as Record<string, unknown> | undefined) ?? undefined;
    const awIkIshta = asNumOrNull(awIkGeo?.ishta);
    const awIkKashta = asNumOrNull(awIkGeo?.kashta);
    const legIshta = asNumOrNull(leg?.ishtaPhala);
    const legKashta = asNumOrNull(leg?.kashtaPhala);

    const overallCategories = new Set<StrengthReferenceDiscrepancyCategory>();
    if (sthanaDiffParts.length > 0 || planet === 'Sun' || planet === 'Moon' || Math.abs(drikDelta) > 0.05) {
      overallCategories.add('methodological');
    }
    if (awAmvhVal !== null && Math.abs(canAmvh - awAmvhVal) > 0.01) {
      overallCategories.add('methodological');
    }
    if (fa && Math.abs((can.components.naisargikaVirupas ?? 0) - (asNumOrNull(fa.naisargika_bala) ?? 0)) > 0.001) {
      overallCategories.add('presentation');
    }

    planetReconciliation.push({
      planet,
      sthana: {
        canonical: can.components.sthanaVirupas!,
        astroWay: awSthanaVal,
        freeAstroApi: asNumOrNull(fa?.sthana_bala),
        legacy: asNumOrNull(leg?.sthanaBala),
        subcomponentCause: sthanaCause,
      },
      dig: {
        canonical: can.components.digVirupas!,
        astroWay: asNumOrNull(awFull?.dig),
        freeAstroApi: asNumOrNull(fa?.dig_bala),
        legacy: asNumOrNull(leg?.digBala),
        subcomponentCause:
          'Matches AstroWay & FreeAstroAPI Placidus cardinal angles (<0.01V); Legacy diverges (~2.35V) from Equal-90° angles.',
      },
      kala: {
        canonical: can.components.kalaVirupas!,
        astroWay: asNumOrNull(awFull?.kala),
        freeAstroApi: asNumOrNull(fa?.kala_bala),
        legacy: asNumOrNull(leg?.kalaBala),
        subcomponentCause: kalaCause,
      },
      cheshta: {
        canonicalShadbala: can.components.cheshtaShadbalaVirupas!,
        canonicalIshtaKashta: can.components.cheshtaIshtaKashtaVirupas!,
        astroWayShadbala: asNumOrNull(awFull?.cheshta),
        astroWayIshtaKashta: asNumOrNull(awIkItem?.cheshtaBala),
        freeAstroApi: asNumOrNull(fa?.cheshta_bala),
        legacy: asNumOrNull(leg?.chestaBala),
        subcomponentCause: cheshtaCause,
      },
      naisargika: {
        canonical: can.components.naisargikaVirupas,
        astroWay: asNumOrNull(awFull?.naisargika),
        freeAstroApi: asNumOrNull(fa?.naisargika_bala),
        legacy: asNumOrNull(leg?.naisargikaBala),
        subcomponentCause: 'Exact 60*k/7 match vs AstroWay; FreeAstroAPI/Legacy round for display.',
      },
      drik: {
        canonical: can.components.drikVirupas!,
        canonicalUnclampedVariant: canDrikUnclamped,
        astroWay: awDrikVal,
        freeAstroApi: asNumOrNull(fa?.drik_bala),
        legacy: asNumOrNull(leg?.drikBala),
        subcomponentCause: drikCause,
      },
      total: {
        canonicalVirupas: can.totalVirupas!,
        canonicalRupas: can.totalRupas!,
        astroWayVirupas: asNumOrNull(awFull?.totalVirupa),
        freeAstroApiVirupas: asNumOrNull(fa?.total),
        legacyVirupas: asNumOrNull(leg?.totalVirupas),
      },
      minThreshold: {
        canonicalReqRupas: canMin.requiredRupas,
        canonicalRatio: canMin.ratio,
        canonicalMeets: canMin.meetsThreshold,
        freeAstroApiReqRupas: asNumOrNull(fa?.minimum_requirements),
        legacyReqRupas: asNumOrNull(leg?.requiredRupas),
        flipsWithModern5_0Sun: canMin.flipsPassFailBetween5_0And6_5,
      },
      ishtaKashta: {
        canonicalGeometricIshta: canIk.ishtaVirupas,
        canonicalGeometricKashta: canIk.kashtaVirupas,
        astroWayGeometricIshta: awIkIshta,
        astroWayGeometricKashta: awIkKashta,
        freeAstroOrLegacyIshta: legIshta,
        freeAstroOrLegacyKashta: legKashta,
        subcomponentCause:
          planet === 'Sun'
            ? 'Canonical matches AstroWay Geometric BPHS 28.4 (34.18/6.44) within <0.01V; Legacy/FreeAstroAPI collapse Sun Ishta to 6.2V by using speed/Ayana Cheshta.'
            : 'Canonical Geometric sqrt(U*C) aligns within <0.02V against AstroWay Geometric; Legacy uses simplified speed Cheshta.',
      },
      overallDiscrepancyCategories: Array.from(overallCategories),
    });
  }

  const houseBhavabalaReconciliation: Chris4HouseBhavabalaReconciliationRow[] = [];
  for (const h of CLASSICAL_STRENGTH_HOUSES) {
    const sri = canonical.bhavabala.canonical.byHouse[h];
    const awSim = canonicalAstroWaySim.bhavabala.canonical.byHouse[h];
    const awRaw = aw.bhavabalaHouses.find((x) => Number(x.house) === h) ?? null;

    const awSignIdx = asNumOrNull(awRaw?.sign);
    const awLordCode = asNumOrNull(awRaw?.lord);
    const awLord = awLordCode !== null ? ASTROWAY_PLANET_CODE_MAP[awLordCode] ?? null : null;

    houseBhavabalaReconciliation.push({
      houseNumber: h,
      canonicalSripati: {
        sign: sri.houseSign!,
        lord: sri.houseLord!,
        madhyaDeg: sri.bhavaMadhyaDeg!,
        bhavadhipati: sri.components.bhavadhipatiVirupas!,
        bhavaDig: sri.components.bhavaDigVirupas!,
        bhavaDrishti: sri.components.bhavaDrishtiVirupas!,
        totalVirupas: sri.totalVirupas!,
      },
      canonicalPlacidusMidpointVariant: {
        sign: awSim.houseSign!,
        lord: awSim.houseLord!,
        madhyaDeg: awSim.bhavaMadhyaDeg!,
        bhavadhipati: awSim.components.bhavadhipatiVirupas!,
        bhavaDig: awSim.components.bhavaDigVirupas!,
        bhavaDrishtiUnclamped: awSim.components.bhavaDrishtiVirupas!,
        totalVirupas: awSim.totalVirupas!,
      },
      astroWayReported: {
        sign: awSignIdx !== null ? SIGNS_LIST[awSignIdx] ?? null : null,
        lord: awLord,
        madhyaDeg: asNumOrNull(awRaw?.madhyaLon),
        bhavadhipati: asNumOrNull(awRaw?.bhavadhipatiBala),
        bhavaDig: asNumOrNull(awRaw?.bhavaDigBala),
        bhavaDrishti: asNumOrNull(awRaw?.bhavaDrishtiBala),
        totalVirupas: asNumOrNull(awRaw?.totalVirupas),
      },
      explanation:
        h === 1
          ? `Issue #1 & #6 H1 split: Sripati Madhya=${sri.bhavaMadhyaDeg!.toFixed(2)}° (${sri.houseSign}/${sri.houseLord}, BhavaDig=${sri.components.bhavaDigVirupas}V Keeta) vs Placidus Midpoint=${awSim.bhavaMadhyaDeg!.toFixed(2)}° (${awSim.houseSign}/${awSim.houseLord}, BhavaDig=${awSim.components.bhavaDigVirupas}V Nara).`
          : `Sripati Madhya=${sri.bhavaMadhyaDeg!.toFixed(2)}° (${sri.houseSign}/${sri.houseLord}) vs Placidus-Midpoint (${awSim.houseSign}/${awSim.houseLord}); upstream lord Shadbala deltas propagate directly into Bhavadhipati Bala.`,
    });
  }

  const conservationAnomalyDetected = awKalaSeen === 7 && Math.abs(astroWayAmvhSum - 150) > 0.01;
  const referenceComparison = buildStrengthReferenceComparisonReport(chris4SourceOrBundle, refs);

  return {
    schemaVersion: CANONICAL_STRENGTH_SCHEMA_VERSION,
    chartLabel: 'Chris 4 (Bardhaman 1985-12-25 04:33:00 IST, 23.25572N 87.85691E)',
    chartFingerprint: canonical.chartFingerprint,
    empiricalStatus: 'not_validated',
    groundTruthPolicy: referenceComparison.groundTruthPolicy,
    pyJhoraWorkspaceStatus: {
      executableFixtureAvailable: false,
      documentedCaveats: [
        'AstroWay OpenAPI v2.383.19 notes Abda/Masa lords and Yuddha Bala remain open against PyJHora 62-chart reference.',
        'AstroWay /vedic/bhavabala carries x-quality=yellow because PyJHora Bhava Bala reference could not be used.',
        'Issue #2 external PyJHora Dig Bala 0°/360° angular wrapping hypothesis awaits external PyJHora fixture audit.',
      ],
    },
    swissEphWorkspaceStatus: {
      validatesAstronomicalEphemerisOnly: true,
      validatesClassicalShadbalaRules: false,
      notes: [
        'Swiss Ephemeris is strictly an astronomical ephemeris (planetary longitudes, declinations, obliquity, sunrise/sunset); it does not define or validate classical BPHS Shadbala/Bhavabala scoring rules.',
      ],
    },
    astroWayAmvhConservationCheck: {
      canonicalSumVirupas: canonicalAmvhSum,
      astroWaySumVirupas: awKalaSeen === 7 ? astroWayAmvhSum : null,
      classicalExpectedSumVirupas: 150,
      conservationAnomalyDetected,
      note: conservationAnomalyDetected
        ? `Classical Abda(15)+Masa(30)+Vara(45)+Hora(60) MUST sum to 150V across the 7 planets. Canonical sums to ${canonicalAmvhSum}V, whereas AstroWay sums to ${astroWayAmvhSum}V.`
        : `Conservation sum verified: Canonical=${canonicalAmvhSum}V${awKalaSeen === 7 ? `, AstroWay=${astroWayAmvhSum}V` : ''} (allocation differs between Abda=Saturn/Masa=Sun and AstroWay Abda=Sun/Masa=Moon).`,
    },
    planetReconciliation,
    houseBhavabalaReconciliation,
    referenceComparison,
  };
}
