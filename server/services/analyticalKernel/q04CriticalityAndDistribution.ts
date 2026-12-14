/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q04 Phase 3 (Part 2)
 * PA-D08 Structural Centrality (H)
 * PA-D09 Structural Criticality & Exclusivity (K) — Counterfactual Masking + Unclamped Deltas
 * PA-D10 Contextual Planetary Significance (X) — K03 Objective-Scoped Non-Numeric AC1–AC6
 * Chart Authority Distribution Profile (ACI = Σ pᵢ² & 1/ACI across 8 Universes)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 * Enforces PAL05, PAL06, PAL11, PAL13, PAL16–PAL19, PAL24, PAL25, PA-A12, PA-A13, PA-A17, PA-A18, PA-A22, PA-A23, Q02-R02.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { AuthorityClassification, ContextualEvidenceAuthorityRecord } from './k03Types';
import type { NigRelationshipEdge, NigRelationshipFamily } from './k04Types';
import type { K06ProjectionGraph } from './k06Types';
import { buildQuantitativeIndicatorRecord } from './q01Normalization';
import type { Q01UsagePolicyTier } from './q01Types';
import {
  assertQ04EligiblePlanetarySubject,
  buildQ04EntityRef,
  buildQ04NonAggregatableDimensionRecord,
  buildStableQ04Id,
  collectSubjectNatalEvidenceIds,
  dedupeStrings,
  evaluateSimpleQ04Gate,
  isQ04ClassicalPlanet,
  planetNodeId,
  q04Round6 as round6,
  toN06CompatibleScale,
  worstQ04Trust,
  type EvaluateQ04Options,
  type Q04DirectAndFootprintSubjectResult,
} from './q04DirectAndFootprint';
import {
  ensureQ04RegistryRegistered,
  getQ04IndicatorCatalogEntry,
} from './q04Registry';
import {
  Q04_DIMENSION_TO_Q01_DIM_ID,
  Q04_DISTRIBUTION_UNIVERSES,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  Q04_PAI_IMD_ID,
  type Q04AuthorityDistributionProfile,
  type Q04AuthorityDistributionUniverseRecord,
  type Q04CentralityModelSpec,
  type Q04ContextualSignificanceDimension,
  type Q04CounterfactualCriticalityExperimentRecord,
  type Q04CriticalityAndExclusivityDimension,
  type Q04DistributionUniverseId,
  type Q04PlanetarySubject,
  type Q04StructuralCentralityDimension,
} from './q04Types';
import { evaluateRuleMathModel } from './ruleRegistry';
import type { PropagatedTrustLevel } from './types';

const DEFAULT_N06_SATURATION_CONTEXT = {
  saturationModelId: 'hyperbolic_saturation' as const,
  saturationRateK: 1,
  asymptoteL: 1,
  provenanceNote:
    'Q04 uncalibrated structural density saturation (diagnostic only; non-composite; PAL23).',
};

// ============================================================================
// 1. PA-D08: Structural Centrality (H) — Graph-Theoretic Only (PAL06)
// ============================================================================

