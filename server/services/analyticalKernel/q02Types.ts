/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q02 (Planetary Health Intelligence)
 * Core Type Contracts, Governing Laws (PHL01–PHL24), Acceptance Criteria (PH-A01–PH-A35),
 * and Phase 1–4 Interfaces.
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 *
 * All Q02 artifacts strictly maintain `empiricalStatus: 'not_validated'`.
 */

import type {
  Q01AppliedModifierTrace,
  Q01ChannelBalanceRecord,
  Q01GatingAuditRecord,
  Q01IndependenceAuditRecord,
  Q01IndependenceClass,
  Q01MeasurementProperty,
  Q01MeasurementState,
  Q01NormalizationMethodId,
  Q01OverlapGroupResolution,
  Q01ScaleContract,
  Q01TransitionAuditRecord,
  Q01TransitionSeparationFlag,
  Q01UsagePolicyTier,
  QuantitativeDimensionRecord,
  QuantitativeIndicatorRecord,
} from './q01Types';
import type { EvidenceEntityRef, CanonicalEvidenceFrame, PlanetaryStateSubjectName, PropagatedTrustLevel } from './types';
import type { TemporalScope } from '../v2Engine/types';

// ============================================================================
// 1. Canonical Q02 Constants & Identifiers
// ============================================================================

export const Q02_ENGINE_VERSION = 'q02.1.0' as const;
export const Q02_PHI_IMD_ID = 'q02_phi_classical_seven_v1' as const;
export const Q02_NCI_IMD_ID = 'q02_nci_lunar_nodes_v1' as const;

export const Q02_CLASSICAL_PLANETS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
] as const;

export type Q02ClassicalPlanet = (typeof Q02_CLASSICAL_PLANETS)[number];

export const Q02_TARA_GRAHAS = [
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
] as const;

export type Q02TaraGraha = (typeof Q02_TARA_GRAHAS)[number];

export const Q02_LUNAR_NODES = ['Rahu', 'Ketu'] as const;
export type Q02LunarNode = (typeof Q02_LUNAR_NODES)[number];

export const Q02_EXCLUDED_NON_CLASSICAL_SHADBALA_BAV = [
  'Rahu',
  'Ketu',
  'Ascendant',
] as const;

export const Q02_DIMENSION_IDS = [
  'PH-D01',
  'PH-D02',
  'PH-D03',
  'PH-D04',
  'PH-D05',
] as const;

export type Q02DimensionId = (typeof Q02_DIMENSION_IDS)[number];

export const Q02_DIMENSION_KEYS = [
  'intrinsic_capacity',
  'positional_integrity',
  'operating_condition',
  'dependency_integrity',
  'divisional_condition',
] as const;

export type Q02DimensionKey = (typeof Q02_DIMENSION_KEYS)[number];

export const Q02_DIMENSION_ID_TO_KEY: Readonly<Record<Q02DimensionId, Q02DimensionKey>> =
  Object.freeze({
    'PH-D01': 'intrinsic_capacity',
    'PH-D02': 'positional_integrity',
    'PH-D03': 'operating_condition',
    'PH-D04': 'dependency_integrity',
    'PH-D05': 'divisional_condition',
  });

export const Q02_DIMENSION_KEY_TO_ID: Readonly<Record<Q02DimensionKey, Q02DimensionId>> =
  Object.freeze({
    intrinsic_capacity: 'PH-D01',
    positional_integrity: 'PH-D02',
    operating_condition: 'PH-D03',
    dependency_integrity: 'PH-D04',
    divisional_condition: 'PH-D05',
  });

export const Q02_DIMENSION_TO_Q01_DIM_ID: Readonly<Record<Q02DimensionId, string>> =
  Object.freeze({
    'PH-D01': 'ph_d01_intrinsic_capacity',
    'PH-D02': 'ph_d02_positional_integrity',
    'PH-D03': 'ph_d03_operating_condition',
    'PH-D04': 'ph_d04_dependency_integrity',
    'PH-D05': 'ph_d05_divisional_condition',
  });

/**
 * QI01 Property Assignment per Q02 Dimension:
 * - PH-D01 -> 'capacity'
 * - PH-D02 -> 'integrity'
 * - PH-D03 -> 'stability'
 * - PH-D04 -> 'resilience' (strictly isolated from Stage 10 epistemic 'dependability' per PHL18)
 * - PH-D05 -> 'integrity' (isolated via distinct dimensionId 'ph_d05_divisional_condition' + non_aggregatable A08)
 */
export const Q02_DIMENSION_TO_Q01_PROPERTY: Readonly<
  Record<Q02DimensionId, Q01MeasurementProperty>
> = Object.freeze({
  'PH-D01': 'capacity',
  'PH-D02': 'integrity',
  'PH-D03': 'stability',
  'PH-D04': 'resilience',
  'PH-D05': 'integrity',
});

export const Q02_INDICATOR_FAMILIES = [
  'PH-F01',
  'PH-F02',
  'PH-F03',
  'PH-F04',
  'PH-F05',
  'PH-F06',
  'PH-F07',
  'PH-F08',
] as const;

export type Q02IndicatorFamilyId = (typeof Q02_INDICATOR_FAMILIES)[number];

export interface Q02IndicatorFamilyMeta {
  familyId: Q02IndicatorFamilyId;
  dimensionId: Q02DimensionId | 'cross_cutting';
  name: string;
  description: string;
}

export const Q02_INDICATOR_FAMILY_METADATA: Readonly<
  Record<Q02IndicatorFamilyId, Q02IndicatorFamilyMeta>
