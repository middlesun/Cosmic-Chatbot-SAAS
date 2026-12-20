/**
 * CosmicCouncil Shared Adaptive Orchestration Runtime (O01–O12) — Core Types
 *
 * Phase P3 (Batch B.1 / DEV11–DEV13 + Targeted DEV14):
 * - Unified runtime converging Chart Analysis (Council) & AI Astrologers (Companions)
 * - 14-collection Investigation State Record (ISR) strictly separated from Expression
 * - All 4 execution modes ('single_pass' | 'tool_assisted' | 'adaptive_multipass' | 'comprehensive')
 * - Decoupled D0–D5 adaptive depths + O12 telemetry & AbortSignal budget governance
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 */

import type { ChatStyle, CompanionAdvisoryMode, CompanionChartAccess, CompanionChatCue } from '../../../components/app/chatTypes';
import type {
  AstrologyEntryRule,
  CompanionAnalyticalDepth,
  CompanionAnalyticalExecutionMode,
  CompanionAstrologicalMemoryMode,
  CompanionFamiliarityPolicy,
  CompanionVerificationMode,
} from '../../../lib/companionV2Schema';
import type { DeepProfileData, LifeContextData } from '../../../lib/lifeContextSchema';
import type { CompiledChartData } from '../chartCompiler';
import type {
  K10AdjudicationBundle,
  K10ContradictionOutcome,
  K10CounterAnalysisChallenge,
  K10Hypothesis,
  K10PrerequisiteNode,
  K10Proposition,
  K10RefineVerdict,
} from '../analyticalKernel/k10Types';
import type {
  AnalyticalFinding,
  AnalyticalToolResponse,
  DiagnosticTrace,
  EntityRef,
  ExplicitRankingDimension,
  RegisteredAnalyticalToolId,
  RetrievalDepth,
  SnapshotBundle,
  ToolkitMethodologyScope,
  ToolkitProfileRepository,
} from '../analyticalToolkit/types';
import type { BridgeStatus } from '../chartIntelligence/types';
import type { OpenRouterMessage } from '../openrouter';
import type {
  EnginePromptOverrides,
  ResolvedOrchestrationStageModels,
} from '../platformSettings';
import type { Stage1RoutingDecision } from '../intentRouter';
import type { Stage2ContextPackage } from '../contextSlicer';
import type { NatalTruthDossierV1 } from '../natalDossier';

export type InvestigationDepth = CompanionAnalyticalDepth; // 'D0' | 'D1' | 'D2' | 'D3' | 'D4' | 'D5'
export type OrchestrationExecutionMode = CompanionAnalyticalExecutionMode;

export type OrchestrationPillar = 'council' | 'companion';

export type InvestigationFrontierStatus = 'established' | 'frontier' | 'closed';

export interface InvestigationFrontierItem {
  id: string;
  label: string;
  status: InvestigationFrontierStatus;
  recommendedToolId?: RegisteredAnalyticalToolId;
  recommendedDepth?: RetrievalDepth;
  reason: string;
  marginalValueEstimate: number; // 0..1 deterministic estimate (not canonical score)
}

export interface CompletedInvestigationStep {
  stepIndex: number;
  toolId: RegisteredAnalyticalToolId;
  retrievalDepth: RetrievalDepth;
  status: AnalyticalToolResponse['status'];
  ok: boolean;
  cacheTier: DiagnosticTrace['cacheTier'];
  latencyMs: number;
  findingsAdded: number;
  limitations: string[];
  reason: string;
  toolArgs?: Record<string, unknown>;
}

export interface ISREvidenceBriefMeta {
  totalEstablishedFindings: number;
  selectedFindingsCount: number;
  selectedFindingIds: string[];
  omittedFindingsCount: number;
  lensTextTruncatedCount: number;
  counterCritiqueTruncated: boolean;
  originalChars: number;
  storedChars: number;
  isTruncated: boolean;
}

export interface OrchestrationBudgetState {
  executionMode: OrchestrationExecutionMode;
  depth: InvestigationDepth;
  toolCeiling: number;
  aiCallCeiling: number;
  toolsUsed: number;
  aiCallsUsed: number;
  toolsRemaining: number;
  aiCallsRemaining: number;
  refineRequired: boolean;
  boundedFollowUpLimit: number;
  boundedFollowUpUsed: number;
  startedAtMs: number;
  elapsedMs: number;
  aborted: boolean;
}

