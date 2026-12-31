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

import { scheduleBackgroundTask } from '../lib/backgroundTask';
import { getOperationalSecretValues, logger } from '../lib/logger';
import {
  enqueueReportOrderSignal,
  getReportQueueBinding,
  type ReportQueueWakeupReason,
} from '../lib/prepQueueProducer';
import { resolveConsultationRef } from '../../lib/instantClarityLifecycle';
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
  getChatbotConfig,
  getInstantClarityGlobalSettings,
  getResolvedOpenRouterRuntime,
  type AdaptiveCiConfig,
} from '../services/platformSettings';
import {
  classifyAdaptiveCiRouting,
  type AdaptiveCiEligibleCartridge,
  type AdaptiveCiRoutingInput,
  type AdaptiveCiRoutingResult,
  type LifeContextData,
} from '../services/intentRouter';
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
  shouldApplySignatureDossierFormat,
  SIGNATURE_DOSSIER_FORMAT_INSTRUCTIONS,
} from '../../lib/signatureDossier';
import {
  AUTOCORRECT_ADAPTIVE_CEILING,
  clampTokenBudgetToModel,
  DEFAULT_AUTOCORRECT_MAX_TOKENS,
  DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS,
  DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS,
  DEFAULT_POST_CORRECTION_VERIFICATION_MAX_TOKENS,
  DEFAULT_PRIMARY_SYNTHESIS_MAX_TOKENS,
  DEFAULT_VERIFICATION_MAX_TOKENS,
  normalizeInstantClarityVerificationMode,
  resolveEffectiveInstantClarityConfig,
  scrubReportOrderTraceSecrets,
  SYNTHESIS_ADAPTIVE_CEILING,
  VERIFIER_ADAPTIVE_CEILING,
  type ConsultationCiConfig,
  type ConsultationDeliverable,
  type CustomSpecialistRoutingSummary,
  type EffectiveInstantClarityConfig,
  type EffectiveInstantClarityConfigSources,
  type InstantClarityGlobalSettings,
  type InstantClarityReasoningEffort,
  type InstantClarityVerificationMode,
  type PromptComponentResolutionEntry,
  type PromptComponentResolutionStatus,
  type ReportOrderCheckpointInventory,
  type ReportOrderCostDisplayState,
  type ReportOrderLifecycleState,
  type ReportOrderPromptResolution,
  type ReportOrderTrace,
  type ReportOrderTraceProfileSnapshot,
  type ReportOrderTracePromptComponent,
  type ReportOrderTraceStage,
  type ReportOrderVerificationState,
  type SpecialistSelectionSource,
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
  buildFallbackReportSummaryCapsule,
  computeEscalatedSynthesisMaxTokens,
  formatDeliverablesDirectiveBlock,
  isFinishReasonTruncated,
  runDeterministicVerificationChecks,
  VerificationPipelineError,
  verifyAndAutoCorrectConsultation,
  type AutoCorrectOriginalMethodology,
  type DeterministicVerificationResult,
  type VerificationDefect,
  type VerificationErrorDetails,
  type VerificationJson,
} from '../services/instantClarityVerification';
import type { OrderProfileSnapshot } from '../services/instantClarityCheckout';

export const DEFAULT_REPORT_LEASE_SECONDS = 180;
export const DEFAULT_REPORT_RECOVERY_INTERVAL_MS = 5 * 60 * 1000;
export const DEFAULT_REPORT_DISPATCH_GRACE_SECONDS = 120;
export const DEFAULT_REPORT_SYNTHESIS_TIMEOUT_MS = 120_000;
export const DEFAULT_REPORT_VERIFY_TIMEOUT_MS = 90_000;
export const DEFAULT_REPORT_AUTOCORRECT_TIMEOUT_MS = 120_000;

export type ReportRecoveryMode = 'off' | 'dry_run' | 'active';

export interface ReportRecoveryConfig {
  mode: ReportRecoveryMode;
  cronEnabled: boolean;
  excludedOrderIds: Set<string>;
  minCreatedAtIso: string | null;
}

export interface ReportOrderFence {
  workerId: string;
  leaseToken: string | null;
  attemptCount: number | null;
}

export interface DerivedOrderLifecycle {
  lifecycleState: ReportOrderLifecycleState;
  isStale: boolean;
  staleReason: string | null;
  costDisplayState: ReportOrderCostDisplayState;
}

/**
 * Pure authoritative classifier for Instant Clarity order lifecycle, staleness,
 * and honest cost display state. Shared by Admin API routes and tests.
 */
export function deriveOrderLifecycleState(
  order: {
    status?: string | null;
    refunded_at?: string | null;
    cancelled_at?: string | null;
    recovery_hold?: boolean | null;
    lease_expires_at?: string | null;
    last_heartbeat_at?: string | null;
    last_progress_at?: string | null;
    dispatched_at?: string | null;
    dispatch_state?: string | null;
    queued_at?: string | null;
    created_at?: string | null;
    attempt_count?: number | null;
    generation_cost_usd?: number | string | null;
    cost_is_partial?: boolean | null;
  },
  nowMs = Date.now(),
  opts?: { staleProgressMs?: number; staleQueueMs?: number }
): DerivedOrderLifecycle {
  const status = String(order.status || '').toLowerCase();
  const staleProgressMs = opts?.staleProgressMs ?? 5 * 60 * 1000;
  const staleQueueMs = opts?.staleQueueMs ?? 5 * 60 * 1000;
  const hasCost =
    order.generation_cost_usd !== null &&
    order.generation_cost_usd !== undefined &&
    Number.isFinite(Number(order.generation_cost_usd));

  const costDisplayState: ReportOrderCostDisplayState = !hasCost
    ? 'not_recorded'
    : status === 'completed' && order.cost_is_partial !== true
      ? 'final'
      : order.cost_is_partial === true || status === 'processing' || status === 'queued'
        ? 'partial'
        : 'final';

  if (status === 'cancelled') {
    return {
      lifecycleState: order.refunded_at ? 'refunded' : 'cancelled',
      isStale: false,
      staleReason: null,
      costDisplayState,
    };
  }
  if (order.recovery_hold === true && status !== 'completed') {
    return {
      lifecycleState: 'held',
      isStale: false,
      staleReason: 'Operator recovery hold active (excluded from automatic retry/refund).',
      costDisplayState,
    };
  }
  if (order.refunded_at) {
    return { lifecycleState: 'refunded', isStale: false, staleReason: null, costDisplayState };
  }
  if (status === 'completed') {
    return { lifecycleState: 'completed', isStale: false, staleReason: null, costDisplayState };
  }
  if (status === 'failed') {
    return { lifecycleState: 'failed', isStale: false, staleReason: null, costDisplayState };
  }

  const leaseExpMs = order.lease_expires_at ? Date.parse(order.lease_expires_at) : NaN;
  const heartbeatMs = order.last_heartbeat_at ? Date.parse(order.last_heartbeat_at) : NaN;
  const progressMs = order.last_progress_at ? Date.parse(order.last_progress_at) : NaN;
  const attemptCount = Number(order.attempt_count || 0);

  if (status === 'processing') {
    if (Number.isFinite(leaseExpMs) && leaseExpMs <= nowMs) {
      return {
        lifecycleState: 'stalled',
        isStale: true,
        staleReason: `Lease expired at ${new Date(leaseExpMs).toISOString()}.`,
        costDisplayState,
      };
    }
    const latestSignalMs = Math.max(
      Number.isFinite(heartbeatMs) ? heartbeatMs : 0,
      Number.isFinite(progressMs) ? progressMs : 0
    );
    if (latestSignalMs > 0 && nowMs - latestSignalMs > staleProgressMs) {
      return {
        lifecycleState: 'stalled',
        isStale: true,
        staleReason: `No heartbeat or progress update for ${Math.round((nowMs - latestSignalMs) / 60_000)}m.`,
        costDisplayState,
      };
    }
    if (attemptCount > 1) {
      return {
        lifecycleState: 'recovering',
        isStale: false,
        staleReason: null,
        costDisplayState,
      };
    }
    return { lifecycleState: 'active', isStale: false, staleReason: null, costDisplayState };
  }

  // Queued state
  const dispatchState = String(order.dispatch_state || '').toLowerCase();
  if (dispatchState === 'failed') {
    return {
      lifecycleState: 'stalled',
      isStale: true,
      staleReason: 'Initial queue dispatch failed; order awaits safe retry or cancellation.',
      costDisplayState,
    };
  }
  const queueAnchorRaw = order.queued_at || order.dispatched_at || order.created_at;
  const queueAnchorMs = queueAnchorRaw ? Date.parse(queueAnchorRaw) : NaN;
  if (Number.isFinite(queueAnchorMs) && nowMs - queueAnchorMs > staleQueueMs) {
    return {
      lifecycleState: attemptCount > 0 ? 'stalled' : 'queued',
      isStale: true,
      staleReason: order.dispatched_at
        ? `Order has remained queued for ${Math.round((nowMs - queueAnchorMs) / 60_000)}m without active lease.`
        : `Order has remained undispatched for ${Math.round((nowMs - queueAnchorMs) / 60_000)}m without active lease.`,
      costDisplayState,
    };
  }
  if (attemptCount > 0) {
    return { lifecycleState: 'recovering', isStale: false, staleReason: null, costDisplayState };
  }
  return { lifecycleState: 'queued', isStale: false, staleReason: null, costDisplayState };
}

/**
 * Compute UTF-8 byte length using Web-standard TextEncoder (zero `node:*` imports).
 */
export function computeUtf8ByteSize(value: unknown): number {
  try {
    const json = typeof value === 'string' ? value : JSON.stringify(value ?? null);
    return new TextEncoder().encode(json).byteLength;
  } catch {
    return 0;
  }
}

export interface SaveOrderTraceOutcome {
  saved: boolean;
  action: 'inserted' | 'updated' | 'rejected_immutable' | 'error';
  reason?: string;
}

/**
 * Pure immutability-enforcing trace writer for `report_order_traces`.
 * - Rejects overwrites when an existing row has `is_final = true`.
 * - Updates existing live row (`is_final = false`) in place to avoid unbounded duplicate rows.
 * - Gracefully falls back when Migration 053 columns (`is_final`, `attempt_number`, `updated_at`)
 *   are not yet present in older databases.
 */
export async function saveOrderTraceWithStore(
  trace: ReportOrderTrace,
  store: {
    findLatestByOrderId(orderId: string): Promise<{
      id: string;
      is_final?: boolean | null;
      final_status?: string | null;
      attempt_number?: number | null;
    } | null>;
    updateById(id: string, payload: Record<string, unknown>): Promise<{ error?: { code?: string; message?: string } | null }>;
    insert(payload: Record<string, unknown>): Promise<{ error?: { code?: string; message?: string } | null }>;
  }
): Promise<SaveOrderTraceOutcome> {
  const isFinal =
    typeof trace.isFinal === 'boolean'
      ? trace.isFinal
      : trace.finalStatus === 'completed' || trace.finalStatus === 'failed';
  const attemptNumber = Math.max(1, Math.round(Number(trace.attemptNumber || 1)));
  const nowIso = new Date().toISOString();

  const existing = await store.findLatestByOrderId(trace.orderId);
  if (existing && existing.is_final === true) {
    logger.warn('[reportWorker] Refusing to overwrite immutable final report_order_traces row', {
      orderId: trace.orderId,
      existingTraceId: existing.id,
      incomingStatus: trace.finalStatus,
      incomingIsFinal: isFinal,
    });
    return {
      saved: false,
      action: 'rejected_immutable',
      reason: 'Existing trace row is finalized (is_final = true) and immutable.',
    };
  }

  const basePayload: Record<string, unknown> = {
    report_order_id: trace.orderId,
    user_id: trace.userId,
    schema_version: trace.schemaVersion,
    final_status: trace.finalStatus,
    error_code: trace.errorCode,
    trace_json: { ...trace, isFinal, attemptNumber },
    retention_expires_at: trace.retentionExpiresAt,
    captured_at: trace.capturedAt,
  };
  const extendedPayload: Record<string, unknown> = {
    ...basePayload,
    is_final: isFinal,
    attempt_number: attemptNumber,
    updated_at: nowIso,
  };

  if (existing && existing.id) {
    const updPayload: Record<string, unknown> = {
      schema_version: trace.schemaVersion,
      final_status: trace.finalStatus,
      error_code: trace.errorCode,
      trace_json: { ...trace, isFinal, attemptNumber },
      retention_expires_at: trace.retentionExpiresAt,
      captured_at: trace.capturedAt,
      is_final: isFinal,
      attempt_number: attemptNumber,
      updated_at: nowIso,
    };
    let updRes = await store.updateById(existing.id, updPayload);
    if (updRes.error && isMissingColumnError(updRes.error)) {
      const legacyUpd: Record<string, unknown> = {
        schema_version: trace.schemaVersion,
        final_status: trace.finalStatus,
        error_code: trace.errorCode,
        trace_json: { ...trace, isFinal, attemptNumber },
        retention_expires_at: trace.retentionExpiresAt,
        captured_at: trace.capturedAt,
      };
      updRes = await store.updateById(existing.id, legacyUpd);
    }
    if (updRes.error) {
      const msg = String(updRes.error.message || '');
      if (/immutable/i.test(msg)) {
        return { saved: false, action: 'rejected_immutable', reason: msg };
      }
      return { saved: false, action: 'error', reason: msg || 'update failed' };
    }
    return { saved: true, action: 'updated' };
  }

  let insRes = await store.insert(extendedPayload);
  if (insRes.error && isMissingColumnError(insRes.error)) {
    insRes = await store.insert(basePayload);
  }
  if (insRes.error) {
    return {
      saved: false,
      action: 'error',
      reason: String(insRes.error.message || 'insert failed'),
    };
  }
  return { saved: true, action: 'inserted' };
}

export class LeaseLostError extends Error {
  public readonly orderId: string;
  constructor(orderId: string, message = 'Worker lease was superseded by another owner.') {
    super(message);
    this.name = 'LeaseLostError';
    this.orderId = orderId;
  }
}

export interface ReportStageTelemetrySummary {
  stage: string;
  purpose: string;
  model: string | null;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  costUsd: number | null;
  cachedTokens?: number | null;
  reasoningTokens?: number | null;
  upstreamRequestId?: string | null;
  finishReason?: string | null;
  retryCount?: number;
  timedOut?: boolean;
  normalizedErrorCode?: string | null;
  durationMs: number;
  completedAt: string;
}

export interface ReportCheckpointState {
  version: 1;
  stageKey: string;
  updatedAt: string;
  primaryStepsValid: boolean;
  primaryCompletedCount: number;
  expectedPrimarySteps: number;
  legacySourceDetected?: boolean;
  archivedStepOutputs?: Array<{
    archivedAt: string;
    reason: string;
    stepOutputs: unknown;
  }>;
  lastAutoCorrectedMarkdown?: string | null;
  autoCorrectPasses?: number;
  recoveryAttemptsUsed?: number;
  verificationMode?: InstantClarityVerificationMode;
  verificationModeSource?: 'env_override' | 'checkpoint' | 'global';
  customSpecialistRouting?: {
    selectedSlugs: string[];
    routingSummary: CustomSpecialistRoutingSummary;
    resolvedAt: string;
  } | null;
  lastStageTelemetry?: ReportStageTelemetrySummary;
  costState?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    synthesisPasses: number;
    verificationCalls: number;
    verifierCalls?: number;
    adjudicationCalls?: number;
    autoCorrectCalls?: number;
    costUsd: number | null;
    anyCostMissing: boolean;
    costIsPartial: boolean;
  };
}

export interface ValidatedStepCheckpoint {
  status: 'complete' | 'partial' | 'empty' | 'corrupt';
  validSteps: StepOutputRecord[];
  reason: string | null;
  legacySourceDetected: boolean;
}

export interface StepOutputRecord {
  stepNumber: number;
  title: string;
  content: string;
  completedAt: string;
}

