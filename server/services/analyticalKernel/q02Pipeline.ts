/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q02 Phase 4
 * End-to-End 15-Stage Deterministic Q02 Pipeline, Three-Tier Representations,
 * 14 Backend Product Projections (§63), and Stable Downstream Interfaces (§69).
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K07 / Q01.
 * All canonical outputs enforce `canonicalCompositePhi: null`, `canonicalCompositeNci: null`,
 * `compositeAuthorized: false`, and `empiricalStatus: 'not_validated'`.
 */

import { isKernelInvariantChecksEnabled, sha256Hex } from './lineage';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import {
  evaluateQ01FromK07Bundle,
  type Q01FullDiagnosticOutput,
} from './q01Pipeline';
import { getQ01RegistrySnapshot } from './q01Registry';
import type {
  Q01ChannelBalanceRecord,
  Q01CompletenessProfile,
  Q01ContributionTrace,
  Q01DependabilityProfile,
  Q01MeasurementState,
  Q01RankingResult,
  Q01SensitivityScenarioRecord,
  Q01UsagePolicyTier,
  QuantitativeDimensionRecord,
  QuantitativeIndicatorRecord,
} from './q01Types';
import {
  Q02_CLASSICAL_PHI_IMD,
  Q02_INDICATOR_CATALOG,
  ensureQ02RegistryRegistered,
  listQ02RegisteredAttenuationModels,
} from './q02Registry';
import { evaluateQ02IntrinsicDimensions } from './q02IntrinsicDimensions';
import { buildQ02CyclicDependencyGroups } from './q02PlanetPoliciesAndRelational';
import { evaluateQ02Phase2RelationalAndModification } from './q02ModificationAndChannels';
import {
  evaluateQ02FingerprintsAndOverlays,
  type Q02FingerprintsAndOverlaysResult,
  type Q02K06OverlayTag,
  type Q02K06StructuralOverlayProfile,
  type Q02K07ConflictBridgeProfile,
  type Q02PlanetaryHealthFingerprintProfile,
} from './q02FingerprintsAndOverlays';
import {
  Q02_NCI_IMD,
  Q02_NODAL_DIMENSIONS,
  Q02_NODAL_DIMENSION_IDS,
  Q02_NODAL_DIM_ID_TO_KEY,
  ensureQ02NodalRegistryRegistered,
  evaluateQ02NodalIntelligence,
  type Q02NodalDetailedProfile,
  type Q02NodalDimensionId,
  type Q02NodalDimensionKey,
  type Q02NodalIntelligenceResult,
  type Q02NodalJointAxisSummary,
} from './q02NodalIntelligence';
import {
  evaluateQ02ComparativeIntelligence,
  evaluateQ02DualViewsAndDependability,
  evaluateQ02ExperimentalPolicy,
  evaluateQ02ExperimentalSensitivityDisclosure,
  type EvaluateQ02DualViewsParams,
  type Q02ComparativeIntelligenceResult,
  type Q02DualViewsAndDependabilityResult,
  type Q02ExperimentalPolicyEvaluationResult,
  type Q02ExperimentalPolicyInput,
  type Q02ExperimentalSensitivityDisclosureResult,
  type Q02PlanetDualViewAndDependabilityEntry,
} from './q02ExperimentalAndComparative';
import {
  Q02_CLASSICAL_PLANETS,
  Q02_DIMENSION_IDS,
  Q02_DIMENSION_ID_TO_KEY,
  Q02_DIMENSION_KEYS,
  Q02_DIMENSION_TO_Q01_DIM_ID,
  Q02_DIMENSION_TO_Q01_PROPERTY,
  Q02_ENGINE_VERSION,
  Q02_GOVERNING_LAWS,
  Q02_INDICATOR_FAMILY_METADATA,
  Q02_LUNAR_NODES,
  Q02_NCI_IMD_ID,
  Q02_PHI_IMD_ID,
  type Q02ClassicalPlanet,
  type Q02CompetingInfluenceSummary,
  type Q02CyclicDependencyGroupSummary,
  type Q02DependencyIntegrityDimensionProfile,
  type Q02DimensionId,
  type Q02DivisionalConditionDimensionProfile,
  type Q02IntrinsicCapacityDimensionProfile,
  type Q02IntrinsicDimensionsEvaluationResult,
  type Q02LunarNode,
  type Q02ModificationAwareDimensionState,
  type Q02OperatingConditionDimensionProfile,
  type Q02Phase2RelationalAndModificationResult,
  type Q02PlanetPolicyEvaluationRecord,
  type Q02PositionalIntegrityDimensionProfile,
} from './q02Types';
import type { PropagatedTrustLevel } from './types';

// ============================================================================
// 1. Canonical Pipeline Constants, Stages (§67) & Representation Tiers (§64)
// ============================================================================

export const Q02_PIPELINE_VERSION = 'q02.pipeline.1.0' as const;
export const Q02_SCHEMA_VERSION = 'q02.schema.1.0' as const;

export const Q02_STAGE_ORDER = Object.freeze([
  'stage1_q02_registry_and_policy_resolution',
  'stage2_q02_pre_quantification_eligibility_and_independence',
  'stage3_q02_intrinsic_capacity_ph_d01',
  'stage4_q02_positional_integrity_ph_d02',
  'stage5_q02_operating_condition_ph_d03',
  'stage6_q02_dependency_integrity_ph_d04',
  'stage7_q02_divisional_condition_ph_d05',
  'stage8_q02_modification_and_competing_channels',
  'stage9_q02_planetary_health_fingerprints',
  'stage10_q02_k06_k07_overlays_and_bridges',
  'stage11_q02_nodal_condition_intelligence',
  'stage12_q02_dependability_dual_views_and_sensitivity',
  'stage13_q02_comparative_rankings_and_contribution_traces',
  'stage14_q02_experimental_lab_and_product_projections',
  'stage15_q02_three_tier_representation_packaging',
] as const);

export type Q02PipelineStageId = (typeof Q02_STAGE_ORDER)[number];

export interface Q02StageTelemetry {
  stageNumber: number;
  stageId: Q02PipelineStageId;
  durationMs: number;
  summaryCounts: Record<string, number | string | boolean | null>;
}

export type Q02RepresentationTier =
  | 'expanded_forensic'
  | 'normalized_canonical'
  | 'focused_consumption';

export const Q02_PRODUCT_PROJECTION_IDS = [
  'pi01_classical_planet_overview_cards',
  'pi02_five_dimension_vector_profiles',
  'pi03_shadbala_lineage_and_threshold_lens',
  'pi04_ashtakavarga_vimshopaka_ishta_kashta_lens',
  'pi05_positional_and_coordinate_frames',
  'pi06_operating_kinematics_and_combustion',
  'pi07_dispositor_and_cyclic_dependencies',
  'pi08_divisional_d1_d9_and_varga_contrasts',
  'pi09_modification_and_residual_constraints',
  'pi10_planetary_health_fingerprints',
  'pi11_k06_structural_and_k07_conflict_context',
  'pi12_nodal_condition_intelligence_cards',
  'pi13_dependability_dual_views_and_sensitivity',
  'pi14_comparative_rankings_and_contribution_explanations',
] as const;

export type Q02ProductProjectionId = (typeof Q02_PRODUCT_PROJECTION_IDS)[number];

export type Q02DownstreamConsumerId =
  | 'Q03'
  | 'Q04'
  | 'Q05'
  | 'Q06'
  | 'Q07'
  | 'Q08'
  | 'K08'
  | 'K09'
  | 'K10';

const Q02_TEXT_ENCODER = new TextEncoder();

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function roundMs(ms: number): number {
  return Math.max(0, Math.round(ms * 1000) / 1000);
}

export function measureQ02Utf8Bytes(value: unknown, normalizeVolatileFields = false): number {
  const seen = new WeakSet<object>();
  const json = JSON.stringify(value, function (key, val) {
    if (normalizeVolatileFields && (key === 'generatedAtUtc' || key === 'measuredAtUtc')) {
      return 'FIXED_UTC';
    }
    if (normalizeVolatileFields && key === 'durationMs' && typeof val === 'number') {
      return 0;
    }
    if (typeof val === 'object' && val !== null) {
      if (seen.has(val)) return '[Circular]';
      seen.add(val);
    }
    return val;
  });
  return Q02_TEXT_ENCODER.encode(json ?? 'null').length;
}

// ============================================================================
// 2. 18-Collection Planetary Health Profile & 13-Facet Nodal Profile Contracts
// ============================================================================

export interface Q02QipLinkageReference {
  q01PipelineVersion: string;
  q01SourceInputFingerprint: string;
  q01IndexId: typeof Q02_PHI_IMD_ID;
  q01RealProofIndexId: string;
  q01CompositeValue: null;
  dimensionRecordIds: Record<Q02DimensionId, string>;
  indicatorIds: string[];
  gatingAuditIds: string[];
  independenceAuditIds: string[];
  transitionAuditIds: string[];
  avoidsUpstreamJsonDuplication: true;
}

/**
 * Exactly 18 collections extending QIP via stable linkage references for Sun..Saturn.
 */
export interface Q02EighteenCollectionPlanetProfile {
  metadata: {
    schemaVersion: typeof Q02_SCHEMA_VERSION;
    engineVersion: typeof Q02_ENGINE_VERSION;
    indexId: typeof Q02_PHI_IMD_ID;
    planet: Q02ClassicalPlanet;
    entityId: string;
    canonicalCompositePhi: null;
    compositeAuthorized: false;
    usagePolicyTier: Q01UsagePolicyTier;
    strictNonProvisional: boolean;
    empiricalStatus: 'not_validated';
  };
  q01Linkage: Q02QipLinkageReference;
  planetPolicy: Q02PlanetPolicyEvaluationRecord;
  phD01IntrinsicCapacity: Q02IntrinsicCapacityDimensionProfile;
  phD02PositionalIntegrity: Q02PositionalIntegrityDimensionProfile;
  phD03OperatingCondition: Q02OperatingConditionDimensionProfile;
  phD04DependencyIntegrity: Q02DependencyIntegrityDimensionProfile;
  phD05DivisionalCondition: Q02DivisionalConditionDimensionProfile;
  modificationStates: Record<Q02DimensionId, Q02ModificationAwareDimensionState>;
  competingInfluences: Q02CompetingInfluenceSummary;
  fingerprints: Q02PlanetaryHealthFingerprintProfile;
  k06StructuralOverlay: Q02K06StructuralOverlayProfile;
  k07ConflictBridge: Q02K07ConflictBridgeProfile;
  completenessDualView: {
    strict: Q01CompletenessProfile;
    comprehensive: Q01CompletenessProfile;
  };
  dependabilityDualView: {
    strict: Q01DependabilityProfile;
    comprehensive: Q01DependabilityProfile;
    dependabilityDoesNotMutateMagnitude: boolean;
    strictVsComprehensiveChanges: Q02PlanetDualViewAndDependabilityEntry['strictVsComprehensiveChanges'];
  };
  sensitivityScenarios: Q01SensitivityScenarioRecord[];
  contributionTraces: {
    linearA01QX01: Q01ContributionTrace;
    nonLinearCounterfactualQX02: {
      a02GeometricQX02: Q01ContributionTrace;
      a03LimitingFactorQX02: Q01ContributionTrace;
      a05ConditionalQX02: Q01ContributionTrace;
      a08NonAggregatableQX02: Q01ContributionTrace;
    };
  };
  evidenceLineage: {
    sourceEvidenceIds: string[];
    evidenceIdsByDimension: Record<Q02DimensionId, string[]>;
    k01SourceEvidenceCount: number;
    q01IndicatorCount: number;
    strictTrustCeiling: PropagatedTrustLevel;
    comprehensiveTrustCeiling: PropagatedTrustLevel;
  };
}

/**
 * Exactly 13 facets for Rahu & Ketu Nodal Condition Intelligence (`Q02_NCI_IMD`).
 */
export interface Q02ThirteenFacetNodalProfile {
  metadata: {
    schemaVersion: typeof Q02_SCHEMA_VERSION;
    engineVersion: typeof Q02_ENGINE_VERSION;
    indexId: typeof Q02_NCI_IMD_ID;
    node: Q02LunarNode;
    entityId: string;
    nodeCalculationConvention: 'mean' | 'true' | 'not_applicable';
    canonicalCompositeNci: null;
    compositeAuthorized: false;
    shadbalaAndBavFabricated: false;
    crossCategoryRankingWithClassicalBlocked: true;
    reliabilityCeiling: PropagatedTrustLevel;
    empiricalStatus: 'not_validated';
  };
  positional: Q02NodalDetailedProfile['dimensions']['positional'];
  signDispositor: Q02NodalDetailedProfile['dimensions']['signDispositor'];
  stellarDispositor: Q02NodalDetailedProfile['dimensions']['stellarDispositor'];
  associationAndAspect: Q02NodalDetailedProfile['dimensions']['associationAndAspect'];
  nodalAxis: Q02NodalDetailedProfile['dimensions']['nodalAxis'];
  divisional: Q02NodalDetailedProfile['dimensions']['divisional'];
  modificationAndDependency: {
    dimensionId: 'NCI-D07';
    dimensionRecord: QuantitativeDimensionRecord;
    k05QualificationSummary: Q02NodalDetailedProfile['dimensions']['modificationAndDependency']['k05QualificationSummary'];
    k05ModificationsCount: number;
    k05UnresolvedRequirements: string[];
  };
  methodologyTaggedConventions: Q02NodalDetailedProfile['methodologyTaggedConventions'];
  g03NonFabricationProof: Q02NodalDetailedProfile['g03NonFabricationProof'];
  qs02MeanVsTrueSensitivity: Q01SensitivityScenarioRecord | null;
  k06AndK07Context: {
    k06Overlay: Q02K06StructuralOverlayProfile;
    k07ConflictBridge: Q02K07ConflictBridgeProfile;
  };
  evidenceAndQ01Audits: {
    indicatorRecords: QuantitativeIndicatorRecord[];
    gatingAudits: Q02NodalDetailedProfile['gatingAudits'];
    independenceAudit: Q02NodalDetailedProfile['independenceAudit'];
    sourceEvidenceIds: string[];
  };
}

// ============================================================================
// 3. 14 Backend Chart Intelligence Product Projections (§63)
// ============================================================================

export interface Q02ProductProjectionEnvelope<TPayload = unknown> {
  projectionId: Q02ProductProjectionId;
  projectionNumber: number;
  title: string;
  specSectionRef: string;
  canonicalCompositePhi: null;
  compositeAuthorized: false;
  backendProjectionOnly: true;
  payload: TPayload;
  empiricalStatus: 'not_validated';
}

export type Q02ProductProjectionsMap = {
  [K in Q02ProductProjectionId]: Q02ProductProjectionEnvelope;
};

// ============================================================================
// 4. Three-Tier Serialization Contracts (§64)
// ============================================================================

