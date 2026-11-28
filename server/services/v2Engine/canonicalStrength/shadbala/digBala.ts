/**
 * Canonical Strength Calculation Engine — Phase 2: 2. Dig Bala (Directional Strength)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Directional maximum houses:
 *   - Jupiter, Mercury -> H1 (Lagna / Ascendant) -> powerless at H7 (Dsc)
 *   - Moon, Venus      -> H4 (IC / Sukha)       -> powerless at H10 (MC)
 *   - Saturn           -> H7 (Dsc / Kalatra)    -> powerless at H1 (Asc)
 *   - Sun, Mars        -> H10 (MC / Karma)      -> powerless at H4 (IC)
 *
 * Enforces shortest circular modular arc across 0°/360° boundary (never un-wrapped subtraction)
 * and explicitly exposes Issue #2 non-circular defect diagnostics and Sripati/Placidus vs Equal-90° deltas.
 */

import {
  assertFiniteNumber,
  normalizeAngle360,
  shortestCircularArcDeg,
} from '../mathematicalPrimitives';
import {
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthPlanet,
  type NormalizedStrengthInputBundle,
  type StrengthCalculationRecord,
} from '../types';
import {
  buildBlockedShadbalaRecord,
  buildNonApplicableShadbalaRecord,
  createStrengthCalculationRecord,
  SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES,
} from './recordHelper';

export type DigBalaConventionId =
  | 'DIG_BALA_SRIPATI_ANGLES'
  | 'DIG_BALA_PLACIDUS_ANGLES'
  | 'DIG_BALA_EQUAL_90_ANGLES';

export interface DigBalaOptions {
  conventionId?: DigBalaConventionId;
}

export const DIG_BALA_DIRECTIONAL_HOUSE: Readonly<Record<ClassicalStrengthPlanet, 1 | 4 | 7 | 10>> = {
  Mercury: 1,
  Jupiter: 1,
  Moon: 4,
  Venus: 4,
  Saturn: 7,
  Sun: 10,
  Mars: 10,
};

export const DIG_BALA_POWERLESS_HOUSE: Readonly<Record<ClassicalStrengthPlanet, 1 | 4 | 7 | 10>> = {
  Mercury: 7,
  Jupiter: 7,
  Moon: 10,
  Venus: 10,
  Saturn: 1,
  Sun: 4,
  Mars: 4,
};

export interface DigBalaVariantComparison {
  sripatiVirupas: number | null;
  placidusVirupas: number | null;
  equal90Virupas: number | null;
  placidusMinusEqual90Virupas: number | null;
}

export interface DigBalaDefectProbe {
  planet: ClassicalStrengthPlanet;
  planetLonDeg: number;
  powerlessAngleDeg: number;
  canonicalModularArcDeg: number;
  canonicalDigBalaVirupas: number;
  naiveNonCircularAbsDiffDeg: number;
  naiveNonCircularVirupas: number;
  rangeViolationDetected: boolean;
  wraparoundDefectDeltaVirupas: number;
}

export interface DigBalaFamilyResult {
  conventionId: DigBalaConventionId;
  byPlanet: Record<ClassicalStrengthPlanet, StrengthCalculationRecord<number | null>>;
  variantComparisons: Record<ClassicalStrengthPlanet, DigBalaVariantComparison>;
  excludedEntities: Record<
    (typeof SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES)[number],
    StrengthCalculationRecord<null>
  >;
}

/**
 * Pure Dig Bala computation with explicit [0, 60] range validation.
 */
export function computeDigBalaFromAngles(params: {
  planet: ClassicalStrengthPlanet;
  planetSiderealLonDeg: number;
  angles: { h1: number; h4: number; h7: number; h10: number };
}): {
  virupas: number;
  powerlessHouse: 1 | 4 | 7 | 10;
  bestHouse: 1 | 4 | 7 | 10;
  powerlessAngleDeg: number;
  bestAngleDeg: number;
  arcFromPowerlessDeg: number;
  rangeValid: boolean;
} {
  const { planet, planetSiderealLonDeg, angles } = params;
  const lon = normalizeAngle360(assertFiniteNumber(planetSiderealLonDeg, `${planet}.lon`));
  const bestHouse = DIG_BALA_DIRECTIONAL_HOUSE[planet];
  const powerlessHouse = DIG_BALA_POWERLESS_HOUSE[planet];

  const angleMap: Record<1 | 4 | 7 | 10, number> = {
    1: normalizeAngle360(assertFiniteNumber(angles.h1, 'angles.h1')),
    4: normalizeAngle360(assertFiniteNumber(angles.h4, 'angles.h4')),
    7: normalizeAngle360(assertFiniteNumber(angles.h7, 'angles.h7')),
    10: normalizeAngle360(assertFiniteNumber(angles.h10, 'angles.h10')),
  };

  const bestAngleDeg = angleMap[bestHouse];
  const powerlessAngleDeg = angleMap[powerlessHouse];
  const arcFromPowerlessDeg = shortestCircularArcDeg(lon, powerlessAngleDeg);
  const virupas = arcFromPowerlessDeg / 3;
  const rangeValid = Number.isFinite(virupas) && virupas >= 0 && virupas <= 60;

  return {
    virupas,
    powerlessHouse,
    bestHouse,
    powerlessAngleDeg,
    bestAngleDeg,
    arcFromPowerlessDeg,
    rangeValid,
  };
}

