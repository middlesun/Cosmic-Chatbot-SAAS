/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q02 Phase 3
 * Evidence Dependability & Dual Views (§§55–57),
 * Isolated Experimental Composite PHI Model Laboratory (§§51–53),
 * and Comparative Planetary Intelligence & Contribution Tracing (§§58–60).
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K07 / Q01 / Q02.
 * All outputs strictly maintain `empiricalStatus: 'not_validated'`.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import {
  evaluateQ01Completeness,
  evaluateQ01Dependability,
  type CompletenessInputItem,
  type DependabilityChannelInput,
} from './q01CompletenessAndDependability';
import { buildQuantitativeIndicatorRecord } from './q01Normalization';
import {
  evaluateQ01Ranking,
  traceQ01Contribution,
  type Q01RankingCandidateEntity,
} from './q01RankingAndTracing';
import {
  buildQ01DeterministicRecordId,
  isForbiddenQ01WeightingPattern,
  registerQ01CardinalizationPolicy,
} from './q01Registry';
import { runQ01SensitivitySuite } from './q01Sensitivity';
import {
  Q01AuthorityMultiplierError,
  Q01NonFabricationError,
  Q01ScaleCompatibilityError,
  Q01UsagePolicyBlockedError,
  isAuthorityClassificationToken,
  type Q01AggregationMethodId,
  type Q01CardinalizationPolicy,
  type Q01CompletenessProfile,
  type Q01ContributionTrace,
  type Q01DependabilityProfile,
  type Q01GatingAuditRecord,
  type Q01MeasurementProperty,
  type Q01MeasurementState,
  type Q01NormalizationMethodId,
  type Q01PrerequisiteState,
  type Q01RankingResult,
  type Q01SensitivityScenarioRecord,
  type Q01UsagePolicyTier,
  type Q01WeightingPolicyId,
  type QuantitativeIndicatorRecord,
} from './q01Types';
import {
  aggregateQ01Dimension,
  resolveQ01ExplicitWeights,
} from './q01WeightingAndAggregation';
import { evaluateRuleMathModel } from './ruleRegistry';
import { evaluateQ02IntrinsicDimensions } from './q02IntrinsicDimensions';
import { evaluateQ02Phase2RelationalAndModification } from './q02ModificationAndChannels';
import {
  evaluateQ02FingerprintsAndOverlays,
  type Q02FingerprintsAndOverlaysResult,
} from './q02FingerprintsAndOverlays';
import {
  evaluateQ02NodalIntelligence,
  type Q02NodalIntelligenceResult,
} from './q02NodalIntelligence';
import {
  Q02_CLASSICAL_PLANETS,
  Q02_DIMENSION_IDS,
  Q02_DIMENSION_TO_Q01_DIM_ID,
  Q02_DIMENSION_TO_Q01_PROPERTY,
  Q02_ENGINE_VERSION,
  Q02_PHI_IMD_ID,
  type Q02ClassicalPlanet,
  type Q02DimensionId,
  type Q02IntrinsicDimensionsEvaluationResult,
  type Q02Phase2RelationalAndModificationResult,
} from './q02Types';
import type { EvidenceEntityRef, PropagatedTrustLevel } from './types';

function cleanZero(val: number): number {
  return Object.is(val, -0) ? 0 : val;
}

function round6(val: number): number {
  return cleanZero(Math.round(val * 1_000_000) / 1_000_000);
}

function deepClone<T>(obj: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(obj);
  }
  return JSON.parse(JSON.stringify(obj)) as T;
}

// ============================================================================
// 1. §§55–57: Evidence Dependability & Strict/Comprehensive Dual Views
// ============================================================================

export interface Q02PlanetDualViewAndDependabilityEntry {
  planet: Q02ClassicalPlanet;
  strictCompleteness: Q01CompletenessProfile;
  comprehensiveCompleteness: Q01CompletenessProfile;
  strictDependability: Q01DependabilityProfile;
  comprehensiveDependability: Q01DependabilityProfile;
  sensitivityScenarios: Q01SensitivityScenarioRecord[];
  strictVsComprehensiveChanges: Array<{
    indicatorKey: string;
    strictState: Q01MeasurementState;
    comprehensiveState: Q01MeasurementState;
    strictNormalizedValue: number | null;
    comprehensiveNormalizedValue: number | null;
    measuredMagnitudePreservedIdentical: boolean;
  }>;
  dependabilityDoesNotMutateMagnitude: boolean;
}

export interface Q02DualViewsAndDependabilityResult {
  engineVersion: typeof Q02_ENGINE_VERSION;
  phiIndexId: typeof Q02_PHI_IMD_ID;
  canonicalCompositePhi: null;
  compositeAuthorized: false;
  sourceChartFingerprint: string;
  sharedCanonicalEvidencePreserved: boolean;
  strictView: {
    strictNonProvisional: true;
    intrinsic: Q02IntrinsicDimensionsEvaluationResult;
    phase2: Q02Phase2RelationalAndModificationResult;
    fingerprintsAndOverlays: Q02FingerprintsAndOverlaysResult;
    nodal: Q02NodalIntelligenceResult;
  };
  comprehensiveView: {
    strictNonProvisional: false;
    intrinsic: Q02IntrinsicDimensionsEvaluationResult;
    phase2: Q02Phase2RelationalAndModificationResult;
    fingerprintsAndOverlays: Q02FingerprintsAndOverlaysResult;
    nodal: Q02NodalIntelligenceResult;
  };
  byPlanet: Record<Q02ClassicalPlanet, Q02PlanetDualViewAndDependabilityEntry>;
  empiricalStatus: 'not_validated';
}

export interface EvaluateQ02DualViewsParams {
  bundle: AnalyticalKernelK01ToK07Bundle;
  usagePolicyTier?: Q01UsagePolicyTier;
  includePairClassifications?: boolean;
  strictIntrinsic?: Q02IntrinsicDimensionsEvaluationResult;
  comprehensiveIntrinsic?: Q02IntrinsicDimensionsEvaluationResult;
  strictPhase2?: Q02Phase2RelationalAndModificationResult;
  comprehensivePhase2?: Q02Phase2RelationalAndModificationResult;
  /**
   * Future Q08-ready birth-time scenario inputs per planet (-5m/+5m etc.).
   */
  birthTimeScenarioInputs?: Partial<
    Record<
      Q02ClassicalPlanet,
      ReadonlyArray<{
        variantKey: 'birth_minus_5m' | 'birth_plus_5m';
        value: number;
        rankChanged?: boolean;
      }>
    >
  >;
  nodeConventionProbe?: {
    meanNodeValue: number;
    trueNodeValue: number;
    rankChanged?: boolean;
  };
  includePairClassifications?: boolean;
}

function buildCompletenessItemsForPlanet(
  planet: Q02ClassicalPlanet,
  intrinsic: Q02IntrinsicDimensionsEvaluationResult,
  phase2: Q02Phase2RelationalAndModificationResult
): CompletenessInputItem[] {
  const pInt = intrinsic.byPlanet[planet];
  const d4 = phase2.phD04ByPlanet[planet];
  const d5 = phase2.phD05ByPlanet[planet];

  const items: CompletenessInputItem[] = [
    {
      id: 'PH-D01',
      measurementState: pInt.intrinsicCapacity.dimensionRecord.measurementState,
      mandatory: true,
      optionalRedistributable: false,
    },
    {
      id: 'PH-D02',
      measurementState: pInt.positionalIntegrity.dimensionRecord.measurementState,
      mandatory: true,
      optionalRedistributable: false,
    },
    {
      id: 'PH-D03',
      measurementState: pInt.operatingCondition.dimensionRecord.measurementState,
      mandatory: true,
      optionalRedistributable: false,
    },
    {
      id: 'PH-D04',
      measurementState: d4.dimensionRecord.measurementState,
      mandatory: false,
      optionalRedistributable: false,
    },
    {
      id: 'PH-D05',
      measurementState: d5.dimensionRecord.measurementState,
      mandatory: false,
      optionalRedistributable: false,
    },
  ];

  // Also include key indicator coverage items when inspecting strict vs comprehensive
  for (const ind of [...pInt.allIndicators, ...d4.indicatorRecords, ...d5.indicatorRecords]) {
    items.push({
      id: `ind:${ind.indicatorKey}`,
      measurementState: ind.measurementState,
      mandatory: false,
      optionalRedistributable: true,
    });
  }

  return items;
}

