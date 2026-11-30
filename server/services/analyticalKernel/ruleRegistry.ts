/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K02 Analytical Rule & Math Model Registry
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Enforces explicit registration, classical/astronomical citations, applicability boundaries,
 * mathematical model specifications, and zero unregistered/ad-hoc rule execution.
 */

import {
  ANALYTICAL_RULE_REGISTRY_VERSION,
  PLANETARY_STATE_SUBJECTS,
  UnregisteredMathModelError,
  UnregisteredRuleError,
  type AnalyticalRuleDefinition,
  type AnalyticalRuleRegistrySnapshot,
  type PlanetaryStateSubjectName,
} from './types';
import { exportR04RuleRegistrySnapshot } from './r04AuthorityRegistry';
import {
  CANONICAL_STRENGTH_MATH_MODEL_IDS,
  CanonicalStrengthMathError,
  directedCircularArcDeg,
  normalizeAngle360,
  rupaToVirupa,
  shortestCircularArcDeg,
  virupaToRupa,
} from '../v2Engine/canonicalStrength/mathematicalPrimitives';

export { UnregisteredMathModelError, UnregisteredRuleError };

const CLASSICAL_SEVEN: PlanetaryStateSubjectName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

const ALL_NINE_GRAHAS: PlanetaryStateSubjectName[] = [
  ...CLASSICAL_SEVEN,
  'Rahu',
  'Ketu',
];

