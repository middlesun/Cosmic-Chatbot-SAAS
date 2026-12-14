/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — Q01 Eligibility Gates (G01–G10),
 * 5-Class Evidence Independence Adapter & K05 Modification-Aware Transition Adapter
 *
 * Pure TypeScript / Web-standard implementation (zero Node built-ins; Cloudflare Workers safe).
 * Zero LLM calls, zero live API calls, zero DB writes, zero upstream mutation.
 */

import { analyzeEvidenceOverlaps, sha256Hex } from './lineage';
import { evaluateR08UsagePolicyEligibility } from './r08VerificationRegistry';
import { evaluateQualificationRule } from './r01QualificationRegistry';
import { evaluateRuleMathModel } from './ruleRegistry';
import { evaluateSelectiveUncertainty } from './uncertaintyBridge';
import {
  assertQ01AggregationMethodRegistered,
  assertQ01IndexDefinitionRegistered,
  assertQ01MethodOrRuleRegistered,
  assertQ01NormalizationMethodRegistered,
  assertQ01WeightingPolicyRegistered,
  buildQ01DeterministicRecordId,
  ensureQ01MethodsRegisteredInR08,
  getQ01IndexDefinition,
  isForbiddenQ01WeightingPattern,
} from './q01Registry';
import {
  INTERACTION_TARGET_TO_Q01_PROPERTY,
  Q01AuthorityMultiplierError,
  Q01PropertyIsolationError,
  Q01ScaleCompatibilityError,
  isAuthorityClassificationToken,
  isClassicalSevenPlanet,
  isLunarNodeOrAscendant,
  type Q01AppliedModifierTrace,
  type Q01DimensionDefinition,
  type Q01EligibilityCandidate,
  type Q01GateCheckResult,
  type Q01GateId,
  type Q01GatingAuditRecord,
  type Q01GovernanceViolation,
  type Q01IndependenceAuditRecord,
  type Q01IndependenceClass,
  type Q01IndependencePairClassification,
  type Q01MeasurementProperty,
  type Q01MeasurementState,
  type Q01OverlapGroupResolution,
  type Q01TransitionAuditRecord,
  type Q01TransitionSeparationFlag,
} from './q01Types';
import type { AnalyticalKernelK03AuthorityResult } from './k03Types';
import type {
  AnalyticalKernelK05InteractionResult,
  InteractionTargetProperty,
  K05MechanismId,
  PMLModificationRecord,
  ThreeValuedLogicValue,
} from './k05Types';
import {
  UnregisteredMathModelError,
  type AnalyticalEvidenceRepository,
  type CanonicalEvidenceObject,
  type EvidenceEntityRef,
  type PlanetaryStateSubjectName,
  type PropagatedTrustLevel,
} from './types';

// ============================================================================
// 1. QI01 Property Homogeneity Guard
// ============================================================================

export function assertCompensatoryPropertiesHomogeneous(
  dimensionId: string,
  expectedProperty: Q01MeasurementProperty,
  items: ReadonlyArray<{ indicatorKey: string; property: Q01MeasurementProperty }>
): void {
  const actualProperties = Array.from(new Set(items.map((i) => i.property)));
  const mismatched = items.filter((i) => i.property !== expectedProperty);
  if (mismatched.length > 0) {
    throw new Q01PropertyIsolationError(
      `QI01 violation in compensatory dimension "${dimensionId}": expected property "${expectedProperty}", found [${actualProperties.join(', ')}] (offending indicators: ${mismatched.map((m) => m.indicatorKey).join(', ')}).`,
      expectedProperty,
      actualProperties
    );
  }
}

// ============================================================================
// 2. G01–G10 Pre-Quantification Evidence Eligibility Gate Engine
// ============================================================================

export interface EvaluateQ01EligibilityParams {
  k01Repo: AnalyticalEvidenceRepository;
  candidate: Q01EligibilityCandidate;
  k03Authority?: AnalyticalKernelK03AuthorityResult | null;
  k05Interaction?: AnalyticalKernelK05InteractionResult | null;
  /**
   * Fail-closed on unregistered normalization/aggregation/weighting/rule IDs (default: true).
   */
  throwOnUnregistered?: boolean;
  /**
   * Throw typed QI01/QI02/QI04 error immediately on contract violation (default: false — records audit & violation).
   */
  throwOnInvariantViolation?: boolean;
  /**
   * Require candidate.indexId to already exist in Q01 Index registry (default: false).
   */
  requireRegisteredIndex?: boolean;
}

export interface EvaluateQ01EligibilityResult {
  audit: Q01GatingAuditRecord;
  violations: Q01GovernanceViolation[];
}

function worstTrust(a: PropagatedTrustLevel, b: PropagatedTrustLevel): PropagatedTrustLevel {
  if (a === 'blocked' || b === 'blocked') return 'blocked';
  if (a === 'provisional' || b === 'provisional') return 'provisional';
  return 'usable';
}

interface K01RepoCache {
  natalLen: number;
  temporalLen: number;
  overlapLen: number;
  allEvidenceMap: Map<string, CanonicalEvidenceObject>;
  natalEvidenceIdSet: Set<string>;
  relationByPair: Map<string, AnalyticalEvidenceRepository['lineageGraph']['overlapRelations'][number]>;
  pairIdCache: Map<string, string>;
}

const k01RepoCacheMap = new WeakMap<AnalyticalEvidenceRepository, K01RepoCache>();

function getK01RepoCache(k01Repo: AnalyticalEvidenceRepository): K01RepoCache {
  const natalLen = k01Repo.natalEvidence.length;
  const temporalLen = k01Repo.temporalEvidence.length;
  const overlapLen = k01Repo.lineageGraph.overlapRelations.length;
  const existing = k01RepoCacheMap.get(k01Repo);
  if (
    existing &&
    existing.natalLen === natalLen &&
    existing.temporalLen === temporalLen &&
    existing.overlapLen === overlapLen
  ) {
    return existing;
  }

  const allEvidenceMap = new Map<string, CanonicalEvidenceObject>();
  const natalEvidenceIdSet = new Set<string>();
  for (const ev of k01Repo.natalEvidence) {
    allEvidenceMap.set(ev.evidenceId, ev);
    natalEvidenceIdSet.add(ev.evidenceId);
  }
  for (const ev of k01Repo.temporalEvidence) {
    allEvidenceMap.set(ev.evidenceId, ev);
  }

  const relationByPair = new Map<
    string,
    AnalyticalEvidenceRepository['lineageGraph']['overlapRelations'][number]
  >();
  for (const rel of k01Repo.lineageGraph.overlapRelations) {
    const [a, b] =
      rel.evidenceIdA < rel.evidenceIdB
        ? [rel.evidenceIdA, rel.evidenceIdB]
        : [rel.evidenceIdB, rel.evidenceIdA];
    relationByPair.set(`${a}::${b}`, rel);
  }

  const created: K01RepoCache = {
    natalLen,
    temporalLen,
    overlapLen,
    allEvidenceMap,
    natalEvidenceIdSet,
    relationByPair,
    pairIdCache: existing ? existing.pairIdCache : new Map<string, string>(),
  };
  k01RepoCacheMap.set(k01Repo, created);
  return created;
}

interface K03AuthorityCache {
  len: number;
  ac6Set: Set<string>;
  ac5Set: Set<string>;
}

const k03AuthorityCacheMap = new WeakMap<AnalyticalKernelK03AuthorityResult, K03AuthorityCache>();

function getK03AuthoritySets(k03Authority: AnalyticalKernelK03AuthorityResult): K03AuthorityCache {
  const len = k03Authority.cearRecords.length;
  const existing = k03AuthorityCacheMap.get(k03Authority);
  if (existing && existing.len === len) {
    return existing;
  }
  const ac6Set = new Set<string>();
  const ac5Set = new Set<string>();
  for (const cear of k03Authority.cearRecords) {
    if (cear.authorityClassification === 'AC6') {
      ac6Set.add(cear.evidenceId);
    } else if (cear.authorityClassification === 'AC5') {
      ac5Set.add(cear.evidenceId);
    }
  }
  const created: K03AuthorityCache = { len, ac6Set, ac5Set };
  k03AuthorityCacheMap.set(k03Authority, created);
  return created;
}

type K05QualEval = AnalyticalKernelK05InteractionResult['qualificationRecords']['evaluations'][number];
interface K05InteractionCache {
  len: number;
  byId: Map<string, K05QualEval[]>;
  byName: Map<string, K05QualEval[]>;
}

