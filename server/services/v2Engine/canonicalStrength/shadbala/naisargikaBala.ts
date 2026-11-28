/**
 * Canonical Strength Calculation Engine — Phase 2: 5. Naisargika Bala (Natural Strength)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Exact rational constants `60 * k / 7`:
 *   Sun = 60, Moon = 360/7, Venus = 300/7, Jupiter = 240/7,
 *   Mercury = 180/7, Mars = 120/7, Saturn = 60/7.
 * Immutable with respect to birth time, houses, coordinates, or dashas.
 */

import {
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthPlanet,
  type NormalizedStrengthInputBundle,
  type StrengthCalculationRecord,
} from '../types';
import {
  buildNonApplicableShadbalaRecord,
  createStrengthCalculationRecord,
  SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES,
} from './recordHelper';

export const NAISARGIKA_BALA_NUMERATORS: Readonly<Record<ClassicalStrengthPlanet, number>> = {
  Sun: 7,
  Moon: 6,
  Venus: 5,
  Jupiter: 4,
  Mercury: 3,
  Mars: 2,
  Saturn: 1,
};

export const NAISARGIKA_BALA_VIRUPAS: Readonly<Record<ClassicalStrengthPlanet, number>> = {
  Sun: (60 * 7) / 7,
  Moon: (60 * 6) / 7,
  Venus: (60 * 5) / 7,
  Jupiter: (60 * 4) / 7,
  Mercury: (60 * 3) / 7,
  Mars: (60 * 2) / 7,
  Saturn: (60 * 1) / 7,
};

export interface NaisargikaBalaFamilyResult {
  conventionId: 'NAISARGIKA_BPHS_FIXED_RATIOS';
  byPlanet: Record<ClassicalStrengthPlanet, StrengthCalculationRecord<number>>;
  excludedEntities: Record<
    (typeof SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES)[number],
    StrengthCalculationRecord<null>
  >;
}

export function computeNaisargikaBala(
  bundleOrFingerprint: NormalizedStrengthInputBundle | string = 'invariant'
): NaisargikaBalaFamilyResult {
  const chartVersion =
    typeof bundleOrFingerprint === 'string'
      ? bundleOrFingerprint
      : bundleOrFingerprint.chartFingerprint;

  const byPlanet = {} as Record<ClassicalStrengthPlanet, StrengthCalculationRecord<number>>;

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const numeratorK = NAISARGIKA_BALA_NUMERATORS[planet];
    const virupas = NAISARGIKA_BALA_VIRUPAS[planet];
    byPlanet[planet] = createStrengthCalculationRecord<number>({
      calculationId: `shadbala_naisargika:naisargika_bala:${planet}:NAISARGIKA_BPHS_FIXED_RATIOS`,
      chartVersion,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'shadbala_naisargika',
      componentId: 'naisargika_bala',
      conventionId: 'NAISARGIKA_BPHS_FIXED_RATIOS',
      applicabilityStatus: 'COMPLETE',
      resolvedInputRefs: [`subject:${planet}`],
      missingInputs: [],
      sourceEvidenceRefs: ['classical_constant:60_k_over_7'],
      mathematicalModelRef: 'naisargika_60_k_over_7',
      intermediateValues: {
        numeratorK,
        denominator: 7,
        exactRationalVirupas: `${60 * numeratorK}/7`,
      },
      rawResult: virupas,
      resultUnit: 'virupas',
      displayPrecision: 2,
      computationalVerification: 'verified_internal',
      sensitivity: {
        birthTimeSensitive: false,
        sandhiOrBoundaryRisk: false,
        conventionSensitive: false,
        uncertaintySources: [],
        notes: ['Immutable natural strength constant (chart-independent).'],
      },
    });
  }

  const excludedEntities = {} as NaisargikaBalaFamilyResult['excludedEntities'];
  for (const entity of SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES) {
    excludedEntities[entity] = buildNonApplicableShadbalaRecord({
      chartVersion,
      entityId: entity,
      calculationFamily: 'shadbala_naisargika',
      componentId: 'naisargika_bala',
      conventionId: 'NAISARGIKA_BPHS_FIXED_RATIOS',
      mathematicalModelRef: 'naisargika_60_k_over_7',
    });
  }

  return {
    conventionId: 'NAISARGIKA_BPHS_FIXED_RATIOS',
    byPlanet,
    excludedEntities,
  };
}
