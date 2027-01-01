/**
 * Instant Clarity — Shared Idempotent Single & Batch Checkout Service (Phase 2)
 *
 * Fixes Launch Blocker #2:
 *  - Idempotent `(user_id, idempotency_key)` enforcement (HTTP 200 replay, zero double-charge)
 *  - Atomic single `deduct_user_credits` charge for multi-consultation batches sharing `batch_id`
 *  - Dual-chart synastry validation & compilation (both profiles owned & activated)
 *  - Required `intake_answers_json` validation against `report_catalog.intake_schema_json`
 *  - Custom consultation scope safety gate (409 CUSTOM_SCOPE_NOT_ACCEPTED, 0 credits deducted)
 *  - Automatic refund if any batch/order insert fails
 *  - Privacy-safe `'purchased'` funnel event emission (never stores raw personal context)
 *  - Clean dependency injection (`CheckoutPersistenceAdapter`) for offline testing
 */

import crypto from 'node:crypto';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import { isAstrologyApiConfigured } from './astrologyApi';
import {
  DEFAULT_CUSTOM_DUAL_CHART_CREDITS,
  DEFAULT_CUSTOM_SINGLE_CHART_CREDITS,
  getPricingConfig,
} from './platformSettings';
import {
  DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
  isWesternReportCatalogConfig,
  resolveEffectiveInstantClarityConfig,
  sanitizeFunnelEventPayload,
  type ConsultationCiConfig,
  type InstantClarityGlobalSettings,
  type IntakeFieldSpec,
} from '../../lib/instantClaritySchema';
import { resolveConsultationRef } from '../../lib/instantClarityLifecycle';
import type { ResolvedMasterPromptRecord } from './directCiConsultation';

export type CheckoutDispatchOutcome = 'sent' | 'sent_ack_uncertain' | 'failed' | 'local_fallback';

export const CUSTOM_CONTEXT_MAX_CHARS = 50_000;
export const MAX_CUSTOM_SPECIFIC_QUESTIONS = 5;

export function composeCustomConsultationText(
  mainContext?: string | null,
  specificQuestions?: ReadonlyArray<string> | null
): string | null {
  const ctx = typeof mainContext === 'string' ? mainContext.trim() : '';
  const qs = Array.isArray(specificQuestions)
    ? specificQuestions
        .filter((q): q is string => typeof q === 'string')
        .map((q) => q.trim())
        .filter(Boolean)
        .slice(0, MAX_CUSTOM_SPECIFIC_QUESTIONS)
    : [];

  if (!ctx && qs.length === 0) return null;
  if (qs.length === 0) return ctx;

  const formattedQuestions = qs.map((q, idx) => `${idx + 1}. ${q}`).join('\n');
  if (!ctx) {
    return `Specific questions:\n${formattedQuestions}`;
  }
  return `${ctx}\n\nSpecific questions:\n${formattedQuestions}`;
}

export interface CheckoutCatalogRow {
  id: string;
  slug?: string | null;
  name: string;
  category?: string | null;
  price_credits: number;
  is_active: boolean;
  topic_id?: string | null;
  topic_slug?: string | null;
  requires_synastry?: boolean | null;
  is_custom_order_template?: boolean | null;
  intake_schema_json?: IntakeFieldSpec[] | null;
  internal_profile_tier?: string | null;
  ci_config_json?: unknown;
  author_companion_id?: string | null;
}

export interface CheckoutProfileRow {
  id: string;
  user_id?: string | null;
  name: string;
  is_activated: boolean;
  birth_date: string;
  birth_time: string;
  birth_city: string;
  birth_state?: string | null;
  birth_country: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
  timezone_offset?: number | string | null;
}

export interface CheckoutOrderItemInput {
  reportCatalogId?: string | null;
  profileId: string;
  partnerProfileId?: string | null;
  userQuestions?: string | null;
  intakeAnswers?: Record<string, unknown> | null;
  astrologyMode?: 'vedic' | 'western' | null;
  customQuestionText?: string | null;
  customQuestions?: string[] | null;
  scopeAccepted?: boolean;
  customScopeAcceptedAt?: string | null;
  agreedPriceCredits?: number | null;
  sessionId?: string | null;
  requestedConsultantSlug?: string | null;
}

export interface OrderProfileSnapshot {
  profileId: string;
  name: string;
  birthDate: string;
  birthTime: string;
  birthCity: string;
  birthState: string | null;
  birthCountry: string;
  latitude: number | null;
  longitude: number | null;
  timezoneOffset: number | null;
  astrologyMode: 'vedic' | 'western';
  snapshotCapturedAt: string;
}

export interface CheckoutOrderRecord {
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
  idempotency_key?: string | null;
  batch_id?: string | null;
  charge_tx_id?: string | null;
  charge_reference_id?: string | null;
  refund_tx_id?: string | null;
  credits_charged: number;
  status: string;
  progress_step?: string | null;
  pdf_status?: string | null;
  queued_at?: string | null;
  consultation_ref?: string | null;
  dispatch_state?: string | null;
  dispatch_attempts?: number | null;
  dispatch_last_error?: string | null;
  cancelled_at?: string | null;
  created_at?: string;
}

export interface CheckoutResult {
  ok: boolean;
  httpStatus: number;
  idempotentReplay?: boolean;
  batchId?: string | null;
  totalCreditsCharged?: number;
  chargeTxId?: string | null;
  chargeReferenceId?: string | null;
  orders?: CheckoutOrderRecord[];
  dispatchOutcomes?: Array<{
    orderId: string;
    consultationRef: string;
    outcome: CheckoutDispatchOutcome;
  }>;
  error?: string;
  code?: string;
  details?: Record<string, unknown>;
}

export type AtomicCheckoutAdapterResult =
  | {
      ok: true;
      idempotentReplay: boolean;
      batchId: string | null;
      totalCreditsCharged: number;
      chargeTxId: string | null;
      chargeReferenceId: string | null;
      orders: CheckoutOrderRecord[];
    }
  | {
      ok: false;
      outcome: string;
      error: string;
      httpStatus: number;
      details?: Record<string, unknown>;
    };

export interface CheckoutPersistenceAdapter {
  isLlmConfigured(): Promise<boolean>;
  isAstrologyApiConfigured(): boolean;
  findOrdersByIdempotencyKeys(userId: string, keys: string[]): Promise<CheckoutOrderRecord[]>;
  getCatalogItem(catalogId: string): Promise<CheckoutCatalogRow | null>;
  getCustomTemplateCatalogItem?(): Promise<CheckoutCatalogRow | null>;
  getCustomPricing?(): Promise<{ singleChartCredits: number; dualChartCredits: number }>;
  getProfileById(profileId: string): Promise<CheckoutProfileRow | null>;
  compileAndActivateProfile(profile: CheckoutProfileRow): Promise<void>;
  executeAtomicCheckout?(params: {
    userId: string;
    items: Array<Record<string, unknown>>;
    idempotencyKey: string | null;
    isBatch: boolean;
    chargeDescription: string;
  }): Promise<AtomicCheckoutAdapterResult>;
  deductCredits(params: {
    userId: string;
    amount: number;
    referenceId: string;
    description: string;
  }): Promise<{ ok: boolean; error?: string }>;
  refundCredits(params: {
    userId: string;
    amount: number;
    referenceId: string;
    description: string;
  }): Promise<void>;
  insertOrder(payload: Record<string, unknown>): Promise<{ data: CheckoutOrderRecord | null; error?: string }>;
  deleteOrdersByIds?(orderIds: string[]): Promise<void>;
  recordFunnelEvent(params: {
    userId: string;
    sessionId?: string | null;
    topicSlug?: string | null;
    productSlug?: string | null;
    metadata?: Record<string, string | number | boolean | null>;
  }): Promise<void>;
  getGlobalSettings?(): Promise<InstantClarityGlobalSettings | null>;
  resolveMasterPrompt?(slug: string): Promise<ResolvedMasterPromptRecord>;
  enqueueOrder(orderId: string, appOrigin: string, astrologyMode: 'vedic' | 'western'): void;
  enqueueOrderAsync?(
    orderId: string,
    appOrigin: string,
    astrologyMode: 'vedic' | 'western'
  ): Promise<CheckoutDispatchOutcome>;
}

export type PromptReadinessComponentStatus = 'found' | 'missing' | 'empty' | 'unavailable';

