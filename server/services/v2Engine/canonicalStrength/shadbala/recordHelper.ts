/**
 * Canonical Strength Calculation Engine — Shared Record Builders & Exclusion Guards
 *
 * Pure TypeScript / Web-standard helpers (zero Node built-ins; Cloudflare Workers safe).
 */

import { getStrengthConvention } from '../conventionRegistry';
import {
  CLASSICAL_STRENGTH_PLANETS,
  type ClassicalStrengthPlanet,
  type StrengthApplicabilityStatus,
  type StrengthCalculationFamily,
  type StrengthCalculationRecord,
  type StrengthComputationalVerificationStatus,
  type StrengthMethodologicalVerificationStatus,
  type StrengthSensitivityMetadata,
} from '../types';

export const SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES = [
  'Rahu',
  'Ketu',
  'Ascendant',
] as const;

export type ShadbalaExcludedEntity = (typeof SHADBALA_EXCLUDED_NON_CLASSICAL_ENTITIES)[number];

const METHODOLOGICAL_SEVERITY_RANK: Readonly<Record<StrengthMethodologicalVerificationStatus, number>> = {
  mathematical_invariant: 0,
  classical_standard: 1,
  alternative_classical_convention: 2,
  provider_convention: 3,
  provisional_unverified_passage: 4,
  contested_unresolved: 5,
};

export function isMethodologicallyEligibleForCanonicalPrimary(
  status: StrengthMethodologicalVerificationStatus | null | undefined
): boolean {
  return status === 'classical_standard' || status === 'mathematical_invariant';
}

export function aggregateMethodologicalVerification(
  baseStatus: StrengthMethodologicalVerificationStatus,
  dependencyStatuses: Array<StrengthMethodologicalVerificationStatus | null | undefined>
): StrengthMethodologicalVerificationStatus {
  let worst: StrengthMethodologicalVerificationStatus = baseStatus;
  let worstRank = METHODOLOGICAL_SEVERITY_RANK[baseStatus] ?? 1;
  for (const dep of dependencyStatuses) {
    if (!dep) continue;
    const rank = METHODOLOGICAL_SEVERITY_RANK[dep] ?? 1;
    if (rank > worstRank) {
      worst = dep;
      worstRank = rank;
    }
  }
  return worst;
}

export function isClassicalStrengthPlanet(name: string): name is ClassicalStrengthPlanet {
  return (CLASSICAL_STRENGTH_PLANETS as readonly string[]).includes(name);
}

export function createStrengthCalculationRecord<TResult>(params: {
  calculationId: string;
  chartVersion: string;
  entityType: 'planet' | 'house' | 'chart';
  entityId: string;
  label?: string;
  calculationFamily: StrengthCalculationFamily;
  componentId: string;
  conventionId: string;
  applicabilityStatus: StrengthApplicabilityStatus;
  resolvedInputRefs: string[];
  missingInputs: string[];
  sourceEvidenceRefs?: string[];
  mathematicalModelRef: string;
  ruleRefs?: string[];
  intermediateValues: Record<string, unknown>;
  rawResult: TResult;
  resultUnit: string;
  displayPrecision?: number;
  computationalVerification: StrengthComputationalVerificationStatus;
  methodologicalVerificationOverride?: StrengthMethodologicalVerificationStatus;
  sensitivity: StrengthSensitivityMetadata;
  limitations?: string[];
  dependencyRefs?: string[];
  additionalAlternativeConventions?: string[];
}): StrengthCalculationRecord<TResult> {
  const convention = getStrengthConvention(params.conventionId);
  const altConvs = Array.from(
    new Set([
      ...convention.alternativeConventions,
      ...(params.additionalAlternativeConventions ?? []),
    ])
  );

  return {
    calculationId: params.calculationId,
    chartVersion: params.chartVersion,
    subjectRef: {
      entityType: params.entityType,
      entityId: params.entityId,
      label: params.label ?? params.entityId,
    },
    calculationFamily: params.calculationFamily,
    componentId: params.componentId,
    conventionId: convention.conventionId,
    conventionVersion: convention.implementationVersion,
    applicabilityStatus: params.applicabilityStatus,
    methodologyClassification: convention.methodologyClassification,
    requiredInputs: [...convention.requiredInputs],
    resolvedInputRefs: [...params.resolvedInputRefs],
    missingInputs: [...params.missingInputs],
    sourceEvidenceRefs: [...(params.sourceEvidenceRefs ?? [])],
    mathematicalModelRef: params.mathematicalModelRef,
    ruleRefs: [...(params.ruleRefs ?? ['K02_CAPACITY_SHADBALA_CLASSICAL_7'])],
    intermediateValues: params.intermediateValues,
    rawResult: params.rawResult,
    resultUnit: params.resultUnit,
    displayPrecision: params.displayPrecision ?? 2,
    computationalVerification: params.computationalVerification,
    methodologicalVerification:
      params.methodologicalVerificationOverride ?? convention.verificationStatus,
    empiricalStatus: 'not_validated',
    sensitivity: params.sensitivity,
    limitations: [...(params.limitations ?? [])],
    dependencyRefs: [...(params.dependencyRefs ?? [])],
    alternativeConventionRefs: altConvs,
  };
}

