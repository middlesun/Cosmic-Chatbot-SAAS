/**
 * Server Consultation Intelligence Inspector Trace Builders (Phase 02B)
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 * Assembles bounded, provenance-accurate `ConsultationInspectorTrace` payloads from
 * actual runtime execution artifacts across:
 *  - Shared O01–O12 Orchestration (Vedic Council, Western/Hellenistic Council, Companions including D0)
 *  - Non-orchestrated / Lightweight paths (Tarot, Numerology, Learn Astrology, Clarity, Intake, Clarify/Refuse)
 *  - Testing Studio runs (Companion & Council Studio orchestrated & prompt-only)
 *  - Historical / Uncaptured fallback (`unavailable`, zero recomputation)
 */

import type {
  ConsultationInspectorTrace,
  InspectorConfigSource,
  InspectorProfilePiiContext,
  InspectorTemporalHorizon,
  InspectorTruncatedField,
} from '../../lib/consultationInspectorTypes';
import { estimateTokensRough } from '../../lib/companionV2Schema';
import type {
  CompanionAssemblyManifest,
  CompanionSandboxResult,
} from './companionEngine';
import type { DrawnTarotSpread } from './divinationEngines';
import type {
  CompanionPipelineTelemetryPayload,
  ConsultationProfileRecord,
} from './geminiOrchestrator';
import type {
  OrchestrationPolicyProfile,
  OrchestrationRunResult,
} from './orchestration/types';
import type { ResolvedOrchestrationStageModels } from './platformSettings';
import type { Stage1RoutingDecision } from './intentRouter';
import type { Stage2ContextPackage } from './contextSlicer';
import { redactTelemetrySecrets } from './pipelineLogger';

export const INSPECTOR_MAX_SYSTEM_PROMPT_CHARS = 29_000;
export const INSPECTOR_MAX_BRIEF_CHARS = 18_000;
export const INSPECTOR_MAX_RESPONSE_CHARS = 24_000;
export const INSPECTOR_MAX_EVIDENCE_CHARS = 60_000;
export const INSPECTOR_MAX_ESTABLISHED_FINDINGS = 40;
export const INSPECTOR_MAX_STRING_FIELD_CHARS = 8_000;

