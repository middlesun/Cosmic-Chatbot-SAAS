/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q02 Registry
 *
 * Registers `Q02_CLASSICAL_PHI_IMD` inside the Q01 IMD / R08 registries and declares
 * the complete `Q02_INDICATOR_CATALOG` across indicator families `PH-F01`–`PH-F08`
 * with strict QI01 property isolation, overlap lineage groups, Issue #3/#5 sensitivity
 * tags, and planet/non-planet applicability exclusions.
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes.
 */

import {
  registerQ01IndexDefinition,
  validateQ01IndexDefinition,
} from './q01Registry';
import type {
  IndexDefinition,
  Q01DimensionDefinition,
  Q01IndicatorSpec,
} from './q01Types';
import { Q01_IMD_SCHEMA_VERSION } from './q01Types';
import {
  Q02_CLASSICAL_PLANETS,
  Q02_DIMENSION_IDS,
  Q02_DIMENSION_ID_TO_KEY,
  Q02_DIMENSION_TO_Q01_DIM_ID,
  Q02_DIMENSION_TO_Q01_PROPERTY,
  Q02_PHI_IMD_ID,
  Q02_TARA_GRAHAS,
  type Q02DimensionId,
  type Q02IndicatorCatalogEntry,
  type Q02IndicatorFamilyId,
  type Q02RegisteredAttenuationModelSpec,
} from './q02Types';
import type { PlanetaryStateSubjectName } from './types';

const SUN_AND_NON_PLANETS_EXCLUDED: readonly PlanetaryStateSubjectName[] = Object.freeze([
  'Sun',
  'Rahu',
  'Ketu',
  'Ascendant',
]);

const NON_CLASSICAL_EXCLUDED: readonly PlanetaryStateSubjectName[] = Object.freeze([
  'Rahu',
  'Ketu',
  'Ascendant',
]);

const NON_TARA_EXCLUDED: readonly PlanetaryStateSubjectName[] = Object.freeze([
  'Sun',
  'Moon',
  'Rahu',
  'Ketu',
  'Ascendant',
]);

// ============================================================================
// 1. Complete Q02 Indicator Catalog (PH-F01 through PH-F08)
// ============================================================================

