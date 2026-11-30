/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q01 Explicit Weighting (W01–W06),
 * Aggregation (A01–A08) & Competing Channels Engine
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero legacy PHI weights.
 */

import { evaluateRuleMathModel } from './ruleRegistry';
import { assertCompensatoryPropertiesHomogeneous } from './q01EligibilityAndIndependence';
import {
  Q01_AGGREGATION_CATALOG,
  Q01_WEIGHTING_CATALOG,
  assertQ01AggregationMethodRegistered,
  assertQ01WeightingPolicyRegistered,
  buildQ01DeterministicRecordId,
  checkQ01UsagePolicy,
  isForbiddenQ01WeightingPattern,
} from './q01Registry';
import {
  Q01AuthorityMultiplierError,
  Q01IndependenceViolationError,
  Q01NonFabricationError,
  Q01ScaleCompatibilityError,
  Q01UsagePolicyBlockedError,
  isAuthorityClassificationToken,
  type Q01AggregationMethodId,
  type Q01ChannelBalanceRecord,
  type Q01DimensionType,
  type Q01IndependenceAuditRecord,
  type Q01MeasurementProperty,
  type Q01MeasurementState,
  type Q01Polarity,
  type Q01PrerequisiteState,
  type Q01SequentialTransformationStep,
  type Q01TransitionAuditRecord,
  type Q01UsagePolicyTier,
  type Q01WeightingPolicyId,
  type QuantitativeDimensionRecord,
  type QuantitativeIndicatorRecord,
} from './q01Types';
import type { PropagatedTrustLevel } from './types';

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
// 1. Explicit Weighting Policies (W01–W06)
// ============================================================================

export interface ResolveQ01WeightsParams {
  weightingPolicyId: Q01WeightingPolicyId | string | null | undefined;
  itemKeys: readonly string[];
  explicitWeights?: Readonly<Record<string, number>> | null;
  usagePolicyTier?: Q01UsagePolicyTier;
  explicitDeclarationRationale?: string;
  /**
   * W03: bounded K04/K06 structural criticality per key in [0, 1]
   */
  criticalityScores?: Readonly<Record<string, number>>;
  criticalityAlpha?: number;
  /**
   * W04: methodological convention identifier (never multiplied by dependability scores)
   */
  methodologicalConventionId?: string | null;
  dependabilityScores?: Readonly<Record<string, number>>;
  /**
   * W05: expert-proposed research weighting (experimental/diagnostic only; dispersion never relevance weight)
   */
  spreadMetrics?: Readonly<Record<string, number>>;
  dispersionSeriesByKey?: Readonly<Record<string, readonly number[]>>;
  /**
   * W06: empirical calibration dataset provenance (fail-closed blocked if omitted)
   */
  calibrationEvidenceId?: string | null;
  wMin?: number;
  wMax?: number;
}

export interface ResolveQ01WeightsResult {
  policyId: Q01WeightingPolicyId;
  rawWeights: Record<string, number>;
  normalizedWeights: Record<string, number>;
  totalRawWeight: number;
  normalizedSum: number;
  usagePolicyTier: Q01UsagePolicyTier;
  methodologicalConventionId?: string | null;
  calibrationEvidenceId?: string | null;
  formulaTrace: string;
  empiricalStatus: 'not_validated';
}

