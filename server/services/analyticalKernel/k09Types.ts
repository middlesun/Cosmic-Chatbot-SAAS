/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K09 Temporal Intelligence Contracts
 *
 * Pure TypeScript / Web-standard contracts (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live/paid API calls, zero DB writes, zero mutation of K01–K08 or Q01–Q08.
 *
 * Strictly conforms to CosmicCouncil_K09_Temporal_Intelligence_v1.0 (§§1–80):
 *  - 20 Temporal Capabilities (TI01–TI20, §4)
 *  - 12 Candidate Mathematical Mechanisms (TM01–TM12, §54)
 *  - 24 Governing Laws (K09-L01..K09-L24, §75)
 *  - Half-open chronological intervals [startUtc, endUtcExclusive)
 *  - 5-Level Vimshottari hierarchy (MD -> AD -> PD -> Sookshma -> Prana) + Multi-Clock Registry
 *  - Temporal Authority (TA01–TA08), Co-Period Interaction (CPI01–CPI12), PLID
 *  - Natal Activation Graph (NAG, ACT01–ACT10), Configuration Activation (CAR), Dependency Activation
 *  - Transit State (TSR), Transit–Natal (TNI01–TNI12), Applying/Separating & 4-Layer Alignment
 *  - Temporal Convergence (7 dimensions), Temporal Conflict (TC01–TC12), ATWs (9 types)
 *  - Persistence/Transitions (TTR), Dynamic Domain Matrix, Sensitivity (W_core / W_envelope)
 *  - Historical Correspondence (8 safeguards, counterexamples retained) & Prospective Records
 *  - 16-Collection DTSS (§42), 12 Temporal Fingerprints (§43), 24 Backend Products (§63), 3-Tier Compression
 *
 * Non-negotiable invariants:
 *  - Zero universal `P * D * A` scalar multiplier (§55)
 *  - Preserve vector `F(t) = (P, D, A(t), R(t), C(t), U(t))` and dual channels `T(t) = (T_S(t), T_C(t))`
 *  - `canonicalUniversalActivationScore: null`, `compositeAuthorized: false`
 *  - `empiricalStatus: 'not_validated'`
 *  - `natalImmutabilityVerified: true` (K08 baseline untouched)
 */

import type {
  DeliverabilityOrientation,
  DeliverabilityStatus,
  K08DomainId,
} from './k08Types';
import type { Q01UsagePolicyTier } from './q01Types';
import type { Q08DependabilityClass } from './q08Types';
import type { RuleMaturityStatus } from './package05Types';
import type {
  EmpiricalValidationStatus,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';

export const K09_ENGINE_VERSION = 'k09.1.0' as const;
export const K09_SCHEMA_VERSION = 'k09.temporal.1.0' as const;
export const R06_TEMPORAL_REGISTRY_VERSION = 'k09.r06.1.0' as const;

// ============================================================================
// 1. Twenty Temporal Capabilities (TI01–TI20, K09 v1.0 §4)
// ============================================================================

export const K09_CAPABILITY_IDS = [
  'TI01', 'TI02', 'TI03', 'TI04', 'TI05',
  'TI06', 'TI07', 'TI08', 'TI09', 'TI10',
  'TI11', 'TI12', 'TI13', 'TI14', 'TI15',
  'TI16', 'TI17', 'TI18', 'TI19', 'TI20',
] as const;

export type K09CapabilityId = (typeof K09_CAPABILITY_IDS)[number];

export interface K09CapabilitySpec {
  id: K09CapabilityId;
  title: string;
  specSection: string;
  keyPrinciple: string;
}

export const K09_CAPABILITY_CATALOG: Readonly<Record<K09CapabilityId, K09CapabilitySpec>> =
  Object.freeze({
    TI01: { id: 'TI01', title: 'Chronological Interval Representation', specSection: '§§5–7', keyPrinciple: 'Half-open [startUtc, endUtcExclusive) boundaries with zero gaps/overlaps and explicit year-length basis.' },
    TI02: { id: 'TI02', title: 'Multi-Level Period Hierarchy Intelligence', specSection: '§8', keyPrinciple: 'Traceable MD -> AD -> PD -> Sookshma -> Prana lineage with scale-aware weighting discipline.' },
    TI03: { id: 'TI03', title: 'Temporal Authority Intelligence', specSection: '§§9–10', keyPrinciple: 'TA01–TA08 contextual roles at activation time separated strictly from natal capacity and health.' },
    TI04: { id: 'TI04', title: 'Period-Lord Functional Activation (PLID)', specSection: '§11', keyPrinciple: 'Every active period lord links directly to K08 per-responsibility profiles without merging lordships.' },
    TI05: { id: 'TI05', title: 'Co-Period Interaction Intelligence', specSection: '§§12–13', keyPrinciple: 'Pairwise MD/AD/PD structural, dispositor, aspectual, yoga, conflict & bottleneck interactions (CPI01–CPI12).' },
    TI06: { id: 'TI06', title: 'Natal Activation Propagation (NAG)', specSection: '§§14–15', keyPrinciple: 'ACT01–ACT10 propagation over bounded acyclic / Tarjan-cycle-guarded natal dependency graph.' },
    TI07: { id: 'TI07', title: 'Configuration Temporal Activation (CAR)', specSection: '§16', keyPrinciple: 'Separates dormant, partially triggered, co-activated, constrained & conflict-suppressed Yogas/Doshas.' },
    TI08: { id: 'TI08', title: 'Dependency and Bottleneck Activation', specSection: '§17', keyPrinciple: 'Identifies when dormant natal bottlenecks, SCC cycles, or unresolved prerequisites enter active timing.' },
    TI09: { id: 'TI09', title: 'Transit Planetary State Intelligence (TSR)', specSection: '§§18–19', keyPrinciple: 'True degree-sensitive transit coordinates, velocity, retrogradation, house/sign & ephemeris disclosure.' },
    TI10: { id: 'TI10', title: 'Transit–Natal Interaction Intelligence', specSection: '§§20–21', keyPrinciple: 'TNI01–TNI12 with continuous angular proximity, applying vs separating phase & repeated episodes.' },
    TI11: { id: 'TI11', title: 'Transit–Period Alignment Intelligence', specSection: '§22', keyPrinciple: '4-layer alignment connecting slow/fast transits with active Dasha lords and shared structural targets.' },
    TI12: { id: 'TI12', title: 'Multi-Clock Timing Intelligence', specSection: '§§23–25', keyPrinciple: 'Methodologically isolated clock registry (Vimshottari, Chara, Yogini, Profection, KP, Transit) — never blended.' },
    TI13: { id: 'TI13', title: 'Temporal Convergence Intelligence', specSection: '§§26–28', keyPrinciple: 'Lineage-deduplicated Jaccard/Containment overlap across 7 dimensions without inflated double-counting.' },
    TI14: { id: 'TI14', title: 'Temporal Conflict and Competing Influence', specSection: '§§29–30', keyPrinciple: 'TC01–TC12 & Reconciliation Ledger preserving competing supporting T_S(t) and constraining T_C(t) channels.' },
    TI15: { id: 'TI15', title: 'Analytical Temporal Window Intelligence (ATW)', specSection: '§§31–33', keyPrinciple: 'Event-driven window segmentation across 9 ATW classifications retaining full F(t) component vectors.' },
    TI16: { id: 'TI16', title: 'Temporal Persistence, Transition and Sequence', specSection: '§§34–35', keyPrinciple: 'Distinguishes transient triggers from sustained structural corridors and upcoming lordship transitions.' },
    TI17: { id: 'TI17', title: 'Domain Temporal Intelligence & Matrix', specSection: '§§36–43', keyPrinciple: 'Read-only dynamic activation overlay across K08 9 domains and subfunctions without altering natal baseline.' },
    TI18: { id: 'TI18', title: 'Temporal Sensitivity and Uncertainty', specSection: '§44', keyPrinciple: '7-dimension perturbation testing yielding robust core W_core = ∩ W_i and plausible envelope W_envelope = ∪ W_i.' },
    TI19: { id: 'TI19', title: 'Historical Event Correspondence Verification', specSection: '§§45–47', keyPrinciple: '8 falsifiability safeguards retaining counterexamples and non-events; automated birth-time rectification deferred.' },
    TI20: { id: 'TI20', title: 'Prospective Investigation Contract', specSection: '§48', keyPrinciple: 'Immutable forward-looking predictions with explicit falsification conditions logged before observation.' },
  });

// ============================================================================
// 2. Twelve Math Mechanisms (TM01–TM12, §54) & 24 Governing Laws (§75)
// ============================================================================

export const K09_MATH_MECHANISM_IDS = [
  'TM01', 'TM02', 'TM03', 'TM04', 'TM05', 'TM06',
  'TM07', 'TM08', 'TM09', 'TM10', 'TM11', 'TM12',
] as const;

export type K09MathMechanismId = (typeof K09_MATH_MECHANISM_IDS)[number];

export interface K09MathMechanismSpec {
  id: K09MathMechanismId;
  name: string;
  formulaNote: string;
  calibrationStatus: 'mathematical_invariant' | 'requires_rule_and_empirical_validation';
}

export const K09_MATH_MECHANISM_CATALOG: Readonly<Record<K09MathMechanismId, K09MathMechanismSpec>> =
  Object.freeze({
    TM01: { id: 'TM01', name: 'Half-open interval algebra', formulaNote: '[startUtc, endUtcExclusive), overlap = max(0, min(b1,b2) - max(a1,a2))', calibrationStatus: 'mathematical_invariant' },
    TM02: { id: 'TM02', name: 'Temporal qualification gate', formulaNote: '3-valued logical eligibility Q_t = Q_natal AND Q_clock AND Q_transit', calibrationStatus: 'mathematical_invariant' },
    TM03: { id: 'TM03', name: 'Bounded hierarchy vector', formulaNote: 'Scale-differentiated tuple without arbitrary cross-scale weight claims', calibrationStatus: 'requires_rule_and_empirical_validation' },
    TM04: { id: 'TM04', name: 'Continuous angular proximity', formulaNote: 'd = min(|λ1-λ2|, 360-|λ1-λ2|); δ = |d - θ|; linear/quadratic orb kernels', calibrationStatus: 'mathematical_invariant' },
    TM05: { id: 'TM05', name: 'Episode & phase segmentation', formulaNote: 'Discrete episodes with entry, exactness minimum δ_min, applying/separating sign dδ/dt', calibrationStatus: 'mathematical_invariant' },
    TM06: { id: 'TM06', name: 'Multi-clock concordance', formulaNote: 'Jaccard J_T = |L_∩|/|L_∪| & directional containment C_A|B = |L_∩|/|L_A|', calibrationStatus: 'mathematical_invariant' },
    TM07: { id: 'TM07', name: 'Lineage independence discount', formulaNote: 'Deduplicate clocks sharing natal Moon/Dasha ancestor before counting convergence', calibrationStatus: 'mathematical_invariant' },
    TM08: { id: 'TM08', name: 'Window overlap & alignment', formulaNote: 'Temporal intersection ratio I(A,B) = overlap / min(dur_A, dur_B)', calibrationStatus: 'mathematical_invariant' },
    TM09: { id: 'TM09', name: 'Dual-channel competing timing', formulaNote: 'Preserve T(t) = (T_S(t), T_C(t)) explicitly without scalar cancellation', calibrationStatus: 'mathematical_invariant' },
    TM10: { id: 'TM10', name: 'Component vector F(t) retention', formulaNote: 'F(t) = (P, D, A(t), R(t), C(t), U(t)) — universal P * D * A scalar rejected (§55)', calibrationStatus: 'mathematical_invariant' },
    TM11: { id: 'TM11', name: 'Cycle-safe graph propagation', formulaNote: 'Tarjan SCC condensation + bounded depth propagation prevents recursive loop inflation', calibrationStatus: 'mathematical_invariant' },
    TM12: { id: 'TM12', name: 'Sensitivity core & envelope', formulaNote: 'W_core = ∩ W_i and W_envelope = ∪ W_i across birth/convention perturbations', calibrationStatus: 'mathematical_invariant' },
  });

export const K09_GOVERNING_LAW_IDS = [
  'K09-L01', 'K09-L02', 'K09-L03', 'K09-L04', 'K09-L05', 'K09-L06',
  'K09-L07', 'K09-L08', 'K09-L09', 'K09-L10', 'K09-L11', 'K09-L12',
  'K09-L13', 'K09-L14', 'K09-L15', 'K09-L16', 'K09-L17', 'K09-L18',
  'K09-L19', 'K09-L20', 'K09-L21', 'K09-L22', 'K09-L23', 'K09-L24',
] as const;

export type K09GoverningLawId = (typeof K09_GOVERNING_LAW_IDS)[number];

export interface K09GoverningLawSpec {
  id: K09GoverningLawId;
  lawNumber: number;
  name: string;
  principle: string;
}

export const K09_GOVERNING_LAWS_CATALOG: Readonly<Record<K09GoverningLawId, K09GoverningLawSpec>> =
  Object.freeze({
    'K09-L01': { id: 'K09-L01', lawNumber: 1, name: 'Non-creation', principle: 'Time cannot manufacture durable outcomes contradicted by natal absence.' },
    'K09-L02': { id: 'K09-L02', lawNumber: 2, name: 'Natal immutability', principle: 'Temporal computations never mutate natal PHI, YSI, DSI, NDS, or K01–K08.' },
    'K09-L03': { id: 'K09-L03', lawNumber: 3, name: 'Interval precision', principle: 'Use exact half-open [start, end) instants and disclosed year-length conventions.' },
    'K09-L04': { id: 'K09-L04', lawNumber: 4, name: 'Hierarchy differentiation', principle: 'MD, AD, PD, Sookshma, and Prana carry distinct structural scale roles.' },
    'K09-L05': { id: 'K09-L05', lawNumber: 5, name: 'Authority separation', principle: 'Temporal authority differs from natal health and general house strength.' },
    'K09-L06': { id: 'K09-L06', lawNumber: 6, name: 'Function specificity', principle: 'Activate specific functions and house lordships rather than generic planets.' },
    'K09-L07': { id: 'K09-L07', lawNumber: 7, name: 'Co-lordship', principle: 'Interpret active period lords relationally via co-period interactions (CPI).' },
    'K09-L08': { id: 'K09-L08', lawNumber: 8, name: 'Dependency propagation', principle: 'Active period lords inherit active dependencies, SCC basins, and bottlenecks.' },
    'K09-L09': { id: 'K09-L09', lawNumber: 9, name: 'Constraint activation', principle: 'Period lords also activate Doshas, conflicts, and residual constraints.' },
    'K09-L10': { id: 'K09-L10', lawNumber: 10, name: 'Transit continuity', principle: 'Model transits across continuous orb proximity, phase, and repeated episodes.' },
    'K09-L11': { id: 'K09-L11', lawNumber: 11, name: 'Transit–period alignment', principle: 'Distinguish Dasha-supported transits from unanchored transient noise.' },
    'K09-L12': { id: 'K09-L12', lawNumber: 12, name: 'Clock separation', principle: 'Keep timing clocks methodologically separate inside Clock Registry.' },
    'K09-L13': { id: 'K09-L13', lawNumber: 13, name: 'Lineage independence', principle: 'Discount shared evidence before claiming multi-clock convergence.' },
    'K09-L14': { id: 'K09-L14', lawNumber: 14, name: 'Conflict preservation', principle: 'Retain supporting T_S(t) and constraining T_C(t) channels explicitly.' },
    'K09-L15': { id: 'K09-L15', lawNumber: 15, name: 'Window segmentation', principle: 'Segment ATWs dynamically at real analytical state transitions.' },
    'K09-L16': { id: 'K09-L16', lawNumber: 16, name: 'Sequence context', principle: 'Evaluate windows in light of prior, adjacent, and succeeding periods.' },
    'K09-L17': { id: 'K09-L17', lawNumber: 17, name: 'Persistence', principle: 'Distinguish brief transitory spikes from sustained multi-layer corridors.' },
    'K09-L18': { id: 'K09-L18', lawNumber: 18, name: 'No P*D*A formula', principle: 'Reject uncalibrated universal scalar multiplication P * D * A(t).' },
    'K09-L19': { id: 'K09-L19', lawNumber: 19, name: 'Temporal sensitivity', principle: 'Expose sensitivity across birth time, dasha year, and ayanamsa boundaries.' },
    'K09-L20': { id: 'K09-L20', lawNumber: 20, name: 'Counterexample discipline', principle: 'Preserve falsifying historical mismatches and non-events alongside matches.' },
    'K09-L21': { id: 'K09-L21', lawNumber: 21, name: 'Rectification restraint', principle: 'Do not implement automated birth-time rectification or post-hoc overfitting.' },
    'K09-L22': { id: 'K09-L22', lawNumber: 22, name: 'Prospective logging', principle: 'Anchor testable forward predictions as immutable records before outcome.' },
    'K09-L23': { id: 'K09-L23', lawNumber: 23, name: 'Traceability', principle: 'Trace every temporal assertion to source intervals, K01–K08 refs & R06 rules.' },
    'K09-L24': { id: 'K09-L24', lawNumber: 24, name: 'Epistemic honesty', principle: 'Express timing as structural activation windows — never guaranteed fate.' },
  });

// ============================================================================
// 3. Vocabularies: Chronology, TA01–TA08, CPI01–CPI12, ACT01–ACT10, TNI, TC, ATW
// ============================================================================

export type TemporalClockId =
  | 'vimshottari_mahadasha'
  | 'vimshottari_antardasha'
  | 'vimshottari_pratyantardasha'
  | 'vimshottari_sookshma'
  | 'vimshottari_prana'
  | 'alternative_dasha'
  | 'annual_profection'
  | 'kp_ruling_planets'
  | 'transit_clock';

export type DashaHierarchyLevel =
  | 'mahadasha'
  | 'antardasha'
  | 'pratyantardasha'
  | 'sookshma'
  | 'prana';

export type TemporalAuthorityCode =
  | 'TA01_primary_period_authority'
  | 'TA02_co_period_qualifier'
  | 'TA03_timing_refinement_agent'
  | 'TA04_conditional_period_activator'
  | 'TA05_constrained_period_lord'
  | 'TA06_dependency_bound_authority'
  | 'TA07_transit_reinforcing_agent'
  | 'TA08_temporal_conflict_focal_point';

export type CoPeriodInteractionType =
  | 'CPI01_mutual_friendship_resonance'
  | 'CPI02_mutual_enmity_friction'
  | 'CPI03_dispositor_chain_activation'
  | 'CPI04_exchange_parivartana_resonance'
  | 'CPI05_mutual_aspect_conjunction'
  | 'CPI06_shared_house_responsibility_overlap'
  | 'CPI07_yoga_co_activation'
  | 'CPI08_dosha_co_activation'
  | 'CPI09_karmic_nodal_override_axis'
  | 'CPI10_bottleneck_amplification_pair'
  | 'CPI11_alternative_pathway_compensation'
  | 'CPI12_domain_tension_polarity';

export type NatalActivationMechanismCode =
  | 'ACT01_direct_lordship_activation'
  | 'ACT02_natural_karaka_activation'
  | 'ACT03_placement_house_activation'
  | 'ACT04_aspect_drishti_activation'
  | 'ACT05_dispositor_transmission'
  | 'ACT06_conjunction_co_occupant'
  | 'ACT07_configuration_participant'
  | 'ACT08_jaimini_karaka_activation'
  | 'ACT09_kp_star_sub_activation'
  | 'ACT10_constraint_dosha_activation';

export type TransitNatalInteractionCode =
  | 'TNI01_conjunction'
  | 'TNI02_opposition'
  | 'TNI03_parashari_special_aspect'
  | 'TNI04_major_western_aspect'
  | 'TNI05_natal_house_entry'
  | 'TNI06_natal_lord_return_or_over'
  | 'TNI07_nakshatra_pada_crossing'
  | 'TNI08_nodal_axis_trigger'
  | 'TNI09_sade_sati_or_ashtama_phase'
  | 'TNI10_jupiter_saturn_double_transit'
  | 'TNI11_dasha_lord_self_transit'
  | 'TNI12_kp_significator_trigger';

export type TemporalConflictTypeCode =
  | 'TC01_natal_absent_vs_favorable_dasha'
  | 'TC02_natal_strong_vs_constrained_dasha'
  | 'TC03_md_vs_ad_polarity_split'
  | 'TC04_supporting_yoga_vs_active_dosha'
  | 'TC05_benefic_dasha_vs_challenging_transit'
  | 'TC06_favorable_transit_vs_unanchored_dasha'
  | 'TC07_vimshottari_vs_alternative_clock'
  | 'TC08_d1_vs_varga_temporal_divergence'
  | 'TC09_parashari_vs_kp_temporal_split'
  | 'TC10_dependency_bottleneck_block_in_period'
  | 'TC11_boundary_sensitive_sandhi_uncertainty'
  | 'TC12_ephemeris_gap_indeterminacy';

export type AtwWindowCategory =
  | 'ATW01_aligned_deliverability_corridor'
  | 'ATW02_conditional_unlock_window'
  | 'ATW03_mixed_competing_activation'
  | 'ATW04_constrained_challenge_corridor'
  | 'ATW05_transient_fast_transit_trigger'
  | 'ATW06_preparatory_transition_phase'
  | 'ATW07_consolidation_persistence_phase'
  | 'ATW08_dormant_low_activation_phase'
  | 'ATW09_indeterminate_boundary_sensitive';

export type TemporalPersistenceKind =
  | 'sustained_structural_corridor'
  | 'episodic_oscillating'
  | 'transient_short_trigger'
  | 'transition_boundary';

export type ConvergenceDimensionId =
  | 'planetary_overlap'
  | 'house_overlap'
  | 'domain_overlap'
  | 'yoga_dosha_overlap'
  | 'structural_core_overlap'
  | 'directional_polarity_agreement'
  | 'temporal_boundary_coincidence';

// ============================================================================
// 4. Core Temporal Records (§§5–48)
// ============================================================================

export interface TemporalClockRegistryEntry {
  clockId: TemporalClockId;
  tradition: 'vedic_parashari' | 'jaimini' | 'hellenistic' | 'kp_krishnamurti' | 'astronomical';
  methodologyName: string;
  available: boolean;
  yearLengthConventionDays: number | null;
  lineageRootFamily: 'moon_nakshatra_vimshottari' | 'sign_based_dasha' | 'solar_profection' | 'kp_moment' | 'astronomical_ephemeris';
  sourceEvidenceIds: string[];
  limitations: string[];
}

export interface TemporalIntervalRecord {
  intervalId: string;
  clockId: TemporalClockId;
  hierarchyLevel: DashaHierarchyLevel;
  lord: PlanetaryStateSubjectName;
  parentIntervalId: string | null;
  /** Half-open interval [startUtc, endUtcExclusive) */
  startUtc: string;
  endUtcExclusive: string;
  startTimestampMs: number;
  endTimestampMs: number;
  durationDays: number;
  progressFractionAtTarget: number;
  yearLengthBasisDays: number;
  lineageAncestors: string[];
  providerReconciled: boolean;
  providerDiscrepancyDays: number | null;
  boundaryProximityHours: number;
  nearBoundaryTransitionRisk: boolean;
  sourceEvidenceIds: string[];
}

export interface TemporalAuthorityProfile {
  authorityId: string;
  lord: PlanetaryStateSubjectName;
  hierarchyLevel: DashaHierarchyLevel;
  intervalId: string;
  authorityCodes: TemporalAuthorityCode[];
  natalResponsibilityIds: string[];
  activatedHouseNumbers: number[];
  functionalRole: string | null;
  isYogakaraka: boolean | null;
  isConditionalMaraka: boolean | null;
  scaleContextNote: string;
  distinctFromNatalHealth: true;
  ruleRefs: string[];
}

export interface PeriodLordIntelligenceDossier {
  plidId: string;
  planet: PlanetaryStateSubjectName;
  activeAtLevels: DashaHierarchyLevel[];
  intervalIds: string[];
  temporalAuthority: TemporalAuthorityProfile[];
  linkedK08ResponsibilityIds: string[];
  k08NatalDossierSummary: string;
  domainOrientations: Partial<Record<K08DomainId, DeliverabilityStatus>>;
  activatedConfigurationIds: string[];
  activeDependencyRefs: string[];
  activeBottleneckRefs: string[];
  residualConstraints: string[];
  sourceEvidenceIds: string[];
}

export interface CoPeriodPlanetaryFriendshipProfile {
  naturalAtoB: 'friend' | 'neutral' | 'enemy' | 'self';
  naturalBtoA: 'friend' | 'neutral' | 'enemy' | 'self';
  naturalRelation:
    | 'mutual_friend'
    | 'mutual_enemy'
    | 'one_way_friend'
    | 'one_way_enemy'
    | 'mixed_friend_enemy'
    | 'neutral'
    | 'self';
  tatkalikaAtoB: 'friend' | 'enemy' | 'self' | 'unavailable';
  tatkalikaBtoA: 'friend' | 'enemy' | 'self' | 'unavailable';
  panchadhaAtoB: 'adhi_mitra' | 'mitra' | 'sama' | 'shatru' | 'adhi_shatru' | 'self' | 'unavailable';
  panchadhaBtoA: 'adhi_mitra' | 'mitra' | 'sama' | 'shatru' | 'adhi_shatru' | 'self' | 'unavailable';
}

export interface CoPeriodInteractionCell {
  cpiId: string;
  pairLabel: string;
  higherLevel: DashaHierarchyLevel;
  lowerLevel: DashaHierarchyLevel;
  higherLord: PlanetaryStateSubjectName;
  lowerLord: PlanetaryStateSubjectName;
  interactionTypes: CoPeriodInteractionType[];
  orientation: DeliverabilityOrientation;
  sharedHouseNumbers: number[];
  sharedConfigurationIds: string[];
  sharedSccCycle: boolean;
  planetaryFriendship?: CoPeriodPlanetaryFriendshipProfile;
  rationales: string[];
  ruleRefs: string[];
}

export interface PeriodLordInteractionMatrix {
  matrixId: string;
  activeStack: {
    mahadasha: PlanetaryStateSubjectName | null;
    antardasha: PlanetaryStateSubjectName | null;
    pratyantardasha: PlanetaryStateSubjectName | null;
    sookshma: PlanetaryStateSubjectName | null;
    prana: PlanetaryStateSubjectName | null;
  };
  cells: CoPeriodInteractionCell[];
  ruleRefs: string[];
}

export interface TemporalActivationRecord {
  activationId: string;
  targetEntityId: string;
  targetKind: 'planet_responsibility' | 'house' | 'configuration' | 'domain_subfunction' | 'dependency_core';
  targetLabel: string;
  activatedByLevel: DashaHierarchyLevel | 'transit_overlay' | 'multi_clock';
  activatingLord: PlanetaryStateSubjectName;
  mechanismCodes: NatalActivationMechanismCode[];
  propagationDepth: number;
  cycleGuardApplied: boolean;
  orientation: DeliverabilityOrientation;
  k08BaselineStatus: DeliverabilityStatus;
  activeConstraints: string[];
  sourceEvidenceIds: string[];
  ruleRefs: string[];
}

export interface NatalActivationGraphProjection {
  nagId: string;
  nodeCount: number;
  edgeCount: number;
  sccCycleGuardsTriggered: number;
  maxTraversalDepth: number;
  activatedPlanetResponsibilities: string[];
  activatedHouseNumbers: number[];
  activatedConfigurationIds: string[];
  edges: Array<{
    fromId: string;
    toId: string;
    mechanism: NatalActivationMechanismCode;
    depth: number;
    cycleDamped: boolean;
  }>;
}

export interface ConfigurationActivationRecord {
  carId: string;
  cdrId: string;
  configurationEntityId: string;
  name: string;
  configurationKind: 'yoga' | 'dosha' | 'parivartana' | 'planetary_pattern' | 'other';
  orientation: DeliverabilityOrientation;
  activationState:
    | 'fully_co_activated'
    | 'partially_triggered'
    | 'constrained_by_bottleneck'
    | 'conflict_suppressed'
    | 'dormant';
  activatingPeriodLords: PlanetaryStateSubjectName[];
  activatingTransitPlanets: PlanetaryStateSubjectName[];
  k08NatalDeliverabilityStatus: DeliverabilityStatus;
  rationale: string;
  ruleRefs: string[];
}

export interface DependencyActivationRecord {
  depActivationId: string;
  dependencyRef: string;
  dependencyKind: 'tarjan_scc_cycle' | 'k08_bottleneck' | 'mandatory_prerequisite' | 'k06_critical_dependency';
  activatedByPeriodLords: PlanetaryStateSubjectName[];
  isActiveNow: boolean;
  cyclicNonAmplificationEnforced: true;
  k08StatusPreserved: DeliverabilityStatus;
  impactNote: string;
  ruleRefs: string[];
}

export interface TransitStateRecord {
  planet: PlanetaryStateSubjectName;
  targetUtcIso: string;
  availability: 'computed_offline_meeus' | 'caller_supplied_snapshot' | 'unavailable';
  longitudeDeg: number | null;
  sign: string | null;
  degreeInSign: number | null;
  nakshatra: string | null;
  nakshatraLord: string | null;
  subLord: string | null;
  natalWholeSignHouse: number | null;
  dailyMotionDegPerDay: number | null;
  isRetrograde: boolean | null;
  isStationaryCandidate: boolean;
  disclosureNote: string;
}

export interface TransitInteractionEpisode {
  episodeId: string;
  interactionId: string;
  phase: 'applying' | 'exact_peak' | 'separating' | 'stationary_repeat_pass';
  exactPeakDeltaDeg: number;
  applyingRateDegPerHour: number | null;
  passCountNote: string;
}

export interface TransitInteractionRecord {
  interactionId: string;
  transitingPlanet: PlanetaryStateSubjectName;
  natalTargetRef: string;
  natalTargetLongitudeDeg: number | null;
  interactionCode: TransitNatalInteractionCode;
  exactTargetAngleDeg: number;
  angularSeparationDeg: number | null;
  orbOffsetDeg: number | null;
  orbLimitDeg: number;
  withinOrb: boolean;
  /** TM04 continuous proximity kernels */
  proximityKernels: {
    binaryGate: boolean;
    linearProximity: number;
    quadraticProximity: number;
  };
  phaseDirection: 'applying' | 'separating' | 'stationary' | 'unavailable';
  /** Doctrinal isolation metadata (Vedic Parashari whole-sign vs degree-orb vs Western geometric) */
  tradition?: 'vedic_parashari' | 'western_geometric';
  aspectDoctrine?:
    | 'parashari_whole_sign_drishti'
    | 'parashari_conjunction'
    | 'natal_house_occupation'
    | 'western_geometric_orb';
  wholeSignDrishtiActive?: boolean;
  wholeSignHouseOffset?: number | null;
  directedForwardAngleDeg?: number | null;
  degreeOrbActive?: boolean;
  orientation: DeliverabilityOrientation;
  episodes: TransitInteractionEpisode[];
  ruleRefs: string[];
}

export interface TransitPeriodAlignmentRecord {
  alignmentId: string;
  transitingPlanet: PlanetaryStateSubjectName;
  /** 4-Layer Alignment (K09 §22): L1 Dasha Self-Transit, L2 Target Convergence, L3 Theme Resonance, L4 Corridor */
  alignmentLayers: {
    layer1DashaLordSelfTransit: boolean;
    layer2SharedTargetConvergence: boolean;
    layer3ThemeOrDomainResonance: boolean;
    layer4StructuralCorridor: boolean;
  };
  alignmentTier: 'multi_layer_anchored' | 'single_layer_resonance' | 'unanchored_transient';
  alignedDashaLevels: DashaHierarchyLevel[];
  sharedTargetRefs: string[];
  note: string;
  ruleRefs: string[];
}

export interface TemporalConvergenceRecord {
  convergenceId: string;
  clockA: TemporalClockId | string;
  clockB: TemporalClockId | string;
  dimensionsMatched: ConvergenceDimensionId[];
  /** TM06 & TM07 lineage-deduplicated sets */
  uniqueTargetsA: number;
  uniqueTargetsB: number;
  intersectionCount: number;
  unionCount: number;
  jaccardOverlap: number;
  containmentAInB: number;
  containmentBInA: number;
  lineageIndependent: boolean;
  lineageDiscountNote: string;
  ruleRefs: string[];
}

export interface TemporalConflictRecord {
  conflictId: string;
  conflictType: TemporalConflictTypeCode;
  targetRef: string;
  supportingPoleSummary: string;
  constrainingPoleSummary: string;
  severity: 'material' | 'moderate' | 'informational';
  unresolved: boolean;
  ruleRefs: string[];
}

export interface TemporalReconciliationLedger {
  ledgerId: string;
  totalConflicts: number;
  conflictsByType: Partial<Record<TemporalConflictTypeCode, number>>;
  records: TemporalConflictRecord[];
  /** TM09 invariant: T_S(t) and T_C(t) preserved as uncollapsed channels */
  dualChannelsPreserved: true;
}

export interface AnalyticalTemporalWindow {
  windowId: string;
  category: AtwWindowCategory;
  targetRef: string;
  domainOrScope: K08DomainId | 'general_chart';
  startUtc: string;
  endUtcExclusive: string;
  segmentationDrivers: string[];
  /** TM10 explicit vector retention — zero P*D*A product */
  componentVectorF: {
    potentialRef: string;
    natalDeliverabilityStatus: DeliverabilityStatus;
    activationScopeSummary: string;
    transitResonanceSummary: string;
    conflictRefs: string[];
    uncertaintySummary: string;
  };
  /** TM09 uncollapsed dual channels */
  dualChannelsT: {
    supportingChannelTS: string[];
    constrainingChannelTC: string[];
    simultaneousCompetingForces: boolean;
  };
  persistenceKind: TemporalPersistenceKind;
  ruleRefs: string[];
}

export interface PersistenceProfileRecord {
  targetRef: string;
  persistenceKind: TemporalPersistenceKind;
  activeAcrossLevels: DashaHierarchyLevel[];
  transitAnchorCount: number;
  corridorDurationDays: number;
  note: string;
}

export interface TemporalTransitionRecord {
  transitionId: string;
  clockId: TemporalClockId;
  hierarchyLevel: DashaHierarchyLevel;
  fromLord: PlanetaryStateSubjectName;
  toLord: PlanetaryStateSubjectName;
  transitionUtc: string;
  daysFromTargetInstant: number;
  within90Days: boolean;
  functionalShiftSummary: string;
}

export interface DynamicDomainTemporalCell {
  domain: K08DomainId;
  /** Strictly read-only reference from K08 without ever mutating K08 */
  k08NatalDeliverabilityStatus: DeliverabilityStatus;
  activeSupportSignals: string[];
  activeConstraintSignals: string[];
  activeTransitInteractions: string[];
  activeConfigurationCarIds: string[];
  dynamicTemporalQualification:
    | 'anchored_active'
    | 'conditionally_activated'
    | 'mixed_competing_active'
    | 'constrained_in_period'
    | 'dormant_baseline_preserved'
    | 'natal_blocked_cannot_override';
  /** Law 01 enforcement */
  natalNonCreationEnforced: true;
  subfunctionHighlights: Array<{
    subfunctionId: string;
    natalStatus: DeliverabilityStatus;
    activeLordsLinked: PlanetaryStateSubjectName[];
    dynamicStatus: string;
  }>;
}

export interface DynamicDomainTemporalMatrix {
  matrixId: string;
  referenceDateIso: string;
  domains: Record<K08DomainId, DynamicDomainTemporalCell>;
  k08NatalImmutabilityPreserved: true;
}

export interface TemporalSensitivityScenario {
  scenarioId: string;
  dimension:
    | 'birth_time_shift'
    | 'dasha_year_convention'
    | 'ayanamsa_boundary'
    | 'target_window_step'
    | 'node_convention'
    | 'disputed_aspect_orb'
    | 'ephemeris_availability';
  label: string;
  activeStackSnapshot: {
    mahadasha: PlanetaryStateSubjectName | null;
    antardasha: PlanetaryStateSubjectName | null;
    pratyantardasha: PlanetaryStateSubjectName | null;
    sookshma: PlanetaryStateSubjectName | null;
  };
  shiftedAtAnyLevel: boolean;
  deepestShiftedLevel: DashaHierarchyLevel | 'none';
  note: string;
}

export interface TemporalSensitivityReport {
  reportId: string;
  scenarios: TemporalSensitivityScenario[];
  /** TM12 W_core = intersection of invariant active targets across scenarios */
  robustCoreTargetsWCore: string[];
  /** TM12 W_envelope = union of all plausible targets across scenarios */
  plausibleEnvelopeTargetsWEnvelope: string[];
  boundarySensitiveLevels: DashaHierarchyLevel[];
}

export interface HistoricalEventAnchorInput {
  anchorId: string;
  eventDateIso: string;
  domain: K08DomainId;
  description: string;
  expectedPolarities?: 'supporting' | 'challenging' | 'mixed';
  /** Allows callers to mark non-events or unexpected null outcomes explicitly */
  eventOccurred: boolean;
}

export interface HistoricalCorrespondenceRecord {
  anchorId: string;
  eventDateIso: string;
  domain: K08DomainId;
  eventOccurred: boolean;
  k08NatalBaseline: DeliverabilityStatus;
  activeDashaStackAtEvent: string;
  correspondenceOutcome:
    | 'corresponds_with_natal_and_timing'
    | 'counterexample_natal_unsupported_or_dormant'
    | 'counterexample_expected_timing_absent'
    | 'non_event_null_record'
    | 'indeterminate_partial_ephemeris';
  safeguardsApplied: {
    preRegisteredAnchorOnly: true;
    nonEventChecked: true;
    counterexampleRetained: true;
    noPostHocWeightTuning: true;
    automatedRectificationDeferred: true;
  };
  rationale: string;
}

export interface ProspectiveInvestigationRecord {
  recordId: string;
  createdAtUtc: string;
  domain: K08DomainId;
  windowStartUtc: string;
  windowEndUtcExclusive: string;
  falsificationCondition: string;
  expectedStructuralPattern: string;
  immutableHash: string;
  immutableRecordLocked: true;
}

// ============================================================================
// 5. 16-Collection DTSS (§42), 12 Fingerprints (§43), 24 Products (§63), 3 Tiers
// ============================================================================

export const K09_TEMPORAL_FINGERPRINT_IDS = [
  'high_convergence_corridor',
  'natal_gated_period',
  'competing_timing_polarity',
  'constrained_dasha_transit_burden',
  'multi_layer_dasha_transit_lock',
  'transient_surface_trigger',
  'cycle_amplification_guarded',
  'transitional_boundary_window',
  'clock_divergence_active',
  'conditional_unlock_timing',
  'dormant_quiet_corridor',
  'ephemeris_or_birth_sensitive',
] as const;

export type K09TemporalFingerprintId = (typeof K09_TEMPORAL_FINGERPRINT_IDS)[number];

export interface K09FingerprintRecord {
  fingerprintId: K09TemporalFingerprintId;
  active: boolean;
  evidenceRefs: string[];
  summary: string;
}

/** Canonical 16-Collection Dynamic Temporal Structural Signature (K09 v1.0 §42) */
export interface DynamicTemporalStructuralSignature {
  schemaVersion: typeof K09_SCHEMA_VERSION;
  referenceDateIso: string;
  targetUtcIso: string;
  k08BaselineChartHash: string;
  /** 16 canonical DTSS collections */
  clockRegistry: TemporalClockRegistryEntry[];
  activeIntervals: TemporalIntervalRecord[];
  temporalAuthorityProfiles: TemporalAuthorityProfile[];
  periodLordDossiers: PeriodLordIntelligenceDossier[];
  coPeriodMatrix: PeriodLordInteractionMatrix;
  natalActivationRecords: TemporalActivationRecord[];
  configurationActivations: ConfigurationActivationRecord[];
  dependencyActivations: DependencyActivationRecord[];
  transitStates: TransitStateRecord[];
  transitInteractions: TransitInteractionRecord[];
  transitPeriodAlignments: TransitPeriodAlignmentRecord[];
  temporalConvergences: TemporalConvergenceRecord[];
  conflictReconciliationLedger: TemporalReconciliationLedger;
  analyticalTemporalWindows: AnalyticalTemporalWindow[];
  domainTemporalMatrix: DynamicDomainTemporalMatrix;
  temporalSensitivityAndTransitions: {
    sensitivity: TemporalSensitivityReport;
    transitions: TemporalTransitionRecord[];
    persistenceProfiles: PersistenceProfileRecord[];
  };
  fingerprints: K09FingerprintRecord[];
  empiricalStatus: EmpiricalValidationStatus;
}

export const K09_BACKEND_PRODUCT_IDS = [
  'dynamic_temporal_signature',
  'vimshottari_chronology_tree',
  'active_period_lord_stack',
  'temporal_authority_profiles',
  'period_lord_intelligence_dossiers',
  'co_period_interaction_matrix',
  'natal_activation_graph',
  'configuration_activation_index',
  'dependency_bottleneck_activation_map',
  'transit_state_registry',
  'transit_natal_interaction_matrix',
  'transit_episode_tracker',
  'transit_period_alignment_view',
  'multi_clock_registry_view',
  'temporal_convergence_report',
  'temporal_conflict_ledger',
  'analytical_temporal_windows',
  'persistence_and_sequence_corridor',
  'upcoming_transition_radar',
  'dynamic_domain_temporal_matrix',
  'domain_temporal_subfunction_grid',
  'temporal_sensitivity_envelope',
  'historical_correspondence_ledger',
  'prospective_investigation_registry',
] as const;

export type K09BackendProductId = (typeof K09_BACKEND_PRODUCT_IDS)[number];

export interface K09ThreeTierOutputs {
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

export interface K09ChronologyAndActivationResult {
  schemaVersion: typeof K09_SCHEMA_VERSION;
  engineVersion: typeof K09_ENGINE_VERSION;
  registryVersion: typeof R06_TEMPORAL_REGISTRY_VERSION;
  referenceDateIso: string;
  targetUtcIso: string;
  dashaYearConventionDays: number;
  k08BaselineChartHash: string;
  k08CompleteHash: string;
  k09ChronologyHash: string;
  canonicalUniversalActivationScore: null;
  compositeAuthorized: false;
  empiricalStatus: EmpiricalValidationStatus;
  clockRegistry: TemporalClockRegistryEntry[];
  activeIntervals: TemporalIntervalRecord[];
  activeStack: PeriodLordInteractionMatrix['activeStack'];
  temporalAuthorityProfiles: TemporalAuthorityProfile[];
  periodLordDossiers: PeriodLordIntelligenceDossier[];
  coPeriodMatrix: PeriodLordInteractionMatrix;
  natalActivationGraph: NatalActivationGraphProjection;
  natalActivationRecords: TemporalActivationRecord[];
  configurationActivations: ConfigurationActivationRecord[];
  dependencyActivations: DependencyActivationRecord[];
  transitions: TemporalTransitionRecord[];
  persistenceProfiles: PersistenceProfileRecord[];
  r06RulesExecuted: string[];
  limitations: string[];
}

export interface K09CompleteTemporalResult extends K09ChronologyAndActivationResult {
  transitStates: TransitStateRecord[];
  transitInteractions: TransitInteractionRecord[];
  transitPeriodAlignments: TransitPeriodAlignmentRecord[];
  temporalConvergences: TemporalConvergenceRecord[];
  conflictReconciliationLedger: TemporalReconciliationLedger;
  analyticalTemporalWindows: AnalyticalTemporalWindow[];
  domainTemporalMatrix: DynamicDomainTemporalMatrix;
  sensitivityReport: TemporalSensitivityReport;
  historicalCorrespondences: HistoricalCorrespondenceRecord[];
  prospectiveInvestigations: ProspectiveInvestigationRecord[];
  dynamicTemporalSignature: DynamicTemporalStructuralSignature;
  fingerprints: K09FingerprintRecord[];
  backendProjections: Record<K09BackendProductId, { productId: K09BackendProductId; payload: unknown }>;
  threeTierOutputs: K09ThreeTierOutputs;
  usagePolicyTier: Q01UsagePolicyTier;
  lawsEnforced: readonly K09GoverningLawId[];
  k09TemporalHash: string;
  natalImmutabilityVerified: true;
  k08PreHash: string;
  k08PostHash: string;
  upstreamImmutabilityVerified: true;
  upstreamPreHash: string;
  upstreamPostHash: string;
  ephemerisCapabilities: {
    offlineSunMoonAvailable: true;
    offlineOuterPlanetsAvailable: boolean;
    callerSnapshotSupplied: boolean;
    capabilityDisclosureTags: string[];
  };
  dependabilityClassNote: Q08DependabilityClass | null;
  trustCeiling: PropagatedTrustLevel;
}

// ============================================================================
// 6. R06 Temporal Rule Registry Contract
// ============================================================================

export interface R06TemporalRuleDefinition {
  ruleId: string;
  version: string;
  ruleFamily: 'temporal_intelligence';
  ruleClassification: RuleMaturityStatus;
  applicableCapabilities: readonly K09CapabilityId[];
  mathematicalMechanismId: K09MathMechanismId;
  requiredEvidence: readonly string[];
  mechanismId: string;
  sourceAttribution: {
    sourceType: 'classical' | 'proprietary' | 'astronomical';
    referenceCode: string;
    citation: string;
  };
  verificationStatus: 'verified_internal' | 'methodological_convention';
  knownLimitations: readonly string[];
  description: string;
}

export class UnregisteredTemporalRuleError extends Error {
  ruleId: string;
  constructor(ruleId: string) {
    super(`Unregistered R06 temporal rule "${ruleId}".`);
    this.name = 'UnregisteredTemporalRuleError';
    this.ruleId = ruleId;
  }
}
