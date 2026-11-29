/**
 * Canonical Strength Calculation Engine — Phase 2: 1. Sthana Bala (Positional Strength)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Exposes all 5 classical Sthana Bala subcomponents independently:
 *   1. Uchcha Bala (Exaltation / Debilitation Arc Strength)
 *   2. Saptavargaja Bala (D1, D2, D3, D7, D9, D12, D30 via Panchadha Maitri or Natural variant)
 *   3. Ojayugmarasyamsa Bala (Odd/Even Rashi D1 + Navamsa D9 Parity)
 *   4. Kendradi Bala (Sripati Bhava vs Whole-Sign vs Placidus Cusp convention separation)
 *   5. Drekkana Bala (Male 1st, Female 2nd, Hermaphrodite 3rd; plus Legacy Reversed variant)
 */

import { SIGN_LORDS, SIGNS } from '../../../jyotishMath';
import { NATURAL_RELATIONS_BPHS } from '../../localVedicMath';
import {
  assertFiniteNumber,
  normalizeAngle360,
  shortestCircularArcDeg,
  validateBoundedRange,
} from '../mathematicalPrimitives';
import {
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthPlanet,
  type NormalizedStrengthInputBundle,
  type StrengthApplicabilityStatus,
  type StrengthCalculationRecord,
} from '../types';
import {
  aggregateMethodologicalVerification,
  buildBlockedShadbalaRecord,
  buildNonApplicableShadbalaRecord,
  createStrengthCalculationRecord,
  SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES,
} from './recordHelper';

export const SAPTAVARGA_DIVISIONS = ['D1', 'D2', 'D3', 'D7', 'D9', 'D12', 'D30'] as const;
export type SaptavargaDivision = (typeof SAPTAVARGA_DIVISIONS)[number];

export const BPHS_EXALTATION_DEGREES: Readonly<Record<ClassicalStrengthPlanet, number>> = {
  Sun: 10,     // Aries 10°
  Moon: 33,    // Taurus 3°
  Mars: 298,   // Capricorn 28°
  Mercury: 165,// Virgo 15°
  Jupiter: 95, // Cancer 5°
  Venus: 357,  // Pisces 27°
  Saturn: 200, // Libra 20°
};

export const BPHS_DEBILITATION_DEGREES: Readonly<Record<ClassicalStrengthPlanet, number>> = {
  Sun: 190,    // Libra 10°
  Moon: 213,   // Scorpio 3°
  Mars: 118,   // Cancer 28°
  Mercury: 345,// Pisces 15°
  Jupiter: 275,// Capricorn 5°
  Venus: 177,  // Virgo 27°
  Saturn: 20,  // Aries 20°
};

export const BPHS_MOOLATRIKONA_BANDS: Readonly<
  Record<ClassicalStrengthPlanet, { signIndex: number; minDeg: number; maxDeg: number }>
> = {
  Sun: { signIndex: 4, minDeg: 0, maxDeg: 20 },       // Leo 0-20°
  Moon: { signIndex: 1, minDeg: 3, maxDeg: 30 },      // Taurus 3-30°
  Mars: { signIndex: 0, minDeg: 0, maxDeg: 12 },      // Aries 0-12°
  Mercury: { signIndex: 5, minDeg: 15, maxDeg: 20 },  // Virgo 15-20°
  Jupiter: { signIndex: 8, minDeg: 0, maxDeg: 10 },   // Sagittarius 0-10°
  Venus: { signIndex: 6, minDeg: 0, maxDeg: 15 },     // Libra 0-15°
  Saturn: { signIndex: 10, minDeg: 0, maxDeg: 20 },   // Aquarius 0-20°
};

export const BPHS_OWN_SIGNS: Readonly<Record<ClassicalStrengthPlanet, readonly number[]>> = {
  Sun: [4],
  Moon: [3],
  Mars: [0, 7],
  Mercury: [2, 5],
  Jupiter: [8, 11],
  Venus: [1, 6],
  Saturn: [9, 10],
};

export type SaptavargajaConventionId =
  | 'STHANA_SAPTAVARGAJA_PANCHADHA'
  | 'STHANA_SAPTAVARGAJA_NATURAL';

export type KendradiConventionId =
  | 'STHANA_KENDRADI_SRIPATI'
  | 'STHANA_KENDRADI_WHOLE_SIGN'
  | 'STHANA_KENDRADI_PLACIDUS';

export type DrekkanaConventionId =
  | 'STHANA_DREKKANA_BPHS'
  | 'STHANA_DREKKANA_REVERSED_FEMALE_3RD';

export interface SthanaBalaOptions {
  saptavargajaConventionId?: SaptavargajaConventionId;
  kendradiConventionId?: KendradiConventionId;
  drekkanaConventionId?: DrekkanaConventionId;
}

export interface SaptavargaDivisionBreakdown {
  division: SaptavargaDivision;
  signIndex: number;
  signName: string;
  signLord: ClassicalStrengthPlanet;
  dignityOrRelation: string;
  naturalRelation: string | null;
  tatkalikaIsFriend: boolean | null;
  compoundScore: number | null;
  virupas: number;
}

