/**
 * CosmicCouncil Deep Research Reports Worker (DEV20 Migration — Shared K01–K10 & T01–T08 Backend)
 *
 * Replaces legacy `profiles.chart_text_context` + `chartCompiler.ts` bypass with:
 *  - Shared `AnalyticalToolkitGateway` progressive retrieval (`R0–R3`) + lazy V2 bridge
 *  - `K10` / `T08` temporal adjudication (`refineInvestigation` TMR 16-op, 3 robust cores,
 *    precision ceiling, 8D uncertainty, zero fabricated probabilities)
 *  - Preserved multi-pass synthesis, atomic credit refunds on failure, PDF generation,
 *    Resend notification email, and `EntityRef` + `chartVersion` Report-to-Chat handoff
 *  - Clean dependency-injection support (`processReportOrderWithDeps`) for offline E2E verification
 */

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
import type { HybridMdDomainId } from '../services/chartIntelligence/dedupTypes';
import { buildNativeLanguageEditorialDoctrine } from '../../lib/languageCatalog';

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
  report_catalog_id: string;
  astrology_mode?: string | null;
  user_questions?: string | null;
  credits_charged: number;
  status: string;
  progress_step?: string | null;
  linked_conversation_id?: string | null;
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
  name: string;
  category: string;
  prompt_chain_json?: unknown;
  model_id?: string | null;
}