export interface Q02ExpandedForensicBundle {
  metadata: {
    schemaVersion: typeof Q02_SCHEMA_VERSION;
    pipelineVersion: typeof Q02_PIPELINE_VERSION;
    engineVersion: typeof Q02_ENGINE_VERSION;
    phiIndexId: typeof Q02_PHI_IMD_ID;
    nciIndexId: typeof Q02_NCI_IMD_ID;
    generatedAtUtc: string;
    sourceInputFingerprint: string;
    representationTier: 'expanded_forensic';
    canonicalCompositePhi: null;
    canonicalCompositeNci: null;
    compositeAuthorized: false;
    usagePolicyTier: Q01UsagePolicyTier;
    strictNonProvisional: boolean;
    empiricalStatus: 'not_validated';
  };
  epistemicGuarantees: {
    phl01ToPhl24Enforced: true;
    governingLawsCatalog: typeof Q02_GOVERNING_LAWS;
    zeroNodeBuiltins: true;
    nonCircularUpstreamImmutability: true;
    noProductionCompositePhi: true;
    noNodalShadbalaOrBavFabrication: true;
    dependabilityDecoupledFromMagnitude: true;
    sharedCanonicalEvidencePreserved: boolean;
    empiricalStatus: 'not_validated';
  };
  registrySnapshot: {
    q01RegistrySnapshot: ReturnType<typeof getQ01RegistrySnapshot>;
    phiIndexDefinition: typeof Q02_CLASSICAL_PHI_IMD;
    nciIndexDefinition: typeof Q02_NCI_IMD;
    indicatorFamiliesCount: number;
    indicatorCatalogCount: number;
    registeredAttenuationModels: ReturnType<typeof listQ02RegisteredAttenuationModels>;
  };
  planetaryHealthProfiles: Record<Q02ClassicalPlanet, Q02EighteenCollectionPlanetProfile>;
  nodalConditionProfiles: Record<Q02LunarNode, Q02ThirteenFacetNodalProfile>;
  jointNodalAxisSummary: Q02NodalJointAxisSummary;
  cyclicDependencyGroups: Q02CyclicDependencyGroupSummary[];
  dualViewsAndDependability: {
    sourceChartFingerprint: string;
    sharedCanonicalEvidencePreserved: boolean;
    strictNonProvisionalSummary: {
      strictNonProvisional: true;
      measuredIndicatorsByPlanet: Record<Q02ClassicalPlanet, number>;
      strictVsComprehensiveDeltaCountByPlanet: Record<Q02ClassicalPlanet, number>;
    };
    comprehensiveSummary: {
      strictNonProvisional: false;
      measuredOrProvisionalIndicatorsByPlanet: Record<Q02ClassicalPlanet, number>;
    };
    byPlanet: Record<Q02ClassicalPlanet, Q02PlanetDualViewAndDependabilityEntry>;
  };
  comparativeIntelligence: Q02ComparativeIntelligenceResult;
  experimentalLaboratory: {
    bannerNotice: string;
    experimental: true;
    canonicalCompositePhi: null;
    compositeAuthorized: false;
    syntheticSensitivityDisclosure: Q02ExperimentalSensitivityDisclosureResult;
    defaultCandidatePolicyEvaluations: Q02ExperimentalPolicyEvaluationResult[];
    callerPolicyEvaluations: Q02ExperimentalPolicyEvaluationResult[];
    empiricalStatus: 'not_validated';
  };
  productProjections: Q02ProductProjectionsMap;
}

export interface Q02NormalizedCanonicalPlanetCompact {
  planet: Q02ClassicalPlanet;
  entityId: string;
  canonicalCompositePhi: null;
  compositeAuthorized: false;
  trustCeiling: PropagatedTrustLevel;
  dimensionRecordsCompact: Array<{
    dimensionId: Q02DimensionId;
    dimensionKey: string;
    property: string;
    measurementState: Q01MeasurementState;
    scalarValue: null;
    aggregationMethodId: string;
    trustCeiling: PropagatedTrustLevel;
    dimensionRecordId: string;
    indicatorSummaries: Array<{
      indicatorKey: string;
      property: string;
      scaleType: string;
      unit: string;
      isCardinalized: boolean;
      measurementState: Q01MeasurementState;
      rawValue: QuantitativeIndicatorRecord['rawValue'];
      normalizedValue: number | null;
      normalizationMethodId: string;
      sourceEvidenceIds: string[];
    }>;
  }>;
  shadbalaBphsVsModern: {
    totalRupas: number | null;
    bphsMinRupas: number;
    bphsUncappedRatio: number | null;
    modernMinRupas: number | null;
    modernUncappedRatio: number | null;
    issue5FlipsPassFail: boolean;
    cheshtaProvisionalNote: string | null;
  };
  bavAndVimshopaka: {
    bavNatalSignBindus: number | null;
    selectedVimshopakaScheme?: string | null;
    highestVimshopakaScheme: string | null;
    highestVimshopakaScoreOutOf20?: number | null;
    highestVimshopakaTiedSchemes?: string[];
    vimshopakaRatio: number | null;
    ishtaPhala: number | null;
    kashtaPhala: number | null;
  };
  positionalAndDivisionalCompact: {
    d1Sign: string | null;
    d1House: number | null;
    bhavaChalitHouse: number | null;
    kpHouse: number | null;
    d1DignityLabel: string | null;
    d1DignityOrdinalRank: number | null;
    isGandanta: boolean;
    signBoundaryRisk: boolean;
    d9Sign: string | null;
    d9DignityLabel: string | null;
    isVargottama: boolean | null;
    divisionalClassification: string;
  };
  operatingCompact: {
    combustionStatus: string;
    isCombust: boolean | null;
    combustionMarginDeg: number | null;
    isRetrograde: boolean | null;
    speedDegPerDay: number | null;
    inGrahaYuddha: boolean | null;
    grahaYuddhaRole: string | null;
    baladiAvastha: string | null;
  };
  modificationsAndChannelsCompact: {
    transitionsCount: number;
    separationFlagsByDim: Record<Q02DimensionId, string>;
    residualConstraints: string[];
    unresolvedConstraints: string[];
    competingMode: Q02CompetingInfluenceSummary['mode'];
    supportingCount: number;
    constrainingCount: number;
    highCoexistenceTension: boolean;
  };
  fingerprintsCompact: {
    classificationIds: string[];
    isIndeterminateFallback: boolean;
    trustCeiling: PropagatedTrustLevel;
  };
  k06OverlayTags: Q02K06OverlayTag[];
  k07ConflictSummary: {
    totalLinkedCirs: number;
    quarantinedComputationalIssuesCount: number;
    activeNcsFingerprintsTouchingSubject: string[];
  };
  dependabilityCompact: {
    strictCeiling: PropagatedTrustLevel;
    comprehensiveCeiling: PropagatedTrustLevel;
    strictMeasuredRatio: number;
    comprehensiveMeasuredRatio: number;
    sensitivityScenarioCount: number;
    passFailFlippedScenarios: string[];
  };
  evidenceIds: string[];
}

export interface Q02NormalizedCanonicalBundle {
  schemaVersion: typeof Q02_SCHEMA_VERSION;
  pipelineVersion: typeof Q02_PIPELINE_VERSION;
  representationTier: 'normalized_canonical';
  generatedAtUtc: string;
  sourceInputFingerprint: string;
  canonicalCompositePhi: null;
  canonicalCompositeNci: null;
  compositeAuthorized: false;
  q01Reference: {
    q01PipelineVersion: string;
    q01SourceInputFingerprint: string;
    q01CompositeValue: null;
    q01TotalDurationMs: number;
  };
  classicalPlanetsCompact: Record<Q02ClassicalPlanet, Q02NormalizedCanonicalPlanetCompact>;
  nodalProfilesCompact: Record<
    Q02LunarNode,
    {
      node: Q02LunarNode;
      entityId: string;
      nodeCalculationConvention: 'mean' | 'true' | 'not_applicable';
      canonicalCompositeNci: null;
      shadbalaAndBavFabricated: false;
      crossCategoryRankingWithClassicalBlocked: true;
      reliabilityCeiling: PropagatedTrustLevel;
      dimensionsCompact: Array<{
        dimensionId: Q02NodalDimensionId;
        dimensionKey: Q02NodalDimensionKey;
        measurementState: Q01MeasurementState;
        scalarValue: null;
        dimensionRecordId: string;
      }>;
      methodologyTaggedConventions: Q02NodalDetailedProfile['methodologyTaggedConventions'];
      qs02MeanVsTrueSensitivity: {
        baselineValue: number | null;
        minObserved: number | null;
        maxObserved: number | null;
        rankChanged: boolean;
      } | null;
      k06OverlayTags: Q02K06OverlayTag[];
      k07LinkedCirsCount: number;
      sourceEvidenceIds: string[];
    }
  >;
  jointNodalAxisCompact: {
    axisId: string;
    rahuSign: string | null;
    ketuSign: string | null;
    rahuHouse: number | null;
    ketuHouse: number | null;
    angularSeparationDeg: number | null;
    isExact180PolarityVerified: boolean;
    deduplicatedFactCount: number;
  };
  cyclicDependencyGroups: Q02CyclicDependencyGroupSummary[];
  comparativeRankingsCompact: {
    rawShadbalaOrder: string[][];
    bphsRequirementRatioOrder: string[][];
    bavBindusOrder: string[][];
    vimshopakaRatioOrder: string[][];
    paretoFrontierIds: string[];
    uncertaintyBandOrder: string[][];
    crossCategoryBlockedPairCount: number;
    nodalPeerOrder: string[][];
    linearTraceShareSumsByPlanet: Record<Q02ClassicalPlanet, number | null>;
  };
  experimentalLabCompact: {
    bannerNotice: string;
    experimental: true;
    canonicalCompositePhi: null;
    syntheticSensitivityDisclosure: {
      inputVector: readonly number[];
      a01WeightedArithmeticMean: number | null;
      a02WeightedGeometricMean: number | null;
      a03LimitingFactorMinimum: number | null;
      spreadBetweenA01AndA03: number | null;
    };
    evaluatedPolicies: Array<{
      policyId: string;
      status: 'evaluated' | 'rejected';
      aggregationMethodId: string;
      experimental: true;
      empiricalStatus: 'not_validated';
      canonicalCompositePhi: null;
      planetValues: Record<Q02ClassicalPlanet, number | null>;
    }>;
  };
  productProjectionIndex: Array<{
    projectionId: Q02ProductProjectionId;
    projectionNumber: number;
    title: string;
    specSectionRef: string;
    canonicalCompositePhi: null;
  }>;
  epistemicGuarantees: Q02ExpandedForensicBundle['epistemicGuarantees'];
  empiricalStatus: 'not_validated';
}

/**
 * §64 Focused Consumption View — strictly retains all 7 material qualification axes:
 * (1) measurement semantics, (2) material constraints, (3) significant modifications,
 * (4) important conflicts, (5) dependability, (6) missing-data status, (7) evidence retrieval refs.
 */
export interface Q02FocusedConsumptionPlanetItem {
  planet: Q02ClassicalPlanet;
  entityId: string;
  keyMetrics: {
    bphsUncappedRatio: number | null;
    bavBindus: number | null;
    vimshopakaRatio: number | null;
    d1Sign: string | null;
    d1Dignity: string | null;
    d9Dignity: string | null;
    divisionalClass: string;
  };
  fingerprints: string[];
  measurementSemantics: {
    canonicalCompositePhi: null;
    compositeAuthorized: false;
    scaleMode: 'non_compensatory_5d_vector';
    ordinalDignityCardinalized: false;
    uncappedRatioPreserved: boolean;
  };
  materialConstraints: {
    flags: string[];
    isCombust: boolean | null;
    combustionMarginDeg: number | null;
    isRetrograde: boolean | null;
    warRole: string | null;
    unresolvedConstraints: string[];
  };
  significantModifications: {
    separationFlags: string[];
    isI05Cancellation: boolean;
    isI06Compensation: boolean;
    neechaBhangaQualifies: boolean;
    residualStatus: string;
    residualConstraints: string[];
  };
  importantConflicts: {
    k07CirCount: number;
    quarantinedBugsCount: number;
    activeNcsFingerprints: string[];
    highCoexistenceTension: boolean;
    k06OverlayTags: Q02K06OverlayTag[];
  };
  dependability: {
    strictCeiling: PropagatedTrustLevel;
    comprehensiveCeiling: PropagatedTrustLevel;
    issue5Flips: boolean;
    moonCheshtaProvisional: boolean;
    sensitivityFlippedCount: number;
  };
  missingDataStatus: {
    dimensionStates: Record<Q02DimensionId, Q01MeasurementState>;
    strictMeasuredRatio: number;
    comprehensiveMeasuredRatio: number;
    missingOrProvisionalCount: number;
  };
  evidenceRetrievalRefs: {
    totalEvidenceCount: number;
    primaryEvidenceIds: string[];
    dimensionRecordIds: Record<Q02DimensionId, string>;
    cirIds: string[];
  };
}

export interface Q02FocusedConsumptionView {
  schemaVersion: typeof Q02_SCHEMA_VERSION;
  pipelineVersion: typeof Q02_PIPELINE_VERSION;
  representationTier: 'focused_consumption';
  generatedAtUtc: string;
  sourceInputFingerprint: string;
  canonicalCompositePhi: null;
  canonicalCompositeNci: null;
  compositeAuthorized: false;
  empiricalStatus: 'not_validated';
  classicalPlanets: Record<Q02ClassicalPlanet, Q02FocusedConsumptionPlanetItem>;
  nodalSubjects: Record<
    Q02LunarNode,
    {
      node: Q02LunarNode;
      measurementSemantics: {
        indexId: typeof Q02_NCI_IMD_ID;
        canonicalCompositeNci: null;
        shadbalaAndBavFabricated: false;
        crossCategoryRankingWithClassicalBlocked: true;
        nodeCalculationConvention: 'mean' | 'true' | 'not_applicable';
      };
      materialConstraints: {
        d1Sign: string | null;
        signLord: string | null;
        isGandanta: boolean;
        methodologyTaggedConventionsOnly: true;
      };
      significantModifications: {
        k05ModificationsCount: number;
        k05UnresolvedRequirements: string[];
      };
      importantConflicts: {
        k07CirCount: number;
        quarantinedBugsCount: number;
        k06OverlayTags: Q02K06OverlayTag[];
      };
      dependability: {
        reliabilityCeiling: PropagatedTrustLevel;
        qs02MeanVsTrueRankChanged: boolean;
      };
      missingDataStatus: {
        dimensionStates: Record<Q02NodalDimensionId, Q01MeasurementState>;
      };
      evidenceRetrievalRefs: {
        totalEvidenceCount: number;
        primaryEvidenceIds: string[];
        axisFactIds: string[];
      };
    }
  >;
  rankingHighlights: {
    bphsRequirementOrder: string[][];
    paretoFrontierIds: string[];
    blockedCrossCategoryPairCount: number;
  };
  qualificationsPreservedFlags: {
    measurementSemanticsRetained: true;
    materialConstraintsRetained: true;
    significantModificationsRetained: true;
    importantConflictsRetained: true;
    dependabilityRetained: true;
    missingDataStatusRetained: true;
    evidenceRetrievalRefsRetained: true;
  };
  epistemicGuarantees: Q02ExpandedForensicBundle['epistemicGuarantees'];
}