export interface PromptReadinessComponent {
  role:
    | 'master_prompt'
    | 'general_modifier'
    | 'comprehensive_modifier'
    | 'temporal_modifier'
    | 'output_format'
    | 'specialist_modifier';
  slug: string;
  required: boolean;
  status: PromptReadinessComponentStatus;
  charCount: number;
}

export interface VedicPromptReadinessResult {
  ready: boolean;
  checkedAt: string;
  missingSlugs: string[];
  emptySlugs: string[];
  unavailableSlugs: string[];
  components: PromptReadinessComponent[];
  auditUnavailable?: boolean;
  disclaimer?: string;
}

export type PromptReadinessResolver = (slug: string) => Promise<ResolvedMasterPromptRecord>;

export const PROMPT_READINESS_DISCLAIMER =
  'Prompt readiness verifies configuration completeness only — not guaranteed end-to-end execution or commercial QA approval.';

export const REQUIRED_PROMPT_MISSING_CUSTOMER_MESSAGE =
  'This consultation configuration is temporarily unavailable. No credits were charged. Please choose another consultation or try again later.';

const PROMPT_READINESS_CACHE_TTL_MS = 30_000;
const promptReadinessCache = new Map<
  string,
  { record: ResolvedMasterPromptRecord; expiresAt: number }
>();

export function invalidatePromptReadinessCache(): void {
  promptReadinessCache.clear();
}

function createCachedPromptReadinessResolver(
  baseResolver: PromptReadinessResolver,
  options?: { useGlobalCache?: boolean; skipCache?: boolean }
): PromptReadinessResolver {
  const inflight = new Map<string, Promise<ResolvedMasterPromptRecord>>();
  const localMemo = new Map<string, ResolvedMasterPromptRecord>();
  const useGlobal = Boolean(options?.useGlobalCache) && !options?.skipCache;

  return (slug: string): Promise<ResolvedMasterPromptRecord> => {
    const clean = slug.trim();
    const key = clean.toLowerCase();

    if (localMemo.has(key)) {
      return Promise.resolve(localMemo.get(key)!);
    }
    if (useGlobal) {
      const hit = promptReadinessCache.get(key);
      if (hit && hit.expiresAt > Date.now()) {
        localMemo.set(key, hit.record);
        return Promise.resolve(hit.record);
      }
    }
    const existing = inflight.get(key);
    if (existing) return existing;

    const promise = Promise.resolve()
      .then(() => baseResolver(clean))
      .then((rec): ResolvedMasterPromptRecord => {
        localMemo.set(key, rec);
        if (useGlobal && rec.status !== 'error') {
          promptReadinessCache.set(key, {
            record: rec,
            expiresAt: Date.now() + PROMPT_READINESS_CACHE_TTL_MS,
          });
        }
        inflight.delete(key);
        return rec;
      })
      .catch((err): ResolvedMasterPromptRecord => {
        inflight.delete(key);
        const unavailableRec: ResolvedMasterPromptRecord = {
          status: 'error',
          slug: clean,
          category: null,
          displayName: null,
          version: null,
          updatedAt: null,
          modelId: null,
          promptBody: null,
          charCount: 0,
          contentHash: null,
          source: 'error',
          errorMessage: err instanceof Error ? err.message : String(err),
        };
        localMemo.set(key, unavailableRec);
        return unavailableRec;
      });

    inflight.set(key, promise);
    return promise;
  };
}

function classifyResolvedPromptRecord(rec: ResolvedMasterPromptRecord | null | undefined): {
  status: PromptReadinessComponentStatus;
  charCount: number;
} {
  if (!rec || rec.status === 'missing') {
    return { status: 'missing', charCount: 0 };
  }
  const statusStr = String(rec.status || '');
  if (statusStr === 'error' || statusStr === 'unavailable') {
    return { status: 'unavailable', charCount: 0 };
  }
  const body = typeof rec.promptBody === 'string' ? rec.promptBody.trim() : '';
  if (statusStr === 'found' && body.length > 0) {
    return { status: 'found', charCount: body.length };
  }
  return { status: 'empty', charCount: 0 };
}

/**
 * Validates all mandatory analytical prompt components for a Vedic Instant Clarity package
 * reusing `resolveEffectiveInstantClarityConfig` and `resolveMasterPromptFromDb`.
 *
 * Custom templates (`specialistModifiers: []`) route dynamically via JEV at runtime and
 * are NEVER blocked for having an empty specialist list — only their mandatory core Vedic
 * prompts are checked.
 */
export async function checkVedicReportPromptReadiness(params: {
  globalSettings?: InstantClarityGlobalSettings | null;
  ciConfig?: Partial<ConsultationCiConfig> | Record<string, unknown> | null;
  isCustomOrderTemplate?: boolean;
  resolver?: PromptReadinessResolver;
  skipCache?: boolean;
}): Promise<VedicPromptReadinessResult> {
  const checkedAt = new Date().toISOString();
  const ciCfg =
    params.ciConfig && typeof params.ciConfig === 'object'
      ? (params.ciConfig as Partial<ConsultationCiConfig>)
      : null;

  const { effective } = resolveEffectiveInstantClarityConfig(
    params.globalSettings || DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS,
    ciCfg
  );

  const specs: Array<{ role: PromptReadinessComponent['role']; slug: string; required: boolean }> = [
    { role: 'master_prompt', slug: String(effective.masterPromptSlug || '').trim(), required: true },
    { role: 'general_modifier', slug: String(effective.generalModifierSlug || '').trim(), required: true },
  ];

  const comprehensiveSlug = String(effective.comprehensiveModifierSlug || '').trim();
  if (comprehensiveSlug) {
    specs.push({ role: 'comprehensive_modifier', slug: comprehensiveSlug, required: true });
  }

  if (effective.includeTemporal) {
    specs.push({
      role: 'temporal_modifier',
      slug: String(effective.temporalModifierSlug || '').trim(),
      required: true,
    });
  }

  const outputFormatSlug = String(effective.outputFormatSlug || '').trim();
  if (outputFormatSlug) {
    specs.push({ role: 'output_format', slug: outputFormatSlug, required: false });
  }

  const specialistSlugs = params.isCustomOrderTemplate
    ? []
    : Array.from(
        new Set(
          (effective.specialistModifiers || [])
            .map((s) => String(s || '').trim())
            .filter(Boolean)
        )
      );
  for (const slug of specialistSlugs) {
    specs.push({ role: 'specialist_modifier', slug, required: true });
  }

  const useGlobalCache = !params.resolver;
  const baseResolver: PromptReadinessResolver = params.resolver
    ? params.resolver
    : async (slug: string) => {
        const { resolveMasterPromptFromDb } = await import('./adaptiveCiConsultation');
        return resolveMasterPromptFromDb(slug, { skipCache: params.skipCache });
      };
  const resolver = createCachedPromptReadinessResolver(baseResolver, {
    useGlobalCache,
    skipCache: params.skipCache,
  });

  const uniqueSlugs = Array.from(new Set(specs.map((s) => s.slug).filter(Boolean)));
  const resolvedBySlug = new Map<string, ResolvedMasterPromptRecord>();
  await Promise.all(
    uniqueSlugs.map(async (slug) => {
      const rec = await resolver(slug);
      resolvedBySlug.set(slug.toLowerCase(), rec);
    })
  );

  const components: PromptReadinessComponent[] = specs.map((spec) => {
    if (!spec.slug) {
      return {
        role: spec.role,
        slug: '',
        required: spec.required,
        status: 'missing',
        charCount: 0,
      };
    }
    const rec = resolvedBySlug.get(spec.slug.toLowerCase());
    const classified = classifyResolvedPromptRecord(rec);
    return {
      role: spec.role,
      slug: spec.slug,
      required: spec.required,
      status: classified.status,
      charCount: classified.charCount,
    };
  });

  const missingSlugs = Array.from(
    new Set(
      components
        .filter((c) => c.required && c.status === 'missing')
        .map((c) => c.slug || `[missing:${c.role}]`)
    )
  );
  const emptySlugs = Array.from(
    new Set(components.filter((c) => c.required && c.status === 'empty').map((c) => c.slug))
  );
  const unavailableSlugs = Array.from(
    new Set(components.filter((c) => c.required && c.status === 'unavailable').map((c) => c.slug))
  );

  const ready =
    missingSlugs.length === 0 && emptySlugs.length === 0 && unavailableSlugs.length === 0;

  return {
    ready,
    checkedAt,
    missingSlugs,
    emptySlugs,
    unavailableSlugs,
    components,
  };
}

/**
 * Batch-audits prompt readiness across multiple catalog packages using a single
 * deduplicated resolver so shared slugs are queried at most once per audit run.
 */