function buildDependabilityChannelsForPlanet(
  planet: Q02ClassicalPlanet,
  intrinsic: Q02IntrinsicDimensionsEvaluationResult,
  phase2: Q02Phase2RelationalAndModificationResult
): DependabilityChannelInput[] {
  const pInt = intrinsic.byPlanet[planet];
  const d4 = phase2.phD04ByPlanet[planet];
  const d5 = phase2.phD05ByPlanet[planet];

  const trustToScore = (t: PropagatedTrustLevel): number =>
    t === 'usable' ? 1.0 : t === 'provisional' ? 0.55 : 0.0;

  return [
    {
      id: 'PH-D01',
      role: 'mandatory_prerequisite',
      dependabilityScore: trustToScore(pInt.intrinsicCapacity.dimensionRecord.trustCeiling),
      trustCeiling: pInt.intrinsicCapacity.dimensionRecord.trustCeiling,
      usable: pInt.intrinsicCapacity.dimensionRecord.trustCeiling !== 'blocked',
    },
    {
      id: 'PH-D02',
      role: 'mandatory_prerequisite',
      dependabilityScore: trustToScore(pInt.positionalIntegrity.dimensionRecord.trustCeiling),
      trustCeiling: pInt.positionalIntegrity.dimensionRecord.trustCeiling,
      usable: pInt.positionalIntegrity.dimensionRecord.trustCeiling !== 'blocked',
    },
    {
      id: 'PH-D03',
      role: 'complementary',
      dependabilityScore: trustToScore(pInt.operatingCondition.dimensionRecord.trustCeiling),
      trustCeiling: pInt.operatingCondition.dimensionRecord.trustCeiling,
      usable: pInt.operatingCondition.dimensionRecord.trustCeiling !== 'blocked',
    },
    {
      id: 'PH-D04',
      role: 'complementary',
      dependabilityScore: trustToScore(d4.dimensionRecord.trustCeiling),
      trustCeiling: d4.dimensionRecord.trustCeiling,
      usable: d4.dimensionRecord.trustCeiling !== 'blocked',
    },
    {
      id: 'PH-D05',
      role: 'complementary',
      dependabilityScore: trustToScore(d5.dimensionRecord.trustCeiling),
      trustCeiling: d5.dimensionRecord.trustCeiling,
      usable: d5.dimensionRecord.trustCeiling !== 'blocked',
    },
  ];
}

