/**
 * Canonical Strength Calculation Engine — Phase 3 (S05): Bhava Dig Bala (House Directional Strength)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Classical BPHS / B.V. Raman Bhava Dig Bala (0–60 Virupas) mapped by house number (1..12)
 * and Bhava Madhya sign nature:
 *   - Nara (Human, East peak H1 / powerless H7): Gemini, Virgo, Libra, Sagittarius [0°,15°), Aquarius
 *   - Jalacara (Watery, North peak H4 / powerless H10): Cancer, Capricorn [15°,30°), Pisces
 *   - Chatushpada (Quadruped, South peak H10 / powerless H4): Aries, Taurus, Leo, Sagittarius [15°,30°), Capricorn [0°,15°)
 *   - Keeta (Insect, West peak H7 / powerless H1): Scorpio
 */

import { SIGNS } from '../../../jyotishMath';
import { normalizeAngle360 } from '../mathematicalPrimitives';
import { createStrengthCalculationRecord } from '../shadbala/recordHelper';
import {
  CLASSICAL_STRENGTH_HOUSES,
  type ClassicalStrengthHouse,
  type NormalizedStrengthInputBundle,
  type StrengthCalculationRecord,
} from '../types';
import type { HouseGeometryContract } from './houseReferenceResolver';

export type BhavaDigSignClass = 'nara' | 'jalacara' | 'chatushpada' | 'keeta';

export interface BhavaDigClassification {
  signIndex: number;
  sign: string;
  degreeInSignDeg: number;
  signClass: BhavaDigSignClass;
  direction: 'east' | 'north' | 'south' | 'west';
  peakHouse: 1 | 4 | 7 | 10;
  powerlessHouse: 1 | 4 | 7 | 10;
  nearSignBoundary: boolean;
  nearHalfSignSplit: boolean;
}

export interface BhavaDigBalaResult {
  conventionId: 'BHAVABALA_DIG_BPHS_SIGN_NATURE';
  byHouse: Record<ClassicalStrengthHouse, StrengthCalculationRecord<number | null>>;
}

export function classifySignNatureForBhavaDigBala(
  bhavaMadhyaDeg: number
): BhavaDigClassification {
  const norm = normalizeAngle360(bhavaMadhyaDeg);
  const signIndex = Math.floor(norm / 30) % 12;
  const degreeInSignDeg = norm % 30;
  const sign = SIGNS[signIndex];

  const nearSignBoundary = degreeInSignDeg < 2 || degreeInSignDeg > 28;
  const nearHalfSignSplit =
    (signIndex === 8 || signIndex === 9) && Math.abs(degreeInSignDeg - 15) <= 2;

  let signClass: BhavaDigSignClass;
  if (signIndex === 7) {
    signClass = 'keeta';
  } else if (signIndex === 2 || signIndex === 5 || signIndex === 6 || signIndex === 10) {
    signClass = 'nara';
  } else if (signIndex === 3 || signIndex === 11) {
    signClass = 'jalacara';
  } else if (signIndex === 0 || signIndex === 1 || signIndex === 4) {
    signClass = 'chatushpada';
  } else if (signIndex === 8) {
    // Sagittarius: 1st half (0..15°) is Nara (human bowman), 2nd half (15..30°) is Chatushpada (horse)
    signClass = degreeInSignDeg < 15 ? 'nara' : 'chatushpada';
  } else {
    // Capricorn (9): 1st half (0..15°) is Chatushpada (deer/antelope), 2nd half (15..30°) is Jalacara (makara/watery)
    signClass = degreeInSignDeg < 15 ? 'chatushpada' : 'jalacara';
  }

  const peakMap: Record<
    BhavaDigSignClass,
    { direction: 'east' | 'north' | 'south' | 'west'; peakHouse: 1 | 4 | 7 | 10; powerlessHouse: 1 | 4 | 7 | 10 }
  > = {
    nara: { direction: 'east', peakHouse: 1, powerlessHouse: 7 },
    jalacara: { direction: 'north', peakHouse: 4, powerlessHouse: 10 },
    chatushpada: { direction: 'south', peakHouse: 10, powerlessHouse: 4 },
    keeta: { direction: 'west', peakHouse: 7, powerlessHouse: 1 },
  };

  return {
    signIndex,
    sign,
    degreeInSignDeg,
    signClass,
    ...peakMap[signClass],
    nearSignBoundary,
    nearHalfSignSplit,
  };
}

export function computeSingleHouseBhavaDigBala(
  houseNumber: ClassicalStrengthHouse,
  bhavaMadhyaDeg: number
): {
  virupas: number;
  stepsFromPowerless: number;
  classification: BhavaDigClassification;
} {
  const classification = classifySignNatureForBhavaDigBala(bhavaMadhyaDeg);
  const rawDiff = Math.abs(houseNumber - classification.powerlessHouse);
  const stepsFromPowerless = Math.min(rawDiff, 12 - rawDiff);
  return {
    virupas: stepsFromPowerless * 10,
    stepsFromPowerless,
    classification,
  };
}

