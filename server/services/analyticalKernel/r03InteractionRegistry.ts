/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — R03 Interaction Rule Registry
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Manages K05 interaction rules (I01–I14), target property isolation boundaries (§13),
 * execution ordering metadata (§19), and lookup helpers.
 */

import { UnregisteredInteractionRuleError, type RuleMaturityStatus } from './package05Types';
import type {
  InteractionInputDependencyMode,
  InteractionOperationClass,
  InteractionTargetProperty,
  K05MechanismId,
  K05TargetFamilyId,
} from './k05Types';
import type { PlanetaryStateSubjectName } from './types';

export const R03_REGISTRY_VERSION = 'k05.r03.1.1' as const;

export type K05RegistryClass = 'R1' | 'R2' | 'R3' | 'R4';
export type K05CombinationPolicy =
  | 'exclusive'
  | 'alternative_qualification'
  | 'independent_accumulation'
  | 'sequential_transformation'
  | 'unresolved_competition';
export type K05RuleOutputType =
  | 'categorical'
  | 'quantitative'
  | 'relational'
  | 'configurational';

export interface R03InteractionRuleDefinition {
  ruleId: string;
  version: string;
  mechanismId: string; // I01 through I14
  mechanismCode?: K05MechanismId;
  ruleFamily: 'planetary_interaction';
  ruleClassification: RuleMaturityStatus;
  registryClass?: K05RegistryClass;
  combinationPolicy?: K05CombinationPolicy;
  outputType?: K05RuleOutputType;
  parameterProvenance?: string;
  targetFamilyId?: K05TargetFamilyId;
  applicableSubjects: PlanetaryStateSubjectName[];
  targetAnalyticalProperty: string;
  targetProperty: InteractionTargetProperty;
  phaseRank: number;
  dependencyDepth: number;
  ruleOrder: number;
  inputDependencyMode: InteractionInputDependencyMode;
  operationClass: InteractionOperationClass;
  mutuallyExclusiveWith: readonly string[];
  precedenceOver: readonly string[];
  mathModelId: string | null;
  sourceAttribution: {
    sourceType: 'classical' | 'proprietary';
    referenceCode: string;
    citation: string;
  };
  description: string;
}

const ALL_TEN_SUBJECTS: PlanetaryStateSubjectName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
  'Ascendant',
];

const CLASSICAL_SEVEN_SUBJECTS: PlanetaryStateSubjectName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

