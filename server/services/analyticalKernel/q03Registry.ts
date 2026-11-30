/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q03 Registry
 *
 * Registers `Q03_AHI_IMD` (`q03_ahi_v1`, `targetScope: 'ascendant'`) in the immutable Q01 IMD / R08
 * registries, declares the complete `Q03_INDICATOR_CATALOG` across `AH-F01`–`AH-F08`
 * (`AH-D01`–`AH-D08`), enforces `AHL01`–`AHL24` & `AH-A01`–`AH-A34`, tracks overlap groups
 * (including `IG_BHAVABALA_LAGNESH_OVERLAP`), and exposes experimental AHI model schemas with
 * zero invented production weights (`compositeAggregationAuthorized: false`).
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
import { Q02_CLASSICAL_PLANETS } from './q02Types';
import {
  Q03_AHI_IMD_ID,
  Q03_DIMENSION_IDS,
  Q03_DIMENSION_TO_Q01_DIM_ID,
  Q03_DIMENSION_TO_Q01_PROPERTY,
  Q03_DIMENSION_TO_VECTOR_SYMBOL,
  type Q03AcceptanceCriterionId,
  type Q03DimensionId,
  type Q03GovernanceRuleSpec,
  type Q03GoverningLawId,
  type Q03IndicatorCatalogEntry,
  type Q03IndicatorFamilyId,
} from './q03Types';
import type { PlanetaryStateSubjectName } from './types';

const NON_CLASSICAL_EXCLUDED: readonly PlanetaryStateSubjectName[] = Object.freeze([
  'Rahu',
  'Ketu',
  'Ascendant',
]);

const NODES_ONLY_EXCLUDED: readonly PlanetaryStateSubjectName[] = Object.freeze([
  'Rahu',
  'Ketu',
]);

const ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY: readonly PlanetaryStateSubjectName[] = Object.freeze([
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
]);

// ============================================================================
// 1. Complete Q03 Indicator Catalog (AH-F01 through AH-F08)
// ============================================================================