> = Object.freeze({
  'PH-F01': {
    familyId: 'PH-F01',
    dimensionId: 'PH-D01',
    name: 'Classical Quantitative Strength & Lineage (Shadbala)',
    description:
      'Canonical Shadbala totals, uncapped requirement ratios, BPHS 6.5R vs Modern 5.0R thresholds, 6-family breakdown, and Sthana/Kala subcomponents with strict non-double-counting.',
  },
  'PH-F02': {
    familyId: 'PH-F02',
    dimensionId: 'PH-D01',
    name: 'Ashtakavarga, Vimshopaka & Ishta-Kashta Capacity Facets',
    description:
      'Bhinnashtakavarga natal sign bindus (preserving 0 as valid), highest-order Vimshopaka scheme, and Ishta/Kashta Phala balance with Prastara/Pinda and Shadbala overlap deduplication.',
  },
  'PH-F03': {
    familyId: 'PH-F03',
    dimensionId: 'PH-D02',
    name: 'Positional Integrity & Multi-Frame Coordinate Preservation',
    description:
      'Non-cardinal ordinal D1 Rashi dignity (N04), separated Whole-Sign D1 / Bhava-Chalit / KP Placidus frames, degree exaltation/debilitation arcs (N03), and Gandanta/Sandhi/Nakshatra boundary proximity.',
  },
  'PH-F04': {
    familyId: 'PH-F04',
    dimensionId: 'PH-D03',
    name: 'Operating Condition, Combustion Margins & Kinematics',
    description:
      'Descriptive combustion threshold margin (M = T - d, Sun excluded, Moon lunar phase separated), non-scalar retrogression & speed/station, Tara-Graha Graha Yuddha (non-duplicated with Kala Yuddha), and provisional Avasthas.',
  },
  'PH-F05': {
    familyId: 'PH-F05',
    dimensionId: 'PH-D04',
    name: 'Dependency & Relational Integrity',
    description:
      'Qualified sign/stellar dispositor transmission, Tarjan SCC cyclic safeguards (zero recursive PHI), Parivartana, and relational aspect/conjunction/enclosure channels.',
  },
  'PH-F06': {
    familyId: 'PH-F06',
    dimensionId: 'PH-D05',
    name: 'Divisional Condition & D1/D9 Contrast Classifications',
    description:
      '6 descriptive D1/D9 profiles, Vargottama sign continuity (non-boost), and cross-Varga / Saptavargaja / Vimshopaka overlap protection.',
  },
  'PH-F07': {
    familyId: 'PH-F07',
    dimensionId: 'cross_cutting',
    name: 'Planet-Specific Applicability & Measurement Policies',
    description:
      'Declarative governance metadata for Sun through Saturn enforcing planet-specific applicability inside a shared 5-dimensional health model without planetary multipliers.',
  },
  'PH-F08': {
    familyId: 'PH-F08',
    dimensionId: 'cross_cutting',
    name: 'Interaction-Aware Modification & Competing Channels',
    description:
      'Idempotent K05 PML Original -> Modified -> Residual lineage, I05/I06/I03 separation, gated Residual = Original * (1 - m), and separated S vs C competing channels.',
  },
});

// ============================================================================
// 2. Governing Laws (PHL01–PHL24) & Acceptance Criteria (PH-A01–PH-A35)
// ============================================================================

export type Q02GoverningLawId =
  | 'PHL01'
  | 'PHL02'
  | 'PHL03'
  | 'PHL04'
  | 'PHL05'
  | 'PHL06'
  | 'PHL07'
  | 'PHL08'
  | 'PHL09'
  | 'PHL10'
  | 'PHL11'
  | 'PHL12'
  | 'PHL13'
  | 'PHL14'
  | 'PHL15'
  | 'PHL16'
  | 'PHL17'
  | 'PHL18'
  | 'PHL19'
  | 'PHL20'
  | 'PHL21'
  | 'PHL22'
  | 'PHL23'
  | 'PHL24';

export interface Q02GoverningLawDescriptor {
  id: Q02GoverningLawId;
  title: string;
  statement: string;
  empiricalStatus: 'not_validated';
}

export const Q02_GOVERNING_LAWS: Readonly<
  Record<Q02GoverningLawId, Q02GoverningLawDescriptor>