export async function auditVedicReportCatalogReadiness<
  T extends {
    id: string;
    ci_config_json?: unknown;
    is_custom_order_template?: boolean | null;
  },
>(params: {
  items: T[];
  globalSettings?: InstantClarityGlobalSettings | null;
  resolver?: PromptReadinessResolver;
  skipCache?: boolean;
}): Promise<Map<string, VedicPromptReadinessResult>> {
  const useGlobalCache = !params.resolver;
  const baseResolver: PromptReadinessResolver = params.resolver
    ? params.resolver
    : async (slug: string) => {
        const { resolveMasterPromptFromDb } = await import('./adaptiveCiConsultation');
        return resolveMasterPromptFromDb(slug, { skipCache: params.skipCache });
      };
  const sharedResolver = createCachedPromptReadinessResolver(baseResolver, {
    useGlobalCache,
    skipCache: params.skipCache,
  });

  const results = new Map<string, VedicPromptReadinessResult>();
  await Promise.all(
    params.items.map(async (item) => {
      if (isWesternReportCatalogConfig(item.ci_config_json)) return;
      const res = await checkVedicReportPromptReadiness({
        globalSettings: params.globalSettings,
        ciConfig:
          item.ci_config_json && typeof item.ci_config_json === 'object'
            ? (item.ci_config_json as Partial<ConsultationCiConfig>)
            : null,
        isCustomOrderTemplate: Boolean(item.is_custom_order_template),
        resolver: sharedResolver,
        skipCache: params.skipCache,
      });
      results.set(item.id, res);
    })
  );
  return results;
}

export interface CheckoutActor {
  id: string;
  creditsBalance: number;
  defaultAstrologyMode?: string | null;
}

const SAFE_ORDER_RETURN_COLUMNS_P4 =
  'id, user_id, profile_id, partner_profile_id, profile_snapshot_json, partner_profile_snapshot_json, report_catalog_id, astrology_mode, user_questions, intake_answers_json, custom_question_text, custom_scope_accepted_at, idempotency_key, batch_id, charge_tx_id, charge_reference_id, refund_tx_id, credits_charged, status, progress_step, pdf_status, queued_at, consultation_ref, dispatch_state, dispatch_attempts, dispatch_last_error, cancelled_at, created_at';

const SAFE_ORDER_RETURN_COLUMNS_P3 =
  'id, user_id, profile_id, partner_profile_id, profile_snapshot_json, partner_profile_snapshot_json, report_catalog_id, astrology_mode, user_questions, intake_answers_json, custom_question_text, custom_scope_accepted_at, idempotency_key, batch_id, charge_tx_id, charge_reference_id, refund_tx_id, credits_charged, status, progress_step, pdf_status, queued_at, created_at';

const SAFE_ORDER_RETURN_COLUMNS =
  'id, user_id, profile_id, partner_profile_id, profile_snapshot_json, partner_profile_snapshot_json, report_catalog_id, astrology_mode, user_questions, intake_answers_json, custom_question_text, custom_scope_accepted_at, idempotency_key, batch_id, credits_charged, status, progress_step, pdf_status, created_at';

const SAFE_ORDER_RETURN_COLUMNS_NO_SNAPSHOT =
  'id, user_id, profile_id, partner_profile_id, report_catalog_id, astrology_mode, user_questions, intake_answers_json, custom_question_text, custom_scope_accepted_at, idempotency_key, batch_id, credits_charged, status, progress_step, pdf_status, created_at';

const SAFE_ORDER_RETURN_COLUMNS_LEGACY =
  'id, user_id, profile_id, report_catalog_id, astrology_mode, user_questions, credits_charged, status, progress_step, created_at';

function normalizeIdempotencyKey(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, 128);
}

function deriveBatchItemIdempotencyKey(batchKey: string | null, index: number): string | null {
  if (!batchKey) return null;
  return `${batchKey}::${index}`.slice(0, 140);
}

/**
 * Validates customer `intake_answers_json` against `report_catalog.intake_schema_json`.
 */
export function validateIntakeAnswers(
  schemaRaw: unknown,
  answersRaw: unknown
): { ok: boolean; errors: string[]; sanitized: Record<string, unknown> } {
  const schema = Array.isArray(schemaRaw) ? (schemaRaw as IntakeFieldSpec[]) : [];
  const answers =
    answersRaw && typeof answersRaw === 'object' && !Array.isArray(answersRaw)
      ? (answersRaw as Record<string, unknown>)
      : {};
  const errors: string[] = [];
  const sanitized: Record<string, unknown> = {};

  for (const field of schema) {
    if (!field || !field.id) continue;
    const val = answers[field.id];
    const isEmpty =
      val === undefined ||
      val === null ||
      (typeof val === 'string' && val.trim() === '');

    if (field.required && isEmpty) {
      errors.push(`Missing required field: ${field.label || field.id}`);
      continue;
    }
    if (isEmpty) continue;

    if (field.type === 'text' || field.type === 'textarea') {
      if (typeof val !== 'string') {
        errors.push(`Field "${field.label || field.id}" must be text.`);
        continue;
      }
      sanitized[field.id] = val.trim().slice(0, field.type === 'textarea' ? 2000 : 300);
    } else if (field.type === 'select') {
      const strVal = typeof val === 'string' ? val.trim() : '';
      if (Array.isArray(field.options) && field.options.length > 0 && !field.options.includes(strVal)) {
        errors.push(`Field "${field.label || field.id}" has an invalid selection.`);
        continue;
      }
      sanitized[field.id] = strVal;
    } else if (field.type === 'boolean') {
      if (typeof val !== 'boolean') {
        errors.push(`Field "${field.label || field.id}" must be true or false.`);
        continue;
      }
      sanitized[field.id] = val;
    } else if (field.type === 'number') {
      const num = typeof val === 'number' ? val : Number(val);
      if (!Number.isFinite(num)) {
        errors.push(`Field "${field.label || field.id}" must be a valid number.`);
        continue;
      }
      sanitized[field.id] = num;
    }
  }

  return { ok: errors.length === 0, errors, sanitized };
}

function isIsoTimestamp(raw: unknown): raw is string {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed);
}

export const VEDIC_ONLY_REPORT_ERROR_MESSAGE =
  'Instant Clarity consultations and reports are currently offered exclusively in Vedic Astrology (Jyotisha / Sidereal). Western astrology remains available in Chat, AI Companions, and chart insights.';

function isWesternRequestedMode(rawMode: unknown): boolean {
  return typeof rawMode === 'string' && rawMode.trim().toLowerCase() === 'western';
}

function resolveAstrologyMode(
  rawMode: unknown,
  _defaultMode?: string | null
): 'vedic' | 'western' {
  // Instant Clarity is Vedic-exclusive; omitted mode always resolves to 'vedic'
  // rather than inheriting a user's Western preference from Chat/workspace.
  return isWesternRequestedMode(rawMode) ? 'western' : 'vedic';
}

interface PreparedOrderItem {
  index: number;
  catalogItem: CheckoutCatalogRow;
  primaryProfile: CheckoutProfileRow;
  partnerProfile: CheckoutProfileRow | null;
  astrologyMode: 'vedic' | 'western';
  userQuestions: string | null;
  intakeAnswers: Record<string, unknown>;
  customQuestionText: string | null;
  customScopeAcceptedAt: string | null;
  priceCredits: number;
  itemIdempotencyKey: string | null;
  sessionId: string | null;
  requestedConsultantSlug: string | null;
}