/**
 * Diagnostic probe reproducing Issue #2 non-circular modular distance defects
 * (e.g., naive `|lon - powerlessLon| / 3` across the 0°/360° boundary yielding > 60 Virupas).
 */
export function inspectDigBalaNonCircularDefect(
  planet: ClassicalStrengthPlanet,
  planetSiderealLonDeg: number,
  powerlessAngleDeg: number
): DigBalaDefectProbe {
  const lon = normalizeAngle360(assertFiniteNumber(planetSiderealLonDeg, 'planetLonDeg'));
  const pw = normalizeAngle360(assertFiniteNumber(powerlessAngleDeg, 'powerlessAngleDeg'));
  const canonicalModularArcDeg = shortestCircularArcDeg(lon, pw);
  const canonicalDigBalaVirupas = canonicalModularArcDeg / 3;

  const naiveNonCircularAbsDiffDeg = Math.abs(lon - pw);
  const naiveNonCircularVirupas = naiveNonCircularAbsDiffDeg / 3;
  const rangeViolationDetected = naiveNonCircularVirupas > 60 || naiveNonCircularVirupas < 0;

  return {
    planet,
    planetLonDeg: lon,
    powerlessAngleDeg: pw,
    canonicalModularArcDeg,
    canonicalDigBalaVirupas,
    naiveNonCircularAbsDiffDeg,
    naiveNonCircularVirupas,
    rangeViolationDetected,
    wraparoundDefectDeltaVirupas: naiveNonCircularVirupas - canonicalDigBalaVirupas,
  };
}

function resolveCardinalAngles(
  bundle: NormalizedStrengthInputBundle,
  conventionId: DigBalaConventionId
): { h1: number; h4: number; h7: number; h10: number } | null {
  if (conventionId === 'DIG_BALA_SRIPATI_ANGLES') {
    const m = bundle.houseGeometry.sripatiBhavaMadhyasDeg;
    if (!m || m.length !== 12) return null;
    return { h1: m[0], h4: m[3], h7: m[6], h10: m[9] };
  }
  if (conventionId === 'DIG_BALA_PLACIDUS_ANGLES') {
    const c = bundle.houseGeometry.placidusSiderealCuspsDeg;
    if (c && c.length === 12) {
      return { h1: c[0], h4: c[3], h7: c[6], h10: c[9] };
    }
    return null;
  }
  const asc = bundle.ascendant.siderealLonDeg;
  if (asc === null) return null;
  return {
    h1: normalizeAngle360(asc),
    h4: normalizeAngle360(asc + 90),
    h7: normalizeAngle360(asc + 180),
    h10: normalizeAngle360(asc + 270),
  };
}