export interface OrchestrationDependabilityProfile {
  birthTimePrecision: 'exact' | 'approximate' | 'unknown_sunrise' | 'missing';
  sensitivityRiskDowngrade: boolean;
  bridgeStatus: BridgeStatus | 'not_run';
  legacyFallbackUsed: boolean;
  provenanceLabel: string;
  trustCeiling: 'usable' | 'provisional' | 'blocked' | 'unavailable';
  provisionalTags: string[];
  disclosures: string[];
}

export type AnalyticalDomainBucket =
  | 'career'
  | 'wealth'
  | 'relationships'
  | 'health'
  | 'spiritual'
  | 'timing'
  | 'education'
  | 'family'
  | 'residence'
  | 'general';

export type TemporalScopeKind =
  | 'none'
  | 'current_moment'
  | 'forward_window_search'
  | 'compare_two_windows'
  | 'life_phase_arc'
  | 'retrospective_anchor';

export type VedicMethodologyLens =
  | 'balanced'
  | 'parashari'
  | 'kp'
  | 'jaimini'
  | 'nakshatra'
  | 'ashtakavarga';

export type BlindLensEvidenceFilter =
  | 'parashari'
  | 'kp'
  | 'jaimini'
  | 'temporal'
  | 'contrarian'
  | 'western_all';

export interface TemporalHorizonSpec {
  startDateIso: string;
  endDateIso: string;
  comparisonLabels?: string[];
  retrospectiveDateIso?: string | null;
}

export interface InvestigativeRequirementSpec {
  id: string;
  label: string;
  category:
    | 'promise'
    | 'deliverability'
    | 'constraint'
    | 'divisional'
    | 'methodology'
    | 'temporal'
    | 'reliability'
    | 'historical';
  minDepth: InvestigationDepth;
  tools: PlannedToolInvocation[];
}

export interface InvestigativeArchetypeSpec {
  id: string;
  label: string;
  domain: AnalyticalDomainBucket;
  k08Domain:
    | 'wealth'
    | 'career'
    | 'relationships'
    | 'education'
    | 'family'
    | 'creativity'
    | 'residence'
    | 'social_influence'
    | 'spirituality'
    | null;
  defaultHouses: number[];
  defaultDivisions: string[];
  keywords: RegExp;
  framingHeuristics: string[];
  mandatoryRequirements: InvestigativeRequirementSpec[];
}

export interface RequirementCoverageRecord {
  id: string;
  label: string;
  category: InvestigativeRequirementSpec['category'];
  status: 'satisfied' | 'partial' | 'unavailable' | 'skipped_budget' | 'not_required_for_depth';
  toolsAttempted: RegisteredAnalyticalToolId[];
  note?: string;
}

export interface OrchestrationSufficiencyStatus {
  sufficientForAnswer: boolean;
  mavStopped: boolean;
  mavStoppedReason: string;
  missingInputFlags: string[];
  unresolvedGapRequests: Array<{
    propositionId: string;
    gapDescription: string;
    recommendedToolId: RegisteredAnalyticalToolId;
    recommendedDepth: RetrievalDepth;
  }>;
  k10SummaryCounts: K10AdjudicationBundle['summaryCounts'] | null;
  requirementCoverage?: RequirementCoverageRecord[];
  coverageRatio?: number;
}

export interface OrchestrationAdjudicationStatus {
  refineExecuted: boolean;
  refineMandatory: boolean;
  llmCounterAnalysisExecuted: boolean;
  boundedFollowUpExecuted: boolean;
  verdicts: Array<{
    propositionId: string;
    title: string;
    initialVerdict: K10RefineVerdict['initialProposedVerdict'];
    adjudicatedVerdict: K10RefineVerdict['adjudicatedVerdict'];
    verdictChanged: boolean;
    constraints: string[];
    limitations: string[];
  }>;
  overturnedUnsupportedCount: number;
  constrainedOrConditionalCount: number;
  contradictionsPreservedCount: number;
  challengesRaisedCount: number;
}

/**
 * Exact 14-Collection Investigation State Record (ISR) specified in
 * CosmicCouncil Foundational Master v1.0 (§O01–O12).
 * Strictly internal — NEVER serialized verbatim to end-user prose or raw chat memory.
 */
