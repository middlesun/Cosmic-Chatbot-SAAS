/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — R08 Verification & Maturity Registry
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Tracks verification status, rule maturity, empirical status ('not_validated'), and calibration states.
 */

import type { RuleMaturityStatus, CalibrationStatus } from './package05Types';
import {
  Q01_USAGE_POLICY_TIERS,
  Q01UsagePolicyBlockedError,
  type Q01MeasurementModelClass,
  type Q01UsagePolicyTier,
} from './q01Types';

export const R08_REGISTRY_VERSION = 'k05.r08.1.0' as const;

export type K05MathematicalMaturityLevel = 'L1' | 'L2' | 'L3' | 'L4' | 'L5';

export interface R08UsageEligibilityPolicy {
  allowedTiers: readonly Q01UsagePolicyTier[];
  blockedTiers: readonly Q01UsagePolicyTier[];
  defaultTier: Q01UsagePolicyTier;
  requiresExternalValidationForConsumer: true;
}

export const DEFAULT_NOT_VALIDATED_USAGE_ELIGIBILITY: Readonly<R08UsageEligibilityPolicy> =
  Object.freeze({
    allowedTiers: Object.freeze(['experimental', 'diagnostic', 'analytical'] as const),
    blockedTiers: Object.freeze(['consumer', 'empirically_supported'] as const),
    defaultTier: 'analytical',
    requiresExternalValidationForConsumer: true,
  });

export interface R08VerificationRecord {
  entityId: string;
  entityType: 'rule' | 'math_model' | 'mechanism' | 'q01_method' | 'q01_index';
  maturityStatus: RuleMaturityStatus;
  mathematicalMaturityLevel: K05MathematicalMaturityLevel;
  calibrationStatus: CalibrationStatus;
  empiricalStatus: 'not_validated';
  verificationChannel: 'verified_internal' | 'methodological_convention' | 'synthetic_probe';
  notes: string[];
  modelClass?: Q01MeasurementModelClass;
  usageEligibility?: R08UsageEligibilityPolicy;
}

const registry = new Map<string, R08VerificationRecord>();

