/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q01 (CQIF) Method & Index Registry
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero legacy PHI weight reuse.
 *
 * Declares closed Q01 method/model metadata catalogs (N01–N08, A01–A08, W01–W06,
 * QS01–QS06, QM01–QM06, QE01–QE06, QX01–QX04), R07-compatible mathematical model
 * specs, R08 verification & 5-tier usage-policy registrations, and fail-closed
 * validation for IndexDefinition (IMD) contracts.
 */

import { fastIdHex } from './lineage';
import {
  DEFAULT_NOT_VALIDATED_USAGE_ELIGIBILITY,
  evaluateR08UsagePolicyEligibility,
  getVerificationRecord,
  registerVerificationRecord,
  type K05MathematicalMaturityLevel,
  type R08UsagePolicyEvaluation,
  type R08UsagePolicyEvaluationOptions,
} from './r08VerificationRegistry';
import { isR01RuleRegistered } from './r01QualificationRegistry';
import { isR03RuleRegistered } from './r03InteractionRegistry';
import { isR04RuleRegistered } from './r04AuthorityRegistry';
import { isR07MathModelRegistered, isRuleRegistered } from './ruleRegistry';
import {
  Q01_IMD_SCHEMA_VERSION,
  Q01_REGISTRY_VERSION,
  Q01AuthorityMultiplierError,
  Q01PropertyIsolationError,
  Q01ScaleCompatibilityError,
  Q01UsagePolicyBlockedError,
  isAuthorityClassificationToken,
  type IndexDefinition,
  type Q01AggregationMethodId,
  type Q01CardinalizationPolicy,
  type Q01DimensionDefinition,
  type Q01ExperimentModeId,
  type Q01ExplanationMethodId,
  type Q01MeasurementModelClass,
  type Q01NormalizationMethodId,
  type Q01RankingModeId,
  type Q01ScaleType,
  type Q01SensitivityScenarioId,
  type Q01UsagePolicyTier,
  type Q01WeightingPolicyId,
} from './q01Types';
import {
  UnregisteredMathModelError,
  type AnalyticalRuleDefinition,
} from './types';
import type { CalibrationStatus, RuleMaturityStatus } from './package05Types';

export interface Q01MethodMetadataSpec<TId extends string = string> {
  methodId: TId;
  category:
    | 'normalization'
    | 'aggregation'
    | 'weighting'
    | 'sensitivity'
    | 'ranking'
    | 'experiment'
    | 'explanation';
  name: string;
  formulaSummary: string;
  supportedScales: readonly Q01ScaleType[];
  linearAttributionSupported: boolean;
  requiresExplicitWeights: boolean;
  maturityStatus: RuleMaturityStatus;
  mathematicalMaturityLevel: K05MathematicalMaturityLevel;
  calibrationStatus: CalibrationStatus;
  modelClass?: Q01MeasurementModelClass;
  empiricalStatus: 'not_validated';
  notes: readonly string[];
}

const FORBIDDEN_Q01_WEIGHTING_PATTERNS = [
  'composite_authority',
  'universal_relationship_strength',
  'relationship_weight',
  'arbitrary_weight',
  'scalar_phi_weight',
  'composite_strength_score',
  'jyotishmath_phi',
  'legacy_phi',
  'implicit_equal_weight',
  'ac_multiplier',
] as const;

export function isForbiddenQ01WeightingPattern(identifier: string): boolean {
  const lowered = identifier.trim().toLowerCase();
  if (!lowered) return false;
  if (isAuthorityClassificationToken(lowered)) return true;
  return FORBIDDEN_Q01_WEIGHTING_PATTERNS.some((pat) => lowered.includes(pat));
}

// ============================================================================
// 1. Closed Catalogs: N01–N08, A01–A08, W01–W06, QS01–QS06, QM01–06, QE01–06, QX01–04
// ============================================================================

export const Q01_NORMALIZATION_CATALOG: Readonly<
  Record<Q01NormalizationMethodId, Q01MethodMetadataSpec<Q01NormalizationMethodId>>
