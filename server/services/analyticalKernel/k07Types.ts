/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K07 Conflict Intelligence Contracts
 *
 * Pure TypeScript / Web-standard contracts (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero mutation of K01–K06 inputs.
 *
 * Strictly conforms to CosmicCouncil_K07_Conflict_Intelligence_v1.0:
 *  - 14 Conflict Families (`CF01`–`CF14`, §3–§17)
 *  - Proposition Alignment Test across 10 axes (§22)
 *  - 9 Relationship Classes (`CR01`–`CR09`, §23) strictly orthogonal to CF01–CF14
 *  - Conflict Intelligence Record (CIR, §40)
 *  - Competing-Influence Mathematics (§18–§19) with zero-denominator guard & incompatible-unit rejection
 *  - Intensity vs. Significance Multidimensional Profile (§20); zero Conflict Severity Index (`CSI`)
 *  - Phase 6 scope: Detection, Alignment, Classification & Competing Math (`reconciliationRefs` stays `[]` until Phase 7)
 */

import type {
  AnalyticalExecutionStatus,
  Package05RecordEnvelope,
  Package05SensitivityMetadata,
  Package05VerificationMetadata,
  RuleMaturityStatus,
} from './package05Types';
import type { K05MathematicalMaturityLevel } from './r08VerificationRegistry';

export const K07_ENGINE_VERSION = 'k07.1.0' as const;
export const K07_CIR_SCHEMA_VERSION = 'k07.cir.1.0' as const;
export const K07_RULE_VERSION = 'k07.rules.1.0' as const;

// ============================================================================
// 1. Authoritative 14 Conflict Families (CF01–CF14, K07 v1.0 §3–§17)
// ============================================================================

export const K07_CONFLICT_FAMILY_IDS = [
  'CF01',
  'CF02',
  'CF03',
  'CF04',
  'CF05',
  'CF06',
  'CF07',
  'CF08',
  'CF09',
  'CF10',
  'CF11',
  'CF12',
  'CF13',
  'CF14',
] as const;

export type K07ConflictFamilyId = (typeof K07_CONFLICT_FAMILY_IDS)[number];

export interface K07ConflictFamilySpec {
  familyId: K07ConflictFamilyId;
  name: string;
  specSection: string;
  principle: string;
}

export const K07_CONFLICT_FAMILY_CATALOG: Readonly<Record<K07ConflictFamilyId, K07ConflictFamilySpec>> =
  Object.freeze({
    CF01: {
      familyId: 'CF01',
      name: 'Dimensional',
      specSection: '§4',
      principle: 'Distinct planetary dimensions (e.g., high strength vs constrained operating condition, authority vs vulnerability) coexist without averaging.',
    },
    CF02: {
      familyId: 'CF02',
      name: 'Positional–Quantitative',
      specSection: '§5',
      principle: 'Dignity condition and quantitative Shadbala/requirement differ while accounting for K01 lineage overlap between dignity and Sthana Bala.',
    },
    CF03: {
      familyId: 'CF03',
      name: 'Intrinsic–Relational',
      specSection: '§6',
      principle: 'Intrinsic planetary state differs from dispositor/relational environment (exposed strength or supported weakness) without automatic override.',
    },
    CF04: {
      familyId: 'CF04',
      name: 'Authority–Condition',
      specSection: '§7',
      principle: 'High contextual authority / house governance coexists with compromised condition, creating qualified structural exposure.',
    },
    CF05: {
      familyId: 'CF05',
      name: 'Cross-Divisional',
      specSection: '§8',
      principle: 'D1 and divisional frames (D9, D10, etc.) show differing conditions without automatic D9 cancellation or generic Varga point counting.',
    },
    CF06: {
      familyId: 'CF06',
      name: 'Configuration–Participant',
      specSection: '§9',
      principle: 'Qualified Yoga or active Dosha coexists with constrained participant(s); keeps existence, purity, potency, integrity, and deliverability distinct.',
    },
    CF07: {
      familyId: 'CF07',
      name: 'Configuration–Configuration',
      specSection: '§10',
      principle: 'Supporting Yoga and constraining Dosha affect a shared planet, house, or proposition without cancelling each other.',
    },
    CF08: {
      familyId: 'CF08',
      name: 'Modification',
      specSection: '§11',
      principle: 'Cancellation, mitigation, compensation, transformation, or conditional relief leaves original constraints and residual states inspectable.',
    },
    CF09: {
      familyId: 'CF09',
      name: 'Dependency',
      specSection: '§12',
      principle: 'Sign dispositor, Nakshatra lord, D9 dispositor, or collective cyclic core exhibit differing conditions.',
    },
    CF10: {
      familyId: 'CF10',
      name: 'Functional and Domain',
      specSection: '§13',
      principle: 'Natural significations, functional lordships (e.g. benefic + conditional maraka), or life-domain orientations diverge across domains.',
    },
    CF11: {
      familyId: 'CF11',
      name: 'Methodological',
      specSection: '§14',
      principle: 'Parashari, KP, Jaimini, Nakshatra, Ashtakavarga, or convention variants diverge at proposition level without premature hierarchy overrides.',
    },
    CF12: {
      familyId: 'CF12',
      name: 'Natal–Temporal',
      specSection: '§15',
      principle: 'Permanent natal potential vs temporal activation state separated cleanly (natal health never mutated by active Dasha/Gochar).',
    },
    CF13: {
      familyId: 'CF13',
      name: 'Computational and Input',
      specSection: '§16',
      principle: 'Input, convention, algorithm, boundary, data-integrity, or version discrepancies routed to foundational verification rather than interpretation.',
    },
    CF14: {
      familyId: 'CF14',
      name: 'Historical and Contextual',
      specSection: '§17',
      principle: 'Separation between permanent natal chart architecture and deferred/private life-context or historical consistency investigation.',
    },
  });

// ============================================================================
// 2. Authoritative 9 Relationship Classes (CR01–CR09, K07 v1.0 §23 & §33)
// ============================================================================

export const K07_RELATIONSHIP_CLASS_IDS = [
  'CR01',
  'CR02',
  'CR03',
  'CR04',
  'CR05',
  'CR06',
  'CR07',
  'CR08',
  'CR09',
] as const;

export type K07RelationshipClassId = (typeof K07_RELATIONSHIP_CLASS_IDS)[number];

export type K07RelationshipClassLabel =
  | 'Compatible coexistence'
  | 'Dimensional contrast'
  | 'Complementary findings'
  | 'Conditional opposition'
  | 'Modifying relationship'
  | 'Competing influence'
  | 'Methodological disagreement'
  | 'Direct contradiction'
  | 'Indeterminate relationship';

export type K07ClassificationSummaryBucket =
  | 'compatible'
  | 'contrasting'
  | 'competing'
  | 'contradictory';

export interface K07RelationshipClassSpec {
  classId: K07RelationshipClassId;
  label: K07RelationshipClassLabel;
  meaning: string;
  summaryBucket: K07ClassificationSummaryBucket;
  specSection: string;
}

export const K07_RELATIONSHIP_CLASS_CATALOG: Readonly<
  Record<K07RelationshipClassId, K07RelationshipClassSpec>
> = Object.freeze({
  CR01: {
    classId: 'CR01',
    label: 'Compatible coexistence',
    meaning: 'Both findings can hold cleanly within their respective scopes or frames.',
    summaryBucket: 'compatible',
    specSection: '§23',
  },
  CR02: {
    classId: 'CR02',
    label: 'Dimensional contrast',
    meaning: 'Different analytical properties or frames differ without opposing truth claims.',
    summaryBucket: 'contrasting',
    specSection: '§23',
  },
  CR03: {
    classId: 'CR03',
    label: 'Complementary findings',
    meaning: 'Different structural parts of a larger mechanism complement or qualify one another.',
    summaryBucket: 'compatible',
    specSection: '§23',
  },
  CR04: {
    classId: 'CR04',
    label: 'Conditional opposition',
    meaning: 'Findings compete under specific conditional gates, domains, or functional contexts.',
    summaryBucket: 'competing',
    specSection: '§23',
  },
  CR05: {
    classId: 'CR05',
    label: 'Modifying relationship',
    meaning: 'A rule-qualified modification alters operational expression without erasing baseline state.',
    summaryBucket: 'compatible',
    specSection: '§23',
  },
  CR06: {
    classId: 'CR06',
    label: 'Competing influence',
    meaning: 'Supporting and constraining influences operate in opposite directions on a shared target.',
    summaryBucket: 'competing',
    specSection: '§23',
  },
  CR07: {
    classId: 'CR07',
    label: 'Methodological disagreement',
    meaning: 'Incompatible propositions or threshold splits across analytical frameworks or conventions.',
    summaryBucket: 'competing',
    specSection: '§23',
  },
  CR08: {
    classId: 'CR08',
    label: 'Direct contradiction',
    meaning: 'Findings cannot both hold under identical aligned conditions (or identical computational inputs).',
    summaryBucket: 'contradictory',
    specSection: '§23',
  },
  CR09: {
    classId: 'CR09',
    label: 'Indeterminate relationship',
    meaning: 'Insufficient, missing, or unresolved prerequisites prevent definitive comparison.',
    summaryBucket: 'contrasting',
    specSection: '§23',
  },
});

// ============================================================================
// 3. Proposition Alignment Test (10 Axes, K07 v1.0 §22 & Master Plan §43)
// ============================================================================

export const K07_ALIGNMENT_AXES = [
  'subject',
  'targetProperty',
  'proposition',
  'chartFrame',
  'methodology',
  'temporalScope',
  'measurementMeaning',
  'units',
  'requiredConditions',
  'analyticalObjective',
] as const;

export type K07AlignmentAxisId = (typeof K07_ALIGNMENT_AXES)[number];

export interface K07AlignedSideSpec {
  label: string;
  subject: string;
  targetProperty: string;
  proposition: string;
  chartFrame: string;
  methodology: string;
  temporalScope: string;
  measurementMeaning: string;
  units: string | null;
  requiredConditions: string;
  analyticalObjective: string;
  polarity: 'supporting' | 'constraining' | 'neutral' | 'indeterminate';
  claimSignature: string;
  conventionsKey?: string;
  isComputationalFact?: boolean;
  evidenceIds?: string[];
}

export interface K07AxisComparisonResult {
  axis: K07AlignmentAxisId;
  match: 'identical' | 'compatible_distinct' | 'divergent' | 'missing';
  valueA: string | null;
  valueB: string | null;
  note: string;
}

export type K07AlignmentVerdict =
  | 'aligned_contradictory'
  | 'aligned_competing'
  | 'different_frame'
  | 'different_dimension'
  | 'different_methodology'
  | 'different_scope_or_proposition'
  | 'different_temporal_scope'
  | 'incompatible_units'
  | 'computational_discrepancy_same_inputs'
  | 'indeterminate_alignment';

export interface PropositionAlignmentAssessment {
  alignmentId: string;
  sideALabel: string;
  sideBLabel: string;
  axisComparisons: Record<K07AlignmentAxisId, K07AxisComparisonResult>;
  allTenAxesAligned: boolean;
  directlyComparable: boolean;
  directContradictionEligible: boolean;
  nonAstrologicallyReconcilable: boolean;
  alignmentVerdict: K07AlignmentVerdict;
  rationale: string;
}

// ============================================================================
// 4. Status Axes, Competing Math & Intensity vs Significance (§18–§20, §28, §33)
// ============================================================================

export type K07ConflictOrigin =
  | 'primary'
  | 'relational'
  | 'derived'
  | 'propagated'
  | 'emergent';

export type K07DetectionStatus =
  | 'established'
  | 'provisional'
  | 'suspected'
  | 'indeterminate';

export type K07ReconciliationStatus =
  | 'pending_phase7_reconciliation'
  | 'resolved'
  | 'partially_reconciled'
  | 'unresolved'
  | 'not_required';

export type K07RobustnessStatus =
  | 'stable'
  | 'sensitive'
  | 'untested'
  | 'indeterminate';

export type K07CompetingQuadrant =
  | 'strong_competing_forces'
  | 'support_dominant'
  | 'constraint_dominant'
  | 'limited_influence'
  | 'zero_input'
  | 'blocked_incompatible_units';

export interface K07CompetingMathInput {
  profileId: string;
  label: string;
  strengthS: number;
  challengeC: number;
  unitS: string | null;
  unitC: string | null;
  scaleCompatible?: boolean;
  modelRef?: 'safe_competing_ratio' | 'competing_influence_triple';
}

export interface K07CompetingMathProfile {
  profileId: string;
  label: string;
  valid: boolean;
  scaleCompatible: boolean;
  unitS: string | null;
  unitC: string | null;
  strengthS: number;
  challengeC: number;
  netOrientation: number | null;
  combinedIntensity: number | null;
  coexistenceIntensity: number | null;
  absoluteImbalance: number | null;
  relativeOrientation: number | null;
  relativeBalance: number | null;
  denominatorZeroGuardApplied: boolean;
  quadrant: K07CompetingQuadrant;
  blockedReason: string | null;
  modelRef: string;
  calibrationStatus: 'mathematical_invariant' | 'uncalibrated_synthetic_only';
  conflictSeverityIndexComputed: false;
  empiricalStatus: 'not_validated';
}

export interface K07IntensityVsSignificanceProfile {
  numericalIntensity: {
    computable: boolean;
    combinedIntensity: number | null;
    coexistenceIntensity: number | null;
    unit: string | null;
    note: string;
  };
  propositionRelevance: 'direct_core' | 'contextual_supporting' | 'indirect_dependency' | 'background';
  dependencyCriticality: 'mandatory_or_unique' | 'shared_upstream' | 'cyclic_core' | 'replaceable_or_low' | 'none';
  structuralSignificance: 'core_hub' | 'foundational' | 'domain_wide' | 'localized' | 'peripheral' | 'unassessed';
  contextualAuthority: string;
  resolutionDifficulty:
    | 'dimensional_non_conflict'
    | 'rule_qualified'
    | 'methodological_split'
    | 'irreconcilable_computational'
    | 'unresolved_no_approved_rule';
  persistence:
    | 'full_unmitigated'
    | 'partially_mitigated_residual_retained'
    | 'compensated_constraint_retained'
    | 'preserves_both_sides'
    | 'indeterminate';
  sensitivity: {
    status: K07RobustnessStatus;
    classes: string[];
    boundaryOrConventionSensitive: boolean;
  };
  methodologicalReliability: string;
  independence: {
    independenceGroupCount: number;
    hasDeduplicatedSharedOrigin: boolean;
    independenceStatus: string;
  };
  conflictSeverityIndexComputed: false;
}

// ============================================================================
// 5. Conflict Intelligence Record (CIR, §40) & Dependency Linking (§27–§29)
// ============================================================================

export interface K07ConflictDependencyLink {
  linkId: string;
  rootConflictId: string;
  dependentConflictId: string;
  propagationMechanism: string;
  sharedSubjectOrOrigin: string;
  validK04RelationshipRequired: boolean;
  evidenceDeduplicationApplied: true;
  note: string;
}

export interface ConflictIntelligenceRecord {
  schemaVersion: typeof K07_CIR_SCHEMA_VERSION;
  conflictId: string;
  chartVersion: string;
  conflictFamilies: K07ConflictFamilyId[];
  primaryConflictFamily: K07ConflictFamilyId;
  relationshipClass: K07RelationshipClassId;
  relationshipClassLabel: K07RelationshipClassLabel;
  classificationSummary: K07ClassificationSummaryBucket;
  origin: K07ConflictOrigin;
  subjects: string[];
  propositionRef: string;
  analyticalScope: string;
  supportingEvidenceIds: string[];
  constrainingEvidenceIds: string[];
  deduplicatedEvidenceCount: number;
  methodologicalRefs: string[];
  chartFrameRefs: string[];
  temporalScopeRefs: string[];
  alignmentAssessment: PropositionAlignmentAssessment;
  contextualAuthorityIds: string[];
  originalStateRefs: string[];
  interactionRefs: string[];
  structuralFindingRefs: string[];
  rootConflictIds: string[];
  dependentConflictIds: string[];
  independenceGroups: string[];
  /** Empty in Phase 6; populated strictly by Phase 7 Reconciliation Engine (RM01–RM08). */
  reconciliationRefs: string[];
  residualFindings: Array<{
    findingKey: string;
    summary: string;
    remainsActive: boolean;
  }>;
  detectionStatus: K07DetectionStatus;
  reconciliationStatus: K07ReconciliationStatus;
  robustnessStatus: K07RobustnessStatus;
  nonAstrologicallyReconcilable: boolean;
  issueRegisterRefs: string[];
  intensityVsSignificance: K07IntensityVsSignificanceProfile;
  competingMathProfile: K07CompetingMathProfile | null;
  applicableMeasurements: Array<{
    metric: string;
    value: number | string | boolean | null;
    unit: string | null;
    modelRef: string;
  }>;
  sensitivity: Package05SensitivityMetadata & { classes: string[] };
  unresolvedConditions: string[];
  verification: Package05VerificationMetadata & { propagatedTrust: string };
  ruleVersion: string;
  modificationMechanismHint?: 'I04' | 'I05' | 'I06' | 'I07' | null;
  prerequisiteHint?: {
    status: 'satisfied' | 'failed' | 'indeterminate';
    reason?: string;
  } | null;
  structuredRationale: {
    mechanismSummary: string;
    sideASummary: string;
    sideBSummary: string;
    independenceNote: string;
    nonCollapseNote: string;
  };
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 6. Phase 6 Detection & Classification Output Contract
// ============================================================================

export interface K07IssueRegisterSummaryItem {
  issueId: string;
  title: string;
  status: string;
  cirIds: string[];
  relationshipClasses: K07RelationshipClassId[];
  autoResolved: false;
}

export interface K07SyntheticConflictProbeInput {
  probeId: string;
  conflictFamilies: K07ConflictFamilyId[];
  origin: K07ConflictOrigin;
  subjects: string[];
  propositionRef: string;
  analyticalScope: string;
  sideA: K07AlignedSideSpec;
  sideB: K07AlignedSideSpec;
  mutuallyExclusiveClaims?: boolean;
  competingMath?: Omit<K07CompetingMathInput, 'profileId' | 'label'> | null;
  issueRegisterRefs?: string[];
  independenceGroups?: string[];
  rootKey?: string;
  dependsOnRootKey?: string | null;
  propagationMechanism?: string;
  propagationGates?: {
    hasValidK04Connectivity?: boolean;
    targetApplicable?: boolean;
    qualifiedK05Transmission?: boolean;
    retainsLineage?: boolean;
  };
  k05InteractionMechanismId?: 'I04' | 'I05' | 'I06' | 'I07' | null;
  prerequisiteHint?: {
    status: 'satisfied' | 'failed' | 'indeterminate';
    reason?: string;
  } | null;
}

export interface EvaluateK07DetectionOptions {
  syntheticCompetingMathProbes?: ReadonlyArray<K07CompetingMathInput>;
  syntheticConflictProbes?: ReadonlyArray<K07SyntheticConflictProbeInput>;
}

export interface K07DetectionAndClassificationResult {
  engineVersion: typeof K07_ENGINE_VERSION;
  cirSchemaVersion: typeof K07_CIR_SCHEMA_VERSION;
  sourceInputFingerprint: string;
  chartIdHash: string;
  generatedAtUtc: string;
  specGateNotice: {
    authoritativeSpecFile: 'CosmicCouncil_K07_Conflict_Intelligence_v1.0_8e4a84a1.md';
    missingSpecFile: 'CosmicCouncil_K07_Conflict_Intelligence_v1.0.docx';
    policyApplied: 'aligned_with_authoritative_k07_v1_0_phase6_detection_alignment_math_only';
  };
  cirRecords: ConflictIntelligenceRecord[];
  cirsByFamily: Record<K07ConflictFamilyId, string[]>;
  cirsByRelationshipClass: Record<K07RelationshipClassId, string[]>;
  alignmentAssessments: PropositionAlignmentAssessment[];
  competingMathProfiles: K07CompetingMathProfile[];
  conflictDependencyLinks: K07ConflictDependencyLink[];
  unreconcilableComputationalDiscrepancies: ConflictIntelligenceRecord[];
  issueRegisterFindingsSummary: K07IssueRegisterSummaryItem[];
  countsSummary: {
    totalCirs: number;
    familiesRepresented: number;
    relationshipClassesRepresented: number;
    unreconcilableComputationalCount: number;
    dependencyLinksCount: number;
    blockedDependencyPropagationsCount?: number;
    cyclesDetectedAndBlockedCount?: number;
    competingMathProfilesCount: number;
    issueRegisterCirsCount: number;
  };
  epistemicGuarantees: {
    mutatedK01Repository: false;
    mutatedK02State: false;
    mutatedK03Authority: false;
    mutatedK04Relational: false;
    mutatedK05Interaction: false;
    mutatedK06Structural: false;
    phase6OnlyReconciliationDeferredToPhase7: true;
    reconciliationRefsAllEmpty: true;
    conflictSeverityIndexComputed: false;
    incompatibleUnitSummationBlocked: true;
    directContradictionRequiresAlignedProposition: true;
    empiricalStatus: 'not_validated';
  };
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 7. Phase 7 — Reconciliation Mechanisms (RM01–RM08, §24), Matrix (§21), RER (§41)
// ============================================================================

export const K07_RECONCILIATION_SCHEMA_VERSION = 'k07.rer.1.0' as const;
export const K07_NCS_SCHEMA_VERSION = 'k07.ncs.1.0' as const;

export const K07_RECONCILIATION_MECHANISM_IDS = [
  'RM01',
  'RM02',
  'RM03',
  'RM04',
  'RM05',
  'RM06',
  'RM07',
  'RM08',
] as const;

export type K07ReconciliationMechanismId = (typeof K07_RECONCILIATION_MECHANISM_IDS)[number];

export interface K07ReconciliationMechanismSpec {
  mechanismId: K07ReconciliationMechanismId;
  ruleId: string;
  version: string;
  ruleFamily: 'conflict_reconciliation';
  ruleClassification: RuleMaturityStatus;
  mathematicalMaturityLevel: K05MathematicalMaturityLevel;
  verificationStatus: 'verified_internal' | 'methodological_convention';
  empiricalStatus: 'not_validated';
  name: string;
  treatment: string;
  specSection: string;
  isAstrologicalResolution: boolean;
  preservesBothFindings: boolean;
  intentionalNonResolution: boolean;
  sourceAttribution: {
    sourceType: 'classical' | 'proprietary';
    referenceCode: string;
    citation: string;
  };
  applicabilityContract: {
    eligibleRelationshipClasses: readonly K07RelationshipClassId[];
    excludedForComputationalDiscrepancy: boolean;
    requiresAlignedProposition: boolean;
    allowsProvisionalEvidence: boolean;
  };
  prerequisiteContract: {
    requiredPreconditions: readonly string[];
    failsWhenPreconditionFalse: boolean;
    indeterminateWhenPreconditionMissing: boolean;
  };
}

export const K07_RECONCILIATION_MECHANISM_CATALOG: Readonly<
  Record<K07ReconciliationMechanismId, K07ReconciliationMechanismSpec>
> = Object.freeze({
  RM01: {
    mechanismId: 'RM01',
    ruleId: 'K07_RM01_DIMENSIONAL_SEPARATION',
    version: '1.0.0',
    ruleFamily: 'conflict_reconciliation',
    ruleClassification: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L1',
    verificationStatus: 'verified_internal',
    empiricalStatus: 'not_validated',
    name: 'Dimensional separation',
    treatment: 'Capacity versus operating integrity',
    specSection: '§24',
    isAstrologicalResolution: true,
    preservesBothFindings: true,
    intentionalNonResolution: false,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K07_SEC24_RM01',
      citation: 'Separates distinct analytical properties (capacity vs operating integrity) without scalar collapse.',
    },
    applicabilityContract: {
      eligibleRelationshipClasses: ['CR01', 'CR02', 'CR03'],
      excludedForComputationalDiscrepancy: true,
      requiresAlignedProposition: false,
      allowsProvisionalEvidence: true,
    },
    prerequisiteContract: {
      requiredPreconditions: ['distinct_analytical_dimensions_verified'],
      failsWhenPreconditionFalse: true,
      indeterminateWhenPreconditionMissing: true,
    },
  },
  RM02: {
    mechanismId: 'RM02',
    ruleId: 'K07_RM02_SCOPE_SEPARATION',
    version: '1.0.0',
    ruleFamily: 'conflict_reconciliation',
    ruleClassification: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L2',
    verificationStatus: 'verified_internal',
    empiricalStatus: 'not_validated',
    name: 'Scope separation',
    treatment: 'Separate domains, frames and functions',
    specSection: '§24',
    isAstrologicalResolution: true,
    preservesBothFindings: true,
    intentionalNonResolution: false,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K07_SEC24_RM02',
      citation: 'Isolates divisional frames (D1/D9/D10), functional roles, and domain scopes without cross-frame erasure.',
    },
    applicabilityContract: {
      eligibleRelationshipClasses: ['CR01', 'CR02', 'CR03', 'CR04'],
      excludedForComputationalDiscrepancy: true,
      requiresAlignedProposition: false,
      allowsProvisionalEvidence: true,
    },
    prerequisiteContract: {
      requiredPreconditions: ['distinct_chart_frame_or_domain_scope_verified'],
      failsWhenPreconditionFalse: true,
      indeterminateWhenPreconditionMissing: true,
    },
  },
  RM03: {
    mechanismId: 'RM03',
    ruleId: 'K07_RM03_TEMPORAL_SEPARATION',
    version: '1.0.0',
    ruleFamily: 'conflict_reconciliation',
    ruleClassification: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L2',
    verificationStatus: 'verified_internal',
    empiricalStatus: 'not_validated',
    name: 'Temporal separation',
    treatment: 'Natal potential, activation and event timing',
    specSection: '§24',
    isAstrologicalResolution: true,
    preservesBothFindings: true,
    intentionalNonResolution: false,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K07_SEC24_RM03',
      citation: 'Quarantines permanent natal potential from transient Dasha/Gochar timing activation.',
    },
    applicabilityContract: {
      eligibleRelationshipClasses: ['CR01', 'CR02', 'CR04'],
      excludedForComputationalDiscrepancy: true,
      requiresAlignedProposition: false,
      allowsProvisionalEvidence: true,
    },
    prerequisiteContract: {
      requiredPreconditions: ['natal_vs_temporal_scope_distinction_verified'],
      failsWhenPreconditionFalse: true,
      indeterminateWhenPreconditionMissing: true,
    },
  },
  RM04: {
    mechanismId: 'RM04',
    ruleId: 'K07_RM04_CONDITIONAL_QUALIFICATION',
    version: '1.0.0',
    ruleFamily: 'conflict_reconciliation',
    ruleClassification: 'classical_qualification_rule',
    mathematicalMaturityLevel: 'L3',
    verificationStatus: 'verified_internal',
    empiricalStatus: 'not_validated',
    name: 'Conditional qualification',
    treatment: 'Identify circumstances of applicability',
    specSection: '§24',
    isAstrologicalResolution: true,
    preservesBothFindings: true,
    intentionalNonResolution: false,
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K07_SEC24_RM04',
      citation: 'Bounds competing functional roles or conditions by explicit classical circumstances of applicability.',
    },
    applicabilityContract: {
      eligibleRelationshipClasses: ['CR01', 'CR02', 'CR04'],
      excludedForComputationalDiscrepancy: true,
      requiresAlignedProposition: false,
      allowsProvisionalEvidence: true,
    },
    prerequisiteContract: {
      requiredPreconditions: ['explicit_applicability_conditions_present'],
      failsWhenPreconditionFalse: true,
      indeterminateWhenPreconditionMissing: true,
    },
  },
  RM05: {
    mechanismId: 'RM05',
    ruleId: 'K07_RM05_RULE_BASED_MODIFICATION',
    version: '1.0.0',
    ruleFamily: 'conflict_reconciliation',
    ruleClassification: 'classical_qualification_rule',
    mathematicalMaturityLevel: 'L3',
    verificationStatus: 'verified_internal',
    empiricalStatus: 'not_validated',
    name: 'Rule-based modification',
    treatment: 'Verified K05 or classical rule',
    specSection: '§24',
    isAstrologicalResolution: true,
    preservesBothFindings: true,
    intentionalNonResolution: false,
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K07_SEC24_RM05',
      citation: 'Applies verified K05 I04/I05/I06/I07 modification/cancellation/compensation while retaining original and residual states.',
    },
    applicabilityContract: {
      eligibleRelationshipClasses: ['CR05'],
      excludedForComputationalDiscrepancy: true,
      requiresAlignedProposition: false,
      allowsProvisionalEvidence: false,
    },
    prerequisiteContract: {
      requiredPreconditions: ['i01_classical_qualification_satisfied', 'original_and_residual_retained'],
      failsWhenPreconditionFalse: true,
      indeterminateWhenPreconditionMissing: true,
    },
  },
  RM06: {
    mechanismId: 'RM06',
    ruleId: 'K07_RM06_EVIDENCE_AUTHORITY',
    version: '1.0.0',
    ruleFamily: 'conflict_reconciliation',
    ruleClassification: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L2',
    verificationStatus: 'verified_internal',
    empiricalStatus: 'not_validated',
    name: 'Evidence authority',
    treatment: 'K03 contextual authority, not universal hierarchy',
    specSection: '§24',
    isAstrologicalResolution: true,
    preservesBothFindings: true,
    intentionalNonResolution: false,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K07_SEC24_RM06',
      citation: 'Applies K03 contextual authority (AC1–AC6) per objective rather than universal rank or max(AC*) precedence.',
    },
    applicabilityContract: {
      eligibleRelationshipClasses: ['CR01', 'CR02', 'CR04', 'CR06'],
      excludedForComputationalDiscrepancy: true,
      requiresAlignedProposition: false,
      allowsProvisionalEvidence: false,
    },
    prerequisiteContract: {
      requiredPreconditions: ['k03_contextual_authority_records_present', 'no_universal_ac_rank_override'],
      failsWhenPreconditionFalse: true,
      indeterminateWhenPreconditionMissing: true,
    },
  },
  RM07: {
    mechanismId: 'RM07',
    ruleId: 'K07_RM07_COMPUTATIONAL_RECONCILIATION',
    version: '1.0.0',
    ruleFamily: 'conflict_reconciliation',
    ruleClassification: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    verificationStatus: 'verified_internal',
    empiricalStatus: 'not_validated',
    name: 'Computational reconciliation',
    treatment: 'Foundational data, conventions, versions',
    specSection: '§24',
    isAstrologicalResolution: false,
    preservesBothFindings: true,
    intentionalNonResolution: false,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K07_SEC24_RM07',
      citation: 'Routes foundational data, threshold conventions, and software versions outside astrological interpretation.',
    },
    applicabilityContract: {
      eligibleRelationshipClasses: ['CR01', 'CR02', 'CR07', 'CR09'],
      excludedForComputationalDiscrepancy: false,
      requiresAlignedProposition: false,
      allowsProvisionalEvidence: true,
    },
    prerequisiteContract: {
      requiredPreconditions: ['convention_or_computational_scope_identified'],
      failsWhenPreconditionFalse: false,
      indeterminateWhenPreconditionMissing: true,
    },
  },
  RM08: {
    mechanismId: 'RM08',
    ruleId: 'K07_RM08_PRESERVED_COMPETING_FINDINGS',
    version: '1.0.0',
    ruleFamily: 'conflict_reconciliation',
    ruleClassification: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    verificationStatus: 'verified_internal',
    empiricalStatus: 'not_validated',
    name: 'Preserved competing findings',
    treatment: 'Retain both where no legitimate resolution exists',
    specSection: '§24',
    isAstrologicalResolution: false,
    preservesBothFindings: true,
    intentionalNonResolution: true,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K07_SEC24_RM08',
      citation: 'Intentional non-resolution retaining both findings transparently when no verified rule justifies resolution.',
    },
    applicabilityContract: {
      eligibleRelationshipClasses: ['CR01', 'CR02', 'CR03', 'CR04', 'CR05', 'CR06', 'CR07', 'CR08', 'CR09'],
      excludedForComputationalDiscrepancy: false,
      requiresAlignedProposition: false,
      allowsProvisionalEvidence: true,
    },
    prerequisiteContract: {
      requiredPreconditions: [],
      failsWhenPreconditionFalse: false,
      indeterminateWhenPreconditionMissing: false,
    },
  },
});