const INITIAL_R08_RECORDS: R08VerificationRecord[] = [
  {
    entityId: 'I01',
    entityType: 'mechanism',
    maturityStatus: 'classical_qualification_rule',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'calibrated_classical',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Kleene three-valued prerequisite gate over {true, false, indeterminate}.'],
  },
  {
    entityId: 'I02',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Independent contribution summation strictly gated against overlap & AC5/AC6 derivatives.'],
  },
  {
    entityId: 'I03',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'uncalibrated_synthetic_only',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['Directional reinforcement; multiplier R is uncalibrated_synthetic_only.'],
  },
  {
    entityId: 'I04',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'uncalibrated_synthetic_only',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['Non-destructive attenuation; combustion/affliction penalty m is uncalibrated pending empirical validation.'],
  },
  {
    entityId: 'I05',
    entityType: 'mechanism',
    maturityStatus: 'classical_qualification_rule',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'calibrated_classical',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Specific classical cancellation (e.g., Neecha Bhanga rules, Dosha cancellation) preserving raw baseline state.'],
  },
  {
    entityId: 'I06',
    entityType: 'mechanism',
    maturityStatus: 'classical_methodological_convention',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['Compensation (Vargottama/Parivartana/mitigation) preserving residual constraints separately from cancellation.'],
  },
  {
    entityId: 'I07',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['Qualitative transformation categorical state tracking.'],
  },
  {
    entityId: 'I08',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'uncalibrated_synthetic_only',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Ceiling limitation cap A\' = min(A, C); real chart thresholds categorical unless classically fixed.'],
  },
  {
    entityId: 'I09',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Natal structural readiness only; temporal firing quarantined to K09.'],
  },
  {
    entityId: 'I10',
    entityType: 'mechanism',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['First-order dependency transmission; Tarjan SCC cyclic transmission safeguarded & marked unresolved.'],
  },
  {
    entityId: 'I11',
    entityType: 'mechanism',
    maturityStatus: 'candidate_uncalibrated_model',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'uncalibrated_synthetic_only',
    empiricalStatus: 'not_validated',
    verificationChannel: 'synthetic_probe',
    notes: ['Non-additive synergy J(A,B) uncalibrated for real charts; categorical detection only.'],
  },
  {
    entityId: 'I12',
    entityType: 'mechanism',
    maturityStatus: 'candidate_uncalibrated_model',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'uncalibrated_synthetic_only',
    empiricalStatus: 'not_validated',
    verificationChannel: 'synthetic_probe',
    notes: ['Exponential saturation F(x)=L(1-exp(-kx)) synthetic only.'],
  },
  {
    entityId: 'I13',
    entityType: 'mechanism',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Retains support vs constraint without arbitrary scalar erasure; triple computed only on compatible verified units.'],
  },
  {
    entityId: 'I14',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'calibrated_classical',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Exports emergent collective configurations cleanly for K06 Structural Intelligence.'],
  },
  {
    entityId: 'degree_response_candidate_linear',
    entityType: 'math_model',
    maturityStatus: 'candidate_uncalibrated_model',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'uncalibrated_synthetic_only',
    empiricalStatus: 'not_validated',
    verificationChannel: 'synthetic_probe',
    notes: ['Uncalibrated synthetic linear orb decay curve.'],
  },
  {
    entityId: 'degree_response_candidate_quadratic',
    entityType: 'math_model',
    maturityStatus: 'candidate_uncalibrated_model',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'uncalibrated_synthetic_only',
    empiricalStatus: 'not_validated',
    verificationChannel: 'synthetic_probe',
    notes: ['Uncalibrated synthetic quadratic orb decay curve.'],
  },
  {
    entityId: 'degree_response_candidate_binary',
    entityType: 'math_model',
    maturityStatus: 'candidate_uncalibrated_model',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'uncalibrated_synthetic_only',
    empiricalStatus: 'not_validated',
    verificationChannel: 'synthetic_probe',
    notes: ['Uncalibrated synthetic step-function orb gate.'],
  },
  // K06 Structural Dimensions (S01–S16)
  {
    entityId: 'S01',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['Multidimensional Structural Dominance across 9 natal dimensions (temporal deferred to K09); no universal composite score.'],
  },
  {
    entityId: 'S02',
    entityType: 'mechanism',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Authority Concentration (Herfindahl C & effectiveHubs = 1/C); astrological share definitions diagnostic only; concentration neutrality preserved.'],
  },
  {
    entityId: 'S03',
    entityType: 'mechanism',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Critical Dependency Intelligence (counterfactual delta without mutating birth chart; centrality separated from criticality).'],
  },
  {
    entityId: 'S04',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['6-type Structural Bottleneck Intelligence; tracks upstream strengths, limiting factors & alternatives without weakest-link assumption.'],
  },
  {
    entityId: 'S05',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['5 resilience mechanisms across 6 structural domains preserving both support and constraint axes.'],
  },
  {
    entityId: 'S06',
    entityType: 'mechanism',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Redundancy & vertex/edge-disjoint alternative path counting via Edmonds-Karp on qualified projections.'],
  },
  {
    entityId: 'S07',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['10-component Foundational Integrity Profile keeping Ascendant, Moon, Sun distinct; AHI scalar deferred.'],
  },
  {
    entityId: 'S08',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['10-facet House Structural Records + 12x12 directional House Interconnection Matrix; BHSI/BVI scalars deferred.'],
  },
  {
    entityId: 'S09',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['5-level Configuration Architecture excluding I01-failed Yogas; YSI/DSI scalars uncomputed.'],
  },
  {
    entityId: 'S10',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['5-category proposition-scoped Structural Reinforcement preventing false cross-domain conflation.'],
  },
  {
    entityId: 'S11',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['6-scope Structural Constraint classification blocking automatic cascading negative propagation.'],
  },
  {
    entityId: 'S12',
    entityType: 'mechanism',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Structural Balance & Polarisation using exact population SD, spread, entropy, and concentration; balance neutrality enforced.'],
  },
  {
    entityId: 'S13',
    entityType: 'mechanism',
    maturityStatus: 'classical_methodological_convention',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Frame-isolated Cross-Varga Structural Matrix; equal Varga voting strictly forbidden.'],
  },
  {
    entityId: 'S14',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['6-domain Life Domain Interdependence Map identifying shared natal structures without causal claims.'],
  },
  {
    entityId: 'S15',
    entityType: 'mechanism',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['4-layer Structural Sensitivity recomputation across birth-time & boundary perturbations; zero Varga guesswork.'],
  },
  {
    entityId: 'S16',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['12 non-exclusive emergent whole-chart structural patterns; avoids deterministic archetypes or fortune labels.'],
  },
  // K06 R07 Mathematical Models
  {
    entityId: 'herfindahl_concentration_index',
    entityType: 'math_model',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Exact Herfindahl concentration C = sum(p_i^2) and effectiveHubs = 1/C without silent renormalization.'],
  },
  {
    entityId: 'graph_dominator_analysis',
    entityType: 'math_model',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Iterative dataflow dominator analysis identifying mandatory nodes on all directed paths from origin.'],
  },
  {
    entityId: 'betweenness_centrality',
    entityType: 'math_model',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Deterministic Brandes shortest-path betweenness executed strictly on qualified single-family projections.'],
  },
  {
    entityId: 'eigenvector_centrality',
    entityType: 'math_model',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Deterministic L2-normalized power iteration eigenvector centrality on qualified single-family projections.'],
  },
  {
    entityId: 'counterfactual_structural_delta',
    entityType: 'math_model',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Non-mutating counterfactual structural delta Delta_j = F(G) - F(G | j constrained).'],
  },
  {
    entityId: 'independent_path_counting',
    entityType: 'math_model',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Vertex-disjoint and edge-disjoint max-flow path counting on qualified directed projections.'],
  },
  {
    entityId: 'distribution_statistics',
    entityType: 'math_model',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['Exact population standard deviation, percentile spread, Shannon entropy, and concentration index.'],
  },
  // K07 Conflict Intelligence Verification Records (Phase 6)
  {
    entityId: 'safe_competing_ratio',
    entityType: 'math_model',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: [
      'Dual-channel competing-influence descriptor suite (S-C, S+C, min(S,C), |S-C|, (S-C)/(S+C), 2min(S,C)/(S+C)).',
      'Enforces compatible-unit check and S+C===0 null-denominator safety without Conflict Severity Index (CSI).',
    ],
  },
  {
    entityId: 'K07_PROPOSITION_ALIGNMENT_TEST',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['10-axis comparability alignment gate separating frame/method/scope/unit differences from direct contradiction.'],
  },
  {
    entityId: 'K07_CONFLICT_DETECTION_CF01_CF14',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['Systematic 14-family Conflict Intelligence Repository detector with independence group deduplication.'],
  },
  {
    entityId: 'K07_CLASSIFICATION_CR01_CR09',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['9 relationship classes (CR01-CR09) strictly orthogonal to CF01-CF14 conflict families.'],
  },
  // K07 Reconciliation Mechanisms (RM01–RM08) & Phase 7 Components
  {
    entityId: 'RM01',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['K07 §24 RM01 Dimensional separation: capacity versus operating integrity kept distinct.'],
  },
  {
    entityId: 'RM02',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['K07 §24 RM02 Scope separation: separate domains, frames (D1/D9/D10), and functions without cross-frame erasure.'],
  },
  {
    entityId: 'RM03',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['K07 §24 RM03 Temporal separation: natal potential, activation readiness, and event timing isolated cleanly.'],
  },
  {
    entityId: 'RM04',
    entityType: 'mechanism',
    maturityStatus: 'classical_qualification_rule',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'calibrated_classical',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['K07 §24 RM04 Conditional qualification: identifies explicit circumstances of applicability without forced resolution.'],
  },
  {
    entityId: 'RM05',
    entityType: 'mechanism',
    maturityStatus: 'classical_qualification_rule',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'calibrated_classical',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['K07 §24 RM05 Rule-based modification: verified K05 or classical rule preserving original and residual constraint.'],
  },
  {
    entityId: 'RM06',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['K07 §24 RM06 Evidence authority: K03 contextual authority (never universal hierarchy).'],
  },
  {
    entityId: 'RM07',
    entityType: 'mechanism',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['K07 §24 RM07 Computational reconciliation: routes foundational data, conventions, and versions outside astrological interpretation.'],
  },
  {
    entityId: 'RM08',
    entityType: 'mechanism',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['K07 §24 RM08 Preserved competing findings: intentional non-resolution retaining both sides where no legitimate resolution exists.'],
  },
  {
    entityId: 'K07_CONFLICT_RESOLUTION_MATRIX',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['K07 §21/§48 Conflict-Resolution Matrix strictly forbidding max(strength) or max(AC*) auto-override and uncalibrated thresholds on qualitative findings.'],
  },
  {
    entityId: 'K07_RESIDUAL_CONFLICT_INTELLIGENCE',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'uncalibrated_synthetic_only',
    empiricalStatus: 'not_validated',
    verificationChannel: 'methodological_convention',
    notes: ['K07 §26 Residual Conflict Intelligence: preserves original constraint, mitigation residual, and separate compensating support without arbitrary cancellation.'],
  },
  {
    entityId: 'K07_CONFLICT_DEPENDENCY_GRAPH',
    entityType: 'mechanism',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['K07 §27-§29 Conflict Dependency Graph (CDG) linking root conflicts to dependent clusters without inflating evidence counts.'],
  },
  {
    entityId: 'K07_NATAL_CONFLICT_SIGNATURE',
    entityType: 'mechanism',
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['K07 §30 Natal Conflict Signature (NCS) across 10 structural conflict fingerprints (non-predictive).'],
  },
  {
    entityId: 'K07_CONFLICT_STABILITY_MATRIX',
    entityType: 'mechanism',
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: 'verified_internal',
    notes: ['K07 §31-§32 Conflict Stability Matrix across 7 sensitivity classes consuming K06 S15 recomputations; distinguishes not_tested and indeterminate from absent.'],
  },
];

