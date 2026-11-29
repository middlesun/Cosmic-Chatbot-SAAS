/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K06 Top-Level Structural Intelligence Engine
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K05 inputs.
 * Zero consumption of K01 temporalEvidence (natal structural signature is invariant under changed current Dasha).
 *
 * Composes Phase 4 + Phase 5 across all 16 structural dimensions (S01–S16),
 * emits K06 §27 StructuralFinding records, builds the 12-collection Natal Structural Signature (NSS §23),
 * preserves dual competing-influence axes for K07 (§22), and builds compact focusedConsumption.
 */

import { sha256Hex } from './lineage';
import {
  buildPackage05RecordId,
  PACKAGE05_CONTRACT_VERSION,
  type AnalyticalExecutionStatus,
  type Package05RecordEnvelope,
} from './package05Types';
import type { AnalyticalKernelK03AuthorityResult } from './k03Types';
import type { K04RelationalIntelligenceResult } from './k03k04Pipeline';
import type { AnalyticalKernelK05InteractionResult } from './k05Types';
import type {
  AnalyticalEvidenceRepository,
  AnalyticalKernelK02StateResult,
} from './types';
import {
  K06_DIMENSION_CATALOG,
  K06_ENGINE_VERSION,
  K06_NSS_SCHEMA_VERSION,
  type AnalyticalKernelK06StructuralResult,
  type EvaluateK06StructuralOptions,
  type K06DimensionId,
  type K06FocusedConsumptionView,
  type K06ProjectionId,
  type NatalStructuralSignature,
  type StructuralFinding,
  type StructuralMeasurement,
} from './k06Types';
import {
  buildCollectivePlanetaryCores,
  buildK06QualifiedProjections,
} from './k06GraphOperations';
import {
  computeS01DominanceProfiles,
  computeS02AuthorityConcentration,
  computeS03ToS06DependencyTopology,
  computeS07FoundationalProfile,
  computeS09ConfigurationArchitecture,
  computeS10ToS13AndCompetingAxes,
  K06_DIMENSION_EXECUTION_METADATA,
} from './k06DimensionsAndTopology';
import {
  computeS08HouseArchitecture,
  computeS14LifeDomainMap,
  computeS15StructuralSensitivity,
  computeS16EmergentPatterns,
} from './k06HouseDomainAndSensitivity';

function buildK06Envelope(params: {
  ruleId: string;
  subjectKey: string;
  extraKey?: string;
  chartVersion: string;
  dimensionId: K06DimensionId;
  evidenceIds?: string[];
  relationshipIds?: string[];
  authorityRecordIds?: string[];
  parentFindingIds?: string[];
  executionStatus: AnalyticalExecutionStatus;
  limitations?: string[];
  birthTimeSensitive?: boolean;
  sandhiOrBoundaryRisk?: boolean;
}): Package05RecordEnvelope {
  const meta = K06_DIMENSION_EXECUTION_METADATA[params.dimensionId];
  return {
    schemaVersion: PACKAGE05_CONTRACT_VERSION,
    recordId: buildPackage05RecordId(
      'K06',
      params.ruleId,
      params.subjectKey,
      params.extraKey
    ),
    capability: 'K06',
    ruleId: params.ruleId,
    evidenceIds: Array.from(new Set(params.evidenceIds ?? [])),
    relationshipIds: Array.from(new Set(params.relationshipIds ?? [])),
    authorityRecordIds: Array.from(new Set(params.authorityRecordIds ?? [])),
    parentFindingIds: Array.from(new Set(params.parentFindingIds ?? [])),
    chartVersion: params.chartVersion,
    independenceGroups: [`k06:${params.dimensionId}`],
    dependencyLineage: [`k06:${params.dimensionId}`],
    sensitivity: {
      birthTimeSensitive: params.birthTimeSensitive ?? false,
      sandhiOrBoundaryRisk: params.sandhiOrBoundaryRisk ?? false,
      conventionSensitive: true,
      reasons: [meta.interpretationBoundary],
    },
    verification: {
      computational: meta.verification.computational,
      methodological: meta.verification.methodological,
      empirical: 'not_validated',
    },
    executionStatus: params.executionStatus,
    limitations: [
      meta.interpretationBoundary,
      `Deferred to K08/K09: ${meta.deferredK08K09Portion}`,
      ...(params.limitations ?? []),
    ],
    empiricalStatus: 'not_validated',
  };
}

