/**
 * CosmicCouncil Proprietary Analytical Intelligence Kernel — K10 REFINE Engine & Pipeline Entry
 *
 * Implements the intellectual REFINE state machine (Phase P1 / Batch A.1 / DEV09):
 *   1. Evidence Verification (`R09_VERIFY_PROVENANCE_AND_LINEAGE`)
 *   2. K01-Rooted Lineage Deduplication Audit (`R09_DEDUP_K01_ROOT_LINEAGE`)
 *   3. Proposition & Prerequisite Alignment (`R09_ALIGN_PROPOSITION_AND_PREREQUISITES`)
 *   4. K03 Contextual Authority Reassessment (`R09_REASSESS_CONTEXTUAL_AUTHORITY_K03`)
 *   5. K08 Functional Deliverability Reconstruction (`R09_RECONSTRUCT_FUNCTIONAL_DELIVERABILITY_K08`)
 *   6. Counter-Analysis Disconfirming Challenge (`R09_COUNTER_ANALYSIS_DISCONFIRMING_CHALLENGE`)
 *   7. K07 Conflict Adjudication & Preservation (`R09_ADJUDICATE_CONFLICT_PRESERVATION_K07`)
 *   8. Temporal Scope Boundary & T08 Hook (`R09_TEMPORAL_EXTENSION_BOUNDARY_GUARD`)
 *   9. Q08 Sensitivity & Missing/Provisional Limitation (`R09_LIMIT_SENSITIVITY_AND_BOUNDED_GAPS_Q08`)
 *  10. Non-Summary Intellectual Verdict Synthesis & Overturn Gate (`R09_SYNTHESISE_REFINE_VERDICT`)
 *
 * REFINE does NOT merely summarize investigator prose — it genuinely challenges initial hypotheses,
 * weakens overclaimed propositions, overturns unsupported claims, and raises bounded follow-up gaps.
 *
 * Pure TypeScript / Web-standard implementation (ZERO `node:*` built-ins; Cloudflare Workers safe).
 * ZERO LLM calls, ZERO live/paid API calls, ZERO DB writes, ZERO mutation of upstream bundles.
 */

import { sha256Hex } from './lineage';
import {
  adjudicateContradictionsForProposition,
  auditEvidenceLineageAndDeduplicate,
  buildEvidenceSufficiencyLedger,
  buildHypothesesForProposition,
  buildPrerequisiteNodesForProposition,
  compareAuthorityRank,
  gatherFindingsForProposition,
  pickHighestAuthority,
  resolveFindingAuthority,
  runCounterAnalysisEngine,
  synthesizeDefaultNatalPropositions,
} from './k10AdjudicationEngine';
import {
  K10_ENGINE_VERSION,
  K10_SCHEMA_VERSION,
  R09_ADJUDICATION_REGISTRY_VERSION,
  type EvaluateK10AdjudicationInput,
  type K10AdjudicatedVerdict,
  type K10AdjudicationBundle,
  type K10FollowUpGapRequest,
  type K10Proposition,
  type K10PropositionAdjudicationResult,
  type K10RefineOperationAuditEntry,
  type K10RefineVerdict,
  type K10TemporalAdjudicationExtensionResult,
} from './k10Types';
import type { Q08DependabilityClass, Q08RobustCoreBucketId } from './q08Types';
import { assertRegisteredR09Rule, getR09RegistrySnapshot } from './r09AdjudicationRegistry';

function computeUpstreamImmutableDigest(input: EvaluateK10AdjudicationInput): string {
  return sha256Hex(
    JSON.stringify({
      sourceInputFingerprint: input.k01ToK07.sourceInputFingerprint,
      natalEvidenceCount: input.k01ToK07.k01Repository.natalEvidence.length,
      cearCount: input.k01ToK07.k03Authority.cearRecords.length,
      k05PmlCount: input.k01ToK07.k05Interaction.pml.entries.length,
      k06FindingsCount: input.k01ToK07.k06Structural.findings.length,
      k07CirsCount: input.k01ToK07.k07Conflict.cirRecords.length,
      k08CoreHash: input.k08Deliverability.k08CoreHash,
      q08CacheHash: input.q07q08.cacheIdentityHash,
    })
  );
}

