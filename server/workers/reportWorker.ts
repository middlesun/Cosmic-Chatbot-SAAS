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
import { logger } from '../lib/logger';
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
} from '../services/openrouter';
import { createSupabaseToolkitRepository } from '../services/orchestration/supabaseToolkitRepo';
import { getActiveRecipeBySlug, getResolvedOpenRouterRuntime } from '../services/platformSettings';
import { CORE_COUNCIL_CONSTITUTION, resolvePromptModules } from '../services/promptDefaults';
import type { ReportPromptStep } from '../services/reportDefaults';
import {
  loadConsultationMarkdownBundle,
  mapInquiryToHybridDomain,
} from '../services/chartIntelligenceSnapshotStore';
import { isHybridMdDomainId } from '../services/chartIntelligence/domainMapping';
import type { HybridMdDomainId, MarkdownRenderMode } from '../services/chartIntelligence/dedupTypes';
import { buildNativeLanguageEditorialDoctrine } from '../../lib/languageCatalog';
import type {
  ConsultationCiConfig,
  ConsultationDeliverable,
  VerificationConfig,
} from '../../lib/instantClaritySchema';
import {
  formatDeliverablesDirectiveBlock,
  verifyAndAutoCorrectConsultation,
  type VerificationJson,
} from '../services/instantClarityVerification';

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
    includesTemporal: boolean;
  } | null>;
  getTransitsText(mode: 'vedic' | 'western'): Promise<string>;
  getRuntimeConfig(): Promise<{ consultationModel: string; reportPassMaxTokens: number }>;
  resolveRecipe(slug: string): Promise<{
    model_id?: string | null;
    steps_json?: Array<{ enabled?: boolean; prompt_slug?: string; inline_override?: string | null }>;
  } | null>;
  resolvePromptBodies(slugs: string[]): Promise<Record<string, string>>;
  completeLlmPass(params: {
    model: string;
    maxTokens: number;
    system: string;
    prompt: string;
    jsonMode?: boolean;
    purpose?: 'synthesis' | 'verify' | 'autocorrect';
  }): Promise<string>;
  completeLlmPassWithUsage?(params: {
    model: string;
    maxTokens: number;
    system: string;
    prompt: string;
    jsonMode?: boolean;
    purpose?: 'synthesis' | 'verify' | 'autocorrect';
  }): Promise<ReportLlmCompletionOutput>;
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
}

