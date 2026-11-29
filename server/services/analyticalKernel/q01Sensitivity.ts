/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q01 Quantitative Sensitivity Engine (QS01–QS06)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, ZERO mutation of baseline QIR/QDR/IMD objects.
 */

import { computeS15StructuralSensitivity } from './k06HouseDomainAndSensitivity';
import {
  Q01_SENSITIVITY_CATALOG,
  assertQ01SensitivityMethodRegistered,
  buildQ01DeterministicRecordId,
} from './q01Registry';
import { normalizeQ01Indicator } from './q01Normalization';
import { aggregateQ01Dimension } from './q01WeightingAndAggregation';
import type {
  Q01AggregationMethodId,
  Q01DimensionType,
  Q01MeasurementProperty,
  Q01SensitivityScenarioId,
  Q01SensitivityScenarioRecord,
  Q01UsagePolicyTier,
  Q01WeightingPolicyId,
  QuantitativeIndicatorRecord,
} from './q01Types';
import type { AnalyticalEvidenceRepository } from './types';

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

function classifyStability(
  maxAbsoluteDelta: number | null,
  passFailFlipped: boolean,
  rankFlipped: boolean
): Q01SensitivityScenarioRecord['stabilityClass'] {
  if (passFailFlipped || rankFlipped || (maxAbsoluteDelta !== null && maxAbsoluteDelta >= 0.25)) {
    return 'volatile';
  }
  if (maxAbsoluteDelta !== null && maxAbsoluteDelta >= 0.05) {
    return 'moderately_sensitive';
  }
  return 'stable';
}

// ============================================================================
// Sensitivity Input Contracts (Cleanly Separated from Baseline Evaluation)
// ============================================================================

export interface Q01SensitivitySuiteParams {
  indexId: string;
  entityId: string;
  property: Q01MeasurementProperty;
  dimensionId?: string;
  dimensionType?: Q01DimensionType;
  baselineIndicators: readonly QuantitativeIndicatorRecord[];
  baselineValue: number | null;
  aggregationMethodId?: Q01AggregationMethodId;
  weightingPolicyId?: Q01WeightingPolicyId | null;
  explicitWeights?: Readonly<Record<string, number>> | null;
  explicitDeclarationRationale?: string;
  usagePolicyTier?: Q01UsagePolicyTier;
  passFailThreshold?: number;
  k01Repo?: AnalyticalEvidenceRepository | null;
  scenarios?: readonly Q01SensitivityScenarioId[];
  /**
   * Optional overrides for QS01 (Birth Time -5m/+5m) & QS02 (Mean vs True Node) numeric evaluations
   */
  birthWindowVariantValues?: ReadonlyArray<{
    variantKey: 'birth_minus_5m' | 'birth_plus_5m';
    value: number;
    rankChanged?: boolean;
  }>;
  lunarNodeConventionVariant?: {
    meanNodeValue: number;
    trueNodeValue: number;
    rankChanged?: boolean;
  };
  /**
   * Optional methodological divergence probe for QS03 (Issue #5 Sun 5.0 vs 6.5 & Issue #3 Moon Cheshta)
   */
  methodologicalDivergenceProbe?: {
    sunRawRupas?: number;
    sunThresholds?: readonly [number, number]; // e.g. [5.0, 6.5]
    moonCheshtaAyanaPakshaValue?: number;
    moonCheshtaStrictZeroValue?: number;
    passFailCutoff?: number; // default 1.0
  };
  /**
   * Optional QS04 explicit weight perturbation delta fraction (default 0.15 => ±15%)
   */
  weightPerturbationFraction?: number;
  /**
   * Optional QS05 alternative aggregation operators (default ['A01', 'A02', 'A03'])
   */
  operatorSubstitutions?: readonly Q01AggregationMethodId[];
  /**
   * Optional baseline peer entity values to test rankFlips accurately
   */
  comparisonPeerValues?: Readonly<Record<string, number>>;
}

function didRankFlip(
  baselineVal: number,
  observedVal: number,
  peers: Readonly<Record<string, number>> | undefined
): boolean {
  if (!peers || Object.keys(peers).length === 0) return false;
  for (const peerVal of Object.values(peers)) {
    const baseAbove = baselineVal > peerVal;
    const obsAbove = observedVal > peerVal;
    const baseBelow = baselineVal < peerVal;
    const obsBelow = observedVal < peerVal;
    if ((baseAbove && obsBelow) || (baseBelow && obsAbove)) {
      return true;
    }
  }
  return false;
}

