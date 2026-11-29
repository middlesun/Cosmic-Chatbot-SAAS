/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K07 Reconciliation, Matrix, NCS & Stability Engine
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K06 inputs.
 *
 * Implements Authoritative K07 v1.0 Phase 7:
 *  - Conflict–Resolution Matrix (§21 & §48; strictly blocks max(strength)/max(AC*) overrides & uncalibrated qualitative cutoffs)
 *  - Eight Reconciliation Mechanisms (`RM01`–`RM08`, §24) with R08 verification checks & unregistered-rule throws
 *  - 6-Stage Conflict Reconciliation Ledger (§25) & Reconciliation Execution Records (`RER`, §41)
 *  - Residual Conflict Intelligence (§26) keeping mitigation residual & independent compensation separate
 *  - Conflict Dependency Graph (`CDG`) Root Clusters (§27–§29)
 *  - 10 Natal Conflict Signature (`NCS`) Fingerprints (§30)
 *  - 7 Sensitivity Classes (§31) & Conflict Stability Matrix (§32) consuming K06 S15 recomputations
 *  - 4 Independent Status Axes (§33) & Compact Focused Consumption View
 */

import { sha256Hex } from './lineage';
import {
  buildPackage05RecordId,
  PACKAGE05_CONTRACT_VERSION,
  type AnalyticalExecutionStatus,
  type Package05RecordEnvelope,
} from './package05Types';
import { assertVerificationRecordRegistered } from './r08VerificationRegistry';
import { detectAndClassifyK07Conflicts } from './k07ClassificationAndMath';
import type { AnalyticalKernelK03AuthorityResult } from './k03Types';
import type { K04RelationalIntelligenceResult } from './k03k04Pipeline';
import type { AnalyticalKernelK05InteractionResult } from './k05Types';
import type { AnalyticalKernelK06StructuralResult } from './k06Types';
import type {
  AnalyticalEvidenceRepository,
  AnalyticalKernelK02StateResult,
} from './types';
import {
  K07_CIR_SCHEMA_VERSION,
  K07_CONFLICT_FAMILY_IDS,
  K07_ENGINE_VERSION,
  K07_NCS_FINGERPRINT_IDS,
  K07_NCS_SCHEMA_VERSION,
  K07_RECONCILIATION_MECHANISM_CATALOG,
  K07_RECONCILIATION_MECHANISM_IDS,
  K07_RECONCILIATION_SCHEMA_VERSION,
  K07_RELATIONSHIP_CLASS_CATALOG,
  K07_RELATIONSHIP_CLASS_IDS,
  K07_RULE_VERSION,
  K07_SENSITIVITY_CLASS_IDS,
  UnregisteredReconciliationRuleError,
  type AnalyticalKernelK07ConflictResult,
  type ConflictIntelligenceRecord,
  type ConflictResolutionMatrixEntry,
  type EvaluateK07ReconciliationOptions,
  type K07ClassificationSummaryBucket,
  type K07ConflictDependencyGraphSummary,
  type K07ConflictOrigin,
  type K07ConflictOriginCluster,
  type K07ConflictStabilityMatrix,
  type K07ConflictStabilityMatrixRow,
  type K07DetectionStatus,
  type K07FocusedConsumptionView,
  type K07FourAxisStatusDistribution,
  type K07MatrixIntensityBand,
  type K07MatrixOutcomeCell,
  type K07MatrixResolvabilityBand,
  type K07MechanismOutcomeKind,
  type K07NcsFingerprintEntry,
  type K07NcsFingerprintId,
  type K07ReconciliationLedgerStage,
  type K07ReconciliationMechanismId,
  type K07ReconciliationMechanismSpec,
  type K07ReconciliationStatus,
  type K07ResidualCandidateMathResult,
  type K07ResidualConflictState,
  type K07RobustnessStatus,
  type K07SensitivityClassId,
  type K07StabilityCellState,
  type NatalConflictSignature,
  type ReconciliationExecutionRecord,
} from './k07Types';

// ============================================================================
// 1. Registered Mechanism & Naive Auto-Resolution Guardrails
// ============================================================================

const REGISTERED_RULE_ID_TO_MECHANISM = new Map<string, K07ReconciliationMechanismSpec>(
  K07_RECONCILIATION_MECHANISM_IDS.map((mId) => [
    K07_RECONCILIATION_MECHANISM_CATALOG[mId].ruleId,
    K07_RECONCILIATION_MECHANISM_CATALOG[mId],
  ])
);

export interface K07ReconciliationRegistrySnapshot {
  registryVersion: string;
  totalMechanisms: number;
  mechanisms: ReadonlyArray<K07ReconciliationMechanismSpec>;
}

export function getK07ReconciliationRegistrySnapshot(): K07ReconciliationRegistrySnapshot {
  return {
    registryVersion: K07_RULE_VERSION,
    totalMechanisms: K07_RECONCILIATION_MECHANISM_IDS.length,
    mechanisms: K07_RECONCILIATION_MECHANISM_IDS.map(
      (mId) => K07_RECONCILIATION_MECHANISM_CATALOG[mId]
    ),
  };
}

export function getK07ReconciliationMechanismRule(
  ruleIdOrMechanismId: string,
  expectedVersion?: string
): K07ReconciliationMechanismSpec {
  const byMech =
    K07_RECONCILIATION_MECHANISM_CATALOG[
      ruleIdOrMechanismId as K07ReconciliationMechanismId
    ];
  const resolved = byMech ?? REGISTERED_RULE_ID_TO_MECHANISM.get(ruleIdOrMechanismId);
  if (!resolved) {
    throw new UnregisteredReconciliationRuleError(ruleIdOrMechanismId);
  }
  assertVerificationRecordRegistered(resolved.mechanismId);
  if (expectedVersion && resolved.version !== expectedVersion) {
    throw new UnregisteredReconciliationRuleError(
      `${ruleIdOrMechanismId}@${expectedVersion}`
    );
  }
  return resolved;
}

export interface NaiveResolutionCheckResult {
  allowed: boolean;
  rejectedReason: string | null;
  enforcedPolicy: string;
}

/**
 * Guardrail enforcing K07 §21, §24, Law 15 & Specification Alignment invariants:
 *  - Rejects naive `max(virupas/rupas)` or `max(AC*)` precedence auto-resolution.
 *  - Hard-blocks astrological reconciliation (`RM01`–`RM06`) on computational discrepancies.
 *  - Hard-blocks `RM01`–`RM07` resolution of identical-input `computational_discrepancy_same_inputs`.
 *  - Throws `UnregisteredReconciliationRuleError` if an unregistered rule ID is requested.
 */
export function validateReconciliationAttempt(params: {
  cir: ConflictIntelligenceRecord;
  mechanismIdOrRuleId: string;
  attemptStrategy?: 'registered_mechanism' | 'naive_max_strength' | 'naive_max_ac_rank';
}): NaiveResolutionCheckResult {
  const spec = getK07ReconciliationMechanismRule(params.mechanismIdOrRuleId);

  if (
    params.attemptStrategy === 'naive_max_strength' ||
    params.attemptStrategy === 'naive_max_ac_rank'
  ) {
    return {
      allowed: false,
      rejectedReason: `Forbidden reconciliation strategy "${params.attemptStrategy}": K07 prohibits auto-resolving conflicts by maximum Shadbala/Virupas or universal AC* rank precedence.`,
      enforcedPolicy: 'forbidsMaxStrengthOrRankOverride',
    };
  }

  if (params.cir.nonAstrologicallyReconcilable && spec.mechanismId !== 'RM08') {
    return {
      allowed: false,
      rejectedReason: `Computational contradiction "${params.cir.conflictId}" under identical inputs is non-astrologically reconcilable; mechanism ${spec.mechanismId} is blocked cleanly in favor of RM08 / computational investigation.`,
      enforcedPolicy: 'computationalDiscrepanciesBlockedFromAstrologicalReconciliation',
    };
  }

  if (params.cir.primaryConflictFamily === 'CF13' && spec.isAstrologicalResolution) {
    return {
      allowed: false,
      rejectedReason: `CF13 computational/convention divergence "${params.cir.conflictId}" cannot be overridden by astrological mechanism ${spec.mechanismId}.`,
      enforcedPolicy: 'computationalDiscrepanciesBlockedFromAstrologicalReconciliation',
    };
  }

  return {
    allowed: true,
    rejectedReason: null,
    enforcedPolicy: 'verified_k07_reconciliation_rule',
  };
}