const VERDICT_SEVERITY_ORDER: Readonly<Record<K10AdjudicatedVerdict, number>> = {
  established: 5,
  conditional: 4,
  constrained: 3,
  contested: 2,
  insufficient_evidence: 1,
  unsupported: 0,
};

function weakenVerdict(
  current: K10AdjudicatedVerdict,
  candidateFloor: K10AdjudicatedVerdict
): K10AdjudicatedVerdict {
  return VERDICT_SEVERITY_ORDER[candidateFloor] < VERDICT_SEVERITY_ORDER[current]
    ? candidateFloor
    : current;
}

function buildBoundedFollowUpGaps(params: {
  proposition: K10Proposition;
  missingInputs: readonly string[];
  hasBoundaryExposure: boolean;
  hasUnresolvedContradiction: boolean;
  hasMissingShadbalaOrD9: boolean;
  maxGaps: number;
}): K10FollowUpGapRequest[] {
  const gaps: K10FollowUpGapRequest[] = [];
  const subj = params.proposition.targetSubjects.length > 0
    ? [...params.proposition.targetSubjects]
    : ['Ascendant'];

  if (params.hasMissingShadbalaOrD9 || params.missingInputs.length > 0) {
    gaps.push({
      gapId: `gap_${sha256Hex(`${params.proposition.propositionId}|missing`).slice(0, 16)}`,
      propositionId: params.proposition.propositionId,
      gapKind: params.missingInputs.some((m) => m.toLowerCase().includes('d9') || m.toLowerCase().includes('varga'))
        ? 'missing_divisional_chart'
        : 'missing_quantitative_strength',
      targetSubjects: subj,
      recommendedToolOrData: 'AT02_quantitative_or_varga_verification',
      priority: 'high',
      rationale:
        params.missingInputs[0] ??
        'Quantitative strength or divisional chart input is unavailable/provisional; fetch or mark conditional.',
    });
  }

  if (params.hasBoundaryExposure) {
    gaps.push({
      gapId: `gap_${sha256Hex(`${params.proposition.propositionId}|boundary`).slice(0, 16)}`,
      propositionId: params.proposition.propositionId,
      gapKind: 'birth_time_boundary_ambiguity',
      targetSubjects: subj,
      recommendedToolOrData: 'AT06_Q08_birth_time_sensitivity_check',
      priority: 'high',
      rationale: 'Target Ascendant or planet is within boundary_exposed tolerance; test birth-time interval.',
    });
  }

  if (params.hasUnresolvedContradiction) {
    gaps.push({
      gapId: `gap_${sha256Hex(`${params.proposition.propositionId}|conflict`).slice(0, 16)}`,
      propositionId: params.proposition.propositionId,
      gapKind: 'unresolved_contradiction_probe',
      targetSubjects: subj,
      recommendedToolOrData: 'AT05_K07_conflict_and_dispositor_probe',
      priority: 'medium',
      rationale: 'Comparable-authority evidence supports opposing conclusions; inspect dispositor & KP sub-lord.',
    });
  }

  if (params.proposition.temporalExtensionSlot?.targetDateIso && gaps.length < params.maxGaps) {
    gaps.push({
      gapId: `gap_${sha256Hex(`${params.proposition.propositionId}|temporal`).slice(0, 16)}`,
      propositionId: params.proposition.propositionId,
      gapKind: 'temporal_ephemeris_needed',
      targetSubjects: subj,
      recommendedToolOrData: 'T08_temporal_adjudication_runtime',
      priority: 'medium',
      rationale: 'Temporal proposition requires T08 transit ephemeris and bitemporal snapshot resolution.',
    });
  }

  return gaps.slice(0, Math.max(0, params.maxGaps));
}