function safeRandomUuid(): string {
  const gCrypto = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (gCrypto && typeof gCrypto.randomUUID === 'function') {
    return gCrypto.randomUUID();
  }
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}-${Math.random().toString(16).slice(2, 10)}`;
}

function scheduleWebSafeBackground(task: () => Promise<void>): void {
  scheduleBackgroundTask(async () => {
    try {
      await task();
    } catch (err) {
      logger.warn('[reportWorker] Background task rejected (non-fatal)', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });
}

export function resolveReportStageTimeoutMs(
  purpose: 'synthesis' | 'verify' | 'adjudicate' | 'autocorrect' = 'synthesis',
  env: Record<string, string | undefined> = typeof process !== 'undefined' && process.env
    ? process.env
    : {}
): number {
  const stageKey =
    purpose === 'verify' || purpose === 'adjudicate'
      ? 'REPORT_VERIFY_TIMEOUT_MS'
      : purpose === 'autocorrect'
        ? 'REPORT_AUTOCORRECT_TIMEOUT_MS'
        : 'REPORT_SYNTHESIS_TIMEOUT_MS';
  const fallback =
    purpose === 'verify' || purpose === 'adjudicate'
      ? DEFAULT_REPORT_VERIFY_TIMEOUT_MS
      : purpose === 'autocorrect'
        ? DEFAULT_REPORT_AUTOCORRECT_TIMEOUT_MS
        : DEFAULT_REPORT_SYNTHESIS_TIMEOUT_MS;
  const raw = env[stageKey] || env.OPENROUTER_STAGE_TIMEOUT_MS;
  const parsed = raw ? Number(raw) : NaN;
  if (Number.isFinite(parsed) && parsed >= 1_000 && parsed <= 600_000) {
    return Math.floor(parsed);
  }
  return fallback;
}

export function parseReportRecoveryConfig(
  env: Record<string, string | undefined> = typeof process !== 'undefined' && process.env
    ? process.env
    : {}
): ReportRecoveryConfig {
  const rawMode = String(env.REPORT_RECOVERY_MODE || '').trim().toLowerCase();
  const mode: ReportRecoveryMode =
    rawMode === 'active' || rawMode === 'off' || rawMode === 'dry_run' ? rawMode : 'dry_run';
  const rawCron = String(env.REPORT_CRON_RECOVERY_ENABLED || '').trim().toLowerCase();
  const cronEnabled = rawCron === 'true' || rawCron === '1' || rawCron === 'yes';

  const excludedOrderIds = new Set<string>();
  const rawExcluded = String(env.REPORT_RECOVERY_EXCLUDED_ORDER_IDS || '').trim();
  if (rawExcluded) {
    for (const part of rawExcluded.split(',')) {
      const id = part.trim().toLowerCase();
      if (id) excludedOrderIds.add(id);
    }
  }

  let minCreatedAtIso: string | null = null;
  const rawCutover = String(env.REPORT_RECOVERY_MIN_CREATED_AT || '').trim();
  if (rawCutover) {
    const parsedMs = Date.parse(rawCutover);
    if (Number.isFinite(parsedMs)) {
      minCreatedAtIso = new Date(parsedMs).toISOString();
    }
  }

  return { mode, cronEnabled, excludedOrderIds, minCreatedAtIso };
}

export const DETERMINISTIC_BLOCKING_DEFECT_CODES = new Set<string>([
  'fabricated_probability',
  'composite_score',
  'rahu_ketu_isolation',
  'safety_non_fatalism',
  'nakshatra_lord_error',
  'dasha_chronology_error',
]);

/**
 * Resolves Instant Clarity verification mode once per order.
 * Precedence:
 *  1. `INSTANT_CLARITY_VERIFICATION_MODE` env var (when explicitly valid)
 *  2. Previously persisted order checkpoint mode (so mid-flight Admin toggles never mutate an active order)
 *  3. Global settings `verification_mode`
 *  4. Safe default `'deterministic_only'`
 */
export function resolveEffectiveVerificationMode(
  globalSettings: Partial<InstantClarityGlobalSettings> | null | undefined,
  env: Record<string, string | undefined> = typeof process !== 'undefined' && process.env
    ? process.env
    : {},
  checkpointMode?: InstantClarityVerificationMode | null
): {
  mode: InstantClarityVerificationMode;
  source: 'env_override' | 'checkpoint' | 'global';
} {
  const rawEnv = typeof env.INSTANT_CLARITY_VERIFICATION_MODE === 'string'
    ? env.INSTANT_CLARITY_VERIFICATION_MODE.trim().toLowerCase()
    : '';
  if (rawEnv === 'deterministic_only' || rawEnv === 'full_llm_verify_autocorrect') {
    return { mode: rawEnv, source: 'env_override' };
  }
  if (checkpointMode === 'deterministic_only' || checkpointMode === 'full_llm_verify_autocorrect') {
    return { mode: checkpointMode, source: 'checkpoint' };
  }
  return {
    mode: normalizeInstantClarityVerificationMode(
      globalSettings?.verification_mode,
      'deterministic_only'
    ),
    source: 'global',
  };
}

/**
 * Classifies deterministic check output into objective blocking defects vs
 * non-blocking warnings so valid reports are never discarded by fuzzy heuristics.
 */
export function classifyDeterministicIntegrityDefects(params: {
  markdown: string;
  deterministic: DeterministicVerificationResult;
  deliverables: ConsultationDeliverable[];
  finishReason?: string | null;
  minContentChars?: number;
}): {
  blockingDefects: VerificationDefect[];
  warnings: VerificationDefect[];
  retryHintDefects: VerificationDefect[];
  isEmptyOrTruncated: boolean;
  zeroRequiredDeliverablesMatched: boolean;
} {
  const minChars = params.minContentChars ?? 40;
  const trimmed = String(params.markdown || '').trim();
  const isTruncated = isFinishReasonTruncated(params.finishReason);
  const isEmpty = trimmed.length < minChars;
  const isEmptyOrTruncated = isEmpty || isTruncated;

  const blockingDefects: VerificationDefect[] = [];
  const warnings: VerificationDefect[] = [];
  const retryHintDefects: VerificationDefect[] = [];

  if (isEmpty) {
    blockingDefects.push({
      code: 'coverage_gap',
      severity: 'critical',
      message: `Synthesis output is empty or too short (${trimmed.length} chars < ${minChars} min).`,
    });
  } else if (isTruncated) {
    blockingDefects.push({
      code: 'coverage_gap',
      severity: 'critical',
      message: `Synthesis output terminated early due to output limit (finish_reason=${params.finishReason}).`,
    });
  }

  const requiredDeliverables = (params.deliverables || []).filter(
    (d) => d && d.required_for_verifier !== false
  );
  const requiredIds = new Set(requiredDeliverables.map((d) => d.id));
  const coveredRequiredCount = (params.deterministic.deliverablesCovered || []).filter((id) =>
    requiredIds.has(id)
  ).length;
  const zeroRequiredDeliverablesMatched =
    requiredDeliverables.length > 0 && coveredRequiredCount === 0;

  for (const defect of params.deterministic.defectsFound || []) {
    if (DETERMINISTIC_BLOCKING_DEFECT_CODES.has(defect.code)) {
      blockingDefects.push(defect);
    } else if (defect.code === 'missing_deliverable' && zeroRequiredDeliverablesMatched) {
      blockingDefects.push({
        ...defect,
        severity: 'critical',
        message: `${defect.message} (Zero required deliverables matched.)`,
      });
    } else {
      warnings.push(defect);
      if (defect.code === 'missing_deliverable' || defect.code === 'temporal_depth_gap') {
        retryHintDefects.push(defect);
      }
    }
  }

  return {
    blockingDefects,
    warnings,
    retryHintDefects,
    isEmptyOrTruncated,
    zeroRequiredDeliverablesMatched,
  };
}

/**
 * Validates both legacy `step_outputs_json` arrays (`[{ stepNumber, title, content, completedAt }]`)
 * and structured checkpoints without ever silently wiping valid prior work.
 */
export function validatePrimaryStepCheckpoint(
  rawStepOutputs: unknown,
  expectedStepCount: number
): ValidatedStepCheckpoint {
  const expected = Math.max(1, Math.floor(expectedStepCount || 1));
  if (rawStepOutputs === null || rawStepOutputs === undefined) {
    return { status: 'empty', validSteps: [], reason: null, legacySourceDetected: false };
  }
  if (!Array.isArray(rawStepOutputs)) {
    return {
      status: 'corrupt',
      validSteps: [],
      reason: 'step_outputs_json is not an array',
      legacySourceDetected: true,
    };
  }
  if (rawStepOutputs.length === 0) {
    return { status: 'empty', validSteps: [], reason: null, legacySourceDetected: false };
  }

  const seenStepNumbers = new Set<number>();
  const validSteps: StepOutputRecord[] = [];
  for (let i = 0; i < rawStepOutputs.length; i++) {
    const item = rawStepOutputs[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return {
        status: 'corrupt',
        validSteps: [],
        reason: `step_outputs_json[${i}] is not an object`,
        legacySourceDetected: true,
      };
    }
    const rec = item as Record<string, unknown>;
    const rawContent = typeof rec.content === 'string' ? rec.content : '';
    const trimmedContent = rawContent.trim();
    const rawTitle = typeof rec.title === 'string' ? rec.title.trim() : '';
    const stepNum =
      typeof rec.stepNumber === 'number' && Number.isInteger(rec.stepNumber) && rec.stepNumber >= 1
        ? rec.stepNumber
        : NaN;
    const completedAt =
      typeof rec.completedAt === 'string' && rec.completedAt.trim()
        ? rec.completedAt.trim()
        : new Date().toISOString();

    if (!Number.isInteger(stepNum)) {
      return {
        status: 'corrupt',
        validSteps: [],
        reason: `step_outputs_json[${i}] has invalid stepNumber`,
        legacySourceDetected: true,
      };
    }
    if (seenStepNumbers.has(stepNum)) {
      return {
        status: 'corrupt',
        validSteps: [],
        reason: `Duplicate stepNumber ${stepNum} in step_outputs_json`,
        legacySourceDetected: true,
      };
    }
    if (!rawTitle) {
      return {
        status: 'corrupt',
        validSteps: [],
        reason: `step_outputs_json[${i}] is missing title`,
        legacySourceDetected: true,
      };
    }
    if (trimmedContent.length < 40) {
      return {
        status: 'corrupt',
        validSteps: [],
        reason: `step_outputs_json[${i}] content is empty or truncated (${trimmedContent.length} chars)`,
        legacySourceDetected: true,
      };
    }

    seenStepNumbers.add(stepNum);
    validSteps.push({
      stepNumber: stepNum,
      title: rawTitle,
      content: rawContent,
      completedAt,
    });
  }

  validSteps.sort((a, b) => a.stepNumber - b.stepNumber);
  return {
    status: validSteps.length >= expected ? 'complete' : 'partial',
    validSteps,
    reason: null,
    legacySourceDetected: true,
  };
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
  is_test_order?: boolean | null;
  recovery_hold?: boolean | null;
  recovery_hold_reason?: string | null;
  recovery_hold_at?: string | null;
  charge_tx_id?: string | null;
  charge_reference_id?: string | null;
  refund_tx_id?: string | null;
  queued_at?: string | null;
  dispatched_at?: string | null;
  dispatch_state?: string | null;
  dispatch_attempts?: number | null;
  dispatch_last_attempt_at?: string | null;
  dispatch_last_error?: string | null;
  consultation_ref?: string | null;
  cancelled_at?: string | null;
  cancellation_reason?: string | null;
  last_progress_at?: string | null;
  stage_key?: string | null;
  stage_started_at?: string | null;
  lease_token?: string | null;
  cost_is_partial?: boolean | null;
  step_outputs_json?: unknown;
  checkpoint_json?: ReportCheckpointState | null;
  generation_tokens_json?: Partial<ReportTokenUsageTotals> | null;
  generation_cost_usd?: number | null;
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
  life_context_json?: LifeContextData | null;
}

export interface ReportCatalogRecord {
  id: string;
  slug?: string | null;
  name: string;
  category: string;
  price_credits?: number | null;
  is_active?: boolean | null;
  is_custom_order_template?: boolean | null;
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
  verifierCalls?: number;
  adjudicationCalls?: number;
  autoCorrectCalls?: number;
}

export interface ReportLlmCompletionOutput {
  text: string;
  model?: string | null;
  durationMs?: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  costUsd?: number | null;
  cachedTokens?: number | null;
  reasoningTokens?: number | null;
  upstreamRequestId?: string | null;
  finishReason?: string | null;
  retryCount?: number;
  timedOut?: boolean;
  normalizedErrorCode?: string | null;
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
  temporalSource?: string | null;
  temporalRegenerated?: boolean;
  temporalUnavailableReason?: string | null;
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
  purpose?: 'synthesis' | 'verify' | 'adjudicate' | 'autocorrect';
  timeoutMs?: number;
  abortSignal?: AbortSignal;
}

export interface ReportWorkerPersistenceAdapter {
  isLlmConfigured(): Promise<boolean>;
  getOrder(orderId: string): Promise<ReportOrderRecord | null>;
  getProfile(profileId: string): Promise<ReportProfileRecord | null>;
  getCatalogItem(catalogId: string): Promise<ReportCatalogRecord | null>;
  getUser(userId: string): Promise<ReportUserRecord | null>;
  updateOrder(orderId: string, fields: Record<string, unknown>): Promise<void>;
  updateOrderFenced?(
    orderId: string,
    fields: Record<string, unknown>,
    fence: ReportOrderFence
  ): Promise<boolean>;
  markOrderDispatched?(orderId: string, dispatchedAtIso: string): Promise<void>;
  refundCredits(params: { userId: string; amount: number; orderId: string }): Promise<void>;
  tryMarkRefunded?(orderId: string, reason: string, refundedAtIso: string): Promise<boolean>;
  refundOrderAtomic?(params: {
    orderId: string;
    reason: string;
    progressStep?: string;
    refundedAtIso?: string;
    allowCompleted?: boolean;
    expectedLeaseToken?: string | null;
    expectedAttemptCount?: number | null;
  }): Promise<{
    ok: boolean;
    outcome: string;
    refundTxId?: string | null;
    creditsRefunded?: number;
    balanceAfter?: number | null;
    refundedAt?: string | null;
    error?: string;
  }>;
  claimOrderLease?(
    orderId: string,
    workerId: string,
    leaseSeconds: number
  ): Promise<ReportOrderRecord | null>;
  heartbeatOrderLease?(
    orderId: string,
    workerId: string,
    leaseSeconds: number,
    fence?: ReportOrderFence
  ): Promise<boolean>;
  listExpiredLeaseOrders?(
    nowIso: string,
    limit?: number,
    options?: { includeStrandedQueuedBeforeIso?: string }
  ): Promise<ReportOrderRecord[]>;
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
    temporalSource?: string | null;
    temporalRegenerated?: boolean;
    temporalUnavailableReason?: string | null;
    bundleHash?: string | null;
    bundleVersion?: string | null;
    includesTemporal: boolean;
  } | null>;
  getGlobalSettings?(): Promise<InstantClarityGlobalSettings>;
  resolveMasterPrompt?(slug: string | null | undefined): Promise<ResolvedMasterPromptRecord>;
  getAdaptiveCiConfig?(): Promise<AdaptiveCiConfig | null>;
  routeCustomSpecialists?(input: AdaptiveCiRoutingInput): Promise<AdaptiveCiRoutingResult>;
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
    orderId?: string | null;
    userId?: string | null;
    astrologyMode?: string | null;
    traditionLabel?: string | null;
    category?: string | null;
  }): Promise<void>;
  sendFailedEmail?(params: {
    to: string;
    name?: string | null;
    reportTitle: string;
    profileName: string;
    appUrl: string;
    orderId?: string | null;
    userId?: string | null;
    astrologyMode?: string | null;
    traditionLabel?: string | null;
    category?: string | null;
    refundConfirmed: boolean;
    creditsRefunded?: number | null;
    reason?: string | null;
  }): Promise<void>;
  saveOrderTrace?(trace: ReportOrderTrace): Promise<void>;
}

const REPORT_ORDER_COLUMNS_P2_NO_SNAPSHOT =
  'id, user_id, profile_id, partner_profile_id, report_catalog_id, astrology_mode, user_questions, intake_answers_json, custom_question_text, custom_scope_accepted_at, batch_id, credits_charged, status, progress_step, linked_conversation_id, lease_owner, lease_expires_at, attempt_count, max_attempts, last_heartbeat_at, pdf_status, refunded_at, created_at';
const REPORT_ORDER_COLUMNS_P2 =
  'id, user_id, profile_id, partner_profile_id, profile_snapshot_json, partner_profile_snapshot_json, report_catalog_id, astrology_mode, user_questions, intake_answers_json, custom_question_text, custom_scope_accepted_at, batch_id, credits_charged, status, progress_step, linked_conversation_id, lease_owner, lease_expires_at, attempt_count, max_attempts, last_heartbeat_at, pdf_status, refunded_at, created_at';
const REPORT_ORDER_COLUMNS_P3 = `${REPORT_ORDER_COLUMNS_P2}, is_test_order, recovery_hold, recovery_hold_reason, recovery_hold_at, charge_tx_id, charge_reference_id, refund_tx_id, queued_at, dispatched_at, last_progress_at, stage_key, stage_started_at, lease_token, cost_is_partial`;
const REPORT_ORDER_COLUMNS_P4 = `${REPORT_ORDER_COLUMNS_P3}, consultation_ref, dispatch_state, dispatch_attempts, dispatch_last_attempt_at, dispatch_last_error, cancelled_at, cancellation_reason`;
const REPORT_ORDER_EXECUTION_COLUMNS_P3 = `${REPORT_ORDER_COLUMNS_P3}, step_outputs_json, checkpoint_json, generation_tokens_json, generation_cost_usd`;
const REPORT_ORDER_EXECUTION_COLUMNS_P4 = `${REPORT_ORDER_COLUMNS_P4}, step_outputs_json, checkpoint_json, generation_tokens_json, generation_cost_usd`;
const REPORT_ORDER_COLUMNS =
  'id, user_id, profile_id, report_catalog_id, astrology_mode, user_questions, credits_charged, status, progress_step, linked_conversation_id, created_at';
const REPORT_ORDER_COLUMNS_LEGACY =
  'id, user_id, profile_id, report_catalog_id, user_questions, credits_charged, status, progress_step, linked_conversation_id, created_at';
const REPORT_PROFILE_COLUMNS_LEGACY =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, updated_at, chart_json';
const REPORT_PROFILE_COLUMNS_WITH_ANALYTICAL_TS = `${REPORT_PROFILE_COLUMNS_LEGACY}, analytical_updated_at`;
const REPORT_PROFILE_COLUMNS_WITH_CANONICAL_ONLY = `${REPORT_PROFILE_COLUMNS_LEGACY}, canonical_layer_a_json`;
const REPORT_PROFILE_COLUMNS = `${REPORT_PROFILE_COLUMNS_LEGACY}, analytical_updated_at, canonical_layer_a_json, life_context_json`;
const REPORT_PROFILE_COLUMNS_NO_LIFE_CONTEXT = `${REPORT_PROFILE_COLUMNS_LEGACY}, analytical_updated_at, canonical_layer_a_json`;
const REPORT_CATALOG_COLUMNS_P2 =
  'id, slug, name, category, price_credits, is_active, is_custom_order_template, customer_question, prompt_chain_json, model_id, deliverables_json, ci_config_json, verification_config_json, internal_profile_tier';
const REPORT_CATALOG_COLUMNS = 'id, name, category, prompt_chain_json, model_id';

let cachedProcessWorkerPrefix: string | null = null;
let recoveryIntervalHandle: ReturnType<typeof setInterval> | null = null;

function getProcessWorkerPrefix(): string {
  if (!cachedProcessWorkerPrefix) {
    cachedProcessWorkerPrefix = `worker-${safeRandomUuid().slice(0, 8)}`;
  }
  return cachedProcessWorkerPrefix;
}

function makeWorkerId(): string {
  return `${getProcessWorkerPrefix()}-${safeRandomUuid().slice(0, 6)}`;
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
 * Durable async enqueue helper:
 *  - When `REPORT_QUEUE` is bound (Cloudflare HTTP Worker), emits a compact wake-up signal onto
 *    `cosmiccouncil-reports-queue` and stamps `dispatched_at` ONLY if send succeeds.
 *    If send fails, leaves `status='queued'` with null dispatch/lease for Cron recovery.
 *  - When `REPORT_QUEUE` is unavailable (Node.js dev / Express), falls back cleanly to in-process execution.
 */
export type ReportDispatchOutcome = 'sent' | 'sent_ack_uncertain' | 'failed' | 'local_fallback';

export interface ReportDispatchResult {
  outcome: ReportDispatchOutcome;
  attempts: number;
  error?: string | null;
}

function isMissingDispatchColumnError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return isMissingColumnError(err);
}

/**
 * Reliable, awaited queue dispatch for Instant Clarity orders.
 * - Persists durable dispatch_state / dispatch_attempts metadata (gracefully tolerates pre-057 schema).
 * - Performs one bounded retry on transient queue send failure.
 * - If queue delivery succeeds but DB acknowledgement fails, returns 'sent_ack_uncertain'
 *   (NEVER triggers an automatic refund on uncertain dispatch!).
 * - When no REPORT_QUEUE binding is present (local Node dev), attaches background execution
 *   through `scheduleBackgroundTask` (`ctx.waitUntil` in Workers).
 */
export async function enqueueReportOrderAsync(
  orderId: string,
  appOrigin?: string,
  astrologyMode?: 'vedic' | 'western',
  reason: ReportQueueWakeupReason = 'order_created',
  options?: {
    sendSignal?: typeof enqueueReportOrderSignal;
    hasQueueBinding?: () => boolean;
    onPersistDispatchState?: (patch: {
      dispatch_state: 'sending' | 'sent' | 'failed' | 'local_fallback';
      dispatch_attempts?: number;
      dispatch_last_attempt_at?: string;
      dispatch_last_error?: string | null;
      dispatched_at?: string;
    }) => Promise<{ ok: boolean; error?: string | null }>;
    maxSendAttempts?: number;
    retryDelayMs?: number;
    initialDispatchAttempts?: number;
    localFallbackRunner?: () => Promise<void>;
  }
): Promise<ReportDispatchOutcome> {
  const hasBinding = options?.hasQueueBinding ?? (() => Boolean(getReportQueueBinding()));
  const sendSignal = options?.sendSignal ?? enqueueReportOrderSignal;
  const maxSendAttempts = Math.max(1, Math.min(3, options?.maxSendAttempts ?? 2));
  const retryDelayMs = Math.max(0, Math.min(1000, options?.retryDelayMs ?? 120));
  const baseAttempts = Math.max(
    0,
    Math.floor(
      typeof options?.initialDispatchAttempts === 'number' &&
        Number.isFinite(options.initialDispatchAttempts)
        ? options.initialDispatchAttempts
        : 0
    )
  );

  const persistState = async (patch: {
    dispatch_state: 'sending' | 'sent' | 'failed' | 'local_fallback';
    dispatch_attempts?: number;
    dispatch_last_attempt_at?: string;
    dispatch_last_error?: string | null;
    dispatched_at?: string;
  }): Promise<{ ok: boolean; error?: string | null }> => {
    if (options?.onPersistDispatchState) {
      return options.onPersistDispatchState(patch);
    }
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) return { ok: true };
    const upd = await supabaseAdmin
      .from('report_orders')
      .update(patch)
      .eq('id', orderId)
      .eq('status', 'queued');
    if (upd.error) {
      if (isMissingDispatchColumnError(upd.error) && patch.dispatched_at) {
        // Pre-057 schema fallback: stamp dispatched_at only
        const legacyUpd = await supabaseAdmin
          .from('report_orders')
          .update({ dispatched_at: patch.dispatched_at })
          .eq('id', orderId)
          .eq('status', 'queued');
        if (legacyUpd.error && !isMissingColumnError(legacyUpd.error)) {
          return { ok: false, error: legacyUpd.error.message };
        }
        return { ok: true };
      }
      if (isMissingDispatchColumnError(upd.error)) {
        return { ok: true };
      }
      return { ok: false, error: upd.error.message };
    }
    return { ok: true };
  };

  if (hasBinding()) {
    let lastError: string | null = null;
    for (let attempt = 1; attempt <= maxSendAttempts; attempt++) {
      const totalAttempt = baseAttempts + attempt;
      const attemptIso = new Date().toISOString();
      await persistState({
        dispatch_state: 'sending',
        dispatch_attempts: totalAttempt,
        dispatch_last_attempt_at: attemptIso,
      }).catch(() => ({ ok: false, error: 'persist_sending_failed' }));

      let signalOutcome: 'sent' | 'unavailable' | 'failed' = 'failed';
      try {
        signalOutcome = await sendSignal({
          orderId,
          appOrigin,
          astrologyMode,
          reason,
          attemptHint: totalAttempt,
        });
      } catch (sendErr) {
        lastError = sendErr instanceof Error ? sendErr.message : String(sendErr);
        signalOutcome = 'failed';
      }

      if (signalOutcome === 'sent') {
        const ackIso = new Date().toISOString();
        const ackRes = await persistState({
          dispatch_state: 'sent',
          dispatch_attempts: totalAttempt,
          dispatch_last_attempt_at: ackIso,
          dispatch_last_error: null,
          dispatched_at: ackIso,
        }).catch((err) => ({
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        }));
        if (!ackRes.ok) {
          logger.warn(
            '[reportWorker] REPORT_QUEUE send succeeded but dispatched_at acknowledgement failed (order NOT refunded)',
            { orderId, reason, attempt, error: ackRes.error }
          );
          return 'sent_ack_uncertain';
        }
        return 'sent';
      }

      if (signalOutcome === 'unavailable') {
        lastError = 'REPORT_QUEUE binding unavailable during dispatch';
        break;
      }

      lastError = lastError || 'REPORT_QUEUE.send returned failed';
      if (attempt < maxSendAttempts && retryDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs * attempt));
      }
    }

    await persistState({
      dispatch_state: 'failed',
      dispatch_last_attempt_at: new Date().toISOString(),
      dispatch_last_error: (lastError || 'Queue send failed').slice(0, 300),
    }).catch(() => ({ ok: false }));

    logger.error(
      '[reportWorker] REPORT_QUEUE dispatch failed after bounded retries; order remains queued for reconciliation (NOT refunded)',
      { orderId, reason, maxSendAttempts, error: lastError }
    );
    return 'failed';
  }

  // Local Node dev / non-Queue environment: run via waitUntil-aware background scheduler
  await persistState({
    dispatch_state: 'local_fallback',
    dispatch_last_attempt_at: new Date().toISOString(),
  }).catch(() => ({ ok: false }));

  const runner =
    options?.localFallbackRunner ??
    (async () => {
      await processReportOrder(orderId, appOrigin, astrologyMode);
    });
  scheduleWebSafeBackground(runner);
  return 'local_fallback';
}

/**
 * WaitUntil-safe wrapper around `enqueueReportOrderAsync`.
 * Callers on critical fulfilment paths (checkout, retry, admin test, recovery)
 * MUST await `enqueueReportOrderAsync` directly instead of calling this wrapper.
 */
export function enqueueReportOrder(
  orderId: string,
  appOrigin?: string,
  astrologyMode?: 'vedic' | 'western',
  reason: ReportQueueWakeupReason = 'order_created'
): void {
  scheduleWebSafeBackground(async () => {
    try {
      await enqueueReportOrderAsync(orderId, appOrigin, astrologyMode, reason);
    } catch (err) {
      logger.warn('[reportWorker] Enqueue dispatch error (order remains queued for recovery)', {
        orderId,
        error: err instanceof Error ? err.message : String(err),
      });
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
      temporalSource: loadedSheet.temporalSource ?? null,
      temporalRegenerated: Boolean(loadedSheet.temporalRegenerated),
      temporalUnavailableReason: loadedSheet.temporalUnavailableReason ?? null,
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
      const execP4Res = await supabaseAdmin
        .from('report_orders')
        .select(REPORT_ORDER_EXECUTION_COLUMNS_P4)
        .eq('id', orderId)
        .maybeSingle();
      if (!execP4Res.error) return (execP4Res.data as unknown as ReportOrderRecord | null) ?? null;

      if (isMissingColumnError(execP4Res.error)) {
        const execRes = await supabaseAdmin
          .from('report_orders')
          .select(REPORT_ORDER_EXECUTION_COLUMNS_P3)
          .eq('id', orderId)
          .maybeSingle();
        if (!execRes.error) return (execRes.data as unknown as ReportOrderRecord | null) ?? null;

        if (isMissingColumnError(execRes.error)) {
          const p3Res = await supabaseAdmin
            .from('report_orders')
            .select(REPORT_ORDER_COLUMNS_P3)
            .eq('id', orderId)
            .maybeSingle();
          if (!p3Res.error) return (p3Res.data as unknown as ReportOrderRecord | null) ?? null;
          if (isMissingColumnError(p3Res.error)) {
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
          }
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
        const missingLife = /life_context_json/i.test(msg);
        const retryCols =
          missingLife && !missingTs && !missingCan
            ? REPORT_PROFILE_COLUMNS_NO_LIFE_CONTEXT
            : missingTs && !missingCan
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
          'charge_tx_id',
          'charge_reference_id',
          'refund_tx_id',
          'recovery_hold',
          'recovery_hold_reason',
          'recovery_hold_at',
          'queued_at',
          'dispatched_at',
          'last_progress_at',
          'stage_key',
          'stage_started_at',
          'lease_token',
          'checkpoint_json',
          'cost_is_partial',
        ]) {
          delete safeFields[col];
        }
        if (Object.keys(safeFields).length > 0) {
          await supabaseAdmin.from('report_orders').update(safeFields).eq('id', orderId);
        }
      }
    },

    async updateOrderFenced(orderId, fields, fence) {
      let query = supabaseAdmin
        .from('report_orders')
        .update(fields)
        .eq('id', orderId)
        .not('status', 'in', '(completed,failed,cancelled)');
      if (fence.leaseToken) {
        query = query.eq('lease_token', fence.leaseToken);
      } else if (fence.workerId) {
        query = query.eq('lease_owner', fence.workerId);
      }
      if (typeof fence.attemptCount === 'number' && Number.isFinite(fence.attemptCount)) {
        query = query.eq('attempt_count', fence.attemptCount);
      }
      const res = await query.select('id').maybeSingle();
      if (res.error) {
        if (isMissingColumnError(res.error)) {
          const safeFields = { ...fields };
          for (const col of [
            'queued_at',
            'dispatched_at',
            'last_progress_at',
            'stage_key',
            'stage_started_at',
            'lease_token',
            'checkpoint_json',
            'cost_is_partial',
          ]) {
            delete safeFields[col];
          }
          if (Object.keys(safeFields).length === 0) return true;
          let fallbackQuery = supabaseAdmin
            .from('report_orders')
            .update(safeFields)
            .eq('id', orderId);
          if (fence.workerId) {
            fallbackQuery = fallbackQuery.eq('lease_owner', fence.workerId);
          }
          const fbRes = await fallbackQuery.select('id').maybeSingle();
          if (fbRes.error) return false;
          return Boolean(fbRes.data?.id);
        }
        return false;
      }
      return Boolean(res.data?.id);
    },

    async markOrderDispatched(orderId, dispatchedAtIso) {
      const res = await supabaseAdmin
        .from('report_orders')
        .update({ dispatched_at: dispatchedAtIso })
        .eq('id', orderId)
        .eq('status', 'queued');
      if (res.error && !isMissingColumnError(res.error)) {
        logger.warn('[reportWorker] Non-fatal markOrderDispatched error', {
          orderId,
          error: res.error.message,
        });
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

    async refundOrderAtomic({
      orderId,
      reason,
      progressStep,
      refundedAtIso,
      allowCompleted,
      expectedLeaseToken,
      expectedAttemptCount,
    }) {
      const { data, error } = await supabaseAdmin.rpc('refund_report_order_atomic', {
        p_order_id: orderId,
        p_reason: reason,
        p_progress_step: progressStep ?? 'Failed — credits refunded automatically',
        p_refunded_at: refundedAtIso ?? new Date().toISOString(),
        p_allow_completed: allowCompleted === true,
        p_expected_lease_token: expectedLeaseToken ?? null,
        p_expected_attempt_count:
          typeof expectedAttemptCount === 'number' && Number.isFinite(expectedAttemptCount)
            ? expectedAttemptCount
            : null,
        p_is_admin_override: false,
        p_actor_id: null,
      });

      if (error || !data || typeof data !== 'object') {
        logger.error('[reportWorker] refund_report_order_atomic RPC failed (no fallback)', {
          orderId,
          code: error?.code,
          error: error?.message,
        });
        return {
          ok: false,
          outcome: 'rpc_error',
          error:
            error?.code === '42883'
              ? 'refund_report_order_atomic RPC missing — apply Migration 053'
              : error?.message || 'Atomic refund RPC failed',
        };
      }

      const payload = data as Record<string, unknown>;
      return {
        ok: payload.ok === true,
        outcome: String(payload.outcome || (payload.ok === true ? 'refunded' : 'failed')),
        refundTxId: typeof payload.refund_tx_id === 'string' ? payload.refund_tx_id : null,
        creditsRefunded:
          typeof payload.credits_refunded === 'number' ? payload.credits_refunded : undefined,
        balanceAfter: typeof payload.balance_after === 'number' ? payload.balance_after : null,
        refundedAt: typeof payload.refunded_at === 'string' ? payload.refunded_at : null,
        error: typeof payload.error === 'string' ? payload.error : undefined,
      };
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

      let orderSelectColumns = REPORT_ORDER_EXECUTION_COLUMNS_P4;
      let hasRecoveryHoldColumn = true;
      let curRes = await supabaseAdmin
        .from('report_orders')
        .select(orderSelectColumns)
        .eq('id', orderId)
        .maybeSingle();

      if (curRes.error && isMissingColumnError(curRes.error)) {
        orderSelectColumns = REPORT_ORDER_EXECUTION_COLUMNS_P3;
        curRes = await supabaseAdmin
          .from('report_orders')
          .select(orderSelectColumns)
          .eq('id', orderId)
          .maybeSingle();
      }

      if (curRes.error && isMissingColumnError(curRes.error)) {
        orderSelectColumns = REPORT_ORDER_COLUMNS_P3;
        curRes = await supabaseAdmin
          .from('report_orders')
          .select(orderSelectColumns)
          .eq('id', orderId)
          .maybeSingle();
      }

      if (curRes.error && isMissingColumnError(curRes.error)) {
        hasRecoveryHoldColumn = false;
        orderSelectColumns = REPORT_ORDER_COLUMNS_P2;
        curRes = await supabaseAdmin
          .from('report_orders')
          .select(orderSelectColumns)
          .eq('id', orderId)
          .maybeSingle();
      }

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
          if (row.recovery_hold === true) return null;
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
      if (cur.recovery_hold === true) {
        logger.warn('[reportWorker] Skipping lease claim — order is on recovery_hold', { orderId });
        return null;
      }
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

      // Atomic CAS guard on status + attempt_count + recovery_hold=false + expired/empty lease
      const claimPayload: Record<string, unknown> = {
        status: 'processing',
        lease_owner: workerId,
        lease_expires_at: leaseExpiresIso,
        last_heartbeat_at: nowIso,
        attempt_count: attempts + 1,
      };
      if (hasRecoveryHoldColumn) {
        claimPayload.lease_token = safeRandomUuid();
        claimPayload.last_progress_at = nowIso;
      }

      let updateQuery = supabaseAdmin
        .from('report_orders')
        .update(claimPayload)
        .eq('id', orderId)
        .eq('status', cur.status)
        .eq('attempt_count', attempts);

      if (hasRecoveryHoldColumn) {
        updateQuery = updateQuery.eq('recovery_hold', false);
      }

      if (cur.lease_expires_at) {
        updateQuery = updateQuery.lt('lease_expires_at', nowIso);
      } else {
        updateQuery = updateQuery.is('lease_expires_at', null);
      }

      const claimRes = await updateQuery.select(orderSelectColumns).maybeSingle();
      if (claimRes.error || !claimRes.data) return null;
      return claimRes.data as unknown as ReportOrderRecord;
    },

    async heartbeatOrderLease(orderId, workerId, leaseSeconds, fence) {
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const leaseExpiresIso = new Date(nowMs + Math.max(30, leaseSeconds) * 1000).toISOString();
      let query = supabaseAdmin
        .from('report_orders')
        .update({
          lease_expires_at: leaseExpiresIso,
          last_heartbeat_at: nowIso,
        })
        .eq('id', orderId);
      if (fence?.leaseToken) {
        query = query.eq('lease_token', fence.leaseToken);
      } else {
        query = query.eq('lease_owner', workerId);
      }
      const res = await query.select('id').maybeSingle();
      if (res.error) return false;
      return Boolean(res.data?.id);
    },

    async listExpiredLeaseOrders(nowIso, limit = 25, options) {
      const seen = new Set<string>();
      const combined: ReportOrderRecord[] = [];

      let expiredRes = await supabaseAdmin
        .from('report_orders')
        .select(REPORT_ORDER_COLUMNS_P4)
        .in('status', ['queued', 'processing'])
        .eq('recovery_hold', false)
        .is('refunded_at', null)
        .lt('lease_expires_at', nowIso)
        .order('lease_expires_at', { ascending: true })
        .limit(limit);

      if (expiredRes.error && isMissingColumnError(expiredRes.error)) {
        expiredRes = await supabaseAdmin
          .from('report_orders')
          .select(REPORT_ORDER_COLUMNS_P3)
          .in('status', ['queued', 'processing'])
          .eq('recovery_hold', false)
          .is('refunded_at', null)
          .lt('lease_expires_at', nowIso)
          .order('lease_expires_at', { ascending: true })
          .limit(limit);
      }

      if (expiredRes.error) {
        if (isMissingColumnError(expiredRes.error)) {
          // FAIL CLOSED: Never scan/requeue expired orders before recovery_hold exists (Migration 053)
          logger.warn(
            '[reportWorker] Expired-lease recovery skipped (fail-closed): recovery_hold column missing. Apply Migration 053.',
            { code: expiredRes.error.code, message: expiredRes.error.message }
          );
          return [];
        }
        return [];
      }

      for (const row of (expiredRes.data || []) as unknown as ReportOrderRecord[]) {
        if (
          row.recovery_hold === true ||
          row.status === 'cancelled' ||
          row.status === 'completed' ||
          Boolean(row.refunded_at) ||
          seen.has(row.id)
        ) {
          continue;
        }
        seen.add(row.id);
        combined.push(row);
      }

      // Also scan stranded `queued` orders whose initial dispatch never ran or stalled with null lease
      const strandedCutoffIso =
        options?.includeStrandedQueuedBeforeIso ||
        new Date(Date.parse(nowIso) - DEFAULT_REPORT_DISPATCH_GRACE_SECONDS * 1000).toISOString();
      if (combined.length < limit) {
        const remaining = limit - combined.length;
        let strandedRes = await supabaseAdmin
          .from('report_orders')
          .select(REPORT_ORDER_COLUMNS_P4)
          .eq('status', 'queued')
          .eq('recovery_hold', false)
          .is('refunded_at', null)
          .is('lease_expires_at', null)
          .or(`dispatched_at.is.null,dispatched_at.lt.${strandedCutoffIso}`)
          .lt('created_at', strandedCutoffIso)
          .order('created_at', { ascending: true })
          .limit(remaining);

        if (strandedRes.error && isMissingColumnError(strandedRes.error)) {
          strandedRes = await supabaseAdmin
            .from('report_orders')
            .select(REPORT_ORDER_COLUMNS_P3)
            .eq('status', 'queued')
            .eq('recovery_hold', false)
            .is('refunded_at', null)
            .is('lease_expires_at', null)
            .or(`dispatched_at.is.null,dispatched_at.lt.${strandedCutoffIso}`)
            .lt('created_at', strandedCutoffIso)
            .order('created_at', { ascending: true })
            .limit(remaining);
        }

        if (!strandedRes.error && Array.isArray(strandedRes.data)) {
          for (const row of strandedRes.data as unknown as ReportOrderRecord[]) {
            if (
              row.recovery_hold === true ||
              row.status === 'cancelled' ||
              row.status === 'completed' ||
              Boolean(row.refunded_at) ||
              seen.has(row.id)
            ) {
              continue;
            }
            seen.add(row.id);
            combined.push(row);
          }
        }
      }

      return combined;
    },

    async requeueOrder(orderId, nextStep) {
      const res = await supabaseAdmin
        .from('report_orders')
        .update({
          status: 'queued',
          progress_step: nextStep,
          lease_owner: null,
          lease_expires_at: null,
          lease_token: null,
        })
        .eq('id', orderId)
        .in('status', ['queued', 'processing'])
        .eq('recovery_hold', false)
        .select('id')
        .maybeSingle();
      if (res.error) {
        if (isMissingColumnError(res.error)) {
          logger.warn(
            '[reportWorker] Requeue skipped (fail-closed): recovery_hold column missing. Apply Migration 053.',
            { orderId, code: res.error.code }
          );
        }
        return false;
      }
      return Boolean(res.data?.id);
    },

    getToolkitRepository(profile) {
      return createSupabaseToolkitRepository(profile);
    },

    async loadReportMarkdownSheet({ profile, userId, mode, sheetMode, domain, includesTemporal, targetDateIso }) {
      if (mode !== 'vedic') return null;
      const desiredMode: MarkdownRenderMode = sheetMode || (domain ? 'domain' : 'full');
      const wantTemporal = includesTemporal !== false;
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
        includeTemporal: wantTemporal,
        regenerateTemporalIfMissing: wantTemporal,
        profileLabel: profile.short_name || profile.name,
      });
      if (!bundle?.combinedMarkdown) return null;
      return {
        mode: bundle.mode,
        domain: bundle.domain,
        markdown: bundle.combinedMarkdown,
        natalMarkdown: bundle.natalMarkdown,
        temporalMarkdown: bundle.temporalMarkdown,
        temporalSource: bundle.temporalSource ?? null,
        temporalRegenerated: Boolean(bundle.temporalRegenerated),
        temporalUnavailableReason: bundle.temporalUnavailableReason ?? null,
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

    async getAdaptiveCiConfig() {
      const cfg = await getChatbotConfig();
      return cfg.adaptive_ci_config ?? null;
    },

    routeCustomSpecialists(input) {
      return classifyAdaptiveCiRouting(input);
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
      purpose,
      timeoutMs,
      abortSignal,
    }) {
      const stageTimeoutMs = timeoutMs ?? resolveReportStageTimeoutMs(purpose ?? 'synthesis');
      const controller = !abortSignal ? new AbortController() : null;
      const timer = controller
        ? setTimeout(() => {
            controller.abort(new Error(`Stage timeout after ${stageTimeoutMs}ms (${purpose ?? 'synthesis'})`));
          }, stageTimeoutMs)
        : null;
      try {
        const completion = await createOpenRouterCompletion({
          model,
          maxTokens,
          system,
          messages: [{ role: 'user', content: prompt }],
          temperature: temperature ?? (jsonMode ? 0.1 : 0.4),
          reasoningEffort,
          disableReasoning,
          jsonMode,
          abortSignal: abortSignal ?? controller?.signal,
        });
        return completion.text.trim();
      } finally {
        if (timer) clearTimeout(timer);
      }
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
      purpose,
      timeoutMs,
      abortSignal,
    }) {
      const stageTimeoutMs = timeoutMs ?? resolveReportStageTimeoutMs(purpose ?? 'synthesis');
      const controller = !abortSignal ? new AbortController() : null;
      const timer = controller
        ? setTimeout(() => {
            controller.abort(new Error(`Stage timeout after ${stageTimeoutMs}ms (${purpose ?? 'synthesis'})`));
          }, stageTimeoutMs)
        : null;
      try {
        const completion = await createOpenRouterCompletion({
          model,
          maxTokens,
          system,
          messages: [{ role: 'user', content: prompt }],
          temperature: temperature ?? (jsonMode ? 0.1 : 0.4),
          reasoningEffort,
          disableReasoning,
          jsonMode,
          abortSignal: abortSignal ?? controller?.signal,
        });
        return {
          text: completion.text.trim(),
          promptTokens: completion.usage.promptTokens,
          completionTokens: completion.usage.completionTokens,
          totalTokens: completion.usage.totalTokens,
          costUsd: completion.usage.actualCostUsd,
          cachedTokens: completion.cachedTokens ?? completion.usage.cachedTokens ?? null,
          reasoningTokens: completion.reasoningTokens ?? completion.usage.reasoningTokens ?? null,
          upstreamRequestId: completion.upstreamRequestId ?? completion.usage.upstreamRequestId ?? null,
          finishReason: completion.finishReason ?? null,
          retryCount: completion.retryCount ?? completion.usage.retryCount ?? 0,
          timedOut: completion.timedOut ?? completion.usage.timedOut ?? false,
          normalizedErrorCode:
            completion.normalizedErrorCode ?? completion.usage.normalizedErrorCode ?? null,
        };
      } finally {
        if (timer) clearTimeout(timer);
      }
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

    scheduleBackgroundTask: scheduleWebSafeBackground,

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

    async sendReadyEmail({
      to,
      name,
      reportTitle,
      profileName,
      appUrl,
      orderId,
      userId,
      astrologyMode,
      traditionLabel,
      category,
    }) {
      const [{ emitLifecycleEvent }, { resolveConsultationTraditionLabel }] = await Promise.all([
        import('../services/notifications'),
        import('../../lib/notifications'),
      ]);
      const resolvedTradition = resolveConsultationTraditionLabel({
        astrologyMode,
        traditionLabel,
        category,
      });
      await emitLifecycleEvent({
        eventKey: 'consultation.published',
        userId: userId || null,
        recipientEmail: to,
        dedupeKey: orderId ? `consultation.published:${orderId}` : `consultation.published:${to}:${reportTitle}`,
        appUrl,
        actionUrl: orderId ? `/app/reports/${orderId}` : '/app/reports',
        vars: {
          userName: name || 'Seeker',
          reportTitle,
          profileName,
          traditionLabel: resolvedTradition,
          category: category || resolvedTradition,
          orderId: orderId || '',
        },
        metadata: {
          orderId: orderId || null,
          astrologyMode: astrologyMode || null,
          traditionLabel: resolvedTradition,
        },
      });
    },

    async sendFailedEmail({
      to,
      name,
      reportTitle,
      profileName,
      appUrl,
      orderId,
      userId,
      astrologyMode,
      traditionLabel,
      category,
      refundConfirmed,
      creditsRefunded,
      reason,
    }) {
      const [{ emitLifecycleEvent }, { resolveConsultationTraditionLabel }] = await Promise.all([
        import('../services/notifications'),
        import('../../lib/notifications'),
      ]);
      const resolvedTradition = resolveConsultationTraditionLabel({
        astrologyMode,
        traditionLabel,
        category,
      });
      const usdAmount =
        typeof creditsRefunded === 'number' && creditsRefunded > 0
          ? `$${(creditsRefunded / 1000).toFixed(2)}`
          : null;
      const refundStatusText = refundConfirmed
        ? usdAmount
          ? `${usdAmount} has been refunded to your CosmicCouncil wallet balance automatically.`
          : 'Your order balance has been refunded to your CosmicCouncil wallet automatically.'
        : 'A refund has not yet been confirmed. Our team is reviewing this order so your balance is handled accurately.';

      await emitLifecycleEvent({
        eventKey: 'consultation.failed',
        userId: userId || null,
        recipientEmail: to,
        dedupeKey: orderId ? `consultation.failed:${orderId}` : `consultation.failed:${to}:${reportTitle}`,
        appUrl,
        actionUrl: orderId ? `/app/reports/${orderId}` : '/app/reports',
        vars: {
          userName: name || 'Seeker',
          reportTitle,
          profileName,
          traditionLabel: resolvedTradition,
          orderId: orderId || '',
          refundStatusText,
          amountFormatted: usdAmount || '',
          reason: reason || 'Processing could not be completed.',
        },
        metadata: {
          orderId: orderId || null,
          refundConfirmed: Boolean(refundConfirmed),
          creditsRefunded: creditsRefunded ?? 0,
        },
      });

      if (refundConfirmed && typeof creditsRefunded === 'number' && creditsRefunded > 0) {
        await emitLifecycleEvent({
          eventKey: 'refund.completed',
          userId: userId || null,
          recipientEmail: to,
          dedupeKey: orderId ? `refund.completed:${orderId}` : `refund.completed:${to}:${creditsRefunded}`,
          appUrl,
          actionUrl: '/app/billing',
          vars: {
            userName: name || 'Seeker',
            amountFormatted: usdAmount || '',
            creditsAmount: creditsRefunded.toLocaleString(),
            reason: `Refund for incomplete consultation: ${reportTitle}`,
            referenceId: orderId || '',
          },
          metadata: { orderId: orderId || null },
        });
      }
    },

    async saveOrderTrace(trace) {
      try {
        const outcome = await saveOrderTraceWithStore(trace, {
          async findLatestByOrderId(orderId) {
            let res = await supabaseAdmin
              .from('report_order_traces')
              .select('id, is_final, final_status, attempt_number')
              .eq('report_order_id', orderId)
              .order('captured_at', { ascending: false })
              .limit(1)
              .maybeSingle();
            if (res.error && isMissingColumnError(res.error)) {
              res = (await supabaseAdmin
                .from('report_order_traces')
                .select('id, final_status')
                .eq('report_order_id', orderId)
                .order('captured_at', { ascending: false })
                .limit(1)
                .maybeSingle()) as typeof res;
            }
            if (res.error || !res.data) return null;
            return res.data as {
              id: string;
              is_final?: boolean | null;
              final_status?: string | null;
              attempt_number?: number | null;
            };
          },
          async updateById(id, payload) {
            const { error } = await supabaseAdmin
              .from('report_order_traces')
              .update(payload)
              .eq('id', id);
            return { error };
          },
          async insert(payload) {
            const { error } = await supabaseAdmin.from('report_order_traces').insert(payload);
            return { error };
          },
        });
        if (!outcome.saved && outcome.action === 'error') {
          logger.warn('[reportWorker] Failed to persist report_order_traces row (non-fatal)', {
            orderId: trace.orderId,
            reason: outcome.reason,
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
    recoveryConfig?: ReportRecoveryConfig;
    skipUndispatchedQueued?: boolean;
    onRequeue?: (order: ReportOrderRecord) => void | Promise<void>;
  }
): Promise<{
  scanned: number;
  requeued: string[];
  refunded: string[];
  alreadyFinalized: string[];
  heldSkipped: string[];
  excludedSkipped: string[];
  preCutoverSkipped: string[];
  dryRunActions: Array<{ orderId: string; action: 'would_requeue' | 'would_refund' | 'would_fail_test' }>;
}> {
  const nowIso = options?.nowIso || new Date().toISOString();
  const recoveryConfig = options?.recoveryConfig ?? parseReportRecoveryConfig();
  const requeued: string[] = [];
  const refunded: string[] = [];
  const alreadyFinalized: string[] = [];
  const heldSkipped: string[] = [];
  const excludedSkipped: string[] = [];
  const preCutoverSkipped: string[] = [];
  const dryRunActions: Array<{
    orderId: string;
    action: 'would_requeue' | 'would_refund' | 'would_fail_test';
  }> = [];

  if (recoveryConfig.mode === 'off' || !deps.listExpiredLeaseOrders) {
    return {
      scanned: 0,
      requeued,
      refunded,
      alreadyFinalized,
      heldSkipped,
      excludedSkipped,
      preCutoverSkipped,
      dryRunActions,
    };
  }

  const cutoverMs = recoveryConfig.minCreatedAtIso
    ? Date.parse(recoveryConfig.minCreatedAtIso)
    : null;
  const staleOrders = await deps.listExpiredLeaseOrders(nowIso, options?.limit ?? 25);

  for (const order of staleOrders) {
    // Hard operator safeguard #0: NEVER touch cancelled, refunded, or completed orders
    if (order.status === 'cancelled' || order.status === 'completed' || order.refunded_at) {
      alreadyFinalized.push(order.id);
      continue;
    }

    // When scheduled recovery runs reconcileUndispatchedReportOrders alongside stale-lease recovery,
    // leave undispatched queued rows strictly to reconcileUndispatchedReportOrders to avoid double sends.
    if (
      options?.skipUndispatchedQueued === true &&
      order.status === 'queued' &&
      !order.dispatched_at &&
      !order.lease_expires_at
    ) {
      continue;
    }

    // Hard operator safeguard #1: NEVER auto-requeue or auto-refund a held order
    if (order.recovery_hold === true) {
      heldSkipped.push(order.id);
      continue;
    }

    // Hard operator safeguard #2: Explicit UUID exclusion list
    if (recoveryConfig.excludedOrderIds.has(String(order.id || '').trim().toLowerCase())) {
      excludedSkipped.push(order.id);
      continue;
    }

    // Hard operator safeguard #3: Cutover timestamp gate
    if (cutoverMs !== null && Number.isFinite(cutoverMs)) {
      const createdMs = order.created_at ? Date.parse(order.created_at) : NaN;
      if (!Number.isFinite(createdMs) || createdMs < cutoverMs) {
        preCutoverSkipped.push(order.id);
        continue;
      }
    }

    const attempts = Number(order.attempt_count || 0);
    const maxAttempts = Math.max(1, Number(order.max_attempts || 3));

    if (recoveryConfig.mode === 'dry_run') {
      dryRunActions.push({
        orderId: order.id,
        action:
          attempts < maxAttempts
            ? 'would_requeue'
            : order.is_test_order === true
              ? 'would_fail_test'
              : 'would_refund',
      });
      continue;
    }

    if (attempts < maxAttempts && deps.requeueOrder) {
      const ok = await deps.requeueOrder(
        order.id,
        `Re-queued after expired worker lease (attempt ${attempts}/${maxAttempts})`
      );
      if (ok) {
        requeued.push(order.id);
        await options?.onRequeue?.(order);
      } else {
        alreadyFinalized.push(order.id);
      }
      continue;
    }

    // Credit-free Admin test orders: mark failed without issuing any wallet refund
    if (order.is_test_order === true) {
      const testReason = `Test order stopped after ${attempts}/${maxAttempts} attempts (expired worker lease — no credits refunded).`;
      await deps.updateOrder(order.id, {
        status: 'failed',
        progress_step: 'Failed (test order — no credits refunded)',
        error_message: testReason,
        lease_owner: null,
        lease_expires_at: null,
        lease_token: null,
        cost_is_partial: false,
      });
      alreadyFinalized.push(order.id);
      continue;
    }

    const reason = `Report synthesis stopped after ${attempts}/${maxAttempts} attempts (expired worker lease). Credits refunded automatically.`;

    // Preferred atomic PostgreSQL transaction path (Migration 057 fenced refund_report_order_atomic)
    if (deps.refundOrderAtomic) {
      const refundRes = await deps.refundOrderAtomic({
        orderId: order.id,
        reason,
        progressStep: 'Failed — credits refunded automatically',
        refundedAtIso: nowIso,
        allowCompleted: false,
        expectedLeaseToken: order.lease_token ?? null,
        expectedAttemptCount:
          typeof order.attempt_count === 'number' && Number.isFinite(order.attempt_count)
            ? order.attempt_count
            : null,
      });
      if (refundRes.ok) {
        refunded.push(order.id);
      } else if (
        refundRes.outcome === 'already_refunded' ||
        refundRes.outcome === 'already_completed' ||
        refundRes.outcome === 'already_cancelled' ||
        refundRes.outcome === 'test_order_blocked' ||
        refundRes.outcome === 'not_found'
      ) {
        alreadyFinalized.push(order.id);
      } else {
        logger.error('[reportWorker] Atomic stale-lease refund failed (leaving untouched for retry)', {
          orderId: order.id,
          outcome: refundRes.outcome,
          error: refundRes.error,
        });
      }
      continue;
    }

    // Legacy mock-adapter fallback (strictly when refundOrderAtomic is omitted)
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
        cost_is_partial: false,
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
    heldSkipped,
    excludedSkipped,
    preCutoverSkipped,
    dryRunActions,
  };
}

export async function recoverStaleReportOrders(options?: {
  limit?: number;
  autoEnqueue?: boolean;
  skipUndispatchedQueued?: boolean;
  recoveryConfig?: ReportRecoveryConfig;
}): Promise<{
  scanned: number;
  requeued: string[];
  refunded: string[];
  alreadyFinalized: string[];
  heldSkipped: string[];
  excludedSkipped: string[];
  preCutoverSkipped: string[];
  dryRunActions: Array<{ orderId: string; action: 'would_requeue' | 'would_refund' | 'would_fail_test' }>;
}> {
  if (!getSupabaseAdmin()) {
    return {
      scanned: 0,
      requeued: [],
      refunded: [],
      alreadyFinalized: [],
      heldSkipped: [],
      excludedSkipped: [],
      preCutoverSkipped: [],
      dryRunActions: [],
    };
  }
  const deps = createDefaultSupabasePersistenceAdapter();
  return recoverStaleReportOrdersWithDeps(deps, {
    limit: options?.limit ?? 25,
    recoveryConfig: options?.recoveryConfig ?? parseReportRecoveryConfig(),
    skipUndispatchedQueued: options?.skipUndispatchedQueued === true,
    onRequeue: options?.autoEnqueue
      ? async (order) => {
          const mode: 'vedic' | 'western' =
            order.astrology_mode === 'western' ? 'western' : 'vedic';
          await enqueueReportOrderAsync(order.id, undefined, mode, 'cron_recovery', {
            initialDispatchAttempts: Number(order.dispatch_attempts ?? 0),
          });
        }
      : undefined,
  });
}

export interface UndispatchedReconciliationResult {
  scanned: number;
  dispatched: string[];
  uncertainAck: string[];
  failedDispatch: string[];
  heldSkipped: string[];
  excludedSkipped: string[];
  preCutoverSkipped: string[];
  dryRunOrderIds: string[];
  alreadyClaimedOrFinalized: string[];
}

/**
 * Bounded, idempotent reconciliation for charged `queued` orders whose initial dispatch
 * never completed (e.g. Worker termination right after atomic debit, or transient queue outage).
 * Strictly reuses existing `report_orders` durable columns — zero parallel job architecture.
 * Never auto-refunds on uncertain or failed dispatch.
 */
export async function reconcileUndispatchedReportOrdersWithDeps(
  orders: ReportOrderRecord[],
  options: {
    nowIso?: string;
    graceSeconds?: number;
    maxDispatchAttempts?: number;
    recoveryConfig?: ReportRecoveryConfig;
    dispatch: (order: ReportOrderRecord) => Promise<ReportDispatchOutcome>;
  }
): Promise<UndispatchedReconciliationResult> {
  const nowIso = options.nowIso ?? new Date().toISOString();
  const nowMs = Date.parse(nowIso);
  const graceMs = Math.max(0, (options.graceSeconds ?? DEFAULT_REPORT_DISPATCH_GRACE_SECONDS) * 1000);
  const maxDispatchAttempts = Math.max(1, Math.min(10, options.maxDispatchAttempts ?? 5));
  const recoveryConfig = options.recoveryConfig ?? parseReportRecoveryConfig();
  const cutoverMs = recoveryConfig.minCreatedAtIso
    ? Date.parse(recoveryConfig.minCreatedAtIso)
    : null;

  const result: UndispatchedReconciliationResult = {
    scanned: orders.length,
    dispatched: [],
    uncertainAck: [],
    failedDispatch: [],
    heldSkipped: [],
    excludedSkipped: [],
    preCutoverSkipped: [],
    dryRunOrderIds: [],
    alreadyClaimedOrFinalized: [],
  };

  if (recoveryConfig.mode === 'off') {
    return result;
  }

  for (const order of orders) {
    if (
      order.status !== 'queued' ||
      Boolean(order.refunded_at) ||
      Boolean(order.cancelled_at) ||
      Boolean(order.lease_expires_at) ||
      Boolean(order.dispatched_at)
    ) {
      result.alreadyClaimedOrFinalized.push(order.id);
      continue;
    }

    if (order.recovery_hold === true) {
      result.heldSkipped.push(order.id);
      continue;
    }

    if (recoveryConfig.excludedOrderIds.has(String(order.id || '').trim().toLowerCase())) {
      result.excludedSkipped.push(order.id);
      continue;
    }

    if (cutoverMs !== null && Number.isFinite(cutoverMs)) {
      const createdMs = order.created_at ? Date.parse(order.created_at) : NaN;
      if (!Number.isFinite(createdMs) || createdMs < cutoverMs) {
        result.preCutoverSkipped.push(order.id);
        continue;
      }
    }

    const createdMs = order.created_at ? Date.parse(order.created_at) : NaN;
    if (Number.isFinite(createdMs) && Number.isFinite(nowMs) && nowMs - createdMs < graceMs) {
      result.alreadyClaimedOrFinalized.push(order.id);
      continue;
    }

    const dispatchAttempts = Number(order.dispatch_attempts ?? 0);
    if (dispatchAttempts >= maxDispatchAttempts) {
      result.failedDispatch.push(order.id);
      continue;
    }

    if (recoveryConfig.mode === 'dry_run') {
      result.dryRunOrderIds.push(order.id);
      continue;
    }

    const outcome = await options.dispatch(order);
    if (outcome === 'sent' || outcome === 'local_fallback') {
      result.dispatched.push(order.id);
    } else if (outcome === 'sent_ack_uncertain') {
      result.uncertainAck.push(order.id);
    } else {
      result.failedDispatch.push(order.id);
    }
  }

  return result;
}

export async function reconcileUndispatchedReportOrders(options?: {
  limit?: number;
  graceSeconds?: number;
  recoveryConfig?: ReportRecoveryConfig;
}): Promise<UndispatchedReconciliationResult> {
  const supabaseAdmin = getSupabaseAdmin();
  const recoveryConfig = options?.recoveryConfig ?? parseReportRecoveryConfig();
  if (!supabaseAdmin || recoveryConfig.mode === 'off') {
    return {
      scanned: 0,
      dispatched: [],
      uncertainAck: [],
      failedDispatch: [],
      heldSkipped: [],
      excludedSkipped: [],
      preCutoverSkipped: [],
      dryRunOrderIds: [],
      alreadyClaimedOrFinalized: [],
    };
  }

  const nowIso = new Date().toISOString();
  const graceSeconds = options?.graceSeconds ?? DEFAULT_REPORT_DISPATCH_GRACE_SECONDS;
  const cutoffIso = new Date(Date.parse(nowIso) - graceSeconds * 1000).toISOString();
  const limit = Math.max(1, Math.min(50, options?.limit ?? 20));

  let res = await supabaseAdmin
    .from('report_orders')
    .select(REPORT_ORDER_COLUMNS_P4)
    .eq('status', 'queued')
    .eq('recovery_hold', false)
    .is('refunded_at', null)
    .is('lease_expires_at', null)
    .is('dispatched_at', null)
    .lt('created_at', cutoffIso)
    .order('created_at', { ascending: true })
    .limit(limit);

  if (res.error && isMissingColumnError(res.error)) {
    res = await supabaseAdmin
      .from('report_orders')
      .select(REPORT_ORDER_COLUMNS_P3)
      .eq('status', 'queued')
      .eq('recovery_hold', false)
      .is('refunded_at', null)
      .is('lease_expires_at', null)
      .is('dispatched_at', null)
      .lt('created_at', cutoffIso)
      .order('created_at', { ascending: true })
      .limit(limit);
  }

  if (res.error || !Array.isArray(res.data)) {
    return {
      scanned: 0,
      dispatched: [],
      uncertainAck: [],
      failedDispatch: [],
      heldSkipped: [],
      excludedSkipped: [],
      preCutoverSkipped: [],
      dryRunOrderIds: [],
      alreadyClaimedOrFinalized: [],
    };
  }

  return reconcileUndispatchedReportOrdersWithDeps(
    res.data as unknown as ReportOrderRecord[],
    {
      nowIso,
      graceSeconds,
      recoveryConfig,
      dispatch: async (order) => {
        const mode: 'vedic' | 'western' =
          order.astrology_mode === 'western' ? 'western' : 'vedic';
        return enqueueReportOrderAsync(order.id, undefined, mode, 'cron_recovery', {
          initialDispatchAttempts: Number(order.dispatch_attempts ?? 0),
        });
      },
    }
  );
}

/**
 * Starts a lightweight periodic recovery check in Node/Express startup.
 * Uses `.unref()` so it never blocks graceful shutdown.
 */
export function startReportRecoveryInterval(
  intervalMs = DEFAULT_REPORT_RECOVERY_INTERVAL_MS
): void {
  if (recoveryIntervalHandle) return;
  const runSweep = async (label: string) => {
    try {
      await recoverStaleReportOrders({
        limit: 20,
        autoEnqueue: true,
        skipUndispatchedQueued: true,
      });
    } catch (err) {
      logger.warn(`[reportWorker] ${label} stale-lease recovery sweep failed`, { error: err });
    }
    try {
      await reconcileUndispatchedReportOrders({ limit: 20 });
    } catch (err) {
      logger.warn(`[reportWorker] ${label} undispatched-order reconciliation failed`, {
        error: err,
      });
    }
  };
  // Run one safe recovery sweep shortly after startup (respecting REPORT_RECOVERY_MODE, default dry_run)
  void runSweep('Initial');
  recoveryIntervalHandle = setInterval(() => {
    void runSweep('Periodic');
  }, Math.max(60_000, intervalMs));
  if (typeof recoveryIntervalHandle.unref === 'function') {
    recoveryIntervalHandle.unref();
  }
}

export function stopReportRecoveryInterval(): void {
  if (!recoveryIntervalHandle) return;
  clearInterval(recoveryIntervalHandle);
  recoveryIntervalHandle = null;
}

/**
 * Cloudflare Queue consumer handler for `cosmiccouncil-reports-queue`.
 * Enforces explicit `ack` / `retry` and strictly respects `recovery_hold`, exclusion IDs, and cutover.
 */
export async function handleReportQueueMessage(
  msg: {
    body: {
      orderId?: string;
      astrologyMode?: 'vedic' | 'western';
      appOrigin?: string;
    };
    attempts?: number;
  },
  options?: {
    deps?: ReportWorkerPersistenceAdapter;
    recoveryConfig?: ReportRecoveryConfig;
    maxRetries?: number;
    workerId?: string;
  }
): Promise<{ action: 'ack' | 'retry'; delaySeconds?: number; reason: string }> {
  const orderId = typeof msg.body?.orderId === 'string' ? msg.body.orderId.trim() : '';
  if (!orderId) {
    return { action: 'ack', reason: 'malformed_missing_order_id' };
  }

  const recoveryConfig = options?.recoveryConfig ?? parseReportRecoveryConfig();
  if (recoveryConfig.excludedOrderIds.has(orderId.toLowerCase())) {
    return { action: 'ack', reason: 'excluded_by_config' };
  }

  const deps = options?.deps ?? (getSupabaseAdmin() ? createDefaultSupabasePersistenceAdapter() : null);
  if (!deps) {
    return { action: 'retry', delaySeconds: 60, reason: 'supabase_unavailable' };
  }

  const existing = await deps.getOrder(orderId);
  if (!existing) {
    return { action: 'ack', reason: 'order_not_found' };
  }
  if (existing.recovery_hold === true) {
    return { action: 'ack', reason: 'recovery_hold' };
  }
  if (existing.status === 'completed' || existing.status === 'failed' || existing.status === 'cancelled' || existing.refunded_at) {
    return { action: 'ack', reason: 'already_finalized' };
  }

  if (existing.astrology_mode === 'western' || msg.body?.astrologyMode === 'western') {
    const result = await processReportOrderWithDeps(orderId, deps, msg.body?.appOrigin, 'western', {
      workerId: options?.workerId,
    });
    return {
      action: 'ack',
      reason: result.errorCode === 'VEDIC_ONLY_REPORT' ? 'vedic_only_rejected' : 'completed',
    };
  }
  const mode: 'vedic' | 'western' = 'vedic';
  const result = await processReportOrderWithDeps(orderId, deps, msg.body?.appOrigin, mode, {
    workerId: options?.workerId,
  });

  if (result.ok) {
    return { action: 'ack', reason: 'completed' };
  }

  if (
    result.errorCode === 'LEASE_LOST' ||
    result.errorCode === 'VERIFICATION_DEFECTS_UNRESOLVED' ||
    /recovery hold|already finalized|not found/i.test(result.error || '')
  ) {
    return { action: 'ack', reason: result.errorCode || 'terminal_or_held' };
  }

  const attempts = typeof msg.attempts === 'number' && msg.attempts >= 1 ? msg.attempts : 1;
  const maxRetries = options?.maxRetries ?? 3;
  const isTransient = /timeout|429|5\d\d|network|fetch failed|lease held|temporar/i.test(
    result.error || ''
  );
  if (isTransient && attempts < maxRetries) {
    const delaySeconds = Math.min(180, 30 * attempts);
    return { action: 'retry', delaySeconds, reason: 'transient_retry' };
  }

  return { action: 'ack', reason: result.errorCode || 'non_retryable_failure' };
}

/**
 * Cloudflare DLQ handler for `cosmiccouncil-reports-dlq`.
 * Never mutates held/excluded/pre-cutover/already-finalized orders; performs atomic refund otherwise.
 */
export async function handleReportDlqMessage(
  msg: {
    body: { orderId?: string };
  },
  options?: {
    deps?: ReportWorkerPersistenceAdapter;
    recoveryConfig?: ReportRecoveryConfig;
  }
): Promise<{ action: 'ack' | 'retry'; delaySeconds?: number; reason: string }> {
  const orderId = typeof msg.body?.orderId === 'string' ? msg.body.orderId.trim() : '';
  if (!orderId) {
    return { action: 'ack', reason: 'malformed_missing_order_id' };
  }

  const recoveryConfig = options?.recoveryConfig ?? parseReportRecoveryConfig();
  if (recoveryConfig.excludedOrderIds.has(orderId.toLowerCase())) {
    return { action: 'ack', reason: 'excluded_by_config' };
  }

  const deps = options?.deps ?? (getSupabaseAdmin() ? createDefaultSupabasePersistenceAdapter() : null);
  if (!deps) {
    return { action: 'retry', delaySeconds: 120, reason: 'supabase_unavailable' };
  }

  const order = await deps.getOrder(orderId);
  if (!order) {
    return { action: 'ack', reason: 'order_not_found' };
  }
  if (order.recovery_hold === true) {
    return { action: 'ack', reason: 'recovery_hold' };
  }
  if (recoveryConfig.minCreatedAtIso && order.created_at) {
    const createdMs = Date.parse(order.created_at);
    const cutoverMs = Date.parse(recoveryConfig.minCreatedAtIso);
    if (Number.isFinite(cutoverMs) && (!Number.isFinite(createdMs) || createdMs < cutoverMs)) {
      return { action: 'ack', reason: 'pre_cutover_protected' };
    }
  }
  if (order.status === 'completed' || order.status === 'failed' || order.status === 'cancelled' || order.refunded_at) {
    return { action: 'ack', reason: 'already_finalized' };
  }

  if (order.is_test_order === true) {
    await deps.updateOrder(orderId, {
      status: 'failed',
      progress_step: 'Failed (test order — exhausted queue retries, no credits refunded)',
      error_message: 'Report queue retries exhausted (DLQ).',
      lease_owner: null,
      lease_expires_at: null,
      lease_token: null,
      cost_is_partial: false,
    });
    return { action: 'ack', reason: 'test_order_failed' };
  }

  if (deps.refundOrderAtomic) {
    const refundRes = await deps.refundOrderAtomic({
      orderId,
      reason: 'Report synthesis stopped after queue retries exhausted. Credits refunded automatically.',
      progressStep: 'Failed — credits refunded automatically',
      refundedAtIso: new Date().toISOString(),
      allowCompleted: false,
    });
    if (
      refundRes.ok ||
      refundRes.outcome === 'already_refunded' ||
      refundRes.outcome === 'already_completed' ||
      refundRes.outcome === 'test_order_blocked' ||
      refundRes.outcome === 'not_found'
    ) {
      return { action: 'ack', reason: refundRes.outcome };
    }
    return { action: 'retry', delaySeconds: 120, reason: 'atomic_refund_rpc_error' };
  }

  return { action: 'ack', reason: 'no_atomic_refund_adapter' };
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

function sanitizeIntakeAnswersForMeta(
  answers: Record<string, unknown> | null | undefined
): Record<string, unknown> {
  if (!answers || typeof answers !== 'object') return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(answers)) {
    if (k.startsWith('_') || v === undefined || v === null || String(v).trim() === '') continue;
    out[k] = v;
  }
  return out;
}

function inferConsultationRequiresTemporal(params: {
  includeTemporalRequested: boolean;
  reportTitle: string;
  reportCategory?: string | null;
  customerQuestionsText?: string | null;
  deliverables?: string[];
}): boolean {
  if (!params.includeTemporalRequested) return false;
  const hay = [
    params.reportTitle,
    params.reportCategory ?? '',
    params.customerQuestionsText ?? '',
    ...(params.deliverables ?? []),
  ].join(' ');
  return /\b(timing|window|forecast|predict(?:ive|ion)?|timeline|upcoming|next\s+\d+\s*(?:month|year|week|day)|this\s+year|20\d{2}|dasha|mahadasha|antardasha|pratyantardasha|transit|gochar|future|when\s+(?:will|should|is|might|can)|horizon|outlook)\b/i.test(
    hay
  );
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

  if (
    !order ||
    order.status === 'completed' ||
    order.status === 'failed' ||
    order.status === 'cancelled' ||
    order.refunded_at ||
    order.recovery_hold === true
  ) {
    return {
      ok: false,
      error:
        order?.recovery_hold === true
          ? 'Order is on operator recovery hold'
          : order?.status === 'cancelled'
            ? 'Order was cancelled'
            : 'Order already finalized, lease held, or missing',
    };
  }

  // Persist lightweight early-stage diagnostic checkpoint immediately after lease claim
  // so Admin Inspector shows real execution telemetry even before Primary Pass 1 LLM call.
  if (deps.saveOrderTrace) {
    const claimedAtIso = new Date().toISOString();
    const earlyRetentionIso = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
    const earlyTrace: ReportOrderTrace = {
      schemaVersion: 'ic_order_trace.1.0',
      orderId,
      userId: order.user_id,
      productId: order.report_catalog_id,
      productSlug: null,
      productName: 'Consultation (Preparing)',
      astrologyMode: order.astrology_mode === 'western' || passedMode === 'western' ? 'western' : 'vedic',
      capturedAt: claimedAtIso,
      retentionExpiresAt: earlyRetentionIso,
      finalStatus: 'processing',
      errorCode: null,
      errorMessage: null,
      investigativeMandate: { structured: {}, text: '' },
      profileSnapshots: {
        chartA: {
          id: order.profile_id,
          name: order.profile_snapshot_json?.name || 'Primary Profile',
          shortName: null,
          birthDate: order.profile_snapshot_json?.birthDate || '',
          birthTime: order.profile_snapshot_json?.birthTime || '',
          birthCity: order.profile_snapshot_json?.birthCity || '',
          birthState: order.profile_snapshot_json?.birthState ?? null,
          birthCountry: order.profile_snapshot_json?.birthCountry || '',
          latitude: order.profile_snapshot_json?.latitude ?? null,
          longitude: order.profile_snapshot_json?.longitude ?? null,
          timezoneOffset: order.profile_snapshot_json?.timezoneOffset ?? null,
          astrologyMode: order.astrology_mode === 'western' || passedMode === 'western' ? 'western' : 'vedic',
          snapshotSource: order.profile_snapshot_json ? 'order_snapshot' : 'live_profile',
          snapshotCapturedAt: order.profile_snapshot_json?.snapshotCapturedAt ?? null,
        },
        chartB: null,
      },
      resolvedConfig: {
        globalDefaults: {} as InstantClarityGlobalSettings,
        productOverrides: null,
        effective: {} as EffectiveInstantClarityConfig,
        sources: {} as EffectiveInstantClarityConfigSources,
        runtimeModels: { baseModel: '', verifyModel: '', autoCorrectModel: '' },
      },
      promptAssembly: {
        totalChars: 0,
        totalApproxTokens: 0,
        assembledSystemPrompt: '',
        assembledUserPrompt: '',
        components: [],
        reportOnlyModifiers: [],
        legacyPinnedDirectiveText: null,
      },
      evidencePayload: {
        sourcePipeline: 'preparing',
        mode: order.astrology_mode === 'western' || passedMode === 'western' ? 'western' : 'vedic',
        domain: null,
        sheetMode: null,
        sheetSource: null,
        includeTemporal: true,
        chartVersion: '',
        partnerChartVersion: null,
        k10Hash: null,
        t08Hash: null,
        partnerK10Hash: null,
        partnerT08Hash: null,
        natalChars: 0,
        temporalChars: 0,
        combinedChars: 0,
        combinedMarkdown: '',
        natalMarkdown: null,
        temporalMarkdown: null,
        partnerMarkdown: null,
        transitsText: null,
        overflowLog: [],
      },
      stages: [],
      deterministicFindings: { initial: null, final: null },
      defectsFound: [],
      remainingDefects: [],
      autoCorrected: false,
      autoCorrectPasses: 0,
      verifierRan: false,
      finalMarkdown: null,
      reportSummaryCapsule: null,
      metrics: {
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        synthesisPasses: 0,
        verificationCalls: 0,
        costUsd: null,
        totalDurationMs: 0,
      },
      privacyMetadata: {
        exportMode: 'full_admin',
        redactedCategories: [],
        secretRedactionApplied: true,
        containsSensitiveConsultationData: false,
      },
      isFinal: false,
      attemptNumber: Number(order.attempt_count || 1),
      lifecycleState: 'active',
      lastPersistedProgressAt: claimedAtIso,
      costIsPartial: true,
      costDisplayState: 'not_recorded',
      verificationState: 'pending',
      consultationRef: resolveConsultationRef(order),
      dispatchState: order.dispatch_state ?? null,
      dispatchAttempts: typeof order.dispatch_attempts === 'number' ? order.dispatch_attempts : null,
      dispatchLastError: order.dispatch_last_error ?? null,
      telemetryRecorded: false,
      earlyCheckpoints: [
        { event: 'order_created', at: order.created_at || claimedAtIso, detail: null },
        ...(order.dispatched_at
          ? [{ event: 'queue_dispatched', at: order.dispatched_at, detail: order.dispatch_state || 'sent' }]
          : []),
        { event: 'lease_claimed', at: claimedAtIso, detail: `attempt_${Number(order.attempt_count || 1)}` },
      ],
    };
    await deps.saveOrderTrace(earlyTrace).catch(() => {});
  }

  const mode: 'vedic' | 'western' =
    order.astrology_mode === 'western' || passedMode === 'western' ? 'western' : 'vedic';
  const modeLabel = mode === 'western' ? 'Western' : 'Vedic';

  const activeFence: ReportOrderFence = {
    workerId,
    leaseToken: order.lease_token ?? null,
    attemptCount:
      typeof order.attempt_count === 'number' && Number.isFinite(order.attempt_count)
        ? order.attempt_count
        : null,
  };

  const writeFenced = async (fields: Record<string, unknown>): Promise<void> => {
    if (deps.updateOrderFenced) {
      const ok = await deps.updateOrderFenced(orderId, fields, activeFence);
      if (!ok) {
        throw new LeaseLostError(orderId);
      }
      return;
    }
    await deps.updateOrder(orderId, fields);
  };

  // Idempotent atomic failure refund guard (prefers Migration 053 refund_report_order_atomic)
  let failureNoticeContext: {
    to?: string | null;
    name?: string | null;
    reportTitle?: string;
    profileName?: string;
    category?: string | null;
  } = {};

  const notifyOrderFailureNonBlocking = async (params: {
    reason: string;
    refundConfirmed: boolean;
    creditsRefunded: number;
  }) => {
    if (!deps.sendFailedEmail || !failureNoticeContext.to) return;
    try {
      await deps.sendFailedEmail({
        to: failureNoticeContext.to,
        name: failureNoticeContext.name,
        reportTitle: failureNoticeContext.reportTitle || 'Consultation',
        profileName: failureNoticeContext.profileName || 'your profile',
        appUrl: appOrigin || 'https://app.cosmiccouncil.chat',
        orderId,
        userId: order.user_id,
        astrologyMode: mode,
        traditionLabel: mode === 'western' ? 'Western Astrology' : 'Vedic Astrology',
        category: failureNoticeContext.category || null,
        refundConfirmed: params.refundConfirmed,
        creditsRefunded: params.creditsRefunded,
        reason: params.reason,
      });
    } catch (emailErr) {
      logger.warn('[reportWorker] Failure notification non-fatal error', {
        orderId,
        error: emailErr instanceof Error ? emailErr.message : String(emailErr),
      });
    }
  };

  const refundOrderOnFailure = async (reason: string) => {
    const refundedAtIso = new Date().toISOString();

    if (order.is_test_order === true) {
      await deps.updateOrder(orderId, {
        status: 'failed',
        progress_step: 'Failed (test order — no credits refunded)',
        error_message: reason,
        lease_owner: null,
        lease_expires_at: null,
        lease_token: null,
        cost_is_partial: false,
      });
      await notifyOrderFailureNonBlocking({ reason, refundConfirmed: false, creditsRefunded: 0 });
      return;
    }

    if (deps.refundOrderAtomic) {
      const refundRes = await deps.refundOrderAtomic({
        orderId,
        reason,
        progressStep: 'Failed — credits refunded automatically',
        refundedAtIso,
        allowCompleted: false,
        expectedLeaseToken: activeFence.leaseToken,
        expectedAttemptCount: activeFence.attemptCount,
      });
      const refundConfirmed = Boolean(refundRes.ok && refundRes.outcome === 'refunded');
      if (!refundRes.ok && refundRes.outcome !== 'already_refunded' && refundRes.outcome !== 'test_order_blocked') {
        logger.error('[reportWorker] Atomic failure refund failed (no fallback)', {
          orderId,
          outcome: refundRes.outcome,
          error: refundRes.error,
        });
      }
      await notifyOrderFailureNonBlocking({
        reason,
        refundConfirmed,
        creditsRefunded: refundConfirmed ? Number(order.credits_charged || 0) : 0,
      });
      return;
    }

    // Legacy mock-adapter fallback strictly when refundOrderAtomic is omitted
    let shouldRefund = false;
    let refundConfirmed = false;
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
        cost_is_partial: false,
      });
    }

    if (shouldRefund && order.credits_charged > 0) {
      try {
        await deps.refundCredits({
          userId: order.user_id,
          amount: order.credits_charged,
          orderId,
        });
        refundConfirmed = true;
      } catch (refundErr) {
        logger.error('[reportWorker] Refund credit step failed; email will NOT claim refunded', {
          orderId,
          error: refundErr instanceof Error ? refundErr.message : String(refundErr),
        });
      }
    }

    await notifyOrderFailureNonBlocking({
      reason,
      refundConfirmed,
      creditsRefunded: refundConfirmed ? Number(order.credits_charged || 0) : 0,
    });
  };

  // Enforce Vedic-exclusive Instant Clarity execution eligibility BEFORE any evidence load or LLM call!
  if (mode === 'western') {
    const reason =
      'Instant Clarity consultations and reports are currently offered exclusively in Vedic Astrology (Jyotisha / Sidereal). This unsupported Western request was not executed and any unrefunded charge has been reversed.';
    await refundOrderOnFailure(reason);
    return {
      ok: false,
      error: reason,
      errorCode: 'VEDIC_ONLY_REPORT',
    };
  }

  if (!(await deps.isLlmConfigured())) {
    const reason = 'OPENROUTER_API_KEY is not configured on the server.';
    await refundOrderOnFailure(reason);
    return { ok: false, error: reason };
  }

  const invokeLlm = async (params: ReportLlmPassParams): Promise<ReportLlmCompletionOutput> => {
    const startedMs = Date.now();
    const timeoutMs = params.timeoutMs ?? resolveReportStageTimeoutMs(params.purpose ?? 'synthesis');
    const controller = !params.abortSignal ? new AbortController() : null;
    const timer = controller
      ? setTimeout(() => {
          controller.abort(
            new Error(`Stage timeout after ${timeoutMs}ms (${params.purpose ?? 'synthesis'})`)
          );
        }, timeoutMs)
      : null;
    const enrichedParams: ReportLlmPassParams = {
      ...params,
      timeoutMs,
      abortSignal: params.abortSignal ?? controller?.signal,
    };
    try {
      if (deps.completeLlmPassWithUsage) {
        const out = await deps.completeLlmPassWithUsage(enrichedParams);
        return {
          ...out,
          model: out.model ?? params.model,
          durationMs: out.durationMs ?? Math.max(0, Date.now() - startedMs),
        };
      }
      const text = await deps.completeLlmPass(enrichedParams);
      return {
        text,
        model: params.model,
        durationMs: Math.max(0, Date.now() - startedMs),
      };
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  const renewLease = async () => {
    if (deps.heartbeatOrderLease) {
      const ok = await deps
        .heartbeatOrderLease(orderId, workerId, leaseSeconds, activeFence)
        .catch(() => true);
      if (ok === false && deps.updateOrderFenced) {
        throw new LeaseLostError(orderId, 'Lease heartbeat rejected — owner superseded.');
      }
    }
  };

  try {
    const profilePromiseCache = new Map<string, Promise<ReportProfileRecord | null>>();
    const getProfileMemo = (id: string) => {
      if (!profilePromiseCache.has(id)) {
        profilePromiseCache.set(id, deps.getProfile(id));
      }
      return profilePromiseCache.get(id)!;
    };

    const [liveProfile, livePartnerProfile, catalogItem, userRow] = await Promise.all([
      getProfileMemo(order.profile_id),
      order.partner_profile_id ? getProfileMemo(order.partner_profile_id) : Promise.resolve(null),
      deps.getCatalogItem(order.report_catalog_id),
      deps.getUser(order.user_id),
    ]);

    failureNoticeContext = {
      to: userRow?.email ?? null,
      name: userRow?.full_name ?? null,
      reportTitle: catalogItem?.name || 'Consultation',
      profileName: liveProfile?.name || 'your profile',
      category: catalogItem?.category || null,
    };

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

    // Wave 2: Resolve independent global settings, daily transits, and runtime config in parallel
    const [globalSettings, transitsText, runtime] = await Promise.all([
      deps.getGlobalSettings ? deps.getGlobalSettings() : getInstantClarityGlobalSettings(),
      deps.getTransitsText(mode),
      deps.getRuntimeConfig(),
    ]);
    const { effective: effectiveConfig, sources: effectiveConfigSources } =
      resolveEffectiveInstantClarityConfig(globalSettings, ciConfig, {
        legacyModelId: catalogItem.model_id,
      });

    // Resolve effective verification mode ONCE per order (env > persisted checkpoint > global > deterministic_only)
    const resolvedVerificationMode = resolveEffectiveVerificationMode(
      globalSettings,
      typeof process !== 'undefined' && process.env ? process.env : {},
      order.checkpoint_json?.verificationMode ?? null
    );
    const effectiveVerificationMode = resolvedVerificationMode.mode;
    effectiveConfig.verification.mode = effectiveVerificationMode;
    effectiveConfigSources.verificationMode =
      resolvedVerificationMode.source === 'env_override' ? 'env_override' : 'global';

    const effectiveCiConfig: Partial<ConsultationCiConfig> = {
      ...(ciConfig || {}),
      sheetMode: effectiveConfig.sheetMode,
      includeTemporal: effectiveConfig.includeTemporal,
    };

    // Per-attempt memoized prompt resolvers (prevents fetching duplicate slugs across modifiers/steps/recipes)
    const rawResolvePromptFn = deps.resolveMasterPrompt
      ? (slug: string | null | undefined) => deps.resolveMasterPrompt!(slug)
      : (slug: string | null | undefined) => resolveMasterPromptFromDb(slug);
    const masterPromptMemo = new Map<string, Promise<ResolvedMasterPromptRecord>>();
    const resolvePromptFn = (slug: string | null | undefined): Promise<ResolvedMasterPromptRecord> => {
      const key = String(slug || '').trim().toLowerCase();
      if (!key) return rawResolvePromptFn(slug);
      if (!masterPromptMemo.has(key)) {
        masterPromptMemo.set(key, rawResolvePromptFn(slug));
      }
      return masterPromptMemo.get(key)!;
    };

    const promptBodyMemo = new Map<string, string>();
    const resolvePromptBodiesMemo = async (slugs: string[]): Promise<Record<string, string>> => {
      const uniqueSlugs = Array.from(new Set(slugs.map((s) => String(s || '').trim()).filter(Boolean)));
      const missing = uniqueSlugs.filter((s) => !promptBodyMemo.has(s));
      if (missing.length > 0) {
        const fetched = await deps.resolvePromptBodies(missing);
        for (const s of missing) {
          if (typeof fetched[s] === 'string') {
            promptBodyMemo.set(s, fetched[s]);
          }
        }
      }
      const out: Record<string, string> = {};
      for (const s of uniqueSlugs) {
        const cached = promptBodyMemo.get(s);
        if (typeof cached === 'string') {
          out[s] = cached;
        }
      }
      return out;
    };

    const reportOnlySlugs =
      mode === 'vedic' && Array.isArray(ciConfig?.reportPromptSlugs)
        ? ciConfig!.reportPromptSlugs.filter(
            (s): s is string => typeof s === 'string' && s.trim().length > 0
          )
        : [];

    const intakeContextBlockEarly = formatIntakeAnswersForPrompt(order.intake_answers_json);
    const isCustomConsultation =
      catalogItem.is_custom_order_template === true ||
      catalogItem.slug === 'custom-consultation-template';
    const isCustomVedicRoutingEligible =
      mode === 'vedic' &&
      isCustomConsultation &&
      effectiveConfig.specialistModifiers.length === 0;

    // §09: Intelligent Specialist Master Modifier Selection strictly for Custom Vedic consultations
    // with empty configured specialistModifiers. Package-configured modifiers are NEVER overridden.
    let specialistSelectionSource: SpecialistSelectionSource =
      effectiveConfig.specialistModifiers.length > 0 ? 'package_config' : 'none';
    let selectedSpecialistSlugs: string[] = [...effectiveConfig.specialistModifiers];
    let customRoutingSummary: CustomSpecialistRoutingSummary | null = null;
    let customRoutingCostUsd: number | null = null;

    let pendingCustomSpecialistRouting: ReportCheckpointState['customSpecialistRouting'] =
      order.checkpoint_json?.customSpecialistRouting ?? null;

    if (isCustomVedicRoutingEligible) {
      const priorRouted = order.checkpoint_json?.customSpecialistRouting;
      if (
        priorRouted &&
        Array.isArray(priorRouted.selectedSlugs) &&
        priorRouted.routingSummary
      ) {
        // Reuse exact routed methodology across retries/checkpoints/AutoCorrect/follow-up.
        selectedSpecialistSlugs = [...priorRouted.selectedSlugs];
        specialistSelectionSource = 'custom_routing';
        customRoutingSummary = {
          ...priorRouted.routingSummary,
          reusedFromCheckpoint: true,
        };
      } else {
        try {
          const adaptiveCfg =
            (deps.getAdaptiveCiConfig
              ? await deps.getAdaptiveCiConfig()
              : (await getChatbotConfig()).adaptive_ci_config) || DEFAULT_ADAPTIVE_CI_CONFIG;
          const temporalSlugLower = (effectiveConfig.temporalModifierSlug || '').trim().toLowerCase();
          const candidateCartridges = [...(adaptiveCfg.cartridges || [])]
            .filter(
              (c) =>
                !c.mandatory &&
                c.enabled !== false &&
                c.published !== false &&
                Boolean(c.slug?.trim()) &&
                (!temporalSlugLower || c.slug.trim().toLowerCase() !== temporalSlugLower)
            )
            .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));

          // Check real prompt body availability via memoized resolver so selected slugs aren't fetched twice.
          const resolvedCandidates = await Promise.all(
            candidateCartridges.map(async (entry) => {
              try {
                const rec = await resolvePromptFn(entry.slug);
                const charCount =
                  rec && rec.status === 'found' && rec.promptBody?.trim()
                    ? rec.promptBody.trim().length
                    : 0;
                return { entry, charCount };
              } catch {
                return { entry, charCount: 0 };
              }
            })
          );

          const eligibleCartridges: AdaptiveCiEligibleCartridge[] = resolvedCandidates.map(
            ({ entry, charCount }) => ({
              slug: entry.slug,
              label: entry.label,
              routingDescription: entry.routingDescription,
              mandatory: false,
              enabled: entry.enabled !== false,
              published: entry.published !== false,
              charCount,
            })
          );

          const routingPromptParts = [
            `Consultation objective: ${catalogItem.name}${catalogItem.category ? ` (${catalogItem.category})` : ''}`,
            order.user_questions?.trim() ? `Specific customer questions:\n${order.user_questions.trim()}` : '',
            order.custom_question_text?.trim()
              ? `Customer situation & custom question:\n${order.custom_question_text.trim()}`
              : '',
            intakeContextBlockEarly ? `Customer intake context:\n${intakeContextBlockEarly}` : '',
            partnerProfile
              ? 'Relationship context: Dual-chart / partner synastry consultation involving Chart A and Chart B.'
              : '',
          ].filter(Boolean);

          const routingInput: AdaptiveCiRoutingInput = {
            userPrompt: routingPromptParts.join('\n\n') || catalogItem.name,
            lifeContext: profile.life_context_json ?? null,
            cartridges: eligibleCartridges,
            maxSpecialists: Math.max(1, Math.min(4, adaptiveCfg.max_specialists || 2)),
            timeoutMs: adaptiveCfg.jev_timeout_ms,
            model: adaptiveCfg.jev_model || undefined,
            jevEnabled: adaptiveCfg.jev_enabled !== false,
            modeSlug: 'vedic',
          };

          const routingResult = deps.routeCustomSpecialists
            ? await deps.routeCustomSpecialists(routingInput)
            : await classifyAdaptiveCiRouting(routingInput);

          selectedSpecialistSlugs = Array.from(
            new Set(
              (routingResult.selectedSpecialistSlugs || [])
                .map((s) => String(s || '').trim())
                .filter(Boolean)
            )
          );
          specialistSelectionSource = 'custom_routing';
          customRoutingSummary = {
            source: routingResult.source,
            jevAttempted: Boolean(routingResult.jevAttempted),
            model: routingResult.model ?? null,
            catalogueVersion: routingResult.catalogueVersion ?? null,
            eligibleSlugs: [...(routingResult.eligibleSlugs || [])],
            rawClassifiedSlugs: [...(routingResult.rawClassifiedSlugs || [])],
            selectedSpecialistSlugs: [...selectedSpecialistSlugs],
            excludedByLimitSlugs: [...(routingResult.excludedByLimitSlugs || [])],
            intent: routingResult.intent ?? null,
            legacyIntent: routingResult.legacyIntent ?? null,
            fluency: routingResult.fluency ?? null,
            nativeConfidence: routingResult.nativeConfidence
              ? { ...routingResult.nativeConfidence }
              : null,
            latencyMs: Number.isFinite(routingResult.latencyMs)
              ? Math.max(0, Math.round(routingResult.latencyMs))
              : 0,
            routingCallsCount: Number.isFinite(routingResult.routingCallsCount)
              ? Math.max(0, Math.round(routingResult.routingCallsCount))
              : 0,
            estimatedCostUsd:
              typeof routingResult.estimatedCostUsd === 'number' &&
              Number.isFinite(routingResult.estimatedCostUsd)
                ? routingResult.estimatedCostUsd
                : null,
            costBasis: routingResult.costBasis,
            fallbackUsed: Boolean(routingResult.fallbackUsed),
            fallbackReason: routingResult.fallbackReason ?? null,
            error: routingResult.error ?? null,
            reusedFromCheckpoint: false,
          };
          customRoutingCostUsd = customRoutingSummary.estimatedCostUsd;

          // Hold routed methodology until checkpointState is initialized (persisted right below).
          pendingCustomSpecialistRouting = {
            selectedSlugs: [...selectedSpecialistSlugs],
            routingSummary: { ...customRoutingSummary },
            resolvedAt: new Date().toISOString(),
          };
        } catch (routeErr) {
          specialistSelectionSource = 'custom_routing';
          customRoutingSummary = {
            source: 'fallback_error',
            jevAttempted: false,
            model: null,
            catalogueVersion: null,
            eligibleSlugs: [],
            rawClassifiedSlugs: [],
            selectedSpecialistSlugs: [],
            excludedByLimitSlugs: [],
            intent: null,
            legacyIntent: null,
            fluency: null,
            nativeConfidence: null,
            latencyMs: 0,
            routingCallsCount: 0,
            estimatedCostUsd: null,
            costBasis: 'unavailable',
            fallbackUsed: true,
            fallbackReason: 'custom_routing_exception',
            error: routeErr instanceof Error ? routeErr.message : String(routeErr),
            reusedFromCheckpoint: false,
          };
        }
      }
      effectiveConfigSources.specialistModifiers = 'custom_routing';
    } else if (effectiveConfig.specialistModifiers.length > 0) {
      effectiveConfigSources.specialistModifiers = 'override';
    } else {
      effectiveConfigSources.specialistModifiers = 'none';
    }

    // Wave 3: Run Chart A dossier, Chart B dossier (strictly isolated repos), verifier/autocorrect prompts,
    // and Vedic Adaptive CI prompts + report-only modifiers concurrently.
    const toolkitRepo = deps.getToolkitRepository(profile);
    const partnerToolkitRepo = partnerProfile ? deps.getToolkitRepository(partnerProfile) : null;

    const [
      dossier,
      partnerDossier,
      verifyPromptRecord,
      autoCorrectPromptRecord,
      vedicPromptBundle,
      reportOnlyBodies,
    ] = await Promise.all([
      buildReportAnalyticalDossierContext({
        profile,
        actorUserId: order.user_id,
        reportName: catalogItem.name,
        reportCategory: catalogItem.category,
        mode,
        toolkitRepo,
        ciConfig: effectiveCiConfig,
        loadReportMarkdownSheet: deps.loadReportMarkdownSheet,
      }),
      partnerProfile && partnerToolkitRepo
        ? buildReportAnalyticalDossierContext({
            profile: partnerProfile,
            actorUserId: order.user_id,
            reportName: `${catalogItem.name} (Chart B)`,
            reportCategory: catalogItem.category,
            mode,
            toolkitRepo: partnerToolkitRepo,
            ciConfig: effectiveCiConfig,
            loadReportMarkdownSheet: deps.loadReportMarkdownSheet,
          })
        : Promise.resolve(null),
      effectiveConfig.verification.promptSlug
        ? resolvePromptFn(effectiveConfig.verification.promptSlug)
        : Promise.resolve(null),
      effectiveConfig.autoCorrect.promptSlug
        ? resolvePromptFn(effectiveConfig.autoCorrect.promptSlug)
        : Promise.resolve(null),
      mode === 'vedic'
        ? Promise.all([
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
            ...selectedSpecialistSlugs.map((slug) => resolvePromptFn(slug)),
          ])
        : Promise.resolve(null),
      reportOnlySlugs.length > 0 ? resolvePromptBodiesMemo(reportOnlySlugs) : Promise.resolve(null),
    ]);

    const combinedEvidenceBrief = partnerDossier
      ? `=== CHART A (PRIMARY PROFILE: ${profile.name}) ===\n${dossier.structuredEvidenceBriefMarkdown}\n\n=== CHART B (PARTNER PROFILE: ${partnerProfile!.name}) ===\n${partnerDossier.structuredEvidenceBriefMarkdown}\n\nSTRICT SEPARATION RULE: Never mix placements, dashas, houses, or strengths between Chart A and Chart B. Always label Chart A vs Chart B explicitly.`
      : dossier.structuredEvidenceBriefMarkdown;

    const deliverablesDirective = formatDeliverablesDirectiveBlock(deliverables);
    const intakeContextBlock = formatIntakeAnswersForPrompt(order.intake_answers_json);
    const languagePref = userRow?.default_language || 'English';
    const targetDateIso = new Date().toISOString().slice(0, 10);

    const baseModel =
      effectiveConfig.generation.modelId?.trim() || runtime.consultationModel;
    const isComprehensiveScope =
      catalogItem.internal_profile_tier === 'comprehensive' ||
      ciConfig?.executionStrategy === 'multi_pass' ||
      Boolean(partnerProfile);
    const standardPrimaryMaxTokens =
      effectiveConfig.generation.maxOutputTokens || DEFAULT_PRIMARY_SYNTHESIS_MAX_TOKENS;
    const comprehensivePrimaryMaxTokens =
      effectiveConfig.generation.comprehensiveMaxOutputTokens ||
      DEFAULT_COMPREHENSIVE_SYNTHESIS_MAX_TOKENS;
    const editorialPrimaryMaxTokens =
      effectiveConfig.generation.editorialMaxOutputTokens ||
      DEFAULT_EDITORIAL_SYNTHESIS_MAX_TOKENS;
    const basePrimaryMaxTokens = isComprehensiveScope
      ? comprehensivePrimaryMaxTokens
      : standardPrimaryMaxTokens;
    const primaryMaxTokens = clampTokenBudgetToModel(
      basePrimaryMaxTokens,
      baseModel,
      Math.max(SYNTHESIS_ADAPTIVE_CEILING, basePrimaryMaxTokens)
    ).effectiveTokens;
    const primaryTemperature = effectiveConfig.generation.temperature;
    const primaryReasoning = mapInstantClarityReasoningToOpenRouter(
      effectiveConfig.generation.reasoningEffort
    );
    const verifyModel = effectiveConfig.verification.modelId?.trim() || baseModel;
    const verifyTemperature = effectiveConfig.verification.temperature;
    const verifyReasoning = mapInstantClarityReasoningToOpenRouter(
      effectiveConfig.verification.reasoningEffort
    );
    const rawVerifyMaxTokens =
      effectiveConfig.verification.maxOutputTokens || DEFAULT_VERIFICATION_MAX_TOKENS;
    const verifyMaxTokens = clampTokenBudgetToModel(
      rawVerifyMaxTokens,
      verifyModel,
      Math.max(VERIFIER_ADAPTIVE_CEILING, rawVerifyMaxTokens)
    ).effectiveTokens;
    const rawPostVerifyMaxTokens =
      effectiveConfig.verification.postCorrectionMaxOutputTokens ||
      effectiveConfig.verification.maxOutputTokens ||
      DEFAULT_POST_CORRECTION_VERIFICATION_MAX_TOKENS;
    const postVerifyMaxTokens = clampTokenBudgetToModel(
      rawPostVerifyMaxTokens,
      verifyModel,
      Math.max(VERIFIER_ADAPTIVE_CEILING, rawPostVerifyMaxTokens)
    ).effectiveTokens;
    const autoCorrectModel = effectiveConfig.autoCorrect.modelId?.trim() || baseModel;
    const autoCorrectTemperature = effectiveConfig.autoCorrect.temperature;
    const autoCorrectReasoning = mapInstantClarityReasoningToOpenRouter(
      effectiveConfig.autoCorrect.reasoningEffort
    );
    const rawAutoCorrectMaxTokens =
      effectiveConfig.autoCorrect.maxOutputTokens || DEFAULT_AUTOCORRECT_MAX_TOKENS;
    const autoCorrectMaxTokens = clampTokenBudgetToModel(
      rawAutoCorrectMaxTokens,
      autoCorrectModel,
      Math.max(AUTOCORRECT_ADAPTIVE_CEILING, rawAutoCorrectMaxTokens)
    ).effectiveTokens;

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
    let vedicAdaptiveCiPrompt: AdaptiveCiBuiltPrompt | null = null;
    let reportDirectiveText = '';
    let originalSynthesisMethodology: AutoCorrectOriginalMethodology | null = null;
    let promptResolution: ReportOrderPromptResolution = {
      selectionSource: specialistSelectionSource,
      isCustomConsultation,
      requestedSlugs: [...effectiveConfig.specialistModifiers],
      selectedSlugs: [...selectedSpecialistSlugs],
      missingRequiredSlugs: [],
      emptyRequiredSlugs: [],
      unavailableRequiredSlugs: [],
      components: [],
      routingSummary: customRoutingSummary,
      autoCorrectMethodologyDelivered: false,
      autoCorrectMethodologyKeys: [],
      temporalRequestedButUnavailable: false,
    };
    const capturedPromptComponents: ReportOrderTracePromptComponent[] = [];
    const capturedReportOnlyModifiers: Array<{ slug: string; body: string; charCount: number }> = [];
    const capturedPrimaryStages: ReportOrderTraceStage[] = [];
    let lastAssembledSystemPrompt = '';
    let lastAssembledUserPrompt = '';
    const priorCostState = order.checkpoint_json?.costState;
    const priorTokens = order.generation_tokens_json ?? priorCostState;
    const tokenTotals: ReportTokenUsageTotals = {
      promptTokens:
        typeof priorTokens?.promptTokens === 'number' && Number.isFinite(priorTokens.promptTokens)
          ? Math.max(0, Math.round(priorTokens.promptTokens))
          : 0,
      completionTokens:
        typeof priorTokens?.completionTokens === 'number' &&
        Number.isFinite(priorTokens.completionTokens)
          ? Math.max(0, Math.round(priorTokens.completionTokens))
          : 0,
      totalTokens:
        typeof priorTokens?.totalTokens === 'number' && Number.isFinite(priorTokens.totalTokens)
          ? Math.max(0, Math.round(priorTokens.totalTokens))
          : 0,
      synthesisPasses:
        typeof priorTokens?.synthesisPasses === 'number' &&
        Number.isFinite(priorTokens.synthesisPasses)
          ? Math.max(0, Math.round(priorTokens.synthesisPasses))
          : 0,
      verificationCalls:
        typeof priorTokens?.verificationCalls === 'number' &&
        Number.isFinite(priorTokens.verificationCalls)
          ? Math.max(0, Math.round(priorTokens.verificationCalls))
          : 0,
      verifierCalls:
        typeof priorTokens?.verifierCalls === 'number' &&
        Number.isFinite(priorTokens.verifierCalls)
          ? Math.max(0, Math.round(priorTokens.verifierCalls))
          : 0,
      adjudicationCalls:
        typeof priorTokens?.adjudicationCalls === 'number' &&
        Number.isFinite(priorTokens.adjudicationCalls)
          ? Math.max(0, Math.round(priorTokens.adjudicationCalls))
          : 0,
      autoCorrectCalls:
        typeof priorTokens?.autoCorrectCalls === 'number' &&
        Number.isFinite(priorTokens.autoCorrectCalls)
          ? Math.max(0, Math.round(priorTokens.autoCorrectCalls))
          : 0,
    };
    const priorCostUsd =
      typeof order.generation_cost_usd === 'number' && Number.isFinite(order.generation_cost_usd)
        ? order.generation_cost_usd
        : typeof priorCostState?.costUsd === 'number' && Number.isFinite(priorCostState.costUsd)
          ? priorCostState.costUsd
          : null;
    const costRef: { usd: number | null } = { usd: priorCostUsd };
    let anyCostMissing = Boolean(priorCostState?.anyCostMissing);

    let stepOutputs: StepOutputRecord[] = [];
    const checkpointState: ReportCheckpointState = {
      version: 1,
      stageKey: order.checkpoint_json?.stageKey || 'prep',
      updatedAt: new Date().toISOString(),
      primaryStepsValid: Boolean(order.checkpoint_json?.primaryStepsValid),
      primaryCompletedCount: order.checkpoint_json?.primaryCompletedCount ?? 0,
      expectedPrimarySteps: order.checkpoint_json?.expectedPrimarySteps ?? 1,
      legacySourceDetected: Boolean(order.checkpoint_json?.legacySourceDetected),
      archivedStepOutputs: Array.isArray(order.checkpoint_json?.archivedStepOutputs)
        ? [...order.checkpoint_json!.archivedStepOutputs]
        : [],
      lastAutoCorrectedMarkdown: order.checkpoint_json?.lastAutoCorrectedMarkdown ?? null,
      autoCorrectPasses: order.checkpoint_json?.autoCorrectPasses ?? 0,
      recoveryAttemptsUsed:
        typeof order.checkpoint_json?.recoveryAttemptsUsed === 'number'
          ? Math.max(0, Math.floor(order.checkpoint_json.recoveryAttemptsUsed))
          : 0,
      verificationMode: effectiveVerificationMode,
      verificationModeSource: resolvedVerificationMode.source,
      customSpecialistRouting: pendingCustomSpecialistRouting,
      lastStageTelemetry: order.checkpoint_json?.lastStageTelemetry,
      costState: {
        ...tokenTotals,
        costUsd: costRef.usd,
        anyCostMissing,
        costIsPartial: true,
      },
    };
    if (
      (pendingCustomSpecialistRouting && !order.checkpoint_json?.customSpecialistRouting) ||
      order.checkpoint_json?.verificationMode !== effectiveVerificationMode
    ) {
      await writeFenced({
        checkpoint_json: { ...checkpointState },
      }).catch(() => {});
    }

    const persistIncrementalCheckpoint = async (params: {
      stageKey: string;
      progressStep?: string;
      stepOutputs?: StepOutputRecord[];
      telemetry?: ReportStageTelemetrySummary;
      costIsPartial?: boolean;
      extraFields?: Record<string, unknown>;
    }): Promise<void> => {
      const nowIso = new Date().toISOString();
      checkpointState.stageKey = params.stageKey;
      checkpointState.updatedAt = nowIso;
      if (params.telemetry) {
        checkpointState.lastStageTelemetry = params.telemetry;
      }
      checkpointState.costState = {
        ...tokenTotals,
        costUsd: costRef.usd,
        anyCostMissing,
        costIsPartial: params.costIsPartial !== false,
      };
      const payload: Record<string, unknown> = {
        stage_key: params.stageKey,
        last_progress_at: nowIso,
        generation_tokens_json: { ...tokenTotals },
        generation_cost_usd: costRef.usd,
        cost_is_partial: params.costIsPartial !== false,
        checkpoint_json: { ...checkpointState },
        ...(params.progressStep ? { progress_step: params.progressStep } : {}),
        ...(params.stepOutputs ? { step_outputs_json: params.stepOutputs } : {}),
        ...(params.extraFields || {}),
      };
      await writeFenced(payload);
    };

    // Lightweight targeted column update after non-structural LLM/verifier calls:
    // persists ONLY scalar/token/cost columns — never rewrites checkpoint_json
    // (which carries lastAutoCorrectedMarkdown / archivedStepOutputs) or step_outputs_json.
    const persistIncrementalCostUpdate = async (params: {
      stageKey: string;
      telemetry?: ReportStageTelemetrySummary;
      costIsPartial?: boolean;
    }): Promise<void> => {
      const nowIso = new Date().toISOString();
      checkpointState.stageKey = params.stageKey;
      checkpointState.updatedAt = nowIso;
      if (params.telemetry) {
        checkpointState.lastStageTelemetry = params.telemetry;
      }
      checkpointState.costState = {
        ...tokenTotals,
        costUsd: costRef.usd,
        anyCostMissing,
        costIsPartial: params.costIsPartial !== false,
      };
      await writeFenced({
        stage_key: params.stageKey,
        last_progress_at: nowIso,
        generation_tokens_json: { ...tokenTotals },
        generation_cost_usd: costRef.usd,
        cost_is_partial: params.costIsPartial !== false,
      });
    };

    const liveVerificationStages: ReportOrderTraceStage[] = [];
    const currentAttemptNumber = Math.max(1, Number(activeFence.attemptCount ?? order.attempt_count ?? 1));

    const buildCheckpointInventory = (): ReportOrderCheckpointInventory => ({
      hasStepOutputs: stepOutputs.length > 0,
      stepOutputsCount: stepOutputs.length,
      stepOutputsByteSize: computeUtf8ByteSize(stepOutputs),
      checkpointType: 'phase02_structured',
      primaryStepsValid: checkpointState.primaryStepsValid,
      primaryCompletedCount: checkpointState.primaryCompletedCount,
      expectedPrimarySteps: checkpointState.expectedPrimarySteps,
      hasAutoCorrectedDraft: Boolean(checkpointState.lastAutoCorrectedMarkdown),
      autoCorrectPasses: checkpointState.autoCorrectPasses ?? 0,
      savedStages: stepOutputs.map((s, idx) => ({
        stepNumber: s.stepNumber || idx + 1,
        title: s.title,
        charLength: s.content.length,
        completedAt: s.completedAt || null,
      })),
    });

    const upsertStageRecord = (
      arr: ReportOrderTraceStage[],
      entry: ReportOrderTraceStage
    ) => {
      const idx = arr.findIndex(
        (s) =>
          s.stage === entry.stage &&
          s.purpose === entry.purpose &&
          s.attempt === entry.attempt &&
          s.chunkIndex === entry.chunkIndex
      );
      if (idx >= 0) {
        arr[idx] = entry;
      } else {
        arr.push(entry);
      }
    };

    const buildAndPersistOrderTrace = async (traceInput: {
      finalStatus: 'queued' | 'processing' | 'completed' | 'failed';
      isFinal?: boolean;
      costIsPartial?: boolean;
      verificationState?: ReportOrderVerificationState;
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
      verifierAttempted?: boolean;
      verifierParsed?: boolean;
      verificationMode?: InstantClarityVerificationMode;
      independentLlmVerificationPerformed?: boolean;
      deterministicWarnings?: VerificationDefect[];
      finalMarkdown: string | null;
      reportSummaryCapsule: string | null;
      legacyPinnedDirectiveText: string | null;
      failureClassification?: string | null;
    }): Promise<ReportOrderTrace> => {
      const capturedAt = new Date().toISOString();
      const retentionDays = Math.max(1, Math.round(effectiveConfig.traceRetentionDays || 90));
      const retentionExpiresAt = new Date(Date.now() + retentionDays * 86_400_000).toISOString();
      const natalMd = dossier.natalMarkdown ?? null;
      const temporalMd = effectiveConfig.includeTemporal ? dossier.temporalMarkdown ?? null : null;
      const partnerMd = partnerDossier ? partnerDossier.structuredEvidenceBriefMarkdown : null;
      const isFinal =
        typeof traceInput.isFinal === 'boolean'
          ? traceInput.isFinal
          : traceInput.finalStatus === 'completed' || traceInput.finalStatus === 'failed';
      const costIsPartial =
        typeof traceInput.costIsPartial === 'boolean'
          ? traceInput.costIsPartial
          : !isFinal;
      const costDisplayState: ReportOrderCostDisplayState =
        costRef.usd === null || costRef.usd === undefined
          ? 'not_recorded'
          : costIsPartial
            ? 'partial'
            : 'final';
      const mergedStages = [...capturedPrimaryStages, ...traceInput.verificationStages];
      const totalCachedTokens = mergedStages.reduce(
        (acc, s) => acc + (typeof s.cachedTokens === 'number' ? s.cachedTokens : 0),
        0
      );
      const totalReasoningTokens = mergedStages.reduce(
        (acc, s) => acc + (typeof s.reasoningTokens === 'number' ? s.reasoningTokens : 0),
        0
      );
      const derivedVerificationState: ReportOrderVerificationState =
        traceInput.verificationState ??
        (traceInput.verifierRan || traceInput.verifierAttempted
          ? traceInput.remainingDefects.length > 0 || traceInput.finalStatus === 'failed'
            ? 'failed'
            : 'executed'
          : traceInput.finalStatus === 'processing' || traceInput.finalStatus === 'queued'
            ? 'pending'
            : 'skipped');
      const derivedLifecycle: ReportOrderLifecycleState =
        traceInput.finalStatus === 'completed'
          ? 'completed'
          : traceInput.finalStatus === 'failed'
            ? 'failed'
            : currentAttemptNumber > 1
              ? 'recovering'
              : traceInput.finalStatus === 'queued'
                ? 'queued'
                : 'active';

      const rawTrace: ReportOrderTrace = {
        schemaVersion: 'ic_order_trace.1.0',
        orderId,
        consultationRef: resolveConsultationRef(order),
        userId: order.user_id,
        productId: catalogItem.id,
        productSlug: catalogItem.slug ?? null,
        productName: catalogItem.name,
        astrologyMode: mode,
        capturedAt,
        retentionExpiresAt,
        finalStatus: traceInput.finalStatus,
        isFinal,
        attemptNumber: currentAttemptNumber,
        lifecycleState: derivedLifecycle,
        lastPersistedProgressAt: capturedAt,
        stale: false,
        staleReason: null,
        costIsPartial,
        costDisplayState,
        verificationState: derivedVerificationState,
        verificationMode: traceInput.verificationMode ?? effectiveVerificationMode,
        independentLlmVerificationPerformed:
          typeof traceInput.independentLlmVerificationPerformed === 'boolean'
            ? traceInput.independentLlmVerificationPerformed
            : derivedVerificationState === 'deterministic_only'
              ? false
              : traceInput.verifierRan,
        ...(Array.isArray(traceInput.deterministicWarnings)
          ? { deterministicWarnings: traceInput.deterministicWarnings }
          : {}),
        checkpointInventory: buildCheckpointInventory(),
        errorCode: traceInput.errorCode,
        errorMessage: traceInput.errorMessage,
        failureClassification: traceInput.failureClassification ?? null,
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
        promptResolution,
        evidencePayload: {
          sourcePipeline: dossier.sourcePipeline,
          mode,
          domain: dossier.markdownSheetDomain ?? dossier.targetDomain ?? null,
          sheetMode: dossier.markdownSheetMode ?? effectiveConfig.sheetMode ?? null,
          sheetSource: dossier.markdownSheetSource ?? null,
          includeTemporal: Boolean(temporalMd),
          includeTemporalRequested: effectiveConfig.includeTemporal,
          includeTemporalDelivered: Boolean(temporalMd),
          temporalRegenerated: Boolean(dossier.temporalRegenerated || partnerDossier?.temporalRegenerated),
          temporalSource: dossier.temporalSource ?? null,
          temporalUnavailableReason:
            effectiveConfig.includeTemporal && !temporalMd
              ? dossier.temporalUnavailableReason ?? 'temporal_snapshot_unavailable'
              : null,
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
        stages: mergedStages,
        deterministicFindings: {
          initial: traceInput.initialDeterministic,
          final: traceInput.finalDeterministic,
        },
        defectsFound: traceInput.defectsFound,
        remainingDefects: traceInput.remainingDefects,
        autoCorrected: traceInput.autoCorrected,
        autoCorrectPasses: traceInput.autoCorrectPasses,
        verifierRan: traceInput.verifierRan,
        ...(typeof traceInput.verifierAttempted === 'boolean'
          ? { verifierAttempted: traceInput.verifierAttempted }
          : {}),
        ...(typeof traceInput.verifierParsed === 'boolean'
          ? { verifierParsed: traceInput.verifierParsed }
          : {}),
        finalMarkdown: traceInput.finalMarkdown,
        reportSummaryCapsule: traceInput.reportSummaryCapsule,
        metrics: {
          promptTokens: tokenTotals.promptTokens,
          completionTokens: tokenTotals.completionTokens,
          totalTokens: tokenTotals.totalTokens,
          synthesisPasses: tokenTotals.synthesisPasses,
          verificationCalls: tokenTotals.verificationCalls,
          verifierCalls: tokenTotals.verifierCalls ?? 0,
          adjudicationCalls: tokenTotals.adjudicationCalls ?? 0,
          autoCorrectCalls: tokenTotals.autoCorrectCalls ?? 0,
          costUsd: costRef.usd,
          totalDurationMs: Math.max(0, Date.now() - runStartedMs),
          cachedTokens: totalCachedTokens > 0 ? totalCachedTokens : null,
          reasoningTokens: totalReasoningTokens > 0 ? totalReasoningTokens : null,
        },
        orderMeta: {
          batchId: order.batch_id ?? null,
          chargeTxId: order.charge_tx_id ?? null,
          chargeReferenceId: order.charge_reference_id ?? null,
          refundTxId: order.refund_tx_id ?? null,
          recoveryHold: order.recovery_hold === true,
          recoveryHoldReason: order.recovery_hold_reason ?? null,
          recoveryHoldAt: order.recovery_hold_at ?? null,
          isTestOrder: order.is_test_order === true,
          creditsCharged: Number(order.credits_charged || 0),
          refundedAt: order.refunded_at ?? null,
          attemptCount: currentAttemptNumber,
          maxAttempts: Number(order.max_attempts || 3),
          leaseOwner: workerId,
          leaseExpiresAt: order.lease_expires_at ?? null,
          lastHeartbeatAt: order.last_heartbeat_at ?? null,
          lastProgressAt: capturedAt,
          queuedAt: order.queued_at ?? null,
          dispatchedAt: order.dispatched_at ?? null,
          stageKey: checkpointState.stageKey,
          stageStartedAt: order.stage_started_at ?? null,
          progressStep: order.progress_step ?? null,
          linkedConversationId: order.linked_conversation_id ?? null,
          createdAt: order.created_at ?? null,
          completedAt: isFinal && traceInput.finalStatus === 'completed' ? capturedAt : null,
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

    const persistLiveTraceBestEffort = async (opts?: {
      verificationStages?: ReportOrderTraceStage[];
      verificationState?: ReportOrderVerificationState;
    }): Promise<void> => {
      if (!deps.saveOrderTrace) return;
      try {
        await buildAndPersistOrderTrace({
          finalStatus: 'processing',
          isFinal: false,
          costIsPartial: true,
          verificationState: opts?.verificationState ?? 'pending',
          errorCode: null,
          errorMessage: null,
          verificationStages: opts?.verificationStages ?? liveVerificationStages,
          overflowLogs: [],
          initialDeterministic: null,
          finalDeterministic: null,
          defectsFound: [],
          remainingDefects: [],
          autoCorrected: Boolean(checkpointState.lastAutoCorrectedMarkdown),
          autoCorrectPasses: checkpointState.autoCorrectPasses ?? 0,
          verifierRan: liveVerificationStages.some((s) => s.purpose === 'verify' || s.purpose === 'adjudicate'),
          verifierAttempted: liveVerificationStages.some((s) => s.purpose === 'verify' || s.purpose === 'adjudicate'),
          verifierParsed: liveVerificationStages.some((s) => (s.purpose === 'verify' || s.purpose === 'adjudicate') && s.status === 'completed' && !s.error),
          finalMarkdown: null,
          reportSummaryCapsule: null,
          legacyPinnedDirectiveText: legacyPinnedDirectiveText || null,
        });
      } catch (liveErr) {
        logger.warn('[reportWorker] Live trace snapshot persist failed (non-fatal)', {
          orderId,
          error: liveErr instanceof Error ? liveErr.message : String(liveErr),
        });
      }
    };

    if (mode === 'vedic' && vedicPromptBundle) {
      const [
        masterPrompt,
        generalCartridge,
        comprehensiveConsultationModifier,
        temporalModifier,
        outputFormatPrompt,
        ...specialistCartridges
      ] = vedicPromptBundle;

      if (reportOnlySlugs.length > 0 && reportOnlyBodies) {
        for (const s of reportOnlySlugs) {
          const b = reportOnlyBodies[s];
          if (b && b.trim()) {
            capturedReportOnlyModifiers.push({ slug: s, body: b, charCount: b.length });
          }
        }
        reportDirectiveText = capturedReportOnlyModifiers
          .map((item) => item.body)
          .join('\n\n---\n\n');
      }

      // §10: Evaluate resolution status & safe fingerprint for every mandatory & specialist prompt component.
      const shortPromptFingerprint = (body: string | null | undefined, explicit: string | null | undefined): string | null => {
        if (explicit && String(explicit).trim()) return String(explicit).trim();
        const text = typeof body === 'string' ? body.trim() : '';
        if (!text) return null;
        let h = 2166136261;
        for (let i = 0; i < text.length; i += 1) {
          h ^= text.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return `fnv1a_${(h >>> 0).toString(16)}`;
      };
      const inspectPromptRecord = (
        rec: ResolvedMasterPromptRecord | null | undefined,
        slug: string | null | undefined,
        role: PromptComponentResolutionEntry['role'],
        required: boolean
      ): PromptComponentResolutionEntry => {
        const cleanSlug = slug && String(slug).trim() ? String(slug).trim() : null;
        if (!cleanSlug) {
          return {
            role,
            slug: null,
            status: 'not_requested',
            delivered: false,
            required: false,
            versionOrHash: null,
            charCount: 0,
          };
        }
        const recAny = rec as unknown as Record<string, unknown> | null | undefined;
        // Preserve compatibility with legacy mock shape { slug, found: true, body: '...' }
        if (recAny && recAny.found === true && typeof recAny.body === 'string' && !('status' in recAny)) {
          const legacyBody = recAny.body.trim();
          const st: PromptComponentResolutionStatus = legacyBody ? 'delivered' : 'empty';
          return {
            role,
            slug: cleanSlug,
            status: st,
            delivered: st === 'delivered',
            required,
            versionOrHash: shortPromptFingerprint(legacyBody, null),
            charCount: legacyBody.length,
          };
        }
        if (!rec || rec.status === 'missing') {
          return {
            role,
            slug: cleanSlug,
            status: 'missing',
            delivered: false,
            required,
            versionOrHash: null,
            charCount: 0,
          };
        }
        const statusStr = String(rec.status || '');
        if (statusStr === 'error' || statusStr === 'unavailable') {
          return {
            role,
            slug: cleanSlug,
            status: 'unavailable',
            delivered: false,
            required,
            versionOrHash: null,
            charCount: 0,
          };
        }
        const body = typeof rec.promptBody === 'string' ? rec.promptBody : '';
        if (!body.trim()) {
          return {
            role,
            slug: cleanSlug,
            status: 'empty',
            delivered: false,
            required,
            versionOrHash: shortPromptFingerprint(body, rec.contentHash ?? (rec.version != null ? `v${rec.version}` : null)),
            charCount: 0,
          };
        }
        return {
          role,
          slug: cleanSlug,
          status: 'delivered',
          delivered: true,
          required,
          versionOrHash: shortPromptFingerprint(
            body,
            rec.contentHash ?? (rec.version != null ? `v${rec.version}` : null)
          ),
          charCount: body.length,
        };
      };

      const resolutionEntries: PromptComponentResolutionEntry[] = [
        inspectPromptRecord(masterPrompt, effectiveConfig.masterPromptSlug, 'master_prompt', true),
        inspectPromptRecord(generalCartridge, effectiveConfig.generalModifierSlug, 'general_modifier', true),
        inspectPromptRecord(
          comprehensiveConsultationModifier,
          effectiveConfig.comprehensiveModifierSlug,
          'comprehensive_modifier',
          Boolean(effectiveConfig.comprehensiveModifierSlug?.trim())
        ),
        inspectPromptRecord(
          temporalModifier,
          effectiveConfig.includeTemporal ? effectiveConfig.temporalModifierSlug : null,
          'temporal_modifier',
          Boolean(effectiveConfig.includeTemporal && effectiveConfig.temporalModifierSlug)
        ),
        inspectPromptRecord(
          outputFormatPrompt,
          effectiveConfig.outputFormatSlug,
          'output_format',
          false
        ),
        ...selectedSpecialistSlugs.map((slug, idx) =>
          inspectPromptRecord(specialistCartridges[idx], slug, 'specialist_modifier', true)
        ),
      ];

      const missingRequired = resolutionEntries
        .filter((e) => e.required && e.status === 'missing' && e.slug)
        .map((e) => e.slug as string);
      const emptyRequired = resolutionEntries
        .filter((e) => e.required && e.status === 'empty' && e.slug)
        .map((e) => e.slug as string);
      const unavailableRequired = resolutionEntries
        .filter((e) => e.required && e.status === 'unavailable' && e.slug)
        .map((e) => e.slug as string);

      promptResolution = {
        selectionSource: specialistSelectionSource,
        isCustomConsultation,
        requestedSlugs: [...effectiveConfig.specialistModifiers],
        selectedSlugs: [...selectedSpecialistSlugs],
        missingRequiredSlugs: missingRequired,
        emptyRequiredSlugs: emptyRequired,
        unavailableRequiredSlugs: unavailableRequired,
        components: resolutionEntries,
        routingSummary: customRoutingSummary,
        autoCorrectMethodologyDelivered: false,
        autoCorrectMethodologyKeys: [],
        temporalRequestedButUnavailable: Boolean(
          effectiveConfig.includeTemporal && !dossier.temporalMarkdown?.trim()
        ),
      };

      // Fail-safe (§10): Never silently substitute generic astrology when an explicitly required
      // Specialist Modifier (or required Master/General/Temporal prompt) is missing, empty, or unavailable.
      const hasLegacyAdaptiveFallbackIntent =
        !masterPrompt?.promptBody?.trim() &&
        !generalCartridge?.promptBody?.trim() &&
        (selectedSpecialistSlugs.length === 0) &&
        !((masterPrompt as unknown as Record<string, unknown> | null)?.found === true);

      const hasFailedRequiredSpecialist = resolutionEntries.some(
        (e) => e.role === 'specialist_modifier' && e.required && !e.delivered
      );
      const hasFailedRequiredCore =
        !hasLegacyAdaptiveFallbackIntent &&
        resolutionEntries.some(
          (e) =>
            (e.role === 'master_prompt' ||
              e.role === 'general_modifier' ||
              e.role === 'comprehensive_modifier' ||
              e.role === 'temporal_modifier') &&
            e.required &&
            !e.delivered
        );

      if (hasFailedRequiredSpecialist || hasFailedRequiredCore) {
        const failedDescriptions = resolutionEntries
          .filter((e) => e.required && !e.delivered && e.slug)
          .map((e) => `${e.role}:${e.slug} (${e.status})`);
        const errMessage = `Required Vedic analytical prompt component(s) failed integrity check: ${failedDescriptions.join(', ')}. Refusing to substitute generic astrology.`;
        const failedTrace = await buildAndPersistOrderTrace({
          finalStatus: 'failed',
          isFinal: true,
          costIsPartial: false,
          verificationState: 'skipped',
          errorCode: 'REQUIRED_PROMPT_MISSING',
          errorMessage: errMessage,
          verificationStages: [],
          overflowLogs: [],
          initialDeterministic: null,
          finalDeterministic: null,
          defectsFound: [],
          remainingDefects: [],
          autoCorrected: false,
          autoCorrectPasses: 0,
          verifierRan: false,
          verifierAttempted: false,
          verifierParsed: false,
          finalMarkdown: null,
          reportSummaryCapsule: null,
          legacyPinnedDirectiveText: null,
          failureClassification: 'required_prompt_missing',
        });
        await refundOrderOnFailure(errMessage);
        return {
          ok: false,
          errorCode: 'REQUIRED_PROMPT_MISSING',
          error: errMessage,
          trace: failedTrace,
        };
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

        const deliveredSpecialistRecords = specialistCartridges.filter(
          (s): s is ResolvedMasterPromptRecord =>
            Boolean(s && s.status === 'found' && s.promptBody?.trim())
        );

        const shouldApplySignatureDossier = shouldApplySignatureDossierFormat({
          outputFormatSlug: effectiveConfig.outputFormatSlug,
          outputFormatBody:
            resolvedOutputFormat.status === 'found' ? resolvedOutputFormat.promptBody : null,
        });

        const outputFormatPromptForSynthesis: ResolvedMasterPromptRecord =
          shouldApplySignatureDossier
            ? resolvedOutputFormat.status === 'found' && resolvedOutputFormat.promptBody?.trim()
              ? {
                  ...resolvedOutputFormat,
                  promptBody: `${resolvedOutputFormat.promptBody.trim()}\n\n${SIGNATURE_DOSSIER_FORMAT_INSTRUCTIONS}`,
                }
              : {
                  status: 'found',
                  slug: effectiveConfig.outputFormatSlug || 'signature_dossier_default',
                  displayName: 'Signature Dossier Default',
                  promptBody: SIGNATURE_DOSSIER_FORMAT_INSTRUCTIONS,
                  source: 'override',
                  version: 1,
                  contentHash: 'signature_dossier_v1',
                }
            : resolvedOutputFormat;

        const effectiveOutputFormatSource: 'guide_override' | 'global_default' | 'missing' =
          resolvedOutputFormat.status === 'found'
            ? ciConfig?.outputFormatSlug
              ? 'guide_override'
              : 'global_default'
            : shouldApplySignatureDossier
              ? 'global_default'
              : 'missing';

        // §11: Capture exact originally resolved synthesis methodology for AutoCorrect preservation.
        originalSynthesisMethodology = {
          masterPrompt: masterPrompt.status === 'found' ? masterPrompt.promptBody : null,
          generalModifier: generalCartridge.status === 'found' ? generalCartridge.promptBody : null,
          temporalModifier:
            temporalModifier && temporalModifier.status === 'found'
              ? temporalModifier.promptBody
              : null,
          specialistModifiers: deliveredSpecialistRecords.map((sc) => ({
            slug: sc.slug || 'specialist',
            label: sc.displayName ?? sc.slug ?? null,
            body: sc.promptBody || '',
          })),
          comprehensiveModifier:
            comprehensiveConsultationModifier &&
            comprehensiveConsultationModifier.status === 'found'
              ? comprehensiveConsultationModifier.promptBody
              : null,
          outputFormat:
            outputFormatPromptForSynthesis.status === 'found'
              ? outputFormatPromptForSynthesis.promptBody
              : null,
        };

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
          specialistCartridges: deliveredSpecialistRecords,
          comprehensiveConsultationModifier:
            comprehensiveConsultationModifier &&
            comprehensiveConsultationModifier.status === 'found'
              ? comprehensiveConsultationModifier
              : null,
          outputFormatPrompt: outputFormatPromptForSynthesis,
          outputFormatSource: effectiveOutputFormatSource,
          natalMarkdown: effectiveNatalMd,
          natalBundleHash: dossier.natalBundleHash ?? null,
          natalBundleVersion: dossier.natalBundleVersion ?? null,
          temporalMarkdown: effectiveTemporalMd,
          includeTemporalRequested: effectiveConfig.includeTemporal,
          gocharFeedText: transitsText || null,
          partnerSupplementText:
            partnerSupplementParts.length > 0 ? partnerSupplementParts.join('\n\n') : null,
          profile: profileForPrompt,
          languageSlug: languagePref,
          outputSlug: effectiveConfig.outputFormatSlug || 'detailed',
          responseLength: 'detailed',
          toneMode: 'friendly',
          effectiveFluency: 'guided_bridge',
          legacyIntent:
            customRoutingSummary?.legacyIntent === 'TIMING' || effectiveConfig.includeTemporal
              ? 'TIMING'
              : 'SOFT_HORIZON',
          targetDateIso,
          turnCount: 1,
          disableDualReading: true,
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
        pinnedSlugs.length > 0 ? await resolvePromptBodiesMemo(pinnedSlugs) : {};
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

    const existingCheckpoint = validatePrimaryStepCheckpoint(
      order.step_outputs_json,
      steps.length
    );

    stepOutputs = [];
    let resumeStartIndex = 0;

    if (existingCheckpoint.status === 'complete') {
      // NEVER wipe valid saved Pass 1 checkpoints — jump straight to independent verification!
      stepOutputs = [...existingCheckpoint.validSteps];
      resumeStartIndex = steps.length;
      checkpointState.primaryStepsValid = true;
      checkpointState.primaryCompletedCount = stepOutputs.length;
      checkpointState.expectedPrimarySteps = steps.length;
      checkpointState.legacySourceDetected =
        checkpointState.legacySourceDetected || existingCheckpoint.legacySourceDetected;
      await writeFenced({
        status: 'processing',
        stage_key: 'resumed_from_checkpoint',
        last_progress_at: new Date().toISOString(),
        progress_step: `Resuming from verified Pass ${stepOutputs.length} checkpoint (${modeLabel})`,
        checkpoint_json: { ...checkpointState },
      });
    } else if (existingCheckpoint.status === 'partial') {
      stepOutputs = [...existingCheckpoint.validSteps];
      resumeStartIndex = stepOutputs.length;
      checkpointState.primaryStepsValid = true;
      checkpointState.primaryCompletedCount = stepOutputs.length;
      checkpointState.expectedPrimarySteps = steps.length;
      checkpointState.legacySourceDetected =
        checkpointState.legacySourceDetected || existingCheckpoint.legacySourceDetected;
      await writeFenced({
        status: 'processing',
        stage_key: `resumed_primary_pass_${resumeStartIndex + 1}`,
        last_progress_at: new Date().toISOString(),
        progress_step: `Resuming sequential analysis at pass ${resumeStartIndex + 1} of ${steps.length} (${modeLabel})`,
        checkpoint_json: { ...checkpointState },
      });
    } else {
      if (existingCheckpoint.status === 'corrupt') {
        // Archive invalid prior snapshot before rerunning invalidated step — never silently discard
        checkpointState.archivedStepOutputs = [
          ...(checkpointState.archivedStepOutputs || []),
          {
            archivedAt: new Date().toISOString(),
            reason: existingCheckpoint.reason || 'invalid_checkpoint',
            stepOutputs: order.step_outputs_json,
          },
        ];
      }
      checkpointState.primaryStepsValid = false;
      checkpointState.primaryCompletedCount = 0;
      checkpointState.expectedPrimarySteps = steps.length;
      await writeFenced({
        status: 'processing',
        stage_key: 'primary_pass_1',
        stage_started_at: new Date().toISOString(),
        last_progress_at: new Date().toISOString(),
        progress_step:
          steps.length === 1
            ? `Running comprehensive investigation (${modeLabel})`
            : `Starting sequential analysis (${steps.length} passes · ${modeLabel})`,
        checkpoint_json: { ...checkpointState },
      });
    }

    let accumulatedContext = stepOutputs.map((s) => `### ${s.title}\n${s.content}`).join('\n\n');
    let lastPrimaryCompletionTokens: number | null = null;
    let lastPrimaryFinishReason: string | null = null;
    let recoveryAttemptsUsed = checkpointState.recoveryAttemptsUsed ?? 0;
    let lastPrimaryStepContext: {
      model: string;
      maxTokens: number;
      ceiling: number;
      systemPrompt: string;
      userPrompt: string;
      title: string;
      stepNumber: number;
    } | null = null;

    for (let i = resumeStartIndex; i < steps.length; i++) {
      await renewLease();
      const step = steps[i];
      const isFinalPass = i === steps.length - 1;

      await writeFenced({
        stage_key: `primary_pass_${i + 1}`,
        stage_started_at: new Date().toISOString(),
        last_progress_at: new Date().toISOString(),
        progress_step: step.title || `Pass ${i + 1} of ${steps.length}`,
        ...(stepOutputs.length > 0 ? { step_outputs_json: stepOutputs } : {}),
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
            const bodies = await resolvePromptBodiesMemo(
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
        const bodies = await resolvePromptBodiesMemo(step.promptSlugs);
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
    ? vedicAdaptiveCiPrompt &&
      shouldApplySignatureDossierFormat({
        outputFormatSlug: effectiveConfig.outputFormatSlug,
        outputFormatBody: originalSynthesisMethodology?.outputFormat ?? null,
      })
      ? `FINAL EDITORIAL REQUIREMENT: Assemble the definitive, publication-ready Signature Dossier using the exact semantic fence structure (\`:::chapter\`, \`:::reading\`, \`:::foundations\`, optional \`:::timing\` only when exact authoritative dates exist, optional \`:::callout\`, and closing tags) specified in the system prompt. Open with \`# title (${modeLabel})\`, give every substantive chapter BOTH a generous, warm, self-contained Personal Interpretation (bespoke subject headline — never "Simple Reading"/"Essence"/"Summary") AND full, uncompromising Astrological Foundations (zero dilution, zero artificial word caps), preserve all verified evidence, competing considerations, precision limits, and Rahu/Ketu Shadbala/Ashtakavarga as null/not applicable, never invent probability percentages, composite scores, dates, or comparative superlatives, never leak internal codes or engineering jargon, NEVER emit \`<<<SIMPLE_READING>>>\`, and explicitly answer every user question.`
      : `FINAL EDITORIAL REQUIREMENT: Assemble the definitive, publication-ready complete dossier in rich Markdown (# title including (${modeLabel}), ## major sections matching EVERY REQUIRED deliverable, clear tables where helpful, bulleted action takeaways). Preserve all exact planetary evidence, K08 prerequisite qualifiers, T06 convergence/divergence windows, and K10/T08 precision limits discovered in earlier passes, never invent probability percentages or 0-100 composite scores, isolate Rahu/Ketu Shadbala/Ashtakavarga as null/not applicable, and explicitly answer every user question.`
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

      // Stage-specific analytical output capacity clamped to the step model's supported limit.
      const rawStepBaseMaxTokens =
        isFinalPass && steps.length > 1
          ? editorialPrimaryMaxTokens
          : isComprehensiveScope
            ? comprehensivePrimaryMaxTokens
            : standardPrimaryMaxTokens;
      const stepMaxAllowed = Math.max(SYNTHESIS_ADAPTIVE_CEILING, rawStepBaseMaxTokens);
      const stepBaseClamp = clampTokenBudgetToModel(
        rawStepBaseMaxTokens,
        stepModel,
        stepMaxAllowed
      );
      const stepCeilingClamp = clampTokenBudgetToModel(stepMaxAllowed, stepModel, stepMaxAllowed);
      let currentStepMaxTokens = stepBaseClamp.effectiveTokens;
      const stepCeiling = stepCeilingClamp.effectiveTokens;

      let completedPassOut: ReportLlmCompletionOutput | null = null;
      let completedPassStageName = `primary_pass_${i + 1}`;
      let completedPassDurationMs = 0;
      let completedPassPromptTokens = 0;
      let completedPassCompletionTokens = 0;
      let completedPassTotalTokens = 0;
      let completedPassCostUsd: number | null = null;

      // Bounded truncation-aware synthesis loop: NEVER silently accept a truncated report.
      for (let synthAttempt = 1; synthAttempt <= 2; synthAttempt++) {
        const attemptMaxTokens = currentStepMaxTokens;
        const passStartedMs = Date.now();
        const passStartedAt = new Date().toISOString();
        const passStageName =
          synthAttempt === 1 ? `primary_pass_${i + 1}` : `primary_pass_${i + 1}_retry_${synthAttempt}`;
        const attemptPrompt =
          synthAttempt === 1
            ? prompt
            : `${prompt}\n\n[CAPACITY RECOVERY NOTE: The previous generation pass terminated early due to output limit (maxTokens=${stepBaseClamp.effectiveTokens}). Complete every required analytical section cleanly within the expanded capacity (${attemptMaxTokens} tokens) without padding, repetition, or omitting core evidence.]`;

        upsertStageRecord(capturedPrimaryStages, {
          stage: passStageName,
          purpose: 'synthesis',
          attempt: currentAttemptNumber,
          chunkIndex: null,
          totalChunks: null,
          requestParams: {
            model: stepModel,
            temperature: primaryTemperature ?? null,
            reasoningEffort: effectiveConfig.generation.reasoningEffort ?? null,
            disableReasoning: primaryReasoning.disableReasoning ?? null,
            maxTokens: attemptMaxTokens,
            jsonMode: false,
            provider: 'openrouter',
          },
          systemPrompt: systemPromptForPass,
          userPrompt: attemptPrompt,
          rawResponse: '',
          parsedJson: null,
          durationMs: 0,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          costUsd: null,
          error: null,
          startedAt: passStartedAt,
          completedAt: passStartedAt,
          status: 'running',
          provider: 'openrouter',
        });
        await persistLiveTraceBestEffort();

        let passOut: ReportLlmCompletionOutput | null = null;
        let passErrMsg: string | null = null;
        try {
          passOut = await invokeLlm({
            model: stepModel,
            maxTokens: attemptMaxTokens,
            temperature: primaryTemperature,
            reasoningEffort: primaryReasoning.reasoningEffort,
            disableReasoning: primaryReasoning.disableReasoning,
            purpose: 'synthesis',
            system: systemPromptForPass,
            prompt: attemptPrompt,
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
        const passTruncated =
          !passErrMsg && Boolean(passOut) && isFinishReasonTruncated(passOut?.finishReason);
        const escalatedMaxTokens = passTruncated
          ? computeEscalatedSynthesisMaxTokens(attemptMaxTokens, stepCeiling)
          : attemptMaxTokens;
        const willRetryTruncated =
          passTruncated &&
          synthAttempt === 1 &&
          escalatedMaxTokens > attemptMaxTokens &&
          recoveryAttemptsUsed < 1;

        const passNormalizedCode = passTruncated
          ? 'SYNTHESIS_OUTPUT_TRUNCATED'
          : passOut?.normalizedErrorCode ?? null;
        const passFailureKind = passTruncated ? 'output_truncated' : null;
        const effectivePassErr =
          passErrMsg ||
          (!passOut?.text
            ? `Empty response on ${step.title}`
            : passTruncated
              ? `SYNTHESIS_OUTPUT_TRUNCATED: ${step.title} stopped at finish_reason=${passOut?.finishReason} with maxTokens=${attemptMaxTokens}${willRetryTruncated ? `; escalating to ${escalatedMaxTokens}` : ` (ceiling ${stepCeiling})`}.`
              : null);

        upsertStageRecord(capturedPrimaryStages, {
          stage: passStageName,
          purpose: 'synthesis',
          attempt: currentAttemptNumber,
          chunkIndex: null,
          totalChunks: null,
          requestParams: {
            model: passOut?.model ?? stepModel,
            temperature: primaryTemperature ?? null,
            reasoningEffort: effectiveConfig.generation.reasoningEffort ?? null,
            disableReasoning: primaryReasoning.disableReasoning ?? null,
            maxTokens: attemptMaxTokens,
            jsonMode: false,
            provider: 'openrouter',
          },
          systemPrompt: systemPromptForPass,
          userPrompt: attemptPrompt,
          rawResponse: passOut?.text ?? '',
          parsedJson: null,
          durationMs: passDurationMs,
          promptTokens: passPromptTokens,
          completionTokens: passCompletionTokens,
          totalTokens: passTotalTokens,
          costUsd: passCostUsd,
          error: effectivePassErr,
          startedAt: passStartedAt,
          completedAt: new Date().toISOString(),
          status: effectivePassErr ? 'failed' : 'completed',
          provider: 'openrouter',
          cachedTokens: passOut?.cachedTokens ?? null,
          reasoningTokens: passOut?.reasoningTokens ?? null,
          upstreamRequestId: passOut?.upstreamRequestId ?? null,
          finishReason: passOut?.finishReason ?? null,
          retryCount: passOut?.retryCount ?? 0,
          timedOut: Boolean(passOut?.timedOut),
          normalizedErrorCode: passNormalizedCode,
          failureKind: passFailureKind,
        });

        if (passOut) {
          accumulateTokenUsage(tokenTotals, costRef, passOut, 'synthesis');
          if (passOut.costUsd === null || passOut.costUsd === undefined) {
            anyCostMissing = true;
          }
        }

        if (willRetryTruncated) {
          recoveryAttemptsUsed += 1;
          checkpointState.recoveryAttemptsUsed = recoveryAttemptsUsed;
          currentStepMaxTokens = escalatedMaxTokens;
          await persistIncrementalCheckpoint({
            stageKey: `primary_pass_${i + 1}_truncated_retrying`,
            telemetry: {
              stage: passStageName,
              purpose: 'synthesis',
              model: passOut?.model ?? stepModel,
              promptTokens: passPromptTokens,
              completionTokens: passCompletionTokens,
              totalTokens: passTotalTokens,
              costUsd: passCostUsd,
              cachedTokens: passOut?.cachedTokens ?? null,
              reasoningTokens: passOut?.reasoningTokens ?? null,
              upstreamRequestId: passOut?.upstreamRequestId ?? null,
              finishReason: passOut?.finishReason ?? null,
              retryCount: passOut?.retryCount ?? 0,
              timedOut: Boolean(passOut?.timedOut),
              normalizedErrorCode: passNormalizedCode,
              durationMs: passDurationMs,
              completedAt: new Date().toISOString(),
            },
          });
          await persistLiveTraceBestEffort();
          await renewLease();
          continue;
        }

        if (passErrMsg || passTruncated || !passOut || !passOut.text) {
          if (passOut) {
            await persistIncrementalCheckpoint({
              stageKey: `primary_pass_${i + 1}_error`,
              telemetry: {
                stage: passStageName,
                purpose: 'synthesis',
                model: passOut.model ?? stepModel,
                promptTokens: passPromptTokens,
                completionTokens: passCompletionTokens,
                totalTokens: passTotalTokens,
                costUsd: passCostUsd,
                cachedTokens: passOut.cachedTokens ?? null,
                reasoningTokens: passOut.reasoningTokens ?? null,
                upstreamRequestId: passOut.upstreamRequestId ?? null,
                finishReason: passOut.finishReason ?? null,
                retryCount: passOut.retryCount ?? 0,
                timedOut: Boolean(passOut.timedOut),
                normalizedErrorCode: passNormalizedCode,
                durationMs: passDurationMs,
                completedAt: new Date().toISOString(),
              },
            });
            await persistLiveTraceBestEffort();
          }
          throw new Error(effectivePassErr || `Empty response on ${step.title}`);
        }

        completedPassOut = passOut;
        completedPassStageName = passStageName;
        completedPassDurationMs = passDurationMs;
        completedPassPromptTokens = passPromptTokens;
        completedPassCompletionTokens = passCompletionTokens;
        completedPassTotalTokens = passTotalTokens;
        completedPassCostUsd = passCostUsd;
        break;
      }

      if (!completedPassOut || !completedPassOut.text) {
        throw new Error(`Empty response on ${step.title}`);
      }

      lastPrimaryCompletionTokens =
        completedPassCompletionTokens > 0 ? completedPassCompletionTokens : lastPrimaryCompletionTokens;
      lastPrimaryFinishReason = completedPassOut.finishReason ?? null;
      lastPrimaryStepContext = {
        model: completedPassOut.model ?? stepModel,
        maxTokens: currentStepMaxTokens,
        ceiling: stepCeiling,
        systemPrompt: systemPromptForPass,
        userPrompt: prompt,
        title: step.title,
        stepNumber: step.stepNumber || i + 1,
      };

      stepOutputs.push({
        stepNumber: step.stepNumber || i + 1,
        title: step.title,
        content: completedPassOut.text,
        completedAt: new Date().toISOString(),
      });

      checkpointState.primaryStepsValid = true;
      checkpointState.primaryCompletedCount = stepOutputs.length;
      checkpointState.expectedPrimarySteps = steps.length;

      // Persist step output + incremental tokens/cost immediately after primary LLM call
      await persistIncrementalCheckpoint({
        stageKey: `primary_pass_${i + 1}_done`,
        stepOutputs,
        telemetry: {
          stage: completedPassStageName,
          purpose: 'synthesis',
          model: completedPassOut.model ?? stepModel,
          promptTokens: completedPassPromptTokens,
          completionTokens: completedPassCompletionTokens,
          totalTokens: completedPassTotalTokens,
          costUsd: completedPassCostUsd,
          cachedTokens: completedPassOut.cachedTokens ?? null,
          reasoningTokens: completedPassOut.reasoningTokens ?? null,
          upstreamRequestId: completedPassOut.upstreamRequestId ?? null,
          finishReason: completedPassOut.finishReason ?? null,
          retryCount: completedPassOut.retryCount ?? 0,
          timedOut: Boolean(completedPassOut.timedOut),
          normalizedErrorCode: completedPassOut.normalizedErrorCode ?? null,
          durationMs: completedPassDurationMs,
          completedAt: new Date().toISOString(),
        },
      });
      await persistLiveTraceBestEffort();

      accumulatedContext = stepOutputs.map((s) => `### ${s.title}\n${s.content}`).join('\n\n');
    }

    // Mandatory Essential Integrity Gate (deterministic_only default) OR full LLM Verify & AutoCorrect
    await renewLease();
    await writeFenced({
      stage_key: effectiveVerificationMode === 'deterministic_only' ? 'verify_deterministic' : 'verify_initial',
      stage_started_at: new Date().toISOString(),
      last_progress_at: new Date().toISOString(),
      progress_step:
        effectiveVerificationMode === 'deterministic_only'
          ? 'Checking essential factual safety & integrity invariants'
          : 'Verifying factual grounding, deliverables & epistemic safety',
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

    let verifyResult: Awaited<ReturnType<typeof verifyAndAutoCorrectConsultation>>;
    let deterministicWarningsForTrace: VerificationDefect[] = [];
    const preVerifyTokens = { ...tokenTotals };
    const preVerifyCostUsd = costRef.usd;
    const preVerifyAnyCostMissing = anyCostMissing;
    let lastLiveVerifyUsage = {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      costUsd: null as number | null,
      calls: 0,
    };
    const customerQuestionsTextCombined = [order.user_questions, order.custom_question_text]
      .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      .join('\n\n')
      .trim();
    const effectiveTemporalDelivered = effectiveConfig.includeTemporal && Boolean(dossier.temporalMarkdown?.trim());
    const temporalRequiredForConsultation = inferConsultationRequiresTemporal({
      includeTemporalRequested: effectiveConfig.includeTemporal,
      reportTitle: catalogItem.name,
      reportCategory: catalogItem.category,
      customerQuestionsText: customerQuestionsTextCombined || null,
      deliverables: deliverables.map((d) => `${d.title} ${d.description || ''}`),
    });
    const hasBothPartnerTemporal = partnerDossier
      ? !effectiveConfig.includeTemporal || Boolean(partnerDossier.temporalMarkdown?.trim())
      : true;
    const allRequiredTemporalAvailable = effectiveTemporalDelivered && hasBothPartnerTemporal;
    try {
      if (effectiveVerificationMode === 'deterministic_only') {
        // Bypass LLM verifier/adjudicator/AutoCorrect completely (0 calls).
        const primaryDraft =
          checkpointState.lastAutoCorrectedMarkdown && checkpointState.lastAutoCorrectedMarkdown.trim()
            ? checkpointState.lastAutoCorrectedMarkdown
            : stepOutputs[stepOutputs.length - 1]?.content ?? '';
        let currentDraft = primaryDraft;
        let currentFinishReason = lastPrimaryFinishReason;

        const initialDet = runDeterministicVerificationChecks({
          markdown: currentDraft,
          deliverables,
          config: catalogItem.verification_config_json,
          groundedEvidenceBrief: combinedEvidenceBrief,
          targetDateIso,
          temporalRequired: temporalRequiredForConsultation,
          temporalEvidenceAvailable: allRequiredTemporalAvailable,
        });
        let classification = classifyDeterministicIntegrityDefects({
          markdown: currentDraft,
          deterministic: initialDet,
          deliverables,
          finishReason: currentFinishReason,
        });
        let finalDet = initialDet;

        // At most 1 additional recovery attempt beyond planned synthesis passes,
        // shared between truncation recovery and blocking deterministic integrity correction.
        if (
          classification.blockingDefects.length > 0 &&
          recoveryAttemptsUsed < 1 &&
          lastPrimaryStepContext
        ) {
          recoveryAttemptsUsed += 1;
          checkpointState.recoveryAttemptsUsed = recoveryAttemptsUsed;
          const retryItems = [
            ...classification.blockingDefects.map(
              (d) => `- [BLOCKING ${d.code}] ${d.message}${d.excerpt ? ` (excerpt: "${d.excerpt.slice(0, 140)}")` : ''}`
            ),
            ...classification.retryHintDefects
              .slice(0, 4)
              .map((d) => `- [HINT ${d.code}] ${d.message}`),
          ].join('\n');
          const retryPrompt = `${lastPrimaryStepContext.userPrompt}\n\n[INTEGRITY CORRECTION PASS — FIX ONLY THE FOLLOWING DEFECTS AND RETURN THE COMPLETE REPORT]\n${retryItems}\n\nEnsure zero fabricated probability percentages, zero 0–100 or scalar composite scores, Rahu/Ketu Shadbala/Ashtakavarga isolated as null/not applicable, zero fatalism/medical/legal/guaranteed-return claims, accurate classical Nakshatra lordships and Dasha chronology, and all required deliverable sections addressed clearly.`;
          const retryMaxTokens = isFinishReasonTruncated(currentFinishReason)
            ? computeEscalatedSynthesisMaxTokens(
                lastPrimaryStepContext.maxTokens,
                lastPrimaryStepContext.ceiling
              )
            : lastPrimaryStepContext.maxTokens;
          const retryStartedMs = Date.now();
          const retryStartedAt = new Date().toISOString();
          const retryStageName = `primary_pass_${lastPrimaryStepContext.stepNumber}_integrity_retry`;

          await renewLease();
          await writeFenced({
            stage_key: 'primary_integrity_retry',
            stage_started_at: retryStartedAt,
            last_progress_at: retryStartedAt,
            progress_step: 'Correcting essential integrity issues (single bounded retry)',
            checkpoint_json: { ...checkpointState },
          });

          let retryOut: ReportLlmCompletionOutput | null = null;
          let retryErrMsg: string | null = null;
          try {
            retryOut = await invokeLlm({
              model: lastPrimaryStepContext.model,
              maxTokens: retryMaxTokens,
              temperature: primaryTemperature,
              reasoningEffort: primaryReasoning.reasoningEffort,
              disableReasoning: primaryReasoning.disableReasoning,
              purpose: 'synthesis',
              system: lastPrimaryStepContext.systemPrompt,
              prompt: retryPrompt,
            });
          } catch (rErr) {
            retryErrMsg = rErr instanceof Error ? rErr.message : String(rErr);
          }

          const retryDurationMs = retryOut?.durationMs ?? Math.max(0, Date.now() - retryStartedMs);
          const retryPromptTokens = Number.isFinite(retryOut?.promptTokens)
            ? Math.max(0, Math.round(retryOut!.promptTokens!))
            : 0;
          const retryCompletionTokens = Number.isFinite(retryOut?.completionTokens)
            ? Math.max(0, Math.round(retryOut!.completionTokens!))
            : 0;
          const retryTotalTokens = Number.isFinite(retryOut?.totalTokens)
            ? Math.max(0, Math.round(retryOut!.totalTokens!))
            : retryPromptTokens + retryCompletionTokens;
          const retryCostUsd =
            typeof retryOut?.costUsd === 'number' && Number.isFinite(retryOut.costUsd)
              ? retryOut.costUsd
              : null;

          upsertStageRecord(capturedPrimaryStages, {
            stage: retryStageName,
            purpose: 'synthesis',
            attempt: currentAttemptNumber,
            chunkIndex: null,
            totalChunks: null,
            requestParams: {
              model: retryOut?.model ?? lastPrimaryStepContext.model,
              temperature: primaryTemperature ?? null,
              reasoningEffort: effectiveConfig.generation.reasoningEffort ?? null,
              disableReasoning: primaryReasoning.disableReasoning ?? null,
              maxTokens: retryMaxTokens,
              jsonMode: false,
              provider: 'openrouter',
            },
            systemPrompt: lastPrimaryStepContext.systemPrompt,
            userPrompt: retryPrompt,
            rawResponse: retryOut?.text ?? '',
            parsedJson: null,
            durationMs: retryDurationMs,
            promptTokens: retryPromptTokens,
            completionTokens: retryCompletionTokens,
            totalTokens: retryTotalTokens,
            costUsd: retryCostUsd,
            error: retryErrMsg,
            startedAt: retryStartedAt,
            completedAt: new Date().toISOString(),
            status: retryErrMsg || !retryOut?.text?.trim() ? 'failed' : 'completed',
            provider: 'openrouter',
            cachedTokens: retryOut?.cachedTokens ?? null,
            reasoningTokens: retryOut?.reasoningTokens ?? null,
            upstreamRequestId: retryOut?.upstreamRequestId ?? null,
            finishReason: retryOut?.finishReason ?? null,
            retryCount: retryOut?.retryCount ?? 0,
            timedOut: Boolean(retryOut?.timedOut),
            normalizedErrorCode: retryOut?.normalizedErrorCode ?? null,
            failureKind: retryOut && isFinishReasonTruncated(retryOut.finishReason) ? 'output_truncated' : null,
          });

          if (retryOut) {
            accumulateTokenUsage(tokenTotals, costRef, retryOut, 'synthesis');
            if (retryOut.costUsd === null || retryOut.costUsd === undefined) {
              anyCostMissing = true;
            }
            if (retryOut.text && retryOut.text.trim()) {
              currentDraft = retryOut.text;
              currentFinishReason = retryOut.finishReason ?? null;
              const lastIdx = stepOutputs.length - 1;
              if (lastIdx >= 0) {
                stepOutputs[lastIdx] = {
                  ...stepOutputs[lastIdx],
                  content: currentDraft,
                  completedAt: new Date().toISOString(),
                };
              }
            }
          }

          await persistIncrementalCheckpoint({
            stageKey: retryErrMsg ? 'primary_integrity_retry_error' : 'primary_integrity_retry_done',
            stepOutputs,
            telemetry: {
              stage: retryStageName,
              purpose: 'synthesis',
              model: retryOut?.model ?? lastPrimaryStepContext.model,
              promptTokens: retryPromptTokens,
              completionTokens: retryCompletionTokens,
              totalTokens: retryTotalTokens,
              costUsd: retryCostUsd,
              finishReason: retryOut?.finishReason ?? null,
              retryCount: retryOut?.retryCount ?? 0,
              timedOut: Boolean(retryOut?.timedOut),
              normalizedErrorCode: retryOut?.normalizedErrorCode ?? null,
              durationMs: retryDurationMs,
              completedAt: new Date().toISOString(),
            },
          });

          finalDet = runDeterministicVerificationChecks({
            markdown: currentDraft,
            deliverables,
            config: catalogItem.verification_config_json,
            groundedEvidenceBrief: combinedEvidenceBrief,
            targetDateIso,
            temporalRequired: temporalRequiredForConsultation,
            temporalEvidenceAvailable: allRequiredTemporalAvailable,
          });
          classification = classifyDeterministicIntegrityDefects({
            markdown: currentDraft,
            deterministic: finalDet,
            deliverables,
            finishReason: currentFinishReason,
          });
        }

        // Update preVerify baselines so post-branch token arithmetic stays exact (0 verifier calls added).
        preVerifyTokens.promptTokens = tokenTotals.promptTokens;
        preVerifyTokens.completionTokens = tokenTotals.completionTokens;
        preVerifyTokens.totalTokens = tokenTotals.totalTokens;
        preVerifyTokens.synthesisPasses = tokenTotals.synthesisPasses;
        preVerifyTokens.verificationCalls = tokenTotals.verificationCalls;
        preVerifyTokens.verifierCalls = tokenTotals.verifierCalls;
        preVerifyTokens.adjudicationCalls = tokenTotals.adjudicationCalls;
        preVerifyTokens.autoCorrectCalls = tokenTotals.autoCorrectCalls;

        deterministicWarningsForTrace = classification.warnings;

        if (classification.blockingDefects.length > 0) {
          const blockerCodes = Array.from(
            new Set(classification.blockingDefects.map((d) => d.code))
          ).join(', ');
          const failMessage = `DETERMINISTIC_INTEGRITY_BLOCKED: Objective integrity check failed after bounded retry (${blockerCodes}).`;
          await persistIncrementalCheckpoint({
            stageKey: 'verify_deterministic_failed',
            costIsPartial: false,
          }).catch(() => {});
          const failedTrace = await buildAndPersistOrderTrace({
            finalStatus: 'failed',
            isFinal: true,
            costIsPartial: false,
            verificationState: 'failed',
            verificationMode: 'deterministic_only',
            independentLlmVerificationPerformed: false,
            deterministicWarnings: classification.warnings,
            errorCode: 'DETERMINISTIC_INTEGRITY_BLOCKED',
            errorMessage: failMessage,
            verificationStages: [],
            overflowLogs: [],
            initialDeterministic: initialDet,
            finalDeterministic: finalDet,
            defectsFound: initialDet.defectsFound,
            remainingDefects: classification.blockingDefects,
            autoCorrected: false,
            autoCorrectPasses: 0,
            verifierRan: false,
            verifierAttempted: false,
            verifierParsed: false,
            finalMarkdown: null,
            reportSummaryCapsule: null,
            legacyPinnedDirectiveText: legacyPinnedDirectiveText || null,
            failureClassification: 'deterministic_integrity_blocked',
          });
          await refundOrderOnFailure(failMessage);
          return {
            ok: false,
            errorCode: 'DETERMINISTIC_INTEGRITY_BLOCKED',
            error: failMessage,
            trace: failedTrace,
          };
        }

        const reportSummaryCapsule = buildFallbackReportSummaryCapsule({
          reportTitle: catalogItem.name,
          astrologyMode: mode,
          chartVersion: partnerDossier
            ? `A:${dossier.chartVersion}|B:${partnerDossier.chartVersion}`
            : dossier.chartVersion,
          finalMarkdown: currentDraft,
          provenanceNotices: combinedNotices,
          deliverablesCovered: finalDet.deliverablesCovered,
        });

        verifyResult = {
          finalMarkdown: currentDraft,
          reportSummaryCapsule,
          verificationJson: {
            passed: true,
            checksRun: finalDet.checksRun,
            defectsFound: initialDet.defectsFound,
            warnings: classification.warnings,
            autoCorrected: false,
            autoCorrectPasses: 0,
            deliverablesCovered: finalDet.deliverablesCovered,
            deliverablesMissing: finalDet.deliverablesMissing,
            verifierRan: false,
            verifierAttempted: false,
            verifierParsed: false,
            verificationMode: 'deterministic_only',
            independentLlmVerificationPerformed: false,
            remainingDefects: [],
            verifiedAt: new Date().toISOString(),
          },
          usage: {
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
            costUsd: null,
            calls: 0,
            verifierCalls: 0,
            adjudicationCalls: 0,
            autoCorrectCalls: 0,
          },
          traceStages: [],
          overflowLogs: [],
          initialDeterministic: initialDet,
          finalDeterministic: finalDet,
          autoCorrectMethodologyDelivered: false,
          autoCorrectMethodologyKeys: [],
          autoCorrectMethodologyTruncated: false,
          autoCorrectMethodologyTruncatedKeys: [],
          autoCorrectMethodologyRawChars: 0,
          autoCorrectMethodologyRenderedChars: 0,
        };
      } else {
      verifyResult = await verifyAndAutoCorrectConsultation({
        draftMarkdown:
          checkpointState.lastAutoCorrectedMarkdown && checkpointState.lastAutoCorrectedMarkdown.trim()
            ? checkpointState.lastAutoCorrectedMarkdown
            : stepOutputs[stepOutputs.length - 1].content,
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
        postVerifyMaxTokens,
        draftCompletionTokens: lastPrimaryCompletionTokens,
        autoCorrectPromptBody,
        autoCorrectModel,
        autoCorrectTemperature,
        autoCorrectReasoningEffort: effectiveConfig.autoCorrect.reasoningEffort,
        autoCorrectMaxTokens,
        maxVerifierRetries: effectiveConfig.verification.maxRetries,
        maxAutoCorrectPasses: effectiveConfig.autoCorrect.maxPasses,
        contextBudgetChars: effectiveConfig.verification.contextBudgetChars,
        overflowStrategy: effectiveConfig.verification.overflowStrategy,
        targetDateIso,
        temporalRequired: temporalRequiredForConsultation,
        temporalEvidenceAvailable: allRequiredTemporalAvailable,
        customerQuestionsText: customerQuestionsTextCombined || null,
        intakeSummaryText: intakeContextBlock || null,
        originalMethodology: originalSynthesisMethodology,
        onStageComplete: async (stageInfo) => {
          lastLiveVerifyUsage = stageInfo.totalUsage;
          tokenTotals.promptTokens = preVerifyTokens.promptTokens + stageInfo.totalUsage.promptTokens;
          tokenTotals.completionTokens =
            preVerifyTokens.completionTokens + stageInfo.totalUsage.completionTokens;
          tokenTotals.totalTokens = preVerifyTokens.totalTokens + stageInfo.totalUsage.totalTokens;
          tokenTotals.verificationCalls =
            preVerifyTokens.verificationCalls + stageInfo.totalUsage.calls;
          tokenTotals.verifierCalls =
            (preVerifyTokens.verifierCalls ?? 0) + (stageInfo.totalUsage.verifierCalls ?? 0);
          tokenTotals.adjudicationCalls =
            (preVerifyTokens.adjudicationCalls ?? 0) + (stageInfo.totalUsage.adjudicationCalls ?? 0);
          tokenTotals.autoCorrectCalls =
            (preVerifyTokens.autoCorrectCalls ?? 0) + (stageInfo.totalUsage.autoCorrectCalls ?? 0);
          if (typeof stageInfo.totalUsage.costUsd === 'number' && Number.isFinite(stageInfo.totalUsage.costUsd)) {
            costRef.usd = Number(
              ((preVerifyCostUsd ?? 0) + stageInfo.totalUsage.costUsd).toFixed(6)
            );
          } else {
            costRef.usd = preVerifyCostUsd;
          }
          if (stageInfo.costUsd === null || stageInfo.costUsd === undefined) {
            anyCostMissing = true;
          }
          const hasNewAutoCorrectDraft = Boolean(stageInfo.autoCorrectedMarkdown);
          if (hasNewAutoCorrectDraft) {
            checkpointState.lastAutoCorrectedMarkdown = stageInfo.autoCorrectedMarkdown;
            checkpointState.autoCorrectPasses = stageInfo.autoCorrectPasses ?? checkpointState.autoCorrectPasses;
          }
          const stageTelemetry: ReportStageTelemetrySummary = {
            stage: stageInfo.stage,
            purpose: stageInfo.purpose,
            model: stageInfo.model,
            promptTokens: stageInfo.promptTokens,
            completionTokens: stageInfo.completionTokens,
            totalTokens: stageInfo.totalTokens,
            costUsd: stageInfo.costUsd,
            cachedTokens: stageInfo.cachedTokens ?? null,
            reasoningTokens: stageInfo.reasoningTokens ?? null,
            upstreamRequestId: stageInfo.upstreamRequestId ?? null,
            finishReason: stageInfo.finishReason ?? null,
            retryCount: stageInfo.retryCount ?? 0,
            timedOut: Boolean(stageInfo.timedOut),
            normalizedErrorCode: stageInfo.normalizedErrorCode ?? null,
            durationMs: stageInfo.durationMs,
            completedAt: new Date().toISOString(),
          };
          if (hasNewAutoCorrectDraft && stageInfo.purpose === 'autocorrect') {
            await persistIncrementalCheckpoint({
              stageKey: stageInfo.stage,
              telemetry: stageTelemetry,
            });
          } else {
            await persistIncrementalCostUpdate({
              stageKey: stageInfo.stage,
              telemetry: stageTelemetry,
            });
          }
        },
        completeLlm: async (vParams) => {
          await renewLease();
          const isAutoCorrect = vParams.purpose === 'autocorrect';
          const isAdjudicate = vParams.purpose === 'adjudicate';
          const stagePurpose: 'verify' | 'adjudicate' | 'autocorrect' = isAutoCorrect
            ? 'autocorrect'
            : isAdjudicate
              ? 'adjudicate'
              : 'verify';
          const vModel = vParams.model || (isAutoCorrect ? autoCorrectModel : verifyModel);
          const vMaxTok = vParams.maxTokens || (isAutoCorrect ? autoCorrectMaxTokens : verifyMaxTokens);
          const vTemp =
            vParams.temperature ?? (isAutoCorrect ? autoCorrectTemperature : verifyTemperature);
          const vReasoning = isAutoCorrect
            ? autoCorrectReasoning.reasoningEffort
            : verifyReasoning.reasoningEffort;
          const vDisableReasoning = isAutoCorrect
            ? autoCorrectReasoning.disableReasoning
            : verifyReasoning.disableReasoning;
          const callIdx = liveVerificationStages.length + 1;
          const vStageName = isAutoCorrect
            ? `autocorrect_call_${callIdx}`
            : isAdjudicate
              ? `adjudicate_call_${callIdx}`
              : `verify_call_${callIdx}`;
          const vStartedMs = Date.now();
          const vStartedAt = new Date().toISOString();

          upsertStageRecord(liveVerificationStages, {
            stage: vStageName,
            purpose: stagePurpose,
            attempt: currentAttemptNumber,
            chunkIndex: vParams.chunkIndex ?? null,
            totalChunks: vParams.totalChunks ?? null,
            requestParams: {
              model: vModel,
              temperature: vTemp ?? null,
              reasoningEffort: vReasoning ?? null,
              disableReasoning: vDisableReasoning ?? null,
              maxTokens: vMaxTok,
              jsonMode: Boolean(vParams.jsonMode),
              provider: 'openrouter',
            },
            systemPrompt: vParams.system,
            userPrompt: vParams.prompt,
            rawResponse: '',
            parsedJson: null,
            durationMs: 0,
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
            costUsd: null,
            error: null,
            startedAt: vStartedAt,
            completedAt: vStartedAt,
            status: 'running',
            provider: 'openrouter',
          });
          await persistLiveTraceBestEffort({ verificationState: 'pending' });

          let out: ReportLlmCompletionOutput;
          try {
            out = await invokeLlm({
              model: vModel,
              maxTokens: vMaxTok,
              temperature: vTemp,
              reasoningEffort: vReasoning,
              disableReasoning: vDisableReasoning,
              system: vParams.system,
              prompt: vParams.prompt,
              jsonMode: vParams.jsonMode,
              purpose: stagePurpose,
            });
          } catch (vErr) {
            const vErrObj = vErr && typeof vErr === 'object' ? (vErr as Record<string, unknown>) : null;
            upsertStageRecord(liveVerificationStages, {
              stage: vStageName,
              purpose: stagePurpose,
              attempt: currentAttemptNumber,
              chunkIndex: vParams.chunkIndex ?? null,
              totalChunks: vParams.totalChunks ?? null,
              requestParams: {
                model: vModel,
                temperature: vTemp ?? null,
                reasoningEffort: vReasoning ?? null,
                disableReasoning: vDisableReasoning ?? null,
                maxTokens: vMaxTok,
                jsonMode: Boolean(vParams.jsonMode),
                provider: 'openrouter',
              },
              systemPrompt: vParams.system,
              userPrompt: vParams.prompt,
              rawResponse: '',
              parsedJson: null,
              durationMs: Math.max(0, Date.now() - vStartedMs),
              promptTokens: 0,
              completionTokens: 0,
              totalTokens: 0,
              costUsd: null,
              error: vErr instanceof Error ? vErr.message : String(vErr),
              startedAt: vStartedAt,
              completedAt: new Date().toISOString(),
              status: 'failed',
              provider: 'openrouter',
              retryCount: typeof vErrObj?.retryCount === 'number' ? Math.max(0, Math.round(vErrObj.retryCount)) : 0,
              timedOut: Boolean(vErrObj?.timedOut),
              normalizedErrorCode: typeof vErrObj?.normalizedErrorCode === 'string' ? vErrObj.normalizedErrorCode : null,
              upstreamRequestId: typeof vErrObj?.upstreamRequestId === 'string' ? vErrObj.upstreamRequestId : null,
            });
            await persistLiveTraceBestEffort({ verificationState: 'failed' });
            throw vErr;
          }

          upsertStageRecord(liveVerificationStages, {
            stage: vStageName,
            purpose: stagePurpose,
            attempt: currentAttemptNumber,
            chunkIndex: vParams.chunkIndex ?? null,
            totalChunks: vParams.totalChunks ?? null,
            requestParams: {
              model: out.model ?? vModel,
              temperature: vTemp ?? null,
              reasoningEffort: vReasoning ?? null,
              disableReasoning: vDisableReasoning ?? null,
              maxTokens: vMaxTok,
              jsonMode: Boolean(vParams.jsonMode),
              provider: 'openrouter',
            },
            systemPrompt: vParams.system,
            userPrompt: vParams.prompt,
            rawResponse: out.text,
            parsedJson: null,
            durationMs: out.durationMs ?? Math.max(0, Date.now() - vStartedMs),
            promptTokens: Math.max(0, Math.round(out.promptTokens ?? 0)),
            completionTokens: Math.max(0, Math.round(out.completionTokens ?? 0)),
            totalTokens: Math.max(
              0,
              Math.round(out.totalTokens ?? (out.promptTokens ?? 0) + (out.completionTokens ?? 0))
            ),
            costUsd:
              typeof out.costUsd === 'number' && Number.isFinite(out.costUsd) ? out.costUsd : null,
            error: null,
            startedAt: vStartedAt,
            completedAt: new Date().toISOString(),
            status: 'completed',
            provider: 'openrouter',
            cachedTokens: out.cachedTokens ?? null,
            reasoningTokens: out.reasoningTokens ?? null,
            upstreamRequestId: out.upstreamRequestId ?? null,
            finishReason: out.finishReason ?? null,
            retryCount: out.retryCount ?? 0,
            timedOut: Boolean(out.timedOut),
            normalizedErrorCode: out.normalizedErrorCode ?? null,
          });
          await persistLiveTraceBestEffort({ verificationState: 'pending' });

          return {
            text: out.text,
            model: out.model ?? vModel,
            durationMs: out.durationMs,
            promptTokens: out.promptTokens,
            completionTokens: out.completionTokens,
            totalTokens: out.totalTokens,
            costUsd: out.costUsd,
            cachedTokens: out.cachedTokens ?? null,
            reasoningTokens: out.reasoningTokens ?? null,
            upstreamRequestId: out.upstreamRequestId ?? null,
            finishReason: out.finishReason ?? null,
            retryCount: out.retryCount ?? 0,
            timedOut: Boolean(out.timedOut),
            normalizedErrorCode: out.normalizedErrorCode ?? null,
          };
        },
      });
      }
    } catch (verifyErr) {
      if (verifyErr instanceof LeaseLostError) {
        throw verifyErr;
      }
      if (verifyErr instanceof VerificationPipelineError) {
        const d: VerificationErrorDetails = verifyErr.details;
        promptResolution.autoCorrectMethodologyDelivered = Boolean(d.autoCorrectMethodologyDelivered);
        promptResolution.autoCorrectMethodologyKeys = Array.isArray(d.autoCorrectMethodologyKeys)
          ? [...d.autoCorrectMethodologyKeys]
          : [];
        promptResolution.autoCorrectMethodologyTruncated = Boolean(
          d.autoCorrectMethodologyTruncated
        );
        promptResolution.autoCorrectMethodologyTruncatedKeys = Array.isArray(
          d.autoCorrectMethodologyTruncatedKeys
        )
          ? [...d.autoCorrectMethodologyTruncatedKeys]
          : [];
        promptResolution.autoCorrectMethodologyRawChars =
          typeof d.autoCorrectMethodologyRawChars === 'number'
            ? d.autoCorrectMethodologyRawChars
            : 0;
        promptResolution.autoCorrectMethodologyRenderedChars =
          typeof d.autoCorrectMethodologyRenderedChars === 'number'
            ? d.autoCorrectMethodologyRenderedChars
            : 0;
        tokenTotals.promptTokens = preVerifyTokens.promptTokens + d.usage.promptTokens;
        tokenTotals.completionTokens = preVerifyTokens.completionTokens + d.usage.completionTokens;
        tokenTotals.totalTokens = preVerifyTokens.totalTokens + d.usage.totalTokens;
        tokenTotals.verificationCalls = preVerifyTokens.verificationCalls + d.usage.calls;
        tokenTotals.verifierCalls =
          (preVerifyTokens.verifierCalls ?? 0) + (d.usage.verifierCalls ?? 0);
        tokenTotals.adjudicationCalls =
          (preVerifyTokens.adjudicationCalls ?? 0) + (d.usage.adjudicationCalls ?? 0);
        tokenTotals.autoCorrectCalls =
          (preVerifyTokens.autoCorrectCalls ?? 0) + (d.usage.autoCorrectCalls ?? 0);
        if (typeof d.usage.costUsd === 'number') {
          costRef.usd = Number(
            ((preVerifyCostUsd ?? 0) + d.usage.costUsd + (customRoutingCostUsd ?? 0)).toFixed(6)
          );
        } else {
          costRef.usd = preVerifyCostUsd;
        }
        anyCostMissing = preVerifyAnyCostMissing || d.usage.costUsd === null;
        await persistIncrementalCheckpoint({
          stageKey: 'verify_failed',
          costIsPartial: false,
        }).catch(() => {});
        const wasVerifierAttempted = Boolean(
          d.verifierAttempted || d.verifierRan || d.traceStages.some((s) => s.purpose === 'verify' || s.purpose === 'adjudicate')
        );
        const failedTrace = await buildAndPersistOrderTrace({
          finalStatus: 'failed',
          isFinal: true,
          costIsPartial: false,
          verificationState: wasVerifierAttempted ? 'failed' : 'skipped',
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
          verifierRan: wasVerifierAttempted,
          verifierAttempted: wasVerifierAttempted,
          verifierParsed: Boolean(d.verifierParsed),
          finalMarkdown: null,
          reportSummaryCapsule: null,
          legacyPinnedDirectiveText: legacyPinnedDirectiveText || null,
          failureClassification: d.failureClassification ?? null,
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
    promptResolution.autoCorrectMethodologyDelivered = Boolean(
      verifyResult.autoCorrectMethodologyDelivered
    );
    promptResolution.autoCorrectMethodologyKeys = Array.isArray(
      verifyResult.autoCorrectMethodologyKeys
    )
      ? [...verifyResult.autoCorrectMethodologyKeys]
      : [];
    promptResolution.autoCorrectMethodologyTruncated = Boolean(
      verifyResult.autoCorrectMethodologyTruncated
    );
    promptResolution.autoCorrectMethodologyTruncatedKeys = Array.isArray(
      verifyResult.autoCorrectMethodologyTruncatedKeys
    )
      ? [...verifyResult.autoCorrectMethodologyTruncatedKeys]
      : [];
    promptResolution.autoCorrectMethodologyRawChars =
      typeof verifyResult.autoCorrectMethodologyRawChars === 'number'
        ? verifyResult.autoCorrectMethodologyRawChars
        : 0;
    promptResolution.autoCorrectMethodologyRenderedChars =
      typeof verifyResult.autoCorrectMethodologyRenderedChars === 'number'
        ? verifyResult.autoCorrectMethodologyRenderedChars
        : 0;
    tokenTotals.promptTokens = preVerifyTokens.promptTokens + verifyResult.usage.promptTokens;
    tokenTotals.completionTokens =
      preVerifyTokens.completionTokens + verifyResult.usage.completionTokens;
    tokenTotals.totalTokens = preVerifyTokens.totalTokens + verifyResult.usage.totalTokens;
    tokenTotals.verificationCalls = preVerifyTokens.verificationCalls + verifyResult.usage.calls;
    tokenTotals.verifierCalls =
      (preVerifyTokens.verifierCalls ?? 0) + (verifyResult.usage.verifierCalls ?? 0);
    tokenTotals.adjudicationCalls =
      (preVerifyTokens.adjudicationCalls ?? 0) + (verifyResult.usage.adjudicationCalls ?? 0);
    tokenTotals.autoCorrectCalls =
      (preVerifyTokens.autoCorrectCalls ?? 0) + (verifyResult.usage.autoCorrectCalls ?? 0);
    if (typeof verifyResult.usage.costUsd === 'number') {
      costRef.usd = Number(
        ((preVerifyCostUsd ?? 0) + verifyResult.usage.costUsd + (customRoutingCostUsd ?? 0)).toFixed(6)
      );
    } else if (lastLiveVerifyUsage.calls === 0) {
      costRef.usd =
        effectiveVerificationMode === 'deterministic_only' ? costRef.usd : preVerifyCostUsd;
    }

    // Automatic Report-to-Chat (idempotent & retry-safe) preserving chartVersion + EntityRef[] citations + requested consultant + customer context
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
      const sanitizedCustomerIntake = sanitizeIntakeAnswersForMeta(order.intake_answers_json);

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
          customerQuestionsTextCombined ||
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
            verificationMode: effectiveVerificationMode,
            independentLlmVerificationPerformed:
              effectiveVerificationMode === 'deterministic_only'
                ? false
                : Boolean(verifyResult.verificationJson.verifierRan),
            specialistSelectionSource,
            selectedSpecialistSlugs,
            ...(customerQuestionsTextCombined || Object.keys(sanitizedCustomerIntake).length > 0
              ? {
                  customerContext: {
                    ...(order.user_questions ? { userQuestions: order.user_questions } : {}),
                    ...(order.custom_question_text
                      ? { customQuestionText: order.custom_question_text }
                      : {}),
                    ...(Object.keys(sanitizedCustomerIntake).length > 0
                      ? { intakeAnswers: sanitizedCustomerIntake }
                      : {}),
                  },
                }
              : {}),
          },
        }),
        deps,
      });
      linkedConversationId = linkRes.conversationId || linkedConversationId;
    } catch (chatErr) {
      logger.warn('[reportWorker] Report-to-Chat link non-fatal error', { error: chatErr });
    }

    // DECOUPLED WEB-FIRST DELIVERY: mark completed BEFORE PDF generation/upload!
    checkpointState.stageKey = 'completed';
    checkpointState.updatedAt = new Date().toISOString();
    checkpointState.costState = {
      ...tokenTotals,
      costUsd: costRef.usd,
      anyCostMissing,
      costIsPartial: false,
    };
    await writeFenced({
      status: 'completed',
      progress_step: 'Completed',
      stage_key: 'completed',
      last_progress_at: checkpointState.updatedAt,
      step_outputs_json: stepOutputs,
      checkpoint_json: { ...checkpointState },
      final_markdown: finalMarkdown,
      verification_json: verifyResult.verificationJson,
      report_summary_capsule: verifyResult.reportSummaryCapsule,
      generation_tokens_json: tokenTotals,
      generation_cost_usd: costRef.usd,
      cost_is_partial: false,
      pdf_status: 'pending',
      pdf_url: `/api/reports/orders/${orderId}/pdf`,
      linked_conversation_id: linkedConversationId,
      lease_owner: null,
      lease_expires_at: null,
      lease_token: null,
      completed_at: checkpointState.updatedAt,
    });

    // Email dispatch is completely decoupled from publication — errors never revert `completed` status.
    if (userRow?.email) {
      try {
        await deps.sendReadyEmail({
          to: userRow.email,
          name: userRow.full_name,
          reportTitle: catalogItem.name,
          profileName: partnerProfile ? `${profile.name} & ${partnerProfile.name}` : profile.name,
          appUrl: appOrigin || 'https://app.cosmiccouncil.chat',
          orderId,
          userId: order.user_id,
          astrologyMode: mode,
          traditionLabel: mode === 'western' ? 'Western Astrology' : 'Vedic Astrology',
          category: catalogItem.category,
        });
      } catch (emailErr) {
        logger.warn('[reportWorker] Ready email failed (published order remains completed)', {
          orderId,
          error: emailErr instanceof Error ? emailErr.message : String(emailErr),
        });
      }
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
      scheduleWebSafeBackground(runPdfTask);
    }

    const completedVerificationState: ReportOrderVerificationState =
      effectiveVerificationMode === 'deterministic_only'
        ? 'deterministic_only'
        : verifyResult.verificationJson.verifierRan
          ? 'executed'
          : 'unnecessary';
    const completedTrace = await buildAndPersistOrderTrace({
      finalStatus: 'completed',
      isFinal: true,
      costIsPartial: false,
      verificationState: completedVerificationState,
      verificationMode: effectiveVerificationMode,
      independentLlmVerificationPerformed:
        effectiveVerificationMode === 'deterministic_only'
          ? false
          : Boolean(verifyResult.verificationJson.verifierRan),
      deterministicWarnings: deterministicWarningsForTrace,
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
      verifierAttempted: Boolean(
        verifyResult.verificationJson.verifierAttempted ?? verifyResult.verificationJson.verifierRan
      ),
      verifierParsed: Boolean(
        verifyResult.verificationJson.verifierParsed ?? verifyResult.verificationJson.verifierRan
      ),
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
    if (err instanceof LeaseLostError) {
      logger.warn('[reportWorker] Aborting stale worker execution (lease lost — no refund issued)', {
        orderId,
        workerId,
        error: err.message,
      });
      return { ok: false, errorCode: 'LEASE_LOST', error: err.message };
    }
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