export interface InvestigationStateRecord {
  isrId: string;
  profileId: string;
  chartVersion: string;
  referenceDateIso: string;
  // Collection 1
  analyticalObjectives: string[];
  // Collection 2
  propositions: K10Proposition[];
  // Collection 3
  establishedFindings: AnalyticalFinding[];
  // Collection 4
  candidateHypotheses: K10Hypothesis[];
  // Collection 5
  evidenceInventory: {
    evidenceIds: string[];
    ruleRefs: string[];
    authorizedEntityRefs: EntityRef[];
    snapshotBridgeStatus: BridgeStatus | 'not_run';
    legacyFallbackActive: boolean;
    provenanceNotes: string[];
  };
  // Collection 6
  dependabilityProfile: OrchestrationDependabilityProfile;
  // Collection 7
  contradictionLedger: K10ContradictionOutcome[];
  // Collection 8
  dependencyMap: K10PrerequisiteNode[];
  // Collection 9
  investigationFrontier: InvestigationFrontierItem[];
  // Collection 10
  excludedEvidence: Array<{
    source: string;
    reason: string;
    status: string;
  }>;
  // Collection 11
  completedInvestigations: CompletedInvestigationStep[];
  // Collection 12
  remainingBudget: OrchestrationBudgetState;
  // Collection 13
  sufficiencyStatus: OrchestrationSufficiencyStatus;
  // Collection 14
  adjudicationStatus: OrchestrationAdjudicationStatus;
}

export interface PlannedToolInvocation {
  toolId: RegisteredAnalyticalToolId;
  retrievalDepth: RetrievalDepth;
  reason: string;
  requirementId?: string;
  methodology?: ToolkitMethodologyScope | string;
  dimension?: ExplicitRankingDimension | string;
  subject?: string;
  subjects?: string[];
  targetHouse?: number;
  targetHouses?: number[];
  domainId?: string;
  division?: string;
  referenceDateIso?: string;
  params?: Readonly<Record<string, unknown>>;
}

export interface TaskFramingAndPlan {
  depth: InvestigationDepth;
  depthRationale: string;
  isConversationalZeroTool: boolean;
  isDeterministicFactualChartLookup?: boolean;
  analyticalDomain: AnalyticalDomainBucket;
  tradition: 'vedic' | 'western' | 'cross_tradition';
  archetypeIds: string[];
  archetypeLabels: string[];
  temporalScope: TemporalScopeKind;
  temporalHorizon: TemporalHorizonSpec | null;
  focusedLens: VedicMethodologyLens | 'western_balanced' | 'hellenistic' | null;
  mandatoryRequirements: InvestigativeRequirementSpec[];
  framingHeuristics: string[];
  decompositionSource: 'llm_structured' | 'deterministic_fallback' | 'zero_tool';
  missingLifeContextHint?: string | null;
  objectives: string[];
  propositions: K10Proposition[];
  plannedTools: PlannedToolInvocation[];
  blindLensSpecs: Array<{
    lensId: string;
    lensTitle: string;
    focusInstruction: string;
    methodologyFocus: string;
    evidenceSliceFilter?: BlindLensEvidenceFilter;
  }>;
  budget: OrchestrationBudgetState;
  framingTokensIn: number;
  framingTokensOut: number;
  framingModelUsed: string;
}

export interface BlindLensOutcome {
  lensId: string;
  lensTitle: string;
  ok: boolean;
  summary: string;
  methodologyFocus: string;
  tokensIn: number;
  tokensOut: number;
  latencyMs: number;
  error?: string;
}

export interface CounterAnalysisOutcome {
  executed: boolean;
  challenges: K10CounterAnalysisChallenge[];
  llmCritiqueSummary: string | null;
  materialDowngradesTriggered: number;
  tokensIn: number;
  tokensOut: number;
  latencyMs: number;
}

export interface OrchestrationPolicyProfile {
  pillar: OrchestrationPillar;
  actorSlug: string;
  actorDisplayName: string;
  tradition: 'vedic' | 'western' | 'cross_tradition';
  // Level A — Constitution & Safety
  constitutionPrompt: string;
  realismBaselinePrompt: string;
  empathyGuardrailPrompt: string;
  conversationalRulesPrompt: string;
  // Level B — Methodological Discipline
  verificationMode: CompanionVerificationMode;
  methodologicalDirectives: string[];
  // Level C — Individual Practitioner Autonomous Policy (Companions & Council Experts)
  specialistExpertise: string;
  signatureMethodology: string;
  investigationStrategy: string;
  refinementPhilosophy: string;
  astrologyEntryRule: AstrologyEntryRule;
  astrologicalMemoryMode: CompanionAstrologicalMemoryMode;
  advisoryMode: CompanionAdvisoryMode;
  executionMode: OrchestrationExecutionMode;
  defaultDepthOverride?: InvestigationDepth;
  maxAiCallsOverride?: number;
  verifyContradictions: boolean;
  temperature: number;
  coreIdentityCapsule: string;
  characterVoiceBlock: string;
  familiarityPolicy?: CompanionFamiliarityPolicy | null;
  chatStyle: ChatStyle;
  chartAccess: CompanionChartAccess;
  preferredCallName?: string | null;
  responseLength: 'short' | 'detailed';
  toneMode: 'friendly' | 'technical';
  outputSlug: string;
  languageSlug: string;
  turnCount: number;
}

