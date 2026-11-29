/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K06 Graph Projections & Bounded Operations
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K05.
 *
 * Enforces §19 (never run centrality across heterogeneous edges; build 5 methodologically
 * qualified projections) and §21 (collective planetary cores via Tarjan SCC without recursive amplification).
 */

import { sha256Hex } from './lineage';
import { evaluateRuleMathModel } from './ruleRegistry';
import type { K04RelationalIntelligenceResult } from './k03k04Pipeline';
import type { NigRelationshipEdge, NigRelationshipFamily } from './k04Types';
import type { AnalyticalKernelK05InteractionResult } from './k05Types';
import type { AnalyticalKernelK02StateResult } from './types';
import type {
  CollectivePlanetaryCoreRecord,
  K06ProjectionGraph,
  K06ProjectionId,
} from './k06Types';

const PLANET_AND_ASC_NODES: readonly string[] = [
  'ascendant:Ascendant',
  'planet:Sun',
  'planet:Moon',
  'planet:Mars',
  'planet:Mercury',
  'planet:Jupiter',
  'planet:Venus',
  'planet:Saturn',
  'planet:Rahu',
  'planet:Ketu',
];

export const VEDIC_HOUSE_PREFIX = 'house:vedic_lahiri:' as const;

const KENDRA_HOUSES = new Set([
  'house:vedic_lahiri:H1',
  'house:vedic_lahiri:H4',
  'house:vedic_lahiri:H7',
  'house:vedic_lahiri:H10',
]);
const TRIKONA_HOUSES = new Set([
  'house:vedic_lahiri:H1',
  'house:vedic_lahiri:H5',
  'house:vedic_lahiri:H9',
]);

function buildProjectionShell(params: {
  projectionId: K06ProjectionId;
  title: string;
  eligibleFamilies: readonly NigRelationshipFamily[];
  eligibleRelationshipTypes: readonly string[];
  directed: boolean;
  edges: NigRelationshipEdge[];
  seedNodes: string[];
  limitations: string[];
}): K06ProjectionGraph {
  const nodeSet = new Set<string>(params.seedNodes);
  const adjSet = new Map<string, Set<string>>();
  const revSet = new Map<string, Set<string>>();

  const ensureNode = (n: string) => {
    nodeSet.add(n);
    if (!adjSet.has(n)) adjSet.set(n, new Set());
    if (!revSet.has(n)) revSet.set(n, new Set());
  };

  for (const n of params.seedNodes) ensureNode(n);

  let edgeCount = 0;
  for (const e of params.edges) {
    ensureNode(e.sourceEntityId);
    ensureNode(e.targetEntityId);
    if (!adjSet.get(e.sourceEntityId)!.has(e.targetEntityId)) {
      adjSet.get(e.sourceEntityId)!.add(e.targetEntityId);
      revSet.get(e.targetEntityId)!.add(e.sourceEntityId);
      edgeCount += 1;
    }
    if (!params.directed && e.sourceEntityId !== e.targetEntityId) {
      if (!adjSet.get(e.targetEntityId)!.has(e.sourceEntityId)) {
        adjSet.get(e.targetEntityId)!.add(e.sourceEntityId);
        revSet.get(e.sourceEntityId)!.add(e.targetEntityId);
      }
    }
  }

  const nodeIds = Array.from(nodeSet).sort((a, b) => a.localeCompare(b));
  const adjacency: Record<string, string[]> = {};
  const reverseAdjacency: Record<string, string[]> = {};
  const inDegreeByNode: Record<string, number> = {};
  const outDegreeByNode: Record<string, number> = {};

  for (const n of nodeIds) {
    const out = Array.from(adjSet.get(n) ?? []).sort((a, b) => a.localeCompare(b));
    const inc = Array.from(revSet.get(n) ?? []).sort((a, b) => a.localeCompare(b));
    adjacency[n] = out;
    reverseAdjacency[n] = inc;
    outDegreeByNode[n] = out.length;
    inDegreeByNode[n] = inc.length;
  }

  const betRes = evaluateRuleMathModel('betweenness_centrality', null, {
    entities: nodeIds,
    adjacency,
    directed: params.directed,
  });
  const eigRes = evaluateRuleMathModel('eigenvector_centrality', null, {
    entities: nodeIds,
    adjacency,
  });

  return {
    projectionId: params.projectionId,
    title: params.title,
    chartFrame: 'vedic_lahiri',
    eligibleFamilies: [...params.eligibleFamilies],
    eligibleRelationshipTypes: [...params.eligibleRelationshipTypes],
    directed: params.directed,
    temporalEdgesExcluded: true,
    blockedFramesExcluded: true,
    nodeIds,
    adjacency,
    reverseAdjacency,
    inDegreeByNode,
    outDegreeByNode,
    edgeCount,
    betweennessByNode: betRes.r07Output?.betweennessOutput?.scoresByNode ?? {},
    eigenvectorByNode: eigRes.r07Output?.eigenvectorOutput?.scoresByNode ?? {},
    limitations: params.limitations,
  };
}

