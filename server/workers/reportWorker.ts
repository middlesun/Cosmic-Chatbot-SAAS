/**
 * CosmicCouncil Deep Research Reports & Instant Clarity Worker (Phase 2)
 *
 * Reuses shared K01–K10 & T01–T08 infrastructure (`AnalyticalToolkitGateway`,
 * `loadConsultationMarkdownBundle` Migration 044, `deduct_user_credits` /
 * `grant_user_credits`, `pdfGenerator.ts`, Resend ready email) and adds:
 *  - DB-backed durable job leases (`claimReportOrderLease`, heartbeat renewal,
 *    `recoverStaleReportOrders`, idempotent `refunded_at IS NULL` refund guard)
 *  - Pinned `ci_config_json` + `aci_*` / `report_*` prompt slugs (skips JEV routing)
 *  - Dual-chart synastry separation (Chart A vs Chart B)
 *  - Mandatory Verification & AutoCorrect on EVERY paid consultation
 *  - Token & `generation_cost_usd` capture per order
 *  - Decoupled web-first delivery (`status='completed'` BEFORE async PDF upload)
 *  - Clean dependency-injection support (`processReportOrderWithDeps`) for offline tests
 */

import crypto from 'node:crypto';
import { scheduleBackgroundTask } from '../lib/backgroundTask';
import { getOperationalSecretValues, logger } from '../lib/logger';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { K08_DOMAIN_IDS, type K08DomainId } from '../services/analyticalKernel';
import {
  createAnalyticalToolkitGateway,
  FROZEN_ENTITY_REF_CONTRACT_VERSION,
  type AnalyticalToolResponse,
  type EntityRef,
  type ToolkitProfileRepository,
} from '../services/analyticalToolkit';
import { getOrFetchDailyTransits, isAstrologyApiConfigured } from '../services/astrologyApi';
import { countWords, generateFollowUpQuestions } from '../services/geminiOrchestrator';
import {
  createOpenRouterCompletion,
  getConsultationModel,
  isOpenRouterConfiguredAsync,
  type OpenRouterReasoningEffort,
} from '../services/openrouter';
import { createSupabaseToolkitRepository } from '../services/orchestration/supabaseToolkitRepo';
import {
  DEFAULT_ADAPTIVE_CI_CONFIG,
  getActiveRecipeBySlug,
  getInstantClarityGlobalSettings,
  getResolvedOpenRouterRuntime,
} from '../services/platformSettings';
import { CORE_COUNCIL_CONSTITUTION, resolvePromptModules } from '../services/promptDefaults';
import type { ReportPromptStep } from '../services/reportDefaults';
import {
  loadConsultationMarkdownBundle,
  mapInquiryToHybridDomain,
} from '../services/chartIntelligenceSnapshotStore';
import { isHybridMdDomainId } from '../services/chartIntelligence/domainMapping';
import type { HybridMdDomainId, MarkdownRenderMode } from '../services/chartIntelligence/dedupTypes';
import { buildNativeLanguageEditorialDoctrine } from '../../lib/languageCatalog';
import {
  resolveEffectiveInstantClarityConfig,
  scrubReportOrderTraceSecrets,
  type ConsultationCiConfig,
  type ConsultationDeliverable,
  type EffectiveInstantClarityConfig,
  type EffectiveInstantClarityConfigSources,
  type InstantClarityGlobalSettings,
  type InstantClarityReasoningEffort,
  type ReportOrderTrace,
  type ReportOrderTraceProfileSnapshot,
  type ReportOrderTracePromptComponent,
  type ReportOrderTraceStage,
  type VerificationConfig,
} from '../../lib/instantClaritySchema';
import {
  buildAdaptiveCiSystemPrompt,
  resolveMasterPromptFromDb,
  type AdaptiveCiBuiltPrompt,
  type ResolvedMasterPromptRecord,
} from '../services/adaptiveCiConsultation';
import {
  buildInvestigativeMandate,
  type BuiltInvestigativeMandate,
} from '../services/instantClarityMandate';
import type { ConsultationProfileRecord } from '../services/geminiOrchestrator';
import {
  formatDeliverablesDirectiveBlock,
  VerificationPipelineError,
  verifyAndAutoCorrectConsultation,
  type DeterministicVerificationResult,
  type VerificationDefect,
  type VerificationErrorDetails,
  type VerificationJson,
} from '../services/instantClarityVerification';
import type { OrderProfileSnapshot } from '../services/instantClarityCheckout';

export const DEFAULT_REPORT_LEASE_SECONDS = 180;
export const DEFAULT_REPORT_RECOVERY_INTERVAL_MS = 5 * 60 * 1000;

export interface StepOutputRecord {
  stepNumber: number;
  title: string;
  content: string;
  completedAt: string;
}

export interface ReportOrderRecord {
  id: string;
  user_id: string;
  profile_id: string;
  partner_profile_id?: string | null;
  profile_snapshot_json?: OrderProfileSnapshot | null;
  partner_profile_snapshot_json?: OrderProfileSnapshot | null;
  report_catalog_id: string;
  astrology_mode?: string | null;
  user_questions?: string | null;
  intake_answers_json?: Record<string, unknown> | null;
  custom_question_text?: string | null;
  custom_scope_accepted_at?: string | null;
  batch_id?: string | null;
  credits_charged: number;
  status: string;
  progress_step?: string | null;
  linked_conversation_id?: string | null;
  lease_owner?: string | null;
  lease_expires_at?: string | null;
  attempt_count?: number | null;
  max_attempts?: number | null;
  last_heartbeat_at?: string | null;
  pdf_status?: string | null;
  refunded_at?: string | null;
  created_at?: string;
}

export interface ReportProfileRecord {
  id: string;
  user_id?: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean | null;
  birth_date: string;
  birth_time: string;
  birth_city: string;
  birth_state?: string | null;
  birth_country: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  timezone_offset?: number | string | null;
  is_activated?: boolean | null;
  updated_at?: string | null;
  analytical_updated_at?: string | null;
  chart_json?: Record<string, unknown> | null;
  canonical_layer_a_json?: Record<string, unknown> | null;
  chart_text_context?: string | null;
}

export interface ReportCatalogRecord {
  id: string;
  slug?: string | null;
  name: string;
  category: string;
  price_credits?: number | null;
  is_active?: boolean | null;
  customer_question?: string | null;
  prompt_chain_json?: unknown;
  model_id?: string | null;
  deliverables_json?: ConsultationDeliverable[] | null;
  ci_config_json?: Partial<ConsultationCiConfig> | null;
  verification_config_json?: Partial<VerificationConfig> | null;
  internal_profile_tier?: string | null;
}

export interface ReportUserRecord {
  id: string;
  email?: string | null;
  full_name?: string | null;
  default_language?: string | null;
}

export interface ReportTokenUsageTotals {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  synthesisPasses: number;
  verificationCalls: number;
}

export interface ReportLlmCompletionOutput {
  text: string;
  model?: string | null;
  durationMs?: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  costUsd?: number | null;
}

export interface ReportAnalyticalDossierContext {
  sourcePipeline: 'shared_analytical_toolkit_k10_t08' | 'legacy_text_emergency_fallback';
  targetDomain: K08DomainId;
  chartVersion: string;
  k10Hash: string | null;
  t08Hash: string | null;
  conclusionClass: string | null;
  precisionCeiling: string | null;
  toolCallsExecuted: string[];
  entityCitations: EntityRef[];
  structuredEvidenceBriefMarkdown: string;
  provenanceNotices: string[];
  markdownSheetMode?: MarkdownRenderMode | null;
  markdownSheetDomain?: HybridMdDomainId | null;
  markdownSheetSource?: 'snapshot_044' | null;
  natalMarkdown?: string | null;
  temporalMarkdown?: string | null;
  natalBundleHash?: string | null;
  natalBundleVersion?: string | null;
  lightweightProvenanceOnly?: boolean;
}

export interface ReportLlmPassParams {
  model: string;
  maxTokens: number;
  system: string;
  prompt: string;
  temperature?: number;
  reasoningEffort?: OpenRouterReasoningEffort;
  disableReasoning?: boolean;
  jsonMode?: boolean;
  purpose?: 'synthesis' | 'verify' | 'autocorrect';
}

export interface ReportWorkerPersistenceAdapter {
  isLlmConfigured(): Promise<boolean>;
  getOrder(orderId: string): Promise<ReportOrderRecord | null>;
  getProfile(profileId: string): Promise<ReportProfileRecord | null>;
  getCatalogItem(catalogId: string): Promise<ReportCatalogRecord | null>;
  getUser(userId: string): Promise<ReportUserRecord | null>;
  updateOrder(orderId: string, fields: Record<string, unknown>): Promise<void>;
  refundCredits(params: { userId: string; amount: number; orderId: string }): Promise<void>;
  tryMarkRefunded?(orderId: string, reason: string, refundedAtIso: string): Promise<boolean>;
  claimOrderLease?(
    orderId: string,
    workerId: string,
    leaseSeconds: number
  ): Promise<ReportOrderRecord | null>;
  heartbeatOrderLease?(
    orderId: string,
    workerId: string,
    leaseSeconds: number
  ): Promise<boolean>;
  listExpiredLeaseOrders?(nowIso: string, limit?: number): Promise<ReportOrderRecord[]>;
  requeueOrder?(orderId: string, nextStep: string): Promise<boolean>;
  getToolkitRepository(profile: ReportProfileRecord): ToolkitProfileRepository;
  loadReportMarkdownSheet?(params: {
    profile: ReportProfileRecord;
    userId: string;
    mode: 'vedic' | 'western';
    sheetMode?: MarkdownRenderMode;
    domain: HybridMdDomainId | null;
    includesTemporal?: boolean;
    targetDateIso: string;
  }): Promise<{
    mode: MarkdownRenderMode;
    domain: HybridMdDomainId | null;
    markdown: string;
    natalMarkdown?: string;
    temporalMarkdown?: string | null;
    bundleHash?: string | null;
    bundleVersion?: string | null;
    includesTemporal: boolean;
  } | null>;
  getGlobalSettings?(): Promise<InstantClarityGlobalSettings>;
  resolveMasterPrompt?(slug: string | null | undefined): Promise<ResolvedMasterPromptRecord>;
  getTransitsText(mode: 'vedic' | 'western'): Promise<string>;
  getRuntimeConfig(): Promise<{ consultationModel: string; reportPassMaxTokens: number }>;
  resolveRecipe(slug: string): Promise<{
    model_id?: string | null;
    steps_json?: Array<{ enabled?: boolean; prompt_slug?: string; inline_override?: string | null }>;
  } | null>;
  resolvePromptBodies(slugs: string[]): Promise<Record<string, string>>;
  completeLlmPass(params: ReportLlmPassParams): Promise<string>;
  completeLlmPassWithUsage?(params: ReportLlmPassParams): Promise<ReportLlmCompletionOutput>;
  generateFollowups(params: {
    userQuestion: string;
    assistantAnswer: string;
    languageSlug: string;
  }): Promise<string[]>;
  buildAndUploadPdf(params: {
    orderId: string;
    userId: string;
    reportTitle: string;
    category: string;
    profileName: string;
    birthSummary: string;
    finalMarkdown: string;
  }): Promise<void>;
  scheduleBackgroundTask?(task: () => Promise<void>): void;
  findExistingFollowupConversation?(params: {
    userId: string;
    orderId: string;
    linkedConversationId?: string | null;
  }): Promise<string | null>;
  createReportFollowupConversation(params: {
    userId: string;
    profileId: string;
    orderId: string;
    title: string;
    introMarkdown: string;
    wordCount: number;
    expertUsed: string;
    languageUsed: string;
    followups: string[];
    suggestionsPayload: Record<string, unknown>;
  }): Promise<string | null>;
  sendReadyEmail(params: {
    to: string;
    name?: string | null;
    reportTitle: string;
    profileName: string;
    appUrl: string;
  }): Promise<void>;
  saveOrderTrace?(trace: ReportOrderTrace): Promise<void>;
}

const REPORT_ORDER_COLUMNS_P2_NO_SNAPSHOT =
  'id, user_id, profile_id, partner_profile_id, report_catalog_id, astrology_mode, user_questions, intake_answers_json, custom_question_text, custom_scope_accepted_at, batch_id, credits_charged, status, progress_step, linked_conversation_id, lease_owner, lease_expires_at, attempt_count, max_attempts, last_heartbeat_at, pdf_status, refunded_at, created_at';
const REPORT_ORDER_COLUMNS_P2 =
  'id, user_id, profile_id, partner_profile_id, profile_snapshot_json, partner_profile_snapshot_json, report_catalog_id, astrology_mode, user_questions, intake_answers_json, custom_question_text, custom_scope_accepted_at, batch_id, credits_charged, status, progress_step, linked_conversation_id, lease_owner, lease_expires_at, attempt_count, max_attempts, last_heartbeat_at, pdf_status, refunded_at, created_at';
const REPORT_ORDER_COLUMNS =
  'id, user_id, profile_id, report_catalog_id, astrology_mode, user_questions, credits_charged, status, progress_step, linked_conversation_id, created_at';
const REPORT_ORDER_COLUMNS_LEGACY =
  'id, user_id, profile_id, report_catalog_id, user_questions, credits_charged, status, progress_step, linked_conversation_id, created_at';
const REPORT_PROFILE_COLUMNS_LEGACY =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, updated_at, chart_json';
const REPORT_PROFILE_COLUMNS_WITH_ANALYTICAL_TS = `${REPORT_PROFILE_COLUMNS_LEGACY}, analytical_updated_at`;
const REPORT_PROFILE_COLUMNS_WITH_CANONICAL_ONLY = `${REPORT_PROFILE_COLUMNS_LEGACY}, canonical_layer_a_json`;
const REPORT_PROFILE_COLUMNS = `${REPORT_PROFILE_COLUMNS_LEGACY}, analytical_updated_at, canonical_layer_a_json`;
const REPORT_CATALOG_COLUMNS_P2 =
  'id, slug, name, category, price_credits, is_active, customer_question, prompt_chain_json, model_id, deliverables_json, ci_config_json, verification_config_json, internal_profile_tier';
const REPORT_CATALOG_COLUMNS = 'id, name, category, prompt_chain_json, model_id';

const PROCESS_WORKER_PREFIX = `worker-${crypto.randomUUID().slice(0, 8)}`;
let recoveryIntervalHandle: ReturnType<typeof setInterval> | null = null;

function makeWorkerId(): string {
  return `${PROCESS_WORKER_PREFIX}-${crypto.randomUUID().slice(0, 6)}`;
}

function isMissingColumnError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    (/column/i.test(msg) && /(does not exist|schema cache)/i.test(msg))
  );
}

/**
 * Enqueues a report order via `scheduleBackgroundTask`.
 * Concurrency safety is enforced by DB-backed durable lease claiming inside
 * `processReportOrderWithDeps` rather than fragile in-memory-only sets.
 */