for (const rec of INITIAL_R08_RECORDS) {
  registry.set(rec.entityId, rec);
}

export function registerVerificationRecord(record: R08VerificationRecord): void {
  registry.set(record.entityId, {
    ...record,
    usageEligibility: record.usageEligibility ?? DEFAULT_NOT_VALIDATED_USAGE_ELIGIBILITY,
  });
}

export function getVerificationRecord(entityId: string): R08VerificationRecord | undefined {
  return registry.get(entityId);
}

export function assertVerificationRecordRegistered(entityId: string): R08VerificationRecord {
  const rec = registry.get(entityId);
  if (!rec) {
    throw new Error(`UnregisteredR08EntityError: "${entityId}" is not registered in R08 Verification Registry.`);
  }
  return rec;
}

export interface R08UsagePolicyEvaluationOptions {
  consumerDisclosureVerified?: boolean;
  calibrationEvidenceVerified?: boolean;
}

export interface R08UsagePolicyEvaluation {
  eligible: boolean;
  entityId: string;
  requestedTier: Q01UsagePolicyTier;
  empiricalStatus: R08VerificationRecord['empiricalStatus'];
  modelClass?: Q01MeasurementModelClass;
  allowedTiers: readonly Q01UsagePolicyTier[];
  blockedTiers: readonly Q01UsagePolicyTier[];
  reason: string;
  record: R08VerificationRecord;
}

