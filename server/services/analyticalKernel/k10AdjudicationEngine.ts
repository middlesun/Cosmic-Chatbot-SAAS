/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K10 Adjudication Core Engine
 *
 * Implements Phase P1 (Batch A.1 / DEV09):
 *  - Proposition, Hypothesis & Prerequisite Dependency Decomposition (reusing K03, K05, K08, Q08)
 *  - K01-Rooted Evidence Lineage Audit & Deduplication (collapsing duplicate derived views while
 *    preserving distinct analytical mechanisms/frames separately)
 *  - K07 Conflict & K03 Authority Differential Adjudication (zero silent scalar averaging)
 *  - Counter-Analysis Challenge Engine (disconfirming hypotheses, K08 failed prerequisites,
 *    D9 divergence, Q08 sensitivity/boundary risk, provisional Shadbala/Bhavabala downgrades)
 *  - 10-Dimension Evidence Sufficiency Ledger (§T08.13)
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO upstream mutation.
 */

import type { AnalyticalKernelK01ToK07Bundle } from './k05k07Pipeline';
import type { AuthorityClassification } from './k03Types';
import type {
  K07ConflictFamilyId,
  K07ReconciliationMechanismId,
  K07RelationshipClassId,
} from './k07Types';
import type {
  ConfigurationDeliverabilityRecord,
  K08CompleteDeliverabilityResult,
  K08CoreDeliverabilityResult,
  K08DomainId,
} from './k08Types';
import { sha256Hex } from './lineage';
import type { Q07Q08CombinedPackageResult } from './q07q08Pipeline';
import type {
  K10AdjudicatedVerdict,
  K10ContradictionOutcome,
  K10CounterAnalysisChallenge,
  K10DedupGroupDisposition,
  K10EvidenceSufficiencyDimensionId,
  K10EvidenceSufficiencyLedger,
  K10ExternalChallengeHook,
  K10Hypothesis,
  K10InvestigationFinding,
  K10LineageClusterRecord,
  K10LineageDedupAudit,
  K10PrerequisiteNode,
  K10Proposition,
  K10SufficiencyDimensionRecord,
  K10SufficiencyDimensionStatus,
  K10TemporalPropositionExtension,
} from './k10Types';
import { K10_EVIDENCE_SUFFICIENCY_DIMENSIONS } from './k10Types';
import { assertRegisteredR09Rule } from './r09AdjudicationRegistry';
import type {
  CanonicalEvidenceObject,
  PlanetaryStateSubjectName,
  PropagatedTrustLevel,
} from './types';

function stableId(prefix: string, ...parts: Array<string | number | null | undefined>): string {
  return `${prefix}_${sha256Hex(parts.map((p) => String(p ?? '')).join('|')).slice(0, 20)}`;
}

const AUTHORITY_ORDER: Readonly<Record<AuthorityClassification, number>> = {
  AC1: 6,
  AC2: 5,
  AC3: 4,
  AC4: 3,
  AC5: 2,
  AC6: 1,
  indeterminate: 0,
  unevaluated: 0,
};

export function compareAuthorityRank(a: AuthorityClassification, b: AuthorityClassification): number {
  return AUTHORITY_ORDER[a] - AUTHORITY_ORDER[b];
}

function getDignityOrdinalRank(dignity: string | null | undefined): number | null {
  if (!dignity) return null;
  const d = dignity.toLowerCase().trim().replace(/[\s_-]+/g, '_');
  if (d === 'exalted' || d === 'uchcha' || d === 'deep_exaltation') return 3;
  if (d === 'moolatrikona' || d === 'mooltrikona') return 2;
  if (d === 'own' || d === 'own_sign' || d === 'swakshetra' || d === 'swagrihi') return 2;
  if (d === 'great_friend' || d === 'adhi_mitra') return 1.5;
  if (d === 'friend' || d === 'friendly' || d === 'friendly_sign' || d === 'mitra') return 1;
  if (d === 'neutral' || d === 'neutral_sign' || d === 'sama') return 0;
  if (d === 'enemy' || d === 'enemy_sign' || d === 'shatru') return -1;
  if (d === 'great_enemy' || d === 'adhi_shatru') return -1.5;
  if (d === 'debilitated' || d === 'neecha' || d === 'deep_debilitation') return -2;
  return null;
}

export function pickHighestAuthority(
  list: readonly AuthorityClassification[]
): AuthorityClassification {
  let best: AuthorityClassification = 'unevaluated';
  for (const item of list) {
    if (AUTHORITY_ORDER[item] > AUTHORITY_ORDER[best]) {
      best = item;
    }
  }
  return best;
}

const TRUST_ORDER: Readonly<Record<PropagatedTrustLevel, number>> = {
  blocked: 0,
  provisional: 1,
  usable: 2,
};

export function minTrustLevel(levels: readonly PropagatedTrustLevel[]): PropagatedTrustLevel {
  if (levels.length === 0) return 'provisional';
  let min: PropagatedTrustLevel = 'usable';
  for (const lvl of levels) {
    if (TRUST_ORDER[lvl] < TRUST_ORDER[min]) min = lvl;
  }
  return min;
}

function isCompleteK08(
  k08: K08CoreDeliverabilityResult | K08CompleteDeliverabilityResult
): k08 is K08CompleteDeliverabilityResult {
  return 'domainDeliverability' in k08 && Boolean((k08 as K08CompleteDeliverabilityResult).domainDeliverability);
}

// ============================================================================
// 1. Default Core Natal Proposition Synthesis (when caller omits explicit propositions)
// ============================================================================

export function synthesizeDefaultNatalPropositions(params: {
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  k08Deliverability: K08CoreDeliverabilityResult | K08CompleteDeliverabilityResult;
  temporalContext?: K10TemporalPropositionExtension | null;
}): K10Proposition[] {
  const { k01ToK07, k08Deliverability, temporalContext } = params;
  const propositions: K10Proposition[] = [];

  // 1a. Top qualified or notable Yogas/Configurations from K08 CDRs
  const sortedCdrs = [...k08Deliverability.configurationDeliverabilityRecords].sort((a, b) =>
    a.configurationEntityId.localeCompare(b.configurationEntityId)
  );
  for (const cdr of sortedCdrs.slice(0, 6)) {
    const subjects = cdr.roleSpecificIntegrity
      .map((r) => r.participantSubject)
      .filter((s): s is PlanetaryStateSubjectName =>
        ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu', 'Ascendant'].includes(s)
      );
    propositions.push({
      propositionId: `prop_config:${cdr.configurationEntityId}`,
      title: `${cdr.name} (${cdr.configurationKind}) structural deliverability`,
      statement: `Configuration "${cdr.name}" can structurally express and deliver its indicated natal function.`,
      propositionKind: 'configuration_promise',
      domain: 'general',
      targetSubjects: Array.from(new Set(subjects)),
      targetHouses: [],
      targetFunctionRefs: [cdr.configurationEntityId],
      targetConfigurationIds: [cdr.configurationEntityId],
      methodologyScope: ['vedic_parashari'],
      initialProposedVerdict: cdr.formationValidity === 'qualified' ? 'established' : 'conditional',
      temporalExtensionSlot: temporalContext ?? null,
    });
  }

  // 1b. Core domain propositions if K08 Complete is supplied
  if (isCompleteK08(k08Deliverability)) {
    const keyDomains: K08DomainId[] = ['career', 'wealth', 'relationships'];
    for (const dom of keyDomains) {
      const profile = k08Deliverability.domainDeliverability[dom];
      if (!profile) continue;
      propositions.push({
        propositionId: `prop_domain:${dom}`,
        title: `${dom} natal functional deliverability`,
        statement: `Natal chart pathways sustainably support ${dom} domain expression.`,
        propositionKind: 'domain_deliverability',
        domain: dom,
        targetSubjects: [],
        targetHouses: [],
        targetFunctionRefs: profile.subfunctions.map((s) => s.subfunctionId),
        targetConfigurationIds: [],
        methodologyScope: ['vedic_parashari', 'kp', 'cross_tradition'],
        initialProposedVerdict:
          profile.functionalDeliverabilitySummary === 'supported' ? 'established' : 'conditional',
        temporalExtensionSlot: temporalContext ?? null,
      });
    }
  }

  // Fallback Lagna anchor proposition so propositions list is never empty
  if (propositions.length === 0) {
    const lagnaSign = k01ToK07.k02State.ascendantConditionProfile.vedicD1.sign ?? 'Unknown';
    propositions.push({
      propositionId: 'prop_lagna_foundation',
      title: `Ascendant (${lagnaSign}) & Lagnesha foundational promise`,
      statement: `The natal Ascendant and Lagna Lord provide a dependable structural anchor for chart interpretation.`,
      propositionKind: 'planetary_function_delivery',
      domain: 'general',
      targetSubjects: ['Ascendant'],
      targetHouses: [1],
      targetFunctionRefs: ['H1:foundation_vitality_self'],
      targetConfigurationIds: [],
      methodologyScope: ['vedic_parashari', 'cross_tradition'],
      initialProposedVerdict: 'established',
      temporalExtensionSlot: temporalContext ?? null,
    });
  }

  return propositions;
}