export interface PlanetSthanaBalaBundle {
  planet: ClassicalStrengthPlanet;
  uchcha: StrengthCalculationRecord<number | null>;
  saptavargaja: StrengthCalculationRecord<number | null>;
  ojayugma: StrengthCalculationRecord<number | null>;
  kendradi: StrengthCalculationRecord<number | null>;
  drekkana: StrengthCalculationRecord<number | null>;
  total: StrengthCalculationRecord<number | null>;
  variantComparisons: {
    saptavargajaNaturalVirupas: number | null;
    saptavargajaPanchadhaVirupas: number | null;
    kendradiSripatiVirupas: number | null;
    kendradiWholeSignVirupas: number | null;
    kendradiPlacidusVirupas: number | null;
    drekkanaBphsVirupas: number | null;
    drekkanaLegacyReversedVirupas: number | null;
  };
}

export interface SthanaBalaFamilyResult {
  conventions: {
    uchcha: 'STHANA_UCHCHA_BPHS';
    saptavargaja: SaptavargajaConventionId;
    ojayugma: 'STHANA_OJAYUGMA_BPHS';
    kendradi: KendradiConventionId;
    drekkana: DrekkanaConventionId;
  };
  byPlanet: Record<ClassicalStrengthPlanet, PlanetSthanaBalaBundle>;
  excludedEntities: Record<
    (typeof SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES)[number],
    StrengthCalculationRecord<null>
  >;
}

/**
 * Pure Uchcha Bala calculation in [0, 60] Virupas.
 * Preserves full floating precision and handles 357°/0° modular wraparound cleanly.
 */
export function computeUchchaBalaVirupas(
  planet: ClassicalStrengthPlanet,
  siderealLonDeg: number
): {
  virupas: number;
  exaltationDeg: number;
  debilitationDeg: number;
  arcFromDebilitationDeg: number;
  normalizedLonDeg: number;
} {
  const normalizedLonDeg = normalizeAngle360(assertFiniteNumber(siderealLonDeg, `${planet}.siderealLonDeg`));
  const exaltationDeg = BPHS_EXALTATION_DEGREES[planet];
  const debilitationDeg = BPHS_DEBILITATION_DEGREES[planet];
  const arcFromDebilitationDeg = shortestCircularArcDeg(normalizedLonDeg, debilitationDeg);
  const virupas = validateBoundedRange(arcFromDebilitationDeg / 3, 0, 60, `${planet}.uchchaBala`);
  return {
    virupas,
    exaltationDeg,
    debilitationDeg,
    arcFromDebilitationDeg,
    normalizedLonDeg,
  };
}

/**
 * Pure Ojayugmarasyamsa Bala (D1 + D9 sign parity, max 30 Virupas).
 * 0-based signIndex: Aries=0 (odd sign #1) => signIndex % 2 === 0 is odd sign; signIndex % 2 === 1 is even sign.
 */
export function computeOjayugmaBalaVirupas(
  planet: ClassicalStrengthPlanet,
  d1SignIndex: number,
  d9SignIndex: number
): {
  virupas: number;
  prefersEvenSigns: boolean;
  d1Even: boolean;
  d9Even: boolean;
  d1Virupas: number;
  d9Virupas: number;
} {
  if (!Number.isInteger(d1SignIndex) || d1SignIndex < 0 || d1SignIndex > 11) {
    throw new Error(`Invalid D1 signIndex ${String(d1SignIndex)} for ${planet}.`);
  }
  if (!Number.isInteger(d9SignIndex) || d9SignIndex < 0 || d9SignIndex > 11) {
    throw new Error(`Invalid D9 signIndex ${String(d9SignIndex)} for ${planet}.`);
  }
  const prefersEvenSigns = planet === 'Moon' || planet === 'Venus';
  const d1Even = d1SignIndex % 2 === 1;
  const d9Even = d9SignIndex % 2 === 1;
  const d1Virupas = prefersEvenSigns === d1Even ? 15 : 0;
  const d9Virupas = prefersEvenSigns === d9Even ? 15 : 0;
  return {
    virupas: d1Virupas + d9Virupas,
    prefersEvenSigns,
    d1Even,
    d9Even,
    d1Virupas,
    d9Virupas,
  };
}

export function computeKendradiFromHouse(houseNumber: number): {
  virupas: 60 | 30 | 15;
  houseCategory: 'Kendra' | 'Panaphara' | 'Apoklima';
} {
  if (!Number.isInteger(houseNumber) || houseNumber < 1 || houseNumber > 12) {
    throw new Error(`Invalid house number ${String(houseNumber)} for Kendradi Bala.`);
  }
  if (houseNumber === 1 || houseNumber === 4 || houseNumber === 7 || houseNumber === 10) {
    return { virupas: 60, houseCategory: 'Kendra' };
  }
  if (houseNumber === 2 || houseNumber === 5 || houseNumber === 8 || houseNumber === 11) {
    return { virupas: 30, houseCategory: 'Panaphara' };
  }
  return { virupas: 15, houseCategory: 'Apoklima' };
}

