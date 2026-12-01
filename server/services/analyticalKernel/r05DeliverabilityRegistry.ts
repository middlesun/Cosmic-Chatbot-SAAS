/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — R05 Functional Pathway & Deliverability Registry
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Follows the exact governance pattern of R01 (`r01QualificationRegistry.ts`) and R03 (`r03InteractionRegistry.ts`).
 * Prevents silent hardcoded thresholds or unregistered deliverability heuristics from executing.
 */

import {
  R05_DELIVERABILITY_REGISTRY_VERSION,
  UnregisteredDeliverabilityRuleError,
  type DeliverabilityComponentRole,
  type DeliverabilityStatus,
  type K08MathMechanismId,
  type PrerequisiteQualificationStatus,
  type R05DeliverabilityRuleDefinition,
} from './k08Types';

const RAW_R05_RULES: readonly R05DeliverabilityRuleDefinition[] = [
  {
    ruleId: 'R05_DELIV_PER_RESPONSIBILITY_SEPARATION',
    version: '1.0.0',
    ruleFamily: 'functional_deliverability',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableDimensions: ['DLI01', 'DLI02'],
    mathematicalMechanismId: 'DM02',
    applicableEntityKinds: ['planet_responsibility'],
    requiredEvidence: ['VEDIC_D1_PLANET_LONGITUDE', 'VEDIC_D1_ASCENDANT_SIGN'],
    mechanismId: 'DLI02_RESPONSIBILITY_ISOLATION',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K08_LAW_03_LAW_06_BPHS_FUNCTIONAL_LORDSHIP',
      citation: 'Each planetary house lordship, natural karakatva, Jaimini role, and KP signification is assessed separately.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Intrinsic PHI capacity is shared provenance, not multiplied independently per role.'],
    description: 'Prevents flattening dual-house lords or multi-role planets into one generic planetary score.',
  },
  {
    ruleId: 'R05_DELIV_MANDATORY_PREREQUISITE_GATE',
    version: '1.0.0',
    ruleFamily: 'functional_deliverability',
    ruleClassification: 'classical_qualification_rule',
    applicableDimensions: ['DLI07', 'DLI14'],
    mathematicalMechanismId: 'DM01',
    applicableEntityKinds: ['configuration', 'pathway'],
    requiredEvidence: ['K05_I01_QUALIFICATION', 'Q08_DEPENDENCY_RELIABILITY'],
    mechanismId: 'DM01_THREE_VALUED_GATE',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K08_SPEC_28_DM01',
      citation: 'Mandatory qualification algebra Q = A AND B AND C across satisfied/failed/indeterminate states.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Establishes structural eligibility only; never guarantees outcome manifestation.'],
    description: 'Evaluates three-valued prerequisite gates on configurations and pathways.',
  },
  {
    ruleId: 'R05_DELIV_OPERATING_MODIFIER_SCOPE',
    version: '1.0.0',
    ruleFamily: 'functional_deliverability',
    ruleClassification: 'classical_methodological_convention',
    applicableDimensions: ['DLI04', 'DLI07'],
    mathematicalMechanismId: 'DM04',
    applicableEntityKinds: ['planet_responsibility', 'configuration'],
    requiredEvidence: ['K02_OPERATING_STATE', 'K05_PML_LEDGER'],
    mechanismId: 'DLI04_SCOPED_MODIFICATION',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K08_SPEC_08_OPERATING_DELIVERABILITY',
      citation: 'Combustion, retrogression, war, and Sandhi modify only functions/dimensions where qualified rules establish relevance.',
    },
    verificationStatus: 'methodological_convention',
    knownLimitations: ['Retrogression or combustion effects remain proposition-dependent and uncalibrated numerically.'],
    description: 'Applies operating conditions and K05 residual constraints cleanly while preserving original baselines.',
  },
  {
    ruleId: 'R05_DELIV_DISPOSITOR_CYCLE_SAFEGUARD',
    version: '1.0.0',
    ruleFamily: 'functional_deliverability',
    ruleClassification: 'mathematical_invariant',
    applicableDimensions: ['DLI05', 'DLI09'],
    mathematicalMechanismId: 'DM02',
    applicableEntityKinds: ['planet_responsibility', 'pathway'],
    requiredEvidence: ['K04_TARJAN_SCC_DISPOSITOR', 'K05_CYCLIC_DISPOSITOR_SAFEGUARD'],
    mechanismId: 'DLI05_CYCLIC_NON_AMPLIFICATION',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K08_LAW_17_SPEC_42',
      citation: 'Mutual exchange or multi-planet Tarjan cycles retain shared dependency context without recursive health amplification.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Cycle members retain conditional/shared dependency tags rather than infinite propagation.'],
    description: 'Prevents recursive dispositor loop inflation inside Functional Expression Graphs.',
  },
  {
    ruleId: 'R05_DELIV_DIVISIONAL_NON_AVERAGING',
    version: '1.0.0',
    ruleFamily: 'functional_deliverability',
    ruleClassification: 'classical_methodological_convention',
    applicableDimensions: ['DLI06', 'DLI08'],
    mathematicalMechanismId: 'DM02',
    applicableEntityKinds: ['planet_responsibility', 'house'],
    requiredEvidence: ['VEDIC_D9_NAVAMSA', 'VEDIC_D10_DASHAMSA'],
    mechanismId: 'DLI06_FRAME_SPECIFIC_CORROBORATION',
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'K08_SPEC_10_LAW_12',
      citation: 'D1, D9, D10, D2, and D7 retain domain-specific methodological purpose; equal Varga averaging is forbidden.',
    },
    verificationStatus: 'methodological_convention',
    knownLimitations: ['Missing divisional frames stay marked unavailable rather than substituted.'],
    description: 'Enforces strict Varga isolation and distinguishes corroboration from automatic D1 cancellation.',
  },
  {
    ruleId: 'R05_DELIV_ORIENTATION_SEPARATION',
    version: '1.0.0',
    ruleFamily: 'functional_deliverability',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableDimensions: ['DLI07', 'DLI13', 'DLI14'],
    mathematicalMechanismId: 'DM08',
    applicableEntityKinds: ['configuration', 'pathway', 'domain'],
    requiredEvidence: ['K05_CONFIGURATION_INTEGRITY', 'Q07_COMPETING_CHANNELS'],
    mechanismId: 'DM08_DUAL_ORIENTATION_CHANNELS',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K08_LAW_05_SPEC_03',
      citation: 'Supporting and constraining structures both carry deliverability; Dosha deliverability is never favourable.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Support D_S and constraint D_C remain two uncollapsed channels.'],
    description: 'Maintains orientation separation across Yogas, Doshas, houses, and domains.',
  },
  {
    ruleId: 'R05_DELIV_QUALIFIED_BOTTLENECK_ROLE',
    version: '1.0.0',
    ruleFamily: 'functional_deliverability',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableDimensions: ['DLI09', 'DLI11'],
    mathematicalMechanismId: 'DM03',
    applicableEntityKinds: ['pathway', 'configuration'],
    requiredEvidence: ['Q08_DEPENDENCY_RELIABILITY', 'K06_BOTTLENECKS'],
    mechanismId: 'DLI11_ROLE_BASED_BOTTLENECK',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K08_LAW_08_SPEC_16',
      citation: 'A constrained component is a bottleneck only when a qualified structural role makes it mandatory or limiting.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Optional participant weakness does not fail an established core mechanism.'],
    description: 'Rejects universal weakest-planet rule in favor of role-qualified bottleneck attribution.',
  },
  {
    ruleId: 'R05_DELIV_ALTERNATIVE_PATHWAY_INDEPENDENCE',
    version: '1.0.0',
    ruleFamily: 'functional_deliverability',
    ruleClassification: 'mathematical_invariant',
    applicableDimensions: ['DLI10', 'DLI12'],
    mathematicalMechanismId: 'DM06',
    applicableEntityKinds: ['pathway', 'domain'],
    requiredEvidence: ['K01_LINEAGE_GRAPH', 'K06_REDUNDANCY_PATHS'],
    mechanismId: 'DLI12_LINEAGE_DEDUPLICATION',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K08_LAW_09_LAW_11_SPEC_34',
      citation: 'Only qualified pathways without shared mandatory bottlenecks or duplicated evidence provide genuine redundancy.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Compensation/alternative pathways never erase original planetary constraint in K02 PHI.'],
    description: 'Separates equivalent, complementary, and apparent duplicate alternatives.',
  },
  {
    ruleId: 'R05_DELIV_TEMPORAL_CONTEXT_QUARANTINE',
    version: '1.0.0',
    ruleFamily: 'functional_deliverability',
    ruleClassification: 'mathematical_invariant',
    applicableDimensions: ['DLI15', 'DLI16'],
    mathematicalMechanismId: 'DM02',
    applicableEntityKinds: ['planet_responsibility', 'domain'],
    requiredEvidence: ['NATAL_INVARIANT_HASH'],
    mechanismId: 'K08_NATAL_IMMUTABILITY_BOUNDARY',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K08_LAW_15_LAW_16',
      citation: 'Natal deliverability never ingests active Dasha target dates or mutable personal context.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Temporal activation and contextual readiness are resolved via non-mutating overlays in K09 / DLI16.'],
    description: 'Guarantees K08 natal baseline immutability across targetDateIso changes.',
  },
] as const;

