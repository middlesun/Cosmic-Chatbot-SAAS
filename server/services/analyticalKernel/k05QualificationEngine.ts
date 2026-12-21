/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K05 I01 Qualification Engine
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero input mutation.
 *
 * Implements §14 Three-Valued Qualification (I01):
 *  - Kleene three-valued truth table over { true, false, 'indeterminate' }
 *  - Q = A AND B AND C  and  Q = A AND (B OR C)
 *  - Missing required evidence maps to 'indeterminate' (never false or 0)
 *  - Enforces K03 AC6 exclusion (excluded evidence cannot qualify I01 true)
 *  - Propagates Package 04 provisional trust ceiling via uncertaintyBridge
 *  - Enforces invariant: a non-qualifying/failed configuration NEVER becomes qualified
 *    because of high Shadbala/strength of participating planets.
 */

import { sha256Hex } from './lineage';
import {
  buildPackage05RecordId,
  PACKAGE05_CONTRACT_VERSION,
  type AnalyticalExecutionStatus,
  type Package05RecordEnvelope,
} from './package05Types';
import {
  K05_CORE_ENGINE_VERSION,
  type I01CustomQualificationProbeInput,
  type I01PrerequisiteEvaluation,
  type I01QualificationEvaluation,
  type I01QualificationFormulaKind,
  type InteractionTargetProperty,
  type K05QualificationReport,
  type PmlEntityKind,
  type ThreeValuedLogicValue,
} from './k05Types';
import {
  assertRegisteredR01Rule,
  listR01QualificationRules,
} from './r01QualificationRegistry';
import { evaluateSelectiveUncertainty } from './uncertaintyBridge';
import { evaluateLocalConfigurationRule } from './q05q06Registry';
import type { Q05Q06ConfigurationKind } from './q05q06Types';
import type { AnalyticalKernelK03AuthorityResult } from './k03Types';
import type { K04RelationalIntelligenceResult } from './k03k04Pipeline';
import {
  PHI_READY_PLANETS,
  PLANETARY_STATE_SUBJECTS,
  type AnalyticalEvidenceRepository,
  type AnalyticalKernelK02StateResult,
  type EvidenceEntityRef,
  type PlanetaryStateSubjectName,
  type PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. Kleene Three-Valued Logic Operators (§14)
// ============================================================================

export function kleeneAnd(a: ThreeValuedLogicValue, b: ThreeValuedLogicValue): ThreeValuedLogicValue {
  if (a === false || b === false) return false;
  if (a === true && b === true) return true;
  return 'indeterminate';
}

export function kleeneOr(a: ThreeValuedLogicValue, b: ThreeValuedLogicValue): ThreeValuedLogicValue {
  if (a === true || b === true) return true;
  if (a === false && b === false) return false;
  return 'indeterminate';
}

export function kleeneNot(a: ThreeValuedLogicValue): ThreeValuedLogicValue {
  if (a === true) return false;
  if (a === false) return true;
  return 'indeterminate';
}

export function evaluateKleeneAndAll(values: readonly ThreeValuedLogicValue[]): ThreeValuedLogicValue {
  if (values.length === 0) return 'indeterminate';
  let acc: ThreeValuedLogicValue = true;
  for (const v of values) {
    acc = kleeneAnd(acc, v);
  }
  return acc;
}

export function evaluateKleeneOrAll(values: readonly ThreeValuedLogicValue[]): ThreeValuedLogicValue {
  if (values.length === 0) return 'indeterminate';
  let acc: ThreeValuedLogicValue = false;
  for (const v of values) {
    acc = kleeneOr(acc, v);
  }
  return acc;
}

/**
 * Evaluates Q = (A1 AND A2 ... ) AND (B1 OR B2 ...)
 */
export function evaluateKleeneMandatoryAndAlternative(
  mandatory: readonly ThreeValuedLogicValue[],
  alternative: readonly ThreeValuedLogicValue[]
): ThreeValuedLogicValue {
  const mandatoryCombined = mandatory.length > 0 ? evaluateKleeneAndAll(mandatory) : true;
  if (alternative.length === 0) {
    return mandatoryCombined;
  }
  const altCombined = evaluateKleeneOrAll(alternative);
  return kleeneAnd(mandatoryCombined, altCombined);
}

// ============================================================================
// 2. Helpers: Subject Kinds, K03 AC6 Set, High-Shadbala Check
// ============================================================================

function getEntityKindForSubject(subject: PlanetaryStateSubjectName): PmlEntityKind {
  if (subject === 'Rahu' || subject === 'Ketu') return 'node';
  if (subject === 'Ascendant') return 'ascendant';
  return 'planet';
}

function getParticipantHighShadbalaSubjects(
  subjects: readonly PlanetaryStateSubjectName[],
  k02State: AnalyticalKernelK02StateResult
): PlanetaryStateSubjectName[] {
  const high: PlanetaryStateSubjectName[] = [];
  for (const subj of subjects) {
    if (!(PHI_READY_PLANETS as readonly string[]).includes(subj)) continue;
    const st = k02State.subjectStates[subj];
    if (!st) continue;
    const ratioSig = st.dimensions.capacity.signals.find(
      (s) => s.signalKey === 'shadbala_bphs_rupa_ratio' || s.signalKey === 'canonical_shadbala_bphs_rupa_ratio'
    );
    if (ratioSig && typeof ratioSig.normalizedValue === 'number' && ratioSig.normalizedValue >= 1.0) {
      high.push(subj);
    }
  }
  return high.sort((a, b) => a.localeCompare(b));
}

function collectK03Ac6ExcludedEvidenceIds(
  k03Authority: AnalyticalKernelK03AuthorityResult
): Set<string> {
  const excluded = new Set<string>();
  for (const cear of k03Authority.cearRecords) {
    if (cear.authorityClassification === 'AC6') {
      excluded.add(cear.evidenceId);
    }
  }
  return excluded;
}

function hasUsableNonAc6EvidenceForRule(
  evidenceIds: readonly string[],
  ac6Set: ReadonlySet<string>,
  repo: AnalyticalEvidenceRepository,
  strictNonProvisional: boolean
): {
  qualifyingIds: string[];
  excludedByAc6Ids: string[];
  provisionalIds: string[];
  blockedIds: string[];
} {
  const evMap = new Map(repo.natalEvidence.map((e) => [e.evidenceId, e]));
  const qualifyingIds: string[] = [];
  const excludedByAc6Ids: string[] = [];
  const provisionalIds: string[] = [];
  const blockedIds: string[] = [];

  for (const id of evidenceIds) {
    const ev = evMap.get(id);
    if (!ev) continue;
    if (ev.verification.propagatedTrust === 'blocked') {
      blockedIds.push(id);
      continue;
    }
    if (ac6Set.has(id)) {
      excludedByAc6Ids.push(id);
      continue;
    }
    if (ev.verification.propagatedTrust === 'provisional') {
      if (strictNonProvisional) {
        excludedByAc6Ids.push(id);
        continue;
      }
      provisionalIds.push(id);
    }
    qualifyingIds.push(id);
  }

  return {
    qualifyingIds: Array.from(new Set(qualifyingIds)).sort((a, b) => a.localeCompare(b)),
    excludedByAc6Ids: Array.from(new Set(excludedByAc6Ids)).sort((a, b) => a.localeCompare(b)),
    provisionalIds: Array.from(new Set(provisionalIds)).sort((a, b) => a.localeCompare(b)),
    blockedIds: Array.from(new Set(blockedIds)).sort((a, b) => a.localeCompare(b)),
  };
}

function buildI01Envelope(params: {
  ruleId: string;
  targetEntityId: string;
  evidenceIds: string[];
  relationshipIds: string[];
  authorityRecordIds: string[];
  chartVersion: string;
  trustCeiling: PropagatedTrustLevel;
  executionStatus: AnalyticalExecutionStatus;
  limitations: string[];
  extraKey?: string;
}): Package05RecordEnvelope {
  return {
    schemaVersion: PACKAGE05_CONTRACT_VERSION,
    recordId: buildPackage05RecordId('K05', params.ruleId, params.targetEntityId, params.extraKey),
    capability: 'K05',
    ruleId: params.ruleId,
    evidenceIds: [...params.evidenceIds].sort((a, b) => a.localeCompare(b)),
    relationshipIds: [...params.relationshipIds].sort((a, b) => a.localeCompare(b)),
    authorityRecordIds: [...params.authorityRecordIds].sort((a, b) => a.localeCompare(b)),
    parentFindingIds: [],
    chartVersion: params.chartVersion,
    independenceGroups: [],
    dependencyLineage: [],
    sensitivity: {
      birthTimeSensitive: false,
      sandhiOrBoundaryRisk: false,
      conventionSensitive: params.trustCeiling === 'provisional',
      reasons: params.limitations,
    },
    verification: {
      computational: params.trustCeiling === 'blocked' ? 'unavailable' : 'verified_internal',
      methodological: params.trustCeiling === 'provisional' ? 'contested_or_uncalibrated' : 'classical_standard',
      empirical: 'not_validated',
    },
    executionStatus: params.executionStatus,
    limitations: params.limitations,
    empiricalStatus: 'not_validated',
  };
}

function mapThreeValuedToExecutionStatus(
  result: ThreeValuedLogicValue,
  strictExcluded: boolean,
  provisionalCapped: boolean,
  inapplicable: boolean
): AnalyticalExecutionStatus {
  if (inapplicable && result === false) return 'not_applicable';
  if (strictExcluded) return 'excluded_by_provisional_policy';
  if (result === true) {
    return provisionalCapped ? 'partially_executed' : 'applicable_and_executed';
  }
  if (result === false) return 'qualification_failed';
  return 'qualification_indeterminate';
}

// ============================================================================
// 3. Main I01 Qualification Evaluator
// ============================================================================

export function evaluateK05Qualification(params: {
  k01Repo: AnalyticalEvidenceRepository;
  k02State: AnalyticalKernelK02StateResult;
  k03Authority: AnalyticalKernelK03AuthorityResult;
  k04Relational: K04RelationalIntelligenceResult;
  strictNonProvisional?: boolean;
  customQualificationProbes?: readonly I01CustomQualificationProbeInput[];
}): K05QualificationReport {
  const {
    k01Repo,
    k02State,
    k03Authority,
    k04Relational,
    strictNonProvisional = false,
    customQualificationProbes = [],
  } = params;

  const ac6GlobalSet = collectK03Ac6ExcludedEvidenceIds(k03Authority);
  const evaluations: I01QualificationEvaluation[] = [];
  const r01Rules = listR01QualificationRules().sort(
    (a, b) => a.executionOrder - b.executionOrder || a.ruleId.localeCompare(b.ruleId)
  );
  const chartVersion = k01Repo.sourceChart.sourceSchemaVersion || 'k01.1.0';

  // Helper to get K03 authority records for an entity
  const getCearIdsForEvidence = (evIds: readonly string[]): string[] => {
    const evSet = new Set(evIds);
    return k03Authority.cearRecords
      .filter((c) => evSet.has(c.evidenceId))
      .map((c) => c.authorityRecordId)
      .sort((a, b) => a.localeCompare(b));
  };

  // A. Evaluate registered R01 rules across all 10 subjects (Planets, Nodes, Ascendant)
  for (const subject of PLANETARY_STATE_SUBJECTS) {
    const entityKind = getEntityKindForSubject(subject);
    const entityId = subject === 'Ascendant' ? 'ascendant:Ascendant' : `planet:${subject}`;
    const targetEntity: EvidenceEntityRef = {
      type: entityKind === 'ascendant' ? 'ascendant' : 'planet',
      id: entityId,
      name: subject,
    };

    for (const ruleDef of r01Rules) {
      const rule = assertRegisteredR01Rule(ruleDef.ruleId, ruleDef.version);
      if (
        rule.ruleId === 'R01_QUAL_BHAVABALA_APPLICABILITY' ||
        rule.ruleId === 'R01_QUAL_CONFIGURATION_YOGA_OR_DOSHA'
      ) {
        continue;
      }

      const targetProperty: InteractionTargetProperty =
        rule.targetProperty ?? 'conditional_applicability';

      // Evaluate mandatory prerequisites
      const mandatoryResults: I01PrerequisiteEvaluation[] = [];
      for (const prereqRuleId of rule.mandatoryPrerequisites) {
        const prereqRule = assertRegisteredR01Rule(prereqRuleId);
        const rawRes = prereqRule.applicableSubjects.includes(subject)
          ? prereqRule.evaluator(subject, k01Repo)
          : false;
        const matchingEv = k01Repo.natalEvidence
          .filter(
            (e) =>
              e.subject.id === subject &&
              prereqRule.requiredEvidence.includes(e.observation.code)
          )
          .map((e) => e.evidenceId);
        const check = hasUsableNonAc6EvidenceForRule(
          matchingEv,
          ac6GlobalSet,
          k01Repo,
          strictNonProvisional
        );

        let effectiveRes: ThreeValuedLogicValue = rawRes;
        if (rawRes === true && matchingEv.length > 0 && check.qualifyingIds.length === 0) {
          // AC6 or strictNonProvisional excluded all matching evidence -> cannot qualify true!
          effectiveRes = 'indeterminate';
        }
        mandatoryResults.push({
          prerequisiteId: prereqRuleId,
          ruleId: prereqRuleId,
          label: prereqRule.targetAnalyticalProperty,
          role: 'mandatory',
          result: effectiveRes,
          evidenceIds: check.qualifyingIds,
          excludedByAc6Ids: check.excludedByAc6Ids,
          provisionalEvidenceIds: check.provisionalIds,
          missingInputs: effectiveRes === 'indeterminate' ? [...prereqRule.requiredEvidence] : [],
          reason:
            effectiveRes === true
              ? `Prerequisite ${prereqRuleId} satisfied.`
              : effectiveRes === false
              ? `Subject ${subject} inapplicable for ${prereqRuleId}.`
              : `Missing or AC6-excluded evidence for ${prereqRuleId} (indeterminate, zero coercion).`,
        });
      }

      // Evaluate primary rule itself
      const subjectMatchingEv = k01Repo.natalEvidence
        .filter((e) => {
          if (rule.ruleId === 'R01_QUAL_BHAVABALA_APPLICABILITY') {
            return rule.requiredEvidence.includes(e.observation.code);
          }
          if (rule.ruleId === 'R01_QUAL_PLANETARY_AVAILABILITY') {
            return e.subject.id === subject && e.frame === 'vedic_lahiri';
          }
          return (
            e.subject.id === subject &&
            (rule.requiredEvidence.includes(e.observation.code) ||
              (rule.ruleId === 'R01_QUAL_OPERATING_CONDITION_EXPOSURE' &&
                e.observation.code.startsWith('VEDIC_MODIFICATION_')))
          );
        })
        .map((e) => e.evidenceId);

      // Filter AC6 exclusions specifically for the relevant objective where applicable
      const evObjMap = new Map(k01Repo.natalEvidence.map((e) => [e.evidenceId, e]));
      const objectiveRelevantAc6 = new Set<string>();
      for (const cear of k03Authority.cearRecords) {
        if (cear.authorityClassification !== 'AC6') continue;
        if (
          (rule.ruleId === 'R01_QUAL_SHADBALA_APPLICABILITY' &&
            cear.objectiveId === 'planetary_quantitative_capacity') ||
          (rule.ruleId === 'R01_QUAL_BHAVABALA_APPLICABILITY' &&
            cear.objectiveId === 'house_governance') ||
          (rule.ruleId === 'R01_QUAL_CLASSICAL_DIGNITY_USABILITY' &&
            cear.objectiveId === 'planetary_dignity_and_positional_condition') ||
          (rule.ruleId === 'R01_QUAL_D9_NAVAMSA_REINFORCEMENT' &&
            cear.objectiveId === 'divisional_condition')
        ) {
          objectiveRelevantAc6.add(cear.evidenceId);
        }
      }
      // Also include universal AC6 (e.g. temporal quarantine / blocked) if all CEARs for evidence are AC6
      for (const id of subjectMatchingEv) {
        const cearsForId = k03Authority.cearRecords.filter((c) => c.evidenceId === id);
        if (cearsForId.length > 0 && cearsForId.every((c) => c.authorityClassification === 'AC6')) {
          objectiveRelevantAc6.add(id);
        }
      }

      const selfCheck = hasUsableNonAc6EvidenceForRule(
        subjectMatchingEv,
        objectiveRelevantAc6,
        k01Repo,
        strictNonProvisional
      );

      let selfResult: ThreeValuedLogicValue = rule.applicableSubjects.includes(subject)
        ? rule.evaluator(subject, k01Repo)
        : false;

      if (selfResult === true && subjectMatchingEv.length > 0 && selfCheck.qualifyingIds.length === 0) {
        selfResult = 'indeterminate';
      }

      mandatoryResults.push({
        prerequisiteId: `${rule.ruleId}::primary`,
        ruleId: rule.ruleId,
        label: rule.targetAnalyticalProperty,
        role: 'mandatory',
        result: selfResult,
        evidenceIds: selfCheck.qualifyingIds,
        excludedByAc6Ids: selfCheck.excludedByAc6Ids,
        provisionalEvidenceIds: selfCheck.provisionalIds,
        missingInputs: selfResult === 'indeterminate' ? [...rule.requiredEvidence] : [],
        reason:
          selfResult === true
            ? `${rule.ruleId} satisfied for ${subject}.`
            : selfResult === false
            ? `${subject} is classically inapplicable for ${rule.ruleId} (e.g. non-planetary or node exclusion).`
            : `Required evidence for ${rule.ruleId} on ${subject} is missing or excluded by AC6/provisional gate (indeterminate).`,
      });

      // Evaluate alternative prerequisites (OR group) when declared
      const alternativeResults: I01PrerequisiteEvaluation[] = [];
      for (const altCode of rule.alternativePrerequisites) {
        const altEvIds = k01Repo.natalEvidence
          .filter((e) => e.subject.id === subject && e.observation.code === altCode)
          .map((e) => e.evidenceId);
        const altCheck = hasUsableNonAc6EvidenceForRule(
          altEvIds,
          objectiveRelevantAc6,
          k01Repo,
          strictNonProvisional
        );
        const altRes: ThreeValuedLogicValue =
          altEvIds.length === 0
            ? 'indeterminate'
            : altCheck.qualifyingIds.length > 0
            ? true
            : 'indeterminate';

        alternativeResults.push({
          prerequisiteId: `${rule.ruleId}::alt::${altCode}`,
          ruleId: null,
          label: altCode,
          role: 'alternative',
          result: altRes,
          evidenceIds: altCheck.qualifyingIds,
          excludedByAc6Ids: altCheck.excludedByAc6Ids,
          provisionalEvidenceIds: altCheck.provisionalIds,
          missingInputs: altRes === 'indeterminate' ? [altCode] : [],
          reason:
            altRes === true
              ? `Alternative prerequisite ${altCode} present.`
              : `Alternative prerequisite ${altCode} missing or excluded.`,
        });
      }

      // Combine: primary mandatory checks must hold; alternative checks only enter if selfResult wasn't already sufficient or if explicitly modelled as A AND (B OR C)
      // Specifically: mandatoryResults = [prereq..., primary]. If primary is true, self AND prereqs = true; if primary is indeterminate & alternative exists, A AND (B OR C) allows alternative channel!
      const prereqOnly = mandatoryResults.slice(0, -1).map((m) => m.result);
      const combinedResult: ThreeValuedLogicValue =
        alternativeResults.length > 0 && selfResult !== false
          ? evaluateKleeneMandatoryAndAlternative(
              prereqOnly,
              [selfResult, ...alternativeResults.map((a) => a.result)]
            )
          : evaluateKleeneAndAll(mandatoryResults.map((m) => m.result));

      const allQualifyingIds = Array.from(
        new Set([
          ...mandatoryResults.flatMap((m) => m.evidenceIds),
          ...alternativeResults.flatMap((a) => a.evidenceIds),
        ])
      ).sort((a, b) => a.localeCompare(b));

      const allAc6Ids = Array.from(
        new Set([
          ...mandatoryResults.flatMap((m) => m.excludedByAc6Ids),
          ...alternativeResults.flatMap((a) => a.excludedByAc6Ids),
        ])
      ).sort((a, b) => a.localeCompare(b));

      const uncertainty = evaluateSelectiveUncertainty(allQualifyingIds, k01Repo);
      const provisionalCapped =
        uncertainty.trustCeiling === 'provisional' ||
        allQualifyingIds.some((id) => evObjMap.get(id)?.verification.propagatedTrust === 'provisional');

      const highShadbalaSelf =
        combinedResult !== true
          ? getParticipantHighShadbalaSubjects([subject], k02State)
          : [];
      const highStrengthOverrideBlocked = highShadbalaSelf.length > 0 && combinedResult !== true;

      const executionStatus = mapThreeValuedToExecutionStatus(
        combinedResult,
        strictNonProvisional && allAc6Ids.length > 0 && allQualifyingIds.length === 0,
        provisionalCapped,
        !rule.applicableSubjects.includes(subject)
      );

      const limitations = Array.from(
        new Set([
          ...rule.knownLimitations,
          ...uncertainty.inheritedLimitations,
          ...(highStrengthOverrideBlocked
            ? [`High Shadbala on ${highShadbalaSelf.join(', ')} blocked from overriding failed/indeterminate I01 qualification.`]
            : []),
        ])
      );

      const qualificationId = `i01_${sha256Hex(`${rule.ruleId}|${entityId}|${targetProperty}`).slice(0, 20)}`;

      evaluations.push({
        qualificationId,
        ruleId: rule.ruleId,
        ruleVersion: rule.version,
        targetEntity,
        targetEntityKind: entityKind,
        targetProperty,
        formulaKind: alternativeResults.length > 0 ? 'A_AND_B_OR_C' : 'AND_ALL',
        mandatoryResults,
        alternativeResults,
        combinedResult,
        executionStatus,
        highStrengthOverrideBlocked,
        highStrengthBlockedReason: highStrengthOverrideBlocked
          ? `Non-qualifying or indeterminate I01 outcome cannot become qualified due to strong Shadbala (${highShadbalaSelf.join(', ')}).`
          : null,
        provisionalCapped,
        trustCeiling: uncertainty.trustCeiling,
        excludedByAc6Ids: allAc6Ids,
        sourceEvidenceIds: Array.from(new Set(subjectMatchingEv)).sort((a, b) => a.localeCompare(b)),
        qualifyingEvidenceIds: allQualifyingIds,
        unresolvedPrerequisites: Array.from(
          new Set([
            ...mandatoryResults.flatMap((m) => m.missingInputs),
            ...alternativeResults.flatMap((a) => a.missingInputs),
          ])
        ).sort((a, b) => a.localeCompare(b)),
        limitations,
        envelope: buildI01Envelope({
          ruleId: rule.ruleId,
          targetEntityId: entityId,
          evidenceIds: allQualifyingIds,
          relationshipIds: [],
          authorityRecordIds: getCearIdsForEvidence(allQualifyingIds),
          chartVersion,
          trustCeiling: uncertainty.trustCeiling,
          executionStatus,
          limitations,
          extraKey: targetProperty,
        }),
        empiricalStatus: 'not_validated',
      });
    }
  }

  // B. Evaluate House Bhavabala Qualification (H1..H12) — zero coercion if missing
  const bhavaRule = assertRegisteredR01Rule('R01_QUAL_BHAVABALA_APPLICABILITY');
  for (let h = 1; h <= 12; h += 1) {
    const houseId = `house:vedic_lahiri:H${h}`;
    const targetEntity: EvidenceEntityRef = {
      type: 'house',
      id: houseId,
      name: `House ${h}`,
    };
    const houseEv = k01Repo.natalEvidence.filter(
      (e) =>
        (e.subject.id === `H${h}` || e.subject.id === houseId) &&
        bhavaRule.requiredEvidence.includes(e.observation.code)
    );
    const houseEvIds = houseEv.map((e) => e.evidenceId);
    const check = hasUsableNonAc6EvidenceForRule(
      houseEvIds,
      ac6GlobalSet,
      k01Repo,
      strictNonProvisional
    );
    const hasFiniteVal = houseEv.some((ev) =>
      ev.measurements.some(
        (m) =>
          (m.metric === 'total_virupas' || m.metric === 'total_rupas') &&
          typeof m.value === 'number' &&
          Number.isFinite(m.value)
      )
    );
    const combinedResult: ThreeValuedLogicValue =
      houseEv.length === 0 || !hasFiniteVal
        ? 'indeterminate'
        : check.qualifyingIds.length > 0
        ? true
        : 'indeterminate';

    const uncertainty = evaluateSelectiveUncertainty(check.qualifyingIds, k01Repo);
    const provisionalCapped = uncertainty.trustCeiling === 'provisional';
    const executionStatus = mapThreeValuedToExecutionStatus(
      combinedResult,
      strictNonProvisional && check.excludedByAc6Ids.length > 0 && check.qualifyingIds.length === 0,
      provisionalCapped,
      false
    );
    const limitations = [
      ...bhavaRule.knownLimitations,
      ...uncertainty.inheritedLimitations,
    ];

    evaluations.push({
      qualificationId: `i01_${sha256Hex(`${bhavaRule.ruleId}|${houseId}`).slice(0, 20)}`,
      ruleId: bhavaRule.ruleId,
      ruleVersion: bhavaRule.version,
      targetEntity,
      targetEntityKind: 'house',
      targetProperty: 'conditional_applicability',
      formulaKind: 'SINGLE',
      mandatoryResults: [
        {
          prerequisiteId: `${bhavaRule.ruleId}::H${h}`,
          ruleId: bhavaRule.ruleId,
          label: `H${h} Bhavabala finite input gate`,
          role: 'mandatory',
          result: combinedResult,
          evidenceIds: check.qualifyingIds,
          excludedByAc6Ids: check.excludedByAc6Ids,
          provisionalEvidenceIds: check.provisionalIds,
          missingInputs: combinedResult === 'indeterminate' ? ['BHAVABALA_HOUSE_STRENGTH'] : [],
          reason:
            combinedResult === true
              ? `Finite Bhavabala input available for H${h}.`
              : `Bhavabala missing or excluded for H${h}; remains indeterminate (never coerced to 0 or false).`,
        },
      ],
      alternativeResults: [],
      combinedResult,
      executionStatus,
      highStrengthOverrideBlocked: false,
      highStrengthBlockedReason: null,
      provisionalCapped,
      trustCeiling: uncertainty.trustCeiling,
      excludedByAc6Ids: check.excludedByAc6Ids,
      sourceEvidenceIds: houseEvIds,
      qualifyingEvidenceIds: check.qualifyingIds,
      unresolvedPrerequisites: combinedResult === 'indeterminate' ? ['BHAVABALA_HOUSE_STRENGTH'] : [],
      limitations,
      envelope: buildI01Envelope({
        ruleId: bhavaRule.ruleId,
        targetEntityId: houseId,
        evidenceIds: check.qualifyingIds,
        relationshipIds: [],
        authorityRecordIds: getCearIdsForEvidence(check.qualifyingIds),
        chartVersion,
        trustCeiling: uncertainty.trustCeiling,
        executionStatus,
        limitations,
      }),
      empiricalStatus: 'not_validated',
    });
  }

  // C. Evaluate Configurations / Yogas / Doshas from K04 NIG using Q = A AND (B OR C)
  const cfgRule = assertRegisteredR01Rule('R01_QUAL_CONFIGURATION_YOGA_OR_DOSHA');
  const sortedConfigs = [...k04Relational.nig.configurationParticipants].sort((a, b) =>
    a.configurationEntityId.localeCompare(b.configurationEntityId)
  );
  for (const cfg of sortedConfigs) {
    const entityKind: PmlEntityKind =
      cfg.configurationType === 'dosha'
        ? 'dosha'
        : cfg.configurationType === 'parashari_yoga' || cfg.configurationType === 'jaimini_yoga'
        ? 'yoga'
        : 'configuration';

    const targetEntity: EvidenceEntityRef = {
      type: entityKind === 'dosha' ? 'dosha' : entityKind === 'yoga' ? 'yoga' : 'configuration',
      id: cfg.configurationEntityId,
      name: cfg.name,
    };

    const check = hasUsableNonAc6EvidenceForRule(
      cfg.originalEvidenceIds,
      ac6GlobalSet,
      k01Repo,
      strictNonProvisional
    );

    // Check local classical verifier first so K05 agrees with Q05/Q06 (AUD-12: e.g. Mangal Dosha H12).
    // Never coerce unverified provider isPresent=false into a failed local qualification (AUD-09).
    const q05Kind: Q05Q06ConfigurationKind =
      cfg.configurationType === 'dosha'
        ? 'dosha'
        : cfg.configurationType === 'parivartana_exchange'
        ? 'parivartana_exchange'
        : cfg.configurationType === 'parashari_yoga'
        ? 'parashari_yoga'
        : cfg.configurationType === 'jaimini_yoga'
        ? 'jaimini_yoga'
        : 'other_configuration';

    const localOutcome = evaluateLocalConfigurationRule({
      name: cfg.name,
      configurationKind: q05Kind,
      chartFrame: String(cfg.chartFrame),
      methodology: cfg.configurationType === 'jaimini_yoga' ? 'jaimini' : 'parashari',
      participantIds: [
        ...cfg.requiredParticipants,
        ...cfg.alternativeParticipants,
        ...cfg.supportingParticipants,
      ].map((p) => p.entityId),
      providerPresent: cfg.isPresent ?? null,
      providerEvidenceIds: cfg.originalEvidenceIds,
      k01Repo,
      k04Relational,
    });

    // Mandatory A: configuration presence flag & non-empty participants.
    // Verified local rule takes precedence; unverified provider isPresent=false stays 'indeterminate' (not_evaluated).
    const reqMembersPresent: ThreeValuedLogicValue = localOutcome
      ? localOutcome.threeValuedResult
      : cfg.isPresent === true &&
          (cfg.requiredParticipants.length > 0 || cfg.alternativeParticipants.length > 0)
        ? true
        : 'indeterminate';

    const evAvailable: ThreeValuedLogicValue = localOutcome
      ? localOutcome.sourceEvidenceIds.length > 0
        ? true
        : 'indeterminate'
      : cfg.originalEvidenceIds.length === 0
        ? 'indeterminate'
        : check.qualifyingIds.length > 0
        ? true
        : 'indeterminate';

    // Alternative (B OR C): either requiredParticipants satisfied OR alternativeParticipants satisfied
    const reqAltB: ThreeValuedLogicValue = localOutcome
      ? localOutcome.threeValuedResult
      : cfg.isPresent === true && cfg.requiredParticipants.length > 0
        ? true
        : 'indeterminate';
    const altC: ThreeValuedLogicValue = localOutcome
      ? localOutcome.threeValuedResult === true
        ? true
        : false
      : cfg.isPresent === true &&
          (cfg.alternativeParticipants.length > 0 || cfg.supportingParticipants.length > 0)
        ? true
        : 'indeterminate';

    const mandatoryResults: I01PrerequisiteEvaluation[] = [
      {
        prerequisiteId: `${cfg.configurationEntityId}::A_presence`,
        ruleId: localOutcome?.ruleId ?? cfgRule.ruleId,
        label: 'Configuration formation geometry/presence (A)',
        role: 'mandatory',
        result: kleeneAnd(reqMembersPresent, evAvailable),
        evidenceIds: localOutcome
          ? Array.from(new Set([...check.qualifyingIds, ...localOutcome.sourceEvidenceIds]))
          : check.qualifyingIds,
        excludedByAc6Ids: check.excludedByAc6Ids,
        provisionalEvidenceIds: check.provisionalIds,
        missingInputs:
          reqMembersPresent === 'indeterminate'
            ? [localOutcome ? 'local_rule_input' : 'local_classical_rule_verifier']
            : [],
        reason: localOutcome
          ? `Local classical verifier (${localOutcome.ruleId}): ${localOutcome.definingConditions[0]?.reason ?? String(localOutcome.threeValuedResult)}`
          : reqMembersPresent === true
            ? `Configuration "${cfg.name}" formation geometry verified (provider-detected).`
            : cfg.isPresent === false
              ? `Provider reported is_present=false with no local classical rule verifier (not_evaluated; stays indeterminate, never failed).`
              : `Configuration "${cfg.name}" formation geometry incomplete (indeterminate).`,
      },
    ];

    const alternativeResults: I01PrerequisiteEvaluation[] = [
      {
        prerequisiteId: `${cfg.configurationEntityId}::B_required_participants`,
        ruleId: cfgRule.ruleId,
        label: 'Required participants present (B)',
        role: 'alternative',
        result: reqAltB,
        evidenceIds: check.qualifyingIds,
        excludedByAc6Ids: [],
        provisionalEvidenceIds: [],
        missingInputs: [],
        reason: `${cfg.requiredParticipants.length} required participant(s).`,
      },
      {
        prerequisiteId: `${cfg.configurationEntityId}::C_alternative_or_supporting`,
        ruleId: cfgRule.ruleId,
        label: 'Alternative or supporting condition (C)',
        role: 'alternative',
        result: altC,
        evidenceIds: check.qualifyingIds,
        excludedByAc6Ids: [],
        provisionalEvidenceIds: [],
        missingInputs: [],
        reason: `${cfg.alternativeParticipants.length} alternative, ${cfg.supportingParticipants.length} supporting participant(s).`,
      },
    ];

    const combinedResult = evaluateKleeneMandatoryAndAlternative(
      mandatoryResults.map((m) => m.result),
      alternativeResults.map((a) => a.result)
    );

    // Extract participating planet subjects to enforce high-Shadbala non-override guard
    const participantSubjects: PlanetaryStateSubjectName[] = [];
    for (const m of [
      ...cfg.requiredParticipants,
      ...cfg.alternativeParticipants,
      ...cfg.supportingParticipants,
    ]) {
      const candidate = m.name as PlanetaryStateSubjectName;
      if ((PLANETARY_STATE_SUBJECTS as readonly string[]).includes(candidate)) {
        participantSubjects.push(candidate);
      }
    }
    const highShadbalaParticipants =
      combinedResult !== true
        ? getParticipantHighShadbalaSubjects(participantSubjects, k02State)
        : [];
    const highStrengthOverrideBlocked =
      combinedResult !== true && highShadbalaParticipants.length > 0;

    const uncertainty = evaluateSelectiveUncertainty(check.qualifyingIds, k01Repo);
    const provisionalCapped = uncertainty.trustCeiling === 'provisional';
    const executionStatus = mapThreeValuedToExecutionStatus(
      combinedResult,
      strictNonProvisional && check.excludedByAc6Ids.length > 0 && check.qualifyingIds.length === 0,
      provisionalCapped,
      false
    );

    const limitations = Array.from(
      new Set([
        ...cfgRule.knownLimitations,
        ...uncertainty.inheritedLimitations,
        ...(highStrengthOverrideBlocked
          ? [
              `Blocked promotion of failed/indeterminate "${cfg.name}" despite strong Shadbala on ${highShadbalaParticipants.join(', ')}.`,
            ]
          : []),
      ])
    );

    evaluations.push({
      qualificationId: `i01_${sha256Hex(`${cfgRule.ruleId}|${cfg.configurationEntityId}`).slice(0, 20)}`,
      ruleId: cfgRule.ruleId,
      ruleVersion: cfgRule.version,
      targetEntity,
      targetEntityKind: entityKind,
      targetProperty: 'configuration_integrity',
      formulaKind: 'A_AND_B_OR_C',
      mandatoryResults,
      alternativeResults,
      combinedResult,
      executionStatus,
      highStrengthOverrideBlocked,
      highStrengthBlockedReason: highStrengthOverrideBlocked
        ? `Invariant enforced: "${cfg.name}" cannot become qualified due to strong Shadbala (${highShadbalaParticipants.join(', ')}).`
        : null,
      provisionalCapped,
      trustCeiling: uncertainty.trustCeiling,
      excludedByAc6Ids: check.excludedByAc6Ids,
      sourceEvidenceIds: [...cfg.originalEvidenceIds].sort((a, b) => a.localeCompare(b)),
      qualifyingEvidenceIds: check.qualifyingIds,
      unresolvedPrerequisites: combinedResult === 'indeterminate' ? ['configuration_qualification'] : [],
      limitations,
      envelope: buildI01Envelope({
        ruleId: cfgRule.ruleId,
        targetEntityId: cfg.configurationEntityId,
        evidenceIds: check.qualifyingIds,
        relationshipIds: [],
        authorityRecordIds: getCearIdsForEvidence(check.qualifyingIds),
        chartVersion,
        trustCeiling: uncertainty.trustCeiling,
        executionStatus,
        limitations,
      }),
      empiricalStatus: 'not_validated',
    });
  }

  // D. Evaluate explicit customQualificationProbes (for synthetic & deterministic unit checks)
  const sortedProbes = [...customQualificationProbes].sort((a, b) =>
    a.probeId.localeCompare(b.probeId)
  );
  for (const probe of sortedProbes) {
    const rule = assertRegisteredR01Rule(probe.ruleId);
    const mandatoryResults: I01PrerequisiteEvaluation[] = probe.mandatoryPrerequisites.map((p) => ({
      prerequisiteId: p.prerequisiteId,
      ruleId: rule.ruleId,
      label: p.label,
      role: 'mandatory',
      result: p.result,
      evidenceIds: [...(p.evidenceIds ?? [])],
      excludedByAc6Ids: [],
      provisionalEvidenceIds: [],
      missingInputs: [...(p.missingInputs ?? (p.result === 'indeterminate' ? [p.prerequisiteId] : []))],
      reason: p.reason ?? `Mandatory prerequisite ${p.prerequisiteId} = ${String(p.result)}`,
    }));
    const alternativeResults: I01PrerequisiteEvaluation[] = (probe.alternativePrerequisites ?? []).map((p) => ({
      prerequisiteId: p.prerequisiteId,
      ruleId: rule.ruleId,
      label: p.label,
      role: 'alternative',
      result: p.result,
      evidenceIds: [...(p.evidenceIds ?? [])],
      excludedByAc6Ids: [],
      provisionalEvidenceIds: [],
      missingInputs: [...(p.missingInputs ?? (p.result === 'indeterminate' ? [p.prerequisiteId] : []))],
      reason: p.reason ?? `Alternative prerequisite ${p.prerequisiteId} = ${String(p.result)}`,
    }));

    const combinedResult: ThreeValuedLogicValue =
      probe.formulaKind === 'A_AND_B_OR_C'
        ? evaluateKleeneMandatoryAndAlternative(
            mandatoryResults.map((m) => m.result),
            alternativeResults.map((a) => a.result)
          )
        : evaluateKleeneAndAll(mandatoryResults.map((m) => m.result));

    const declaredHighSubjects = probe.participantHighShadbalaSubjects ?? [];
    const k02HighSubjects =
      combinedResult !== true && declaredHighSubjects.length > 0
        ? getParticipantHighShadbalaSubjects(declaredHighSubjects, k02State)
        : [];
    const highShadbalaParticipants =
      combinedResult !== true && declaredHighSubjects.length > 0
        ? k02HighSubjects.length > 0
          ? k02HighSubjects
          : declaredHighSubjects
              .filter((s) => (PHI_READY_PLANETS as readonly string[]).includes(s))
              .sort((a, b) => a.localeCompare(b))
        : [];
    const highStrengthOverrideBlocked =
      combinedResult !== true && highShadbalaParticipants.length > 0;

    const allEvIds = Array.from(
      new Set([
        ...mandatoryResults.flatMap((m) => m.evidenceIds),
        ...alternativeResults.flatMap((a) => a.evidenceIds),
      ])
    ).sort((a, b) => a.localeCompare(b));
    const uncertainty = evaluateSelectiveUncertainty(allEvIds, k01Repo);
    const executionStatus = mapThreeValuedToExecutionStatus(
      combinedResult,
      false,
      uncertainty.trustCeiling === 'provisional',
      false
    );
    const limitations = [
      ...rule.knownLimitations,
      ...(highStrengthOverrideBlocked
        ? [
            `Probe invariant: non-qualifying configuration cannot be promoted by strong participant Shadbala (${highShadbalaParticipants.join(', ')}).`,
          ]
        : []),
    ];

    evaluations.push({
      qualificationId: `i01_${sha256Hex(`${probe.probeId}|${rule.ruleId}|${probe.targetEntity.id}`).slice(0, 20)}`,
      ruleId: rule.ruleId,
      ruleVersion: rule.version,
      targetEntity: probe.targetEntity,
      targetEntityKind: probe.targetEntityKind,
      targetProperty: probe.targetProperty,
      formulaKind: probe.formulaKind,
      mandatoryResults,
      alternativeResults,
      combinedResult,
      executionStatus,
      highStrengthOverrideBlocked,
      highStrengthBlockedReason: highStrengthOverrideBlocked
        ? `High Shadbala (${highShadbalaParticipants.join(', ')}) blocked from promoting failed/indeterminate configuration.`
        : null,
      provisionalCapped: uncertainty.trustCeiling === 'provisional',
      trustCeiling: uncertainty.trustCeiling,
      excludedByAc6Ids: [],
      sourceEvidenceIds: allEvIds,
      qualifyingEvidenceIds: allEvIds,
      unresolvedPrerequisites: Array.from(
        new Set([
          ...mandatoryResults.flatMap((m) => m.missingInputs),
          ...alternativeResults.flatMap((a) => a.missingInputs),
        ])
      ).sort((a, b) => a.localeCompare(b)),
      limitations,
      envelope: buildI01Envelope({
        ruleId: rule.ruleId,
        targetEntityId: probe.targetEntity.id,
        evidenceIds: allEvIds,
        relationshipIds: [],
        authorityRecordIds: [],
        chartVersion,
        trustCeiling: uncertainty.trustCeiling,
        executionStatus,
        limitations,
        extraKey: probe.probeId,
      }),
      empiricalStatus: 'not_validated',
    });
  }

  // Deterministic ordering by (targetEntity.id, ruleId, qualificationId)
  evaluations.sort(
    (a, b) =>
      a.targetEntity.id.localeCompare(b.targetEntity.id) ||
      a.ruleId.localeCompare(b.ruleId) ||
      a.qualificationId.localeCompare(b.qualificationId)
  );

  const byEntityId: Record<string, I01QualificationEvaluation[]> = {};
  const countsByResult = { true: 0, false: 0, indeterminate: 0 };
  let highStrengthOverrideAttemptsBlocked = 0;

  for (const ev of evaluations) {
    if (!byEntityId[ev.targetEntity.id]) byEntityId[ev.targetEntity.id] = [];
    byEntityId[ev.targetEntity.id].push(ev);
    if (ev.combinedResult === true) countsByResult.true += 1;
    else if (ev.combinedResult === false) countsByResult.false += 1;
    else countsByResult.indeterminate += 1;
    if (ev.highStrengthOverrideBlocked) highStrengthOverrideAttemptsBlocked += 1;
  }

  return {
    engineVersion: K05_CORE_ENGINE_VERSION,
    sourceInputFingerprint: k01Repo.sourceChart.inputFingerprint,
    strictNonProvisional,
    evaluations,
    byEntityId,
    countsByResult,
    highStrengthOverrideAttemptsBlocked,
    ac6ExcludedEvidenceIds: Array.from(ac6GlobalSet).sort((a, b) => a.localeCompare(b)),
    empiricalStatus: 'not_validated',
  };
}