> = Object.freeze({
  PHL01: {
    id: 'PHL01',
    title: 'Health Is Not Authority',
    statement:
      'Structural/functional authority classifications (AC1–AC6) must never act as numeric PHI weights or boost/penalize planetary health.',
    empiricalStatus: 'not_validated',
  },
  PHL02: {
    id: 'PHL02',
    title: 'Health Is Not Favourability',
    statement:
      'Natural benefic/malefic nature or functional auspiciousness alone never substitutes for or directly scores planetary health.',
    empiricalStatus: 'not_validated',
  },
  PHL03: {
    id: 'PHL03',
    title: 'Health Is Not Deliverability',
    statement:
      'Planetary health remains strictly distinct from downstream event/house deliverability and execution synthesis (K08).',
    empiricalStatus: 'not_validated',
  },
  PHL04: {
    id: 'PHL04',
    title: 'Natal Health Independent of Temporal Activation',
    statement:
      'Natal PHI and NCI profiles must remain strictly invariant under K09 Dasha/Gochar/Varshaphala temporal activation changes.',
    empiricalStatus: 'not_validated',
  },
  PHL05: {
    id: 'PHL05',
    title: 'Capacity and Integrity Remain Distinct',
    statement:
      'Quantitative capacity (PH-D01) and positional/divisional integrity (PH-D02/PH-D05) remain separated under QI01 property isolation.',
    empiricalStatus: 'not_validated',
  },
  PHL06: {
    id: 'PHL06',
    title: 'Validity Precedes Measurement',
    statement:
      'All indicators pass pre-quantification G01–G10 eligibility gates before any normalization or dimension aggregation.',
    empiricalStatus: 'not_validated',
  },
  PHL07: {
    id: 'PHL07',
    title: 'Existence Precedes Magnitude',
    statement:
      'Three-valued K05 I01 qualification checks whether a mechanism or condition exists before applying any quantitative operator.',
    empiricalStatus: 'not_validated',
  },
  PHL08: {
    id: 'PHL08',
    title: 'Categorical Observations Are Not Automatically Cardinal',
    statement:
      'Ordinal dignity ranks (N04) and categorical Avasthas preserve isCardinalized=false unless an explicit approved policy exists.',
    empiricalStatus: 'not_validated',
  },
  PHL09: {
    id: 'PHL09',
    title: 'Shared Evidence Must Not Be Rewarded Repeatedly',
    statement:
      '5-class Q01 independence deduplication prevents Shadbala subcomponents, Prastara/Shodhana, and alternative Vimshopaka schemes from double-counting.',
    empiricalStatus: 'not_validated',
  },
  PHL10: {
    id: 'PHL10',
    title: 'Modifications Act on Specific Targets Without Double Application',
    statement:
      'K05 PML transitions bind strictly to their declared T01–T05 targets and are consumed idempotently without re-applying upstream adjustments.',
    empiricalStatus: 'not_validated',
  },
  PHL11: {
    id: 'PHL11',
    title: 'Cancellation Is Not Compensation',
    statement:
      'Targeted I05 constraint cancellation (e.g., Neecha Bhanga) and independent I06 compensation are tracked separately without masking residual constraints.',
    empiricalStatus: 'not_validated',
  },
  PHL12: {
    id: 'PHL12',
    title: 'Residual Constraints Remain Visible',
    statement:
      'Original -> Modified -> Residual state lineage and residual constraints remain preserved across all views, including focused consumption.',
    empiricalStatus: 'not_validated',
  },
  PHL13: {
    id: 'PHL13',
    title: 'Dependencies Require Qualified Transmission',
    statement:
      'Dispositor and relational dependencies carry explicit role qualification and never multiply intrinsic health by dispositor health.',
    empiricalStatus: 'not_validated',
  },
  PHL14: {
    id: 'PHL14',
    title: 'Cyclic Relationships Must Not Create Recursive PHI',
    statement:
      'Tarjan SCC dispositor cycles preserve collective cycle membership and upstream inflows without recursive PHI feedback or fabricated single final dispositors.',
    empiricalStatus: 'not_validated',
  },
  PHL15: {
    id: 'PHL15',
    title: 'Divisional Contrast Is Not Automatic Cancellation',
    statement:
      'D9 exaltation or Vargottama continuity is preserved explicitly and never automatically erases D1 debilitation or operating affliction.',
    empiricalStatus: 'not_validated',
  },
  PHL16: {
    id: 'PHL16',
    title: 'Planet-Specific Conditions Require Planet-Specific Applicability',
    statement:
      'Sun, Moon, and Tara Grahas enforce rule-level applicability (e.g., Sun combustion/retrograde exclusion, Tara-Graha-only war) inside a unified 5D model.',
    empiricalStatus: 'not_validated',
  },
  PHL17: {
    id: 'PHL17',
    title: 'Nodes Require a Separate Measurement Model',
    statement:
      'Rahu and Ketu operate under a separate Nodal Condition Index (NCI) IMD with zero Shadbala/BAV fabrication and blocked cross-category ranking against classical planets.',
    empiricalStatus: 'not_validated',
  },
  PHL18: {
    id: 'PHL18',
    title: 'Dependability Is Not Magnitude',
    statement:
      'Seven epistemic dependability axes remain strictly decoupled from measured health magnitudes; provisional status never artificially scales down scores.',
    empiricalStatus: 'not_validated',
  },
  PHL19: {
    id: 'PHL19',
    title: 'Missing Evidence Is Not Zero',
    statement:
      'Missing measurements remain measurementState="missing" (null) while genuine zero-valued measurements (such as 0 Ashtakavarga bindus) remain valid.',
    empiricalStatus: 'not_validated',
  },
  PHL20: {
    id: 'PHL20',
    title: 'A Composite Cannot Replace Its Underlying Profile',
    statement:
      'Even experimental scalar composites must always preserve the underlying 5-dimensional vector profile, residuals, conflicts, and lineage.',
    empiricalStatus: 'not_validated',
  },
  PHL21: {
    id: 'PHL21',
    title: 'No Unapproved Weights Become Production Defaults',
    statement:
      'Canonical composite PHI and NCI scalars remain null (compositeAggregationAuthorized=false) until calibrated and approved.',
    empiricalStatus: 'not_validated',
  },
  PHL22: {
    id: 'PHL22',
    title: 'Comparative Rankings Require Compatible Measurements',
    statement:
      'Rankings permit strictly comparable quantities or partial-order/Pareto comparisons and refuse incompatible or cross-category ordering.',
    empiricalStatus: 'not_validated',
  },
  PHL23: {
    id: 'PHL23',
    title: 'Mathematical Verification Is Not Empirical Validation',
    statement:
      'All Q02 outputs retain empiricalStatus="not_validated" regardless of internal mathematical or unit test passes.',
    empiricalStatus: 'not_validated',
  },
  PHL24: {
    id: 'PHL24',
    title: 'Analytical Findings Must Remain Traceable and Revisable',
    statement:
      'Every Q02 indicator, dimension, fingerprint, and experimental comparison retains deterministic IDs, evidence provenance, and versioned contracts.',
    empiricalStatus: 'not_validated',
  },
});

export type Q02AcceptanceCriterionId =
  | 'PH-A01'
  | 'PH-A02'
  | 'PH-A03'
  | 'PH-A04'
  | 'PH-A05'
  | 'PH-A06'
  | 'PH-A07'
  | 'PH-A08'
  | 'PH-A09'
  | 'PH-A10'
  | 'PH-A11'
  | 'PH-A12'
  | 'PH-A13'
  | 'PH-A14'
  | 'PH-A15'
  | 'PH-A16'
  | 'PH-A17'
  | 'PH-A18'
  | 'PH-A19'
  | 'PH-A20'
  | 'PH-A21'
  | 'PH-A22'
  | 'PH-A23'
  | 'PH-A24'
  | 'PH-A25'
  | 'PH-A26'
  | 'PH-A27'
  | 'PH-A28'
  | 'PH-A29'
  | 'PH-A30'
  | 'PH-A31'
  | 'PH-A32'
  | 'PH-A33'
  | 'PH-A34'
  | 'PH-A35';

export interface Q02AcceptanceCriterionDescriptor {
  id: Q02AcceptanceCriterionId;
  criterion: string;
  targetPhases: readonly (1 | 2 | 3 | 4 | 5)[];
  empiricalStatus: 'not_validated';
}

export const Q02_ACCEPTANCE_CRITERIA: Readonly<
  Record<Q02AcceptanceCriterionId, Q02AcceptanceCriterionDescriptor>
