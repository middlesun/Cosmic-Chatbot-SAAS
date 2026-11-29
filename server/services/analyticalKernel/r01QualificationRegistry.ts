/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — R01 Qualification Registry
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Manages classical qualification rules supporting three-valued prerequisites (true | false | indeterminate)
 * and mandatory/alternative gates.
 */

import { UnregisteredQualificationRuleError, type RuleMaturityStatus } from './package05Types';
import type { AnalyticalEvidenceRepository, PlanetaryStateSubjectName } from './types';

export const R01_REGISTRY_VERSION = 'k05.r01.1.0' as const;

export type ThreeValuedPrerequisiteResult = true | false | 'indeterminate';

export interface R01QualificationRuleDefinition {
  ruleId: string;
  version: string;
  ruleFamily: 'classical_qualification';
  ruleClassification: RuleMaturityStatus;
  applicableSubjects: PlanetaryStateSubjectName[];
  applicableChartFrames: string[];
  requiredEvidence: string[];
  mandatoryPrerequisites: string[];
  alternativePrerequisites: string[];
  targetAnalyticalProperty: string;
  mechanismId: string;
  mathModelId: string | null;
  executionOrder: number;
  dependencyConditions: string[];
  sourceAttribution: {
    sourceType: 'classical' | 'proprietary';
    referenceCode: string;
    citation: string;
  };
  verificationStatus: 'verified_internal' | 'methodological_convention';
  knownLimitations: string[];
  provisionalEligibility: 'accept_with_provisional_cap' | 'accept_usable_only';
  evaluator: (subject: PlanetaryStateSubjectName, repo: AnalyticalEvidenceRepository) => ThreeValuedPrerequisiteResult;
}

const RAW_R01_RULES: R01QualificationRuleDefinition[] = [
  {
    ruleId: 'R01_QUAL_PLANETARY_AVAILABILITY',
    version: '1.0.0',
    ruleFamily: 'classical_qualification',
    ruleClassification: 'classical_qualification_rule',
    applicableSubjects: ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu', 'Ascendant'],
    applicableChartFrames: ['vedic_lahiri'],
    requiredEvidence: ['VEDIC_D1_PLANET_LONGITUDE'],
    mandatoryPrerequisites: [],
    alternativePrerequisites: [],
    targetAnalyticalProperty: 'subject_existence_and_usability',
    mechanismId: 'I01_QUALIFICATION',
    mathModelId: null,
    executionOrder: 1,
    dependencyConditions: [],
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'BPHS_D1_COORDINATE_AVAILABILITY',
      citation: 'Mandatory primary D1 coordinate availability requirement.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Requires valid D1 coordinate evidence.'],
    provisionalEligibility: 'accept_with_provisional_cap',
    evaluator: (subject, repo) => {
      const hasEvidence = repo.natalEvidence.some(
        (ev) => ev.subject.id === subject && ev.frame === 'vedic_lahiri'
      );
      return hasEvidence ? true : 'indeterminate';
    },
  },
  {
    ruleId: 'R01_QUAL_SHADBALA_APPLICABILITY',
    version: '1.0.0',
    ruleFamily: 'classical_qualification',
    ruleClassification: 'classical_qualification_rule',
    applicableSubjects: ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'],
    applicableChartFrames: ['vedic_lahiri'],
    requiredEvidence: ['SHADBALA_MAJOR_SIX_BALA'],
    mandatoryPrerequisites: ['R01_QUAL_PLANETARY_AVAILABILITY'],
    alternativePrerequisites: [],
    targetAnalyticalProperty: 'shadbala_numerical_applicability',
    mechanismId: 'I01_QUALIFICATION',
    mathModelId: 'shadbala_bphs_rupa_ratio',
    executionOrder: 2,
    dependencyConditions: ['Subject must be one of 7 classical planets (Sun..Saturn).'],
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'BPHS_CH27_SHADBALA_ELIGIBILITY',
      citation: 'Shadbala is strictly applicable to the 7 classical planets; excluded for Rahu, Ketu, and Ascendant.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Does not apply to lunar nodes or Ascendant.'],
    provisionalEligibility: 'accept_with_provisional_cap',
    evaluator: (subject, repo) => {
      if (['Rahu', 'Ketu', 'Ascendant'].includes(subject)) {
        return false;
      }
      const hasShadbala = repo.natalEvidence.some(
        (ev) => ev.subject.id === subject && ev.observation.code === 'SHADBALA_MAJOR_SIX_BALA'
      );
      return hasShadbala ? true : 'indeterminate';
    },
  },
];

const registryMap = new Map<string, R01QualificationRuleDefinition>();
for (const r of RAW_R01_RULES) {
  registryMap.set(r.ruleId, r);
}

export function getR01QualificationRule(ruleId: string): R01QualificationRuleDefinition {
  const rule = registryMap.get(ruleId);
  if (!rule) {
    throw new UnregisteredQualificationRuleError(ruleId);
  }
  return rule;
}

export function evaluateQualificationRule(
  ruleId: string,
  subject: PlanetaryStateSubjectName,
  repo: AnalyticalEvidenceRepository
): ThreeValuedPrerequisiteResult {
  const rule = getR01QualificationRule(ruleId);
  if (!rule.applicableSubjects.includes(subject)) {
    return false;
  }
  return rule.evaluator(subject, repo);
}

export function getR01RegistrySnapshot() {
  return {
    registryVersion: R01_REGISTRY_VERSION,
    totalRules: registryMap.size,
    rules: Array.from(registryMap.values()),
  };
}