export const Q03_INDICATOR_CATALOG: readonly Q03IndicatorCatalogEntry[] = Object.freeze([
  // --------------------------------------------------------------------------
  // AH-F01: Ascendant Position & Degree (AH-D01 / integrity)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'ascendant_boundary_margin_deg',
    familyId: 'AH-F01',
    dimensionId: 'AH-D01',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D01'],
    label: 'Ascendant Nearest Sign/Nakshatra/Pada Boundary Circular Distance & Margin',
    description:
      'Circular distance d(a,b) = min(|a-b|, 360-|a-b|) and margin (d - u) against supplied angular uncertainty envelope u; never treats boundary sandhi as validated weakness or assigns planetary properties to the Ascendant.',
    property: 'integrity',
    scale: {
      scaleType: 'angular_arc',
      unit: 'degrees_to_nearest_boundary',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: { min: 0, max: 15 },
    },
    normalizationMethodId: 'N03',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: [
      'VEDIC_D1_ASCENDANT_LONGITUDE',
      'VEDIC_D1_ASCENDANT_SIGN',
      'VEDIC_LAGNA_POSITION',
      'VEDIC_NAKSHATRA_PADA',
      'MODIFIER_GANDANTA_JUNCTION',
    ],
    mandatory: true,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: ['Ascendant'],
    excludedSubjects: ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY,
    provisionalByConvention: false,
    isDescriptiveOnly: false,
    releaseEligibilityTier: 'consumer',
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'ascendant_positional_condition_class',
    familyId: 'AH-F01',
    dimensionId: 'AH-D01',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D01'],
    label: 'Ascendant Positional Condition Classification (Non-Cardinal)',
    description:
      'Qualified categorical classification (stable, boundary_sensitive, junction, method_dependent, mixed, indeterminate) preserving astronomical measurements separately from astrological classification.',
    property: 'integrity',
    scale: {
      scaleType: 'ordinal',
      unit: 'ascendant_positional_class',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: null,
    },
    normalizationMethodId: 'N04',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: [
      'VEDIC_D1_ASCENDANT_LONGITUDE',
      'VEDIC_D1_ASCENDANT_SIGN',
      'VEDIC_LAGNA_POSITION',
      'VEDIC_NAKSHATRA_PADA',
      'MODIFIER_GANDANTA_JUNCTION',
    ],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: ['Ascendant'],
    excludedSubjects: ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // --------------------------------------------------------------------------
  // AH-F02: Lagnesh Condition (AH-D02 / capacity, consumes Q02 without scalar PHI)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'lagnesh_shadbala_requirement_ratio',
    familyId: 'AH-F02',
    dimensionId: 'AH-D02',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D02'],
    label: 'Lagnesh Canonical Uncapped Shadbala Ratio R_L = B_L / T_L',
    description:
      'Reuses Q02 requirement-relative capacity ratio for the qualified Ascendant lord; preserves missing Shadbala without BAV/Vimshopaka/importance substitution (AHL05) and shares overlap lineage with H1 Bhavabala (IG_BHAVABALA_LAGNESH_OVERLAP).',
    property: 'capacity',
    scale: {
      scaleType: 'ratio',
      unit: 'bphs_minimum_ratio_uncapped',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: null,
    },
    normalizationMethodId: 'N01',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['CANONICAL_SHADBALA_STRENGTH', 'SHADBALA_MAJOR_SIX_BALA'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'shadbala',
    overlapGroup: 'IG_BHAVABALA_LAGNESH_OVERLAP',
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    provisionalByConvention: false,
    isDescriptiveOnly: false,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'lagnesh_q02_vector_profile_link',
    familyId: 'AH-F02',
    dimensionId: 'AH-D02',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D02'],
    label: 'Lagnesh 5-Dimension Q02 Health Profile Reference',
    description:
      'Non-scalar reference bridge into Q02 PH-D01..PH-D05, residual constraints, and fingerprints for the Lagnesh without requiring canonicalCompositePhi (AHL20).',
    property: 'capacity',
    scale: {
      scaleType: 'binary',
      unit: 'three_valued_logic_non_cardinal',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
    },
    normalizationMethodId: 'k05_three_valued_qualification',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT', 'VEDIC_D1_DIGNITY'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_BHAVABALA_LAGNESH_OVERLAP',
    includedInQ01ImdDimensions: false,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // --------------------------------------------------------------------------
  // AH-F03: First-House Capacity & Integrity (AH-D03 / integrity)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'first_house_bhavabala_virupas_lineage',
    familyId: 'AH-F03',
    dimensionId: 'AH-D03',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D03'],
    label: 'First-House Bhavabala Decomposition & Lagnesh Overlap Guard',
    description:
      'Exposes H1 Bhavabala total, Bhavadhipati, Bhava Dig, and Bhava Drishti with Canonical Strength Issue #1 & #6 provenance; marks IG_BHAVABALA_LAGNESH_OVERLAP so Lagnesh capacity never double-counts across PHI/Shadbala/Bhavadhipati/AHI (AHL04, AH-A10).',
    property: 'integrity',
    scale: {
      scaleType: 'ratio',
      unit: 'virupas',
      polarity: 'neutral',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: null,
    },
    normalizationMethodId: 'N01',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: [
      'CANONICAL_BHAVABALA_STRENGTH',
      'CANONICAL_BHAVABALA_COMPONENT',
      'BHAVABALA_HOUSE_STRENGTH',
      'CANONICAL_BHAVABALA',
      'BHAVABALA_STRENGTH',
    ],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_BHAVABALA_LAGNESH_OVERLAP',
    includedInQ01ImdDimensions: true,
    applicableSubjects: ['Ascendant'],
    excludedSubjects: ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY,
    provisionalByConvention: true,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'diagnostic',
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'first_house_ashtakavarga_sav_bindus',
    familyId: 'AH-F03',
    dimensionId: 'AH-D03',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D03'],
    label: 'First-House Sarvashtakavarga Bindu Balance (Centered 28)',
    description:
      'Raw and centered SAV bindu measurement for House 1 sign, tagged IG_BAV_SAV_OVERLAP to prevent double-counting BAV and SAV when sharing constituent evidence (§25).',
    property: 'integrity',
    scale: {
      scaleType: 'signed_balance',
      unit: 'sav_bindus_centered_28',
      polarity: 'bidirectional_signed',
      orientation: 'signed_polarity_preserved',
      isCardinalized: false,
      bounds: { min: -1, max: 1 },
    },
    normalizationMethodId: 'N02',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['ASHTAKAVARGA_SARVA_SAV_SIGN'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_BAV_SAV_OVERLAP',
    includedInQ01ImdDimensions: true,
    applicableSubjects: ['Ascendant'],
    excludedSubjects: ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY,
    provisionalByConvention: false,
    isDescriptiveOnly: false,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'first_house_occupancy_and_aspect_qualification',
    familyId: 'AH-F03',
    dimensionId: 'AH-D03',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D03'],
    label: 'First-House Occupants & Aspects (Whole-Sign vs Chalit vs KP Separated)',
    description:
      'Tracks H1 occupants across Whole-Sign, Bhava Chalit, and KP Placidus separately (AHL06) plus qualified H1/Ascendant aspects without treating benefic/malefic labels as automatic bonuses/penalties.',
    property: 'integrity',
    scale: {
      scaleType: 'binary',
      unit: 'three_valued_logic_non_cardinal',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
    },
    normalizationMethodId: 'k05_three_valued_qualification',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: [
      'VEDIC_D1_SIGN_HOUSE_PLACEMENT',
      'BHAVA_CHALIT_HOUSE_PLACEMENT',
      'KP_PLACIDUS_HOUSE_PLACEMENT',
      'VEDIC_BHAVA_CHALIT_PLACEMENT',
    ],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: false,
    applicableSubjects: ['Ascendant'],
    excludedSubjects: ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // --------------------------------------------------------------------------
  // AH-F04: Relational Alignment (AH-D04 / influence)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'ascendant_lagnesh_alignment_pathways',
    familyId: 'AH-F04',
    dimensionId: 'AH-D04',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D04'],
    label: 'Ascendant–Lagnesh Structural Alignment Pathways',
    description:
      'Captures direct occupation, aspect, exchange, dispositor chains, and shared dependencies between Ascendant and Lagnesh with rule qualification (AHL08, §26–§28).',
    property: 'influence',
    scale: {
      scaleType: 'binary',
      unit: 'three_valued_logic_non_cardinal',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
    },
    normalizationMethodId: 'k05_three_valued_qualification',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: [
      'VEDIC_D1_SIGN_HOUSE_PLACEMENT',
      'PARIVARTANA_MUTUAL_EXCHANGE',
      'MODIFIER_PARIVARTANA_EXCHANGE',
    ],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: false,
    applicableSubjects: ['Ascendant'],
    excludedSubjects: ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'ascendant_lagnesh_direct_linkage_count',
    familyId: 'AH-F04',
    dimensionId: 'AH-D04',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D04'],
    label: 'Ascendant–Lagnesh Qualified Direct & Indirect Pathway Count',
    description:
      'Descriptive structural count of distinct qualified pathways linking Ascendant and Lagnesh without substituting pathway count for strength.',
    property: 'influence',
    scale: {
      scaleType: 'structural_density',
      unit: 'qualified_pathway_count',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: { min: 0, max: 12 },
    },
    normalizationMethodId: 'N06',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: ['Ascendant'],
    excludedSubjects: ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // --------------------------------------------------------------------------
  // AH-F05: Foundational Networks (AH-D05 / integrity)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'kendra_trikona_network_integrity',
    familyId: 'AH-F05',
    dimensionId: 'AH-D05',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D05'],
    label: 'Kendra (1,4,7,10) & Trikona (1,5,9) Network Structural Integrity',
    description:
      'Consumes K06 House Structural Records for Kendra and Trikona houses with IG_KENDRA_TRIKONA_H1_OVERLAP deduplication so House 1 and shared multi-house lords never double-count (AHL09).',
    property: 'integrity',
    scale: {
      scaleType: 'structural_density',
      unit: 'supported_foundational_house_ratio',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 1 },
    },
    normalizationMethodId: 'N06',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_KENDRA_TRIKONA_H1_OVERLAP',
    includedInQ01ImdDimensions: true,
    applicableSubjects: ['Ascendant'],
    excludedSubjects: ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'chandra_surya_reference_frame_projection',
    familyId: 'AH-F05',
    dimensionId: 'AH-D05',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D05'],
    label: 'Separate Chandra & Surya Lagna Reference Projection (Isolated Frame)',
    description:
      'Tracks Moon-reference and Sun-reference foundational architectures under IG_CHANDRA_SURYA_FRAME_ISOLATION without merging into primary Ascendant frame or entering AHI composite (AHL10).',
    property: 'integrity',
    scale: {
      scaleType: 'binary',
      unit: 'three_valued_logic_non_cardinal',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
    },
    normalizationMethodId: 'k05_three_valued_qualification',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_CHANDRA_SURYA_FRAME_ISOLATION',
    includedInQ01ImdDimensions: false,
    applicableSubjects: ['Ascendant'],
    excludedSubjects: ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // --------------------------------------------------------------------------
  // AH-F06: Dependency Architecture (AH-D06 / resilience)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'foundational_dependency_herfindahl_dci',
    familyId: 'AH-F06',
    dimensionId: 'AH-D06',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D06'],
    label: 'Foundational Dependency Herfindahl Concentration (DCI = Sum p_i^2)',
    description:
      'Descriptive Herfindahl concentration across a declared compatible foundational dependency responsibility universe (null if undefined); never equated with vulnerability or predictive probability (AHL12).',
    property: 'resilience',
    scale: {
      scaleType: 'bounded_interval',
      unit: 'herfindahl_dci_0_to_1',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: { min: 0, max: 1 },
    },
    normalizationMethodId: 'N06',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: ['Ascendant'],
    excludedSubjects: ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'collective_dispositor_core_q02r02_safeguard',
    familyId: 'AH-F06',
    dimensionId: 'AH-D06',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D06'],
    label: 'Foundational Collective Dispositor Core Qualification (Q02-R02 Compliant)',
    description:
      'Consumes Tarjan SCC cores from K04/K06 while preserving cycle topology distinct from vulnerability; vulnerability requires qualified constraint evidence without viable compensating alternative (AHL13).',
    property: 'resilience',
    scale: {
      scaleType: 'binary',
      unit: 'three_valued_logic_non_cardinal',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
    },
    normalizationMethodId: 'k05_three_valued_qualification',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: false,
    applicableSubjects: ['Ascendant'],
    excludedSubjects: ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // --------------------------------------------------------------------------
  // AH-F07: Divisional Foundation (AH-D07 / integrity)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'd1_d9_five_subject_correspondence',
    familyId: 'AH-F07',
    dimensionId: 'AH-D07',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D07'],
    label: 'Five-Subject D1/D9 Foundational Correspondence (Non-Collapsed)',
    description:
      'Preserves D1 Ascendant, D1 Lagnesh, D9 Ascendant, D9 Lagnesh, and D1 Lagnesh in D9 as distinct subjects under IG_DIVISIONAL_ROLE_OVERLAP without auto-canceling D1 constraints (AHL11).',
    property: 'integrity',
    scale: {
      scaleType: 'ordinal',
      unit: 'd1_d9_correspondence_class',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
      bounds: null,
    },
    normalizationMethodId: 'N04',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_VARGA_PLACEMENT', 'MODIFIER_VARGOTTAMA'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'IG_DIVISIONAL_ROLE_OVERLAP',
    includedInQ01ImdDimensions: true,
    applicableSubjects: ['Ascendant', ...Q02_CLASSICAL_PLANETS],
    excludedSubjects: NODES_ONLY_EXCLUDED,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },

  // --------------------------------------------------------------------------
  // AH-F08: Modification & Resilience (AH-D08 / resilience)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'foundational_support_retention_ratio',
    familyId: 'AH-F08',
    dimensionId: 'AH-D08',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D08'],
    label: 'Foundational Model Support Retention Ratio (Counterfactual G vs G\')',
    description:
      'Measures retained qualified support units divided by nonzero baseline under isolated K06 counterfactual masking without mutating the chart or implying real-life probability (AHL17).',
    property: 'resilience',
    scale: {
      scaleType: 'ratio',
      unit: 'retained_over_baseline_support_units',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 1 },
    },
    normalizationMethodId: 'N01',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: ['Ascendant'],
    excludedSubjects: ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'foundational_modification_and_residual_state',
    familyId: 'AH-F08',
    dimensionId: 'AH-D08',
    q01DimensionId: Q03_DIMENSION_TO_Q01_DIM_ID['AH-D08'],
    label: 'Foundational Modification Ledger & Residual Constraint State',
    description:
      'Idempotently consumes K05 PML records separating mitigation, cancellation (I05), compensation (I06), reinforcement (I03), redundancy, and retained residual constraints (AHL15, AHL16).',
    property: 'resilience',
    scale: {
      scaleType: 'binary',
      unit: 'three_valued_logic_non_cardinal',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
    },
    normalizationMethodId: 'k05_three_valued_qualification',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['MODIFIER_GANDANTA_JUNCTION', 'MODIFIER_VARGOTTAMA'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: false,
    applicableSubjects: ['Ascendant'],
    excludedSubjects: ALL_PLANETS_EXCLUDED_ASCENDANT_ONLY,
    provisionalByConvention: false,
    isDescriptiveOnly: true,
    releaseEligibilityTier: 'analytical',
    empiricalStatus: 'not_validated',
  },
]);