export function evaluateQ04PaD08StructuralCentrality(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  subject: Q04PlanetarySubject,
  options: EvaluateQ04Options = {}
): Q04StructuralCentralityDimension {
  assertQ04EligiblePlanetarySubject(subject);
  ensureQ04RegistryRegistered();

  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const entityRef = buildQ04EntityRef(subject);
  const pNode = planetNodeId(subject);
  const q01DimId = Q04_DIMENSION_TO_Q01_DIM_ID['PA-D08'];
  const cat = getQ04IndicatorCatalogEntry('unique_neighbour_degree_centrality')!;

  const domProj = k01ToK07Bundle.k06Structural.projections.domain_influence;
  const dispProj = k01ToK07Bundle.k06Structural.projections.dispositor;
  const houseProj = k01ToK07Bundle.k06Structural.projections.house_governance;
  const cfgProj = k01ToK07Bundle.k06Structural.projections.configuration_dependency;

  // Unique-neighbour degree on simple projected domain_influence (never blind multigraph edge sum)
  const outNeighbours = new Set(
    (domProj.adjacency[pNode] ?? []).filter((n) => n !== pNode)
  );
  const inNeighbours = new Set(
    (domProj.reverseAdjacency[pNode] ?? []).filter((n) => n !== pNode)
  );
  const uniqueNeighbourSet = new Set<string>([...outNeighbours, ...inNeighbours]);
  const inDegree = inNeighbours.size;
  const outDegree = outNeighbours.size;
  const uniqueNeighbourDegree = uniqueNeighbourSet.size;

  const eligibleUniverseSize = Math.max(0, domProj.nodeIds.length - 1);
  const normalizedDegree =
    eligibleUniverseSize > 0
      ? round6(uniqueNeighbourDegree / eligibleUniverseSize)
      : null;

  // Distinct NIG D1 relationship families touching pNode (excluding evidence_lineage/temporal)
  const nig = k01ToK07Bundle.k04Relational.nig;
  const d1Edges = (nig.edgeIdsByFrame['vedic_lahiri'] ?? [])
    .map((id) => nig.edgesById[id])
    .filter(
      (e): e is NigRelationshipEdge =>
        Boolean(e) &&
        e.qualificationStatus !== 'blocked' &&
        e.qualificationStatus !== 'deferred_to_k09' &&
        e.family !== 'temporal_relationship' &&
        e.family !== 'evidence_lineage' &&
        (e.sourceEntityId === pNode || e.targetEntityId === pNode)
    );
  const familySet = new Set<NigRelationshipFamily>(d1Edges.map((e) => e.family));

  // Graph dominator centrality check over dispositor graph anchored at Ascendant
  const domFromAsc = evaluateRuleMathModel('graph_dominator_analysis', null, {
    entities: dispProj.nodeIds,
    adjacency: dispProj.adjacency,
    startNodes: ['ascendant:Ascendant'],
  });
  const strictDomByNode = domFromAsc.r07Output?.dominatorOutput?.strictDominatorsByNode ?? {};
  const dominatedTargetCount = Object.values(strictDomByNode).filter((doms) =>
    doms.includes(pNode)
  ).length;

  const domBet = domProj.betweennessByNode[pNode] ?? 0;
  const dispBet = dispProj.betweennessByNode[pNode] ?? 0;
  const domEig = domProj.eigenvectorByNode[pNode] ?? 0;
  const dispEig = dispProj.eigenvectorByNode[pNode] ?? 0;

  const additionalCentralityModels: Q04CentralityModelSpec[] = [
    {
      modelId: 'unique_neighbour_degree_domain_influence',
      status: 'evaluated',
      graphProjection: domProj.projectionId,
      direction: 'undirected_projection',
      edgeEligibility: domProj.eligibleRelationshipTypes.join(', '),
      weightSemantics: 'unweighted_simple_edge_1_per_unique_neighbour',
      disconnectedNodeHandling: 'retained_with_degree_0',
      mathematicalConvention: '|N(p)| / (|V| - 1)',
      computationalComplexity: 'O(|V| + |E|)',
      value: normalizedDegree,
      limitations: ['Graph-theoretic connectivity only; never equates to astrological authority (PAL06).'],
    },
    {
      modelId: 'betweenness_centrality_domain_influence',
      status: 'evaluated',
      graphProjection: domProj.projectionId,
      direction: 'directed_out',
      edgeEligibility: domProj.eligibleRelationshipTypes.join(', '),
      weightSemantics: 'unweighted_shortest_paths_brandes',
      disconnectedNodeHandling: 'unreachable_pairs_contribute_0',
      mathematicalConvention: 'Brandes directed shortest-path betweenness',
      computationalComplexity: 'O(|V| * |E|)',
      value: round6(domBet),
      limitations: ['Path intermediacy in D1 domain graph; not structural indispensability (PAL06).'],
    },
    {
      modelId: 'betweenness_centrality_dispositor',
      status: 'evaluated',
      graphProjection: dispProj.projectionId,
      direction: 'directed_out',
      edgeEligibility: dispProj.eligibleRelationshipTypes.join(', '),
      weightSemantics: 'unweighted_shortest_paths_brandes',
      disconnectedNodeHandling: 'unreachable_pairs_contribute_0',
      mathematicalConvention: 'Brandes directed shortest-path betweenness on D1 dispositor DAG/SCC',
      computationalComplexity: 'O(|V| * |E|)',
      value: round6(dispBet),
      limitations: ['Topological relay count only; cycles handled deterministically without inflation.'],
    },
    {
      modelId: 'eigenvector_centrality_dispositor_authority',
      status: 'evaluated',
      graphProjection: dispProj.projectionId,
      direction: 'directed_in',
      edgeEligibility: dispProj.eligibleRelationshipTypes.join(', '),
      weightSemantics: 'unweighted_l2_normalized_power_iteration',
      disconnectedNodeHandling: '0.01_damping_prevents_dag_zero_collapse',
      mathematicalConvention: 'L2 power iteration over inbound dependency transpose',
      computationalComplexity: 'O(k * |E|), k <= 100',
      value: round6(dispEig),
      limitations: ['Reflects inbound dispositor prestige in D1 graph; uncalibrated synthetic telemetry.'],
    },
    {
      modelId: 'eigenvector_centrality_domain_influence',
      status: 'evaluated',
      graphProjection: domProj.projectionId,
      direction: 'directed_in',
      edgeEligibility: domProj.eligibleRelationshipTypes.join(', '),
      weightSemantics: 'unweighted_l2_normalized_power_iteration',
      disconnectedNodeHandling: '0.01_damping_prevents_dag_zero_collapse',
      mathematicalConvention: 'L2 power iteration on D1 domain_influence projection',
      computationalComplexity: 'O(k * |E|), k <= 100',
      value: round6(domEig),
      limitations: ['Strictly separate from planetary health and favourability.'],
    },
    {
      modelId: 'dominator_centrality_from_ascendant',
      status: 'evaluated',
      graphProjection: dispProj.projectionId,
      direction: 'directed_out',
      edgeEligibility: dispProj.eligibleRelationshipTypes.join(', '),
      weightSemantics: 'mandatory_path_dominator_count',
      disconnectedNodeHandling: 'unreachable_from_ascendant_excluded',
      mathematicalConvention: 'Iterative Lengauer-Tarjan style strict dominator count from ascendant:Ascendant',
      computationalComplexity: 'O(|V|^2)',
      value: dominatedTargetCount,
      limitations: ['Counts planets whose dispositor chain from Ascendant passes strictly through this planet.'],
    },
    {
      modelId: 'weighted_multiplex_pagerank',
      status: 'deferred',
      graphProjection: 'cross_projection',
      direction: 'directed_out',
      edgeEligibility: 'house_governance + configuration_dependency + domain_influence',
      weightSemantics: 'unapproved_cross_family_weights',
      disconnectedNodeHandling: 'deferred',
      mathematicalConvention: 'Deferred until empirically calibrated inter-mechanism weights exist',
      computationalComplexity: 'O(k * |E|)',
      value: null,
      limitations: [
        `Deferred: house_governance=${houseProj.outDegreeByNode[pNode] ?? 0}, configuration=${cfgProj.outDegreeByNode[pNode] ?? 0} require non-arbitrary weights (PAL23).`,
      ],
    },
    {
      modelId: 'temporal_activation_centrality',
      status: 'deferred',
      graphProjection: 'temporal_k09_projection',
      direction: 'directed_out',
      edgeEligibility: 'deferred_to_k09',
      weightSemantics: 'deferred_to_k09',
      disconnectedNodeHandling: 'deferred_to_k09',
      mathematicalConvention: 'Deferred to K09 Temporal Activation Engine (PAL24)',
      computationalComplexity: 'N/A',
      value: null,
      limitations: ['PAL24: Temporal centrality excluded from natal PAI.'],
    },
  ];

  const k06DomProfile =
    k01ToK07Bundle.k06Structural.natalStructuralSignature.dominanceProfile.find(
      (d) => d.entityId === pNode
    );

  const evidenceIds = collectSubjectNatalEvidenceIds(
    k01ToK07Bundle,
    subject,
    d1Edges.flatMap((e) => e.originalEvidenceIds)
  );

  const gate = evaluateSimpleQ04Gate({
    k01ToK07Bundle,
    dimensionId: q01DimId,
    indicatorKey: cat.indicatorKey,
    entityRef,
    evidenceIds,
    rawNumericPresent: evidenceIds.length > 0,
    strictNonProvisional,
    usagePolicyTier,
    includePairClassifications: options.includePairClassifications,
  });

  const qir = buildQuantitativeIndicatorRecord({
    indexId: Q04_PAI_IMD_ID,
    dimensionId: q01DimId,
    spec: {
      indicatorKey: cat.indicatorKey,
      property: cat.property,
      scale: toN06CompatibleScale(cat.scale),
      normalizationMethodId: 'N06',
    },
    entityRef,
    gatingAudit: gate.audit,
    independenceAuditId: gate.independenceAudit.auditId,
    rawValue: evidenceIds.length > 0 ? uniqueNeighbourDegree : null,
    normalizationContext: DEFAULT_N06_SATURATION_CONTEXT,
    limitations: [
      'PAL06: Graph-theoretic centrality does not imply astrological authority, criticality, or health.',
    ],
  });

  const qdr = buildQ04NonAggregatableDimensionRecord({
    dimensionId: q01DimId,
    entityId: entityRef.id,
    property: cat.property,
    indicators: [qir],
    independenceAudit: gate.independenceAudit,
    usagePolicyTier,
    nonAggregatableReason:
      'PA-D08 reports multigraph-safe simple-projection centrality metrics without claiming criticality.',
  });

  return {
    dimensionId: 'PA-D08',
    vectorSymbol: 'H',
    q01DimensionId: q01DimId,
    subject,
    k06EffectiveHubProfileRef: k06DomProfile ? `k06_s01:${k06DomProfile.entityId}` : null,
    degreeMeasurements: {
      declaredProjectionId: domProj.projectionId,
      inDegree,
      outDegree,
      uniqueNeighbourDegree,
      eligibleGraphUniverseSize: eligibleUniverseSize > 0 ? eligibleUniverseSize : null,
      normalizedDegree,
      multigraphBlindNormalizationBlocked: true,
    },
    relationshipFamilyDiversityCount: familySet.size,
    additionalCentralityModels,
    centralityNotAuthorityOrCriticality: true,
    q01DimensionRecord: qdr,
    q01IndicatorRecords: [qir],
    gatingAudit: gate.audit,
    trustCeiling: gate.audit.trustCeiling,
    sourceEvidenceIds: evidenceIds,
    limitations: [],
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 2. PA-D09: Structural Criticality & Exclusivity (K) — Counterfactual Masking
// ============================================================================

export interface Q04CounterfactualCustomExperimentSpec {
  experimentId: string;
  baselineProjectionId: string;
  scenarioProjectionId: string;
  propertyF: Q04CounterfactualCriticalityExperimentRecord['propertyF'];
  baselineValueFG: number;
  perturbedValueFGPrime: number;
  affectedStructures?: string[];
  unaffectedStructures?: string[];
  alternativePathwaysAvailable?: string[];
  limitations?: string[];
}

function cloneAndMaskAdjacency(
  projection: K06ProjectionGraph,
  maskedNodeId: string
): {
  entities: string[];
  adjacency: Record<string, string[]>;
} {
  const entities = projection.nodeIds.filter((n) => n !== maskedNodeId);
  const adjacency: Record<string, string[]> = {};
  for (const n of entities) {
    adjacency[n] = (projection.adjacency[n] ?? []).filter((v) => v !== maskedNodeId);
  }
  return { entities, adjacency };
}

function countReachableFromRoots(
  adjacency: Record<string, string[]>,
  roots: string[],
  excludeNodes: Set<string> = new Set()
): Set<string> {
  const reached = new Set<string>();
  const queue: string[] = [];
  for (const r of roots) {
    if (excludeNodes.has(r) || !(r in adjacency)) continue;
    reached.add(r);
    queue.push(r);
  }
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const nxt of adjacency[cur] ?? []) {
      if (excludeNodes.has(nxt)) continue;
      if (!reached.has(nxt)) {
        reached.add(nxt);
        queue.push(nxt);
      }
    }
  }
  return reached;
}

