import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { isOpenRouterConfiguredAsync } from '../services/openrouter';
import { ensureReportCatalogSeeded } from '../services/reportDefaults';
import {
  deriveOrderLifecycleState,
  enqueueReportOrder,
  enqueueReportOrderAsync,
} from '../workers/reportWorker';
import {
  createSupabaseCheckoutAdapter,
  placeBatchOrdersWithDeps,
  placeSingleOrderWithDeps,
  recordInstantClarityFunnelEvent,
  type CheckoutOrderItemInput,
} from '../services/instantClarityCheckout';
import {
  isWesternReportCatalogConfig,
  UUID_PATTERN,
  type ConsultationAuthorSummary,
} from '../../lib/instantClaritySchema';
import {
  buildCustomerLifecycleView,
  resolveConsultationRef,
} from '../../lib/instantClarityLifecycle';
import { resolveLanguageMeta } from '../../lib/languageCatalog';
import { translateReportMarkdown } from '../services/reportTranslation';
import {
  getCompanionById,
  getCompanionBySlug,
  normalizeCompanionSlug,
} from '../services/companionPresets';
import { countWords } from '../services/geminiOrchestrator';
import {
  isNotificationEmailAvailable,
  getOrderNotificationDeliveryStatus,
} from '../services/notifications';

const router = Router();

const ETA_HISTORY_CACHE_TTL_MS = 60_000;
let etaHistoryCache: {
  rows: EtaHistoryRow[];
  catalogMap: Map<string, CatalogStrategyMeta>;
  expiresAt: number;
} | null = null;

export function clearEtaHistoryCache(): void {
  etaHistoryCache = null;
}

export const ETA_MIN_SAMPLES = 5;
export const ETA_MIN_VALID_DURATION_MS = 10_000;
export const ETA_MAX_VALID_DURATION_MS = 7_200_000;
export const ETA_PRELIMINARY_EXTENDED_THRESHOLD_MS = 8 * 60_000;
export const ETA_MIN_CALIBRATED_EXTENDED_THRESHOLD_MS = 6 * 60_000;

export type EtaCohort =
  | 'product_strategy_model'
  | 'product'
  | 'strategy_model'
  | 'global'
  | 'preliminary';

export interface EtaHistoryRow {
  report_catalog_id: string | null;
  astrology_mode?: string | null;
  queued_at?: string | null;
  created_at?: string | null;
  completed_at?: string | null;
  is_test_order?: boolean | null;
}

export interface CatalogStrategyMeta {
  strategyKey: string | null;
  modelKey: string | null;
}

export interface ComputedOrderEta {
  elapsedMs: number;
  estimatedRemainingMs: number | null;
  estimatedTotalMedianMs: number | null;
  estimatedTotalLowMs: number | null;
  estimatedTotalHighMs: number | null;
  sampleSize: number;
  cohort: EtaCohort;
  isPreliminary: boolean;
  isExtendedProcessing: boolean;
  extendedThresholdMs: number;
  label: string | null;
  serverTime: string;
}

function interpolatePercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const weight = idx - lo;
  return sorted[lo] + (sorted[hi] - sorted[lo]) * weight;
}

function formatRemainingEtaRange(lowMs: number, highMs: number): string {
  const lowMin = Math.max(1, Math.round(lowMs / 60_000));
  const highMin = Math.max(lowMin, Math.round(highMs / 60_000));
  if (lowMin === highMin) {
    return lowMin <= 1 ? 'About 1 min remaining' : `About ${lowMin} min remaining`;
  }
  return `About ${lowMin}–${highMin} min remaining`;
}

function extractCatalogStrategyMeta(row: Record<string, unknown> | null | undefined): CatalogStrategyMeta {
  if (!row) return { strategyKey: null, modelKey: null };
  const ci = row.ci_config_json as Record<string, unknown> | null | undefined;
  const modeVal = ci && typeof ci.mode === 'string' ? ci.mode.trim() : null;
  const gen = ci?.generation as Record<string, unknown> | null | undefined;
  const genModel = gen && typeof gen.modelId === 'string' ? gen.modelId.trim() : null;
  const topModel = typeof row.model_id === 'string' ? row.model_id.trim() : null;
  return {
    strategyKey: modeVal || null,
    modelKey: genModel || topModel || null,
  };
}

export function computeOrderEta(params: {
  orderStatus: string;
  orderCatalogId: string;
  astrologyMode: string;
  strategyKey: string | null;
  modelKey: string | null;
  startIso: string | null | undefined;
  completedIso: string | null | undefined;
  historyRows: EtaHistoryRow[];
  catalogStrategyMap: Map<string, CatalogStrategyMeta>;
  nowMs?: number;
  isActivelyRunning?: boolean;
}): ComputedOrderEta {
  const nowMs = typeof params.nowMs === 'number' ? params.nowMs : Date.now();
  const serverTime = new Date(nowMs).toISOString();
  const startMs = params.startIso ? Date.parse(params.startIso) : NaN;
  const isTerminal =
    params.orderStatus === 'completed' ||
    params.orderStatus === 'failed' ||
    params.orderStatus === 'cancelled';
  const endMs = isTerminal && params.completedIso ? Date.parse(params.completedIso) : nowMs;
  const elapsedMs =
    Number.isFinite(startMs) && Number.isFinite(endMs)
      ? Math.max(0, endMs - startMs)
      : 0;

  if (isTerminal || params.isActivelyRunning === false) {
    return {
      elapsedMs,
      estimatedRemainingMs: null,
      estimatedTotalMedianMs: null,
      estimatedTotalLowMs: null,
      estimatedTotalHighMs: null,
      sampleSize: 0,
      cohort: 'preliminary',
      isPreliminary: false,
      isExtendedProcessing: false,
      extendedThresholdMs: ETA_PRELIMINARY_EXTENDED_THRESHOLD_MS,
      label: null,
      serverTime,
    };
  }

  const buckets: Record<Exclude<EtaCohort, 'preliminary'>, number[]> = {
    product_strategy_model: [],
    product: [],
    strategy_model: [],
    global: [],
  };

  for (const row of params.historyRows) {
    if (row.is_test_order === true) continue;
    const sRaw = row.queued_at || row.created_at;
    const cRaw = row.completed_at;
    if (!sRaw || !cRaw) continue;
    const rs = Date.parse(sRaw);
    const rc = Date.parse(cRaw);
    if (!Number.isFinite(rs) || !Number.isFinite(rc)) continue;
    const dur = rc - rs;
    if (dur < ETA_MIN_VALID_DURATION_MS || dur > ETA_MAX_VALID_DURATION_MS) continue;

    buckets.global.push(dur);

    const catId = row.report_catalog_id ? String(row.report_catalog_id) : '';
    const sameProduct = Boolean(catId && catId === params.orderCatalogId);
    const meta = catId ? params.catalogStrategyMap.get(catId) : undefined;
    const sameStrategyModel = Boolean(
      (params.strategyKey || params.modelKey) &&
        meta &&
        meta.strategyKey === params.strategyKey &&
        meta.modelKey === params.modelKey
    );

    if (sameProduct) buckets.product.push(dur);
    if (sameStrategyModel) buckets.strategy_model.push(dur);
    if (sameProduct && sameStrategyModel) buckets.product_strategy_model.push(dur);
  }

  const order: Array<Exclude<EtaCohort, 'preliminary'>> = [
    'product_strategy_model',
    'product',
    'strategy_model',
    'global',
  ];

  let chosenCohort: EtaCohort = 'preliminary';
  let samples: number[] = [];
  for (const key of order) {
    if (buckets[key].length >= ETA_MIN_SAMPLES) {
      chosenCohort = key;
      samples = buckets[key].slice().sort((a, b) => a - b);
      break;
    }
  }

  if (chosenCohort === 'preliminary') {
    const isExtendedProcessing = elapsedMs > ETA_PRELIMINARY_EXTENDED_THRESHOLD_MS;
    return {
      elapsedMs,
      estimatedRemainingMs: null,
      estimatedTotalMedianMs: null,
      estimatedTotalLowMs: null,
      estimatedTotalHighMs: null,
      sampleSize: buckets.global.length,
      cohort: 'preliminary',
      isPreliminary: true,
      isExtendedProcessing,
      extendedThresholdMs: ETA_PRELIMINARY_EXTENDED_THRESHOLD_MS,
      label: isExtendedProcessing ? null : 'A few minutes',
      serverTime,
    };
  }

  const lowMs = interpolatePercentile(samples, 0.25);
  const medianMs = interpolatePercentile(samples, 0.5);
  const highMs = interpolatePercentile(samples, 0.75);
  const extendedThresholdMs = Math.max(
    highMs * 1.25,
    medianMs * 1.5,
    ETA_MIN_CALIBRATED_EXTENDED_THRESHOLD_MS
  );
  const isExtendedProcessing = elapsedMs > extendedThresholdMs;

  if (isExtendedProcessing) {
    return {
      elapsedMs,
      estimatedRemainingMs: null,
      estimatedTotalMedianMs: Math.round(medianMs),
      estimatedTotalLowMs: Math.round(lowMs),
      estimatedTotalHighMs: Math.round(highMs),
      sampleSize: samples.length,
      cohort: chosenCohort,
      isPreliminary: false,
      isExtendedProcessing: true,
      extendedThresholdMs: Math.round(extendedThresholdMs),
      label: null,
      serverTime,
    };
  }

  const remLowMs = Math.max(30_000, lowMs - elapsedMs);
  const remMedMs = Math.max(30_000, medianMs - elapsedMs);
  const remHighMs = Math.max(remMedMs, highMs - elapsedMs);

  return {
    elapsedMs,
    estimatedRemainingMs: Math.round(remMedMs),
    estimatedTotalMedianMs: Math.round(medianMs),
    estimatedTotalLowMs: Math.round(lowMs),
    estimatedTotalHighMs: Math.round(highMs),
    sampleSize: samples.length,
    cohort: chosenCohort,
    isPreliminary: false,
    isExtendedProcessing: false,
    extendedThresholdMs: Math.round(extendedThresholdMs),
    label: formatRemainingEtaRange(remLowMs, remHighMs),
    serverTime,
  };
}