export class UnregisteredReconciliationRuleError extends Error {
  ruleId: string;
  constructor(ruleId: string) {
    super(`Unregistered K07 reconciliation rule or mechanism "${ruleId}".`);
    this.name = 'UnregisteredReconciliationRuleError';
    this.ruleId = ruleId;
  }
}

export type K07MechanismOutcomeKind =
  | 'dimensional_partition'
  | 'frame_or_scope_partition'
  | 'temporal_isolation'
  | 'conditional_applicability_bounded'
  | 'i05_qualified_cancellation_with_baseline_preserved'
  | 'i06_independent_compensation_residual_separate'
  | 'i04_i07_rule_modification_with_residual'
  | 'contextual_authority_scoped'
  | 'computational_quarantine'
  | 'intentional_non_resolution';

export type K07MatrixIntensityBand = 'high' | 'low' | 'unquantified';
export type K07MatrixResolvabilityBand = 'limited' | 'greater';
export type K07MatrixOutcomeCell =
  | 'major_unresolved_preserve'
  | 'major_reconcilable_apply_qualified'
  | 'minor_unresolved_retain_uncertainty'
  | 'minor_reconcilable_routine'
  | 'unquantified_unresolved_preserve'
  | 'unquantified_reconcilable_qualified';

export interface ConflictResolutionMatrixEntry {
  conflictId: string;
  intensityBand: K07MatrixIntensityBand;
  intensityBasis:
    | 'unquantified_categorical_or_multi_unit'
    | 'calibrated_numeric_model'
    | 'uncalibrated_illustrative_numeric_probe';
  structuralProminence: K07IntensityVsSignificanceProfile['structuralSignificance'];
  resolvabilityBand: K07MatrixResolvabilityBand;
  matrixCell: K07MatrixOutcomeCell;
  recommendedMechanismId: K07ReconciliationMechanismId;
  forbidsMaxStrengthOrMaxRankAutoResolution: true;
  rationale: string;
}