function makeStructuralFinding(params: {
  chartVersion: string;
  structuralDimension: K06DimensionId;
  findingType: string;
  analyticalScope: string;
  methodology: string;
  primaryEntities: string[];
  relatedEntities?: string[];
  graphProjectionId: K06ProjectionId | 'cross_projection';
  evidenceRefs?: string[];
  relationshipRefs?: string[];
  interactionRefs?: string[];
  measurements: StructuralMeasurement[];
  supportingPathways?: string[];
  constrainingPathways?: string[];
  criticalDependencies?: string[];
  alternativePathways?: string[];
  sensitivityRefs?: string[];
  executionStatus: AnalyticalExecutionStatus;
  unresolvedConditions?: string[];
  limitations?: string[];
  rationale: string;
  subjectKey: string;
  birthTimeSensitive?: boolean;
  sandhiOrBoundaryRisk?: boolean;
}): StructuralFinding {
  const ruleId = `K06_${params.structuralDimension}_${params.findingType.toUpperCase()}`;
  const envelope = buildK06Envelope({
    ruleId,
    subjectKey: params.subjectKey,
    extraKey: params.analyticalScope,
    chartVersion: params.chartVersion,
    dimensionId: params.structuralDimension,
    evidenceIds: params.evidenceRefs,
    relationshipIds: params.relationshipRefs,
    executionStatus: params.executionStatus,
    limitations: params.limitations,
    birthTimeSensitive: params.birthTimeSensitive,
    sandhiOrBoundaryRisk: params.sandhiOrBoundaryRisk,
  });

  return {
    id: envelope.recordId,
    chartVersion: params.chartVersion,
    structuralDimension: params.structuralDimension,
    findingType: params.findingType,
    analyticalScope: params.analyticalScope,
    methodology: params.methodology,
    primaryEntities: [...params.primaryEntities],
    relatedEntities: [...(params.relatedEntities ?? [])],
    graphProjectionId: params.graphProjectionId,
    evidenceRefs: [...(params.evidenceRefs ?? [])],
    relationshipRefs: [...(params.relationshipRefs ?? [])],
    interactionRefs: [...(params.interactionRefs ?? [])],
    measurements: params.measurements,
    supportingPathways: [...(params.supportingPathways ?? [])],
    constrainingPathways: [...(params.constrainingPathways ?? [])],
    criticalDependencies: [...(params.criticalDependencies ?? [])],
    alternativePathways: [...(params.alternativePathways ?? [])],
    sensitivityRefs: [...(params.sensitivityRefs ?? [])],
    verificationStatus: params.executionStatus,
    unresolvedConditions: [...(params.unresolvedConditions ?? [])],
    derivationRuleVersion: K06_ENGINE_VERSION,
    rationale: params.rationale,
    envelope,
  };
}

