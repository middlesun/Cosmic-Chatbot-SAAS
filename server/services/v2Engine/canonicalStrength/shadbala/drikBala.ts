/**
 * Canonical Strength Calculation Engine — Phase 2: 6. Drik Bala (Aspectual Strength)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Classical Parashari continuous Graha Drishti over directed forward circular arc [0, 360°):
 *   - Base piecewise curve: [30,60), [60,90), [90,120), [120,150), [150,180), [180,300]
 *   - Special additions: Mars 4/8 (+15), Jupiter 5/9 (+30), Saturn 3/10 (+45)
 *   - Zero Western orbs; preserves negative net totals without clamping
 *   - Preserves natural benefic/malefic polarity rules separately from K03 Lagna functional orientation
 */

import {
  assertFiniteNumber,
  directedCircularArcDeg,
  normalizeAngle360,
} from '../mathematicalPrimitives';
import {
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthPlanet,
  type NormalizedStrengthInputBundle,
  type StrengthCalculationRecord,
} from '../types';
import { resolvePlanetaryNaturalPolarityForStrength } from './kalaBala';
import {
  buildBlockedShadbalaRecord,
  buildNonApplicableShadbalaRecord,
  createStrengthCalculationRecord,
  SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES,
} from './recordHelper';

export type DrikBalaConventionId =
  | 'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS'
  | 'DRIK_BALA_UNCLAMPED_SPECIAL_ADDITION';

export interface DrikBalaOptions {
  conventionId?: DrikBalaConventionId;
  mercuryAlwaysBenefic?: boolean;
  moonThresholdMode?: 'shukla_krishna_paksha' | 'bright_third_gt_120';
}

export interface DrikPairContribution {
  aspectingPlanet: ClassicalStrengthPlanet;
  targetPlanet: ClassicalStrengthPlanet;
  aspectingLonDeg: number;
  targetLonDeg: number;
  directedArcDeg: number;
  baseDrishtiVirupas: number;
  specialAdditionVirupas: number;
  rawDrishtiVirupas: number;
  polaritySign: 1 | -1;
  signedContributionVirupas: number;
  normalizedContributionVirupas: number; // signedContribution / 4
}

export interface DrikBalaFamilyResult {
  conventionId: DrikBalaConventionId;
  naturalPolarityByPlanet: Record<
    ClassicalStrengthPlanet,
    { isBenefic: boolean; polaritySign: 1 | -1; basisNote: string }
  >;
  byPlanet: Record<ClassicalStrengthPlanet, StrengthCalculationRecord<number | null>>;
  variantComparisons: Record<
    ClassicalStrengthPlanet,
    {
      parashariClamped60Virupas: number | null;
      unclampedSpecialAdditionVirupas: number | null;
    }
  >;
  excludedEntities: Record<
    (typeof SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES)[number],
    StrengthCalculationRecord<null>
  >;
}

/**
 * Pure BPHS continuous Parashari Drishti base curve (0..60 Virupas) on directed arc D in [0, 360).
 */
export function computeParashariBaseDrishtiVirupas(directedArcDeg: number): number {
  const D = normalizeAngle360(assertFiniteNumber(directedArcDeg, 'directedArcDeg'));
  if (D < 30 || D > 300) return 0;
  if (D < 60) return (D - 30) / 2;
  if (D < 90) return D - 60 + 15;
  if (D < 120) return 45 - (D - 90) / 2;
  if (D < 150) return 30 - (D - 120);
  if (D < 180) return (D - 150) * 2;
  return (300 - D) / 2;
}

/**
 * Pure BPHS planetary special aspect addition on directed arc D in [0, 360).
 *   - Mars:    4th [90, 120) and 8th [210, 240) -> +15 Virupas
 *   - Jupiter: 5th [120, 150) and 9th [240, 270) -> +30 Virupas
 *   - Saturn:  3rd [60, 90) and 10th [270, 300) -> +45 Virupas
 */
export function computeParashariSpecialAspectAdditionVirupas(
  aspectingPlanet: ClassicalStrengthPlanet,
  directedArcDeg: number
): number {
  const D = normalizeAngle360(assertFiniteNumber(directedArcDeg, 'directedArcDeg'));
  if (aspectingPlanet === 'Mars' && ((D >= 90 && D < 120) || (D >= 210 && D < 240))) {
    return 15;
  }
  if (aspectingPlanet === 'Jupiter' && ((D >= 120 && D < 150) || (D >= 240 && D < 270))) {
    return 30;
  }
  if (aspectingPlanet === 'Saturn' && ((D >= 60 && D < 90) || (D >= 270 && D < 300))) {
    return 45;
  }
  return 0;
}