export interface K07ReconciliationLedgerStage {
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6;
  stageKey:
    | '01_original_findings'
    | '02_qualification'
    | '03_applicable_mechanisms'
    | '04_execution'
    | '05_residual_conflict'
    | '06_status';
  summary: string;
  refs: string[];
}

export interface K07ResidualConflictState {
  originalConstraint: {
    value: number | null;
    unit: string | null;
    label: string;
  };
  mitigationApplied: {
    ruleRef: string | null;
    proportion: number | null;
    proportionCalibrationStatus: 'calibrated_classical' | 'uncalibrated_synthetic_only' | 'categorical_only';
    summary: string;
  };
  residualConstraint: {
    value: number | null;
    unit: string | null;
    label: string;
    remainsVisible: true;
  };
  compensatingSupport: {
    channelCount: number;
    supportValue: number | null;
    unit: string | null;
    labels: string[];
    separateFromCancellation: true;
  };
  computationalFormulaUsed: string | null;
}

export interface K07ResidualCandidateMathResult {
  probeId: string;
  label: string;
  originalConstraint: number;
  mitigationProportion: number;
  residualConstraint: number;
  compensatingSupport: number;
  unit: string;
  calibrationStatus: 'uncalibrated_synthetic_only';
  separateCompensationPreserved: true;
  empiricalStatus: 'not_validated';
}

