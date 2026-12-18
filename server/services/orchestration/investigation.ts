/**
 * CosmicCouncil Shared Orchestration Runtime — O05–O08 Progressive Investigation & Blind Lenses
 *
 * Phase 1 Upgrades:
 * - Passes full structured arguments (`targetHouses`, `subjects`, `temporalInput`, `referenceDateIso`, `params`)
 * - Tracks `RequirementCoverageRecord[]` (`satisfied` | `partial` | `unavailable` | `skipped_budget` | `not_required_for_depth`)
 * - Requirement-coverage-aware MAV stopping (never stops early before mandatory planned checks are attempted)
 * - Active consumption of `isr.investigationFrontier` follow-up hints when budget remains (up to 2 probes)
 * - Truly methodology-isolated evidence slices per O07 blind lens (+ Tropical Western text-only blind lenses)
 * - Counts `persisted_slice_hit` cold-isolate fallback hits for O12 observability
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import type { AnalyticalToolkitGateway } from '../analyticalToolkit/gateway';
import { getCapabilitySpec } from '../analyticalToolkit/capabilityRegistry';
import { isRegisteredAnalyticalToolId } from '../analyticalToolkit/toolIds';
import {
  FROZEN_T01_CONTRACT_VERSION,
  type AnalyticalToolResponse,
  type RegisteredAnalyticalToolId,
  type SnapshotBundle,
  type ToolkitProfileRepository,
} from '../analyticalToolkit/types';
import { resolveOrBridgeSnapshotBundle } from '../analyticalToolkit/v2UpgradeBridge';
import {
  addToolResponseToISR,
  filterFindingsForBlindLens,
  syncBudgetElapsed,
} from './isr';
import type {
  BlindLensOutcome,
  InvestigationDepth,
  InvestigationStateRecord,
  OrchestrationLlmAdapter,
  OrchestrationPolicyProfile,
  RequirementCoverageRecord,
  TaskFramingAndPlan,
} from './types';

export const DEFAULT_COMPANION_ANALYSIS_INVESTIGATION_PROMPT = `INDEPENDENT BLIND INVESTIGATION LENS (O07):
Examine ONLY the verified evidence and your specific analytical slice below.
- Do NOT invent degrees, divisional positions, house cusps, or timing dates not explicitly present.
- If your dedicated methodology slice contains no findings for a given aspect, state that limitation plainly rather than extrapolating.
- Apply this practitioner's unique specialist methodology and diagnostic discipline.
- Flag genuine structural tensions, missing inputs, or birth-time precision caveats clearly.
- Output concise, high-signal structured bullet observations (max ~240 words).`;

const DEPTH_RANK: Readonly<Record<InvestigationDepth, number>> = {
  D0: 0,
  D1: 1,
  D2: 2,
  D3: 3,
  D4: 4,
  D5: 5,
};

export interface InvestigationStageResult {
  snapshot: SnapshotBundle | null;
  blindLenses: BlindLensOutcome[];
  mavStopped: boolean;
  mavStoppedReason: string;
  frontierProbesExecuted: number;
  snapshotSliceFallbackCount: number;
  tokensIn: number;
  tokensOut: number;
  aborted: boolean;
}

function buildRequirementCoverage(params: {
  plan: TaskFramingAndPlan;
  responsesByReqId: Map<string, AnalyticalToolResponse[]>;
  responsesByToolId: Map<string, AnalyticalToolResponse[]>;
  snapshotPending: boolean;
}): { records: RequirementCoverageRecord[]; ratio: number } {
  const { plan, responsesByReqId, responsesByToolId, snapshotPending } = params;
  if (plan.mandatoryRequirements.length === 0) {
    return { records: [], ratio: 1 };
  }

  const records: RequirementCoverageRecord[] = [];
  let requiredActive = 0;
  let scoreSum = 0;

  for (const req of plan.mandatoryRequirements) {
    if (DEPTH_RANK[req.minDepth] > DEPTH_RANK[plan.depth]) {
      records.push({
        id: req.id,
        label: req.label,
        category: req.category,
        status: 'not_required_for_depth',
        toolsAttempted: [],
      });
      continue;
    }

    requiredActive += 1;
    const direct = responsesByReqId.get(req.id) ?? [];
    const matchedByTool: AnalyticalToolResponse[] = [];
    for (const t of req.tools) {
      const viaTool = responsesByToolId.get(t.toolId);
      if (viaTool) matchedByTool.push(...viaTool);
    }
    const combined = Array.from(new Set([...direct, ...matchedByTool]));
    const attemptedIds = Array.from(new Set(combined.map((r) => r.toolId))) as RegisteredAnalyticalToolId[];

    if (combined.length === 0) {
      records.push({
        id: req.id,
        label: req.label,
        category: req.category,
        status: snapshotPending ? 'unavailable' : 'skipped_budget',
        toolsAttempted: [],
        note: snapshotPending
          ? 'Analytical snapshot pending background preparation'
          : `Deferred by ${plan.depth} tool ceiling (${plan.budget.toolCeiling})`,
      });
      continue;
    }

    const hasSubstantiveToolEvidence = (r: AnalyticalToolResponse): boolean => {
      if (!r.ok || r.status === 'unavailable' || r.status === 'failed') return false;
      const nonStubFindings = r.findings.filter((f) => !f.id.includes('__core_stub__'));
      if (nonStubFindings.length > 0) return true;
      if (!r.data || typeof r.data !== 'object' || Array.isArray(r.data)) return false;
      const d = r.data as Record<string, unknown>;
      if (d.insufficientInputs === true || d.available === false) return false;
      if (d.kpAvailable === false || d.found === false) return false;
      if (d.activeStack && typeof d.activeStack === 'object') return true;
      if (Array.isArray(d.activeIntervals) && d.activeIntervals.length > 0) return true;
      if (Array.isArray(d.candidateWindows) && d.candidateWindows.length > 0) return true;
      if (Array.isArray(d.previewItems) && d.previewItems.length > 0) return true;
      if (Array.isArray(d.domainSummaries) && d.domainSummaries.length > 0) return true;
      if ((r.trace?.evidenceRefsCount ?? 0) > 0 && Object.keys(d).length > 0) return true;
      return false;
    };

    const hasComplete = combined.some(
      (r) => r.ok && r.status === 'complete' && hasSubstantiveToolEvidence(r)
    );
    const hasPartial = combined.some(
      (r) => r.ok && hasSubstantiveToolEvidence(r)
    );

    if (hasComplete) {
      scoreSum += 1;
      records.push({
        id: req.id,
        label: req.label,
        category: req.category,
        status: 'satisfied',
        toolsAttempted: attemptedIds,
      });
    } else if (hasPartial) {
      scoreSum += 0.5;
      const note =
        combined.find((r) => r.limitations.length > 0)?.limitations[0] ??
        'Partial persisted-slice or provisional evidence returned';
      records.push({
        id: req.id,
        label: req.label,
        category: req.category,
        status: 'partial',
        toolsAttempted: attemptedIds,
        note: note.slice(0, 140),
      });
    } else {
      const note =
        combined.find((r) => r.error?.message)?.error?.message ??
        combined.find((r) => r.limitations.length > 0)?.limitations[0] ??
        'Tool returned unavailable';
      records.push({
        id: req.id,
        label: req.label,
        category: req.category,
        status: 'unavailable',
        toolsAttempted: attemptedIds,
        note: note.slice(0, 140),
      });
    }
  }

  const ratio = requiredActive > 0 ? Number((scoreSum / requiredActive).toFixed(2)) : 1;
  return { records, ratio };
}

export async function runProgressiveInvestigation(params: {
  actorUserId: string;
  actorIsAdmin?: boolean;
  profileId: string | null;
  referenceDateIso: string;
  userPrompt: string;
  plan: TaskFramingAndPlan;
  isr: InvestigationStateRecord;
  policy: OrchestrationPolicyProfile;
  gateway: AnalyticalToolkitGateway | null;
  toolkitRepository?: ToolkitProfileRepository | null;
  legacyChartContextText?: string | null;
  investigationModel: string;
  investigationOverridePrompt?: string | null;
  llmAdapter?: OrchestrationLlmAdapter;
  abortSignal: AbortSignal;
  onStatus?: (msg: string) => void;
}): Promise<InvestigationStageResult> {
  const {
    actorUserId,
    actorIsAdmin,
    profileId,
    referenceDateIso,
    userPrompt,
    plan,
    isr,
    policy,
    gateway,
    legacyChartContextText,
    investigationModel,
    llmAdapter,
    abortSignal,
    onStatus,
  } = params;

  let snapshot: SnapshotBundle | null = null;
  const blindLenses: BlindLensOutcome[] = [];
  let tokensIn = 0;
  let tokensOut = 0;
  let mavStopped = false;
  let mavStoppedReason = 'completed_planned_probes';
  let frontierProbesExecuted = 0;
  let snapshotSliceFallbackCount = 0;

  if (plan.isConversationalZeroTool) {
    mavStopped = true;
    mavStoppedReason = 'conversational_d0_zero_tools';
    isr.sufficiencyStatus.mavStopped = true;
    isr.sufficiencyStatus.mavStoppedReason = mavStoppedReason;
    syncBudgetElapsed(isr.remainingBudget);
    return {
      snapshot: null,
      blindLenses: [],
      mavStopped,
      mavStoppedReason,
      frontierProbesExecuted: 0,
      snapshotSliceFallbackCount: 0,
      tokensIn: 0,
      tokensOut: 0,
      aborted: Boolean(abortSignal.aborted),
    };
  }

  const responsesByReqId = new Map<string, AnalyticalToolResponse[]>();
  const responsesByToolId = new Map<string, AnalyticalToolResponse[]>();
  const recordResp = (resp: AnalyticalToolResponse, requirementId?: string) => {
    if (requirementId) {
      const list = responsesByReqId.get(requirementId) ?? [];
      list.push(resp);
      responsesByReqId.set(requirementId, list);
    }
    const byTool = responsesByToolId.get(resp.toolId) ?? [];
    byTool.push(resp);
    responsesByToolId.set(resp.toolId, byTool);
    if (
      resp.trace.cacheTier === 'persisted_slice_hit' ||
      resp.trace.cacheTier === 'persisted_dedup_hit'
    ) {
      snapshotSliceFallbackCount += 1;
    }
  };

  // Build optional T01 temporal input horizon when an explicit date range was extracted
  const buildTemporalInput = (targetIso: string, toolId: RegisteredAnalyticalToolId) => {
    if (!plan.temporalHorizon) return undefined;
    const spec = getCapabilitySpec(toolId);
    if (!spec || spec.family !== 'AT06') return undefined;
    return {
      targetDateIso: targetIso,
      horizon: {
        contractVersion: FROZEN_T01_CONTRACT_VERSION,
        startUtcIso: `${plan.temporalHorizon.startDateIso}T00:00:00.000Z`,
        endUtcExclusiveIso: `${plan.temporalHorizon.endDateIso}T23:59:59.000Z`,
        halfOpenBoundary: true as const,
        yearLengthBasisDays: 365.2425,
      },
    };
  };

  // Strict single-tradition guard: Western runs 0 Vedic AT01–AT08 tools, but MAY still run Western text-only blind lenses!
  if (plan.tradition === 'western' || plan.plannedTools.length === 0) {
    mavStopped = true;
    mavStoppedReason =
      plan.tradition === 'western'
        ? 'western_tradition_zero_vedic_tools'
        : plan.budget.executionMode === 'single_pass'
        ? 'single_pass_zero_tools'
        : 'no_planned_tools';
  } else if (gateway && profileId) {
    onStatus?.('Checking chart structure...');
    let stepIndex = 0;
    let consecutiveZeroGainSteps = 0;
    const seenToolSignatures = new Set<string>();
    const attemptedReqIds = new Set<string>();
    const plannedReqIds = new Set<string>(
      plan.plannedTools.map((t) => t.requirementId).filter((id): id is string => Boolean(id))
    );

    const makeSig = (t: {
      toolId: string;
      retrievalDepth: string;
      subject?: string;
      subjects?: string[];
      targetHouse?: number;
      targetHouses?: number[];
      domainId?: string;
      division?: string;
      dimension?: string;
      referenceDateIso?: string;
    }) =>
      `${t.toolId}|${t.retrievalDepth}|${t.subject || (t.subjects?.join(',') ?? '')}|${t.targetHouse || (t.targetHouses?.join(',') ?? '')}|${t.domainId || ''}|${t.division || ''}|${t.dimension || ''}|${t.referenceDateIso || ''}`;

    // O05: Planned investigative probes
    for (const planned of plan.plannedTools) {
      if (abortSignal.aborted) {
        isr.remainingBudget.aborted = true;
        mavStopped = true;
        mavStoppedReason = 'aborted_by_signal';
        break;
      }

      if (isr.remainingBudget.toolsUsed >= isr.remainingBudget.toolCeiling) {
        mavStopped = true;
        mavStoppedReason = 'tool_budget_ceiling_reached';
        break;
      }

      const targetDate = planned.referenceDateIso || referenceDateIso;
      const sig = makeSig({ ...planned, referenceDateIso: targetDate });
      if (seenToolSignatures.has(sig)) continue;
      seenToolSignatures.add(sig);

      stepIndex += 1;
      const beforeFindingsCount = isr.establishedFindings.length;
      const resp: AnalyticalToolResponse = await gateway.executeTool({
        actorUserId,
        actorIsAdmin,
        profileId,
        toolId: planned.toolId,
        retrievalDepth: planned.retrievalDepth,
        referenceDateIso: targetDate,
        methodology: planned.methodology,
        dimension: planned.dimension,
        subject: planned.subject,
        subjects: planned.subjects,
        targetHouse: planned.targetHouse,
        targetHouses: planned.targetHouses,
        domainId: planned.domainId,
        division: planned.division,
        temporalInput: buildTemporalInput(targetDate, planned.toolId),
        params: planned.params,
        astrologerRef: policy.actorSlug,
        allowLazyV2Bridge: true,
      });

      recordResp(resp, planned.requirementId);
      if (planned.requirementId) attemptedReqIds.add(planned.requirementId);

      addToolResponseToISR({
        isr,
        toolResponse: resp,
        reason: planned.reason,
        stepIndex,
        toolArgs: {
          ...(planned.methodology ? { methodology: planned.methodology } : {}),
          ...(planned.dimension ? { dimension: planned.dimension } : {}),
          ...(planned.subject ? { subject: planned.subject } : {}),
          ...(planned.subjects && planned.subjects.length > 0 ? { subjects: planned.subjects } : {}),
          ...(planned.targetHouse !== undefined ? { targetHouse: planned.targetHouse } : {}),
          ...(planned.targetHouses && planned.targetHouses.length > 0
            ? { targetHouses: planned.targetHouses }
            : {}),
          ...(planned.domainId ? { domainId: planned.domainId } : {}),
          ...(planned.division ? { division: planned.division } : {}),
          referenceDateIso: targetDate,
          hasTemporalHorizon: Boolean(plan.temporalHorizon),
        },
      });

      if (resp.error?.details?.snapshotPending === true) {
        mavStopped = true;
        mavStoppedReason = 'snapshot_pending_async_preparation';
        break;
      }

      const gainedFindings = isr.establishedFindings.length - beforeFindingsCount;
      if (gainedFindings === 0 && resp.ok) {
        consecutiveZeroGainSteps += 1;
      } else {
        consecutiveZeroGainSteps = 0;
      }

      // Requirement-coverage-aware MAV stopping: NEVER stop early while any planned
      // mandatory requirement remains unattempted!
      const allPlannedRequirementsAttempted = Array.from(plannedReqIds).every((id) =>
        attemptedReqIds.has(id)
      );
      const minBaselineProbes = plan.depth === 'D4' || plan.depth === 'D5' ? 4 : 3;
      if (
        plan.budget.executionMode === 'adaptive_multipass' &&
        allPlannedRequirementsAttempted &&
        stepIndex >= minBaselineProbes &&
        consecutiveZeroGainSteps >= 2
      ) {
        mavStopped = true;
        mavStoppedReason = 'marginal_analytical_value_saturated';
        break;
      }
    }

    // O06: Consume highest-value unexecuted `isr.investigationFrontier` hints if tool budget remains!
    if (
      !abortSignal.aborted &&
      !mavStopped &&
      mavStoppedReason !== 'snapshot_pending_async_preparation' &&
      (plan.budget.executionMode === 'adaptive_multipass' ||
        plan.budget.executionMode === 'comprehensive') &&
      isr.remainingBudget.toolsUsed < isr.remainingBudget.toolCeiling
    ) {
      const executedTools = new Set(isr.completedInvestigations.map((c) => c.toolId));
      const frontierCandidates = isr.investigationFrontier
        .filter(
          (item) =>
            item.status === 'frontier' &&
            item.recommendedToolId &&
            isRegisteredAnalyticalToolId(item.recommendedToolId) &&
            !executedTools.has(item.recommendedToolId) &&
            item.marginalValueEstimate >= 0.55
        )
        .sort((a, b) => b.marginalValueEstimate - a.marginalValueEstimate)
        .slice(0, 2);

      for (const candidate of frontierCandidates) {
        if (abortSignal.aborted) {
          isr.remainingBudget.aborted = true;
          mavStopped = true;
          mavStoppedReason = 'aborted_by_signal';
          break;
        }
        if (isr.remainingBudget.toolsUsed >= isr.remainingBudget.toolCeiling) break;

        const toolId = candidate.recommendedToolId!;
        const spec = getCapabilitySpec(toolId);
        if (!spec || spec.status === 'unavailable' || spec.status === 'incompatible') {
          candidate.status = 'closed';
          continue;
        }

        const rDepth = candidate.recommendedDepth || 'R1';
        const sig = makeSig({
          toolId,
          retrievalDepth: rDepth,
          targetHouse: plan.propositions[0]?.targetHouses?.[0],
          referenceDateIso,
        });
        if (seenToolSignatures.has(sig)) {
          candidate.status = 'closed';
          continue;
        }
        seenToolSignatures.add(sig);

        stepIndex += 1;
        const resp = await gateway.executeTool({
          actorUserId,
          actorIsAdmin,
          profileId,
          toolId,
          retrievalDepth: rDepth,
          referenceDateIso,
          dimension: spec.requiresExplicitDimension ? 'q02_ph_d01_intrinsic_capacity' : undefined,
          targetHouse: plan.propositions[0]?.targetHouses?.[0],
          temporalInput: buildTemporalInput(referenceDateIso, toolId),
          astrologerRef: policy.actorSlug,
          allowLazyV2Bridge: true,
        });
        frontierProbesExecuted += 1;
        recordResp(resp);
        addToolResponseToISR({
          isr,
          toolResponse: resp,
          reason: `Frontier follow-up: ${candidate.reason}`,
          stepIndex,
          toolArgs: {
            frontierProbe: true,
            ...(spec.requiresExplicitDimension
              ? { dimension: 'q02_ph_d01_intrinsic_capacity' }
              : {}),
            ...(plan.propositions[0]?.targetHouses?.[0] !== undefined
              ? { targetHouse: plan.propositions[0]?.targetHouses?.[0] }
              : {}),
            referenceDateIso,
          },
        });

        if (resp.error?.details?.snapshotPending === true) {
          mavStopped = true;
          mavStoppedReason = 'snapshot_pending_async_preparation';
          break;
        }
      }
    }

    // Record requirement coverage ledger cleanly on ISR
    const coverage = buildRequirementCoverage({
      plan,
      responsesByReqId,
      responsesByToolId,
      snapshotPending: mavStoppedReason === 'snapshot_pending_async_preparation',
    });
    isr.sufficiencyStatus.requirementCoverage = coverage.records;
    isr.sufficiencyStatus.coverageRatio = coverage.ratio;

    // Grab cached SnapshotBundle cleanly via repository + C1-C4 bridge without extra LLM/DB cost
    if (
      !abortSignal.aborted &&
      mavStoppedReason !== 'snapshot_pending_async_preparation' &&
      params.toolkitRepository
    ) {
      try {
        const authRes = await params.toolkitRepository.resolveAuthorizedProfile({
          profileId,
          actorUserId,
          actorIsAdmin: Boolean(actorIsAdmin),
        });
        if ('record' in authRes) {
          const bridgeOutcome = await resolveOrBridgeSnapshotBundle({
            authorized: authRes.record,
            referenceDateIso,
            allowLazyV2Bridge: true,
            repository: params.toolkitRepository,
          });
          snapshot = bridgeOutcome.snapshot;
        }
      } catch {
        snapshot = null;
      }
    }
  } else {
    mavStopped = true;
    mavStoppedReason = profileId ? 'gateway_unavailable' : 'no_profile_attached';
  }

  // O08: Dependability & Birth-Time Sensitivity Escalation
  if (isr.dependabilityProfile.sensitivityRiskDowngrade && isr.dependabilityProfile.trustCeiling === 'usable') {
    isr.dependabilityProfile.trustCeiling = 'provisional';
  }
  if (snapshotSliceFallbackCount > 0) {
    const sliceNotice = `Cold-isolate persisted snapshot slices served ${snapshotSliceFallbackCount} tool probe(s) without synchronous natal recomputation (partial/provisional sub-fields disclosed).`;
    if (!isr.dependabilityProfile.disclosures.includes(sliceNotice)) {
      isr.dependabilityProfile.disclosures.push(sliceNotice);
    }
  }
  if (
    isr.dependabilityProfile.legacyFallbackUsed &&
    snapshotSliceFallbackCount === 0 &&
    !isr.dependabilityProfile.disclosures.some((d) => /legacy/i.test(d))
  ) {
    isr.dependabilityProfile.disclosures.push(
      'Explicit fallback active for missing V2 quantitative fields — provisional limits respected.'
    );
  }

  isr.sufficiencyStatus.mavStopped = mavStopped;
  isr.sufficiencyStatus.mavStoppedReason = mavStoppedReason;
  syncBudgetElapsed(isr.remainingBudget);

  // O07: Blind Parallel Investigation Lenses (Promise.allSettled) with genuinely isolated slices!
  const isSnapshotPendingStop =
    mavStoppedReason === 'snapshot_pending_async_preparation' ||
    isr.dependabilityProfile.bridgeStatus === 'snapshot_pending';
  const hasEvidenceForLenses =
    plan.tradition === 'western'
      ? Boolean(legacyChartContextText && legacyChartContextText.trim().length > 0)
      : !isSnapshotPendingStop && isr.establishedFindings.length > 0;

  if (
    !abortSignal.aborted &&
    llmAdapter &&
    plan.blindLensSpecs.length > 0 &&
    hasEvidenceForLenses &&
    isr.remainingBudget.aiCallsRemaining > 1
  ) {
    onStatus?.('Cross-checking planetary perspectives...');
    const lensBaseSystem =
      params.investigationOverridePrompt?.trim() || DEFAULT_COMPANION_ANALYSIS_INVESTIGATION_PROMPT;

    const provenanceDigest =
      plan.tradition === 'western'
        ? `Tradition: Tropical Western | Birth-Time Precision: ${isr.dependabilityProfile.birthTimePrecision} | Zero Vedic Lahiri data`
        : `Bridge Status: ${isr.dependabilityProfile.bridgeStatus} | Birth-Time Precision: ${isr.dependabilityProfile.birthTimePrecision} | Legacy Fallback: ${isr.dependabilityProfile.legacyFallbackUsed} | Persisted Slices Used: ${snapshotSliceFallbackCount}`;

    const allowedLensesCount = Math.min(
      plan.blindLensSpecs.length,
      Math.max(0, isr.remainingBudget.aiCallsRemaining - 1) // always preserve >=1 call for EXPRESS!
    );
    const lensesToRun = plan.blindLensSpecs.slice(0, allowedLensesCount);

    const settled = await Promise.allSettled(
      lensesToRun.map(async (lens): Promise<BlindLensOutcome> => {
        const t0 = Date.now();
        try {
          let lensEvidenceDigest = '';
          if (plan.tradition === 'western' || lens.evidenceSliceFilter === 'western_all') {
            lensEvidenceDigest = (legacyChartContextText || '').trim().slice(0, 12000);
          } else {
            const sliceFindings = filterFindingsForBlindLens(
              isr.establishedFindings,
              lens.evidenceSliceFilter
            );
            lensEvidenceDigest =
              sliceFindings.length > 0
                ? sliceFindings
                    .map(
                      (f) =>
                        `- [${f.chartFrame}] (${f.direction}/${f.qualificationStatus}) ${f.observation}: ${f.analyticalClaim}${f.limitations[0] ? ` [Caveat: ${f.limitations[0]}]` : ''}`
                    )
                    .join('\n')
                : `(No direct findings in the isolated "${lens.evidenceSliceFilter}" slice for this query — report this gap honestly without inventing positions or borrowing another methodology.)`;
          }

          const lensSystem = [
            lensBaseSystem,
            `PRACTITIONER POLICY (${policy.actorDisplayName}):`,
            policy.specialistExpertise ? `Expertise: ${policy.specialistExpertise}` : '',
            `Lens Methodology Focus: ${lens.methodologyFocus}`,
            lens.evidenceSliceFilter ? `Isolated Evidence Slice: ${lens.evidenceSliceFilter}` : '',
            `Lens Mandate: ${lens.focusInstruction}`,
          ]
            .filter(Boolean)
            .join('\n');

          const res = await llmAdapter.complete({
            stage: 'investigation',
            model: investigationModel,
            system: lensSystem,
            messages: [
              {
                role: 'user',
                content: `User Question: ${userPrompt.slice(0, 600)}\n\n${provenanceDigest}\n\nISOLATED VERIFIED EVIDENCE SLICE:\n${lensEvidenceDigest}`,
              },
            ],
            maxTokens: 420,
            temperature: Math.min(0.35, policy.temperature),
            disableReasoning: true,
            abortSignal,
          });
          return {
            lensId: lens.lensId,
            lensTitle: lens.lensTitle,
            ok: !res.aborted && res.text.trim().length > 0,
            summary: res.text.trim(),
            methodologyFocus: lens.methodologyFocus,
            tokensIn: res.tokensIn,
            tokensOut: res.tokensOut,
            latencyMs: Date.now() - t0,
          };
        } catch (err) {
          return {
            lensId: lens.lensId,
            lensTitle: lens.lensTitle,
            ok: false,
            summary: '',
            methodologyFocus: lens.methodologyFocus,
            tokensIn: 0,
            tokensOut: 0,
            latencyMs: Date.now() - t0,
            error: err instanceof Error ? err.message : 'lens_failed',
          };
        }
      })
    );

    for (const item of settled) {
      if (item.status === 'fulfilled') {
        blindLenses.push(item.value);
        tokensIn += item.value.tokensIn;
        tokensOut += item.value.tokensOut;
        if (item.value.tokensIn > 0 || item.value.tokensOut > 0) {
          isr.remainingBudget.aiCallsUsed += 1;
        }
      }
    }
  }

  syncBudgetElapsed(isr.remainingBudget);
  return {
    snapshot,
    blindLenses,
    mavStopped,
    mavStoppedReason,
    frontierProbesExecuted,
    snapshotSliceFallbackCount,
    tokensIn,
    tokensOut,
    aborted: Boolean(abortSignal.aborted),
  };
}