const R05_RULE_MAP: ReadonlyMap<string, R05DeliverabilityRuleDefinition> = new Map(
  RAW_R05_RULES.map((rule) => [rule.ruleId, rule])
);

export function assertRegisteredR05Rule(ruleId: string): R05DeliverabilityRuleDefinition {
  const rule = R05_RULE_MAP.get(ruleId);
  if (!rule) {
    throw new UnregisteredDeliverabilityRuleError(ruleId);
  }
  return rule;
}

export function getAllR05Rules(): readonly R05DeliverabilityRuleDefinition[] {
  return RAW_R05_RULES;
}

export function getR05RegistrySnapshot(): {
  registryVersion: typeof R05_DELIVERABILITY_REGISTRY_VERSION;
  totalRules: number;
  rules: readonly R05DeliverabilityRuleDefinition[];
} {
  return {
    registryVersion: R05_DELIVERABILITY_REGISTRY_VERSION,
    totalRules: RAW_R05_RULES.length,
    rules: RAW_R05_RULES,
  };
}

/**
 * Deterministic DM01 3-valued gate evaluator (Q = A AND B AND C, K08 v1.0 §28).
 */
export function evaluateR05MandatoryGate(
  inputs: readonly PrerequisiteQualificationStatus[]
): PrerequisiteQualificationStatus {
  assertRegisteredR05Rule('R05_DELIV_MANDATORY_PREREQUISITE_GATE');
  if (inputs.length === 0) return 'not_applicable';
  if (inputs.some((s) => s === 'failed')) return 'failed';
  if (inputs.some((s) => s === 'conditional')) return 'conditional';
  if (inputs.some((s) => s === 'indeterminate')) return 'indeterminate';
  if (inputs.every((s) => s === 'not_applicable')) return 'not_applicable';
  return 'satisfied';
}