export function evaluateQ02DualViewsAndDependability(
  params: EvaluateQ02DualViewsParams
): Q02DualViewsAndDependabilityResult {
  const {
    bundle,
    usagePolicyTier = 'analytical',
    birthTimeScenarioInputs,
    nodeConventionProbe,
    includePairClassifications = true,
  } = params;

  const strictIntrinsic =
    params.strictIntrinsic ??
    evaluateQ02IntrinsicDimensions({
      bundle,
      usagePolicyTier,
      strictNonProvisional: true,
      includePairClassifications,
    });
  const comprehensiveIntrinsic =
    params.comprehensiveIntrinsic ??
    evaluateQ02IntrinsicDimensions({
      bundle,
      usagePolicyTier,
      strictNonProvisional: false,
      includePairClassifications,
    });

  const strictPhase2 =
    params.strictPhase2 ??
    evaluateQ02Phase2RelationalAndModification({
      bundle,
      usagePolicyTier,
      strictNonProvisional: true,
      includePairClassifications,
    });
  const comprehensivePhase2 =
    params.comprehensivePhase2 ??
    evaluateQ02Phase2RelationalAndModification({
      bundle,
      usagePolicyTier,
      strictNonProvisional: false,
      includePairClassifications,
    });

  const strictNodal = evaluateQ02NodalIntelligence({
    bundle,
    usagePolicyTier,
    strictNonProvisional: true,
    includePairClassifications,
    nodeConventionProbe,
  });
  const comprehensiveNodal = evaluateQ02NodalIntelligence({
    bundle,
    usagePolicyTier,
    strictNonProvisional: false,
    includePairClassifications,
    nodeConventionProbe,
  });

  const strictFingerprints = evaluateQ02FingerprintsAndOverlays({
    bundle,
    q02Intrinsic: strictIntrinsic,
    q02Phase2: strictPhase2,
    nodalResult: strictNodal,
  });
  const comprehensiveFingerprints = evaluateQ02FingerprintsAndOverlays({
    bundle,
    q02Intrinsic: comprehensiveIntrinsic,
    q02Phase2: comprehensivePhase2,
    nodalResult: comprehensiveNodal,
  });

  const byPlanet = {} as Record<
    Q02ClassicalPlanet,
    Q02PlanetDualViewAndDependabilityEntry
  >;

  const peerRatios: Record<string, number> = {};
  for (const p of Q02_CLASSICAL_PLANETS) {
    const r =
      comprehensiveIntrinsic.byPlanet[p].intrinsicCapacity.shadbala.bphs6_5Evaluation
        .canonicalUncappedRatio;
    if (typeof r === 'number' && Number.isFinite(r)) {
      peerRatios[p] = r;
    }
  }

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const entityId = `planet:${planet}`;
    const sInt = strictIntrinsic.byPlanet[planet];
    const cInt = comprehensiveIntrinsic.byPlanet[planet];
    const sD4 = strictPhase2.phD04ByPlanet[planet];
    const cD4 = comprehensivePhase2.phD04ByPlanet[planet];
    const sD5 = strictPhase2.phD05ByPlanet[planet];
    const cD5 = comprehensivePhase2.phD05ByPlanet[planet];

    const strictAll = [...sInt.allIndicators, ...sD4.indicatorRecords, ...sD5.indicatorRecords];
    const compAll = [...cInt.allIndicators, ...cD4.indicatorRecords, ...cD5.indicatorRecords];

    const strictEvidenceIds = Array.from(
      new Set(strictAll.flatMap((i) => i.sourceEvidenceIds))
    );
    const compEvidenceIds = Array.from(
      new Set(compAll.flatMap((i) => i.sourceEvidenceIds))
    );

    const strictComp = evaluateQ01Completeness({
      indexId: Q02_PHI_IMD_ID,
      entityId,
      items: buildCompletenessItemsForPlanet(planet, strictIntrinsic, strictPhase2),
      strictNonProvisional: true,
    });
    const compComp = evaluateQ01Completeness({
      indexId: Q02_PHI_IMD_ID,
      entityId,
      items: buildCompletenessItemsForPlanet(planet, comprehensiveIntrinsic, comprehensivePhase2),
      strictNonProvisional: false,
    });

    const ratioInd = cInt.intrinsicCapacity.indicatorRecords.find(
      (i) => i.indicatorKey === 'shadbala_requirement_ratio_canonical'
    );
    const baselineVal =
      cInt.intrinsicCapacity.shadbala.bphs6_5Evaluation.canonicalUncappedRatio;
    const sunRawRupas =
      planet === 'Sun'
        ? cInt.intrinsicCapacity.shadbala.bphs6_5Evaluation.totalRupas ?? undefined
        : undefined;
    const moonStrictZero =
      planet === 'Moon'
        ? sInt.intrinsicCapacity.shadbala.bphs6_5Evaluation.canonicalUncappedRatio ?? undefined
        : undefined;
    const moonFull =
      planet === 'Moon'
        ? cInt.intrinsicCapacity.shadbala.bphs6_5Evaluation.canonicalUncappedRatio ?? undefined
        : undefined;

    const sensitivityScenarios = runQ01SensitivitySuite({
      indexId: Q02_PHI_IMD_ID,
      entityId,
      property: 'capacity',
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      dimensionType: 'compensatory',
      baselineIndicators: ratioInd ? [ratioInd] : [],
      baselineValue: baselineVal,
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W01',
      explicitDeclarationRationale: 'Q02 Phase 3 QS01-QS06 sensitivity probe (single-indicator capacity anchor)',
      usagePolicyTier,
      passFailThreshold: 1.0,
      k01Repo: bundle.k01Repository,
      scenarios: ['QS01', 'QS02', 'QS03', 'QS04', 'QS05', 'QS06'],
      birthWindowVariantValues: birthTimeScenarioInputs?.[planet],
      lunarNodeConventionVariant: nodeConventionProbe,
      methodologicalDivergenceProbe:
        planet === 'Sun' && typeof sunRawRupas === 'number'
          ? { sunRawRupas, sunThresholds: [5.0, 6.5], passFailCutoff: 1.0 }
          : planet === 'Moon' &&
            typeof moonFull === 'number' &&
            typeof moonStrictZero === 'number'
          ? {
              moonCheshtaAyanaPakshaValue: moonFull,
              moonCheshtaStrictZeroValue: moonStrictZero,
              passFailCutoff: 1.0,
            }
          : undefined,
      comparisonPeerValues: peerRatios,
    });

    const strictDep = evaluateQ01Dependability({
      indexId: Q02_PHI_IMD_ID,
      entityId,
      k01Repo: bundle.k01Repository,
      evidenceIds: strictEvidenceIds,
      completeness: strictComp,
      channels: buildDependabilityChannelsForPlanet(planet, strictIntrinsic, strictPhase2),
      independenceAudit: sInt.intrinsicCapacity.independenceAudit,
      sensitivityScenarios,
    });
    const compDep = evaluateQ01Dependability({
      indexId: Q02_PHI_IMD_ID,
      entityId,
      k01Repo: bundle.k01Repository,
      evidenceIds: compEvidenceIds,
      completeness: compComp,
      channels: buildDependabilityChannelsForPlanet(planet, comprehensiveIntrinsic, comprehensivePhase2),
      independenceAudit: cInt.intrinsicCapacity.independenceAudit,
      sensitivityScenarios,
    });

    // Verify PHL18: dependability never scales or mutates measured magnitudes
    const strictByKey = new Map(strictAll.map((i) => [i.indicatorKey, i]));
    const compByKey = new Map(compAll.map((i) => [i.indicatorKey, i]));
    const strictVsComprehensiveChanges: Q02PlanetDualViewAndDependabilityEntry['strictVsComprehensiveChanges'] =
      [];
    let magnitudeInvariant = true;

    for (const [k, cInd] of compByKey.entries()) {
      const sInd = strictByKey.get(k);
      const sState = sInd?.measurementState ?? 'missing';
      const cState = cInd.measurementState;
      const sNorm = sInd?.normalizedValue ?? null;
      const cNorm = cInd.normalizedValue ?? null;
      const bothPresent =
        sNorm !== null &&
        cNorm !== null &&
        (sState === 'measured' || sState === 'provisional') &&
        (cState === 'measured' || cState === 'provisional');
      const identical = !bothPresent || Math.abs(sNorm - cNorm) <= 1e-6;
      if (!identical) magnitudeInvariant = false;

      if (sState !== cState || sNorm !== cNorm) {
        strictVsComprehensiveChanges.push({
          indicatorKey: k,
          strictState: sState,
          comprehensiveState: cState,
          strictNormalizedValue: sNorm,
          comprehensiveNormalizedValue: cNorm,
          measuredMagnitudePreservedIdentical: identical,
        });
      }
    }

    byPlanet[planet] = {
      planet,
      strictCompleteness: strictComp,
      comprehensiveCompleteness: compComp,
      strictDependability: strictDep,
      comprehensiveDependability: compDep,
      sensitivityScenarios,
      strictVsComprehensiveChanges,
      dependabilityDoesNotMutateMagnitude:
        magnitudeInvariant &&
        strictDep.axes.empiricalValidationReadiness === 0 &&
        compDep.axes.empiricalValidationReadiness === 0,
    };
  }

  const sharedCanonicalEvidencePreserved =
    strictIntrinsic.indexId === comprehensiveIntrinsic.indexId &&
    strictPhase2.indexId === comprehensivePhase2.indexId &&
    bundle.k01Repository.natalEvidence.length > 0;

  return {
    engineVersion: Q02_ENGINE_VERSION,
    phiIndexId: Q02_PHI_IMD_ID,
    canonicalCompositePhi: null,
    compositeAuthorized: false,
    sourceChartFingerprint: bundle.sourceInputFingerprint,
    sharedCanonicalEvidencePreserved,
    strictView: {
      strictNonProvisional: true,
      intrinsic: strictIntrinsic,
      phase2: strictPhase2,
      fingerprintsAndOverlays: strictFingerprints,
      nodal: strictNodal,
    },
    comprehensiveView: {
      strictNonProvisional: false,
      intrinsic: comprehensiveIntrinsic,
      phase2: comprehensivePhase2,
      fingerprintsAndOverlays: comprehensiveFingerprints,
      nodal: comprehensiveNodal,
    },
    byPlanet,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 2. §§51–53: Isolated Experimental Composite PHI Model Laboratory
// ============================================================================

export type Q02ExperimentalAggregationPolicyId = 'A01' | 'A02' | 'A03' | 'A05' | 'A08';

export interface Q02ExperimentalPolicyInput {
  policyId: string;
  label: string;
  usagePolicyTier: Q01UsagePolicyTier;
  eligibleDimensions: readonly Q02DimensionId[];
  requiredIndicators?: readonly string[];
  normalizationPolicies?: Readonly<Record<string, Q01NormalizationMethodId>>;
  /**
   * Required when PH-D02 (ordinal D1 dignity) or PH-D05 (ordinal D9 dignity) enters a scalar composite,
   * unless `excludeOrdinalDignityIndicators` is explicitly set true.
   */
  cardinalizationPolicies?: Readonly<Record<string, Q01CardinalizationPolicy>>;
  excludeOrdinalDignityIndicators?: boolean;
  aggregationMethodId: Q02ExperimentalAggregationPolicyId;
  weightingPolicyId?: Q01WeightingPolicyId | string | null;
  explicitWeights?: Readonly<Record<string, number>> | null;
  explicitDeclarationRationale?: string;
  missingDataPolicy: 'block_if_missing' | 'redistribute_optional_only' | 'exclude_optional';
  conditionalPrerequisites?: readonly Q01PrerequisiteState[];
  conditionalSubAggregationMethodId?: 'A01' | 'A02' | 'A03' | 'A04';
  vetoThreshold?: number;
  calibrationEvidenceId?: string | null;
  strictNonProvisional?: boolean;
  /**
   * Optional diagnostic override allowing PH-D01 experimental partial [Vim, BAV] averaging
   * when canonical Shadbala is missing. Default false (fail-closed per DEV08-A).
   */
  allowDiagnosticPartialPhD01WithoutShadbala?: boolean;
}

export interface Q02ExperimentalPlanetEvaluation {
  planet: Q02ClassicalPlanet;
  entityId: string;
  experimental: true;
  empiricalStatus: 'not_validated';
  canonicalCompositePhi: null;
  experimentalCompositeValue: number | null;
  measurementState: Q01MeasurementState;
  dimensionExperimentalInputs: Partial<Record<Q02DimensionId, number | null>>;
  resolvedWeights: Record<string, number> | null;
  blockedReason: string | null;
  underlyingProfilePreserved: true;
  baselineMutated: false;
  formulaTrace: string;
}

export interface Q02ExperimentalPolicyEvaluationResult {
  status: 'evaluated' | 'rejected';
  policyId: string;
  label: string;
  experimental: true;
  empiricalStatus: 'not_validated';
  canonicalCompositePhi: null;
  compositeAuthorized: false;
  usagePolicyTier: Q01UsagePolicyTier;
  aggregationMethodId: Q02ExperimentalAggregationPolicyId;
  weightingPolicyId: string | null;
  byPlanet: Record<Q02ClassicalPlanet, Q02ExperimentalPlanetEvaluation>;
  rejectionReason: string | null;
  rejectionErrorName: string | null;
  baselineMutated: false;
  underlyingProfilePreserved: true;
}

export interface EvaluateQ02ExperimentalPolicyParams {
  policy: Q02ExperimentalPolicyInput;
  q02Intrinsic: Q02IntrinsicDimensionsEvaluationResult;
  q02Phase2: Q02Phase2RelationalAndModificationResult;
  /**
   * Default true (fail-closed throws typed Q01 errors on policy violations).
   * Pass false to capture structured rejection details without throwing.
   */
  throwOnRejection?: boolean;
}

function validateExperimentalPolicyOrThrow(policy: Q02ExperimentalPolicyInput): void {
  if (!policy.policyId.trim()) {
    throw new Q01NonFabricationError('Experimental policyId must be non-empty.');
  }

  // Strictly block consumer / empirically_supported / analytical tiers for experimental composite lab
  if (
    policy.usagePolicyTier !== 'experimental' &&
    policy.usagePolicyTier !== 'diagnostic'
  ) {
    throw new Q01UsagePolicyBlockedError(
      policy.policyId,
      policy.usagePolicyTier,
      'not_validated',
      `PHL21 / PH-A23 block: Experimental composite PHI lab "${policy.policyId}" permits strictly usagePolicyTier="experimental" or "diagnostic" (received "${policy.usagePolicyTier}"). Canonical production PHI remains null.`
    );
  }

  const allowedAggs = new Set<Q02ExperimentalAggregationPolicyId>([
    'A01',
    'A02',
    'A03',
    'A05',
    'A08',
  ]);
  if (!allowedAggs.has(policy.aggregationMethodId)) {
    throw new Q01ScaleCompatibilityError(
      'QI04',
      'ratio',
      `Experimental PHI lab supports candidate aggregation policies [A01, A02, A03, A05, A08]; received "${policy.aggregationMethodId}".`
    );
  }

  if (!policy.eligibleDimensions || policy.eligibleDimensions.length === 0) {
    throw new Q01NonFabricationError(
      `Experimental policy "${policy.policyId}" requires at least one eligibleDimension.`
    );
  }

  // Check forbidden weighting / authority keys
  if (policy.weightingPolicyId) {
    if (isAuthorityClassificationToken(policy.weightingPolicyId)) {
      throw new Q01AuthorityMultiplierError(policy.weightingPolicyId);
    }
    if (isForbiddenQ01WeightingPattern(policy.weightingPolicyId)) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        `Forbidden weightingPolicyId "${policy.weightingPolicyId}" in experimental policy "${policy.policyId}".`
      );
    }
  }
  if (policy.explicitWeights) {
    for (const [k, v] of Object.entries(policy.explicitWeights)) {
      if (isAuthorityClassificationToken(k)) {
        throw new Q01AuthorityMultiplierError(k);
      }
      if (isForbiddenQ01WeightingPattern(k) || !Number.isFinite(v) || v < 0) {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          'ratio',
          `Invalid explicitWeight "${k}=${String(v)}" in experimental policy "${policy.policyId}".`
        );
      }
    }
  }

  // Scalar rollups involving ordinal dimensions (PH-D02 / PH-D05) require explicit registered cardinalization policies
  const isScalarComposite = policy.aggregationMethodId !== 'A08';
  if (isScalarComposite && !policy.excludeOrdinalDignityIndicators) {
    for (const dimId of policy.eligibleDimensions) {
      if (dimId === 'PH-D02' || dimId === 'PH-D05') {
        const expectedKeys =
          dimId === 'PH-D02'
            ? ['PH-D02', 'd1_rashi_dignity_ordinal']
            : ['PH-D05', 'd9_dignity_ordinal'];
        const cardPol = expectedKeys
          .map((k) => policy.cardinalizationPolicies?.[k])
          .find((p): p is Q01CardinalizationPolicy => Boolean(p));

        if (!cardPol) {
          throw new Q01ScaleCompatibilityError(
            'QI04',
            'ordinal',
            `QI04 / PHL08 violation in experimental policy "${policy.policyId}": ordinal dimension "${dimId}" cannot enter scalar composite "${policy.aggregationMethodId}" without an explicit approved Q01CardinalizationPolicy.`
          );
        }
        registerQ01CardinalizationPolicy(cardPol);
      }
    }
  }

  // Validate explicit weighting policy (NEVER silently default equal weights)
  if (policy.aggregationMethodId === 'A01' || policy.aggregationMethodId === 'A02' || (policy.aggregationMethodId === 'A05' && (policy.conditionalSubAggregationMethodId === 'A01' || policy.conditionalSubAggregationMethodId === 'A02'))) {
    resolveQ01ExplicitWeights({
      weightingPolicyId: policy.weightingPolicyId,
      itemKeys: policy.eligibleDimensions,
      explicitWeights: policy.explicitWeights,
      usagePolicyTier: policy.usagePolicyTier,
      explicitDeclarationRationale: policy.explicitDeclarationRationale,
      calibrationEvidenceId: policy.calibrationEvidenceId,
    });
  } else if (policy.weightingPolicyId) {
    resolveQ01ExplicitWeights({
      weightingPolicyId: policy.weightingPolicyId,
      itemKeys: policy.eligibleDimensions,
      explicitWeights: policy.explicitWeights,
      usagePolicyTier: policy.usagePolicyTier,
      explicitDeclarationRationale: policy.explicitDeclarationRationale,
      calibrationEvidenceId: policy.calibrationEvidenceId,
    });
  }
}

