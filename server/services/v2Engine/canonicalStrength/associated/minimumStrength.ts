/**
 * Canonical Strength Calculation Engine — Phase 3 (S06): Minimum Shadbala Strength Thresholds
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Evaluates canonical Shadbala totals against versioned classical requirement tables:
 *   - `MIN_STRENGTH_BPHS_6_5_SUN` (Canonical BPHS Ch. 27): Sun=6.5R (390V), Moon=6.0R (360V),
 *     Mars=5.0R (300V), Mercury=7.0R (420V), Jupiter=6.5R (390V), Venus=5.5R (330V), Saturn=5.0R (300V).
 *   - `MIN_STRENGTH_MODERN_5_0_SUN` (Alternative Issue #5): Same except Sun=5.0R (300V).
 *
 * Strictly exposes Virupas, Rupas, threshold difference, ratio, and `meetsThreshold` separately.
 * Never frames threshold ratio (e.g. 1.2 = 120% of minimum requirement) as Planetary Health (PHI)
 * or real-world probability.
 */

import { getStrengthConvention } from '../conventionRegistry';
import { assertFiniteNumber, rupaToVirupa, virupaToRupa } from '../mathematicalPrimitives';
import type { CanonicalShadbalaCompilationResult } from '../shadbala/shadbalaCompiler';
import {
  aggregateMethodologicalVerification,
  buildNonApplicableShadbalaRecord,
  createStrengthCalculationRecord,
  SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES,
} from '../shadbala/recordHelper';
import {
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthPlanet,
  type StrengthApplicabilityStatus,
  type StrengthCalculationRecord,
} from '../types';

export type MinimumStrengthConventionId =
  | 'MIN_STRENGTH_BPHS_6_5_SUN'
  | 'MIN_STRENGTH_MODERN_5_0_SUN';

export const BPHS_CLASSICAL_MIN_RUPAS: Readonly<Record<ClassicalStrengthPlanet, number>> =
  Object.freeze({
    Sun: 6.5,
    Moon: 6.0,
    Mars: 5.0,
    Mercury: 7.0,
    Jupiter: 6.5,
    Venus: 5.5,
    Saturn: 5.0,
  });

export const MODERN_SOFTWARE_MIN_RUPAS: Readonly<Record<ClassicalStrengthPlanet, number>> =
  Object.freeze({
    Sun: 5.0,
    Moon: 6.0,
    Mars: 5.0,
    Mercury: 7.0,
    Jupiter: 6.5,
    Venus: 5.5,
    Saturn: 5.0,
  });

export const MINIMUM_STRENGTH_SEMANTIC_DISCLAIMER =
  'Minimum Shadbala ratio measures total Shadbala relative to the classical minimum Rupa threshold (e.g. ratio 1.20 = 120% of minimum required Virupas); it is NOT a Planetary Health Index (PHI) and NOT a probability.' as const;

export interface MinimumStrengthEvaluation {
  planet: ClassicalStrengthPlanet;
  conventionId: MinimumStrengthConventionId;
  canonicalVirupas: number;
  canonicalRupas: number;
  requiredVirupas: number;
  requiredRupas: number;
  differenceVirupas: number;
  differenceRupas: number;
  ratio: number;
  meetsThreshold: boolean;
  bphs6_5Comparison: {
    requiredRupas: number;
    requiredVirupas: number;
    ratio: number;
    meetsThreshold: boolean;
  };
  modern5_0Comparison: {
    requiredRupas: number;
    requiredVirupas: number;
    ratio: number;
    meetsThreshold: boolean;
  };
  flipsPassFailBetween5_0And6_5: boolean;
  isPlanetaryHealthIndex: false;
  isProbabilityMetric: false;
  semanticDisclaimer: typeof MINIMUM_STRENGTH_SEMANTIC_DISCLAIMER;
}

export interface PlanetMinimumStrengthSummary {
  planet: ClassicalStrengthPlanet;
  applicabilityStatus: StrengthApplicabilityStatus;
  evaluation: MinimumStrengthEvaluation | null;
  record: StrengthCalculationRecord<MinimumStrengthEvaluation | null>;
}

export interface CanonicalMinimumStrengthResult {
  conventionId: MinimumStrengthConventionId;
  thresholdsTableRupas: Readonly<Record<ClassicalStrengthPlanet, number>>;
  byPlanet: Record<ClassicalStrengthPlanet, PlanetMinimumStrengthSummary>;
  excludedEntities: Record<
    (typeof SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES)[number],
    StrengthCalculationRecord<null>
  >;
}