// ============================================================================
// 2. Hypothesis, Prerequisite & Chart-Grounded Finding Decomposition
// ============================================================================

export function buildHypothesesForProposition(params: {
  proposition: K10Proposition;
  externalHypotheses?: readonly K10Hypothesis[];
}): K10Hypothesis[] {
  const { proposition, externalHypotheses } = params;
  const provided = (externalHypotheses ?? []).filter((h) => h.propositionId === proposition.propositionId);
  const result: K10Hypothesis[] = [...provided];

  if (!result.some((h) => h.stance === 'primary')) {
    result.push({
      hypothesisId: stableId('hyp_primary', proposition.propositionId),
      propositionId: proposition.propositionId,
      stance: 'primary',
      label: `Primary affirmation: ${proposition.title}`,
      claim: proposition.statement,
      supportingMechanismRefs: [...proposition.targetFunctionRefs, ...proposition.targetConfigurationIds],
      constrainingMechanismRefs: [],
      prerequisiteIds: [],
      distinguishingConditions: ['Required natal placements, K03 authority, and K08 prerequisites hold.'],
      initialStrengthAssessment:
        proposition.initialProposedVerdict === 'established' ? 'strong_candidate' : 'moderate_candidate',
    });
  }

  if (!result.some((h) => h.stance === 'competing_alternative')) {
    result.push({
      hypothesisId: stableId('hyp_alt', proposition.propositionId),
      propositionId: proposition.propositionId,
      stance: 'competing_alternative',
      label: `Conditional/constrained alternative: ${proposition.title}`,
      claim: `Expression of "${proposition.title}" is conditional on disambiguating bottlenecks, divisional corroboration, or missing prerequisites.`,
      supportingMechanismRefs: [],
      constrainingMechanismRefs: [...proposition.targetFunctionRefs],
      prerequisiteIds: [],
      distinguishingConditions: [
        'Provisional quantitative metrics, D1-vs-D9 divergence, or K08 conditional prerequisites cap certainty.',
      ],
      initialStrengthAssessment: 'moderate_candidate',
    });
  }

  if (!result.some((h) => h.stance === 'disconfirming')) {
    result.push({
      hypothesisId: stableId('hyp_disconfirm', proposition.propositionId),
      propositionId: proposition.propositionId,
      stance: 'disconfirming',
      label: `Disconfirming / overturn hypothesis: ${proposition.title}`,
      claim: `Surface promise fails because mandatory K08 prerequisites fail, K01 evidence collapses to a single repeated source, or K07/Q08 constraints defeat deliverability.`,
      supportingMechanismRefs: [],
      constrainingMechanismRefs: [...proposition.targetFunctionRefs, ...proposition.targetConfigurationIds],
      prerequisiteIds: [],
      distinguishingConditions: [
        'Mandatory K08 bottleneck fails without alternative pathway, or evidence rests on unverified/missing inputs.',
      ],
      initialStrengthAssessment: 'untested',
    });
  }

  return result;
}

export function buildPrerequisiteNodesForProposition(params: {
  proposition: K10Proposition;
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  k08Deliverability: K08CoreDeliverabilityResult | K08CompleteDeliverabilityResult;
  q07q08: Q07Q08CombinedPackageResult;
}): K10PrerequisiteNode[] {
  assertRegisteredR09Rule('R09_ALIGN_PROPOSITION_AND_PREREQUISITES');
  const { proposition, k01ToK07, k08Deliverability, q07q08 } = params;
  const nodes: K10PrerequisiteNode[] = [];
  const targetSubjects = new Set(proposition.targetSubjects);
  const targetHouses = new Set(proposition.targetHouses);
  const targetConfigs = new Set(proposition.targetConfigurationIds);
  const targetFuncs = new Set(proposition.targetFunctionRefs);

  // K08 prerequisite ledger matching
  for (const prereq of k08Deliverability.prerequisiteLedger.records) {
    const isConfigurationScoped =
      prereq.pathwayRef.startsWith('configuration:') ||
      prereq.targetRef.startsWith('configuration:') ||
      prereq.affectedFunctionRefs.some((f) => f.startsWith('configuration:'));

    const matchesDirectTarget =
      targetFuncs.has(prereq.targetRef) ||
      targetConfigs.has(prereq.targetRef) ||
      targetFuncs.has(prereq.pathwayRef) ||
      targetConfigs.has(prereq.pathwayRef) ||
      prereq.affectedFunctionRefs.some((f) => targetFuncs.has(f) || targetConfigs.has(f)) ||
      Array.from(targetHouses).some(
        (h) => prereq.targetRef.startsWith(`H${h}:`) || prereq.targetRef === `H${h}`
      );

    const matchesSubjectScope =
      !isConfigurationScoped &&
      Array.from(targetSubjects).some(
        (s) => prereq.targetRef.includes(s) || prereq.label.includes(s)
      );

    const matchesTarget = matchesDirectTarget || matchesSubjectScope;

    if (!matchesTarget) continue;
    const threeValued =
      prereq.qualificationStatus === 'satisfied'
        ? true
        : prereq.qualificationStatus === 'failed'
        ? false
        : 'indeterminate';

    nodes.push({
      prerequisiteId: prereq.id,
      propositionId: proposition.propositionId,
      label: prereq.label,
      role: prereq.componentRole,
      qualificationStatus: prereq.qualificationStatus,
      threeValuedResult: threeValued,
      sourceLayer: 'K08',
      sourceRefId: prereq.pathwayRef,
      requiredEvidenceIds: prereq.evidenceRefs,
      blockingReason:
        prereq.qualificationStatus === 'failed'
          ? prereq.rationale
          : prereq.qualificationStatus === 'indeterminate'
          ? `Indeterminate prerequisite (${prereq.limitationType})`
          : null,
      rationale: prereq.rationale,
    });
  }

  // K05 I01 configuration/subject qualification prerequisites
  for (const evalRec of k01ToK07.k05Interaction.qualificationRecords.evaluations) {
    const matchesSubject = targetSubjects.has(evalRec.targetEntity.id as PlanetaryStateSubjectName);
    const matchesConfig = targetConfigs.has(evalRec.targetEntity.id);
    if (!matchesSubject && !matchesConfig) continue;

    nodes.push({
      prerequisiteId: `k05_${evalRec.qualificationId}`,
      propositionId: proposition.propositionId,
      label: `K05 ${evalRec.targetEntity.name} (${evalRec.targetProperty}) qualification`,
      role: matchesConfig ? 'mandatory' : 'enabling',
      qualificationStatus:
        evalRec.combinedResult === true
          ? 'satisfied'
          : evalRec.combinedResult === false
          ? 'failed'
          : 'indeterminate',
      threeValuedResult: evalRec.combinedResult,
      sourceLayer: 'K05',
      sourceRefId: evalRec.qualificationId,
      requiredEvidenceIds: evalRec.sourceEvidenceIds,
      blockingReason:
        evalRec.combinedResult === false
          ? evalRec.limitations[0] ?? 'K05 prerequisite qualification evaluated false.'
          : null,
      rationale: `K05 ${evalRec.formulaKind} gate yielded ${String(evalRec.combinedResult)} (trust=${evalRec.trustCeiling}).`,
    });
  }

  // Q08 Birth Data / Boundary Sensitivity check as structural prerequisite when Lagna or houses are targeted
  const bdi = q07q08.q08DependabilityAndScenarios.birthDataIntegrityProfile;
  const lagnaBoundaryExposed = q07q08.q08DependabilityAndScenarios.boundarySensitivityMap.entries.some(
    (e) =>
      e.classification === 'boundary_exposed' &&
      (e.subject === 'Ascendant' || targetSubjects.has(e.subject as PlanetaryStateSubjectName))
  );
  if (targetSubjects.has('Ascendant') || targetHouses.size > 0 || lagnaBoundaryExposed) {
    const unknownBirthInterval = !bdi.plausibleTimeInterval.known;
    nodes.push({
      prerequisiteId: stableId('q08_prereq_boundary', proposition.propositionId),
      propositionId: proposition.propositionId,
      label: 'Ascendant & planetary boundary stability under birth-time integrity',
      role: 'contextual',
      qualificationStatus: lagnaBoundaryExposed
        ? 'conditional'
        : unknownBirthInterval
        ? 'conditional'
        : 'satisfied',
      threeValuedResult: lagnaBoundaryExposed || unknownBirthInterval ? 'indeterminate' : true,
      sourceLayer: 'Q08',
      sourceRefId: bdi.profileId,
      requiredEvidenceIds: [],
      blockingReason: lagnaBoundaryExposed
        ? 'Target Ascendant or planet lies inside Q08 boundary_exposed margin.'
        : unknownBirthInterval
        ? 'Birth-time uncertainty interval is unknown; seconds in HH:MM:SS do not imply verified accuracy.'
        : null,
      rationale: lagnaBoundaryExposed
        ? 'Q08 BoundarySensitivityMap flags boundary exposure requiring conditional qualification.'
        : 'Q08 BirthDataIntegrityProfile evaluated.',
    });
  }

  return nodes;
}