const ALL_NINE_GRAHAS: PlanetaryStateSubjectName[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

const RAW_R03_RULES: R03InteractionRuleDefinition[] = [
  {
    ruleId: 'R03_INT_QUALIFICATION_I01',
    version: '1.0.0',
    mechanismId: 'I01',
    mechanismCode: 'I01',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'qualification_and_prerequisites',
    targetProperty: 'conditional_applicability',
    phaseRank: 1,
    dependencyDepth: 0,
    ruleOrder: 10,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'qualification',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I01_QUALIFICATION',
      citation: 'K05 Interaction Mechanism I01: Three-valued prerequisite qualification check.',
    },
    description: 'Three-valued prerequisite qualification and gate evaluation.',
  },
  {
    ruleId: 'R03_INT_MODIFICATION_LEDGER_I02',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'planetary_modification_ledger',
    targetProperty: 'operating_condition',
    phaseRank: 2,
    dependencyDepth: 1,
    ruleOrder: 20,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'candidate_reinforcement_multiplier',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I02_PML',
      citation: 'K05 Interaction Mechanism I02: Non-destructive original -> modified -> residual state ledger.',
    },
    description: 'Planetary Modification Ledger (PML) tracking non-destructive state transitions.',
  },
  {
    ruleId: 'R03_INT_POSITIONAL_INTEGRITY_OBSERVATION',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: ALL_NINE_GRAHAS,
    targetAnalyticalProperty: 'positional_integrity',
    targetProperty: 'positional_integrity',
    phaseRank: 2,
    dependencyDepth: 1,
    ruleOrder: 21,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'vedic_d1_dignity_category',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_TARGET_POSITIONAL_INTEGRITY',
      citation: 'Records positional integrity modification strictly isolated from planetary_capacity.',
    },
    description: 'Target-specific positional integrity observation and non-destructive PML recording.',
  },
  {
    ruleId: 'R03_INT_CAPACITY_SHADBALA_OBSERVATION',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: CLASSICAL_SEVEN_SUBJECTS,
    targetAnalyticalProperty: 'planetary_capacity',
    targetProperty: 'planetary_capacity',
    phaseRank: 2,
    dependencyDepth: 1,
    ruleOrder: 22,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'shadbala_bphs_rupa_ratio',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_TARGET_PLANETARY_CAPACITY',
      citation: 'Records planetary_capacity strictly for the 7 classical planets; never touches positional_integrity.',
    },
    description: 'Target-specific planetary capacity observation strictly for classical 7 planets.',
  },
  {
    ruleId: 'R03_INT_OPERATING_CONDITION_COMBUSTION',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: ['Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'],
    targetAnalyticalProperty: 'operating_condition',
    targetProperty: 'operating_condition',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 30,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'attenuation_suppression',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'surya_siddhanta_combustion_orb_ratio',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_MOD_COMBUSTION_ASTA',
      citation: 'Combustion (Asta) operating condition modification preserving original capacity.',
    },
    description: 'Solar combustion (Asta) modification on operating_condition without mutating planetary_capacity.',
  },
  {
    ruleId: 'R03_INT_OPERATING_CONDITION_RETROGRESSION',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'],
    targetAnalyticalProperty: 'operating_condition',
    targetProperty: 'operating_condition',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 31,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'contribution_addition',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'kinematic_motion_taxonomy',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_MOD_RETROGRESSION_VAKRA',
      citation: 'Retrogression (Vakra) operating condition modification (non-scalar Cheshta state).',
    },
    description: 'Retrograde (Vakra) modification on operating_condition.',
  },
  {
    ruleId: 'R03_INT_RESILIENCE_VARGOTTAMA_SUPPORT',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'resilience',
    targetProperty: 'resilience',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 32,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'contribution_addition',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'd1_d9_reinforcement_qualitative',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_MOD_VARGOTTAMA_RESILIENCE',
      citation: 'Vargottama / Parivartana resilience support tracking without automatic debilitation cancellation.',
    },
    description: 'Vargottama and Parivartana resilience precondition recording in PML.',
  },
  {
    ruleId: 'R03_INT_VULNERABILITY_GANDANTA_OR_WAR',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: ALL_NINE_GRAHAS,
    targetAnalyticalProperty: 'vulnerability',
    targetProperty: 'vulnerability',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 33,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'limitation_cap',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'gandanta_sandhi_boundary_gate',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_MOD_VULNERABILITY_EXPOSURE',
      citation: 'Gandanta, Sandhi, Graha Yuddha, and Dosha vulnerability exposure recording.',
    },
    description: 'Vulnerability exposure modification from boundary/war/dosha conditions.',
  },
  {
    ruleId: 'R03_INT_STABILITY_CHALIT_SHIFT',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: ALL_NINE_GRAHAS,
    targetAnalyticalProperty: 'stability',
    targetProperty: 'stability',
    phaseRank: 4,
    dependencyDepth: 2,
    ruleOrder: 40,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'attenuation_suppression',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'cross_frame_divergence_index',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_MOD_STABILITY_CHALIT_SHIFT',
      citation: 'Records Sripati Chalit / Sandhi house-shift stability implications.',
    },
    description: 'Cross-frame house shift stability impact recorded non-destructively.',
  },
  {
    ruleId: 'R03_INT_AUTONOMY_DISPOSITOR_STATE',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: ALL_NINE_GRAHAS,
    targetAnalyticalProperty: 'autonomy',
    targetProperty: 'autonomy',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 34,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'dispositor_chain_autonomy_lookup',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_MOD_AUTONOMY_DISPOSITOR',
      citation: 'Records sign-dispositor dependency and Parivartana autonomy state.',
    },
    description: 'Autonomy state tracking from dispositor dependency and mutual exchange.',
  },
  {
    ruleId: 'R03_INT_DEPENDENCY_CONDITION_GATE',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'dependency_condition',
    targetProperty: 'dependency_condition',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 35,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'dependency_path_length',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_TARGET_DEPENDENCY_CONDITION',
      citation: 'Records dependency condition from K04 dispositor chains and terminal basins.',
    },
    description: 'Tracks dispositor/star-lord dependency conditions in PML.',
  },
  {
    ruleId: 'R03_INT_FUNCTIONAL_RESPONSIBILITY_GATE',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_qualification_rule',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'functional_responsibility',
    targetProperty: 'functional_responsibility',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 36,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_TARGET_FUNCTIONAL_RESPONSIBILITY',
      citation: 'Records K03 P09 Lagna-scoped functional responsibilities in PML.',
    },
    description: 'Tracks Lagna-specific functional responsibility context in PML.',
  },
  {
    ruleId: 'R03_INT_CONFIGURATION_INTEGRITY_GATE',
    version: '1.0.0',
    mechanismId: 'I01',
    mechanismCode: 'I01',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'configuration_integrity',
    targetProperty: 'configuration_integrity',
    phaseRank: 4,
    dependencyDepth: 2,
    ruleOrder: 45,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'qualification',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_TARGET_CONFIGURATION_INTEGRITY',
      citation: 'Evaluates configuration_integrity strictly downstream of I01 qualification.',
    },
    description: 'Configuration integrity check preserving I01 qualification invariants.',
  },
  {
    ruleId: 'R03_INT_STRUCTURAL_RELATIONSHIPS_REF',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'structural_relationships',
    targetProperty: 'structural_relationships',
    phaseRank: 4,
    dependencyDepth: 2,
    ruleOrder: 46,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_TARGET_STRUCTURAL_RELATIONSHIPS',
      citation: 'Records structural relationship participation references for K06.',
    },
    description: 'Tracks structural relationship membership in PML for K06.',
  },
  {
    ruleId: 'R03_INT_TEMPORAL_RELEVANCE_QUARANTINE',
    version: '1.0.0',
    mechanismId: 'I01',
    mechanismCode: 'I01',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'temporal_relevance',
    targetProperty: 'temporal_relevance',
    phaseRank: 1,
    dependencyDepth: 0,
    ruleOrder: 12,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'limitation_cap',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_TARGET_TEMPORAL_RELEVANCE',
      citation: 'Quarantines temporal relevance pending K09 Temporal Intelligence.',
    },
    description: 'Temporal relevance boundary quarantine inside natal K05.',
  },
  {
    ruleId: 'R03_INT_FUTURE_DELIVERABILITY_DEFER',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'future_deliverability',
    targetProperty: 'future_deliverability',
    phaseRank: 5,
    dependencyDepth: 3,
    ruleOrder: 90,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_TARGET_FUTURE_DELIVERABILITY',
      citation: 'Marks future deliverability status deferred to K08/K09 without premature scoring.',
    },
    description: 'Records future deliverability residual status deferred to K08/K09.',
  },
  // Registered candidate probe rules for synthetic non-commutativity & mutual-exclusion tests
  {
    ruleId: 'R03_PROBE_CONTRIBUTION_ADDITION',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'candidate_uncalibrated_model',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'operating_condition',
    targetProperty: 'operating_condition',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 50,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'contribution_addition',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'candidate_reinforcement_multiplier',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_PROBE_CONTRIBUTION',
      citation: 'Registered uncalibrated contribution/addition probe for ordering sensitivity tests.',
    },
    description: 'Registered uncalibrated additive/reinforcement probe without precedence.',
  },
  {
    ruleId: 'R03_PROBE_ATTENUATION_SUPPRESSION',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'candidate_uncalibrated_model',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'operating_condition',
    targetProperty: 'operating_condition',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 51,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'attenuation_suppression',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'candidate_attenuation_factor',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_PROBE_ATTENUATION',
      citation: 'Registered uncalibrated attenuation/suppression probe for ordering sensitivity tests.',
    },
    description: 'Registered uncalibrated attenuation/limitation probe without precedence.',
  },
  {
    ruleId: 'R03_PROBE_LIMITATION_CAP',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'candidate_uncalibrated_model',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'operating_condition',
    targetProperty: 'operating_condition',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 52,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'limitation_cap',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'candidate_limitation_cap',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_PROBE_LIMITATION_CAP',
      citation: 'Registered uncalibrated limitation cap probe for non-commutative ordering sensitivity tests.',
    },
    description: 'Registered uncalibrated limitation cap probe.',
  },
  // =========================================================================
  // Phase 3 Rules: Mechanisms I02–I14, §17 Degree, §18 Subject Rules, §20 Configuration, §21 Cycle Safeguards
  // =========================================================================
  {
    ruleId: 'R03_INT_INDEPENDENT_CONTRIBUTION_I02',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'independent_contribution_summation',
    targetProperty: 'planetary_capacity',
    phaseRank: 2,
    dependencyDepth: 1,
    ruleOrder: 23,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'contribution_addition',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'unique_entity_counting',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I02_INDEPENDENT_CONTRIBUTION',
      citation: 'Permits additive summation strictly across independent, non-overlapping, compatible-unit evidence.',
    },
    description: 'I02 independence & overlap-blocked summation gate preventing Shadbala+Sthana+Uchcha double counting.',
  },
  {
    ruleId: 'R03_INT_REINFORCEMENT_I03',
    version: '1.0.0',
    mechanismId: 'I03',
    mechanismCode: 'I03',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'directional_reinforcement',
    targetProperty: 'resilience',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 37,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'contribution_addition',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'candidate_reinforcement_multiplier',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I03_REINFORCEMENT',
      citation: 'K05 Interaction Mechanism I03: Directional corroboration across distinct mechanisms without uncalibrated multipliers.',
    },
    description: 'Directional corroboration and reinforcement tracking (candidate multiplier uncalibrated).',
  },
  {
    ruleId: 'R03_INT_ATTENUATION_I04',
    version: '1.0.0',
    mechanismId: 'I04',
    mechanismCode: 'I04',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_NINE_GRAHAS,
    targetAnalyticalProperty: 'non_destructive_attenuation',
    targetProperty: 'operating_condition',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 38,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'attenuation_suppression',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'candidate_attenuation_factor',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I04_ATTENUATION',
      citation: 'K05 Interaction Mechanism I04: Non-destructive reduction/suppression retaining original state.',
    },
    description: 'Non-destructive attenuation preserving original baseline state and categorical limits.',
  },
  {
    ruleId: 'R03_INT_ATTENUATION_COMBUSTION_PLANET',
    version: '1.0.0',
    mechanismId: 'I04',
    mechanismCode: 'I04',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'unresolved_or_provisional',
    applicableSubjects: ['Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'],
    targetAnalyticalProperty: 'planet_specific_combustion_attenuation',
    targetProperty: 'operating_condition',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 39,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'attenuation_suppression',
    mutuallyExclusiveWith: [],
    precedenceOver: ['R03_INT_REINFORCEMENT_I03'],
    mathModelId: 'surya_siddhanta_combustion_orb_ratio',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_COMBUSTION_PLANET_RULES',
      citation: 'Surya Siddhanta planet-specific combustion (Asta) rules with uncalibrated numerical penalty gate.',
    },
    description: 'Planet-specific combustion sensitivity excluding Sun, Rahu, Ketu, and Ascendant.',
  },
  {
    ruleId: 'R03_INT_CANCELLATION_I05',
    version: '1.0.0',
    mechanismId: 'I05',
    mechanismCode: 'I05',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'prerequisite_invalidation_cancellation',
    targetProperty: 'configuration_integrity',
    phaseRank: 4,
    dependencyDepth: 2,
    ruleOrder: 47,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'contextual_override',
    mutuallyExclusiveWith: ['R03_INT_COMPENSATION_I06'],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I05_CANCELLATION',
      citation: 'K05 Interaction Mechanism I05: Rare genuine prerequisite invalidation without erasing original observation.',
    },
    description: 'I05 cancellation strictly distinguished from I06 compensation.',
  },
  {
    ruleId: 'R03_INT_COMPENSATION_I06',
    version: '1.0.0',
    mechanismId: 'I06',
    mechanismCode: 'I06',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: ALL_NINE_GRAHAS,
    targetAnalyticalProperty: 'partial_compensation_neecha_bhanga',
    targetProperty: 'resilience',
    phaseRank: 4,
    dependencyDepth: 2,
    ruleOrder: 48,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'contribution_addition',
    mutuallyExclusiveWith: ['R03_INT_CANCELLATION_I05'],
    precedenceOver: [],
    mathModelId: 'd1_d9_reinforcement_qualitative',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'BPHS_NEECHA_BHANGA_COMPENSATION',
      citation: 'K05 Interaction Mechanism I06: Partial compensation preserving original debilitation/combustion + residual.',
    },
    description: 'I06 compensation (e.g. Neecha Bhanga / Vargottama support) preserving original condition and residual constraints.',
  },
  {
    ruleId: 'R03_INT_TRANSFORMATION_I07',
    version: '1.0.0',
    mechanismId: 'I07',
    mechanismCode: 'I07',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'qualitative_functional_transformation',
    targetProperty: 'functional_responsibility',
    phaseRank: 4,
    dependencyDepth: 2,
    ruleOrder: 49,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'contextual_override',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I07_TRANSFORMATION',
      citation: 'K05 Interaction Mechanism I07: Qualitative shift via Parivartana, Viparita, or divisional cross-alignment.',
    },
    description: 'Tracks qualitative shift in functional expression without altering raw placement.',
  },
  {
    ruleId: 'R03_INT_LIMITATION_I08',
    version: '1.0.0',
    mechanismId: 'I08',
    mechanismCode: 'I08',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'structural_and_provisional_limitation_cap',
    targetProperty: 'vulnerability',
    phaseRank: 4,
    dependencyDepth: 2,
    ruleOrder: 53,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'limitation_cap',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'candidate_limitation_cap',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I08_LIMITATION',
      citation: 'K05 Interaction Mechanism I08: Structural/epistemic ceiling cap preserving underlying capacity.',
    },
    description: 'Records structural, boundary, and provisional ceiling limitations.',
  },
  {
    ruleId: 'R03_INT_CONDITIONAL_ACTIVATION_I09',
    version: '1.0.0',
    mechanismId: 'I09',
    mechanismCode: 'I09',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'conditional_activation_readiness',
    targetProperty: 'temporal_relevance',
    phaseRank: 5,
    dependencyDepth: 2,
    ruleOrder: 80,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I09_CONDITIONAL_ACTIVATION',
      citation: 'K05 Interaction Mechanism I09: Separates natal structural readiness from K08 deliverability and K09 temporal timing.',
    },
    description: 'Conditional activation readiness quarantined against premature natal-to-temporal firing.',
  },
  {
    ruleId: 'R03_INT_DEPENDENCY_TRANSMISSION_I10',
    version: '1.0.0',
    mechanismId: 'I10',
    mechanismCode: 'I10',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'acyclic_dependency_transmission',
    targetProperty: 'dependency_condition',
    phaseRank: 3,
    dependencyDepth: 2,
    ruleOrder: 41,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'dependency_path_length',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I10_DEPENDENCY_TRANSMISSION',
      citation: 'K05 Interaction Mechanism I10: Dispositor, nakshatra-lord, and house-lord condition transmission.',
    },
    description: 'First-order dependency condition transmission across dispositor/lordship channels.',
  },
  {
    ruleId: 'R03_INT_SYNERGY_I11',
    version: '1.0.0',
    mechanismId: 'I11',
    mechanismCode: 'I11',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'candidate_uncalibrated_model',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'non_additive_joint_synergy',
    targetProperty: 'configuration_integrity',
    phaseRank: 4,
    dependencyDepth: 2,
    ruleOrder: 54,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'contribution_addition',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'candidate_synergy_joint_term',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I11_SYNERGY',
      citation: 'K05 Interaction Mechanism I11: Non-additive joint multi-planet synergy (synthetic model uncalibrated).',
    },
    description: 'Non-additive multi-planet joint synergy recorded categorically for qualifying combinations.',
  },
  {
    ruleId: 'R03_INT_SATURATION_I12',
    version: '1.0.0',
    mechanismId: 'I12',
    mechanismCode: 'I12',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'candidate_uncalibrated_model',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'diminishing_return_saturation',
    targetProperty: 'stability',
    phaseRank: 5,
    dependencyDepth: 3,
    ruleOrder: 85,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'limitation_cap',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'candidate_saturation_exponential',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I12_SATURATION',
      citation: 'K05 Interaction Mechanism I12: Saturation ceiling preventing unbounded additive amplification.',
    },
    description: 'Saturation safeguard flagging diminishing returns across stacked modifiers.',
  },
  {
    ruleId: 'R03_INT_COMPETITION_I13',
    version: '1.0.0',
    mechanismId: 'I13',
    mechanismCode: 'I13',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'mathematical_invariant',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'simultaneous_competing_channels',
    targetProperty: 'operating_condition',
    phaseRank: 5,
    dependencyDepth: 3,
    ruleOrder: 86,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'competing_influence_triple',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I13_COMPETITION',
      citation: 'K05 Interaction Mechanism I13: Retains both supporting and constraining channels without arbitrary scalar erasure.',
    },
    description: 'Retains supporting vs constraining tension with unit-compatible competing-influence triple.',
  },
  {
    ruleId: 'R03_INT_EMERGENCE_I14',
    version: '1.0.0',
    mechanismId: 'I14',
    mechanismCode: 'I14',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'emergent_collective_configuration',
    targetProperty: 'structural_relationships',
    phaseRank: 5,
    dependencyDepth: 3,
    ruleOrder: 88,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I14_EMERGENCE',
      citation: 'K05 Interaction Mechanism I14: Exports collective interaction cores cleanly for K06 Structural Intelligence.',
    },
    description: 'Identifies emergent multi-entity configurations for K06 structural synthesis.',
  },
  {
    ruleId: 'R03_DEG_ORB_SENSITIVITY',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'unresolved_or_provisional',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'degree_orb_separation_sensitivity',
    targetProperty: 'structural_relationships',
    phaseRank: 2,
    dependencyDepth: 1,
    ruleOrder: 24,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'circular_shortest_arc_deg',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_S17_DEGREE_SENSITIVITY',
      citation: '§17 Degree sensitivity via shortestCircularArcDeg distinguishing exact vs wide same-sign arcs without arbitrary orb weights.',
    },
    description: 'Degree-sensitive distinction between exact conjunctions/aspects and wide sign co-occupancy.',
  },
  {
    ruleId: 'R03_DEG_SANDHI_GANDANTA_BOUNDARY',
    version: '1.0.0',
    mechanismId: 'I04',
    mechanismCode: 'I04',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'sandhi_gandanta_divisional_boundary_risk',
    targetProperty: 'vulnerability',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 34,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'limitation_cap',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'gandanta_sandhi_boundary_gate',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_S17_BOUNDARY_SENSITIVITY',
      citation: '§17 Rashi Sandhi, Gandanta junction, and divisional boundary birth-time sensitivity.',
    },
    description: 'Flags sign-edge Sandhi, Gandanta junctions, and divisional cusp instability.',
  },
  {
    ruleId: 'R03_SUBJ_LUMINARY_RULE',
    version: '1.0.0',
    mechanismId: 'I08',
    mechanismCode: 'I08',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: ['Sun', 'Moon'],
    targetAnalyticalProperty: 'luminary_specific_interaction_rule',
    targetProperty: 'operating_condition',
    phaseRank: 2,
    dependencyDepth: 1,
    ruleOrder: 26,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'contextual_override',
    mutuallyExclusiveWith: [],
    precedenceOver: ['R03_INT_ATTENUATION_COMBUSTION_PLANET'],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_S18_LUMINARY_RULES',
      citation: '§18 Luminary exemptions (Sun exempt from combustion/war; Moon Cheshta provisionality; Sun 5.0R vs 6.5R contested threshold).',
    },
    description: 'Sun & Moon specific interaction profile enforcing Package 04 luminary safeguards.',
  },
  {
    ruleId: 'R03_SUBJ_TARA_GRAHA_MODIFICATION',
    version: '1.0.0',
    mechanismId: 'I04',
    mechanismCode: 'I04',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'],
    targetAnalyticalProperty: 'tara_graha_operating_modification',
    targetProperty: 'operating_condition',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 32,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'kinematic_motion_taxonomy',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_S18_TARA_GRAHA_RULES',
      citation: '§18 Five Tara Graha retrogression, combustion, and Graha Yuddha interaction protocol.',
    },
    description: 'Mars/Mercury/Jupiter/Venus/Saturn interaction rule separating retrogression Cheshta ambiguity & war provisionality.',
  },
  {
    ruleId: 'R03_SUBJ_NODAL_AGENTIC_RULE',
    version: '1.0.0',
    mechanismId: 'I10',
    mechanismCode: 'I10',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: ['Rahu', 'Ketu'],
    targetAnalyticalProperty: 'nodal_agentic_dispositor_conjunction_rule',
    targetProperty: 'dependency_condition',
    phaseRank: 2,
    dependencyDepth: 1,
    ruleOrder: 27,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'nodal_condition_qualitative',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_S18_NODAL_RULES',
      citation: '§18 Chhaya Graha nodal dispositor & conjunction reflection rule with zero Shadbala/BAV.',
    },
    description: 'Rahu & Ketu agentic interaction rule with strict planetary-strength metric exclusion.',
  },
  {
    ruleId: 'R03_SUBJ_ASCENDANT_REFERENCE_RULE',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    applicableSubjects: ['Ascendant'],
    targetAnalyticalProperty: 'ascendant_reference_anchor_rule',
    targetProperty: 'structural_relationships',
    phaseRank: 2,
    dependencyDepth: 1,
    ruleOrder: 28,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'ascendant_condition_qualitative',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_S18_ASCENDANT_RULES',
      citation: '§18 Ascendant non-planetary anchor interaction rule preserving Lagnesha dependency & Sandhi sensitivity.',
    },
    description: 'Ascendant interaction rule excluding Shadbala/BAV/combustion/war while tracking Lagnesha & aspects.',
  },
  {
    ruleId: 'R03_CFG_CONFIGURATION_INTEGRITY',
    version: '1.0.0',
    mechanismId: 'I01',
    mechanismCode: 'I01',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'configuration_integrity_decomposition',
    targetProperty: 'configuration_integrity',
    phaseRank: 4,
    dependencyDepth: 2,
    ruleOrder: 46,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'qualification',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_S20_CONFIGURATION_INTEGRITY',
      citation: '§20 Decomposes Yoga/Dosha integrity keeping qualification, purity, potency, and integrity independent (zero YSI/DSI).',
    },
    description: 'Multi-dimensional Yoga/Dosha configuration integrity evaluation with zero YSI/DSI scalars.',
  },
  {
    ruleId: 'R03_CYCLE_DISPOSITOR_SAFEGUARD',
    version: '1.0.0',
    mechanismId: 'I10',
    mechanismCode: 'I10',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'mathematical_invariant',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'cyclic_dispositor_first_order_safeguard',
    targetProperty: 'dependency_condition',
    phaseRank: 3,
    dependencyDepth: 2,
    ruleOrder: 42,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'limitation_cap',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'scc_detection',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_S21_CYCLE_SAFEGUARD',
      citation: '§21 Terminates Tarjan SCC dispositor loops at first-order links with zero recursive amplification.',
    },
    description: 'Tarjan SCC cycle safeguard preventing infinite iteration or PHI propagation across closed loops.',
  },
  // =========================================================================
  // Phase 3B Rules: K05 v1.0 Authoritative Spec Alignment (T05, T07, T09, Neecha Bhanga I05 vs NB Raja Yoga)
  // =========================================================================
  {
    ruleId: 'R03_INT_NEECHA_BHANGA_RULE_EVAL',
    version: '1.0.0',
    mechanismId: 'I05',
    mechanismCode: 'I05',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_qualification_rule',
    registryClass: 'R2',
    combinationPolicy: 'alternative_qualification',
    outputType: 'categorical',
    parameterProvenance: 'BPHS / Phaladeepika classical Neecha Bhanga alternative pathways; no assumed exaltation parity.',
    targetFamilyId: 'T02',
    applicableSubjects: ALL_NINE_GRAHAS,
    targetAnalyticalProperty: 'neecha_bhanga_specific_cancellation',
    targetProperty: 'positional_integrity',
    phaseRank: 4,
    dependencyDepth: 2,
    ruleOrder: 47,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'contextual_override',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_I05_NEECHA_BHANGA',
      citation: 'K05 §3 I05 & §15: Per-rule Neecha Bhanga cancellation preserving D1 debilitation and distinct from Neecha Bhanga Raja Yoga.',
    },
    description: 'Evaluates individual Neecha Bhanga pathways under alternative_qualification without duplicate cancellation bonuses.',
  },
  {
    ruleId: 'R03_INT_NEECHA_BHANGA_RAJA_YOGA',
    version: '1.0.0',
    mechanismId: 'I14',
    mechanismCode: 'I14',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_qualification_rule',
    registryClass: 'R2',
    combinationPolicy: 'exclusive',
    outputType: 'configurational',
    parameterProvenance: 'Classical Neecha Bhanga Raja Yoga separate qualification contract (K05 §3 I05).',
    targetFamilyId: 'T08',
    applicableSubjects: ALL_NINE_GRAHAS,
    targetAnalyticalProperty: 'neecha_bhanga_raja_yoga_qualification',
    targetProperty: 'configuration_integrity',
    phaseRank: 5,
    dependencyDepth: 2,
    ruleOrder: 89,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'qualification',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_I14_NEECHA_BHANGA_RAJA_YOGA',
      citation: 'K05 §3 I05: Separately qualifies Neecha Bhanga Raja Yoga distinct from simple Neecha Bhanga cancellation.',
    },
    description: 'Separate configuration qualification for Neecha Bhanga Raja Yoga.',
  },
  {
    ruleId: 'R03_MOD_DIVISIONAL_CONDITION',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'classical_methodological_convention',
    registryClass: 'R2',
    combinationPolicy: 'independent_accumulation',
    outputType: 'categorical',
    parameterProvenance: 'K05 §4 T05 frame-isolated divisional condition observation (D9/Vargas separate from D1 positional integrity).',
    targetFamilyId: 'T05',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'divisional_condition',
    targetProperty: 'divisional_condition',
    phaseRank: 2,
    dependencyDepth: 1,
    ruleOrder: 29,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: 'd1_d9_reinforcement_qualitative',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K05_T05_DIVISIONAL_CONDITION',
      citation: 'K05 §4 T05: Preserves D9 and Varga divisional condition in its own target family.',
    },
    description: 'Records T05 divisional condition separately from D1 dignity and capacity.',
  },
  {
    ruleId: 'R03_MOD_STRUCTURAL_AUTHORITY',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    registryClass: 'R3',
    combinationPolicy: 'independent_accumulation',
    outputType: 'relational',
    parameterProvenance: 'K05 §4 T07 & §20: Structural authority preserved separately and excluded from intrinsic PHI health profile.',
    targetFamilyId: 'T07',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'structural_authority',
    targetProperty: 'structural_authority',
    phaseRank: 3,
    dependencyDepth: 1,
    ruleOrder: 36,
    inputDependencyMode: 'requiresOriginalInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_T07_STRUCTURAL_AUTHORITY',
      citation: 'K05 §4 T07 & §20: Structural authority must not automatically inflate intrinsic planetary health.',
    },
    description: 'Records T07 structural authority isolated from intrinsic Planetary Health Profile.',
  },
  {
    ruleId: 'R03_MOD_DOMAIN_INFLUENCE',
    version: '1.0.0',
    mechanismId: 'I02',
    mechanismCode: 'I02',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    registryClass: 'R3',
    combinationPolicy: 'independent_accumulation',
    outputType: 'relational',
    parameterProvenance: 'K05 §4 T09 & §20: Domain-specific influence tracked separately and excluded from intrinsic PHI health profile.',
    targetFamilyId: 'T09',
    applicableSubjects: ALL_TEN_SUBJECTS,
    targetAnalyticalProperty: 'domain_specific_influence',
    targetProperty: 'domain_specific_influence',
    phaseRank: 4,
    dependencyDepth: 1,
    ruleOrder: 48,
    inputDependencyMode: 'requiresModifiedInput',
    operationClass: 'ledger_recording',
    mutuallyExclusiveWith: [],
    precedenceOver: [],
    mathModelId: null,
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_T09_DOMAIN_INFLUENCE',
      citation: 'K05 §4 T09 & §20: Domain-specific house/signification influence excluded from automatic natal health bonuses.',
    },
    description: 'Records T09 domain-specific influence separately for K06 domain architecture.',
  },
];