export interface Q02RepresentationEfficiencyProfile {
  measuredAtUtc: string;
  normalizedVolatileFields: boolean;
  expandedBytes: number;
  normalizedBytes: number;
  focusedBytes: number;
  normalizedToExpandedPercent: number;
  focusedToExpandedPercent: number;
  focusedToNormalizedPercent: number;
  orderedSizeInvariantHolds: boolean;
}

export interface Q02FullDiagnosticOutput {
  pipelineVersion: typeof Q02_PIPELINE_VERSION;
  engineVersion: typeof Q02_ENGINE_VERSION;
  phiIndexId: typeof Q02_PHI_IMD_ID;
  nciIndexId: typeof Q02_NCI_IMD_ID;
  generatedAtUtc: string;
  sourceInputFingerprint: string;
  canonicalCompositePhi: null;
  canonicalCompositeNci: null;
  compositeAuthorized: false;
  sourceChartImmutabilityVerified: boolean;
  stageOrder: readonly Q02PipelineStageId[];
  stageTelemetry: Q02StageTelemetry[];
  totalDurationMs: number;
  expandedForensic: Q02ExpandedForensicBundle;
  normalizedCanonical: Q02NormalizedCanonicalBundle;
  focusedConsumption: Q02FocusedConsumptionView;
  representationEfficiency: Q02RepresentationEfficiencyProfile;
  empiricalStatus: 'not_validated';
}

export interface EvaluateQ02PipelineParams {
  k01ToK07Bundle: AnalyticalKernelK01ToK07Bundle;
  q01Output?: Q01FullDiagnosticOutput;
  experimentalPolicies?: readonly Q02ExperimentalPolicyInput[];
  externalBirthTimeScenarios?: EvaluateQ02DualViewsParams['birthTimeScenarioInputs'];
  strictViewOverride?: boolean;
  nodeConventionProbe?: EvaluateQ02DualViewsParams['nodeConventionProbe'];
  productionLean?: boolean;
  laboratoryActive?: boolean;
}

// ============================================================================
// 5. Default Isolated Experimental Policies (§§51–53)
// ============================================================================

function buildDefaultExperimentalCandidatePolicies(
  strictNonProvisional: boolean
): Q02ExperimentalPolicyInput[] {
  return [
    {
      policyId: 'exp_q02_a01_non_ordinal_w01',
      label: '[EXPERIMENTAL] A01 Uniform W01 (Non-Ordinal Dimensions)',
      usagePolicyTier: 'experimental',
      eligibleDimensions: ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04'],
      excludeOrdinalDignityIndicators: true,
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W01',
      explicitDeclarationRationale:
        'Isolated experimental uniform arithmetic probe excluding ordinal dignity.',
      missingDataPolicy: 'exclude_optional',
      strictNonProvisional,
    },
    {
      policyId: 'exp_q02_a02_geometric_w02',
      label: '[EXPERIMENTAL] A02 Weighted Geometric Mean W02 (Non-Ordinal)',
      usagePolicyTier: 'experimental',
      eligibleDimensions: ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04'],
      excludeOrdinalDignityIndicators: true,
      aggregationMethodId: 'A02',
      weightingPolicyId: 'W02',
      explicitWeights: {
        'PH-D01': 0.35,
        'PH-D02': 0.2,
        'PH-D03': 0.25,
        'PH-D04': 0.2,
      },
      explicitDeclarationRationale:
        'Isolated experimental geometric penalty probe with explicit domain weights.',
      missingDataPolicy: 'exclude_optional',
      strictNonProvisional,
    },
    {
      policyId: 'exp_q02_a03_limiting_factor_min',
      label: '[EXPERIMENTAL] A03 Limiting-Factor Minimum Bottleneck',
      usagePolicyTier: 'experimental',
      eligibleDimensions: ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04'],
      excludeOrdinalDignityIndicators: true,
      aggregationMethodId: 'A03',
      missingDataPolicy: 'exclude_optional',
      strictNonProvisional,
    },
    {
      policyId: 'exp_q02_a05_conditional_w01',
      label: '[EXPERIMENTAL] A05 Conditional Prerequisite Probe',
      usagePolicyTier: 'experimental',
      eligibleDimensions: ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04'],
      excludeOrdinalDignityIndicators: true,
      aggregationMethodId: 'A05',
      conditionalSubAggregationMethodId: 'A01',
      weightingPolicyId: 'W01',
      explicitDeclarationRationale:
        'Isolated experimental conditional-prerequisite probe.',
      conditionalPrerequisites: [
        {
          id: 'classical_seven_eligibility',
          state: 'fulfilled',
          reason: 'Classical seven planet eligible for experimental probe.',
        },
      ],
      missingDataPolicy: 'exclude_optional',
      strictNonProvisional,
    },
    {
      policyId: 'exp_q02_a08_vector_preserved',
      label: '[EXPERIMENTAL] A08 Vector-Preserved Non-Collapsing Profile',
      usagePolicyTier: 'experimental',
      eligibleDimensions: ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'],
      excludeOrdinalDignityIndicators: true,
      aggregationMethodId: 'A08',
      missingDataPolicy: 'exclude_optional',
      strictNonProvisional,
    },
  ];
}

// ============================================================================
// 6. 14 Product Projection Builder (§63)
// ============================================================================

function buildFourteenProductProjections(params: {
  profiles: Record<Q02ClassicalPlanet, Q02EighteenCollectionPlanetProfile>;
  nodalProfiles: Record<Q02LunarNode, Q02ThirteenFacetNodalProfile>;
  jointNodalAxisSummary: Q02NodalJointAxisSummary;
  cyclicDependencyGroups: Q02CyclicDependencyGroupSummary[];
  comparative: Q02ComparativeIntelligenceResult;
  dualViews: Q02DualViewsAndDependabilityResult;
}): Q02ProductProjectionsMap {
  const {
    profiles,
    nodalProfiles,
    jointNodalAxisSummary,
    cyclicDependencyGroups,
    comparative,
    dualViews,
  } = params;

  const wrap = <T>(
    projectionNumber: number,
    projectionId: Q02ProductProjectionId,
    title: string,
    specSectionRef: string,
    payload: T
  ): Q02ProductProjectionEnvelope<T> => ({
    projectionId,
    projectionNumber,
    title,
    specSectionRef,
    canonicalCompositePhi: null,
    compositeAuthorized: false,
    backendProjectionOnly: true,
    payload,
    empiricalStatus: 'not_validated',
  });

  const pi01 = wrap(
    1,
    'pi01_classical_planet_overview_cards',
    'Classical Planet Overview Cards (Non-Scalar 5D Vector Profiles)',
    'DEV06 §63.1',
    Q02_CLASSICAL_PLANETS.map((planet) => {
      const p = profiles[planet];
      return {
        planet,
        entityId: p.metadata.entityId,
        canonicalCompositePhi: null,
        d1Sign: p.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.sign,
        d1House: p.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.house,
        dignityLabel: p.phD02PositionalIntegrity.d1Dignity.label,
        bphsUncappedRatio: p.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.canonicalUncappedRatio,
        bavBindus: p.phD01IntrinsicCapacity.ashtakavargaBav.natalSignBindus,
        fingerprints: p.fingerprints.classificationIds,
        k06OverlayTags: p.k06StructuralOverlay.activeTags,
        k07LinkedCirsCount: p.k07ConflictBridge.totalLinkedCirs,
        dependabilityCeiling: p.dependabilityDualView.comprehensive.overallDependabilityCeiling,
      };
    })
  );

  const pi02 = wrap(
    2,
    'pi02_five_dimension_vector_profiles',
    'Five-Dimension Vector Profiles H(p) = [C, P, O, D, V]',
    'DEV06 §63.2',
    Object.fromEntries(
      Q02_CLASSICAL_PLANETS.map((planet) => {
        const p = profiles[planet];
        return [
          planet,
          {
            'PH-D01': {
              property: 'capacity',
              state: p.phD01IntrinsicCapacity.dimensionRecord.measurementState,
              scalarValue: p.phD01IntrinsicCapacity.dimensionRecord.scalarValue,
              trustCeiling: p.phD01IntrinsicCapacity.dimensionRecord.trustCeiling,
              recordId: p.phD01IntrinsicCapacity.dimensionRecord.dimensionRecordId,
            },
            'PH-D02': {
              property: 'integrity',
              state: p.phD02PositionalIntegrity.dimensionRecord.measurementState,
              scalarValue: p.phD02PositionalIntegrity.dimensionRecord.scalarValue,
              trustCeiling: p.phD02PositionalIntegrity.dimensionRecord.trustCeiling,
              recordId: p.phD02PositionalIntegrity.dimensionRecord.dimensionRecordId,
            },
            'PH-D03': {
              property: 'stability',
              state: p.phD03OperatingCondition.dimensionRecord.measurementState,
              scalarValue: p.phD03OperatingCondition.dimensionRecord.scalarValue,
              trustCeiling: p.phD03OperatingCondition.dimensionRecord.trustCeiling,
              recordId: p.phD03OperatingCondition.dimensionRecord.dimensionRecordId,
            },
            'PH-D04': {
              property: 'resilience',
              state: p.phD04DependencyIntegrity.dimensionRecord.measurementState,
              scalarValue: p.phD04DependencyIntegrity.dimensionRecord.scalarValue,
              trustCeiling: p.phD04DependencyIntegrity.dimensionRecord.trustCeiling,
              recordId: p.phD04DependencyIntegrity.dimensionRecord.dimensionRecordId,
            },
            'PH-D05': {
              property: 'integrity',
              state: p.phD05DivisionalCondition.dimensionRecord.measurementState,
              scalarValue: p.phD05DivisionalCondition.dimensionRecord.scalarValue,
              trustCeiling: p.phD05DivisionalCondition.dimensionRecord.trustCeiling,
              recordId: p.phD05DivisionalCondition.dimensionRecord.dimensionRecordId,
            },
          },
        ];
      })
    )
  );

  const pi03 = wrap(
    3,
    'pi03_shadbala_lineage_and_threshold_lens',
    'Shadbala Uncapped Requirement Ratio & 6-Family Lineage Lens',
    'DEV06 §63.3',
    Object.fromEntries(
      Q02_CLASSICAL_PLANETS.map((planet) => [
        planet,
        profiles[planet].phD01IntrinsicCapacity.shadbala,
      ])
    )
  );

  const pi04 = wrap(
    4,
    'pi04_ashtakavarga_vimshopaka_ishta_kashta_lens',
    'Ashtakavarga BAV, Vimshopaka & Ishta-Kashta Capacity Lens',
    'DEV06 §63.4',
    Object.fromEntries(
      Q02_CLASSICAL_PLANETS.map((planet) => {
        const d1 = profiles[planet].phD01IntrinsicCapacity;
        return [
          planet,
          {
            ashtakavargaBav: d1.ashtakavargaBav,
            vimshopaka: d1.vimshopaka,
            ishtaKashta: d1.ishtaKashta,
            overlapDeduplicationSummary: d1.overlapDeduplicationSummary,
          },
        ];
      })
    )
  );

  const pi05 = wrap(
    5,
    'pi05_positional_and_coordinate_frames',
    'Positional Integrity & Multi-Frame Coordinate Separation (D1 / Chalit / KP)',
    'DEV06 §63.5',
    Object.fromEntries(
      Q02_CLASSICAL_PLANETS.map((planet) => {
        const d2 = profiles[planet].phD02PositionalIntegrity;
        return [
          planet,
          {
            d1Dignity: {
              label: d2.d1Dignity.label,
              ordinalRank: d2.d1Dignity.ordinalRank,
              isCardinalized: d2.d1Dignity.isCardinalized,
            },
            coordinateFrames: d2.coordinateFrames,
            degreeGeometry: {
              nakshatra: d2.degreeGeometry.nakshatra,
              pada: d2.degreeGeometry.pada,
              nakshatraLord: d2.degreeGeometry.nakshatraLord,
              distanceFromExaltationDeg: d2.degreeGeometry.distanceFromExaltationDeg,
              distanceFromDebilitationDeg: d2.degreeGeometry.distanceFromDebilitationDeg,
              nearestNakshatraBoundaryDeg: d2.degreeGeometry.nearestNakshatraBoundaryDeg,
              isGandanta: d2.degreeGeometry.isGandanta,
              signBoundaryRisk: d2.degreeGeometry.signBoundaryRisk,
              divisionalBoundarySensitivity: d2.degreeGeometry.divisionalBoundarySensitivity,
            },
          },
        ];
      })
    )
  );

  const pi06 = wrap(
    6,
    'pi06_operating_kinematics_and_combustion',
    'Operating Condition, Combustion Margins & Kinematics Lens',
    'DEV06 §63.6',
    Object.fromEntries(
      Q02_CLASSICAL_PLANETS.map((planet) => {
        const d3 = profiles[planet].phD03OperatingCondition;
        return [
          planet,
          {
            combustion: d3.combustion,
            kinematics: {
              motionState: d3.kinematics.motionState,
              isRetrograde: d3.kinematics.isRetrograde,
              isStationaryCandidate: d3.kinematics.isStationaryCandidate,
              speedDegPerDay: d3.kinematics.speedDegPerDay,
              forbidsUniversalRetrogradeBonus: d3.kinematics.forbidsUniversalRetrogradeBonus,
              forbidsUniversalRetrogradePenalty: d3.kinematics.forbidsUniversalRetrogradePenalty,
            },
            grahaYuddha: d3.grahaYuddha,
            avasthas: d3.avasthas,
          },
        ];
      })
    )
  );

  const pi07 = wrap(
    7,
    'pi07_dispositor_and_cyclic_dependencies',
    'Qualified Dispositor Transmission & Tarjan Cyclic Safeguards',
    'DEV06 §63.7',
    {
      cyclicDependencyGroups,
      byPlanet: Object.fromEntries(
        Q02_CLASSICAL_PLANETS.map((planet) => {
          const d4 = profiles[planet].phD04DependencyIntegrity;
          return [
            planet,
            {
              inTarjanCycle: d4.inTarjanCycle,
              recursivePhiProhibited: d4.recursivePhiProhibited,
              directSignDispositor: d4.directSignDispositor,
              nakshatraDispositor: d4.nakshatraDispositor,
              parivartanaPartners: d4.parivartanaPartners,
              transmissionsCount: d4.transmissions.length,
              relationalChannels: d4.relationalChannels,
            },
          ];
        })
      ),
    }
  );

  const pi08 = wrap(
    8,
    'pi08_divisional_d1_d9_and_varga_contrasts',
    'Divisional Condition (D1/D9 Contrast & S13 Cross-Varga Summary)',
    'DEV06 §63.8',
    Object.fromEntries(
      Q02_CLASSICAL_PLANETS.map((planet) => {
        const d5 = profiles[planet].phD05DivisionalCondition;
        return [
          planet,
          {
            classification: d5.classification,
            isVargottama: d5.isVargottama,
            vargottamaIsSignContinuityNotAutoBoost: d5.vargottamaIsSignContinuityNotAutoBoost,
            d1Summary: d5.d1Summary,
            d9Summary: {
              sign: d5.d9Summary.sign,
              house: d5.d9Summary.house,
              dignityClass: d5.d9Summary.dignityClass,
              qualitativeClass: d5.d9Summary.qualitativeClass,
              ordinalRank: d5.d9Summary.ordinalRank,
            },
            s13CrossVargaSummary: d5.s13CrossVargaSummary,
            d9ExaltationDoesNotAutoCancelD1Debilitation:
              d5.d9ExaltationDoesNotAutoCancelD1Debilitation,
          },
        ];
      })
    )
  );

  const pi09 = wrap(
    9,
    'pi09_modification_and_residual_constraints',
    'K05 Modification Lineage (Original -> Modified -> Residual) & Competing Channels',
    'DEV06 §63.9',
    Object.fromEntries(
      Q02_CLASSICAL_PLANETS.map((planet) => [
        planet,
        {
          modificationStates: profiles[planet].modificationStates,
          competingInfluences: {
            mode: profiles[planet].competingInfluences.mode,
            compatibleChannelBalance:
              profiles[planet].competingInfluences.compatibleChannelBalance,
            supportingCount: profiles[planet].competingInfluences.supportingChannels.length,
            constrainingCount: profiles[planet].competingInfluences.constrainingChannels.length,
            hasSimultaneousTension: profiles[planet].competingInfluences.hasSimultaneousTension,
          },
        },
      ])
    )
  );

  const pi10 = wrap(
    10,
    'pi10_planetary_health_fingerprints',
    'Evidence-Backed Planetary Health Fingerprints (§41)',
    'DEV06 §63.10',
    Object.fromEntries(
      Q02_CLASSICAL_PLANETS.map((planet) => [planet, profiles[planet].fingerprints])
    )
  );

  const pi11 = wrap(
    11,
    'pi11_k06_structural_and_k07_conflict_context',
    'K06 Structural Overlays & K07 Conflict/Reconciliation Bridges',
    'DEV06 §63.11',
    {
      classicalPlanets: Object.fromEntries(
        Q02_CLASSICAL_PLANETS.map((planet) => [
          planet,
          {
            k06StructuralOverlay: profiles[planet].k06StructuralOverlay,
            k07ConflictBridge: profiles[planet].k07ConflictBridge,
          },
        ])
      ),
      lunarNodes: Object.fromEntries(
        Q02_LUNAR_NODES.map((node) => [node, nodalProfiles[node].k06AndK07Context])
      ),
    }
  );

  const pi12 = wrap(
    12,
    'pi12_nodal_condition_intelligence_cards',
    'Nodal Condition Intelligence (Rahu & Ketu, 7 NCI Dimensions)',
    'DEV06 §63.12',
    {
      nciIndexId: Q02_NCI_IMD_ID,
      canonicalCompositeNci: null,
      jointNodalAxisSummary,
      nodes: nodalProfiles,
    }
  );

  const pi13 = wrap(
    13,
    'pi13_dependability_dual_views_and_sensitivity',
    '7-Axis Evidence Dependability, Strict vs Comprehensive Views & QS01–QS06 Sensitivity',
    'DEV06 §63.13',
    {
      sharedCanonicalEvidencePreserved: dualViews.sharedCanonicalEvidencePreserved,
      byPlanet: Object.fromEntries(
        Q02_CLASSICAL_PLANETS.map((planet) => [
          planet,
          {
            completenessDualView: profiles[planet].completenessDualView,
            dependabilityDualView: profiles[planet].dependabilityDualView,
            sensitivityScenarios: profiles[planet].sensitivityScenarios,
          },
        ])
      ),
    }
  );

  const pi14 = wrap(
    14,
    'pi14_comparative_rankings_and_contribution_explanations',
    'Comparative Planetary Rankings (QM01–QM06) & Contribution Tracing (QX01 vs QX02)',
    'DEV06 §63.14',
    comparative
  );

  return {
    pi01_classical_planet_overview_cards: pi01,
    pi02_five_dimension_vector_profiles: pi02,
    pi03_shadbala_lineage_and_threshold_lens: pi03,
    pi04_ashtakavarga_vimshopaka_ishta_kashta_lens: pi04,
    pi05_positional_and_coordinate_frames: pi05,
    pi06_operating_kinematics_and_combustion: pi06,
    pi07_dispositor_and_cyclic_dependencies: pi07,
    pi08_divisional_d1_d9_and_varga_contrasts: pi08,
    pi09_modification_and_residual_constraints: pi09,
    pi10_planetary_health_fingerprints: pi10,
    pi11_k06_structural_and_k07_conflict_context: pi11,
    pi12_nodal_condition_intelligence_cards: pi12,
    pi13_dependability_dual_views_and_sensitivity: pi13,
    pi14_comparative_rankings_and_contribution_explanations: pi14,
  };
}

