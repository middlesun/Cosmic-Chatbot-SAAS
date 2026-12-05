/**
 * CosmicCouncil Shared Orchestration Runtime — 14-Collection ISR State Manager
 *
 * Maintains structured InvestigationStateRecord (ISR) cleanly separated from prose.
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import { sha256Hex } from '../analyticalKernel/lineage';
import type { K10AdjudicationBundle } from '../analyticalKernel/k10Types';
import { isRegisteredAnalyticalToolId } from '../analyticalToolkit/toolIds';
import type {
  AnalyticalFinding,
  AnalyticalToolResponse,
  EntityRef,
  RetrievalDepth,
} from '../analyticalToolkit/types';
import type {
  AuthorizedEntityCitation,
  InvestigationFrontierItem,
  InvestigationStateRecord,
  OrchestrationBudgetState,
  OrchestrationDependabilityProfile,
  TaskFramingAndPlan,
} from './types';

export function resolveBirthTimePrecision(
  birthTime?: string | null,
  accuracy?: string | null
): OrchestrationDependabilityProfile['birthTimePrecision'] {
  if (!birthTime || !String(birthTime).trim()) return 'missing';
  const acc = String(accuracy || '').trim().toLowerCase();
  if (acc === 'sunrise_unknown' || acc === 'unknown') return 'unknown_sunrise';
  if (acc === 'approximate' || acc === 'approx' || acc === 'uncertain') return 'approximate';
  return 'exact';
}

export function createInitialISR(params: {
  profileId: string;
  referenceDateIso: string;
  plan: TaskFramingAndPlan;
  birthTime?: string | null;
  birthTimeAccuracy?: string | null;
  hasLegacyChart: boolean;
}): InvestigationStateRecord {
  const precision = resolveBirthTimePrecision(params.birthTime, params.birthTimeAccuracy);
  const sensitivityRisk = precision !== 'exact';
  const isrId = `isr_${sha256Hex(`${params.profileId}|${params.referenceDateIso}|${Date.now()}`).slice(0, 16)}`;

  const frontier: InvestigationFrontierItem[] = params.plan.plannedTools.map((t, idx) => ({
    id: `fr_${idx + 1}_${t.toolId}`,
    label: `${t.toolId} (${t.retrievalDepth})`,
    status: 'frontier',
    recommendedToolId: t.toolId,
    recommendedDepth: t.retrievalDepth,
    reason: t.reason,
    marginalValueEstimate: Math.max(0.25, Number((0.9 - idx * 0.1).toFixed(2))),
  }));

  const disclosures: string[] = [];
  if (sensitivityRisk) {
    disclosures.push(
      `Birth time precision is "${precision}" — Ascendant degree, cusp-sensitive KP sub-lords, and borderline divisional claims carry precision ceilings.`
    );
  }

  return {
    isrId,
    profileId: params.profileId,
    chartVersion: 'pending',
    referenceDateIso: params.referenceDateIso,
    analyticalObjectives: [...params.plan.objectives],
    propositions: [...params.plan.propositions],
    establishedFindings: [],
    candidateHypotheses: [],
    evidenceInventory: {
      evidenceIds: [],
      ruleRefs: [],
      authorizedEntityRefs: [],
      snapshotBridgeStatus: 'not_run',
      legacyFallbackActive: false,
      provenanceNotes: params.hasLegacyChart ? [] : ['No compiled natal chart attached yet.'],
    },
    dependabilityProfile: {
      birthTimePrecision: precision,
      sensitivityRiskDowngrade: sensitivityRisk,
      bridgeStatus: 'not_run',
      legacyFallbackUsed: false,
      provenanceLabel: 'pending_gateway_evaluation',
      trustCeiling: sensitivityRisk ? 'provisional' : 'usable',
      provisionalTags: sensitivityRisk ? [`birth_time:${precision}`] : [],
      disclosures,
    },
    contradictionLedger: [],
    dependencyMap: [],
    investigationFrontier: frontier,
    excludedEvidence: [],
    completedInvestigations: [],
    remainingBudget: { ...params.plan.budget },
    sufficiencyStatus: {
      sufficientForAnswer: params.plan.isConversationalZeroTool,
      mavStopped: false,
      mavStoppedReason: params.plan.isConversationalZeroTool ? 'conversational_d0_zero_tools' : 'pending',
      missingInputFlags: [],
      unresolvedGapRequests: [],
      k10SummaryCounts: null,
    },
    adjudicationStatus: {
      refineExecuted: false,
      refineMandatory: params.plan.budget.refineRequired,
      llmCounterAnalysisExecuted: false,
      boundedFollowUpExecuted: false,
      verdicts: [],
      overturnedUnsupportedCount: 0,
      constrainedOrConditionalCount: 0,
      contradictionsPreservedCount: 0,
      challengesRaisedCount: 0,
    },
  };
}

export function addToolResponseToISR(params: {
  isr: InvestigationStateRecord;
  toolResponse: AnalyticalToolResponse;
  reason: string;
  stepIndex: number;
}): void {
  const { isr, toolResponse, reason, stepIndex } = params;
  if (toolResponse.chartVersion && toolResponse.chartVersion !== 'unresolved') {
    isr.chartVersion = toolResponse.chartVersion;
  }

  const existingFindingIds = new Set(isr.establishedFindings.map((f) => f.id));
  let addedFindings = 0;
  for (const f of toolResponse.findings) {
    if (!existingFindingIds.has(f.id)) {
      existingFindingIds.add(f.id);
      isr.establishedFindings.push(f);
      addedFindings += 1;
    }
  }

  const evIdSet = new Set(isr.evidenceInventory.evidenceIds);
  for (const id of toolResponse.verification.evidenceIds) evIdSet.add(id);
  isr.evidenceInventory.evidenceIds = Array.from(evIdSet);

  const ruleSet = new Set(isr.evidenceInventory.ruleRefs);
  for (const r of toolResponse.verification.ruleRefs) ruleSet.add(r);
  isr.evidenceInventory.ruleRefs = Array.from(ruleSet);

  const refMap = new Map<string, EntityRef>();
  for (const existing of isr.evidenceInventory.authorizedEntityRefs) {
    refMap.set(existing.canonicalUri, existing);
  }
  for (const nextRef of toolResponse.entityRefs) {
    refMap.set(nextRef.canonicalUri, nextRef);
  }
  isr.evidenceInventory.authorizedEntityRefs = Array.from(refMap.values());

  isr.evidenceInventory.snapshotBridgeStatus = toolResponse.verification.bridgeStatus;
  if (toolResponse.trace.fallbackUsed) {
    isr.evidenceInventory.legacyFallbackActive = true;
    isr.dependabilityProfile.legacyFallbackUsed = true;
  }
  isr.dependabilityProfile.bridgeStatus = toolResponse.verification.bridgeStatus;
  isr.dependabilityProfile.provenanceLabel =
    toolResponse.verification.bridgeStatus === 'full_canonical' && !toolResponse.trace.fallbackUsed
      ? 'v2_bridged_canonical'
      : toolResponse.trace.fallbackUsed
      ? 'explicit_legacy_fallback_partial_v2'
      : `bridge_${toolResponse.verification.bridgeStatus}`;

  for (const tag of toolResponse.verification.provisionalTags) {
    if (!isr.dependabilityProfile.provisionalTags.includes(tag)) {
      isr.dependabilityProfile.provisionalTags.push(tag);
    }
  }
  if (toolResponse.verification.provisional && isr.dependabilityProfile.trustCeiling === 'usable') {
    isr.dependabilityProfile.trustCeiling = 'provisional';
  }
  for (const lim of toolResponse.limitations) {
    if (lim && !isr.dependabilityProfile.disclosures.includes(lim)) {
      isr.dependabilityProfile.disclosures.push(lim);
    }
  }

  if (!toolResponse.ok || toolResponse.status === 'unavailable' || toolResponse.status === 'failed') {
    isr.excludedEvidence.push({
      source: `${toolResponse.toolId}@${toolResponse.retrievalDepth}`,
      reason: toolResponse.error?.message || toolResponse.limitations[0] || `status=${toolResponse.status}`,
      status: toolResponse.status,
    });
  }

  isr.completedInvestigations.push({
    stepIndex,
    toolId: toolResponse.toolId,
    retrievalDepth: toolResponse.retrievalDepth,
    status: toolResponse.status,
    ok: toolResponse.ok,
    cacheTier: toolResponse.trace.cacheTier,
    latencyMs: toolResponse.trace.latencyMs,
    findingsAdded: addedFindings,
    limitations: [...toolResponse.limitations],
    reason,
  });

  // Update matching frontier entry and append high-value follow-ups
  for (const item of isr.investigationFrontier) {
    if (item.recommendedToolId === toolResponse.toolId && item.status === 'frontier') {
      item.status = toolResponse.ok && addedFindings > 0 ? 'established' : 'closed';
    }
  }

  const seenFrontierTools = new Set(
    isr.investigationFrontier.map((f) => `${f.recommendedToolId}:${f.recommendedDepth}`)
  );
  for (const hint of toolResponse.availableFollowUps.slice(0, 3)) {
    const key = `${hint.recommendedToolId}:${hint.recommendedDepth}`;
    if (!seenFrontierTools.has(key)) {
      seenFrontierTools.add(key);
      isr.investigationFrontier.push({
        id: `fr_fu_${isr.investigationFrontier.length + 1}_${hint.recommendedToolId}`,
        label: `${hint.recommendedToolId} (${hint.recommendedDepth})`,
        status: 'frontier',
        recommendedToolId: hint.recommendedToolId,
        recommendedDepth: hint.recommendedDepth as RetrievalDepth,
        reason: hint.reason,
        marginalValueEstimate: 0.55,
      });
    }
  }

  isr.remainingBudget.toolsUsed += 1;
  isr.remainingBudget.toolsRemaining = Math.max(
    0,
    isr.remainingBudget.toolCeiling - isr.remainingBudget.toolsUsed
  );
}

export function mergeAdjudicationIntoISR(params: {
  isr: InvestigationStateRecord;
  k10Bundle: K10AdjudicationBundle | null;
  llmCounterAnalysisExecuted: boolean;
  boundedFollowUpExecuted: boolean;
}): void {
  const { isr, k10Bundle, llmCounterAnalysisExecuted, boundedFollowUpExecuted } = params;
  isr.adjudicationStatus.llmCounterAnalysisExecuted = llmCounterAnalysisExecuted;
  isr.adjudicationStatus.boundedFollowUpExecuted = boundedFollowUpExecuted;

  if (!k10Bundle) return;

  isr.adjudicationStatus.refineExecuted = true;
  isr.adjudicationStatus.overturnedUnsupportedCount =
    k10Bundle.summaryCounts.verdictsOverturnedUnsupported;
  isr.adjudicationStatus.constrainedOrConditionalCount =
    k10Bundle.summaryCounts.verdictsConstrainedOrConditional;
  isr.adjudicationStatus.contradictionsPreservedCount =
    k10Bundle.summaryCounts.totalContradictionsPreserved;
  isr.adjudicationStatus.challengesRaisedCount =
    k10Bundle.summaryCounts.totalCounterChallengesRaised;
  isr.sufficiencyStatus.k10SummaryCounts = { ...k10Bundle.summaryCounts };

  const existingVerdictIds = new Set<string>();
  isr.adjudicationStatus.verdicts = [];
  isr.candidateHypotheses = [];
  isr.contradictionLedger = [];
  isr.dependencyMap = [];
  isr.sufficiencyStatus.unresolvedGapRequests = [];
  const missingFlags = new Set(isr.sufficiencyStatus.missingInputFlags);

  for (const res of k10Bundle.propositionResults) {
    if (!existingVerdictIds.has(res.proposition.propositionId)) {
      existingVerdictIds.add(res.proposition.propositionId);
      isr.adjudicationStatus.verdicts.push({
        propositionId: res.proposition.propositionId,
        title: res.proposition.title,
        initialVerdict: res.verdict.initialProposedVerdict,
        adjudicatedVerdict: res.verdict.adjudicatedVerdict,
        verdictChanged: res.verdict.verdictChangedFromInitial,
        constraints: [...res.verdict.constraintsAndBottlenecks],
        limitations: [...res.verdict.limitations],
      });
    }
    isr.candidateHypotheses.push(...res.hypotheses.slice(0, 4));
    isr.contradictionLedger.push(...res.contradictions.slice(0, 4));
    isr.dependencyMap.push(...res.prerequisiteNodes.slice(0, 6));
    for (const m of res.sufficiencyLedger.missingRequiredInputs) {
      missingFlags.add(m);
    }
    for (const gap of res.verdict.followUpGapRequests.slice(0, 2)) {
      const safeToolId =
        gap.recommendedToolOrData && isRegisteredAnalyticalToolId(gap.recommendedToolOrData)
          ? gap.recommendedToolOrData
          : 'getChartReliability';
      isr.sufficiencyStatus.unresolvedGapRequests.push({
        propositionId: res.proposition.propositionId,
        gapDescription: gap.rationale,
        recommendedToolId: safeToolId,
        recommendedDepth: 'R2',
      });
    }
  }
  isr.sufficiencyStatus.missingInputFlags = Array.from(missingFlags);
  isr.sufficiencyStatus.sufficientForAnswer =
    isr.sufficiencyStatus.unresolvedGapRequests.length === 0 &&
    k10Bundle.summaryCounts.verdictsInsufficientEvidence < k10Bundle.summaryCounts.propositionsAdjudicated;
}

export function buildAuthorizedCitationsFromEntityRefs(
  entityRefs: readonly EntityRef[]
): AuthorizedEntityCitation[] {
  const seen = new Set<string>();
  const citations: AuthorizedEntityCitation[] = [];
  for (const ref of entityRefs) {
    if (!ref?.canonicalUri || seen.has(ref.canonicalUri)) continue;
    seen.add(ref.canonicalUri);
    citations.push({
      uri: ref.canonicalUri,
      kind: ref.kind,
      entityId: ref.entityId,
      displayLabel: ref.displayLabel || ref.canonicalUri,
      pillarId: ref.pillarId,
      viewId: ref.viewId,
      sliceKey: ref.sliceKey,
      profileId: ref.profileId,
      chartVersion: ref.chartVersion,
    });
  }
  return citations.slice(0, 16);
}

/**
 * Curated synthesis-only epistemic brief derived from ISR without exposing
 * raw ISR schema, internal JSON dumps, or K01–K10 identifiers.
 */