// 1. Report Store Catalog + User's Profiles + User's Orders + Starred Reports
router.get('/catalog', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  let [catRes, profResV5, ordersResV8, favRes] = await Promise.all([
    supabaseAdmin
      .from('report_catalog')
      .select('id, slug, name, category, short_description, long_description, price_credits, prompt_chain_json, sort_order, ci_config_json')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabaseAdmin
      .from('profiles')
      .select('id, name, short_name, is_default, birth_date, birth_city, birth_country, is_activated')
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false }),
    supabaseAdmin
      .from('report_orders')
      .select(
        'id, profile_id, report_catalog_id, astrology_mode, user_questions, credits_charged, status, progress_step, pdf_url, audio_url, linked_conversation_id, error_message, created_at, completed_at'
      )
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false })
      .limit(50),
    supabaseAdmin
      .from('user_favorite_reports')
      .select('report_catalog_id')
      .eq('user_id', req.appUser.id),
  ]);

  if (catRes.error) {
    res.status(500).json({ error: 'Failed to load Research Reports catalog' });
    return;
  }

  if (!catRes.data || catRes.data.length === 0) {
    await ensureReportCatalogSeeded();
    catRes = await supabaseAdmin
      .from('report_catalog')
      .select('id, slug, name, category, short_description, long_description, price_credits, prompt_chain_json, sort_order, ci_config_json')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
    if (catRes.error) {
      res.status(500).json({ error: 'Failed to load Research Reports catalog' });
      return;
    }
  }

  let profiles = profResV5.data;
  if (profResV5.error) {
    const profFallback = await supabaseAdmin
      .from('profiles')
      .select('id, name, birth_date, birth_city, birth_country, is_activated')
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false });
    profiles = (profFallback.data || []).map((p) => ({
      ...p,
      short_name: null,
      is_default: false,
    }));
  }

  let orders = ordersResV8.data;
  if (ordersResV8.error) {
    const ordersFallback = await supabaseAdmin
      .from('report_orders')
      .select(
        'id, profile_id, report_catalog_id, user_questions, credits_charged, status, progress_step, pdf_url, audio_url, linked_conversation_id, error_message, created_at, completed_at'
      )
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false })
      .limit(50);
    orders = (ordersFallback.data || []).map((o) => ({
      ...o,
      astrology_mode: 'vedic',
    }));
  }

  const favoriteReportIds =
    !favRes.error && favRes.data
      ? favRes.data.map((r) => String(r.report_catalog_id))
      : [];

  const catalogRows = (catRes.data || []).filter(
    (row) => !isWesternReportCatalogConfig((row as { ci_config_json?: unknown }).ci_config_json)
  );

  // Strip internal prompt instructions; expose only safe step titles/count to client
  const safeCatalog = catalogRows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    short_description: row.short_description,
    long_description: row.long_description,
    price_credits: row.price_credits,
    pass_count: Array.isArray(row.prompt_chain_json) ? row.prompt_chain_json.length : 4,
    pass_titles: Array.isArray(row.prompt_chain_json)
      ? row.prompt_chain_json.map((s: { title?: string }) => s.title || '').filter(Boolean)
      : [],
  }));

  res.json({
    catalog: safeCatalog,
    profiles: profiles || [],
    orders: orders || [],
    favoriteReportIds,
    openrouterConfigured: await isOpenRouterConfiguredAsync(),
  });
});

// 1b. Toggle Starred / Favorite Report in Catalog
router.post('/favorites/toggle', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const reportCatalogId =
    typeof req.body?.reportCatalogId === 'string' ? req.body.reportCatalogId.trim() : '';
  if (!reportCatalogId) {
    res.status(400).json({ error: 'reportCatalogId is required' });
    return;
  }

  try {
    const { data: existing, error: selErr } = await supabaseAdmin
      .from('user_favorite_reports')
      .select('report_catalog_id')
      .eq('user_id', req.appUser.id)
      .eq('report_catalog_id', reportCatalogId)
      .maybeSingle();

    if (selErr) {
      res.json({ reportCatalogId, isFavorite: Boolean(req.body?.desired), persisted: false });
      return;
    }

    if (existing) {
      await supabaseAdmin
        .from('user_favorite_reports')
        .delete()
        .eq('user_id', req.appUser.id)
        .eq('report_catalog_id', reportCatalogId);
      res.json({ reportCatalogId, isFavorite: false, persisted: true });
      return;
    }

    await supabaseAdmin.from('user_favorite_reports').insert({
      user_id: req.appUser.id,
      report_catalog_id: reportCatalogId,
    });
    res.json({ reportCatalogId, isFavorite: true, persisted: true });
  } catch {
    res.json({ reportCatalogId, isFavorite: Boolean(req.body?.desired), persisted: false });
  }
});

// 2. Place a Deep Research / Instant Clarity Single Order (idempotent + backward compatible)
router.post('/orders', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const idempotencyKey =
    (typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim()) ||
    (typeof body.idempotency_key === 'string' && body.idempotency_key.trim()) ||
    (typeof req.headers['idempotency-key'] === 'string' ? req.headers['idempotency-key'].trim() : '') ||
    null;

  const item: CheckoutOrderItemInput = {
    reportCatalogId:
      typeof body.reportCatalogId === 'string'
        ? body.reportCatalogId
        : typeof body.report_catalog_id === 'string'
        ? body.report_catalog_id
        : null,
    profileId:
      typeof body.profileId === 'string'
        ? body.profileId
        : typeof body.profile_id === 'string'
        ? body.profile_id
        : '',
    partnerProfileId:
      typeof body.partnerProfileId === 'string'
        ? body.partnerProfileId
        : typeof body.partner_profile_id === 'string'
        ? body.partner_profile_id
        : null,
    userQuestions:
      typeof body.userQuestions === 'string'
        ? body.userQuestions
        : typeof body.user_questions === 'string'
        ? body.user_questions
        : null,
    intakeAnswers:
      (body.intakeAnswers && typeof body.intakeAnswers === 'object'
        ? body.intakeAnswers
        : body.intake_answers_json && typeof body.intake_answers_json === 'object'
        ? body.intake_answers_json
        : null) as Record<string, unknown> | null,
    astrologyMode:
      body.astrologyMode === 'western' || body.astrology_mode === 'western'
        ? 'western'
        : body.astrologyMode === 'vedic' || body.astrology_mode === 'vedic'
        ? 'vedic'
        : null,
    customQuestionText:
      typeof body.customQuestionText === 'string'
        ? body.customQuestionText
        : typeof body.custom_question_text === 'string'
        ? body.custom_question_text
        : null,
    customQuestions: Array.isArray(body.customQuestions)
      ? body.customQuestions.filter((q): q is string => typeof q === 'string')
      : Array.isArray(body.custom_questions)
      ? body.custom_questions.filter((q): q is string => typeof q === 'string')
      : null,
    scopeAccepted: body.scopeAccepted === true || body.scope_accepted === true,
    customScopeAcceptedAt:
      typeof body.customScopeAcceptedAt === 'string'
        ? body.customScopeAcceptedAt
        : typeof body.custom_scope_accepted_at === 'string'
        ? body.custom_scope_accepted_at
        : null,
    agreedPriceCredits:
      Number.isFinite(Number(body.agreedPriceCredits ?? body.agreed_price_credits))
        ? Number(body.agreedPriceCredits ?? body.agreed_price_credits)
        : null,
    sessionId: typeof body.sessionId === 'string' ? body.sessionId : null,
    requestedConsultantSlug:
      typeof body.requestedConsultantSlug === 'string'
        ? body.requestedConsultantSlug
        : typeof body.expertSlug === 'string'
        ? body.expertSlug
        : null,
  };

  const origin = `${req.protocol}://${req.get('host')}`;
  const deps = createSupabaseCheckoutAdapter(enqueueReportOrder, enqueueReportOrderAsync);
  const result = await placeSingleOrderWithDeps(
    {
      item,
      actor: {
        id: req.appUser.id,
        creditsBalance: Number(req.appUser.credits_balance || 0),
        defaultAstrologyMode: req.appUser.default_astrology_mode,
      },
      idempotencyKey,
      appOrigin: origin,
    },
    deps
  );

  if (!result.ok) {
    res.status(result.httpStatus).json({
      error: result.error || 'Failed to create report order',
      ...(result.code ? { code: result.code } : {}),
      ...(result.details ? result.details : {}),
    });
    return;
  }

  res.status(result.httpStatus).json({
    order: result.orders?.[0] || null,
    idempotentReplay: Boolean(result.idempotentReplay),
    chargeTxId: result.chargeTxId ?? result.orders?.[0]?.charge_tx_id ?? null,
    chargeReferenceId: result.chargeReferenceId ?? result.orders?.[0]?.charge_reference_id ?? null,
    ...(result.dispatchOutcomes ? { dispatchOutcomes: result.dispatchOutcomes } : {}),
  });
});