export function enqueueReportOrder(
  orderId: string,
  appOrigin?: string,
  astrologyMode?: 'vedic' | 'western'
): void {
  scheduleBackgroundTask(async () => {
    await processReportOrder(orderId, appOrigin, astrologyMode);
  });
}

export function inferReportTargetDomain(reportName: string, category: string): K08DomainId {
  const hay = `${reportName} ${category}`.toLowerCase();
  if (/career|vocation|work|job|profession|business|dasha|authority/.test(hay)) return 'career';
  if (/love|marriage|relationship|partner|synastry|compatibility|spouse/.test(hay)) return 'relationships';
  if (/wealth|money|finance|income|prosperity|asset|dhana/.test(hay)) return 'wealth';
  if (/education|study|academic|learning|vidya/.test(hay)) return 'education';
  if (/family|home|parent|child|progeny/.test(hay)) return 'family';
  if (/home|relocation|residence|property|real estate/.test(hay)) return 'residence';
  if (/spiritual|dharma|karma|moksha|purpose|soul/.test(hay)) return 'spirituality';
  if (/creativ|art|media|self-expression/.test(hay)) return 'creativity';
  if (/social|public|network|influence|fame/.test(hay)) return 'social_influence';
  return K08_DOMAIN_IDS.includes('career') ? 'career' : ('general' as unknown as K08DomainId);
}

function resolveTargetDomainFromCiConfig(
  ciConfig: Partial<ConsultationCiConfig> | null | undefined,
  reportName: string,
  category: string
): K08DomainId {
  const candidate = typeof ciConfig?.domain === 'string' ? ciConfig.domain.trim() : '';
  if (candidate && (K08_DOMAIN_IDS as readonly string[]).includes(candidate)) {
    return candidate as K08DomainId;
  }
  return inferReportTargetDomain(reportName, category);
}

function safeJsonSlice(obj: unknown, maxChars = 2200): string {
  try {
    const raw = JSON.stringify(obj, null, 2);
    if (!raw) return '{}';
    return raw.length > maxChars ? `${raw.slice(0, maxChars)}\n... [truncated]` : raw;
  } catch {
    return '{}';
  }
}

/**
 * Shared Intelligence Pipeline Assembly (`AnalyticalToolkitGateway` + `K10`/`T08`)
 * Honors pinned `ciConfig` (`domain`, `sheetMode`, `includeTemporal`) for predefined products.
 */