export function runQ04CounterfactualMaskingExperiment(params: {
  experimentId: string;
  maskedEntityId: string;
  maskedRelationshipId?: string | null;
  projection: K06ProjectionGraph;
  propertyF: Q04CounterfactualCriticalityExperimentRecord['propertyF'];
  roots: string[];
  targetNodes?: string[];
}): Q04CounterfactualCriticalityExperimentRecord {
  const {
    experimentId,
    maskedEntityId,
    maskedRelationshipId = null,
    projection,
    propertyF,
    roots,
    targetNodes,
  } = params;

  const baseReached = countReachableFromRoots(projection.adjacency, roots);
  const masked = cloneAndMaskAdjacency(projection, maskedEntityId);
  const pertReached = countReachableFromRoots(masked.adjacency, roots);

  const scopeNodes = targetNodes && targetNodes.length > 0 ? targetNodes : projection.nodeIds;
  const baseEligible = scopeNodes.filter(
    (n) => n !== maskedEntityId && !roots.includes(n) && baseReached.has(n)
  );
  const pertEligible = scopeNodes.filter(
    (n) => n !== maskedEntityId && !roots.includes(n) && pertReached.has(n)
  );

  // Also include self-impact if maskedEntityId itself was counted in baseline
  const baselineValueFG = baseReached.size;
  const perturbedValueFGPrime = pertReached.size;
  const deltaFGMinusFGPrime = round6(baselineValueFG - perturbedValueFGPrime);
  const relativeConsequence =
    baselineValueFG > 0 ? round6(deltaFGMinusFGPrime / baselineValueFG) : null;

  const affectedStructures = baseEligible
    .filter((n) => !pertEligible.includes(n))
    .concat(baseReached.has(maskedEntityId) ? [maskedEntityId] : [])
    .sort((a, b) => a.localeCompare(b));
  const unaffectedStructures = pertEligible.sort((a, b) => a.localeCompare(b));

  return {
    experimentId,
    maskedEntityId,
    maskedRelationshipId,
    baselineProjectionId: projection.projectionId,
    scenarioProjectionId: `${projection.projectionId}_masked_${maskedEntityId}`,
    propertyF,
    baselineValueFG,
    perturbedValueFGPrime,
    deltaFGMinusFGPrime,
    relativeConsequence,
    unclampedNegativePreserved: true,
    affectedStructures: dedupeStrings(affectedStructures),
    unaffectedStructures: dedupeStrings(unaffectedStructures),
    alternativePathwaysAvailable: unaffectedStructures.slice(0, 8),
    sourceChartMutated: false,
    notEventProbability: true,
    limitations: [
      'PAL17/PAL25: Non-mutating topological masking experiment; does not predict events or imply functional indispensability.',
    ],
  };
}

export interface EvaluateQ04PaD09Options extends EvaluateQ04Options {
  customCounterfactualExperiments?: Partial<
    Record<Q04PlanetarySubject, Q04CounterfactualCustomExperimentSpec[]>
  >;
}