// 2b. Place a Multi-Consultation Batch Order (ONE atomic credit deduction, independent jobs & refunds)
router.post('/orders/batch', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length === 0) {
    res.status(400).json({ error: 'Please include at least one consultation item in items[].' });
    return;
  }

  const idempotencyKey =
    (typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim()) ||
    (typeof body.idempotency_key === 'string' && body.idempotency_key.trim()) ||
    (typeof req.headers['idempotency-key'] === 'string' ? req.headers['idempotency-key'].trim() : '') ||
    null;

  const items: CheckoutOrderItemInput[] = rawItems.map((entry) => {
    const obj = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    return {
      reportCatalogId:
        typeof obj.reportCatalogId === 'string'
          ? obj.reportCatalogId
          : typeof obj.report_catalog_id === 'string'
          ? obj.report_catalog_id
          : null,
      profileId:
        typeof obj.profileId === 'string'
          ? obj.profileId
          : typeof obj.profile_id === 'string'
          ? obj.profile_id
          : '',
      partnerProfileId:
        typeof obj.partnerProfileId === 'string'
          ? obj.partnerProfileId
          : typeof obj.partner_profile_id === 'string'
          ? obj.partner_profile_id
          : null,
      userQuestions:
        typeof obj.userQuestions === 'string'
          ? obj.userQuestions
          : typeof obj.user_questions === 'string'
          ? obj.user_questions
          : null,
      intakeAnswers:
        (obj.intakeAnswers && typeof obj.intakeAnswers === 'object'
          ? obj.intakeAnswers
          : obj.intake_answers_json && typeof obj.intake_answers_json === 'object'
          ? obj.intake_answers_json
          : null) as Record<string, unknown> | null,
      astrologyMode:
        obj.astrologyMode === 'western' || obj.astrology_mode === 'western'
          ? 'western'
          : obj.astrologyMode === 'vedic' || obj.astrology_mode === 'vedic'
          ? 'vedic'
          : null,
      customQuestionText:
        typeof obj.customQuestionText === 'string'
          ? obj.customQuestionText
          : typeof obj.custom_question_text === 'string'
          ? obj.custom_question_text
          : null,
      customQuestions: Array.isArray(obj.customQuestions)
        ? obj.customQuestions.filter((q): q is string => typeof q === 'string')
        : Array.isArray(obj.custom_questions)
        ? obj.custom_questions.filter((q): q is string => typeof q === 'string')
        : null,
      scopeAccepted: obj.scopeAccepted === true || obj.scope_accepted === true,
      customScopeAcceptedAt:
        typeof obj.customScopeAcceptedAt === 'string'
          ? obj.customScopeAcceptedAt
          : typeof obj.custom_scope_accepted_at === 'string'
          ? obj.custom_scope_accepted_at
          : null,
      agreedPriceCredits:
        Number.isFinite(Number(obj.agreedPriceCredits ?? obj.agreed_price_credits))
          ? Number(obj.agreedPriceCredits ?? obj.agreed_price_credits)
          : null,
      sessionId: typeof obj.sessionId === 'string' ? obj.sessionId : (typeof body.sessionId === 'string' ? body.sessionId : null),
      requestedConsultantSlug:
        typeof obj.requestedConsultantSlug === 'string'
          ? obj.requestedConsultantSlug
          : typeof obj.expertSlug === 'string'
          ? obj.expertSlug
          : null,
    };
  });

  const origin = `${req.protocol}://${req.get('host')}`;
  const deps = createSupabaseCheckoutAdapter(enqueueReportOrder, enqueueReportOrderAsync);
  const result = await placeBatchOrdersWithDeps(
    {
      items,
      actor: {
        id: req.appUser.id,
        creditsBalance: Number(req.appUser.credits_balance || 0),
        defaultAstrologyMode: req.appUser.default_astrology_mode,
      },
      idempotencyKey,
      appOrigin: origin,
    },
    deps
  );

  if (!result.ok) {
    res.status(result.httpStatus).json({
      error: result.error || 'Failed to create batch report orders',
      ...(result.code ? { code: result.code } : {}),
      ...(result.details ? result.details : {}),
    });
    return;
  }

  res.status(result.httpStatus).json({
    batchId: result.batchId,
    totalCreditsCharged: result.totalCreditsCharged,
    chargeTxId: result.chargeTxId ?? null,
    chargeReferenceId: result.chargeReferenceId ?? null,
    orders: result.orders || [],
    idempotentReplay: Boolean(result.idempotentReplay),
    ...(result.dispatchOutcomes ? { dispatchOutcomes: result.dispatchOutcomes } : {}),
  });
});

