/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — R03 Interaction Rule Registry
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Manages K05 interaction rules (I01–I14), modification catalog schemas, and lookup helpers.
 */

import { UnregisteredInteractionRuleError, type RuleMaturityStatus } from './package05Types';
import type { PlanetaryStateSubjectName } from './types';

export const R03_REGISTRY_VERSION = 'k05.r03.1.0' as const;

export interface R03InteractionRuleDefinition {
  ruleId: string;
  version: string;
  mechanismId: string; // I01 through I14
  ruleFamily: 'planetary_interaction';
  ruleClassification: RuleMaturityStatus;
  applicableSubjects: PlanetaryStateSubjectName[];
  targetAnalyticalProperty: string;
  mathModelId: string | null;
  sourceAttribution: {
    sourceType: 'classical' | 'proprietary';
    referenceCode: string;
    citation: string;
  };
  description: string;
}

const RAW_R03_RULES: R03InteractionRuleDefinition[] = [
  {
    ruleId: 'R03_INT_QUALIFICATION_I01',
    version: '1.0.0',
    mechanismId: 'I01',
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu', 'Ascendant'],
    targetAnalyticalProperty: 'qualification_and_prerequisites',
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
    ruleFamily: 'planetary_interaction',
    ruleClassification: 'proprietary_analytical_mechanism',
    applicableSubjects: ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu', 'Ascendant'],
    targetAnalyticalProperty: 'planetary_modification_ledger',
    mathModelId: 'candidate_reinforcement_multiplier',
    sourceAttribution: {
      sourceType: 'proprietary',
      referenceCode: 'K05_I02_PML',
      citation: 'K05 Interaction Mechanism I02: Non-destructive original -> modified -> residual state ledger.',
    },
    description: 'Planetary Modification Ledger (PML) tracking non-destructive state transitions.',
  },
];

const r03Map = new Map<string, R03InteractionRuleDefinition>();
for (const r of RAW_R03_RULES) {
  r03Map.set(r.ruleId, r);
}

export function getR03InteractionRule(ruleId: string): R03InteractionRuleDefinition {
  const rule = r03Map.get(ruleId);
  if (!rule) {
    throw new UnregisteredInteractionRuleError(ruleId);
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