export async function buildReportAnalyticalDossierContext(params: {
  profile: ReportProfileRecord;
  actorUserId: string;
  reportName: string;
  reportCategory: string;
  mode: 'vedic' | 'western';
  toolkitRepo: ToolkitProfileRepository;
  referenceDateIso?: string;
  ciConfig?: Partial<ConsultationCiConfig> | null;
  loadReportMarkdownSheet?: ReportWorkerPersistenceAdapter['loadReportMarkdownSheet'];
}): Promise<ReportAnalyticalDossierContext> {
  const { profile, actorUserId, reportName, reportCategory, mode, toolkitRepo, ciConfig } = params;
  const referenceDateIso = params.referenceDateIso || new Date().toISOString().slice(0, 10);
  const targetDomain = resolveTargetDomainFromCiConfig(ciConfig, reportName, reportCategory);
  const houseFrame = mode === 'western' ? 'placidus' : 'whole_sign';
  const methodology = mode === 'western' ? 'cross_tradition' : 'vedic_parashari';
  const gateway = createAnalyticalToolkitGateway(toolkitRepo);

  const entityCitations: EntityRef[] = [];
  const toolCallsExecuted: string[] = [];
  const provenanceNotices: string[] = [];
  const sections: string[] = [];
  let chartVersion = String(profile.analytical_updated_at || profile.updated_at || 'v2');
  let k10Hash: string | null = null;
  let t08Hash: string | null = null;
  let conclusionClass: string | null = null;
  let precisionCeiling: string | null = null;

  const observedChartVersions = new Set<string>();
  const unknownToolErrors: string[] = [];

  const collectMeta = (res: AnalyticalToolResponse) => {
    toolCallsExecuted.push(`${res.toolId}:${res.retrievalDepth}:${res.status}`);
    if (res.error?.code === 'UNKNOWN_TOOL') {
      unknownToolErrors.push(`${res.toolId}: ${res.error.message}`);
    }
    if (res.chartVersion && res.chartVersion !== 'unresolved') {
      observedChartVersions.add(res.chartVersion);
      chartVersion = res.chartVersion;
    }
    for (const ref of res.entityRefs) {
      if (ref.chartVersion && ref.chartVersion !== 'unresolved') {
        observedChartVersions.add(ref.chartVersion);
      }
      if (!entityCitations.some((e) => e.canonicalUri === ref.canonicalUri)) {
        entityCitations.push(ref);
      }
    }
    for (const lim of res.limitations) {
      if (lim && !provenanceNotices.includes(lim)) {
        provenanceNotices.push(lim);
      }
    }
  };

  let loadedSheet: Awaited<
    ReturnType<NonNullable<ReportWorkerPersistenceAdapter['loadReportMarkdownSheet']>>
  > = null;

  // Strict tradition isolation: NEVER load Vedic Migration 044 sheets for Western reports!
  if (mode === 'vedic' && params.loadReportMarkdownSheet) {
    try {
      const pinnedDomain =
        typeof ciConfig?.domain === 'string' && isHybridMdDomainId(ciConfig.domain)
          ? ciConfig.domain
          : null;
      const mappedDomain = pinnedDomain ?? mapInquiryToHybridDomain(reportName, reportCategory);
      const pinnedSheetMode: MarkdownRenderMode | undefined =
        ciConfig?.sheetMode === 'micro' || ciConfig?.sheetMode === 'domain' || ciConfig?.sheetMode === 'full'
          ? ciConfig.sheetMode
          : undefined;
      const includesTemporal = ciConfig?.includeTemporal !== false;

      loadedSheet = await params.loadReportMarkdownSheet({
        profile,
        userId: actorUserId,
        mode,
        sheetMode: pinnedSheetMode,
        domain: mappedDomain,
        includesTemporal,
        targetDateIso: referenceDateIso,
      });
    } catch {
      loadedSheet = null;
    }
  }

  // On Vedic runs with a valid populated Migration 044 sheet, run ONLY lightweight
  // provenance/metadata toolkit calls (no redundant 7-call JSON toolkit bloat!).
  if (mode === 'vedic' && loadedSheet?.markdown?.trim()) {
    const [overviewRes, refineRes] = await Promise.all([
      gateway.executeTool({
        actorUserId,
        profileId: profile.id,
        toolId: 'getChartOverview',
        retrievalDepth: 'R1',
        houseFrame,
        referenceDateIso,
        methodology,
      }),
      gateway.executeTool({
        actorUserId,
        profileId: profile.id,
        toolId: 'refineInvestigation',
        domainId: targetDomain,
        propositionRef: `prop_report:${targetDomain}`,
        hypothesisClaim: `${reportName} (${targetDomain}) structural & temporal assessment`,
        retrievalDepth: 'R1',
        houseFrame,
        referenceDateIso,
        temporalEvaluationInput: {
          asOfEvaluationDateIso: referenceDateIso,
          evaluationMode: 'prospective_frozen',
        },
      }),
    ]);

    collectMeta(overviewRes);
    collectMeta(refineRes);

    if (unknownToolErrors.length > 0) {
      throw new Error(
        `Report analytical contract violation: unregistered toolkit invocation(s) detected: ${unknownToolErrors.join('; ')}`
      );
    }
    if (observedChartVersions.size > 1) {
      throw new Error(
        `Report analytical integrity error: inconsistent chartVersion across toolkit calls (${Array.from(observedChartVersions).join(', ')})`
      );
    }

    if (refineRes.ok && refineRes.data) {
      k10Hash = typeof refineRes.data.k10Hash === 'string' ? refineRes.data.k10Hash : null;
      t08Hash = typeof refineRes.data.t08Hash === 'string' ? refineRes.data.t08Hash : null;
      conclusionClass =
        typeof refineRes.data.t08ConclusionClass === 'string'
          ? refineRes.data.t08ConclusionClass
          : null;
      precisionCeiling =
        typeof refineRes.data.t08PrecisionCeiling === 'string'
          ? refineRes.data.t08PrecisionCeiling
          : null;
    }

    const label =
      loadedSheet.mode === 'domain' && loadedSheet.domain
        ? `Domain Slice .md (${loadedSheet.domain}${loadedSheet.includesTemporal ? ' + Temporal T06–T08' : ''})`
        : loadedSheet.mode === 'micro'
          ? `Micro Sheet .md${loadedSheet.includesTemporal ? ' + Temporal T06–T08' : ''}`
          : `Full Natal .md${loadedSheet.includesTemporal ? ' + Full Temporal .md' : ''}`;

    const header = [
      `PIPELINE: Shared Adaptive CI + Migration 044 Snapshot (Lightweight Provenance Metadata) · Domain Focus: ${loadedSheet.domain ?? 'general'}`,
      `CHART VERSION: ${chartVersion} · Conclusion Class: ${conclusionClass ?? 'conditional'} · Precision Ceiling: ${precisionCeiling ?? 'monthly'}`,
      `HYBRID MARKDOWN SHEET: ${loadedSheet.mode}${loadedSheet.domain ? ` (${loadedSheet.domain})` : ''} · source=snapshot_044`,
      `TOOLKIT CALLS: ${toolCallsExecuted.join(', ')}`,
      `EPISTEMIC GUARDRAIL: empiricalStatus=not_validated, canonicalEventProbability=null (do NOT invent numerical prediction percentages; preserve support vs constraint channels separately).`,
      provenanceNotices.length > 0
        ? `DISCLOSED LIMITATIONS:\n- ${provenanceNotices.slice(0, 8).join('\n- ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    return {
      sourcePipeline: 'shared_analytical_toolkit_k10_t08',
      targetDomain,
      chartVersion,
      k10Hash,
      t08Hash,
      conclusionClass,
      precisionCeiling,
      toolCallsExecuted,
      entityCitations,
      structuredEvidenceBriefMarkdown: `${header}\n\n### 0. Deterministic Hybrid Consultation Sheet (${label} · Snapshot 044)\n${loadedSheet.markdown.trim()}`,
      provenanceNotices,
      markdownSheetMode: loadedSheet.mode,
      markdownSheetDomain: loadedSheet.domain,
      markdownSheetSource: 'snapshot_044',
      natalMarkdown: (loadedSheet.natalMarkdown || loadedSheet.markdown).trim(),
      temporalMarkdown: loadedSheet.temporalMarkdown ?? null,
      natalBundleHash: loadedSheet.bundleHash ?? null,
      natalBundleVersion: loadedSheet.bundleVersion ?? null,
      lightweightProvenanceOnly: true,
    };
  }

  const [
    overviewRes,
    positionsRes,
    domainRes,
    functionalDeliverabilityRes,
    periodRes,
    dynDomainRes,
    convRes,
    winRes,
    refineRes,
  ] = await Promise.all([
    gateway.executeTool({
      actorUserId,
      profileId: profile.id,
      toolId: 'getChartOverview',
      retrievalDepth: 'R1',
      houseFrame,
      referenceDateIso,
      methodology,
    }),
    gateway.executeTool({
      actorUserId,
      profileId: profile.id,
      toolId: 'getPlanetaryPositions',
      retrievalDepth: 'R2',
      houseFrame,
      referenceDateIso,
      methodology,
    }),
    gateway.executeTool({
      actorUserId,
      profileId: profile.id,
      toolId: 'getDomainIntelligence',
      domainId: targetDomain,
      retrievalDepth: 'R2',
      houseFrame,
      referenceDateIso,
    }),
    gateway.executeTool({
      actorUserId,
      profileId: profile.id,
      toolId: 'getFunctionalDeliverability',
      domainId: targetDomain,
      retrievalDepth: 'R2',
      houseFrame,
      referenceDateIso,
    }),
    gateway.executeTool({
      actorUserId,
      profileId: profile.id,
      toolId: 'getCurrentPeriods',
      retrievalDepth: 'R1',
      houseFrame,
      referenceDateIso,
    }),
    gateway.executeTool({
      actorUserId,
      profileId: profile.id,
      toolId: 'getDynamicDomainProfile',
      domainId: targetDomain,
      retrievalDepth: 'R1',
      houseFrame,
      referenceDateIso,
    }),
    gateway.executeTool({
      actorUserId,
      profileId: profile.id,
      toolId: 'getTimingConvergence',
      domainId: targetDomain,
      retrievalDepth: 'R1',
      houseFrame,
      referenceDateIso,
    }),
    gateway.executeTool({
      actorUserId,
      profileId: profile.id,
      toolId: 'findCandidateWindows',
      domainId: targetDomain,
      retrievalDepth: 'R1',
      houseFrame,
      referenceDateIso,
    }),
    gateway.executeTool({
      actorUserId,
      profileId: profile.id,
      toolId: 'refineInvestigation',
      domainId: targetDomain,
      propositionRef: `prop_report:${targetDomain}`,
      hypothesisClaim: `${reportName} (${targetDomain}) structural & temporal assessment`,
      retrievalDepth: 'R2',
      houseFrame,
      referenceDateIso,
      temporalEvaluationInput: {
        asOfEvaluationDateIso: referenceDateIso,
        evaluationMode: 'prospective_frozen',
      },
    }),
  ]);

  const responses = [
    overviewRes,
    positionsRes,
    domainRes,
    functionalDeliverabilityRes,
    periodRes,
    dynDomainRes,
    convRes,
    winRes,
    refineRes,
  ];
  for (const r of responses) collectMeta(r);

  if (unknownToolErrors.length > 0) {
    throw new Error(
      `Report analytical contract violation: unregistered toolkit invocation(s) detected: ${unknownToolErrors.join('; ')}`
    );
  }

  if (observedChartVersions.size > 1) {
    throw new Error(
      `Report analytical integrity error: inconsistent chartVersion across toolkit calls (${Array.from(observedChartVersions).join(', ')})`
    );
  }

  const formatMissingSectionNotice = (
    heading: string,
    failedResponses: AnalyticalToolResponse[]
  ): string => {
    const reasons = failedResponses
      .flatMap((r) => [
        r.error?.message ? `${r.toolId}: ${r.error.message}` : null,
        ...r.limitations.map((l) => `${r.toolId}: ${l}`),
      ])
      .filter((s): s is string => Boolean(s));
    const uniqueReasons = Array.from(new Set(reasons));
    const disclosure =
      uniqueReasons.length > 0
        ? uniqueReasons.join(' | ')
        : 'Required chart coordinates or domain inputs unavailable for this section.';
    if (!provenanceNotices.includes(`Section "${heading}" limited: ${disclosure}`)) {
      provenanceNotices.push(`Section "${heading}" limited: ${disclosure}`);
    }
    return `### ${heading}\nSTATUS: INPUT_LIMITED — ${disclosure}`;
  };

  let populatedSectionsCount = 0;

  if (overviewRes.ok && overviewRes.data) {
    populatedSectionsCount += 1;
    sections.push(`### 1. Natal Structural Overview (${houseFrame})\n\`\`\`json\n${safeJsonSlice(overviewRes.data, 1800)}\n\`\`\``);
  } else {
    sections.push(formatMissingSectionNotice(`1. Natal Structural Overview (${houseFrame})`, [overviewRes]));
  }

  if (positionsRes.ok && positionsRes.data) {
    populatedSectionsCount += 1;
    sections.push(`### 2. Planetary Coordinates, Nakshatras & Dignity Frame (${houseFrame})\n\`\`\`json\n${safeJsonSlice(positionsRes.data, 2600)}\n\`\`\``);
  } else {
    sections.push(formatMissingSectionNotice(`2. Planetary Coordinates, Nakshatras & Dignity Frame (${houseFrame})`, [positionsRes]));
  }

  if ((domainRes.ok && domainRes.data) || (functionalDeliverabilityRes.ok && functionalDeliverabilityRes.data)) {
    populatedSectionsCount += 1;
    const domainPayload = domainRes.ok && domainRes.data
      ? domainRes.data
      : { status: domainRes.status, error: domainRes.error?.message || 'unavailable' };
    const deliverabilityPayload = functionalDeliverabilityRes.ok && functionalDeliverabilityRes.data
      ? functionalDeliverabilityRes.data
      : { status: functionalDeliverabilityRes.status, error: functionalDeliverabilityRes.error?.message || 'unavailable' };
    sections.push(
      `### 3. K08 Functional Deliverability (${targetDomain})\n` +
        `**domainIntelligence** (${domainRes.status}):\n\`\`\`json\n${safeJsonSlice(domainPayload, 1800)}\n\`\`\`\n` +
        `**functionalDeliverability** (${functionalDeliverabilityRes.status}):\n\`\`\`json\n${safeJsonSlice(deliverabilityPayload, 1800)}\n\`\`\``
    );
  } else {
    sections.push(
      formatMissingSectionNotice(`3. K08 Functional Deliverability (${targetDomain})`, [
        domainRes,
        functionalDeliverabilityRes,
      ])
    );
  }

  if (periodRes.ok && periodRes.data) {
    populatedSectionsCount += 1;
    sections.push(`### 4. T01–T02 Active Chronology & Dasha Stack (${referenceDateIso})\n\`\`\`json\n${safeJsonSlice(periodRes.data, 1800)}\n\`\`\``);
  } else {
    sections.push(formatMissingSectionNotice(`4. T01–T02 Active Chronology & Dasha Stack (${referenceDateIso})`, [periodRes]));
  }

  if (dynDomainRes.ok && dynDomainRes.data) {
    populatedSectionsCount += 1;
    sections.push(`### 5. T05 Dual-Channel Dynamic Domain Trajectory (${targetDomain}: T_S vs T_C)\n\`\`\`json\n${safeJsonSlice(dynDomainRes.data, 2000)}\n\`\`\``);
  } else {
    sections.push(formatMissingSectionNotice(`5. T05 Dual-Channel Dynamic Domain Trajectory (${targetDomain}: T_S vs T_C)`, [dynDomainRes]));
  }

  if (convRes.ok && convRes.data) {
    populatedSectionsCount += 1;
    sections.push(`### 6. T06 Multi-Clock Convergence, Divergence & LOMO/LOCO\n\`\`\`json\n${safeJsonSlice(convRes.data, 2000)}\n\`\`\``);
  } else {
    sections.push(formatMissingSectionNotice(`6. T06 Multi-Clock Convergence, Divergence & LOMO/LOCO`, [convRes]));
  }

  if (winRes.ok && winRes.data) {
    populatedSectionsCount += 1;
    sections.push(`### 7. T07 Candidate Timing Windows (EPR vs APR · No Fabricated Probabilities)\n\`\`\`json\n${safeJsonSlice(winRes.data, 2000)}\n\`\`\``);
  } else {
    sections.push(formatMissingSectionNotice(`7. T07 Candidate Timing Windows (EPR vs APR · No Fabricated Probabilities)`, [winRes]));
  }

  if (refineRes.ok && refineRes.data) {
    populatedSectionsCount += 1;
    k10Hash = typeof refineRes.data.k10Hash === 'string' ? refineRes.data.k10Hash : null;
    t08Hash = typeof refineRes.data.t08Hash === 'string' ? refineRes.data.t08Hash : null;
    conclusionClass =
      typeof refineRes.data.t08ConclusionClass === 'string'
        ? refineRes.data.t08ConclusionClass
        : null;
    precisionCeiling =
      typeof refineRes.data.t08PrecisionCeiling === 'string'
        ? refineRes.data.t08PrecisionCeiling
        : null;
    sections.push(`### 8. K10 + T08 Temporal Adjudication & TMR 16-Op Uncertainty Profile\n\`\`\`json\n${safeJsonSlice(refineRes.data, 2600)}\n\`\`\``);
  } else {
    sections.push(formatMissingSectionNotice(`8. K10 + T08 Temporal Adjudication & TMR 16-Op Uncertainty Profile`, [refineRes]));
  }

  // Emergency legacy fallback ONLY if zero toolkit sections populated (malformed profile record)
  if (populatedSectionsCount === 0) {
    const legacyText = String(profile.chart_text_context || '').trim();
    if (!legacyText) {
      throw new Error('Target birth profile lacks valid chart_json for analytical synthesis.');
    }
    provenanceNotices.push(
      'Emergency legacy text provenance fallback active because structured chart_json failed bridge verification.'
    );
    return {
      sourcePipeline: 'legacy_text_emergency_fallback',
      targetDomain,
      chartVersion,
      k10Hash: null,
      t08Hash: null,
      conclusionClass: null,
      precisionCeiling: null,
      toolCallsExecuted,
      entityCitations,
      structuredEvidenceBriefMarkdown: `PROVENANCE NOTICE: Emergency legacy text fallback\n\n${legacyText}`,
      provenanceNotices,
    };
  }

  let markdownSheetBlock = '';
  let markdownSheetMode: MarkdownRenderMode | null = null;
  let markdownSheetDomain: HybridMdDomainId | null = null;
  let markdownSheetSource: 'snapshot_044' | null = null;

  // Note: Vedic runs with a valid Migration 044 sheet already returned above via
  // the lightweight provenance path; Western runs NEVER receive Vedic Hybrid .md.
  if (mode === 'vedic' && loadedSheet?.markdown?.trim()) {
    markdownSheetMode = loadedSheet.mode;
    markdownSheetDomain = loadedSheet.domain;
    markdownSheetSource = 'snapshot_044';
  }

  const header = [
    `PIPELINE: Shared Analytical Toolkit Gateway (K01–K10 + T01–T08) · Domain Focus: ${targetDomain}`,
    `CHART VERSION: ${chartVersion} · Conclusion Class: ${conclusionClass ?? 'conditional'} · Precision Ceiling: ${precisionCeiling ?? 'monthly'}`,
    ...(markdownSheetMode
      ? [`HYBRID MARKDOWN SHEET: ${markdownSheetMode}${markdownSheetDomain ? ` (${markdownSheetDomain})` : ''} · source=${markdownSheetSource}`]
      : []),
    `TOOLKIT CALLS: ${toolCallsExecuted.join(', ')}`,
    `EPISTEMIC GUARDRAIL: empiricalStatus=not_validated, canonicalEventProbability=null (do NOT invent numerical prediction percentages; preserve support vs constraint channels separately).`,
    provenanceNotices.length > 0
      ? `DISCLOSED LIMITATIONS:\n- ${provenanceNotices.slice(0, 8).join('\n- ')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    sourcePipeline: 'shared_analytical_toolkit_k10_t08',
    targetDomain,
    chartVersion,
    k10Hash,
    t08Hash,
    conclusionClass,
    precisionCeiling,
    toolCallsExecuted,
    entityCitations,
    structuredEvidenceBriefMarkdown: `${header}\n\n${markdownSheetBlock}${sections.join('\n\n')}`,
    provenanceNotices,
    markdownSheetMode,
    markdownSheetDomain,
    markdownSheetSource,
  };
}

function createDefaultSupabasePersistenceAdapter(): ReportWorkerPersistenceAdapter {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    throw new Error('Supabase admin client is unavailable.');
  }

  return {
    isLlmConfigured: () => isOpenRouterConfiguredAsync(),

    async getOrder(orderId) {
      const p2Res = await supabaseAdmin
        .from('report_orders')
        .select(REPORT_ORDER_COLUMNS_P2)
        .eq('id', orderId)
        .maybeSingle();
      if (!p2Res.error) return (p2Res.data as unknown as ReportOrderRecord | null) ?? null;

      if (isMissingColumnError(p2Res.error)) {
        const p2NoSnapRes = await supabaseAdmin
          .from('report_orders')
          .select(REPORT_ORDER_COLUMNS_P2_NO_SNAPSHOT)
          .eq('id', orderId)
          .maybeSingle();
        if (!p2NoSnapRes.error) {
          return (p2NoSnapRes.data as unknown as ReportOrderRecord | null) ?? null;
        }
      }

      const res = await supabaseAdmin
        .from('report_orders')
        .select(REPORT_ORDER_COLUMNS)
        .eq('id', orderId)
        .maybeSingle();
      if (!res.error) return (res.data as unknown as ReportOrderRecord | null) ?? null;

      const legacyRes = await supabaseAdmin
        .from('report_orders')
        .select(REPORT_ORDER_COLUMNS_LEGACY)
        .eq('id', orderId)
        .maybeSingle();
      return (legacyRes.data as unknown as ReportOrderRecord | null) ?? null;
    },

    async getProfile(profileId) {
      let { data, error } = await supabaseAdmin
        .from('profiles')
        .select(REPORT_PROFILE_COLUMNS)
        .eq('id', profileId)
        .maybeSingle();

      if (error && isMissingColumnError(error)) {
        const msg = String(error.message || '');
        const missingTs = /analytical_updated_at/i.test(msg);
        const missingCan = /canonical_layer_a_json/i.test(msg);
        const retryCols =
          missingTs && !missingCan
            ? REPORT_PROFILE_COLUMNS_WITH_CANONICAL_ONLY
            : missingCan && !missingTs
              ? REPORT_PROFILE_COLUMNS_WITH_ANALYTICAL_TS
              : REPORT_PROFILE_COLUMNS_LEGACY;
        const retry = await supabaseAdmin
          .from('profiles')
          .select(retryCols)
          .eq('id', profileId)
          .maybeSingle();
        data = retry.data as unknown as typeof data;
        error = retry.error;
        if (error && isMissingColumnError(error) && retryCols !== REPORT_PROFILE_COLUMNS_LEGACY) {
          const legacy = await supabaseAdmin
            .from('profiles')
            .select(REPORT_PROFILE_COLUMNS_LEGACY)
            .eq('id', profileId)
            .maybeSingle();
          data = legacy.data as unknown as typeof data;
        }
      }
      return (data as unknown as ReportProfileRecord | null) ?? null;
    },

    async getCatalogItem(catalogId) {
      const p2Res = await supabaseAdmin
        .from('report_catalog')
        .select(REPORT_CATALOG_COLUMNS_P2)
        .eq('id', catalogId)
        .maybeSingle();
      if (!p2Res.error) return (p2Res.data as unknown as ReportCatalogRecord | null) ?? null;

      const { data } = await supabaseAdmin
        .from('report_catalog')
        .select(REPORT_CATALOG_COLUMNS)
        .eq('id', catalogId)
        .maybeSingle();
      return (data as unknown as ReportCatalogRecord | null) ?? null;
    },

    async getUser(userId) {
      const { data } = await supabaseAdmin
        .from('users')
        .select('id, email, full_name, default_language')
        .eq('id', userId)
        .maybeSingle();
      return (data as unknown as ReportUserRecord | null) ?? null;
    },

    async updateOrder(orderId, fields) {
      const res = await supabaseAdmin.from('report_orders').update(fields).eq('id', orderId);
      if (res.error && isMissingColumnError(res.error)) {
        // Strip optional Phase 2 columns if migration 047 isn't applied yet
        const safeFields = { ...fields };
        for (const col of [
          'lease_owner',
          'lease_expires_at',
          'attempt_count',
          'max_attempts',
          'last_heartbeat_at',
          'pdf_status',
          'verification_json',
          'report_summary_capsule',
          'generation_cost_usd',
          'generation_tokens_json',
          'refunded_at',
        ]) {
          delete safeFields[col];
        }
        if (Object.keys(safeFields).length > 0) {
          await supabaseAdmin.from('report_orders').update(safeFields).eq('id', orderId);
        }
      }
    },

    async tryMarkRefunded(orderId, reason, refundedAtIso) {
      // Atomic conditional update: ONLY transitions when refunded_at IS NULL!
      const res = await supabaseAdmin
        .from('report_orders')
        .update({
          status: 'failed',
          progress_step: 'Failed — credits refunded automatically',
          error_message: reason,
          refunded_at: refundedAtIso,
          lease_owner: null,
          lease_expires_at: null,
        })
        .eq('id', orderId)
        .is('refunded_at', null)
        .select('id')
        .maybeSingle();

      if (res.error) {
        if (isMissingColumnError(res.error)) {
          // Legacy pre-047 fallback: mark failed only if not already failed
          const legacyRes = await supabaseAdmin
            .from('report_orders')
            .update({
              status: 'failed',
              progress_step: 'Failed — credits refunded automatically',
              error_message: reason,
            })
            .eq('id', orderId)
            .neq('status', 'failed')
            .select('id')
            .maybeSingle();
          return Boolean(legacyRes.data?.id);
        }
        return false;
      }
      return Boolean(res.data?.id);
    },

    async refundCredits({ userId, amount, orderId }) {
      await supabaseAdmin.rpc('grant_user_credits', {
        p_user_id: userId,
        p_amount: amount,
        p_tx_type: 'refund',
        p_reference_id: orderId,
        p_description: 'Automatic refund: Research report synthesis failed',
      });
    },

    async claimOrderLease(orderId, workerId, leaseSeconds) {
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const leaseExpiresIso = new Date(nowMs + Math.max(30, leaseSeconds) * 1000).toISOString();

      let orderSelectColumns = REPORT_ORDER_COLUMNS_P2;
      let curRes = await supabaseAdmin
        .from('report_orders')
        .select(orderSelectColumns)
        .eq('id', orderId)
        .maybeSingle();

      if (curRes.error && isMissingColumnError(curRes.error)) {
        orderSelectColumns = REPORT_ORDER_COLUMNS_P2_NO_SNAPSHOT;
        curRes = await supabaseAdmin
          .from('report_orders')
          .select(orderSelectColumns)
          .eq('id', orderId)
          .maybeSingle();
      }

      if (curRes.error) {
        if (isMissingColumnError(curRes.error)) {
          const fallback = await supabaseAdmin
            .from('report_orders')
            .select(REPORT_ORDER_COLUMNS)
            .eq('id', orderId)
            .maybeSingle();
          const row = fallback.data as unknown as ReportOrderRecord | null;
          if (!row || (row.status !== 'queued' && row.status !== 'processing')) return null;
          await supabaseAdmin
            .from('report_orders')
            .update({ status: 'processing' })
            .eq('id', orderId)
            .eq('status', row.status);
          return row;
        }
        return null;
      }

      const cur = curRes.data as unknown as ReportOrderRecord | null;
      if (!cur) return null;
      if (cur.status !== 'queued' && cur.status !== 'processing') return null;

      const attempts = Number(cur.attempt_count || 0);
      const maxAttempts = Math.max(1, Number(cur.max_attempts || 3));
      if (attempts >= maxAttempts) return null;

      const leaseActive =
        cur.lease_expires_at && Number.isFinite(Date.parse(cur.lease_expires_at))
          ? Date.parse(cur.lease_expires_at) > nowMs
          : false;
      if (leaseActive && cur.lease_owner && cur.lease_owner !== workerId) {
        return null;
      }

      // Atomic CAS guard on status + attempt_count + expired/empty lease
      let updateQuery = supabaseAdmin
        .from('report_orders')
        .update({
          status: 'processing',
          lease_owner: workerId,
          lease_expires_at: leaseExpiresIso,
          last_heartbeat_at: nowIso,
          attempt_count: attempts + 1,
        })
        .eq('id', orderId)
        .eq('status', cur.status)
        .eq('attempt_count', attempts);

      if (cur.lease_expires_at) {
        updateQuery = updateQuery.lt('lease_expires_at', nowIso);
      } else {
        updateQuery = updateQuery.is('lease_expires_at', null);
      }

      const claimRes = await updateQuery.select(orderSelectColumns).maybeSingle();
      if (claimRes.error || !claimRes.data) return null;
      return claimRes.data as unknown as ReportOrderRecord;
    },

    async heartbeatOrderLease(orderId, workerId, leaseSeconds) {
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const leaseExpiresIso = new Date(nowMs + Math.max(30, leaseSeconds) * 1000).toISOString();
      const res = await supabaseAdmin
        .from('report_orders')
        .update({
          lease_expires_at: leaseExpiresIso,
          last_heartbeat_at: nowIso,
        })
        .eq('id', orderId)
        .eq('lease_owner', workerId)
        .select('id')
        .maybeSingle();
      if (res.error) return false;
      return Boolean(res.data?.id);
    },

    async listExpiredLeaseOrders(nowIso, limit = 25) {
      const res = await supabaseAdmin
        .from('report_orders')
        .select(REPORT_ORDER_COLUMNS_P2)
        .in('status', ['queued', 'processing'])
        .lt('lease_expires_at', nowIso)
        .order('lease_expires_at', { ascending: true })
        .limit(limit);
      if (res.error && isMissingColumnError(res.error)) {
        const fallbackRes = await supabaseAdmin
          .from('report_orders')
          .select(REPORT_ORDER_COLUMNS_P2_NO_SNAPSHOT)
          .in('status', ['queued', 'processing'])
          .lt('lease_expires_at', nowIso)
          .order('lease_expires_at', { ascending: true })
          .limit(limit);
        if (fallbackRes.error || !fallbackRes.data) return [];
        return fallbackRes.data as unknown as ReportOrderRecord[];
      }
      if (res.error || !res.data) return [];
      return res.data as unknown as ReportOrderRecord[];
    },

    async requeueOrder(orderId, nextStep) {
      const res = await supabaseAdmin
        .from('report_orders')
        .update({
          status: 'queued',
          progress_step: nextStep,
          lease_owner: null,
          lease_expires_at: null,
        })
        .eq('id', orderId)
        .in('status', ['queued', 'processing'])
        .select('id')
        .maybeSingle();
      if (res.error) return false;
      return Boolean(res.data?.id);
    },

    getToolkitRepository(profile) {
      return createSupabaseToolkitRepository(profile);
    },

    async loadReportMarkdownSheet({ profile, userId, mode, sheetMode, domain, includesTemporal, targetDateIso }) {
      if (mode !== 'vedic') return null;
      const desiredMode: MarkdownRenderMode = sheetMode || (domain ? 'domain' : 'full');
      const bundle = await loadConsultationMarkdownBundle({
        profileId: profile.id,
        userId,
        freshnessExpectation: {
          profileUpdatedAt: profile.updated_at ?? null,
          analyticalUpdatedAt: profile.analytical_updated_at ?? null,
        },
        mode: desiredMode,
        domain: domain ?? undefined,
        targetDateIso,
        houseFrame: 'whole_sign',
        includeTemporal: includesTemporal !== false,
        profileLabel: profile.short_name || profile.name,
      });
      if (!bundle?.combinedMarkdown) return null;
      return {
        mode: bundle.mode,
        domain: bundle.domain,
        markdown: bundle.combinedMarkdown,
        natalMarkdown: bundle.natalMarkdown,
        temporalMarkdown: bundle.temporalMarkdown,
        bundleHash: bundle.header?.natalCacheIdentityHash ?? null,
        bundleVersion: bundle.header?.engineBundleVersion ?? null,
        includesTemporal: bundle.includesTemporal,
      };
    },

    getGlobalSettings() {
      return getInstantClarityGlobalSettings();
    },

    resolveMasterPrompt(slug) {
      return resolveMasterPromptFromDb(slug);
    },

    async getTransitsText(mode) {
      if (!isAstrologyApiConfigured()) return '';
      try {
        const gochar = await getOrFetchDailyTransits();
        return mode === 'western' ? gochar.westernTransitsText || '' : gochar.transitsText || '';
      } catch {
        return '';
      }
    },

    async getRuntimeConfig() {
      const runtime = await getResolvedOpenRouterRuntime();
      return {
        consultationModel: runtime.consultationModel || getConsultationModel(),
        reportPassMaxTokens: runtime.tokenLimits.report_pass,
      };
    },

    async resolveRecipe(slug) {
      return await getActiveRecipeBySlug(slug);
    },

    async resolvePromptBodies(slugs) {
      const { bodies } = await resolvePromptModules(slugs);
      return bodies;
    },

    async completeLlmPass({
      model,
      maxTokens,
      system,
      prompt,
      temperature,
      reasoningEffort,
      disableReasoning,
      jsonMode,
    }) {
      const completion = await createOpenRouterCompletion({
        model,
        maxTokens,
        system,
        messages: [{ role: 'user', content: prompt }],
        temperature: temperature ?? (jsonMode ? 0.1 : 0.4),
        reasoningEffort,
        disableReasoning,
        jsonMode,
      });
      return completion.text.trim();
    },

    async completeLlmPassWithUsage({
      model,
      maxTokens,
      system,
      prompt,
      temperature,
      reasoningEffort,
      disableReasoning,
      jsonMode,
    }) {
      const completion = await createOpenRouterCompletion({
        model,
        maxTokens,
        system,
        messages: [{ role: 'user', content: prompt }],
        temperature: temperature ?? (jsonMode ? 0.1 : 0.4),
        reasoningEffort,
        disableReasoning,
        jsonMode,
      });
      return {
        text: completion.text.trim(),
        promptTokens: completion.usage.promptTokens,
        completionTokens: completion.usage.completionTokens,
        totalTokens: completion.usage.totalTokens,
        costUsd: completion.usage.actualCostUsd,
      };
    },

    async generateFollowups({ userQuestion, assistantAnswer, languageSlug }) {
      return await generateFollowUpQuestions({
        userQuestion,
        assistantAnswer,
        modeSlug: 'general',
        languageSlug,
        hasProfile: true,
      });
    },

    async buildAndUploadPdf({
      orderId,
      userId,
      reportTitle,
      category,
      profileName,
      birthSummary,
      finalMarkdown,
    }) {
      const { generateReportPdfBuffer } = await import('../services/pdfGenerator');
      const pdfBuffer = await generateReportPdfBuffer({
        orderId,
        reportTitle,
        category,
        profileName,
        birthSummary,
        generatedAt: new Date().toISOString(),
        finalMarkdown,
      });
      const storagePath = `${userId}/${orderId}.pdf`;
      await supabaseAdmin.storage.createBucket('reports', { public: false }).catch(() => null);
      const { error: uploadErr } = await supabaseAdmin.storage
        .from('reports')
        .upload(storagePath, pdfBuffer, {
          contentType: 'application/pdf',
          upsert: true,
        });
      if (uploadErr) {
        throw new Error(uploadErr.message || 'Failed to upload generated PDF to storage');
      }
    },

    scheduleBackgroundTask,

    async findExistingFollowupConversation({ userId, orderId, linkedConversationId }) {
      const candidateLinkedId =
        typeof linkedConversationId === 'string' && linkedConversationId.trim()
          ? linkedConversationId.trim()
          : null;
      if (candidateLinkedId) {
        const linkedRes = await supabaseAdmin
          .from('conversations')
          .select('id')
          .eq('id', candidateLinkedId)
          .eq('user_id', userId)
          .maybeSingle();
        if (!linkedRes.error && linkedRes.data?.id) {
          return String(linkedRes.data.id);
        }
      }

      const existingRes = await supabaseAdmin
        .from('conversations')
        .select('id')
        .eq('user_id', userId)
        .eq('linked_report_id', orderId)
        .eq('mode_type', 'report_followup')
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (!existingRes.error && existingRes.data?.id) {
        return String(existingRes.data.id);
      }
      return null;
    },

    async createReportFollowupConversation({
      userId,
      profileId,
      orderId,
      title,
      introMarkdown,
      wordCount,
      expertUsed,
      languageUsed,
      followups,
      suggestionsPayload,
    }) {
      const selectOldestLinkedFollowup = async (): Promise<string | null> => {
        const res = await supabaseAdmin
          .from('conversations')
          .select('id')
          .eq('user_id', userId)
          .eq('linked_report_id', orderId)
          .eq('mode_type', 'report_followup')
          .order('created_at', { ascending: true })
          .limit(1)
          .maybeSingle();
        return !res.error && res.data?.id ? String(res.data.id) : null;
      };

      // Idempotency guard: reuse existing linked report_followup conversation before inserting
      const existingId = await selectOldestLinkedFollowup();
      if (existingId) {
        return existingId;
      }

      const { data: convo, error: insertErr } = await supabaseAdmin
        .from('conversations')
        .insert({
          user_id: userId,
          profile_id: profileId,
          linked_report_id: orderId,
          title,
          mode_type: 'report_followup',
          use_full_profile_memory: true,
          total_word_count: wordCount,
        })
        .select('id')
        .single();

      if (insertErr) {
        const errCode = String((insertErr as { code?: string }).code || '');
        const errMsg = String(insertErr.message || '');
        if (errCode === '23505' || /duplicate|unique/i.test(errMsg)) {
          // Concurrent insert won the unique constraint — return winning conversation without duplicating seed message
          return await selectOldestLinkedFollowup();
        }
        logger.warn('[reportWorker] Failed to insert report_followup conversation', {
          orderId,
          code: errCode,
          message: errMsg,
        });
        return null;
      }

      if (!convo?.id) return null;

      const baseMsg = {
        conversation_id: convo.id,
        role: 'assistant',
        content: introMarkdown,
        word_count: wordCount,
        expert_used: expertUsed,
        mode_used: 'general',
        output_format_used: 'detailed',
        language_used: languageUsed,
        followups_json: followups,
      };

      const withSug = await supabaseAdmin.from('messages').insert({
        ...baseMsg,
        suggestions_json: suggestionsPayload,
      });

      if (withSug.error) {
        await supabaseAdmin.from('messages').insert(baseMsg);
      }

      return String(convo.id);
    },

    async sendReadyEmail({ to, name, reportTitle, profileName, appUrl }) {
      const { sendReportReadyEmail } = await import('../services/email');
      void sendReportReadyEmail({ to, name, reportTitle, profileName, appUrl });
    },

    async saveOrderTrace(trace) {
      try {
        const { error } = await supabaseAdmin.from('report_order_traces').insert({
          report_order_id: trace.orderId,
          user_id: trace.userId,
          schema_version: trace.schemaVersion,
          final_status: trace.finalStatus,
          error_code: trace.errorCode,
          trace_json: trace,
          retention_expires_at: trace.retentionExpiresAt,
          captured_at: trace.capturedAt,
        });
        if (error) {
          logger.warn('[reportWorker] Failed to persist report_order_traces row (non-fatal)', {
            orderId: trace.orderId,
            code: error.code,
            message: error.message,
          });
        }
      } catch (err) {
        logger.warn('[reportWorker] Unexpected error persisting report_order_traces row (non-fatal)', {
          orderId: trace.orderId,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    },
  };
}

/**
 * Claims a durable DB-backed lease on a report order (exported for workers/recovery tests).
 */
export async function claimReportOrderLeaseWithDeps(
  orderId: string,
  workerId: string,
  leaseSeconds: number,
  deps: Pick<ReportWorkerPersistenceAdapter, 'claimOrderLease' | 'getOrder'>
): Promise<ReportOrderRecord | null> {
  if (deps.claimOrderLease) {
    return deps.claimOrderLease(orderId, workerId, leaseSeconds);
  }
  return deps.getOrder(orderId);
}

export async function claimReportOrderLease(
  orderId: string,
  workerId = makeWorkerId(),
  leaseSeconds = DEFAULT_REPORT_LEASE_SECONDS
): Promise<ReportOrderRecord | null> {
  if (!getSupabaseAdmin()) return null;
  const deps = createDefaultSupabasePersistenceAdapter();
  return claimReportOrderLeaseWithDeps(orderId, workerId, leaseSeconds, deps);
}

/**
 * Scans expired leases:
 *  - Re-enqueues orders when `attempt_count < max_attempts`
 *  - Terminally fails + performs idempotent atomic refund (`refunded_at IS NULL`) when exhausted
 */
export async function recoverStaleReportOrdersWithDeps(
  deps: ReportWorkerPersistenceAdapter,
  options?: {
    nowIso?: string;
    limit?: number;
    onRequeue?: (order: ReportOrderRecord) => void;
  }
): Promise<{
  scanned: number;
  requeued: string[];
  refunded: string[];
  alreadyFinalized: string[];
}> {
  const nowIso = options?.nowIso || new Date().toISOString();
  const requeued: string[] = [];
  const refunded: string[] = [];
  const alreadyFinalized: string[] = [];

  if (!deps.listExpiredLeaseOrders) {
    return { scanned: 0, requeued, refunded, alreadyFinalized };
  }

  const staleOrders = await deps.listExpiredLeaseOrders(nowIso, options?.limit ?? 25);
  for (const order of staleOrders) {
    const attempts = Number(order.attempt_count || 0);
    const maxAttempts = Math.max(1, Number(order.max_attempts || 3));

    if (attempts < maxAttempts && deps.requeueOrder) {
      const ok = await deps.requeueOrder(
        order.id,
        `Re-queued after expired worker lease (attempt ${attempts}/${maxAttempts})`
      );
      if (ok) {
        requeued.push(order.id);
        options?.onRequeue?.(order);
      } else {
        alreadyFinalized.push(order.id);
      }
      continue;
    }

    const reason = `Report synthesis stopped after ${attempts}/${maxAttempts} attempts (expired worker lease). Credits refunded automatically.`;
    const marked = deps.tryMarkRefunded
      ? await deps.tryMarkRefunded(order.id, reason, nowIso)
      : !order.refunded_at;

    if (!marked) {
      alreadyFinalized.push(order.id);
      continue;
    }

    if (!deps.tryMarkRefunded) {
      await deps.updateOrder(order.id, {
        status: 'failed',
        progress_step: 'Failed — credits refunded automatically',
        error_message: reason,
        refunded_at: nowIso,
        lease_owner: null,
        lease_expires_at: null,
      });
    }

    if (order.credits_charged > 0) {
      await deps.refundCredits({
        userId: order.user_id,
        amount: order.credits_charged,
        orderId: order.id,
      });
    }
    refunded.push(order.id);
  }

  return {
    scanned: staleOrders.length,
    requeued,
    refunded,
    alreadyFinalized,
  };
}

export async function recoverStaleReportOrders(options?: {
  limit?: number;
  autoEnqueue?: boolean;
}): Promise<{
  scanned: number;
  requeued: string[];
  refunded: string[];
  alreadyFinalized: string[];
}> {
  if (!getSupabaseAdmin()) {
    return { scanned: 0, requeued: [], refunded: [], alreadyFinalized: [] };
  }
  const deps = createDefaultSupabasePersistenceAdapter();
  return recoverStaleReportOrdersWithDeps(deps, {
    limit: options?.limit ?? 25,
    onRequeue: options?.autoEnqueue
      ? (order) => {
          const mode: 'vedic' | 'western' =
            order.astrology_mode === 'western' ? 'western' : 'vedic';
          enqueueReportOrder(order.id, undefined, mode);
        }
      : undefined,
  });
}

/**
 * Starts a lightweight periodic recovery check in Node/Express startup.
 * Uses `.unref()` so it never blocks graceful shutdown.
 */
export function startReportRecoveryInterval(
  intervalMs = DEFAULT_REPORT_RECOVERY_INTERVAL_MS
): void {
  if (recoveryIntervalHandle) return;
  // Run one safe recovery sweep shortly after startup (non-blocking)
  void recoverStaleReportOrders({ limit: 20, autoEnqueue: true }).catch((err) => {
    logger.warn('[reportWorker] Initial stale-lease recovery sweep failed', { error: err });
  });
  recoveryIntervalHandle = setInterval(() => {
    void recoverStaleReportOrders({ limit: 20, autoEnqueue: true }).catch((err) => {
      logger.warn('[reportWorker] Periodic stale-lease recovery sweep failed', { error: err });
    });
  }, Math.max(60_000, intervalMs));
  if (typeof recoveryIntervalHandle.unref === 'function') {
    recoveryIntervalHandle.unref();
  }
}

function accumulateTokenUsage(
  totals: ReportTokenUsageTotals,
  costRef: { usd: number | null },
  out: ReportLlmCompletionOutput,
  kind: 'synthesis' | 'verify'
): void {
  const pt = Number.isFinite(out.promptTokens) ? Math.max(0, Math.round(out.promptTokens!)) : 0;
  const ct = Number.isFinite(out.completionTokens) ? Math.max(0, Math.round(out.completionTokens!)) : 0;
  const tt = Number.isFinite(out.totalTokens) ? Math.max(0, Math.round(out.totalTokens!)) : pt + ct;
  totals.promptTokens += pt;
  totals.completionTokens += ct;
  totals.totalTokens += tt;
  if (kind === 'synthesis') totals.synthesisPasses += 1;
  else totals.verificationCalls += 1;
  if (typeof out.costUsd === 'number' && Number.isFinite(out.costUsd)) {
    costRef.usd = Number(((costRef.usd ?? 0) + out.costUsd).toFixed(6));
  }
}

function formatIntakeAnswersForPrompt(answers: Record<string, unknown> | null | undefined): string {
  if (!answers || typeof answers !== 'object') return '';
  const entries = Object.entries(answers).filter(
    ([k, v]) => !k.startsWith('_') && v !== undefined && v !== null && String(v).trim() !== ''
  );
  if (entries.length === 0) return '';
  return [
    'STRUCTURED INTAKE CONTEXT:',
    ...entries.map(([k, v]) => `- ${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`),
  ].join('\n');
}

function mapInstantClarityReasoningToOpenRouter(
  effort: InstantClarityReasoningEffort | null | undefined
): { reasoningEffort?: OpenRouterReasoningEffort; disableReasoning?: boolean } {
  if (!effort || effort === 'none') {
    return { disableReasoning: true };
  }
  return { reasoningEffort: effort, disableReasoning: false };
}

function emptyMissingPromptRecordLocal(slug: string | null): ResolvedMasterPromptRecord {
  return {
    status: 'missing',
    slug,
    category: null,
    displayName: null,
    version: null,
    updatedAt: null,
    modelId: null,
    promptBody: null,
    charCount: 0,
    contentHash: null,
    source: 'missing',
  };
}

function applyOrderProfileSnapshot(
  liveProfile: ReportProfileRecord,
  snapshot: OrderProfileSnapshot | null | undefined
): ReportProfileRecord {
  if (!snapshot || typeof snapshot !== 'object') return liveProfile;
  return {
    ...liveProfile,
    name: snapshot.name?.trim() || liveProfile.name,
    birth_date: snapshot.birthDate?.trim() || liveProfile.birth_date,
    birth_time: snapshot.birthTime?.trim() || liveProfile.birth_time,
    birth_city: snapshot.birthCity?.trim() || liveProfile.birth_city,
    birth_state:
      snapshot.birthState !== undefined ? snapshot.birthState : liveProfile.birth_state ?? null,
    birth_country: snapshot.birthCountry?.trim() || liveProfile.birth_country,
    latitude:
      snapshot.latitude !== undefined && snapshot.latitude !== null
        ? snapshot.latitude
        : liveProfile.latitude ?? null,
    longitude:
      snapshot.longitude !== undefined && snapshot.longitude !== null
        ? snapshot.longitude
        : liveProfile.longitude ?? null,
    timezone_offset:
      snapshot.timezoneOffset !== undefined && snapshot.timezoneOffset !== null
        ? snapshot.timezoneOffset
        : liveProfile.timezone_offset ?? null,
  };
}

function toTraceProfileSnapshot(profile: ReportProfileRecord): ReportOrderTraceProfileSnapshot {
  return {
    id: profile.id,
    name: profile.name,
    shortName: profile.short_name ?? null,
    birthDate: profile.birth_date,
    birthTime: profile.birth_time,
    birthCity: profile.birth_city,
    birthState: profile.birth_state ?? null,
    birthCountry: profile.birth_country,
    latitude: profile.latitude ?? null,
    longitude: profile.longitude ?? null,
    timezoneOffset: profile.timezone_offset ?? null,
    updatedAt: profile.updated_at ?? null,
    analyticalUpdatedAt: profile.analytical_updated_at ?? null,
  };
}

/**
 * Concurrency-safe, idempotent helper for linking a completed report order to its
 * single primary `report_followup` conversation without creating duplicate threads
 * or duplicate seed messages on worker retry.
 */
export async function ensureReportFollowupConversationWithDeps(params: {
  orderId: string;
  userId: string;
  profileId: string;
  existingLinkedConversationId?: string | null;
  title: string;
  introMarkdown: string;
  wordCount: number;
  expertUsed: string;
  languageUsed: string;
  userQuestionForFollowups: string;
  assistantAnswerExcerpt: string;
  buildSuggestionsPayload: (followups: string[]) => Record<string, unknown>;
  deps: Pick<
    ReportWorkerPersistenceAdapter,
    'findExistingFollowupConversation' | 'generateFollowups' | 'createReportFollowupConversation'
  >;
}): Promise<{ conversationId: string | null; reused: boolean }> {
  const existingOnOrder =
    typeof params.existingLinkedConversationId === 'string' &&
    params.existingLinkedConversationId.trim()
      ? params.existingLinkedConversationId.trim()
      : null;

  if (params.deps.findExistingFollowupConversation) {
    const foundId = await params.deps.findExistingFollowupConversation({
      userId: params.userId,
      orderId: params.orderId,
      linkedConversationId: existingOnOrder,
    });
    if (foundId) {
      return { conversationId: foundId, reused: true };
    }
  } else if (existingOnOrder) {
    return { conversationId: existingOnOrder, reused: true };
  }

  const followups = await params.deps.generateFollowups({
    userQuestion: params.userQuestionForFollowups,
    assistantAnswer: params.assistantAnswerExcerpt,
    languageSlug: params.languageUsed,
  });

  const conversationId = await params.deps.createReportFollowupConversation({
    userId: params.userId,
    profileId: params.profileId,
    orderId: params.orderId,
    title: params.title,
    introMarkdown: params.introMarkdown,
    wordCount: params.wordCount,
    expertUsed: params.expertUsed,
    languageUsed: params.languageUsed,
    followups,
    suggestionsPayload: params.buildSuggestionsPayload(followups),
  });

  return { conversationId, reused: false };
}

export async function processReportOrderWithDeps(
  orderId: string,
  deps: ReportWorkerPersistenceAdapter,
  appOrigin?: string,
  passedMode?: 'vedic' | 'western',
  options?: {
    workerId?: string;
    leaseSeconds?: number;
  }
): Promise<{
  ok: boolean;
  dossier?: ReportAnalyticalDossierContext;
  verification?: VerificationJson;
  reportSummaryCapsule?: string;
  pdfStatus?: 'pending' | 'generating' | 'ready' | 'failed';
  mandate?: BuiltInvestigativeMandate['structured'];
  effectiveConfig?: EffectiveInstantClarityConfig;
  vedicAdaptiveCiPromptMeta?: Pick<
    AdaptiveCiBuiltPrompt,
    'components' | 'inspectorSections' | 'totalChars' | 'totalApproxTokens'
  > | null;
  trace?: ReportOrderTrace;
  errorCode?: string | null;
  error?: string;
}> {
  const runStartedMs = Date.now();
  const workerId = options?.workerId || makeWorkerId();
  const leaseSeconds = options?.leaseSeconds ?? DEFAULT_REPORT_LEASE_SECONDS;

  // Claim durable DB-backed lease when adapter supports leasing
  const order = deps.claimOrderLease
    ? await deps.claimOrderLease(orderId, workerId, leaseSeconds)
    : await deps.getOrder(orderId);

  if (!order || order.status === 'completed' || order.status === 'failed') {
    return { ok: false, error: 'Order already finalized, lease held, or missing' };
  }

  const mode: 'vedic' | 'western' =
    order.astrology_mode === 'western' || passedMode === 'western' ? 'western' : 'vedic';
  const modeLabel = mode === 'western' ? 'Western' : 'Vedic';

  // Idempotent atomic failure refund guard (`refunded_at IS NULL`)
  const refundOrderOnFailure = async (reason: string) => {
    const refundedAtIso = new Date().toISOString();
    let shouldRefund = false;
    if (deps.tryMarkRefunded) {
      shouldRefund = await deps.tryMarkRefunded(orderId, reason, refundedAtIso);
    } else if (!order.refunded_at) {
      shouldRefund = true;
      await deps.updateOrder(orderId, {
        status: 'failed',
        progress_step: 'Failed — credits refunded automatically',
        error_message: reason,
        refunded_at: refundedAtIso,
        lease_owner: null,
        lease_expires_at: null,
      });
    }

    if (shouldRefund && order.credits_charged > 0) {
      await deps.refundCredits({
        userId: order.user_id,
        amount: order.credits_charged,
        orderId,
      });
    }
  };

  if (!(await deps.isLlmConfigured())) {
    const reason = 'OPENROUTER_API_KEY is not configured on the server.';
    await refundOrderOnFailure(reason);
    return { ok: false, error: reason };
  }

  const invokeLlm = async (params: ReportLlmPassParams): Promise<ReportLlmCompletionOutput> => {
    const startedMs = Date.now();
    if (deps.completeLlmPassWithUsage) {
      const out = await deps.completeLlmPassWithUsage(params);
      return {
        ...out,
        model: out.model ?? params.model,
        durationMs: out.durationMs ?? Math.max(0, Date.now() - startedMs),
      };
    }
    const text = await deps.completeLlmPass(params);
    return {
      text,
      model: params.model,
      durationMs: Math.max(0, Date.now() - startedMs),
    };
  };

  const renewLease = async () => {
    if (deps.heartbeatOrderLease) {
      await deps.heartbeatOrderLease(orderId, workerId, leaseSeconds).catch(() => false);
    }
  };

  try {
    const [liveProfile, livePartnerProfile, catalogItem, userRow] = await Promise.all([
      deps.getProfile(order.profile_id),
      order.partner_profile_id ? deps.getProfile(order.partner_profile_id) : Promise.resolve(null),
      deps.getCatalogItem(order.report_catalog_id),
      deps.getUser(order.user_id),
    ]);

    if (!liveProfile || !liveProfile.is_activated || (!liveProfile.chart_json && !liveProfile.chart_text_context)) {
      const reason = 'Target birth profile is missing or not yet activated.';
      await refundOrderOnFailure(reason);
      return { ok: false, error: reason };
    }

    if (order.partner_profile_id) {
      if (!livePartnerProfile || !livePartnerProfile.is_activated || (!livePartnerProfile.chart_json && !livePartnerProfile.chart_text_context)) {
        const reason = 'Partner birth profile for synastry is missing or not yet activated.';
        await refundOrderOnFailure(reason);
        return { ok: false, error: reason };
      }
    }

    // Prefer immutable checkout snapshots over mutable live profile identity fields
    const profile = applyOrderProfileSnapshot(liveProfile, order.profile_snapshot_json);
    const partnerProfile = livePartnerProfile
      ? applyOrderProfileSnapshot(livePartnerProfile, order.partner_profile_snapshot_json)
      : null;

    if (!catalogItem) {
      const reason = 'Report template not found in catalog.';
      await refundOrderOnFailure(reason);
      return { ok: false, error: reason };
    }

    const ciConfig =
      catalogItem.ci_config_json && typeof catalogItem.ci_config_json === 'object'
        ? catalogItem.ci_config_json
        : null;
    const deliverables: ConsultationDeliverable[] = Array.isArray(catalogItem.deliverables_json)
      ? catalogItem.deliverables_json
      : [];

    // Resolve Global Instant Clarity Settings + Effective Per-Product Config
    const globalSettings = deps.getGlobalSettings
      ? await deps.getGlobalSettings()
      : await getInstantClarityGlobalSettings();
    const { effective: effectiveConfig, sources: effectiveConfigSources } =
      resolveEffectiveInstantClarityConfig(globalSettings, ciConfig, {
        legacyModelId: catalogItem.model_id,
      });

    const effectiveCiConfig: Partial<ConsultationCiConfig> = {
      ...(ciConfig || {}),
      sheetMode: effectiveConfig.sheetMode,
      includeTemporal: effectiveConfig.includeTemporal,
    };

    // Shared Analytical Toolkit + Migration 044 Assembly (Chart A — Primary)
    const toolkitRepo = deps.getToolkitRepository(profile);
    const dossier = await buildReportAnalyticalDossierContext({
      profile,
      actorUserId: order.user_id,
      reportName: catalogItem.name,
      reportCategory: catalogItem.category,
      mode,
      toolkitRepo,
      ciConfig: effectiveCiConfig,
      loadReportMarkdownSheet: deps.loadReportMarkdownSheet,
    });

    // Dual-chart synastry: load Chart B evidence with strict separation
    let partnerDossier: ReportAnalyticalDossierContext | null = null;
    if (partnerProfile) {
      const partnerToolkitRepo = deps.getToolkitRepository(partnerProfile);
      partnerDossier = await buildReportAnalyticalDossierContext({
        profile: partnerProfile,
        actorUserId: order.user_id,
        reportName: `${catalogItem.name} (Chart B)`,
        reportCategory: catalogItem.category,
        mode,
        toolkitRepo: partnerToolkitRepo,
        ciConfig: effectiveCiConfig,
        loadReportMarkdownSheet: deps.loadReportMarkdownSheet,
      });
    }

    const combinedEvidenceBrief = partnerDossier
      ? `=== CHART A (PRIMARY PROFILE: ${profile.name}) ===\n${dossier.structuredEvidenceBriefMarkdown}\n\n=== CHART B (PARTNER PROFILE: ${partnerProfile!.name}) ===\n${partnerDossier.structuredEvidenceBriefMarkdown}\n\nSTRICT SEPARATION RULE: Never mix placements, dashas, houses, or strengths between Chart A and Chart B. Always label Chart A vs Chart B explicitly.`
      : dossier.structuredEvidenceBriefMarkdown;

    const deliverablesDirective = formatDeliverablesDirectiveBlock(deliverables);
    const intakeContextBlock = formatIntakeAnswersForPrompt(order.intake_answers_json);
    const transitsText = await deps.getTransitsText(mode);
    const runtime = await deps.getRuntimeConfig();
    const languagePref = userRow?.default_language || 'English';
    const targetDateIso = new Date().toISOString().slice(0, 10);

    const baseModel =
      effectiveConfig.generation.modelId?.trim() || runtime.consultationModel;
    const primaryMaxTokens =
      effectiveConfig.generation.maxOutputTokens || runtime.reportPassMaxTokens;
    const primaryTemperature = effectiveConfig.generation.temperature;
    const primaryReasoning = mapInstantClarityReasoningToOpenRouter(
      effectiveConfig.generation.reasoningEffort
    );
    const verifyModel = effectiveConfig.verification.modelId?.trim() || baseModel;
    const verifyTemperature = effectiveConfig.verification.temperature;
    const verifyReasoning = mapInstantClarityReasoningToOpenRouter(
      effectiveConfig.verification.reasoningEffort
    );
    const verifyMaxTokens =
      effectiveConfig.verification.maxOutputTokens || runtime.reportPassMaxTokens;
    const autoCorrectModel = effectiveConfig.autoCorrect.modelId?.trim() || baseModel;
    const autoCorrectTemperature = effectiveConfig.autoCorrect.temperature;
    const autoCorrectReasoning = mapInstantClarityReasoningToOpenRouter(
      effectiveConfig.autoCorrect.reasoningEffort
    );
    const autoCorrectMaxTokens =
      effectiveConfig.autoCorrect.maxOutputTokens || runtime.reportPassMaxTokens;

    // Deterministic unified Investigative Mandate (shared with Phase 3 verifier & Inspector)
    const builtMandate = buildInvestigativeMandate({
      reportTitle: catalogItem.name,
      reportCategory: catalogItem.category,
      astrologyMode: mode,
      customerQuestion: catalogItem.customer_question,
      deliverables,
      investigativeInstructions: effectiveConfig.investigativeInstructions,
      intakeAnswers: order.intake_answers_json,
      userQuestions: order.user_questions,
      customQuestionText: order.custom_question_text,
      targetReportLengthWords: effectiveConfig.generation.targetReportLengthWords,
      maxOutputTokens: primaryMaxTokens,
      language: languagePref,
      isSynastry: Boolean(partnerProfile),
    });

    // Strict Tradition Isolation:
    // ONLY mode === 'vedic' resolves aci_* / global Vedic master prompts and calls buildAdaptiveCiSystemPrompt().
    // mode === 'western' stays 100% isolated on its existing path with zero Vedic prompts or 044 sheets.
    const resolvePromptFn = deps.resolveMasterPrompt
      ? (slug: string | null | undefined) => deps.resolveMasterPrompt!(slug)
      : (slug: string | null | undefined) => resolveMasterPromptFromDb(slug);

    const [verifyPromptRecord, autoCorrectPromptRecord] = await Promise.all([
      effectiveConfig.verification.promptSlug
        ? resolvePromptFn(effectiveConfig.verification.promptSlug)
        : Promise.resolve(null),
      effectiveConfig.autoCorrect.promptSlug
        ? resolvePromptFn(effectiveConfig.autoCorrect.promptSlug)
        : Promise.resolve(null),
    ]);

    let vedicAdaptiveCiPrompt: AdaptiveCiBuiltPrompt | null = null;
    let reportDirectiveText = '';
    const capturedPromptComponents: ReportOrderTracePromptComponent[] = [];
    const capturedReportOnlyModifiers: Array<{ slug: string; body: string; charCount: number }> = [];
    const capturedPrimaryStages: ReportOrderTraceStage[] = [];
    let lastAssembledSystemPrompt = '';
    let lastAssembledUserPrompt = '';
    const tokenTotals: ReportTokenUsageTotals = {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      synthesisPasses: 0,
      verificationCalls: 0,
    };
    const costRef: { usd: number | null } = { usd: null };

    const buildAndPersistOrderTrace = async (traceInput: {
      finalStatus: 'completed' | 'failed';
      errorCode: string | null;
      errorMessage: string | null;
      verificationStages: ReportOrderTraceStage[];
      overflowLogs: ReportOrderTrace['evidencePayload']['overflowLog'];
      initialDeterministic: DeterministicVerificationResult | null;
      finalDeterministic: DeterministicVerificationResult | null;
      defectsFound: VerificationDefect[];
      remainingDefects: VerificationDefect[];
      autoCorrected: boolean;
      autoCorrectPasses: number;
      verifierRan: boolean;
      finalMarkdown: string | null;
      reportSummaryCapsule: string | null;
      legacyPinnedDirectiveText: string | null;
    }): Promise<ReportOrderTrace> => {
      const capturedAt = new Date().toISOString();
      const retentionDays = Math.max(1, Math.round(effectiveConfig.traceRetentionDays || 90));
      const retentionExpiresAt = new Date(Date.now() + retentionDays * 86_400_000).toISOString();
      const natalMd = dossier.natalMarkdown ?? null;
      const temporalMd = effectiveConfig.includeTemporal ? dossier.temporalMarkdown ?? null : null;
      const partnerMd = partnerDossier ? partnerDossier.structuredEvidenceBriefMarkdown : null;

      const rawTrace: ReportOrderTrace = {
        schemaVersion: 'ic_order_trace.1.0',
        orderId,
        userId: order.user_id,
        productId: catalogItem.id,
        productSlug: catalogItem.slug ?? null,
        productName: catalogItem.name,
        astrologyMode: mode,
        capturedAt,
        retentionExpiresAt,
        finalStatus: traceInput.finalStatus,
        errorCode: traceInput.errorCode,
        errorMessage: traceInput.errorMessage,
        investigativeMandate: {
          structured: builtMandate.structured as unknown as Record<string, unknown>,
          text: builtMandate.text,
        },
        profileSnapshots: {
          chartA: toTraceProfileSnapshot(profile),
          chartB: partnerProfile ? toTraceProfileSnapshot(partnerProfile) : null,
        },
        resolvedConfig: {
          globalDefaults: globalSettings,
          productOverrides: ciConfig,
          effective: effectiveConfig,
          sources: effectiveConfigSources,
          runtimeModels: {
            baseModel,
            verifyModel,
            autoCorrectModel,
          },
        },
        promptAssembly: {
          totalChars: vedicAdaptiveCiPrompt
            ? vedicAdaptiveCiPrompt.totalChars
            : lastAssembledSystemPrompt.length + lastAssembledUserPrompt.length,
          totalApproxTokens: vedicAdaptiveCiPrompt
            ? vedicAdaptiveCiPrompt.totalApproxTokens
            : Math.ceil((lastAssembledSystemPrompt.length + lastAssembledUserPrompt.length) / 4),
          assembledSystemPrompt: lastAssembledSystemPrompt,
          assembledUserPrompt: lastAssembledUserPrompt,
          components: capturedPromptComponents,
          reportOnlyModifiers: capturedReportOnlyModifiers,
          legacyPinnedDirectiveText: traceInput.legacyPinnedDirectiveText,
        },
        evidencePayload: {
          sourcePipeline: dossier.sourcePipeline,
          mode,
          domain: dossier.markdownSheetDomain ?? dossier.targetDomain ?? null,
          sheetMode: dossier.markdownSheetMode ?? effectiveConfig.sheetMode ?? null,
          sheetSource: dossier.markdownSheetSource ?? null,
          includeTemporal: effectiveConfig.includeTemporal,
          chartVersion: partnerDossier
            ? `A:${dossier.chartVersion}|B:${partnerDossier.chartVersion}`
            : dossier.chartVersion,
          partnerChartVersion: partnerDossier?.chartVersion ?? null,
          k10Hash: dossier.k10Hash ?? null,
          t08Hash: dossier.t08Hash ?? null,
          partnerK10Hash: partnerDossier?.k10Hash ?? null,
          partnerT08Hash: partnerDossier?.t08Hash ?? null,
          natalChars: natalMd ? natalMd.length : 0,
          temporalChars: temporalMd ? temporalMd.length : 0,
          combinedChars: combinedEvidenceBrief.length,
          combinedMarkdown: combinedEvidenceBrief,
          natalMarkdown: natalMd,
          temporalMarkdown: temporalMd,
          partnerMarkdown: partnerMd,
          transitsText: transitsText || null,
          overflowLog: traceInput.overflowLogs,
        },
        stages: [...capturedPrimaryStages, ...traceInput.verificationStages],
        deterministicFindings: {
          initial: traceInput.initialDeterministic,
          final: traceInput.finalDeterministic,
        },
        defectsFound: traceInput.defectsFound,
        remainingDefects: traceInput.remainingDefects,
        autoCorrected: traceInput.autoCorrected,
        autoCorrectPasses: traceInput.autoCorrectPasses,
        verifierRan: traceInput.verifierRan,
        finalMarkdown: traceInput.finalMarkdown,
        reportSummaryCapsule: traceInput.reportSummaryCapsule,
        metrics: {
          promptTokens: tokenTotals.promptTokens,
          completionTokens: tokenTotals.completionTokens,
          totalTokens: tokenTotals.totalTokens,
          synthesisPasses: tokenTotals.synthesisPasses,
          verificationCalls: tokenTotals.verificationCalls,
          costUsd: costRef.usd,
          totalDurationMs: Math.max(0, Date.now() - runStartedMs),
        },
        privacyMetadata: {
          exportMode: 'full_admin',
          redactedCategories: ['operational_secrets', 'api_keys', 'bearer_tokens', 'jwts'],
          secretRedactionApplied: true,
          containsSensitiveConsultationData: true,
        },
      };

      const scrubbedTrace = scrubReportOrderTraceSecrets(rawTrace, getOperationalSecretValues());
      if (deps.saveOrderTrace) {
        try {
          await deps.saveOrderTrace(scrubbedTrace);
        } catch (traceErr) {
          logger.warn('[reportWorker] saveOrderTrace adapter failed (non-fatal)', {
            orderId,
            error: traceErr instanceof Error ? traceErr.message : String(traceErr),
          });
        }
      }
      return scrubbedTrace;
    };

    if (mode === 'vedic') {
      const [
        masterPrompt,
        generalCartridge,
        comprehensiveConsultationModifier,
        temporalModifier,
        outputFormatPrompt,
        ...specialistCartridges
      ] = await Promise.all([
        resolvePromptFn(effectiveConfig.masterPromptSlug),
        resolvePromptFn(effectiveConfig.generalModifierSlug),
        effectiveConfig.comprehensiveModifierSlug
          ? resolvePromptFn(effectiveConfig.comprehensiveModifierSlug)
          : Promise.resolve(null),
        effectiveConfig.includeTemporal && effectiveConfig.temporalModifierSlug
          ? resolvePromptFn(effectiveConfig.temporalModifierSlug)
          : Promise.resolve(null),
        effectiveConfig.outputFormatSlug
          ? resolvePromptFn(effectiveConfig.outputFormatSlug)
          : Promise.resolve(null),
        ...effectiveConfig.specialistModifiers.map((slug) => resolvePromptFn(slug)),
      ]);

      const reportOnlySlugs = Array.isArray(ciConfig?.reportPromptSlugs)
        ? ciConfig!.reportPromptSlugs.filter(
            (s): s is string => typeof s === 'string' && s.trim().length > 0
          )
        : [];
      if (reportOnlySlugs.length > 0) {
        const bodies = await deps.resolvePromptBodies(reportOnlySlugs);
        for (const s of reportOnlySlugs) {
          const b = bodies[s];
          if (b && b.trim()) {
            capturedReportOnlyModifiers.push({ slug: s, body: b, charCount: b.length });
          }
        }
        reportDirectiveText = capturedReportOnlyModifiers
          .map((item) => item.body)
          .join('\n\n---\n\n');
      }

      const hasAdaptiveMasterOrGeneral =
        (masterPrompt.status === 'found' && Boolean(masterPrompt.promptBody?.trim())) ||
        (generalCartridge.status === 'found' && Boolean(generalCartridge.promptBody?.trim()));

      if (hasAdaptiveMasterOrGeneral) {
        const profileForPrompt: ConsultationProfileRecord = {
          id: profile.id,
          name: profile.name,
          short_name: profile.short_name ?? null,
          is_default: Boolean(profile.is_default),
          birth_date: profile.birth_date,
          birth_time: profile.birth_time,
          birth_city: profile.birth_city,
          birth_state: profile.birth_state ?? null,
          birth_country: profile.birth_country,
          latitude:
            profile.latitude !== null && profile.latitude !== undefined && Number.isFinite(Number(profile.latitude))
              ? Number(profile.latitude)
              : null,
          longitude:
            profile.longitude !== null && profile.longitude !== undefined && Number.isFinite(Number(profile.longitude))
              ? Number(profile.longitude)
              : null,
          timezone_offset:
            profile.timezone_offset !== null &&
            profile.timezone_offset !== undefined &&
            Number.isFinite(Number(profile.timezone_offset))
              ? Number(profile.timezone_offset)
              : null,
          is_activated: Boolean(profile.is_activated),
          updated_at: profile.updated_at ?? null,
          chart_json: (profile.chart_json ?? null) as unknown as ConsultationProfileRecord['chart_json'],
          chart_text_context: profile.chart_text_context ?? null,
          profile_memory_summary: null,
        };

        const partnerSupplementParts: string[] = [];
        if (partnerDossier && partnerProfile) {
          partnerSupplementParts.push(
            `### CHART B — PARTNER PROFILE (STRICTLY SEPARATE FROM CHART A: ${partnerProfile.name})\n${partnerDossier.structuredEvidenceBriefMarkdown}\n\nSTRICT SEPARATION RULE: Never mix placements, dashas, houses, or strengths between Chart A (${profile.name}) and Chart B (${partnerProfile.name}).`
          );
        }

        const effectiveNatalMd =
          dossier.natalMarkdown?.trim() || dossier.structuredEvidenceBriefMarkdown;
        const effectiveTemporalMd = effectiveConfig.includeTemporal
          ? dossier.temporalMarkdown ?? null
          : null;

        const resolvedOutputFormat =
          outputFormatPrompt &&
          outputFormatPrompt.status === 'found' &&
          outputFormatPrompt.promptBody?.trim()
            ? outputFormatPrompt
            : emptyMissingPromptRecordLocal(effectiveConfig.outputFormatSlug);

        vedicAdaptiveCiPrompt = buildAdaptiveCiSystemPrompt({
          adaptiveConfig: {
            ...DEFAULT_ADAPTIVE_CI_CONFIG,
            master_prompt_slug: effectiveConfig.masterPromptSlug,
            general_cartridge_slug: effectiveConfig.generalModifierSlug,
            temporal_modifier_slug: effectiveConfig.temporalModifierSlug,
            default_output_format_slug: effectiveConfig.outputFormatSlug || '',
          },
          masterPrompt,
          generalCartridge,
          temporalModifier:
            temporalModifier && temporalModifier.status === 'found' ? temporalModifier : null,
          specialistCartridges: specialistCartridges.filter(
            (s): s is ResolvedMasterPromptRecord =>
              Boolean(s && s.status === 'found' && s.promptBody?.trim())
          ),
          comprehensiveConsultationModifier:
            comprehensiveConsultationModifier &&
            comprehensiveConsultationModifier.status === 'found'
              ? comprehensiveConsultationModifier
              : null,
          outputFormatPrompt: resolvedOutputFormat,
          outputFormatSource:
            resolvedOutputFormat.status === 'found'
              ? ciConfig?.outputFormatSlug
                ? 'guide_override'
                : 'global_default'
              : 'missing',
          natalMarkdown: effectiveNatalMd,
          natalBundleHash: dossier.natalBundleHash ?? null,
          natalBundleVersion: dossier.natalBundleVersion ?? null,
          temporalMarkdown: effectiveTemporalMd,
          gocharFeedText: transitsText || null,
          partnerSupplementText:
            partnerSupplementParts.length > 0 ? partnerSupplementParts.join('\n\n') : null,
          profile: profileForPrompt,
          languageSlug: languagePref,
          outputSlug: effectiveConfig.outputFormatSlug || 'detailed',
          responseLength: 'detailed',
          toneMode: 'friendly',
          effectiveFluency: 'guided_bridge',
          legacyIntent: effectiveConfig.includeTemporal ? 'TIMING' : 'SOFT_HORIZON',
          targetDateIso,
          turnCount: 1,
        });

        // Capture full verbatim bodies for every resolved prompt/modifier component
        const bodyBySlug = new Map<string, string>();
        const registerRecordBody = (rec: ResolvedMasterPromptRecord | null | undefined) => {
          if (rec && rec.slug && rec.status === 'found' && rec.promptBody) {
            bodyBySlug.set(rec.slug.trim().toLowerCase(), rec.promptBody);
          }
        };
        registerRecordBody(masterPrompt);
        registerRecordBody(generalCartridge);
        registerRecordBody(comprehensiveConsultationModifier);
        registerRecordBody(temporalModifier);
        registerRecordBody(resolvedOutputFormat);
        for (const sc of specialistCartridges) registerRecordBody(sc);

        for (const comp of vedicAdaptiveCiPrompt.components) {
          let body = '';
          if (comp.slug && bodyBySlug.has(comp.slug.trim().toLowerCase())) {
            body = bodyBySlug.get(comp.slug.trim().toLowerCase()) || '';
          } else if (comp.key === 'ci_044_micro_natal') {
            body = effectiveNatalMd || '';
          } else if (comp.key === 'ci_044_temporal_and_gochar') {
            body = [effectiveTemporalMd, transitsText].filter(Boolean).join('\n\n');
          } else if (comp.key === 'aci_partner_supplement' || comp.role === 'partner_evidence') {
            body = partnerSupplementParts.join('\n\n');
          }
          capturedPromptComponents.push({
            order: comp.order,
            source: comp.source,
            key: comp.key,
            label: comp.label,
            slug: comp.slug,
            versionOrHash: comp.versionOrHash,
            role: comp.role,
            charCount: comp.charCount,
            approxTokens: comp.approxTokens,
            body,
          });
        }
      }
    }

    // Legacy directive resolution strictly for Western OR Vedic fallback when no Adaptive CI master/general prompts exist
    let legacyPinnedDirectiveText = '';
    if (!vedicAdaptiveCiPrompt) {
      const pinnedSlugs = Array.from(
        new Set(
          [
            ...(mode === 'vedic' && Array.isArray(ciConfig?.pinnedModifiers)
              ? ciConfig!.pinnedModifiers
              : []),
            ...(Array.isArray(ciConfig?.reportPromptSlugs) ? ciConfig!.reportPromptSlugs : []),
          ].filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        )
      );
      const pinnedPromptBodies =
        pinnedSlugs.length > 0 ? await deps.resolvePromptBodies(pinnedSlugs) : {};
      legacyPinnedDirectiveText = pinnedSlugs
        .map((s) => pinnedPromptBodies[s])
        .filter((b): b is string => Boolean(b && b.trim()))
        .join('\n\n---\n\n');
    }

    const configuredSteps = (
      Array.isArray(catalogItem.prompt_chain_json) && catalogItem.prompt_chain_json.length > 0
        ? catalogItem.prompt_chain_json
        : [
            {
              stepNumber: 1,
              title:
                mode === 'western'
                  ? 'Pass 1 · Comprehensive Tropical Chart & Transit Synthesis'
                  : 'Pass 1 · Comprehensive Vedic Investigation & Synthesis',
              instruction:
                mode === 'western'
                  ? 'Deliver a complete Western Tropical & Placidus astrology synthesis grounded in the provided adjudicated chart & timing dossier.'
                  : 'Deliver a complete, cohesive Vedic astrology investigation addressing every promised deliverable from the unified mandate.',
            },
          ]
    ) as ReportPromptStep[];

    // Execution Strategy A ('unified'): execute 1 comprehensive primary investigation call.
    // Backward compatibility: if executionStrategy is NOT explicitly set on a legacy multi-step
    // product, preserve its configured prompt_chain_json sequential loop.
    // Execution Strategies B/C ('investigation_and_synthesis' | 'multi_pass'): reuse sequential prompt_chain_json loop.
    const steps: ReportPromptStep[] =
      mode === 'vedic' && ciConfig?.executionStrategy === 'unified'
        ? [configuredSteps[0]]
        : configuredSteps;

    const stepOutputs: StepOutputRecord[] = [];
    let accumulatedContext = '';

    await deps.updateOrder(orderId, {
      status: 'processing',
      progress_step:
        steps.length === 1
          ? `Running comprehensive investigation (${modeLabel})`
          : `Starting sequential analysis (${steps.length} passes · ${modeLabel})`,
    });

    for (let i = 0; i < steps.length; i++) {
      await renewLease();
      const step = steps[i];
      const isFinalPass = i === steps.length - 1;

      await deps.updateOrder(orderId, {
        progress_step: step.title || `Pass ${i + 1} of ${steps.length}`,
        step_outputs_json: stepOutputs,
      });

      const assembledDirectiveParts: string[] = [];
      let stepModel = step.modelId?.trim() || baseModel;

      if (vedicAdaptiveCiPrompt && reportDirectiveText) {
        assembledDirectiveParts.push(reportDirectiveText);
      } else if (!vedicAdaptiveCiPrompt && legacyPinnedDirectiveText) {
        assembledDirectiveParts.push(legacyPinnedDirectiveText);
      }

      if (step.recipeSlug) {
        const recipe = await deps.resolveRecipe(step.recipeSlug);
        if (recipe) {
          if (!step.modelId && recipe.model_id) {
            stepModel = recipe.model_id;
          }
          const activeRecipeSteps = (recipe.steps_json || []).filter(
            (rs) => rs && rs.enabled !== false && rs.prompt_slug
          );
          if (activeRecipeSteps.length > 0) {
            const bodies = await deps.resolvePromptBodies(
              activeRecipeSteps.map((rs) => String(rs.prompt_slug))
            );
            for (const rs of activeRecipeSteps) {
              const slug = String(rs.prompt_slug);
              const body = rs.inline_override?.trim() || bodies[slug];
              if (body) assembledDirectiveParts.push(body);
            }
          }
        }
      }

      if (Array.isArray(step.promptSlugs) && step.promptSlugs.length > 0) {
        const bodies = await deps.resolvePromptBodies(step.promptSlugs);
        for (const slug of step.promptSlugs) {
          if (bodies[slug]) assembledDirectiveParts.push(bodies[slug]);
        }
      }

      if (step.instruction?.trim()) {
        assembledDirectiveParts.push(step.instruction.trim());
      }

      const fullStepDirective = assembledDirectiveParts.join('\n\n---\n\n');

      const systemModeRule =
        mode === 'western'
          ? `ASTROLOGY SYSTEM REQUIREMENT (STRICT): Deliver this entire dossier strictly using **Western Astrology (Tropical Zodiac, Placidus Houses, Sun/Moon/Rising, Midheaven, Major Aspects, Elements & Modalities, and Tropical Transits)**. Translate any domain focus into authentic Western astrology methodology. Always label **(${modeLabel})** clearly in the main dossier header.`
          : `ASTROLOGY SYSTEM REQUIREMENT (STRICT): Deliver this dossier in **Vedic Astrology (Sidereal Lahiri Zodiac, Parashari, KP, Jaimini, Nakshatras & Vimshottari Dasha)**. Always label **(${modeLabel})** clearly in the main dossier header.`;

      const profileLine = partnerProfile
        ? `CHART A: ${profile.name} (${profile.birth_date} ${profile.birth_time}, ${profile.birth_city}, ${profile.birth_country})\nCHART B: ${partnerProfile.name} (${partnerProfile.birth_date} ${partnerProfile.birth_time}, ${partnerProfile.birth_city}, ${partnerProfile.birth_country})`
        : `CLIENT PROFILE: ${profile.name} (${profile.birth_date} ${profile.birth_time}, ${profile.birth_city}, ${profile.birth_country})`;

      const prompt = `REPORT: ${catalogItem.name} (${catalogItem.category}) — **(${modeLabel})**
${profileLine}
${buildNativeLanguageEditorialDoctrine(languagePref)}

${systemModeRule}

${builtMandate.text}
${deliverablesDirective && !vedicAdaptiveCiPrompt ? `\n${deliverablesDirective}\n` : ''}
${intakeContextBlock && !vedicAdaptiveCiPrompt ? `\n${intakeContextBlock}\n` : ''}
${accumulatedContext ? `PREVIOUS SEQUENTIAL PASSES ALREADY COMPLETED:\n${accumulatedContext}\n\n---\n\n` : ''}
CURRENT ASSIGNMENT — ${step.title} (Pass ${i + 1} of ${steps.length}):
${fullStepDirective}

${
  isFinalPass
    ? `FINAL EDITORIAL REQUIREMENT: Assemble the definitive, publication-ready complete dossier in rich Markdown (# title including (${modeLabel}), ## major sections matching EVERY REQUIRED deliverable, clear tables where helpful, bulleted action takeaways). Preserve all exact planetary evidence, K08 prerequisite qualifiers, T06 convergence/divergence windows, and K10/T08 precision limits discovered in earlier passes, never invent probability percentages or 0-100 composite scores, isolate Rahu/Ketu Shadbala/Ashtakavarga as null/not applicable, and explicitly answer every user question.`
    : mode === 'western'
      ? `Produce a dense, accurate technical & strategic working brief for this pass with exact Tropical signs, Placidus houses, degrees, major aspects, Chiron/Node placements, and transit dates grounded in the Analytical Intelligence Dossier.`
      : `Produce a dense, accurate technical & strategic working brief for this pass with exact planetary signs, houses, degrees, Nakshatras, KP sub-lords, K08 deliverability qualifiers, and K10/T08 timing dates grounded in the Analytical Intelligence Dossier.`
}`;

      const systemPromptForPass = vedicAdaptiveCiPrompt
        ? vedicAdaptiveCiPrompt.systemPrompt
        : `${CORE_COUNCIL_CONSTITUTION}

SELECTED ASTROLOGY MODE: ${mode === 'western' ? 'Western Tropical (Placidus)' : 'Vedic Sidereal (Lahiri)'}

ADJUDICATED ANALYTICAL INTELLIGENCE DOSSIER (${modeLabel} · ${dossier.sourcePipeline}):
${combinedEvidenceBrief}

${transitsText ? `\n${transitsText}` : ''}`;

      lastAssembledSystemPrompt = systemPromptForPass;
      lastAssembledUserPrompt = prompt;

      const passStartedMs = Date.now();
      const passStartedAt = new Date().toISOString();
      let passOut: ReportLlmCompletionOutput | null = null;
      let passErrMsg: string | null = null;
      try {
        passOut = await invokeLlm({
          model: stepModel,
          maxTokens: primaryMaxTokens,
          temperature: primaryTemperature,
          reasoningEffort: primaryReasoning.reasoningEffort,
          disableReasoning: primaryReasoning.disableReasoning,
          purpose: 'synthesis',
          system: systemPromptForPass,
          prompt,
        });
      } catch (pErr) {
        passErrMsg = pErr instanceof Error ? pErr.message : String(pErr);
      }

      const passDurationMs = passOut?.durationMs ?? Math.max(0, Date.now() - passStartedMs);
      const passPromptTokens = Number.isFinite(passOut?.promptTokens)
        ? Math.max(0, Math.round(passOut!.promptTokens!))
        : 0;
      const passCompletionTokens = Number.isFinite(passOut?.completionTokens)
        ? Math.max(0, Math.round(passOut!.completionTokens!))
        : 0;
      const passTotalTokens = Number.isFinite(passOut?.totalTokens)
        ? Math.max(0, Math.round(passOut!.totalTokens!))
        : passPromptTokens + passCompletionTokens;
      const passCostUsd =
        typeof passOut?.costUsd === 'number' && Number.isFinite(passOut.costUsd)
          ? passOut.costUsd
          : null;

      capturedPrimaryStages.push({
        stage: `primary_pass_${i + 1}`,
        purpose: 'synthesis',
        attempt: 1,
        chunkIndex: null,
        totalChunks: null,
        requestParams: {
          model: passOut?.model ?? stepModel,
          temperature: primaryTemperature ?? null,
          reasoningEffort: effectiveConfig.generation.reasoningEffort ?? null,
          disableReasoning: primaryReasoning.disableReasoning ?? null,
          maxTokens: primaryMaxTokens,
          jsonMode: false,
        },
        systemPrompt: systemPromptForPass,
        userPrompt: prompt,
        rawResponse: passOut?.text ?? '',
        parsedJson: null,
        durationMs: passDurationMs,
        promptTokens: passPromptTokens,
        completionTokens: passCompletionTokens,
        totalTokens: passTotalTokens,
        costUsd: passCostUsd,
        error: passErrMsg || (!passOut?.text ? `Empty response on ${step.title}` : null),
        startedAt: passStartedAt,
        completedAt: new Date().toISOString(),
      });

      if (passErrMsg) {
        throw new Error(passErrMsg);
      }
      if (!passOut || !passOut.text) {
        throw new Error(`Empty response on ${step.title}`);
      }

      accumulateTokenUsage(tokenTotals, costRef, passOut, 'synthesis');

      stepOutputs.push({
        stepNumber: step.stepNumber || i + 1,
        title: step.title,
        content: passOut.text,
        completedAt: new Date().toISOString(),
      });

      accumulatedContext = stepOutputs.map((s) => `### ${s.title}\n${s.content}`).join('\n\n');
    }

    // Mandatory Verification & AutoCorrect Pass (NEVER gated as premium!)
    await renewLease();
    await deps.updateOrder(orderId, {
      progress_step: 'Verifying factual grounding, deliverables & epistemic safety',
      step_outputs_json: stepOutputs,
    });

    const combinedNotices = [
      ...dossier.provenanceNotices,
      ...(partnerDossier ? partnerDossier.provenanceNotices.map((n) => `Chart B: ${n}`) : []),
    ];

    const verifyPromptBody =
      verifyPromptRecord && verifyPromptRecord.status === 'found' && verifyPromptRecord.promptBody?.trim()
        ? verifyPromptRecord.promptBody
        : null;
    const autoCorrectPromptBody =
      autoCorrectPromptRecord &&
      autoCorrectPromptRecord.status === 'found' &&
      autoCorrectPromptRecord.promptBody?.trim()
        ? autoCorrectPromptRecord.promptBody
        : null;

    let verifyResult;
    try {
      verifyResult = await verifyAndAutoCorrectConsultation({
        draftMarkdown: stepOutputs[stepOutputs.length - 1].content,
        groundedEvidenceBrief: combinedEvidenceBrief,
        deliverables,
        reportTitle: catalogItem.name,
        astrologyMode: mode,
        chartVersion: partnerDossier
          ? `A:${dossier.chartVersion}|B:${partnerDossier.chartVersion}`
          : dossier.chartVersion,
        investigativeMandateText: builtMandate.text,
        provenanceNotices: combinedNotices,
        verificationConfig: catalogItem.verification_config_json,
        priceCredits: order.credits_charged,
        isActive: catalogItem.is_active !== false,
        maxTokens: verifyMaxTokens,
        verifyPromptBody,
        verifyModel,
        verifyTemperature,
        verifyReasoningEffort: effectiveConfig.verification.reasoningEffort,
        verifyMaxTokens,
        autoCorrectPromptBody,
        autoCorrectModel,
        autoCorrectTemperature,
        autoCorrectReasoningEffort: effectiveConfig.autoCorrect.reasoningEffort,
        autoCorrectMaxTokens,
        maxVerifierRetries: effectiveConfig.verification.maxRetries,
        maxAutoCorrectPasses: effectiveConfig.autoCorrect.maxPasses,
        contextBudgetChars: effectiveConfig.verification.contextBudgetChars,
        overflowStrategy: effectiveConfig.verification.overflowStrategy,
        completeLlm: async (vParams) => {
          await renewLease();
          const isAutoCorrect = vParams.purpose === 'autocorrect';
          const out = await invokeLlm({
            model: vParams.model || (isAutoCorrect ? autoCorrectModel : verifyModel),
            maxTokens: vParams.maxTokens || (isAutoCorrect ? autoCorrectMaxTokens : verifyMaxTokens),
            temperature:
              vParams.temperature ?? (isAutoCorrect ? autoCorrectTemperature : verifyTemperature),
            reasoningEffort: isAutoCorrect
              ? autoCorrectReasoning.reasoningEffort
              : verifyReasoning.reasoningEffort,
            disableReasoning: isAutoCorrect
              ? autoCorrectReasoning.disableReasoning
              : verifyReasoning.disableReasoning,
            system: vParams.system,
            prompt: vParams.prompt,
            jsonMode: vParams.jsonMode,
            purpose: vParams.purpose,
          });
          return {
            text: out.text,
            model: out.model ?? (isAutoCorrect ? autoCorrectModel : verifyModel),
            durationMs: out.durationMs,
            promptTokens: out.promptTokens,
            completionTokens: out.completionTokens,
            totalTokens: out.totalTokens,
            costUsd: out.costUsd,
          };
        },
      });
    } catch (verifyErr) {
      if (verifyErr instanceof VerificationPipelineError) {
        const d: VerificationErrorDetails = verifyErr.details;
        tokenTotals.promptTokens += d.usage.promptTokens;
        tokenTotals.completionTokens += d.usage.completionTokens;
        tokenTotals.totalTokens += d.usage.totalTokens;
        tokenTotals.verificationCalls += d.usage.calls;
        if (typeof d.usage.costUsd === 'number') {
          costRef.usd = Number(((costRef.usd ?? 0) + d.usage.costUsd).toFixed(6));
        }
        const failedTrace = await buildAndPersistOrderTrace({
          finalStatus: 'failed',
          errorCode: verifyErr.code,
          errorMessage: verifyErr.message,
          verificationStages: d.traceStages,
          overflowLogs: d.overflowLogs,
          initialDeterministic: d.initialDeterministic,
          finalDeterministic: d.finalDeterministic,
          defectsFound: d.defectsFound,
          remainingDefects: d.remainingDefects,
          autoCorrected: d.autoCorrected,
          autoCorrectPasses: d.autoCorrectPasses,
          verifierRan: d.verifierRan,
          finalMarkdown: null,
          reportSummaryCapsule: null,
          legacyPinnedDirectiveText: legacyPinnedDirectiveText || null,
        });
        await refundOrderOnFailure(verifyErr.message);
        return {
          ok: false,
          errorCode: verifyErr.code,
          error: verifyErr.message,
          trace: failedTrace,
        };
      }
      throw verifyErr;
    }

    const finalMarkdown = verifyResult.finalMarkdown;
    tokenTotals.promptTokens += verifyResult.usage.promptTokens;
    tokenTotals.completionTokens += verifyResult.usage.completionTokens;
    tokenTotals.totalTokens += verifyResult.usage.totalTokens;
    tokenTotals.verificationCalls += verifyResult.usage.calls;
    if (typeof verifyResult.usage.costUsd === 'number') {
      costRef.usd = Number(((costRef.usd ?? 0) + verifyResult.usage.costUsd).toFixed(6));
    }

    // Automatic Report-to-Chat (idempotent & retry-safe) preserving chartVersion + EntityRef[] citations + requested consultant
    let linkedConversationId: string | null = order.linked_conversation_id || null;
    try {
      const introExcerpt = finalMarkdown.slice(0, 12000);
      const introMarkdown = `Your **${catalogItem.name} (${modeLabel})** for **${profile.name}${partnerProfile ? ` & ${partnerProfile.name}` : ''}** is ready. Below is the complete dossier loaded into our consultation context so you can ask follow-up questions about any timeline, planetary combination, or decision.\n\n---\n\n${finalMarkdown}`;

      const requestedConsultant =
        order.intake_answers_json &&
        typeof order.intake_answers_json._requested_consultant_slug === 'string' &&
        order.intake_answers_json._requested_consultant_slug.trim()
          ? order.intake_answers_json._requested_consultant_slug.trim()
          : null;

      const linkRes = await ensureReportFollowupConversationWithDeps({
        orderId,
        userId: order.user_id,
        profileId: profile.id,
        existingLinkedConversationId: order.linked_conversation_id ?? null,
        title: `${catalogItem.name} (${modeLabel}) — ${profile.name}`.slice(0, 85),
        introMarkdown,
        wordCount: countWords(finalMarkdown),
        expertUsed:
          requestedConsultant || (mode === 'western' ? 'western_astrologer' : 'vedic_astrologer'),
        languageUsed: languagePref,
        userQuestionForFollowups:
          order.user_questions ||
          order.custom_question_text ||
          `Discuss key findings and timing windows in ${catalogItem.name}`,
        assistantAnswerExcerpt: introExcerpt,
        buildSuggestionsPayload: (followups) => ({
          followups,
          ...(dossier.entityCitations.length > 0
            ? {
                entity_ref_contract: FROZEN_ENTITY_REF_CONTRACT_VERSION,
                entity_citations: dossier.entityCitations.slice(0, 12),
              }
            : {}),
          orchestration_meta: {
            chartVersion: dossier.chartVersion,
            ...(partnerDossier ? { partnerChartVersion: partnerDossier.chartVersion } : {}),
            pipeline: dossier.sourcePipeline,
            targetDomain: dossier.targetDomain,
            k10Hash: dossier.k10Hash,
            t08Hash: dossier.t08Hash,
            conclusionClass: dossier.conclusionClass,
            precisionCeiling: dossier.precisionCeiling,
            toolCallsExecuted: dossier.toolCallsExecuted,
            empiricalStatus: 'not_validated',
            compositeAuthorized: false,
            verifiedAt: verifyResult.verificationJson.verifiedAt,
            autoCorrected: verifyResult.verificationJson.autoCorrected,
          },
        }),
        deps,
      });
      linkedConversationId = linkRes.conversationId || linkedConversationId;
    } catch (chatErr) {
      logger.warn('[reportWorker] Report-to-Chat link non-fatal error', { error: chatErr });
    }

    // DECOUPLED WEB-FIRST DELIVERY: mark completed BEFORE PDF generation/upload!
    await deps.updateOrder(orderId, {
      status: 'completed',
      progress_step: 'Completed',
      step_outputs_json: stepOutputs,
      final_markdown: finalMarkdown,
      verification_json: verifyResult.verificationJson,
      report_summary_capsule: verifyResult.reportSummaryCapsule,
      generation_tokens_json: tokenTotals,
      generation_cost_usd: costRef.usd,
      pdf_status: 'pending',
      pdf_url: `/api/reports/orders/${orderId}/pdf`,
      linked_conversation_id: linkedConversationId,
      lease_owner: null,
      lease_expires_at: null,
      completed_at: new Date().toISOString(),
    });

    if (userRow?.email) {
      await deps.sendReadyEmail({
        to: userRow.email,
        name: userRow.full_name,
        reportTitle: catalogItem.name,
        profileName: profile.name,
        appUrl: appOrigin || 'https://app.cosmiccouncil.pro',
      });
    }

    // Asynchronous PDF generation — NEVER holds back web delivery or marks a verified report failed!
    const birthSummary = partnerProfile
      ? `Chart A: ${profile.name} (${profile.birth_date} ${profile.birth_time} · ${profile.birth_city}, ${profile.birth_country}) | Chart B: ${partnerProfile.name} (${partnerProfile.birth_date} ${partnerProfile.birth_time} · ${partnerProfile.birth_city}, ${partnerProfile.birth_country})`
      : `${profile.birth_date} ${profile.birth_time} · ${profile.birth_city}, ${profile.birth_country}`;
    const pdfModeLabel =
      mode === 'western' ? 'Western Astrology (Tropical)' : 'Vedic Astrology (Sidereal)';

    let finalPdfStatus: 'pending' | 'generating' | 'ready' | 'failed' = 'pending';
    const runPdfTask = async () => {
      try {
        await deps.updateOrder(orderId, { pdf_status: 'generating' });
        await deps.buildAndUploadPdf({
          orderId,
          userId: order.user_id,
          reportTitle: catalogItem.name,
          category: `${catalogItem.category} · ${pdfModeLabel}`,
          profileName: partnerProfile ? `${profile.name} & ${partnerProfile.name}` : profile.name,
          birthSummary,
          finalMarkdown,
        });
        finalPdfStatus = 'ready';
        await deps.updateOrder(orderId, { pdf_status: 'ready' });
      } catch (pdfErr) {
        finalPdfStatus = 'failed';
        logger.warn('[reportWorker] Async PDF generation failed (web report remains completed)', {
          orderId,
          error: pdfErr instanceof Error ? pdfErr.message : String(pdfErr),
        });
        await deps.updateOrder(orderId, { pdf_status: 'failed' });
      }
    };

    if (deps.scheduleBackgroundTask) {
      deps.scheduleBackgroundTask(runPdfTask);
    } else {
      scheduleBackgroundTask(runPdfTask);
    }

    const completedTrace = await buildAndPersistOrderTrace({
      finalStatus: 'completed',
      errorCode: null,
      errorMessage: null,
      verificationStages: verifyResult.traceStages,
      overflowLogs: verifyResult.overflowLogs,
      initialDeterministic: verifyResult.initialDeterministic,
      finalDeterministic: verifyResult.finalDeterministic,
      defectsFound: verifyResult.verificationJson.defectsFound,
      remainingDefects: verifyResult.verificationJson.remainingDefects,
      autoCorrected: verifyResult.verificationJson.autoCorrected,
      autoCorrectPasses: verifyResult.verificationJson.autoCorrectPasses,
      verifierRan: verifyResult.verificationJson.verifierRan,
      finalMarkdown,
      reportSummaryCapsule: verifyResult.reportSummaryCapsule,
      legacyPinnedDirectiveText: legacyPinnedDirectiveText || null,
    });

    return {
      ok: true,
      dossier,
      verification: verifyResult.verificationJson,
      reportSummaryCapsule: verifyResult.reportSummaryCapsule,
      pdfStatus: finalPdfStatus,
      mandate: builtMandate.structured,
      effectiveConfig,
      vedicAdaptiveCiPromptMeta: vedicAdaptiveCiPrompt
        ? {
            components: vedicAdaptiveCiPrompt.components,
            inspectorSections: vedicAdaptiveCiPrompt.inspectorSections,
            totalChars: vedicAdaptiveCiPrompt.totalChars,
            totalApproxTokens: vedicAdaptiveCiPrompt.totalApproxTokens,
          }
        : null,
      trace: completedTrace,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Report synthesis failed';
    const errorCode = err instanceof VerificationPipelineError ? err.code : null;
    await refundOrderOnFailure(message);
    return { ok: false, errorCode, error: message };
  }
}

async function processReportOrder(
  orderId: string,
  appOrigin?: string,
  passedMode?: 'vedic' | 'western'
): Promise<void> {
  if (!getSupabaseAdmin()) return;
  const deps = createDefaultSupabasePersistenceAdapter();
  await processReportOrderWithDeps(orderId, deps, appOrigin, passedMode);
}