// 3. Poll Detailed Order Status + Live Step Outputs + Final Markdown (supports lightweight ?mode=poll)
router.get('/orders/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const isPollMode = req.query.mode === 'poll';
  const POLL_COLUMNS_P4 =
    'id, consultation_ref, profile_id, partner_profile_id, batch_id, report_catalog_id, astrology_mode, user_questions, credits_charged, charge_tx_id, charge_reference_id, status, progress_step, stage_key, stage_started_at, dispatched_at, dispatch_state, dispatch_attempts, dispatch_last_error, lease_expires_at, last_heartbeat_at, last_progress_at, attempt_count, max_attempts, recovery_hold, pdf_status, pdf_url, audio_url, linked_conversation_id, error_message, refunded_at, cancelled_at, cancellation_reason, refund_request_status, refund_requested_at, queued_at, created_at, completed_at';
  const DETAIL_COLUMNS_P4 =
    'id, consultation_ref, user_id, profile_id, partner_profile_id, batch_id, report_catalog_id, astrology_mode, user_questions, credits_charged, charge_tx_id, charge_reference_id, status, progress_step, stage_key, stage_started_at, dispatched_at, dispatch_state, dispatch_attempts, dispatch_last_error, lease_expires_at, last_heartbeat_at, last_progress_at, attempt_count, max_attempts, recovery_hold, step_outputs_json, final_markdown, verification_json, pdf_status, pdf_url, audio_url, linked_conversation_id, error_message, refunded_at, cancelled_at, cancellation_reason, refund_request_status, refund_requested_at, queued_at, created_at, completed_at';
  const POLL_COLUMNS_P3 =
    'id, profile_id, partner_profile_id, batch_id, report_catalog_id, astrology_mode, user_questions, credits_charged, charge_tx_id, charge_reference_id, status, progress_step, stage_key, stage_started_at, dispatched_at, lease_expires_at, last_heartbeat_at, last_progress_at, attempt_count, max_attempts, recovery_hold, pdf_status, pdf_url, audio_url, linked_conversation_id, error_message, refunded_at, queued_at, created_at, completed_at';
  const DETAIL_COLUMNS_P3 =
    'id, user_id, profile_id, partner_profile_id, batch_id, report_catalog_id, astrology_mode, user_questions, credits_charged, charge_tx_id, charge_reference_id, status, progress_step, stage_key, stage_started_at, dispatched_at, lease_expires_at, last_heartbeat_at, last_progress_at, attempt_count, max_attempts, recovery_hold, step_outputs_json, final_markdown, verification_json, pdf_status, pdf_url, audio_url, linked_conversation_id, error_message, refunded_at, queued_at, created_at, completed_at';
  const POLL_COLUMNS =
    'id, profile_id, partner_profile_id, batch_id, report_catalog_id, astrology_mode, user_questions, credits_charged, status, progress_step, stage_key, pdf_status, pdf_url, audio_url, linked_conversation_id, error_message, refunded_at, queued_at, created_at, completed_at';
  const DETAIL_COLUMNS =
    'id, user_id, profile_id, partner_profile_id, batch_id, report_catalog_id, astrology_mode, user_questions, credits_charged, status, progress_step, stage_key, step_outputs_json, final_markdown, verification_json, pdf_status, pdf_url, audio_url, linked_conversation_id, error_message, refunded_at, queued_at, created_at, completed_at';

  const POLL_COLUMNS_P5 = `${POLL_COLUMNS_P4}, author_companion_id`;
  const DETAIL_COLUMNS_P5 = `${DETAIL_COLUMNS_P4}, author_companion_id`;

  let orderRes = await supabaseAdmin
    .from('report_orders')
    .select(isPollMode ? POLL_COLUMNS_P5 : DETAIL_COLUMNS_P5)
    .eq('id', req.params.id)
    .eq('user_id', req.appUser.id)
    .maybeSingle();

  if (orderRes.error) {
    orderRes = await supabaseAdmin
      .from('report_orders')
      .select(isPollMode ? POLL_COLUMNS_P4 : DETAIL_COLUMNS_P4)
      .eq('id', req.params.id)
      .eq('user_id', req.appUser.id)
      .maybeSingle();
  }

  if (orderRes.error) {
    orderRes = await supabaseAdmin
      .from('report_orders')
      .select(isPollMode ? POLL_COLUMNS_P3 : DETAIL_COLUMNS_P3)
      .eq('id', req.params.id)
      .eq('user_id', req.appUser.id)
      .maybeSingle();
  }
  if (orderRes.error) {
    orderRes = await supabaseAdmin
      .from('report_orders')
      .select(isPollMode ? POLL_COLUMNS : DETAIL_COLUMNS)
      .eq('id', req.params.id)
      .eq('user_id', req.appUser.id)
      .maybeSingle();
  }

  let order: Record<string, unknown> | null =
    (orderRes.data as unknown as Record<string, unknown> | null) || null;

  if (orderRes.error) {
    const FALLBACK_POLL =
      'id, profile_id, report_catalog_id, user_questions, credits_charged, status, progress_step, pdf_url, audio_url, linked_conversation_id, error_message, created_at, completed_at';
    const FALLBACK_DETAIL =
      'id, user_id, profile_id, report_catalog_id, user_questions, credits_charged, status, progress_step, step_outputs_json, final_markdown, pdf_url, audio_url, linked_conversation_id, error_message, created_at, completed_at';
    const fallbackRes = isPollMode
      ? await supabaseAdmin
          .from('report_orders')
          .select(FALLBACK_POLL)
          .eq('id', req.params.id)
          .eq('user_id', req.appUser.id)
          .maybeSingle()
      : await supabaseAdmin
          .from('report_orders')
          .select(FALLBACK_DETAIL)
          .eq('id', req.params.id)
          .eq('user_id', req.appUser.id)
          .maybeSingle();
    order = (fallbackRes.data as unknown as Record<string, unknown> | null) || null;
  }

  if (!order) {
    res.status(404).json({ error: 'Report order not found' });
    return;
  }

  const orderRecord = order as unknown as {
    id: string;
    report_catalog_id: string;
    profile_id: string;
    partner_profile_id?: string | null;
    batch_id?: string | null;
    status: string;
    progress_step: string | null;
    astrology_mode?: string | null;
    step_outputs_json?: unknown[];
  };

  const isCompletedPollOnly = isPollMode && orderRecord.status === 'completed';

  const [{ data: catalogItem }, { data: profile }, partnerProfileRes, siblingsRes] = await Promise.all([
    isCompletedPollOnly
      ? Promise.resolve({ data: null })
      : supabaseAdmin
          .from('report_catalog')
          .select('id, name, category, short_description, prompt_chain_json, model_id, ci_config_json')
          .eq('id', orderRecord.report_catalog_id)
          .maybeSingle(),
    isCompletedPollOnly
      ? Promise.resolve({ data: null })
      : supabaseAdmin
          .from('profiles')
          .select('id, name, birth_date, birth_time, birth_city, birth_country')
          .eq('id', orderRecord.profile_id)
          .maybeSingle(),
    !isCompletedPollOnly && orderRecord.partner_profile_id
      ? supabaseAdmin
          .from('profiles')
          .select('id, name, birth_date, birth_time, birth_city, birth_country')
          .eq('id', orderRecord.partner_profile_id)
          .eq('user_id', req.appUser.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    orderRecord.batch_id
      ? supabaseAdmin
          .from('report_orders')
          .select('id, report_catalog_id, profile_id, status, pdf_status, credits_charged')
          .eq('user_id', req.appUser.id)
          .eq('batch_id', orderRecord.batch_id)
          .order('created_at', { ascending: true })
          .limit(20)
      : Promise.resolve({ data: [] as Array<Record<string, unknown>> }),
  ]);

  let batchSiblings: Array<{
    id: string;
    consultation_ref: string;
    product_name: string;
    status: string;
    pdf_status: string;
    credits_charged: number;
  }> = [];

  const siblingRows = (siblingsRes.data || []) as Array<Record<string, unknown>>;
  if (siblingRows.length > 1) {
    const siblingCatIds = Array.from(
      new Set(siblingRows.map((s) => String(s.report_catalog_id || '')).filter(Boolean))
    );
    const { data: siblingCats } = siblingCatIds.length > 0
      ? await supabaseAdmin.from('report_catalog').select('id, name').in('id', siblingCatIds)
      : { data: [] as Array<{ id: string; name: string }> };
    const sibCatMap = new Map<string, string>();
    for (const sc of siblingCats || []) {
      sibCatMap.set(sc.id, sc.name);
    }
    batchSiblings = siblingRows.map((s) => ({
      id: String(s.id),
      consultation_ref: resolveConsultationRef({
        id: String(s.id),
        consultation_ref: typeof s.consultation_ref === 'string' ? s.consultation_ref : null,
      }),
      product_name: sibCatMap.get(String(s.report_catalog_id || '')) || 'Consultation',
      status: String(s.status || 'queued'),
      pdf_status: String(s.pdf_status || 'pending'),
      credits_charged: Number(s.credits_charged || 0),
    }));
  }

  const passTitles =
    catalogItem && Array.isArray(catalogItem.prompt_chain_json)
      ? catalogItem.prompt_chain_json.map((s: { title?: string }) => s.title || '')
      : [];

  let completedPasses = 0;
  if (isPollMode) {
    if (orderRecord.status === 'completed' || orderRecord.status === 'generating_pdf') {
      completedPasses = passTitles.length;
    } else if (orderRecord.progress_step && passTitles.length > 0) {
      const idx = passTitles.findIndex((t) => t === orderRecord.progress_step);
      if (idx >= 0) {
        completedPasses = idx;
      } else {
        const match = orderRecord.progress_step.match(/Pass\s+(\d+)/i);
        if (match) {
          completedPasses = Math.max(0, Number(match[1]) - 1);
        }
      }
    }
  } else if (Array.isArray(orderRecord.step_outputs_json)) {
    completedPasses = orderRecord.step_outputs_json.length;
  }

  const normalizedMode = orderRecord.astrology_mode === 'western' ? 'western' : 'vedic';
  const nowEvalMs = Date.now();
  const rawLeaseExpMs =
    typeof order.lease_expires_at === 'string' && order.lease_expires_at
      ? Date.parse(order.lease_expires_at)
      : NaN;
  const hasActiveLease = Number.isFinite(rawLeaseExpMs) && rawLeaseExpMs > nowEvalMs;
  const serverLifecycle = deriveOrderLifecycleState(
    order as unknown as Parameters<typeof deriveOrderLifecycleState>[0],
    nowEvalMs
  );
  const consultationRef = resolveConsultationRef({
    id: orderRecord.id,
    consultation_ref: typeof order.consultation_ref === 'string' ? order.consultation_ref : null,
  });
  const customerLifecycle = buildCustomerLifecycleView(
    {
      id: orderRecord.id,
      consultation_ref: consultationRef,
      status: orderRecord.status,
      stage_key: typeof order.stage_key === 'string' ? order.stage_key : null,
      progress_step: orderRecord.progress_step,
      recovery_hold: order.recovery_hold === true,
      dispatched_at: typeof order.dispatched_at === 'string' ? order.dispatched_at : null,
      dispatch_state: typeof order.dispatch_state === 'string' ? order.dispatch_state : null,
      dispatch_attempts: typeof order.dispatch_attempts === 'number' ? order.dispatch_attempts : null,
      lease_expires_at: typeof order.lease_expires_at === 'string' ? order.lease_expires_at : null,
      has_active_lease: hasActiveLease,
      last_heartbeat_at: typeof order.last_heartbeat_at === 'string' ? order.last_heartbeat_at : null,
      last_progress_at: typeof order.last_progress_at === 'string' ? order.last_progress_at : null,
      attempt_count: typeof order.attempt_count === 'number' ? order.attempt_count : null,
      max_attempts: typeof order.max_attempts === 'number' ? order.max_attempts : null,
      credits_charged: Number(order.credits_charged || 0),
      charge_tx_id: typeof order.charge_tx_id === 'string' ? order.charge_tx_id : null,
      charge_reference_id:
        typeof order.charge_reference_id === 'string' ? order.charge_reference_id : null,
      refunded_at: typeof order.refunded_at === 'string' ? order.refunded_at : null,
      cancelled_at: typeof order.cancelled_at === 'string' ? order.cancelled_at : null,
      cancellation_reason:
        typeof order.cancellation_reason === 'string' ? order.cancellation_reason : null,
      error_message: typeof order.error_message === 'string' ? order.error_message : null,
      queued_at: typeof order.queued_at === 'string' ? order.queued_at : null,
      created_at: typeof order.created_at === 'string' ? order.created_at : null,
      completed_at: typeof order.completed_at === 'string' ? order.completed_at : null,
      refund_request_status:
        typeof order.refund_request_status === 'string' ? order.refund_request_status : null,
      lifecycle_state: serverLifecycle.lifecycleState,
      is_stale: serverLifecycle.isStale,
    },
    nowEvalMs
  );
  const isOrderActive = customerLifecycle.isActivelyRunning;
  const orderStartIso =
    (typeof order.queued_at === 'string' && order.queued_at) ||
    (typeof order.created_at === 'string' && order.created_at) ||
    null;
  const orderCompletedIso =
    typeof order.completed_at === 'string' ? order.completed_at : null;

  const currentMeta = extractCatalogStrategyMeta(
    catalogItem as unknown as Record<string, unknown> | null | undefined
  );
  const currentStrategyKey = currentMeta.strategyKey;
  const currentModelKey = currentMeta.modelKey;
  const catalogStrategyMap = new Map<string, CatalogStrategyMeta>();
  if (catalogItem?.id) {
    catalogStrategyMap.set(String(catalogItem.id), currentMeta);
  }

  let etaHistoryRows: EtaHistoryRow[] = [];
  if (isOrderActive) {
    const nowMs = Date.now();
    if (etaHistoryCache && etaHistoryCache.expiresAt > nowMs) {
      etaHistoryRows = etaHistoryCache.rows;
      for (const [id, meta] of etaHistoryCache.catalogMap.entries()) {
        if (!catalogStrategyMap.has(id)) catalogStrategyMap.set(id, meta);
      }
    } else {
      const histRes = await supabaseAdmin
        .from('report_orders')
        .select('report_catalog_id, astrology_mode, queued_at, created_at, completed_at, is_test_order')
        .eq('status', 'completed')
        .not('completed_at', 'is', null)
        .order('completed_at', { ascending: false })
        .limit(80);
      if (!histRes.error && Array.isArray(histRes.data)) {
        etaHistoryRows = histRes.data as unknown as EtaHistoryRow[];
      } else if (histRes.error) {
        const legacyHistRes = await supabaseAdmin
          .from('report_orders')
          .select('report_catalog_id, astrology_mode, created_at, completed_at')
          .eq('status', 'completed')
          .not('completed_at', 'is', null)
          .order('completed_at', { ascending: false })
          .limit(80);
        if (!legacyHistRes.error && Array.isArray(legacyHistRes.data)) {
          etaHistoryRows = legacyHistRes.data as unknown as EtaHistoryRow[];
        }
      }

      const cachedCatMap = new Map<string, CatalogStrategyMeta>();
      if (catalogItem?.id) cachedCatMap.set(String(catalogItem.id), currentMeta);
      const histCatIds = Array.from(
        new Set(
          etaHistoryRows
            .map((r) => (r.report_catalog_id ? String(r.report_catalog_id) : ''))
            .filter((id) => id && !cachedCatMap.has(id))
        )
      );
      if (histCatIds.length > 0) {
        const { data: histCats } = await supabaseAdmin
          .from('report_catalog')
          .select('id, model_id, ci_config_json')
          .in('id', histCatIds);
        for (const hc of (histCats || []) as Array<Record<string, unknown>>) {
          const id = hc.id ? String(hc.id) : '';
          if (id) {
            const meta = extractCatalogStrategyMeta(hc);
            cachedCatMap.set(id, meta);
            catalogStrategyMap.set(id, meta);
          }
        }
      }
      etaHistoryCache = {
        rows: etaHistoryRows,
        catalogMap: cachedCatMap,
        expiresAt: nowMs + ETA_HISTORY_CACHE_TTL_MS,
      };
    }
  }

  const eta = computeOrderEta({
    orderStatus: orderRecord.status,
    orderCatalogId: orderRecord.report_catalog_id,
    astrologyMode: normalizedMode,
    strategyKey: currentStrategyKey,
    modelKey: currentModelKey,
    startIso: orderStartIso,
    completedIso: orderCompletedIso,
    historyRows: etaHistoryRows,
    catalogStrategyMap,
    isActivelyRunning: customerLifecycle.isActivelyRunning,
  });

  const notificationAvailable = isNotificationEmailAvailable();
  const notificationDelivery = isPollMode
    ? null
    : await getOrderNotificationDeliveryStatus(orderRecord.id);

  // Never expose internal worker IDs or fencing tokens to customer clients
  const safeOrderPayload: Record<string, unknown> = {
    ...(order as unknown as Record<string, unknown>),
    consultation_ref: consultationRef,
    astrology_mode: normalizedMode,
    completed_passes: completedPasses,
    has_active_lease: hasActiveLease,
    lifecycle_state: serverLifecycle.lifecycleState,
    is_stale: serverLifecycle.isStale,
  };
  delete safeOrderPayload.lease_owner;
  delete safeOrderPayload.lease_token;
  delete safeOrderPayload.dispatch_last_error;

  let orderAuthor: ConsultationAuthorSummary | null = null;
  const orderAuthorId =
    typeof order.author_companion_id === 'string' && order.author_companion_id.trim()
      ? order.author_companion_id.trim()
      : null;
  if (orderAuthorId) {
    try {
      const matchedAuthor = await getCompanionById(orderAuthorId, { includeInactive: false });
      if (matchedAuthor) {
        orderAuthor = {
          id: matchedAuthor.id,
          slug: matchedAuthor.slug,
          name: matchedAuthor.name,
          avatar_url: matchedAuthor.avatar_url || null,
          primary_expertise: matchedAuthor.primary_expertise || 'Consultant',
          card_subtitle: matchedAuthor.card_subtitle || null,
          monogram_palette: matchedAuthor.monogram_palette || null,
          is_active: true,
        };
      }
    } catch {
      orderAuthor = null;
    }
  }

  res.json({
    order: safeOrderPayload,
    author: orderAuthor,
    reportMeta: catalogItem
      ? {
          id: catalogItem.id,
          name: catalogItem.name,
          category: catalogItem.category,
          short_description: catalogItem.short_description,
          pass_titles: passTitles,
        }
      : null,
    profile: profile || null,
    partnerProfile: partnerProfileRes.data || null,
    batchSiblings,
    notificationAvailable,
    notificationDelivery,
    elapsedMs: eta.elapsedMs,
    estimatedRemainingMs: eta.estimatedRemainingMs,
    isPreliminary: eta.isPreliminary,
    isExtendedProcessing: eta.isExtendedProcessing,
    eta,
    customerLifecycle,
  });
});