export function resolveQ01ExplicitWeights(
  params: ResolveQ01WeightsParams
): ResolveQ01WeightsResult {
  const {
    weightingPolicyId,
    itemKeys,
    explicitWeights = null,
    usagePolicyTier = 'analytical',
    explicitDeclarationRationale,
    methodologicalConventionId = null,
    calibrationEvidenceId = null,
  } = params;

  if (!weightingPolicyId) {
    throw new Q01ScaleCompatibilityError(
      'QI04',
      'ratio',
      'QI04 violation: weightingPolicyId is omitted. Implicit equal weighting is strictly forbidden; declare W01 explicitly or provide W02–W06.'
    );
  }

  const policySpec = assertQ01WeightingPolicyRegistered(weightingPolicyId);
  const policyId = policySpec.methodId;

  const hasCalibrationEvidence = Boolean(calibrationEvidenceId?.trim());
  if (policyId === 'W06' && !hasCalibrationEvidence) {
    throw new Q01UsagePolicyBlockedError(
      'W06',
      usagePolicyTier,
      'not_validated',
      'QI07/R08 policy block: W06 empirically calibrated weighting is fail-closed blocked until a validated empirical calibrationEvidenceId dataset exists.'
    );
  }
  if (
    policyId === 'W05' &&
    usagePolicyTier !== 'experimental' &&
    usagePolicyTier !== 'diagnostic'
  ) {
    throw new Q01UsagePolicyBlockedError(
      'W05',
      usagePolicyTier,
      'not_validated',
      `QI07/R08 policy block: W05 expert-proposed research weighting permits strictly experimental or diagnostic tiers (received "${usagePolicyTier}").`
    );
  }

  // Check R08 tier eligibility
  const usageEval = checkQ01UsagePolicy(policyId, usagePolicyTier, {
    calibrationEvidenceVerified: hasCalibrationEvidence,
  });
  if (!usageEval.eligible) {
    throw new Q01UsagePolicyBlockedError(
      policyId,
      usagePolicyTier,
      usageEval.empiricalStatus,
      usageEval.reason
    );
  }

  const uniqueKeys = Array.from(new Set(itemKeys)).sort((a, b) => a.localeCompare(b));
  if (uniqueKeys.length === 0) {
    throw new Q01NonFabricationError(
      `QI05 violation: "${policyId}" requires non-empty itemKeys.`
    );
  }

  const allSuppliedKeys = Array.from(
    new Set([...uniqueKeys, ...(explicitWeights ? Object.keys(explicitWeights) : [])])
  );
  for (const k of allSuppliedKeys) {
    if (isAuthorityClassificationToken(k)) {
      throw new Q01AuthorityMultiplierError(
        k,
        `QI02 violation: Authority token "${k}" cannot appear as a weighted key.`
      );
    }
    if (isForbiddenQ01WeightingPattern(k)) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        `Forbidden weighting pattern detected in key "${k}".`
      );
    }
  }

  if (policySpec.requiresExplicitWeights) {
    if (!explicitWeights || Object.keys(explicitWeights).length === 0) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        `QI04 violation: weighting policy "${policyId}" requires non-empty explicitWeights (zero implicit equal weights).`
      );
    }
    for (const k of uniqueKeys) {
      if (!(k in explicitWeights)) {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          'ratio',
          `QI04 violation: explicitWeight missing for active item "${k}" under "${policyId}".`
        );
      }
    }
  } else if (policyId === 'W01') {
    if (!explicitDeclarationRationale?.trim() && (!explicitWeights || Object.keys(explicitWeights).length === 0)) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        'QI04 violation: W01 explicit uniform weighting requires explicitDeclarationRationale or explicit weights.'
      );
    }
  }

  const effectiveBaseWeights: Record<string, number> = {};
  for (const k of uniqueKeys) {
    if (explicitWeights && k in explicitWeights) {
      const w = explicitWeights[k];
      if (typeof w !== 'number' || !Number.isFinite(w) || w < 0) {
        throw new Q01NonFabricationError(
          `Weight for "${k}" under "${policyId}" must be finite and >= 0 (received ${String(w)}).`
        );
      }
      effectiveBaseWeights[k] = w;
    } else if (policyId === 'W01') {
      effectiveBaseWeights[k] = 1 / uniqueKeys.length;
    }
  }

  // W05 optional dispersion computation via R07 distribution_statistics (diagnostics only; never treated as relevance)
  let resolvedSpreadMetrics = params.spreadMetrics;
  if (policyId === 'W05' && !resolvedSpreadMetrics && params.dispersionSeriesByKey) {
    const computed: Record<string, number> = {};
    for (const k of uniqueKeys) {
      const series = params.dispersionSeriesByKey[k];
      if (series && series.length > 0) {
        const distRes = evaluateRuleMathModel('distribution_statistics', null, {
          values: series,
        });
        computed[k] = distRes.r07Output?.distributionStats?.populationSd ?? 0;
      } else {
        computed[k] = 0;
      }
    }
    resolvedSpreadMetrics = computed;
  }

  const r07Res = evaluateRuleMathModel(policyId, null, {
    entities: uniqueKeys,
    weights: effectiveBaseWeights,
    usagePolicyTier,
    explicitDeclarationRationale,
    criticalityScores: params.criticalityScores,
    criticalityAlpha: params.criticalityAlpha,
    methodologicalConventionId,
    calibrationEvidenceId,
    dependabilityScores: params.dependabilityScores,
    spreadMetrics: resolvedSpreadMetrics,
    wMin: params.wMin,
    wMax: params.wMax,
  });

  if (!r07Res.valid || !r07Res.r07Output?.q01WeightOutput) {
    throw new Q01NonFabricationError(
      `Weight resolution failed for "${policyId}": ${r07Res.reason}`
    );
  }

  const out = r07Res.r07Output.q01WeightOutput;
  const normalizedWeights: Record<string, number> = { ...out.normalizedWeights };
  const rawSum = uniqueKeys.reduce((acc, k) => acc + normalizedWeights[k], 0);
  if (uniqueKeys.length > 0 && Math.abs(rawSum - 1) > 1e-6 && rawSum > 0) {
    const maxKey = [...uniqueKeys].sort(
      (a, b) => normalizedWeights[b] - normalizedWeights[a] || a.localeCompare(b)
    )[0];
    normalizedWeights[maxKey] = round6(normalizedWeights[maxKey] + (1 - rawSum));
  }
  const normalizedSum = round6(
    uniqueKeys.reduce((acc, k) => acc + normalizedWeights[k], 0)
  );

  return {
    policyId,
    rawWeights: out.rawWeights,
    normalizedWeights,
    totalRawWeight: out.totalRawWeight,
    normalizedSum,
    usagePolicyTier,
    methodologicalConventionId,
    calibrationEvidenceId,
    formulaTrace: r07Res.formulaTrace,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 2. Aggregation Engine (A01–A08)
// ============================================================================

export interface AggregateQ01DimensionParams {
  indexId: string;
  dimensionId: string;
  entityId: string;
  property: Q01MeasurementProperty;
  dimensionType: Q01DimensionType;
  aggregationMethodId: Q01AggregationMethodId;
  indicators: readonly QuantitativeIndicatorRecord[];
  weightingPolicyId?: Q01WeightingPolicyId | string | null;
  explicitWeights?: Readonly<Record<string, number>> | null;
  explicitDeclarationRationale?: string;
  usagePolicyTier?: Q01UsagePolicyTier;
  independenceAudit?: Q01IndependenceAuditRecord | null;
  transitionAudit?: Q01TransitionAuditRecord | null;
  /**
   * A03 optional threshold veto
   */
  vetoThreshold?: number;
  /**
   * A04 alternative sufficient pathway filtering
   */
  sufficientAlternativeKeys?: readonly string[];
  sufficiencyThreshold?: number;
  /**
   * A05 conditional aggregation prerequisites & explicit sub-method ('A01'–'A04')
   */
  prerequisiteStates?: readonly Q01PrerequisiteState[];
  conditionalSubAggregationMethodId?: 'A01' | 'A02' | 'A03' | 'A04';
  /**
   * A06 sequential transformation ordered steps & K05 idempotency key
   */
  transformationSteps?: readonly Q01SequentialTransformationStep[];
  k05RuleOrderKeyToApply?: string;
  /**
   * A07 bounded interaction parameters (explicit finite bounds required)
   */
  baseScalar?: number;
  interactionTerm?: number;
  interactionMatrix?: Readonly<Record<string, Readonly<Record<string, number>>>>;
  interactionMinBound?: number;
  interactionMaxBound?: number;
  /**
   * A08 reason for non-scalar preservation
   */
  nonAggregatableReason?: string;
  /**
   * Optional provenance & weighting overrides
   */
  criticalityScores?: Readonly<Record<string, number>>;
  dependabilityScores?: Readonly<Record<string, number>>;
  spreadMetrics?: Readonly<Record<string, number>>;
  methodologicalConventionId?: string | null;
  calibrationEvidenceId?: string | null;
  consumerDisclosureVerified?: boolean;
}

function polarityGroup(polarity: Q01Polarity): 'supportive' | 'constraining' | 'neutral_or_signed' {
  if (polarity === 'benefic_supportive') return 'supportive';
  if (polarity === 'malefic_constraining') return 'constraining';
  return 'neutral_or_signed';
}

export function aggregateQ01Dimension(
  params: AggregateQ01DimensionParams
): QuantitativeDimensionRecord {
  const {
    indexId,
    dimensionId,
    entityId,
    property,
    dimensionType,
    aggregationMethodId,
    indicators,
    weightingPolicyId = null,
    explicitWeights = null,
    explicitDeclarationRationale,
    usagePolicyTier = 'analytical',
    independenceAudit = null,
    transitionAudit = null,
    vetoThreshold,
    sufficientAlternativeKeys,
    sufficiencyThreshold,
    prerequisiteStates,
    conditionalSubAggregationMethodId,
    transformationSteps,
    k05RuleOrderKeyToApply,
    baseScalar,
    interactionTerm,
    interactionMatrix,
    interactionMinBound,
    interactionMaxBound,
    nonAggregatableReason,
    criticalityScores,
    dependabilityScores,
    spreadMetrics,
    methodologicalConventionId = null,
    calibrationEvidenceId = null,
    consumerDisclosureVerified,
  } = params;

  const aggSpec = assertQ01AggregationMethodRegistered(aggregationMethodId);

  // R08 tier check
  const usageEval = checkQ01UsagePolicy(aggregationMethodId, usagePolicyTier, {
    consumerDisclosureVerified,
    calibrationEvidenceVerified: Boolean(calibrationEvidenceId?.trim()),
  });
  if (!usageEval.eligible) {
    throw new Q01UsagePolicyBlockedError(
      aggregationMethodId,
      usagePolicyTier,
      usageEval.empiricalStatus,
      usageEval.reason
    );
  }

  // QI01 Property isolation check
  assertCompensatoryPropertiesHomogeneous(
    dimensionId,
    property,
    indicators.map((ind) => ({ indicatorKey: ind.indicatorKey, property: ind.property }))
  );

  // QI06 Independence check: block double-counted siblings
  if (independenceAudit && independenceAudit.excludedDoubleCountIds.length > 0) {
    const blockedOverlap = indicators.filter((ind) =>
      ind.sourceEvidenceIds.some((evId) =>
        independenceAudit.excludedDoubleCountIds.includes(evId)
      )
    );
    if (blockedOverlap.length > 0) {
      throw new Q01IndependenceViolationError(
        `QI06 violation in dimension "${dimensionId}": indicators [${blockedOverlap.map((b) => b.indicatorKey).join(', ')}] rely on excluded overlapping evidence IDs.`
      );
    }
  }

  // Non-aggregatable enforcement
  if (dimensionType === 'non_aggregatable' && aggregationMethodId !== 'A08') {
    throw new Q01ScaleCompatibilityError(
      'QI04',
      'ratio',
      `Dimension "${dimensionId}" has dimensionType="non_aggregatable" and MUST use A08 (received "${aggregationMethodId}").`
    );
  }

  const recordId = buildQ01DeterministicRecordId('qdr', [
    indexId,
    dimensionId,
    entityId,
    aggregationMethodId,
  ]);

  let trustCeiling: PropagatedTrustLevel = 'usable';
  for (const ind of indicators) {
    trustCeiling = worstTrust(trustCeiling, ind.trustCeiling);
  }

  const indicatorIds = indicators.map((i) => i.indicatorId);

  // A08 Multidimensional Non-Aggregation (scalarValue = null ALWAYS)
  if (aggregationMethodId === 'A08') {
    const vectorValues: Record<string, number | null> = {};
    for (const ind of indicators) {
      vectorValues[ind.indicatorKey] = ind.normalizedValue;
    }
    const r07A08 = evaluateRuleMathModel('A08', null, {
      itemValues: vectorValues,
      nonAggregatableReason:
        nonAggregatableReason ?? 'Preserved non-scalar vector profile without scalar collapse.',
    });
    const hasMeasured = indicators.some((i) => i.measurementState === 'measured');
    const hasProvisional = indicators.some((i) => i.measurementState === 'provisional');
    const state: Q01MeasurementState = hasProvisional
      ? 'provisional'
      : hasMeasured
      ? 'measured'
      : indicators[0]?.measurementState ?? 'missing';

    return {
      dimensionRecordId: recordId,
      indexId,
      dimensionId,
      entityId,
      property,
      dimensionType,
      measurementState: state,
      scalarValue: null,
      vectorValues,
      aggregationMethodId: 'A08',
      weightingPolicyId: null,
      indicatorIds,
      blockedReason: nonAggregatableReason ?? null,
      trustCeiling,
      formulaTrace: r07A08.formulaTrace,
      empiricalStatus: 'not_validated',
    };
  }

  // QI04 Ordinal guard on scalar aggregations A01–A07
  const uncardinalizedOrdinal = indicators.find(
    (ind) => ind.scale.scaleType === 'ordinal' && !ind.scale.isCardinalized
  );
  if (uncardinalizedOrdinal) {
    throw new Q01ScaleCompatibilityError(
      'QI04',
      'ordinal',
      `QI04 violation in dimension "${dimensionId}": ordinal indicator "${uncardinalizedOrdinal.indicatorKey}" cannot enter scalar aggregation "${aggregationMethodId}". Use A08.`
    );
  }

  // QI03 Polarity alignment guard for compensatory/interaction scalar A01, A02, A07
  if (
    aggregationMethodId === 'A01' ||
    aggregationMethodId === 'A02' ||
    aggregationMethodId === 'A07'
  ) {
    const polarities = new Set(indicators.map((i) => polarityGroup(i.scale.polarity)));
    if (polarities.has('supportive') && polarities.has('constraining')) {
      throw new Q01ScaleCompatibilityError(
        'QI03',
        'signed_balance',
        `QI03 violation in dimension "${dimensionId}": mixed supportive and constraining indicators cannot collapse silently under "${aggregationMethodId}". Separate via Competing Channels.`
      );
    }
  }

  // A03: Limiting-Factor Aggregation (minimum of applicable mandatory conditions; preserves legitimate 0)
  if (aggregationMethodId === 'A03') {
    if (indicators.length === 0) {
      return {
        dimensionRecordId: recordId,
        indexId,
        dimensionId,
        entityId,
        property,
        dimensionType,
        measurementState: 'missing',
        scalarValue: null,
        vectorValues: {},
        aggregationMethodId: 'A03',
        weightingPolicyId: null,
        indicatorIds,
        blockedReason: 'A03 limiting-factor minimum requires at least one mandatory condition.',
        trustCeiling,
        vetoTriggered: true,
        formulaTrace: 'A03 -> null (0 conditions)',
        empiricalStatus: 'not_validated',
      };
    }
    const blocker = indicators.find(
      (i) =>
        i.measurementState === 'missing' ||
        i.measurementState === 'indeterminate' ||
        i.measurementState === 'excluded' ||
        i.trustCeiling === 'blocked' ||
        i.normalizedValue === null
    );
    if (blocker) {
      return {
        dimensionRecordId: recordId,
        indexId,
        dimensionId,
        entityId,
        property,
        dimensionType,
        measurementState: blocker.measurementState,
        scalarValue: null,
        vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
        aggregationMethodId: 'A03',
        weightingPolicyId: null,
        indicatorIds,
        blockedReason: `A03 mandatory limiting condition "${blocker.indicatorKey}" is ${blocker.measurementState}.`,
        trustCeiling,
        vetoTriggered: true,
        formulaTrace: `A03 -> null (condition ${blocker.indicatorKey}=${blocker.measurementState})`,
        empiricalStatus: 'not_validated',
      };
    }
    const itemValues = Object.fromEntries(
      indicators.map((i) => [i.indicatorKey, i.normalizedValue])
    );
    const r07A03 = evaluateRuleMathModel('A03', null, {
      itemValues,
      vetoThreshold,
    });
    if (!r07A03.valid) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        `A03 failed: ${r07A03.reason}`
      );
    }
    const vetoTriggered = Boolean(r07A03.r07Output?.q01AggregationOutput?.vetoTriggered);
    const hasProvisional = indicators.some((i) => i.measurementState === 'provisional');
    return {
      dimensionRecordId: recordId,
      indexId,
      dimensionId,
      entityId,
      property,
      dimensionType,
      measurementState: hasProvisional ? 'provisional' : 'measured',
      scalarValue: r07A03.normalizedValue,
      vectorValues: itemValues,
      aggregationMethodId: 'A03',
      weightingPolicyId: null,
      indicatorIds,
      blockedReason: vetoTriggered
        ? `A03 limiting-factor minimum ${r07A03.normalizedValue} below vetoThreshold=${vetoThreshold}.`
        : null,
      trustCeiling,
      vetoTriggered,
      formulaTrace: r07A03.formulaTrace,
      empiricalStatus: 'not_validated',
    };
  }

  // A04: Alternative Sufficient Pathway Aggregation (maximum of genuinely sufficient alternatives)
  if (aggregationMethodId === 'A04') {
    const usableChannels = indicators.filter(
      (i) =>
        (i.measurementState === 'measured' || i.measurementState === 'provisional') &&
        typeof i.normalizedValue === 'number' &&
        Number.isFinite(i.normalizedValue)
    );
    const itemValues = Object.fromEntries(
      usableChannels.map((i) => [i.indicatorKey, i.normalizedValue])
    );
    const r07A04 = evaluateRuleMathModel('A04', null, {
      itemValues,
      sufficientAlternativeKeys,
      sufficiencyThreshold,
    });
    if (!r07A04.valid || r07A04.normalizedValue === null) {
      return {
        dimensionRecordId: recordId,
        indexId,
        dimensionId,
        entityId,
        property,
        dimensionType,
        measurementState: 'missing',
        scalarValue: null,
        vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
        aggregationMethodId: 'A04',
        weightingPolicyId: null,
        indicatorIds,
        blockedReason: r07A04.reason || 'A04: zero genuinely sufficient alternative channels.',
        trustCeiling,
        formulaTrace: r07A04.formulaTrace,
        empiricalStatus: 'not_validated',
      };
    }
    const allowedSet = sufficientAlternativeKeys ? new Set(sufficientAlternativeKeys) : null;
    const qualifyingChannels = usableChannels.filter(
      (c) =>
        (!allowedSet || allowedSet.has(c.indicatorKey)) &&
        (typeof sufficiencyThreshold !== 'number' ||
          (c.normalizedValue as number) >= sufficiencyThreshold)
    );
    const bestState = qualifyingChannels.some((c) => c.measurementState === 'measured')
      ? 'measured'
      : 'provisional';
    return {
      dimensionRecordId: recordId,
      indexId,
      dimensionId,
      entityId,
      property,
      dimensionType,
      measurementState: bestState,
      scalarValue: r07A04.normalizedValue,
      vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
      aggregationMethodId: 'A04',
      weightingPolicyId: null,
      indicatorIds,
      blockedReason: null,
      trustCeiling: bestState === 'measured' ? 'usable' : trustCeiling,
      formulaTrace: r07A04.formulaTrace,
      empiricalStatus: 'not_validated',
    };
  }

  // A05: Conditional Aggregation with Explicit Prerequisite States
  if (aggregationMethodId === 'A05') {
    if (
      !prerequisiteStates ||
      prerequisiteStates.length === 0 ||
      (conditionalSubAggregationMethodId !== 'A01' &&
        conditionalSubAggregationMethodId !== 'A02' &&
        conditionalSubAggregationMethodId !== 'A03' &&
        conditionalSubAggregationMethodId !== 'A04')
    ) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        'A05 conditional aggregation strictly requires non-empty prerequisiteStates and explicit conditionalSubAggregationMethodId ("A01" | "A02" | "A03" | "A04"); undocumented fallback is forbidden.'
      );
    }

    const failedPrereq = prerequisiteStates.find((p) => p.state === 'failed');
    if (failedPrereq) {
      return {
        dimensionRecordId: recordId,
        indexId,
        dimensionId,
        entityId,
        property,
        dimensionType,
        measurementState: 'excluded',
        scalarValue: null,
        vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
        aggregationMethodId: 'A05',
        weightingPolicyId: (weightingPolicyId as Q01WeightingPolicyId | null) ?? null,
        indicatorIds,
        blockedReason: `A05 prerequisite "${failedPrereq.id}" failed (${failedPrereq.reason ?? 'failed'}).`,
        trustCeiling,
        vetoTriggered: true,
        prerequisiteOutcome: 'failed',
        formulaTrace: `A05 -> excluded (prerequisite ${failedPrereq.id}=failed)`,
        empiricalStatus: 'not_validated',
      };
    }

    const indetPrereq = prerequisiteStates.find((p) => p.state === 'indeterminate');
    if (indetPrereq) {
      return {
        dimensionRecordId: recordId,
        indexId,
        dimensionId,
        entityId,
        property,
        dimensionType,
        measurementState: 'indeterminate',
        scalarValue: null,
        vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
        aggregationMethodId: 'A05',
        weightingPolicyId: (weightingPolicyId as Q01WeightingPolicyId | null) ?? null,
        indicatorIds,
        blockedReason: `A05 prerequisite "${indetPrereq.id}" indeterminate (distinct from failed/0).`,
        trustCeiling,
        vetoTriggered: false,
        prerequisiteOutcome: 'indeterminate',
        formulaTrace: `A05 -> indeterminate (prerequisite ${indetPrereq.id}=indeterminate)`,
        empiricalStatus: 'not_validated',
      };
    }

    const activeCond = indicators.filter(
      (i) =>
        (i.measurementState === 'measured' || i.measurementState === 'provisional') &&
        typeof i.normalizedValue === 'number' &&
        Number.isFinite(i.normalizedValue)
    );
    if (activeCond.length === 0) {
      return {
        dimensionRecordId: recordId,
        indexId,
        dimensionId,
        entityId,
        property,
        dimensionType,
        measurementState: 'missing',
        scalarValue: null,
        vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
        aggregationMethodId: 'A05',
        weightingPolicyId: (weightingPolicyId as Q01WeightingPolicyId | null) ?? null,
        indicatorIds,
        blockedReason: `A05 prerequisites fulfilled but zero usable indicators for ${conditionalSubAggregationMethodId}.`,
        trustCeiling,
        prerequisiteOutcome: 'fulfilled',
        formulaTrace: 'A05 -> missing (0 active indicators)',
        empiricalStatus: 'not_validated',
      };
    }

    let condResolvedWeights: Record<string, number> | null = null;
    if (conditionalSubAggregationMethodId === 'A01' || conditionalSubAggregationMethodId === 'A02') {
      if (conditionalSubAggregationMethodId === 'A02') {
        const neg = activeCond.find((i) => (i.normalizedValue as number) < 0);
        if (neg) {
          throw new Q01ScaleCompatibilityError(
            'QI03',
            neg.scale.scaleType,
            `A05(sub=A02) rejects negative input on "${neg.indicatorKey}".`
          );
        }
      }
      const wRes = resolveQ01ExplicitWeights({
        weightingPolicyId,
        itemKeys: activeCond.map((i) => i.indicatorKey),
        explicitWeights,
        usagePolicyTier,
        explicitDeclarationRationale,
        criticalityScores,
        dependabilityScores,
        spreadMetrics,
        methodologicalConventionId,
        calibrationEvidenceId,
      });
      condResolvedWeights = wRes.normalizedWeights;
    }

    const itemValues = Object.fromEntries(activeCond.map((i) => [i.indicatorKey, i.normalizedValue]));
    const r07A05 = evaluateRuleMathModel('A05', null, {
      itemValues,
      weights: condResolvedWeights ?? undefined,
      prerequisiteStates,
      conditionalSubAggregationMethodId,
      vetoThreshold,
      sufficientAlternativeKeys,
      sufficiencyThreshold,
    });
    if (!r07A05.valid) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        `A05(${conditionalSubAggregationMethodId}) failed: ${r07A05.reason}`
      );
    }
    const out = r07A05.r07Output?.q01AggregationOutput;
    const hasProvisional = activeCond.some((i) => i.measurementState === 'provisional');
    return {
      dimensionRecordId: recordId,
      indexId,
      dimensionId,
      entityId,
      property,
      dimensionType,
      measurementState: hasProvisional ? 'provisional' : 'measured',
      scalarValue: r07A05.normalizedValue,
      vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
      aggregationMethodId: 'A05',
      weightingPolicyId: (weightingPolicyId as Q01WeightingPolicyId | null) ?? null,
      indicatorIds,
      blockedReason: null,
      trustCeiling,
      vetoTriggered: out?.vetoTriggered,
      zeroCollapseOccurred: out?.zeroCollapseOccurred,
      prerequisiteOutcome: 'fulfilled',
      resolvedWeights: condResolvedWeights,
      formulaTrace: r07A05.formulaTrace,
      empiricalStatus: 'not_validated',
    };
  }

  // A06: Sequential Transformation Aggregation (strict ordered steps + K05 idempotency)
  if (aggregationMethodId === 'A06') {
    const candidateKeysToCheck = [
      ...(k05RuleOrderKeyToApply ? [k05RuleOrderKeyToApply] : []),
      ...((transformationSteps ?? [])
        .map((s) => s.k05OrderKey)
        .filter((k): k is string => Boolean(k))),
    ];
    if (transitionAudit) {
      const dupKey = candidateKeysToCheck.find((k) =>
        transitionAudit.alreadyAppliedK05OrderKeys.includes(k)
      );
      if (dupKey) {
        throw new Q01IndependenceViolationError(
          `QI06 violation: K05 modifier "${dupKey}" was already resolved in K05 PML and cannot be re-applied in A06.`
        );
      }
    }

    if (!transformationSteps || transformationSteps.length === 0) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        'A06 sequential transformation requires non-empty ordered transformationSteps (undocumented fallback multiplier is forbidden).'
      );
    }

    const baseInd = indicators.find(
      (i) =>
        (i.measurementState === 'measured' || i.measurementState === 'provisional') &&
        typeof i.normalizedValue === 'number' &&
        Number.isFinite(i.normalizedValue)
    );
    if (!baseInd || baseInd.normalizedValue === null) {
      return {
        dimensionRecordId: recordId,
        indexId,
        dimensionId,
        entityId,
        property,
        dimensionType,
        measurementState: 'missing',
        scalarValue: null,
        vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
        aggregationMethodId: 'A06',
        weightingPolicyId: null,
        indicatorIds,
        blockedReason: 'A06 requires finite baseline indicator.',
        trustCeiling,
        originalStateValue: null,
        modificationMultiplier: null,
        modifiedStateValue: null,
        appliedStepsTrace: [],
        formulaTrace: 'A06 -> missing baseline',
        empiricalStatus: 'not_validated',
      };
    }

    const r07A06 = evaluateRuleMathModel('A06', baseInd.normalizedValue, {
      transformationSteps,
    });
    if (!r07A06.valid) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        `A06 failed: ${r07A06.reason}`
      );
    }
    const out = r07A06.r07Output?.q01AggregationOutput;
    return {
      dimensionRecordId: recordId,
      indexId,
      dimensionId,
      entityId,
      property,
      dimensionType,
      measurementState: baseInd.measurementState,
      scalarValue: r07A06.normalizedValue,
      vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
      aggregationMethodId: 'A06',
      weightingPolicyId: null,
      indicatorIds,
      blockedReason: null,
      trustCeiling,
      originalStateValue: out?.originalStateValue ?? baseInd.normalizedValue,
      modifiedStateValue: out?.modifiedStateValue ?? r07A06.normalizedValue,
      appliedStepsTrace: out?.appliedStepsTrace ?? [],
      formulaTrace: r07A06.formulaTrace,
      empiricalStatus: 'not_validated',
    };
  }

  // A07: Bounded Interaction Aggregation (strict finite interaction bounds required)
  if (aggregationMethodId === 'A07') {
    if (
      typeof interactionMinBound !== 'number' ||
      !Number.isFinite(interactionMinBound) ||
      typeof interactionMaxBound !== 'number' ||
      !Number.isFinite(interactionMaxBound) ||
      interactionMinBound > interactionMaxBound
    ) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        'A07 bounded interaction aggregation strictly rejects unbounded or missing interactionMinBound/interactionMaxBound.'
      );
    }
    if (interactionTerm === undefined && interactionMatrix === undefined) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        'A07 bounded interaction aggregation requires explicit interactionTerm or interactionMatrix.'
      );
    }

    const activeInds = indicators.filter(
      (i) =>
        (i.measurementState === 'measured' || i.measurementState === 'provisional') &&
        typeof i.normalizedValue === 'number' &&
        Number.isFinite(i.normalizedValue)
    );
    if (activeInds.length === 0 && (typeof baseScalar !== 'number' || !Number.isFinite(baseScalar))) {
      return {
        dimensionRecordId: recordId,
        indexId,
        dimensionId,
        entityId,
        property,
        dimensionType,
        measurementState: 'missing',
        scalarValue: null,
        vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
        aggregationMethodId: 'A07',
        weightingPolicyId: (weightingPolicyId as Q01WeightingPolicyId | null) ?? null,
        indicatorIds,
        blockedReason: 'A07 requires active numeric indicators or finite baseScalar.',
        trustCeiling,
        formulaTrace: 'A07 -> missing baseline',
        empiricalStatus: 'not_validated',
      };
    }

    let resolvedWeights: Record<string, number> | null = null;
    if (baseScalar === undefined && activeInds.length > 0) {
      const wRes = resolveQ01ExplicitWeights({
        weightingPolicyId,
        itemKeys: activeInds.map((i) => i.indicatorKey),
        explicitWeights,
        usagePolicyTier,
        explicitDeclarationRationale,
        criticalityScores,
        dependabilityScores,
        spreadMetrics,
        methodologicalConventionId,
        calibrationEvidenceId,
      });
      resolvedWeights = wRes.normalizedWeights;
    }

    const itemValues = Object.fromEntries(activeInds.map((i) => [i.indicatorKey, i.normalizedValue]));
    const r07A07 = evaluateRuleMathModel('A07', null, {
      itemValues,
      weights: resolvedWeights ?? undefined,
      baseScalar,
      interactionTerm,
      interactionMatrix,
      interactionMinBound,
      interactionMaxBound,
    });
    if (!r07A07.valid) {
      throw new Q01ScaleCompatibilityError('QI04', 'ratio', `A07 failed: ${r07A07.reason}`);
    }
    const hasProvisional = activeInds.some((i) => i.measurementState === 'provisional');
    return {
      dimensionRecordId: recordId,
      indexId,
      dimensionId,
      entityId,
      property,
      dimensionType,
      measurementState: hasProvisional ? 'provisional' : 'measured',
      scalarValue: r07A07.normalizedValue,
      vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
      aggregationMethodId: 'A07',
      weightingPolicyId: resolvedWeights ? (weightingPolicyId as Q01WeightingPolicyId) : null,
      indicatorIds,
      blockedReason: null,
      trustCeiling,
      resolvedWeights,
      formulaTrace: r07A07.formulaTrace,
      empiricalStatus: 'not_validated',
    };
  }

  // A01, A02: require explicit weights & active numeric values
  if (aggSpec.requiresExplicitWeights && !weightingPolicyId) {
    throw new Q01ScaleCompatibilityError(
      'QI04',
      'ratio',
      `QI04 violation in dimension "${dimensionId}": "${aggregationMethodId}" forbids implicit equal weights; declare weightingPolicyId explicitly.`
    );
  }

  const activeIndicators = indicators.filter(
    (i) =>
      (i.measurementState === 'measured' || i.measurementState === 'provisional') &&
      typeof i.normalizedValue === 'number' &&
      Number.isFinite(i.normalizedValue)
  );

  if (activeIndicators.length === 0) {
    return {
      dimensionRecordId: recordId,
      indexId,
      dimensionId,
      entityId,
      property,
      dimensionType,
      measurementState: 'missing',
      scalarValue: null,
      vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
      aggregationMethodId,
      weightingPolicyId: (weightingPolicyId as Q01WeightingPolicyId | null) ?? null,
      indicatorIds,
      blockedReason: `No usable/provisional numeric indicators available for ${aggregationMethodId}.`,
      trustCeiling,
      formulaTrace: `${aggregationMethodId} -> missing (0 active indicators)`,
      empiricalStatus: 'not_validated',
    };
  }

  if (aggregationMethodId === 'A02') {
    const neg = activeIndicators.find((i) => (i.normalizedValue as number) < 0);
    if (neg) {
      throw new Q01ScaleCompatibilityError(
        'QI03',
        neg.scale.scaleType,
        `A02 weighted geometric mean rejects negative input on "${neg.indicatorKey}" (${neg.normalizedValue}).`
      );
    }
  }

  const activeKeys = activeIndicators.map((i) => i.indicatorKey);
  const resolvedWeightsResult = resolveQ01ExplicitWeights({
    weightingPolicyId,
    itemKeys: activeKeys,
    explicitWeights,
    usagePolicyTier,
    explicitDeclarationRationale,
    criticalityScores,
    dependabilityScores,
    spreadMetrics,
    methodologicalConventionId,
    calibrationEvidenceId,
  });

  const itemValues = Object.fromEntries(
    activeIndicators.map((i) => [i.indicatorKey, i.normalizedValue])
  );
  const r07Agg = evaluateRuleMathModel(aggregationMethodId, null, {
    itemValues,
    weights: resolvedWeightsResult.normalizedWeights,
  });

  if (!r07Agg.valid) {
    throw new Q01ScaleCompatibilityError(
      'QI04',
      'ratio',
      `${aggregationMethodId} failed: ${r07Agg.reason}`
    );
  }

  const out = r07Agg.r07Output?.q01AggregationOutput;
  const hasProvisional = activeIndicators.some((i) => i.measurementState === 'provisional');

  return {
    dimensionRecordId: recordId,
    indexId,
    dimensionId,
    entityId,
    property,
    dimensionType,
    measurementState: hasProvisional ? 'provisional' : 'measured',
    scalarValue: r07Agg.normalizedValue,
    vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
    aggregationMethodId,
    weightingPolicyId: resolvedWeightsResult.policyId,
    indicatorIds,
    blockedReason: null,
    trustCeiling,
    zeroCollapseOccurred: out?.zeroCollapseOccurred,
    resolvedWeights: resolvedWeightsResult.normalizedWeights,
    formulaTrace: r07Agg.formulaTrace,
    empiricalStatus: 'not_validated',
  };
}