function estimateUsdCost(
  tokensIn: number,
  tokensOut: number,
  modelId?: string | null
): number | null {
  if (!modelId || (tokensIn === 0 && tokensOut === 0)) return 0;
  const lower = modelId.toLowerCase();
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

function capField(
  raw: string | null | undefined,
  maxChars: number,
  fieldPath: string,
  reason: string,
  truncatedFields: InspectorTruncatedField[]
): { value: string | null; originalChars: number; storedChars: number; isTruncated: boolean } {
  if (!raw) {
    return { value: null, originalChars: 0, storedChars: 0, isTruncated: false };
  }
  const clean = redactTelemetrySecrets(String(raw));
  const originalChars = clean.length;
  if (originalChars <= maxChars) {
    return { value: clean, originalChars, storedChars: originalChars, isTruncated: false };
  }
  const sliced = `${clean.slice(0, maxChars)}\n... [TRUNCATED FOR BOUNDED DIAGNOSTIC STORAGE AT ${maxChars} OF ${originalChars} CHARS]`;
  truncatedFields.push({
    field: fieldPath,
    originalChars,
    storedChars: sliced.length,
    reason,
  });
  return {
    value: sliced,
    originalChars,
    storedChars: sliced.length,
    isTruncated: true,
  };
}

export function buildProfilePiiContextFromRecord(params: {
  profile?: Partial<ConsultationProfileRecord> | null;
  userId?: string | null;
  email?: string | null;
  conversationId?: string | null;
  messageId?: string | null;
}): InspectorProfilePiiContext | undefined {
  const { profile, userId, email, conversationId, messageId } = params;
  if (!profile && !userId && !email && !conversationId && !messageId) return undefined;
  return {
    ...(profile?.name ? { name: profile.name } : {}),
    ...(profile?.short_name ? { shortName: profile.short_name } : {}),
    ...(profile?.birth_date ? { birthDate: profile.birth_date } : {}),
    ...(profile?.birth_time ? { birthTime: profile.birth_time } : {}),
    ...(profile?.birth_city ? { birthCity: profile.birth_city } : {}),
    ...(profile?.birth_state ? { birthState: profile.birth_state } : {}),
    ...(profile?.birth_country ? { birthCountry: profile.birth_country } : {}),
    ...(profile?.latitude !== undefined && profile?.latitude !== null
      ? { latitude: profile.latitude }
      : {}),
    ...(profile?.longitude !== undefined && profile?.longitude !== null
      ? { longitude: profile.longitude }
      : {}),
    ...(profile?.current_city ? { currentCity: profile.current_city } : {}),
    ...(profile?.current_state ? { currentState: profile.current_state } : {}),
    ...(profile?.current_country ? { currentCountry: profile.current_country } : {}),
    ...(profile?.id ? { profileId: profile.id } : {}),
    ...(email ? { email } : {}),
    ...(userId ? { userId } : {}),
    ...(conversationId ? { conversationId } : {}),
    ...(messageId ? { messageId } : {}),
  };
}

function buildTemporalHorizon(
  orchResult?: OrchestrationRunResult | null
): InspectorTemporalHorizon | null {
  const th = orchResult?.plan?.temporalHorizon || orchResult?.telemetry.temporalHorizon;
  if (!th) return null;
  return {
    scope: orchResult?.plan?.temporalScope || orchResult?.telemetry.temporalScope,
    startDateIso: th.startDateIso,
    endDateIso: th.endDateIso,
    ...(th.comparisonLabels ? { comparisonLabels: th.comparisonLabels } : {}),
    ...(th.retrospectiveDateIso !== undefined
      ? { retrospectiveDateIso: th.retrospectiveDateIso }
      : {}),
  };
}

function detectRepeatedOrRedundantTools(
  steps: Array<{
    toolId: string;
    retrievalDepth: string;
    findingsAdded: number;
    args?: Record<string, unknown>;
  }>
): string[] {
  const seen = new Map<string, number>();
  const repeated: string[] = [];
  for (const s of steps) {
    const key = `${s.toolId}:${s.retrievalDepth}:${JSON.stringify(s.args || {})}`;
    const count = (seen.get(key) || 0) + 1;
    seen.set(key, count);
    if (count === 2) {
      repeated.push(`${s.toolId}@${s.retrievalDepth} invoked multiple times with identical params`);
    } else if (s.findingsAdded === 0) {
      repeated.push(`${s.toolId}@${s.retrievalDepth} added 0 new findings`);
    }
  }
  return repeated.slice(0, 12);
}

function computeLatencyDecomposition(
  stageTelemetry: Array<{ latencyMs: number; modelUsed?: string | null; stageKey?: string }>,
  totalLatencyMs: number
): { modelLatencyMs: number | null; appAndRetrievalLatencyMs: number | null } {
  if (!stageTelemetry || stageTelemetry.length === 0) {
    return { modelLatencyMs: null, appAndRetrievalLatencyMs: null };
  }
  const llmStageSum = stageTelemetry
    .filter(
      (s) =>
        Boolean(s.modelUsed) ||
        s.stageKey === 'EXPRESS' ||
        s.stageKey === 'O01_O04_FRAME_PLAN' ||
        s.stageKey === 'O09_CHALLENGE'
    )
    .reduce((acc, s) => acc + Math.max(0, s.latencyMs || 0), 0);
  const modelLatencyMs = Math.min(totalLatencyMs, llmStageSum);
  const appAndRetrievalLatencyMs = Math.max(0, totalLatencyMs - modelLatencyMs);
  return { modelLatencyMs, appAndRetrievalLatencyMs };
}

export interface BuildOrchestratedInspectorParams {
  storageSource?: 'supabase' | 'memory' | 'live_studio';
  conversationId?: string | null;
  messageId?: string | null;
  userId?: string | null;
  userEmail?: string | null;
  profile?: Partial<ConsultationProfileRecord> | null;
  originalQuestion: string;
  resolvedContextNote?: string | null;
  policy: OrchestrationPolicyProfile;
  orchResult: OrchestrationRunResult;
  modelUsed: string;
  stageModels?: ResolvedOrchestrationStageModels | Record<string, string> | null;
  maxOutputTokens?: number | null;
  creditsCharged?: number | null;
  totalLatencyMs?: number;
  stage1Decision?: Stage1RoutingDecision | null;
  stage2Pkg?: Stage2ContextPackage | null;
  tarotSpread?: DrawnTarotSpread | null;
  assemblyManifest?: CompanionAssemblyManifest | null;
  companionTelemetry?: CompanionPipelineTelemetryPayload | null;
  useFullProfileMemory?: boolean;
  memorySources?: string[];
  historyMessagesCount?: number;
  dailyTransitsInjected?: boolean;
  settingsProvenance?: Record<string, InspectorConfigSource>;
  promptSections?: Array<{
    key: string;
    label: string;
    source: InspectorConfigSource;
    charCount: number;
    estimatedTokens?: number;
    preview?: string;
  }>;
  extraNotes?: string[];
  isDryRun?: boolean;
  firstDoneLatencyMs?: number | null;
}

export function buildOrchestratedInspectorTrace(
  params: BuildOrchestratedInspectorParams
): ConsultationInspectorTrace {
  const {
    orchResult,
    policy,
    stage1Decision,
    stage2Pkg,
    tarotSpread,
    assemblyManifest,
    companionTelemetry,
  } = params;
  const isr = orchResult.isr;
  const plan = orchResult.plan;
  const tel = orchResult.telemetry;
  const truncatedFields: InspectorTruncatedField[] = [];
  const unavailableReasons: string[] = [...(params.extraNotes || [])];

  if (params.isDryRun) {
    unavailableReasons.push(
      'Studio Dry-Run execution: deterministic O01–O10 investigation ran ($0 LLM spend); EXPRESS stream text is a dry-run placeholder.'
    );
  }
  if (plan?.isConversationalZeroTool) {
    unavailableReasons.push(
      'Conversational D0 zero-tool turn: analytical chart tools (O05–O08), blind lenses (O07), and K10 REFINE were intentionally bypassed by policy/depth selection.'
    );
  }

  const totalLatencyMs = Math.max(0, Math.round(params.totalLatencyMs ?? tel.totalLatencyMs ?? 0));

  const expressPromptCap = capField(
    orchResult.expressSystemPrompt,
    INSPECTOR_MAX_SYSTEM_PROMPT_CHARS,
    'expressionAndConfig.expressSystemPrompt',
    `Bounded EXPRESS system prompt storage cap (${INSPECTOR_MAX_SYSTEM_PROMPT_CHARS} chars; storage only — runtime LLM received full verbatim prompt)`,
    truncatedFields
  );

  const briefCap = capField(
    orchResult.isrEvidenceBrief,
    INSPECTOR_MAX_BRIEF_CHARS,
    'expressionAndConfig.isrEvidenceBrief',
    `Bounded ISR Evidence Brief storage cap (${INSPECTOR_MAX_BRIEF_CHARS} chars; storage only — runtime LLM received full brief)`,
    truncatedFields
  );

  const responseCap = capField(
    orchResult.fullText,
    INSPECTOR_MAX_RESPONSE_CHARS,
    'expressionAndConfig.finalResponse',
    `Bounded final response storage cap (${INSPECTOR_MAX_RESPONSE_CHARS} chars; storage only — user stream received full response)`,
    truncatedFields
  );

  const rawFindings = isr.establishedFindings || [];
  if (rawFindings.length > INSPECTOR_MAX_ESTABLISHED_FINDINGS) {
    truncatedFields.push({
      field: 'evidenceAndTools.establishedFindings',
      originalChars: rawFindings.length,
      storedChars: INSPECTOR_MAX_ESTABLISHED_FINDINGS,
      reason: `Bounded finding list cap (${INSPECTOR_MAX_ESTABLISHED_FINDINGS} of ${rawFindings.length} established findings retained in diagnostic snapshot)`,
    });
  }

  const rawBriefMeta = orchResult.isrEvidenceBriefMeta;
  if (rawBriefMeta?.omittedFindingsCount && rawBriefMeta.omittedFindingsCount > 0) {
    truncatedFields.push({
      field: 'expressionAndConfig.isrEvidenceBrief.findingsSelection',
      originalChars: rawBriefMeta.totalEstablishedFindings,
      storedChars: rawBriefMeta.selectedFindingsCount,
      reason: `${rawBriefMeta.omittedFindingsCount} lower-ranked established finding(s) omitted by synthesis cap (22 max findings passed to EXPRESS)`,
    });
  }
  if (rawBriefMeta?.lensTextTruncatedCount && rawBriefMeta.lensTextTruncatedCount > 0) {
    truncatedFields.push({
      field: 'expressionAndConfig.isrEvidenceBrief.blindLenses',
      originalChars: rawBriefMeta.lensTextTruncatedCount,
      storedChars: 0,
      reason: `${rawBriefMeta.lensTextTruncatedCount} blind lens summary/summaries clipped at 900–950 chars inside EXPRESS brief`,
    });
  }

  const temporalHorizon = buildTemporalHorizon(orchResult);
  const verdictDowngrades = isr.adjudicationStatus.verdicts.filter((v) => v.verdictChanged).length;
  const adjudicationLabel = !isr.adjudicationStatus.refineExecuted
    ? plan?.isDeterministicFactualChartLookup
      ? 'Direct D1 factual lookup (K10 REFINE bypassed)'
      : isr.dependabilityProfile.bridgeStatus === 'snapshot_pending'
      ? 'Deferred (snapshot_pending)'
      : plan?.isConversationalZeroTool
      ? 'Not executed (D0 zero-tool)'
      : 'Not executed (lightweight / budget policy)'
    : verdictDowngrades > 0
    ? `K10 REFINE (${verdictDowngrades} modified, ${isr.adjudicationStatus.constrainedOrConditionalCount} constrained)`
    : `K10 REFINE (${isr.adjudicationStatus.verdicts.length} verdict${isr.adjudicationStatus.verdicts.length === 1 ? '' : 's'})`;

  const reqCoverage = isr.sufficiencyStatus.requirementCoverage || [];
  const toolExecutions = (isr.completedInvestigations || []).map((step) => ({
    stepIndex: step.stepIndex,
    toolId: step.toolId,
    retrievalDepth: step.retrievalDepth,
    status: step.status,
    ok: step.ok,
    cacheTier: step.cacheTier,
    latencyMs: step.latencyMs,
    findingsAdded: step.findingsAdded,
    reason: step.reason,
    limitations: [...(step.limitations || [])],
    ...(step.toolArgs ? { args: step.toolArgs } : {}),
  }));

  const targetedHouses = Array.from(
    new Set(
      (plan?.propositions || []).flatMap((p) => p.targetHouses || [])
    )
  ).sort((a, b) => a - b);

  const targetedSubjects = Array.from(
    new Set((plan?.propositions || []).flatMap((p) => p.targetSubjects || []))
  );

  const targetedDivisions = Array.from(
    new Set(
      (isr.establishedFindings || [])
        .map((f) => String(f.chartFrame || ''))
        .filter((frame) => /^D\d+$/i.test(frame))
    )
  );

  const stageTelemetryMapped = (tel.stageTelemetry || []).map((s) => ({
    stageKey: s.stageKey,
    label: s.label,
    status: s.status,
    latencyMs: s.latencyMs,
    tokensIn: s.tokensIn,
    tokensOut: s.tokensOut,
    modelUsed: s.modelUsed ?? null,
    notes: s.notes,
  }));

  const latencyDecomp = computeLatencyDecomposition(stageTelemetryMapped, totalLatencyMs);

  const verificationWarnings: string[] = [
    ...(isr.dependabilityProfile.disclosures || []),
    ...(tel.evidenceLimitations || []),
  ].slice(0, 12);

  if (orchResult.leakIntercepted) {
    verificationWarnings.unshift('Prompt-extraction / internal-leak guard intercepted output.');
  }
  if (orchResult.aborted) {
    verificationWarnings.unshift('Generation was aborted before natural completion.');
  }

  const promptSections =
    params.promptSections && params.promptSections.length > 0
      ? params.promptSections
      : assemblyManifest?.orderedSections?.length
      ? assemblyManifest.orderedSections.map((sec) => ({
          key: sec.key,
          label: sec.label,
          source: (sec.key.includes('capsule') || sec.key.includes('companion') || sec.key.includes('nuance')
            ? 'companion_v2'
            : sec.key.includes('mode')
            ? 'mode_recipe'
            : sec.key.includes('context') || sec.key.includes('memory')
            ? 'dynamic_context'
            : 'db_override') as InspectorConfigSource,
          charCount: sec.charCount,
          estimatedTokens: sec.estimatedTokens,
          preview: String(sec.content || '').slice(0, 260),
        }))
      : [
          {
            key: 'constitution_and_directives',
            label: `${policy.actorDisplayName} Methodological Directives`,
            source: 'db_override' as InspectorConfigSource,
            charCount: policy.methodologicalDirectives.join('\n\n').length,
            estimatedTokens: estimateTokensRough(policy.methodologicalDirectives.join('\n\n')),
          },
          ...(briefCap.originalChars > 0
            ? [
                {
                  key: 'isr_evidence_brief',
                  label: 'Curated ISR Evidence Brief (Stage 3 EXPRESS input)',
                  source: 'dynamic_context' as InspectorConfigSource,
                  charCount: briefCap.originalChars,
                  estimatedTokens: estimateTokensRough(orchResult.isrEvidenceBrief || ''),
                },
              ]
            : []),
        ];

  const deterministicArtifacts = tarotSpread
    ? {
        kind: 'tarot' as const,
        tarotSpread: {
          spreadType: tarotSpread.spreadName,
          cards: tarotSpread.cards.map((c) => ({
            name: c.card,
            position: c.position,
            reversed: c.orientation === 'Reversed',
          })),
        },
        dailyTransitsInjected: Boolean(params.dailyTransitsInjected),
        note: 'Deterministic Fisher-Yates Tarot spread injected directly into companion EXPRESS context.',
      }
    : null;

  const profilePii = buildProfilePiiContextFromRecord({
    profile: params.profile,
    userId: params.userId,
    email: params.userEmail,
    conversationId: params.conversationId,
    messageId: params.messageId,
  });

  const k10BundleById = new Map(
    (orchResult.k10Bundle?.propositionResults || []).map((r) => [r.proposition.propositionId, r])
  );

  return {
    schemaVersion: 'cc_inspector.1.0',
    capturedAt: new Date().toISOString(),
    storageSource: params.storageSource || 'supabase',
    traceCompleteness: expressPromptCap.isTruncated || briefCap.isTruncated || params.isDryRun ? 'partial' : 'complete',
    unavailableReasons,
    truncatedFields,

    overview: {
      conversationId: params.conversationId || null,
      messageId: params.messageId || null,
      pillar: policy.pillar,
      actorSlug: policy.actorSlug,
      actorDisplayName: policy.actorDisplayName,
      tradition: policy.tradition,
      activeMethodology: plan?.focusedLens || policy.signatureMethodology || null,
      executionMode: tel.executionMode,
      orchestrationApplicable: true,
      depth: tel.depth,
      depthRationale: tel.depthRationale,
      archetypeIds: plan?.archetypeIds || tel.archetypeIds || [],
      temporalScope: plan?.temporalScope || tel.temporalScope || null,
      temporalHorizon,
      toolsInvokedCount: tel.toolsExecuted,
      coverageRatio: tel.coverageRatio ?? isr.sufficiencyStatus.coverageRatio ?? null,
      investigationPasses: tel.boundedFollowUpExecuted ? 2 : tel.toolsExecuted > 0 ? 1 : 0,
      adjudicationStatusLabel: adjudicationLabel,
      modelCalls: tel.aiCallsExecuted,
      totalLatencyMs,
      firstDoneLatencyMs: params.firstDoneLatencyMs ?? null,
      tokensIn: orchResult.tokensIn,
      tokensOut: orchResult.tokensOut,
      estimatedCostUsd: estimateUsdCost(orchResult.tokensIn, orchResult.tokensOut, params.modelUsed),
      costEstimationNote: 'Estimated from OpenRouter token counts using tier-rate table (not billed invoice telemetry).',
      snapshotStatus: {
        bridgeStatus: isr.dependabilityProfile.bridgeStatus,
        legacyFallbackUsed: isr.dependabilityProfile.legacyFallbackUsed,
        snapshotSliceFallbackCount: tel.snapshotSliceFallbackCount || 0,
        provenanceLabel: isr.dependabilityProfile.provenanceLabel || null,
        birthTimePrecision: isr.dependabilityProfile.birthTimePrecision || null,
        trustCeiling: isr.dependabilityProfile.trustCeiling || null,
      },
      actionTaken: orchResult.leakIntercepted
        ? 'leak_intercepted'
        : orchResult.aborted
        ? 'aborted'
        : 'proceed',
      modelUsed: params.modelUsed || null,
      creditsCharged: params.creditsCharged ?? null,
    },

    questionUnderstanding: {
      originalQuestion: params.originalQuestion,
      resolvedContextNote: params.resolvedContextNote ?? null,
      classifiedIntent:
        stage1Decision?.routerResult?.intent ||
        plan?.analyticalDomain ||
        null,
      classifiedDomain:
        plan?.analyticalDomain ||
        stage1Decision?.playbook?.id ||
        null,
      detectedFluency: stage1Decision?.routerResult?.detected_user_fluency || null,
      decompositionSource: plan?.decompositionSource || tel.decompositionSource || null,
      analyticalObjectives: isr.analyticalObjectives || [],
      archetypeIds: plan?.archetypeIds || [],
      archetypeLabels: plan?.archetypeLabels || [],
      propositions: (plan?.propositions || []).map((p) => ({
        propositionId: p.propositionId,
        title: p.title,
        domain: p.domain,
        statement: p.statement,
        targetHouses: [...(p.targetHouses || [])],
        targetSubjects: [...(p.targetSubjects || [])],
        targetDivisions: [...(p.targetFunctionRefs || [])],
        requiredEvidenceTypes: [...(p.targetConfigurationIds || [])],
      })),
      targetedHouses,
      targetedPlanetsOrSubjects: targetedSubjects,
      targetedDivisions,
      temporalScope: plan?.temporalScope || tel.temporalScope || null,
      temporalHorizon,
      clarificationDecision: stage1Decision
        ? {
            action: stage1Decision.action,
            kind: stage1Decision.clarification?.kind || null,
            trapId:
              stage1Decision.clarification?.trapId ||
              stage1Decision.trapCheck?.trapId ||
              null,
            bypassClarification:
              stage1Decision.action === 'proceed' &&
              !stage1Decision.trapCheck?.requiresClarificationPause,
            reason: stage1Decision.contextTrapPromptNote || null,
          }
        : null,
      depth: tel.depth,
      depthRationale: tel.depthRationale,
    },

    investigationPlanning: {
      selectedMethodologicalProfiles: [
        policy.actorSlug,
        policy.verificationMode,
        ...(plan?.focusedLens ? [plan.focusedLens] : []),
      ].filter(Boolean),
      focusedLens: plan?.focusedLens || tel.focusedLens || null,
      mandatoryRequirements: reqCoverage.map((r) => ({
        id: r.id,
        label: r.label,
        category: r.category,
        minDepth: 'R1',
        status: r.status,
        toolsAttempted: [...(r.toolsAttempted || [])],
        ...(r.note ? { note: r.note } : {}),
      })),
      optionalProbes: (isr.investigationFrontier || []).map((fr) => ({
        id: fr.id,
        label: fr.label,
        recommendedToolId: fr.recommendedToolId,
        status: fr.status,
        reason: fr.reason,
        marginalValueEstimate: fr.marginalValueEstimate,
      })),
      plannedTools: (plan?.plannedTools || []).map((pt) => ({
        toolId: pt.toolId,
        retrievalDepth: pt.retrievalDepth,
        reason: pt.reason,
        ...(pt.requirementId ? { requirementId: pt.requirementId } : {}),
        argsSummary: {
          ...(pt.methodology ? { methodology: pt.methodology } : {}),
          ...(pt.dimension ? { dimension: pt.dimension } : {}),
          ...(pt.subject ? { subject: pt.subject } : {}),
          ...(pt.targetHouse !== undefined ? { targetHouse: pt.targetHouse } : {}),
          ...(pt.domainId ? { domainId: pt.domainId } : {}),
          ...(pt.division ? { division: pt.division } : {}),
        },
      })),
      budgetConstraints: {
        executionMode: isr.remainingBudget.executionMode,
        depth: isr.remainingBudget.depth,
        toolCeiling: isr.remainingBudget.toolCeiling,
        aiCallCeiling: isr.remainingBudget.aiCallCeiling,
        toolsUsed: isr.remainingBudget.toolsUsed,
        aiCallsUsed: isr.remainingBudget.aiCallsUsed,
        refineRequired: isr.remainingBudget.refineRequired,
        boundedFollowUpLimit: isr.remainingBudget.boundedFollowUpLimit,
        boundedFollowUpUsed: isr.remainingBudget.boundedFollowUpUsed,
      },
      excludedRequirementsNotes: [
        ...(plan?.isConversationalZeroTool
          ? ['Conversational D0 zero-tool mode intentionally skips analytical toolkit probes.']
          : []),
        ...(policy.tradition === 'western'
          ? ['Single-tradition Western guard active: Vedic AT01–AT08 probes are strictly excluded.']
          : []),
      ],
    },

    evidenceAndTools: {
      toolExecutions,
      establishedFindings: rawFindings
        .slice(0, INSPECTOR_MAX_ESTABLISHED_FINDINGS)
        .map((f) => ({
          id: f.id,
          propositionRef: f.propositionRef,
          methodologyRef: f.methodologyRef,
          chartFrame: f.chartFrame,
          direction: f.direction,
          qualificationStatus: f.qualificationStatus,
          observation: f.observation,
          analyticalClaim: f.analyticalClaim,
          evidenceRefs: [...(f.evidenceRefs || [])].slice(0, 6),
          limitations: [...(f.limitations || [])],
          isProvisional: Boolean(f.isProvisional),
        })),
      evidenceInventory: {
        evidenceIdsCount: isr.evidenceInventory.evidenceIds.length,
        sampleEvidenceIds: isr.evidenceInventory.evidenceIds.slice(0, 20),
        ruleRefs: isr.evidenceInventory.ruleRefs.slice(0, 20),
        snapshotBridgeStatus: isr.evidenceInventory.snapshotBridgeStatus,
        legacyFallbackActive: isr.evidenceInventory.legacyFallbackActive,
        provenanceNotes: [...(isr.evidenceInventory.provenanceNotes || [])],
      },
      dependabilityProfile: {
        birthTimePrecision: isr.dependabilityProfile.birthTimePrecision,
        sensitivityRiskDowngrade: isr.dependabilityProfile.sensitivityRiskDowngrade,
        bridgeStatus: isr.dependabilityProfile.bridgeStatus,
        legacyFallbackUsed: isr.dependabilityProfile.legacyFallbackUsed,
        provenanceLabel: isr.dependabilityProfile.provenanceLabel,
        trustCeiling: isr.dependabilityProfile.trustCeiling,
        provisionalTags: [...(isr.dependabilityProfile.provisionalTags || [])],
        disclosures: [...(isr.dependabilityProfile.disclosures || [])],
      },
      investigationFrontier: (isr.investigationFrontier || []).slice(0, 12).map((fr) => ({
        id: fr.id,
        label: fr.label,
        status: fr.status,
        recommendedToolId: fr.recommendedToolId,
        recommendedDepth: fr.recommendedDepth,
        reason: fr.reason,
        marginalValueEstimate: fr.marginalValueEstimate,
      })),
      excludedEvidence: (isr.excludedEvidence || []).slice(0, 16).map((ex) => ({
        source: ex.source,
        reason: ex.reason,
        status: ex.status,
      })),
      coverageRatio: isr.sufficiencyStatus.coverageRatio ?? tel.coverageRatio ?? null,
      mavStopped: isr.sufficiencyStatus.mavStopped,
      mavStoppedReason: isr.sufficiencyStatus.mavStoppedReason,
      deterministicArtifacts,
    },

    lensesAndAdjudication: {
      blindLenses: (orchResult.blindLenses || []).map((bl) => ({
        lensId: bl.lensId,
        lensTitle: bl.lensTitle,
        methodologyFocus: bl.methodologyFocus,
        ok: bl.ok,
        summary: String(bl.summary || '').slice(0, 2200),
        tokensIn: bl.tokensIn,
        tokensOut: bl.tokensOut,
        latencyMs: bl.latencyMs,
        ...(bl.error ? { error: bl.error } : {}),
      })),
      contradictionLedger: (isr.contradictionLedger || []).map((c) => ({
        conflictId: c.contradictionId,
        conflictFamily: c.conflictFamily,
        severity: c.relationshipClass,
        rationale: c.rationale,
        resolutionStatus: c.resolutionOutcome,
      })),
      counterAnalysis: orchResult.counterAnalysis
        ? {
            executed: orchResult.counterAnalysis.executed,
            challengesCount: orchResult.counterAnalysis.challenges.length,
            challenges: orchResult.counterAnalysis.challenges.slice(0, 12).map((ch) => ({
              challengeId: ch.challengeId,
              propositionId: ch.propositionId,
              category: ch.category,
              severity: ch.severity,
              disconfirmingHypothesis: ch.disconfirmingHypothesis,
              challengeOutcome: ch.challengeOutcome,
              impactedVerdictFloor: ch.impactedVerdictFloor,
              rationale: ch.rationale,
            })),
            llmCritiqueSummary: orchResult.counterAnalysis.llmCritiqueSummary || null,
            materialDowngradesTriggered: orchResult.counterAnalysis.materialDowngradesTriggered,
            tokensIn: orchResult.counterAnalysis.tokensIn,
            tokensOut: orchResult.counterAnalysis.tokensOut,
            latencyMs: orchResult.counterAnalysis.latencyMs,
          }
        : null,
      boundedFollowUpExecuted: isr.adjudicationStatus.boundedFollowUpExecuted,
      k10Verdicts: (isr.adjudicationStatus.verdicts || []).map((v) => {
        const res = k10BundleById.get(v.propositionId);
        return {
          propositionId: v.propositionId,
          title: v.title,
          initialVerdict: v.initialVerdict,
          adjudicatedVerdict: v.adjudicatedVerdict,
          verdictChanged: v.verdictChanged,
          constraints: [...v.constraints],
          limitations: [...v.limitations],
          ...(res
            ? {
                supportingEvidenceIds: [...(res.verdict.preservedFindingRefs || [])],
                constrainingEvidenceIds: [
                  ...(res.verdict.weakenedFindingRefs || []),
                  ...(res.verdict.overturnedFindingRefs || []),
                ],
                prerequisiteGates: (res.prerequisiteNodes || [])
                  .filter(
                    (p) =>
                      p.threeValuedResult !== true ||
                      Boolean(p.blockingReason)
                  )
                  .map((p) => p.label),
                downgradeReasons: [
                  ...(res.verdict.constraintsAndBottlenecks || []),
                  ...(res.verdict.qualifyingConditions || []),
                ].slice(0, 8),
              }
            : {}),
        };
      }),
      k10SummaryCounts: isr.sufficiencyStatus.k10SummaryCounts
        ? ({ ...isr.sufficiencyStatus.k10SummaryCounts } as unknown as Record<string, number>)
        : null,
      dependabilityDisclosures: [...(isr.dependabilityProfile.disclosures || [])],
    },

    expressionAndConfig: {
      isrEvidenceBrief: briefCap.value,
      isrEvidenceBriefMeta: rawBriefMeta
        ? {
            isTruncated: rawBriefMeta.isTruncated || briefCap.isTruncated,
            originalChars: rawBriefMeta.originalChars,
            storedChars: briefCap.storedChars,
            totalEstablishedFindings: rawBriefMeta.totalEstablishedFindings,
            selectedFindingsCount: rawBriefMeta.selectedFindingsCount,
            selectedFindingIds: rawBriefMeta.selectedFindingIds,
            omittedFindingsCount: rawBriefMeta.omittedFindingsCount,
            lensTextTruncatedCount: rawBriefMeta.lensTextTruncatedCount,
          }
        : briefCap.value
        ? {
            isTruncated: briefCap.isTruncated,
            originalChars: briefCap.originalChars,
            storedChars: briefCap.storedChars,
            totalEstablishedFindings: rawFindings.length,
            selectedFindingsCount: rawFindings.length,
            selectedFindingIds: rawFindings.map((f) => f.id).slice(0, 22),
            omittedFindingsCount: 0,
            lensTextTruncatedCount: 0,
          }
        : null,
      expressSystemPrompt: expressPromptCap.value,
      expressPromptMeta: {
        isTruncated: expressPromptCap.isTruncated,
        originalChars: expressPromptCap.originalChars,
        storedChars: expressPromptCap.storedChars,
        label: !expressPromptCap.value
          ? 'unavailable'
          : params.isDryRun && !orchResult.expressSystemPrompt
          ? 'preview_only'
          : expressPromptCap.isTruncated
          ? 'truncated_stored_prompt'
          : 'complete_exact_prompt',
      },
      finalResponse: responseCap.value,
      groundedCitations: (orchResult.citations || []).map((c) => ({
        uri: c.uri,
        displayLabel: c.displayLabel,
        kind: c.kind,
        sliceKey: c.sliceKey,
        viewId: c.viewId,
      })),
      verificationWarnings,
      leakIntercepted: orchResult.leakIntercepted,
      activeContracts: {
        languageSlug: policy.languageSlug,
        outputSlug: policy.outputSlug,
        responseLength: policy.responseLength,
        toneMode: policy.toneMode,
        chatStyle: policy.chatStyle,
        advisoryMode: policy.advisoryMode,
        verificationMode: policy.verificationMode,
        astrologicalMemoryMode: policy.astrologicalMemoryMode,
        familiarityMode: policy.familiarityPolicy?.mode || null,
        familiarityCeiling: policy.familiarityPolicy?.max_familiarity ?? null,
      },
      configurationProvenance: {
        sourcesPrecedenceNote:
          'Precedence: Explicit per-guide / per-companion v2 override > active mode recipe > platform ai_config DB override > environment/code default.',
        settingsProvenance: params.settingsProvenance || {
          model: 'db_override',
          constitution: 'db_override',
          companionPolicy: policy.pillar === 'companion' ? 'companion_v2' : 'mode_recipe',
        },
        effectiveModels: {
          consultationModel: params.modelUsed || null,
          stageModels: params.stageModels
            ? ({ ...params.stageModels } as Record<string, string>)
            : null,
          activeModelUsed: tel.stageModels?.response_synthesis || params.modelUsed || null,
          temperature: policy.temperature,
          maxOutputTokens: params.maxOutputTokens ?? null,
        },
        promptSections,
        companionConfig:
          policy.pillar === 'companion'
            ? {
                slug: policy.actorSlug,
                name: policy.actorDisplayName,
                v2PublishedVersion: companionTelemetry?.v2PublishedVersion ?? null,
                layersLoaded: assemblyManifest?.layersLoaded || [],
                nuancesTriggered: (assemblyManifest?.nuancesTriggered || []).map((n) => ({
                  id: n.id,
                  title: n.title,
                  priority: n.priority,
                })),
                dialoguesTriggered: (assemblyManifest?.dialoguesTriggered || []).map((d) => ({
                  id: d.id,
                  scenario: d.scenario,
                })),
                astrologyGateDecision:
                  (assemblyManifest?.astrologyGateDecision as Record<string, unknown> | undefined) ||
                  undefined,
                memorySources: params.memorySources || [],
                capsuleApplied: assemblyManifest?.capsuleApplied,
                capsuleTokens: assemblyManifest?.capsuleTokens,
              }
            : null,
        memoryAndContinuitySummary: {
          useFullProfileMemory: Boolean(params.useFullProfileMemory ?? true),
          memoryMode: policy.astrologicalMemoryMode,
          memorySources: params.memorySources || [],
          historyMessagesCount: params.historyMessagesCount ?? 0,
          contextIncludedNote:
            policy.tradition === 'western' && stage2Pkg?.renderedPromptContext
              ? `Western Stage 2 Dossier compiled (${stage2Pkg.renderedPromptContext.length} chars; WESTERN_SAFE_MAX_CHARS=28,000).`
              : stage2Pkg?.renderedPromptContext
              ? `Curated ISR brief + verified ${policy.tradition} context (Stage 2 routing intent=${stage2Pkg.intent}, ${stage2Pkg.renderedPromptContext.length} chars).`
              : `Curated ISR brief + verified ${policy.tradition} ephemeris context.`,
        },
      },
    },

    performance: {
      stageTelemetry: stageTelemetryMapped,
      totalLatencyMs,
      firstDoneLatencyMs: params.firstDoneLatencyMs ?? null,
      modelCallCount: tel.aiCallsExecuted,
      modelLatencyMs: latencyDecomp.modelLatencyMs,
      appAndRetrievalLatencyMs: latencyDecomp.appAndRetrievalLatencyMs,
      tokensIn: orchResult.tokensIn,
      tokensOut: orchResult.tokensOut,
      estimatedCostUsd: estimateUsdCost(orchResult.tokensIn, orchResult.tokensOut, params.modelUsed),
      toolExecutionCount: toolExecutions.length,
      repeatedOrRedundantTools: detectRepeatedOrRedundantTools(toolExecutions),
      fallbackExecutionNotes: [
        ...(isr.dependabilityProfile.legacyFallbackUsed
          ? ['Legacy chart fallback active because full canonical V2 snapshot slice was unavailable.']
          : []),
        ...(tel.snapshotSliceFallbackCount
          ? [`Snapshot persisted-slice fallback served ${tel.snapshotSliceFallbackCount} tool probe(s).`]
          : []),
      ],
      budgetLimitations: [
        ...(tel.mavStopped ? [`MAV stopped: ${tel.mavStoppedReason}`] : []),
        ...(isr.remainingBudget.aborted ? ['Execution aborted via AbortSignal before completion.'] : []),
      ],
      earlyStoppingReason: tel.mavStopped ? tel.mavStoppedReason : null,
      errorsAndDegradedNotes: toolExecutions
        .filter((t) => !t.ok || t.status !== 'complete')
        .map((t) => `${t.toolId}: ${t.status}${t.limitations[0] ? ` (${t.limitations[0]})` : ''}`),
      cloudflareCpuNote:
        'Total elapsed latency spans network LLM streaming, OpenRouter TTFT, and Supabase I/O; it is wall-clock latency, not Worker CPU execution time.',
    },

    privacyMetadata: {
      exportMode: 'full_admin',
      redactedCategories: ['operational_secrets_only'],
      remainingLimitations: [
        'Stored admin diagnostic trace contains full consultation prompts and memory context for your Admin testing. Use Privacy-Safe Export when sharing outside trusted Admin channels.',
      ],
      containsSensitiveConsultationData: true,
      ...(profilePii ? { profilePiiContext: profilePii } : {}),
    },
  };
}

export interface BuildLightPathInspectorParams {
  storageSource?: 'supabase' | 'memory' | 'live_studio';
  conversationId?: string | null;
  messageId?: string | null;
  userId?: string | null;
  userEmail?: string | null;
  profile?: Partial<ConsultationProfileRecord> | null;
  pillar: 'council' | 'companion' | 'clarity';
  actorSlug: string;
  actorDisplayName: string;
  tradition: 'tarot' | 'numerology' | 'pedagogical' | 'clarity' | 'vedic' | 'western' | 'cross_tradition';
  executionMode: string;
  originalQuestion: string;
  actionTaken: string;
  modelUsed?: string | null;
  systemPrompt?: string | null;
  promptIsPreviewOnly?: boolean;
  finalResponse?: string | null;
  tokensIn?: number;
  tokensOut?: number;
  creditsCharged?: number | null;
  totalLatencyMs?: number;
  aborted?: boolean;
  leakIntercepted?: boolean;
  tarotSpread?: DrawnTarotSpread | null;
  numerologySummary?: string | null;
  chartSystemsInjected?: string[];
  dailyTransitsInjected?: boolean;
  deterministicNote?: string | null;
  languageSlug?: string | null;
  outputSlug?: string | null;
  responseLength?: string | null;
  toneMode?: string | null;
  chatStyle?: string | null;
  useFullProfileMemory?: boolean;
  memorySources?: string[];
  historyMessagesCount?: number;
  maxOutputTokens?: number | null;
  clarificationDecision?: {
    action: string;
    kind?: string | null;
    trapId?: string | null;
    bypassClarification?: boolean;
    reason?: string | null;
  } | null;
  unavailableReasons?: string[];
  promptSections?: Array<{
    key: string;
    label: string;
    source: InspectorConfigSource;
    charCount: number;
    estimatedTokens?: number;
    preview?: string;
  }>;
  errorsAndDegradedNotes?: string[];
}

export function buildLightPathInspectorTrace(
  params: BuildLightPathInspectorParams
): ConsultationInspectorTrace {
  const truncatedFields: InspectorTruncatedField[] = [];
  const unavailableReasons = [...(params.unavailableReasons || [])];
  if (
    !unavailableReasons.some((r) => r.includes('non-orchestrated'))
  ) {
    unavailableReasons.push(
      `Direct lightweight runtime path (${params.executionMode}): full O01–O12 K10 orchestration did not run for this consultation type.`
    );
  }

  const promptCap = capField(
    params.systemPrompt,
    INSPECTOR_MAX_SYSTEM_PROMPT_CHARS,
    'expressionAndConfig.expressSystemPrompt',
    `Bounded system prompt storage cap (${INSPECTOR_MAX_SYSTEM_PROMPT_CHARS} chars; storage only — runtime LLM received full verbatim prompt)`,
    truncatedFields
  );
  const responseCap = capField(
    params.finalResponse,
    INSPECTOR_MAX_RESPONSE_CHARS,
    'expressionAndConfig.finalResponse',
    `Bounded final response storage cap (${INSPECTOR_MAX_RESPONSE_CHARS} chars; storage only — user stream received full response)`,
    truncatedFields
  );

  const tokensIn = params.tokensIn ?? 0;
  const tokensOut = params.tokensOut ?? 0;
  const totalLatencyMs = Math.max(0, Math.round(params.totalLatencyMs ?? 0));

  const detKind: NonNullable<ConsultationInspectorTrace['evidenceAndTools']['deterministicArtifacts']>['kind'] =
    params.tradition === 'tarot'
      ? 'tarot'
      : params.tradition === 'numerology'
      ? 'numerology'
      : params.tradition === 'pedagogical'
      ? 'learn_astrology'
      : params.tradition === 'clarity'
      ? 'clarity'
      : params.executionMode.startsWith('stage1_') ||
        params.executionMode === 'preflight_extraction_guard'
      ? 'stage1_gate'
      : params.executionMode === 'report_followup_direct'
      ? 'report_followup'
      : params.executionMode.startsWith('studio_')
      ? 'studio_preview'
      : params.executionMode === 'council_intake_or_fallback'
      ? 'astrology_intake'
      : 'astrology_direct';

  const profilePii = buildProfilePiiContextFromRecord({
    profile: params.profile,
    userId: params.userId,
    email: params.userEmail,
    conversationId: params.conversationId,
    messageId: params.messageId,
  });

  const promptLabel: ConsultationInspectorTrace['expressionAndConfig']['expressPromptMeta']['label'] =
    !promptCap.value
      ? 'unavailable'
      : params.promptIsPreviewOnly
      ? 'preview_only'
      : promptCap.isTruncated
      ? 'truncated_stored_prompt'
      : 'complete_exact_prompt';

  return {
    schemaVersion: 'cc_inspector.1.0',
    capturedAt: new Date().toISOString(),
    storageSource: params.storageSource || 'supabase',
    traceCompleteness:
      !promptCap.value || promptCap.isTruncated || Boolean(params.promptIsPreviewOnly)
        ? 'partial'
        : 'complete',
    unavailableReasons,
    truncatedFields,

    overview: {
      conversationId: params.conversationId || null,
      messageId: params.messageId || null,
      pillar: params.pillar,
      actorSlug: params.actorSlug,
      actorDisplayName: params.actorDisplayName,
      tradition: params.tradition,
      activeMethodology: params.executionMode,
      executionMode: params.executionMode,
      orchestrationApplicable: false,
      depth: null,
      depthRationale: `Not applicable — ${params.executionMode} runs direct deterministic/prompt execution rather than O01–O12 multi-pass depth scaling.`,
      archetypeIds: [],
      temporalScope: null,
      temporalHorizon: null,
      toolsInvokedCount: 0,
      coverageRatio: null,
      investigationPasses: 0,
      adjudicationStatusLabel: 'Not applicable (non-orchestrated path)',
      modelCalls: params.modelUsed && (tokensIn > 0 || tokensOut > 0 || responseCap.value) ? 1 : 0,
      totalLatencyMs,
      firstDoneLatencyMs: null,
      tokensIn,
      tokensOut,
      estimatedCostUsd: estimateUsdCost(tokensIn, tokensOut, params.modelUsed),
      costEstimationNote: 'Estimated from OpenRouter token counts using tier-rate table.',
      snapshotStatus: {
        bridgeStatus: 'not_run',
        legacyFallbackUsed: false,
        snapshotSliceFallbackCount: 0,
        provenanceLabel: null,
        birthTimePrecision: null,
        trustCeiling: null,
      },
      actionTaken: params.actionTaken,
      modelUsed: params.modelUsed || null,
      creditsCharged: params.creditsCharged ?? null,
    },

    questionUnderstanding: {
      originalQuestion: params.originalQuestion,
      resolvedContextNote: null,
      classifiedIntent: params.executionMode,
      classifiedDomain: params.tradition,
      detectedFluency: null,
      decompositionSource: null,
      analyticalObjectives: [],
      archetypeIds: [],
      archetypeLabels: [],
      propositions: [],
      targetedHouses: [],
      targetedPlanetsOrSubjects: [],
      targetedDivisions: [],
      temporalScope: null,
      temporalHorizon: null,
      clarificationDecision: params.clarificationDecision || null,
      depth: null,
      depthRationale: null,
    },

    investigationPlanning: {
      selectedMethodologicalProfiles: [params.actorSlug, params.executionMode],
      focusedLens: params.executionMode,
      mandatoryRequirements: [],
      optionalProbes: [],
      plannedTools: [],
      budgetConstraints: null,
      excludedRequirementsNotes: [
        `Lightweight direct execution path (${params.executionMode}); O03–O10 analytical planning and K10 REFINE do not run on this path.`,
      ],
    },

    evidenceAndTools: {
      toolExecutions: [],
      establishedFindings: [],
      evidenceInventory: null,
      dependabilityProfile: null,
      investigationFrontier: [],
      excludedEvidence: [],
      coverageRatio: null,
      mavStopped: null,
      mavStoppedReason: null,
      deterministicArtifacts: {
        kind: detKind,
        tarotSpread: params.tarotSpread
          ? {
              spreadType: params.tarotSpread.spreadName,
              cards: params.tarotSpread.cards.map((c) => ({
                name: c.card,
                position: c.position,
                reversed: c.orientation === 'Reversed',
              })),
            }
          : null,
        numerologySummary: params.numerologySummary || null,
        chartSystemsInjected: params.chartSystemsInjected || [],
        dailyTransitsInjected: Boolean(params.dailyTransitsInjected),
        note: params.deterministicNote || null,
      },
    },

    lensesAndAdjudication: {
      blindLenses: [],
      contradictionLedger: [],
      counterAnalysis: null,
      boundedFollowUpExecuted: false,
      k10Verdicts: [],
      k10SummaryCounts: null,
      dependabilityDisclosures: [],
    },

    expressionAndConfig: {
      isrEvidenceBrief: null,
      isrEvidenceBriefMeta: null,
      expressSystemPrompt: promptCap.value,
      expressPromptMeta: {
        isTruncated: promptCap.isTruncated,
        originalChars: promptCap.originalChars,
        storedChars: promptCap.storedChars,
        label: promptLabel,
      },
      finalResponse: responseCap.value,
      groundedCitations: [],
      verificationWarnings: params.leakIntercepted
        ? ['Prompt-extraction guard intercepted output.']
        : params.aborted
        ? ['Consultation stream aborted before completion.']
        : [],
      leakIntercepted: Boolean(params.leakIntercepted),
      activeContracts: {
        languageSlug: params.languageSlug ?? null,
        outputSlug: params.outputSlug ?? null,
        responseLength: params.responseLength ?? null,
        toneMode: params.toneMode ?? null,
        chatStyle: params.chatStyle ?? null,
      },
      configurationProvenance: {
        sourcesPrecedenceNote:
          'Direct lightweight path: Admin guide/mode recipe > platform ai_config defaults > deterministic module output.',
        settingsProvenance: {
          model: 'db_override',
          prompt: params.pillar === 'clarity' ? 'db_override' : 'mode_recipe',
        },
        effectiveModels: {
          consultationModel: params.modelUsed || null,
          stageModels: null,
          activeModelUsed: params.modelUsed || null,
          maxOutputTokens: params.maxOutputTokens ?? null,
        },
        promptSections: params.promptSections || [],
        companionConfig: null,
        memoryAndContinuitySummary: {
          useFullProfileMemory: Boolean(params.useFullProfileMemory ?? true),
          memoryMode: params.pillar === 'clarity' ? 'clarity_local' : 'shared',
          memorySources: params.memorySources || [],
          historyMessagesCount: params.historyMessagesCount ?? 0,
          contextIncludedNote: params.deterministicNote || 'Direct single-pass system context.',
        },
      },
    },

    performance: {
      stageTelemetry: [
        {
          stageKey: 'DIRECT_PATH',
          label: `Direct Execution (${params.executionMode})`,
          status: params.aborted ? 'aborted' : 'executed',
          latencyMs: totalLatencyMs,
          tokensIn,
          tokensOut,
          modelUsed: params.modelUsed || null,
          notes: params.deterministicNote || undefined,
        },
      ],
      totalLatencyMs,
      firstDoneLatencyMs: null,
      modelCallCount: params.modelUsed && (tokensIn > 0 || tokensOut > 0 || responseCap.value) ? 1 : 0,
      modelLatencyMs: totalLatencyMs,
      appAndRetrievalLatencyMs: null,
      tokensIn,
      tokensOut,
      estimatedCostUsd: estimateUsdCost(tokensIn, tokensOut, params.modelUsed),
      toolExecutionCount: 0,
      repeatedOrRedundantTools: [],
      fallbackExecutionNotes: [],
      budgetLimitations: [],
      earlyStoppingReason: params.aborted ? 'aborted_by_client' : null,
      errorsAndDegradedNotes: params.errorsAndDegradedNotes || [],
      cloudflareCpuNote:
        'Wall-clock execution time including OpenRouter model streaming and Supabase metadata reads.',
    },

    privacyMetadata: {
      exportMode: 'full_admin',
      redactedCategories: ['operational_secrets_only'],
      remainingLimitations: [
        'Stored admin diagnostic trace contains full consultation prompts and user text. Use Privacy-Safe Export when sharing outside trusted Admin channels.',
      ],
      containsSensitiveConsultationData: true,
      ...(profilePii ? { profilePiiContext: profilePii } : {}),
    },
  };
}

export function buildSandboxInspectorTrace(params: {
  sandboxResult: CompanionSandboxResult;
  orchResult?: OrchestrationRunResult | null;
  policy?: OrchestrationPolicyProfile | null;
  originalQuestion: string;
  historyMessagesCount?: number;
  profile?: Partial<ConsultationProfileRecord> | null;
}): ConsultationInspectorTrace {
  const { sandboxResult, orchResult, policy } = params;
  const isPromptOnly = sandboxResult.executionRuntime === 'prompt_only';
  const isDryRun = Boolean(sandboxResult.orchestrationInspection?.dryRun);

  if (orchResult && policy && !isPromptOnly) {
    const trace = buildOrchestratedInspectorTrace({
      storageSource: 'live_studio',
      conversationId: null,
      messageId: null,
      originalQuestion: params.originalQuestion,
      resolvedContextNote: `Testing Studio simulation (${sandboxResult.companionSlug}, dryRun=${isDryRun})`,
      policy,
      orchResult,
      modelUsed: sandboxResult.modelUsed,
      creditsCharged: null,
      totalLatencyMs: sandboxResult.latencyMs ?? orchResult.telemetry.totalLatencyMs,
      tarotSpread: sandboxResult.tarotSpread || null,
      assemblyManifest: sandboxResult.assemblyManifest,
      useFullProfileMemory: false,
      memorySources: ['studio_simulation'],
      historyMessagesCount: params.historyMessagesCount ?? 0,
      profile: params.profile,
      isDryRun,
    });
    if (sandboxResult.replyText) {
      trace.expressionAndConfig.finalResponse = sandboxResult.replyText;
    }
    return trace;
  }

  return buildLightPathInspectorTrace({
    storageSource: 'live_studio',
    pillar: sandboxResult.companionSlug.startsWith('council:') ? 'council' : 'companion',
    actorSlug: sandboxResult.companionSlug,
    actorDisplayName: sandboxResult.companionName,
    tradition: sandboxResult.companionSlug.includes('learn_astrology')
      ? 'pedagogical'
      : sandboxResult.tarotSpread
      ? 'tarot'
      : 'vedic',
    executionMode: isPromptOnly ? 'studio_prompt_only_preview' : 'studio_dry_run',
    originalQuestion: params.originalQuestion,
    actionTaken: 'studio_test',
    modelUsed: sandboxResult.modelUsed,
    systemPrompt:
      sandboxResult.assemblyManifest.fullAssembledPrompt || sandboxResult.assembledSystemPrompt,
    promptIsPreviewOnly: isPromptOnly,
    finalResponse: sandboxResult.replyText || null,
    tokensIn: sandboxResult.usage?.promptTokens ?? 0,
    tokensOut: sandboxResult.usage?.completionTokens ?? 0,
    totalLatencyMs: sandboxResult.latencyMs ?? 0,
    tarotSpread: sandboxResult.tarotSpread || null,
    dailyTransitsInjected: sandboxResult.assemblyManifest.transitsInjected,
    deterministicNote: 'Testing Studio prompt-only inspection mode (O01–O12 did not execute).',
    historyMessagesCount: params.historyMessagesCount ?? 0,
    profile: params.profile,
  });
}

export function buildUnavailableInspectorTrace(params: {
  conversation: {
    id: string;
    user_id?: string | null;
    profile_id?: string | null;
    mode_type?: string | null;
    pillar?: string | null;
    companion_slug?: string | null;
    use_full_profile_memory?: boolean | null;
  };
  message: {
    id: string;
    content: string;
    expert_used?: string | null;
    mode_used?: string | null;
    output_format_used?: string | null;
    language_used?: string | null;
    tokens_in?: number | null;
    tokens_out?: number | null;
    credits_charged?: number | null;
    created_at?: string | null;
  };
  userPromptQuestion?: string | null;
  profile?: Partial<ConsultationProfileRecord> | null;
  adminUserEmail?: string | null;
  reason: string;
}): ConsultationInspectorTrace {
  const { conversation, message } = params;
  const pillar: 'council' | 'companion' | 'clarity' =
    conversation.pillar === 'companion'
      ? 'companion'
      : conversation.pillar === 'clarity'
      ? 'clarity'
      : 'council';

  const profilePii = buildProfilePiiContextFromRecord({
    profile: params.profile,
    userId: conversation.user_id,
    email: params.adminUserEmail,
    conversationId: conversation.id,
    messageId: message.id,
  });

  const actorSlug =
    conversation.companion_slug || message.expert_used || pillar;

  return {
    schemaVersion: 'cc_inspector.1.0',
    capturedAt: message.created_at || new Date().toISOString(),
    storageSource: 'supabase',
    traceCompleteness: 'unavailable',
    unavailableReasons: [params.reason],
    truncatedFields: [],

    overview: {
      conversationId: conversation.id,
      messageId: message.id,
      pillar,
      actorSlug,
      actorDisplayName: actorSlug,
      tradition:
        actorSlug === 'tarot_reader'
          ? 'tarot'
          : actorSlug === 'numerologist'
          ? 'numerology'
          : actorSlug === 'learn_astrology'
          ? 'pedagogical'
          : pillar === 'clarity'
          ? 'clarity'
          : 'vedic',
      activeMethodology: message.mode_used || conversation.mode_type || null,
      executionMode: 'uncaptured_historical_turn',
      orchestrationApplicable: false,
      depth: null,
      depthRationale: 'Unavailable: no diagnostic capture record exists for this message.',
      archetypeIds: [],
      temporalScope: null,
      temporalHorizon: null,
      toolsInvokedCount: 0,
      coverageRatio: null,
      investigationPasses: null,
      adjudicationStatusLabel: 'Unavailable (not captured)',
      modelCalls: 0,
      totalLatencyMs: 0,
      firstDoneLatencyMs: null,
      tokensIn: message.tokens_in ?? 0,
      tokensOut: message.tokens_out ?? 0,
      estimatedCostUsd: null,
      costEstimationNote: 'Unavailable: model ID was not persisted on historical message row.',
      snapshotStatus: {
        bridgeStatus: 'unavailable',
        legacyFallbackUsed: false,
        snapshotSliceFallbackCount: 0,
        provenanceLabel: 'uncaptured_turn',
        birthTimePrecision: null,
        trustCeiling: null,
      },
      actionTaken: 'unavailable',
      modelUsed: null,
      creditsCharged: message.credits_charged ?? null,
    },

    questionUnderstanding: {
      originalQuestion: params.userPromptQuestion || '(unavailable from historical log)',
      resolvedContextNote: null,
      classifiedIntent: null,
      classifiedDomain: message.mode_used || conversation.mode_type || null,
      detectedFluency: null,
      decompositionSource: null,
      analyticalObjectives: [],
      archetypeIds: [],
      archetypeLabels: [],
      propositions: [],
      targetedHouses: [],
      targetedPlanetsOrSubjects: [],
      targetedDivisions: [],
      temporalScope: null,
      temporalHorizon: null,
      clarificationDecision: null,
      depth: null,
      depthRationale: null,
    },

    investigationPlanning: {
      selectedMethodologicalProfiles: [],
      focusedLens: null,
      mandatoryRequirements: [],
      optionalProbes: [],
      plannedTools: [],
      budgetConstraints: null,
      excludedRequirementsNotes: [params.reason],
    },

    evidenceAndTools: {
      toolExecutions: [],
      establishedFindings: [],
      evidenceInventory: null,
      dependabilityProfile: null,
      investigationFrontier: [],
      excludedEvidence: [],
      coverageRatio: null,
      mavStopped: null,
      mavStoppedReason: null,
      deterministicArtifacts: null,
    },

    lensesAndAdjudication: {
      blindLenses: [],
      contradictionLedger: [],
      counterAnalysis: null,
      boundedFollowUpExecuted: false,
      k10Verdicts: [],
      k10SummaryCounts: null,
      dependabilityDisclosures: [],
    },

    expressionAndConfig: {
      isrEvidenceBrief: null,
      isrEvidenceBriefMeta: null,
      expressSystemPrompt: null,
      expressPromptMeta: {
        isTruncated: false,
        originalChars: 0,
        storedChars: 0,
        label: 'unavailable',
      },
      finalResponse: message.content || null,
      groundedCitations: [],
      verificationWarnings: [params.reason],
      leakIntercepted: false,
      activeContracts: {
        languageSlug: message.language_used || null,
        outputSlug: message.output_format_used || null,
      },
      configurationProvenance: {
        sourcesPrecedenceNote: 'Unavailable: runtime trace was not captured for this message.',
        settingsProvenance: {},
        effectiveModels: {
          consultationModel: null,
          stageModels: null,
          activeModelUsed: null,
        },
        promptSections: [],
        companionConfig: null,
        memoryAndContinuitySummary: {
          useFullProfileMemory: Boolean(conversation.use_full_profile_memory ?? true),
          memoryMode: null,
          memorySources: [],
          historyMessagesCount: 0,
          contextIncludedNote: 'Unavailable (turn executed without diagnostic trace capture).',
        },
      },
    },

    performance: {
      stageTelemetry: [],
      totalLatencyMs: 0,
      firstDoneLatencyMs: null,
      modelCallCount: 0,
      modelLatencyMs: null,
      appAndRetrievalLatencyMs: null,
      tokensIn: message.tokens_in ?? 0,
      tokensOut: message.tokens_out ?? 0,
      estimatedCostUsd: null,
      toolExecutionCount: 0,
      repeatedOrRedundantTools: [],
      fallbackExecutionNotes: [],
      budgetLimitations: [params.reason],
      earlyStoppingReason: null,
      errorsAndDegradedNotes: [params.reason],
      cloudflareCpuNote: 'Unavailable: turn runtime timing was not captured.',
    },

    privacyMetadata: {
      exportMode: 'full_admin',
      redactedCategories: ['operational_secrets_only'],
      remainingLimitations: [params.reason],
      containsSensitiveConsultationData: Boolean(profilePii),
      ...(profilePii ? { profilePiiContext: profilePii } : {}),
    },
  };
}