const k05InteractionCacheMap = new WeakMap<AnalyticalKernelK05InteractionResult, K05InteractionCache>();

function getK05InteractionCache(k05Interaction: AnalyticalKernelK05InteractionResult): K05InteractionCache {
  const evals = k05Interaction.qualificationRecords.evaluations;
  const len = evals.length;
  const existing = k05InteractionCacheMap.get(k05Interaction);
  if (existing && existing.len === len) {
    return existing;
  }
  const byId = new Map<string, K05QualEval[]>();
  const byName = new Map<string, K05QualEval[]>();
  for (const q of evals) {
    const id = q.targetEntity.id;
    if (id) {
      let arr = byId.get(id);
      if (!arr) {
        arr = [];
        byId.set(id, arr);
      }
      arr.push(q);
    }
    const name = q.targetEntity.name;
    if (name) {
      let arr = byName.get(name);
      if (!arr) {
        arr = [];
        byName.set(name, arr);
      }
      arr.push(q);
    }
  }
  const created: K05InteractionCache = { len, byId, byName };
  k05InteractionCacheMap.set(k05Interaction, created);
  return created;
}

function makeViolation(params: Omit<Q01GovernanceViolation, 'violationId'>): Q01GovernanceViolation {
  return {
    violationId: buildQ01DeterministicRecordId('qviol', [
      params.invariantId,
      params.code,
      params.indexId ?? '',
      params.dimensionId ?? '',
      params.entityId ?? '',
    ]),
    ...params,
  };
}

