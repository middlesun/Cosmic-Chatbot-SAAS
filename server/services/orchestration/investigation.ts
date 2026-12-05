/**
 * CosmicCouncil Shared Orchestration Runtime — O05–O08 Progressive Investigation & Blind Lenses
 *
 * Implements:
 * - O05 Progressive R0–R3 Retrieval via Analytical Toolkit Gateway (0 credits, lazy V2 bridge, explicit legacy fallback)
 * - O06 Investigation Frontier & Marginal Analytical Value (MAV) loop stopping
 * - O07 Blind Parallel Investigation Lenses (evolving deepCouncilAudit pattern + Level A/B/C policy independence)
 * - O08 Dependability & Robustness Governance (Q08 birth-time sensitivity ceilings)
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import type { AnalyticalToolkitGateway } from '../analyticalToolkit/gateway';
import type {
  AnalyticalToolResponse,
  SnapshotBundle,
  ToolkitProfileRepository,
} from '../analyticalToolkit/types';
import { resolveOrBridgeSnapshotBundle } from '../analyticalToolkit/v2UpgradeBridge';
import { addToolResponseToISR, syncBudgetElapsed } from './isr';
import type {
  BlindLensOutcome,
  InvestigationStateRecord,
  OrchestrationLlmAdapter,
  OrchestrationPolicyProfile,
  TaskFramingAndPlan,
} from './types';

export const DEFAULT_COMPANION_ANALYSIS_INVESTIGATION_PROMPT = `INDEPENDENT BLIND INVESTIGATION LENS (O07):
Examine ONLY the verified evidence and your specific analytical slice below.
- Do NOT invent degrees, divisional positions, house cusps, or timing dates not explicitly present.
- Apply this practitioner's unique specialist methodology and diagnostic discipline.
- Flag genuine structural tensions, missing inputs, or birth-time precision caveats clearly.
- Output concise, high-signal structured bullet observations (max ~240 words).`;

export interface InvestigationStageResult {
  snapshot: SnapshotBundle | null;
  blindLenses: BlindLensOutcome[];
  mavStopped: boolean;
  mavStoppedReason: string;
  tokensIn: number;
  tokensOut: number;
  aborted: boolean;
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

  if (plan.isConversationalZeroTool || plan.plannedTools.length === 0) {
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
      tokensIn: 0,
      tokensOut: 0,
      aborted: Boolean(abortSignal.aborted),
    };
  }

  // O05 + O06: Progressive R0->R3 retrieval with Marginal Analytical Value (MAV) loop stopping
  if (gateway && profileId) {
    onStatus?.('Checking chart structure...');
    let stepIndex = 0;
    let consecutiveZeroGainSteps = 0;
    const seenToolSignatures = new Set<string>();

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

      const sig = `${planned.toolId}|${planned.retrievalDepth}|${planned.subject || ''}|${planned.targetHouse || ''}|${planned.domainId || ''}|${planned.division || ''}|${planned.dimension || ''}`;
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
        referenceDateIso,
        methodology: planned.methodology,
        dimension: planned.dimension,
        subject: planned.subject,
        targetHouse: planned.targetHouse,
        domainId: planned.domainId,
        division: planned.division,
        astrologerRef: policy.actorSlug,
        allowLazyV2Bridge: true,
      });

      addToolResponseToISR({
        isr,
        toolResponse: resp,
        reason: planned.reason,
        stepIndex,
      });

      const gainedFindings = isr.establishedFindings.length - beforeFindingsCount;
      if (gainedFindings === 0 && resp.ok) {
        consecutiveZeroGainSteps += 1;
      } else {
        consecutiveZeroGainSteps = 0;
      }

      // MAV Stopping Criterion: stop extra optional probes once marginal value drops to zero
      // after initial baseline + primary domain probes (while honoring D4 minimum 2 probes).
      const minBaselineProbes = plan.depth === 'D4' || plan.depth === 'D5' ? 3 : 2;
      if (
        plan.budget.executionMode === 'adaptive_multipass' &&
        stepIndex >= minBaselineProbes &&
        consecutiveZeroGainSteps >= 2
      ) {
        mavStopped = true;
        mavStoppedReason = 'marginal_analytical_value_saturated';
        break;
      }
    }

    // Grab cached SnapshotBundle cleanly via repository + C1-C4 bridge without extra LLM/DB cost
    if (!abortSignal.aborted && params.toolkitRepository) {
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
  if (isr.dependabilityProfile.legacyFallbackUsed && !isr.dependabilityProfile.disclosures.some((d) => /legacy/i.test(d))) {
    isr.dependabilityProfile.disclosures.push(
      'Explicit legacy fallback active for missing V2 quantitative fields — provisional limits respected.'
    );
  }

  isr.sufficiencyStatus.mavStopped = mavStopped;
  isr.sufficiencyStatus.mavStoppedReason = mavStoppedReason;
  syncBudgetElapsed(isr.remainingBudget);

  // O07: Blind Parallel Investigation Lenses (Promise.allSettled)
  if (
    !abortSignal.aborted &&
    llmAdapter &&
    plan.blindLensSpecs.length > 0 &&
    isr.remainingBudget.aiCallsRemaining > 1
  ) {
    onStatus?.('Cross-checking planetary perspectives...');
    const lensBaseSystem =
      params.investigationOverridePrompt?.trim() || DEFAULT_COMPANION_ANALYSIS_INVESTIGATION_PROMPT;

    const evidenceDigest = isr.establishedFindings
      .slice(0, 14)
      .map((f) => `- [${f.chartFrame}] ${f.observation}: ${f.analyticalClaim}`)
      .join('\n');
    const provenanceDigest = `Bridge Status: ${isr.dependabilityProfile.bridgeStatus} | Birth-Time Precision: ${isr.dependabilityProfile.birthTimePrecision} | Legacy Fallback: ${isr.dependabilityProfile.legacyFallbackUsed}`;

    const allowedLensesCount = Math.min(
      plan.blindLensSpecs.length,
      Math.max(0, isr.remainingBudget.aiCallsRemaining - 1) // always preserve >=1 call for EXPRESS!
    );
    const lensesToRun = plan.blindLensSpecs.slice(0, allowedLensesCount);

    const settled = await Promise.allSettled(
      lensesToRun.map(async (lens): Promise<BlindLensOutcome> => {
        const t0 = Date.now();
        try {
          const lensSystem = [
            lensBaseSystem,
            `PRACTITIONER POLICY (${policy.actorDisplayName}):`,
            policy.specialistExpertise ? `Expertise: ${policy.specialistExpertise}` : '',
            `Lens Methodology Focus: ${lens.methodologyFocus}`,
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
                content: `User Question: ${userPrompt.slice(0, 600)}\n\n${provenanceDigest}\n\nVERIFIED FINDINGS:\n${evidenceDigest || '(Use baseline chart context carefully; respect limits.)'}`,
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
    tokensIn,
    tokensOut,
    aborted: Boolean(abortSignal.aborted),
  };
}
