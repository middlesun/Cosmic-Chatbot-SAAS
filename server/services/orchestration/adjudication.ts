/**
 * CosmicCouncil Shared Orchestration Runtime — O09 Counter-Analysis & O10 REFINE (K10)
 *
 * Implements:
 * - O09 Adversarial Counter-Analysis (deterministic K10 challenges + optional LLM falsification)
 * - O10 REFINE Adjudication invoking deterministic P1 `evaluateK10Adjudication` (0 LLM calls!)
 * - Strict Western guard (Western skips Vedic K10 adjudication; may still run text-only O09 critique)
 * - Cold-isolate `isCoreRehydrated` provisional bound (`OPS-008` — never treats stubbed core as complete)
 * - Full K01 root-lineage evidenceRef preservation (up to 12 refs instead of truncated 3)
 * - Real validated AT01–AT08 tool-ID bounded follow-up gap loop (1 on D1–D3, up to 2 on D4–D5)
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
import { getCapabilitySpec } from '../analyticalToolkit/capabilityRegistry';
import type { AnalyticalToolkitGateway } from '../analyticalToolkit/gateway';
import { isRegisteredAnalyticalToolId } from '../analyticalToolkit/toolIds';
import type {
  AnalyticalFinding,
  RegisteredAnalyticalToolId,
  SnapshotBundle,
} from '../analyticalToolkit/types';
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
  const cleanRefs = f.evidenceRefs.filter((r) => r && !r.includes('__core_stub__'));
  // Preserve up to 12 root evidence refs (Phase 1 fix: previous slice(0, 3) broke K01 lineage dedup!)
  const rootOrigins = cleanRefs.length > 0 ? cleanRefs.slice(0, 12) : [`root:${f.id}`];
  return {
    id: f.id,
    propositionRef: f.propositionRef,
    methodologyRef: f.methodologyRef,
    chartFrame: f.chartFrame,
    observation: f.observation,
    analyticalClaim: f.analyticalClaim,
    direction: f.direction,
    qualificationStatus: f.qualificationStatus,
    evidenceRefs: cleanRefs,
    k01RootOriginIds: rootOrigins,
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

function resolveGapFollowUpToolId(
  recommendedToolOrData: string | undefined,
  rationale: string,
  alreadySucceeded: ReadonlySet<string>
): RegisteredAnalyticalToolId | null {
  const rawToken = String(recommendedToolOrData || '').trim();
  if (rawToken && isRegisteredAnalyticalToolId(rawToken)) {
    const spec = getCapabilitySpec(rawToken);
    if (spec && spec.status !== 'unavailable' && spec.status !== 'incompatible' && !alreadySucceeded.has(rawToken)) {
      return rawToken;
    }
  }

  const gapText = `${rawToken} ${rationale}`.toLowerCase();
  const candidates: Array<{ re: RegExp; toolId: RegisteredAnalyticalToolId }> = [
    { re: /compare.*window|pareto|two\s+window/, toolId: 'compareTimingWindows' },
    { re: /candidate\s+window|timing\s+window|find.*window/, toolId: 'findCandidateWindows' },
    { re: /convergen|concordance|lomo|loco|multi[\s-]?clock/, toolId: 'getTimingConvergence' },
    { re: /transit|gochar|retrograde|episode/, toolId: 'getTransitIntelligence' },
    { re: /period\s+lord|tpap|co[\s-]?period/, toolId: 'getPeriodLordIntelligence' },
    { re: /dasha|antardasha|vimshottari|temporal|timing/, toolId: 'getCurrentPeriods' },
    { re: /retrospective|historical|bitemporal|past\s+anchor/, toolId: 'reconstructHistoricalState' },
    { re: /conflict|contradict|cf\d{2}|tension/, toolId: 'getConflictIntelligence' },
    { re: /bottleneck|single\s+point|failure/, toolId: 'getStructuralBottlenecks' },
    { re: /constraint|prerequisite|gate/, toolId: 'getDomainConstraints' },
    { re: /alternative\s+path|backup\s+route/, toolId: 'getAlternativePathways' },
    { re: /kp|sub[\s-]?lord|cusp/, toolId: 'investigateKP' },
    { re: /jaimini|karaka|karakamsa/, toolId: 'investigateJaimini' },
    { re: /ashtakavarga|sav|bav|bindu/, toolId: 'investigateAshtakavarga' },
    { re: /varga|divisional|navamsa|dashamsa|d9|d10|d7|d4|d2/, toolId: 'getDivisionalChart' },
    { re: /reliability|sensitivity|birth[\s-]?time|q08/, toolId: 'getChartReliability' },
    { re: /house|bhavesha|lord/, toolId: 'getHouseIntelligence' },
    { re: /domain|deliverabil/, toolId: 'getDomainIntelligence' },
    { re: /dosha|cancellation|mitigat/, toolId: 'getDoshaInventory' },
    { re: /yoga|config/, toolId: 'getConfigurationDeliverability' },
  ];

  for (const entry of candidates) {
    if (entry.re.test(gapText) && !alreadySucceeded.has(entry.toolId)) {
      const spec = getCapabilitySpec(entry.toolId);
      if (spec && spec.status !== 'unavailable' && spec.status !== 'incompatible') {
        return entry.toolId;
      }
    }
  }
  return null;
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
  /** Reserved slot: O10 REFINE (`evaluateK10Adjudication`) is deterministic and executes 0 LLM calls. */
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

  // STRICT TRADITION GUARD: Western/Hellenistic turns NEVER invoke Vedic K10 adjudication!
  // They may still run text-only O09 counter-analysis critique over Tropical blind lenses on deep audits.
  if (policy.tradition === 'western') {
    const shouldRunWesternCounter =
      !plan.isConversationalZeroTool &&
      !abortSignal.aborted &&
      Boolean(llmAdapter) &&
      blindLenses.some((l) => l.ok && l.summary) &&
      isr.remainingBudget.aiCallsRemaining > 1 &&
      ((executionMode === 'comprehensive' && (plan.depth === 'D3' || plan.depth === 'D4' || plan.depth === 'D5')) ||
        (executionMode === 'adaptive_multipass' && (plan.depth === 'D4' || plan.depth === 'D5')));

    if (shouldRunWesternCounter && llmAdapter) {
      try {
        const refineBase =
          params.refineOverridePrompt?.trim() || DEFAULT_COMPANION_ANALYSIS_REFINE_PROMPT;
        const lensText = blindLenses
          .filter((l) => l.ok && l.summary)
          .map((l) => `[${l.lensTitle}] ${l.summary.slice(0, 420)}`)
          .join('\n');
        const res = await llmAdapter.complete({
          stage: 'counter_analysis',
          model: counterAnalysisModel,
          system: `${refineBase}\nTradition: Tropical Western / Hellenistic ONLY (never mention Sidereal/Vedic concepts).\nPractitioner Refinement Philosophy: ${policy.refinementPhilosophy || 'Challenge unsupported certainty with orb/sect/cusp caveats.'}`,
          messages: [
            {
              role: 'user',
              content: `User Question: ${userPrompt.slice(0, 400)}\n\nTROPICAL LENS SUMMARIES:\n${lensText}\n\nProvide 2–4 concise falsification / caveat checks (max 140 words) highlighting where certainty should be qualified.`,
            },
          ],
          maxTokens: 240,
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
        if (res.text.trim()) llmCritiqueSummary = res.text.trim();
      } catch {
        llmCounterExecuted = false;
      }
    }

    isr.adjudicationStatus.llmCounterAnalysisExecuted = llmCounterExecuted;
    syncBudgetElapsed(isr.remainingBudget);
    return {
      k10Bundle: null,
      counterAnalysis: {
        executed: llmCounterExecuted,
        challenges: [],
        llmCritiqueSummary,
        materialDowngradesTriggered: 0,
        tokensIn,
        tokensOut,
        latencyMs: Date.now() - t0,
      },
      boundedFollowUpExecuted: false,
      tokensIn,
      tokensOut,
      aborted: Boolean(abortSignal.aborted),
    };
  }

  const shouldRunRefine =
    !plan.isConversationalZeroTool &&
    !plan.isDeterministicFactualChartLookup &&
    policy.tradition === 'vedic' &&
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

  const isCoreRehydrated = Boolean(snapshot?.natalBundle?.isCoreRehydrated);
  if (isCoreRehydrated) {
    if (isr.dependabilityProfile.trustCeiling === 'usable') {
      isr.dependabilityProfile.trustCeiling = 'provisional';
    }
    if (!isr.dependabilityProfile.provisionalTags.includes('core_rehydrated_partial_bundle')) {
      isr.dependabilityProfile.provisionalTags.push('core_rehydrated_partial_bundle');
    }
    const coreNote =
      'Adjudication ran on a cold-isolate core-rehydrated bundle supplemented by persisted snapshot slices — full in-memory natal lineage arrays remain bounded and verdicts are capped to conditional/provisional.';
    if (!isr.dependabilityProfile.disclosures.includes(coreNote)) {
      isr.dependabilityProfile.disclosures.push(coreNote);
    }
  }

  // External challenge hook propagates O08 birth-time risk + OPS-008 cold-isolate core-rehydration bound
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
    if (isCoreRehydrated) {
      extraChallenges.push({
        challengeId: `chal_core_${ctx.proposition.propositionId}`,
        propositionId: ctx.proposition.propositionId,
        category: 'precision_challenge',
        severity: 'moderate',
        targetClaimOrFindingId: ctx.proposition.statement,
        disconfirmingHypothesis:
          'Cold-isolate execution used slim NatalTemporalCore plus persisted snapshot slices rather than full unstubbed in-memory natal kernel arrays.',
        triggerSource: 'external_runtime_hook',
        supportingEvidenceIds: [],
        ruleRefs: ['OPS-008'],
        challengeOutcome: 'flags_sensitivity_boundary',
        impactedVerdictFloor: 'conditional',
        rationale:
          'core_rehydrated_partial_evidence_bound: Verdict floor capped at conditional until full canonical in-memory lineage check is present.',
      });
    }
    return extraChallenges;
  };

  // Pure deterministic O10 REFINE adjudication (0 LLM calls!)
  const runK10Pass = () => {
    const engine = snapshot!.engineResult!;
    const cleanExternalFindings = isr.establishedFindings
      .filter((f) => !f.id.includes('__core_stub__') && !f.observation.includes('__core_stub__'))
      .map(toK10InvestigationFinding);
    return evaluateK10Adjudication({
      k01ToK07: engine.k01ToK07!,
      q07q08: engine.q07q08!,
      k08Deliverability: engine.k08!,
      propositions: plan.propositions.length > 0 ? plan.propositions : undefined,
      externalFindings: cleanExternalFindings,
      externalChallengeHook: externalHook,
      maxFollowUpGapsPerProposition: 2,
    });
  };

  let k10Bundle = runK10Pass();

  // Bounded follow-up gap request loop (1 on D1–D3, up to 2 on D4–D5) with real validated AT01–AT08 tool-ID routing
  if (
    !abortSignal.aborted &&
    gateway &&
    profileId &&
    isr.remainingBudget.boundedFollowUpLimit > 0 &&
    k10Bundle.summaryCounts.followUpGapsRaised > 0
  ) {
    const alreadySucceeded = new Set<string>(
      isr.completedInvestigations.filter((c) => c.ok && c.findingsAdded > 0).map((c) => c.toolId)
    );
    const allGaps = k10Bundle.propositionResults.flatMap((r) =>
      r.verdict.followUpGapRequests.map((g) => ({
        gap: g,
        proposition: r.proposition,
      }))
    );

    let anyFollowUpAdded = false;
    for (const item of allGaps) {
      if (abortSignal.aborted) break;
      if (isr.remainingBudget.boundedFollowUpUsed >= isr.remainingBudget.boundedFollowUpLimit) break;

      const candidateTool = resolveGapFollowUpToolId(
        item.gap.recommendedToolOrData,
        item.gap.rationale,
        alreadySucceeded
      );
      if (!candidateTool) continue;

      const spec = getCapabilitySpec(candidateTool);
      try {
        isr.remainingBudget.boundedFollowUpUsed += 1;
        boundedFollowUpExecuted = true;
        alreadySucceeded.add(candidateTool);
        const gapResp = await gateway.executeTool({
          actorUserId,
          actorIsAdmin,
          profileId,
          toolId: candidateTool,
          retrievalDepth: 'R2',
          referenceDateIso: plan.temporalHorizon?.retrospectiveDateIso || referenceDateIso,
          targetHouse: item.proposition.targetHouses?.[0] || 10,
          domainId:
            item.proposition.domain === 'career' ||
            item.proposition.domain === 'wealth' ||
            item.proposition.domain === 'relationships'
              ? item.proposition.domain
              : undefined,
          dimension: spec?.requiresExplicitDimension ? 'q02_ph_d01_intrinsic_capacity' : undefined,
          astrologerRef: policy.actorSlug,
          allowLazyV2Bridge: true,
        });
        addToolResponseToISR({
          isr,
          toolResponse: gapResp,
          reason: `Bounded REFINE gap follow-up (${candidateTool}): ${item.gap.rationale}`,
          stepIndex: isr.completedInvestigations.length + 1,
          toolArgs: {
            boundedFollowUp: true,
            targetHouse: item.proposition.targetHouses?.[0] || 10,
            ...(item.proposition.domain === 'career' ||
            item.proposition.domain === 'wealth' ||
            item.proposition.domain === 'relationships'
              ? { domainId: item.proposition.domain }
              : {}),
            ...(spec?.requiresExplicitDimension
              ? { dimension: 'q02_ph_d01_intrinsic_capacity' }
              : {}),
            referenceDateIso: plan.temporalHorizon?.retrospectiveDateIso || referenceDateIso,
          },
        });
        anyFollowUpAdded = true;
        if (gapResp.error?.details?.snapshotPending === true) break;
      } catch {
        // Non-fatal follow-up error; retain primary K10 bundle
      }
    }

    if (anyFollowUpAdded) {
      k10Bundle = runK10Pass();
    }
  }

  // O09 Adversarial Counter-Analysis LLM Critique on deep/comprehensive modes when budget allows
  const shouldRunLlmCounter =
    !abortSignal.aborted &&
    Boolean(llmAdapter) &&
    isr.remainingBudget.aiCallsRemaining > 1 &&
    ((executionMode === 'comprehensive' &&
      (plan.depth === 'D2' || plan.depth === 'D3' || plan.depth === 'D4' || plan.depth === 'D5')) ||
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
            content: `User Question: ${userPrompt.slice(0, 400)}\n\nK10 ADJUDICATION VERDICTS:\n${verdictsSummary}\n\nISOLATED LENS SUMMARIES:\n${lensText || '(none)'}\n\nProvide 2–4 concise falsification / caveat checks (max 140 words) highlighting where certainty should be qualified.`,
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