export function evaluateQ01EligibilityGates(
  params: EvaluateQ01EligibilityParams
): EvaluateQ01EligibilityResult {
  ensureQ01MethodsRegisteredInR08();

  const {
    k01Repo,
    candidate,
    k03Authority = null,
    k05Interaction = null,
    throwOnUnregistered = true,
    throwOnInvariantViolation = false,
    requireRegisteredIndex = false,
  } = params;

  const violations: Q01GovernanceViolation[] = [];
  const gateResults: Q01GateCheckResult[] = [];
  const taintFlags = new Set<string>();
  const excludedEvidenceSet = new Set<string>();

  const repoCache = getK01RepoCache(k01Repo);
  const allEvidenceMap = repoCache.allEvidenceMap;

  const candidateEvidences = candidate.evidenceIds
    .map((id) => allEvidenceMap.get(id))
    .filter((ev): ev is CanonicalEvidenceObject => Boolean(ev));

  // --------------------------------------------------------------------------
  // G10: Registry Verification Check (fail-closed first if throwOnUnregistered)
  // --------------------------------------------------------------------------
  let g10Passed = true;
  let g10Msg = 'All Q01 normalization, aggregation, weighting, and rule identifiers are registered.';
  let g10Code = 'g10_registered';

  try {
    if (candidate.normalizationMethodId === 'k05_three_valued_qualification') {
      assertQ01MethodOrRuleRegistered('k05_three_valued_qualification');
    } else {
      assertQ01NormalizationMethodRegistered(candidate.normalizationMethodId);
    }
    assertQ01AggregationMethodRegistered(candidate.aggregationMethodId);
    if (candidate.weightingPolicyId) {
      assertQ01WeightingPolicyRegistered(candidate.weightingPolicyId);
    }
    if (candidate.ruleId) {
      assertQ01MethodOrRuleRegistered(candidate.ruleId);
    }
    if (requireRegisteredIndex || getQ01IndexDefinition(candidate.indexId)) {
      assertQ01IndexDefinitionRegistered(candidate.indexId);
    }
  } catch (err) {
    if (throwOnUnregistered) {
      throw err;
    }
    g10Passed = false;
    g10Code = 'g10_unregistered_method_or_rule';
    g10Msg = err instanceof Error ? err.message : String(err);
    violations.push(
      makeViolation({
        invariantId: 'QI07',
        severity: 'blocking',
        code: g10Code,
        message: g10Msg,
        entityId: candidate.entityRef.id,
        dimensionId: candidate.dimensionId,
        indexId: candidate.indexId,
        evidenceIds: candidate.evidenceIds,
      })
    );
  }

  // --------------------------------------------------------------------------
  // G01: Evidence Trust Check
  // --------------------------------------------------------------------------
  let g01Result: Q01GateCheckResult;
  let trustCeiling: PropagatedTrustLevel = 'usable';

  if (candidate.rawNumericPresent === false || candidate.evidenceIds.length === 0) {
    g01Result = {
      gateId: 'G01',
      gateName: 'Evidence Trust & Non-Fabrication Check',
      passed: false,
      action: 'block',
      reasonCode: 'g01_missing_evidence_qi05',
      message: 'No candidate evidence or numeric baseline supplied; QI05 forbids fabrication.',
      affectedEvidenceIds: [],
      taintFlags: ['missing_input'],
    };
  } else {
    const uncertainty = evaluateSelectiveUncertainty(candidate.evidenceIds, k01Repo);
    const blockedIds: string[] = [];
    const provisionalIds: string[] = [];

    for (const id of candidate.evidenceIds) {
      const ev = allEvidenceMap.get(id);
      if (!ev || ev.verification.propagatedTrust === 'blocked') {
        blockedIds.push(id);
        excludedEvidenceSet.add(id);
      } else if (
        ev.verification.propagatedTrust === 'provisional' ||
        uncertainty.affectedEvidenceIds.includes(id)
      ) {
        provisionalIds.push(id);
      }
    }

    if (blockedIds.length > 0 && blockedIds.length === candidate.evidenceIds.length) {
      trustCeiling = 'blocked';
      g01Result = {
        gateId: 'G01',
        gateName: 'Evidence Trust & Non-Fabrication Check',
        passed: false,
        action: 'block',
        reasonCode: 'g01_blocked_upstream_trust',
        message: `All candidate evidence IDs [${blockedIds.join(', ')}] have propagatedTrust="blocked" or are missing.`,
        affectedEvidenceIds: blockedIds,
        taintFlags: ['blocked_upstream_trust'],
      };
    } else if (blockedIds.length > 0) {
      trustCeiling = 'blocked';
      g01Result = {
        gateId: 'G01',
        gateName: 'Evidence Trust & Non-Fabrication Check',
        passed: false,
        action: 'exclude',
        reasonCode: 'g01_partial_blocked_evidence',
        message: `Blocked evidence IDs [${blockedIds.join(', ')}] excluded by G01.`,
        affectedEvidenceIds: blockedIds,
        taintFlags: ['blocked_evidence_excluded'],
      };
    } else if (provisionalIds.length > 0) {
      trustCeiling = 'provisional';
      if (candidate.strictNonProvisional || !candidate.allowProvisionalEvidence) {
        for (const pid of provisionalIds) excludedEvidenceSet.add(pid);
        g01Result = {
          gateId: 'G01',
          gateName: 'Evidence Trust & Non-Fabrication Check',
          passed: false,
          action: 'exclude',
          reasonCode: 'g01_provisional_excluded_strict',
          message: `Provisional evidence [${provisionalIds.join(', ')}] excluded under strictNonProvisional / allowProvisionalEvidence=false.`,
          affectedEvidenceIds: provisionalIds,
          taintFlags: ['provisional_excluded'],
        };
      } else {
        taintFlags.add('provisional_trust_propagated');
        g01Result = {
          gateId: 'G01',
          gateName: 'Evidence Trust & Non-Fabrication Check',
          passed: true,
          action: 'pass_with_taint',
          reasonCode: 'g01_provisional_tainted',
          message: `Provisional evidence [${provisionalIds.join(', ')}] admitted with explicit provisional taint.`,
          affectedEvidenceIds: provisionalIds,
          taintFlags: ['provisional_trust_propagated'],
        };
      }
    } else {
      g01Result = {
        gateId: 'G01',
        gateName: 'Evidence Trust & Non-Fabrication Check',
        passed: true,
        action: 'pass',
        reasonCode: 'g01_usable',
        message: 'All candidate evidence has usable propagatedTrust.',
        affectedEvidenceIds: [],
        taintFlags: [],
      };
    }
  }
  gateResults.push(g01Result);

  // --------------------------------------------------------------------------
  // G02: K03 Authority Classification Check (AC6, AC5 & QI02 AC* multiplier)
  // --------------------------------------------------------------------------
  let g02Result: Q01GateCheckResult;
  if (
    candidate.proposedWeightMultiplierRef &&
    (isAuthorityClassificationToken(candidate.proposedWeightMultiplierRef) ||
      isForbiddenQ01WeightingPattern(candidate.proposedWeightMultiplierRef))
  ) {
    const msg = `QI02 violation: Authority/forbidden token "${candidate.proposedWeightMultiplierRef}" cannot act as a numeric multiplier.`;
    violations.push(
      makeViolation({
        invariantId: 'QI02',
        severity: 'blocking',
        code: 'g02_qi02_ac_multiplier_forbidden',
        message: msg,
        entityId: candidate.entityRef.id,
        dimensionId: candidate.dimensionId,
        indexId: candidate.indexId,
        evidenceIds: candidate.evidenceIds,
      })
    );
    if (throwOnInvariantViolation && isAuthorityClassificationToken(candidate.proposedWeightMultiplierRef)) {
      throw new Q01AuthorityMultiplierError(candidate.proposedWeightMultiplierRef, msg);
    }
    g02Result = {
      gateId: 'G02',
      gateName: 'K03 Authority Classification Check',
      passed: false,
      action: 'block',
      reasonCode: 'g02_qi02_ac_multiplier_forbidden',
      message: msg,
      affectedEvidenceIds: candidate.evidenceIds,
      taintFlags: ['qi02_ac_multiplier_blocked'],
    };
  } else {
    const ac6Ids: string[] = [];
    const ac5Ids: string[] = [];
    if (k03Authority) {
      const { ac6Set, ac5Set } = getK03AuthoritySets(k03Authority);
      for (const id of candidate.evidenceIds) {
        if (ac6Set.has(id) && !ac6Ids.includes(id)) {
          ac6Ids.push(id);
        }
        if (ac5Set.has(id) && !ac5Ids.includes(id)) {
          ac5Ids.push(id);
        }
      }
    }
    if (ac6Ids.length > 0) {
      for (const id of ac6Ids) excludedEvidenceSet.add(id);
      g02Result = {
        gateId: 'G02',
        gateName: 'K03 Authority Classification Check',
        passed: false,
        action: 'exclude',
        reasonCode: 'g02_k03_ac6_excluded',
        message: `Unconditionally excluded AC6 evidence IDs: [${ac6Ids.join(', ')}].`,
        affectedEvidenceIds: ac6Ids,
        taintFlags: ['k03_ac6_excluded'],
      };
    } else if (ac5Ids.length > 0 && candidate.requirePrimaryAuthority) {
      for (const id of ac5Ids) excludedEvidenceSet.add(id);
      g02Result = {
        gateId: 'G02',
        gateName: 'K03 Authority Classification Check',
        passed: false,
        action: 'exclude',
        reasonCode: 'g02_k03_ac5_background_excluded',
        message: `Excluded AC5 background evidence IDs from primary weighting: [${ac5Ids.join(', ')}].`,
        affectedEvidenceIds: ac5Ids,
        taintFlags: ['k03_ac5_background_excluded'],
      };
    } else if (ac5Ids.length > 0) {
      taintFlags.add('k03_ac5_background_present');
      g02Result = {
        gateId: 'G02',
        gateName: 'K03 Authority Classification Check',
        passed: true,
        action: 'pass_with_taint',
        reasonCode: 'g02_ac5_annotated',
        message: `AC5 background evidence [${ac5Ids.join(', ')}] present (not used as primary authority weight).`,
        affectedEvidenceIds: ac5Ids,
        taintFlags: ['k03_ac5_background_present'],
      };
    } else {
      g02Result = {
        gateId: 'G02',
        gateName: 'K03 Authority Classification Check',
        passed: true,
        action: 'pass',
        reasonCode: 'g02_authority_clear',
        message: 'No AC6 exclusions or AC* multiplier violations detected.',
        affectedEvidenceIds: [],
        taintFlags: [],
      };
    }
  }
  gateResults.push(g02Result);

  // --------------------------------------------------------------------------
  // G03: Entity Applicability Check (Classical 7 vs Rahu/Ketu/Ascendant)
  // --------------------------------------------------------------------------
  let g03Result: Q01GateCheckResult;
  const domain = candidate.domainKind ?? 'general';
  const subjName = candidate.subjectName;
  const isNodeOrAsc = isLunarNodeOrAscendant(subjName);
  const shadbalaR01Applicable = isClassicalSevenPlanet(subjName)
    ? evaluateQualificationRule('R01_QUAL_SHADBALA_APPLICABILITY', subjName as PlanetaryStateSubjectName, k01Repo)
    : false;

  if (
    (domain === 'shadbala' || domain === 'ashtakavarga') &&
    (isNodeOrAsc || shadbalaR01Applicable === false)
  ) {
    for (const id of candidate.evidenceIds) excludedEvidenceSet.add(id);
    g03Result = {
      gateId: 'G03',
      gateName: 'Entity Applicability Check',
      passed: false,
      action: 'block',
      reasonCode: 'g03_non_classical_entity_shadbala_bav_blocked',
      message: `Subject "${subjName}" is non-applicable for ${domain} (Shadbala/Ashtakavarga applies strictly to the 7 classical planets Sun..Saturn).`,
      affectedEvidenceIds: candidate.evidenceIds,
      taintFlags: ['entity_not_applicable'],
    };
  } else if (
    subjName === 'Ascendant' &&
    (domain === 'dignity' || domain === 'operating_condition')
  ) {
    for (const id of candidate.evidenceIds) excludedEvidenceSet.add(id);
    g03Result = {
      gateId: 'G03',
      gateName: 'Entity Applicability Check',
      passed: false,
      action: 'block',
      reasonCode: 'g03_ascendant_non_planetary_metric_blocked',
      message: `Ascendant is a reference point and excluded from planetary ${domain} pipelines.`,
      affectedEvidenceIds: candidate.evidenceIds,
      taintFlags: ['entity_not_applicable'],
    };
  } else {
    g03Result = {
      gateId: 'G03',
      gateName: 'Entity Applicability Check',
      passed: true,
      action: 'pass',
      reasonCode: 'g03_entity_applicable',
      message: `Subject "${subjName}" is eligible for domain "${domain}".`,
      affectedEvidenceIds: [],
      taintFlags: [],
    };
  }
  gateResults.push(g03Result);

  // --------------------------------------------------------------------------
  // G04: Temporal Quarantine Check
  // --------------------------------------------------------------------------
  const temporalLeaks = candidateEvidences.filter(
    (ev) =>
      candidate.expectedTemporalScope === 'natal_invariant' &&
      (ev.temporalScope === 'reference_date_dependent' || ev.family === 'temporal')
  );
  let g04Result: Q01GateCheckResult;
  if (temporalLeaks.length > 0) {
    const leakIds = temporalLeaks.map((e) => e.evidenceId);
    for (const id of leakIds) excludedEvidenceSet.add(id);
    g04Result = {
      gateId: 'G04',
      gateName: 'Temporal Quarantine Check',
      passed: false,
      action: 'exclude',
      reasonCode: 'g04_temporal_natal_quarantine',
      message: `Rejected reference_date_dependent / temporal evidence [${leakIds.join(', ')}] inside natal_invariant index "${candidate.indexId}".`,
      affectedEvidenceIds: leakIds,
      taintFlags: ['temporal_quarantined'],
    };
  } else {
    g04Result = {
      gateId: 'G04',
      gateName: 'Temporal Quarantine Check',
      passed: true,
      action: 'pass',
      reasonCode: 'g04_temporal_scope_valid',
      message: `Evidence temporal scopes respect expectedTemporalScope="${candidate.expectedTemporalScope}".`,
      affectedEvidenceIds: [],
      taintFlags: [],
    };
  }
  gateResults.push(g04Result);

  // --------------------------------------------------------------------------
  // G05: Chart Frame Isolation Check
  // --------------------------------------------------------------------------
  const allowedFrames = candidate.allowCrossFrameContract
    ? new Set(candidate.allowCrossFrameContract.frames)
    : new Set([candidate.expectedFrame]);
  const foreignFrameEv = candidateEvidences.filter((ev) => !allowedFrames.has(ev.frame));
  let g05Result: Q01GateCheckResult;
  if (foreignFrameEv.length > 0) {
    const foreignIds = foreignFrameEv.map((e) => e.evidenceId);
    const framesSeen = Array.from(new Set(foreignFrameEv.map((e) => e.frame)));
    for (const id of foreignIds) excludedEvidenceSet.add(id);
    g05Result = {
      gateId: 'G05',
      gateName: 'Chart Frame Isolation Check',
      passed: false,
      action: 'block',
      reasonCode: 'g05_cross_frame_mixing_forbidden',
      message: `Blocked mixed chart frames [${framesSeen.join(', ')}] against expected frame "${candidate.expectedFrame}" without explicit cross-frame contract.`,
      affectedEvidenceIds: foreignIds,
      taintFlags: ['frame_isolation_blocked'],
    };
  } else {
    g05Result = {
      gateId: 'G05',
      gateName: 'Chart Frame Isolation Check',
      passed: true,
      action: 'pass',
      reasonCode: 'g05_frame_isolated',
      message: `All evidence matches isolated frame "${candidate.expectedFrame}".`,
      affectedEvidenceIds: [],
      taintFlags: [],
    };
  }
  gateResults.push(g05Result);

  // --------------------------------------------------------------------------
  // G06: Scale & Property Compatibility Check (QI01, QI03, QI04)
  // --------------------------------------------------------------------------
  let g06Result: Q01GateCheckResult | null = null;
  if (candidate.dimensionProperty && candidate.targetProperty !== candidate.dimensionProperty) {
    const msg = `QI01 violation: indicator "${candidate.indicatorKey}" measures "${candidate.targetProperty}", incompatible with dimension property "${candidate.dimensionProperty}".`;
    violations.push(
      makeViolation({
        invariantId: 'QI01',
        severity: 'blocking',
        code: 'g06_qi01_property_mismatch',
        message: msg,
        entityId: candidate.entityRef.id,
        dimensionId: candidate.dimensionId,
        indexId: candidate.indexId,
        evidenceIds: candidate.evidenceIds,
      })
    );
    if (throwOnInvariantViolation) {
      throw new Q01PropertyIsolationError(msg, candidate.dimensionProperty, [
        candidate.dimensionProperty,
        candidate.targetProperty,
      ]);
    }
    g06Result = {
      gateId: 'G06',
      gateName: 'Scale & Property Compatibility Check',
      passed: false,
      action: 'block',
      reasonCode: 'g06_qi01_property_mismatch',
      message: msg,
      affectedEvidenceIds: candidate.evidenceIds,
      taintFlags: ['qi01_property_mismatch'],
    };
  } else if (
    candidate.scale.scaleType === 'ordinal' &&
    !candidate.scale.isCardinalized &&
    candidate.normalizationMethodId !== 'N04' &&
    candidate.aggregationMethodId !== 'A08'
  ) {
    const msg = `QI04 violation: ordinal indicator "${candidate.indicatorKey}" cannot enter cardinal pipeline (${candidate.normalizationMethodId}/${candidate.aggregationMethodId}) without explicit N04 conversion policy.`;
    violations.push(
      makeViolation({
        invariantId: 'QI04',
        severity: 'blocking',
        code: 'g06_qi04_ordinal_cardinalization_forbidden',
        message: msg,
        entityId: candidate.entityRef.id,
        dimensionId: candidate.dimensionId,
        indexId: candidate.indexId,
        evidenceIds: candidate.evidenceIds,
      })
    );
    if (throwOnInvariantViolation) {
      throw new Q01ScaleCompatibilityError('QI04', 'ordinal', msg);
    }
    g06Result = {
      gateId: 'G06',
      gateName: 'Scale & Property Compatibility Check',
      passed: false,
      action: 'block',
      reasonCode: 'g06_qi04_ordinal_cardinalization_forbidden',
      message: msg,
      affectedEvidenceIds: candidate.evidenceIds,
      taintFlags: ['qi04_ordinal_blocked'],
    };
  } else if (
    candidate.scale.scaleType === 'signed_balance' &&
    candidate.scale.polarity !== 'bidirectional_signed' &&
    candidate.scale.orientation === 'non_directional'
  ) {
    const msg = `QI03 violation: signed_balance indicator "${candidate.indicatorKey}" cannot drop polarity/directionality.`;
    violations.push(
      makeViolation({
        invariantId: 'QI03',
        severity: 'blocking',
        code: 'g06_qi03_polarity_mismatch',
        message: msg,
        entityId: candidate.entityRef.id,
        dimensionId: candidate.dimensionId,
        indexId: candidate.indexId,
        evidenceIds: candidate.evidenceIds,
      })
    );
    if (throwOnInvariantViolation) {
      throw new Q01ScaleCompatibilityError('QI03', 'signed_balance', msg);
    }
    g06Result = {
      gateId: 'G06',
      gateName: 'Scale & Property Compatibility Check',
      passed: false,
      action: 'block',
      reasonCode: 'g06_qi03_polarity_mismatch',
      message: msg,
      affectedEvidenceIds: candidate.evidenceIds,
      taintFlags: ['qi03_polarity_blocked'],
    };
  } else {
    g06Result = {
      gateId: 'G06',
      gateName: 'Scale & Property Compatibility Check',
      passed: true,
      action: 'pass',
      reasonCode: 'g06_scale_and_property_compatible',
      message: `Property "${candidate.targetProperty}" and scale "${candidate.scale.scaleType}" are compatible.`,
      affectedEvidenceIds: [],
      taintFlags: [],
    };
  }
  gateResults.push(g06Result);

  // --------------------------------------------------------------------------
  // G07: Provider & Methodological Discrepancy Check (Issue Register #1, #3, #5)
  // --------------------------------------------------------------------------
  const incompatibleEv = candidateEvidences.filter(
    (ev) =>
      ev.verification.computational === 'incompatible' ||
      ev.verification.methodological === 'incompatible_methodology'
  );
  const discrepancyEv = candidateEvidences.filter(
    (ev) =>
      (ev.subject.id === 'Moon' &&
        (ev.verification.computational === 'provisional' ||
          ev.verification.computational === 'unverified')) ||
      (ev.subject.id === 'Sun' && ev.verification.methodological === 'contested_or_uncalibrated') ||
      ev.verification.methodological === 'contested_or_uncalibrated'
  );

  let g07Result: Q01GateCheckResult;
  if (incompatibleEv.length > 0) {
    const badIds = incompatibleEv.map((e) => e.evidenceId);
    for (const id of badIds) excludedEvidenceSet.add(id);
    trustCeiling = 'blocked';
    g07Result = {
      gateId: 'G07',
      gateName: 'Provider & Methodological Discrepancy Check',
      passed: false,
      action: 'block',
      reasonCode: 'g07_incompatible_methodology_or_computation',
      message: `Incompatible provider/methodology on evidence [${badIds.join(', ')}].`,
      affectedEvidenceIds: badIds,
      taintFlags: ['methodological_incompatible'],
    };
  } else if (discrepancyEv.length > 0) {
    const discIds = discrepancyEv.map((e) => e.evidenceId);
    trustCeiling = worstTrust(trustCeiling, 'provisional');
    if (candidate.strictNonProvisional || !candidate.allowProvisionalEvidence) {
      for (const id of discIds) excludedEvidenceSet.add(id);
      g07Result = {
        gateId: 'G07',
        gateName: 'Provider & Methodological Discrepancy Check',
        passed: false,
        action: 'exclude',
        reasonCode: 'g07_issue_register_provisional_excluded',
        message: `Issue Register discrepancy (#3/#5) evidence [${discIds.join(', ')}] excluded under strictNonProvisional.`,
        affectedEvidenceIds: discIds,
        taintFlags: ['issue_register_discrepancy_excluded'],
      };
    } else {
      taintFlags.add('issue_register_discrepancy_tainted');
      g07Result = {
        gateId: 'G07',
        gateName: 'Provider & Methodological Discrepancy Check',
        passed: true,
        action: 'pass_with_taint',
        reasonCode: 'g07_issue_register_provisional_tainted',
        message: `Issue Register discrepancy (#3/#5) on [${discIds.join(', ')}] propagated as provisional taint.`,
        affectedEvidenceIds: discIds,
        taintFlags: ['issue_register_discrepancy_tainted'],
      };
    }
  } else {
    g07Result = {
      gateId: 'G07',
      gateName: 'Provider & Methodological Discrepancy Check',
      passed: true,
      action: 'pass',
      reasonCode: 'g07_discrepancy_clear',
      message: 'No unresolved provider or Issue Register computational incompatibilities.',
      affectedEvidenceIds: [],
      taintFlags: [],
    };
  }
  gateResults.push(g07Result);

  // --------------------------------------------------------------------------
  // G08: Qualification Prerequisite Check (K05 I01 Three-Valued Logic)
  // --------------------------------------------------------------------------
  let g08Result: Q01GateCheckResult;
  let i01ResultState: ThreeValuedLogicValue | null = null;
  if (k05Interaction) {
    const k05Cache = getK05InteractionCache(k05Interaction);
    const idHits = k05Cache.byId.get(candidate.entityRef.id) ?? [];
    const nameHits = k05Cache.byName.get(candidate.subjectName) ?? [];
    const combinedHits =
      idHits.length === 0
        ? nameHits
        : nameHits.length === 0
        ? idHits
        : Array.from(new Set([...idHits, ...nameHits]));
    const matchingEvals = combinedHits.filter((q) => {
      const mappedProp = INTERACTION_TARGET_TO_Q01_PROPERTY[q.targetProperty];
      return mappedProp === candidate.targetProperty || q.targetProperty === 'conditional_applicability';
    });
    const failedEval = matchingEvals.find((q) => q.combinedResult === false);
    const indetEval = matchingEvals.find((q) => q.combinedResult === 'indeterminate');
    if (failedEval) {
      i01ResultState = false;
      g08Result = {
        gateId: 'G08',
        gateName: 'K05 I01 Qualification Prerequisite Check',
        passed: false,
        action: 'block',
        reasonCode: 'g08_i01_qualification_failed',
        message: `K05 I01 rule "${failedEval.ruleId}" returned false for "${candidate.entityRef.id}".`,
        affectedEvidenceIds: failedEval.sourceEvidenceIds,
        taintFlags: ['i01_failed'],
      };
    } else if (indetEval) {
      i01ResultState = 'indeterminate';
      g08Result = {
        gateId: 'G08',
        gateName: 'K05 I01 Qualification Prerequisite Check',
        passed: false,
        action: 'exclude',
        reasonCode: 'g08_i01_qualification_indeterminate',
        message: `K05 I01 rule "${indetEval.ruleId}" returned indeterminate (missing [${indetEval.unresolvedPrerequisites.join(', ')}]).`,
        affectedEvidenceIds: indetEval.sourceEvidenceIds,
        taintFlags: ['i01_indeterminate'],
      };
    } else {
      i01ResultState = matchingEvals.length > 0 ? true : null;
      g08Result = {
        gateId: 'G08',
        gateName: 'K05 I01 Qualification Prerequisite Check',
        passed: true,
        action: 'pass',
        reasonCode: 'g08_i01_satisfied',
        message: 'K05 I01 qualification prerequisites satisfied.',
        affectedEvidenceIds: [],
        taintFlags: [],
      };
    }
  } else {
    g08Result = {
      gateId: 'G08',
      gateName: 'K05 I01 Qualification Prerequisite Check',
      passed: true,
      action: 'pass',
      reasonCode: 'g08_no_blocking_i01_supplied',
      message: 'No K05 I01 blocking prerequisite present for this indicator.',
      affectedEvidenceIds: [],
      taintFlags: [],
    };
  }
  gateResults.push(g08Result);

  // --------------------------------------------------------------------------
  // G09: Policy Usage Tier Check (R08 5-Tier & 6-Class Eligibility)
  // --------------------------------------------------------------------------
  let g09Result: Q01GateCheckResult;
  const registeredImd = getQ01IndexDefinition(candidate.indexId);
  const effectiveModelClass = candidate.modelClass ?? registeredImd?.modelClass;
  const evalOptions = {
    consumerDisclosureVerified:
      candidate.consumerDisclosureVerified ?? registeredImd?.consumerDisclosureVerified,
    calibrationEvidenceVerified: Boolean(
      (candidate.calibrationEvidenceId ?? registeredImd?.calibrationEvidenceId)?.trim()
    ),
  };
  const policyTargetId = g10Passed ? candidate.aggregationMethodId : 'Q01_FRAMEWORK';
  const indexUsageEval = registeredImd
    ? evaluateR08UsagePolicyEligibility(registeredImd.indexId, candidate.usagePolicyTier, evalOptions)
    : null;
  const usageEval = evaluateR08UsagePolicyEligibility(
    policyTargetId,
    candidate.usagePolicyTier,
    evalOptions
  );
  const normUsageEval =
    g10Passed &&
    candidate.normalizationMethodId !== 'k05_three_valued_qualification'
      ? evaluateR08UsagePolicyEligibility(
          candidate.normalizationMethodId,
          candidate.usagePolicyTier,
          evalOptions
        )
      : null;
  const weightUsageEval =
    g10Passed && candidate.weightingPolicyId
      ? evaluateR08UsagePolicyEligibility(
          candidate.weightingPolicyId,
          candidate.usagePolicyTier,
          evalOptions
        )
      : null;

  let candidateClassBlockReason: string | null = null;
  if (candidate.usagePolicyTier === 'empirically_supported') {
    candidateClassBlockReason = `QI07/R08 policy block: candidate "${candidate.indicatorKey}" has empiricalStatus="not_validated" and cannot emit under "empirically_supported" tier.`;
  } else if (
    effectiveModelClass === 'experimental_composite' &&
    candidate.usagePolicyTier !== 'experimental' &&
    candidate.usagePolicyTier !== 'diagnostic'
  ) {
    candidateClassBlockReason = `QI07/R08 policy block: modelClass="experimental_composite" on "${candidate.indexId}" permits strictly experimental or diagnostic tiers.`;
  } else if (candidate.usagePolicyTier === 'consumer') {
    const classAllowsConsumer =
      (effectiveModelClass === 'verified_mathematical_measurement' ||
        effectiveModelClass === 'established_classical_calculation' ||
        effectiveModelClass === 'transparent_deterministic_structural_measurement') &&
      evalOptions.consumerDisclosureVerified === true;
    if (!classAllowsConsumer) {
      candidateClassBlockReason = `QI07/R08 policy block: "${candidate.indexId}" (${effectiveModelClass ?? 'unclassified'}) cannot emit under "consumer" tier while empiricalStatus="not_validated" without eligible Classes 1-3 + consumerDisclosureVerified=true.`;
    }
  } else if (
    candidate.weightingPolicyId === 'W06' &&
    !evalOptions.calibrationEvidenceVerified
  ) {
    candidateClassBlockReason =
      'QI07/R08 policy block: W06 empirically calibrated weighting is fail-closed blocked without a validated calibrationEvidenceId dataset.';
  }

  const failedUsageEval =
    (indexUsageEval && !indexUsageEval.eligible ? indexUsageEval : null) ??
    (!usageEval.eligible ? usageEval : null) ??
    (normUsageEval && !normUsageEval.eligible ? normUsageEval : null) ??
    (weightUsageEval && !weightUsageEval.eligible ? weightUsageEval : null);

  const blockMsg = candidateClassBlockReason ?? failedUsageEval?.reason ?? null;

  if (blockMsg) {
    violations.push(
      makeViolation({
        invariantId: 'QI07',
        severity: 'blocking',
        code: 'g09_usage_policy_blocked',
        message: blockMsg,
        entityId: candidate.entityRef.id,
        dimensionId: candidate.dimensionId,
        indexId: candidate.indexId,
        evidenceIds: candidate.evidenceIds,
      })
    );
    g09Result = {
      gateId: 'G09',
      gateName: 'Policy Usage Tier Check',
      passed: false,
      action: 'block',
      reasonCode: 'g09_usage_policy_blocked',
      message: blockMsg,
      affectedEvidenceIds: [],
      taintFlags: ['usage_tier_blocked'],
    };
  } else {
    g09Result = {
      gateId: 'G09',
      gateName: 'Policy Usage Tier Check',
      passed: true,
      action: 'pass',
      reasonCode: 'g09_usage_policy_permitted',
      message: indexUsageEval?.reason ?? usageEval.reason,
      affectedEvidenceIds: [],
      taintFlags: [],
    };
  }
  gateResults.push(g09Result);

  // Push G10 result at index 9 (keeping G01..G10 ordered)
  gateResults.push({
    gateId: 'G10',
    gateName: 'Registry Verification Check',
    passed: g10Passed,
    action: g10Passed ? 'pass' : 'block',
    reasonCode: g10Code,
    message: g10Msg,
    affectedEvidenceIds: [],
    taintFlags: g10Passed ? [] : ['unregistered_method_or_rule'],
  });

  const blockingGates: Q01GateId[] = gateResults
    .filter((g) => !g.passed)
    .map((g) => g.gateId);
  const overallEligible = blockingGates.length === 0;

  let resultingMeasurementState: Q01MeasurementState = 'measured';
  if (blockingGates.includes('G03')) {
    resultingMeasurementState = 'not_applicable';
  } else if (candidate.rawNumericPresent === false || candidate.evidenceIds.length === 0) {
    resultingMeasurementState = 'missing';
  } else if (i01ResultState === 'indeterminate' && blockingGates.every((g) => g === 'G08')) {
    resultingMeasurementState = 'indeterminate';
  } else if (!overallEligible) {
    resultingMeasurementState = 'excluded';
  } else if (trustCeiling === 'provisional') {
    resultingMeasurementState = 'provisional';
  }

  const acceptedEvidenceIds = overallEligible
    ? candidate.evidenceIds.filter((id) => !excludedEvidenceSet.has(id))
    : [];
  const excludedEvidenceIds = candidate.evidenceIds.filter(
    (id) => !acceptedEvidenceIds.includes(id)
  );

  for (const g of gateResults) {
    for (const tf of g.taintFlags) taintFlags.add(tf);
  }

  const audit: Q01GatingAuditRecord = {
    auditId: buildQ01DeterministicRecordId('qgate', [
      candidate.indexId,
      candidate.dimensionId,
      candidate.indicatorKey,
      candidate.entityRef.id,
      candidate.usagePolicyTier,
    ]),
    indexId: candidate.indexId,
    dimensionId: candidate.dimensionId,
    indicatorKey: candidate.indicatorKey,
    entityId: candidate.entityRef.id,
    subjectName: candidate.subjectName,
    targetProperty: candidate.targetProperty,
    overallEligible,
    resultingMeasurementState,
    trustCeiling,
    gateResults,
    blockingGates,
    taintFlags: Array.from(taintFlags),
    acceptedEvidenceIds,
    excludedEvidenceIds,
    empiricalStatus: 'not_validated',
  };

  return { audit, violations };
}