/**
 * Pure Drekkana Bala (0 or 15 Virupas).
 * Standard BPHS / B.V. Raman: 1st [0,10)=Male (Sun,Mars,Jupiter), 2nd [10,20)=Female (Moon,Venus), 3rd [20,30)=Hermaphrodite (Mercury,Saturn).
 */
export function computeDrekkanaBalaVirupas(
  planet: ClassicalStrengthPlanet,
  degreeInSignDeg: number,
  conventionId: DrekkanaConventionId = 'STHANA_DREKKANA_BPHS'
): {
  virupas: 0 | 15;
  decanateIndex1To3: 1 | 2 | 3;
  planetGenderClass: 'Male' | 'Female' | 'Hermaphrodite';
  decanateEligibility: string;
} {
  const deg = validateBoundedRange(degreeInSignDeg, 0, 30, `${planet}.degreeInSignDeg`);
  const part0To2 = deg >= 20 ? 2 : deg >= 10 ? 1 : 0;
  const decanateIndex1To3 = (part0To2 + 1) as 1 | 2 | 3;

  const planetGenderClass: 'Male' | 'Female' | 'Hermaphrodite' =
    planet === 'Sun' || planet === 'Mars' || planet === 'Jupiter'
      ? 'Male'
      : planet === 'Moon' || planet === 'Venus'
      ? 'Female'
      : 'Hermaphrodite';

  const matchesBphs =
    (decanateIndex1To3 === 1 && planetGenderClass === 'Male') ||
    (decanateIndex1To3 === 2 && planetGenderClass === 'Female') ||
    (decanateIndex1To3 === 3 && planetGenderClass === 'Hermaphrodite');

  const matchesReversed =
    (decanateIndex1To3 === 1 && planetGenderClass === 'Male') ||
    (decanateIndex1To3 === 2 && planetGenderClass === 'Hermaphrodite') ||
    (decanateIndex1To3 === 3 && planetGenderClass === 'Female');

  const matched = conventionId === 'STHANA_DREKKANA_BPHS' ? matchesBphs : matchesReversed;
  return {
    virupas: matched ? 15 : 0,
    decanateIndex1To3,
    planetGenderClass,
    decanateEligibility:
      conventionId === 'STHANA_DREKKANA_BPHS'
        ? '1st:Male(Sun/Mars/Jupiter), 2nd:Female(Moon/Venus), 3rd:Hermaphrodite(Saturn/Mercury)'
        : '1st:Male(Sun/Mars/Jupiter), 2nd:Hermaphrodite(Saturn/Mercury), 3rd:Female(Moon/Venus)',
  };
}

function evaluateSaptavargaContribution(params: {
  planet: ClassicalStrengthPlanet;
  division: SaptavargaDivision;
  signIndex: number;
  d1DegreeInSignDeg: number | null;
  conventionId: SaptavargajaConventionId;
  panchadhaMaitriMatrix: NormalizedStrengthInputBundle['panchadhaMaitriMatrix'];
}): SaptavargaDivisionBreakdown {
  const { planet, division, signIndex, d1DegreeInSignDeg, conventionId, panchadhaMaitriMatrix } =
    params;
  const signLord = SIGN_LORDS[signIndex] as ClassicalStrengthPlanet;
  const signName = SIGNS[signIndex];
  const moolaBand = BPHS_MOOLATRIKONA_BANDS[planet];
  const isOwn = BPHS_OWN_SIGNS[planet].includes(signIndex) || signLord === planet;

  const isD1Moolatrikona =
    division === 'D1' &&
    signIndex === moolaBand.signIndex &&
    d1DegreeInSignDeg !== null &&
    d1DegreeInSignDeg >= moolaBand.minDeg &&
    d1DegreeInSignDeg < moolaBand.maxDeg;

  if (isD1Moolatrikona) {
    return {
      division,
      signIndex,
      signName,
      signLord,
      dignityOrRelation: 'Moolatrikona',
      naturalRelation: 'Self',
      tatkalikaIsFriend: null,
      compoundScore: null,
      virupas: 45,
    };
  }

  if (isOwn) {
    return {
      division,
      signIndex,
      signName,
      signLord,
      dignityOrRelation: 'Own Sign',
      naturalRelation: 'Self',
      tatkalikaIsFriend: null,
      compoundScore: null,
      virupas: 30,
    };
  }

  const natRelObj = NATURAL_RELATIONS_BPHS[planet];
  const naturalRelation = natRelObj.friends.includes(signLord)
    ? 'Friend'
    : natRelObj.neutral.includes(signLord)
    ? 'Neutral'
    : 'Enemy';

  if (conventionId === 'STHANA_SAPTAVARGAJA_NATURAL') {
    const virupas = naturalRelation === 'Friend' ? 22.5 : naturalRelation === 'Neutral' ? 15 : 7.5;
    return {
      division,
      signIndex,
      signName,
      signLord,
      dignityOrRelation: `Natural ${naturalRelation}`,
      naturalRelation,
      tatkalikaIsFriend: null,
      compoundScore: null,
      virupas,
    };
  }

  // 5-fold Panchadha Maitri (using D1 Tatkalika + Natural friendship)
  const pmEntry = panchadhaMaitriMatrix?.[planet]?.[signLord] as
    | {
        naturalRelation?: string;
        tatkalikaIsFriend?: boolean | null;
        compoundScore: number;
        compoundRelation: string;
      }
    | undefined;

  if (!pmEntry) {
    throw new Error(`Missing Panchadha Maitri entry for ${planet} -> ${signLord}`);
  }

  let virupas: number;
  switch (pmEntry.compoundRelation) {
    case 'Adhi Mitra':
      virupas = 22.5;
      break;
    case 'Mitra':
      virupas = 15;
      break;
    case 'Sama':
      virupas = 10;
      break;
    case 'Shatru':
      virupas = 7.5;
      break;
    case 'Adhi Shatru':
    default:
      virupas = 3.75;
      break;
  }

  return {
    division,
    signIndex,
    signName,
    signLord,
    dignityOrRelation: pmEntry.compoundRelation,
    naturalRelation: pmEntry.naturalRelation ?? naturalRelation,
    tatkalikaIsFriend: pmEntry.tatkalikaIsFriend ?? null,
    compoundScore: pmEntry.compoundScore,
    virupas,
  };
}

