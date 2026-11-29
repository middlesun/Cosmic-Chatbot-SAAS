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
   * W04: post-weighting dependability factor per key in [0, 1]
   */
  dependabilityScores?: Readonly<Record<string, number>>;
  /**
   * W05: dispersion/spread metrics per key (or numeric series computed via distribution_statistics)
   */
  spreadMetrics?: Readonly<Record<string, number>>;
  dispersionSeriesByKey?: Readonly<Record<string, readonly number[]>>;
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

  // Check R08 tier eligibility (notably blocks W06 outside experimental tier)
  const usageEval = checkQ01UsagePolicy(policyId, usagePolicyTier);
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

  // W05 optional dispersion computation via R07 distribution_statistics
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
    // Adjust largest key by tiny rounding residual so simplex sum equals 1.000000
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
   * A04 optional threshold veto
   */
  vetoThreshold?: number;
  /**
   * A06 optional bounded multiplier parameters
   */
  modifierMultiplier?: number;
  minMultiplier?: number;
  maxMultiplier?: number;
  k05RuleOrderKeyToApply?: string;
  /**
   * A07 thresholded regime bands
   */
  regimeBands?: ReadonlyArray<{
    minInclusive: number;
    maxExclusive: number;
    outputValue: number;
    label: string;
  }>;
  /**
   * A08 reason for non-scalar preservation
   */
  nonAggregatableReason?: string;
  /**
   * Optional overrides for W03/W04/W05 weighting context
   */
  criticalityScores?: Readonly<Record<string, number>>;
  dependabilityScores?: Readonly<Record<string, number>>;
  spreadMetrics?: Readonly<Record<string, number>>;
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
    modifierMultiplier,
    minMultiplier,
    maxMultiplier,
    k05RuleOrderKeyToApply,
    regimeBands,
    nonAggregatableReason,
    criticalityScores,
    dependabilityScores,
    spreadMetrics,
  } = params;

  const aggSpec = assertQ01AggregationMethodRegistered(aggregationMethodId);

  // R08 tier check
  const usageEval = checkQ01UsagePolicy(aggregationMethodId, usagePolicyTier);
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

  // A08 Vector / Profile-Preserving Non-Scalar Aggregation (scalarValue = null ALWAYS)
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

  // QI03 Polarity alignment guard for compensatory scalar A01–A03, A07
  if (
    aggregationMethodId === 'A01' ||
    aggregationMethodId === 'A02' ||
    aggregationMethodId === 'A03' ||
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

  // A04 Mandatory Prerequisite Veto
  if (aggregationMethodId === 'A04') {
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
        aggregationMethodId: 'A04',
        weightingPolicyId: null,
        indicatorIds,
        blockedReason: `A04 prerequisite "${blocker.indicatorKey}" is ${blocker.measurementState}.`,
        trustCeiling,
        vetoTriggered: true,
        formulaTrace: `A04 -> null (prerequisite ${blocker.indicatorKey}=${blocker.measurementState})`,
        empiricalStatus: 'not_validated',
      };
    }
    const itemValues = Object.fromEntries(
      indicators.map((i) => [i.indicatorKey, i.normalizedValue])
    );
    const r07A04 = evaluateRuleMathModel('A04', null, {
      itemValues,
      vetoThreshold,
    });
    const vetoTriggered = Boolean(r07A04.r07Output?.q01AggregationOutput?.vetoTriggered);
    const hasProvisional = indicators.some((i) => i.measurementState === 'provisional');
    return {
      dimensionRecordId: recordId,
      indexId,
      dimensionId,
      entityId,
      property,
      dimensionType,
      measurementState: hasProvisional ? 'provisional' : 'measured',
      scalarValue: r07A04.normalizedValue,
      vectorValues: itemValues,
      aggregationMethodId: 'A04',
      weightingPolicyId: null,
      indicatorIds,
      blockedReason: vetoTriggered
        ? `A04 minimum ${r07A04.normalizedValue} below vetoThreshold=${vetoThreshold}.`
        : null,
      trustCeiling,
      vetoTriggered,
      formulaTrace: r07A04.formulaTrace,
      empiricalStatus: 'not_validated',
    };
  }

  // A05 Alternative Sufficient Envelope
  if (aggregationMethodId === 'A05') {
    const usableChannels = indicators.filter(
      (i) =>
        (i.measurementState === 'measured' || i.measurementState === 'provisional') &&
        typeof i.normalizedValue === 'number' &&
        Number.isFinite(i.normalizedValue)
    );
    const itemValues = Object.fromEntries(
      usableChannels.map((i) => [i.indicatorKey, i.normalizedValue])
    );
    const r07A05 = evaluateRuleMathModel('A05', null, { itemValues });
    if (!r07A05.valid || r07A05.normalizedValue === null) {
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
        weightingPolicyId: null,
        indicatorIds,
        blockedReason: 'A05: zero usable alternative channels.',
        trustCeiling,
        formulaTrace: r07A05.formulaTrace,
        empiricalStatus: 'not_validated',
      };
    }
    const bestState = usableChannels.some((c) => c.measurementState === 'measured')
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
      scalarValue: r07A05.normalizedValue,
      vectorValues: Object.fromEntries(indicators.map((i) => [i.indicatorKey, i.normalizedValue])),
      aggregationMethodId: 'A05',
      weightingPolicyId: null,
      indicatorIds,
      blockedReason: null,
      trustCeiling: bestState === 'measured' ? 'usable' : trustCeiling,
      formulaTrace: r07A05.formulaTrace,
      empiricalStatus: 'not_validated',
    };
  }

  // A06 Multiplicative Interaction Modifier (separate baseline vs modified + K05 idempotency check)
  if (aggregationMethodId === 'A06') {
    if (
      transitionAudit &&
      k05RuleOrderKeyToApply &&
      transitionAudit.alreadyAppliedK05OrderKeys.includes(k05RuleOrderKeyToApply)
    ) {
      throw new Q01IndependenceViolationError(
        `QI06 violation: K05 modifier "${k05RuleOrderKeyToApply}" was already resolved in K05 PML and cannot be re-applied in A06.`
      );
    }
    const baseInd = indicators.find(
      (i) => typeof i.normalizedValue === 'number' && Number.isFinite(i.normalizedValue)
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
        formulaTrace: 'A06 -> missing baseline',
        empiricalStatus: 'not_validated',
      };
    }
    const mult = modifierMultiplier ?? 1;
    const r07A06 = evaluateRuleMathModel('A06', baseInd.normalizedValue, {
      modifierMultiplier: mult,
      minMultiplier,
      maxMultiplier,
    });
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
      modificationMultiplier: out?.modificationMultiplier ?? mult,
      modifiedStateValue: out?.modifiedStateValue ?? r07A06.normalizedValue,
      formulaTrace: r07A06.formulaTrace,
      empiricalStatus: 'not_validated',
    };
  }

  // A01, A02, A03, A07: require explicit weights & active numeric values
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

  // Validate domain guards explicitly BEFORE calling R07 so violations raise crisp typed errors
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
  if (aggregationMethodId === 'A03') {
    const nonPos = activeIndicators.find((i) => (i.normalizedValue as number) <= 0);
    if (nonPos) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        nonPos.scale.scaleType,
        `A03 weighted harmonic mean requires strictly positive inputs (> 0); received ${nonPos.normalizedValue} on "${nonPos.indicatorKey}".`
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
  });

  const itemValues = Object.fromEntries(
    activeIndicators.map((i) => [i.indicatorKey, i.normalizedValue])
  );
  const r07Agg = evaluateRuleMathModel(aggregationMethodId, null, {
    itemValues,
    weights: resolvedWeightsResult.normalizedWeights,
    regimeBands,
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