async function prepareOrderItems(params: {
  items: CheckoutOrderItemInput[];
  actor: CheckoutActor;
  batchIdempotencyKey: string | null;
  isBatch: boolean;
  deps: CheckoutPersistenceAdapter;
}): Promise<{ ok: true; prepared: PreparedOrderItem[] } | { ok: false; result: CheckoutResult }> {
  const prepared: PreparedOrderItem[] = [];
  const profileCache = new Map<string, CheckoutProfileRow | null>();
  const catalogCache = new Map<string, CheckoutCatalogRow | null>();
  let cachedGlobalSettings: InstantClarityGlobalSettings | null | undefined;
  const scopedPromptResolver = params.deps.resolveMasterPrompt
    ? createCachedPromptReadinessResolver(params.deps.resolveMasterPrompt, {
        useGlobalCache: false,
      })
    : null;

  const loadProfileOwned = async (
    profileId: string,
    roleLabel: string
  ): Promise<{ ok: true; profile: CheckoutProfileRow } | { ok: false; result: CheckoutResult }> => {
    let prof = profileCache.get(profileId);
    if (prof === undefined) {
      prof = await params.deps.getProfileById(profileId);
      profileCache.set(profileId, prof);
    }
    if (!prof) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 404,
          error: `Selected ${roleLabel} profile was not found.`,
          code: roleLabel === 'partner' ? 'PARTNER_PROFILE_NOT_FOUND' : 'PROFILE_NOT_FOUND',
        },
      };
    }
    if (prof.user_id && prof.user_id !== params.actor.id) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 403,
          error: `You do not have permission to use this ${roleLabel} profile.`,
          code: 'PROFILE_FORBIDDEN',
        },
      };
    }
    return { ok: true, profile: prof };
  };

  for (let i = 0; i < params.items.length; i++) {
    const raw = params.items[i] || ({} as CheckoutOrderItemInput);
    const profileId = typeof raw.profileId === 'string' ? raw.profileId.trim() : '';
    if (!profileId) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 400,
          error: 'Please select a birth profile for every consultation.',
          code: 'MISSING_PROFILE',
        },
      };
    }

    // Enforce Vedic-exclusive Instant Clarity product boundary BEFORE any activation or debit!
    if (isWesternRequestedMode(raw.astrologyMode)) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 400,
          code: 'VEDIC_ONLY_REPORT',
          error: VEDIC_ONLY_REPORT_ERROR_MESSAGE,
        },
      };
    }

    const hasCustomQuestionsArray =
      Array.isArray(raw.customQuestions) &&
      raw.customQuestions.some((q) => typeof q === 'string' && q.trim().length > 0);
    const composedCustomText = composeCustomConsultationText(
      raw.customQuestionText,
      raw.customQuestions
    );
    const rawUserQuestions =
      typeof raw.userQuestions === 'string' && raw.userQuestions.trim()
        ? raw.userQuestions.trim()
        : null;

    if (composedCustomText && composedCustomText.length > CUSTOM_CONTEXT_MAX_CHARS) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 400,
          code: 'CUSTOM_QUESTION_TOO_LONG',
          error: `Your consultation context exceeds the ${CUSTOM_CONTEXT_MAX_CHARS.toLocaleString()}-character limit. Please shorten it slightly and try again.`,
        },
      };
    }
    if (rawUserQuestions && rawUserQuestions.length > CUSTOM_CONTEXT_MAX_CHARS) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 400,
          code: 'CUSTOM_QUESTION_TOO_LONG',
          error: `Your consultation notes exceed the ${CUSTOM_CONTEXT_MAX_CHARS.toLocaleString()}-character limit. Please shorten them slightly and try again.`,
        },
      };
    }

    const customQuestionText = composedCustomText;
    const reportCatalogId =
      typeof raw.reportCatalogId === 'string' && raw.reportCatalogId.trim()
        ? raw.reportCatalogId.trim()
        : null;

    if (!reportCatalogId && !customQuestionText && !hasCustomQuestionsArray && !rawUserQuestions) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 400,
          error: 'Please write your question or describe what you would like to understand.',
          code: 'MISSING_CATALOG_OR_QUESTION',
        },
      };
    }

    let catalogItem: CheckoutCatalogRow | null = null;
    if (reportCatalogId) {
      catalogItem = catalogCache.get(reportCatalogId) ?? null;
      if (!catalogCache.has(reportCatalogId)) {
        catalogItem = await params.deps.getCatalogItem(reportCatalogId);
        catalogCache.set(reportCatalogId, catalogItem);
      }
      if (!catalogItem || !catalogItem.is_active) {
        return {
          ok: false,
          result: {
            ok: false,
            httpStatus: 404,
            error: 'Selected report was not found.',
            code: 'CATALOG_NOT_FOUND',
          },
        };
      }
    } else if (params.deps.getCustomTemplateCatalogItem) {
      catalogItem = await params.deps.getCustomTemplateCatalogItem();
    }

    const isCustomOrder =
      Boolean(catalogItem?.is_custom_order_template) ||
      (!reportCatalogId && Boolean(customQuestionText || rawUserQuestions));

    if (isCustomOrder && !catalogItem) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 400,
          code: 'CUSTOM_TEMPLATE_MISSING',
          error: 'Custom consultation template is not configured on the server.',
        },
      };
    }

    if (!catalogItem) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 404,
          error: 'Selected report was not found.',
          code: 'CATALOG_NOT_FOUND',
        },
      };
    }

    // Reject Western-only report templates before profile activation or debit
    if (isWesternReportCatalogConfig(catalogItem.ci_config_json)) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 400,
          code: 'VEDIC_ONLY_REPORT',
          error: VEDIC_ONLY_REPORT_ERROR_MESSAGE,
        },
      };
    }

    // Validate required intake_answers_json against report_catalog.intake_schema_json
    const intakeValidation = validateIntakeAnswers(
      catalogItem.intake_schema_json,
      raw.intakeAnswers
    );
    if (!intakeValidation.ok) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 400,
          code: 'INVALID_INTAKE_ANSWERS',
          error: intakeValidation.errors[0] || 'Required consultation intake details are missing.',
          details: { errors: intakeValidation.errors },
        },
      };
    }

    // Load & verify primary profile ownership
    const primaryRes = await loadProfileOwned(profileId, 'primary');
    if (primaryRes.ok === false) return { ok: false, result: primaryRes.result };

    // Partner profile handling:
    // - Required when catalogItem.requires_synastry is true
    // - Optional for Custom consultations (determines dual-chart vs single-chart server price)
    const rawPartnerId =
      typeof raw.partnerProfileId === 'string' ? raw.partnerProfileId.trim() : '';
    let partnerProfile: CheckoutProfileRow | null = null;
    if (catalogItem.requires_synastry && !rawPartnerId) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 400,
          code: 'PARTNER_PROFILE_REQUIRED',
          error: 'This compatibility consultation requires selecting a second birth profile.',
        },
      };
    }
    if (rawPartnerId && (catalogItem.requires_synastry || isCustomOrder)) {
      if (rawPartnerId === primaryRes.profile.id) {
        return {
          ok: false,
          result: {
            ok: false,
            httpStatus: 400,
            code: 'DUPLICATE_SYNASTRY_PROFILE',
            error: 'Please select two distinct birth profiles for a dual-chart consultation.',
          },
        };
      }
      const partnerRes = await loadProfileOwned(rawPartnerId, 'partner');
      if (partnerRes.ok === false) return { ok: false, result: partnerRes.result };
      partnerProfile = partnerRes.profile;
    }

    // Pre-purchase Vedic prompt readiness gate: verify all mandatory prompt components
    // BEFORE profile activation, credit debit, or DB order insert.
    if (scopedPromptResolver) {
      if (cachedGlobalSettings === undefined) {
        cachedGlobalSettings = params.deps.getGlobalSettings
          ? await params.deps.getGlobalSettings()
          : DEFAULT_INSTANT_CLARITY_GLOBAL_SETTINGS;
      }
      const readiness = await checkVedicReportPromptReadiness({
        globalSettings: cachedGlobalSettings,
        ciConfig:
          catalogItem.ci_config_json && typeof catalogItem.ci_config_json === 'object'
            ? (catalogItem.ci_config_json as Partial<ConsultationCiConfig>)
            : null,
        isCustomOrderTemplate: isCustomOrder,
        resolver: scopedPromptResolver,
      });
      if (!readiness.ready) {
        logger.warn('[instantClarityCheckout] Pre-purchase prompt readiness gate rejected order', {
          catalogId: catalogItem.id,
          catalogSlug: catalogItem.slug || null,
          isCustomOrder,
          missingSlugs: readiness.missingSlugs,
          emptySlugs: readiness.emptySlugs,
          unavailableSlugs: readiness.unavailableSlugs,
        });
        return {
          ok: false,
          result: {
            ok: false,
            httpStatus: 400,
            code: 'REQUIRED_PROMPT_MISSING',
            error: REQUIRED_PROMPT_MISSING_CUSTOMER_MESSAGE,
          },
        };
      }
    }

    // Strictly server-authoritative pricing: NEVER trust client-supplied agreedPriceCredits!
    let finalPriceCredits = Math.max(0, Math.round(Number(catalogItem.price_credits) || 0));
    let customScopeAcceptedAt: string | null = null;
    if (isCustomOrder) {
      const customPricing = params.deps.getCustomPricing
        ? await params.deps.getCustomPricing()
        : {
            singleChartCredits: DEFAULT_CUSTOM_SINGLE_CHART_CREDITS,
            dualChartCredits: DEFAULT_CUSTOM_DUAL_CHART_CREDITS,
          };
      const serverCustomPrice = partnerProfile
        ? Math.round(Number(customPricing.dualChartCredits) || 0)
        : Math.round(Number(customPricing.singleChartCredits) || 0);
      if (!Number.isFinite(serverCustomPrice) || serverCustomPrice <= 0) {
        return {
          ok: false,
          result: {
            ok: false,
            httpStatus: 500,
            code: 'CUSTOM_PRICING_MISCONFIGURED',
            error: 'Custom consultation pricing is temporarily unavailable. Please try again later.',
          },
        };
      }
      finalPriceCredits = serverCustomPrice;
      // Record explicit submission timestamp automatically (no extra checkbox gate required)
      customScopeAcceptedAt = isIsoTimestamp(raw.customScopeAcceptedAt)
        ? raw.customScopeAcceptedAt.trim()
        : new Date().toISOString();
    }

    const astrologyMode = resolveAstrologyMode(raw.astrologyMode, params.actor.defaultAstrologyMode);
    const effectiveCustomText = isCustomOrder ? customQuestionText || rawUserQuestions : customQuestionText;
    const userQuestionsRaw = isCustomOrder
      ? effectiveCustomText
      : rawUserQuestions || customQuestionText;
    const requestedConsultantSlug =
      typeof raw.requestedConsultantSlug === 'string' && raw.requestedConsultantSlug.trim()
        ? raw.requestedConsultantSlug.trim().slice(0, 80)
        : null;

    prepared.push({
      index: i,
      catalogItem,
      primaryProfile: primaryRes.profile,
      partnerProfile,
      astrologyMode,
      userQuestions: userQuestionsRaw,
      intakeAnswers: {
        ...intakeValidation.sanitized,
        ...(isCustomOrder
          ? {
              _custom_chart_scope: partnerProfile ? 'dual' : 'single',
              ...(Array.isArray(raw.customQuestions)
                ? {
                    _custom_specific_questions: raw.customQuestions
                      .filter((q): q is string => typeof q === 'string')
                      .map((q) => q.trim())
                      .filter(Boolean)
                      .slice(0, MAX_CUSTOM_SPECIFIC_QUESTIONS),
                  }
                : {}),
            }
          : {}),
        ...(requestedConsultantSlug ? { _requested_consultant_slug: requestedConsultantSlug } : {}),
      },
      customQuestionText: effectiveCustomText,
      customScopeAcceptedAt,
      priceCredits: finalPriceCredits,
      itemIdempotencyKey: params.isBatch
        ? deriveBatchItemIdempotencyKey(params.batchIdempotencyKey, i)
        : params.batchIdempotencyKey,
      sessionId: typeof raw.sessionId === 'string' ? raw.sessionId.trim().slice(0, 96) : null,
      requestedConsultantSlug,
    });
  }

  return { ok: true, prepared };
}