export interface OrchestrationLlmCompletionInput {
  stage: 'framing' | 'investigation' | 'counter_analysis' | 'refine' | 'response_synthesis' | 'memory_extraction';
  model: string;
  system: string;
  messages: OpenRouterMessage[];
  maxTokens?: number;
  temperature?: number;
  jsonMode?: boolean;
  disableReasoning?: boolean;
  reasoningEffort?: 'auto' | 'low' | 'medium' | 'high';
  abortSignal?: AbortSignal;
}

export interface OrchestrationLlmCompletionOutput {
  text: string;
  tokensIn: number;
  tokensOut: number;
  finishReason?: string | null;
  aborted?: boolean;
  cachedTokens?: number | null;
}

export interface OrchestrationLlmStreamInput extends OrchestrationLlmCompletionInput {
  onChunk: (chunk: string) => void;
}

export interface OrchestrationLlmAdapter {
  complete(input: OrchestrationLlmCompletionInput): Promise<OrchestrationLlmCompletionOutput>;
  stream(input: OrchestrationLlmStreamInput): Promise<OrchestrationLlmCompletionOutput>;
}

export interface OrchestrationStageTelemetry {
  stageKey:
    | 'O01_O04_FRAME_PLAN'
    | 'O05_O08_INVESTIGATE'
    | 'O09_CHALLENGE'
    | 'O10_REFINE'
    | 'EXPRESS'
    | 'O11_MEMORY';
  label: string;
  status: 'executed' | 'skipped' | 'aborted' | 'failed';
  latencyMs: number;
  tokensIn: number;
  tokensOut: number;
  modelUsed?: string | null;
  notes?: string;
}

export interface AuthorizedEntityCitation {
  uri: string;
  kind: EntityRef['kind'];
  entityId: string;
  displayLabel: string;
  pillarId: EntityRef['pillarId'];
  viewId: string;
  sliceKey: EntityRef['sliceKey'];
  profileId: string;
  chartVersion: string;
}

export interface O11MemoryExtractionResult {
  memoryMode: CompanionAstrologicalMemoryMode;
  companionScopeSlug: string;
  sharedCanonicalFacts: string[];
  isolatedCompanionAnalyticalNotes: string[];
  factualUserLifeUpdates: string[];
  suppressedLeakCount: number;
}

export interface OrchestrationTelemetrySummary {
  orchestratorVersion: 'o01_o12.p3.1.0';
  pillar: OrchestrationPillar;
  actorSlug: string;
  executionMode: OrchestrationExecutionMode;
  depth: InvestigationDepth;
  depthRationale: string;
  toolsExecuted: number;
  toolCeiling: number;
  aiCallsExecuted: number;
  aiCallCeiling: number;
  blindLensesRun: number;
  refineExecuted: boolean;
  counterAnalysisExecuted: boolean;
  boundedFollowUpExecuted: boolean;
  mavStopped: boolean;
  mavStoppedReason: string;
  bridgeStatus: BridgeStatus | 'not_run';
  legacyFallbackUsed: boolean;
  astrologicalMemoryMode: CompanionAstrologicalMemoryMode;
  totalTokensIn: number;
  totalTokensOut: number;
  estimatedCostUsd: number;
  totalLatencyMs: number;
  aborted: boolean;
  stageTelemetry: OrchestrationStageTelemetry[];
  stageModels: ResolvedOrchestrationStageModels;
  // Phase 1 observable investigative coverage telemetry
  archetypeIds?: string[];
  temporalScope?: TemporalScopeKind;
  temporalHorizon?: TemporalHorizonSpec | null;
  focusedLens?: string | null;
  decompositionSource?: 'llm_structured' | 'deterministic_fallback' | 'zero_tool';
  requiredChecks?: number;
  satisfiedChecks?: number;
  partialChecks?: number;
  unavailableChecks?: number;
  skippedChecks?: number;
  coverageRatio?: number;
  toolsExecutedList?: Array<{
    toolId: RegisteredAnalyticalToolId;
    depth: RetrievalDepth;
    status: AnalyticalToolResponse['status'];
    findingsAdded: number;
    cacheTier: DiagnosticTrace['cacheTier'];
    args?: Record<string, unknown>;
  }>;
  frontierProbesExecuted?: number;
  snapshotSliceFallbackCount?: number;
  tradition?: 'vedic' | 'western' | 'cross_tradition';
  evidenceLimitations?: string[];
}