> = Object.freeze({
  'PH-A01': {
    id: 'PH-A01',
    criterion: 'All 7 classical planetary profiles generated',
    targetPhases: [1, 2, 3, 4],
    empiricalStatus: 'not_validated',
  },
  'PH-A02': {
    id: 'PH-A02',
    criterion: 'Separate Rahu and Ketu profiles (NCI) generated',
    targetPhases: [3, 4],
    empiricalStatus: 'not_validated',
  },
  'PH-A03': {
    id: 'PH-A03',
    criterion: 'All 5 health dimensions (PH-D01–PH-D05) represented',
    targetPhases: [1, 2, 4],
    empiricalStatus: 'not_validated',
  },
  'PH-A04': {
    id: 'PH-A04',
    criterion: 'All 8 indicator families (PH-F01–PH-F08) accounted for',
    targetPhases: [1, 2],
    empiricalStatus: 'not_validated',
  },
  'PH-A05': {
    id: 'PH-A05',
    criterion: 'Qualified Shadbala and component measurements exposed',
    targetPhases: [1],
    empiricalStatus: 'not_validated',
  },
  'PH-A06': {
    id: 'PH-A06',
    criterion: 'Reference-relative capacity calculated accurately (uncapped canonical)',
    targetPhases: [1],
    empiricalStatus: 'not_validated',
  },
  'PH-A07': {
    id: 'PH-A07',
    criterion: 'Strength lineage prevents duplicate contribution',
    targetPhases: [1, 2],
    empiricalStatus: 'not_validated',
  },
  'PH-A08': {
    id: 'PH-A08',
    criterion: 'Positional dignity retains proper measurement semantics (N04 non-cardinal)',
    targetPhases: [1],
    empiricalStatus: 'not_validated',
  },
  'PH-A09': {
    id: 'PH-A09',
    criterion: 'Whole-sign and Chalit (+ KP Placidus) distinctions preserved',
    targetPhases: [1],
    empiricalStatus: 'not_validated',
  },
  'PH-A10': {
    id: 'PH-A10',
    criterion: 'Degree-specific conditions correctly represented',
    targetPhases: [1],
    empiricalStatus: 'not_validated',
  },
  'PH-A11': {
    id: 'PH-A11',
    criterion: 'Planet-specific operating policies (PH-F07) enforced',
    targetPhases: [2],
    empiricalStatus: 'not_validated',
  },
  'PH-A12': {
    id: 'PH-A12',
    criterion: 'Dependency qualification and transmission preserved',
    targetPhases: [2],
    empiricalStatus: 'not_validated',
  },
  'PH-A13': {
    id: 'PH-A13',
    criterion: 'Dispositor cycles do not cause recursive health calculation',
    targetPhases: [2],
    empiricalStatus: 'not_validated',
  },
  'PH-A14': {
    id: 'PH-A14',
    criterion: 'Divisional condition and contrast remain inspectable',
    targetPhases: [2],
    empiricalStatus: 'not_validated',
  },
  'PH-A15': {
    id: 'PH-A15',
    criterion: 'Existing K05 interactions consumed without duplication',
    targetPhases: [2],
    empiricalStatus: 'not_validated',
  },
  'PH-A16': {
    id: 'PH-A16',
    criterion: 'Original, modified and residual states preserved',
    targetPhases: [2],
    empiricalStatus: 'not_validated',
  },
  'PH-A17': {
    id: 'PH-A17',
    criterion: 'Cancellation, compensation and reinforcement remain distinct',
    targetPhases: [2],
    empiricalStatus: 'not_validated',
  },
  'PH-A18': {
    id: 'PH-A18',
    criterion: 'Supporting (S) and constraining (C) influences remain separate',
    targetPhases: [2],
    empiricalStatus: 'not_validated',
  },
  'PH-A19': {
    id: 'PH-A19',
    criterion: 'Health fingerprints are evidence-backed',
    targetPhases: [3],
    empiricalStatus: 'not_validated',
  },
  'PH-A20': {
    id: 'PH-A20',
    criterion: 'Structural authority cannot alter PHI automatically',
    targetPhases: [3],
    empiricalStatus: 'not_validated',
  },
  'PH-A21': {
    id: 'PH-A21',
    criterion: 'Relevant K07 conflicts and reconciliation records retained',
    targetPhases: [3],
    empiricalStatus: 'not_validated',
  },
  'PH-A22': {
    id: 'PH-A22',
    criterion: 'Nodal measurements do not fabricate classical strength',
    targetPhases: [3],
    empiricalStatus: 'not_validated',
  },
  'PH-A23': {
    id: 'PH-A23',
    criterion: 'No unapproved production composite generated (null)',
    targetPhases: [1, 3, 4],
    empiricalStatus: 'not_validated',
  },
  'PH-A24': {
    id: 'PH-A24',
    criterion: 'Explicit experimental composite evaluation functional',
    targetPhases: [3],
    empiricalStatus: 'not_validated',
  },
  'PH-A25': {
    id: 'PH-A25',
    criterion: 'Missing and provisional measurements correctly handled',
    targetPhases: [1, 3],
    empiricalStatus: 'not_validated',
  },
  'PH-A26': {
    id: 'PH-A26',
    criterion: 'Dependability remains separate from magnitude',
    targetPhases: [3],
    empiricalStatus: 'not_validated',
  },
  'PH-A27': {
    id: 'PH-A27',
    criterion: 'Compatible rankings and partial comparisons supported',
    targetPhases: [3],
    empiricalStatus: 'not_validated',
  },
  'PH-A28': {
    id: 'PH-A28',
    criterion: 'Contribution tracing mathematically appropriate (QX01/QX02)',
    targetPhases: [3],
    empiricalStatus: 'not_validated',
  },
  'PH-A29': {
    id: 'PH-A29',
    criterion: 'Three representation tiers available (focused < normalized < expanded)',
    targetPhases: [4],
    empiricalStatus: 'not_validated',
  },
  'PH-A30': {
    id: 'PH-A30',
    criterion: 'Administrative laboratory integration functional',
    targetPhases: [4],
    empiricalStatus: 'not_validated',
  },
  'PH-A31': {
    id: 'PH-A31',
    criterion: 'Downstream interfaces (Q03–Q08, K08–K10) stable and documented',
    targetPhases: [4, 5],
    empiricalStatus: 'not_validated',
  },
  'PH-A32': {
    id: 'PH-A32',
    criterion: 'Existing upstream behaviour preserved (zero regressions)',
    targetPhases: [1, 2, 3, 4, 5],
    empiricalStatus: 'not_validated',
  },
  'PH-A33': {
    id: 'PH-A33',
    criterion: 'Deterministic execution and Cloudflare runtime compatibility verified',
    targetPhases: [4, 5],
    empiricalStatus: 'not_validated',
  },
  'PH-A34': {
    id: 'PH-A34',
    criterion: 'Real-chart (Chris 4 + 10-chart audit) and 25+ synthetic suites pass',
    targetPhases: [5],
    empiricalStatus: 'not_validated',
  },
  'PH-A35': {
    id: 'PH-A35',
    criterion: 'Complete requirements traceability documented',
    targetPhases: [5],
    empiricalStatus: 'not_validated',
  },
});

// ============================================================================
// 3. Q02 Indicator Catalog Contract
// ============================================================================