async function ensureProfilesActivated(
  prepared: PreparedOrderItem[],
  deps: CheckoutPersistenceAdapter
): Promise<{ ok: true } | { ok: false; result: CheckoutResult }> {
  const uniqueProfiles = new Map<string, CheckoutProfileRow>();
  for (const item of prepared) {
    uniqueProfiles.set(item.primaryProfile.id, item.primaryProfile);
    if (item.partnerProfile) {
      uniqueProfiles.set(item.partnerProfile.id, item.partnerProfile);
    }
  }

  for (const profile of uniqueProfiles.values()) {
    if (profile.is_activated) continue;
    if (!deps.isAstrologyApiConfigured()) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 503,
          error: 'Birth chart engine is not configured yet to build this profile chart.',
        },
      };
    }
    try {
      await deps.compileAndActivateProfile(profile);
      profile.is_activated = true;
    } catch (err) {
      return {
        ok: false,
        result: {
          ok: false,
          httpStatus: 400,
          error:
            err instanceof Error
              ? err.message
              : `Could not prepare ${profile.name}'s birth chart.`,
        },
      };
    }
  }

  return { ok: true };
}

function toNullableFiniteNumber(val: number | string | null | undefined): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(num) ? num : null;
}

export function buildOrderProfileSnapshot(
  profile: CheckoutProfileRow,
  astrologyMode: 'vedic' | 'western',
  snapshotCapturedAt: string = new Date().toISOString()
): OrderProfileSnapshot {
  return {
    profileId: profile.id,
    name: profile.name,
    birthDate: profile.birth_date || '',
    birthTime: profile.birth_time || '',
    birthCity: profile.birth_city || '',
    birthState: profile.birth_state ?? null,
    birthCountry: profile.birth_country || '',
    latitude: toNullableFiniteNumber(profile.latitude),
    longitude: toNullableFiniteNumber(profile.longitude),
    timezoneOffset: toNullableFiniteNumber(profile.timezone_offset),
    astrologyMode,
    snapshotCapturedAt,
  };
}

function buildOrderInsertPayload(params: {
  actorId: string;
  item: PreparedOrderItem;
  batchId: string | null;
}): Record<string, unknown> {
  const { actorId, item, batchId } = params;
  const modeLabel = item.astrologyMode === 'western' ? 'Western' : 'Vedic';
  const capturedAt = new Date().toISOString();
  return {
    user_id: actorId,
    profile_id: item.primaryProfile.id,
    partner_profile_id: item.partnerProfile?.id || null,
    profile_snapshot_json: buildOrderProfileSnapshot(
      item.primaryProfile,
      item.astrologyMode,
      capturedAt
    ),
    partner_profile_snapshot_json: item.partnerProfile
      ? buildOrderProfileSnapshot(item.partnerProfile, item.astrologyMode, capturedAt)
      : null,
    report_catalog_id: item.catalogItem.id,
    author_companion_id: item.catalogItem.author_companion_id || null,
    astrology_mode: item.astrologyMode,
    user_questions: item.userQuestions,
    intake_answers_json: item.intakeAnswers,
    custom_question_text: item.customQuestionText,
    custom_scope_accepted_at: item.customScopeAcceptedAt,
    idempotency_key: item.itemIdempotencyKey,
    batch_id: batchId,
    credits_charged: item.priceCredits,
    status: 'queued',
    pdf_status: 'pending',
    progress_step: `Queued for ${modeLabel} sequential synthesis`,
  };
}

/**
 * Shared atomic execution for BOTH single orders and multi-consultation batches.
 */
