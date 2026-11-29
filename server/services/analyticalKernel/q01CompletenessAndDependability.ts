/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q01 Completeness Profiler &
 * 7-Dimension Evidence Dependability Engine
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 */

import { evaluateSelectiveUncertainty } from './uncertaintyBridge';
import { buildQ01DeterministicRecordId } from './q01Registry';
import {
  Q01_MEASUREMENT_STATES,
  type Q01CompletenessProfile,
  type Q01DependabilityProfile,
  type Q01DimensionType,
  type Q01IndependenceAuditRecord,
  type Q01MeasurementState,
  type Q01SensitivityScenarioRecord,
  type Q01TransitionAuditRecord,
} from './q01Types';
import type { AnalyticalEvidenceRepository, PropagatedTrustLevel } from './types';

function cleanZero(val: number): number {
  return Object.is(val, -0) ? 0 : val;
}

function round6(val: number): number {
  return cleanZero(Math.round(val * 1_000_000) / 1_000_000);
}

function worstTrust(a: PropagatedTrustLevel, b: PropagatedTrustLevel): PropagatedTrustLevel {
  if (a === 'blocked' || b === 'blocked') return 'blocked';
  if (a === 'provisional' || b === 'provisional') return 'provisional';
  return 'usable';
}

// ============================================================================
// 1. 8-State Measurement Completeness Profiler
// ============================================================================

export interface CompletenessInputItem {
  id: string;
  measurementState: Q01MeasurementState;
  mandatory: boolean;
  optionalRedistributable: boolean;
  explicitWeight?: number;
}

export interface EvaluateQ01CompletenessParams {
  indexId: string;
  entityId: string;
  items: readonly CompletenessInputItem[];
  redistributionPolicy?: 'none' | 'proportional_optional_only';
  strictNonProvisional?: boolean;
}