> = Object.freeze({
  N01: {
    methodId: 'N01',
    category: 'normalization',
    name: 'Reference-Relative Normalization',
    formulaSummary: '(x - min) / (referenceValue - min) (optionally clamped to explicit clampBounds)',
    supportedScales: ['ratio', 'bounded_interval', 'rate_per_horizon'],
    linearAttributionSupported: true,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    modelClass: 'verified_mathematical_measurement',
    empiricalStatus: 'not_validated',
    notes: ['Preserves ratio semantics and zero anchor relative to an explicit reference standard without fabricating missing inputs.'],
  },
  N02: {
    methodId: 'N02',
    category: 'normalization',
    name: 'Bounded Range & Signed Neutral-Centered Normalization',
    formulaSummary: 'unsignedBounded ? clamp((x-min)/(max-min),0,1) : clamp((x-midpoint)/halfSpan,-1,1)',
    supportedScales: ['bounded_interval', 'signed_balance'],
    linearAttributionSupported: true,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    modelClass: 'verified_mathematical_measurement',
    empiricalStatus: 'not_validated',
    notes: ['QI03: Supports bounded-range [0,1] and signed polarity [-1,1] around explicit neutral midpoint (e.g. BAV 4).'],
  },
  N03: {
    methodId: 'N03',
    category: 'normalization',
    name: 'Angular & Geometric Circular Proximity (Descriptive-Only)',
    formulaSummary: '1 - (shortestCircularArcDeg(a, b) / maxOrbDeg) clamped to [0, 1] using mathematicalPrimitives',
    supportedScales: ['angular_arc'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    modelClass: 'verified_mathematical_measurement',
    empiricalStatus: 'not_validated',
    notes: ['Preserves raw input degrees and flags geometric proximity as descriptive-only with zero validated astrological weight.'],
  },
  N04: {
    methodId: 'N04',
    category: 'normalization',
    name: 'Ordinal-Preserving Non-Cardinal Tagging / Registered Policy Map',
    formulaSummary: 'Preserves discrete ordinal rank k of K (normalizedValue=null) unless converted under explicit registered Q01CardinalizationPolicy',
    supportedScales: ['ordinal'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'classical_methodological_convention',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'calibrated_classical',
    modelClass: 'established_classical_calculation',
    empiricalStatus: 'not_validated',
    notes: ['QI04: Blocks silent cardinal averaging; requires registered Q01CardinalizationPolicy for any ordinal-to-cardinal mapping.'],
  },
  N05: {
    methodId: 'N05',
    category: 'normalization',
    name: 'Structural & Graph Concentration Normalization',
    formulaSummary: 'Herfindahl C = sum(p_i^2), DCI = sum((c_i / N)^2), or bounded density in [0, 1]',
    supportedScales: ['structural_density', 'ratio'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    modelClass: 'transparent_deterministic_structural_measurement',
    empiricalStatus: 'not_validated',
    notes: ['Reuses ruleRegistry herfindahl_concentration_index and dependency_concentration_dci.'],
  },
  N06: {
    methodId: 'N06',
    category: 'normalization',
    name: 'Parameterized Saturating Response Normalization',
    formulaSummary: 'hyperbolic: L * (x / (x + k)) | exponential: L * (1 - exp(-k * x)) (x >= 0, k > 0, L > 0)',
    supportedScales: ['bounded_interval', 'ratio', 'rate_per_horizon', 'structural_density'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'candidate_uncalibrated_model',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'uncalibrated_synthetic_only',
    modelClass: 'provisional_proprietary_analytical_model',
    empiricalStatus: 'not_validated',
    notes: [
      'Explicitly registered parameterized saturation only; zero default astrological constants.',
      'Supports structural_density natively alongside bounded_interval, ratio, and rate_per_horizon without silent scale-type coercion.',
    ],
  },
  N07: {
    methodId: 'N07',
    category: 'normalization',
    name: 'Piecewise Reference Normalization',
    formulaSummary: 'Linear interpolation across explicitly declared strictly increasing anchorKnots[(x_k, y_k)] with explicit boundarySemantics',
    supportedScales: ['ratio', 'bounded_interval', 'signed_balance', 'rate_per_horizon'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'uncalibrated_synthetic_only',
    modelClass: 'provisional_proprietary_analytical_model',
    empiricalStatus: 'not_validated',
    notes: ['Requires strictly increasing anchorKnots, explicit boundarySemantics, and mandatory provenanceNote; zero implicit parameters.'],
  },
  N08: {
    methodId: 'N08',
    category: 'normalization',
    name: 'Distribution-Relative Reference-Population Normalization',
    formulaSummary: 'percentile_rank(x, ref, tieHandling) or (x - refMean) / refSd (requires compatible population & refSd > 0)',
    supportedScales: ['ratio', 'bounded_interval', 'signed_balance', 'rate_per_horizon'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'candidate_uncalibrated_model',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'uncalibrated_synthetic_only',
    modelClass: 'provisional_proprietary_analytical_model',
    empiricalStatus: 'not_validated',
    notes: ['Handles ties explicitly, checks population compatibility & positive SD, and blocks live chart-population calibration until empirical dataset exists.'],
  },
});

export const Q01_AGGREGATION_CATALOG: Readonly<
  Record<Q01AggregationMethodId, Q01MethodMetadataSpec<Q01AggregationMethodId>>
> = Object.freeze({
  A01: {
    methodId: 'A01',
    category: 'aggregation',
    name: 'Weighted Arithmetic Rollup',
    formulaSummary: 'sum(w_i * x_i) / sum(w_i) over homogeneous compensatory property with explicit weights',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance', 'structural_density', 'rate_per_horizon'],
    linearAttributionSupported: true,
    requiresExplicitWeights: true,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    modelClass: 'verified_mathematical_measurement',
    empiricalStatus: 'not_validated',
    notes: ['Unique compensatory additive aggregation supporting linear contribution attribution (QX01).'],
  },
  A02: {
    methodId: 'A02',
    category: 'aggregation',
    name: 'Weighted Geometric Mean',
    formulaSummary: 'prod(x_i ^ (w_i / sum(w))) for non-negative inputs with explicit zeroCollapseOccurred',
    supportedScales: ['bounded_interval', 'ratio'],
    linearAttributionSupported: false,
    requiresExplicitWeights: true,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'mathematical_invariant',
    modelClass: 'verified_mathematical_measurement',
    empiricalStatus: 'not_validated',
    notes: ['Non-linear: linear share attribution refused; counterfactual ablation used instead.'],
  },
  A03: {
    methodId: 'A03',
    category: 'aggregation',
    name: 'Limiting-Factor Aggregation (Mandatory Minimum)',
    formulaSummary: 'min_i(x_i) over applicable mandatory conditions (preserves legitimate 0; blocks missing/indeterminate)',
    supportedScales: ['bounded_interval', 'ratio', 'binary', 'structural_density'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    modelClass: 'verified_mathematical_measurement',
    empiricalStatus: 'not_validated',
    notes: ['Non-compensatory mandatory limiting-factor minimum preserving legitimate zero values.'],
  },
  A04: {
    methodId: 'A04',
    category: 'aggregation',
    name: 'Alternative Sufficient Pathway Aggregation (Maximum)',
    formulaSummary: 'max_i(x_i) over genuinely sufficient alternative channels',
    supportedScales: ['bounded_interval', 'ratio', 'binary'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    modelClass: 'verified_mathematical_measurement',
    empiricalStatus: 'not_validated',
    notes: ['Selects best genuinely sufficient alternative pathway without diluting via compensatory averaging.'],
  },
  A05: {
    methodId: 'A05',
    category: 'aggregation',
    name: 'Conditional Aggregation with Explicit Prerequisite States',
    formulaSummary: 'Distinguishes fulfilled -> declared sub-aggregation, failed -> blocked, indeterminate -> null indeterminate',
    supportedScales: ['bounded_interval', 'ratio', 'binary'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    modelClass: 'verified_mathematical_measurement',
    empiricalStatus: 'not_validated',
    notes: ['Requires explicit prerequisiteStates and conditionalSubAggregationMethodId; never coerces indeterminate to failed/0.'],
  },
  A06: {
    methodId: 'A06',
    category: 'aggregation',
    name: 'Sequential Transformation Aggregation',
    formulaSummary: 'T_k(...T_1(x_base)) applying strictly ordered transformationSteps and preserving appliedStepsTrace',
    supportedScales: ['bounded_interval', 'ratio'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'candidate_uncalibrated_model',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'uncalibrated_synthetic_only',
    modelClass: 'provisional_proprietary_analytical_model',
    empiricalStatus: 'not_validated',
    notes: ['Non-linear; enforces strictly ordered transformationSteps and K05 PML idempotency.'],
  },
  A07: {
    methodId: 'A07',
    category: 'aggregation',
    name: 'Bounded Interaction Aggregation',
    formulaSummary: 'baseScalar + clamp(interactionTerm, interactionMinBound, interactionMaxBound)',
    supportedScales: ['bounded_interval', 'ratio'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'uncalibrated_synthetic_only',
    modelClass: 'provisional_proprietary_analytical_model',
    empiricalStatus: 'not_validated',
    notes: ['Requires explicit finite interactionMinBound <= interactionMaxBound; rejects unbounded interactions.'],
  },
  A08: {
    methodId: 'A08',
    category: 'aggregation',
    name: 'Multidimensional Non-Aggregation (Profile Preservation)',
    formulaSummary: 'Preserves named tuple/vector without scalar collapse (scalarValue = null)',
    supportedScales: [
      'binary',
      'ordinal',
      'bounded_interval',
      'ratio',
      'signed_balance',
      'angular_arc',
      'structural_density',
      'rate_per_horizon',
    ],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    modelClass: 'verified_mathematical_measurement',
    empiricalStatus: 'not_validated',
    notes: ['Mandatory for non_aggregatable dimensions and dual-channel / real-chart non-composite proofs.'],
  },
});

export const Q01_WEIGHTING_CATALOG: Readonly<
  Record<Q01WeightingPolicyId, Q01MethodMetadataSpec<Q01WeightingPolicyId>>
> = Object.freeze({
  W01: {
    methodId: 'W01',
    category: 'weighting',
    name: 'Mathematical / Symmetric Explicit Origin',
    formulaSummary: 'w_i = 1 / n declared explicitly by W01 (never silent fallback for omitted weights)',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance', 'structural_density', 'rate_per_horizon'],
    linearAttributionSupported: true,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    modelClass: 'verified_mathematical_measurement',
    empiricalStatus: 'not_validated',
    notes: ['QI04: Equal weights are valid ONLY when W01 is explicitly declared in IMD with rationale.'],
  },
  W02: {
    methodId: 'W02',
    category: 'weighting',
    name: 'Classical Methodological Weight Origin',
    formulaSummary: 'Explicit non-negative weights declared per classical rubric provenance in IMD (non-AC* derived)',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance'],
    linearAttributionSupported: true,
    requiresExplicitWeights: true,
    maturityStatus: 'classical_methodological_convention',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'uncalibrated_synthetic_only',
    modelClass: 'established_classical_calculation',
    empiricalStatus: 'not_validated',
    notes: ['Requires explicit non-negative explicitWeights map and classical provenance; rejects AC1-AC6 multipliers.'],
  },
  W03: {
    methodId: 'W03',
    category: 'weighting',
    name: 'Structural Centrality / Criticality Origin',
    formulaSummary: 'Explicit base weights boundedly modulated by K04/K06 structural criticality/centrality',
    supportedScales: ['bounded_interval', 'ratio', 'structural_density'],
    linearAttributionSupported: true,
    requiresExplicitWeights: true,
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'uncalibrated_synthetic_only',
    modelClass: 'transparent_deterministic_structural_measurement',
    empiricalStatus: 'not_validated',
    notes: ['Structural criticality is never mistaken for planetary health or beneficence; never derived from AC* codes.'],
  },
  W04: {
    methodId: 'W04',
    category: 'weighting',
    name: 'Methodological Convention Weight Origin',
    formulaSummary: 'w_conv_i = w_explicit_i / sum(w_explicit) [tagged by methodologicalConventionId]',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance'],
    linearAttributionSupported: true,
    requiresExplicitWeights: true,
    maturityStatus: 'classical_methodological_convention',
    mathematicalMaturityLevel: 'L3',
    calibrationStatus: 'uncalibrated_synthetic_only',
    modelClass: 'provisional_proprietary_analytical_model',
    empiricalStatus: 'not_validated',
    notes: ['Strict separation: dependability scores are preserved in Q01DependabilityProfile and NEVER modify weights or scalars.'],
  },
  W05: {
    methodId: 'W05',
    category: 'weighting',
    name: 'Expert-Proposed Research Weighting Origin',
    formulaSummary: 'w_res_i = w_explicit_i / sum(w_explicit) [non-production diagnostic/experimental only]',
    supportedScales: ['bounded_interval', 'ratio', 'structural_density'],
    linearAttributionSupported: true,
    requiresExplicitWeights: true,
    maturityStatus: 'candidate_uncalibrated_model',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'uncalibrated_synthetic_only',
    modelClass: 'experimental_composite',
    empiricalStatus: 'not_validated',
    notes: ['Non-production expert-proposed research origin; dispersion metrics are NEVER treated as relevance weights.'],
  },
  W06: {
    methodId: 'W06',
    category: 'weighting',
    name: 'Empirically Calibrated Weighting Origin',
    formulaSummary: 'Fail-closed blocked unless validated external calibrationEvidenceId dataset exists',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance', 'structural_density', 'rate_per_horizon'],
    linearAttributionSupported: true,
    requiresExplicitWeights: true,
    maturityStatus: 'candidate_uncalibrated_model',
    mathematicalMaturityLevel: 'L4',
    calibrationStatus: 'unresolved',
    modelClass: 'empirically_supported_predictive_model',
    empiricalStatus: 'not_validated',
    notes: ['Fail-closed blocked with Q01UsagePolicyBlockedError until a validated empirical calibration dataset exists.'],
  },
});

export const Q01_SENSITIVITY_CATALOG: Readonly<
  Record<Q01SensitivityScenarioId, Q01MethodMetadataSpec<Q01SensitivityScenarioId>>
> = Object.freeze({
  QS01: {
    methodId: 'QS01',
    category: 'sensitivity',
    name: 'Birth-Time Window Probe (-5m / +5m)',
    formulaSummary: 'Evaluates lagna/varga/cusp shift across birth_minus_5m and birth_plus_5m without mutating baseline',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance', 'angular_arc'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Aligns with K06 S15 (birth_minus_5m / birth_plus_5m) without mutating baseline.'],
  },
  QS02: {
    methodId: 'QS02',
    category: 'sensitivity',
    name: 'Lunar Node Convention Probe (Mean vs True Node)',
    formulaSummary: 'Compares mean_vs_true_node Rahu/Ketu positions across isolated cloned nodal profiles',
    supportedScales: ['bounded_interval', 'angular_arc', 'binary'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'classical_methodological_convention',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'calibrated_classical',
    empiricalStatus: 'not_validated',
    notes: ['Aligns with K07 ConflictStabilityMatrix mean_vs_true_node convention comparison.'],
  },
  QS03: {
    methodId: 'QS03',
    category: 'sensitivity',
    name: 'Methodological / Threshold Divergence Probe (Sun 5.0R vs 6.5R & Moon Cheshta)',
    formulaSummary: 'Evaluates Issue Register #5 Sun 5.0 vs 6.5 threshold and #3 Moon Cheshta Ayana/Paksha vs 0 strict',
    supportedScales: ['bounded_interval', 'ratio', 'angular_arc'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'classical_methodological_convention',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'unresolved',
    empiricalStatus: 'not_validated',
    notes: ['Captures Issue Register #3 and #5 pass/fail flips cleanly without mutating baseline.'],
  },
  QS04: {
    methodId: 'QS04',
    category: 'sensitivity',
    name: 'Explicit Weight Perturbation (±15% Simplex Bounded)',
    formulaSummary: 'Perturbs explicit W01–W05 weights within ±15% bounded simplex re-normalization without mutating IMD',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance'],
    linearAttributionSupported: false,
    requiresExplicitWeights: true,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Skipped cleanly on non-weighted or non-aggregatable profiles.'],
  },
  QS05: {
    methodId: 'QS05',
    category: 'sensitivity',
    name: 'Normalization / Aggregation Operator Substitution (A01 vs A02 / A03)',
    formulaSummary: 'Re-evaluates dimension rollup under alternative admissible aggregation/normalization operators',
    supportedScales: ['bounded_interval', 'ratio'],
    linearAttributionSupported: false,
    requiresExplicitWeights: true,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Detects rank flips and compensatory masking across A01, A02, and A03 operators.'],
  },
  QS06: {
    methodId: 'QS06',
    category: 'sensitivity',
    name: 'Provisional Input Inclusion vs Strict Measured-Only',
    formulaSummary: 'Compares strict measured-only exclusion against measured + provisional inclusion',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance', 'binary'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Quantifies sensitivity to provisional evidence (e.g., Issue #3/#5) cleanly.'],
  },
});

export const Q01_RANKING_MODE_CATALOG: Readonly<
  Record<Q01RankingModeId, Q01MethodMetadataSpec<Q01RankingModeId>>
> = Object.freeze({
  QM01: {
    methodId: 'QM01',
    category: 'ranking',
    name: 'Strict Total Ordering (Scalar Comparable Only)',
    formulaSummary: 'Orders entities sharing identical unit, property, frame, and usable scale with explicit ties',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance', 'structural_density'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Rejects cross-category Classical Planet vs Rahu/Ketu comparisons.'],
  },
  QM02: {
    methodId: 'QM02',
    category: 'ranking',
    name: 'Partial Order with Incomparability & Tie Tolerance',
    formulaSummary: 'Emits ordered equivalence classes plus explicit incomparable/blocked_cross_category pairs',
    supportedScales: ['bounded_interval', 'ratio', 'ordinal', 'signed_balance'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Never forces false total order across heterogeneous entity classes.'],
  },
  QM03: {
    methodId: 'QM03',
    category: 'ranking',
    name: 'Threshold Tier Grouping (Tiered Partial Equivalence)',
    formulaSummary: 'Groups comparable entities into explicit bounded tiers (e.g. high / moderate / low) without brittle within-tier forced order',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Groups entities into non-overlapping threshold bands without fabricating within-band significance.'],
  },
  QM04: {
    methodId: 'QM04',
    category: 'ranking',
    name: 'Matched-Scenario Ranking',
    formulaSummary: 'Ranks entities evaluated under identical sensitivity scenario & measurement state',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Prevents mixing provisional perturbed values with unperturbed baselines.'],
  },
  QM05: {
    methodId: 'QM05',
    category: 'ranking',
    name: 'Non-Dominated Pareto Frontier',
    formulaSummary: 'Identifies non-dominated multi-property vectors over explicitly aligned directions',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance', 'structural_density'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Preserves trade-offs without arbitrary scalar collapse.'],
  },
  QM06: {
    methodId: 'QM06',
    category: 'ranking',
    name: 'Provisional-Excluded Baseline Ordering (with Optional Lexicographic Gates)',
    formulaSummary: 'Excludes provisional/non-measured entities first, then ranks strict measured baseline (supporting optional lexicographic gates)',
    supportedScales: ['bounded_interval', 'ratio', 'binary'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Ensures provisional or blocked entities never outrank measured baseline entities.'],
  },
});

export const Q01_EXPERIMENT_MODE_CATALOG: Readonly<
  Record<Q01ExperimentModeId, Q01MethodMetadataSpec<Q01ExperimentModeId>>
> = Object.freeze({
  QE01: {
    methodId: 'QE01',
    category: 'experiment',
    name: 'Marginal Indicator Ablation',
    formulaSummary: 'Delta = F(X) - F(X \\ {i}) computed in isolated copy without mutating baseline',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Provides counterfactual attribution on non-linear A02–A07 aggregations.'],
  },
  QE02: {
    methodId: 'QE02',
    category: 'experiment',
    name: 'Dimension Removal / Leave-One-Out',
    formulaSummary: 'Delta = F(D) - F(D \\ {d}) across dimensions',
    supportedScales: ['bounded_interval', 'ratio'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Identifies mandatory veto or bottleneck dimensions.'],
  },
  QE03: {
    methodId: 'QE03',
    category: 'experiment',
    name: 'Weight Redistribution Stress Test',
    formulaSummary: 'Isolated perturbation of optional vs non-redistributable weights',
    supportedScales: ['bounded_interval', 'ratio'],
    linearAttributionSupported: false,
    requiresExplicitWeights: true,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Non-mutating verification of weight sensitivity.'],
  },
  QE04: {
    methodId: 'QE04',
    category: 'experiment',
    name: 'Provisional Exclusion Comparison',
    formulaSummary: 'Compares allowProvisional=true vs strictNonProvisional=true',
    supportedScales: ['bounded_interval', 'ratio', 'binary'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Quantifies impact of Issue Register #3/#5 provisional data.'],
  },
  QE05: {
    methodId: 'QE05',
    category: 'experiment',
    name: 'Operator Substitution Comparison',
    formulaSummary: 'Compares A01 vs A02 vs A03 vs A04 on identical normalized indicators',
    supportedScales: ['bounded_interval', 'ratio'],
    linearAttributionSupported: false,
    requiresExplicitWeights: true,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Highlights compensatory vs bottleneck divergence.'],
  },
  QE06: {
    methodId: 'QE06',
    category: 'experiment',
    name: 'Counterfactual K05 Modifier Isolation',
    formulaSummary: 'Compares pre-modification original vs K05-modified snapshot cleanly without double-applying',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: 'L2',
    calibrationStatus: 'uncalibrated_synthetic_only',
    empiricalStatus: 'not_validated',
    notes: ['Reads K05 PML transitions without re-running modifier deltas.'],
  },
});

export const Q01_EXPLANATION_METHOD_CATALOG: Readonly<
  Record<Q01ExplanationMethodId, Q01MethodMetadataSpec<Q01ExplanationMethodId>>
> = Object.freeze({
  QX01: {
    methodId: 'QX01',
    category: 'explanation',
    name: 'Exact Linear Contribution Decomposition',
    formulaSummary: 'share_i = (w_i * x_i) / sum(w_j * x_j); strictly valid ONLY for A01 additive rollups',
    supportedScales: ['bounded_interval', 'ratio', 'signed_balance'],
    linearAttributionSupported: true,
    requiresExplicitWeights: true,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Refuses execution on A02–A08 with explicit attributionUnavailableReason.'],
  },
  QX02: {
    methodId: 'QX02',
    category: 'explanation',
    name: 'Counterfactual Marginal Ablation Delta',
    formulaSummary: 'delta_i = agg(X) - agg(X \\ {i})',
    supportedScales: ['bounded_interval', 'ratio'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Default explanation method for non-linear/non-compensatory models A02–A07.'],
  },
  QX03: {
    methodId: 'QX03',
    category: 'explanation',
    name: 'Bottleneck & Veto Gate Attribution',
    formulaSummary: 'Identifies limiting mandatory/min element governing A04 or failed G01–G10 gate',
    supportedScales: ['bounded_interval', 'ratio', 'binary'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Explains veto and blocking causes without scalar distortion.'],
  },
  QX04: {
    methodId: 'QX04',
    category: 'explanation',
    name: 'Non-Scalar Vector Component Audit',
    formulaSummary: 'Lists preserved vector components and transition records for A08 non_aggregatable profiles',
    supportedScales: ['binary', 'ordinal', 'bounded_interval', 'ratio', 'signed_balance', 'angular_arc', 'structural_density', 'rate_per_horizon'],
    linearAttributionSupported: false,
    requiresExplicitWeights: false,
    maturityStatus: 'mathematical_invariant',
    mathematicalMaturityLevel: 'L1',
    calibrationStatus: 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    notes: ['Used whenever compositeValue is null.'],
  },
});

// ============================================================================
// 2. R07-Compatible Math Model Specs & R08 Registration
// ============================================================================

function toR07MathModelSpec(spec: Q01MethodMetadataSpec): AnalyticalRuleDefinition['mathModel'] {
  return {
    modelId: spec.methodId,
    modelType:
      spec.category === 'normalization'
        ? spec.methodId === 'N04'
          ? 'categorical_lookup'
          : spec.methodId === 'N02'
          ? 'bounded_linear_deviation'
          : 'threshold_ratio'
        : spec.category === 'aggregation'
        ? spec.methodId === 'A08'
          ? 'non_scalar_qualitative'
          : 'multi_component_index'
        : 'non_scalar_qualitative',
    inputUnit: spec.supportedScales.join('|'),
    outputUnit:
      spec.methodId === 'N02'
        ? 'bounded_unit_or_signed_interval'
        : spec.methodId === 'A08'
        ? 'non_scalar_vector_null_composite'
        : 'q01_normalized_or_aggregated_unit',
    parameters: {
      category: spec.category,
      linearAttributionSupported: spec.linearAttributionSupported,
      requiresExplicitWeights: spec.requiresExplicitWeights,
      empiricalStatus: 'not_validated',
    },
    normalizationBounds:
      spec.methodId === 'N02'
        ? { min: -1, max: 1 }
        : spec.methodId === 'A08'
        ? null
        : { min: 0, max: 1 },
    nullOrZeroBehavior:
      'Missing or indeterminate inputs propagate explicitly without silent zero-coercion or weight fabrication.',
    formulaSummary: spec.formulaSummary,
  };
}

export const Q01_AUXILIARY_R07_MATH_MODEL_SPECS: readonly AnalyticalRuleDefinition['mathModel'][] =
  Object.freeze([
    {
      modelId: 'k05_three_valued_qualification',
      modelType: 'categorical_lookup',
      inputUnit: 'three_valued_gate',
      outputUnit: 'binary_or_null_indeterminate',
      parameters: {
        category: 'logic_qualification',
        linearAttributionSupported: false,
        requiresExplicitWeights: false,
        empiricalStatus: 'not_validated',
      },
      normalizationBounds: { min: 0, max: 1 },
      nullOrZeroBehavior: 'true -> 1, false -> 0, indeterminate -> null (never coerced to 0 or 0.5).',
      formulaSummary: 'true=>1, false=>0, indeterminate=>null',
    },
    {
      modelId: 'weighted_harmonic_mean',
      modelType: 'multi_component_index',
      inputUnit: 'strictly_positive_values_and_weights',
      outputUnit: 'weighted_harmonic_mean',
      parameters: {
        category: 'optional_aggregation',
        linearAttributionSupported: false,
        requiresExplicitWeights: true,
        empiricalStatus: 'not_validated',
      },
      normalizationBounds: { min: 0, max: 3 },
      nullOrZeroBehavior: 'Optional mathematical model separate from A01-A08; rejects any weighted input <= 0.',
      formulaSummary: 'sum(w_i) / sum(w_i / x_i)',
    },
  ]);

export const Q01_R07_MATH_MODEL_SPECS: readonly AnalyticalRuleDefinition['mathModel'][] =
  Object.freeze([
    ...Object.values(Q01_NORMALIZATION_CATALOG).map(toR07MathModelSpec),
    ...Object.values(Q01_AGGREGATION_CATALOG).map(toR07MathModelSpec),
    ...Object.values(Q01_WEIGHTING_CATALOG).map(toR07MathModelSpec),
    ...Object.values(Q01_SENSITIVITY_CATALOG).map(toR07MathModelSpec),
    ...Q01_AUXILIARY_R07_MATH_MODEL_SPECS,
  ]);

const Q01_R07_BY_ID: Readonly<Record<string, AnalyticalRuleDefinition['mathModel']>> =
  Object.freeze(Object.fromEntries(Q01_R07_MATH_MODEL_SPECS.map((m) => [m.modelId, m])));

// Registered N04 Cardinalization Policies (closed fail-closed lookup)
const registeredCardinalizationPolicies = new Map<string, Q01CardinalizationPolicy>();

export function registerQ01CardinalizationPolicy(
  policy: Q01CardinalizationPolicy
): Q01CardinalizationPolicy {
  if (!policy.policyId.trim() || !policy.justification.trim() || !policy.monotonicityVerified) {
    throw new Q01ScaleCompatibilityError(
      'QI04',
      'ordinal',
      'Q01CardinalizationPolicy requires non-empty policyId, justification, and monotonicityVerified=true.'
    );
  }
  registeredCardinalizationPolicies.set(policy.policyId, Object.freeze({ ...policy }));
  return policy;
}

export function getQ01CardinalizationPolicy(
  policyId: string
): Q01CardinalizationPolicy | undefined {
  return registeredCardinalizationPolicies.get(policyId);
}

export function assertQ01CardinalizationPolicyRegistered(
  policyId: string
): Q01CardinalizationPolicy {
  const found = registeredCardinalizationPolicies.get(policyId);
  if (!found) {
    throw new Q01ScaleCompatibilityError(
      'QI04',
      'ordinal',
      `QI04 violation: Ordinal cardinalization policy "${policyId}" is not registered.`
    );
  }
  return found;
}

// Register Q01 framework, gates, and all methods into R08 Verification Registry
let q01R08Bootstrapped = false;

export function ensureQ01MethodsRegisteredInR08(): void {
  if (q01R08Bootstrapped) return;
  q01R08Bootstrapped = true;

  const coreIds: Array<{
    id: string;
    entityType: 'mechanism' | 'q01_method' | 'math_model';
    maturity: RuleMaturityStatus;
    level: K05MathematicalMaturityLevel;
    calibration: CalibrationStatus;
    note: string;
  }> = [
    {
      id: 'Q01_FRAMEWORK',
      entityType: 'mechanism',
      maturity: 'proprietary_analytical_mechanism',
      level: 'L1',
      calibration: 'mathematical_invariant',
      note: 'Q01 Common Quantitative Intelligence Framework substrate; empiricalStatus="not_validated".',
    },
    {
      id: 'Q01_G01_G10_GATES',
      entityType: 'mechanism',
      maturity: 'mathematical_invariant',
      level: 'L1',
      calibration: 'mathematical_invariant',
      note: 'Q01 Pre-quantification 10-gate Eligibility Evaluator (G01-G10).',
    },
    {
      id: 'Q01_INDEPENDENCE_ADAPTER',
      entityType: 'mechanism',
      maturity: 'mathematical_invariant',
      level: 'L1',
      calibration: 'mathematical_invariant',
      note: 'Q01 5-class Evidence Independence & Overlap Deduplication Adapter.',
    },
    {
      id: 'Q01_K05_TRANSITION_ADAPTER',
      entityType: 'mechanism',
      maturity: 'proprietary_analytical_mechanism',
      level: 'L2',
      calibration: 'calibrated_classical',
      note: 'Q01 K05 PML Interaction-Aware Transition Adapter preserving I05 vs I06 and idempotency.',
    },
    {
      id: 'k05_three_valued_qualification',
      entityType: 'math_model',
      maturity: 'mathematical_invariant',
      level: 'L1',
      calibration: 'mathematical_invariant',
      note: 'Non-N three-valued qualification gate mapping true->1, false->0, indeterminate->null.',
    },
    {
      id: 'weighted_harmonic_mean',
      entityType: 'math_model',
      maturity: 'mathematical_invariant',
      level: 'L2',
      calibration: 'mathematical_invariant',
      note: 'Optional weighted harmonic mean separate from A01-A08; requires strictly positive inputs.',
    },
  ];

  for (const item of coreIds) {
    if (!getVerificationRecord(item.id)) {
      registerVerificationRecord({
        entityId: item.id,
        entityType: item.entityType,
        maturityStatus: item.maturity,
        mathematicalMaturityLevel: item.level,
        calibrationStatus: item.calibration,
        empiricalStatus: 'not_validated',
        verificationChannel: 'verified_internal',
        notes: [item.note],
        usageEligibility: DEFAULT_NOT_VALIDATED_USAGE_ELIGIBILITY,
      });
    }
  }

  const allMethods: Q01MethodMetadataSpec[] = [
    ...Object.values(Q01_NORMALIZATION_CATALOG),
    ...Object.values(Q01_AGGREGATION_CATALOG),
    ...Object.values(Q01_WEIGHTING_CATALOG),
    ...Object.values(Q01_SENSITIVITY_CATALOG),
    ...Object.values(Q01_RANKING_MODE_CATALOG),
    ...Object.values(Q01_EXPERIMENT_MODE_CATALOG),
    ...Object.values(Q01_EXPLANATION_METHOD_CATALOG),
  ];

  const W05_RESEARCH_ONLY_ELIGIBILITY = Object.freeze({
    allowedTiers: Object.freeze(['experimental', 'diagnostic'] as const),
    blockedTiers: Object.freeze([
      'analytical',
      'consumer',
      'empirically_supported',
    ] as const),
    defaultTier: 'experimental' as const,
    requiresExternalValidationForConsumer: true as const,
  });

  const W06_EMPIRICAL_BLOCKED_ELIGIBILITY = Object.freeze({
    allowedTiers: Object.freeze([] as const),
    blockedTiers: Object.freeze([
      'experimental',
      'diagnostic',
      'analytical',
      'consumer',
      'empirically_supported',
    ] as const),
    defaultTier: 'experimental' as const,
    requiresExternalValidationForConsumer: true as const,
  });

  for (const m of allMethods) {
    if (!getVerificationRecord(m.methodId)) {
      registerVerificationRecord({
        entityId: m.methodId,
        entityType: 'q01_method',
        maturityStatus: m.maturityStatus,
        mathematicalMaturityLevel: m.mathematicalMaturityLevel,
        calibrationStatus: m.calibrationStatus,
        empiricalStatus: 'not_validated',
        verificationChannel:
          m.calibrationStatus === 'uncalibrated_synthetic_only'
            ? 'synthetic_probe'
            : 'verified_internal',
        notes: [...m.notes],
        modelClass: m.modelClass,
        usageEligibility:
          m.methodId === 'W06'
            ? W06_EMPIRICAL_BLOCKED_ELIGIBILITY
            : m.methodId === 'W05'
            ? W05_RESEARCH_ONLY_ELIGIBILITY
            : DEFAULT_NOT_VALIDATED_USAGE_ELIGIBILITY,
      });
    }
  }
}

ensureQ01MethodsRegisteredInR08();

// ============================================================================
// 3. IndexDefinition (IMD) Registry & Validation (QI01–QI07)
// ============================================================================

export const Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD: Readonly<IndexDefinition> = Object.freeze<IndexDefinition>({
  schemaVersion: Q01_IMD_SCHEMA_VERSION,
  indexId: 'q01_real_chart_non_composite_proof_v1',
  name: 'Q01 Real-Chart Non-Composite Measurement Proof',
  version: '1.0.0',
  description:
    'Demonstrates real-chart Q01 gating, independence, K05 transition awareness, and non-scalar indicator preservation without fabricating any composite PHI/AHI/YSI score.',
  targetScope: 'planet',
  isSyntheticFixture: false,
  usagePolicyTier: 'analytical',
  modelClass: 'established_classical_calculation',
  allowedFrames: ['vedic_lahiri'],
  temporalScope: 'natal_invariant',
  allowCrossFrameContract: null,
  allowProvisionalEvidence: true,
  strictNonProvisional: false,
  dimensions: [
    {
      dimensionId: 'dim_intrinsic_capacity_non_composite',
      label: 'Intrinsic Capacity Vector (Non-Aggregatable)',
      property: 'capacity',
      dimensionType: 'non_aggregatable',
      mandatory: false,
      optionalRedistributable: false,
      aggregationMethodId: 'A08',
      weightingPolicyId: null,
      explicitWeights: null,
      indicatorSpecs: [
        {
          indicatorKey: 'shadbala_bphs_rupa_ratio',
          label: 'Shadbala BPHS Rupa Sufficiency Ratio',
          property: 'capacity',
          scale: {
            scaleType: 'ratio',
            unit: 'bphs_minimum_ratio',
            polarity: 'benefic_supportive',
            orientation: 'higher_is_stronger',
            isCardinalized: false,
            bounds: { min: 0, max: 3 },
          },
          normalizationMethodId: 'N01',
          requiredFrame: 'vedic_lahiri',
          temporalScope: 'natal_invariant',
          observationCodes: ['CANONICAL_SHADBALA_STRENGTH', 'SHADBALA_MAJOR_SIX_BALA'],
          mandatory: false,
          optionalRedistributable: false,
          domainKind: 'shadbala',
        },
        {
          indicatorKey: 'bav_bindu_deviation',
          label: 'Bhinnashtakavarga Bindu Balance',
          property: 'capacity',
          scale: {
            scaleType: 'signed_balance',
            unit: 'bindus_centered_4',
            polarity: 'bidirectional_signed',
            orientation: 'signed_polarity_preserved',
            isCardinalized: false,
            bounds: { min: -1, max: 1 },
          },
          normalizationMethodId: 'N02',
          requiredFrame: 'vedic_lahiri',
          temporalScope: 'natal_invariant',
          observationCodes: ['ASHTAKAVARGA_BHINNA_BAV'],
          mandatory: false,
          optionalRedistributable: false,
          domainKind: 'ashtakavarga',
        },
      ],
    },
    {
      dimensionId: 'dim_positional_integrity_ordinal',
      label: 'D1 Positional Dignity (Ordinal Preserved)',
      property: 'integrity',
      dimensionType: 'non_aggregatable',
      mandatory: false,
      optionalRedistributable: false,
      aggregationMethodId: 'A08',
      weightingPolicyId: null,
      explicitWeights: null,
      indicatorSpecs: [
        {
          indicatorKey: 'd1_rashi_dignity_ordinal',
          label: 'D1 Rashi Dignity Rank',
          property: 'integrity',
          scale: {
            scaleType: 'ordinal',
            unit: 'vedic_dignity_rank',
            polarity: 'neutral',
            orientation: 'non_directional',
            isCardinalized: false,
          },
          normalizationMethodId: 'N04',
          requiredFrame: 'vedic_lahiri',
          temporalScope: 'natal_invariant',
          observationCodes: ['VEDIC_D1_DIGNITY'],
          mandatory: false,
          optionalRedistributable: false,
          domainKind: 'dignity',
        },
      ],
    },
  ],
  topLevelAggregationMethodId: 'A08',
  topLevelWeightingPolicyId: null,
  topLevelWeights: null,
  compositeAggregationAuthorized: false,
  nonCompositeReason:
    'Q01 strictly preserves non-composite vectors on real charts until downstream Q02–Q08 calibrated domain indexes exist.',
  empiricalStatus: 'not_validated',
});

const registeredIndexMap = new Map<string, IndexDefinition>([
  [Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId, Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD],
]);

registerVerificationRecord({
  entityId: Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId,
  entityType: 'q01_index',
  maturityStatus: 'proprietary_analytical_mechanism',
  mathematicalMaturityLevel: 'L1',
  calibrationStatus: 'mathematical_invariant',
  empiricalStatus: 'not_validated',
  verificationChannel: 'verified_internal',
  notes: [
    'Built-in non-composite real-chart Q01 proof index (compositeAggregationAuthorized=false).',
  ],
  modelClass: Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.modelClass,
  usageEligibility: DEFAULT_NOT_VALIDATED_USAGE_ELIGIBILITY,
});

export function assertDimensionPropertyIsolation(dim: Q01DimensionDefinition): void {
  const mismatched = dim.indicatorSpecs
    .map((s) => s.property)
    .filter((p) => p !== dim.property);
  if (mismatched.length > 0) {
    throw new Q01PropertyIsolationError(
      `QI01 violation in dimension "${dim.dimensionId}": expected uniform property "${dim.property}", but found [${Array.from(new Set(mismatched)).join(', ')}].`,
      dim.property,
      Array.from(new Set([dim.property, ...mismatched]))
    );
  }
}

export function validateQ01IndexDefinition(imd: IndexDefinition): void {
  ensureQ01MethodsRegisteredInR08();

  if (imd.empiricalStatus !== 'not_validated') {
    throw new Q01UsagePolicyBlockedError(
      imd.indexId,
      imd.usagePolicyTier,
      imd.empiricalStatus,
      `QI07 violation: Index "${imd.indexId}" cannot declare empiricalStatus="${imd.empiricalStatus}" without external Q08 validation.`
    );
  }

  if (imd.usagePolicyTier === 'empirically_supported') {
    throw new Q01UsagePolicyBlockedError(
      imd.indexId,
      imd.usagePolicyTier,
      imd.empiricalStatus,
      `QI07/R08 violation: Index "${imd.indexId}" cannot emit under "empirically_supported" while empiricalStatus="not_validated".`
    );
  }
  if (imd.usagePolicyTier === 'consumer') {
    const classPermitsConsumerWithDisclosure =
      (imd.modelClass === 'verified_mathematical_measurement' ||
        imd.modelClass === 'established_classical_calculation' ||
        imd.modelClass === 'transparent_deterministic_structural_measurement') &&
      imd.consumerDisclosureVerified === true;
    if (!classPermitsConsumerWithDisclosure) {
      throw new Q01UsagePolicyBlockedError(
        imd.indexId,
        imd.usagePolicyTier,
        imd.empiricalStatus,
        `QI07/R08 violation: Index "${imd.indexId}" cannot emit under "consumer" while empiricalStatus="not_validated" without eligible modelClass (1-3) and consumerDisclosureVerified=true.`
      );
    }
  }
  if (imd.modelClass === 'experimental_composite' && imd.usagePolicyTier !== 'experimental' && imd.usagePolicyTier !== 'diagnostic') {
    throw new Q01UsagePolicyBlockedError(
      imd.indexId,
      imd.usagePolicyTier,
      imd.empiricalStatus,
      `QI07/R08 violation: Experimental composite "${imd.indexId}" permits strictly experimental/diagnostic tiers (received "${imd.usagePolicyTier}").`
    );
  }

  if (imd.topLevelAggregationMethodId) {
    assertQ01AggregationMethodRegistered(imd.topLevelAggregationMethodId);
  }
  if (imd.topLevelWeightingPolicyId) {
    assertQ01WeightingPolicyRegistered(imd.topLevelWeightingPolicyId);
    if (imd.topLevelWeightingPolicyId === 'W06' && !imd.calibrationEvidenceId?.trim()) {
      throw new Q01UsagePolicyBlockedError(
        'W06',
        imd.usagePolicyTier,
        imd.empiricalStatus,
        `QI07/R08 violation: W06 empirically calibrated weighting in index "${imd.indexId}" is fail-closed blocked without a validated empirical calibrationEvidenceId dataset.`
      );
    }
    if (imd.topLevelWeightingPolicyId === 'W05' && imd.usagePolicyTier !== 'experimental' && imd.usagePolicyTier !== 'diagnostic') {
      throw new Q01UsagePolicyBlockedError(
        'W05',
        imd.usagePolicyTier,
        imd.empiricalStatus,
        `QI07/R08 violation: W05 expert-proposed research weighting in index "${imd.indexId}" requires experimental or diagnostic tier.`
      );
    }
  }

  // Validate QI02 against top-level weight keys/values
  if (imd.topLevelWeights) {
    for (const [k, v] of Object.entries(imd.topLevelWeights)) {
      if (isForbiddenQ01WeightingPattern(k) || !Number.isFinite(v) || v < 0) {
        if (isAuthorityClassificationToken(k)) {
          throw new Q01AuthorityMultiplierError(k);
        }
        throw new UnregisteredMathModelError(`Invalid topLevelWeight "${k}=${String(v)}" in IMD "${imd.indexId}".`);
      }
    }
  }

  // QI04: If composite aggregation is authorized and weighting policy requires explicit weights, enforce them
  if (
    imd.compositeAggregationAuthorized &&
    imd.topLevelAggregationMethodId &&
    Q01_AGGREGATION_CATALOG[imd.topLevelAggregationMethodId].requiresExplicitWeights
  ) {
    if (!imd.topLevelWeightingPolicyId) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        `QI04 violation: Index "${imd.indexId}" authorizes "${imd.topLevelAggregationMethodId}" without explicit topLevelWeightingPolicyId (implicit equal weighting forbidden).`
      );
    }
    const wSpec = Q01_WEIGHTING_CATALOG[imd.topLevelWeightingPolicyId];
    if (wSpec.requiresExplicitWeights && (!imd.topLevelWeights || Object.keys(imd.topLevelWeights).length === 0)) {
      throw new Q01ScaleCompatibilityError(
        'QI04',
        'ratio',
        `QI04 violation: Index "${imd.indexId}" specifies weighting policy "${imd.topLevelWeightingPolicyId}" without topLevelWeights.`
      );
    }
  }

  for (const dim of imd.dimensions) {
    assertQ01AggregationMethodRegistered(dim.aggregationMethodId);
    if (dim.weightingPolicyId) {
      assertQ01WeightingPolicyRegistered(dim.weightingPolicyId);
      if (dim.weightingPolicyId === 'W06' && !imd.calibrationEvidenceId?.trim()) {
        throw new Q01UsagePolicyBlockedError(
          'W06',
          imd.usagePolicyTier,
          imd.empiricalStatus,
          `QI07/R08 violation: W06 empirically calibrated weighting in dimension "${dim.dimensionId}" is fail-closed blocked without a validated empirical calibrationEvidenceId dataset.`
        );
      }
      if (dim.weightingPolicyId === 'W05' && imd.usagePolicyTier !== 'experimental' && imd.usagePolicyTier !== 'diagnostic') {
        throw new Q01UsagePolicyBlockedError(
          'W05',
          imd.usagePolicyTier,
          imd.empiricalStatus,
          `QI07/R08 violation: W05 expert-proposed research weighting in dimension "${dim.dimensionId}" requires experimental or diagnostic tier.`
        );
      }
    }
    assertDimensionPropertyIsolation(dim);

    const aggSpec = Q01_AGGREGATION_CATALOG[dim.aggregationMethodId];
    if (dim.dimensionType !== 'non_aggregatable' && aggSpec.requiresExplicitWeights) {
      if (!dim.weightingPolicyId) {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          'ratio',
          `QI04 violation in dimension "${dim.dimensionId}": aggregation "${dim.aggregationMethodId}" requires explicit weightingPolicyId.`
        );
      }
      const wSpec = Q01_WEIGHTING_CATALOG[dim.weightingPolicyId];
      if (wSpec.requiresExplicitWeights && (!dim.explicitWeights || Object.keys(dim.explicitWeights).length === 0)) {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          'ratio',
          `QI04 violation in dimension "${dim.dimensionId}": weighting policy "${dim.weightingPolicyId}" requires explicitWeights.`
        );
      }
    }

    if (dim.explicitWeights) {
      for (const [k, v] of Object.entries(dim.explicitWeights)) {
        if (isAuthorityClassificationToken(k)) {
          throw new Q01AuthorityMultiplierError(k);
        }
        if (isForbiddenQ01WeightingPattern(k) || !Number.isFinite(v) || v < 0) {
          throw new UnregisteredMathModelError(`Invalid explicitWeight "${k}" in dimension "${dim.dimensionId}".`);
        }
      }
    }

    for (const ind of dim.indicatorSpecs) {
      assertQ01NormalizationMethodRegistered(ind.normalizationMethodId);
      if (
        ind.scale.scaleType === 'ordinal' &&
        ind.scale.isCardinalized &&
        (!ind.scale.cardinalizationPolicyId || !getQ01CardinalizationPolicy(ind.scale.cardinalizationPolicyId))
      ) {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          'ordinal',
          `QI04 violation on indicator "${ind.indicatorKey}": ordinal scale cannot be cardinalized without explicit registered Q01CardinalizationPolicy.`
        );
      }
      if (
        dim.dimensionType === 'compensatory' &&
        ind.scale.scaleType === 'ordinal' &&
        !ind.scale.isCardinalized &&
        ind.normalizationMethodId !== 'N04'
      ) {
        throw new Q01ScaleCompatibilityError(
          'QI04',
          'ordinal',
          `QI04 violation on indicator "${ind.indicatorKey}": un-converted ordinal indicator cannot enter compensatory dimension "${dim.dimensionId}".`
        );
      }
    }
  }
}

export function registerQ01IndexDefinition(imd: IndexDefinition): IndexDefinition {
  validateQ01IndexDefinition(imd);
  registeredIndexMap.set(imd.indexId, imd);
  registerVerificationRecord({
    entityId: imd.indexId,
    entityType: 'q01_index',
    maturityStatus: imd.isSyntheticFixture
      ? 'candidate_uncalibrated_model'
      : 'proprietary_analytical_mechanism',
    mathematicalMaturityLevel: imd.isSyntheticFixture ? 'L4' : 'L1',
    calibrationStatus: imd.isSyntheticFixture
      ? 'uncalibrated_synthetic_only'
      : 'mathematical_invariant',
    empiricalStatus: 'not_validated',
    verificationChannel: imd.isSyntheticFixture ? 'synthetic_probe' : 'verified_internal',
    notes: [imd.description],
    modelClass: imd.modelClass,
    usageEligibility: DEFAULT_NOT_VALIDATED_USAGE_ELIGIBILITY,
  });
  return imd;
}

export function getQ01IndexDefinition(indexId: string): IndexDefinition | undefined {
  return registeredIndexMap.get(indexId);
}

export function assertQ01IndexDefinitionRegistered(indexId: string): IndexDefinition {
  const found = registeredIndexMap.get(indexId);
  if (!found) {
    throw new UnregisteredMathModelError(`q01_index:${indexId}`);
  }
  return found;
}

// ============================================================================
// 4. Fail-Closed Registry Lookup & Assertion Helpers (G10 & QA22)
// ============================================================================

export function isQ01NormalizationMethodRegistered(id: string): id is Q01NormalizationMethodId {
  return Object.prototype.hasOwnProperty.call(Q01_NORMALIZATION_CATALOG, id);
}

export function assertQ01NormalizationMethodRegistered(
  id: string
): Q01MethodMetadataSpec<Q01NormalizationMethodId> {
  if (!isQ01NormalizationMethodRegistered(id)) {
    throw new UnregisteredMathModelError(id);
  }
  return Q01_NORMALIZATION_CATALOG[id];
}

export function isQ01AggregationMethodRegistered(id: string): id is Q01AggregationMethodId {
  return Object.prototype.hasOwnProperty.call(Q01_AGGREGATION_CATALOG, id);
}

export function assertQ01AggregationMethodRegistered(
  id: string
): Q01MethodMetadataSpec<Q01AggregationMethodId> {
  if (!isQ01AggregationMethodRegistered(id)) {
    throw new UnregisteredMathModelError(id);
  }
  return Q01_AGGREGATION_CATALOG[id];
}

export function isQ01WeightingPolicyRegistered(id: string): id is Q01WeightingPolicyId {
  return Object.prototype.hasOwnProperty.call(Q01_WEIGHTING_CATALOG, id);
}

export function assertQ01WeightingPolicyRegistered(
  id: string
): Q01MethodMetadataSpec<Q01WeightingPolicyId> {
  if (isForbiddenQ01WeightingPattern(id)) {
    if (isAuthorityClassificationToken(id)) {
      throw new Q01AuthorityMultiplierError(id);
    }
    throw new UnregisteredMathModelError(
      `${id} (forbidden Q01 weighting pattern or uncalibrated legacy PHI weight)`
    );
  }
  if (!isQ01WeightingPolicyRegistered(id)) {
    throw new UnregisteredMathModelError(id);
  }
  return Q01_WEIGHTING_CATALOG[id];
}

export function isQ01SensitivityMethodRegistered(id: string): id is Q01SensitivityScenarioId {
  return Object.prototype.hasOwnProperty.call(Q01_SENSITIVITY_CATALOG, id);
}

export function assertQ01SensitivityMethodRegistered(
  id: string
): Q01MethodMetadataSpec<Q01SensitivityScenarioId> {
  if (!isQ01SensitivityMethodRegistered(id)) {
    throw new UnregisteredMathModelError(id);
  }
  return Q01_SENSITIVITY_CATALOG[id];
}

export function isQ01RankingModeRegistered(id: string): id is Q01RankingModeId {
  return Object.prototype.hasOwnProperty.call(Q01_RANKING_MODE_CATALOG, id);
}

export function assertQ01RankingModeRegistered(
  id: string
): Q01MethodMetadataSpec<Q01RankingModeId> {
  if (!isQ01RankingModeRegistered(id)) {
    throw new UnregisteredMathModelError(id);
  }
  return Q01_RANKING_MODE_CATALOG[id];
}

export function isQ01ExperimentModeRegistered(id: string): id is Q01ExperimentModeId {
  return Object.prototype.hasOwnProperty.call(Q01_EXPERIMENT_MODE_CATALOG, id);
}

export function assertQ01ExperimentModeRegistered(
  id: string
): Q01MethodMetadataSpec<Q01ExperimentModeId> {
  if (!isQ01ExperimentModeRegistered(id)) {
    throw new UnregisteredMathModelError(id);
  }
  return Q01_EXPERIMENT_MODE_CATALOG[id];
}

export function isQ01ExplanationMethodRegistered(id: string): id is Q01ExplanationMethodId {
  return Object.prototype.hasOwnProperty.call(Q01_EXPLANATION_METHOD_CATALOG, id);
}

export function assertQ01ExplanationMethodRegistered(
  id: string
): Q01MethodMetadataSpec<Q01ExplanationMethodId> {
  if (!isQ01ExplanationMethodRegistered(id)) {
    throw new UnregisteredMathModelError(id);
  }
  return Q01_EXPLANATION_METHOD_CATALOG[id];
}

export function isQ01AnyRuleOrModelRegistered(id: string): boolean {
  return (
    isQ01NormalizationMethodRegistered(id) ||
    isQ01AggregationMethodRegistered(id) ||
    isQ01WeightingPolicyRegistered(id) ||
    isQ01SensitivityMethodRegistered(id) ||
    isQ01RankingModeRegistered(id) ||
    isQ01ExperimentModeRegistered(id) ||
    isQ01ExplanationMethodRegistered(id) ||
    registeredIndexMap.has(id) ||
    isRuleRegistered(id) ||
    isR07MathModelRegistered(id) ||
    isR01RuleRegistered(id) ||
    isR03RuleRegistered(id) ||
    isR04RuleRegistered(id)
  );
}

export function assertQ01MethodOrRuleRegistered(id: string): void {
  if (isForbiddenQ01WeightingPattern(id)) {
    throw new UnregisteredMathModelError(
      `${id} (forbidden Q01 weighting or authority multiplier pattern)`
    );
  }
  if (!isQ01AnyRuleOrModelRegistered(id)) {
    throw new UnregisteredMathModelError(id);
  }
}

export function checkQ01UsagePolicy(
  methodOrIndexId: string,
  requestedTier: Q01UsagePolicyTier,
  options?: R08UsagePolicyEvaluationOptions
): R08UsagePolicyEvaluation {
  ensureQ01MethodsRegisteredInR08();
  return evaluateR08UsagePolicyEligibility(methodOrIndexId, requestedTier, options);
}

export function buildQ01DeterministicRecordId(
  prefix: string,
  parts: ReadonlyArray<string | number | boolean | null | undefined>
): string {
  const key = parts.map((p) => String(p ?? '').trim().toLowerCase()).join('|');
  return `${prefix}_${fastIdHex(key).slice(0, 24)}`;
}

export interface Q01EvaluatorLink {
  methodId: string;
  r07ModelId: string;
  phase2Module:
    | 'q01Normalization'
    | 'q01WeightingAndAggregation'
    | 'q01Sensitivity';
  evaluatorName: string;
  delegatesToRuleRegistry: boolean;
}

export const Q01_PHASE2_EVALUATOR_LINKS: Readonly<Record<string, Q01EvaluatorLink>> = Object.freeze({
  k05_three_valued_qualification: { methodId: 'k05_three_valued_qualification', r07ModelId: 'k05_three_valued_qualification', phase2Module: 'q01Normalization', evaluatorName: 'evaluateThreeValuedQualification', delegatesToRuleRegistry: true },
  N01: { methodId: 'N01', r07ModelId: 'N01', phase2Module: 'q01Normalization', evaluatorName: 'normalizeQ01Indicator', delegatesToRuleRegistry: true },
  N02: { methodId: 'N02', r07ModelId: 'N02', phase2Module: 'q01Normalization', evaluatorName: 'normalizeQ01Indicator', delegatesToRuleRegistry: true },
  N03: { methodId: 'N03', r07ModelId: 'N03', phase2Module: 'q01Normalization', evaluatorName: 'normalizeQ01Indicator', delegatesToRuleRegistry: true },
  N04: { methodId: 'N04', r07ModelId: 'N04', phase2Module: 'q01Normalization', evaluatorName: 'normalizeQ01Indicator', delegatesToRuleRegistry: true },
  N05: { methodId: 'N05', r07ModelId: 'N05', phase2Module: 'q01Normalization', evaluatorName: 'normalizeQ01Indicator', delegatesToRuleRegistry: true },
  N06: { methodId: 'N06', r07ModelId: 'N06', phase2Module: 'q01Normalization', evaluatorName: 'normalizeQ01Indicator', delegatesToRuleRegistry: true },
  N07: { methodId: 'N07', r07ModelId: 'N07', phase2Module: 'q01Normalization', evaluatorName: 'normalizeQ01Indicator', delegatesToRuleRegistry: true },
  N08: { methodId: 'N08', r07ModelId: 'N08', phase2Module: 'q01Normalization', evaluatorName: 'normalizeQ01Indicator', delegatesToRuleRegistry: true },
  W01: { methodId: 'W01', r07ModelId: 'W01', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'resolveQ01ExplicitWeights', delegatesToRuleRegistry: true },
  W02: { methodId: 'W02', r07ModelId: 'W02', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'resolveQ01ExplicitWeights', delegatesToRuleRegistry: true },
  W03: { methodId: 'W03', r07ModelId: 'W03', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'resolveQ01ExplicitWeights', delegatesToRuleRegistry: true },
  W04: { methodId: 'W04', r07ModelId: 'W04', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'resolveQ01ExplicitWeights', delegatesToRuleRegistry: true },
  W05: { methodId: 'W05', r07ModelId: 'W05', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'resolveQ01ExplicitWeights', delegatesToRuleRegistry: true },
  W06: { methodId: 'W06', r07ModelId: 'W06', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'resolveQ01ExplicitWeights', delegatesToRuleRegistry: true },
  A01: { methodId: 'A01', r07ModelId: 'A01', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'aggregateQ01Dimension', delegatesToRuleRegistry: true },
  A02: { methodId: 'A02', r07ModelId: 'A02', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'aggregateQ01Dimension', delegatesToRuleRegistry: true },
  A03: { methodId: 'A03', r07ModelId: 'A03', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'aggregateQ01Dimension', delegatesToRuleRegistry: true },
  A04: { methodId: 'A04', r07ModelId: 'A04', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'aggregateQ01Dimension', delegatesToRuleRegistry: true },
  A05: { methodId: 'A05', r07ModelId: 'A05', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'aggregateQ01Dimension', delegatesToRuleRegistry: true },
  A06: { methodId: 'A06', r07ModelId: 'A06', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'aggregateQ01Dimension', delegatesToRuleRegistry: true },
  A07: { methodId: 'A07', r07ModelId: 'A07', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'aggregateQ01Dimension', delegatesToRuleRegistry: true },
  A08: { methodId: 'A08', r07ModelId: 'A08', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'aggregateQ01Dimension', delegatesToRuleRegistry: true },
  weighted_harmonic_mean: { methodId: 'weighted_harmonic_mean', r07ModelId: 'weighted_harmonic_mean', phase2Module: 'q01WeightingAndAggregation', evaluatorName: 'evaluateWeightedHarmonicMean', delegatesToRuleRegistry: true },
  QS01: { methodId: 'QS01', r07ModelId: 'QS01', phase2Module: 'q01Sensitivity', evaluatorName: 'runQ01SensitivitySuite', delegatesToRuleRegistry: false },
  QS02: { methodId: 'QS02', r07ModelId: 'QS02', phase2Module: 'q01Sensitivity', evaluatorName: 'runQ01SensitivitySuite', delegatesToRuleRegistry: false },
  QS03: { methodId: 'QS03', r07ModelId: 'QS03', phase2Module: 'q01Sensitivity', evaluatorName: 'runQ01SensitivitySuite', delegatesToRuleRegistry: false },
  QS04: { methodId: 'QS04', r07ModelId: 'QS04', phase2Module: 'q01Sensitivity', evaluatorName: 'runQ01SensitivitySuite', delegatesToRuleRegistry: false },
  QS05: { methodId: 'QS05', r07ModelId: 'QS05', phase2Module: 'q01Sensitivity', evaluatorName: 'runQ01SensitivitySuite', delegatesToRuleRegistry: false },
  QS06: { methodId: 'QS06', r07ModelId: 'QS06', phase2Module: 'q01Sensitivity', evaluatorName: 'runQ01SensitivitySuite', delegatesToRuleRegistry: false },
});

export function getQ01RegisteredEvaluatorSignature(methodId: string): Q01EvaluatorLink | null {
  return Q01_PHASE2_EVALUATOR_LINKS[methodId] ?? null;
}

export function getQ01RegistrySnapshot() {
  ensureQ01MethodsRegisteredInR08();
  return {
    registryVersion: Q01_REGISTRY_VERSION,
    normalizationCount: Object.keys(Q01_NORMALIZATION_CATALOG).length,
    aggregationCount: Object.keys(Q01_AGGREGATION_CATALOG).length,
    weightingCount: Object.keys(Q01_WEIGHTING_CATALOG).length,
    sensitivityCount: Object.keys(Q01_SENSITIVITY_CATALOG).length,
    rankingModeCount: Object.keys(Q01_RANKING_MODE_CATALOG).length,
    experimentModeCount: Object.keys(Q01_EXPERIMENT_MODE_CATALOG).length,
    explanationMethodCount: Object.keys(Q01_EXPLANATION_METHOD_CATALOG).length,
    registeredIndexIds: Array.from(registeredIndexMap.keys()),
    r07ModelIds: Q01_R07_MATH_MODEL_SPECS.map((m) => m.modelId),
    r07Models: Q01_R07_MATH_MODEL_SPECS.map((m) => ({ ...m })),
    r07LookupById: Q01_R07_BY_ID,
    phase2EvaluatorLinks: Q01_PHASE2_EVALUATOR_LINKS,
    empiricalStatus: 'not_validated' as const,
  };
}
