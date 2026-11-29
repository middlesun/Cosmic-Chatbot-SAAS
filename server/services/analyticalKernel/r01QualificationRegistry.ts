/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — R01 Qualification Registry
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Manages classical qualification rules supporting three-valued prerequisites (true | false | indeterminate)
 * and mandatory/alternative gates for K05 I01.
 */

import { UnregisteredQualificationRuleError, type RuleMaturityStatus } from './package05Types';
import type { InteractionTargetProperty, ThreeValuedLogicValue } from './k05Types';
import type { AnalyticalEvidenceRepository, PlanetaryStateSubjectName } from './types';

export const R01_REGISTRY_VERSION = 'k05.r01.1.0' as const;

export type ThreeValuedPrerequisiteResult = ThreeValuedLogicValue;

export interface R01QualificationRuleDefinition {
  ruleId: string;
  version: string;
  ruleFamily: 'classical_qualification';
  ruleClassification: RuleMaturityStatus;
  applicableSubjects: PlanetaryStateSubjectName[];
  applicableEntityKinds?: readonly ('planet' | 'node' | 'ascendant' | 'house' | 'yoga' | 'dosha' | 'configuration')[];
  applicableChartFrames: string[];
  requiredEvidence: string[];
  mandatoryPrerequisites: string[];
  alternativePrerequisites: string[];
  targetAnalyticalProperty: string;
  targetProperty?: InteractionTargetProperty;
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
    applicableEntityKinds: ['planet', 'node', 'ascendant'],
    applicableChartFrames: ['vedic_lahiri'],
    requiredEvidence: ['VEDIC_D1_PLANET_LONGITUDE', 'VEDIC_D1_ASCENDANT_SIGN'],
    mandatoryPrerequisites: [],
    alternativePrerequisites: [],
    targetAnalyticalProperty: 'subject_existence_and_usability',
    targetProperty: 'conditional_applicability',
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
      const matching = repo.natalEvidence.filter(
        (ev) => ev.subject.id === subject && ev.frame === 'vedic_lahiri'
      );
      if (matching.length === 0) return 'indeterminate';
      const hasUsableOrProv = matching.some((ev) => ev.verification.propagatedTrust !== 'blocked');
      return hasUsableOrProv ? true : false;
    },
  },
  {
    ruleId: 'R01_QUAL_SHADBALA_APPLICABILITY',
    version: '1.0.0',
    ruleFamily: 'classical_qualification',
    ruleClassification: 'classical_qualification_rule',
    applicableSubjects: ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'],
    applicableEntityKinds: ['planet'],
    applicableChartFrames: ['vedic_lahiri'],
    requiredEvidence: ['SHADBALA_MAJOR_SIX_BALA', 'CANONICAL_SHADBALA_STRENGTH'],
    mandatoryPrerequisites: ['R01_QUAL_PLANETARY_AVAILABILITY'],
    alternativePrerequisites: [],
    targetAnalyticalProperty: 'shadbala_numerical_applicability',
    targetProperty: 'planetary_capacity',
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
        (ev) =>
          ev.subject.id === subject &&
          (ev.observation.code === 'SHADBALA_MAJOR_SIX_BALA' ||
            ev.observation.code === 'CANONICAL_SHADBALA_STRENGTH') &&
          ev.verification.propagatedTrust !== 'blocked' &&
          ev.measurements.some((m) => m.metric === 'total_virupas' && typeof m.value === 'number' && Number.isFinite(m.value))
      );
      return hasShadbala ? true : 'indeterminate';
    },
  },
  {
    ruleId: 'R01_QUAL_BHAVABALA_APPLICABILITY',
    version: '1.0.0',
    ruleFamily: 'classical_qualification',
    ruleClassification: 'classical_qualification_rule',
    applicableSubjects: ['Ascendant'],
    applicableEntityKinds: ['house', 'ascendant'],
    applicableChartFrames: ['vedic_lahiri', 'bhava_chalit'],
    requiredEvidence: ['CANONICAL_BHAVABALA_STRENGTH', 'BHAVABALA_HOUSE_STRENGTH'],
    mandatoryPrerequisites: ['R01_QUAL_PLANETARY_AVAILABILITY'],
    alternativePrerequisites: [],
    targetAnalyticalProperty: 'bhavabala_house_strength_applicability',
    targetProperty: 'conditional_applicability',
    mechanismId: 'I01_QUALIFICATION',
    mathModelId: null,
    executionOrder: 3,
    dependencyConditions: ['Requires finite Bhavabala strength inputs without zero-coercion.'],
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'BPHS_CH27_BHAVABALA_ELIGIBILITY',
      citation: 'Bhavabala house strength requires verified house cusps and bhavadhipati/bhava-dig/drishti inputs.',
    },
    verificationStatus: 'methodological_convention',
    knownLimitations: ['Missing Bhavabala remains indeterminate and never coerces to 0 or false.'],
    provisionalEligibility: 'accept_with_provisional_cap',
    evaluator: (_subject, repo) => {
      const hasBhavabala = repo.natalEvidence.some(
        (ev) =>
          (ev.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' ||
            ev.observation.code === 'BHAVABALA_HOUSE_STRENGTH') &&
          ev.verification.propagatedTrust !== 'blocked' &&
          ev.measurements.some(
            (m) =>
              (m.metric === 'total_virupas' || m.metric === 'total_rupas') &&
              typeof m.value === 'number' &&
              Number.isFinite(m.value)
          )
      );
      return hasBhavabala ? true : 'indeterminate';
    },
  },
  {
    ruleId: 'R01_QUAL_CLASSICAL_DIGNITY_USABILITY',
    version: '1.0.0',
    ruleFamily: 'classical_qualification',
    ruleClassification: 'classical_qualification_rule',
    applicableSubjects: ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'],
    applicableEntityKinds: ['planet', 'node'],
    applicableChartFrames: ['vedic_lahiri'],
    requiredEvidence: ['VEDIC_D1_DIGNITY'],
    mandatoryPrerequisites: ['R01_QUAL_PLANETARY_AVAILABILITY'],
    alternativePrerequisites: ['VEDIC_D1_SIGN_HOUSE_PLACEMENT'],
    targetAnalyticalProperty: 'd1_positional_dignity_usability',
    targetProperty: 'positional_integrity',
    mechanismId: 'I01_QUALIFICATION',
    mathModelId: 'vedic_d1_dignity_category',
    executionOrder: 4,
    dependencyConditions: ['Ascendant excluded from planetary Rashi dignity evaluation.'],
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'BPHS_D1_RASHI_DIGNITY',
      citation: 'D1 Rashi dignity applicability requires planetary placement in a sidereal sign.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Nodal dignity conventions vary across schools and remain flagged.'],
    provisionalEligibility: 'accept_with_provisional_cap',
    evaluator: (subject, repo) => {
      if (subject === 'Ascendant') return false;
      const hasDignity = repo.natalEvidence.some(
        (ev) =>
          ev.subject.id === subject &&
          ev.observation.code === 'VEDIC_D1_DIGNITY' &&
          ev.verification.propagatedTrust !== 'blocked'
      );
      return hasDignity ? true : 'indeterminate';
    },
  },
  {
    ruleId: 'R01_QUAL_D9_NAVAMSA_REINFORCEMENT',
    version: '1.0.0',
    ruleFamily: 'classical_qualification',
    ruleClassification: 'classical_qualification_rule',
    applicableSubjects: ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu', 'Ascendant'],
    applicableEntityKinds: ['planet', 'node', 'ascendant'],
    applicableChartFrames: ['vedic_lahiri'],
    requiredEvidence: ['VEDIC_VARGA_PLACEMENT'],
    mandatoryPrerequisites: ['R01_QUAL_PLANETARY_AVAILABILITY'],
    alternativePrerequisites: ['VEDIC_MODIFICATION_VARGOTTAMA'],
    targetAnalyticalProperty: 'd9_divisional_reinforcement_eligibility',
    targetProperty: 'resilience',
    mechanismId: 'I01_QUALIFICATION',
    mathModelId: 'd1_d9_reinforcement_qualitative',
    executionOrder: 5,
    dependencyConditions: ['D9 placement is birth-time sensitive; missing D9 yields indeterminate.'],
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'BPHS_D9_NAVAMSA_QUALIFICATION',
      citation: 'Navamsa (D9) reinforcement qualification for Vargottama and divisional dignity.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Birth-time sensitive boundary; never auto-cancels D1 debilitation.'],
    provisionalEligibility: 'accept_with_provisional_cap',
    evaluator: (subject, repo) => {
      const hasD9 = repo.natalEvidence.some(
        (ev) =>
          ev.subject.id === subject &&
          ev.observation.code === 'VEDIC_VARGA_PLACEMENT' &&
          ev.verification.propagatedTrust !== 'blocked' &&
          ev.measurements.some((m) => m.metric === 'division' && m.value === 'D9')
      );
      return hasD9 ? true : 'indeterminate';
    },
  },
  {
    ruleId: 'R01_QUAL_OPERATING_CONDITION_EXPOSURE',
    version: '1.0.0',
    ruleFamily: 'classical_qualification',
    ruleClassification: 'classical_qualification_rule',
    applicableSubjects: ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'],
    applicableEntityKinds: ['planet', 'node'],
    applicableChartFrames: ['vedic_lahiri', 'astronomical_telemetry'],
    requiredEvidence: ['VEDIC_PLANET_OPERATING_CONDITIONS'],
    mandatoryPrerequisites: ['R01_QUAL_PLANETARY_AVAILABILITY'],
    alternativePrerequisites: ['VEDIC_MODIFICATION_COMBUSTION', 'VEDIC_MODIFICATION_GANDANTA', 'VEDIC_MODIFICATION_GRAHA_YUDDHA'],
    targetAnalyticalProperty: 'operating_condition_qualification',
    targetProperty: 'operating_condition',
    mechanismId: 'I01_QUALIFICATION',
    mathModelId: null,
    executionOrder: 6,
    dependencyConditions: ['Ascendant is a reference point and excluded from planetary combustion/retrogression/war conditions.'],
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'SURYA_SIDDHANTA_OPERATING_CONDITIONS',
      citation: 'Operating condition eligibility for planetary combustion, retrogression, Gandanta, and Graha Yuddha.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Nodes excluded from combustion & planetary war; telemetry checked separately.'],
    provisionalEligibility: 'accept_with_provisional_cap',
    evaluator: (subject, repo) => {
      if (subject === 'Ascendant') return false;
      const hasCond = repo.natalEvidence.some(
        (ev) =>
          ev.subject.id === subject &&
          (ev.observation.code === 'VEDIC_PLANET_OPERATING_CONDITIONS' ||
            ev.observation.code.startsWith('VEDIC_MODIFICATION_')) &&
          ev.verification.propagatedTrust !== 'blocked'
      );
      return hasCond ? true : 'indeterminate';
    },
  },
  {
    ruleId: 'R01_QUAL_CONFIGURATION_YOGA_OR_DOSHA',
    version: '1.0.0',
    ruleFamily: 'classical_qualification',
    ruleClassification: 'classical_qualification_rule',
    applicableSubjects: ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu', 'Ascendant'],
    applicableEntityKinds: ['yoga', 'dosha', 'configuration'],
    applicableChartFrames: ['vedic_lahiri', 'western_tropical'],
    requiredEvidence: ['YOGA_DETECTION', 'DOSHA_DETECTION', 'PARIVARTANA_EXCHANGE'],
    mandatoryPrerequisites: ['R01_QUAL_PLANETARY_AVAILABILITY'],
    alternativePrerequisites: ['YOGA_DETECTION', 'DOSHA_DETECTION', 'PARIVARTANA_EXCHANGE'],
    targetAnalyticalProperty: 'configuration_formation_qualification',
    targetProperty: 'configuration_integrity',
    mechanismId: 'I01_QUALIFICATION',
    mathModelId: null,
    executionOrder: 7,
    dependencyConditions: [
      'Q = A AND (B OR C): Requires core planetary/formation presence (A) plus primary or alternative qualifying structural condition.',
      'Invariant: High participant Shadbala can NEVER promote a failed (false) or indeterminate configuration to qualified (true).',
    ],
    sourceAttribution: {
      sourceType: 'classical',
      referenceCode: 'BPHS_YOGA_DOSHA_FORMATION_GATE',
      citation: 'Configuration qualification requires geometric/lordship conditions strictly independent of participant strength.',
    },
    verificationStatus: 'verified_internal',
    knownLimitations: ['Does not adjudicate cancellation (I05/I06) or conflict resolution (K07).'],
    provisionalEligibility: 'accept_with_provisional_cap',
    evaluator: (_subject, repo) => {
      const hasConfigEvidence = repo.natalEvidence.some(
        (ev) =>
          ev.family === 'configuration' &&
          ev.verification.propagatedTrust !== 'blocked'
      );
      return hasConfigEvidence ? true : 'indeterminate';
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

export function assertRegisteredR01Rule(
  ruleId: string,
  expectedVersion?: string
): R01QualificationRuleDefinition {
  const rule = getR01QualificationRule(ruleId);
  if (expectedVersion && rule.version !== expectedVersion) {
    throw new UnregisteredQualificationRuleError(`${ruleId}@${expectedVersion} != ${rule.version}`);
  }
  return rule;
}

export function isR01RuleRegistered(ruleId: string): boolean {
  return registryMap.has(ruleId);
}

export function listR01QualificationRules(): R01QualificationRuleDefinition[] {
  return Array.from(registryMap.values());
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
