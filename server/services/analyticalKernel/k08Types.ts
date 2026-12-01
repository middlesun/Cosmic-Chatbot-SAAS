/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K08 Deliverability Intelligence Contracts
 *
 * Pure TypeScript / Web-standard contracts (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live/paid API calls, zero DB writes, zero mutation of K01–K07 or Q01–Q08.
 *
 * Strictly conforms to CosmicCouncil_K08_Deliverability_Intelligence_v1.0 (§§1–60):
 *  - 16 Deliverability Dimensions (DLI01–DLI16, §4–§25)
 *  - 9 Candidate Mathematical Mechanisms (DM01–DM09, §27–§29)
 *  - 20 Governing Laws (K08-L01..K08-L20, §56)
 *  - Per-Responsibility Planetary Functional Deliverability (strict separation of house lordships/karakas)
 *  - Functional Expression Graph (FEG) projection over K04 NIG & K06 projections (§33)
 *  - Serial, Parallel & Hybrid Functional Expression Pathways (FEPs, §§13–14, §52)
 *  - Role-Specific Deliverability Prerequisite Ledger (§9, §22, §53)
 *  - Configuration Deliverability Records (CDR, §11) & 12 House Functional Profiles (§12)
 *  - Domain–Subfunction & Domain–Planet Deliverability Matrices (§§18–20)
 *  - Potential–Deliverability Matrix & Dual Independent Channels D = (D_S, D_C) (§§30–32)
 *  - 12-Collection Natal Deliverability Signature (NDS, §37) & 12 Fingerprints (§38)
 *  - 20 Chart Intelligence Backend Projections (§45) & 3-Tier Compression
 *
 * Non-negotiable invariants:
 *  - `canonicalComposite*` fields stay strictly `null` (`compositeAuthorized: false`)
 *  - `empiricalStatus: 'not_validated'`
 *  - `independentFromTemporalDasha: true` (K08 NEVER mutates with `referenceDateIso`)
 */

import type { RuleMaturityStatus } from './package05Types';
import type { K06ProjectionId } from './k06Types';
import type { Q01UsagePolicyTier } from './q01Types';
import type { Q08DependabilityClass, Q08RobustCoreBucketId } from './q08Types';
import type {
  CanonicalEvidenceFrame,
  EmpiricalValidationStatus,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';

export const K08_ENGINE_VERSION = 'k08.1.0' as const;
export const K08_SCHEMA_VERSION = 'k08.deliverability.1.0' as const;
export const R05_DELIVERABILITY_REGISTRY_VERSION = 'k08.r05.1.0' as const;

// ============================================================================
// 1. Sixteen Deliverability Dimensions (DLI01–DLI16, K08 v1.0 §4–§25)
// ============================================================================

export const K08_DIMENSION_IDS = [
  'DLI01',
  'DLI02',
  'DLI03',
  'DLI04',
  'DLI05',
  'DLI06',
  'DLI07',
  'DLI08',
  'DLI09',
  'DLI10',
  'DLI11',
  'DLI12',
  'DLI13',
  'DLI14',
  'DLI15',
  'DLI16',
] as const;

export type K08DimensionId = (typeof K08_DIMENSION_IDS)[number];

export interface K08DimensionSpec {
  id: K08DimensionId;
  title: string;
  specSection: string;
  phaseImplemented: 1 | 2;
  keyPrinciple: string;
}

export const K08_DIMENSION_CATALOG: Readonly<Record<K08DimensionId, K08DimensionSpec>> = Object.freeze({
  DLI01: {
    id: 'DLI01',
    title: 'Intrinsic Deliverability',
    specSection: '§5',
    phaseImplemented: 1,
    keyPrinciple: 'Planet-and-function-centred capacity referencing K02 PHI/Shadbala without collapsing general health into expression.',
  },
  DLI02: {
    id: 'DLI02',
    title: 'Functional Deliverability',
    specSection: '§6',
    phaseImplemented: 1,
    keyPrinciple: 'Strict per-responsibility evaluation: Karakatva, each house governance separately, Yoga role, dispositor, Jaimini & KP.',
  },
  DLI03: {
    id: 'DLI03',
    title: 'Positional Deliverability',
    specSection: '§7',
    phaseImplemented: 1,
    keyPrinciple: 'Dignity, house occupation, degree geometry, and positional house linkage without assuming automatic favourability.',
  },
  DLI04: {
    id: 'DLI04',
    title: 'Operating Deliverability',
    specSection: '§8',
    phaseImplemented: 1,
    keyPrinciple: 'Combustion, retrogression, planetary war, Avastha, lunar phase, and Sandhi applied only via qualified relevance rules.',
  },
  DLI05: {
    id: 'DLI05',
    title: 'Dependency Deliverability',
    specSection: '§9',
    phaseImplemented: 1,
    keyPrinciple: 'Role-specific dependencies (mandatory, enabling, reinforcing, compensating, contextual) with cyclic dispositor safeguards.',
  },
  DLI06: {
    id: 'DLI06',
    title: 'Divisional Deliverability',
    specSection: '§10',
    phaseImplemented: 1,
    keyPrinciple: 'Methodological Varga isolation (D1, D9, D10, D2, D7) distinguishing corroboration from cancellation; zero Varga averaging.',
  },
  DLI07: {
    id: 'DLI07',
    title: 'Configuration Deliverability',
    specSection: '§11',
    phaseImplemented: 1,
    keyPrinciple: 'Configuration Deliverability Record (CDR) per Yoga & Dosha separating formation validity from role-specific delivery.',
  },
  DLI08: {
    id: 'DLI08',
    title: 'House Deliverability',
    specSection: '§12',
    phaseImplemented: 1,
    keyPrinciple: 'Twelve-house Functional Deliverability Profiles integrating Bhavabala, lord integrity, occupants, aspects, SAV/BAV & Vargas.',
  },
  DLI09: {
    id: 'DLI09',
    title: 'Structural Pathway Deliverability',
    specSection: '§§13–14',
    phaseImplemented: 1,
    keyPrinciple: 'Functional Expression Pathways (FEPs) & FEG distinguishing serial, parallel, and hybrid architectures.',
  },
  DLI10: {
    id: 'DLI10',
    title: 'Reinforcement and Resilience',
    specSection: '§15',
    phaseImplemented: 2,
    keyPrinciple: 'Reinforcement, mitigation, compensation, redundancy & resilience without erasing original PHI constraints.',
  },
  DLI11: {
    id: 'DLI11',
    title: 'Constraint and Bottleneck Intelligence',
    specSection: '§16',
    phaseImplemented: 1,
    keyPrinciple: 'Qualified limiting bottlenecks only where structural role dictates limitation; rejects universal weakest-planet rule.',
  },
  DLI12: {
    id: 'DLI12',
    title: 'Alternative Pathway Intelligence',
    specSection: '§17',
    phaseImplemented: 2,
    keyPrinciple: 'Separates equivalent, complementary, and apparent duplicate alternatives via canonical evidence Jaccard overlap.',
  },
  DLI13: {
    id: 'DLI13',
    title: 'Domain Deliverability',
    specSection: '§§18–20',
    phaseImplemented: 2,
    keyPrinciple: 'Proposition-level decomposition across 9 domains with independent support (D_S) and constraint (D_C) channels.',
  },
  DLI14: {
    id: 'DLI14',
    title: 'Conditional Deliverability',
    specSection: '§§21–22',
    phaseImplemented: 1,
    keyPrinciple: 'Explicit Deliverability Prerequisite Ledger preserving mandatory vs optional status and conditional unlock requirements.',
  },
  DLI15: {
    id: 'DLI15',
    title: 'Temporal Deliverability',
    specSection: '§§23–24',
    phaseImplemented: 2,
    keyPrinciple: 'Natal period-lord functional dossiers and joint interaction profiles without dynamic temporal chronology bias.',
  },
  DLI16: {
    id: 'DLI16',
    title: 'Contextual Manifestation Readiness',
    specSection: '§25',
    phaseImplemented: 2,
    keyPrinciple: 'Strictly separated non-astrological life-context contract; never alters natal PHI, YSI, DSI, or NDS.',
  },
});

// ============================================================================
// 2. Nine Candidate Mathematical Mechanisms (DM01–DM09, §27) & 20 Laws (§56)
// ============================================================================

export const K08_MATH_MECHANISM_IDS = [
  'DM01',
  'DM02',
  'DM03',
  'DM04',
  'DM05',
  'DM06',
  'DM07',
  'DM08',
  'DM09',
] as const;

export type K08MathMechanismId = (typeof K08_MATH_MECHANISM_IDS)[number];

export interface K08MathMechanismSpec {
  id: K08MathMechanismId;
  name: string;
  application: string;
  calibratedStatus: 'mathematical_invariant' | 'requires_rule_and_empirical_validation';
}

export const K08_MATH_MECHANISM_CATALOG: Readonly<Record<K08MathMechanismId, K08MathMechanismSpec>> =
  Object.freeze({
    DM01: {
      id: 'DM01',
      name: 'Logical qualification',
      application: 'Three-valued mandatory prerequisite algebra Q = A AND B AND C.',
      calibratedStatus: 'mathematical_invariant',
    },
    DM02: {
      id: 'DM02',
      name: 'Conditional applicability',
      application: 'Scope-specific functional activation and boundary eligibility gating.',
      calibratedStatus: 'mathematical_invariant',
    },
    DM03: {
      id: 'DM03',
      name: 'Hard limitation',
      application: 'Explicit limiting bottleneck rule D_limit = min(x1..xn) when mandatory role established.',
      calibratedStatus: 'requires_rule_and_empirical_validation',
    },
    DM04: {
      id: 'DM04',
      name: 'Soft limitation',
      application: 'Gradual constraints preserving baseline potential separately.',
      calibratedStatus: 'requires_rule_and_empirical_validation',
    },
    DM05: {
      id: 'DM05',
      name: 'Complementary aggregation',
      application: 'Geometric aggregation only for verified comparable complementary inputs.',
      calibratedStatus: 'requires_rule_and_empirical_validation',
    },
    DM06: {
      id: 'DM06',
      name: 'Alternative pathways',
      application: 'Disjoint redundant expression routes preserving primary and alternative separately.',
      calibratedStatus: 'mathematical_invariant',
    },
    DM07: {
      id: 'DM07',
      name: 'Conditional reinforcement',
      application: 'Qualified additional support that does not erase original weaknesses.',
      calibratedStatus: 'requires_rule_and_empirical_validation',
    },
    DM08: {
      id: 'DM08',
      name: 'Competing influence representation',
      application: 'Independent channel vector D = (D_S, D_C) without net collapse.',
      calibratedStatus: 'mathematical_invariant',
    },
    DM09: {
      id: 'DM09',
      name: 'Structural sensitivity',
      application: 'Robustness under alternative birth-time, convention, and modification assumptions.',
      calibratedStatus: 'mathematical_invariant',
    },
  });

export const K08_GOVERNING_LAW_IDS = [
  'K08-L01', 'K08-L02', 'K08-L03', 'K08-L04', 'K08-L05',
  'K08-L06', 'K08-L07', 'K08-L08', 'K08-L09', 'K08-L10',
  'K08-L11', 'K08-L12', 'K08-L13', 'K08-L14', 'K08-L15',
  'K08-L16', 'K08-L17', 'K08-L18', 'K08-L19', 'K08-L20',
] as const;

export type K08GoverningLawId = (typeof K08_GOVERNING_LAW_IDS)[number];

export interface K08GoverningLawSpec {
  id: K08GoverningLawId;
  lawNumber: number;
  name: string;
  principle: string;
}

export const K08_GOVERNING_LAWS_CATALOG: Readonly<Record<K08GoverningLawId, K08GoverningLawSpec>> =
  Object.freeze({
    'K08-L01': { id: 'K08-L01', lawNumber: 1, name: 'Potential', principle: 'Existence of potential does not establish expression.' },
    'K08-L02': { id: 'K08-L02', lawNumber: 2, name: 'Qualification', principle: 'Mandatory prerequisites must qualify before mechanism established.' },
    'K08-L03': { id: 'K08-L03', lawNumber: 3, name: 'Functional specificity', principle: 'Deliverability belongs to specified function or proposition.' },
    'K08-L04': { id: 'K08-L04', lawNumber: 4, name: 'Distinction', principle: 'Capacity, condition, authority and deliverability separate.' },
    'K08-L05': { id: 'K08-L05', lawNumber: 5, name: 'Orientation', principle: 'Supporting and constraining mechanisms both possess deliverability.' },
    'K08-L06': { id: 'K08-L06', lawNumber: 6, name: 'Role specificity', principle: 'Assess actual structural roles.' },
    'K08-L07': { id: 'K08-L07', lawNumber: 7, name: 'Dependency', principle: 'Relational limitations require qualified dependency mechanisms.' },
    'K08-L08': { id: 'K08-L08', lawNumber: 8, name: 'Bottleneck', principle: 'Weak component not automatically limiting.' },
    'K08-L09': { id: 'K08-L09', lawNumber: 9, name: 'Alternative support', principle: 'Distinct qualified pathways independently accessible.' },
    'K08-L10': { id: 'K08-L10', lawNumber: 10, name: 'Compensation', principle: 'Alternative support does not erase original constraint.' },
    'K08-L11': { id: 'K08-L11', lawNumber: 11, name: 'Independence', principle: 'Shared evidence and dependencies must not inflate support.' },
    'K08-L12': { id: 'K08-L12', lawNumber: 12, name: 'Divisional integrity', principle: 'Vargas retain methodological purposes.' },
    'K08-L13': { id: 'K08-L13', lawNumber: 13, name: 'Residuality', principle: 'Remaining limitations survive assessment.' },
    'K08-L14': { id: 'K08-L14', lawNumber: 14, name: 'Conditionality', principle: 'Unresolved prerequisites explicit.' },
    'K08-L15': { id: 'K08-L15', lawNumber: 15, name: 'Temporal separation', principle: 'Natal deliverability distinct from current activation.' },
    'K08-L16': { id: 'K08-L16', lawNumber: 16, name: 'Contextual separation', principle: 'Actual circumstances separate from natal measurements.' },
    'K08-L17': { id: 'K08-L17', lawNumber: 17, name: 'Noncircularity', principle: 'Derived deliverability must not recursively inflate inputs.' },
    'K08-L18': { id: 'K08-L18', lawNumber: 18, name: 'Sensitivity', principle: 'Test material conclusions under relevant assumptions.' },
    'K08-L19': { id: 'K08-L19', lawNumber: 19, name: 'Traceability', principle: 'Connect assessments to evidence and rules.' },
    'K08-L20': { id: 'K08-L20', lawNumber: 20, name: 'Epistemic integrity', principle: 'Astrological deliverability is not scientifically established manifestation probability.' },
  });

// ============================================================================
// 3. Status, Role & Orientation Vocabularies (§3, §9, §21, §49, §53)
// ============================================================================

export type DeliverabilityStatus =
  | 'established'
  | 'supported'
  | 'constrained'
  | 'conditional'
  | 'mixed'
  | 'indeterminate'
  | 'not_applicable';

export type DeliverabilityOrientation =
  | 'supporting'
  | 'constraining'
  | 'mixed'
  | 'neutral_or_structural';

export type DeliverabilityComponentRole =
  | 'mandatory'
  | 'enabling'
  | 'reinforcing'
  | 'compensating'
  | 'alternative'
  | 'contextual';

export type PrerequisiteQualificationStatus =
  | 'satisfied'
  | 'failed'
  | 'conditional'
  | 'indeterminate'
  | 'not_applicable';

export type PrerequisiteLimitationType =
  | 'none'
  | 'hard_gate'
  | 'hard_cap'
  | 'soft_constraint'
  | 'unresolved';

export type PossibilitySupportClassification =
  | 'strongly_supported'
  | 'supported'
  | 'conditionally_supported'
  | 'mixed'
  | 'constrained'
  | 'weakly_supported'
  | 'indeterminate';

export type PathwayArchitectureKind = 'serial' | 'parallel' | 'hybrid';

export type AlternativePathwayKind = 'equivalent' | 'complementary' | 'apparent_duplicate';

// ============================================================================
// 4. Phase 1 Core Records (§§5–16, §§21–22, §§33, §§51–53)
// ============================================================================

export type PlanetaryResponsibilityKind =
  | 'house_lord'
  | 'natural_karaka'
  | 'dispositor_responsibility'
  | 'jaimini_karaka'
  | 'kp_significator'
  | 'configuration_participant'
  | 'lagna_foundation';

export interface PlanetaryResponsibilityDeliverabilityProfile {
  responsibilityId: string;
  subject: PlanetaryStateSubjectName;
  responsibilityKind: PlanetaryResponsibilityKind;
  /** Distinct target reference e.g. `H2`, `H5`, `natural_wealth`, `yoga:gajakesari` */
  targetFunctionRef: string;
  governedHouseNumber: number | null;
  methodology: 'vedic_parashari' | 'kp' | 'jaimini' | 'cross_tradition';
  chartFrame: CanonicalEvidenceFrame | string;
  orientation: DeliverabilityOrientation;
  deliverabilityStatus: DeliverabilityStatus;

  /** Strict DLI01 vs K02 vs K03 vs Q08 separation (never averaged) */
  intrinsicCapacitySnapshot: {
    d1Sign: string | null;
    d1House: number | null;
    d1DignityClass: string | null;
    shadbalaTotalVirupas: number | null;
    shadbalaBphsRatio: number | null;
    mixedConditionClassification: string | null;
    trustCeiling: PropagatedTrustLevel;
  };
  authorityContextSnapshot: {
    functionalRole: string | null;
    isYogakaraka: boolean | null;
    isConditionalMaraka: boolean | null;
    governedHouses: number[];
    distinctAuthorityFromHealth: true;
  };
  operatingConstraints: {
    isRetrograde: boolean | null;
    isCombustCandidate: boolean;
    inPlanetaryWar: boolean;
    sandhiOrGandantaRisk: boolean;
    neechaBhangaQualifies: boolean | null;
    originalDebilitationPreserved: boolean;
    residualConstraints: string[];
    relevantOperatingNotes: string[];
  };
  dependencyProfile: {
    d1SignDispositor: PlanetaryStateSubjectName | null;
    dispositorRole: DeliverabilityComponentRole;
    inTarjanSccCycle: boolean;
    sccMembers: string[];
    cyclicRecursiveAmplificationBlocked: true;
    d9Dispositor: string | null;
    dependencyConditionStatus: DeliverabilityStatus;
  };
  divisionalCorroboration: {
    d1Status: string | null;
    d9Status: string | null;
    d10Status: string | null;
    d2Status: string | null;
    d7Status: string | null;
    corroborationKind:
      | 'corroborated'
      | 'contrasting_d1_d9'
      | 'domain_specific_conditional'
      | 'partial_or_unavailable';
    zeroVargaAveragingPreserved: true;
  };
  dependabilitySnapshot: {
    dependabilityClass: Q08DependabilityClass | null;
    boundaryExposed: boolean;
    robustCoreBucket: Q08RobustCoreBucketId | null;
  };
  supportingMechanismRefs: string[];
  constrainingMechanismRefs: string[];
  alternativePathwayRefs: string[];
  sourceEvidenceIds: string[];
  ruleRefs: string[];
  independentFromTemporalDasha: true;
  empiricalStatus: EmpiricalValidationStatus;
}

export interface ConfigurationDeliverabilityRecord {
  cdrId: string;
  configurationEntityId: string;
  name: string;
  configurationKind: 'yoga' | 'dosha' | 'parivartana' | 'planetary_pattern' | 'other';
  /** Law 05: Supporting Yogas and Constraining Doshas both possess deliverability */
  orientation: DeliverabilityOrientation;
  methodology: string;
  chartFrame: string;
  formationValidity: 'qualified' | 'failed' | 'indeterminate';
  mechanismPotencyNote: string;
  participantIntegrity: {
    participantIds: string[];
    compromisedParticipantIds: string[];
    allParticipantsVerified: boolean;
  };
  roleSpecificIntegrity: Array<{
    participantSubject: string;
    role: DeliverabilityComponentRole;
    capacityStatus: DeliverabilityStatus;
    isLimitingComponent: boolean;
    rationale: string;
  }>;
  relationshipIntegrity: 'intact' | 'partially_compromised' | 'indeterminate';
  externalDependencies: {
    sccIds: string[];
    sharedCriticalDependencies: string[];
    inCycleBasin: boolean;
  };
  modificationsAndConflicts: {
    applicableModifications: string[];
    conflictCirIds: string[];
    residualConstraints: string[];
  };
  deliverabilityStatus: DeliverabilityStatus;
  functionalExpressionSummary: string;
  prerequisiteRefs: string[];
  supportingDomainTargets: string[];
  sourceEvidenceIds: string[];
  ruleRefs: string[];
  empiricalStatus: EmpiricalValidationStatus;
}

export interface HouseFunctionalDeliverabilityProfile {
  houseNumber: number;
  houseEntityId: string;
  wholeSignName: string | null;
  bhaveshaSubject: PlanetaryStateSubjectName | null;
  bhaveshaResponsibilityId: string | null;
  framesPreserved: {
    wholeSignLordPlacedInHouse: number | null;
    sripatiAvailable: boolean;
    sripatiShiftedOccupants: string[];
    kpAvailable: boolean;
    kpCuspalSubLord: string | null;
    kpShiftedOccupants: string[];
  };
  dimensions: {
    houseStrengthNote: string;
    bhavabalaVirupas: number | null;
    houseLordIntegrity: DeliverabilityStatus;
    occupantContribution: DeliverabilityStatus;
    aspectSupportAndConstraint: DeliverabilityStatus;
    configurationIntegrity: DeliverabilityStatus;
    ashtakavargaSavBindus: number | null;
    divisionalReinforcement: DeliverabilityStatus;
    dependencyResilience: DeliverabilityStatus;
  };
  deliverabilityStatus: DeliverabilityStatus;
  orientation: DeliverabilityOrientation;
  supportingChannels: string[];
  constrainingChannels: string[];
  residualConstraints: string[];
  participatingCdrIds: string[];
  connectedHouseNumbers: number[];
  prerequisiteRefs: string[];
  ruleRefs: string[];
  sourceEvidenceIds: string[];
  empiricalStatus: EmpiricalValidationStatus;
}

export interface FunctionalExpressionGraphNode {
  nodeId: string;
  sourceNigNodeId: string | null;
  nodeKind: 'planet_responsibility' | 'house' | 'configuration' | 'functional_target' | 'dispositor_core';
  label: string;
  deliverabilityStatus: DeliverabilityStatus;
  orientation: DeliverabilityOrientation;
}

export interface FunctionalExpressionGraphEdge {
  edgeId: string;
  fromNodeId: string;
  toNodeId: string;
  sourceNigRelationshipIds: string[];
  role: DeliverabilityComponentRole;
  gateLogic: 'AND' | 'OR' | 'mixed_and_or' | 'informational';
  orientation: DeliverabilityOrientation;
  qualificationStatus: PrerequisiteQualificationStatus;
  sharedDependencyExposure: boolean;
}

export interface FunctionalExpressionGraphProjection {
  graphId: string;
  projectedFromNigSchemaVersion: string;
  projectedFromK06Projections: readonly K06ProjectionId[];
  temporalEdgesExcluded: true;
  blockedFramesExcluded: true;
  nodeCount: number;
  edgeCount: number;
  nodes: FunctionalExpressionGraphNode[];
  edges: FunctionalExpressionGraphEdge[];
  limitations: string[];
}

export interface FunctionalExpressionPathway {
  id: string;
  chartVersion: string;
  targetFunctionRef: string;
  propositionRef: string;
  methodologyRef: string;
  architectureKind: PathwayArchitectureKind;
  orientation: DeliverabilityOrientation;
  ruleRefs: string[];
  participantRefs: string[];
  relationshipRefs: string[];
  evidenceRefs: string[];
  mandatoryComponentRefs: string[];
  optionalComponentRefs: string[];
  alternativeComponentRefs: string[];
  dependencyRefs: string[];
  sharedDependencyRefs: string[];
  modificationRefs: string[];
  conflictRefs: string[];
  supportingFindingRefs: string[];
  constrainingFindingRefs: string[];
  qualificationStatus: PrerequisiteQualificationStatus;
  deliverabilityStatus: DeliverabilityStatus;
  lineageGroups: string[];
  overlapAssessmentRefs: string[];
  residualFindingRefs: string[];
  sensitivityRefs: string[];
  verificationStatus: string;
  ruleVersion: string;
}

export interface DeliverabilityPrerequisite {
  id: string;
  pathwayRef: string;
  targetRef: string;
  label: string;
  ruleRef: string;
  evidenceRefs: string[];
  componentRole: DeliverabilityComponentRole;
  qualificationStatus: PrerequisiteQualificationStatus;
  limitationType: PrerequisiteLimitationType;
  affectedFunctionRefs: string[];
  modificationRefs: string[];
  temporalGatingNote: 'not_assessed_in_natal_k08';
  rationale: string;
  ruleVersion: string;
}

export interface DeliverabilityPrerequisiteLedger {
  ledgerId: string;
  records: DeliverabilityPrerequisite[];
  countsByRole: Record<DeliverabilityComponentRole, number>;
  countsByStatus: Record<PrerequisiteQualificationStatus, number>;
  hardBlockedTargetRefs: string[];
  conditionalUnlockableTargetRefs: string[];
  unresolvedTargetRefs: string[];
}

export interface FunctionalBottleneckRecord {
  bottleneckId: string;
  targetFunctionRef: string;
  limitingComponentRef: string;
  limitingRole: DeliverabilityComponentRole;
  mathMechanism: 'DM03' | 'DM04';
  qualificationBasis: string;
  upstreamStrengthsPreserved: string[];
  residualConstraintNote: string;
  alternativePathwayRefs: string[];
  weakestPlanetUniversalRuleRejected: true;
  ruleRef: string;
}

export interface DeliverabilityMeasurement {
  metric: string;
  value: string | number | boolean | null;
  unit: string | null;
  mechanismId: K08MathMechanismId;
  calibrationStatus: 'mathematical_invariant' | 'categorical_qualified' | 'uncalibrated_deferred';
}

export interface FunctionalDeliverabilityRecord {
  id: string;
  chartVersion: string;
  subjectRefs: string[];
  functionRef: string;
  propositionRef: string;
  methodologyRefs: string[];
  chartFrameRefs: string[];
  potentialFindingRefs: string[];
  planetaryStateRefs: string[];
  evidenceAuthorityRefs: string[];
  prerequisiteRefs: string[];
  relationshipRefs: string[];
  interactionRefs: string[];
  structuralFindingRefs: string[];
  conflictRefs: string[];
  primaryPathwayRefs: string[];
  alternativePathwayRefs: string[];
  supportingMechanismRefs: string[];
  constrainingMechanismRefs: string[];
  criticalDependencyRefs: string[];
  bottleneckRefs: string[];
  reinforcementRefs: string[];
  compensationRefs: string[];
  residualConstraintRefs: string[];
  qualificationStatus: PrerequisiteQualificationStatus;
  deliverabilityStatus: DeliverabilityStatus;
  robustnessStatus: Q08DependabilityClass | 'unresolved';
  measurements: DeliverabilityMeasurement[];
  sensitivityRefs: string[];
  unresolvedConditions: string[];
  verificationStatus: string;
  ruleVersion: string;
  rationale: string;
}

export interface K08CoreDeliverabilityResult {
  schemaVersion: typeof K08_SCHEMA_VERSION;
  engineVersion: typeof K08_ENGINE_VERSION;
  registryVersion: typeof R05_DELIVERABILITY_REGISTRY_VERSION;
  chartVersion: string;
  sourceInputFingerprint: string;
  /** Strictly excludes referenceDateIso / targetDateIso */
  baselineChartHash: string;
  k08CoreHash: string;
  independentFromTemporalDasha: true;
  canonicalCompositePhi: null;
  canonicalCompositeNci: null;
  canonicalCompositeAhi: null;
  canonicalCompositePai: null;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  canonicalCompositeHouse: null;
  canonicalUniversalDeliverabilityScore: null;
  compositeAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;
  planetaryResponsibilityProfiles: PlanetaryResponsibilityDeliverabilityProfile[];
  responsibilityProfilesByPlanet: Record<string, PlanetaryResponsibilityDeliverabilityProfile[]>;
  configurationDeliverabilityRecords: ConfigurationDeliverabilityRecord[];
  houseDeliverabilityProfiles: Record<number, HouseFunctionalDeliverabilityProfile>;
  functionalExpressionGraph: FunctionalExpressionGraphProjection;
  functionalExpressionPathways: FunctionalExpressionPathway[];
  prerequisiteLedger: DeliverabilityPrerequisiteLedger;
  bottlenecks: FunctionalBottleneckRecord[];
  functionalDeliverabilityRecords: FunctionalDeliverabilityRecord[];
  lawsEnforced: readonly K08GoverningLawId[];
  r05RulesExecuted: string[];
  upstreamImmutabilityVerified: true;
  upstreamPreHash: string;
  upstreamPostHash: string;
  limitations: string[];
}

// ============================================================================
// 5. Phase 2 Matrix, NDS, Compression & 20-Product Contracts (§§18–20, §§30–45)
// ============================================================================

export const K08_DOMAIN_IDS = [
  'wealth',
  'career',
  'relationships',
  'education',
  'family',
  'creativity',
  'residence',
  'social_influence',
  'spirituality',
] as const;

export type K08DomainId = (typeof K08_DOMAIN_IDS)[number];

export interface K08SubfunctionCell {
  domain: K08DomainId;
  subfunctionId: string;
  label: string;
  primaryHouses: number[];
  significatorEntities: string[];
  responsibilityIds: string[];
  supportingPathwayRefs: string[];
  constrainingPathwayRefs: string[];
  alternativePathwayRefs: string[];
  prerequisiteRefs: string[];
  deliverabilityStatus: DeliverabilityStatus;
  /** Independent support vs constraint channels (never forced to sum to 100) */
  supportChannelSummary: string;
  constraintChannelSummary: string;
  possibilitySupport: PossibilitySupportClassification;
  disclaimers: string[];
}

export interface K08DomainDeliverabilityProfile {
  domain: K08DomainId;
  subfunctions: K08SubfunctionCell[];
  potentialMechanisms: string[];
  supportingArchitectureRefs: string[];
  constrainingArchitectureRefs: string[];
  functionalDeliverabilitySummary: DeliverabilityStatus;
  structuralResilienceNote: string;
  criticalDependencyRefs: string[];
  k06OverlapDomains: string[];
}

export interface K08DomainPlanetMatrixCell {
  planet: PlanetaryStateSubjectName;
  domain: K08DomainId;
  orientationTag: 'S' | 'M' | 'C' | 'NA';
  responsibilityIds: string[];
  deliverabilityStatus: DeliverabilityStatus;
  prerequisiteRefs: string[];
  evidenceIds: string[];
}

export type PotentialDeliverabilityQuadrant =
  | 'aligned_potential'
  | 'constrained_potential'
  | 'efficient_expression'
  | 'limited_mechanism'
  | 'indeterminate';

export interface PotentialDeliverabilityMatrixEntry {
  entryId: string;
  targetRef: string;
  label: string;
  orientation: DeliverabilityOrientation;
  potentialTier: 'high' | 'moderate' | 'modest_or_low' | 'indeterminate';
  deliverabilityStatus: DeliverabilityStatus;
  quadrant: PotentialDeliverabilityQuadrant;
  categoricalGapNote: string;
  prerequisiteBlockers: string[];
  competingAxesPreserved: {
    supportingPathwaysCount: number;
    constrainingPathwaysCount: number;
    simultaneousCompetingForces: boolean;
  };
  sourceEvidenceIds: string[];
}

export interface K08PathwayOverlapPair {
  pathwayAId: string;
  pathwayBId: string;
  jaccardEvidenceOverlap: number;
  sharedEvidenceIds: string[];
  sharedMandatoryDependencies: string[];
  alternativeKind: AlternativePathwayKind;
  independentRedundancyContributed: boolean;
}

export interface K08DependencyConcentrationSummary {
  sharedDependencyRef: string;
  dependentPathwayIds: string[];
  dependentDomains: K08DomainId[];
  concentrationShare: number;
  conditionStatus: DeliverabilityStatus;
  replaceableByAlternative: boolean;
  noApprovedFdcFormulaNote: string;
}

export interface K08StressScenarioResult {
  scenarioId: string;
  label: string;
  assumptionKind:
    | 'disputed_rule_excluded'
    | 'birth_time_scenario'
    | 'modification_excluded'
    | 'dependency_constrained'
    | 'duplicate_pathway_deduplication';
  affectedDomainStatuses: Partial<Record<K08DomainId, DeliverabilityStatus>>;
  affectedSubfunctionCount: number;
  note: string;
}

export const K08_FINGERPRINT_IDS = [
  'high_potency_constrained',
  'structurally_aligned',
  'efficient_modest',
  'dependency_limited',
  'compensated',
  'redundant_support',
  'concentrated',
  'distributed',
  'divisional_reinforcement',
  'competing',
  'conditional',
  'sensitive',
] as const;

export type K08DeliverabilityFingerprintId = (typeof K08_FINGERPRINT_IDS)[number];

export interface K08FingerprintRecord {
  fingerprintId: K08DeliverabilityFingerprintId;
  active: boolean;
  evidenceRefs: string[];
  summary: string;
  isDestinyOrPersonalityLabel: false;
}

/** Canonical 12-Collection Natal Deliverability Signature (K08 v1.0 §37) */
export interface NatalDeliverabilitySignature {
  schemaVersion: typeof K08_SCHEMA_VERSION;
  chartVersion: string;
  baselineChartHash: string;
  independentFromTemporalDasha: true;
  /** 12 canonical NDS collections */
  planetaryFunctionalProfiles: PlanetaryResponsibilityDeliverabilityProfile[];
  houseProfiles: Record<number, HouseFunctionalDeliverabilityProfile>;
  yogaDeliverability: ConfigurationDeliverabilityRecord[];
  doshaDeliverability: ConfigurationDeliverabilityRecord[];
  dominantPathways: FunctionalExpressionPathway[];
  criticalPrerequisites: DeliverabilityPrerequisite[];
  dependencyConcentration: K08DependencyConcentrationSummary[];
  bottleneckProfiles: FunctionalBottleneckRecord[];
  alternativeSupport: K08PathwayOverlapPair[];
  domainDeliverability: Record<K08DomainId, K08DomainDeliverabilityProfile>;
  residualLimitations: string[];
  functionalRobustness: {
    stressScenarios: K08StressScenarioResult[];
    robustCoreBucketCounts: Record<Q08RobustCoreBucketId, number>;
    dualViewDivergencesCount: number;
  };
  /** Preserves K06/K07/Q07 competing axes explicitly without scalar cancellation */
  competingAxesPreserved: Array<{
    entityId: string;
    supportingPathways: string[];
    constrainingPathways: string[];
    simultaneousCompetingForces: boolean;
  }>;
  fingerprints: K08FingerprintRecord[];
  empiricalStatus: EmpiricalValidationStatus;
}

export interface K08PlanetaryPeriodDeliverabilityDossier {
  planet: PlanetaryStateSubjectName;
  responsibilityIds: string[];
  natalCapacitySummary: string;
  domainStatuses: Partial<Record<K08DomainId, DeliverabilityStatus>>;
  supportingConfigurationIds: string[];
  constrainingConfigurationIds: string[];
  residualConstraints: string[];
  temporalActivationAssessedInK09: false;
}

export interface ContextualManifestationReadinessContract {
  contractType: 'non_astrological_context_boundary';
  mutatesNatalPhiOrNds: false;
  contextProvided: boolean;
  permissionControlled: true;
  caveat: string;
}

export const K08_BACKEND_PRODUCT_IDS = [
  'natal_deliverability_signature',
  'planetary_functional_deliverability',
  'house_deliverability_profiles',
  'yoga_deliverability_index',
  'dosha_deliverability_index',
  'potential_deliverability_matrix',
  'functional_expression_graph',
  'deliverability_gap_explorer',
  'prerequisite_ledger',
  'functional_bottleneck_map',
  'alternative_pathway_explorer',
  'pathway_overlap_matrix',
  'dependency_concentration_profile',
  'domain_deliverability_matrices',
  'domain_planet_matrix',
  'residual_constraint_explorer',
  'functional_resilience_profile',
  'functional_robustness_matrix',
  'planetary_period_deliverability',
  'natal_temporal_readiness_map',
] as const;

export type K08BackendProductId = (typeof K08_BACKEND_PRODUCT_IDS)[number];

export interface K08ThreeTierOutputs {
  tier1_focused: Record<string, unknown>;
  tier2_normalized: Record<string, unknown>;
  tier3_expanded: Record<string, unknown>;
  byteSizes: {
    tier1Bytes: number;
    tier2Bytes: number;
    tier3Bytes: number;
    invariantPassed: boolean;
  };
}

export interface K08CompleteDeliverabilityResult extends K08CoreDeliverabilityResult {
  domainDeliverability: Record<K08DomainId, K08DomainDeliverabilityProfile>;
  domainPlanetMatrix: K08DomainPlanetMatrixCell[];
  potentialDeliverabilityMatrix: PotentialDeliverabilityMatrixEntry[];
  pathwayOverlaps: K08PathwayOverlapPair[];
  dependencyConcentrations: K08DependencyConcentrationSummary[];
  stressTestScenarios: K08StressScenarioResult[];
  periodLordNatalDossiers: Record<string, K08PlanetaryPeriodDeliverabilityDossier>;
  contextualReadinessBoundary: ContextualManifestationReadinessContract;
  natalDeliverabilitySignature: NatalDeliverabilitySignature;
  backendProjections: Record<K08BackendProductId, { productId: K08BackendProductId; payload: unknown }>;
  threeTierOutputs: K08ThreeTierOutputs;
  usagePolicyTier: Q01UsagePolicyTier;
  k08CompleteHash: string;
}

// ============================================================================
// 6. R05 Rule Definition Contract (matches R01/R03 conventions)
// ============================================================================

export interface R05DeliverabilityRuleDefinition {
  ruleId: string;
  version: string;
  ruleFamily: 'functional_deliverability';
  ruleClassification: RuleMaturityStatus;
  applicableDimensions: readonly K08DimensionId[];
  mathematicalMechanismId: K08MathMechanismId | null;
  applicableEntityKinds: readonly ('planet_responsibility' | 'house' | 'configuration' | 'pathway' | 'domain')[];
  requiredEvidence: readonly string[];
  mechanismId: string;
  sourceAttribution: {
    sourceType: 'classical' | 'proprietary';
    referenceCode: string;
    citation: string;
  };
  verificationStatus: 'verified_internal' | 'methodological_convention';
  knownLimitations: readonly string[];
  description: string;
}

export class UnregisteredDeliverabilityRuleError extends Error {
  ruleId: string;
  constructor(ruleId: string) {
    super(`Unregistered R05 deliverability rule "${ruleId}".`);
    this.name = 'UnregisteredDeliverabilityRuleError';
    this.ruleId = ruleId;
  }
}