export function getMinimumThresholdTable(
  conventionId: MinimumStrengthConventionId
): Readonly<Record<ClassicalStrengthPlanet, number>> {
  return conventionId === 'MIN_STRENGTH_MODERN_5_0_SUN'
    ? MODERN_SOFTWARE_MIN_RUPAS
    : BPHS_CLASSICAL_MIN_RUPAS;
}

export function evaluateSinglePlanetMinimumStrength(
  planet: ClassicalStrengthPlanet,
  canonicalVirupas: number,
  conventionId: MinimumStrengthConventionId = 'MIN_STRENGTH_BPHS_6_5_SUN'
): MinimumStrengthEvaluation {
  const virupas = assertFiniteNumber(canonicalVirupas, `${planet}.canonicalVirupas`);
  const rupas = virupaToRupa(virupas);

  const bphsReqRupas = BPHS_CLASSICAL_MIN_RUPAS[planet];
  const bphsReqVirupas = rupaToVirupa(bphsReqRupas);
  const bphsRatio = rupas / bphsReqRupas;
  const bphsMeets = rupas >= bphsReqRupas;

  const modReqRupas = MODERN_SOFTWARE_MIN_RUPAS[planet];
  const modReqVirupas = rupaToVirupa(modReqRupas);
  const modRatio = rupas / modReqRupas;
  const modMeets = rupas >= modReqRupas;

  const activeReqRupas =
    conventionId === 'MIN_STRENGTH_MODERN_5_0_SUN' ? modReqRupas : bphsReqRupas;
  const activeReqVirupas = rupaToVirupa(activeReqRupas);
  const activeRatio = rupas / activeReqRupas;
  const activeMeets = rupas >= activeReqRupas;

  return {
    planet,
    conventionId,
    canonicalVirupas: virupas,
    canonicalRupas: rupas,
    requiredVirupas: activeReqVirupas,
    requiredRupas: activeReqRupas,
    differenceVirupas: virupas - activeReqVirupas,
    differenceRupas: rupas - activeReqRupas,
    ratio: activeRatio,
    meetsThreshold: activeMeets,
    bphs6_5Comparison: {
      requiredRupas: bphsReqRupas,
      requiredVirupas: bphsReqVirupas,
      ratio: bphsRatio,
      meetsThreshold: bphsMeets,
    },
    modern5_0Comparison: {
      requiredRupas: modReqRupas,
      requiredVirupas: modReqVirupas,
      ratio: modRatio,
      meetsThreshold: modMeets,
    },
    flipsPassFailBetween5_0And6_5: bphsMeets !== modMeets,
    isPlanetaryHealthIndex: false,
    isProbabilityMetric: false,
    semanticDisclaimer: MINIMUM_STRENGTH_SEMANTIC_DISCLAIMER,
  };
}