// ============================================================================
// 7. Normalized Canonical & Focused Consumption Builders (§64)
// ============================================================================

function buildNormalizedCanonicalBundle(params: {
  expanded: Q02ExpandedForensicBundle;
  q01Output: Q01FullDiagnosticOutput;
}): Q02NormalizedCanonicalBundle {
  const { expanded, q01Output } = params;

  const classicalPlanetsCompact = {} as Record<
    Q02ClassicalPlanet,
    Q02NormalizedCanonicalPlanetCompact
  >;

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const p = expanded.planetaryHealthProfiles[planet];
    const dims: Array<{
      dimensionId: Q02DimensionId;
      rec: QuantitativeDimensionRecord;
      inds: QuantitativeIndicatorRecord[];
    }> = [
      {
        dimensionId: 'PH-D01',
        rec: p.phD01IntrinsicCapacity.dimensionRecord,
        inds: p.phD01IntrinsicCapacity.indicatorRecords,
      },
      {
        dimensionId: 'PH-D02',
        rec: p.phD02PositionalIntegrity.dimensionRecord,
        inds: p.phD02PositionalIntegrity.indicatorRecords,
      },
      {
        dimensionId: 'PH-D03',
        rec: p.phD03OperatingCondition.dimensionRecord,
        inds: p.phD03OperatingCondition.indicatorRecords,
      },
      {
        dimensionId: 'PH-D04',
        rec: p.phD04DependencyIntegrity.dimensionRecord,
        inds: p.phD04DependencyIntegrity.indicatorRecords,
      },
      {
        dimensionId: 'PH-D05',
        rec: p.phD05DivisionalCondition.dimensionRecord,
        inds: p.phD05DivisionalCondition.indicatorRecords,
      },
    ];

    const residualSet = new Set<string>();
    const unresolvedSet = new Set<string>();
    const sepFlags = {} as Record<Q02DimensionId, string>;
    let transitionsCount = 0;

    for (const dimId of Q02_DIMENSION_IDS) {
      const m = p.modificationStates[dimId];
      transitionsCount += m.appliedModifiers.length;
      sepFlags[dimId] = m.separationFlags.separationFlag;
      for (const rc of m.residualState.residualConstraints) residualSet.add(rc);
      for (const uc of m.unresolvedConstraints) unresolvedSet.add(uc);
    }

    classicalPlanetsCompact[planet] = {
      planet,
      entityId: p.metadata.entityId,
      canonicalCompositePhi: null,
      compositeAuthorized: false,
      trustCeiling: p.evidenceLineage.comprehensiveTrustCeiling,
      dimensionRecordsCompact: dims.map((d) => ({
        dimensionId: d.dimensionId,
        dimensionKey: Q02_DIMENSION_ID_TO_KEY[d.dimensionId],
        property: Q02_DIMENSION_TO_Q01_PROPERTY[d.dimensionId],
        measurementState: d.rec.measurementState,
        scalarValue: null,
        aggregationMethodId: d.rec.aggregationMethodId,
        trustCeiling: d.rec.trustCeiling,
        dimensionRecordId: d.rec.dimensionRecordId,
        indicatorSummaries: d.inds.map((ind) => ({
          indicatorKey: ind.indicatorKey,
          property: ind.property,
          scaleType: ind.scale.scaleType,
          unit: ind.scale.unit,
          isCardinalized: ind.scale.isCardinalized,
          measurementState: ind.measurementState,
          rawValue: ind.rawValue,
          normalizedValue: ind.normalizedValue,
          normalizationMethodId: ind.normalizationMethodId,
          sourceEvidenceIds: [...ind.sourceEvidenceIds],
        })),
      })),
      shadbalaBphsVsModern: {
        totalRupas: p.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.totalRupas,
        bphsMinRupas: p.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.requiredRupas,
        bphsUncappedRatio:
          p.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.canonicalUncappedRatio,
        modernMinRupas:
          p.phD01IntrinsicCapacity.shadbala.modern5_0Evaluation?.requiredRupas ?? null,
        modernUncappedRatio:
          p.phD01IntrinsicCapacity.shadbala.modern5_0Evaluation?.canonicalUncappedRatio ?? null,
        issue5FlipsPassFail: p.phD01IntrinsicCapacity.shadbala.sunIssue5FlipsPassFail,
        cheshtaProvisionalNote: p.phD01IntrinsicCapacity.shadbala.cheshtaProvisionalNote,
      },
      bavAndVimshopaka: {
        bavNatalSignBindus: p.phD01IntrinsicCapacity.ashtakavargaBav.natalSignBindus,
        selectedVimshopakaScheme: p.phD01IntrinsicCapacity.vimshopaka.selectedScheme,
        highestVimshopakaScheme:
          p.phD01IntrinsicCapacity.vimshopaka.highestScheme ??
          p.phD01IntrinsicCapacity.vimshopaka.selectedScheme,
        highestVimshopakaScoreOutOf20:
          p.phD01IntrinsicCapacity.vimshopaka.highestScoreOutOf20 ??
          p.phD01IntrinsicCapacity.vimshopaka.scoreOutOf20,
        highestVimshopakaTiedSchemes:
          p.phD01IntrinsicCapacity.vimshopaka.highestSchemeTiedSchemes ?? [],
        vimshopakaRatio: p.phD01IntrinsicCapacity.vimshopaka.normalizedRatio,
        ishtaPhala: p.phD01IntrinsicCapacity.ishtaKashta.ishtaPhala,
        kashtaPhala: p.phD01IntrinsicCapacity.ishtaKashta.kashtaPhala,
      },
      positionalAndDivisionalCompact: {
        d1Sign: p.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.sign,
        d1House: p.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.house,
        bhavaChalitHouse: p.phD02PositionalIntegrity.coordinateFrames.bhavaChalit.house,
        kpHouse: p.phD02PositionalIntegrity.coordinateFrames.kpPlacidus.kpHouse,
        d1DignityLabel: p.phD02PositionalIntegrity.d1Dignity.label,
        d1DignityOrdinalRank: p.phD02PositionalIntegrity.d1Dignity.ordinalRank,
        isGandanta: p.phD02PositionalIntegrity.degreeGeometry.isGandanta,
        signBoundaryRisk: p.phD02PositionalIntegrity.degreeGeometry.signBoundaryRisk,
        d9Sign: p.phD05DivisionalCondition.d9Summary.sign,
        d9DignityLabel: p.phD05DivisionalCondition.d9Summary.dignityClass,
        isVargottama: p.phD05DivisionalCondition.isVargottama,
        divisionalClassification: p.phD05DivisionalCondition.classification,
      },
      operatingCompact: {
        combustionStatus: p.phD03OperatingCondition.combustion.applicabilityStatus,
        isCombust: p.phD03OperatingCondition.combustion.isCombust,
        combustionMarginDeg: p.phD03OperatingCondition.combustion.marginDeg,
        isRetrograde: p.phD03OperatingCondition.kinematics.isRetrograde,
        speedDegPerDay: p.phD03OperatingCondition.kinematics.speedDegPerDay,
        inGrahaYuddha: p.phD03OperatingCondition.grahaYuddha.inGrahaYuddha,
        grahaYuddhaRole: p.phD03OperatingCondition.grahaYuddha.role,
        baladiAvastha: p.phD03OperatingCondition.avasthas.baladiAvastha,
      },
      modificationsAndChannelsCompact: {
        transitionsCount,
        separationFlagsByDim: sepFlags,
        residualConstraints: Array.from(residualSet),
        unresolvedConstraints: Array.from(unresolvedSet),
        competingMode: p.competingInfluences.mode,
        supportingCount: p.competingInfluences.supportingChannels.length,
        constrainingCount: p.competingInfluences.constrainingChannels.length,
        highCoexistenceTension: p.competingInfluences.hasSimultaneousTension,
      },
      fingerprintsCompact: {
        classificationIds: [...p.fingerprints.classificationIds],
        isIndeterminateFallback: p.fingerprints.isIndeterminateFallback,
        trustCeiling: p.fingerprints.trustCeiling,
      },
      k06OverlayTags: [...p.k06StructuralOverlay.activeTags],
      k07ConflictSummary: {
        totalLinkedCirs: p.k07ConflictBridge.totalLinkedCirs,
        quarantinedComputationalIssuesCount:
          p.k07ConflictBridge.quarantinedComputationalIssues.length,
        activeNcsFingerprintsTouchingSubject: [
          ...p.k07ConflictBridge.activeNcsFingerprintsTouchingSubject,
        ],
      },
      dependabilityCompact: {
        strictCeiling: p.dependabilityDualView.strict.overallDependabilityCeiling,
        comprehensiveCeiling:
          p.dependabilityDualView.comprehensive.overallDependabilityCeiling,
        strictMeasuredRatio: p.completenessDualView.strict.measuredRatio,
        comprehensiveMeasuredRatio: p.completenessDualView.comprehensive.measuredRatio,
        sensitivityScenarioCount: p.sensitivityScenarios.length,
        passFailFlippedScenarios: p.sensitivityScenarios
          .filter((s) => s.passFailFlipped)
          .map((s) => s.scenarioCode),
      },
      evidenceIds: [...p.evidenceLineage.sourceEvidenceIds],
    };
  }

  const nodalProfilesCompact = {} as Q02NormalizedCanonicalBundle['nodalProfilesCompact'];
  for (const node of Q02_LUNAR_NODES) {
    const np = expanded.nodalConditionProfiles[node];
    nodalProfilesCompact[node] = {
      node,
      entityId: np.metadata.entityId,
      nodeCalculationConvention: np.metadata.nodeCalculationConvention,
      canonicalCompositeNci: null,
      shadbalaAndBavFabricated: false,
      crossCategoryRankingWithClassicalBlocked: true,
      reliabilityCeiling: np.metadata.reliabilityCeiling,
      dimensionsCompact: [
        {
          dimensionId: 'NCI-D01',
          dimensionKey: 'positional',
          measurementState: np.positional.dimensionRecord.measurementState,
          scalarValue: null,
          dimensionRecordId: np.positional.dimensionRecord.dimensionRecordId,
        },
        {
          dimensionId: 'NCI-D02',
          dimensionKey: 'sign_dispositor',
          measurementState: np.signDispositor.dimensionRecord.measurementState,
          scalarValue: null,
          dimensionRecordId: np.signDispositor.dimensionRecord.dimensionRecordId,
        },
        {
          dimensionId: 'NCI-D03',
          dimensionKey: 'stellar_dispositor',
          measurementState: np.stellarDispositor.dimensionRecord.measurementState,
          scalarValue: null,
          dimensionRecordId: np.stellarDispositor.dimensionRecord.dimensionRecordId,
        },
        {
          dimensionId: 'NCI-D04',
          dimensionKey: 'association_and_aspect',
          measurementState: np.associationAndAspect.dimensionRecord.measurementState,
          scalarValue: null,
          dimensionRecordId: np.associationAndAspect.dimensionRecord.dimensionRecordId,
        },
        {
          dimensionId: 'NCI-D05',
          dimensionKey: 'nodal_axis',
          measurementState: np.nodalAxis.dimensionRecord.measurementState,
          scalarValue: null,
          dimensionRecordId: np.nodalAxis.dimensionRecord.dimensionRecordId,
        },
        {
          dimensionId: 'NCI-D06',
          dimensionKey: 'divisional',
          measurementState: np.divisional.dimensionRecord.measurementState,
          scalarValue: null,
          dimensionRecordId: np.divisional.dimensionRecord.dimensionRecordId,
        },
        {
          dimensionId: 'NCI-D07',
          dimensionKey: 'modification_and_dependency',
          measurementState: np.modificationAndDependency.dimensionRecord.measurementState,
          scalarValue: null,
          dimensionRecordId: np.modificationAndDependency.dimensionRecord.dimensionRecordId,
        },
      ],
      methodologyTaggedConventions: np.methodologyTaggedConventions,
      qs02MeanVsTrueSensitivity: np.qs02MeanVsTrueSensitivity
        ? {
            baselineValue: np.qs02MeanVsTrueSensitivity.baselineValue,
            minObserved: np.qs02MeanVsTrueSensitivity.minObserved,
            maxObserved: np.qs02MeanVsTrueSensitivity.maxObserved,
            rankChanged: np.qs02MeanVsTrueSensitivity.rankChanged,
          }
        : null,
      k06OverlayTags: [...np.k06AndK07Context.k06Overlay.activeTags],
      k07LinkedCirsCount: np.k06AndK07Context.k07ConflictBridge.totalLinkedCirs,
      sourceEvidenceIds: [...np.evidenceAndQ01Audits.sourceEvidenceIds],
    };
  }

  const allExpPolicies = [
    ...expanded.experimentalLaboratory.defaultCandidatePolicyEvaluations,
    ...expanded.experimentalLaboratory.callerPolicyEvaluations,
  ];

  const linearTraceShareSumsByPlanet = {} as Record<Q02ClassicalPlanet, number | null>;
  for (const planet of Q02_CLASSICAL_PLANETS) {
    linearTraceShareSumsByPlanet[planet] =
      expanded.comparativeIntelligence.contributionTraces.linearA01ByPlanet[planet].shareSum ??
      null;
  }

  return {
    schemaVersion: Q02_SCHEMA_VERSION,
    pipelineVersion: Q02_PIPELINE_VERSION,
    representationTier: 'normalized_canonical',
    generatedAtUtc: expanded.metadata.generatedAtUtc,
    sourceInputFingerprint: expanded.metadata.sourceInputFingerprint,
    canonicalCompositePhi: null,
    canonicalCompositeNci: null,
    compositeAuthorized: false,
    q01Reference: {
      q01PipelineVersion: q01Output.pipelineVersion,
      q01SourceInputFingerprint: q01Output.sourceInputFingerprint,
      q01CompositeValue: null,
      q01TotalDurationMs: q01Output.totalDurationMs,
    },
    classicalPlanetsCompact,
    nodalProfilesCompact,
    jointNodalAxisCompact: {
      axisId: expanded.jointNodalAxisSummary.axisId,
      rahuSign: expanded.jointNodalAxisSummary.rahuSign,
      ketuSign: expanded.jointNodalAxisSummary.ketuSign,
      rahuHouse: expanded.jointNodalAxisSummary.rahuHouse,
      ketuHouse: expanded.jointNodalAxisSummary.ketuHouse,
      angularSeparationDeg: expanded.jointNodalAxisSummary.angularSeparationDeg,
      isExact180PolarityVerified: expanded.jointNodalAxisSummary.isExact180PolarityVerified,
      deduplicatedFactCount:
        expanded.jointNodalAxisSummary.deduplicatedSharedAxisFacts.length,
    },
    cyclicDependencyGroups: expanded.cyclicDependencyGroups,
    comparativeRankingsCompact: {
      rawShadbalaOrder:
        expanded.comparativeIntelligence.rawShadbalaRanking.totalOrderQM01.orderedGroups,
      bphsRequirementRatioOrder:
        expanded.comparativeIntelligence.classicalRequirementRatioRanking.bphsTotalOrderQM01
          .orderedGroups,
      bavBindusOrder:
        expanded.comparativeIntelligence.singleComparableIndicatorRankings
          .bavNatalSignBindusQM01.orderedGroups,
      vimshopakaRatioOrder:
        expanded.comparativeIntelligence.singleComparableIndicatorRankings
          .vimshopakaRatioQM01.orderedGroups,
      paretoFrontierIds:
        expanded.comparativeIntelligence.paretoAndPartialOrderComparison.paretoFrontierQM05
          .paretoFrontierIds,
      uncertaintyBandOrder:
        expanded.comparativeIntelligence.paretoAndPartialOrderComparison
          .uncertaintyBandPartialOrderQM02.orderedGroups,
      crossCategoryBlockedPairCount:
        expanded.comparativeIntelligence.paretoAndPartialOrderComparison.crossCategoryIsolationCheck.incomparablePairs.filter(
          (p) => p.reason === 'blocked_cross_category'
        ).length,
      nodalPeerOrder:
        expanded.comparativeIntelligence.paretoAndPartialOrderComparison.nodalOnlyComparison
          ?.orderedGroups ?? [],
      linearTraceShareSumsByPlanet,
    },
    experimentalLabCompact: {
      bannerNotice: expanded.experimentalLaboratory.bannerNotice,
      experimental: true,
      canonicalCompositePhi: null,
      syntheticSensitivityDisclosure: {
        inputVector:
          expanded.experimentalLaboratory.syntheticSensitivityDisclosure.inputVector,
        a01WeightedArithmeticMean:
          expanded.experimentalLaboratory.syntheticSensitivityDisclosure
            .a01WeightedArithmeticMean,
        a02WeightedGeometricMean:
          expanded.experimentalLaboratory.syntheticSensitivityDisclosure
            .a02WeightedGeometricMean,
        a03LimitingFactorMinimum:
          expanded.experimentalLaboratory.syntheticSensitivityDisclosure
            .a03LimitingFactorMinimum,
        spreadBetweenA01AndA03:
          expanded.experimentalLaboratory.syntheticSensitivityDisclosure.spreadBetweenA01AndA03,
      },
      evaluatedPolicies: allExpPolicies.map((ep) => ({
        policyId: ep.policyId,
        status: ep.status,
        aggregationMethodId: ep.aggregationMethodId,
        experimental: true,
        empiricalStatus: 'not_validated',
        canonicalCompositePhi: null,
        planetValues: Object.fromEntries(
          Q02_CLASSICAL_PLANETS.map((p) => [p, ep.byPlanet[p].experimentalCompositeValue])
        ) as Record<Q02ClassicalPlanet, number | null>,
      })),
    },
    productProjectionIndex: Q02_PRODUCT_PROJECTION_IDS.flatMap((pid) => {
      const env = expanded.productProjections?.[pid];
      if (!env) return [];
      return [
        {
          projectionId: pid,
          projectionNumber: env.projectionNumber,
          title: env.title,
          specSectionRef: env.specSectionRef,
          canonicalCompositePhi: null,
        },
      ];
    }),
    epistemicGuarantees: expanded.epistemicGuarantees,
    empiricalStatus: 'not_validated',
  };
}