// 3b. Customer-safe Atomic Cancellation & Verified Refund
router.post('/orders/:id/cancel', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const orderId = String(req.params.id || '').trim();
  if (!orderId) {
    res.status(400).json({ error: 'Order ID is required.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const reason =
    typeof body.reason === 'string' && body.reason.trim()
      ? body.reason.trim().slice(0, 240)
      : 'Cancelled by customer before completion';

  const { data: rpcData, error: rpcErr } = await supabaseAdmin.rpc('cancel_report_order_atomic', {
    p_order_id: orderId,
    p_user_id: req.appUser.id,
    p_reason: reason,
    p_cancelled_at: new Date().toISOString(),
    p_is_admin: false,
  });

  if (rpcErr || !rpcData || typeof rpcData !== 'object') {
    if (rpcErr?.code === '42883') {
      res.status(503).json({
        code: 'CANCEL_RPC_UNAVAILABLE',
        error:
          'Automated cancellation is temporarily unavailable while a database update is pending. Please contact support to cancel this consultation.',
      });
      return;
    }
    res.status(500).json({
      error: rpcErr?.message || 'Unable to cancel this consultation right now.',
    });
    return;
  }

  const payload = rpcData as Record<string, unknown>;
  const outcome = String(payload.outcome || 'cancel_failed');
  if (payload.ok === true) {
    res.json({
      ok: true,
      outcome,
      orderId: String(payload.order_id || orderId),
      consultationRef: resolveConsultationRef({
        id: String(payload.order_id || orderId),
        consultation_ref:
          typeof payload.consultation_ref === 'string' ? payload.consultation_ref : null,
      }),
      refundedCredits: Number(payload.refunded_credits ?? 0),
      idempotentReplay: payload.idempotent_replay === true,
      refundTxId: typeof payload.refund_tx_id === 'string' ? payload.refund_tx_id : null,
    });
    return;
  }

  const statusCode =
    outcome === 'not_found'
      ? 404
      : outcome === 'forbidden'
        ? 403
        : outcome === 'active_processing' ||
            outcome === 'recovery_hold' ||
            outcome === 'debit_unverified' ||
            outcome === 'already_completed' ||
            outcome === 'already_refunded'
          ? 409
          : 400;

  res.status(statusCode).json({
    ok: false,
    code: outcome.toUpperCase(),
    outcome,
    error: String(payload.error || 'This consultation cannot be cancelled automatically.'),
  });
});

// 3c. Customer Support / Refund Review Request (for completed, held, or unverified-debit orders)
router.post('/orders/:id/refund-request', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const orderId = String(req.params.id || '').trim();
  const body = (req.body || {}) as Record<string, unknown>;
  const reason =
    typeof body.reason === 'string' && body.reason.trim()
      ? body.reason.trim().slice(0, 600)
      : '';

  if (!reason || reason.length < 6) {
    res.status(400).json({ error: 'Please share a brief note describing your request.' });
    return;
  }

  const { data: orderRow, error: orderErr } = await supabaseAdmin
    .from('report_orders')
    .select('id, user_id, status, refunded_at, credits_charged')
    .eq('id', orderId)
    .eq('user_id', req.appUser.id)
    .maybeSingle();

  if (orderErr || !orderRow) {
    res.status(404).json({ error: 'Consultation not found.' });
    return;
  }

  const nowIso = new Date().toISOString();
  const consultationRef = resolveConsultationRef({ id: orderId });

  const updRes = await supabaseAdmin
    .from('report_orders')
    .update({
      refund_request_status: 'requested',
      refund_requested_at: nowIso,
      refund_request_reason: reason,
    })
    .eq('id', orderId)
    .eq('user_id', req.appUser.id);

  if (updRes.error) {
    // Gracefully handle pre-057 schema without pretending the DB saved the column
    const supportFallback = await supabaseAdmin.from('support_tickets').insert({
      user_id: req.appUser.id,
      subject: `Consultation review request: ${consultationRef}`,
      message: `Consultation ${consultationRef} (${orderId})\n\n${reason}`,
      status: 'open',
    });
    if (supportFallback.error) {
      res.status(503).json({
        error: `Please email support@cosmiccouncil.chat referencing ${consultationRef} so our team can assist you.`,
      });
      return;
    }
  }

  res.status(201).json({
    ok: true,
    orderId,
    consultationRef,
    refundRequestStatus: 'requested',
    message: `Your review request has been logged for ${consultationRef}. Our support team will follow up carefully.`,
  });
});

// 4. Download Typeset PDF Dossier (from Supabase Storage or cleanly rendered on-demand)
router.get('/orders/:id/pdf', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { data: order } = await supabaseAdmin
    .from('report_orders')
    .select('id, profile_id, partner_profile_id, report_catalog_id, astrology_mode, status, pdf_status, final_markdown, created_at, completed_at')
    .eq('id', req.params.id)
    .eq('user_id', req.appUser.id)
    .maybeSingle();

  if (!order) {
    res.status(404).json({ error: 'Report order not found' });
    return;
  }

  if (order.status !== 'completed' || !order.final_markdown) {
    res.status(409).json({ error: 'Report synthesis is not complete yet.' });
    return;
  }

  const partnerProfileId =
    typeof (order as { partner_profile_id?: string | null }).partner_profile_id === 'string'
      ? (order as { partner_profile_id: string }).partner_profile_id
      : null;

  const [{ data: catalogItem }, { data: profile }, partnerRes] = await Promise.all([
    supabaseAdmin
      .from('report_catalog')
      .select('name, category')
      .eq('id', order.report_catalog_id)
      .maybeSingle(),
    supabaseAdmin
      .from('profiles')
      .select('name, birth_date, birth_time, birth_city, birth_country')
      .eq('id', order.profile_id)
      .maybeSingle(),
    partnerProfileId
      ? supabaseAdmin
          .from('profiles')
          .select('name, birth_date, birth_time, birth_city, birth_country')
          .eq('id', partnerProfileId)
          .eq('user_id', req.appUser.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const safeFileSlug = (catalogItem?.name || 'cosmic-council-report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const requestedLangRaw = String(req.query.lang || '').trim();
  const requestedLangMeta =
    requestedLangRaw &&
    requestedLangRaw.toLowerCase() !== 'en' &&
    requestedLangRaw.toLowerCase() !== 'original'
      ? resolveLanguageMeta(requestedLangRaw)
      : null;

  if (
    requestedLangRaw &&
    requestedLangRaw.toLowerCase() !== 'en' &&
    requestedLangRaw.toLowerCase() !== 'original' &&
    !requestedLangMeta
  ) {
    res.status(400).json({ error: 'Unsupported target language for PDF download.' });
    return;
  }

  const modeLabel =
    (order as { astrology_mode?: string }).astrology_mode === 'western'
      ? 'Western Astrology · Tropical Zodiac'
      : 'Vedic Astrology · Sidereal Zodiac';

  const partnerProfile = partnerRes.data;
  const birthSummary = partnerProfile
    ? `Chart A: ${profile?.name || 'Primary'} (${profile?.birth_date || ''} ${profile?.birth_time || ''} · ${profile?.birth_city || ''}, ${profile?.birth_country || ''}) | Chart B: ${partnerProfile.name} (${partnerProfile.birth_date} ${partnerProfile.birth_time} · ${partnerProfile.birth_city}, ${partnerProfile.birth_country})`
    : profile
    ? `${profile.birth_date} ${profile.birth_time} · ${profile.birth_city}, ${profile.birth_country}`
    : '';

  const buildPdfFilename = (langSuffix?: string) =>
    langSuffix ? `${safeFileSlug}-${langSuffix}.pdf` : `${safeFileSlug}.pdf`;

  // Translated PDF path: never mutate the English Storage cache; fail explicitly for non-Latin scripts
  if (requestedLangMeta) {
    const { data: cachedTranslation, error: transErr } = await supabaseAdmin
      .from('report_order_translations')
      .select('language_code, language_name, translated_markdown')
      .eq('report_order_id', order.id)
      .eq('user_id', req.appUser.id)
      .eq('language_code', requestedLangMeta.code)
      .maybeSingle();

    if (transErr || !cachedTranslation?.translated_markdown) {
      res.status(404).json({
        error: `Please open the ${requestedLangMeta.englishName} web edition first so it is prepared for PDF export.`,
      });
      return;
    }

    const {
      detectUnsupportedPdfScript,
      generateReportPdfBuffer,
      PdfUnsupportedScriptError,
    } = await import('../services/pdfGenerator');

    const scriptCheck = detectUnsupportedPdfScript(cachedTranslation.translated_markdown);
    if (!scriptCheck.supported) {
      res.status(422).json({
        error: scriptCheck.message,
        code: 'PDF_SCRIPT_UNSUPPORTED',
        detectedScripts: scriptCheck.detectedScripts,
      });
      return;
    }

    try {
      const translatedPdf = await generateReportPdfBuffer({
        orderId: order.id,
        reportTitle: catalogItem?.name || 'CosmicCouncil Signature Dossier',
        category: catalogItem?.category || 'Signature Dossier',
        traditionLabel: modeLabel,
        profileName: partnerProfile
          ? `${profile?.name || 'Seeker'} & ${partnerProfile.name}`
          : profile?.name || 'Seeker',
        birthSummary,
        generatedAt: order.completed_at || order.created_at,
        finalMarkdown: cachedTranslation.translated_markdown,
        languageCode: cachedTranslation.language_code,
        languageName: requestedLangMeta.englishName,
      });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${buildPdfFilename(cachedTranslation.language_code)}"`
      );
      res.send(translatedPdf);
      return;
    } catch (err) {
      if (err instanceof PdfUnsupportedScriptError) {
        res.status(422).json({
          error: err.message,
          code: err.code,
          detectedScripts: err.detectedScripts,
        });
        return;
      }
      throw err;
    }
  }

  // English / Original path: try Supabase Storage cached binary first
  const storagePath = `${req.appUser.id}/${order.id}.pdf`;
  const { data: fileBlob } = await supabaseAdmin.storage
    .from('reports')
    .download(storagePath);

  let pdfBuffer: Buffer;
  if (fileBlob) {
    const arr = await fileBlob.arrayBuffer();
    pdfBuffer = Buffer.from(arr);
  } else {
    const {
      generateReportPdfBuffer,
      PdfUnsupportedScriptError,
    } = await import('../services/pdfGenerator');
    try {
      pdfBuffer = await generateReportPdfBuffer({
        orderId: order.id,
        reportTitle: catalogItem?.name || 'CosmicCouncil Signature Dossier',
        category: catalogItem?.category || 'Signature Dossier',
        traditionLabel: modeLabel,
        profileName: partnerProfile
          ? `${profile?.name || 'Seeker'} & ${partnerProfile.name}`
          : profile?.name || 'Seeker',
        birthSummary,
        generatedAt: order.completed_at || order.created_at,
        finalMarkdown: order.final_markdown,
      });
    } catch (err) {
      if (err instanceof PdfUnsupportedScriptError) {
        res.status(422).json({
          error: err.message,
          code: err.code,
          detectedScripts: err.detectedScripts,
        });
        return;
      }
      throw err;
    }

    // Persist generated PDF back to Storage and flip pdf_status='ready' best-effort
    void (async () => {
      try {
        const { error: uploadErr } = await supabaseAdmin.storage
          .from('reports')
          .upload(storagePath, pdfBuffer, {
            contentType: 'application/pdf',
            upsert: true,
          });
        if (!uploadErr) {
          await supabaseAdmin
            .from('report_orders')
            .update({
              pdf_status: 'ready',
              pdf_url: `/api/reports/orders/${order.id}/pdf`,
            })
            .eq('id', order.id);
        }
      } catch {
        // Non-blocking: user still receives the freshly generated PDF bytes below
      }
    })();
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${buildPdfFilename()}"`
  );
  res.send(pdfBuffer);
});

// 5. List cached web-reader translation editions for a completed report order (lightweight, NO markdown body)
router.get('/orders/:id/translations', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const orderId = String(req.params.id || '').trim();
  const { data: order } = await supabaseAdmin
    .from('report_orders')
    .select('id, user_id')
    .eq('id', orderId)
    .maybeSingle();

  if (!order) {
    res.status(404).json({ error: 'Report order not found' });
    return;
  }
  if (order.user_id !== req.appUser.id) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const { data: rows, error } = await supabaseAdmin
    .from('report_order_translations')
    .select('language_code, language_name, dir, created_at')
    .eq('report_order_id', orderId)
    .eq('user_id', req.appUser.id)
    .order('created_at', { ascending: true });

  if (error) {
    // Gracefully return empty list if migration 045 has not yet been applied
    res.json({ translations: [], tableAvailable: false });
    return;
  }

  res.json({ translations: rows || [], tableAvailable: true });
});

// 6. Fetch a specific cached translated web-reader edition
router.get(
  '/orders/:id/translations/:languageCode',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin || !req.appUser) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }

    const orderId = String(req.params.id || '').trim();
    const meta = resolveLanguageMeta(String(req.params.languageCode || '').trim());
    if (!meta || meta.code === 'en') {
      res.status(400).json({ error: 'Unsupported target language.' });
      return;
    }

    const { data: order } = await supabaseAdmin
      .from('report_orders')
      .select('id, user_id')
      .eq('id', orderId)
      .maybeSingle();

    if (!order) {
      res.status(404).json({ error: 'Report order not found' });
      return;
    }
    if (order.user_id !== req.appUser.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const { data: cached, error } = await supabaseAdmin
      .from('report_order_translations')
      .select('language_code, language_name, dir, translated_markdown, created_at')
      .eq('report_order_id', orderId)
      .eq('user_id', req.appUser.id)
      .eq('language_code', meta.code)
      .maybeSingle();

    if (error || !cached) {
      res.status(404).json({ error: 'Translation not cached yet.' });
      return;
    }

    res.json({ translation: cached });
  }
);