/**
 * §19: Build the 5 methodologically qualified graph projections strictly within vedic_lahiri natal baseline.
 * Never runs centrality across raw mixed-family or cross-frame edges.
 */
export function buildK06QualifiedProjections(
  k04Relational: K04RelationalIntelligenceResult,
  k05Result: AnalyticalKernelK05InteractionResult
): Record<K06ProjectionId, K06ProjectionGraph> {
  const nig = k04Relational.nig;
  const d1EdgeIds = nig.edgeIdsByFrame['vedic_lahiri'] ?? [];
  const d1Edges = d1EdgeIds
    .map((id) => nig.edgesById[id])
    .filter(
      (e): e is NigRelationshipEdge =>
        Boolean(e) &&
        e.qualificationStatus !== 'blocked' &&
        e.qualificationStatus !== 'deferred_to_k09' &&
        e.family !== 'temporal_relationship'
    );

  // Exclude failed I01 configurations from configuration_dependency projection
  const failedConfigIds = new Set(
    k05Result.qualificationRecords.evaluations
      .filter((q) => q.targetEntity.id.startsWith('config:') && q.combinedResult === false)
      .map((q) => q.targetEntity.id)
  );

  // 1. dispositor projection (planet/ascendant sign & lagnesh dispositors)
  const dispositorRelTypes = ['disposited_by_sign_lord', 'lagna_depends_on_lagnesh'];
  const dispositorEdges = d1Edges.filter(
    (e) => e.family === 'dependency' && dispositorRelTypes.includes(e.relationshipType)
  );
  const dispositor = buildProjectionShell({
    projectionId: 'dispositor',
    title: 'D1 Sign-Dispositor & Lagnesh Dependency Projection',
    eligibleFamilies: ['dependency'],
    eligibleRelationshipTypes: dispositorRelTypes,
    directed: true,
    edges: dispositorEdges,
    seedNodes: [...PLANET_AND_ASC_NODES],
    limitations: ['Strictly confined to vedic_lahiri D1 sign-lord & Lagnesh edges; excludes cycles amplification.'],
  });

  // 2. house_governance projection (bhavesha lordship + house occupation + house dependency)
  const govRelTypes = [
    'lords_whole_sign_house_bhavesha',
    'house_depends_on_bhavesha',
    'occupies_whole_sign_house',
  ];
  const govEdges = d1Edges.filter((e) => govRelTypes.includes(e.relationshipType));
  const houseNodes = Array.from({ length: 12 }, (_, i) => `house:vedic_lahiri:H${i + 1}`);
  const house_governance = buildProjectionShell({
    projectionId: 'house_governance',
    title: 'D1 Bhavesha House Governance & Occupancy Projection',
    eligibleFamilies: ['governance', 'dependency', 'occupancy'],
    eligibleRelationshipTypes: govRelTypes,
    directed: true,
    edges: govEdges,
    seedNodes: [...PLANET_AND_ASC_NODES.slice(1), ...houseNodes],
    limitations: ['Whole-sign house governance & occupancy in vedic_lahiri only; Bhava Chalit remains separate.'],
  });

  // 3. configuration_dependency projection (planet <-> qualified configuration & dispositor chain of participants)
  const cfgEdges = d1Edges.filter(
    (e) =>
      (e.family === 'configuration_participation' && !failedConfigIds.has(e.targetEntityId)) ||
      (e.family === 'dependency' && e.relationshipType === 'disposited_by_sign_lord')
  );
  const qualifiedConfigIds = Array.from(
    new Set(
      cfgEdges
        .filter((e) => e.family === 'configuration_participation')
        .map((e) => e.targetEntityId)
    )
  );
  const configuration_dependency = buildProjectionShell({
    projectionId: 'configuration_dependency',
    title: 'Qualified Configuration & Dispositor Dependency Projection',
    eligibleFamilies: ['configuration_participation', 'dependency'],
    eligibleRelationshipTypes: ['participates_in_configuration', 'disposited_by_sign_lord'],
    directed: true,
    edges: cfgEdges,
    seedNodes: [...PLANET_AND_ASC_NODES.slice(1), ...qualifiedConfigIds],
    limitations: ['Excludes configurations that failed K05 I01 prerequisite gates.'],
  });

  // 4. foundational_support projection (Ascendant, Lagnesh, Kendra/Trikona houses & lords, Moon, Sun)
  const foundationalEdges = d1Edges.filter((e) => {
    if (
      e.relationshipType === 'lagna_depends_on_lagnesh' ||
      e.relationshipType === 'lagna_anchors_first_house'
    ) {
      return true;
    }
    if (
      e.relationshipType === 'lords_whole_sign_house_bhavesha' &&
      (KENDRA_HOUSES.has(e.targetEntityId) || TRIKONA_HOUSES.has(e.targetEntityId))
    ) {
      return true;
    }
    if (
      e.relationshipType === 'house_depends_on_bhavesha' &&
      (KENDRA_HOUSES.has(e.sourceEntityId) || TRIKONA_HOUSES.has(e.sourceEntityId))
    ) {
      return true;
    }
    if (
      e.relationshipType === 'disposited_by_sign_lord' &&
      (e.sourceEntityId === 'planet:Moon' || e.sourceEntityId === 'planet:Sun')
    ) {
      return true;
    }
    return false;
  });
  const foundational_support = buildProjectionShell({
    projectionId: 'foundational_support',
    title: 'Foundational Architecture (Ascendant/Lagnesh, Kendras, Trikonas, Luminaries)',
    eligibleFamilies: ['dependency', 'governance', 'occupancy'],
    eligibleRelationshipTypes: [
      'lagna_depends_on_lagnesh',
      'lagna_anchors_first_house',
      'lords_whole_sign_house_bhavesha',
      'house_depends_on_bhavesha',
      'disposited_by_sign_lord',
    ],
    directed: true,
    edges: foundationalEdges,
    seedNodes: ['ascendant:Ascendant', 'planet:Sun', 'planet:Moon', ...Array.from(KENDRA_HOUSES), ...Array.from(TRIKONA_HOUSES)],
    limitations: ['Ascendant, Moon, and Sun remain separately identifiable; no composite AHI computed.'],
  });

  // 5. domain_influence projection (bhavesha governance + parashari graha drishti + conjunction)
  const domRelTypes = [
    'lords_whole_sign_house_bhavesha',
    'occupies_whole_sign_house',
    'parashari_graha_drishti',
    'parashari_house_drishti',
    'conjunct_in_d1_rashi_sign',
  ];
  const domainEdges = d1Edges.filter((e) => domRelTypes.includes(e.relationshipType));
  const domain_influence = buildProjectionShell({
    projectionId: 'domain_influence',
    title: 'Domain Influence Projection (Governance, Occupancy, Aspects, Association)',
    eligibleFamilies: ['governance', 'occupancy', 'aspect', 'association'],
    eligibleRelationshipTypes: domRelTypes,
    directed: true,
    edges: domainEdges,
    seedNodes: [...PLANET_AND_ASC_NODES.slice(1), ...houseNodes],
    limitations: ['Maps structural connections across houses & planets without claiming predictive causation.'],
  });

  return {
    dispositor,
    house_governance,
    configuration_dependency,
    foundational_support,
    domain_influence,
  };
}