function inferTargetFamilyId(prop: InteractionTargetProperty): K05TargetFamilyId {
  switch (prop) {
    case 'planetary_capacity':
      return 'T01';
    case 'positional_integrity':
      return 'T02';
    case 'operating_condition':
      return 'T03';
    case 'dependency_condition':
      return 'T04';
    case 'divisional_condition':
      return 'T05';
    case 'functional_responsibility':
      return 'T06';
    case 'structural_authority':
      return 'T07';
    case 'configuration_integrity':
      return 'T08';
    case 'domain_specific_influence':
      return 'T09';
    case 'future_deliverability':
      return 'T10';
    case 'temporal_relevance':
      return 'T11';
    default:
      return 'T12';
  }
}

function normalizeR03Rule(r: R03InteractionRuleDefinition): R03InteractionRuleDefinition {
  const registryClass: K05RegistryClass =
    r.registryClass ??
    (r.ruleClassification === 'mathematical_invariant'
      ? 'R1'
      : r.ruleClassification === 'classical_qualification_rule' ||
        r.ruleClassification === 'classical_methodological_convention'
      ? 'R2'
      : r.ruleClassification === 'method_specific_rule' ||
        r.ruleClassification === 'unresolved_or_provisional'
      ? 'R4'
      : 'R3');

  const combinationPolicy: K05CombinationPolicy =
    r.combinationPolicy ??
    (r.mutuallyExclusiveWith.length > 0
      ? 'exclusive'
      : r.inputDependencyMode === 'requiresModifiedInput' &&
        (r.operationClass === 'attenuation_suppression' || r.operationClass === 'contextual_override')
      ? 'sequential_transformation'
      : r.ruleClassification === 'candidate_uncalibrated_model'
      ? 'unresolved_competition'
      : 'independent_accumulation');

  const outputType: K05RuleOutputType =
    r.outputType ??
    (r.targetProperty === 'configuration_integrity'
      ? 'configurational'
      : r.targetProperty === 'dependency_condition' ||
        r.targetProperty === 'structural_relationships' ||
        r.targetProperty === 'structural_authority' ||
        r.targetProperty === 'domain_specific_influence'
      ? 'relational'
      : r.operationClass === 'contribution_addition' || r.operationClass === 'attenuation_suppression'
      ? 'categorical'
      : 'categorical');

  return {
    ...r,
    registryClass,
    combinationPolicy,
    outputType,
    targetFamilyId: r.targetFamilyId ?? inferTargetFamilyId(r.targetProperty),
    parameterProvenance:
      r.parameterProvenance ??
      (r.mathModelId
        ? `Math model "${r.mathModelId}" (${r.ruleClassification}); numerical coefficients remain uncalibrated unless mathematical invariant or classical constant.`
        : `Categorical / structural rule (${r.sourceAttribution.referenceCode}); zero arbitrary numerical coefficients.`),
  };
}