export const Q02_INDICATOR_CATALOG: readonly Q02IndicatorCatalogEntry[] = Object.freeze([
  // --------------------------------------------------------------------------
  // PH-F01: Classical Quantitative Strength & Lineage (PH-D01 / capacity)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'shadbala_requirement_ratio_canonical',
    familyId: 'PH-F01',
    dimensionId: 'PH-D01',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
    label: 'Shadbala Canonical Uncapped Requirement Ratio',
    description:
      'Uncapped reference-relative capacity ratio (total_rupas / required_rupas) preserving > 3.0x without clamping; missing stays missing.',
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
    overlapGroup: 'shadbala_total_vs_components',
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: ['issue_3_moon_cheshta_provisional', 'issue_5_sun_min_5_0_vs_6_5'],
    isDescriptiveOnly: false,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'shadbala_modern_5_0_ratio_sun',
    familyId: 'PH-F01',
    dimensionId: 'PH-D01',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
    label: 'Sun Modern 5.0R Threshold Sensitivity Ratio',
    description:
      'Alternative Sun minimum requirement (5.0R / 300V vs classical BPHS 6.5R / 390V) tracked cleanly for Issue #5 sensitivity without overriding canonical BPHS.',
    property: 'capacity',
    scale: {
      scaleType: 'ratio',
      unit: 'modern_5_0_minimum_ratio_uncapped',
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
    overlapGroup: 'shadbala_total_vs_components',
    includedInQ01ImdDimensions: false,
    applicableSubjects: ['Sun'],
    excludedSubjects: ['Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu', 'Ascendant'],
    sensitivityTags: ['issue_5_sun_min_5_0_vs_6_5'],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'shadbala_six_family_decomposition',
    familyId: 'PH-F01',
    dimensionId: 'PH-D01',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
    label: 'Six Shadbala Family Virupa Decomposition',
    description:
      'Sthana, Dig, Kala, Cheshta, Naisargika, and Drik families exposed with partial_mathematical_overlap lineage so subcomponents never double-count with Shadbala total.',
    property: 'capacity',
    scale: {
      scaleType: 'ratio',
      unit: 'virupas',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: null,
    },
    normalizationMethodId: 'N01',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['CANONICAL_SHADBALA_FAMILY'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'shadbala',
    overlapGroup: 'shadbala_total_vs_components',
    includedInQ01ImdDimensions: false,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: ['issue_3_moon_cheshta_provisional'],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'shadbala_subcomponent_bucket',
    familyId: 'PH-F01',
    dimensionId: 'PH-D01',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
    label: 'Shadbala Sthana & Kala Subcomponent Buckets',
    description:
      'Sthana and Kala constituent Virupa buckets exposed for structural lineage while strictly excluded from scalar rollup to uphold PHL09.',
    property: 'capacity',
    scale: {
      scaleType: 'ratio',
      unit: 'virupas',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: null,
    },
    normalizationMethodId: 'N01',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['SHADBALA_SUBCOMPONENT_BUCKET'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'shadbala',
    overlapGroup: 'shadbala_total_vs_components',
    includedInQ01ImdDimensions: false,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: [],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },

  // --------------------------------------------------------------------------
  // PH-F02: Ashtakavarga, Vimshopaka & Ishta-Kashta (PH-D01 / capacity)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'bav_natal_sign_bindus',
    familyId: 'PH-F02',
    dimensionId: 'PH-D01',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
    label: 'Bhinnashtakavarga Natal Sign Bindu Balance',
    description:
      'Natal Rashi BAV bindu count centered at midpoint 4 (halfSpan 4 -> [-1, +1]), preserving exact 0 bindus as -1.0 while deduplicating Prastara/Shodhana siblings.',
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
    overlapGroup: 'ashtakavarga_bav_vs_prastara_pinda',
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: [],
    isDescriptiveOnly: false,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'vimshopaka_highest_scheme_ratio',
    familyId: 'PH-F02',
    dimensionId: 'PH-D01',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
    label: 'Vimshopaka Highest-Order Scheme Ratio (Score / 20)',
    description:
      'Normalizes the highest-order available Vimshopaka scheme (Shodashvarga > Dashavarga > Saptavarga > Shadvarga) over 20 without double-counting sibling schemes.',
    property: 'capacity',
    scale: {
      scaleType: 'ratio',
      unit: 'vimshopaka_ratio_of_20',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 1 },
    },
    normalizationMethodId: 'N01',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VIMSHOPAKA_BALA_SCHEME'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: 'vimshopaka_multi_scheme',
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: ['cross_varga_vimshopaka_overlap'],
    isDescriptiveOnly: false,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'ishta_kashta_net_balance',
    familyId: 'PH-F02',
    dimensionId: 'PH-D01',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D01'],
    label: 'Ishta vs. Kashta Phala Signed Net Balance',
    description:
      'Signed balance (Ishta - Kashta) / 60 keeping raw Ishta, Kashta, and valid zero equality intact, while recording lineage overlap with Sthana/Chesta.',
    property: 'capacity',
    scale: {
      scaleType: 'signed_balance',
      unit: 'ishta_minus_kashta_60',
      polarity: 'bidirectional_signed',
      orientation: 'signed_polarity_preserved',
      isCardinalized: false,
      bounds: { min: -1, max: 1 },
    },
    normalizationMethodId: 'N02',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['CANONICAL_ISHTA_KASHTA_PHALA', 'ISHTA_KASHTA_PHALA'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'shadbala',
    overlapGroup: 'shadbala_total_vs_components',
    includedInQ01ImdDimensions: false,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: ['ishta_kashta_shadbala_lineage'],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },

  // --------------------------------------------------------------------------
  // PH-F03: Positional Integrity & Multi-Frame Coordinate Preservation (PH-D02)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'd1_rashi_dignity_ordinal',
    familyId: 'PH-F03',
    dimensionId: 'PH-D02',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D02'],
    label: 'D1 Rashi Dignity Ordinal Rank (Non-Cardinal)',
    description:
      'Preserves classical D1 dignity rank strictly as ordinal (isCardinalized=false, normalizedValue=null) unless an approved cardinalization policy is explicitly supplied.',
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
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: [],
    isDescriptiveOnly: false,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'd1_exaltation_circular_proximity',
    familyId: 'PH-F03',
    dimensionId: 'PH-D02',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D02'],
    label: 'Circular Arc Proximity to Deep Exaltation Degree',
    description:
      'Descriptive-only N03 proximity to classical Parama Uchcha longitude (180 deg horizon) without inventing cardinal dignity multipliers.',
    property: 'integrity',
    scale: {
      scaleType: 'angular_arc',
      unit: 'degrees',
      polarity: 'neutral',
      orientation: 'closer_to_zero_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 180 },
    },
    normalizationMethodId: 'N03',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_PLANET_LONGITUDE'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: [],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'd1_debilitation_circular_proximity',
    familyId: 'PH-F03',
    dimensionId: 'PH-D02',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D02'],
    label: 'Circular Arc Proximity to Deep Debilitation Degree',
    description:
      'Descriptive-only N03 proximity to classical Parama Neecha longitude (180 deg horizon).',
    property: 'integrity',
    scale: {
      scaleType: 'angular_arc',
      unit: 'degrees',
      polarity: 'neutral',
      orientation: 'closer_to_zero_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 180 },
    },
    normalizationMethodId: 'N03',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_PLANET_LONGITUDE'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: [],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'd1_nakshatra_boundary_proximity',
    familyId: 'PH-F03',
    dimensionId: 'PH-D02',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D02'],
    label: 'Nakshatra Boundary & Sandhi Arc Proximity',
    description:
      'Descriptive-only N03 proximity to nearest Nakshatra boundary (half-span 6.6667 deg), complementing Gandanta & Rashi Sandhi tracking.',
    property: 'integrity',
    scale: {
      scaleType: 'angular_arc',
      unit: 'degrees',
      polarity: 'neutral',
      orientation: 'closer_to_zero_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 6.666667 },
    },
    normalizationMethodId: 'N03',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_NAKSHATRA_PADA'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: ['birth_time_boundary_sensitivity'],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'd1_gandanta_sandhi_junction',
    familyId: 'PH-F03',
    dimensionId: 'PH-D02',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D02'],
    label: 'Gandanta & Rashi-Nakshatra Junction Qualification',
    description:
      'Three-valued qualification checking Water-Fire Gandanta or early/late sign-boundary occupation without cardinalizing boundary sensitivity.',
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
    observationCodes: ['MODIFIER_GANDANTA_JUNCTION', 'VEDIC_PLANET_OPERATING_CONDITIONS'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'operating_condition',
    overlapGroup: null,
    includedInQ01ImdDimensions: false,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: ['birth_time_boundary_sensitivity'],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },

  // --------------------------------------------------------------------------
  // PH-F04: Operating Condition, Combustion Margins & Kinematics (PH-D03)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'combustion_threshold_margin_descriptive',
    familyId: 'PH-F04',
    dimensionId: 'PH-D03',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03'],
    label: 'Surya Siddhanta Combustion Threshold Margin (M = T - d)',
    description:
      'Descriptive threshold margin M = T - d normalized over half-span T (positive when d <= T, negative when d > T). Excluded for Sun; Moon uses lunar-phase context.',
    property: 'stability',
    scale: {
      scaleType: 'signed_balance',
      unit: 'threshold_margin_normalized_T',
      polarity: 'bidirectional_signed',
      orientation: 'signed_polarity_preserved',
      isCardinalized: false,
      bounds: { min: -1, max: 1 },
    },
    normalizationMethodId: 'N02',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['MODIFIER_COMBUSTION_ASTA', 'VEDIC_PLANET_OPERATING_CONDITIONS'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'operating_condition',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: ['Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'],
    excludedSubjects: SUN_AND_NON_PLANETS_EXCLUDED,
    sensitivityTags: ['retrograde_combustion_orb_variation'],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'combustion_qualification_state',
    familyId: 'PH-F04',
    dimensionId: 'PH-D03',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03'],
    label: 'Solar Combustion Three-Valued Qualification',
    description:
      'Three-valued combustion existence check strictly excluding Sun and avoiding arbitrary combustion penalty curves.',
    property: 'stability',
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
    observationCodes: ['MODIFIER_COMBUSTION_ASTA', 'VEDIC_PLANET_OPERATING_CONDITIONS'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'operating_condition',
    overlapGroup: null,
    includedInQ01ImdDimensions: false,
    applicableSubjects: ['Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'],
    excludedSubjects: SUN_AND_NON_PLANETS_EXCLUDED,
    sensitivityTags: [],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'retrogression_motion_state',
    familyId: 'PH-F04',
    dimensionId: 'PH-D03',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03'],
    label: 'Tara-Graha Retrogression & Motion State (Non-Scalar)',
    description:
      'Tracks direct/retrograde/stationary kinematics strictly non-scalarly (forbids universal retrograde bonus or penalty) and flags overlap with Cheshta Bala.',
    property: 'stability',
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
    observationCodes: ['VEDIC_PLANET_OPERATING_CONDITIONS', 'ASTRONOMICAL_BODY_TELEMETRY'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'operating_condition',
    overlapGroup: 'cheshta_retrograde_overlap',
    includedInQ01ImdDimensions: false,
    applicableSubjects: Q02_TARA_GRAHAS,
    excludedSubjects: NON_TARA_EXCLUDED,
    sensitivityTags: ['non_scalar_retrogression_policy'],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'graha_yuddha_tara_state',
    familyId: 'PH-F04',
    dimensionId: 'PH-D03',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03'],
    label: 'Graha Yuddha (Tara-Graha Planetary War) State',
    description:
      'Strictly Tara-Graha planetary war status preserving winner/loser/undetermined without duplicating Shadbala Kala Yuddha Bala.',
    property: 'stability',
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
    observationCodes: ['MODIFIER_GRAHA_YUDDHA', 'VEDIC_PLANET_OPERATING_CONDITIONS'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'operating_condition',
    overlapGroup: 'kala_yuddha_bala_overlap',
    includedInQ01ImdDimensions: false,
    applicableSubjects: Q02_TARA_GRAHAS,
    excludedSubjects: NON_TARA_EXCLUDED,
    sensitivityTags: [],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'avastha_operating_category',
    familyId: 'PH-F04',
    dimensionId: 'PH-D03',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03'],
    label: 'Classical Baladi / Jagradadi / Deeptadi Avastha Category',
    description:
      'Strictly categorical and provisional Avastha operating condition record with isCardinalized=false and zero invented numerical scores.',
    property: 'stability',
    scale: {
      scaleType: 'ordinal',
      unit: 'avastha_categorical_provisional',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
    },
    normalizationMethodId: 'N04',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_ADVANCED_AVASTHAS'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'operating_condition',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: ['provisional_avastha_convention'],
    isDescriptiveOnly: true,
    provisionalByConvention: true,
    empiricalStatus: 'not_validated',
  },

  // --------------------------------------------------------------------------
  // PH-F05: Dependency & Relational Integrity (PH-D04 / resilience)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'relational_channel_support_vs_constraint',
    familyId: 'PH-F05',
    dimensionId: 'PH-D04',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D04'],
    label: 'Panchadha Maitri Sign-Dispositor Support Balance',
    description:
      'Qualified sign dispositor Panchadha Maitri signed balance [-1, +1] kept strictly distinct from Tarjan SCC recursive PHI and Stage 10 dependability.',
    property: 'resilience',
    scale: {
      scaleType: 'signed_balance',
      unit: 'maitri_centered_0',
      polarity: 'bidirectional_signed',
      orientation: 'signed_polarity_preserved',
      isCardinalized: false,
      bounds: { min: -1, max: 1 },
    },
    normalizationMethodId: 'N02',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['PANCHADHA_MAITRI_PAIR', 'VEDIC_D1_DISPOSITOR_DEPENDENCY'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: ['Ascendant'],
    sensitivityTags: ['tarjan_scc_non_recursive_guard'],
    isDescriptiveOnly: false,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'dispositor_dependency_chain_integrity',
    familyId: 'PH-F05',
    dimensionId: 'PH-D04',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D04'],
    label: 'First-Order Dispositor & Tarjan SCC Cycle Qualification',
    description:
      'Qualified first-order sign/nakshatra dispositor & Tarjan SCC cyclic non-recursion status without recursive PHI or intrinsic*dispositor shortcuts.',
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
    observationCodes: ['VEDIC_D1_DISPOSITOR_DEPENDENCY', 'VEDIC_NAKSHATRA_PADA'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: false,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: ['Ascendant'],
    sensitivityTags: ['tarjan_scc_non_recursive_guard'],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'dependency_channel_pathway_score',
    familyId: 'PH-F05',
    dimensionId: 'PH-D04',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D04'],
    label: 'Compatible Numeric Dependency Channel Support Ratio',
    description:
      'Used strictly for Q01 A03/A04/A05 dependency aggregation verification when compatible numeric dependency channel magnitudes exist.',
    property: 'resilience',
    scale: {
      scaleType: 'ratio',
      unit: 'compatible_pathway_ratio',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 1 },
    },
    normalizationMethodId: 'N01',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_D1_DISPOSITOR_DEPENDENCY'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'general',
    overlapGroup: null,
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: ['Ascendant'],
    sensitivityTags: [],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },

  // --------------------------------------------------------------------------
  // PH-F06: Divisional Condition & D1/D9 Contrasts (PH-D05 / integrity)
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'd9_navamsa_dignity_ordinal',
    familyId: 'PH-F06',
    dimensionId: 'PH-D05',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D05'],
    label: 'D9 Navamsa Dignity Ordinal Rank (Non-Cardinal)',
    description:
      'Preserves D9 Navamsa sign condition strictly ordinally (isCardinalized=false) alongside D1-D9 contrast classification without automatic D1 cancellation.',
    property: 'integrity',
    scale: {
      scaleType: 'ordinal',
      unit: 'vedic_d9_dignity_rank',
      polarity: 'neutral',
      orientation: 'non_directional',
      isCardinalized: false,
    },
    normalizationMethodId: 'N04',
    requiredFrame: 'vedic_lahiri',
    temporalScope: 'natal_invariant',
    observationCodes: ['VEDIC_VARGA_PLACEMENT'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'dignity',
    overlapGroup: 'cross_varga_vimshopaka_overlap',
    includedInQ01ImdDimensions: true,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: ['Ascendant'],
    sensitivityTags: ['birth_time_d9_boundary_sensitivity'],
    isDescriptiveOnly: false,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'd1_d9_varga_condition_profile',
    familyId: 'PH-F06',
    dimensionId: 'PH-D05',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D05'],
    label: 'D1/D9 Divisional Condition & Vargottama Sign Continuity Profile',
    description:
      'Preserves exact 6-class D1/D9 contrast and Vargottama sign continuity without auto-boost or universal Varga weights.',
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
    observationCodes: ['VEDIC_VARGA_PLACEMENT', 'MODIFIER_VARGOTTAMA'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'dignity',
    overlapGroup: 'cross_varga_vimshopaka_overlap',
    includedInQ01ImdDimensions: false,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: ['Ascendant'],
    sensitivityTags: ['birth_time_d9_boundary_sensitivity', 'cross_varga_vimshopaka_overlap'],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'saptavargaja_cross_varga_condition',
    familyId: 'PH-F06',
    dimensionId: 'PH-D05',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D05'],
    label: 'Saptavargaja / Multi-Varga Overlap-Guarded Condition',
    description:
      'Tracks multi-Varga placements under cross_varga_vimshopaka_overlap lineage so Saptavargaja / Vimshopaka / D9 placements never double-count.',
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
    observationCodes: ['VEDIC_VARGA_PLACEMENT', 'VIMSHOPAKA_BALA_SCHEME'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'dignity',
    overlapGroup: 'cross_varga_vimshopaka_overlap',
    includedInQ01ImdDimensions: false,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: ['Ascendant'],
    sensitivityTags: ['cross_varga_vimshopaka_overlap'],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },

  // --------------------------------------------------------------------------
  // PH-F07 & PH-F08: Cross-Cutting Planet Policies & K05 Modification State
  // --------------------------------------------------------------------------
  {
    indicatorKey: 'planet_policy_applicability_gate',
    familyId: 'PH-F07',
    dimensionId: 'PH-D03',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03'],
    label: 'Planet-Specific Rule Applicability Qualification',
    description:
      'Enforces Sun, Moon, and Tara Graha applicability policies inside the common 5D model without invented planetary weights.',
    property: 'stability',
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
    observationCodes: ['VEDIC_PLANET_OPERATING_CONDITIONS'],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'operating_condition',
    overlapGroup: null,
    includedInQ01ImdDimensions: false,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: [],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
  {
    indicatorKey: 'k05_pml_modification_residual_state',
    familyId: 'PH-F08',
    dimensionId: 'PH-D03',
    q01DimensionId: Q02_DIMENSION_TO_Q01_DIM_ID['PH-D03'],
    label: 'K05 PML Original -> Modified -> Residual State Tracker',
    description:
      'Tracks idempotent consumption of K05 I01-I14 modifications, I05 cancellation vs I06 compensation separation, and S vs C competing influence channels.',
    property: 'stability',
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
      'MODIFIER_COMBUSTION_ASTA',
      'MODIFIER_GANDANTA_JUNCTION',
      'MODIFIER_GRAHA_YUDDHA',
    ],
    mandatory: false,
    optionalRedistributable: false,
    domainKind: 'operating_condition',
    overlapGroup: null,
    includedInQ01ImdDimensions: false,
    applicableSubjects: Q02_CLASSICAL_PLANETS,
    excludedSubjects: NON_CLASSICAL_EXCLUDED,
    sensitivityTags: [],
    isDescriptiveOnly: true,
    provisionalByConvention: false,
    empiricalStatus: 'not_validated',
  },
]);

export const Q02_INDICATOR_BY_KEY: Readonly<Record<string, Q02IndicatorCatalogEntry>> =
  Object.freeze(
    Object.fromEntries(Q02_INDICATOR_CATALOG.map((entry) => [entry.indicatorKey, entry]))
  );

export function getQ02IndicatorCatalogEntry(
  indicatorKey: string
): Q02IndicatorCatalogEntry | undefined {
  return Q02_INDICATOR_BY_KEY[indicatorKey];
}

export function listQ02IndicatorsByFamily(
  familyId: Q02IndicatorFamilyId
): Q02IndicatorCatalogEntry[] {
  return Q02_INDICATOR_CATALOG.filter((entry) => entry.familyId === familyId);
}

export function listQ02IndicatorsByDimension(
  dimensionId: Q02DimensionId
): Q02IndicatorCatalogEntry[] {
  return Q02_INDICATOR_CATALOG.filter((entry) => entry.dimensionId === dimensionId);
}

export function isQ02IndicatorApplicableToSubject(
  indicatorKey: string,
  subject: PlanetaryStateSubjectName
): boolean {
  const entry = getQ02IndicatorCatalogEntry(indicatorKey);
  if (!entry) return false;
  if (entry.excludedSubjects.includes(subject)) return false;
  return entry.applicableSubjects.includes(subject);
}

// ============================================================================
// 2. Q02 Classical Seven PHI IndexDefinition (IMD) Builder & Registration
// ============================================================================

const Q02_DIMENSION_LABELS: Readonly<Record<Q02DimensionId, string>> = Object.freeze({
  'PH-D01': 'PH-D01 Intrinsic Quantitative Capacity',
  'PH-D02': 'PH-D02 Positional Integrity & Coordinate Preservation',
  'PH-D03': 'PH-D03 Operating Condition & Kinematics',
  'PH-D04': 'PH-D04 Dependency & Relational Integrity',
  'PH-D05': 'PH-D05 Divisional Condition & D1/D9 Profiles',
});

function toQ01IndicatorSpec(entry: Q02IndicatorCatalogEntry): Q01IndicatorSpec {
  if (entry.normalizationMethodId === 'k05_three_valued_qualification') {
    throw new Error(
      `Q02 indicator "${entry.indicatorKey}" uses k05_three_valued_qualification and cannot be promoted into Q01IndicatorSpec.`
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

function buildQ02Dimensions(): Q01DimensionDefinition[] {
  return Q02_DIMENSION_IDS.map((dimId) => {
    const dimEntries = Q02_INDICATOR_CATALOG.filter(
      (entry) => entry.dimensionId === dimId && entry.includedInQ01ImdDimensions
    );
    return {
      dimensionId: Q02_DIMENSION_TO_Q01_DIM_ID[dimId],
      label: Q02_DIMENSION_LABELS[dimId],
      property: Q02_DIMENSION_TO_Q01_PROPERTY[dimId],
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

export const Q02_CLASSICAL_PHI_IMD: Readonly<IndexDefinition> = Object.freeze<IndexDefinition>({
  schemaVersion: Q01_IMD_SCHEMA_VERSION,
  indexId: Q02_PHI_IMD_ID,
  name: 'Q02 Classical Seven Planetary Health Vector (PHI)',
  version: '1.0.0',
  description: `Five-dimensional non-composite Planetary Health vector H(p) = [${Q02_DIMENSION_IDS.map(
    (d) => Q02_DIMENSION_ID_TO_KEY[d]
  ).join(', ')}] for classical planets Sun through Saturn.`,
  targetScope: 'planet',
  isSyntheticFixture: false,
  usagePolicyTier: 'analytical',
  modelClass: 'established_classical_calculation',
  allowedFrames: ['vedic_lahiri'],
  temporalScope: 'natal_invariant',
  allowCrossFrameContract: null,
  allowProvisionalEvidence: true,
  strictNonProvisional: false,
  dimensions: buildQ02Dimensions(),
  topLevelAggregationMethodId: 'A08',
  topLevelWeightingPolicyId: null,
  topLevelWeights: null,
  compositeAggregationAuthorized: false,
  nonCompositeReason:
    'No production composite PHI weights or cardinalization policies are approved (PHL21, PH-A23).',
  empiricalStatus: 'not_validated',
});

let q02RegistryInitialized = false;

export function ensureQ02RegistryRegistered(): Readonly<IndexDefinition> {
  if (!q02RegistryInitialized) {
    validateQ01IndexDefinition(Q02_CLASSICAL_PHI_IMD);
    registerQ01IndexDefinition(Q02_CLASSICAL_PHI_IMD);
    q02RegistryInitialized = true;
  }
  return Q02_CLASSICAL_PHI_IMD;
}

// ============================================================================
// 3. Registered Residual Attenuation Models (PH-F08 — Requires Explicit Approved m)
// ============================================================================

export const Q02_REGISTERED_ATTENUATION_MODELS: Readonly<
  Record<string, Q02RegisteredAttenuationModelSpec>
> = Object.freeze({
  candidate_attenuation_factor: Object.freeze({
    modelId: 'candidate_attenuation_factor',
    label: 'Registered Linear Residual Attenuation Model: Residual = Original * (1 - m)',
    formulaSummary: 'Residual = Original * (1 - m), requires explicit m in [0, 1] on compatible scale',
    requiresExplicitRegisteredM: true,
    validMRange: Object.freeze({ min: 0, max: 1 }),
    defaultUnapprovedM: null,
    calibrationStatus: 'uncalibrated_synthetic_only',
    applicableToProperties: Object.freeze([
      'capacity',
      'integrity',
      'stability',
      'resilience',
    ] as const),
    empiricalStatus: 'not_validated',
  }),
});

export function getQ02RegisteredAttenuationModel(
  modelId: string
): Q02RegisteredAttenuationModelSpec | undefined {
  return Q02_REGISTERED_ATTENUATION_MODELS[modelId];
}

export function listQ02RegisteredAttenuationModels(): readonly Q02RegisteredAttenuationModelSpec[] {
  return Object.freeze(Object.values(Q02_REGISTERED_ATTENUATION_MODELS));
}

// Validate & register at load time (preserves QL01 catalog counts while registering Q02 IMD cleanly)
ensureQ02RegistryRegistered();