export interface ReconciliationExecutionRecord {
  schemaVersion: typeof K07_RECONCILIATION_SCHEMA_VERSION;
  id: string;
  conflictRef: string;
  mechanismId: K07ReconciliationMechanismId;
  mechanismName: string;
  mechanismRuleVersion: string;
  mechanismMaturityClassification: RuleMaturityStatus;
  mechanismMaturityLevel: K05MathematicalMaturityLevel;
  mechanismVerificationStatus: 'verified_internal' | 'methodological_convention';
  mechanismOutcomeKind: K07MechanismOutcomeKind;
  applicableRuleRefs: string[];
  originalFindingRefs: string[];
  qualifyingEvidenceRefs: string[];
  prerequisitesSatisfied: boolean;
  unresolvedPrerequisites: string[];
  failedPrerequisites: string[];
  prerequisiteEvaluation: {
    outcome: 'satisfied' | 'failed' | 'indeterminate' | 'blocked_policy' | 'blocked_computational';
    checkedPreconditions: string[];
    unresolvedPrerequisites: string[];
    failedPrerequisites: string[];
  };
  modifiedFindingRefs: string[];
  residualFindingRefs: string[];
  preservedFindingRefs: string[];
  executionStatus: AnalyticalExecutionStatus;
  verificationStatus: Package05VerificationMetadata & { propagatedTrust: string };
  methodology: string;
  ruleVersion: string;
  rationale: string;
  intentionalNonResolution: boolean;
  blockedFromAstrologicalReconciliation: boolean;
  reconciliationLedgerStages: K07ReconciliationLedgerStage[];
  residualState: K07ResidualConflictState | null;
  envelope: Package05RecordEnvelope;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 8. Phase 7 — CDG Clusters (§27–§29), 10 NCS Fingerprints (§30), 7 Sensitivity Classes (§31), Stability Matrix (§32) & 4 Status Axes (§33)
// ============================================================================

export interface K07ConflictOriginCluster {
  clusterId: string;
  origin: K07ConflictOrigin;
  rootConflictId: string;
  dependentConflictIds: string[];
  sharedEvidenceOriginIds: string[];
  deduplicatedEvidenceCount: number;
  propagationVerified: boolean;
  cycleAmplificationBlocked: true;
}

export interface K07ConflictDependencyGraphSummary {
  rootConflictIds: string[];
  dependentConflictIds: string[];
  links: K07ConflictDependencyLink[];
  clusters: K07ConflictOriginCluster[];
  countsByOrigin: Record<K07ConflictOrigin, number>;
  propagationGatesEnforced: readonly ['Connectivity', 'Applicability', 'Transmission', 'Lineage'];
  blockedPropagationAttemptsCount: number;
  cyclesDetectedAndBlockedCount: number;
}

export const K07_NCS_FINGERPRINT_IDS = [
  'capacity_integrity_contrast',
  'authority_vulnerability_contrast',
  'divisional_polarisation',
  'configuration_tension',
  'dependency_tension',
  'compensated_constraint',
  'concentrated_conflict',
  'distributed_conflict',
  'foundational_tension',
  'methodological_divergence',
] as const;

export type K07NcsFingerprintId = (typeof K07_NCS_FINGERPRINT_IDS)[number];

export interface K07NcsFingerprintEntry {
  fingerprintId: K07NcsFingerprintId;
  title: string;
  active: boolean;
  supportingConflictIds: string[];
  primarySubjects: string[];
  description: string;
  isStructuralModelDescriptorNotPrediction: true;
}

export interface NatalConflictSignature {
  schemaVersion: typeof K07_NCS_SCHEMA_VERSION;
  chartIdHash: string;
  sourceInputFingerprint: string;
  fingerprints: Record<K07NcsFingerprintId, K07NcsFingerprintEntry>;
  activeFingerprintIds: K07NcsFingerprintId[];
  countsSummary: {
    activeFingerprintsCount: number;
    totalFingerprintsDefined: 10;
  };
  empiricalStatus: 'not_validated';
}

export const K07_SENSITIVITY_CLASS_IDS = [
  'robust',
  'boundary-sensitive',
  'convention-sensitive',
  'method-sensitive',
  'rule-sensitive',
  'evidence-sensitive',
  'context-sensitive',
] as const;

export type K07SensitivityClassId = (typeof K07_SENSITIVITY_CLASS_IDS)[number];

export type K07StabilityCellState = 'present' | 'absent' | 'not_tested' | 'indeterminate';

export interface K07ConflictStabilityMatrixRow {
  conflictId: string;
  propositionRef: string;
  primaryConflictFamily: K07ConflictFamilyId;
  subjects: string[];
  sensitivityClasses: K07SensitivityClassId[];
  robustnessStatus: K07RobustnessStatus;
  base: K07StabilityCellState;
  minus5Min: K07StabilityCellState;
  plus5Min: K07StabilityCellState;
  altRule: K07StabilityCellState;
  evidenceRationale: string;
}

export interface K07ConflictStabilityMatrix {
  scenariosEvaluated: string[];
  rows: K07ConflictStabilityMatrixRow[];
  countsBySensitivityClass: Record<K07SensitivityClassId, number>;
  countsByRobustnessStatus: Record<K07RobustnessStatus, number>;
}

export interface K07FourAxisStatusDistribution {
  detection: Record<K07DetectionStatus, number>;
  classification: Record<K07ClassificationSummaryBucket, number>;
  reconciliation: Record<Exclude<K07ReconciliationStatus, 'pending_phase7_reconciliation'>, number>;
  robustness: Record<K07RobustnessStatus, number>;
}

export interface K07FocusedConsumptionView {
  schemaVersion: typeof K07_CIR_SCHEMA_VERSION;
  engineVersion: typeof K07_ENGINE_VERSION;
  chartIdHash: string;
  sourceInputFingerprint: string;
  strictNonProvisional: boolean;
  activeNcsFingerprintIds: K07NcsFingerprintId[];
  fourAxisStatusDistribution: K07FourAxisStatusDistribution;
  countsSummary: {
    totalCirs: number;
    totalRers: number;
    familiesRepresented: number;
    relationshipClassesRepresented: number;
    mechanismsRepresented: number;
    unreconcilableComputationalCount: number;
    dependencyLinksCount: number;
    clustersCount: number;
    issueRegisterOpenCount: number;
  };
  mechanismCounts: Record<K07ReconciliationMechanismId, number>;
  issueRegisterOpenIds: string[];
  highlightConflicts: Array<{
    conflictId: string;
    primaryConflictFamily: K07ConflictFamilyId;
    relationshipClass: K07RelationshipClassId;
    mechanismId: K07ReconciliationMechanismId;
    detectionStatus: K07DetectionStatus;
    reconciliationStatus: K07ReconciliationStatus;
    robustnessStatus: K07RobustnessStatus;
    subjects: string[];
    propositionRef: string;
    rerId: string;
  }>;
  empiricalStatus: 'not_validated';
}

export interface EvaluateK07ReconciliationOptions extends EvaluateK07DetectionOptions {
  strictNonProvisional?: boolean;
  residualCandidateProbes?: ReadonlyArray<{
    probeId: string;
    label: string;
    originalConstraint: number;
    mitigationProportion: number;
    compensatingSupport: number;
    unit: string;
  }>;
}

export interface AnalyticalKernelK07ConflictResult {
  engineVersion: typeof K07_ENGINE_VERSION;
  cirSchemaVersion: typeof K07_CIR_SCHEMA_VERSION;
  rerSchemaVersion: typeof K07_RECONCILIATION_SCHEMA_VERSION;
  ncsSchemaVersion: typeof K07_NCS_SCHEMA_VERSION;
  sourceInputFingerprint: string;
  chartIdHash: string;
  generatedAtUtc: string;
  strictNonProvisional: boolean;
  cirRecords: ConflictIntelligenceRecord[];
  cirsByFamily: Record<K07ConflictFamilyId, string[]>;
  cirsByRelationshipClass: Record<K07RelationshipClassId, string[]>;
  cirsByMechanism: Record<K07ReconciliationMechanismId, string[]>;
  alignmentAssessments: PropositionAlignmentAssessment[];
  competingMathProfiles: K07CompetingMathProfile[];
  conflictResolutionMatrix: ConflictResolutionMatrixEntry[];
  reconciliationExecutionRecords: ReconciliationExecutionRecord[];
  residualCandidateProbes: K07ResidualCandidateMathResult[];
  conflictDependencyGraph: K07ConflictDependencyGraphSummary;
  natalConflictSignature: NatalConflictSignature;
  conflictStabilityMatrix: K07ConflictStabilityMatrix;
  fourAxisStatusDistribution: K07FourAxisStatusDistribution;
  unreconcilableComputationalDiscrepancies: ConflictIntelligenceRecord[];
  issueRegisterFindingsSummary: K07IssueRegisterSummaryItem[];
  focusedConsumption: K07FocusedConsumptionView;
  countsSummary: {
    totalCirs: number;
    totalRers: number;
    familiesRepresented: number;
    relationshipClassesRepresented: number;
    mechanismsRepresented: number;
    unreconcilableComputationalCount: number;
    dependencyLinksCount: number;
    clustersCount: number;
    competingMathProfilesCount: number;
    issueRegisterCirsCount: number;
  };
  epistemicGuarantees: {
    mutatedK01Repository: false;
    mutatedK02State: false;
    mutatedK03Authority: false;
    mutatedK04Relational: false;
    mutatedK05Interaction: false;
    mutatedK06Structural: false;
    forbidsMaxStrengthOrRankOverride: true;
    computationalDiscrepanciesBlockedFromAstrologicalReconciliation: true;
    indeterminateNeverTreatedAsContradiction: true;
    qualitativeClassificationsAvoidUncalibratedThresholds: true;
    package04IssuesRemainExplicitlyOpen: true;
    conflictSeverityIndexComputed: false;
    incompatibleUnitSummationBlocked: true;
    directContradictionRequiresAlignedProposition: true;
    empiricalStatus: 'not_validated';
  };
  empiricalStatus: 'not_validated';
}