const REPORT_ORDER_COLUMNS_P2 =
  'id, user_id, profile_id, partner_profile_id, report_catalog_id, astrology_mode, user_questions, intake_answers_json, custom_question_text, custom_scope_accepted_at, batch_id, credits_charged, status, progress_step, linked_conversation_id, lease_owner, lease_expires_at, attempt_count, max_attempts, last_heartbeat_at, pdf_status, refunded_at, created_at';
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
  'id, slug, name, category, price_credits, is_active, prompt_chain_json, model_id, deliverables_json, ci_config_json, verification_config_json, internal_profile_tier';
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

  // Strict tradition isolation: NEVER inject Vedic Hybrid .md into Western reports!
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

      const sheet = await params.loadReportMarkdownSheet({
        profile,
        userId: actorUserId,
        mode,
        sheetMode: pinnedSheetMode,
        domain: mappedDomain,
        includesTemporal,
        targetDateIso: referenceDateIso,
      });
      if (sheet?.markdown?.trim()) {
        markdownSheetMode = sheet.mode;
        markdownSheetDomain = sheet.domain;
        markdownSheetSource = 'snapshot_044';
        const label =
          sheet.mode === 'domain' && sheet.domain
            ? `Domain Slice .md (${sheet.domain}${sheet.includesTemporal ? ' + Temporal T06–T08' : ''})`
            : sheet.mode === 'micro'
            ? `Micro Sheet .md${sheet.includesTemporal ? ' + Temporal T06–T08' : ''}`
            : `Full Natal .md${sheet.includesTemporal ? ' + Full Temporal .md' : ''}`;
        markdownSheetBlock = `### 0. Deterministic Hybrid Consultation Sheet (${label} · Snapshot 044)\n${sheet.markdown.trim()}\n\n---\n\n`;
      }
    } catch {
      markdownSheetBlock = '';
    }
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

      const curRes = await supabaseAdmin
        .from('report_orders')
        .select(REPORT_ORDER_COLUMNS_P2)
        .eq('id', orderId)
        .maybeSingle();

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

      const claimRes = await updateQuery.select(REPORT_ORDER_COLUMNS_P2).maybeSingle();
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
        includesTemporal: bundle.includesTemporal,
      };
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

    async completeLlmPass({ model, maxTokens, system, prompt, jsonMode }) {
      const completion = await createOpenRouterCompletion({
        model,
        maxTokens,
        system,
        messages: [{ role: 'user', content: prompt }],
        temperature: jsonMode ? 0.1 : 0.4,
        jsonMode,
      });
      return completion.text.trim();
    },

    async completeLlmPassWithUsage({ model, maxTokens, system, prompt, jsonMode }) {
      const completion = await createOpenRouterCompletion({
        model,
        maxTokens,
        system,
        messages: [{ role: 'user', content: prompt }],
        temperature: jsonMode ? 0.1 : 0.4,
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
      const { data: convo } = await supabaseAdmin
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
  error?: string;
}> {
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

  const invokeLlm = async (params: {
    model: string;
    maxTokens: number;
    system: string;
    prompt: string;
    jsonMode?: boolean;
    purpose?: 'synthesis' | 'verify' | 'autocorrect';
  }): Promise<ReportLlmCompletionOutput> => {
    if (deps.completeLlmPassWithUsage) {
      return await deps.completeLlmPassWithUsage(params);
    }
    const text = await deps.completeLlmPass(params);
    return { text };
  };

  const renewLease = async () => {
    if (deps.heartbeatOrderLease) {
      await deps.heartbeatOrderLease(orderId, workerId, leaseSeconds).catch(() => false);
    }
  };

  try {
    const [profile, partnerProfile, catalogItem, userRow] = await Promise.all([
      deps.getProfile(order.profile_id),
      order.partner_profile_id ? deps.getProfile(order.partner_profile_id) : Promise.resolve(null),
      deps.getCatalogItem(order.report_catalog_id),
      deps.getUser(order.user_id),
    ]);

    if (!profile || !profile.is_activated || (!profile.chart_json && !profile.chart_text_context)) {
      const reason = 'Target birth profile is missing or not yet activated.';
      await refundOrderOnFailure(reason);
      return { ok: false, error: reason };
    }

    if (order.partner_profile_id) {
      if (!partnerProfile || !partnerProfile.is_activated || (!partnerProfile.chart_json && !partnerProfile.chart_text_context)) {
        const reason = 'Partner birth profile for synastry is missing or not yet activated.';
        await refundOrderOnFailure(reason);
        return { ok: false, error: reason };
      }
    }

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

    // Shared Analytical Toolkit + K10/T08 Dossier Assembly (Chart A — Primary)
    // Uses pinned ci_config_json directly — SKIPS JEV specialist routing!
    const toolkitRepo = deps.getToolkitRepository(profile);
    const dossier = await buildReportAnalyticalDossierContext({
      profile,
      actorUserId: order.user_id,
      reportName: catalogItem.name,
      reportCategory: catalogItem.category,
      mode,
      toolkitRepo,
      ciConfig,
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
        ciConfig,
        loadReportMarkdownSheet: deps.loadReportMarkdownSheet,
      });
    }

    const combinedEvidenceBrief = partnerDossier
      ? `=== CHART A (PRIMARY PROFILE: ${profile.name}) ===\n${dossier.structuredEvidenceBriefMarkdown}\n\n=== CHART B (PARTNER PROFILE: ${partnerProfile!.name}) ===\n${partnerDossier.structuredEvidenceBriefMarkdown}\n\nSTRICT SEPARATION RULE: Never mix placements, dashas, houses, or strengths between Chart A and Chart B. Always label Chart A vs Chart B explicitly.`
      : dossier.structuredEvidenceBriefMarkdown;

    // Resolve pinned aci_* and report_* prompt slugs from ci_config_json (skipping JEV routing)
    const pinnedSlugs = Array.from(
      new Set([
        ...(Array.isArray(ciConfig?.pinnedModifiers) ? ciConfig!.pinnedModifiers : []),
        ...(Array.isArray(ciConfig?.reportPromptSlugs) ? ciConfig!.reportPromptSlugs : []),
      ].filter((s): s is string => typeof s === 'string' && s.trim().length > 0))
    );
    const pinnedPromptBodies =
      pinnedSlugs.length > 0 ? await deps.resolvePromptBodies(pinnedSlugs) : {};
    const pinnedDirectiveText = pinnedSlugs
      .map((s) => pinnedPromptBodies[s])
      .filter((b): b is string => Boolean(b && b.trim()))
      .join('\n\n---\n\n');

    const deliverablesDirective = formatDeliverablesDirectiveBlock(deliverables);
    const intakeContextBlock = formatIntakeAnswersForPrompt(order.intake_answers_json);

    const steps = (
      Array.isArray(catalogItem.prompt_chain_json) && catalogItem.prompt_chain_json.length > 0
        ? catalogItem.prompt_chain_json
        : [
            {
              stepNumber: 1,
              title:
                mode === 'western'
                  ? 'Pass 1 · Comprehensive Tropical Chart & Transit Synthesis'
                  : 'Pass 1 · Comprehensive Chart & Dasha Synthesis',
              instruction:
                mode === 'western'
                  ? 'Deliver a complete Western Tropical & Placidus astrology synthesis grounded in the provided adjudicated chart & timing dossier.'
                  : 'Deliver a complete multi-system Vedic astrology synthesis grounded in the provided adjudicated chart & timing dossier.',
            },
          ]
    ) as ReportPromptStep[];

    const transitsText = await deps.getTransitsText(mode);
    const runtime = await deps.getRuntimeConfig();
    const customModelId = catalogItem.model_id;
    const baseModel =
      typeof customModelId === 'string' && customModelId.trim()
        ? customModelId.trim()
        : runtime.consultationModel;
    const languagePref = userRow?.default_language || 'English';
    const userQuestionsText = order.user_questions?.trim()
      ? `USER'S SPECIFIC QUESTIONS FOR THIS REPORT:\n${order.user_questions.trim()}`
      : order.custom_question_text?.trim()
      ? `USER'S CUSTOM CONSULTATION QUESTION:\n${order.custom_question_text.trim()}`
      : 'USER QUESTIONS: None specified — cover the core domain comprehensively.';

    const stepOutputs: StepOutputRecord[] = [];
    let accumulatedContext = '';
    const tokenTotals: ReportTokenUsageTotals = {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      synthesisPasses: 0,
      verificationCalls: 0,
    };
    const costRef: { usd: number | null } = { usd: null };

    await deps.updateOrder(orderId, {
      status: 'processing',
      progress_step: `Starting sequential analysis (${steps.length} passes · ${modeLabel})`,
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

      if (pinnedDirectiveText) {
        assembledDirectiveParts.push(pinnedDirectiveText);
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

${deliverablesDirective}

${userQuestionsText}
${intakeContextBlock ? `\n${intakeContextBlock}\n` : ''}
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

      const passOut = await invokeLlm({
        model: stepModel,
        maxTokens: runtime.reportPassMaxTokens,
        purpose: 'synthesis',
        system: `${CORE_COUNCIL_CONSTITUTION}

SELECTED ASTROLOGY MODE: ${mode === 'western' ? 'Western Tropical (Placidus)' : 'Vedic Sidereal (Lahiri)'}

ADJUDICATED ANALYTICAL INTELLIGENCE DOSSIER (${modeLabel} · ${dossier.sourcePipeline}):
${combinedEvidenceBrief}

${transitsText ? `\n${transitsText}` : ''}`,
        prompt,
      });

      if (!passOut.text) {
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

    const verifyResult = await verifyAndAutoCorrectConsultation({
      draftMarkdown: stepOutputs[stepOutputs.length - 1].content,
      groundedEvidenceBrief: combinedEvidenceBrief,
      deliverables,
      reportTitle: catalogItem.name,
      astrologyMode: mode,
      chartVersion: partnerDossier
        ? `A:${dossier.chartVersion}|B:${partnerDossier.chartVersion}`
        : dossier.chartVersion,
      provenanceNotices: combinedNotices,
      verificationConfig: catalogItem.verification_config_json,
      priceCredits: order.credits_charged,
      isActive: catalogItem.is_active !== false,
      maxTokens: runtime.reportPassMaxTokens,
      completeLlm: async (vParams) => {
        await renewLease();
        const out = await invokeLlm({
          model: baseModel,
          maxTokens: vParams.maxTokens,
          system: vParams.system,
          prompt: vParams.prompt,
          jsonMode: vParams.jsonMode,
          purpose: vParams.purpose,
        });
        return {
          text: out.text,
          promptTokens: out.promptTokens,
          completionTokens: out.completionTokens,
          totalTokens: out.totalTokens,
          costUsd: out.costUsd,
        };
      },
    });

    const finalMarkdown = verifyResult.finalMarkdown;
    tokenTotals.promptTokens += verifyResult.usage.promptTokens;
    tokenTotals.completionTokens += verifyResult.usage.completionTokens;
    tokenTotals.totalTokens += verifyResult.usage.totalTokens;
    tokenTotals.verificationCalls += verifyResult.usage.calls;
    if (typeof verifyResult.usage.costUsd === 'number') {
      costRef.usd = Number(((costRef.usd ?? 0) + verifyResult.usage.costUsd).toFixed(6));
    }

    // Automatic Report-to-Chat preserving chartVersion + EntityRef[] citations + requested consultant
    let linkedConversationId: string | null = null;
    try {
      const introExcerpt = finalMarkdown.slice(0, 12000);
      const followups = await deps.generateFollowups({
        userQuestion:
          order.user_questions ||
          order.custom_question_text ||
          `Discuss key findings and timing windows in ${catalogItem.name}`,
        assistantAnswer: introExcerpt,
        languageSlug: languagePref,
      });

      const introMarkdown = `Your **${catalogItem.name} (${modeLabel})** for **${profile.name}${partnerProfile ? ` & ${partnerProfile.name}` : ''}** is ready. Below is the complete dossier loaded into our consultation context so you can ask follow-up questions about any timeline, planetary combination, or decision.\n\n---\n\n${finalMarkdown}`;

      const suggestionsPayload = {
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
      };

      const requestedConsultant =
        order.intake_answers_json &&
        typeof order.intake_answers_json._requested_consultant_slug === 'string' &&
        order.intake_answers_json._requested_consultant_slug.trim()
          ? order.intake_answers_json._requested_consultant_slug.trim()
          : null;

      linkedConversationId = await deps.createReportFollowupConversation({
        userId: order.user_id,
        profileId: profile.id,
        orderId,
        title: `${catalogItem.name} (${modeLabel}) — ${profile.name}`.slice(0, 85),
        introMarkdown,
        wordCount: countWords(finalMarkdown),
        expertUsed:
          requestedConsultant || (mode === 'western' ? 'western_astrologer' : 'vedic_astrologer'),
        languageUsed: languagePref,
        followups,
        suggestionsPayload,
      });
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

    return {
      ok: true,
      dossier,
      verification: verifyResult.verificationJson,
      reportSummaryCapsule: verifyResult.reportSummaryCapsule,
      pdfStatus: finalPdfStatus,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Report synthesis failed';
    await refundOrderOnFailure(message);
    return { ok: false, error: message };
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
