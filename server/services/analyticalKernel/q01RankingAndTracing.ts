/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q01 Ranking,
 * Reverse Contribution Tracing & Controlled Analytical Experiments Engine
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of baseline inputs.
 */

import {
  assertQ01AggregationMethodRegistered,
  assertQ01ExperimentModeRegistered,
  assertQ01ExplanationMethodRegistered,
  assertQ01RankingModeRegistered,
  assertQ01WeightingPolicyRegistered,
  buildQ01DeterministicRecordId,
} from './q01Registry';
import {
  aggregateQ01Dimension,
} from './q01WeightingAndAggregation';
import {
  Q01ScaleCompatibilityError,
  isClassicalSevenPlanet,
  isLunarNodeOrAscendant,
  type Q01AggregationMethodId,
  type Q01ContributionTrace,
  type Q01DimensionType,
  type Q01ExperimentModeId,
  type Q01ExperimentModeKey,
  type Q01ExperimentRun,
  type Q01ExplanationMethodId,
  type Q01MeasurementProperty,
  type Q01MeasurementState,
  type Q01ParetoDimensionSpec,
  type Q01PrerequisiteState,
  type Q01RankingModeId,
  type Q01RankingModeKey,
  type Q01RankingPairwiseRelationOutcome,
  type Q01RankingResult,
  type Q01SequentialTransformationStep,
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

function deepClone<T>(obj: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(obj);
  }
  return JSON.parse(JSON.stringify(obj)) as T;
}

// ============================================================================
// Canonical Mode Bidirectional Resolution (QM01–QM06 & QE01–QE06)
// ============================================================================

export const Q01_RANKING_MODE_ID_TO_KEY: Readonly<Record<Q01RankingModeId, Q01RankingModeKey>> =
  Object.freeze({
    QM01: 'strict_total_compatible',
    QM02: 'partial_order_with_uncertainty_bands',
    QM03: 'threshold_tier_grouping',
    QM04: 'matched_scenario_comparison',
    QM05: 'pareto_multi_objective',
    QM06: 'provisional_excluded_baseline',
  });

export const Q01_RANKING_KEY_TO_MODE_ID: Readonly<Record<Q01RankingModeKey, Q01RankingModeId>> =
  Object.freeze({
    strict_total_compatible: 'QM01',
    partial_order_with_uncertainty_bands: 'QM02',
    threshold_tier_grouping: 'QM03',
    matched_scenario_comparison: 'QM04',
    pareto_multi_objective: 'QM05',
    provisional_excluded_baseline: 'QM06',
  });

export const Q01_EXPERIMENT_MODE_ID_TO_KEY: Readonly<
  Record<Q01ExperimentModeId, Q01ExperimentModeKey>
> = Object.freeze({
  QE01: 'exclude_indicator',
  QE02: 'exclude_dimension',
  QE03: 'substitute_weighting',
  QE04: 'provisional_strictness_toggle',
  QE05: 'substitute_aggregation',
  QE06: 'substitute_methodological_variant',
});

export const Q01_EXPERIMENT_KEY_TO_MODE_ID: Readonly<
  Record<Q01ExperimentModeKey, Q01ExperimentModeId>
> = Object.freeze({
  exclude_indicator: 'QE01',
  exclude_dimension: 'QE02',
  substitute_weighting: 'QE03',
  provisional_strictness_toggle: 'QE04',
  substitute_aggregation: 'QE05',
  substitute_methodological_variant: 'QE06',
});

export function resolveQ01RankingMode(
  mode: Q01RankingModeId | Q01RankingModeKey | string
): { modeId: Q01RankingModeId; modeKey: Q01RankingModeKey } {
  if (mode in Q01_RANKING_KEY_TO_MODE_ID) {
    const modeKey = mode as Q01RankingModeKey;
    const modeId = Q01_RANKING_KEY_TO_MODE_ID[modeKey];
    assertQ01RankingModeRegistered(modeId);
    return { modeId, modeKey };
  }
  const spec = assertQ01RankingModeRegistered(mode);
  return {
    modeId: spec.methodId,
    modeKey: Q01_RANKING_MODE_ID_TO_KEY[spec.methodId],
  };
}

export function resolveQ01ExperimentMode(
  mode: Q01ExperimentModeId | Q01ExperimentModeKey | string
): { modeId: Q01ExperimentModeId; modeKey: Q01ExperimentModeKey } {
  if (mode in Q01_EXPERIMENT_KEY_TO_MODE_ID) {
    const modeKey = mode as Q01ExperimentModeKey;
    const modeId = Q01_EXPERIMENT_KEY_TO_MODE_ID[modeKey];
    assertQ01ExperimentModeRegistered(modeId);
    return { modeId, modeKey };
  }
  const spec = assertQ01ExperimentModeRegistered(mode);
  return {
    modeId: spec.methodId,
    modeKey: Q01_EXPERIMENT_MODE_ID_TO_KEY[spec.methodId],
  };
}

// ============================================================================
// 1. 6-Mode Subject Ranking & Partial-Order Engine (QM01–QM06)
// ============================================================================

export type Q01SubjectCategory =
  | 'classical_seven_planet'
  | 'lunar_node'
  | 'ascendant'
  | 'house'
  | 'configuration'
  | 'chart'
  | 'synthetic_entity'
  | string;

export interface Q01RankingCandidateEntity {
  entityId: string;
  subjectName?: string;
  entityCategory?: Q01SubjectCategory;
  scalarValue: number | null;
  sensitivityMinObserved?: number | null;
  sensitivityMaxObserved?: number | null;
  vectorDimensions?: Readonly<Record<string, number | null>>;
  measurementState?: Q01MeasurementState;
  trustCeiling?: PropagatedTrustLevel;
  isProvisional?: boolean;
  isNonAggregatable?: boolean;
  scenarioId?: string | null;
  /**
   * Optional per-scenario evaluations across shared scenarios. If one entity strictly outperforms
   * another across ALL shared matched scenarios, marginal interval overlap must not fabricate rank reversal.
   */
  matchedScenarioValues?: Readonly<Record<string, number | null>>;
  /**
   * Optional ordered gate/lexicographic keys for QM06/lexicographic priority tie-breaks
   */
  lexicographicGates?: readonly number[];
}

export interface Q01RankingTierBand {
  tierLabel: string;
  minInclusive: number;
  maxInclusive: number;
}

export interface EvaluateQ01RankingParams {
  indexId: string;
  mode: Q01RankingModeId | Q01RankingModeKey | string;
  entities: readonly Q01RankingCandidateEntity[];
  tieEpsilon?: number;
  matchedScenarioId?: string | null;
  tierBands?: readonly Q01RankingTierBand[];
  paretoDimensions?: readonly Q01ParetoDimensionSpec[];
  primaryCategory?: Q01SubjectCategory | null;
}

