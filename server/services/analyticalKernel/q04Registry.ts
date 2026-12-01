/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q04 Registry & Shared Governance Registers
 *
 * Registers `Q04_PAI_IMD` (`q04_pai_v1`, `targetScope: 'planet'`) in the immutable Q01 IMD / R08
 * registries, declares `Q04_INDICATOR_CATALOG` across `PA-F01`–`PA-F10` (`PA-D01`–`PA-D10`),
 * enforces `PAL01`–`PAL26`, `PA-A01`–`PA-A35`, and `AP-A01`–`AP-A15`, preserves nodal non-lordship (`PAL20`),
 * and maintains the shared DEV06 registers:
 *   - `Q02_CARRY_FORWARD_REGISTER` (`Q02-R01`..`Q02-R06`, §162)
 *   - `CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER` (`#1`..`#8`, §163)
 *   - `MATHEMATICAL_MODEL_APPROVAL_REGISTER` (`PHI`, `NCI`, `AHI`, `PAI`, `YSI`, `DSI`, §164 / YD-A30)
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes.
 */

import {
  registerQ01IndexDefinition,
  validateQ01IndexDefinition,
} from './q01Registry';
import {
  Q01_IMD_SCHEMA_VERSION,
  type IndexDefinition,
  type Q01DimensionDefinition,
  type Q01IndicatorSpec,
} from './q01Types';
import { Q02_NCI_IMD_ID, Q02_PHI_IMD_ID } from './q02Types';
import { Q03_AHI_IMD_ID } from './q03Types';
import {
  Q04_DIMENSION_IDS,
  Q04_DIMENSION_TO_Q01_DIM_ID,
  Q04_DIMENSION_TO_Q01_PROPERTY,
  Q04_DIMENSION_TO_VECTOR_SYMBOL,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  Q04_PAI_IMD_ID,
  type CanonicalStrengthIssueBridgeEntry,
  type MathematicalModelApprovalEntry,
  type Q02CarryForwardId,
  type Q02CarryForwardRequirementEntry,
  type Q04AcceptanceCriterionId,
  type Q04DimensionId,
  type Q04GovernanceRuleSpec,
  type Q04GoverningLawId,
  type Q04IndicatorCatalogEntry,
  type Q04IndicatorFamilyId,
  type Q04PlanetarySubject,
  type Q04SharedAcceptanceCriterionId,
} from './q04Types';
import type { PlanetaryStateSubjectName } from './types';
import {
  Q07_HOUSE_STRENGTH_IMD_ID,
  Q07_HOUSE_VULNERABILITY_IMD_ID,
  type Q07ConsolidatedModelApprovalEntry,
  type Q07IndexFamilyKey,
} from './q07Types';

const CLASSICAL_SEVEN_SUBJECTS: readonly Q04PlanetarySubject[] = Object.freeze([
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
]);

const ASCENDANT_AND_NODES_EXCLUDED: readonly PlanetaryStateSubjectName[] = Object.freeze([
  'Rahu',
  'Ketu',
  'Ascendant',
]);

const ASCENDANT_ONLY_EXCLUDED: readonly PlanetaryStateSubjectName[] = Object.freeze([
  'Ascendant',
]);

// ============================================================================
// 1. Complete Q04 Indicator Catalog (PA-F01 through PA-F10)
// ============================================================================