export const Q03_INDICATOR_BY_KEY: Readonly<Record<string, Q03IndicatorCatalogEntry>> =
  Object.freeze(
    Object.fromEntries(Q03_INDICATOR_CATALOG.map((entry) => [entry.indicatorKey, entry]))
  );

export function getQ03IndicatorCatalogEntry(
  indicatorKey: string
): Q03IndicatorCatalogEntry | undefined {
  return Q03_INDICATOR_BY_KEY[indicatorKey];
}

export function listQ03IndicatorsByFamily(
  familyId: Q03IndicatorFamilyId
): Q03IndicatorCatalogEntry[] {
  return Q03_INDICATOR_CATALOG.filter((entry) => entry.familyId === familyId);
}

export function listQ03IndicatorsByDimension(
  dimensionId: Q03DimensionId
): Q03IndicatorCatalogEntry[] {
  return Q03_INDICATOR_CATALOG.filter((entry) => entry.dimensionId === dimensionId);
}

// ============================================================================
// 2. Q03 AHI IndexDefinition (IMD) Registration in Q01 Registry
// ============================================================================

const Q03_DIMENSION_LABELS: Readonly<Record<Q03DimensionId, string>> = Object.freeze({
  'AH-D01': 'AH-D01 Ascendant Positional Integrity (P)',
  'AH-D02': 'AH-D02 Lagnesh Condition (L)',
  'AH-D03': 'AH-D03 First-House Structural Condition (H)',
  'AH-D04': 'AH-D04 Ascendant-Lagnesh Alignment (R)',
  'AH-D05': 'AH-D05 Foundational Network Condition (N)',
  'AH-D06': 'AH-D06 Foundational Dependency Integrity (D)',
  'AH-D07': 'AH-D07 Divisional Foundation (V)',
  'AH-D08': 'AH-D08 Foundational Resilience (S)',
});