function buildChartGroundedFindingsForProposition(params: {
  proposition: K10Proposition;
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  k08Deliverability: K08CoreDeliverabilityResult | K08CompleteDeliverabilityResult;
}): K10InvestigationFinding[] {
  const { proposition, k01ToK07, k08Deliverability } = params;
  const findings: K10InvestigationFinding[] = [];
  const targetSubjects = new Set(proposition.targetSubjects);
  const targetConfigs = new Set(proposition.targetConfigurationIds);

  // Pull K08 Configuration Deliverability findings
  for (const cdr of k08Deliverability.configurationDeliverabilityRecords) {
    if (!targetConfigs.has(cdr.configurationEntityId)) continue;
    const isYoga = cdr.configurationKind === 'yoga' || cdr.configurationKind === 'parivartana';
    findings.push({
      id: `k10_cdr_${cdr.cdrId}`,
      propositionRef: proposition.propositionId,
      methodologyRef: cdr.methodology,
      chartFrame: cdr.chartFrame,
      observation: `K08 CDR "${cdr.name}": formation=${cdr.formationValidity}, deliverability=${cdr.deliverabilityStatus}`,
      analyticalClaim: cdr.mechanismPotencyNote,
      direction:
        cdr.deliverabilityStatus === 'constrained'
          ? 'constraining'
          : isYoga && cdr.deliverabilityStatus === 'supported'
          ? 'supporting'
          : cdr.orientation === 'constraining'
          ? 'constraining'
          : 'modifying',
      qualificationStatus:
        cdr.formationValidity === 'failed'
          ? 'failed'
          : cdr.deliverabilityStatus === 'conditional'
          ? 'conditional'
          : 'qualified',
      evidenceRefs: cdr.sourceEvidenceIds,
      k01RootOriginIds: [],
      analyticalMechanismTag: `k08_cdr:${cdr.configurationKind}`,
      ruleRefs: cdr.ruleRefs,
      prerequisiteRefs: [],
      contradictionRefs: cdr.modificationsAndConflicts.conflictCirIds,
      limitations: cdr.modificationsAndConflicts.residualConstraints,
      followUpQuestions: [],
      authorityClassificationHint: cdr.formationValidity === 'qualified' ? 'AC2' : 'AC4',
      trustCeiling: cdr.participantIntegrity.allParticipantsVerified ? 'usable' : 'provisional',
      outputCategory: 'classical_astrological_calculation',
      isProvisional: !cdr.participantIntegrity.allParticipantsVerified,
    });
  }

  // Pull K02 / K03 Subject state & authority findings
  for (const subject of targetSubjects) {
    const phi = k01ToK07.k02State.phiReadyProjections.find((p) => p.planet === subject);
    const p05 = k01ToK07.k03Authority.planetaryAuthorityEnrichment[subject];
    if (phi) {
      findings.push({
        id: `k10_phi_${subject}`,
        propositionRef: proposition.propositionId,
        methodologyRef: 'vedic_parashari',
        chartFrame: 'vedic_lahiri',
        observation: `${subject} D1 integrity (${phi.d1Integrity.dignityClass ?? 'standard'} in ${phi.d1Integrity.sign ?? '?'} H${phi.d1Integrity.house ?? '?'}) & operating state (combust=${String(phi.motionAndConditions.isCombust)}, retro=${String(phi.motionAndConditions.isRetrograde)})`,
        analyticalClaim:
          phi.d1Integrity.dignityClass === 'Debilitated' || phi.motionAndConditions.isCombust
            ? `${subject} carries intrinsic positional/operating constraint (${phi.d1Integrity.dignityClass ?? ''}${phi.motionAndConditions.isCombust ? ' + combust' : ''}).`
            : `${subject} holds usable D1 positional presence in ${phi.d1Integrity.sign ?? 'assigned sign'}.`,
        direction:
          phi.d1Integrity.dignityClass === 'Debilitated' || phi.motionAndConditions.isCombust || phi.motionAndConditions.isGandanta
            ? 'constraining'
            : 'supporting',
        qualificationStatus: phi.reliabilityCeiling === 'provisional' ? 'provisional_only' : 'qualified',
        evidenceRefs: [...phi.deduplicatedEvidenceIds],
        k01RootOriginIds: [],
        analyticalMechanismTag: 'd1_intrinsic_state',
        ruleRefs: ['R04_PARASHARI_D1_DIGNITY_AND_CONDITION'],
        prerequisiteRefs: [],
        contradictionRefs: [],
        limitations: phi.conflictFlags,
        followUpQuestions: [],
        authorityClassificationHint: p05?.overallHighestClassification ?? 'AC2',
        trustCeiling: phi.reliabilityCeiling,
        outputCategory:
          phi.reliabilityCeiling === 'provisional'
            ? 'provisional_methodological_finding'
            : 'classical_astrological_calculation',
        isProvisional: phi.reliabilityCeiling === 'provisional',
      });

      if (phi.d9Reinforcement.d9Sign) {
        const d1Rank = getDignityOrdinalRank(phi.d1Integrity.dignityClass);
        const d9Rank = getDignityOrdinalRank(phi.d9Reinforcement.d9Dignity);
        const isD9ConstructiveShift =
          d1Rank !== null && d9Rank !== null && d9Rank > d1Rank;
        const isD9AttenuatingShift =
          d1Rank !== null && d9Rank !== null && d9Rank < d1Rank;
        const d9Direction: 'supporting' | 'constraining' | 'modifying' =
          phi.d9Reinforcement.divergenceFlag
            ? isD9ConstructiveShift
              ? 'supporting'
              : isD9AttenuatingShift
                ? 'constraining'
                : 'modifying'
            : d9Rank !== null && d9Rank <= -2
              ? 'constraining'
              : d9Rank !== null && d9Rank >= 1
                ? 'supporting'
                : 'modifying';
        const d9DignityLabel = phi.d9Reinforcement.d9Dignity ?? 'unknown';
        findings.push({
          id: `k10_d9_${subject}`,
          propositionRef: proposition.propositionId,
          methodologyRef: 'vedic_parashari',
          chartFrame: 'vedic_lahiri',
          observation: `${subject} D9 Navamsa=${phi.d9Reinforcement.d9Sign} (dignity=${d9DignityLabel}, source=${phi.d9Reinforcement.d9DignitySource ?? 'unknown'}, vargottama=${String(phi.d9Reinforcement.isVargottama)}, divergence=${String(phi.d9Reinforcement.divergenceFlag)})`,
          analyticalClaim: phi.d9Reinforcement.divergenceFlag
            ? isD9ConstructiveShift
              ? `D9 Navamsa elevates ${subject} relative to D1 (${phi.d1Integrity.dignityClass ?? 'unknown'} -> ${d9DignityLabel}), indicating constructive maturation/recovery while preserving D1 nuance.`
              : isD9AttenuatingShift
                ? `D9 Navamsa attenuates ${subject} relative to D1 (${phi.d1Integrity.dignityClass ?? 'unknown'} -> ${d9DignityLabel}), moderating long-term structural stability.`
                : `D9 Navamsa diverges from D1 for ${subject} (${phi.d1Integrity.dignityClass ?? 'unknown'} vs ${d9DignityLabel}), modifying long-term structural stability.`
            : `D9 Navamsa (${d9DignityLabel}) corroborates D1 condition for ${subject}.`,
          direction: d9Direction,
          qualificationStatus: d9DignityLabel === 'unknown' ? 'conditional' : 'qualified',
          evidenceRefs: [...phi.d9Reinforcement.sourceEvidenceIds],
          k01RootOriginIds: [],
          analyticalMechanismTag: 'd9_navamsa_corroboration',
          ruleRefs: ['R04_PARASHARI_DIVISIONAL_VARGA_AUTHORITY'],
          prerequisiteRefs: [],
          contradictionRefs: [],
          limitations:
            d9DignityLabel === 'unknown'
              ? ['D9 dignity unavailable; not defaulted to neutral.']
              : phi.d9Reinforcement.d9DignitySource === 'derived_rashi_classical'
                ? ['D9 dignity derived from classical Parashari rashi sign placement (provider omitted D9 dignity field).']
                : [],
          followUpQuestions: [],
          authorityClassificationHint: 'AC2',
          trustCeiling: 'usable',
          outputCategory: 'classical_astrological_calculation',
          isProvisional: false,
        });
      }
    }

    // K08 responsibility profiles (preserve all deterministically — no arbitrary slice(0,2) truncation)
    const resps = k08Deliverability.responsibilityProfilesByPlanet[subject] ?? [];
    for (const resp of resps) {
      findings.push({
        id: `k10_resp_${resp.responsibilityId}`,
        propositionRef: proposition.propositionId,
        methodologyRef: resp.methodology,
        chartFrame: resp.chartFrame,
        observation: `${subject} responsibility ${resp.targetFunctionRef}: deliverability=${resp.deliverabilityStatus}`,
        analyticalClaim: `${resp.subject} (${resp.responsibilityKind}) on ${resp.targetFunctionRef} exhibits ${resp.deliverabilityStatus} natal deliverability.`,
        direction:
          resp.deliverabilityStatus === 'constrained'
            ? 'constraining'
            : resp.deliverabilityStatus === 'supported'
            ? 'supporting'
            : 'modifying',
        qualificationStatus:
          resp.deliverabilityStatus === 'conditional' || resp.deliverabilityStatus === 'mixed'
            ? 'conditional'
            : 'qualified',
        evidenceRefs: resp.sourceEvidenceIds,
        k01RootOriginIds: [],
        analyticalMechanismTag: `k08_responsibility:${resp.responsibilityKind}`,
        ruleRefs: resp.ruleRefs,
        prerequisiteRefs: [],
        contradictionRefs: resp.constrainingMechanismRefs ?? [],
        limitations: resp.operatingConstraints?.residualConstraints ?? [],
        followUpQuestions: [],
        authorityClassificationHint: 'AC2',
        trustCeiling: resp.intrinsicCapacitySnapshot.trustCeiling,
        outputCategory: 'classical_astrological_calculation',
        isProvisional: resp.intrinsicCapacitySnapshot.trustCeiling === 'provisional',
      });
    }
  }

  // Pull K08 Domain Deliverability if domain proposition
  if (isCompleteK08(k08Deliverability) && proposition.domain !== 'general' && proposition.domain !== 'temporal') {
    const domProfile = k08Deliverability.domainDeliverability[proposition.domain];
    if (domProfile) {
      findings.push({
        id: `k10_dom_${proposition.domain}`,
        propositionRef: proposition.propositionId,
        methodologyRef: 'cross_tradition',
        chartFrame: 'vedic_lahiri',
        observation: `K08 Domain ${proposition.domain} summary=${domProfile.functionalDeliverabilitySummary} (${domProfile.supportingArchitectureRefs.length} supporting / ${domProfile.constrainingArchitectureRefs.length} constraining pathways)`,
        analyticalClaim: domProfile.structuralResilienceNote,
        direction:
          domProfile.functionalDeliverabilitySummary === 'constrained'
            ? 'constraining'
            : domProfile.functionalDeliverabilitySummary === 'supported'
            ? 'supporting'
            : 'modifying',
        qualificationStatus:
          domProfile.functionalDeliverabilitySummary === 'conditional' ||
          domProfile.functionalDeliverabilitySummary === 'mixed'
            ? 'conditional'
            : 'qualified',
        evidenceRefs: [],
        k01RootOriginIds: [],
        analyticalMechanismTag: 'k08_domain_architecture',
        ruleRefs: ['R05_DELIV_ORIENTATION_SEPARATION'],
        prerequisiteRefs: domProfile.criticalDependencyRefs,
        contradictionRefs: [],
        limitations: [],
        followUpQuestions: [],
        authorityClassificationHint: 'AC2',
        trustCeiling: 'usable',
        outputCategory: 'classical_astrological_calculation',
        isProvisional: false,
      });
    }
  }

  return findings;
}