const r03Map = new Map<string, R03InteractionRuleDefinition>();
for (const r of RAW_R03_RULES) {
  const norm = normalizeR03Rule(r);
  r03Map.set(norm.ruleId, norm);
}

export function getR03InteractionRule(ruleId: string): R03InteractionRuleDefinition {
  const rule = r03Map.get(ruleId);
  if (!rule) {
    throw new UnregisteredInteractionRuleError(ruleId);
  }
  return rule;
}

export function isR03RuleRegistered(ruleId: string): boolean {
  return r03Map.has(ruleId);
}

export function listR03InteractionRules(): R03InteractionRuleDefinition[] {
  return Array.from(r03Map.values());
}

/**
 * Enforces §13 Target Property Isolation:
 * A rule targeting `positional_integrity` must NEVER mutate `planetary_capacity`
 * (or any other property) unless a distinct registered rule explicitly targets it.
 */
export function validateR03TargetPropertyBoundary(
  ruleId: string,
  attemptedTargetProperty: InteractionTargetProperty
): R03InteractionRuleDefinition {
  const rule = getR03InteractionRule(ruleId);
  if (rule.targetProperty !== attemptedTargetProperty) {
    throw new Error(
      `TargetPropertyBoundaryViolation: R03 rule "${ruleId}" targets "${rule.targetProperty}" and is forbidden from mutating "${attemptedTargetProperty}".`
    );
  }
  return rule;
}

export function getR03RegistrySnapshot() {
  return {
    registryVersion: R03_REGISTRY_VERSION,
    totalRules: r03Map.size,
    rules: Array.from(r03Map.values()),
  };
}