export function evaluateQ01Completeness(
  params: EvaluateQ01CompletenessParams
): Q01CompletenessProfile {
  const {
    indexId,
    entityId,
    items,
    redistributionPolicy = 'none',
    strictNonProvisional = false,
  } = params;

  const countsByState = Object.fromEntries(
    Q01_MEASUREMENT_STATES.map((s) => [s, 0])
  ) as Record<Q01MeasurementState, number>;

  for (const item of items) {
    countsByState[item.measurementState] =
      (countsByState[item.measurementState] ?? 0) + 1;
  }

  const declaredTotalCount = items.length;
  const eligibleDenominator = Math.max(
    0,
    declaredTotalCount - countsByState.not_applicable
  );

  const measuredRatio =
    eligibleDenominator > 0
      ? round6(countsByState.measured / eligibleDenominator)
      : 0;
  const usableOrProvisionalRatio =
    eligibleDenominator > 0
      ? round6(
          (countsByState.measured + countsByState.provisional) /
            eligibleDenominator
        )
      : 0;
  const missingOrIndeterminateRatio =
    eligibleDenominator > 0
      ? round6(
          (countsByState.missing + countsByState.indeterminate) /
            eligibleDenominator
        )
      : 0;
  const excludedRatio =
    eligibleDenominator > 0
      ? round6(countsByState.excluded / eligibleDenominator)
      : 0;

  const isUsableState = (state: Q01MeasurementState): boolean =>
    state === 'measured' || (!strictNonProvisional && state === 'provisional');

  const missingMandatoryDimensionIds = items
    .filter((i) => i.mandatory && !isUsableState(i.measurementState))
    .map((i) => i.id);

  const mandatoryPrerequisitesSatisfied =
    missingMandatoryDimensionIds.length === 0;

  const redistributedOptionalDimensionIds: string[] = [];
  let compositeRollupBlocked = !mandatoryPrerequisitesSatisfied;
  let blockReason: string | null = !mandatoryPrerequisitesSatisfied
    ? `Mandatory prerequisite(s) unsatisfied: [${missingMandatoryDimensionIds.join(', ')}].`
    : null;

  if (declaredTotalCount > 0 && eligibleDenominator === 0) {
    compositeRollupBlocked = true;
    blockReason =
      blockReason ?? 'All declared dimensions/indicators are not_applicable.';
  }

  // Track before/after weights strictly when optional-only proportional redistribution applies
  const weightedItems = items.filter(
    (i) => typeof i.explicitWeight === 'number' && Number.isFinite(i.explicitWeight) && i.explicitWeight >= 0
  );
  const beforeWeights: Record<string, number> = {};
  const afterWeights: Record<string, number> = {};
  let redistributedSum = 0;
  let redistributionApplied = false;

  if (weightedItems.length > 0) {
    const rawSum = weightedItems.reduce((acc, i) => acc + (i.explicitWeight ?? 0), 0);
    for (const i of weightedItems) {
      beforeWeights[i.id] =
        rawSum > 0 ? round6((i.explicitWeight ?? 0) / rawSum) : 0;
    }

    const nonUsableNonNa = items.filter(
      (i) =>
        i.measurementState !== 'not_applicable' &&
        !isUsableState(i.measurementState)
    );
    const nonRedistributableMissing = nonUsableNonNa.filter(
      (i) => i.mandatory || !i.optionalRedistributable
    );

    if (
      mandatoryPrerequisitesSatisfied &&
      redistributionPolicy === 'proportional_optional_only' &&
      nonRedistributableMissing.length === 0
    ) {
      const missingOpt = nonUsableNonNa.filter(
        (i) => !i.mandatory && i.optionalRedistributable
      );
      const usableWeighted = weightedItems.filter((i) =>
        isUsableState(i.measurementState)
      );
      const usableWeightSum = usableWeighted.reduce(
        (acc, i) => acc + (i.explicitWeight ?? 0),
        0
      );

      if (missingOpt.length > 0 && usableWeighted.length > 0 && usableWeightSum > 0) {
        redistributionApplied = true;
        for (const m of missingOpt) {
          redistributedOptionalDimensionIds.push(m.id);
        }
        for (const i of weightedItems) {
          if (isUsableState(i.measurementState)) {
            afterWeights[i.id] = round6((i.explicitWeight ?? 0) / usableWeightSum);
          } else {
            afterWeights[i.id] = 0;
          }
        }
        // Adjust largest usable key for any tiny rounding delta so sum === 1.000000
        const currentSum = usableWeighted.reduce(
          (acc, i) => acc + (afterWeights[i.id] ?? 0),
          0
        );
        if (Math.abs(currentSum - 1) > 0 && currentSum > 0) {
          const largest = [...usableWeighted].sort(
            (a, b) =>
              (afterWeights[b.id] ?? 0) - (afterWeights[a.id] ?? 0) ||
              a.id.localeCompare(b.id)
          )[0];
          afterWeights[largest.id] = round6(
            (afterWeights[largest.id] ?? 0) + (1 - currentSum)
          );
        }
        redistributedSum = round6(
          Object.values(afterWeights).reduce((acc, v) => acc + v, 0)
        );
      } else {
        for (const i of weightedItems) afterWeights[i.id] = beforeWeights[i.id];
        redistributedSum = round6(
          Object.values(afterWeights).reduce((acc, v) => acc + v, 0)
        );
      }
    } else {
      if (
        mandatoryPrerequisitesSatisfied &&
        nonRedistributableMissing.length > 0
      ) {
        compositeRollupBlocked = true;
        blockReason = `Non-redistributable incomplete item(s) [${nonRedistributableMissing.map((i) => i.id).join(', ')}] block scalar rollup under policy="${redistributionPolicy}".`;
      } else if (
        mandatoryPrerequisitesSatisfied &&
        redistributionPolicy === 'none' &&
        nonUsableNonNa.length > 0
      ) {
        compositeRollupBlocked = true;
        blockReason = `Incomplete optional item(s) [${nonUsableNonNa.map((i) => i.id).join(', ')}] present with redistributionPolicy="none".`;
      }
      for (const i of weightedItems) afterWeights[i.id] = beforeWeights[i.id];
      redistributedSum = round6(
        Object.values(afterWeights).reduce((acc, v) => acc + v, 0)
      );
    }
  }

  let status: Q01CompletenessProfile['status'] = 'complete';
  if (declaredTotalCount > 0 && eligibleDenominator === 0) {
    status = 'empty_all_not_applicable';
  } else if (!mandatoryPrerequisitesSatisfied) {
    status = 'incomplete_mandatory_blocked';
  } else if (redistributionApplied || redistributedOptionalDimensionIds.length > 0) {
    status = 'incomplete_optional_redistributed';
  } else if (compositeRollupBlocked) {
    status = 'incomplete_mandatory_blocked';
  }

  return {
    completenessId: buildQ01DeterministicRecordId('qcmp', [
      indexId,
      entityId,
      declaredTotalCount,
      redistributionPolicy,
    ]),
    indexId,
    entityId,
    declaredTotalCount,
    eligibleDenominator,
    countsByState,
    measuredRatio,
    usableOrProvisionalRatio,
    missingOrIndeterminateRatio,
    excludedRatio,
    mandatoryPrerequisitesSatisfied,
    missingMandatoryDimensionIds,
    redistributedOptionalDimensionIds,
    compositeRollupBlocked,
    scalarAllowed: !compositeRollupBlocked && eligibleDenominator > 0,
    status,
    weightRedistribution:
      weightedItems.length > 0
        ? {
            policy: redistributionPolicy,
            applied: redistributionApplied,
            beforeWeights,
            afterWeights,
            redistributedSum,
          }
        : null,
    blockReason,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 2. 7-Dimension Evidence Dependability & Uncertainty Propagation Engine
// ============================================================================

export interface DependabilityChannelInput {
  id: string;
  role: Q01DimensionType;
  dependabilityScore: number; // [0, 1]
  trustCeiling: PropagatedTrustLevel;
  usable: boolean;
}

export interface EvaluateQ01DependabilityParams {
  indexId: string;
  entityId: string;
  k01Repo: AnalyticalEvidenceRepository;
  evidenceIds: readonly string[];
  completeness: Q01CompletenessProfile;
  channels?: readonly DependabilityChannelInput[];
  independenceAudit?: Q01IndependenceAuditRecord | null;
  sensitivityScenarios?: readonly Q01SensitivityScenarioRecord[];
  transitionAudits?: readonly Q01TransitionAuditRecord[];
  contextualRelevanceConfidence?: number;
}

export function evaluateQ01Dependability(
  params: EvaluateQ01DependabilityParams
): Q01DependabilityProfile {
  const {
    indexId,
    entityId,
    k01Repo,
    evidenceIds,
    completeness,
    channels = [],
    independenceAudit = null,
    sensitivityScenarios = [],
    transitionAudits = [],
    contextualRelevanceConfidence = 0.85,
  } = params;

  const uniqueEvIds = Array.from(new Set(evidenceIds));
  const uncertainty = evaluateSelectiveUncertainty(uniqueEvIds, k01Repo);

  const evMap = new Map(
    [...k01Repo.natalEvidence, ...k01Repo.temporalEvidence].map((e) => [
      e.evidenceId,
      e,
    ])
  );
  const evObjects = uniqueEvIds
    .map((id) => evMap.get(id))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  const issueRegisterTaints: string[] = [];
  let hasMoonCheshtaIssue = false;
  let hasSunThresholdIssue = false;
  let hasBlockedComputational = false;

  for (const ev of evObjects) {
    if (
      ev.subject.id === 'Moon' &&
      (ev.verification.computational === 'provisional' ||
        ev.verification.computational === 'unverified')
    ) {
      hasMoonCheshtaIssue = true;
    }
    if (
      ev.subject.id === 'Sun' &&
      ev.verification.methodological === 'contested_or_uncalibrated'
    ) {
      hasSunThresholdIssue = true;
    }
    if (
      ev.verification.computational === 'incompatible' ||
      ev.verification.propagatedTrust === 'blocked'
    ) {
      hasBlockedComputational = true;
    }
  }

  if (hasMoonCheshtaIssue) {
    issueRegisterTaints.push('issue_register_#3_moon_cheshta_provisional');
  }
  if (hasSunThresholdIssue) {
    issueRegisterTaints.push('issue_register_#5_sun_5_0R_vs_6_5R_contested');
  }

  // Asymmetric channel dependability propagation
  const mandatoryOrComplementary = channels.filter(
    (c) => c.role === 'mandatory_prerequisite' || c.role === 'complementary'
  );
  const alternativeChannels = channels.filter(
    (c) => c.role === 'alternative_sufficient'
  );
  const usableAlternativeChannels = alternativeChannels.filter((c) => c.usable);

  const mandatoryPathMinValue =
    mandatoryOrComplementary.length > 0
      ? round6(
          Math.min(
            ...mandatoryOrComplementary.map((c) =>
              Math.max(0, Math.min(1, c.dependabilityScore))
            )
          )
        )
      : null;

  const alternativePathBestValue =
    usableAlternativeChannels.length > 0
      ? round6(
          Math.max(
            ...usableAlternativeChannels.map((c) =>
              Math.max(0, Math.min(1, c.dependabilityScore))
            )
          )
        )
      : alternativeChannels.length > 0
      ? 0
      : null;

  // Overall dependability trust ceiling propagation:
  // Mandatory/complementary propagate worst trust; alternative_sufficient uses best usable route
  let overallDependabilityCeiling: PropagatedTrustLevel = uncertainty.trustCeiling;
  for (const c of mandatoryOrComplementary) {
    overallDependabilityCeiling = worstTrust(
      overallDependabilityCeiling,
      c.trustCeiling
    );
  }
  if (alternativeChannels.length > 0) {
    if (usableAlternativeChannels.length > 0) {
      const hasUsableAlt = usableAlternativeChannels.some(
        (c) => c.trustCeiling === 'usable'
      );
      if (!hasUsableAlt) {
        overallDependabilityCeiling = worstTrust(
          overallDependabilityCeiling,
          'provisional'
        );
      }
    } else {
      overallDependabilityCeiling = 'blocked';
    }
  }
  if (completeness.compositeRollupBlocked && !completeness.mandatoryPrerequisitesSatisfied) {
    overallDependabilityCeiling = 'blocked';
  }

  // 7 Epistemic Axes
  const computationalCertainty = hasBlockedComputational
    ? 0
    : hasMoonCheshtaIssue || uncertainty.trustCeiling === 'provisional'
    ? 0.6
    : uniqueEvIds.length > 0
    ? 1.0
    : 0;

  const methodologicalConsensus = hasSunThresholdIssue
    ? 0.5
    : evObjects.some((e) => e.verification.methodological === 'contested_or_uncalibrated')
    ? 0.65
    : evObjects.some((e) => e.verification.methodological === 'incompatible_methodology')
    ? 0
    : 1.0;

  const completenessCoverage = completeness.usableOrProvisionalRatio;

  const evidenceIndependence = independenceAudit
    ? independenceAudit.candidateEvidenceIds.length > 0
      ? round6(
          1 -
            independenceAudit.doubleCountingBlockedCount /
              independenceAudit.candidateEvidenceIds.length
        )
      : 1.0
    : 1.0;

  const flaggedScenarios = sensitivityScenarios.filter(
    (s) => s.instabilityFlagged || s.passFailFlipped || s.rankChanged
  );
  const sensitivityStability =
    sensitivityScenarios.length > 0
      ? round6(
          Math.max(
            0,
            1 - flaggedScenarios.length / sensitivityScenarios.length
          )
        )
      : 1.0;

  const provisionalCount = completeness.countsByState.provisional;
  const denom = completeness.eligibleDenominator ?? completeness.declaredTotalCount;
  const provisionalExposure =
    denom > 0
      ? round6(Math.max(0, 1 - provisionalCount / denom))
      : uncertainty.trustCeiling === 'provisional'
      ? 0.5
      : 1.0;

  const empiricalValidationReadiness = 0; // Always 0 while empiricalStatus === 'not_validated'

  const doubleApplyPrevented = transitionAudits.reduce(
    (acc, t) => acc + t.doubleApplicationPreventedCount,
    0
  );
  const modificationCompleteness =
    completeness.mandatoryPrerequisitesSatisfied
      ? round6(Math.max(0.5, completenessCoverage - doubleApplyPrevented * 0))
      : round6(Math.min(0.4, completenessCoverage));

  const limitations: string[] = [...uncertainty.inheritedLimitations];
  if (completeness.blockReason) {
    limitations.push(completeness.blockReason);
  }
  if (flaggedScenarios.length > 0) {
    limitations.push(
      `Sensitivity instability/flips observed in [${flaggedScenarios.map((s) => s.scenarioCode).join(', ')}].`
    );
  }
  limitations.push('empiricalStatus="not_validated": empiricalValidationReadiness=0.');

  return {
    dependabilityId: buildQ01DeterministicRecordId('qdep', [
      indexId,
      entityId,
      uniqueEvIds.length,
    ]),
    indexId,
    entityId,
    axes: {
      computationalCertainty: round6(computationalCertainty),
      methodologicalConsensus: round6(methodologicalConsensus),
      completenessCoverage: round6(completenessCoverage),
      evidenceIndependence: round6(evidenceIndependence),
      sensitivityStability: round6(sensitivityStability),
      provisionalExposure: round6(provisionalExposure),
      empiricalValidationReadiness,
    },
    epistemicAxes: {
      computationalReliability: round6(computationalCertainty),
      methodologicalConsensus: round6(methodologicalConsensus),
      ephemerisAndTimeStability: round6(sensitivityStability),
      independenceIntegrity: round6(evidenceIndependence),
      modificationCompleteness: round6(modificationCompleteness),
      empiricalValidation: 'not_validated',
      contextualRelevanceConfidence: round6(
        Math.max(0, Math.min(1, contextualRelevanceConfidence))
      ),
    },
    overallDependabilityCeiling,
    mandatoryPathMinValue,
    alternativePathBestValue,
    issueRegisterTaints,
    uncertaintySummary: {
      affectedEvidenceIds: uncertainty.affectedEvidenceIds,
      unaffectedEvidenceIds: uncertainty.unaffectedEvidenceIds,
      inheritedLimitations: uncertainty.inheritedLimitations,
    },
    limitations: Array.from(new Set(limitations)),
    empiricalStatus: 'not_validated',
  };
}
