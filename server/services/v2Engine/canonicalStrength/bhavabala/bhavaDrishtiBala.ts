/**
 * Canonical Strength Calculation Engine — Phase 3 (S05): Bhava Drishti Bala (House Aspectual Strength)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Calculates continuous Parashari Graha Drishti aspects onto each house's designated `bhavaMadhya`
 * from all 7 classical planets:
 *   - Canonical (`BHAVABALA_DRISHTI_BPHS`): clamped at 60V per planet, Jupiter & Mercury weighted 1.0x,
 *     Sun/Moon/Mars/Venus/Saturn weighted 0.25x, signed by natural benefic (+1) / malefic (-1).
 *   - Alternative variants tracked cleanly without averaging:
 *     * `BHAVABALA_DRISHTI_UNCLAMPED_SPECIAL` (matches AstroWay /vedic/bhavabala)
 *     * `BHAVABALA_DRISHTI_ALL_QUARTER` (uniform 0.25x across all 7 planets)
 *   - Preserves signed negative contributions without clamping and deduplicates evidence refs.
 */

import { normalizeAngle360 } from '../mathematicalPrimitives';
import { computeSingleAspectDrishti } from '../shadbala/drikBala';
import { resolvePlanetaryNaturalPolarityForStrength } from '../shadbala/kalaBala';
import { createStrengthCalculationRecord } from '../shadbala/recordHelper';
import {
  CLASSICAL_STRENGTH_HOUSES,
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthHouse,
  type ClassicalStrengthPlanet,
  type NormalizedStrengthInputBundle,
  type StrengthCalculationRecord,
} from '../types';
import type { HouseGeometryContract } from './houseReferenceResolver';

export type BhavaDrishtiConventionId =
  | 'BHAVABALA_DRISHTI_BPHS'
  | 'BHAVABALA_DRISHTI_UNCLAMPED_SPECIAL'
  | 'BHAVABALA_DRISHTI_ALL_QUARTER';

export interface BhavaDrishtiOptions {
  conventionId?: BhavaDrishtiConventionId;
  mercuryAlwaysBenefic?: boolean;
  moonThresholdMode?: 'shukla_krishna_paksha' | 'bright_third_gt_120';
}

export interface BhavaDrishtiPlanetContribution {
  aspectingPlanet: ClassicalStrengthPlanet;
  aspectingLonDeg: number;
  targetHouse: ClassicalStrengthHouse;
  bhavaMadhyaDeg: number;
  directedArcDeg: number;
  baseDrishtiVirupas: number;
  specialAdditionVirupas: number;
  rawDrishtiVirupas: number;
  polaritySign: 1 | -1;
  weightingMultiplier: 1 | 0.25;
  weightedContributionVirupas: number;
}

export interface BhavaDrishtiBalaResult {
  conventionId: BhavaDrishtiConventionId;
  naturalPolarityByPlanet: Record<
    ClassicalStrengthPlanet,
    { isBenefic: boolean; polaritySign: 1 | -1; basisNote: string }
  >;
  byHouse: Record<ClassicalStrengthHouse, StrengthCalculationRecord<number | null>>;
  variantComparisons: Record<
    ClassicalStrengthHouse,
    {
      bphsJupMerFullVirupas: number | null;
      unclampedJupMerFullVirupas: number | null;
      allQuarterVirupas: number | null;
    }
  >;
}