function getEffectiveModelClassPolicy(
  record: R08VerificationRecord,
  options?: R08UsagePolicyEvaluationOptions
): {
  allowedTiers: readonly Q01UsagePolicyTier[];
  blockedTiers: readonly Q01UsagePolicyTier[];
  blockReason?: string;
  requestedTier?: Q01UsagePolicyTier;
} | null {
  if (
    record.usageEligibility &&
    record.usageEligibility.allowedTiers.length === 0 &&
    options?.calibrationEvidenceVerified !== true
  ) {
    return {
      allowedTiers: record.usageEligibility.allowedTiers,
      blockedTiers: record.usageEligibility.blockedTiers,
    };
  }

  const modelClass = record.modelClass;
  if (!modelClass) return null;

  if (
    modelClass === 'verified_mathematical_measurement' ||
    modelClass === 'established_classical_calculation' ||
    modelClass === 'transparent_deterministic_structural_measurement'
  ) {
    const consumerOk = options?.consumerDisclosureVerified === true;
    const allowed: Q01UsagePolicyTier[] = consumerOk
      ? ['experimental', 'diagnostic', 'analytical', 'consumer']
      : ['experimental', 'diagnostic', 'analytical'];
    const blocked: Q01UsagePolicyTier[] = consumerOk
      ? ['empirically_supported']
      : ['consumer', 'empirically_supported'];
    return {
      allowedTiers: Object.freeze(allowed),
      blockedTiers: Object.freeze(blocked),
    };
  }

  if (modelClass === 'experimental_composite') {
    return {
      allowedTiers: Object.freeze(['experimental', 'diagnostic'] as const),
      blockedTiers: Object.freeze(['analytical', 'consumer', 'empirically_supported'] as const),
    };
  }

  // Class 4 ('provisional_proprietary_analytical_model') and Class 6 ('empirically_supported_predictive_model' while empiricalStatus='not_validated')
  return {
    allowedTiers: Object.freeze(['experimental', 'diagnostic', 'analytical'] as const),
    blockedTiers: Object.freeze(['consumer', 'empirically_supported'] as const),
  };
}