// ============================================================================
// 2. Residual Conflict Intelligence (§26)
// ============================================================================

export function computeResidualConflictMath(params: {
  probeId: string;
  label: string;
  originalConstraint: number;
  mitigationProportion: number;
  compensatingSupport: number;
  unit: string;
}): K07ResidualCandidateMathResult {
  assertVerificationRecordRegistered('K07_RESIDUAL_CONFLICT_INTELLIGENCE');
  const clampedProp = Math.max(0, Math.min(1, params.mitigationProportion));
  const residual = Math.round(params.originalConstraint * (1 - clampedProp) * 1e6) / 1e6;
  return {
    probeId: params.probeId,
    label: params.label,
    originalConstraint: params.originalConstraint,
    mitigationProportion: clampedProp,
    residualConstraint: residual,
    compensatingSupport: params.compensatingSupport,
    unit: params.unit,
    calibrationStatus: 'uncalibrated_synthetic_only',
    separateCompensationPreserved: true,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 3. Conflict–Resolution Matrix (§21 & §48)
// ============================================================================

function selectMechanismForCir(
  cir: ConflictIntelligenceRecord,
  strictNonProvisional: boolean
): {
  mechanismId: K07ReconciliationMechanismId;
  resolvabilityBand: K07MatrixResolvabilityBand;
  reason: string;
} {
  // 1. Identical-input computational discrepancy -> hard-blocked from RM01–RM07; preserve under RM08
  if (
    cir.nonAstrologicallyReconcilable ||
    cir.alignmentAssessment.alignmentVerdict === 'computational_discrepancy_same_inputs'
  ) {
    return {
      mechanismId: 'RM08',
      resolvabilityBand: 'limited',
      reason:
        'Identical-input computational discrepancy is strictly blocked from astrological reconciliation (RM01–RM07) and preserved for foundational verification.',
    };
  }

  // 2. Convention / version / boundary / missing-input CF13 -> RM07 (Foundational data, conventions, versions)
  if (cir.primaryConflictFamily === 'CF13') {
    return {
      mechanismId: 'RM07',
      resolvabilityBand: 'limited',
      reason:
        'CF13 convention, boundary, or data-version discrepancy routed to RM07 Computational reconciliation outside astrological interpretation.',
    };
  }

  // 3. Strict non-provisional policy gate on provisional evidence
  if (strictNonProvisional && cir.verification.propagatedTrust === 'provisional') {
    return {
      mechanismId: 'RM08',
      resolvabilityBand: 'limited',
      reason:
        'Strict non-provisional policy excludes provisional modification/authority overrides; competing findings preserved under RM08.',
    };
  }

  // 4. Indeterminate relationship (CR09) -> RM08, never treated as CR08 contradiction
  if (cir.relationshipClass === 'CR09' || cir.detectionStatus === 'indeterminate') {
    return {
      mechanismId: 'RM08',
      resolvabilityBand: 'limited',
      reason:
        'Missing or unresolved prerequisites keep this relationship indeterminate under RM08 without forcing resolution or contradiction.',
    };
  }

  // 5. Methodological disagreements (CR07) & open Package 04 Issue Register -> RM08 intentional non-resolution
  if (cir.relationshipClass === 'CR07' || cir.issueRegisterRefs.length > 0) {
    return {
      mechanismId: 'RM08',
      resolvabilityBand: 'limited',
      reason:
        'Open methodological divergence / Package 04 Issue Register item preserved cleanly via intentional non-resolution (RM08).',
    };
  }

  // 6. Direct contradiction (CR08) -> RM08 intentional non-resolution
  if (cir.relationshipClass === 'CR08') {
    return {
      mechanismId: 'RM08',
      resolvabilityBand: 'limited',
      reason:
        'Aligned logical contradiction preserved transparently without arbitrary resolution (RM08).',
    };
  }

  // 7. Natal–Temporal isolation (CF12) -> RM03 Temporal separation
  if (cir.primaryConflictFamily === 'CF12' || cir.conflictFamilies.includes('CF12')) {
    return {
      mechanismId: 'RM03',
      resolvabilityBand: 'greater',
      reason:
        'Permanent natal architecture cleanly separated from K09 temporal activation under RM03.',
    };
  }

  // 8. Qualified modification / compensation (CF08 & CR05) -> RM05 Rule-based modification
  if (cir.primaryConflictFamily === 'CF08' && cir.relationshipClass === 'CR05') {
    return {
      mechanismId: 'RM05',
      resolvabilityBand: 'greater',
      reason:
        'Qualified K05/classical modification or compensation applied via RM05 while preserving original baseline and residual state.',
    };
  }

  // Unqualified modification candidate -> RM08 (rejected modification)
  if (cir.primaryConflictFamily === 'CF08') {
    return {
      mechanismId: 'RM08',
      resolvabilityBand: 'limited',
      reason:
        'Unqualified modification prerequisites prevent automatic relief; baseline constraint preserved via RM08.',
    };
  }

  // 9. Contextual evidence authority scoping (AC1/AC2 vs AC4/AC5 overlap or authority-scoped CF02/CF09/CF04) -> RM06
  if (
    cir.propositionRef.includes('overlap') ||
    cir.propositionRef.includes('subcomponent') ||
    (cir.primaryConflictFamily === 'CF04' &&
      cir.contextualAuthorityIds.length > 0 &&
      (cir.propositionRef.includes('authority_vs_condition') ||
        cir.propositionRef.includes('authority_vs_operating_exposure')))
  ) {
    return {
      mechanismId: 'RM06',
      resolvabilityBand: 'greater',
      reason:
        'K03 contextual authority scopes objective relevance and blocks double-counting overlap without erasing baseline states (RM06).',
    };
  }

  // 10. Conditional qualification (CR04, CF04, CF06, CF10 Maraka/role conditionality) -> RM04
  if (
    cir.relationshipClass === 'CR04' ||
    cir.primaryConflictFamily === 'CF04' ||
    cir.primaryConflictFamily === 'CF06'
  ) {
    return {
      mechanismId: 'RM04',
      resolvabilityBand: 'greater',
      reason:
        'Conditional applicability and qualification boundaries identified via RM04 while retaining exposure.',
    };
  }

  // 11. Competing influences (CR06 / CF07 Yoga vs Dosha / Ishta vs Kashta) -> RM08 (retains both sides unless qualified interaction applies)
  if (cir.relationshipClass === 'CR06' || cir.primaryConflictFamily === 'CF07') {
    return {
      mechanismId: 'RM08',
      resolvabilityBand: 'limited',
      reason:
        'Dual supporting and constraining channels coexist actively on shared target; both preserved under RM08.',
    };
  }

  // 12. Cross-frame, functional/domain, relational, or historical scope separation -> RM02
  if (
    cir.primaryConflictFamily === 'CF03' ||
    cir.primaryConflictFamily === 'CF05' ||
    cir.primaryConflictFamily === 'CF10' ||
    cir.primaryConflictFamily === 'CF14' ||
    cir.alignmentAssessment.alignmentVerdict === 'different_frame' ||
    cir.alignmentAssessment.alignmentVerdict === 'different_scope_or_proposition'
  ) {
    return {
      mechanismId: 'RM02',
      resolvabilityBand: 'greater',
      reason:
        'Distinct chart frames (e.g. D1 vs D9), dispositor scopes, or domain functions coexist cleanly via RM02 Scope separation.',
    };
  }

  // 13. Dimensional separation (CF01 / CF02 / CR02 capacity vs integrity) -> RM01
  if (
    cir.primaryConflictFamily === 'CF01' ||
    cir.primaryConflictFamily === 'CF02' ||
    cir.relationshipClass === 'CR02' ||
    cir.relationshipClass === 'CR01' ||
    cir.relationshipClass === 'CR03'
  ) {
    return {
      mechanismId: 'RM01',
      resolvabilityBand: 'greater',
      reason:
        'Distinct analytical dimensions (capacity vs operating integrity) separated non-destructively via RM01.',
    };
  }

  return {
    mechanismId: 'RM08',
    resolvabilityBand: 'limited',
    reason: 'No approved overriding rule; competing findings preserved cleanly under RM08.',
  };
}

function buildMatrixEntry(
  cir: ConflictIntelligenceRecord,
  recommendedMechanismId: K07ReconciliationMechanismId,
  resolvabilityBand: K07MatrixResolvabilityBand
): ConflictResolutionMatrixEntry {
  assertVerificationRecordRegistered('K07_CONFLICT_RESOLUTION_MATRIX');

  // Strict non-invention rule: qualitative findings NEVER use uncalibrated numeric cutoffs!
  // Only calibrated or explicitly compatible numeric profiles express numeric intensity;
  // categorical/multi-unit chart findings explicitly remain `'unquantified'`.
  let intensityBand: K07MatrixIntensityBand = 'unquantified';
  let intensityBasis: ConflictResolutionMatrixEntry['intensityBasis'] =
    'unquantified_categorical_or_multi_unit';

  if (
    cir.competingMathProfile &&
    cir.competingMathProfile.valid &&
    cir.competingMathProfile.scaleCompatible &&
    cir.competingMathProfile.quadrant !== 'blocked_incompatible_units' &&
    cir.competingMathProfile.quadrant !== 'zero_input'
  ) {
    // Only mark high/low if an explicit illustrative 0-100 probe was provided, keeping provenance transparent
    intensityBasis =
      cir.competingMathProfile.calibrationStatus === 'mathematical_invariant' &&
      cir.competingMathProfile.unitS === 'points_0_100'
        ? 'uncalibrated_illustrative_numeric_probe'
        : 'unquantified_categorical_or_multi_unit';
    if (intensityBasis === 'uncalibrated_illustrative_numeric_probe') {
      intensityBand =
        cir.competingMathProfile.quadrant === 'strong_competing_forces' ||
        (cir.competingMathProfile.coexistenceIntensity ?? 0) >= 50
          ? 'high'
          : 'low';
    }
  }

  let matrixCell: K07MatrixOutcomeCell;
  if (intensityBand === 'high') {
    matrixCell =
      resolvabilityBand === 'limited'
        ? 'major_unresolved_preserve'
        : 'major_reconcilable_apply_qualified';
  } else if (intensityBand === 'low') {
    matrixCell =
      resolvabilityBand === 'limited'
        ? 'minor_unresolved_retain_uncertainty'
        : 'minor_reconcilable_routine';
  } else {
    matrixCell =
      resolvabilityBand === 'limited'
        ? 'unquantified_unresolved_preserve'
        : 'unquantified_reconcilable_qualified';
  }

  return {
    conflictId: cir.conflictId,
    intensityBand,
    intensityBasis,
    structuralProminence: cir.intensityVsSignificance.structuralSignificance,
    resolvabilityBand,
    matrixCell,
    recommendedMechanismId,
    forbidsMaxStrengthOrMaxRankAutoResolution: true,
    rationale: `Intensity=${intensityBand} (${intensityBasis}), structuralProminence=${cir.intensityVsSignificance.structuralSignificance}, resolvability=${resolvabilityBand} -> ${matrixCell}.`,
  };
}

// ============================================================================
// 4. Execution & RER Assembly (§25 & §41)
// ============================================================================

function evaluateMechanismPrerequisites(params: {
  cir: ConflictIntelligenceRecord;
  spec: K07ReconciliationMechanismSpec;
  strictNonProvisional: boolean;
}): ReconciliationExecutionRecord['prerequisiteEvaluation'] & {
  prerequisitesSatisfied: boolean;
} {
  const { cir, spec, strictNonProvisional } = params;
  const checkedPreconditions = [...spec.prerequisiteContract.requiredPreconditions];
  const unresolvedPrerequisites: string[] = [];
  const failedPrerequisites: string[] = [];

  if (cir.nonAstrologicallyReconcilable) {
    unresolvedPrerequisites.push(
      'independent_computational_verification_across_identical_inputs'
    );
    return {
      outcome: 'blocked_computational',
      checkedPreconditions,
      unresolvedPrerequisites,
      failedPrerequisites,
      prerequisitesSatisfied: false,
    };
  }

  if (
    cir.relationshipClass === 'CR09' ||
    cir.detectionStatus === 'indeterminate' ||
    cir.prerequisiteHint?.status === 'indeterminate'
  ) {
    unresolvedPrerequisites.push(
      ...(cir.prerequisiteHint?.reason ? [cir.prerequisiteHint.reason] : []),
      ...(cir.unresolvedConditions.length > 0
        ? cir.unresolvedConditions
        : ['missing_or_indeterminate_input_evidence'])
    );
    return {
      outcome: 'indeterminate',
      checkedPreconditions,
      unresolvedPrerequisites: Array.from(new Set(unresolvedPrerequisites)),
      failedPrerequisites,
      prerequisitesSatisfied: false,
    };
  }

  if (
    strictNonProvisional &&
    cir.verification.propagatedTrust === 'provisional' &&
    (!spec.applicabilityContract.allowsProvisionalEvidence || spec.mechanismId === 'RM08')
  ) {
    unresolvedPrerequisites.push('strict_non_provisional_policy_excludes_provisional_evidence');
    return {
      outcome: 'blocked_policy',
      checkedPreconditions,
      unresolvedPrerequisites,
      failedPrerequisites,
      prerequisitesSatisfied: false,
    };
  }

  if (
    (cir.primaryConflictFamily === 'CF08' && spec.mechanismId === 'RM08') ||
    cir.prerequisiteHint?.status === 'failed'
  ) {
    failedPrerequisites.push(
      cir.prerequisiteHint?.reason ?? 'classical_modification_prerequisites_not_satisfied'
    );
    return {
      outcome: 'failed',
      checkedPreconditions,
      unresolvedPrerequisites,
      failedPrerequisites,
      prerequisitesSatisfied: false,
    };
  }

  if (spec.mechanismId === 'RM06' && cir.contextualAuthorityIds.length === 0) {
    unresolvedPrerequisites.push('k03_contextual_authority_records_present');
    return {
      outcome: 'indeterminate',
      checkedPreconditions,
      unresolvedPrerequisites,
      failedPrerequisites,
      prerequisitesSatisfied: false,
    };
  }

  if (cir.issueRegisterRefs.length > 0) {
    unresolvedPrerequisites.push(...cir.issueRegisterRefs);
    return {
      outcome: 'indeterminate',
      checkedPreconditions,
      unresolvedPrerequisites,
      failedPrerequisites,
      prerequisitesSatisfied: false,
    };
  }

  return {
    outcome: 'satisfied',
    checkedPreconditions,
    unresolvedPrerequisites,
    failedPrerequisites,
    prerequisitesSatisfied: true,
  };
}

function resolveK05HintForRm05(
  cir: ConflictIntelligenceRecord
): 'I05' | 'I06' | 'I04_I07' {
  if (cir.modificationMechanismHint === 'I05') return 'I05';
  if (cir.modificationMechanismHint === 'I06') return 'I06';
  if (cir.modificationMechanismHint === 'I04' || cir.modificationMechanismHint === 'I07') {
    return 'I04_I07';
  }
  const refLower = cir.propositionRef.toLowerCase();
  if (refLower.includes('compensation')) return 'I06';
  if (refLower.includes('neecha_bhanga') || refLower.includes('cancellation')) return 'I05';
  return 'I04_I07';
}

function executeReconciliationForCir(params: {
  cir: ConflictIntelligenceRecord;
  mechanismId: K07ReconciliationMechanismId;
  matrixEntry: ConflictResolutionMatrixEntry;
  strictNonProvisional: boolean;
  selectionReason: string;
}): {
  rer: ReconciliationExecutionRecord;
  resolvedStatus: K07ReconciliationStatus;
} {
  const { cir, mechanismId, matrixEntry, strictNonProvisional, selectionReason } = params;
  const spec = getK07ReconciliationMechanismRule(mechanismId);
  const guard = validateReconciliationAttempt({
    cir,
    mechanismIdOrRuleId: mechanismId,
    attemptStrategy: 'registered_mechanism',
  });
  if (!guard.allowed) {
    throw new Error(guard.rejectedReason ?? 'Reconciliation eligibility guard failed.');
  }

  const allEvIds = Array.from(
    new Set([...cir.supportingEvidenceIds, ...cir.constrainingEvidenceIds])
  ).sort();

  const prerequisiteEvaluationFull = evaluateMechanismPrerequisites({
    cir,
    spec,
    strictNonProvisional,
  });
  const {
    prerequisitesSatisfied,
    ...prerequisiteEvaluation
  } = prerequisiteEvaluationFull;
  const unresolvedPrerequisites = prerequisiteEvaluation.unresolvedPrerequisites;
  const failedPrerequisites = prerequisiteEvaluation.failedPrerequisites;

  const blockedFromAstro =
    cir.nonAstrologicallyReconcilable || cir.primaryConflictFamily === 'CF13';

  let resolvedStatus: K07ReconciliationStatus;
  let executionStatus: AnalyticalExecutionStatus;
  let mechanismOutcomeKind: K07MechanismOutcomeKind;
  let stage4ExecutionSummary: string;
  let residualState: K07ResidualConflictState | null = null;
  let modifiedFindingRefs: string[] = [];

  switch (mechanismId) {
    case 'RM01': {
      resolvedStatus = 'resolved';
      executionStatus = 'applicable_categorical_only';
      mechanismOutcomeKind = 'dimensional_partition';
      stage4ExecutionSummary = `RM01 dimensional partition cleanly separates analytical capacities from operating integrity across [${cir.subjects.join(', ')}] without scalar aggregation.`;
      break;
    }
    case 'RM02': {
      resolvedStatus = 'resolved';
      executionStatus = 'applicable_categorical_only';
      mechanismOutcomeKind = 'frame_or_scope_partition';
      stage4ExecutionSummary = `RM02 frame/scope isolation confines competing claims to separate scopes (${cir.chartFrameRefs.join(', ') || cir.analyticalScope}) without cross-frame erasure.`;
      break;
    }
    case 'RM03': {
      resolvedStatus = 'resolved';
      executionStatus = 'applicable_categorical_only';
      mechanismOutcomeKind = 'temporal_isolation';
      stage4ExecutionSummary = `RM03 temporal partition separates permanent natal baseline potential from transient timing activation (${cir.temporalScopeRefs.join(', ') || 'natal_vs_temporal'}).`;
      break;
    }
    case 'RM04': {
      resolvedStatus = 'partially_reconciled';
      executionStatus = 'applicable_categorical_only';
      mechanismOutcomeKind = 'conditional_applicability_bounded';
      modifiedFindingRefs = Array.from(new Set(cir.interactionRefs)).sort();
      stage4ExecutionSummary = `RM04 conditional qualification bounds competing roles by explicit applicability criteria while leaving baseline exposure visible.`;
      residualState = {
        originalConstraint: {
          value: null,
          unit: null,
          label: cir.structuredRationale.sideBSummary,
        },
        mitigationApplied: {
          ruleRef: spec.ruleId,
          proportion: null,
          proportionCalibrationStatus: 'categorical_only',
          summary: 'Conditional qualification scope bounded without cancelling underlying exposure.',
        },
        residualConstraint: {
          value: null,
          unit: null,
          label:
            cir.residualFindings[0]?.summary ??
            'Conditional exposure remains inspectable under qualifying life circumstances.',
          remainsVisible: true,
        },
        compensatingSupport: {
          channelCount: cir.supportingEvidenceIds.length,
          supportValue: null,
          unit: null,
          labels: [cir.structuredRationale.sideASummary],
          separateFromCancellation: true,
        },
        computationalFormulaUsed: null,
      };
      break;
    }
    case 'RM05': {
      const rm05Kind = resolveK05HintForRm05(cir);
      resolvedStatus = 'partially_reconciled';
      executionStatus = 'applicable_categorical_only';
      modifiedFindingRefs = Array.from(new Set(cir.interactionRefs)).sort();
      if (rm05Kind === 'I05') {
        mechanismOutcomeKind = 'i05_qualified_cancellation_with_baseline_preserved';
        stage4ExecutionSummary = `RM05 (I05 qualified cancellation) registers qualified classical cancellation while preserving original baseline state and residual tension awareness.`;
      } else if (rm05Kind === 'I06') {
        mechanismOutcomeKind = 'i06_independent_compensation_residual_separate';
        stage4ExecutionSummary = `RM05 (I06 independent compensation) keeps compensating support strictly separate from cancellation while preserving original constraint residual.`;
      } else {
        mechanismOutcomeKind = 'i04_i07_rule_modification_with_residual';
        stage4ExecutionSummary = `RM05 (I04/I07 rule modification) records qualified operational modification while preserving original baseline and residual state.`;
      }
      residualState = {
        originalConstraint: {
          value: null,
          unit: null,
          label: cir.structuredRationale.sideBSummary,
        },
        mitigationApplied: {
          ruleRef: spec.ruleId,
          proportion: null,
          proportionCalibrationStatus: 'calibrated_classical',
          summary:
            rm05Kind === 'I05'
              ? 'I05 qualified classical cancellation recorded while keeping baseline state inspectable in lineage.'
              : rm05Kind === 'I06'
              ? 'I06 independent compensating support recorded separately from cancellation; baseline constraint NOT cancelled.'
              : 'I04/I07 qualified K05 rule modification applied with residual constraint retained.',
        },
        residualConstraint: {
          value: null,
          unit: null,
          label:
            cir.residualFindings[0]?.summary ??
            (rm05Kind === 'I06'
              ? 'Unreduced constraint remains active alongside independent compensating channel.'
              : 'Residual baseline condition remains inspectable pending K08 deliverability & K09 timing.'),
          remainsVisible: true,
        },
        compensatingSupport: {
          channelCount: cir.supportingEvidenceIds.length,
          supportValue: null,
          unit: null,
          labels: [cir.structuredRationale.sideASummary],
          separateFromCancellation: true,
        },
        computationalFormulaUsed: null,
      };
      break;
    }
    case 'RM06': {
      resolvedStatus = 'partially_reconciled';
      executionStatus = 'applicable_categorical_only';
      mechanismOutcomeKind = 'contextual_authority_scoped';
      modifiedFindingRefs = Array.from(new Set(cir.interactionRefs)).sort();
      stage4ExecutionSummary = `RM06 scopes objective relevance using K03 contextual authority [${cir.contextualAuthorityIds.join(', ')}] and blocks double-counting without universal max(AC*) rank override.`;
      break;
    }
    case 'RM07': {
      resolvedStatus = 'unresolved';
      executionStatus = 'unresolved';
      mechanismOutcomeKind = 'computational_quarantine';
      stage4ExecutionSummary = `RM07 quarantines foundational convention, boundary, or data-version divergence outside astrological interpretation.`;
      break;
    }
    case 'RM08': {
      resolvedStatus = 'unresolved';
      mechanismOutcomeKind = 'intentional_non_resolution';
      if (cir.nonAstrologicallyReconcilable || prerequisiteEvaluation.outcome === 'blocked_computational') {
        executionStatus = 'blocked_incompatible_methodology';
        stage4ExecutionSummary = `RM08 quarantines identical-input computational discrepancy; blocked from astrological reconciliation pending mathematical audit.`;
      } else if (prerequisiteEvaluation.outcome === 'blocked_policy') {
        executionStatus = 'excluded_by_provisional_policy';
        stage4ExecutionSummary = `RM08 enforces strictNonProvisional policy and preserves competing findings without applying provisional overrides.`;
      } else if (
        cir.relationshipClass === 'CR09' ||
        cir.detectionStatus === 'indeterminate' ||
        cir.prerequisiteHint?.status === 'indeterminate'
      ) {
        executionStatus = 'qualification_indeterminate';
        stage4ExecutionSummary = `RM08 preserves indeterminate relationship (CR09 / missing prerequisites) without promoting it to contradiction or forced resolution.`;
      } else if (prerequisiteEvaluation.outcome === 'failed') {
        executionStatus = 'qualification_failed';
        stage4ExecutionSummary = `RM08 rejects failed modification prerequisites (${failedPrerequisites.join(', ')}) and retains baseline constraint unmitigated.`;
      } else {
        executionStatus = 'unresolved';
        stage4ExecutionSummary = `RM08 applies intentional non-resolution, retaining both sides transparently without forced collapse.`;
      }
      break;
    }
  }

  // Ensure any pre-populated residual findings from detection are still preserved if RM01–RM03/RM06–RM08 didn't build one
  if (residualState === null && cir.residualFindings.length > 0) {
    residualState = {
      originalConstraint: {
        value: null,
        unit: null,
        label: cir.structuredRationale.sideBSummary,
      },
      mitigationApplied: {
        ruleRef: spec.ruleId,
        proportion: null,
        proportionCalibrationStatus: 'categorical_only',
        summary: 'Residual condition inherited from upstream finding without erasure.',
      },
      residualConstraint: {
        value: null,
        unit: null,
        label: cir.residualFindings[0].summary,
        remainsVisible: true,
      },
      compensatingSupport: {
        channelCount: cir.supportingEvidenceIds.length,
        supportValue: null,
        unit: null,
        labels: [cir.structuredRationale.sideASummary],
        separateFromCancellation: true,
      },
      computationalFormulaUsed: null,
    };
  }

  const rerDigest = sha256Hex(`${cir.conflictId}|${mechanismId}|${spec.ruleId}`).slice(0, 24);
  const rerId = `rer_${rerDigest}`;

  const rawOriginalRefs = Array.from(
    new Set([
      ...cir.originalStateRefs,
      ...allEvIds,
      ...cir.structuralFindingRefs,
    ])
  ).sort();
  const originalFindingRefs =
    rawOriginalRefs.length > 0
      ? rawOriginalRefs
      : [`baseline_observation:${cir.conflictId}:${cir.subjects[0] ?? 'chart'}`];

  const residualFindingRefs =
    residualState !== null || cir.residualFindings.length > 0
      ? [
          ...(cir.residualFindings.map((rf) => `${cir.conflictId}:${rf.findingKey}`)),
          ...originalFindingRefs,
        ]
      : [];

  const rawPreservedRefs = Array.from(
    new Set([
      ...cir.originalStateRefs,
      ...cir.supportingEvidenceIds,
      ...cir.constrainingEvidenceIds,
    ])
  ).sort();
  const preservedFindingRefs =
    rawPreservedRefs.length > 0 ? rawPreservedRefs : originalFindingRefs;

  const reconciliationLedgerStages: K07ReconciliationLedgerStage[] = [
    {
      stageNumber: 1,
      stageKey: '01_original_findings',
      summary: `${cir.structuredRationale.sideASummary} vs ${cir.structuredRationale.sideBSummary}`,
      refs: originalFindingRefs,
    },
    {
      stageNumber: 2,
      stageKey: '02_qualification',
      summary: `Class ${cir.relationshipClass} (${cir.relationshipClassLabel}); family ${cir.primaryConflictFamily}; alignment=${cir.alignmentAssessment.alignmentVerdict}; prereqOutcome=${prerequisiteEvaluation.outcome}`,
      refs: [cir.alignmentAssessment.alignmentId, ...cir.contextualAuthorityIds],
    },
    {
      stageNumber: 3,
      stageKey: '03_applicable_mechanisms',
      summary: `Selected ${mechanismId} (${spec.name}, rule=${spec.ruleId}@${spec.version}); matrix=${matrixEntry.matrixCell}`,
      refs: [spec.ruleId],
    },
    {
      stageNumber: 4,
      stageKey: '04_execution',
      summary: `${stage4ExecutionSummary} (${selectionReason})`,
      refs: modifiedFindingRefs.length > 0 ? modifiedFindingRefs : preservedFindingRefs,
    },
    {
      stageNumber: 5,
      stageKey: '05_residual_conflict',
      summary: residualState
        ? `${residualState.residualConstraint.label} (separateFromCancellation=${residualState.compensatingSupport.separateFromCancellation})`
        : 'Both sides retained transparently without distortion.',
      refs: residualFindingRefs.length > 0 ? residualFindingRefs : preservedFindingRefs,
    },
    {
      stageNumber: 6,
      stageKey: '06_status',
      summary: `outcomeKind=${mechanismOutcomeKind}, executionStatus=${executionStatus}, reconciliationStatus=${resolvedStatus}, unresolvedPrereqs=${unresolvedPrerequisites.length}, failedPrereqs=${failedPrerequisites.length}`,
      refs: [rerId],
    },
  ];

  const envelope: Package05RecordEnvelope = {
    schemaVersion: PACKAGE05_CONTRACT_VERSION,
    recordId: buildPackage05RecordId('K07', spec.ruleId, cir.conflictId),
    capability: 'K07',
    ruleId: spec.ruleId,
    evidenceIds: allEvIds,
    relationshipIds: cir.interactionRefs,
    authorityRecordIds: cir.contextualAuthorityIds,
    parentFindingIds: [cir.conflictId, ...cir.rootConflictIds],
    chartVersion: cir.chartVersion,
    independenceGroups: cir.independenceGroups,
    dependencyLineage: cir.rootConflictIds.map((r) => `root:${r}`),
    sensitivity: {
      birthTimeSensitive: cir.sensitivity.birthTimeSensitive,
      sandhiOrBoundaryRisk: cir.sensitivity.sandhiOrBoundaryRisk,
      conventionSensitive: cir.sensitivity.conventionSensitive,
      reasons: cir.sensitivity.reasons,
    },
    verification: {
      computational: cir.verification.computational,
      methodological: cir.verification.methodological,
      empirical: 'not_validated',
    },
    executionStatus,
    limitations: Array.from(
      new Set([
        ...cir.unresolvedConditions,
        ...(blockedFromAstro
          ? ['Blocked from astrological reconciliation; requires computational/methodological audit.']
          : []),
      ])
    ),
    empiricalStatus: 'not_validated',
  };

  const rer: ReconciliationExecutionRecord = {
    schemaVersion: K07_RECONCILIATION_SCHEMA_VERSION,
    id: rerId,
    conflictRef: cir.conflictId,
    mechanismId,
    mechanismName: spec.name,
    mechanismRuleVersion: spec.version,
    mechanismMaturityClassification: spec.ruleClassification,
    mechanismMaturityLevel: spec.mathematicalMaturityLevel,
    mechanismVerificationStatus: spec.verificationStatus,
    mechanismOutcomeKind,
    applicableRuleRefs: [spec.ruleId],
    originalFindingRefs,
    qualifyingEvidenceRefs: Array.from(
      new Set([...cir.contextualAuthorityIds, ...cir.interactionRefs])
    ).sort(),
    prerequisitesSatisfied,
    unresolvedPrerequisites,
    failedPrerequisites,
    prerequisiteEvaluation,
    modifiedFindingRefs,
    residualFindingRefs,
    preservedFindingRefs,
    executionStatus,
    verificationStatus: {
      computational: cir.verification.computational,
      methodological: cir.verification.methodological,
      empirical: 'not_validated',
      propagatedTrust: cir.verification.propagatedTrust,
    },
    methodology: spec.treatment,
    ruleVersion: K07_RULE_VERSION,
    rationale: selectionReason,
    intentionalNonResolution: spec.intentionalNonResolution,
    blockedFromAstrologicalReconciliation: blockedFromAstro,
    reconciliationLedgerStages,
    residualState,
    envelope,
    empiricalStatus: 'not_validated',
  };

  return { rer, resolvedStatus };
}

// ============================================================================
// 5. CDG Origin Clusters (§27–§29) & 10 NCS Fingerprints (§30)
// ============================================================================

function buildConflictDependencyGraphSummary(
  cirs: ConflictIntelligenceRecord[],
  links: ReturnType<typeof detectAndClassifyK07Conflicts>['conflictDependencyLinks'],
  blockedPropagationAttemptsCount: number,
  cyclesDetectedAndBlockedCount: number
): K07ConflictDependencyGraphSummary {
  assertVerificationRecordRegistered('K07_CONFLICT_DEPENDENCY_GRAPH');

  const countsByOrigin: Record<K07ConflictOrigin, number> = {
    primary: 0,
    relational: 0,
    derived: 0,
    propagated: 0,
    emergent: 0,
  };
  for (const c of cirs) {
    countsByOrigin[c.origin] = (countsByOrigin[c.origin] ?? 0) + 1;
  }

  const cirById = new Map(cirs.map((c) => [c.conflictId, c]));
  const depByRoot = new Map<string, Set<string>>();
  for (const l of links) {
    if (!depByRoot.has(l.rootConflictId)) depByRoot.set(l.rootConflictId, new Set());
    depByRoot.get(l.rootConflictId)!.add(l.dependentConflictId);
  }

  const clusters: K07ConflictOriginCluster[] = Array.from(depByRoot.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([rootId, depsSet]) => {
      const rootCir = cirById.get(rootId);
      const dependentConflictIds = Array.from(depsSet).sort();
      const originSet = new Set<string>(rootCir?.independenceGroups ?? []);
      return {
        clusterId: `cdg_cluster_${rootId.replace(/^cir_/, '').slice(0, 12)}`,
        origin: rootCir?.origin ?? 'primary',
        rootConflictId: rootId,
        dependentConflictIds,
        sharedEvidenceOriginIds: Array.from(originSet).sort(),
        deduplicatedEvidenceCount: originSet.size,
        propagationVerified: true,
        cycleAmplificationBlocked: true,
      };
    });

  return {
    rootConflictIds: Array.from(depByRoot.keys()).sort(),
    dependentConflictIds: Array.from(new Set(links.map((l) => l.dependentConflictId))).sort(),
    links,
    clusters,
    countsByOrigin,
    propagationGatesEnforced: ['Connectivity', 'Applicability', 'Transmission', 'Lineage'] as const,
    blockedPropagationAttemptsCount,
    cyclesDetectedAndBlockedCount,
  };
}

function buildNatalConflictSignature(
  cirs: ConflictIntelligenceRecord[],
  cdg: K07ConflictDependencyGraphSummary,
  sourceInputFingerprint: string,
  chartIdHash: string
): NatalConflictSignature {
  assertVerificationRecordRegistered('K07_NATAL_CONFLICT_SIGNATURE');

  const makeEntry = (
    id: K07NcsFingerprintId,
    title: string,
    description: string,
    matchedCirs: ConflictIntelligenceRecord[],
    forceActive?: boolean
  ): K07NcsFingerprintEntry => ({
    fingerprintId: id,
    title,
    active: forceActive ?? matchedCirs.length > 0,
    supportingConflictIds: matchedCirs.map((c) => c.conflictId),
    primarySubjects: Array.from(new Set(matchedCirs.flatMap((c) => c.subjects))).sort(),
    description,
    isStructuralModelDescriptorNotPrediction: true,
  });

  const capInt = cirs.filter(
    (c) => c.conflictFamilies.includes('CF01') || c.conflictFamilies.includes('CF02')
  );
  const authVuln = cirs.filter((c) => c.conflictFamilies.includes('CF04'));
  const divPol = cirs.filter((c) => c.conflictFamilies.includes('CF05'));
  const cfgTension = cirs.filter(
    (c) => c.conflictFamilies.includes('CF06') || c.conflictFamilies.includes('CF07')
  );
  const depTension = cirs.filter((c) => c.conflictFamilies.includes('CF09'));
  const compConstraint = cirs.filter(
    (c) => c.conflictFamilies.includes('CF08') && c.relationshipClass === 'CR05'
  );

  // Concentrated conflict: shared origin cluster with >=1 dependent finding, or >=3 CIRs anchored on a common subject
  const subjectCounts = new Map<string, ConflictIntelligenceRecord[]>();
  for (const c of cirs) {
    for (const s of c.subjects) {
      const arr = subjectCounts.get(s) ?? [];
      arr.push(c);
      subjectCounts.set(s, arr);
    }
  }
  const topClusterCirs =
    cdg.clusters.length > 0
      ? cirs.filter(
          (c) =>
            cdg.rootConflictIds.includes(c.conflictId) ||
            cdg.dependentConflictIds.includes(c.conflictId)
        )
      : Array.from(subjectCounts.values()).filter((arr) => arr.length >= 3).flat();

  // Distributed conflict: conflicts spanning >= 3 distinct families across >= 3 distinct subjects
  const distinctFamilies = new Set(cirs.map((c) => c.primaryConflictFamily));
  const distinctSubjects = new Set(cirs.flatMap((c) => c.subjects));
  const distributedActive = distinctFamilies.size >= 3 && distinctSubjects.size >= 3;

  const foundationalTension = cirs.filter(
    (c) =>
      c.intensityVsSignificance.structuralSignificance === 'foundational' ||
      c.subjects.some((s) => s === 'ascendant:Ascendant' || s === 'planet:Moon' || s === 'planet:Sun')
  );
  const methodologicalDiv = cirs.filter(
    (c) =>
      c.conflictFamilies.includes('CF11') ||
      c.relationshipClass === 'CR07' ||
      c.issueRegisterRefs.length > 0
  );

  const fingerprints: Record<K07NcsFingerprintId, K07NcsFingerprintEntry> = {
    capacity_integrity_contrast: makeEntry(
      'capacity_integrity_contrast',
      'Capacity–integrity contrast',
      'Strong quantitative capacity coexists with operating or positional constraints.',
      capInt
    ),
    authority_vulnerability_contrast: makeEntry(
      'authority_vulnerability_contrast',
      'Authority–vulnerability contrast',
      'High contextual governance authority coexists with structural or operating exposure.',
      authVuln
    ),
    divisional_polarisation: makeEntry(
      'divisional_polarisation',
      'Divisional polarisation',
      'Material dignity or condition contrasts appear across relevant divisional frames (D1/D9/D10).',
      divPol
    ),
    configuration_tension: makeEntry(
      'configuration_tension',
      'Configuration tension',
      'Qualified Yogas and active Doshas or participant weaknesses coexist concurrently.',
      cfgTension
    ),
    dependency_tension: makeEntry(
      'dependency_tension',
      'Dependency tension',
      'Planetary state differs from its sign dispositor, Nakshatra lord, or collective cycle.',
      depTension
    ),
    compensated_constraint: makeEntry(
      'compensated_constraint',
      'Compensated constraint',
      'Alternative support or Neecha Bhanga compensation coexists with retained residual constraint.',
      compConstraint
    ),
    concentrated_conflict: makeEntry(
      'concentrated_conflict',
      'Concentrated conflict',
      'Multiple downstream conflict findings propagate from common root origins.',
      Array.from(new Set(topClusterCirs))
    ),
    distributed_conflict: makeEntry(
      'distributed_conflict',
      'Distributed conflict',
      'Distinct conflict mechanisms span multiple subjects and analytical layers independently.',
      distributedActive ? cirs : [],
      distributedActive
    ),
    foundational_tension: makeEntry(
      'foundational_tension',
      'Foundational tension',
      'Foundational chart pillars (Ascendant, Moon, Sun) carry non-trivial competing conditions.',
      foundationalTension
    ),
    methodological_divergence: makeEntry(
      'methodological_divergence',
      'Methodological divergence',
      'Framework-specific or convention-sensitive disagreements appear without premature resolution.',
      methodologicalDiv
    ),
  };

  const activeFingerprintIds = K07_NCS_FINGERPRINT_IDS.filter(
    (id) => fingerprints[id].active
  );

  return {
    schemaVersion: K07_NCS_SCHEMA_VERSION,
    chartIdHash,
    sourceInputFingerprint,
    fingerprints,
    activeFingerprintIds,
    countsSummary: {
      activeFingerprintsCount: activeFingerprintIds.length,
      totalFingerprintsDefined: 10,
    },
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 6. 7 Sensitivity Classes (§31) & Conflict Stability Matrix (§32)
// ============================================================================

function evaluateSensitivityAndStabilityMatrix(
  cirs: ConflictIntelligenceRecord[],
  k06: AnalyticalKernelK06StructuralResult
): {
  matrix: K07ConflictStabilityMatrix;
  robustnessByCirId: Map<string, K07RobustnessStatus>;
  sensitivityClassesByCirId: Map<string, K07SensitivityClassId[]>;
} {
  assertVerificationRecordRegistered('K07_CONFLICT_STABILITY_MATRIX');

  const scenarios = k06.natalStructuralSignature.robustnessProfile.sensitivity.scenarios;
  const minus5 = scenarios.find((s) => s.scenarioId === 'birth_minus_5m');
  const plus5 = scenarios.find((s) => s.scenarioId === 'birth_plus_5m');
  const nodeProbe = scenarios.find((s) => s.scenarioId === 'node_mean_vs_true_probe');
  const sandhiEntities = new Set(
    k06.natalStructuralSignature.robustnessProfile.sensitivity.sandhiBoundaryEntities
  );

  const countsBySensitivityClass = {} as Record<K07SensitivityClassId, number>;
  for (const sc of K07_SENSITIVITY_CLASS_IDS) countsBySensitivityClass[sc] = 0;

  const countsByRobustnessStatus: Record<K07RobustnessStatus, number> = {
    stable: 0,
    sensitive: 0,
    untested: 0,
    indeterminate: 0,
  };

  const robustnessByCirId = new Map<string, K07RobustnessStatus>();
  const sensitivityClassesByCirId = new Map<string, K07SensitivityClassId[]>();
  const rows: K07ConflictStabilityMatrixRow[] = [];

  for (const cir of cirs) {
    const classSet = new Set<K07SensitivityClassId>();

    if (cir.sensitivity.sandhiOrBoundaryRisk || cir.subjects.some((s) => sandhiEntities.has(s))) {
      classSet.add('boundary-sensitive');
    }
    if (
      cir.sensitivity.conventionSensitive ||
      cir.issueRegisterRefs.length > 0 ||
      cir.primaryConflictFamily === 'CF13'
    ) {
      classSet.add('convention-sensitive');
    }
    if (cir.relationshipClass === 'CR07' || cir.primaryConflictFamily === 'CF11') {
      classSet.add('method-sensitive');
    }
    if (
      cir.primaryConflictFamily === 'CF08' ||
      cir.primaryConflictFamily === 'CF06' ||
      cir.relationshipClass === 'CR05'
    ) {
      classSet.add('rule-sensitive');
    }
    if (
      cir.verification.propagatedTrust === 'provisional' ||
      cir.detectionStatus === 'indeterminate' ||
      cir.detectionStatus === 'provisional'
    ) {
      classSet.add('evidence-sensitive');
    }
    if (
      cir.primaryConflictFamily === 'CF10' ||
      cir.primaryConflictFamily === 'CF14' ||
      cir.relationshipClass === 'CR04'
    ) {
      classSet.add('context-sensitive');
    }

    const cirSubjects = new Set(cir.subjects);
    const hasScenarioFlip = (scen: typeof minus5): boolean => {
      if (!scen) return false;
      const classFlip = scen.classificationChanges.some(
        (ch) =>
          cirSubjects.has(ch.entity) &&
          (cir.primaryConflictFamily !== 'CF05' ||
            ch.metric === 'D9_sign' ||
            ch.metric === 'D10_sign' ||
            ch.metric === 'D1_sign' ||
            ch.metric === 'D1_house')
      );
      const structFlip =
        cir.primaryConflictFamily === 'CF09' &&
        scen.structuralChanges.some((st) => st.changed);
      return classFlip || structFlip;
    };

    const base: K07StabilityCellState =
      cir.detectionStatus === 'indeterminate' ? 'indeterminate' : 'present';

    const minus5Min: K07StabilityCellState = !minus5
      ? 'not_tested'
      : base === 'indeterminate'
      ? 'indeterminate'
      : hasScenarioFlip(minus5)
      ? 'absent'
      : 'present';

    const plus5Min: K07StabilityCellState = !plus5
      ? 'not_tested'
      : base === 'indeterminate'
      ? 'indeterminate'
      : hasScenarioFlip(plus5)
      ? 'absent'
      : 'present';

    let altRule: K07StabilityCellState;
    if (base === 'indeterminate' || cir.nonAstrologicallyReconcilable) {
      altRule = 'indeterminate';
    } else if (
      cir.relationshipClass === 'CR07' ||
      cir.issueRegisterRefs.length > 0 ||
      classSet.has('rule-sensitive') ||
      classSet.has('convention-sensitive') ||
      classSet.has('method-sensitive') ||
      hasScenarioFlip(nodeProbe)
    ) {
      altRule = 'absent';
    } else {
      altRule = 'present';
    }

    if (minus5Min === 'absent' || plus5Min === 'absent') {
      classSet.add('boundary-sensitive');
    }

    let robustnessStatus: K07RobustnessStatus;
    if (base === 'indeterminate' || cir.nonAstrologicallyReconcilable) {
      robustnessStatus = 'indeterminate';
    } else if (minus5Min === 'not_tested' && plus5Min === 'not_tested') {
      robustnessStatus = 'untested';
    } else if (
      minus5Min === 'absent' ||
      plus5Min === 'absent' ||
      altRule === 'absent' ||
      classSet.has('boundary-sensitive')
    ) {
      robustnessStatus = 'sensitive';
    } else {
      robustnessStatus = 'stable';
      if (classSet.size === 0) classSet.add('robust');
    }

    if (robustnessStatus === 'stable' && !classSet.has('robust')) {
      classSet.add('robust');
    }

    const classes = Array.from(classSet);
    for (const sc of classes) countsBySensitivityClass[sc] += 1;
    countsByRobustnessStatus[robustnessStatus] += 1;

    robustnessByCirId.set(cir.conflictId, robustnessStatus);
    sensitivityClassesByCirId.set(cir.conflictId, classes);

    rows.push({
      conflictId: cir.conflictId,
      propositionRef: cir.propositionRef,
      primaryConflictFamily: cir.primaryConflictFamily,
      subjects: cir.subjects,
      sensitivityClasses: classes,
      robustnessStatus,
      base,
      minus5Min,
      plus5Min,
      altRule,
      evidenceRationale: `Base=${base}, -5m=${minus5Min}, +5m=${plus5Min}, altRule=${altRule}; classes=[${classes.join(', ')}].`,
    });
  }

  return {
    matrix: {
      scenariosEvaluated: [
        'base',
        ...scenarios.map((s) => s.scenarioId),
        'alt_rule_or_convention',
      ],
      rows,
      countsBySensitivityClass,
      countsByRobustnessStatus,
    },
    robustnessByCirId,
    sensitivityClassesByCirId,
  };
}

// ============================================================================
// 7. Full Phase 7 Top-Level Entrypoint: evaluateK07ConflictIntelligence
// ============================================================================

export function evaluateK07ConflictIntelligence(
  k01: AnalyticalEvidenceRepository,
  k02: AnalyticalKernelK02StateResult,
  k03: AnalyticalKernelK03AuthorityResult,
  k04: K04RelationalIntelligenceResult,
  k05: AnalyticalKernelK05InteractionResult,
  k06: AnalyticalKernelK06StructuralResult,
  options: EvaluateK07ReconciliationOptions = {}
): AnalyticalKernelK07ConflictResult {
  const strictNonProvisional = options.strictNonProvisional === true;

  // Step 1: Run Phase 6 Detection, 10-Axis Alignment, CR01-CR09 Classification & Competing Math
  const phase6 = detectAndClassifyK07Conflicts(k01, k02, k03, k04, k05, k06, options);

  // Step 2: Evaluate K06 S15 Conflict Stability Matrix & 7 Sensitivity Classes
  const stability = evaluateSensitivityAndStabilityMatrix(phase6.cirRecords, k06);

  // Step 3: Conflict-Resolution Matrix (§21) + Reconciliation Execution (`RM01`–`RM08`, §24–§26, §41)
  const conflictResolutionMatrix: ConflictResolutionMatrixEntry[] = [];
  const reconciliationExecutionRecords: ReconciliationExecutionRecord[] = [];
  const cirRecords: ConflictIntelligenceRecord[] = [];

  const cirsByMechanism = {} as Record<K07ReconciliationMechanismId, string[]>;
  for (const mId of K07_RECONCILIATION_MECHANISM_IDS) cirsByMechanism[mId] = [];

  for (const rawCir of phase6.cirRecords) {
    const selection = selectMechanismForCir(rawCir, strictNonProvisional);
    const matrixEntry = buildMatrixEntry(
      rawCir,
      selection.mechanismId,
      selection.resolvabilityBand
    );
    conflictResolutionMatrix.push(matrixEntry);

    const { rer, resolvedStatus } = executeReconciliationForCir({
      cir: rawCir,
      mechanismId: selection.mechanismId,
      matrixEntry,
      strictNonProvisional,
      selectionReason: selection.reason,
    });
    reconciliationExecutionRecords.push(rer);
    cirsByMechanism[selection.mechanismId].push(rawCir.conflictId);

    const updatedRobustness =
      stability.robustnessByCirId.get(rawCir.conflictId) ?? rawCir.robustnessStatus;
    const updatedClasses =
      stability.sensitivityClassesByCirId.get(rawCir.conflictId) ?? rawCir.sensitivity.classes;

    const updatedCir: ConflictIntelligenceRecord = {
      ...rawCir,
      reconciliationRefs: [rer.id],
      reconciliationStatus: resolvedStatus,
      robustnessStatus: updatedRobustness,
      intensityVsSignificance: {
        ...rawCir.intensityVsSignificance,
        sensitivity: {
          ...rawCir.intensityVsSignificance.sensitivity,
          status: updatedRobustness,
          classes: updatedClasses,
        },
      },
      sensitivity: {
        ...rawCir.sensitivity,
        classes: updatedClasses,
      },
      envelope: {
        ...rawCir.envelope,
        executionStatus: rer.executionStatus,
        parentFindingIds: Array.from(
          new Set([...rawCir.envelope.parentFindingIds, rer.id])
        ),
        limitations: rawCir.envelope.limitations.filter(
          (l) => !l.includes('Phase 6 CIR: reconciliation deferred')
        ),
      },
    };
    cirRecords.push(updatedCir);
  }

  // Step 4: Residual Candidate Math Probes (§26)
  const residualCandidateProbes: K07ResidualCandidateMathResult[] = (
    options.residualCandidateProbes ?? []
  ).map((p) => computeResidualConflictMath(p));

  // Step 5: Conflict Dependency Graph Summary (§27–§29) & 10 NCS Fingerprints (§30)
  const conflictDependencyGraph = buildConflictDependencyGraphSummary(
    cirRecords,
    phase6.conflictDependencyLinks,
    phase6.countsSummary.blockedDependencyPropagationsCount ?? 0,
    phase6.countsSummary.cyclesDetectedAndBlockedCount ?? 0
  );
  const natalConflictSignature = buildNatalConflictSignature(
    cirRecords,
    conflictDependencyGraph,
    phase6.sourceInputFingerprint,
    phase6.chartIdHash
  );

  // Step 6: 4 Independent Status Axes (§33)
  const fourAxisStatusDistribution: K07FourAxisStatusDistribution = {
    detection: { established: 0, provisional: 0, suspected: 0, indeterminate: 0 },
    classification: { compatible: 0, contrasting: 0, competing: 0, contradictory: 0 },
    reconciliation: {
      resolved: 0,
      partially_reconciled: 0,
      unresolved: 0,
      not_required: 0,
    },
    robustness: { stable: 0, sensitive: 0, untested: 0, indeterminate: 0 },
  };
  for (const c of cirRecords) {
    fourAxisStatusDistribution.detection[c.detectionStatus] += 1;
    fourAxisStatusDistribution.classification[c.classificationSummary] += 1;
    if (c.reconciliationStatus !== 'pending_phase7_reconciliation') {
      fourAxisStatusDistribution.reconciliation[c.reconciliationStatus] += 1;
    }
    fourAxisStatusDistribution.robustness[c.robustnessStatus] += 1;
  }

  // Step 7: Rebuild summary lists against updated CIRs cleanly
  const unreconcilableComputationalDiscrepancies = cirRecords.filter(
    (c) => c.nonAstrologicallyReconcilable
  );

  const rerByConflictId = new Map(
    reconciliationExecutionRecords.map((r) => [r.conflictRef, r])
  );

  const mechanismsRepresented = K07_RECONCILIATION_MECHANISM_IDS.filter(
    (m) => cirsByMechanism[m].length > 0
  ).length;
  const mechanismCounts = {} as Record<K07ReconciliationMechanismId, number>;
  for (const m of K07_RECONCILIATION_MECHANISM_IDS) {
    mechanismCounts[m] = cirsByMechanism[m].length;
  }

  // Build compact Focused Consumption View
  const focusedConsumption: K07FocusedConsumptionView = {
    schemaVersion: K07_CIR_SCHEMA_VERSION,
    engineVersion: K07_ENGINE_VERSION,
    chartIdHash: phase6.chartIdHash,
    sourceInputFingerprint: phase6.sourceInputFingerprint,
    strictNonProvisional,
    activeNcsFingerprintIds: [...natalConflictSignature.activeFingerprintIds],
    fourAxisStatusDistribution,
    countsSummary: {
      totalCirs: cirRecords.length,
      totalRers: reconciliationExecutionRecords.length,
      familiesRepresented: phase6.countsSummary.familiesRepresented,
      relationshipClassesRepresented: phase6.countsSummary.relationshipClassesRepresented,
      mechanismsRepresented,
      unreconcilableComputationalCount: unreconcilableComputationalDiscrepancies.length,
      dependencyLinksCount: conflictDependencyGraph.links.length,
      clustersCount: conflictDependencyGraph.clusters.length,
      issueRegisterOpenCount: phase6.issueRegisterFindingsSummary.length,
    },
    mechanismCounts,
    issueRegisterOpenIds: phase6.issueRegisterFindingsSummary.map((i) => i.issueId),
    highlightConflicts: cirRecords.slice(0, 24).map((c) => ({
      conflictId: c.conflictId,
      primaryConflictFamily: c.primaryConflictFamily,
      relationshipClass: c.relationshipClass,
      mechanismId: rerByConflictId.get(c.conflictId)?.mechanismId ?? 'RM08',
      detectionStatus: c.detectionStatus,
      reconciliationStatus: c.reconciliationStatus,
      robustnessStatus: c.robustnessStatus,
      subjects: c.subjects,
      propositionRef: c.propositionRef,
      rerId: rerByConflictId.get(c.conflictId)?.id ?? '',
    })),
    empiricalStatus: 'not_validated',
  };

  return {
    engineVersion: K07_ENGINE_VERSION,
    cirSchemaVersion: K07_CIR_SCHEMA_VERSION,
    rerSchemaVersion: K07_RECONCILIATION_SCHEMA_VERSION,
    ncsSchemaVersion: K07_NCS_SCHEMA_VERSION,
    sourceInputFingerprint: phase6.sourceInputFingerprint,
    chartIdHash: phase6.chartIdHash,
    generatedAtUtc: phase6.generatedAtUtc,
    strictNonProvisional,
    cirRecords,
    cirsByFamily: phase6.cirsByFamily,
    cirsByRelationshipClass: phase6.cirsByRelationshipClass,
    cirsByMechanism,
    alignmentAssessments: phase6.alignmentAssessments,
    competingMathProfiles: phase6.competingMathProfiles,
    conflictResolutionMatrix,
    reconciliationExecutionRecords,
    residualCandidateProbes,
    conflictDependencyGraph,
    natalConflictSignature,
    conflictStabilityMatrix: stability.matrix,
    fourAxisStatusDistribution,
    unreconcilableComputationalDiscrepancies,
    issueRegisterFindingsSummary: phase6.issueRegisterFindingsSummary,
    focusedConsumption,
    countsSummary: {
      totalCirs: cirRecords.length,
      totalRers: reconciliationExecutionRecords.length,
      familiesRepresented: phase6.countsSummary.familiesRepresented,
      relationshipClassesRepresented: phase6.countsSummary.relationshipClassesRepresented,
      mechanismsRepresented,
      unreconcilableComputationalCount: unreconcilableComputationalDiscrepancies.length,
      dependencyLinksCount: conflictDependencyGraph.links.length,
      clustersCount: conflictDependencyGraph.clusters.length,
      competingMathProfilesCount: phase6.competingMathProfiles.length,
      issueRegisterCirsCount: phase6.countsSummary.issueRegisterCirsCount,
    },
    epistemicGuarantees: {
      mutatedK01Repository: false,
      mutatedK02State: false,
      mutatedK03Authority: false,
      mutatedK04Relational: false,
      mutatedK05Interaction: false,
      mutatedK06Structural: false,
      forbidsMaxStrengthOrRankOverride: true,
      computationalDiscrepanciesBlockedFromAstrologicalReconciliation: true,
      indeterminateNeverTreatedAsContradiction: true,
      qualitativeClassificationsAvoidUncalibratedThresholds: true,
      package04IssuesRemainExplicitlyOpen: true,
      conflictSeverityIndexComputed: false,
      incompatibleUnitSummationBlocked: true,
      directContradictionRequiresAlignedProposition: true,
      empiricalStatus: 'not_validated',
    },
    empiricalStatus: 'not_validated',
  };
}
