/**
 * CosmicCouncil Shared Adaptive Orchestration Runtime (O01–O12)
 *
 * Converges Chart Analysis (Council) & AI Astrologers (Companions) onto one shared
 * runtime with:
 * - O01–O04 Task Framing, 25 Canonical Archetypes, Decoupled D0–D5 Depth & Capability Exposure
 * - O05–O08 Progressive R0–R3 Retrieval via Analytical Toolkit Gateway, Frontier Probes,
 *           Coverage-Aware MAV Stopping, Isolated Blind Parallel Lenses, & Q08 Dependability
 * - O09–O10 Adversarial Counter-Analysis & K10 REFINE Adjudication (bounded gap follow-ups)
 * - EXPRESS Strictly Separated Synthesis + Tightened Word-Boundary EntityRef Citations
 * - O11 C5 Memory Extraction ('independent' vs 'shared')
 * - O12 Budget Governance, Stage Model Overrides, AbortSignal Cancellation & Coverage Telemetry
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import { createAnalyticalToolkitGateway } from '../analyticalToolkit/gateway';
import {
  createOpenRouterCompletion,
  streamOpenRouterCompletion,
} from '../openrouter';
import { runAdjudicationAndChallenge } from './adjudication';
import { runExpressionSynthesis } from './expression';
import { runTaskFramingAndPlanning } from './framing';
import { runProgressiveInvestigation } from './investigation';
import {
  buildAuthorizedCitationsFromEntityRefs,
  createInitialISR,
  syncBudgetElapsed,
} from './isr';
import { extractO11MemoryArtifacts } from './memory';
import { createSupabaseToolkitRepository } from './supabaseToolkitRepo';
import type {
  OrchestrationLlmAdapter,
  OrchestrationRunInput,
  OrchestrationRunResult,
  OrchestrationStageTelemetry,
} from './types';

export function createOpenRouterOrchestrationAdapter(): OrchestrationLlmAdapter {
  return {
    async complete(input) {
      const res = await createOpenRouterCompletion({
        model: input.model,
        system: input.system,
        messages: input.messages,
        maxTokens: input.maxTokens,
        temperature: input.temperature,
        jsonMode: input.jsonMode,
        disableReasoning: input.disableReasoning,
        abortSignal: input.abortSignal,
      });
      return {
        text: res.text,
        tokensIn: res.tokensIn,
        tokensOut: res.tokensOut,
        finishReason: null,
      };
    },
    async stream(input) {
      const res = await streamOpenRouterCompletion({
        model: input.model,
        system: input.system,
        messages: input.messages,
        maxTokens: input.maxTokens,
        temperature: input.temperature,
        disableReasoning: input.disableReasoning,
        abortSignal: input.abortSignal,
        onChunk: input.onChunk,
      });
      return {
        text: res.fullText,
        tokensIn: res.tokensIn,
        tokensOut: res.tokensOut,
        finishReason: res.finishReason,
        aborted: res.aborted,
      };
    },
  };
}

export function estimateOrchestrationCostUsd(
  tokensIn: number,
  tokensOut: number,
  modelId: string
): number {
  const lower = String(modelId || '').toLowerCase();
  const isProOrSonnet =
    lower.includes('pro') ||
    lower.includes('sonnet') ||
    lower.includes('gpt-4.1') ||
    lower.includes('opus');
  const inPer1M = isProOrSonnet ? 2.5 : 0.15;
  const outPer1M = isProOrSonnet ? 10.0 : 0.6;
  const usd = (tokensIn / 1_000_000) * inPer1M + (tokensOut / 1_000_000) * outPer1M;
  return Number(usd.toFixed(6));
}

export async function executeO01O12Orchestration(
  input: OrchestrationRunInput
): Promise<OrchestrationRunResult> {
  const overallStartMs = Date.now();
  const referenceDateIso = input.referenceDateIso || new Date().toISOString().slice(0, 10);
  const llmAdapter = input.llmAdapter || createOpenRouterOrchestrationAdapter();
  const stageTelemetry: OrchestrationStageTelemetry[] = [];

  const repository =
    input.toolkitRepository ??
    (input.profile
      ? createSupabaseToolkitRepository({
          id: input.profile.id,
          user_id: input.actorUserId,
          name: input.profile.name,
          short_name: input.profile.short_name ?? null,
          is_activated: input.profile.is_activated ?? null,
          birth_date: input.profile.birth_date,
          birth_time: input.profile.birth_time,
          birth_city: input.profile.birth_city,
          birth_state: input.profile.birth_state ?? null,
          birth_country: input.profile.birth_country,
          latitude: input.profile.latitude ?? null,
          longitude: input.profile.longitude ?? null,
          timezone_offset: input.profile.timezone_offset ?? null,
          updated_at: input.profile.updated_at ?? null,
          analytical_updated_at: input.profile.analytical_updated_at ?? null,
          chart_json: (input.profile.chart_json as unknown as Record<string, unknown> | null) ?? null,
          canonical_layer_a_json:
            (input.profile.canonical_layer_a_json as unknown as Record<string, unknown> | null) ?? null,
        })
      : null);

  const gateway = repository ? createAnalyticalToolkitGateway(repository) : null;
  const hasChart = Boolean(
    input.profile && (input.profile.chart_json || input.profile.chart_text_context?.trim())
  );
  const hasAttachments = Boolean(input.attachments && input.attachments.length > 0);

  // ── STAGE 1: O01–O04 Task Framing, Adaptive D0–D5 Depth, Plan & Capability Exposure ──
  const frameStart = Date.now();
  const plan = await runTaskFramingAndPlanning({
    userPrompt: input.userPrompt,
    policy: input.policy,
    hasChart,
    referenceDateIso,
    technicalDirective: input.technicalDirective,
    historyMessages: input.historyMessages,
    isListenOnly: false,
    hasAttachments,
    framingModel: input.stageModels.framing,
    taskFrameOverridePrompt: input.engineOverrides?.companion_analysis_task_frame_prompt,
    llmAdapter,
    abortSignal: input.abortSignal,
  });

  stageTelemetry.push({
    stageKey: 'O01_O04_FRAME_PLAN',
    label: 'O01–O04 Framing, Depth & Tool Plan',
    status: input.abortSignal.aborted ? 'aborted' : 'executed',
    latencyMs: Date.now() - frameStart,
    tokensIn: plan.framingTokensIn,
    tokensOut: plan.framingTokensOut,
    modelUsed: plan.framingTokensIn > 0 ? plan.framingModelUsed : null,
    notes: `mode=${plan.budget.executionMode} depth=${plan.depth} archetypes=${plan.archetypeIds.join(',') || 'none'} lens=${plan.focusedLens || 'none'} source=${plan.decompositionSource} plannedTools=${plan.plannedTools.length}`,
  });

  const isr = createInitialISR({
    profileId: input.profile?.id || 'no_profile',
    referenceDateIso,
    plan,
    birthTime: input.profile?.birth_time,
    birthTimeAccuracy: input.profile?.life_context_json?.birth_time_accuracy,
    hasLegacyChart: hasChart,
  });

  // ── STAGE 2: O05–O08 Progressive Retrieval, Frontier, MAV, Isolated Blind Lenses & Q08 ──
  const invStart = Date.now();
  const investigation = await runProgressiveInvestigation({
    actorUserId: input.actorUserId,
    actorIsAdmin: input.actorIsAdmin,
    profileId: input.profile?.id || null,
    referenceDateIso,
    userPrompt: input.userPrompt,
    plan,
    isr,
    policy: input.policy,
    gateway,
    toolkitRepository: repository,
    legacyChartContextText: input.legacyChartContextText,
    investigationModel: input.stageModels.investigation,
    investigationOverridePrompt: input.engineOverrides?.companion_analysis_investigation_prompt,
    llmAdapter,
    abortSignal: input.abortSignal,
    onStatus: input.onStatus,
  });

  stageTelemetry.push({
    stageKey: 'O05_O08_INVESTIGATE',
    label: 'O05–O08 Toolkit Retrieval, MAV & Blind Lenses',
    status: input.abortSignal.aborted
      ? 'aborted'
      : plan.isConversationalZeroTool ||
        (plan.budget.executionMode === 'single_pass' && investigation.blindLenses.length === 0) ||
        (plan.tradition === 'western' && investigation.blindLenses.length === 0)
      ? 'skipped'
      : 'executed',
    latencyMs: Date.now() - invStart,
    tokensIn: investigation.tokensIn,
    tokensOut: investigation.tokensOut,
    modelUsed:
      investigation.blindLenses.length > 0 ? input.stageModels.investigation : null,
    notes: `tools=${isr.completedInvestigations.length}/${plan.budget.toolCeiling} frontier=${investigation.frontierProbesExecuted} sliceHits=${investigation.snapshotSliceFallbackCount} lenses=${investigation.blindLenses.length} mav=${investigation.mavStoppedReason}`,
  });

  // ── STAGE 3 & 4: O09 Adversarial Counter-Analysis & O10 K10 REFINE Adjudication ──
  const adjStart = Date.now();
  const adjudication = await runAdjudicationAndChallenge({
    actorUserId: input.actorUserId,
    actorIsAdmin: input.actorIsAdmin,
    profileId: input.profile?.id || null,
    referenceDateIso,
    userPrompt: input.userPrompt,
    plan,
    isr,
    policy: input.policy,
    snapshot: investigation.snapshot,
    blindLenses: investigation.blindLenses,
    gateway,
    counterAnalysisModel: input.stageModels.counter_analysis,
    refineModel: input.stageModels.refine,
    refineOverridePrompt: input.engineOverrides?.companion_analysis_refine_prompt,
    llmAdapter,
    abortSignal: input.abortSignal,
    onStatus: input.onStatus,
  });

  stageTelemetry.push({
    stageKey: 'O09_CHALLENGE',
    label: 'O09 Counter-Analysis Challenge',
    status: input.abortSignal.aborted
      ? 'aborted'
      : adjudication.counterAnalysis.executed
      ? 'executed'
      : 'skipped',
    latencyMs: adjudication.counterAnalysis.latencyMs,
    tokensIn: adjudication.counterAnalysis.tokensIn,
    tokensOut: adjudication.counterAnalysis.tokensOut,
    modelUsed: adjudication.counterAnalysis.llmCritiqueSummary
      ? input.stageModels.counter_analysis
      : null,
    notes: `challenges=${adjudication.counterAnalysis.challenges.length} llm=${Boolean(
      adjudication.counterAnalysis.llmCritiqueSummary
    )}`,
  });

  stageTelemetry.push({
    stageKey: 'O10_REFINE',
    label: 'O10 K10 REFINE Adjudication (Deterministic)',
    status: input.abortSignal.aborted
      ? 'aborted'
      : adjudication.k10Bundle
      ? 'executed'
      : 'skipped',
    latencyMs: Math.max(0, Date.now() - adjStart - adjudication.counterAnalysis.latencyMs),
    tokensIn: 0,
    tokensOut: 0,
    modelUsed: null,
    notes: adjudication.k10Bundle
      ? `verdicts=${adjudication.k10Bundle.summaryCounts.propositionsAdjudicated} changed=${adjudication.k10Bundle.summaryCounts.verdictsChangedByRefine} followUp=${adjudication.boundedFollowUpExecuted}`
      : plan.tradition === 'western'
      ? 'skipped_western_tradition'
      : 'skipped_for_depth_or_mode',
  });

  // ── STAGE 5: EXPRESS (Strictly Separated Prose Synthesis) ──
  const exprStart = Date.now();
  const expr = await runExpressionSynthesis({
    input,
    plan,
    isr,
    blindLenses: investigation.blindLenses,
    counterCritiqueSummary: adjudication.counterAnalysis.llmCritiqueSummary,
    responseModel: input.stageModels.response_synthesis,
    llmAdapter,
  });

  if (expr.tokensIn > 0 || expr.tokensOut > 0) {
    isr.remainingBudget.aiCallsUsed += 1;
  }

  stageTelemetry.push({
    stageKey: 'EXPRESS',
    label: 'Expression & Voice Synthesis',
    status: expr.aborted ? 'aborted' : 'executed',
    latencyMs: Date.now() - exprStart,
    tokensIn: expr.tokensIn,
    tokensOut: expr.tokensOut,
    modelUsed: input.stageModels.response_synthesis,
    notes: `citations=${expr.referencedEntityRefs.length} leak=${expr.leakIntercepted}`,
  });

  // ── STAGE 6: O11 Memory Extraction & C5 Isolation ──
  const memStart = Date.now();
  const memoryExtraction = extractO11MemoryArtifacts({
    policy: input.policy,
    isr,
    userPrompt: input.userPrompt,
    assistantReply: expr.fullText,
  });

  stageTelemetry.push({
    stageKey: 'O11_MEMORY',
    label: 'O11 Memory Extraction & C5 Isolation',
    status: expr.aborted || expr.leakIntercepted ? 'skipped' : 'executed',
    latencyMs: Date.now() - memStart,
    tokensIn: 0,
    tokensOut: 0,
    modelUsed: null,
    notes: `mode=${memoryExtraction.memoryMode} isolatedNotes=${memoryExtraction.isolatedCompanionAnalyticalNotes.length}`,
  });

  syncBudgetElapsed(isr.remainingBudget);
  const totalTokensIn =
    plan.framingTokensIn + investigation.tokensIn + adjudication.tokensIn + expr.tokensIn;
  const totalTokensOut =
    plan.framingTokensOut + investigation.tokensOut + adjudication.tokensOut + expr.tokensOut;
  const totalLatencyMs = Math.max(0, Date.now() - overallStartMs);

  // Phase 1 fix: REMOVED blind `authorizedEntityRefs.slice(0, 8)` fallback!
  // Only entities genuinely referenced in the final prose become authorized citations.
  const authorizedEntityRefs = expr.referencedEntityRefs;
  const citations = buildAuthorizedCitationsFromEntityRefs(authorizedEntityRefs);

  const reqCov = isr.sufficiencyStatus.requirementCoverage ?? [];
  const activeCov = reqCov.filter((r) => r.status !== 'not_required_for_depth');
  const satisfiedChecks = activeCov.filter((r) => r.status === 'satisfied').length;
  const partialChecks = activeCov.filter((r) => r.status === 'partial').length;
  const unavailableChecks = activeCov.filter((r) => r.status === 'unavailable').length;
  const skippedChecks = activeCov.filter((r) => r.status === 'skipped_budget').length;

  const evidenceLimitations = Array.from(
    new Set([
      ...isr.dependabilityProfile.disclosures,
      ...isr.excludedEvidence.map((e) => `${e.source}: ${e.reason}`),
    ])
  ).slice(0, 10);

  return {
    fullText: expr.fullText,
    rawText: expr.rawText,
    techBreakdown: expr.techBreakdown,
    isr,
    k10Bundle: adjudication.k10Bundle,
    snapshot: investigation.snapshot,
    blindLenses: investigation.blindLenses,
    counterAnalysis: adjudication.counterAnalysis,
    authorizedEntityRefs,
    citations,
    memoryExtraction,
    telemetry: {
      orchestratorVersion: 'o01_o12.p3.1.0',
      pillar: input.policy.pillar,
      actorSlug: input.policy.actorSlug,
      executionMode: plan.budget.executionMode,
      depth: plan.depth,
      depthRationale: plan.depthRationale,
      toolsExecuted: isr.completedInvestigations.length,
      toolCeiling: plan.budget.toolCeiling,
      aiCallsExecuted: isr.remainingBudget.aiCallsUsed,
      aiCallCeiling: plan.budget.aiCallCeiling,
      blindLensesRun: investigation.blindLenses.length,
      refineExecuted: Boolean(adjudication.k10Bundle),
      counterAnalysisExecuted: adjudication.counterAnalysis.executed,
      boundedFollowUpExecuted: adjudication.boundedFollowUpExecuted,
      mavStopped: investigation.mavStopped,
      mavStoppedReason: investigation.mavStoppedReason,
      bridgeStatus: isr.dependabilityProfile.bridgeStatus,
      legacyFallbackUsed: isr.dependabilityProfile.legacyFallbackUsed,
      astrologicalMemoryMode: input.policy.astrologicalMemoryMode,
      totalTokensIn,
      totalTokensOut,
      estimatedCostUsd: estimateOrchestrationCostUsd(
        totalTokensIn,
        totalTokensOut,
        input.stageModels.response_synthesis
      ),
      totalLatencyMs,
      aborted: expr.aborted || Boolean(input.abortSignal.aborted),
      stageTelemetry,
      stageModels: input.stageModels,
      archetypeIds: plan.archetypeIds,
      temporalScope: plan.temporalScope,
      temporalHorizon: plan.temporalHorizon,
      focusedLens: plan.focusedLens,
      decompositionSource: plan.decompositionSource,
      requiredChecks: activeCov.length,
      satisfiedChecks,
      partialChecks,
      unavailableChecks,
      skippedChecks,
      coverageRatio: isr.sufficiencyStatus.coverageRatio ?? 1,
      toolsExecutedList: isr.completedInvestigations.map((c) => ({
        toolId: c.toolId,
        depth: c.retrievalDepth,
        status: c.status,
        findingsAdded: c.findingsAdded,
        cacheTier: c.cacheTier,
        ...(c.toolArgs ? { args: c.toolArgs } : {}),
      })),
      frontierProbesExecuted: investigation.frontierProbesExecuted,
      snapshotSliceFallbackCount: investigation.snapshotSliceFallbackCount,
      tradition: plan.tradition,
      evidenceLimitations,
    },
    tokensIn: totalTokensIn,
    tokensOut: totalTokensOut,
    aborted: expr.aborted || Boolean(input.abortSignal.aborted),
    leakIntercepted: expr.leakIntercepted,
    expressSystemPrompt: expr.expressSystemPrompt,
    isrEvidenceBrief: expr.isrEvidenceBrief,
    isrEvidenceBriefMeta: expr.isrEvidenceBriefMeta,
    plan,
  };
}