export function computeSingleAspectDrishti(
  aspectingPlanet: ClassicalStrengthPlanet,
  aspectingLonDeg: number,
  targetLonDeg: number,
  conventionId: DrikBalaConventionId = 'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS'
): {
  directedArcDeg: number;
  baseDrishtiVirupas: number;
  specialAdditionVirupas: number;
  rawDrishtiVirupas: number;
} {
  const directedArcDeg = directedCircularArcDeg(aspectingLonDeg, targetLonDeg);
  const baseDrishtiVirupas = computeParashariBaseDrishtiVirupas(directedArcDeg);
  const specialAdditionVirupas = computeParashariSpecialAspectAdditionVirupas(
    aspectingPlanet,
    directedArcDeg
  );
  const rawSum = baseDrishtiVirupas + specialAdditionVirupas;
  const rawDrishtiVirupas =
    conventionId === 'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS' ? Math.min(60, rawSum) : rawSum;
  return {
    directedArcDeg,
    baseDrishtiVirupas,
    specialAdditionVirupas,
    rawDrishtiVirupas,
  };
}

export function computeDrikBala(
  bundle: NormalizedStrengthInputBundle,
  options: DrikBalaOptions = {}
): DrikBalaFamilyResult {
  const conventionId: DrikBalaConventionId =
    options.conventionId ?? 'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS';

  const missingLongitudes: string[] = [];
  const longitudes = {} as Record<ClassicalStrengthPlanet, number>;
  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const lon = bundle.planets[planet]?.siderealLonDeg ?? null;
    if (lon === null || !Number.isFinite(lon)) {
      missingLongitudes.push(`${planet}.siderealLonDeg`);
    } else {
      longitudes[planet] = normalizeAngle360(lon);
    }
  }

  const naturalPolarityByPlanet = {} as DrikBalaFamilyResult['naturalPolarityByPlanet'];
  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    naturalPolarityByPlanet[planet] = resolvePlanetaryNaturalPolarityForStrength(planet, bundle, {
      mercuryAlwaysBenefic: options.mercuryAlwaysBenefic,
      moonThresholdMode: options.moonThresholdMode,
    });
  }

  const byPlanet = {} as Record<ClassicalStrengthPlanet, StrengthCalculationRecord<number | null>>;
  const variantComparisons = {} as DrikBalaFamilyResult['variantComparisons'];

  if (missingLongitudes.length > 0 || !bundle.lunarSolarPhase.available) {
    const allMissing = [
      ...missingLongitudes,
      ...(bundle.lunarSolarPhase.available ? [] : ['lunarSolarPhase.paksha']),
    ];
    for (const planet of CLASSICAL_STRENGTH_PLANETS) {
      variantComparisons[planet] = {
        parashariClamped60Virupas: null,
        unclampedSpecialAdditionVirupas: null,
      };
      byPlanet[planet] = buildBlockedShadbalaRecord({
        chartVersion: bundle.chartFingerprint,
        entityId: planet,
        calculationFamily: 'shadbala_drik',
        componentId: 'drik_bala',
        conventionId,
        mathematicalModelRef: 'bphs_drik_continuous_aspect',
        resolvedInputRefs: CLASSICAL_STRENGTH_PLANETS.filter(
          (p) => !missingLongitudes.includes(`${p}.siderealLonDeg`)
        ).map((p) => `planets.${p}.siderealLonDeg`),
        missingInputs: allMissing,
        reason: `Drik Bala blocked: all 7 classical longitudes & lunar Paksha polarity required; missing [${allMissing.join(', ')}].`,
        birthTimeSensitive: true,
        conventionSensitive: true,
      });
    }
  } else {
    for (const target of CLASSICAL_STRENGTH_PLANETS) {
      const targetLon = longitudes[target];
      const traceActive: DrikPairContribution[] = [];
      let sumClamped = 0;
      let sumUnclamped = 0;

      for (const aspecting of CLASSICAL_STRENGTH_PLANETS) {
        if (aspecting === target) continue;
        const aspLon = longitudes[aspecting];
        const polaritySign = naturalPolarityByPlanet[aspecting].polaritySign;

        const clamped = computeSingleAspectDrishti(
          aspecting,
          aspLon,
          targetLon,
          'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS'
        );
        const unclamped = computeSingleAspectDrishti(
          aspecting,
          aspLon,
          targetLon,
          'DRIK_BALA_UNCLAMPED_SPECIAL_ADDITION'
        );

        const clampedNorm = (polaritySign * clamped.rawDrishtiVirupas) / 4;
        const unclampedNorm = (polaritySign * unclamped.rawDrishtiVirupas) / 4;
        sumClamped += clampedNorm;
        sumUnclamped += unclampedNorm;

        const chosen =
          conventionId === 'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS' ? clamped : unclamped;
        const signedContrib = polaritySign * chosen.rawDrishtiVirupas;
        traceActive.push({
          aspectingPlanet: aspecting,
          targetPlanet: target,
          aspectingLonDeg: aspLon,
          targetLonDeg: targetLon,
          directedArcDeg: chosen.directedArcDeg,
          baseDrishtiVirupas: chosen.baseDrishtiVirupas,
          specialAdditionVirupas: chosen.specialAdditionVirupas,
          rawDrishtiVirupas: chosen.rawDrishtiVirupas,
          polaritySign,
          signedContributionVirupas: signedContrib,
          normalizedContributionVirupas: signedContrib / 4,
        });
      }

      const activeTotal =
        conventionId === 'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS' ? sumClamped : sumUnclamped;
      const clampedDelta = Math.abs(sumClamped - sumUnclamped);

      variantComparisons[target] = {
        parashariClamped60Virupas: sumClamped,
        unclampedSpecialAdditionVirupas: sumUnclamped,
      };

      byPlanet[target] = createStrengthCalculationRecord<number>({
        calculationId: `shadbala_drik:drik_bala:${target}:${conventionId}`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'planet',
        entityId: target,
        calculationFamily: 'shadbala_drik',
        componentId: 'drik_bala',
        conventionId,
        applicabilityStatus: 'COMPLETE',
        resolvedInputRefs: [
          ...CLASSICAL_STRENGTH_PLANETS.map((p) => `planets.${p}.siderealLonDeg`),
          'lunarSolarPhase.paksha',
        ],
        missingInputs: [],
        sourceEvidenceRefs: CLASSICAL_STRENGTH_PLANETS.map((p) => `vedic_lahiri:${p}:longitude`),
        mathematicalModelRef: 'circular_directed_arc_deg',
        intermediateValues: {
          targetPlanet: target,
          targetLonDeg: targetLon,
          naturalPolarityByPlanet,
          pairwiseContributions: traceActive,
          negativeNetPreservedWithoutClamping: activeTotal < 0,
          clamped60VariantVirupas: sumClamped,
          unclampedVariantVirupas: sumUnclamped,
        },
        rawResult: activeTotal,
        resultUnit: 'virupas',
        displayPrecision: 2,
        computationalVerification: 'verified_internal',
        sensitivity: {
          birthTimeSensitive: true,
          sandhiOrBoundaryRisk: false,
          conventionSensitive: clampedDelta > 0.001,
          uncertaintySources: clampedDelta > 0.001 ? ['methodological_variation'] : [],
          notes:
            clampedDelta > 0.001
              ? [
                  `Special-aspect 60V clamp delta=${clampedDelta.toFixed(4)}V (clamped=${sumClamped.toFixed(4)}V vs unclamped=${sumUnclamped.toFixed(4)}V).`,
                ]
              : [],
        },
      });
    }
  }

  const excludedEntities = {} as DrikBalaFamilyResult['excludedEntities'];
  for (const entity of SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES) {
    excludedEntities[entity] = buildNonApplicableShadbalaRecord({
      chartVersion: bundle.chartFingerprint,
      entityId: entity,
      calculationFamily: 'shadbala_drik',
      componentId: 'drik_bala',
      conventionId,
      mathematicalModelRef: 'circular_directed_arc_deg',
    });
  }

  return {
    conventionId,
    naturalPolarityByPlanet,
    byPlanet,
    variantComparisons,
    excludedEntities,
  };
}