function resolveEntityCategory(e: Q01RankingCandidateEntity): Q01SubjectCategory {
  if (e.entityCategory) return e.entityCategory;
  const probe = e.subjectName ?? e.entityId;
  if (isClassicalSevenPlanet(probe)) return 'classical_seven_planet';
  if (probe === 'Rahu' || probe === 'Ketu' || /^rahu|ketu$/i.test(probe)) return 'lunar_node';
  if (probe === 'Ascendant' || isLunarNodeOrAscendant(probe)) return 'ascendant';
  if (/^house[:_]/i.test(probe)) return 'house';
  if (/^cfg[:_]|^yoga[:_]/i.test(probe)) return 'configuration';
  return 'synthetic_entity';
}

function getMatchedScenarioInvariantRelation(
  a: Q01RankingCandidateEntity,
  b: Q01RankingCandidateEntity,
  tieEpsilon: number
): { relation: 'a_above_b' | 'b_above_a' | 'none'; minMargin: number | null; scenariosChecked: number } {
  const mapA = a.matchedScenarioValues;
  const mapB = b.matchedScenarioValues;
  if (!mapA || !mapB) return { relation: 'none', minMargin: null, scenariosChecked: 0 };
  const sharedKeys = Object.keys(mapA).filter(
    (k) =>
      typeof mapA[k] === 'number' &&
      Number.isFinite(mapA[k]) &&
      typeof mapB[k] === 'number' &&
      Number.isFinite(mapB[k])
  );
  if (sharedKeys.length === 0) return { relation: 'none', minMargin: null, scenariosChecked: 0 };
  const diffs = sharedKeys.map((k) => (mapA[k] as number) - (mapB[k] as number));
  if (diffs.every((d) => d > tieEpsilon)) {
    return {
      relation: 'a_above_b',
      minMargin: round6(Math.min(...diffs)),
      scenariosChecked: sharedKeys.length,
    };
  }
  if (diffs.every((d) => -d > tieEpsilon)) {
    return {
      relation: 'b_above_a',
      minMargin: round6(Math.min(...diffs.map((d) => -d))),
      scenariosChecked: sharedKeys.length,
    };
  }
  return { relation: 'none', minMargin: null, scenariosChecked: sharedKeys.length };
}

function getEffectiveInterval(e: Q01RankingCandidateEntity): [number, number] | null {
  if (
    typeof e.sensitivityMinObserved === 'number' &&
    Number.isFinite(e.sensitivityMinObserved) &&
    typeof e.sensitivityMaxObserved === 'number' &&
    Number.isFinite(e.sensitivityMaxObserved)
  ) {
    const lo = Math.min(e.sensitivityMinObserved, e.sensitivityMaxObserved);
    const hi = Math.max(e.sensitivityMinObserved, e.sensitivityMaxObserved);
    return [lo, hi];
  }
  if (typeof e.scalarValue === 'number' && Number.isFinite(e.scalarValue)) {
    return [e.scalarValue, e.scalarValue];
  }
  return null;
}

function groupByTieEpsilon(
  sortedDesc: readonly Q01RankingCandidateEntity[],
  tieEpsilon: number
): string[][] {
  if (sortedDesc.length === 0) return [];
  const groups: string[][] = [];
  let currentGroup: string[] = [sortedDesc[0].entityId];
  let anchorVal = sortedDesc[0].scalarValue as number;

  for (let i = 1; i < sortedDesc.length; i++) {
    const cur = sortedDesc[i];
    const curVal = cur.scalarValue as number;
    if (Math.abs(anchorVal - curVal) <= tieEpsilon) {
      currentGroup.push(cur.entityId);
    } else {
      groups.push(currentGroup);
      currentGroup = [cur.entityId];
      anchorVal = curVal;
    }
  }
  if (currentGroup.length > 0) {
    groups.push(currentGroup);
  }
  return groups;
}