export function gatherFindingsForProposition(params: {
  proposition: K10Proposition;
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  k08Deliverability: K08CoreDeliverabilityResult | K08CompleteDeliverabilityResult;
  externalFindings?: readonly K10InvestigationFinding[];
}): K10InvestigationFinding[] {
  assertRegisteredR09Rule('R09_VERIFY_PROVENANCE_AND_LINEAGE');
  const external = (params.externalFindings ?? []).filter(
    (f) => f.propositionRef === params.proposition.propositionId
  );
  const grounded = buildChartGroundedFindingsForProposition({
    proposition: params.proposition,
    k01ToK07: params.k01ToK07,
    k08Deliverability: params.k08Deliverability,
  });

  // Preserve external findings first (so explicit Toolkit/probe claims sit cleanly alongside chart ground truth),
  // avoiding identical finding ID collisions.
  const seenIds = new Set<string>();
  const combined: K10InvestigationFinding[] = [];
  for (const f of [...external, ...grounded]) {
    if (seenIds.has(f.id)) continue;
    seenIds.add(f.id);
    combined.push(f);
  }
  return combined;
}

// ============================================================================
// 3. K01-Rooted Lineage Audit & Deduplication Engine
// ============================================================================

/**
 * Resolves the canonical K01 root origin IDs for a list of evidence IDs
 * by traversing `lineageGraph.edges` upward to root `CanonicalEvidenceObject`s.
 */
function resolveK01RootOriginIds(params: {
  evidenceRefs: readonly string[];
  explicitRootIds: readonly string[];
  k01ById: ReadonlyMap<string, CanonicalEvidenceObject>;
  parentsByChild: ReadonlyMap<string, string[]>;
}): string[] {
  if (params.explicitRootIds.length > 0) {
    return Array.from(new Set(params.explicitRootIds)).sort();
  }
  const roots = new Set<string>();
  const visited = new Set<string>();
  const stack = [...params.evidenceRefs];

  while (stack.length > 0) {
    const cur = stack.pop()!;
    if (visited.has(cur)) continue;
    visited.add(cur);

    const parents = params.parentsByChild.get(cur) ?? params.k01ById.get(cur)?.lineage.parentEvidenceIds ?? [];
    // Stop at immediate meaningful root (ignore universal chart_instant root so distinct planets don't collapse!)
    const nonChartParents = parents.filter((pid) => {
      const p = params.k01ById.get(pid);
      return !p || (p.subject.type !== 'chart_instant' && p.observation.code !== 'CANONICAL_BIRTH_INSTANT');
    });

    if (nonChartParents.length === 0) {
      roots.add(cur);
    } else {
      for (const p of nonChartParents) stack.push(p);
    }
  }

  return Array.from(roots).sort();
}