export function computeDigBala(
  bundle: NormalizedStrengthInputBundle,
  options: DigBalaOptions = {}
): DigBalaFamilyResult {
  const conventionId: DigBalaConventionId = options.conventionId ?? 'DIG_BALA_PLACIDUS_ANGLES';

  const activeAngles = resolveCardinalAngles(bundle, conventionId);
  const sripatiAngles = resolveCardinalAngles(bundle, 'DIG_BALA_SRIPATI_ANGLES');
  const placidusAngles = resolveCardinalAngles(bundle, 'DIG_BALA_PLACIDUS_ANGLES');
  const equal90Angles = resolveCardinalAngles(bundle, 'DIG_BALA_EQUAL_90_ANGLES');

  const byPlanet = {} as Record<ClassicalStrengthPlanet, StrengthCalculationRecord<number | null>>;
  const variantComparisons = {} as Record<ClassicalStrengthPlanet, DigBalaVariantComparison>;

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const pInput = bundle.planets[planet];
    const pLon = pInput?.siderealLonDeg ?? null;

    const sripatiVal =
      pLon !== null && sripatiAngles
        ? computeDigBalaFromAngles({ planet, planetSiderealLonDeg: pLon, angles: sripatiAngles }).virupas
        : null;
    const placidusVal =
      pLon !== null && placidusAngles
        ? computeDigBalaFromAngles({ planet, planetSiderealLonDeg: pLon, angles: placidusAngles }).virupas
        : null;
    const equal90Val =
      pLon !== null && equal90Angles
        ? computeDigBalaFromAngles({ planet, planetSiderealLonDeg: pLon, angles: equal90Angles }).virupas
        : null;

    variantComparisons[planet] = {
      sripatiVirupas: sripatiVal,
      placidusVirupas: placidusVal,
      equal90Virupas: equal90Val,
      placidusMinusEqual90Virupas:
        placidusVal !== null && equal90Val !== null ? placidusVal - equal90Val : null,
    };

    if (pLon === null || !activeAngles) {
      const missing: string[] = [];
      if (pLon === null) missing.push(`${planet}.siderealLonDeg`);
      if (!activeAngles) missing.push(`cardinalAngles:${conventionId}`);
      byPlanet[planet] = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_dig',
        componentId: 'dig_bala',
        conventionId,
        mathematicalModelRef: 'circular_shortest_arc_deg',
        resolvedInputRefs: pLon !== null ? [`planets.${planet}.siderealLonDeg`] : [],
        missingInputs: missing,
        reason: `Dig Bala blocked under ${conventionId}: missing ${missing.join(', ')}.`,
        birthTimeSensitive: true,
        conventionSensitive: true,
      });
      continue;
    }

    const res = computeDigBalaFromAngles({
      planet,
      planetSiderealLonDeg: pLon,
      angles: activeAngles,
    });
    const defectProbe = inspectDigBalaNonCircularDefect(planet, pLon, res.powerlessAngleDeg);
    const placidusEqualDelta =
      placidusVal !== null && equal90Val !== null ? Math.abs(placidusVal - equal90Val) : 0;

    byPlanet[planet] = createStrengthCalculationRecord<number>({
      calculationId: `shadbala_dig:dig_bala:${planet}:${conventionId}`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'shadbala_dig',
      componentId: 'dig_bala',
      conventionId,
      applicabilityStatus: res.rangeValid ? 'COMPLETE' : 'UNRESOLVED',
      resolvedInputRefs: [
        `planets.${planet}.siderealLonDeg`,
        `houseGeometry.${conventionId}.cardinalAngles`,
      ],
      missingInputs: [],
      sourceEvidenceRefs: [`vedic_lahiri:${planet}:longitude`, `house_geometry:${conventionId}`],
      mathematicalModelRef: 'circular_shortest_arc_deg',
      intermediateValues: {
        planetSiderealLonDeg: pLon,
        bestHouse: res.bestHouse,
        bestAngleDeg: res.bestAngleDeg,
        powerlessHouse: res.powerlessHouse,
        powerlessAngleDeg: res.powerlessAngleDeg,
        arcFromPowerlessDeg: res.arcFromPowerlessDeg,
        rangeValid0To60: res.rangeValid,
        nonCircularNaiveDefectProbe: defectProbe,
        variantValuesVirupas: variantComparisons[planet],
      },
      rawResult: res.virupas,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: res.rangeValid ? 'verified_internal' : 'unverified',
      sensitivity: {
        birthTimeSensitive: true,
        sandhiOrBoundaryRisk: res.arcFromPowerlessDeg <= 1 || res.arcFromPowerlessDeg >= 179,
        conventionSensitive: placidusEqualDelta > 0.01,
        uncertaintySources:
          placidusEqualDelta > 0.01 ? ['methodological_variation', 'input_uncertainty'] : ['input_uncertainty'],
        notes: [
          ...(placidusEqualDelta > 0.01
            ? [
                `Issue #2 angle convention delta: Placidus/Sripati=${(placidusVal ?? sripatiVal ?? res.virupas).toFixed(2)}V vs Equal-90°=${equal90Val?.toFixed(2)}V.`,
              ]
            : []),
          ...(defectProbe.rangeViolationDetected
            ? ['Non-circular subtraction would violate [0, 60]V bounds; modular shortest arc prevented wraparound defect.']
            : []),
        ],
      },
      limitations: res.rangeValid
        ? []
        : [`Theoretical range violation: Dig Bala=${res.virupas}V outside [0, 60] Virupas.`],
    });
  }

  const excludedEntities = {} as DigBalaFamilyResult['excludedEntities'];
  for (const entity of SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES) {
    excludedEntities[entity] = buildNonApplicableShadbalaRecord({
      chartVersion: bundle.chartFingerprint,
      entityId: entity,
      calculationFamily: 'shadbala_dig',
      componentId: 'dig_bala',
      conventionId,
      mathematicalModelRef: 'circular_shortest_arc_deg',
    });
  }

  return {
    conventionId,
    byPlanet,
    variantComparisons,
    excludedEntities,
  };
}