export const Q04_INDICATOR_CATALOG: readonly Q04IndicatorCatalogEntry[] = Object.freeze([
  // PA-F01: Governance Authority (PA-D01 / authority)
  {
    indicatorKey: 'governed_houses_distinct_count',
    familyId: 'PA-F01',
    dimensionId: 'PA-D01',
    q01DimensionId: Q04_DIMENSION_TO_Q01_DIM_ID['PA-D01'],
    label: 'Distinct Governed Houses Count (Classical Sign-Ownership)',
    description:
      'Descriptive count of distinct D1 houses governed by a classical planet preserving all coexisting roles; strictly non-applicable / non-fabricated for Rahu and Ketu (PAL20) and never awarded equal authority points.',
    property: 'authority',
    scale: {
      scaleType: 'structural_density',
      unit: 'distinct_governed_houses',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: { min: 0, max: 2 },
    },
    normalizationMethodId: 'N06',
    graphProjection: 'd1_house_governance_projection',
    relationshipTypes: ['rules_house', 'sign_lordship'],
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_HOUSE_LORDSHIP', 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_GOVERNANCE_MULTI_ROLE_OVERLAP',
    includedInQ01ImdDimensions: true,
    applicableSubjects: CLASSICAL_SEVEN_SUBJECTS,
    excludedSubjects: ASCENDANT_AND_NODES_EXCLUDED,
    nodalNonLordshipEnforced: true,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // PA-F02: Foundational Authority (PA-D02 / authority)
  {
    indicatorKey: 'foundational_governance_roles_count',
    familyId: 'PA-F02',
    dimensionId: 'PA-D02',
    q01DimensionId: Q04_DIMENSION_TO_Q01_DIM_ID['PA-D02'],
    label: 'Foundational Authority Roles (Lagnesh / Kendra / Trikona / Foundational Dependency)',
    description:
      'Counts distinct foundational governance & dependency responsibilities in primary D1 frame without inflating from Chandra/Surya/D9 frames or multiplying by PHI (PAL01).',
    property: 'authority',
    scale: {
      scaleType: 'structural_density',
      unit: 'distinct_foundational_roles',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: { min: 0, max: 6 },
    },
    normalizationMethodId: 'N06',
    graphProjection: 'd1_foundational_responsibility_projection',
    relationshipTypes: ['lagnesh', 'kendra_lord', 'trikona_lord', 'foundational_dependency'],
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_HOUSE_LORDSHIP', 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_GOVERNANCE_MULTI_ROLE_OVERLAP',
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q04_ELIGIBLE_PLANETARY_SUBJECTS,
    excludedSubjects: ASCENDANT_ONLY_EXCLUDED,
    nodalNonLordshipEnforced: true,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // PA-F03: Positional and Direct Influence (PA-D03 / influence)
  {
    indicatorKey: 'direct_influence_unique_target_count',
    familyId: 'PA-F03',
    dimensionId: 'PA-D03',
    q01DimensionId: Q04_DIMENSION_TO_Q01_DIM_ID['PA-D03'],
    label: 'Direct Influence Unique Connected Target Count (R1)',
    description:
      'Number of distinct targets directly influenced via typed directional edges (occupancy, governance, association, aspect, dependency, modification); separates R1 from indirect reach (PAL08).',
    property: 'influence',
    scale: {
      scaleType: 'structural_density',
      unit: 'direct_unique_targets_r1',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: { min: 0, max: 32 },
    },
    normalizationMethodId: 'N06',
    graphProjection: 'k04_direct_typed_edge_projection',
    relationshipTypes: ['occupancy', 'governance', 'association', 'aspect', 'dependency', 'modification'],
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT', 'SIDEREAL_PLANETARY_ASPECT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_DIRECT_VS_INDIRECT_REACH_OVERLAP',
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q04_ELIGIBLE_PLANETARY_SUBJECTS,
    excludedSubjects: ASCENDANT_ONLY_EXCLUDED,
    nodalNonLordshipEnforced: true,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // PA-F04: Dispositional Authority (PA-D04 / authority)
  {
    indicatorKey: 'dispositional_dependents_distinct_count',
    familyId: 'PA-F04',
    dimensionId: 'PA-D04',
    q01DimensionId: Q04_DIMENSION_TO_Q01_DIM_ID['PA-D04'],
    label: 'Distinct Sign & Stellar Dispositional Dependents Count',
    description:
      'Reverse projection of K04 dispositor dependency edges identifying direct and indirect dependent entities and collective core membership without duplicating collective authority across core members (PAL11).',
    property: 'authority',
    scale: {
      scaleType: 'structural_density',
      unit: 'distinct_dependent_entities',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: { min: 0, max: 16 },
    },
    normalizationMethodId: 'N06',
    graphProjection: 'k04_dispositor_reverse_authority_projection',
    relationshipTypes: ['sign_dispositor', 'nakshatra_dispositor'],
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT', 'VEDIC_NAKSHATRA_PADA'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_COLLECTIVE_CORE_NON_DUP',
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q04_ELIGIBLE_PLANETARY_SUBJECTS,
    excludedSubjects: ASCENDANT_ONLY_EXCLUDED,
    nodalNonLordshipEnforced: true,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // PA-F05: Indirect Influence and Reach (PA-D05 / influence)
  {
    indicatorKey: 'bounded_indirect_reach_ratio',
    familyId: 'PA-F05',
    dimensionId: 'PA-D05',
    q01DimensionId: Q04_DIMENSION_TO_Q01_DIM_ID['PA-D05'],
    label: 'Bounded Indirect Reach Ratio |R_indirect(p) ∩ U| / |U|',
    description:
      'Cycle-safe bounded graph reach ratio within declared universe U excluding self and R1 direct targets; explicitly reports truncation and never implies hop decay or effect magnitude (PAL07, PAL08).',
    property: 'influence',
    scale: {
      scaleType: 'bounded_interval',
      unit: 'reach_ratio_0_to_1',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: { min: 0, max: 1 },
    },
    normalizationMethodId: 'N06',
    graphProjection: 'k04_bounded_multi_hop_d1_projection',
    relationshipTypes: ['dispositor_chain', 'aspect', 'association', 'governance'],
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_DIRECT_VS_INDIRECT_REACH_OVERLAP',
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q04_ELIGIBLE_PLANETARY_SUBJECTS,
    excludedSubjects: ASCENDANT_ONLY_EXCLUDED,
    nodalNonLordshipEnforced: true,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // PA-F06: Configuration Authority (PA-D06 / authority)
  {
    indicatorKey: 'distinct_configuration_mechanisms_count',
    familyId: 'PA-F06',
    dimensionId: 'PA-D06',
    q01DimensionId: Q04_DIMENSION_TO_Q01_DIM_ID['PA-D06'],
    label: 'Distinct Qualified Configuration Mechanisms Count',
    description:
      'Deduplicated count of independent qualified structural mechanisms (never inflating 10 named Yogas sharing 1 mechanism into 10 authorities; excludes unqualified Yogas; preserves Q02-R01 missing-aspect safeguard, PAL14).',
    property: 'authority',
    scale: {
      scaleType: 'structural_density',
      unit: 'distinct_qualified_mechanisms',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: { min: 0, max: 20 },
    },
    normalizationMethodId: 'N06',
    graphProjection: 'k05_k06_configuration_cluster_projection',
    relationshipTypes: ['configuration_participation', 'shared_prerequisite'],
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_YOGA_CONFIGURATION'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_CONFIG_SHARED_MECHANISM',
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q04_ELIGIBLE_PLANETARY_SUBJECTS,
    excludedSubjects: ASCENDANT_ONLY_EXCLUDED,
    nodalNonLordshipEnforced: true,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // PA-F07: Cross-Divisional Authority (PA-D07 / authority)
  {
    indicatorKey: 'cross_divisional_frame_authority_span',
    familyId: 'PA-F07',
    dimensionId: 'PA-D07',
    q01DimensionId: Q04_DIMENSION_TO_Q01_DIM_ID['PA-D07'],
    label: 'Frame-Isolated Cross-Divisional Authority Span',
    description:
      'Tracks D9 and other supported Varga governance/dispositional roles per isolated frame under IG_VARGAS_NON_INFLATION so repeated Varga edges never inflate D1 authority (PAL15).',
    property: 'authority',
    scale: {
      scaleType: 'structural_density',
      unit: 'supported_varga_frames_with_role',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: { min: 0, max: 16 },
    },
    normalizationMethodId: 'N06',
    graphProjection: 'per_varga_isolated_authority_projection',
    relationshipTypes: ['varga_governance', 'varga_dispositor'],
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_VARGA_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_VARGAS_NON_INFLATION',
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q04_ELIGIBLE_PLANETARY_SUBJECTS,
    excludedSubjects: ASCENDANT_ONLY_EXCLUDED,
    nodalNonLordshipEnforced: true,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // PA-F08: Structural Centrality (PA-D08 / influence)
  {
    indicatorKey: 'unique_neighbour_degree_centrality',
    familyId: 'PA-F08',
    dimensionId: 'PA-D08',
    q01DimensionId: Q04_DIMENSION_TO_Q01_DIM_ID['PA-D08'],
    label: 'K04/K06 Unique-Neighbour Degree Centrality (Multigraph-Safe)',
    description:
      'Separates unique-neighbour degree from raw typed-edge multigraph degree; records deferred centrality models cleanly and preserves centrality distinct from criticality (PAL06).',
    property: 'influence',
    scale: {
      scaleType: 'structural_density',
      unit: 'unique_connected_neighbours',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: { min: 0, max: 24 },
    },
    normalizationMethodId: 'N06',
    graphProjection: 'k04_k06_simple_projected_neighbourhood',
    relationshipTypes: ['all_k04_direct_edges'],
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_DIRECT_VS_INDIRECT_REACH_OVERLAP',
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q04_ELIGIBLE_PLANETARY_SUBJECTS,
    excludedSubjects: ASCENDANT_ONLY_EXCLUDED,
    nodalNonLordshipEnforced: true,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // PA-F09: Structural Criticality & Exclusivity (PA-D09 / resilience)
  {
    indicatorKey: 'counterfactual_relative_structural_consequence',
    familyId: 'PA-F09',
    dimensionId: 'PA-D09',
    q01DimensionId: Q04_DIMENSION_TO_Q01_DIM_ID['PA-D09'],
    label: 'Counterfactual Relative Structural Consequence [F(G) - F(G|j masked)] / F(G)',
    description:
      'Evaluates counterfactual masking impact on declared structural property F without mutating source chart or clamping negative deltas; topological criticality never becomes functional indispensability (PAL17, PAL25).',
    property: 'resilience',
    scale: {
      scaleType: 'signed_balance',
      unit: 'relative_structural_delta_unclamped',
      polarity: 'bidirectional_signed',
      orientation: 'signed_polarity_preserved',
      isCardinalized: false,
      bounds: { min: -1, max: 1 },
    },
    normalizationMethodId: 'N02',
    graphProjection: 'k06_isolated_counterfactual_mask_projection',
    relationshipTypes: ['mandatory_dependency', 'graph_dominator', 'alternative_pathway'],
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q04_ELIGIBLE_PLANETARY_SUBJECTS,
    excludedSubjects: ASCENDANT_ONLY_EXCLUDED,
    nodalNonLordshipEnforced: true,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // PA-F10: Contextual Planetary Significance (PA-D10 / authority)
  {
    indicatorKey: 'contextual_evidence_authority_trace',
    familyId: 'PA-F10',
    dimensionId: 'PA-D10',
    q01DimensionId: Q04_DIMENSION_TO_Q01_DIM_ID['PA-D10'],
    label: 'K03 Contextual Planetary Significance Trace (Non-Numeric AC1–AC6)',
    description:
      'Links planet-to-objective contextual significance via K03 CEARs across Parashari/KP/Jaimini/Stellar frameworks without converting AC1–AC6 into numeric weights or mixing temporal activation (PAL05, PAL18, PAL19, PAL24).',
    property: 'authority',
    scale: {
      scaleType: 'ordinal',
      unit: 'k03_authority_class_non_cardinal',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: null,
    },
    normalizationMethodId: 'N04',
    graphProjection: 'k03_contextual_authority_objective_projection',
    relationshipTypes: ['contextual_evidence_authority'],
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q04_ELIGIBLE_PLANETARY_SUBJECTS,
    excludedSubjects: ASCENDANT_ONLY_EXCLUDED,
    nodalNonLordshipEnforced: true,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },
]);

export const Q04_INDICATOR_BY_KEY: Readonly<Record<string, Q04IndicatorCatalogEntry>> =
  Object.freeze(
    Object.fromEntries(Q04_INDICATOR_CATALOG.map((entry) => [entry.indicatorKey, entry]))
  );

export function getQ04IndicatorCatalogEntry(
  indicatorKey: string
): Q04IndicatorCatalogEntry | undefined {
  return Q04_INDICATOR_BY_KEY[indicatorKey];
}

export function listQ04IndicatorsByFamily(
  familyId: Q04IndicatorFamilyId
): Q04IndicatorCatalogEntry[] {
  return Q04_INDICATOR_CATALOG.filter((entry) => entry.familyId === familyId);
}

export function listQ04IndicatorsByDimension(
  dimensionId: Q04DimensionId
): Q04IndicatorCatalogEntry[] {
  return Q04_INDICATOR_CATALOG.filter((entry) => entry.dimensionId === dimensionId);
}

export function isQ04IndicatorApplicableToSubject(
  indicatorKey: string,
  subject: PlanetaryStateSubjectName
): boolean {
  const entry = getQ04IndicatorCatalogEntry(indicatorKey);
  if (!entry) return false;
  if (entry.excludedSubjects.includes(subject)) return false;
  return (entry.applicableSubjects as readonly string[]).includes(subject);
}

// ============================================================================
// 2. Q04 PAI IndexDefinition (IMD) Registration in Q01 Registry
// ============================================================================

const Q04_DIMENSION_LABELS: Readonly<Record<Q04DimensionId, string>> = Object.freeze({
  'PA-D01': 'PA-D01 Governance Authority (G)',
  'PA-D02': 'PA-D02 Foundational Authority (F)',
  'PA-D03': 'PA-D03 Positional & Direct Influence (I)',
  'PA-D04': 'PA-D04 Dispositional Authority (D)',
  'PA-D05': 'PA-D05 Indirect Influence & Reach (R)',
  'PA-D06': 'PA-D06 Configuration Authority (C)',
  'PA-D07': 'PA-D07 Cross-Divisional Authority (V)',
  'PA-D08': 'PA-D08 Structural Centrality (H)',
  'PA-D09': 'PA-D09 Structural Criticality & Exclusivity (K)',
  'PA-D10': 'PA-D10 Contextual Planetary Significance (X)',
});

function toQ01IndicatorSpec(entry: Q04IndicatorCatalogEntry): Q01IndicatorSpec {
  if (entry.normalizationMethodId === 'k05_three_valued_qualification') {
    throw new Error(
      `Q04 indicator "${entry.indicatorKey}" uses k05_three_valued_qualification and cannot enter Q01IndicatorSpec directly.`
    );
  }
  return {
    indicatorKey: entry.indicatorKey,
    label: entry.label,
    property: entry.property,
    scale: entry.scale,
    normalizationMethodId: entry.normalizationMethodId,
    requiredFrame: entry.requiredFrame,
    temporalScope: entry.temporalScope,
    observationCodes: entry.observationCodes,
    mandatory: entry.mandatory,
    optionalRedistributable: entry.optionalRedistributable,
    domainKind: entry.domainKind,
  };
}

function buildQ04Dimensions(): Q01DimensionDefinition[] {
  return Q04_DIMENSION_IDS.map((dimId) => {
    const dimEntries = Q04_INDICATOR_CATALOG.filter(
      (entry) => entry.dimensionId === dimId && entry.includedInQ01ImdDimensions
    );
    return {
      dimensionId: Q04_DIMENSION_TO_Q01_DIM_ID[dimId],
      label: Q04_DIMENSION_LABELS[dimId],
      property: Q04_DIMENSION_TO_Q01_PROPERTY[dimId],
      dimensionType: 'non_aggregatable',
      mandatory: false,
      optionalRedistributable: false,
      aggregationMethodId: 'A08',
      weightingPolicyId: null,
      explicitWeights: null,
      indicatorSpecs: dimEntries.map(toQ01IndicatorSpec),
      interactionBounds: null,
    };
  });
}

export const Q04_PAI_IMD: Readonly<IndexDefinition> = Object.freeze<IndexDefinition>({
  schemaVersion: Q01_IMD_SCHEMA_VERSION,
  indexId: Q04_PAI_IMD_ID,
  name: 'Q04 Planetary Authority Intelligence Vector (PAI)',
  version: '1.0.0',
  description: `Ten-dimensional non-composite Planetary Authority vector P(p) = [${Q04_DIMENSION_IDS.map(
    (d) => Q04_DIMENSION_TO_VECTOR_SYMBOL[d]
  ).join(', ')}] across Sun through Saturn plus Rahu/Ketu under applicable nodal conventions (Ascendant excluded from classical planetary PAI).`,
  targetScope: 'planet',
  isSyntheticFixture: false,
  usagePolicyTier: 'analytical',
  modelClass: 'transparent_deterministic_structural_measurement',
  allowedFrames: ['vedic_lahiri'],
  temporalScope: 'natal_invariant',
  allowCrossFrameContract: null,
  allowProvisionalEvidence: true,
  strictNonProvisional: false,
  dimensions: buildQ04Dimensions(),
  topLevelAggregationMethodId: 'A08',
  topLevelWeightingPolicyId: null,
  topLevelWeights: null,
  compositeAggregationAuthorized: false,
  nonCompositeReason:
    'No production PAI composite weights are approved (PAL23, PA-A30, §119, §164). Canonical composite PAI remains strictly null.',
  empiricalStatus: 'not_validated',
});

// ============================================================================
// 3. Experimental PAI Candidate Schemas (Zero Production Weights Invented)
// ============================================================================

export interface Q04ExperimentalPaiSchemaSpec {
  schemaId: string;
  label: string;
  aggregationMethodId: 'A01' | 'A02' | 'A03' | 'A05' | 'A08';
  requiresExplicitObjectiveAndCompatibleInputs: true;
  canonicalDefaultWeights: null;
  authorizedForProduction: false;
  empiricalStatus: 'not_validated';
  notes: string;
}

export const Q04_EXPERIMENTAL_PAI_SCHEMAS: readonly Q04ExperimentalPaiSchemaSpec[] = Object.freeze([
  {
    schemaId: 'pai_exp_weighted_arithmetic_a01',
    label: 'Experimental Weighted Arithmetic PAI (A01 — requires explicit weights & objective)',
    aggregationMethodId: 'A01',
    requiresExplicitObjectiveAndCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'For comparative lab experiments only; never merges overlapping raw counts blindly.',
  },
  {
    schemaId: 'pai_exp_weighted_geometric_a02',
    label: 'Experimental Weighted Geometric PAI (A02 — requires explicit weights & objective)',
    aggregationMethodId: 'A02',
    requiresExplicitObjectiveAndCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Requires strictly positive compatible indicators.',
  },
  {
    schemaId: 'pai_exp_mandatory_limiting_a03',
    label: 'Experimental Mandatory Limiting Authority PAI (A03)',
    aggregationMethodId: 'A03',
    requiresExplicitObjectiveAndCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Minimum across explicitly mandatory authority dimensions.',
  },
  {
    schemaId: 'pai_exp_conditional_a05',
    label: 'Experimental Conditional Objective-Scoped PAI (A05)',
    aggregationMethodId: 'A05',
    requiresExplicitObjectiveAndCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Applies conditional prerequisites before evaluating experimental authority summaries.',
  },
  {
    schemaId: 'pai_exp_non_aggregatable_vector_a08',
    label: 'Canonical Multidimensional Non-Aggregation Profile (A08)',
    aggregationMethodId: 'A08',
    requiresExplicitObjectiveAndCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Preserves P(p) = [G, F, I, D, R, C, V, H, K, X] intact without scalar collapse.',
  },
]);

// ============================================================================
// 4. Q04 Governing Laws (PAL01–PAL26), Acceptance (PA-A01–35) & Shared (AP-A01–15)
// ============================================================================

export const Q04_GOVERNING_LAWS_REGISTRY: Readonly<Record<Q04GoverningLawId, Q04GovernanceRuleSpec>> =
  Object.freeze({
    PAL01: { id: 'PAL01', title: 'Authority is not planetary health', enforcedInvariant: 'Never derive PAI from PHI or multiply authority by PHI.' },
    PAL02: { id: 'PAL02', title: 'Authority is not favourable influence', enforcedInvariant: 'Benefic/malefic functional orientation kept separate from authority extent.' },
    PAL03: { id: 'PAL03', title: 'Authority is not deliverability', enforcedInvariant: 'Actual deliverability probability remains strictly deferred to K08.' },
    PAL04: { id: 'PAL04', title: 'Governance responsibilities persist independently of condition', enforcedInvariant: 'Constrained Lagnesh or constrained dispositor retains its governance responsibility.' },
    PAL05: { id: 'PAL05', title: 'Contextual evidence authority is not overall planetary authority', enforcedInvariant: 'K03 CEAR evidence authority stays separate from overall PAI.' },
    PAL06: { id: 'PAL06', title: 'Connectivity is not criticality', enforcedInvariant: 'High hub degree does not establish mandatory structural criticality.' },
    PAL07: { id: 'PAL07', title: 'Reachability is not qualified influence transmission', enforcedInvariant: 'Graph reachability shows topology only; never implies hop-decay effect magnitude.' },
    PAL08: { id: 'PAL08', title: 'Direct and indirect influence remain distinct', enforcedInvariant: 'R_1(p) and R_indirect(p) = R_<=k(p) \\ (R_1 ∪ {p}) maintained cleanly.' },
    PAL09: { id: 'PAL09', title: 'Graph direction must remain explicit', enforcedInvariant: 'Planet-to-dispositor dependency vs reverse authority reach kept explicit.' },
    PAL10: { id: 'PAL10', title: 'Repeated paths do not establish repeated independent influence', enforcedInvariant: 'Unique connected entities and distinct mechanism families deduplicated from raw typed edge counts.' },
    PAL11: { id: 'PAL11', title: 'Collective authority must not be duplicated across members', enforcedInvariant: 'Tarjan SCC core authority never duplicated and summed across core members.' },
    PAL12: { id: 'PAL12', title: 'Cycle membership does not establish vulnerability', enforcedInvariant: 'SCC membership denotes collective topology only (Q02-R02).' },
    PAL13: { id: 'PAL13', title: 'Concentration does not establish weakness', enforcedInvariant: 'ACI = Sum p_i^2 measures allocation concentration, never health or vulnerability.' },
    PAL14: { id: 'PAL14', title: 'Configuration count is not independent mechanism count', enforcedInvariant: 'Shared configuration mechanisms deduplicated from named Yoga counts.' },
    PAL15: { id: 'PAL15', title: 'Divisional repetitions must not inflate D1 authority', enforcedInvariant: 'D9/Varga frames isolated under IG_VARGAS_NON_INFLATION.' },
    PAL16: { id: 'PAL16', title: 'Alternative pathways require qualification', enforcedInvariant: 'Replaceability requires qualified structural sufficiency, not mere alternate paths.' },
    PAL17: { id: 'PAL17', title: 'Topological criticality is not functional indispensability', enforcedInvariant: 'Dominator/reach drops never claim real-life functional bottleneck.' },
    PAL18: { id: 'PAL18', title: 'Contextual significance requires a declared objective', enforcedInvariant: 'PA-D10 evaluations trace explicitly to objective and proposition.' },
    PAL19: { id: 'PAL19', title: 'Authority classes are not arbitrary numerical weights', enforcedInvariant: 'K03 AC1..AC6 never converted into numbers or averaged.' },
    PAL20: { id: 'PAL20', title: 'Nodes must not receive fabricated governance', enforcedInvariant: 'Rahu/Ketu never assigned fabricated classical sign ownership or house lordship.' },
    PAL21: { id: 'PAL21', title: 'Dependability remains separate from magnitude', enforcedInvariant: 'Lineage dependability never multiplies authority metrics.' },
    PAL22: { id: 'PAL22', title: 'Compatible comparisons require compatible universes', enforcedInvariant: 'Rankings & Pareto partial orders enforce matched scenario/universe compatibility.' },
    PAL23: { id: 'PAL23', title: 'No unapproved PAI weights become production defaults', enforcedInvariant: 'canonicalCompositePai === null; compositeAggregationAuthorized: false.' },
    PAL24: { id: 'PAL24', title: 'Natal PAI is independent of current activation', enforcedInvariant: 'Temporal activation references stay outside canonical natal PAI.' },
    PAL25: { id: 'PAL25', title: 'Structural experiments must not mutate the chart', enforcedInvariant: 'Counterfactual masking uses isolated projections leaving K01–K07 immutable.' },
    PAL26: { id: 'PAL26', title: 'Mathematical authority measurements are not predictive probabilities', enforcedInvariant: 'empiricalStatus: "not_validated" everywhere.' },
  });

export const Q04_ACCEPTANCE_CRITERIA_REGISTRY: Readonly<
  Record<Q04AcceptanceCriterionId, Q04GovernanceRuleSpec>
> = Object.freeze({
  'PA-A01': { id: 'PA-A01', title: 'Authority profiles generated for all eligible planetary subjects', enforcedInvariant: 'Sun..Saturn + Rahu + Ketu profiled; Ascendant excluded from classical PAI.' },
  'PA-A02': { id: 'PA-A02', title: 'All ten PAI dimensions represented', enforcedInvariant: 'PA-D01..PA-D10 represented in P(p) = [G,F,I,D,R,C,V,H,K,X].' },
  'PA-A03': { id: 'PA-A03', title: 'Governance responsibilities correctly preserved', enforcedInvariant: 'House, sign, frame, convention & alternatives retained.' },
  'PA-A04': { id: 'PA-A04', title: 'Multiple coexisting planetary roles retained', enforcedInvariant: 'All simultaneous Kendra/Trikona/Dusthana/Upachaya/Lagnesh/Maraka/Yogakaraka roles kept.' },
  'PA-A05': { id: 'PA-A05', title: 'Foundational authority correctly represented', enforcedInvariant: 'PA-D02 tracks Lagnesh, H1, Kendra/Trikona & reference roles cleanly.' },
  'PA-A06': { id: 'PA-A06', title: 'Direct influence relationships remain typed and directional', enforcedInvariant: 'Occupancy, governance, association, aspect, dependency, modification kept distinct.' },
  'PA-A07': { id: 'PA-A07', title: 'Dispositional authority correctly projected', enforcedInvariant: 'Sign & stellar dependency graphs kept separate with explicit reverse projection.' },
  'PA-A08': { id: 'PA-A08', title: 'Collective core responsibilities preserved without duplication', enforcedInvariant: 'Tarjan SCC core responsibilities not summed across members.' },
  'PA-A09': { id: 'PA-A09', title: 'Complete navigable influence footprint available', enforcedInvariant: 'All footprint relationship families addressable per target.' },
  'PA-A10': { id: 'PA-A10', title: 'Direct and indirect reach correctly distinguished', enforcedInvariant: 'R1 vs R_indirect strictly isolated.' },
  'PA-A11': { id: 'PA-A11', title: 'Traversal bounded and cycle-safe', enforcedInvariant: 'Visited tracking & explicit truncation reporting enforced.' },
  'PA-A12': { id: 'PA-A12', title: 'Semantic counts prevent duplicate edge inflation', enforcedInvariant: 'Typed edges vs unique neighbours vs distinct mechanisms separated.' },
  'PA-A13': { id: 'PA-A13', title: 'Configuration responsibilities correctly qualified', enforcedInvariant: 'Unqualified Yogas excluded; Q02-R01 aspect safeguard preserved.' },
  'PA-A14': { id: 'PA-A14', title: 'Shared configuration mechanisms deduplicated', enforcedInvariant: 'Multiple named Yogas sharing one mechanism deduplicated.' },
  'PA-A15': { id: 'PA-A15', title: 'Cross-divisional authority remains frame-specific', enforcedInvariant: 'D9 & Varga authority isolated from D1 inflation.' },
  'PA-A16': { id: 'PA-A16', title: 'Centrality remains distinct from criticality', enforcedInvariant: 'PA-D08 effective hub metrics isolated from PA-D09 criticality.' },
  'PA-A17': { id: 'PA-A17', title: 'Structural criticality experiments functional', enforcedInvariant: 'Isolated masking Δ_j = F(G) - F(G|j masked) and unclamped relative consequence.' },
  'PA-A18': { id: 'PA-A18', title: 'Mandatory and alternative pathways distinguished', enforcedInvariant: 'Exclusive vs shared vs qualified alternative vs partial replacement preserved.' },
  'PA-A19': { id: 'PA-A19', title: 'Topological findings do not become functional bottlenecks automatically', enforcedInvariant: 'DCI/PHI/cycle alone blocked from functional bottleneck claim.' },
  'PA-A20': { id: 'PA-A20', title: 'Contextual planetary significance traceable', enforcedInvariant: 'Objective, proposition, method (Parashari/KP/Jaimini/Stellar) & evidence traced.' },
  'PA-A21': { id: 'PA-A21', title: 'K03 evidence authority remains distinct from PAI', enforcedInvariant: 'AC1..AC6 never averaged or numerically weighted.' },
  'PA-A22': { id: 'PA-A22', title: 'Authority concentration uses valid declared responsibility distributions', enforcedInvariant: 'ACI = Sum p_i^2 & 1/ACI require declared universe & shares summing to 1.' },
  'PA-A23': { id: 'PA-A23', title: 'Undefined allocation does not manufacture a distribution', enforcedInvariant: 'Returns null ACI / unresolved_allocation when allocation is undefined/empty.' },
  'PA-A24': { id: 'PA-A24', title: 'Health and orientation overlays do not alter structural authority automatically', enforcedInvariant: 'Overlays kept read-only outside canonical PAI magnitude.' },
  'PA-A25': { id: 'PA-A25', title: 'Nodal authority respects applicable conventions', enforcedInvariant: 'Rahu/Ketu non-lordship enforced while allowing relational/dispositional/contextual comparison.' },
  'PA-A26': { id: 'PA-A26', title: 'Compatible rankings and partial comparisons available', enforcedInvariant: '10 separate compatible rankings + Pareto partial order preserving ties & missing.' },
  'PA-A27': { id: 'PA-A27', title: 'Authority fingerprints correctly qualified', enforcedInvariant: '13+1 evidence-backed propositions without undocumented graph cutoffs.' },
  'PA-A28': { id: 'PA-A28', title: 'Dependability and sensitivity correctly represented', enforcedInvariant: '7-axis dependability & sensitivity scenarios without equating sensitivity with statistical confidence.' },
  'PA-A29': { id: 'PA-A29', title: 'Experimental PAI models functional', enforcedInvariant: 'Isolated experimental model lab preserving null canonical PAI.' },
  'PA-A30': { id: 'PA-A30', title: 'No unapproved canonical PAI generated', enforcedInvariant: 'canonicalCompositePai === null everywhere.' },
  'PA-A31': { id: 'PA-A31', title: 'Backend projections and three-tier representations available', enforcedInvariant: '17 projections + focused < normalized < expanded tiers.' },
  'PA-A32': { id: 'PA-A32', title: 'Administrative laboratory integration functional', enforcedInvariant: 'V2ChartEngineLaboratory + diagnostic routes wired (Phase 4).' },
  'PA-A33': { id: 'PA-A33', title: 'Downstream interfaces stable and documented', enforcedInvariant: 'Q05..Q08 / K08..K10 interfaces operate with null PAI.' },
  'PA-A34': { id: 'PA-A34', title: 'Real-chart and synthetic verification passed', enforcedInvariant: 'Chris 4 + PA-S01..PA-S30 verified.' },
  'PA-A35': { id: 'PA-A35', title: 'Requirements traceability complete', enforcedInvariant: 'Complete RTM covering §§1–172, PAL01–26, PA-A01–35.' },
});

export const Q04_SHARED_ACCEPTANCE_REGISTRY: Readonly<
  Record<Q04SharedAcceptanceCriterionId, Q04GovernanceRuleSpec>
> = Object.freeze({
  'AP-A01': { id: 'AP-A01', title: 'Q01 mathematical contracts remain unchanged', enforcedInvariant: 'q01Types.ts, q01Registry.ts, and Q01 evaluators stay untouched.' },
  'AP-A02': { id: 'AP-A02', title: 'Q02 final corrective safeguards remain intact', enforcedInvariant: 'Q02 acceptance invariants preserved alongside Q02-R02 resolution.' },
  'AP-A03': { id: 'AP-A03', title: 'No circular index dependencies', enforcedInvariant: 'Q03 and Q04 never require the other’s composite index.' },
  'AP-A04': { id: 'AP-A04', title: 'No upstream evidence mutation', enforcedInvariant: 'K01–K07 and source compiled chart remain immutable.' },
  'AP-A05': { id: 'AP-A05', title: 'Deterministic execution verified', enforcedInvariant: 'Repeat runs produce byte-identical normalized & expanded outputs.' },
  'AP-A06': { id: 'AP-A06', title: 'No duplicated analytical infrastructure', enforcedInvariant: 'Reuses K01–K07, Q01, Q02 directly.' },
  'AP-A07': { id: 'AP-A07', title: 'No undocumented production scoring parameters', enforcedInvariant: 'Zero unapproved PHI/NCI/AHI/PAI weights.' },
  'AP-A08': { id: 'AP-A08', title: 'No paid API or LLM dependency introduced', enforcedInvariant: '100% pure local TypeScript execution.' },
  'AP-A09': { id: 'AP-A09', title: 'TypeScript verification passed', enforcedInvariant: 'npm run lint (tsc --noEmit) clean.' },
  'AP-A10': { id: 'AP-A10', title: 'Production build passed', enforcedInvariant: 'npm run build clean.' },
  'AP-A11': { id: 'AP-A11', title: 'Cloudflare Worker dry-run passed', enforcedInvariant: 'npx wrangler deploy --dry-run succeeds.' },
  'AP-A12': { id: 'AP-A12', title: 'Existing K01–K07 and Q01–Q02 regression suites passed', enforcedInvariant: 'All existing verification CLIs pass cleanly.' },
  'AP-A13': { id: 'AP-A13', title: 'Public asset hygiene verified by actual content and permitted file types', enforcedInvariant: 'No private fixtures, prompts, or specs in public/ or dist/.' },
  'AP-A14': { id: 'AP-A14', title: 'Carry-forward requirements register updated', enforcedInvariant: 'Q02-R01..Q02-R06 status explicitly maintained.' },
  'AP-A15': { id: 'AP-A15', title: 'Explicit exclusions preserved', enforcedInvariant: 'Q05–Q08, K08–K10, population calibration, UI dashboards excluded.' },
});

// ============================================================================
// 5. Shared Carry-Forward, Canonical Strength Issue Bridge & Model Approval Registers (§§162–164)
// ============================================================================

export const Q02_CARRY_FORWARD_REGISTER: Readonly<
  Record<Q02CarryForwardId, Q02CarryForwardRequirementEntry>
> = Object.freeze({
  'Q02-R01': {
    requirementId: 'Q02-R01',
    title: 'Configuration aspect evidence availability',
    specSectionRef: '§§90, 162',
    status: 'resolved_in_q05_q06',
    primaryOwner: 'DEV06 / Q05 Yoga Strength Intelligence (resolved via K04 parashari_graha_drishti -> K05 NB3 integration)',
    summary:
      'Resolved Q02-R01: K05 NB3_DISPOSITOR_ASPECT_OR_PARIVARTANA now consumes K04 qualified vedic_lahiri / vedic_parashari parashari_graha_drishti edges (preserving full originalEvidenceIds lineage) alongside K01 SIDEREAL_PLANETARY_ASPECT, while preserving "indeterminate" when both K01 and K04 aspect sources are missing, preserving NB1–NB4 alternative semantics without duplicate cancellation, and keeping Neecha Bhanga distinct from Neecha Bhanga Raja Yoga.',
    affectedFiles: [
      'server/services/analyticalKernel/k05MechanismsEngine.ts',
      'server/services/analyticalKernel/q04Types.ts',
      'server/services/analyticalKernel/q04Registry.ts',
      'server/services/analyticalKernel/q04DirectAndFootprint.ts',
      'server/services/analyticalKernel/q05q06ConfigurationCore.ts',
    ],
    verificationEvidence: 'scripts/verifyQ03Q04Phase1.ts + scripts/verifyQ04Phase3.ts + scripts/verifyV2Engine.ts',
  },
  'Q02-R02': {
    requirementId: 'Q02-R02',
    title: 'Dependency vulnerability qualification (cycle membership != vulnerability)',
    specSectionRef: '§§40–41, 162',
    status: 'resolved_in_q03_q04_phase1',
    primaryOwner: 'DEV06 / Q03–Q04',
    summary:
      'Fixed unconditional Tarjan cycle vulnerability trigger in q02FingerprintsAndOverlays.ts. Closed cycle membership and concentration establish topology only; dependency_vulnerability requires qualified constraint evidence without a viable compensating/reinforcing alternative.',
    affectedFiles: [
      'server/services/analyticalKernel/q02FingerprintsAndOverlays.ts',
      'scripts/verifyQ02Acceptance.ts',
      'scripts/verifyQ03Q04Phase1.ts',
    ],
    verificationEvidence: '5 §41 regression scenarios (healthy core, constrained core, unknown core, concentrated non-vulnerable, qualified shared dependency vulnerability)',
  },
  'Q02-R03': {
    requirementId: 'Q02-R03',
    title: 'Mixed-condition fingerprints when intrinsic capacity is unknown',
    specSectionRef: '§§6, 162',
    status: 'resolved_in_q07',
    primaryOwner: 'DEV06 / Q07 Mixed-Condition Resolution (resolved via evaluateQ07MixedConditionProfiles)',
    summary:
      'Resolved Q02-R03: Q07 classifies planetary mixed-condition categories (a)-(h) without arbitrary numeric cutoffs, preserves genuine simultaneous conflict/reinforcement channels, and blocks unsupported intrinsic capacity claims when canonical Shadbala is missing.',
    affectedFiles: [
      'server/services/analyticalKernel/q02FingerprintsAndOverlays.ts',
      'server/services/analyticalKernel/q07ComparativeAndComposite.ts',
      'server/services/analyticalKernel/q07q08Pipeline.ts',
    ],
    verificationEvidence: 'scripts/verifyQ07Q08Acceptance.ts (QC-A04) + AP-A02',
  },
  'Q02-R04': {
    requirementId: 'Q02-R04',
    title: 'Proprietary composite approval (PHI, NCI, AHI, PAI, YSI, DSI, House)',
    specSectionRef: '§§12–16, 56, 58, 119, 121, 162, 164',
    status: 'evaluated_in_q07_q08_composite_null_pending_dev22',
    primaryOwner: 'DEV06 Q07–Q08 Evaluated -> Retained for DEV22 Empirical Validation & Owner Sign-Off',
    summary:
      'Q07 evaluated candidate composite models (A01, A02, A03, A05, A08) with Q01 contribution tracing, sensitivity, ablation, and mandatory fail-closed gating, producing CompositeModelRecommendationDossier. All canonical composite scalars remain strictly null until DEV22 empirical cohort calibration and explicit owner sign-off (Q02-R06).',
    affectedFiles: [
      'server/services/analyticalKernel/q04Registry.ts',
      'server/services/analyticalKernel/q07ComparativeAndComposite.ts',
      'server/services/analyticalKernel/q07q08Pipeline.ts',
    ],
    verificationEvidence: 'MATHEMATICAL_MODEL_APPROVAL_REGISTER + Q07_HOUSE_MODEL_APPROVAL_REGISTER + scripts/verifyQ07Q08Acceptance.ts',
  },
  'Q02-R05': {
    requirementId: 'Q02-R05',
    title: 'Evidence-specific dependability isolation',
    specSectionRef: '§§18–19, 134, 162',
    status: 'resolved_in_q08',
    primaryOwner: 'DEV06 / Q08 Dependability & Robust Natal Core (resolved via evaluateEvidenceLineageDependability)',
    summary:
      'Resolved Q02-R05: Q08 evaluates 7 dependability dimensions without collapsing into scalar confidence % and traces exact K01/K04/Q01 sourceEvidenceIds propagation paths so provisional Sun/Moon Cheshta (Issue #3), Sun 5.0R/6.5R (Issue #5), Bhavabala (Issue #6), and provisional Vargas downgrade only genuinely dependent findings while keeping independent D1 longitudes intact.',
    affectedFiles: [
      'server/services/analyticalKernel/q03Types.ts',
      'server/services/analyticalKernel/q04Types.ts',
      'server/services/analyticalKernel/q08DependabilityAndScenarios.ts',
      'server/services/analyticalKernel/q07q08Pipeline.ts',
    ],
    verificationEvidence: 'scripts/verifyQ07Q08Acceptance.ts (QC-A14, QC-A15) + Phase 2 checks',
  },
  'Q02-R06': {
    requirementId: 'Q02-R06',
    title: 'External computational verification & empirical research obligations',
    specSectionRef: '§162',
    status: 'retained_for_external_empirical_dev22',
    primaryOwner: 'External JHora/PyJHora Audit & DEV22 Empirical Research',
    summary:
      'External JHora/PyJHora fixture verification and population-level empirical predictive validation remain open; empiricalStatus stays strictly "not_validated".',
    affectedFiles: ['docs/SHADBALA_BHAVABALA_ISSUE_REGISTER.md'],
    verificationEvidence: 'R08 usage policy gating blocks consumer/empirically_supported tiers',
  },
});

export const CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER: readonly CanonicalStrengthIssueBridgeEntry[] =
  Object.freeze([
    {
      issueNumber: 1,
      title: 'AstroWay Bhava Midpoint (madhyaLon) & Kendradi Bala Discrepancy',
      dispositionInCanonicalStrength: 'RESOLVED_WITH_DOCUMENTED_VARIANTS',
      q03ImpactDimensions: ['AH-D03', 'AH-D05'],
      q04ImpactDimensions: ['PA-D01', 'PA-D02'],
      r08ConsumerGatingEnforced: true,
      neverPromoteProvisionalToDecisive: true,
      handlingSummary:
        'Preserves Whole-Sign, Sripati Bhava (canonical H1 Madhya = Sidereal Ascendant), Placidus Cusp, and AstroWay Placidus Midpoint separately in AH-D03 without averaging.',
    },
    {
      issueNumber: 2,
      title: 'PyJHora Suspected Dig Bala Angular Wrapping Defect',
      dispositionInCanonicalStrength: 'PARTIALLY_RESOLVED',
      q03ImpactDimensions: ['AH-D02'],
      q04ImpactDimensions: [],
      r08ConsumerGatingEnforced: true,
      neverPromoteProvisionalToDecisive: true,
      handlingSummary:
        'Circular Dig Bala math enforced internally; external PyJHora boundary remains open until PyJHora fixture exists.',
    },
    {
      issueNumber: 3,
      title: 'Luminary Cheshta Bala Conventions (Sun & Moon)',
      dispositionInCanonicalStrength: 'RESOLVED_WITH_DOCUMENTED_VARIANTS',
      q03ImpactDimensions: ['AH-D02'],
      q04ImpactDimensions: [],
      r08ConsumerGatingEnforced: true,
      neverPromoteProvisionalToDecisive: true,
      handlingSummary:
        'Consumed via Q02 Lagnesh capacity reference keeping Sun/Moon Cheshta provisionality isolated to affected indicators.',
    },
    {
      issueNumber: 4,
      title: 'Kala Bala Conventions & Subcomponent Rollup',
      dispositionInCanonicalStrength: 'PARTIALLY_RESOLVED',
      q03ImpactDimensions: ['AH-D02'],
      q04ImpactDimensions: [],
      r08ConsumerGatingEnforced: true,
      neverPromoteProvisionalToDecisive: true,
      handlingSummary:
        'Retains provisional Kala / Yuddha caveats inside Lagnesh Shadbala lineage without invalidating unrelated governance or positional records.',
    },
    {
      issueNumber: 5,
      title: 'Sun Minimum Strength Requirement (5.0 vs 6.5 Rupas)',
      dispositionInCanonicalStrength: 'RESOLVED_WITH_DOCUMENTED_VARIANTS',
      q03ImpactDimensions: ['AH-D02'],
      q04ImpactDimensions: [],
      r08ConsumerGatingEnforced: true,
      neverPromoteProvisionalToDecisive: true,
      handlingSummary:
        'Uses canonical BPHS 6.5R while exposing 5.0R threshold-reversal sensitivity when Sun is Lagnesh.',
    },
    {
      issueNumber: 6,
      title: 'Bhavabala Compound Dependencies (Shadbala + Bhava Madhya Basis)',
      dispositionInCanonicalStrength: 'RESOLVED_WITH_DOCUMENTED_VARIANTS',
      q03ImpactDimensions: ['AH-D03', 'AH-D05'],
      q04ImpactDimensions: ['PA-D02'],
      r08ConsumerGatingEnforced: true,
      neverPromoteProvisionalToDecisive: true,
      handlingSummary:
        'Marks Bhavabala provisional, preserves Bhavadhipati/Dig/Drishti components & missing checks, and blocks double-counting Lagnesh capacity via IG_BHAVABALA_LAGNESH_OVERLAP.',
    },
    {
      issueNumber: 7,
      title: 'True Node vs Mean Node Calculation Discrepancy (Rahu / Ketu)',
      dispositionInCanonicalStrength: 'DEFERRED_WITH_JUSTIFICATION',
      q03ImpactDimensions: ['AH-D01', 'AH-D05'],
      q04ImpactDimensions: ['PA-D03', 'PA-D04', 'PA-D05', 'PA-D07', 'PA-D10'],
      r08ConsumerGatingEnforced: true,
      neverPromoteProvisionalToDecisive: true,
      handlingSummary:
        'Preserves nodeConvention provenance (mean vs true) and enforces PAL20 non-lordship for Rahu/Ketu.',
    },
    {
      issueNumber: 8,
      title: 'Vimshottari Year-Length Conventions & Timestamp Precision',
      dispositionInCanonicalStrength: 'DEFERRED_WITH_JUSTIFICATION',
      q03ImpactDimensions: [],
      q04ImpactDimensions: [],
      r08ConsumerGatingEnforced: true,
      neverPromoteProvisionalToDecisive: true,
      handlingSummary:
        'Temporal K09 scope only; natal Q03 AHI and Q04 PAI remain strictly invariant to temporal year-length conventions (AHL22, PAL24).',
    },
  ]);

export const MATHEMATICAL_MODEL_APPROVAL_REGISTER: Readonly<
  Record<'PHI' | 'NCI' | 'AHI' | 'PAI' | 'YSI' | 'DSI', MathematicalModelApprovalEntry>
> = Object.freeze({
  PHI: {
    modelKey: 'PHI',
    indexId: Q02_PHI_IMD_ID,
    intendedProperty: 'Five-dimensional Planetary Health Vector H(p) = [C, P, O, D, V] for Sun..Saturn',
    currentMaturity: 'L1_vector_foundation',
    availableMeasurements: ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'],
    candidateAggregationModels: ['A01', 'A02', 'A03', 'A05', 'A08'],
    unapprovedParameters: ['canonicalCompositePhiWeights', 'ordinalDignityCardinalization', 'combustionAttenuationM'],
    verificationRequirements: [
      'Q07_cross_index_coherence_verified',
      'Q08_robust_core_calibration_verified',
      'Q02-R06_external_jhora_pyjhora_audit_pending',
      'DEV22_external_empirical_validation_blocking_predictive_claims_only',
    ],
    releaseEligibility: 'analytical',
    approvalStatus: 'unapproved_composite_null',
    canonicalCompositeAuthorized: false,
    descriptiveApprovalStatus: 'pending_explicit_descriptive_owner_signoff',
    descriptiveReleaseRequirements: [
      'explicit_mathematical_and_methodological_approval',
      'computational_verification',
      'mandatory_consumer_disclosure',
    ],
    empiricalValidationGate: 'DEV22_blocking_predictive_and_empirically_supported_claims',
    ownerBeforeDev08: 'Q07_Q08_model_evaluation_and_approval',
    empiricalStatus: 'not_validated',
  },
  NCI: {
    modelKey: 'NCI',
    indexId: Q02_NCI_IMD_ID,
    intendedProperty: 'Seven-dimensional Nodal Condition Profile for Rahu and Ketu',
    currentMaturity: 'L1_vector_foundation',
    availableMeasurements: ['NCI-D01', 'NCI-D02', 'NCI-D03', 'NCI-D04', 'NCI-D05', 'NCI-D06', 'NCI-D07'],
    candidateAggregationModels: ['A08'],
    unapprovedParameters: ['canonicalCompositeNciWeights', 'nodalExaltationDebilitationUniversalRule'],
    verificationRequirements: [
      'Q07_nodal_sensitivity_verified',
      'Q08_calibration_verified',
      'Q02-R06_external_jhora_pyjhora_audit_pending',
      'DEV22_external_empirical_validation_blocking_predictive_claims_only',
    ],
    releaseEligibility: 'analytical',
    approvalStatus: 'unapproved_composite_null',
    canonicalCompositeAuthorized: false,
    descriptiveApprovalStatus: 'vector_only_no_scalar_composite',
    descriptiveReleaseRequirements: [
      'multidimensional_a08_vector_preservation_only',
      'mandatory_consumer_disclosure',
    ],
    empiricalValidationGate: 'DEV22_blocking_predictive_and_empirically_supported_claims',
    ownerBeforeDev08: 'Q07_Q08_model_evaluation_and_approval',
    empiricalStatus: 'not_validated',
  },
  AHI: {
    modelKey: 'AHI',
    indexId: Q03_AHI_IMD_ID,
    intendedProperty: 'Eight-dimensional Ascendant Health & Foundational Structural Profile A = [P, L, H, R, N, D, V, S]',
    currentMaturity: 'L1_vector_foundation',
    availableMeasurements: ['AH-D01', 'AH-D02', 'AH-D03', 'AH-D04', 'AH-D05', 'AH-D06', 'AH-D07', 'AH-D08'],
    candidateAggregationModels: ['A01', 'A02', 'A03', 'A05', 'A08'],
    unapprovedParameters: ['canonicalCompositeAhiWeights', 'lagneshVsBhavabalaAllocation', 'divisionalAhiWeights'],
    verificationRequirements: [
      'Q03_unit_and_synthetic_suite_verified',
      'Q07_Q08_model_evaluation_verified',
      'Q02-R06_external_jhora_pyjhora_audit_pending',
      'DEV22_external_empirical_validation_blocking_predictive_claims_only',
    ],
    releaseEligibility: 'analytical',
    approvalStatus: 'unapproved_composite_null',
    canonicalCompositeAuthorized: false,
    descriptiveApprovalStatus: 'pending_explicit_descriptive_owner_signoff',
    descriptiveReleaseRequirements: [
      'explicit_mathematical_and_methodological_approval',
      'computational_verification',
      'mandatory_consumer_disclosure',
    ],
    empiricalValidationGate: 'DEV22_blocking_predictive_and_empirically_supported_claims',
    ownerBeforeDev08: 'Q07_Q08_model_evaluation_and_approval',
    empiricalStatus: 'not_validated',
  },
  PAI: {
    modelKey: 'PAI',
    indexId: Q04_PAI_IMD_ID,
    intendedProperty: 'Ten-dimensional Planetary Authority Vector P(p) = [G, F, I, D, R, C, V, H, K, X]',
    currentMaturity: 'L1_vector_foundation',
    availableMeasurements: ['PA-D01', 'PA-D02', 'PA-D03', 'PA-D04', 'PA-D05', 'PA-D06', 'PA-D07', 'PA-D08', 'PA-D09', 'PA-D10'],
    candidateAggregationModels: ['A01', 'A02', 'A03', 'A05', 'A08'],
    unapprovedParameters: ['canonicalCompositePaiWeights', 'crossDimensionAuthorityWeights', 'objectiveSpecificAuthorityWeights'],
    verificationRequirements: [
      'Q04_unit_and_synthetic_suite_verified',
      'Q07_Q08_model_evaluation_verified',
      'Q02-R06_external_jhora_pyjhora_audit_pending',
      'DEV22_external_empirical_validation_blocking_predictive_claims_only',
    ],
    releaseEligibility: 'analytical',
    approvalStatus: 'unapproved_composite_null',
    canonicalCompositeAuthorized: false,
    descriptiveApprovalStatus: 'pending_explicit_descriptive_owner_signoff',
    descriptiveReleaseRequirements: [
      'explicit_mathematical_and_methodological_approval',
      'computational_verification',
      'mandatory_consumer_disclosure',
    ],
    empiricalValidationGate: 'DEV22_blocking_predictive_and_empirically_supported_claims',
    ownerBeforeDev08: 'Q07_Q08_model_evaluation_and_approval',
    empiricalStatus: 'not_validated',
  },
  YSI: {
    modelKey: 'YSI',
    indexId: 'q05_ysi_v1',
    intendedProperty: 'Seven-dimensional Yoga Strength Intelligence Profile (YS-D01..YS-D07) preserving purity, potency, integrity, divisional support, structural significance, modification, and residual condition',
    currentMaturity: 'L1_vector_foundation',
    availableMeasurements: ['YS-D01', 'YS-D02', 'YS-D03', 'YS-D04', 'YS-D05', 'YS-D06', 'YS-D07'],
    candidateAggregationModels: ['A01', 'A03', 'A05', 'A08'],
    unapprovedParameters: ['canonicalCompositeYsiWeights', 'yogaConfigurationFamilyMultipliers', 'ordinalPurityCardinalization'],
    verificationRequirements: [
      'Q05_Q06_acceptance_suite_verified',
      'Q07_Q08_model_evaluation_verified',
      'Q02-R06_external_jhora_pyjhora_audit_pending',
      'DEV22_external_empirical_validation_blocking_predictive_claims_only',
    ],
    releaseEligibility: 'analytical',
    approvalStatus: 'unapproved_composite_null',
    canonicalCompositeAuthorized: false,
    descriptiveApprovalStatus: 'pending_explicit_descriptive_owner_signoff',
    descriptiveReleaseRequirements: [
      'explicit_mathematical_and_methodological_approval',
      'computational_verification',
      'mandatory_consumer_disclosure',
    ],
    empiricalValidationGate: 'DEV22_blocking_predictive_and_empirically_supported_claims',
    ownerBeforeDev08: 'Q07_Q08_model_evaluation_and_approval',
    empiricalStatus: 'not_validated',
  },
  DSI: {
    modelKey: 'DSI',
    indexId: 'q06_dsi_v1',
    intendedProperty: 'Seven-dimensional Dosha Strength Intelligence Profile (DS-D01..DS-D07) separating original affliction, compounding constraints, mitigation/cancellation/transformation, independent compensation, and residual condition',
    currentMaturity: 'L1_vector_foundation',
    availableMeasurements: ['DS-D01', 'DS-D02', 'DS-D03', 'DS-D04', 'DS-D05', 'DS-D06', 'DS-D07'],
    candidateAggregationModels: ['A01', 'A05', 'A08'],
    unapprovedParameters: ['canonicalCompositeDsiWeights', 'partialMitigationParameterM', 'yogaMinusDoshaNetWeight'],
    verificationRequirements: [
      'Q05_Q06_acceptance_suite_verified',
      'Q07_Q08_model_evaluation_verified',
      'Q02-R06_external_jhora_pyjhora_audit_pending',
      'DEV22_external_empirical_validation_blocking_predictive_claims_only',
    ],
    releaseEligibility: 'analytical',
    approvalStatus: 'unapproved_composite_null',
    canonicalCompositeAuthorized: false,
    descriptiveApprovalStatus: 'pending_explicit_descriptive_owner_signoff',
    descriptiveReleaseRequirements: [
      'explicit_mathematical_and_methodological_approval',
      'computational_verification',
      'mandatory_consumer_disclosure',
    ],
    empiricalValidationGate: 'DEV22_blocking_predictive_and_empirically_supported_claims',
    ownerBeforeDev08: 'Q07_Q08_model_evaluation_and_approval',
    empiricalStatus: 'not_validated',
  },
});

export const Q07_HOUSE_STRENGTH_IMD: Readonly<IndexDefinition> = Object.freeze<IndexDefinition>({
  schemaVersion: Q01_IMD_SCHEMA_VERSION,
  indexId: Q07_HOUSE_STRENGTH_IMD_ID,
  name: 'Q07 Candidate Descriptive House Strength Profile (Bhavabala + SAV + Lord Reference)',
  version: '1.0.0',
  description:
    'Descriptive house structural strength profile preserving Whole-Sign, Sripati Bhava, and KP Placidus frames separately with IG_BHAVABALA_LAGNESH_OVERLAP / IG_BHAVABALA_LORD_OVERLAP non-duplication guards. Canonical composite house strength remains strictly null.',
  targetScope: 'house',
  isSyntheticFixture: false,
  usagePolicyTier: 'analytical',
  modelClass: 'transparent_deterministic_structural_measurement',
  allowedFrames: ['vedic_lahiri', 'bhava_chalit', 'kp_placidus'],
  temporalScope: 'natal_invariant',
  allowCrossFrameContract: null,
  allowProvisionalEvidence: true,
  strictNonProvisional: false,
  dimensions: [
    {
      dimensionId: 'q07_house_bhavabala_capacity',
      label: 'House Bhavabala Structural Strength (Virupas)',
      property: 'capacity',
      dimensionType: 'non_aggregatable',
      mandatory: false,
      optionalRedistributable: false,
      aggregationMethodId: 'A08',
      weightingPolicyId: null,
      explicitWeights: null,
      indicatorSpecs: [
        {
          indicatorKey: 'house_bhavabala_total_virupas',
          label: 'Canonical Bhavabala Total Virupas',
          property: 'capacity',
          scale: {
            scaleType: 'ratio',
            unit: 'virupas',
            polarity: 'benefic_supportive',
            orientation: 'higher_is_stronger',
            isCardinalized: false,
            bounds: { min: 0, max: 1200 },
          },
          normalizationMethodId: 'N01',
          requiredFrame: 'vedic_lahiri',
          temporalScope: 'natal_invariant',
          observationCodes: ['CANONICAL_BHAVABALA_STRENGTH', 'BHAVABALA_HOUSE_STRENGTH'],
          mandatory: false,
          optionalRedistributable: false,
          domainKind: 'general',
        },
        {
          indicatorKey: 'house_ashtakavarga_sav_bindus',
          label: 'Sarvashtakavarga Sign Bindus',
          property: 'capacity',
          scale: {
            scaleType: 'bounded_interval',
            unit: 'sav_bindus',
            polarity: 'benefic_supportive',
            orientation: 'higher_is_stronger',
            isCardinalized: false,
            bounds: { min: 0, max: 56 },
          },
          normalizationMethodId: 'N02',
          requiredFrame: 'vedic_lahiri',
          temporalScope: 'natal_invariant',
          observationCodes: ['ASHTAKAVARGA_SARVA_SAV_SIGN'],
          mandatory: false,
          optionalRedistributable: false,
          domainKind: 'general',
        },
      ],
      interactionBounds: null,
    },
  ],
  topLevelAggregationMethodId: 'A08',
  topLevelWeightingPolicyId: null,
  topLevelWeights: null,
  compositeAggregationAuthorized: false,
  nonCompositeReason:
    'No universal production House Strength weights are approved (§8, Q02-R04). Canonical composite House Strength remains strictly null.',
  empiricalStatus: 'not_validated',
});

export const Q07_HOUSE_VULNERABILITY_IMD: Readonly<IndexDefinition> = Object.freeze<IndexDefinition>({
  schemaVersion: Q01_IMD_SCHEMA_VERSION,
  indexId: Q07_HOUSE_VULNERABILITY_IMD_ID,
  name: 'Q07 Candidate Descriptive House Vulnerability & Constraint Exposure Profile',
  version: '1.0.0',
  description:
    'Descriptive house constraint/dosha/residual exposure profile tracking structural constraints separately from house strength (never House Strength - Vulnerability). Canonical composite house vulnerability remains strictly null.',
  targetScope: 'house',
  isSyntheticFixture: false,
  usagePolicyTier: 'analytical',
  modelClass: 'transparent_deterministic_structural_measurement',
  allowedFrames: ['vedic_lahiri', 'bhava_chalit', 'kp_placidus'],
  temporalScope: 'natal_invariant',
  allowCrossFrameContract: null,
  allowProvisionalEvidence: true,
  strictNonProvisional: false,
  dimensions: [
    {
      dimensionId: 'q07_house_constraint_exposure',
      label: 'House Structural & Dosha Constraint Exposure Count',
      property: 'integrity',
      dimensionType: 'non_aggregatable',
      mandatory: false,
      optionalRedistributable: false,
      aggregationMethodId: 'A08',
      weightingPolicyId: null,
      explicitWeights: null,
      indicatorSpecs: [
        {
          indicatorKey: 'house_constraining_channel_count',
          label: 'House Constraining & Residual Channel Count',
          property: 'integrity',
          scale: {
            scaleType: 'structural_density',
            unit: 'distinct_constraint_channels',
            polarity: 'malefic_constraining',
            orientation: 'non_directional',
            isCardinalized: false,
            bounds: { min: 0, max: 32 },
          },
          normalizationMethodId: 'N06',
          requiredFrame: 'vedic_lahiri',
          temporalScope: 'natal_invariant',
          observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
          mandatory: false,
          optionalRedistributable: false,
          domainKind: 'general',
        },
      ],
      interactionBounds: null,
    },
  ],
  topLevelAggregationMethodId: 'A08',
  topLevelWeightingPolicyId: null,
  topLevelWeights: null,
  compositeAggregationAuthorized: false,
  nonCompositeReason:
    'No universal production House Vulnerability weights are approved (§8, Q02-R04). Canonical composite House Vulnerability remains strictly null.',
  empiricalStatus: 'not_validated',
});

export const Q07_HOUSE_MODEL_APPROVAL_REGISTER: Readonly<
  Record<'HOUSE_STRENGTH' | 'HOUSE_VULNERABILITY', Q07ConsolidatedModelApprovalEntry>
> = Object.freeze({
  HOUSE_STRENGTH: {
    modelKey: 'HOUSE_STRENGTH',
    indexId: Q07_HOUSE_STRENGTH_IMD_ID,
    intendedProperty:
      'Candidate descriptive 12-house structural strength profile (Bhavabala + SAV + Lord condition under IG_BHAVABALA_LAGNESH_OVERLAP / IG_BHAVABALA_LORD_OVERLAP non-duplication guard)',
    currentMaturity: 'L1_vector_foundation',
    availableMeasurements: [
      'house_bhavabala_total_virupas',
      'house_ashtakavarga_sav_bindus',
      'house_lord_health_and_authority_refs',
    ],
    candidateAggregationModels: ['A01', 'A05', 'A08'],
    unapprovedParameters: [
      'canonicalCompositeHouseStrengthWeights',
      'bhavabalaVsSavAllocationWeight',
      'houseLordWeightInsideHouseCondition',
    ],
    verificationRequirements: [
      'Q07_house_non_duplication_audit_verified',
      'Q08_robust_core_calibration_verified',
      'Q02-R06_external_jhora_pyjhora_audit_pending',
      'DEV22_external_empirical_validation_blocking_predictive_claims_only',
    ],
    releaseEligibility: 'analytical',
    approvalStatus: 'unapproved_composite_null',
    canonicalCompositeAuthorized: false,
    descriptiveApprovalStatus: 'pending_explicit_descriptive_owner_signoff',
    descriptiveReleaseRequirements: [
      'explicit_mathematical_and_methodological_approval',
      'computational_verification',
      'mandatory_consumer_disclosure',
    ],
    empiricalValidationGate: 'DEV22_blocking_predictive_and_empirically_supported_claims',
    ownerBeforeDev08: 'Q07_Q08_model_evaluation_and_approval',
    empiricalStatus: 'not_validated',
  },
  HOUSE_VULNERABILITY: {
    modelKey: 'HOUSE_VULNERABILITY',
    indexId: Q07_HOUSE_VULNERABILITY_IMD_ID,
    intendedProperty:
      'Candidate descriptive 12-house structural vulnerability & residual constraint exposure profile (kept separate from strength)',
    currentMaturity: 'L1_vector_foundation',
    availableMeasurements: [
      'house_constraining_channel_count',
      'house_dosha_exposure_refs',
      'house_lord_residual_constraints',
    ],
    candidateAggregationModels: ['A01', 'A05', 'A08'],
    unapprovedParameters: [
      'canonicalCompositeHouseVulnerabilityWeights',
      'constraintVsStrengthNetWeight',
    ],
    verificationRequirements: [
      'Q07_house_non_duplication_audit_verified',
      'Q08_robust_core_calibration_verified',
      'Q02-R06_external_jhora_pyjhora_audit_pending',
      'DEV22_external_empirical_validation_blocking_predictive_claims_only',
    ],
    releaseEligibility: 'analytical',
    approvalStatus: 'unapproved_composite_null',
    canonicalCompositeAuthorized: false,
    descriptiveApprovalStatus: 'vector_only_no_scalar_composite',
    descriptiveReleaseRequirements: [
      'multidimensional_a08_vector_preservation_only',
      'mandatory_consumer_disclosure',
    ],
    empiricalValidationGate: 'DEV22_blocking_predictive_and_empirically_supported_claims',
    ownerBeforeDev08: 'Q07_Q08_model_evaluation_and_approval',
    empiricalStatus: 'not_validated',
  },
});

export function getConsolidatedModelApprovalRegister(): Readonly<
  Record<Q07IndexFamilyKey, Q07ConsolidatedModelApprovalEntry>
> {
  return Object.freeze({
    ...MATHEMATICAL_MODEL_APPROVAL_REGISTER,
    ...Q07_HOUSE_MODEL_APPROVAL_REGISTER,
  });
}

let q04RegistryInitialized = false;
let q07HouseRegistryInitialized = false;

export function ensureQ04RegistryRegistered(): Readonly<IndexDefinition> {
  if (!q04RegistryInitialized) {
    validateQ01IndexDefinition(Q04_PAI_IMD);
    registerQ01IndexDefinition(Q04_PAI_IMD);
    q04RegistryInitialized = true;
  }
  return Q04_PAI_IMD;
}

export function ensureQ07HouseRegistryRegistered(): {
  houseStrengthImd: Readonly<IndexDefinition>;
  houseVulnerabilityImd: Readonly<IndexDefinition>;
} {
  if (!q07HouseRegistryInitialized) {
    validateQ01IndexDefinition(Q07_HOUSE_STRENGTH_IMD);
    registerQ01IndexDefinition(Q07_HOUSE_STRENGTH_IMD);
    validateQ01IndexDefinition(Q07_HOUSE_VULNERABILITY_IMD);
    registerQ01IndexDefinition(Q07_HOUSE_VULNERABILITY_IMD);
    q07HouseRegistryInitialized = true;
  }
  return {
    houseStrengthImd: Q07_HOUSE_STRENGTH_IMD,
    houseVulnerabilityImd: Q07_HOUSE_VULNERABILITY_IMD,
  };
}

ensureQ04RegistryRegistered();
ensureQ07HouseRegistryRegistered();