export function evaluateK06StructuralIntelligence(
  k01Repo: AnalyticalEvidenceRepository,
  k02State: AnalyticalKernelK02StateResult,
  k03Authority: AnalyticalKernelK03AuthorityResult,
  k04Relational: K04RelationalIntelligenceResult,
  k05Result: AnalyticalKernelK05InteractionResult,
  options: EvaluateK06StructuralOptions = {}
): AnalyticalKernelK06StructuralResult {
  const sourceInputFingerprint = k01Repo.sourceChart.inputFingerprint;
  const chartIdHash = sha256Hex(sourceInputFingerprint).slice(0, 16);
  const chartVersion = `${k01Repo.schemaVersion}:${sourceInputFingerprint}`;

  // 1. §19 Five Methodologically Qualified Projections + §21 Collective Planetary Cores
  const projections = buildK06QualifiedProjections(k04Relational, k05Result);
  const collectiveCores = buildCollectivePlanetaryCores(k04Relational, k02State, k05Result);

  // 2. Phase 4 Dimensions (S01–S07, S09–S13) & §22 Competing Axes
  const dominanceProfile = computeS01DominanceProfiles({
    k01Repo,
    k02State,
    k03Authority,
    k04Relational,
    k05Result,
    projections,
  });

  const authorityDistribution = computeS02AuthorityConcentration({
    k04Relational,
    k05Result,
    projections,
  });

  const s03ToS06 = computeS03ToS06DependencyTopology({
    k01Repo,
    k02State,
    k04Relational,
    k05Result,
    projections,
  });

  const foundationalProfile = computeS07FoundationalProfile({
    k02State,
    k03Authority,
    k04Relational,
    k05Result,
  });

  const configurationArchitecture = computeS09ConfigurationArchitecture({
    k05Result,
  });

  const s10ToS13 = computeS10ToS13AndCompetingAxes({
    k01Repo,
    k02State,
    k04Relational,
    k05Result,
    projections,
    options,
  });

  // 3. Phase 5 Dimensions (S08, S14, S15, S16)
  const houseArchitecture = computeS08HouseArchitecture({
    k01Repo,
    k02State,
    k03Authority,
    k04Relational,
    k05Result,
    configurationArchitecture,
    divisionalArchitecture: s10ToS13.divisionalArchitecture,
  });

  const domainMap = computeS14LifeDomainMap({
    houseRecords: houseArchitecture.houseRecords,
    configurationArchitecture,
    criticalDependencies: s03ToS06.criticalDependencies,
    divisionalArchitecture: s10ToS13.divisionalArchitecture,
  });

  const sensitivity = computeS15StructuralSensitivity({
    k01Repo,
    scenariosInput: options.perturbationScenarios,
  });

  const emergentPatterns = computeS16EmergentPatterns({
    authorityDistribution,
    collectiveCores,
    criticalDependencies: s03ToS06.criticalDependencies,
    bottlenecks: s03ToS06.bottlenecks,
    domainResilience: s03ToS06.domainResilience,
    structuralBalanceProfiles: s10ToS13.structuralBalanceProfiles,
    divisionalArchitecture: s10ToS13.divisionalArchitecture,
    foundationalProfile,
    configurationArchitecture,
    reinforcementRecords: s10ToS13.reinforcementRecords,
    constraints: s10ToS13.constraints,
    domainMap,
    projections,
  });

  // 4. Assemble 12-Collection Natal Structural Signature (NSS §23 — strictly temporal-isolated)
  const d1Frame = k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  const natalStructuralSignature: NatalStructuralSignature = {
    schemaVersion: K06_NSS_SCHEMA_VERSION,
    chartIdHash,
    sourceInputFingerprint,
    dominanceProfile,
    authorityDistribution,
    dependencyArchitecture: {
      collectivePlanetaryCores: collectiveCores,
      d1DciSummary: {
        dci: d1Frame?.dci.dci ?? null,
        isComplete: Boolean(d1Frame?.dci.isComplete),
        renormalized: false,
        terminalBasinCount: d1Frame?.terminalBasins.length ?? 0,
      },
    },
    criticalityProfile: s03ToS06.criticalDependencies,
    vulnerabilityProfile: {
      bottlenecks: s03ToS06.bottlenecks,
      constraints: s10ToS13.constraints,
    },
    resilienceProfile: {
      domainResilience: s03ToS06.domainResilience,
      redundancyPathways: s03ToS06.redundancyPathways,
    },
    foundationalProfile,
    houseArchitecture,
    configurationArchitecture,
    divisionalArchitecture: s10ToS13.divisionalArchitecture,
    domainArchitecture: domainMap,
    robustnessProfile: {
      sensitivity,
      structuralBalanceProfiles: s10ToS13.structuralBalanceProfiles,
      reinforcementRecords: s10ToS13.reinforcementRecords,
      emergentPatterns,
    },
    independentFromTemporalDasha: true,
  };

  // 5. Emit Inspectable §27 StructuralFinding Records Across All 16 Dimensions (S01–S16)
  const findings: StructuralFinding[] = [];

  // S01 findings (multi-axis planetary dominance)
  for (const dp of dominanceProfile) {
    findings.push(
      makeStructuralFinding({
        chartVersion,
        structuralDimension: 'S01',
        findingType: 'planetary_dominance_profile',
        analyticalScope: `subject:${dp.subject}`,
        methodology: K06_DIMENSION_CATALOG.S01.specSection,
        primaryEntities: [dp.entityId],
        graphProjectionId: 'cross_projection',
        evidenceRefs: dp.axes.quantitative.evidenceRefs,
        measurements: [
          {
            metric: 'active_dominance_axes_count',
            value: dp.activeDominanceAxesCount,
            unit: 'axes',
            calibrationStatus: 'uncalibrated_synthetic_only',
            modelRef: 'S01',
          },
          {
            metric: 'weak_central_hub_flag',
            value: dp.weakCentralHubFlag,
            unit: null,
            calibrationStatus: 'unresolved',
            modelRef: 'S01',
          },
        ],
        supportingPathways: [dp.contextualAuthorityRoleNote],
        constrainingPathways: dp.weakCentralHubFlag ? [dp.intrinsicHealthStatusNote] : [],
        criticalDependencies: [dp.dependencyCriticalityNote],
        executionStatus: 'applicable_categorical_only',
        unresolvedConditions: ['temporal_dominance_deferred_to_k09'],
        rationale: `${dp.subject}: ${dp.activeDominanceAxesCount} active dominance axis/axes; health, authority, dominance, and criticality remain strictly separate.`,
        subjectKey: dp.entityId,
      })
    );
  }

  // S02 findings (Herfindahl concentration per scope)
  for (const auth of authorityDistribution) {
    findings.push(
      makeStructuralFinding({
        chartVersion,
        structuralDimension: 'S02',
        findingType: 'authority_concentration',
        analyticalScope: auth.scope,
        methodology: 'herfindahl_concentration_index',
        primaryEntities: auth.topHubEntityIds,
        graphProjectionId: auth.projectionId,
        measurements: [
          {
            metric: 'herfindahl_C',
            value: auth.herfindahlConcentrationC,
            unit: 'ratio',
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'herfindahl_concentration_index',
          },
          {
            metric: 'effective_hubs_1_over_C',
            value: auth.effectiveHubsCount,
            unit: 'hubs',
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'herfindahl_concentration_index',
          },
        ],
        executionStatus: auth.isComplete ? 'applicable_and_executed' : 'partially_executed',
        unresolvedConditions: [auth.shareDefinitionCalibrationStatus],
        rationale: `${auth.scope}: C=${auth.herfindahlConcentrationC}, effectiveHubs=${auth.effectiveHubsCount} (concentration neutrality preserved).`,
        subjectKey: auth.scope,
      })
    );
  }

  // S03 findings (counterfactual critical dependencies + collective cores)
  for (const cd of s03ToS06.criticalDependencies) {
    findings.push(
      makeStructuralFinding({
        chartVersion,
        structuralDimension: 'S03',
        findingType: 'critical_dependency',
        analyticalScope: `${cd.subjectEntityId}->${cd.criticalTargetEntityId}`,
        methodology: 'counterfactual_structural_delta',
        primaryEntities: [cd.criticalTargetEntityId],
        relatedEntities: [cd.subjectEntityId, ...cd.affectedDownstreamEntities],
        graphProjectionId: cd.projectionId,
        measurements: [
          {
            metric: 'counterfactual_reachability_drop',
            value: cd.counterfactualReachabilityDrop,
            unit: 'nodes',
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'counterfactual_structural_delta',
          },
          {
            metric: 'is_mandatory_dominator',
            value: cd.isMandatoryDominator,
            unit: null,
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'graph_dominator_analysis',
          },
        ],
        criticalDependencies: [cd.dependencyClass],
        executionStatus: cd.targetConditionUncertaintyPreserved
          ? 'partially_executed'
          : 'applicable_and_executed',
        unresolvedConditions: cd.targetConditionUncertaintyPreserved ? [cd.targetConditionStatus] : [],
        rationale: `${cd.criticalTargetEntityId} (${cd.dependencyClass}) counterfactual drop=${cd.counterfactualReachabilityDrop}; ${cd.centralityRankNote}.`,
        subjectKey: cd.recordId,
      })
    );
  }
  for (const core of collectiveCores) {
    findings.push(
      makeStructuralFinding({
        chartVersion,
        structuralDimension: 'S03',
        findingType: 'collective_planetary_core',
        analyticalScope: core.coreType,
        methodology: 'tarjan_scc_cycle_safeguard',
        primaryEntities: core.memberEntities,
        relatedEntities: core.externalInboundDependents,
        graphProjectionId: 'dispositor',
        measurements: [
          {
            metric: 'core_member_count',
            value: core.memberEntities.length,
            unit: 'planets',
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'S03',
          },
        ],
        executionStatus: 'unresolved',
        unresolvedConditions: ['zero_recursive_strength_amplification'],
        rationale: core.conditionSummary,
        subjectKey: core.coreId,
      })
    );
  }

  // S04 findings (6 bottleneck classifications)
  for (const b of s03ToS06.bottlenecks) {
    findings.push(
      makeStructuralFinding({
        chartVersion,
        structuralDimension: 'S04',
        findingType: `bottleneck_${b.bottleneckType}`,
        analyticalScope: b.targetEntityId,
        methodology: K06_DIMENSION_CATALOG.S04.specSection,
        primaryEntities: b.limitingNodeEntityId ? [b.targetEntityId, b.limitingNodeEntityId] : [b.targetEntityId],
        relatedEntities: b.downstreamExposure,
        graphProjectionId: b.bottleneckType === 'dispositional' ? 'dispositor' : 'cross_projection',
        interactionRefs: b.applicableModifications,
        measurements: [
          {
            metric: 'downstream_exposure_count',
            value: b.downstreamExposure.length,
            unit: 'entities',
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'S04',
          },
        ],
        supportingPathways: b.upstreamStrengths,
        constrainingPathways: [b.limitingFactor],
        alternativePathways: b.alternativePathways,
        executionStatus: b.executionStatus,
        unresolvedConditions: b.uncertaintyPreserved ? ['uncertainty_or_cycle_preserved'] : [],
        rationale: `${b.bottleneckType}: ${b.limitingFactor}`,
        subjectKey: b.bottleneckId,
      })
    );
  }

  // S05 findings (6 resilience domains)
  for (const res of s03ToS06.domainResilience) {
    findings.push(
      makeStructuralFinding({
        chartVersion,
        structuralDimension: 'S05',
        findingType: 'structural_resilience',
        analyticalScope: `domain:${res.domain}`,
        methodology: K06_DIMENSION_CATALOG.S05.specSection,
        primaryEntities: [`domain:${res.domain}`],
        graphProjectionId: 'cross_projection',
        measurements: [
          {
            metric: 'redundancy_path_count',
            value: res.redundancyCount,
            unit: 'paths',
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'S05',
          },
        ],
        supportingPathways: res.supportingPathways,
        constrainingPathways: res.constrainingPathwaysPreserved,
        alternativePathways: res.compensationDetails,
        executionStatus: 'applicable_categorical_only',
        rationale: `${res.domain} resilience=${res.resilienceAssessment}; constraints never erased.`,
        subjectKey: res.domain,
      })
    );
  }

  // S06 findings (disjoint redundancy pathways)
  for (const red of s03ToS06.redundancyPathways) {
    findings.push(
      makeStructuralFinding({
        chartVersion,
        structuralDimension: 'S06',
        findingType: 'redundancy_pathway',
        analyticalScope: `${red.sourceEntityId}->${red.targetEntityId}`,
        methodology: 'independent_path_counting',
        primaryEntities: [red.sourceEntityId, red.targetEntityId],
        graphProjectionId: red.projectionId,
        measurements: [
          {
            metric: 'vertex_disjoint_path_count',
            value: red.vertexDisjointPathCount,
            unit: 'paths',
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'independent_path_counting',
          },
          {
            metric: 'edge_disjoint_path_count',
            value: red.edgeDisjointPathCount,
            unit: 'paths',
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'independent_path_counting',
          },
        ],
        alternativePathways: red.representativePaths.map((p) => p.join(' -> ')),
        executionStatus: 'applicable_and_executed',
        rationale: `${red.sourceEntityId} -> ${red.targetEntityId} (${red.classification}, sharedOverlap=${red.sharedLineageOverlapDetected}).`,
        subjectKey: `${red.projectionId}:${red.sourceEntityId}:${red.targetEntityId}`,
      })
    );
  }

  // S07 finding (Foundational Integrity Profile)
  findings.push(
    makeStructuralFinding({
      chartVersion,
      structuralDimension: 'S07',
      findingType: 'foundational_structural_profile',
      analyticalScope: 'natal_foundation_asc_moon_sun',
      methodology: K06_DIMENSION_CATALOG.S07.specSection,
      primaryEntities: ['ascendant:Ascendant', 'planet:Moon', 'planet:Sun'],
      graphProjectionId: 'foundational_support',
      measurements: [
        {
          metric: 'ahi_computed',
          value: foundationalProfile.ahiComputed,
          unit: null,
          calibrationStatus: 'unresolved',
          modelRef: 'S07',
        },
      ],
      supportingPathways: Object.values(foundationalProfile.components).flatMap((c) => c.supportingPathways),
      constrainingPathways: Object.values(foundationalProfile.components).flatMap((c) => c.constrainingPathways),
      executionStatus: 'applicable_categorical_only',
      rationale: foundationalProfile.overallFoundationalPattern,
      subjectKey: 'foundational_profile',
    })
  );

  // S08 findings (12 Houses + Directional HIM summary)
  for (const hRec of houseArchitecture.houseRecords) {
    findings.push(
      makeStructuralFinding({
        chartVersion,
        structuralDimension: 'S08',
        findingType: 'house_structural_record',
        analyticalScope: `H${hRec.houseNumber}`,
        methodology: K06_DIMENSION_CATALOG.S08.specSection,
        primaryEntities: [hRec.houseEntityId, ...(hRec.bhaveshaSubject ? [`planet:${hRec.bhaveshaSubject}`] : [])],
        relatedEntities: hRec.occupants,
        graphProjectionId: 'house_governance',
        evidenceRefs: hRec.facets.capacity.evidenceRefs,
        measurements: [
          {
            metric: 'occupant_count',
            value: hRec.occupants.length,
            unit: 'planets',
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'S08',
          },
          {
            metric: 'bhsi_bvi_computed',
            value: false,
            unit: null,
            calibrationStatus: 'unresolved',
            modelRef: 'S08',
          },
        ],
        supportingPathways: hRec.supportingPathways,
        constrainingPathways: hRec.constrainingPathways,
        executionStatus: hRec.facets.capacity.status,
        rationale: `H${hRec.houseNumber} (${hRec.signName ?? '?'}, lord=${hRec.bhaveshaSubject ?? '?'}): ${hRec.facets.capacity.summary} | ${hRec.facets.integrity.summary}`,
        subjectKey: hRec.houseEntityId,
      })
    );
  }
  findings.push(
    makeStructuralFinding({
      chartVersion,
      structuralDimension: 'S08',
      findingType: 'house_interconnection_matrix',
      analyticalScope: '12x12_directional_matrix',
      methodology: K06_DIMENSION_CATALOG.S08.specSection,
      primaryEntities: houseArchitecture.houseRecords.map((h) => h.houseEntityId),
      graphProjectionId: 'domain_influence',
      measurements: [
        {
          metric: 'non_zero_directed_house_edges',
          value: houseArchitecture.houseInterconnectionMatrix.nonZeroEdgeCount,
          unit: 'edges',
          calibrationStatus: 'mathematical_invariant',
          modelRef: 'S08',
        },
      ],
      executionStatus: 'applicable_and_executed',
      rationale: `12x12 directional HIM preserves directed occupation, aspect, exchange, shared lordship, and configuration links (${houseArchitecture.houseInterconnectionMatrix.nonZeroEdgeCount}/144 directed cells active).`,
      subjectKey: 'him_12x12',
    })
  );

  // S09 finding (Configuration Architecture & Yoga clusters)
  findings.push(
    makeStructuralFinding({
      chartVersion,
      structuralDimension: 'S09',
      findingType: 'configuration_architecture',
      analyticalScope: 'yoga_clusters_and_dosha_network',
      methodology: K06_DIMENSION_CATALOG.S09.specSection,
      primaryEntities: configurationArchitecture.qualifiedConfigurations.map((q) => q.configurationEntityId),
      graphProjectionId: 'configuration_dependency',
      measurements: [
        {
          metric: 'qualified_configurations',
          value: configurationArchitecture.qualifiedConfigurations.length,
          unit: 'count',
          calibrationStatus: 'mathematical_invariant',
          modelRef: 'S09',
        },
        {
          metric: 'excluded_invalid_configurations',
          value: configurationArchitecture.excludedInvalidConfigurationIds.length,
          unit: 'count',
          calibrationStatus: 'mathematical_invariant',
          modelRef: 'S09',
        },
      ],
      executionStatus: 'applicable_categorical_only',
      rationale: `${configurationArchitecture.qualifiedConfigurations.length} I01-qualified configurations grouped into ${configurationArchitecture.yogaClusters.length} cluster(s); ${configurationArchitecture.excludedInvalidConfigurationIds.length} failed-I01 configuration(s) excluded.`,
      subjectKey: 'config_architecture',
    })
  );

  // S10 & S11 summaries
  findings.push(
    makeStructuralFinding({
      chartVersion,
      structuralDimension: 'S10',
      findingType: 'structural_reinforcement_summary',
      analyticalScope: 'proposition_scoped_reinforcement',
      methodology: K06_DIMENSION_CATALOG.S10.specSection,
      primaryEntities: Array.from(new Set(s10ToS13.reinforcementRecords.map((r) => r.targetEntityId))),
      graphProjectionId: 'cross_projection',
      measurements: [
        {
          metric: 'reinforcement_records_count',
          value: s10ToS13.reinforcementRecords.length,
          unit: 'records',
          calibrationStatus: 'mathematical_invariant',
          modelRef: 'S10',
        },
      ],
      executionStatus: 'applicable_categorical_only',
      rationale: `${s10ToS13.reinforcementRecords.length} proposition-scoped reinforcement record(s) with cross-domain conflation blocked.`,
      subjectKey: 's10_summary',
    }),
    makeStructuralFinding({
      chartVersion,
      structuralDimension: 'S11',
      findingType: 'structural_constraint_summary',
      analyticalScope: 'scoped_constraints_non_cascading',
      methodology: K06_DIMENSION_CATALOG.S11.specSection,
      primaryEntities: Array.from(new Set(s10ToS13.constraints.map((c) => c.targetEntityId))),
      graphProjectionId: 'cross_projection',
      measurements: [
        {
          metric: 'constraint_records_count',
          value: s10ToS13.constraints.length,
          unit: 'records',
          calibrationStatus: 'mathematical_invariant',
          modelRef: 'S11',
        },
      ],
      executionStatus: 'applicable_categorical_only',
      rationale: `${s10ToS13.constraints.length} scoped constraint record(s); automatic negative cascading blocked.`,
      subjectKey: 's11_summary',
    })
  );

  // S12 findings (Structural Balance & Polarisation)
  for (const bp of s10ToS13.structuralBalanceProfiles) {
    findings.push(
      makeStructuralFinding({
        chartVersion,
        structuralDimension: 'S12',
        findingType: 'structural_balance_polarisation',
        analyticalScope: bp.metricLabel,
        methodology: 'distribution_statistics',
        primaryEntities: ['chart:house_distribution'],
        graphProjectionId: 'domain_influence',
        measurements: [
          {
            metric: 'mean',
            value: bp.mean,
            unit: null,
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'distribution_statistics',
          },
          {
            metric: 'population_sd',
            value: bp.populationSd,
            unit: null,
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'distribution_statistics',
          },
          {
            metric: 'shannon_entropy',
            value: bp.shannonEntropy,
            unit: 'nats',
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'distribution_statistics',
          },
        ],
        executionStatus: 'applicable_and_executed',
        rationale: `${bp.metricLabel}: mean=${bp.mean}, SD=${bp.populationSd}, class=${bp.polarisationClassification} (balance != favourability).`,
        subjectKey: bp.metricLabel,
      })
    );
  }

  // S13 finding (Cross-Divisional Architecture Matrix)
  findings.push(
    makeStructuralFinding({
      chartVersion,
      structuralDimension: 'S13',
      findingType: 'cross_varga_architecture',
      analyticalScope: `frames:${s10ToS13.divisionalArchitecture.framesEvaluated.join(',')}`,
      methodology: K06_DIMENSION_CATALOG.S13.specSection,
      primaryEntities: Object.keys(s10ToS13.divisionalArchitecture.matrixByPlanet).map((p) => `planet:${p}`),
      graphProjectionId: 'cross_projection',
      measurements: [
        {
          metric: 'frames_evaluated',
          value: s10ToS13.divisionalArchitecture.framesEvaluated.length,
          unit: 'frames',
          calibrationStatus: 'mathematical_invariant',
          modelRef: 'S13',
        },
        {
          metric: 'divisional_contrasts_count',
          value: s10ToS13.divisionalArchitecture.divisionalContrasts.length,
          unit: 'contrasts',
          calibrationStatus: 'mathematical_invariant',
          modelRef: 'S13',
        },
      ],
      executionStatus: 'applicable_categorical_only',
      rationale: `Evaluated ${s10ToS13.divisionalArchitecture.framesEvaluated.length} isolated Varga frame(s) with ${s10ToS13.divisionalArchitecture.divisionalContrasts.length} material contrast(s) preserved without equal voting.`,
      subjectKey: 's13_cross_varga',
    })
  );

  // S14 finding (Life Domain Interdependence Map)
  findings.push(
    makeStructuralFinding({
      chartVersion,
      structuralDimension: 'S14',
      findingType: 'life_domain_interdependence_map',
      analyticalScope: '6_domains_15_pairs',
      methodology: K06_DIMENSION_CATALOG.S14.specSection,
      primaryEntities: Object.keys(domainMap.domains).map((d) => `domain:${d}`),
      graphProjectionId: 'domain_influence',
      measurements: [
        {
          metric: 'non_zero_domain_overlaps',
          value: domainMap.overlaps.filter((o) => o.jaccardOverlapIndex > 0).length,
          unit: 'pairs',
          calibrationStatus: 'mathematical_invariant',
          modelRef: 'S14',
        },
      ],
      executionStatus: 'applicable_and_executed',
      rationale: `Mapped shared Bhavesha lords, configurations, and dependencies across 6 life domains (causalClaimMade=false).`,
      subjectKey: 's14_domain_map',
    })
  );

  // S15 findings (4-layer structural sensitivity scenarios)
  for (const scen of sensitivity.scenarios) {
    findings.push(
      makeStructuralFinding({
        chartVersion,
        structuralDimension: 'S15',
        findingType: 'structural_sensitivity_scenario',
        analyticalScope: scen.scenarioId,
        methodology: K06_DIMENSION_CATALOG.S15.specSection,
        primaryEntities: ['ascendant:Ascendant', 'planet:Moon'],
        graphProjectionId: 'dispositor',
        measurements: [
          {
            metric: 'classification_changes_count',
            value: scen.classificationChanges.length,
            unit: 'changes',
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'S15',
          },
          {
            metric: 'structural_graph_changes_count',
            value: scen.structuralChanges.filter((s) => s.changed).length,
            unit: 'changes',
            calibrationStatus: 'mathematical_invariant',
            modelRef: 'S15',
          },
        ],
        sensitivityRefs: sensitivity.sandhiBoundaryEntities,
        executionStatus: 'applicable_and_executed',
        birthTimeSensitive: true,
        sandhiOrBoundaryRisk: sensitivity.sandhiBoundaryEntities.length > 0,
        rationale: scen.analyticalImpactSummary,
        subjectKey: scen.scenarioId,
      })
    );
  }

  // S16 findings (12 emergent whole-chart patterns)
  const activePatterns = emergentPatterns.filter((p) => p.active);
  findings.push(
    makeStructuralFinding({
      chartVersion,
      structuralDimension: 'S16',
      findingType: 'emergent_structural_patterns',
      analyticalScope: 'whole_chart_architecture',
      methodology: K06_DIMENSION_CATALOG.S16.specSection,
      primaryEntities: Array.from(new Set(activePatterns.flatMap((p) => p.primaryEntities))),
      graphProjectionId: 'cross_projection',
      measurements: [
        {
          metric: 'active_pattern_count',
          value: activePatterns.length,
          unit: 'patterns',
          calibrationStatus: 'uncalibrated_synthetic_only',
          modelRef: 'S16',
        },
      ],
      executionStatus: 'applicable_categorical_only',
      rationale: `Active emergent structural patterns (non-exclusive, non-predictive): [${activePatterns.map((p) => p.patternId).join(', ')}].`,
      subjectKey: 's16_emergent',
    })
  );

  findings.sort(
    (a, b) =>
      a.structuralDimension.localeCompare(b.structuralDimension) ||
      a.id.localeCompare(b.id)
  );

  // 6. Build Compact Focused Consumption View
  const focusedConsumption: K06FocusedConsumptionView = {
    schemaVersion: K06_NSS_SCHEMA_VERSION,
    engineVersion: K06_ENGINE_VERSION,
    chartIdHash,
    activePatternIds: activePatterns.map((p) => p.patternId),
    topCriticalDependencies: [...s03ToS06.criticalDependencies]
      .sort((a, b) => b.counterfactualReachabilityDrop - a.counterfactualReachabilityDrop)
      .slice(0, 6)
      .map((cd) => ({
        subjectEntityId: cd.subjectEntityId,
        criticalTargetEntityId: cd.criticalTargetEntityId,
        counterfactualReachabilityDrop: cd.counterfactualReachabilityDrop,
        dependencyClass: cd.dependencyClass,
      })),
    collectiveCoreIds: collectiveCores.map((c) => c.coreId),
    authorityHerfindahlSummary: authorityDistribution.map((a) => ({
      scope: a.scope,
      herfindahlConcentrationC: a.herfindahlConcentrationC,
      effectiveHubsCount: a.effectiveHubsCount,
    })),
    topConnectedHouses: houseArchitecture.houseInterconnectionMatrix.topConnectedHouses.slice(0, 5),
    qualifiedConfigurationCount: configurationArchitecture.qualifiedConfigurations.length,
    excludedConfigurationCount: configurationArchitecture.excludedInvalidConfigurationIds.length,
    sensitivityChangesDetectedCount: sensitivity.scenarios.reduce(
      (sum, s) => sum + s.classificationChanges.length + s.structuralChanges.filter((c) => c.changed).length,
      0
    ),
    empiricalStatus: 'not_validated',
  };

  return {
    engineVersion: K06_ENGINE_VERSION,
    nssSchemaVersion: K06_NSS_SCHEMA_VERSION,
    sourceInputFingerprint,
    chartIdHash,
    generatedAtUtc: new Date().toISOString(),
    projections,
    findings,
    natalStructuralSignature,
    competingAxesForK07: s10ToS13.competingAxesForK07,
    focusedConsumption,
    epistemicGuarantees: {
      mutatedK01Repository: false,
      mutatedK02State: false,
      mutatedK03Authority: false,
      mutatedK04Relational: false,
      mutatedK05Interaction: false,
      heterogeneousCentralityForbidden: true,
      weakestLinkAssumed: false,
      arbitraryWeightsOrCompositeIndicesComputed: false,
      compositeIndicesDeferred: ['PHI', 'AHI', 'BHSI', 'BVI', 'YSI', 'DSI'],
      empiricalStatus: 'not_validated',
    },
    countsSummary: {
      totalFindings: findings.length,
      totalProjections: Object.keys(projections).length,
      activeEmergentPatterns: activePatterns.length,
      collectiveCores: collectiveCores.length,
      criticalDependencies: s03ToS06.criticalDependencies.length,
      bottlenecks: s03ToS06.bottlenecks.length,
      qualifiedConfigurations: configurationArchitecture.qualifiedConfigurations.length,
      excludedInvalidConfigurations: configurationArchitecture.excludedInvalidConfigurationIds.length,
    },
    empiricalStatus: 'not_validated',
  };
}