export function evaluateQ04PaD09CriticalityAndExclusivity(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  subject: Q04PlanetarySubject,
  directAndFootprint: Q04DirectAndFootprintSubjectResult,
  options: EvaluateQ04PaD09Options = {}
): Q04CriticalityAndExclusivityDimension {
  assertQ04EligiblePlanetarySubject(subject);
  ensureQ04RegistryRegistered();

  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const entityRef = buildQ04EntityRef(subject);
  const pNode = planetNodeId(subject);
  const q01DimId = Q04_DIMENSION_TO_Q01_DIM_ID['PA-D09'];
  const cat = getQ04IndicatorCatalogEntry('counterfactual_relative_structural_consequence')!;

  const projections = k01ToK07Bundle.k06Structural.projections;
  const { paD01, paD02, paD04, paD06 } = directAndFootprint;

  // 1. Dominator analysis from Ascendant on dispositor graph + foundational graph
  const dispDomRes = evaluateRuleMathModel('graph_dominator_analysis', null, {
    entities: projections.dispositor.nodeIds,
    adjacency: projections.dispositor.adjacency,
    startNodes: ['ascendant:Ascendant'],
  });
  const strictDomByTarget = dispDomRes.r07Output?.dominatorOutput?.strictDominatorsByNode ?? {};
  const dominatedByMe = Object.entries(strictDomByTarget)
    .filter(([, doms]) => doms.includes(pNode))
    .map(([target]) => target)
    .sort((a, b) => a.localeCompare(b));

  const mandatoryDependencies: Q04CriticalityAndExclusivityDimension['mandatoryDependencies'] = [];

  if (paD02.holdsAscendantLordship) {
    mandatoryDependencies.push({
      originEntityId: 'ascendant:Ascendant',
      targetStructureId: 'house:vedic_lahiri:H1',
      mandatoryRole: 'd1_lagnesh_primary_lordship',
      requiredConditions: ['ascendant_rashi_available'],
      alternativePathways: paD02.firstHouseRelationshipRefs.filter(
        (r) => !r.includes('lords_whole_sign_house_bhavesha')
      ),
      sharedPrerequisites: [pNode],
      qualificationState: 'true',
      isTopologicalDominator: true,
    });
  }

  for (const domTarget of dominatedByMe) {
    mandatoryDependencies.push({
      originEntityId: 'ascendant:Ascendant',
      targetStructureId: domTarget,
      mandatoryRole: 'topological_dispositor_dominator_from_ascendant',
      requiredConditions: ['dispositor_projection_connected'],
      alternativePathways: [],
      sharedPrerequisites: [pNode],
      qualificationState: 'true',
      isTopologicalDominator: true,
    });
  }

  // Governed houses with single vs shared/alternative pathways
  for (const gov of paD01.governanceInventory) {
    const houseId = `house:vedic_lahiri:H${gov.houseNumber}`;
    const otherHouseConnectors = (projections.domain_influence.reverseAdjacency[houseId] ?? [])
      .filter((src) => src !== pNode && src.startsWith('planet:'));
    mandatoryDependencies.push({
      originEntityId: pNode,
      targetStructureId: houseId,
      mandatoryRole: `bhavesha_lord_H${gov.houseNumber}`,
      requiredConditions: [`sign_${gov.sign}_whole_sign_ownership`],
      alternativePathways: otherHouseConnectors,
      sharedPrerequisites: [pNode],
      qualificationState: 'true',
      isTopologicalDominator: otherHouseConnectors.length === 0,
    });
  }

  // Configuration mandatory vs optional participants
  for (const part of paD06.participations) {
    if (part.mandatoryOrOptional === 'mandatory') {
      mandatoryDependencies.push({
        originEntityId: pNode,
        targetStructureId: part.configurationId,
        mandatoryRole: part.participantRole,
        requiredConditions: [part.definingRelationship],
        alternativePathways: part.internalDependencies,
        sharedPrerequisites: part.externalDependencies,
        qualificationState: part.qualificationState,
        isTopologicalDominator: true,
      });
    }
  }

  // 2. Non-mutating counterfactual masking experiments across 3 projections
  const counterfactualExperiments: Q04CounterfactualCriticalityExperimentRecord[] = [];

  // Exp A: Foundational & Dispositor reachability drop when masking pNode from Ascendant/Sun/Moon
  counterfactualExperiments.push(
    runQ04CounterfactualMaskingExperiment({
      experimentId: buildStableQ04Id('cf_disp', [subject]),
      maskedEntityId: pNode,
      projection: projections.dispositor,
      propertyF: 'reachable_entity_count',
      roots: ['ascendant:Ascendant', 'planet:Sun', 'planet:Moon'],
    })
  );

  // Exp B: House governance connectivity when masking pNode (all planets governing houses)
  const allPlanetSeeds = Q04_ELIGIBLE_PLANETARY_SUBJECTS.map((s) => `planet:${s}`);
  counterfactualExperiments.push(
    runQ04CounterfactualMaskingExperiment({
      experimentId: buildStableQ04Id('cf_gov', [subject]),
      maskedEntityId: pNode,
      projection: projections.house_governance,
      propertyF: 'retained_governance_connectivity',
      roots: allPlanetSeeds,
      targetNodes: Array.from({ length: 12 }, (_, i) => `house:vedic_lahiri:H${i + 1}`),
    })
  );

  // Exp C: Qualified configuration connectivity when masking pNode
  if (paD06.participations.length > 0) {
    counterfactualExperiments.push(
      runQ04CounterfactualMaskingExperiment({
        experimentId: buildStableQ04Id('cf_cfg', [subject]),
        maskedEntityId: pNode,
        projection: projections.configuration_dependency,
        propertyF: 'qualified_configuration_connectivity',
        roots: allPlanetSeeds,
        targetNodes: projections.configuration_dependency.nodeIds.filter((n) =>
          n.startsWith('config:')
        ),
      })
    );
  }

  // Optional custom counterfactual probes (including negative delta cases preserved unclamped!)
  const customSpecs = options.customCounterfactualExperiments?.[subject] ?? [];
  for (const spec of customSpecs) {
    const delta = round6(spec.baselineValueFG - spec.perturbedValueFGPrime);
    const rel =
      spec.baselineValueFG !== 0 ? round6(delta / spec.baselineValueFG) : null;
    counterfactualExperiments.push({
      experimentId: spec.experimentId,
      maskedEntityId: pNode,
      maskedRelationshipId: null,
      baselineProjectionId: spec.baselineProjectionId,
      scenarioProjectionId: spec.scenarioProjectionId,
      propertyF: spec.propertyF,
      baselineValueFG: spec.baselineValueFG,
      perturbedValueFGPrime: spec.perturbedValueFGPrime,
      deltaFGMinusFGPrime: delta,
      relativeConsequence: rel,
      unclampedNegativePreserved: true,
      affectedStructures: spec.affectedStructures ?? [],
      unaffectedStructures: spec.unaffectedStructures ?? [],
      alternativePathwaysAvailable: spec.alternativePathwaysAvailable ?? [],
      sourceChartMutated: false,
      notEventProbability: true,
      limitations: spec.limitations ?? [
        'Unclamped signed counterfactual delta preserved (PA-A18).',
      ],
    });
  }

  // 3. Exclusivity classifications (PAL16) & bottleneck categories (PAL17)
  const exclusivitySet = new Set<
    Q04CriticalityAndExclusivityDimension['exclusivityClassifications'][number]
  >();
  const bottleneckSet = new Set<
    Q04CriticalityAndExclusivityDimension['bottleneckCategories'][number]
  >();

  const hasExclusiveMandatory = mandatoryDependencies.some(
    (m) => m.isTopologicalDominator && m.alternativePathways.length === 0
  );
  const hasSharedMandatory = mandatoryDependencies.some(
    (m) => m.sharedPrerequisites.length > 0 || m.alternativePathways.length > 0
  );
  const hasAlternativePathways = mandatoryDependencies.some(
    (m) => m.alternativePathways.length > 0
  );

  // Check vertex-disjoint / independent paths for governed houses
  const pathCountCheck = evaluateRuleMathModel('independent_path_counting', null, {
    entities: projections.domain_influence.nodeIds,
    adjacency: projections.domain_influence.adjacency,
    startNodes: [pNode],
    targetNode: 'house:vedic_lahiri:H1',
  });
  const altPathsToH1 = pathCountCheck.r07Output?.independentPathOutput?.vertexDisjointPathCount ?? 0;

  if (hasExclusiveMandatory && (!hasAlternativePathways || dominatedByMe.length > 0)) {
    exclusivitySet.add('exclusive_responsibility');
    exclusivitySet.add('mandatory_pathway');
  }
  if (hasSharedMandatory || paD04.signDispositionalGraph.collectiveCoreMembership.inCollectiveCore) {
    exclusivitySet.add('shared_responsibility');
  }
  if (hasAlternativePathways || altPathsToH1 >= 2) {
    exclusivitySet.add('alternative_qualified_pathway');
  }
  if (paD06.participations.some((p) => p.qualificationState === 'indeterminate')) {
    exclusivitySet.add('unresolved_replacement_availability');
  }
  if (exclusivitySet.size === 0) {
    exclusivitySet.add(
      isQ04ClassicalPlanet(subject) ? 'partial_replacement' : 'shared_responsibility'
    );
  }

  // Bottleneck categories from K06 S04 + Q04 mandatory roles (never from DCI + low PHI alone!)
  const k06Bottlenecks =
    k01ToK07Bundle.k06Structural.natalStructuralSignature.vulnerabilityProfile.bottlenecks.filter(
      (b) => b.limitingNodeEntityId === pNode || b.targetEntityId === pNode
    );
  if (dominatedByMe.length > 0 || paD02.holdsAscendantLordship) {
    bottleneckSet.add('topological_bottleneck');
    bottleneckSet.add('mandatory_structural_dependency');
  }
  if (k06Bottlenecks.length > 0) {
    bottleneckSet.add('candidate_bottleneck');
  }
  if (paD06.metrics.distinctSharedDependencyCount > 0) {
    bottleneckSet.add('shared_dependency_constraint');
  }
  if (hasAlternativePathways) {
    bottleneckSet.add('alternative_pathway_available');
  }
  bottleneckSet.add('functional_bottleneck_deferred_to_k08');

  // Primary counterfactual indicator value: prefer custom experiment if provided, else dispositor counterfactual delta
  const primaryCf =
    customSpecs.length > 0
      ? counterfactualExperiments[counterfactualExperiments.length - 1]
      : counterfactualExperiments[0];
  const rawRelConsequence = primaryCf?.relativeConsequence ?? null;

  const evidenceIds = collectSubjectNatalEvidenceIds(k01ToK07Bundle, subject, [
    ...paD01.sourceEvidenceIds,
    ...paD04.sourceEvidenceIds,
  ]);

  const gate = evaluateSimpleQ04Gate({
    k01ToK07Bundle,
    dimensionId: q01DimId,
    indicatorKey: cat.indicatorKey,
    entityRef,
    evidenceIds,
    rawNumericPresent:
      evidenceIds.length > 0 &&
      rawRelConsequence !== null &&
      Number.isFinite(rawRelConsequence),
    strictNonProvisional,
    usagePolicyTier,
    includePairClassifications: options.includePairClassifications,
  });

  const qir = buildQuantitativeIndicatorRecord({
    indexId: Q04_PAI_IMD_ID,
    dimensionId: q01DimId,
    spec: {
      indicatorKey: cat.indicatorKey,
      property: cat.property,
      scale: cat.scale,
      normalizationMethodId: 'N02',
    },
    entityRef,
    gatingAudit: gate.audit,
    independenceAuditId: gate.independenceAudit.auditId,
    rawValue: rawRelConsequence,
    normalizationContext: {
      midpoint: 0,
      halfSpan: 1,
      provenanceNote:
        'Unclamped relative counterfactual delta [F(G) - F(G|j masked)] / F(G) in [-1, 1] (PA-A18).',
    },
    limitations: [
      'PAL17: Topological bottleneck/criticality is NOT functional indispensability or event probability; K08 owns functional criticality.',
    ],
  });

  const qdr = buildQ04NonAggregatableDimensionRecord({
    dimensionId: q01DimId,
    entityId: entityRef.id,
    property: cat.property,
    indicators: [qir],
    independenceAudit: gate.independenceAudit,
    usagePolicyTier,
    nonAggregatableReason:
      'PA-D09 preserves counterfactual structural deltas (including negative values) and qualified replacement analysis.',
  });

  return {
    dimensionId: 'PA-D09',
    vectorSymbol: 'K',
    q01DimensionId: q01DimId,
    subject,
    mandatoryDependencies,
    exclusivityClassifications: Array.from(exclusivitySet).sort((a, b) => a.localeCompare(b)),
    bottleneckCategories: Array.from(bottleneckSet).sort((a, b) => a.localeCompare(b)),
    counterfactualExperiments,
    bottleneckSafeguards: {
      dciLowPhiCycleAloneBlocked: true,
      topologicalNotFunctionalIndispensability: true,
      functionalCriticalityDeferredToK08: true,
      empiricalCriticalityNotEstablished: true,
    },
    q01DimensionRecord: qdr,
    q01IndicatorRecords: [qir],
    gatingAudit: gate.audit,
    trustCeiling: gate.audit.trustCeiling,
    sourceEvidenceIds: evidenceIds,
    limitations:
      rawRelConsequence === null
        ? ['Baseline structural functional F(G) <= 0 for counterfactual probe; relative consequence preserved as missing (no division by zero).']
        : [],
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 3. PA-D10: Contextual Planetary Significance (X) — K03 Objective-Scoped
// ============================================================================

function mapK03ObjectiveToQ04Objective(
  cear: ContextualEvidenceAuthorityRecord
): Q04ContextualSignificanceDimension['propositionTraces'][number]['objective'] {
  switch (cear.objectiveId) {
    case 'ascendant_and_lagnesh_condition':
      return 'foundational_integrity';
    case 'house_governance':
      return 'house_specific_investigation';
    case 'configuration_qualification':
      return 'configuration_specific_investigation';
    case 'functional_orientation_by_lagna':
      return 'existing_domain_proposition';
    default:
      return 'general_natal_structure';
  }
}

function mapK03MethodologyToQ04(
  cear: ContextualEvidenceAuthorityRecord
): Q04ContextualSignificanceDimension['propositionTraces'][number]['methodology'] {
  if (cear.applicableMethodology === 'vedic_parashari') {
    const isStellar = cear.propositionRef.toLowerCase().includes('nakshatra');
    return isStellar ? 'stellar' : 'parashari';
  }
  if (cear.applicableMethodology === 'kp') return 'kp';
  if (cear.applicableMethodology === 'jaimini') return 'jaimini';
  return 'registered_other';
}

function authorityClassOrdinalRank(ac: AuthorityClassification): number | null {
  switch (ac) {
    case 'AC1':
      return 1;
    case 'AC2':
      return 2;
    case 'AC3':
      return 3;
    case 'AC4':
      return 4;
    case 'AC5':
      return 5;
    case 'AC6':
      return 6;
    default:
      return null;
  }
}

function bestOrdinalRank(classes: readonly AuthorityClassification[]): {
  ac: AuthorityClassification;
  rank: number | null;
} {
  let bestAc: AuthorityClassification = 'unevaluated';
  let bestRank: number | null = null;
  for (const ac of classes) {
    const r = authorityClassOrdinalRank(ac);
    if (r !== null && (bestRank === null || r < bestRank)) {
      bestRank = r;
      bestAc = ac;
    }
  }
  if (bestRank === null && classes.includes('indeterminate')) {
    bestAc = 'indeterminate';
  }
  return { ac: bestAc, rank: bestRank };
}

export function evaluateQ04PaD10ContextualSignificance(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  subject: Q04PlanetarySubject,
  options: EvaluateQ04Options = {}
): Q04ContextualSignificanceDimension {
  assertQ04EligiblePlanetarySubject(subject);
  ensureQ04RegistryRegistered();

  const strictNonProvisional = options.strictNonProvisional ?? false;
  const usagePolicyTier = options.usagePolicyTier ?? 'analytical';
  const entityRef = buildQ04EntityRef(subject);
  const q01DimId = Q04_DIMENSION_TO_Q01_DIM_ID['PA-D10'];
  const cat = getQ04IndicatorCatalogEntry('contextual_evidence_authority_trace')!;

  // Strictly natal CEARs (quarantining temporal evidence from natal PAI, PAL24)
  const temporalEvIds = new Set(
    k01ToK07Bundle.k01Repository.temporalEvidence.map((e) => e.evidenceId)
  );
  const matchingCears = k01ToK07Bundle.k03Authority.cearRecords.filter(
    (c) =>
      !temporalEvIds.has(c.evidenceId) &&
      (c.subject.id === subject ||
        c.subject.name === subject ||
        c.relatedEntities.some((r) => r.id === subject || r.name === subject))
  );

  // Deduplicate by objective + proposition + methodology so traces stay clean and bounded
  const traceMap = new Map<
    string,
    Q04ContextualSignificanceDimension['propositionTraces'][number]
  >();

  for (const cear of matchingCears) {
    const objective = mapK03ObjectiveToQ04Objective(cear);
    const methodology = mapK03MethodologyToQ04(cear);
    const key = `${objective}|${cear.propositionRef}|${methodology}|${cear.authorityClassification}`;
    const qualState: 'true' | 'false' | 'indeterminate' =
      cear.qualificationStatus === 'excluded'
        ? 'false'
        : cear.qualificationStatus === 'unevaluated' ||
          cear.qualificationStatus === 'indeterminate'
        ? 'indeterminate'
        : 'true';

    const existing = traceMap.get(key);
    if (existing) {
      if (!existing.relevantEvidenceIds.includes(cear.evidenceId)) {
        existing.relevantEvidenceIds.push(cear.evidenceId);
      }
      continue;
    }

    traceMap.set(key, {
      objective,
      proposition: cear.propositionRef,
      relevantEvidenceIds: [cear.evidenceId],
      applicableRole:
        cear.applicableRuleReferences[0]?.citationCode ?? cear.objectiveId,
      methodology,
      k03AuthorityClass: cear.authorityClassification,
      structuralConsequence: `${cear.authorityClassification} (${cear.qualificationStatus}) under ${cear.applicableChartFrame}`,
      qualificationState: qualState,
      limitations: dedupeStrings(cear.limitingConditions),
    });
  }

  const propositionTraces = Array.from(traceMap.values()).sort((a, b) =>
    `${a.objective}|${a.proposition}`.localeCompare(`${b.objective}|${b.proposition}`)
  );

  const p05 = k01ToK07Bundle.k03Authority.planetaryAuthorityEnrichment[subject];
  const sampleCear = matchingCears[0];
  const temporalRefs = dedupeStrings(
    k01ToK07Bundle.k01Repository.temporalEvidence
      .filter((e) => e.subject.id === subject || e.subject.name === subject)
      .map((e) => e.evidenceId)
  );

  const k03PreservedAxes: Q04ContextualSignificanceDimension['k03PreservedAxes'] = {
    validity:
      sampleCear?.dimensionAssessments.evidenceValidity.qualitativeRating ?? 'assessed_via_k03',
    reliability:
      sampleCear?.dimensionAssessments.computationalReliability.qualitativeRating ?? 'assessed_via_k03',
    methodologicalSignificance:
      sampleCear?.dimensionAssessments.methodologicalSignificance.qualitativeRating ??
      `overall_diagnostic:${p05?.overallHighestClassification ?? 'unevaluated'}`,
    contextualRelevance:
      sampleCear?.dimensionAssessments.contextualRelevance.qualitativeRating ?? 'objective_scoped',
    potency:
      sampleCear?.dimensionAssessments.analyticalPotency.qualitativeRating ?? 'non_numeric',
    independence:
      sampleCear?.dimensionAssessments.evidenceIndependence.qualitativeRating ?? 'double_counting_guarded',
    reinforcement:
      sampleCear?.dimensionAssessments.reinforcement.qualitativeRating ?? 'preserved_categorical',
    modification:
      sampleCear?.dimensionAssessments.modification.qualitativeRating ?? 'preserved_categorical',
    structuralCriticality:
      sampleCear?.dimensionAssessments.structuralCriticality.qualitativeRating ?? 'k04_k06_scoped',
    temporalRelevanceRefsSeparated: temporalRefs,
  };

  const bestAcInfo = bestOrdinalRank(
    propositionTraces.map((t) => t.k03AuthorityClass)
  );

  const evidenceIds = collectSubjectNatalEvidenceIds(
    k01ToK07Bundle,
    subject,
    propositionTraces.flatMap((t) => t.relevantEvidenceIds)
  );

  const gate = evaluateSimpleQ04Gate({
    k01ToK07Bundle,
    dimensionId: q01DimId,
    indicatorKey: cat.indicatorKey,
    entityRef,
    evidenceIds,
    rawNumericPresent: bestAcInfo.rank !== null && evidenceIds.length > 0,
    strictNonProvisional,
    usagePolicyTier,
    includePairClassifications: options.includePairClassifications,
  });

  const qir = buildQuantitativeIndicatorRecord({
    indexId: Q04_PAI_IMD_ID,
    dimensionId: q01DimId,
    spec: {
      indicatorKey: cat.indicatorKey,
      property: cat.property,
      scale: cat.scale,
      normalizationMethodId: 'N04',
    },
    entityRef,
    gatingAudit: gate.audit,
    independenceAuditId: gate.independenceAudit.auditId,
    rawValue: bestAcInfo.ac,
    normalizationContext:
      bestAcInfo.rank !== null
        ? {
            ordinalRank: bestAcInfo.rank,
            totalLevels: 6,
            categoryLabel: bestAcInfo.ac,
            provenanceNote:
              'PAL19: Ordinal K03 AC1–AC6 classification preserved without numeric cardinalization.',
          }
        : undefined,
    limitations: [
      'PAL18/PAL19/PAL24: Objective-scoped categorical AC1–AC6 only; never multiplied, averaged, or mixed with temporal activation.',
    ],
  });

  const qdr = buildQ04NonAggregatableDimensionRecord({
    dimensionId: q01DimId,
    entityId: entityRef.id,
    property: cat.property,
    indicators: [qir],
    independenceAudit: gate.independenceAudit,
    usagePolicyTier,
    nonAggregatableReason:
      'PA-D10 preserves K03 objective-scoped categorical classifications (AC1–AC6) without numeric coercion.',
  });

  return {
    dimensionId: 'PA-D10',
    vectorSymbol: 'X',
    q01DimensionId: q01DimId,
    subject,
    propositionTraces,
    k03PreservedAxes,
    temporalSeparatedFromNatalPai: true,
    authorityClassNumericMultiplierBlocked: true,
    averagingAuthorityClassesBlocked: true,
    q01DimensionRecord: qdr,
    q01IndicatorRecords: [qir],
    gatingAudit: gate.audit,
    trustCeiling: gate.audit.trustCeiling,
    sourceEvidenceIds: evidenceIds,
    limitations: [],
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 4. Chart Authority Distribution Profile (ACI = Σ pᵢ², 1/ACI across 8 Universes)
// ============================================================================

function computeUniverseAciRecord(params: {
  universeId: Q04DistributionUniverseId;
  responsibilityUniverseDescription: string;
  allocationPolicy: string;
  weightsByHolder: Record<string, number>;
  sharedAssignments: Q04AuthorityDistributionUniverseRecord['sharedAssignments'];
  collectiveCoreAssignments: Q04AuthorityDistributionUniverseRecord['collectiveCoreAssignments'];
  methodSpecific?: boolean;
  hasCollectiveCores?: boolean;
  dependabilityCeiling: PropagatedTrustLevel;
  limitations?: string[];
}): Q04AuthorityDistributionUniverseRecord {
  const entries = Object.entries(params.weightsByHolder)
    .filter(([, w]) => typeof w === 'number' && Number.isFinite(w) && w > 0)
    .sort(([a], [b]) => a.localeCompare(b));

  const denominator = round6(entries.reduce((acc, [, w]) => acc + w, 0));

  if (entries.length === 0 || denominator <= 0) {
    return {
      universeId: params.universeId,
      responsibilityUniverseDescription: params.responsibilityUniverseDescription,
      allocationPolicy: params.allocationPolicy,
      allocationDefined: false,
      denominator: null,
      authorityHolders: [],
      individualShares: {},
      sharedAssignments: params.sharedAssignments,
      collectiveCoreAssignments: params.collectiveCoreAssignments,
      sharesSumToOneWithinTolerance: null,
      aciHerfindahl: null,
      effectiveAuthorityHolderCount: null,
      interpretationClass: 'unresolved_allocation',
      duplicateInflationBlocked: true,
      aciNotHealthWeaknessOrProbability: true,
      dependabilityCeiling: params.dependabilityCeiling,
      limitations: dedupeStrings([
        ...(params.limitations ?? []),
        'PA-A22/PA-A23: Empty or unallocated responsibility universe yields null ACI and null 1/ACI.',
      ]),
    };
  }

  const sharesArr = entries.map(([, w]) => w / denominator);
  const herf = evaluateRuleMathModel('herfindahl_concentration_index', null, {
    shares: sharesArr,
  });

  const aci = herf.r07Output?.herfindahlOutput?.concentration ?? null;
  const effHolders = herf.r07Output?.herfindahlOutput?.effectiveHubs ?? null;
  const individualShares: Record<string, number> = {};
  for (const [holder, w] of entries) {
    individualShares[holder] = round6(w / denominator);
  }
  const shareSum = Object.values(individualShares).reduce((a, b) => a + b, 0);
  const sharesSumToOneWithinTolerance = Math.abs(shareSum - 1) <= 1e-3;

  let interpretationClass: Q04AuthorityDistributionUniverseRecord['interpretationClass'];
  if (params.hasCollectiveCores) {
    interpretationClass = 'collective_core_authority';
  } else if (params.methodSpecific) {
    interpretationClass = 'method_specific_authority_distribution';
  } else if (params.sharedAssignments.length > 0 && (aci ?? 0) < 0.35) {
    interpretationClass = 'shared_authority';
  } else if ((aci ?? 0) >= 0.3) {
    interpretationClass = 'concentrated_authority';
  } else {
    interpretationClass = 'distributed_authority';
  }

  return {
    universeId: params.universeId,
    responsibilityUniverseDescription: params.responsibilityUniverseDescription,
    allocationPolicy: params.allocationPolicy,
    allocationDefined: true,
    denominator,
    authorityHolders: entries.map(([h]) => h),
    individualShares,
    sharedAssignments: params.sharedAssignments,
    collectiveCoreAssignments: params.collectiveCoreAssignments,
    sharesSumToOneWithinTolerance,
    aciHerfindahl: aci,
    effectiveAuthorityHolderCount: effHolders,
    interpretationClass,
    duplicateInflationBlocked: true,
    aciNotHealthWeaknessOrProbability: true,
    dependabilityCeiling: params.dependabilityCeiling,
    limitations: params.limitations ?? [],
  };
}

export function evaluateQ04AuthorityDistribution(
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle,
  directAndFootprintBySubject: Record<Q04PlanetarySubject, Q04DirectAndFootprintSubjectResult>,
  paD10BySubject: Record<Q04PlanetarySubject, Q04ContextualSignificanceDimension>
): Q04AuthorityDistributionProfile {
  let overallTrust: PropagatedTrustLevel = 'usable';
  for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    overallTrust = worstQ04Trust(overallTrust, directAndFootprintBySubject[subj].paD01.trustCeiling);
  }

  // 1. house_governance: D1 houses 1..12 mapped to governing planet
  const houseWeights: Record<string, number> = {};
  const houseShared: Q04AuthorityDistributionUniverseRecord['sharedAssignments'] = [];
  for (let h = 1; h <= 12; h++) {
    const holders = Q04_ELIGIBLE_PLANETARY_SUBJECTS.filter((s) =>
      directAndFootprintBySubject[s].paD01.governanceInventory.some((g) => g.houseNumber === h)
    );
    if (holders.length === 1) {
      houseWeights[holders[0]] = (houseWeights[holders[0]] ?? 0) + 1;
    } else if (holders.length > 1) {
      houseShared.push({
        responsibilityId: `house:H${h}`,
        holders: [...holders],
        policy: 'equal_split_across_co_governors',
      });
      const frac = 1 / holders.length;
      for (const hld of holders) {
        houseWeights[hld] = (houseWeights[hld] ?? 0) + frac;
      }
    }
  }

  const house_governance = computeUniverseAciRecord({
    universeId: 'house_governance',
    responsibilityUniverseDescription: '12 D1 whole-sign houses governed by classical sign lords (PAL20 excludes Rahu/Ketu).',
    allocationPolicy: '1_unit_per_d1_house_assigned_to_classical_bhavesha',
    weightsByHolder: houseWeights,
    sharedAssignments: houseShared,
    collectiveCoreAssignments: [],
    dependabilityCeiling: overallTrust,
  });

  // 2. foundational_responsibilities
  const foundWeights: Record<string, number> = {};
  const foundShared: Q04AuthorityDistributionUniverseRecord['sharedAssignments'] = [];
  const foundationalSlots: Array<{ id: string; holders: Q04PlanetarySubject[] }> = [];
  for (const h of [1, 4, 5, 7, 9, 10]) {
    const holders = Q04_ELIGIBLE_PLANETARY_SUBJECTS.filter((s) =>
      directAndFootprintBySubject[s].paD01.governanceInventory.some((g) => g.houseNumber === h)
    );
    if (holders.length > 0) foundationalSlots.push({ id: `bhavesha_H${h}`, holders });
  }
  const dispFrame = k01ToK07Bundle.k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  if (dispFrame) {
    for (const anchor of ['ascendant:Ascendant', 'planet:Moon', 'planet:Sun']) {
      const disp = dispFrame.directDispositorByEntity[anchor]?.replace(/^planet:/, '');
      if (disp && (Q04_ELIGIBLE_PLANETARY_SUBJECTS as readonly string[]).includes(disp)) {
        foundationalSlots.push({
          id: `dispositor_of_${anchor}`,
          holders: [disp as Q04PlanetarySubject],
        });
      }
    }
  }
  for (const slot of foundationalSlots) {
    if (slot.holders.length === 1) {
      foundWeights[slot.holders[0]] = (foundWeights[slot.holders[0]] ?? 0) + 1;
    } else if (slot.holders.length > 1) {
      foundShared.push({
        responsibilityId: slot.id,
        holders: [...slot.holders],
        policy: 'equal_split_across_foundational_holders',
      });
      for (const hld of slot.holders) {
        foundWeights[hld] = (foundWeights[hld] ?? 0) + 1 / slot.holders.length;
      }
    }
  }

  const foundational_responsibilities = computeUniverseAciRecord({
    universeId: 'foundational_responsibilities',
    responsibilityUniverseDescription: 'Foundational D1 anchors (Lagnesh, Kendra/Trikona houses, Ascendant/Moon/Sun dispositors).',
    allocationPolicy: 'distinct_foundational_responsibility_slots_non_duplicated',
    weightsByHolder: foundWeights,
    sharedAssignments: foundShared,
    collectiveCoreAssignments: [],
    dependabilityCeiling: overallTrust,
  });

  // 3. dispositor_dependencies (terminal basin & direct/indirect dispositor allocation without core double-counting)
  const dispWeights: Record<string, number> = {};
  const cores =
    k01ToK07Bundle.k06Structural.natalStructuralSignature.dependencyArchitecture.collectivePlanetaryCores;
  const coreByMember = new Map<string, string>();
  for (const c of cores) {
    for (const m of c.memberEntities) {
      coreByMember.set(m, c.coreId);
    }
  }
  if (dispFrame) {
    for (const basin of dispFrame.terminalBasins) {
      const firstMember = basin.sinkMembers[0];
      const coreId = firstMember ? coreByMember.get(firstMember) : undefined;
      const holderKey = coreId
        ? `core:${coreId}`
        : firstMember?.replace(/^planet:/, '') ?? basin.basinId;
      dispWeights[holderKey] = (dispWeights[holderKey] ?? 0) + basin.assignedCount;
    }
  }

  const dispositor_dependencies = computeUniverseAciRecord({
    universeId: 'dispositor_dependencies',
    responsibilityUniverseDescription: 'D1 terminal dispositor basins across the planetary/Lagna population (collective cores counted once per core).',
    allocationPolicy: 'basin_assigned_entity_shares_with_collective_core_non_duplication',
    weightsByHolder: dispWeights,
    sharedAssignments: [],
    collectiveCoreAssignments: cores.map((c) => ({
      sccId: c.sccId,
      members: [...c.memberEntities],
      coreShare: null,
    })),
    hasCollectiveCores: cores.length > 0,
    dependabilityCeiling: overallTrust,
  });

  // 4. configuration_responsibilities (deduplicated mechanisms split cleanly across mandatory/participating holders)
  const cfgWeights: Record<string, number> = {};
  const cfgShared: Q04AuthorityDistributionUniverseRecord['sharedAssignments'] = [];
  const mechanismHolders = new Map<string, Set<string>>();
  for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    for (const part of directAndFootprintBySubject[subj].paD06.participations) {
      if (!mechanismHolders.has(part.sharedMechanismId)) {
        mechanismHolders.set(part.sharedMechanismId, new Set());
      }
      mechanismHolders.get(part.sharedMechanismId)!.add(subj);
    }
  }
  for (const [mechId, holderSet] of mechanismHolders.entries()) {
    const holders = Array.from(holderSet).sort((a, b) => a.localeCompare(b));
    if (holders.length === 1) {
      cfgWeights[holders[0]] = (cfgWeights[holders[0]] ?? 0) + 1;
    } else if (holders.length > 1) {
      cfgShared.push({
        responsibilityId: mechId,
        holders,
        policy: 'equal_split_per_deduplicated_mechanism',
      });
      const frac = 1 / holders.length;
      for (const hld of holders) {
        cfgWeights[hld] = (cfgWeights[hld] ?? 0) + frac;
      }
    }
  }

  const configuration_responsibilities = computeUniverseAciRecord({
    universeId: 'configuration_responsibilities',
    responsibilityUniverseDescription: 'Deduplicated qualified K05 configuration mechanisms split equitably across participating planets.',
    allocationPolicy: '1_unit_per_distinct_qualified_mechanism_equal_participant_split',
    weightsByHolder: cfgWeights,
    sharedAssignments: cfgShared,
    collectiveCoreAssignments: [],
    dependabilityCeiling: overallTrust,
  });

  // 5. direct_influence (R1 unique targets across 9 planets)
  const dirWeights: Record<string, number> = {};
  for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const r1 = directAndFootprintBySubject[subj].paD03.q01IndicatorRecords[0]?.rawValue;
    if (typeof r1 === 'number' && r1 > 0) dirWeights[subj] = r1;
  }
  const direct_influence = computeUniverseAciRecord({
    universeId: 'direct_influence',
    responsibilityUniverseDescription: 'Unique direct R1 influence targets across the 9 planetary entities in vedic_lahiri.',
    allocationPolicy: 'proportional_to_unique_r1_target_counts',
    weightsByHolder: dirWeights,
    sharedAssignments: [],
    collectiveCoreAssignments: [],
    dependabilityCeiling: overallTrust,
  });

  // 6. indirect_reach (R_indirect unique targets across 9 planets)
  const indWeights: Record<string, number> = {};
  for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const combinedReach = directAndFootprintBySubject[subj].paD05.reachabilityByProjection.find(
      (r) => r.projectionId === 'k04_bounded_multi_hop_d1_projection'
    );
    const cnt = combinedReach?.indirectTargetsRIndirect.length ?? 0;
    if (cnt > 0) indWeights[subj] = cnt;
  }
  const indirect_reach = computeUniverseAciRecord({
    universeId: 'indirect_reach',
    responsibilityUniverseDescription: 'Bounded indirect targets R_indirect(p) = R<=k(p) \\ (R1(p) U {p}) across 9 planets.',
    allocationPolicy: 'proportional_to_distinct_indirect_reach_counts',
    weightsByHolder: indWeights,
    sharedAssignments: [],
    collectiveCoreAssignments: [],
    dependabilityCeiling: overallTrust,
  });

  // 7. contextual_significance (method-specific AC1–AC4 qualified evidence traces)
  const ctxWeights: Record<string, number> = {};
  for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const qualifiedCtx = paD10BySubject[subj].propositionTraces.filter(
      (t) =>
        t.qualificationState === 'true' &&
        (t.k03AuthorityClass === 'AC1' ||
          t.k03AuthorityClass === 'AC2' ||
          t.k03AuthorityClass === 'AC3' ||
          t.k03AuthorityClass === 'AC4')
    ).length;
    if (qualifiedCtx > 0) ctxWeights[subj] = qualifiedCtx;
  }
  const contextual_significance = computeUniverseAciRecord({
    universeId: 'contextual_significance',
    responsibilityUniverseDescription: 'Method-specific qualified K03 contextual significance traces (AC1–AC4) per planet.',
    allocationPolicy: 'qualified_non_numeric_k03_proposition_trace_counts_method_specific',
    weightsByHolder: ctxWeights,
    sharedAssignments: [],
    collectiveCoreAssignments: [],
    methodSpecific: true,
    dependabilityCeiling: overallTrust,
    limitations: ['PAL18: Strictly method- and objective-scoped; not a universal planetary score.'],
  });

  // 8. collective_core_responsibilities (empty -> null / unresolved_allocation per PA-A22/PA-A23!)
  const coreWeights: Record<string, number> = {};
  const coreAssignments: Q04AuthorityDistributionUniverseRecord['collectiveCoreAssignments'] = [];
  if (cores.length > 0) {
    const totalCoreLoad = cores.reduce(
      (acc, c) => acc + c.memberEntities.length + c.externalInboundDependents.length,
      0
    );
    for (const c of cores) {
      const load = c.memberEntities.length + c.externalInboundDependents.length;
      const share = totalCoreLoad > 0 ? round6(load / totalCoreLoad) : null;
      coreWeights[c.coreId] = load;
      coreAssignments.push({
        sccId: c.sccId,
        members: [...c.memberEntities],
        coreShare: share,
      });
    }
  }
  const collective_core_responsibilities = computeUniverseAciRecord({
    universeId: 'collective_core_responsibilities',
    responsibilityUniverseDescription: 'Cyclic Tarjan SCC collective planetary cores counted once per core without member duplication (Q02-R02).',
    allocationPolicy: 'one_authority_unit_per_scc_core_weighted_by_core_and_inbound_population',
    weightsByHolder: coreWeights,
    sharedAssignments: [],
    collectiveCoreAssignments: coreAssignments,
    hasCollectiveCores: cores.length > 0,
    dependabilityCeiling: overallTrust,
  });

  const byUniverse: Record<Q04DistributionUniverseId, Q04AuthorityDistributionUniverseRecord> = {
    house_governance,
    foundational_responsibilities,
    dispositor_dependencies,
    configuration_responsibilities,
    direct_influence,
    indirect_reach,
    contextual_significance,
    collective_core_responsibilities,
  };

  // Sanity invariant check covering all 8 declared universes
  for (const u of Q04_DISTRIBUTION_UNIVERSES) {
    if (!byUniverse[u]) {
      throw new Error(`Missing Q04 distribution universe "${u}".`);
    }
  }

  return {
    chartVersion: k01ToK07Bundle.sourceInputFingerprint,
    byUniverse,
    singleCommonUniverseAssumed: false,
    empiricalStatus: 'not_validated',
  };
}