export function assertQ01GateInputsRegistered(params: {
  normalizationMethodId: string;
  aggregationMethodId: string;
  weightingPolicyId?: string | null;
  ruleId?: string | null;
  indexId?: string | null;
}): void {
  if (params.normalizationMethodId === 'k05_three_valued_qualification') {
    assertQ01MethodOrRuleRegistered('k05_three_valued_qualification');
  } else {
    assertQ01NormalizationMethodRegistered(params.normalizationMethodId);
  }
  assertQ01AggregationMethodRegistered(params.aggregationMethodId);
  if (params.weightingPolicyId) {
    assertQ01WeightingPolicyRegistered(params.weightingPolicyId);
  }
  if (params.ruleId) {
    assertQ01MethodOrRuleRegistered(params.ruleId);
  }
  if (params.indexId) {
    assertQ01IndexDefinitionRegistered(params.indexId);
  }
}

export function validateQ01DimensionHomogeneity(dim: Q01DimensionDefinition): void {
  assertCompensatoryPropertiesHomogeneous(dim.dimensionId, dim.property, dim.indicatorSpecs);
}

export function evaluateThreeValuedQualification(
  rawValue: ThreeValuedLogicValue | boolean | string | null | undefined
): {
  modelId: 'k05_three_valued_qualification';
  valid: boolean;
  value: number | null;
  measurementState: Q01MeasurementState;
  qualitativeClass: string | null;
  formulaTrace: string;
  reason: string;
} {
  const res = evaluateRuleMathModel('k05_three_valued_qualification', rawValue, {});
  const outState =
    res.r07Output?.q01NormalizedOutput?.measurementState === 'indeterminate'
      ? 'indeterminate'
      : res.valid
      ? 'measured'
      : 'excluded';
  return {
    modelId: 'k05_three_valued_qualification',
    valid: res.valid,
    value: res.normalizedValue,
    measurementState: outState,
    qualitativeClass: res.qualitativeClass,
    formulaTrace: res.formulaTrace,
    reason: res.reason,
  };
}