export function formatISRBriefForSynthesis(params: {
  isr: InvestigationStateRecord;
  blindLensSummaries: Array<{ lensTitle: string; summary: string }>;
  counterCritiqueSummary?: string | null;
}): string {
  const { isr, blindLensSummaries, counterCritiqueSummary } = params;
  const lines: string[] = [];

  if (isr.analyticalObjectives.length > 0) {
    lines.push(`VERIFIED ANALYTICAL FOCUS: ${isr.analyticalObjectives.join(' | ')}`);
  }

  if (isr.dependabilityProfile.sensitivityRiskDowngrade || isr.dependabilityProfile.disclosures.length > 0) {
    lines.push(
      `CHART PRECISION & LIMITATIONS (Honest epistemic boundaries): ${isr.dependabilityProfile.disclosures
        .slice(0, 4)
        .join(' ; ')}`
    );
  }

  if (isr.establishedFindings.length > 0) {
    lines.push('VERIFIED ANALYTICAL EVIDENCE POINTS (Use ONLY grounded placements below):');
    for (const f of isr.establishedFindings.slice(0, 14)) {
      const caveat = f.limitations.length > 0 ? ` [Caveat: ${f.limitations[0]}]` : '';
      lines.push(`- (${f.direction}/${f.qualificationStatus}) ${f.observation}: ${f.analyticalClaim}${caveat}`);
    }
  }

  if (isr.adjudicationStatus.verdicts.length > 0) {
    lines.push('ADJUDICATED CONCLUSIONS & CONSTRAINTS (After cross-check & contradiction testing):');
    for (const v of isr.adjudicationStatus.verdicts.slice(0, 6)) {
      const constraintNote = v.constraints.length > 0 ? ` — Constraints: ${v.constraints.slice(0, 2).join('; ')}` : '';
      lines.push(`- ${v.title}: ${v.adjudicatedVerdict}${v.verdictChanged ? ' (adjusted during review)' : ''}${constraintNote}`);
    }
  }

  if (isr.contradictionLedger.length > 0) {
    lines.push('ACTIVE CONTRADICTIONS & TENSIONS TO NUANCE IN PLAIN LANGUAGE:');
    for (const c of isr.contradictionLedger.slice(0, 4)) {
      lines.push(`- ${c.conflictFamily}: ${c.rationale}`);
    }
  }

  if (blindLensSummaries.length > 0) {
    lines.push('SPECIALIST LENS OBSERVATIONS:');
    for (const l of blindLensSummaries) {
      if (l.summary.trim()) {
        lines.push(`[${l.lensTitle}]\n${l.summary.trim().slice(0, 900)}`);
      }
    }
  }

  if (counterCritiqueSummary && counterCritiqueSummary.trim()) {
    lines.push(`COUNTER-CHECK CONSTRAINTS (Prevent overclaiming):\n${counterCritiqueSummary.trim().slice(0, 650)}`);
  }

  return lines.join('\n\n');
}

export function stripInternalOrchestrationLeaks(text: string): string {
  return String(text || '')
    .replace(/\b(?:InvestigationStateRecord|isr_[0-9a-f]{8,}|k10_ledger_[0-9a-f]+|AT0[1-8]\.[a-zA-Z0-9_]+|canonicalCompositesAuthorized)\b/gi, '')
    .trim();
}

export function syncBudgetElapsed(budget: OrchestrationBudgetState): void {
  budget.elapsedMs = Math.max(0, Date.now() - budget.startedAtMs);
  budget.toolsRemaining = Math.max(0, budget.toolCeiling - budget.toolsUsed);
  budget.aiCallsRemaining = Math.max(0, budget.aiCallCeiling - budget.aiCallsUsed);
}