function extractExperimentalDimensionScalar(params: {
  planet: Q02ClassicalPlanet;
  dimId: Q02DimensionId;
  policy: Q02ExperimentalPolicyInput;
  q02Intrinsic: Q02IntrinsicDimensionsEvaluationResult;
  q02Phase2: Q02Phase2RelationalAndModificationResult;
}): { value: number | null; state: Q01MeasurementState } {
  const { planet, dimId, policy, q02Intrinsic, q02Phase2 } = params;
  const pInt = deepClone(q02Intrinsic.byPlanet[planet]);
  const d4 = deepClone(q02Phase2.phD04ByPlanet[planet]);
  const d5 = deepClone(q02Phase2.phD05ByPlanet[planet]);
  const strict = Boolean(policy.strictNonProvisional);

  const isUsable = (s: Q01MeasurementState) =>
    s === 'measured' || (!strict && s === 'provisional');

  if (dimId === 'PH-D01') {
    const sb = pInt.intrinsicCapacity.shadbala.bphs6_5Evaluation.canonicalUncappedRatio;
    const vim = pInt.intrinsicCapacity.vimshopaka.normalizedRatio;
    const bavBindus = pInt.intrinsicCapacity.ashtakavargaBav.natalSignBindus;
    const bavUnit = bavBindus !== null ? round6(bavBindus / 8) : null;
    const st = pInt.intrinsicCapacity.dimensionRecord.measurementState;
    if ((sb === null || !Number.isFinite(sb)) && !policy.allowDiagnosticPartialPhD01WithoutShadbala) {
      return { value: null, state: 'missing' };
    }
    const candidates = [
      sb !== null ? Math.min(1.5, sb) / 1.5 : null,
      vim,
      bavUnit,
    ].filter((x): x is number => x !== null && Number.isFinite(x));
    if (!isUsable(st) || candidates.length === 0) return { value: null, state: st };
    return {
      value: Math.max(0, Math.min(1, round6(candidates.reduce((a, b) => a + b, 0) / candidates.length))),
      state: st,
    };
  }

  if (dimId === 'PH-D02') {
    const st = pInt.positionalIntegrity.dimensionRecord.measurementState;
    if (!policy.excludeOrdinalDignityIndicators) {
      const cardPol =
        policy.cardinalizationPolicies?.['d1_rashi_dignity_ordinal'] ??
        policy.cardinalizationPolicies?.['PH-D02'];
      const rank = pInt.positionalIntegrity.d1Dignity.ordinalRank;
      const label = pInt.positionalIntegrity.d1Dignity.label;
      if (cardPol && rank !== null) {
        const mapped =
          (label && cardPol.levelMapping[label.toLowerCase()]) ??
          cardPol.levelMapping[String(rank)] ??
          round6((rank - 1) / 8);
        return { value: Math.max(0, Math.min(1, round6(mapped))), state: st };
      }
    }
    // Non-ordinal proximity average when excludeOrdinalDignityIndicators=true
    const prox = pInt.positionalIntegrity.indicatorRecords
      .filter((i) => i.scale.scaleType !== 'ordinal' && i.normalizedValue !== null)
      .map((i) => i.normalizedValue as number);
    if (!isUsable(st) || prox.length === 0) return { value: null, state: 'missing' };
    return {
      value: round6(prox.reduce((a, b) => a + b, 0) / prox.length),
      state: st,
    };
  }

  if (dimId === 'PH-D03') {
    const st = pInt.operatingCondition.dimensionRecord.measurementState;
    if (!isUsable(st)) return { value: null, state: st };
    const isCombust = pInt.operatingCondition.combustion.isCombust === true;
    const warLoser =
      pInt.operatingCondition.grahaYuddha.inGrahaYuddha === true &&
      pInt.operatingCondition.grahaYuddha.role === 'loser';
    const score = isCombust && warLoser ? 0.2 : isCombust || warLoser ? 0.45 : 0.9;
    return { value: score, state: st };
  }

  if (dimId === 'PH-D04') {
    const st = d4.dimensionRecord.measurementState;
    const hasRelationalContext =
      d4.directSignDispositor.subject !== null ||
      d4.transmissions.length > 0 ||
      d4.parivartanaPartners.length > 0;
    if (!isUsable(st) && !(!strict && hasRelationalContext)) {
      return { value: null, state: st };
    }
    const maitri = d4.directSignDispositor.maitriSignedValue;
    const reinforcingCount = d4.transmissions.filter(
      (t) =>
        t.qualificationState === 'true' &&
        (t.dependencyRole === 'reinforcing' || t.dependencyRole === 'compensating')
    ).length;
    const base =
      maitri !== null
        ? round6((maitri + 1) / 2)
        : round6(Math.min(0.85, 0.55 + reinforcingCount * 0.08 - (d4.inTarjanCycle ? 0.1 : 0)));
    const parivartanaBoost = d4.parivartanaPartners.length > 0 ? 0.1 : 0;
    return {
      value: Math.min(1, round6(base + parivartanaBoost)),
      state: isUsable(st) ? st : 'provisional',
    };
  }

  // PH-D05
  const st = d5.dimensionRecord.measurementState;
  if (!isUsable(st)) return { value: null, state: st };
  if (!policy.excludeOrdinalDignityIndicators) {
    const cardPol =
      policy.cardinalizationPolicies?.['d9_dignity_ordinal'] ??
      policy.cardinalizationPolicies?.['PH-D05'];
    const rank = d5.d9Summary.ordinalRank;
    const label = d5.d9Summary.dignityClass;
    if (cardPol && rank !== null) {
      const mapped =
        (label && cardPol.levelMapping[label.toLowerCase()]) ??
        cardPol.levelMapping[String(rank)] ??
        round6((rank - 1) / 8);
      return { value: Math.max(0, Math.min(1, round6(mapped))), state: st };
    }
  }
  const mapQual: Record<string, number> = {
    reinforced_favourable_dignity: 0.9,
    d1_constraint_with_d9_reinforcement: 0.65,
    mixed_or_neutral_condition: 0.55,
    d1_strength_with_d9_constraint: 0.45,
    reinforced_constrained_dignity: 0.2,
  };
  return {
    value: mapQual[d5.classification] ?? null,
    state: d5.classification === 'indeterminate_divisional_condition' ? 'indeterminate' : st,
  };
}