// ============================================================================
// 3. 5-Class Evidence Independence & Overlap Adapter (Wraps lineage.ts & phiPreparation.ts)
// ============================================================================

const SHADBALA_OVERLAP_CODES = new Set<string>([
  'SHADBALA_MAJOR_SIX_BALA',
  'SHADBALA_SUBCOMPONENT_BUCKET',
  'CANONICAL_SHADBALA_STRENGTH',
  'CANONICAL_SHADBALA_FAMILY',
  'ISHTA_KASHTA_PHALA',
  'CANONICAL_ISHTA_KASHTA_PHALA',
]);

const ASHTAKAVARGA_OVERLAP_CODES = new Set<string>([
  'ASHTAKAVARGA_BHINNA_BAV',
  'ASHTAKAVARGA_PRASTARA',
  'ASHTAKAVARGA_SHODHANA_PINDA',
]);

const BHAVABALA_OVERLAP_CODES = new Set<string>([
  'BHAVABALA_HOUSE_STRENGTH',
  'CANONICAL_BHAVABALA_STRENGTH',
  'CANONICAL_BHAVABALA_COMPONENT',
]);

function pickOverlapPrimary(items: CanonicalEvidenceObject[]): CanonicalEvidenceObject {
  const rank = (item: CanonicalEvidenceObject): number => {
    const role = item.measurements.find((m) => m.metric === 'selection_source_role')?.value;
    if (item.observation.code === 'CANONICAL_SHADBALA_STRENGTH') {
      return role === 'selected_analytical_input' ? 115 : 105;
    }
    if (item.observation.code === 'SHADBALA_MAJOR_SIX_BALA') return 100;
    if (item.observation.code === 'ASHTAKAVARGA_BHINNA_BAV') return 95;
    if (item.observation.code === 'CANONICAL_BHAVABALA_STRENGTH') return 92;
    if (item.observation.code === 'BHAVABALA_HOUSE_STRENGTH') return 88;
    if (item.observation.code === 'VIMSHOPAKA_BALA_SCHEME') {
      const scheme = String(
        item.measurements.find((m) => m.metric === 'scheme')?.value ?? ''
      ).toLowerCase();
      return scheme.includes('shodashvarga') ? 85 : 65;
    }
    if (item.observation.code === 'ISHTA_KASHTA_PHALA') return 60;
    if (item.observation.code === 'CANONICAL_ISHTA_KASHTA_PHALA') return 58;
    if (item.observation.code === 'ASHTAKAVARGA_PRASTARA') return 40;
    if (item.observation.code === 'ASHTAKAVARGA_SHODHANA_PINDA') return 30;
    if (item.observation.code === 'CANONICAL_SHADBALA_FAMILY') return 22;
    if (item.observation.code === 'SHADBALA_SUBCOMPONENT_BUCKET') return 20;
    return 10;
  };
  return [...items].sort((a, b) => rank(b) - rank(a) || a.evidenceId.localeCompare(b.evidenceId))[0];
}