export function evaluateQ01Ranking(params: EvaluateQ01RankingParams): Q01RankingResult {
  const {
    indexId,
    mode,
    entities,
    tieEpsilon = 1e-6,
    matchedScenarioId = null,
    tierBands = [
      { tierLabel: 'high', minInclusive: 0.75, maxInclusive: Number.POSITIVE_INFINITY },
      { tierLabel: 'moderate', minInclusive: 0.45, maxInclusive: 0.749999 },
      { tierLabel: 'low', minInclusive: Number.NEGATIVE_INFINITY, maxInclusive: 0.449999 },
    ],
    paretoDimensions = [],
    primaryCategory = null,
  } = params;

  const { modeId, modeKey } = resolveQ01RankingMode(mode);

  // Pareto pre-flight validation (must declare >= 2 dimensions with explicit direction)
  if (modeKey === 'pareto_multi_objective') {
    if (paretoDimensions.length < 2) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        `Pareto multi-objective ranking (QM05) requires at least 2 dimensions; received ${paretoDimensions.length}.`
      );
    }
    for (const dim of paretoDimensions) {
      if (dim.direction !== 'higher_better' && dim.direction !== 'lower_better') {
        throw new Q01ScaleCompatibilityError(
          'QI03',
          'ratio',
          `Pareto multi-objective dimension "${dim.dimensionId}" must explicitly declare optimization direction ("higher_better" | "lower_better").`
        );
      }
    }
  }

  const normalizedEntities = entities.map((e) => ({
    entity: e,
    category: resolveEntityCategory(e),
  }));

  // Determine anchor category for cross-category isolation
  const anchorCategory =
    primaryCategory ??
    normalizedEntities.find((x) => x.category === 'classical_seven_planet')?.category ??
    normalizedEntities[0]?.category ??
    'synthetic_entity';

  const incomparablePairs: Q01RankingResult['incomparablePairs'] = [];
  const pairwiseRelations: NonNullable<Q01RankingResult['pairwiseRelations']> = [];
  const excludedEntityIds: string[] = [];

  // Record cross-category isolation explicitly
  const categoryEligible: Q01RankingCandidateEntity[] = [];
  const crossCategoryEntities: Array<{ entity: Q01RankingCandidateEntity; category: Q01SubjectCategory }> = [];

  for (const item of normalizedEntities) {
    if (item.category !== anchorCategory) {
      crossCategoryEntities.push(item);
      excludedEntityIds.push(item.entity.entityId);
    } else {
      categoryEligible.push(item.entity);
    }
  }

  for (const cross of crossCategoryEntities) {
    for (const base of categoryEligible) {
      incomparablePairs.push({
        entityA: base.entityId,
        entityB: cross.entity.entityId,
        reason: 'blocked_cross_category',
        detail: `Cross-category comparison blocked: "${base.entityId}" (${anchorCategory}) cannot be ranked directly against "${cross.entity.entityId}" (${cross.category}).`,
      });
      pairwiseRelations.push({
        entityA: base.entityId,
        entityB: cross.entity.entityId,
        outcome: 'blocked_cross_category',
        margin: null,
        detail: `Blocked cross-category (${anchorCategory} vs ${cross.category})`,
      });
    }
  }

  // Filter out non-aggregatable, missing, and (in QM06) provisional entities
  let comparable: Q01RankingCandidateEntity[] = [];
  for (const e of categoryEligible) {
    if (e.isNonAggregatable) {
      excludedEntityIds.push(e.entityId);
      for (const peer of categoryEligible) {
        if (peer.entityId !== e.entityId) {
          incomparablePairs.push({
            entityA: e.entityId,
            entityB: peer.entityId,
            reason: 'non_aggregatable',
            detail: `Entity "${e.entityId}" is marked non_aggregatable.`,
          });
        }
      }
      continue;
    }

    if (modeKey === 'matched_scenario_comparison') {
      const targetScenario = matchedScenarioId ?? categoryEligible.find((x) => x.scenarioId)?.scenarioId ?? null;
      if (targetScenario !== null && e.scenarioId !== targetScenario) {
        excludedEntityIds.push(e.entityId);
        continue;
      }
    }

    if (modeKey === 'provisional_excluded_baseline') {
      const isProv =
        Boolean(e.isProvisional) ||
        e.trustCeiling === 'provisional' ||
        e.trustCeiling === 'blocked' ||
        (e.measurementState !== undefined && e.measurementState !== 'measured');
      if (isProv) {
        excludedEntityIds.push(e.entityId);
        continue;
      }
    }

    if (modeKey === 'pareto_multi_objective') {
      const hasAllDims = paretoDimensions.every((d) => {
        const v = e.vectorDimensions?.[d.dimensionId];
        return typeof v === 'number' && Number.isFinite(v);
      });
      if (!hasAllDims) {
        excludedEntityIds.push(e.entityId);
        continue;
      }
    } else if (typeof e.scalarValue !== 'number' || !Number.isFinite(e.scalarValue)) {
      excludedEntityIds.push(e.entityId);
      continue;
    }

    comparable.push(e);
  }

  // Also emit matched_scenario cross-scenario incomparable pairs if mixed scenarioIds were supplied
  if (modeKey === 'matched_scenario_comparison') {
    const distinctScenarios = Array.from(
      new Set(categoryEligible.map((e) => e.scenarioId).filter((s): s is string => Boolean(s)))
    );
    if (distinctScenarios.length > 1) {
      const targetScenario = matchedScenarioId ?? distinctScenarios[0];
      const mismatched = categoryEligible.filter(
        (e) => e.scenarioId && e.scenarioId !== targetScenario
      );
      for (const m of mismatched) {
        for (const ok of comparable) {
          incomparablePairs.push({
            entityA: ok.entityId,
            entityB: m.entityId,
            reason: 'incomparable',
            detail: `Matched-scenario comparison (QM04) isolated "${ok.scenarioId}" from mismatched "${m.scenarioId}".`,
          });
        }
      }
    }
  }

  const comparableEntityIds = comparable.map((e) => e.entityId);
  let orderedGroups: string[][] = [];
  let paretoFrontierIds: string[] = [];
  const dominatedByMap: Record<string, string[]> = {};
  let tierGroups: Q01RankingResult['tierGroups'] | undefined;

  if (modeKey === 'pareto_multi_objective') {
    for (const e of comparable) {
      dominatedByMap[e.entityId] = [];
    }
    for (let i = 0; i < comparable.length; i++) {
      for (let j = 0; j < comparable.length; j++) {
        if (i === j) continue;
        const a = comparable[i];
        const b = comparable[j];
        // Does b Pareto-dominate a? (b >= a in all dims & strictly > in at least one)
        let bNoWorseAll = true;
        let bStrictlyBetterOne = false;
        for (const dim of paretoDimensions) {
          const valA = a.vectorDimensions![dim.dimensionId] as number;
          const valB = b.vectorDimensions![dim.dimensionId] as number;
          if (dim.direction === 'higher_better') {
            if (valB + tieEpsilon < valA) bNoWorseAll = false;
            if (valB - valA > tieEpsilon) bStrictlyBetterOne = true;
          } else {
            if (valB - tieEpsilon > valA) bNoWorseAll = false;
            if (valA - valB > tieEpsilon) bStrictlyBetterOne = true;
          }
        }
        if (bNoWorseAll && bStrictlyBetterOne) {
          dominatedByMap[a.entityId].push(b.entityId);
        }
      }
    }

    paretoFrontierIds = comparable
      .filter((e) => dominatedByMap[e.entityId].length === 0)
      .map((e) => e.entityId);

    // Pairwise trade-off incomparability between Pareto frontier members
    for (let i = 0; i < paretoFrontierIds.length; i++) {
      for (let j = i + 1; j < paretoFrontierIds.length; j++) {
        const idA = paretoFrontierIds[i];
        const idB = paretoFrontierIds[j];
        incomparablePairs.push({
          entityA: idA,
          entityB: idB,
          reason: 'incomparable',
          detail: 'Both entities lie on non-dominated Pareto multi-objective frontier (QM05).',
        });
        pairwiseRelations.push({
          entityA: idA,
          entityB: idB,
          outcome: 'incomparable_overlapping_uncertainty',
          margin: null,
          detail: 'Non-dominated Pareto trade-off frontier members.',
        });
      }
    }

    // Group ordered tiers: frontier first, then dominated sorted by dominance count ascending
    const remaining = comparable
      .filter((e) => dominatedByMap[e.entityId].length > 0)
      .sort((a, b) => dominatedByMap[a.entityId].length - dominatedByMap[b.entityId].length);
    orderedGroups = [
      ...(paretoFrontierIds.length > 0 ? [paretoFrontierIds] : []),
      ...(remaining.length > 0 ? [remaining.map((e) => e.entityId)] : []),
    ];
  } else if (modeKey === 'partial_order_with_uncertainty_bands') {
    // Check every pair within comparable using [sensitivityMinObserved, sensitivityMaxObserved]
    const intervals = new Map<string, [number, number]>();
    for (const e of comparable) {
      const iv = getEffectiveInterval(e);
      if (iv) intervals.set(e.entityId, iv);
    }

    const strictlyAboveCount = new Map<string, number>();
    const strictlyBelowCount = new Map<string, number>();
    for (const e of comparable) {
      strictlyAboveCount.set(e.entityId, 0);
      strictlyBelowCount.set(e.entityId, 0);
    }

    for (let i = 0; i < comparable.length; i++) {
      for (let j = i + 1; j < comparable.length; j++) {
        const a = comparable[i];
        const b = comparable[j];
        const ivA = intervals.get(a.entityId)!;
        const ivB = intervals.get(b.entityId)!;
        const scalarA = a.scalarValue as number;
        const scalarB = b.scalarValue as number;

        const matchedRel = getMatchedScenarioInvariantRelation(a, b, tieEpsilon);
        if (Math.abs(scalarA - scalarB) <= tieEpsilon && Math.abs(ivA[0] - ivB[0]) <= tieEpsilon && Math.abs(ivA[1] - ivB[1]) <= tieEpsilon && matchedRel.relation === 'none') {
          pairwiseRelations.push({
            entityA: a.entityId,
            entityB: b.entityId,
            outcome: 'tie',
            margin: 0,
            detail: `Scalar & interval tie within epsilon=${tieEpsilon}.`,
          });
        } else if (matchedRel.relation === 'a_above_b') {
          strictlyAboveCount.set(a.entityId, (strictlyAboveCount.get(a.entityId) ?? 0) + 1);
          strictlyBelowCount.set(b.entityId, (strictlyBelowCount.get(b.entityId) ?? 0) + 1);
          pairwiseRelations.push({
            entityA: a.entityId,
            entityB: b.entityId,
            outcome: 'strictly_above',
            margin: matchedRel.minMargin,
            detail: `Matched-scenario invariant dominance across ${matchedRel.scenariosChecked} shared scenario(s) (marginal intervals [${ivA[0]}, ${ivA[1]}] vs [${ivB[0]}, ${ivB[1]}] do not override).`,
          });
        } else if (matchedRel.relation === 'b_above_a') {
          strictlyAboveCount.set(b.entityId, (strictlyAboveCount.get(b.entityId) ?? 0) + 1);
          strictlyBelowCount.set(a.entityId, (strictlyBelowCount.get(a.entityId) ?? 0) + 1);
          pairwiseRelations.push({
            entityA: a.entityId,
            entityB: b.entityId,
            outcome: 'strictly_below',
            margin: matchedRel.minMargin,
            detail: `Matched-scenario invariant dominance across ${matchedRel.scenariosChecked} shared scenario(s) (marginal intervals [${ivB[0]}, ${ivB[1]}] vs [${ivA[0]}, ${ivA[1]}] do not override).`,
          });
        } else if (ivA[0] > ivB[1] + tieEpsilon) {
          strictlyAboveCount.set(a.entityId, (strictlyAboveCount.get(a.entityId) ?? 0) + 1);
          strictlyBelowCount.set(b.entityId, (strictlyBelowCount.get(b.entityId) ?? 0) + 1);
          pairwiseRelations.push({
            entityA: a.entityId,
            entityB: b.entityId,
            outcome: 'strictly_above',
            margin: round6(ivA[0] - ivB[1]),
            detail: `[${ivA[0]}, ${ivA[1]}] strictly dominates [${ivB[0]}, ${ivB[1]}].`,
          });
        } else if (ivB[0] > ivA[1] + tieEpsilon) {
          strictlyAboveCount.set(b.entityId, (strictlyAboveCount.get(b.entityId) ?? 0) + 1);
          strictlyBelowCount.set(a.entityId, (strictlyBelowCount.get(a.entityId) ?? 0) + 1);
          pairwiseRelations.push({
            entityA: a.entityId,
            entityB: b.entityId,
            outcome: 'strictly_below',
            margin: round6(ivB[0] - ivA[1]),
            detail: `[${ivB[0]}, ${ivB[1]}] strictly dominates [${ivA[0]}, ${ivA[1]}].`,
          });
        } else {
          incomparablePairs.push({
            entityA: a.entityId,
            entityB: b.entityId,
            reason: 'incomparable',
            detail: `Overlapping sensitivity intervals: ${a.entityId} [${ivA[0]}, ${ivA[1]}] vs ${b.entityId} [${ivB[0]}, ${ivB[1]}].`,
          });
          pairwiseRelations.push({
            entityA: a.entityId,
            entityB: b.entityId,
            outcome: 'incomparable_overlapping_uncertainty',
            margin: null,
            detail: `Overlapping bands [${ivA[0]}, ${ivA[1]}] vs [${ivB[0]}, ${ivB[1]}].`,
          });
        }
      }
    }

    // Topological layer ordering: entities dominated by 0 peers form top frontier, etc.
    const sorted = [...comparable].sort(
      (a, b) =>
        (strictlyBelowCount.get(a.entityId) ?? 0) - (strictlyBelowCount.get(b.entityId) ?? 0) ||
        (b.scalarValue as number) - (a.scalarValue as number) ||
        a.entityId.localeCompare(b.entityId)
    );
    const layerBuckets = new Map<number, string[]>();
    for (const e of sorted) {
      const below = strictlyBelowCount.get(e.entityId) ?? 0;
      if (!layerBuckets.has(below)) layerBuckets.set(below, []);
      layerBuckets.get(below)!.push(e.entityId);
    }
    orderedGroups = Array.from(layerBuckets.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, ids]) => ids);
    paretoFrontierIds = orderedGroups[0] ?? [];
  } else if (modeKey === 'threshold_tier_grouping') {
    const sortedTiers = [...tierBands].sort((a, b) => b.minInclusive - a.minInclusive);
    tierGroups = sortedTiers.map((band) => {
      const members = comparable
        .filter((e) => {
          const v = e.scalarValue as number;
          return v >= band.minInclusive && v <= band.maxInclusive;
        })
        .sort((a, b) => (b.scalarValue as number) - (a.scalarValue as number) || a.entityId.localeCompare(b.entityId));
      return {
        tierLabel: band.tierLabel,
        minInclusive: band.minInclusive,
        maxInclusive: band.maxInclusive,
        entityIds: members.map((m) => m.entityId),
      };
    });
    orderedGroups = tierGroups.map((t) => t.entityIds).filter((ids) => ids.length > 0);
    paretoFrontierIds = orderedGroups[0] ?? [];
  } else {
    // QM01 strict_total_compatible, QM04 matched_scenario_comparison, QM06 provisional_excluded_baseline
    const sorted = [...comparable].sort((a, b) => {
      // Optional lexicographic gates take priority in QM06 if provided
      if (modeKey === 'provisional_excluded_baseline' && (a.lexicographicGates || b.lexicographicGates)) {
        const gatesA = a.lexicographicGates ?? [];
        const gatesB = b.lexicographicGates ?? [];
        const maxLen = Math.max(gatesA.length, gatesB.length);
        for (let k = 0; k < maxLen; k++) {
          const ga = gatesA[k] ?? 0;
          const gb = gatesB[k] ?? 0;
          if (Math.abs(gb - ga) > tieEpsilon) return gb - ga;
        }
      }
      const diff = (b.scalarValue as number) - (a.scalarValue as number);
      if (Math.abs(diff) > tieEpsilon) return diff;
      return a.entityId.localeCompare(b.entityId);
    });

    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i];
        const b = sorted[j];
        const diff = round6((a.scalarValue as number) - (b.scalarValue as number));
        const outcome: Q01RankingPairwiseRelationOutcome =
          Math.abs(diff) <= tieEpsilon
            ? 'tie'
            : diff > 0
            ? 'strictly_above'
            : 'strictly_below';
        pairwiseRelations.push({
          entityA: a.entityId,
          entityB: b.entityId,
          outcome,
          margin: diff,
          detail:
            outcome === 'tie'
              ? `Tie within epsilon=${tieEpsilon}`
              : `${a.entityId} (${a.scalarValue}) vs ${b.entityId} (${b.scalarValue})`,
        });
      }
    }

    orderedGroups = groupByTieEpsilon(sorted, tieEpsilon);
    paretoFrontierIds = orderedGroups[0] ?? [];
  }

  return {
    rankingId: buildQ01DeterministicRecordId('qrk', [
      indexId,
      modeId,
      comparableEntityIds.join(','),
      matchedScenarioId ?? 'none',
    ]),
    indexId,
    modeId,
    modeKey,
    comparableEntityIds,
    excludedEntityIds,
    orderedGroups,
    ...(tierGroups ? { tierGroups } : {}),
    incomparablePairs,
    pairwiseRelations,
    paretoFrontierIds,
    ...(modeKey === 'pareto_multi_objective' ? { dominatedByMap } : {}),
    ...(modeKey === 'matched_scenario_comparison' ? { matchedScenarioId } : {}),
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 2. Reverse Contribution Trace & Refusal Engine (QX01–QX04)
// ============================================================================

export interface TraceQ01ContributionParams {
  indexId: string;
  dimensionId: string;
  dimensionType: Q01DimensionType;
  entityId: string;
  property: Q01MeasurementProperty;
  indicators: readonly QuantitativeIndicatorRecord[];
  aggregationMethodId: Q01AggregationMethodId;
  weightingPolicyId?: Q01WeightingPolicyId | null;
  explicitWeights?: Readonly<Record<string, number>> | null;
  usagePolicyTier?: Q01UsagePolicyTier;
  explicitDeclarationRationale?: string;
  explanationMethodId?: Q01ExplanationMethodId;
  vetoThreshold?: number;
  sufficientAlternativeKeys?: readonly string[];
  sufficiencyThreshold?: number;
  prerequisiteStates?: readonly Q01PrerequisiteState[];
  conditionalSubAggregationMethodId?: 'A01' | 'A02' | 'A03' | 'A04';
  transformationSteps?: readonly Q01SequentialTransformationStep[];
  baseScalar?: number;
  interactionTerm?: number;
  interactionMatrix?: Readonly<Record<string, Readonly<Record<string, number>>>>;
  interactionMinBound?: number;
  interactionMaxBound?: number;
  numericalTolerance?: number;
  criticalityScores?: Readonly<Record<string, number>>;
  dependabilityScores?: Readonly<Record<string, number>>;
  spreadMetrics?: Readonly<Record<string, number>>;
}

export function traceQ01Contribution(
  params: TraceQ01ContributionParams
): Q01ContributionTrace {
  const {
    indexId,
    dimensionId,
    dimensionType,
    entityId,
    property,
    indicators,
    aggregationMethodId,
    weightingPolicyId = null,
    explicitWeights = null,
    usagePolicyTier = 'analytical',
    explicitDeclarationRationale,
    explanationMethodId,
    vetoThreshold,
    sufficientAlternativeKeys,
    sufficiencyThreshold,
    prerequisiteStates,
    conditionalSubAggregationMethodId,
    transformationSteps,
    baseScalar,
    interactionTerm,
    interactionMatrix,
    interactionMinBound,
    interactionMaxBound,
    numericalTolerance = 1e-6,
    criticalityScores,
    dependabilityScores,
    spreadMetrics,
  } = params;

  assertQ01AggregationMethodRegistered(aggregationMethodId);
  const effectiveExplId: Q01ExplanationMethodId =
    explanationMethodId ?? (aggregationMethodId === 'A01' ? 'QX01' : 'QX02');
  assertQ01ExplanationMethodRegistered(effectiveExplId);

  const clonedIndicators = deepClone(indicators) as QuantitativeIndicatorRecord[];
  const baselineQdr = aggregateQ01Dimension({
    indexId,
    dimensionId,
    dimensionType,
    entityId,
    property,
    indicators: clonedIndicators,
    aggregationMethodId,
    weightingPolicyId,
    explicitWeights,
    usagePolicyTier,
    explicitDeclarationRationale,
    vetoThreshold,
    sufficientAlternativeKeys,
    sufficiencyThreshold,
    prerequisiteStates,
    conditionalSubAggregationMethodId,
    transformationSteps,
    baseScalar,
    interactionTerm,
    interactionMatrix,
    interactionMinBound,
    interactionMaxBound,
    criticalityScores,
    dependabilityScores,
    spreadMetrics,
  });

  const activeIndicators = clonedIndicators.filter(
    (i) =>
      (i.measurementState === 'measured' || i.measurementState === 'provisional') &&
      typeof i.normalizedValue === 'number' &&
      Number.isFinite(i.normalizedValue)
  );

  // Counterfactual marginal exclusion (QX02) computed safely for every indicator on isolated clones
  const computeCounterfactuals = (): NonNullable<
    Q01ContributionTrace['counterfactualAblationDeltas']
  > => {
    const out: NonNullable<Q01ContributionTrace['counterfactualAblationDeltas']> = [];
    for (const ind of activeIndicators) {
      const remaining = deepClone(
        clonedIndicators.filter((x) => x.indicatorKey !== ind.indicatorKey)
      );
      let ablatedScalar: number | null = null;
      if (remaining.length > 0) {
        try {
          const ablatedWeights = explicitWeights
            ? Object.fromEntries(
                Object.entries(explicitWeights).filter(([k]) => k !== ind.indicatorKey)
              )
            : null;
          const ablatedQdr = aggregateQ01Dimension({
            indexId,
            dimensionId,
            dimensionType,
            entityId,
            property,
            indicators: remaining,
            aggregationMethodId,
            weightingPolicyId,
            explicitWeights: ablatedWeights,
            usagePolicyTier,
            explicitDeclarationRationale,
            vetoThreshold,
            sufficientAlternativeKeys,
            sufficiencyThreshold,
            prerequisiteStates,
            conditionalSubAggregationMethodId,
            transformationSteps,
            baseScalar,
            interactionTerm,
            interactionMatrix,
            interactionMinBound,
            interactionMaxBound,
            criticalityScores,
            dependabilityScores,
            spreadMetrics,
          });
          ablatedScalar = ablatedQdr.scalarValue;
        } catch {
          ablatedScalar = null;
        }
      }

      const delta =
        baselineQdr.scalarValue !== null && ablatedScalar !== null
          ? round6(baselineQdr.scalarValue - ablatedScalar)
          : null;
      out.push({
        key: ind.indicatorKey,
        indicatorId: ind.indicatorId,
        ablatedValue: ablatedScalar,
        delta,
        direction:
          delta === null
            ? 'blocked'
            : delta > 1e-6
            ? 'removing_decreases'
            : delta < -1e-6
            ? 'removing_increases'
            : 'neutral',
      });
    }
    return out;
  };

  if (aggregationMethodId === 'A01') {
    const resolvedWeights = baselineQdr.resolvedWeights ?? {};
    const rawTerms = activeIndicators.map((ind) => {
      const w = resolvedWeights[ind.indicatorKey] ?? 0;
      const v = ind.normalizedValue as number;
      const exactContrib = w * v;
      return {
        key: ind.indicatorKey,
        indicatorId: ind.indicatorId,
        contributingEvidenceIds: [...ind.sourceEvidenceIds],
        weight: round6(w),
        value: round6(v),
        exactContrib,
        contribution: round6(exactContrib),
      };
    });

    const totalExactContrib = rawTerms.reduce((acc, t) => acc + t.exactContrib, 0);
    const totalContrib = round6(totalExactContrib);
    const reconstructionError =
      baselineQdr.scalarValue !== null
        ? round6(Math.abs(totalExactContrib - baselineQdr.scalarValue))
        : null;
    const withinNumericalTolerance =
      reconstructionError !== null && reconstructionError <= numericalTolerance;

    const hasPositive = rawTerms.some((t) => t.exactContrib > 1e-12);
    const hasNegative = rawTerms.some((t) => t.exactContrib < -1e-12);
    const hasMixedSigns = hasPositive && hasNegative;
    const isZeroTotal = Math.abs(totalExactContrib) <= 1e-12;
    const percentageAttributionAllowed =
      rawTerms.length > 0 && !hasMixedSigns && !isZeroTotal;
    const percentageAttributionBlockedReason = !percentageAttributionAllowed
      ? rawTerms.length === 0
        ? 'No active linear terms available for percentage share calculation.'
        : hasMixedSigns
        ? 'Mixed-sign contributions cannot be expressed as additive percentage shares (only raw w_i * x_i contributions preserve exact reconstruction).'
        : 'Near-zero total contribution prevents meaningful division for percentage shares.'
      : null;

    let linearShares: NonNullable<Q01ContributionTrace['linearShares']>;
    let shareSum: number | null = null;

    if (percentageAttributionAllowed) {
      linearShares = rawTerms.map((t) => {
        const share = t.exactContrib / totalExactContrib;
        return {
          key: t.key,
          indicatorId: t.indicatorId,
          contributingEvidenceIds: t.contributingEvidenceIds,
          weight: t.weight,
          value: t.value,
          contribution: t.contribution,
          contributionShare: round6(share),
          sharePct: round6(share * 100),
        };
      });
      shareSum = round6(linearShares.reduce((acc, s) => acc + (s.contributionShare ?? 0), 0));
      if (linearShares.length > 0 && Math.abs(shareSum - 1.0) > 1e-6) {
        const drift = round6(1.0 - shareSum);
        const last = linearShares[linearShares.length - 1];
        last.contributionShare = round6((last.contributionShare ?? 0) + drift);
        last.sharePct = round6((last.contributionShare ?? 0) * 100);
        shareSum = round6(linearShares.reduce((acc, s) => acc + (s.contributionShare ?? 0), 0));
      }
    } else {
      linearShares = rawTerms.map((t) => ({
        key: t.key,
        indicatorId: t.indicatorId,
        contributingEvidenceIds: t.contributingEvidenceIds,
        weight: t.weight,
        value: t.value,
        contribution: t.contribution,
        contributionShare: null,
        sharePct: null,
      }));
    }

    return {
      traceId: buildQ01DeterministicRecordId('qtr', [
        indexId,
        dimensionId,
        entityId,
        aggregationMethodId,
        effectiveExplId,
      ]),
      indexId,
      entityId,
      aggregationMethodId,
      explanationMethodId: 'QX01',
      linearAttributionSupported: true,
      attributionUnavailableReason: null,
      percentageAttributionAllowed,
      percentageAttributionBlockedReason,
      reconstructionError,
      numericalTolerance,
      withinNumericalTolerance,
      baselineValue: baselineQdr.scalarValue ?? totalContrib,
      linearShares,
      shareSum,
      counterfactualAblationDeltas: computeCounterfactuals(),
      empiricalStatus: 'not_validated',
    };
  }

  // Strictly refuse linear additive attribution for A02–A08 and supply Counterfactual Marginal Impact
  const refusalReason = `Non-linear / non-compensatory aggregation (${aggregationMethodId}) does not admit unique additive contribution shares; use counterfactualAblationDeltas (QX02) instead.`;
  return {
    traceId: buildQ01DeterministicRecordId('qtr', [
      indexId,
      dimensionId,
      entityId,
      aggregationMethodId,
      effectiveExplId,
    ]),
    indexId,
    entityId,
    aggregationMethodId,
    explanationMethodId: effectiveExplId === 'QX01' ? 'QX02' : effectiveExplId,
    linearAttributionSupported: false,
    attributionUnavailableReason: refusalReason,
    percentageAttributionAllowed: false,
    percentageAttributionBlockedReason: refusalReason,
    reconstructionError: null,
    numericalTolerance,
    withinNumericalTolerance: false,
    baselineValue: baselineQdr.scalarValue,
    linearShares: null,
    shareSum: null,
    counterfactualAblationDeltas: computeCounterfactuals(),
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 3. 6-Mode Controlled Analytical Experiment Engine (QE01–QE06)
// ============================================================================

export interface RunQ01ControlledExperimentParams {
  indexId: string;
  dimensionId: string;
  dimensionType: Q01DimensionType;
  entityId: string;
  property: Q01MeasurementProperty;
  mode: Q01ExperimentModeId | Q01ExperimentModeKey | string;
  baselineIndicators: readonly QuantitativeIndicatorRecord[];
  baselineAggregationMethodId: Q01AggregationMethodId;
  baselineWeightingPolicyId?: Q01WeightingPolicyId | null;
  baselineExplicitWeights?: Readonly<Record<string, number>> | null;
  baselineStrictNonProvisional?: boolean;
  usagePolicyTier?: Q01UsagePolicyTier;
  explicitDeclarationRationale?: string;
  description?: string;
  /**
   * Mode-specific parameters
   */
  excludeIndicatorKey?: string;
  substituteWeightingPolicyId?: Q01WeightingPolicyId;
  substituteExplicitWeights?: Readonly<Record<string, number>>;
  substituteAggregationMethodId?: Q01AggregationMethodId;
  /**
   * QE06: substitute variant values (e.g. Sun 6.5R vs 5.0R or Mean vs True Node) without touching baseline
   */
  variantIndicatorOverrides?: Readonly<Record<string, number | null>>;
  /**
   * Optional multi-dimension inputs for QE02 (exclude_dimension)
   */
  baselineDimensionScalars?: Readonly<Record<string, number | null>>;
  baselineDimensionWeights?: Readonly<Record<string, number>>;
  excludeDimensionId?: string;
}

export function runQ01ControlledExperiment(
  params: RunQ01ControlledExperimentParams
): Q01ExperimentRun {
  const {
    indexId,
    dimensionId,
    dimensionType,
    entityId,
    property,
    mode,
    baselineIndicators,
    baselineAggregationMethodId,
    baselineWeightingPolicyId = null,
    baselineExplicitWeights = null,
    baselineStrictNonProvisional = false,
    usagePolicyTier = 'analytical',
    explicitDeclarationRationale,
    description,
    excludeIndicatorKey,
    substituteWeightingPolicyId,
    substituteExplicitWeights,
    substituteAggregationMethodId,
    variantIndicatorOverrides,
    baselineDimensionScalars,
    baselineDimensionWeights,
    excludeDimensionId,
  } = params;

  const { modeId, modeKey } = resolveQ01ExperimentMode(mode);
  assertQ01AggregationMethodRegistered(baselineAggregationMethodId);
  if (baselineWeightingPolicyId) {
    assertQ01WeightingPolicyRegistered(baselineWeightingPolicyId);
  }

  // Evaluate baseline cleanly on cloned snapshot
  const baseClone = deepClone(baselineIndicators) as QuantitativeIndicatorRecord[];
  const baseEffectiveIndicators = baselineStrictNonProvisional
    ? baseClone.filter((i) => i.measurementState === 'measured')
    : baseClone;

  let baseQdr: QuantitativeDimensionRecord;
  try {
    baseQdr = aggregateQ01Dimension({
      indexId,
      dimensionId,
      dimensionType,
      entityId,
      property,
      indicators: baseEffectiveIndicators,
      aggregationMethodId: baselineAggregationMethodId,
      weightingPolicyId: baselineWeightingPolicyId,
      explicitWeights: baselineExplicitWeights ? { ...baselineExplicitWeights } : null,
      usagePolicyTier,
      explicitDeclarationRationale,
    });
  } catch {
    baseQdr = {
      dimensionRecordId: buildQ01DeterministicRecordId('qdr', [indexId, dimensionId, entityId, 'err']),
      indexId,
      dimensionId,
      entityId,
      property,
      dimensionType,
      measurementState: 'indeterminate',
      scalarValue: null,
      vectorValues: null,
      aggregationMethodId: baselineAggregationMethodId,
      weightingPolicyId: baselineWeightingPolicyId,
      indicatorIds: baseEffectiveIndicators.map((i) => i.indicatorId),
      blockedReason: 'Baseline dimension blocked/non-aggregatable.',
      trustCeiling: 'blocked',
      empiricalStatus: 'not_validated',
    };
  }

  // Deep clone inputs for isolated experiment execution
  let expIndicators = deepClone(baselineIndicators) as QuantitativeIndicatorRecord[];
  let expAgg = baselineAggregationMethodId;
  let expWeighting = baselineWeightingPolicyId;
  let expWeights = baselineExplicitWeights ? { ...baselineExplicitWeights } : null;
  let expStrict = baselineStrictNonProvisional;
  const notes: string[] = [];

  if (modeKey === 'exclude_indicator') {
    const keyToDrop = excludeIndicatorKey ?? expIndicators[expIndicators.length - 1]?.indicatorKey;
    expIndicators = expIndicators.filter((i) => i.indicatorKey !== keyToDrop);
    if (expWeights && keyToDrop) {
      delete expWeights[keyToDrop];
    }
    notes.push(`Excluded indicator "${keyToDrop ?? 'none'}".`);
  } else if (modeKey === 'exclude_dimension') {
    if (baselineDimensionScalars && baselineDimensionWeights && excludeDimensionId) {
      const remainingEntries = Object.entries(baselineDimensionScalars).filter(
        ([k, v]) => k !== excludeDimensionId && typeof v === 'number' && Number.isFinite(v)
      ) as Array<[string, number]>;
      const allValidEntries = Object.entries(baselineDimensionScalars).filter(
        ([, v]) => typeof v === 'number' && Number.isFinite(v)
      ) as Array<[string, number]>;
      const computeWeighted = (entries: Array<[string, number]>): number | null => {
        if (entries.length === 0) return null;
        let num = 0;
        let den = 0;
        for (const [k, v] of entries) {
          const w = baselineDimensionWeights[k] ?? 0;
          num += w * v;
          den += w;
        }
        return den > 0 ? round6(num / den) : null;
      };
      const baseScalar = computeWeighted(allValidEntries);
      const expScalar = computeWeighted(remainingEntries);
      const absDelta =
        baseScalar !== null && expScalar !== null ? round6(expScalar - baseScalar) : null;
      const relDelta =
        absDelta !== null && baseScalar !== null && Math.abs(baseScalar) > 1e-12
          ? round6((absDelta / baseScalar) * 100)
          : null;
      return {
        experimentId: buildQ01DeterministicRecordId('qexp', [
          indexId,
          dimensionId,
          entityId,
          modeId,
          excludeDimensionId,
        ]),
        modeId,
        modeKey,
        indexId,
        entityId,
        description:
          description ?? `QE02 exclude_dimension("${excludeDimensionId}") from multi-dimension rollup.`,
        baselineValue: baseScalar,
        experimentalValue: expScalar,
        delta: absDelta,
        baselineResult: {
          scalarValue: baseScalar,
          measurementState: baseScalar !== null ? 'measured' : 'missing',
          aggregationMethodId: baselineAggregationMethodId,
          weightingPolicyId: baselineWeightingPolicyId,
        },
        experimentResult: {
          scalarValue: expScalar,
          measurementState: expScalar !== null ? 'measured' : 'missing',
          aggregationMethodId: baselineAggregationMethodId,
          weightingPolicyId: baselineWeightingPolicyId,
        },
        deltaSummary: {
          absoluteDelta: absDelta,
          relativeDeltaPct: relDelta,
          direction:
            absDelta === null
              ? 'blocked'
              : absDelta > 1e-6
              ? 'increased'
              : absDelta < -1e-6
              ? 'decreased'
              : 'unchanged',
          notes: [`Excluded dimension "${excludeDimensionId}".`],
        },
        mutatedBaseline: false,
        baselineMutated: false,
        empiricalStatus: 'not_validated',
      };
    }
    // Single-dimension fallback if multi-dimension scalars weren't supplied
    expIndicators = [];
    notes.push(`Excluded dimension "${excludeDimensionId ?? dimensionId}" in single-dimension scope.`);
  } else if (modeKey === 'substitute_weighting') {
    expWeighting = substituteWeightingPolicyId ?? (baselineWeightingPolicyId === 'W02' ? 'W01' : 'W02');
    assertQ01WeightingPolicyRegistered(expWeighting);
    if (substituteExplicitWeights) {
      expWeights = { ...substituteExplicitWeights };
    } else if (expWeighting === 'W02' && expIndicators.length > 0) {
      // Explicit descending weights (never silent equal weights)
      expWeights = Object.fromEntries(
        expIndicators.map((ind, idx) => [ind.indicatorKey, Math.max(1, expIndicators.length - idx)])
      );
    }
    notes.push(`Substituted weighting ${String(baselineWeightingPolicyId)} -> ${expWeighting}.`);
  } else if (modeKey === 'provisional_strictness_toggle') {
    expStrict = !baselineStrictNonProvisional;
    if (expStrict) {
      expIndicators = expIndicators.filter((i) => i.measurementState === 'measured');
    } else {
      // Include provisional evidence in relaxed mode
      expIndicators = deepClone(baselineIndicators) as QuantitativeIndicatorRecord[];
    }
    notes.push(
      `Toggled strictNonProvisional: ${String(baselineStrictNonProvisional)} -> ${String(expStrict)}.`
    );
  } else if (modeKey === 'substitute_aggregation') {
    expAgg = substituteAggregationMethodId ?? (baselineAggregationMethodId === 'A01' ? 'A02' : 'A01');
    assertQ01AggregationMethodRegistered(expAgg);
    if (!expWeighting && (expAgg === 'A01' || expAgg === 'A02' || expAgg === 'A03' || expAgg === 'A07')) {
      expWeighting = 'W01';
    }
    notes.push(`Substituted aggregation ${baselineAggregationMethodId} -> ${expAgg}.`);
  } else if (modeKey === 'substitute_methodological_variant') {
    if (variantIndicatorOverrides) {
      expIndicators = expIndicators.map((ind) => {
        if (Object.prototype.hasOwnProperty.call(variantIndicatorOverrides, ind.indicatorKey)) {
          const overrideVal = variantIndicatorOverrides[ind.indicatorKey];
          return {
            ...ind,
            normalizedValue: overrideVal,
            measurementState: overrideVal === null ? 'missing' : ind.measurementState,
          };
        }
        return ind;
      });
      notes.push(
        `Applied methodological overrides on [${Object.keys(variantIndicatorOverrides).join(', ')}].`
      );
    }
  }

  let expQdr: QuantitativeDimensionRecord;
  try {
    expQdr = aggregateQ01Dimension({
      indexId,
      dimensionId,
      dimensionType,
      entityId,
      property,
      indicators: expIndicators,
      aggregationMethodId: expAgg,
      weightingPolicyId: expWeighting,
      explicitWeights: expWeights,
      usagePolicyTier,
      explicitDeclarationRationale,
    });
  } catch (err) {
    expQdr = {
      dimensionRecordId: buildQ01DeterministicRecordId('qdr', [indexId, dimensionId, entityId, 'exp_err']),
      indexId,
      dimensionId,
      entityId,
      property,
      dimensionType,
      measurementState: 'indeterminate',
      scalarValue: null,
      vectorValues: null,
      aggregationMethodId: expAgg,
      weightingPolicyId: expWeighting,
      indicatorIds: expIndicators.map((i) => i.indicatorId),
      blockedReason: err instanceof Error ? err.message : 'Experiment aggregation blocked.',
      trustCeiling: 'blocked',
      empiricalStatus: 'not_validated',
    };
  }

  const baseVal = baseQdr.scalarValue;
  const expVal = expQdr.scalarValue;
  const delta =
    baseVal !== null && expVal !== null ? round6(expVal - baseVal) : null;
  const relDelta =
    delta !== null && baseVal !== null && Math.abs(baseVal) > 1e-12
      ? round6((delta / baseVal) * 100)
      : null;

  return {
    experimentId: buildQ01DeterministicRecordId('qexp', [
      indexId,
      dimensionId,
      entityId,
      modeId,
      notes.join('|'),
    ]),
    modeId,
    modeKey,
    indexId,
    entityId,
    description:
      description ??
      `${modeId} (${modeKey}) on dimension "${dimensionId}" (${notes.join(' ') || 'variant'})`,
    baselineValue: baseVal,
    experimentalValue: expVal,
    delta,
    baselineResult: {
      scalarValue: baseVal,
      measurementState: baseQdr.measurementState,
      aggregationMethodId: baselineAggregationMethodId,
      weightingPolicyId: baselineWeightingPolicyId,
      strictNonProvisional: baselineStrictNonProvisional,
    },
    experimentResult: {
      scalarValue: expVal,
      measurementState: expQdr.measurementState,
      aggregationMethodId: expAgg,
      weightingPolicyId: expWeighting,
      strictNonProvisional: expStrict,
    },
    deltaSummary: {
      absoluteDelta: delta,
      relativeDeltaPct: relDelta,
      direction:
        delta === null
          ? 'blocked'
          : delta > 1e-6
          ? 'increased'
          : delta < -1e-6
          ? 'decreased'
          : 'unchanged',
      notes,
    },
    mutatedBaseline: false,
    baselineMutated: false,
    empiricalStatus: 'not_validated',
  };
}