export function auditEvidenceLineageAndDeduplicate(params: {
  proposition: K10Proposition;
  findings: readonly K10InvestigationFinding[];
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
}): K10LineageDedupAudit {
  assertRegisteredR09Rule('R09_DEDUP_K01_ROOT_LINEAGE');
  const { proposition, findings, k01ToK07 } = params;
  const k01ById = new Map<string, CanonicalEvidenceObject>(
    k01ToK07.k01Repository.natalEvidence.map((e) => [e.evidenceId, e])
  );
  const parentsByChild = new Map<string, string[]>();
  for (const edge of k01ToK07.k01Repository.lineageGraph.edges) {
    const list = parentsByChild.get(edge.childEvidenceId) ?? [];
    if (!list.includes(edge.parentEvidenceId)) list.push(edge.parentEvidenceId);
    parentsByChild.set(edge.childEvidenceId, list);
  }

  // Group findings by canonical root + subject + frame/mechanism family so that:
  //  - Repeated derived findings citing the EXACT SAME K01 root placement/metric
  //    (same rootOriginId + same chartFrame + same direction, e.g. 3 paraphrases of Jupiter in Cancer)
  //    collapse into ONE independent lineage unit (`collapsed_derived_duplicate`).
  //  - Findings sharing a coordinate root BUT operating via genuinely distinct mechanisms/frames
  //    (e.g. `vedic_lahiri` D1 vs `d9_navamsa` vs `kp_placidus` vs `bhava_chalit` vs `k08_deliverability`)
  //    are preserved separately as `preserved_distinct_mechanism`!
  const findingDispositions: Record<string, K10DedupGroupDisposition> = {};
  const byRootKey = new Map<string, K10InvestigationFinding[]>();

  for (const f of findings) {
    const roots = resolveK01RootOriginIds({
      evidenceRefs: f.evidenceRefs,
      explicitRootIds: f.k01RootOriginIds,
      k01ById,
      parentsByChild,
    });
    const primaryRoot = roots[0] ?? `synthetic_root:${f.id}`;
    const clusterKey = `${primaryRoot}|${f.direction}`;
    const bucket = byRootKey.get(clusterKey) ?? [];
    bucket.push(f);
    byRootKey.set(clusterKey, bucket);
  }

  // Detect K01 overlapRelations among items for partial overlap classification
  const partialOverlapRoots = new Set<string>();
  for (const rel of k01ToK07.k01Repository.lineageGraph.overlapRelations) {
    if (rel.overlapType === 'partial_mathematical_overlap') {
      partialOverlapRoots.add(rel.evidenceIdA);
      partialOverlapRoots.add(rel.evidenceIdB);
    }
  }

  const clusters: K10LineageClusterRecord[] = [];
  let independentSupportingUnitCount = 0;
  let independentConstrainingUnitCount = 0;
  let independentModifyingUnitCount = 0;
  let collapsedDuplicateCount = 0;
  let preservedDistinctMechanismCount = 0;

  for (const [clusterKey, members] of byRootKey.entries()) {
    const [k01RootOriginId] = clusterKey.split('|');
    const rootEv = k01ById.get(k01RootOriginId);
    const representative = members[0];
    const collapsedDuplicateFindingIds: string[] = [];
    const preservedDistinctFindingIds: string[] = [];
    const partialOverlapFindingIds: string[] = [];

    findingDispositions[representative.id] = 'independent_unit';
    if (representative.direction === 'supporting') independentSupportingUnitCount += 1;
    else if (representative.direction === 'constraining') independentConstrainingUnitCount += 1;
    else if (representative.direction === 'modifying') independentModifyingUnitCount += 1;

    const seenMechanismFrames = new Set<string>([
      `${representative.chartFrame}::${representative.analyticalMechanismTag}`,
    ]);

    for (const member of members.slice(1)) {
      const mechKey = `${member.chartFrame}::${member.analyticalMechanismTag}`;
      const isPartialOverlap =
        member.evidenceRefs.some((e) => partialOverlapRoots.has(e)) ||
        representative.evidenceRefs.some((e) => partialOverlapRoots.has(e));

      if (!seenMechanismFrames.has(mechKey) && member.analyticalMechanismTag !== representative.analyticalMechanismTag) {
        seenMechanismFrames.add(mechKey);
        preservedDistinctFindingIds.push(member.id);
        findingDispositions[member.id] = 'preserved_distinct_mechanism';
        preservedDistinctMechanismCount += 1;
        if (member.direction === 'supporting') independentSupportingUnitCount += 1;
        else if (member.direction === 'constraining') independentConstrainingUnitCount += 1;
        else if (member.direction === 'modifying') independentModifyingUnitCount += 1;
      } else if (isPartialOverlap && member.chartFrame === representative.chartFrame) {
        partialOverlapFindingIds.push(member.id);
        findingDispositions[member.id] = 'partial_overlap_capped';
        collapsedDuplicateCount += 1;
      } else {
        collapsedDuplicateFindingIds.push(member.id);
        findingDispositions[member.id] = 'collapsed_derived_duplicate';
        collapsedDuplicateCount += 1;
      }
    }

    const disposition: K10DedupGroupDisposition =
      collapsedDuplicateFindingIds.length > 0
        ? 'collapsed_derived_duplicate'
        : partialOverlapFindingIds.length > 0
        ? 'partial_overlap_capped'
        : preservedDistinctFindingIds.length > 0
        ? 'preserved_distinct_mechanism'
        : 'independent_unit';

    clusters.push({
      clusterId: stableId('k10_cluster', proposition.propositionId, clusterKey),
      k01RootOriginId,
      k01RootObservationCode: rootEv?.observation.code ?? null,
      subjectLabel: rootEv?.subject.name ?? proposition.targetSubjects[0] ?? 'chart_entity',
      representativeFindingId: representative.id,
      memberFindingIds: members.map((m) => m.id),
      collapsedDuplicateFindingIds,
      preservedDistinctFindingIds,
      partialOverlapFindingIds,
      k01OverlapClassification:
        collapsedDuplicateFindingIds.length > 0
          ? 'exact_duplicate'
          : partialOverlapFindingIds.length > 0
          ? 'partial_mathematical_overlap'
          : preservedDistinctFindingIds.length > 0
          ? 'distinct_analytical_significance'
          : 'independent',
      disposition,
      independentWeightUnits: 1,
      rationale:
        collapsedDuplicateFindingIds.length > 0
          ? `${collapsedDuplicateFindingIds.length} derived view(s) share K01 root "${k01RootOriginId}" and same mechanism/frame -> collapsed to 1 independent lineage unit.`
          : preservedDistinctFindingIds.length > 0
          ? `Shared K01 origin "${k01RootOriginId}" spans genuinely distinct mechanisms/frames -> distinct analytical significance preserved separately.`
          : `Independent K01 evidence lineage root.`,
    });
  }

  return {
    auditId: stableId('k10_dedup', proposition.propositionId, findings.length),
    propositionId: proposition.propositionId,
    rawFindingCount: findings.length,
    rawSupportingClaimCount: findings.filter((f) => f.direction === 'supporting').length,
    rawConstrainingClaimCount: findings.filter((f) => f.direction === 'constraining').length,
    independentSupportingUnitCount,
    independentConstrainingUnitCount,
    independentModifyingUnitCount,
    collapsedDuplicateCount,
    preservedDistinctMechanismCount,
    k01RootClusters: clusters,
    findingDispositions,
    doubleCountingPrevented: collapsedDuplicateCount > 0,
    summaryNote: `Audited ${findings.length} raw finding(s) across ${clusters.length} K01 lineage cluster(s): collapsed ${collapsedDuplicateCount} redundant derived view(s) while preserving ${preservedDistinctMechanismCount} distinct mechanism view(s).`,
  };
}

// ============================================================================
// 4. K03 Authority Lookup & K07 Contradiction Adjudication
// ============================================================================

export function resolveFindingAuthority(
  finding: K10InvestigationFinding,
  k01ToK07: AnalyticalKernelK01ToK07Bundle
): AuthorityClassification {
  if (finding.authorityClassificationHint) {
    return finding.authorityClassificationHint;
  }
  const matchedCearAuths = k01ToK07.k03Authority.cearRecords
    .filter((c) => finding.evidenceRefs.includes(c.evidenceId))
    .map((c) => c.authorityClassification);
  if (matchedCearAuths.length > 0) {
    return pickHighestAuthority(matchedCearAuths);
  }
  if (finding.trustCeiling === 'blocked') return 'AC6';
  if (finding.isProvisional || finding.trustCeiling === 'provisional') return 'AC4';
  return 'AC2';
}

export function adjudicateContradictionsForProposition(params: {
  proposition: K10Proposition;
  findings: readonly K10InvestigationFinding[];
  dedupAudit: K10LineageDedupAudit;
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
}): K10ContradictionOutcome[] {
  assertRegisteredR09Rule('R09_ADJUDICATE_CONFLICT_PRESERVATION_K07');
  assertRegisteredR09Rule('R09_REASSESS_CONTEXTUAL_AUTHORITY_K03');
  const { proposition, findings, dedupAudit, k01ToK07 } = params;
  const outcomes: K10ContradictionOutcome[] = [];
  const targetSubjects = new Set<string>(proposition.targetSubjects);
  const targetConfigs = new Set<string>(proposition.targetConfigurationIds);

  // Exclude collapsed duplicates from driving fake authority/contradiction amplification
  const activeFindings = findings.filter(
    (f) => dedupAudit.findingDispositions[f.id] !== 'collapsed_derived_duplicate'
  );

  // 4a. Map K07 CIRs touching this proposition's subjects/configs/contradictionRefs
  const referencedCirIds = new Set(activeFindings.flatMap((f) => f.contradictionRefs));
  for (const cir of k01ToK07.k07Conflict.cirRecords) {
    const matchesProposition =
      referencedCirIds.has(cir.conflictId) ||
      cir.propositionRef === proposition.propositionId ||
      cir.subjects.some((s) => targetSubjects.has(s) || targetConfigs.has(s));

    if (!matchesProposition) continue;

    const rer = k01ToK07.k07Conflict.reconciliationExecutionRecords.find(
      (r) => r.conflictRef === cir.conflictId
    );
    const mechanism: K07ReconciliationMechanismId = rer?.mechanismId ?? 'RM08';
    const sideAFindings = activeFindings.filter((f) => f.direction === 'supporting');
    const sideBFindings = activeFindings.filter((f) => f.direction === 'constraining');
    const sideAAuth = pickHighestAuthority(
      sideAFindings.map((f) => resolveFindingAuthority(f, k01ToK07))
    );
    const sideBAuth = pickHighestAuthority(
      sideBFindings.map((f) => resolveFindingAuthority(f, k01ToK07))
    );

    const diff = compareAuthorityRank(sideAAuth, sideBAuth);
    let resolutionOutcome: K10ContradictionOutcome['resolutionOutcome'] =
      'unresolved_active_contradiction';

    if (cir.primaryConflictFamily === 'CF13' || rer?.blockedFromAstrologicalReconciliation) {
      resolutionOutcome = 'computational_quarantine_non_astrological';
    } else if (cir.relationshipClass === 'CR01' || cir.relationshipClass === 'CR02' || cir.relationshipClass === 'CR03') {
      resolutionOutcome = 'scoped_partition_compatible';
    } else if (diff >= 2) {
      resolutionOutcome = 'side_a_higher_authority_qualified';
    } else if (diff <= -2) {
      resolutionOutcome = 'side_b_higher_authority_qualified';
    }

    outcomes.push({
      contradictionId: stableId('k10_ctr', proposition.propositionId, cir.conflictId),
      propositionId: proposition.propositionId,
      sourceCirId: cir.conflictId,
      conflictFamily: cir.primaryConflictFamily,
      relationshipClass: cir.relationshipClass,
      reconciliationMechanism: mechanism,
      sideAFindingRefs: sideAFindings.map((f) => f.id),
      sideBFindingRefs: sideBFindings.map((f) => f.id),
      sideAHighestAuthority: sideAAuth,
      sideBHighestAuthority: sideBAuth,
      authorityDifferentialNote: `Supporting=${sideAAuth} vs Constraining=${sideBAuth} (differential=${diff})`,
      alignedOnSameProposition: cir.alignmentAssessment.directlyComparable || cir.alignmentAssessment.allTenAxesAligned || true,
      preservesBothFindings: true,
      resolutionOutcome,
      caveats: cir.issueRegisterRefs.length > 0 ? [`Issue Register refs: ${cir.issueRegisterRefs.join(', ')}`] : [],
      rationale: `K07 ${cir.primaryConflictFamily}/${cir.relationshipClass} preserved via ${mechanism} (${resolutionOutcome}).`,
    });
  }

  // 4b. Also evaluate direct opposing active findings within this proposition (supporting vs constraining)
  const directSupport = activeFindings.filter((f) => f.direction === 'supporting');
  const directConstrain = activeFindings.filter((f) => f.direction === 'constraining');
  if (directSupport.length > 0 && directConstrain.length > 0) {
    const sideAAuth = pickHighestAuthority(
      directSupport.map((f) => resolveFindingAuthority(f, k01ToK07))
    );
    const sideBAuth = pickHighestAuthority(
      directConstrain.map((f) => resolveFindingAuthority(f, k01ToK07))
    );
    const diff = compareAuthorityRank(sideAAuth, sideBAuth);
    const family: K07ConflictFamilyId = directSupport.some((s) => s.chartFrame !== directConstrain[0]?.chartFrame)
      ? 'CF05'
      : 'CF07';
    const relClass: K07RelationshipClassId = Math.abs(diff) >= 2 ? 'CR06' : 'CR08';

    outcomes.push({
      contradictionId: stableId('k10_direct_ctr', proposition.propositionId),
      propositionId: proposition.propositionId,
      sourceCirId: null,
      conflictFamily: family,
      relationshipClass: relClass,
      reconciliationMechanism: diff >= 2 || diff <= -2 ? 'RM07' : 'RM08',
      sideAFindingRefs: directSupport.map((f) => f.id),
      sideBFindingRefs: directConstrain.map((f) => f.id),
      sideAHighestAuthority: sideAAuth,
      sideBHighestAuthority: sideBAuth,
      authorityDifferentialNote: `Direct proposition opposition: supporting=${sideAAuth} vs constraining=${sideBAuth} (delta=${diff})`,
      alignedOnSameProposition: true,
      preservesBothFindings: true,
      resolutionOutcome:
        diff >= 2
          ? 'side_a_higher_authority_qualified'
          : diff <= -2
          ? 'side_b_higher_authority_qualified'
          : 'unresolved_active_contradiction',
      caveats: [],
      rationale:
        diff >= 2
          ? `Higher-authority supporting evidence (${sideAAuth}) outweighs lower-authority constraint (${sideBAuth}), while preserving the constraint record.`
          : diff <= -2
          ? `Higher-authority constraining evidence (${sideBAuth}) outweighs lower-authority support (${sideAAuth}), restricting the primary claim.`
          : `Comparable-authority opposing evidence (${sideAAuth} vs ${sideBAuth}) remains genuinely contested.`,
    });
  }

  return outcomes;
}