function adjudicateSingleProposition(params: {
  proposition: K10Proposition;
  input: EvaluateK10AdjudicationInput;
  executedRules: Set<string>;
}): K10PropositionAdjudicationResult {
  const { proposition, input, executedRules } = params;
  const { k01ToK07, k08Deliverability, q07q08, temporalContext } = input;
  const trackRule = (ruleId: string): string => {
    assertRegisteredR09Rule(ruleId);
    executedRules.add(ruleId);
    return ruleId;
  };

  const auditTrail: K10RefineOperationAuditEntry[] = [];
  let state: K10AdjudicatedVerdict = proposition.initialProposedVerdict;
  let stepOrder = 0;

  const pushAudit = (
    responsibility: K10RefineOperationAuditEntry['responsibility'],
    operation: K10RefineOperationAuditEntry['operation'],
    ruleId: string,
    inputsInspectedCount: number,
    nextState: K10AdjudicatedVerdict,
    outcomeSummary: string,
    affectedFindingIds: string[] = []
  ) => {
    stepOrder += 1;
    auditTrail.push({
      stepOrder,
      responsibility,
      operation,
      ruleId,
      inputsInspectedCount,
      stateBefore: state,
      stateAfter: nextState,
      outcomeSummary,
      affectedFindingIds,
    });
    state = nextState;
  };

  // Stage 1: Evidence Verification
  const r1 = trackRule('R09_VERIFY_PROVENANCE_AND_LINEAGE');
  const hypotheses = buildHypothesesForProposition({
    proposition,
    externalHypotheses: input.externalHypotheses,
  });
  const rawFindings = gatherFindingsForProposition({
    proposition,
    k01ToK07,
    k08Deliverability,
    externalFindings: input.externalFindings,
  });
  const missingFindings = rawFindings.filter(
    (f) => f.outputCategory === 'missing_or_blocked_measurement' || f.trustCeiling === 'blocked'
  );
  const provisionalFindings = rawFindings.filter(
    (f) => f.isProvisional || f.trustCeiling === 'provisional'
  );
  const s1Next =
    rawFindings.length === 0 || (missingFindings.length > 0 && missingFindings.length === rawFindings.length)
      ? 'insufficient_evidence'
      : missingFindings.length > 0
      ? weakenVerdict(state, 'conditional')
      : state;
  pushAudit(
    'evidence_verification',
    'verify',
    r1,
    rawFindings.length,
    s1Next,
    `Verified ${rawFindings.length} finding(s): ${missingFindings.length} missing/blocked, ${provisionalFindings.length} provisional.`,
    missingFindings.map((f) => f.id)
  );

  // Stage 2: K01-Rooted Lineage Deduplication
  const r2 = trackRule('R09_DEDUP_K01_ROOT_LINEAGE');
  const lineageDedupAudit = auditEvidenceLineageAndDeduplicate({
    proposition,
    findings: rawFindings,
    k01ToK07,
  });
  const collapsedIds = Object.entries(lineageDedupAudit.findingDispositions)
    .filter(([, disp]) => disp === 'collapsed_derived_duplicate' || disp === 'partial_overlap_capped')
    .map(([id]) => id);
  const s2Next =
    lineageDedupAudit.independentSupportingUnitCount === 0 &&
    lineageDedupAudit.independentConstrainingUnitCount === 0 &&
    rawFindings.length === 0
      ? 'insufficient_evidence'
      : lineageDedupAudit.collapsedDuplicateCount > 0 &&
        lineageDedupAudit.independentSupportingUnitCount <= 1 &&
        lineageDedupAudit.rawSupportingClaimCount >= 2
      ? weakenVerdict(state, 'conditional')
      : state;
  pushAudit(
    'lineage_audit',
    'deduplicate',
    r2,
    rawFindings.length,
    s2Next,
    lineageDedupAudit.summaryNote,
    collapsedIds
  );

  // Stage 3: Proposition & Prerequisite Alignment
  const r3 = trackRule('R09_ALIGN_PROPOSITION_AND_PREREQUISITES');
  const prerequisiteNodes = buildPrerequisiteNodesForProposition({
    proposition,
    k01ToK07,
    k08Deliverability,
    q07q08,
  });
  const failedMandatory = prerequisiteNodes.filter(
    (p) => p.qualificationStatus === 'failed' && p.role === 'mandatory'
  );
  const s3Next =
    failedMandatory.length > 0
      ? 'unsupported'
      : prerequisiteNodes.some((p) => p.qualificationStatus === 'failed')
      ? weakenVerdict(state, 'constrained')
      : prerequisiteNodes.some((p) => p.qualificationStatus === 'indeterminate' || p.qualificationStatus === 'conditional')
      ? weakenVerdict(state, 'conditional')
      : state;
  pushAudit(
    'proposition_alignment',
    'align',
    r3,
    prerequisiteNodes.length,
    s3Next,
    `Aligned ${prerequisiteNodes.length} prerequisite node(s); failedMandatory=${failedMandatory.length}.`
  );

  // Stage 4: K03 Contextual Authority Reassessment
  const r4 = trackRule('R09_REASSESS_CONTEXTUAL_AUTHORITY_K03');
  const activeFindings = rawFindings.filter(
    (f) => lineageDedupAudit.findingDispositions[f.id] !== 'collapsed_derived_duplicate'
  );
  const supportAuths = activeFindings
    .filter((f) => f.direction === 'supporting')
    .map((f) => resolveFindingAuthority(f, k01ToK07));
  const constrainAuths = activeFindings
    .filter((f) => f.direction === 'constraining')
    .map((f) => resolveFindingAuthority(f, k01ToK07));
  const highestSupportingAuthority = pickHighestAuthority(supportAuths);
  const highestConstrainingAuthority = pickHighestAuthority(constrainAuths);
  const authDiff = compareAuthorityRank(highestSupportingAuthority, highestConstrainingAuthority);
  const s4Next =
    constrainAuths.length > 0 && authDiff <= -2
      ? weakenVerdict(state, 'constrained')
      : supportAuths.length > 0 && highestSupportingAuthority === 'AC4' && state === 'established'
      ? 'conditional'
      : state;
  pushAudit(
    'authority_reassessment',
    'prioritise',
    r4,
    activeFindings.length,
    s4Next,
    `K03 Authority differential: supporting=${highestSupportingAuthority} vs constraining=${highestConstrainingAuthority} (delta=${authDiff}).`
  );

  // Stage 5: K08 Functional Deliverability Reconstruction
  const r5 = trackRule('R09_RECONSTRUCT_FUNCTIONAL_DELIVERABILITY_K08');
  const matchingCdrs = k08Deliverability.configurationDeliverabilityRecords.filter((c) =>
    proposition.targetConfigurationIds.includes(c.configurationEntityId)
  );
  const hasFailedCdr = matchingCdrs.some((c) => c.formationValidity === 'failed');
  const hasIndeterminateCdr = matchingCdrs.some((c) => c.formationValidity === 'indeterminate');
  const hasConstrainedCdr = matchingCdrs.some((c) => c.deliverabilityStatus === 'constrained');
  const s5Next = hasFailedCdr
    ? 'unsupported'
    : hasConstrainedCdr
    ? weakenVerdict(state, 'constrained')
    : hasIndeterminateCdr
    ? weakenVerdict(state, 'conditional')
    : state;
  pushAudit(
    'functional_reconstruction',
    'reconstruct',
    r5,
    matchingCdrs.length,
    s5Next,
    `Reconstructed ${matchingCdrs.length} K08 CDR pathway(s); failed=${String(hasFailedCdr)}, indeterminate=${String(hasIndeterminateCdr)}, constrained=${String(hasConstrainedCdr)}.`
  );

  // Stage 6: Contradiction Adjudication & Preservation (K07)
  const r7 = trackRule('R09_ADJUDICATE_CONFLICT_PRESERVATION_K07');
  const contradictions = adjudicateContradictionsForProposition({
    proposition,
    findings: rawFindings,
    dedupAudit: lineageDedupAudit,
    k01ToK07,
  });

  // Stage 7: Counter-Analysis Disconfirming Challenges
  const r6 = trackRule('R09_COUNTER_ANALYSIS_DISCONFIRMING_CHALLENGE');
  const counterAnalysisChallenges = runCounterAnalysisEngine({
    proposition,
    findings: rawFindings,
    prerequisites: prerequisiteNodes,
    dedupAudit: lineageDedupAudit,
    contradictions,
    k01ToK07,
    k08Deliverability,
    q07q08,
    externalChallengeHook: input.externalChallengeHook,
  });

  let s6Next = state;
  const overturnedFindingRefs: string[] = [];
  const weakenedFindingRefs: string[] = [];

  for (const ch of counterAnalysisChallenges) {
    if (ch.challengeOutcome === 'overturns_primary_claim') {
      overturnedFindingRefs.push(ch.targetClaimOrFindingId);
      if (ch.impactedVerdictFloor) {
        s6Next = weakenVerdict(s6Next, ch.impactedVerdictFloor);
      }
    } else if (
      ch.challengeOutcome === 'downgrades_or_constrains' ||
      ch.challengeOutcome === 'exposes_missing_prerequisite' ||
      ch.challengeOutcome === 'flags_sensitivity_boundary'
    ) {
      weakenedFindingRefs.push(ch.targetClaimOrFindingId);
      if (ch.impactedVerdictFloor) {
        s6Next = weakenVerdict(s6Next, ch.impactedVerdictFloor);
      }
    }
  }
  pushAudit(
    'counter_analysis',
    'challenge',
    r6,
    counterAnalysisChallenges.length,
    s6Next,
    `Executed ${counterAnalysisChallenges.length} counter-analysis challenge(s); overturned=${overturnedFindingRefs.length}, weakened=${weakenedFindingRefs.length}.`,
    overturnedFindingRefs
  );

  // Record K07 Conflict Adjudication step in audit trail
  const unresolvedContradictions = contradictions.filter(
    (c) => c.resolutionOutcome === 'unresolved_active_contradiction'
  );
  const s7Next =
    unresolvedContradictions.length > 0 && VERDICT_SEVERITY_ORDER[state] > VERDICT_SEVERITY_ORDER['contested']
      ? 'contested'
      : state;
  pushAudit(
    'conflict_adjudication',
    'reconcile',
    r7,
    contradictions.length,
    s7Next,
    `Adjudicated ${contradictions.length} K07/K03 conflict(s); unresolved=${unresolvedContradictions.length}; both sides preserved.`,
    contradictions.flatMap((c) => [...c.sideAFindingRefs, ...c.sideBFindingRefs])
  );

  // Stage 8: Temporal Scope Boundary & T08 Hook
  const r8 = trackRule('R09_TEMPORAL_EXTENSION_BOUNDARY_GUARD');
  const effTemporal = proposition.temporalExtensionSlot ?? temporalContext ?? null;
  const temporalExtensionResult: K10TemporalAdjudicationExtensionResult = {
    temporalHookInvoked: Boolean(effTemporal?.targetDateIso),
    temporalScope: effTemporal?.targetDateIso ? 't08_temporal_overlay_attached' : 'natal_invariant_only',
    chronologicalReadinessNote: effTemporal?.targetDateIso
      ? `Target date ${effTemporal.targetDateIso} recorded for T08 without mutating natal K10 verdict.`
      : 'Pure natal adjudication scope (active Dasha/Gochar quarantined).',
    activationReadinessNote: effTemporal?.activeDashaChain?.length
      ? `Active Dasha chain [${effTemporal.activeDashaChain.join(' -> ')}] preserved for T08.`
      : 'No temporal activation applied in natal K10.',
    precisionCeilingNote: effTemporal?.ephemerisPrecisionTier
      ? `Ephemeris precision tier=${effTemporal.ephemerisPrecisionTier}.`
      : 'Natal geometry precision ceiling governed by Q08.',
    bitemporalMetadataPreserved: effTemporal,
  };
  pushAudit(
    'temporal_adjudication',
    'compare',
    r8,
    effTemporal ? 1 : 0,
    state,
    temporalExtensionResult.chronologicalReadinessNote
  );

  // Stage 9: Q08 Sensitivity, Missing/Provisional Limitations & Sufficiency Ledger
  const r9 = trackRule('R09_LIMIT_SENSITIVITY_AND_BOUNDED_GAPS_Q08');
  const sufficiencyLedger = buildEvidenceSufficiencyLedger({
    proposition,
    findings: rawFindings,
    dedupAudit: lineageDedupAudit,
    prerequisites: prerequisiteNodes,
    contradictions,
    challenges: counterAnalysisChallenges,
    k01ToK07,
    q07q08,
  });

  let s9Next = state;
  if (sufficiencyLedger.overallSufficiencyTier === 'insufficient') {
    s9Next = weakenVerdict(s9Next, 'insufficient_evidence');
  } else if (sufficiencyLedger.overallSufficiencyTier === 'contested') {
    s9Next = weakenVerdict(s9Next, 'contested');
  } else if (
    sufficiencyLedger.overallSufficiencyTier === 'conditional_or_partial' &&
    s9Next === 'established'
  ) {
    s9Next = 'conditional';
  }

  const hasBoundaryExposure = q07q08.q08DependabilityAndScenarios.boundarySensitivityMap.entries.some(
    (e) =>
      e.classification === 'boundary_exposed' &&
      (e.subject === 'Ascendant' || proposition.targetSubjects.includes(e.subject as any))
  );
  const hasMissingShadbalaOrD9 = proposition.targetSubjects.some((subj) => {
    const phi = k01ToK07.k02State.phiReadyProjections.find((p) => p.planet === subj);
    return phi ? !phi.shadbalaRupaRatio.available || !phi.d9Reinforcement.d9Sign : false;
  });

  const followUpGapRequests = buildBoundedFollowUpGaps({
    proposition,
    missingInputs: sufficiencyLedger.missingRequiredInputs,
    hasBoundaryExposure,
    hasUnresolvedContradiction: unresolvedContradictions.length > 0,
    hasMissingShadbalaOrD9,
    maxGaps: input.maxFollowUpGapsPerProposition ?? 3,
  });

  pushAudit(
    'conclusion_limitation',
    'limit',
    r9,
    sufficiencyLedger.missingRequiredInputs.length + sufficiencyLedger.provisionalDependencies.length,
    s9Next,
    `Sufficiency tier=${sufficiencyLedger.overallSufficiencyTier}; bounded follow-up gaps=${followUpGapRequests.length}.`
  );

  // Stage 10: Final REFINE Verdict Synthesis
  const r10 = trackRule('R09_SYNTHESISE_REFINE_VERDICT');
  const finalVerdict = state;
  const verdictChangedFromInitial = finalVerdict !== proposition.initialProposedVerdict;
  const verdictChangeDirection: K10RefineVerdict['verdictChangeDirection'] = !verdictChangedFromInitial
    ? 'unchanged'
    : finalVerdict === 'unsupported'
    ? 'overturned_unsupported'
    : finalVerdict === 'insufficient_evidence'
    ? 'downgraded_insufficient_evidence'
    : finalVerdict === 'contested'
    ? 'escalated_contested'
    : VERDICT_SEVERITY_ORDER[finalVerdict] < VERDICT_SEVERITY_ORDER[proposition.initialProposedVerdict]
    ? 'weakened_or_constrained'
    : 'strengthened_after_audit';

  const matchingQ08Props = Object.values(
    q07q08.q08DependabilityAndScenarios.robustNatalCore.allPropositionsById
  ).filter((p) => proposition.targetSubjects.some((s) => p.subjectEntityId.includes(s)));
  const dependabilityCeiling: Q08DependabilityClass | 'unknown' =
    matchingQ08Props[0]?.dependabilityClass ??
    (hasBoundaryExposure ? 'sensitive' : provisionalFindings.length > 0 ? 'conditional' : 'stable');
  const robustCoreBucket: Q08RobustCoreBucketId | 'unmapped' =
    matchingQ08Props[0]?.bucket ?? 'unmapped';

  const limitations = Array.from(
    new Set([
      ...sufficiencyLedger.missingRequiredInputs.map((m) => `Missing/blocked input: ${m}`),
      ...provisionalFindings.map((f) => `Provisional dependency (${f.id}): ${f.observation}`),
      ...rawFindings.flatMap((f) => f.limitations),
      ...(hasBoundaryExposure
        ? ['Q08 boundary_exposed placement or Lagna sensitivity prevents unconditional certainty.']
        : []),
      'Empirical validation status remains not_validated; no numeric outcome probabilities fabricated.',
    ])
  );

  const preservedFindingRefs = activeFindings
    .filter((f) => !overturnedFindingRefs.includes(f.id))
    .map((f) => f.id);

  const verdict: K10RefineVerdict = {
    propositionId: proposition.propositionId,
    initialProposedVerdict: proposition.initialProposedVerdict,
    adjudicatedVerdict: finalVerdict,
    verdictChangedFromInitial,
    verdictChangeDirection,
    overturnedFindingRefs: Array.from(new Set(overturnedFindingRefs)),
    weakenedFindingRefs: Array.from(new Set(weakenedFindingRefs)),
    preservedFindingRefs,
    highestSupportingAuthority,
    highestConstrainingAuthority,
    dependabilityCeiling,
    robustCoreBucket,
    qualifyingConditions: prerequisiteNodes
      .filter((p) => p.qualificationStatus === 'satisfied' || p.qualificationStatus === 'conditional')
      .map((p) => `${p.label} [${p.qualificationStatus}]`),
    constraintsAndBottlenecks: [
      ...prerequisiteNodes
        .filter((p) => p.qualificationStatus === 'failed')
        .map((p) => `${p.label}: ${p.blockingReason ?? 'failed'}`),
      ...counterAnalysisChallenges
        .filter((c) => c.severity === 'critical' || c.severity === 'major')
        .map((c) => `${c.category}: ${c.rationale}`),
    ],
    limitations,
    unresolvedTensions: unresolvedContradictions.map((c) => c.rationale),
    followUpGapRequests,
    boundedFollowUpPassTriggered: followUpGapRequests.length > 0,
    adjudicationSummary: `REFINE adjudicated "${proposition.title}" from initial="${proposition.initialProposedVerdict}" -> "${finalVerdict}" (${verdictChangeDirection}; independentUnits=${lineageDedupAudit.independentSupportingUnitCount}S/${lineageDedupAudit.independentConstrainingUnitCount}C, collapsedDuplicates=${lineageDedupAudit.collapsedDuplicateCount}, challenges=${counterAnalysisChallenges.length}).`,
    empiricalStatus: 'not_validated',
  };

  pushAudit(
    'synthesis',
    'synthesise',
    r10,
    activeFindings.length,
    finalVerdict,
    verdict.adjudicationSummary,
    preservedFindingRefs
  );

  return {
    proposition,
    hypotheses,
    prerequisiteNodes,
    rawFindings,
    lineageDedupAudit,
    contradictions,
    counterAnalysisChallenges,
    sufficiencyLedger,
    refineAuditTrail: auditTrail,
    verdict,
    temporalExtensionResult,
  };
}