export function evaluateR08UsagePolicyEligibility(
  entityId: string,
  requestedTier: Q01UsagePolicyTier,
  options?: R08UsagePolicyEvaluationOptions
): R08UsagePolicyEvaluation {
  if (!Q01_USAGE_POLICY_TIERS.includes(requestedTier)) {
    throw new Error(`Invalid Q01 usage policy tier "${String(requestedTier)}".`);
  }
  const record = assertVerificationRecordRegistered(entityId);
  const classPolicy = getEffectiveModelClassPolicy(record, options);
  const policy = classPolicy
    ? {
        allowedTiers: classPolicy.allowedTiers,
        blockedTiers: classPolicy.blockedTiers,
      }
    : record.usageEligibility ?? DEFAULT_NOT_VALIDATED_USAGE_ELIGIBILITY;

  if (requestedTier === 'empirically_supported' && record.empiricalStatus === 'not_validated') {
    return {
      eligible: false,
      entityId,
      requestedTier,
      empiricalStatus: record.empiricalStatus,
      modelClass: record.modelClass,
      allowedTiers: policy.allowedTiers,
      blockedTiers: policy.blockedTiers,
      reason: `QI07/R08 policy block: "${entityId}" has empiricalStatus="not_validated" and cannot be emitted under "empirically_supported" tier without external empirical validation.`,
      record,
    };
  }

  if (requestedTier === 'consumer' && record.empiricalStatus === 'not_validated') {
    const classAllowsConsumerWithDisclosure =
      (record.modelClass === 'verified_mathematical_measurement' ||
        record.modelClass === 'established_classical_calculation' ||
        record.modelClass === 'transparent_deterministic_structural_measurement') &&
      options?.consumerDisclosureVerified === true &&
      !policy.blockedTiers.includes('consumer') &&
      policy.allowedTiers.includes('consumer');

    if (!classAllowsConsumerWithDisclosure) {
      const disclosureHint =
        record.modelClass === 'verified_mathematical_measurement' ||
        record.modelClass === 'established_classical_calculation' ||
        record.modelClass === 'transparent_deterministic_structural_measurement'
          ? ' without consumerDisclosureVerified=true'
          : ' without external empirical validation';
      return {
        eligible: false,
        entityId,
        requestedTier,
        empiricalStatus: record.empiricalStatus,
        modelClass: record.modelClass,
        allowedTiers: policy.allowedTiers,
        blockedTiers: policy.blockedTiers,
        reason: `QI07/R08 policy block: "${entityId}"${record.modelClass ? ` (${record.modelClass})` : ''} has empiricalStatus="not_validated" and cannot be emitted under "consumer" tier${disclosureHint}.`,
        record,
      };
    }
  }

  if (
    policy.blockedTiers.includes(requestedTier) ||
    !policy.allowedTiers.includes(requestedTier)
  ) {
    return {
      eligible: false,
      entityId,
      requestedTier,
      empiricalStatus: record.empiricalStatus,
      modelClass: record.modelClass,
      allowedTiers: policy.allowedTiers,
      blockedTiers: policy.blockedTiers,
      reason: `R08 usage policy blocks tier "${requestedTier}"${record.modelClass ? ` for modelClass="${record.modelClass}"` : ''} on "${entityId}" (allowed: [${policy.allowedTiers.join(', ')}]).`,
      record,
    };
  }

  return {
    eligible: true,
    entityId,
    requestedTier,
    empiricalStatus: record.empiricalStatus,
    modelClass: record.modelClass,
    allowedTiers: policy.allowedTiers,
    blockedTiers: policy.blockedTiers,
    reason: `R08 usage policy permits "${requestedTier}" for "${entityId}"${record.modelClass ? ` (modelClass="${record.modelClass}", empiricalStatus="${record.empiricalStatus}")` : ` (empiricalStatus="${record.empiricalStatus}")`}.`,
    record,
  };
}

export function assertR08UsagePolicyEligible(
  entityId: string,
  requestedTier: Q01UsagePolicyTier,
  options?: R08UsagePolicyEvaluationOptions
): R08VerificationRecord {
  const result = evaluateR08UsagePolicyEligibility(entityId, requestedTier, options);
  if (!result.eligible) {
    throw new Q01UsagePolicyBlockedError(
      entityId,
      requestedTier,
      result.empiricalStatus,
      result.reason
    );
  }
  return result.record;
}

export function getR08RegistrySnapshot() {
  return {
    registryVersion: R08_REGISTRY_VERSION,
    totalRecords: registry.size,
    records: Array.from(registry.values()),
  };
}