export function computeSthanaBala(
  bundle: NormalizedStrengthInputBundle,
  options: SthanaBalaOptions = {}
): SthanaBalaFamilyResult {
  const saptavargajaConventionId: SaptavargajaConventionId =
    options.saptavargajaConventionId ?? 'STHANA_SAPTAVARGAJA_PANCHADHA';
  const kendradiConventionId: KendradiConventionId =
    options.kendradiConventionId ?? 'STHANA_KENDRADI_SRIPATI';
  const drekkanaConventionId: DrekkanaConventionId =
    options.drekkanaConventionId ?? 'STHANA_DREKKANA_BPHS';

  const byPlanet = {} as Record<ClassicalStrengthPlanet, PlanetSthanaBalaBundle>;

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const pInput = bundle.planets[planet];

    // 1. Uchcha Bala
    let uchchaRecord: StrengthCalculationRecord<number | null>;
    if (!pInput || pInput.siderealLonDeg === null) {
      uchchaRecord = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_sthana',
        componentId: 'uchcha_bala',
        conventionId: 'STHANA_UCHCHA_BPHS',
        mathematicalModelRef: 'circular_shortest_arc_deg',
        resolvedInputRefs: [],
        missingInputs: [`${planet}.siderealLonDeg`],
        reason: `Uchcha Bala blocked: missing sidereal longitude for ${planet}.`,
      });
    } else {
      const uchcha = computeUchchaBalaVirupas(planet, pInput.siderealLonDeg);
      const nearExaltOrDebil =
        shortestCircularArcDeg(uchcha.normalizedLonDeg, uchcha.exaltationDeg) <= 1 ||
        uchcha.arcFromDebilitationDeg <= 1;
      uchchaRecord = createStrengthCalculationRecord<number>({
        calculationId: `shadbala_sthana:uchcha_bala:${planet}:STHANA_UCHCHA_BPHS`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'planet',
        entityId: planet,
        calculationFamily: 'shadbala_sthana',
        componentId: 'uchcha_bala',
        conventionId: 'STHANA_UCHCHA_BPHS',
        applicabilityStatus: 'COMPLETE',
        resolvedInputRefs: [`planets.${planet}.siderealLonDeg`],
        missingInputs: [],
        sourceEvidenceRefs: [`vedic_lahiri:${planet}:longitude`],
        mathematicalModelRef: 'circular_shortest_arc_deg',
        intermediateValues: {
          planetSiderealLonDeg: uchcha.normalizedLonDeg,
          exaltationDeg: uchcha.exaltationDeg,
          debilitationDeg: uchcha.debilitationDeg,
          arcFromDebilitationDeg: uchcha.arcFromDebilitationDeg,
        },
        rawResult: uchcha.virupas,
        resultUnit: 'virupas',
        displayPrecision: 2,
        computationalVerification: 'verified_internal',
        sensitivity: {
          birthTimeSensitive: planet === 'Moon',
          sandhiOrBoundaryRisk: nearExaltOrDebil,
          conventionSensitive: false,
          uncertaintySources: planet === 'Moon' ? ['input_uncertainty'] : [],
          notes: nearExaltOrDebil ? ['Near exact exaltation/debilitation point (<= 1°).'] : [],
        },
      });
    }

    // 2. Saptavargaja Bala
    const missingDivs = SAPTAVARGA_DIVISIONS.filter(
      (div) => !pInput || pInput.divisionalSigns[div] === undefined
    );
    const needsPanchadha = saptavargajaConventionId === 'STHANA_SAPTAVARGAJA_PANCHADHA';
    const panchadhaMissing = needsPanchadha && !bundle.panchadhaMaitriAvailable;

    let saptavargajaRecord: StrengthCalculationRecord<number | null>;
    let saptavargajaNaturalAlt: number | null = null;
    let saptavargajaPanchadhaAlt: number | null = null;

    if (!pInput || missingDivs.length > 0 || panchadhaMissing) {
      const missingInputs = [
        ...missingDivs.map((d) => `${planet}.divisionalSigns.${d}`),
        ...(panchadhaMissing ? ['panchadhaMaitriMatrix'] : []),
      ];
      saptavargajaRecord = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_sthana',
        componentId: 'saptavargaja_bala',
        conventionId: saptavargajaConventionId,
        mathematicalModelRef: 'bphs_saptavargaja_7_varga_sum',
        resolvedInputRefs: SAPTAVARGA_DIVISIONS.filter((d) => !missingDivs.includes(d)).map(
          (d) => `planets.${planet}.divisionalSigns.${d}`
        ),
        missingInputs,
        reason: `Saptavargaja Bala blocked: missing ${missingInputs.join(', ')}. Never substitutes Vimshopaka or partial varga averages.`,
      });
    } else {
      const activeBreakdown = SAPTAVARGA_DIVISIONS.map((div) =>
        evaluateSaptavargaContribution({
          planet,
          division: div,
          signIndex: pInput.divisionalSigns[div]!,
          d1DegreeInSignDeg: pInput.degreeInSignDeg,
          conventionId: saptavargajaConventionId,
          panchadhaMaitriMatrix: bundle.panchadhaMaitriMatrix,
        })
      );
      const activeSum = activeBreakdown.reduce((acc, row) => acc + row.virupas, 0);

      const naturalSum = SAPTAVARGA_DIVISIONS.reduce(
        (acc, div) =>
          acc +
          evaluateSaptavargaContribution({
            planet,
            division: div,
            signIndex: pInput.divisionalSigns[div]!,
            d1DegreeInSignDeg: pInput.degreeInSignDeg,
            conventionId: 'STHANA_SAPTAVARGAJA_NATURAL',
            panchadhaMaitriMatrix: bundle.panchadhaMaitriMatrix,
          }).virupas,
        0
      );
      saptavargajaNaturalAlt = naturalSum;

      if (bundle.panchadhaMaitriAvailable) {
        saptavargajaPanchadhaAlt = SAPTAVARGA_DIVISIONS.reduce(
          (acc, div) =>
            acc +
            evaluateSaptavargaContribution({
              planet,
              division: div,
              signIndex: pInput.divisionalSigns[div]!,
              d1DegreeInSignDeg: pInput.degreeInSignDeg,
              conventionId: 'STHANA_SAPTAVARGAJA_PANCHADHA',
              panchadhaMaitriMatrix: bundle.panchadhaMaitriMatrix,
            }).virupas,
          0
        );
      }

      saptavargajaRecord = createStrengthCalculationRecord<number>({
        calculationId: `shadbala_sthana:saptavargaja_bala:${planet}:${saptavargajaConventionId}`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'planet',
        entityId: planet,
        calculationFamily: 'shadbala_sthana',
        componentId: 'saptavargaja_bala',
        conventionId: saptavargajaConventionId,
        applicabilityStatus: 'COMPLETE',
        resolvedInputRefs: [
          ...SAPTAVARGA_DIVISIONS.map((d) => `planets.${planet}.divisionalSigns.${d}`),
          ...(needsPanchadha ? ['panchadhaMaitriMatrix'] : []),
        ],
        missingInputs: [],
        sourceEvidenceRefs: SAPTAVARGA_DIVISIONS.map((d) => `vedic_varga:${d}:${planet}`),
        mathematicalModelRef: 'bphs_saptavargaja_7_varga_sum',
        intermediateValues: {
          panchadhaSource: bundle.panchadhaMaitriSource,
          perVargaBreakdown: activeBreakdown,
          naturalVariantTotalVirupas: saptavargajaNaturalAlt,
          panchadhaVariantTotalVirupas: saptavargajaPanchadhaAlt,
        },
        rawResult: activeSum,
        resultUnit: 'virupas',
        displayPrecision: 2,
        computationalVerification: 'verified_internal',
        sensitivity: {
          birthTimeSensitive: planet === 'Moon',
          sandhiOrBoundaryRisk: false,
          conventionSensitive: true,
          uncertaintySources: ['methodological_variation'],
          notes: [
            `Natural vs Panchadha Saptavargaja delta=${((saptavargajaPanchadhaAlt ?? activeSum) - naturalSum).toFixed(2)}V.`,
          ],
        },
      });
    }

    // 3. Ojayugmarasyamsa Bala
    let ojayugmaRecord: StrengthCalculationRecord<number | null>;
    if (!pInput || pInput.divisionalSigns.D1 === undefined || pInput.divisionalSigns.D9 === undefined) {
      const missing: string[] = [];
      if (!pInput || pInput.divisionalSigns.D1 === undefined) missing.push(`${planet}.divisionalSigns.D1`);
      if (!pInput || pInput.divisionalSigns.D9 === undefined) missing.push(`${planet}.divisionalSigns.D9`);
      ojayugmaRecord = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_sthana',
        componentId: 'ojayugma_bala',
        conventionId: 'STHANA_OJAYUGMA_BPHS',
        mathematicalModelRef: 'bphs_ojayugma_d1_d9_parity',
        resolvedInputRefs: [],
        missingInputs: missing,
        reason: `Ojayugma Bala blocked: missing ${missing.join(', ')}.`,
      });
    } else {
      const oj = computeOjayugmaBalaVirupas(
        planet,
        pInput.divisionalSigns.D1,
        pInput.divisionalSigns.D9
      );
      ojayugmaRecord = createStrengthCalculationRecord<number>({
        calculationId: `shadbala_sthana:ojayugma_bala:${planet}:STHANA_OJAYUGMA_BPHS`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'planet',
        entityId: planet,
        calculationFamily: 'shadbala_sthana',
        componentId: 'ojayugma_bala',
        conventionId: 'STHANA_OJAYUGMA_BPHS',
        applicabilityStatus: 'COMPLETE',
        resolvedInputRefs: [
          `planets.${planet}.divisionalSigns.D1`,
          `planets.${planet}.divisionalSigns.D9`,
        ],
        missingInputs: [],
        sourceEvidenceRefs: [`vedic_varga:D1:${planet}`, `vedic_varga:D9:${planet}`],
        mathematicalModelRef: 'bphs_ojayugma_d1_d9_parity',
        intermediateValues: {
          d1SignIndex: pInput.divisionalSigns.D1,
          d1SignName: SIGNS[pInput.divisionalSigns.D1],
          d9SignIndex: pInput.divisionalSigns.D9,
          d9SignName: SIGNS[pInput.divisionalSigns.D9],
          prefersEvenSigns: oj.prefersEvenSigns,
          d1Parity: oj.d1Even ? 'even' : 'odd',
          d9Parity: oj.d9Even ? 'even' : 'odd',
          d1Virupas: oj.d1Virupas,
          d9Virupas: oj.d9Virupas,
        },
        rawResult: oj.virupas,
        resultUnit: 'virupas',
        displayPrecision: 0,
        computationalVerification: 'verified_internal',
        sensitivity: {
          birthTimeSensitive: false,
          sandhiOrBoundaryRisk: false,
          conventionSensitive: false,
          uncertaintySources: [],
          notes: [],
        },
      });
    }

    // 4. Kendradi Bala (Strict house basis separation)
    const kendradiSripatiVal = pInput?.sripatiHouse ? computeKendradiFromHouse(pInput.sripatiHouse).virupas : null;
    const kendradiWholeVal = pInput?.wholeSignHouse ? computeKendradiFromHouse(pInput.wholeSignHouse).virupas : null;
    const kendradiPlacidusVal = pInput?.placidusHouse ? computeKendradiFromHouse(pInput.placidusHouse).virupas : null;

    const selectedHouseNum =
      kendradiConventionId === 'STHANA_KENDRADI_SRIPATI'
        ? pInput?.sripatiHouse ?? null
        : kendradiConventionId === 'STHANA_KENDRADI_WHOLE_SIGN'
        ? pInput?.wholeSignHouse ?? null
        : pInput?.placidusHouse ?? null;

    let kendradiRecord: StrengthCalculationRecord<number | null>;
    if (!pInput || selectedHouseNum === null) {
      const missingKey =
        kendradiConventionId === 'STHANA_KENDRADI_SRIPATI'
          ? `${planet}.sripatiHouse`
          : kendradiConventionId === 'STHANA_KENDRADI_WHOLE_SIGN'
          ? `${planet}.wholeSignHouse`
          : `${planet}.placidusHouse`;
      kendradiRecord = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_sthana',
        componentId: 'kendradi_bala',
        conventionId: kendradiConventionId,
        mathematicalModelRef: 'bphs_kendradi_house_class',
        resolvedInputRefs: [],
        missingInputs: [missingKey],
        reason: `Kendradi Bala blocked under ${kendradiConventionId}: missing ${missingKey}.`,
        birthTimeSensitive: true,
        conventionSensitive: true,
      });
    } else {
      const kd = computeKendradiFromHouse(selectedHouseNum);
      const divergesAcrossHouseSystems =
        new Set(
          [kendradiSripatiVal, kendradiWholeVal, kendradiPlacidusVal].filter(
            (v): v is 60 | 30 | 15 => v !== null
          )
        ).size > 1;
      kendradiRecord = createStrengthCalculationRecord<number>({
        calculationId: `shadbala_sthana:kendradi_bala:${planet}:${kendradiConventionId}`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'planet',
        entityId: planet,
        calculationFamily: 'shadbala_sthana',
        componentId: 'kendradi_bala',
        conventionId: kendradiConventionId,
        applicabilityStatus: 'COMPLETE',
        resolvedInputRefs: [`planets.${planet}.${kendradiConventionId}`],
        missingInputs: [],
        sourceEvidenceRefs: [`house_geometry:${kendradiConventionId}:${planet}`],
        mathematicalModelRef: 'bphs_kendradi_house_class',
        intermediateValues: {
          selectedHouseNumber: selectedHouseNum,
          selectedHouseCategory: kd.houseCategory,
          wholeSignHouse: pInput.wholeSignHouse,
          wholeSignVirupas: kendradiWholeVal,
          sripatiHouse: pInput.sripatiHouse,
          sripatiVirupas: kendradiSripatiVal,
          placidusHouse: pInput.placidusHouse,
          placidusVirupas: kendradiPlacidusVal,
        },
        rawResult: kd.virupas,
        resultUnit: 'virupas',
        displayPrecision: 0,
        computationalVerification: 'verified_internal',
        sensitivity: {
          birthTimeSensitive: true,
          sandhiOrBoundaryRisk: divergesAcrossHouseSystems,
          conventionSensitive: true,
          uncertaintySources: divergesAcrossHouseSystems
            ? ['methodological_variation', 'boundary_sensitivity']
            : ['methodological_variation'],
          notes: divergesAcrossHouseSystems
            ? [
                `Issue #1 divergence: Sripati(H${pInput.sripatiHouse}=${kendradiSripatiVal}V), WholeSign(H${pInput.wholeSignHouse}=${kendradiWholeVal}V), Placidus(H${pInput.placidusHouse}=${kendradiPlacidusVal}V).`,
              ]
            : [],
        },
      });
    }

    // 5. Drekkana Bala
    let drekkanaRecord: StrengthCalculationRecord<number | null>;
    let drekkanaBphsAlt: number | null = null;
    let drekkanaRevAlt: number | null = null;
    if (!pInput || pInput.degreeInSignDeg === null) {
      drekkanaRecord = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_sthana',
        componentId: 'drekkana_bala',
        conventionId: drekkanaConventionId,
        mathematicalModelRef: 'bphs_drekkana_decanate_gender',
        resolvedInputRefs: [],
        missingInputs: [`${planet}.degreeInSignDeg`],
        reason: `Drekkana Bala blocked: missing D1 degree in sign for ${planet}.`,
      });
    } else {
      const drActive = computeDrekkanaBalaVirupas(planet, pInput.degreeInSignDeg, drekkanaConventionId);
      const drBphs = computeDrekkanaBalaVirupas(planet, pInput.degreeInSignDeg, 'STHANA_DREKKANA_BPHS');
      const drRev = computeDrekkanaBalaVirupas(
        planet,
        pInput.degreeInSignDeg,
        'STHANA_DREKKANA_REVERSED_FEMALE_3RD'
      );
      drekkanaBphsAlt = drBphs.virupas;
      drekkanaRevAlt = drRev.virupas;

      const nearBoundary =
        Math.abs(pInput.degreeInSignDeg - 10) < 0.25 ||
        Math.abs(pInput.degreeInSignDeg - 20) < 0.25;

      drekkanaRecord = createStrengthCalculationRecord<number>({
        calculationId: `shadbala_sthana:drekkana_bala:${planet}:${drekkanaConventionId}`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'planet',
        entityId: planet,
        calculationFamily: 'shadbala_sthana',
        componentId: 'drekkana_bala',
        conventionId: drekkanaConventionId,
        applicabilityStatus: 'COMPLETE',
        resolvedInputRefs: [`planets.${planet}.degreeInSignDeg`],
        missingInputs: [],
        sourceEvidenceRefs: [`vedic_lahiri:${planet}:degree_in_sign`],
        mathematicalModelRef: 'bphs_drekkana_decanate_gender',
        intermediateValues: {
          degreeInSignDeg: pInput.degreeInSignDeg,
          decanateIndex1To3: drActive.decanateIndex1To3,
          planetGenderClass: drActive.planetGenderClass,
          decanateEligibility: drActive.decanateEligibility,
          bphsStandardVirupas: drBphs.virupas,
          legacyReversedVirupas: drRev.virupas,
        },
        rawResult: drActive.virupas,
        resultUnit: 'virupas',
        displayPrecision: 0,
        computationalVerification: 'verified_internal',
        sensitivity: {
          birthTimeSensitive: planet === 'Moon',
          sandhiOrBoundaryRisk: nearBoundary,
          conventionSensitive: drBphs.virupas !== drRev.virupas,
          uncertaintySources:
            drBphs.virupas !== drRev.virupas ? ['methodological_variation'] : [],
          notes:
            drBphs.virupas !== drRev.virupas
              ? [
                  `2nd/3rd decanate gender convention differs: BPHS=${drBphs.virupas}V vs legacyReversed=${drRev.virupas}V.`,
                ]
              : [],
        },
      });
    }

    // Sthana Aggregate (never treats partial subtotal as COMPLETE total!)
    const subRecords = [
      { key: 'uchcha', rec: uchchaRecord },
      { key: 'saptavargaja', rec: saptavargajaRecord },
      { key: 'ojayugma', rec: ojayugmaRecord },
      { key: 'kendradi', rec: kendradiRecord },
      { key: 'drekkana', rec: drekkanaRecord },
    ];
    const resolvedSubs = subRecords.filter(
      (s): s is { key: string; rec: StrengthCalculationRecord<number> } =>
        s.rec.applicabilityStatus === 'COMPLETE' && typeof s.rec.rawResult === 'number'
    );
    const missingSubKeys = subRecords
      .filter((s) => s.rec.applicabilityStatus !== 'COMPLETE')
      .map((s) => s.key);
    const all5Complete = missingSubKeys.length === 0;
    const knownSubtotal = resolvedSubs.reduce((acc, s) => acc + s.rec.rawResult, 0);

    const totalStatus: StrengthApplicabilityStatus =
      all5Complete
        ? 'COMPLETE'
        : resolvedSubs.length > 0
        ? 'PARTIALLY_CALCULATED'
        : 'BLOCKED_MISSING_INPUT';

    const inheritedSthanaMethodological = aggregateMethodologicalVerification(
      'classical_standard',
      subRecords.map((s) => s.rec.methodologicalVerification)
    );
    const totalRecord = createStrengthCalculationRecord<number | null>({
      calculationId: `shadbala_sthana:total:${planet}:STHANA_BALA_AGGREGATE_BPHS`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'shadbala_sthana',
      componentId: 'sthana_bala_total',
      conventionId: 'STHANA_BALA_AGGREGATE_BPHS',
      applicabilityStatus: totalStatus,
      resolvedInputRefs: resolvedSubs.map((s) => s.rec.calculationId),
      missingInputs: subRecords.flatMap((s) => s.rec.missingInputs),
      sourceEvidenceRefs: subRecords.flatMap((s) => s.rec.sourceEvidenceRefs),
      mathematicalModelRef: 'bphs_sthana_5_fold_sum',
      intermediateValues: {
        uchchaVirupas: uchchaRecord.rawResult,
        saptavargajaVirupas: saptavargajaRecord.rawResult,
        ojayugmaVirupas: ojayugmaRecord.rawResult,
        kendradiVirupas: kendradiRecord.rawResult,
        drekkanaVirupas: drekkanaRecord.rawResult,
        knownSubtotalVirupas: resolvedSubs.length > 0 ? knownSubtotal : null,
        missingSubcomponents: missingSubKeys,
        activeConventions: {
          saptavargaja: saptavargajaConventionId,
          kendradi: kendradiConventionId,
          drekkana: drekkanaConventionId,
        },
        inheritedMethodologicalVerification: inheritedSthanaMethodological,
      },
      rawResult: all5Complete ? knownSubtotal : null,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: all5Complete ? 'verified_internal' : 'blocked',
      methodologicalVerificationOverride: inheritedSthanaMethodological,
      sensitivity: {
        birthTimeSensitive: subRecords.some((s) => s.rec.sensitivity.birthTimeSensitive),
        sandhiOrBoundaryRisk: subRecords.some((s) => s.rec.sensitivity.sandhiOrBoundaryRisk),
        conventionSensitive: true,
        uncertaintySources: Array.from(
          new Set(subRecords.flatMap((s) => s.rec.sensitivity.uncertaintySources))
        ),
        notes: all5Complete
          ? []
          : [
              `Sthana Bala partial only: missing subcomponent(s) [${missingSubKeys.join(', ')}]. rawResult kept null; knownSubtotal=${knownSubtotal.toFixed(2)}V.`,
            ],
      },
      limitations: Array.from(
        new Set([
          ...(all5Complete
            ? []
            : [`Incomplete Sthana Bala: missing [${missingSubKeys.join(', ')}]; partial subtotal never masquerades as COMPLETE.`]),
          ...subRecords.flatMap((s) => s.rec.limitations),
        ])
      ),
      dependencyRefs: subRecords.map((s) => s.rec.calculationId),
      additionalAlternativeConventions: [saptavargajaConventionId, kendradiConventionId, drekkanaConventionId],
    });

    byPlanet[planet] = {
      planet,
      uchcha: uchchaRecord,
      saptavargaja: saptavargajaRecord,
      ojayugma: ojayugmaRecord,
      kendradi: kendradiRecord,
      drekkana: drekkanaRecord,
      total: totalRecord,
      variantComparisons: {
        saptavargajaNaturalVirupas: saptavargajaNaturalAlt,
        saptavargajaPanchadhaVirupas: saptavargajaPanchadhaAlt,
        kendradiSripatiVirupas: kendradiSripatiVal,
        kendradiWholeSignVirupas: kendradiWholeVal,
        kendradiPlacidusVirupas: kendradiPlacidusVal,
        drekkanaBphsVirupas: drekkanaBphsAlt,
        drekkanaLegacyReversedVirupas: drekkanaRevAlt,
      },
    };
  }

  const excludedEntities = {} as SthanaBalaFamilyResult['excludedEntities'];
  for (const entity of SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES) {
    excludedEntities[entity] = buildNonApplicableShadbalaRecord({
      chartVersion: bundle.chartFingerprint,
      entityId: entity,
      calculationFamily: 'shadbala_sthana',
      componentId: 'sthana_bala_total',
      conventionId: 'STHANA_BALA_AGGREGATE_BPHS',
      mathematicalModelRef: 'bphs_sthana_5_fold_sum',
    });
  }

  return {
    conventions: {
      uchcha: 'STHANA_UCHCHA_BPHS',
      saptavargaja: saptavargajaConventionId,
      ojayugma: 'STHANA_OJAYUGMA_BPHS',
      kendradi: kendradiConventionId,
      drekkana: drekkanaConventionId,
    },
    byPlanet,
    excludedEntities,
  };
}