// ============================================================================
// Top-Level K10 Evaluation & Adjudication Entry Point
// ============================================================================

export function evaluateK10Adjudication(
  input: EvaluateK10AdjudicationInput
): K10AdjudicationBundle {
  const upstreamPreHash = computeUpstreamImmutableDigest(input);
  const executedRules = new Set<string>();

  const propositions =
    input.propositions && input.propositions.length > 0
      ? [...input.propositions]
      : synthesizeDefaultNatalPropositions({
          k01ToK07: input.k01ToK07,
          k08Deliverability: input.k08Deliverability,
          temporalContext: input.temporalContext,
        });

  const propositionResults = propositions.map((proposition) =>
    adjudicateSingleProposition({
      proposition,
      input,
      executedRules,
    })
  );

  const summaryCounts = {
    propositionsAdjudicated: propositionResults.length,
    totalRawFindings: propositionResults.reduce((s, r) => s + r.rawFindings.length, 0),
    totalIndependentUnitsAfterDedup: propositionResults.reduce(
      (s, r) =>
        s +
        r.lineageDedupAudit.independentSupportingUnitCount +
        r.lineageDedupAudit.independentConstrainingUnitCount +
        r.lineageDedupAudit.independentModifyingUnitCount,
      0
    ),
    totalCollapsedDuplicates: propositionResults.reduce(
      (s, r) => s + r.lineageDedupAudit.collapsedDuplicateCount,
      0
    ),
    totalPreservedDistinctMechanisms: propositionResults.reduce(
      (s, r) => s + r.lineageDedupAudit.preservedDistinctMechanismCount,
      0
    ),
    totalContradictionsPreserved: propositionResults.reduce(
      (s, r) => s + r.contradictions.length,
      0
    ),
    totalCounterChallengesRaised: propositionResults.reduce(
      (s, r) => s + r.counterAnalysisChallenges.length,
      0
    ),
    verdictsChangedByRefine: propositionResults.filter((r) => r.verdict.verdictChangedFromInitial)
      .length,
    verdictsOverturnedUnsupported: propositionResults.filter(
      (r) => r.verdict.adjudicatedVerdict === 'unsupported'
    ).length,
    verdictsConstrainedOrConditional: propositionResults.filter(
      (r) =>
        r.verdict.adjudicatedVerdict === 'constrained' ||
        r.verdict.adjudicatedVerdict === 'conditional'
    ).length,
    verdictsInsufficientEvidence: propositionResults.filter(
      (r) => r.verdict.adjudicatedVerdict === 'insufficient_evidence'
    ).length,
    followUpGapsRaised: propositionResults.reduce(
      (s, r) => s + r.verdict.followUpGapRequests.length,
      0
    ),
  };

  const upstreamPostHash = computeUpstreamImmutableDigest(input);
  if (upstreamPreHash !== upstreamPostHash) {
    throw new Error('K10 upstream immutability check failed: upstream bundle was mutated.');
  }

  const k10Hash = sha256Hex(
    JSON.stringify({
      schemaVersion: K10_SCHEMA_VERSION,
      engineVersion: K10_ENGINE_VERSION,
      registryVersion: R09_ADJUDICATION_REGISTRY_VERSION,
      sourceInputFingerprint: input.k01ToK07.sourceInputFingerprint,
      chartVersion: input.q07q08.chartVersion,
      summaryCounts,
      verdicts: propositionResults.map((p) => ({
        id: p.proposition.propositionId,
        init: p.verdict.initialProposedVerdict,
        fin: p.verdict.adjudicatedVerdict,
        collapsed: p.lineageDedupAudit.collapsedDuplicateCount,
        preserved: p.lineageDedupAudit.preservedDistinctMechanismCount,
        challenges: p.counterAnalysisChallenges.length,
      })),
    })
  );

  return {
    schemaVersion: K10_SCHEMA_VERSION,
    engineVersion: K10_ENGINE_VERSION,
    registryVersion: R09_ADJUDICATION_REGISTRY_VERSION,
    sourceInputFingerprint: input.k01ToK07.sourceInputFingerprint,
    chartVersion: input.q07q08.chartVersion,
    k10Hash,
    r09RulesExecuted: Array.from(executedRules).sort(),
    r09RegistrySnapshot: getR09RegistrySnapshot(),
    propositionResults,
    summaryCounts,
    canonicalCompositePhi: null,
    canonicalCompositeAhi: null,
    canonicalCompositeYsi: null,
    canonicalCompositeDsi: null,
    canonicalCompositeDeliverability: null,
    canonicalAdjudicationConfidenceScore: null,
    compositeAuthorized: false,
    empiricalStatus: 'not_validated',
    upstreamImmutabilityVerified: true,
    upstreamPreHash,
    upstreamPostHash,
    zeroNodeBuiltins: true,
    zeroLlmCalls: true,
    zeroLiveApiCalls: true,
    zeroDatabaseWrites: true,
  };
}
