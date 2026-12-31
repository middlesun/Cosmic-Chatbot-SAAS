import type {
  ChatStyle,
  CompanionChatCue,
  MessageReferralPayload,
} from '../../components/app/chatTypes';
import {
  calculateWeightedChatTurn,
  estimateChatApiCostUsd,
  type ChatPricingSnapshot,
} from '../../lib/chatBilling';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import {
  getOrFetchDailyTransits,
  isAstrologyApiConfigured,
} from './astrologyApi';
import {
  compileBirthChartLocalDeterministicFallback,
  formatChartForLLM,
  hasMinimalBirthCoordinates,
  type CompiledChartData,
} from './chartCompiler';
import {
  normalizeCompanionSlug,
  type CompanionPresetRecord,
  type ResolvedCompanionCapabilities,
} from './companionPresets';
import {
  drawTarotSpread,
  extractNumerologyHintsFromPrompt,
  formatPythagoreanNumerologyContext,
  formatTarotSpreadContext,
  formatTropicalWesternContext,
  type DrawnTarotSpread,
} from './divinationEngines';
import {
  applyCompanionTurnVerification,
  buildChatStyleInstruction,
  buildClaritySystemPromptAsync,
  buildCompanionSystemPromptAsync,
  buildOrchestrationInspectionFromResult,
  buildOrchestrationPolicyFromCompanion,
  buildSimulatedProfileAndBond,
  parseCompanionReplyPreview,
  resolveCompanionTemperature,
  type ChatPillar,
  type CompanionDiagnosticTelemetry,
  type CompanionPersona,
  type CompanionSandboxResult,
  type CompanionStudioSimulationConfig,
  type ReferrableCompanionSummary,
} from './companionEngine';
import {
  capTelemetryPreview,
  isAdminInspectorCaptureEnabled,
  isPipelineLoggingEnabled,
} from './pipelineLogger';
import type {
  ConsultationInspectorTrace,
  InspectorConfigSource,
} from '../../lib/consultationInspectorTypes';
import {
  buildLightPathInspectorTrace,
  buildOrchestratedInspectorTrace,
  buildSandboxInspectorTrace,
} from './consultationInspector';
import {
  estimateTokensRough,
  type CompanionAnalyticalExecutionMode,
  type CompanionVerificationMode,
} from '../../lib/companionV2Schema';
import type { CompanionBondState } from './memoryArchivist';
import {
  DEFAULT_COMPANION_EMPATHY_FIRST_GUARDRAIL,
  normalizeChatStyle,
  WESTERN_ANTI_CLICHE_RULES,
  WESTERN_TIER1_REASONING_LAWS,
} from './enginePromptDefaults';
import { createInMemoryToolkitRepository } from './analyticalToolkit/gateway';
import type { ToolkitProfileRepository } from './analyticalToolkit/types';
import { loadConsultationMarkdownBundle } from './chartIntelligenceSnapshotStore';
import { runDirectCiVedicConsultation } from './directCiConsultation';
import {
  runCompanionDirectCiConsultation,
  shouldRunCompanionVedicCi,
} from './companionDirectCi';
import {
  runAdaptiveCiVedicConsultation,
  type AdaptiveCiTestOverrides,
} from './adaptiveCiConsultation';
import {
  findSimpleReadingTagIndex,
  type DualReadingTelemetry,
} from '../../lib/dualReading';
import {
  createOpenRouterOrchestrationAdapter,
  executeO01O12Orchestration,
  resolveCouncilMethodologyProfile,
  type AuthorizedEntityCitation,
  type OrchestrationExecutionMode,
  type OrchestrationLlmAdapter,
  type OrchestrationPolicyProfile,
  type OrchestrationTelemetrySummary,
} from './orchestration';
import {
  createOpenRouterCompletion,
  getConsultationModel,
  getConsultationModelAsync,
  getUtilityModel,
  getUtilityModelAsync,
  isOpenRouterConfigured,
  isOpenRouterConfiguredAsync,
  safeExtractJson,
  streamOpenRouterCompletion,
  type OpenRouterContentPart,
  type OpenRouterMessage,
} from './openrouter';
import {
  getCoreCouncilConstitutionAsync,
  getWesternCoreCouncilConstitutionAsync,
  resolvePromptModules,
} from './promptDefaults';
import {
  getActiveRecipeForTarget,
  getChatbotConfig,
  getEnginePromptOverrides,
  getPricingConfig,
  getResolvedGuideConfig,
  getResolvedOpenRouterRuntime,
  sanitizeLegacyAnalyticalRules,
  type ChatBillingWeights,
  type GuideSuggestionsConfig,
  type SuggestionsConfig,
  type VedicExecutionMode,
} from './platformSettings';
import {
  PROMPT_EXTRACTION_REFUSAL,
  containsInternalPromptLeak,
  detectPromptExtractionAttempt,
  sanitizeAssistantOutput,
  sanitizeVedicProse,
} from './abuseGuard';
import type {
  CouncilAnalystNote,
  DeepProfileData,
  LifeContextData,
} from '../../lib/lifeContextSchema';
import { formatDeepProfileForLLM } from './lifeContextGuard';
import {
  DEFAULT_COUNCIL_EXPERT_SLUG,
  normalizeCouncilSlug,
  type TimingProgressWidget,
  type UserFluencyTier,
  type VedicSynthesisMeta,
} from '../../lib/vedicTypes';
import {
  compileStage2ContextPackage,
  type DailyTransitSliceInput,
  type ExtraProfileSliceInput,
  type Stage2ContextPackage,
} from './contextSlicer';
import {
  evaluateStage1Routing,
  type Stage1RoutingDecision,
} from './intentRouter';
import type { NatalTruthDossierV1 } from './natalDossier';
import {
  appendTurnVerificationModifier,
  buildIntentOutputContract,
  buildShortReplyBreakdownInstruction,
  buildTimingWidgetPlacementInstruction,
  buildVedicPathAPrompt,
  buildVoiceAndFormatInstructions,
  extractTechBreakdown,
  resolveTurnVerificationModifier,
  VEDIC_ANTI_CLICHE_RULES,
  VEDIC_TIER1_REASONING_LAWS,
  type VedicVoicePreset,
} from './vedicAstrologerEngine';

export {
  getConsultationModel,
  getConsultationModelAsync,
  isOpenRouterConfigured,
  isOpenRouterConfiguredAsync,
  detectPromptExtractionAttempt,
  PROMPT_EXTRACTION_REFUSAL,
  sanitizeAssistantOutput,
};

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function calculateCreditsFromUsage(
  tokensIn: number,
  tokensOut: number,
  responseText: string,
  weights?: ChatBillingWeights,
  options?: { modelId?: string | null; deepAudit?: boolean }
): number {
  return calculateWeightedChatTurn({
    tokensIn,
    tokensOut,
    responseText,
    weights,
    modelId: options?.modelId,
    deepAudit: options?.deepAudit,
  }).units;
}

export function resolveSafeTurnCreditCharge(params: {
  creditsCharged: number;
  availableBalance: number;
  wasLeakIntercepted?: boolean;
  aborted?: boolean;
  isSnapshotPendingAnalyticalWait?: boolean;
  bridgeStatus?: string | null;
  mavStoppedReason?: string | null;
  timingWidgetsCount?: number;
}): number {
  if (
    params.wasLeakIntercepted ||
    params.aborted ||
    params.isSnapshotPendingAnalyticalWait ||
    (params.mavStoppedReason === 'snapshot_pending_async_preparation' &&
      (params.timingWidgetsCount ?? 0) === 0)
  ) {
    return 0;
  }
  const raw = Number.isFinite(params.creditsCharged) ? Math.max(0, Math.trunc(params.creditsCharged)) : 0;
  const bal = Number.isFinite(params.availableBalance) ? Math.max(0, Math.trunc(params.availableBalance)) : 0;
  return Math.min(raw, bal);
}

export interface ConsultationAttachmentInput {
  kind: 'image' | 'pdf';
  name: string;
  mimeType: string;
  dataUrl: string;
}

export interface SuggestionItem {
  id: string;
  text: string;
  technical_directive?: string;
}

export interface MessageSuggestions {
  followups: SuggestionItem[];
  deeper_analysis: SuggestionItem[];
}

export interface ConsultationProfileRecord {
  id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean;
  gender?: string | null;
  is_activated: boolean;
  has_birth_chart?: boolean;
  chart_text_context: string | null;
  chart_json?: CompiledChartData | null;
  canonical_layer_a_json?: Record<string, unknown> | null;
  profile_memory_summary: string | null;
  life_context_json?: LifeContextData | null;
  life_context_completeness?: number | null;
  deep_profile_json?: DeepProfileData | null;
  analyst_notes_json?: CouncilAnalystNote[] | null;
  natal_truth_dossier_json?: NatalTruthDossierV1 | null;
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
  updated_at?: string | null;
  analytical_updated_at?: string | null;
}

export interface PriorInstantClarityContext {
  reportOrderId: string;
  reportName: string;
  astrologyMode: 'vedic' | 'western';
  partnerProfileId?: string | null;
  originalCustomerContext?: string | null;
  summaryCapsule: string;
  completedAt?: string | null;
  createdAt?: string | null;
  chartVersion?: string | null;
}

export function formatPriorInstantClarityContextBlock(
  ctx: PriorInstantClarityContext | null | undefined
): string {
  if (!ctx || !ctx.summaryCapsule || !ctx.summaryCapsule.trim()) return '';
  const modeLabel = ctx.astrologyMode === 'western' ? 'Western Tropical' : 'Vedic Sidereal';
  const dated = ctx.completedAt || ctx.createdAt || 'unknown date';
  const synastryNote = ctx.partnerProfileId
    ? 'Dual-Chart Synastry: Chart A and Chart B were analyzed separately — keep placements and dashas distinct.'
    : '';
  const customerContextNote =
    ctx.originalCustomerContext && ctx.originalCustomerContext.trim()
      ? `Original Customer Context & Questions:\n${ctx.originalCustomerContext.trim().slice(0, 4000)}`
      : '';
  return [
    'PRIOR INSTANT CLARITY ANALYSIS CONTEXT (GROUNDED MULTI-TURN CONTINUITY):',
    `Report: ${ctx.reportName} (${modeLabel}) · Completed: ${dated}`,
    ctx.chartVersion ? `Captured Chart Version: ${ctx.chartVersion}` : '',
    synastryNote,
    customerContextNote,
    ctx.summaryCapsule.trim(),
    'CONTINUITY & FRESHNESS RULE: Build directly on these prior verified findings across Turn 2, Turn 3, and beyond without contradicting them unnecessarily. Respect all chartVersion caveats and epistemic guardrails (no fabricated probabilities or 0-100 composite scores). If current Chart Intelligence evidence or birth data has changed since this report was generated, explicitly disclose the shift and defer to the fresh Chart Intelligence evidence.',
  ]
    .filter(Boolean)
    .join('\n');
}

export interface StreamConsultationParams {
  userId: string;
  pillar?: ChatPillar;
  companionPersona?: CompanionPersona | null;
  companionPreset?: CompanionPresetRecord | null;
  companionBond?: CompanionBondState | null;
  companionChatMode?: CompanionChatCue | null;
  companionCrossThreadSummary?: string | null;
  councilReadingNotesText?: string | null;
  priorReportContext?: PriorInstantClarityContext | null;
  referrableCompanions?: ReferrableCompanionSummary[];
  clientLocalHour?: number | null;
  adminPreview?: boolean;
  captureAdminInspector?: boolean;
  userEmail?: string | null;
  conversation: {
    id: string;
    profile_id: string | null;
    linked_report_id?: string | null;
    mode_type: string;
    use_full_profile_memory: boolean;
    title: string;
    pillar?: ChatPillar;
    companion_slug?: string | null;
    companion_chat_mode?: CompanionChatCue | null;
    companion_persona_json?: CompanionPersona | null;
    thread_memory_summary?: string | null;
    thread_memory_msg_count?: number | null;
  };
  profile: ConsultationProfileRecord | null;
  scopeMemoryContext?: string | null;
  extraProfiles?: ConsultationProfileRecord[];
  attachments?: ConsultationAttachmentInput[];
  historyMessages: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    excluded_from_context: boolean;
  }>;
  parentQuoteMessage: {
    id: string;
    role: string;
    content: string;
  } | null;
  userPrompt: string;
  technicalDirective?: string | null;
  expertSlug: string;
  modeSlug: string;
  outputSlug: string;
  languageSlug: string;
  toneMode?: 'friendly' | 'technical';
  responseLength?: 'short' | 'detailed';
  preferredCallName?: string | null;
  stage1Decision?: Stage1RoutingDecision | null;
  userPriorFluency?: UserFluencyTier | null;
  deepAudit?: boolean;
  voicePreset?: VedicVoicePreset;
  dailyTransitsOverride?: DailyTransitSliceInput | null;
  llmAdapterOverride?: OrchestrationLlmAdapter;
  toolkitRepositoryOverride?: ToolkitProfileRepository;
  consultationMarkdownOverride?: {
    microMd?: string | null;
    temporalMd?: string | null;
    mode?: 'micro' | 'domain' | 'full' | null;
    source?: 'snapshot_044' | null;
    natalCacheIdentityHash?: string | null;
    engineBundleVersion?: string | null;
    bridgeStatus?: string | null;
  } | null;
  vedicExecutionModeOverride?: VedicExecutionMode | null;
  masterPromptOverride?: string | null;
  masterPromptSlugOverride?: string | null;
  adaptiveCiOverrides?: AdaptiveCiTestOverrides;
  abortSignal: AbortSignal;
  onStatus?: (statusText: string) => void;
  onTimingWidgets?: (widgets: TimingProgressWidget[]) => void;
  onTarotSpread?: (spread: DrawnTarotSpread) => void;
  onChunk: (chunkText: string) => void;
}

export interface PendingBirthProfileDraft {
  name: string;
  birth_date: string; // YYYY-MM-DD
  birth_time: string; // HH:MM (24-hour)
  birth_time_display?: string;
  place_query: string;
  birth_city?: string;
  birth_state?: string;
  birth_country?: string;
  gender?: string;
  relationship?: string;
  original_question?: string;
}

export interface CompanionAnalyticalStageSlot {
  stage: number;
  key: string;
  label: string;
  status: 'executed' | 'skipped' | 'aborted' | 'failed' | 'reserved_future';
  latencyMs?: number;
  tokensIn?: number;
  tokensOut?: number;
  modelUsed?: string | null;
  notes?: string;
}

export interface CompanionPipelineTelemetryPayload extends CompanionDiagnosticTelemetry {
  appliedVerificationMode?: CompanionVerificationMode | 'skipped';
  executionMode: CompanionAnalyticalExecutionMode;
  modelId: string;
  maxOutputTokens: number;
  systemPromptPreview?: string | null;
  analyticalStages: CompanionAnalyticalStageSlot[];
  o12Telemetry?: OrchestrationTelemetrySummary;
  authorizedEntityRefs?: AuthorizedEntityCitation[];
}

export interface StreamConsultationResult {
  fullText: string;
  simpleContent?: string | null;
  dualReadingTelemetry?: DualReadingTelemetry | null;
  techBreakdown?: string | null;
  tokensIn: number;
  tokensOut: number;
  actualCostUsd?: number | null;
  estimatedCostUsd?: number | null;
  reasoningTokens?: number | null;
  cachedTokens?: number | null;
  modelUsed?: string | null;
  pricingSnapshot?: ChatPricingSnapshot | null;
  creditsCharged: number;
  aborted: boolean;
  leakIntercepted?: boolean;
  pendingProfile?: PendingBirthProfileDraft | null;
  suggestions?: MessageSuggestions | null;
  referral?: MessageReferralPayload | null;
  renderStyle?: ChatStyle;
  vedicMeta?: VedicSynthesisMeta | null;
  stage2Pkg?: Stage2ContextPackage | null;
  timingWidgets?: TimingProgressWidget[];
  tarotSpread?: DrawnTarotSpread | null;
  companionTelemetry?: CompanionPipelineTelemetryPayload | null;
  orchestrationTelemetry?: OrchestrationTelemetrySummary | null;
  entityCitations?: AuthorizedEntityCitation[];
  bridgeStatus?: string | null;
  isSnapshotPendingAnalyticalWait?: boolean;
  legacyFallbackUsed?: boolean;
  isolatedCompanionAnalyticalNotes?: string[];
  inspectorTrace?: ConsultationInspectorTrace | null;
}