function toQ01IndicatorSpec(entry: Q03IndicatorCatalogEntry): Q01IndicatorSpec {
  if (entry.normalizationMethodId === 'k05_three_valued_qualification') {
    throw new Error(
      `Q03 indicator "${entry.indicatorKey}" uses k05_three_valued_qualification and cannot enter Q01IndicatorSpec directly.`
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

function buildQ03Dimensions(): Q01DimensionDefinition[] {
  return Q03_DIMENSION_IDS.map((dimId) => {
    const dimEntries = Q03_INDICATOR_CATALOG.filter(
      (entry) => entry.dimensionId === dimId && entry.includedInQ01ImdDimensions
    );
    return {
      dimensionId: Q03_DIMENSION_TO_Q01_DIM_ID[dimId],
      label: Q03_DIMENSION_LABELS[dimId],
      property: Q03_DIMENSION_TO_Q01_PROPERTY[dimId],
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

export const Q03_AHI_IMD: Readonly<IndexDefinition> = Object.freeze<IndexDefinition>({
  schemaVersion: Q01_IMD_SCHEMA_VERSION,
  indexId: Q03_AHI_IMD_ID,
  name: 'Q03 Ascendant Health Intelligence Vector (AHI)',
  version: '1.0.0',
  description: `Eight-dimensional non-composite Foundational Health Profile A = [${Q03_DIMENSION_IDS.map(
    (d) => Q03_DIMENSION_TO_VECTOR_SYMBOL[d]
  ).join(', ')}] for the natal Ascendant and foundational network.`,
  targetScope: 'ascendant',
  isSyntheticFixture: false,
  usagePolicyTier: 'analytical',
  modelClass: 'transparent_deterministic_structural_measurement',
  allowedFrames: ['vedic_lahiri'],
  temporalScope: 'natal_invariant',
  allowCrossFrameContract: null,
  allowProvisionalEvidence: true,
  strictNonProvisional: false,
  dimensions: buildQ03Dimensions(),
  topLevelAggregationMethodId: 'A08',
  topLevelWeightingPolicyId: null,
  topLevelWeights: null,
  compositeAggregationAuthorized: false,
  nonCompositeReason:
    'No production AHI composite weights are approved (AHL21, AH-A29, §56, §164). Canonical composite AHI remains strictly null.',
  empiricalStatus: 'not_validated',
});

// ============================================================================
// 3. Experimental AHI Candidate Schemas (Zero Production Weights Invented)
// ============================================================================

export interface Q03ExperimentalAhiSchemaSpec {
  schemaId: string;
  label: string;
  aggregationMethodId: 'A01' | 'A02' | 'A03' | 'A05' | 'A08';
  requiresExplicitCompatibleInputs: true;
  canonicalDefaultWeights: null;
  authorizedForProduction: false;
  empiricalStatus: 'not_validated';
  notes: string;
}

export const Q03_EXPERIMENTAL_AHI_SCHEMAS: readonly Q03ExperimentalAhiSchemaSpec[] = Object.freeze([
  {
    schemaId: 'ahi_exp_weighted_arithmetic_a01',
    label: 'Experimental Weighted Arithmetic AHI (A01 — requires explicit caller weights)',
    aggregationMethodId: 'A01',
    requiresExplicitCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'For laboratory comparison only; fails closed if compatible inputs or explicit weights are omitted.',
  },
  {
    schemaId: 'ahi_exp_weighted_geometric_a02',
    label: 'Experimental Weighted Geometric AHI (A02 — requires explicit caller weights)',
    aggregationMethodId: 'A02',
    requiresExplicitCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Penalizes imbalanced foundational dimensions; strictly experimental.',
  },
  {
    schemaId: 'ahi_exp_mandatory_limiting_a03',
    label: 'Experimental Mandatory Limiting-Factor AHI (A03)',
    aggregationMethodId: 'A03',
    requiresExplicitCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Exposes minimum bottleneck across declared mandatory foundational dimensions.',
  },
  {
    schemaId: 'ahi_exp_conditional_a05',
    label: 'Experimental Conditional Prerequisite AHI (A05)',
    aggregationMethodId: 'A05',
    requiresExplicitCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Respects three-valued prerequisite fulfillment before conditional rollup.',
  },
  {
    schemaId: 'ahi_exp_non_aggregatable_vector_a08',
    label: 'Canonical Multidimensional Non-Aggregation Profile (A08)',
    aggregationMethodId: 'A08',
    requiresExplicitCompatibleInputs: true,
    canonicalDefaultWeights: null,
    authorizedForProduction: false,
    empiricalStatus: 'not_validated',
    notes: 'Preserves A = [P, L, H, R, N, D, V, S] without scalar collapse.',
  },
]);

// ============================================================================
// 4. Q03 Governing Laws (AHL01–AHL24) & Acceptance Criteria (AH-A01–AH-A34)
// ============================================================================

export const Q03_GOVERNING_LAWS_REGISTRY: Readonly<Record<Q03GoverningLawId, Q03GovernanceRuleSpec>> =
  Object.freeze({
    AHL01: { id: 'AHL01', title: 'Ascendant health is not medical health', enforcedInvariant: 'Structural astrological construct only; zero medical/longevity/wellbeing claims.' },
    AHL02: { id: 'AHL02', title: 'Ascendant health is not identical to Lagnesh health', enforcedInvariant: 'Preserve Ascendant point condition separately from Lagnesh Q02 PHI dimensions.' },
    AHL03: { id: 'AHL03', title: 'The Ascendant is not a classical planet', enforcedInvariant: 'No Shadbala, combustion, retrogression, planetary war, fabricated dignity, or Naisargika Bala for Ascendant.' },
    AHL04: { id: 'AHL04', title: 'House capacity is not house integrity', enforcedInvariant: 'Keep Bhavabala (capacity) distinct from House 1 structural integrity and health.' },
    AHL05: { id: 'AHL05', title: 'Lagnesh capacity must not be fabricated', enforcedInvariant: 'Never substitute BAV, Vimshopaka, configuration participation, or importance for missing Shadbala.' },
    AHL06: { id: 'AHL06', title: 'Sign and house frames remain distinct', enforcedInvariant: 'Whole-Sign, Bhava Chalit, Sripati, and KP Placidus frames preserved separately.' },
    AHL07: { id: 'AHL07', title: 'Degree sensitivity is not automatic weakness', enforcedInvariant: 'Sign/Nakshatra boundary sensitivity records angular margin d - u, never arbitrary weakness.' },
    AHL08: { id: 'AHL08', title: 'Foundational support requires target-specific qualification', enforcedInvariant: 'H1 occupancy or aspects require rule qualification on target properties.' },
    AHL09: { id: 'AHL09', title: 'Kendra and Trikona roles must not duplicate evidence', enforcedInvariant: 'H1 shared Kendra/Trikona role and multi-lordship deduplicated via IG_KENDRA_TRIKONA_H1_OVERLAP.' },
    AHL10: { id: 'AHL10', title: 'Moon and Sun reference frameworks remain separate', enforcedInvariant: 'Chandra and Surya reference views never merge into primary Ascendant frame or AHI composite.' },
    AHL11: { id: 'AHL11', title: 'Divisional reinforcement is not automatic cancellation', enforcedInvariant: 'D9 support or Vargottama never auto-cancels D1 constraints.' },
    AHL12: { id: 'AHL12', title: 'Dependency concentration is not vulnerability', enforcedInvariant: 'Herfindahl DCI measures concentration only; never equates with vulnerability or probability.' },
    AHL13: { id: 'AHL13', title: 'Cyclic dependency is not automatic weakness', enforcedInvariant: 'Tarjan SCC membership establishes topology; vulnerability requires qualified constraint evidence (Q02-R02).' },
    AHL14: { id: 'AHL14', title: 'Alternative support requires qualified sufficiency', enforcedInvariant: 'Alternative pathways must satisfy applicable structural criteria.' },
    AHL15: { id: 'AHL15', title: 'Cancellation and compensation remain distinct', enforcedInvariant: 'Preserve I05 cancellation vs I06 compensation vs I03 reinforcement separately.' },
    AHL16: { id: 'AHL16', title: 'Residual constraints remain visible', enforcedInvariant: 'Retain residual constraints across normalized and focused representations.' },
    AHL17: { id: 'AHL17', title: 'Resilience is model-specific support retention', enforcedInvariant: 'Retention ratio measures model support retention against nonzero baseline, never real-life probability.' },
    AHL18: { id: 'AHL18', title: 'Dependability is not magnitude', enforcedInvariant: '7-axis dependability never scales or multiplies structural scores.' },
    AHL19: { id: 'AHL19', title: 'Missing evidence is not zero', enforcedInvariant: 'Unavailable inputs preserve missing/indeterminate states without zero coercion.' },
    AHL20: { id: 'AHL20', title: 'AHI must not depend on an approved scalar PHI', enforcedInvariant: 'Q03 remains 100% functional while canonicalCompositePhi is null.' },
    AHL21: { id: 'AHL21', title: 'No unapproved AHI weights become production defaults', enforcedInvariant: 'canonicalCompositeAhi strictly null; compositeAggregationAuthorized: false.' },
    AHL22: { id: 'AHL22', title: 'Natal AHI is independent of current activation', enforcedInvariant: 'K09 Gochar/Dasha temporal events cannot mutate natal AHI.' },
    AHL23: { id: 'AHL23', title: 'Every foundational finding must remain traceable', enforcedInvariant: 'Deterministic IDs, sourceEvidenceIds, QIR/QDR/QIP references retained.' },
    AHL24: { id: 'AHL24', title: 'Mathematical verification is not predictive validation', enforcedInvariant: 'empiricalStatus remains strictly "not_validated".' },
  });

export const Q03_ACCEPTANCE_CRITERIA_REGISTRY: Readonly<
  Record<Q03AcceptanceCriterionId, Q03GovernanceRuleSpec>
> = Object.freeze({
  'AH-A01': { id: 'AH-A01', title: 'Foundational Structural Profile generated', enforcedInvariant: '18-collection FoundationalStructuralProfile produced.' },
  'AH-A02': { id: 'AH-A02', title: 'All eight AHI dimensions represented', enforcedInvariant: 'AH-D01..AH-D08 present in A = [P, L, H, R, N, D, V, S].' },
  'AH-A03': { id: 'AH-A03', title: 'Ascendant position and degree evidence preserved', enforcedInvariant: 'Exact longitude, sign, degree, nakshatra, pada, sign/star/sub lords retained.' },
  'AH-A04': { id: 'AH-A04', title: 'Ascendant-specific applicability enforced', enforcedInvariant: 'No planetary properties fabricated for Ascendant.' },
  'AH-A05': { id: 'AH-A05', title: 'Boundary measurements and sensitivity correctly represented', enforcedInvariant: 'Circular d(a,b) and margin d - u preserved.' },
  'AH-A06': { id: 'AH-A06', title: 'Lagnesh identity and governance convention correct', enforcedInvariant: 'Registered canonical sign-governance rule applied without silent co-rulers.' },
  'AH-A07': { id: 'AH-A07', title: 'Complete Q02 Lagnesh profile accessible without scalar PHI', enforcedInvariant: 'All 5 Q02 dimensions consumed with canonicalCompositePhi=null.' },
  'AH-A08': { id: 'AH-A08', title: 'First-house structural record correctly consumed', enforcedInvariant: 'Reuses K06 House 1 Structural Record.' },
  'AH-A09': { id: 'AH-A09', title: 'Bhavabala component and trust information preserved', enforcedInvariant: 'Exposes total, Bhavadhipati, Dig, Drishti, Issue #1/#6 & trust.' },
  'AH-A10': { id: 'AH-A10', title: 'Lagnesh and Bhavabala overlap controlled', enforcedInvariant: 'IG_BHAVABALA_LAGNESH_OVERLAP prevents multi-counting.' },
  'AH-A11': { id: 'AH-A11', title: 'House-frame distinctions preserved', enforcedInvariant: 'Whole-Sign, Bhava Chalit, Sripati, KP Placidus kept separate.' },
  'AH-A12': { id: 'AH-A12', title: 'First-house occupancy and aspect mechanisms qualified', enforcedInvariant: 'Occupants and aspects qualified without automatic polarity prejudice.' },
  'AH-A13': { id: 'AH-A13', title: 'Ashtakavarga measurements correctly represented', enforcedInvariant: 'SAV/BAV raw bindus kept with IG_BAV_SAV_OVERLAP guard.' },
  'AH-A14': { id: 'AH-A14', title: 'Ascendant-Lagnesh alignment traceable', enforcedInvariant: 'Qualified alignment pathways stored in AH-D04.' },
  'AH-A15': { id: 'AH-A15', title: 'Kendra network correctly projected', enforcedInvariant: 'Kendra houses 1, 4, 7, 10 projected from K06.' },
  'AH-A16': { id: 'AH-A16', title: 'Trikona network correctly projected', enforcedInvariant: 'Trikona houses 1, 5, 9 projected from K06.' },
  'AH-A17': { id: 'AH-A17', title: 'Shared foundational roles deduplicated', enforcedInvariant: 'H1 and shared multi-house lords deduplicated.' },
  'AH-A18': { id: 'AH-A18', title: 'Moon-reference framework separately available', enforcedInvariant: 'Chandra Lagna projection isolated from primary frame.' },
  'AH-A19': { id: 'AH-A19', title: 'Sun-reference framework separately available', enforcedInvariant: 'Surya Lagna projection isolated from primary frame.' },
  'AH-A20': { id: 'AH-A20', title: 'Foundational dependencies and collective cores represented', enforcedInvariant: 'Tarjan SCCs & DCI represented without invented final dispositor.' },
  'AH-A21': { id: 'AH-A21', title: 'Cycle membership does not automatically establish vulnerability', enforcedInvariant: 'Q02-R02 enforced in Q02 and Q03.' },
  'AH-A22': { id: 'AH-A22', title: 'Divisional foundation and contrast preserved', enforcedInvariant: '5 D1/D9 subjects preserved without auto-cancellation.' },
  'AH-A23': { id: 'AH-A23', title: 'Modifications and residual constraints preserved', enforcedInvariant: 'K05 PML consumed idempotently.' },
  'AH-A24': { id: 'AH-A24', title: 'Independent support and shared prerequisites distinguished', enforcedInvariant: 'Shared prerequisite pathways grouped cleanly.' },
  'AH-A25': { id: 'AH-A25', title: 'Structural resilience experiments correctly bounded', enforcedInvariant: 'Counterfactuals preserve chart immutability & retentionRatio null guards.' },
  'AH-A26': { id: 'AH-A26', title: 'Fingerprints use explicit evidence-backed qualification', enforcedInvariant: '13+1 fingerprints use 3-valued logic with zero scalar cutoffs.' },
  'AH-A27': { id: 'AH-A27', title: 'Dependability follows actual evidence lineage', enforcedInvariant: 'Indicator-level dependability isolation.' },
  'AH-A28': { id: 'AH-A28', title: 'Experimental AHI models functional', enforcedInvariant: 'A01, A02, A03, A05, A08 lab runs isolated.' },
  'AH-A29': { id: 'AH-A29', title: 'No unapproved canonical AHI generated', enforcedInvariant: 'canonicalCompositeAhi === null everywhere.' },
  'AH-A30': { id: 'AH-A30', title: 'Backend projections and three-tier representations available', enforcedInvariant: '15 projections + focused < normalized < expanded tiers.' },
  'AH-A31': { id: 'AH-A31', title: 'Administrative laboratory integration functional', enforcedInvariant: 'V2ChartEngineLaboratory + diagnostic routes wired (Phase 4).' },
  'AH-A32': { id: 'AH-A32', title: 'Downstream interfaces stable and documented', enforcedInvariant: 'Q05..Q08 / K08..K10 interfaces operate with null AHI.' },
  'AH-A33': { id: 'AH-A33', title: 'Real-chart and synthetic verification passed', enforcedInvariant: 'Chris 4 + AH-S01..AH-S25 verified.' },
  'AH-A34': { id: 'AH-A34', title: 'Requirements traceability complete', enforcedInvariant: 'Complete RTM covering §§1–172, AHL01–24, AH-A01–34.' },
});

let q03RegistryInitialized = false;

export function ensureQ03RegistryRegistered(): Readonly<IndexDefinition> {
  if (!q03RegistryInitialized) {
    validateQ01IndexDefinition(Q03_AHI_IMD);
    registerQ01IndexDefinition(Q03_AHI_IMD);
    q03RegistryInitialized = true;
  }
  return Q03_AHI_IMD;
}

ensureQ03RegistryRegistered();