async function executeCheckoutWithDeps(params: {
  items: CheckoutOrderItemInput[];
  actor: CheckoutActor;
  idempotencyKey?: string | null;
  appOrigin: string;
  isBatch: boolean;
  deps: CheckoutPersistenceAdapter;
}): Promise<CheckoutResult> {
  if (!params.items.length) {
    return {
      ok: false,
      httpStatus: 400,
      error: 'At least one consultation item is required.',
      code: 'EMPTY_CHECKOUT',
    };
  }
  if (params.items.length > 10) {
    return {
      ok: false,
      httpStatus: 400,
      error: 'A single batch checkout supports up to 10 consultations.',
      code: 'BATCH_TOO_LARGE',
    };
  }

  if (!(await params.deps.isLlmConfigured())) {
    return {
      ok: false,
      httpStatus: 503,
      error: 'OPENROUTER_API_KEY is not configured on the server.',
    };
  }

  const normalizedKey = normalizeIdempotencyKey(params.idempotencyKey);

  // 1. Idempotency replay check BEFORE any credit deduction or chart compilation!
  if (normalizedKey) {
    const candidateKeys = params.isBatch
      ? params.items.map((_, i) => deriveBatchItemIdempotencyKey(normalizedKey, i)!).filter(Boolean)
      : [normalizedKey];
    const existing = await params.deps.findOrdersByIdempotencyKeys(params.actor.id, candidateKeys);
    if (existing.length > 0) {
      return {
        ok: true,
        httpStatus: 200,
        idempotentReplay: true,
        batchId: existing[0].batch_id || null,
        totalCreditsCharged: existing.reduce((sum, o) => sum + (Number(o.credits_charged) || 0), 0),
        orders: existing,
      };
    }
  }

  // 2. Validate catalog, ownership, synastry, intake answers & custom scope safety gate
  const prepRes = await prepareOrderItems({
    items: params.items,
    actor: params.actor,
    batchIdempotencyKey: normalizedKey,
    isBatch: params.isBatch,
    deps: params.deps,
  });
  if (prepRes.ok === false) return prepRes.result;
  const prepared = prepRes.prepared;

  // 3. Ensure all primary + partner profiles are activated before charging
  const activationRes = await ensureProfilesActivated(prepared, params.deps);
  if (activationRes.ok === false) return activationRes.result;

  // 4. Atomic PostgreSQL transaction path (Migration 053 create_report_orders_atomic)
  //    Never silently falls back to non-atomic two-step deduction + insert when provided!
  const chargeDescription = params.isBatch
    ? `Instant Clarity batch (${prepared.length} consultations)`
    : `${prepared[0].catalogItem.name} (${prepared[0].astrologyMode === 'western' ? 'Western' : 'Vedic'}) for ${prepared[0].primaryProfile.name}`;

  if (params.deps.executeAtomicCheckout) {
    const rpcItems = prepared.map((item) =>
      buildOrderInsertPayload({
        actorId: params.actor.id,
        item,
        batchId: null,
      })
    );
    const atomicRes = await params.deps.executeAtomicCheckout({
      userId: params.actor.id,
      items: rpcItems,
      idempotencyKey: normalizedKey,
      isBatch: params.isBatch,
      chargeDescription,
    });

    if (atomicRes.ok === false) {
      return {
        ok: false,
        httpStatus: atomicRes.httpStatus,
        error: atomicRes.error || 'Failed to create report order atomically',
        code: atomicRes.outcome ? atomicRes.outcome.toUpperCase() : 'ORDER_CHECKOUT_FAILED',
        ...(atomicRes.details ? { details: atomicRes.details } : {}),
      };
    }

    const dispatchOutcomes: Array<{
      orderId: string;
      consultationRef: string;
      outcome: CheckoutDispatchOutcome;
    }> = [];

    const normalizedOrders = atomicRes.orders.map((order) => ({
      ...order,
      consultation_ref: resolveConsultationRef(order),
    }));

    if (!atomicRes.idempotentReplay) {
      for (let i = 0; i < normalizedOrders.length; i++) {
        const order = normalizedOrders[i];
        const item = prepared[i];
        const mode: 'vedic' | 'western' =
          order.astrology_mode === 'western' ? 'western' : item?.astrologyMode || 'vedic';

        let outcome: CheckoutDispatchOutcome = 'local_fallback';
        if (params.deps.enqueueOrderAsync) {
          try {
            outcome = await params.deps.enqueueOrderAsync(order.id, params.appOrigin, mode);
          } catch (err) {
            logger.error(
              '[instantClarityCheckout] Awaited queue dispatch threw after atomic debit (order remains queued for reconciliation)',
              { orderId: order.id, error: err instanceof Error ? err.message : String(err) }
            );
            outcome = 'failed';
          }
        } else {
          params.deps.enqueueOrder(order.id, params.appOrigin, mode);
        }

        dispatchOutcomes.push({
          orderId: order.id,
          consultationRef: order.consultation_ref,
          outcome,
        });

        if (item) {
          await params.deps
            .recordFunnelEvent({
              userId: params.actor.id,
              sessionId: item.sessionId,
              topicSlug: item.catalogItem.topic_slug || null,
              productSlug: item.catalogItem.slug || null,
              metadata: {
                credits_charged: item.priceCredits,
                is_batch: params.isBatch,
                batch_size: prepared.length,
                requires_synastry: Boolean(item.catalogItem.requires_synastry),
                astrology_mode: mode,
              },
            })
            .catch(() => {});
        }
      }
    }

    return {
      ok: true,
      httpStatus: atomicRes.idempotentReplay ? 200 : 201,
      idempotentReplay: atomicRes.idempotentReplay,
      batchId: atomicRes.batchId,
      totalCreditsCharged: atomicRes.totalCreditsCharged,
      chargeTxId: atomicRes.chargeTxId,
      chargeReferenceId: atomicRes.chargeReferenceId,
      orders: normalizedOrders.map((order) => {
        const match = dispatchOutcomes.find((d) => d.orderId === order.id);
        return match
          ? {
              ...order,
              dispatch_state:
                match.outcome === 'sent_ack_uncertain'
                  ? order.dispatch_state || 'sending'
                  : match.outcome,
            }
          : order;
      }),
      ...(dispatchOutcomes.length > 0 ? { dispatchOutcomes } : {}),
    };
  }

  // Legacy non-RPC path strictly for offline mock unit-test adapters that omit executeAtomicCheckout
  const batchId = params.isBatch ? crypto.randomUUID() : null;
  const singleOrderId = params.isBatch ? null : crypto.randomUUID();
  const totalCredits = prepared.reduce((sum, item) => sum + item.priceCredits, 0);
  const chargeRefId = batchId || singleOrderId!;

  if (totalCredits > 0) {
    const deductRes = await params.deps.deductCredits({
      userId: params.actor.id,
      amount: totalCredits,
      referenceId: chargeRefId,
      description: chargeDescription,
    });
    if (!deductRes.ok) {
      return {
        ok: false,
        httpStatus: 402,
        error: deductRes.error || 'Insufficient credits to order this consultation.',
        details: {
          requiredCredits: totalCredits,
          availableCredits: params.actor.creditsBalance,
        },
      };
    }
  }

  // 5. Insert order row(s); refund full charge immediately if ANY insert fails!
  const insertedOrders: CheckoutOrderRecord[] = [];
  for (const item of prepared) {
    const payload = {
      ...buildOrderInsertPayload({
        actorId: params.actor.id,
        item,
        batchId,
      }),
      ...(singleOrderId ? { id: singleOrderId } : {}),
      charge_reference_id: chargeRefId,
    };
    const insertRes = await params.deps.insertOrder(payload);
    if (!insertRes.data || insertRes.error) {
      // Handle race condition on duplicate idempotency_key: refund & replay existing row if possible
      if (item.itemIdempotencyKey && /duplicate|unique|23505/i.test(String(insertRes.error || ''))) {
        if (insertedOrders.length > 0 && params.deps.deleteOrdersByIds) {
          await params.deps.deleteOrdersByIds(insertedOrders.map((o) => o.id));
        }
        if (totalCredits > 0) {
          await params.deps.refundCredits({
            userId: params.actor.id,
            amount: totalCredits,
            referenceId: chargeRefId,
            description: 'Refund: duplicate idempotency key race resolved',
          });
        }
        const candidateKeys = params.isBatch
          ? params.items.map((_, i) => deriveBatchItemIdempotencyKey(normalizedKey, i)!).filter(Boolean)
          : [normalizedKey!];
        const replayed = await params.deps.findOrdersByIdempotencyKeys(params.actor.id, candidateKeys);
        if (replayed.length > 0) {
          return {
            ok: true,
            httpStatus: 200,
            idempotentReplay: true,
            batchId: replayed[0].batch_id || null,
            totalCreditsCharged: replayed.reduce((sum, o) => sum + (Number(o.credits_charged) || 0), 0),
            chargeTxId: replayed[0].charge_tx_id ?? null,
            chargeReferenceId: replayed[0].charge_reference_id ?? null,
            orders: replayed,
          };
        }
      }

      if (insertedOrders.length > 0 && params.deps.deleteOrdersByIds) {
        await params.deps.deleteOrdersByIds(insertedOrders.map((o) => o.id));
      }
      if (totalCredits > 0) {
        await params.deps.refundCredits({
          userId: params.actor.id,
          amount: totalCredits,
          referenceId: chargeRefId,
          description: `Refund: failed to create report order${params.isBatch ? ' batch' : ''}`,
        });
      }
      return {
        ok: false,
        httpStatus: 500,
        error: insertRes.error || 'Failed to create report order',
        code: 'ORDER_INSERT_FAILED',
      };
    }

    insertedOrders.push({
      ...insertRes.data,
      astrology_mode: insertRes.data.astrology_mode || item.astrologyMode,
      charge_reference_id: insertRes.data.charge_reference_id ?? chargeRefId,
    });
  }

  // 6. Enqueue each order independently + emit privacy-safe 'purchased' funnel events
  const dispatchOutcomes: Array<{
    orderId: string;
    consultationRef: string;
    outcome: CheckoutDispatchOutcome;
  }> = [];

  for (let i = 0; i < insertedOrders.length; i++) {
    const order = insertedOrders[i];
    const item = prepared[i];
    const consultationRef = resolveConsultationRef(order);
    let outcome: CheckoutDispatchOutcome = 'local_fallback';

    if (params.deps.enqueueOrderAsync) {
      try {
        outcome = await params.deps.enqueueOrderAsync(order.id, params.appOrigin, item.astrologyMode);
      } catch (err) {
        logger.error(
          '[instantClarityCheckout] Awaited queue dispatch threw in legacy checkout path (order remains queued)',
          { orderId: order.id, error: err instanceof Error ? err.message : String(err) }
        );
        outcome = 'failed';
      }
    } else {
      params.deps.enqueueOrder(order.id, params.appOrigin, item.astrologyMode);
    }

    dispatchOutcomes.push({
      orderId: order.id,
      consultationRef,
      outcome,
    });
    insertedOrders[i] = {
      ...order,
      consultation_ref: consultationRef,
      dispatch_state:
        outcome === 'sent_ack_uncertain' ? order.dispatch_state || 'sending' : outcome,
    };

    await params.deps
      .recordFunnelEvent({
        userId: params.actor.id,
        sessionId: item.sessionId,
        topicSlug: item.catalogItem.topic_slug || null,
        productSlug: item.catalogItem.slug || null,
        metadata: {
          credits_charged: item.priceCredits,
          is_batch: params.isBatch,
          batch_size: prepared.length,
          requires_synastry: Boolean(item.catalogItem.requires_synastry),
          astrology_mode: item.astrologyMode,
        },
      })
      .catch(() => {});
  }

  return {
    ok: true,
    httpStatus: 201,
    idempotentReplay: false,
    batchId,
    totalCreditsCharged: totalCredits,
    chargeTxId: insertedOrders[0]?.charge_tx_id ?? null,
    chargeReferenceId: chargeRefId,
    orders: insertedOrders,
    dispatchOutcomes,
  };
}

