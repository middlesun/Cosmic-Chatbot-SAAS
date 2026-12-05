/**
 * CosmicCouncil Shared Orchestration Runtime — O09 Counter-Analysis & O10 REFINE (K10)
 *
 * Implements:
 * - O09 Adversarial Counter-Analysis (deterministic K10 challenges + optional LLM falsification)
 * - O10 REFINE Adjudication invoking P1 `evaluateK10Adjudication` + `companion_analysis_refine_prompt`
 * - Bounded Follow-Up Gap Request (max 1 extra Toolkit Gateway call per consultation)
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import { evaluateK10Adjudication } from '../analyticalKernel/k10RefineEngine';
import type {
  K10AdjudicationBundle,
  K10CounterAnalysisChallenge,
  K10ExternalChallengeHook,
  K10InvestigationFinding,
} from '../analyticalKernel/k10Types';
import type { AnalyticalToolkitGateway } from '../analyticalToolkit/gateway';
import type { AnalyticalFinding, SnapshotBundle } from '../analyticalToolkit/types';
import { addToolResponseToISR, mergeAdjudicationIntoISR, syncBudgetElapsed } from './isr';
import type {
  BlindLensOutcome,
  CounterAnalysisOutcome,
  InvestigationStateRecord,
  OrchestrationLlmAdapter,
  OrchestrationPolicyProfile,
  TaskFramingAndPlan,
} from './types';

export const DEFAULT_COMPANION_ANALYSIS_REFINE_PROMPT = `ADJUDICATION & EPISTEMIC REFINEMENT (O09–O10 REFINE):
Stress-test all working chart hypotheses against disconfirming evidence, failed structural prerequisites, birth-time sensitivity, and real-life context.
- Never defend an overclaim supported only by weak or duplicate signs.
- Downgrade claims to conditional, constrained, or unsupported when prerequisites fail or contradictions remain unresolved.`;

function toK10InvestigationFinding(f: AnalyticalFinding): K10InvestigationFinding {
  const rootPrefix = f.evidenceRefs.length > 0 ? f.evidenceRefs.slice(0, 3) : [`root:${f.id}`];
  return {
    id: f.id,
    propositionRef: f.propositionRef,
    methodologyRef: f.methodologyRef,
    chartFrame: f.chartFrame,
    observation: f.observation,
    analyticalClaim: f.analyticalClaim,
    direction: f.direction,
    qualificationStatus: f.qualificationStatus,
    evidenceRefs: [...f.evidenceRefs],
    k01RootOriginIds: rootPrefix,
    analyticalMechanismTag: `${f.methodologyRef}_${f.chartFrame}`,
    ruleRefs: [...f.ruleRefs],
    prerequisiteRefs: [...f.prerequisiteRefs],
    contradictionRefs: [...f.contradictionRefs],
    limitations: [...f.limitations],
    followUpQuestions: [...f.followUpQuestions],
    trustCeiling: f.trustCeiling,
    outputCategory: f.outputCategory,
    isProvisional: f.isProvisional,
  };
}

export interface AdjudicationStageResult {
  k10Bundle: K10AdjudicationBundle | null;
  counterAnalysis: CounterAnalysisOutcome;
  boundedFollowUpExecuted: boolean;
  tokensIn: number;
  tokensOut: number;
  aborted: boolean;
}

export async function runAdjudicationAndChallenge(params: {
  actorUserId: string;
  actorIsAdmin?: boolean;
  profileId: string | null;
  referenceDateIso: string;
  userPrompt: string;
  plan: TaskFramingAndPlan;
  isr: InvestigationStateRecord;
  policy: OrchestrationPolicyProfile;
  snapshot: SnapshotBundle | null;
  blindLenses: BlindLensOutcome[];
  gateway: AnalyticalToolkitGateway | null;
  counterAnalysisModel: string;
  refineModel: string;
  refineOverridePrompt?: string | null;
  llmAdapter?: OrchestrationLlmAdapter;
  abortSignal: AbortSignal;
  onStatus?: (msg: string) => void;
}): Promise<AdjudicationStageResult> {
  const {
    actorUserId,
    actorIsAdmin,
    profileId,
    referenceDateIso,
    userPrompt,
    plan,
    isr,
    policy,
    snapshot,
    blindLenses,
    gateway,
    counterAnalysisModel,
    llmAdapter,
    abortSignal,
    onStatus,
  } = params;

  const t0 = Date.now();
  let tokensIn = 0;
  let tokensOut = 0;
  let llmCritiqueSummary: string | null = null;
  let llmCounterExecuted = false;
  let boundedFollowUpExecuted = false;

  const executionMode = plan.budget.executionMode;
  const shouldRunRefine =
    !plan.isConversationalZeroTool &&
    Boolean(
      snapshot?.engineResult?.k01ToK07 &&
        snapshot.engineResult.q07q08 &&
        snapshot.engineResult.k08
    ) &&
    (plan.budget.refineRequired ||
      executionMode === 'comprehensive' ||
      (executionMode === 'adaptive_multipass' &&
        (plan.depth === 'D2' || plan.depth === 'D3' || plan.depth === 'D4' || plan.depth === 'D5') &&
        policy.verifyContradictions));

  if (!shouldRunRefine || abortSignal.aborted) {
    syncBudgetElapsed(isr.remainingBudget);
    return {
      k10Bundle: null,
      counterAnalysis: {
        executed: false,
        challenges: [],
        llmCritiqueSummary: null,
        materialDowngradesTriggered: 0,
        tokensIn: 0,
        tokensOut: 0,
        latencyMs: Date.now() - t0,
      },
      boundedFollowUpExecuted: false,
      tokensIn: 0,
      tokensOut: 0,
      aborted: Boolean(abortSignal.aborted),
    };
  }

  onStatus?.('Adjudicating contradictions & sensitivity...');

  // External challenge hook propagates O08 birth-time risk + practitioner refinement philosophy
  const externalHook: K10ExternalChallengeHook = (ctx) => {
    const extraChallenges: K10CounterAnalysisChallenge[] = [];
    if (isr.dependabilityProfile.sensitivityRiskDowngrade) {
      extraChallenges.push({
        challengeId: `chal_bta_${ctx.proposition.propositionId}`,
        propositionId: ctx.proposition.propositionId,
        category: 'precision_challenge',
        severity: 'major',
        targetClaimOrFindingId: ctx.proposition.statement,
        disconfirmingHypothesis: `Lagna/KP cusp-sensitive conclusions may shift across an unverified birth-time window (${isr.dependabilityProfile.birthTimePrecision}).`,
        triggerSource: 'external_runtime_hook',
        supportingEvidenceIds: [],
        ruleRefs: ['R09.08'],
        challengeOutcome: 'flags_sensitivity_boundary',
        impactedVerdictFloor: 'conditional',
        rationale: `Birth time precision is "${isr.dependabilityProfile.birthTimePrecision}" — Lagna/KP cusp-sensitive claims downgraded to conditional/provisional.`,
      });
    }
    return extraChallenges;
  };

  const runK10Pass = () => {
    const engine = snapshot!.engineResult!;
    const externalFindings = isr.establishedFindings.map(toK10InvestigationFinding);
    return evaluateK10Adjudication({
      k01ToK07: engine.k01ToK07!,
      q07q08: engine.q07q08!,
      k08Deliverability: engine.k08!,
      propositions: plan.propositions.length > 0 ? plan.propositions : undefined,
      externalFindings,
      externalChallengeHook: externalHook,
      maxFollowUpGapsPerProposition: 2,
    });
  };

  let k10Bundle = runK10Pass();

  // Bounded follow-up gap request (max 1 extra Gateway pass) when unresolved gaps exist
  if (
    !abortSignal.aborted &&
    gateway &&
    profileId &&
    isr.remainingBudget.boundedFollowUpUsed < isr.remainingBudget.boundedFollowUpLimit &&
    k10Bundle.summaryCounts.followUpGapsRaised > 0
  ) {
    const firstGap = k10Bundle.propositionResults
      .flatMap((r) => r.verdict.followUpGapRequests)
      .find((g) => g.recommendedToolOrData);

    if (firstGap) {
      const gapText = `${firstGap.recommendedToolOrData} ${firstGap.rationale}`;
      const candidateTool =
        /reliability|sensitivity|birth/i.test(gapText)
          ? 'getChartReliability'
          : /house|lord/i.test(gapText)
          ? 'getHouseIntelligence'
          : 'getConfigurationDeliverability';

      try {
        isr.remainingBudget.boundedFollowUpUsed += 1;
        boundedFollowUpExecuted = true;
        const gapResp = await gateway.executeTool({
          actorUserId,
          actorIsAdmin,
          profileId,
          toolId: candidateTool,
          retrievalDepth: 'R2',
          referenceDateIso,
          targetHouse: plan.propositions[0]?.targetHouses?.[0] || 10,
          astrologerRef: policy.actorSlug,
          allowLazyV2Bridge: true,
        });
        addToolResponseToISR({
          isr,
          toolResponse: gapResp,
          reason: `Bounded REFINE gap follow-up: ${firstGap.rationale}`,
          stepIndex: isr.completedInvestigations.length + 1,
        });
        k10Bundle = runK10Pass();
      } catch {
        // Non-fatal follow-up error; retain primary K10 bundle
      }
    }
  }

  // O09 Adversarial Counter-Analysis LLM Critique on deep/comprehensive modes when budget allows
  const shouldRunLlmCounter =
    !abortSignal.aborted &&
    Boolean(llmAdapter) &&
    isr.remainingBudget.aiCallsRemaining > 1 &&
    ((executionMode === 'comprehensive' && (plan.depth === 'D2' || plan.depth === 'D3' || plan.depth === 'D4' || plan.depth === 'D5')) ||
      (executionMode === 'adaptive_multipass' && (plan.depth === 'D4' || plan.depth === 'D5')));

  if (shouldRunLlmCounter && llmAdapter) {
    try {
      const refineBase =
        params.refineOverridePrompt?.trim() || DEFAULT_COMPANION_ANALYSIS_REFINE_PROMPT;
      const verdictsSummary = k10Bundle.propositionResults
        .map(
          (r) =>
            `- ${r.proposition.title}: ${r.verdict.initialProposedVerdict} -> ${r.verdict.adjudicatedVerdict} (${r.verdict.constraintsAndBottlenecks.slice(0, 2).join('; ') || 'no major constraint'})`
        )
        .join('\n');
      const lensText = blindLenses
        .filter((l) => l.ok && l.summary)
        .map((l) => `[${l.lensTitle}] ${l.summary.slice(0, 380)}`)
        .join('\n');

      const res = await llmAdapter.complete({
        stage: 'counter_analysis',
        model: counterAnalysisModel,
        system: `${refineBase}\nPractitioner Refinement Philosophy: ${policy.refinementPhilosophy || 'Challenge unsupported optimism or fatalism with chart truth.'}`,
        messages: [
          {
            role: 'user',
            content: `User Question: ${userPrompt.slice(0, 400)}\n\nK10 ADJUDICATION VERDICTS:\n${verdictsSummary}\n\nLENS SUMMARIES:\n${lensText || '(none)'}\n\nProvide 2–4 concise falsification / caveat checks (max 140 words) highlighting where certainty should be qualified.`,
          },
        ],
        maxTokens: 260,
        temperature: 0.15,
        disableReasoning: true,
        abortSignal,
      });

      llmCounterExecuted = !res.aborted;
      tokensIn += res.tokensIn;
      tokensOut += res.tokensOut;
      if (res.tokensIn > 0 || res.tokensOut > 0) {
        isr.remainingBudget.aiCallsUsed += 1;
      }
      if (res.text.trim()) {
        llmCritiqueSummary = res.text.trim();
      }
    } catch {
      llmCounterExecuted = false;
    }
  }

  mergeAdjudicationIntoISR({
    isr,
    k10Bundle,
    llmCounterAnalysisExecuted: llmCounterExecuted,
    boundedFollowUpExecuted,
  });

  const allChallenges = k10Bundle.propositionResults.flatMap((r) => r.counterAnalysisChallenges);
  const materialDowngrades = k10Bundle.summaryCounts.verdictsChangedByRefine;

  syncBudgetElapsed(isr.remainingBudget);

  return {
    k10Bundle,
    counterAnalysis: {
      executed: true,
      challenges: allChallenges,
      llmCritiqueSummary,
      materialDowngradesTriggered: materialDowngrades,
      tokensIn,
      tokensOut,
      latencyMs: Date.now() - t0,
    },
    boundedFollowUpExecuted,
    tokensIn,
    tokensOut,
    aborted: Boolean(abortSignal.aborted),
  };
}