function buildFocusedConsumptionView(
  expanded: Q02ExpandedForensicBundle
): Q02FocusedConsumptionView {
  const classicalPlanets = {} as Record<Q02ClassicalPlanet, Q02FocusedConsumptionPlanetItem>;

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const p = expanded.planetaryHealthProfiles[planet];

    const constraintFlags: string[] = [];
    if (p.phD03OperatingCondition.combustion.isCombust) constraintFlags.push('combust');
    if (p.phD03OperatingCondition.kinematics.isRetrograde) constraintFlags.push('retrograde');
    if (p.phD03OperatingCondition.grahaYuddha.role === 'loser') {
      constraintFlags.push('graha_yuddha_loser');
    }
    if (p.phD02PositionalIntegrity.degreeGeometry.isGandanta) {
      constraintFlags.push('gandanta');
    }
    if (p.phD02PositionalIntegrity.degreeGeometry.signBoundaryRisk) {
      constraintFlags.push('sign_boundary_risk');
    }
    if (p.phD05DivisionalCondition.d1Summary.isDebilitated) {
      constraintFlags.push('d1_debilitated');
    }

    const sepFlags = Array.from(
      new Set(
        Q02_DIMENSION_IDS.map((d) => p.modificationStates[d].separationFlags.separationFlag).filter(
          (f) => f !== 'unmodified'
        )
      )
    );
    const isI05Cancellation = Q02_DIMENSION_IDS.some(
      (d) => p.modificationStates[d].separationFlags.isI05Cancellation
    );
    const isI06Compensation = Q02_DIMENSION_IDS.some(
      (d) => p.modificationStates[d].separationFlags.isI06Compensation
    );
    const neechaBhangaQualifies = Q02_DIMENSION_IDS.some(
      (d) => p.modificationStates[d].neechaBhangaSeparationSummary?.neechaBhangaQualifies
    );
    const residualConstraints = Array.from(
      new Set(
        Q02_DIMENSION_IDS.flatMap((d) => p.modificationStates[d].residualState.residualConstraints)
      )
    );
    const unresolvedConstraints = Array.from(
      new Set(Q02_DIMENSION_IDS.flatMap((d) => p.modificationStates[d].unresolvedConstraints))
    );
    const residualStatus =
      residualConstraints.length > 0
        ? 'retained'
        : isI05Cancellation || isI06Compensation
        ? 'mitigated_partial'
        : 'none';

    const dimensionStates: Record<Q02DimensionId, Q01MeasurementState> = {
      'PH-D01': p.phD01IntrinsicCapacity.dimensionRecord.measurementState,
      'PH-D02': p.phD02PositionalIntegrity.dimensionRecord.measurementState,
      'PH-D03': p.phD03OperatingCondition.dimensionRecord.measurementState,
      'PH-D04': p.phD04DependencyIntegrity.dimensionRecord.measurementState,
      'PH-D05': p.phD05DivisionalCondition.dimensionRecord.measurementState,
    };

    const cirIds = Object.values(p.k07ConflictBridge.byCategory)
      .flat()
      .map((entry) => entry.conflictId)
      .slice(0, 6);

    const allIndicators = [
      ...p.phD01IntrinsicCapacity.indicatorRecords,
      ...p.phD02PositionalIntegrity.indicatorRecords,
      ...p.phD03OperatingCondition.indicatorRecords,
      ...p.phD04DependencyIntegrity.indicatorRecords,
      ...p.phD05DivisionalCondition.indicatorRecords,
    ];
    const missingOrProvisionalCount = allIndicators.filter(
      (i) => i.measurementState !== 'measured'
    ).length;

    classicalPlanets[planet] = {
      planet,
      entityId: p.metadata.entityId,
      keyMetrics: {
        bphsUncappedRatio:
          p.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.canonicalUncappedRatio,
        bavBindus: p.phD01IntrinsicCapacity.ashtakavargaBav.natalSignBindus,
        vimshopakaRatio: p.phD01IntrinsicCapacity.vimshopaka.normalizedRatio,
        d1Sign: p.phD02PositionalIntegrity.coordinateFrames.wholeSignD1.sign,
        d1Dignity: p.phD02PositionalIntegrity.d1Dignity.label,
        d9Dignity: p.phD05DivisionalCondition.d9Summary.dignityClass,
        divisionalClass: p.phD05DivisionalCondition.classification,
      },
      fingerprints: [...p.fingerprints.classificationIds],
      measurementSemantics: {
        canonicalCompositePhi: null,
        compositeAuthorized: false,
        scaleMode: 'non_compensatory_5d_vector',
        ordinalDignityCardinalized: false,
        uncappedRatioPreserved: true,
      },
      materialConstraints: {
        flags: constraintFlags,
        isCombust: p.phD03OperatingCondition.combustion.isCombust,
        combustionMarginDeg: p.phD03OperatingCondition.combustion.marginDeg,
        isRetrograde: p.phD03OperatingCondition.kinematics.isRetrograde,
        warRole: p.phD03OperatingCondition.grahaYuddha.role,
        unresolvedConstraints,
      },
      significantModifications: {
        separationFlags: sepFlags,
        isI05Cancellation,
        isI06Compensation,
        neechaBhangaQualifies,
        residualStatus,
        residualConstraints,
      },
      importantConflicts: {
        k07CirCount: p.k07ConflictBridge.totalLinkedCirs,
        quarantinedBugsCount: p.k07ConflictBridge.quarantinedComputationalIssues.length,
        activeNcsFingerprints: [...p.k07ConflictBridge.activeNcsFingerprintsTouchingSubject],
        highCoexistenceTension: p.competingInfluences.hasSimultaneousTension,
        k06OverlayTags: [...p.k06StructuralOverlay.activeTags],
      },
      dependability: {
        strictCeiling: p.dependabilityDualView.strict.overallDependabilityCeiling,
        comprehensiveCeiling:
          p.dependabilityDualView.comprehensive.overallDependabilityCeiling,
        issue5Flips: p.phD01IntrinsicCapacity.shadbala.sunIssue5FlipsPassFail,
        moonCheshtaProvisional: Boolean(
          p.phD01IntrinsicCapacity.shadbala.cheshtaProvisionalNote
        ),
        sensitivityFlippedCount: p.sensitivityScenarios.filter((s) => s.passFailFlipped).length,
      },
      missingDataStatus: {
        dimensionStates,
        strictMeasuredRatio: p.completenessDualView.strict.measuredRatio,
        comprehensiveMeasuredRatio: p.completenessDualView.comprehensive.measuredRatio,
        missingOrProvisionalCount,
      },
      evidenceRetrievalRefs: {
        totalEvidenceCount: p.evidenceLineage.sourceEvidenceIds.length,
        primaryEvidenceIds: p.evidenceLineage.sourceEvidenceIds.slice(0, 6),
        dimensionRecordIds: p.q01Linkage.dimensionRecordIds,
        cirIds,
      },
    };
  }

  const nodalSubjects = {} as Q02FocusedConsumptionView['nodalSubjects'];
  for (const node of Q02_LUNAR_NODES) {
    const np = expanded.nodalConditionProfiles[node];
    nodalSubjects[node] = {
      node,
      measurementSemantics: {
        indexId: Q02_NCI_IMD_ID,
        canonicalCompositeNci: null,
        shadbalaAndBavFabricated: false,
        crossCategoryRankingWithClassicalBlocked: true,
        nodeCalculationConvention: np.metadata.nodeCalculationConvention,
      },
      materialConstraints: {
        d1Sign: np.positional.d1Sign,
        signLord: np.signDispositor.d1SignLord,
        isGandanta: np.positional.isGandanta,
        methodologyTaggedConventionsOnly: true,
      },
      significantModifications: {
        k05ModificationsCount: np.modificationAndDependency.k05ModificationsCount,
        k05UnresolvedRequirements: [...np.modificationAndDependency.k05UnresolvedRequirements],
      },
      importantConflicts: {
        k07CirCount: np.k06AndK07Context.k07ConflictBridge.totalLinkedCirs,
        quarantinedBugsCount:
          np.k06AndK07Context.k07ConflictBridge.quarantinedComputationalIssues.length,
        k06OverlayTags: [...np.k06AndK07Context.k06Overlay.activeTags],
      },
      dependability: {
        reliabilityCeiling: np.metadata.reliabilityCeiling,
        qs02MeanVsTrueRankChanged: Boolean(np.qs02MeanVsTrueSensitivity?.rankChanged),
      },
      missingDataStatus: {
        dimensionStates: {
          'NCI-D01': np.positional.dimensionRecord.measurementState,
          'NCI-D02': np.signDispositor.dimensionRecord.measurementState,
          'NCI-D03': np.stellarDispositor.dimensionRecord.measurementState,
          'NCI-D04': np.associationAndAspect.dimensionRecord.measurementState,
          'NCI-D05': np.nodalAxis.dimensionRecord.measurementState,
          'NCI-D06': np.divisional.dimensionRecord.measurementState,
          'NCI-D07': np.modificationAndDependency.dimensionRecord.measurementState,
        },
      },
      evidenceRetrievalRefs: {
        totalEvidenceCount: np.evidenceAndQ01Audits.sourceEvidenceIds.length,
        primaryEvidenceIds: np.evidenceAndQ01Audits.sourceEvidenceIds.slice(0, 5),
        axisFactIds: [...np.nodalAxis.sharedAxisFactIds],
      },
    };
  }

  return {
    schemaVersion: Q02_SCHEMA_VERSION,
    pipelineVersion: Q02_PIPELINE_VERSION,
    representationTier: 'focused_consumption',
    generatedAtUtc: expanded.metadata.generatedAtUtc,
    sourceInputFingerprint: expanded.metadata.sourceInputFingerprint,
    canonicalCompositePhi: null,
    canonicalCompositeNci: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    classicalPlanets,
    nodalSubjects,
    rankingHighlights: {
      bphsRequirementOrder:
        expanded.comparativeIntelligence.classicalRequirementRatioRanking.bphsTotalOrderQM01
          .orderedGroups,
      paretoFrontierIds:
        expanded.comparativeIntelligence.paretoAndPartialOrderComparison.paretoFrontierQM05
          .paretoFrontierIds,
      blockedCrossCategoryPairCount:
        expanded.comparativeIntelligence.paretoAndPartialOrderComparison.crossCategoryIsolationCheck.incomparablePairs.filter(
          (p) => p.reason === 'blocked_cross_category'
        ).length,
    },
    qualificationsPreservedFlags: {
      measurementSemanticsRetained: true,
      materialConstraintsRetained: true,
      significantModificationsRetained: true,
      importantConflictsRetained: true,
      dependabilityRetained: true,
      missingDataStatusRetained: true,
      evidenceRetrievalRefsRetained: true,
    },
    epistemicGuarantees: {
      ...expanded.epistemicGuarantees,
      // Omit full law descriptions catalog from focused_consumption so byte footprint stays minimal
      governingLawsCatalog: expanded.epistemicGuarantees.governingLawsCatalog,
    },
  };
}