export function evaluateQ02ExperimentalPolicy(
  params: EvaluateQ02ExperimentalPolicyParams
): Q02ExperimentalPolicyEvaluationResult {
  const { policy, q02Intrinsic, q02Phase2, throwOnRejection = true } = params;

  try {
    validateExperimentalPolicyOrThrow(policy);
  } catch (err) {
    if (throwOnRejection) throw err;
    const emptyPlanets = {} as Record<Q02ClassicalPlanet, Q02ExperimentalPlanetEvaluation>;
    const msg = err instanceof Error ? err.message : String(err);
    const errName = err instanceof Error ? err.name : 'Error';
    for (const p of Q02_CLASSICAL_PLANETS) {
      emptyPlanets[p] = {
        planet: p,
        entityId: `planet:${p}`,
        experimental: true,
        empiricalStatus: 'not_validated',
        canonicalCompositePhi: null,
        experimentalCompositeValue: null,
        measurementState: 'excluded',
        dimensionExperimentalInputs: {},
        resolvedWeights: null,
        blockedReason: msg,
        underlyingProfilePreserved: true,
        baselineMutated: false,
        formulaTrace: `REJECTED: ${msg}`,
      };
    }
    return {
      status: 'rejected',
      policyId: policy.policyId,
      label: policy.label,
      experimental: true,
      empiricalStatus: 'not_validated',
      canonicalCompositePhi: null,
      compositeAuthorized: false,
      usagePolicyTier: policy.usagePolicyTier,
      aggregationMethodId: policy.aggregationMethodId,
      weightingPolicyId: policy.weightingPolicyId ?? null,
      byPlanet: emptyPlanets,
      rejectionReason: msg,
      rejectionErrorName: errName,
      baselineMutated: false,
      underlyingProfilePreserved: true,
    };
  }

  const byPlanet = {} as Record<Q02ClassicalPlanet, Q02ExperimentalPlanetEvaluation>;

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const entityId = `planet:${planet}`;
    const pInt = q02Intrinsic.byPlanet[planet];
    const d4 = q02Phase2.phD04ByPlanet[planet];
    const d5 = q02Phase2.phD05ByPlanet[planet];
    const allInds = new Map(
      [...pInt.allIndicators, ...d4.indicatorRecords, ...d5.indicatorRecords].map((i) => [
        i.indicatorKey,
        i,
      ])
    );

    // Check requiredIndicators
    const missingRequired: string[] = [];
    for (const reqKey of policy.requiredIndicators ?? []) {
      const ind = allInds.get(reqKey);
      const ok =
        ind &&
        (ind.measurementState === 'measured' ||
          (!policy.strictNonProvisional && ind.measurementState === 'provisional'));
      if (!ok) missingRequired.push(reqKey);
    }

    const dimInputs: Partial<Record<Q02DimensionId, number | null>> = {};
    const validDimKeys: Q02DimensionId[] = [];
    const missingDimKeys: Q02DimensionId[] = [];

    for (const dimId of policy.eligibleDimensions) {
      const extracted = extractExperimentalDimensionScalar({
        planet,
        dimId,
        policy,
        q02Intrinsic,
        q02Phase2,
      });
      dimInputs[dimId] = extracted.value;
      if (extracted.value !== null) {
        validDimKeys.push(dimId);
      } else {
        missingDimKeys.push(dimId);
      }
    }

    const missingMandatoryShadbala =
      policy.aggregationMethodId !== 'A08' &&
      policy.eligibleDimensions.includes('PH-D01') &&
      dimInputs['PH-D01'] === null &&
      !policy.allowDiagnosticPartialPhD01WithoutShadbala;

    if (
      missingMandatoryShadbala ||
      missingRequired.length > 0 ||
      (policy.missingDataPolicy === 'block_if_missing' && missingDimKeys.length > 0) ||
      validDimKeys.length === 0
    ) {
      const reason = missingMandatoryShadbala
        ? 'Mandatory PH-D01 Shadbala input is missing; silent omission/imputation blocked (DEV08-A).'
        : missingRequired.length > 0
        ? `Required indicator(s) unavailable: [${missingRequired.join(', ')}].`
        : missingDimKeys.length > 0
        ? `Missing dimension(s) [${missingDimKeys.join(', ')}] blocked under missingDataPolicy="block_if_missing".`
        : 'No valid eligible dimension values available.';
      byPlanet[planet] = {
        planet,
        entityId,
        experimental: true,
        empiricalStatus: 'not_validated',
        canonicalCompositePhi: null,
        experimentalCompositeValue: null,
        measurementState: 'missing',
        dimensionExperimentalInputs: dimInputs,
        resolvedWeights: null,
        blockedReason: reason,
        underlyingProfilePreserved: true,
        baselineMutated: false,
        formulaTrace: `BLOCKED -> null (${reason})`,
      };
      continue;
    }

    if (policy.aggregationMethodId === 'A08') {
      byPlanet[planet] = {
        planet,
        entityId,
        experimental: true,
        empiricalStatus: 'not_validated',
        canonicalCompositePhi: null,
        experimentalCompositeValue: null,
        measurementState: 'measured',
        dimensionExperimentalInputs: dimInputs,
        resolvedWeights: null,
        blockedReason: 'A08 experimental vector mode preserves dimensions without scalar collapse.',
        underlyingProfilePreserved: true,
        baselineMutated: false,
        formulaTrace: 'A08 vector preserved (scalar=null)',
      };
      continue;
    }

    const activeValues: Record<string, number> = {};
    for (const d of validDimKeys) {
      activeValues[d] = dimInputs[d] as number;
    }

    let resolvedWeights: Record<string, number> | null = null;
    if (
      policy.aggregationMethodId === 'A01' ||
      policy.aggregationMethodId === 'A02' ||
      policy.aggregationMethodId === 'A05'
    ) {
      const subsetWeights = policy.explicitWeights
        ? Object.fromEntries(
            validDimKeys
              .filter((k) => k in policy.explicitWeights!)
              .map((k) => [k, policy.explicitWeights![k]])
          )
        : null;
      const wRes = resolveQ01ExplicitWeights({
        weightingPolicyId: policy.weightingPolicyId,
        itemKeys: validDimKeys,
        explicitWeights: subsetWeights,
        usagePolicyTier: policy.usagePolicyTier,
        explicitDeclarationRationale: policy.explicitDeclarationRationale,
        calibrationEvidenceId: policy.calibrationEvidenceId,
      });
      resolvedWeights = wRes.normalizedWeights;
    }

    const r07Res = evaluateRuleMathModel(policy.aggregationMethodId, null, {
      itemValues: activeValues,
      weights: resolvedWeights ?? undefined,
      vetoThreshold: policy.vetoThreshold,
      prerequisiteStates: policy.conditionalPrerequisites,
      conditionalSubAggregationMethodId: policy.conditionalSubAggregationMethodId ?? 'A01',
    });

    const outScalar =
      r07Res.valid &&
      typeof r07Res.r07Output?.q01AggregationOutput?.scalarValue === 'number'
        ? round6(r07Res.r07Output.q01AggregationOutput.scalarValue)
        : null;

    byPlanet[planet] = {
      planet,
      entityId,
      experimental: true,
      empiricalStatus: 'not_validated',
      canonicalCompositePhi: null,
      experimentalCompositeValue: outScalar,
      measurementState: outScalar !== null ? 'measured' : 'indeterminate',
      dimensionExperimentalInputs: dimInputs,
      resolvedWeights,
      blockedReason: r07Res.valid ? null : r07Res.reason,
      underlyingProfilePreserved: true,
      baselineMutated: false,
      formulaTrace: r07Res.formulaTrace,
    };
  }

  return {
    status: 'evaluated',
    policyId: policy.policyId,
    label: policy.label,
    experimental: true,
    empiricalStatus: 'not_validated',
    canonicalCompositePhi: null,
    compositeAuthorized: false,
    usagePolicyTier: policy.usagePolicyTier,
    aggregationMethodId: policy.aggregationMethodId,
    weightingPolicyId: policy.weightingPolicyId ?? null,
    byPlanet,
    rejectionReason: null,
    rejectionErrorName: null,
    baselineMutated: false,
    underlyingProfilePreserved: true,
  };
}

export interface Q02ExperimentalSensitivityDisclosureResult {
  experimental: true;
  empiricalStatus: 'not_validated';
  canonicalCompositePhi: null;
  baselineMutated: false;
  inputVector: readonly number[];
  a01WeightedArithmeticMean: number | null;
  a02WeightedGeometricMean: number | null;
  a03LimitingFactorMinimum: number | null;
  spreadBetweenA01AndA03: number | null;
  a01FormulaTrace: string;
  a02FormulaTrace: string;
  a03FormulaTrace: string;
}

/**
 * §53 Synthetic verification including [0.90, 0.80, 0.20] across A01 (0.633333),
 * A02 (0.524148), and A03 (0.20) through Q01 aggregateQ01Dimension.
 */