export interface Q02IndicatorCatalogEntry {
  indicatorKey: string;
  familyId: Q02IndicatorFamilyId;
  dimensionId: Q02DimensionId;
  q01DimensionId: string;
  label: string;
  description: string;
  property: Q01MeasurementProperty;
  scale: Q01ScaleContract;
  normalizationMethodId: Q01NormalizationMethodId | 'k05_three_valued_qualification';
  requiredFrame: CanonicalEvidenceFrame;
  temporalScope: TemporalScope;
  observationCodes: readonly string[];
  mandatory: boolean;
  optionalRedistributable: boolean;
  domainKind?: 'shadbala' | 'ashtakavarga' | 'operating_condition' | 'dignity' | 'general';
  overlapGroup: string | null;
  includedInQ01ImdDimensions: boolean;
  applicableSubjects: readonly PlanetaryStateSubjectName[];
  excludedSubjects: readonly PlanetaryStateSubjectName[];
  sensitivityTags: readonly string[];
  isDescriptiveOnly: boolean;
  provisionalByConvention: boolean;
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 4. Phase 1 Dimension Data Contracts (PH-D01, PH-D02, PH-D03)
// ============================================================================

export interface Q02UncappedRatioRecord {
  planet: Q02ClassicalPlanet;
  conventionId: 'MIN_STRENGTH_BPHS_6_5_SUN' | 'MIN_STRENGTH_MODERN_5_0_SUN';
  totalVirupas: number | null;
  totalRupas: number | null;
  requiredVirupas: number;
  requiredRupas: number;
  differenceVirupas: number | null;
  differenceRupas: number | null;
  /** Uncapped reference-relative ratio total_rupas / required_rupas (Spec §8). */
  canonicalUncappedRatio: number | null;
  /** Explicitly labeled auxiliary bounded view [0, 3.0] for K02/Q01 backward comparison. */
  auxiliaryClampedView_0_3: number | null;
  auxiliaryViewWasClamped: boolean;
  meetsThreshold: boolean | null;
  measurementState: Q01MeasurementState;
  sourceEvidenceIds: string[];
  empiricalStatus: 'not_validated';
}

export interface Q02CombustionThresholdMarginRecord {
  planet: Q02ClassicalPlanet;
  applicabilityStatus:
    | 'applicable'
    | 'excluded_luminary_source'
    | 'lunar_phase_not_tara_combustion';
  /** Shortest circular arc between planet and Sun (`d` in degrees). */
  solarArcDeg: number | null;
  /** Active Surya Siddhanta threshold (`T` in degrees, motion-aware for Mercury & Venus). */
  applicableThresholdDeg: number | null;
  directThresholdDeg: number | null;
  retrogradeThresholdDeg: number | null;
  usedRetrogradeThreshold: boolean;
  /** Descriptive threshold margin M = T - d (>= 0 inside orb, < 0 outside orb; NOT a linear severity score). */
  marginDeg: number | null;
  isCombust: boolean | null;
  qualificationState: 'true' | 'false' | 'indeterminate' | 'not_applicable';
  lunarPhaseContext: {
    tithiName: string | null;
    paksha: string | null;
    lunarIlluminationState: string | null;
    elongationDeg: number | null;
  } | null;
  descriptiveNote: string;
  sourceEvidenceIds: string[];
  empiricalStatus: 'not_validated';
}

export interface Q02ShadbalaFamilyBreakdownItem {
  familyKey: 'sthana' | 'dig' | 'kala' | 'cheshta' | 'naisargika' | 'drik';
  label: string;
  virupas: number | null;
  rupas: number | null;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceId: string | null;
  overlapRole: 'subcomponent_of_canonical_shadbala';
  includedInAggregateScalar: false;
}

export interface Q02ShadbalaSubcomponentBucketItem {
  bucketKey: string;
  parentFamily: 'sthana' | 'kala' | 'other';
  label: string;
  virupas: number | null;
  sourceEvidenceId: string | null;
  overlapRole: 'subcomponent_of_canonical_shadbala';
  includedInAggregateScalar: false;
}

export interface Q02IntrinsicCapacityDimensionProfile {
  dimensionId: 'PH-D01';
  dimensionKey: 'intrinsic_capacity';
  q01DimensionId: 'ph_d01_intrinsic_capacity';
  planet: Q02ClassicalPlanet;
  dimensionRecord: QuantitativeDimensionRecord;
  indicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudits: Q01GatingAuditRecord[];
  independenceAudit: Q01IndependenceAuditRecord | null;
  shadbala: {
    primaryUncappedRatio: Q02UncappedRatioRecord;
    bphs6_5Evaluation: Q02UncappedRatioRecord;
    modern5_0Evaluation: Q02UncappedRatioRecord | null;
    sunIssue5FlipsPassFail: boolean;
    sixFamilies: Q02ShadbalaFamilyBreakdownItem[];
    subcomponentBuckets: Q02ShadbalaSubcomponentBucketItem[];
    cheshtaProvisionalNote: string | null;
    calculationId: string | null;
    conventionId: string | null;
    methodologicalVerification: string | null;
    selectionSourceRole: string | null;
  };
  ashtakavargaBav: {
    natalSign: string | null;
    natalSignBindus: number | null;
    totalBindus: number | null;
    avgBindusPerSign: number | null;
    indicatorRecord: QuantitativeIndicatorRecord | null;
    prastaraAndShodhanaExcludedIds: string[];
    zeroBindusPreservedAsValid: boolean;
  };
  vimshopaka: {
    selectedScheme: string | null;
    highestScheme?: string | null;
    highestScoreOutOf20?: number | null;
    highestSchemeTiedSchemes?: string[];
    scoreOutOf20: number | null;
    normalizedRatio: number | null;
    strengthTier: string | null;
    indicatorRecord: QuantitativeIndicatorRecord | null;
    excludedAlternativeSchemeIds: string[];
  };
  ishtaKashta: {
    ishtaPhala: number | null;
    kashtaPhala: number | null;
    netDifference: number | null;
    indicatorRecord: QuantitativeIndicatorRecord | null;
    zeroPreservedAsValid: boolean;
    shadbalaOverlapExcludedIds: string[];
    overlapLineageNotes: string[];
  };
  overlapDeduplicationSummary: {
    acceptedPrimaryIds: string[];
    excludedSiblingIds: string[];
    overlapGroups: Q01OverlapGroupResolution[];
    zeroDoubleCountingVerified: boolean;
  };
  nonClassicalExclusionsAudit: Array<{
    entityId: 'Rahu' | 'Ketu' | 'Ascendant';
    gatingState: Q01MeasurementState;
    excludedObservationCodes: string[];
    reason: string;
  }>;
  empiricalStatus: 'not_validated';
}

export interface Q02PositionalIntegrityDimensionProfile {
  dimensionId: 'PH-D02';
  dimensionKey: 'positional_integrity';
  q01DimensionId: 'ph_d02_positional_integrity';
  planet: Q02ClassicalPlanet;
  dimensionRecord: QuantitativeDimensionRecord;
  indicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudits: Q01GatingAuditRecord[];
  d1Dignity: {
    label: string | null;
    ordinalRank: number | null;
    totalLevels: number;
    isCardinalized: false;
    normalizedValue: null;
    indicatorRecord: QuantitativeIndicatorRecord | null;
  };
  coordinateFrames: {
    wholeSignD1: {
      sign: string | null;
      signIndex: number | null;
      house: number | null;
      degreeInSign: number | null;
      longitudeDeg: number | null;
    };
    bhavaChalit: {
      house: number | null;
      rashiHouse: number | null;
      shiftedFromRashi: boolean;
      shiftDirection: 'forward' | 'backward' | 'none' | 'unavailable';
    };
    kpPlacidus: {
      kpHouse: number | null;
      sign: string | null;
      starLord: string | null;
      subLord: string | null;
      subSubLord: string | null;
    };
    framesPreservedStrictlySeparate: true;
    sourceEvidenceIds: string[];
  };
  degreeGeometry: {
    nakshatra: string | null;
    pada: number | null;
    nakshatraLord: string | null;
    exactExaltationDeg: number | null;
    distanceFromExaltationDeg: number | null;
    exaltationProximityIndicator: QuantitativeIndicatorRecord | null;
    exactDebilitationDeg: number | null;
    distanceFromDebilitationDeg: number | null;
    debilitationProximityIndicator: QuantitativeIndicatorRecord | null;
    nearestNakshatraBoundaryDeg: number | null;
    nearNakshatraJunction: boolean;
    isGandanta: boolean;
    signBoundaryRisk: boolean;
    divisionalBoundarySensitivity: boolean;
    boundarySensitivityNote: string | null;
  };
  empiricalStatus: 'not_validated';
}

export interface Q02OperatingConditionDimensionProfile {
  dimensionId: 'PH-D03';
  dimensionKey: 'operating_condition';
  q01DimensionId: 'ph_d03_operating_condition';
  planet: Q02ClassicalPlanet;
  dimensionRecord: QuantitativeDimensionRecord;
  indicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudits: Q01GatingAuditRecord[];
  combustion: Q02CombustionThresholdMarginRecord;
  kinematics: {
    motionState: string | null;
    isRetrograde: boolean | null;
    retrogradeApplicable: boolean;
    isStationaryCandidate: boolean;
    speedDegPerDay: number | null;
    eclipticLatitudeDeg: number | null;
    distanceAu: number | null;
    forbidsUniversalRetrogradeBonus: true;
    forbidsUniversalRetrogradePenalty: true;
    cheshtaBalaOverlapNote: string;
    indicatorRecord: QuantitativeIndicatorRecord | null;
  };
  grahaYuddha: {
    applicableToPlanet: boolean;
    isTaraGraha: boolean;
    inGrahaYuddha: boolean | null;
    role: 'winner' | 'loser' | 'undetermined' | null;
    opponentPlanet: string | null;
    separationDeg: number | null;
    determinationBasis: string | null;
    kalaYuddhaBalaAlreadyInShadbala: boolean;
    kalaYuddhaNonDuplicationNote: string;
    indicatorRecord: QuantitativeIndicatorRecord | null;
  };
  avasthas: {
    available: boolean;
    baladiAvastha: string | null;
    baladiStrengthPercent: number | null;
    jagradadiAvastha: string | null;
    deeptadiAvastha: string | null;
    trustCeiling: PropagatedTrustLevel;
    categoricalOnlyZeroInventedScores: true;
    sourceEvidenceIds: string[];
  };
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 5. Phase 1 Result Contract & Forward Interfaces for Phases 2–4
// ============================================================================

export interface Q02DimensionRecordMap {
  indexId: typeof Q02_PHI_IMD_ID;
  entityId: Q02ClassicalPlanet;
  dimensionRecords: Readonly<Record<string, QuantitativeDimensionRecord>>;
  topLevelAggregationMethodId: 'A08';
  compositeValue: null;
  compositeAuthorized: false;
  nonCompositeReason: string | null;
  empiricalStatus: 'not_validated';
}

export interface Q02IntrinsicDimensionsEvaluationResult {
  engineVersion: typeof Q02_ENGINE_VERSION;
  indexId: typeof Q02_PHI_IMD_ID;
  usagePolicyTier: Q01UsagePolicyTier;
  strictNonProvisional: boolean;
  canonicalCompositePhi: null;
  compositeAuthorized: false;
  byPlanet: Record<
    Q02ClassicalPlanet,
    {
      planet: Q02ClassicalPlanet;
      intrinsicCapacity: Q02IntrinsicCapacityDimensionProfile;
      positionalIntegrity: Q02PositionalIntegrityDimensionProfile;
      operatingCondition: Q02OperatingConditionDimensionProfile;
      dimensionRecordMap: Q02DimensionRecordMap;
      allIndicators: QuantitativeIndicatorRecord[];
    }
  >;
  nonClassicalExclusions: Q02IntrinsicCapacityDimensionProfile['nonClassicalExclusionsAudit'];
  empiricalStatus: 'not_validated';
}

// ============================================================================
// 5B. Phase 2 Contracts: PH-D04, PH-D05, PH-F07, PH-F08
// ============================================================================

export type Q02DependencyRole =
  | 'mandatory'
  | 'enabling'
  | 'reinforcing'
  | 'compensating'
  | 'contextual'
  | 'neutral_or_inapplicable';

export type Q02DependencyTransmissionMechanism =
  | 'first_order_dispositor'
  | 'nakshatra_dispositor'
  | 'parivartana_exchange'
  | 'aspect_drishti'
  | 'conjunction'
  | 'maitri'
  | 'enclosure'
  | 'cyclic_collective_unresolved'
  | 'other';

export interface Q02DependencyTransmissionRecord {
  transmissionId: string;
  sourceEntity: EvidenceEntityRef;
  targetPlanet: Q02ClassicalPlanet;
  relationshipType: string;
  relevantHealthProperty: Q01MeasurementProperty;
  transmissionMechanism: Q02DependencyTransmissionMechanism;
  dependencyRole: Q02DependencyRole;
  qualificationState: 'true' | 'false' | 'indeterminate' | 'unresolved_cyclic';
  sourceCondition: {
    status: string;
    dignityClass: string | null;
    shadbalaStatus: string | null;
    trustCeiling: PropagatedTrustLevel | 'unavailable';
    notes: string[];
  };
  modificationHistoryRef: string | null;
  independence: Q01IndependenceClass;
  residualEffect: string;
  evidenceIds: string[];
  empiricalStatus: 'not_validated';
}

export interface Q02CyclicDependencyGroupSummary {
  sccId: string;
  sccType: 'self_disposited' | 'mutual_exchange' | 'closed_cycle' | string;
  chartFrame: string;
  members: string[];
  isTerminalSink: boolean;
  directCycleEdges: Array<{ fromEntityId: string; toEntityId: string }>;
  upstreamFeedingEntities: string[];
  singleFinalDispositorInvented: false;
  recursivePhiProhibited: true;
  firstOrderOnly: true;
  collectiveCyclicTransmissionStatus: 'unresolved';
  reason: string;
  empiricalStatus: 'not_validated';
}

export type Q02DivisionalConditionClassification =
  | 'reinforced_favourable_dignity'
  | 'reinforced_constrained_dignity'
  | 'd1_strength_with_d9_constraint'
  | 'd1_constraint_with_d9_reinforcement'
  | 'mixed_or_neutral_condition'
  | 'indeterminate_divisional_condition';

export interface Q02PlanetSpecificPolicyEntry {
  rulePolicyId: string;
  applicablePlanet: Q02ClassicalPlanet;
  requiredEvidence: readonly string[];
  affectedDimension: readonly Q02DimensionId[];
  methodology: string;
  qualification: string;
  interactionType: string;
  mathematicalMaturity: string;
  verification: string;
  independenceImplications: string;
  planetGuards: readonly string[];
  forbidsPlanetaryMultipliers: true;
  unifiedFiveDimensionalModel: true;
  empiricalStatus: 'not_validated';
}

export interface Q02PlanetPolicyEvaluationRecord {
  planet: Q02ClassicalPlanet;
  policy: Q02PlanetSpecificPolicyEntry;
  enforcedGuards: string[];
  excludedRulesOrMetrics: string[];
  provisionalCaveats: string[];
  contextualFlags: string[];
  empiricalStatus: 'not_validated';
}

export interface Q02DependencyIntegrityDimensionProfile {
  dimensionId: 'PH-D04';
  dimensionKey: 'dependency_integrity';
  q01DimensionId: 'ph_d04_dependency_integrity';
  planet: Q02ClassicalPlanet;
  dimensionRecord: QuantitativeDimensionRecord;
  indicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudits: Q01GatingAuditRecord[];
  independenceAudit: Q01IndependenceAuditRecord | null;
  inTarjanCycle: boolean;
  recursivePhiProhibited: true;
  directSignDispositor: {
    subject: PlanetaryStateSubjectName | null;
    entityId: string | null;
    hopsToTerminalBasin: number | null;
    terminalKind: string | null;
    sccId: string | null;
    maitriLabel: string | null;
    maitriSignedValue: number | null;
    sourceConditionSummary: string | null;
  };
  nakshatraDispositor: {
    subject: PlanetaryStateSubjectName | null;
    entityId: string | null;
    distinctFromSignDispositor: boolean;
    evidenceIds: string[];
  };
  parivartanaPartners: string[];
  cyclicGroup: Q02CyclicDependencyGroupSummary | null;
  transmissions: Q02DependencyTransmissionRecord[];
  relationalChannels: {
    aspectsReceivedCount: number;
    conjunctionsCount: number;
    enclosureContext: string | null;
    configurationParticipations: string[];
  };
  aggregationSupport: {
    defaultVectorRecord: QuantitativeDimensionRecord;
    a03MandatoryGateRecord: QuantitativeDimensionRecord | null;
    a04SufficientAlternativeRecord: QuantitativeDimensionRecord | null;
    a05ConditionalDependencyRecord: QuantitativeDimensionRecord | null;
  };
  dependencyFormulaGuards: {
    multipliesIntrinsicByDispositor: false;
    appliesUniversalDecay: false;
    treatsChainLengthAsAutoVulnerability: false;
    treatsConcentrationAsAutoBad: false;
    promotesK08Deliverability: false;
  };
  empiricalStatus: 'not_validated';
}

export interface Q02DivisionalConditionDimensionProfile {
  dimensionId: 'PH-D05';
  dimensionKey: 'divisional_condition';
  q01DimensionId: 'ph_d05_divisional_condition';
  planet: Q02ClassicalPlanet;
  dimensionRecord: QuantitativeDimensionRecord;
  indicatorRecords: QuantitativeIndicatorRecord[];
  gatingAudits: Q01GatingAuditRecord[];
  independenceAudit: Q01IndependenceAuditRecord | null;
  classification: Q02DivisionalConditionClassification;
  isVargottama: boolean | null;
  vargottamaIsSignContinuityNotAutoBoost: true;
  d1Summary: {
    sign: string | null;
    house: number | null;
    dignityClass: string | null;
    qualitativeClass: 'favourable' | 'neutral' | 'constrained' | 'unavailable';
    ordinalRank: number | null;
    isDebilitated: boolean;
    isExalted: boolean;
  };
  d9Summary: {
    sign: string | null;
    house: number | null;
    dignityClass: string | null;
    qualitativeClass: 'favourable' | 'neutral' | 'constrained' | 'unavailable';
    ordinalRank: number | null;
    dispositorEntityId: string | null;
    isExalted: boolean;
    isDebilitated: boolean;
    indicatorRecord: QuantitativeIndicatorRecord | null;
  };
  s13CrossVargaSummary: {
    framesEvaluated: string[];
    cellsByFrame: Record<
      string,
      {
        sign: string | null;
        house: number | null;
        dignityClass: string | null;
        qualitativeClassification: string;
        dispositorEntityId: string | null;
      }
    >;
    divisionalContrasts: string[];
    equalVargaVotingForbidden: true;
  };
  d9ExaltationDoesNotAutoCancelD1Debilitation: true;
  universalVargaWeightsApplied: false;
  crossVargaDeduplication: {
    acceptedEvidenceIds: string[];
    excludedSiblingIds: string[];
    overlapGroups: Q01OverlapGroupResolution[];
    zeroDoubleCountingVerified: boolean;
  };
  empiricalStatus: 'not_validated';
}

export interface Q02RegisteredAttenuationModelSpec {
  modelId: string;
  label: string;
  formulaSummary: string;
  requiresExplicitRegisteredM: true;
  validMRange: { min: number; max: number };
  defaultUnapprovedM: null;
  calibrationStatus: 'uncalibrated_synthetic_only';
  applicableToProperties: readonly Q01MeasurementProperty[];
  empiricalStatus: 'not_validated';
}

export interface Q02ResidualAttenuationEvaluation {
  status:
    | 'evaluated'
    | 'rejected_unapproved_or_missing_m'
    | 'rejected_unregistered_model'
    | 'rejected_incompatible_scale'
    | 'rejected_property_mismatch'
    | 'rejected_double_application';
  original: number | null;
  attenuationModelId: string;
  m: number | null;
  residual: number | null;
  categoricalPreserved: boolean;
  reason: string;
  formulaTrace: string;
  empiricalStatus: 'not_validated';
}

export interface Q02ModificationAwareDimensionState {
  planet: Q02ClassicalPlanet;
  dimensionId: Q02DimensionId;
  targetProperties: readonly string[];
  originalState: {
    numericValue: number | null;
    status: string;
    qualitativeClass: string | null;
  };
  appliedModifiers: Q01AppliedModifierTrace[];
  modifiedState: {
    numericValue: number | null;
    status: string;
    qualitativeClass: string | null;
  };
  residualState: {
    numericValue: number | null;
    status: 'retained' | 'mitigated_partial' | 'unmitigated' | 'unresolved' | 'none';
    residualConstraints: string[];
  };
  independentCompensation: string[];
  unresolvedConstraints: string[];
  separationFlags: {
    separationFlag: Q01TransitionAuditRecord['separationFlag'];
    isI05Cancellation: boolean;
    isI06Compensation: boolean;
    hasI03Reinforcement: boolean;
    hasI04Attenuation: boolean;
    hasI08LimitationCap: boolean;
  };
  alreadyAppliedK05OrderKeys: string[];
  doubleApplicationPreventedCount: number;
  sourceTransitionAuditIds: string[];
  neechaBhangaSeparationSummary: {
    evaluated: boolean;
    neechaBhangaQualifies: boolean;
    neechaBhangaRajaYogaQualifies: boolean;
    originalD1DebilitationPreserved: boolean;
    cancelsSpecificallyDebilitationOnly: boolean;
    distinctFromDignityCombustionShadbalaAndRajaYoga: true;
    k05AuditId?: string | null;
    k05NbRuleId?: string | null;
    k05NbRajaYogaRuleId?: string | null;
    satisfiedNbRuleCodes?: string[];
    combinationPolicy?: string | null;
    modificationTargetProperty?: string | null;
    rajaYogaTargetProperty?: string | null;
    residualConstraints: string[];
  } | null;
  residualAttenuationEvaluations: Q02ResidualAttenuationEvaluation[];
  trustCeiling: PropagatedTrustLevel;
  empiricalStatus: 'not_validated';
}

export interface Q02CompetingChannelItem {
  channelId: string;
  polarity: 'supporting' | 'constraining';
  sourceMechanism: string;
  ruleId: string;
  description: string;
  unit: string | null;
  numericValueIfCompatible: number | null;
  trustCeiling: PropagatedTrustLevel;
  sourceEvidenceIds: string[];
}

export interface Q02CompetingInfluenceSummary {
  planet: Q02ClassicalPlanet;
  scope: 'planetary_health_all_channels';
  mode: 'compatible_numeric_triple' | 'qualitative_categorical_only' | 'no_competing_channels';
  compatibleChannelBalance: Q01ChannelBalanceRecord | null;
  supportingChannels: Q02CompetingChannelItem[];
  constrainingChannels: Q02CompetingChannelItem[];
  hasSimultaneousTension: boolean;
  forbidsCountAsStrengthCoercion: true;
  empiricalStatus: 'not_validated';
}

export interface Q02Phase2RelationalAndModificationResult {
  engineVersion: typeof Q02_ENGINE_VERSION;
  indexId: typeof Q02_PHI_IMD_ID;
  usagePolicyTier: Q01UsagePolicyTier;
  strictNonProvisional: boolean;
  canonicalCompositePhi: null;
  compositeAuthorized: false;
  planetPolicies: Record<Q02ClassicalPlanet, Q02PlanetPolicyEvaluationRecord>;
  phD04ByPlanet: Record<Q02ClassicalPlanet, Q02DependencyIntegrityDimensionProfile>;
  phD05ByPlanet: Record<Q02ClassicalPlanet, Q02DivisionalConditionDimensionProfile>;
  cyclicDependencyGroups: Q02CyclicDependencyGroupSummary[];
  modificationStatesByPlanetAndDim: Record<
    Q02ClassicalPlanet,
    Record<Q02DimensionId, Q02ModificationAwareDimensionState>
  >;
  competingInfluencesByPlanet: Record<Q02ClassicalPlanet, Q02CompetingInfluenceSummary>;
  registeredAttenuationModels: readonly Q02RegisteredAttenuationModelSpec[];
  empiricalStatus: 'not_validated';
}

export interface Q02PlanetaryHealthProfile {
  schemaVersion: typeof Q02_ENGINE_VERSION;
  indexId: typeof Q02_PHI_IMD_ID;
  planet: Q02ClassicalPlanet;
  canonicalCompositePhi: null;
  compositeAuthorized: false;
  dimensions: {
    intrinsicCapacity: Q02IntrinsicCapacityDimensionProfile;
    positionalIntegrity: Q02PositionalIntegrityDimensionProfile;
    operatingCondition: Q02OperatingConditionDimensionProfile;
    dependencyIntegrity: Q02DependencyIntegrityDimensionProfile;
    divisionalCondition: Q02DivisionalConditionDimensionProfile;
  };
  empiricalStatus: 'not_validated';
}

export interface Q02NodalConditionProfile {
  schemaVersion: typeof Q02_ENGINE_VERSION;
  indexId: typeof Q02_NCI_IMD_ID;
  node: Q02LunarNode;
  canonicalCompositeNci: null;
  compositeAuthorized: false;
  shadbalaAndBavFabricated: false;
  crossCategoryRankingWithClassicalBlocked: true;
  empiricalStatus: 'not_validated';
}

export interface Q02PipelineResult {
  engineVersion: typeof Q02_ENGINE_VERSION;
  phiIndexId: typeof Q02_PHI_IMD_ID;
  nciIndexId: typeof Q02_NCI_IMD_ID;
  canonicalCompositePhi: null;
  canonicalCompositeNci: null;
  compositeAuthorized: false;
  classicalProfiles: Record<Q02ClassicalPlanet, Q02PlanetaryHealthProfile>;
  nodalProfiles: Record<Q02LunarNode, Q02NodalConditionProfile>;
  sourceChartImmutabilityVerified: boolean;
  empiricalStatus: 'not_validated';
}