export function computeBhavaDrishtiBala(params: {
  bundle: NormalizedStrengthInputBundle;
  houseContracts: Record<ClassicalStrengthHouse, HouseGeometryContract>;
  options?: BhavaDrishtiOptions;
}): BhavaDrishtiBalaResult {
  const { bundle, houseContracts, options = {} } = params;
  const conventionId: BhavaDrishtiConventionId =
    options.conventionId ?? 'BHAVABALA_DRISHTI_BPHS';

  const missingLongitudes: string[] = [];
  const longitudes = {} as Record<ClassicalStrengthPlanet, number>;
  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const lon = bundle.planets[planet]?.siderealLonDeg ?? null;
    if (lon === null || !Number.isFinite(lon)) {
      missingLongitudes.push(`planets.${planet}.siderealLonDeg`);
    } else {
      longitudes[planet] = normalizeAngle360(lon);
    }
  }

  const naturalPolarityByPlanet = {} as BhavaDrishtiBalaResult['naturalPolarityByPlanet'];
  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    naturalPolarityByPlanet[planet] = resolvePlanetaryNaturalPolarityForStrength(planet, bundle, {
      mercuryAlwaysBenefic: options.mercuryAlwaysBenefic,
      moonThresholdMode: options.moonThresholdMode,
    });
  }

  const byHouse = {} as Record<ClassicalStrengthHouse, StrengthCalculationRecord<number | null>>;
  const variantComparisons = {} as BhavaDrishtiBalaResult['variantComparisons'];

  const planetInputsMissing =
    missingLongitudes.length > 0 || !bundle.lunarSolarPhase.available;
  const sharedMissing = [
    ...missingLongitudes,
    ...(bundle.lunarSolarPhase.available ? [] : ['lunarSolarPhase.paksha']),
  ];

  for (const h of CLASSICAL_STRENGTH_HOUSES) {
    const contract = houseContracts[h];
    const houseEntityId = `H${h}`;
    const houseSystem = contract.houseSystem;

    if (
      planetInputsMissing ||
      contract.applicabilityStatus !== 'COMPLETE' ||
      contract.bhavaMadhya === null
    ) {
      const missingForHouse = Array.from(
        new Set([
          ...sharedMissing,
          ...contract.missingInputs,
          ...(contract.bhavaMadhya === null ? [`houseGeometry.${houseEntityId}.bhavaMadhya`] : []),
        ])
      );
      const reason = `Bhava Drishti Bala blocked for ${houseEntityId} (${houseSystem}): missing [${missingForHouse.join(', ')}].`;
      variantComparisons[h] = {
        bphsJupMerFullVirupas: null,
        unclampedJupMerFullVirupas: null,
        allQuarterVirupas: null,
      };
      byHouse[h] = createStrengthCalculationRecord<number | null>({
        calculationId: `bhavabala:drishti:${houseEntityId}:${houseSystem}:${conventionId}`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'house',
        entityId: houseEntityId,
        label: `House ${h}`,
        calculationFamily: 'bhavabala',
        componentId: 'bhava_drishti_bala',
        conventionId,
        applicabilityStatus: 'BLOCKED_MISSING_INPUT',
        resolvedInputRefs: [],
        missingInputs: missingForHouse,
        sourceEvidenceRefs: Array.from(new Set(contract.sourceEvidenceRefs)),
        mathematicalModelRef: 'bphs_bhava_drishti_continuous',
        ruleRefs: ['K02_HOUSE_DRISHTI_BALA'],
        intermediateValues: {
          houseNumber: h,
          houseSystem,
          bhavaMadhyaDeg: contract.bhavaMadhya,
        },
        rawResult: null,
        resultUnit: 'virupas',
        displayPrecision: 2,
        computationalVerification: 'blocked',
        sensitivity: {
          birthTimeSensitive: true,
          sandhiOrBoundaryRisk: false,
          conventionSensitive: true,
          uncertaintySources: ['input_uncertainty'],
          notes: [reason],
        },
        limitations: [reason, ...contract.limitations],
        dependencyRefs: [`house_geometry:${houseSystem}:${houseEntityId}:${contract.conventionId}`],
      });
      continue;
    }

    const madhyaDeg = contract.bhavaMadhya;
    const pairwiseContributions: BhavaDrishtiPlanetContribution[] = [];

    let sumBphsJupMerFull = 0;
    let sumUnclampedJupMerFull = 0;
    let sumAllQuarter = 0;

    for (const aspecting of CLASSICAL_STRENGTH_PLANETS) {
      const aspLon = longitudes[aspecting];
      const polaritySign = naturalPolarityByPlanet[aspecting].polaritySign;
      const isFullBeneficWeight = aspecting === 'Jupiter' || aspecting === 'Mercury';

      const clampedRes = computeSingleAspectDrishti(
        aspecting,
        aspLon,
        madhyaDeg,
        'DRIK_BALA_PARASHARI_SPECIAL_ASPECTS'
      );
      const unclampedRes = computeSingleAspectDrishti(
        aspecting,
        aspLon,
        madhyaDeg,
        'DRIK_BALA_UNCLAMPED_SPECIAL_ADDITION'
      );

      const jupMerWeight: 1 | 0.25 = isFullBeneficWeight ? 1 : 0.25;
      sumBphsJupMerFull += polaritySign * clampedRes.rawDrishtiVirupas * jupMerWeight;
      sumUnclampedJupMerFull += polaritySign * unclampedRes.rawDrishtiVirupas * jupMerWeight;
      sumAllQuarter += polaritySign * clampedRes.rawDrishtiVirupas * 0.25;

      const activeChosen =
        conventionId === 'BHAVABALA_DRISHTI_UNCLAMPED_SPECIAL' ? unclampedRes : clampedRes;
      const activeWeight: 1 | 0.25 =
        conventionId === 'BHAVABALA_DRISHTI_ALL_QUARTER' ? 0.25 : jupMerWeight;
      const weightedContrib = polaritySign * activeChosen.rawDrishtiVirupas * activeWeight;

      pairwiseContributions.push({
        aspectingPlanet: aspecting,
        aspectingLonDeg: aspLon,
        targetHouse: h,
        bhavaMadhyaDeg: madhyaDeg,
        directedArcDeg: activeChosen.directedArcDeg,
        baseDrishtiVirupas: activeChosen.baseDrishtiVirupas,
        specialAdditionVirupas: activeChosen.specialAdditionVirupas,
        rawDrishtiVirupas: activeChosen.rawDrishtiVirupas,
        polaritySign,
        weightingMultiplier: activeWeight,
        weightedContributionVirupas: weightedContrib,
      });
    }

    const activeTotal =
      conventionId === 'BHAVABALA_DRISHTI_BPHS'
        ? sumBphsJupMerFull
        : conventionId === 'BHAVABALA_DRISHTI_UNCLAMPED_SPECIAL'
        ? sumUnclampedJupMerFull
        : sumAllQuarter;

    variantComparisons[h] = {
      bphsJupMerFullVirupas: sumBphsJupMerFull,
      unclampedJupMerFullVirupas: sumUnclampedJupMerFull,
      allQuarterVirupas: sumAllQuarter,
    };

    // Deduplicate overlapping evidence references across the 7 aspecting planets
    const sourceEvidenceRefs = Array.from(
      new Set([
        ...contract.sourceEvidenceRefs,
        ...CLASSICAL_STRENGTH_PLANETS.map((p) => `vedic_lahiri:${p}:longitude`),
        'lunarSolarPhase:paksha',
      ])
    );

    const variantDelta = Math.abs(sumBphsJupMerFull - sumUnclampedJupMerFull);
    const notes: string[] = [];
    if (variantDelta > 0.001) {
      notes.push(
        `${houseEntityId} Bhava Drishti clamp delta=${variantDelta.toFixed(4)}V (BPHS=${sumBphsJupMerFull.toFixed(2)}V vs Unclamped=${sumUnclampedJupMerFull.toFixed(2)}V).`
      );
    }

    byHouse[h] = createStrengthCalculationRecord<number | null>({
      calculationId: `bhavabala:drishti:${houseEntityId}:${houseSystem}:${conventionId}`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'house',
      entityId: houseEntityId,
      label: `House ${h}`,
      calculationFamily: 'bhavabala',
      componentId: 'bhava_drishti_bala',
      conventionId,
      applicabilityStatus: 'COMPLETE',
      resolvedInputRefs: [
        `house_geometry:${houseSystem}:${houseEntityId}:${contract.conventionId}`,
        ...CLASSICAL_STRENGTH_PLANETS.map((p) => `planets.${p}.siderealLonDeg`),
        'lunarSolarPhase.paksha',
      ],
      missingInputs: [],
      sourceEvidenceRefs,
      mathematicalModelRef: 'bphs_bhava_drishti_continuous',
      ruleRefs: ['K02_HOUSE_DRISHTI_BALA'],
      intermediateValues: {
        houseNumber: h,
        houseSystem,
        bhavaMadhyaDeg: madhyaDeg,
        naturalPolarityByPlanet,
        pairwiseContributions,
        negativeNetPreservedWithoutClamping: activeTotal < 0,
        variantComparisons: variantComparisons[h],
      },
      rawResult: activeTotal,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: 'verified_internal',
      sensitivity: {
        birthTimeSensitive: true,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: true,
        uncertaintySources: ['methodological_variation'],
        notes,
      },
      limitations: [...contract.limitations, ...notes],
      dependencyRefs: [`house_geometry:${houseSystem}:${houseEntityId}:${contract.conventionId}`],
    });
  }

  return {
    conventionId,
    naturalPolarityByPlanet,
    byHouse,
    variantComparisons,
  };
}