/**
 * §21: Builds Collective Planetary Cores from D1 Tarjan SCCs & K05 cycle safeguards.
 * Preserves every member's individual identity and explicitly blocks recursive strength amplification.
 */
export function buildCollectivePlanetaryCores(
  k04Relational: K04RelationalIntelligenceResult,
  k02State: AnalyticalKernelK02StateResult,
  k05Result: AnalyticalKernelK05InteractionResult
): CollectivePlanetaryCoreRecord[] {
  const d1Frame = k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  if (!d1Frame) return [];

  const cores: CollectivePlanetaryCoreRecord[] = [];
  for (const scc of d1Frame.sccs) {
    if (!scc.isCycle || scc.members.length < 2) continue;

    const memberSet = new Set(scc.members);
    const internalCycleEdges: Array<{ fromEntityId: string; toEntityId: string }> = [];
    for (const fromId of [...scc.members].sort((a, b) => a.localeCompare(b))) {
      const toId = d1Frame.directDispositorByEntity[fromId];
      if (toId && memberSet.has(toId)) {
        internalCycleEdges.push({ fromEntityId: fromId, toEntityId: toId });
      }
    }

    const externalInbound = Object.values(d1Frame.subjectProfiles)
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .filter(
        (p) =>
          !memberSet.has(p.entityId) &&
          d1Frame.terminalBasins.some(
            (b) => b.sinkSccId === scc.sccId && b.assignedEntities.includes(p.entityId)
          )
      )
      .map((p) => p.entityId)
      .sort((a, b) => a.localeCompare(b));

    const memberTrusts = scc.members.map((m) => {
      const subj = m.replace(/^planet:/, '') as keyof typeof k02State.subjectStates;
      const k02Rec = k02State.subjectStates[subj];
      const trust = k02Rec?.overlays.reliability.overallTrust ?? 'unavailable';
      return `${subj}:${trust}`;
    });

    const safeguardPresent =
      k05Result.dependencyTransmissionRecords.cyclicDispositorSafeguards.some(
        (sg) => sg.sccId === scc.sccId && sg.zeroRecursiveAmplification
      );

    cores.push({
      coreId: `core_${sha256Hex(scc.members.join('|')).slice(0, 12)}`,
      sccId: scc.sccId,
      coreType: scc.members.length === 2 ? 'mutual_exchange' : 'circular_dispositor_chain',
      memberEntities: [...scc.members],
      internalCycleEdges,
      externalInboundDependents: externalInbound,
      individualIdentitiesPreserved: true,
      recursiveStrengthAmplificationBlocked: true,
      collectiveCoreIsAdditionalAnalyticalEntity: true,
      conditionSummary: `${scc.members.length}-planet ${
        scc.members.length === 2 ? 'mutual exchange' : 'circular dispositor SCC'
      } (${memberTrusts.join(', ')}); first-order safeguard=${safeguardPresent}; feeds ${
        externalInbound.length
      } external dependent(s).`,
    });
  }

  return cores;
}