function classifyOverlapGroupCategory(
  codes: string[]
): Q01OverlapGroupResolution['category'] {
  if (codes.some((c) => SHADBALA_OVERLAP_CODES.has(c))) {
    return 'shadbala_aggregate_vs_subcomponents';
  }
  if (codes.some((c) => ASHTAKAVARGA_OVERLAP_CODES.has(c))) {
    return 'ashtakavarga_prastara_vs_bav';
  }
  if (codes.some((c) => c === 'VIMSHOPAKA_BALA_SCHEME')) {
    return 'vimshopaka_multi_scheme';
  }
  if (codes.some((c) => BHAVABALA_OVERLAP_CODES.has(c))) {
    return 'bhavabala_canonical_vs_provider';
  }
  return 'other_partial_overlap';
}

function detectImplicitOverlapCategory(
  a: CanonicalEvidenceObject,
  b: CanonicalEvidenceObject
): Q01OverlapGroupResolution['category'] | null {
  if (a.subject.id !== b.subject.id || a.frame !== b.frame) return null;
  if (
    SHADBALA_OVERLAP_CODES.has(a.observation.code) &&
    SHADBALA_OVERLAP_CODES.has(b.observation.code)
  ) {
    return 'shadbala_aggregate_vs_subcomponents';
  }
  if (
    ASHTAKAVARGA_OVERLAP_CODES.has(a.observation.code) &&
    ASHTAKAVARGA_OVERLAP_CODES.has(b.observation.code)
  ) {
    return 'ashtakavarga_prastara_vs_bav';
  }
  if (
    a.observation.code === 'VIMSHOPAKA_BALA_SCHEME' &&
    b.observation.code === 'VIMSHOPAKA_BALA_SCHEME'
  ) {
    return 'vimshopaka_multi_scheme';
  }
  if (
    BHAVABALA_OVERLAP_CODES.has(a.observation.code) &&
    BHAVABALA_OVERLAP_CODES.has(b.observation.code)
  ) {
    return 'bhavabala_canonical_vs_provider';
  }
  return null;
}

