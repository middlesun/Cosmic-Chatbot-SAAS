/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K10 Investigation, Adjudication & REFINE Contracts
 *
 * Implements Phase P1 (Batch A.1 / DEV09):
 *  - Shared Proposition, Hypothesis, Dependency Node & AnalyticalFinding contracts
 *  - 10-Dimension Evidence Sufficiency Ledger (§T08.13 / K10)
 *  - K01-Rooted Evidence Lineage Audit & Deduplication (collapses redundant views of same placement
 *    while preserving distinct analytical mechanisms/frames separately)
 *  - K07 + K03 Contradiction Detection, Authority Reassessment & Preservation (zero silent averaging)
 *  - Counter-Analysis Challenge Engine (disconfirming hypotheses, K08 prerequisite failures, D9 divergence,
 *    Q08 sensitivity/boundary checks, provisional Shadbala/Bhavabala downgrades)
 *  - Full Intellectual REFINE State Machine (16 operations across 10 core responsibilities,
 *    capable of weakening, constraining, overturning, or requesting bounded follow-up gaps)
 *  - Clean Extensibility Hooks for T08 Temporal Adjudication (Batch D) and O01–O12 Orchestrator (Batch B)
 *
 * Authoritative References:
 *  - /docs/specs/CosmicCouncil_Final_Foundational_Development_Master_v1.0_7643de8c.md
 *  - /docs/specs/CosmicCouncil_Implementation_Approval_Directive_2026-12-05.md
 *
 * Pure TypeScript / Web-standard contracts (ZERO `node:*` imports; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO upstream K01–K09 / Q01–Q08 mutation.
 */

import type { ChartIntelligenceOutputCategory } from './dev08aGovernanceRegistry';
import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type {
  AuthorityClassification,
  K03EvidenceIndependenceClassification,
} from './k03Types';
import type {
  ThreeValuedLogicValue,
} from './k05Types';
import type {
  K07ConflictFamilyId,
  K07ReconciliationMechanismId,
  K07RelationshipClassId,
} from './k07Types';
import type {
  DeliverabilityStatus,
  K08CompleteDeliverabilityResult,
  K08CoreDeliverabilityResult,
  K08DomainId,
  PrerequisiteQualificationStatus,
} from './k08Types';
import type { Q07Q08CombinedPackageResult } from './q07q08Pipeline';
import type {
  Q08DependabilityClass,
  Q08DependabilityDimensionId,
  Q08RobustCoreBucketId,
} from './q08Types';
import type {
  CanonicalEvidenceFrame,
  EmpiricalValidationStatus,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';

export const K10_ENGINE_VERSION = 'k10.1.0' as const;
export const K10_SCHEMA_VERSION = 'k10.adjudication.1.0' as const;
export const R09_ADJUDICATION_REGISTRY_VERSION = 'k10.r09.1.0' as const;

// ============================================================================
// 1. Canonical K10 Constants, Dimensions, Operations & Verdict Taxonomy
// ============================================================================

export const K10_EVIDENCE_SUFFICIENCY_DIMENSIONS = [
  'natal_evidence_adequacy',
  'functional_pathway_adequacy',
  'contextual_authority_adequacy',
  'sensitivity_and_robustness',
  'contradictory_evidence_coverage',
  'evidence_independence_integrity',
  'methodological_compatibility',
  'chronological_readiness',
  'activation_readiness',
  'resolution_stability',
] as const;

export type K10EvidenceSufficiencyDimensionId =
  (typeof K10_EVIDENCE_SUFFICIENCY_DIMENSIONS)[number];

export const K10_COUNTER_ANALYSIS_CATEGORIES = [
  'qualification_challenge',
  'authority_challenge',
  'dependency_challenge',
  'activation_challenge',
  'deliverability_challenge',
  'timing_challenge',
  'independence_challenge',
  'alternative_hypothesis_challenge',
  'context_challenge',
  'precision_challenge',
] as const;

export type K10CounterAnalysisCategory = (typeof K10_COUNTER_ANALYSIS_CATEGORIES)[number];

export const K10_REFINE_RESPONSIBILITIES = [
  'evidence_verification',
  'lineage_audit',
  'proposition_alignment',
  'authority_reassessment',
  'counter_analysis',
  'functional_reconstruction',
  'conflict_adjudication',
  'temporal_adjudication',
  'conclusion_limitation',
  'synthesis',
] as const;

export type K10RefineResponsibilityId = (typeof K10_REFINE_RESPONSIBILITIES)[number];

export const K10_REFINE_OPERATION_TYPES = [
  'verify',
  'deduplicate',
  'qualify',
  'align',
  'prioritise',
  'reconstruct',
  'challenge',
  'compare',
  'reconcile',
  'preserve',
  'recalculate',
  'stress_test',
  'refine',
  'limit',
  'synthesise',
  'record',
] as const;

export type K10RefineOperationType = (typeof K10_REFINE_OPERATION_TYPES)[number];

export const K10_ADJUDICATED_VERDICTS = [
  'established',
  'conditional',
  'constrained',
  'contested',
  'insufficient_evidence',
  'unsupported',
] as const;

export type K10AdjudicatedVerdict = (typeof K10_ADJUDICATED_VERDICTS)[number];

export type K10FindingDirection =
  | 'supporting'
  | 'constraining'
  | 'modifying'
  | 'neutral'
  | 'unresolved';

export type K10QualificationStatus =
  | 'qualified'
  | 'qualified_with_caveats'
  | 'conditional'
  | 'failed'
  | 'provisional_only'
  | 'indeterminate'
  | 'excluded';

// ============================================================================
// 2. Propositions, Hypotheses, Dependency Nodes & Toolkit Findings
// ============================================================================

export type K10PropositionKind =
  | 'configuration_promise'
  | 'planetary_function_delivery'
  | 'house_matter_deliverability'
  | 'domain_deliverability'
  | 'temporal_window_proposition'
  | 'comparative_chart_proposition';

export interface K10Proposition {
  propositionId: string;
  title: string;
  statement: string;
  propositionKind: K10PropositionKind;
  domain: K08DomainId | 'general' | 'temporal';
  targetSubjects: PlanetaryStateSubjectName[];
  targetHouses: number[];
  targetFunctionRefs: string[];
  targetConfigurationIds: string[];
  methodologyScope: readonly ('vedic_parashari' | 'kp' | 'jaimini' | 'western_tropical' | 'cross_tradition')[];
  /** Initial hypothesis verdict prior to REFINE cross-examination */
  initialProposedVerdict: K10AdjudicatedVerdict;
  /** Optional T08 temporal proposition extension slot (remains null for natal K10) */
  temporalExtensionSlot: K10TemporalPropositionExtension | null;
}

export interface K10Hypothesis {
  hypothesisId: string;
  propositionId: string;
  stance: 'primary' | 'competing_alternative' | 'disconfirming';
  label: string;
  claim: string;
  supportingMechanismRefs: string[];
  constrainingMechanismRefs: string[];
  prerequisiteIds: string[];
  distinguishingConditions: string[];
  initialStrengthAssessment: 'strong_candidate' | 'moderate_candidate' | 'weak_or_fragile' | 'untested';
}

export interface K10PrerequisiteNode {
  prerequisiteId: string;
  propositionId: string;
  label: string;
  role: 'mandatory' | 'enabling' | 'reinforcing' | 'compensating' | 'alternative' | 'contextual';
  qualificationStatus: PrerequisiteQualificationStatus;
  threeValuedResult: ThreeValuedLogicValue;
  sourceLayer: 'K03' | 'K05' | 'K08' | 'Q08' | 'K10';
  sourceRefId: string;
  requiredEvidenceIds: string[];
  blockingReason: string | null;
  rationale: string;
}

/**
 * Shared AnalyticalFinding contract aligned with Analytical Toolkit §35
 * + explicit K01 root origin metadata for K10 lineage deduplication.
 */
export interface K10InvestigationFinding {
  id: string;
  propositionRef: string;
  methodologyRef: string;
  chartFrame: CanonicalEvidenceFrame | string;
  observation: string;
  analyticalClaim: string;
  direction: K10FindingDirection;
  qualificationStatus: K10QualificationStatus;
  evidenceRefs: string[];
  /** Canonical K01 ancestor evidence IDs used to separate true independence from derived views */
  k01RootOriginIds: string[];
  /** Distinct analytical mechanism tag (e.g., D1_dignity, D9_navamsa, K08_pathway, Q08_boundary) */
  analyticalMechanismTag: string;
  ruleRefs: string[];
  prerequisiteRefs: string[];
  contradictionRefs: string[];
  limitations: string[];
  followUpQuestions: string[];
  /** Optional explicit K03 authority override or pre-computed authority hint */
  authorityClassificationHint?: AuthorityClassification;
  trustCeiling: PropagatedTrustLevel;
  outputCategory: ChartIntelligenceOutputCategory;
  isProvisional: boolean;
}

// ============================================================================
// 3. K01-Rooted Evidence Lineage Audit & Deduplication Contracts
// ============================================================================

export type K10DedupGroupDisposition =
  | 'independent_unit'
  | 'collapsed_derived_duplicate'
  | 'partial_overlap_capped'
  | 'preserved_distinct_mechanism';

export interface K10LineageClusterRecord {
  clusterId: string;
  k01RootOriginId: string;
  k01RootObservationCode: string | null;
  subjectLabel: string;
  representativeFindingId: string;
  memberFindingIds: string[];
  collapsedDuplicateFindingIds: string[];
  preservedDistinctFindingIds: string[];
  partialOverlapFindingIds: string[];
  k01OverlapClassification: K03EvidenceIndependenceClassification | 'independent';
  disposition: K10DedupGroupDisposition;
  independentWeightUnits: 1;
  rationale: string;
}

export interface K10LineageDedupAudit {
  auditId: string;
  propositionId: string;
  rawFindingCount: number;
  rawSupportingClaimCount: number;
  rawConstrainingClaimCount: number;
  independentSupportingUnitCount: number;
  independentConstrainingUnitCount: number;
  independentModifyingUnitCount: number;
  collapsedDuplicateCount: number;
  preservedDistinctMechanismCount: number;
  k01RootClusters: K10LineageClusterRecord[];
  findingDispositions: Record<string, K10DedupGroupDisposition>;
  doubleCountingPrevented: boolean;
  summaryNote: string;
}

// ============================================================================
// 4. Contradiction Outcome & Counter-Analysis Challenge Contracts
// ============================================================================

export interface K10ContradictionOutcome {
  contradictionId: string;
  propositionId: string;
  sourceCirId: string | null;
  conflictFamily: K07ConflictFamilyId;
  relationshipClass: K07RelationshipClassId;
  reconciliationMechanism: K07ReconciliationMechanismId;
  sideAFindingRefs: string[];
  sideBFindingRefs: string[];
  sideAHighestAuthority: AuthorityClassification;
  sideBHighestAuthority: AuthorityClassification;
  authorityDifferentialNote: string;
  alignedOnSameProposition: boolean;
  preservesBothFindings: true;
  resolutionOutcome:
    | 'side_a_higher_authority_qualified'
    | 'side_b_higher_authority_qualified'
    | 'scoped_partition_compatible'
    | 'unresolved_active_contradiction'
    | 'computational_quarantine_non_astrological';
  caveats: string[];
  rationale: string;
}

export interface K10CounterAnalysisChallenge {
  challengeId: string;
  propositionId: string;
  category: K10CounterAnalysisCategory;
  severity: 'critical' | 'major' | 'moderate' | 'advisory';
  targetClaimOrFindingId: string;
  disconfirmingHypothesis: string;
  triggerSource: 'K03_authority' | 'K05_modification' | 'K07_conflict' | 'K08_deliverability' | 'Q08_dependability' | 'K01_lineage' | 'external_runtime_hook';
  supportingEvidenceIds: string[];
  ruleRefs: string[];
  challengeOutcome:
    | 'overturns_primary_claim'
    | 'downgrades_or_constrains'
    | 'exposes_missing_prerequisite'
    | 'flags_sensitivity_boundary'
    | 'rebutted_by_higher_authority_evidence';
  impactedVerdictFloor: K10AdjudicatedVerdict | null;
  rationale: string;
}

// ============================================================================
// 5. 10-Dimension Evidence Sufficiency Ledger (§T08.13)
// ============================================================================

export type K10SufficiencyDimensionStatus =
  | 'sufficient'
  | 'partial_with_caveats'
  | 'insufficient'
  | 'contested'
  | 'not_applicable_in_natal_scope';

export interface K10SufficiencyDimensionRecord {
  dimensionId: K10EvidenceSufficiencyDimensionId;
  status: K10SufficiencyDimensionStatus;
  supportingItemCount: number;
  independentRootCount: number;
  provisionalItemCount: number;
  blockedItemCount: number;
  caveats: string[];
  rationale: string;
}

export interface K10EvidenceSufficiencyLedger {
  ledgerId: string;
  propositionId: string;
  dimensions: Record<K10EvidenceSufficiencyDimensionId, K10SufficiencyDimensionRecord>;
  overallSufficiencyTier: 'adequate' | 'conditional_or_partial' | 'insufficient' | 'contested';
  missingRequiredInputs: string[];
  provisionalDependencies: string[];
  /** Chronological/activation stay non-limiting in pure natal mode unless T08 data is supplied */
  natalTemporalScopeBoundaryEnforced: boolean;
}

// ============================================================================
// 6. REFINE State Machine Audit, Follow-Up Gaps & Verdict Contracts
// ============================================================================

export interface K10RefineOperationAuditEntry {
  stepOrder: number;
  responsibility: K10RefineResponsibilityId;
  operation: K10RefineOperationType;
  ruleId: string;
  inputsInspectedCount: number;
  stateBefore: K10AdjudicatedVerdict;
  stateAfter: K10AdjudicatedVerdict;
  outcomeSummary: string;
  affectedFindingIds: string[];
}

export interface K10FollowUpGapRequest {
  gapId: string;
  propositionId: string;
  gapKind:
    | 'missing_divisional_chart'
    | 'missing_quantitative_strength'
    | 'birth_time_boundary_ambiguity'
    | 'unresolved_contradiction_probe'
    | 'dispositor_or_kp_verification'
    | 'temporal_ephemeris_needed';
  targetSubjects: string[];
  recommendedToolOrData: string;
  priority: 'high' | 'medium' | 'low';
  rationale: string;
}

export interface K10RefineVerdict {
  propositionId: string;
  initialProposedVerdict: K10AdjudicatedVerdict;
  adjudicatedVerdict: K10AdjudicatedVerdict;
  verdictChangedFromInitial: boolean;
  verdictChangeDirection:
    | 'unchanged'
    | 'weakened_or_constrained'
    | 'overturned_unsupported'
    | 'downgraded_insufficient_evidence'
    | 'escalated_contested'
    | 'strengthened_after_audit';
  overturnedFindingRefs: string[];
  weakenedFindingRefs: string[];
  preservedFindingRefs: string[];
  highestSupportingAuthority: AuthorityClassification;
  highestConstrainingAuthority: AuthorityClassification;
  dependabilityCeiling: Q08DependabilityClass | 'unknown';
  robustCoreBucket: Q08RobustCoreBucketId | 'unmapped';
  qualifyingConditions: string[];
  constraintsAndBottlenecks: string[];
  limitations: string[];
  unresolvedTensions: string[];
  followUpGapRequests: K10FollowUpGapRequest[];
  boundedFollowUpPassTriggered: boolean;
  adjudicationSummary: string;
  /** Epistemic guard: empirical validation remains strictly 'not_validated' */
  empiricalStatus: EmpiricalValidationStatus;
}

// ============================================================================
// 7. T08 Temporal & O01–O12 Orchestration Extensibility Hooks
// ============================================================================

export interface K10TemporalPropositionExtension {
  targetDateIso?: string | null;
  validFromIso?: string | null;
  validToIso?: string | null;
  knowledgeCutoffIso?: string | null;
  evaluationMode?: 'retrospective' | 'prospective_frozen' | 'natal_only';
  activeDashaChain?: string[];
  transitSnapshotRefs?: string[];
  ephemerisPrecisionTier?: 'swiss_or_verified' | 'provider_reported' | 'unavailable';
  prospectiveRecordHash?: string | null;
}

export interface K10TemporalAdjudicationExtensionResult {
  temporalHookInvoked: boolean;
  temporalScope: 'natal_invariant_only' | 't08_temporal_overlay_attached';
  chronologicalReadinessNote: string;
  activationReadinessNote: string;
  precisionCeilingNote: string;
  bitemporalMetadataPreserved: K10TemporalPropositionExtension | null;
}

export interface K10ExternalChallengeHookInput {
  proposition: K10Proposition;
  findings: readonly K10InvestigationFinding[];
  lineageAudit: K10LineageDedupAudit;
  contradictions: readonly K10ContradictionOutcome[];
  deterministicChallenges: readonly K10CounterAnalysisChallenge[];
}

/**
 * Optional read-only extension hook for Batch B (`O01–O12`) or Batch D (`T08`)
 * to inject additional deterministic/structural counter-challenges or temporal checks
 * without altering K10's zero-LLM core.
 */
export type K10ExternalChallengeHook = (
  ctx: K10ExternalChallengeHookInput
) => readonly K10CounterAnalysisChallenge[];

export interface K10RuleRegistrySnapshot {
  registryVersion: typeof R09_ADJUDICATION_REGISTRY_VERSION;
  totalRules: number;
  rules: readonly R09AdjudicationRuleDefinition[];
}

export interface R09AdjudicationRuleDefinition {
  ruleId: string;
  version: string;
  responsibility: K10RefineResponsibilityId;
  operation: K10RefineOperationType;
  title: string;
  specRef: string;
  governingInvariant: string;
  provisionalHandling: 'preserve_caveat_cap_verdict' | 'exclude_from_decisive' | 'mark_insufficient';
}

export class UnregisteredAdjudicationRuleError extends Error {
  ruleId: string;
  constructor(ruleId: string) {
    super(`Unregistered R09 adjudication rule "${ruleId}".`);
    this.name = 'UnregisteredAdjudicationRuleError';
    this.ruleId = ruleId;
  }
}

// ============================================================================
// 8. Top-Level K10 Input & AdjudicationBundle Output Contracts
// ============================================================================

export interface EvaluateK10AdjudicationInput {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  q07q08: Q07Q08CombinedPackageResult;
  k08Deliverability: K08CoreDeliverabilityResult | K08CompleteDeliverabilityResult;
  /** Optional explicit propositions (if omitted, deterministic core natal propositions are synthesized from K06/K08) */
  propositions?: readonly K10Proposition[];
  /** Optional externally supplied investigation findings (e.g., from Toolkit AT01–AT08 or O01–O12 rounds) */
  externalFindings?: readonly K10InvestigationFinding[];
  /** Optional hypotheses to stress-test alongside auto-derived competing/disconfirming hypotheses */
  externalHypotheses?: readonly K10Hypothesis[];
  /** Optional external counter-challenge hook for O01–O12 or T08 integration */
  externalChallengeHook?: K10ExternalChallengeHook;
  /** Optional T08 temporal proposition context (natal mode leaves null) */
  temporalContext?: K10TemporalPropositionExtension | null;
  /** Maximum follow-up gap requests returned per proposition (default 3, bounded) */
  maxFollowUpGapsPerProposition?: number;
}

export interface K10PropositionAdjudicationResult {
  proposition: K10Proposition;
  hypotheses: K10Hypothesis[];
  prerequisiteNodes: K10PrerequisiteNode[];
  rawFindings: K10InvestigationFinding[];
  lineageDedupAudit: K10LineageDedupAudit;
  contradictions: K10ContradictionOutcome[];
  counterAnalysisChallenges: K10CounterAnalysisChallenge[];
  sufficiencyLedger: K10EvidenceSufficiencyLedger;
  refineAuditTrail: K10RefineOperationAuditEntry[];
  verdict: K10RefineVerdict;
  temporalExtensionResult: K10TemporalAdjudicationExtensionResult;
}

export interface K10AdjudicationBundle {
  schemaVersion: typeof K10_SCHEMA_VERSION;
  engineVersion: typeof K10_ENGINE_VERSION;
  registryVersion: typeof R09_ADJUDICATION_REGISTRY_VERSION;
  sourceInputFingerprint: string;
  chartVersion: string;
  k10Hash: string;
  r09RulesExecuted: string[];
  r09RegistrySnapshot: K10RuleRegistrySnapshot;
  propositionResults: K10PropositionAdjudicationResult[];
  summaryCounts: {
    propositionsAdjudicated: number;
    totalRawFindings: number;
    totalIndependentUnitsAfterDedup: number;
    totalCollapsedDuplicates: number;
    totalPreservedDistinctMechanisms: number;
    totalContradictionsPreserved: number;
    totalCounterChallengesRaised: number;
    verdictsChangedByRefine: number;
    verdictsOverturnedUnsupported: number;
    verdictsConstrainedOrConditional: number;
    verdictsInsufficientEvidence: number;
    followUpGapsRaised: number;
  };
  /** Non-negotiable epistemic & governance locks */
  canonicalCompositePhi: null;
  canonicalCompositeAhi: null;
  canonicalCompositeYsi: null;
  canonicalCompositeDsi: null;
  canonicalCompositeDeliverability: null;
  canonicalAdjudicationConfidenceScore: null;
  compositeAuthorized: false;
  empiricalStatus: 'not_validated';
  upstreamImmutabilityVerified: true;
  upstreamPreHash: string;
  upstreamPostHash: string;
  zeroNodeBuiltins: true;
  zeroLlmCalls: true;
  zeroLiveApiCalls: true;
  zeroDatabaseWrites: true;
}