export interface ReportUserRecord {
  id: string;
  email?: string | null;
  full_name?: string | null;
  default_language?: string | null;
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
  markdownSheetMode?: 'domain' | 'full' | null;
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
  getToolkitRepository(profile: ReportProfileRecord): ToolkitProfileRepository;
  loadReportMarkdownSheet?(params: {
    profile: ReportProfileRecord;
    userId: string;
    mode: 'vedic' | 'western';
    domain: HybridMdDomainId | null;
    targetDateIso: string;
  }): Promise<{
    mode: 'domain' | 'full';
    domain: HybridMdDomainId | null;
    markdown: string;
    includesTemporal: boolean;
  } | null>;
  getTransitsText(mode: 'vedic' | 'western'): Promise<string>;
  getRuntimeConfig(): Promise<{ consultationModel: string; reportPassMaxTokens: number }>;
  resolveRecipe(slug: string): Promise<{ model_id?: string | null; steps_json?: Array<{ enabled?: boolean; prompt_slug?: string; inline_override?: string | null }> } | null>;
  resolvePromptBodies(slugs: string[]): Promise<Record<string, string>>;
  completeLlmPass(params: {
    model: string;
    maxTokens: number;
    system: string;
    prompt: string;
  }): Promise<string>;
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

const REPORT_ORDER_COLUMNS =
  'id, user_id, profile_id, report_catalog_id, astrology_mode, user_questions, credits_charged, status, progress_step, linked_conversation_id, created_at';
const REPORT_ORDER_COLUMNS_LEGACY =
  'id, user_id, profile_id, report_catalog_id, user_questions, credits_charged, status, progress_step, linked_conversation_id, created_at';
const REPORT_PROFILE_COLUMNS_LEGACY =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, updated_at, chart_json';
const REPORT_PROFILE_COLUMNS_WITH_ANALYTICAL_TS = `${REPORT_PROFILE_COLUMNS_LEGACY}, analytical_updated_at`;
const REPORT_PROFILE_COLUMNS_WITH_CANONICAL_ONLY = `${REPORT_PROFILE_COLUMNS_LEGACY}, canonical_layer_a_json`;
const REPORT_PROFILE_COLUMNS = `${REPORT_PROFILE_COLUMNS_LEGACY}, analytical_updated_at, canonical_layer_a_json`;
const REPORT_CATALOG_COLUMNS = 'id, name, category, prompt_chain_json, model_id';

const activeWorkers = new Set<string>();

export function enqueueReportOrder(
  orderId: string,
  appOrigin?: string,
  astrologyMode?: 'vedic' | 'western'
): void {
  if (activeWorkers.has(orderId)) return;
  activeWorkers.add(orderId);

  scheduleBackgroundTask(async () => {
    try {
      await processReportOrder(orderId, appOrigin, astrologyMode);
    } finally {
      activeWorkers.delete(orderId);
    }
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
  return K08_DOMAIN_IDS.includes('career') ? 'career' : 'general' as unknown as K08DomainId;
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
 * Replaces raw `chart_text_context` & `chartCompiler.ts` bypass in Research Reports.
 */
export async function buildReportAnalyticalDossierContext(params: {
  profile: ReportProfileRecord;
  actorUserId: string;
  reportName: string;
  reportCategory: string;
  mode: 'vedic' | 'western';
  toolkitRepo: ToolkitProfileRepository;
  referenceDateIso?: string;
  loadReportMarkdownSheet?: ReportWorkerPersistenceAdapter['loadReportMarkdownSheet'];
}): Promise<ReportAnalyticalDossierContext> {
  const { profile, actorUserId, reportName, reportCategory, mode, toolkitRepo } = params;
  const referenceDateIso = params.referenceDateIso || new Date().toISOString().slice(0, 10);
  const targetDomain = inferReportTargetDomain(reportName, reportCategory);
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
  let markdownSheetMode: 'domain' | 'full' | null = null;
  let markdownSheetDomain: HybridMdDomainId | null = null;
  let markdownSheetSource: 'snapshot_044' | null = null;

  // Phase 3: Inject targeted Vedic Domain Slice .md or Full .md (+ Temporal .md).
  // Strict tradition isolation: NEVER inject Vedic Hybrid .md into Western reports!
  if (mode === 'vedic' && params.loadReportMarkdownSheet) {
    try {
      const mappedDomain = mapInquiryToHybridDomain(reportName, reportCategory);
      const sheet = await params.loadReportMarkdownSheet({
        profile,
        userId: actorUserId,
        mode,
        domain: mappedDomain,
        targetDateIso: referenceDateIso,
      });
      if (sheet?.markdown?.trim()) {
        markdownSheetMode = sheet.mode;
        markdownSheetDomain = sheet.domain;
        markdownSheetSource = 'snapshot_044';
        const label =
          sheet.mode === 'domain' && sheet.domain
            ? `Domain Slice .md (${sheet.domain}${sheet.includesTemporal ? ' + Temporal T06–T08' : ''})`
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

      if (
        error &&
        (error.code === '42703' ||
          error.code === 'PGRST204' ||
          (/column/i.test(String(error.message || '')) &&
            /(does not exist|schema cache)/i.test(String(error.message || ''))))
      ) {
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
        if (
          error &&
          (error.code === '42703' || error.code === 'PGRST204') &&
          retryCols !== REPORT_PROFILE_COLUMNS_LEGACY
        ) {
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
      await supabaseAdmin.from('report_orders').update(fields).eq('id', orderId);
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

    getToolkitRepository(profile) {
      return createSupabaseToolkitRepository(profile);
    },

    async loadReportMarkdownSheet({ profile, userId, mode, domain, targetDateIso }) {
      if (mode !== 'vedic') return null;
      const desiredMode = domain ? 'domain' : 'full';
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
        includeTemporal: true,
        profileLabel: profile.short_name || profile.name,
      });
      if (!bundle?.combinedMarkdown) return null;
      return {
        mode: bundle.mode === 'domain' ? 'domain' : 'full',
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

    async completeLlmPass({ model, maxTokens, system, prompt }) {
      const completion = await createOpenRouterCompletion({
        model,
        maxTokens,
        system,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
      });
      return completion.text.trim();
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
      try {
        const storagePath = `${userId}/${orderId}.pdf`;
        await supabaseAdmin.storage.createBucket('reports', { public: false }).catch(() => null);
        await supabaseAdmin.storage.from('reports').upload(storagePath, pdfBuffer, {
          contentType: 'application/pdf',
          upsert: true,
        });
      } catch {
        // On-demand /api/reports/orders/:id/pdf renders from final_markdown as fallback
      }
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

export async function processReportOrderWithDeps(
  orderId: string,
  deps: ReportWorkerPersistenceAdapter,
  appOrigin?: string,
  passedMode?: 'vedic' | 'western'
): Promise<{ ok: boolean; dossier?: ReportAnalyticalDossierContext; error?: string }> {
  const order = await deps.getOrder(orderId);
  if (!order || order.status === 'completed' || order.status === 'failed') {
    return { ok: false, error: 'Order already finalized or missing' };
  }

  const mode: 'vedic' | 'western' =
    order.astrology_mode === 'western' || passedMode === 'western' ? 'western' : 'vedic';
  const modeLabel = mode === 'western' ? 'Western' : 'Vedic';

  const refundOrderOnFailure = async (reason: string) => {
    await deps.updateOrder(orderId, {
      status: 'failed',
      progress_step: 'Failed — credits refunded automatically',
      error_message: reason,
    });
    if (order.credits_charged > 0) {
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

  try {
    const [profile, catalogItem, userRow] = await Promise.all([
      deps.getProfile(order.profile_id),
      deps.getCatalogItem(order.report_catalog_id),
      deps.getUser(order.user_id),
    ]);

    if (!profile || !profile.is_activated || (!profile.chart_json && !profile.chart_text_context)) {
      const reason = 'Target birth profile is missing or not yet activated.';
      await refundOrderOnFailure(reason);
      return { ok: false, error: reason };
    }

    if (!catalogItem) {
      const reason = 'Report template not found in catalog.';
      await refundOrderOnFailure(reason);
      return { ok: false, error: reason };
    }

    // DEV20 Shared Analytical Toolkit + K10/T08 Dossier Assembly
    const toolkitRepo = deps.getToolkitRepository(profile);
    const dossier = await buildReportAnalyticalDossierContext({
      profile,
      actorUserId: order.user_id,
      reportName: catalogItem.name,
      reportCategory: catalogItem.category,
      mode,
      toolkitRepo,
      loadReportMarkdownSheet: deps.loadReportMarkdownSheet,
    });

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
      : 'USER QUESTIONS: None specified — cover the core domain comprehensively.';

    const stepOutputs: StepOutputRecord[] = [];
    let accumulatedContext = '';

    await deps.updateOrder(orderId, {
      status: 'processing',
      progress_step: `Starting sequential analysis (${steps.length} passes · ${modeLabel})`,
    });

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const isFinalPass = i === steps.length - 1;

      await deps.updateOrder(orderId, {
        progress_step: step.title || `Pass ${i + 1} of ${steps.length}`,
        step_outputs_json: stepOutputs,
      });

      const assembledDirectiveParts: string[] = [];
      let stepModel = step.modelId?.trim() || baseModel;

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

      const prompt = `REPORT: ${catalogItem.name} (${catalogItem.category}) — **(${modeLabel})**
CLIENT PROFILE: ${profile.name} (${profile.birth_date} ${profile.birth_time}, ${profile.birth_city}, ${profile.birth_country})
${buildNativeLanguageEditorialDoctrine(languagePref)}

${systemModeRule}

${userQuestionsText}

${accumulatedContext ? `PREVIOUS SEQUENTIAL PASSES ALREADY COMPLETED:\n${accumulatedContext}\n\n---\n\n` : ''}
CURRENT ASSIGNMENT — ${step.title} (Pass ${i + 1} of ${steps.length}):
${fullStepDirective}

${
  isFinalPass
    ? `FINAL EDITORIAL REQUIREMENT: Assemble the definitive, publication-ready complete dossier in rich Markdown (# title including (${modeLabel}), ## major sections, clear tables where helpful, bulleted action takeaways). Preserve all exact planetary evidence, K08 prerequisite qualifiers, T06 convergence/divergence windows, and K10/T08 precision limits discovered in earlier passes, never invent probability percentages, and explicitly answer every user question.`
    : mode === 'western'
    ? `Produce a dense, accurate technical & strategic working brief for this pass with exact Tropical signs, Placidus houses, degrees, major aspects, Chiron/Node placements, and transit dates grounded in the Analytical Intelligence Dossier.`
    : `Produce a dense, accurate technical & strategic working brief for this pass with exact planetary signs, houses, degrees, Nakshatras, KP sub-lords, K08 deliverability qualifiers, and K10/T08 timing dates grounded in the Analytical Intelligence Dossier.`
}`;

      const passText = await deps.completeLlmPass({
        model: stepModel,
        maxTokens: runtime.reportPassMaxTokens,
        system: `${CORE_COUNCIL_CONSTITUTION}

SELECTED ASTROLOGY MODE: ${mode === 'western' ? 'Western Tropical (Placidus)' : 'Vedic Sidereal (Lahiri)'}

ADJUDICATED ANALYTICAL INTELLIGENCE DOSSIER (${modeLabel} · ${dossier.sourcePipeline}):
${dossier.structuredEvidenceBriefMarkdown}

${transitsText ? `\n${transitsText}` : ''}`,
        prompt,
      });

      if (!passText) {
        throw new Error(`Empty response on ${step.title}`);
      }

      stepOutputs.push({
        stepNumber: step.stepNumber || i + 1,
        title: step.title,
        content: passText,
        completedAt: new Date().toISOString(),
      });

      accumulatedContext = stepOutputs.map((s) => `### ${s.title}\n${s.content}`).join('\n\n');
    }

    const finalMarkdown = stepOutputs[stepOutputs.length - 1].content;

    await deps.updateOrder(orderId, {
      status: 'generating_pdf',
      progress_step: 'Typesetting PDF dossier & creating Chat follow-up thread',
      step_outputs_json: stepOutputs,
      final_markdown: finalMarkdown,
    });

    const birthSummary = `${profile.birth_date} ${profile.birth_time} · ${profile.birth_city}, ${profile.birth_country}`;
    const pdfModeLabel =
      mode === 'western' ? 'Western Astrology (Tropical)' : 'Vedic Astrology (Sidereal)';

    await deps.buildAndUploadPdf({
      orderId,
      userId: order.user_id,
      reportTitle: catalogItem.name,
      category: `${catalogItem.category} · ${pdfModeLabel}`,
      profileName: profile.name,
      birthSummary,
      finalMarkdown,
    });

    // Automatic Report-to-Chat preserving chartVersion + EntityRef[] citations + K10/T08 context
    let linkedConversationId: string | null = null;
    try {
      const introExcerpt = finalMarkdown.slice(0, 12000);
      const followups = await deps.generateFollowups({
        userQuestion:
          order.user_questions ||
          `Discuss key findings and timing windows in ${catalogItem.name}`,
        assistantAnswer: introExcerpt,
        languageSlug: languagePref,
      });

      const introMarkdown = `Your **${catalogItem.name} (${modeLabel})** for **${profile.name}** is ready. Below is the complete dossier loaded into our consultation context so you can ask follow-up questions about any timeline, planetary combination, or decision.\n\n---\n\n${finalMarkdown}`;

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
          pipeline: dossier.sourcePipeline,
          targetDomain: dossier.targetDomain,
          k10Hash: dossier.k10Hash,
          t08Hash: dossier.t08Hash,
          conclusionClass: dossier.conclusionClass,
          precisionCeiling: dossier.precisionCeiling,
          toolCallsExecuted: dossier.toolCallsExecuted,
          empiricalStatus: 'not_validated',
          compositeAuthorized: false,
        },
      };

      linkedConversationId = await deps.createReportFollowupConversation({
        userId: order.user_id,
        profileId: profile.id,
        orderId,
        title: `${catalogItem.name} (${modeLabel}) — ${profile.name}`.slice(0, 85),
        introMarkdown,
        wordCount: countWords(finalMarkdown),
        expertUsed: mode === 'western' ? 'western_astrologer' : 'vedic_astrologer',
        languageUsed: languagePref,
        followups,
        suggestionsPayload,
      });
    } catch (chatErr) {
      logger.warn('[reportWorker] Report-to-Chat link non-fatal error', { error: chatErr });
    }

    await deps.updateOrder(orderId, {
      status: 'completed',
      progress_step: 'Completed',
      step_outputs_json: stepOutputs,
      final_markdown: finalMarkdown,
      pdf_url: `/api/reports/orders/${orderId}/pdf`,
      linked_conversation_id: linkedConversationId,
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

    return { ok: true, dossier };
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