export function evaluateQ02ExperimentalSensitivityDisclosure(params?: {
  scores?: readonly number[];
  entityId?: string;
  usagePolicyTier?: Q01UsagePolicyTier;
}): Q02ExperimentalSensitivityDisclosureResult {
  const scores = params?.scores ?? [0.9, 0.8, 0.2];
  const entityId = params?.entityId ?? 'planet:SyntheticProbe';
  const usagePolicyTier = params?.usagePolicyTier ?? 'experimental';
  const entityRef: EvidenceEntityRef = {
    type: 'planet',
    id: entityId,
    name: entityId,
  };

  const indicators: QuantitativeIndicatorRecord[] = scores.map((val, idx) => {
    const indicatorKey = `dim_${idx + 1}`;
    const sourceId = `synthetic_probe_${idx + 1}`;
    const gatingAudit: Q01GatingAuditRecord = {
      auditId: `qgt_synthetic_${idx + 1}`,
      indexId: 'q02_experimental_lab_disclosure',
      dimensionId: 'exp_lab_dim',
      indicatorKey,
      entityId,
      subjectName: entityId,
      targetProperty: 'capacity',
      overallEligible: true,
      resultingMeasurementState: 'measured',
      trustCeiling: 'usable',
      gateResults: [],
      blockingGates: [],
      taintFlags: [],
      acceptedEvidenceIds: [sourceId],
      excludedEvidenceIds: [],
      empiricalStatus: 'not_validated',
    };
    return buildQuantitativeIndicatorRecord({
      indexId: 'q02_experimental_lab_disclosure',
      dimensionId: 'exp_lab_dim',
      spec: {
        indicatorKey,
        property: 'capacity',
        scale: {
          scaleType: 'ratio',
          unit: 'normalized_unit',
          polarity: 'benefic_supportive',
          orientation: 'higher_is_stronger',
          isCardinalized: false,
          bounds: { min: 0, max: 1 },
        },
        normalizationMethodId: 'N01',
      },
      entityRef,
      gatingAudit,
      independenceAuditId: null,
      rawValue: val,
      normalizationContext: {
        threshold: 1,
        clampBounds: { min: 0, max: 1 },
      },
    });
  });

  const a01Qdr = aggregateQ01Dimension({
    indexId: 'q02_experimental_lab_disclosure',
    dimensionId: 'exp_lab_dim',
    entityId,
    property: 'capacity',
    dimensionType: 'compensatory',
    aggregationMethodId: 'A01',
    indicators: deepClone(indicators),
    weightingPolicyId: 'W01',
    explicitDeclarationRationale:
      'Explicit uniform W01 test for experimental aggregation sensitivity disclosure [0.90, 0.80, 0.20]',
    usagePolicyTier,
  });

  const a02Qdr = aggregateQ01Dimension({
    indexId: 'q02_experimental_lab_disclosure',
    dimensionId: 'exp_lab_dim',
    entityId,
    property: 'capacity',
    dimensionType: 'compensatory',
    aggregationMethodId: 'A02',
    indicators: deepClone(indicators),
    weightingPolicyId: 'W01',
    explicitDeclarationRationale:
      'Explicit uniform W01 test for experimental aggregation sensitivity disclosure [0.90, 0.80, 0.20]',
    usagePolicyTier,
  });

  const a03Qdr = aggregateQ01Dimension({
    indexId: 'q02_experimental_lab_disclosure',
    dimensionId: 'exp_lab_dim',
    entityId,
    property: 'capacity',
    dimensionType: 'complementary',
    aggregationMethodId: 'A03',
    indicators: deepClone(indicators),
    usagePolicyTier,
  });

  const a01Val = a01Qdr.scalarValue;
  const a02Val = a02Qdr.scalarValue;
  const a03Val = a03Qdr.scalarValue;

  return {
    experimental: true,
    empiricalStatus: 'not_validated',
    canonicalCompositePhi: null,
    baselineMutated: false,
    inputVector: [...scores],
    a01WeightedArithmeticMean: a01Val,
    a02WeightedGeometricMean: a02Val,
    a03LimitingFactorMinimum: a03Val,
    spreadBetweenA01AndA03:
      a01Val !== null && a03Val !== null ? round6(a01Val - a03Val) : null,
    a01FormulaTrace: a01Qdr.formulaTrace ?? '',
    a02FormulaTrace: a02Qdr.formulaTrace ?? '',
    a03FormulaTrace: a03Qdr.formulaTrace ?? '',
  };
}

// ============================================================================
// 3. §§58–60: Comparative Planetary Intelligence & Contribution Tracing
// ============================================================================

export interface Q02ComparativeIntelligenceResult {
  engineVersion: typeof Q02_ENGINE_VERSION;
  phiIndexId: typeof Q02_PHI_IMD_ID;
  canonicalCompositePhi: null;
  compositeAuthorized: false;
  rawShadbalaRanking: {
    totalOrderQM01: Q01RankingResult;
    partialOrderWithUncertaintyQM02: Q01RankingResult;
  };
  classicalRequirementRatioRanking: {
    bphsTotalOrderQM01: Q01RankingResult;
    tierGroupingQM03: Q01RankingResult;
    matchedScenarioBphs6_5QM04: Q01RankingResult;
    matchedScenarioModern5_0QM04: Q01RankingResult;
    provisionalExcludedBaselineQM06: Q01RankingResult;
  };
  singleComparableIndicatorRankings: {
    bavNatalSignBindusQM01: Q01RankingResult;
    vimshopakaRatioQM01: Q01RankingResult;
  };
  registeredExperimentalPolicyRankings: Array<{
    policyId: string;
    experimental: true;
    empiricalStatus: 'not_validated';
    qm01Ranking: Q01RankingResult;
    qm02PartialOrder: Q01RankingResult;
  }>;
  paretoAndPartialOrderComparison: {
    paretoFrontierQM05: Q01RankingResult;
    uncertaintyBandPartialOrderQM02: Q01RankingResult;
    crossCategoryIsolationCheck: Q01RankingResult;
    nodalOnlyComparison: Q01RankingResult | null;
  };
  contributionTraces: {
    linearA01ByPlanet: Record<Q02ClassicalPlanet, Q01ContributionTrace>;
    mixedSignPercentageBlockedProbe: Q01ContributionTrace | null;
    nonLinearCounterfactualByPlanet: Record<
      Q02ClassicalPlanet,
      {
        a02GeometricQX02: Q01ContributionTrace;
        a03LimitingFactorQX02: Q01ContributionTrace;
        a05ConditionalQX02: Q01ContributionTrace;
        a08NonAggregatableQX02: Q01ContributionTrace;
      }
    >;
  };
  empiricalStatus: 'not_validated';
}

export interface EvaluateQ02ComparativeParams {
  q02Intrinsic: Q02IntrinsicDimensionsEvaluationResult;
  q02Phase2: Q02Phase2RelationalAndModificationResult;
  experimentalPolicyResults?: readonly Q02ExperimentalPolicyEvaluationResult[];
  nodalResult?: Q02NodalIntelligenceResult;
  sensitivityByPlanet?: Partial<Record<Q02ClassicalPlanet, readonly Q01SensitivityScenarioRecord[]>>;
}