// 7. Create or retrieve a FREE cached web-reader translation edition (0 credits charged)
router.post('/orders/:id/translations', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const orderId = String(req.params.id || '').trim();
  const body = (req.body || {}) as { languageCode?: string; languageSlug?: string };
  const requestedLang = String(body.languageCode || body.languageSlug || '').trim();
  const meta = resolveLanguageMeta(requestedLang);
  if (!meta || meta.code === 'en') {
    res.status(400).json({ error: 'Please select a supported non-English language.' });
    return;
  }

  // Strictly select explicit columns; verify ownership before loading markdown
  const { data: order } = await supabaseAdmin
    .from('report_orders')
    .select('id, user_id, report_catalog_id, status, final_markdown')
    .eq('id', orderId)
    .maybeSingle();

  if (!order) {
    res.status(404).json({ error: 'Report order not found' });
    return;
  }
  if (order.user_id !== req.appUser.id) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  if (order.status !== 'completed' || !order.final_markdown || !String(order.final_markdown).trim()) {
    res.status(409).json({ error: 'Report is not completed yet.' });
    return;
  }

  // Return permanently cached edition immediately (0 LLM calls, 0 credits)
  const existingRes = await supabaseAdmin
    .from('report_order_translations')
    .select('language_code, language_name, dir, translated_markdown, created_at')
    .eq('report_order_id', orderId)
    .eq('user_id', req.appUser.id)
    .eq('language_code', meta.code)
    .maybeSingle();

  if (!existingRes.error && existingRes.data?.translated_markdown) {
    res.json({ translation: existingRes.data, cached: true, creditsCharged: 0 });
    return;
  }

  if (!(await isOpenRouterConfiguredAsync())) {
    res.status(503).json({ error: 'Translation service is temporarily unavailable.' });
    return;
  }

  const { data: catalogItem } = await supabaseAdmin
    .from('report_catalog')
    .select('name')
    .eq('id', order.report_catalog_id)
    .maybeSingle();

  try {
    const result = await translateReportMarkdown({
      sourceMarkdown: String(order.final_markdown),
      languageSlugOrCode: meta.code,
      reportTitle: catalogItem?.name || null,
    });

    const rowPayload = {
      report_order_id: orderId,
      user_id: req.appUser.id,
      language_code: meta.code,
      language_name: meta.englishName,
      dir: meta.dir,
      translated_markdown: result.translatedMarkdown,
      model_used: result.modelUsed,
    };

    const savedRes = await supabaseAdmin
      .from('report_order_translations')
      .upsert(rowPayload, { onConflict: 'report_order_id,language_code' })
      .select('language_code, language_name, dir, translated_markdown, created_at')
      .single();

    if (savedRes.error || !savedRes.data) {
      // If migration 045 hasn't been applied yet, still return the translated edition without failing silently
      res.json({
        translation: {
          language_code: meta.code,
          language_name: meta.englishName,
          dir: meta.dir,
          translated_markdown: result.translatedMarkdown,
          created_at: new Date().toISOString(),
        },
        cached: false,
        persisted: false,
        creditsCharged: 0,
      });
      return;
    }

    res.status(201).json({
      translation: savedRes.data,
      cached: false,
      persisted: true,
      creditsCharged: 0,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Could not prepare this language edition.';
    res.status(502).json({ error: msg });
  }
});

// 8. Create or reuse a persistent Report-to-Chat follow-up conversation (reuses conversations.linked_report_id)
router.post('/orders/:id/followup-chat', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const orderId = String(req.params.id || '').trim();
  const body = (req.body || {}) as {
    expertSlug?: string;
    companionSlug?: string;
    companionId?: string;
    sessionId?: string;
    forceNew?: boolean;
  };

  // Explicit lightweight select — never select('*') or load step_outputs_json
  const orderRes = await supabaseAdmin
    .from('report_orders')
    .select(
      'id, user_id, profile_id, partner_profile_id, report_catalog_id, author_companion_id, astrology_mode, status, final_markdown, report_summary_capsule, linked_conversation_id, completed_at, created_at'
    )
    .eq('id', orderId)
    .maybeSingle();

  let order = orderRes.data as {
    id: string;
    user_id: string;
    profile_id: string;
    partner_profile_id?: string | null;
    report_catalog_id: string;
    author_companion_id?: string | null;
    astrology_mode?: string | null;
    status: string;
    final_markdown?: string | null;
    report_summary_capsule?: string | null;
    linked_conversation_id?: string | null;
    completed_at?: string | null;
    created_at?: string | null;
  } | null;

  if (orderRes.error) {
    const midRes = await supabaseAdmin
      .from('report_orders')
      .select(
        'id, user_id, profile_id, partner_profile_id, report_catalog_id, astrology_mode, status, final_markdown, report_summary_capsule, linked_conversation_id, completed_at, created_at'
      )
      .eq('id', orderId)
      .maybeSingle();
    if (!midRes.error && midRes.data) {
      order = (midRes.data as typeof order) ?? null;
    } else {
      const fallbackRes = await supabaseAdmin
        .from('report_orders')
        .select(
          'id, user_id, profile_id, report_catalog_id, astrology_mode, status, final_markdown, linked_conversation_id, completed_at, created_at'
        )
        .eq('id', orderId)
        .maybeSingle();
      order = (fallbackRes.data as typeof order) ?? null;
    }
  }

  if (!order) {
    res.status(404).json({ error: 'Report order not found' });
    return;
  }
  if (order.user_id !== req.appUser.id) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  if (order.status !== 'completed') {
    res.status(409).json({ error: 'Report is not completed yet.' });
    return;
  }

  const [{ data: catalogItem }, { data: profile }] = await Promise.all([
    supabaseAdmin
      .from('report_catalog')
      .select('id, slug, name, topic_id')
      .eq('id', order.report_catalog_id)
      .maybeSingle(),
    supabaseAdmin
      .from('profiles')
      .select('id, name')
      .eq('id', order.profile_id)
      .maybeSingle(),
  ]);

  let topicSlug: string | null = null;
  if ((catalogItem as { topic_id?: string | null } | null)?.topic_id) {
    const topicRes = await supabaseAdmin
      .from('instant_clarity_topics')
      .select('slug')
      .eq('id', String((catalogItem as { topic_id: string }).topic_id))
      .maybeSingle();
    topicSlug = (topicRes.data as { slug?: string } | null)?.slug || null;
  }

  const requestedCompanionSlug =
    typeof body.companionSlug === 'string' && body.companionSlug.trim()
      ? body.companionSlug.trim()
      : '';
  const requestedCompanionId =
    typeof body.companionId === 'string' && body.companionId.trim()
      ? body.companionId.trim()
      : '';
  const requestedCompanionRaw = requestedCompanionSlug || requestedCompanionId;
  const requestedExpertRaw =
    typeof body.expertSlug === 'string' && body.expertSlug.trim() ? body.expertSlug.trim() : '';

  const modeLabel = order.astrology_mode === 'western' ? 'Western' : 'Vedic';
  const defaultExpert = order.astrology_mode === 'western' ? 'western_astrologer' : 'vedic_astrologer';

  let resolvedPillar: 'council' | 'companion' = 'council';
  let resolvedCompanionSlug: string | null = null;
  let resolvedCompanionPersona: Record<string, unknown> | null = null;
  let resolvedExpertSlug = requestedExpertRaw || defaultExpert;

  const orderAuthorId =
    typeof order.author_companion_id === 'string' && order.author_companion_id.trim()
      ? order.author_companion_id.trim()
      : null;

  let chosenCompanion = null;
  if (requestedCompanionRaw) {
    if (requestedCompanionId && UUID_PATTERN.test(requestedCompanionId)) {
      chosenCompanion = await getCompanionById(requestedCompanionId, {
        includeInactive: Boolean(req.appUser.is_admin),
      });
    }
    if (!chosenCompanion && requestedCompanionSlug && UUID_PATTERN.test(requestedCompanionSlug)) {
      chosenCompanion = await getCompanionById(requestedCompanionSlug, {
        includeInactive: Boolean(req.appUser.is_admin),
      });
    }
    if (!chosenCompanion) {
      const normSlug = normalizeCompanionSlug(requestedCompanionRaw);
      chosenCompanion = await getCompanionBySlug(normSlug, {
        includeInactive: Boolean(req.appUser.is_admin),
      });
    }
  } else if (!requestedExpertRaw && orderAuthorId) {
    // Default report-to-chat destination: snapshotted author Consultant if still active
    chosenCompanion = await getCompanionById(orderAuthorId, { includeInactive: false });
  }

  if (chosenCompanion) {
    resolvedPillar = 'companion';
    resolvedCompanionSlug = chosenCompanion.slug;
    resolvedExpertSlug = chosenCompanion.slug;
    resolvedCompanionPersona = {
      id: chosenCompanion.id,
      slug: chosenCompanion.slug,
      name: chosenCompanion.name,
      role_label: chosenCompanion.primary_expertise,
      avatar_url: chosenCompanion.avatar_url,
      monogram_palette: chosenCompanion.monogram_palette,
      chat_style: chosenCompanion.chat_style,
    };
  }

  const isSecondaryConsultantOverride =
    Boolean(requestedCompanionRaw || requestedExpertRaw) &&
    !(chosenCompanion && orderAuthorId && chosenCompanion.id === orderAuthorId);

  // Reuse existing linked conversation when not explicitly forcing a new thread
  if (!body.forceNew) {
    const existingRes = await supabaseAdmin
      .from('conversations')
      .select('id, title, pillar, companion_slug, linked_report_id, profile_id, mode_type, created_at, updated_at')
      .eq('user_id', req.appUser.id)
      .eq('linked_report_id', order.id)
      .order('created_at', { ascending: true })
      .limit(20);

    if (!existingRes.error && Array.isArray(existingRes.data) && existingRes.data.length > 0) {
      const followupRows = existingRes.data.filter((c) => c.mode_type === 'report_followup');
      const match = resolvedCompanionSlug
        ? existingRes.data.find((c) => c.companion_slug === resolvedCompanionSlug)
        : (order.linked_conversation_id
            ? existingRes.data.find((c) => c.id === order!.linked_conversation_id)
            : null) ||
          followupRows[0] ||
          existingRes.data[0];

      if (match) {
        if (!order.linked_conversation_id && !isSecondaryConsultantOverride) {
          await supabaseAdmin
            .from('report_orders')
            .update({ linked_conversation_id: match.id })
            .eq('id', order.id)
            .is('linked_conversation_id', null);
        }

        await recordInstantClarityFunnelEvent({
          userId: req.appUser.id,
          eventName: 'followup_chat_started',
          sessionId: typeof body.sessionId === 'string' ? body.sessionId : null,
          topicSlug,
          productSlug: (catalogItem as { slug?: string } | null)?.slug || null,
          stepName: 'followup_chat',
          metadata: {
            reused: true,
            pillar: resolvedPillar,
            astrology_mode: order.astrology_mode === 'western' ? 'western' : 'vedic',
          },
        });

        res.status(200).json({
          conversation: match,
          reused: true,
        });
        return;
      }
    }
  }

  const reportTitle = catalogItem?.name || 'Instant Clarity Report';
  const profileName = profile?.name || 'your profile';
  const title = `${reportTitle} (${modeLabel}) — ${profileName}`.slice(0, 85);

  const isUniqueConflict = (err: { code?: string; message?: string } | null | undefined): boolean =>
    Boolean(err && (String(err.code || '') === '23505' || /duplicate|unique/i.test(String(err.message || ''))));

  const tryInsertConversation = async (modeType: 'report_followup' | 'reading') => {
    const insertPayload: Record<string, unknown> = {
      user_id: req.appUser.id,
      profile_id: order!.profile_id,
      linked_report_id: order!.id,
      title,
      mode_type: modeType,
      pillar: resolvedPillar,
      use_full_profile_memory: true,
      total_word_count: countWords(order!.report_summary_capsule || order!.final_markdown || ''),
      ...(resolvedCompanionSlug ? { companion_slug: resolvedCompanionSlug } : {}),
      ...(resolvedCompanionPersona ? { companion_persona_json: resolvedCompanionPersona } : {}),
    };

    const primary = await supabaseAdmin
      .from('conversations')
      .insert(insertPayload)
      .select('id, title, pillar, companion_slug, linked_report_id, profile_id, mode_type, created_at')
      .single();

    if (!primary.error || isUniqueConflict(primary.error)) {
      return primary;
    }

    const legacyRes = await supabaseAdmin
      .from('conversations')
      .insert({
        user_id: req.appUser.id,
        profile_id: order!.profile_id,
        linked_report_id: order!.id,
        title,
        mode_type: modeType,
        use_full_profile_memory: true,
        total_word_count: countWords(order!.report_summary_capsule || order!.final_markdown || ''),
      })
      .select('id, title, linked_report_id, profile_id, mode_type, created_at')
      .single();
    return legacyRes as typeof primary;
  };

  let createdRes = await tryInsertConversation('report_followup');

  if (isUniqueConflict(createdRes.error)) {
    // Primary linked conversation won a race (worker or duplicate click)
    if (!body.forceNew && !isSecondaryConsultantOverride) {
      const winnerRes = await supabaseAdmin
        .from('conversations')
        .select('id, title, pillar, companion_slug, linked_report_id, profile_id, mode_type, created_at, updated_at')
        .eq('user_id', req.appUser.id)
        .eq('linked_report_id', order.id)
        .eq('mode_type', 'report_followup')
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (!winnerRes.error && winnerRes.data) {
        if (!order.linked_conversation_id) {
          await supabaseAdmin
            .from('report_orders')
            .update({ linked_conversation_id: winnerRes.data.id })
            .eq('id', order.id)
            .is('linked_conversation_id', null);
        }
        res.status(200).json({
          conversation: winnerRes.data,
          reused: true,
        });
        return;
      }
    } else {
      // Secondary/forceNew thread stays linked to the report while preserving the unique primary report_followup constraint
      createdRes = await tryInsertConversation('reading');
    }
  }

  if (createdRes.error || !createdRes.data) {
    res.status(500).json({ error: 'Failed to start follow-up chat for this report.' });
    return;
  }

  const seedContent = order.report_summary_capsule?.trim()
    ? `I have your **${reportTitle} (${modeLabel})** for **${profileName}** loaded into our consultation context.\n\n**Key Summary**\n${order.report_summary_capsule.trim()}\n\nWhat would you like to explore first — a specific timing window, a chart driver, or a practical next step?`
    : `Your **${reportTitle} (${modeLabel})** for **${profileName}** is loaded into our consultation context. What would you like to unpack first?`;

  await supabaseAdmin.from('messages').insert({
    conversation_id: createdRes.data.id,
    role: 'assistant',
    content: seedContent,
    word_count: countWords(seedContent),
    expert_used: resolvedExpertSlug,
    mode_used: 'general',
    output_format_used: 'detailed',
    language_used: req.appUser.default_language || 'English',
  });

  if (!order.linked_conversation_id && !isSecondaryConsultantOverride) {
    await supabaseAdmin
      .from('report_orders')
      .update({ linked_conversation_id: createdRes.data.id })
      .eq('id', order.id)
      .is('linked_conversation_id', null);
  }

  await recordInstantClarityFunnelEvent({
    userId: req.appUser.id,
    eventName: 'followup_chat_started',
    sessionId: typeof body.sessionId === 'string' ? body.sessionId : null,
    topicSlug,
    productSlug: (catalogItem as { slug?: string } | null)?.slug || null,
    stepName: 'followup_chat',
    metadata: {
      reused: false,
      pillar: resolvedPillar,
      astrology_mode: order.astrology_mode === 'western' ? 'western' : 'vedic',
    },
  });

  res.status(201).json({
    conversation: createdRes.data,
    reused: false,
  });
});

export default router;