export type OrchestrationStreamEvent =
  | { type: 'status'; text: string }
  | { type: 'chunk'; text: string };

export interface OrchestrationProfileContext {
  id: string;
  name: string;
  short_name?: string | null;
  is_activated?: boolean | null;
  birth_date: string;
  birth_time: string;
  birth_city: string;
  birth_state?: string | null;
  birth_country: string;
  latitude?: number | null;
  longitude?: number | null;
  timezone_offset?: number | null;
  current_city?: string | null;
  current_state?: string | null;
  current_country?: string | null;
  chart_json?: CompiledChartData | null;
  chart_text_context?: string | null;
  canonical_layer_a_json?: Record<string, unknown> | null;
  life_context_json?: LifeContextData | null;
  deep_profile_json?: DeepProfileData | null;
  profile_memory_summary?: string | null;
  natal_truth_dossier_json?: NatalTruthDossierV1 | null;
  updated_at?: string | null;
  analytical_updated_at?: string | null;
}

export interface OrchestrationAttachmentInput {
  kind: 'image' | 'pdf';
  name: string;
  mimeType: string;
  dataUrl: string;
}

export interface OrchestrationRunInput {
  actorUserId: string;
  actorIsAdmin?: boolean;
  profile: OrchestrationProfileContext | null;
  extraProfiles?: OrchestrationProfileContext[];
  attachments?: OrchestrationAttachmentInput[];
  userPrompt: string;
  historyMessages: OpenRouterMessage[];
  referenceDateIso?: string;
  technicalDirective?: string | null;
  policy: OrchestrationPolicyProfile;
  stageModels: ResolvedOrchestrationStageModels;
  maxOutputTokens: number;
  engineOverrides?: EnginePromptOverrides | null;
  stage1Decision?: Stage1RoutingDecision | null;
  stage2Pkg?: Stage2ContextPackage | null;
  legacyChartContextText?: string | null;
  /** Optional Phase 3 Vedic-only deterministic Hybrid .md sheet (strictly ignored outside tradition==='vedic'). */
  vedicConsultationMarkdown?: string | null;
  /** Optional Phase 3 Vedic-only active target-date Temporal .md sheet (strictly ignored outside tradition==='vedic'). */
  vedicTemporalMarkdown?: string | null;
  vedicMarkdownMode?: 'micro' | 'domain' | 'full' | null;
  vedicMarkdownSource?: 'snapshot_044' | null;
  gocharFeedText?: string | null;
  livingContextText?: string | null;
  profileMemoryText?: string | null;
  extraCompanionContextText?: string | null;
  companionChatMode?: CompanionChatCue | null;
  toolkitRepository?: ToolkitProfileRepository | null;
  llmAdapter?: OrchestrationLlmAdapter;
  abortSignal: AbortSignal;
  onStatus?: (statusText: string) => void;
  onChunk: (chunkText: string) => void;
}

export interface OrchestrationRunResult {
  fullText: string;
  rawText?: string;
  techBreakdown: string | null;
  isr: InvestigationStateRecord;
  k10Bundle: K10AdjudicationBundle | null;
  snapshot: SnapshotBundle | null;
  blindLenses: BlindLensOutcome[];
  counterAnalysis: CounterAnalysisOutcome;
  authorizedEntityRefs: EntityRef[];
  citations: AuthorizedEntityCitation[];
  memoryExtraction: O11MemoryExtractionResult;
  telemetry: OrchestrationTelemetrySummary;
  tokensIn: number;
  tokensOut: number;
  aborted: boolean;
  leakIntercepted: boolean;
  expressSystemPrompt?: string;
  isrEvidenceBrief?: string;
  isrEvidenceBriefMeta?: ISREvidenceBriefMeta;
  plan?: TaskFramingAndPlan;
}