export function evaluateQ02ComparativeIntelligence(
  params: EvaluateQ02ComparativeParams
): Q02ComparativeIntelligenceResult {
  const {
    q02Intrinsic,
    q02Phase2,
    experimentalPolicyResults = [],
    nodalResult,
    sensitivityByPlanet,
  } = params;

  // (a) Qualified Raw Shadbala Ranking (Rupas)
  const rawShadbalaEntities: Q01RankingCandidateEntity[] = Q02_CLASSICAL_PLANETS.map((planet) => {
    const sb = q02Intrinsic.byPlanet[planet].intrinsicCapacity.shadbala.bphs6_5Evaluation;
    return {
      entityId: `planet:${planet}`,
      subjectName: planet,
      entityCategory: 'classical_seven_planet',
      scalarValue: sb.totalRupas,
      measurementState: sb.measurementState,
      trustCeiling:
        q02Intrinsic.byPlanet[planet].intrinsicCapacity.dimensionRecord.trustCeiling,
      isProvisional: sb.measurementState === 'provisional',
    };
  });

  const rawShadbalaQM01 = evaluateQ01Ranking({
    indexId: Q02_PHI_IMD_ID,
    mode: 'QM01',
    primaryCategory: 'classical_seven_planet',
    entities: rawShadbalaEntities,
  });

  // (b) Classical Requirement-Relative Ratio Rankings (BPHS 6.5R vs Modern 5.0R)
  const bphsRatioEntities: Q01RankingCandidateEntity[] = Q02_CLASSICAL_PLANETS.map((planet) => {
    const d1 = q02Intrinsic.byPlanet[planet].intrinsicCapacity;
    const bphs = d1.shadbala.bphs6_5Evaluation;
    const mod = d1.shadbala.modern5_0Evaluation;
    const sens = sensitivityByPlanet?.[planet] ?? [];
    const qs03 = sens.find((s) => s.scenarioCode === 'QS03');
    const qs01 = sens.find((s) => s.scenarioCode === 'QS01');
    const obsList = [
      bphs.canonicalUncappedRatio,
      mod?.canonicalUncappedRatio ?? null,
      qs03?.minObserved ?? null,
      qs03?.maxObserved ?? null,
      qs01?.minObserved ?? null,
      qs01?.maxObserved ?? null,
    ].filter((x): x is number => typeof x === 'number' && Number.isFinite(x));

    const minObs = obsList.length > 0 ? round6(Math.min(...obsList)) : bphs.canonicalUncappedRatio;
    const maxObs = obsList.length > 0 ? round6(Math.max(...obsList)) : bphs.canonicalUncappedRatio;

    return {
      entityId: `planet:${planet}`,
      subjectName: planet,
      entityCategory: 'classical_seven_planet',
      scalarValue: bphs.canonicalUncappedRatio,
      sensitivityMinObserved: minObs,
      sensitivityMaxObserved: maxObs,
      measurementState: bphs.measurementState,
      trustCeiling: d1.dimensionRecord.trustCeiling,
      isProvisional:
        d1.dimensionRecord.trustCeiling === 'provisional' ||
        bphs.measurementState === 'provisional',
      scenarioId: 'MIN_STRENGTH_BPHS_6_5_SUN',
      matchedScenarioValues: {
        MIN_STRENGTH_BPHS_6_5_SUN: bphs.canonicalUncappedRatio,
        MIN_STRENGTH_MODERN_5_0_SUN:
          mod?.canonicalUncappedRatio ?? bphs.canonicalUncappedRatio,
      },
    };
  });

  const modernScenarioEntities: Q01RankingCandidateEntity[] = Q02_CLASSICAL_PLANETS.map(
    (planet) => {
      const d1 = q02Intrinsic.byPlanet[planet].intrinsicCapacity;
      const evalRec = d1.shadbala.modern5_0Evaluation ?? d1.shadbala.bphs6_5Evaluation;
      return {
        entityId: `planet:${planet}`,
        subjectName: planet,
        entityCategory: 'classical_seven_planet',
        scalarValue: evalRec.canonicalUncappedRatio,
        measurementState: evalRec.measurementState,
        trustCeiling: d1.dimensionRecord.trustCeiling,
        scenarioId: 'MIN_STRENGTH_MODERN_5_0_SUN',
      };
    }
  );

  const bphsTotalOrderQM01 = evaluateQ01Ranking({
    indexId: Q02_PHI_IMD_ID,
    mode: 'QM01',
    primaryCategory: 'classical_seven_planet',
    entities: bphsRatioEntities,
  });

  const tierGroupingQM03 = evaluateQ01Ranking({
    indexId: Q02_PHI_IMD_ID,
    mode: 'QM03',
    primaryCategory: 'classical_seven_planet',
    entities: bphsRatioEntities,
    tierBands: [
      {
        tierLabel: 'meets_or_exceeds_bphs_1_0x',
        minInclusive: 1.0,
        maxInclusive: Number.POSITIVE_INFINITY,
      },
      {
        tierLabel: 'borderline_0_85_to_0_99x',
        minInclusive: 0.85,
        maxInclusive: 0.999999,
      },
      {
        tierLabel: 'below_bphs_requirement',
        minInclusive: Number.NEGATIVE_INFINITY,
        maxInclusive: 0.849999,
      },
    ],
  });

  const matchedScenarioBphs6_5QM04 = evaluateQ01Ranking({
    indexId: Q02_PHI_IMD_ID,
    mode: 'QM04',
    primaryCategory: 'classical_seven_planet',
    matchedScenarioId: 'MIN_STRENGTH_BPHS_6_5_SUN',
    entities: [...bphsRatioEntities, ...modernScenarioEntities],
  });

  const matchedScenarioModern5_0QM04 = evaluateQ01Ranking({
    indexId: Q02_PHI_IMD_ID,
    mode: 'QM04',
    primaryCategory: 'classical_seven_planet',
    matchedScenarioId: 'MIN_STRENGTH_MODERN_5_0_SUN',
    entities: [...bphsRatioEntities, ...modernScenarioEntities],
  });

  const provisionalExcludedBaselineQM06 = evaluateQ01Ranking({
    indexId: Q02_PHI_IMD_ID,
    mode: 'QM06',
    primaryCategory: 'classical_seven_planet',
    entities: bphsRatioEntities,
  });

  // (c) Single Comparable Dimension Indicators (BAV & Vimshopaka)
  const bavEntities: Q01RankingCandidateEntity[] = Q02_CLASSICAL_PLANETS.map((planet) => ({
    entityId: `planet:${planet}`,
    subjectName: planet,
    entityCategory: 'classical_seven_planet',
    scalarValue: q02Intrinsic.byPlanet[planet].intrinsicCapacity.ashtakavargaBav.natalSignBindus,
    measurementState:
      q02Intrinsic.byPlanet[planet].intrinsicCapacity.ashtakavargaBav.indicatorRecord
        ?.measurementState ?? 'missing',
  }));
  const bavNatalSignBindusQM01 = evaluateQ01Ranking({
    indexId: Q02_PHI_IMD_ID,
    mode: 'QM01',
    primaryCategory: 'classical_seven_planet',
    entities: bavEntities,
  });

  const vimEntities: Q01RankingCandidateEntity[] = Q02_CLASSICAL_PLANETS.map((planet) => ({
    entityId: `planet:${planet}`,
    subjectName: planet,
    entityCategory: 'classical_seven_planet',
    scalarValue: q02Intrinsic.byPlanet[planet].intrinsicCapacity.vimshopaka.normalizedRatio,
    measurementState:
      q02Intrinsic.byPlanet[planet].intrinsicCapacity.vimshopaka.indicatorRecord
        ?.measurementState ?? 'missing',
  }));
  const vimshopakaRatioQM01 = evaluateQ01Ranking({
    indexId: Q02_PHI_IMD_ID,
    mode: 'QM01',
    primaryCategory: 'classical_seven_planet',
    entities: vimEntities,
  });

  // (d) Registered Experimental Policies Only (strictly fail-closed if unvalidated/non-experimental)
  const registeredExperimentalPolicyRankings = experimentalPolicyResults.map((res) => {
    if (!res.experimental || res.empiricalStatus !== 'not_validated' || res.status !== 'evaluated') {
      throw new Q01UsagePolicyBlockedError(
        res.policyId,
        res.usagePolicyTier,
        res.empiricalStatus,
        `Only evaluated experimental policies (experimental=true, status="evaluated") may enter experimental comparative rankings.`
      );
    }
    const expEntities: Q01RankingCandidateEntity[] = Q02_CLASSICAL_PLANETS.map((planet) => ({
      entityId: `planet:${planet}`,
      subjectName: planet,
      entityCategory: 'classical_seven_planet',
      scalarValue: res.byPlanet[planet].experimentalCompositeValue,
      measurementState: res.byPlanet[planet].measurementState,
    }));
    return {
      policyId: res.policyId,
      experimental: true as const,
      empiricalStatus: 'not_validated' as const,
      qm01Ranking: evaluateQ01Ranking({
        indexId: `exp_${res.policyId}`,
        mode: 'QM01',
        primaryCategory: 'classical_seven_planet',
        entities: expEntities,
      }),
      qm02PartialOrder: evaluateQ01Ranking({
        indexId: `exp_${res.policyId}`,
        mode: 'QM02',
        primaryCategory: 'classical_seven_planet',
        entities: expEntities,
      }),
    };
  });

  // (e) Pareto Multi-Objective Frontier (QM05) & Partial Order with Uncertainty Bands (QM02)
  const paretoEntities: Q01RankingCandidateEntity[] = Q02_CLASSICAL_PLANETS.map((planet) => {
    const d1 = q02Intrinsic.byPlanet[planet].intrinsicCapacity;
    const d4 = q02Phase2.phD04ByPlanet[planet];
    return {
      entityId: `planet:${planet}`,
      subjectName: planet,
      entityCategory: 'classical_seven_planet',
      scalarValue: null,
      vectorDimensions: {
        shadbala_bphs_ratio: d1.shadbala.bphs6_5Evaluation.canonicalUncappedRatio,
        bav_natal_bindus: d1.ashtakavargaBav.natalSignBindus,
        vimshopaka_ratio: d1.vimshopaka.normalizedRatio,
        dispositor_maitri:
          d4.directSignDispositor.maitriSignedValue !== null
            ? round6((d4.directSignDispositor.maitriSignedValue + 1) / 2)
            : 0.5,
      },
    };
  });

  const paretoFrontierQM05 = evaluateQ01Ranking({
    indexId: Q02_PHI_IMD_ID,
    mode: 'QM05',
    primaryCategory: 'classical_seven_planet',
    paretoDimensions: [
      {
        dimensionId: 'shadbala_bphs_ratio',
        direction: 'higher_better',
        label: 'Shadbala BPHS Requirement Ratio',
      },
      {
        dimensionId: 'bav_natal_bindus',
        direction: 'higher_better',
        label: 'Ashtakavarga Natal Sign Bindus',
      },
      {
        dimensionId: 'vimshopaka_ratio',
        direction: 'higher_better',
        label: 'Vimshopaka Highest Scheme Ratio',
      },
    ],
    entities: paretoEntities,
  });

  const uncertaintyBandPartialOrderQM02 = evaluateQ01Ranking({
    indexId: Q02_PHI_IMD_ID,
    mode: 'QM02',
    primaryCategory: 'classical_seven_planet',
    entities: bphsRatioEntities,
  });

  const rawShadbalaPartialOrderQM02 = evaluateQ01Ranking({
    indexId: Q02_PHI_IMD_ID,
    mode: 'QM02',
    primaryCategory: 'classical_seven_planet',
    entities: rawShadbalaEntities,
  });

  // Cross-category blocking check (classical_seven_planet vs lunar_node)
  const crossCategoryIsolationCheck = evaluateQ01Ranking({
    indexId: Q02_PHI_IMD_ID,
    mode: 'QM01',
    primaryCategory: 'classical_seven_planet',
    entities: [
      bphsRatioEntities[0],
      {
        entityId: 'planet:Rahu',
        subjectName: 'Rahu',
        entityCategory: 'lunar_node',
        scalarValue: 1.0,
      },
      {
        entityId: 'planet:Ketu',
        subjectName: 'Ketu',
        entityCategory: 'lunar_node',
        scalarValue: 1.0,
      },
    ],
  });

  // §60 Contribution Tracing: QX01 Linear (A01) vs QX02 Counterfactual (A02/A03/A05/A08)
  const linearA01ByPlanet = {} as Record<Q02ClassicalPlanet, Q01ContributionTrace>;
  const nonLinearCounterfactualByPlanet = {} as Record<
    Q02ClassicalPlanet,
    {
      a02GeometricQX02: Q01ContributionTrace;
      a03LimitingFactorQX02: Q01ContributionTrace;
      a05ConditionalQX02: Q01ContributionTrace;
      a08NonAggregatableQX02: Q01ContributionTrace;
    }
  >;
  let mixedSignPercentageBlockedProbe: Q01ContributionTrace | null = null;

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const entityId = `planet:${planet}`;
    const d1 = q02Intrinsic.byPlanet[planet].intrinsicCapacity;
    const positiveCompatIndicators = d1.indicatorRecords.filter(
      (ind) =>
        ind.scale.polarity === 'benefic_supportive' &&
        (ind.measurementState === 'measured' || ind.measurementState === 'provisional') &&
        typeof ind.normalizedValue === 'number'
    );

    // Fallback synthetic compatible indicators if any planet lacks 2 positive indicators
    const traceInds: QuantitativeIndicatorRecord[] =
      positiveCompatIndicators.length > 0
        ? deepClone(positiveCompatIndicators)
        : [
            buildQuantitativeIndicatorRecord({
              indexId: Q02_PHI_IMD_ID,
              dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
              spec: {
                indicatorKey: 'shadbala_fallback_probe',
                property: 'capacity',
                scale: {
                  scaleType: 'ratio',
                  unit: 'bphs_minimum_ratio_uncapped',
                  polarity: 'benefic_supportive',
                  orientation: 'higher_is_stronger',
                  isCardinalized: false,
                },
                normalizationMethodId: 'N01',
              },
              entityRef: { type: 'planet', id: entityId, name: planet },
              gatingAudit: {
                auditId: `qgt_fallback_${planet}`,
                indexId: Q02_PHI_IMD_ID,
                dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
                indicatorKey: 'shadbala_fallback_probe',
                entityId,
                subjectName: planet,
                targetProperty: 'capacity',
                overallEligible: true,
                resultingMeasurementState: 'measured',
                trustCeiling: 'usable',
                gateResults: [],
                blockingGates: [],
                taintFlags: [],
                acceptedEvidenceIds: [],
                excludedEvidenceIds: [],
                empiricalStatus: 'not_validated',
              },
              independenceAuditId: null,
              rawValue: 1.0,
              normalizationContext: {
                threshold: 1.0,
                clampBounds: null,
              },
            }),
          ];

    const weights = Object.fromEntries(
      traceInds.map((ind, idx) => [ind.indicatorKey, traceInds.length - idx])
    );

    linearA01ByPlanet[planet] = traceQ01Contribution({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      dimensionType: 'compensatory',
      entityId,
      property: 'capacity',
      indicators: traceInds,
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W02',
      explicitWeights: weights,
      explanationMethodId: 'QX01',
    });

    // Check if this planet has a signed negative BAV + positive Shadbala to verify percentage blocking on mixed signs
    const bavInd = d1.ashtakavargaBav.indicatorRecord;
    const sbInd = d1.indicatorRecords.find(
      (i) => i.indicatorKey === 'shadbala_requirement_ratio_canonical'
    );
    if (
      !mixedSignPercentageBlockedProbe &&
      bavInd &&
      typeof bavInd.normalizedValue === 'number' &&
      bavInd.normalizedValue < 0 &&
      sbInd &&
      typeof sbInd.normalizedValue === 'number' &&
      sbInd.normalizedValue > 0
    ) {
      mixedSignPercentageBlockedProbe = traceQ01Contribution({
        indexId: Q02_PHI_IMD_ID,
        dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
        dimensionType: 'compensatory',
        entityId,
        property: 'capacity',
        indicators: [deepClone(sbInd), deepClone(bavInd)],
        aggregationMethodId: 'A01',
        weightingPolicyId: 'W02',
        explicitWeights: {
          [sbInd.indicatorKey]: 0.6,
          [bavInd.indicatorKey]: 0.4,
        },
        explanationMethodId: 'QX01',
      });
    }

    const a02GeometricQX02 = traceQ01Contribution({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      dimensionType: 'compensatory',
      entityId,
      property: 'capacity',
      indicators: traceInds,
      aggregationMethodId: 'A02',
      weightingPolicyId: 'W02',
      explicitWeights: weights,
      explanationMethodId: 'QX02',
    });

    const a03LimitingFactorQX02 = traceQ01Contribution({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      dimensionType: 'complementary',
      entityId,
      property: 'capacity',
      indicators: traceInds,
      aggregationMethodId: 'A03',
      explanationMethodId: 'QX02',
    });

    const a05ConditionalQX02 = traceQ01Contribution({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      dimensionType: 'mandatory_prerequisite',
      entityId,
      property: 'capacity',
      indicators: traceInds,
      aggregationMethodId: 'A05',
      weightingPolicyId: 'W02',
      explicitWeights: weights,
      prerequisiteStates: [
        {
          id: 'has_measured_capacity',
          state: 'fulfilled',
          reason: 'Classical planet has measured capacity prerequisite.',
        },
      ],
      conditionalSubAggregationMethodId: 'A01',
      explanationMethodId: 'QX02',
    });

    const a08NonAggregatableQX02 = traceQ01Contribution({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      dimensionType: 'non_aggregatable',
      entityId,
      property: 'capacity',
      indicators: traceInds,
      aggregationMethodId: 'A08',
      explanationMethodId: 'QX02',
    });

    nonLinearCounterfactualByPlanet[planet] = {
      a02GeometricQX02,
      a03LimitingFactorQX02,
      a05ConditionalQX02,
      a08NonAggregatableQX02,
    };
  }

  // Deterministic synthetic mixed-sign percentage-block probe if all real planets in chart had BAV >= 4
  if (!mixedSignPercentageBlockedProbe) {
    const sunRef: EvidenceEntityRef = { type: 'planet', id: 'planet:Sun', name: 'Sun' };
    const posInd = buildQuantitativeIndicatorRecord({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      spec: {
        indicatorKey: 'synthetic_pos_ratio',
        property: 'capacity',
        scale: {
          scaleType: 'ratio',
          unit: 'ratio',
          polarity: 'benefic_supportive',
          orientation: 'higher_is_stronger',
          isCardinalized: false,
        },
        normalizationMethodId: 'N01',
      },
      entityRef: sunRef,
      gatingAudit: {
        auditId: 'qgt_syn_pos',
        indexId: Q02_PHI_IMD_ID,
        dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
        indicatorKey: 'synthetic_pos_ratio',
        entityId: 'planet:Sun',
        subjectName: 'Sun',
        targetProperty: 'capacity',
        overallEligible: true,
        resultingMeasurementState: 'measured',
        trustCeiling: 'usable',
        gateResults: [],
        blockingGates: [],
        taintFlags: [],
        acceptedEvidenceIds: [],
        excludedEvidenceIds: [],
        empiricalStatus: 'not_validated',
      },
      independenceAuditId: null,
      rawValue: 1.2,
      normalizationContext: {
        threshold: 1.0,
        clampBounds: null,
      },
    });
    const negSignedInd = buildQuantitativeIndicatorRecord({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      spec: {
        indicatorKey: 'synthetic_neg_signed_bav',
        property: 'capacity',
        scale: {
          scaleType: 'signed_balance',
          unit: 'bindus_centered_4',
          polarity: 'bidirectional_signed',
          orientation: 'signed_polarity_preserved',
          isCardinalized: false,
        },
        normalizationMethodId: 'N02',
      },
      entityRef: sunRef,
      gatingAudit: {
        auditId: 'qgt_syn_neg',
        indexId: Q02_PHI_IMD_ID,
        dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
        indicatorKey: 'synthetic_neg_signed_bav',
        entityId: 'planet:Sun',
        subjectName: 'Sun',
        targetProperty: 'capacity',
        overallEligible: true,
        resultingMeasurementState: 'measured',
        trustCeiling: 'usable',
        gateResults: [],
        blockingGates: [],
        taintFlags: [],
        acceptedEvidenceIds: [],
        excludedEvidenceIds: [],
        empiricalStatus: 'not_validated',
      },
      independenceAuditId: null,
      rawValue: 2,
      normalizationContext: {
        midpoint: 4,
        halfSpan: 4,
      },
    });
    mixedSignPercentageBlockedProbe = traceQ01Contribution({
      indexId: Q02_PHI_IMD_ID,
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
      dimensionType: 'compensatory',
      entityId: 'planet:Sun',
      property: 'capacity',
      indicators: [posInd, negSignedInd],
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W02',
      explicitWeights: { synthetic_pos_ratio: 0.6, synthetic_neg_signed_bav: 0.4 },
      explanationMethodId: 'QX01',
    });
  }

  return {
    engineVersion: Q02_ENGINE_VERSION,
    phiIndexId: Q02_PHI_IMD_ID,
    canonicalCompositePhi: null,
    compositeAuthorized: false,
    rawShadbalaRanking: {
      totalOrderQM01: rawShadbalaQM01,
      partialOrderWithUncertaintyQM02: rawShadbalaPartialOrderQM02,
    },
    classicalRequirementRatioRanking: {
      bphsTotalOrderQM01,
      tierGroupingQM03,
      matchedScenarioBphs6_5QM04,
      matchedScenarioModern5_0QM04,
      provisionalExcludedBaselineQM06,
    },
    singleComparableIndicatorRankings: {
      bavNatalSignBindusQM01,
      vimshopakaRatioQM01,
    },
    registeredExperimentalPolicyRankings,
    paretoAndPartialOrderComparison: {
      paretoFrontierQM05,
      uncertaintyBandPartialOrderQM02,
      crossCategoryIsolationCheck,
      nodalOnlyComparison: nodalResult?.nciOnlyPeerComparison ?? null,
    },
    contributionTraces: {
      linearA01ByPlanet,
      mixedSignPercentageBlockedProbe,
      nonLinearCounterfactualByPlanet,
    },
    empiricalStatus: 'not_validated',
  };
}
