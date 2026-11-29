/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K06 Structural Intelligence Contracts
 *
 * Pure TypeScript / Web-standard contracts (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K05 inputs.
 *
 * Strictly conforms to CosmicCouncil_K06_Structural_Intelligence_v1.0:
 *  - 16 Structural Dimensions (S01–S16)
 *  - 5 Methodologically Qualified Graph Projections (§19)
 *  - Collective Planetary Cores preserving individual identities (§21)
 *  - Competing Influence Dual-Axis Retention for K07 (§22)
 *  - 12-Collection Natal Structural Signature (NSS, §23)
 *  - StructuralFinding record contract (§27) + Package 05 Envelope
 *  - 16 Structural Laws (§29) & strictly uncalibrated numerical status (`empiricalStatus: 'not_validated'`)
 */

import type {
  AnalyticalExecutionStatus,
  Package05RecordEnvelope,
} from './package05Types';
import type { NigChartFrame, NigRelationshipFamily } from './k04Types';
import type { PlanetaryStateSubjectName } from './types';

export const K06_ENGINE_VERSION = 'k06.1.0' as const;
export const K06_NSS_SCHEMA_VERSION = 'k06.nss.1.0' as const;

// ============================================================================
// 1. 16 Structural Dimensions (Authoritative K06 v1.0 §2–§18)
// ============================================================================

export const K06_DIMENSION_IDS = [
  'S01',
  'S02',
  'S03',
  'S04',
  'S05',
  'S06',
  'S07',
  'S08',
  'S09',
  'S10',
  'S11',
  'S12',
  'S13',
  'S14',
  'S15',
  'S16',
] as const;

export type K06DimensionId = (typeof K06_DIMENSION_IDS)[number];

export interface K06DimensionSpec {
  dimensionId: K06DimensionId;
  title: string;
  specSection: string;
  keyPrinciple: string;
}

export const K06_DIMENSION_CATALOG: Readonly<Record<K06DimensionId, K06DimensionSpec>> =
  Object.freeze({
    S01: {
      dimensionId: 'S01',
      title: 'Structural Dominance Intelligence',
      specSection: '§2',
      keyPrinciple: 'Multidimensional dominance across 10 axes (temporal deferred to K09); keeps health, authority, dominance, and criticality separate.',
    },
    S02: {
      dimensionId: 'S02',
      title: 'Authority Concentration Intelligence',
      specSection: '§3',
      keyPrinciple: 'Herfindahl concentration C = sum(p_i^2) & effectiveHubs = 1/C across dispositional authority, house governance, and configuration dependencies; concentration neutrality enforced.',
    },
    S03: {
      dimensionId: 'S03',
      title: 'Critical Dependency Intelligence',
      specSection: '§4',
      keyPrinciple: 'Counterfactual structural consequence Delta_j = F(G) - F(G | j constrained) distinguishing direct, indirect, collective, unique, and replaceable dependencies.',
    },
    S04: {
      dimensionId: 'S04',
      title: 'Structural Bottleneck Intelligence',
      specSection: '§5',
      keyPrinciple: '6 bottleneck classifications (dispositional, configurational, functional, foundational, divisional, temporal) exposing upstream strengths, limiting factors, and alternatives without weakest-link assumption.',
    },
    S05: {
      dimensionId: 'S05',
      title: 'Structural Resilience Intelligence',
      specSection: '§6',
      keyPrinciple: '5 mechanisms (mitigation, compensation, redundancy, reinforcement, resilience) evaluated across 6 architectural domains without cancelling constraints.',
    },
    S06: {
      dimensionId: 'S06',
      title: 'Redundancy and Alternative Pathways',
      specSection: '§7',
      keyPrinciple: 'Distinguishes shared-lineage/shared-participant duplication from independent vertex-disjoint/edge-disjoint pathways via Edmonds-Karp.',
    },
    S07: {
      dimensionId: 'S07',
      title: 'Foundational Integrity Intelligence',
      specSection: '§8',
      keyPrinciple: '10-component foundational profile keeping Ascendant, Moon, and Sun distinct; Ascendant Health Index (AHI) scalar remains uncomputed.',
    },
    S08: {
      dimensionId: 'S08',
      title: 'House Architecture Intelligence',
      specSection: '§9',
      keyPrinciple: '10-facet House Structural Record (HSR) and directional 12x12 House Interconnection Matrix (HIM); BHSI/BVI scalars uncomputed.',
    },
    S09: {
      dimensionId: 'S09',
      title: 'Configuration Architecture Intelligence',
      specSection: '§10',
      keyPrinciple: '5-level Yoga/Dosha configuration architecture, Yoga clusters, and Dosha constraint networks excluding I01-failed Yogas; YSI/DSI uncomputed.',
    },
    S10: {
      dimensionId: 'S10',
      title: 'Structural Reinforcement Intelligence',
      specSection: '§12',
      keyPrinciple: '5 proposition-scoped reinforcement categories (local, relational, configurational, cross_divisional, systemic) preventing false cross-domain conflation.',
    },
    S11: {
      dimensionId: 'S11',
      title: 'Structural Constraint Intelligence',
      specSection: '§13',
      keyPrinciple: '6 constraint scopes (local, relational, dependency, configurational, domain, systemic) with auto-cascading strictly blocked.',
    },
    S12: {
      dimensionId: 'S12',
      title: 'Structural Balance and Polarisation',
      specSection: '§14',
      keyPrinciple: 'Distributional spread (mean, population SD, P90-P10, Shannon entropy, concentration) recognizing unequal dispersion behind equal averages.',
    },
    S13: {
      dimensionId: 'S13',
      title: 'Cross-Divisional Architecture Intelligence',
      specSection: '§15',
      keyPrinciple: 'Frame-isolated cross-Varga structural matrix across D1/D9/D10/D7/D12; equal Varga voting strictly forbidden.',
    },
    S14: {
      dimensionId: 'S14',
      title: 'Life Domain Interdependence Intelligence',
      specSection: '§16',
      keyPrinciple: '6-domain structural interdependence map (career, wealth, relationships, family, education, creativity) identifying shared natal structures non-causally.',
    },
    S15: {
      dimensionId: 'S15',
      title: 'Structural Sensitivity Intelligence',
      specSection: '§17',
      keyPrinciple: '4-layer recomputation (astronomical, classification, structural, analytical) under birth-time & boundary perturbations without generic Varga heuristics.',
    },
    S16: {
      dimensionId: 'S16',
      title: 'Emergent Structural Pattern Intelligence',
      specSection: '§18',
      keyPrinciple: '12 non-exclusive whole-chart architectural descriptors avoiding rigid archetypes or destiny claims.',
    },
  });

// ============================================================================
// 2. Methodologically Qualified Graph Projections (§19)
// ============================================================================

export const K06_PROJECTION_IDS = [
  'dispositor',
  'house_governance',
  'configuration_dependency',
  'foundational_support',
  'domain_influence',
] as const;

export type K06ProjectionId = (typeof K06_PROJECTION_IDS)[number];

export interface K06ProjectionGraph {
  projectionId: K06ProjectionId;
  title: string;
  chartFrame: NigChartFrame;
  eligibleFamilies: readonly NigRelationshipFamily[];
  eligibleRelationshipTypes: readonly string[];
  directed: boolean;
  temporalEdgesExcluded: true;
  blockedFramesExcluded: true;
  nodeIds: string[];
  adjacency: Record<string, string[]>;
  reverseAdjacency: Record<string, string[]>;
  inDegreeByNode: Record<string, number>;
  outDegreeByNode: Record<string, number>;
  edgeCount: number;
  betweennessByNode: Record<string, number>;
  eigenvectorByNode: Record<string, number>;
  limitations: string[];
}

// ============================================================================
// 3. K06 StructuralFinding Contract (§27) & Measurements
// ============================================================================

export interface StructuralMeasurement {
  metric: string;
  value: number | string | boolean | null;
  unit: string | null;
  calibrationStatus: 'mathematical_invariant' | 'uncalibrated_synthetic_only' | 'unresolved';
  modelRef: string;
}

export interface StructuralFinding {
  id: string;
  chartVersion: string;
  structuralDimension: K06DimensionId;
  findingType: string;
  analyticalScope: string;
  methodology: string;
  primaryEntities: string[];
  relatedEntities: string[];
  graphProjectionId: K06ProjectionId | 'cross_projection';
  evidenceRefs: string[];
  relationshipRefs: string[];
  interactionRefs: string[];
  measurements: StructuralMeasurement[];
  supportingPathways: string[];
  constrainingPathways: string[];
  criticalDependencies: string[];
  alternativePathways: string[];
  sensitivityRefs: string[];
  verificationStatus: string;
  unresolvedConditions: string[];
  derivationRuleVersion: string;
  rationale: string;
  envelope: Package05RecordEnvelope;
}

// ============================================================================
// 4. Dimension-Specific Record Contracts (S01–S16 + §21 Collective Cores)
// ============================================================================

// --- S01: Structural Dominance (10 dimensions; keeps health/authority/dominance/criticality distinct) ---
export const K06_DOMINANCE_AXES = [
  'quantitative',
  'foundational',
  'positional',
  'functional',
  'dispositional',
  'configurational',
  'divisional',
  'network',
  'domain_specific',
  'temporal',
] as const;

export type K06DominanceAxis = (typeof K06_DOMINANCE_AXES)[number];

export interface K06DominanceAxisObservation {
  axis: K06DominanceAxis;
  status: 'observed' | 'provisional' | 'deferred_to_k09' | 'unavailable';
  qualitativeTier: 'high' | 'moderate' | 'peripheral_or_low' | 'deferred' | 'unavailable';
  observableIndicators: string[];
  evidenceRefs: string[];
}

export interface PlanetaryDominanceProfile {
  subject: PlanetaryStateSubjectName;
  entityId: string;
  axes: Record<K06DominanceAxis, K06DominanceAxisObservation>;
  activeDominanceAxesCount: number;
  intrinsicHealthStatusNote: string;
  contextualAuthorityRoleNote: string;
  dependencyCriticalityNote: string;
  peripheralHighHealthFlag: boolean;
  weakCentralHubFlag: boolean;
  strictlySeparatesHealthAuthorityDominanceCriticality: true;
  compositeDominanceScoreComputed: false;
}

// --- S02: Authority Concentration Intelligence ---
export const K06_CONCENTRATION_SCOPES = [
  'dispositional_authority',
  'house_governance',
  'configuration_dependencies',
] as const;

export type K06ConcentrationScope = (typeof K06_CONCENTRATION_SCOPES)[number];

export interface AuthorityConcentrationShareEntry {
  entityId: string;
  label: string;
  rawCount: number;
  share: number;
}

export interface AuthorityConcentrationRecord {
  scope: K06ConcentrationScope;
  projectionId: K06ProjectionId;
  herfindahlConcentrationC: number | null;
  effectiveHubsCount: number | null;
  isComplete: boolean;
  renormalized: false;
  shares: AuthorityConcentrationShareEntry[];
  topHubEntityIds: string[];
  concentrationNeutralityPreserved: true;
  shareDefinitionCalibrationStatus: 'diagnostic_proxy_only_uncalibrated_astrological_weights';
  limitation: string;
}

// --- S03: Critical Dependency Intelligence ---
export type K06DependencyCriticalityClass =
  | 'direct'
  | 'indirect'
  | 'collective'
  | 'unique'
  | 'replaceable';

export interface CriticalDependencyRecord {
  recordId: string;
  subjectEntityId: string;
  criticalTargetEntityId: string;
  dependencyClass: K06DependencyCriticalityClass;
  projectionId: K06ProjectionId;
  baselineReachableCount: number;
  constrainedReachableCount: number;
  counterfactualReachabilityDrop: number;
  affectedDownstreamEntities: string[];
  isMandatoryDominator: boolean;
  alternativeDisjointPaths: number;
  targetConditionStatus: string;
  targetConditionUncertaintyPreserved: boolean;
  centralityRankNote: string;
  centralityEqualsCriticalityAssumed: false;
  mutatedOriginalChart: false;
}

// --- S04: Structural Bottleneck Intelligence (6 types) ---
export const K06_BOTTLENECK_TYPES = [
  'dispositional',
  'configurational',
  'functional',
  'foundational',
  'divisional',
  'temporal',
] as const;

export type K06BottleneckType = (typeof K06_BOTTLENECK_TYPES)[number];

export interface StructuralBottleneckRecord {
  bottleneckId: string;
  bottleneckType: K06BottleneckType;
  targetEntityId: string;
  limitingNodeEntityId: string | null;
  executionStatus: AnalyticalExecutionStatus;
  upstreamStrengths: string[];
  limitingFactor: string;
  downstreamExposure: string[];
  applicableModifications: string[];
  alternativePathways: string[];
  weakestLinkAutomaticallyAssumed: false;
  uncertaintyPreserved: boolean;
}

// --- S05 & S06: Structural Resilience & Redundancy ---
export const K06_RESILIENCE_MECHANISMS = [
  'mitigation',
  'compensation',
  'redundancy',
  'reinforcement',
  'resilience',
] as const;

export const K06_RESILIENCE_DOMAINS = [
  'foundational',
  'planetary_dependency',
  'house',
  'configuration',
  'domain',
  'cross_divisional',
] as const;

export type K06ResilienceMechanism = (typeof K06_RESILIENCE_MECHANISMS)[number];
export type K06ResilienceDomain = (typeof K06_RESILIENCE_DOMAINS)[number];

export interface StructuralResilienceRecord {
  domain: K06ResilienceDomain;
  activeMechanisms: K06ResilienceMechanism[];
  supportingPathways: string[];
  constrainingPathwaysPreserved: string[];
  redundancyCount: number;
  compensationDetails: string[];
  resilienceAssessment: 'multi_channel_resilient' | 'partially_compensated' | 'single_channel_exposed' | 'unresolved';
  constraintsErased: false;
}

export interface RedundancyPathwayRecord {
  sourceEntityId: string;
  targetEntityId: string;
  projectionId: K06ProjectionId;
  vertexDisjointPathCount: number;
  edgeDisjointPathCount: number;
  representativePaths: string[][];
  sharedLineageOverlapDetected: boolean;
  classification: 'independent_redundant_routes' | 'single_mandatory_route' | 'shared_lineage_non_independent' | 'unreachable';
  stressTestDropIfPrimaryConstrained: number;
}

// --- S07: Foundational Integrity Intelligence (10 components) ---
export const K06_FOUNDATIONAL_COMPONENT_IDS = [
  'ascendant',
  'lagnesh',
  'ascendant_lagnesh',
  'kendra_network',
  'trikona_network',
  'moon',
  'sun',
  'd9_foundation',
  'foundational_dependencies',
  'foundational_modifications',
] as const;

export type K06FoundationalComponentId = (typeof K06_FOUNDATIONAL_COMPONENT_IDS)[number];

export interface FoundationalComponentRecord {
  componentId: K06FoundationalComponentId;
  status: AnalyticalExecutionStatus;
  entities: string[];
  supportingPathways: string[];
  constrainingPathways: string[];
  criticalDependencies: string[];
  evidenceRefs: string[];
  notes: string[];
}

export interface FoundationalStructuralProfile {
  components: Record<K06FoundationalComponentId, FoundationalComponentRecord>;
  ascendantMoonSunKeptDistinct: true;
  ahiComputed: false;
  overallFoundationalPattern: string;
}

// --- S08: House Architecture Intelligence (10-facet HSR + 12x12 directional HIM) ---
export const K06_HOUSE_FACETS = [
  'capacity',
  'integrity',
  'functional_authority',
  'reinforcement',
  'constraints',
  'dependency_exposure',
  'inter_house_connections',
  'resilience',
  'divisional_correspondence',
  'analytical_reliability',
] as const;

export type K06HouseFacet = (typeof K06_HOUSE_FACETS)[number];

export interface HouseStructuralRecord {
  houseNumber: number; // 1..12
  houseEntityId: string;
  signName: string | null;
  bhaveshaSubject: PlanetaryStateSubjectName | null;
  occupants: string[];
  aspectingPlanets: string[];
  facets: Record<
    K06HouseFacet,
    {
      status: AnalyticalExecutionStatus;
      summary: string;
      indicators: string[];
      evidenceRefs: string[];
    }
  >;
  supportingPathways: string[];
  constrainingPathways: string[];
  bhsiComputed: false;
  bviComputed: false;
}

export interface HouseInterconnectionCell {
  fromHouse: number;
  toHouse: number;
  hasSharedLordship: boolean;
  hasExchange: boolean;
  hasAspect: boolean;
  hasOccupationLink: boolean;
  hasConfigurationParticipation: boolean;
  viaEntities: string[];
  connectionTypes: string[];
}

export interface HouseInterconnectionMatrix {
  size: 12;
  directional: true;
  nonZeroEdgeCount: number;
  cells: HouseInterconnectionCell[];
  topConnectedHouses: Array<{ houseNumber: number; connectedHouseCount: number }>;
}

// --- S09: Configuration Architecture Intelligence (5 levels + clusters + dosha network) ---
export const K06_CONFIGURATION_LEVELS = [
  'qualification',
  'individual_integrity',
  'internal_structure',
  'external_dependency',
  'systemic_significance',
] as const;

export type K06ConfigurationLevel = (typeof K06_CONFIGURATION_LEVELS)[number];

export interface QualifiedConfigurationArchitectureItem {
  configurationEntityId: string;
  name: string;
  configurationKind: string;
  qualificationStatus: 'qualified' | 'indeterminate';
  participants: string[];
  sharedCriticalDependencies: string[];
  levels: Record<K06ConfigurationLevel, string>;
}

export interface YogaClusterRecord {
  clusterId: string;
  sharedCoreEntities: string[];
  memberConfigurationIds: string[];
  memberNames: string[];
  independentMechanismCount: number;
  repeatedEvidenceInflationBlocked: true;
}

export interface DoshaConstraintNetwork {
  activeDoshaIds: string[];
  affectedEntities: string[];
  cancelledOrCompensatedDoshaIds: string[];
  residualConstraintPathways: string[];
}

export interface ConfigurationArchitectureRecord {
  qualifiedConfigurations: QualifiedConfigurationArchitectureItem[];
  excludedInvalidConfigurationIds: string[];
  yogaClusters: YogaClusterRecord[];
  doshaConstraintNetwork: DoshaConstraintNetwork;
  configurationDependencyMatrix: Array<{
    configurationId: string;
    dependsOnEntityIds: string[];
  }>;
  ysiComputed: false;
  dsiComputed: false;
}

// --- S10 & S11: Reinforcement (5 categories, proposition-scoped) & Constraint (6 scopes, non-cascading) ---
export const K06_REINFORCEMENT_CATEGORIES = [
  'local',
  'relational',
  'configurational',
  'cross_divisional',
  'systemic',
] as const;

export type K06ReinforcementCategory = (typeof K06_REINFORCEMENT_CATEGORIES)[number];

export interface StructuralReinforcementRecord {
  reinforcementId: string;
  targetEntityId: string;
  propositionScope: string;
  category: K06ReinforcementCategory;
  methodology: string;
  supportingPathways: string[];
  evidenceRefs: string[];
  crossDomainAutoConflationBlocked: true;
}

export const K06_CONSTRAINT_SCOPES = [
  'local',
  'relational',
  'dependency',
  'configurational',
  'domain',
  'systemic',
] as const;

export type K06ConstraintScope = (typeof K06_CONSTRAINT_SCOPES)[number];

export interface StructuralConstraintRecord {
  constraintId: string;
  targetEntityId: string;
  scope: K06ConstraintScope;
  sourceLimitation: string;
  exposureMechanism: string;
  autoCascadingBlocked: true;
  evidenceRefs: string[];
}

// --- S12: Structural Balance & Polarisation ---
export interface StructuralBalanceProfile {
  metricLabel: string;
  seriesLabels: string[];
  values: number[];
  mean: number;
  populationSd: number;
  percentileSpreadP90MinusP10: number;
  shannonEntropy: number;
  concentrationIndex: number;
  minValue: number;
  maxValue: number;
  polarisationClassification: 'high_polarisation' | 'moderate_spread' | 'relatively_uniform';
  balanceImpliesFavourability: false;
}

// --- S13: Cross-Divisional Architecture Intelligence ---
export interface CrossVargaPlanetCell {
  frame: string;
  sign: string | null;
  house: number | null;
  dignityClass: string | null;
  qualitativeClassification: 'favourable' | 'neutral' | 'constrained' | 'unavailable';
  dispositorEntityId: string | null;
}

export interface CrossVargaArchitectureProfile {
  framesEvaluated: string[];
  matrixByPlanet: Record<string, Record<string, CrossVargaPlanetCell>>;
  divisionalContrasts: Array<{
    planet: string;
    d1Class: string;
    targetFrame: string;
    targetClass: string;
    contrastNote: string;
  }>;
  equalVargaVotingForbidden: true;
}

// --- S14: Life Domain Interdependence Map (6 domains) ---
export const K06_LIFE_DOMAINS = [
  'career',
  'wealth',
  'relationships',
  'family',
  'education',
  'creativity',
] as const;

export type K06LifeDomain = (typeof K06_LIFE_DOMAINS)[number];

export interface LifeDomainStructureProfile {
  domain: K06LifeDomain;
  primaryHouses: number[];
  significatorEntities: string[];
  governingLords: string[];
  relevantConfigurations: string[];
  criticalDependencies: string[];
  relevantDivisionalFrames: string[];
}

export interface LifeDomainOverlapPair {
  domainA: K06LifeDomain;
  domainB: K06LifeDomain;
  sharedHouseLords: string[];
  sharedConfigurations: string[];
  sharedCriticalDependencies: string[];
  jaccardOverlapIndex: number;
  isStructuralFindingNotCausalClaim: true;
}

export interface LifeDomainInterdependenceMap {
  domains: Record<K06LifeDomain, LifeDomainStructureProfile>;
  overlaps: LifeDomainOverlapPair[];
  causalClaimMade: false;
}

// --- S15: Structural Sensitivity Intelligence (4 distinct layers) ---
export const K06_SENSITIVITY_LAYERS = [
  'astronomical',
  'classification',
  'structural',
  'analytical',
] as const;

export type K06SensitivityLayer = (typeof K06_SENSITIVITY_LAYERS)[number];

export interface K06PerturbationScenarioInput {
  scenarioId: string;
  label: string;
  timeDeltaMinutes?: number;
  nodeConventionShift?: 'mean_vs_true_probe';
  ayanamshaDeltaDeg?: number;
  longitudeOffsetsDeg?: Partial<Record<PlanetaryStateSubjectName, number>>;
}

export interface K06SensitivityScenarioResult {
  scenarioId: string;
  label: string;
  recomputedRealGraph: true;
  astronomicalChanges: Array<{ subject: string; baseLonDeg: number | null; perturbedLonDeg: number | null; deltaDeg: number }>;
  classificationChanges: Array<{ entity: string; metric: string; baseValue: string | number | null; perturbedValue: string | number | null }>;
  structuralChanges: Array<{ metric: string; baseValue: string; perturbedValue: string; changed: boolean }>;
  analyticalImpactSummary: string;
  isGenericVargaHeuristic: false;
}

export interface StructuralSensitivityReport {
  baselineLagnaDeg: number | null;
  baselineMoonDeg: number | null;
  scenarios: K06SensitivityScenarioResult[];
  sandhiBoundaryEntities: string[];
  recomputationPerformed: true;
}

// --- S16: Emergent Structural Patterns (12 patterns) ---
export const K06_EMERGENT_PATTERN_IDS = [
  'Centralised',
  'Distributed',
  'Dual-core',
  'Collective-core',
  'Reinforced',
  'Dependency-fragile',
  'Compensated',
  'Polarised',
  'Divisional-contrast',
  'Foundationally anchored',
  'Configuration-dominant',
  'Domain-clustered',
] as const;

export type K06EmergentPatternId = (typeof K06_EMERGENT_PATTERN_IDS)[number];

export interface EmergentStructuralPatternRecord {
  patternId: K06EmergentPatternId;
  active: boolean;
  evidenceSummary: string;
  primaryEntities: string[];
  isDeterministicArchetypeOrPrediction: false;
}

// --- §21 Collective Planetary Cores ---
export interface CollectivePlanetaryCoreRecord {
  coreId: string;
  sccId: string;
  coreType: 'mutual_exchange' | 'circular_dispositor_chain';
  memberEntities: string[];
  internalCycleEdges: Array<{ fromEntityId: string; toEntityId: string }>;
  externalInboundDependents: string[];
  individualIdentitiesPreserved: true;
  recursiveStrengthAmplificationBlocked: true;
  collectiveCoreIsAdditionalAnalyticalEntity: true;
  conditionSummary: string;
}

// --- §22 Dual Competing-Axis Retention for K07 ---
export type K06CompetingQuadrant =
  | 'constraint_dominant'
  | 'strong_competing_forces'
  | 'limited_influence'
  | 'support_dominant';

export interface K06CompetingAxisEntityEntry {
  entityId: string;
  supportingPathways: string[];
  constrainingPathways: string[];
  diagnosticQuadrant: K06CompetingQuadrant;
  collapsedToNetScore: false;
}

export interface K06CompetingAxesForK07 {
  entities: K06CompetingAxisEntityEntry[];
  readyForK07ConflictAnalysis: true;
}

// ============================================================================
// 5. 12-Collection Natal Structural Signature (NSS §23) & K06 Output
// ============================================================================

export interface NatalStructuralSignature {
  schemaVersion: typeof K06_NSS_SCHEMA_VERSION;
  chartIdHash: string;
  sourceInputFingerprint: string;
  dominanceProfile: PlanetaryDominanceProfile[];
  authorityDistribution: AuthorityConcentrationRecord[];
  dependencyArchitecture: {
    collectivePlanetaryCores: CollectivePlanetaryCoreRecord[];
    d1DciSummary: {
      dci: number | null;
      isComplete: boolean;
      renormalized: false;
      terminalBasinCount: number;
    };
  };
  criticalityProfile: CriticalDependencyRecord[];
  vulnerabilityProfile: {
    bottlenecks: StructuralBottleneckRecord[];
    constraints: StructuralConstraintRecord[];
  };
  resilienceProfile: {
    domainResilience: StructuralResilienceRecord[];
    redundancyPathways: RedundancyPathwayRecord[];
  };
  foundationalProfile: FoundationalStructuralProfile;
  houseArchitecture: {
    houseRecords: HouseStructuralRecord[];
    houseInterconnectionMatrix: HouseInterconnectionMatrix;
  };
  configurationArchitecture: ConfigurationArchitectureRecord;
  divisionalArchitecture: CrossVargaArchitectureProfile;
  domainArchitecture: LifeDomainInterdependenceMap;
  robustnessProfile: {
    sensitivity: StructuralSensitivityReport;
    structuralBalanceProfiles: StructuralBalanceProfile[];
    reinforcementRecords: StructuralReinforcementRecord[];
    emergentPatterns: EmergentStructuralPatternRecord[];
  };
  independentFromTemporalDasha: true;
}

export interface K06FocusedConsumptionView {
  schemaVersion: typeof K06_NSS_SCHEMA_VERSION;
  engineVersion: typeof K06_ENGINE_VERSION;
  chartIdHash: string;
  activePatternIds: K06EmergentPatternId[];
  topCriticalDependencies: Array<{
    subjectEntityId: string;
    criticalTargetEntityId: string;
    counterfactualReachabilityDrop: number;
    dependencyClass: K06DependencyCriticalityClass;
  }>;
  collectiveCoreIds: string[];
  authorityHerfindahlSummary: Array<{
    scope: K06ConcentrationScope;
    herfindahlConcentrationC: number | null;
    effectiveHubsCount: number | null;
  }>;
  topConnectedHouses: Array<{ houseNumber: number; connectedHouseCount: number }>;
  qualifiedConfigurationCount: number;
  excludedConfigurationCount: number;
  sensitivityChangesDetectedCount: number;
  empiricalStatus: 'not_validated';
}

export interface EvaluateK06StructuralOptions {
  perturbationScenarios?: readonly K06PerturbationScenarioInput[];
  syntheticDistributionProbes?: ReadonlyArray<{
    label: string;
    seriesLabels: string[];
    values: number[];
  }>;
}

export interface AnalyticalKernelK06StructuralResult {
  engineVersion: typeof K06_ENGINE_VERSION;
  nssSchemaVersion: typeof K06_NSS_SCHEMA_VERSION;
  sourceInputFingerprint: string;
  chartIdHash: string;
  generatedAtUtc: string;
  projections: Record<K06ProjectionId, K06ProjectionGraph>;
  findings: StructuralFinding[];
  natalStructuralSignature: NatalStructuralSignature;
  competingAxesForK07: K06CompetingAxesForK07;
  focusedConsumption: K06FocusedConsumptionView;
  epistemicGuarantees: {
    mutatedK01Repository: false;
    mutatedK02State: false;
    mutatedK03Authority: false;
    mutatedK04Relational: false;
    mutatedK05Interaction: false;
    heterogeneousCentralityForbidden: true;
    weakestLinkAssumed: false;
    arbitraryWeightsOrCompositeIndicesComputed: false;
    compositeIndicesDeferred: readonly ['PHI', 'AHI', 'BHSI', 'BVI', 'YSI', 'DSI'];
    empiricalStatus: 'not_validated';
  };
  countsSummary: {
    totalFindings: number;
    totalProjections: number;
    activeEmergentPatterns: number;
    collectiveCores: number;
    criticalDependencies: number;
    bottlenecks: number;
    qualifiedConfigurations: number;
    excludedInvalidConfigurations: number;
  };
  empiricalStatus: 'not_validated';
}