export function buildNonApplicableShadbalaRecord(params: {
  chartVersion: string;
  entityId: ShadbalaExcludedEntity;
  calculationFamily: StrengthCalculationFamily;
  componentId: string;
  conventionId: string;
  mathematicalModelRef: string;
  resultUnit?: string;
}): StrengthCalculationRecord<null> {
  const ruleRef =
    params.entityId === 'Ascendant'
      ? 'K02_ASCENDANT_CONDITION_PROFILE'
      : 'K02_NODAL_CONDITION_PROFILE';
  const limitation =
    params.entityId === 'Ascendant'
      ? 'Ascendant (Lagna) is a non-planetary reference point; classical Shadbala is NOT_APPLICABLE (governed by K02_ASCENDANT_CONDITION_PROFILE).'
      : `${params.entityId} is a Chhaya Graha (lunar node); classical 7-planet Shadbala is strictly NOT_APPLICABLE (zero fabrication; governed by K02_NODAL_CONDITION_PROFILE).`;

  return createStrengthCalculationRecord<null>({
    calculationId: `${params.calculationFamily}:${params.componentId}:${params.entityId}:${params.conventionId}`,
    chartVersion: params.chartVersion,
    entityType: 'planet',
    entityId: params.entityId,
    label: params.entityId,
    calculationFamily: params.calculationFamily,
    componentId: params.componentId,
    conventionId: params.conventionId,
    applicabilityStatus: 'NOT_APPLICABLE',
    resolvedInputRefs: [],
    missingInputs: [],
    sourceEvidenceRefs: [`subject:${params.entityId}`],
    mathematicalModelRef: params.mathematicalModelRef,
    ruleRefs: [ruleRef],
    intermediateValues: {
      excludedEntity: params.entityId,
      exclusionReason: 'non_classical_7_planet_body',
      authoritativeK02Rule: ruleRef,
    },
    rawResult: null,
    resultUnit: params.resultUnit ?? 'virupas',
    displayPrecision: 2,
    computationalVerification: 'blocked',
    sensitivity: {
      birthTimeSensitive: false,
      sandhiOrBoundaryRisk: false,
      conventionSensitive: false,
      uncertaintySources: [],
      notes: [limitation],
    },
    limitations: [limitation],
    dependencyRefs: [],
  });
}

export function buildBlockedShadbalaRecord(params: {
  chartVersion: string;
  entityId: string;
  calculationFamily: StrengthCalculationFamily;
  componentId: string;
  conventionId: string;
  mathematicalModelRef: string;
  resolvedInputRefs: string[];
  missingInputs: string[];
  reason: string;
  resultUnit?: string;
  ruleRefs?: string[];
  dependencyRefs?: string[];
  intermediateValues?: Record<string, unknown>;
  birthTimeSensitive?: boolean;
  conventionSensitive?: boolean;
}): StrengthCalculationRecord<null> {
  return createStrengthCalculationRecord<null>({
    calculationId: `${params.calculationFamily}:${params.componentId}:${params.entityId}:${params.conventionId}`,
    chartVersion: params.chartVersion,
    entityType: 'planet',
    entityId: params.entityId,
    label: params.entityId,
    calculationFamily: params.calculationFamily,
    componentId: params.componentId,
    conventionId: params.conventionId,
    applicabilityStatus: 'BLOCKED_MISSING_INPUT',
    resolvedInputRefs: params.resolvedInputRefs,
    missingInputs: params.missingInputs,
    sourceEvidenceRefs: [],
    mathematicalModelRef: params.mathematicalModelRef,
    ruleRefs: params.ruleRefs,
    intermediateValues: params.intermediateValues ?? {},
    rawResult: null,
    resultUnit: params.resultUnit ?? 'virupas',
    displayPrecision: 2,
    computationalVerification: 'blocked',
    sensitivity: {
      birthTimeSensitive: params.birthTimeSensitive ?? false,
      sandhiOrBoundaryRisk: false,
      conventionSensitive: params.conventionSensitive ?? false,
      uncertaintySources: ['input_uncertainty'],
      notes: [params.reason],
    },
    limitations: [params.reason],
    dependencyRefs: params.dependencyRefs,
  });
}