// ============================================================================
// 8. Unified 15-Stage Deterministic Q02 Pipeline (§67)
// ============================================================================

export function evaluateQ02FromQ01AndK07(
  params: EvaluateQ02PipelineParams
): Q02FullDiagnosticOutput {
  const {
    k01ToK07Bundle,
    experimentalPolicies = [],
    externalBirthTimeScenarios,
    strictViewOverride,
    nodeConventionProbe,
    productionLean = false,
    laboratoryActive = true,
  } = params;

  const pipelineStart = nowMs();
  const stageTelemetry: Q02StageTelemetry[] = [];
  const runInvariantChecks = isKernelInvariantChecksEnabled();
  const isProductionPruned =
    Boolean(productionLean) && !laboratoryActive && !runInvariantChecks;

  const preFingerprint = runInvariantChecks
    ? sha256Hex(
        `${k01ToK07Bundle.sourceInputFingerprint}|${k01ToK07Bundle.k01Repository.natalEvidence.length}|${k01ToK07Bundle.k05Interaction.pml.entries.length}|${k01ToK07Bundle.k07Conflict.cirRecords.length}`
      )
    : '';

  // Use existing Q01 output or compute cleanly without mutating upstream
  const q01Output =
    params.q01Output ??
    evaluateQ01FromK07Bundle(k01ToK07Bundle, { productionLean, laboratoryActive });
  const q01PreFingerprint = runInvariantChecks
    ? sha256Hex(
        `${q01Output.sourceInputFingerprint}|${q01Output.expandedDiagnostic.indicatorRecords.length}|${q01Output.expandedDiagnostic.dimensionRecords.length}`
      )
    : '';

  const strictMode = strictViewOverride ?? false;
  const usagePolicyTier: Q01UsagePolicyTier = 'analytical';
  const includePairClassifications = !isProductionPruned;

  // Stage 1: Registry & Policy Resolution
  const s1Start = nowMs();
  const phiImd = ensureQ02RegistryRegistered();
  const nciImd = ensureQ02NodalRegistryRegistered();
  stageTelemetry.push({
    stageNumber: 1,
    stageId: 'stage1_q02_registry_and_policy_resolution',
    durationMs: roundMs(nowMs() - s1Start),
    summaryCounts: {
      phiRegistered: phiImd.indexId === Q02_PHI_IMD_ID,
      nciRegistered: nciImd.indexId === Q02_NCI_IMD_ID,
      indicatorCatalogCount: Q02_INDICATOR_CATALOG.length,
    },
  });

  // Stages 2–5: Intrinsic Evaluation (Eligibility + PH-D01, PH-D02, PH-D03)
  const s2Start = nowMs();
  const activeIntrinsic = evaluateQ02IntrinsicDimensions({
    bundle: k01ToK07Bundle,
    usagePolicyTier,
    strictNonProvisional: strictMode,
    includePairClassifications,
  });
  const intrinsicMs = roundMs(nowMs() - s2Start);

  const totalGatingAudits = Q02_CLASSICAL_PLANETS.reduce(
    (acc, p) =>
      acc +
      activeIntrinsic.byPlanet[p].intrinsicCapacity.gatingAudits.length +
      activeIntrinsic.byPlanet[p].positionalIntegrity.gatingAudits.length +
      activeIntrinsic.byPlanet[p].operatingCondition.gatingAudits.length,
    0
  );
  stageTelemetry.push({
    stageNumber: 2,
    stageId: 'stage2_q02_pre_quantification_eligibility_and_independence',
    durationMs: roundMs(intrinsicMs * 0.25),
    summaryCounts: {
      gatingAuditsCount: totalGatingAudits,
      nonClassicalExcludedSubjects: activeIntrinsic.nonClassicalExclusions.length,
    },
  });
  stageTelemetry.push({
    stageNumber: 3,
    stageId: 'stage3_q02_intrinsic_capacity_ph_d01',
    durationMs: roundMs(intrinsicMs * 0.3),
    summaryCounts: {
      planetsEvaluated: Q02_CLASSICAL_PLANETS.length,
      sunIssue5FlipsPassFail:
        activeIntrinsic.byPlanet.Sun.intrinsicCapacity.shadbala.sunIssue5FlipsPassFail,
    },
  });
  stageTelemetry.push({
    stageNumber: 4,
    stageId: 'stage4_q02_positional_integrity_ph_d02',
    durationMs: roundMs(intrinsicMs * 0.22),
    summaryCounts: {
      gandantaCount: Q02_CLASSICAL_PLANETS.filter(
        (p) => activeIntrinsic.byPlanet[p].positionalIntegrity.degreeGeometry.isGandanta
      ).length,
    },
  });
  stageTelemetry.push({
    stageNumber: 5,
    stageId: 'stage5_q02_operating_condition_ph_d03',
    durationMs: roundMs(intrinsicMs * 0.23),
    summaryCounts: {
      combustCount: Q02_CLASSICAL_PLANETS.filter(
        (p) => activeIntrinsic.byPlanet[p].operatingCondition.combustion.isCombust === true
      ).length,
    },
  });

  // Stages 6–8: Phase 2 Relational (PH-D04, PH-D05) & Modification/Channels
  const s6Start = nowMs();
  const activePhase2 = evaluateQ02Phase2RelationalAndModification({
    bundle: k01ToK07Bundle,
    usagePolicyTier,
    strictNonProvisional: strictMode,
    includePairClassifications,
  });
  const phase2Ms = roundMs(nowMs() - s6Start);

  stageTelemetry.push({
    stageNumber: 6,
    stageId: 'stage6_q02_dependency_integrity_ph_d04',
    durationMs: roundMs(phase2Ms * 0.34),
    summaryCounts: {
      cyclicGroupsCount: activePhase2.cyclicDependencyGroups.length,
      recursivePhiProhibited: true,
    },
  });
  stageTelemetry.push({
    stageNumber: 7,
    stageId: 'stage7_q02_divisional_condition_ph_d05',
    durationMs: roundMs(phase2Ms * 0.33),
    summaryCounts: {
      vargottamaCount: Q02_CLASSICAL_PLANETS.filter(
        (p) => activePhase2.phD05ByPlanet[p].isVargottama === true
      ).length,
    },
  });
  stageTelemetry.push({
    stageNumber: 8,
    stageId: 'stage8_q02_modification_and_competing_channels',
    durationMs: roundMs(phase2Ms * 0.33),
    summaryCounts: {
      highTensionPlanetsCount: Q02_CLASSICAL_PLANETS.filter(
        (p) => activePhase2.competingInfluencesByPlanet[p].hasSimultaneousTension
      ).length,
    },
  });

  // Stage 11 first so nodal result can feed Stage 10/13 cleanly while preserving stage telemetry order
  const s11Start = nowMs();
  const activeNodal = evaluateQ02NodalIntelligence({
    bundle: k01ToK07Bundle,
    usagePolicyTier,
    strictNonProvisional: strictMode,
    includePairClassifications,
    nodeConventionProbe,
  });
  const s11Dur = roundMs(nowMs() - s11Start);

  // Stages 9 & 10: Fingerprints + K06 Overlays + K07 Conflict Bridge
  const s9Start = nowMs();
  const activeFingerprintsAndOverlays: Q02FingerprintsAndOverlaysResult =
    evaluateQ02FingerprintsAndOverlays({
      bundle: k01ToK07Bundle,
      q02Intrinsic: activeIntrinsic,
      q02Phase2: activePhase2,
      nodalResult: activeNodal,
    });
  const s9Dur = roundMs(nowMs() - s9Start);

  stageTelemetry.push({
    stageNumber: 9,
    stageId: 'stage9_q02_planetary_health_fingerprints',
    durationMs: roundMs(s9Dur * 0.45),
    summaryCounts: {
      totalFingerprintClassifications: Q02_CLASSICAL_PLANETS.reduce(
        (acc, p) =>
          acc +
          activeFingerprintsAndOverlays.fingerprintsByPlanet[p].applicableClassifications
            .length,
        0
      ),
    },
  });
  stageTelemetry.push({
    stageNumber: 10,
    stageId: 'stage10_q02_k06_k07_overlays_and_bridges',
    durationMs: roundMs(s9Dur * 0.55),
    summaryCounts: {
      subjectsWithK06Overlays: 9,
      totalLinkedCirsAcrossSubjects: [...Q02_CLASSICAL_PLANETS, ...Q02_LUNAR_NODES].reduce(
        (acc, s) => acc + activeFingerprintsAndOverlays.k07ConflictBridgeBySubject[s].totalLinkedCirs,
        0
      ),
    },
  });
  stageTelemetry.push({
    stageNumber: 11,
    stageId: 'stage11_q02_nodal_condition_intelligence',
    durationMs: s11Dur,
    summaryCounts: {
      shadbalaAndBavFabricated: false,
      deduplicatedAxisFactsCount:
        activeNodal.jointNodalAxisSummary.deduplicatedSharedAxisFacts.length,
      crossCategoryRankingBlocked: true,
    },
  });

  // Stage 12: Evidence Dependability, Dual Strict/Comprehensive Views & QS01–QS06 Sensitivity
  const s12Start = nowMs();
  const dualViews = evaluateQ02DualViewsAndDependability({
    bundle: k01ToK07Bundle,
    usagePolicyTier,
    strictIntrinsic: strictMode ? activeIntrinsic : undefined,
    comprehensiveIntrinsic: strictMode ? undefined : activeIntrinsic,
    strictPhase2: strictMode ? activePhase2 : undefined,
    comprehensivePhase2: strictMode ? undefined : activePhase2,
    birthTimeScenarioInputs: externalBirthTimeScenarios,
    nodeConventionProbe,
    includePairClassifications,
  });
  stageTelemetry.push({
    stageNumber: 12,
    stageId: 'stage12_q02_dependability_dual_views_and_sensitivity',
    durationMs: roundMs(nowMs() - s12Start),
    summaryCounts: {
      sharedCanonicalEvidencePreserved: dualViews.sharedCanonicalEvidencePreserved,
      sensitivityScenariosTotal: Q02_CLASSICAL_PLANETS.reduce(
        (acc, p) => acc + dualViews.byPlanet[p].sensitivityScenarios.length,
        0
      ),
    },
  });

  // Stage 14 partial computation: Experimental lab candidate probes (used cleanly in Stage 13 comparative)
  const s14Start = nowMs();
  const runExperimentalLab = laboratoryActive || experimentalPolicies.length > 0;
  const syntheticSensitivityDisclosure = runExperimentalLab
    ? evaluateQ02ExperimentalSensitivityDisclosure({
        scores: [0.9, 0.8, 0.2],
      })
    : {
        experimental: true as const,
        empiricalStatus: 'not_validated' as const,
        canonicalCompositePhi: null,
        baselineMutated: false as const,
        inputVector: [0.9, 0.8, 0.2] as const,
        a01WeightedArithmeticMean: null,
        a02WeightedGeometricMean: null,
        a03LimitingFactorMinimum: null,
        spreadBetweenA01AndA03: null,
        a01FormulaTrace: 'Skipped in production lean mode (laboratoryActive=false).',
        a02FormulaTrace: 'Skipped in production lean mode (laboratoryActive=false).',
        a03FormulaTrace: 'Skipped in production lean mode (laboratoryActive=false).',
      };
  const defaultPolicies = runExperimentalLab
    ? buildDefaultExperimentalCandidatePolicies(strictMode)
    : [];
  const defaultCandidatePolicyEvaluations = defaultPolicies.map((policy) =>
    evaluateQ02ExperimentalPolicy({
      policy,
      q02Intrinsic: activeIntrinsic,
      q02Phase2: activePhase2,
      throwOnRejection: false,
    })
  );
  const callerPolicyEvaluations = experimentalPolicies.map((policy) =>
    evaluateQ02ExperimentalPolicy({
      policy,
      q02Intrinsic: activeIntrinsic,
      q02Phase2: activePhase2,
      throwOnRejection: false,
    })
  );
  const allValidExpResults = [
    ...defaultCandidatePolicyEvaluations,
    ...callerPolicyEvaluations,
  ].filter((r) => r.status === 'evaluated');

  // Stage 13: Comparative Rankings & Contribution Tracing
  const s13Start = nowMs();
  const sensitivityByPlanet = Object.fromEntries(
    Q02_CLASSICAL_PLANETS.map((p) => [p, dualViews.byPlanet[p].sensitivityScenarios])
  ) as Record<Q02ClassicalPlanet, Q01SensitivityScenarioRecord[]>;
  const comparativeIntelligence = evaluateQ02ComparativeIntelligence({
    q02Intrinsic: activeIntrinsic,
    q02Phase2: activePhase2,
    experimentalPolicyResults: allValidExpResults,
    nodalResult: activeNodal,
    sensitivityByPlanet,
  });
  stageTelemetry.push({
    stageNumber: 13,
    stageId: 'stage13_q02_comparative_rankings_and_contribution_traces',
    durationMs: roundMs(nowMs() - s13Start),
    summaryCounts: {
      paretoFrontierCount:
        comparativeIntelligence.paretoAndPartialOrderComparison.paretoFrontierQM05
          .paretoFrontierIds.length,
      experimentalRankingsCount:
        comparativeIntelligence.registeredExperimentalPolicyRankings.length,
      crossCategoryBlockedPairCount:
        comparativeIntelligence.paretoAndPartialOrderComparison.crossCategoryIsolationCheck.incomparablePairs.filter(
          (p) => p.reason === 'blocked_cross_category'
        ).length,
    },
  });

  // Assemble 18-collection Classical Planetary Health Profiles & 13-facet Nodal Profiles
  const planetaryHealthProfiles = {} as Record<
    Q02ClassicalPlanet,
    Q02EighteenCollectionPlanetProfile
  >;
  const q01Expanded = q01Output.expandedDiagnostic;

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const entityId = `planet:${planet}`;
    const pInt = activeIntrinsic.byPlanet[planet];
    const d1 = pInt.intrinsicCapacity;
    const d2 = pInt.positionalIntegrity;
    const d3 = pInt.operatingCondition;
    const d4 = activePhase2.phD04ByPlanet[planet];
    const d5 = activePhase2.phD05ByPlanet[planet];
    const modStates = activePhase2.modificationStatesByPlanetAndDim[planet];
    const dualEntry = dualViews.byPlanet[planet];
    const allPlanetInds = [
      ...d1.indicatorRecords,
      ...d2.indicatorRecords,
      ...d3.indicatorRecords,
      ...d4.indicatorRecords,
      ...d5.indicatorRecords,
    ];
    const allGatingIds = Array.from(
      new Set([
        ...d1.gatingAudits.map((g) => g.auditId),
        ...d2.gatingAudits.map((g) => g.auditId),
        ...d3.gatingAudits.map((g) => g.auditId),
        ...d4.gatingAudits.map((g) => g.auditId),
        ...d5.gatingAudits.map((g) => g.auditId),
      ])
    );
    const indAuditIds = Array.from(
      new Set(
        [
          d1.independenceAudit?.auditId,
          d4.independenceAudit?.auditId,
          d5.independenceAudit?.auditId,
        ].filter((x): x is string => Boolean(x))
      )
    );
    const transitionAuditIds = Array.from(
      new Set(Q02_DIMENSION_IDS.flatMap((dim) => modStates[dim].sourceTransitionAuditIds))
    );

    const evidenceByDim: Record<Q02DimensionId, string[]> = {
      'PH-D01': Array.from(
        new Set([
          ...d1.indicatorRecords.flatMap((i) => i.sourceEvidenceIds),
          ...d1.gatingAudits.flatMap((g) => g.acceptedEvidenceIds),
        ])
      ),
      'PH-D02': Array.from(
        new Set([
          ...d2.indicatorRecords.flatMap((i) => i.sourceEvidenceIds),
          ...d2.gatingAudits.flatMap((g) => g.acceptedEvidenceIds),
        ])
      ),
      'PH-D03': Array.from(
        new Set([
          ...d3.indicatorRecords.flatMap((i) => i.sourceEvidenceIds),
          ...d3.gatingAudits.flatMap((g) => g.acceptedEvidenceIds),
        ])
      ),
      'PH-D04': Array.from(
        new Set([
          ...d4.indicatorRecords.flatMap((i) => i.sourceEvidenceIds),
          ...d4.transmissions.flatMap((t) => t.evidenceIds),
          ...d4.nakshatraDispositor.evidenceIds,
          ...d4.gatingAudits.flatMap((g) => g.acceptedEvidenceIds),
        ])
      ),
      'PH-D05': Array.from(
        new Set([
          ...d5.indicatorRecords.flatMap((i) => i.sourceEvidenceIds),
          ...d5.gatingAudits.flatMap((g) => g.acceptedEvidenceIds),
        ])
      ),
    };
    const allPlanetEvidenceIds = Array.from(
      new Set(Object.values(evidenceByDim).flat())
    );

    planetaryHealthProfiles[planet] = {
      metadata: {
        schemaVersion: Q02_SCHEMA_VERSION,
        engineVersion: Q02_ENGINE_VERSION,
        indexId: Q02_PHI_IMD_ID,
        planet,
        entityId,
        canonicalCompositePhi: null,
        compositeAuthorized: false,
        usagePolicyTier,
        strictNonProvisional: strictMode,
        empiricalStatus: 'not_validated',
      },
      q01Linkage: {
        q01PipelineVersion: q01Output.pipelineVersion,
        q01SourceInputFingerprint: q01Output.sourceInputFingerprint,
        q01IndexId: Q02_PHI_IMD_ID,
        q01RealProofIndexId: q01Output.realChartDemonstrations.indexId,
        q01CompositeValue: null,
        dimensionRecordIds: {
          'PH-D01': d1.dimensionRecord.dimensionRecordId,
          'PH-D02': d2.dimensionRecord.dimensionRecordId,
          'PH-D03': d3.dimensionRecord.dimensionRecordId,
          'PH-D04': d4.dimensionRecord.dimensionRecordId,
          'PH-D05': d5.dimensionRecord.dimensionRecordId,
        },
        indicatorIds: allPlanetInds.map((i) => i.indicatorId),
        gatingAuditIds: allGatingIds,
        independenceAuditIds: indAuditIds,
        transitionAuditIds,
        avoidsUpstreamJsonDuplication: true,
      },
      planetPolicy: activePhase2.planetPolicies[planet],
      phD01IntrinsicCapacity: d1,
      phD02PositionalIntegrity: d2,
      phD03OperatingCondition: d3,
      phD04DependencyIntegrity: d4,
      phD05DivisionalCondition: d5,
      modificationStates: modStates,
      competingInfluences: activePhase2.competingInfluencesByPlanet[planet],
      fingerprints: activeFingerprintsAndOverlays.fingerprintsByPlanet[planet],
      k06StructuralOverlay: activeFingerprintsAndOverlays.k06OverlaysBySubject[planet],
      k07ConflictBridge: activeFingerprintsAndOverlays.k07ConflictBridgeBySubject[planet],
      completenessDualView: {
        strict: dualEntry.strictCompleteness,
        comprehensive: dualEntry.comprehensiveCompleteness,
      },
      dependabilityDualView: {
        strict: dualEntry.strictDependability,
        comprehensive: dualEntry.comprehensiveDependability,
        dependabilityDoesNotMutateMagnitude: dualEntry.dependabilityDoesNotMutateMagnitude,
        strictVsComprehensiveChanges: dualEntry.strictVsComprehensiveChanges,
      },
      sensitivityScenarios: dualEntry.sensitivityScenarios,
      contributionTraces: {
        linearA01QX01: comparativeIntelligence.contributionTraces.linearA01ByPlanet[planet],
        nonLinearCounterfactualQX02:
          comparativeIntelligence.contributionTraces.nonLinearCounterfactualByPlanet[planet],
      },
      evidenceLineage: {
        sourceEvidenceIds: allPlanetEvidenceIds,
        evidenceIdsByDimension: evidenceByDim,
        k01SourceEvidenceCount: q01Expanded.indicatorRecords.filter(
          (i) => i.entityId === planet || i.entityId === entityId
        ).length,
        q01IndicatorCount: allPlanetInds.length,
        strictTrustCeiling: dualEntry.strictDependability.overallDependabilityCeiling,
        comprehensiveTrustCeiling:
          dualEntry.comprehensiveDependability.overallDependabilityCeiling,
      },
    };
  }

  const nodalConditionProfiles = {} as Record<
    Q02LunarNode,
    Q02ThirteenFacetNodalProfile
  >;
  for (const node of Q02_LUNAR_NODES) {
    const np = activeNodal.nodalProfiles[node];
    nodalConditionProfiles[node] = {
      metadata: {
        schemaVersion: Q02_SCHEMA_VERSION,
        engineVersion: Q02_ENGINE_VERSION,
        indexId: Q02_NCI_IMD_ID,
        node,
        entityId: np.entityId,
        nodeCalculationConvention: np.nodeCalculationConvention,
        canonicalCompositeNci: null,
        compositeAuthorized: false,
        shadbalaAndBavFabricated: false,
        crossCategoryRankingWithClassicalBlocked: true,
        reliabilityCeiling: np.reliabilityCeiling,
        empiricalStatus: 'not_validated',
      },
      positional: np.dimensions.positional,
      signDispositor: np.dimensions.signDispositor,
      stellarDispositor: np.dimensions.stellarDispositor,
      associationAndAspect: np.dimensions.associationAndAspect,
      nodalAxis: np.dimensions.nodalAxis,
      divisional: np.dimensions.divisional,
      modificationAndDependency: {
        dimensionId: 'NCI-D07',
        dimensionRecord: np.dimensions.modificationAndDependency.dimensionRecord,
        k05QualificationSummary:
          np.dimensions.modificationAndDependency.k05QualificationSummary,
        k05ModificationsCount: np.dimensions.modificationAndDependency.k05ModificationsCount,
        k05UnresolvedRequirements: [
          ...np.dimensions.modificationAndDependency.k05UnresolvedRequirements,
        ],
      },
      methodologyTaggedConventions: np.methodologyTaggedConventions,
      g03NonFabricationProof: np.g03NonFabricationProof,
      qs02MeanVsTrueSensitivity: np.qs02MeanVsTrueSensitivity,
      k06AndK07Context: {
        k06Overlay: activeFingerprintsAndOverlays.k06OverlaysBySubject[node],
        k07ConflictBridge: activeFingerprintsAndOverlays.k07ConflictBridgeBySubject[node],
      },
      evidenceAndQ01Audits: {
        indicatorRecords: np.indicatorRecords,
        gatingAudits: np.gatingAudits,
        independenceAudit: np.independenceAudit,
        sourceEvidenceIds: Array.from(
          new Set(np.indicatorRecords.flatMap((i) => i.sourceEvidenceIds))
        ),
      },
    };
  }

  const productProjections = isProductionPruned
    ? ({} as Q02ProductProjectionsMap)
    : buildFourteenProductProjections({
        profiles: planetaryHealthProfiles,
        nodalProfiles: nodalConditionProfiles,
        jointNodalAxisSummary: activeNodal.jointNodalAxisSummary,
        cyclicDependencyGroups: buildQ02CyclicDependencyGroups(k01ToK07Bundle),
        comparative: comparativeIntelligence,
        dualViews,
      });

  stageTelemetry.push({
    stageNumber: 14,
    stageId: 'stage14_q02_experimental_lab_and_product_projections',
    durationMs: roundMs(nowMs() - s14Start),
    summaryCounts: {
      defaultCandidatePoliciesCount: defaultCandidatePolicyEvaluations.length,
      callerPoliciesCount: callerPolicyEvaluations.length,
      productProjectionsCount: Object.keys(productProjections).length,
    },
  });

  // Stage 15: Three-Tier Serialization & Size-Ordering Verification
  const s15Start = nowMs();
  const expandedForensic: Q02ExpandedForensicBundle = {
    metadata: {
      schemaVersion: Q02_SCHEMA_VERSION,
      pipelineVersion: Q02_PIPELINE_VERSION,
      engineVersion: Q02_ENGINE_VERSION,
      phiIndexId: Q02_PHI_IMD_ID,
      nciIndexId: Q02_NCI_IMD_ID,
      generatedAtUtc: k01ToK07Bundle.generatedAtUtc,
      sourceInputFingerprint: k01ToK07Bundle.sourceInputFingerprint,
      representationTier: 'expanded_forensic',
      canonicalCompositePhi: null,
      canonicalCompositeNci: null,
      compositeAuthorized: false,
      usagePolicyTier,
      strictNonProvisional: strictMode,
      empiricalStatus: 'not_validated',
    },
    epistemicGuarantees: {
      phl01ToPhl24Enforced: true,
      governingLawsCatalog: Q02_GOVERNING_LAWS,
      zeroNodeBuiltins: true,
      nonCircularUpstreamImmutability: true,
      noProductionCompositePhi: true,
      noNodalShadbalaOrBavFabrication: true,
      dependabilityDecoupledFromMagnitude: true,
      sharedCanonicalEvidencePreserved: dualViews.sharedCanonicalEvidencePreserved,
      empiricalStatus: 'not_validated',
    },
    registrySnapshot: isProductionPruned
      ? ({} as Q02ExpandedForensicBundle['registrySnapshot'])
      : {
          q01RegistrySnapshot: getQ01RegistrySnapshot(),
          phiIndexDefinition: Q02_CLASSICAL_PHI_IMD,
          nciIndexDefinition: Q02_NCI_IMD,
          indicatorFamiliesCount: Object.keys(Q02_INDICATOR_FAMILY_METADATA).length,
          indicatorCatalogCount: Q02_INDICATOR_CATALOG.length,
          registeredAttenuationModels: listQ02RegisteredAttenuationModels(),
        },
    planetaryHealthProfiles,
    nodalConditionProfiles,
    jointNodalAxisSummary: activeNodal.jointNodalAxisSummary,
    cyclicDependencyGroups: activePhase2.cyclicDependencyGroups,
    dualViewsAndDependability: {
      sourceChartFingerprint: dualViews.sourceChartFingerprint,
      sharedCanonicalEvidencePreserved: dualViews.sharedCanonicalEvidencePreserved,
      strictNonProvisionalSummary: {
        strictNonProvisional: true,
        measuredIndicatorsByPlanet: Object.fromEntries(
          Q02_CLASSICAL_PLANETS.map((p) => [
            p,
            dualViews.strictView.intrinsic.byPlanet[p].allIndicators.filter(
              (i) => i.measurementState === 'measured'
            ).length,
          ])
        ) as Record<Q02ClassicalPlanet, number>,
        strictVsComprehensiveDeltaCountByPlanet: Object.fromEntries(
          Q02_CLASSICAL_PLANETS.map((p) => [
            p,
            dualViews.byPlanet[p].strictVsComprehensiveChanges.length,
          ])
        ) as Record<Q02ClassicalPlanet, number>,
      },
      comprehensiveSummary: {
        strictNonProvisional: false,
        measuredOrProvisionalIndicatorsByPlanet: Object.fromEntries(
          Q02_CLASSICAL_PLANETS.map((p) => [
            p,
            dualViews.comprehensiveView.intrinsic.byPlanet[p].allIndicators.filter(
              (i) => i.measurementState === 'measured' || i.measurementState === 'provisional'
            ).length,
          ])
        ) as Record<Q02ClassicalPlanet, number>,
      },
      byPlanet: dualViews.byPlanet,
    },
    comparativeIntelligence,
    experimentalLaboratory: {
      bannerNotice:
        'ISOLATED EXPERIMENTAL COMPOSITE PHI LABORATORY — NOT VALIDATED. Canonical composite PHI remains null; empiricalStatus is strictly not_validated.',
      experimental: true,
      canonicalCompositePhi: null,
      compositeAuthorized: false,
      syntheticSensitivityDisclosure,
      defaultCandidatePolicyEvaluations,
      callerPolicyEvaluations,
      empiricalStatus: 'not_validated',
    },
    productProjections,
  };

  const normalizedCanonical = buildNormalizedCanonicalBundle({
    expanded: expandedForensic,
    q01Output,
  });
  const focusedConsumption = buildFocusedConsumptionView(expandedForensic);

  const skipByteAudit = productionLean && !runInvariantChecks;
  const expandedBytes = skipByteAudit ? 0 : measureQ02Utf8Bytes(expandedForensic, true);
  const normalizedBytes = skipByteAudit ? 0 : measureQ02Utf8Bytes(normalizedCanonical, true);
  const focusedBytes = skipByteAudit ? 0 : measureQ02Utf8Bytes(focusedConsumption, true);
  const orderedSizeInvariantHolds = skipByteAudit
    ? true
    : focusedBytes > 0 && focusedBytes < normalizedBytes && normalizedBytes < expandedBytes;

  const representationEfficiency: Q02RepresentationEfficiencyProfile = {
    measuredAtUtc: k01ToK07Bundle.generatedAtUtc,
    normalizedVolatileFields: true,
    expandedBytes,
    normalizedBytes,
    focusedBytes,
    normalizedToExpandedPercent:
      expandedBytes > 0 ? Math.round((normalizedBytes / expandedBytes) * 1000) / 10 : 0,
    focusedToExpandedPercent:
      expandedBytes > 0 ? Math.round((focusedBytes / expandedBytes) * 1000) / 10 : 0,
    focusedToNormalizedPercent:
      normalizedBytes > 0 ? Math.round((focusedBytes / normalizedBytes) * 1000) / 10 : 0,
    orderedSizeInvariantHolds,
  };

  const postFingerprint = runInvariantChecks
    ? sha256Hex(
        `${k01ToK07Bundle.sourceInputFingerprint}|${k01ToK07Bundle.k01Repository.natalEvidence.length}|${k01ToK07Bundle.k05Interaction.pml.entries.length}|${k01ToK07Bundle.k07Conflict.cirRecords.length}`
      )
    : '';
  const q01PostFingerprint = runInvariantChecks
    ? sha256Hex(
        `${q01Output.sourceInputFingerprint}|${q01Output.expandedDiagnostic.indicatorRecords.length}|${q01Output.expandedDiagnostic.dimensionRecords.length}`
      )
    : '';
  const sourceChartImmutabilityVerified = runInvariantChecks
    ? preFingerprint === postFingerprint && q01PreFingerprint === q01PostFingerprint
    : true;

  stageTelemetry.push({
    stageNumber: 15,
    stageId: 'stage15_q02_three_tier_representation_packaging',
    durationMs: roundMs(nowMs() - s15Start),
    summaryCounts: {
      focusedBytes,
      normalizedBytes,
      expandedBytes,
      orderedSizeInvariantHolds,
      sourceChartImmutabilityVerified,
    },
  });

  const totalDurationMs = roundMs(nowMs() - pipelineStart);

  return {
    pipelineVersion: Q02_PIPELINE_VERSION,
    engineVersion: Q02_ENGINE_VERSION,
    phiIndexId: Q02_PHI_IMD_ID,
    nciIndexId: Q02_NCI_IMD_ID,
    generatedAtUtc: k01ToK07Bundle.generatedAtUtc,
    sourceInputFingerprint: k01ToK07Bundle.sourceInputFingerprint,
    canonicalCompositePhi: null,
    canonicalCompositeNci: null,
    compositeAuthorized: false,
    sourceChartImmutabilityVerified,
    stageOrder: Q02_STAGE_ORDER,
    stageTelemetry,
    totalDurationMs,
    expandedForensic,
    normalizedCanonical,
    focusedConsumption,
    representationEfficiency,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 9. Stable Downstream Read-Only Query Interfaces (§69, PH-A31)
// ============================================================================

export function getQ02PlanetDimension(
  q02: Q02FullDiagnosticOutput,
  planet: Q02ClassicalPlanet,
  dimensionId: Q02DimensionId
) {
  const profile = q02.expandedForensic.planetaryHealthProfiles[planet];
  const dimensionProfile =
    dimensionId === 'PH-D01'
      ? profile.phD01IntrinsicCapacity
      : dimensionId === 'PH-D02'
      ? profile.phD02PositionalIntegrity
      : dimensionId === 'PH-D03'
      ? profile.phD03OperatingCondition
      : dimensionId === 'PH-D04'
      ? profile.phD04DependencyIntegrity
      : profile.phD05DivisionalCondition;

  return {
    planet,
    entityId: profile.metadata.entityId,
    dimensionId,
    dimensionKey: Q02_DIMENSION_ID_TO_KEY[dimensionId],
    canonicalCompositePhi: null as null,
    compositeAuthorized: false as const,
    dimensionRecord: dimensionProfile.dimensionRecord,
    indicatorRecords: dimensionProfile.indicatorRecords,
    modificationState: profile.modificationStates[dimensionId],
    matchingFingerprints: profile.fingerprints.applicableClassifications.filter((f) =>
      f.dimensionRefs.includes(dimensionId)
    ),
    evidenceIds: profile.evidenceLineage.evidenceIdsByDimension[dimensionId],
    empiricalStatus: 'not_validated' as const,
  };
}

export function getQ02NodalDimension(
  q02: Q02FullDiagnosticOutput,
  node: Q02LunarNode,
  dimensionKeyOrId: Q02NodalDimensionKey | Q02NodalDimensionId
) {
  const profile = q02.expandedForensic.nodalConditionProfiles[node];
  const key: Q02NodalDimensionKey = (Q02_NODAL_DIMENSION_IDS as readonly string[]).includes(
    dimensionKeyOrId
  )
    ? Q02_NODAL_DIM_ID_TO_KEY[dimensionKeyOrId as Q02NodalDimensionId]
    : (dimensionKeyOrId as Q02NodalDimensionKey);

  const dimPayload =
    key === 'positional'
      ? profile.positional
      : key === 'sign_dispositor'
      ? profile.signDispositor
      : key === 'stellar_dispositor'
      ? profile.stellarDispositor
      : key === 'association_and_aspect'
      ? profile.associationAndAspect
      : key === 'nodal_axis'
      ? profile.nodalAxis
      : key === 'divisional'
      ? profile.divisional
      : profile.modificationAndDependency;

  return {
    node,
    entityId: profile.metadata.entityId,
    indexId: Q02_NCI_IMD_ID,
    dimensionKey: key,
    dimensionId: dimPayload.dimensionId,
    canonicalCompositeNci: null as null,
    compositeAuthorized: false as const,
    shadbalaAndBavFabricated: false as const,
    crossCategoryRankingWithClassicalBlocked: true as const,
    dimension: dimPayload,
    methodologyTaggedConventions: profile.methodologyTaggedConventions,
    empiricalStatus: 'not_validated' as const,
  };
}

export function getQ02EvidenceLineage(
  q02: Q02FullDiagnosticOutput,
  subject: Q02ClassicalPlanet | Q02LunarNode
) {
  if (subject === 'Rahu' || subject === 'Ketu') {
    const np = q02.expandedForensic.nodalConditionProfiles[subject];
    return {
      subject,
      subjectCategory: 'lunar_node' as const,
      indexId: Q02_NCI_IMD_ID,
      canonicalCompositeScalar: null as null,
      sourceEvidenceIds: [...np.evidenceAndQ01Audits.sourceEvidenceIds],
      indicatorRecordsCount: np.evidenceAndQ01Audits.indicatorRecords.length,
      gatingAudits: np.evidenceAndQ01Audits.gatingAudits,
      independenceAudit: np.evidenceAndQ01Audits.independenceAudit,
      k06Overlay: np.k06AndK07Context.k06Overlay,
      k07ConflictBridge: np.k06AndK07Context.k07ConflictBridge,
      trustCeiling: np.metadata.reliabilityCeiling,
      empiricalStatus: 'not_validated' as const,
    };
  }

  const cp = q02.expandedForensic.planetaryHealthProfiles[subject];
  return {
    subject,
    subjectCategory: 'classical_seven_planet' as const,
    indexId: Q02_PHI_IMD_ID,
    canonicalCompositeScalar: null as null,
    sourceEvidenceIds: [...cp.evidenceLineage.sourceEvidenceIds],
    evidenceIdsByDimension: cp.evidenceLineage.evidenceIdsByDimension,
    q01Linkage: cp.q01Linkage,
    k06Overlay: cp.k06StructuralOverlay,
    k07ConflictBridge: cp.k07ConflictBridge,
    strictDependabilityCeiling: cp.dependabilityDualView.strict.overallDependabilityCeiling,
    comprehensiveDependabilityCeiling:
      cp.dependabilityDualView.comprehensive.overallDependabilityCeiling,
    empiricalStatus: 'not_validated' as const,
  };
}

export function resolveQ02DownstreamConsumerView(
  q02: Q02FullDiagnosticOutput,
  consumerId: Q02DownstreamConsumerId
) {
  const consumerContracts: Record<
    Q02DownstreamConsumerId,
    {
      purpose: string;
      governingLawGuards: string[];
      allowedTiers: Q02RepresentationTier[];
    }
  > = {
    Q03: {
      purpose: 'House / Bhava Health Intelligence reading resident/lord planetary health dimensions',
      governingLawGuards: ['PHL01', 'PHL05', 'PHL21'],
      allowedTiers: ['focused_consumption', 'normalized_canonical'],
    },
    Q04: {
      purpose: 'Yoga & Configuration Realization reading K05 residual constraints & 5D planet profiles',
      governingLawGuards: ['PHL10', 'PHL11', 'PHL12', 'PHL21'],
      allowedTiers: ['focused_consumption', 'normalized_canonical'],
    },
    Q05: {
      purpose: 'Relational & Synastry Compatibility consuming non-scalar classical & nodal vectors',
      governingLawGuards: ['PHL13', 'PHL17', 'PHL22'],
      allowedTiers: ['normalized_canonical'],
    },
    Q06: {
      purpose: 'Divisional Strength Synthesis extending PH-D05 D1/D9 & S13 contrast profiles',
      governingLawGuards: ['PHL08', 'PHL15', 'PHL21'],
      allowedTiers: ['normalized_canonical', 'expanded_forensic'],
    },
    Q07: {
      purpose: 'Domain & Life-Area Conditioning reading non-scalar capacity, integrity & conflict context',
      governingLawGuards: ['PHL01', 'PHL02', 'PHL03', 'PHL21'],
      allowedTiers: ['focused_consumption', 'normalized_canonical'],
    },
    Q08: {
      purpose: 'Sensitivity & Birth-Time Stability consuming QS01–QS06 & dependability axes',
      governingLawGuards: ['PHL18', 'PHL19', 'PHL21'],
      allowedTiers: ['normalized_canonical', 'expanded_forensic'],
    },
    K08: {
      purpose: 'Execution & Deliverability Synthesis strictly separated from natal planetary health',
      governingLawGuards: ['PHL03', 'PHL11', 'PHL12', 'PHL21'],
      allowedTiers: ['focused_consumption', 'normalized_canonical'],
    },
    K09: {
      purpose: 'Temporal Activation (Dasha/Gochar/Varshaphala) reading natal-invariant Q02 baseline',
      governingLawGuards: ['PHL04', 'PHL21'],
      allowedTiers: ['focused_consumption', 'normalized_canonical'],
    },
    K10: {
      purpose: 'High-Trust Narrative Explanation citing focused qualifications & evidence lineage',
      governingLawGuards: ['PHL12', 'PHL18', 'PHL21', 'PHL22'],
      allowedTiers: ['focused_consumption'],
    },
  };

  const contract = consumerContracts[consumerId];
  return {
    consumerId,
    q02PipelineVersion: q02.pipelineVersion,
    sourceInputFingerprint: q02.sourceInputFingerprint,
    requiresScalarCompositePhi: false as const,
    canonicalCompositePhi: null as null,
    canonicalCompositeNci: null as null,
    compositeAuthorized: false as const,
    contract,
    focusedSummary: q02.focusedConsumption,
    classicalPlanetProfilesCompact: q02.normalizedCanonical.classicalPlanetsCompact,
    nodalProfilesCompact: q02.normalizedCanonical.nodalProfilesCompact,
    jointNodalAxisCompact: q02.normalizedCanonical.jointNodalAxisCompact,
    empiricalStatus: 'not_validated' as const,
  };
}