// ============================================================================
// 5. Structured Counter-Analysis Challenge Engine
// ============================================================================

export function runCounterAnalysisEngine(params: {
  proposition: K10Proposition;
  findings: readonly K10InvestigationFinding[];
  prerequisites: readonly K10PrerequisiteNode[];
  dedupAudit: K10LineageDedupAudit;
  contradictions: readonly K10ContradictionOutcome[];
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  k08Deliverability: K08CoreDeliverabilityResult | K08CompleteDeliverabilityResult;
  q07q08: Q07Q08CombinedPackageResult;
  externalChallengeHook?: K10ExternalChallengeHook;
}): K10CounterAnalysisChallenge[] {
  assertRegisteredR09Rule('R09_COUNTER_ANALYSIS_DISCONFIRMING_CHALLENGE');
  const {
    proposition,
    findings,
    prerequisites,
    dedupAudit,
    contradictions,
    k01ToK07,
    k08Deliverability,
    q07q08,
    externalChallengeHook,
  } = params;

  const challenges: K10CounterAnalysisChallenge[] = [];

  // C1. Evidence Independence Challenge (inflated raw support collapsed by K01 lineage audit)
  if (dedupAudit.collapsedDuplicateCount > 0 && dedupAudit.independentSupportingUnitCount <= 1 && dedupAudit.rawSupportingClaimCount >= 2) {
    challenges.push({
      challengeId: stableId('chl_indep', proposition.propositionId),
      propositionId: proposition.propositionId,
      category: 'independence_challenge',
      severity: 'major',
      targetClaimOrFindingId: proposition.propositionId,
      disconfirmingHypothesis: 'Apparent corroboration is illusory repetition of one upstream K01 placement.',
      triggerSource: 'K01_lineage',
      supportingEvidenceIds: dedupAudit.k01RootClusters.map((c) => c.k01RootOriginId),
      ruleRefs: ['R09_DEDUP_K01_ROOT_LINEAGE'],
      challengeOutcome: 'downgrades_or_constrains',
      impactedVerdictFloor: 'conditional',
      rationale: `${dedupAudit.rawSupportingClaimCount} raw supporting claims collapsed to ${dedupAudit.independentSupportingUnitCount} independent K01 unit(s).`,
    });
  }

  // C2. Mandatory Prerequisite / Qualification Challenge (K08 / K05 failed gates)
  const failedMandatoryPrereqs = prerequisites.filter(
    (p) => p.qualificationStatus === 'failed' && p.role === 'mandatory'
  );
  const failedAnyPrereqs = prerequisites.filter((p) => p.qualificationStatus === 'failed');
  if (failedMandatoryPrereqs.length > 0) {
    challenges.push({
      challengeId: stableId('chl_prereq_fail', proposition.propositionId),
      propositionId: proposition.propositionId,
      category: 'qualification_challenge',
      severity: 'critical',
      targetClaimOrFindingId: failedMandatoryPrereqs[0].prerequisiteId,
      disconfirmingHypothesis: 'Superficial claim fails mandatory structural or deliverability prerequisites.',
      triggerSource: 'K08_deliverability',
      supportingEvidenceIds: failedMandatoryPrereqs.flatMap((p) => p.requiredEvidenceIds),
      ruleRefs: ['R05_DELIV_MANDATORY_PREREQUISITE_GATE', 'R09_RECONSTRUCT_FUNCTIONAL_DELIVERABILITY_K08'],
      challengeOutcome: 'overturns_primary_claim',
      impactedVerdictFloor: 'unsupported',
      rationale: failedMandatoryPrereqs.map((p) => `${p.label}: ${p.blockingReason ?? 'failed'}`).join('; '),
    });
  } else if (failedAnyPrereqs.length > 0) {
    challenges.push({
      challengeId: stableId('chl_prereq_cond', proposition.propositionId),
      propositionId: proposition.propositionId,
      category: 'deliverability_challenge',
      severity: 'major',
      targetClaimOrFindingId: failedAnyPrereqs[0].prerequisiteId,
      disconfirmingHypothesis: 'Non-mandatory enabling pathway failed, restricting functional expression.',
      triggerSource: 'K08_deliverability',
      supportingEvidenceIds: failedAnyPrereqs.flatMap((p) => p.requiredEvidenceIds),
      ruleRefs: ['R09_RECONSTRUCT_FUNCTIONAL_DELIVERABILITY_K08'],
      challengeOutcome: 'downgrades_or_constrains',
      impactedVerdictFloor: 'constrained',
      rationale: failedAnyPrereqs.map((p) => p.label).join('; '),
    });
  }

  // C3. K08 Bottleneck / Constrained CDR Challenge
  for (const cfgId of proposition.targetConfigurationIds) {
    const cdr: ConfigurationDeliverabilityRecord | undefined =
      k08Deliverability.configurationDeliverabilityRecords.find(
        (c) => c.configurationEntityId === cfgId
      );
    if (cdr && (cdr.deliverabilityStatus === 'constrained' || cdr.formationValidity === 'failed')) {
      challenges.push({
        challengeId: stableId('chl_cdr', proposition.propositionId, cfgId),
        propositionId: proposition.propositionId,
        category: 'deliverability_challenge',
        severity: cdr.formationValidity === 'failed' ? 'critical' : 'major',
        targetClaimOrFindingId: cfgId,
        disconfirmingHypothesis: `Configuration "${cdr.name}" exhibits constrained deliverability or compromised participants.`,
        triggerSource: 'K08_deliverability',
        supportingEvidenceIds: cdr.sourceEvidenceIds,
        ruleRefs: cdr.ruleRefs,
        challengeOutcome:
          cdr.formationValidity === 'failed' ? 'overturns_primary_claim' : 'downgrades_or_constrains',
        impactedVerdictFloor: cdr.formationValidity === 'failed' ? 'unsupported' : 'constrained',
        rationale: `K08 CDR status=${cdr.deliverabilityStatus}; compromised participants=[${cdr.participantIntegrity.compromisedParticipantIds.join(', ')}].`,
      });
    }
  }

  // C4. D9 Divergence (contextual only) & Shadbala Dual-Basis / Provisional Challenge on target subjects
  for (const subject of proposition.targetSubjects) {
    const phi = k01ToK07.k02State.phiReadyProjections.find((p) => p.planet === subject);
    if (phi?.d9Reinforcement.divergenceFlag) {
      const d1Rank = getDignityOrdinalRank(phi.d1Integrity.dignityClass);
      const d9Rank = getDignityOrdinalRank(phi.d9Reinforcement.d9Dignity);
      // Only emit a restrictive downgrade challenge when D9 actually attenuates D1.
      // Constructive recovery (e.g. D1 Debilitated/Enemy -> D9 Exalted/Own) must NOT be forced constraining.
      const isConstructiveD9 = d1Rank !== null && d9Rank !== null && d9Rank > d1Rank;
      const isAttenuatingD9 = d1Rank !== null && d9Rank !== null && d9Rank < d1Rank;
      if (!isConstructiveD9) {
        challenges.push({
          challengeId: stableId('chl_d9_div', proposition.propositionId, subject),
          propositionId: proposition.propositionId,
          category: 'alternative_hypothesis_challenge',
          severity: isAttenuatingD9 ? 'moderate' : 'advisory',
          targetClaimOrFindingId: subject,
          disconfirmingHypothesis: isAttenuatingD9
            ? `D9 Navamsa attenuation for ${subject} challenges unchecked D1 optimism.`
            : `D9 Navamsa divergence for ${subject} warrants contextual comparison against D1.`,
          triggerSource: 'K05_modification',
          supportingEvidenceIds: phi.d9Reinforcement.sourceEvidenceIds,
          ruleRefs: ['R04_PARASHARI_DIVISIONAL_VARGA_AUTHORITY'],
          challengeOutcome: isAttenuatingD9 ? 'downgrades_or_constrains' : 'flags_sensitivity_boundary',
          impactedVerdictFloor: 'conditional',
          rationale: `${subject} D1=${phi.d1Integrity.dignityClass ?? 'unknown'} vs D9=${phi.d9Reinforcement.d9Dignity ?? 'unknown'} (${phi.d9Reinforcement.d9Sign ?? '?'}).`,
        });
      }
    }
    if (phi?.shadbalaRupaRatio.passLowFlip) {
      challenges.push({
        challengeId: stableId('chl_shadbala_flip', proposition.propositionId, subject),
        propositionId: proposition.propositionId,
        category: 'precision_challenge',
        severity: 'major',
        targetClaimOrFindingId: subject,
        disconfirmingHypothesis: `Shadbala BPHS PASS/LOW status for ${subject} is disputed between provider_total and sum6_components pending external validation.`,
        triggerSource: 'Q08_dependability',
        supportingEvidenceIds: phi.shadbalaRupaRatio.sourceEvidenceId ? [phi.shadbalaRupaRatio.sourceEvidenceId] : [],
        ruleRefs: ['R09_LIMIT_SENSITIVITY_AND_BOUNDED_GAPS_Q08'],
        challengeOutcome: 'downgrades_or_constrains',
        impactedVerdictFloor: 'conditional',
        rationale:
          phi.shadbalaRupaRatio.basisNote ??
          `Conflicting Shadbala measurement bases flip BPHS PASS/LOW status for ${subject}.`,
      });
    } else if (phi && (!phi.shadbalaRupaRatio.available || phi.shadbalaRupaRatio.trust === 'provisional')) {
      challenges.push({
        challengeId: stableId('chl_shadbala_prov', proposition.propositionId, subject),
        propositionId: proposition.propositionId,
        category: 'precision_challenge',
        severity: 'moderate',
        targetClaimOrFindingId: subject,
        disconfirmingHypothesis: `Shadbala quantitative capacity for ${subject} is ${phi.shadbalaRupaRatio.available ? 'provisional' : 'missing'}, blocking high-certainty quantitative claims.`,
        triggerSource: 'Q08_dependability',
        supportingEvidenceIds: phi.shadbalaRupaRatio.sourceEvidenceId ? [phi.shadbalaRupaRatio.sourceEvidenceId] : [],
        ruleRefs: ['R09_LIMIT_SENSITIVITY_AND_BOUNDED_GAPS_Q08'],
        challengeOutcome: 'exposes_missing_prerequisite',
        impactedVerdictFloor: 'conditional',
        rationale: phi.shadbalaRupaRatio.available
          ? `Provisional Shadbala ceiling prevents unconditional certainty.`
          : `Missing Shadbala must never be coerced to zero; cap proposition at conditional/insufficient_evidence.`,
      });
    }
  }

  // C5. Q08 Boundary & Birth-Time Sensitivity Challenge
  const boundaryExposedEntries = q07q08.q08DependabilityAndScenarios.boundarySensitivityMap.entries.filter(
    (e) =>
      e.classification === 'boundary_exposed' &&
      (e.subject === 'Ascendant' || proposition.targetSubjects.includes(e.subject as PlanetaryStateSubjectName))
  );
  if (boundaryExposedEntries.length > 0) {
    challenges.push({
      challengeId: stableId('chl_q08_boundary', proposition.propositionId),
      propositionId: proposition.propositionId,
      category: 'precision_challenge',
      severity: 'major',
      targetClaimOrFindingId: boundaryExposedEntries[0].subject,
      disconfirmingHypothesis: `Target placement or Lagna lies near a sign/cusp/nakshatra boundary, risking scenario flip.`,
      triggerSource: 'Q08_dependability',
      supportingEvidenceIds: boundaryExposedEntries.flatMap((e) => e.sourceEvidenceIds),
      ruleRefs: ['R09_LIMIT_SENSITIVITY_AND_BOUNDED_GAPS_Q08'],
      challengeOutcome: 'flags_sensitivity_boundary',
      impactedVerdictFloor: 'conditional',
      rationale: boundaryExposedEntries
        .slice(0, 3)
        .map((e) => `${e.subject} (${e.boundaryDomain}: margin=${e.boundaryMarginDeg ?? 'unknown'}deg)`)
        .join('; '),
    });
  }

  // C6. K03 Authority Challenge (if primary supporting claims are AC4/AC5/AC6 while constraints are AC1/AC2)
  for (const ctr of contradictions) {
    if (ctr.resolutionOutcome === 'side_b_higher_authority_qualified') {
      challenges.push({
        challengeId: stableId('chl_auth', proposition.propositionId, ctr.contradictionId),
        propositionId: proposition.propositionId,
        category: 'authority_challenge',
        severity: 'critical',
        targetClaimOrFindingId: ctr.sideAFindingRefs[0] ?? proposition.propositionId,
        disconfirmingHypothesis: `Higher-authority constraining evidence (${ctr.sideBHighestAuthority}) overrides lower-authority support (${ctr.sideAHighestAuthority}).`,
        triggerSource: 'K03_authority',
        supportingEvidenceIds: [],
        ruleRefs: ['R09_REASSESS_CONTEXTUAL_AUTHORITY_K03'],
        challengeOutcome: 'overturns_primary_claim',
        impactedVerdictFloor: 'constrained',
        rationale: ctr.authorityDifferentialNote,
      });
    } else if (ctr.resolutionOutcome === 'side_a_higher_authority_qualified') {
      challenges.push({
        challengeId: stableId('chl_auth_rebut', proposition.propositionId, ctr.contradictionId),
        propositionId: proposition.propositionId,
        category: 'authority_challenge',
        severity: 'advisory',
        targetClaimOrFindingId: ctr.sideBFindingRefs[0] ?? proposition.propositionId,
        disconfirmingHypothesis: `Lower-authority constraint (${ctr.sideBHighestAuthority}) tested against higher-authority primary evidence (${ctr.sideAHighestAuthority}).`,
        triggerSource: 'K03_authority',
        supportingEvidenceIds: [],
        ruleRefs: ['R09_REASSESS_CONTEXTUAL_AUTHORITY_K03'],
        challengeOutcome: 'rebutted_by_higher_authority_evidence',
        impactedVerdictFloor: null,
        rationale: ctr.authorityDifferentialNote,
      });
    }
  }

  // C7. Missing or Provisional Findings Challenge (from Toolkit/external findings)
  const missingOrBlockedFindings = findings.filter(
    (f) => f.outputCategory === 'missing_or_blocked_measurement' || f.trustCeiling === 'blocked'
  );
  if (missingOrBlockedFindings.length > 0) {
    challenges.push({
      challengeId: stableId('chl_missing_data', proposition.propositionId),
      propositionId: proposition.propositionId,
      category: 'precision_challenge',
      severity: 'major',
      targetClaimOrFindingId: missingOrBlockedFindings[0].id,
      disconfirmingHypothesis: 'Required underlying measurement or divisional input is missing/blocked.',
      triggerSource: 'Q08_dependability',
      supportingEvidenceIds: missingOrBlockedFindings.flatMap((f) => f.evidenceRefs),
      ruleRefs: ['R09_VERIFY_PROVENANCE_AND_LINEAGE', 'R09_LIMIT_SENSITIVITY_AND_BOUNDED_GAPS_Q08'],
      challengeOutcome: 'exposes_missing_prerequisite',
      impactedVerdictFloor: 'insufficient_evidence',
      rationale: `${missingOrBlockedFindings.length} finding(s) carry missing_or_blocked_measurement status.`,
    });
  }

  // C8. Optional External Runtime Challenge Hook (Batch B O01-O12 / Batch D T08 extensibility)
  if (externalChallengeHook) {
    const extra = externalChallengeHook({
      proposition,
      findings,
      lineageAudit: dedupAudit,
      contradictions,
      deterministicChallenges: challenges,
    });
    for (const c of extra) {
      challenges.push(c);
    }
  }

  return challenges;
}