/**
 * Deterministic role-qualified status combiner preserving competing channels (DM03/DM06/DM08).
 * Never averages support and constraint into one composite number.
 */
export function resolveR05DeliverabilityStatusFromComponents(params: {
  hasQualifiedSupporting: boolean;
  hasQualifiedConstraining: boolean;
  hasHardMandatoryFailure: boolean;
  hasConditionalGate: boolean;
  hasIndeterminateEvidence: boolean;
  hasIndependentAlternative: boolean;
}): DeliverabilityStatus {
  assertRegisteredR05Rule('R05_DELIV_ORIENTATION_SEPARATION');
  assertRegisteredR05Rule('R05_DELIV_QUALIFIED_BOTTLENECK_ROLE');

  if (params.hasHardMandatoryFailure && !params.hasIndependentAlternative) {
    return 'constrained';
  }
  if (params.hasIndeterminateEvidence && !params.hasQualifiedSupporting && !params.hasQualifiedConstraining) {
    return 'indeterminate';
  }
  if (params.hasQualifiedSupporting && params.hasQualifiedConstraining) {
    return params.hasConditionalGate ? 'conditional' : 'mixed';
  }
  if (params.hasConditionalGate) {
    return 'conditional';
  }
  if (params.hasQualifiedConstraining && !params.hasQualifiedSupporting) {
    return 'constrained';
  }
  if (params.hasQualifiedSupporting) {
    return 'supported';
  }
  return params.hasIndeterminateEvidence ? 'indeterminate' : 'not_applicable';
}

export function classifyBottleneckLimitationKind(
  role: DeliverabilityComponentRole,
  hasAlternativePath: boolean
): { isBottleneck: boolean; mathMechanism: 'DM03' | 'DM04' | null } {
  assertRegisteredR05Rule('R05_DELIV_QUALIFIED_BOTTLENECK_ROLE');
  if (role === 'mandatory' && !hasAlternativePath) {
    return { isBottleneck: true, mathMechanism: 'DM03' };
  }
  if (role === 'enabling' || (role === 'mandatory' && hasAlternativePath)) {
    return { isBottleneck: true, mathMechanism: 'DM04' };
  }
  return { isBottleneck: false, mathMechanism: null };
}