function normalizeDraftBirthTime(raw: string): string | null {
  const cleaned = raw.trim();
  const match24 = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(cleaned);
  if (match24) {
    const h = Number(match24[1]);
    const m = Number(match24[2]);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  }
  const match12 = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i.exec(cleaned);
  if (match12) {
    let h = Number(match12[1]);
    const m = Number(match12[2] || '0');
    const period = match12[3].toLowerCase();
    if (h >= 1 && h <= 12 && m >= 0 && m <= 59) {
      if (period === 'pm' && h !== 12) h += 12;
      if (period === 'am' && h === 12) h = 0;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  }
  return null;
}

function formatTime12Hour(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

const PROFILE_CONFIRM_REGEX = /<CC_PROFILE_CONFIRM>([\s\S]*?)<\/CC_PROFILE_CONFIRM>/i;
const PARTIAL_PROFILE_CONFIRM_REGEX = /<CC_PROFILE_CONFIRM[\s\S]*$/i;
const SUGGESTIONS_BLOCK_REGEX = /<<<SUGGESTIONS_JSON>>>([\s\S]*?)<<<END_SUGGESTIONS_JSON>>>/i;
const PARTIAL_SUGGESTIONS_REGEX = /<<<SUGGESTIONS(?:_JSON)?[\s\S]*$/i;
const REFERRAL_BLOCK_REGEX = /<<<REFERRAL:([\s\S]*?)>>>/i;
const PARTIAL_REFERRAL_REGEX = /<<<REFERRAL[\s\S]*$/i;

function makeSuggestionId(prefix: string): string {
  const bytes = new Uint8Array(4);
  globalThis.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

function normalizeSuggestionList(
  rawList: unknown,
  prefix: string,
  maxItems: number,
  includeDirective: boolean
): SuggestionItem[] {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set<string>();
  const out: SuggestionItem[] = [];

  for (const entry of rawList) {
    let rawText = '';
    let rawDirective = '';
    if (typeof entry === 'string') {
      rawText = entry;
    } else if (entry && typeof entry === 'object') {
      const rec = entry as Record<string, unknown>;
      rawText = typeof rec.text === 'string' ? rec.text : typeof rec.question === 'string' ? rec.question : '';
      rawDirective =
        typeof rec.technical_directive === 'string'
          ? rec.technical_directive
          : typeof rec.directive === 'string'
          ? rec.directive
          : '';
    }

    const cleanedText = rawText
      .replace(/^\d+[\).\s-]+/, '')
      .replace(/^[-•*]\s+/, '')
      .trim()
      .slice(0, 220);

    if (!cleanedText || cleanedText.length < 6) continue;
    const key = cleanedText.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const item: SuggestionItem = {
      id: makeSuggestionId(prefix),
      text: cleanedText,
    };
    if (includeDirective && rawDirective.trim()) {
      item.technical_directive = rawDirective.trim().slice(0, 600);
    }
    out.push(item);
    if (out.length >= maxItems) break;
  }

  return out;
}

export function extractHiddenDirectives(
  rawText: string,
  suggestionsConfig?: Pick<
    SuggestionsConfig,
    'followups_enabled' | 'deeper_analysis_enabled' | 'max_followups' | 'max_deeper_analysis'
  >,
  referrableCompanions?: ReferrableCompanionSummary[]
): {
  cleanText: string;
  techBreakdown: string | null;
  pendingProfile: PendingBirthProfileDraft | null;
  suggestions: MessageSuggestions | null;
  referral: MessageReferralPayload | null;
} {
  let pendingProfile: PendingBirthProfileDraft | null = null;
  const profileMatch = PROFILE_CONFIRM_REGEX.exec(rawText);

  if (profileMatch && profileMatch[1]) {
    try {
      const parsed = JSON.parse(profileMatch[1].trim()) as Record<string, unknown>;
      const name = typeof parsed.name === 'string' ? parsed.name.trim().slice(0, 80) : '';
      const birthDate = typeof parsed.birth_date === 'string' ? parsed.birth_date.trim() : '';
      const rawTime = typeof parsed.birth_time === 'string' ? parsed.birth_time.trim() : '';
      const normalizedTime = normalizeDraftBirthTime(rawTime);
      const birthCity = typeof parsed.birth_city === 'string' ? parsed.birth_city.trim().slice(0, 80) : '';
      const birthState = typeof parsed.birth_state === 'string' ? parsed.birth_state.trim().slice(0, 80) : '';
      const birthCountry = typeof parsed.birth_country === 'string' ? parsed.birth_country.trim().slice(0, 80) : '';
      const rawPlaceQuery = typeof parsed.place_query === 'string' ? parsed.place_query.trim().slice(0, 180) : '';
      const placeQuery =
        rawPlaceQuery || [birthCity, birthState, birthCountry].filter(Boolean).join(', ');

      if (name && /^\d{4}-\d{2}-\d{2}$/.test(birthDate) && normalizedTime && placeQuery) {
        pendingProfile = {
          name,
          birth_date: birthDate,
          birth_time: normalizedTime,
          birth_time_display:
            typeof parsed.birth_time_display === 'string' && parsed.birth_time_display.trim()
              ? parsed.birth_time_display.trim()
              : formatTime12Hour(normalizedTime),
          place_query: placeQuery,
          birth_city: birthCity || undefined,
          birth_state: birthState || undefined,
          birth_country: birthCountry || undefined,
          gender: typeof parsed.gender === 'string' && parsed.gender.trim() ? parsed.gender.trim() : undefined,
          relationship:
            typeof parsed.relationship === 'string' && parsed.relationship.trim()
              ? parsed.relationship.trim()
              : undefined,
          original_question:
            typeof parsed.original_question === 'string' && parsed.original_question.trim()
              ? parsed.original_question.trim().slice(0, 400)
              : undefined,
        };
      }
    } catch {
      pendingProfile = null;
    }
  }

  let suggestions: MessageSuggestions | null = null;
  const sugMatch = SUGGESTIONS_BLOCK_REGEX.exec(rawText);
  if (sugMatch && sugMatch[1] && !pendingProfile) {
    const parsed = safeExtractJson<{
      followups?: unknown;
      deeper_analysis?: unknown;
    }>(sugMatch[1].trim(), {});

    const maxF = suggestionsConfig?.max_followups ?? 8;
    const maxD = suggestionsConfig?.max_deeper_analysis ?? 4;
    const followups =
      suggestionsConfig?.followups_enabled === false
        ? []
        : normalizeSuggestionList(parsed.followups, 'fu', maxF, false);
    const deeperAnalysis =
      suggestionsConfig?.deeper_analysis_enabled === false
        ? []
        : normalizeSuggestionList(parsed.deeper_analysis, 'da', maxD, true);

    if (followups.length > 0 || deeperAnalysis.length > 0) {
      suggestions = {
        followups,
        deeper_analysis: deeperAnalysis,
      };
    }
  }

  let referral: MessageReferralPayload | null = null;
  const refMatch = REFERRAL_BLOCK_REGEX.exec(rawText);
  if (refMatch && refMatch[1]) {
    const parsed = safeExtractJson<{
      slug?: unknown;
      name?: unknown;
      reason?: unknown;
    }>(refMatch[1].trim(), {});
    const normalizedSlug = normalizeCompanionSlug(
      typeof parsed.slug === 'string' ? parsed.slug : ''
    );
    if (normalizedSlug) {
      const matched =
        referrableCompanions?.find((c) => c.slug.toLowerCase() === normalizedSlug) || null;
      if (!referrableCompanions || referrableCompanions.length === 0 || matched) {
        referral = {
          slug: matched ? matched.slug : normalizedSlug,
          name:
            matched?.name ||
            (typeof parsed.name === 'string' && parsed.name.trim()
              ? parsed.name.trim().slice(0, 60)
              : normalizedSlug),
          reason:
            typeof parsed.reason === 'string' && parsed.reason.trim()
              ? parsed.reason.trim().slice(0, 220)
              : undefined,
        };
      }
    }
  }

  const strippedBase = rawText
    .replace(PROFILE_CONFIRM_REGEX, '')
    .replace(SUGGESTIONS_BLOCK_REGEX, '')
    .replace(REFERRAL_BLOCK_REGEX, '')
    .replace(PARTIAL_PROFILE_CONFIRM_REGEX, '')
    .replace(PARTIAL_SUGGESTIONS_REGEX, '')
    .replace(PARTIAL_REFERRAL_REGEX, '')
    .trimEnd();

  const { mainText: cleanText, techBreakdown } = extractTechBreakdown(strippedBase);

  return { cleanText, techBreakdown, pendingProfile, suggestions, referral };
}

export function extractPendingProfileConfirmation(rawText: string): {
  cleanText: string;
  pendingProfile: PendingBirthProfileDraft | null;
} {
  const { cleanText, pendingProfile } = extractHiddenDirectives(rawText);
  return { cleanText, pendingProfile };
}

async function buildStaticSystemInstruction(params: {
  expertSlug: string;
  modeSlug: string;
  outputSlug: string;
  languageSlug: string;
  modeType?: string;
  toneMode: 'friendly' | 'technical';
  responseLength: 'short' | 'detailed';
  preferredCallName?: string | null;
  turnCount: number;
  profile: StreamConsultationParams['profile'];
  extraProfiles?: ConsultationProfileRecord[];
  userPrompt: string;
  historyMessages: StreamConsultationParams['historyMessages'];
  technicalDirective?: string | null;
}): Promise<{
  systemInstruction: string;
  modelOverride: string | null;
  wantsSuggestions: boolean;
  resolvedSuggestions: GuideSuggestionsConfig;
  chatStyle: ChatStyle;
  tarotSpread?: DrawnTarotSpread | null;
  numerologySummary?: string | null;
  chartSystemsInjected: string[];
  promptSections: Array<{
    key: string;
    label: string;
    source: InspectorConfigSource;
    charCount: number;
    estimatedTokens?: number;
    preview?: string;
  }>;
}> {
  const [guideCfg, coreConstitution, activeModeRecipe] = await Promise.all([
    getResolvedGuideConfig(params.expertSlug),
    getCoreCouncilConstitutionAsync(),
    getActiveRecipeForTarget('mode', params.modeSlug),
  ]);

  const recipeSteps = activeModeRecipe
    ? (activeModeRecipe.steps_json || []).filter((s) => s && s.enabled !== false && s.prompt_slug)
    : [];
  const isLearnAstrology =
    params.expertSlug === 'learn_astrology' || params.modeType === 'learn_astrology';

  const slugsToResolve = Array.from(
    new Set([
      params.expertSlug,
      ...(isLearnAstrology ? ['learn_astrology'] : []),
      params.languageSlug,
      ...recipeSteps.map((s) => s.prompt_slug),
    ])
  );

  const { bodies: promptBodies, models: promptModels } = await resolvePromptModules(slugsToResolve);

  const modelOverride =
    activeModeRecipe?.model_id ||
    promptModels[params.expertSlug] ||
    guideCfg.model_id ||
    (isLearnAstrology ? promptModels['learn_astrology'] : null) ||
    promptModels[params.languageSlug] ||
    null;

  const recipeBlocks: string[] = [];
  for (const step of recipeSteps) {
    const body =
      typeof step.inline_override === 'string' && step.inline_override.trim()
        ? step.inline_override.trim()
        : promptBodies[step.prompt_slug];
    if (body) {
      recipeBlocks.push(body);
    }
  }

  const primaryExpertPrompt =
    promptBodies[params.expertSlug] ||
    (isLearnAstrology ? promptBodies['learn_astrology'] : '') ||
    '';

  const isHellenistic = params.expertSlug === 'hellenistic_astrologer';
  const isWesternOrModern =
    params.expertSlug === 'western_astrologer' ||
    params.expertSlug === 'modern_astrologer' ||
    isHellenistic;
  const isTarot = params.expertSlug === 'tarot_reader';
  const isNumerology = params.expertSlug === 'numerologist';
  const westernConstitution = isWesternOrModern
    ? await getWesternCoreCouncilConstitutionAsync()
    : coreConstitution;

  const sections: string[] = [
    isWesternOrModern ? westernConstitution : coreConstitution,
    sanitizeLegacyAnalyticalRules(guideCfg.combined_rules_text || ''),
    sanitizeLegacyAnalyticalRules(primaryExpertPrompt),
    ...recipeBlocks.map((b) => sanitizeLegacyAnalyticalRules(b)),
    sanitizeLegacyAnalyticalRules(promptBodies[params.languageSlug] || ''),
  ].filter(Boolean);

  if (params.toneMode === 'friendly') {
    sections.push(
      isWesternOrModern
        ? `COMMUNICATION DEPTH — FRIENDLY MODE (NON-TECHNICAL): Perform all analytical synthesis silently behind the scenes, then explain your answer in warm, clear, everyday conversational language. Avoid overwhelming technical jargon, raw degrees, or dense aspect chains unless the user explicitly asks to see the technical breakdown. Translate factors directly into relatable life guidance and clear calendar timing windows.`
        : `COMMUNICATION DEPTH — FRIENDLY MODE (NON-TECHNICAL): Perform all analytical synthesis silently behind the scenes, then explain your answer in warm, clear, everyday conversational language. Avoid overwhelming technical jargon, raw planetary degrees, Nakshatra pada math, or dense chains unless the user explicitly asks to see the technical breakdown. Translate factors directly into relatable life guidance and clear calendar timing windows.`
    );
  } else if (isHellenistic) {
    sections.push(
      `COMMUNICATION DEPTH — DETAILED MODE (HELLENISTIC CLASSICAL): Ground your analysis in Tropical Whole Sign houses (wsH), Day/Night Sect (lights & benefics/malefics of and contrary to sect), essential dignity & Egyptian Bounds (terms), the Hermetic Lots (Fortune, Spirit, Eros, Necessity), Annual Profections & Lord of the Year, and Zodiacal Releasing (Spirit/Fortune L1–L2 chapters) wherever it sharpens and illuminates the answer, keeping prose calm and cohesive.`
    );
  } else if (isWesternOrModern) {
    sections.push(
      `COMMUNICATION DEPTH — DETAILED MODE: You are free to weave in authentic Tropical Western technical precision—exact Tropical sign placements, degrees, house cusps, tight Ptolemaic aspect orbs, elemental/modal balance, and transit timing cycles—wherever it clarifies and deepens the explanation, keeping the prose natural rather than forcefully academic.`
    );
  } else if (!isTarot && !isNumerology) {
    sections.push(
      `COMMUNICATION DEPTH — DETAILED MODE: You are free to weave in authentic Jyotish technical precision—Rashi placements, house lordships, planetary strengths/Shadbala/Ashtakavarga, Nakshatra & KP Sub-Lord significators, divisional Vargas (D9/D10), and active Vimshottari Mahadasha–Antardasha–Pratyantardasha cycles—wherever it illuminates the reasoning, keeping the explanation clear and natural rather than forcefully jargon-heavy.`
    );
  }

  if (params.responseLength === 'short') {
    sections.push(
      `RESPONSE LENGTH — SHORT: Keep the answer crisp, high-signal, and concise (around 120–200 words max). Lead with the direct conclusion upfront, give the top 2–3 key insights or timing dates, and skip unnecessary filler or lengthy preambles.`
    );
    if (!isTarot && !isNumerology && !isLearnAstrology) {
      sections.push(
        buildShortReplyBreakdownInstruction(
          params.toneMode === 'friendly' ? 'beginner' : 'guided_bridge',
          params.languageSlug,
          isWesternOrModern ? 'western' : 'vedic'
        )
      );
    }
  } else {
    sections.push(
      `RESPONSE LENGTH — DETAILED: Provide a thorough, well-paced, comprehensive reading that unpacks the reasoning, relevant timing shifts, and practical next steps without cutting corners.`
    );
  }

  sections.push(buildChatStyleInstruction(guideCfg.chat_style, { isCouncil: true }));

  // Speak naturally with "you/your" directly rather than addressing the user by name or account handle.

  if (params.turnCount > 0) {
    sections.push(
      `ONGOING CONVERSATION CONTINUITY (Message #${params.turnCount + 1} in this thread): Continue the live dialogue naturally from the previous exchange. Do NOT greet the user again, do NOT say hello, and do NOT re-introduce yourself.`
    );
  }

  const currentLocationLabel = params.profile
    ? [params.profile.current_city, params.profile.current_state, params.profile.current_country]
        .filter((s) => typeof s === 'string' && s.trim().length > 0)
        .join(', ')
    : '';

  // Discipline-specific deterministic engines & profile context injection
  let drawnSpread: DrawnTarotSpread | null = null;
  let numerologySummary: string | null = null;
  const chartSystemsInjected: string[] = [];
  if (isTarot) {
    drawnSpread = drawTarotSpread(params.userPrompt);
    chartSystemsInjected.push('tarot_deterministic_spread');
    sections.push(formatTarotSpreadContext(drawnSpread));
    if (params.profile) {
      sections.push(
        `OPTIONAL PROFILE CONTEXT (Background Only): Reading for ${params.profile.name}${
          currentLocationLabel ? ` (currently in ${currentLocationLabel})` : ''
        }. Keep the Tarot cards as the primary lens.`
      );
    }
  } else if (isNumerology) {
    let targetName = params.profile?.name || '';
    let targetDob = params.profile?.birth_date || '';
    if (!targetName || !targetDob) {
      const combinedRecentUserText = [
        ...params.historyMessages
          .filter((m) => m.role === 'user')
          .slice(-4)
          .map((m) => m.content),
        params.userPrompt,
      ].join('\n');
      const extracted = extractNumerologyHintsFromPrompt(combinedRecentUserText);
      if (!targetName && extracted.name) targetName = extracted.name;
      if (!targetDob && extracted.birthDate) targetDob = extracted.birthDate;
    }

    const numerologyBlock = formatPythagoreanNumerologyContext({
      fullName: targetName,
      birthDate: targetDob,
    });
    if (numerologyBlock) {
      numerologySummary = numerologyBlock;
      chartSystemsInjected.push('pythagorean_numerology');
      sections.push(numerologyBlock);
    } else {
      sections.push(
        `NUMEROLOGY SCOPE: No birth profile or personal name/birth date has been provided yet. Answer general numerology questions directly; if the user wants a personal chart reading, warmly ask for their full name and date of birth.`
      );
    }
  } else if (isWesternOrModern) {
    if (params.profile) {
      const tropicalBlock = formatTropicalWesternContext({
        chartJson: params.profile.chart_json,
        birthDate: params.profile.birth_date,
        profileName: params.profile.name,
        currentLocationLabel: currentLocationLabel || null,
      });
      if (tropicalBlock) {
        chartSystemsInjected.push('tropical_western');
        sections.push(tropicalBlock);
      } else {
        sections.push(
          `SELECTED PROFILE: Name: ${params.profile.name} | Born: ${params.profile.birth_date} ${params.profile.birth_time} in ${params.profile.birth_city}, ${params.profile.birth_country}.${
            currentLocationLabel ? ` | Currently lives in: ${currentLocationLabel}.` : ''
          }\nNote: Full Tropical chart coordinates are being prepared. Do not guess exact planetary degrees or Rising sign if the Tropical chart block is absent.`
        );
      }
    } else {
      sections.push(
        `SESSION SCOPE: GENERAL WESTERN / MODERN ASTROLOGY (No birth chart attached yet).`
      );
    }
  } else {
    // Vedic Astrologer (default Council guide) & legacy analysis modes
    if (params.profile) {
      const richVedicContext =
        params.profile.chart_text_context?.startsWith('VERIFIED CANONICAL VEDIC CHART JSON:')
          ? params.profile.chart_text_context
          : params.profile.chart_json
          ? formatChartForLLM(params.profile.chart_json, 'vedic')
          : params.profile.chart_text_context;

      if (richVedicContext) {
        chartSystemsInjected.push(isLearnAstrology ? 'learn_astrology_vedic_chart' : 'vedic_ephemeris');
        sections.push(
          `ACTIVE NATAL CHART CONTEXT (VERIFIED EPHEMERIS):\n${richVedicContext}${
            currentLocationLabel
              ? `\n\nCURRENT RESIDENCE / LOCATION: ${currentLocationLabel} (Note for relocation, foreign settlement, travel, and local transit timing context).`
              : ''
          }`
        );
      } else {
        sections.push(`SELECTED PROFILE:
Name: ${params.profile.name} | Born: ${params.profile.birth_date} ${params.profile.birth_time} in ${params.profile.birth_city}, ${params.profile.birth_country}.${
          currentLocationLabel ? ` | Currently lives in: ${currentLocationLabel}.` : ''
        }
Note: Full planetary ephemeris data is being prepared for this profile. Do not guess exact planetary degrees or Dashas if ephemeris context is absent.`);
      }
    } else {
      sections.push(`SESSION SCOPE: GENERAL / LEARN ASTROLOGY (No primary natal chart attached yet).`);
    }
  }

  // Birth-chart natural intake helper applies ONLY to Astrology guides when no profile is attached
  if (
    !params.profile &&
    !isTarot &&
    !isNumerology &&
    !isLearnAstrology &&
    guideCfg.features.auto_intake !== false
  ) {
    sections.push(`CONVERSATIONAL BIRTH CHART INTAKE (WHEN NO CHART IS ATTACHED):
- If the user asks a general astrology question (concepts, transits, meanings), answer it directly and helpfully without demanding birth details.
- If the user asks for a personal reading or shares someone's birth details in natural language (for example: "Hey I need a reading about Sam, born on 11th July 2001"), NEVER invent or guess Lagna/Rising, Moon sign, planetary degrees, or Dashas from memory.
- Instead, warmly collect ONLY the missing required details among these 4 fields:
  1. Name (whose chart is this — if the user says "my chart" and you know their name, use it or ask warmly)
  2. Date of Birth
  3. Time of Birth (in AM/PM — if they say they don't know the exact time, offer to use 12:00 PM approximate)
  4. Place of Birth (City, State/Country)
- Keep your intake follow-up short, warm, and effortless to answer.
- The moment ALL 4 details (Name, Date, Time, and Place) are gathered across the conversation, present them clearly in a short summary (using a readable date like "11 July 2001" and 12-hour AM/PM time) and end by asking: "Kindly confirm if these details are accurate?"
- On the very last line of ONLY that confirmation message (never before all 4 fields are known, never inside code fences, and never mention this hidden tag to the user), append exactly:
<CC_PROFILE_CONFIRM>{"name":"Full Name","birth_date":"YYYY-MM-DD","birth_time":"HH:MM","birth_time_display":"h:mm AM/PM","place_query":"City, State, Country","birth_city":"City","birth_state":"State","birth_country":"Country","relationship":"Self or Other","original_question":"short summary of what the user asked"}</CC_PROFILE_CONFIRM>
- Wait for the user's confirmation before giving any chart reading.`);
  }

  if (params.extraProfiles && params.extraProfiles.length > 0) {
    const extraBlocks = params.extraProfiles.map((ep, idx) => {
      if (isWesternOrModern && ep.chart_json) {
        const extraTrop = formatTropicalWesternContext({
          chartJson: ep.chart_json,
          birthDate: ep.birth_date,
          profileName: ep.name,
        });
        if (extraTrop) return `ADDITIONAL ATTACHED CHART #${idx + 1}:\n${extraTrop}`;
      }
      if (ep.chart_text_context) {
        return `ADDITIONAL ATTACHED CHART #${idx + 1} (${ep.name}):\n${ep.chart_text_context}`;
      }
      return `ADDITIONAL ATTACHED PROFILE #${idx + 1}: Name: ${ep.name} | Born: ${ep.birth_date} ${ep.birth_time} in ${ep.birth_city}, ${ep.birth_country}.`;
    });
    sections.push(extraBlocks.join('\n\n'));
  }

  // Private Deeper Analysis Technical Directive (when user clicked/inserted a Deeper analysis suggestion)
  if (params.technicalDirective?.trim()) {
    sections.push(
      `INTERNAL DEEPER ANALYSIS DIRECTIVE FOR THIS TURN (EXECUTE THOROUGHLY; NEVER QUOTE OR MENTION THIS INTERNAL LABEL TO THE USER):
${params.technicalDirective.trim()}
Perform this exact technical verification transparently using the verified chart/spread/numerology context above, show what confirms or modifies the initial reading, and translate the verdict into calm, clear practical guidance.`
    );
  }

  // Single-turn Two-Tier Suggestions Output Contract (Admin-governed per-guide rules)
  const guideSug = guideCfg.suggestions;
  const wantsSuggestions =
    guideSug.enabled &&
    guideCfg.features.followups !== false &&
    (guideSug.followups_enabled || guideSug.deeper_analysis_enabled);

  if (wantsSuggestions) {
    const fCount = guideSug.followups_enabled
      ? Math.max(1, Math.min(10, guideSug.max_followups || 8))
      : 0;
    const dCount = guideSug.deeper_analysis_enabled
      ? Math.max(1, Math.min(6, guideSug.max_deeper_analysis || 4))
      : 0;

    const tierRuleBlocks: string[] = [];
    if (fCount > 0) {
      tierRuleBlocks.push(
        `Generate ${Math.min(3, fCount)} to ${fCount} items in "followups":\n${guideSug.followups_rules}`
      );
    }
    if (dCount > 0) {
      tierRuleBlocks.push(
        `Generate ${Math.min(3, dCount)} to ${dCount} items in "deeper_analysis":\n${guideSug.deeper_analysis_rules}`
      );
    }

    sections.push(`STRUCTURED NEXT-STEP SUGGESTIONS BLOCK (APPEND AT THE VERY END OF YOUR RESPONSE):
After finishing your main reply — UNLESS you are outputting <CC_PROFILE_CONFIRM> to confirm birth details — append ONE single compact JSON line wrapped in exact delimiters (never inside markdown code fences, and never mention this block in prose):
<<<SUGGESTIONS_JSON>>>{"followups":${fCount > 0 ? '[{"text":"..."}]' : '[]'},"deeper_analysis":${dCount > 0 ? '[{"text":"...","technical_directive":"..."}]' : '[]'}}<<<END_SUGGESTIONS_JSON>>>

${tierRuleBlocks.join('\n\n')}

Keep the JSON strictly valid UTF-8 single-line JSON with double quotes and no trailing commas.`);
  }

  const promptSections: Array<{
    key: string;
    label: string;
    source: InspectorConfigSource;
    charCount: number;
    estimatedTokens?: number;
    preview?: string;
  }> = [
    {
      key: isWesternOrModern ? 'western_constitution' : 'vedic_constitution',
      label: isWesternOrModern ? 'Western Core Constitution' : 'Vedic Core Constitution',
      source: 'db_override',
      charCount: (isWesternOrModern ? westernConstitution : coreConstitution).length,
      estimatedTokens: estimateTokensRough(isWesternOrModern ? westernConstitution : coreConstitution),
    },
    ...(primaryExpertPrompt
      ? [
          {
            key: `expert_${params.expertSlug}`,
            label: `Expert Prompt Module (${params.expertSlug})`,
            source: 'db_override' as InspectorConfigSource,
            charCount: primaryExpertPrompt.length,
            estimatedTokens: estimateTokensRough(primaryExpertPrompt),
          },
        ]
      : []),
    ...(recipeBlocks.length > 0
      ? [
          {
            key: `mode_${params.modeSlug}`,
            label: `Mode Recipe (${params.modeSlug})`,
            source: 'mode_recipe' as InspectorConfigSource,
            charCount: recipeBlocks.join('\n\n').length,
            estimatedTokens: estimateTokensRough(recipeBlocks.join('\n\n')),
          },
        ]
      : []),
    ...(drawnSpread
      ? [
          {
            key: 'tarot_spread_engine',
            label: `Deterministic Tarot Spread (${drawnSpread.spreadName})`,
            source: 'dynamic_context' as InspectorConfigSource,
            charCount: formatTarotSpreadContext(drawnSpread).length,
            estimatedTokens: estimateTokensRough(formatTarotSpreadContext(drawnSpread)),
          },
        ]
      : []),
    ...(numerologySummary
      ? [
          {
            key: 'pythagorean_numerology_engine',
            label: 'Deterministic Pythagorean Numerology Block',
            source: 'dynamic_context' as InspectorConfigSource,
            charCount: numerologySummary.length,
            estimatedTokens: estimateTokensRough(numerologySummary),
          },
        ]
      : []),
  ];

  return {
    systemInstruction: sections.join('\n\n---\n\n'),
    modelOverride,
    wantsSuggestions,
    resolvedSuggestions: guideSug,
    chatStyle: guideCfg.chat_style,
    tarotSpread: drawnSpread,
    numerologySummary,
    chartSystemsInjected,
    promptSections,
  };
}

export async function streamConsultationResponse(
  params: StreamConsultationParams
): Promise<StreamConsultationResult> {
  const turnStartedAtMs = Date.now();
  const [runtime, pricingConfig, engineOverrides, chatbotConfig, inspectorCaptureEnabled] =
    await Promise.all([
      getResolvedOpenRouterRuntime(),
      getPricingConfig(),
      getEnginePromptOverrides(),
      getChatbotConfig(),
      params.captureAdminInspector
        ? isAdminInspectorCaptureEnabled().catch(() => true)
        : Promise.resolve(false),
    ]);
  const shouldCaptureInspector = Boolean(params.captureAdminInspector && inspectorCaptureEnabled);

  const activePillar: ChatPillar =
    params.pillar ||
    params.conversation.pillar ||
    'council';
  const activeCompanionPersona =
    params.companionPersona || params.conversation.companion_persona_json || null;

  const toneMode = params.toneMode === 'friendly' ? 'friendly' : 'technical';
  const responseLength = params.responseLength === 'short' ? 'short' : 'detailed';
  const activeHistory = params.historyMessages.filter((m) => !m.excluded_from_context);
  const verbatimWindowSize = Math.max(
    14,
    Math.min(20, runtime.tokenLimits.max_history_turns || 18)
  );
  const verbatimHistory = activeHistory.slice(-verbatimWindowSize);
  const historyOpenRouterMessages: OpenRouterMessage[] = [];

  if (activeHistory.length > verbatimWindowSize) {
    const olderTurns = activeHistory.slice(0, activeHistory.length - verbatimWindowSize);
    const storedSummary = params.conversation.thread_memory_summary?.trim();
    const fallbackOlderDigest = !storedSummary
      ? olderTurns
          .slice(-14)
          .map(
            (m) =>
              `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${String(m.content || '')
                .replace(/\[\[BUBBLE\]\]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, 140)}`
          )
          .join('\n')
          .slice(0, 1600)
      : '';
    const compactionBrief = storedSummary || fallbackOlderDigest;
    if (compactionBrief) {
      historyOpenRouterMessages.push({
        role: 'user',
        content: `[LOSSLESS THREAD CONTINUITY SUMMARY — EARLIER CONVERSATION CONTEXT]\n${compactionBrief}\n[Use this summary to maintain 100% continuity on personal facts, prior conclusions, and chart elements already covered without repeating basic introductions.]`,
      });
      if (verbatimHistory[0]?.role !== 'assistant') {
        historyOpenRouterMessages.push({
          role: 'assistant',
          content:
            'Understood — I have the full continuity from our earlier messages and will build directly on it.',
        });
      }
    }
  }

  for (const m of verbatimHistory) {
    historyOpenRouterMessages.push({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    });
  }

  let finalUserText = params.userPrompt.trim();
  if (params.parentQuoteMessage) {
    const snippet = params.parentQuoteMessage.content.slice(0, 900);
    finalUserText = `[Replying directly to this earlier insight from the Council:]
"""
${snippet}
"""

User's specific question: ${finalUserText}`;
  }

  // =========================================================================
  // ASTROLOGY STAGE 2 -> STAGE 3 DUAL SYNTHESIS (Vedic + Western/Modern Council)
  // Keeps Companion, Clarity, Tarot, Numerology, learn_astrology,
  // report_followup, & uncharted birth intake cleanly isolated.
  // Attachments supplement O01–O12 rather than bypassing it.
  // =========================================================================
  const normalizedExpertSlug = normalizeCouncilSlug(params.expertSlug);
  const isWesternStyleExpert =
    normalizedExpertSlug === 'western_astrologer' ||
    normalizedExpertSlug === 'modern_astrologer' ||
    normalizedExpertSlug === 'hellenistic_astrologer';

  let effectiveProfile = params.profile;
  let lazyLocalFallbackApplied = false;
  if (
    effectiveProfile &&
    !effectiveProfile.chart_json &&
    hasMinimalBirthCoordinates({
      birthDate: effectiveProfile.birth_date,
      latitude: effectiveProfile.latitude,
      longitude: effectiveProfile.longitude,
    })
  ) {
    try {
      const localCompiled = compileBirthChartLocalDeterministicFallback({
        name: effectiveProfile.name,
        birthDate: effectiveProfile.birth_date,
        birthTime: effectiveProfile.birth_time || '12:00:00',
        birthCity: effectiveProfile.birth_city || '',
        birthState: effectiveProfile.birth_state || null,
        birthCountry: effectiveProfile.birth_country || '',
        latitude: effectiveProfile.latitude,
        longitude: effectiveProfile.longitude,
        timezoneOffset: effectiveProfile.timezone_offset ?? null,
        mode: isWesternStyleExpert ? 'western' : 'vedic',
      });
      effectiveProfile = {
        ...effectiveProfile,
        chart_json: localCompiled.chartJson,
        chart_text_context:
          effectiveProfile.chart_text_context || localCompiled.chartTextContext,
      };
      lazyLocalFallbackApplied = true;
    } catch {
      // Non-fatal: keep profile without chart_json if birth data is incomplete
    }
  }

  const isWesternCouncilTurn =
    activePillar === 'council' &&
    isWesternStyleExpert &&
    params.modeSlug !== 'learn_astrology' &&
    params.conversation.mode_type !== 'learn_astrology' &&
    params.conversation.mode_type !== 'report_followup' &&
    Boolean(effectiveProfile?.chart_json);
  const isVedicCouncilTurn =
    activePillar === 'council' &&
    !isWesternCouncilTurn &&
    !isWesternStyleExpert &&
    normalizedExpertSlug !== 'tarot_reader' &&
    normalizedExpertSlug !== 'numerologist' &&
    normalizedExpertSlug !== 'learn_astrology' &&
    params.modeSlug !== 'learn_astrology' &&
    params.conversation.mode_type !== 'learn_astrology' &&
    params.conversation.mode_type !== 'report_followup' &&
    Boolean(effectiveProfile?.chart_json);

  const isStructuredAstrologyTurn = isVedicCouncilTurn || isWesternCouncilTurn;
  const astroTradition: 'vedic' | 'western' = isWesternCouncilTurn ? 'western' : 'vedic';

  if (isStructuredAstrologyTurn && effectiveProfile?.chart_json) {
    const [guideCfg, coreConstitution, activeModeRecipe] = await Promise.all([
      getResolvedGuideConfig(normalizedExpertSlug),
      getCoreCouncilConstitutionAsync(),
      getActiveRecipeForTarget('mode', params.modeSlug),
    ]);

    const effectiveConstitution = isWesternCouncilTurn
      ? engineOverrides.western_core_council_constitution?.trim() ||
        (await getWesternCoreCouncilConstitutionAsync())
      : coreConstitution;

    const recipeSteps = activeModeRecipe
      ? (activeModeRecipe.steps_json || []).filter((s) => s && s.enabled !== false && s.prompt_slug)
      : [];
    const slugsToResolve = Array.from(
      new Set([normalizedExpertSlug, ...recipeSteps.map((s) => s.prompt_slug)])
    );

    const effectiveVedicExecutionMode: VedicExecutionMode =
      params.vedicExecutionModeOverride || chatbotConfig.vedic_execution_mode || 'legacy_o01_o12';
    const isAdaptiveCiTurn =
      !isWesternCouncilTurn &&
      astroTradition === 'vedic' &&
      effectiveVedicExecutionMode === 'adaptive_ci';

    const [{ bodies: promptBodies, models: promptModels }, dailyTransitData, resolvedDecision] =
      await Promise.all([
        resolvePromptModules(slugsToResolve),
        (async (): Promise<{ slice: DailyTransitSliceInput | null; feedText: string | null }> => {
          if (params.dailyTransitsOverride) {
            return { slice: params.dailyTransitsOverride, feedText: null };
          }
          try {
            const daily = await getOrFetchDailyTransits();
            return {
              slice: {
                transitDate: daily.transitDate,
                planets: daily.planets,
                slowTransitPairs: daily.slowTransitPairs,
                westernPlanets: daily.westernPlanets,
                source: daily.source,
                providerId: daily.providerId,
                referenceUtcIso: daily.referenceUtcIso,
              },
              feedText: isWesternCouncilTurn ? daily.westernTransitsText : daily.transitsText,
            };
          } catch {
            return { slice: null, feedText: null };
          }
        })(),
        isAdaptiveCiTurn
          ? Promise.resolve(null)
          : params.stage1Decision
            ? Promise.resolve(params.stage1Decision)
            : evaluateStage1Routing({
                userPrompt: params.userPrompt,
                lifeContext: effectiveProfile.life_context_json || null,
                profileName: effectiveProfile.name,
                hasPrimaryProfile: true,
                extraProfilesCount: params.extraProfiles?.length || 0,
                modeSlug: params.modeSlug,
                isFollowUpTurn: activeHistory.some((m) => m.role === 'user'),
                bypassClarification: true,
                technicalDirective: params.technicalDirective,
                tradition: astroTradition,
              }),
      ]);

    const astroModelOverride =
      activeModeRecipe?.model_id ||
      promptModels[normalizedExpertSlug] ||
      guideCfg.model_id ||
      null;
    const vedicModel = astroModelOverride || runtime.consultationModel || getConsultationModel();

    const modeRecipeBlocks: string[] = [];
    for (const step of recipeSteps) {
      const body =
        typeof step.inline_override === 'string' && step.inline_override.trim()
          ? step.inline_override.trim()
          : promptBodies[step.prompt_slug];
      if (body) modeRecipeBlocks.push(body);
    }

    const extraSlices: ExtraProfileSliceInput[] = (params.extraProfiles || [])
      .filter((ep): ep is ConsultationProfileRecord & { chart_json: CompiledChartData } =>
        Boolean(ep.chart_json)
      )
      .map((ep) => ({
        label: ep.name,
        chart: ep.chart_json,
        dossier: ep.natal_truth_dossier_json || null,
      }));

    // Phase 1 Methodological Integrity:
    // - Western / Hellenistic Council keeps its complete Stage 2 pipeline (WesternTruthDossierV1 + 18 w_* + 14 w_prio_*).
    // - Vedic Council runs independently on V2 / K01–K10 / Q01–Q08 / T01–T08 / AT01–AT08 / O01–O12
    //   WITHOUT legacy SUTRA formula cartridges, canonical playbooks, or raw legacy dossier injection!
    const stage2Pkg: Stage2ContextPackage | null =
      !isAdaptiveCiTurn && effectiveProfile?.chart_json && resolvedDecision
        ? await compileStage2ContextPackage({
            tradition: isWesternCouncilTurn ? 'western' : 'vedic',
            routerResult: resolvedDecision.routerResult,
            playbook: resolvedDecision.playbook,
            chart: effectiveProfile.chart_json,
            dossier: effectiveProfile.natal_truth_dossier_json || null,
            lifeContext: effectiveProfile.life_context_json || null,
            dailyTransits: dailyTransitData.slice,
            extraProfiles: extraSlices,
            contextTrapPromptNote: resolvedDecision.contextTrapPromptNote || null,
            userPrompt: params.userPrompt,
            expertSlug: normalizedExpertSlug,
          })
        : null;

    if (isWesternCouncilTurn && stage2Pkg?.timingWidgets && stage2Pkg.timingWidgets.length > 0) {
      params.onTimingWidgets?.(stage2Pkg.timingWidgets);
    }

    const vedicBaseTokens =
      responseLength === 'short'
        ? Math.max(runtime.tokenLimits.chat_short + 400, 1200)
        : Math.max(runtime.tokenLimits.chat_detailed, 4800);

    const currentLocationLabel = [
      effectiveProfile.current_city,
      effectiveProfile.current_state,
      effectiveProfile.current_country,
    ]
      .filter((s) => typeof s === 'string' && s.trim().length > 0)
      .join(', ');
    const gocharWithLocation = [
      dailyTransitData.feedText || '',
      currentLocationLabel
        ? `CURRENT RESIDENCE / LOCATION: ${currentLocationLabel} (Note for relocation and local timing context).`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const deepProfileBlock =
      params.conversation.use_full_profile_memory && effectiveProfile.deep_profile_json
        ? formatDeepProfileForLLM(effectiveProfile.deep_profile_json, {
            maxItemsPerBucket: 3,
            maxEntries: 8,
          })
        : '';
    const memoryParts = [
      params.conversation.use_full_profile_memory && effectiveProfile.profile_memory_summary
        ? effectiveProfile.profile_memory_summary
        : '',
      deepProfileBlock
        ? `CITED DEEP PROFILE CONTEXT (Emotional reality, practical constraints & goals — weave gently):\n${deepProfileBlock}`
        : '',
    ].filter(Boolean);
    const memoryText = memoryParts.length > 0 ? memoryParts.join('\n\n') : null;

    const westernPromptBuilt =
      stage2Pkg && resolvedDecision
        ? buildVedicPathAPrompt({
            constitutionPrompt: effectiveConstitution,
            conversationalRules: guideCfg.combined_rules_text,
            expertDirective: promptBodies[normalizedExpertSlug] || '',
            modeRecipeBlocks,
            engineOverrides,
            pkg: stage2Pkg,
            chart: effectiveProfile.chart_json,
            routerFluency: resolvedDecision.routerResult.detected_user_fluency,
            toneMode,
            responseLength,
            outputSlug: params.outputSlug,
            languageSlug: params.languageSlug,
            voicePreset: params.voicePreset,
            gocharFeedText: gocharWithLocation || null,
            profileMemorySummary: memoryText,
            preferredCallName: params.preferredCallName,
            turnCount: activeHistory.length,
            technicalDirective: params.technicalDirective,
            priorInferredFluency: params.userPriorFluency,
            chatStyle: guideCfg.chat_style,
          })
        : null;

    const effectiveFluency: UserFluencyTier =
      westernPromptBuilt?.effectiveFluency ??
      (toneMode === 'technical'
        ? 'practitioner'
        : resolvedDecision?.routerResult.detected_user_fluency ||
          params.userPriorFluency ||
          'beginner');

    // For Vedic 2-chart synastry transparency: attach compact supplemental partner ephemeris
    // while disclosing honestly that K01–K10 / AT01–AT08 evaluate single-chart structural baselines.
    const vedicPartnerSupplement =
      !isWesternCouncilTurn && extraSlices.length > 0
        ? [
            'SUPPLEMENTAL PARTNER / COMPARISON CHART(S) (Single-chart kernel tools evaluated the primary profile above; cross-chart comparison below is supplemental reference — disclose this boundary calmly if assessing compatibility):',
            ...extraSlices.slice(0, 2).map((ep) => {
              const txt = formatChartForLLM(ep.chart, 'vedic') || '';
              return `### Partner Profile: ${ep.label}\n${txt.slice(0, 4500)}`;
            }),
          ].join('\n\n')
        : null;

    // Configurable Adaptive CI Single-Pass Path (additive; direct_ci and legacy O01–O12 remain untouched)
    if (isAdaptiveCiTurn) {
      let lastAdaptiveSnapshot: ChatPricingSnapshot | null = null;
      const memSources: string[] = [];
      if (params.conversation.use_full_profile_memory && effectiveProfile.profile_memory_summary) {
        memSources.push('profile_memory_summary');
      }
      if (deepProfileBlock) memSources.push('deep_profile_json');
      if (vedicPartnerSupplement) memSources.push('partner_ephemeris_supplement');

      const adaptiveRes = await runAdaptiveCiVedicConsultation({
        userId: params.userId,
        userEmail: params.userEmail,
        conversationId: params.conversation.id,
        profile: effectiveProfile,
        chatbotConfig,
        guideOutputFormatSlug: guideCfg.output_format_slug ?? null,
        conversationalRulesText: guideCfg.combined_rules_text,
        engineOverrides,
        expertSlug: normalizedExpertSlug,
        userPrompt: params.userPrompt,
        finalUserText,
        historyMessages: historyOpenRouterMessages,
        attachments: params.attachments,
        technicalDirective: params.technicalDirective,
        deepAudit: params.deepAudit,
        modeSlug: params.modeSlug,
        outputSlug: params.outputSlug,
        languageSlug: params.languageSlug,
        toneMode,
        responseLength,
        preferredCallName: params.preferredCallName,
        voicePreset: params.voicePreset,
        effectiveFluencyFallback: effectiveFluency,
        model: vedicModel,
        maxOutputTokens:
          typeof chatbotConfig.adaptive_ci_config?.max_output_tokens === 'number' &&
          Number.isFinite(chatbotConfig.adaptive_ci_config.max_output_tokens) &&
          chatbotConfig.adaptive_ci_config.max_output_tokens >= 400
            ? Math.min(32768, Math.round(chatbotConfig.adaptive_ci_config.max_output_tokens))
            : vedicBaseTokens,
        temperature: 0.45,
        chatStyle: guideCfg.chat_style,
        gocharFeedText: gocharWithLocation || null,
        dailyTransitsPlanets: dailyTransitData.slice?.planets ?? null,
        dailyTransitsSlowPairs: dailyTransitData.slice?.slowTransitPairs ?? null,
        dailyTransitsDateIso: dailyTransitData.slice?.transitDate ?? null,
        dailyTransitsSource: dailyTransitData.slice?.source ?? null,
        dailyTransitsProviderId: dailyTransitData.slice?.providerId ?? null,
        dailyTransitsReferenceUtcIso: dailyTransitData.slice?.referenceUtcIso ?? null,
        profileMemoryText: memoryText,
        memorySources: memSources,
        useFullProfileMemory: params.conversation.use_full_profile_memory,
        partnerSupplementText: vedicPartnerSupplement,
        resolvedContextNote: params.parentQuoteMessage
          ? 'Direct reply to quoted assistant insight'
          : null,
        captureInspector: shouldCaptureInspector,
        turnStartedAtMs,
        calculateCredits: (tin, tout, text) => {
          const calc = calculateWeightedChatTurn({
            tokensIn: tin,
            tokensOut: tout,
            responseText: text,
            weights: pricingConfig.chat_billing,
            modelId: vedicModel,
            deepAudit: params.deepAudit,
          });
          lastAdaptiveSnapshot = calc.snapshot;
          return calc.units;
        },
        consultationMarkdownOverride: params.consultationMarkdownOverride,
        llmAdapterOverride: params.llmAdapterOverride,
        adaptiveCiOverrides: params.adaptiveCiOverrides,
        abortSignal: params.abortSignal,
        onStatus: params.onStatus,
        onTimingWidgets: params.onTimingWidgets,
        onChunk: params.onChunk,
      });

      return {
        fullText: adaptiveRes.fullText,
        simpleContent: adaptiveRes.simpleContent ?? null,
        dualReadingTelemetry: adaptiveRes.dualReadingTelemetry ?? null,
        techBreakdown: adaptiveRes.techBreakdown,
        timingWidgets: adaptiveRes.timingWidgets,
        tokensIn: adaptiveRes.tokensIn,
        tokensOut: adaptiveRes.tokensOut,
        actualCostUsd: adaptiveRes.actualCostUsd ?? null,
        estimatedCostUsd: adaptiveRes.estimatedCostUsd ?? null,
        reasoningTokens: adaptiveRes.reasoningTokens ?? null,
        cachedTokens: adaptiveRes.cachedTokens ?? null,
        modelUsed: adaptiveRes.modelUsed || vedicModel,
        pricingSnapshot: lastAdaptiveSnapshot,
        creditsCharged: adaptiveRes.creditsCharged,
        aborted: adaptiveRes.aborted,
        leakIntercepted: adaptiveRes.leakIntercepted,
        pendingProfile: null,
        suggestions: null,
        vedicMeta: adaptiveRes.vedicMeta,
        stage2Pkg: null,
        renderStyle: adaptiveRes.renderStyle,
        bridgeStatus: adaptiveRes.bridgeStatus,
        isSnapshotPendingAnalyticalWait: adaptiveRes.isSnapshotPendingAnalyticalWait,
        legacyFallbackUsed: false,
        inspectorTrace: adaptiveRes.inspectorTrace,
      };
    }

    // Configurable Direct CI Single-Pass Path (additive alternative; legacy O01–O12 remains untouched below)
    if (
      !isWesternCouncilTurn &&
      astroTradition === 'vedic' &&
      effectiveVedicExecutionMode === 'direct_ci' &&
      resolvedDecision
    ) {
      let lastDirectSnapshot: ChatPricingSnapshot | null = null;
      const memSources: string[] = [];
      if (params.conversation.use_full_profile_memory && effectiveProfile.profile_memory_summary) {
        memSources.push('profile_memory_summary');
      }
      if (deepProfileBlock) memSources.push('deep_profile_json');
      if (vedicPartnerSupplement) memSources.push('partner_ephemeris_supplement');

      const directRes = await runDirectCiVedicConsultation({
        userId: params.userId,
        userEmail: params.userEmail,
        conversationId: params.conversation.id,
        profile: effectiveProfile,
        chatbotConfig,
        userPrompt: params.userPrompt,
        finalUserText,
        historyMessages: historyOpenRouterMessages,
        attachments: params.attachments,
        technicalDirective: params.technicalDirective,
        deepAudit: params.deepAudit,
        modeSlug: params.modeSlug,
        outputSlug: params.outputSlug,
        languageSlug: params.languageSlug,
        toneMode,
        responseLength,
        preferredCallName: params.preferredCallName,
        effectiveFluency,
        model: vedicModel,
        maxOutputTokens: vedicBaseTokens,
        temperature: 0.45,
        chatStyle: guideCfg.chat_style,
        stage1Decision: resolvedDecision,
        stage2Pkg,
        gocharFeedText: gocharWithLocation || null,
        profileMemoryText: memoryText,
        memorySources: memSources,
        useFullProfileMemory: params.conversation.use_full_profile_memory,
        partnerSupplementText: vedicPartnerSupplement,
        resolvedContextNote: params.parentQuoteMessage
          ? 'Direct reply to quoted assistant insight'
          : null,
        captureInspector: shouldCaptureInspector,
        turnStartedAtMs,
        calculateCredits: (tin, tout, text) => {
          const calc = calculateWeightedChatTurn({
            tokensIn: tin,
            tokensOut: tout,
            responseText: text,
            weights: pricingConfig.chat_billing,
            modelId: vedicModel,
            deepAudit: params.deepAudit,
          });
          lastDirectSnapshot = calc.snapshot;
          return calc.units;
        },
        masterPromptOverride: params.masterPromptOverride,
        masterPromptSlugOverride: params.masterPromptSlugOverride,
        consultationMarkdownOverride: params.consultationMarkdownOverride,
        llmAdapterOverride: params.llmAdapterOverride,
        abortSignal: params.abortSignal,
        onStatus: params.onStatus,
        onTimingWidgets: params.onTimingWidgets,
        onChunk: params.onChunk,
      });

      return {
        fullText: directRes.fullText,
        simpleContent: directRes.simpleContent ?? null,
        dualReadingTelemetry: directRes.dualReadingTelemetry ?? null,
        techBreakdown: directRes.techBreakdown,
        timingWidgets: directRes.timingWidgets,
        tokensIn: directRes.tokensIn,
        tokensOut: directRes.tokensOut,
        actualCostUsd: directRes.actualCostUsd ?? null,
        estimatedCostUsd: directRes.estimatedCostUsd ?? null,
        reasoningTokens: directRes.reasoningTokens ?? null,
        cachedTokens: directRes.cachedTokens ?? null,
        modelUsed: directRes.modelUsed || vedicModel,
        pricingSnapshot: lastDirectSnapshot,
        creditsCharged: directRes.creditsCharged,
        aborted: directRes.aborted,
        leakIntercepted: directRes.leakIntercepted,
        pendingProfile: null,
        suggestions: null,
        vedicMeta: directRes.vedicMeta,
        stage2Pkg: directRes.stage2Pkg,
        renderStyle: directRes.renderStyle,
        bridgeStatus: directRes.bridgeStatus,
        isSnapshotPendingAnalyticalWait: directRes.isSnapshotPendingAnalyticalWait,
        legacyFallbackUsed: directRes.legacyFallbackUsed,
        inspectorTrace: directRes.inspectorTrace,
      };
    }

    // Minimal plain ephemeris emergency fallback for Vedic Council turns (NO legacy SUTRA formulas!).
    // `expression.ts` strictly ignores this whenever AT01–AT08 or persisted snapshot slices return findings.
    const emergencyVedicFallback = !isWesternCouncilTurn
      ? (effectiveProfile.chart_json
          ? formatChartForLLM(effectiveProfile.chart_json, 'vedic')
          : null) ||
        effectiveProfile.chart_text_context?.trim() ||
        null
      : null;

    const councilMethodProfile = resolveCouncilMethodologyProfile(normalizedExpertSlug);
    const councilExecutionMode: OrchestrationExecutionMode = params.deepAudit
      ? 'comprehensive'
      : 'adaptive_multipass';
    const sanitizedGuideRules = sanitizeLegacyAnalyticalRules(guideCfg.combined_rules_text || '');
    const sanitizedExpertBody = sanitizeLegacyAnalyticalRules(promptBodies[normalizedExpertSlug] || '');
    const sanitizedRecipeBlocks = modeRecipeBlocks
      .map((b) => sanitizeLegacyAnalyticalRules(b))
      .filter((b) => b.length > 0);
    const councilTier1Laws = sanitizeLegacyAnalyticalRules(
      isWesternCouncilTurn
        ? engineOverrides.western_tier1_reasoning_laws?.trim() || WESTERN_TIER1_REASONING_LAWS
        : engineOverrides.vedic_tier1_reasoning_laws?.trim() || VEDIC_TIER1_REASONING_LAWS
    );
    const councilAntiCliche = sanitizeLegacyAnalyticalRules(
      isWesternCouncilTurn
        ? engineOverrides.western_anti_cliche_rules?.trim() || WESTERN_ANTI_CLICHE_RULES
        : engineOverrides.vedic_anti_cliche_rules?.trim() || VEDIC_ANTI_CLICHE_RULES
    );
    const councilDirectives: string[] = [
      sanitizedExpertBody,
      ...sanitizedRecipeBlocks,
      councilTier1Laws,
      councilAntiCliche,
      isWesternCouncilTurn && stage2Pkg && westernPromptBuilt
        ? buildIntentOutputContract(
            stage2Pkg.intent,
            westernPromptBuilt.convergence,
            responseLength,
            Boolean(stage2Pkg.requiresTimingStack),
            engineOverrides,
            astroTradition
          )
        : `VEDIC CONSULTATION OUTPUT CONTRACT: Answer the user's real question clearly, calmly, and directly from the verified orchestration evidence brief. Pair authentic Jyotish terms with quiet plain-English meaning. Separate structural promise from prerequisite-gated delivery and active timing. Honor all K10 adjudicated verdicts, downgrades, preserved contradictions, and birth-time accuracy bounds transparently without inventing unverified chart details. Zero fear-mongering, zero ritual upsells, zero guaranteed medical/legal/financial claims.`,
      buildVoiceAndFormatInstructions({
        voicePreset: params.voicePreset,
        outputSlug: params.outputSlug,
        languageSlug: params.languageSlug,
        responseLength,
        effectiveFluency,
        engineOverrides,
        tradition: astroTradition,
      }),
      stage2Pkg?.requiresTimingStack && stage2Pkg.timingWidgets?.length
        ? buildTimingWidgetPlacementInstruction(stage2Pkg.timingWidgets, engineOverrides)
        : '',
      responseLength === 'short'
        ? buildShortReplyBreakdownInstruction(
            effectiveFluency,
            params.languageSlug,
            astroTradition,
            engineOverrides
          )
        : '',
      resolveTurnVerificationModifier(astroTradition, engineOverrides),
      resolvedDecision.contextTrapPromptNote?.trim()
        ? `CONTEXT NOTE: ${resolvedDecision.contextTrapPromptNote.trim()}`
        : '',
      params.technicalDirective?.trim()
        ? `SPECIFIC ANALYTICAL FOCUS FOR THIS TURN: ${params.technicalDirective.trim()}`
        : '',
      activeHistory.length > 0
        ? `THREAD CONTINUITY (Message #${activeHistory.length + 1}): Continue the live dialogue naturally from earlier turns without re-introducing yourself or saying hello.`
        : '',
      lazyLocalFallbackApplied
        ? 'LOCAL DETERMINISTIC EPHEMERIS FALLBACK ACTIVE: Profile lacked a saved provider chart_json snapshot, so coordinates were synthesized locally using deterministic ephemeris fallback; note cusp/degree sensitivity humbly if exact birth-minute accuracy is unconfirmed.'
        : '',
    ].filter((s) => typeof s === 'string' && s.trim().length > 0);

    const councilPolicy: OrchestrationPolicyProfile = {
      pillar: 'council',
      actorSlug: normalizedExpertSlug,
      actorDisplayName: guideCfg.meta?.displayName || normalizedExpertSlug,
      tradition: astroTradition,
      constitutionPrompt: sanitizeLegacyAnalyticalRules(effectiveConstitution),
      realismBaselinePrompt: '',
      empathyGuardrailPrompt: DEFAULT_COMPANION_EMPATHY_FIRST_GUARDRAIL,
      conversationalRulesPrompt: sanitizedGuideRules,
      verificationMode: astroTradition === 'western' ? 'council_western' : 'council_vedic',
      methodologicalDirectives: councilDirectives,
      specialistExpertise: guideCfg.meta?.displayName || normalizedExpertSlug,
      signatureMethodology: councilMethodProfile.signatureMethodology,
      investigationStrategy: params.deepAudit
        ? councilMethodProfile.investigationStrategyDeep
        : councilMethodProfile.investigationStrategyDefault,
      refinementPhilosophy: councilMethodProfile.refinementPhilosophy,
      astrologyEntryRule: 'contextual_invite',
      astrologicalMemoryMode: 'shared',
      advisoryMode: 'esoteric_guide',
      executionMode: councilExecutionMode,
      defaultDepthOverride: params.deepAudit ? 'D4' : undefined,
      verifyContradictions: true,
      temperature: 0.45,
      coreIdentityCapsule: sanitizedExpertBody,
      characterVoiceBlock: buildChatStyleInstruction(guideCfg.chat_style, { isCouncil: true }),
      chatStyle: guideCfg.chat_style,
      chartAccess: {
        vedic: astroTradition === 'vedic',
        western: astroTradition === 'western',
        tarot: false,
        numerology: false,
        past_life: false,
        council_notes: true,
      },
      preferredCallName: params.preferredCallName ?? null,
      responseLength,
      toneMode,
      outputSlug: params.outputSlug,
      languageSlug: params.languageSlug,
      turnCount: activeHistory.length,
    };

    const councilStageModels = {
      ...runtime.stageModels,
      ...(astroModelOverride
        ? {
            investigation: astroModelOverride,
            counter_analysis: astroModelOverride,
            refine: astroModelOverride,
            response_synthesis: astroModelOverride,
          }
        : {}),
    };

    let councilVedicMicroMd: string | null = null;
    let councilVedicTemporalMd: string | null = null;
    let councilVedicMdMode: 'micro' | 'domain' | 'full' | null = null;
    let councilVedicMdSource: 'snapshot_044' | null = null;
    if (!isWesternCouncilTurn && astroTradition === 'vedic' && effectiveProfile?.id) {
      if (params.consultationMarkdownOverride) {
        councilVedicMicroMd = params.consultationMarkdownOverride.microMd ?? null;
        councilVedicTemporalMd = params.consultationMarkdownOverride.temporalMd ?? null;
        councilVedicMdMode = params.consultationMarkdownOverride.mode ?? 'micro';
        councilVedicMdSource =
          councilVedicMicroMd || councilVedicTemporalMd
            ? params.consultationMarkdownOverride.source ?? 'snapshot_044'
            : null;
      } else {
        const mdBundle = await loadConsultationMarkdownBundle({
          profileId: effectiveProfile.id,
          userId: params.userId,
          freshnessExpectation: {
            profileUpdatedAt: effectiveProfile.updated_at ?? null,
            analyticalUpdatedAt: effectiveProfile.analytical_updated_at ?? null,
          },
          mode: 'micro',
          targetDateIso: new Date().toISOString().slice(0, 10),
          houseFrame: 'whole_sign',
          includeTemporal: true,
          profileLabel: effectiveProfile.short_name || effectiveProfile.name,
        }).catch(() => null);
        if (mdBundle) {
          councilVedicMicroMd = mdBundle.natalMarkdown;
          councilVedicTemporalMd = mdBundle.temporalMarkdown;
          councilVedicMdMode = mdBundle.mode;
          councilVedicMdSource = 'snapshot_044';
        }
      }
    }

    const orchResult = await executeO01O12Orchestration({
      actorUserId: params.userId,
      actorIsAdmin: Boolean(params.adminPreview),
      profile: effectiveProfile,
      extraProfiles: params.extraProfiles,
      attachments: params.attachments,
      userPrompt: finalUserText,
      historyMessages: historyOpenRouterMessages,
      technicalDirective: params.technicalDirective,
      policy: councilPolicy,
      stageModels: councilStageModels,
      maxOutputTokens: vedicBaseTokens,
      engineOverrides,
      stage1Decision: resolvedDecision,
      stage2Pkg,
      legacyChartContextText: isWesternCouncilTurn
        ? stage2Pkg?.renderedPromptContext ?? null
        : emergencyVedicFallback,
      vedicConsultationMarkdown: isWesternCouncilTurn ? null : councilVedicMicroMd,
      vedicTemporalMarkdown: isWesternCouncilTurn ? null : councilVedicTemporalMd,
      vedicMarkdownMode: isWesternCouncilTurn ? null : councilVedicMdMode,
      vedicMarkdownSource: isWesternCouncilTurn ? null : councilVedicMdSource,
      extraCompanionContextText: vedicPartnerSupplement,
      gocharFeedText: gocharWithLocation || null,
      profileMemoryText: memoryText,
      toolkitRepository: params.toolkitRepositoryOverride ?? null,
      llmAdapter: params.llmAdapterOverride,
      abortSignal: params.abortSignal,
      onStatus: params.onStatus,
      onChunk: params.onChunk,
    });

    const isPendingAnalyticalVedicTurn =
      !isWesternCouncilTurn &&
      (orchResult.telemetry.bridgeStatus === 'snapshot_pending' ||
        orchResult.telemetry.mavStoppedReason === 'snapshot_pending_async_preparation') &&
      !orchResult.plan?.isDeterministicFactualChartLookup;

    const shouldWaiveCredits =
      orchResult.leakIntercepted || orchResult.aborted || isPendingAnalyticalVedicTurn;

    const councilTurnCalc = calculateWeightedChatTurn({
      tokensIn: orchResult.tokensIn,
      tokensOut: orchResult.tokensOut,
      responseText: orchResult.fullText,
      weights: pricingConfig.chat_billing,
      modelId: vedicModel,
      deepAudit: params.deepAudit,
    });
    const creditsCharged = shouldWaiveCredits ? 0 : councilTurnCalc.units;

    let inspectorTrace: ConsultationInspectorTrace | null = null;
    if (shouldCaptureInspector) {
      try {
        const memSources: string[] = [];
        if (params.conversation.use_full_profile_memory && effectiveProfile.profile_memory_summary) {
          memSources.push('profile_memory_summary');
        }
        if (deepProfileBlock) memSources.push('deep_profile_json');
        if (vedicPartnerSupplement) memSources.push('partner_ephemeris_supplement');
        inspectorTrace = buildOrchestratedInspectorTrace({
          storageSource: 'supabase',
          conversationId: params.conversation.id,
          userId: params.userId,
          userEmail: params.userEmail,
          profile: effectiveProfile,
          originalQuestion: params.userPrompt,
          resolvedContextNote: params.parentQuoteMessage
            ? 'Direct reply to quoted assistant insight'
            : null,
          policy: councilPolicy,
          orchResult,
          modelUsed: vedicModel,
          stageModels: councilStageModels,
          maxOutputTokens: vedicBaseTokens,
          creditsCharged,
          totalLatencyMs: Date.now() - turnStartedAtMs,
          stage1Decision: resolvedDecision,
          stage2Pkg,
          useFullProfileMemory: params.conversation.use_full_profile_memory,
          memorySources: memSources,
          historyMessagesCount: activeHistory.length,
          dailyTransitsInjected: Boolean(dailyTransitData.feedText),
          settingsProvenance: {
            model: astroModelOverride ? 'mode_recipe' : 'db_override',
            constitution: 'db_override',
            modeRecipe: activeModeRecipe ? 'mode_recipe' : 'code_default',
            stageModels: runtime.stageModelOverrides ? 'db_override' : 'code_default',
          },
          promptSections: [
            {
              key: isWesternCouncilTurn ? 'western_constitution' : 'vedic_constitution',
              label: isWesternCouncilTurn ? 'Western Core Constitution' : 'Vedic Core Constitution',
              source: 'db_override',
              charCount: effectiveConstitution.length,
              estimatedTokens: estimateTokensRough(effectiveConstitution),
            },
            ...(promptBodies[normalizedExpertSlug]
              ? [
                  {
                    key: `expert_${normalizedExpertSlug}`,
                    label: `Expert Module (${normalizedExpertSlug})`,
                    source: 'db_override' as InspectorConfigSource,
                    charCount: promptBodies[normalizedExpertSlug].length,
                    estimatedTokens: estimateTokensRough(promptBodies[normalizedExpertSlug]),
                  },
                ]
              : []),
            ...(modeRecipeBlocks.length > 0
              ? [
                  {
                    key: `mode_${params.modeSlug}`,
                    label: `Mode Recipe (${params.modeSlug})`,
                    source: 'mode_recipe' as InspectorConfigSource,
                    charCount: modeRecipeBlocks.join('\n\n').length,
                    estimatedTokens: estimateTokensRough(modeRecipeBlocks.join('\n\n')),
                  },
                ]
              : []),
            ...(orchResult.isrEvidenceBrief
              ? [
                  {
                    key: 'isr_evidence_brief',
                    label: 'Curated ISR Evidence Brief (O05–O10)',
                    source: 'dynamic_context' as InspectorConfigSource,
                    charCount: orchResult.isrEvidenceBrief.length,
                    estimatedTokens: estimateTokensRough(orchResult.isrEvidenceBrief),
                  },
                ]
              : []),
          ],
          extraNotes: lazyLocalFallbackApplied
            ? ['Profile lacked persisted chart_json; deterministic local ephemeris fallback compiled chart coordinates.']
            : [],
        });
      } catch (traceErr) {
        logger.warn('[inspector] Failed to build Council orchestrated inspector trace', {
          error: traceErr instanceof Error ? traceErr.message : String(traceErr),
          expertSlug: params.expertSlug,
          conversationId: params.conversation.id,
        });
        inspectorTrace = null;
      }
    }

    const emitVedicTimingWidgets =
      !isWesternCouncilTurn &&
      !isPendingAnalyticalVedicTurn &&
      !orchResult.aborted &&
      !orchResult.leakIntercepted &&
      Boolean(stage2Pkg?.timingWidgets && stage2Pkg.timingWidgets.length > 0);
    if (emitVedicTimingWidgets && stage2Pkg?.timingWidgets) {
      params.onTimingWidgets?.(stage2Pkg.timingWidgets);
    }
    const effectiveTimingWidgets =
      isPendingAnalyticalVedicTurn || orchResult.aborted || orchResult.leakIntercepted
        ? []
        : stage2Pkg?.timingWidgets ?? [];

    return {
      fullText: orchResult.fullText,
      techBreakdown: orchResult.techBreakdown || null,
      timingWidgets: effectiveTimingWidgets,
      tokensIn: orchResult.tokensIn,
      tokensOut: orchResult.tokensOut,
      actualCostUsd: null,
      estimatedCostUsd: estimateChatApiCostUsd(
        orchResult.tokensIn,
        orchResult.tokensOut,
        vedicModel
      ),
      cachedTokens:
        (orchResult.telemetry as { cachedTokens?: number | null }).cachedTokens ?? null,
      modelUsed: vedicModel,
      pricingSnapshot: councilTurnCalc.snapshot,
      creditsCharged,
      aborted: orchResult.aborted,
      leakIntercepted: orchResult.leakIntercepted,
      pendingProfile: null,
      suggestions: null,
      vedicMeta: westernPromptBuilt
        ? {
            ...westernPromptBuilt.meta,
            isDeepAudit: Boolean(params.deepAudit),
          }
        : null,
      stage2Pkg,
      renderStyle: guideCfg.chat_style,
      orchestrationTelemetry: orchResult.telemetry,
      entityCitations: orchResult.citations,
      bridgeStatus: orchResult.telemetry.bridgeStatus,
      isSnapshotPendingAnalyticalWait: isPendingAnalyticalVedicTurn,
      legacyFallbackUsed: orchResult.telemetry.legacyFallbackUsed,
      inspectorTrace,
    };
  }

  // Converge ALL Companion turns (including attachment turns) onto shared O01–O12 Orchestration Runtime
  if (activePillar === 'companion') {
    const builtComp = await buildCompanionSystemPromptAsync({
      preset: params.companionPreset || null,
      persona: activeCompanionPersona,
      languageSlug: params.languageSlug,
      preferredCallName: params.preferredCallName,
      turnCount: activeHistory.length,
      memorySnippets: params.conversation.use_full_profile_memory
        ? params.scopeMemoryContext
        : null,
      bond: params.companionBond || null,
      crossThreadSnippets: params.companionCrossThreadSummary || null,
      councilReadingNotesText: params.councilReadingNotesText || null,
      userDefaultProfile: effectiveProfile,
      userPrompt: params.userPrompt,
      historyMessages: activeHistory,
      companionChatMode: null,
      referrableCompanions: params.referrableCompanions,
      clientLocalHour: params.clientLocalHour,
      adminPreview: params.adminPreview,
    });

    if (builtComp.tarotSpread && builtComp.tarotSpread.cards.length > 0) {
      params.onTarotSpread?.(builtComp.tarotSpread);
    }

    const rawCompanionTokenCap =
      params.companionPreset?.max_output_tokens ?? activeCompanionPersona?.max_output_tokens;
    const companionPresetTokens =
      typeof rawCompanionTokenCap === 'number' && rawCompanionTokenCap >= 300
        ? Math.round(rawCompanionTokenCap)
        : null;
    const companionGroupTokens =
      builtComp.capabilities &&
      typeof engineOverrides.companion_group_configs?.[builtComp.capabilities.companion_group]
        ?.default_max_output_tokens === 'number' &&
      engineOverrides.companion_group_configs[builtComp.capabilities.companion_group]!
        .default_max_output_tokens! >= 300
        ? Math.round(
            engineOverrides.companion_group_configs[builtComp.capabilities.companion_group]!
              .default_max_output_tokens!
          )
        : null;
    const isLongFormCompanionStyle =
      builtComp.chatStyle === 'editorial' ||
      builtComp.chatStyle === 'structured' ||
      builtComp.chatStyle === 'dialogue';
    const companionMaxOutputTokens =
      companionPresetTokens ??
      (isLongFormCompanionStyle
        ? Math.max(
            runtime.tokenLimits.chat_detailed || 4800,
            runtime.tokenLimits.companion_detailed || 4800,
            companionGroupTokens || 4800,
            builtComp.capabilities?.max_output_tokens || 4800,
            4800
          )
        : companionGroupTokens ??
          Math.max(
            runtime.tokenLimits.companion_detailed || builtComp.capabilities?.max_output_tokens || 3200,
            2800
          ));

    const hasChartData = Boolean(
      effectiveProfile?.chart_json || effectiveProfile?.chart_text_context?.trim()
    );
    const verifiedTurn = applyCompanionTurnVerification({
      userText: finalUserText,
      verificationMode: builtComp.verificationMode,
      capabilities: builtComp.capabilities,
      invitedEsoteric: builtComp.invitedEsoteric,
      hasChartData,
      engineOverrides,
    });
    const verificationModifierText =
      verifiedTurn.userText.length > finalUserText.length
        ? verifiedTurn.userText.slice(finalUserText.length).trim()
        : null;

    const {
      policy,
      livingContextText,
      legacyChartContextText,
      extraCompanionContextText,
    } = buildOrchestrationPolicyFromCompanion({
      preset: params.companionPreset || null,
      persona: activeCompanionPersona,
      built: builtComp,
      preferredCallName: params.preferredCallName,
      responseLength,
      toneMode,
      outputSlug: params.outputSlug,
      languageSlug: params.languageSlug,
      turnCount: activeHistory.length,
      companionChatMode: null,
      hasChart: hasChartData,
      verificationModifierText,
    });

    const companionModel =
      builtComp.modelOverride || runtime.consultationModel || getConsultationModel();

    // Phase 1 & Phase 2: Opt-in Companion-native Single-Pass Vedic CI (direct_ci or adaptive_ci).
    // Uses published companionPreset.personality_v2_json.vedic_ci_config; leaves Council,
    // legacy O01–O12, Western, Hellenistic, Tarot, Numerology, Clarity, and non-Vedic untouched.
    const publishedVedicCiConfig =
      params.companionPreset?.personality_v2_json?.vedic_ci_config || null;
    const isAdaptiveCiTurn = publishedVedicCiConfig?.execution_mode === 'adaptive_ci';
    if (
      shouldRunCompanionVedicCi({
        activePillar,
        hasVedicChartAccess: Boolean(builtComp.capabilities.chart_access.vedic),
        vedicCiConfig: publishedVedicCiConfig,
        hasProfileChart: hasChartData,
      })
    ) {
      const compMemSources: string[] = [];
      if (params.conversation.use_full_profile_memory && params.scopeMemoryContext) {
        compMemSources.push('companion_scope_memory');
      }
      if (params.companionBond?.memory_summary) compMemSources.push('companion_bond');
      if (params.companionCrossThreadSummary) compMemSources.push('cross_thread_summary');
      if (params.councilReadingNotesText) compMemSources.push('council_reading_notes');
      if (livingContextText) compMemSources.push('living_context_json');

      let companionGocharWithLocation: string | null = null;
      if (publishedVedicCiConfig?.include_temporal_ci !== false) {
        const currentLoc = [
          effectiveProfile?.current_city,
          effectiveProfile?.current_state,
          effectiveProfile?.current_country,
        ]
          .filter((s) => typeof s === 'string' && s.trim().length > 0)
          .join(', ');
        const daily = await getOrFetchDailyTransits().catch(() => null);
        companionGocharWithLocation =
          [
            daily?.transitsText || '',
            currentLoc
              ? `CURRENT RESIDENCE / LOCATION: ${currentLoc} (Note for relocation and local timing context).`
              : '',
          ]
            .filter(Boolean)
            .join('\n\n') || null;
      }

      const directCiRes = await runCompanionDirectCiConsultation({
        actorUserId: params.userId,
        actorEmail: params.userEmail,
        actorIsAdmin: Boolean(params.adminPreview),
        conversationId: params.conversation.id,
        companionSlug:
          params.companionPreset?.slug || activeCompanionPersona?.slug || 'companion',
        companionName:
          params.companionPreset?.name || activeCompanionPersona?.name || 'Consultant',
        vedicCiConfig: publishedVedicCiConfig,
        personalityV2: params.companionPreset?.personality_v2_json || null,
        profile: effectiveProfile,
        assemblyManifest: builtComp.assemblyManifest,
        userPrompt: finalUserText,
        historyMessages: historyOpenRouterMessages,
        modelUsed: companionModel,
        temperature: builtComp.temperature,
        maxOutputTokens: companionMaxOutputTokens,
        languageSlug: params.languageSlug,
        chatStyle: builtComp.chatStyle,
        sharedCouncilNotesText: (() => {
          const priorBlock = formatPriorInstantClarityContextBlock(params.priorReportContext);
          const parts = [params.councilReadingNotesText || '', priorBlock].filter(Boolean);
          return parts.length > 0 ? parts.join('\n\n') : null;
        })(),
        gocharContextText: companionGocharWithLocation,
        verificationModifierText,
        consultationMarkdownOverride: params.consultationMarkdownOverride
          ? {
              microMd: params.consultationMarkdownOverride.microMd ?? null,
              temporalMd: params.consultationMarkdownOverride.temporalMd ?? null,
              mode: params.consultationMarkdownOverride.mode ?? null,
              source: params.consultationMarkdownOverride.source ?? 'snapshot_044',
            }
          : null,
        memorySources: compMemSources,
        useFullProfileMemory: params.conversation.use_full_profile_memory,
        abortSignal: params.abortSignal,
        onStatus: params.onStatus,
        onChunk: params.onChunk,
      });

      const directCiCalc = calculateWeightedChatTurn({
        tokensIn: directCiRes.tokensIn,
        tokensOut: directCiRes.tokensOut,
        responseText: directCiRes.fullText,
        weights: pricingConfig.chat_billing,
        modelId: companionModel,
        deepAudit: params.deepAudit,
      });
      const directCiCredits =
        directCiRes.leakIntercepted ||
        directCiRes.aborted ||
        directCiRes.isSnapshotPendingAnalyticalWait ||
        directCiRes.diagnostics.blocked
          ? 0
          : directCiCalc.units;

      directCiRes.diagnostics.creditsCharged = directCiCredits;
      if (directCiRes.inspectorTrace?.overview) {
        directCiRes.inspectorTrace.overview.creditsCharged = directCiCredits;
      }

      const directExtracted = extractHiddenDirectives(
        directCiRes.rawText || directCiRes.fullText,
        undefined,
        params.referrableCompanions
      );

      let directTelemetryPayload: CompanionPipelineTelemetryPayload | null = null;
      if (await isPipelineLoggingEnabled()) {
        directTelemetryPayload = {
          ...builtComp.telemetry,
          appliedVerificationMode: verifiedTurn.appliedMode,
          executionMode: 'single_pass',
          modelId: companionModel,
          maxOutputTokens: companionMaxOutputTokens,
          systemPromptPreview: capTelemetryPreview(directCiRes.assembledSystemPrompt),
          analyticalStages: [
            {
              stage: 1,
              key: isAdaptiveCiTurn ? 'companion_adaptive_ci' : 'companion_direct_ci',
              label: isAdaptiveCiTurn
                ? 'Companion Adaptive CI (JEV + Single Pass)'
                : 'Companion Direct CI (Single Pass)',
              status: directCiRes.diagnostics.blocked ? 'failed' : 'executed',
              latencyMs: directCiRes.diagnostics.latencyMs,
              tokensIn: directCiRes.tokensIn,
              tokensOut: directCiRes.tokensOut,
              modelUsed: companionModel,
              notes:
                directCiRes.diagnostics.blockedReason ||
                (isAdaptiveCiTurn && directCiRes.diagnostics.jevRouting?.fallbackUsed
                  ? `JEV fallback: ${directCiRes.diagnostics.jevRouting.fallbackReason || directCiRes.diagnostics.jevRouting.source}`
                  : undefined),
            },
          ],
        };
      }

      return {
        fullText: directCiRes.fullText,
        techBreakdown: null,
        tarotSpread:
          directCiRes.aborted || directCiRes.diagnostics.blocked
            ? null
            : builtComp.tarotSpread || null,
        tokensIn: directCiRes.tokensIn,
        tokensOut: directCiRes.tokensOut,
        actualCostUsd: directCiRes.actualCostUsd ?? null,
        estimatedCostUsd: directCiRes.estimatedCostUsd ?? null,
        reasoningTokens: directCiRes.reasoningTokens ?? null,
        cachedTokens: directCiRes.cachedTokens ?? null,
        modelUsed: directCiRes.modelUsed || companionModel,
        pricingSnapshot: directCiCalc.snapshot,
        creditsCharged: directCiCredits,
        aborted: directCiRes.aborted,
        leakIntercepted: directCiRes.leakIntercepted,
        pendingProfile: null,
        suggestions: null,
        referral:
          directCiRes.aborted ||
          directCiRes.leakIntercepted ||
          directCiRes.diagnostics.blocked
            ? null
            : directExtracted.referral,
        renderStyle: builtComp.chatStyle,
        companionTelemetry: directTelemetryPayload,
        bridgeStatus: directCiRes.diagnostics.blocked
          ? 'unavailable'
          : directCiRes.legacyFallbackUsed
          ? 'fallback'
          : isAdaptiveCiTurn
          ? 'adaptive_ci'
          : 'direct_ci',
        isSnapshotPendingAnalyticalWait: directCiRes.isSnapshotPendingAnalyticalWait,
        legacyFallbackUsed: directCiRes.legacyFallbackUsed,
        inspectorTrace: shouldCaptureInspector ? directCiRes.inspectorTrace : null,
      };
    }

    const companionStageModels = {
      ...runtime.stageModels,
      ...(builtComp.modelOverride
        ? {
            investigation: builtComp.modelOverride,
            counter_analysis: builtComp.modelOverride,
            refine: builtComp.modelOverride,
            response_synthesis: builtComp.modelOverride,
          }
        : {}),
    };

    let compVedicMicroMd: string | null = null;
    let compVedicTemporalMd: string | null = null;
    let compVedicMdMode: 'micro' | 'domain' | 'full' | null = null;
    let compVedicMdSource: 'snapshot_044' | null = null;
    if (policy.tradition === 'vedic' && effectiveProfile?.id && hasChartData) {
      if (params.consultationMarkdownOverride) {
        compVedicMicroMd = params.consultationMarkdownOverride.microMd ?? null;
        compVedicTemporalMd = params.consultationMarkdownOverride.temporalMd ?? null;
        compVedicMdMode = params.consultationMarkdownOverride.mode ?? 'micro';
        compVedicMdSource =
          compVedicMicroMd || compVedicTemporalMd
            ? params.consultationMarkdownOverride.source ?? 'snapshot_044'
            : null;
      } else {
        const mdBundle = await loadConsultationMarkdownBundle({
          profileId: effectiveProfile.id,
          userId: params.userId,
          freshnessExpectation: {
            profileUpdatedAt: effectiveProfile.updated_at ?? null,
            analyticalUpdatedAt: effectiveProfile.analytical_updated_at ?? null,
          },
          mode: 'micro',
          targetDateIso: new Date().toISOString().slice(0, 10),
          houseFrame: 'whole_sign',
          includeTemporal: true,
          profileLabel: effectiveProfile.short_name || effectiveProfile.name,
        }).catch(() => null);
        if (mdBundle) {
          compVedicMicroMd = mdBundle.natalMarkdown;
          compVedicTemporalMd = mdBundle.temporalMarkdown;
          compVedicMdMode = mdBundle.mode;
          compVedicMdSource = 'snapshot_044';
        }
      }
    }

    const orchResult = await executeO01O12Orchestration({
      actorUserId: params.userId,
      actorIsAdmin: Boolean(params.adminPreview),
      profile: effectiveProfile,
      extraProfiles: params.extraProfiles,
      attachments: params.attachments,
      userPrompt: finalUserText,
      historyMessages: historyOpenRouterMessages,
      policy,
      stageModels: companionStageModels,
      maxOutputTokens: companionMaxOutputTokens,
      engineOverrides,
      livingContextText,
      legacyChartContextText,
      vedicConsultationMarkdown: policy.tradition === 'vedic' ? compVedicMicroMd : null,
      vedicTemporalMarkdown: policy.tradition === 'vedic' ? compVedicTemporalMd : null,
      vedicMarkdownMode: policy.tradition === 'vedic' ? compVedicMdMode : null,
      vedicMarkdownSource: policy.tradition === 'vedic' ? compVedicMdSource : null,
      extraCompanionContextText: [
        extraCompanionContextText || '',
        formatPriorInstantClarityContextBlock(params.priorReportContext),
        lazyLocalFallbackApplied
          ? 'LOCAL DETERMINISTIC EPHEMERIS FALLBACK ACTIVE: Profile lacked a saved provider chart_json snapshot, so coordinates were synthesized locally using deterministic ephemeris fallback.'
          : '',
      ]
        .filter(Boolean)
        .join('\n\n') || null,
      companionChatMode: null,
      toolkitRepository: params.toolkitRepositoryOverride ?? null,
      llmAdapter: params.llmAdapterOverride,
      abortSignal: params.abortSignal,
      onStatus: params.onStatus,
      onChunk: params.onChunk,
    });

    const extractedHidden = extractHiddenDirectives(
      orchResult.rawText || orchResult.fullText,
      undefined,
      params.referrableCompanions
    );

    let companionTelemetryPayload: CompanionPipelineTelemetryPayload | null = null;
    if (await isPipelineLoggingEnabled()) {
      companionTelemetryPayload = {
        ...builtComp.telemetry,
        appliedVerificationMode: verifiedTurn.appliedMode,
        executionMode: orchResult.telemetry.executionMode,
        defaultDepth: orchResult.telemetry.depth,
        modelId: companionModel,
        maxOutputTokens: companionMaxOutputTokens,
        systemPromptPreview: capTelemetryPreview(builtComp.systemInstruction),
        analyticalStages: orchResult.telemetry.stageTelemetry.map((st, idx) => ({
          stage: idx + 1,
          key: st.stageKey,
          label: st.label,
          status: st.status,
          latencyMs: st.latencyMs,
          tokensIn: st.tokensIn,
          tokensOut: st.tokensOut,
          modelUsed: st.modelUsed ?? null,
          notes: st.notes,
        })),
        o12Telemetry: orchResult.telemetry,
        authorizedEntityRefs: orchResult.citations,
      };
    }

    const isPendingAnalyticalCompanionTurn =
      orchResult.telemetry.mavStoppedReason === 'snapshot_pending_async_preparation' &&
      !orchResult.plan?.isDeterministicFactualChartLookup;

    const compOrchCalc = calculateWeightedChatTurn({
      tokensIn: orchResult.tokensIn,
      tokensOut: orchResult.tokensOut,
      responseText: orchResult.fullText,
      weights: pricingConfig.chat_billing,
      modelId: companionModel,
      deepAudit: params.deepAudit,
    });
    const creditsCharged =
      orchResult.leakIntercepted || orchResult.aborted || isPendingAnalyticalCompanionTurn
        ? 0
        : compOrchCalc.units;

    let inspectorTrace: ConsultationInspectorTrace | null = null;
    if (shouldCaptureInspector) {
      try {
        const compMemSources: string[] = [];
        if (params.conversation.use_full_profile_memory && params.scopeMemoryContext) {
          compMemSources.push('companion_scope_memory');
        }
        if (params.companionBond?.memory_summary) compMemSources.push('companion_bond');
        if (params.companionCrossThreadSummary) compMemSources.push('cross_thread_summary');
        if (params.councilReadingNotesText) compMemSources.push('council_reading_notes');
        if (livingContextText) compMemSources.push('living_context_json');

        inspectorTrace = buildOrchestratedInspectorTrace({
          storageSource: 'supabase',
          conversationId: params.conversation.id,
          userId: params.userId,
          userEmail: params.userEmail,
          profile: effectiveProfile,
          originalQuestion: params.userPrompt,
          resolvedContextNote: null,
          policy,
          orchResult,
          modelUsed: companionModel,
          stageModels: companionStageModels,
          maxOutputTokens: companionMaxOutputTokens,
          creditsCharged,
          totalLatencyMs: Date.now() - turnStartedAtMs,
          tarotSpread: builtComp.tarotSpread || null,
          assemblyManifest: builtComp.assemblyManifest,
          companionTelemetry: companionTelemetryPayload,
          useFullProfileMemory: params.conversation.use_full_profile_memory,
          memorySources: compMemSources,
          historyMessagesCount: activeHistory.length,
          dailyTransitsInjected: builtComp.assemblyManifest.transitsInjected,
          settingsProvenance: {
            model: builtComp.modelOverride ? 'companion_v2' : 'db_override',
            companionConfig: 'companion_v2',
            stageModels: runtime.stageModelOverrides ? 'db_override' : 'code_default',
          },
          extraNotes: [
            ...(lazyLocalFallbackApplied
              ? ['Local deterministic ephemeris fallback synthesized chart coordinates.']
              : []),
            ...(verificationModifierText
              ? [`Turn verification modifier appended (${verifiedTurn.appliedMode}).`]
              : []),
          ],
        });
      } catch (traceErr) {
        logger.warn('[inspector] Failed to build Companion orchestrated inspector trace', {
          error: traceErr instanceof Error ? traceErr.message : String(traceErr),
          companionSlug: activeCompanionPersona?.slug || params.companionPreset?.slug || null,
          conversationId: params.conversation.id,
        });
        inspectorTrace = null;
      }
    }

    return {
      fullText: orchResult.fullText,
      techBreakdown: orchResult.techBreakdown || null,
      tarotSpread: orchResult.aborted ? null : builtComp.tarotSpread || null,
      tokensIn: orchResult.tokensIn,
      tokensOut: orchResult.tokensOut,
      actualCostUsd: null,
      estimatedCostUsd: estimateChatApiCostUsd(
        orchResult.tokensIn,
        orchResult.tokensOut,
        companionModel
      ),
      cachedTokens:
        (orchResult.telemetry as { cachedTokens?: number | null }).cachedTokens ?? null,
      modelUsed: companionModel,
      pricingSnapshot: compOrchCalc.snapshot,
      creditsCharged,
      aborted: orchResult.aborted,
      leakIntercepted: orchResult.leakIntercepted,
      pendingProfile: null,
      suggestions: null,
      referral:
        orchResult.aborted || orchResult.leakIntercepted
          ? null
          : extractedHidden.referral,
      renderStyle: builtComp.chatStyle,
      companionTelemetry: companionTelemetryPayload,
      orchestrationTelemetry: orchResult.telemetry,
      entityCitations: orchResult.citations,
      bridgeStatus: orchResult.telemetry.bridgeStatus,
      isSnapshotPendingAnalyticalWait: isPendingAnalyticalCompanionTurn,
      legacyFallbackUsed: orchResult.telemetry.legacyFallbackUsed,
      isolatedCompanionAnalyticalNotes:
        orchResult.memoryExtraction.isolatedCompanionAnalyticalNotes,
      inspectorTrace,
    };
  }

  let systemInstructionWithDynamic = '';
  let modelOverride: string | null = null;
  let wantsSuggestions = false;
  let activeSuggestionsSpec: SuggestionsConfig | undefined;
  let resolvedRenderStyle: ChatStyle | undefined;
  let activeTarotSpread: DrawnTarotSpread | null = null;
  let activeNumerologySummary: string | null = null;
  let activeChartSystemsInjected: string[] = [];
  let activeDailyTransitsInjected = false;
  const activeMemorySources: string[] = [];
  let activePromptSections: Array<{
    key: string;
    label: string;
    source: InspectorConfigSource;
    charCount: number;
    estimatedTokens?: number;
    preview?: string;
  }> = [];

  if (activePillar === 'clarity') {
    const builtClarity = await buildClaritySystemPromptAsync({
      languageSlug: params.languageSlug,
      preferredCallName: params.preferredCallName,
      turnCount: activeHistory.length,
      memorySnippets: params.conversation.use_full_profile_memory
        ? params.scopeMemoryContext
        : null,
    });
    systemInstructionWithDynamic = builtClarity.systemInstruction;
    modelOverride = builtClarity.modelOverride;
    wantsSuggestions = false;
    activeChartSystemsInjected = ['clarity_companion_helper'];
    if (params.conversation.use_full_profile_memory && params.scopeMemoryContext) {
      activeMemorySources.push('clarity_scope_memory');
    }
    activePromptSections = [
      {
        key: 'clarity_system_prompt',
        label: 'Clarity System Instruction',
        source: 'db_override',
        charCount: builtClarity.systemInstruction.length,
        estimatedTokens: estimateTokensRough(builtClarity.systemInstruction),
      },
    ];
  } else {
    const built = await buildStaticSystemInstruction({
      expertSlug: params.expertSlug,
      modeSlug: params.modeSlug,
      outputSlug: params.outputSlug,
      languageSlug: params.languageSlug,
      modeType: params.conversation.mode_type,
      toneMode,
      responseLength,
      preferredCallName: params.preferredCallName,
      turnCount: activeHistory.length,
      profile: effectiveProfile,
      extraProfiles: params.extraProfiles,
      userPrompt: params.userPrompt,
      historyMessages: activeHistory,
      technicalDirective: params.technicalDirective,
    });
    modelOverride = built.modelOverride;
    wantsSuggestions = built.wantsSuggestions;
    activeSuggestionsSpec = built.resolvedSuggestions;
    resolvedRenderStyle = built.chatStyle;
    activeTarotSpread = built.tarotSpread || null;
    activeNumerologySummary = built.numerologySummary || null;
    activeChartSystemsInjected = [...built.chartSystemsInjected];
    activePromptSections = [...built.promptSections];

    // Fetch today's cached Gochar transits (max 1 API call/day across platform, with deterministic fallback)
    let gocharContext = '';
    const needsTransits =
      params.expertSlug !== 'tarot_reader' && params.expertSlug !== 'numerologist';
    if (needsTransits) {
      try {
        const daily = await getOrFetchDailyTransits();
        gocharContext =
          params.expertSlug === 'western_astrologer' ||
          params.expertSlug === 'modern_astrologer' ||
          params.expertSlug === 'hellenistic_astrologer'
            ? daily.westernTransitsText
            : daily.transitsText;
      } catch {
        gocharContext = '';
      }
    }

    const dynamicContextBlocks: string[] = [];
    const priorReportContextBlock = formatPriorInstantClarityContextBlock(params.priorReportContext);
    if (priorReportContextBlock) {
      activeMemorySources.push('linked_report_summary_capsule');
      dynamicContextBlocks.push(priorReportContextBlock);
    }
    if (gocharContext) {
      activeDailyTransitsInjected = true;
      dynamicContextBlocks.push(gocharContext);
    }
    if (params.conversation.use_full_profile_memory) {
      if (effectiveProfile?.profile_memory_summary) {
        activeMemorySources.push('profile_memory_summary');
        dynamicContextBlocks.push(
          `LONGITUDINAL PROFILE MEMORY (Themes from earlier active sessions):\n${effectiveProfile.profile_memory_summary}`
        );
      } else if (params.scopeMemoryContext?.trim()) {
        const scopeTitle =
          params.conversation.mode_type === 'learn_astrology' ? 'LEARNING' : 'GENERAL';
        activeMemorySources.push(`scope_memory_${scopeTitle.toLowerCase()}`);
        dynamicContextBlocks.push(
          `LONGITUDINAL ${scopeTitle} MEMORY (Themes and progress from earlier active sessions):\n${params.scopeMemoryContext.trim()}`
        );
      }
      const deepProfileCouncilBlock = effectiveProfile?.deep_profile_json
        ? formatDeepProfileForLLM(effectiveProfile.deep_profile_json, {
            maxItemsPerBucket: 3,
            maxEntries: 8,
          })
        : '';
      if (deepProfileCouncilBlock) {
        activeMemorySources.push('deep_profile_json');
        dynamicContextBlocks.push(
          `CITED DEEP PROFILE CONTEXT (Practical reality, emotional patterns & goals — weave quietly):\n${deepProfileCouncilBlock}`
        );
      }
    }

    systemInstructionWithDynamic = [
      built.systemInstruction,
      ...dynamicContextBlocks,
    ]
      .filter(Boolean)
      .join('\n\n---\n\n');
  }

  if (activeTarotSpread && activeTarotSpread.cards.length > 0) {
    params.onTarotSpread?.(activeTarotSpread);
  }

  const model = modelOverride || runtime.consultationModel || getConsultationModel();
  const baseOutputTokens =
    activePillar === 'clarity'
      ? Math.max(Math.min(runtime.tokenLimits.chat_detailed, 1800), 1400)
      : responseLength === 'short'
      ? Math.max(runtime.tokenLimits.chat_short + 400, 1200)
      : Math.max(runtime.tokenLimits.chat_detailed, 4800);
  // Reserve headroom for compact single-turn suggestions JSON so prose is never clipped
  const maxOutputTokens = wantsSuggestions ? baseOutputTokens + 420 : baseOutputTokens;

  const requestUserText = finalUserText;
  const companionTelemetryPayload: CompanionPipelineTelemetryPayload | null = null;

  // Filter out messages excluded from context (already filtered above)
  const messages: OpenRouterMessage[] = [...historyOpenRouterMessages];

  if (params.attachments && params.attachments.length > 0) {
    const contentParts: OpenRouterContentPart[] = [
      { type: 'text', text: requestUserText },
    ];
    for (const att of params.attachments) {
      if (att.kind === 'image' && att.dataUrl.startsWith('data:image/')) {
        contentParts.push({
          type: 'image_url',
          image_url: { url: att.dataUrl },
        });
      } else if (att.kind === 'pdf' && att.dataUrl.startsWith('data:application/pdf')) {
        contentParts.push({
          type: 'file',
          file: {
            filename: att.name || 'document.pdf',
            file_data: att.dataUrl,
          },
        });
      }
    }
    messages.push({
      role: 'user',
      content: contentParts,
    });
  } else {
    messages.push({
      role: 'user',
      content: requestUserText,
    });
  }

  const internalAbortController = new AbortController();
  const forwardAbort = () => internalAbortController.abort();
  if (params.abortSignal.aborted) {
    internalAbortController.abort();
  } else {
    params.abortSignal.addEventListener('abort', forwardAbort, { once: true });
  }

  let rawAccumulated = '';
  let flushedLength = 0;
  let leakIntercepted = false;
  let hiddenBlockHoldStarted = false;
  const HOLD_BACK_CHARS = 72;

  const findEarliestHiddenTagIndex = (text: string): number => {
    const indices = [
      text.search(/<CC_PROFILE_CONFIRM/i),
      text.search(/<<<SUGGESTIONS/i),
      text.search(/<<<TECH_BREAKDOWN/i),
      text.search(/<<<REFERRAL/i),
      findSimpleReadingTagIndex(text),
    ].filter((idx) => idx !== -1);
    return indices.length > 0 ? Math.min(...indices) : -1;
  };

  try {
    const handlePathBChunk = (chunkText: string) => {
      if (leakIntercepted) return;
      rawAccumulated += chunkText;
      if (containsInternalPromptLeak(rawAccumulated)) {
        leakIntercepted = true;
        internalAbortController.abort();
        return;
      }
      if (hiddenBlockHoldStarted) return;

      const tagIndex = findEarliestHiddenTagIndex(rawAccumulated);
      if (tagIndex !== -1) {
        if (tagIndex > flushedLength) {
          const beforeTag = sanitizeVedicProse(
            rawAccumulated.slice(flushedLength, tagIndex).replace(/\s+$/, '')
          );
          if (beforeTag) {
            params.onChunk(beforeTag);
          }
          flushedLength = tagIndex;
        }
        hiddenBlockHoldStarted = true;
        return;
      }

      let safeEnd = rawAccumulated.length - HOLD_BACK_CHARS;
      if (safeEnd > flushedLength) {
        const tentative = rawAccumulated.slice(flushedLength, safeEnd);
        const trailingNative = /\b(?:the|a)(?:\s+native['’]?s?)?$/i.exec(tentative);
        if (trailingNative) {
          safeEnd -= trailingNative[0].length;
        } else {
          const trailingMarker =
            /(?:^|\r?\n)[ \t]*(?::{1,3}[a-zA-Z0-9_-]*|(?:prediction|ediction|analysis)\b[ \t]*[:\-]?|\[(?:CONFIDENCE|FOLLOWUP)[^\]]*)$/i.exec(
              tentative
            );
          if (trailingMarker) {
            safeEnd -= trailingMarker[0].length;
          }
        }
        if (safeEnd > flushedLength) {
          const toEmit = sanitizeVedicProse(
            rawAccumulated.slice(flushedLength, safeEnd),
            undefined,
            true
          );
          flushedLength = safeEnd;
          if (toEmit) params.onChunk(toEmit);
        }
      }
    };

    const streamResult = await streamOpenRouterCompletion({
      model,
      system: systemInstructionWithDynamic,
      messages,
      maxTokens: maxOutputTokens,
      abortSignal: internalAbortController.signal,
      onChunk: handlePathBChunk,
    });

    let contTokensIn = 0;
    let contTokensOut = 0;
    let contAborted = false;
    let pathBReportedCostUsd: number | null =
      typeof streamResult.actualCostUsd === 'number' && Number.isFinite(streamResult.actualCostUsd)
        ? streamResult.actualCostUsd
        : null;
    let pathBReasoningTokens: number | null =
      typeof streamResult.reasoningTokens === 'number' &&
      Number.isFinite(streamResult.reasoningTokens)
        ? streamResult.reasoningTokens
        : null;
    let pathBCachedTokens: number | null =
      typeof streamResult.cachedTokens === 'number' && Number.isFinite(streamResult.cachedTokens)
        ? streamResult.cachedTokens
        : null;
    if (
      streamResult.finishReason === 'length' &&
      !streamResult.aborted &&
      !leakIntercepted &&
      !hiddenBlockHoldStarted &&
      rawAccumulated.trim().length > 0 &&
      !/[.!?)"'\]\*\`]\s*$/.test(rawAccumulated)
    ) {
      const contResult = await streamOpenRouterCompletion({
        model,
        system: systemInstructionWithDynamic,
        messages: [
          ...messages,
          { role: 'assistant', content: rawAccumulated },
          {
            role: 'user',
            content:
              'Continue seamlessly from your exact last word to finish this sentence and complete your response cleanly without repeating anything already written.',
          },
        ],
        maxTokens: 1600,
        abortSignal: internalAbortController.signal,
        onChunk: handlePathBChunk,
      });
      contTokensIn = contResult.tokensIn;
      contTokensOut = contResult.tokensOut;
      contAborted = contResult.aborted;
      if (
        typeof contResult.actualCostUsd === 'number' &&
        Number.isFinite(contResult.actualCostUsd)
      ) {
        pathBReportedCostUsd = (pathBReportedCostUsd ?? 0) + contResult.actualCostUsd;
      }
      if (
        typeof contResult.reasoningTokens === 'number' &&
        Number.isFinite(contResult.reasoningTokens)
      ) {
        pathBReasoningTokens = (pathBReasoningTokens ?? 0) + contResult.reasoningTokens;
      }
      if (
        typeof contResult.cachedTokens === 'number' &&
        Number.isFinite(contResult.cachedTokens)
      ) {
        pathBCachedTokens = (pathBCachedTokens ?? 0) + contResult.cachedTokens;
      }
    }

    const totalTokensIn = streamResult.tokensIn + contTokensIn;
    const totalTokensOut = streamResult.tokensOut + contTokensOut;
    const pathBActualCostUsd =
      pathBReportedCostUsd !== null ? Number(pathBReportedCostUsd.toFixed(6)) : null;
    const pathBEstimatedCostUsd =
      pathBActualCostUsd === null
        ? estimateChatApiCostUsd(totalTokensIn, totalTokensOut, model)
        : null;

    const buildPathBTrace = (opts: {
      finalResponse: string | null;
      actionTaken: string;
      tokensIn: number;
      tokensOut: number;
      creditsCharged: number;
      aborted: boolean;
      leakIntercepted: boolean;
    }): ConsultationInspectorTrace | null => {
      if (!shouldCaptureInspector) return null;
      try {
        const pathBTradition =
          activePillar === 'clarity'
            ? 'clarity'
            : params.expertSlug === 'tarot_reader'
            ? 'tarot'
            : params.expertSlug === 'numerologist'
            ? 'numerology'
            : params.expertSlug === 'learn_astrology' ||
              params.conversation.mode_type === 'learn_astrology'
            ? 'pedagogical'
            : isWesternStyleExpert
            ? 'western'
            : 'vedic';

        const pathBExecutionMode =
          activePillar === 'clarity'
            ? 'clarity_direct'
            : params.expertSlug === 'tarot_reader'
            ? 'tarot_deterministic_spread'
            : params.expertSlug === 'numerologist'
            ? 'numerology_pythagorean'
            : params.expertSlug === 'learn_astrology' ||
              params.conversation.mode_type === 'learn_astrology'
            ? 'learn_astrology_pedagogical'
            : params.conversation.mode_type === 'report_followup'
            ? 'report_followup_direct'
            : 'council_intake_or_fallback';

        const deterministicNote =
          pathBTradition === 'tarot'
            ? 'Deterministic Fisher-Yates Tarot spread drawn and injected directly into prompt.'
            : pathBTradition === 'numerology'
            ? activeNumerologySummary
              ? 'Deterministic Pythagorean Numerology chart (Life Path, Expression, Soul Urge, Personality, Personal Year) calculated and injected.'
              : 'Numerology scope without attached birth name/date (general explanation).'
            : pathBTradition === 'pedagogical'
            ? 'Learn Astrology educational consultation mode (direct single-pass pedagogical guide).'
            : pathBTradition === 'clarity'
            ? 'Clarity helper non-predictive life clarity conversation (O01–O12 bypassed).'
            : 'Conversational birth-chart intake / unattached chart path (O01–O12 bypassed until chart is confirmed).';

        return buildLightPathInspectorTrace({
          storageSource: 'supabase',
          conversationId: params.conversation.id,
          userId: params.userId,
          userEmail: params.userEmail,
          profile: effectiveProfile,
          pillar: activePillar,
          actorSlug: activePillar === 'clarity' ? 'clarity' : params.expertSlug,
          actorDisplayName: activePillar === 'clarity' ? 'Clarity' : params.expertSlug,
          tradition: pathBTradition,
          executionMode: pathBExecutionMode,
          originalQuestion: params.userPrompt,
          actionTaken: opts.actionTaken,
          modelUsed: model,
          systemPrompt: systemInstructionWithDynamic,
          finalResponse: opts.finalResponse,
          tokensIn: opts.tokensIn,
          tokensOut: opts.tokensOut,
          creditsCharged: opts.creditsCharged,
          totalLatencyMs: Date.now() - turnStartedAtMs,
          aborted: opts.aborted,
          leakIntercepted: opts.leakIntercepted,
          tarotSpread: opts.aborted ? null : activeTarotSpread,
          numerologySummary: activeNumerologySummary,
          chartSystemsInjected: activeChartSystemsInjected,
          dailyTransitsInjected: activeDailyTransitsInjected,
          deterministicNote,
          languageSlug: params.languageSlug,
          outputSlug: params.outputSlug,
          responseLength,
          toneMode,
          chatStyle: resolvedRenderStyle || null,
          useFullProfileMemory: params.conversation.use_full_profile_memory,
          memorySources: activeMemorySources,
          historyMessagesCount: activeHistory.length,
          maxOutputTokens,
          promptSections: activePromptSections,
        });
      } catch (traceErr) {
        logger.warn('[inspector] Failed to build light-path inspector trace', {
          error: traceErr instanceof Error ? traceErr.message : String(traceErr),
          pillar: activePillar,
          expertSlug: params.expertSlug,
          conversationId: params.conversation.id,
        });
        return null;
      }
    };

    if (leakIntercepted || containsInternalPromptLeak(rawAccumulated)) {
      return {
        fullText: PROMPT_EXTRACTION_REFUSAL,
        tokensIn: totalTokensIn,
        tokensOut: totalTokensOut,
        actualCostUsd: pathBActualCostUsd,
        estimatedCostUsd: pathBEstimatedCostUsd,
        reasoningTokens: pathBReasoningTokens,
        cachedTokens: pathBCachedTokens,
        modelUsed: model,
        pricingSnapshot: null,
        creditsCharged: 0,
        aborted: false,
        leakIntercepted: true,
        pendingProfile: null,
        suggestions: null,
        companionTelemetry: companionTelemetryPayload,
        inspectorTrace: buildPathBTrace({
          finalResponse: PROMPT_EXTRACTION_REFUSAL,
          actionTaken: 'leak_intercepted',
          tokensIn: totalTokensIn,
          tokensOut: totalTokensOut,
          creditsCharged: 0,
          aborted: false,
          leakIntercepted: true,
        }),
      };
    }

    const extractedFromAccumulated = extractHiddenDirectives(
      rawAccumulated,
      activeSuggestionsSpec,
      params.referrableCompanions
    );
    if (!hiddenBlockHoldStarted && extractedFromAccumulated.cleanText.length > flushedLength) {
      params.onChunk(sanitizeVedicProse(extractedFromAccumulated.cleanText.slice(flushedLength)));
      flushedLength = extractedFromAccumulated.cleanText.length;
    }

    const extractedFinal = extractHiddenDirectives(
      rawAccumulated,
      activeSuggestionsSpec,
      params.referrableCompanions
    );
    const sanitized = sanitizeAssistantOutput(extractedFinal.cleanText);
    if (sanitized.leaked) {
      return {
        fullText: sanitized.text,
        tokensIn: totalTokensIn,
        tokensOut: totalTokensOut,
        actualCostUsd: pathBActualCostUsd,
        estimatedCostUsd: pathBEstimatedCostUsd,
        reasoningTokens: pathBReasoningTokens,
        cachedTokens: pathBCachedTokens,
        modelUsed: model,
        pricingSnapshot: null,
        creditsCharged: 0,
        aborted: false,
        leakIntercepted: true,
        pendingProfile: null,
        suggestions: null,
        referral: null,
        renderStyle: resolvedRenderStyle,
        companionTelemetry: companionTelemetryPayload,
        inspectorTrace: buildPathBTrace({
          finalResponse: sanitized.text,
          actionTaken: 'leak_intercepted',
          tokensIn: totalTokensIn,
          tokensOut: totalTokensOut,
          creditsCharged: 0,
          aborted: false,
          leakIntercepted: true,
        }),
      };
    }

    const wasAborted = (streamResult.aborted || contAborted) && !leakIntercepted;

    const pathBCalc = calculateWeightedChatTurn({
      tokensIn: totalTokensIn,
      tokensOut: totalTokensOut,
      responseText: sanitized.text,
      weights: pricingConfig.chat_billing,
      modelId: model,
      deepAudit: params.deepAudit,
    });
    const creditsCharged = wasAborted ? 0 : pathBCalc.units;

    let safeLegacyBreakdown: string | null = null;
    if (!streamResult.aborted && !contAborted && extractedFinal.techBreakdown) {
      const bdSanitized = sanitizeAssistantOutput(extractedFinal.techBreakdown);
      if (!bdSanitized.leaked && bdSanitized.text.trim()) {
        safeLegacyBreakdown = bdSanitized.text.trim();
      }
    }

    return {
      fullText: sanitized.text,
      techBreakdown: safeLegacyBreakdown,
      tarotSpread: streamResult.aborted || contAborted ? null : activeTarotSpread,
      tokensIn: totalTokensIn,
      tokensOut: totalTokensOut,
      actualCostUsd: pathBActualCostUsd,
      estimatedCostUsd: pathBEstimatedCostUsd,
      reasoningTokens: pathBReasoningTokens,
      cachedTokens: pathBCachedTokens,
      modelUsed: model,
      pricingSnapshot: pathBCalc.snapshot,
      creditsCharged,
      aborted: wasAborted,
      leakIntercepted: false,
      pendingProfile: streamResult.aborted || contAborted ? null : extractedFinal.pendingProfile,
      suggestions: streamResult.aborted || contAborted ? null : extractedFinal.suggestions,
      referral: streamResult.aborted || contAborted ? null : extractedFinal.referral,
      renderStyle: resolvedRenderStyle,
      companionTelemetry: companionTelemetryPayload,
      inspectorTrace: buildPathBTrace({
        finalResponse: sanitized.text,
        actionTaken: wasAborted ? 'aborted' : 'proceed',
        tokensIn: totalTokensIn,
        tokensOut: totalTokensOut,
        creditsCharged,
        aborted: wasAborted,
        leakIntercepted: false,
      }),
    };
  } finally {
    params.abortSignal.removeEventListener('abort', forwardAbort);
  }
}

export async function generateStructuredSuggestions(params: {
  userQuestion: string;
  assistantAnswer: string;
  expertSlug: string;
  modeSlug: string;
  languageSlug: string;
  hasProfile: boolean;
}): Promise<MessageSuggestions> {
  try {
    const isCompanionSug =
      params.expertSlug === 'companion' || params.expertSlug.startsWith('companion:');
    const guideLookupSlug = isCompanionSug
      ? 'companion'
      : normalizeCouncilSlug(params.expertSlug);
    const [guideCfg, runtime] = await Promise.all([
      getResolvedGuideConfig(guideLookupSlug),
      getResolvedOpenRouterRuntime(),
    ]);
    const suggestionsConfig = guideCfg.suggestions;

    if (
      (!isCompanionSug && !suggestionsConfig.enabled) ||
      guideCfg.features.followups === false ||
      (!isCompanionSug &&
        !suggestionsConfig.followups_enabled &&
        !suggestionsConfig.deeper_analysis_enabled)
    ) {
      return { followups: [], deeper_analysis: [] };
    }

    const maxF = isCompanionSug
      ? Math.max(2, Math.min(4, suggestionsConfig.max_followups || 3))
      : suggestionsConfig.followups_enabled
      ? Math.max(1, Math.min(10, suggestionsConfig.max_followups || 8))
      : 0;
    const maxD = isCompanionSug
      ? 0
      : suggestionsConfig.deeper_analysis_enabled
      ? Math.max(1, Math.min(6, suggestionsConfig.max_deeper_analysis || 4))
      : 0;

    const cleanAnswerPreview = String(params.assistantAnswer || '')
      .replace(/\[\[BUBBLE\]\]/g, ' ')
      .slice(0, 1800);

    const promptBody = isCompanionSug
      ? `Generate 3 natural, human, first-person quick-reply options the USER might text next in this friend/companion conversation.
Language: ${params.languageSlug}

WHAT THE USER JUST SAID:
${params.userQuestion.slice(0, 500)}

WHAT THE COMPANION JUST REPLIED:
${cleanAnswerPreview}

RULES:
- Sound like real everyday texts a person would actually tap to send (short, candid, human—6 to 14 words max).
- Vary naturally: e.g. one emotional continuation or confession, one question back to the companion, one lighter/pivot option.
- NEVER write stiff clinical astrology checklists or "analyze my Dasha/chart deeper" unless the companion explicitly brought it up.
- Return STRICTLY JSON with shape: { "followups": [{ "text": "..." }], "deeper_analysis": [] }`
      : `Generate structured two-tier suggestions STRICTLY anchored to the user's LAST question and the answer just given.
Active Council Guide: ${params.expertSlug}
Topic Mode: ${params.modeSlug}
Language: ${params.languageSlug}
Chart Attached: ${params.hasProfile ? 'Yes' : 'No'}

USER QUESTION (PRIMARY ANCHOR — NEVER DRIFT TO UNRELATED LIFE AREAS):
${params.userQuestion.slice(0, 600)}

COUNCIL ANSWER EXCERPT:
${cleanAnswerPreview}

${maxF > 0 ? `TIER 1 — "followups" (${Math.min(3, maxF)}–${maxF} items):\n${suggestionsConfig.followups_rules}\n` : ''}
${maxD > 0 ? `TIER 2 — "deeper_analysis" (${Math.min(3, maxD)}–${maxD} items):\n${suggestionsConfig.deeper_analysis_rules}\n` : ''}

Return STRICTLY JSON with shape:
{
  "followups": ${maxF > 0 ? '[{ "text": "..." }]' : '[]'},
  "deeper_analysis": ${maxD > 0 ? '[{ "text": "...", "technical_directive": "..." }]' : '[]'}
}`;

    const completion = await createOpenRouterCompletion({
      model: runtime.utilityModel || getUtilityModel(),
      maxTokens: Math.max(850, runtime.tokenLimits.utility),
      jsonMode: true,
      disableReasoning: true,
      temperature: isCompanionSug ? 0.65 : 0.45,
      messages: [{ role: 'user', content: promptBody }],
    });

    const parsed = safeExtractJson<{
      followups?: unknown;
      deeper_analysis?: unknown;
    }>(completion.text, {});

    return {
      followups:
        maxF > 0 ? normalizeSuggestionList(parsed.followups, 'fu', maxF, false) : [],
      deeper_analysis:
        maxD > 0 ? normalizeSuggestionList(parsed.deeper_analysis, 'da', maxD, true) : [],
    };
  } catch {
    return { followups: [], deeper_analysis: [] };
  }
}

export async function generateMoreStructuredSuggestions(params: {
  userQuestion: string;
  assistantAnswer: string;
  expertSlug: string;
  modeSlug: string;
  languageSlug: string;
  hasProfile: boolean;
  existingTexts: string[];
  count?: number;
}): Promise<MessageSuggestions> {
  try {
    const isCompanionSug =
      params.expertSlug === 'companion' || params.expertSlug.startsWith('companion:');
    const guideLookupSlug = isCompanionSug
      ? 'companion'
      : normalizeCouncilSlug(params.expertSlug);
    const [guideCfg, runtime] = await Promise.all([
      getResolvedGuideConfig(guideLookupSlug),
      getResolvedOpenRouterRuntime(),
    ]);
    const suggestionsConfig = guideCfg.suggestions;

    if (
      (!isCompanionSug && !suggestionsConfig.enabled) ||
      guideCfg.features.followups === false ||
      (!isCompanionSug &&
        !suggestionsConfig.followups_enabled &&
        !suggestionsConfig.deeper_analysis_enabled)
    ) {
      return { followups: [], deeper_analysis: [] };
    }

    const totalTarget = Math.max(2, Math.min(12, params.count || (isCompanionSug ? 4 : 12)));
    const bothEnabled =
      !isCompanionSug &&
      suggestionsConfig.followups_enabled &&
      suggestionsConfig.deeper_analysis_enabled;
    const configuredMaxF = Math.max(1, Math.min(10, suggestionsConfig.max_followups || 8));
    const configuredMaxD = Math.max(1, Math.min(6, suggestionsConfig.max_deeper_analysis || 4));
    const countF = isCompanionSug
      ? totalTarget
      : bothEnabled
      ? Math.min(totalTarget, configuredMaxF)
      : suggestionsConfig.followups_enabled
      ? totalTarget
      : 0;
    const countD = isCompanionSug
      ? 0
      : bothEnabled
      ? Math.min(configuredMaxD, Math.max(0, totalTarget - countF))
      : suggestionsConfig.deeper_analysis_enabled
      ? totalTarget
      : 0;

    const existingListBlock = params.existingTexts
      .slice(0, 24)
      .map((t, i) => `${i + 1}. ${t}`)
      .join('\n');

    const cleanAnswerPreview = String(params.assistantAnswer || '')
      .replace(/\[\[BUBBLE\]\]/g, ' ')
      .slice(0, 1800);

    const promptBody = isCompanionSug
      ? `Generate ${countF} BRAND-NEW short, natural first-person user texting replies to continue this conversation.
Language: ${params.languageSlug}

WHAT THE USER SAID:
${params.userQuestion.slice(0, 500)}

COMPANION REPLY:
${cleanAnswerPreview}

DO NOT REPEAT ANY OF THESE:
${existingListBlock || '(none yet)'}

Return STRICTLY JSON: { "followups": [{ "text": "..." }], "deeper_analysis": [] }`
      : `Generate ${totalTarget} BRAND-NEW structured suggestions tightly anchored to the USER QUESTION and COUNCIL ANSWER EXCERPT below. Do NOT drift into unrelated topics (e.g. marriage, promotion, contracts) unless the user asked about them.
Active Council Guide: ${params.expertSlug}
Topic Mode: ${params.modeSlug}
Language: ${params.languageSlug}
Chart Attached: ${params.hasProfile ? 'Yes' : 'No'}

USER QUESTION (PRIMARY ANCHOR):
${params.userQuestion.slice(0, 600)}

COUNCIL ANSWER EXCERPT:
${cleanAnswerPreview}

${countF > 0 ? `TIER 1 — "followups" (EXACTLY ${countF} new items):\n${suggestionsConfig.followups_rules}\n` : ''}
${countD > 0 ? `TIER 2 — "deeper_analysis" (EXACTLY ${countD} new items):\n${suggestionsConfig.deeper_analysis_rules}\n` : ''}

CRITICAL DEDUPLICATION RULE:
Do NOT repeat, reword, or closely overlap with any of these ALREADY SHOWN questions:
${existingListBlock || '(none yet)'}

Return STRICTLY JSON with shape:
{
  "followups": ${countF > 0 ? '[{ "text": "..." }]' : '[]'},
  "deeper_analysis": ${countD > 0 ? '[{ "text": "...", "technical_directive": "..." }]' : '[]'}
}`;

    const completion = await createOpenRouterCompletion({
      model: runtime.utilityModel || getUtilityModel(),
      maxTokens: 640,
      jsonMode: true,
      disableReasoning: true,
      temperature: 0.65,
      messages: [{ role: 'user', content: promptBody }],
    });

    const parsed = safeExtractJson<{
      followups?: unknown;
      deeper_analysis?: unknown;
    }>(completion.text, {});

    const existingKeys = new Set(
      params.existingTexts.map((t) => t.trim().toLowerCase()).filter(Boolean)
    );

    const filterFresh = (list: SuggestionItem[]) =>
      list.filter((item) => {
        const key = item.text.trim().toLowerCase();
        if (!key || existingKeys.has(key)) return false;
        existingKeys.add(key);
        return true;
      });

    return {
      followups:
        countF > 0
          ? filterFresh(normalizeSuggestionList(parsed.followups, 'fu', countF + 2, false)).slice(0, countF)
          : [],
      deeper_analysis:
        countD > 0
          ? filterFresh(normalizeSuggestionList(parsed.deeper_analysis, 'da', countD + 2, true)).slice(0, countD)
          : [],
    };
  } catch {
    return { followups: [], deeper_analysis: [] };
  }
}

export async function generateFollowUpQuestions(params: {
  userQuestion: string;
  assistantAnswer: string;
  modeSlug: string;
  languageSlug: string;
  hasProfile: boolean;
}): Promise<string[]> {
  const structured = await generateStructuredSuggestions({
    ...params,
    expertSlug: DEFAULT_COUNCIL_EXPERT_SLUG,
  });
  return structured.followups.map((item) => item.text);
}

export async function generateConversationTitle(
  _firstQuestion: string,
  profileName?: string | null,
  pillar: ChatPillar = 'council',
  companionName?: string | null,
  councilDisplayName?: string | null
): Promise<string> {
  if (pillar === 'clarity') return 'Clarity';
  if (pillar === 'companion') {
    return companionName?.trim() ? companionName.trim().slice(0, 80) : 'Companion Chat';
  }
  const person = profileName?.trim() || 'General';
  const council = councilDisplayName?.trim() || 'Vedic Astrologer';
  return `${person} (${council})`.slice(0, 80);
}

export async function runQuickTool(params: {
  toolSlug: 'question_generator' | 'prompt_expander' | 'prompt_optimizer';
  inputText: string;
  modeSlug?: string;
  languageSlug?: string;
  profileId?: string | null;
  expertSlug?: string | null;
  tradition?: 'vedic' | 'western';
  userId: string;
}): Promise<{ items?: string[]; resultText: string }> {
  const supabaseAdmin = getSupabaseAdmin();
  const isWestern =
    params.tradition === 'western' ||
    params.expertSlug === 'western_astrologer' ||
    params.expertSlug === 'modern_astrologer' ||
    params.expertSlug === 'hellenistic_astrologer';
  const [{ bodies: promptBodies, models: promptModels }, runtime, resolvedGuideCfg] =
    await Promise.all([
      resolvePromptModules([params.toolSlug]),
      getResolvedOpenRouterRuntime(),
      params.toolSlug === 'question_generator' && params.expertSlug
        ? getResolvedGuideConfig(params.expertSlug).catch(() => null)
        : Promise.resolve(null),
    ]);
  const perGuideDiscoverOverride =
    params.toolSlug === 'question_generator' &&
    resolvedGuideCfg?.discover_prompt_override?.trim()
      ? resolvedGuideCfg.discover_prompt_override.trim()
      : '';
  const baseToolInstruction = perGuideDiscoverOverride || promptBodies[params.toolSlug] || '';
  const toolInstruction =
    isWestern && !perGuideDiscoverOverride
      ? `${baseToolInstruction}\n\nTRADITION OVERRIDE — WESTERN TROPICAL ASTROLOGY: Frame every question or refined prompt strictly using Western Tropical astrology concepts (Tropical zodiac, Placidus houses, tight aspects, Day/Night Sect, Annual Profections, Secondary Progressions, Solar Return, Outer Transits). NEVER include Vedic or Sanskrit terminology (no Lagna, D9/D10, Nakshatra, Dasha, Gochar, KP Sub-Lord, or Ashtakavarga).`
      : baseToolInstruction;
  const toolModel = promptModels[params.toolSlug] || runtime.utilityModel || getUtilityModel();

  let profileContext = '';
  if (params.profileId && supabaseAdmin) {
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select(
        isWestern
          ? 'name, is_activated, birth_date, chart_text_context, chart_json'
          : 'name, is_activated, chart_text_context'
      )
      .eq('id', params.profileId)
      .eq('user_id', params.userId)
      .maybeSingle();

    if (profile) {
      const profRec = profile as unknown as {
        name: string;
        birth_date?: string;
        chart_text_context?: string | null;
        chart_json?: CompiledChartData | null;
      };
      if (isWestern && profRec.chart_json) {
        const tropicalText = formatTropicalWesternContext({
          chartJson: profRec.chart_json,
          birthDate: profRec.birth_date || '1990-01-01',
          profileName: profRec.name,
        });
        profileContext = tropicalText
          ? `TROPICAL WESTERN PROFILE CONTEXT (${profRec.name}):\n${tropicalText.slice(0, 2800)}`
          : `PROFILE NAME: ${profRec.name}`;
      } else {
        profileContext = profRec.chart_text_context
          ? `PROFILE CONTEXT (${profRec.name}):\n${profRec.chart_text_context.slice(0, 2800)}`
          : `PROFILE NAME: ${profRec.name}`;
      }
    }
  }

  if (params.toolSlug === 'question_generator') {
    const completion = await createOpenRouterCompletion({
      model: toolModel,
      system: toolInstruction,
      jsonMode: true,
      temperature: 0.5,
      messages: [
        {
          role: 'user',
          content: `${profileContext ? profileContext + '\n\n' : ''}Topic / Goal: ${params.inputText || 'General life & career strategy'}
Mode: ${params.modeSlug || 'general'}
Language: ${params.languageSlug || 'English'}
Return STRICTLY a JSON object with shape: { "items": ["question 1", "question 2", ...] }`,
        },
      ],
    });

    const parsed = safeExtractJson<{ items?: unknown; questions?: unknown } | unknown[]>(
      completion.text,
      {}
    );
    const rawItems = Array.isArray(parsed)
      ? parsed
      : Array.isArray((parsed as { items?: unknown }).items)
      ? (parsed as { items: unknown[] }).items
      : Array.isArray((parsed as { questions?: unknown }).questions)
      ? (parsed as { questions: unknown[] }).questions
      : [];

    const items = rawItems.map((q) => String(q).trim()).filter(Boolean).slice(0, 6);
    return {
      items,
      resultText: items.join('\n'),
    };
  }

  const completion = await createOpenRouterCompletion({
    model: toolModel,
    system: toolInstruction,
    temperature: 0.4,
    messages: [
      {
        role: 'user',
        content: `${profileContext ? profileContext + '\n\n' : ''}Draft Input: ${params.inputText}
Mode: ${params.modeSlug || 'general'}
Language: ${params.languageSlug || 'English'}
Return ONLY the refined prompt text ready to send—no preamble or meta-commentary.`,
      },
    ],
  });

  return {
    resultText: completion.text.trim(),
  };
}

export const COUNCIL_STUDIO_TARGET_PREFIX = 'council:';

export const COUNCIL_STUDIO_GUIDE_SLUGS = [
  'vedic_astrologer',
  'parashari',
  'kp_precision',
  'jaimini',
  'western_astrologer',
  'hellenistic_astrologer',
  'learn_astrology',
] as const;

export type CouncilStudioGuideSlug = (typeof COUNCIL_STUDIO_GUIDE_SLUGS)[number];

export function parseCouncilStudioSlug(rawSlug: string): CouncilStudioGuideSlug | null {
  const trimmed = String(rawSlug || '').trim();
  if (!trimmed.toLowerCase().startsWith(COUNCIL_STUDIO_TARGET_PREFIX)) return null;
  const candidate = normalizeCouncilSlug(trimmed.slice(COUNCIL_STUDIO_TARGET_PREFIX.length));
  return (COUNCIL_STUDIO_GUIDE_SLUGS as readonly string[]).includes(candidate)
    ? (candidate as CouncilStudioGuideSlug)
    : null;
}

/**
 * Admin Testing Studio execution path for Flagship Vedic Council, focused Jyotish lenses
 * (Parashari / KP / Jaimini), Western / Hellenistic Council, and Learn Astrology.
 * Zero DB mutations, zero credit deductions; runs full O01–O12 orchestration ($0 dry-run or live).
 */
export async function runCouncilStudioSandboxTurn(params: {
  guideSlug: CouncilStudioGuideSlug;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  simulation?: CompanionStudioSimulationConfig;
  runLiveModel?: boolean;
  executionRuntime?: 'orchestrated' | 'prompt_only';
  gracefulMissingKey?: boolean;
}): Promise<CompanionSandboxResult> {
  const normalizedSlug = params.guideSlug;
  const sim = params.simulation;
  const executionRuntime: 'orchestrated' | 'prompt_only' =
    params.executionRuntime === 'prompt_only' ? 'prompt_only' : 'orchestrated';

  const resolvedHistory = params.messages.slice(0, -1).map((m) => ({
    role: m.role,
    content: m.content,
  }));
  const resolvedPrompt = params.messages[params.messages.length - 1]?.content?.trim() || '';

  const isWesternStyle =
    normalizedSlug === 'western_astrologer' || normalizedSlug === 'hellenistic_astrologer';
  const isLearnMode = normalizedSlug === 'learn_astrology';
  const effectiveSampleKey: 'aarav_vedic' | 'maya_western' =
    sim?.sampleChartKey || (isWesternStyle ? 'maya_western' : 'aarav_vedic');

  const { userDefaultProfile } = buildSimulatedProfileAndBond(
    {
      ...sim,
      sampleChartKey: effectiveSampleKey,
    },
    'sample_chart',
    sim?.preferredCallName ?? null,
    normalizedSlug
  );

  const hasChartData = userDefaultProfile.has_birth_chart !== false;
  const isMayaSample = effectiveSampleKey === 'maya_western';
  const sandboxLat = isMayaSample ? 51.5072 : 12.9716;
  const sandboxLon = isMayaSample ? -0.1276 : 77.5946;
  const sandboxTz = isMayaSample ? 0 : 5.5;

  let sandboxCompiledChart: CompiledChartData | null = userDefaultProfile.chart_json ?? null;
  if (
    hasChartData &&
    !sandboxCompiledChart &&
    /^\d{4}-\d{2}-\d{2}$/.test(String(userDefaultProfile.birth_date || '').trim())
  ) {
    try {
      const localCompiled = compileBirthChartLocalDeterministicFallback({
        name: userDefaultProfile.name || (isMayaSample ? 'Maya' : 'Aditya'),
        birthDate: userDefaultProfile.birth_date!,
        birthTime: userDefaultProfile.birth_time || '09:30',
        birthCity: userDefaultProfile.birth_city || (isMayaSample ? 'London' : 'Bengaluru'),
        birthCountry: userDefaultProfile.birth_country || (isMayaSample ? 'United Kingdom' : 'India'),
        latitude: sandboxLat,
        longitude: sandboxLon,
        timezoneOffset: sandboxTz,
        mode: isWesternStyle ? 'western' : 'vedic',
      });
      sandboxCompiledChart = localCompiled.chartJson;
    } catch {
      sandboxCompiledChart = null;
    }
  }

  const runtime = await getResolvedOpenRouterRuntime().catch(() => null);
  const engineOverrides = await getEnginePromptOverrides().catch(() => ({} as Record<string, string>));
  const [guideCfg, coreConstitution, westernConstitution, activeModeRecipe, openrouterConfigured] =
    await Promise.all([
      getResolvedGuideConfig(normalizedSlug),
      getCoreCouncilConstitutionAsync(),
      getWesternCoreCouncilConstitutionAsync(),
      getActiveRecipeForTarget('mode', 'general').catch(() => null),
      isOpenRouterConfiguredAsync().catch(() => false),
    ]);

  const recipeSteps = activeModeRecipe
    ? (activeModeRecipe.steps_json || []).filter((s) => s && s.enabled !== false && s.prompt_slug)
    : [];
  const slugsToResolve = Array.from(
    new Set([normalizedSlug, 'general', ...recipeSteps.map((s) => s.prompt_slug)])
  );

  const [{ bodies: promptBodies, models: promptModels }, dailyTransitData] = await Promise.all([
    resolvePromptModules(slugsToResolve),
    (async (): Promise<{ slice: DailyTransitSliceInput | null; feedText: string | null }> => {
      try {
        const daily = await getOrFetchDailyTransits();
        return {
          slice: {
            transitDate: daily.transitDate,
            planets: daily.planets,
            slowTransitPairs: daily.slowTransitPairs,
            westernPlanets: daily.westernPlanets,
            source: daily.source,
            providerId: daily.providerId,
            referenceUtcIso: daily.referenceUtcIso,
          },
          feedText: isWesternStyle ? daily.westernTransitsText : daily.transitsText,
        };
      } catch {
        return { slice: null, feedText: null };
      }
    })(),
  ]);

  const guideModelOverride =
    activeModeRecipe?.model_id || promptModels[normalizedSlug] || guideCfg.model_id || null;
  const modelUsed =
    guideModelOverride || runtime?.consultationModel || getConsultationModel();

  const studioProfileId = `sandbox_council_${effectiveSampleKey}`;
  const studioProfile: ConsultationProfileRecord | null = hasChartData
    ? {
        id: studioProfileId,
        name: userDefaultProfile.name || (isMayaSample ? 'Maya' : 'Aditya'),
        short_name: userDefaultProfile.short_name ?? null,
        is_activated: true,
        birth_date: userDefaultProfile.birth_date || '1993-08-19',
        birth_time: userDefaultProfile.birth_time || '06:42',
        birth_city: userDefaultProfile.birth_city || 'Bengaluru',
        birth_state: null,
        birth_country: userDefaultProfile.birth_country || 'India',
        latitude: sandboxLat,
        longitude: sandboxLon,
        timezone_offset: sandboxTz,
        chart_json: sandboxCompiledChart,
        chart_text_context: userDefaultProfile.chart_text_context ?? null,
        profile_memory_summary: null,
        life_context_json: userDefaultProfile.life_context_json ?? null,
        deep_profile_json: userDefaultProfile.deep_profile_json ?? null,
      }
    : null;

  const canRunLive = Boolean(params.runLiveModel && openrouterConfigured);
  const effectiveLanguage = sim?.languageSlug || 'English';
  const effectiveStyle = normalizeChatStyle(
    sim?.chatStyleOverride || guideCfg.chat_style || 'structured',
    guideCfg.chat_style
  );

  // Pedagogical Learn Astrology branch matches production geminiOrchestrator behavior
  if (isLearnMode) {
    const builtLearn = await buildStaticSystemInstruction({
      expertSlug: 'learn_astrology',
      modeSlug: 'general',
      outputSlug: 'detailed',
      languageSlug: effectiveLanguage,
      modeType: 'learn_astrology',
      toneMode: 'friendly',
      responseLength: 'detailed',
      preferredCallName: sim?.preferredCallName ?? null,
      turnCount: resolvedHistory.length,
      profile: studioProfile,
      userPrompt: resolvedPrompt,
      historyMessages: resolvedHistory.map((m, idx) => ({
        id: `studio_hist_${idx}`,
        role: m.role,
        content: m.content,
        excluded_from_context: false,
      })),
    });
    const fullLearnPrompt = [builtLearn.systemInstruction, dailyTransitData.feedText || '']
      .filter(Boolean)
      .join('\n\n---\n\n');
    const learnTokens = estimateTokensRough(fullLearnPrompt);

    const learnResult: CompanionSandboxResult = {
      companionSlug: `${COUNCIL_STUDIO_TARGET_PREFIX}${normalizedSlug}`,
      companionName: guideCfg.meta?.displayName || 'Learn Astrology',
      executionRuntime: 'prompt_only',
      assembledSystemPrompt: fullLearnPrompt,
      chatStyle: effectiveStyle,
      modelUsed,
      invitedEsoteric: true,
      verificationMode: 'none',
      appliedVerificationMode: 'none',
      temperatureUsed: 0.45,
      verifiedUserPrompt: resolvedPrompt,
      openrouterConfigured,
      assemblyManifest: {
        layersLoaded: ['layer1_council_rules', 'layer3_learn_astrology'],
        orderedSections: [
          {
            key: 'layer1_council_rules',
            label: 'Learn Astrology Rules & Pedagogy',
            estimatedTokens: learnTokens,
            charCount: fullLearnPrompt.length,
            content: fullLearnPrompt,
          },
        ],
        nuancesTriggered: [],
        dialoguesTriggered: [],
        capsuleApplied: false,
        capsuleTokens: 0,
        chartInjected: Boolean(studioProfile?.chart_json || studioProfile?.chart_text_context),
        transitsInjected: Boolean(dailyTransitData.feedText),
        analystNotesInjected: false,
        tarotDrawn: false,
        esotericRelevance: 'explicit_invite',
        astrologyEntryRule: 'contextual_invite',
        astrologyGateDecision: {
          loaded: true,
          reason: 'Council Learn Astrology educational mode.',
          hasAnyEsoteric: true,
          hasProfileChart: hasChartData,
          astrologyEntryRule: 'contextual_invite',
          esotericRelevance: 'explicit_invite',
        },
        emotionalWeight: 'reflective',
        conversationIntent: 'esoteric_reading',
        aiIdentityQuestion: false,
        estimatedTokensBySection: { layer1_council_rules: learnTokens },
        totalEstimatedTokens: learnTokens,
        assembledPromptPreview: fullLearnPrompt.slice(0, 600),
        fullAssembledPrompt: fullLearnPrompt,
      },
      tarotSpread: null,
      orchestrationInspection: null,
      tokenBreakdown: {
        totalEstimatedTokens: learnTokens,
        capsuleEstimatedTokens: 0,
        characterChars: fullLearnPrompt.length,
        sectionsCount: 1,
      },
    };

    if (params.runLiveModel && !openrouterConfigured) {
      if (!params.gracefulMissingKey) {
        throw new Error('OpenRouter API key is not configured yet for live test completions.');
      }
      learnResult.liveModelError =
        'OpenRouter API key is not configured in this environment. Inspected Learn Astrology prompt assembly ($0 spend).';
      return learnResult;
    }
    if (canRunLive && resolvedPrompt) {
      const started = Date.now();
      const completion = await createOpenRouterCompletion({
        model: modelUsed,
        system: fullLearnPrompt,
        messages: [...resolvedHistory, { role: 'user', content: resolvedPrompt }],
        maxTokens: 2200,
        temperature: 0.45,
      });
      learnResult.replyText = completion.text;
      learnResult.parsedReply = parseCompanionReplyPreview(completion.text);
      learnResult.latencyMs = Date.now() - started;
      learnResult.usage = {
        promptTokens: completion.tokensIn,
        completionTokens: completion.tokensOut,
      };
    }
    try {
      learnResult.inspectorTrace = buildSandboxInspectorTrace({
        sandboxResult: learnResult,
        originalQuestion: resolvedPrompt,
        historyMessagesCount: resolvedHistory.length,
        profile: studioProfile,
      });
    } catch (traceErr) {
      logger.warn('[inspector] Failed to build sandbox Learn inspector trace', {
        error: traceErr instanceof Error ? traceErr.message : String(traceErr),
      });
      learnResult.inspectorTrace = null;
    }
    return learnResult;
  }

  const astroTradition: 'vedic' | 'western' = isWesternStyle ? 'western' : 'vedic';
  const effectiveConstitution = isWesternStyle
    ? engineOverrides.western_core_council_constitution?.trim() || westernConstitution
    : coreConstitution;
  const councilMethodProfile = resolveCouncilMethodologyProfile(normalizedSlug);

  const modeRecipeBlocks: string[] = [];
  for (const step of recipeSteps) {
    const body =
      typeof step.inline_override === 'string' && step.inline_override.trim()
        ? step.inline_override.trim()
        : promptBodies[step.prompt_slug];
    if (body) modeRecipeBlocks.push(body);
  }

  const resolvedDecision = studioProfile
    ? await evaluateStage1Routing({
        userPrompt: resolvedPrompt || 'Overview of my chart',
        lifeContext: studioProfile.life_context_json || null,
        profileName: studioProfile.name,
        hasPrimaryProfile: true,
        extraProfilesCount: 0,
        modeSlug: 'general',
        isFollowUpTurn: resolvedHistory.some((m) => m.role === 'user'),
        bypassClarification: true,
        technicalDirective: null,
        tradition: astroTradition,
      })
    : null;

  const stage2Pkg: Stage2ContextPackage | null =
    isWesternStyle && studioProfile?.chart_json && resolvedDecision
      ? await compileStage2ContextPackage({
          tradition: 'western',
          routerResult: resolvedDecision.routerResult,
          playbook: resolvedDecision.playbook,
          chart: studioProfile.chart_json,
          dossier: studioProfile.natal_truth_dossier_json || null,
          lifeContext: studioProfile.life_context_json || null,
          dailyTransits: dailyTransitData.slice,
          extraProfiles: [],
          contextTrapPromptNote: resolvedDecision.contextTrapPromptNote || null,
          userPrompt: resolvedPrompt || 'Overview of my chart',
          expertSlug: normalizedSlug,
        })
      : null;

  const westernPromptBuilt =
    isWesternStyle && stage2Pkg && studioProfile?.chart_json
      ? buildVedicPathAPrompt({
          constitutionPrompt: effectiveConstitution,
          conversationalRules: guideCfg.combined_rules_text,
          expertDirective: promptBodies[normalizedSlug] || '',
          modeRecipeBlocks,
          engineOverrides,
          pkg: stage2Pkg,
          chart: studioProfile.chart_json,
          routerFluency: resolvedDecision?.routerResult.detected_user_fluency || 'beginner',
          toneMode: 'friendly',
          responseLength: 'detailed',
          outputSlug: 'detailed',
          languageSlug: effectiveLanguage,
          voicePreset: 'observatory_calm',
          gocharFeedText: dailyTransitData.feedText || null,
          profileMemorySummary: null,
          preferredCallName: sim?.preferredCallName ?? null,
          turnCount: resolvedHistory.length,
          technicalDirective: null,
          priorInferredFluency: 'beginner',
          chatStyle: effectiveStyle,
        })
      : null;

  const effectiveFluency: UserFluencyTier =
    westernPromptBuilt?.effectiveFluency ??
    resolvedDecision?.routerResult.detected_user_fluency ??
    'beginner';

  const emergencyVedicFallback =
    !isWesternStyle && studioProfile
      ? (studioProfile.chart_json ? formatChartForLLM(studioProfile.chart_json, 'vedic') : null) ||
        studioProfile.chart_text_context?.trim() ||
        null
      : null;

  const sanitizedStudioRules = sanitizeLegacyAnalyticalRules(guideCfg.combined_rules_text || '');
  const sanitizedStudioExpert = sanitizeLegacyAnalyticalRules(promptBodies[normalizedSlug] || '');
  const sanitizedStudioRecipes = modeRecipeBlocks
    .map((b) => sanitizeLegacyAnalyticalRules(b))
    .filter((b) => b.length > 0);

  const councilTier1Laws = sanitizeLegacyAnalyticalRules(
    isWesternStyle
      ? engineOverrides.western_tier1_reasoning_laws?.trim() || WESTERN_TIER1_REASONING_LAWS
      : engineOverrides.vedic_tier1_reasoning_laws?.trim() || VEDIC_TIER1_REASONING_LAWS
  );
  const councilAntiCliche = sanitizeLegacyAnalyticalRules(
    isWesternStyle
      ? engineOverrides.western_anti_cliche_rules?.trim() || WESTERN_ANTI_CLICHE_RULES
      : engineOverrides.vedic_anti_cliche_rules?.trim() || VEDIC_ANTI_CLICHE_RULES
  );

  const councilDirectives: string[] = [
    sanitizedStudioExpert,
    ...sanitizedStudioRecipes,
    councilTier1Laws,
    councilAntiCliche,
    isWesternStyle && stage2Pkg && westernPromptBuilt
      ? buildIntentOutputContract(
          stage2Pkg.intent,
          westernPromptBuilt.convergence,
          'detailed',
          Boolean(stage2Pkg.requiresTimingStack),
          engineOverrides,
          'western'
        )
      : `VEDIC CONSULTATION OUTPUT CONTRACT: Answer the user's real question clearly, calmly, and directly from the verified orchestration evidence brief. Pair authentic Jyotish terms with quiet plain-English meaning. Separate structural promise from prerequisite-gated delivery and active timing. Honor all K10 adjudicated verdicts, downgrades, preserved contradictions, and birth-time accuracy bounds transparently without inventing unverified chart details. Zero fear-mongering, zero ritual upsells, zero guaranteed medical/legal/financial claims.`,
    buildVoiceAndFormatInstructions({
      voicePreset: 'observatory_calm',
      outputSlug: 'detailed',
      languageSlug: effectiveLanguage,
      responseLength: 'detailed',
      effectiveFluency,
      engineOverrides,
      tradition: astroTradition,
    }),
    resolveTurnVerificationModifier(astroTradition, engineOverrides),
    resolvedHistory.length > 0
      ? `THREAD CONTINUITY (Message #${resolvedHistory.length + 1}): Continue the live dialogue naturally from earlier turns without re-introducing yourself or saying hello.`
      : '',
  ].filter((s) => typeof s === 'string' && s.trim().length > 0);

  const councilPolicy: OrchestrationPolicyProfile = {
    pillar: 'council',
    actorSlug: normalizedSlug,
    actorDisplayName: guideCfg.meta?.displayName || normalizedSlug,
    tradition: astroTradition,
    constitutionPrompt: sanitizeLegacyAnalyticalRules(effectiveConstitution),
    realismBaselinePrompt: '',
    empathyGuardrailPrompt: DEFAULT_COMPANION_EMPATHY_FIRST_GUARDRAIL,
    conversationalRulesPrompt: sanitizedStudioRules,
    verificationMode: astroTradition === 'western' ? 'council_western' : 'council_vedic',
    methodologicalDirectives: councilDirectives,
    specialistExpertise: guideCfg.meta?.displayName || normalizedSlug,
    signatureMethodology: councilMethodProfile.signatureMethodology,
    investigationStrategy: councilMethodProfile.investigationStrategyDefault,
    refinementPhilosophy: councilMethodProfile.refinementPhilosophy,
    astrologyEntryRule: 'contextual_invite',
    astrologicalMemoryMode: 'shared',
    advisoryMode: 'esoteric_guide',
    executionMode: 'adaptive_multipass',
    verifyContradictions: true,
    temperature: 0.45,
    coreIdentityCapsule: sanitizedStudioExpert,
    characterVoiceBlock: buildChatStyleInstruction(effectiveStyle, { isCouncil: true }),
    chatStyle: effectiveStyle,
    chartAccess: {
      vedic: astroTradition === 'vedic',
      western: astroTradition === 'western',
      tarot: false,
      numerology: false,
      past_life: false,
      council_notes: true,
    },
    preferredCallName: sim?.preferredCallName ?? null,
    responseLength: 'detailed',
    toneMode: 'friendly',
    outputSlug: 'detailed',
    languageSlug: effectiveLanguage,
    turnCount: resolvedHistory.length,
  };

  const baseStageModels = runtime?.stageModels ?? {
    framing: modelUsed,
    investigation: modelUsed,
    counter_analysis: modelUsed,
    refine: modelUsed,
    response_synthesis: modelUsed,
    memory_extraction: modelUsed,
  };
  const studioStageModels = {
    ...baseStageModels,
    ...(guideModelOverride
      ? {
          investigation: guideModelOverride,
          counter_analysis: guideModelOverride,
          refine: guideModelOverride,
          response_synthesis: guideModelOverride,
        }
      : {}),
  };

  const previewDirectivePrompt = [
    councilPolicy.constitutionPrompt,
    councilPolicy.empathyGuardrailPrompt,
    councilPolicy.conversationalRulesPrompt,
    councilPolicy.characterVoiceBlock,
    councilDirectives.join('\n\n'),
  ]
    .filter(Boolean)
    .join('\n\n---\n\n');
  const previewTok = estimateTokensRough(previewDirectivePrompt);

  const result: CompanionSandboxResult = {
    companionSlug: `${COUNCIL_STUDIO_TARGET_PREFIX}${normalizedSlug}`,
    companionName: guideCfg.meta?.displayName || normalizedSlug,
    executionRuntime,
    assembledSystemPrompt: previewDirectivePrompt,
    chatStyle: effectiveStyle,
    modelUsed,
    invitedEsoteric: true,
    verificationMode: councilPolicy.verificationMode,
    appliedVerificationMode: councilPolicy.verificationMode,
    temperatureUsed: 0.45,
    verifiedUserPrompt: resolvedPrompt,
    openrouterConfigured,
    assemblyManifest: {
      layersLoaded: ['layer1_council_constitution', 'layer5_methodological_directives'],
      orderedSections: [
        {
          key: 'layer1_council_constitution',
          label: 'Council Constitution & Rules',
          estimatedTokens: estimateTokensRough(effectiveConstitution),
          charCount: effectiveConstitution.length,
          content: effectiveConstitution,
        },
        {
          key: 'layer5_methodological_directives',
          label: `${guideCfg.meta?.displayName || normalizedSlug} Directives`,
          estimatedTokens: estimateTokensRough(councilDirectives.join('\n\n')),
          charCount: councilDirectives.join('\n\n').length,
          content: councilDirectives.join('\n\n'),
        },
      ],
      nuancesTriggered: [],
      dialoguesTriggered: [],
      capsuleApplied: false,
      capsuleTokens: 0,
      chartInjected: hasChartData,
      transitsInjected: Boolean(dailyTransitData.feedText),
      analystNotesInjected: false,
      tarotDrawn: false,
      esotericRelevance: 'explicit_invite',
      astrologyEntryRule: 'contextual_invite',
      astrologyGateDecision: {
        loaded: hasChartData,
        reason: `Council (${guideCfg.meta?.displayName || normalizedSlug}) using ${councilMethodProfile.focusedLens} methodology.`,
        hasAnyEsoteric: true,
        hasProfileChart: hasChartData,
        astrologyEntryRule: 'contextual_invite',
        esotericRelevance: 'explicit_invite',
      },
      emotionalWeight: 'calm',
      conversationIntent: 'esoteric_reading',
      aiIdentityQuestion: false,
      estimatedTokensBySection: { council_directives: previewTok },
      totalEstimatedTokens: previewTok,
      assembledPromptPreview: previewDirectivePrompt.slice(0, 600),
      fullAssembledPrompt: previewDirectivePrompt,
    },
    tarotSpread: null,
    orchestrationInspection: null,
    tokenBreakdown: {
      totalEstimatedTokens: previewTok,
      capsuleEstimatedTokens: 0,
      characterChars: previewDirectivePrompt.length,
      sectionsCount: 2,
    },
  };

  if (executionRuntime === 'orchestrated' && resolvedPrompt) {
    if (params.runLiveModel && !openrouterConfigured) {
      if (!params.gracefulMissingKey) {
        throw new Error('OpenRouter API key is not configured yet for live test completions.');
      }
      result.liveModelError =
        'OpenRouter API key is not configured in this environment. Ran deterministic O01–O10 dry-run investigation instead ($0 spend).';
    }

    const sandboxRepo =
      sandboxCompiledChart && hasChartData && studioProfile
        ? createInMemoryToolkitRepository([
            {
              userId: 'admin_sandbox_actor',
              profile: {
                id: studioProfile.id,
                name: studioProfile.name,
                short_name: studioProfile.short_name ?? null,
                is_default: true,
                birth_date: studioProfile.birth_date,
                birth_time: studioProfile.birth_time,
                birth_city: studioProfile.birth_city,
                birth_state: null,
                birth_country: studioProfile.birth_country,
                latitude: studioProfile.latitude ?? null,
                longitude: studioProfile.longitude ?? null,
                timezone_offset: studioProfile.timezone_offset ?? null,
                is_activated: true,
                updated_at: '2026-01-01T00:00:00.000Z',
                chart_json: sandboxCompiledChart as unknown as Record<string, unknown>,
              },
            },
          ])
        : null;

    let capturedExpressPrompt = '';
    const dryRunAdapter: OrchestrationLlmAdapter = {
      async complete() {
        return { text: '{}', tokensIn: 0, tokensOut: 0, finishReason: 'stop' };
      },
      async stream(streamInput) {
        capturedExpressPrompt = streamInput.system;
        const summary = '[Dry-run Council O01–O10 inspection complete — 0 LLM calls executed.]';
        streamInput.onChunk(summary);
        return { text: summary, tokensIn: 0, tokensOut: 0, finishReason: 'stop' };
      },
    };

    const startedAt = Date.now();
    const abortCtrl = new AbortController();
    const orch = await executeO01O12Orchestration({
      actorUserId: 'admin_sandbox_actor',
      actorIsAdmin: true,
      profile: studioProfile
        ? {
            id: studioProfile.id,
            name: studioProfile.name,
            short_name: studioProfile.short_name ?? null,
            birth_date: studioProfile.birth_date,
            birth_time: studioProfile.birth_time,
            birth_city: studioProfile.birth_city,
            birth_state: null,
            birth_country: studioProfile.birth_country,
            latitude: studioProfile.latitude ?? null,
            longitude: studioProfile.longitude ?? null,
            timezone_offset: studioProfile.timezone_offset ?? null,
            chart_json: studioProfile.chart_json ?? null,
            chart_text_context: studioProfile.chart_text_context ?? null,
            life_context_json: studioProfile.life_context_json ?? null,
            deep_profile_json: studioProfile.deep_profile_json ?? null,
            updated_at: '2026-01-01T00:00:00.000Z',
          }
        : null,
      userPrompt: resolvedPrompt,
      historyMessages: resolvedHistory.slice(-12),
      policy: councilPolicy,
      stageModels: studioStageModels,
      maxOutputTokens: Math.max(runtime?.tokenLimits.chat_detailed || 4800, 4800),
      engineOverrides,
      stage1Decision: resolvedDecision,
      stage2Pkg,
      legacyChartContextText: isWesternStyle
        ? stage2Pkg?.renderedPromptContext ?? null
        : emergencyVedicFallback,
      gocharFeedText: dailyTransitData.feedText || null,
      toolkitRepository: sandboxRepo,
      llmAdapter: canRunLive ? createOpenRouterOrchestrationAdapter() : dryRunAdapter,
      abortSignal: abortCtrl.signal,
      onChunk: () => {
        // Non-streaming JSON response returns fullText
      },
    });

    const actualExpressPrompt = orch.expressSystemPrompt || capturedExpressPrompt;
    if (actualExpressPrompt) {
      const expressTokens = estimateTokensRough(actualExpressPrompt);
      result.assembledSystemPrompt = actualExpressPrompt;
      result.assemblyManifest = {
        ...result.assemblyManifest,
        fullAssembledPrompt: actualExpressPrompt,
        totalEstimatedTokens: expressTokens,
      };
      result.tokenBreakdown = {
        ...result.tokenBreakdown,
        totalEstimatedTokens: expressTokens,
        characterChars: actualExpressPrompt.length,
      };
    }

    result.orchestrationInspection = buildOrchestrationInspectionFromResult({
      orch,
      tradition: astroTradition,
      dryRun: !canRunLive,
    });
    result.latencyMs = Date.now() - startedAt;
    if (canRunLive) {
      result.replyText = orch.fullText;
      result.parsedReply = parseCompanionReplyPreview(orch.fullText);
      result.usage = {
        promptTokens: orch.tokensIn,
        completionTokens: orch.tokensOut,
      };
    }
    try {
      result.inspectorTrace = buildSandboxInspectorTrace({
        sandboxResult: result,
        orchResult: orch,
        policy: councilPolicy,
        originalQuestion: resolvedPrompt,
        historyMessagesCount: resolvedHistory.length,
        profile: studioProfile,
      });
    } catch (traceErr) {
      logger.warn('[inspector] Failed to build sandbox orchestrated inspector trace', {
        error: traceErr instanceof Error ? traceErr.message : String(traceErr),
      });
      result.inspectorTrace = null;
    }
    return result;
  }

  // Prompt-only optional quick preview for Council
  if (params.runLiveModel && resolvedPrompt) {
    if (!openrouterConfigured) {
      if (!params.gracefulMissingKey) {
        throw new Error('OpenRouter API key is not configured yet for live test completions.');
      }
      result.liveModelError =
        'OpenRouter API key is not configured in this environment. Council prompt preview assembled ($0 spend).';
      try {
        result.inspectorTrace = buildSandboxInspectorTrace({
          sandboxResult: result,
          originalQuestion: resolvedPrompt,
          historyMessagesCount: resolvedHistory.length,
          profile: studioProfile,
        });
      } catch (traceErr) {
        logger.warn('[inspector] Failed to build sandbox Council preview trace', {
          error: traceErr instanceof Error ? traceErr.message : String(traceErr),
        });
        result.inspectorTrace = null;
      }
      return result;
    }
    const startedAt = Date.now();
    const completion = await createOpenRouterCompletion({
      model: modelUsed,
      system: previewDirectivePrompt,
      messages: [...resolvedHistory.slice(-12), { role: 'user', content: resolvedPrompt }],
      maxTokens: 2200,
      temperature: 0.45,
    });
    result.replyText = completion.text;
    result.parsedReply = parseCompanionReplyPreview(completion.text);
    result.latencyMs = Date.now() - startedAt;
    result.usage = {
      promptTokens: completion.tokensIn,
      completionTokens: completion.tokensOut,
    };
  }

  try {
    result.inspectorTrace = buildSandboxInspectorTrace({
      sandboxResult: result,
      originalQuestion: resolvedPrompt,
      historyMessagesCount: resolvedHistory.length,
      profile: studioProfile,
    });
  } catch (traceErr) {
    logger.warn('[inspector] Failed to build sandbox inspector trace', {
      error: traceErr instanceof Error ? traceErr.message : String(traceErr),
    });
    result.inspectorTrace = null;
  }

  return result;
}