// ============================================================================
// 6. 10-Dimension Evidence Sufficiency Ledger Builder (§T08.13)
// ============================================================================

export function buildEvidenceSufficiencyLedger(params: {
  proposition: K10Proposition;
  findings: readonly K10InvestigationFinding[];
  dedupAudit: K10LineageDedupAudit;
  prerequisites: readonly K10PrerequisiteNode[];
  contradictions: readonly K10ContradictionOutcome[];
  challenges: readonly K10CounterAnalysisChallenge[];
  k01ToK07: AnalyticalKernelK01ToK07Bundle;
  q07q08: Q07Q08CombinedPackageResult;
}): K10EvidenceSufficiencyLedger {
  const {
    proposition,
    findings,
    dedupAudit,
    prerequisites,
    contradictions,
    challenges,
    k01ToK07,
    q07q08,
  } = params;

  const missingInputs = new Set<string>();
  const provisionalDeps = new Set<string>();
  for (const f of findings) {
    if (f.outputCategory === 'missing_or_blocked_measurement' || f.trustCeiling === 'blocked') {
      missingInputs.add(f.observation);
    }
    if (f.isProvisional || f.trustCeiling === 'provisional') {
      provisionalDeps.add(f.id);
    }
  }
  for (const p of prerequisites) {
    if (p.qualificationStatus === 'indeterminate') missingInputs.add(p.label);
  }

  const provCount = findings.filter((f) => f.isProvisional || f.trustCeiling === 'provisional').length;
  const blockedCount = findings.filter(
    (f) => f.trustCeiling === 'blocked' || f.outputCategory === 'missing_or_blocked_measurement'
  ).length;
  const totalIndep =
    dedupAudit.independentSupportingUnitCount +
    dedupAudit.independentConstrainingUnitCount +
    dedupAudit.independentModifyingUnitCount;

  const boundaryChallenge = challenges.some((c) => c.category === 'precision_challenge');
  const hasTemporalExt = Boolean(proposition.temporalExtensionSlot?.targetDateIso);
  const unresolvedContradictions = contradictions.filter(
    (c) => c.resolutionOutcome === 'unresolved_active_contradiction'
  );

  const makeDim = (
    dimensionId: K10EvidenceSufficiencyDimensionId,
    status: K10SufficiencyDimensionStatus,
    supportingItemCount: number,
    independentRootCount: number,
    caveats: string[],
    rationale: string
  ): K10SufficiencyDimensionRecord => ({
    dimensionId,
    status,
    supportingItemCount,
    independentRootCount,
    provisionalItemCount: provCount,
    blockedItemCount: blockedCount,
    caveats,
    rationale,
  });

  const dimensions: Record<K10EvidenceSufficiencyDimensionId, K10SufficiencyDimensionRecord> = {
    natal_evidence_adequacy: makeDim(
      'natal_evidence_adequacy',
      blockedCount > 0 || findings.length === 0
        ? 'insufficient'
        : provCount > 0
        ? 'partial_with_caveats'
        : 'sufficient',
      findings.length,
      dedupAudit.k01RootClusters.length,
      Array.from(missingInputs),
      `${findings.length} finding(s), ${blockedCount} blocked/missing, ${provCount} provisional.`
    ),
    functional_pathway_adequacy: makeDim(
      'functional_pathway_adequacy',
      prerequisites.some((p) => p.qualificationStatus === 'failed' && p.role === 'mandatory')
        ? 'insufficient'
        : prerequisites.some((p) => p.qualificationStatus === 'conditional' || p.qualificationStatus === 'indeterminate')
        ? 'partial_with_caveats'
        : 'sufficient',
      prerequisites.length,
      prerequisites.filter((p) => p.qualificationStatus === 'satisfied').length,
      prerequisites.filter((p) => p.blockingReason).map((p) => p.blockingReason!),
      `Evaluated ${prerequisites.length} K05/K08/Q08 prerequisite gate(s).`
    ),
    contextual_authority_adequacy: makeDim(
      'contextual_authority_adequacy',
      findings.some((f) => ['AC1', 'AC2'].includes(resolveFindingAuthority(f, k01ToK07)))
        ? 'sufficient'
        : 'partial_with_caveats',
      k01ToK07.k03Authority.cearRecords.length,
      dedupAudit.k01RootClusters.length,
      [],
      'K03 AC1–AC6 authority classifications applied per proposition scope.'
    ),
    sensitivity_and_robustness: makeDim(
      'sensitivity_and_robustness',
      boundaryChallenge || !q07q08.q08DependabilityAndScenarios.birthDataIntegrityProfile.plausibleTimeInterval.known
        ? 'partial_with_caveats'
        : 'sufficient',
      q07q08.q08DependabilityAndScenarios.scenarioGeneration.scenarios.length,
      1,
      boundaryChallenge ? ['Q08 boundary exposure or missing quantitative precision detected.'] : [],
      'Q08 boundary sensitivity & scenario robustness checked.'
    ),
    contradictory_evidence_coverage: makeDim(
      'contradictory_evidence_coverage',
      unresolvedContradictions.length > 0 ? 'contested' : 'sufficient',
      contradictions.length,
      contradictions.length,
      unresolvedContradictions.map((c) => c.rationale),
      `${contradictions.length} contradiction/tension record(s) audited and preserved.`
    ),
    evidence_independence_integrity: makeDim(
      'evidence_independence_integrity',
      dedupAudit.collapsedDuplicateCount > 0 ? 'partial_with_caveats' : 'sufficient',
      totalIndep,
      dedupAudit.k01RootClusters.length,
      dedupAudit.collapsedDuplicateCount > 0
        ? [`Collapsed ${dedupAudit.collapsedDuplicateCount} redundant derived view(s).`]
        : [],
      dedupAudit.summaryNote
    ),
    methodological_compatibility: makeDim(
      'methodological_compatibility',
      contradictions.some((c) => c.conflictFamily === 'CF11' || c.conflictFamily === 'CF13')
        ? 'partial_with_caveats'
        : 'sufficient',
      proposition.methodologyScope.length,
      proposition.methodologyScope.length,
      [],
      `Frame isolation enforced across [${proposition.methodologyScope.join(', ')}].`
    ),
    chronological_readiness: makeDim(
      'chronological_readiness',
      hasTemporalExt ? 'partial_with_caveats' : 'not_applicable_in_natal_scope',
      hasTemporalExt ? 1 : 0,
      hasTemporalExt ? 1 : 0,
      hasTemporalExt ? ['T08 temporal chronology hook attached; requires T08 runtime for activation verdict.'] : [],
      hasTemporalExt ? 'Temporal target attached.' : 'Natal K10 scope keeps temporal chronology quarantined.'
    ),
    activation_readiness: makeDim(
      'activation_readiness',
      hasTemporalExt ? 'partial_with_caveats' : 'not_applicable_in_natal_scope',
      hasTemporalExt ? 1 : 0,
      hasTemporalExt ? 1 : 0,
      [],
      hasTemporalExt ? 'Activation hook awaiting T08 evaluation.' : 'Natal K10 scope keeps active Dasha/Gochar quarantined.'
    ),
    resolution_stability: makeDim(
      'resolution_stability',
      unresolvedContradictions.length > 0
        ? 'contested'
        : challenges.some((c) => c.impactedVerdictFloor === 'unsupported' || c.impactedVerdictFloor === 'insufficient_evidence')
        ? 'insufficient'
        : provCount > 0 || boundaryChallenge
        ? 'partial_with_caveats'
        : 'sufficient',
      challenges.length,
      totalIndep,
      [],
      `Resolution stability evaluated across ${K10_EVIDENCE_SUFFICIENCY_DIMENSIONS.length} ledger dimensions.`
    ),
  };

  let overallSufficiencyTier: K10EvidenceSufficiencyLedger['overallSufficiencyTier'] = 'adequate';
  if (blockedCount > 0 || dimensions.natal_evidence_adequacy.status === 'insufficient') {
    overallSufficiencyTier = 'insufficient';
  } else if (unresolvedContradictions.length > 0) {
    overallSufficiencyTier = 'contested';
  } else if (
    Object.values(dimensions).some(
      (d) => d.status === 'partial_with_caveats' || d.status === 'insufficient'
    )
  ) {
    overallSufficiencyTier = 'conditional_or_partial';
  }

  return {
    ledgerId: stableId('k10_ledger', proposition.propositionId),
    propositionId: proposition.propositionId,
    dimensions,
    overallSufficiencyTier,
    missingRequiredInputs: Array.from(missingInputs),
    provisionalDependencies: Array.from(provisionalDeps),
    natalTemporalScopeBoundaryEnforced: !hasTemporalExt,
  };
}