export async function placeSingleOrderWithDeps(
  params: {
    item: CheckoutOrderItemInput;
    actor: CheckoutActor;
    idempotencyKey?: string | null;
    appOrigin: string;
  },
  deps: CheckoutPersistenceAdapter
): Promise<CheckoutResult> {
  return executeCheckoutWithDeps({
    items: [params.item],
    actor: params.actor,
    idempotencyKey: params.idempotencyKey,
    appOrigin: params.appOrigin,
    isBatch: false,
    deps,
  });
}

export async function placeBatchOrdersWithDeps(
  params: {
    items: CheckoutOrderItemInput[];
    actor: CheckoutActor;
    idempotencyKey?: string | null;
    appOrigin: string;
  },
  deps: CheckoutPersistenceAdapter
): Promise<CheckoutResult> {
  return executeCheckoutWithDeps({
    items: params.items,
    actor: params.actor,
    idempotencyKey: params.idempotencyKey,
    appOrigin: params.appOrigin,
    isBatch: true,
    deps,
  });
}

function isMissingColumnErr(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    (/column/i.test(msg) && /(does not exist|schema cache)/i.test(msg))
  );
}

export function createSupabaseCheckoutAdapter(
  enqueueOrder: (orderId: string, appOrigin: string, astrologyMode: 'vedic' | 'western') => void,
  enqueueOrderAsync?: (
    orderId: string,
    appOrigin: string,
    astrologyMode: 'vedic' | 'western'
  ) => Promise<CheckoutDispatchOutcome>
): CheckoutPersistenceAdapter {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    throw new Error('Supabase admin client is unavailable.');
  }

  return {
    async isLlmConfigured() {
      const { isOpenRouterConfiguredAsync } = await import('./openrouter');
      return isOpenRouterConfiguredAsync();
    },

    isAstrologyApiConfigured: () => isAstrologyApiConfigured(),

    async findOrdersByIdempotencyKeys(userId, keys) {
      if (keys.length === 0) return [];
      const p4Res = await supabaseAdmin
        .from('report_orders')
        .select(SAFE_ORDER_RETURN_COLUMNS_P4)
        .eq('user_id', userId)
        .in('idempotency_key', keys)
        .order('created_at', { ascending: true });
      if (!p4Res.error) {
        return (p4Res.data || []) as unknown as CheckoutOrderRecord[];
      }
      if (isMissingColumnErr(p4Res.error)) {
        const p3Res = await supabaseAdmin
          .from('report_orders')
          .select(SAFE_ORDER_RETURN_COLUMNS_P3)
          .eq('user_id', userId)
          .in('idempotency_key', keys)
          .order('created_at', { ascending: true });
        if (!p3Res.error) {
          return (p3Res.data || []) as unknown as CheckoutOrderRecord[];
        }
        if (isMissingColumnErr(p3Res.error)) {
          const res = await supabaseAdmin
            .from('report_orders')
            .select(SAFE_ORDER_RETURN_COLUMNS)
            .eq('user_id', userId)
            .in('idempotency_key', keys)
            .order('created_at', { ascending: true });
          if (!res.error) {
            return (res.data || []) as unknown as CheckoutOrderRecord[];
          }
          if (isMissingColumnErr(res.error)) {
            const fallbackRes = await supabaseAdmin
              .from('report_orders')
              .select(SAFE_ORDER_RETURN_COLUMNS_NO_SNAPSHOT)
              .eq('user_id', userId)
              .in('idempotency_key', keys)
              .order('created_at', { ascending: true });
            if (!fallbackRes.error) {
              return (fallbackRes.data || []) as unknown as CheckoutOrderRecord[];
            }
          }
        }
      }
      return [];
    },

    async getCatalogItem(catalogId) {
      const selectWithAuthor =
        'id, slug, name, category, price_credits, is_active, topic_id, requires_synastry, is_custom_order_template, intake_schema_json, internal_profile_tier, ci_config_json, author_companion_id';
      const selectBase =
        'id, slug, name, category, price_credits, is_active, topic_id, requires_synastry, is_custom_order_template, intake_schema_json, internal_profile_tier, ci_config_json';
      let res = await supabaseAdmin
        .from('report_catalog')
        .select(selectWithAuthor)
        .eq('id', catalogId)
        .maybeSingle();

      if (res.error && isMissingColumnErr(res.error)) {
        res = await supabaseAdmin
          .from('report_catalog')
          .select(selectBase)
          .eq('id', catalogId)
          .maybeSingle();
      }

      if (!res.error && res.data) {
        const row = res.data as unknown as CheckoutCatalogRow;
        let topicSlug: string | null = null;
        if (row.topic_id) {
          const tRes = await supabaseAdmin
            .from('instant_clarity_topics')
            .select('slug')
            .eq('id', row.topic_id)
            .maybeSingle();
          topicSlug = (tRes.data as { slug?: string } | null)?.slug || null;
        }
        return { ...row, topic_slug: topicSlug };
      }

      if (isMissingColumnErr(res.error)) {
        const fallback = await supabaseAdmin
          .from('report_catalog')
          .select('id, slug, name, category, price_credits, is_active')
          .eq('id', catalogId)
          .maybeSingle();
        return (fallback.data as unknown as CheckoutCatalogRow | null) ?? null;
      }
      return null;
    },

    async getCustomTemplateCatalogItem() {
      const res = await supabaseAdmin
        .from('report_catalog')
        .select(
          'id, slug, name, category, price_credits, is_active, topic_id, requires_synastry, is_custom_order_template, intake_schema_json, internal_profile_tier, ci_config_json, author_companion_id'
        )
        .eq('is_custom_order_template', true)
        .eq('is_active', true)
        .limit(1)
        .maybeSingle();
      if (res.error && isMissingColumnErr(res.error)) {
        const fallback = await supabaseAdmin
          .from('report_catalog')
          .select(
            'id, slug, name, category, price_credits, is_active, topic_id, requires_synastry, is_custom_order_template, intake_schema_json, internal_profile_tier, ci_config_json'
          )
          .eq('is_custom_order_template', true)
          .eq('is_active', true)
          .limit(1)
          .maybeSingle();
        if (fallback.error || !fallback.data) return null;
        return fallback.data as unknown as CheckoutCatalogRow;
      }
      if (res.error || !res.data) return null;
      return res.data as unknown as CheckoutCatalogRow;
    },

    async getCustomPricing() {
      const pricing = await getPricingConfig();
      return {
        singleChartCredits:
          pricing.custom_single_chart_credits || DEFAULT_CUSTOM_SINGLE_CHART_CREDITS,
        dualChartCredits:
          pricing.custom_dual_chart_credits || DEFAULT_CUSTOM_DUAL_CHART_CREDITS,
      };
    },

    async getProfileById(profileId) {
      const res = await supabaseAdmin
        .from('profiles')
        .select(
          'id, user_id, name, is_activated, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset'
        )
        .eq('id', profileId)
        .maybeSingle();
      if (res.error || !res.data) return null;
      return res.data as unknown as CheckoutProfileRow;
    },

    async compileAndActivateProfile(profile) {
      const { compileBirthChart } = await import('./chartCompiler');
      const toOptNum = (v: number | string | null | undefined): number | undefined => {
        if (v === null || v === undefined || v === '') return undefined;
        const n = typeof v === 'number' ? v : Number(v);
        return Number.isFinite(n) ? n : undefined;
      };
      const compiled = await compileBirthChart({
        name: profile.name,
        birthDate: profile.birth_date,
        birthTime: profile.birth_time,
        birthCity: profile.birth_city,
        birthState: profile.birth_state ?? undefined,
        birthCountry: profile.birth_country,
        latitude: toOptNum(profile.latitude),
        longitude: toOptNum(profile.longitude),
        timezoneOffset: toOptNum(profile.timezone_offset),
      });
      await supabaseAdmin
        .from('profiles')
        .update({
          latitude: compiled.location.latitude,
          longitude: compiled.location.longitude,
          timezone_offset: compiled.location.timezoneOffset,
          chart_json: compiled.chartJson,
          chart_text_context: compiled.chartTextContext,
          is_activated: true,
          activated_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id);
    },

    async executeAtomicCheckout({ userId, items, idempotencyKey, isBatch, chargeDescription }) {
      const { data, error } = await supabaseAdmin.rpc('create_report_orders_atomic', {
        p_user_id: userId,
        p_items: items,
        p_idempotency_key: idempotencyKey,
        p_is_batch: isBatch,
        p_charge_description: chargeDescription,
      });

      if (error || !data || typeof data !== 'object') {
        logger.error('[instantClarityCheckout] Atomic checkout RPC failed (no fallback)', {
          userId,
          isBatch,
          code: error?.code,
          error: error?.message,
        });
        return {
          ok: false,
          outcome: 'rpc_error',
          httpStatus: 500,
          error:
            error?.code === '42883'
              ? 'Atomic checkout database function is unavailable. Apply Migration 053 before accepting orders.'
              : error?.message || 'Atomic checkout failed — no credits were deducted.',
        };
      }

      const payload = data as Record<string, unknown>;
      if (payload.ok !== true) {
        const outcome = String(payload.outcome || 'checkout_failed');
        const message = String(payload.error || 'Failed to create report order atomically.');
        const httpStatus =
          outcome === 'insufficient_credits'
            ? 402
            : outcome === 'price_mismatch'
              ? 409
              : outcome === 'profile_forbidden' || outcome === 'partner_profile_forbidden'
                ? 403
                : outcome === 'catalog_not_found' || outcome === 'user_not_found'
                  ? 404
                  : outcome.startsWith('invalid_') ||
                      outcome === 'empty_checkout' ||
                      outcome === 'batch_too_large' ||
                      outcome === 'duplicate_synastry_profile' ||
                      outcome === 'partner_profile_required' ||
                      outcome === 'custom_pricing_invalid'
                    ? 400
                    : 500;
        const details =
          outcome === 'insufficient_credits'
            ? {
                requiredCredits: Number(payload.required_credits ?? 0),
                availableCredits: Number(payload.available_credits ?? 0),
              }
            : undefined;
        return { ok: false, outcome, error: message, httpStatus, details };
      }

      const orders = Array.isArray(payload.orders)
        ? (payload.orders as unknown as CheckoutOrderRecord[])
        : [];
      return {
        ok: true,
        idempotentReplay: payload.idempotent_replay === true,
        batchId: typeof payload.batch_id === 'string' ? payload.batch_id : null,
        totalCreditsCharged: Number(payload.total_credits_charged ?? 0),
        chargeTxId: typeof payload.charge_tx_id === 'string' ? payload.charge_tx_id : null,
        chargeReferenceId:
          typeof payload.charge_reference_id === 'string' ? payload.charge_reference_id : null,
        orders,
      };
    },

    async deductCredits({ userId, amount, referenceId, description }) {
      const { error } = await supabaseAdmin.rpc('deduct_user_credits', {
        p_user_id: userId,
        p_amount: amount,
        p_tx_type: 'report_order',
        p_reference_id: referenceId,
        p_description: description,
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    },

    async refundCredits({ userId, amount, referenceId, description }) {
      await supabaseAdmin.rpc('grant_user_credits', {
        p_user_id: userId,
        p_amount: amount,
        p_tx_type: 'refund',
        p_reference_id: referenceId,
        p_description: description,
      });
    },

    async insertOrder(payload) {
      let res = await supabaseAdmin
        .from('report_orders')
        .insert(payload)
        .select(SAFE_ORDER_RETURN_COLUMNS)
        .single();

      if (res.error && isMissingColumnErr(res.error)) {
        const withoutSnapshots: Record<string, unknown> = { ...payload };
        delete withoutSnapshots.profile_snapshot_json;
        delete withoutSnapshots.partner_profile_snapshot_json;
        delete withoutSnapshots.author_companion_id;
        res = await supabaseAdmin
          .from('report_orders')
          .insert(withoutSnapshots)
          .select(SAFE_ORDER_RETURN_COLUMNS_NO_SNAPSHOT)
          .single();
      }

      if (res.error && isMissingColumnErr(res.error)) {
        const legacyPayload = {
          user_id: payload.user_id,
          profile_id: payload.profile_id,
          report_catalog_id: payload.report_catalog_id,
          astrology_mode: payload.astrology_mode,
          user_questions: payload.user_questions,
          credits_charged: payload.credits_charged,
          status: payload.status,
          progress_step: payload.progress_step,
        };
        res = await supabaseAdmin
          .from('report_orders')
          .insert(legacyPayload)
          .select(SAFE_ORDER_RETURN_COLUMNS_LEGACY)
          .single();
      }

      if (res.error || !res.data) {
        return { data: null, error: res.error?.message || 'Failed to insert report order' };
      }
      return { data: res.data as unknown as CheckoutOrderRecord };
    },

    async deleteOrdersByIds(orderIds) {
      if (orderIds.length === 0) return;
      await supabaseAdmin.from('report_orders').delete().in('id', orderIds);
    },

    async recordFunnelEvent({ userId, sessionId, topicSlug, productSlug, metadata }) {
      const scrubbed = sanitizeFunnelEventPayload({
        event_name: 'purchased',
        session_id: sessionId || null,
        topic_slug: topicSlug || null,
        product_slug: productSlug || null,
        step_name: 'checkout',
        metadata_json: metadata || {},
      });
      if (!scrubbed) return;
      try {
        await supabaseAdmin.from('instant_clarity_events').insert({
          ...scrubbed,
          user_id: userId,
        });
      } catch (err) {
        logger.warn('[instantClarityCheckout] Non-fatal funnel event insert error', { error: err });
      }
    },

    async getGlobalSettings() {
      const { getInstantClarityGlobalSettings } = await import('./platformSettings');
      return getInstantClarityGlobalSettings();
    },

    async resolveMasterPrompt(slug) {
      const { resolveMasterPromptFromDb } = await import('./adaptiveCiConsultation');
      return resolveMasterPromptFromDb(slug);
    },

    enqueueOrder,
    ...(enqueueOrderAsync ? { enqueueOrderAsync } : {}),
  };
}

/**
 * Records a privacy-safe Instant Clarity funnel event (server service-role only).
 */
export async function recordInstantClarityFunnelEvent(params: {
  userId?: string | null;
  eventName:
    | 'topic_clicked'
    | 'question_previewed'
    | 'sales_expanded'
    | 'custom_search_intent'
    | 'personalise_started'
    | 'abandoned_step'
    | 'purchased'
    | 'followup_chat_started';
  sessionId?: string | null;
  topicSlug?: string | null;
  productSlug?: string | null;
  stepName?: string | null;
  intentTag?: string | null;
  metadata?: Record<string, string | number | boolean | null>;
}): Promise<void> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return;
  const scrubbed = sanitizeFunnelEventPayload({
    event_name: params.eventName,
    session_id: params.sessionId || null,
    topic_slug: params.topicSlug || null,
    product_slug: params.productSlug || null,
    step_name: params.stepName || null,
    intent_tag: params.intentTag || null,
    metadata_json: params.metadata || {},
  });
  if (!scrubbed) return;
  try {
    await supabaseAdmin.from('instant_clarity_events').insert({
      ...scrubbed,
      user_id: params.userId || null,
    });
  } catch {
    // Non-fatal analytics write
  }
}
