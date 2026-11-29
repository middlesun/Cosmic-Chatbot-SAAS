/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Package 05 Shared Types
 *
 * Pure TypeScript / Web-standard types (zero Node built-ins; Cloudflare Workers safe).
 * Defines shared record envelopes, 12 execution statuses, rule maturity taxonomy,
 * deterministic ID helpers, and uncertainty propagation contracts for K05, K06, and K07.
 */

import { sha256Hex } from './lineage';

export const PACKAGE05_CONTRACT_VERSION = 'k05.shared.1.0' as const;

export type AnalyticalExecutionStatus =
  | 'applicable_and_executed'
  | 'applicable_categorical_only'
  | 'applicable_numerically_uncalibrated'
  | 'partially_executed'
  | 'not_applicable'
  | 'qualification_failed'
  | 'qualification_indeterminate'
  | 'blocked_missing_inputs'
  | 'blocked_incompatible_methodology'
  | 'excluded_by_provisional_policy'
  | 'unresolved'
  | 'deferred_to_subsequent_capability';

export type RuleMaturityStatus =
  | 'mathematical_invariant'
  | 'classical_qualification_rule'
  | 'classical_methodological_convention'
  | 'proprietary_analytical_mechanism'
  | 'method_specific_rule'
  | 'candidate_uncalibrated_model'
  | 'unresolved_or_provisional';

export type CalibrationStatus =
  | 'mathematical_invariant'
  | 'calibrated_classical'
  | 'uncalibrated_synthetic_only'
  | 'unresolved';

export interface Package05SensitivityMetadata {
  birthTimeSensitive: boolean;
  sandhiOrBoundaryRisk: boolean;
  conventionSensitive: boolean;
  reasons: string[];
}

export interface Package05VerificationMetadata {
  computational: string;
  methodological: string;
  empirical: 'not_validated';
}

export interface Package05RecordEnvelope {
  schemaVersion: typeof PACKAGE05_CONTRACT_VERSION;
  recordId: string;
  capability: 'K05' | 'K06' | 'K07';
  ruleId: string;
  evidenceIds: string[];
  relationshipIds: string[];
  authorityRecordIds: string[];
  parentFindingIds: string[];
  chartVersion: string;
  independenceGroups: string[];
  dependencyLineage: string[];
  sensitivity: Package05SensitivityMetadata;
  verification: Package05VerificationMetadata;
  executionStatus: AnalyticalExecutionStatus;
  limitations: string[];
  empiricalStatus: 'not_validated';
}

export function buildPackage05RecordId(
  capability: 'K05' | 'K06' | 'K07',
  ruleId: string,
  subjectKey: string,
  extra?: string
): string {
  const parts = [capability, ruleId, subjectKey, extra ?? ''];
  const digest = sha256Hex(parts.join('|'));
  return `rec_${capability.toLowerCase()}_${digest.slice(0, 24)}`;
}

export interface UncertaintyPropagationSummary {
  trustCeiling: 'usable' | 'provisional' | 'blocked';
  inheritedLimitations: string[];
  affectedEvidenceIds: string[];
  unaffectedEvidenceIds: string[];
  strictExcluded: boolean;
}

export class UnregisteredQualificationRuleError extends Error {
  ruleId: string;
  constructor(ruleId: string) {
    super(`Unregistered R01 qualification rule "${ruleId}".`);
    this.name = 'UnregisteredQualificationRuleError';
    this.ruleId = ruleId;
  }
}

export class UnregisteredInteractionRuleError extends Error {
  ruleId: string;
  constructor(ruleId: string) {
    super(`Unregistered R03 interaction rule "${ruleId}".`);
    this.name = 'UnregisteredInteractionRuleError';
    this.ruleId = ruleId;
  }
}