/**
 * Separately identified optional mathematical model (NOT A01–A08).
 * Weighted harmonic mean requiring strictly positive inputs > 0 and explicit weights.
 */
export function evaluateWeightedHarmonicMean(params: {
  itemValues: Readonly<Record<string, number>>;
  weightingPolicyId: Q01WeightingPolicyId | string;
  explicitWeights?: Readonly<Record<string, number>> | null;
  explicitDeclarationRationale?: string;
  usagePolicyTier?: Q01UsagePolicyTier;
  calibrationEvidenceId?: string | null;
}): {
  modelId: 'weighted_harmonic_mean';
  scalarValue: number;
  resolvedWeights: Record<string, number>;
  formulaTrace: string;
  empiricalStatus: 'not_validated';
} {
  const keys = Object.keys(params.itemValues).sort((a, b) => a.localeCompare(b));
  const resolvedWeights = resolveQ01ExplicitWeights({
    weightingPolicyId: params.weightingPolicyId,
    itemKeys: keys,
    explicitWeights: params.explicitWeights,
    explicitDeclarationRationale: params.explicitDeclarationRationale,
    usagePolicyTier: params.usagePolicyTier,
    calibrationEvidenceId: params.calibrationEvidenceId,
  });
  const res = evaluateRuleMathModel('weighted_harmonic_mean', null, {
    itemValues: params.itemValues,
    weights: resolvedWeights.normalizedWeights,
  });
  if (!res.valid || res.normalizedValue === null) {
    throw new Q01ScaleCompatibilityError(
      'QI04',
      'ratio',
      `weighted_harmonic_mean failed: ${res.reason}`
    );
  }
  return {
    modelId: 'weighted_harmonic_mean',
    scalarValue: res.normalizedValue,
    resolvedWeights: resolvedWeights.normalizedWeights,
    formulaTrace: res.formulaTrace,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 3. Competing & Counteracting Channel Mathematics (Delegates strictly to safe_competing_ratio)
// ============================================================================

export interface EvaluateQ01CompetingChannelsParams {
  indexId: string;
  entityId: string;
  property: Q01MeasurementProperty;
  unit: string;
  supportiveChannels: ReadonlyArray<{ key: string; value: number; unit: string }>;
  constrainingChannels: ReadonlyArray<{ key: string; value: number; unit: string }>;
  /**
   * Optional high coexistence tension threshold on relativeBalance (default: 0.70)
   */
  highCoexistenceThreshold?: number;
}

export function evaluateQ01CompetingChannels(
  params: EvaluateQ01CompetingChannelsParams
): Q01ChannelBalanceRecord {
  const {
    indexId,
    entityId,
    property,
    unit,
    supportiveChannels,
    constrainingChannels,
    highCoexistenceThreshold = 0.7,
  } = params;

  const allChannels = [...supportiveChannels, ...constrainingChannels];
  for (const ch of allChannels) {
    if (!Number.isFinite(ch.value) || ch.value < 0) {
      throw new Q01NonFabricationError(
        `Competing channel "${ch.key}" requires finite non-negative magnitude (received ${String(ch.value)}).`
      );
    }
  }

  const distinctUnits = Array.from(new Set(allChannels.map((c) => c.unit)));
  const unitsCompatible = distinctUnits.length <= 1 && (distinctUnits.length === 0 || distinctUnits[0] === unit);

  const sRaw = round6(supportiveChannels.reduce((acc, c) => acc + c.value, 0));
  const cRaw = round6(constrainingChannels.reduce((acc, c) => acc + c.value, 0));

  const unitS = supportiveChannels[0]?.unit ?? unit;
  const unitC = constrainingChannels[0]?.unit ?? unit;

  // Delegate strictly to R07 safe_competing_ratio
  const ratioRes = evaluateRuleMathModel('safe_competing_ratio', sRaw, {
    challengeC: cRaw,
    unitS: unitsCompatible ? unit : unitS,
    unitC: unitsCompatible ? unit : distinctUnits.find((u) => u !== unitS) ?? unitC,
    scaleCompatible: unitsCompatible,
  });

  if (!ratioRes.valid || !ratioRes.r07Output?.safeCompetingRatioOutput) {
    throw new Q01ScaleCompatibilityError(
      'QI03',
      'signed_balance',
      `QI03/Competing Channels blocked: ${ratioRes.reason} (units detected: [${distinctUnits.join(', ')}], expected="${unit}").`
    );
  }

  const scr = ratioRes.r07Output.safeCompetingRatioOutput;
  const highCoexistenceTension =
    scr.coexistenceIntensity > 0 &&
    scr.relativeBalance !== null &&
    scr.relativeBalance >= highCoexistenceThreshold;

  return {
    channelBalanceId: buildQ01DeterministicRecordId('qch', [
      indexId,
      entityId,
      property,
      unit,
      sRaw,
      cRaw,
    ]),
    indexId,
    entityId,
    property,
    unit,
    supportingSumS: scr.strengthS,
    constrainingSumC: scr.challengeC,
    netBalance: scr.netOrientation,
    combinedIntensity: scr.combinedIntensity,
    coexistenceMin: scr.coexistenceIntensity,
    absoluteImbalance: scr.absoluteImbalance,
    relativeOrientation: scr.relativeOrientation,
    relativeBalance: scr.relativeBalance,
    denominatorZeroGuardApplied: scr.denominatorZeroGuardApplied,
    highCoexistenceTension,
    tensionNote: highCoexistenceTension
      ? `High dual-channel coexistence tension (S=${scr.strengthS}, C=${scr.challengeC}, relBalance=${scr.relativeBalance}) cannot be collapsed into netBalance=${scr.netOrientation} alone.`
      : null,
    empiricalStatus: 'not_validated',
  };
}