export interface EvaluateQ01IndependenceParams {
  k01Repo: AnalyticalEvidenceRepository;
  evidenceIds: string[];
  entityId: string;
  indexId: string;
  dimensionId: string;
  includePairClassifications?: boolean;
}

export function evaluateQ01EvidenceIndependence(
  params: EvaluateQ01IndependenceParams
): Q01IndependenceAuditRecord {
  const {
    k01Repo,
    evidenceIds,
    entityId,
    indexId,
    dimensionId,
    includePairClassifications = true,
  } = params;
  const uniqueIds = Array.from(new Set(evidenceIds));

  const repoCache = getK01RepoCache(k01Repo);
  const allEvidenceMap = repoCache.allEvidenceMap;

  const items = uniqueIds
    .map((id) => allEvidenceMap.get(id))
    .filter((ev): ev is CanonicalEvidenceObject => Boolean(ev));

  let relationByPair = repoCache.relationByPair;
  const canReusePrecomputedOverlaps =
    repoCache.overlapLen > 0 &&
    items.every((item) => repoCache.natalEvidenceIdSet.has(item.evidenceId));

  if (!canReusePrecomputedOverlaps) {
    const subsetRelations = analyzeEvidenceOverlaps(items, k01Repo.lineageGraph.edges);
    if (subsetRelations.length > 0) {
      const merged = new Map(relationByPair);
      for (const rel of subsetRelations) {
        const [a, b] =
          rel.evidenceIdA < rel.evidenceIdB
            ? [rel.evidenceIdA, rel.evidenceIdB]
            : [rel.evidenceIdB, rel.evidenceIdA];
        const key = `${a}::${b}`;
        if (!merged.has(key)) {
          merged.set(key, rel);
        }
      }
      relationByPair = merged;
    }
  }

  const pairClassifications: Q01IndependencePairClassification[] = [];
  const countsByClass: Record<Q01IndependenceClass, number> = {
    independent: 0,
    shared_upstream_dependency: 0,
    partial_mathematical_overlap: 0,
    exact_duplicate: 0,
    distinct_analytical_significance: 0,
  };

  // Union-find / connected components for partial_mathematical_overlap & exact_duplicate grouping
  const partialAdj = new Map<string, Set<string>>();
  const exactDupDropSet = new Set<string>();
  const preservedDistinctSet = new Set<string>();

  const addPartialEdge = (idA: string, idB: string) => {
    if (!partialAdj.has(idA)) partialAdj.set(idA, new Set());
    if (!partialAdj.has(idB)) partialAdj.set(idB, new Set());
    partialAdj.get(idA)!.add(idB);
    partialAdj.get(idB)!.add(idA);
  };

  const pairIdCache = repoCache.pairIdCache;

  for (let i = 0; i < items.length; i += 1) {
    const itemA = items[i];
    for (let j = i + 1; j < items.length; j += 1) {
      const itemB = items[j];
      const [idA, idB] =
        itemA.evidenceId < itemB.evidenceId
          ? [itemA.evidenceId, itemB.evidenceId]
          : [itemB.evidenceId, itemA.evidenceId];
      const pairKey = `${idA}::${idB}`;
      const existingRel = relationByPair.get(pairKey);
      const implicitCat = detectImplicitOverlapCategory(itemA, itemB);

      let indClass: Q01IndependenceClass;
      let sharedUpstreamIds: string[] = [];
      let sharedMetrics: string[] = [];
      let rationale: string;

      if (existingRel?.overlapType === 'exact_duplicate') {
        indClass = 'exact_duplicate';
        sharedUpstreamIds = existingRel.sharedUpstreamIds;
        sharedMetrics = existingRel.sharedMetrics;
        rationale = existingRel.rationale;
        // Deterministically keep lexicographically earlier ID, drop duplicate
        exactDupDropSet.add(idB);
      } else if (
        existingRel?.overlapType === 'partial_mathematical_overlap' ||
        implicitCat !== null
      ) {
        indClass = 'partial_mathematical_overlap';
        sharedUpstreamIds = existingRel?.sharedUpstreamIds ?? [];
        sharedMetrics = existingRel?.sharedMetrics ?? (implicitCat ? [implicitCat] : []);
        rationale =
          existingRel?.rationale ??
          `Detected partial mathematical overlap (${implicitCat}); deduplicating secondary sibling to prevent double-counting.`;
        addPartialEdge(idA, idB);
      } else if (existingRel?.overlapType === 'distinct_analytical_significance') {
        indClass = 'distinct_analytical_significance';
        sharedUpstreamIds = existingRel.sharedUpstreamIds;
        sharedMetrics = existingRel.sharedMetrics;
        rationale = existingRel.rationale;
        preservedDistinctSet.add(idA);
        preservedDistinctSet.add(idB);
      } else if (existingRel?.overlapType === 'shared_upstream_dependency') {
        indClass = 'shared_upstream_dependency';
        sharedUpstreamIds = existingRel.sharedUpstreamIds;
        sharedMetrics = existingRel.sharedMetrics;
        rationale = existingRel.rationale;
      } else {
        indClass = 'independent';
        rationale =
          'No exact duplication, shared mathematical component, or non-trivial upstream overlap detected.';
      }

      countsByClass[indClass] += 1;
      if (includePairClassifications) {
        let pairId = pairIdCache.get(pairKey);
        if (!pairId) {
          pairId = `qpair_${sha256Hex(pairKey).slice(0, 20)}`;
          pairIdCache.set(pairKey, pairId);
        }
        pairClassifications.push({
          pairId,
          evidenceIdA: idA,
          evidenceIdB: idB,
          independenceClass: indClass,
          doubleCountingRisk:
            indClass === 'exact_duplicate' || indClass === 'partial_mathematical_overlap',
          distinctAnalyticalLensPreserved: indClass === 'distinct_analytical_significance',
          sharedUpstreamIds,
          sharedMetrics,
          rationale,
        });
      }
    }
  }

  // Resolve connected components of partial_mathematical_overlap
  const visited = new Set<string>();
  const overlapGroups: Q01OverlapGroupResolution[] = [];
  const partialDropSet = new Set<string>();

  for (const id of partialAdj.keys()) {
    if (visited.has(id)) continue;
    const compIds: string[] = [];
    const queue = [id];
    visited.add(id);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      compIds.push(cur);
      for (const nxt of partialAdj.get(cur) ?? []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    const compItems = compIds
      .map((cid) => allEvidenceMap.get(cid))
      .filter((x): x is CanonicalEvidenceObject => Boolean(x));
    if (compItems.length < 2) continue;

    const primary = pickOverlapPrimary(compItems);
    const excluded = compItems
      .filter((x) => x.evidenceId !== primary.evidenceId)
      .map((x) => x.evidenceId)
      .sort((a, b) => a.localeCompare(b));
    for (const exId of excluded) partialDropSet.add(exId);

    const category = classifyOverlapGroupCategory(compItems.map((x) => x.observation.code));
    overlapGroups.push({
      overlapGroupId: `qov_${sha256Hex(compIds.sort().join('|')).slice(0, 20)}`,
      category,
      primaryEvidenceId: primary.evidenceId,
      excludedSiblingEvidenceIds: excluded,
      rationale: `Selected "${primary.observation.code}" (${primary.evidenceId}) as primary representative; excluded ${excluded.length} overlapping sibling(s) from double-counting.`,
    });
  }

  const excludedDoubleCountIds = uniqueIds.filter(
    (id) => exactDupDropSet.has(id) || partialDropSet.has(id)
  );
  const acceptedEvidenceIds = uniqueIds.filter(
    (id) => !exactDupDropSet.has(id) && !partialDropSet.has(id)
  );

  return {
    auditId: buildQ01DeterministicRecordId('qind', [
      indexId,
      dimensionId,
      entityId,
      uniqueIds.join(','),
    ]),
    entityId,
    indexId,
    dimensionId,
    candidateEvidenceIds: uniqueIds,
    acceptedEvidenceIds,
    excludedDoubleCountIds,
    preservedDistinctLensIds: Array.from(preservedDistinctSet).sort((a, b) =>
      a.localeCompare(b)
    ),
    pairClassifications,
    overlapGroups,
    countsByClass,
    doubleCountingBlockedCount: excludedDoubleCountIds.length,
    empiricalStatus: 'not_validated',
  };
}

// ============================================================================
// 4. K05 PML Interaction-Aware Modification Transition Adapter
// ============================================================================

export interface AdaptK05TransitionsParams {
  k05Interaction: AnalyticalKernelK05InteractionResult;
  entityId?: string | null;
  targetProperty?: InteractionTargetProperty | null;
  /**
   * Optional candidate modifiers (e.g. from downstream caller) that must be
   * rejected if already applied in K05 PML (idempotency / no double-application).
   */
  externalModifierCandidates?: ReadonlyArray<{
    modificationId?: string;
    targetEntityId: string;
    targetProperty: InteractionTargetProperty;
    ruleId: string;
    executionOrder: number;
  }>;
}

function classifyTransitionSeparation(
  mechanisms: K05MechanismId[],
  independentCompensation: string[]
): {
  separationFlag: Q01TransitionSeparationFlag;
  isI05Cancellation: boolean;
  isI06Compensation: boolean;
} {
  const hasI05 = mechanisms.includes('I05');
  const hasI06 = mechanisms.includes('I06') || independentCompensation.length > 0;
  const hasI04 = mechanisms.includes('I04');
  const hasI08 = mechanisms.includes('I08');
  const hasI03 = mechanisms.includes('I03');
  const hasI07 = mechanisms.includes('I07');

  const activeFlags: Q01TransitionSeparationFlag[] = [];
  if (hasI05) activeFlags.push('I05_cancellation');
  if (hasI06) activeFlags.push('I06_independent_compensation');
  if (hasI04) activeFlags.push('I04_attenuation');
  if (hasI08) activeFlags.push('I08_limitation_cap');
  if (hasI03) activeFlags.push('I03_reinforcement');
  if (hasI07) activeFlags.push('I07_transformation');

  if (activeFlags.length === 0) {
    return {
      separationFlag: 'unmodified',
      isI05Cancellation: false,
      isI06Compensation: false,
    };
  }
  if (activeFlags.length === 1) {
    return {
      separationFlag: activeFlags[0],
      isI05Cancellation: hasI05,
      isI06Compensation: hasI06,
    };
  }
  return {
    separationFlag: hasI05 && !hasI06
      ? 'I05_cancellation'
      : hasI06 && !hasI05
      ? 'I06_independent_compensation'
      : 'mixed_mechanisms',
    isI05Cancellation: hasI05,
    isI06Compensation: hasI06,
  };
}

export function adaptK05TransitionsForQ01(
  params: AdaptK05TransitionsParams
): Q01TransitionAuditRecord[] {
  const {
    k05Interaction,
    entityId = null,
    targetProperty = null,
    externalModifierCandidates = [],
  } = params;

  const grouped = new Map<string, PMLModificationRecord[]>();
  const seenOrderKeys = new Set<string>();
  const seenModIds = new Set<string>();
  const doubleApplyCountByGroup = new Map<string, number>();

  const sortedEntries = [...k05Interaction.pml.entries].sort(
    (a, b) =>
      a.targetEntity.id.localeCompare(b.targetEntity.id) ||
      a.targetProperty.localeCompare(b.targetProperty) ||
      a.executionOrder - b.executionOrder ||
      a.modificationId.localeCompare(b.modificationId)
  );

  for (const mod of sortedEntries) {
    if (entityId && mod.targetEntity.id !== entityId) continue;
    if (targetProperty && mod.targetProperty !== targetProperty) continue;

    const groupKey = `${mod.targetEntity.id}::${mod.targetProperty}`;
    const orderKey = `${mod.targetEntity.id}|${mod.targetProperty}|${mod.ruleRef.ruleId}|${mod.executionOrder}`;

    if (seenOrderKeys.has(orderKey) || seenModIds.has(mod.modificationId)) {
      doubleApplyCountByGroup.set(
        groupKey,
        (doubleApplyCountByGroup.get(groupKey) ?? 0) + 1
      );
      continue;
    }

    seenOrderKeys.add(orderKey);
    seenModIds.add(mod.modificationId);
    const list = grouped.get(groupKey) ?? [];
    list.push(mod);
    grouped.set(groupKey, list);
  }

  // Check external candidates against already-resolved K05 order keys so modifiers are never double-applied
  for (const ext of externalModifierCandidates) {
    const groupKey = `${ext.targetEntityId}::${ext.targetProperty}`;
    const orderKey = `${ext.targetEntityId}|${ext.targetProperty}|${ext.ruleId}|${ext.executionOrder}`;
    if (
      seenOrderKeys.has(orderKey) ||
      (ext.modificationId && seenModIds.has(ext.modificationId))
    ) {
      doubleApplyCountByGroup.set(
        groupKey,
        (doubleApplyCountByGroup.get(groupKey) ?? 0) + 1
      );
    }
  }

  const records: Q01TransitionAuditRecord[] = [];

  for (const [groupKey, mods] of grouped.entries()) {
    const first = mods[0];
    const last = mods[mods.length - 1];
    const entTransition = k05Interaction.stateTransitions.byEntityId[first.targetEntity.id];
    const baselineSnap = entTransition?.originalState.properties[first.targetProperty] ?? first.originalState;
    const resultingSnap = entTransition?.resultingState[first.targetProperty] ?? last.resultingState;

    const mechanisms = Array.from(new Set(mods.map((m) => m.mechanism)));
    const independentCompensation = Array.from(
      new Set([
        ...mods
          .filter((m) => m.mechanism === 'I06')
          .flatMap((m) => m.independentSupportOrCompensation),
        ...(entTransition?.modificationHistory
          .filter((m) => m.targetProperty === first.targetProperty && m.mechanism === 'I06')
          .flatMap((m) => m.independentSupportOrCompensation) ?? []),
      ])
    );
    const residualConstraints = Array.from(
      new Set([
        ...mods.flatMap((m) => m.residualState.residualConstraints),
        ...(entTransition?.residualConstraints
          .filter((rc) => rc.targetProperty === first.targetProperty)
          .map((rc) => rc.description) ?? []),
      ])
    );

    const { separationFlag, isI05Cancellation, isI06Compensation } =
      classifyTransitionSeparation(mechanisms, independentCompensation);

    const alreadyAppliedK05OrderKeys = mods.map(
      (m) => `${m.targetEntity.id}|${m.targetProperty}|${m.ruleRef.ruleId}|${m.executionOrder}`
    );

    const doubleApplicationPreventedCount = doubleApplyCountByGroup.get(groupKey) ?? 0;

    const appliedModifiers: Q01AppliedModifierTrace[] = mods.map((m) => ({
      modificationId: m.modificationId,
      ruleId: m.ruleRef.ruleId,
      ruleVersion: m.ruleRef.version,
      mechanism: m.mechanism,
      executionOrder: m.executionOrder,
      operationClass: m.appliedModification.operationClass,
      inputDependencyMode: m.appliedModification.inputDependencyMode,
      summary: m.appliedModification.summary,
      deltaDescription: m.appliedModification.deltaDescription,
      categoricalOutcome: m.appliedModification.categoricalOutcome,
      alreadyResolvedInK05: true,
      reapplicationBlocked: true,
    }));

    let trustCeiling: PropagatedTrustLevel = baselineSnap.trustCeiling;
    for (const m of mods) {
      trustCeiling = worstTrust(trustCeiling, m.verification.trustCeiling);
    }

    records.push({
      transitionId: buildQ01DeterministicRecordId('qtrn', [
        first.targetEntity.id,
        first.targetProperty,
        alreadyAppliedK05OrderKeys.join(','),
      ]),
      entityId: first.targetEntity.id,
      entityRef: first.targetEntity,
      targetProperty: first.targetProperty,
      q01Property: INTERACTION_TARGET_TO_Q01_PROPERTY[first.targetProperty] ?? null,
      originalValue: baselineSnap.numericValue,
      originalStatus: baselineSnap.status,
      originalQualitativeClass: baselineSnap.qualitativeClass,
      appliedModifiers,
      modifiedValue: resultingSnap.numericValue,
      modifiedStatus: resultingSnap.status,
      modifiedQualitativeClass: resultingSnap.qualitativeClass,
      residualConstraints,
      residualStatus: last.residualState.residualStatus ?? 'none',
      independentCompensation,
      separationFlag,
      isI05Cancellation,
      isI06Compensation,
      alreadyAppliedK05OrderKeys,
      doubleApplicationPreventedCount,
      trustCeiling,
      empiricalStatus: 'not_validated',
    });
  }

  return records;
}