export function evaluateCanonicalMinimumStrength(
  shadbala: CanonicalShadbalaCompilationResult,
  options: { conventionId?: MinimumStrengthConventionId } = {}
): CanonicalMinimumStrengthResult {
  const conventionId: MinimumStrengthConventionId =
    options.conventionId ?? 'MIN_STRENGTH_BPHS_6_5_SUN';
  const thresholdsTableRupas = getMinimumThresholdTable(conventionId);
  const byPlanet = {} as Record<ClassicalStrengthPlanet, PlanetMinimumStrengthSummary>;

  for (const planet of CLASSICAL_STRENGTH_PLANETS) {
    const summary = shadbala.byPlanet[planet];
    const totalRecord = summary.totalVirupasRecord;
    const isResolved =
      (summary.applicabilityStatus === 'COMPLETE' ||
        summary.applicabilityStatus === 'PROVISIONAL') &&
      summary.totalVirupas !== null &&
      Number.isFinite(summary.totalVirupas);

    const ownMsVer = getStrengthConvention(conventionId).verificationStatus;
    const inheritedMsMethodological = aggregateMethodologicalVerification(ownMsVer, [
      totalRecord.methodologicalVerification,
    ]);

    if (!isResolved) {
      const reason = `Minimum strength evaluation incomplete for ${planet}: upstream Shadbala is ${summary.applicabilityStatus} (missing [${summary.missingOrBlockedFamilies.join(', ')}]); partial subtotal is not compared against minimum Rupa requirement.`;
      const record = createStrengthCalculationRecord<MinimumStrengthEvaluation | null>({
        calculationId: `minimum_strength:threshold:${planet}:${conventionId}`,
        chartVersion: shadbala.chartFingerprint,
        entityType: 'planet',
        entityId: planet,
        calculationFamily: 'minimum_strength',
        componentId: 'minimum_strength_ratio',
        conventionId,
        applicabilityStatus: summary.applicabilityStatus,
        resolvedInputRefs: [],
        missingInputs: [...totalRecord.missingInputs],
        sourceEvidenceRefs: [...totalRecord.sourceEvidenceRefs],
        mathematicalModelRef: 'shadbala_minimum_rupa_ratio',
        ruleRefs: ['K02_CAPACITY_SHADBALA_CLASSICAL_7'],
        intermediateValues: {
          planet,
          upstreamStatus: summary.applicabilityStatus,
          inheritedMethodologicalVerification: inheritedMsMethodological,
          knownComponentSubtotalVirupas: summary.knownComponentSubtotalVirupas,
          requiredRupas: thresholdsTableRupas[planet],
          requiredVirupas: rupaToVirupa(thresholdsTableRupas[planet]),
          isPlanetaryHealthIndex: false,
          isProbabilityMetric: false,
        },
        rawResult: null,
        resultUnit: 'ratio_and_boolean',
        displayPrecision: 2,
        computationalVerification: 'blocked',
        methodologicalVerificationOverride: inheritedMsMethodological,
        sensitivity: {
          ...totalRecord.sensitivity,
          notes: [reason, ...totalRecord.sensitivity.notes],
        },
        limitations: [reason, ...summary.totalVirupasRecord.limitations],
        dependencyRefs: [totalRecord.calculationId],
      });

      byPlanet[planet] = {
        planet,
        applicabilityStatus: summary.applicabilityStatus,
        evaluation: null,
        record,
      };
      continue;
    }

    const evaluation = evaluateSinglePlanetMinimumStrength(
      planet,
      summary.totalVirupas as number,
      conventionId
    );

    const limitations = Array.from(
      new Set([
        ...totalRecord.limitations,
        ...(evaluation.flipsPassFailBetween5_0And6_5
          ? [
              `Issue #5 Pass/Fail reversal for ${planet} (${evaluation.canonicalRupas.toFixed(2)}R): meets Modern 5.0R threshold (${evaluation.modern5_0Comparison.meetsThreshold}) but fails BPHS 6.5R threshold (${evaluation.bphs6_5Comparison.meetsThreshold}).`,
            ]
          : []),
      ])
    );

    const effectiveMsMethodological =
      evaluation.flipsPassFailBetween5_0And6_5
        ? aggregateMethodologicalVerification('contested_unresolved', [inheritedMsMethodological])
        : inheritedMsMethodological;

    const record = createStrengthCalculationRecord<MinimumStrengthEvaluation | null>({
      calculationId: `minimum_strength:threshold:${planet}:${conventionId}`,
      chartVersion: shadbala.chartFingerprint,
      entityType: 'planet',
      entityId: planet,
      calculationFamily: 'minimum_strength',
      componentId: 'minimum_strength_ratio',
      conventionId,
      applicabilityStatus: summary.applicabilityStatus,
      resolvedInputRefs: [totalRecord.calculationId],
      missingInputs: [],
      sourceEvidenceRefs: [...totalRecord.sourceEvidenceRefs],
      mathematicalModelRef: 'shadbala_minimum_rupa_ratio',
      ruleRefs: ['K02_CAPACITY_SHADBALA_CLASSICAL_7'],
      intermediateValues: {
        ...evaluation,
        inheritedMethodologicalVerification: effectiveMsMethodological,
      },
      rawResult: evaluation,
      resultUnit: 'ratio_and_boolean',
      displayPrecision: 2,
      computationalVerification:
        summary.applicabilityStatus === 'COMPLETE' ? 'verified_internal' : 'provisional',
      methodologicalVerificationOverride: effectiveMsMethodological,
      sensitivity: {
        ...totalRecord.sensitivity,
        conventionSensitive: true,
        notes: limitations,
      },
      limitations,
      dependencyRefs: [totalRecord.calculationId],
    });

    byPlanet[planet] = {
      planet,
      applicabilityStatus: summary.applicabilityStatus,
      evaluation,
      record,
    };
  }

  const excludedEntities = {} as CanonicalMinimumStrengthResult['excludedEntities'];
  for (const entity of SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES) {
    excludedEntities[entity] = buildNonApplicableShadbalaRecord({
      chartVersion: shadbala.chartFingerprint,
      entityId: entity,
      calculationFamily: 'minimum_strength',
      componentId: 'minimum_strength_ratio',
      conventionId,
      mathematicalModelRef: 'shadbala_minimum_rupa_ratio',
      resultUnit: 'ratio_and_boolean',
    });
  }

  return {
    conventionId,
    thresholdsTableRupas,
    byPlanet,
    excludedEntities,
  };
}