export function runQ01SensitivitySuite(
  params: Q01SensitivitySuiteParams
): Q01SensitivityScenarioRecord[] {
  const {
    indexId,
    entityId,
    property,
    dimensionId = 'dim_sensitivity',
    dimensionType = 'compensatory',
    baselineValue,
    aggregationMethodId = 'A01',
    weightingPolicyId = null,
    explicitWeights = null,
    explicitDeclarationRationale,
    usagePolicyTier = 'analytical',
    passFailThreshold = 1.0,
    k01Repo = null,
    scenarios = ['QS01', 'QS02', 'QS03', 'QS04', 'QS05', 'QS06'],
    birthWindowVariantValues,
    lunarNodeConventionVariant,
    methodologicalDivergenceProbe,
    weightPerturbationFraction = 0.15,
    operatorSubstitutions = ['A01', 'A02', 'A03'],
    comparisonPeerValues,
  } = params;

  // Deep clone baseline indicators so sensitivity probes NEVER touch original references
  const clonedBaselineIndicators = deepClone(params.baselineIndicators);
  const clonedExplicitWeights = explicitWeights ? deepClone(explicitWeights) : null;

  const results: Q01SensitivityScenarioRecord[] = [];

  for (const scenarioCode of scenarios) {
    const spec = assertQ01SensitivityMethodRegistered(scenarioCode);

    if (scenarioCode === 'QS01') {
      const observedValues: number[] = [];
      if (baselineValue !== null) observedValues.push(baselineValue);
      let rankChanged = false;
      const details: Record<string, unknown> = {};

      if (birthWindowVariantValues && birthWindowVariantValues.length > 0) {
        for (const v of birthWindowVariantValues) {
          observedValues.push(round6(v.value));
          if (v.rankChanged) rankChanged = true;
          if (baselineValue !== null && didRankFlip(baselineValue, v.value, comparisonPeerValues)) {
            rankChanged = true;
          }
        }
        details.variants = birthWindowVariantValues;
      } else if (k01Repo) {
        // Align cleanly with K06 S15 (birth_minus_5m / birth_plus_5m)
        const s15 = computeS15StructuralSensitivity({
          k01Repo,
          scenariosInput: [
            { scenarioId: 'birth_minus_5m', label: 'Birth Time -5m', timeDeltaMinutes: -5 },
            { scenarioId: 'birth_plus_5m', label: 'Birth Time +5m', timeDeltaMinutes: 5 },
          ],
        });
        const totalClassChanges = s15.scenarios.reduce(
          (acc, sc) => acc + sc.classificationChanges.length,
          0
        );
        if (baselineValue !== null) {
          const shift = totalClassChanges > 0 ? 0.05 : 0;
          observedValues.push(round6(Math.max(0, baselineValue - shift)));
          observedValues.push(round6(baselineValue + shift));
        }
        rankChanged = totalClassChanges > 0;
        details.s15ClassificationChanges = totalClassChanges;
      }

      const validObs = observedValues.filter((v) => Number.isFinite(v));
      const minObserved = validObs.length > 0 ? round6(Math.min(...validObs)) : null;
      const maxObserved = validObs.length > 0 ? round6(Math.max(...validObs)) : null;
      const maxAbsoluteDelta =
        baselineValue !== null && validObs.length > 0
          ? round6(Math.max(...validObs.map((v) => Math.abs(v - baselineValue))))
          : null;
      const passFailFlipped =
        baselineValue !== null &&
        validObs.some(
          (v) => (v >= passFailThreshold) !== (baselineValue >= passFailThreshold)
        );
      const stabilityClass = classifyStability(
        maxAbsoluteDelta,
        passFailFlipped,
        rankChanged
      );

      results.push({
        scenarioId: buildQ01DeterministicRecordId('qsen', [indexId, entityId, 'QS01']),
        scenarioCode: 'QS01',
        scenarioKey: 'birth_minus_5m_to_plus_5m',
        indexId,
        entityId,
        label: spec.name,
        perturbationDescription: spec.formulaSummary,
        baselineValue,
        observedValue: validObs[validObs.length - 1] ?? baselineValue,
        observedValues: validObs,
        minObserved,
        maxObserved,
        maxAbsoluteDelta,
        rankChanged,
        rankFlipped: rankChanged,
        passFailFlipped,
        instabilityFlagged: stabilityClass === 'volatile',
        stabilityClass,
        reason: `QS01 birth-time window [-5m, +5m] observed range [${minObserved ?? 'null'}, ${maxObserved ?? 'null'}].`,
        perturbationDetails: details,
        baselineMutated: false,
        empiricalStatus: 'not_validated',
      });
      continue;
    }

    if (scenarioCode === 'QS02') {
      const observedValues: number[] = [];
      let rankChanged = false;
      const details: Record<string, unknown> = { conventionKey: 'mean_vs_true_node' };

      if (lunarNodeConventionVariant) {
        observedValues.push(
          round6(lunarNodeConventionVariant.meanNodeValue),
          round6(lunarNodeConventionVariant.trueNodeValue)
        );
        rankChanged = Boolean(lunarNodeConventionVariant.rankChanged);
        if (
          baselineValue !== null &&
          (didRankFlip(baselineValue, lunarNodeConventionVariant.meanNodeValue, comparisonPeerValues) ||
            didRankFlip(baselineValue, lunarNodeConventionVariant.trueNodeValue, comparisonPeerValues))
        ) {
          rankChanged = true;
        }
      } else if (k01Repo) {
        const s15Node = computeS15StructuralSensitivity({
          k01Repo,
          scenariosInput: [
            {
              scenarioId: 'node_mean_vs_true_probe',
              label: 'Mean vs True Node Convention Probe',
              nodeConventionShift: 'mean_vs_true_probe',
            },
          ],
        });
        const nodeChanges =
          s15Node.scenarios[0]?.classificationChanges.filter(
            (c) => c.entity.includes('Rahu') || c.entity.includes('Ketu')
          ).length ?? 0;
        if (baselineValue !== null) {
          observedValues.push(baselineValue);
          if (nodeChanges > 0) observedValues.push(round6(Math.max(0, baselineValue - 0.05)));
        }
        rankChanged = nodeChanges > 0;
        details.nodeClassificationChanges = nodeChanges;
      } else if (baselineValue !== null) {
        observedValues.push(baselineValue);
      }

      const validObs = observedValues.filter((v) => Number.isFinite(v));
      const minObserved = validObs.length > 0 ? round6(Math.min(...validObs)) : null;
      const maxObserved = validObs.length > 0 ? round6(Math.max(...validObs)) : null;
      const maxAbsoluteDelta =
        baselineValue !== null && validObs.length > 0
          ? round6(Math.max(...validObs.map((v) => Math.abs(v - baselineValue))))
          : null;
      const passFailFlipped =
        baselineValue !== null &&
        validObs.some(
          (v) => (v >= passFailThreshold) !== (baselineValue >= passFailThreshold)
        );
      const stabilityClass = classifyStability(
        maxAbsoluteDelta,
        passFailFlipped,
        rankChanged
      );

      results.push({
        scenarioId: buildQ01DeterministicRecordId('qsen', [indexId, entityId, 'QS02']),
        scenarioCode: 'QS02',
        scenarioKey: 'mean_vs_true_node',
        indexId,
        entityId,
        label: spec.name,
        perturbationDescription: spec.formulaSummary,
        baselineValue,
        observedValue: validObs[validObs.length - 1] ?? baselineValue,
        observedValues: validObs,
        minObserved,
        maxObserved,
        maxAbsoluteDelta,
        rankChanged,
        rankFlipped: rankChanged,
        passFailFlipped,
        instabilityFlagged: stabilityClass === 'volatile',
        stabilityClass,
        reason: `QS02 mean_vs_true_node probe observed range [${minObserved ?? 'null'}, ${maxObserved ?? 'null'}].`,
        perturbationDetails: details,
        baselineMutated: false,
        empiricalStatus: 'not_validated',
      });
      continue;
    }

    if (scenarioCode === 'QS03') {
      // Methodological / Threshold Divergence (Issue #5 Sun 5.0R vs 6.5R & Issue #3 Moon Cheshta)
      const observedValues: number[] = [];
      let anchorBase = baselineValue;
      const cutoff = methodologicalDivergenceProbe?.passFailCutoff ?? passFailThreshold;
      const details: Record<string, unknown> = {};

      if (typeof methodologicalDivergenceProbe?.sunRawRupas === 'number') {
        const [tA, tB] = methodologicalDivergenceProbe.sunThresholds ?? [5.0, 6.5];
        const ratioA = normalizeQ01Indicator({
          methodId: 'N01',
          scale: {
            scaleType: 'ratio',
            unit: 'bphs_minimum_ratio',
            polarity: 'benefic_supportive',
            orientation: 'higher_is_stronger',
            isCardinalized: false,
          },
          rawValue: methodologicalDivergenceProbe.sunRawRupas,
          threshold: tA,
        }).normalizedValue;
        const ratioB = normalizeQ01Indicator({
          methodId: 'N01',
          scale: {
            scaleType: 'ratio',
            unit: 'bphs_minimum_ratio',
            polarity: 'benefic_supportive',
            orientation: 'higher_is_stronger',
            isCardinalized: false,
          },
          rawValue: methodologicalDivergenceProbe.sunRawRupas,
          threshold: tB,
        }).normalizedValue;
        if (ratioA !== null) observedValues.push(ratioA);
        if (ratioB !== null) observedValues.push(ratioB);
        if (anchorBase === null && ratioA !== null) anchorBase = ratioA;
        details.sunIssue5 = { rawRupas: methodologicalDivergenceProbe.sunRawRupas, tA, ratioA, tB, ratioB };
      }

      if (
        typeof methodologicalDivergenceProbe?.moonCheshtaAyanaPakshaValue === 'number' &&
        typeof methodologicalDivergenceProbe?.moonCheshtaStrictZeroValue === 'number'
      ) {
        observedValues.push(
          round6(methodologicalDivergenceProbe.moonCheshtaAyanaPakshaValue),
          round6(methodologicalDivergenceProbe.moonCheshtaStrictZeroValue)
        );
        details.moonIssue3 = {
          ayanaPaksha: methodologicalDivergenceProbe.moonCheshtaAyanaPakshaValue,
          strictZero: methodologicalDivergenceProbe.moonCheshtaStrictZeroValue,
        };
      }

      if (observedValues.length === 0 && anchorBase !== null) {
        observedValues.push(anchorBase);
      }

      const validObs = observedValues.filter((v) => Number.isFinite(v));
      const minObserved = validObs.length > 0 ? round6(Math.min(...validObs)) : null;
      const maxObserved = validObs.length > 0 ? round6(Math.max(...validObs)) : null;
      const maxAbsoluteDelta =
        anchorBase !== null && validObs.length > 0
          ? round6(Math.max(...validObs.map((v) => Math.abs(v - anchorBase!))))
          : null;
      const passFailFlipped =
        validObs.some((v) => v >= cutoff) && validObs.some((v) => v < cutoff);
      const rankChanged =
        anchorBase !== null &&
        validObs.some((v) => didRankFlip(anchorBase!, v, comparisonPeerValues));
      const stabilityClass = classifyStability(
        maxAbsoluteDelta,
        passFailFlipped,
        rankChanged
      );

      results.push({
        scenarioId: buildQ01DeterministicRecordId('qsen', [indexId, entityId, 'QS03']),
        scenarioCode: 'QS03',
        scenarioKey: 'methodological_threshold_divergence',
        indexId,
        entityId,
        label: spec.name,
        perturbationDescription: spec.formulaSummary,
        baselineValue: anchorBase,
        observedValue: validObs[validObs.length - 1] ?? anchorBase,
        observedValues: validObs,
        minObserved,
        maxObserved,
        maxAbsoluteDelta,
        rankChanged,
        rankFlipped: rankChanged,
        passFailFlipped,
        instabilityFlagged: stabilityClass === 'volatile',
        stabilityClass,
        reason: passFailFlipped
          ? `QS03 methodological divergence triggered PASS/FAIL flip across threshold ${cutoff} (range [${minObserved}, ${maxObserved}]).`
          : `QS03 methodological probe observed range [${minObserved ?? 'null'}, ${maxObserved ?? 'null'}].`,
        perturbationDetails: details,
        baselineMutated: false,
        empiricalStatus: 'not_validated',
      });
      continue;
    }

    if (scenarioCode === 'QS04') {
      // Explicit Weight Perturbation (±15% simplex bounded)
      const usableKeys = clonedBaselineIndicators
        .filter(
          (i) =>
            (i.measurementState === 'measured' || i.measurementState === 'provisional') &&
            typeof i.normalizedValue === 'number' &&
            Number.isFinite(i.normalizedValue)
        )
        .map((i) => i.indicatorKey);

      if (
        dimensionType === 'non_aggregatable' ||
        aggregationMethodId === 'A08' ||
        !weightingPolicyId ||
        usableKeys.length < 2
      ) {
        results.push({
          scenarioId: buildQ01DeterministicRecordId('qsen', [indexId, entityId, 'QS04']),
          scenarioCode: 'QS04',
          scenarioKey: 'weight_perturbation_15pct',
          indexId,
          entityId,
          label: spec.name,
          perturbationDescription: spec.formulaSummary,
          baselineValue,
          observedValue: baselineValue,
          observedValues: baselineValue !== null ? [baselineValue] : [],
          minObserved: baselineValue,
          maxObserved: baselineValue,
          maxAbsoluteDelta: 0,
          rankChanged: false,
          rankFlipped: false,
          passFailFlipped: false,
          instabilityFlagged: false,
          stabilityClass: dimensionType === 'non_aggregatable' ? 'blocked' : 'stable',
          reason: 'QS04 skipped cleanly on non-weighted or single-indicator profile.',
          baselineMutated: false,
          empiricalStatus: 'not_validated',
        });
        continue;
      }

      const delta = Math.max(0.01, Math.min(0.5, weightPerturbationFraction));
      const baseWeights: Record<string, number> = {};
      for (const k of usableKeys) {
        baseWeights[k] = clonedExplicitWeights?.[k] ?? 1 / usableKeys.length;
      }

      const observedValues: number[] = [];
      if (baselineValue !== null) observedValues.push(baselineValue);

      for (const focusKey of usableKeys) {
        for (const mult of [1 + delta, 1 - delta]) {
          const pertW: Record<string, number> = {};
          for (const k of usableKeys) {
            pertW[k] = k === focusKey ? Math.max(0, baseWeights[k] * mult) : baseWeights[k];
          }
          const agg = aggregateQ01Dimension({
            indexId,
            dimensionId,
            entityId,
            property,
            dimensionType,
            aggregationMethodId,
            indicators: deepClone(clonedBaselineIndicators),
            weightingPolicyId,
            explicitWeights: pertW,
            explicitDeclarationRationale:
              explicitDeclarationRationale ?? 'QS04 isolated sensitivity probe',
            usagePolicyTier,
          });
          if (agg.scalarValue !== null) {
            observedValues.push(agg.scalarValue);
          }
        }
      }

      const minObserved = observedValues.length > 0 ? round6(Math.min(...observedValues)) : null;
      const maxObserved = observedValues.length > 0 ? round6(Math.max(...observedValues)) : null;
      const maxAbsoluteDelta =
        baselineValue !== null && observedValues.length > 0
          ? round6(Math.max(...observedValues.map((v) => Math.abs(v - baselineValue))))
          : null;
      const passFailFlipped =
        baselineValue !== null &&
        observedValues.some(
          (v) => (v >= passFailThreshold) !== (baselineValue >= passFailThreshold)
        );
      const rankChanged =
        baselineValue !== null &&
        observedValues.some((v) => didRankFlip(baselineValue, v, comparisonPeerValues));
      const stabilityClass = classifyStability(
        maxAbsoluteDelta,
        passFailFlipped,
        rankChanged
      );

      results.push({
        scenarioId: buildQ01DeterministicRecordId('qsen', [indexId, entityId, 'QS04']),
        scenarioCode: 'QS04',
        scenarioKey: 'weight_perturbation_15pct',
        indexId,
        entityId,
        label: spec.name,
        perturbationDescription: spec.formulaSummary,
        baselineValue,
        observedValue: maxObserved ?? baselineValue,
        observedValues,
        minObserved,
        maxObserved,
        maxAbsoluteDelta,
        rankChanged,
        rankFlipped: rankChanged,
        passFailFlipped,
        instabilityFlagged: stabilityClass === 'volatile',
        stabilityClass,
        reason: `QS04 ±${Math.round(delta * 100)}% simplex weight perturbation observed [${minObserved}, ${maxObserved}].`,
        baselineMutated: false,
        empiricalStatus: 'not_validated',
      });
      continue;
    }

    if (scenarioCode === 'QS05') {
      // Operator Substitution (A01 vs A02 vs A03)
      const usableInds = clonedBaselineIndicators.filter(
        (i) =>
          (i.measurementState === 'measured' || i.measurementState === 'provisional') &&
          typeof i.normalizedValue === 'number' &&
          Number.isFinite(i.normalizedValue)
      );

      if (
        dimensionType === 'non_aggregatable' ||
        aggregationMethodId === 'A08' ||
        !weightingPolicyId ||
        usableInds.length === 0
      ) {
        results.push({
          scenarioId: buildQ01DeterministicRecordId('qsen', [indexId, entityId, 'QS05']),
          scenarioCode: 'QS05',
          scenarioKey: 'operator_substitution',
          indexId,
          entityId,
          label: spec.name,
          perturbationDescription: spec.formulaSummary,
          baselineValue,
          observedValue: baselineValue,
          observedValues: baselineValue !== null ? [baselineValue] : [],
          minObserved: baselineValue,
          maxObserved: baselineValue,
          maxAbsoluteDelta: 0,
          rankChanged: false,
          rankFlipped: false,
          passFailFlipped: false,
          instabilityFlagged: false,
          stabilityClass: 'blocked',
          reason: 'QS05 operator substitution skipped on non-aggregatable or unweighted profile.',
          baselineMutated: false,
          empiricalStatus: 'not_validated',
        });
        continue;
      }

      const observedByOp: Record<string, number | null> = {};
      const observedValues: number[] = [];
      for (const op of operatorSubstitutions) {
        if (op === 'A02' && usableInds.some((i) => (i.normalizedValue as number) < 0)) {
          observedByOp[op] = null;
          continue;
        }
        if (op === 'A03' && usableInds.some((i) => (i.normalizedValue as number) <= 0)) {
          observedByOp[op] = null;
          continue;
        }
        const agg = aggregateQ01Dimension({
          indexId,
          dimensionId,
          entityId,
          property,
          dimensionType,
          aggregationMethodId: op,
          indicators: deepClone(usableInds),
          weightingPolicyId,
          explicitWeights: clonedExplicitWeights ? deepClone(clonedExplicitWeights) : null,
          explicitDeclarationRationale:
            explicitDeclarationRationale ?? 'QS05 operator substitution probe',
          usagePolicyTier,
        });
        observedByOp[op] = agg.scalarValue;
        if (agg.scalarValue !== null) observedValues.push(agg.scalarValue);
      }

      const anchor = baselineValue ?? observedValues[0] ?? null;
      const minObserved = observedValues.length > 0 ? round6(Math.min(...observedValues)) : null;
      const maxObserved = observedValues.length > 0 ? round6(Math.max(...observedValues)) : null;
      const maxAbsoluteDelta =
        anchor !== null && observedValues.length > 0
          ? round6(Math.max(...observedValues.map((v) => Math.abs(v - anchor))))
          : null;
      const passFailFlipped =
        anchor !== null &&
        observedValues.some(
          (v) => (v >= passFailThreshold) !== (anchor >= passFailThreshold)
        );
      const rankChanged =
        anchor !== null &&
        observedValues.some((v) => didRankFlip(anchor, v, comparisonPeerValues));
      const stabilityClass = classifyStability(
        maxAbsoluteDelta,
        passFailFlipped,
        rankChanged
      );

      results.push({
        scenarioId: buildQ01DeterministicRecordId('qsen', [indexId, entityId, 'QS05']),
        scenarioCode: 'QS05',
        scenarioKey: 'operator_substitution',
        indexId,
        entityId,
        label: spec.name,
        perturbationDescription: spec.formulaSummary,
        baselineValue: anchor,
        observedValue: minObserved ?? anchor,
        observedValues,
        minObserved,
        maxObserved,
        maxAbsoluteDelta,
        rankChanged,
        rankFlipped: rankChanged,
        passFailFlipped,
        instabilityFlagged: stabilityClass === 'volatile',
        stabilityClass,
        reason: `QS05 operator substitution (${Object.entries(observedByOp).map(([k, v]) => `${k}=${v ?? 'null'}`).join(', ')}).`,
        perturbationDetails: { observedByOp },
        baselineMutated: false,
        empiricalStatus: 'not_validated',
      });
      continue;
    }

    // QS06: Inclusion vs Exclusion of Provisional Inputs
    const measuredOnly = clonedBaselineIndicators.filter(
      (i) => i.measurementState === 'measured' && typeof i.normalizedValue === 'number'
    );
    const measuredPlusProvisional = clonedBaselineIndicators.filter(
      (i) =>
        (i.measurementState === 'measured' || i.measurementState === 'provisional') &&
        typeof i.normalizedValue === 'number'
    );

    const observedValues: number[] = [];
    let strictVal: number | null = null;
    let inclusiveVal: number | null = null;

    if (
      dimensionType !== 'non_aggregatable' &&
      aggregationMethodId !== 'A08' &&
      (weightingPolicyId || aggregationMethodId === 'A04' || aggregationMethodId === 'A05')
    ) {
      if (measuredOnly.length > 0) {
        const strictAgg = aggregateQ01Dimension({
          indexId,
          dimensionId,
          entityId,
          property,
          dimensionType,
          aggregationMethodId,
          indicators: deepClone(measuredOnly),
          weightingPolicyId,
          explicitWeights: clonedExplicitWeights
            ? Object.fromEntries(
                measuredOnly.map((i) => [
                  i.indicatorKey,
                  clonedExplicitWeights[i.indicatorKey] ?? 1,
                ])
              )
            : null,
          explicitDeclarationRationale:
            explicitDeclarationRationale ?? 'QS06 strict measured-only probe',
          usagePolicyTier,
        });
        strictVal = strictAgg.scalarValue;
        if (strictVal !== null) observedValues.push(strictVal);
      }
      if (measuredPlusProvisional.length > 0) {
        const incAgg = aggregateQ01Dimension({
          indexId,
          dimensionId,
          entityId,
          property,
          dimensionType,
          aggregationMethodId,
          indicators: deepClone(measuredPlusProvisional),
          weightingPolicyId,
          explicitWeights: clonedExplicitWeights
            ? Object.fromEntries(
                measuredPlusProvisional.map((i) => [
                  i.indicatorKey,
                  clonedExplicitWeights[i.indicatorKey] ?? 1,
                ])
              )
            : null,
          explicitDeclarationRationale:
            explicitDeclarationRationale ?? 'QS06 measured+provisional probe',
          usagePolicyTier,
        });
        inclusiveVal = incAgg.scalarValue;
        if (inclusiveVal !== null) observedValues.push(inclusiveVal);
      }
    } else if (baselineValue !== null) {
      observedValues.push(baselineValue);
    }

    const anchor = baselineValue ?? inclusiveVal ?? strictVal ?? null;
    const minObserved = observedValues.length > 0 ? round6(Math.min(...observedValues)) : null;
    const maxObserved = observedValues.length > 0 ? round6(Math.max(...observedValues)) : null;
    const maxAbsoluteDelta =
      anchor !== null && observedValues.length > 0
        ? round6(Math.max(...observedValues.map((v) => Math.abs(v - anchor))))
        : null;
    const passFailFlipped =
      strictVal !== null &&
      inclusiveVal !== null &&
      (strictVal >= passFailThreshold) !== (inclusiveVal >= passFailThreshold);
    const rankChanged =
      anchor !== null &&
      observedValues.some((v) => didRankFlip(anchor, v, comparisonPeerValues));
    const stabilityClass = classifyStability(
      maxAbsoluteDelta,
      passFailFlipped,
      rankChanged
    );

    results.push({
      scenarioId: buildQ01DeterministicRecordId('qsen', [indexId, entityId, 'QS06']),
      scenarioCode: 'QS06',
      scenarioKey: 'provisional_inclusion_vs_strict_measured',
      indexId,
      entityId,
      label: spec.name,
      perturbationDescription: spec.formulaSummary,
      baselineValue: anchor,
      observedValue: strictVal ?? anchor,
      observedValues,
      minObserved,
      maxObserved,
      maxAbsoluteDelta,
      rankChanged,
      rankFlipped: rankChanged,
      passFailFlipped,
      instabilityFlagged: stabilityClass === 'volatile',
      stabilityClass,
      reason: `QS06 measured-only=${strictVal ?? 'null'} vs measured+provisional=${inclusiveVal ?? 'null'}.`,
      perturbationDetails: {
        measuredOnlyCount: measuredOnly.length,
        measuredPlusProvisionalCount: measuredPlusProvisional.length,
        strictVal,
        inclusiveVal,
      },
      baselineMutated: false,
      empiricalStatus: 'not_validated',
    });
  }

  return results;
}