export function computeBhavaDigBala(params: {
  bundle: NormalizedStrengthInputBundle;
  houseContracts: Record<ClassicalStrengthHouse, HouseGeometryContract>;
}): BhavaDigBalaResult {
  const { bundle, houseContracts } = params;
  const conventionId = 'BHAVABALA_DIG_BPHS_SIGN_NATURE' as const;
  const byHouse = {} as Record<ClassicalStrengthHouse, StrengthCalculationRecord<number | null>>;

  for (const h of CLASSICAL_STRENGTH_HOUSES) {
    const contract = houseContracts[h];
    const houseEntityId = `H${h}`;
    const houseSystem = contract.houseSystem;

    if (contract.applicabilityStatus !== 'COMPLETE' || contract.bhavaMadhya === null) {
      const reason = `Bhava Dig Bala blocked for ${houseEntityId} (${houseSystem}): missing bhavaMadhya.`;
      byHouse[h] = createStrengthCalculationRecord<number | null>({
        calculationId: `bhavabala:dig:${houseEntityId}:${houseSystem}:${conventionId}`,
        chartVersion: bundle.chartFingerprint,
        entityType: 'house',
        entityId: houseEntityId,
        label: `House ${h}`,
        calculationFamily: 'bhavabala',
        componentId: 'bhava_dig_bala',
        conventionId,
        applicabilityStatus: 'BLOCKED_MISSING_INPUT',
        resolvedInputRefs: [],
        missingInputs:
          contract.missingInputs.length > 0
            ? [...contract.missingInputs]
            : [`houseGeometry.${houseEntityId}.bhavaMadhya`],
        sourceEvidenceRefs: [...contract.sourceEvidenceRefs],
        mathematicalModelRef: 'bhava_dig_sign_nature_distance',
        ruleRefs: ['K02_HOUSE_DIRECTIONAL_BHAVA_DIG'],
        intermediateValues: {
          houseNumber: h,
          houseSystem,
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

    const dig = computeSingleHouseBhavaDigBala(h, contract.bhavaMadhya);
    const hasBoundaryRisk =
      dig.classification.nearSignBoundary || dig.classification.nearHalfSignSplit;
    const notes: string[] = [];
    if (dig.classification.nearSignBoundary) {
      notes.push(
        `${houseEntityId} Madhya (${dig.classification.degreeInSignDeg.toFixed(2)}° ${dig.classification.sign}) is within 2° of a Rashi boundary.`
      );
    }
    if (dig.classification.nearHalfSignSplit) {
      notes.push(
        `${houseEntityId} Madhya (${dig.classification.degreeInSignDeg.toFixed(2)}° ${dig.classification.sign}) is within 2° of the 15° sign-nature half-split.`
      );
    }

    byHouse[h] = createStrengthCalculationRecord<number | null>({
      calculationId: `bhavabala:dig:${houseEntityId}:${houseSystem}:${conventionId}`,
      chartVersion: bundle.chartFingerprint,
      entityType: 'house',
      entityId: houseEntityId,
      label: `House ${h}`,
      calculationFamily: 'bhavabala',
      componentId: 'bhava_dig_bala',
      conventionId,
      applicabilityStatus: 'COMPLETE',
      resolvedInputRefs: [`house_geometry:${houseSystem}:${houseEntityId}:${contract.conventionId}`],
      missingInputs: [],
      sourceEvidenceRefs: Array.from(new Set(contract.sourceEvidenceRefs)),
      mathematicalModelRef: 'bhava_dig_sign_nature_distance',
      ruleRefs: ['K02_HOUSE_DIRECTIONAL_BHAVA_DIG'],
      intermediateValues: {
        houseNumber: h,
        houseSystem,
        bhavaMadhyaDeg: contract.bhavaMadhya,
        signIndex: dig.classification.signIndex,
        sign: dig.classification.sign,
        degreeInSignDeg: dig.classification.degreeInSignDeg,
        signClass: dig.classification.signClass,
        direction: dig.classification.direction,
        peakHouse: dig.classification.peakHouse,
        powerlessHouse: dig.classification.powerlessHouse,
        stepsFromPowerless: dig.stepsFromPowerless,
      },
      rawResult: dig.virupas,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: 'verified_internal',
      sensitivity: {
        birthTimeSensitive: true,
        sandhiOrBoundaryRisk: hasBoundaryRisk,
        conventionSensitive: true,
        uncertaintySources: hasBoundaryRisk
          ? ['boundary_sensitivity', 'methodological_variation']
          : ['methodological_variation'],
        notes,
      },
      limitations: [...contract.limitations, ...notes],
      dependencyRefs: [`house_geometry:${houseSystem}:${houseEntityId}:${contract.conventionId}`],
    });
  }

  return {
    conventionId,
    byHouse,
  };
}