const SUN_EXCLUDED_CLASSICAL_PLANETS: PlanetaryStateSubjectName[] = [
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

const TARA_GRAHAS: PlanetaryStateSubjectName[] = [
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

const NODES_ONLY: PlanetaryStateSubjectName[] = ['Rahu', 'Ketu'];
const ASCENDANT_ONLY: PlanetaryStateSubjectName[] = ['Ascendant'];
const ALL_TEN: PlanetaryStateSubjectName[] = [...PLANETARY_STATE_SUBJECTS];

export const BPHS_SHADBALA_MIN_RUPAS: Readonly<Record<string, number>> = Object.freeze({
  Sun: 6.5,
  Moon: 6.0,
  Mars: 5.0,
  Mercury: 7.0,
  Jupiter: 6.5,
  Venus: 5.5,
  Saturn: 5.0,
});

function deepFreeze<T>(obj: T): Readonly<T> {
  if (obj && typeof obj === 'object' && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const val of Object.values(obj as Record<string, unknown>)) {
      deepFreeze(val);
    }
  }
  return obj;
}

const RAW_K02_RULES: AnalyticalRuleDefinition[] = [
  {
    ruleId: 'K02_CAPACITY_SHADBALA_RUPA_RATIO',
    version: '1.0.0',
    title: 'Shadbala Total Rupas to Classical BPHS Minimum Threshold Ratio',
    layer: 'K02',
    tradition: 'vedic_parashari',
    targetDimension: 'capacity',
    targetScope: 'classical_seven_planets',
    applicableSubjects: [...CLASSICAL_SEVEN],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['SHADBALA_MAJOR_SIX_BALA'],
    optionalObservationCodes: [
      'SHADBALA_SUBCOMPONENT_BUCKET',
      'CANONICAL_SHADBALA_STRENGTH',
      'CANONICAL_SHADBALA_FAMILY',
    ],
    citation: {
      sourceType: 'classical',
      referenceCode: 'BPHS_CH27_SHADBALA_MINIMUMS',
      text: 'Brihat Parashara Hora Shastra Ch. 27 (Shadbala Minimum Rupa Thresholds: Sun 6.5, Moon 6.0, Mars 5.0, Mercury 7.0, Jupiter 6.5, Venus 5.5, Saturn 5.0)',
    },
    applicabilityBoundaries: [
      'Strictly applicable ONLY to the 7 classical luminaries and tara grahas (Sun..Saturn).',
      'Strictly NOT applicable to Rahu, Ketu, or Ascendant — never fabricate or extrapolate Shadbala for nodes or Lagna.',
      'Subcomponents (Sthana/Dig/Kala/Chesta/Naisargika/Drik) share partial mathematical overlap with Total Rupas and must not be double-counted.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy:
      'Use SHADBALA_MAJOR_SIX_BALA total_rupas as primary ratio input; mark subcomponents as partial_mathematical_overlap.',
    excludedK03ToK08Concerns: [
      'House lordship authority (K03)',
      'Dasha phala / Gochar modulation (K06)',
      'Proprietary composite PHI weighting',
    ],
    mathModel: {
      modelId: 'shadbala_bphs_rupa_ratio',
      modelType: 'threshold_ratio',
      inputUnit: 'rupas',
      outputUnit: 'bphs_threshold_ratio',
      parameters: {
        minimumRupasByPlanet: { ...BPHS_SHADBALA_MIN_RUPAS },
        sufficientThresholdRatio: 1.0,
        highThresholdRatio: 1.25,
        deficientThresholdRatio: 0.85,
      },
      normalizationBounds: { min: 0, max: 3.0 },
      nullOrZeroBehavior:
        'If total_rupas is null, non-finite, or <= 0, return invalid/blocked_missing_inputs rather than fabricating a default ratio.',
      formulaSummary: 'ratio = clamp(total_rupas / bphs_min_rupas(planet), 0, 3.0)',
    },
  },
  {
    ruleId: 'K02_CAPACITY_BAV_STRENGTH',
    version: '1.0.0',
    title: 'Bhinnashtakavarga (BAV) Natal Sign Bindu Deviation from Midpoint 4',
    layer: 'K02',
    tradition: 'vedic_ashtakavarga',
    targetDimension: 'capacity',
    targetScope: 'classical_seven_planets',
    applicableSubjects: [...CLASSICAL_SEVEN],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['ASHTAKAVARGA_BHINNA_BAV'],
    optionalObservationCodes: ['ASHTAKAVARGA_PRASTARA', 'ASHTAKAVARGA_SHODHANA_PINDA'],
    citation: {
      sourceType: 'classical',
      referenceCode: 'BPHS_ASHTAKAVARGA_BAV',
      text: 'Brihat Parashara Hora Shastra Ashtakavarga Adhyaya (0-8 Bindu Scale; 4 Bindus Neutral Midpoint)',
    },
    applicabilityBoundaries: [
      'Strictly applicable ONLY to the 7 classical planets (Sun..Saturn) in their natal D1 sign.',
      'Rahu, Ketu, and Ascendant do not possess standard Parashari BAV tables.',
      'Prastara rows and Shodhana Pindas overlap mathematically with BAV bindus and must be tracked without double-counting.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy:
      'Use ASHTAKAVARGA_BHINNA_BAV natal sign bindus as primary signal; link Prastara/SAV/Pinda via partial_mathematical_overlap.',
    excludedK03ToK08Concerns: [
      'Transit Kakshya / Gochar bindu triggering (K06/K09)',
      'Contextual house authority & relational signification weighting (K03/K04)',
    ],
    mathModel: {
      modelId: 'bav_midpoint_4_deviation',
      modelType: 'bounded_linear_deviation',
      inputUnit: 'bindus',
      outputUnit: 'normalized_deviation',
      parameters: {
        minBindus: 0,
        maxBindus: 8,
        neutralMidpoint: 4,
      },
      normalizationBounds: { min: -1, max: 1 },
      nullOrZeroBehavior:
        '0 bindus is mathematically valid (-1.0 deviation); null or non-finite returns invalid/missing.',
      formulaSummary: 'deviation = clamp((bindus - 4) / 4, -1, 1)',
    },
  },
  {
    ruleId: 'K02_CAPACITY_VIMSHOPAKA_TIER',
    version: '1.0.0',
    title: 'Vimshopaka Bala 20-Point Divisional Strength Ratio & Classical Tier',
    layer: 'K02',
    tradition: 'vedic_parashari',
    targetDimension: 'capacity',
    targetScope: 'classical_seven_planets',
    applicableSubjects: [...CLASSICAL_SEVEN],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VIMSHOPAKA_BALA_SCHEME'],
    optionalObservationCodes: [],
    citation: {
      sourceType: 'classical',
      referenceCode: 'BPHS_CH7_VIMSHOPAKA',
      text: 'Brihat Parashara Hora Shastra Varga Vimshopaka Bala (20-Point Scale; Shodashvarga / Dashavarga / Shadvarga / Saptavarga)',
    },
    applicabilityBoundaries: [
      'Prefer Shodashvarga scheme when multiple Vimshopaka schemes are present to prevent cross-scheme double-counting.',
      'Applicable cleanly to the 7 classical planets.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy:
      'Treat multiple Vimshopaka schemes (Shadvarga, Saptavarga, Dashavarga, Shodashvarga) as partial_mathematical_overlap; select Shodashvarga > Dashavarga > Saptavarga > Shadvarga as representative.',
    excludedK03ToK08Concerns: [
      'Contextual evidence authority adjudication (K03) and relational dispositor synthesis (K04)',
    ],
    mathModel: {
      modelId: 'vimshopaka_20_ratio_tier',
      modelType: 'threshold_ratio',
      inputUnit: 'vimshopaka_20',
      outputUnit: 'ratio_0_to_1',
      parameters: {
        maxScore: 20,
        atiPoornaThreshold: 18,
        poornaThreshold: 15,
        madhyamaThreshold: 10,
        heenThreshold: 5,
      },
      normalizationBounds: { min: 0, max: 1 },
      nullOrZeroBehavior: 'Null or negative scores return invalid/missing.',
      formulaSummary: 'ratio = clamp(score / 20, 0, 1)',
    },
  },
  {
    ruleId: 'K02_CAPACITY_ISHTA_KASHTA_BALANCE',
    version: '1.0.0',
    title: 'Ishta Phala vs Kashta Phala Qualitative Capacity Balance',
    layer: 'K02',
    tradition: 'vedic_parashari',
    targetDimension: 'capacity',
    targetScope: 'classical_seven_planets',
    applicableSubjects: [...CLASSICAL_SEVEN],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['ISHTA_KASHTA_PHALA'],
    optionalObservationCodes: ['CANONICAL_ISHTA_KASHTA_PHALA'],
    citation: {
      sourceType: 'classical',
      referenceCode: 'BPHS_CH27_ISHTA_KASHTA',
      text: 'Brihat Parashara Hora Shastra Ch. 27 (Ishta Phala & Kashta Phala from Uccha & Chesta Bala, 0-60 Virupas)',
    },
    applicabilityBoundaries: [
      'Strictly applicable ONLY to the 7 classical planets.',
      'Derived from Uchcha + Chesta Bala; overlaps with Shadbala Sthana/Chesta components.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy:
      'Mark overlap with Shadbala; express balance ratio in [-1, 1] without adding arbitrary bonus points.',
    excludedK03ToK08Concerns: [
      'Dasha beneficence manifestation (K06)',
    ],
    mathModel: {
      modelId: 'ishta_kashta_net_balance',
      modelType: 'multi_component_index',
      inputUnit: 'virupas_0_to_60',
      outputUnit: 'balance_ratio',
      parameters: {
        maxVirupas: 60,
        balancedBand: 3,
      },
      normalizationBounds: { min: -1, max: 1 },
      nullOrZeroBehavior:
        'If either ishta or kashta is missing, return invalid/missing; if both are 0, return 0 balanced.',
      formulaSummary: 'balance = clamp((ishta - kashta) / 60, -1, 1)',
    },
  },
  {
    ruleId: 'K02_INTEGRITY_D1_DIGNITY',
    version: '1.0.0',
    title: 'Vedic D1 Rashi Dignity Classification',
    layer: 'K02',
    tradition: 'vedic_parashari',
    targetDimension: 'integrity',
    targetScope: 'all_planets_excluding_ascendant',
    applicableSubjects: [...ALL_NINE_GRAHAS],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VEDIC_D1_DIGNITY'],
    optionalObservationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    citation: {
      sourceType: 'classical',
      referenceCode: 'BPHS_PLANETARY_DIGNITIES',
      text: 'Parashari D1 Dignity Hierarchy (Exalted, Moolatrikona, Own Sign, Great Friend, Friend, Neutral, Enemy, Great Enemy, Debilitated)',
    },
    applicabilityBoundaries: [
      'Applicable to 7 classical planets cleanly; for Rahu/Ketu, preserves provider/classical dignity classification with convention caveat.',
      'Does NOT apply any automatic Neecha-Bhanga cancellation in K02 (candidate flags only).',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy: 'Single primary D1 dignity observation per planet in vedic_lahiri.',
    excludedK03ToK08Concerns: [
      'Functional benefic/malefic status by Lagna (K03)',
      'Full Neecha-Bhanga resolution (K05/K07)',
    ],
    mathModel: {
      modelId: 'vedic_d1_dignity_category',
      modelType: 'categorical_lookup',
      inputUnit: 'dignity_label',
      outputUnit: 'bounded_ordinal_index',
      parameters: {
        scaleMin: -1,
        scaleMax: 1,
        categoryMap: {
          exalted: 1.0,
          moolatrikona: 0.85,
          own_sign: 0.75,
          swakshetra: 0.75,
          great_friend: 0.5,
          adhi_mitra: 0.5,
          friend: 0.3,
          mitra: 0.3,
          neutral: 0.0,
          sama: 0.0,
          enemy: -0.35,
          shatru: -0.35,
          great_enemy: -0.65,
          adhi_shatru: -0.65,
          debilitated: -1.0,
          neecha: -1.0,
        },
      },
      normalizationBounds: { min: -1, max: 1 },
      nullOrZeroBehavior: 'Unrecognized or null dignity maps to null ordinal with qualitative label preserved.',
      formulaSummary: 'ordinal = categoryMap[normalize(dignity_label)] ?? null',
    },
  },
  {
    ruleId: 'K02_INTEGRITY_WESTERN_ESSENTIAL_DIGNITY',
    version: '1.0.0',
    title: 'Western Tropical Traditional Essential Dignity Classification',
    layer: 'K02',
    tradition: 'western_traditional',
    targetDimension: 'integrity',
    targetScope: 'all_planets_excluding_ascendant',
    applicableSubjects: [...ALL_NINE_GRAHAS],
    requiredFrames: ['western_tropical'],
    requiredObservationCodes: ['WESTERN_ESSENTIAL_DIGNITY'],
    optionalObservationCodes: ['WESTERN_TROPICAL_PLACEMENT'],
    citation: {
      sourceType: 'classical',
      referenceCode: 'PTOLEMAIC_ESSENTIAL_DIGNITY',
      text: 'Hellenistic & Traditional Western Essential Dignities (Domicile, Exaltation, Triplicity, Term, Face, Peregrine, Detriment, Fall)',
    },
    applicabilityBoundaries: [
      'Strictly isolated to `western_tropical` frame; NEVER merged or averaged with Vedic Lahiri D1 dignity.',
      'Divergences between Western Tropical dignity and Vedic Sidereal dignity are flagged in ConflictOverlay.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy: 'Operate independently inside western_tropical; never collapse with vedic_lahiri.',
    excludedK03ToK08Concerns: [
      'Western accidental dignity by house/sect synthesis (K03/K05)',
    ],
    mathModel: {
      modelId: 'western_essential_dignity_category',
      modelType: 'categorical_lookup',
      inputUnit: 'western_dignity_label',
      outputUnit: 'bounded_ordinal_index',
      parameters: {
        categoryMap: {
          domicile: 0.85,
          rulership: 0.85,
          exaltation: 1.0,
          triplicity: 0.4,
          term: 0.2,
          face: 0.1,
          peregrine: 0.0,
          detriment: -0.75,
          fall: -1.0,
        },
      },
      normalizationBounds: { min: -1, max: 1 },
      nullOrZeroBehavior: 'Unknown or missing Western essential dignity returns null ordinal.',
      formulaSummary: 'ordinal = categoryMap[normalize(western_dignity)] ?? null',
    },
  },
  {
    ruleId: 'K02_INTEGRITY_D9_REINFORCEMENT_AND_VARGOTTAMA',
    version: '1.0.0',
    title: 'D9 Navamsa Reinforcement & Vargottama Coherence Check',
    layer: 'K02',
    tradition: 'vedic_parashari',
    targetDimension: 'integrity',
    targetScope: 'all_planets_excluding_ascendant',
    applicableSubjects: [...ALL_NINE_GRAHAS],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VEDIC_VARGA_PLACEMENT'],
    optionalObservationCodes: ['MODIFIER_VARGOTTAMA', 'VEDIC_PLANET_OPERATING_CONDITIONS'],
    citation: {
      sourceType: 'classical',
      referenceCode: 'BPHS_NAVAMSA_VARGOTTAMA',
      text: 'BPHS Navamsa (D9) Dignity & Vargottama (Identical D1 and D9 Sign)',
    },
    applicabilityBoundaries: [
      'Records D9 sign/dignity and Vargottama coherence alongside D1 without treating D9 strength as automatic cancellation of D1 debilitation or affliction.',
      'D1 vs D9 polarity divergence is recorded in ConflictOverlay for K07 resolution.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy:
      'distinct_analytical_significance relative to D1 longitude/placement; never collapse D1 and D9.',
    excludedK03ToK08Concerns: [
      'Automatic Neecha-Bhanga or affliction cancellation (forbidden in K02; K05/K07)',
      'Contextual evidence authority (K03) and cross-frame relational graph synthesis (K04)',
    ],
    mathModel: {
      modelId: 'd1_d9_reinforcement_qualitative',
      modelType: 'non_scalar_qualitative',
      inputUnit: 'd9_dignity_and_vargottama',
      outputUnit: 'reinforcement_classification',
      parameters: {
        forbidsAutomaticCancellation: true,
      },
      normalizationBounds: null,
      nullOrZeroBehavior: 'If D9 evidence is missing, status is blocked_missing_inputs.',
      formulaSummary: 'qualitative_class in {vargottama, d9_strong, d9_neutral, d9_challenged, d1_d9_divergent}',
    },
  },
  {
    ruleId: 'K02_STABILITY_MOTION_AND_RETROGRESSION',
    version: '1.0.0',
    title: 'Kinematic Motion State & Retrogression (Non-Scalar Cheshta Condition)',
    layer: 'K02',
    tradition: 'astronomical_ephemeris',
    targetDimension: 'stability',
    targetScope: 'all_planets_excluding_ascendant',
    applicableSubjects: [...ALL_NINE_GRAHAS],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VEDIC_PLANET_OPERATING_CONDITIONS'],
    optionalObservationCodes: ['ASTRONOMICAL_BODY_TELEMETRY'],
    citation: {
      sourceType: 'classical',
      referenceCode: 'PHALADEEPIKA_CHESHTA_MOTION',
      text: 'Astronomical Ephemeris Speed & Classical Motion States (Vakra/Retrograde, Anuvakra, Atichara, Stambhi/Stationary, Sama/Direct); excludes universal scalar bonus/penalty.',
    },
    applicabilityBoundaries: [
      'Sun and Moon never turn retrograde; Rahu and Ketu are mean-retrograde by astronomical definition.',
      'CRITICAL GUARD: Retrogression is classified qualitatively and logged in ModificationOverlay — NEVER assign a universal bonus or universal penalty.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy: 'Combine kinematic speed from astronomical_telemetry with vedic operating condition flags.',
    excludedK03ToK08Concerns: [
      'Retrograde functional reversal / Cheshta yoga effects (K05/K07)',
    ],
    mathModel: {
      modelId: 'kinematic_motion_taxonomy',
      modelType: 'non_scalar_qualitative',
      inputUnit: 'deg_per_day_and_flags',
      outputUnit: 'motion_state_category',
      parameters: {
        stationarySpeedThresholdDegPerDay: 0.05,
        forbidsUniversalRetrogradeBonus: true,
      },
      normalizationBounds: null,
      nullOrZeroBehavior: 'When speed is null, classify strictly from boolean is_retrograde flag without fabricating velocity.',
      formulaSummary: 'stationary(|speed| <= 0.05) | retrograde(is_retrograde) | direct',
    },
  },
  {
    ruleId: 'K02_VULNERABILITY_COMBUSTION_ASTA',
    version: '1.0.0',
    title: 'Surya Siddhanta Combustion (Asta) Orb & Proximity Gate',
    layer: 'K02',
    tradition: 'surya_siddhanta',
    targetDimension: 'vulnerability',
    targetScope: 'sun_excluded_planets',
    applicableSubjects: [...SUN_EXCLUDED_CLASSICAL_PLANETS],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VEDIC_PLANET_OPERATING_CONDITIONS'],
    optionalObservationCodes: ['MODIFIER_COMBUSTION_ASTA'],
    citation: {
      sourceType: 'classical',
      referenceCode: 'SURYA_SIDDHANTA_ASTA_ORBS',
      text: 'Surya Siddhanta Planetary Combustion (Asta) Angular Separation from Sun',
    },
    applicabilityBoundaries: [
      'Strictly NOT applicable to Sun (self), Rahu, Ketu (lunar nodes do not undergo classical Asta combustion), or Ascendant.',
      'Combustion when retrograde or in own sign is flagged as a candidate condition for K05/K07 without premature cancellation.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy: 'Link MODIFIER_COMBUSTION_ASTA with VEDIC_PLANET_OPERATING_CONDITIONS without double-counting.',
    excludedK03ToK08Concerns: [
      'Domain-specific combustion mitigation by benefic aspect (K05/K07)',
    ],
    mathModel: {
      modelId: 'surya_siddhanta_combustion_orb_ratio',
      modelType: 'binary_or_orb_gate',
      inputUnit: 'degrees_from_sun',
      outputUnit: 'orb_penetration_ratio',
      parameters: {
        deepCombustionThresholdRatio: 0.35,
      },
      normalizationBounds: { min: 0, max: 1 },
      nullOrZeroBehavior:
        'When is_combust is false, returns 0 (not combust). When true and orb/separation valid, returns clamp(1 - separation/orb, 0, 1).',
      formulaSummary: 'if (!is_combust) 0 else clamp(1 - (sun_separation_deg / combustion_orb_deg), 0, 1)',
    },
  },
  {
    ruleId: 'K02_VULNERABILITY_GRAHA_YUDDHA',
    version: '1.0.0',
    title: 'Surya Siddhanta Planetary War (Graha Yuddha) < 1° Proximity Gate',
    layer: 'K02',
    tradition: 'surya_siddhanta',
    targetDimension: 'vulnerability',
    targetScope: 'tara_graha_only',
    applicableSubjects: [...TARA_GRAHAS],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VEDIC_PLANET_OPERATING_CONDITIONS'],
    optionalObservationCodes: ['MODIFIER_GRAHA_YUDDHA'],
    citation: {
      sourceType: 'classical',
      referenceCode: 'SURYA_SIDDHANTA_GRAHA_YUDDHA',
      text: 'Surya Siddhanta Graha Yuddha (Tara Grahas within 1° ecliptic longitude; northernmost ecliptic latitude / brightness basis)',
    },
    applicabilityBoundaries: [
      'Strictly restricted to Tara Grahas (Mars, Mercury, Jupiter, Venus, Saturn).',
      'Sun, Moon, Rahu, Ketu, and Ascendant NEVER participate in Graha Yuddha.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy: 'Reference MODIFIER_GRAHA_YUDDHA pair once per subject.',
    excludedK03ToK08Concerns: [
      'Contextual authority gating (K03), relational graph propagation (K04), and interaction resolution (K05)',
    ],
    mathModel: {
      modelId: 'surya_siddhanta_graha_yuddha_gate',
      modelType: 'binary_or_orb_gate',
      inputUnit: 'boolean_and_role',
      outputUnit: 'war_status_indicator',
      parameters: {
        maxSeparationDeg: 1.0,
      },
      normalizationBounds: { min: -1, max: 1 },
      nullOrZeroBehavior: 'If in_graha_yuddha is false, returns 0 (inactive).',
      formulaSummary: 'inactive=0; winner=+0.5; loser=-1.0; undetermined=-0.25',
    },
  },
  {
    ruleId: 'K02_VULNERABILITY_GANDANTA_AND_SANDHI',
    version: '1.0.0',
    title: 'Gandanta & Rashi Sandhi Boundary Vulnerability Check',
    layer: 'K02',
    tradition: 'vedic_parashari',
    targetDimension: 'vulnerability',
    targetScope: 'all_ten_subjects',
    applicableSubjects: [...ALL_TEN],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VEDIC_D1_PLANET_LONGITUDE'],
    optionalObservationCodes: ['MODIFIER_GANDANTA_JUNCTION', 'VEDIC_PLANET_OPERATING_CONDITIONS'],
    citation: {
      sourceType: 'classical',
      referenceCode: 'BPHS_GANDANTA_AND_RASHI_SANDHI',
      text: 'BPHS Water-Fire Gandanta Junctions (Cancer/Leo, Scorpio/Sagittarius, Pisces/Aries) & Rashi Sandhi (<= 1.0° from sign cusp)',
    },
    applicabilityBoundaries: [
      'Applies to all 10 subjects (9 grahas + Ascendant) using Sidereal D1 degree_in_sign.',
      'Flags birthTimeSensitive & sandhiOrBoundaryRisk in ReliabilityOverlay.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy: 'Single boundary assessment combining Gandanta flag and <= 1.0° Sandhi proximity.',
    excludedK03ToK08Concerns: [
      'Navamsa/rectification judgment (beyond boundary risk alert)',
    ],
    mathModel: {
      modelId: 'gandanta_sandhi_boundary_gate',
      modelType: 'binary_or_orb_gate',
      inputUnit: 'degree_in_sign',
      outputUnit: 'boundary_risk_index',
      parameters: {
        sandhiMarginDeg: 1.0,
        signSpanDeg: 30.0,
      },
      normalizationBounds: { min: 0, max: 1 },
      nullOrZeroBehavior: 'Null degree_in_sign returns invalid/missing unless is_gandanta flag is explicitly provided.',
      formulaSummary: 'edgeDist = min(deg, 30 - deg); risk = is_gandanta ? 1.0 : edgeDist <= 1.0 ? 1 - edgeDist : 0',
    },
  },
  {
    ruleId: 'K02_AUTONOMY_DISPOSITOR_DEPENDENCY',
    version: '1.0.0',
    title: 'D1 Dispositor Dependency, Self-Disposited Autonomy & Parivartana Links',
    layer: 'K02',
    tradition: 'vedic_parashari',
    targetDimension: 'autonomy',
    targetScope: 'all_planets_excluding_ascendant',
    applicableSubjects: [...ALL_NINE_GRAHAS],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VEDIC_D1_DISPOSITOR_DEPENDENCY'],
    optionalObservationCodes: ['PARIVARTANA_MUTUAL_EXCHANGE'],
    citation: {
      sourceType: 'classical',
      referenceCode: 'PARASHARI_DISPOSITOR_AUTONOMY',
      text: 'Parashari Dispositor Chain Dependency, Swakshetra Self-Dispositor & Mutual Exchange (Parivartana)',
    },
    applicabilityBoundaries: [
      'Evaluates structural dependency on sign dispositor without assessing house-lordship beneficence/maleficence (K03).',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy: 'Preserve distinct D1 and D9 Parivartana tags.',
    excludedK03ToK08Concerns: [
      'Kendra/Trikona/Dusthana Parivartana fruitfulness (K03/K05)',
    ],
    mathModel: {
      modelId: 'dispositor_chain_autonomy_lookup',
      modelType: 'categorical_lookup',
      inputUnit: 'termination_and_exchange_flags',
      outputUnit: 'autonomy_class_index',
      parameters: {
        categoryMap: {
          self_disposited: 1.0,
          final_dispositor: 1.0,
          parivartana_cycle: 0.75,
          mutual_exchange: 0.75,
          cycle: 0.5,
          terminated_in_self_dispositor: 0.5,
          chained: 0.25,
        },
      },
      normalizationBounds: { min: 0, max: 1 },
      nullOrZeroBehavior: 'Missing dispositor evidence yields blocked_missing_inputs.',
      formulaSummary: 'autonomy = is_self_disposited ? 1.0 : categoryMap[termination_type] ?? 0.25',
    },
  },
  {
    ruleId: 'K02_FOOTPRINT_CROSS_FRAME_PRESENCE',
    version: '1.0.0',
    title: 'Cross-Frame Presence & Divergence Audit (Vedic D1 / Chalit / KP / Western)',
    layer: 'K02',
    tradition: 'cross_tradition_governance',
    targetDimension: 'influenceFootprint',
    targetScope: 'all_ten_subjects',
    applicableSubjects: [...ALL_TEN],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    optionalObservationCodes: [
      'VEDIC_D1_ASCENDANT_SIGN',
      'BHAVA_CHALIT_HOUSE_PLACEMENT',
      'KP_PLACIDUS_HOUSE_PLACEMENT',
      'KP_PLANET_SUB_LORDS',
      'WESTERN_TROPICAL_PLACEMENT',
    ],
    citation: {
      sourceType: 'proprietary',
      referenceCode: 'K02_CROSS_FRAME_PRESENCE',
      text: 'Multi-Frame Coordinate Footprint Comparison preserving distinct analytical significance across D1, Bhava Chalit, KP Placidus, and Western Tropical.',
    },
    applicabilityBoundaries: [
      'Tracks house shifts between D1 Rashi vs Bhava Chalit vs KP Placidus without merging or overriding any frame.',
      'Does NOT adjudicate contextual authority (K03) or construct full natal relational/dependency graphs (K04).',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy: 'Always keep distinct_analytical_significance across frames intact.',
    excludedK03ToK08Concerns: [
      'Contextual evidence authority adjudication (K03/K07)',
      'Natal Intelligence Graph & relational signification footprint enrichment (K04)',
    ],
    mathModel: {
      modelId: 'cross_frame_divergence_index',
      modelType: 'multi_component_index',
      inputUnit: 'frame_house_assignments',
      outputUnit: 'present_frame_count',
      parameters: {
        maxTrackedFrames: 4,
      },
      normalizationBounds: { min: 0, max: 4 },
      nullOrZeroBehavior: 'Counts non-null distinct frames present cleanly.',
      formulaSummary: 'present_frames = countNonNull(vedicD1, bhavaChalit, kpPlacidus, westernTropical)',
    },
  },
  {
    ruleId: 'K02_OVERLAY_CONFLICT_DETECTION',
    version: '1.0.0',
    title: 'Cross-Frame & Intra-State Conflict Overlay Detector',
    layer: 'K02',
    tradition: 'cross_tradition_governance',
    targetDimension: 'overlay_conflict',
    targetScope: 'all_ten_subjects',
    applicableSubjects: [...ALL_TEN],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VEDIC_D1_PLANET_LONGITUDE'],
    optionalObservationCodes: [
      'VEDIC_D1_DIGNITY',
      'VEDIC_VARGA_PLACEMENT',
      'SHADBALA_MAJOR_SIX_BALA',
      'WESTERN_ESSENTIAL_DIGNITY',
      'BHAVA_CHALIT_HOUSE_PLACEMENT',
      'KP_PLACIDUS_HOUSE_PLACEMENT',
    ],
    citation: {
      sourceType: 'proprietary',
      referenceCode: 'K02_CONFLICT_OVERLAY_SPEC',
      text: 'K02 Explicit Conflict Preservation Policy (surfaces tensions for K07 Conflict Resolution instead of averaging away contradictions).',
    },
    applicabilityBoundaries: [
      'Detects but NEVER resolves conflicts; resolution is deferred to K07.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy: 'Cross-references frame-isolated signals without blending metrics.',
    excludedK03ToK08Concerns: [
      'Final conflict adjudication & weighting (K07)',
    ],
    mathModel: {
      modelId: 'k02_conflict_classification',
      modelType: 'non_scalar_qualitative',
      inputUnit: 'state_signals',
      outputUnit: 'conflict_count',
      parameters: {
        shadbalaStrongRatio: 1.15,
        shadbalaWeakRatio: 0.85,
      },
      normalizationBounds: null,
      nullOrZeroBehavior: 'Returns 0 conflicts when no cross-frame or intra-state tensions are detected.',
      formulaSummary: 'Detect frame_divergence, strength_vs_dignity_divergence, d1_vs_d9_divergence, tradition_tension',
    },
  },
  {
    ruleId: 'K02_OVERLAY_MODIFICATION_CATALOG',
    version: '1.0.0',
    title: 'Active Operating Modifiers & Pending K05/K07 Resolution Catalog',
    layer: 'K02',
    tradition: 'vedic_parashari',
    targetDimension: 'overlay_modification',
    targetScope: 'all_ten_subjects',
    applicableSubjects: [...ALL_TEN],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VEDIC_D1_PLANET_LONGITUDE'],
    optionalObservationCodes: [
      'VEDIC_PLANET_OPERATING_CONDITIONS',
      'MODIFIER_COMBUSTION_ASTA',
      'MODIFIER_VARGOTTAMA',
      'MODIFIER_GANDANTA_JUNCTION',
      'MODIFIER_GRAHA_YUDDHA',
      'PARIVARTANA_MUTUAL_EXCHANGE',
      'VEDIC_ADVANCED_AVASTHAS',
    ],
    citation: {
      sourceType: 'classical',
      referenceCode: 'K02_MODIFICATION_OVERLAY_SPEC',
      text: 'K02 Operating Modifiers & Candidate Interactions preserved cleanly for K05/K07 resolution.',
    },
    applicabilityBoundaries: [
      'Logs active modifiers and candidate Neecha-Bhanga / Asta mitigations without applying premature cancellations.',
    ],
    provisionalPolicy: 'provisional_only_annotation',
    overlapHandlingPolicy: 'Deduplicate operating_condition vs explicit modification children via lineage.',
    excludedK03ToK08Concerns: [
      'Final cancellation or amplification net impact (K05/K07)',
    ],
    mathModel: {
      modelId: 'k02_modification_catalog',
      modelType: 'non_scalar_qualitative',
      inputUnit: 'modifier_evidence',
      outputUnit: 'active_modifier_count',
      parameters: {
        forbidsPrematureCancellation: true,
      },
      normalizationBounds: null,
      nullOrZeroBehavior: 'Zero active modifiers returns 0.',
      formulaSummary: 'Catalog active combustion, retrograde, vargottama, graha_yuddha, gandanta, parivartana, avastha_provisional',
    },
  },
  {
    ruleId: 'K02_OVERLAY_RELIABILITY_AUDIT',
    version: '1.0.0',
    title: 'Epistemic Trust Floor, Provisional Gate & Birth-Time Sensitivity Audit',
    layer: 'K02',
    tradition: 'cross_tradition_governance',
    targetDimension: 'overlay_reliability',
    targetScope: 'all_ten_subjects',
    applicableSubjects: [...ALL_TEN],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: [],
    optionalObservationCodes: [],
    citation: {
      sourceType: 'proprietary',
      referenceCode: 'K02_RELIABILITY_AUDIT',
      text: 'K01/K02 Verification & Sensitivity Ceiling Governance (propagatedTrust floor, provisional gating, Sandhi/birth-time risk)',
    },
    applicabilityBoundaries: [
      'Computes subject trust ceiling strictly from contributing K01 evidence verification metadata.',
      'Never upgrades `provisional` or `blocked` evidence to `usable` or `independently_validated_external`.',
    ],
    provisionalPolicy: 'provisional_only_annotation',
    overlapHandlingPolicy: 'Audits all supporting evidence for the subject.',
    excludedK03ToK08Concerns: [],
    mathModel: {
      modelId: 'k02_reliability_trust_floor',
      modelType: 'categorical_lookup',
      inputUnit: 'verification_metadata',
      outputUnit: 'trust_ceiling_rank',
      parameters: {
        usable: 2,
        provisional: 1,
        blocked: 0,
      },
      normalizationBounds: { min: 0, max: 2 },
      nullOrZeroBehavior: 'No supporting evidence defaults to blocked (0).',
      formulaSummary: 'trustCeiling = anyUsable ? (anyProvisional ? provisional_or_usable_by_primary : usable) : blocked',
    },
  },
  {
    ruleId: 'K02_NODAL_CONDITION_PROFILE',
    version: '1.0.0',
    title: 'Lunar Node (Rahu / Ketu) Non-Shadbala Condition & Dispositor Profile',
    layer: 'K02',
    tradition: 'vedic_parashari',
    targetDimension: 'nodal_condition_profile',
    targetScope: 'nodes_only',
    applicableSubjects: [...NODES_ONLY],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    optionalObservationCodes: [
      'VEDIC_NAKSHATRA_PADA',
      'VEDIC_D1_DISPOSITOR_DEPENDENCY',
      'BHAVA_CHALIT_HOUSE_PLACEMENT',
      'KP_PLACIDUS_HOUSE_PLACEMENT',
      'VEDIC_VARGA_PLACEMENT',
      'WESTERN_TROPICAL_PLACEMENT',
    ],
    citation: {
      sourceType: 'classical',
      referenceCode: 'BPHS_CHHAYA_GRAHA_NODES',
      text: 'Parashari Chhaya Graha Protocol (Rahu/Ketu evaluated via sign dispositor, nakshatra lord, D9, Chalit/KP; excluded from Shadbala & BAV)',
    },
    applicabilityBoundaries: [
      'Strictly restricted to Rahu and Ketu.',
      'Explicitly forbids Shadbala and Ashtakavarga BAV fabrication for nodes.',
      'Records mean vs true node convention explicitly.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy: 'Separate NodalConditionProfile outside 7-planet PHI projection.',
    excludedK03ToK08Concerns: [
      'Nodal agentic yoga / conjunction substitution (K05 Interaction Intelligence)',
      'Rahu/Ketu Mahadasha karmic delivery (K09 Temporal Intelligence)',
    ],
    mathModel: {
      modelId: 'nodal_condition_qualitative',
      modelType: 'exclusion_guard',
      inputUnit: 'nodal_evidence',
      outputUnit: 'profile_completeness_count',
      parameters: {
        excludesShadbala: true,
        excludesAshtakavarga: true,
      },
      normalizationBounds: { min: 0, max: 6 },
      nullOrZeroBehavior: 'Missing optional frames remain null in profile.',
      formulaSummary: 'Synthesize nodal placement, dispositor dependency, Nakshatra, D9, Chalit/KP, Western without Shadbala/BAV.',
    },
  },
  {
    ruleId: 'K02_ASCENDANT_CONDITION_PROFILE',
    version: '1.0.0',
    title: 'Ascendant (Lagna) Non-Planetary Reference Point Profile',
    layer: 'K02',
    tradition: 'vedic_parashari',
    targetDimension: 'ascendant_condition_profile',
    targetScope: 'ascendant_only',
    applicableSubjects: [...ASCENDANT_ONLY],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VEDIC_D1_ASCENDANT_SIGN'],
    optionalObservationCodes: [
      'VEDIC_NAKSHATRA_PADA',
      'VEDIC_VARGA_PLACEMENT',
      'KP_CUSPAL_SUB_LORDS',
      'WESTERN_TROPICAL_PLACEMENT',
    ],
    citation: {
      sourceType: 'classical',
      referenceCode: 'BPHS_LAGNA_REFERENCE_POINT',
      text: 'Ascendant (Lagna) Ecliptic Reference Point (Nakshatra, Navamsa, KP Cusp 1 Sub-Lord, Sandhi Sensitivity; non-planetary body)',
    },
    applicabilityBoundaries: [
      'Strictly restricted to Ascendant.',
      'Excludes planetary strength metrics (Shadbala, BAV, Combustion, Retrogression, Graha Yuddha).',
      'Defers Lagnesha / structural chart authority to K03.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy: 'Separate AscendantConditionProfile outside 7-planet PHI projection.',
    excludedK03ToK08Concerns: [
      'Lagnesha placement & structural chart pillar authority (K03)',
    ],
    mathModel: {
      modelId: 'ascendant_condition_qualitative',
      modelType: 'exclusion_guard',
      inputUnit: 'lagna_coordinates',
      outputUnit: 'profile_completeness_count',
      parameters: {
        isNonPlanetaryPoint: true,
      },
      normalizationBounds: { min: 0, max: 4 },
      nullOrZeroBehavior: 'Missing cusp/frame fields remain null.',
      formulaSummary: 'Synthesize D1 Lagna, D9 Navamsa, KP Cusp 1, Western Ascendant, and Sandhi birth-time sensitivity.',
    },
  },
  {
    ruleId: 'K02_PHI_INTRINSIC_HEALTH_PROJECTION',
    version: '1.0.0',
    title: 'Overlap-Deduplicated PHI-Ready Intrinsic Planetary Health Projection',
    layer: 'K02',
    tradition: 'cross_tradition_governance',
    targetDimension: 'phi_projection',
    targetScope: 'classical_seven_planets',
    applicableSubjects: [...CLASSICAL_SEVEN],
    requiredFrames: ['vedic_lahiri'],
    requiredObservationCodes: ['VEDIC_D1_PLANET_LONGITUDE'],
    optionalObservationCodes: [
      'SHADBALA_MAJOR_SIX_BALA',
      'CANONICAL_SHADBALA_STRENGTH',
      'ASHTAKAVARGA_BHINNA_BAV',
      'VIMSHOPAKA_BALA_SCHEME',
      'ISHTA_KASHTA_PHALA',
      'CANONICAL_ISHTA_KASHTA_PHALA',
      'VEDIC_D1_DIGNITY',
      'VEDIC_VARGA_PLACEMENT',
      'VEDIC_PLANET_OPERATING_CONDITIONS',
      'VEDIC_D1_DISPOSITOR_DEPENDENCY',
    ],
    citation: {
      sourceType: 'proprietary',
      referenceCode: 'K02_PHI_PROJECTION_CONTRACT',
      text: 'K02 PHI-Ready Intrinsic Health Projection (strictly 7 classical planets; overlap-deduplicated; zero K03-K08 leakage; zero arbitrary weights)',
    },
    applicabilityBoundaries: [
      'Strictly excludes Rahu, Ketu, and Ascendant (routed to NodalConditionProfile & AscendantConditionProfile).',
      'Deduplicates Shadbala subcomponents, Ashtakavarga Prastara/Pinda, and secondary Vimshopaka schemes via K01 overlapRelations.',
      'Does NOT compute scalar PHI scores or invent empirical weights.',
    ],
    provisionalPolicy: 'accept_with_provisional_cap',
    overlapHandlingPolicy:
      'Exclude child/redundant metrics flagged as partial_mathematical_overlap or exact_duplicate from primary quantitative fields.',
    excludedK03ToK08Concerns: [
      'K03 Contextual Evidence Authority & Lagna-specific authority rules',
      'K04 Relational Intelligence (Natal Intelligence Graph, Dispositor & Dependency Intelligence, P08 enrichment)',
      'K05 Interaction Intelligence (planetary interactions / Yogas)',
      'K06 Structural Intelligence',
      'K07 Conflict Intelligence',
      'K08 Deliverability Intelligence (life-context deliverability)',
      'K09 Temporal Intelligence (Dasha / Gochar)',
      'K10 Adjudication Intelligence',
    ],
    mathModel: {
      modelId: 'phi_overlap_deduplication_projection',
      modelType: 'exclusion_guard',
      inputUnit: 'k02_subject_state_and_overlap_graph',
      outputUnit: 'deduplicated_evidence_count',
      parameters: {
        strictlyExcludesK03ToK08: true,
        strictlySevenClassicalPlanets: true,
      },
      normalizationBounds: { min: 0, max: 20 },
      nullOrZeroBehavior: 'Missing quantitative modules leave respective slot available=false.',
      formulaSummary: 'Project deduplicated intrinsic state fields + exclusion boundary certificate.',
    },
  },
];

export const R07_MATH_MODEL_REGISTRY_VERSION = 'k04.r07.1.0' as const;

export interface R07SccNodeGroup {
  sccId: string;
  members: string[];
  size: number;
  hasSelfLoop: boolean;
  isCycle: boolean;
  sccType: 'self_loop' | 'mutual_cycle' | 'multi_node_cycle' | 'singleton_acyclic';
  outgoingSccIds: string[];
  isTerminalSink: boolean;
  isTrueDispositorSink: boolean;
}

export interface R07TerminalBasinSummary {
  basinId: string;
  sinkSccId: string;
  terminalKind: 'self_disposited' | 'cycle';
  sinkMembers: string[];
  assignedEntities: string[];
  assignedCount: number;
}

export interface R07DciOutput {
  dci: number | null;
  isComplete: boolean;
  renormalized: false;
  expectedPopulation: number;
  assignedPopulation: number;
  missingPopulation: number;
  proportionsByBasin: Record<string, number>;
}

export interface R07MathModelOutput {
  uniqueEntities?: string[];
  duplicateInputCount?: number;
  reachableEntities?: string[];
  visitedAllEntities?: string[];
  depthByEntity?: Record<string, number>;
  visitedLimitReached?: boolean;
  truncatedByDepth?: boolean;
  pathLength?: number | null;
  shortestPath?: string[] | null;
  sccs?: R07SccNodeGroup[];
  cyclicSccCount?: number;
  selfLoopCount?: number;
  terminalSinkSccIds?: string[];
  unresolvedLeafNodes?: string[];
  basins?: R07TerminalBasinSummary[];
  basinByEntity?: Record<string, string[]>;
  unassignedEntities?: string[];
  multiBasinEntities?: string[];
  isComplete?: boolean;
  dciOutput?: R07DciOutput;
  items?: string[];
  jaccard?: number;
  intersectionSize?: number;
  unionSize?: number;
  netBalance?: number;
  combinedIntensity?: number;
  sharedIntensity?: number;
  // K06 R07 Structural Math Outputs
  herfindahlOutput?: {
    concentration: number;
    effectiveHubs: number | null;
    shares: number[];
    isComplete: boolean;
    renormalized: false;
  };
  dominatorOutput?: {
    origin: string;
    reachableNodes: string[];
    strictDominatorsByNode: Record<string, string[]>;
    mandatoryIntermediatesToTarget: string[] | null;
    dominatorTreeParentByNode: Record<string, string | null>;
  };
  betweennessOutput?: {
    scoresByNode: Record<string, number>;
    topNodes: Array<{ nodeId: string; score: number }>;
    directed: boolean;
  };
  eigenvectorOutput?: {
    scoresByNode: Record<string, number>;
    topNodes: Array<{ nodeId: string; score: number }>;
    iterations: number;
    converged: boolean;
  };
  counterfactualOutput?: {
    constrainedNode: string | null;
    baselineValue: number;
    constrainedValue: number;
    delta: number;
    affectedNodes: string[];
    mutatedOriginalChart: false;
  };
  independentPathOutput?: {
    sourceNode: string;
    targetNode: string;
    vertexDisjointPathCount: number;
    edgeDisjointPathCount: number;
    representativePaths: string[][];
  };
  distributionStats?: {
    count: number;
    min: number;
    max: number;
    mean: number;
    variance: number;
    populationSd: number;
    sampleSd: number | null;
    percentileSpreadP90MinusP10: number;
    shannonEntropy: number;
    concentrationIndex: number;
  };
  safeCompetingRatioOutput?: {
    strengthS: number;
    challengeC: number;
    unit: string | null;
    scaleCompatible: boolean;
    netOrientation: number;
    combinedIntensity: number;
    coexistenceIntensity: number;
    absoluteImbalance: number;
    relativeOrientation: number | null;
    relativeBalance: number | null;
    denominatorZeroGuardApplied: boolean;
  };
  // Q01 (CQIF) Mathematical Outputs (N01-N08, k05_three_valued_qualification, W01-W06, A01-A08, weighted_harmonic_mean)
  q01NormalizedOutput?: {
    methodId: string;
    clamped: boolean;
    clampBounds: { min: number; max: number } | null;
    isCardinalized: boolean;
    cardinalizationPolicyId?: string | null;
    isDescriptiveOnly?: boolean;
    circularDiagnostics?: {
      angleADeg: number;
      angleBDeg: number;
      shortestArcDeg: number;
      directedArcDeg: number;
    } | null;
    saturationDetails?: {
      saturationModelId: string;
      asymptoteL: number;
      saturationRateK: number;
    } | null;
    boundarySemantics?: 'clamp' | 'reject_out_of_range' | 'extrapolate';
    distributionDetails?: Record<string, unknown> | null;
    ordinalRank?: number;
    totalLevels?: number;
    categoryLabel?: string | null;
    outOfRangeClamped?: boolean;
    clampedDirection?: 'low' | 'high' | null;
    measurementState?: 'measured' | 'indeterminate' | 'missing' | 'excluded';
  };
  q01WeightOutput?: {
    policyId: string;
    rawWeights: Record<string, number>;
    normalizedWeights: Record<string, number>;
    totalRawWeight: number;
    usagePolicyTier: string;
    weightOriginClass?: string;
    methodologicalConventionId?: string | null;
    calibrationEvidenceId?: string | null;
    empiricalStatus: 'not_validated';
  };
  q01AggregationOutput?: {
    methodId: string;
    scalarValue: number | null;
    isLinearAdditive: boolean;
    zeroCollapseOccurred?: boolean;
    vetoTriggered?: boolean;
    prerequisiteOutcome?: 'fulfilled' | 'failed' | 'indeterminate';
    vectorMembers?: Record<string, number | null>;
    nonAggregatableReason?: string | null;
    originalStateValue?: number | null;
    modificationMultiplier?: number | null;
    modifiedStateValue?: number | null;
    appliedStepsTrace?: readonly Record<string, unknown>[];
    interactionDetails?: {
      baseScalar: number;
      rawInteraction: number;
      clampedInteraction: number;
      minBound: number;
      maxBound: number;
    } | null;
    empiricalStatus: 'not_validated';
  };
}

export const R07_GRAPH_SET_MATH_MODELS: readonly AnalyticalRuleDefinition['mathModel'][] = deepFreeze([
  {
    modelId: 'unique_entity_counting',
    modelType: 'categorical_lookup',
    inputUnit: 'entity_id_collection',
    outputUnit: 'unique_entity_count',
    parameters: { deduplicatesMultiPathHits: true },
    normalizationBounds: { min: 0, max: 10000 },
    nullOrZeroBehavior: 'Empty input returns 0.',
    formulaSummary: 'count = |Set(entities)|',
  },
  {
    modelId: 'graph_reachability',
    modelType: 'categorical_lookup',
    inputUnit: 'directed_adjacency_list',
    outputUnit: 'reachable_entity_count',
    parameters: { defaultMaxDepth: 12, defaultMaxSteps: 256, cycleSafe: true },
    normalizationBounds: { min: 0, max: 10000 },
    nullOrZeroBehavior: 'Empty adjacency returns 0 reachable entities.',
    formulaSummary: 'Bounded BFS over directed sorted adjacency respecting maxDepth and maxSteps.',
  },
  {
    modelId: 'dependency_path_length',
    modelType: 'categorical_lookup',
    inputUnit: 'directed_adjacency_list',
    outputUnit: 'edge_hops',
    parameters: { defaultMaxDepth: 12, defaultMaxSteps: 256, cycleSafe: true },
    normalizationBounds: { min: 0, max: 64 },
    nullOrZeroBehavior: 'Unreachable target returns valid=false, normalizedValue=null.',
    formulaSummary: 'Shortest directed hop distance from startNode to targetNode (or max reachable hop depth if targetNode omitted).',
  },
  {
    modelId: 'scc_detection',
    modelType: 'non_scalar_qualitative',
    inputUnit: 'directed_adjacency_list',
    outputUnit: 'scc_count',
    parameters: { algorithm: 'tarjan_deterministic_scc', detectsSelfLoops: true },
    normalizationBounds: { min: 0, max: 10000 },
    nullOrZeroBehavior: 'Empty graph returns 0 SCCs.',
    formulaSummary: 'Deterministic Tarjan SCC + condensation DAG detecting self-loops, mutual 2-cycles, multi-node cycles, and true terminal sinks.',
  },
  {
    modelId: 'terminal_basin_assignment',
    modelType: 'non_scalar_qualitative',
    inputUnit: 'directed_adjacency_list',
    outputUnit: 'assigned_entity_count',
    parameters: { neverAssumeSingleFinalDispositor: true, marksMissingAsUnassigned: true },
    normalizationBounds: { min: 0, max: 10000 },
    nullOrZeroBehavior: 'Nodes with missing outgoing dependencies remain unassigned rather than coerced into synthetic basins.',
    formulaSummary: 'Map each node via condensation DAG to its reachable true terminal sink SCC basin(s).',
  },
  {
    modelId: 'dependency_concentration_dci',
    modelType: 'threshold_ratio',
    inputUnit: 'basin_entity_counts',
    outputUnit: 'dci_concentration_index',
    parameters: { forbidSilentRenormalizationOnIncomplete: true, formula: 'sum((count_i / expectedPopulation)^2)' },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Incomplete basin assignment marks isComplete=false and divides by expectedPopulation (never renormalized to 1.0).',
    formulaSummary: 'DCI = sum_i (count_i / expectedPopulation)^2',
  },
  {
    modelId: 'set_intersection',
    modelType: 'categorical_lookup',
    inputUnit: 'two_entity_sets',
    outputUnit: 'intersection_count',
    parameters: { sortedDeterministic: true },
    normalizationBounds: { min: 0, max: 10000 },
    nullOrZeroBehavior: 'Disjoint sets return 0.',
    formulaSummary: 'setA ∩ setB',
  },
  {
    modelId: 'set_union',
    modelType: 'categorical_lookup',
    inputUnit: 'two_entity_sets',
    outputUnit: 'union_count',
    parameters: { sortedDeterministic: true },
    normalizationBounds: { min: 0, max: 20000 },
    nullOrZeroBehavior: 'Empty sets return 0.',
    formulaSummary: 'setA ∪ setB',
  },
  {
    modelId: 'jaccard_overlap',
    modelType: 'threshold_ratio',
    inputUnit: 'two_entity_sets',
    outputUnit: 'jaccard_index',
    parameters: { sortedDeterministic: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Both empty sets return 0 overlap.',
    formulaSummary: '|setA ∩ setB| / |setA ∪ setB|',
  },
  {
    modelId: CANONICAL_STRENGTH_MATH_MODEL_IDS.normalizeAngle360,
    modelType: 'categorical_lookup',
    inputUnit: 'degrees',
    outputUnit: 'degrees_0_to_360',
    parameters: { interval: '[0, 360)', rejectsNonFinite: true },
    normalizationBounds: { min: 0, max: 360 },
    nullOrZeroBehavior: 'Rejects NaN, ±Infinity, and non-finite inputs explicitly.',
    formulaSummary: '((theta % 360) + 360) % 360',
  },
  {
    modelId: CANONICAL_STRENGTH_MATH_MODEL_IDS.shortestCircularArcDeg,
    modelType: 'categorical_lookup',
    inputUnit: 'two_angles_deg',
    outputUnit: 'degrees_0_to_180',
    parameters: { undirected: true, rejectsNonFinite: true },
    normalizationBounds: { min: 0, max: 180 },
    nullOrZeroBehavior: 'Rejects NaN, ±Infinity, and non-finite inputs explicitly.',
    formulaSummary: 'min(|N(a) - N(b)|, 360 - |N(a) - N(b)|)',
  },
  {
    modelId: CANONICAL_STRENGTH_MATH_MODEL_IDS.directedCircularArcDeg,
    modelType: 'categorical_lookup',
    inputUnit: 'from_to_angles_deg',
    outputUnit: 'degrees_0_to_360',
    parameters: { directed: true, rejectsNonFinite: true },
    normalizationBounds: { min: 0, max: 360 },
    nullOrZeroBehavior: 'Rejects NaN, ±Infinity, and non-finite inputs explicitly.',
    formulaSummary: 'N(toDeg - fromDeg)',
  },
  {
    modelId: CANONICAL_STRENGTH_MATH_MODEL_IDS.virupaToRupa,
    modelType: 'categorical_lookup',
    inputUnit: 'virupas',
    outputUnit: 'rupas',
    parameters: { conversionFactor: 60, preservesNegativeValues: true, preservesFloatPrecision: true },
    normalizationBounds: null,
    nullOrZeroBehavior: 'Rejects NaN, ±Infinity, and non-finite inputs; preserves negative values without silent clamping.',
    formulaSummary: 'rupas = virupas / 60',
  },
  {
    modelId: CANONICAL_STRENGTH_MATH_MODEL_IDS.rupaToVirupa,
    modelType: 'categorical_lookup',
    inputUnit: 'rupas',
    outputUnit: 'virupas',
    parameters: { conversionFactor: 60, preservesNegativeValues: true, preservesFloatPrecision: true },
    normalizationBounds: null,
    nullOrZeroBehavior: 'Rejects NaN, ±Infinity, and non-finite inputs; preserves negative values without silent clamping.',
    formulaSummary: 'virupas = rupas * 60',
  },
  {
    modelId: 'candidate_reinforcement_multiplier',
    modelType: 'threshold_ratio',
    inputUnit: 'base_value',
    outputUnit: 'modified_value',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only' },
    normalizationBounds: null,
    nullOrZeroBehavior: 'Requires finite input and multiplier; returns null if non-finite.',
    formulaSummary: "A' = A * R",
  },
  {
    modelId: 'candidate_attenuation_factor',
    modelType: 'threshold_ratio',
    inputUnit: 'base_value',
    outputUnit: 'modified_value',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only', maxMod: 1.0 },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Requires finite input and attenuation factor m in [0, 1].',
    formulaSummary: "A' = A * (1 - m)",
  },
  {
    modelId: 'candidate_limitation_cap',
    modelType: 'threshold_ratio',
    inputUnit: 'base_value',
    outputUnit: 'capped_value',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only' },
    normalizationBounds: null,
    nullOrZeroBehavior: 'Requires finite inputs.',
    formulaSummary: "A' = min(A, C)",
  },
  {
    modelId: 'candidate_synergy_joint_term',
    modelType: 'multi_component_index',
    inputUnit: 'dual_values',
    outputUnit: 'joint_value',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only' },
    normalizationBounds: null,
    nullOrZeroBehavior: 'Requires finite inputs for A, B, and J.',
    formulaSummary: 'F(A,B) = F(A) + F(B) + J(A,B)',
  },
  {
    modelId: 'candidate_saturation_exponential',
    modelType: 'threshold_ratio',
    inputUnit: 'x',
    outputUnit: 'saturated_value',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only' },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Requires x >= 0, L > 0, k >= 0.',
    formulaSummary: 'F(x) = L * (1 - exp(-kx))',
  },
  {
    modelId: 'competing_influence_triple',
    modelType: 'multi_component_index',
    inputUnit: 'strength_and_challenge',
    outputUnit: 'net_balance',
    parameters: { calibrationStatus: 'mathematical_invariant' },
    normalizationBounds: null,
    nullOrZeroBehavior: 'Requires finite S and C.',
    formulaSummary: 'netBalance = S - C, combinedIntensity = S + C, sharedIntensity = min(S, C)',
  },
  {
    modelId: 'degree_response_candidate_linear',
    modelType: 'threshold_ratio',
    inputUnit: 'orb_deg',
    outputUnit: 'uncalibrated_decay_weight',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only', monotonicDecay: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Requires finite orb >= 0 and finite orbLimitDeg > 0.',
    formulaSummary: 'f(orb) = max(0, 1 - orb / orbLimitDeg)',
  },
  {
    modelId: 'degree_response_candidate_quadratic',
    modelType: 'threshold_ratio',
    inputUnit: 'orb_deg',
    outputUnit: 'uncalibrated_decay_weight',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only', monotonicDecay: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Requires finite orb >= 0 and finite orbLimitDeg > 0.',
    formulaSummary: 'f(orb) = orb <= orbLimitDeg ? max(0, 1 - (orb / orbLimitDeg)^2) : 0',
  },
  {
    modelId: 'degree_response_candidate_binary',
    modelType: 'threshold_ratio',
    inputUnit: 'orb_deg',
    outputUnit: 'uncalibrated_binary_gate',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only', stepGate: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Requires finite orb >= 0 and finite orbLimitDeg > 0.',
    formulaSummary: 'f(orb) = orb <= orbLimitDeg ? 1 : 0',
  },
  // K06 Structural Intelligence Graph & Distribution Models
  {
    modelId: 'herfindahl_concentration_index',
    modelType: 'threshold_ratio',
    inputUnit: 'explicit_normalized_shares',
    outputUnit: 'herfindahl_concentration_and_effective_hubs',
    parameters: { calibrationStatus: 'mathematical_invariant', forbidSilentRenormalizationOnIncomplete: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Requires non-empty non-negative shares or counts; zero sum returns effectiveHubs=null.',
    formulaSummary: 'C = sum(p_i^2), effectiveHubs = 1 / C',
  },
  {
    modelId: 'graph_dominator_analysis',
    modelType: 'non_scalar_qualitative',
    inputUnit: 'qualified_directed_adjacency',
    outputUnit: 'mandatory_dominator_count',
    parameters: { calibrationStatus: 'mathematical_invariant', cycleSafe: true },
    normalizationBounds: { min: 0, max: 10000 },
    nullOrZeroBehavior: 'Missing startNode returns valid=false.',
    formulaSummary: 'Iterative dataflow dominators Dom(v) over nodes reachable from origin.',
  },
  {
    modelId: 'betweenness_centrality',
    modelType: 'multi_component_index',
    inputUnit: 'qualified_projection_adjacency',
    outputUnit: 'betweenness_intermediary_count',
    parameters: { calibrationStatus: 'mathematical_invariant', algorithm: 'brandes_shortest_path', cycleSafe: true },
    normalizationBounds: null,
    nullOrZeroBehavior: 'Empty graph returns empty score map.',
    formulaSummary: 'CB(v) = sum_{s!=v!=t} sigma_{st}(v) / sigma_{st} on single qualified projection.',
  },
  {
    modelId: 'eigenvector_centrality',
    modelType: 'multi_component_index',
    inputUnit: 'qualified_projection_adjacency',
    outputUnit: 'l2_normalized_eigenvector_centrality',
    parameters: { calibrationStatus: 'mathematical_invariant', maxIterations: 100, tolerance: 1e-6 },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Empty or edgeless graph returns 0 vector cleanly.',
    formulaSummary: 'Deterministic power iteration x_{k+1} = normalize_L2((A + eps*I) x_k).',
  },
  {
    modelId: 'counterfactual_structural_delta',
    modelType: 'multi_component_index',
    inputUnit: 'graph_or_state_metric',
    outputUnit: 'counterfactual_delta',
    parameters: { calibrationStatus: 'mathematical_invariant', mutatesOriginalChart: false },
    normalizationBounds: null,
    nullOrZeroBehavior: 'Computes exact F(G) - F(G | constrainedNode blocked) without mutating source graph.',
    formulaSummary: 'Delta_j = F(G) - F(G | j constrained)',
  },
  {
    modelId: 'independent_path_counting',
    modelType: 'categorical_lookup',
    inputUnit: 'qualified_directed_adjacency',
    outputUnit: 'vertex_disjoint_path_count',
    parameters: { calibrationStatus: 'mathematical_invariant', algorithm: 'edmonds_karp_unit_capacity', cycleSafe: true },
    normalizationBounds: { min: 0, max: 1000 },
    nullOrZeroBehavior: 'Missing source or target returns valid=false.',
    formulaSummary: 'Max vertex-disjoint & edge-disjoint directed paths from startNode to targetNode.',
  },
  {
    modelId: 'distribution_statistics',
    modelType: 'multi_component_index',
    inputUnit: 'numeric_vector',
    outputUnit: 'population_sd',
    parameters: { calibrationStatus: 'mathematical_invariant', usesPopulationSd: true },
    normalizationBounds: null,
    nullOrZeroBehavior: 'Empty values array returns valid=false.',
    formulaSummary: 'mean, populationSd = sqrt(sum((x - mean)^2)/N), P90-P10, Shannon entropy, concentration.',
  },
  // K07 Conflict Intelligence Zero-Denominator-Safe Competing Influence Ratio Model
  {
    modelId: 'safe_competing_ratio',
    modelType: 'multi_component_index',
    inputUnit: 'compatible_non_negative_strength_and_challenge',
    outputUnit: 'relative_balance_and_orientation',
    parameters: {
      calibrationStatus: 'mathematical_invariant',
      requiresCompatibleUnits: true,
      zeroDenominatorGuard: 'S + C === 0 => relativeOrientation=null, relativeBalance=null',
      forbidsConflictSeverityIndex: true,
    },
    normalizationBounds: { min: -1, max: 1 },
    nullOrZeroBehavior: 'When S + C === 0, relativeOrientation and relativeBalance return null with denominatorZeroGuardApplied=true; incompatible scales return valid=false.',
    formulaSummary: 'net=S-C, combined=S+C, coexistence=min(S,C), absImbalance=|S-C|, relOrient=(S-C)/(S+C) or null, relBalance=2*min(S,C)/(S+C) or null',
  },
  // Q01 (CQIF) Normalization Models N01–N08 + Non-N Three-Valued Logic Gate
  {
    modelId: 'N01',
    modelType: 'threshold_ratio',
    inputUnit: 'ratio_or_bounded_interval',
    outputUnit: 'reference_relative_ratio',
    parameters: { calibrationStatus: 'mathematical_invariant', requiresPositiveReferenceSpan: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Rejects non-finite values and reference <= minValue; preserves zero anchor without fabricating missing values.',
    formulaSummary: '(value - minValue) / (referenceValue - minValue) (optionally clamped to explicit clampBounds)',
  },
  {
    modelId: 'N02',
    modelType: 'bounded_linear_deviation',
    inputUnit: 'bounded_interval_or_signed_balance',
    outputUnit: 'bounded_unit_or_signed_interval',
    parameters: { calibrationStatus: 'mathematical_invariant', preservesPolarity: true },
    normalizationBounds: { min: -1, max: 1 },
    nullOrZeroBehavior: 'Supports [0,1] bounded-range when unsignedBounded=true or signed neutral-centered [-1,1] when bidirectional_signed.',
    formulaSummary: 'unsignedBounded ? clamp((v-min)/(max-min),0,1) : clamp((v-midpoint)/halfSpan,-1,1)',
  },
  {
    modelId: 'N03',
    modelType: 'threshold_ratio',
    inputUnit: 'angular_arc_deg',
    outputUnit: 'descriptive_circular_proximity_[0,1]',
    parameters: { calibrationStatus: 'mathematical_invariant', usesMathematicalPrimitives: true, isDescriptiveOnly: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Requires orbLimit > 0; preserves raw input degrees and flags geometric proximity as descriptive-only.',
    formulaSummary: 'clamp(1 - shortestCircularArcDeg(angleA, angleB) / orbLimit, 0, 1)',
  },
  {
    modelId: 'N04',
    modelType: 'categorical_lookup',
    inputUnit: 'ordinal_level',
    outputUnit: 'non_cardinal_ordinal_rank_or_registered_policy_map',
    parameters: { calibrationStatus: 'calibrated_classical', isCardinalized: false, forbidsSilentCardinalization: true },
    normalizationBounds: null,
    nullOrZeroBehavior: 'Defaults to normalizedValue=null with ordinalRank/totalLevels/categoryLabel; cardinalizes only under registered Q01CardinalizationPolicy.',
    formulaSummary: 'ordinalRank of totalLevels (isCardinalized=false unless explicit registered Q01CardinalizationPolicy supplied)',
  },
  {
    modelId: 'N05',
    modelType: 'threshold_ratio',
    inputUnit: 'structural_concentration_or_density',
    outputUnit: 'structural_density_[0,1]',
    parameters: { calibrationStatus: 'mathematical_invariant', delegatesToR07Concentration: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Reuses herfindahl_concentration_index, dependency_concentration_dci, or edgeCount/maxEdges.',
    formulaSummary: 'herfindahl C | DCI | clamp(edgeCount / maxEdges, 0, 1)',
  },
  {
    modelId: 'N06',
    modelType: 'threshold_ratio',
    inputUnit: 'non_negative_magnitude',
    outputUnit: 'parameterized_saturating_response',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only', zeroDefaultAstrologicalConstants: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Requires explicit saturationModelId, saturationRateK > 0, optional asymptoteL > 0 (default 1), and value >= 0.',
    formulaSummary: 'hyperbolic: L * (x / (x + k)) | exponential: L * (1 - exp(-k * x))',
  },
  {
    modelId: 'N07',
    modelType: 'threshold_ratio',
    inputUnit: 'reference_scalar',
    outputUnit: 'piecewise_interpolated_value',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only', requiresMonotonicAnchors: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Requires sorted strictly increasing anchorKnots[(x_k, y_k)], explicit boundarySemantics, and mandatory provenanceNote.',
    formulaSummary: 'Piecewise-linear interpolation over explicit sorted anchorKnots with declared boundarySemantics',
  },
  {
    modelId: 'N08',
    modelType: 'threshold_ratio',
    inputUnit: 'distribution_referenced_scalar',
    outputUnit: 'percentile_or_z_score',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only', requiresReferencePopulationContract: true, blocksLiveChartCalibration: true },
    normalizationBounds: null,
    nullOrZeroBehavior: 'Requires compatible reference-population contract, handles percentile ties explicitly, enforces referenceSd > 0 for z-scores, and blocks live chart calibration.',
    formulaSummary: 'percentile_rank(x, ref, tieHandling) | (x - refMean) / refSd (when refSd > 0)',
  },
  {
    modelId: 'k05_three_valued_qualification',
    modelType: 'categorical_lookup',
    inputUnit: 'three_valued_gate',
    outputUnit: 'binary_or_null_indeterminate',
    parameters: { calibrationStatus: 'mathematical_invariant', preservesIndeterminateAsNull: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'true -> 1, false -> 0, indeterminate -> null (never coerced to 0 or 0.5).',
    formulaSummary: 'true=>1, false=>0, indeterminate=>null',
  },
  // Q01 (CQIF) Explicit Weighting Origin Policies W01–W06
  {
    modelId: 'W01',
    modelType: 'non_scalar_qualitative',
    inputUnit: 'explicit_item_keys',
    outputUnit: 'simplex_weights',
    parameters: { calibrationStatus: 'mathematical_invariant', weightOriginClass: 'mathematical_symmetric_explicit' },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Uniform 1/n valid ONLY when W01 is explicitly declared with rationale.',
    formulaSummary: 'w_i = 1 / n (explicitly declared mathematical symmetry origin)',
  },
  {
    modelId: 'W02',
    modelType: 'non_scalar_qualitative',
    inputUnit: 'classical_explicit_weights',
    outputUnit: 'simplex_weights',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only', weightOriginClass: 'classical_methodological_origin', empiricalStatus: 'not_validated' },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Rejects omitted weights, negative weights, zero sum, and AC1-AC6 tokens.',
    formulaSummary: 'w_norm_i = w_explicit_i / sum(w_explicit)',
  },
  {
    modelId: 'W03',
    modelType: 'non_scalar_qualitative',
    inputUnit: 'weights_plus_structural_criticality',
    outputUnit: 'simplex_weights',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only', weightOriginClass: 'structural_centrality_criticality_origin', alphaBounds: '[0, 1]' },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Explicit structural criticality/centrality origin bounded to [0,1]; structural criticality never conflated with chart health.',
    formulaSummary: 'w_mod_i = w_base_i * (1 + alpha * criticality_i), normalized',
  },
  {
    modelId: 'W04',
    modelType: 'non_scalar_qualitative',
    inputUnit: 'methodological_convention_explicit_weights',
    outputUnit: 'simplex_weights',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only', weightOriginClass: 'methodological_convention_origin', excludesDependabilityMixing: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Explicit methodological convention weight origin; dependability scores NEVER alter numeric weights or scalars.',
    formulaSummary: 'w_conv_i = w_explicit_i / sum(w_explicit) [tagged by methodologicalConventionId]',
  },
  {
    modelId: 'W05',
    modelType: 'non_scalar_qualitative',
    inputUnit: 'expert_proposed_research_weights',
    outputUnit: 'simplex_weights',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only', weightOriginClass: 'expert_proposed_research_origin', dispersionNeverRelevance: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Expert-proposed non-production research weights; dispersion metrics NEVER treated as relevance weights.',
    formulaSummary: 'w_res_i = w_explicit_i / sum(w_explicit) [non-production research only]',
  },
  {
    modelId: 'W06',
    modelType: 'non_scalar_qualitative',
    inputUnit: 'empirically_calibrated_weights',
    outputUnit: 'simplex_weights',
    parameters: { calibrationStatus: 'unresolved', weightOriginClass: 'empirically_calibrated_origin', failClosedWithoutDataset: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Fail-closed blocked unless validated external calibrationEvidenceId dataset exists.',
    formulaSummary: 'w_cal_i = w_calibrated_i / sum(w_calibrated) [blocked pending empirical calibration dataset]',
  },
  // Q01 (CQIF) Aggregation Models A01–A08 + Optional Weighted Harmonic Mean
  {
    modelId: 'A01',
    modelType: 'multi_component_index',
    inputUnit: 'homogeneous_compensatory_values_and_weights',
    outputUnit: 'weighted_arithmetic_mean',
    parameters: { calibrationStatus: 'mathematical_invariant', linearAttributionSupported: true },
    normalizationBounds: { min: -1, max: 1 },
    nullOrZeroBehavior: 'Compensatory linear rollup; requires explicit weights and positive weight sum.',
    formulaSummary: 'sum(w_i * x_i) / sum(w_i)',
  },
  {
    modelId: 'A02',
    modelType: 'multi_component_index',
    inputUnit: 'non_negative_ratios_and_weights',
    outputUnit: 'weighted_geometric_mean',
    parameters: { calibrationStatus: 'mathematical_invariant', linearAttributionSupported: false },
    normalizationBounds: { min: 0, max: 3 },
    nullOrZeroBehavior: 'Rejects negative values; zero factor yields zeroCollapseOccurred=true and exact 0 without log(0) error.',
    formulaSummary: 'prod(x_i ^ (w_i / sum(w)))',
  },
  {
    modelId: 'A03',
    modelType: 'threshold_ratio',
    inputUnit: 'mandatory_limiting_factor_values',
    outputUnit: 'limiting_factor_minimum',
    parameters: { calibrationStatus: 'mathematical_invariant', nonCompensatoryVeto: true, preservesLegitimateZero: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Preserves legitimate 0 as 0; returns null/blocked only when mandatory condition is missing, indeterminate, or invalid.',
    formulaSummary: 'min_i(x_i) over applicable mandatory conditions',
  },
  {
    modelId: 'A04',
    modelType: 'threshold_ratio',
    inputUnit: 'sufficient_alternative_pathway_values',
    outputUnit: 'sufficient_alternative_maximum',
    parameters: { calibrationStatus: 'mathematical_invariant', alternativeSufficient: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Selects max over genuinely sufficient usable pathways; returns null if zero sufficient channels exist.',
    formulaSummary: 'max_i(x_i) over genuinely sufficient alternatives',
  },
  {
    modelId: 'A05',
    modelType: 'threshold_ratio',
    inputUnit: 'prerequisite_states_plus_sub_aggregation',
    outputUnit: 'conditional_aggregated_value',
    parameters: { calibrationStatus: 'mathematical_invariant', distinguishesFailedVsIndeterminate: true },
    normalizationBounds: { min: 0, max: 1 },
    nullOrZeroBehavior: 'Distinguishes failed (blocked) vs indeterminate (null indeterminate) vs fulfilled (executes declared sub-aggregation without silent fallback).',
    formulaSummary: 'if all(fulfilled) then agg_sub(X) else indeterminate(null) | failed(blocked)',
  },
  {
    modelId: 'A06',
    modelType: 'threshold_ratio',
    inputUnit: 'baseline_plus_ordered_transformation_steps',
    outputUnit: 'sequentially_transformed_state',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only', preservesOriginalBaseline: true, requiresOrderedSteps: true },
    normalizationBounds: { min: 0, max: 3 },
    nullOrZeroBehavior: 'Executes strictly ordered transformationSteps preserving originalStateValue and appliedStepsTrace; rejects out-of-order steps.',
    formulaSummary: 'T_k(...T_1(x_base)) with ordered steps & K05 idempotency check',
  },
  {
    modelId: 'A07',
    modelType: 'multi_component_index',
    inputUnit: 'base_scalar_and_bounded_interaction',
    outputUnit: 'bounded_interaction_scalar',
    parameters: { calibrationStatus: 'uncalibrated_synthetic_only', requiresFiniteInteractionBounds: true },
    normalizationBounds: null,
    nullOrZeroBehavior: 'Requires explicit finite interactionMinBound <= interactionMaxBound; rejects unbounded or missing bounds.',
    formulaSummary: 'baseScalar + clamp(interactionTerm, interactionMinBound, interactionMaxBound)',
  },
  {
    modelId: 'A08',
    modelType: 'non_scalar_qualitative',
    inputUnit: 'multi_member_profile',
    outputUnit: 'non_scalar_vector_null_composite',
    parameters: { calibrationStatus: 'mathematical_invariant', forbidsScalarCollapse: true },
    normalizationBounds: null,
    nullOrZeroBehavior: 'Always returns normalizedValue=null while preserving vector members.',
    formulaSummary: 'Vector / profile preservation with scalarValue = null',
  },
  {
    modelId: 'weighted_harmonic_mean',
    modelType: 'multi_component_index',
    inputUnit: 'strictly_positive_values_and_weights',
    outputUnit: 'weighted_harmonic_mean',
    parameters: { calibrationStatus: 'mathematical_invariant', linearAttributionSupported: false },
    normalizationBounds: { min: 0, max: 3 },
    nullOrZeroBehavior: 'Optional mathematical model separate from A01-A08; rejects any weighted input <= 0.',
    formulaSummary: 'sum(w_i) / sum(w_i / x_i)',
  },
]);


export const R07_MATH_MODEL_BY_ID: Readonly<Record<string, AnalyticalRuleDefinition['mathModel']>> =
  deepFreeze(Object.fromEntries(R07_GRAPH_SET_MATH_MODELS.map((m) => [m.modelId, m])));

const FORBIDDEN_WEIGHTING_MODEL_PATTERNS = [
  'composite_authority',
  'universal_relationship_strength',
  'relationship_weight',
  'arbitrary_weight',
  'scalar_phi_weight',
  'composite_strength_score',
] as const;

export const K02_ANALYTICAL_RULES: Readonly<Record<string, AnalyticalRuleDefinition>> = deepFreeze(
  Object.fromEntries(RAW_K02_RULES.map((rule) => [rule.ruleId, rule]))
);

export const K02_RULE_LIST: readonly AnalyticalRuleDefinition[] = deepFreeze([...RAW_K02_RULES]);

const MATH_MODEL_SPEC_BY_ID: ReadonlyMap<string, AnalyticalRuleDefinition['mathModel']> = new Map([
  ...RAW_K02_RULES.map((rule): [string, AnalyticalRuleDefinition['mathModel']] => [
    rule.mathModel.modelId,
    rule.mathModel,
  ]),
  ...R07_GRAPH_SET_MATH_MODELS.map((spec): [string, AnalyticalRuleDefinition['mathModel']] => [
    spec.modelId,
    spec,
  ]),
]);

export function isR07MathModelRegistered(modelId: string): boolean {
  return Object.prototype.hasOwnProperty.call(R07_MATH_MODEL_BY_ID, modelId);
}

export function exportR07MathModelRegistrySnapshot(): {
  registryVersion: typeof R07_MATH_MODEL_REGISTRY_VERSION;
  totalModels: number;
  modelIds: string[];
  models: AnalyticalRuleDefinition['mathModel'][];
} {
  return {
    registryVersion: R07_MATH_MODEL_REGISTRY_VERSION,
    totalModels: R07_GRAPH_SET_MATH_MODELS.length,
    modelIds: R07_GRAPH_SET_MATH_MODELS.map((m) => m.modelId),
    models: R07_GRAPH_SET_MATH_MODELS.map((m) => ({ ...m })),
  };
}

export function isRuleRegistered(ruleId: string): boolean {
  return Object.prototype.hasOwnProperty.call(K02_ANALYTICAL_RULES, ruleId);
}

export function getRegisteredRule(ruleId: string): AnalyticalRuleDefinition | undefined {
  return isRuleRegistered(ruleId) ? K02_ANALYTICAL_RULES[ruleId] : undefined;
}

/**
 * Hard runtime guard: throws `UnregisteredRuleError` if an engine tries to execute
 * an unregistered ruleId or mismatched rule version.
 */
export function assertRegisteredRule(
  ruleId: string,
  expectedVersion?: string
): AnalyticalRuleDefinition {
  const rule = getRegisteredRule(ruleId);
  if (!rule) {
    throw new UnregisteredRuleError(ruleId, expectedVersion);
  }
  if (expectedVersion && rule.version !== expectedVersion) {
    throw new UnregisteredRuleError(ruleId, expectedVersion, rule.version);
  }
  return rule;
}

export function listRegisteredRules(): readonly AnalyticalRuleDefinition[] {
  return K02_RULE_LIST;
}

export function exportRuleRegistrySnapshot(): AnalyticalRuleRegistrySnapshot {
  const r04 = exportR04RuleRegistrySnapshot();
  const r07 = exportR07MathModelRegistrySnapshot();
  return {
    registryVersion: ANALYTICAL_RULE_REGISTRY_VERSION,
    totalRules: K02_RULE_LIST.length,
    rules: K02_RULE_LIST.map((r) => ({ ...r })),
    r04RegistryVersion: r04.registryVersion,
    r04TotalRules: r04.totalRules,
    r04Rules: r04.rules,
    r07RegistryVersion: r07.registryVersion,
    r07TotalModels: r07.totalModels,
    r07Models: r07.models,
  };
}

export interface MathModelEvaluationContext {
  planet?: PlanetaryStateSubjectName;
  bphsMinRupas?: number;
  kashtaPhala?: number | null;
  combustionOrbDeg?: number | null;
  isCombust?: boolean | null;
  isRetrograde?: boolean | null;
  inGrahaYuddha?: boolean | null;
  grahaYuddhaRole?: string | null;
  isGandanta?: boolean | null;
  isSelfDisposited?: boolean | null;
  inParivartana?: boolean | null;
  // R07 Graph & Set Mathematical Model Context Inputs
  entities?: readonly string[];
  adjacency?: Readonly<Record<string, readonly string[]>>;
  startNodes?: readonly string[];
  targetNode?: string;
  includeStartInReachable?: boolean;
  maxDepth?: number;
  maxSteps?: number;
  basinCounts?: Readonly<Record<string, number>> | readonly number[];
  totalExpectedPopulation?: number;
  excludedOrMissingCount?: number;
  setA?: readonly string[];
  setB?: readonly string[];
  // Canonical Strength Mathematical Primitive Inputs
  angleA?: number;
  angleB?: number;
  fromDeg?: number;
  toDeg?: number;
  multiplier?: number;
  attenuationM?: number;
  capC?: number;
  termB?: number;
  jointJ?: number;
  limitL?: number;
  rateK?: number;
  challengeC?: number;
  orbDeg?: number;
  orbLimitDeg?: number;
  // K06 Structural R07 Inputs
  shares?: readonly number[];
  directed?: boolean;
  constrainedNode?: string;
  baselineValue?: number;
  constrainedValue?: number;
  values?: readonly number[];
  maxIterations?: number;
  tolerance?: number;
  // K07 Safe Competing Ratio Inputs
  scaleCompatible?: boolean;
  unitS?: string | null;
  unitC?: string | null;
  // Q01 (CQIF) Normalization, Weighting & Aggregation Inputs (N01-N08, k05_three_valued_qualification, W01-W06, A01-A08, weighted_harmonic_mean)
  threshold?: number;
  referenceValue?: number;
  minValue?: number;
  maxValue?: number;
  unsignedBounded?: boolean;
  clampBounds?: { min: number; max: number } | null;
  midpoint?: number;
  halfSpan?: number;
  orbLimit?: number;
  ordinalRank?: number;
  totalLevels?: number;
  categoryLabel?: string | null;
  isCardinalized?: boolean;
  cardinalizationPolicyId?: string | null;
  cardinalizedValue?: number | null;
  edgeCount?: number;
  maxPossibleEdges?: number;
  safeThreshold?: number;
  criticalThreshold?: number;
  saturationModelId?: 'hyperbolic_saturation' | 'exponential_saturation';
  asymptoteL?: number;
  saturationRateK?: number;
  anchorKnots?: ReadonlyArray<{ x: number; y: number }>;
  boundarySemantics?: 'clamp' | 'reject_out_of_range' | 'extrapolate';
  distributionContract?: {
    populationId: string;
    referencePopulationCompatible: boolean;
    cohortSize: number;
    method: 'percentile' | 'z_score';
    referenceValues?: readonly number[];
    referenceMean?: number;
    referenceSd?: number;
    tieHandling?: 'midrank' | 'minrank' | 'maxrank';
    chartPopulationCalibrationAttempt?: boolean;
    provenanceNote: string;
  };
  provenanceNote?: string;
  itemValues?: Readonly<Record<string, number | null>>;
  weights?: Readonly<Record<string, number>>;
  criticalityScores?: Readonly<Record<string, number>>;
  dependabilityScores?: Readonly<Record<string, number>>;
  spreadMetrics?: Readonly<Record<string, number>>;
  criticalityAlpha?: number;
  methodologicalConventionId?: string | null;
  calibrationEvidenceId?: string | null;
  wMin?: number;
  wMax?: number;
  usagePolicyTier?: string;
  explicitDeclarationRationale?: string;
  sufficientAlternativeKeys?: readonly string[];
  sufficiencyThreshold?: number;
  prerequisiteStates?: ReadonlyArray<{ id: string; state: 'fulfilled' | 'failed' | 'indeterminate'; reason?: string }>;
  conditionalSubAggregationMethodId?: 'A01' | 'A02' | 'A03' | 'A04';
  transformationSteps?: ReadonlyArray<{
    stepId: string;
    order: number;
    operation: 'multiply' | 'add' | 'cap' | 'floor' | 'scale_clamp';
    value: number;
    minBound?: number;
    maxBound?: number;
    k05OrderKey?: string;
  }>;
  interactionTerm?: number;
  interactionMatrix?: Readonly<Record<string, Readonly<Record<string, number>>>>;
  interactionMinBound?: number;
  interactionMaxBound?: number;
  baseScalar?: number;
  modifierMultiplier?: number;
  minMultiplier?: number;
  maxMultiplier?: number;
  vetoThreshold?: number;
  regimeBands?: ReadonlyArray<{ minInclusive: number; maxExclusive: number; outputValue: number; label: string }>;
  nonAggregatableReason?: string;
}

export interface MathModelEvaluationResult {
  modelId: string;
  valid: boolean;
  normalizedValue: number | null;
  normalizedUnit: string | null;
  qualitativeClass: string | null;
  formulaTrace: string;
  reason: string;
  r07Output?: R07MathModelOutput;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function round4(v: number): number {
  return Math.round(v * 10000) / 10000;
}

function round6(v: number): number {
  return Math.round(v * 1000000) / 1000000;
}

function normToken(raw: string): string {
  return raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
}

function buildSortedAdjacency(
  rawAdjacency: Readonly<Record<string, readonly string[]>>,
  extraEntities: readonly string[] = []
): { nodes: string[]; adj: Map<string, string[]> } {
  const nodeSet = new Set<string>(extraEntities);
  for (const [src, targets] of Object.entries(rawAdjacency)) {
    nodeSet.add(src);
    for (const tgt of targets ?? []) {
      nodeSet.add(tgt);
    }
  }
  const nodes = Array.from(nodeSet).sort((a, b) => a.localeCompare(b));
  const adj = new Map<string, string[]>();
  for (const n of nodes) {
    const rawTargets = rawAdjacency[n] ?? [];
    adj.set(n, Array.from(new Set(rawTargets)).sort((a, b) => a.localeCompare(b)));
  }
  return { nodes, adj };
}

function runDeterministicTarjanScc(
  rawAdjacency: Readonly<Record<string, readonly string[]>>,
  extraEntities: readonly string[] = []
): {
  nodes: string[];
  adj: Map<string, string[]>;
  sccs: R07SccNodeGroup[];
  sccIdByNode: Map<string, string>;
  unresolvedLeafNodes: string[];
} {
  const { nodes, adj } = buildSortedAdjacency(rawAdjacency, extraEntities);
  let indexCounter = 0;
  const indices = new Map<string, number>();
  const lowlink = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const rawComponents: string[][] = [];

  const strongConnect = (v: string) => {
    indices.set(v, indexCounter);
    lowlink.set(v, indexCounter);
    indexCounter += 1;
    stack.push(v);
    onStack.add(v);

    for (const w of adj.get(v) ?? []) {
      if (!indices.has(w)) {
        strongConnect(w);
        lowlink.set(v, Math.min(lowlink.get(v)!, lowlink.get(w)!));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v)!, indices.get(w)!));
      }
    }

    if (lowlink.get(v) === indices.get(v)) {
      const comp: string[] = [];
      while (stack.length > 0) {
        const w = stack.pop()!;
        onStack.delete(w);
        comp.push(w);
        if (w === v) break;
      }
      comp.sort((a, b) => a.localeCompare(b));
      rawComponents.push(comp);
    }
  };

  for (const n of nodes) {
    if (!indices.has(n)) {
      strongConnect(n);
    }
  }

  // Sort components deterministically by first sorted member so sccIds never depend on traversal insertion order
  rawComponents.sort((a, b) => (a[0] ?? '').localeCompare(b[0] ?? ''));

  const sccIdByNode = new Map<string, string>();
  const sccIdByCompIdx = rawComponents.map((comp, idx) => {
    const id = `scc_${idx + 1}_${comp[0] ?? 'empty'}`;
    for (const m of comp) {
      sccIdByNode.set(m, id);
    }
    return id;
  });

  const sccs: R07SccNodeGroup[] = [];
  const unresolvedLeafNodes: string[] = [];

  for (let i = 0; i < rawComponents.length; i++) {
    const members = rawComponents[i];
    const sccId = sccIdByCompIdx[i];
    const hasSelfLoop =
      members.length === 1 && (adj.get(members[0]) ?? []).includes(members[0]);
    const isCycle = members.length > 1 || hasSelfLoop;
    const sccType: R07SccNodeGroup['sccType'] =
      members.length > 2
        ? 'multi_node_cycle'
        : members.length === 2
        ? 'mutual_cycle'
        : hasSelfLoop
        ? 'self_loop'
        : 'singleton_acyclic';

    const outgoingSet = new Set<string>();
    for (const u of members) {
      for (const w of adj.get(u) ?? []) {
        const tgtScc = sccIdByNode.get(w);
        if (tgtScc && tgtScc !== sccId) {
          outgoingSet.add(tgtScc);
        }
      }
    }
    const outgoingSccIds = Array.from(outgoingSet).sort((a, b) => a.localeCompare(b));
    const isTerminalSink = outgoingSccIds.length === 0;
    const isTrueDispositorSink = isTerminalSink && isCycle;
    if (isTerminalSink && !isCycle && members.length === 1) {
      unresolvedLeafNodes.push(members[0]);
    }

    sccs.push({
      sccId,
      members,
      size: members.length,
      hasSelfLoop,
      isCycle,
      sccType,
      outgoingSccIds,
      isTerminalSink,
      isTrueDispositorSink,
    });
  }

  return { nodes, adj, sccs, sccIdByNode, unresolvedLeafNodes };
}

/**
 * Executes a registered mathematical model deterministically against raw input telemetry.
 * Throws `UnregisteredMathModelError` if `modelId` is not registered in `K02_ANALYTICAL_RULES` or `R07_GRAPH_SET_MATH_MODELS`.
 */
export function evaluateRuleMathModel(
  modelId: string,
  rawValue: number | string | boolean | null | undefined,
  context: MathModelEvaluationContext = {}
): MathModelEvaluationResult {
  const lowered = normToken(modelId);
  if (
    ((FORBIDDEN_WEIGHTING_MODEL_PATTERNS.some((pat) => lowered.includes(pat)) ||
      /^ac[1-6]$/i.test(modelId.trim())) &&
      !MATH_MODEL_SPEC_BY_ID.has(modelId))
  ) {
    throw new UnregisteredMathModelError(
      `${modelId} (forbidden composite authority or universal relationship-strength weighting model)`
    );
  }
  const spec = MATH_MODEL_SPEC_BY_ID.get(modelId);
  if (!spec) {
    throw new UnregisteredMathModelError(modelId);
  }

  switch (modelId) {
    case 'shadbala_bphs_rupa_ratio': {
      const rupas = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      const minRupas =
        context.bphsMinRupas ??
        (context.planet ? BPHS_SHADBALA_MIN_RUPAS[context.planet] : undefined);

      if (rupas === null || rupas <= 0 || !minRupas || minRupas <= 0) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'unavailable',
          formulaTrace: 'invalid_or_excluded_shadbala_input',
          reason:
            'Requires finite positive total_rupas and a 7-classical-planet BPHS minimum threshold.',
        };
      }

      const ratio = round4(clamp(rupas / minRupas, 0, 3.0));
      const qualitativeClass =
        ratio >= 1.25
          ? 'above_bphs_minimum_strong'
          : ratio >= 1.0
          ? 'meets_bphs_minimum'
          : ratio >= 0.85
          ? 'slightly_below_bphs_minimum'
          : 'below_bphs_minimum';

      return {
        modelId,
        valid: true,
        normalizedValue: ratio,
        normalizedUnit: spec.outputUnit,
        qualitativeClass,
        formulaTrace: `${rupas} / ${minRupas} = ${ratio}`,
        reason: `BPHS Shadbala ratio ${ratio}x minimum (${minRupas} rupas).`,
      };
    }

    case 'bav_midpoint_4_deviation': {
      const bindus = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      if (bindus === null || bindus < 0 || bindus > 8) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'unavailable',
          formulaTrace: 'invalid_bav_bindus',
          reason: 'BAV bindus must be a finite number in [0, 8].',
        };
      }

      const dev = round4(clamp((bindus - 4) / 4, -1, 1));
      const qualitativeClass =
        bindus >= 6
          ? 'high_bav_support'
          : bindus === 5
          ? 'moderate_above_midpoint'
          : bindus === 4
          ? 'neutral_midpoint'
          : bindus === 3
          ? 'mild_below_midpoint'
          : 'low_bav_support';

      return {
        modelId,
        valid: true,
        normalizedValue: dev,
        normalizedUnit: spec.outputUnit,
        qualitativeClass,
        formulaTrace: `(${bindus} - 4) / 4 = ${dev}`,
        reason: `BAV ${bindus}/8 bindus (deviation ${dev >= 0 ? '+' : ''}${dev} from midpoint 4).`,
      };
    }

    case 'vimshopaka_20_ratio_tier': {
      const score = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      if (score === null || score < 0) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'unavailable',
          formulaTrace: 'invalid_vimshopaka_score',
          reason: 'Vimshopaka score must be non-negative finite number on 20-point scale.',
        };
      }

      const ratio = round4(clamp(score / 20, 0, 1));
      const qualitativeClass =
        score >= 18
          ? 'ati_poorna'
          : score >= 15
          ? 'poorna'
          : score >= 10
          ? 'madhyama'
          : score >= 5
          ? 'heen'
          : 'ati_heen';

      return {
        modelId,
        valid: true,
        normalizedValue: ratio,
        normalizedUnit: spec.outputUnit,
        qualitativeClass,
        formulaTrace: `${score} / 20 = ${ratio}`,
        reason: `Vimshopaka ${score}/20 (${qualitativeClass}).`,
      };
    }

    case 'ishta_kashta_net_balance': {
      const ishta = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      const kashta =
        typeof context.kashtaPhala === 'number' && Number.isFinite(context.kashtaPhala)
          ? context.kashtaPhala
          : null;

      if (ishta === null || kashta === null) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'unavailable',
          formulaTrace: 'missing_ishta_or_kashta',
          reason: 'Both Ishta Phala and Kashta Phala must be finite numbers.',
        };
      }

      const diff = ishta - kashta;
      const balance = round4(clamp(diff / 60, -1, 1));
      const qualitativeClass =
        Math.abs(diff) <= 3
          ? 'balanced'
          : diff > 0
          ? 'ishta_dominant'
          : 'kashta_dominant';

      return {
        modelId,
        valid: true,
        normalizedValue: balance,
        normalizedUnit: spec.outputUnit,
        qualitativeClass,
        formulaTrace: `(${ishta} - ${kashta}) / 60 = ${balance}`,
        reason: `Ishta ${ishta} vs Kashta ${kashta} (${qualitativeClass}).`,
      };
    }

    case 'vedic_d1_dignity_category':
    case 'western_essential_dignity_category': {
      if (typeof rawValue !== 'string' || !rawValue.trim()) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: null,
          formulaTrace: 'missing_dignity_label',
          reason: 'Dignity label is null or empty.',
        };
      }

      const key = normToken(rawValue);
      const map = spec.parameters.categoryMap as Record<string, number>;
      const mapped = Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null;

      return {
        modelId,
        valid: true,
        normalizedValue: mapped,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: key,
        formulaTrace: `categoryMap[${key}] = ${mapped ?? 'unmapped'}`,
        reason:
          mapped !== null
            ? `Mapped dignity "${rawValue}" to ordinal ${mapped}.`
            : `Preserved dignity label "${rawValue}" (no ordinal lookup entry).`,
      };
    }

    case 'd1_d9_reinforcement_qualitative': {
      const label = typeof rawValue === 'string' && rawValue.trim() ? normToken(rawValue) : 'observed';
      return {
        modelId,
        valid: true,
        normalizedValue: null,
        normalizedUnit: null,
        qualitativeClass: label,
        formulaTrace: `qualitative(${label}) [auto_cancellation_forbidden=true]`,
        reason: `D9 condition classified qualitatively as "${label}" without automatic cancellation.`,
      };
    }

    case 'kinematic_motion_taxonomy': {
      const speed = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      const isRetro = context.isRetrograde === true;
      let motionClass = isRetro ? 'retrograde' : 'direct';
      if (speed !== null && Math.abs(speed) <= 0.05) {
        motionClass = 'stationary_stambhi';
      }

      return {
        modelId,
        valid: true,
        normalizedValue: null,
        normalizedUnit: null,
        qualitativeClass: motionClass,
        formulaTrace: `motion(${motionClass}, speed=${speed ?? 'null'}, retro=${isRetro})`,
        reason: `Kinematic motion state "${motionClass}" recorded non-scalarly (no universal bonus/penalty).`,
      };
    }

    case 'surya_siddhanta_combustion_orb_ratio': {
      if (context.isCombust === false) {
        return {
          modelId,
          valid: true,
          normalizedValue: 0,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'not_combust',
          formulaTrace: 'is_combust=false -> 0',
          reason: 'Planet is outside Surya Siddhanta combustion orb.',
        };
      }

      const sep = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      const orb =
        typeof context.combustionOrbDeg === 'number' &&
        Number.isFinite(context.combustionOrbDeg) &&
        context.combustionOrbDeg > 0
          ? context.combustionOrbDeg
          : null;

      if (sep === null || orb === null) {
        return {
          modelId,
          valid: Boolean(context.isCombust),
          normalizedValue: context.isCombust ? 0.5 : null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: context.isCombust ? 'combust_unmeasured_orb' : 'unavailable',
          formulaTrace: 'combust_without_complete_orb_metrics',
          reason: context.isCombust
            ? 'Combustion active without complete angular orb ratio.'
            : 'Insufficient combustion metrics.',
        };
      }

      const ratio = round4(clamp(1 - sep / orb, 0, 1));
      const qualitativeClass =
        ratio >= 0.65 ? 'deep_combustion' : ratio > 0 ? 'combust_within_orb' : 'not_combust';

      return {
        modelId,
        valid: true,
        normalizedValue: ratio,
        normalizedUnit: spec.outputUnit,
        qualitativeClass,
        formulaTrace: `1 - (${sep} / ${orb}) = ${ratio}`,
        reason: `Combustion penetration ratio ${ratio} (${sep}° / ${orb}° orb).`,
      };
    }

    case 'surya_siddhanta_graha_yuddha_gate': {
      if (context.inGrahaYuddha !== true) {
        return {
          modelId,
          valid: true,
          normalizedValue: 0,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'inactive',
          formulaTrace: 'in_graha_yuddha=false -> 0',
          reason: 'Not engaged in Graha Yuddha.',
        };
      }

      const role = normToken(String(context.grahaYuddhaRole ?? rawValue ?? 'undetermined'));
      const val = role === 'winner' ? 0.5 : role === 'loser' ? -1.0 : -0.25;
      return {
        modelId,
        valid: true,
        normalizedValue: val,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: `graha_yuddha_${role}`,
        formulaTrace: `role(${role}) -> ${val}`,
        reason: `Active Graha Yuddha role: ${role}.`,
      };
    }

    case 'gandanta_sandhi_boundary_gate': {
      const deg = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      const isGandanta = context.isGandanta === true;

      if (deg === null && !isGandanta) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'unavailable',
          formulaTrace: 'missing_degree_in_sign',
          reason: 'Degree in sign unavailable for Sandhi/Gandanta check.',
        };
      }

      const edgeDist = deg !== null ? Math.min(deg, 30 - deg) : 0;
      const risk = isGandanta
        ? 1.0
        : edgeDist <= 1.0
        ? round4(clamp(1 - edgeDist, 0, 1))
        : 0;
      const qualitativeClass = isGandanta
        ? 'gandanta_junction'
        : edgeDist <= 1.0
        ? 'rashi_sandhi_boundary'
        : 'clear_of_boundary';

      return {
        modelId,
        valid: true,
        normalizedValue: risk,
        normalizedUnit: spec.outputUnit,
        qualitativeClass,
        formulaTrace: `isGandanta=${isGandanta}, edgeDist=${round4(edgeDist)} -> ${risk}`,
        reason: `Boundary risk=${risk} (${qualitativeClass}).`,
      };
    }

    case 'dispositor_chain_autonomy_lookup': {
      if (context.isSelfDisposited === true) {
        return {
          modelId,
          valid: true,
          normalizedValue: 1.0,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'self_disposited',
          formulaTrace: 'isSelfDisposited=true -> 1.0',
          reason: 'Self-disposited in own sign (Swakshetra).',
        };
      }
      if (context.inParivartana === true) {
        return {
          modelId,
          valid: true,
          normalizedValue: 0.75,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'parivartana_exchange',
          formulaTrace: 'inParivartana=true -> 0.75',
          reason: 'Connected via mutual sign exchange (Parivartana).',
        };
      }

      const term = typeof rawValue === 'string' && rawValue.trim() ? normToken(rawValue) : 'chained';
      const map = spec.parameters.categoryMap as Record<string, number>;
      const val = Object.prototype.hasOwnProperty.call(map, term) ? map[term] : 0.25;
      return {
        modelId,
        valid: true,
        normalizedValue: val,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: term,
        formulaTrace: `categoryMap[${term}] -> ${val}`,
        reason: `Dispositor termination class "${term}" (${val}).`,
      };
    }

    case 'cross_frame_divergence_index':
    case 'k02_conflict_classification':
    case 'k02_modification_catalog':
    case 'nodal_condition_qualitative':
    case 'ascendant_condition_qualitative':
    case 'phi_overlap_deduplication_projection': {
      const count = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      return {
        modelId,
        valid: true,
        normalizedValue: count,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: count !== null ? `count_${count}` : 'evaluated',
        formulaTrace: `${modelId}(count=${count ?? 'null'})`,
        reason: `Evaluated ${modelId} deterministically.`,
      };
    }

    case 'k02_reliability_trust_floor': {
      const trust = typeof rawValue === 'string' ? normToken(rawValue) : 'blocked';
      const map = spec.parameters as Record<string, number>;
      const rank = Object.prototype.hasOwnProperty.call(map, trust) ? map[trust] : 0;
      return {
        modelId,
        valid: true,
        normalizedValue: rank,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: trust,
        formulaTrace: `trustFloor(${trust}) = ${rank}`,
        reason: `Reliability trust floor "${trust}" (rank ${rank}).`,
      };
    }

    // =========================================================================
    // R07 Graph & Set Mathematical Models (K04 Relational Intelligence)
    // =========================================================================
    case 'unique_entity_counting': {
      const rawEntities = context.entities ?? [];
      const uniqueEntities = Array.from(new Set(rawEntities.filter(Boolean))).sort((a, b) =>
        a.localeCompare(b)
      );
      const duplicateInputCount = Math.max(0, rawEntities.length - uniqueEntities.length);
      return {
        modelId,
        valid: true,
        normalizedValue: uniqueEntities.length,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: uniqueEntities.length === 0 ? 'empty_set' : 'deduplicated_count',
        formulaTrace: `|Set(${rawEntities.length} inputs)| = ${uniqueEntities.length}`,
        reason: `Counted ${uniqueEntities.length} unique entities (${duplicateInputCount} duplicate references collapsed).`,
        r07Output: {
          uniqueEntities,
          duplicateInputCount,
        },
      };
    }

    case 'graph_reachability': {
      const maxDepth = clamp(Math.floor(context.maxDepth ?? 12), 0, 64);
      const maxSteps = clamp(Math.floor(context.maxSteps ?? 256), 1, 4096);
      const { adj } = buildSortedAdjacency(context.adjacency ?? {}, context.entities ?? []);
      const starts = Array.from(new Set(context.startNodes ?? [])).sort((a, b) =>
        a.localeCompare(b)
      );
      const depthByEntity: Record<string, number> = {};
      const startSet = new Set(starts);
      const queue: Array<{ node: string; depth: number }> = [];

      for (const s of starts) {
        depthByEntity[s] = 0;
        queue.push({ node: s, depth: 0 });
      }

      let steps = 0;
      let visitedLimitReached = false;
      let truncatedByDepth = false;
      const reachableSet = new Set<string>();
      if (context.includeStartInReachable) {
        for (const s of starts) reachableSet.add(s);
      }

      while (queue.length > 0) {
        const current = queue.shift()!;
        const neighbors = adj.get(current.node) ?? [];
        if (neighbors.length === 0) continue;

        if (current.depth >= maxDepth) {
          truncatedByDepth = true;
          continue;
        }

        for (const next of neighbors) {
          if (steps >= maxSteps) {
            visitedLimitReached = true;
            break;
          }
          steps += 1;
          reachableSet.add(next);
          if (depthByEntity[next] === undefined) {
            depthByEntity[next] = current.depth + 1;
            queue.push({ node: next, depth: current.depth + 1 });
          }
        }
        if (visitedLimitReached) break;
      }

      const reachableEntities = Array.from(reachableSet).sort((a, b) => a.localeCompare(b));
      const visitedAllEntities = Array.from(
        new Set([...startSet, ...reachableEntities])
      ).sort((a, b) => a.localeCompare(b));

      return {
        modelId,
        valid: true,
        normalizedValue: reachableEntities.length,
        normalizedUnit: spec.outputUnit,
        qualitativeClass:
          visitedLimitReached || truncatedByDepth ? 'bounded_partial_reachability' : 'complete_reachability',
        formulaTrace: `bfs(starts=${starts.length}, maxDepth=${maxDepth}, maxSteps=${maxSteps}) -> ${reachableEntities.length}`,
        reason: `Reached ${reachableEntities.length} unique entities within maxDepth=${maxDepth}, steps=${steps}.`,
        r07Output: {
          reachableEntities,
          visitedAllEntities,
          depthByEntity,
          visitedLimitReached,
          truncatedByDepth,
        },
      };
    }

    case 'dependency_path_length': {
      const start = context.startNodes?.[0];
      if (!start) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'unavailable',
          formulaTrace: 'missing_start_node',
          reason: 'dependency_path_length requires a startNode.',
          r07Output: { pathLength: null, shortestPath: null },
        };
      }
      const maxDepth = clamp(Math.floor(context.maxDepth ?? 12), 0, 64);
      const maxSteps = clamp(Math.floor(context.maxSteps ?? 256), 1, 4096);
      const { adj } = buildSortedAdjacency(context.adjacency ?? {}, context.entities ?? []);
      const target = context.targetNode;

      if (target && target === start) {
        return {
          modelId,
          valid: true,
          normalizedValue: 0,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'zero_hop_self',
          formulaTrace: `dist(${start} -> ${target}) = 0`,
          reason: `Source and target match (${start}); hop length = 0.`,
          r07Output: { pathLength: 0, shortestPath: [start], visitedLimitReached: false, truncatedByDepth: false },
        };
      }

      const visited = new Set<string>([start]);
      const parent = new Map<string, string>();
      const queue: Array<{ node: string; depth: number }> = [{ node: start, depth: 0 }];
      let maxObservedDepth = 0;
      let deepestNode = start;
      let steps = 0;
      let visitedLimitReached = false;
      let truncatedByDepth = false;
      let foundTargetDepth: number | null = null;

      while (queue.length > 0) {
        const cur = queue.shift()!;
        if (cur.depth > maxObservedDepth) {
          maxObservedDepth = cur.depth;
          deepestNode = cur.node;
        }
        const neighbors = adj.get(cur.node) ?? [];
        if (neighbors.length === 0) continue;
        if (cur.depth >= maxDepth) {
          truncatedByDepth = true;
          continue;
        }
        for (const next of neighbors) {
          if (steps >= maxSteps) {
            visitedLimitReached = true;
            break;
          }
          steps += 1;
          if (!visited.has(next)) {
            visited.add(next);
            parent.set(next, cur.node);
            if (target && next === target) {
              foundTargetDepth = cur.depth + 1;
              break;
            }
            queue.push({ node: next, depth: cur.depth + 1 });
          }
        }
        if (foundTargetDepth !== null || visitedLimitReached) break;
      }

      if (target && foundTargetDepth === null) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'unreachable',
          formulaTrace: `dist(${start} -> ${target}) = unreachable`,
          reason: `No directed path from ${start} to ${target} within bounds (maxDepth=${maxDepth}, maxSteps=${maxSteps}).`,
          r07Output: { pathLength: null, shortestPath: null, visitedLimitReached, truncatedByDepth },
        };
      }

      const endNode = target ?? deepestNode;
      const len = foundTargetDepth ?? maxObservedDepth;
      const path: string[] = [];
      let trace: string | undefined = endNode;
      while (trace !== undefined) {
        path.unshift(trace);
        if (trace === start) break;
        trace = parent.get(trace);
      }

      return {
        modelId,
        valid: true,
        normalizedValue: len,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: `hops_${len}`,
        formulaTrace: `dist(${start} -> ${endNode}) = ${len}`,
        reason: `Computed directed dependency path length ${len} from ${start} to ${endNode}.`,
        r07Output: {
          pathLength: len,
          shortestPath: path,
          visitedLimitReached,
          truncatedByDepth,
        },
      };
    }

    case 'scc_detection': {
      const { sccs, unresolvedLeafNodes } = runDeterministicTarjanScc(
        context.adjacency ?? {},
        context.entities ?? []
      );
      const cyclicSccCount = sccs.filter((s) => s.isCycle).length;
      const selfLoopCount = sccs.filter((s) => s.hasSelfLoop).length;
      const terminalSinkSccIds = sccs
        .filter((s) => s.isTrueDispositorSink)
        .map((s) => s.sccId);

      return {
        modelId,
        valid: true,
        normalizedValue: sccs.length,
        normalizedUnit: spec.outputUnit,
        qualitativeClass:
          cyclicSccCount > 0 ? `sccs_${sccs.length}_cycles_${cyclicSccCount}` : `acyclic_${sccs.length}`,
        formulaTrace: `tarjan_scc(total=${sccs.length}, cyclic=${cyclicSccCount}, trueSinks=${terminalSinkSccIds.length})`,
        reason: `Detected ${sccs.length} SCCs (${cyclicSccCount} cyclic, ${selfLoopCount} self-loops, ${terminalSinkSccIds.length} true terminal sinks).`,
        r07Output: {
          sccs,
          cyclicSccCount,
          selfLoopCount,
          terminalSinkSccIds,
          unresolvedLeafNodes,
        },
      };
    }

    case 'terminal_basin_assignment': {
      const { nodes, sccs, sccIdByNode } = runDeterministicTarjanScc(
        context.adjacency ?? {},
        context.entities ?? []
      );
      const sccById = new Map(sccs.map((s) => [s.sccId, s]));
      const sinkBasinBySccId = new Map<string, R07TerminalBasinSummary>();

      let basinIdx = 0;
      for (const scc of sccs) {
        if (!scc.isTrueDispositorSink) continue;
        basinIdx += 1;
        const basinId = `basin_${basinIdx}_${scc.hasSelfLoop ? 'self' : 'cycle'}_${scc.members[0]}`;
        sinkBasinBySccId.set(scc.sccId, {
          basinId,
          sinkSccId: scc.sccId,
          terminalKind: scc.hasSelfLoop && scc.size === 1 ? 'self_disposited' : 'cycle',
          sinkMembers: [...scc.members],
          assignedEntities: [],
          assignedCount: 0,
        });
      }

      // Memoized condensation DAG reachability from each SCC to true terminal sink basins
      const reachableBasinsCache = new Map<string, string[]>();
      const resolveSccBasins = (sccId: string, activeStack: Set<string>): string[] => {
        if (reachableBasinsCache.has(sccId)) return reachableBasinsCache.get(sccId)!;
        const sink = sinkBasinBySccId.get(sccId);
        if (sink) {
          const out = [sink.basinId];
          reachableBasinsCache.set(sccId, out);
          return out;
        }
        const scc = sccById.get(sccId);
        if (!scc || scc.outgoingSccIds.length === 0 || activeStack.has(sccId)) {
          reachableBasinsCache.set(sccId, []);
          return [];
        }
        activeStack.add(sccId);
        const found = new Set<string>();
        for (const nextSccId of scc.outgoingSccIds) {
          for (const bId of resolveSccBasins(nextSccId, activeStack)) {
            found.add(bId);
          }
        }
        activeStack.delete(sccId);
        const out = Array.from(found).sort((a, b) => a.localeCompare(b));
        reachableBasinsCache.set(sccId, out);
        return out;
      };

      const basinByEntity: Record<string, string[]> = {};
      const unassignedEntities: string[] = [];
      const multiBasinEntities: string[] = [];
      let assignedCount = 0;

      for (const node of nodes) {
        const sccId = sccIdByNode.get(node)!;
        const basinIds = resolveSccBasins(sccId, new Set());
        basinByEntity[node] = basinIds;
        if (basinIds.length === 0) {
          unassignedEntities.push(node);
        } else {
          assignedCount += 1;
          if (basinIds.length > 1) {
            multiBasinEntities.push(node);
          } else {
            const summary = Array.from(sinkBasinBySccId.values()).find(
              (b) => b.basinId === basinIds[0]
            );
            if (summary) {
              summary.assignedEntities.push(node);
              summary.assignedCount += 1;
            }
          }
        }
      }

      const basins = Array.from(sinkBasinBySccId.values()).map((b) => ({
        ...b,
        assignedEntities: [...b.assignedEntities].sort((a, b2) => a.localeCompare(b2)),
      }));
      const isComplete = unassignedEntities.length === 0 && multiBasinEntities.length === 0 && nodes.length > 0;

      return {
        modelId,
        valid: true,
        normalizedValue: assignedCount,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: isComplete
          ? basins.length === 1
            ? 'complete_single_basin'
            : 'complete_multi_basin'
          : 'incomplete_basin_assignment',
        formulaTrace: `basins=${basins.length}, assigned=${assignedCount}/${nodes.length}, unassigned=${unassignedEntities.length}`,
        reason: `Assigned ${assignedCount}/${nodes.length} entities across ${basins.length} terminal basin(s) (${unassignedEntities.length} unassigned).`,
        r07Output: {
          sccs,
          basins,
          basinByEntity,
          unassignedEntities,
          multiBasinEntities,
          isComplete,
        },
      };
    }

    case 'dependency_concentration_dci': {
      const rawBasinCounts = context.basinCounts;
      const entries: Array<[string, number]> = Array.isArray(rawBasinCounts)
        ? rawBasinCounts.map((c, idx) => [`basin_${idx + 1}`, Number(c)])
        : Object.entries(rawBasinCounts ?? {}).map(([k, v]) => [k, Number(v)]);

      const validEntries = entries.filter(([, v]) => Number.isFinite(v) && v >= 0);
      const assignedPopulation = validEntries.reduce((acc, [, v]) => acc + v, 0);
      const explicitMissing =
        typeof context.excludedOrMissingCount === 'number' &&
        Number.isFinite(context.excludedOrMissingCount) &&
        context.excludedOrMissingCount > 0
          ? context.excludedOrMissingCount
          : 0;
      const expectedPopulation =
        typeof context.totalExpectedPopulation === 'number' &&
        Number.isFinite(context.totalExpectedPopulation) &&
        context.totalExpectedPopulation > 0
          ? context.totalExpectedPopulation
          : typeof rawValue === 'number' && Number.isFinite(rawValue) && rawValue > 0
          ? rawValue
          : assignedPopulation + explicitMissing;

      if (expectedPopulation <= 0 || validEntries.length === 0 && explicitMissing === 0) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'unavailable',
          formulaTrace: 'empty_basin_population',
          reason: 'No positive entity population provided for DCI calculation.',
          r07Output: {
            dciOutput: {
              dci: null,
              isComplete: false,
              renormalized: false,
              expectedPopulation: 0,
              assignedPopulation: 0,
              missingPopulation: 0,
              proportionsByBasin: {},
            },
          },
        };
      }

      const missingPopulation = Math.max(0, expectedPopulation - assignedPopulation);
      const isComplete = missingPopulation === 0 && assignedPopulation > 0;
      const proportionsByBasin: Record<string, number> = {};
      let dciSum = 0;

      // CRITICAL: Divide by expectedPopulation, NEVER silently renormalize by assignedPopulation when incomplete.
      for (const [bId, count] of validEntries) {
        const p = count / expectedPopulation;
        proportionsByBasin[bId] = round6(p);
        dciSum += p * p;
      }

      const dci = round6(dciSum);
      const qualitativeClass = !isComplete
        ? 'incomplete_non_renormalized'
        : dci >= 0.999999
        ? 'single_basin_monocentric'
        : dci >= 0.5
        ? 'concentrated_polycentric'
        : 'dispersed_polycentric';

      return {
        modelId,
        valid: true,
        normalizedValue: dci,
        normalizedUnit: spec.outputUnit,
        qualitativeClass,
        formulaTrace: `sum((c_i / ${expectedPopulation})^2) = ${dci} [isComplete=${isComplete}, renormalized=false]`,
        reason: isComplete
          ? `Computed complete DCI=${dci} across ${validEntries.length} basin(s) (${assignedPopulation}/${expectedPopulation} entities).`
          : `Computed non-renormalized incomplete DCI=${dci} (${assignedPopulation}/${expectedPopulation} assigned, ${missingPopulation} missing).`,
        r07Output: {
          dciOutput: {
            dci,
            isComplete,
            renormalized: false,
            expectedPopulation,
            assignedPopulation,
            missingPopulation,
            proportionsByBasin,
          },
        },
      };
    }

    case 'set_intersection': {
      const a = Array.from(new Set(context.setA ?? [])).sort((x, y) => x.localeCompare(y));
      const bSet = new Set(context.setB ?? []);
      const items = a.filter((x) => bSet.has(x));
      return {
        modelId,
        valid: true,
        normalizedValue: items.length,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: items.length === 0 ? 'disjoint' : 'intersecting',
        formulaTrace: `|setA ∩ setB| = ${items.length}`,
        reason: `Computed set intersection of size ${items.length}.`,
        r07Output: { items },
      };
    }

    case 'set_union': {
      const items = Array.from(
        new Set([...(context.setA ?? []), ...(context.setB ?? [])])
      ).sort((x, y) => x.localeCompare(y));
      return {
        modelId,
        valid: true,
        normalizedValue: items.length,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: items.length === 0 ? 'empty' : 'union_computed',
        formulaTrace: `|setA ∪ setB| = ${items.length}`,
        reason: `Computed set union of size ${items.length}.`,
        r07Output: { items },
      };
    }

    case 'jaccard_overlap': {
      const a = Array.from(new Set(context.setA ?? [])).sort((x, y) => x.localeCompare(y));
      const b = Array.from(new Set(context.setB ?? [])).sort((x, y) => x.localeCompare(y));
      const bSet = new Set(b);
      const intersection = a.filter((x) => bSet.has(x));
      const union = Array.from(new Set([...a, ...b]));
      const jaccard = union.length === 0 ? 0 : round6(intersection.length / union.length);
      return {
        modelId,
        valid: true,
        normalizedValue: jaccard,
        normalizedUnit: spec.outputUnit,
        qualitativeClass:
          union.length === 0
            ? 'empty_sets'
            : jaccard === 1
            ? 'identical'
            : jaccard === 0
            ? 'disjoint'
            : 'partial_overlap',
        formulaTrace: `${intersection.length} / ${union.length || 1} = ${jaccard}`,
        reason: `Computed Jaccard overlap ${jaccard} (${intersection.length}/${union.length}).`,
        r07Output: {
          items: intersection,
          jaccard,
          intersectionSize: intersection.length,
          unionSize: union.length,
        },
      };
    }

    case CANONICAL_STRENGTH_MATH_MODEL_IDS.normalizeAngle360: {
      try {
        const result = normalizeAngle360(rawValue as number);
        return {
          modelId,
          valid: true,
          normalizedValue: result,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'normalized_angle_360',
          formulaTrace: `normalizeAngle360(${String(rawValue)}) = ${result}`,
          reason: `Normalized finite angle ${String(rawValue)}° to ${result}°.`,
        };
      } catch (err) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_non_finite',
          formulaTrace: `normalizeAngle360(${String(rawValue)}) -> rejected`,
          reason: err instanceof CanonicalStrengthMathError ? err.message : 'Invalid angle input.',
        };
      }
    }

    case CANONICAL_STRENGTH_MATH_MODEL_IDS.shortestCircularArcDeg: {
      try {
        const a = context.angleA ?? (rawValue as number);
        const b = context.angleB as number;
        const result = shortestCircularArcDeg(a, b);
        return {
          modelId,
          valid: true,
          normalizedValue: result,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'shortest_circular_arc',
          formulaTrace: `shortestCircularArcDeg(${String(a)}, ${String(b)}) = ${result}`,
          reason: `Computed shortest circular arc ${result}° between ${String(a)}° and ${String(b)}°.`,
        };
      } catch (err) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_non_finite',
          formulaTrace: 'shortestCircularArcDeg -> rejected',
          reason: err instanceof CanonicalStrengthMathError ? err.message : 'Invalid angle inputs.',
        };
      }
    }

    case CANONICAL_STRENGTH_MATH_MODEL_IDS.directedCircularArcDeg: {
      try {
        const fromDeg = context.fromDeg ?? (rawValue as number);
        const toDeg = context.toDeg as number;
        const result = directedCircularArcDeg(fromDeg, toDeg);
        return {
          modelId,
          valid: true,
          normalizedValue: result,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'directed_circular_arc',
          formulaTrace: `directedCircularArcDeg(${String(fromDeg)}, ${String(toDeg)}) = ${result}`,
          reason: `Computed directed forward arc ${result}° from ${String(fromDeg)}° to ${String(toDeg)}°.`,
        };
      } catch (err) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_non_finite',
          formulaTrace: 'directedCircularArcDeg -> rejected',
          reason: err instanceof CanonicalStrengthMathError ? err.message : 'Invalid angle inputs.',
        };
      }
    }

    case CANONICAL_STRENGTH_MATH_MODEL_IDS.virupaToRupa: {
      try {
        const result = virupaToRupa(rawValue as number);
        return {
          modelId,
          valid: true,
          normalizedValue: result,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: result < 0 ? 'negative_signed_rupas' : 'non_negative_rupas',
          formulaTrace: `${String(rawValue)} / 60 = ${result}`,
          reason: `Converted ${String(rawValue)} Virupas to ${result} Rupas at full floating precision.`,
        };
      } catch (err) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_non_finite',
          formulaTrace: 'virupaToRupa -> rejected',
          reason: err instanceof CanonicalStrengthMathError ? err.message : 'Invalid Virupa value.',
        };
      }
    }

    case CANONICAL_STRENGTH_MATH_MODEL_IDS.rupaToVirupa: {
      try {
        const result = rupaToVirupa(rawValue as number);
        return {
          modelId,
          valid: true,
          normalizedValue: result,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: result < 0 ? 'negative_signed_virupas' : 'non_negative_virupas',
          formulaTrace: `${String(rawValue)} * 60 = ${result}`,
          reason: `Converted ${String(rawValue)} Rupas to ${result} Virupas at full floating precision.`,
        };
      } catch (err) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_non_finite',
          formulaTrace: 'rupaToVirupa -> rejected',
          reason: err instanceof CanonicalStrengthMathError ? err.message : 'Invalid Rupa value.',
        };
      }
    }

    case 'candidate_reinforcement_multiplier': {
      const a = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      const r = typeof context.multiplier === 'number' && Number.isFinite(context.multiplier) ? context.multiplier : 1.0;
      if (a === null) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_inputs',
          formulaTrace: 'candidate_reinforcement_multiplier -> invalid base',
          reason: 'Base value must be a finite number.',
        };
      }
      const res = round6(a * r);
      return {
        modelId,
        valid: true,
        normalizedValue: res,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: 'candidate_uncalibrated_multiplied',
        formulaTrace: `${a} * ${r} = ${res}`,
        reason: `Candidate reinforcement multiplier A' = A * R (${res}). Synthetic uncalibrated candidate.`,
      };
    }

    case 'candidate_attenuation_factor': {
      const a = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      const m = typeof context.attenuationM === 'number' && Number.isFinite(context.attenuationM) ? clamp(context.attenuationM, 0, 1) : 0;
      if (a === null) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_inputs',
          formulaTrace: 'candidate_attenuation_factor -> invalid base',
          reason: 'Base value must be a finite number.',
        };
      }
      const res = round6(a * (1 - m));
      return {
        modelId,
        valid: true,
        normalizedValue: res,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: 'candidate_uncalibrated_attenuated',
        formulaTrace: `${a} * (1 - ${m}) = ${res}`,
        reason: `Candidate attenuation factor A' = A * (1 - m) (${res}). Synthetic uncalibrated candidate.`,
      };
    }

    case 'candidate_limitation_cap': {
      const a = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      const c = typeof context.capC === 'number' && Number.isFinite(context.capC) ? context.capC : a;
      if (a === null || c === null) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_inputs',
          formulaTrace: 'candidate_limitation_cap -> invalid inputs',
          reason: 'Base value and cap C must be finite numbers.',
        };
      }
      const res = round6(Math.min(a, c));
      return {
        modelId,
        valid: true,
        normalizedValue: res,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: 'candidate_capped',
        formulaTrace: `min(${a}, ${c}) = ${res}`,
        reason: `Candidate limitation cap A' = min(A, C) (${res}).`,
      };
    }

    case 'candidate_synergy_joint_term': {
      const fa = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : 0;
      const fb = typeof context.termB === 'number' && Number.isFinite(context.termB) ? context.termB : 0;
      const j = typeof context.jointJ === 'number' && Number.isFinite(context.jointJ) ? context.jointJ : 0;
      const res = round6(fa + fb + j);
      return {
        modelId,
        valid: true,
        normalizedValue: res,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: 'candidate_synergy_sum',
        formulaTrace: `${fa} + ${fb} + ${j} = ${res}`,
        reason: `Candidate synergy joint term F(A,B) = F(A) + F(B) + J(A,B) (${res}). Synthetic uncalibrated candidate.`,
      };
    }

    case 'candidate_saturation_exponential': {
      const x = typeof rawValue === 'number' && Number.isFinite(rawValue) ? Math.max(0, rawValue) : 0;
      const l = typeof context.limitL === 'number' && Number.isFinite(context.limitL) ? context.limitL : 1.0;
      const k = typeof context.rateK === 'number' && Number.isFinite(context.rateK) ? Math.max(0, context.rateK) : 0.1;
      const res = round6(l * (1 - Math.exp(-k * x)));
      return {
        modelId,
        valid: true,
        normalizedValue: res,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: 'candidate_exponential_saturation',
        formulaTrace: `${l} * (1 - exp(-${k} * ${x})) = ${res}`,
        reason: `Candidate exponential saturation F(x) = L * (1 - exp(-kx)) (${res}). Synthetic uncalibrated candidate.`,
      };
    }

    case 'competing_influence_triple': {
      const s = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : 0;
      const c = typeof context.challengeC === 'number' && Number.isFinite(context.challengeC) ? context.challengeC : 0;
      const netBalance = round6(s - c);
      const combinedIntensity = round6(s + c);
      const sharedIntensity = round6(Math.min(s, c));
      return {
        modelId,
        valid: true,
        normalizedValue: netBalance,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: 'competing_influence_triad',
        formulaTrace: `net=${s}-${c}=${netBalance}, combined=${s}+${c}=${combinedIntensity}, shared=min(${s},${c})=${sharedIntensity}`,
        reason: `Competing-influence mathematics: netBalance=${netBalance}, combinedIntensity=${combinedIntensity}, sharedIntensity=${sharedIntensity}.`,
        r07Output: {
          netBalance,
          combinedIntensity,
          sharedIntensity,
        },
      };
    }

    case 'safe_competing_ratio': {
      const sRaw = typeof rawValue === 'number' ? rawValue : null;
      const cRaw = typeof context.challengeC === 'number' ? context.challengeC : null;
      const unitS = context.unitS ?? null;
      const unitC = context.unitC ?? null;

      if (context.scaleCompatible === false || (unitS !== null && unitC !== null && unitS !== unitC)) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: null,
          qualitativeClass: 'blocked_incompatible_units',
          formulaTrace: `safe_competing_ratio rejected mixed units/scales (unitS=${unitS ?? 'unspecified'}, unitC=${unitC ?? 'unspecified'})`,
          reason: 'Competing influence mathematics strictly forbids combining incompatible scales or units.',
        };
      }

      if (
        sRaw === null ||
        cRaw === null ||
        !Number.isFinite(sRaw) ||
        !Number.isFinite(cRaw) ||
        sRaw < 0 ||
        cRaw < 0
      ) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_inputs',
          formulaTrace: `safe_competing_ratio -> invalid S=${String(rawValue)} or C=${String(context.challengeC)}`,
          reason: 'safe_competing_ratio requires finite non-negative S >= 0 and C >= 0.',
        };
      }

      const netOrientation = round6(sRaw - cRaw);
      const combinedIntensity = round6(sRaw + cRaw);
      const coexistenceIntensity = round6(Math.min(sRaw, cRaw));
      const absoluteImbalance = round6(Math.abs(sRaw - cRaw));
      const denominatorZeroGuardApplied = sRaw + cRaw === 0;
      const relativeOrientation = denominatorZeroGuardApplied ? null : round6((sRaw - cRaw) / (sRaw + cRaw));
      const relativeBalance = denominatorZeroGuardApplied
        ? null
        : round6((2 * Math.min(sRaw, cRaw)) / (sRaw + cRaw));

      return {
        modelId,
        valid: true,
        normalizedValue: relativeBalance,
        normalizedUnit: unitS ?? spec.outputUnit,
        qualitativeClass: denominatorZeroGuardApplied ? 'zero_denominator_guarded' : 'competing_ratio_evaluated',
        formulaTrace: denominatorZeroGuardApplied
          ? 'S=0, C=0 => net=0, combined=0, coexistence=0, relOrient=null, relBalance=null (zero-denominator guard)'
          : `net=${netOrientation}, combined=${combinedIntensity}, coexistence=${coexistenceIntensity}, relOrient=${relativeOrientation}, relBalance=${relativeBalance}`,
        reason: denominatorZeroGuardApplied
          ? 'Denominator S + C === 0 handled safely: relativeOrientation=null, relativeBalance=null (no NaN/Infinity).'
          : `Compatible competing-influence ratios evaluated cleanly (net=${netOrientation}, combined=${combinedIntensity}, relBalance=${relativeBalance}).`,
        r07Output: {
          netBalance: netOrientation,
          combinedIntensity,
          sharedIntensity: coexistenceIntensity,
          safeCompetingRatioOutput: {
            strengthS: sRaw,
            challengeC: cRaw,
            unit: unitS ?? unitC,
            scaleCompatible: true,
            netOrientation,
            combinedIntensity,
            coexistenceIntensity,
            absoluteImbalance,
            relativeOrientation,
            relativeBalance,
            denominatorZeroGuardApplied,
          },
        },
      };
    }

    case 'degree_response_candidate_linear':
    case 'degree_response_candidate_quadratic':
    case 'degree_response_candidate_binary': {
      const orb =
        typeof context.orbDeg === 'number' && Number.isFinite(context.orbDeg)
          ? context.orbDeg
          : typeof rawValue === 'number' && Number.isFinite(rawValue)
          ? rawValue
          : null;
      const orbLimit =
        typeof context.orbLimitDeg === 'number' &&
        Number.isFinite(context.orbLimitDeg) &&
        context.orbLimitDeg > 0
          ? context.orbLimitDeg
          : null;

      if (orb === null || orb < 0 || orbLimit === null) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_inputs',
          formulaTrace: `${modelId} -> invalid orb or orbLimitDeg`,
          reason: 'Requires finite orb >= 0 and finite orbLimitDeg > 0 (never fabricates hidden cutoff).',
        };
      }

      const ratio = orb / orbLimit;
      let res = 0;
      let trace = '';
      if (modelId === 'degree_response_candidate_linear') {
        res = round6(Math.max(0, 1 - ratio));
        trace = `max(0, 1 - ${orb}/${orbLimit}) = ${res}`;
      } else if (modelId === 'degree_response_candidate_quadratic') {
        res = orb <= orbLimit ? round6(Math.max(0, 1 - ratio * ratio)) : 0;
        trace = `${orb} <= ${orbLimit} ? max(0, 1 - (${orb}/${orbLimit})^2) : 0 = ${res}`;
      } else {
        res = orb <= orbLimit ? 1 : 0;
        trace = `${orb} <= ${orbLimit} ? 1 : 0 = ${res}`;
      }

      return {
        modelId,
        valid: true,
        normalizedValue: res,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: res > 0 ? 'candidate_uncalibrated_within_orb' : 'candidate_uncalibrated_outside_orb',
        formulaTrace: trace,
        reason: `Candidate synthetic degree curve ${modelId} yielded ${res} (uncalibrated_synthetic_only).`,
      };
    }

    // =========================================================================
    // K06 Structural Intelligence Graph & Distribution Models
    // =========================================================================
    case 'herfindahl_concentration_index': {
      const rawShares = (context.shares ?? []).filter((v) => Number.isFinite(v) && v >= 0);
      const countsMap = context.basinCounts;
      let shares: number[] = [];
      let isComplete = true;

      if (rawShares.length > 0) {
        const sumShares = rawShares.reduce((a, b) => a + b, 0);
        if (sumShares <= 0) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'zero_total_share',
            formulaTrace: 'sum(shares) <= 0',
            reason: 'Herfindahl concentration requires positive share sum.',
            r07Output: {
              herfindahlOutput: {
                concentration: 0,
                effectiveHubs: null,
                shares: [],
                isComplete: false,
                renormalized: false,
              },
            },
          };
        }
        shares = rawShares.map((s) => s / sumShares);
        isComplete = Math.abs(sumShares - 1) <= 1e-4;
      } else if (countsMap) {
        const vals = (Array.isArray(countsMap) ? countsMap : Object.values(countsMap)).filter(
          (v) => Number.isFinite(v) && v >= 0
        );
        const sumVals = vals.reduce((a, b) => a + b, 0);
        const expected =
          typeof context.totalExpectedPopulation === 'number' && context.totalExpectedPopulation > 0
            ? context.totalExpectedPopulation
            : sumVals;
        if (expected <= 0) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'empty_population',
            formulaTrace: 'expected <= 0',
            reason: 'Herfindahl concentration requires positive population.',
          };
        }
        shares = vals.map((v) => v / expected);
        isComplete = Math.abs(sumVals - expected) <= 1e-6;
      } else {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'missing_shares',
          formulaTrace: 'no_shares_or_counts_supplied',
          reason: 'Provide explicit shares or counts for herfindahl_concentration_index.',
        };
      }

      const c = round6(shares.reduce((acc, p) => acc + p * p, 0));
      const effectiveHubs = c > 0 ? round4(1 / c) : null;
      const qualClass =
        c >= 0.5
          ? 'high_concentration'
          : c >= 0.25
          ? 'moderate_concentration'
          : 'distributed_hubs';

      return {
        modelId,
        valid: true,
        normalizedValue: c,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: qualClass,
        formulaTrace: `C = sum(p_i^2) = ${c}, effectiveHubs = ${effectiveHubs ?? 'null'}`,
        reason: `Herfindahl concentration C=${c} (effective hubs=${effectiveHubs ?? 'null'}).`,
        r07Output: {
          herfindahlOutput: {
            concentration: c,
            effectiveHubs,
            shares: shares.map((s) => round6(s)),
            isComplete,
            renormalized: false,
          },
        },
      };
    }

    case 'graph_dominator_analysis': {
      const origin = context.startNodes?.[0];
      if (!origin) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'missing_origin',
          formulaTrace: 'graph_dominator_analysis -> missing startNode',
          reason: 'graph_dominator_analysis requires a startNodes[0] origin.',
        };
      }

      const { nodes, adj } = buildSortedAdjacency(context.adjacency ?? {}, [
        ...(context.entities ?? []),
        origin,
      ]);
      // BFS reachability from origin
      const reachableSet = new Set<string>([origin]);
      const bfsQueue: string[] = [origin];
      const reachableOrder: string[] = [];
      while (bfsQueue.length > 0) {
        const cur = bfsQueue.shift()!;
        reachableOrder.push(cur);
        for (const nxt of adj.get(cur) ?? []) {
          if (!reachableSet.has(nxt)) {
            reachableSet.add(nxt);
            bfsQueue.push(nxt);
          }
        }
      }

      // Build predecessors over reachable subgraph
      const preds = new Map<string, string[]>();
      for (const n of reachableOrder) preds.set(n, []);
      for (const u of reachableOrder) {
        for (const v of adj.get(u) ?? []) {
          if (reachableSet.has(v)) {
            preds.get(v)!.push(u);
          }
        }
      }

      const dom = new Map<string, Set<string>>();
      dom.set(origin, new Set([origin]));
      for (const n of reachableOrder) {
        if (n !== origin) dom.set(n, new Set(reachableOrder));
      }

      let changed = true;
      let iterGuard = 0;
      while (changed && iterGuard < 256) {
        changed = false;
        iterGuard += 1;
        for (const n of reachableOrder) {
          if (n === origin) continue;
          const pList = preds.get(n) ?? [];
          if (pList.length === 0) continue;
          let inter: Set<string> | null = null;
          for (const p of pList) {
            const pDom = dom.get(p);
            if (!pDom) continue;
            if (inter === null) {
              inter = new Set(pDom);
            } else {
              for (const x of Array.from(inter)) {
                if (!pDom.has(x)) inter.delete(x);
              }
            }
          }
          const nextDom = inter ?? new Set<string>();
          nextDom.add(n);
          const prevDom = dom.get(n)!;
          if (
            nextDom.size !== prevDom.size ||
            Array.from(nextDom).some((x) => !prevDom.has(x))
          ) {
            dom.set(n, nextDom);
            changed = true;
          }
        }
      }

      const strictDominatorsByNode: Record<string, string[]> = {};
      const dominatorTreeParentByNode: Record<string, string | null> = {};
      for (const n of [...reachableOrder].sort((a, b) => a.localeCompare(b))) {
        const fullDom = Array.from(dom.get(n) ?? []).filter((d) => d !== n && d !== origin);
        strictDominatorsByNode[n] = fullDom.sort((a, b) => a.localeCompare(b));
        if (n === origin) {
          dominatorTreeParentByNode[n] = null;
        } else {
          // Immediate dominator is the strict dominator (including origin) whose dominator set size is max
          const allStrict = Array.from(dom.get(n) ?? []).filter((d) => d !== n);
          let idom: string | null = null;
          let bestSize = -1;
          for (const cand of allStrict) {
            const sz = dom.get(cand)?.size ?? 0;
            if (sz > bestSize || (sz === bestSize && idom !== null && cand.localeCompare(idom) < 0)) {
              bestSize = sz;
              idom = cand;
            }
          }
          dominatorTreeParentByNode[n] = idom;
        }
      }

      const target = context.targetNode;
      const mandatoryIntermediatesToTarget =
        target && reachableSet.has(target)
          ? strictDominatorsByNode[target] ?? []
          : target
          ? null
          : null;

      const sortedReachable = [...reachableOrder].sort((a, b) => a.localeCompare(b));
      const allMandatoryCount = Object.values(strictDominatorsByNode).reduce(
        (acc, arr) => acc + arr.length,
        0
      );

      return {
        modelId,
        valid: true,
        normalizedValue:
          mandatoryIntermediatesToTarget !== null
            ? mandatoryIntermediatesToTarget.length
            : allMandatoryCount,
        normalizedUnit: spec.outputUnit,
        qualitativeClass:
          mandatoryIntermediatesToTarget !== null
            ? mandatoryIntermediatesToTarget.length > 0
              ? 'has_mandatory_dominators'
              : 'direct_or_redundant_paths'
            : `reachable_${nodes.length}_computed`,
        formulaTrace: `dominators(origin=${origin}, reachable=${sortedReachable.length})`,
        reason: `Computed iterative dominator sets from origin "${origin}" across ${sortedReachable.length} reachable node(s).`,
        r07Output: {
          dominatorOutput: {
            origin,
            reachableNodes: sortedReachable,
            strictDominatorsByNode,
            mandatoryIntermediatesToTarget,
            dominatorTreeParentByNode,
          },
        },
      };
    }

    case 'betweenness_centrality': {
      const directed = context.directed !== false;
      const { nodes, adj } = buildSortedAdjacency(context.adjacency ?? {}, context.entities ?? []);
      const effAdj = new Map<string, string[]>();
      for (const n of nodes) effAdj.set(n, [...(adj.get(n) ?? [])]);
      if (!directed) {
        for (const [u, vs] of adj.entries()) {
          for (const v of vs) {
            if (!effAdj.get(v)!.includes(u)) effAdj.get(v)!.push(u);
          }
        }
        for (const n of nodes) effAdj.get(n)!.sort((a, b) => a.localeCompare(b));
      }

      const cb: Record<string, number> = {};
      for (const n of nodes) cb[n] = 0;

      for (const s of nodes) {
        const stack: string[] = [];
        const pred = new Map<string, string[]>();
        const sigma = new Map<string, number>();
        const dist = new Map<string, number>();
        for (const t of nodes) {
          pred.set(t, []);
          sigma.set(t, 0);
          dist.set(t, -1);
        }
        sigma.set(s, 1);
        dist.set(s, 0);
        const queue: string[] = [s];

        while (queue.length > 0) {
          const v = queue.shift()!;
          stack.push(v);
          const dv = dist.get(v)!;
          for (const w of effAdj.get(v) ?? []) {
            if (w === v) continue;
            if (dist.get(w)! < 0) {
              queue.push(w);
              dist.set(w, dv + 1);
            }
            if (dist.get(w)! === dv + 1) {
              sigma.set(w, sigma.get(w)! + sigma.get(v)!);
              pred.get(w)!.push(v);
            }
          }
        }

        const delta = new Map<string, number>();
        for (const t of nodes) delta.set(t, 0);
        while (stack.length > 0) {
          const w = stack.pop()!;
          const sw = sigma.get(w)!;
          if (sw > 0) {
            for (const v of pred.get(w)!) {
              const contrib = (sigma.get(v)! / sw) * (1 + delta.get(w)!);
              delta.set(v, delta.get(v)! + contrib);
            }
          }
          if (w !== s) {
            cb[w] = cb[w] + delta.get(w)!;
          }
        }
      }

      for (const n of nodes) {
        cb[n] = round6(directed ? cb[n] : cb[n] / 2);
      }

      const topNodes = nodes
        .map((nodeId) => ({ nodeId, score: cb[nodeId] }))
        .sort((a, b) => b.score - a.score || a.nodeId.localeCompare(b.nodeId));

      return {
        modelId,
        valid: true,
        normalizedValue: topNodes[0]?.score ?? 0,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: topNodes[0] && topNodes[0].score > 0 ? 'intermediaries_present' : 'no_intermediaries',
        formulaTrace: `brandes_betweenness(nodes=${nodes.length}, directed=${directed})`,
        reason: `Computed Brandes betweenness centrality across ${nodes.length} nodes (top=${topNodes[0]?.nodeId ?? 'none'}).`,
        r07Output: {
          betweennessOutput: {
            scoresByNode: cb,
            topNodes,
            directed,
          },
        },
      };
    }

    case 'eigenvector_centrality': {
      const { nodes, adj } = buildSortedAdjacency(context.adjacency ?? {}, context.entities ?? []);
      const maxIterations = clamp(Math.floor(context.maxIterations ?? 100), 10, 500);
      const tolerance =
        typeof context.tolerance === 'number' && Number.isFinite(context.tolerance) && context.tolerance > 0
          ? context.tolerance
          : 1e-6;

      if (nodes.length === 0) {
        return {
          modelId,
          valid: true,
          normalizedValue: 0,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'empty_graph',
          formulaTrace: 'eigenvector(nodes=0)',
          reason: 'Empty graph yields empty eigenvector centrality.',
          r07Output: {
            eigenvectorOutput: { scoresByNode: {}, topNodes: [], iterations: 0, converged: true },
          },
        };
      }

      // Build inbound neighbors + transpose so hubs pointed to by influential nodes gain eigenvector mass
      // (plus gentle undirected symmetry or reversed influence; in dependency graphs X -> Y means Y is authority/hub)
      const inbound = new Map<string, string[]>();
      for (const n of nodes) inbound.set(n, []);
      let edgeCount = 0;
      for (const [u, vs] of adj.entries()) {
        for (const v of vs) {
          edgeCount += 1;
          inbound.get(v)!.push(u);
        }
      }

      if (edgeCount === 0) {
        const zeroScores: Record<string, number> = {};
        for (const n of nodes) zeroScores[n] = 0;
        return {
          modelId,
          valid: true,
          normalizedValue: 0,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'edgeless_graph',
          formulaTrace: `eigenvector(nodes=${nodes.length}, edges=0)`,
          reason: 'Edgeless qualified projection yields 0 eigenvector centrality.',
          r07Output: {
            eigenvectorOutput: {
              scoresByNode: zeroScores,
              topNodes: nodes.map((nodeId) => ({ nodeId, score: 0 })),
              iterations: 0,
              converged: true,
            },
          },
        };
      }

      let vec = new Map<string, number>();
      const initVal = 1 / Math.sqrt(nodes.length);
      for (const n of nodes) vec.set(n, initVal);

      let iterations = 0;
      let converged = false;
      for (let it = 1; it <= maxIterations; it++) {
        iterations = it;
        const next = new Map<string, number>();
        let normSq = 0;
        for (const n of nodes) {
          let sum = 0.01 * vec.get(n)!; // slight self-damping prevents bipartite/DAG zero collapse
          for (const src of inbound.get(n) ?? []) {
            sum += vec.get(src)!;
          }
          next.set(n, sum);
          normSq += sum * sum;
        }
        const norm = Math.sqrt(normSq) || 1;
        let maxDiff = 0;
        for (const n of nodes) {
          const val = next.get(n)! / norm;
          maxDiff = Math.max(maxDiff, Math.abs(val - vec.get(n)!));
          next.set(n, val);
        }
        vec = next;
        if (maxDiff < tolerance) {
          converged = true;
          break;
        }
      }

      const scoresByNode: Record<string, number> = {};
      for (const n of nodes) {
        scoresByNode[n] = round6(vec.get(n) ?? 0);
      }
      const topNodes = nodes
        .map((nodeId) => ({ nodeId, score: scoresByNode[nodeId] }))
        .sort((a, b) => b.score - a.score || a.nodeId.localeCompare(b.nodeId));

      return {
        modelId,
        valid: true,
        normalizedValue: topNodes[0]?.score ?? 0,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: converged ? 'eigenvector_converged' : 'eigenvector_max_iter',
        formulaTrace: `eigenvector(nodes=${nodes.length}, iters=${iterations}, converged=${converged})`,
        reason: `Computed L2-normalized eigenvector centrality (${iterations} iterations, top=${topNodes[0]?.nodeId ?? 'none'}).`,
        r07Output: {
          eigenvectorOutput: {
            scoresByNode,
            topNodes,
            iterations,
            converged,
          },
        },
      };
    }

    case 'counterfactual_structural_delta': {
      if (
        typeof context.baselineValue === 'number' &&
        Number.isFinite(context.baselineValue) &&
        typeof context.constrainedValue === 'number' &&
        Number.isFinite(context.constrainedValue)
      ) {
        const delta = round6(context.baselineValue - context.constrainedValue);
        return {
          modelId,
          valid: true,
          normalizedValue: delta,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: delta > 0 ? 'positive_structural_impact' : delta === 0 ? 'zero_structural_impact' : 'negative_delta',
          formulaTrace: `${context.baselineValue} - ${context.constrainedValue} = ${delta}`,
          reason: `Counterfactual structural delta=${delta} (mutatedOriginalChart=false).`,
          r07Output: {
            counterfactualOutput: {
              constrainedNode: context.constrainedNode ?? null,
              baselineValue: context.baselineValue,
              constrainedValue: context.constrainedValue,
              delta,
              affectedNodes: context.constrainedNode ? [context.constrainedNode] : [],
              mutatedOriginalChart: false,
            },
          },
        };
      }

      const constrainedNode = context.constrainedNode;
      const origin = context.startNodes?.[0];
      if (!constrainedNode || !origin) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_inputs',
          formulaTrace: 'counterfactual_structural_delta -> missing baseline/constrained or startNode/constrainedNode',
          reason: 'Requires baselineValue+constrainedValue or startNodes[0]+constrainedNode.',
        };
      }

      const baseReach = evaluateRuleMathModel('graph_reachability', null, {
        adjacency: context.adjacency,
        entities: context.entities,
        startNodes: [origin],
        includeStartInReachable: false,
      });
      const baseList = new Set(baseReach.r07Output?.reachableEntities ?? []);

      const filteredAdj: Record<string, string[]> = {};
      for (const [k, vs] of Object.entries(context.adjacency ?? {})) {
        if (k === constrainedNode) continue;
        filteredAdj[k] = vs.filter((v) => v !== constrainedNode);
      }
      const conReach = evaluateRuleMathModel('graph_reachability', null, {
        adjacency: filteredAdj,
        entities: (context.entities ?? []).filter((e) => e !== constrainedNode),
        startNodes: origin === constrainedNode ? [] : [origin],
        includeStartInReachable: false,
      });
      const conList = new Set(conReach.r07Output?.reachableEntities ?? []);
      const affectedNodes = Array.from(baseList)
        .filter((n) => !conList.has(n))
        .sort((a, b) => a.localeCompare(b));
      const delta = baseList.size - conList.size;

      return {
        modelId,
        valid: true,
        normalizedValue: delta,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: delta > 0 ? 'reachability_reduced' : 'redundant_unchanged',
        formulaTrace: `F(G)=${baseList.size} - F(G|-${constrainedNode})=${conList.size} -> ${delta}`,
        reason: `Constraining "${constrainedNode}" reduces reachable set from ${origin} by ${delta} node(s).`,
        r07Output: {
          counterfactualOutput: {
            constrainedNode,
            baselineValue: baseList.size,
            constrainedValue: conList.size,
            delta,
            affectedNodes,
            mutatedOriginalChart: false,
          },
        },
      };
    }

    case 'independent_path_counting': {
      const source = context.startNodes?.[0];
      const target = context.targetNode;
      if (!source || !target) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'missing_endpoints',
          formulaTrace: 'independent_path_counting -> missing startNode or targetNode',
          reason: 'independent_path_counting requires startNodes[0] and targetNode.',
        };
      }
      if (source === target) {
        return {
          modelId,
          valid: true,
          normalizedValue: 1,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'trivial_self_endpoint',
          formulaTrace: `${source} === ${target} -> 1`,
          reason: 'Source and target are identical.',
          r07Output: {
            independentPathOutput: {
              sourceNode: source,
              targetNode: target,
              vertexDisjointPathCount: 1,
              edgeDisjointPathCount: 1,
              representativePaths: [[source]],
            },
          },
        };
      }

      const { nodes, adj } = buildSortedAdjacency(context.adjacency ?? {}, [
        ...(context.entities ?? []),
        source,
        target,
      ]);

      // Unit-capacity edge-disjoint max-flow (Edmonds-Karp)
      const computeMaxFlow = (vertexDisjoint: boolean): { flow: number; paths: string[][] } => {
        // Node splitting if vertexDisjoint: u -> u_in, u_out with cap 1 (except source & target unbounded)
        const vNodes: string[] = [];
        for (const n of nodes) {
          if (vertexDisjoint) {
            vNodes.push(`${n}#in`, `${n}#out`);
          } else {
            vNodes.push(n);
          }
        }
        const cap = new Map<string, Map<string, number>>();
        const addEdge = (u: string, v: string, c: number) => {
          if (!cap.has(u)) cap.set(u, new Map());
          if (!cap.has(v)) cap.set(v, new Map());
          cap.get(u)!.set(v, (cap.get(u)!.get(v) ?? 0) + c);
          if (!cap.get(v)!.has(u)) cap.get(v)!.set(u, 0);
        };
        if (vertexDisjoint) {
          for (const n of nodes) {
            const c = n === source || n === target ? 1000 : 1;
            addEdge(`${n}#in`, `${n}#out`, c);
          }
          for (const [u, vs] of adj.entries()) {
            for (const v of vs) {
              if (u === v) continue;
              addEdge(`${u}#out`, `${v}#in`, 1);
            }
          }
        } else {
          for (const [u, vs] of adj.entries()) {
            for (const v of vs) {
              if (u === v) continue;
              addEdge(u, v, 1);
            }
          }
        }

        const srcNode = vertexDisjoint ? `${source}#out` : source;
        const snkNode = vertexDisjoint ? `${target}#in` : target;
        let flow = 0;
        const paths: string[][] = [];

        while (flow < 64) {
          const parent = new Map<string, string>();
          const queue: string[] = [srcNode];
          const visited = new Set<string>([srcNode]);
          let found = false;

          while (queue.length > 0 && !found) {
            const u = queue.shift()!;
            const nbrs = Array.from(cap.get(u)?.keys() ?? []).sort((a, b) => a.localeCompare(b));
            for (const v of nbrs) {
              if (!visited.has(v) && (cap.get(u)!.get(v) ?? 0) > 0) {
                visited.add(v);
                parent.set(v, u);
                if (v === snkNode) {
                  found = true;
                  break;
                }
                queue.push(v);
              }
            }
          }
          if (!found) break;

          const augPath: string[] = [];
          let cur: string | undefined = snkNode;
          while (cur !== undefined) {
            const cleanName = cur.replace(/#(in|out)$/, '');
            if (augPath[0] !== cleanName) augPath.unshift(cleanName);
            const p = parent.get(cur);
            if (p !== undefined) {
              cap.get(p)!.set(cur, (cap.get(p)!.get(cur) ?? 0) - 1);
              cap.get(cur)!.set(p, (cap.get(cur)!.get(p) ?? 0) + 1);
            }
            cur = p;
          }
          flow += 1;
          paths.push(augPath);
        }

        return { flow, paths };
      };

      const vRes = computeMaxFlow(true);
      const eRes = computeMaxFlow(false);

      return {
        modelId,
        valid: true,
        normalizedValue: vRes.flow,
        normalizedUnit: spec.outputUnit,
        qualitativeClass:
          vRes.flow >= 2
            ? 'multiple_independent_pathways'
            : vRes.flow === 1
            ? 'single_pathway_no_vertex_redundancy'
            : 'unreachable',
        formulaTrace: `vertexDisjoint(${source}->${target})=${vRes.flow}, edgeDisjoint=${eRes.flow}`,
        reason: `Found ${vRes.flow} vertex-disjoint and ${eRes.flow} edge-disjoint pathway(s) from ${source} to ${target}.`,
        r07Output: {
          independentPathOutput: {
            sourceNode: source,
            targetNode: target,
            vertexDisjointPathCount: vRes.flow,
            edgeDisjointPathCount: eRes.flow,
            representativePaths: vRes.paths,
          },
        },
      };
    }

    case 'distribution_statistics': {
      const values = (context.values ?? []).filter((v) => typeof v === 'number' && Number.isFinite(v));
      if (values.length === 0) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'empty_values',
          formulaTrace: 'distribution_statistics(N=0)',
          reason: 'distribution_statistics requires non-empty finite numeric values.',
        };
      }

      const n = values.length;
      const sorted = [...values].sort((a, b) => a - b);
      const sum = values.reduce((acc, x) => acc + x, 0);
      const mean = round4(sum / n);
      const rawMean = sum / n;
      const sqSum = values.reduce((acc, x) => acc + (x - rawMean) * (x - rawMean), 0);
      const variance = round6(sqSum / n);
      const populationSd = round2Or4(Math.sqrt(sqSum / n));
      const sampleSd = n > 1 ? round4(Math.sqrt(sqSum / (n - 1))) : null;

      const percentile = (p: number): number => {
        if (n === 1) return sorted[0];
        const idx = p * (n - 1);
        const lo = Math.floor(idx);
        const hi = Math.ceil(idx);
        const frac = idx - lo;
        return sorted[lo] * (1 - frac) + sorted[hi] * frac;
      };
      const percentileSpreadP90MinusP10 = round4(percentile(0.9) - percentile(0.1));

      const posSum = values.reduce((acc, x) => acc + (x > 0 ? x : 0), 0);
      let shannonEntropy = 0;
      let concentrationIndex = 0;
      if (posSum > 0) {
        for (const x of values) {
          if (x > 0) {
            const p = x / posSum;
            shannonEntropy -= p * Math.log2(p);
            concentrationIndex += p * p;
          }
        }
      }
      shannonEntropy = round6(shannonEntropy);
      concentrationIndex = round6(concentrationIndex);

      const qualClass =
        populationSd >= 20
          ? 'high_dispersion_polarised'
          : populationSd >= 10
          ? 'moderate_dispersion'
          : 'low_dispersion_uniform';

      return {
        modelId,
        valid: true,
        normalizedValue: round4(Math.sqrt(sqSum / n)),
        normalizedUnit: spec.outputUnit,
        qualitativeClass: qualClass,
        formulaTrace: `mean=${mean}, populationSd=${round4(Math.sqrt(sqSum / n))}, spread=${percentileSpreadP90MinusP10}`,
        reason: `Distribution stats across N=${n}: mean=${mean}, populationSd=${round4(Math.sqrt(sqSum / n))}, P90-P10=${percentileSpreadP90MinusP10}.`,
        r07Output: {
          distributionStats: {
            count: n,
            min: round4(sorted[0]),
            max: round4(sorted[n - 1]),
            mean,
            variance,
            populationSd,
            sampleSd,
            percentileSpreadP90MinusP10,
            shannonEntropy,
            concentrationIndex,
          },
        },
      };
    }

    // =========================================================================
    // Q01 (CQIF) Normalization (N01-N08), k05_three_valued_qualification, Weighting (W01-W06), Aggregation (A01-A08) & weighted_harmonic_mean
    // =========================================================================
    case 'N01': {
      const val = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      const threshold = context.threshold ?? context.referenceValue;
      const minV = typeof context.minValue === 'number' && Number.isFinite(context.minValue) ? context.minValue : 0;
      if (val === null || typeof threshold !== 'number' || !Number.isFinite(threshold) || threshold <= minV) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_n01_inputs',
          formulaTrace: `N01 -> invalid value=${String(rawValue)} or threshold=${String(threshold)}`,
          reason: 'N01 requires finite numeric value and referenceValue/threshold > minValue (never fabricates denominator).',
          r07Output: {
            q01NormalizedOutput: {
              methodId: 'N01',
              clamped: false,
              clampBounds: context.clampBounds ?? null,
              isCardinalized: false,
              measurementState: 'missing',
            },
          },
        };
      }
      const rawRatio = (val - minV) / (threshold - minV);
      const bounds = context.clampBounds ?? null;
      const finalVal = bounds
        ? round6(clamp(rawRatio, bounds.min, bounds.max))
        : round6(rawRatio);
      const clamped = bounds ? rawRatio < bounds.min || rawRatio > bounds.max : false;
      const cleanVal = Object.is(finalVal, -0) ? 0 : finalVal;
      return {
        modelId,
        valid: true,
        normalizedValue: cleanVal,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: cleanVal >= 1 ? 'meets_or_exceeds_threshold' : 'below_threshold',
        formulaTrace: `(${val} - ${minV}) / (${threshold} - ${minV}) = ${cleanVal}${clamped ? ' [clamped]' : ''}`,
        reason: `N01 reference-relative ratio = ${cleanVal}.`,
        r07Output: {
          q01NormalizedOutput: {
            methodId: 'N01',
            clamped,
            clampBounds: bounds,
            isCardinalized: false,
            measurementState: 'measured',
          },
        },
      };
    }

    case 'N02': {
      const val = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      if (context.unsignedBounded === true) {
        const minV = context.minValue ?? context.clampBounds?.min;
        const maxV = context.maxValue ?? context.clampBounds?.max;
        if (
          val === null ||
          typeof minV !== 'number' ||
          !Number.isFinite(minV) ||
          typeof maxV !== 'number' ||
          !Number.isFinite(maxV) ||
          maxV <= minV
        ) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'invalid_n02_bounded_inputs',
            formulaTrace: 'N02(unsignedBounded) -> invalid min/max bounds',
            reason: 'N02 bounded-range requires finite value and min < max bounds.',
          };
        }
        const rawUnit = (val - minV) / (maxV - minV);
        const unitVal = round6(clamp(rawUnit, 0, 1));
        const cleanUnit = Object.is(unitVal, -0) ? 0 : unitVal;
        return {
          modelId,
          valid: true,
          normalizedValue: cleanUnit,
          normalizedUnit: 'bounded_unit_interval_[0,1]',
          qualitativeClass: cleanUnit >= 0.5 ? 'upper_bounded_half' : 'lower_bounded_half',
          formulaTrace: `clamp((${val} - ${minV}) / (${maxV} - ${minV}), 0, 1) = ${cleanUnit}`,
          reason: `N02 bounded-range [0,1] = ${cleanUnit}.`,
          r07Output: {
            q01NormalizedOutput: {
              methodId: 'N02',
              clamped: rawUnit < 0 || rawUnit > 1,
              clampBounds: { min: 0, max: 1 },
              isCardinalized: false,
              measurementState: 'measured',
            },
          },
        };
      }
      const mid = context.midpoint;
      const half = context.halfSpan;
      if (
        val === null ||
        typeof mid !== 'number' ||
        !Number.isFinite(mid) ||
        typeof half !== 'number' ||
        !Number.isFinite(half) ||
        half <= 0
      ) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_n02_inputs',
          formulaTrace: 'N02 -> invalid signed-balance inputs',
          reason: 'N02 requires finite value, finite midpoint, and halfSpan > 0.',
          r07Output: {
            q01NormalizedOutput: {
              methodId: 'N02',
              clamped: false,
              clampBounds: { min: -1, max: 1 },
              isCardinalized: false,
              measurementState: 'missing',
            },
          },
        };
      }
      const rawDev = (val - mid) / half;
      const finalVal = round6(clamp(rawDev, -1, 1));
      const cleanVal = Object.is(finalVal, -0) ? 0 : finalVal;
      return {
        modelId,
        valid: true,
        normalizedValue: cleanVal,
        normalizedUnit: 'signed_unit_interval_[-1,1]',
        qualitativeClass: cleanVal > 0 ? 'supportive_deviation' : cleanVal < 0 ? 'constraining_deviation' : 'neutral_midpoint',
        formulaTrace: `clamp((${val} - ${mid}) / ${half}, -1, 1) = ${cleanVal}`,
        reason: `N02 signed deviation = ${cleanVal}.`,
        r07Output: {
          q01NormalizedOutput: {
            methodId: 'N02',
            clamped: rawDev < -1 || rawDev > 1,
            clampBounds: { min: -1, max: 1 },
            isCardinalized: false,
            measurementState: 'measured',
          },
        },
      };
    }

    case 'N03': {
      const a = typeof context.angleA === 'number' ? context.angleA : typeof rawValue === 'number' ? rawValue : NaN;
      const b = typeof context.angleB === 'number' ? context.angleB : NaN;
      const orbLimit = context.orbLimit ?? context.orbLimitDeg;
      if (
        !Number.isFinite(a) ||
        !Number.isFinite(b) ||
        typeof orbLimit !== 'number' ||
        !Number.isFinite(orbLimit) ||
        orbLimit <= 0
      ) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_n03_inputs',
          formulaTrace: 'N03 -> invalid angles or orbLimit',
          reason: 'N03 requires finite angles and explicit orbLimit > 0 (never fabricates hidden cutoff orb).',
        };
      }
      const angleANorm = round6(normalizeAngle360(a));
      const angleBNorm = round6(normalizeAngle360(b));
      const orb = round6(shortestCircularArcDeg(a, b));
      const directed = round6(directedCircularArcDeg(a, b));
      const closeness = round6(clamp(1 - orb / orbLimit, 0, 1));
      return {
        modelId,
        valid: true,
        normalizedValue: Object.is(closeness, -0) ? 0 : closeness,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: orb <= orbLimit ? 'within_orb_proximity_descriptive_only' : 'outside_orb_descriptive_only',
        formulaTrace: `clamp(1 - shortestCircularArcDeg(${a}, ${b})=${orb} / ${orbLimit}, 0, 1) = ${closeness}`,
        reason: `N03 descriptive circular proximity=${closeness} (shortestArc=${orb}°, directedArc=${directed}°, orbLimit=${orbLimit}°; descriptive-only, zero validated astrological weight).`,
        r07Output: {
          q01NormalizedOutput: {
            methodId: 'N03',
            clamped: orb > orbLimit,
            clampBounds: { min: 0, max: 1 },
            isCardinalized: false,
            isDescriptiveOnly: true,
            circularDiagnostics: {
              angleADeg: angleANorm,
              angleBDeg: angleBNorm,
              shortestArcDeg: orb,
              directedArcDeg: directed,
            },
            measurementState: 'measured',
          },
        },
      };
    }

    case 'N04': {
      if (context.isCardinalized) {
        const policyId = context.cardinalizationPolicyId?.trim();
        const mappedVal = context.cardinalizedValue;
        if (!policyId || typeof mappedVal !== 'number' || !Number.isFinite(mappedVal)) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'qi04_ordinal_cardinalization_blocked',
            formulaTrace: 'N04 -> rejected silent cardinalization without registered policy',
            reason: 'QI04 forbids silent cardinalization of ordinal scales under N04; an explicit registered Q01CardinalizationPolicy is required.',
            r07Output: {
              q01NormalizedOutput: {
                methodId: 'N04',
                clamped: false,
                clampBounds: null,
                isCardinalized: false,
                measurementState: 'excluded',
              },
            },
          };
        }
        const cleanMapped = round6(mappedVal);
        return {
          modelId,
          valid: true,
          normalizedValue: Object.is(cleanMapped, -0) ? 0 : cleanMapped,
          normalizedUnit: 'registered_cardinalized_ordinal',
          qualitativeClass: `cardinalized_via_${policyId}`,
          formulaTrace: `N04(policy=${policyId}, level=${context.categoryLabel ?? String(rawValue ?? '')}) = ${cleanMapped}`,
          reason: `N04 cardinalized ordinal level explicitly via registered policy "${policyId}".`,
          r07Output: {
            q01NormalizedOutput: {
              methodId: 'N04',
              clamped: false,
              clampBounds: null,
              isCardinalized: true,
              cardinalizationPolicyId: policyId,
              ordinalRank: context.ordinalRank,
              totalLevels: context.totalLevels,
              categoryLabel: context.categoryLabel ?? (typeof rawValue === 'string' ? rawValue : null),
              measurementState: 'measured',
            },
          },
        };
      }
      const rank = context.ordinalRank;
      const total = context.totalLevels;
      if (typeof rank !== 'number' || !Number.isInteger(rank) || rank < 1 || typeof total !== 'number' || !Number.isInteger(total) || rank > total) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_n04_ordinal_rank',
          formulaTrace: 'N04 -> invalid ordinalRank/totalLevels',
          reason: 'N04 requires integer ordinalRank in [1, totalLevels].',
        };
      }
      return {
        modelId,
        valid: true,
        normalizedValue: null,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: context.categoryLabel ?? `ordinal_rank_${rank}_of_${total}`,
        formulaTrace: `ordinal(${rank}/${total}, label=${context.categoryLabel ?? String(rawValue ?? '')}, isCardinalized=false) -> null scalar`,
        reason: `N04 preserves discrete ordinal rank ${rank}/${total} cleanly without cardinal [0,1] fabrication.`,
        r07Output: {
          q01NormalizedOutput: {
            methodId: 'N04',
            clamped: false,
            clampBounds: null,
            isCardinalized: false,
            cardinalizationPolicyId: null,
            ordinalRank: rank,
            totalLevels: total,
            categoryLabel: context.categoryLabel ?? (typeof rawValue === 'string' ? rawValue : null),
            measurementState: 'measured',
          },
        },
      };
    }

    case 'N05': {
      if (context.shares || context.basinCounts) {
        if (context.basinCounts && typeof context.totalExpectedPopulation === 'number') {
          const dciRes = evaluateRuleMathModel('dependency_concentration_dci', null, context);
          return {
            ...dciRes,
            modelId: 'N05',
            r07Output: {
              ...dciRes.r07Output,
              q01NormalizedOutput: {
                methodId: 'N05',
                clamped: false,
                clampBounds: { min: 0, max: 1 },
                isCardinalized: false,
                measurementState: dciRes.valid ? 'measured' : 'missing',
              },
            },
          };
        }
        const hRes = evaluateRuleMathModel('herfindahl_concentration_index', null, context);
        return {
          ...hRes,
          modelId: 'N05',
          r07Output: {
            ...hRes.r07Output,
            q01NormalizedOutput: {
              methodId: 'N05',
              clamped: false,
              clampBounds: { min: 0, max: 1 },
              isCardinalized: false,
              measurementState: hRes.valid ? 'measured' : 'missing',
            },
          },
        };
      }
      const edges = typeof context.edgeCount === 'number' ? context.edgeCount : typeof rawValue === 'number' ? rawValue : null;
      const maxE = context.maxPossibleEdges;
      if (edges === null || !Number.isFinite(edges) || edges < 0 || typeof maxE !== 'number' || !Number.isFinite(maxE) || maxE <= 0) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_n05_inputs',
          formulaTrace: 'N05 -> invalid structural concentration/density inputs',
          reason: 'N05 requires shares, basinCounts+totalExpectedPopulation, or finite edgeCount >= 0 & maxPossibleEdges > 0.',
        };
      }
      const density = round6(clamp(edges / maxE, 0, 1));
      return {
        modelId,
        valid: true,
        normalizedValue: density,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: density >= 0.66 ? 'dense_structure' : density >= 0.33 ? 'moderate_density' : 'sparse_structure',
        formulaTrace: `clamp(${edges} / ${maxE}, 0, 1) = ${density}`,
        reason: `N05 structural density = ${density}.`,
        r07Output: {
          q01NormalizedOutput: {
            methodId: 'N05',
            clamped: edges > maxE,
            clampBounds: { min: 0, max: 1 },
            isCardinalized: false,
            measurementState: 'measured',
          },
        },
      };
    }

    case 'N06': {
      const val = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      const satModel = context.saturationModelId;
      const rateK = context.saturationRateK ?? context.rateK;
      const asymL = context.asymptoteL ?? context.limitL ?? 1;
      if (
        val === null ||
        val < 0 ||
        (satModel !== 'hyperbolic_saturation' && satModel !== 'exponential_saturation') ||
        typeof rateK !== 'number' ||
        !Number.isFinite(rateK) ||
        rateK <= 0 ||
        typeof asymL !== 'number' ||
        !Number.isFinite(asymL) ||
        asymL <= 0
      ) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_n06_saturation_inputs',
          formulaTrace: 'N06 -> invalid saturation domain or parameters',
          reason:
            'N06 requires explicit saturationModelId ("hyperbolic_saturation"|"exponential_saturation"), value >= 0, saturationRateK > 0, asymptoteL > 0, and zero default astrological constants.',
        };
      }
      const satValRaw =
        satModel === 'hyperbolic_saturation'
          ? asymL * (val / (val + rateK))
          : asymL * (1 - Math.exp(-rateK * val));
      const satVal = round6(satValRaw);
      const cleanSat = Object.is(satVal, -0) ? 0 : satVal;
      return {
        modelId,
        valid: true,
        normalizedValue: cleanSat,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: `${satModel}_uncalibrated_synthetic`,
        formulaTrace:
          satModel === 'hyperbolic_saturation'
            ? `${asymL} * (${val} / (${val} + ${rateK})) = ${cleanSat}`
            : `${asymL} * (1 - exp(-${rateK} * ${val})) = ${cleanSat}`,
        reason: `N06 parameterized ${satModel} = ${cleanSat} (uncalibrated_synthetic_only; no default astrological constants).`,
        r07Output: {
          q01NormalizedOutput: {
            methodId: 'N06',
            clamped: false,
            clampBounds: { min: 0, max: asymL },
            isCardinalized: false,
            saturationDetails: {
              saturationModelId: satModel,
              asymptoteL: asymL,
              saturationRateK: rateK,
            },
            measurementState: 'measured',
          },
        },
      };
    }

    case 'N07': {
      const val = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      const knots = context.anchorKnots ?? [];
      const boundarySemantics = context.boundarySemantics ?? 'clamp';
      if (val === null || knots.length < 2 || !context.provenanceNote?.trim()) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_n07_piecewise_inputs',
          formulaTrace: 'N07 -> missing value, anchorKnots(<2), or provenanceNote',
          reason: 'N07 piecewise normalization requires finite value, >=2 sorted strictly increasing anchorKnots, boundarySemantics, and mandatory provenanceNote.',
        };
      }
      for (let i = 0; i < knots.length; i++) {
        if (!Number.isFinite(knots[i].x) || !Number.isFinite(knots[i].y)) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'invalid_n07_knots',
            formulaTrace: 'N07 -> non-finite anchor knot',
            reason: 'N07 anchorKnots must have finite x and y values.',
          };
        }
        if (i > 0 && knots[i].x <= knots[i - 1].x) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'non_monotonic_n07_knots',
            formulaTrace: 'N07 -> anchorKnots.x not strictly increasing',
            reason: 'N07 requires anchorKnots with strictly increasing x coordinates.',
          };
        }
      }
      const firstK = knots[0];
      const lastK = knots[knots.length - 1];
      let outVal: number;
      let clampedDir: 'low' | 'high' | null = null;

      if (val < firstK.x || val > lastK.x) {
        if (boundarySemantics === 'reject_out_of_range') {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'n07_out_of_range_rejected',
            formulaTrace: `N07(${val}) rejected outside [${firstK.x}, ${lastK.x}] under boundarySemantics="reject_out_of_range"`,
            reason: `N07 rejected out-of-range value ${val} under explicit boundarySemantics="reject_out_of_range".`,
          };
        }
        if (boundarySemantics === 'extrapolate') {
          if (val < firstK.x) {
            const nextK = knots[1];
            const slope = (nextK.y - firstK.y) / (nextK.x - firstK.x);
            outVal = firstK.y + slope * (val - firstK.x);
            clampedDir = 'low';
          } else {
            const prevK = knots[knots.length - 2];
            const slope = (lastK.y - prevK.y) / (lastK.x - prevK.x);
            outVal = lastK.y + slope * (val - lastK.x);
            clampedDir = 'high';
          }
        } else {
          outVal = val < firstK.x ? firstK.y : lastK.y;
          clampedDir = val < firstK.x ? 'low' : 'high';
        }
      } else {
        outVal = firstK.y;
        for (let i = 0; i < knots.length - 1; i++) {
          const k0 = knots[i];
          const k1 = knots[i + 1];
          if (val >= k0.x && val <= k1.x) {
            const t = (val - k0.x) / (k1.x - k0.x);
            outVal = k0.y + t * (k1.y - k0.y);
            break;
          }
        }
      }
      const res = round6(outVal);
      return {
        modelId,
        valid: true,
        normalizedValue: Object.is(res, -0) ? 0 : res,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: clampedDir
          ? `piecewise_${boundarySemantics}_${clampedDir}`
          : 'piecewise_in_range',
        formulaTrace: `N07_piecewise(${val}, knots=${knots.length}, boundary=${boundarySemantics}) = ${res}`,
        reason: `N07 piecewise normalization = ${res} (boundarySemantics="${boundarySemantics}", provenance: ${context.provenanceNote}).`,
        r07Output: {
          q01NormalizedOutput: {
            methodId: 'N07',
            clamped: boundarySemantics === 'clamp' && clampedDir !== null,
            clampBounds: { min: Math.min(firstK.y, lastK.y), max: Math.max(firstK.y, lastK.y) },
            isCardinalized: false,
            boundarySemantics,
            outOfRangeClamped: boundarySemantics === 'clamp' && clampedDir !== null,
            clampedDirection: clampedDir,
            measurementState: 'measured',
          },
        },
      };
    }

    case 'N08': {
      const val = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
      const contract = context.distributionContract;
      if (!contract || val === null) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'invalid_n08_distribution_inputs',
          formulaTrace: 'N08 -> missing value or distributionContract',
          reason: 'N08 requires finite value and explicit distributionContract.',
        };
      }
      if (contract.chartPopulationCalibrationAttempt) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'n08_live_chart_calibration_blocked',
          formulaTrace: 'N08 -> live chart-population calibration blocked',
          reason: 'N08 live chart-population calibration is strictly blocked until a validated empirical reference dataset exists.',
        };
      }
      if (!contract.referencePopulationCompatible || contract.cohortSize < 2 || !contract.provenanceNote?.trim()) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'n08_incompatible_population_contract',
          formulaTrace: 'N08 -> incompatible population contract or cohortSize < 2',
          reason: 'N08 requires referencePopulationCompatible=true, cohortSize >= 2, and explicit provenanceNote.',
        };
      }

      if (contract.method === 'percentile') {
        const refVals = (contract.referenceValues ?? []).filter((x) => typeof x === 'number' && Number.isFinite(x));
        if (refVals.length < 2) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'n08_missing_reference_values',
            formulaTrace: 'N08(percentile) -> referenceValues length < 2',
            reason: 'N08 percentile normalization requires referenceValues with at least 2 finite cohort observations.',
          };
        }
        const tieHandling = contract.tieHandling ?? 'midrank';
        let below = 0;
        let equal = 0;
        for (const r of refVals) {
          if (r < val) below += 1;
          else if (r === val) equal += 1;
        }
        const rawPct =
          tieHandling === 'minrank'
            ? below / refVals.length
            : tieHandling === 'maxrank'
            ? (below + equal) / refVals.length
            : (below + 0.5 * equal) / refVals.length;
        const pct = round6(clamp(rawPct, 0, 1));
        return {
          modelId,
          valid: true,
          normalizedValue: Object.is(pct, -0) ? 0 : pct,
          normalizedUnit: 'synthetic_percentile_[0,1]',
          qualitativeClass: `percentile_${tieHandling}_synthetic_only`,
          formulaTrace: `N08_pct(${val}, below=${below}, equal=${equal}, N=${refVals.length}, tie=${tieHandling}) = ${pct}`,
          reason: `N08 synthetic percentile=${pct} under population "${contract.populationId}" (tieHandling="${tieHandling}").`,
          r07Output: {
            q01NormalizedOutput: {
              methodId: 'N08',
              clamped: rawPct < 0 || rawPct > 1,
              clampBounds: { min: 0, max: 1 },
              isCardinalized: false,
              distributionDetails: {
                populationId: contract.populationId,
                method: 'percentile',
                tieHandling,
                cohortSize: refVals.length,
                belowCount: below,
                equalCount: equal,
                uncalibratedSyntheticOnly: true,
              },
              measurementState: 'measured',
            },
          },
        };
      }

      // z_score
      const mean = contract.referenceMean;
      const sd = contract.referenceSd;
      if (typeof mean !== 'number' || !Number.isFinite(mean) || typeof sd !== 'number' || !Number.isFinite(sd) || sd <= 0) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'n08_invalid_dispersion_sd',
          formulaTrace: `N08(z_score) -> rejected referenceSd=${String(sd)}`,
          reason: 'N08 standardized-deviation (z_score) strictly requires finite referenceMean and positive dispersion referenceSd > 0.',
        };
      }
      const z = round6((val - mean) / sd);
      return {
        modelId,
        valid: true,
        normalizedValue: Object.is(z, -0) ? 0 : z,
        normalizedUnit: 'synthetic_z_score',
        qualitativeClass: 'z_score_synthetic_only',
        formulaTrace: `(${val} - ${mean}) / ${sd} = ${z}`,
        reason: `N08 synthetic z-score=${z} under population "${contract.populationId}".`,
        r07Output: {
          q01NormalizedOutput: {
            methodId: 'N08',
            clamped: false,
            clampBounds: null,
            isCardinalized: false,
            distributionDetails: {
              populationId: contract.populationId,
              method: 'z_score',
              referenceMean: mean,
              referenceSd: sd,
              cohortSize: contract.cohortSize,
              uncalibratedSyntheticOnly: true,
            },
            measurementState: 'measured',
          },
        },
      };
    }

    case 'k05_three_valued_qualification': {
      if (rawValue === true) {
        return {
          modelId,
          valid: true,
          normalizedValue: 1,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'gate_true',
          formulaTrace: 'k05_three_valued_qualification(true) = 1',
          reason: 'k05_three_valued_qualification mapped boolean true -> 1.',
          r07Output: {
            q01NormalizedOutput: { methodId: 'k05_three_valued_qualification', clamped: false, clampBounds: { min: 0, max: 1 }, isCardinalized: false, measurementState: 'measured' },
          },
        };
      }
      if (rawValue === false) {
        return {
          modelId,
          valid: true,
          normalizedValue: 0,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'gate_false',
          formulaTrace: 'k05_three_valued_qualification(false) = 0',
          reason: 'k05_three_valued_qualification mapped boolean false -> 0.',
          r07Output: {
            q01NormalizedOutput: { methodId: 'k05_three_valued_qualification', clamped: false, clampBounds: { min: 0, max: 1 }, isCardinalized: false, measurementState: 'measured' },
          },
        };
      }
      if (rawValue === 'indeterminate') {
        return {
          modelId,
          valid: true,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'gate_indeterminate',
          formulaTrace: 'k05_three_valued_qualification("indeterminate") = null (never coerced to 0)',
          reason: 'k05_three_valued_qualification preserved indeterminate three-valued gate as null without zero-coercion.',
          r07Output: {
            q01NormalizedOutput: { methodId: 'k05_three_valued_qualification', clamped: false, clampBounds: { min: 0, max: 1 }, isCardinalized: false, measurementState: 'indeterminate' },
          },
        };
      }
      return {
        modelId,
        valid: false,
        normalizedValue: null,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: 'invalid_three_valued_input',
        formulaTrace: `k05_three_valued_qualification(${String(rawValue)}) -> rejected`,
        reason: 'k05_three_valued_qualification accepts strictly true, false, or "indeterminate".',
      };
    }

    case 'W01':
    case 'W02':
    case 'W03':
    case 'W04':
    case 'W05':
    case 'W06': {
      const weightsMap = context.weights ?? {};
      const keys = Object.keys(weightsMap).sort((a, b) => a.localeCompare(b));
      if (modelId === 'W06') {
        const hasCalibration = Boolean(context.calibrationEvidenceId?.trim());
        if (!hasCalibration || context.usagePolicyTier === 'consumer' || context.usagePolicyTier === 'empirically_supported') {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'w06_empirical_calibration_blocked',
            formulaTrace: 'W06 blocked (fail-closed without validated empirical calibration dataset)',
            reason: 'W06 empirically calibrated weighting is fail-closed blocked unless a validated empirical calibrationEvidenceId dataset exists.',
          };
        }
      }
      if (keys.length === 0 && modelId !== 'W01') {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'qi04_missing_explicit_weights',
          formulaTrace: `${modelId} -> missing explicit weights`,
          reason: `QI04 violation: weighting policy "${modelId}" forbids implicit equal weighting; supply explicit non-empty weights.`,
        };
      }
      const entityKeys = keys.length > 0 ? keys : [...(context.entities ?? [])].sort((a, b) => a.localeCompare(b));
      if (entityKeys.length === 0) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'empty_weight_targets',
          formulaTrace: `${modelId} -> empty targets`,
          reason: 'Weighting requires non-empty item keys.',
        };
      }
      const rawW: Record<string, number> = {};
      const effW: Record<string, number> = {};
      for (const k of entityKeys) {
        if (/^ac[1-6]$/i.test(k) || FORBIDDEN_WEIGHTING_MODEL_PATTERNS.some((p) => normToken(k).includes(p))) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'qi02_forbidden_weight_token',
            formulaTrace: `${modelId} rejected forbidden key "${k}"`,
            reason: `QI02/QI07 violation: forbidden or AC* weight key "${k}" rejected.`,
          };
        }
        const base = modelId === 'W01' && keys.length === 0 ? 1 / entityKeys.length : weightsMap[k];
        if (typeof base !== 'number' || !Number.isFinite(base) || base < 0) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'invalid_negative_or_nonfinite_weight',
            formulaTrace: `${modelId} rejected weight ${k}=${String(base)}`,
            reason: `Weight for "${k}" must be finite and >= 0.`,
          };
        }
        rawW[k] = round6(base);
        let mod = base;
        if (modelId === 'W03') {
          const crit = clamp(context.criticalityScores?.[k] ?? 0, 0, 1);
          const alpha = clamp(context.criticalityAlpha ?? 0.5, 0, 1);
          mod = base * (1 + alpha * crit);
        }
        // Separation Invariant: W04 Methodological Convention Origin never multiplies weights by dependabilityScores,
        // and W05 Expert-Proposed Research Weighting never treats dispersion/spreadMetrics as relevance weights.
        effW[k] = mod;
      }
      const total = entityKeys.reduce((acc, k) => acc + effW[k], 0);
      if (!Number.isFinite(total) || total <= 0) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'zero_total_weight',
          formulaTrace: `${modelId} -> totalWeight=${total}`,
          reason: 'Total weight sum must be strictly > 0.',
        };
      }
      const normW: Record<string, number> = {};
      for (const k of entityKeys) normW[k] = round6(effW[k] / total);
      const originClassMap: Record<string, string> = {
        W01: 'mathematical_symmetric_explicit',
        W02: 'classical_methodological_origin',
        W03: 'structural_centrality_criticality_origin',
        W04: 'methodological_convention_origin',
        W05: 'expert_proposed_research_origin',
        W06: 'empirically_calibrated_origin',
      };
      return {
        modelId,
        valid: true,
        normalizedValue: round6(total),
        normalizedUnit: spec.outputUnit,
        qualitativeClass: originClassMap[modelId] ?? 'explicit_simplex_resolved',
        formulaTrace: `${modelId}(origin=${originClassMap[modelId]}, items=${entityKeys.length}, rawSum=${round6(total)})`,
        reason: `Resolved ${modelId} (${originClassMap[modelId]}) simplex weights across ${entityKeys.length} item(s).`,
        r07Output: {
          q01WeightOutput: {
            policyId: modelId,
            rawWeights: rawW,
            normalizedWeights: normW,
            totalRawWeight: round6(total),
            usagePolicyTier: context.usagePolicyTier ?? (modelId === 'W05' ? 'experimental' : 'analytical'),
            weightOriginClass: originClassMap[modelId],
            methodologicalConventionId: context.methodologicalConventionId ?? null,
            calibrationEvidenceId: context.calibrationEvidenceId ?? null,
            empiricalStatus: 'not_validated',
          },
        },
      };
    }

    case 'A01':
    case 'A02':
    case 'A03':
    case 'A04':
    case 'A05':
    case 'A06':
    case 'A07':
    case 'A08':
    case 'weighted_harmonic_mean': {
      const itemsMap = context.itemValues ?? {};
      const keys = Object.keys(itemsMap).sort((a, b) => a.localeCompare(b));
      if (modelId === 'A08') {
        const vectorMembers: Record<string, number | null> = {};
        for (const k of keys) vectorMembers[k] = itemsMap[k];
        return {
          modelId,
          valid: true,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'non_aggregatable_vector_preserved',
          formulaTrace: `A08(members=${keys.length}) -> scalarValue=null`,
          reason: context.nonAggregatableReason ?? 'A08 preserves multi-component vector cleanly without scalar collapse.',
          r07Output: {
            q01AggregationOutput: {
              methodId: 'A08',
              scalarValue: null,
              isLinearAdditive: false,
              vectorMembers,
              nonAggregatableReason: context.nonAggregatableReason ?? 'non_aggregatable_profile',
              empiricalStatus: 'not_validated',
            },
          },
        };
      }
      if (modelId === 'A03') {
        // A03: Limiting-Factor Aggregation — min over applicable mandatory conditions; preserves legitimate 0 as 0
        if (keys.length === 0 || keys.some((k) => typeof itemsMap[k] !== 'number' || !Number.isFinite(itemsMap[k]))) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'a03_limiting_factor_missing_or_blocked',
            formulaTrace: 'A03 -> null (missing or indeterminate mandatory condition)',
            reason: 'A03 limiting-factor minimum requires all applicable mandatory conditions to have finite numeric values.',
            r07Output: {
              q01AggregationOutput: {
                methodId: 'A03',
                scalarValue: null,
                isLinearAdditive: false,
                vetoTriggered: true,
                empiricalStatus: 'not_validated',
              },
            },
          };
        }
        const vals = keys.map((k) => itemsMap[k] as number);
        const minVal = round6(Math.min(...vals));
        const cleanMin = Object.is(minVal, -0) ? 0 : minVal;
        const veto = typeof context.vetoThreshold === 'number' ? cleanMin < context.vetoThreshold : false;
        return {
          modelId,
          valid: true,
          normalizedValue: cleanMin,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: cleanMin === 0 ? 'limiting_factor_zero_preserved' : veto ? 'limiting_factor_veto_triggered' : 'limiting_factor_minimum',
          formulaTrace: `A03_min(n=${vals.length}) = ${cleanMin}`,
          reason: `A03 limiting-factor minimum = ${cleanMin}${cleanMin === 0 ? ' (legitimate zero preserved)' : ''}.`,
          r07Output: {
            q01AggregationOutput: {
              methodId: 'A03',
              scalarValue: cleanMin,
              isLinearAdditive: false,
              vetoTriggered: veto,
              empiricalStatus: 'not_validated',
            },
          },
        };
      }
      if (modelId === 'A04') {
        // A04: Alternative Sufficient Pathway Aggregation — max over genuinely sufficient alternatives
        const allowedKeys = context.sufficientAlternativeKeys
          ? new Set(context.sufficientAlternativeKeys)
          : null;
        const candidateKeys = allowedKeys ? keys.filter((k) => allowedKeys.has(k)) : keys;
        const finiteVals = candidateKeys
          .map((k) => itemsMap[k])
          .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
        const sufficientVals =
          typeof context.sufficiencyThreshold === 'number'
            ? finiteVals.filter((v) => v >= (context.sufficiencyThreshold as number))
            : finiteVals;
        if (sufficientVals.length === 0) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'a04_no_sufficient_alternative',
            formulaTrace: 'A04 -> null (no genuinely sufficient alternative channel)',
            reason: 'A04 requires at least one finite genuinely sufficient alternative pathway.',
            r07Output: {
              q01AggregationOutput: {
                methodId: 'A04',
                scalarValue: null,
                isLinearAdditive: false,
                vetoTriggered: false,
                empiricalStatus: 'not_validated',
              },
            },
          };
        }
        const best = round6(Math.max(...sufficientVals));
        const cleanBest = Object.is(best, -0) ? 0 : best;
        return {
          modelId,
          valid: true,
          normalizedValue: cleanBest,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'alternative_sufficient_pathway_best',
          formulaTrace: `A04_max(sufficient=${sufficientVals.length}) = ${cleanBest}`,
          reason: `A04 best genuinely sufficient alternative pathway = ${cleanBest}.`,
          r07Output: {
            q01AggregationOutput: {
              methodId: 'A04',
              scalarValue: cleanBest,
              isLinearAdditive: false,
              vetoTriggered: false,
              empiricalStatus: 'not_validated',
            },
          },
        };
      }
      if (modelId === 'A05') {
        // A05: Conditional Aggregation with explicit prerequisite states
        const prereqs = context.prerequisiteStates ?? [];
        const subMethod = context.conditionalSubAggregationMethodId;
        if (
          prereqs.length === 0 ||
          (subMethod !== 'A01' && subMethod !== 'A02' && subMethod !== 'A03' && subMethod !== 'A04')
        ) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'invalid_a05_conditional_inputs',
            formulaTrace: 'A05 -> rejected missing prerequisiteStates or conditionalSubAggregationMethodId',
            reason: 'A05 conditional aggregation requires non-empty prerequisiteStates and explicit conditionalSubAggregationMethodId (no undocumented fallback).',
          };
        }
        const failedPrereqs = prereqs.filter((p) => p.state === 'failed');
        if (failedPrereqs.length > 0) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'a05_prerequisite_failed',
            formulaTrace: `A05 -> blocked (failed prerequisites: [${failedPrereqs.map((p) => p.id).join(', ')}])`,
            reason: `A05 conditional aggregation blocked by failed prerequisites [${failedPrereqs.map((p) => p.id).join(', ')}].`,
            r07Output: {
              q01AggregationOutput: {
                methodId: 'A05',
                scalarValue: null,
                isLinearAdditive: false,
                vetoTriggered: true,
                prerequisiteOutcome: 'failed',
                empiricalStatus: 'not_validated',
              },
            },
          };
        }
        const indetPrereqs = prereqs.filter((p) => p.state === 'indeterminate');
        if (indetPrereqs.length > 0) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'a05_prerequisite_indeterminate',
            formulaTrace: `A05 -> indeterminate (unresolved prerequisites: [${indetPrereqs.map((p) => p.id).join(', ')}])`,
            reason: `A05 conditional aggregation remained indeterminate (never coerced to failed/0): [${indetPrereqs.map((p) => p.id).join(', ')}].`,
            r07Output: {
              q01AggregationOutput: {
                methodId: 'A05',
                scalarValue: null,
                isLinearAdditive: false,
                vetoTriggered: false,
                prerequisiteOutcome: 'indeterminate',
                empiricalStatus: 'not_validated',
              },
            },
          };
        }
        const subRes = evaluateRuleMathModel(subMethod, rawValue, context);
        return {
          ...subRes,
          modelId: 'A05',
          formulaTrace: `A05(prereqs=fulfilled, sub=${subMethod}) -> ${subRes.formulaTrace}`,
          reason: `A05 fulfilled all ${prereqs.length} prerequisites and executed ${subMethod}: ${subRes.reason}`,
          r07Output: {
            q01AggregationOutput: {
              methodId: 'A05',
              scalarValue: subRes.normalizedValue,
              isLinearAdditive: false,
              vetoTriggered: subRes.r07Output?.q01AggregationOutput?.vetoTriggered ?? false,
              prerequisiteOutcome: 'fulfilled',
              zeroCollapseOccurred: subRes.r07Output?.q01AggregationOutput?.zeroCollapseOccurred,
              empiricalStatus: 'not_validated',
            },
          },
        };
      }
      if (modelId === 'A06') {
        const base = typeof rawValue === 'number' && Number.isFinite(rawValue) ? rawValue : null;
        const steps = context.transformationSteps ?? [];
        if (base === null || steps.length === 0) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'invalid_a06_sequential_inputs',
            formulaTrace: 'A06 -> missing baseline rawValue or transformationSteps',
            reason: 'A06 sequential transformation requires finite baseline rawValue and non-empty ordered transformationSteps.',
          };
        }
        let current = base;
        let prevOrder = -Infinity;
        const appliedStepsTrace: Array<Record<string, unknown>> = [];
        for (const step of steps) {
          if (
            typeof step.order !== 'number' ||
            !Number.isFinite(step.order) ||
            step.order <= prevOrder ||
            typeof step.value !== 'number' ||
            !Number.isFinite(step.value)
          ) {
            return {
              modelId,
              valid: false,
              normalizedValue: null,
              normalizedUnit: spec.outputUnit,
              qualitativeClass: 'a06_invalid_step_ordering',
              formulaTrace: `A06 -> invalid step order=${String(step.order)} after prev=${prevOrder}`,
              reason: 'A06 sequential transformation requires strictly increasing step.order and finite step values.',
            };
          }
          prevOrder = step.order;
          const before = current;
          if (step.operation === 'multiply') {
            current = current * step.value;
          } else if (step.operation === 'add') {
            current = current + step.value;
          } else if (step.operation === 'cap') {
            current = Math.min(current, step.value);
          } else if (step.operation === 'floor') {
            current = Math.max(current, step.value);
          } else if (step.operation === 'scale_clamp') {
            const lo = step.minBound;
            const hi = step.maxBound;
            if (typeof lo !== 'number' || !Number.isFinite(lo) || typeof hi !== 'number' || !Number.isFinite(hi) || lo > hi) {
              return {
                modelId,
                valid: false,
                normalizedValue: null,
                normalizedUnit: spec.outputUnit,
                qualitativeClass: 'a06_invalid_clamp_bounds',
                formulaTrace: `A06(step=${step.stepId}) -> invalid scale_clamp bounds`,
                reason: 'A06 scale_clamp step requires finite minBound <= maxBound.',
              };
            }
            current = clamp(current * step.value, lo, hi);
          } else {
            return {
              modelId,
              valid: false,
              normalizedValue: null,
              normalizedUnit: spec.outputUnit,
              qualitativeClass: 'a06_invalid_operation',
              formulaTrace: `A06 -> unsupported operation "${String(step.operation)}"`,
              reason: `A06 unsupported step operation "${String(step.operation)}".`,
            };
          }
          current = round6(current);
          appliedStepsTrace.push({
            stepId: step.stepId,
            order: step.order,
            operation: step.operation,
            value: step.value,
            beforeValue: before,
            afterValue: current,
            k05OrderKey: step.k05OrderKey ?? null,
          });
        }
        const finalVal = Object.is(current, -0) ? 0 : current;
        return {
          modelId,
          valid: true,
          normalizedValue: finalVal,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'sequential_transformation_applied',
          formulaTrace: `A06_seq(base=${base}, steps=${steps.length}) = ${finalVal}`,
          reason: `A06 executed ${steps.length} ordered sequential transformation step(s): ${base} -> ${finalVal}.`,
          r07Output: {
            q01AggregationOutput: {
              methodId: 'A06',
              scalarValue: finalVal,
              isLinearAdditive: false,
              originalStateValue: base,
              modifiedStateValue: finalVal,
              appliedStepsTrace,
              empiricalStatus: 'not_validated',
            },
          },
        };
      }
      if (modelId === 'A07') {
        const minB = context.interactionMinBound;
        const maxB = context.interactionMaxBound;
        if (typeof minB !== 'number' || !Number.isFinite(minB) || typeof maxB !== 'number' || !Number.isFinite(maxB) || minB > maxB) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'a07_unbounded_interaction_rejected',
            formulaTrace: 'A07 -> rejected missing or inverted interaction bounds',
            reason: 'A07 bounded interaction aggregation strictly requires finite interactionMinBound <= interactionMaxBound.',
          };
        }
        let baseScalar =
          typeof context.baseScalar === 'number' && Number.isFinite(context.baseScalar)
            ? context.baseScalar
            : typeof rawValue === 'number' && Number.isFinite(rawValue)
            ? rawValue
            : null;
        if (baseScalar === null && keys.length > 0 && context.weights) {
          const wMap = context.weights;
          const validItems = keys.filter((k) => typeof itemsMap[k] === 'number' && Number.isFinite(itemsMap[k]) && typeof wMap[k] === 'number' && Number.isFinite(wMap[k]) && wMap[k] >= 0);
          const wSum = validItems.reduce((acc, k) => acc + wMap[k], 0);
          if (validItems.length > 0 && wSum > 0) {
            baseScalar = validItems.reduce((acc, k) => acc + (wMap[k] / wSum) * (itemsMap[k] as number), 0);
          }
        }
        let rawInteraction: number | null =
          typeof context.interactionTerm === 'number' && Number.isFinite(context.interactionTerm)
            ? context.interactionTerm
            : null;
        if (rawInteraction === null && context.interactionMatrix) {
          let sumInt = 0;
          for (const [rowKey, cols] of Object.entries(context.interactionMatrix)) {
            const xi = itemsMap[rowKey];
            if (typeof xi !== 'number' || !Number.isFinite(xi)) continue;
            for (const [colKey, coeff] of Object.entries(cols ?? {})) {
              const xj = itemsMap[colKey];
              if (typeof xj !== 'number' || !Number.isFinite(xj) || !Number.isFinite(coeff)) continue;
              sumInt += coeff * xi * xj;
            }
          }
          rawInteraction = sumInt;
        }
        if (baseScalar === null || rawInteraction === null) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'invalid_a07_inputs',
            formulaTrace: 'A07 -> missing baseScalar or interaction term/matrix',
            reason: 'A07 bounded interaction aggregation requires baseScalar (or weighted items) and explicit interactionTerm or interactionMatrix.',
          };
        }
        const clampedInt = round6(clamp(rawInteraction, minB, maxB));
        const out = round6(baseScalar + clampedInt);
        const cleanOut = Object.is(out, -0) ? 0 : out;
        return {
          modelId,
          valid: true,
          normalizedValue: cleanOut,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: clampedInt !== round6(rawInteraction) ? 'bounded_interaction_clamped' : 'bounded_interaction_in_bounds',
          formulaTrace: `${round6(baseScalar)} + clamp(${round6(rawInteraction)}, ${minB}, ${maxB})=${clampedInt} = ${cleanOut}`,
          reason: `A07 bounded interaction = ${cleanOut} (interaction clamped from ${round6(rawInteraction)} to ${clampedInt}).`,
          r07Output: {
            q01AggregationOutput: {
              methodId: 'A07',
              scalarValue: cleanOut,
              isLinearAdditive: false,
              interactionDetails: {
                baseScalar: round6(baseScalar),
                rawInteraction: round6(rawInteraction),
                clampedInteraction: clampedInt,
                minBound: minB,
                maxBound: maxB,
              },
              empiricalStatus: 'not_validated',
            },
          },
        };
      }
      // A01, A02, weighted_harmonic_mean over numeric weighted entries
      const numericKeys = keys.filter((k) => typeof itemsMap[k] === 'number' && Number.isFinite(itemsMap[k]));
      if (numericKeys.length === 0) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'missing_numeric_items',
          formulaTrace: `${modelId} -> no finite itemValues`,
          reason: `${modelId} requires non-empty finite itemValues.`,
        };
      }
      const wMap = context.weights ?? {};
      const missingWeight = numericKeys.some((k) => typeof wMap[k] !== 'number' || !Number.isFinite(wMap[k]) || wMap[k] < 0);
      if (missingWeight) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'qi04_missing_or_invalid_weights',
          formulaTrace: `${modelId} -> missing explicit weights`,
          reason: `QI04 violation: ${modelId} requires explicit non-negative weight for every active item.`,
        };
      }
      const wSum = numericKeys.reduce((acc, k) => acc + wMap[k], 0);
      if (wSum <= 0) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'zero_weight_sum',
          formulaTrace: `${modelId} -> sum(weights)=0`,
          reason: `${modelId} requires positive total weight.`,
        };
      }
      if (modelId === 'A01') {
        const arith = numericKeys.reduce((acc, k) => acc + (wMap[k] / wSum) * (itemsMap[k] as number), 0);
        const scalar = round6(arith);
        return {
          modelId,
          valid: true,
          normalizedValue: Object.is(scalar, -0) ? 0 : scalar,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'linear_compensatory_mean',
          formulaTrace: `sum(w_i * x_i) / ${round6(wSum)} = ${scalar}`,
          reason: `A01 weighted arithmetic mean = ${scalar}.`,
          r07Output: {
            q01AggregationOutput: { methodId: 'A01', scalarValue: scalar, isLinearAdditive: true, empiricalStatus: 'not_validated' },
          },
        };
      }
      if (modelId === 'A02') {
        const vals = numericKeys.map((k) => itemsMap[k] as number);
        if (vals.some((v) => v < 0)) {
          return {
            modelId,
            valid: false,
            normalizedValue: null,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'a02_negative_input_rejected',
            formulaTrace: 'A02 -> negative input rejected',
            reason: 'A02 weighted geometric mean requires non-negative inputs >= 0.',
          };
        }
        const activeNonZeroWeightKeys = numericKeys.filter((k) => wMap[k] > 0);
        const zeroHit = activeNonZeroWeightKeys.some((k) => (itemsMap[k] as number) === 0);
        if (zeroHit) {
          return {
            modelId,
            valid: true,
            normalizedValue: 0,
            normalizedUnit: spec.outputUnit,
            qualitativeClass: 'a02_zero_collapse_explicit',
            formulaTrace: 'A02 zero-factor collapse -> 0 (log(0) guarded)',
            reason: 'A02 detected zero input factor and emitted explicit zeroCollapseOccurred=true.',
            r07Output: {
              q01AggregationOutput: { methodId: 'A02', scalarValue: 0, isLinearAdditive: false, zeroCollapseOccurred: true, empiricalStatus: 'not_validated' },
            },
          };
        }
        const logSum = activeNonZeroWeightKeys.reduce((acc, k) => acc + (wMap[k] / wSum) * Math.log(itemsMap[k] as number), 0);
        const geo = round6(Math.exp(logSum));
        return {
          modelId,
          valid: true,
          normalizedValue: Object.is(geo, -0) ? 0 : geo,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'weighted_geometric_mean',
          formulaTrace: `exp(sum(w_norm * ln(x))) = ${geo}`,
          reason: `A02 weighted geometric mean = ${geo}.`,
          r07Output: {
            q01AggregationOutput: { methodId: 'A02', scalarValue: geo, isLinearAdditive: false, zeroCollapseOccurred: false, empiricalStatus: 'not_validated' },
          },
        };
      }
      // weighted_harmonic_mean (separate optional mathematical model)
      const invalidPos = numericKeys.some((k) => wMap[k] > 0 && (itemsMap[k] as number) <= 0);
      if (invalidPos) {
        return {
          modelId,
          valid: false,
          normalizedValue: null,
          normalizedUnit: spec.outputUnit,
          qualitativeClass: 'harmonic_non_positive_input_rejected',
          formulaTrace: 'weighted_harmonic_mean -> input <= 0 rejected (zero-division guard)',
          reason: 'weighted_harmonic_mean requires strictly positive inputs > 0.',
        };
      }
      const denom = numericKeys.reduce((acc, k) => (wMap[k] > 0 ? acc + wMap[k] / (itemsMap[k] as number) : acc), 0);
      const harm = round6(wSum / denom);
      return {
        modelId,
        valid: true,
        normalizedValue: Object.is(harm, -0) ? 0 : harm,
        normalizedUnit: spec.outputUnit,
        qualitativeClass: 'weighted_harmonic_mean',
        formulaTrace: `${round6(wSum)} / sum(w_i / x_i) = ${harm}`,
        reason: `weighted_harmonic_mean = ${harm}.`,
        r07Output: {
          q01AggregationOutput: { methodId: 'weighted_harmonic_mean', scalarValue: harm, isLinearAdditive: false, empiricalStatus: 'not_validated' },
        },
      };
    }

    default:
      throw new UnregisteredMathModelError(modelId);
  }
}

function round2Or4(v: number): number {
  return Math.round(v * 10000) / 10000;
}

