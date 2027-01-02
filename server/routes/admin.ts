import {
  createOpenRouterCompletion,
  getConsultationModelAsync,
  isOpenRouterConfiguredAsync,
  testOpenRouterConnection,
  testOpenRouterModel,
} from '../services/openrouter';
import crypto from 'crypto';
import { Router } from 'express';
import { normalizeChatBillingWeights } from '../../lib/chatBilling';
import { unitsToUsd, formatFixedUsd } from '../../lib/currency';
import {
  buildManualTopupDescription,
  classifyLedgerRevenueBucket,
  formatLedgerTxLabel,
  isPaymentOrderSandbox,
  isAdminCreditClassification,
  isManualPaymentMethod,
} from '../../lib/ledgerClassification';
import { emitLifecycleEvent } from '../services/notifications';
import { getSupabaseAdmin, isSupabaseServerConfigured } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import {
  isPrimaryAdminEmail,
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth';
import { invalidateInstantClarityCatalogCache } from './instantClarity';
import { extractInstantClarityProductFields } from './adminInstantClarity';
import {
  APP_JSON_SCHEMA_VERSION,
  normalizeAppIntelligenceConfig,
  type AppIntelligenceConfig,
  type CosmicAppExportBundle,
  type CosmicAppExportItem,
} from '../../lib/appIntelligenceTypes';
import { normalizeExperienceAppearance } from '../../lib/experienceTheme';
import {
  clearAppInspectorTraces,
  getAppInspectorTraces,
} from '../services/vedicExperienceGateway';
import {
  getActiveAstrologyProviderSync,
  getAstrologyProviderCatalogEntry,
  isAstrologyProviderEnvConfigured,
  listAstrologyProviderStatuses,
} from '../services/astrologyProviders/registry';
import { isFreeAstroApiConfigured } from '../services/astrologyProviders/freeAstroApiAdapter';
import {
  acquireV2DiagnosticRunLock,
  releaseV2DiagnosticRunLock,
  renewV2DiagnosticRunLock,
} from '../services/astrologyProviders/freeAstroApiRateLimiter';
import { runFreeAstroApiPocBenchmark } from '../services/freeAstroApiPocRunner';
import { checkRateLimit, computeChartFingerprint } from '../services/abuseGuard';
import { dispatchPreparationQueueWakeupNonBlocking } from '../lib/prepQueueDispatch';
import { invalidateProfileChartIntelligenceCache } from '../services/chartIntelligence';
import {
  acquireV2NatalBundle,
  BirthInstantTimezoneError,
  BirthInstantValidationError,
  buildCanonicalStrengthDiagnosticSummary,
  buildCanonicalStrengthExpandedBundle,
  buildCanonicalStrengthStandaloneAuditSnapshot,
  buildLayerBMasterChartRecord,
  buildLegacyVsV2ComparisonReport,
  compileV2FoundationalChart,
  deleteAstroWayBatchSession,
  executeAstroWayBatchedBundle,
  generateSessionId,
  getAstroWayApiKey,
  getAstroWayApiSecretStatus,
  getFreeAstroApiKey,
  getFreeAstroApiSecretStatus,
  listResumableAstroWaySessions,
  loadAstroWayBatchSession,
  prepareLayerCAnalyticalInput,
  readRuntimeHeapBytes,
  reconstructAstroWayLayerAFromSession,
  redactSecretsDeep,
  resolveCanonicalBirthInstant,
  saveAstroWayBatchSession,
  summarizeRuntimeHeapTelemetry,
  type BirthTimePrecision,
  type DstFoldDisambiguation,
  type LayerARawProviderRecord,
  type LayerBMasterChartRecord,
  type V2DiagnosticProviderId,
} from '../services/v2Engine';
import {
  analyzeK01ToK07RepresentationEfficiency,
  buildAnalyticalKernelK03K04Bundle,
  buildFocusedK01ToK07ConsumptionView,
  evaluateK05ToK07FromK04Bundle,
  evaluateQ01FromK07Bundle,
  evaluateQ02ExperimentalPolicy,
  evaluateQ02ExperimentalSensitivityDisclosure,
  evaluateQ02FromQ01AndK07,
  evaluateQ02IntrinsicDimensions,
  evaluateQ02Phase2RelationalAndModification,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  evaluateQ07Q08CombinedPackage,
  evaluateDev07K08K09Pipeline,
  DEV07_PRODUCT_BRIDGE_IDS,
  executeQ03Pipeline,
  executeQ04Pipeline,
  exportRuleRegistrySnapshot,
  getK07ReconciliationRegistrySnapshot,
  Q02_DIMENSION_IDS,
  Q03_DIMENSION_IDS,
  Q04_DIMENSION_IDS,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  Q07_Q08_DOWNSTREAM_CONSUMER_IDS,
  resolveQ07Q08DownstreamConsumerView,
  validateQ03PipelineInputs,
  validateQ04PipelineInputs,
  validateQ05Q06PipelineInputs,
  validateQ07Q08PipelineInputs,
  type Q02DimensionId,
  type Q02ExperimentalPolicyInput,
  type Q03DimensionId,
  type Q03ExperimentalAhiModelRequest,
  type Q04DimensionId,
  type Q04ExperimentalPaiModelRequest,
  type Q04PlanetarySubject,
  type Q05Q06ExperimentalPolicyRequest,
  type Q08BirthDataIntegrityMetadata,
} from '../services/analyticalKernel';
import { sendClientInviteEmail, sendSupportReplyEmail } from '../services/email';
import {
  ALL_DEFAULT_PROMPTS,
  CORE_COUNCIL_CONSTITUTION,
  LEGACY_VEDIC_SUBSYSTEM_SLUGS,
  getFormulaCartridgesCached,
  getPriorityRulesCached,
  invalidatePromptCache,
} from '../services/promptDefaults';
import {
  DEFAULT_COUNCIL_EXPERT_SLUG,
  normalizeCouncilSlug,
} from '../../lib/vedicTypes';
import {
  ALL_GUIDE_CATALOG_META,
  DEFAULT_CLARITY_HELPER_SYSTEM_PROMPT,
  DEFAULT_COMPANION_ARCHETYPES,
  DEFAULT_COMPANION_CHART_PRESENCE_PROMPT,
  DEFAULT_COMPANION_CONSTITUTION,
  DEFAULT_COMPANION_MATCHER_INSTRUCTIONS,
  DEFAULT_COMPANION_REALISM_BASELINE,
  DEFAULT_CORE_COUNCIL_CONSTITUTION,
  DEFAULT_FORMAT_CONTRACTS,
  DEFAULT_INSIGHTS_INVESTIGATION_SYSTEM_PROMPT,
  DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT,
  DEFAULT_INSIGHTS_UNDERSTANDING_SYSTEM_PROMPT,
  DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT,
  DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT,
  DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT,
  DEFAULT_VEDIC_ANTI_CLICHE_RULES,
  DEFAULT_VEDIC_TIER1_REASONING_LAWS,
  WESTERN_ANTI_CLICHE_RULES,
  WESTERN_CORE_COUNCIL_CONSTITUTION,
  WESTERN_FORMAT_CONTRACTS,
  WESTERN_TIER1_REASONING_LAWS,
  GUIDE_SLUGS,
  buildCustomGuideCatalogMeta,
  getGuideCatalogMeta,
  isRetiredOpenRouterModel,
  isValidCustomGuideSlug,
  isValidGuideSlug,
  normalizeChatStyle,
  type AnyGuideCatalogMeta,
  type GuideSlug,
} from '../services/enginePromptDefaults';
import {
  COMPANION_MONOGRAM_PALETTES,
  COMPANION_PORTRAIT_GALLERY,
  DEFAULT_COMPANION_PRESETS,
  deleteAdminCompanion,
  getAdminCompanionsList,
  invalidateCompanionsCache,
  isCompanionsTableReady,
  reorderAdminCompanions,
  resetAdminCompanionToDefault,
  upsertAdminCompanion,
} from '../services/companionPresets';
import { ASTRA_MOON_BENCHMARK_SLUG } from '../services/astraMoonBenchmark';
import {
  compileCompanionCapsule,
  discardCompanionDraft,
  executeAdminCompanionTestTurn,
  exportBulkCompanionsBundle,
  exportGlobalCompanionBundle,
  exportSingleCompanionBundle,
  getBlankV2Templates,
  getCompanionSpecializations,
  getCompanionV2EditorState,
  getFormulaCartridgesCatalogSummary,
  getMigration022Status,
  importBulkCompanionsBundle,
  importGlobalCompanionBundle,
  importSingleCompanionBundle,
  listCompanionVersions,
  publishCompanionDraft,
  rollbackCompanionToVersion,
  saveCompanionDraft,
  saveCompanionSpecializations,
  toAdminCompanionRosterSummary,
} from '../services/companionV2Service';
import { stripUnsafeJsonKeys } from '../../lib/companionV2Schema';
import {
  appendMethodologySnapshot,
  BIRTH_CHART_METHODOLOGY_PROMPT_KEYS,
  BUILTIN_MODEL_SUGGESTIONS,
  buildBirthChartMethodologyExportBundle,
  createMethodologySnapshotEntry,
  DEFAULT_BIRTH_CHART_CONVERSION_CONFIG,
  DEFAULT_CHART_ACTIVATION_CREDITS,
  DEFAULT_CONVERSATIONAL_RULES,
  DEFAULT_DEEPER_ANALYSIS_RULES,
  DEFAULT_FOLLOWUPS_RULES,
  DEFAULT_MAX_PROFILES_PER_ACCOUNT,
  DEFAULT_MINI_APPS_CONFIG,
  DEFAULT_SUGGESTIONS_CONFIG,
  didBirthChartMethodologyChange,
  ENGINE_PROMPT_OVERRIDE_MAX_CHARS,
  encryptSecret,
  getAiSettings,
  getBirthChartConversionConfig,
  getBirthChartMethodologyVersions,
  getChatbotConfig,
  getEnginePromptDefaultsBundle,
  getEnginePromptOverrides,
  getMiniAppsConfig,
  getPerGuideChatbotConfig,
  getPlaybookOverrides,
  getPricingConfig,
  getPromptRecipes,
  getResolvedGuideConfig,
  getResolvedOpenRouterRuntime,
  getSuggestionsConfig,
  invalidateAllPlatformCaches,
  invalidateRecipesCache,
  sanitizeBirthChartConversionConfig,
  saveBirthChartMethodologyVersions,
  savePlatformSetting,
  validateAndNormalizeMethodologyImportBundle,
  validateBirthChartModelSelections,
  evaluateAdaptiveCiReadiness,
  fetchSystemPromptMetaMapForSlugs,
  sanitizeAdaptiveCiCartridgeEntry,
  sanitizeAdaptiveCiConfig,
  type AdaptiveCiCartridgeEntry,
  type AdaptiveCiConfig,
  type BirthChartConversionConfig,
  type BirthChartMethodologyPromptKey,
  type BirthChartMethodologyVersionSnapshot,
  type EnginePromptOverrides,
  type GuideChatbotOverride,
  type MiniAppOverrideConfig,
  type MiniAppsGovernanceConfig,
  type ModularRuleBlock,
  type PerGuideChatbotConfigMap,
  type PlaybookOverrideEntry,
  type PlaybookOverridesMap,
  type PromptRecipeStep,
} from '../services/platformSettings';
import {
  buildChatbotStudioExportBundle,
  CHATBOT_STUDIO_EXPORT_SCOPES,
  CHATBOT_STUDIO_IMPORT_SCOPES,
  planChatbotStudioImport,
  type ChatbotStudioImportScope,
  type ChatbotStudioIoScope,
  type GuideSystemPromptSnapshot,
} from '../services/chatbotStudioBundle';
import {
  classifyAdaptiveCiRouting,
  type AdaptiveCiHistoryTurn,
} from '../services/intentRouter';
import {
  compileBirthChart,
  compileBirthChartLocalDeterministicFallback,
  enrichCompiledChart,
  type CompiledChartData,
} from '../services/chartCompiler';
import type { LifeContextData } from '../services/lifeContextGuard';
import {
  runInsightsDryRunComparison,
  type InsightsDryRunVariantSpec,
} from '../services/natalDossier';
import {
  CANONICAL_PLAYBOOKS,
  getPlaybooksCatalogSummary,
} from '../services/canonicalPlaybooks';
import {
  createDynamicCategory,
  createDynamicMiniApp,
  deleteDynamicCategory,
  deleteDynamicMiniApp,
  getDynamicMiniAppsAdminCatalog,
  invalidateMiniAppsRegistryCache,
  reorderDynamicCategories,
  reorderDynamicMiniApps,
  syncMiniAppsConfigOverridesToRegistry,
  updateDynamicCategory,
  updateDynamicMiniApp,
  type MiniAppMutationPayload,
} from '../services/miniAppsRegistry';
import { clearMiniAppsMemoryCache } from './apps';
import { ensureReportCatalogSeeded } from '../services/reportDefaults';
import { isSanityConfigured } from '../../lib/sanity';
import {
  PIPELINE_LOGS_MAX_ROWS,
  PIPELINE_LOGS_RETENTION_DAYS,
  clearChatbotPipelineLogs,
  getChatbotPipelineLogs,
  getConsultationInspectorLog,
  getConsultationInspectorLogById,
  isPipelineLogsTableReady,
  pruneChatbotPipelineLogs,
} from '../services/pipelineLogger';
import {
  buildProfilePiiContextFromRecord,
  buildUnavailableInspectorTrace,
} from '../services/consultationInspector';
import {
  scrubOperationalSecretsFromString,
  type ConsultationInspectorTrace,
} from '../../lib/consultationInspectorTypes';
import adminKnowledgeRouter from './adminKnowledge';
import adminLifePortraitRouter from './adminLifePortrait';
import adminWorkingNotesRouter from './adminWorkingNotes';

const router = Router();

// All routes in /api/admin require authenticated admin privileges
router.use(requireAuth, requireAdmin);
router.use('/knowledge', adminKnowledgeRouter);
router.use('/life-portrait', adminLifePortraitRouter);
router.use('/working-notes', adminWorkingNotesRouter);

let defaultPromptsSeeded = false;

function isMissingColumnError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  return (
    err.code === '42703' ||
    err.code === 'PGRST204' ||
    msg.includes('column') ||
    msg.includes('schema cache')
  );
}

async function ensureDefaultPromptsSeeded(): Promise<void> {
  if (defaultPromptsSeeded) return;
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return;

  try {
    const { data: existing } = await supabaseAdmin
      .from('system_prompts')
      .select('slug');

    const existingSlugs = new Set(
      (existing || []).map((r) => String(r.slug || '').trim().toLowerCase())
    );
    const missing = ALL_DEFAULT_PROMPTS.filter(
      (p) => !existingSlugs.has(p.slug.trim().toLowerCase())
    );

    if (missing.length > 0) {
      const insertBatch = async (
        items: typeof missing,
        overrideCategory?: string
      ) => {
        const extRes = await supabaseAdmin
          .from('system_prompts')
          .insert(
            items.map((p) => ({
              slug: p.slug,
              category: overrideCategory || p.category,
              display_name: p.display_name,
              subtitle: p.subtitle,
              description: p.description ?? null,
              tags: Array.isArray(p.tags) ? p.tags : [],
              sort_order: typeof p.sort_order === 'number' ? p.sort_order : 100,
              prompt_body: p.prompt_body,
              version: 1,
              previous_versions: [],
              is_active: true,
            }))
          )
          .select('id, slug');

        if (!extRes.error) return extRes;

        if (isMissingColumnError(extRes.error)) {
          const withSubRes = await supabaseAdmin
            .from('system_prompts')
            .insert(
              items.map((p) => ({
                slug: p.slug,
                category: overrideCategory || p.category,
                display_name: p.display_name,
                subtitle: p.subtitle,
                prompt_body: p.prompt_body,
                version: 1,
                previous_versions: [],
                is_active: true,
              }))
            )
            .select('id, slug');

          if (!withSubRes.error) return withSubRes;

          if (isMissingColumnError(withSubRes.error)) {
            return supabaseAdmin
              .from('system_prompts')
              .insert(
                items.map((p) => ({
                  slug: p.slug,
                  category: overrideCategory || p.category,
                  display_name: p.display_name,
                  prompt_body: p.prompt_body,
                  version: 1,
                  previous_versions: [],
                  is_active: true,
                }))
              )
              .select('id, slug');
          }
          return withSubRes;
        }

        return extRes;
      };

      const fullAttempt = await insertBatch(missing);
      if (fullAttempt.error && isCategoryCheckConstraintError(fullAttempt.error)) {
        const standardMissing = missing.filter(
          (p) => !FALLBACK_OVERRIDE_CATEGORIES.has(p.category)
        );
        const overrideMissing = missing.filter((p) =>
          FALLBACK_OVERRIDE_CATEGORIES.has(p.category)
        );

        if (standardMissing.length > 0) {
          await insertBatch(standardMissing);
        }

        if (overrideMissing.length > 0) {
          const fallbackInsert = await insertBatch(overrideMissing, 'system');
          if (!fallbackInsert.error && Array.isArray(fallbackInsert.data)) {
            const catBySlug = new Map(
              overrideMissing.map((p) => [p.slug.toLowerCase(), p.category])
            );
            const currentOverrides = await readPromptCategoryOverrides(supabaseAdmin);
            let changed = false;
            for (const row of fallbackInsert.data as Array<{ id: string; slug: string }>) {
              const targetCat = catBySlug.get(String(row.slug || '').toLowerCase());
              if (targetCat) {
                currentOverrides[row.id] = targetCat;
                promptCategoryOverridesMemory.set(row.id, targetCat);
                changed = true;
              }
            }
            if (changed) {
              try {
                await supabaseAdmin.from('platform_settings').upsert(
                  {
                    key: PROMPT_CATEGORY_OVERRIDES_KEY,
                    value_json: currentOverrides,
                    updated_at: new Date().toISOString(),
                  },
                  { onConflict: 'key' }
                );
              } catch {
                // In-memory map preserves state
              }
            }
          }
        }
      }
      invalidatePromptCache();
    }
    defaultPromptsSeeded = true;
  } catch (err) {
    logger.warn('[admin] Prompt seed warning', { error: err });
  }
}

// 1. Platform Overview Analytics
router.get('/overview', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const [
    { count: totalUsers },
    { count: totalProfiles },
    { count: activatedProfiles },
    { count: totalConversations },
    { count: totalMessages },
    { count: totalOrders },
    { data: creditSums },
    { data: succeededPayments },
  ] = await Promise.all([
    supabaseAdmin.from('users').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true }),
    supabaseAdmin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('is_activated', true),
    supabaseAdmin.from('conversations').select('id', { count: 'exact', head: true }),
    supabaseAdmin
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'user'),
    supabaseAdmin.from('report_orders').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('users').select('credits_balance, tier'),
    supabaseAdmin
      .from('payment_orders')
      .select('amount_paid, currency, status, refunded_amount_minor, metadata')
      .in('status', ['succeeded', 'partially_refunded']),
  ]);

  const totalCreditsCirculating = (creditSums || []).reduce(
    (sum, u) => sum + (Number(u.credits_balance) || 0),
    0
  );

  const tierBreakdown = (creditSums || []).reduce(
    (acc, u) => {
      const t = u.tier || 'personal';
      acc[t] = (acc[t] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  let sandboxTestOrdersCount = 0;
  const revenueByCurrency = (succeededPayments || []).reduce(
    (acc, p) => {
      const row = p as {
        amount_paid?: number | null;
        currency?: string | null;
        status?: string | null;
        refunded_amount_minor?: number | null;
        metadata?: Record<string, unknown> | null;
      };
      if (isPaymentOrderSandbox(row.metadata)) {
        sandboxTestOrdersCount += 1;
        return acc;
      }
      const curr = row.currency || 'USD';
      const gross = Number(row.amount_paid || 0);
      const refunded =
        row.status === 'partially_refunded'
          ? Math.max(0, Number(row.refunded_amount_minor || 0) / 100)
          : 0;
      const net = Math.max(0, gross - refunded);
      acc[curr] = Number(((acc[curr] || 0) + net).toFixed(2));
      return acc;
    },
    {} as Record<string, number>
  );

  const hasPublicUrl = Boolean(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL);
  const hasPublicAnon = Boolean(process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY);

  const [runtime, openTicketsRes, appRunsTotalRes, appRunsCachedRes] = await Promise.all([
    getResolvedOpenRouterRuntime(),
    supabaseAdmin
      .from('support_tickets')
      .select('id', { count: 'exact', head: true })
      .neq('status', 'resolved')
      .then((r) => (r.error ? { count: 0 } : r)),
    supabaseAdmin
      .from('app_usage_logs')
      .select('id', { count: 'exact', head: true })
      .then((r) => (r.error ? { count: 0 } : r)),
    supabaseAdmin
      .from('app_usage_logs')
      .select('id', { count: 'exact', head: true })
      .eq('cache_hit', true)
      .then((r) => (r.error ? { count: 0 } : r)),
  ]);

  const totalAppRuns = appRunsTotalRes.count || 0;
  const appCacheHits = appRunsCachedRes.count || 0;
  const appCacheHitRate =
    totalAppRuns > 0 ? Math.round((appCacheHits / totalAppRuns) * 100) : 0;

  res.json({
    metrics: {
      totalUsers: totalUsers || 0,
      totalProfiles: totalProfiles || 0,
      activatedProfiles: activatedProfiles || 0,
      totalConversations: totalConversations || 0,
      totalQuestionsAsked: totalMessages || 0,
      totalReportOrders: totalOrders || 0,
      totalCreditsCirculating,
      openSupportTickets: openTicketsRes.count || 0,
      totalAppRuns,
      appCacheHits,
      appCacheHitRate,
      tierBreakdown,
      revenueByCurrency,
      sandboxTestOrdersCount,
    },
    aiRuntime: {
      consultationModel: runtime.consultationModel,
      utilityModel: runtime.utilityModel,
      jevClassifierEnabled: runtime.jevClassifierEnabled,
      jevModel: runtime.jevModel,
      pipelineLoggingEnabled: runtime.pipelineLoggingEnabled,
      keySource: runtime.keySource,
      maskedKey: runtime.maskedKey,
    },
    integrations: {
      supabaseServer: isSupabaseServerConfigured(),
      supabaseClient: hasPublicUrl && hasPublicAnon,
      openrouter: Boolean(runtime.apiKey),
      freeAstrologyApi: isAstrologyProviderEnvConfigured('freeastrologyapi'),
      freeAstroApi: isAstrologyProviderEnvConfigured('freeastroapi'),
      astrowayApi: isAstrologyProviderEnvConfigured('astroway'),
      activeAstrologyProvider: getActiveAstrologyProviderSync(),
      dodoPayments: Boolean(process.env.DODO_API_KEY),
      resend: Boolean(process.env.RESEND_API_KEY),
      sanityBlog: isSanityConfigured(),
    },
  });
});

// 2. Users Directory with Profile, Question & Anti-Abuse Cluster Counts
router.get('/users', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  let query = supabaseAdmin
    .from('users')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (search) {
    query = query.or(`email.ilike.%${search}%,full_name.ilike.%${search}%`);
  }

  const { data: users, error } = await query;
  if (error) {
    res.status(500).json({ error: 'Failed to fetch user directory' });
    return;
  }

  const userIds = (users || []).map((u) => u.id);
  const [profileRes, convoRes, ipUsersRes, fpRes] = await Promise.all([
    userIds.length > 0
      ? supabaseAdmin
          .from('profiles')
          .select('user_id, is_activated, chart_fingerprint')
          .in('user_id', userIds)
      : Promise.resolve({ data: [], error: null }),
    userIds.length > 0
      ? supabaseAdmin.from('conversations').select('user_id, total_word_count').in('user_id', userIds)
      : Promise.resolve({ data: [], error: null }),
    supabaseAdmin.from('users').select('id, signup_ip_hash, last_ip_hash').limit(1000),
    supabaseAdmin
      .from('profiles')
      .select('user_id, chart_fingerprint')
      .not('chart_fingerprint', 'is', null)
      .limit(2000),
  ]);

  let profileRows = profileRes.data as Array<{
    user_id: string;
    is_activated: boolean;
    chart_fingerprint?: string | null;
  }> | null;
  if (profileRes.error && userIds.length > 0) {
    const fallbackProf = await supabaseAdmin
      .from('profiles')
      .select('user_id, is_activated')
      .in('user_id', userIds);
    profileRows = fallbackProf.data || [];
  }

  const convoRows = convoRes.data || [];

  const profileCounts = new Map<string, { total: number; activated: number }>();
  for (const p of profileRows || []) {
    const curr = profileCounts.get(p.user_id) || { total: 0, activated: 0 };
    curr.total += 1;
    if (p.is_activated) curr.activated += 1;
    profileCounts.set(p.user_id, curr);
  }

  const convoCounts = new Map<string, number>();
  for (const c of convoRows) {
    convoCounts.set(c.user_id, (convoCounts.get(c.user_id) || 0) + 1);
  }

  // Compute IP-cluster sizes across accounts without exposing raw hashes/IPs
  const ipHashUsers = new Map<string, Set<string>>();
  if (!ipUsersRes.error && Array.isArray(ipUsersRes.data)) {
    for (const row of ipUsersRes.data as Array<{
      id: string;
      signup_ip_hash?: string | null;
      last_ip_hash?: string | null;
    }>) {
      if (row.signup_ip_hash) {
        const set = ipHashUsers.get(row.signup_ip_hash) || new Set<string>();
        set.add(row.id);
        ipHashUsers.set(row.signup_ip_hash, set);
      }
      if (row.last_ip_hash) {
        const set = ipHashUsers.get(row.last_ip_hash) || new Set<string>();
        set.add(row.id);
        ipHashUsers.set(row.last_ip_hash, set);
      }
    }
  }

  // Compute cross-account fuzzy chart fingerprint collisions
  const fpUsers = new Map<string, Set<string>>();
  if (!fpRes.error && Array.isArray(fpRes.data)) {
    for (const row of fpRes.data as Array<{
      user_id: string;
      chart_fingerprint?: string | null;
    }>) {
      if (row.chart_fingerprint) {
        const set = fpUsers.get(row.chart_fingerprint) || new Set<string>();
        set.add(row.user_id);
        fpUsers.set(row.chart_fingerprint, set);
      }
    }
  }

  const duplicateChartCounts = new Map<string, number>();
  for (const p of profileRows || []) {
    if (p.chart_fingerprint) {
      const owners = fpUsers.get(p.chart_fingerprint);
      if (owners && owners.size > 1) {
        duplicateChartCounts.set(p.user_id, (duplicateChartCounts.get(p.user_id) || 0) + 1);
      }
    }
  }

  const enriched = (users || []).map((u) => {
    const signupHash = (u as { signup_ip_hash?: string | null }).signup_ip_hash || null;
    const lastHash = (u as { last_ip_hash?: string | null }).last_ip_hash || null;
    const signupCluster = signupHash ? ipHashUsers.get(signupHash)?.size || 1 : 0;
    const lastCluster = lastHash ? ipHashUsers.get(lastHash)?.size || 1 : 0;

    let ipClusterSize = Math.max(signupCluster, lastCluster);
    let ipClusterId: string | null = null;
    if (signupCluster >= lastCluster && signupHash) {
      ipClusterId = signupHash.slice(0, 6);
    } else if (lastHash) {
      ipClusterId = lastHash.slice(0, 6);
    }
    if (ipClusterSize < 2) {
      ipClusterSize = signupHash || lastHash ? 1 : 0;
    }

    const safeUser = { ...u } as Record<string, unknown>;
    delete safeUser.signup_ip_hash;
    delete safeUser.last_ip_hash;

    return {
      ...safeUser,
      profile_count: profileCounts.get(u.id)?.total || 0,
      activated_profile_count: profileCounts.get(u.id)?.activated || 0,
      conversation_count: convoCounts.get(u.id) || 0,
      ip_cluster_size: ipClusterSize,
      ip_cluster_id: ipClusterId,
      duplicate_chart_count: duplicateChartCounts.get(u.id) || 0,
    };
  });

  res.json({ users: enriched });
});

// 2B. Per-User Economics Detail (User Credits vs AI Tokens & Provider Cost — Admin-only)
const UUID_PARAM_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type CreditModuleLabel =
  | 'Astrologer / Council'
  | 'Companion'
  | 'Reports'
  | 'Apps'
  | 'Life Portrait'
  | 'Profiles'
  | 'Other';

function inferCreditModule(txType: string, description: string | null): CreditModuleLabel {
  const t = (txType || '').toLowerCase();
  const d = (description || '').toLowerCase();
  if (t === 'life_portrait_unlock' || d.includes('life portrait')) return 'Life Portrait';
  if (t === 'report_order' || d.includes('report')) return 'Reports';
  if (t === 'profile_activation' || d.includes('profile activation')) return 'Profiles';
  if (d.includes('mini-app') || d.includes('mini app') || d.includes('app run') || d.includes('app:')) {
    return 'Apps';
  }
  if (d.includes('companion')) return 'Companion';
  if (t === 'chat_usage' || d.includes('chat') || d.includes('consultation') || d.includes('astrologer')) {
    return 'Astrologer / Council';
  }
  return 'Other';
}

function parseFiniteNum(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function extractPipelineTelemetry(row: Record<string, unknown>) {
  const s3 =
    row.stage3_json && typeof row.stage3_json === 'object'
      ? (row.stage3_json as Record<string, unknown>)
      : {};
  const s4 =
    row.stage4_json && typeof row.stage4_json === 'object'
      ? (row.stage4_json as Record<string, unknown>)
      : {};
  const trace =
    s4.inspector_trace && typeof s4.inspector_trace === 'object'
      ? (s4.inspector_trace as Record<string, unknown>)
      : {};
  const traceTele =
    trace.telemetry && typeof trace.telemetry === 'object'
      ? (trace.telemetry as Record<string, unknown>)
      : {};
  const traceModelSel =
    trace.modelSelection && typeof trace.modelSelection === 'object'
      ? (trace.modelSelection as Record<string, unknown>)
      : {};

  const tokensIn =
    parseFiniteNum(s3.tokens_in) ??
    parseFiniteNum(s3.tokensIn) ??
    parseFiniteNum(traceTele.tokensIn) ??
    0;
  const tokensOut =
    parseFiniteNum(s3.tokens_out) ??
    parseFiniteNum(s3.tokensOut) ??
    parseFiniteNum(traceTele.tokensOut) ??
    0;
  const reasoningTokens =
    parseFiniteNum(s3.reasoning_tokens) ??
    parseFiniteNum(s3.reasoningTokens) ??
    parseFiniteNum(traceTele.reasoningTokens) ??
    null;

  // Distinguish actual reported provider cost vs estimated vs unavailable
  const reportedCost =
    parseFiniteNum(s3.actual_cost_usd) ??
    parseFiniteNum(s3.actualCostUsd) ??
    parseFiniteNum(s3.cost_usd) ??
    parseFiniteNum(s3.costUsd) ??
    parseFiniteNum(traceTele.actualCostUsd) ??
    parseFiniteNum(traceTele.costUsd) ??
    null;
  const estimatedCost =
    reportedCost === null
      ? parseFiniteNum(s3.estimated_cost_usd) ??
        parseFiniteNum(s3.estimatedCostUsd) ??
        parseFiniteNum(traceTele.estimatedCostUsd) ??
        null
      : null;

  const model =
    (typeof s3.model_id === 'string' && s3.model_id.trim()) ||
    (typeof s3.model === 'string' && s3.model.trim()) ||
    (typeof s3.modelUsed === 'string' && s3.modelUsed.trim()) ||
    (typeof traceModelSel.activeModelUsed === 'string' && traceModelSel.activeModelUsed.trim()) ||
    (typeof traceModelSel.consultationModel === 'string' && traceModelSel.consultationModel.trim()) ||
    null;

  const rawPillar =
    (typeof row.pillar === 'string' && row.pillar.trim().toLowerCase()) ||
    (typeof s3.pillar === 'string' && s3.pillar.trim().toLowerCase()) ||
    '';
  const moduleLabel =
    rawPillar === 'companion'
      ? 'Companion'
      : rawPillar === 'clarity'
      ? 'Clarity'
      : 'Astrologer / Council';

  return {
    tokens_in: Math.max(0, Math.round(tokensIn)),
    tokens_out: Math.max(0, Math.round(tokensOut)),
    reasoning_tokens: reasoningTokens !== null ? Math.max(0, Math.round(reasoningTokens)) : null,
    reported_cost_usd: reportedCost !== null && reportedCost >= 0 ? reportedCost : null,
    estimated_cost_usd: estimatedCost !== null && estimatedCost >= 0 ? estimatedCost : null,
    cost_status:
      reportedCost !== null && reportedCost >= 0
        ? ('reported' as const)
        : estimatedCost !== null && estimatedCost >= 0
        ? ('estimated' as const)
        : ('unavailable' as const),
    model,
    module: moduleLabel,
  };
}

router.get('/users/:id/economics', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const targetUserId = String(req.params.id || '').trim();
  if (!UUID_PARAM_RE.test(targetUserId)) {
    res.status(400).json({ error: 'Invalid user ID' });
    return;
  }

  const rawLimit = Number(req.query.limit);
  const rawOffset = Number(req.query.offset);
  const limit = Number.isFinite(rawLimit) ? Math.max(5, Math.min(100, Math.round(rawLimit))) : 30;
  const offset = Number.isFinite(rawOffset) ? Math.max(0, Math.round(rawOffset)) : 0;

  // 1. Account summary (explicit narrow column list — never select('*'))
  const { data: userRow, error: userErr } = await supabaseAdmin
    .from('users')
    .select(
      'id, email, full_name, tier, credits_balance, account_status, is_admin, currency_pref, location_country, location_city, created_at, last_active_at'
    )
    .eq('id', targetUserId)
    .maybeSingle();

  if (userErr) {
    res.status(500).json({ error: 'Failed to load user record' });
    return;
  }
  if (!userRow) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  // 2. Fetch parallel lightweight summaries & paginated history rows
  const [
    profilesAllRes,
    convosRes,
    reportsRes,
    paymentsRes,
    creditSummaryRes,
    creditPageRes,
  ] = await Promise.all([
    supabaseAdmin
      .from('profiles')
      .select('id, is_activated')
      .eq('user_id', targetUserId)
      .limit(500),
    supabaseAdmin
      .from('conversations')
      .select('id')
      .eq('user_id', targetUserId)
      .limit(1000),
    supabaseAdmin
      .from('report_orders')
      .select('id, report_catalog_id, credits_charged, status, progress_step, error_message, created_at, completed_at')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false })
      .limit(100),
    supabaseAdmin
      .from('payment_orders')
      .select('id, dodo_payment_id, order_type, package_slug, amount_paid, currency, credits_granted, tax_amount_minor, refunded_amount_minor, failure_reason, status, metadata, created_at')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false })
      .limit(100),
    supabaseAdmin
      .from('credit_transactions')
      .select('amount, tx_type, reference_id, description')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false })
      .limit(5000),
    supabaseAdmin
      .from('credit_transactions')
      .select('id, amount, balance_after, tx_type, reference_id, description, created_at', { count: 'exact' })
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1),
  ]);

  const profileRows = Array.isArray(profilesAllRes.data) ? profilesAllRes.data : [];
  const profileCount = profileRows.length;
  const activatedProfileCount = profileRows.filter((p) => Boolean((p as { is_activated?: boolean }).is_activated)).length;

  const convoRows = Array.isArray(convosRes.data) ? convosRes.data : [];
  const convoIds = convoRows.map((c) => String((c as { id?: string }).id || '')).filter(Boolean);

  // Aggregate User Credits Summary (strictly separate from AI Tokens & Provider Cost)
  // Phase 07: separate external payments vs complimentary credits vs refunds vs adjustments
  let creditsPurchased = 0;
  let creditsManualTopup = 0;
  let creditsComplimentary = 0;
  let creditsSpent = 0;
  let creditsRefunded = 0;
  let creditsAdminAdjustmentNet = 0;
  const spendByModuleMap = new Map<CreditModuleLabel, { spent: number; refunded: number; net_spent: number; tx_count: number }>();

  const rawAdminPaymentRows = (Array.isArray(paymentsRes.data) ? paymentsRes.data : []) as Array<
    Record<string, unknown>
  >;
  const adminSandboxRefs = new Set<string>();
  const annotatedAdminPaymentRows = rawAdminPaymentRows.map((po) => {
    const isSandbox = isPaymentOrderSandbox(
      po.metadata as Record<string, unknown> | null | undefined
    );
    if (isSandbox && typeof po.dodo_payment_id === 'string' && po.dodo_payment_id) {
      adminSandboxRefs.add(po.dodo_payment_id);
    }
    return {
      ...po,
      is_sandbox: isSandbox,
    };
  });
  const adminSandboxRefList = Array.from(adminSandboxRefs);
  const isAdminTxSandbox = (refId?: string | null, desc?: string | null): boolean => {
    const r = String(refId || '');
    const d = String(desc || '');
    if (r && adminSandboxRefs.has(r)) return true;
    if (r.startsWith('sandbox_cleanup:')) return true;
    return adminSandboxRefList.length > 0 && adminSandboxRefList.some((sr) => d.includes(sr));
  };

  const creditAllRows = Array.isArray(creditSummaryRes.data) ? creditSummaryRes.data : [];
  for (const rawTx of creditAllRows as Array<{ amount?: number; tx_type?: string; reference_id?: string | null; description?: string | null }>) {
    const amt = Number(rawTx.amount || 0);
    const txType = String(rawTx.tx_type || '');
    const bucket = classifyLedgerRevenueBucket(txType);
    const mod = inferCreditModule(txType, rawTx.description || null);
    const isSandbox = isAdminTxSandbox(rawTx.reference_id, rawTx.description);

    if (bucket === 'external_revenue') {
      if (amt > 0 && !isSandbox) {
        if (txType === 'manual_topup') {
          creditsManualTopup += amt;
        } else {
          creditsPurchased += amt;
        }
      }
    } else if (bucket === 'complimentary') {
      if (amt > 0) creditsComplimentary += amt;
    } else if (bucket === 'refund') {
      if (amt > 0) creditsRefunded += amt;
    } else if (bucket === 'adjustment') {
      if (!isSandbox) creditsAdminAdjustmentNet += amt;
    } else if (amt < 0) {
      creditsSpent += Math.abs(amt);
    }

    if (amt < 0 || txType === 'refund') {
      const entry = spendByModuleMap.get(mod) || { spent: 0, refunded: 0, net_spent: 0, tx_count: 0 };
      if (amt < 0) entry.spent += Math.abs(amt);
      if (txType === 'refund' && amt > 0) entry.refunded += amt;
      entry.net_spent = Math.max(0, entry.spent - entry.refunded);
      entry.tx_count += 1;
      spendByModuleMap.set(mod, entry);
    }
  }

  const creditsExternalPayments = creditsPurchased + creditsManualTopup;

  const creditLedgerRows = (Array.isArray(creditPageRes.data) ? creditPageRes.data : []).map((r) => {
    const tx = r as {
      id: string;
      amount: number;
      balance_after: number;
      tx_type: string;
      reference_id?: string | null;
      description?: string | null;
      created_at: string;
    };
    return {
      id: tx.id,
      created_at: tx.created_at,
      tx_type: tx.tx_type,
      customer_label: formatLedgerTxLabel(tx.tx_type, tx.description || null),
      revenue_bucket: classifyLedgerRevenueBucket(tx.tx_type),
      module: inferCreditModule(tx.tx_type, tx.description || null),
      description: tx.description || null,
      reference_id: tx.reference_id || null,
      amount: Number(tx.amount || 0),
      balance_after: Number(tx.balance_after || 0),
      is_sandbox: isAdminTxSandbox(tx.reference_id, tx.description),
    };
  });

  // 3. AI Token & Provider Cost Summary from chatbot_pipeline_logs (graceful pre-024 fallback)
  let pipelineRowsAll: Record<string, unknown>[] = [];
  let pipelinePageRows: Record<string, unknown>[] = [];
  let pipelineTotalCount = 0;
  let pipelineLogsUnavailable = false;

  try {
    const [sumRes, pageRes] = await Promise.all([
      supabaseAdmin
        .from('chatbot_pipeline_logs')
        .select('id, created_at, pillar, expert_slug, action_taken, stage3_json, stage4_json')
        .eq('user_id', targetUserId)
        .order('created_at', { ascending: false })
        .limit(1000),
      supabaseAdmin
        .from('chatbot_pipeline_logs')
        .select('id, created_at, pillar, expert_slug, mode_slug, action_taken, total_latency_ms, error_message, stage3_json, stage4_json', {
          count: 'exact',
        })
        .eq('user_id', targetUserId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1),
    ]);

    if (sumRes.error) {
      const msg = String(sumRes.error.message || '').toLowerCase();
      if (msg.includes('pillar')) {
        const [fbSum, fbPage] = await Promise.all([
          supabaseAdmin
            .from('chatbot_pipeline_logs')
            .select('id, created_at, expert_slug, action_taken, stage3_json, stage4_json')
            .eq('user_id', targetUserId)
            .order('created_at', { ascending: false })
            .limit(1000),
          supabaseAdmin
            .from('chatbot_pipeline_logs')
            .select('id, created_at, expert_slug, mode_slug, action_taken, total_latency_ms, error_message, stage3_json, stage4_json', {
              count: 'exact',
            })
            .eq('user_id', targetUserId)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1),
        ]);
        pipelineRowsAll = (fbSum.data || []) as Record<string, unknown>[];
        pipelinePageRows = (fbPage.data || []) as Record<string, unknown>[];
        pipelineTotalCount = typeof fbPage.count === 'number' ? fbPage.count : pipelineRowsAll.length;
      } else {
        pipelineLogsUnavailable = true;
      }
    } else {
      pipelineRowsAll = (sumRes.data || []) as Record<string, unknown>[];
      pipelinePageRows = (pageRes.data || []) as Record<string, unknown>[];
      pipelineTotalCount = typeof pageRes.count === 'number' ? pageRes.count : pipelineRowsAll.length;
    }
  } catch {
    pipelineLogsUnavailable = true;
  }

  // 4. Mini-app AI usage summary (graceful if table absent)
  let appUsageRows: Array<{
    id?: string;
    app_slug: string;
    cache_hit: boolean;
    tokens_in: number;
    tokens_out: number;
    model_used: string | null;
    created_at: string;
  }> = [];
  try {
    const appRes = await supabaseAdmin
      .from('app_usage_logs')
      .select('id, app_slug, cache_hit, tokens_in, tokens_out, model_used, created_at')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false })
      .limit(500);
    if (!appRes.error && Array.isArray(appRes.data)) {
      appUsageRows = appRes.data.map((r) => {
        const row = r as Record<string, unknown>;
        return {
          id: typeof row.id === 'string' ? row.id : undefined,
          app_slug: String(row.app_slug || ''),
          cache_hit: Boolean(row.cache_hit),
          tokens_in: Number(row.tokens_in || 0),
          tokens_out: Number(row.tokens_out || 0),
          model_used: typeof row.model_used === 'string' ? row.model_used : null,
          created_at: String(row.created_at || ''),
        };
      });
    }
  } catch {
    // Graceful fallback if app_usage_logs isn't migrated
  }

  // 5. Fallback cross-check on messages table (narrow cols only, NO content/followups_json)
  let messagesTokensIn = 0;
  let messagesTokensOut = 0;
  let messagesCreditsCharged = 0;
  let assistantMessageCount = 0;
  if (convoIds.length > 0) {
    const sliceIds = convoIds.slice(0, 200);
    const msgRes = await supabaseAdmin
      .from('messages')
      .select('tokens_in, tokens_out, credits_charged')
      .eq('role', 'assistant')
      .in('conversation_id', sliceIds)
      .limit(2000);
    if (!msgRes.error && Array.isArray(msgRes.data)) {
      assistantMessageCount = msgRes.data.length;
      for (const m of msgRes.data as Array<{ tokens_in?: number; tokens_out?: number; credits_charged?: number }>) {
        messagesTokensIn += Number(m.tokens_in || 0);
        messagesTokensOut += Number(m.tokens_out || 0);
        messagesCreditsCharged += Number(m.credits_charged || 0);
      }
    }
  }

  // Aggregate AI Tokens & Provider Cost across pipeline logs + app runs
  let totalTokensIn = 0;
  let totalTokensOut = 0;
  let totalReasoningTokens = 0;
  let reasoningLoggedCalls = 0;
  let totalReportedCostUsd = 0;
  let reportedCostCalls = 0;
  let totalEstimatedCostUsd = 0;
  let estimatedCostCalls = 0;
  let totalAiCalls = 0;

  const byModuleMap = new Map<
    string,
    {
      module: string;
      calls: number;
      tokens_in: number;
      tokens_out: number;
      reasoning_tokens: number | null;
      reported_cost_usd: number | null;
      reported_cost_calls: number;
    }
  >();
  const byModelMap = new Map<
    string,
    {
      model: string;
      calls: number;
      tokens_in: number;
      tokens_out: number;
      reasoning_tokens: number | null;
      reported_cost_usd: number | null;
      reported_cost_calls: number;
    }
  >();

  const bumpBreakdown = (
    map: Map<
      string,
      {
        module?: string;
        model?: string;
        calls: number;
        tokens_in: number;
        tokens_out: number;
        reasoning_tokens: number | null;
        reported_cost_usd: number | null;
        reported_cost_calls: number;
      }
    >,
    key: string,
    field: 'module' | 'model',
    tIn: number,
    tOut: number,
    rTok: number | null,
    repCost: number | null
  ) => {
    const curr = map.get(key) || {
      ...(field === 'module' ? { module: key } : { model: key }),
      calls: 0,
      tokens_in: 0,
      tokens_out: 0,
      reasoning_tokens: null,
      reported_cost_usd: null,
      reported_cost_calls: 0,
    };
    curr.calls += 1;
    curr.tokens_in += tIn;
    curr.tokens_out += tOut;
    if (rTok !== null) {
      curr.reasoning_tokens = (curr.reasoning_tokens ?? 0) + rTok;
    }
    if (repCost !== null) {
      curr.reported_cost_usd = Number(((curr.reported_cost_usd ?? 0) + repCost).toFixed(8));
      curr.reported_cost_calls += 1;
    }
    map.set(key, curr);
  };

  for (const row of pipelineRowsAll) {
    const t = extractPipelineTelemetry(row);
    totalAiCalls += 1;
    totalTokensIn += t.tokens_in;
    totalTokensOut += t.tokens_out;
    if (t.reasoning_tokens !== null) {
      totalReasoningTokens += t.reasoning_tokens;
      reasoningLoggedCalls += 1;
    }
    if (t.reported_cost_usd !== null) {
      totalReportedCostUsd += t.reported_cost_usd;
      reportedCostCalls += 1;
    } else if (t.estimated_cost_usd !== null) {
      totalEstimatedCostUsd += t.estimated_cost_usd;
      estimatedCostCalls += 1;
    }
    bumpBreakdown(
      byModuleMap as Map<string, { module: string; calls: number; tokens_in: number; tokens_out: number; reasoning_tokens: number | null; reported_cost_usd: number | null; reported_cost_calls: number }>,
      t.module,
      'module',
      t.tokens_in,
      t.tokens_out,
      t.reasoning_tokens,
      t.reported_cost_usd
    );
    bumpBreakdown(
      byModelMap as Map<string, { model: string; calls: number; tokens_in: number; tokens_out: number; reasoning_tokens: number | null; reported_cost_usd: number | null; reported_cost_calls: number }>,
      t.model || 'Unknown model',
      'model',
      t.tokens_in,
      t.tokens_out,
      t.reasoning_tokens,
      t.reported_cost_usd
    );
  }

  let appLiveRuns = 0;
  let appCacheHits = 0;
  let appTokensIn = 0;
  let appTokensOut = 0;
  for (const ar of appUsageRows) {
    if (ar.cache_hit) {
      appCacheHits += 1;
    } else {
      appLiveRuns += 1;
      totalAiCalls += 1;
    }
    appTokensIn += ar.tokens_in;
    appTokensOut += ar.tokens_out;
    totalTokensIn += ar.tokens_in;
    totalTokensOut += ar.tokens_out;
    if (!ar.cache_hit || ar.tokens_in > 0 || ar.tokens_out > 0) {
      bumpBreakdown(
        byModuleMap as Map<string, { module: string; calls: number; tokens_in: number; tokens_out: number; reasoning_tokens: number | null; reported_cost_usd: number | null; reported_cost_calls: number }>,
        'Apps',
        'module',
        ar.tokens_in,
        ar.tokens_out,
        null,
        null
      );
      if (ar.model_used) {
        bumpBreakdown(
          byModelMap as Map<string, { model: string; calls: number; tokens_in: number; tokens_out: number; reasoning_tokens: number | null; reported_cost_usd: number | null; reported_cost_calls: number }>,
          ar.model_used,
          'model',
          ar.tokens_in,
          ar.tokens_out,
          null,
          null
        );
      }
    }
  }

  const recentAiUsage = pipelinePageRows.map((row) => {
    const t = extractPipelineTelemetry(row);
    return {
      id: String(row.id || ''),
      created_at: String(row.created_at || ''),
      module: t.module,
      expert_slug: typeof row.expert_slug === 'string' ? row.expert_slug : null,
      mode_slug: typeof row.mode_slug === 'string' ? row.mode_slug : null,
      model: t.model,
      tokens_in: t.tokens_in,
      tokens_out: t.tokens_out,
      reasoning_tokens: t.reasoning_tokens,
      reported_cost_usd: t.reported_cost_usd,
      estimated_cost_usd: t.estimated_cost_usd,
      cost_status: t.cost_status,
      action_taken: String(row.action_taken || 'proceed'),
      total_latency_ms: Number(row.total_latency_ms || 0),
      error_message: typeof row.error_message === 'string' ? row.error_message : null,
    };
  });

  const reportRows = Array.isArray(reportsRes.data) ? reportsRes.data : [];

  res.json({
    account: {
      id: userRow.id,
      email: userRow.email,
      full_name: userRow.full_name,
      tier: userRow.tier,
      credits_balance: Number(userRow.credits_balance || 0),
      account_status: userRow.account_status,
      is_admin: Boolean(userRow.is_admin),
      currency_pref: (userRow as { currency_pref?: string | null }).currency_pref || 'USD',
      location_country: userRow.location_country,
      location_city: userRow.location_city,
      created_at: userRow.created_at,
      last_active_at: userRow.last_active_at,
      profile_count: profileCount,
      activated_profile_count: activatedProfileCount,
      conversation_count: convoRows.length,
      report_order_count: reportRows.length,
    },
    credits: {
      current_balance: Number(userRow.credits_balance || 0),
      lifetime_purchased: creditsExternalPayments,
      lifetime_online_purchased: creditsPurchased,
      lifetime_manual_topup: creditsManualTopup,
      lifetime_granted: creditsComplimentary,
      external_payments: creditsExternalPayments,
      complimentary_credits: creditsComplimentary,
      refunds: creditsRefunded,
      adjustments_net: creditsAdminAdjustmentNet,
      lifetime_purchased_or_granted: creditsExternalPayments + creditsComplimentary,
      lifetime_spent: creditsSpent,
      lifetime_refunded: creditsRefunded,
      admin_adjustment_net: creditsAdminAdjustmentNet,
      breakdown_by_module: Array.from(spendByModuleMap.entries())
        .map(([module, stats]) => ({ module, ...stats }))
        .sort((a, b) => b.net_spent - a.net_spent),
      ledger_sample_capped: creditAllRows.length >= 5000,
    },
    ai_usage: {
      total_calls: totalAiCalls,
      pipeline_calls_logged: pipelineRowsAll.length,
      pipeline_logs_unavailable: pipelineLogsUnavailable,
      tokens_in: totalTokensIn,
      tokens_out: totalTokensOut,
      reasoning_tokens: reasoningLoggedCalls > 0 ? totalReasoningTokens : null,
      reasoning_coverage_calls: reasoningLoggedCalls,
      reported_cost_usd:
        reportedCostCalls > 0 ? Number(totalReportedCostUsd.toFixed(6)) : null,
      reported_cost_calls: reportedCostCalls,
      estimated_cost_usd:
        estimatedCostCalls > 0 ? Number(totalEstimatedCostUsd.toFixed(6)) : null,
      estimated_cost_calls: estimatedCostCalls,
      unavailable_cost_calls: Math.max(0, totalAiCalls - reportedCostCalls - estimatedCostCalls),
      messages_fallback: {
        assistant_messages: assistantMessageCount,
        tokens_in: messagesTokensIn,
        tokens_out: messagesTokensOut,
        credits_charged: messagesCreditsCharged,
      },
      app_usage_summary: {
        total_runs: appUsageRows.length,
        live_runs: appLiveRuns,
        cache_hits: appCacheHits,
        tokens_in: appTokensIn,
        tokens_out: appTokensOut,
        recent_runs: appUsageRows.slice(0, 20),
      },
      by_module: Array.from(byModuleMap.values()).sort(
        (a, b) => b.tokens_in + b.tokens_out - (a.tokens_in + a.tokens_out)
      ),
      by_model: Array.from(byModelMap.values()).sort(
        (a, b) => b.tokens_in + b.tokens_out - (a.tokens_in + a.tokens_out)
      ),
    },
    purchases: {
      payment_orders: annotatedAdminPaymentRows,
      report_orders: reportRows,
    },
    pagination: {
      limit,
      offset,
      credit_transactions_total:
        typeof creditPageRes.count === 'number' ? creditPageRes.count : creditLedgerRows.length,
      ai_usage_total: pipelineTotalCount,
    },
    credit_transactions: creditLedgerRows,
    recent_ai_usage: recentAiUsage,
  });
});

// 3. Update User Tier / Status / Admin Flag / Atomic Credit Adjustment
router.patch('/users/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rawTargetUserId = req.params.id;
  const targetUserId = (Array.isArray(rawTargetUserId) ? rawTargetUserId[0] : rawTargetUserId)?.trim();
  if (!targetUserId) {
    res.status(400).json({ error: 'Invalid user ID' });
    return;
  }
  const {
    tier,
    account_status,
    is_admin,
    creditAdjustment,
    adjustmentNote,
    creditClassification,
    paymentMethod,
    referenceNote,
  } = req.body || {};

  if (is_admin === false || account_status === 'suspended') {
    const { data: targetRow } = await supabaseAdmin
      .from('users')
      .select('email')
      .eq('id', targetUserId)
      .maybeSingle();
    if (isPrimaryAdminEmail(targetRow?.email)) {
      res.status(400).json({ error: 'Primary admin account cannot be demoted or suspended.' });
      return;
    }
  }

  const delta = Number(creditAdjustment) || 0;
  if (delta !== 0) {
    if (!isAdminCreditClassification(creditClassification)) {
      res.status(400).json({
        error:
          'Explicit creditClassification is required (manual_topup, admin_bonus, or account_adjustment).',
      });
      return;
    }
    if (creditClassification === 'manual_topup') {
      if (delta < 0) {
        res.status(400).json({
          error: 'Manual top-up must be a positive amount. Use account_adjustment for deductions.',
        });
        return;
      }
      if (!isManualPaymentMethod(paymentMethod)) {
        res.status(400).json({
          error: 'paymentMethod is required for manual_topup (PayPal, Bank transfer, or Other).',
        });
        return;
      }
    }
    if (creditClassification === 'admin_bonus' && delta < 0) {
      res.status(400).json({
        error: 'Bonus grants must be positive. Use account_adjustment for deductions.',
      });
      return;
    }
  }

  const updates: Record<string, unknown> = {};
  if (tier === 'personal' || tier === 'pro' || tier === 'guru') {
    updates.tier = tier;
  }
  if (account_status === 'active' || account_status === 'suspended') {
    updates.account_status = account_status;
  }
  if (typeof is_admin === 'boolean') {
    updates.is_admin = is_admin;
  }

  if (Object.keys(updates).length > 0) {
    const { error: updErr } = await supabaseAdmin
      .from('users')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', targetUserId);
    if (updErr) {
      res.status(500).json({ error: 'Failed to update user record' });
      return;
    }
  }

  let appliedTxType: string | null = null;
  let appliedNote: string | null = null;
  if (delta !== 0 && isAdminCreditClassification(creditClassification)) {
    const roundedDelta = Math.round(delta);
    const cleanNote =
      typeof adjustmentNote === 'string' && adjustmentNote.trim()
        ? adjustmentNote.trim().slice(0, 240)
        : '';
    const cleanRefNote =
      typeof referenceNote === 'string' && referenceNote.trim()
        ? referenceNote.trim().slice(0, 80)
        : '';

    appliedTxType = creditClassification;
    appliedNote =
      creditClassification === 'manual_topup' && isManualPaymentMethod(paymentMethod)
        ? buildManualTopupDescription({
            paymentMethod,
            referenceNote: cleanRefNote || null,
            note: cleanNote || null,
            adminEmail: req.appUser.email,
          })
        : creditClassification === 'admin_bonus'
        ? cleanNote || `Complimentary bonus by ${req.appUser.email}`
        : cleanNote || `Account adjustment by ${req.appUser.email}`;

    const refId = cleanRefNote || req.appUser.id;

    if (roundedDelta > 0) {
      const { error: rpcErr } = await supabaseAdmin.rpc('grant_user_credits', {
        p_user_id: targetUserId,
        p_amount: roundedDelta,
        p_tx_type: appliedTxType,
        p_reference_id: refId,
        p_description: appliedNote,
      });
      if (rpcErr) {
        res.status(400).json({ error: rpcErr.message });
        return;
      }

      // Phase 06 lifecycle event emission (non-blocking & isolated)
      const dedupeSuffix = `${targetUserId}:${appliedTxType}:${roundedDelta}:${Date.now()}`;
      if (creditClassification === 'manual_topup') {
        void emitLifecycleEvent({
          eventKey: 'wallet.topup.manual',
          userId: targetUserId,
          dedupeKey: `wallet.topup.manual:${dedupeSuffix}`,
          vars: {
            amountFormatted: formatFixedUsd(roundedDelta),
            creditsAmount: roundedDelta.toLocaleString('en-US'),
            reason: appliedNote,
            referenceId: refId,
          },
          actionUrl: '/app/account?tab=funds',
          metadata: {
            txType: appliedTxType,
            paymentMethod,
            referenceNote: cleanRefNote || null,
            adminUserId: req.appUser.id,
          },
        });
      } else if (creditClassification === 'admin_bonus') {
        void emitLifecycleEvent({
          eventKey: 'wallet.bonus.granted',
          userId: targetUserId,
          dedupeKey: `wallet.bonus.granted:${dedupeSuffix}`,
          vars: {
            amountFormatted: formatFixedUsd(roundedDelta),
            creditsAmount: roundedDelta.toLocaleString('en-US'),
            reason: appliedNote,
            referenceId: refId,
          },
          actionUrl: '/app/account?tab=funds',
          metadata: {
            txType: appliedTxType,
            adminUserId: req.appUser.id,
          },
        });
      }
    } else {
      const { error: rpcErr } = await supabaseAdmin.rpc('deduct_user_credits', {
        p_user_id: targetUserId,
        p_amount: Math.abs(roundedDelta),
        p_tx_type: appliedTxType,
        p_reference_id: refId,
        p_description: appliedNote,
      });
      if (rpcErr) {
        res.status(400).json({ error: rpcErr.message });
        return;
      }
    }
  }

  const { data: refreshed } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('id', targetUserId)
    .maybeSingle();

  res.json({
    user: refreshed,
    ...(appliedTxType
      ? {
          appliedAdjustment: {
            tx_type: appliedTxType,
            customer_label: formatLedgerTxLabel(appliedTxType, appliedNote),
            revenue_bucket: classifyLedgerRevenueBucket(appliedTxType),
            description: appliedNote,
          },
        }
      : {}),
  });
});

// 4. Modular System Prompts Management (with Version History + Rollback + Sandbox)
const VALID_PROMPT_CATEGORIES = [
  'system',
  'master_prompts',
  'expert',
  'analysis',
  'modifier',
  'tone',
  'mode',
  'output',
  'language',
  'tool',
  'report_step',
  'learn',
  'formula_cartridge',
  'priority_rule',
];

const FALLBACK_OVERRIDE_CATEGORIES = new Set([
  'master_prompts',
  'tone',
  'formula_cartridge',
  'priority_rule',
]);

const PROMPT_CATEGORY_OVERRIDES_KEY = 'prompt_category_overrides';
const promptCategoryOverridesMemory = new Map<string, string>();

function isCategoryCheckConstraintError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  return (
    err.code === '23514' ||
    msg.includes('system_prompts_category_check') ||
    msg.includes('check constraint')
  );
}

async function readPromptCategoryOverrides(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>
): Promise<Record<string, string>> {
  const merged: Record<string, string> = {};
  for (const [k, v] of promptCategoryOverridesMemory.entries()) {
    merged[k] = v;
  }
  try {
    const { data, error } = await supabaseAdmin
      .from('platform_settings')
      .select('value_json')
      .eq('key', PROMPT_CATEGORY_OVERRIDES_KEY)
      .maybeSingle();

    if (!error && data?.value_json && typeof data.value_json === 'object' && !Array.isArray(data.value_json)) {
      for (const [id, cat] of Object.entries(data.value_json as Record<string, unknown>)) {
        if (typeof cat === 'string' && VALID_PROMPT_CATEGORIES.includes(cat)) {
          merged[id] = cat;
          promptCategoryOverridesMemory.set(id, cat);
        }
      }
    }
  } catch {
    // Non-fatal: in-memory fallback remains active
  }
  return merged;
}

async function writePromptCategoryOverride(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  promptId: string,
  categoryOrNull: string | null
): Promise<void> {
  if (categoryOrNull) {
    promptCategoryOverridesMemory.set(promptId, categoryOrNull);
  } else {
    promptCategoryOverridesMemory.delete(promptId);
  }

  try {
    const current = await readPromptCategoryOverrides(supabaseAdmin);
    if (categoryOrNull) {
      current[promptId] = categoryOrNull;
    } else {
      delete current[promptId];
    }
    await supabaseAdmin.from('platform_settings').upsert(
      {
        key: PROMPT_CATEGORY_OVERRIDES_KEY,
        value_json: current,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  } catch {
    // Non-fatal: in-memory map preserves state for current server lifecycle
  }
}

router.get('/prompts', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  await ensureDefaultPromptsSeeded();

  const [{ data, error }, categoryOverrides] = await Promise.all([
    supabaseAdmin
      .from('system_prompts')
      .select('*')
      .order('category', { ascending: true })
      .order('display_name', { ascending: true }),
    readPromptCategoryOverrides(supabaseAdmin),
  ]);

  if (error) {
    res.status(500).json({ error: 'Failed to load system prompts' });
    return;
  }

  const enriched = (data || []).map((row) =>
    categoryOverrides[row.id] ? { ...row, category: categoryOverrides[row.id] } : row
  );

  res.json({ prompts: enriched });
});

router.post('/prompts', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { slug, category, display_name, subtitle, description, prompt_body, model_id, tags, sort_order } =
    req.body || {};

  if (
    !slug?.trim() ||
    !VALID_PROMPT_CATEGORIES.includes(category) ||
    !display_name?.trim() ||
    !prompt_body?.trim()
  ) {
    res.status(400).json({ error: 'Valid slug, category, display_name, and prompt_body are required.' });
    return;
  }

  const normalizedSlug = String(slug)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_');

  const normalizedSubtitle =
    typeof subtitle === 'string' && subtitle.trim() ? subtitle.trim() : null;
  const normalizedDescription =
    typeof description === 'string' && description.trim() ? description.trim() : null;
  const normalizedModelId =
    typeof model_id === 'string' && model_id.trim() ? model_id.trim() : null;
  const normalizedTags = Array.isArray(tags)
    ? Array.from(
        new Set(
          tags
            .map((t) => String(t).trim().replace(/^#+/, '').toLowerCase())
            .filter(Boolean)
        )
      ).slice(0, 25)
    : [];
  const normalizedSortOrder =
    typeof sort_order === 'number' && Number.isFinite(sort_order) ? Math.round(sort_order) : 100;

  const insertAttempt = async (dbCategory: string) => {
    let attempt = await supabaseAdmin
      .from('system_prompts')
      .insert({
        slug: normalizedSlug,
        category: dbCategory,
        display_name: display_name.trim(),
        subtitle: normalizedSubtitle,
        description: normalizedDescription,
        prompt_body: prompt_body.trim(),
        model_id: normalizedModelId,
        tags: normalizedTags,
        sort_order: normalizedSortOrder,
        version: 1,
        previous_versions: [],
        is_active: true,
      })
      .select('*')
      .single();

    if (attempt.error && isMissingColumnError(attempt.error)) {
      attempt = await supabaseAdmin
        .from('system_prompts')
        .insert({
          slug: normalizedSlug,
          category: dbCategory,
          display_name: display_name.trim(),
          subtitle: normalizedSubtitle,
          prompt_body: prompt_body.trim(),
          model_id: normalizedModelId,
          version: 1,
          previous_versions: [],
          is_active: true,
        })
        .select('*')
        .single();
    }

    if (attempt.error && isMissingColumnError(attempt.error)) {
      attempt = await supabaseAdmin
        .from('system_prompts')
        .insert({
          slug: normalizedSlug,
          category: dbCategory,
          display_name: display_name.trim(),
          prompt_body: prompt_body.trim(),
          version: 1,
          previous_versions: [],
          is_active: true,
        })
        .select('*')
        .single();
    }

    return attempt;
  };

  let usedFallbackOverride = false;
  let insertRes = await insertAttempt(category);

  if (
    insertRes.error &&
    isCategoryCheckConstraintError(insertRes.error) &&
    FALLBACK_OVERRIDE_CATEGORIES.has(category)
  ) {
    usedFallbackOverride = true;
    insertRes = await insertAttempt('system');
  }

  if (insertRes.error || !insertRes.data) {
    const errMsg = insertRes.error?.message || 'Could not create prompt';
    if (isCategoryCheckConstraintError(insertRes.error)) {
      res.status(400).json({
        error:
          'New prompt categories require running supabase/migrations/010_tone_prompt_category.sql in Supabase SQL Editor first.',
      });
      return;
    }
    res.status(400).json({ error: errMsg });
    return;
  }

  if (usedFallbackOverride) {
    await writePromptCategoryOverride(supabaseAdmin, insertRes.data.id, category);
  }

  invalidatePromptCache();
  invalidateInstantClarityCatalogCache();
  res.status(201).json({
    prompt: usedFallbackOverride
      ? { ...insertRes.data, category }
      : insertRes.data,
  });
});

router.patch('/prompts/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { data: existing } = await supabaseAdmin
    .from('system_prompts')
    .select('*')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!existing) {
    res.status(404).json({ error: 'System prompt not found' });
    return;
  }

  const { display_name, subtitle, description, prompt_body, model_id, is_active, tags, sort_order, category } =
    req.body || {};

  const prevHistory = Array.isArray(existing.previous_versions)
    ? existing.previous_versions
    : [];

  const bodyChanged =
    typeof prompt_body === 'string' && prompt_body.trim() !== existing.prompt_body;

  const nextHistory = bodyChanged
    ? [
        {
          version: existing.version,
          prompt_body: existing.prompt_body,
          archived_at: new Date().toISOString(),
        },
        ...prevHistory,
      ].slice(0, 20)
    : prevHistory;

  const hasValidCategoryUpdate =
    typeof category === 'string' && VALID_PROMPT_CATEGORIES.includes(category);

  const buildPayloads = (includeCategory: boolean) => {
    const basePayload: Record<string, unknown> = {
      ...(typeof display_name === 'string' && display_name.trim()
        ? { display_name: display_name.trim() }
        : {}),
      ...(includeCategory && hasValidCategoryUpdate ? { category } : {}),
      ...(typeof prompt_body === 'string' ? { prompt_body: prompt_body.trim() } : {}),
      ...(typeof is_active === 'boolean' ? { is_active } : {}),
      version: bodyChanged ? existing.version + 1 : existing.version,
      previous_versions: nextHistory,
      updated_at: new Date().toISOString(),
    };

    const midPayload: Record<string, unknown> = {
      ...basePayload,
      ...(subtitle !== undefined
        ? { subtitle: typeof subtitle === 'string' && subtitle.trim() ? subtitle.trim() : null }
        : {}),
      ...(model_id !== undefined
        ? { model_id: typeof model_id === 'string' && model_id.trim() ? model_id.trim() : null }
        : {}),
    };

    const extendedPayload: Record<string, unknown> = {
      ...midPayload,
      ...(description !== undefined
        ? { description: typeof description === 'string' && description.trim() ? description.trim() : null }
        : {}),
      ...(Array.isArray(tags)
        ? {
            tags: Array.from(
              new Set(
                tags
                  .map((t) => String(t).trim().replace(/^#+/, '').toLowerCase())
                  .filter(Boolean)
              )
            ).slice(0, 25),
          }
        : {}),
      ...(typeof sort_order === 'number' && Number.isFinite(sort_order)
        ? { sort_order: Math.round(sort_order) }
        : {}),
    };

    return { basePayload, midPayload, extendedPayload };
  };

  const runUpdate = async (includeCategory: boolean) => {
    const { basePayload, midPayload, extendedPayload } = buildPayloads(includeCategory);
    let attempt = await supabaseAdmin
      .from('system_prompts')
      .update(extendedPayload)
      .eq('id', existing.id)
      .select('*')
      .single();

    if (attempt.error && isMissingColumnError(attempt.error)) {
      attempt = await supabaseAdmin
        .from('system_prompts')
        .update(midPayload)
        .eq('id', existing.id)
        .select('*')
        .single();
    }

    if (attempt.error && isMissingColumnError(attempt.error)) {
      attempt = await supabaseAdmin
        .from('system_prompts')
        .update(basePayload)
        .eq('id', existing.id)
        .select('*')
        .single();
    }

    return attempt;
  };

  let usedFallbackOverride = false;
  let updateRes = await runUpdate(true);

  if (
    updateRes.error &&
    isCategoryCheckConstraintError(updateRes.error) &&
    typeof category === 'string' &&
    FALLBACK_OVERRIDE_CATEGORIES.has(category)
  ) {
    usedFallbackOverride = true;
    updateRes = await runUpdate(false);
  }

  if (updateRes.error || !updateRes.data) {
    res.status(500).json({ error: updateRes.error?.message || 'Failed to update system prompt' });
    return;
  }

  if (usedFallbackOverride && typeof category === 'string') {
    await writePromptCategoryOverride(supabaseAdmin, existing.id, category);
  } else if (hasValidCategoryUpdate) {
    // Clear any stale override once DB accepted the native category directly
    await writePromptCategoryOverride(supabaseAdmin, existing.id, null);
  }

  const overrides = await readPromptCategoryOverrides(supabaseAdmin);
  const resolvedPrompt = overrides[updateRes.data.id]
    ? { ...updateRes.data, category: overrides[updateRes.data.id] }
    : updateRes.data;

  // Keep per_guide_chatbot_config[guideSlug].model_id synchronized with system_prompts.model_id
  if (model_id !== undefined) {
    const normalizedGuide = normalizeCouncilSlug(String(existing.slug || '').trim());
    if (isValidGuideSlug(normalizedGuide)) {
      try {
        const currentGuideMap = await getPerGuideChatbotConfig();
        const prevGuideEntry = currentGuideMap[normalizedGuide] || {};
        const nextModelId =
          typeof model_id === 'string' && model_id.trim() ? model_id.trim() : null;
        if ((prevGuideEntry.model_id ?? null) !== nextModelId) {
          await savePlatformSetting(
            'per_guide_chatbot_config',
            {
              ...currentGuideMap,
              [normalizedGuide]: {
                ...prevGuideEntry,
                model_id: nextModelId,
              },
            },
            req.appUser?.id
          );
        }
      } catch {
        // Non-fatal sync
      }
    }
  }

  invalidatePromptCache();
  invalidateInstantClarityCatalogCache();
  res.json({ prompt: resolvedPrompt });
});

router.delete('/prompts/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { error } = await supabaseAdmin
    .from('system_prompts')
    .delete()
    .eq('id', req.params.id);

  if (error) {
    res.status(500).json({ error: error.message || 'Failed to delete prompt' });
    return;
  }

  await writePromptCategoryOverride(supabaseAdmin, String(req.params.id), null);
  invalidatePromptCache();
  invalidateInstantClarityCatalogCache();
  res.json({ deleted: true });
});

router.post('/prompts/:id/rollback', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const targetVersion = Number(req.body?.version);
  const { data: existing } = await supabaseAdmin
    .from('system_prompts')
    .select('*')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!existing) {
    res.status(404).json({ error: 'Prompt not found' });
    return;
  }

  const history = Array.isArray(existing.previous_versions)
    ? (existing.previous_versions as Array<{
        version: number;
        prompt_body: string;
        archived_at: string;
      }>)
    : [];

  const match = history.find((v) => v.version === targetVersion);
  if (!match) {
    res.status(404).json({ error: `Archived version ${targetVersion} not found` });
    return;
  }

  const nextHistory = [
    {
      version: existing.version,
      prompt_body: existing.prompt_body,
      archived_at: new Date().toISOString(),
    },
    ...history,
  ].slice(0, 20);

  const { data: updated, error } = await supabaseAdmin
    .from('system_prompts')
    .update({
      prompt_body: match.prompt_body,
      version: existing.version + 1,
      previous_versions: nextHistory,
      updated_at: new Date().toISOString(),
    })
    .eq('id', existing.id)
    .select('*')
    .single();

  if (error) {
    res.status(500).json({ error: 'Rollback failed' });
    return;
  }

  invalidatePromptCache();
  invalidateInstantClarityCatalogCache();
  res.json({ prompt: updated });
});

router.post('/prompts/import', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rawList = Array.isArray(req.body?.prompts)
    ? req.body.prompts
    : Array.isArray(req.body)
    ? req.body
    : null;

  if (!rawList || rawList.length === 0) {
    res.status(400).json({ error: 'Provide a non-empty "prompts" array to import.' });
    return;
  }

  if (rawList.length > 500) {
    res.status(400).json({ error: 'Import is limited to 500 prompts per batch.' });
    return;
  }

  const conflictMode: 'skip' | 'upsert' =
    req.body?.conflictMode === 'upsert' ? 'upsert' : 'skip';

  const normalizeIncomingCategory = (rawCat: unknown): string | null => {
    if (typeof rawCat !== 'string') return null;
    const cleaned = rawCat
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, '_');
    return VALID_PROMPT_CATEGORIES.includes(cleaned) ? cleaned : null;
  };

  const normalizeIncomingTags = (rawTags: unknown): string[] => {
    const list = Array.isArray(rawTags)
      ? rawTags
      : typeof rawTags === 'string'
      ? rawTags.split(',')
      : [];
    return Array.from(
      new Set(
        list
          .map((t) => String(t).trim().replace(/^#+/, '').toLowerCase())
          .filter(Boolean)
      )
    ).slice(0, 25);
  };

  const { data: existingRows, error: fetchErr } = await supabaseAdmin
    .from('system_prompts')
    .select('*');

  if (fetchErr) {
    res.status(500).json({ error: 'Failed to inspect existing prompt library.' });
    return;
  }

  const existingBySlug = new Map<string, any>();
  for (const row of existingRows || []) {
    if (row?.slug) {
      existingBySlug.set(String(row.slug).toLowerCase(), row);
    }
  }

  const created: any[] = [];
  const updated: any[] = [];
  const skipped: Array<{ slug: string; display_name: string; reason: string }> = [];
  const errors: Array<{ slug: string; error: string }> = [];

  for (let i = 0; i < rawList.length; i++) {
    const raw = rawList[i] as Record<string, unknown> | null;
    if (!raw || typeof raw !== 'object') {
      errors.push({ slug: `item_${i + 1}`, error: 'Invalid prompt entry object' });
      continue;
    }

    const displayName =
      typeof raw.display_name === 'string' ? raw.display_name.trim() : '';
    const rawSlugInput =
      typeof raw.slug === 'string' && raw.slug.trim() ? raw.slug : displayName;
    const normalizedSlug = String(rawSlugInput || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '');

    const category = normalizeIncomingCategory(raw.category);
    const promptBody =
      typeof raw.prompt_body === 'string' ? raw.prompt_body.trim() : '';

    if (!normalizedSlug || !displayName || !promptBody || !category) {
      errors.push({
        slug: normalizedSlug || displayName || `item_${i + 1}`,
        error: !category
          ? `Invalid or missing category "${String(raw.category || '')}"`
          : 'Missing required display_name, slug, or prompt_body',
      });
      continue;
    }

    const normalizedSubtitle =
      typeof raw.subtitle === 'string' && raw.subtitle.trim() ? raw.subtitle.trim() : null;
    const normalizedDescription =
      typeof raw.description === 'string' && raw.description.trim()
        ? raw.description.trim()
        : null;
    const normalizedModelId =
      typeof raw.model_id === 'string' && raw.model_id.trim() ? raw.model_id.trim() : null;
    const normalizedTags = normalizeIncomingTags(raw.tags);
    const normalizedSortOrder =
      typeof raw.sort_order === 'number' && Number.isFinite(raw.sort_order)
        ? Math.round(raw.sort_order)
        : 100;
    const normalizedActive =
      typeof raw.is_active === 'boolean' ? raw.is_active : true;

    const existing = existingBySlug.get(normalizedSlug);

    if (existing) {
      if (conflictMode === 'skip') {
        skipped.push({
          slug: normalizedSlug,
          display_name: displayName,
          reason: 'Slug already exists',
        });
        continue;
      }

      const prevHistory = Array.isArray(existing.previous_versions)
        ? existing.previous_versions
        : [];
      const bodyChanged = promptBody !== String(existing.prompt_body || '');
      const nextHistory = bodyChanged
        ? [
            {
              version: existing.version || 1,
              prompt_body: existing.prompt_body,
              archived_at: new Date().toISOString(),
            },
            ...prevHistory,
          ].slice(0, 20)
        : prevHistory;

      const buildUpdatePayloads = (includeCategory: boolean) => {
        const basePayload: Record<string, unknown> = {
          display_name: displayName,
          ...(includeCategory ? { category } : {}),
          prompt_body: promptBody,
          is_active: normalizedActive,
          version: bodyChanged ? (existing.version || 1) + 1 : existing.version || 1,
          previous_versions: nextHistory,
          updated_at: new Date().toISOString(),
        };
        const midPayload: Record<string, unknown> = {
          ...basePayload,
          subtitle: normalizedSubtitle,
          model_id: normalizedModelId,
        };
        const extendedPayload: Record<string, unknown> = {
          ...midPayload,
          description: normalizedDescription,
          tags: normalizedTags,
          sort_order: normalizedSortOrder,
        };
        return { basePayload, midPayload, extendedPayload };
      };

      const runUpdate = async (includeCategory: boolean) => {
        const { basePayload, midPayload, extendedPayload } = buildUpdatePayloads(includeCategory);
        let attempt = await supabaseAdmin
          .from('system_prompts')
          .update(extendedPayload)
          .eq('id', existing.id)
          .select('*')
          .single();
        if (attempt.error && isMissingColumnError(attempt.error)) {
          attempt = await supabaseAdmin
            .from('system_prompts')
            .update(midPayload)
            .eq('id', existing.id)
            .select('*')
            .single();
        }
        if (attempt.error && isMissingColumnError(attempt.error)) {
          attempt = await supabaseAdmin
            .from('system_prompts')
            .update(basePayload)
            .eq('id', existing.id)
            .select('*')
            .single();
        }
        return attempt;
      };

      let usedFallbackOverride = false;
      let updateRes = await runUpdate(true);
      if (
        updateRes.error &&
        isCategoryCheckConstraintError(updateRes.error) &&
        FALLBACK_OVERRIDE_CATEGORIES.has(category)
      ) {
        usedFallbackOverride = true;
        updateRes = await runUpdate(false);
      }

      if (updateRes.error || !updateRes.data) {
        errors.push({
          slug: normalizedSlug,
          error: updateRes.error?.message || 'Failed to update existing prompt',
        });
        continue;
      }

      if (usedFallbackOverride) {
        await writePromptCategoryOverride(supabaseAdmin, existing.id, category);
      } else {
        await writePromptCategoryOverride(supabaseAdmin, existing.id, null);
      }

      const resolved = usedFallbackOverride
        ? { ...updateRes.data, category }
        : updateRes.data;
      existingBySlug.set(normalizedSlug, resolved);
      updated.push(resolved);
    } else {
      const insertAttempt = async (dbCategory: string) => {
        let attempt = await supabaseAdmin
          .from('system_prompts')
          .insert({
            slug: normalizedSlug,
            category: dbCategory,
            display_name: displayName,
            subtitle: normalizedSubtitle,
            description: normalizedDescription,
            prompt_body: promptBody,
            model_id: normalizedModelId,
            tags: normalizedTags,
            sort_order: normalizedSortOrder,
            version: 1,
            previous_versions: [],
            is_active: normalizedActive,
          })
          .select('*')
          .single();

        if (attempt.error && isMissingColumnError(attempt.error)) {
          attempt = await supabaseAdmin
            .from('system_prompts')
            .insert({
              slug: normalizedSlug,
              category: dbCategory,
              display_name: displayName,
              subtitle: normalizedSubtitle,
              prompt_body: promptBody,
              model_id: normalizedModelId,
              version: 1,
              previous_versions: [],
              is_active: normalizedActive,
            })
            .select('*')
            .single();
        }

        if (attempt.error && isMissingColumnError(attempt.error)) {
          attempt = await supabaseAdmin
            .from('system_prompts')
            .insert({
              slug: normalizedSlug,
              category: dbCategory,
              display_name: displayName,
              prompt_body: promptBody,
              version: 1,
              previous_versions: [],
              is_active: normalizedActive,
            })
            .select('*')
            .single();
        }

        return attempt;
      };

      let usedFallbackOverride = false;
      let insertRes = await insertAttempt(category);
      if (
        insertRes.error &&
        isCategoryCheckConstraintError(insertRes.error) &&
        FALLBACK_OVERRIDE_CATEGORIES.has(category)
      ) {
        usedFallbackOverride = true;
        insertRes = await insertAttempt('system');
      }

      if (insertRes.error || !insertRes.data) {
        errors.push({
          slug: normalizedSlug,
          error: insertRes.error?.message || 'Failed to insert prompt',
        });
        continue;
      }

      if (usedFallbackOverride) {
        await writePromptCategoryOverride(supabaseAdmin, insertRes.data.id, category);
      }

      const resolved = usedFallbackOverride
        ? { ...insertRes.data, category }
        : insertRes.data;
      existingBySlug.set(normalizedSlug, resolved);
      created.push(resolved);
    }
  }

  if (created.length > 0 || updated.length > 0) {
    invalidatePromptCache();
    invalidateInstantClarityCatalogCache();
  }

  res.json({ created, updated, skipped, errors });
});

// Live Prompt Test Sandbox (Server-side OpenRouter evaluation)
router.post('/prompts/test', async (req: AuthenticatedRequest, res) => {
  if (!(await isOpenRouterConfiguredAsync())) {
    res.status(503).json({ error: 'OPENROUTER_API_KEY not configured on server' });
    return;
  }

  const { promptBody, testQuestion, chartContext, modelId } = req.body || {};
  if (!String(promptBody || '').trim() || !String(testQuestion || '').trim()) {
    res.status(400).json({ error: 'Draft prompt body and test question are required.' });
    return;
  }

  const targetModel =
    typeof modelId === 'string' && modelId.trim()
      ? modelId.trim()
      : await getConsultationModelAsync();

  try {
    const completion = await createOpenRouterCompletion({
      model: targetModel,
      system: `${CORE_COUNCIL_CONSTITUTION}\n\n${String(promptBody).trim()}${
        chartContext ? `\n\nTEST CHART CONTEXT:\n${String(chartContext).trim()}` : ''
      }`,
      messages: [{ role: 'user', content: String(testQuestion).trim() }],
      temperature: 0.4,
    });

    res.json({
      output: completion.text.trim(),
      tokensIn: completion.tokensIn,
      tokensOut: completion.tokensOut,
      modelUsed: targetModel,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Sandbox failed' });
  }
});

// 5. Report Catalog & Sequential Prompt Chain Editor
router.get('/reports', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  await ensureReportCatalogSeeded();

  const { data, error } = await supabaseAdmin
    .from('report_catalog')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) {
    res.status(500).json({ error: 'Failed to load report catalog' });
    return;
  }

  res.json({ reports: data || [] });
});

router.post('/reports', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const {
    slug,
    name,
    category,
    short_description,
    long_description,
    price_credits,
    sort_order,
    is_active,
    prompt_chain_json,
    model_id,
  } = req.body || {};

  if (!String(name || '').trim() || !String(category || '').trim() || !String(short_description || '').trim()) {
    res.status(400).json({ error: 'Report name, category, and short description are required.' });
    return;
  }

  const normalizedSlug = String(slug || name)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!normalizedSlug) {
    res.status(400).json({ error: 'Valid URL slug is required.' });
    return;
  }

  const chain =
    Array.isArray(prompt_chain_json) && prompt_chain_json.length > 0
      ? prompt_chain_json.map(
          (
            step: {
              title?: string;
              instruction?: string;
              promptSlugs?: string[];
              recipeSlug?: string | null;
              modelId?: string | null;
            },
            idx: number
          ) => ({
            stepNumber: idx + 1,
            title: String(step?.title || `Pass ${idx + 1}`).trim(),
            instruction: String(step?.instruction || '').trim(),
            ...(Array.isArray(step?.promptSlugs) && step.promptSlugs.length > 0
              ? { promptSlugs: step.promptSlugs.map(String).filter(Boolean) }
              : {}),
            ...(typeof step?.recipeSlug === 'string' && step.recipeSlug.trim()
              ? { recipeSlug: step.recipeSlug.trim() }
              : {}),
            ...(typeof step?.modelId === 'string' && step.modelId.trim()
              ? { modelId: step.modelId.trim() }
              : {}),
          })
        )
      : [
          {
            stepNumber: 1,
            title: 'Pass 1 · Chart Foundation & Planetary Evidence',
            instruction: 'Audit the natal chart placements, divisional Vargas, and active Dashas.',
          },
          {
            stepNumber: 2,
            title: 'Pass 2 · Strategic Synthesis & Dossier Compilation',
            instruction: 'Compile a clear, editorial-grade Vedic report answering every user question.',
          },
        ];

  const baseInsert = {
    slug: normalizedSlug,
    name: String(name).trim(),
    category: String(category).trim(),
    short_description: String(short_description).trim(),
    long_description:
      typeof long_description === 'string' && long_description.trim()
        ? long_description.trim()
        : null,
    price_credits:
      typeof price_credits === 'number' && Number.isFinite(price_credits) && price_credits >= 0
        ? Math.round(price_credits)
        : 2500,
    sort_order:
      typeof sort_order === 'number' && Number.isFinite(sort_order)
        ? Math.round(sort_order)
        : 99,
    is_active: typeof is_active === 'boolean' ? is_active : true,
    prompt_chain_json: chain,
  };

  const effectivePriceCredits =
    typeof price_credits === 'number' && Number.isFinite(price_credits) && price_credits >= 0
      ? Math.round(price_credits)
      : 2500;
  const effectiveIsActive = typeof is_active === 'boolean' ? is_active : true;
  const icRes = extractInstantClarityProductFields((req.body || {}) as Record<string, unknown>, {
    effectiveIsActive,
    effectivePriceCredits,
  });
  if (icRes.ok === false) {
    res.status(400).json({ error: icRes.error });
    return;
  }

  let insertRes = await supabaseAdmin
    .from('report_catalog')
    .insert({
      ...baseInsert,
      model_id: typeof model_id === 'string' && model_id.trim() ? model_id.trim() : null,
      ...icRes.fields,
    })
    .select('*')
    .single();

  if (insertRes.error && isMissingColumnError(insertRes.error)) {
    insertRes = await supabaseAdmin
      .from('report_catalog')
      .insert(baseInsert)
      .select('*')
      .single();
  }

  if (insertRes.error || !insertRes.data) {
    res.status(400).json({ error: insertRes.error?.message || 'Failed to create report catalog entry' });
    return;
  }

  invalidateInstantClarityCatalogCache();
  res.status(201).json({ report: insertRes.data });
});

router.patch('/reports/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const {
    name,
    category,
    short_description,
    long_description,
    price_credits,
    sort_order,
    prompt_chain_json,
    is_active,
    model_id,
  } = req.body || {};

  const baseUpdates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof name === 'string' && name.trim()) baseUpdates.name = name.trim();
  if (typeof category === 'string' && category.trim()) baseUpdates.category = category.trim();
  if (typeof short_description === 'string') baseUpdates.short_description = short_description.trim();
  if (long_description !== undefined) {
    baseUpdates.long_description =
      typeof long_description === 'string' && long_description.trim()
        ? long_description.trim()
        : null;
  }
  if (typeof price_credits === 'number' && Number.isFinite(price_credits) && price_credits >= 0) {
    baseUpdates.price_credits = Math.round(price_credits);
  }
  if (typeof sort_order === 'number' && Number.isFinite(sort_order)) {
    baseUpdates.sort_order = Math.round(sort_order);
  }
  if (Array.isArray(prompt_chain_json)) {
    baseUpdates.prompt_chain_json = prompt_chain_json.map(
      (
        step: {
          title?: string;
          instruction?: string;
          promptSlugs?: string[];
          recipeSlug?: string | null;
          modelId?: string | null;
        },
        idx: number
      ) => ({
        stepNumber: idx + 1,
        title: String(step?.title || `Pass ${idx + 1}`).trim(),
        instruction: String(step?.instruction || '').trim(),
        ...(Array.isArray(step?.promptSlugs) && step.promptSlugs.length > 0
          ? { promptSlugs: step.promptSlugs.map(String).filter(Boolean) }
          : {}),
        ...(typeof step?.recipeSlug === 'string' && step.recipeSlug.trim()
          ? { recipeSlug: step.recipeSlug.trim() }
          : {}),
        ...(typeof step?.modelId === 'string' && step.modelId.trim()
          ? { modelId: step.modelId.trim() }
          : {}),
      })
    );
  }
  if (typeof is_active === 'boolean') baseUpdates.is_active = is_active;

  const { data: existingReport } = await supabaseAdmin
    .from('report_catalog')
    .select('id, is_active, price_credits, verification_config_json')
    .eq('id', req.params.id)
    .maybeSingle();

  const effectiveIsActive =
    typeof is_active === 'boolean' ? is_active : existingReport?.is_active !== false;
  const effectivePriceCredits =
    typeof price_credits === 'number' && Number.isFinite(price_credits) && price_credits >= 0
      ? Math.round(price_credits)
      : Number(existingReport?.price_credits || 0);

  const icRes = extractInstantClarityProductFields((req.body || {}) as Record<string, unknown>, {
    effectiveIsActive,
    effectivePriceCredits,
    existingVerificationConfig:
      (existingReport?.verification_config_json as Record<string, unknown> | null) ?? null,
  });
  if (icRes.ok === false) {
    res.status(400).json({ error: icRes.error });
    return;
  }

  const extendedUpdates: Record<string, unknown> = {
    ...baseUpdates,
    ...(model_id !== undefined
      ? { model_id: typeof model_id === 'string' && model_id.trim() ? model_id.trim() : null }
      : {}),
    ...icRes.fields,
  };

  let updateRes = await supabaseAdmin
    .from('report_catalog')
    .update(extendedUpdates)
    .eq('id', req.params.id)
    .select('*')
    .single();

  if (updateRes.error && isMissingColumnError(updateRes.error)) {
    updateRes = await supabaseAdmin
      .from('report_catalog')
      .update(baseUpdates)
      .eq('id', req.params.id)
      .select('*')
      .single();
  }

  if (updateRes.error || !updateRes.data) {
    res.status(500).json({ error: 'Failed to update report catalog entry' });
    return;
  }

  invalidateInstantClarityCatalogCache();
  res.json({ report: updateRes.data });
});

router.delete('/reports/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { error } = await supabaseAdmin.from('report_catalog').delete().eq('id', req.params.id);
  if (error) {
    res.status(500).json({ error: error.message || 'Failed to delete report' });
    return;
  }
  invalidateInstantClarityCatalogCache();
  res.json({ deleted: true });
});

// 6. Bulk Old-Client CSV Onboarding (forces must_change_password = true + optional credits + profile + Resend invite)
interface BulkClientRowInput {
  email: string;
  full_name?: string;
  credits_grant?: number;
  birth_name?: string;
  birth_date?: string;
  birth_time?: string;
  birth_city?: string;
  birth_country?: string;
  gender?: string;
}

router.post('/import-clients', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rows = Array.isArray(req.body?.clients) ? (req.body.clients as BulkClientRowInput[]) : [];
  const sendInviteEmails = Boolean(req.body?.sendInviteEmails);
  const origin = `${req.protocol}://${req.get('host')}`;
  const loginUrl = `${origin}/app/login`;

  if (rows.length === 0 || rows.length > 200) {
    res.status(400).json({ error: 'Provide between 1 and 200 client records.' });
    return;
  }

  const results: Array<{
    email: string;
    status: 'created' | 'updated' | 'error';
    message: string;
    inviteSent?: boolean;
  }> = [];

  for (const row of rows) {
    const email = String(row.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      results.push({ email: row.email || '—', status: 'error', message: 'Invalid email' });
      continue;
    }

    const fullName = String(row.full_name || '').trim() || email.split('@')[0];
    const tempPassword = `CC-${crypto.randomBytes(6).toString('base64url')}!9`;

    try {
      let userId: string | null = null;
      let statusLabel: 'created' | 'updated' = 'created';

      // Check if user already exists in public.users
      const { data: existingUser } = await supabaseAdmin
        .from('users')
        .select('id')
        .eq('email', email)
        .maybeSingle();

      if (existingUser) {
        userId = existingUser.id;
        statusLabel = 'updated';
        await supabaseAdmin
          .from('users')
          .update({
            full_name: fullName,
            must_change_password: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId);
      } else {
        const { data: authCreated, error: authErr } =
          await supabaseAdmin.auth.admin.createUser({
            email,
            password: tempPassword,
            email_confirm: true,
            user_metadata: {
              full_name: fullName,
              must_change_password: true,
            },
          });

        if (authErr || !authCreated.user) {
          throw new Error(authErr?.message || 'Auth user creation failed');
        }
        userId = authCreated.user.id;
      }

      // Grant starting credits if requested
      const grantAmt = Number(row.credits_grant) || 0;
      if (grantAmt > 0 && userId) {
        await supabaseAdmin.rpc('grant_user_credits', {
          p_user_id: userId,
          p_amount: Math.round(grantAmt),
          p_tx_type: 'welcome_bonus',
          p_reference_id: req.appUser.id,
          p_description: 'Client migration welcome credits',
        });
      }

      // Pre-create birth profile if birth fields provided
      if (
        userId &&
        row.birth_date &&
        row.birth_time &&
        row.birth_city &&
        row.birth_country
      ) {
        await supabaseAdmin.from('profiles').insert({
          user_id: userId,
          name: (row.birth_name || fullName).trim(),
          birth_date: row.birth_date.trim(),
          birth_time:
            row.birth_time.trim().length === 5
              ? `${row.birth_time.trim()}:00`
              : row.birth_time.trim(),
          birth_city: row.birth_city.trim(),
          birth_country: row.birth_country.trim(),
          gender: ['male', 'female', 'non-binary'].includes(String(row.gender))
            ? row.gender
            : null,
        });
      }

      let inviteSent = false;
      if (sendInviteEmails && statusLabel === 'created') {
        const emailRes = await sendClientInviteEmail({
          to: email,
          name: fullName,
          loginUrl,
          tempPassword,
        });
        inviteSent = emailRes.sent;
      }

      results.push({
        email,
        status: statusLabel,
        message:
          statusLabel === 'created'
            ? 'Created account with forced password setup'
            : 'Updated existing account & flagged password setup',
        inviteSent,
      });
    } catch (err) {
      results.push({
        email,
        status: 'error',
        message: err instanceof Error ? err.message : 'Import error',
      });
    }
  }

  res.json({ results });
});

// 7. AI Settings (OpenRouter API Key Override, Models Registry, Token Limits, Jev & Pipeline Logs)
router.get('/settings/ai', async (_req: AuthenticatedRequest, res) => {
  invalidateAllPlatformCaches();
  const runtime = await getResolvedOpenRouterRuntime();
  res.setHeader('Cache-Control', 'no-store');
  res.json(buildAiSettingsPayload(runtime));
});

function sanitizeCustomModelsList(raw: unknown): Array<{
  id: string;
  label: string;
  provider?: string;
  notes?: string;
}> {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: Array<{ id: string; label: string; provider?: string; notes?: string }> = [];
  for (const m of raw) {
    if (!m || typeof m !== 'object') continue;
    const item = m as Record<string, unknown>;
    if (typeof item.id !== 'string' || !item.id.trim()) continue;
    const id = item.id.trim().slice(0, 120);
    const key = id.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id,
      label: String(item.label || id).trim().slice(0, 80) || id,
      provider: typeof item.provider === 'string' && item.provider.trim()
        ? item.provider.trim().slice(0, 50)
        : undefined,
      notes: typeof item.notes === 'string' && item.notes.trim()
        ? item.notes.trim().slice(0, 160)
        : undefined,
    });
    if (out.length >= 50) break;
  }
  return out;
}

function buildAiSettingsPayload(runtime: Awaited<ReturnType<typeof getResolvedOpenRouterRuntime>>) {
  return {
    keySource: runtime.keySource,
    maskedKey: runtime.maskedKey,
    hasDatabaseOverride: runtime.hasDatabaseOverride,
    hasEnvKey: runtime.hasEnvKey,
    consultation_model: runtime.consultationModel,
    utility_model: runtime.utilityModel,
    jev_classifier_enabled: runtime.jevClassifierEnabled,
    jev_model: runtime.jevModel,
    chatbot_pipeline_logging_enabled: runtime.pipelineLoggingEnabled,
    admin_inspector_capture_enabled: runtime.adminInspectorCaptureEnabled,
    custom_models: runtime.customModels,
    builtin_models: BUILTIN_MODEL_SUGGESTIONS,
    token_limits: runtime.tokenLimits,
    orchestration_stage_models: runtime.stageModelOverrides,
    resolved_stage_models: runtime.stageModels,
  };
}

router.put('/settings/ai', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const current = await getAiSettings();
  const {
    openrouter_api_key,
    consultation_model,
    utility_model,
    jev_classifier_enabled,
    jev_model,
    chatbot_pipeline_logging_enabled,
    admin_inspector_capture_enabled,
    custom_models,
    token_limits,
    orchestration_stage_models,
  } = req.body || {};

  let nextEncrypted = current.openrouter_api_key_encrypted ?? null;
  let nextLast4 = current.openrouter_api_key_last4 ?? null;

  if (typeof openrouter_api_key === 'string' && openrouter_api_key.trim()) {
    const cleanKey = openrouter_api_key.trim();
    if (cleanKey.length < 12) {
      res.status(400).json({ error: 'OpenRouter API key looks too short.' });
      return;
    }
    nextEncrypted = encryptSecret(cleanKey);
    nextLast4 = cleanKey.slice(-4);
  }

  const sanitizedCustomModels = Array.isArray(custom_models)
    ? sanitizeCustomModelsList(custom_models)
    : current.custom_models;

  const nextLimits = {
    chat_short:
      typeof token_limits?.chat_short === 'number' && token_limits.chat_short >= 100
        ? Math.min(8000, Math.round(token_limits.chat_short))
        : current.token_limits.chat_short,
    chat_detailed:
      typeof token_limits?.chat_detailed === 'number' && token_limits.chat_detailed >= 200
        ? Math.min(32768, Math.round(token_limits.chat_detailed))
        : current.token_limits.chat_detailed,
    companion_detailed:
      typeof token_limits?.companion_detailed === 'number' && token_limits.companion_detailed >= 400
        ? Math.min(16000, Math.round(token_limits.companion_detailed))
        : current.token_limits.companion_detailed,
    report_pass:
      typeof token_limits?.report_pass === 'number' && token_limits.report_pass >= 400
        ? Math.min(24000, Math.round(token_limits.report_pass))
        : current.token_limits.report_pass,
    utility:
      typeof token_limits?.utility === 'number' && token_limits.utility >= 100
        ? Math.min(4000, Math.round(token_limits.utility))
        : current.token_limits.utility,
    max_history_turns:
      typeof token_limits?.max_history_turns === 'number' && token_limits.max_history_turns >= 2
        ? Math.min(60, Math.round(token_limits.max_history_turns))
        : current.token_limits.max_history_turns,
  };

  const cleanStageSlug = (val: unknown, fallback: string | null | undefined): string | null => {
    if (val === null) return null;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed ? trimmed.slice(0, 120) : null;
    }
    return fallback || null;
  };

  const rawStageOv =
    orchestration_stage_models &&
    typeof orchestration_stage_models === 'object' &&
    !Array.isArray(orchestration_stage_models)
      ? (orchestration_stage_models as Record<string, unknown>)
      : null;

  const curStageOv = current.orchestration_stage_models || {};
  const nextStageModels = {
    framing: cleanStageSlug(rawStageOv?.framing, curStageOv.framing),
    investigation: cleanStageSlug(rawStageOv?.investigation, curStageOv.investigation),
    counter_analysis: cleanStageSlug(rawStageOv?.counter_analysis, curStageOv.counter_analysis),
    refine: cleanStageSlug(rawStageOv?.refine, curStageOv.refine),
    response_synthesis: cleanStageSlug(rawStageOv?.response_synthesis, curStageOv.response_synthesis),
    memory_extraction: cleanStageSlug(rawStageOv?.memory_extraction, curStageOv.memory_extraction),
  };

  const nextConfig = {
    openrouter_api_key_encrypted: nextEncrypted,
    openrouter_api_key_last4: nextLast4,
    consultation_model:
      typeof consultation_model === 'string' && consultation_model.trim()
        ? consultation_model.trim()
        : current.consultation_model,
    utility_model:
      typeof utility_model === 'string' && utility_model.trim()
        ? utility_model.trim()
        : current.utility_model,
    jev_classifier_enabled:
      typeof jev_classifier_enabled === 'boolean'
        ? jev_classifier_enabled
        : current.jev_classifier_enabled,
    jev_model:
      typeof jev_model === 'string' && jev_model.trim()
        ? jev_model.trim().slice(0, 120)
        : current.jev_model,
    chatbot_pipeline_logging_enabled:
      typeof chatbot_pipeline_logging_enabled === 'boolean'
        ? chatbot_pipeline_logging_enabled
        : current.chatbot_pipeline_logging_enabled,
    admin_inspector_capture_enabled:
      typeof admin_inspector_capture_enabled === 'boolean'
        ? admin_inspector_capture_enabled
        : Boolean(current.admin_inspector_capture_enabled ?? true),
    custom_models: sanitizedCustomModels,
    token_limits: nextLimits,
    orchestration_stage_models: nextStageModels,
  };

  const saved = await savePlatformSetting('ai_config', nextConfig, req.appUser.id);
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to save AI settings.' });
    return;
  }

  const runtime = await getResolvedOpenRouterRuntime();
  res.json({
    saved: true,
    keySource: runtime.keySource,
    maskedKey: runtime.maskedKey,
    hasDatabaseOverride: runtime.hasDatabaseOverride,
    hasEnvKey: runtime.hasEnvKey,
    consultation_model: runtime.consultationModel,
    utility_model: runtime.utilityModel,
    jev_classifier_enabled: runtime.jevClassifierEnabled,
    jev_model: runtime.jevModel,
    chatbot_pipeline_logging_enabled: runtime.pipelineLoggingEnabled,
    admin_inspector_capture_enabled: runtime.adminInspectorCaptureEnabled,
    custom_models: runtime.customModels,
    builtin_models: BUILTIN_MODEL_SUGGESTIONS,
    token_limits: runtime.tokenLimits,
    orchestration_stage_models: runtime.stageModelOverrides,
    resolved_stage_models: runtime.stageModels,
  });
});

router.delete('/settings/ai/key', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const current = await getAiSettings();
  const saved = await savePlatformSetting(
    'ai_config',
    {
      ...current,
      openrouter_api_key_encrypted: null,
      openrouter_api_key_last4: null,
    },
    req.appUser.id
  );
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to clear API key override.' });
    return;
  }
  const runtime = await getResolvedOpenRouterRuntime();
  res.json({
    cleared: true,
    keySource: runtime.keySource,
    maskedKey: runtime.maskedKey,
    hasDatabaseOverride: runtime.hasDatabaseOverride,
    hasEnvKey: runtime.hasEnvKey,
  });
});

router.post('/settings/ai/test', async (req: AuthenticatedRequest, res) => {
  const { openrouter_api_key, model } = req.body || {};
  const result = await testOpenRouterConnection({
    overrideApiKey: typeof openrouter_api_key === 'string' ? openrouter_api_key : null,
    model: typeof model === 'string' ? model : null,
  });
  res.json(result);
});

router.post('/settings/ai/custom-models', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const raw = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
  const id = typeof raw.id === 'string' ? raw.id.trim().slice(0, 120) : '';
  if (!id) {
    res.status(400).json({ error: 'OpenRouter Model ID is required.' });
    return;
  }
  const current = await getAiSettings();
  const existingList = Array.isArray(current.custom_models) ? current.custom_models : [];
  if (existingList.some((m) => m.id.toLowerCase() === id.toLowerCase())) {
    res.status(409).json({ error: `Model "${id}" is already registered.` });
    return;
  }
  const nextCustomModels = sanitizeCustomModelsList([
    ...existingList,
    {
      id,
      label: typeof raw.label === 'string' && raw.label.trim() ? raw.label.trim() : id,
      provider: typeof raw.provider === 'string' ? raw.provider.trim() : undefined,
      notes: typeof raw.notes === 'string' ? raw.notes.trim() : undefined,
    },
  ]);

  // Registration ≠ Assignment: preserve active consultation/utility/stage models untouched
  const saved = await savePlatformSetting(
    'ai_config',
    {
      ...current,
      custom_models: nextCustomModels,
    },
    req.appUser.id
  );
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to register custom model.' });
    return;
  }
  const runtime = await getResolvedOpenRouterRuntime();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    saved: true,
    addedModelId: id,
    ...buildAiSettingsPayload(runtime),
  });
});

router.delete('/settings/ai/custom-models', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const rawBody = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
  const idRaw =
    typeof rawBody.id === 'string'
      ? rawBody.id
      : typeof req.query.id === 'string'
        ? req.query.id
        : '';
  const id = idRaw.trim();
  if (!id) {
    res.status(400).json({ error: 'Model ID is required to remove a custom model.' });
    return;
  }

  const current = await getAiSettings();
  const nextCustomModels = sanitizeCustomModelsList(
    (Array.isArray(current.custom_models) ? current.custom_models : []).filter(
      (m) => m.id.toLowerCase() !== id.toLowerCase()
    )
  );

  // Removal only unregisters from custom registry; never mutates active assignments
  const saved = await savePlatformSetting(
    'ai_config',
    {
      ...current,
      custom_models: nextCustomModels,
    },
    req.appUser.id
  );
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to remove custom model.' });
    return;
  }
  const runtime = await getResolvedOpenRouterRuntime();
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    removed: true,
    removedModelId: id,
    ...buildAiSettingsPayload(runtime),
  });
});

router.post('/settings/ai/test-model', async (req: AuthenticatedRequest, res) => {
  const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
  const model = typeof body.model === 'string' ? body.model.trim().slice(0, 120) : '';
  if (!model) {
    res.status(400).json({ error: 'Model slug is required.' });
    return;
  }
  const rawEffort = body.reasoningEffort;
  const reasoningEffort =
    rawEffort === 'auto' || rawEffort === 'low' || rawEffort === 'medium' || rawEffort === 'high' || rawEffort === 'none'
      ? rawEffort
      : 'low';
  const result = await testOpenRouterModel({
    model,
    overrideApiKey: typeof body.openrouter_api_key === 'string' ? body.openrouter_api_key : null,
    reasoningEffort,
    probeReasoning: body.probeReasoning !== false,
  });
  res.setHeader('Cache-Control', 'no-store');
  res.json(result);
});

interface ModelOverrideAuditItem {
  scope:
    | 'stage'
    | 'guide'
    | 'system_prompt'
    | 'prompt_recipe'
    | 'companion'
    | 'report'
    | 'mini_app_default'
    | 'mini_app';
  key: string;
  label: string;
  category: string;
  modelId: string;
  isRetired: boolean;
  isActive: boolean;
  detail: string;
}

const STAGE_LABELS: Record<string, string> = {
  framing: 'Stage: Framing & Depth Plan (O01–O04)',
  investigation: 'Stage: Blind Investigation Lenses (O07)',
  counter_analysis: 'Stage: Counter-Analysis (O09)',
  refine: 'Stage: REFINE Adjudication (O10)',
  response_synthesis: 'Stage: Expression & Synthesis',
  memory_extraction: 'Stage: Memory Extraction (O11)',
};

async function collectModelOverrideAudit() {
  invalidateAllPlatformCaches();
  invalidatePromptCache();
  invalidateCompanionsCache();
  invalidateRecipesCache();

  const supabaseAdmin = getSupabaseAdmin();
  const [runtime, perGuideMap, miniAppsCfg, recipes] = await Promise.all([
    getResolvedOpenRouterRuntime(),
    getPerGuideChatbotConfig(),
    getMiniAppsConfig(),
    getPromptRecipes(),
  ]);

  const items: ModelOverrideAuditItem[] = [];

  // 1. Orchestration stage model overrides
  for (const [stageKey, modelId] of Object.entries(runtime.stageModelOverrides || {})) {
    if (typeof modelId === 'string' && modelId.trim()) {
      const clean = modelId.trim();
      items.push({
        scope: 'stage',
        key: stageKey,
        label: STAGE_LABELS[stageKey] || `Stage: ${stageKey}`,
        category: 'Orchestration Stage',
        modelId: clean,
        isRetired: isRetiredOpenRouterModel(clean),
        isActive: true,
        detail: `Overrides ${
          stageKey === 'framing' || stageKey === 'memory_extraction'
            ? 'Utility Model'
            : 'Consultation Model'
        } for ${stageKey}`,
      });
    }
  }

  // 2. Per-guide chatbot config overrides
  for (const [guideSlug, cfg] of Object.entries(perGuideMap || {})) {
    if (cfg && typeof cfg.model_id === 'string' && cfg.model_id.trim()) {
      const clean = cfg.model_id.trim();
      const meta = isValidGuideSlug(guideSlug) ? getGuideCatalogMeta(guideSlug) : null;
      items.push({
        scope: 'guide',
        key: guideSlug,
        label: meta?.displayName || guideSlug,
        category: 'Chatbot Guide Config',
        modelId: clean,
        isRetired: isRetiredOpenRouterModel(clean),
        isActive: true,
        detail: `per_guide_chatbot_config[${guideSlug}]`,
      });
    }
  }

  // 3. Mini-apps default & per-app overrides (inherit Utility Model when cleared)
  if (typeof miniAppsCfg.default_model_id === 'string' && miniAppsCfg.default_model_id.trim()) {
    const clean = miniAppsCfg.default_model_id.trim();
    items.push({
      scope: 'mini_app_default',
      key: 'default_model_id',
      label: 'Mini-Apps Default Model',
      category: 'Mini-Apps',
      modelId: clean,
      isRetired: isRetiredOpenRouterModel(clean),
      isActive: true,
      detail: 'mini_apps_config.default_model_id · Inherits Utility Model when cleared',
    });
  }
  for (const [appSlug, ov] of Object.entries(miniAppsCfg.overrides || {})) {
    if (ov && typeof ov.model_id === 'string' && ov.model_id.trim()) {
      const clean = ov.model_id.trim();
      items.push({
        scope: 'mini_app',
        key: appSlug,
        label: `Mini-App: ${appSlug}`,
        category: 'Mini-Apps',
        modelId: clean,
        isRetired: isRetiredOpenRouterModel(clean),
        isActive: ov.enabled !== false,
        detail: `mini_apps_config.overrides[${appSlug}] · Inherits Utility Model when cleared`,
      });
    }
  }

  // 4. Prompt recipes (inherit Consultation Model when cleared)
  for (const recipe of recipes) {
    if (typeof recipe.model_id === 'string' && recipe.model_id.trim()) {
      const clean = recipe.model_id.trim();
      items.push({
        scope: 'prompt_recipe',
        key: recipe.id,
        label: recipe.name || recipe.slug,
        category: 'Prompt Recipe',
        modelId: clean,
        isRetired: isRetiredOpenRouterModel(clean),
        isActive: recipe.is_active !== false,
        detail: `Target: ${recipe.target_type}${recipe.target_slug ? ` (${recipe.target_slug})` : ''} · Inherits Consultation Model when cleared`,
      });
    }
  }

  // 5. DB tables: system_prompts, companions, report_catalog (lightweight column selects only)
  if (supabaseAdmin) {
    const [promptsRes, companionsRes, reportsRes] = await Promise.all([
      supabaseAdmin
        .from('system_prompts')
        .select('id, slug, display_name, category, model_id, is_active')
        .not('model_id', 'is', null),
      supabaseAdmin
        .from('companions')
        .select('id, slug, name, model_id, is_active')
        .not('model_id', 'is', null),
      supabaseAdmin
        .from('report_catalog')
        .select('id, slug, name, model_id, is_active')
        .not('model_id', 'is', null),
    ]);

    if (!promptsRes.error && Array.isArray(promptsRes.data)) {
      for (const row of promptsRes.data) {
        const clean = typeof row.model_id === 'string' ? row.model_id.trim() : '';
        if (!clean) continue;
        const promptSlug = String(row.slug || '');
        const isUtilityPrompt =
          row.category === 'tool' ||
          ['clarity_helper', 'memory_summarizer', 'life_context_extractor', 'title_generator', 'followup_generator'].includes(
            promptSlug
          );
        items.push({
          scope: 'system_prompt',
          key: String(row.id),
          label: String(row.display_name || row.slug),
          category: `Prompt (${row.category || 'system'})`,
          modelId: clean,
          isRetired: isRetiredOpenRouterModel(clean),
          isActive: row.is_active !== false,
          detail: `system_prompts[${promptSlug}] · Inherits ${
            isUtilityPrompt ? 'Utility Model' : 'Consultation Model'
          } when cleared`,
        });
      }
    }

    if (!companionsRes.error && Array.isArray(companionsRes.data)) {
      for (const row of companionsRes.data) {
        const clean = typeof row.model_id === 'string' ? row.model_id.trim() : '';
        if (!clean) continue;
        items.push({
          scope: 'companion',
          key: String(row.id),
          label: String(row.name || row.slug),
          category: 'Companion Persona',
          modelId: clean,
          isRetired: isRetiredOpenRouterModel(clean),
          isActive: row.is_active !== false,
          detail: `companions[${row.slug}]`,
        });
      }
    }

    if (!reportsRes.error && Array.isArray(reportsRes.data)) {
      for (const row of reportsRes.data) {
        const clean = typeof row.model_id === 'string' ? row.model_id.trim() : '';
        if (!clean) continue;
        items.push({
          scope: 'report',
          key: String(row.id),
          label: String(row.name || row.slug),
          category: 'Report Catalog',
          modelId: clean,
          isRetired: isRetiredOpenRouterModel(clean),
          isActive: row.is_active !== false,
          detail: `report_catalog[${row.slug}]`,
        });
      }
    }
  }

  return {
    consultationModel: runtime.consultationModel,
    utilityModel: runtime.utilityModel,
    consultationIsRetired: isRetiredOpenRouterModel(runtime.consultationModel),
    utilityIsRetired: isRetiredOpenRouterModel(runtime.utilityModel),
    totalOverrides: items.length,
    retiredCount: items.filter((i) => i.isRetired).length,
    overrides: items,
  };
}

router.get('/settings/ai/overrides', async (_req: AuthenticatedRequest, res) => {
  try {
    const audit = await collectModelOverrideAudit();
    res.setHeader('Cache-Control', 'no-store');
    res.json(audit);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to audit model overrides',
    });
  }
});

router.post('/settings/ai/overrides/reconcile', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!req.appUser || !supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { action, targetModel, targets } = req.body || {};
  if (action !== 'clear' && action !== 'replace') {
    res.status(400).json({ error: 'Invalid action; expected "clear" or "replace".' });
    return;
  }

  const cleanTargetModel =
    action === 'replace' && typeof targetModel === 'string' ? targetModel.trim().slice(0, 120) : '';
  if (action === 'replace' && !cleanTargetModel) {
    res.status(400).json({ error: 'targetModel is required when action is "replace".' });
    return;
  }
  const nextModelValue: string | null = action === 'clear' ? null : cleanTargetModel;

  const targetList = Array.isArray(targets)
    ? targets.filter(
        (t): t is { scope: string; key: string } =>
          Boolean(t && typeof t.scope === 'string' && typeof t.key === 'string' && t.key.trim())
      )
    : [];

  if (targetList.length === 0) {
    res.status(400).json({ error: 'Select at least one override target to reconcile.' });
    return;
  }

  const stageKeys = new Set<string>();
  const guideKeys = new Set<string>();
  const systemPromptIds = new Set<string>();
  const recipeIds = new Set<string>();
  const companionIds = new Set<string>();
  const reportIds = new Set<string>();
  let updateMiniAppDefault = false;
  const miniAppKeys = new Set<string>();

  for (const t of targetList) {
    const key = t.key.trim();
    if (t.scope === 'stage') stageKeys.add(key);
    else if (t.scope === 'guide') guideKeys.add(normalizeCouncilSlug(key));
    else if (t.scope === 'system_prompt') systemPromptIds.add(key);
    else if (t.scope === 'prompt_recipe') recipeIds.add(key);
    else if (t.scope === 'companion') companionIds.add(key);
    else if (t.scope === 'report') reportIds.add(key);
    else if (t.scope === 'mini_app_default') updateMiniAppDefault = true;
    else if (t.scope === 'mini_app') miniAppKeys.add(key);
  }

  let updatedCount = 0;

  // 1. Update orchestration_stage_models inside ai_config
  if (stageKeys.size > 0) {
    const currentAi = await getAiSettings();
    const curStage = { ...(currentAi.orchestration_stage_models || {}) } as Record<
      string,
      string | null
    >;
    let changed = false;
    for (const sk of stageKeys) {
      if (sk in curStage || ['framing', 'investigation', 'counter_analysis', 'refine', 'response_synthesis', 'memory_extraction'].includes(sk)) {
        curStage[sk] = nextModelValue;
        changed = true;
        updatedCount += 1;
      }
    }
    if (changed) {
      await savePlatformSetting(
        'ai_config',
        { ...currentAi, orchestration_stage_models: curStage },
        req.appUser.id
      );
    }
  }

  // 2. Update system_prompts & synchronize matching per_guide_chatbot_config
  const guideSyncIds = new Map<string, string | null>();
  if (systemPromptIds.size > 0) {
    const ids = Array.from(systemPromptIds);
    const { data: promptRows } = await supabaseAdmin
      .from('system_prompts')
      .select('id, slug')
      .in('id', ids);
    const { error: spErr } = await supabaseAdmin
      .from('system_prompts')
      .update({ model_id: nextModelValue, updated_at: new Date().toISOString() })
      .in('id', ids);
    if (!spErr && Array.isArray(promptRows)) {
      updatedCount += promptRows.length;
      for (const r of promptRows) {
        const gSlug = normalizeCouncilSlug(String(r.slug || ''));
        if (isValidGuideSlug(gSlug)) guideSyncIds.set(gSlug, nextModelValue);
      }
    }
  }

  // 3. Update per_guide_chatbot_config (+ keep system_prompts synced in reverse)
  if (guideKeys.size > 0 || guideSyncIds.size > 0) {
    const currentGuideMap = await getPerGuideChatbotConfig();
    const nextGuideMap: PerGuideChatbotConfigMap = { ...currentGuideMap };
    const reversePromptSlugs: string[] = [];

    for (const gKey of guideKeys) {
      if (isValidGuideSlug(gKey)) {
        nextGuideMap[gKey] = { ...(nextGuideMap[gKey] || {}), model_id: nextModelValue };
        updatedCount += 1;
        reversePromptSlugs.push(gKey);
      }
    }
    for (const [gSlug, val] of guideSyncIds.entries()) {
      nextGuideMap[gSlug as GuideSlug] = {
        ...(nextGuideMap[gSlug as GuideSlug] || {}),
        model_id: val,
      };
    }

    await savePlatformSetting('per_guide_chatbot_config', nextGuideMap, req.appUser.id);
    if (reversePromptSlugs.length > 0) {
      await supabaseAdmin
        .from('system_prompts')
        .update({ model_id: nextModelValue, updated_at: new Date().toISOString() })
        .in('slug', reversePromptSlugs);
    }
  }

  // 4. Update prompt_recipes
  if (recipeIds.size > 0) {
    const ids = Array.from(recipeIds);
    const { error: recErr } = await supabaseAdmin
      .from('prompt_recipes')
      .update({ model_id: nextModelValue, updated_at: new Date().toISOString() })
      .in('id', ids);
    if (!recErr) {
      updatedCount += ids.length;
    }
  }

  // 5. Update companions
  if (companionIds.size > 0) {
    const ids = Array.from(companionIds);
    const { error: compErr } = await supabaseAdmin
      .from('companions')
      .update({ model_id: nextModelValue, updated_at: new Date().toISOString() })
      .in('id', ids);
    if (!compErr) {
      updatedCount += ids.length;
    }
  }

  // 6. Update report_catalog
  if (reportIds.size > 0) {
    const ids = Array.from(reportIds);
    const { error: repErr } = await supabaseAdmin
      .from('report_catalog')
      .update({ model_id: nextModelValue, updated_at: new Date().toISOString() })
      .in('id', ids);
    if (!repErr) {
      updatedCount += ids.length;
    }
  }

  // 7. Update mini_apps_config
  if (updateMiniAppDefault || miniAppKeys.size > 0) {
    const currentMini = await getMiniAppsConfig();
    const nextOverrides = { ...(currentMini.overrides || {}) };
    if (updateMiniAppDefault) {
      updatedCount += 1;
    }
    for (const mKey of miniAppKeys) {
      nextOverrides[mKey] = { ...(nextOverrides[mKey] || {}), model_id: nextModelValue };
      updatedCount += 1;
    }
    await savePlatformSetting(
      'mini_apps_config',
      {
        ...currentMini,
        ...(updateMiniAppDefault ? { default_model_id: nextModelValue } : {}),
        overrides: nextOverrides,
      },
      req.appUser.id
    );
    invalidateMiniAppsRegistryCache();
    clearMiniAppsMemoryCache();
  }

  const [audit, runtime] = await Promise.all([
    collectModelOverrideAudit(),
    getResolvedOpenRouterRuntime(),
  ]);

  res.json({
    ok: true,
    updatedCount,
    audit,
    orchestration_stage_models: runtime.stageModelOverrides,
    resolved_stage_models: runtime.stageModels,
  });
});

// 8. Chatbot Control Deck Settings
router.get('/settings/chatbot', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  await ensureDefaultPromptsSeeded();

  const [
    config,
    suggestionsConfig,
    recipes,
    aiSettings,
    perGuideResolvedList,
    engineOverrides,
    playbookOverrides,
    birthChartConversion,
    promptsRes,
  ] = await Promise.all([
    getChatbotConfig(),
    getSuggestionsConfig(),
    getPromptRecipes(),
    getAiSettings(),
    Promise.all(GUIDE_SLUGS.map((slug) => getResolvedGuideConfig(slug))),
    getEnginePromptOverrides(),
    getPlaybookOverrides(),
    getBirthChartConversionConfig(),
    supabaseAdmin
      .from('system_prompts')
      .select('id, slug, category, display_name, subtitle, prompt_body, is_active, model_id, sort_order, version, updated_at')
      .order('display_name', { ascending: true }),
  ]);

  let promptRows: Array<{
    id: string;
    slug: string;
    category: string;
    display_name: string;
    subtitle: string | null;
    prompt_body?: string | null;
    is_active: boolean;
    model_id: string | null;
    sort_order: number | null;
    version?: number;
    updated_at?: string | null;
  }> = (promptsRes.data as any[]) || [];

  if (promptsRes.error) {
    const fallback = await supabaseAdmin
      .from('system_prompts')
      .select('id, slug, category, display_name, prompt_body, is_active');
    promptRows = ((fallback.data as any[]) || []).map((r) => ({
      ...r,
      subtitle: null,
      model_id: null,
      sort_order: 100,
    }));
  }

  const uiCategories = new Set(['expert', 'mode', 'learn', 'language', 'output']);
  const cleanedPrompts = promptRows
    .filter(
      (row) =>
        uiCategories.has(row.category) &&
        !(row.category === 'expert' && LEGACY_VEDIC_SUBSYSTEM_SLUGS.has(row.slug))
    )
    .map(({ prompt_body: _body, ...rest }) => rest);

  const guideSystemPrompts: Record<
    string,
    {
      id: string | null;
      slug: string;
      display_name: string;
      subtitle: string | null;
      prompt_body: string;
      default_prompt_body: string;
      model_id: string | null;
      is_active: boolean;
      version: number;
      updated_at: string | null;
    }
  > = {};

  for (const meta of ALL_GUIDE_CATALOG_META) {
    if (!meta.hasSystemPromptRow) continue;
    const dbRow = promptRows.find((r) => r.slug === meta.slug);
    const seed = ALL_DEFAULT_PROMPTS.find((p) => p.slug === meta.slug);
    guideSystemPrompts[meta.slug] = {
      id: dbRow?.id || null,
      slug: meta.slug,
      display_name: dbRow?.display_name || meta.displayName,
      subtitle: dbRow?.subtitle ?? meta.subtitle ?? null,
      prompt_body: dbRow?.prompt_body || seed?.prompt_body || '',
      default_prompt_body: seed?.prompt_body || '',
      model_id: dbRow?.model_id || null,
      is_active: dbRow ? dbRow.is_active !== false : true,
      version: dbRow?.version || 1,
      updated_at: dbRow?.updated_at || null,
    };
  }

  const builtInSlugSet = new Set<string>(GUIDE_SLUGS);
  const customGuideRows = promptRows.filter(
    (row) =>
      (row.category === 'expert' || row.category === 'learn') &&
      !builtInSlugSet.has(row.slug) &&
      !LEGACY_VEDIC_SUBSYSTEM_SLUGS.has(row.slug) &&
      isValidCustomGuideSlug(row.slug)
  );

  const customGuidesMeta: AnyGuideCatalogMeta[] = customGuideRows.map((row) =>
    buildCustomGuideCatalogMeta({
      slug: row.slug,
      displayName: row.display_name || row.slug,
      subtitle: row.subtitle,
    })
  );

  for (const row of customGuideRows) {
    guideSystemPrompts[row.slug] = {
      id: row.id || null,
      slug: row.slug,
      display_name: row.display_name || row.slug,
      subtitle: row.subtitle ?? null,
      prompt_body: row.prompt_body || '',
      default_prompt_body: row.prompt_body || '',
      model_id: row.model_id || null,
      is_active: row.is_active !== false,
      version: row.version || 1,
      updated_at: row.updated_at || null,
    };
  }

  const customGuideResolvedList = await Promise.all(
    customGuideRows.map((row) =>
      getResolvedGuideConfig(row.slug, {
        displayName: row.display_name || row.slug,
        subtitle: row.subtitle,
      })
    )
  );

  const allGuidesMeta: AnyGuideCatalogMeta[] = [
    ...ALL_GUIDE_CATALOG_META,
    ...customGuidesMeta,
  ];

  const libraryPrompts = promptRows
    .filter(
      (row) =>
        row.is_active !== false &&
        !LEGACY_VEDIC_SUBSYSTEM_SLUGS.has(row.slug) &&
        Boolean(row.prompt_body && row.prompt_body.trim())
    )
    .map((row) => ({
      id: row.id,
      slug: row.slug,
      category: row.category,
      display_name: row.display_name,
      subtitle: row.subtitle,
      prompt_body: row.prompt_body || '',
    }));

  const perGuideConfigs: Record<string, Awaited<ReturnType<typeof getResolvedGuideConfig>>> = {};
  for (const resolved of [...perGuideResolvedList, ...customGuideResolvedList]) {
    perGuideConfigs[resolved.slug] = resolved;
  }

  const masterPrompts = promptRows
    .filter((row) => row.category === 'master_prompts' || row.slug === 'vedic_astrologer')
    .sort((a, b) => {
      if (a.category === 'master_prompts' && b.category !== 'master_prompts') return -1;
      if (a.category !== 'master_prompts' && b.category === 'master_prompts') return 1;
      return a.display_name.localeCompare(b.display_name);
    })
    .map((row) => ({
      id: row.id,
      slug: row.slug,
      category: row.category,
      display_name: row.display_name,
      subtitle: row.subtitle,
      is_active: row.is_active !== false,
      version: row.version ?? 1,
      updated_at: row.updated_at || null,
      char_count: typeof row.prompt_body === 'string' ? row.prompt_body.length : 0,
    }));

  const outputFormatPrompts = promptRows
    .filter((row) => row.category === 'output' && row.slug.startsWith('aci_format_'))
    .sort((a, b) => a.display_name.localeCompare(b.display_name))
    .map((row) => ({
      id: row.id,
      slug: row.slug,
      category: row.category,
      display_name: row.display_name,
      subtitle: row.subtitle,
      is_active: row.is_active !== false,
      version: row.version ?? 1,
      updated_at: row.updated_at || null,
      char_count: typeof row.prompt_body === 'string' ? row.prompt_body.length : 0,
    }));

  const toolSlugs = ['question_generator', 'prompt_expander', 'prompt_optimizer'] as const;
  const toolPrompts = toolSlugs.map((slug) => {
    const dbRow = promptRows.find((r) => r.slug === slug);
    const seed = ALL_DEFAULT_PROMPTS.find((p) => p.slug === slug);
    return {
      id: dbRow?.id || null,
      slug,
      display_name:
        slug === 'question_generator'
          ? 'Discover'
          : slug === 'prompt_expander'
            ? 'Expand'
            : 'Refine',
      legacy_name: dbRow?.display_name || seed?.display_name || slug,
      subtitle: dbRow?.subtitle ?? seed?.subtitle ?? null,
      prompt_body: dbRow?.prompt_body || seed?.prompt_body || '',
      default_prompt_body: seed?.prompt_body || '',
      model_id: dbRow?.model_id || null,
      is_active: dbRow ? dbRow.is_active !== false : true,
      version: dbRow?.version ?? 1,
      updated_at: dbRow?.updated_at || null,
    };
  });

  const resolvedAiRuntime = await getResolvedOpenRouterRuntime();

  res.json({
    config,
    suggestionsConfig,
    pipelineLoggingEnabled: Boolean(aiSettings.chatbot_pipeline_logging_enabled),
    aiRuntime: {
      consultationModel: resolvedAiRuntime.consultationModel,
      utilityModel: resolvedAiRuntime.utilityModel,
      jevClassifierEnabled: resolvedAiRuntime.jevClassifierEnabled,
      jevModel: resolvedAiRuntime.jevModel,
      tokenLimits: resolvedAiRuntime.tokenLimits,
      stageModelOverrides: resolvedAiRuntime.stageModelOverrides,
      keySource: resolvedAiRuntime.keySource,
      maskedKey: resolvedAiRuntime.maskedKey,
    },
    defaultConversationalRules: DEFAULT_CONVERSATIONAL_RULES,
    defaultSuggestionsConfig: DEFAULT_SUGGESTIONS_CONFIG,
    prompts: cleanedPrompts,
    toolPrompts,
    recipes,
    guidesMeta: allGuidesMeta,
    perGuideConfigs,
    guideSystemPrompts,
    libraryPrompts,
    masterPrompts,
    outputFormatPrompts,
    enginePrompts: {
      overrides: engineOverrides,
      defaults: getEnginePromptDefaultsBundle(),
    },
    playbookOverrides,
    canonicalPlaybooks: getPlaybooksCatalogSummary(),
    birthChartConversion,
    birthChartDefaults: DEFAULT_BIRTH_CHART_CONVERSION_CONFIG,
  });
});

router.put('/settings/chatbot', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const current = await getChatbotConfig();
  const body = req.body || {};

  const nextConfig = {
    welcome_title:
      typeof body.welcome_title === 'string' && body.welcome_title.trim()
        ? body.welcome_title.trim().slice(0, 120)
        : current.welcome_title,
    welcome_subtitle:
      typeof body.welcome_subtitle === 'string'
        ? body.welcome_subtitle.trim().slice(0, 280)
        : current.welcome_subtitle,
    general_ready_message:
      typeof body.general_ready_message === 'string' && body.general_ready_message.trim()
        ? body.general_ready_message.trim().slice(0, 400)
        : current.general_ready_message,
    composer_placeholder:
      typeof body.composer_placeholder === 'string' && body.composer_placeholder.trim()
        ? body.composer_placeholder.trim().slice(0, 180)
        : current.composer_placeholder,
    default_expert:
      typeof body.default_expert === 'string' && body.default_expert.trim()
        ? normalizeCouncilSlug(body.default_expert)
        : current.default_expert,
    default_mode:
      typeof body.default_mode === 'string' && body.default_mode.trim()
        ? body.default_mode.trim()
        : current.default_mode,
    default_output:
      typeof body.default_output === 'string' && body.default_output.trim()
        ? body.default_output.trim()
        : current.default_output,
    default_language:
      typeof body.default_language === 'string' && body.default_language.trim()
        ? body.default_language.trim()
        : current.default_language,
    default_tone:
      body.default_tone === 'friendly' || body.default_tone === 'technical'
        ? body.default_tone
        : current.default_tone,
    default_response_length:
      body.default_response_length === 'short' || body.default_response_length === 'detailed'
        ? body.default_response_length
        : current.default_response_length,
    chat_numeric_font:
      typeof body.chat_numeric_font === 'string' &&
      ['dm_sans', 'inter', 'plus_jakarta', 'roboto', 'cormorant', 'jetbrains_mono'].includes(
        body.chat_numeric_font
      )
        ? body.chat_numeric_font
        : current.chat_numeric_font,
    expert_order: Array.isArray(body.expert_order)
      ? Array.from(new Set(body.expert_order.map((s) => normalizeCouncilSlug(String(s))).filter(Boolean)))
      : current.expert_order,
    mode_order: Array.isArray(body.mode_order)
      ? body.mode_order.map(String).filter(Boolean)
      : current.mode_order,
    language_order: Array.isArray(body.language_order)
      ? body.language_order.map(String).filter(Boolean)
      : current.language_order,
    features: {
      ...current.features,
      ...(body.features && typeof body.features === 'object' ? body.features : {}),
    },
    conversational_rules:
      typeof body.conversational_rules === 'string' && body.conversational_rules.trim()
        ? body.conversational_rules.trim().slice(0, 4000)
        : current.conversational_rules,
    vedic_execution_mode:
      body.vedic_execution_mode === 'direct_ci' ||
      body.vedic_execution_mode === 'adaptive_ci' ||
      body.vedic_execution_mode === 'legacy_o01_o12'
        ? body.vedic_execution_mode
        : current.vedic_execution_mode ?? 'legacy_o01_o12',
    direct_ci_master_prompt_slug:
      typeof body.direct_ci_master_prompt_slug === 'string'
        ? body.direct_ci_master_prompt_slug.trim().slice(0, 140)
        : current.direct_ci_master_prompt_slug ?? '',
    direct_ci_default_representation:
      body.direct_ci_default_representation === 'micro' ||
      body.direct_ci_default_representation === 'domain' ||
      body.direct_ci_default_representation === 'full'
        ? body.direct_ci_default_representation
        : current.direct_ci_default_representation ?? 'micro',
    direct_ci_strict_no_legacy_fallback:
      typeof body.direct_ci_strict_no_legacy_fallback === 'boolean'
        ? body.direct_ci_strict_no_legacy_fallback
        : current.direct_ci_strict_no_legacy_fallback ?? true,
    direct_ci_allow_domain_escalation:
      typeof body.direct_ci_allow_domain_escalation === 'boolean'
        ? body.direct_ci_allow_domain_escalation
        : current.direct_ci_allow_domain_escalation ?? true,
    adaptive_ci_config:
      body.adaptive_ci_config !== undefined
        ? sanitizeAdaptiveCiConfig(body.adaptive_ci_config)
        : current.adaptive_ci_config,
  };

  const saved = await savePlatformSetting('chatbot_config', nextConfig, req.appUser.id);
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to save chatbot settings.' });
    return;
  }

  invalidatePromptCache();
  res.json({ saved: true, config: nextConfig });
});

// ============================================================================
// Adaptive CI — Readiness & Permanent Live "Test Jev Router" Diagnostic Routes
// ============================================================================

router.get('/adaptive-ci/readiness', async (req: AuthenticatedRequest, res) => {
  try {
    const chatbotConfig = await getChatbotConfig();
    const adaptiveConfig = sanitizeAdaptiveCiConfig(chatbotConfig.adaptive_ci_config);
    const guideSlug =
      typeof req.query.guideSlug === 'string' && req.query.guideSlug.trim()
        ? req.query.guideSlug.trim()
        : null;
    const readiness = await evaluateAdaptiveCiReadiness(adaptiveConfig, { guideSlug });
    res.json({
      vedicExecutionMode: chatbotConfig.vedic_execution_mode || 'legacy_o01_o12',
      readiness,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to evaluate Adaptive CI readiness.',
    });
  }
});

router.post('/adaptive-ci/test-jev', async (req: AuthenticatedRequest, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const chatbotConfig = await getChatbotConfig();
    const adaptiveConfig: AdaptiveCiConfig = sanitizeAdaptiveCiConfig(
      chatbotConfig.adaptive_ci_config
    );

    const rawQuestions: string[] = [];
    if (Array.isArray(body.questions)) {
      for (const q of body.questions) {
        if (typeof q === 'string' && q.trim()) rawQuestions.push(q.trim().slice(0, 1800));
        if (rawQuestions.length >= 10) break;
      }
    } else if (typeof body.question === 'string' && body.question.trim()) {
      rawQuestions.push(body.question.trim().slice(0, 1800));
    }

    if (rawQuestions.length === 0) {
      res.status(400).json({ error: 'Provide a question or up to 10 questions to test.' });
      return;
    }

    const historyTurns: AdaptiveCiHistoryTurn[] = Array.isArray(body.historyTurns)
      ? body.historyTurns
          .filter(
            (t): t is Record<string, unknown> =>
              Boolean(t) && typeof t === 'object' && typeof (t as Record<string, unknown>).content === 'string'
          )
          .slice(-6)
          .map((t): AdaptiveCiHistoryTurn => ({
            role: t.role === 'assistant' ? 'assistant' : 'user',
            content: String(t.content).trim().slice(0, 400),
          }))
          .filter((t) => t.content.length > 0)
      : [];

    // Allow testing unsaved routing-description overrides without mutating DB config.
    let cartridgeList: AdaptiveCiCartridgeEntry[] = adaptiveConfig.cartridges;
    let usingOverrides = false;
    if (Array.isArray(body.cartridgeOverrides) && body.cartridgeOverrides.length > 0) {
      const cleaned: AdaptiveCiCartridgeEntry[] = [];
      for (let i = 0; i < body.cartridgeOverrides.length; i++) {
        const entry = sanitizeAdaptiveCiCartridgeEntry(body.cartridgeOverrides[i], i);
        if (entry) cleaned.push(entry);
      }
      if (cleaned.length > 0) {
        cartridgeList = cleaned;
        usingOverrides = true;
      }
    }

    const skipDbBodyCheck = body.skipDbBodyCheck === true && usingOverrides;
    const metaMap = skipDbBodyCheck
      ? null
      : await fetchSystemPromptMetaMapForSlugs(cartridgeList.map((c) => c.slug));

    const maxSpecialists =
      typeof body.maxSpecialists === 'number' && Number.isFinite(body.maxSpecialists)
        ? Math.max(0, Math.min(6, Math.round(body.maxSpecialists)))
        : adaptiveConfig.max_specialists;
    const timeoutMs =
      typeof body.timeoutMs === 'number' && Number.isFinite(body.timeoutMs)
        ? Math.max(500, Math.min(10000, Math.round(body.timeoutMs)))
        : adaptiveConfig.jev_timeout_ms;
    const modelOverride =
      typeof body.model === 'string' && body.model.trim()
        ? body.model.trim().slice(0, 140)
        : adaptiveConfig.jev_model || null;

    const routerCartridges = cartridgeList.map((c) => ({
      slug: c.slug,
      label: c.label,
      routingDescription: c.routingDescription,
      mandatory: c.mandatory,
      enabled: c.enabled,
      published: c.published,
      charCount: skipDbBodyCheck ? 1 : metaMap?.get(c.slug)?.char_count ?? 0,
    }));

    const results = [];
    for (const q of rawQuestions) {
      const routing = await classifyAdaptiveCiRouting({
        userPrompt: q,
        historyTurns,
        cartridges: routerCartridges,
        maxSpecialists,
        timeoutMs,
        model: modelOverride,
        jevEnabled:
          typeof body.jevEnabled === 'boolean' ? body.jevEnabled : adaptiveConfig.jev_enabled,
      });
      results.push({
        question: q,
        routing,
      });
    }

    res.json({
      testedAt: new Date().toISOString(),
      usingOverrides,
      skipDbBodyCheck,
      maxSpecialists,
      timeoutMs,
      historyTurnsCount: historyTurns.length,
      eligibleCatalogue: results[0]?.routing.eligibleCatalogue || [],
      catalogueVersion: results[0]?.routing.catalogueVersion || null,
      results,
      note: 'Diagnostic routing test only — no astrological consultation executed and no credits deducted.',
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to test Jev router.',
    });
  }
});

router.put('/settings/chatbot/guide/:guideSlug', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!req.appUser || !supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rawSlug = normalizeCouncilSlug(String(req.params.guideSlug || '').trim());
  const isBuiltIn = isValidGuideSlug(rawSlug);
  let customRow: { id: string; slug: string; display_name: string; subtitle: string | null } | null = null;
  if (!isBuiltIn) {
    if (!isValidCustomGuideSlug(rawSlug)) {
      res.status(400).json({ error: 'Unknown guide slug.' });
      return;
    }
    const { data: found } = await supabaseAdmin
      .from('system_prompts')
      .select('id, slug, display_name, subtitle')
      .eq('slug', rawSlug)
      .in('category', ['expert', 'learn'])
      .maybeSingle();
    if (!found) {
      res.status(404).json({ error: 'Astrologer guide not found.' });
      return;
    }
    customRow = found;
  }
  const guideSlug: string = rawSlug;
  const meta: AnyGuideCatalogMeta = isBuiltIn
    ? getGuideCatalogMeta(guideSlug)
    : buildCustomGuideCatalogMeta({
        slug: guideSlug,
        displayName: customRow?.display_name || guideSlug,
        subtitle: customRow?.subtitle ?? null,
      });
  const body = req.body || {};

  const currentMap = await getPerGuideChatbotConfig();
  const prevEntry: GuideChatbotOverride = currentMap[guideSlug] || {};
  const nextEntry: GuideChatbotOverride = { ...prevEntry };

  if (typeof body.welcome_title === 'string') {
    nextEntry.welcome_title = body.welcome_title.trim().slice(0, 120);
  }
  if (typeof body.welcome_subtitle === 'string') {
    nextEntry.welcome_subtitle = body.welcome_subtitle.trim().slice(0, 400);
  }
  if (typeof body.general_ready_message === 'string') {
    nextEntry.general_ready_message = body.general_ready_message.trim().slice(0, 400);
  }
  if (typeof body.composer_placeholder === 'string') {
    nextEntry.composer_placeholder = body.composer_placeholder.trim().slice(0, 200);
  }
  if (typeof body.chat_style === 'string') {
    nextEntry.chat_style = normalizeChatStyle(body.chat_style, meta.defaultChatStyle);
  }
  if (body.avatar_url !== undefined) {
    if (body.avatar_url === null || (typeof body.avatar_url === 'string' && !body.avatar_url.trim())) {
      nextEntry.avatar_url = null;
    } else if (typeof body.avatar_url === 'string') {
      const rawUrl = body.avatar_url.trim();
      if (rawUrl.startsWith('data:')) {
        const validated = validateAndNormalizeImageDataUrl(rawUrl, 'Display picture');
        if (validated.ok === false) {
          res.status(400).json({ error: validated.error || 'Invalid display picture image.' });
          return;
        }
        nextEntry.avatar_url = validated.dataUrl;
      } else if (/^(https?:\/\/|\/)/.test(rawUrl) && rawUrl.length <= 1000) {
        nextEntry.avatar_url = rawUrl;
      } else {
        res.status(400).json({ error: 'Invalid display picture URL.' });
        return;
      }
    } else {
      res.status(400).json({ error: 'Invalid display picture value.' });
      return;
    }
  }
  if (body.features && typeof body.features === 'object') {
    const f = body.features as Record<string, unknown>;
    nextEntry.features = {
      ...(prevEntry.features || {}),
      ...(typeof f.voice_input === 'boolean' ? { voice_input: f.voice_input } : {}),
      ...(typeof f.listen_tts === 'boolean' ? { listen_tts: f.listen_tts } : {}),
      ...(typeof f.whatsapp_share === 'boolean' ? { whatsapp_share: f.whatsapp_share } : {}),
      ...(typeof f.attachments === 'boolean' ? { attachments: f.attachments } : {}),
      ...(typeof f.quick_tools === 'boolean' ? { quick_tools: f.quick_tools } : {}),
      ...(typeof f.followups === 'boolean' ? { followups: f.followups } : {}),
      ...(typeof f.auto_intake === 'boolean' ? { auto_intake: f.auto_intake } : {}),
      ...(typeof f.memory_summary === 'boolean' ? { memory_summary: f.memory_summary } : {}),
    };
  }
  if (Array.isArray(body.modular_rules)) {
    const cleanedRules: ModularRuleBlock[] = [];
    for (let i = 0; i < Math.min(30, body.modular_rules.length); i++) {
      const item = body.modular_rules[i] as Record<string, unknown> | null;
      if (!item || typeof item !== 'object') continue;
      const title =
        typeof item.title === 'string' && item.title.trim()
          ? item.title.trim().slice(0, 140)
          : `Rule ${i + 1}`;
      const ruleBody = typeof item.body === 'string' ? item.body.trim().slice(0, 8000) : '';
      const id =
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim().slice(0, 80)
          : `rule_${i + 1}_${crypto.randomBytes(3).toString('hex')}`;
      cleanedRules.push({
        id,
        title,
        body: ruleBody,
        enabled: item.enabled !== false,
        source_slug:
          typeof item.source_slug === 'string' && item.source_slug.trim()
            ? item.source_slug.trim()
            : null,
        updated_at: new Date().toISOString(),
      });
    }
    nextEntry.modular_rules = cleanedRules;
  }
  if (body.suggestions && typeof body.suggestions === 'object') {
    const s = body.suggestions as Record<string, unknown>;
    nextEntry.suggestions = {
      ...(prevEntry.suggestions || {}),
      ...(typeof s.enabled === 'boolean' ? { enabled: s.enabled } : {}),
      ...(typeof s.followups_enabled === 'boolean'
        ? { followups_enabled: s.followups_enabled }
        : {}),
      ...(typeof s.deeper_analysis_enabled === 'boolean'
        ? { deeper_analysis_enabled: s.deeper_analysis_enabled }
        : {}),
      ...(typeof s.default_expanded === 'boolean'
        ? { default_expanded: s.default_expanded }
        : {}),
      ...(typeof s.max_followups === 'number' && s.max_followups >= 1
        ? { max_followups: Math.min(10, Math.round(s.max_followups)) }
        : {}),
      ...(typeof s.max_deeper_analysis === 'number' && s.max_deeper_analysis >= 1
        ? { max_deeper_analysis: Math.min(6, Math.round(s.max_deeper_analysis)) }
        : {}),
      ...(typeof s.followups_rules === 'string'
        ? { followups_rules: s.followups_rules.trim().slice(0, 4000) }
        : {}),
      ...(typeof s.deeper_analysis_rules === 'string'
        ? { deeper_analysis_rules: s.deeper_analysis_rules.trim().slice(0, 5000) }
        : {}),
    };
  }
  if (body.model_id !== undefined) {
    nextEntry.model_id =
      typeof body.model_id === 'string' && body.model_id.trim()
        ? body.model_id.trim()
        : null;
  }
  if (body.output_format_slug !== undefined) {
    nextEntry.output_format_slug =
      typeof body.output_format_slug === 'string' && body.output_format_slug.trim()
        ? body.output_format_slug.trim().slice(0, 140)
        : null;
  }
  if (body.discover_prompt_override !== undefined) {
    nextEntry.discover_prompt_override =
      typeof body.discover_prompt_override === 'string' && body.discover_prompt_override.trim()
        ? body.discover_prompt_override.trim().slice(0, 12000)
        : null;
  }

  const nextMap = { ...currentMap, [guideSlug]: nextEntry };
  const savedSetting = await savePlatformSetting(
    'per_guide_chatbot_config',
    nextMap,
    req.appUser.id
  );
  if (!savedSetting.ok) {
    res.status(400).json({ error: savedSetting.error || 'Failed to save guide settings.' });
    return;
  }

  let updatedSystemPrompt: Record<string, unknown> | null = null;
  if (meta.hasSystemPromptRow) {
    const hasRowUpdates =
      body.prompt_body !== undefined ||
      body.display_name !== undefined ||
      body.subtitle !== undefined ||
      body.model_id !== undefined ||
      body.is_active !== undefined;

    if (hasRowUpdates) {
      const { data: existingRow } = await supabaseAdmin
        .from('system_prompts')
        .select('*')
        .eq('slug', guideSlug)
        .maybeSingle();

      if (existingRow) {
        const prevHistory = Array.isArray(existingRow.previous_versions)
          ? existingRow.previous_versions
          : [];
        const nextBody =
          typeof body.prompt_body === 'string' ? body.prompt_body.trim() : existingRow.prompt_body;
        const bodyChanged =
          typeof body.prompt_body === 'string' && nextBody !== existingRow.prompt_body;

        const nextHistory = bodyChanged
          ? [
              {
                version: existingRow.version || 1,
                prompt_body: existingRow.prompt_body,
                archived_at: new Date().toISOString(),
              },
              ...prevHistory,
            ].slice(0, 20)
          : prevHistory;

        const updatePayload: Record<string, unknown> = {
          ...(typeof body.display_name === 'string' && body.display_name.trim()
            ? { display_name: body.display_name.trim() }
            : {}),
          ...(body.subtitle !== undefined
            ? {
                subtitle:
                  typeof body.subtitle === 'string' && body.subtitle.trim()
                    ? body.subtitle.trim()
                    : null,
              }
            : {}),
          ...(typeof body.prompt_body === 'string' ? { prompt_body: nextBody } : {}),
          ...(body.model_id !== undefined
            ? {
                model_id:
                  typeof body.model_id === 'string' && body.model_id.trim()
                    ? body.model_id.trim()
                    : null,
              }
            : {}),
          ...(typeof body.is_active === 'boolean' ? { is_active: body.is_active } : {}),
          version: bodyChanged ? (existingRow.version || 1) + 1 : existingRow.version || 1,
          previous_versions: nextHistory,
          updated_at: new Date().toISOString(),
        };

        const upRes = await supabaseAdmin
          .from('system_prompts')
          .update(updatePayload)
          .eq('id', existingRow.id)
          .select('id, slug, display_name, subtitle, prompt_body, model_id, is_active, version, updated_at')
          .single();

        if (!upRes.error && upRes.data) {
          updatedSystemPrompt = upRes.data as Record<string, unknown>;
        }
      }
    }
  } else if (
    body.clarity_helper_system_prompt !== undefined ||
    body.companion_constitution !== undefined ||
    body.companion_realism_baseline !== undefined ||
    body.companion_chart_presence_prompt !== undefined ||
    body.companion_return_greeting_prompt !== undefined ||
    body.companion_bond_extractor_prompt !== undefined ||
    body.profile_memory_extractor_prompt !== undefined ||
    body.companion_matcher_instructions !== undefined ||
    body.companion_archetypes !== undefined
  ) {
    const engineOverrides = await getEnginePromptOverrides();
    const nextEngine: EnginePromptOverrides = { ...engineOverrides };
    const companionScalarKeys = [
      'clarity_helper_system_prompt',
      'companion_constitution',
      'companion_realism_baseline',
      'companion_chart_presence_prompt',
      'companion_return_greeting_prompt',
      'companion_bond_extractor_prompt',
      'profile_memory_extractor_prompt',
      'companion_matcher_instructions',
    ] as const;
    for (const cKey of companionScalarKeys) {
      if (typeof body[cKey] === 'string') {
        const trimmed = (body[cKey] as string).trim();
        if (trimmed) {
          nextEngine[cKey] = trimmed.slice(0, 12000);
        } else {
          delete nextEngine[cKey];
        }
      }
    }
    if (Array.isArray(body.companion_archetypes)) {
      nextEngine.companion_archetypes = body.companion_archetypes;
    }
    await savePlatformSetting('engine_prompt_overrides', nextEngine, req.appUser.id);
  }

  invalidateAllPlatformCaches();
  invalidatePromptCache();
  const resolvedGuide = await getResolvedGuideConfig(guideSlug);

  res.json({
    saved: true,
    guideSlug,
    resolvedGuide,
    systemPrompt: updatedSystemPrompt,
  });
});

router.post('/settings/chatbot/guide/:guideSlug/reset', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!req.appUser || !supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rawSlug = normalizeCouncilSlug(String(req.params.guideSlug || '').trim());
  const isBuiltIn = isValidGuideSlug(rawSlug);
  let customRow: { id: string; slug: string; display_name: string; subtitle: string | null } | null = null;
  if (!isBuiltIn) {
    if (!isValidCustomGuideSlug(rawSlug)) {
      res.status(400).json({ error: 'Unknown guide slug.' });
      return;
    }
    const { data: found } = await supabaseAdmin
      .from('system_prompts')
      .select('id, slug, display_name, subtitle')
      .eq('slug', rawSlug)
      .in('category', ['expert', 'learn'])
      .maybeSingle();
    if (!found) {
      res.status(404).json({ error: 'Astrologer guide not found.' });
      return;
    }
    customRow = found;
  }
  const guideSlug: string = rawSlug;
  const meta: AnyGuideCatalogMeta = isBuiltIn
    ? getGuideCatalogMeta(guideSlug)
    : buildCustomGuideCatalogMeta({
        slug: guideSlug,
        displayName: customRow?.display_name || guideSlug,
        subtitle: customRow?.subtitle ?? null,
      });
  const scope = typeof req.body?.scope === 'string' ? req.body.scope : 'all';

  const currentMap = await getPerGuideChatbotConfig();
  const nextMap = { ...currentMap };
  const entry: GuideChatbotOverride = { ...(nextMap[guideSlug] || {}) };

  if (scope === 'all') {
    delete nextMap[guideSlug];
  } else {
    if (scope === 'welcome') {
      delete entry.welcome_title;
      delete entry.welcome_subtitle;
      delete entry.general_ready_message;
      delete entry.composer_placeholder;
      delete entry.chat_style;
    } else if (scope === 'features') {
      delete entry.features;
    } else if (scope === 'rules') {
      delete entry.modular_rules;
    } else if (scope === 'suggestions') {
      delete entry.suggestions;
    } else if (scope === 'system_prompt') {
      delete entry.model_id;
    } else if (scope === 'output_format') {
      delete entry.output_format_slug;
    } else if (scope === 'avatar') {
      delete entry.avatar_url;
    } else if (scope === 'discover') {
      delete entry.discover_prompt_override;
    }
    if (Object.keys(entry).length === 0) {
      delete nextMap[guideSlug];
    } else {
      nextMap[guideSlug] = entry;
    }
  }

  const saved = await savePlatformSetting('per_guide_chatbot_config', nextMap, req.appUser.id);
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to reset guide settings.' });
    return;
  }

  let resetSystemPrompt: Record<string, unknown> | null = null;
  if (scope === 'system_prompt' || scope === 'all') {
    if (meta.hasSystemPromptRow) {
      const seed = ALL_DEFAULT_PROMPTS.find((p) => p.slug === guideSlug);
      const { data: existingRow } = await supabaseAdmin
        .from('system_prompts')
        .select('*')
        .eq('slug', guideSlug)
        .maybeSingle();

      if (existingRow && seed) {
        const prevHistory = Array.isArray(existingRow.previous_versions)
          ? existingRow.previous_versions
          : [];
        const nextHistory =
          existingRow.prompt_body !== seed.prompt_body
            ? [
                {
                  version: existingRow.version || 1,
                  prompt_body: existingRow.prompt_body,
                  archived_at: new Date().toISOString(),
                },
                ...prevHistory,
              ].slice(0, 20)
            : prevHistory;

        const upRes = await supabaseAdmin
          .from('system_prompts')
          .update({
            display_name: seed.display_name,
            subtitle: seed.subtitle,
            prompt_body: seed.prompt_body,
            model_id: null,
            is_active: true,
            version: (existingRow.version || 1) + 1,
            previous_versions: nextHistory,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existingRow.id)
          .select('id, slug, display_name, subtitle, prompt_body, model_id, is_active, version, updated_at')
          .single();

        if (!upRes.error && upRes.data) {
          resetSystemPrompt = upRes.data as Record<string, unknown>;
        }
      }
    } else {
      const engineOverrides = await getEnginePromptOverrides();
      const nextEngine: EnginePromptOverrides = { ...engineOverrides };
      if (guideSlug === 'clarity') {
        delete nextEngine.clarity_helper_system_prompt;
      } else if (guideSlug === 'companion') {
        delete nextEngine.companion_constitution;
        delete nextEngine.companion_realism_baseline;
        delete nextEngine.companion_chart_presence_prompt;
        delete nextEngine.companion_return_greeting_prompt;
        delete nextEngine.companion_bond_extractor_prompt;
        delete nextEngine.profile_memory_extractor_prompt;
        delete nextEngine.companion_matcher_instructions;
        delete nextEngine.companion_archetypes;
      }
      await savePlatformSetting('engine_prompt_overrides', nextEngine, req.appUser.id);
    }
  }

  invalidateAllPlatformCaches();
  invalidatePromptCache();

  res.json({
    reset: true,
    scope,
    guideSlug,
    resolvedGuide: await getResolvedGuideConfig(guideSlug),
    systemPrompt: resetSystemPrompt,
    engineOverrides: await getEnginePromptOverrides(),
  });
});

router.post('/settings/chatbot/guides', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!req.appUser || !supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const body = req.body || {};
  const rawDisplayName = typeof body.display_name === 'string' ? body.display_name.trim() : '';
  const rawSlugInput = typeof body.slug === 'string' ? body.slug.trim() : '';
  const normalizedSlug = normalizeCouncilSlug(
    (rawSlugInput || rawDisplayName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
  );
  const subtitle =
    typeof body.subtitle === 'string' && body.subtitle.trim()
      ? body.subtitle.trim().slice(0, 260)
      : 'Custom astrology practitioner.';
  const promptBody =
    typeof body.prompt_body === 'string' && body.prompt_body.trim()
      ? body.prompt_body.trim().slice(0, 40000)
      : `You are ${rawDisplayName || normalizedSlug}, an astrology practitioner on CosmicCouncil.\nOffer calm, grounded, non-fatalistic guidance rooted strictly in the provided birth chart and timing context.`;
  const modelId =
    typeof body.model_id === 'string' && body.model_id.trim()
      ? body.model_id.trim().slice(0, 160)
      : null;
  const isActive = body.is_active !== false;

  if (!rawDisplayName || rawDisplayName.length > 80) {
    res.status(400).json({ error: 'Please provide a display name (1–80 characters).' });
    return;
  }
  if (!isValidCustomGuideSlug(normalizedSlug)) {
    res.status(400).json({
      error:
        'Slug must start with a letter, use only lowercase letters, numbers, or underscores (2–64 chars), and cannot use a reserved name.',
    });
    return;
  }
  if (isValidGuideSlug(normalizedSlug)) {
    res.status(409).json({
      error: `A built-in guide with slug "${normalizedSlug}" already exists.`,
    });
    return;
  }

  const { data: existingRow } = await supabaseAdmin
    .from('system_prompts')
    .select('id, slug')
    .eq('slug', normalizedSlug)
    .maybeSingle();

  if (existingRow) {
    res.status(409).json({
      error: `A prompt or astrologer with slug "${normalizedSlug}" already exists.`,
    });
    return;
  }

  const insertPayload = {
    slug: normalizedSlug,
    category: 'expert',
    display_name: rawDisplayName,
    subtitle,
    prompt_body: promptBody,
    model_id: modelId,
    sort_order: 200,
    version: 1,
    previous_versions: [],
    is_active: isActive,
  };

  let insertRes = await supabaseAdmin
    .from('system_prompts')
    .insert(insertPayload)
    .select('*')
    .single();

  if (insertRes.error && isMissingColumnError(insertRes.error)) {
    insertRes = await supabaseAdmin
      .from('system_prompts')
      .insert({
        slug: normalizedSlug,
        category: 'expert',
        display_name: rawDisplayName,
        subtitle,
        prompt_body: promptBody,
        model_id: modelId,
        version: 1,
        previous_versions: [],
        is_active: isActive,
      })
      .select('*')
      .single();
  }

  if (insertRes.error || !insertRes.data) {
    res.status(400).json({
      error: insertRes.error?.message || 'Failed to create astrologer guide.',
    });
    return;
  }

  // Append newly created astrologer to dropdown expert_order
  const currentConfig = await getChatbotConfig();
  const nextOrder = Array.from(new Set([...(currentConfig.expert_order || []), normalizedSlug]));
  await savePlatformSetting(
    'chatbot_config',
    {
      ...currentConfig,
      expert_order: nextOrder,
    },
    req.appUser.id
  );

  invalidateAllPlatformCaches();
  invalidatePromptCache();

  const meta = buildCustomGuideCatalogMeta({
    slug: normalizedSlug,
    displayName: rawDisplayName,
    subtitle,
  });
  const resolvedGuide = await getResolvedGuideConfig(normalizedSlug, {
    displayName: rawDisplayName,
    subtitle,
  });

  res.status(201).json({
    created: true,
    guideSlug: normalizedSlug,
    prompt: insertRes.data,
    meta,
    resolvedGuide,
    expertOrder: nextOrder,
  });
});

router.delete('/settings/chatbot/guides/:guideSlug', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!req.appUser || !supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rawSlug = normalizeCouncilSlug(String(req.params.guideSlug || '').trim());
  if (rawSlug === 'companion' || rawSlug === 'clarity') {
    res.status(400).json({
      error: 'Companion and Clarity are engine-managed guides and cannot be deleted here.',
    });
    return;
  }

  const isBuiltIn = isValidGuideSlug(rawSlug);
  if (!isBuiltIn && !isValidCustomGuideSlug(rawSlug)) {
    res.status(400).json({ error: 'Invalid astrologer guide slug.' });
    return;
  }

  const currentConfig = await getChatbotConfig();
  if (normalizeCouncilSlug(currentConfig.default_expert) === rawSlug) {
    res.status(409).json({
      error:
        'This astrologer is currently set as the Default Council Guide. Choose a different default in Defaults & Ordering first.',
    });
    return;
  }

  const { data: existingRow } = await supabaseAdmin
    .from('system_prompts')
    .select('id, slug, category, display_name')
    .eq('slug', rawSlug)
    .maybeSingle();

  if (!existingRow) {
    res.status(404).json({ error: 'Astrologer guide not found in system prompts.' });
    return;
  }

  if (existingRow.category !== 'expert' && existingRow.category !== 'learn') {
    res.status(400).json({ error: 'Only astrologer/guide prompts can be deleted from Chatbot Studio.' });
    return;
  }

  // Built-in Council guides are backed by code defaults and would be re-seeded on restart if hard-deleted.
  if (isBuiltIn) {
    const { error: hideErr } = await supabaseAdmin
      .from('system_prompts')
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingRow.id);

    if (hideErr) {
      res.status(500).json({ error: hideErr.message || 'Failed to hide built-in astrologer.' });
      return;
    }

    invalidateAllPlatformCaches();
    invalidatePromptCache();
    res.json({
      deleted: false,
      hidden: true,
      guideSlug: rawSlug,
      displayName: existingRow.display_name,
    });
    return;
  }

  // Custom astrologers can be permanently deleted along with their overrides and order entry.
  const { error: deleteErr } = await supabaseAdmin
    .from('system_prompts')
    .delete()
    .eq('id', existingRow.id);

  if (deleteErr) {
    res.status(500).json({ error: deleteErr.message || 'Failed to delete astrologer.' });
    return;
  }

  await writePromptCategoryOverride(supabaseAdmin, existingRow.id, null);

  const nextExpertOrder = (currentConfig.expert_order || []).filter(
    (s) => normalizeCouncilSlug(s) !== rawSlug
  );
  await savePlatformSetting(
    'chatbot_config',
    {
      ...currentConfig,
      expert_order: nextExpertOrder,
    },
    req.appUser.id
  );

  const currentGuideMap = await getPerGuideChatbotConfig();
  if (Object.prototype.hasOwnProperty.call(currentGuideMap, rawSlug)) {
    const nextGuideMap = { ...currentGuideMap };
    delete nextGuideMap[rawSlug];
    await savePlatformSetting('per_guide_chatbot_config', nextGuideMap, req.appUser.id);
  }

  invalidateAllPlatformCaches();
  invalidatePromptCache();

  res.json({
    deleted: true,
    hidden: false,
    guideSlug: rawSlug,
    displayName: existingRow.display_name,
    expertOrder: nextExpertOrder,
  });
});

router.put('/settings/chatbot/engine-prompts', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const current = await getEnginePromptOverrides();
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const next: EnginePromptOverrides = { ...current };

  const scalarKeys: Array<
    | 'core_council_constitution'
    | 'companion_constitution'
    | 'companion_realism_baseline'
    | 'companion_listen_only_guardrail'
    | 'companion_empathy_first_guardrail'
    | 'companion_chart_presence_prompt'
    | 'companion_return_greeting_prompt'
    | 'companion_bond_extractor_prompt'
    | 'memory_companion_bond_prompt'
    | 'profile_memory_extractor_prompt'
    | 'memory_deep_profile_extractor_prompt'
    | 'memory_rolling_thread_compactor_prompt'
    | 'memory_profile_synthesizer_prompt'
    | 'companion_matcher_instructions'
    | 'companion_neutral_verification_prompt'
    | 'companion_analysis_task_frame_prompt'
    | 'companion_analysis_investigation_prompt'
    | 'companion_analysis_refine_prompt'
    | 'companion_analysis_response_strategy_prompt'
    | 'companion_analysis_memory_extraction_prompt'
    | 'clarity_helper_system_prompt'
    | 'vedic_tier1_reasoning_laws'
    | 'vedic_anti_cliche_rules'
    | 'vedic_turn_modifier_prompt'
    | 'short_reply_breakdown_wrapper'
    | 'timing_widget_placement_wrapper'
    | 'stage1_router_prompt'
    | 'deep_audit_adjudicator_mandate'
    | 'stage4_aligned_suggestions_prompt'
    | 'stage4_fast_more_suggestions_prompt'
    | 'western_core_council_constitution'
    | 'western_tier1_reasoning_laws'
    | 'western_anti_cliche_rules'
    | 'western_turn_modifier_prompt'
    | 'western_deep_audit_adjudicator_mandate'
    | 'western_stage4_aligned_suggestions_prompt'
    | 'western_stage4_fast_more_suggestions_prompt'
    | 'natal_narrative_kernel_system_prompt'
    | 'natal_narrative_kernel_user_prompt'
    | 'insights_investigation_system_prompt'
    | 'insights_investigation_user_prompt'
    | 'insights_understanding_system_prompt'
    | 'insights_understanding_user_prompt'
  > = [
    'core_council_constitution',
    'companion_constitution',
    'companion_realism_baseline',
    'companion_listen_only_guardrail',
    'companion_empathy_first_guardrail',
    'companion_chart_presence_prompt',
    'companion_return_greeting_prompt',
    'companion_bond_extractor_prompt',
    'memory_companion_bond_prompt',
    'profile_memory_extractor_prompt',
    'memory_deep_profile_extractor_prompt',
    'memory_rolling_thread_compactor_prompt',
    'memory_profile_synthesizer_prompt',
    'companion_matcher_instructions',
    'companion_neutral_verification_prompt',
    'companion_analysis_task_frame_prompt',
    'companion_analysis_investigation_prompt',
    'companion_analysis_refine_prompt',
    'companion_analysis_response_strategy_prompt',
    'companion_analysis_memory_extraction_prompt',
    'clarity_helper_system_prompt',
    'vedic_tier1_reasoning_laws',
    'vedic_anti_cliche_rules',
    'vedic_turn_modifier_prompt',
    'short_reply_breakdown_wrapper',
    'timing_widget_placement_wrapper',
    'stage1_router_prompt',
    'deep_audit_adjudicator_mandate',
    'stage4_aligned_suggestions_prompt',
    'stage4_fast_more_suggestions_prompt',
    'western_core_council_constitution',
    'western_tier1_reasoning_laws',
    'western_anti_cliche_rules',
    'western_turn_modifier_prompt',
    'western_deep_audit_adjudicator_mandate',
    'western_stage4_aligned_suggestions_prompt',
    'western_stage4_fast_more_suggestions_prompt',
    'natal_narrative_kernel_system_prompt',
    'natal_narrative_kernel_user_prompt',
    'insights_investigation_system_prompt',
    'insights_investigation_user_prompt',
    'insights_understanding_system_prompt',
    'insights_understanding_user_prompt',
  ];

  for (const key of scalarKeys) {
    if (body[key] !== undefined) {
      const val = typeof body[key] === 'string' ? body[key].trim() : '';
      if (val) {
        next[key] = val.slice(0, ENGINE_PROMPT_OVERRIDE_MAX_CHARS);
      } else {
        delete next[key];
      }
    }
  }

  // Keep canonical memory prompt aliases synchronized on save/clear so cleared keys don't resurrect
  if (body.memory_deep_profile_extractor_prompt !== undefined && body.profile_memory_extractor_prompt === undefined) {
    if (next.memory_deep_profile_extractor_prompt) {
      next.profile_memory_extractor_prompt = next.memory_deep_profile_extractor_prompt;
    } else {
      delete next.profile_memory_extractor_prompt;
    }
  } else if (body.profile_memory_extractor_prompt !== undefined && body.memory_deep_profile_extractor_prompt === undefined) {
    if (next.profile_memory_extractor_prompt) {
      next.memory_deep_profile_extractor_prompt = next.profile_memory_extractor_prompt;
    } else {
      delete next.memory_deep_profile_extractor_prompt;
    }
  }

  if (body.memory_companion_bond_prompt !== undefined && body.companion_bond_extractor_prompt === undefined) {
    if (next.memory_companion_bond_prompt) {
      next.companion_bond_extractor_prompt = next.memory_companion_bond_prompt;
    } else {
      delete next.companion_bond_extractor_prompt;
    }
  } else if (body.companion_bond_extractor_prompt !== undefined && body.memory_companion_bond_prompt === undefined) {
    if (next.companion_bond_extractor_prompt) {
      next.memory_companion_bond_prompt = next.companion_bond_extractor_prompt;
    } else {
      delete next.memory_companion_bond_prompt;
    }
  }

  const recordKeys: Array<
    | 'companion_skill_rules'
    | 'intent_output_contracts'
    | 'fluency_instructions'
    | 'format_contracts'
    | 'deep_audit_lenses'
    | 'western_intent_output_contracts'
    | 'western_fluency_instructions'
    | 'western_format_contracts'
    | 'western_deep_audit_lenses'
  > = [
    'companion_skill_rules',
    'intent_output_contracts',
    'fluency_instructions',
    'format_contracts',
    'deep_audit_lenses',
    'western_intent_output_contracts',
    'western_fluency_instructions',
    'western_format_contracts',
    'western_deep_audit_lenses',
  ];

  for (const rKey of recordKeys) {
    const incoming = body[rKey];
    if (incoming && typeof incoming === 'object' && !Array.isArray(incoming)) {
      const merged: Record<string, string> = { ...((current[rKey] as Record<string, string>) || {}) };
      for (const [subKey, rawVal] of Object.entries(incoming as Record<string, unknown>)) {
        const cleaned = typeof rawVal === 'string' ? rawVal.trim() : '';
        if (cleaned) {
          merged[subKey] = cleaned.slice(0, 8000);
        } else {
          delete merged[subKey];
        }
      }
      if (Object.keys(merged).length > 0) {
        (next as Record<string, unknown>)[rKey] = merged;
      } else {
        delete next[rKey];
      }
    }
  }

  if (body.companion_group_configs && typeof body.companion_group_configs === 'object' && !Array.isArray(body.companion_group_configs)) {
    const allowedGroups = ['spiritual_guides', 'everyday_companions', 'life_companions'] as const;
    const allowedAdvisory = ['listen_only', 'friend', 'balanced_support', 'esoteric_guide'] as const;
    const allowedStyles = ['editorial', 'structured', 'chat_bubbles', 'dialogue', 'concise_brief'] as const;
    const mergedGroups: Record<string, unknown> = {
      ...(current.companion_group_configs || {}),
    };
    for (const grp of allowedGroups) {
      const incomingGrp = (body.companion_group_configs as Record<string, unknown>)[grp];
      if (!incomingGrp || typeof incomingGrp !== 'object' || Array.isArray(incomingGrp)) continue;
      const gObj = incomingGrp as Record<string, unknown>;
      const existingGrp = (mergedGroups[grp] && typeof mergedGroups[grp] === 'object'
        ? { ...(mergedGroups[grp] as Record<string, unknown>) }
        : {}) as Record<string, unknown>;

      if (typeof gObj.group_system_prompt === 'string') {
        const trimmed = gObj.group_system_prompt.trim();
        if (trimmed) existingGrp.group_system_prompt = trimmed.slice(0, 8000);
        else delete existingGrp.group_system_prompt;
      }
      if (typeof gObj.default_advisory_mode === 'string' && (allowedAdvisory as readonly string[]).includes(gObj.default_advisory_mode)) {
        existingGrp.default_advisory_mode = gObj.default_advisory_mode;
      }
      if (typeof gObj.default_chat_style === 'string' && (allowedStyles as readonly string[]).includes(gObj.default_chat_style)) {
        existingGrp.default_chat_style = gObj.default_chat_style;
      }
      if (typeof gObj.default_max_output_tokens === 'number' && Number.isFinite(gObj.default_max_output_tokens)) {
        existingGrp.default_max_output_tokens = Math.max(300, Math.min(16000, Math.round(gObj.default_max_output_tokens)));
      }
      if (gObj.default_chart_access && typeof gObj.default_chart_access === 'object' && !Array.isArray(gObj.default_chart_access)) {
        const ca = gObj.default_chart_access as Record<string, unknown>;
        existingGrp.default_chart_access = {
          vedic: Boolean(ca.vedic),
          western: Boolean(ca.western),
          tarot: Boolean(ca.tarot),
          numerology: Boolean(ca.numerology),
          past_life: Boolean(ca.past_life),
          council_notes: Boolean(ca.council_notes),
        };
      }
      if (Object.keys(existingGrp).length > 0) {
        mergedGroups[grp] = existingGrp;
      } else {
        delete mergedGroups[grp];
      }
    }
    if (Object.keys(mergedGroups).length > 0) {
      next.companion_group_configs = mergedGroups as EnginePromptOverrides['companion_group_configs'];
    } else {
      delete next.companion_group_configs;
    }
  }

  if (Array.isArray(body.companion_archetypes)) {
    const cleanedArchetypes = body.companion_archetypes
      .filter((a) => a && typeof a === 'object')
      .map((a) => {
        const obj = a as Record<string, unknown>;
        return {
          slug: String(obj.slug || 'friend').trim() as typeof DEFAULT_COMPANION_ARCHETYPES[number]['slug'],
          label: String(obj.label || '').trim().slice(0, 60),
          shortDesc: String(obj.shortDesc || '').trim().slice(0, 260),
          questionOne: String(obj.questionOne || '').trim().slice(0, 180),
          questionTwo: String(obj.questionTwo || '').trim().slice(0, 180),
          ...(obj.isSpiritual ? { isSpiritual: true } : {}),
        };
      })
      .filter((a) => a.label);
    if (cleanedArchetypes.length > 0) {
      next.companion_archetypes = cleanedArchetypes;
    } else {
      delete next.companion_archetypes;
    }
  }

  const saved = await savePlatformSetting('engine_prompt_overrides', next, req.appUser.id);
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to save engine prompts.' });
    return;
  }

  invalidateAllPlatformCaches();
  invalidatePromptCache();
  invalidateCompanionsCache();
  res.json({ saved: true, overrides: await getEnginePromptOverrides() });
});

router.post('/settings/chatbot/engine-prompts/reset', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const key = typeof req.body?.key === 'string' ? req.body.key.trim() : 'all';
  const subKey = typeof req.body?.subKey === 'string' ? req.body.subKey.trim() : '';

  const current = await getEnginePromptOverrides();
  let next: EnginePromptOverrides = { ...current };

  if (!key || key === 'all') {
    next = {};
  } else if (subKey && next[key as keyof EnginePromptOverrides] && typeof next[key as keyof EnginePromptOverrides] === 'object') {
    const parentCopy = { ...(next[key as keyof EnginePromptOverrides] as Record<string, unknown>) };
    delete parentCopy[subKey];
    if (Object.keys(parentCopy).length === 0) {
      delete next[key as keyof EnginePromptOverrides];
    } else {
      (next as Record<string, unknown>)[key] = parentCopy;
    }
  } else {
    delete next[key as keyof EnginePromptOverrides];
    if (key === 'memory_deep_profile_extractor_prompt' || key === 'profile_memory_extractor_prompt') {
      delete next.memory_deep_profile_extractor_prompt;
      delete next.profile_memory_extractor_prompt;
    }
    if (key === 'memory_companion_bond_prompt' || key === 'companion_bond_extractor_prompt') {
      delete next.memory_companion_bond_prompt;
      delete next.companion_bond_extractor_prompt;
    }
  }

  const saved = await savePlatformSetting('engine_prompt_overrides', next, req.appUser.id);
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to reset engine prompt.' });
    return;
  }

  invalidateAllPlatformCaches();
  invalidatePromptCache();
  res.json({ reset: true, key, subKey: subKey || null, overrides: await getEnginePromptOverrides() });
});

router.put('/settings/chatbot/playbooks/:playbookId', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const playbookId = String(req.params.playbookId || '').trim().toUpperCase();
  const basePb = CANONICAL_PLAYBOOKS.find((p) => p.id === playbookId);
  if (!basePb) {
    res.status(404).json({ error: 'Canonical playbook not found.' });
    return;
  }

  const body = req.body || {};
  const current = await getPlaybookOverrides();
  const nextEntry: PlaybookOverrideEntry = {
    ...(typeof body.requiresTimingStack === 'boolean'
      ? { requiresTimingStack: body.requiresTimingStack }
      : {}),
    ...(Array.isArray(body.formulaSlugs)
      ? {
          formulaSlugs: body.formulaSlugs
            .map((s: unknown) => String(s || '').trim())
            .filter(Boolean),
        }
      : {}),
    ...(typeof body.customInstructions === 'string' && body.customInstructions.trim()
      ? { customInstructions: body.customInstructions.trim().slice(0, 3000) }
      : {}),
    updated_at: new Date().toISOString(),
  };

  const nextMap = { ...current, [playbookId]: nextEntry };
  const saved = await savePlatformSetting('playbook_overrides', nextMap, req.appUser.id);
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to save playbook override.' });
    return;
  }

  invalidateAllPlatformCaches();
  res.json({ saved: true, playbookId, overrides: await getPlaybookOverrides() });
});

router.delete('/settings/chatbot/playbooks/:playbookId', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const playbookId = String(req.params.playbookId || '').trim().toUpperCase();
  const current = await getPlaybookOverrides();
  const nextMap = { ...current };
  delete nextMap[playbookId];

  const saved = await savePlatformSetting('playbook_overrides', nextMap, req.appUser.id);
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to reset playbook override.' });
    return;
  }

  invalidateAllPlatformCaches();
  res.json({ deleted: true, playbookId, overrides: await getPlaybookOverrides() });
});

// 8B. Birth Chart Conversion & Dual-Stage Insights Methodology Studio
const BIRTH_CHART_PROMPT_SPECS: Array<{
  key:
    | 'natal_narrative_kernel_system_prompt'
    | 'natal_narrative_kernel_user_prompt'
    | 'insights_investigation_system_prompt'
    | 'insights_investigation_user_prompt'
    | 'insights_understanding_system_prompt'
    | 'insights_understanding_user_prompt';
  defaultText: string;
}> = [
  {
    key: 'natal_narrative_kernel_system_prompt',
    defaultText: DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT,
  },
  {
    key: 'natal_narrative_kernel_user_prompt',
    defaultText: DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT,
  },
  {
    key: 'insights_investigation_system_prompt',
    defaultText: DEFAULT_INSIGHTS_INVESTIGATION_SYSTEM_PROMPT,
  },
  {
    key: 'insights_investigation_user_prompt',
    defaultText: DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT,
  },
  {
    key: 'insights_understanding_system_prompt',
    defaultText: DEFAULT_INSIGHTS_UNDERSTANDING_SYSTEM_PROMPT,
  },
  {
    key: 'insights_understanding_user_prompt',
    defaultText: DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT,
  },
];

async function buildBirthChartStudioPayload(
  extra?: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const [config, engineOverrides, runtime, versions] = await Promise.all([
    getBirthChartConversionConfig(),
    getEnginePromptOverrides(),
    getResolvedOpenRouterRuntime(),
    getBirthChartMethodologyVersions(),
  ]);

  return {
    ...(extra || {}),
    config,
    defaults: DEFAULT_BIRTH_CHART_CONVERSION_CONFIG,
    providers: listAstrologyProviderStatuses(),
    versions,
    prompts: {
      natal_narrative_kernel_system_prompt:
        engineOverrides.natal_narrative_kernel_system_prompt ||
        DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT,
      natal_narrative_kernel_user_prompt:
        engineOverrides.natal_narrative_kernel_user_prompt ||
        DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT,
      insights_investigation_system_prompt:
        engineOverrides.insights_investigation_system_prompt ||
        DEFAULT_INSIGHTS_INVESTIGATION_SYSTEM_PROMPT,
      insights_investigation_user_prompt:
        engineOverrides.insights_investigation_user_prompt ||
        DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT,
      insights_understanding_system_prompt:
        engineOverrides.insights_understanding_system_prompt ||
        DEFAULT_INSIGHTS_UNDERSTANDING_SYSTEM_PROMPT,
      insights_understanding_user_prompt:
        engineOverrides.insights_understanding_user_prompt ||
        DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT,
      hasCustomSystemPrompt: Boolean(
        engineOverrides.natal_narrative_kernel_system_prompt &&
          engineOverrides.natal_narrative_kernel_system_prompt.trim() !==
            DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT.trim()
      ),
      hasCustomUserPrompt: Boolean(
        engineOverrides.natal_narrative_kernel_user_prompt &&
          engineOverrides.natal_narrative_kernel_user_prompt.trim() !==
            DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT.trim()
      ),
      hasCustomInvestigationSystemPrompt: Boolean(
        engineOverrides.insights_investigation_system_prompt &&
          engineOverrides.insights_investigation_system_prompt.trim() !==
            DEFAULT_INSIGHTS_INVESTIGATION_SYSTEM_PROMPT.trim()
      ),
      hasCustomInvestigationUserPrompt: Boolean(
        engineOverrides.insights_investigation_user_prompt &&
          engineOverrides.insights_investigation_user_prompt.trim() !==
            DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT.trim()
      ),
      hasCustomUnderstandingSystemPrompt: Boolean(
        engineOverrides.insights_understanding_system_prompt &&
          engineOverrides.insights_understanding_system_prompt.trim() !==
            DEFAULT_INSIGHTS_UNDERSTANDING_SYSTEM_PROMPT.trim()
      ),
      hasCustomUnderstandingUserPrompt: Boolean(
        engineOverrides.insights_understanding_user_prompt &&
          engineOverrides.insights_understanding_user_prompt.trim() !==
            DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT.trim()
      ),
    },
    promptDefaults: {
      natal_narrative_kernel_system_prompt: DEFAULT_NATAL_NARRATIVE_KERNEL_SYSTEM_PROMPT,
      natal_narrative_kernel_user_prompt: DEFAULT_NATAL_NARRATIVE_KERNEL_USER_PROMPT,
      insights_investigation_system_prompt: DEFAULT_INSIGHTS_INVESTIGATION_SYSTEM_PROMPT,
      insights_investigation_user_prompt: DEFAULT_INSIGHTS_INVESTIGATION_USER_PROMPT,
      insights_understanding_system_prompt: DEFAULT_INSIGHTS_UNDERSTANDING_SYSTEM_PROMPT,
      insights_understanding_user_prompt: DEFAULT_INSIGHTS_UNDERSTANDING_USER_PROMPT,
    },
    utilityModel: runtime.utilityModel,
    consultationModel: runtime.consultationModel,
  };
}

router.get('/settings/birth-chart', async (_req: AuthenticatedRequest, res) => {
  if (!getSupabaseAdmin()) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  res.json(await buildBirthChartStudioPayload());
});

router.put('/settings/birth-chart', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const [currentConfig, engineOverrides, existingVersions] = await Promise.all([
    getBirthChartConversionConfig(),
    getEnginePromptOverrides(),
    getBirthChartMethodologyVersions(),
  ]);

  const rawCfgInput = body.config && typeof body.config === 'object' ? body.config : body;
  const nextConfig = sanitizeBirthChartConversionConfig(rawCfgInput, currentConfig);

  if (
    nextConfig.astrology_provider !== currentConfig.astrology_provider &&
    !isAstrologyProviderEnvConfigured(nextConfig.astrology_provider)
  ) {
    const providerMeta = getAstrologyProviderCatalogEntry(nextConfig.astrology_provider);
    res.status(400).json({
      error: `Cannot switch to ${providerMeta.label}: ${providerMeta.envKeyName} is not configured in server environment secrets.`,
    });
    return;
  }

  const retiredModelErr = validateBirthChartModelSelections(nextConfig);
  if (retiredModelErr) {
    res.status(400).json({ error: retiredModelErr });
    return;
  }

  const nextEngine: EnginePromptOverrides = { ...engineOverrides };
  const anyPromptProvided = BIRTH_CHART_PROMPT_SPECS.some((p) => typeof body[p.key] === 'string');
  if (anyPromptProvided) {
    for (const pair of BIRTH_CHART_PROMPT_SPECS) {
      if (typeof body[pair.key] !== 'string') continue;
      const cleaned = (body[pair.key] as string).trim();
      if (cleaned && cleaned !== pair.defaultText.trim()) {
        nextEngine[pair.key] = cleaned.slice(0, ENGINE_PROMPT_OVERRIDE_MAX_CHARS);
      } else {
        delete nextEngine[pair.key];
      }
    }
  }

  const methodologyChanged =
    didBirthChartMethodologyChange({
      prevConfig: currentConfig,
      nextConfig,
      prevEngineOverrides: engineOverrides,
      nextEngineOverrides: nextEngine,
    }) || body.bumpMethodologyVersion === true;

  if (methodologyChanged) {
    nextConfig.methodology_version = Math.max(
      currentConfig.methodology_version + 1,
      nextConfig.methodology_version
    );
  } else {
    nextConfig.methodology_version = currentConfig.methodology_version;
  }

  const savedCfg = await savePlatformSetting(
    'birth_chart_conversion_config',
    nextConfig,
    req.appUser.id
  );
  if (!savedCfg.ok) {
    res.status(400).json({ error: savedCfg.error || 'Failed to save birth chart conversion settings.' });
    return;
  }

  if (anyPromptProvided) {
    const savedEngine = await savePlatformSetting(
      'engine_prompt_overrides',
      nextEngine,
      req.appUser.id
    );
    if (!savedEngine.ok) {
      res.status(400).json({ error: savedEngine.error || 'Failed to save extraction prompts.' });
      return;
    }
  }

  if (methodologyChanged) {
    let nextVersions: BirthChartMethodologyVersionSnapshot[] = [...existingVersions];
    if (nextVersions.length === 0) {
      const baseline = createMethodologySnapshotEntry({
        methodology_version: currentConfig.methodology_version,
        savedBy: req.appUser.email || req.appUser.id,
        label: `Baseline v${currentConfig.methodology_version}`,
        config: currentConfig,
        engineOverrides,
      });
      nextVersions = appendMethodologySnapshot(nextVersions, baseline);
    }
    const changeLabel =
      typeof body.changeNote === 'string' && body.changeNote.trim()
        ? body.changeNote.trim()
        : typeof body.label === 'string' && body.label.trim()
        ? body.label.trim()
        : `Methodology v${nextConfig.methodology_version}`;
    const entry = createMethodologySnapshotEntry({
      methodology_version: nextConfig.methodology_version,
      savedBy: req.appUser.email || req.appUser.id,
      label: changeLabel,
      config: nextConfig,
      engineOverrides: nextEngine,
    });
    nextVersions = appendMethodologySnapshot(nextVersions, entry);
    await saveBirthChartMethodologyVersions(nextVersions, req.appUser.id);
  }

  invalidateAllPlatformCaches();
  res.json(
    await buildBirthChartStudioPayload({
      saved: true,
      methodologyBumped: methodologyChanged,
    })
  );
});

router.post('/settings/birth-chart/reset', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const scope = typeof req.body?.scope === 'string' ? req.body.scope : 'all';
  const [currentConfig, engineOverrides, existingVersions] = await Promise.all([
    getBirthChartConversionConfig(),
    getEnginePromptOverrides(),
    getBirthChartMethodologyVersions(),
  ]);

  let nextConfig: BirthChartConversionConfig = { ...currentConfig };
  if (scope === 'all' || scope === 'config') {
    nextConfig = {
      ...DEFAULT_BIRTH_CHART_CONVERSION_CONFIG,
      methodology_version: currentConfig.methodology_version,
    };
  }

  const nextEngine: EnginePromptOverrides = { ...engineOverrides };
  const promptTouched =
    scope === 'all' ||
    scope === 'prompts' ||
    scope === 'system_prompt' ||
    scope === 'user_prompt' ||
    scope === 'insights_investigation_prompts' ||
    scope === 'insights_understanding_prompts';

  if (promptTouched) {
    if (scope === 'all' || scope === 'prompts' || scope === 'system_prompt') {
      delete nextEngine.natal_narrative_kernel_system_prompt;
    }
    if (scope === 'all' || scope === 'prompts' || scope === 'user_prompt') {
      delete nextEngine.natal_narrative_kernel_user_prompt;
    }
    if (scope === 'all' || scope === 'prompts' || scope === 'insights_investigation_prompts') {
      delete nextEngine.insights_investigation_system_prompt;
      delete nextEngine.insights_investigation_user_prompt;
    }
    if (scope === 'all' || scope === 'prompts' || scope === 'insights_understanding_prompts') {
      delete nextEngine.insights_understanding_system_prompt;
      delete nextEngine.insights_understanding_user_prompt;
    }
  }

  const methodologyChanged = didBirthChartMethodologyChange({
    prevConfig: currentConfig,
    nextConfig,
    prevEngineOverrides: engineOverrides,
    nextEngineOverrides: nextEngine,
  });

  if (methodologyChanged) {
    // Keep methodology_version monotonic on reset so older cached dossiers stay lazily stale
    nextConfig.methodology_version = currentConfig.methodology_version + 1;
  }

  if (scope === 'all' || scope === 'config' || methodologyChanged) {
    await savePlatformSetting('birth_chart_conversion_config', nextConfig, req.appUser.id);
  }
  if (promptTouched) {
    await savePlatformSetting('engine_prompt_overrides', nextEngine, req.appUser.id);
  }

  if (methodologyChanged) {
    let nextVersions = [...existingVersions];
    if (nextVersions.length === 0) {
      nextVersions = appendMethodologySnapshot(
        nextVersions,
        createMethodologySnapshotEntry({
          methodology_version: currentConfig.methodology_version,
          savedBy: req.appUser.email || req.appUser.id,
          label: `Baseline v${currentConfig.methodology_version}`,
          config: currentConfig,
          engineOverrides,
        })
      );
    }
    nextVersions = appendMethodologySnapshot(
      nextVersions,
      createMethodologySnapshotEntry({
        methodology_version: nextConfig.methodology_version,
        savedBy: req.appUser.email || req.appUser.id,
        label: `Reset to Code Defaults (${scope})`,
        config: nextConfig,
        engineOverrides: nextEngine,
      })
    );
    await saveBirthChartMethodologyVersions(nextVersions, req.appUser.id);
  }

  invalidateAllPlatformCaches();
  res.json(
    await buildBirthChartStudioPayload({
      reset: true,
      scope,
      methodologyBumped: methodologyChanged,
    })
  );
});

router.post('/settings/birth-chart/rollback', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const versionId = typeof req.body?.versionId === 'string' ? req.body.versionId.trim() : '';
  if (!versionId) {
    res.status(400).json({ error: 'versionId is required for rollback.' });
    return;
  }

  const [currentConfig, engineOverrides, versions] = await Promise.all([
    getBirthChartConversionConfig(),
    getEnginePromptOverrides(),
    getBirthChartMethodologyVersions(),
  ]);

  const target = versions.find((v) => v.versionId === versionId);
  if (!target) {
    res.status(404).json({ error: `Methodology snapshot "${versionId}" was not found.` });
    return;
  }

  const restoredConfig = sanitizeBirthChartConversionConfig(
    {
      ...target.configSnapshot,
      astrology_provider: currentConfig.astrology_provider,
      observation_point: currentConfig.observation_point,
      western_house_system: currentConfig.western_house_system,
      fetch_api_shadbala: currentConfig.fetch_api_shadbala,
      fetch_api_western_planets: currentConfig.fetch_api_western_planets,
      methodology_version: currentConfig.methodology_version + 1,
    },
    currentConfig
  );

  const retiredModelErr = validateBirthChartModelSelections(restoredConfig);
  if (retiredModelErr) {
    res.status(400).json({
      error: `Cannot rollback to snapshot v${target.methodology_version}: ${retiredModelErr}`,
    });
    return;
  }

  const nextEngine: EnginePromptOverrides = { ...engineOverrides };
  for (const key of BIRTH_CHART_METHODOLOGY_PROMPT_KEYS) {
    const snapVal = target.promptOverridesSnapshot?.[key];
    if (typeof snapVal === 'string' && snapVal.trim()) {
      nextEngine[key] = snapVal.trim().slice(0, ENGINE_PROMPT_OVERRIDE_MAX_CHARS);
    } else {
      delete nextEngine[key];
    }
  }

  const savedCfg = await savePlatformSetting(
    'birth_chart_conversion_config',
    restoredConfig,
    req.appUser.id
  );
  if (!savedCfg.ok) {
    res.status(400).json({ error: savedCfg.error || 'Failed to save rolled-back methodology config.' });
    return;
  }

  const savedEngine = await savePlatformSetting(
    'engine_prompt_overrides',
    nextEngine,
    req.appUser.id
  );
  if (!savedEngine.ok) {
    res.status(400).json({ error: savedEngine.error || 'Failed to restore rolled-back prompts.' });
    return;
  }

  const rollbackEntry = createMethodologySnapshotEntry({
    methodology_version: restoredConfig.methodology_version,
    savedBy: req.appUser.email || req.appUser.id,
    label: `Rollback to v${target.methodology_version} (${target.label})`,
    config: restoredConfig,
    engineOverrides: nextEngine,
  });
  await saveBirthChartMethodologyVersions(
    appendMethodologySnapshot(versions, rollbackEntry),
    req.appUser.id
  );

  invalidateAllPlatformCaches();
  res.json(
    await buildBirthChartStudioPayload({
      rolledBack: true,
      restoredVersionId: target.versionId,
      restoredFromVersion: target.methodology_version,
    })
  );
});

router.get('/settings/birth-chart/export', async (_req: AuthenticatedRequest, res) => {
  if (!getSupabaseAdmin()) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const [config, engineOverrides, versions] = await Promise.all([
    getBirthChartConversionConfig(),
    getEnginePromptOverrides(),
    getBirthChartMethodologyVersions(),
  ]);

  const bundle = buildBirthChartMethodologyExportBundle({
    config,
    engineOverrides,
    versions,
  });

  setPrivateNoStoreHeaders(res);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="cosmic-insights-methodology-v${config.methodology_version}.json"`
  );
  res.json(bundle);
});

router.post('/settings/birth-chart/import', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const [currentConfig, engineOverrides, versions] = await Promise.all([
    getBirthChartConversionConfig(),
    getEnginePromptOverrides(),
    getBirthChartMethodologyVersions(),
  ]);

  const validated = validateAndNormalizeMethodologyImportBundle(req.body, currentConfig);
  if (validated.ok === false) {
    res.status(400).json({ error: validated.error });
    return;
  }

  const nextEngine: EnginePromptOverrides = { ...engineOverrides };
  for (const key of BIRTH_CHART_METHODOLOGY_PROMPT_KEYS) {
    const val = validated.promptOverrides[key];
    if (typeof val === 'string' && val.trim()) {
      nextEngine[key] = val.trim().slice(0, ENGINE_PROMPT_OVERRIDE_MAX_CHARS);
    } else {
      delete nextEngine[key];
    }
  }

  const savedCfg = await savePlatformSetting(
    'birth_chart_conversion_config',
    validated.config,
    req.appUser.id
  );
  if (!savedCfg.ok) {
    res.status(400).json({ error: savedCfg.error || 'Failed to save imported methodology config.' });
    return;
  }

  const savedEngine = await savePlatformSetting(
    'engine_prompt_overrides',
    nextEngine,
    req.appUser.id
  );
  if (!savedEngine.ok) {
    res.status(400).json({ error: savedEngine.error || 'Failed to save imported prompts.' });
    return;
  }

  const rawLabel =
    req.body && typeof req.body === 'object' && typeof (req.body as Record<string, unknown>).label === 'string'
      ? String((req.body as Record<string, unknown>).label).trim()
      : '';
  let nextVersions = [...versions];
  if (nextVersions.length === 0) {
    nextVersions = appendMethodologySnapshot(
      nextVersions,
      createMethodologySnapshotEntry({
        methodology_version: currentConfig.methodology_version,
        savedBy: req.appUser.email || req.appUser.id,
        label: `Baseline v${currentConfig.methodology_version}`,
        config: currentConfig,
        engineOverrides,
      })
    );
  }
  nextVersions = appendMethodologySnapshot(
    nextVersions,
    createMethodologySnapshotEntry({
      methodology_version: validated.config.methodology_version,
      savedBy: req.appUser.email || req.appUser.id,
      label: rawLabel || `Imported bundle (v${validated.config.methodology_version})`,
      config: validated.config,
      engineOverrides: nextEngine,
    })
  );
  await saveBirthChartMethodologyVersions(nextVersions, req.appUser.id);

  invalidateAllPlatformCaches();
  res.json(
    await buildBirthChartStudioPayload({
      imported: true,
      warnings: validated.warnings,
    })
  );
});

router.get('/settings/birth-chart/profiles', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  // Lightweight select only — NEVER select chart_json or heavy JSON blobs in list endpoints
  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select(
      'id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_country, is_activated, natal_dossier_version, updated_at'
    )
    .order('updated_at', { ascending: false })
    .limit(50);

  if (error) {
    res.status(500).json({ error: error.message || 'Unable to load profiles for dry-run selector.' });
    return;
  }

  setPrivateNoStoreHeaders(res);
  res.json({ profiles: data || [] });
});

router.post('/settings/birth-chart/dry-run', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const profileId = typeof body.profileId === 'string' && body.profileId.trim()
    ? body.profileId.trim()
    : '__sample_fixture__';

  const normalizeVariantSpec = (
    raw: unknown,
    fallbackMode: 'active' | 'draft' | 'version'
  ): InsightsDryRunVariantSpec | null => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const obj = raw as Record<string, unknown>;
    const mode =
      obj.mode === 'version' || obj.mode === 'draft' || obj.mode === 'active'
        ? obj.mode
        : fallbackMode;
    const spec: InsightsDryRunVariantSpec = {
      mode,
      versionId: typeof obj.versionId === 'string' ? obj.versionId.trim() : undefined,
      label: typeof obj.label === 'string' ? obj.label.trim().slice(0, 120) : undefined,
      config:
        obj.config && typeof obj.config === 'object' && !Array.isArray(obj.config)
          ? (obj.config as Partial<BirthChartConversionConfig>)
          : undefined,
      prompts:
        obj.prompts && typeof obj.prompts === 'object' && !Array.isArray(obj.prompts)
          ? (obj.prompts as Partial<Record<BirthChartMethodologyPromptKey, string>>)
          : undefined,
    };
    return spec;
  };

  const variantA = normalizeVariantSpec(body.variantA, 'active') || { mode: 'active' };
  const variantB = body.variantB ? normalizeVariantSpec(body.variantB, 'draft') : null;

  for (const [tag, v] of [
    ['Variant A', variantA],
    ['Variant B', variantB],
  ] as const) {
    if (!v || v.mode !== 'draft' || !v.config) continue;
    const modelErr = validateBirthChartModelSelections(v.config);
    if (modelErr) {
      res.status(400).json({ error: `${tag}: ${modelErr}` });
      return;
    }
  }

  let compiledChart: CompiledChartData;
  let lifeContext: LifeContextData | null = null;
  let profileSummary: {
    id: string;
    name: string;
    birthDate: string;
    birthPlace: string;
    source: 'built_in_sample' | 'profile_readonly';
  };

  if (profileId === '__sample_fixture__') {
    const sample = compileBirthChartLocalDeterministicFallback({
      name: 'Sample Chart (New Delhi)',
      birthDate: '1988-08-15',
      birthTime: '09:30',
      birthCity: 'New Delhi',
      birthCountry: 'India',
      latitude: 28.6139,
      longitude: 77.209,
      timezoneOffset: 5.5,
      mode: 'vedic',
    });
    compiledChart = enrichCompiledChart(sample.chartJson).chartJson;
    profileSummary = {
      id: '__sample_fixture__',
      name: 'Sample Vedic Chart (Built-in)',
      birthDate: '1988-08-15 · 09:30',
      birthPlace: 'New Delhi, India',
      source: 'built_in_sample',
    };
  } else {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }
    // Strictly read-only: NEVER write profiles.natal_truth_dossier_json or deduct credits during Admin Dry-Run
    const { data: row, error } = await supabaseAdmin
      .from('profiles')
      .select('id, name, birth_date, birth_time, birth_city, birth_country, chart_json, life_context_json')
      .eq('id', profileId)
      .maybeSingle();

    if (error || !row) {
      res.status(404).json({ error: 'Selected profile was not found.' });
      return;
    }
    if (!row.chart_json || typeof row.chart_json !== 'object') {
      res.status(400).json({
        error: 'Selected profile does not have a compiled birth chart yet.',
      });
      return;
    }

    compiledChart = enrichCompiledChart(row.chart_json as CompiledChartData).chartJson;
    lifeContext =
      row.life_context_json && typeof row.life_context_json === 'object'
        ? (row.life_context_json as LifeContextData)
        : null;
    profileSummary = {
      id: String(row.id),
      name: String(row.name || 'Profile'),
      birthDate: `${row.birth_date || '—'} · ${row.birth_time || '—'}`,
      birthPlace: [row.birth_city, row.birth_country].filter(Boolean).join(', ') || '—',
      source: 'profile_readonly',
    };
  }

  try {
    const [versions, baseConfig] = await Promise.all([
      getBirthChartMethodologyVersions(),
      getBirthChartConversionConfig(),
    ]);

    const comparison = await runInsightsDryRunComparison({
      chart: compiledChart,
      lifeContext,
      variantA,
      variantB,
      versions,
      baseConfig,
    });

    setPrivateNoStoreHeaders(res);
    res.json({
      ok: true,
      readOnly: true,
      profileSummary,
      variantA: comparison.variantA,
      variantB: comparison.variantB,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Dry-run execution failed',
    });
  }
});

router.post('/settings/birth-chart/poc-benchmark', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  if (!isFreeAstroApiConfigured()) {
    res.status(400).json({
      error:
        'FREE_ASTRO_API_KEY is not configured in server environment secrets. Add it as a Worker Secret / .env variable without overwriting FREE_ASTROLOGY_API_KEY.',
    });
    return;
  }

  try {
    const report = await runFreeAstroApiPocBenchmark();
    res.json({ ok: true, report });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'FreeAstroAPI PoC benchmark failed';
    res.status(502).json({ error: message });
  }
});

// 8B-bis. Chart Engine Laboratory — Foundational Calculation Engine V2 (Isolated, Read-Only)
const v2TextEncoder = new TextEncoder();

function setPrivateNoStoreHeaders(res: import('express').Response): void {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Vary', 'Authorization');
}

async function resolveNonProviderIanaTimezone(params: {
  latitude: number;
  longitude: number;
  country?: string | null;
}): Promise<{ ianaTimezone: string; source: 'india_deterministic' | 'open_meteo_coord' } | null> {
  const country = String(params.country || '').trim();
  if (
    /\bindia\b/i.test(country) &&
    params.latitude >= 6 &&
    params.latitude <= 38 &&
    params.longitude >= 68 &&
    params.longitude <= 98
  ) {
    return { ianaTimezone: 'Asia/Kolkata', source: 'india_deterministic' };
  }

  try {
    const signal =
      typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
        ? AbortSignal.timeout(3000)
        : undefined;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
      params.latitude.toFixed(4)
    )}&longitude=${encodeURIComponent(params.longitude.toFixed(4))}&timezone=auto&forecast_days=1`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      ...(signal ? { signal } : {}),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { timezone?: unknown };
    if (typeof json?.timezone === 'string' && json.timezone.trim()) {
      return { ianaTimezone: json.timezone.trim(), source: 'open_meteo_coord' };
    }
    return null;
  } catch {
    return null;
  }
}

router.get('/v2-diagnostics/profiles', async (req: AuthenticatedRequest, res) => {
  setPrivateNoStoreHeaders(res);
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Supabase admin client is not configured.' });
    return;
  }

  const rawQ = String(req.query.q || '').trim().slice(0, 80);
  const safeFilterQ = rawQ.replace(/[,()%*]/g, ' ').trim();

  try {
    let query = supabaseAdmin
      .from('profiles')
      .select(
        'id, user_id, name, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, updated_at'
      )
      .order('updated_at', { ascending: false })
      .limit(50);

    if (safeFilterQ.length > 0) {
      query = query.or(
        `name.ilike.%${safeFilterQ}%,birth_city.ilike.%${safeFilterQ}%,birth_country.ilike.%${safeFilterQ}%`
      );
    }

    const { data, error } = await query;
    if (error) {
      res.status(500).json({ error: 'Failed to load profiles for V2 diagnostics.' });
      return;
    }

    res.json(
      redactSecretsDeep({
        profiles: data || [],
        secretStatus: getFreeAstroApiSecretStatus(),
        astroWaySecretStatus: getAstroWayApiSecretStatus(),
      })
    );
  } catch {
    res.status(500).json({ error: 'Unable to query profiles for V2 diagnostics.' });
  }
});

// Phase 05: Admin-only birth-detail correction for activated charts (preserves activation, zero charge)
router.patch('/profiles/:id/correct-birth-details', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend database is not configured.' });
    return;
  }

  const profileId = String(req.params.id || '').trim();
  if (!profileId) {
    res.status(400).json({ error: 'Profile ID is required.' });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : '';
  if (!reason) {
    res.status(400).json({
      error: 'A correction reason is required for audit logging.',
    });
    return;
  }

  try {
    const { data: existing, error: fetchErr } = await supabaseAdmin
      .from('profiles')
      .select(
        'id, user_id, name, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, activated_at'
      )
      .eq('id', profileId)
      .maybeSingle();

    if (fetchErr) {
      res.status(500).json({ error: 'Failed to load profile for correction.' });
      return;
    }
    if (!existing) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const nextBirthDate =
      typeof body.birth_date === 'string' && body.birth_date.trim()
        ? body.birth_date.trim()
        : String(existing.birth_date);
    const nextBirthTime =
      typeof body.birth_time === 'string' && body.birth_time.trim()
        ? body.birth_time.trim()
        : String(existing.birth_time);
    const nextBirthCity =
      typeof body.birth_city === 'string' && body.birth_city.trim()
        ? body.birth_city.trim()
        : String(existing.birth_city);
    const nextBirthState =
      body.birth_state !== undefined
        ? body.birth_state
          ? String(body.birth_state).trim()
          : null
        : (existing.birth_state as string | null) ?? null;
    const nextBirthCountry =
      typeof body.birth_country === 'string' && body.birth_country.trim()
        ? body.birth_country.trim()
        : String(existing.birth_country);
    const nextLat =
      body.latitude !== undefined ? Number(body.latitude) : Number(existing.latitude);
    const nextLon =
      body.longitude !== undefined ? Number(body.longitude) : Number(existing.longitude);
    const nextTz =
      body.timezone_offset !== undefined
        ? Number(body.timezone_offset)
        : Number(existing.timezone_offset);

    if (
      !Number.isFinite(nextLat) ||
      nextLat < -90 ||
      nextLat > 90 ||
      !Number.isFinite(nextLon) ||
      nextLon < -180 ||
      nextLon > 180 ||
      !Number.isFinite(nextTz) ||
      nextTz < -14 ||
      nextTz > 14
    ) {
      res.status(400).json({ error: 'Invalid latitude, longitude, or timezone_offset.' });
      return;
    }

    const compiled = await compileBirthChart({
      name: String(existing.name || 'Profile'),
      birthDate: nextBirthDate,
      birthTime: nextBirthTime,
      birthCity: nextBirthCity,
      birthState: nextBirthState,
      birthCountry: nextBirthCountry,
      latitude: nextLat,
      longitude: nextLon,
      timezoneOffset: nextTz,
    });

    const enriched = enrichCompiledChart(compiled.chartJson);
    const nextFingerprint = computeChartFingerprint({
      birthDate: nextBirthDate,
      birthTime: nextBirthTime,
      birthCity: nextBirthCity,
      birthCountry: nextBirthCountry,
      latitude: nextLat,
      longitude: nextLon,
    });

    const correctedAt = new Date().toISOString();
    const updatePayload: Record<string, unknown> = {
      birth_date: nextBirthDate,
      birth_time: nextBirthTime,
      birth_city: nextBirthCity,
      birth_state: nextBirthState,
      birth_country: nextBirthCountry,
      latitude: nextLat,
      longitude: nextLon,
      timezone_offset: nextTz,
      chart_json: enriched,
      chart_text_context: compiled.chartTextContext,
      chart_fingerprint: nextFingerprint,
      canonical_layer_a_json: null,
      updated_at: correctedAt,
      analytical_updated_at: correctedAt,
      // Explicitly preserve existing commercial entitlement without re-charging
      is_activated: Boolean(existing.is_activated),
      activated_at: existing.activated_at ?? null,
    };

    let { data: updated, error: updateErr } = await supabaseAdmin
      .from('profiles')
      .update(updatePayload)
      .eq('id', profileId)
      .select(
        'id, user_id, name, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, activated_at, updated_at'
      )
      .single();

    if (updateErr && isMissingColumnError(updateErr)) {
      delete updatePayload.canonical_layer_a_json;
      delete updatePayload.analytical_updated_at;
      const retry = await supabaseAdmin
        .from('profiles')
        .update(updatePayload)
        .eq('id', profileId)
        .select(
          'id, user_id, name, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, activated_at, updated_at'
        )
        .single();
      updated = retry.data;
      updateErr = retry.error;
    }

    if (updateErr || !updated) {
      res.status(500).json({ error: 'Failed to save corrected birth details.' });
      return;
    }

    const auditRecord = {
      action: 'admin_birth_detail_correction',
      profileId,
      ownerUserId: String(existing.user_id),
      adminUserId: req.appUser.id,
      adminEmail: req.appUser.email || null,
      reason,
      correctedAt,
      preservedActivation: Boolean(existing.is_activated),
      creditsCharged: 0,
      previousBirthDetails: {
        birth_date: existing.birth_date,
        birth_time: existing.birth_time,
        birth_city: existing.birth_city,
        birth_state: existing.birth_state ?? null,
        birth_country: existing.birth_country,
        latitude: Number(existing.latitude),
        longitude: Number(existing.longitude),
        timezone_offset: Number(existing.timezone_offset),
      },
      correctedBirthDetails: {
        birth_date: nextBirthDate,
        birth_time: nextBirthTime,
        birth_city: nextBirthCity,
        birth_state: nextBirthState,
        birth_country: nextBirthCountry,
        latitude: nextLat,
        longitude: nextLon,
        timezone_offset: nextTz,
      },
    };

    logger.info('[admin] Birth details corrected with activation preserved', auditRecord);

    invalidateProfileChartIntelligenceCache(profileId);
    if (existing.is_activated) {
      dispatchPreparationQueueWakeupNonBlocking({
        profileId,
        reason: 'profile_birth_updated',
        forceReset: true,
      });
    }

    res.json({
      corrected: true,
      profile: updated,
      auditRecord,
      creditsCharged: 0,
    });
  } catch (err) {
    logger.error('[admin] Birth detail correction failed', { profileId, error: err });
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to correct birth details.',
    });
  }
});

async function resolveV2DiagnosticInstantForProfile(params: {
  profile: Record<string, unknown>;
  ianaTimezoneOverride?: string | null;
  dstFoldDisambiguation?: DstFoldDisambiguation;
  birthTimePrecision?: BirthTimePrecision;
  nodeConvention?: 'mean' | 'true';
}) {
  const { profile } = params;
  const lat = Number(profile.latitude);
  const lng = Number(profile.longitude);
  let resolvedIana: string | null = params.ianaTimezoneOverride || null;
  let ianaInferenceNote: string | null = null;

  if (!resolvedIana) {
    const inferred = await resolveNonProviderIanaTimezone({
      latitude: lat,
      longitude: lng,
      country: profile.birth_country ? String(profile.birth_country) : null,
    });
    if (inferred) {
      resolvedIana = inferred.ianaTimezone;
      ianaInferenceNote = `IANA timezone "${inferred.ianaTimezone}" resolved via ${inferred.source}.`;
    }
  }

  const instant = resolveCanonicalBirthInstant({
    profileId: String(profile.id),
    name: String(profile.name || 'Unnamed Profile'),
    birthDate: String(profile.birth_date),
    birthTime: String(profile.birth_time),
    latitude: lat,
    longitude: lng,
    city: profile.birth_city ? String(profile.birth_city) : '',
    state: profile.birth_state ? String(profile.birth_state) : null,
    country: profile.birth_country ? String(profile.birth_country) : '',
    ianaTimezone: resolvedIana,
    dstFoldDisambiguation: params.dstFoldDisambiguation,
    explicitHistoricalUtcOffsetHours:
      typeof profile.timezone_offset === 'number' && Number.isFinite(profile.timezone_offset)
        ? profile.timezone_offset
        : null,
    birthTimePrecision: params.birthTimePrecision ?? 'exact',
    nodeConvention: params.nodeConvention ?? 'mean',
  });

  return { instant, resolvedIana, ianaInferenceNote, lat, lng };
}

function assembleV2DiagnosticBundleResponse(params: {
  provider: V2DiagnosticProviderId;
  profile: Record<string, unknown>;
  lat: number;
  lng: number;
  instant: ReturnType<typeof resolveCanonicalBirthInstant>;
  layerA: Parameters<typeof buildLayerBMasterChartRecord>[0]['rawLayerA'];
  ianaInferenceNote: string | null;
  startedAtMs: number;
  heapBeforeBytes: number | null;
}) {
  const { provider, profile, lat, lng, instant, layerA, ianaInferenceNote, startedAtMs, heapBeforeBytes } = params;
  const compiledFoundationalChart = compileV2FoundationalChart({
    instant,
    astroWayRaw: provider === 'astroway' ? layerA : null,
    primaryLayerA: layerA,
  });
  const layerBMaster = compiledFoundationalChart.layerBMaster;
  const layerC = compiledFoundationalChart.layerCShell;
  const layerCInputContract = prepareLayerCAnalyticalInput(compiledFoundationalChart);
  const k01ToK04Bundle = buildAnalyticalKernelK03K04Bundle(layerCInputContract);
  const analyticalEvidenceRepository = k01ToK04Bundle.k01Repository;
  const k02PlanetaryStateIntelligence = k01ToK04Bundle.k02State;
  const k03ContextualAuthority = k01ToK04Bundle.k03Authority;
  const k04NatalIntelligenceGraph = k01ToK04Bundle.k04Relational.nig;
  const k04DispositorAndDependency = {
    engineVersion: k01ToK04Bundle.k04Relational.engineVersion,
    dispositorEngineVersion: k01ToK04Bundle.k04Relational.dispositorEngineVersion,
    p08EnrichmentVersion: k01ToK04Bundle.k04Relational.p08EnrichmentVersion,
    sourceInputFingerprint: k01ToK04Bundle.sourceInputFingerprint,
    generatedAtUtc: k01ToK04Bundle.k04Relational.generatedAtUtc,
    dispositorAnalysis: k01ToK04Bundle.k04Relational.dispositorAnalysis,
    p08InfluenceFootprint: k01ToK04Bundle.k04Relational.p08InfluenceFootprint,
  };
  const k01ToK04AnalyticalBundle = {
    pipelineVersion: k01ToK04Bundle.pipelineVersion,
    generatedAtUtc: k01ToK04Bundle.generatedAtUtc,
    sourceInputFingerprint: k01ToK04Bundle.sourceInputFingerprint,
    manifest: k01ToK04Bundle.manifest,
    enrichmentProjection: k01ToK04Bundle.enrichmentProjection,
    k03RelationalContextBridge: k01ToK04Bundle.k03RelationalContextBridge,
    k03Pass1Summary: {
      cearCount: k01ToK04Bundle.k03Pass1Authority.cearRecords.length,
      relationalContextApplied: k01ToK04Bundle.k03Pass1Authority.relationalContextApplied,
      independenceSummaries: k01ToK04Bundle.k03Pass1Authority.independenceSummaries,
    },
    k03Pass2Summary: {
      cearCount: k01ToK04Bundle.k03Authority.cearRecords.length,
      relationalContextApplied: k01ToK04Bundle.k03Authority.relationalContextApplied,
      independenceSummaries: k01ToK04Bundle.k03Authority.independenceSummaries,
    },
  };
  const k01ToK07Bundle = evaluateK05ToK07FromK04Bundle(k01ToK04Bundle);
  const k05ToK07FocusedSummary = buildFocusedK01ToK07ConsumptionView(k01ToK07Bundle);
  const k05ToK07RepresentationEfficiency = analyzeK01ToK07RepresentationEfficiency(
    k01ToK07Bundle,
    { normalizeVolatileFields: true }
  );
  const q01QuantitativeIntelligence = evaluateQ01FromK07Bundle(k01ToK07Bundle);
  const q02PlanetaryHealthIntelligence = evaluateQ02FromQ01AndK07({
    k01ToK07Bundle,
    q01Output: q01QuantitativeIntelligence,
  });
  const q03Q04StartedAt = Date.now();
  const combinedQ03Q04 = evaluateQ03Q04CombinedPackage(
    k01ToK07Bundle,
    q02PlanetaryHealthIntelligence,
    {
      q03Options: { angularUncertaintyEnvelopeDeg: 0.1 },
      q04Options: {},
    }
  );
  const q03Q04Ms = Math.max(0, Date.now() - q03Q04StartedAt);
  const q03FoundationalHealth = {
    ...combinedQ03Q04.q03.diagnostic,
    threeTierByteSizes: combinedQ03Q04.q03.byteSizes,
    invariantPassed: combinedQ03Q04.q03.invariantPassed,
    contextualChartReferences: combinedQ03Q04.contextualChartReferences.q03,
  };
  const q04PlanetaryAuthority = {
    ...combinedQ03Q04.q04.diagnostic,
    threeTierByteSizes: combinedQ03Q04.q04.byteSizes,
    invariantPassed: combinedQ03Q04.q04.invariantPassed,
    contextualChartReferences: combinedQ03Q04.contextualChartReferences.q04,
  };
  const q03Q04SharedMetadata = combinedQ03Q04.sharedMetadata;
  const q05Q06StartedAt = Date.now();
  const combinedQ05Q06 = evaluateQ05Q06CombinedPackage(
    k01ToK07Bundle,
    q02PlanetaryHealthIntelligence,
    combinedQ03Q04.q03.diagnostic,
    combinedQ03Q04.q04.diagnostic,
    {}
  );
  const q05Q06Ms = Math.max(0, Date.now() - q05Q06StartedAt);
  const q05YogaStrength = {
    ...combinedQ05Q06.q05YogaStrength,
    schemaVersion: combinedQ05Q06.schemaVersion,
    pipelineVersion: combinedQ05Q06.pipelineVersion,
    chartVersion: combinedQ05Q06.chartVersion,
    sourceInputFingerprint: combinedQ05Q06.sourceInputFingerprint,
    empiricalStatus: combinedQ05Q06.empiricalStatus,
    vectorsByConfigId: combinedQ05Q06.normalizedCanonical.yogaVectorsByConfigId,
    projections: {
      yi01_qualified_yoga_inventory: combinedQ05Q06.projections.yi01_qualified_yoga_inventory,
      yi02_top_yogas_by_declared_measurement:
        combinedQ05Q06.projections.yi02_top_yogas_by_declared_measurement,
      yi03_yoga_purity_and_potency_breakdown:
        combinedQ05Q06.projections.yi03_yoga_purity_and_potency_breakdown,
      yi04_participant_health_and_role_breakdown:
        combinedQ05Q06.projections.yi04_participant_health_and_role_breakdown,
      yi05_yoga_structural_significance:
        combinedQ05Q06.projections.yi05_yoga_structural_significance,
      yi06_reinforcement_and_limitation_explorer:
        combinedQ05Q06.projections.yi06_reinforcement_and_limitation_explorer,
      yi07_yoga_dependency_and_cluster_explorer:
        combinedQ05Q06.projections.yi07_yoga_dependency_and_cluster_explorer,
      yi08_yoga_analytical_trace: combinedQ05Q06.projections.yi08_yoga_analytical_trace,
    },
    experimentalEvaluations: combinedQ05Q06.dimensionsAndComparison.experimentalEvaluations.filter(
      (ev) => ev.indexTarget === 'YSI'
    ),
    threeTierByteSizes: combinedQ05Q06.byteSizes,
    invariantPassed: combinedQ05Q06.invariantPassed,
    contextualChartReferences: {
      chartVersion: combinedQ05Q06.contextualChartReferences.chartVersion,
      indexId: combinedQ05Q06.contextualChartReferences.yogaIndexId,
      readyForConversationalGrounding:
        combinedQ05Q06.contextualChartReferences.readyForConversationalGrounding,
      referencesByConfigId: combinedQ05Q06.contextualChartReferences.yogaReferencesByConfigId,
      allEvidenceIds: combinedQ05Q06.contextualChartReferences.allEvidenceIds,
    },
  };
  const q06DoshaStrength = {
    ...combinedQ05Q06.q06DoshaStrength,
    schemaVersion: combinedQ05Q06.schemaVersion,
    pipelineVersion: combinedQ05Q06.pipelineVersion,
    chartVersion: combinedQ05Q06.chartVersion,
    sourceInputFingerprint: combinedQ05Q06.sourceInputFingerprint,
    empiricalStatus: combinedQ05Q06.empiricalStatus,
    vectorsByConfigId: combinedQ05Q06.normalizedCanonical.doshaVectorsByConfigId,
    projections: {
      di01_qualified_dosha_inventory: combinedQ05Q06.projections.di01_qualified_dosha_inventory,
      di02_original_vs_residual_dosha_condition:
        combinedQ05Q06.projections.di02_original_vs_residual_dosha_condition,
      di03_most_significant_doshas_by_declared_measurement:
        combinedQ05Q06.projections.di03_most_significant_doshas_by_declared_measurement,
      di04_afflicting_mechanism_breakdown:
        combinedQ05Q06.projections.di04_afflicting_mechanism_breakdown,
      di05_participant_and_structural_exposure:
        combinedQ05Q06.projections.di05_participant_and_structural_exposure,
      di06_mitigation_and_cancellation_explorer:
        combinedQ05Q06.projections.di06_mitigation_and_cancellation_explorer,
      di07_independent_compensation_explorer:
        combinedQ05Q06.projections.di07_independent_compensation_explorer,
      di08_dosha_analytical_trace: combinedQ05Q06.projections.di08_dosha_analytical_trace,
    },
    experimentalEvaluations: combinedQ05Q06.dimensionsAndComparison.experimentalEvaluations.filter(
      (ev) => ev.indexTarget === 'DSI'
    ),
    threeTierByteSizes: combinedQ05Q06.byteSizes,
    invariantPassed: combinedQ05Q06.invariantPassed,
    contextualChartReferences: {
      chartVersion: combinedQ05Q06.contextualChartReferences.chartVersion,
      indexId: combinedQ05Q06.contextualChartReferences.doshaIndexId,
      readyForConversationalGrounding:
        combinedQ05Q06.contextualChartReferences.readyForConversationalGrounding,
      referencesByConfigId: combinedQ05Q06.contextualChartReferences.doshaReferencesByConfigId,
      allEvidenceIds: combinedQ05Q06.contextualChartReferences.allEvidenceIds,
    },
  };
  const q05Q06SharedMetadata = {
    ...combinedQ05Q06.sharedMetadata,
    threeTierByteSizes: combinedQ05Q06.byteSizes,
    invariantPassed: combinedQ05Q06.invariantPassed,
    coverageInventory: combinedQ05Q06.foundation.coverageInventory,
    expansionRegister: combinedQ05Q06.foundation.expansionRegister,
    clusters: combinedQ05Q06.foundation.clusters,
    configurations: combinedQ05Q06.foundation.configurations,
    coexistenceSummary: combinedQ05Q06.dimensionsAndComparison.coexistenceSummary,
    dependabilityAndDualViews: combinedQ05Q06.dimensionsAndComparison.dependabilityAndDualViews,
    rejectedComparisons: combinedQ05Q06.dimensionsAndComparison.rankings.rejectedComparisons,
    paretoTradeoffRankings: combinedQ05Q06.dimensionsAndComparison.rankings.paretoTradeoffRankings,
    sharedProjections: {
      yd01_yoga_dosha_interaction_matrix:
        combinedQ05Q06.projections.yd01_yoga_dosha_interaction_matrix,
      yd02_configuration_overlap_explorer:
        combinedQ05Q06.projections.yd02_configuration_overlap_explorer,
      yd03_configuration_dependability: combinedQ05Q06.projections.yd03_configuration_dependability,
      yd04_experimental_ysi_dsi_model_laboratory:
        combinedQ05Q06.projections.yd04_experimental_ysi_dsi_model_laboratory,
    },
    normalizedCanonical: combinedQ05Q06.normalizedCanonical,
    focusedConsumption: combinedQ05Q06.focusedConsumption,
    stageTelemetry: combinedQ05Q06.stageTelemetry,
  };
  const q07Q08StartedAt = Date.now();
  const combinedQ07Q08 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle,
    q02Output: q02PlanetaryHealthIntelligence,
    q01Output: q01QuantitativeIntelligence,
    q03Output: combinedQ03Q04.q03.diagnostic,
    q04Output: combinedQ03Q04.q04.diagnostic,
    q05q06Output: combinedQ05Q06,
    options: {
      birthInstant: instant,
      scenarios: { budget: { maxScenarios: 20 } },
    },
  });
  const q07Q08Ms = Math.max(0, Date.now() - q07Q08StartedAt);
  const q07ComparativeAndComposite = {
    ...combinedQ07Q08.q07ComparativeAndComposite,
    baselineRankingStability: combinedQ07Q08.q07Baseline.rankingStabilityExplorer,
    projections: {
      planetary_health_comparisons: combinedQ07Q08.projections.planetary_health_comparisons,
      nodal_condition_comparisons: combinedQ07Q08.projections.nodal_condition_comparisons,
      planetary_authority_comparisons: combinedQ07Q08.projections.planetary_authority_comparisons,
      house_strength_and_condition_comparisons:
        combinedQ07Q08.projections.house_strength_and_condition_comparisons,
      yoga_and_dosha_comparisons: combinedQ07Q08.projections.yoga_and_dosha_comparisons,
      cross_index_relationship_matrix: combinedQ07Q08.projections.cross_index_relationship_matrix,
      mixed_condition_profiles: combinedQ07Q08.projections.mixed_condition_profiles,
      support_and_constraint_comparisons:
        combinedQ07Q08.projections.support_and_constraint_comparisons,
      composite_model_evaluation_dossier:
        combinedQ07Q08.projections.composite_model_evaluation_dossier,
      ranking_stability_explorer: combinedQ07Q08.projections.ranking_stability_explorer,
    },
  };
  const q08DependabilityAndScenarios = {
    ...combinedQ07Q08.q08DependabilityAndScenarios,
    projections: {
      birth_data_integrity_profile: combinedQ07Q08.projections.birth_data_integrity_profile,
      evidence_dependability_explorer: combinedQ07Q08.projections.evidence_dependability_explorer,
      boundary_sensitivity_map: combinedQ07Q08.projections.boundary_sensitivity_map,
      natal_chart_stress_testing_results:
        combinedQ07Q08.projections.natal_chart_stress_testing_results,
      scenario_comparison_explorer: combinedQ07Q08.projections.scenario_comparison_explorer,
      robust_natal_core: combinedQ07Q08.projections.robust_natal_core,
      conditional_and_sensitive_findings:
        combinedQ07Q08.projections.conditional_and_sensitive_findings,
      methodological_stability_explorer:
        combinedQ07Q08.projections.methodological_stability_explorer,
      dependency_reliability_trace: combinedQ07Q08.projections.dependency_reliability_trace,
      robust_vs_comprehensive_comparison:
        combinedQ07Q08.projections.robust_vs_comprehensive_comparison,
    },
  };
  const q07Q08SharedMetadata = {
    ...combinedQ07Q08.sharedMetadata,
    schemaVersion: combinedQ07Q08.schemaVersion,
    pipelineVersion: combinedQ07Q08.pipelineVersion,
    cacheIdentityHash: combinedQ07Q08.cacheIdentityHash,
    threeTierByteSizes: combinedQ07Q08.byteSizes,
    invariantPassed: combinedQ07Q08.invariantPassed,
    normalizedCanonical: combinedQ07Q08.normalizedCanonical,
    focusedConsumption: combinedQ07Q08.focusedConsumption,
    stageTelemetry: combinedQ07Q08.stageTelemetry,
    downstreamConsumerViews: Object.fromEntries(
      Q07_Q08_DOWNSTREAM_CONSUMER_IDS.map((cid) => [
        cid,
        resolveQ07Q08DownstreamConsumerView(combinedQ07Q08, cid),
      ])
    ),
  };
  const k08K09StartedAt = Date.now();
  const effectiveTargetDateIso =
    layerCInputContract.referenceDateTiming?.referenceDateIso ?? new Date().toISOString().slice(0, 10);
  const combinedK08K09 = evaluateDev07K08K09Pipeline({
    k01ToK07Bundle,
    q07q08Output: combinedQ07Q08,
    options: {
      referenceDateIso: effectiveTargetDateIso,
    },
  });
  const k08K09Ms = Math.max(0, Date.now() - k08K09StartedAt);
  const k08Deliverability = combinedK08K09.k08Deliverability;
  const k09TemporalIntelligence = combinedK08K09.k09TemporalIntelligence;
  const k08K09SharedMetadata = {
    schemaVersion: combinedK08K09.schemaVersion,
    pipelineVersion: combinedK08K09.pipelineVersion,
    chartVersion: combinedK08K09.chartVersion,
    referenceDateIso: combinedK08K09.referenceDateIso,
    targetUtcIso: combinedK08K09.targetUtcIso,
    natalCacheIdentityHash: combinedK08K09.natalCacheIdentityHash,
    temporalCacheIdentityHash: combinedK08K09.temporalCacheIdentityHash,
    natalReusedFromCache: combinedK08K09.natalReusedFromCache,
    canonicalUniversalDeliverabilityScore: combinedK08K09.canonicalUniversalDeliverabilityScore,
    canonicalUniversalActivationScore: combinedK08K09.canonicalUniversalActivationScore,
    compositeAuthorized: combinedK08K09.compositeAuthorized,
    empiricalStatus: combinedK08K09.empiricalStatus,
    stageTelemetry: combinedK08K09.stageTelemetry,
    ...combinedK08K09.sharedMetadata,
    productBridgeIds: [...DEV07_PRODUCT_BRIDGE_IDS],
    productBridges: combinedK08K09.productBridges,
  };
  const stageDurationById = new Map(
    k01ToK07Bundle.manifest.stages.map((s) => [s.stageId, s.durationMs])
  );
  const analyticalKernelStageDurationsMs = {
    k01Ms: stageDurationById.get('stage1_k01_evidence_repository') ?? null,
    k02Ms: stageDurationById.get('stage2_k02_planetary_states') ?? null,
    k03Pass1Ms: stageDurationById.get('stage3_k03_contextual_authority_pass1') ?? null,
    k04Ms: stageDurationById.get('stage4_k04_relational_intelligence') ?? null,
    k03Pass2Ms: stageDurationById.get('stage5_k03_relational_enrichment_pass2') ?? null,
    k05Ms: stageDurationById.get('stage6_k05_interaction_intelligence') ?? null,
    k06Ms: stageDurationById.get('stage7_k06_structural_intelligence') ?? null,
    k07Ms: stageDurationById.get('stage8_k07_conflict_intelligence') ?? null,
    q01Ms: q01QuantitativeIntelligence.totalDurationMs,
    q02Ms: q02PlanetaryHealthIntelligence.totalDurationMs,
    q03Q04Ms,
    q05Q06Ms,
    q07Q08Ms,
    k08K09Ms,
    totalPipelineMs: k01ToK07Bundle.manifest.totalDurationMs,
    totalWithQ01Ms: Number(
      (k01ToK07Bundle.manifest.totalDurationMs + q01QuantitativeIntelligence.totalDurationMs).toFixed(3)
    ),
    totalWithQ02Ms: Number(
      (
        k01ToK07Bundle.manifest.totalDurationMs +
        q01QuantitativeIntelligence.totalDurationMs +
        q02PlanetaryHealthIntelligence.totalDurationMs
      ).toFixed(3)
    ),
    totalWithQ03Q04Ms: Number(
      (
        k01ToK07Bundle.manifest.totalDurationMs +
        q01QuantitativeIntelligence.totalDurationMs +
        q02PlanetaryHealthIntelligence.totalDurationMs +
        q03Q04Ms
      ).toFixed(3)
    ),
    totalWithQ05Q06Ms: Number(
      (
        k01ToK07Bundle.manifest.totalDurationMs +
        q01QuantitativeIntelligence.totalDurationMs +
        q02PlanetaryHealthIntelligence.totalDurationMs +
        q03Q04Ms +
        q05Q06Ms
      ).toFixed(3)
    ),
    totalWithQ07Q08Ms: Number(
      (
        k01ToK07Bundle.manifest.totalDurationMs +
        q01QuantitativeIntelligence.totalDurationMs +
        q02PlanetaryHealthIntelligence.totalDurationMs +
        q03Q04Ms +
        q05Q06Ms +
        q07Q08Ms
      ).toFixed(3)
    ),
    totalWithK08K09Ms: Number(
      (
        k01ToK07Bundle.manifest.totalDurationMs +
        q01QuantitativeIntelligence.totalDurationMs +
        q02PlanetaryHealthIntelligence.totalDurationMs +
        q03Q04Ms +
        q05Q06Ms +
        q07Q08Ms +
        k08K09Ms
      ).toFixed(3)
    ),
  };
  const k05InteractionSummary = {
    engineVersion: k01ToK07Bundle.k05Interaction.engineVersion,
    pmlSchemaVersion: k01ToK07Bundle.k05Interaction.pmlSchemaVersion,
    specGateNotice: k01ToK07Bundle.k05Interaction.specGateNotice,
    focusedConsumption: k01ToK07Bundle.k05Interaction.focusedConsumption,
    pml: {
      schemaVersion: k01ToK07Bundle.k05Interaction.pml.schemaVersion,
      totalEntries: k01ToK07Bundle.k05Interaction.pml.entries.length,
      countsByEntityKind: k01ToK07Bundle.k05Interaction.pml.countsByEntityKind,
      countsByTargetProperty: k01ToK07Bundle.k05Interaction.pml.countsByTargetProperty,
      countsByMechanism: k01ToK07Bundle.k05Interaction.pml.countsByMechanism,
      entries: k01ToK07Bundle.k05Interaction.pml.entries.map((entry) => ({
        modificationId: entry.modificationId,
        sourceEntity: entry.sourceEntity,
        targetEntity: entry.targetEntity,
        targetEntityKind: entry.targetEntityKind,
        targetProperty: entry.targetProperty,
        mechanism: entry.mechanism,
        ruleRef: entry.ruleRef,
        executionOrder: entry.executionOrder,
        executionStatus: entry.executionStatus,
        originalState: {
          qualitativeClass: entry.originalState.qualitativeClass,
          status: entry.originalState.status,
          trustCeiling: entry.originalState.trustCeiling,
        },
        appliedModification: {
          operationClass: entry.appliedModification.operationClass,
          categoricalOutcome: entry.appliedModification.categoricalOutcome,
          summary: entry.appliedModification.summary,
        },
        resultingState: {
          qualitativeClass: entry.resultingState.qualitativeClass,
          status: entry.resultingState.status,
          trustCeiling: entry.resultingState.trustCeiling,
        },
        residualState: entry.residualState,
        independentSupportOrCompensation: entry.independentSupportOrCompensation,
        unresolvedPrerequisites: entry.unresolvedPrerequisites,
      })),
    },
    qualificationSummary: {
      countsByResult: k01ToK07Bundle.k05Interaction.qualificationRecords.countsByResult,
      highStrengthOverrideAttemptsBlocked:
        k01ToK07Bundle.k05Interaction.qualificationRecords.highStrengthOverrideAttemptsBlocked,
      ac6ExcludedEvidenceIds:
        k01ToK07Bundle.k05Interaction.qualificationRecords.ac6ExcludedEvidenceIds,
      totalEvaluations: k01ToK07Bundle.k05Interaction.qualificationRecords.evaluations.length,
    },
    cyclicDispositorSafeguards:
      k01ToK07Bundle.k05Interaction.dependencyTransmissionRecords.cyclicDispositorSafeguards,
    neechaBhangaAudit: k01ToK07Bundle.k05Interaction.neechaBhangaAudit,
    configurationIntegritySummary:
      k01ToK07Bundle.k05Interaction.configurationIntegrityRecords.map((cfg) => ({
        configurationEntityId: cfg.configurationEntityId,
        name: cfg.name,
        configurationType: cfg.configurationType,
        chartFrame: cfg.chartFrame,
        qualificationResult: cfg.qualification.result,
        purityStatus: cfg.purity.status,
        integrityStatus: cfg.integrity.status,
        inCycleBasin: cfg.dependencyExposure.inCycleBasin,
        executionStatus: cfg.executionStatus,
      })),
    unresolvedRequirementsCount: k01ToK07Bundle.k05Interaction.unresolvedRequirements.length,
    unresolvedRequirements: k01ToK07Bundle.k05Interaction.unresolvedRequirements,
    planetaryHealthProfiles: k01ToK07Bundle.k05Interaction.planetaryHealthProfiles,
    registrySnapshot: k01ToK07Bundle.k05Interaction.registrySnapshot,
    empiricalStatus: k01ToK07Bundle.k05Interaction.empiricalStatus,
  };
  const k06StructuralSummary = {
    engineVersion: k01ToK07Bundle.k06Structural.engineVersion,
    nssSchemaVersion: k01ToK07Bundle.k06Structural.nssSchemaVersion,
    focusedConsumption: k01ToK07Bundle.k06Structural.focusedConsumption,
    natalStructuralSignature: k01ToK07Bundle.k06Structural.natalStructuralSignature,
    findingsSummary: k01ToK07Bundle.k06Structural.findings.map((f) => ({
      findingId: f.id,
      structuralDimension: f.structuralDimension,
      findingType: f.findingType,
      title: `${f.findingType} · ${f.analyticalScope}`,
      primaryEntities: f.primaryEntities,
      executionStatus: f.envelope.executionStatus,
      rationale: f.rationale,
    })),
    countsSummary: k01ToK07Bundle.k06Structural.countsSummary,
    epistemicGuarantees: k01ToK07Bundle.k06Structural.epistemicGuarantees,
    empiricalStatus: k01ToK07Bundle.k06Structural.empiricalStatus,
  };
  const k07ConflictSummary = {
    engineVersion: k01ToK07Bundle.k07Conflict.engineVersion,
    cirSchemaVersion: k01ToK07Bundle.k07Conflict.cirSchemaVersion,
    rerSchemaVersion: k01ToK07Bundle.k07Conflict.rerSchemaVersion,
    ncsSchemaVersion: k01ToK07Bundle.k07Conflict.ncsSchemaVersion,
    reconciliationRegistrySnapshot: getK07ReconciliationRegistrySnapshot(),
    focusedConsumption: k01ToK07Bundle.k07Conflict.focusedConsumption,
    cirRecords: k01ToK07Bundle.k07Conflict.cirRecords,
    reconciliationExecutionRecords: k01ToK07Bundle.k07Conflict.reconciliationExecutionRecords,
    conflictResolutionMatrix: k01ToK07Bundle.k07Conflict.conflictResolutionMatrix,
    conflictDependencyGraph: k01ToK07Bundle.k07Conflict.conflictDependencyGraph,
    natalConflictSignature: k01ToK07Bundle.k07Conflict.natalConflictSignature,
    conflictStabilityMatrix: k01ToK07Bundle.k07Conflict.conflictStabilityMatrix,
    fourAxisStatusDistribution: k01ToK07Bundle.k07Conflict.fourAxisStatusDistribution,
    issueRegisterFindingsSummary: k01ToK07Bundle.k07Conflict.issueRegisterFindingsSummary,
    countsSummary: k01ToK07Bundle.k07Conflict.countsSummary,
    epistemicGuarantees: k01ToK07Bundle.k07Conflict.epistemicGuarantees,
    empiricalStatus: k01ToK07Bundle.k07Conflict.empiricalStatus,
  };
  const analyticalRuleRegistry = exportRuleRegistrySnapshot();
  const verificationReport = {
    ...compiledFoundationalChart.verification,
    analyticalKernelVerification: {
      pipelineVersion: k01ToK04Bundle.pipelineVersion,
      k05ToK07PipelineVersion: k01ToK07Bundle.pipelineVersion,
      manifest: k01ToK04Bundle.manifest,
      k05ToK07ManifestSummary: {
        stageOrder: k01ToK07Bundle.manifest.stageOrder,
        totalDurationMs: k01ToK07Bundle.manifest.totalDurationMs,
        stageDurationsMs: analyticalKernelStageDurationsMs,
        summaryCounts: k01ToK07Bundle.manifest.summaryCounts,
        compatibilityGuarantees: k01ToK07Bundle.manifest.compatibilityGuarantees,
      },
      k01LineageCycleCheckPassed: k01ToK04Bundle.k01Repository.lineageGraph.cycleCheckPassed,
      k02RuleEvaluations: k01ToK04Bundle.k02State.ruleExecutionSummary.totalEvaluations,
      k02UnregisteredRuleRejections:
        k01ToK04Bundle.k02State.ruleExecutionSummary.unregisteredRuleRejections,
      k03Pass1CearCount: k01ToK04Bundle.k03Pass1Authority.cearRecords.length,
      k03Pass2CearCount: k01ToK04Bundle.k03Authority.cearRecords.length,
      k03DoubleCountingGuardsApplied:
        k01ToK04Bundle.k03Authority.independenceSummaries.doubleCountingGuardsApplied,
      k04NigStats: k01ToK04Bundle.k04Relational.nig.verificationStats,
      k04D1Dci: k01ToK04Bundle.k04Relational.dispositorAnalysis.primaryD1Frame?.dci ?? null,
      k05PmlEntriesCount: k01ToK07Bundle.k05Interaction.pml.entries.length,
      k06StructuralFindingsCount: k01ToK07Bundle.k06Structural.countsSummary.totalFindings,
      k07TotalCirs: k01ToK07Bundle.k07Conflict.countsSummary.totalCirs,
      k07TotalRers: k01ToK07Bundle.k07Conflict.countsSummary.totalRers,
      k07ActiveNcsFingerprintsCount:
        k01ToK07Bundle.k07Conflict.natalConflictSignature.activeFingerprintIds.length,
      q03InvariantPassed: combinedQ03Q04.q03.invariantPassed,
      q04InvariantPassed: combinedQ03Q04.q04.invariantPassed,
      q03ActiveFingerprintsCount:
        combinedQ03Q04.q03.diagnostic.focusedConsumption.activeFingerprintIds.length,
      q04NonCircularityVerified: combinedQ03Q04.sharedMetadata.nonCircularityVerified,
      q03Q04InputImmutabilityVerified: combinedQ03Q04.sharedMetadata.inputImmutabilityVerified,
      q05Q06InvariantPassed: combinedQ05Q06.invariantPassed,
      q05Q06InputImmutabilityVerified: combinedQ05Q06.sharedMetadata.inputImmutabilityVerified,
      q02R01ResolvedViaK04AspectLineage:
        combinedQ05Q06.sharedMetadata.q02R01ResolvedViaK04AspectLineage,
      q05YogaConfigsCount: Object.keys(combinedQ05Q06.q05YogaStrength.profiles).length,
      q06DoshaConfigsCount: Object.keys(combinedQ05Q06.q06DoshaStrength.profiles).length,
      q07Q08InvariantPassed: combinedQ07Q08.invariantPassed,
      q07Q08InputImmutabilityVerified: combinedQ07Q08.sharedMetadata.inputImmutabilityVerified,
      q07Q08CacheIdentityHash: combinedQ07Q08.cacheIdentityHash,
      q07Q08ProjectionsCount: Object.keys(combinedQ07Q08.projections).length,
      k08CompleteHash: k08Deliverability.k08CompleteHash,
      k09TemporalHash: k09TemporalIntelligence.k09TemporalHash,
      k08K09NatalCacheIdentityHash: combinedK08K09.natalCacheIdentityHash,
      k08K09TemporalCacheIdentityHash: combinedK08K09.temporalCacheIdentityHash,
      k08K09NatalImmutabilityVerified: combinedK08K09.sharedMetadata.natalImmutabilityVerified,
      k08K09UpstreamImmutabilityVerified: combinedK08K09.sharedMetadata.upstreamImmutabilityVerified,
      externalValidationAchieved:
        k01ToK04Bundle.k01Repository.sourceChart.externalValidationAchieved,
    },
  };
  const legacyVsV2Comparison = buildLegacyVsV2ComparisonReport({
    profileId: String(profile.id),
    profileName: String(profile.name || 'Unnamed Profile'),
    legacyChartJson: profile.chart_json ?? null,
    instant,
    layerB: layerBMaster,
  });

  const canonicalStrengthDiagnostics = buildCanonicalStrengthDiagnosticSummary({
    layerB: layerBMaster,
    layerA,
    legacyChartJson: profile.chart_json ?? null,
  });

  const sanitizedPayload = redactSecretsDeep({
    bundleMetadata: {
      laboratory: 'Chart Engine Laboratory — Foundational Calculation Engine V2',
      provider,
      generatedAtUtc: new Date().toISOString(),
      runtimeEnvironment:
        typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !== 'undefined' ||
        (typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers')
          ? 'cloudflare_worker'
          : 'node_express',
      readOnlyProfileSource: true,
      profileMutated: false,
      productionEngineModified: false,
      ianaInferenceNote,
    },
    profileSummary: {
      id: profile.id,
      name: profile.name,
      birthDate: profile.birth_date,
      birthTime: profile.birth_time,
      birthCity: profile.birth_city,
      birthState: profile.birth_state,
      birthCountry: profile.birth_country,
      latitude: lat,
      longitude: lng,
      storedTimezoneOffset: profile.timezone_offset,
      isActivated: Boolean(profile.is_activated),
      hasLegacyChart: Boolean(profile.chart_json),
    },
    layerA,
    layerB: layerBMaster,
    layerC,
    datasetManifest: compiledFoundationalChart.manifest,
    compiledFoundationalChart,
    layerCInputContract,
    analyticalEvidenceRepository,
    k02PlanetaryStateIntelligence,
    k03ContextualAuthority,
    k04NatalIntelligenceGraph,
    k04DispositorAndDependency,
    k01ToK04AnalyticalBundle,
    k05InteractionSummary,
    k06StructuralSummary,
    k07ConflictSummary,
    k05ToK07FocusedSummary,
    k05ToK07RepresentationEfficiency,
    q01QuantitativeIntelligence,
    q02PlanetaryHealthIntelligence,
    q03FoundationalHealth,
    q04PlanetaryAuthority,
    q03Q04SharedMetadata,
    q05YogaStrength,
    q06DoshaStrength,
    q05Q06SharedMetadata,
    q07ComparativeAndComposite,
    q08DependabilityAndScenarios,
    q07Q08SharedMetadata,
    k08Deliverability,
    k09TemporalIntelligence,
    k08K09SharedMetadata,
    analyticalRuleRegistry,
    canonicalStrengthDiagnostics,
    verificationReport,
    legacyVsV2Comparison,
  });

  const heapAfterBytes = readRuntimeHeapBytes();
  const executionDurationMs = Math.max(0, Date.now() - startedAtMs);

  const artifactSizesBytes = {
    layerABytes: v2TextEncoder.encode(JSON.stringify(sanitizedPayload.layerA)).length,
    layerBBytes: v2TextEncoder.encode(JSON.stringify(sanitizedPayload.layerB)).length,
    layerCBytes: v2TextEncoder.encode(JSON.stringify(sanitizedPayload.layerC)).length,
    compiledFoundationalChartBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.compiledFoundationalChart)
    ).length,
    analyticalEvidenceRepositoryBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.analyticalEvidenceRepository)
    ).length,
    k02PlanetaryStateIntelligenceBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.k02PlanetaryStateIntelligence)
    ).length,
    k03ContextualAuthorityBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.k03ContextualAuthority)
    ).length,
    k04NatalIntelligenceGraphBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.k04NatalIntelligenceGraph)
    ).length,
    k04DispositorAndDependencyBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.k04DispositorAndDependency)
    ).length,
    k01ToK04AnalyticalBundleBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.k01ToK04AnalyticalBundle)
    ).length,
    k05InteractionSummaryBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.k05InteractionSummary)
    ).length,
    k06StructuralSummaryBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.k06StructuralSummary)
    ).length,
    k07ConflictSummaryBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.k07ConflictSummary)
    ).length,
    k05ToK07FocusedSummaryBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.k05ToK07FocusedSummary)
    ).length,
    k05ToK07RepresentationEfficiencyBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.k05ToK07RepresentationEfficiency)
    ).length,
    q01QuantitativeIntelligenceBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.q01QuantitativeIntelligence)
    ).length,
    q01FocusedSummaryBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.q01QuantitativeIntelligence?.focusedConsumption ?? null)
    ).length,
    q01NormalizedCanonicalBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.q01QuantitativeIntelligence?.normalizedCanonical ?? null)
    ).length,
    q01DemosAndRegistryBytes: v2TextEncoder.encode(
      JSON.stringify({
        registrySnapshot: sanitizedPayload.q01QuantitativeIntelligence?.registrySnapshot ?? null,
        realChartDemonstrations:
          sanitizedPayload.q01QuantitativeIntelligence?.realChartDemonstrations ?? null,
        syntheticImdDemonstrations:
          sanitizedPayload.q01QuantitativeIntelligence?.syntheticImdDemonstrations ?? null,
      })
    ).length,
    q02PlanetaryHealthBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.q02PlanetaryHealthIntelligence)
    ).length,
    q02FocusedSummaryBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.q02PlanetaryHealthIntelligence?.focusedConsumption ?? null)
    ).length,
    q02NormalizedCanonicalBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.q02PlanetaryHealthIntelligence?.normalizedCanonical ?? null)
    ).length,
    q02ExpandedForensicBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.q02PlanetaryHealthIntelligence?.expandedForensic ?? null)
    ).length,
    q03FoundationalHealthBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.q03FoundationalHealth)
    ).length,
    q03FocusedSummaryBytes:
      sanitizedPayload.q03FoundationalHealth?.threeTierByteSizes?.focusedConsumptionBytes ?? 0,
    q03NormalizedCanonicalBytes:
      sanitizedPayload.q03FoundationalHealth?.threeTierByteSizes?.normalizedCanonicalBytes ?? 0,
    q03ExpandedForensicBytes:
      sanitizedPayload.q03FoundationalHealth?.threeTierByteSizes?.expandedForensicBytes ?? 0,
    q04PlanetaryAuthorityBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.q04PlanetaryAuthority)
    ).length,
    q04FocusedSummaryBytes:
      sanitizedPayload.q04PlanetaryAuthority?.threeTierByteSizes?.focusedConsumptionBytes ?? 0,
    q04NormalizedCanonicalBytes:
      sanitizedPayload.q04PlanetaryAuthority?.threeTierByteSizes?.normalizedCanonicalBytes ?? 0,
    q04ExpandedForensicBytes:
      sanitizedPayload.q04PlanetaryAuthority?.threeTierByteSizes?.expandedForensicBytes ?? 0,
    q05YogaStrengthBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.q05YogaStrength)
    ).length,
    q06DoshaStrengthBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.q06DoshaStrength)
    ).length,
    q05Q06FocusedSummaryBytes:
      sanitizedPayload.q05Q06SharedMetadata?.threeTierByteSizes?.focusedConsumptionBytes ?? 0,
    q05Q06NormalizedCanonicalBytes:
      sanitizedPayload.q05Q06SharedMetadata?.threeTierByteSizes?.normalizedCanonicalBytes ?? 0,
    q05Q06ExpandedForensicBytes:
      sanitizedPayload.q05Q06SharedMetadata?.threeTierByteSizes?.expandedForensicBytes ?? 0,
    q07ComparativeBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.q07ComparativeAndComposite)
    ).length,
    q08DependabilityBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.q08DependabilityAndScenarios)
    ).length,
    q07Q08FocusedSummaryBytes:
      sanitizedPayload.q07Q08SharedMetadata?.threeTierByteSizes?.focusedConsumptionBytes ?? 0,
    q07Q08NormalizedCanonicalBytes:
      sanitizedPayload.q07Q08SharedMetadata?.threeTierByteSizes?.normalizedCanonicalBytes ?? 0,
    q07Q08ExpandedForensicBytes:
      sanitizedPayload.q07Q08SharedMetadata?.threeTierByteSizes?.expandedForensicBytes ?? 0,
    k08DeliverabilityBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.k08Deliverability)
    ).length,
    k09TemporalIntelligenceBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.k09TemporalIntelligence)
    ).length,
    k08FocusedBytes:
      sanitizedPayload.k08K09SharedMetadata?.k08ThreeTierByteSizes?.tier1Bytes ?? 0,
    k08NormalizedBytes:
      sanitizedPayload.k08K09SharedMetadata?.k08ThreeTierByteSizes?.tier2Bytes ?? 0,
    k08ExpandedBytes:
      sanitizedPayload.k08K09SharedMetadata?.k08ThreeTierByteSizes?.tier3Bytes ?? 0,
    k09FocusedBytes:
      sanitizedPayload.k08K09SharedMetadata?.k09ThreeTierByteSizes?.tier1Bytes ?? 0,
    k09NormalizedBytes:
      sanitizedPayload.k08K09SharedMetadata?.k09ThreeTierByteSizes?.tier2Bytes ?? 0,
    k09ExpandedBytes:
      sanitizedPayload.k08K09SharedMetadata?.k09ThreeTierByteSizes?.tier3Bytes ?? 0,
    analyticalRuleRegistryBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.analyticalRuleRegistry)
    ).length,
    canonicalStrengthDiagnosticsBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.canonicalStrengthDiagnostics)
    ).length,
    verificationReportBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.verificationReport)
    ).length,
    legacyVsV2ComparisonBytes: v2TextEncoder.encode(
      JSON.stringify(sanitizedPayload.legacyVsV2Comparison)
    ).length,
    totalResponseBytes: 0,
  };

  const heapTelemetry = summarizeRuntimeHeapTelemetry(heapBeforeBytes, heapAfterBytes);
  const fullResponse = {
    ...sanitizedPayload,
    runtimeTelemetry: {
      executionDurationMs,
      analyticalKernelStageDurationsMs,
      ...heapTelemetry,
      artifactSizesBytes,
    },
  };
  fullResponse.runtimeTelemetry.artifactSizesBytes.totalResponseBytes =
    v2TextEncoder.encode(JSON.stringify(fullResponse)).length;

  return fullResponse;
}

router.get('/v2-diagnostics/sessions', async (req: AuthenticatedRequest, res) => {
  setPrivateNoStoreHeaders(res);
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  try {
    const profileId =
      typeof req.query.profileId === 'string' && req.query.profileId.trim()
        ? req.query.profileId.trim()
        : null;
    const includeCompleted = req.query.includeCompleted === 'true';
    const overrideTz =
      typeof req.query.ianaTimezoneOverride === 'string' && req.query.ianaTimezoneOverride.trim()
        ? req.query.ianaTimezoneOverride.trim()
        : null;
    const nodeConvention: 'mean' | 'true' = req.query.nodeConvention === 'true' ? 'true' : 'mean';
    const precisionRaw = String(req.query.birthTimePrecision || 'exact');
    const birthTimePrecision: BirthTimePrecision =
      precisionRaw === 'approximate' ||
      precisionRaw === 'sunrise_unknown' ||
      precisionRaw === 'unknown'
        ? precisionRaw
        : 'exact';

    let inputFingerprint: string | null = null;
    const supabaseAdmin = getSupabaseAdmin();
    if (profileId && supabaseAdmin) {
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select(
          'id, name, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset'
        )
        .eq('id', profileId)
        .maybeSingle();

      if (
        profile &&
        profile.birth_date &&
        profile.birth_time &&
        Number.isFinite(Number(profile.latitude)) &&
        Number.isFinite(Number(profile.longitude))
      ) {
        try {
          const resolved = await resolveV2DiagnosticInstantForProfile({
            profile: profile as Record<string, unknown>,
            ianaTimezoneOverride: overrideTz,
            birthTimePrecision,
            nodeConvention,
          });
          inputFingerprint = resolved.instant.inputFingerprint;
        } catch {
          // Best-effort fingerprint matching; still return persisted sessions
        }
      }
    }

    const sessions = await listResumableAstroWaySessions({
      profileId,
      inputFingerprint,
      includeCompleted,
    });

    res.json(redactSecretsDeep({ sessions, inputFingerprint }));
  } catch {
    res.status(500).json({ error: 'Failed to list recoverable AstroWay sessions.' });
  }
});

router.post('/v2-diagnostics/recover', async (req: AuthenticatedRequest, res) => {
  setPrivateNoStoreHeaders(res);
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Supabase admin client is not configured.' });
    return;
  }

  const startedAtMs = Date.now();
  const heapBeforeBytes = readRuntimeHeapBytes();
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const profileId = typeof body.profileId === 'string' ? body.profileId.trim() : '';
  const requestedSessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';

  if (!profileId) {
    res.status(400).json({ error: 'profileId is required.' });
    return;
  }

  try {
    const { data: profile, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select(
        'id, user_id, name, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, chart_json, updated_at'
      )
      .eq('id', profileId)
      .maybeSingle();

    if (profErr) {
      res.status(500).json({ error: 'Failed to load target profile.' });
      return;
    }
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const lat = Number(profile.latitude);
    const lng = Number(profile.longitude);
    if (
      !profile.birth_date ||
      !profile.birth_time ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng)
    ) {
      res.status(400).json({
        error:
          'Selected profile is missing birth_date, birth_time, latitude, or longitude required for canonical instant resolution.',
      });
      return;
    }

    const overrideTz =
      typeof body.ianaTimezoneOverride === 'string' && body.ianaTimezoneOverride.trim()
        ? body.ianaTimezoneOverride.trim()
        : null;
    const dstDisambigRaw = body.dstFoldDisambiguation;
    const dstFoldDisambiguation: DstFoldDisambiguation | undefined =
      dstDisambigRaw === 'earlier_occurrence' || dstDisambigRaw === 'later_occurrence'
        ? dstDisambigRaw
        : undefined;
    const precisionRaw = String(body.birthTimePrecision || 'exact');
    const birthTimePrecision: BirthTimePrecision =
      precisionRaw === 'approximate' ||
      precisionRaw === 'sunrise_unknown' ||
      precisionRaw === 'unknown'
        ? precisionRaw
        : 'exact';
    const nodeConvention: 'mean' | 'true' = body.nodeConvention === 'true' ? 'true' : 'mean';

    let resolved;
    try {
      resolved = await resolveV2DiagnosticInstantForProfile({
        profile: profile as Record<string, unknown>,
        ianaTimezoneOverride: overrideTz,
        dstFoldDisambiguation,
        birthTimePrecision,
        nodeConvention,
      });
    } catch (err) {
      if (err instanceof BirthInstantTimezoneError) {
        res.status(err.code === 'AMBIGUOUS_LOCAL_TIME' ? 409 : 422).json({
          error: err.message,
          code: err.code,
          candidates: err.candidates || [],
        });
        return;
      }
      if (err instanceof BirthInstantValidationError) {
        res.status(400).json({ error: err.message, code: 'BIRTH_INSTANT_VALIDATION_ERROR' });
        return;
      }
      throw err;
    }

    let loadedSession = requestedSessionId
      ? await loadAstroWayBatchSession(requestedSessionId)
      : null;

    if (!loadedSession) {
      const candidates = await listResumableAstroWaySessions({
        profileId,
        inputFingerprint: resolved.instant.inputFingerprint,
        includeCompleted: true,
      });
      const bestMatch =
        candidates.find((c) => c.matchesFingerprint || c.matchesProfileId) || candidates[0];
      if (bestMatch) {
        loadedSession = await loadAstroWayBatchSession(bestMatch.sessionId);
      }
    }

    if (!loadedSession) {
      res.status(404).json({ error: 'No persisted AstroWay diagnostic session found to recover.' });
      return;
    }

    const reconstructed = await reconstructAstroWayLayerAFromSession({
      instant: resolved.instant,
      session: loadedSession,
      apiKeyForRedaction: getAstroWayApiKey() || undefined,
    });

    const fullResponse = assembleV2DiagnosticBundleResponse({
      provider: 'astroway',
      profile: profile as Record<string, unknown>,
      lat: resolved.lat,
      lng: resolved.lng,
      instant: resolved.instant,
      layerA: reconstructed.layerA,
      ianaInferenceNote: resolved.ianaInferenceNote,
      startedAtMs,
      heapBeforeBytes,
    });

    res.json(fullResponse);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to recover persisted AstroWay session.';
    res.status(500).json({ error: message });
  }
});

router.delete('/v2-diagnostics/sessions/:sessionId', async (req: AuthenticatedRequest, res) => {
  setPrivateNoStoreHeaders(res);
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const sessionId = typeof req.params.sessionId === 'string' ? req.params.sessionId.trim() : '';
  if (!sessionId) {
    res.status(400).json({ error: 'sessionId is required.' });
    return;
  }
  await deleteAstroWayBatchSession(sessionId);
  res.json({ deleted: true, sessionId });
});

router.post('/v2-diagnostics/run', async (req: AuthenticatedRequest, res) => {
  setPrivateNoStoreHeaders(res);
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const burst = checkRateLimit(`v2_diag_run:${req.appUser.id}`, 80, 15 * 60 * 1000);
  if (!burst.allowed) {
    res.setHeader('Retry-After', String(burst.retryAfterSec));
    res.status(429).json({
      error: `Diagnostic rate limit reached. Retry in ${burst.retryAfterSec}s.`,
    });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const profileId = typeof body.profileId === 'string' ? body.profileId.trim() : '';
  if (!profileId) {
    res.status(400).json({ error: 'profileId is required.' });
    return;
  }

  const provider: V2DiagnosticProviderId =
    body.provider === 'astroway' ? 'astroway' : 'freeastroapi';
  const apiKey =
    provider === 'astroway' ? getAstroWayApiKey() : getFreeAstroApiKey();
  if (!apiKey) {
    const envVarName =
      provider === 'astroway' ? 'ASTROWAY_API_KEY' : 'FREE_ASTRO_API_KEY';
    res.status(503).json({
      error: `${envVarName} is not configured in the server runtime. Configure it as a Cloudflare Worker Secret before running live ${
        provider === 'astroway' ? 'AstroWay' : 'FreeAstroAPI'
      } V2 diagnostics.`,
    });
    return;
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Supabase admin client is not configured.' });
    return;
  }

  const requestedSessionId =
    typeof body.sessionId === 'string' && body.sessionId.trim() ? body.sessionId.trim() : '';
  const resetSession = Boolean(body.resetSession);
  const manualResume = Boolean(body.manualResume);

  if (provider === 'astroway' && resetSession && requestedSessionId) {
    await deleteAstroWayBatchSession(requestedSessionId);
  }

  const preassignedSessionId =
    provider === 'astroway'
      ? requestedSessionId && !resetSession
        ? requestedSessionId
        : generateSessionId()
      : null;

  const lock = await acquireV2DiagnosticRunLock({
    adminUserId: req.appUser.id,
    profileId,
    sessionId: preassignedSessionId,
    provider,
    allowSameSessionResume: manualResume,
  });
  if (!lock.acquired) {
    res.status(409).json({
      error: lock.reason || 'A V2 diagnostic run is already in progress.',
      code: lock.code || 'DIAGNOSTIC_RUN_IN_PROGRESS',
      retryAfterMs: lock.retryAfterMs ?? 3500,
    });
    return;
  }

  let lockReleased = false;
  const releaseLockOnce = async () => {
    if (lockReleased) return;
    lockReleased = true;
    await releaseV2DiagnosticRunLock({
      adminUserId: req.appUser!.id,
      profileId,
      lockId: lock.lockId,
      sessionId: preassignedSessionId,
    });
  };

  const startedAtMs = Date.now();
  const heapBeforeBytes = readRuntimeHeapBytes();

  try {
    const { data: profile, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select(
        'id, user_id, name, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, chart_json, updated_at'
      )
      .eq('id', profileId)
      .maybeSingle();

    if (profErr) {
      res.status(500).json({ error: 'Failed to load target profile.' });
      return;
    }
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const lat = Number(profile.latitude);
    const lng = Number(profile.longitude);
    if (
      !profile.birth_date ||
      !profile.birth_time ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng)
    ) {
      res.status(400).json({
        error:
          'Selected profile is missing birth_date, birth_time, latitude, or longitude required for canonical instant resolution.',
      });
      return;
    }

    const overrideTz =
      typeof body.ianaTimezoneOverride === 'string' && body.ianaTimezoneOverride.trim()
        ? body.ianaTimezoneOverride.trim()
        : null;

    const dstDisambigRaw = body.dstFoldDisambiguation;
    const dstFoldDisambiguation: DstFoldDisambiguation | undefined =
      dstDisambigRaw === 'earlier_occurrence' || dstDisambigRaw === 'later_occurrence'
        ? dstDisambigRaw
        : undefined;

    const precisionRaw = String(body.birthTimePrecision || 'exact');
    const birthTimePrecision: BirthTimePrecision =
      precisionRaw === 'approximate' ||
      precisionRaw === 'sunrise_unknown' ||
      precisionRaw === 'unknown'
        ? precisionRaw
        : 'exact';

    const nodeConvention: 'mean' | 'true' = body.nodeConvention === 'true' ? 'true' : 'mean';
    const includeTimezoneEquivalenceProbe = Boolean(body.includeTimezoneEquivalenceProbe);

    let resolved;
    try {
      resolved = await resolveV2DiagnosticInstantForProfile({
        profile: profile as Record<string, unknown>,
        ianaTimezoneOverride: overrideTz,
        dstFoldDisambiguation,
        birthTimePrecision,
        nodeConvention,
      });
    } catch (err) {
      if (err instanceof BirthInstantTimezoneError) {
        res.status(err.code === 'AMBIGUOUS_LOCAL_TIME' ? 409 : 422).json({
          error: err.message,
          code: err.code,
          candidates: err.candidates || [],
          resolvedIanaTried: overrideTz,
        });
        return;
      }
      if (err instanceof BirthInstantValidationError) {
        res.status(400).json({ error: err.message, code: 'BIRTH_INSTANT_VALIDATION_ERROR' });
        return;
      }
      throw err;
    }

    const { instant, ianaInferenceNote } = resolved;

    let layerA;
    if (provider === 'astroway') {
      const requestedBatchSize =
        typeof body.batchSize === 'number' && Number.isFinite(body.batchSize)
          ? body.batchSize
          : undefined;

      const loadedSession =
        requestedSessionId && !resetSession
          ? await loadAstroWayBatchSession(requestedSessionId)
          : null;

      const canResume = Boolean(
        loadedSession &&
          loadedSession.inputFingerprint === instant.inputFingerprint &&
          loadedSession.includeTimezoneEquivalenceProbe === includeTimezoneEquivalenceProbe
      );

      const activeSessionId = canResume
        ? loadedSession!.sessionId
        : preassignedSessionId || generateSessionId();

      const batchIndex = canResume ? loadedSession!.batchIndex + 1 : 1;
      const priorRateLimitWindowWaitMs = canResume
        ? loadedSession!.totalRateLimitWindowWaitMs
        : 0;
      const sessionCreatedAtMs = canResume ? loadedSession!.createdAtMs : Date.now();

      const batched = await executeAstroWayBatchedBundle(instant, {
        apiKey,
        timeMode: instant.timezone.ianaTimezone ? 'local_iana' : 'utc',
        includeTimezoneEquivalenceProbe,
        existingCalls: canResume ? loadedSession!.calls : undefined,
        sessionId: activeSessionId,
        batchSize: requestedBatchSize,
        batchIndex,
        priorRateLimitWindowWaitMs,
        resumedFromSession: canResume,
        onHeartbeat: async () => {
          await renewV2DiagnosticRunLock({
            lockId: lock.lockId,
            sessionId: activeSessionId,
          });
        },
        onCheckpoint: async (checkpointCalls, checkpointWaitMs) => {
          await saveAstroWayBatchSession({
            sessionId: activeSessionId,
            providerId: 'astroway',
            profileId: String(profile.id),
            profileName: String(profile.name || 'Unnamed Profile'),
            inputFingerprint: instant.inputFingerprint,
            includeTimezoneEquivalenceProbe,
            batchIndex,
            totalRateLimitWindowWaitMs: checkpointWaitMs,
            createdAtMs: sessionCreatedAtMs,
            updatedAtMs: Date.now(),
            calls: checkpointCalls,
          });
        },
      });

      await saveAstroWayBatchSession({
        sessionId: activeSessionId,
        providerId: 'astroway',
        profileId: String(profile.id),
        profileName: String(profile.name || 'Unnamed Profile'),
        inputFingerprint: instant.inputFingerprint,
        includeTimezoneEquivalenceProbe,
        batchIndex,
        status: batched.batchState.status,
        remainingEligibleCount: batched.batchState.remainingEligibleCount,
        successfulCount: batched.layerA.quotaAndPerformanceSummary.successfulCalls,
        queuedCount: batched.layerA.quotaAndPerformanceSummary.unexecutedCalls,
        failedCount: batched.layerA.quotaAndPerformanceSummary.failedCalls,
        totalPlannedCount: batched.batchState.totalPlannedCount,
        totalRateLimitWindowWaitMs: batched.batchState.totalRateLimitWindowWaitMs,
        createdAtMs: sessionCreatedAtMs,
        updatedAtMs: Date.now(),
        calls: batched.updatedCalls,
      });

      layerA = batched.layerA;
    } else {
      layerA = await acquireV2NatalBundle(instant, {
        apiKey,
        timeMode: instant.timezone.ianaTimezone ? 'local_iana' : 'utc',
        includeTimezoneEquivalenceProbe,
      });
    }

    const fullResponse = assembleV2DiagnosticBundleResponse({
      provider,
      profile: profile as Record<string, unknown>,
      lat,
      lng,
      instant,
      layerA,
      ianaInferenceNote,
      startedAtMs,
      heapBeforeBytes,
    });

    // Release execution lock BEFORE sending HTTP response so immediate subsequent batch continuation never races with finally()
    await releaseLockOnce();
    res.json(fullResponse);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'V2 diagnostic execution failed.';
    res.status(502).json({ error: message });
  } finally {
    await releaseLockOnce();
  }
});

router.get('/v2-diagnostics/canonical-strength/audit', async (req: AuthenticatedRequest, res) => {
  setPrivateNoStoreHeaders(res);
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  try {
    const snapshot = buildCanonicalStrengthStandaloneAuditSnapshot();
    res.json(redactSecretsDeep(snapshot));
  } catch {
    res.status(500).json({ error: 'Failed to compile canonical strength audit snapshot.' });
  }
});

router.post('/v2-diagnostics/canonical-strength/expanded', async (req: AuthenticatedRequest, res) => {
  setPrivateNoStoreHeaders(res);
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const rawLayerB = body.layerB;
  if (
    !rawLayerB ||
    typeof rawLayerB !== 'object' ||
    Array.isArray(rawLayerB) ||
    !('canonicalBirthInstant' in rawLayerB) ||
    !('frames' in rawLayerB)
  ) {
    res.status(400).json({
      error: 'Valid LayerBMasterChartRecord (`layerB` with canonicalBirthInstant and frames) is required.',
    });
    return;
  }

  try {
    const layerB = rawLayerB as LayerBMasterChartRecord;
    const layerA =
      body.layerA && typeof body.layerA === 'object' && !Array.isArray(body.layerA)
        ? (body.layerA as LayerARawProviderRecord)
        : null;
    const expanded = buildCanonicalStrengthExpandedBundle({
      layerB,
      layerA,
      legacyChartJson: body.legacyChartJson ?? null,
    });
    res.json(redactSecretsDeep(expanded));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to build expanded_diagnostic bundle.';
    res.status(500).json({ error: message });
  }
});

router.post('/v2-engine-lab/q02-experiment', async (req: AuthenticatedRequest, res) => {
  setPrivateNoStoreHeaders(res);
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const burst = checkRateLimit(`v2_q02_exp:${req.appUser.id}`, 120, 15 * 60 * 1000);
  if (!burst.allowed) {
    res.setHeader('Retry-After', String(burst.retryAfterSec));
    res.status(429).json({
      error: `Q02 experimental rate limit reached. Retry in ${burst.retryAfterSec}s.`,
    });
    return;
  }

  const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : null) as Record<string, unknown> | null;
  if (!body) {
    res.status(400).json({ error: 'Request JSON object is required.' });
    return;
  }

  const rawPolicy =
    body.policy && typeof body.policy === 'object' && !Array.isArray(body.policy)
      ? (body.policy as Record<string, unknown>)
      : null;
  if (!rawPolicy) {
    res.status(400).json({ error: 'Valid `policy` configuration object is required.' });
    return;
  }

  const policyId =
    typeof rawPolicy.policyId === 'string' && rawPolicy.policyId.trim()
      ? rawPolicy.policyId.trim().slice(0, 100)
      : 'lab_experimental_probe';
  const label =
    typeof rawPolicy.label === 'string' && rawPolicy.label.trim()
      ? rawPolicy.label.trim().slice(0, 200)
      : `[EXPERIMENTAL] ${policyId}`;
  const usagePolicyTier =
    typeof rawPolicy.usagePolicyTier === 'string' && rawPolicy.usagePolicyTier.trim()
      ? (rawPolicy.usagePolicyTier.trim() as Q02ExperimentalPolicyInput['usagePolicyTier'])
      : 'experimental';
  const aggregationMethodId =
    typeof rawPolicy.aggregationMethodId === 'string' && rawPolicy.aggregationMethodId.trim()
      ? (rawPolicy.aggregationMethodId.trim() as Q02ExperimentalPolicyInput['aggregationMethodId'])
      : 'A01';

  const validDimSet = new Set<string>(Q02_DIMENSION_IDS);
  const rawEligibleDims = Array.isArray(rawPolicy.eligibleDimensions)
    ? rawPolicy.eligibleDimensions
        .filter((d): d is string => typeof d === 'string' && validDimSet.has(d))
        .map((d) => d as Q02DimensionId)
    : (['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04'] as Q02DimensionId[]);

  let explicitWeights: Record<string, number> | null = null;
  if (
    rawPolicy.explicitWeights &&
    typeof rawPolicy.explicitWeights === 'object' &&
    !Array.isArray(rawPolicy.explicitWeights)
  ) {
    explicitWeights = {};
    for (const [k, v] of Object.entries(rawPolicy.explicitWeights as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        explicitWeights[k] = v;
      } else {
        res.status(400).json({ error: `explicitWeights.${k} must be a finite number.` });
        return;
      }
    }
  }

  const missingDataPolicyRaw = rawPolicy.missingDataPolicy;
  const missingDataPolicy: Q02ExperimentalPolicyInput['missingDataPolicy'] =
    missingDataPolicyRaw === 'block_if_missing' ||
    missingDataPolicyRaw === 'redistribute_optional_only' ||
    missingDataPolicyRaw === 'exclude_optional'
      ? missingDataPolicyRaw
      : 'exclude_optional';

  const policy: Q02ExperimentalPolicyInput = {
    policyId,
    label,
    usagePolicyTier,
    eligibleDimensions: rawEligibleDims,
    aggregationMethodId,
    weightingPolicyId:
      typeof rawPolicy.weightingPolicyId === 'string' ? rawPolicy.weightingPolicyId : null,
    explicitWeights,
    explicitDeclarationRationale:
      typeof rawPolicy.explicitDeclarationRationale === 'string'
        ? rawPolicy.explicitDeclarationRationale.slice(0, 300)
        : 'Admin Chart Engine Laboratory isolated experimental policy probe',
    missingDataPolicy,
    excludeOrdinalDignityIndicators:
      typeof rawPolicy.excludeOrdinalDignityIndicators === 'boolean'
        ? rawPolicy.excludeOrdinalDignityIndicators
        : true,
    strictNonProvisional: Boolean(rawPolicy.strictNonProvisional),
    vetoThreshold:
      typeof rawPolicy.vetoThreshold === 'number' && Number.isFinite(rawPolicy.vetoThreshold)
        ? rawPolicy.vetoThreshold
        : undefined,
    conditionalSubAggregationMethodId:
      rawPolicy.conditionalSubAggregationMethodId === 'A01' ||
      rawPolicy.conditionalSubAggregationMethodId === 'A02' ||
      rawPolicy.conditionalSubAggregationMethodId === 'A03' ||
      rawPolicy.conditionalSubAggregationMethodId === 'A04'
        ? rawPolicy.conditionalSubAggregationMethodId
        : 'A01',
    conditionalPrerequisites: Array.isArray(rawPolicy.conditionalPrerequisites)
      ? rawPolicy.conditionalPrerequisites
          .filter(
            (item): item is { id: string; state: 'fulfilled' | 'failed' | 'indeterminate'; reason?: string } =>
              Boolean(
                item &&
                  typeof item === 'object' &&
                  typeof (item as Record<string, unknown>).id === 'string' &&
                  ((item as Record<string, unknown>).state === 'fulfilled' ||
                    (item as Record<string, unknown>).state === 'failed' ||
                    (item as Record<string, unknown>).state === 'indeterminate')
              )
          )
          .map((item) => ({
            id: item.id.slice(0, 80),
            state: item.state,
            reason: typeof item.reason === 'string' ? item.reason.slice(0, 200) : 'Lab probe',
          }))
      : [
          {
            id: 'classical_seven_eligibility',
            state: 'fulfilled',
            reason: 'Classical planet eligible for experimental probe.',
          },
        ],
    cardinalizationPolicies:
      rawPolicy.cardinalizationPolicies &&
      typeof rawPolicy.cardinalizationPolicies === 'object' &&
      !Array.isArray(rawPolicy.cardinalizationPolicies)
        ? (rawPolicy.cardinalizationPolicies as Q02ExperimentalPolicyInput['cardinalizationPolicies'])
        : undefined,
  };

  let sensitivityScores: number[] | undefined;
  if (Array.isArray(body.sensitivityScores)) {
    const parsedScores = body.sensitivityScores.filter(
      (n): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1
    );
    if (parsedScores.length >= 2 && parsedScores.length <= 6) {
      sensitivityScores = parsedScores;
    }
  }

  try {
    const rawLayerA =
      body.layerA && typeof body.layerA === 'object' && !Array.isArray(body.layerA)
        ? (body.layerA as LayerARawProviderRecord)
        : null;

    let layerA: LayerARawProviderRecord | null = rawLayerA;
    let instant =
      body.canonicalBirthInstant &&
      typeof body.canonicalBirthInstant === 'object' &&
      !Array.isArray(body.canonicalBirthInstant) &&
      'utc' in body.canonicalBirthInstant &&
      'timezone' in body.canonicalBirthInstant
        ? (body.canonicalBirthInstant as ReturnType<typeof resolveCanonicalBirthInstant>)
        : null;

    const profileId = typeof body.profileId === 'string' ? body.profileId.trim() : '';
    const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';

    if ((!instant || !layerA) && profileId) {
      const supabaseAdmin = getSupabaseAdmin();
      if (supabaseAdmin) {
        const { data: profile } = await supabaseAdmin
          .from('profiles')
          .select(
            'id, name, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset'
          )
          .eq('id', profileId)
          .maybeSingle();

        if (
          profile &&
          profile.birth_date &&
          profile.birth_time &&
          Number.isFinite(Number(profile.latitude)) &&
          Number.isFinite(Number(profile.longitude))
        ) {
          const overrideTz =
            typeof body.ianaTimezoneOverride === 'string' && body.ianaTimezoneOverride.trim()
              ? body.ianaTimezoneOverride.trim()
              : null;
          const nodeConvention: 'mean' | 'true' =
            body.nodeConvention === 'true' ? 'true' : 'mean';
          const precisionRaw = String(body.birthTimePrecision || 'exact');
          const birthTimePrecision: BirthTimePrecision =
            precisionRaw === 'approximate' ||
            precisionRaw === 'sunrise_unknown' ||
            precisionRaw === 'unknown'
              ? precisionRaw
              : 'exact';
          const dstRaw = body.dstFoldDisambiguation;
          const dstFoldDisambiguation: DstFoldDisambiguation | undefined =
            dstRaw === 'earlier_occurrence' || dstRaw === 'later_occurrence'
              ? dstRaw
              : undefined;

          if (!instant) {
            const resolved = await resolveV2DiagnosticInstantForProfile({
              profile: profile as Record<string, unknown>,
              ianaTimezoneOverride: overrideTz,
              dstFoldDisambiguation,
              birthTimePrecision,
              nodeConvention,
            });
            instant = resolved.instant;
          }
        }
      }
    }

    if (!layerA && sessionId && instant) {
      const loadedSession = await loadAstroWayBatchSession(sessionId);
      if (loadedSession) {
        const reconstructed = await reconstructAstroWayLayerAFromSession({
          instant,
          session: loadedSession,
          apiKeyForRedaction: getAstroWayApiKey() || undefined,
        });
        layerA = reconstructed.layerA;
      }
    }

    if (!layerA || !instant || !('calls' in layerA)) {
      res.status(400).json({
        error:
          'Cached diagnostic `layerA` + `canonicalBirthInstant` (or valid `profileId` + persisted `sessionId`) is required. Live FreeAstroAPI calls are blocked in experimental probes.',
      });
      return;
    }

    const compiledFoundationalChart = compileV2FoundationalChart({
      instant,
      astroWayRaw: layerA.providerId === 'astroway' ? layerA : null,
      primaryLayerA: layerA,
    });
    const layerCInputContract = prepareLayerCAnalyticalInput(compiledFoundationalChart);
    const k01ToK04Bundle = buildAnalyticalKernelK03K04Bundle(layerCInputContract);
    const k01ToK07Bundle = evaluateK05ToK07FromK04Bundle(k01ToK04Bundle);

    const q02Intrinsic = evaluateQ02IntrinsicDimensions({
      bundle: k01ToK07Bundle,
      usagePolicyTier: 'analytical',
      strictNonProvisional: Boolean(policy.strictNonProvisional),
    });
    const q02Phase2 = evaluateQ02Phase2RelationalAndModification({
      bundle: k01ToK07Bundle,
      usagePolicyTier: 'analytical',
      strictNonProvisional: Boolean(policy.strictNonProvisional),
    });

    const evaluation = evaluateQ02ExperimentalPolicy({
      policy,
      q02Intrinsic,
      q02Phase2,
      throwOnRejection: false,
    });
    const sensitivityDisclosure = evaluateQ02ExperimentalSensitivityDisclosure({
      scores: sensitivityScores ?? [0.9, 0.8, 0.2],
    });

    res.json(
      redactSecretsDeep({
        experimental: true,
        empiricalStatus: 'not_validated',
        canonicalCompositePhi: null,
        compositeAuthorized: false,
        baselineMutated: false,
        apiCallsMade: 0,
        evaluation,
        sensitivityDisclosure,
      })
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Q02 experimental policy evaluation failed.';
    res.status(500).json({ error: message });
  }
});

async function resolveCachedLabBundleInputs(body: Record<string, unknown>): Promise<{
  layerA: LayerARawProviderRecord | null;
  instant: ReturnType<typeof resolveCanonicalBirthInstant> | null;
}> {
  const rawLayerA =
    body.layerA && typeof body.layerA === 'object' && !Array.isArray(body.layerA)
      ? (body.layerA as LayerARawProviderRecord)
      : null;

  let layerA: LayerARawProviderRecord | null = rawLayerA;
  let instant =
    body.canonicalBirthInstant &&
    typeof body.canonicalBirthInstant === 'object' &&
    !Array.isArray(body.canonicalBirthInstant) &&
    'utc' in body.canonicalBirthInstant &&
    'timezone' in body.canonicalBirthInstant
      ? (body.canonicalBirthInstant as ReturnType<typeof resolveCanonicalBirthInstant>)
      : null;

  const profileId = typeof body.profileId === 'string' ? body.profileId.trim() : '';
  const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';

  if (!instant && profileId) {
    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin) {
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select(
          'id, name, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset'
        )
        .eq('id', profileId)
        .maybeSingle();

      if (
        profile &&
        profile.birth_date &&
        profile.birth_time &&
        Number.isFinite(Number(profile.latitude)) &&
        Number.isFinite(Number(profile.longitude))
      ) {
        const overrideTz =
          typeof body.ianaTimezoneOverride === 'string' && body.ianaTimezoneOverride.trim()
            ? body.ianaTimezoneOverride.trim()
            : null;
        const nodeConvention: 'mean' | 'true' = body.nodeConvention === 'true' ? 'true' : 'mean';
        const precisionRaw = String(body.birthTimePrecision || 'exact');
        const birthTimePrecision: BirthTimePrecision =
          precisionRaw === 'approximate' ||
          precisionRaw === 'sunrise_unknown' ||
          precisionRaw === 'unknown'
            ? precisionRaw
            : 'exact';
        const dstRaw = body.dstFoldDisambiguation;
        const dstFoldDisambiguation: DstFoldDisambiguation | undefined =
          dstRaw === 'earlier_occurrence' || dstRaw === 'later_occurrence'
            ? dstRaw
            : undefined;

        const resolved = await resolveV2DiagnosticInstantForProfile({
          profile: profile as Record<string, unknown>,
          ianaTimezoneOverride: overrideTz,
          dstFoldDisambiguation,
          birthTimePrecision,
          nodeConvention,
        });
        instant = resolved.instant;
      }
    }
  }

  if (!layerA && sessionId && instant) {
    const loadedSession = await loadAstroWayBatchSession(sessionId);
    if (loadedSession) {
      const reconstructed = await reconstructAstroWayLayerAFromSession({
        instant,
        session: loadedSession,
        apiKeyForRedaction: getAstroWayApiKey() || undefined,
      });
      layerA = reconstructed.layerA;
    }
  }

  return { layerA, instant };
}

router.post('/v2-engine-lab/q03-experiment', async (req: AuthenticatedRequest, res) => {
  setPrivateNoStoreHeaders(res);
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const burst = checkRateLimit(`v2_q03_exp:${req.appUser.id}`, 120, 15 * 60 * 1000);
  if (!burst.allowed) {
    res.setHeader('Retry-After', String(burst.retryAfterSec));
    res.status(429).json({
      error: `Q03 experimental rate limit reached. Retry in ${burst.retryAfterSec}s.`,
    });
    return;
  }

  const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : null) as Record<string, unknown> | null;
  if (!body) {
    res.status(400).json({ error: 'Request JSON object is required.' });
    return;
  }

  const rawOptions =
    body.options && typeof body.options === 'object' && !Array.isArray(body.options)
      ? (body.options as Record<string, unknown>)
      : {};
  const rawExp =
    body.experimentalRequest &&
    typeof body.experimentalRequest === 'object' &&
    !Array.isArray(body.experimentalRequest)
      ? (body.experimentalRequest as Record<string, unknown>)
      : null;

  let angularUncertaintyEnvelopeDeg: number | null = 0.1;
  if (rawOptions.angularUncertaintyEnvelopeDeg !== undefined) {
    if (rawOptions.angularUncertaintyEnvelopeDeg === null) {
      angularUncertaintyEnvelopeDeg = null;
    } else if (
      typeof rawOptions.angularUncertaintyEnvelopeDeg === 'number' &&
      Number.isFinite(rawOptions.angularUncertaintyEnvelopeDeg) &&
      rawOptions.angularUncertaintyEnvelopeDeg >= 0 &&
      rawOptions.angularUncertaintyEnvelopeDeg <= 30
    ) {
      angularUncertaintyEnvelopeDeg = rawOptions.angularUncertaintyEnvelopeDeg;
    } else {
      res.status(400).json({
        error: 'options.angularUncertaintyEnvelopeDeg must be a finite number in [0, 30] or null.',
      });
      return;
    }
  }

  let customExpRequest: Q03ExperimentalAhiModelRequest | null = null;
  let requestedUsageTierRaw = 'experimental';
  if (rawExp) {
    requestedUsageTierRaw =
      typeof rawExp.usagePolicyTier === 'string' && rawExp.usagePolicyTier.trim()
        ? rawExp.usagePolicyTier.trim()
        : 'experimental';
    const aggMethod =
      rawExp.aggregationMethodId === 'A01' ||
      rawExp.aggregationMethodId === 'A02' ||
      rawExp.aggregationMethodId === 'A03' ||
      rawExp.aggregationMethodId === 'A05' ||
      rawExp.aggregationMethodId === 'A08'
        ? rawExp.aggregationMethodId
        : null;
    if (!aggMethod) {
      res.status(400).json({
        error: 'experimentalRequest.aggregationMethodId must be one of A01, A02, A03, A05, A08.',
      });
      return;
    }

    let explicitWeights: Record<string, number> | null = null;
    if (
      rawExp.explicitWeights &&
      typeof rawExp.explicitWeights === 'object' &&
      !Array.isArray(rawExp.explicitWeights)
    ) {
      explicitWeights = {};
      for (const [k, v] of Object.entries(rawExp.explicitWeights as Record<string, unknown>)) {
        if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
          explicitWeights[k] = v;
        } else {
          res.status(400).json({
            error: `experimentalRequest.explicitWeights.${k} must be a non-negative finite number.`,
          });
          return;
        }
      }
    }

    const validQ03DimSet = new Set<string>(Q03_DIMENSION_IDS);
    const includedDimensionIds = Array.isArray(rawExp.includedDimensionIds)
      ? rawExp.includedDimensionIds
          .filter((d): d is string => typeof d === 'string' && validQ03DimSet.has(d))
          .map((d) => d as Q03DimensionId)
      : [...Q03_DIMENSION_IDS];
    if (includedDimensionIds.length === 0) {
      res.status(400).json({
        error: 'experimentalRequest.includedDimensionIds must contain at least one valid AH-D01..AH-D08 dimension.',
      });
      return;
    }

    if (requestedUsageTierRaw === 'consumer' || requestedUsageTierRaw === 'empirically_supported') {
      res.json(
        redactSecretsDeep({
          experimental: true,
          empiricalStatus: 'not_validated',
          canonicalCompositeAhi: null,
          compositeAuthorized: false,
          authorizedForProduction: false,
          baselineMutated: false,
          apiCallsMade: 0,
          blockedReason: `Fail-closed tier block (AHL21/R08): usagePolicyTier="${requestedUsageTierRaw}" cannot release unapproved AHI composite models.`,
          experimentalEvaluations: [
            {
              experimentRunId: 'q03exp_blocked_tier',
              experimentalCompositeValue: null,
              canonicalCompositeAhi: null,
              compositeAuthorized: false,
              authorizedForProduction: false,
              blockedReason: `Usage policy tier "${requestedUsageTierRaw}" is blocked for unapproved composite AHI (AHL21/R08).`,
              empiricalStatus: 'not_validated',
            },
          ],
        })
      );
      return;
    }

    customExpRequest = {
      experimentModelId:
        typeof rawExp.experimentModelId === 'string' && rawExp.experimentModelId.trim()
          ? rawExp.experimentModelId.trim().slice(0, 80)
          : `lab_q03_${aggMethod.toLowerCase()}`,
      label:
        typeof rawExp.label === 'string' && rawExp.label.trim()
          ? rawExp.label.trim().slice(0, 160)
          : `[EXPERIMENTAL SANDBOX] Q03 ${aggMethod}`,
      usagePolicyTier: requestedUsageTierRaw === 'diagnostic' ? 'diagnostic' : 'experimental',
      includedDimensionIds,
      aggregationMethodId: aggMethod,
      weightingPolicyId:
        typeof rawExp.weightingPolicyId === 'string' && rawExp.weightingPolicyId.trim()
          ? (rawExp.weightingPolicyId.trim() as Q03ExperimentalAhiModelRequest['weightingPolicyId'])
          : null,
      explicitWeights,
      weightsProvenance:
        typeof rawExp.weightsProvenance === 'string'
          ? rawExp.weightsProvenance.slice(0, 240)
          : 'Admin Chart Engine Laboratory isolated Q03 experimental AHI probe.',
      cardinalizationPolicyIds: {},
      dependencyHandlingPolicy: 'q03_isolated_dispositor_and_shared_prereq',
      modificationHandlingPolicy: 'k05_residual_preserved',
      completenessPolicy:
        rawExp.completenessPolicy === 'proportional_optional_only'
          ? 'proportional_optional_only'
          : 'none',
      strictNonProvisional: Boolean(rawExp.strictNonProvisional),
      authorizedForProduction: false,
    };
  }

  try {
    const { layerA, instant } = await resolveCachedLabBundleInputs(body);
    if (!layerA || !instant || !('calls' in layerA)) {
      res.status(400).json({
        error:
          'Cached diagnostic `layerA` + `canonicalBirthInstant` (or valid `profileId` + persisted `sessionId`) is required. Live FreeAstroAPI calls are blocked in experimental probes.',
      });
      return;
    }

    const compiledFoundationalChart = compileV2FoundationalChart({
      instant,
      astroWayRaw: layerA.providerId === 'astroway' ? layerA : null,
      primaryLayerA: layerA,
    });
    const layerCInputContract = prepareLayerCAnalyticalInput(compiledFoundationalChart);
    const k01ToK04Bundle = buildAnalyticalKernelK03K04Bundle(layerCInputContract);
    const k01ToK07Bundle = evaluateK05ToK07FromK04Bundle(k01ToK04Bundle);
    const q02Out = evaluateQ02FromQ01AndK07({ k01ToK07Bundle });

    const pipelineOptions = {
      angularUncertaintyEnvelopeDeg,
      strictViewDefault: Boolean(rawOptions.strictViewDefault),
      ...(customExpRequest ? { experimentalRequests: [customExpRequest] } : {}),
    };
    validateQ03PipelineInputs(k01ToK07Bundle, q02Out, pipelineOptions);
    const q03Res = executeQ03Pipeline(k01ToK07Bundle, q02Out, pipelineOptions);
    const experimentalEvaluations =
      q03Res.diagnostic.expandedForensic.foundationalStructuralProfile
        .compositeAhiAndReleaseEligibility.experimentalEvaluations;

    res.json(
      redactSecretsDeep({
        ...q03Res,
        experimental: true,
        empiricalStatus: 'not_validated',
        canonicalCompositeAhi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        baselineMutated: false,
        apiCallsMade: 0,
        experimentalEvaluations,
      })
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Q03 lab experiment failed.';
    const statusCode = /Validation Error|Eligibility Error/i.test(message) ? 400 : 500;
    res.status(statusCode).json({ error: message });
  }
});

router.post('/v2-engine-lab/q05-experiment', async (req: AuthenticatedRequest, res) => {
  setPrivateNoStoreHeaders(res);
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const burst = checkRateLimit(`v2_q05_exp:${req.appUser.id}`, 120, 15 * 60 * 1000);
  if (!burst.allowed) {
    res.setHeader('Retry-After', String(burst.retryAfterSec));
    res.status(429).json({
      error: `Q05 experimental rate limit reached. Retry in ${burst.retryAfterSec}s.`,
    });
    return;
  }

  const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : null) as Record<string, unknown> | null;
  if (!body) {
    res.status(400).json({ error: 'Request JSON object is required.' });
    return;
  }

  const rawOptions =
    body.options && typeof body.options === 'object' && !Array.isArray(body.options)
      ? (body.options as Record<string, unknown>)
      : {};
  const rawExp =
    body.experimentalRequest &&
    typeof body.experimentalRequest === 'object' &&
    !Array.isArray(body.experimentalRequest)
      ? (body.experimentalRequest as Record<string, unknown>)
      : null;

  const requestedUsageTierRaw =
    rawExp && typeof rawExp.usagePolicyTier === 'string' && rawExp.usagePolicyTier.trim()
      ? rawExp.usagePolicyTier.trim()
      : 'experimental';

  if (requestedUsageTierRaw === 'consumer' || requestedUsageTierRaw === 'empirically_supported') {
    res.json(
      redactSecretsDeep({
        experimental: true,
        indexTarget: 'YSI',
        empiricalStatus: 'not_validated',
        canonicalCompositeYsi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        baselineMutated: false,
        apiCallsMade: 0,
        blockedReason: `Fail-closed tier block (YD-L19/R08): usagePolicyTier="${requestedUsageTierRaw}" cannot release unapproved YSI composite models.`,
        experimentalEvaluations: [
          {
            experimentRunId: 'q05exp_blocked_tier',
            indexTarget: 'YSI',
            experimentalCompositeValue: null,
            canonicalCompositeYsi: null,
            compositeAuthorized: false,
            authorizedForProduction: false,
            blockedReason: `Usage policy tier "${requestedUsageTierRaw}" is blocked for unapproved composite YSI (YD-L19/R08).`,
            empiricalStatus: 'not_validated',
          },
        ],
      })
    );
    return;
  }

  const allowedYsiPolicies = new Set([
    'ysi_exp_limiting_factor_a03',
    'ysi_exp_weighted_arithmetic_a01',
    'ysi_exp_non_aggregatable_a08',
  ]);
  const policyId =
    rawExp && typeof rawExp.policyId === 'string' && rawExp.policyId.trim()
      ? rawExp.policyId.trim()
      : 'ysi_exp_limiting_factor_a03';
  if (!allowedYsiPolicies.has(policyId)) {
    res.status(400).json({
      error:
        'experimentalRequest.policyId must be one of ysi_exp_limiting_factor_a03, ysi_exp_weighted_arithmetic_a01, ysi_exp_non_aggregatable_a08.',
    });
    return;
  }

  let explicitWeights: Record<string, number> | null = null;
  if (rawExp?.explicitWeights !== undefined && rawExp.explicitWeights !== null) {
    if (typeof rawExp.explicitWeights !== 'object' || Array.isArray(rawExp.explicitWeights)) {
      res.status(400).json({
        error: 'experimentalRequest.explicitWeights must be a plain object mapping YS-D01..YS-D07 to numbers.',
      });
      return;
    }
    explicitWeights = {};
    for (const [k, v] of Object.entries(rawExp.explicitWeights as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        explicitWeights[k] = v;
      } else {
        res.status(400).json({
          error: `experimentalRequest.explicitWeights.${k} must be a non-negative finite number.`,
        });
        return;
      }
    }
  }

  try {
    const { layerA, instant } = await resolveCachedLabBundleInputs(body);
    if (!layerA || !instant || !('calls' in layerA)) {
      res.status(400).json({
        error:
          'Cached diagnostic `layerA` + `canonicalBirthInstant` (or valid `profileId` + persisted `sessionId`) is required. Live FreeAstroAPI calls are blocked in experimental probes.',
      });
      return;
    }

    const compiledFoundationalChart = compileV2FoundationalChart({
      instant,
      astroWayRaw: layerA.providerId === 'astroway' ? layerA : null,
      primaryLayerA: layerA,
    });
    const layerCInputContract = prepareLayerCAnalyticalInput(compiledFoundationalChart);
    const k01ToK04Bundle = buildAnalyticalKernelK03K04Bundle(layerCInputContract);
    const k01ToK07Bundle = evaluateK05ToK07FromK04Bundle(k01ToK04Bundle);
    const q02Out = evaluateQ02FromQ01AndK07({ k01ToK07Bundle });
    const q03Out = executeQ03Pipeline(k01ToK07Bundle, q02Out, {});
    const q04Out = executeQ04Pipeline(k01ToK07Bundle, q02Out, {});

    const strictNonProvisional = Boolean(rawOptions.strictNonProvisional || rawExp?.strictNonProvisional);
    const baseline = evaluateQ05Q06CombinedPackage(
      k01ToK07Bundle,
      q02Out,
      q03Out.diagnostic,
      q04Out.diagnostic,
      { strictNonProvisional }
    );

    const yogaIds = Object.keys(baseline.q05YogaStrength.profiles);
    const requestedConfigId =
      rawExp && typeof rawExp.configurationId === 'string' && rawExp.configurationId.trim()
        ? rawExp.configurationId.trim()
        : null;
    const targetConfigIds = requestedConfigId ? [requestedConfigId] : yogaIds;

    const experimentalRequests: Q05Q06ExperimentalPolicyRequest[] = targetConfigIds.map((cfgId) => ({
      experimentRunLabel:
        rawExp && typeof rawExp.experimentRunLabel === 'string'
          ? rawExp.experimentRunLabel.slice(0, 120)
          : `lab_q05_${policyId}`,
      indexTarget: 'YSI',
      policyId,
      configurationId: cfgId,
      weightingPolicyId:
        rawExp && typeof rawExp.weightingPolicyId === 'string' && rawExp.weightingPolicyId.trim()
          ? (rawExp.weightingPolicyId.trim() as Q05Q06ExperimentalPolicyRequest['weightingPolicyId'])
          : null,
      explicitWeights,
      weightsProvenance:
        rawExp && typeof rawExp.weightsProvenance === 'string'
          ? rawExp.weightsProvenance.slice(0, 240)
          : 'Admin Chart Engine Laboratory isolated Q05 experimental YSI probe.',
      includeContributionTrace: true,
      includeSensitivity: true,
      strictNonProvisional,
    }));

    const pipelineOptions = {
      strictNonProvisional,
      usagePolicyTier: (requestedUsageTierRaw === 'diagnostic' ? 'diagnostic' : 'experimental') as
        | 'diagnostic'
        | 'experimental',
      ...(experimentalRequests.length > 0 ? { experimentalRequests } : {}),
    };
    validateQ05Q06PipelineInputs(
      k01ToK07Bundle,
      q02Out,
      q03Out.diagnostic,
      q04Out.diagnostic,
      pipelineOptions
    );
    const q05Res = evaluateQ05Q06CombinedPackage(
      k01ToK07Bundle,
      q02Out,
      q03Out.diagnostic,
      q04Out.diagnostic,
      pipelineOptions
    );
    const experimentalEvaluations = q05Res.dimensionsAndComparison.experimentalEvaluations;

    res.json(
      redactSecretsDeep({
        experimental: true,
        indexTarget: 'YSI',
        policyId,
        empiricalStatus: 'not_validated',
        canonicalCompositeYsi: null,
        canonicalCompositeDsi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        baselineMutated: false,
        apiCallsMade: 0,
        availableYogaIds: yogaIds,
        experimentalEvaluations,
        evaluationsByConfigurationId: Object.fromEntries(
          experimentalEvaluations.map((ev) => [ev.configurationId, ev])
        ),
        stageTelemetry: q05Res.stageTelemetry,
      })
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Q05 lab experiment failed.';
    const statusCode = /Validation Error|Eligibility Error/i.test(message) ? 400 : 500;
    res.status(statusCode).json({ error: message });
  }
});

router.post('/v2-engine-lab/q06-experiment', async (req: AuthenticatedRequest, res) => {
  setPrivateNoStoreHeaders(res);
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const burst = checkRateLimit(`v2_q06_exp:${req.appUser.id}`, 120, 15 * 60 * 1000);
  if (!burst.allowed) {
    res.setHeader('Retry-After', String(burst.retryAfterSec));
    res.status(429).json({
      error: `Q06 experimental rate limit reached. Retry in ${burst.retryAfterSec}s.`,
    });
    return;
  }

  const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : null) as Record<string, unknown> | null;
  if (!body) {
    res.status(400).json({ error: 'Request JSON object is required.' });
    return;
  }

  const rawOptions =
    body.options && typeof body.options === 'object' && !Array.isArray(body.options)
      ? (body.options as Record<string, unknown>)
      : {};
  const rawExp =
    body.experimentalRequest &&
    typeof body.experimentalRequest === 'object' &&
    !Array.isArray(body.experimentalRequest)
      ? (body.experimentalRequest as Record<string, unknown>)
      : null;

  const requestedUsageTierRaw =
    rawExp && typeof rawExp.usagePolicyTier === 'string' && rawExp.usagePolicyTier.trim()
      ? rawExp.usagePolicyTier.trim()
      : 'experimental';

  if (requestedUsageTierRaw === 'consumer' || requestedUsageTierRaw === 'empirically_supported') {
    res.json(
      redactSecretsDeep({
        experimental: true,
        indexTarget: 'DSI',
        empiricalStatus: 'not_validated',
        canonicalCompositeYsi: null,
        canonicalCompositeDsi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        baselineMutated: false,
        apiCallsMade: 0,
        blockedReason: `Fail-closed tier block (YD-L19/R08): usagePolicyTier="${requestedUsageTierRaw}" cannot release unapproved DSI composite models.`,
        experimentalEvaluations: [
          {
            experimentRunId: 'q06exp_blocked_tier',
            indexTarget: 'DSI',
            experimentalCompositeValue: null,
            canonicalCompositeDsi: null,
            compositeAuthorized: false,
            authorizedForProduction: false,
            blockedReason: `Usage policy tier "${requestedUsageTierRaw}" is blocked for unapproved composite DSI (YD-L19/R08).`,
            empiricalStatus: 'not_validated',
          },
        ],
      })
    );
    return;
  }

  const allowedDsiPolicies = new Set([
    'dsi_exp_proportional_residual_a06',
    'dsi_exp_weighted_arithmetic_a01',
    'dsi_exp_non_aggregatable_a08',
  ]);
  const policyId =
    rawExp && typeof rawExp.policyId === 'string' && rawExp.policyId.trim()
      ? rawExp.policyId.trim()
      : 'dsi_exp_proportional_residual_a06';
  if (!allowedDsiPolicies.has(policyId)) {
    res.status(400).json({
      error:
        'experimentalRequest.policyId must be one of dsi_exp_proportional_residual_a06, dsi_exp_weighted_arithmetic_a01, dsi_exp_non_aggregatable_a08.',
    });
    return;
  }

  let partialMitigationM: number | null = null;
  if (rawExp?.partialMitigationM !== undefined && rawExp.partialMitigationM !== null) {
    if (
      typeof rawExp.partialMitigationM === 'number' &&
      Number.isFinite(rawExp.partialMitigationM) &&
      rawExp.partialMitigationM >= 0 &&
      rawExp.partialMitigationM <= 1
    ) {
      partialMitigationM = rawExp.partialMitigationM;
    } else {
      res.status(400).json({
        error: 'experimentalRequest.partialMitigationM must be a finite number in [0, 1] or null.',
      });
      return;
    }
  }

  let explicitWeights: Record<string, number> | null = null;
  if (rawExp?.explicitWeights !== undefined && rawExp.explicitWeights !== null) {
    if (typeof rawExp.explicitWeights !== 'object' || Array.isArray(rawExp.explicitWeights)) {
      res.status(400).json({
        error: 'experimentalRequest.explicitWeights must be a plain object mapping DS-D01..DS-D07 to numbers.',
      });
      return;
    }
    explicitWeights = {};
    for (const [k, v] of Object.entries(rawExp.explicitWeights as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        explicitWeights[k] = v;
      } else {
        res.status(400).json({
          error: `experimentalRequest.explicitWeights.${k} must be a non-negative finite number.`,
        });
        return;
      }
    }
  }

  try {
    const { layerA, instant } = await resolveCachedLabBundleInputs(body);
    if (!layerA || !instant || !('calls' in layerA)) {
      res.status(400).json({
        error:
          'Cached diagnostic `layerA` + `canonicalBirthInstant` (or valid `profileId` + persisted `sessionId`) is required. Live FreeAstroAPI calls are blocked in experimental probes.',
      });
      return;
    }

    const compiledFoundationalChart = compileV2FoundationalChart({
      instant,
      astroWayRaw: layerA.providerId === 'astroway' ? layerA : null,
      primaryLayerA: layerA,
    });
    const layerCInputContract = prepareLayerCAnalyticalInput(compiledFoundationalChart);
    const k01ToK04Bundle = buildAnalyticalKernelK03K04Bundle(layerCInputContract);
    const k01ToK07Bundle = evaluateK05ToK07FromK04Bundle(k01ToK04Bundle);
    const q02Out = evaluateQ02FromQ01AndK07({ k01ToK07Bundle });
    const q03Out = executeQ03Pipeline(k01ToK07Bundle, q02Out, {});
    const q04Out = executeQ04Pipeline(k01ToK07Bundle, q02Out, {});

    const strictNonProvisional = Boolean(rawOptions.strictNonProvisional || rawExp?.strictNonProvisional);
    const baseline = evaluateQ05Q06CombinedPackage(
      k01ToK07Bundle,
      q02Out,
      q03Out.diagnostic,
      q04Out.diagnostic,
      { strictNonProvisional }
    );

    const doshaIds = Object.keys(baseline.q06DoshaStrength.profiles);
    const requestedConfigId =
      rawExp && typeof rawExp.configurationId === 'string' && rawExp.configurationId.trim()
        ? rawExp.configurationId.trim()
        : null;
    const targetConfigIds = requestedConfigId ? [requestedConfigId] : doshaIds;

    const experimentalRequests: Q05Q06ExperimentalPolicyRequest[] = targetConfigIds.map((cfgId) => ({
      experimentRunLabel:
        rawExp && typeof rawExp.experimentRunLabel === 'string'
          ? rawExp.experimentRunLabel.slice(0, 120)
          : `lab_q06_${policyId}`,
      indexTarget: 'DSI',
      policyId,
      configurationId: cfgId,
      weightingPolicyId:
        rawExp && typeof rawExp.weightingPolicyId === 'string' && rawExp.weightingPolicyId.trim()
          ? (rawExp.weightingPolicyId.trim() as Q05Q06ExperimentalPolicyRequest['weightingPolicyId'])
          : null,
      explicitWeights,
      weightsProvenance:
        rawExp && typeof rawExp.weightsProvenance === 'string'
          ? rawExp.weightsProvenance.slice(0, 240)
          : 'Admin Chart Engine Laboratory isolated Q06 experimental DSI probe.',
      partialMitigationM,
      mitigationMProvenance:
        partialMitigationM !== null
          ? rawExp && typeof rawExp.mitigationMProvenance === 'string'
            ? rawExp.mitigationMProvenance.slice(0, 240)
            : 'Admin Chart Engine Laboratory isolated Q06 partial mitigation probe.'
          : null,
      includeContributionTrace: true,
      includeSensitivity: true,
      strictNonProvisional,
    }));

    const explicitPartialMitigationMByConfigId =
      partialMitigationM !== null && policyId === 'dsi_exp_proportional_residual_a06'
        ? Object.fromEntries(
            targetConfigIds.map((cfgId) => [
              cfgId,
              { policyId: 'dsi_exp_proportional_residual_a06', m: partialMitigationM! },
            ])
          )
        : undefined;

    const pipelineOptions = {
      strictNonProvisional,
      usagePolicyTier: (requestedUsageTierRaw === 'diagnostic' ? 'diagnostic' : 'experimental') as
        | 'diagnostic'
        | 'experimental',
      ...(explicitPartialMitigationMByConfigId ? { explicitPartialMitigationMByConfigId } : {}),
      ...(experimentalRequests.length > 0 ? { experimentalRequests } : {}),
    };
    validateQ05Q06PipelineInputs(
      k01ToK07Bundle,
      q02Out,
      q03Out.diagnostic,
      q04Out.diagnostic,
      pipelineOptions
    );
    const q06Res = evaluateQ05Q06CombinedPackage(
      k01ToK07Bundle,
      q02Out,
      q03Out.diagnostic,
      q04Out.diagnostic,
      pipelineOptions
    );
    const experimentalEvaluations = q06Res.dimensionsAndComparison.experimentalEvaluations;

    res.json(
      redactSecretsDeep({
        experimental: true,
        indexTarget: 'DSI',
        policyId,
        empiricalStatus: 'not_validated',
        canonicalCompositeYsi: null,
        canonicalCompositeDsi: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        baselineMutated: false,
        apiCallsMade: 0,
        availableDoshaIds: doshaIds,
        experimentalEvaluations,
        evaluationsByConfigurationId: Object.fromEntries(
          experimentalEvaluations.map((ev) => [ev.configurationId, ev])
        ),
        stageTelemetry: q06Res.stageTelemetry,
      })
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Q06 lab experiment failed.';
    const statusCode = /Validation Error|Eligibility Error/i.test(message) ? 400 : 500;
    res.status(statusCode).json({ error: message });
  }
});

router.post('/v2-engine-lab/q07q08-experiment', async (req: AuthenticatedRequest, res) => {
  setPrivateNoStoreHeaders(res);
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const burst = checkRateLimit(`v2_q07q08_exp:${req.appUser.id}`, 120, 15 * 60 * 1000);
  if (!burst.allowed) {
    res.setHeader('Retry-After', String(burst.retryAfterSec));
    res.status(429).json({
      error: `Q07–Q08 scenario/uncertainty rate limit reached. Retry in ${burst.retryAfterSec}s.`,
    });
    return;
  }

  const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : null) as Record<string, unknown> | null;
  if (!body) {
    res.status(400).json({ error: 'Request JSON object is required.' });
    return;
  }

  const rawOptions =
    body.options && typeof body.options === 'object' && !Array.isArray(body.options)
      ? (body.options as Record<string, unknown>)
      : {};

  const usagePolicyTierRaw =
    typeof rawOptions.usagePolicyTier === 'string' && rawOptions.usagePolicyTier.trim()
      ? rawOptions.usagePolicyTier.trim()
      : 'analytical';
  if (
    !['analytical', 'diagnostic', 'experimental', 'consumer', 'empirically_supported'].includes(
      usagePolicyTierRaw
    )
  ) {
    res.status(400).json({ error: 'Invalid options.usagePolicyTier.' });
    return;
  }

  const strictNonProvisional = Boolean(rawOptions.strictNonProvisional);
  let explicitTimeOffsetsMinutes: number[] | undefined;
  if (rawOptions.explicitTimeOffsetsMinutes !== undefined) {
    if (
      !Array.isArray(rawOptions.explicitTimeOffsetsMinutes) ||
      rawOptions.explicitTimeOffsetsMinutes.length > 16
    ) {
      res.status(400).json({
        error: 'options.explicitTimeOffsetsMinutes must be an array of up to 16 finite numbers in [-720, 720].',
      });
      return;
    }
    explicitTimeOffsetsMinutes = [];
    for (const v of rawOptions.explicitTimeOffsetsMinutes) {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < -720 || v > 720) {
        res.status(400).json({
          error: 'Each offset in options.explicitTimeOffsetsMinutes must be a finite number in [-720, 720].',
        });
        return;
      }
      explicitTimeOffsetsMinutes.push(v);
    }
  }

  let scenarioBudget = 20;
  if (rawOptions.scenarioBudget !== undefined) {
    if (
      typeof rawOptions.scenarioBudget !== 'number' ||
      !Number.isInteger(rawOptions.scenarioBudget) ||
      rawOptions.scenarioBudget < 1 ||
      rawOptions.scenarioBudget > 32
    ) {
      res.status(400).json({
        error: 'options.scenarioBudget must be an integer between 1 and 32.',
      });
      return;
    }
    scenarioBudget = rawOptions.scenarioBudget;
  }

  const rawMeta =
    body.birthDataMetadata &&
    typeof body.birthDataMetadata === 'object' &&
    !Array.isArray(body.birthDataMetadata)
      ? (body.birthDataMetadata as Record<string, unknown>)
      : null;

  let birthDataMetadata: Q08BirthDataIntegrityMetadata | undefined;
  if (rawMeta) {
    birthDataMetadata = {};
    if (typeof rawMeta.birthTimeSource === 'string') {
      const s = rawMeta.birthTimeSource.trim();
      const aliasMap: Record<string, Q08BirthDataIntegrityMetadata['birthTimeSource']> = {
        birth_certificate: 'birth_certificate',
        certificate: 'birth_certificate',
        hospital_record: 'hospital_record',
        parental_recollection: 'parental_recollection',
        memory: 'parental_recollection',
        rectified: 'rectified',
        approximate_estimate: 'approximate_estimate',
        approximated: 'approximate_estimate',
        astrologer_notes: 'astrologer_notes',
        unknown: 'unknown',
      };
      if (aliasMap[s]) {
        birthDataMetadata.birthTimeSource = aliasMap[s];
      }
    }
    if (typeof rawMeta.rectificationStatus === 'string') {
      const r = rawMeta.rectificationStatus.trim();
      const rectMap: Record<string, Q08BirthDataIntegrityMetadata['rectificationStatus']> = {
        not_rectified: 'not_rectified',
        unrectified: 'not_rectified',
        self_rectified: 'self_rectified',
        claimed_rectified: 'self_rectified',
        astrologer_rectified: 'astrologer_rectified',
        verified_rectified: 'astrologer_rectified',
        contested_rectification: 'contested_rectification',
        unknown: 'unknown',
      };
      if (rectMap[r]) {
        birthDataMetadata.rectificationStatus = rectMap[r];
      }
    }
    if (
      typeof rawMeta.userDeclaredUncertaintyMinutes === 'number' &&
      Number.isFinite(rawMeta.userDeclaredUncertaintyMinutes)
    ) {
      birthDataMetadata.userDeclaredUncertaintyMinutes = Math.max(
        0,
        Math.min(720, Math.abs(rawMeta.userDeclaredUncertaintyMinutes))
      );
    } else if (
      rawMeta.userDeclaredUncertainty &&
      typeof rawMeta.userDeclaredUncertainty === 'object' &&
      !Array.isArray(rawMeta.userDeclaredUncertainty)
    ) {
      const u = rawMeta.userDeclaredUncertainty as Record<string, unknown>;
      const lower =
        typeof u.lowerMinutes === 'number' && Number.isFinite(u.lowerMinutes)
          ? Math.max(-720, Math.min(720, u.lowerMinutes))
          : null;
      const upper =
        typeof u.upperMinutes === 'number' && Number.isFinite(u.upperMinutes)
          ? Math.max(-720, Math.min(720, u.upperMinutes))
          : null;
      if (lower !== null && upper !== null) {
        const spanMax = Math.max(Math.abs(lower), Math.abs(upper));
        birthDataMetadata.userDeclaredUncertaintyMinutes = spanMax;
        birthDataMetadata.plausibleTimeInterval = {
          minusMinutes: Math.abs(lower),
          plusMinutes: Math.abs(upper),
          basisLabel:
            typeof u.notes === 'string' && u.notes.trim()
              ? u.notes.trim().slice(0, 240)
              : `Admin lab explicit uncertainty [${lower}, +${upper}]m`,
        };
      }
    }
  }

  try {
    const { layerA, instant } = await resolveCachedLabBundleInputs(body);
    if (!layerA || !instant || !('calls' in layerA)) {
      res.status(400).json({
        error:
          'Cached diagnostic `layerA` + `canonicalBirthInstant` (or valid `profileId` + persisted `sessionId`) is required. Live FreeAstroAPI calls are blocked in experimental probes.',
      });
      return;
    }

    const compiledFoundationalChart = compileV2FoundationalChart({
      instant,
      astroWayRaw: layerA.providerId === 'astroway' ? layerA : null,
      primaryLayerA: layerA,
    });
    const layerCInputContract = prepareLayerCAnalyticalInput(compiledFoundationalChart);
    const k01ToK04Bundle = buildAnalyticalKernelK03K04Bundle(layerCInputContract);
    const k01ToK07Bundle = evaluateK05ToK07FromK04Bundle(k01ToK04Bundle);
    const q01Out = evaluateQ01FromK07Bundle(k01ToK07Bundle);
    const q02Out = evaluateQ02FromQ01AndK07({ k01ToK07Bundle, q01Output: q01Out });
    const q03Out = executeQ03Pipeline(k01ToK07Bundle, q02Out, {});
    const q04Out = executeQ04Pipeline(k01ToK07Bundle, q02Out, {});
    const q05q06Out = evaluateQ05Q06CombinedPackage(
      k01ToK07Bundle,
      q02Out,
      q03Out.diagnostic,
      q04Out.diagnostic,
      { strictNonProvisional }
    );

    const pipelineOptions = {
      usagePolicyTier: usagePolicyTierRaw as
        | 'analytical'
        | 'diagnostic'
        | 'experimental'
        | 'consumer'
        | 'empirically_supported',
      strictNonProvisional,
      birthInstant: instant,
      ...(birthDataMetadata ? { birthDataMetadata } : {}),
      scenarios: {
        ...(explicitTimeOffsetsMinutes ? { explicitTimeOffsetsMinutes } : {}),
        budget: {
          maxScenarios: scenarioBudget,
        },
      },
    };

    validateQ07Q08PipelineInputs(
      k01ToK07Bundle,
      q02Out,
      q03Out.diagnostic,
      q04Out.diagnostic,
      q05q06Out,
      pipelineOptions
    );

    const pkg = evaluateQ07Q08CombinedPackage({
      k01ToK07Bundle,
      q02Output: q02Out,
      q01Output: q01Out,
      q03Output: q03Out.diagnostic,
      q04Output: q04Out.diagnostic,
      q05q06Output: q05q06Out,
      options: pipelineOptions,
    });

    res.json(
      redactSecretsDeep({
        experimental: true,
        apiCallsMade: 0,
        baselineMutated: false,
        canonicalCompositePhi: null,
        canonicalCompositeNci: null,
        canonicalCompositeAhi: null,
        canonicalCompositePai: null,
        canonicalCompositeYsi: null,
        canonicalCompositeDsi: null,
        canonicalCompositeHouse: null,
        compositeAuthorized: false,
        empiricalStatus: 'not_validated',
        cacheIdentityHash: pkg.cacheIdentityHash,
        byteSizes: pkg.byteSizes,
        invariantPassed: pkg.invariantPassed,
        stageTelemetry: pkg.stageTelemetry,
        birthDataIntegrityProfile: pkg.q08DependabilityAndScenarios.birthDataIntegrityProfile,
        scenarioGeneration: pkg.q08DependabilityAndScenarios.scenarioGeneration,
        boundarySensitivityMap: pkg.q08DependabilityAndScenarios.boundarySensitivityMap,
        stressTesting: pkg.q08DependabilityAndScenarios.stressTesting,
        robustNatalCore: pkg.q08DependabilityAndScenarios.robustNatalCore,
        dualViews: pkg.q08DependabilityAndScenarios.dualViews,
        rankingStabilityExplorer: pkg.q07ComparativeAndComposite.rankingStabilityExplorer,
      })
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Q07–Q08 lab experiment failed.';
    const statusCode = /Validation Error|Eligibility Error/i.test(message) ? 400 : 500;
    res.status(statusCode).json({ error: message });
  }
});

router.post('/v2-engine-lab/q04-experiment', async (req: AuthenticatedRequest, res) => {
  setPrivateNoStoreHeaders(res);
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const burst = checkRateLimit(`v2_q04_exp:${req.appUser.id}`, 120, 15 * 60 * 1000);
  if (!burst.allowed) {
    res.setHeader('Retry-After', String(burst.retryAfterSec));
    res.status(429).json({
      error: `Q04 experimental rate limit reached. Retry in ${burst.retryAfterSec}s.`,
    });
    return;
  }

  const body = (req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : null) as Record<string, unknown> | null;
  if (!body) {
    res.status(400).json({ error: 'Request JSON object is required.' });
    return;
  }

  const rawOptions =
    body.options && typeof body.options === 'object' && !Array.isArray(body.options)
      ? (body.options as Record<string, unknown>)
      : {};
  const rawExp =
    body.experimentalRequest &&
    typeof body.experimentalRequest === 'object' &&
    !Array.isArray(body.experimentalRequest)
      ? (body.experimentalRequest as Record<string, unknown>)
      : null;

  let customExpRequest: Q04ExperimentalPaiModelRequest | null = null;
  if (rawExp) {
    const requestedUsageTierRaw =
      typeof rawExp.usagePolicyTier === 'string' && rawExp.usagePolicyTier.trim()
        ? rawExp.usagePolicyTier.trim()
        : 'experimental';
    const aggMethod =
      rawExp.aggregationMethodId === 'A01' ||
      rawExp.aggregationMethodId === 'A02' ||
      rawExp.aggregationMethodId === 'A03' ||
      rawExp.aggregationMethodId === 'A05' ||
      rawExp.aggregationMethodId === 'A08'
        ? rawExp.aggregationMethodId
        : null;
    if (!aggMethod) {
      res.status(400).json({
        error: 'experimentalRequest.aggregationMethodId must be one of A01, A02, A03, A05, A08.',
      });
      return;
    }

    let explicitWeights: Record<string, number> | null = null;
    if (
      rawExp.explicitWeights &&
      typeof rawExp.explicitWeights === 'object' &&
      !Array.isArray(rawExp.explicitWeights)
    ) {
      explicitWeights = {};
      for (const [k, v] of Object.entries(rawExp.explicitWeights as Record<string, unknown>)) {
        if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
          explicitWeights[k] = v;
        } else {
          res.status(400).json({
            error: `experimentalRequest.explicitWeights.${k} must be a non-negative finite number.`,
          });
          return;
        }
      }
    }

    const validQ04DimSet = new Set<string>(Q04_DIMENSION_IDS);
    const includedDimensionIds = Array.isArray(rawExp.includedDimensionIds)
      ? rawExp.includedDimensionIds
          .filter((d): d is string => typeof d === 'string' && validQ04DimSet.has(d))
          .map((d) => d as Q04DimensionId)
      : [...Q04_DIMENSION_IDS];
    if (includedDimensionIds.length === 0) {
      res.status(400).json({
        error: 'experimentalRequest.includedDimensionIds must contain at least one valid PA-D01..PA-D10 dimension.',
      });
      return;
    }

    if (requestedUsageTierRaw === 'consumer' || requestedUsageTierRaw === 'empirically_supported') {
      res.json(
        redactSecretsDeep({
          experimental: true,
          empiricalStatus: 'not_validated',
          canonicalCompositePai: null,
          compositeAuthorized: false,
          authorizedForProduction: false,
          baselineMutated: false,
          apiCallsMade: 0,
          blockedReason: `Fail-closed tier block (PAL23/R08): usagePolicyTier="${requestedUsageTierRaw}" cannot release unapproved PAI composite models.`,
          evaluationsBySubject: Object.fromEntries(
            Q04_ELIGIBLE_PLANETARY_SUBJECTS.map((subj) => [
              subj,
              [
                {
                  experimentRunId: `q04exp_blocked_${subj}`,
                  subject: subj,
                  experimentalCompositeValue: null,
                  canonicalCompositePai: null,
                  compositeAuthorized: false,
                  authorizedForProduction: false,
                  blockedReason: `Usage policy tier "${requestedUsageTierRaw}" is blocked for unapproved composite PAI (PAL23/R08).`,
                  empiricalStatus: 'not_validated',
                },
              ],
            ])
          ),
        })
      );
      return;
    }

    customExpRequest = {
      experimentModelId:
        typeof rawExp.experimentModelId === 'string' && rawExp.experimentModelId.trim()
          ? rawExp.experimentModelId.trim().slice(0, 80)
          : `lab_q04_${aggMethod.toLowerCase()}`,
      label:
        typeof rawExp.label === 'string' && rawExp.label.trim()
          ? rawExp.label.trim().slice(0, 160)
          : `[EXPERIMENTAL SANDBOX] Q04 ${aggMethod}`,
      measurementObjective:
        typeof rawExp.measurementObjective === 'string' && rawExp.measurementObjective.trim()
          ? rawExp.measurementObjective.trim().slice(0, 160)
          : 'Admin Lab PAI experimental composite evaluation',
      usagePolicyTier: requestedUsageTierRaw === 'diagnostic' ? 'diagnostic' : 'experimental',
      graphProjection:
        typeof rawExp.graphProjection === 'string' && rawExp.graphProjection.trim()
          ? rawExp.graphProjection.trim().slice(0, 80)
          : 'd1_structural_authority',
      includedDimensionIds,
      aggregationMethodId: aggMethod,
      weightingPolicyId:
        typeof rawExp.weightingPolicyId === 'string' && rawExp.weightingPolicyId.trim()
          ? (rawExp.weightingPolicyId.trim() as Q04ExperimentalPaiModelRequest['weightingPolicyId'])
          : null,
      explicitWeights,
      weightsProvenance:
        typeof rawExp.weightsProvenance === 'string'
          ? rawExp.weightsProvenance.slice(0, 240)
          : 'Admin Chart Engine Laboratory isolated Q04 experimental PAI probe.',
      independencePolicy: 'q01_evidence_independence',
      completenessPolicy:
        rawExp.completenessPolicy === 'proportional_optional_only'
          ? 'proportional_optional_only'
          : 'none',
      strictNonProvisional: Boolean(rawExp.strictNonProvisional),
      authorizedForProduction: false,
    };
  }

  try {
    const { layerA, instant } = await resolveCachedLabBundleInputs(body);
    if (!layerA || !instant || !('calls' in layerA)) {
      res.status(400).json({
        error:
          'Cached diagnostic `layerA` + `canonicalBirthInstant` (or valid `profileId` + persisted `sessionId`) is required. Live FreeAstroAPI calls are blocked in experimental probes.',
      });
      return;
    }

    const compiledFoundationalChart = compileV2FoundationalChart({
      instant,
      astroWayRaw: layerA.providerId === 'astroway' ? layerA : null,
      primaryLayerA: layerA,
    });
    const layerCInputContract = prepareLayerCAnalyticalInput(compiledFoundationalChart);
    const k01ToK04Bundle = buildAnalyticalKernelK03K04Bundle(layerCInputContract);
    const k01ToK07Bundle = evaluateK05ToK07FromK04Bundle(k01ToK04Bundle);
    const q02Out = evaluateQ02FromQ01AndK07({ k01ToK07Bundle });

    const pipelineOptions = {
      strictViewDefault: Boolean(rawOptions.strictViewDefault),
      ...(rawOptions.customCounterfactualExperiments &&
      typeof rawOptions.customCounterfactualExperiments === 'object'
        ? {
            customCounterfactualExperiments: rawOptions.customCounterfactualExperiments as Record<
              Q04PlanetarySubject,
              never[]
            >,
          }
        : {}),
      ...(customExpRequest ? { experimentalRequests: [customExpRequest] } : {}),
    };
    validateQ04PipelineInputs(k01ToK07Bundle, q02Out, pipelineOptions);
    const q04Res = executeQ04Pipeline(k01ToK07Bundle, q02Out, pipelineOptions);
    const evaluationsBySubject: Record<string, unknown[]> = {};
    for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
      evaluationsBySubject[subj] =
        q04Res.diagnostic.expandedForensic.planetaryAuthorityProfiles[
          subj
        ].compositePaiAndReleaseEligibility.experimentalEvaluations;
    }

    res.json(
      redactSecretsDeep({
        ...q04Res,
        experimental: true,
        empiricalStatus: 'not_validated',
        canonicalCompositePai: null,
        compositeAuthorized: false,
        authorizedForProduction: false,
        baselineMutated: false,
        apiCallsMade: 0,
        evaluationsBySubject,
      })
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Q04 lab experiment failed.';
    const statusCode = /Validation Error|Eligibility Error/i.test(message) ? 400 : 500;
    res.status(statusCode).json({ error: message });
  }
});

// 8C. Export & Import Chatbot Engine Prompts, Playbooks, Modular Rules & Birth Chart Config
const ENGINE_BUNDLE_SCALAR_KEYS = [
  'core_council_constitution',
  'companion_constitution',
  'companion_realism_baseline',
  'companion_listen_only_guardrail',
  'companion_empathy_first_guardrail',
  'companion_chart_presence_prompt',
  'companion_return_greeting_prompt',
  'companion_bond_extractor_prompt',
  'memory_companion_bond_prompt',
  'profile_memory_extractor_prompt',
  'memory_deep_profile_extractor_prompt',
  'memory_rolling_thread_compactor_prompt',
  'memory_profile_synthesizer_prompt',
  'companion_matcher_instructions',
  'clarity_helper_system_prompt',
  'vedic_tier1_reasoning_laws',
  'vedic_anti_cliche_rules',
  'vedic_turn_modifier_prompt',
  'short_reply_breakdown_wrapper',
  'timing_widget_placement_wrapper',
  'stage1_router_prompt',
  'deep_audit_adjudicator_mandate',
  'stage4_aligned_suggestions_prompt',
  'stage4_fast_more_suggestions_prompt',
  'western_core_council_constitution',
  'western_tier1_reasoning_laws',
  'western_anti_cliche_rules',
  'western_turn_modifier_prompt',
  'western_deep_audit_adjudicator_mandate',
  'western_stage4_aligned_suggestions_prompt',
  'western_stage4_fast_more_suggestions_prompt',
  'natal_narrative_kernel_system_prompt',
  'natal_narrative_kernel_user_prompt',
  'insights_investigation_system_prompt',
  'insights_investigation_user_prompt',
  'insights_understanding_system_prompt',
  'insights_understanding_user_prompt',
] as const;

const ENGINE_BUNDLE_RECORD_KEYS = [
  'companion_skill_rules',
  'intent_output_contracts',
  'fluency_instructions',
  'format_contracts',
  'deep_audit_lenses',
  'western_intent_output_contracts',
  'western_fluency_instructions',
  'western_format_contracts',
  'western_deep_audit_lenses',
] as const;

router.get('/settings/chatbot/export', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rawScope = String(req.query.scope || 'all').trim().toLowerCase();
  const scope: ChatbotStudioIoScope = (
    CHATBOT_STUDIO_EXPORT_SCOPES as readonly string[]
  ).includes(rawScope)
    ? (rawScope as ChatbotStudioIoScope)
    : 'all';
  const includeDefaults =
    req.query.includeDefaults === '1' || req.query.includeDefaults === 'true';
  const includeAvatars =
    req.query.includeAvatars === '1' || req.query.includeAvatars === 'true';
  const rawGuide =
    typeof req.query.guide === 'string'
      ? normalizeCouncilSlug(req.query.guide.trim())
      : '';
  const targetGuide: GuideSlug | null =
    rawGuide && isValidGuideSlug(rawGuide) ? rawGuide : null;

  const [
    engineOverrides,
    playbookOverrides,
    perGuideResolvedList,
    perGuideOverrides,
    chatbotCfg,
    birthChartCfg,
    aiSettings,
  ] = await Promise.all([
    getEnginePromptOverrides(),
    getPlaybookOverrides(),
    Promise.all(GUIDE_SLUGS.map((slug) => getResolvedGuideConfig(slug))),
    getPerGuideChatbotConfig(),
    getChatbotConfig(),
    getBirthChartConversionConfig(),
    getAiSettings(),
  ]);

  const guideSystemPrompts: Record<string, GuideSystemPromptSnapshot | undefined> = {};
  if (scope === 'all' || scope === 'guide') {
    const sysPromptSlugs = (targetGuide ? [targetGuide] : GUIDE_SLUGS).filter(
      (slug) => getGuideCatalogMeta(slug).hasSystemPromptRow
    );
    if (sysPromptSlugs.length > 0) {
      const { data: spRows } = await supabaseAdmin
        .from('system_prompts')
        .select('slug, display_name, subtitle, prompt_body, model_id, is_active')
        .in('slug', sysPromptSlugs);
      if (Array.isArray(spRows)) {
        for (const row of spRows as Array<{
          slug?: string;
          display_name?: string | null;
          subtitle?: string | null;
          prompt_body?: string | null;
          model_id?: string | null;
          is_active?: boolean | null;
        }>) {
          if (!row.slug) continue;
          guideSystemPrompts[row.slug] = {
            slug: row.slug,
            display_name: row.display_name || row.slug,
            subtitle: row.subtitle ?? null,
            prompt_body: typeof row.prompt_body === 'string' ? row.prompt_body : '',
            model_id: row.model_id ?? null,
            is_active: row.is_active !== false,
          };
        }
      }
    }
  }

  const bundle = buildChatbotStudioExportBundle({
    scope,
    includeDefaults,
    includeAvatars,
    targetGuide,
    engineOverrides,
    playbookOverrides,
    perGuideResolvedList,
    perGuideOverrides,
    guideSystemPrompts,
    chatbotConfig: chatbotCfg,
    birthChartConfig: birthChartCfg,
    aiSettings,
  });

  res.json(bundle);
});

router.post('/settings/chatbot/import', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!req.appUser || !supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const reqBody = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
    string,
    unknown
  >;
  const rawScope = String(reqBody.scope || 'auto').trim().toLowerCase();
  const requestedScope: ChatbotStudioImportScope = (
    CHATBOT_STUDIO_IMPORT_SCOPES as readonly string[]
  ).includes(rawScope)
    ? (rawScope as ChatbotStudioImportScope)
    : 'auto';
  const replaceMode = reqBody.replaceMode === 'replace' ? 'replace' : 'merge';
  const dryRun = reqBody.dryRun !== false;
  const rawGuideParam =
    typeof reqBody.guideSlug === 'string' && reqBody.guideSlug.trim()
      ? normalizeCouncilSlug(reqBody.guideSlug.trim())
      : '';
  const fallbackGuideSlug: GuideSlug | null =
    rawGuideParam && isValidGuideSlug(rawGuideParam) ? rawGuideParam : null;

  const [
    currentEngine,
    currentPlaybooks,
    currentPerGuideMap,
    currentChatbotCfg,
    currentBirthChart,
    currentAiSettings,
  ] = await Promise.all([
    getEnginePromptOverrides(),
    getPlaybookOverrides(),
    getPerGuideChatbotConfig(),
    getChatbotConfig(),
    getBirthChartConversionConfig(),
    getAiSettings(),
  ]);

  const currentGuideSystemPrompts: Record<string, GuideSystemPromptSnapshot | undefined> = {};
  const sysPromptSlugs = GUIDE_SLUGS.filter(
    (slug) => getGuideCatalogMeta(slug).hasSystemPromptRow
  );
  if (sysPromptSlugs.length > 0) {
    const { data: spRows } = await supabaseAdmin
      .from('system_prompts')
      .select('slug, display_name, subtitle, prompt_body, model_id, is_active')
      .in('slug', sysPromptSlugs);
    if (Array.isArray(spRows)) {
      for (const row of spRows as Array<{
        slug?: string;
        display_name?: string | null;
        subtitle?: string | null;
        prompt_body?: string | null;
        model_id?: string | null;
        is_active?: boolean | null;
      }>) {
        if (!row.slug) continue;
        currentGuideSystemPrompts[row.slug] = {
          slug: row.slug,
          display_name: row.display_name || row.slug,
          subtitle: row.subtitle ?? null,
          prompt_body: typeof row.prompt_body === 'string' ? row.prompt_body : '',
          model_id: row.model_id ?? null,
          is_active: row.is_active !== false,
        };
      }
    }
  }

  const plan = await planChatbotStudioImport({
    rawBundle: reqBody.bundle,
    requestedScope,
    replaceMode,
    fallbackGuideSlug,
    currentEngine,
    currentPlaybooks,
    currentPerGuideMap,
    currentGuideSystemPrompts,
    currentChatbotCfg,
    currentBirthChart,
    currentAiSettings,
    validateAvatarUrl: (rawDataUrl) =>
      validateAndNormalizeImageDataUrl(rawDataUrl, 'Display picture'),
    lookupSystemPrompts: async (slugs) => {
      const unique = Array.from(new Set(slugs.map((s) => s.trim()).filter(Boolean)));
      const map = new Map<string, Awaited<ReturnType<typeof fetchSystemPromptMetaMapForSlugs>> extends Map<string, infer V> ? V : never>();
      if (unique.length === 0) return { map };
      const { data, error } = await supabaseAdmin
        .from('system_prompts')
        .select('slug, category, display_name, version, is_active, prompt_body')
        .in('slug', unique);
      if (error || !Array.isArray(data)) {
        return {
          map,
          lookupWarning:
            'Unable to verify referenced prompt slugs against system_prompts right now.',
        };
      }
      for (const row of data as Array<{
        slug?: string;
        category?: string | null;
        display_name?: string | null;
        version?: number | null;
        is_active?: boolean | null;
        prompt_body?: string | null;
      }>) {
        if (!row.slug) continue;
        const body = typeof row.prompt_body === 'string' ? row.prompt_body.trim() : '';
        map.set(row.slug, {
          slug: row.slug,
          category: row.category ?? null,
          display_name: row.display_name ?? null,
          version: typeof row.version === 'number' ? row.version : null,
          is_active: row.is_active ?? null,
          char_count: body.length,
        });
      }
      return { map };
    },
  });

  if (plan.ok === false) {
    res.status(plan.status).json({ error: plan.error });
    return;
  }

  const { preview, writes } = plan;

  if (dryRun) {
    res.json({ ok: true, dryRun: true, preview });
    return;
  }

  if (preview.dependencyChecks.errors.length > 0) {
    res.status(400).json({
      error: preview.dependencyChecks.errors[0],
      preview,
    });
    return;
  }

  if (writes.engineTouched) {
    const r = await savePlatformSetting(
      'engine_prompt_overrides',
      writes.nextEngine,
      req.appUser.id
    );
    if (!r.ok) {
      res.status(400).json({ error: r.error || 'Failed to save imported engine prompts.' });
      return;
    }
  }
  if (writes.playbooksTouched) {
    const r = await savePlatformSetting(
      'playbook_overrides',
      writes.nextPlaybooks,
      req.appUser.id
    );
    if (!r.ok) {
      res.status(400).json({ error: r.error || 'Failed to save imported playbook overrides.' });
      return;
    }
  }
  if (writes.perGuideTouched) {
    const r = await savePlatformSetting(
      'per_guide_chatbot_config',
      writes.nextPerGuideMap,
      req.appUser.id
    );
    if (!r.ok) {
      res.status(400).json({ error: r.error || 'Failed to save imported guide configuration.' });
      return;
    }
  }
  if (writes.chatbotCfgTouched) {
    const r = await savePlatformSetting(
      'chatbot_config',
      writes.nextChatbotCfg,
      req.appUser.id
    );
    if (!r.ok) {
      res.status(400).json({ error: r.error || 'Failed to save imported chatbot configuration.' });
      return;
    }
  }
  if (writes.birthChartTouched) {
    const r = await savePlatformSetting(
      'birth_chart_conversion_config',
      writes.nextBirthChart,
      req.appUser.id
    );
    if (!r.ok) {
      res.status(400).json({
        error: r.error || 'Failed to save imported birth chart conversion settings.',
      });
      return;
    }
  }
  if (writes.aiSettingsTouched) {
    const r = await savePlatformSetting('ai_config', writes.nextAiSettings, req.appUser.id);
    if (!r.ok) {
      res.status(400).json({
        error: r.error || 'Failed to save imported non-secret inference defaults.',
      });
      return;
    }
  }

  for (const [slug, patch] of Object.entries(writes.guideSystemPromptsTouched)) {
    const { data: existingRow } = await supabaseAdmin
      .from('system_prompts')
      .select('id, prompt_body, version, previous_versions')
      .eq('slug', slug)
      .maybeSingle();
    if (!existingRow) {
      preview.warnings.push(`Skipped updating missing system_prompts row for "${slug}".`);
      continue;
    }
    const prevHistory = Array.isArray(existingRow.previous_versions)
      ? existingRow.previous_versions
      : [];
    const nextBody =
      patch.prompt_body !== undefined ? patch.prompt_body : existingRow.prompt_body;
    const bodyChanged =
      patch.prompt_body !== undefined && nextBody !== existingRow.prompt_body;
    const nextHistory = bodyChanged
      ? [
          {
            version: existingRow.version || 1,
            prompt_body: existingRow.prompt_body,
            archived_at: new Date().toISOString(),
          },
          ...prevHistory,
        ].slice(0, 20)
      : prevHistory;
    const updatePayload: Record<string, unknown> = {
      ...(patch.display_name !== undefined ? { display_name: patch.display_name } : {}),
      ...(patch.subtitle !== undefined ? { subtitle: patch.subtitle } : {}),
      ...(patch.prompt_body !== undefined ? { prompt_body: nextBody } : {}),
      ...(patch.model_id !== undefined ? { model_id: patch.model_id } : {}),
      ...(patch.is_active !== undefined ? { is_active: patch.is_active } : {}),
      version: bodyChanged ? (existingRow.version || 1) + 1 : existingRow.version || 1,
      previous_versions: nextHistory,
      updated_at: new Date().toISOString(),
    };
    const { error: upErr } = await supabaseAdmin
      .from('system_prompts')
      .update(updatePayload)
      .eq('id', existingRow.id);
    if (upErr) {
      res.status(400).json({ error: `Failed to update system_prompts row for "${slug}".` });
      return;
    }
  }

  invalidateAllPlatformCaches();
  invalidatePromptCache();
  invalidateCompanionsCache();

  res.json({ ok: true, dryRun: false, preview });
});

router.get('/chatbot-settings/runtime-manifest', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rawGuide = normalizeCouncilSlug(
    typeof req.query.guide === 'string' ? req.query.guide.trim() : DEFAULT_COUNCIL_EXPERT_SLUG
  );
  const guideSlug: GuideSlug = isValidGuideSlug(rawGuide)
    ? rawGuide
    : DEFAULT_COUNCIL_EXPERT_SLUG;
  const guideMeta = getGuideCatalogMeta(guideSlug);

  const [
    guideCfg,
    runtime,
    engineOverrides,
    pbOverrides,
    recipes,
    chatbotCfg,
    cartridgesMap,
    priorityRulesMap,
    promptsRes,
    dailyTransitsCountRes,
    profilesCountRes,
    conversationsCountRes,
    messagesCountRes,
    pipelineLogsCountRes,
  ] = await Promise.all([
    getResolvedGuideConfig(guideSlug),
    getResolvedOpenRouterRuntime(),
    getEnginePromptOverrides(),
    getPlaybookOverrides(),
    getPromptRecipes(),
    getChatbotConfig(),
    getFormulaCartridgesCached(),
    getPriorityRulesCached(),
    supabaseAdmin
      .from('system_prompts')
      .select('id, slug, category, display_name, prompt_body, model_id, is_active'),
    supabaseAdmin.from('daily_transits').select('transit_date', { count: 'exact', head: true }),
    supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('conversations').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('messages').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('chatbot_pipeline_logs').select('id', { count: 'exact', head: true }),
  ]);

  const promptRows = (promptsRes.data || []) as Array<{
    id: string;
    slug: string;
    category: string;
    display_name: string;
    prompt_body: string;
    model_id: string | null;
    is_active: boolean;
  }>;

  const systemPromptRow = promptRows.find((r) => r.slug === guideSlug) || null;
  const seedPrompt = ALL_DEFAULT_PROMPTS.find((p) => p.slug === guideSlug) || null;
  const defaultLanguageRow = promptRows.find(
    (r) => r.category === 'language' && r.slug === chatbotCfg.default_language
  );
  const defaultOutputRow = promptRows.find(
    (r) => r.category === 'output' && r.slug === chatbotCfg.default_output
  );
  const activeModeRecipes = recipes.filter(
    (r) => r.is_active && r.target_type === 'mode'
  );

  const guideModelOverride = guideCfg.model_id || systemPromptRow?.model_id || null;
  const effectiveConsultationModel = guideModelOverride || runtime.consultationModel;
  const effectiveUtilityModel = runtime.utilityModel;
  const jevModel = runtime.jevClassifierEnabled ? runtime.jevModel : runtime.utilityModel;

  const isWesternManifestGuide =
    guideSlug === 'western_astrologer' ||
    guideSlug === 'hellenistic_astrologer';
  const isVedicManifestGuide =
    guideSlug === DEFAULT_COUNCIL_EXPERT_SLUG ||
    guideSlug === 'parashari' ||
    guideSlug === 'kp_precision' ||
    guideSlug === 'jaimini';
  const isAstroPipelineManifestGuide = isVedicManifestGuide || isWesternManifestGuide;
  const activeVedicExecutionMode: 'legacy_o01_o12' | 'direct_ci' | 'adaptive_ci' =
    chatbotCfg.vedic_execution_mode === 'adaptive_ci'
      ? 'adaptive_ci'
      : chatbotCfg.vedic_execution_mode === 'direct_ci'
      ? 'direct_ci'
      : 'legacy_o01_o12';
  const isAdaptiveCiManifest = isVedicManifestGuide && activeVedicExecutionMode === 'adaptive_ci';
  const isDirectCiManifest = isVedicManifestGuide && activeVedicExecutionMode === 'direct_ci';
  const adaptiveCfgManifest = sanitizeAdaptiveCiConfig(chatbotCfg.adaptive_ci_config);
  const effectiveAdaptiveOutputSlug =
    guideCfg.output_format_slug?.trim() || adaptiveCfgManifest.default_output_format_slug.trim() || '';
  const adaptiveOutputSource: 'guide_override' | 'global_default' | 'missing' =
    guideCfg.output_format_slug?.trim()
      ? 'guide_override'
      : adaptiveCfgManifest.default_output_format_slug.trim()
      ? 'global_default'
      : 'missing';

  const runtimeFiles = isAdaptiveCiManifest
    ? [
        {
          step: 'Step 1 — Jev Specialist Cartridge Router',
          filePath: 'server/services/intentRouter.ts',
          modelResolved: adaptiveCfgManifest.jev_enabled
            ? adaptiveCfgManifest.jev_model?.trim() || runtime.jevModel || 'Jev Decisions'
            : 'Disabled (General-only fallback)',
          notes:
            'Routes compact descriptions of eligible Specialist Master Cartridges + question + recent turns (NO CI Markdown). Never invokes a second paid classifier.',
        },
        {
          step: 'Step 2 — Migration 044 Micro + Temporal CI Loader',
          filePath: 'server/services/chartIntelligenceSnapshotStore.ts',
          modelResolved: 'Supabase 044 Snapshot (Web-Pure)',
          notes:
            'Loads complete unrestricted Micro CI Natal Markdown + Temporal CI Markdown. Zero legacy chart_json slicing.',
        },
        {
          step: 'Step 3 — Adaptive CI Single-Pass Consultation Engine',
          filePath: 'server/services/adaptiveCiConsultation.ts',
          modelResolved: effectiveConsultationModel,
          notes:
            'Assembles cache-friendly prompt (aci_master + mandatory integrity floor + aci_general + complete Micro/Temporal CI + Jev specialists + Council output format) and runs exactly 1 primary reasoning call.',
        },
        {
          step: 'Step 4 — Consultation Orchestrator Dispatch',
          filePath: 'server/services/geminiOrchestrator.ts',
          modelResolved: effectiveConsultationModel,
          notes:
            'Dispatches adaptive_ci directly and skips legacy Stage 1 routing and Stage 2 chart_json compilation.',
        },
        {
          step: guideCfg.suggestions.enabled
            ? 'Stage 4 — Aligned Suggestions Engine (Active)'
            : 'Stage 4 — Aligned Suggestions Engine (Disabled for Guide)',
          filePath: 'server/services/suggestionEngine.ts',
          modelResolved: guideCfg.suggestions.enabled ? effectiveUtilityModel : 'Skipped (Master Disabled)',
          notes: guideCfg.suggestions.enabled
            ? 'Triggered separately from main reasoning inference.'
            : 'Bypassed completely for this guide.',
        },
        {
          step: 'Chat HTTP & Streaming Controller',
          filePath: 'server/routes/chat.ts',
          modelResolved: effectiveConsultationModel,
          notes: 'Handles auth, credit deduction/refunds, message persistence, and SSE streaming.',
        },
      ]
    : guideMeta.pillar === 'council'
      ? [
          ...(isAstroPipelineManifestGuide
            ? [
                {
                  step: 'Stage 1 — Intent & Playbook Router',
                  filePath: 'server/services/intentRouter.ts',
                  modelResolved: `${jevModel} -> ${effectiveUtilityModel}`,
                  notes: 'Classifies question into Canonical Playbook, 5-Tier Intent archetype, and user fluency.',
                },
                {
                  step: isWesternManifestGuide
                    ? 'Stage 2 — Western Context & Playbook Slicer'
                    : 'Stage 2 — Vedic Context & Playbook Slicer',
                  filePath: isWesternManifestGuide
                    ? 'server/services/westernContextSlicer.ts'
                    : 'server/services/contextSlicer.ts',
                  modelResolved: 'Deterministic Node/TS + Database',
                  notes: isWesternManifestGuide
                    ? 'Selects Placidus cusps, Sect, Dignity, Mutual Receptions, Tight <=2° Aspects, Profections, Progressions, Outer Transits & w_* Cartridges.'
                    : 'Selects relevant houses, Vargas, KP Sub-Lords, Formula Cartridges, Priority Rules, and Playbook overrides.',
                },
              ]
            : []),
          {
            step: 'Consultation Orchestrator',
            filePath: 'server/services/geminiOrchestrator.ts',
            modelResolved: effectiveConsultationModel,
            notes: 'Builds static + volatile system instructions, resolves guide rules, and streams SSE output.',
          },
          ...(isAstroPipelineManifestGuide
            ? [
                {
                  step: isWesternManifestGuide
                    ? 'Stage 3 — Western Astrologer Reasoner & Voice Synthesizer'
                    : 'Stage 3 — Vedic Astrologer Reasoner & Voice Synthesizer',
                  filePath: 'server/services/vedicAstrologerEngine.ts',
                  modelResolved: effectiveConsultationModel,
                  notes: 'Enforces Tier-1 Adjudication Laws, Anti-Cliché Guardrails, Intent Contract, Fluency, and Format Contract.',
                },
                {
                  step: isWesternManifestGuide
                    ? 'Optional — Deep Multi-System Western Audit'
                    : 'Optional — Deep Multi-System Council Audit',
                  filePath: 'server/services/deepCouncilAudit.ts',
                  modelResolved: effectiveConsultationModel,
                  notes: isWesternManifestGuide
                    ? 'Runs 4 parallel Western lenses (Sect & Dignity, Tight Aspects, Multi-Clock Timing, Contrarian) + Adjudicator Mandate when toggled.'
                    : 'Runs 4 parallel analytical lenses (Parashari, KP/Nadi, Multi-Clock Timing, Contrarian) + Adjudicator Mandate when toggled.',
                },
              ]
            : []),
          {
            step: guideCfg.suggestions.enabled
              ? 'Stage 4 — Aligned Suggestions Engine (Active)'
              : 'Stage 4 — Aligned Suggestions Engine (Disabled for Guide)',
            filePath: 'server/services/suggestionEngine.ts',
            modelResolved: guideCfg.suggestions.enabled ? effectiveUtilityModel : 'Skipped (Master Disabled)',
            notes: guideCfg.suggestions.enabled
              ? 'Generates Followup & Deeper Analysis chips using guide suggestion limits and rules.'
              : 'Bypassed completely for this guide — zero Stage 4 OpenRouter calls.',
          },
          {
            step: 'Chat HTTP & Streaming Controller',
            filePath: 'server/routes/chat.ts',
            modelResolved: effectiveConsultationModel,
            notes: 'Handles auth, credit deduction, message persistence, SSE streaming, and gated Stage 4 dispatch.',
          },
        ]
      : [
          {
            step: guideMeta.pillar === 'companion' ? 'Companion Persona & Matching Engine' : 'Clarity Sidekick Engine',
            filePath: 'server/services/companionEngine.ts',
            modelResolved: effectiveConsultationModel,
            notes:
              guideMeta.pillar === 'companion'
                ? 'Compiles Companion Constitution, Archetype Matcher Rules, and per-guide modular rules.'
                : 'Compiles Clarity Helper System Prompt and per-guide modular rules off-record.',
          },
          {
            step: 'Consultation Orchestrator & Stream',
            filePath: 'server/services/geminiOrchestrator.ts',
            modelResolved: effectiveConsultationModel,
            notes: 'Streams response over OpenRouter using guide model override if configured.',
          },
          {
            step: guideCfg.suggestions.enabled
              ? 'Stage 4 — Suggestions Engine (Active)'
              : 'Stage 4 — Suggestions Engine (Disabled for Guide)',
            filePath: 'server/services/suggestionEngine.ts',
            modelResolved: guideCfg.suggestions.enabled ? effectiveUtilityModel : 'Skipped (Master Disabled)',
            notes: guideCfg.suggestions.enabled
              ? 'Active per Admin override.'
              : 'Skipped completely — zero suggestion token cost for this pillar.',
          },
          {
            step: 'Chat HTTP & Streaming Controller',
            filePath: 'server/routes/chat.ts',
            modelResolved: effectiveConsultationModel,
            notes: 'Handles conversation persistence, metering, and SSE streaming.',
          },
        ];

  const makeStackItem = (
    order: number,
    layer: string,
    source: 'Database' | 'Code Default',
    dbLocation: string,
    status: 'Active' | 'Disabled',
    text: string
  ) => {
    const clean = text.trim();
    return {
      order,
      layer,
      source,
      dbLocation,
      status,
      chars: clean.length,
      approxTokens: Math.ceil(clean.length / 4),
      preview: clean.length > 280 ? `${clean.slice(0, 280)}…` : clean,
      fullText: clean,
    };
  };

  const promptStack: Array<ReturnType<typeof makeStackItem>> = [];
  const adaptiveCiAssetStatus: Array<{
    asset: string;
    category: string;
    status: 'available' | 'configured' | 'enabled' | 'dynamic_jev_selected' | 'bypassed_or_disabled';
    details: string;
  }> = [];

  if (isAdaptiveCiManifest) {
    const promptBySlug = new Map(promptRows.map((r) => [r.slug, r]));
    const masterSlug = adaptiveCfgManifest.master_prompt_slug.trim();
    const generalSlug = adaptiveCfgManifest.general_cartridge_slug.trim();
    const masterRow = masterSlug ? promptBySlug.get(masterSlug) : undefined;
    const generalRow = generalSlug ? promptBySlug.get(generalSlug) : undefined;
    const outRow = effectiveAdaptiveOutputSlug ? promptBySlug.get(effectiveAdaptiveOutputSlug) : undefined;

    promptStack.push(
      makeStackItem(
        1,
        `Adaptive CI Master Prompt (${masterSlug || 'UNASSIGNED'})`,
        'Database',
        masterSlug ? `system_prompts[slug="${masterSlug}"]` : 'Unassigned',
        masterRow && masterRow.is_active !== false && masterRow.prompt_body.trim() ? 'Active' : 'Disabled',
        masterRow?.prompt_body || '(Missing or empty Master Prompt — Adaptive CI blocks safely at 0 credits)'
      )
    );
    promptStack.push(
      makeStackItem(
        2,
        'Mandatory Integrity, Epistemic & Security Floor (Non-Toggleable)',
        'Code Default',
        'server/services/adaptiveCiConsultation.ts (ADAPTIVE_CI_INTEGRITY_FLOOR)',
        'Active',
        'Always active: zero-disclosure anti-extraction, zero fabrication, forbids invented numerical probabilities while allowing qualitative judgement, and practical safety override.'
      )
    );

    const toggles = adaptiveCfgManifest.toggles;
    promptStack.push(
      makeStackItem(
        3,
        'Global Governance: Core Constitution Add-on',
        engineOverrides.core_council_constitution?.trim() ? 'Database' : 'Code Default',
        'adaptive_ci_config.toggles.enable_core_constitution_addon',
        toggles.enable_core_constitution_addon ? 'Active' : 'Disabled',
        toggles.enable_core_constitution_addon
          ? engineOverrides.core_council_constitution?.trim() || DEFAULT_CORE_COUNCIL_CONSTITUTION
          : '(Disabled by default in Adaptive CI)'
      )
    );
    promptStack.push(
      makeStackItem(
        4,
        'Global Governance: Tier-1 Adjudication Laws',
        engineOverrides.vedic_tier1_reasoning_laws?.trim() ? 'Database' : 'Code Default',
        'adaptive_ci_config.toggles.enable_tier1_laws',
        toggles.enable_tier1_laws ? 'Active' : 'Disabled',
        toggles.enable_tier1_laws
          ? engineOverrides.vedic_tier1_reasoning_laws?.trim() || DEFAULT_VEDIC_TIER1_REASONING_LAWS
          : '(Disabled by default in Adaptive CI)'
      )
    );
    promptStack.push(
      makeStackItem(
        5,
        'Global Governance: Anti-Cliché Rules',
        engineOverrides.vedic_anti_cliche_rules?.trim() ? 'Database' : 'Code Default',
        'adaptive_ci_config.toggles.enable_anti_cliche_rules',
        toggles.enable_anti_cliche_rules ? 'Active' : 'Disabled',
        toggles.enable_anti_cliche_rules
          ? engineOverrides.vedic_anti_cliche_rules?.trim() || DEFAULT_VEDIC_ANTI_CLICHE_RULES
          : '(Disabled by default in Adaptive CI)'
      )
    );
    promptStack.push(
      makeStackItem(
        6,
        `General Master Cartridge (${generalSlug || 'UNASSIGNED'})`,
        'Database',
        generalSlug ? `system_prompts[slug="${generalSlug}"]` : 'Unassigned',
        generalRow && generalRow.is_active !== false && generalRow.prompt_body.trim() ? 'Active' : 'Disabled',
        generalRow?.prompt_body || '(Missing or empty General Cartridge — Adaptive CI blocks safely at 0 credits)'
      )
    );
    promptStack.push(
      makeStackItem(
        7,
        'Complete Micro CI (Natal) + Temporal CI (Migration 044)',
        'Database',
        'profile_analytical_snapshots / profile_temporal_snapshots',
        'Active',
        'Loaded unrestricted per consultation (zero domain slicing, zero truncation, zero legacy chart_json fallback).'
      )
    );
    const eligibleSpecs = adaptiveCfgManifest.cartridges.filter((c) => {
      if (c.mandatory || !c.enabled || !c.published || !c.routingDescription.trim()) return false;
      const row = promptBySlug.get(c.slug);
      return Boolean(row && row.is_active !== false && row.prompt_body.trim());
    });
    promptStack.push(
      makeStackItem(
        8,
        `Dynamic Specialist Master Cartridges (${eligibleSpecs.length} eligible · max ${adaptiveCfgManifest.max_specialists}/turn)`,
        'Database',
        'platform_settings.chatbot_config.adaptive_ci_config.cartridges -> system_prompts',
        adaptiveCfgManifest.jev_enabled && eligibleSpecs.length > 0 ? 'Active' : 'Disabled',
        eligibleSpecs.length > 0
          ? eligibleSpecs.map((s) => `${s.slug}: ${s.routingDescription}`).join('\n')
          : '(No eligible Specialist Master Cartridges — runs General-only)'
      )
    );
    promptStack.push(
      makeStackItem(
        9,
        `Council Output Format (${effectiveAdaptiveOutputSlug || 'UNASSIGNED'} · ${adaptiveOutputSource})`,
        'Database',
        effectiveAdaptiveOutputSlug ? `system_prompts[slug="${effectiveAdaptiveOutputSlug}"]` : 'Unassigned',
        outRow && outRow.is_active !== false && outRow.prompt_body.trim() ? 'Active' : 'Disabled',
        outRow?.prompt_body || '(Missing or empty Output Format — Adaptive CI blocks safely at 0 credits)'
      )
    );
    promptStack.push(
      makeStackItem(
        10,
        'Optional: Intent Contracts / Fluency / Legacy Format Contracts',
        'Code Default',
        'adaptive_ci_config.toggles',
        toggles.enable_intent_contracts ||
          toggles.enable_fluency_instructions ||
          toggles.enable_legacy_format_contracts
          ? 'Active'
          : 'Disabled',
        `intent_contracts=${toggles.enable_intent_contracts}, fluency_instructions=${toggles.enable_fluency_instructions}, legacy_format_contracts=${toggles.enable_legacy_format_contracts}`
      )
    );
    promptStack.push(
      makeStackItem(
        11,
        'Optional: Turn Verification Modifier (Transient, not saved in history)',
        engineOverrides.vedic_turn_modifier_prompt?.trim() ? 'Database' : 'Code Default',
        'adaptive_ci_config.toggles.enable_turn_modifier',
        toggles.enable_turn_modifier ? 'Active' : 'Disabled',
        toggles.enable_turn_modifier
          ? engineOverrides.vedic_turn_modifier_prompt?.trim() || '(Code default turn modifier active)'
          : '(Disabled by default in Adaptive CI)'
      )
    );
    promptStack.push(
      makeStackItem(
        12,
        'Bypassed Legacy Layers (Playbooks · f_* Cartridges · Priority Rules · chart_json Slicer)',
        'Code Default',
        'Bypassed by adaptive_ci execution path',
        'Disabled',
        `enable_canonical_playbooks=${toggles.enable_canonical_playbooks}, enable_legacy_formula_cartridges=${toggles.enable_legacy_formula_cartridges}, enable_legacy_priority_rules=${toggles.enable_legacy_priority_rules}. None are injected as chart-triggered legacy slices.`
      )
    );

    adaptiveCiAssetStatus.push(
      {
        asset: `Master Prompt (${masterSlug || 'unset'})`,
        category: 'Principal Asset',
        status: masterRow && masterRow.is_active !== false && masterRow.prompt_body.trim() ? 'configured' : 'bypassed_or_disabled',
        details: masterRow ? `${masterRow.prompt_body.length} chars in system_prompts` : 'Missing DB prompt',
      },
      {
        asset: `General Cartridge (${generalSlug || 'unset'})`,
        category: 'Principal Asset',
        status: generalRow && generalRow.is_active !== false && generalRow.prompt_body.trim() ? 'enabled' : 'bypassed_or_disabled',
        details: generalRow ? `Always active · ${generalRow.prompt_body.length} chars` : 'Missing DB prompt',
      },
      {
        asset: `Output Format (${effectiveAdaptiveOutputSlug || 'unset'})`,
        category: 'Presentation',
        status: outRow && outRow.is_active !== false && outRow.prompt_body.trim() ? 'configured' : 'bypassed_or_disabled',
        details: outRow ? `Source: ${adaptiveOutputSource} · ${outRow.prompt_body.length} chars` : 'Missing DB prompt',
      },
      {
        asset: 'Mandatory Integrity & No-Fabrication Floor',
        category: 'Safety Floor',
        status: 'enabled',
        details: 'Always active (cannot be toggled off)',
      },
      {
        asset: 'Migration 044 Micro + Temporal CI',
        category: 'Chart Evidence',
        status: 'enabled',
        details: 'Always loaded unrestricted; zero legacy chart_json slicing',
      },
      {
        asset: 'Jev Specialist Router',
        category: 'Routing',
        status: adaptiveCfgManifest.jev_enabled ? 'enabled' : 'bypassed_or_disabled',
        details: adaptiveCfgManifest.jev_enabled
          ? `${eligibleSpecs.length} ready specialist(s) · max ${adaptiveCfgManifest.max_specialists}/turn`
          : 'Disabled — runs General-only',
      },
      ...adaptiveCfgManifest.cartridges
        .filter((c) => !c.mandatory)
        .map((c) => {
          const row = promptBySlug.get(c.slug);
          const ready =
            c.enabled &&
            c.published &&
            Boolean(c.routingDescription.trim()) &&
            Boolean(row && row.is_active !== false && row.prompt_body.trim());
          return {
            asset: `${c.label} (${c.slug})`,
            category: 'Specialist Cartridge',
            status: (ready
              ? 'dynamic_jev_selected'
              : row && row.prompt_body.trim()
              ? 'available'
              : 'bypassed_or_disabled') as
              | 'available'
              | 'configured'
              | 'enabled'
              | 'dynamic_jev_selected'
              | 'bypassed_or_disabled',
            details: ready
              ? 'Eligible for dynamic Jev selection'
              : !c.enabled
              ? 'Disabled in catalogue'
              : !c.published
              ? 'Draft (unpublished)'
              : !row || !row.prompt_body.trim()
              ? 'Missing or empty DB prompt'
              : 'Missing routing description',
          };
        }),
      {
        asset: 'Core Constitution Add-on',
        category: 'Optional Governance',
        status: toggles.enable_core_constitution_addon ? 'enabled' : 'bypassed_or_disabled',
        details: toggles.enable_core_constitution_addon ? 'Injected beneath integrity floor' : 'Off by default',
      },
      {
        asset: 'Tier-1 Adjudication Laws',
        category: 'Optional Governance',
        status: toggles.enable_tier1_laws ? 'enabled' : 'bypassed_or_disabled',
        details: toggles.enable_tier1_laws ? 'Injected from Engine Prompts' : 'Off by default',
      },
      {
        asset: 'Anti-Cliché Rules',
        category: 'Optional Governance',
        status: toggles.enable_anti_cliche_rules ? 'enabled' : 'bypassed_or_disabled',
        details: toggles.enable_anti_cliche_rules ? 'Injected from Engine Prompts' : 'Off by default',
      },
      {
        asset: 'Turn Verification Modifier',
        category: 'Optional Governance',
        status: toggles.enable_turn_modifier ? 'enabled' : 'bypassed_or_disabled',
        details: toggles.enable_turn_modifier ? 'Transient system instruction' : 'Off by default',
      },
      {
        asset: 'Intent / Fluency / Legacy Format Contracts',
        category: 'Optional Presentation',
        status:
          toggles.enable_intent_contracts ||
          toggles.enable_fluency_instructions ||
          toggles.enable_legacy_format_contracts
            ? 'enabled'
            : 'bypassed_or_disabled',
        details: `intent=${toggles.enable_intent_contracts}, fluency=${toggles.enable_fluency_instructions}, legacyFormat=${toggles.enable_legacy_format_contracts}`,
      },
      {
        asset: 'Legacy Playbooks, Formula Cartridges & Priority Rules',
        category: 'Legacy Analytical',
        status: 'bypassed_or_disabled',
        details: 'Never injected as legacy chart_json slices in Adaptive CI',
      }
    );
  } else if (guideMeta.pillar === 'council') {
    if (isWesternManifestGuide) {
      const hasCustomWesternConst = Boolean(
        engineOverrides.western_core_council_constitution?.trim()
      );
      const westernConstText =
        engineOverrides.western_core_council_constitution?.trim() ||
        WESTERN_CORE_COUNCIL_CONSTITUTION;
      promptStack.push(
        makeStackItem(
          1,
          'Western Council Constitution (Anti-Extraction & Tropical Grounding)',
          hasCustomWesternConst ? 'Database' : 'Code Default',
          hasCustomWesternConst
            ? 'platform_settings.engine_prompt_overrides.western_core_council_constitution'
            : 'enginePromptDefaults.ts',
          'Active',
          westernConstText
        )
      );
    } else {
      const hasCustomConst = Boolean(engineOverrides.core_council_constitution?.trim());
      const constText =
        engineOverrides.core_council_constitution?.trim() || DEFAULT_CORE_COUNCIL_CONSTITUTION;
      promptStack.push(
        makeStackItem(
          1,
          'Core Council Constitution (Anti-Extraction & Grounding)',
          hasCustomConst ? 'Database' : 'Code Default',
          hasCustomConst
            ? 'platform_settings.engine_prompt_overrides.core_council_constitution'
            : 'enginePromptDefaults.ts',
          'Active',
          constText
        )
      );
    }

    const expertBody = systemPromptRow?.prompt_body || seedPrompt?.prompt_body || '';
    const isExpertModifiedFromSeed =
      Boolean(systemPromptRow && seedPrompt && systemPromptRow.prompt_body.trim() !== seedPrompt.prompt_body.trim());
    promptStack.push(
      makeStackItem(
        2,
        `Guide Expert Prompt (${guideMeta.displayName})`,
        systemPromptRow ? 'Database' : 'Code Default',
        systemPromptRow ? `system_prompts[slug="${guideSlug}"]` : 'promptDefaults.ts',
        systemPromptRow?.is_active === false ? 'Disabled' : 'Active',
        expertBody + (isExpertModifiedFromSeed ? '' : '')
      )
    );

    if (isWesternManifestGuide) {
      const hasWesternLaws = Boolean(engineOverrides.western_tier1_reasoning_laws?.trim());
      promptStack.push(
        makeStackItem(
          3,
          'Western Tier-1 Adjudication Laws & Truth Gate',
          hasWesternLaws ? 'Database' : 'Code Default',
          hasWesternLaws
            ? 'platform_settings.engine_prompt_overrides.western_tier1_reasoning_laws'
            : 'enginePromptDefaults.ts',
          'Active',
          engineOverrides.western_tier1_reasoning_laws?.trim() || WESTERN_TIER1_REASONING_LAWS
        )
      );

      const hasWesternAntiCliche = Boolean(engineOverrides.western_anti_cliche_rules?.trim());
      promptStack.push(
        makeStackItem(
          4,
          'Western Voice & Anti-Cliché Guardrails',
          hasWesternAntiCliche ? 'Database' : 'Code Default',
          hasWesternAntiCliche
            ? 'platform_settings.engine_prompt_overrides.western_anti_cliche_rules'
            : 'enginePromptDefaults.ts',
          'Active',
          engineOverrides.western_anti_cliche_rules?.trim() || WESTERN_ANTI_CLICHE_RULES
        )
      );

      const formatKey = (chatbotCfg.default_output === 'short' ? 'short' : 'detailed') as keyof typeof WESTERN_FORMAT_CONTRACTS;
      const hasWesternFormat = Boolean(engineOverrides.western_format_contracts?.[formatKey]?.trim());
      promptStack.push(
        makeStackItem(
          5,
          `Western Format Contract (${chatbotCfg.default_output})`,
          hasWesternFormat ? 'Database' : 'Code Default',
          hasWesternFormat
            ? 'platform_settings.engine_prompt_overrides.western_format_contracts'
            : 'enginePromptDefaults.ts',
          'Active',
          engineOverrides.western_format_contracts?.[formatKey]?.trim() ||
            WESTERN_FORMAT_CONTRACTS[formatKey] ||
            WESTERN_FORMAT_CONTRACTS.detailed
        )
      );
    } else if (isVedicManifestGuide) {
      const hasLawsOverride = Boolean(engineOverrides.vedic_tier1_reasoning_laws?.trim());
      promptStack.push(
        makeStackItem(
          3,
          'Tier-1 Adjudication Laws & Truth Gate',
          hasLawsOverride ? 'Database' : 'Code Default',
          hasLawsOverride ? 'platform_settings.engine_prompt_overrides.vedic_tier1_reasoning_laws' : 'enginePromptDefaults.ts',
          'Active',
          engineOverrides.vedic_tier1_reasoning_laws?.trim() || DEFAULT_VEDIC_TIER1_REASONING_LAWS
        )
      );

      const hasAntiCliche = Boolean(engineOverrides.vedic_anti_cliche_rules?.trim());
      promptStack.push(
        makeStackItem(
          4,
          'Voice & Anti-Cliché Guardrails',
          hasAntiCliche ? 'Database' : 'Code Default',
          hasAntiCliche ? 'platform_settings.engine_prompt_overrides.vedic_anti_cliche_rules' : 'enginePromptDefaults.ts',
          'Active',
          engineOverrides.vedic_anti_cliche_rules?.trim() || DEFAULT_VEDIC_ANTI_CLICHE_RULES
        )
      );

      const hasFormatCustom = Boolean(engineOverrides.format_contracts?.detailed?.trim());
      promptStack.push(
        makeStackItem(
          5,
          `Format Contract (${chatbotCfg.default_output})`,
          hasFormatCustom ? 'Database' : defaultOutputRow ? 'Database' : 'Code Default',
          hasFormatCustom
            ? 'platform_settings.engine_prompt_overrides.format_contracts'
            : `system_prompts[slug="${chatbotCfg.default_output}"]`,
          'Active',
          engineOverrides.format_contracts?.detailed?.trim() ||
            defaultOutputRow?.prompt_body ||
            DEFAULT_FORMAT_CONTRACTS.detailed
        )
      );
    } else {
      promptStack.push(
        makeStackItem(
          3,
          `Default Output Style (${chatbotCfg.default_output})`,
          defaultOutputRow ? 'Database' : 'Code Default',
          defaultOutputRow ? `system_prompts[slug="${chatbotCfg.default_output}"]` : 'promptDefaults.ts',
          defaultOutputRow?.is_active === false ? 'Disabled' : 'Active',
          defaultOutputRow?.prompt_body || DEFAULT_FORMAT_CONTRACTS.detailed
        )
      );
    }

    promptStack.push(
      makeStackItem(
        promptStack.length + 1,
        `Default Language Directive (${chatbotCfg.default_language})`,
        defaultLanguageRow ? 'Database' : 'Code Default',
        defaultLanguageRow ? `system_prompts[slug="${chatbotCfg.default_language}"]` : 'promptDefaults.ts',
        defaultLanguageRow?.is_active === false ? 'Disabled' : 'Active',
        defaultLanguageRow?.prompt_body || `LANGUAGE: ${chatbotCfg.default_language}`
      )
    );
  } else if (guideMeta.pillar === 'companion') {
    const hasConst = Boolean(engineOverrides.companion_constitution?.trim());
    promptStack.push(
      makeStackItem(
        1,
        'Companion Safety & Tone Constitution',
        hasConst ? 'Database' : 'Code Default',
        hasConst ? 'platform_settings.engine_prompt_overrides.companion_constitution' : 'enginePromptDefaults.ts',
        'Active',
        engineOverrides.companion_constitution?.trim() || DEFAULT_COMPANION_CONSTITUTION
      )
    );
    const hasRealism = Boolean(engineOverrides.companion_realism_baseline?.trim());
    promptStack.push(
      makeStackItem(
        2,
        'Companion Anti-AI Realism Baseline',
        hasRealism ? 'Database' : 'Code Default',
        hasRealism ? 'platform_settings.engine_prompt_overrides.companion_realism_baseline' : 'enginePromptDefaults.ts',
        'Active',
        engineOverrides.companion_realism_baseline?.trim() || DEFAULT_COMPANION_REALISM_BASELINE
      )
    );
    const hasChartPresence = Boolean(engineOverrides.companion_chart_presence_prompt?.trim());
    promptStack.push(
      makeStackItem(
        3,
        'Companion Chart Adaptability & Full Context Directive',
        hasChartPresence ? 'Database' : 'Code Default',
        hasChartPresence
          ? 'platform_settings.engine_prompt_overrides.companion_chart_presence_prompt'
          : 'enginePromptDefaults.ts',
        'Active',
        engineOverrides.companion_chart_presence_prompt?.trim() || DEFAULT_COMPANION_CHART_PRESENCE_PROMPT
      )
    );
    const hasMatcher = Boolean(engineOverrides.companion_matcher_instructions?.trim());
    promptStack.push(
      makeStackItem(
        4,
        'Companion 4-Persona Matcher Rules',
        hasMatcher ? 'Database' : 'Code Default',
        hasMatcher ? 'platform_settings.engine_prompt_overrides.companion_matcher_instructions' : 'enginePromptDefaults.ts',
        'Active',
        engineOverrides.companion_matcher_instructions?.trim() || DEFAULT_COMPANION_MATCHER_INSTRUCTIONS
      )
    );
  } else {
    const hasClarity = Boolean(engineOverrides.clarity_helper_system_prompt?.trim());
    promptStack.push(
      makeStackItem(
        1,
        'Clarity Sidekick Core Prompt',
        hasClarity ? 'Database' : 'Code Default',
        hasClarity ? 'platform_settings.engine_prompt_overrides.clarity_helper_system_prompt' : 'enginePromptDefaults.ts',
        'Active',
        engineOverrides.clarity_helper_system_prompt?.trim() || DEFAULT_CLARITY_HELPER_SYSTEM_PROMPT
      )
    );
  }

  // Per-guide Modular Conversational Rules Stack (always highest behavioral precedence outside Adaptive CI lean default)
  if (isAdaptiveCiManifest) {
    promptStack.push(
      makeStackItem(
        promptStack.length + 1,
        `Per-Guide Modular Rules Stack (${guideCfg.modular_rules.filter((r) => r.enabled).length}/${guideCfg.modular_rules.length} enabled · toggle=${adaptiveCfgManifest.toggles.enable_modular_rules ? 'ON' : 'OFF'})`,
        guideCfg.has_custom_modular_rules ? 'Database' : 'Code Default',
        guideCfg.has_custom_modular_rules
          ? `platform_settings.per_guide_chatbot_config.${guideSlug}.modular_rules`
          : 'adaptive_ci_config.toggles.enable_modular_rules',
        adaptiveCfgManifest.toggles.enable_modular_rules && guideCfg.combined_rules_text
          ? 'Active'
          : 'Disabled',
        adaptiveCfgManifest.toggles.enable_modular_rules
          ? guideCfg.combined_rules_text || '(Enabled, but no active modular rules)'
          : '(Bypassed because enable_modular_rules is OFF in Adaptive CI)'
      )
    );
  } else {
    promptStack.push(
      makeStackItem(
        promptStack.length + 1,
        `Per-Guide Modular Rules Stack (${guideCfg.modular_rules.filter((r) => r.enabled).length}/${guideCfg.modular_rules.length} active)`,
        guideCfg.has_custom_modular_rules ? 'Database' : 'Code Default',
        guideCfg.has_custom_modular_rules
          ? `platform_settings.per_guide_chatbot_config.${guideSlug}.modular_rules`
          : 'platform_settings.chatbot_config.conversational_rules / Code Default',
        guideCfg.combined_rules_text ? 'Active' : 'Disabled',
        guideCfg.combined_rules_text || '(No active rules enabled for this guide)'
      )
    );
  }

  // Override Warnings
  const overrideWarnings: Array<{ severity: 'warn' | 'info'; message: string }> = [];
  if (!runtime.apiKey) {
    overrideWarnings.push({
      severity: 'warn',
      message: 'No OpenRouter API key is configured in AI Settings or environment variables. Live chat requests will fail until set.',
    });
  }
  if (systemPromptRow && systemPromptRow.is_active === false) {
    overrideWarnings.push({
      severity: 'warn',
      message: `${guideMeta.displayName} is currently marked Hidden/Inactive in system_prompts and may not appear in public dropdowns.`,
    });
  }
  const rulesLower = guideCfg.combined_rules_text.toLowerCase();
  if (
    isAstroPipelineManifestGuide &&
    (rulesLower.includes('no table') ||
      rulesLower.includes('never use table') ||
      rulesLower.includes('no heading') ||
      rulesLower.includes('never use markdown heading'))
  ) {
    overrideWarnings.push({
      severity: 'warn',
      message:
        'Modular rule conflict detected: active modular rules instruct against headings or tables while Detailed Observatory Format instructs ## cards & evidence tables.',
    });
  }
  if (!guideCfg.suggestions.enabled) {
    overrideWarnings.push({
      severity: 'info',
      message: `Suggestions are disabled for ${guideMeta.displayName} (Stage 4 LLM suggestion calls and UI suggestion cards are skipped).`,
    });
  }
  if (guideModelOverride && guideModelOverride !== runtime.consultationModel) {
    overrideWarnings.push({
      severity: 'info',
      message: `Guide uses custom model override "${guideModelOverride}" instead of global consultation model "${runtime.consultationModel}".`,
    });
  }

  const recipeSlugsSet = new Set<string>();
  for (const r of activeModeRecipes) {
    for (const st of r.steps_json || []) {
      if (st.enabled && st.prompt_slug) recipeSlugsSet.add(st.prompt_slug);
    }
  }
  const unboundModifiers = promptRows.filter(
    (r) => r.is_active && (r.category === 'modifier' || r.category === 'tone') && !recipeSlugsSet.has(r.slug)
  );
  if (unboundModifiers.length > 0 && guideMeta.pillar === 'council') {
    overrideWarnings.push({
      severity: 'info',
      message: `${unboundModifiers.length} active modifier/tone prompt(s) in Prompt Library (${unboundModifiers
        .slice(0, 3)
        .map((m) => m.slug)
        .join(', ')}${unboundModifiers.length > 3 ? '…' : ''}) are not bound to any active mode recipe.`,
    });
  }

  const cartridgesList = Object.values(cartridgesMap);
  const priorityRulesList = Object.values(priorityRulesMap);

  const databaseTables = [
    {
      table: 'system_prompts',
      purpose: 'Guides, modes, outputs, languages, formula cartridges, priority rules & library blocks',
      count: promptRows.length,
      details: `${cartridgesList.filter((c) => c.is_active).length}/${cartridgesList.length} active cartridges · ${
        priorityRulesList.filter((p) => p.is_active).length
      }/${priorityRulesList.length} active priority rules`,
    },
    {
      table: 'prompt_recipes',
      purpose: 'Composable prompt pipelines bound to focus modes & reports',
      count: activeModeRecipes.length,
      details: `${recipes.length} total recipes configured`,
    },
    {
      table: 'platform_settings',
      purpose: 'Global defaults, per_guide_chatbot_config, engine_prompt_overrides & playbook_overrides',
      count: Object.keys(pbOverrides).length,
      details: `${guideCfg.modular_rules.filter((r) => r.enabled).length} enabled modular rules for ${guideSlug} · ${
        Object.keys(pbOverrides).length
      } customized canonical playbooks`,
    },
    {
      table: 'daily_transits',
      purpose: 'Shared platform Gochar planetary ephemeris feed (1 fetch/day)',
      count: dailyTransitsCountRes.count ?? 0,
      details: 'Cached transit rows available for live readings',
    },
    {
      table: 'profiles',
      purpose: 'Activated member birth charts, life context & memory summaries',
      count: profilesCountRes.count ?? 0,
      details: 'Chart context sliced dynamically by Stage 2 Slicer',
    },
    {
      table: 'conversations & messages',
      purpose: 'Encrypted conversation threads, turns & cached Stage 4 suggestion JSON',
      count: conversationsCountRes.count ?? 0,
      details: `${messagesCountRes.count ?? 0} total messages stored`,
    },
    {
      table: 'chatbot_pipeline_logs',
      purpose: 'Opt-in Stage 1–4 diagnostics and latency telemetry',
      count: pipelineLogsCountRes.count ?? 0,
      details: runtime.pipelineLoggingEnabled ? 'Diagnostics logging ON' : 'Diagnostics logging OFF',
    },
  ];

  if (isAdaptiveCiManifest) {
    const promptBySlug = new Map(promptRows.map((r) => [r.slug, r]));
    if (!adaptiveCfgManifest.master_prompt_slug.trim() || !promptBySlug.get(adaptiveCfgManifest.master_prompt_slug.trim())?.prompt_body?.trim()) {
      overrideWarnings.push({
        severity: 'warn',
        message: 'Adaptive CI Master Prompt is missing or empty. Consultations will block safely at 0 credits until configured.',
      });
    }
    if (!adaptiveCfgManifest.general_cartridge_slug.trim() || !promptBySlug.get(adaptiveCfgManifest.general_cartridge_slug.trim())?.prompt_body?.trim()) {
      overrideWarnings.push({
        severity: 'warn',
        message: 'Adaptive CI General Master Cartridge is missing or empty. Consultations will block safely at 0 credits until configured.',
      });
    }
    if (!effectiveAdaptiveOutputSlug || !promptBySlug.get(effectiveAdaptiveOutputSlug)?.prompt_body?.trim()) {
      overrideWarnings.push({
        severity: 'warn',
        message: 'Adaptive CI Output Format prompt is missing or empty. Assign a global default or per-guide Output Format before live use.',
      });
    }
    if (
      adaptiveCfgManifest.toggles.enable_legacy_priority_rules ||
      adaptiveCfgManifest.toggles.enable_legacy_formula_cartridges ||
      adaptiveCfgManifest.toggles.enable_canonical_playbooks
    ) {
      overrideWarnings.push({
        severity: 'info',
        message:
          'One or more Legacy Analytical Asset toggles are enabled, but Adaptive CI never invokes legacy chart_json slicing or trigger flags.',
      });
    }
  } else if (isDirectCiManifest) {
    overrideWarnings.push({
      severity: 'info',
      message:
        'Vedic execution mode is Direct CI (baseline control). Master Prompt + Migration 044 Markdown are active; legacy O01–O12 is bypassed.',
    });
  }

  res.json({
    guide: guideSlug,
    guideMeta,
    executionMode: activeVedicExecutionMode,
    adaptiveCiAssetStatus,
    resolvedModels: {
      consultationModel: runtime.consultationModel,
      utilityModel: effectiveUtilityModel,
      jevModel: isAdaptiveCiManifest
        ? adaptiveCfgManifest.jev_model?.trim() || jevModel
        : jevModel,
      guideModelOverride,
      effectiveModel: effectiveConsultationModel,
    },
    runtimeFiles,
    promptStack,
    overrideWarnings,
    databaseTables,
  });
});

// 8b. Suggestions (Followup & Deeper analysis) Dynamic Rules Control
router.get('/settings/suggestions', async (_req: AuthenticatedRequest, res) => {
  const config = await getSuggestionsConfig();
  res.json({
    config,
    defaults: {
      ...DEFAULT_SUGGESTIONS_CONFIG,
      followups_rules: DEFAULT_FOLLOWUPS_RULES,
      deeper_analysis_rules: DEFAULT_DEEPER_ANALYSIS_RULES,
    },
  });
});

router.put('/settings/suggestions', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const current = await getSuggestionsConfig();
  const body = req.body || {};

  const nextConfig = {
    followups_enabled:
      typeof body.followups_enabled === 'boolean'
        ? body.followups_enabled
        : current.followups_enabled,
    deeper_analysis_enabled:
      typeof body.deeper_analysis_enabled === 'boolean'
        ? body.deeper_analysis_enabled
        : current.deeper_analysis_enabled,
    default_expanded:
      typeof body.default_expanded === 'boolean'
        ? body.default_expanded
        : current.default_expanded,
    max_followups:
      typeof body.max_followups === 'number' && body.max_followups >= 1
        ? Math.min(10, Math.round(body.max_followups))
        : current.max_followups,
    max_deeper_analysis:
      typeof body.max_deeper_analysis === 'number' && body.max_deeper_analysis >= 1
        ? Math.min(6, Math.round(body.max_deeper_analysis))
        : current.max_deeper_analysis,
    followups_rules:
      typeof body.followups_rules === 'string' && body.followups_rules.trim()
        ? body.followups_rules.trim().slice(0, 4000)
        : current.followups_rules,
    deeper_analysis_rules:
      typeof body.deeper_analysis_rules === 'string' && body.deeper_analysis_rules.trim()
        ? body.deeper_analysis_rules.trim().slice(0, 5000)
        : current.deeper_analysis_rules,
  };

  const saved = await savePlatformSetting('suggestions_config', nextConfig, req.appUser.id);
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to save suggestions settings.' });
    return;
  }

  res.json({ saved: true, config: nextConfig });
});

// 9. Pricing & Plans Management
router.get('/settings/pricing', async (_req: AuthenticatedRequest, res) => {
  const pricing = await getPricingConfig();
  res.json({ pricing });
});

router.put('/settings/pricing', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const current = await getPricingConfig();
  const body = req.body || {};

  // Validate credit packs if provided
  if (Array.isArray(body.credit_packs) && body.credit_packs.length > 0) {
    const seenSlugs = new Set<string>();
    for (let i = 0; i < body.credit_packs.length; i++) {
      const p = (body.credit_packs[i] || {}) as Record<string, unknown>;
      const slug = String(p.slug || '').trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_');
      if (!slug) {
        res.status(400).json({ error: `Credit pack #${i + 1} is missing a valid slug.` });
        return;
      }
      if (seenSlugs.has(slug)) {
        res.status(400).json({ error: `Duplicate credit pack slug: "${slug}".` });
        return;
      }
      seenSlugs.add(slug);
      const credits = Number(p.credits);
      const prices = (p.prices || {}) as Record<string, unknown>;
      const usdPrice = Number(prices.USD);
      if (p.is_active !== false) {
        if (!Number.isFinite(credits) || credits <= 0) {
          res.status(400).json({ error: `Active credit pack "${slug}" must grant more than 0 credits.` });
          return;
        }
        if (!Number.isFinite(usdPrice) || usdPrice < 2) {
          res.status(400).json({ error: `Active credit pack "${slug}" must have a USD price of at least $2.00 (Dodo PWYW floor).` });
          return;
        }
      }
    }
  }

  const nextMinTopupUsd =
    typeof body.min_topup_usd === 'number' && Number.isFinite(body.min_topup_usd)
      ? Math.max(2, Math.round(body.min_topup_usd * 100) / 100)
      : current.min_topup_usd;

  const nextPricing = {
    subscriptions_enabled:
      typeof body.subscriptions_enabled === 'boolean'
        ? body.subscriptions_enabled
        : current.subscriptions_enabled,
    dodo_enabled:
      typeof body.dodo_enabled === 'boolean'
        ? body.dodo_enabled
        : current.dodo_enabled,
    dodo_credits_product_id:
      body.dodo_credits_product_id === null || body.dodo_credits_product_id === ''
        ? undefined
        : typeof body.dodo_credits_product_id === 'string' && body.dodo_credits_product_id.trim()
        ? body.dodo_credits_product_id.trim()
        : current.dodo_credits_product_id,
    min_topup_usd: nextMinTopupUsd,
    signup_welcome_credits:
      typeof body.signup_welcome_credits === 'number' && body.signup_welcome_credits >= 0
        ? Math.round(body.signup_welcome_credits)
        : current.signup_welcome_credits,
    referral_reward_credits:
      typeof body.referral_reward_credits === 'number' && body.referral_reward_credits >= 0
        ? Math.round(body.referral_reward_credits)
        : current.referral_reward_credits,
    min_credits_to_chat:
      typeof body.min_credits_to_chat === 'number' && body.min_credits_to_chat >= 0
        ? Math.round(body.min_credits_to_chat)
        : current.min_credits_to_chat,
    custom_single_chart_credits:
      typeof body.custom_single_chart_credits === 'number' &&
      Number.isFinite(body.custom_single_chart_credits) &&
      body.custom_single_chart_credits > 0
        ? Math.round(body.custom_single_chart_credits)
        : current.custom_single_chart_credits,
    custom_dual_chart_credits:
      typeof body.custom_dual_chart_credits === 'number' &&
      Number.isFinite(body.custom_dual_chart_credits) &&
      body.custom_dual_chart_credits > 0
        ? Math.round(body.custom_dual_chart_credits)
        : current.custom_dual_chart_credits,
    chart_activation_credits:
      typeof body.chart_activation_credits === 'number' &&
      Number.isFinite(body.chart_activation_credits) &&
      body.chart_activation_credits >= 0
        ? Math.round(body.chart_activation_credits)
        : current.chart_activation_credits,
    chart_intelligence_paywall_enabled:
      typeof body.chart_intelligence_paywall_enabled === 'boolean'
        ? body.chart_intelligence_paywall_enabled
        : current.chart_intelligence_paywall_enabled,
    chart_intelligence_unlock_credits:
      typeof body.chart_intelligence_unlock_credits === 'number' &&
      Number.isFinite(body.chart_intelligence_unlock_credits) &&
      body.chart_intelligence_unlock_credits >= 0
        ? Math.round(body.chart_intelligence_unlock_credits)
        : current.chart_intelligence_unlock_credits,
    portable_md_pack_credits:
      typeof body.portable_md_pack_credits === 'number' &&
      Number.isFinite(body.portable_md_pack_credits) &&
      body.portable_md_pack_credits >= 0
        ? Math.round(body.portable_md_pack_credits)
        : current.portable_md_pack_credits,
    portable_md_temporal_refresh_credits:
      typeof body.portable_md_temporal_refresh_credits === 'number' &&
      Number.isFinite(body.portable_md_temporal_refresh_credits) &&
      body.portable_md_temporal_refresh_credits >= 0
        ? Math.round(body.portable_md_temporal_refresh_credits)
        : current.portable_md_temporal_refresh_credits,
    almanac_credit_cost:
      typeof body.almanac_credit_cost === 'number' &&
      Number.isFinite(body.almanac_credit_cost) &&
      body.almanac_credit_cost >= 0
        ? Math.round(body.almanac_credit_cost)
        : current.almanac_credit_cost,
    max_profiles_per_account:
      typeof body.max_profiles_per_account === 'number' &&
      Number.isFinite(body.max_profiles_per_account) &&
      body.max_profiles_per_account >= 1
        ? Math.round(body.max_profiles_per_account)
        : current.max_profiles_per_account,
    cross_account_duplicate_chart_block_enabled:
      typeof body.cross_account_duplicate_chart_block_enabled === 'boolean'
        ? body.cross_account_duplicate_chart_block_enabled
        : current.cross_account_duplicate_chart_block_enabled,
    chat_billing: normalizeChatBillingWeights(
      body.chat_billing,
      current.chat_billing
    ),
    credit_packs: Array.isArray(body.credit_packs) && body.credit_packs.length > 0
      ? body.credit_packs.map((p: Record<string, unknown>, idx: number) => {
          const prices = (p.prices || {}) as Record<string, unknown>;
          return {
            slug: String(p.slug || `pack_${idx + 1}`).trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_'),
            name: String(p.name || 'Credit Pack').trim(),
            subtitle: String(p.subtitle || '').trim(),
            credits: Math.max(0, Math.round(Number(p.credits) || 0)),
            highlight: typeof p.highlight === 'string' && p.highlight.trim() ? p.highlight.trim() : undefined,
            dodo_product_id:
              typeof p.dodo_product_id === 'string' && p.dodo_product_id.trim()
                ? p.dodo_product_id.trim()
                : undefined,
            is_active: p.is_active !== false,
            prices: {
              INR: Math.max(0, Number(prices.INR) || 0),
              USD: Math.max(0, Number(prices.USD) || 0),
              AED: Math.max(0, Number(prices.AED) || 0),
              EUR: Math.max(0, Number(prices.EUR) || 0),
            },
          };
        })
      : current.credit_packs,
    membership_tiers: Array.isArray(body.membership_tiers) && body.membership_tiers.length > 0
      ? body.membership_tiers.map((t: Record<string, unknown>) => {
          const prices = (t.prices || {}) as Record<string, unknown>;
          const slug =
            t.slug === 'pro' || t.slug === 'guru' ? t.slug : ('personal' as const);
          return {
            slug,
            name: String(t.name || slug).trim(),
            profileLimit: Math.max(1, Math.round(Number(t.profileLimit) || DEFAULT_MAX_PROFILES_PER_ACCOUNT)),
            activationCostCredits: Math.max(
              0,
              Math.round(
                t.activationCostCredits === undefined || t.activationCostCredits === null
                  ? DEFAULT_CHART_ACTIVATION_CREDITS
                  : Number(t.activationCostCredits) || 0
              )
            ),
            includedMonthlyCredits: Math.max(0, Math.round(Number(t.includedMonthlyCredits) || 0)),
            dodo_product_id:
              typeof t.dodo_product_id === 'string' && t.dodo_product_id.trim()
                ? t.dodo_product_id.trim()
                : undefined,
            prices: {
              INR: Math.max(0, Number(prices.INR) || 0),
              USD: Math.max(0, Number(prices.USD) || 0),
              AED: Math.max(0, Number(prices.AED) || 0),
              EUR: Math.max(0, Number(prices.EUR) || 0),
            },
            features: Array.isArray(t.features)
              ? t.features.map((f) => String(f).trim()).filter(Boolean)
              : [],
          };
        })
      : current.membership_tiers,
  };

  const saved = await savePlatformSetting('pricing_config', nextPricing, req.appUser.id);
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to save pricing configuration.' });
    return;
  }

  res.json({ saved: true, pricing: nextPricing });
});

// 9b. Compact Cost vs. Revenue / Margin Snapshot (last 30 days, excludes test orders from commercial revenue)
router.get('/settings/margin-snapshot', async (req: AuthenticatedRequest, res) => {
  const daysRaw = Number(req.query.days ?? 30);
  const days = Number.isFinite(daysRaw) ? Math.max(1, Math.min(365, Math.round(daysRaw))) : 30;
  const sinceIso = new Date(Date.now() - days * 86400 * 1000).toISOString();

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.json({
      configured: false,
      days,
      sinceIso,
      reason: 'Supabase backend is not configured in this environment.',
      chat: null,
      reports: null,
    });
    return;
  }

  // Reports snapshot (strictly excluding is_test_order from commercial revenue)
  let reportsMigrated = true;
  let reportRows: Array<Record<string, unknown>> = [];
  const repRes = await supabaseAdmin
    .from('report_orders')
    .select('id, status, credits_charged, generation_cost_usd, is_test_order, created_at')
    .gte('created_at', sinceIso)
    .order('created_at', { ascending: false })
    .limit(500);

  if (repRes.error) {
    reportsMigrated = false;
    const fallbackRepRes = await supabaseAdmin
      .from('report_orders')
      .select('id, status, credits_charged, generation_cost_usd, created_at')
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: false })
      .limit(500);
    if (!fallbackRepRes.error && Array.isArray(fallbackRepRes.data)) {
      reportRows = fallbackRepRes.data as Array<Record<string, unknown>>;
    }
  } else if (Array.isArray(repRes.data)) {
    reportRows = repRes.data as Array<Record<string, unknown>>;
  }

  let commercialReportCount = 0;
  let commercialReportRevenueUnits = 0;
  let commercialReportApiCostUsd = 0;
  let commercialReportCostedCount = 0;
  let testReportCount = 0;
  let testReportApiCostUsd = 0;

  for (const row of reportRows) {
    const status = String(row.status || '').toLowerCase();
    const isTest = Boolean(row.is_test_order);
    const cost =
      row.generation_cost_usd !== null &&
      row.generation_cost_usd !== undefined &&
      Number.isFinite(Number(row.generation_cost_usd))
        ? Number(row.generation_cost_usd)
        : null;
    if (isTest) {
      testReportCount += 1;
      if (cost !== null) testReportApiCostUsd += cost;
      continue;
    }
    if (status === 'failed' || status === 'cancelled' || status === 'refunded') continue;
    commercialReportCount += 1;
    commercialReportRevenueUnits += Math.max(0, Number(row.credits_charged) || 0);
    if (cost !== null) {
      commercialReportApiCostUsd += cost;
      commercialReportCostedCount += 1;
    }
  }

  // Chat turns snapshot (graceful fallback if actual_cost_usd migration is not yet applied)
  let chatCostColumnsMigrated = true;
  let msgRows: Array<Record<string, unknown>> = [];
  const msgRes = await supabaseAdmin
    .from('messages')
    .select('credits_charged, actual_cost_usd, estimated_cost_usd, tokens_in, tokens_out, created_at')
    .eq('role', 'assistant')
    .gte('created_at', sinceIso)
    .order('created_at', { ascending: false })
    .limit(1000);

  if (msgRes.error) {
    chatCostColumnsMigrated = false;
    const fallbackMsgRes = await supabaseAdmin
      .from('messages')
      .select('credits_charged, tokens_in, tokens_out, created_at')
      .eq('role', 'assistant')
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: false })
      .limit(1000);
    if (!fallbackMsgRes.error && Array.isArray(fallbackMsgRes.data)) {
      msgRows = fallbackMsgRes.data as Array<Record<string, unknown>>;
    }
  } else if (Array.isArray(msgRes.data)) {
    msgRows = msgRes.data as Array<Record<string, unknown>>;
  }

  let chatTurnCount = 0;
  let chatChargedUnits = 0;
  let chatReportedCostCount = 0;
  let chatReportedCostUsd = 0;
  let chatEstimatedCostCount = 0;
  let chatEstimatedCostUsd = 0;
  let chatTokensIn = 0;
  let chatTokensOut = 0;

  for (const row of msgRows) {
    chatTurnCount += 1;
    chatChargedUnits += Math.max(0, Number(row.credits_charged) || 0);
    chatTokensIn += Math.max(0, Number(row.tokens_in) || 0);
    chatTokensOut += Math.max(0, Number(row.tokens_out) || 0);
    const actual =
      row.actual_cost_usd !== null &&
      row.actual_cost_usd !== undefined &&
      Number.isFinite(Number(row.actual_cost_usd))
        ? Number(row.actual_cost_usd)
        : null;
    const estimated =
      row.estimated_cost_usd !== null &&
      row.estimated_cost_usd !== undefined &&
      Number.isFinite(Number(row.estimated_cost_usd))
        ? Number(row.estimated_cost_usd)
        : null;
    if (actual !== null) {
      chatReportedCostCount += 1;
      chatReportedCostUsd += actual;
    } else if (estimated !== null) {
      chatEstimatedCostCount += 1;
      chatEstimatedCostUsd += estimated;
    }
  }

  const chatRevenueUsd = unitsToUsd(chatChargedUnits);
  const chatCombinedApiCostUsd = Number((chatReportedCostUsd + chatEstimatedCostUsd).toFixed(6));
  const reportRevenueUsd = unitsToUsd(commercialReportRevenueUnits);
  const reportApiCostRounded = Number(commercialReportApiCostUsd.toFixed(6));

  res.json({
    configured: true,
    days,
    sinceIso,
    chatCostColumnsMigrated,
    testOrderColumnMigrated: reportsMigrated,
    chat: {
      sampleSize: chatTurnCount,
      chargedUnits: chatChargedUnits,
      revenueUsd: chatRevenueUsd,
      reportedCostCount: chatReportedCostCount,
      reportedCostUsd: Number(chatReportedCostUsd.toFixed(6)),
      estimatedCostCount: chatEstimatedCostCount,
      estimatedCostUsd: Number(chatEstimatedCostUsd.toFixed(6)),
      combinedApiCostUsd: chatCombinedApiCostUsd,
      ratioToApiCost:
        chatCombinedApiCostUsd > 0 ? Number((chatRevenueUsd / chatCombinedApiCostUsd).toFixed(1)) : null,
      tokensIn: chatTokensIn,
      tokensOut: chatTokensOut,
    },
    reports: {
      commercialCount: commercialReportCount,
      commercialCostedCount: commercialReportCostedCount,
      commercialRevenueUnits: commercialReportRevenueUnits,
      commercialRevenueUsd: reportRevenueUsd,
      commercialApiCostUsd: reportApiCostRounded,
      ratioToApiCost:
        reportApiCostRounded > 0 ? Number((reportRevenueUsd / reportApiCostRounded).toFixed(1)) : null,
      testOrderCount: testReportCount,
      testOrderApiCostUsd: Number(testReportApiCostUsd.toFixed(6)),
    },
  });
});

// 10. Composable Prompt Recipes CRUD
router.get('/recipes', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('prompt_recipes')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) {
    if (error.code === '42P01' || String(error.message || '').toLowerCase().includes('prompt_recipes')) {
      res.json({ recipes: [], tableMissing: true });
      return;
    }
    res.status(500).json({ error: 'Failed to load prompt recipes' });
    return;
  }

  res.json({ recipes: data || [], tableMissing: false });
});

router.post('/recipes', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { slug, name, description, target_type, target_slug, steps_json, model_id, is_active } =
    req.body || {};

  if (!String(name || '').trim()) {
    res.status(400).json({ error: 'Recipe name is required.' });
    return;
  }

  const normalizedSlug = String(slug || name)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');

  const normalizedTargetType =
    target_type === 'report_pass' || target_type === 'custom' ? target_type : 'mode';

  const normalizedSteps: PromptRecipeStep[] = Array.isArray(steps_json)
    ? steps_json
        .filter((s) => s && typeof s.prompt_slug === 'string' && s.prompt_slug.trim())
        .map((s) => ({
          prompt_slug: String(s.prompt_slug).trim(),
          label: typeof s.label === 'string' && s.label.trim() ? s.label.trim() : undefined,
          inline_override:
            typeof s.inline_override === 'string' && s.inline_override.trim()
              ? s.inline_override.trim()
              : undefined,
          enabled: s.enabled !== false,
        }))
    : [];

  const { data, error } = await supabaseAdmin
    .from('prompt_recipes')
    .insert({
      slug: normalizedSlug,
      name: String(name).trim(),
      description: typeof description === 'string' && description.trim() ? description.trim() : null,
      target_type: normalizedTargetType,
      target_slug: typeof target_slug === 'string' && target_slug.trim() ? target_slug.trim() : null,
      steps_json: normalizedSteps,
      model_id: typeof model_id === 'string' && model_id.trim() ? model_id.trim() : null,
      is_active: is_active !== false,
    })
    .select('*')
    .single();

  if (error || !data) {
    const msg = error?.message || 'Could not create recipe';
    if (error?.code === '42P01' || msg.toLowerCase().includes('prompt_recipes')) {
      res.status(400).json({
        error:
          'Table public.prompt_recipes does not exist yet. Run supabase/migrations/004_admin_console_and_recipes.sql in Supabase SQL Editor first.',
      });
      return;
    }
    res.status(400).json({ error: msg });
    return;
  }

  invalidateRecipesCache();
  res.status(201).json({ recipe: data });
});

router.patch('/recipes/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { name, description, target_type, target_slug, steps_json, model_id, is_active } =
    req.body || {};

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof name === 'string' && name.trim()) updates.name = name.trim();
  if (description !== undefined) {
    updates.description =
      typeof description === 'string' && description.trim() ? description.trim() : null;
  }
  if (target_type === 'mode' || target_type === 'report_pass' || target_type === 'custom') {
    updates.target_type = target_type;
  }
  if (target_slug !== undefined) {
    updates.target_slug =
      typeof target_slug === 'string' && target_slug.trim() ? target_slug.trim() : null;
  }
  if (model_id !== undefined) {
    updates.model_id = typeof model_id === 'string' && model_id.trim() ? model_id.trim() : null;
  }
  if (typeof is_active === 'boolean') updates.is_active = is_active;
  if (Array.isArray(steps_json)) {
    updates.steps_json = steps_json
      .filter((s) => s && typeof s.prompt_slug === 'string' && s.prompt_slug.trim())
      .map((s) => ({
        prompt_slug: String(s.prompt_slug).trim(),
        label: typeof s.label === 'string' && s.label.trim() ? s.label.trim() : undefined,
        inline_override:
          typeof s.inline_override === 'string' && s.inline_override.trim()
            ? s.inline_override.trim()
            : undefined,
        enabled: s.enabled !== false,
      }));
  }

  const { data, error } = await supabaseAdmin
    .from('prompt_recipes')
    .update(updates)
    .eq('id', req.params.id)
    .select('*')
    .single();

  if (error || !data) {
    res.status(400).json({ error: error?.message || 'Failed to update prompt recipe' });
    return;
  }

  invalidateRecipesCache();
  res.json({ recipe: data });
});

router.delete('/recipes/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { error } = await supabaseAdmin.from('prompt_recipes').delete().eq('id', req.params.id);
  if (error) {
    res.status(500).json({ error: error.message || 'Failed to delete recipe' });
    return;
  }

  invalidateRecipesCache();
  res.json({ deleted: true });
});

// 11. Support Tickets Desk
router.get('/support', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  let query = supabaseAdmin
    .from('support_tickets')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (['open', 'in_progress', 'resolved'].includes(statusFilter)) {
    query = query.eq('status', statusFilter);
  }
  if (search) {
    query = query.or(
      `subject.ilike.%${search}%,from_email.ilike.%${search}%,from_name.ilike.%${search}%,message.ilike.%${search}%`
    );
  }

  const { data, error } = await query;
  if (error) {
    if (error.code === '42P01' || String(error.message || '').toLowerCase().includes('support_tickets')) {
      res.json({ tickets: [], tableMissing: true });
      return;
    }
    res.status(500).json({ error: 'Failed to load support tickets' });
    return;
  }

  const tickets = data || [];
  const userIds = Array.from(new Set(tickets.map((t) => t.user_id).filter(Boolean)));
  const userMetaMap = new Map<string, { tier: string; credits_balance: number }>();

  if (userIds.length > 0) {
    const { data: userRows } = await supabaseAdmin
      .from('users')
      .select('id, tier, credits_balance')
      .in('id', userIds);
    for (const u of userRows || []) {
      userMetaMap.set(u.id, { tier: u.tier, credits_balance: u.credits_balance });
    }
  }

  const enriched = tickets.map((t) => ({
    ...t,
    user_tier: t.user_id ? userMetaMap.get(t.user_id)?.tier || null : null,
    user_credits_balance: t.user_id ? userMetaMap.get(t.user_id)?.credits_balance ?? null : null,
  }));

  res.json({ tickets: enriched, tableMissing: false });
});

router.patch('/support/:id', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { status, priority, admin_notes } = req.body || {};
  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (status === 'open' || status === 'in_progress' || status === 'resolved') {
    updates.status = status;
  }
  if (priority === 'low' || priority === 'normal' || priority === 'high') {
    updates.priority = priority;
  }
  if (admin_notes !== undefined) {
    updates.admin_notes =
      typeof admin_notes === 'string' && admin_notes.trim() ? admin_notes.trim() : null;
  }

  const { data, error } = await supabaseAdmin
    .from('support_tickets')
    .update(updates)
    .eq('id', req.params.id)
    .select('*')
    .single();

  if (error || !data) {
    res.status(400).json({ error: error?.message || 'Failed to update support ticket' });
    return;
  }

  res.json({ ticket: data });
});

router.post('/support/:id/reply', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { replyText, markResolved } = req.body || {};
  const cleanReply = typeof replyText === 'string' ? replyText.trim() : '';
  if (!cleanReply) {
    res.status(400).json({ error: 'Reply message is required.' });
    return;
  }

  const { data: ticket } = await supabaseAdmin
    .from('support_tickets')
    .select('*')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!ticket) {
    res.status(404).json({ error: 'Support ticket not found' });
    return;
  }

  const emailRes = await sendSupportReplyEmail({
    to: ticket.from_email,
    name: ticket.from_name,
    subject: ticket.subject,
    originalMessage: ticket.message,
    replyText: cleanReply,
  });

  const { data: updated, error } = await supabaseAdmin
    .from('support_tickets')
    .update({
      admin_reply_text: cleanReply,
      replied_at: new Date().toISOString(),
      replied_by: req.appUser.id,
      status: markResolved ? 'resolved' : 'in_progress',
      updated_at: new Date().toISOString(),
    })
    .eq('id', ticket.id)
    .select('*')
    .single();

  if (error || !updated) {
    res.status(500).json({ error: 'Reply sent, but failed to update ticket status.' });
    return;
  }

  res.json({
    ticket: updated,
    emailSent: emailRes.sent,
    emailReason: emailRes.reason,
  });
});

// 12. Mini-Apps Usage, Token Economics & Governance Controls
router.get('/apps/analytics', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const rawDays = String(req.query.days || '30').trim();
  const periodDays = rawDays === '7' ? 7 : rawDays === 'all' ? 0 : 30;
  const sinceIso =
    periodDays > 0
      ? new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

  const [miniAppsCfg, runtime, adminCatalog] = await Promise.all([
    getMiniAppsConfig(),
    getResolvedOpenRouterRuntime(),
    getDynamicMiniAppsAdminCatalog(),
  ]);

  let usageTableMissing = false;
  let usageRows: Array<{
    user_id: string;
    app_slug: string;
    cache_hit: boolean;
    tokens_in: number;
    tokens_out: number;
    model_used: string | null;
    created_at: string;
  }> = [];

  try {
    let query = supabaseAdmin
      .from('app_usage_logs')
      .select('user_id, app_slug, cache_hit, tokens_in, tokens_out, model_used, created_at')
      .order('created_at', { ascending: false })
      .limit(5000);

    if (sinceIso) {
      query = query.gte('created_at', sinceIso);
    }

    const { data, error } = await query;
    if (error) {
      if (error.code === '42P01' || String(error.message || '').toLowerCase().includes('app_usage_logs')) {
        usageTableMissing = true;
      }
    } else if (Array.isArray(data)) {
      usageRows = data.map((r) => ({
        user_id: String(r.user_id || ''),
        app_slug: String(r.app_slug || ''),
        cache_hit: Boolean(r.cache_hit),
        tokens_in: Number(r.tokens_in || 0),
        tokens_out: Number(r.tokens_out || 0),
        model_used: r.model_used ? String(r.model_used) : null,
        created_at: String(r.created_at || ''),
      }));
    }
  } catch {
    usageTableMissing = true;
  }

  // Favorites counts & total cached rows
  const favoritesBySlug = new Map<string, number>();
  let totalCachedEntries = 0;

  try {
    const [favRes, cacheCountRes] = await Promise.all([
      supabaseAdmin.from('user_favorite_apps').select('app_slug').limit(5000),
      supabaseAdmin.from('app_cache').select('id', { count: 'exact', head: true }),
    ]);
    if (!favRes.error && Array.isArray(favRes.data)) {
      for (const row of favRes.data) {
        const s = String(row.app_slug || '');
        if (!s) continue;
        favoritesBySlug.set(s, (favoritesBySlug.get(s) || 0) + 1);
      }
    }
    if (!cacheCountRes.error && typeof cacheCountRes.count === 'number') {
      totalCachedEntries = cacheCountRes.count;
    }
  } catch {
    // Graceful pre-migration fallback
  }

  const inRate = miniAppsCfg.estimated_input_cost_per_million_usd;
  const outRate = miniAppsCfg.estimated_output_cost_per_million_usd;
  const calcCostUsd = (tIn: number, tOut: number) =>
    (tIn / 1_000_000) * inRate + (tOut / 1_000_000) * outRate;

  let totalRuns = 0;
  let liveRuns = 0;
  let cacheHits = 0;
  let totalTokensIn = 0;
  let totalTokensOut = 0;
  const uniqueUsersSet = new Set<string>();

  const perAppAcc = new Map<
    string,
    {
      runs: number;
      liveRuns: number;
      cacheHits: number;
      tokensIn: number;
      tokensOut: number;
      users: Set<string>;
      lastUsedAt: string | null;
    }
  >();

  const dailyAcc = new Map<
    string,
    {
      date: string;
      totalRuns: number;
      liveRuns: number;
      cacheHits: number;
      tokensIn: number;
      tokensOut: number;
    }
  >();

  const userAcc = new Map<
    string,
    {
      totalRuns: number;
      liveRuns: number;
      cacheHits: number;
      tokensIn: number;
      tokensOut: number;
      lastUsedAt: string;
    }
  >();

  for (const row of usageRows) {
    totalRuns += 1;
    if (row.cache_hit) {
      cacheHits += 1;
    } else {
      liveRuns += 1;
    }
    totalTokensIn += row.tokens_in;
    totalTokensOut += row.tokens_out;
    if (row.user_id) uniqueUsersSet.add(row.user_id);

    // Per-app accumulation
    const appEntry = perAppAcc.get(row.app_slug) || {
      runs: 0,
      liveRuns: 0,
      cacheHits: 0,
      tokensIn: 0,
      tokensOut: 0,
      users: new Set<string>(),
      lastUsedAt: null,
    };
    appEntry.runs += 1;
    if (row.cache_hit) appEntry.cacheHits += 1;
    else appEntry.liveRuns += 1;
    appEntry.tokensIn += row.tokens_in;
    appEntry.tokensOut += row.tokens_out;
    if (row.user_id) appEntry.users.add(row.user_id);
    if (!appEntry.lastUsedAt || row.created_at > appEntry.lastUsedAt) {
      appEntry.lastUsedAt = row.created_at;
    }
    perAppAcc.set(row.app_slug, appEntry);

    // Daily timeline accumulation
    const dateKey = row.created_at.slice(0, 10);
    if (dateKey) {
      const day = dailyAcc.get(dateKey) || {
        date: dateKey,
        totalRuns: 0,
        liveRuns: 0,
        cacheHits: 0,
        tokensIn: 0,
        tokensOut: 0,
      };
      day.totalRuns += 1;
      if (row.cache_hit) day.cacheHits += 1;
      else day.liveRuns += 1;
      day.tokensIn += row.tokens_in;
      day.tokensOut += row.tokens_out;
      dailyAcc.set(dateKey, day);
    }

    // Per-user accumulation
    if (row.user_id) {
      const u = userAcc.get(row.user_id) || {
        totalRuns: 0,
        liveRuns: 0,
        cacheHits: 0,
        tokensIn: 0,
        tokensOut: 0,
        lastUsedAt: row.created_at,
      };
      u.totalRuns += 1;
      if (row.cache_hit) u.cacheHits += 1;
      else u.liveRuns += 1;
      u.tokensIn += row.tokens_in;
      u.tokensOut += row.tokens_out;
      if (row.created_at > u.lastUsedAt) u.lastUsedAt = row.created_at;
      userAcc.set(row.user_id, u);
    }
  }

  // Enrich top active users with email/name/tier
  const sortedTopUserIds = Array.from(userAcc.entries())
    .sort((a, b) => b[1].totalRuns - a[1].totalRuns)
    .slice(0, 15)
    .map(([uid]) => uid);

  const userInfoMap = new Map<string, { email: string; full_name: string | null; tier: string }>();
  if (sortedTopUserIds.length > 0) {
    const { data: userRows } = await supabaseAdmin
      .from('users')
      .select('id, email, full_name, tier')
      .in('id', sortedTopUserIds);
    for (const u of userRows || []) {
      userInfoMap.set(String(u.id), {
        email: String(u.email || ''),
        full_name: u.full_name ? String(u.full_name) : null,
        tier: String(u.tier || 'personal'),
      });
    }
  }

  const topUsers = sortedTopUserIds.map((uid) => {
    const agg = userAcc.get(uid)!;
    const info = userInfoMap.get(uid);
    return {
      userId: uid,
      email: info?.email || 'Unknown user',
      fullName: info?.full_name || null,
      tier: info?.tier || 'personal',
      totalRuns: agg.totalRuns,
      liveRuns: agg.liveRuns,
      cacheHits: agg.cacheHits,
      totalTokens: agg.tokensIn + agg.tokensOut,
      estimatedCostUsd: Number(calcCostUsd(agg.tokensIn, agg.tokensOut).toFixed(4)),
      lastUsedAt: agg.lastUsedAt,
    };
  });

  const perAppRows = adminCatalog.apps.map((app) => {
    const agg = perAppAcc.get(app.slug);
    const ov = miniAppsCfg.overrides[app.slug] || {};
    const runs = agg?.runs || 0;
    const appLiveRuns = agg?.liveRuns || 0;
    const appCacheHits = agg?.cacheHits || 0;
    const tIn = agg?.tokensIn || 0;
    const tOut = agg?.tokensOut || 0;
    const costUsd = calcCostUsd(tIn, tOut);
    return {
      slug: app.slug,
      title: app.title,
      shortTitle: app.shortTitle,
      category: app.category,
      categoryLabel: app.categoryLabel,
      template: app.template,
      cacheScope: app.cacheScope,
      enabled: ov.enabled !== undefined ? ov.enabled !== false : app.isActive,
      featuredOnHome:
        typeof ov.featured_on_home === 'boolean' ? ov.featured_on_home : app.featuredOnHome,
      modelOverride: ov.model_id !== undefined ? ov.model_id : app.modelId,
      runs,
      liveRuns: appLiveRuns,
      cacheHits: appCacheHits,
      cacheHitRate: runs > 0 ? Math.round((appCacheHits / runs) * 100) : 0,
      uniqueUsers: agg ? agg.users.size : 0,
      avgTokensPerLiveRun:
        appLiveRuns > 0 ? Math.round((tIn + tOut) / appLiveRuns) : 0,
      tokensIn: tIn,
      tokensOut: tOut,
      totalTokens: tIn + tOut,
      estimatedCostUsd: Number(costUsd.toFixed(4)),
      favoritesCount: favoritesBySlug.get(app.slug) || 0,
      lastUsedAt: agg?.lastUsedAt || null,
    };
  });

  const dailySeries = Array.from(dailyAcc.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30);

  const estimatedTotalCostUsd = calcCostUsd(totalTokensIn, totalTokensOut);
  const uniqueUsersCount = uniqueUsersSet.size;
  const avgCostPerActiveUserUsd =
    uniqueUsersCount > 0 ? estimatedTotalCostUsd / uniqueUsersCount : 0;
  // 95% gross margin target => Price = Cost / (1 - 0.95) = Cost * 20
  const ninetyFiveMarginTargetPerUserUsd = avgCostPerActiveUserUsd * 20;

  res.json({
    periodDays,
    usageTableMissing,
    summary: {
      totalAppsCount: adminCatalog.apps.length,
      activeAppsCount: perAppRows.filter((r) => r.enabled).length,
      totalRuns,
      liveRuns,
      cacheHits,
      cacheHitRate: totalRuns > 0 ? Math.round((cacheHits / totalRuns) * 100) : 0,
      uniqueUsers: uniqueUsersCount,
      totalCachedEntries,
      totalTokensIn,
      totalTokensOut,
      totalTokens: totalTokensIn + totalTokensOut,
      estimatedCostUsd: Number(estimatedTotalCostUsd.toFixed(4)),
      avgCostPerActiveUserUsd: Number(avgCostPerActiveUserUsd.toFixed(4)),
      ninetyFiveMarginTargetPerUserUsd: Number(ninetyFiveMarginTargetPerUserUsd.toFixed(2)),
    },
    perApp: perAppRows,
    dailySeries,
    topUsers,
    config: miniAppsCfg,
    defaultConfig: DEFAULT_MINI_APPS_CONFIG,
    effectiveDefaultModel: miniAppsCfg.default_model_id || runtime.utilityModel,
  });
});

router.put('/apps/config', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const body = (req.body || {}) as Partial<MiniAppsGovernanceConfig>;
  const current = await getMiniAppsConfig();

  const nextOverrides: Record<string, MiniAppOverrideConfig> = {};
  if (body.overrides && typeof body.overrides === 'object' && !Array.isArray(body.overrides)) {
    for (const [slug, ov] of Object.entries(body.overrides)) {
      if (!ov || typeof ov !== 'object') continue;
      nextOverrides[slug] = {
        enabled: typeof ov.enabled === 'boolean' ? ov.enabled : undefined,
        featured_on_home:
          typeof ov.featured_on_home === 'boolean' ? ov.featured_on_home : undefined,
        model_id:
          typeof ov.model_id === 'string' && ov.model_id.trim()
            ? ov.model_id.trim()
            : null,
        icon_url:
          ov.icon_url !== undefined
            ? typeof ov.icon_url === 'string' && ov.icon_url.trim()
              ? ov.icon_url.trim()
              : null
            : current.overrides[slug]?.icon_url,
        appearance:
          ov.appearance !== undefined
            ? normalizeExperienceAppearance(ov.appearance)
            : current.overrides[slug]?.appearance,
        intelligence:
          ov.intelligence && typeof ov.intelligence === 'object' && !Array.isArray(ov.intelligence)
            ? normalizeAppIntelligenceConfig(ov.intelligence, slug)
            : current.overrides[slug]?.intelligence,
      };
    }
  } else {
    Object.assign(nextOverrides, current.overrides);
  }

  const nextConfig: MiniAppsGovernanceConfig = {
    default_model_id:
      typeof body.default_model_id === 'string' && body.default_model_id.trim()
        ? body.default_model_id.trim()
        : null,
    daily_live_runs_soft_cap:
      typeof body.daily_live_runs_soft_cap === 'number' && body.daily_live_runs_soft_cap >= 1
        ? Math.min(500, Math.round(body.daily_live_runs_soft_cap))
        : current.daily_live_runs_soft_cap,
    estimated_input_cost_per_million_usd:
      typeof body.estimated_input_cost_per_million_usd === 'number' &&
      body.estimated_input_cost_per_million_usd >= 0
        ? Number(body.estimated_input_cost_per_million_usd)
        : current.estimated_input_cost_per_million_usd,
    estimated_output_cost_per_million_usd:
      typeof body.estimated_output_cost_per_million_usd === 'number' &&
      body.estimated_output_cost_per_million_usd >= 0
        ? Number(body.estimated_output_cost_per_million_usd)
        : current.estimated_output_cost_per_million_usd,
    overrides: nextOverrides,
  };

  const saved = await savePlatformSetting('mini_apps_config', nextConfig, req.appUser.id);
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to save Mini-Apps configuration.' });
    return;
  }

  await syncMiniAppsConfigOverridesToRegistry(nextOverrides, req.appUser.id);
  invalidateMiniAppsRegistryCache();
  res.json({ saved: true, config: nextConfig });
});

// Complete Mini-Apps & Categories CRUD + Reorder Endpoints
router.get('/apps/manager', async (_req: AuthenticatedRequest, res) => {
  const [catalog, runtime, cfg] = await Promise.all([
    getDynamicMiniAppsAdminCatalog(),
    getResolvedOpenRouterRuntime(),
    getMiniAppsConfig(),
  ]);
  res.json({
    apps: catalog.apps,
    categories: catalog.categories,
    storageSource: catalog.storageSource,
    effectiveDefaultModel: cfg.default_model_id || runtime.utilityModel,
  });
});

// Admin-only Apps Intelligence Inspector traces (PII-free, ZERO raw prompt bodies)
router.get('/apps/inspector-traces', async (req: AuthenticatedRequest, res) => {
  const slug = typeof req.query.slug === 'string' ? req.query.slug.trim() : undefined;
  res.json({ traces: getAppInspectorTraces(slug || undefined) });
});

router.delete('/apps/inspector-traces', async (req: AuthenticatedRequest, res) => {
  const slug = typeof req.query.slug === 'string' ? req.query.slug.trim() : undefined;
  const cleared = clearAppInspectorTraces(slug || undefined);
  res.json({ cleared });
});

// Admin-only live specialist modifier slugs from public.system_prompts (ZERO prompt bodies)
router.get('/apps/specialist-slugs', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.json({ slugs: [] });
    return;
  }
  const { data, error } = await supabaseAdmin
    .from('system_prompts')
    .select('slug, display_name, category, is_active')
    .or('slug.ilike.aci_%,slug.eq.vedic_astrologer')
    .order('slug', { ascending: true });
  if (error || !Array.isArray(data)) {
    res.json({ slugs: [] });
    return;
  }
  res.json({
    slugs: data.map((row) => ({
      slug: String((row as { slug?: string }).slug || ''),
      displayName: String((row as { display_name?: string | null }).display_name || (row as { slug?: string }).slug || ''),
      category: String((row as { category?: string | null }).category || ''),
      isActive: (row as { is_active?: boolean | null }).is_active !== false,
    })),
  });
});

router.post('/apps/items', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const body = (req.body || {}) as MiniAppMutationPayload & {
    intelligence?: Partial<AppIntelligenceConfig>;
  };
  const result = await createDynamicMiniApp(body, req.appUser.id);
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }

  let savedIntel = normalizeAppIntelligenceConfig(body.intelligence, result.app.slug);
  if (body.intelligence && typeof body.intelligence === 'object') {
    const cfg = await getMiniAppsConfig();
    const nextConfig = {
      ...cfg,
      overrides: {
        ...cfg.overrides,
        [result.app.slug]: {
          ...(cfg.overrides[result.app.slug] || {}),
          intelligence: savedIntel,
        },
      },
    };
    await savePlatformSetting('mini_apps_config', nextConfig, req.appUser.id);
    invalidateMiniAppsRegistryCache();
  }

  res.status(201).json({ saved: true, app: result.app, intelligence: savedIntel });
});

router.put('/apps/items/reorder', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const orderedSlugs = Array.isArray(req.body?.orderedSlugs)
    ? req.body.orderedSlugs.map((s: unknown) => String(s || '').trim()).filter(Boolean)
    : [];
  if (orderedSlugs.length === 0) {
    res.status(400).json({ error: 'orderedSlugs array is required.' });
    return;
  }
  const result = await reorderDynamicMiniApps(orderedSlugs, req.appUser.id);
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ saved: true });
});

router.put('/apps/items/:slug', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const slug = String(req.params.slug || '').trim();
  const body = (req.body || {}) as Partial<MiniAppMutationPayload> & {
    flushCache?: boolean;
    intelligence?: Partial<AppIntelligenceConfig>;
  };
  const result = await updateDynamicMiniApp(slug, body, req.appUser.id);
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }

  let savedIntel: AppIntelligenceConfig | null = null;
  if (body.intelligence && typeof body.intelligence === 'object') {
    const cfg = await getMiniAppsConfig();
    savedIntel = normalizeAppIntelligenceConfig(body.intelligence, slug);
    const nextConfig = {
      ...cfg,
      overrides: {
        ...cfg.overrides,
        [slug]: {
          ...(cfg.overrides[slug] || {}),
          intelligence: savedIntel,
        },
      },
    };
    await savePlatformSetting('mini_apps_config', nextConfig, req.appUser.id);
    invalidateMiniAppsRegistryCache();
  }

  let cacheFlushed = false;
  if (body.flushCache) {
    clearMiniAppsMemoryCache(slug);
    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin) {
      try {
        await supabaseAdmin.from('app_cache').delete().eq('app_slug', slug);
        cacheFlushed = true;
      } catch {
        // Non-fatal
      }
    }
  }

  res.json({
    saved: true,
    app: result.app,
    ...(savedIntel ? { intelligence: savedIntel } : {}),
    cacheFlushed,
  });
});

router.post('/apps/items/:slug/duplicate', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const sourceSlug = String(req.params.slug || '').trim();
  if (!sourceSlug) {
    res.status(400).json({ error: 'Source app slug is required.' });
    return;
  }

  const [catalog, cfg] = await Promise.all([
    getDynamicMiniAppsAdminCatalog(),
    getMiniAppsConfig(),
  ]);
  const source = catalog.apps.find((a) => a.slug === sourceSlug);
  if (!source) {
    res.status(404).json({ error: `App "${sourceSlug}" not found.` });
    return;
  }

  const existingSlugs = new Set(catalog.apps.map((a) => a.slug.toLowerCase()));
  const baseSlug =
    source.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'app';
  let copySlug = `${baseSlug.slice(0, 58)}-copy`;
  let copyNumber = 1;
  while (existingSlugs.has(copySlug.toLowerCase())) {
    copyNumber += 1;
    const suffix = `-copy-${copyNumber}`;
    copySlug = `${baseSlug.slice(0, Math.max(2, 64 - suffix.length))}${suffix}`;
  }

  const copyLabel = copyNumber > 1 ? ` (Copy ${copyNumber})` : ' (Copy)';
  const baseTitle = String(source.title || 'App').trim();
  const baseShortTitle = String(source.shortTitle || baseTitle).trim();
  const copyTitle = `${baseTitle}${copyLabel}`;
  const copyShortTitle = `${baseShortTitle}${copyLabel}`;

  // Materialize intelligence config against source.slug so built-in defaults
  // (e.g. wealth-blueprint's direct_ci + aci_wealth) are cloned independently.
  const materializedIntel = normalizeAppIntelligenceConfig(
    cfg.overrides[source.slug]?.intelligence,
    source.slug
  );
  const clonedRules = JSON.parse(JSON.stringify(Array.isArray(source.rules) ? source.rules : []));
  const clonedAppearance = source.appearance
    ? normalizeExperienceAppearance(JSON.parse(JSON.stringify(source.appearance)))
    : null;

  const result = await createDynamicMiniApp(
    {
      slug: copySlug,
      title: copyTitle,
      shortTitle: copyShortTitle,
      tagline: source.tagline || '',
      description: source.description || '',
      category: source.category,
      template: source.template,
      iconKey: source.iconKey || 'sparkles',
      iconUrl: source.iconUrl ?? null,
      appearance: clonedAppearance,
      popular: false,
      featuredOnHome: false,
      requiresProfile: source.requiresProfile !== false,
      cacheScope: source.cacheScope,
      chatSeedPrompt: source.chatSeedPrompt || '',
      estimatedRead: source.estimatedRead || '3 min read',
      vedicPrompt: source.vedicPrompt || '',
      westernPrompt: source.westernPrompt || '',
      systemOverride: source.systemOverride || '',
      rules: clonedRules,
      inputLabel: source.inputLabel || '',
      inputPlaceholder: source.inputPlaceholder || '',
      modelId: source.modelId ?? null,
      isActive: false,
      sortOrder: (Number.isFinite(source.sortOrder) ? source.sortOrder : 0) + 1,
    },
    req.appUser.id
  );
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }

  const latestCfg = await getMiniAppsConfig();
  const nextConfig = {
    ...latestCfg,
    overrides: {
      ...latestCfg.overrides,
      [result.app.slug]: {
        ...(latestCfg.overrides[result.app.slug] || {}),
        enabled: false,
        featured_on_home: false,
        model_id: result.app.modelId ?? null,
        icon_url: result.app.iconUrl ?? null,
        appearance: clonedAppearance,
        intelligence: JSON.parse(JSON.stringify(materializedIntel)),
      },
    },
  };
  const savedSettings = await savePlatformSetting('mini_apps_config', nextConfig, req.appUser.id);
  invalidateMiniAppsRegistryCache();
  if (!savedSettings.ok) {
    res.status(500).json({
      error: `Draft "${result.app.slug}" was created, but cloning its intelligence settings failed: ${savedSettings.error || 'Unknown error'}`,
    });
    return;
  }

  const hydratedApp = {
    ...result.app,
    tradition: materializedIntel.tradition,
    outputFormat: materializedIntel.output_format,
    allowUserFormatToggle: materializedIntel.allow_user_format_toggle,
    creditCost: materializedIntel.credit_cost,
  };

  res.status(201).json({
    saved: true,
    app: hydratedApp,
    intelligence: materializedIntel,
  });
});

// Export single app (?slug=) or full Apps pack as cosmic_app_v1 JSON (zero secrets/traces)
router.get('/apps/export', async (req: AuthenticatedRequest, res) => {
  const targetSlug = typeof req.query.slug === 'string' ? req.query.slug.trim() : '';
  const [catalog, cfg] = await Promise.all([
    getDynamicMiniAppsAdminCatalog(),
    getMiniAppsConfig(),
  ]);
  const selected = targetSlug
    ? catalog.apps.filter((a) => a.slug === targetSlug)
    : catalog.apps;
  if (targetSlug && selected.length === 0) {
    res.status(404).json({ error: `App "${targetSlug}" not found.` });
    return;
  }

  const exportedApps: CosmicAppExportItem[] = selected.map((a) => ({
    slug: a.slug,
    title: a.title,
    shortTitle: a.shortTitle,
    tagline: a.tagline,
    description: a.description,
    category: a.category,
    template: a.template,
    iconKey: a.iconKey,
    iconUrl: a.iconUrl || null,
    popular: Boolean(a.popular),
    featuredOnHome: Boolean(a.featuredOnHome),
    requiresProfile: Boolean(a.requiresProfile),
    cacheScope: a.cacheScope,
    chatSeedPrompt: a.chatSeedPrompt,
    estimatedRead: a.estimatedRead,
    sortOrder: a.sortOrder,
    isActive: Boolean(a.isActive),
    vedicPrompt: a.vedicPrompt,
    westernPrompt: a.westernPrompt,
    systemOverride: a.systemOverride,
    rules: Array.isArray(a.rules) ? a.rules : [],
    inputLabel: a.inputLabel || '',
    inputPlaceholder: a.inputPlaceholder || '',
    modelId: a.modelId || null,
    intelligence: normalizeAppIntelligenceConfig(cfg.overrides[a.slug]?.intelligence, a.slug),
  }));

  const bundle: CosmicAppExportBundle = {
    schemaVersion: APP_JSON_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    appCount: exportedApps.length,
    apps: exportedApps,
  };
  res.json(bundle);
});

// Dry-run validate or commit JSON import of one or more Apps (cosmic_app_v1)
router.post('/apps/import', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const dryRun = req.body?.dryRun !== false;
  const strategy: 'upsert' | 'create_only' | 'update_only' =
    req.body?.strategy === 'create_only' || req.body?.strategy === 'update_only'
      ? req.body.strategy
      : 'upsert';

  const rawPayload = req.body?.bundle ?? req.body;
  const rawApps: unknown[] = Array.isArray(rawPayload?.apps)
    ? rawPayload.apps
    : Array.isArray(rawPayload)
    ? rawPayload
    : rawPayload && typeof rawPayload === 'object' && typeof (rawPayload as { slug?: unknown }).slug === 'string'
    ? [rawPayload]
    : [];

  if (rawApps.length === 0) {
    res.status(400).json({ error: 'No apps found in JSON payload. Expected { schemaVersion: "cosmic_app_v1", apps: [...] } or a single app object.' });
    return;
  }

  const [catalog, cfg] = await Promise.all([
    getDynamicMiniAppsAdminCatalog(),
    getMiniAppsConfig(),
  ]);
  const existingSlugs = new Set(catalog.apps.map((a) => a.slug));
  const validCategories = new Set(catalog.categories.map((c) => c.slug));
  const validTemplates = new Set(['auto_brief', 'domain_explorer', 'form_reading', 'guided_quiz']);
  const validCaches = new Set(['daily', 'weekly', 'monthly', 'chart', 'none']);

  const items: Array<{
    slug: string;
    title: string;
    action: 'create' | 'update' | 'skip' | 'error';
    errors: string[];
    warnings: string[];
  }> = [];

  const nextOverrides = { ...cfg.overrides };
  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;
  let overridesChanged = false;

  for (let i = 0; i < rawApps.length && i < 100; i++) {
    const raw = rawApps[i];
    if (!raw || typeof raw !== 'object') {
      items.push({ slug: `item_${i + 1}`, title: '', action: 'error', errors: ['Invalid object entry.'], warnings: [] });
      errorCount++;
      continue;
    }
    const r = raw as Record<string, unknown>;
    const slug = String(r.slug || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
    const title = String(r.title || '').trim();
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!slug || slug.length < 2) errors.push('Missing or invalid slug.');
    if (!title) errors.push('Missing required title.');

    const rawCat = String(r.category || '').trim() || catalog.categories[0]?.slug || 'money_career';
    const category = validCategories.has(rawCat) ? rawCat : (catalog.categories[0]?.slug || rawCat);
    if (!validCategories.has(rawCat)) {
      warnings.push(`Category "${rawCat}" not found; will fall back to "${category}".`);
    }

    const template = validTemplates.has(String(r.template || ''))
      ? (String(r.template) as MiniAppMutationPayload['template'])
      : 'form_reading';
    const cacheScope = validCaches.has(String(r.cacheScope || ''))
      ? (String(r.cacheScope) as MiniAppMutationPayload['cacheScope'])
      : 'none';

    const intel = normalizeAppIntelligenceConfig(
      (r.intelligence && typeof r.intelligence === 'object' ? r.intelligence : undefined) as Partial<AppIntelligenceConfig> | undefined,
      slug
    );

    const exists = existingSlugs.has(slug);
    let action: 'create' | 'update' | 'skip' | 'error' = exists ? 'update' : 'create';
    if (errors.length > 0) {
      action = 'error';
      errorCount++;
    } else if (exists && strategy === 'create_only') {
      action = 'skip';
      skippedCount++;
    } else if (!exists && strategy === 'update_only') {
      action = 'skip';
      skippedCount++;
    }

    if (action === 'create' || action === 'update') {
      if (!dryRun) {
        const mutationPayload: MiniAppMutationPayload = {
          slug,
          title,
          shortTitle: typeof r.shortTitle === 'string' && r.shortTitle.trim() ? r.shortTitle.trim() : title,
          tagline: typeof r.tagline === 'string' ? r.tagline.trim() : '',
          description: typeof r.description === 'string' ? r.description.trim() : '',
          category,
          template,
          iconKey: typeof r.iconKey === 'string' && r.iconKey.trim() ? r.iconKey.trim() : 'sparkles',
          iconUrl: typeof r.iconUrl === 'string' && r.iconUrl.trim() ? r.iconUrl.trim() : null,
          ...(r.appearance !== undefined
            ? { appearance: normalizeExperienceAppearance(r.appearance) }
            : {}),
          popular: Boolean(r.popular),
          featuredOnHome: Boolean(r.featuredOnHome),
          requiresProfile: r.requiresProfile !== false,
          cacheScope,
          chatSeedPrompt: typeof r.chatSeedPrompt === 'string' ? r.chatSeedPrompt : '',
          estimatedRead: typeof r.estimatedRead === 'string' && r.estimatedRead.trim() ? r.estimatedRead.trim() : '2 min read',
          vedicPrompt: typeof r.vedicPrompt === 'string' ? r.vedicPrompt : '',
          westernPrompt: typeof r.westernPrompt === 'string' ? r.westernPrompt : '',
          systemOverride: typeof r.systemOverride === 'string' ? r.systemOverride : '',
          rules: Array.isArray(r.rules) ? (r.rules as MiniAppMutationPayload['rules']) : [],
          inputLabel: typeof r.inputLabel === 'string' ? r.inputLabel : '',
          inputPlaceholder: typeof r.inputPlaceholder === 'string' ? r.inputPlaceholder : '',
          modelId: typeof r.modelId === 'string' && r.modelId.trim() ? r.modelId.trim() : null,
          isActive: r.isActive !== false,
          sortOrder: typeof r.sortOrder === 'number' && Number.isFinite(r.sortOrder) ? r.sortOrder : undefined,
        };

        const mutRes = exists
          ? await updateDynamicMiniApp(slug, mutationPayload, req.appUser.id)
          : await createDynamicMiniApp(mutationPayload, req.appUser.id);

        if ('error' in mutRes) {
          action = 'error';
          errors.push(mutRes.error);
          errorCount++;
        } else {
          nextOverrides[slug] = {
            ...(nextOverrides[slug] || {}),
            enabled: mutationPayload.isActive !== false,
            featured_on_home: Boolean(mutationPayload.featuredOnHome),
            model_id: mutationPayload.modelId ?? null,
            intelligence: intel,
          };
          overridesChanged = true;
          clearMiniAppsMemoryCache(slug);
          if (action === 'create') {
            createdCount++;
            existingSlugs.add(slug);
          } else {
            updatedCount++;
          }
        }
      } else {
        if (action === 'create') createdCount++;
        else updatedCount++;
      }
    }

    items.push({ slug: slug || `item_${i + 1}`, title, action, errors, warnings });
  }

  if (!dryRun && overridesChanged) {
    await savePlatformSetting(
      'mini_apps_config',
      { ...cfg, overrides: nextOverrides },
      req.appUser.id
    );
    invalidateMiniAppsRegistryCache();
  }

  res.json({
    dryRun,
    strategy,
    summary: {
      total: items.length,
      created: createdCount,
      updated: updatedCount,
      skipped: skippedCount,
      errors: errorCount,
    },
    items,
  });
});

router.delete('/apps/items/:slug', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const slug = String(req.params.slug || '').trim();
  const result = await deleteDynamicMiniApp(slug, req.appUser.id);
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }
  clearMiniAppsMemoryCache(slug);
  const supabaseAdmin = getSupabaseAdmin();
  if (supabaseAdmin) {
    try {
      await supabaseAdmin.from('app_cache').delete().eq('app_slug', slug);
    } catch {
      // Non-fatal
    }
  }
  res.json({ deleted: true });
});

router.post('/apps/categories', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const body = (req.body || {}) as { slug?: string; label?: string; isActive?: boolean };
  const result = await createDynamicCategory(
    { slug: body.slug, label: String(body.label || ''), isActive: body.isActive },
    req.appUser.id
  );
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.status(201).json({ saved: true, category: result.category });
});

router.put('/apps/categories/reorder', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const orderedSlugs = Array.isArray(req.body?.orderedSlugs)
    ? req.body.orderedSlugs.map((s: unknown) => String(s || '').trim()).filter(Boolean)
    : [];
  if (orderedSlugs.length === 0) {
    res.status(400).json({ error: 'orderedSlugs array is required.' });
    return;
  }
  const result = await reorderDynamicCategories(orderedSlugs, req.appUser.id);
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ saved: true });
});

router.put('/apps/categories/:slug', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const slug = String(req.params.slug || '').trim();
  const body = (req.body || {}) as { label?: string; isActive?: boolean; sortOrder?: number };
  const result = await updateDynamicCategory(slug, body, req.appUser.id);
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ saved: true, category: result.category });
});

router.delete('/apps/categories/:slug', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const slug = String(req.params.slug || '').trim();
  const result = await deleteDynamicCategory(slug, req.appUser.id);
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json({ deleted: true });
});

router.post('/apps/cache-clear', async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  const appSlug =
    typeof req.body?.appSlug === 'string' && req.body.appSlug.trim()
      ? req.body.appSlug.trim()
      : undefined;

  const memoryCleared = clearMiniAppsMemoryCache(appSlug);
  let dbCleared = false;

  if (supabaseAdmin) {
    try {
      const query = appSlug
        ? supabaseAdmin.from('app_cache').delete().eq('app_slug', appSlug)
        : supabaseAdmin.from('app_cache').delete().neq('app_slug', '__never__');
      const { error } = await query;
      if (!error) dbCleared = true;
    } catch {
      // Non-fatal if migration 007 hasn't run yet
    }
  }

  res.json({
    cleared: true,
    appSlug: appSlug || 'all',
    memoryCleared,
    dbCleared,
  });
});

// 13. Platform Health & Cache Controls (Verifies Migrations 004, 005, 006, 007)
router.get('/platform/health', async (_req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  const runtime = await getResolvedOpenRouterRuntime();

  const hasPublicUrl = Boolean(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL);
  const hasPublicAnon = Boolean(process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY);

  const checkTable = async (tableName: string, columns = 'id'): Promise<boolean> => {
    if (!supabaseAdmin) return false;
    const { error } = await supabaseAdmin.from(tableName).select(columns).limit(1);
    return !error;
  };

  const [
    hasUsers,
    hasProfiles,
    hasPrompts,
    hasPlatformSettings,
    hasPromptRecipes,
    hasSupportTickets,
    hasMigration005Profiles,
    hasMigration005Messages,
    hasMigration006Conversations,
    hasAppCache,
    hasAppUsageLogs,
    hasUserFavoriteApps,
    hasPipelineLogs,
    hasCompanionsTable,
    hasCompanionBondsTable,
    hasCustomCompanionsTable,
    hasMiniAppCategoriesTable,
    hasMiniAppsTable,
    hasMigration017Companions,
    hasMigration017MiniApps,
  ] = await Promise.all([
    checkTable('users'),
    checkTable('profiles'),
    checkTable('system_prompts'),
    checkTable('platform_settings', 'key'),
    checkTable('prompt_recipes'),
    checkTable('support_tickets'),
    checkTable('profiles', 'id, current_city'),
    checkTable('messages', 'id, suggestions_json'),
    checkTable('conversations', 'id, pillar, is_active_tab, companion_persona_json'),
    checkTable('app_cache'),
    checkTable('app_usage_logs'),
    checkTable('user_favorite_apps', 'user_id, app_slug'),
    isPipelineLogsTableReady(),
    checkTable('companions'),
    checkTable('companion_bonds'),
    checkTable('user_custom_companions'),
    checkTable('mini_app_categories', 'slug'),
    checkTable('mini_apps', 'slug'),
    checkTable('companions', 'id, backstory, soul_consciousness'),
    checkTable('mini_apps', 'slug, rules_json'),
  ]);

  const migration004Ready = hasPlatformSettings && hasPromptRecipes && hasSupportTickets;
  const migration005Ready = hasMigration005Profiles && hasMigration005Messages;
  const migration006Ready = hasMigration006Conversations;
  const migration007Ready = hasAppCache && hasAppUsageLogs && hasUserFavoriteApps;
  const migration012Ready = hasPipelineLogs;
  const migration015Ready = hasCompanionsTable && hasCompanionBondsTable && hasCustomCompanionsTable;
  const migration016Ready = hasMiniAppCategoriesTable && hasMiniAppsTable;
  const migration017Ready = hasMigration017Companions && hasMigration017MiniApps;

  res.json({
    integrations: {
      supabaseServer: isSupabaseServerConfigured(),
      supabaseClient: hasPublicUrl && hasPublicAnon,
      openrouter: Boolean(runtime.apiKey),
      openrouterSource: runtime.keySource,
      openrouterMaskedKey: runtime.maskedKey,
      consultationModel: runtime.consultationModel,
      utilityModel: runtime.utilityModel,
      freeAstrologyApi: isAstrologyProviderEnvConfigured('freeastrologyapi'),
      freeAstroApi: isAstrologyProviderEnvConfigured('freeastroapi'),
      astrowayApi: isAstrologyProviderEnvConfigured('astroway'),
      activeAstrologyProvider: getActiveAstrologyProviderSync(),
      dodoPayments: Boolean(process.env.DODO_API_KEY),
      resend: Boolean(process.env.RESEND_API_KEY),
      sanityBlog: isSanityConfigured(),
    },
    tables: {
      users: hasUsers,
      profiles: hasProfiles,
      system_prompts: hasPrompts,
      platform_settings: hasPlatformSettings,
      prompt_recipes: hasPromptRecipes,
      support_tickets: hasSupportTickets,
      migration_005_columns: migration005Ready,
      migration_006_columns: migration006Ready,
      app_cache: hasAppCache,
      app_usage_logs: hasAppUsageLogs,
      user_favorite_apps: hasUserFavoriteApps,
      chatbot_pipeline_logs: hasPipelineLogs,
      companions: hasCompanionsTable,
      companion_bonds: hasCompanionBondsTable,
      user_custom_companions: hasCustomCompanionsTable,
      mini_app_categories: hasMiniAppCategoriesTable,
      mini_apps: hasMiniAppsTable,
      migration_017_columns: migration017Ready,
    },
    migration004Ready,
    migration005Ready,
    migration006Ready,
    migration007Ready,
    migration012Ready,
    migration015Ready,
    migration016Ready,
    migration017Ready,
    timestamp: new Date().toISOString(),
  });
});

// 14. Chatbot Pipeline Diagnostics & Execution Logs
router.get('/chatbot-logs', async (req: AuthenticatedRequest, res) => {
  const limitRaw = Number(req.query.limit || 60);
  const actionFilter = typeof req.query.action === 'string' ? req.query.action : 'all';
  const pillarFilter = typeof req.query.pillar === 'string' ? req.query.pillar : 'all';
  const companionSlug =
    typeof req.query.companion === 'string' ? req.query.companion.trim() : '';
  const [ai, result] = await Promise.all([
    getAiSettings(),
    getChatbotPipelineLogs({
      limit: Number.isFinite(limitRaw) ? limitRaw : 60,
      actionFilter,
      pillarFilter,
      companionSlug,
    }),
  ]);
  res.json({
    enabled: Boolean(ai.chatbot_pipeline_logging_enabled),
    adminInspectorCaptureEnabled: Boolean(ai.admin_inspector_capture_enabled ?? true),
    jevClassifierEnabled: Boolean(ai.jev_classifier_enabled),
    jevModel: ai.jev_model,
    logs: result.logs,
    storage: result.storage,
    tableMissing: result.tableMissing,
    schemaCacheStale: result.schemaCacheStale,
    schemaErrorDetail: result.schemaErrorDetail,
    retention: {
      maxRows: PIPELINE_LOGS_MAX_ROWS,
      retentionDays: PIPELINE_LOGS_RETENTION_DAYS,
    },
  });
});

router.post('/chatbot-logs/inspector-toggle', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const { enabled } = req.body || {};
  if (typeof enabled !== 'boolean') {
    res.status(400).json({ error: 'enabled (boolean) is required.' });
    return;
  }
  const current = await getAiSettings();
  const saved = await savePlatformSetting(
    'ai_config',
    {
      ...current,
      admin_inspector_capture_enabled: enabled,
    },
    req.appUser.id
  );
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to update Admin Inspector capture toggle.' });
    return;
  }
  res.json({ adminInspectorCaptureEnabled: enabled });
});

function scrubOperationalSecretsForAdminResponse(val: unknown, keyName?: string): unknown {
  if (val === null || val === undefined) return val;
  if (typeof val === 'string') return scrubOperationalSecretsFromString(val);
  if (typeof val === 'number' || typeof val === 'boolean') return val;
  if (Array.isArray(val)) return val.map((item) => scrubOperationalSecretsForAdminResponse(item));
  if (typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      out[k] = scrubOperationalSecretsForAdminResponse(v, k || keyName);
    }
    return out;
  }
  return val;
}

router.get('/consultation-inspector', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser?.is_admin) {
    res.status(403).json({ error: 'Admin access required.' });
    return;
  }
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const conversationId =
    typeof req.query.conversationId === 'string' ? req.query.conversationId.trim() : '';
  const messageId =
    typeof req.query.messageId === 'string' ? req.query.messageId.trim() : '';
  const pipelineLogId =
    typeof req.query.pipelineLogId === 'string' ? req.query.pipelineLogId.trim() : '';

  if (!conversationId || (!messageId && !pipelineLogId)) {
    res.status(400).json({ error: 'conversationId and either messageId or pipelineLogId are required.' });
    return;
  }

  const { data: conv } = await supabaseAdmin
    .from('conversations')
    .select(
      'id, user_id, profile_id, mode_type, pillar, title, companion_slug, use_full_profile_memory, created_at'
    )
    .eq('id', conversationId)
    .maybeSingle();

  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  if (conv.user_id !== req.appUser.id) {
    res.status(403).json({
      error: 'Consultation Inspector is strictly restricted to your own Admin test consultations.',
    });
    return;
  }

  const hydrateAndRespondTrace = async (opts: {
    lookup: Awaited<ReturnType<typeof getConsultationInspectorLog>>;
    adminInspectorCaptureEnabled: boolean;
    profileRow: Record<string, unknown> | null;
    effectiveMessageId: string | null;
  }) => {
    const cleaned = scrubOperationalSecretsForAdminResponse(
      opts.lookup.trace
    ) as ConsultationInspectorTrace;
    cleaned.storageSource = opts.lookup.storage === 'memory' ? 'memory' : 'supabase';
    if (opts.profileRow) {
      const existingPii = cleaned.privacyMetadata?.profilePiiContext;
      const hydratedPii = buildProfilePiiContextFromRecord({
        profile: opts.profileRow as Parameters<typeof buildProfilePiiContextFromRecord>[0]['profile'],
        userId: req.appUser!.id,
        email: req.appUser!.email || null,
        conversationId,
        messageId: opts.effectiveMessageId || undefined,
      });
      if (!existingPii || existingPii.latitude === undefined || existingPii.longitude === undefined) {
        cleaned.privacyMetadata = {
          ...cleaned.privacyMetadata,
          profilePiiContext: {
            ...hydratedPii,
            ...(existingPii || {}),
            ...(existingPii?.latitude === undefined && hydratedPii?.latitude !== undefined
              ? { latitude: hydratedPii.latitude }
              : {}),
            ...(existingPii?.longitude === undefined && hydratedPii?.longitude !== undefined
              ? { longitude: hydratedPii.longitude }
              : {}),
          },
        };
      }
    }
    res.json({
      found: true,
      storage: opts.lookup.storage,
      adminInspectorCaptureEnabled: opts.adminInspectorCaptureEnabled,
      trace: cleaned,
    });
  };

  if (pipelineLogId) {
    const [aiSettings, profileRow, lookup] = await Promise.all([
      getAiSettings(),
      conv.profile_id
        ? supabaseAdmin
            .from('profiles')
            .select(
              'id, name, short_name, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, current_city, current_state, current_country'
            )
            .eq('id', conv.profile_id)
            .eq('user_id', req.appUser.id)
            .maybeSingle()
            .then((r) => (r.data as Record<string, unknown>) || null, () => null)
        : Promise.resolve(null),
      getConsultationInspectorLogById({
        pipelineLogId,
        conversationId,
        adminUserId: req.appUser.id,
      }),
    ]);
    const adminInspectorCaptureEnabled = Boolean(aiSettings.admin_inspector_capture_enabled ?? true);
    if (lookup.trace) {
      await hydrateAndRespondTrace({
        lookup,
        adminInspectorCaptureEnabled,
        profileRow,
        effectiveMessageId: messageId || null,
      });
      return;
    }
    if (!messageId) {
      res.status(404).json({
        found: false,
        error: 'Diagnostic trace for this failed turn was not found.',
      });
      return;
    }
  }

  const { data: msg } = await supabaseAdmin
    .from('messages')
    .select(
      'id, parent_message_id, role, content, expert_used, mode_used, output_format_used, language_used, word_count, tokens_in, tokens_out, credits_charged, created_at'
    )
    .eq('id', messageId)
    .eq('conversation_id', conversationId)
    .maybeSingle();

  if (!msg) {
    // Allow failed-turn lookup by user_message_id even when no assistant/persisted row exists
    const [aiSettings, profileRow, failedLookup] = await Promise.all([
      getAiSettings(),
      conv.profile_id
        ? supabaseAdmin
            .from('profiles')
            .select(
              'id, name, short_name, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, current_city, current_state, current_country'
            )
            .eq('id', conv.profile_id)
            .eq('user_id', req.appUser.id)
            .maybeSingle()
            .then((r) => (r.data as Record<string, unknown>) || null, () => null)
        : Promise.resolve(null),
      getConsultationInspectorLog({
        conversationId,
        messageId,
        adminUserId: req.appUser.id,
      }),
    ]);
    const adminInspectorCaptureEnabled = Boolean(aiSettings.admin_inspector_capture_enabled ?? true);
    if (failedLookup.trace) {
      await hydrateAndRespondTrace({
        lookup: failedLookup,
        adminInspectorCaptureEnabled,
        profileRow,
        effectiveMessageId: messageId,
      });
      return;
    }
    res.status(404).json({ error: 'Message not found in this conversation.' });
    return;
  }

  const [aiSettings, profileRow, parentUserMsg, lookup] = await Promise.all([
    getAiSettings(),
    conv.profile_id
      ? supabaseAdmin
          .from('profiles')
          .select(
            'id, name, short_name, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, current_city, current_state, current_country'
          )
          .eq('id', conv.profile_id)
          .eq('user_id', req.appUser.id)
          .maybeSingle()
          .then((r) => r.data || null, () => null)
      : Promise.resolve(null),
    msg.parent_message_id
      ? supabaseAdmin
          .from('messages')
          .select('content')
          .eq('id', msg.parent_message_id)
          .eq('conversation_id', conversationId)
          .maybeSingle()
          .then((r) => r.data?.content || null, () => null)
      : Promise.resolve(null),
    getConsultationInspectorLog({
      conversationId,
      messageId,
      adminUserId: req.appUser.id,
    }),
  ]);

  const adminInspectorCaptureEnabled = Boolean(aiSettings.admin_inspector_capture_enabled ?? true);

  if (lookup.trace) {
    await hydrateAndRespondTrace({
      lookup,
      adminInspectorCaptureEnabled,
      profileRow: (profileRow as Record<string, unknown> | null) ?? null,
      effectiveMessageId: messageId,
    });
    return;
  }

  const fallbackReason = !adminInspectorCaptureEnabled
    ? 'No captured diagnostic trace found because Admin Inspector Capture is currently turned OFF.'
    : 'No diagnostic trace was captured for this message (likely a historical message sent before Phase 02B capture was enabled or after log retention pruning).';

  const unavailableTrace = buildUnavailableInspectorTrace({
    conversation: conv,
    message: msg,
    userPromptQuestion: parentUserMsg,
    profile: profileRow,
    adminUserEmail: req.appUser.email || null,
    reason: fallbackReason,
  });

  res.json({
    found: false,
    storage: 'none',
    adminInspectorCaptureEnabled,
    trace: unavailableTrace,
  });
});

router.post('/chatbot-logs/toggle', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  const { enabled } = req.body || {};
  if (typeof enabled !== 'boolean') {
    res.status(400).json({ error: 'enabled (boolean) is required.' });
    return;
  }
  const current = await getAiSettings();
  const saved = await savePlatformSetting(
    'ai_config',
    {
      ...current,
      chatbot_pipeline_logging_enabled: enabled,
    },
    req.appUser.id
  );
  if (!saved.ok) {
    res.status(400).json({ error: saved.error || 'Failed to update pipeline logging toggle.' });
    return;
  }
  res.json({ enabled });
});

router.post('/chatbot-logs/prune', async (req: AuthenticatedRequest, res) => {
  const rawDays = req.body?.olderThanDays ?? req.query?.olderThanDays ?? 7;
  const days = Math.max(0, Math.min(365, Number(rawDays) || 0));
  const result = await pruneChatbotPipelineLogs(days);
  res.json({ pruned: true, olderThanDays: days, ...result });
});

router.delete('/chatbot-logs', async (req: AuthenticatedRequest, res) => {
  const rawOlderThan = req.query?.olderThanDays;
  if (typeof rawOlderThan === 'string' && rawOlderThan.trim() !== '' && Number.isFinite(Number(rawOlderThan))) {
    const days = Math.max(0, Math.min(365, Number(rawOlderThan)));
    const result = await pruneChatbotPipelineLogs(days);
    res.json({ pruned: true, olderThanDays: days, ...result });
    return;
  }
  const result = await clearChatbotPipelineLogs();
  res.json({ cleared: true, ...result });
});

router.post('/platform/cache-flush', async (_req: AuthenticatedRequest, res) => {
  invalidatePromptCache();
  invalidateAllPlatformCaches();
  invalidateCompanionsCache();
  const miniAppsMemoryCleared = clearMiniAppsMemoryCache();
  res.json({ flushed: true, miniAppsMemoryCleared, timestamp: new Date().toISOString() });
});

function validateAndNormalizeImageDataUrl(
  rawDataUrl: string,
  label: string
): { ok: true; dataUrl: string } | { ok: false; error: string } {
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(rawDataUrl);
  if (!match) {
    return { ok: false, error: `${label} must be a PNG, JPEG, or WebP image.` };
  }

  const mimeSubtype = match[1].toLowerCase();
  const base64Body = match[2];
  let buf: Buffer;
  try {
    buf = Buffer.from(base64Body, 'base64');
  } catch {
    return { ok: false, error: 'Invalid image encoding.' };
  }

  if (buf.length === 0 || buf.length > 250 * 1024) {
    return { ok: false, error: `${label} image must be under 250KB.` };
  }

  const isPng =
    mimeSubtype === 'png' &&
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47;
  const isJpeg =
    mimeSubtype === 'jpeg' &&
    buf.length >= 3 &&
    buf[0] === 0xff &&
    buf[1] === 0xd8 &&
    buf[2] === 0xff;
  const isWebp =
    mimeSubtype === 'webp' &&
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP';

  if (!isPng && !isJpeg && !isWebp) {
    return { ok: false, error: 'Uploaded file signature does not match PNG, JPEG, or WebP.' };
  }

  return { ok: true, dataUrl: `data:image/${mimeSubtype};base64,${buf.toString('base64')}` };
}

// 14b. Mini-App Custom Icon Upload (reuses the same validation/encoding pipeline as Companion DP upload)
router.post('/apps/upload-icon', async (req: AuthenticatedRequest, res) => {
  const rawDataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl.trim() : '';
  const result = validateAndNormalizeImageDataUrl(rawDataUrl, 'App icon');
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.status(201).json({ icon_url: result.dataUrl });
});

// 15. Companions Manager (Full CRUD, DP Upload, Ordering, Portrait Library & Defaults Reset)
router.post('/companions/upload-dp', async (req: AuthenticatedRequest, res) => {
  const rawDataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl.trim() : '';
  const result = validateAndNormalizeImageDataUrl(rawDataUrl, 'Portrait');
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.status(201).json({ avatar_url: result.dataUrl });
});

router.get('/companions', async (_req: AuthenticatedRequest, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const [companions, tableReady, specializations, migration022Status] = await Promise.all([
      getAdminCompanionsList(),
      isCompanionsTableReady(),
      getCompanionSpecializations(),
      getMigration022Status(),
    ]);
    res.json({
      companions: companions.map(toAdminCompanionRosterSummary),
      specializations,
      formulaCartridges: getFormulaCartridgesCatalogSummary(),
      migration022Status,
      tableReady,
      defaultSlugs: DEFAULT_COMPANION_PRESETS.map((p) => p.slug),
      availablePortraits: COMPANION_PORTRAIT_GALLERY,
      monogramPalettes: COMPANION_MONOGRAM_PALETTES,
      benchmarkCompanion: {
        slug: ASTRA_MOON_BENCHMARK_SLUG,
        name: 'Astra Moon (Benchmark)',
        primary_expertise: 'Modern Astrologer',
      },
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load companions' });
  }
});

// Static V2 governance, specialization taxonomy & bulk/global JSON endpoints
// IMPORTANT: Must remain registered BEFORE parameterized /companions/:id or /companions/:slug routes.

router.get('/companions/specializations', async (_req: AuthenticatedRequest, res) => {
  try {
    const specializations = await getCompanionSpecializations();
    res.json({ specializations });
  } catch (err) {
    res
      .status(500)
      .json({ error: err instanceof Error ? err.message : 'Failed to load specializations' });
  }
});

router.put('/companions/specializations', async (req: AuthenticatedRequest, res) => {
  const rawList = Array.isArray(req.body?.specializations) ? req.body.specializations : req.body;
  const result = await saveCompanionSpecializations(rawList, req.appUser?.id || null);
  if (!result.ok) {
    res.status(400).json({ error: result.error || 'Failed to save specializations' });
    return;
  }
  res.json({ ok: true, specializations: result.specializations });
});

router.get('/companions/templates', (_req: AuthenticatedRequest, res) => {
  res.json(getBlankV2Templates());
});

router.get('/companions/export/bulk', async (req: AuthenticatedRequest, res) => {
  try {
    const stage = req.query.stage === 'draft' ? 'draft' : 'published';
    const bundle = await exportBulkCompanionsBundle(stage);
    res.json(bundle);
  } catch (err) {
    res
      .status(500)
      .json({ error: err instanceof Error ? err.message : 'Failed to export bulk companions' });
  }
});

router.post('/companions/import/bulk', async (req: AuthenticatedRequest, res) => {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const rawBundle = body.bundle !== undefined ? body.bundle : req.body;
  const mode = body.mode === 'publish' ? 'publish' : 'draft';
  const dryRun = Boolean(body.dryRun);
  const confirmCoreIdentityChange = Boolean(
    body.confirmCoreIdentityChange || body.unlockCoreIdentity
  );
  const result = await importBulkCompanionsBundle(rawBundle, {
    mode,
    dryRun,
    confirmCoreIdentityChange,
    unlockCoreIdentity: confirmCoreIdentityChange,
    adminUserId: req.appUser?.id || null,
  });
  if (!result.ok) {
    res.status(400).json({ error: result.error || 'Bulk companion import failed' });
    return;
  }
  res.json(result);
});

router.get('/companions/export/global', async (_req: AuthenticatedRequest, res) => {
  try {
    const bundle = await exportGlobalCompanionBundle();
    res.json(bundle);
  } catch (err) {
    res
      .status(500)
      .json({ error: err instanceof Error ? err.message : 'Failed to export global config' });
  }
});

router.post('/companions/import/global', async (req: AuthenticatedRequest, res) => {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const rawBundle = body.bundle !== undefined ? body.bundle : req.body;
  const dryRun = Boolean(body.dryRun);
  const result = await importGlobalCompanionBundle(rawBundle, req.appUser?.id || null, { dryRun });
  if (!result.ok) {
    res.status(400).json({ error: result.error || 'Global companion config import failed' });
    return;
  }
  res.json(result);
});

router.post('/companions/test-turn', async (req: AuthenticatedRequest, res) => {
  try {
    const rawBody =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? stripUnsafeJsonKeys(req.body as Record<string, unknown>)
        : {};

    const slug = typeof rawBody.slug === 'string' ? rawBody.slug.trim() : '';
    if (!slug) {
      res.status(400).json({ error: 'Select a companion slug to test.' });
      return;
    }

    const targetStage = rawBody.targetStage === 'published' ? 'published' : 'draft';
    const messages = Array.isArray(rawBody.messages)
      ? (rawBody.messages as Array<{ role: 'user' | 'assistant'; content: string }>)
      : [];

    const draftOverride =
      rawBody.draftOverride &&
      typeof rawBody.draftOverride === 'object' &&
      !Array.isArray(rawBody.draftOverride)
        ? stripUnsafeJsonKeys(rawBody.draftOverride as Record<string, unknown>)
        : null;

    const simulation =
      rawBody.simulation &&
      typeof rawBody.simulation === 'object' &&
      !Array.isArray(rawBody.simulation)
        ? stripUnsafeJsonKeys(rawBody.simulation as Record<string, unknown>)
        : undefined;

    const compareWithStageOrSlug =
      typeof rawBody.compareWithStageOrSlug === 'string'
        ? rawBody.compareWithStageOrSlug.trim()
        : rawBody.compareWithStageOrSlug &&
          typeof rawBody.compareWithStageOrSlug === 'object' &&
          !Array.isArray(rawBody.compareWithStageOrSlug)
        ? stripUnsafeJsonKeys(rawBody.compareWithStageOrSlug as Record<string, unknown>)
        : null;

    const runLiveModel = rawBody.runLiveModel !== false;
    const executionRuntime: 'orchestrated' | 'prompt_only' =
      rawBody.executionRuntime === 'prompt_only' ? 'prompt_only' : 'orchestrated';

    const result = await executeAdminCompanionTestTurn({
      slug,
      targetStage,
      draftOverride,
      messages,
      simulation: simulation as Parameters<typeof executeAdminCompanionTestTurn>[0]['simulation'],
      compareWithStageOrSlug: compareWithStageOrSlug as Parameters<
        typeof executeAdminCompanionTestTurn
      >[0]['compareWithStageOrSlug'],
      runLiveModel,
      executionRuntime,
    });

    if (!result.ok) {
      res.status('status' in result ? result.status : 400).json({
        error: 'error' in result ? result.error : 'Test turn failed',
      });
      return;
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Companion test turn failed',
    });
  }
});

router.post('/companions', async (req: AuthenticatedRequest, res) => {
  const rawBody =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? ({ ...(req.body as Record<string, unknown>) } as Record<string, unknown>)
      : {};
  const saveAsDraft = rawBody.save_as_draft === true;
  delete rawBody.save_as_draft;

  const createPayload = saveAsDraft
    ? {
        ...rawBody,
        is_active: false,
        core_identity_locked: false,
        has_unpublished_draft: true,
      }
    : rawBody;

  const result = await upsertAdminCompanion(createPayload, {
    isNew: true,
  });
  if (!result.ok || !result.companion) {
    res.status(result.status || 400).json({ error: result.error || 'Failed to create companion' });
    return;
  }

  if (saveAsDraft) {
    const draftPayload: Record<string, unknown> = {
      ...rawBody,
      id: result.companion.id,
      slug: result.companion.slug,
      name: result.companion.name,
      is_active: false,
      core_identity_locked: false,
    };
    const draftRes = await saveCompanionDraft(
      result.companion.slug,
      draftPayload,
      req.appUser?.id,
      { enforceCoreLock: false }
    );
    if (draftRes.ok && draftRes.state) {
      res.status(201).json({
        companion: draftRes.companion || draftRes.state.companion || result.companion,
        state: draftRes.state,
      });
      return;
    }
  }

  res.status(201).json({ companion: result.companion });
});

router.post('/companions/:slug/duplicate', async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const sourceSlug = String(req.params.slug || '').trim();
  if (!sourceSlug) {
    res.status(400).json({ error: 'Source companion slug is required.' });
    return;
  }

  const [sourceStateRes, allCompanions] = await Promise.all([
    getCompanionV2EditorState(sourceSlug, { fresh: true }),
    getAdminCompanionsList(),
  ]);
  if (!sourceStateRes.ok) {
    res.status('status' in sourceStateRes ? sourceStateRes.status : 404).json({
      error: 'error' in sourceStateRes ? sourceStateRes.error : 'Companion not found.',
    });
    return;
  }

  const sourceState = sourceStateRes.state;
  const sourceSnapshotRaw =
    sourceState.has_unpublished_draft && sourceState.v2_draft_json
      ? sourceState.v2_draft_json
      : sourceState.v2_published_json;
  const cloned = stripUnsafeJsonKeys(
    JSON.parse(JSON.stringify(sourceSnapshotRaw || {})) as Record<string, unknown>
  );

  const existingSlugs = new Set(allCompanions.map((c) => c.slug.toLowerCase()));
  const baseSlug =
    String(cloned.slug || sourceState.companion.slug || 'companion')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'companion';

  let copySlug = `${baseSlug.slice(0, 58)}_copy`;
  let copyNumber = 1;
  while (existingSlugs.has(copySlug.toLowerCase())) {
    copyNumber += 1;
    const suffix = `_copy_${copyNumber}`;
    copySlug = `${baseSlug.slice(0, Math.max(2, 64 - suffix.length))}${suffix}`;
  }

  const suffixLabel = copyNumber > 1 ? ` (Copy ${copyNumber})` : ' (Copy)';
  const baseName = String(cloned.name || sourceState.companion.name || 'Companion').trim();
  const maxBaseLen = Math.max(1, 80 - suffixLabel.length);
  const copyName = `${baseName.slice(0, maxBaseLen).trim()}${suffixLabel}`;

  const rawV2 =
    cloned.personality_v2_json &&
    typeof cloned.personality_v2_json === 'object' &&
    !Array.isArray(cloned.personality_v2_json)
      ? (JSON.parse(JSON.stringify(cloned.personality_v2_json)) as Record<string, unknown>)
      : {};
  rawV2.core_identity_locked = false;

  const clonePayload: Record<string, unknown> = {
    ...cloned,
    slug: copySlug,
    legacy_id: null,
    name: copyName,
    is_active: false,
    sort_order: Math.min(99999, Math.max(0, Number(sourceState.companion.sort_order || 0) + 1)),
    published_version: 1,
    has_unpublished_draft: false,
    draft_payload_json: null,
    clear_draft: true,
    core_identity_locked: false,
    personality_v2_json: rawV2,
  };

  const created = await upsertAdminCompanion(clonePayload, {
    isNew: true,
    skipCoreIdentityCheck: true,
  });
  if (!created.ok || !created.companion) {
    res.status(created.status || 400).json({
      error: created.error || 'Failed to duplicate companion',
    });
    return;
  }

  const newStateRes = await getCompanionV2EditorState(created.companion.slug, { fresh: true });
  res.status(201).json({
    ok: true,
    companion: created.companion,
    ...(newStateRes.ok ? { state: newStateRes.state } : {}),
  });
});

router.patch('/companions/reorder', async (req: AuthenticatedRequest, res) => {
  const orderedIds = Array.isArray(req.body?.orderedIds)
    ? req.body.orderedIds.map(String)
    : [];
  const result = await reorderAdminCompanions(orderedIds);
  if (!result.ok) {
    res.status(400).json({ error: result.error || 'Failed to reorder companions' });
    return;
  }
  res.json({ reordered: true });
});

router.get('/companions/:slug/v2', async (req: AuthenticatedRequest, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const result = await getCompanionV2EditorState(String(req.params.slug || ''), { fresh: true });
  if (!result.ok) {
    res.status('status' in result ? result.status : 404).json({
      error: 'error' in result ? result.error : 'Companion not found',
    });
    return;
  }
  res.json(result.state);
});

router.put('/companions/:slug/draft', async (req: AuthenticatedRequest, res) => {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const payload =
    body.draft && typeof body.draft === 'object' && !Array.isArray(body.draft)
      ? (body.draft as Record<string, unknown>)
      : body;
  const unlockCoreIdentity = Boolean(
    body.unlockCoreIdentity || body.confirmCoreIdentityChange
  );
  const enforceCoreLock = body.enforceCoreLock === false ? false : true;

  const result = await saveCompanionDraft(
    String(req.params.slug || ''),
    payload,
    req.appUser?.id || null,
    {
      enforceCoreLock,
      confirmCoreIdentityChange: unlockCoreIdentity,
      unlockCoreIdentity,
    }
  );
  if (!result.ok) {
    res.status(result.status || 400).json({
      error: result.error || 'Failed to save draft',
      ...(result.code ? { code: result.code } : {}),
      ...(result.protectedChanges ? { protectedChanges: result.protectedChanges } : {}),
    });
    return;
  }
  res.json({ ok: true, companion: result.companion, state: result.state });
});

router.post('/companions/:slug/publish', async (req: AuthenticatedRequest, res) => {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const draftInput =
    body.draft && typeof body.draft === 'object' && !Array.isArray(body.draft)
      ? (body.draft as Record<string, unknown>)
      : undefined;
  const changeNote = typeof body.changeNote === 'string' ? body.changeNote : undefined;
  const unlockCoreIdentity = Boolean(
    body.unlockCoreIdentity || body.confirmCoreIdentityChange
  );

  const result = await publishCompanionDraft(String(req.params.slug || ''), {
    draftInput,
    changeNote,
    confirmCoreIdentityChange: unlockCoreIdentity,
    unlockCoreIdentity,
    adminUserId: req.appUser?.id || null,
  });
  if (!result.ok) {
    res.status(result.status || 400).json({
      error: result.error || 'Failed to publish companion',
      ...(result.code ? { code: result.code } : {}),
      ...(result.protectedChanges ? { protectedChanges: result.protectedChanges } : {}),
    });
    return;
  }
  res.json({ ok: true, companion: result.companion, state: result.state });
});

router.post('/companions/:slug/discard-draft', async (req: AuthenticatedRequest, res) => {
  const result = await discardCompanionDraft(String(req.params.slug || ''));
  if (!result.ok) {
    res.status(result.status || 400).json({ error: result.error || 'Failed to discard draft' });
    return;
  }
  res.json({ ok: true, companion: result.companion, state: result.state });
});

router.get('/companions/:slug/versions', async (req: AuthenticatedRequest, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const result = await listCompanionVersions(String(req.params.slug || ''));
  if (!result.ok) {
    res.status(404).json({ error: result.error || 'Companion not found' });
    return;
  }
  res.json(result);
});

router.post('/companions/:slug/rollback', async (req: AuthenticatedRequest, res) => {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const versionId = typeof body.versionId === 'string' ? body.versionId : undefined;
  const versionNumber =
    typeof body.versionNumber === 'number' && Number.isFinite(body.versionNumber)
      ? body.versionNumber
      : undefined;
  if (!versionId && versionNumber === undefined) {
    res.status(400).json({ error: 'Provide versionId or versionNumber to roll back.' });
    return;
  }
  const targetStage = body.targetStage === 'publish' ? 'publish' : 'draft';
  const unlockCoreIdentity = Boolean(
    body.unlockCoreIdentity || body.confirmCoreIdentityChange
  );
  const changeNote = typeof body.changeNote === 'string' ? body.changeNote : undefined;

  const result = await rollbackCompanionToVersion(
    String(req.params.slug || ''),
    { versionId, versionNumber },
    {
      targetStage,
      confirmCoreIdentityChange: unlockCoreIdentity,
      unlockCoreIdentity,
      changeNote,
      adminUserId: req.appUser?.id || null,
    }
  );
  if (!result.ok) {
    res.status(result.status || 400).json({
      error: result.error || 'Failed to rollback companion',
      ...(result.code ? { code: result.code } : {}),
      ...(result.protectedChanges ? { protectedChanges: result.protectedChanges } : {}),
    });
    return;
  }
  res.json({
    ok: true,
    companion: result.companion,
    state: result.state,
    restoredVersion: result.restoredVersion,
  });
});

router.post('/companions/:slug/capsule/compile', async (req: AuthenticatedRequest, res) => {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const overrides =
    body.draft && typeof body.draft === 'object' && !Array.isArray(body.draft)
      ? (body.draft as Record<string, unknown>)
      : body;
  const useAi = Boolean(body.useAi);
  const result = await compileCompanionCapsule(String(req.params.slug || ''), overrides, {
    useAi,
  });
  if (!result.ok) {
    res.status(result.status || 400).json({ error: result.error || 'Failed to compile capsule' });
    return;
  }
  res.json(result);
});

router.get('/companions/:slug/export', async (req: AuthenticatedRequest, res) => {
  const stage = req.query.stage === 'draft' ? 'draft' : 'published';
  const result = await exportSingleCompanionBundle(String(req.params.slug || ''), stage);
  if (!result.ok || !result.bundle) {
    res.status(404).json({ error: result.error || 'Companion not found' });
    return;
  }
  res.json(result.bundle);
});

router.post('/companions/:slug/import', async (req: AuthenticatedRequest, res) => {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const rawBundle = body.bundle !== undefined ? body.bundle : req.body;
  const mode = body.mode === 'publish' ? 'publish' : 'draft';
  const dryRun = Boolean(body.dryRun);
  const unlockCoreIdentity = Boolean(
    body.unlockCoreIdentity || body.confirmCoreIdentityChange
  );
  const targetSlug = String(req.params.slug || '').trim();
  const result = await importSingleCompanionBundle(rawBundle, {
    mode,
    targetId: targetSlug === '__new__' ? undefined : targetSlug,
    dryRun,
    confirmCoreIdentityChange: unlockCoreIdentity,
    unlockCoreIdentity,
    adminUserId: req.appUser?.id || null,
  });
  if (!result.ok) {
    res.status(result.status || 400).json({
      error: result.error || 'Failed to import companion JSON',
      ...(result.code ? { code: result.code } : {}),
      ...(result.protectedChanges ? { protectedChanges: result.protectedChanges } : {}),
    });
    return;
  }
  res.json(result);
});

router.put('/companions/:id', async (req: AuthenticatedRequest, res) => {
  const result = await upsertAdminCompanion((req.body || {}) as Record<string, unknown>, {
    isNew: false,
    targetId: String(req.params.id || ''),
  });
  if (!result.ok) {
    res.status(result.status || 400).json({
      error: result.error || 'Failed to update companion',
      ...(result.code ? { code: result.code } : {}),
      ...(result.protectedChanges ? { protectedChanges: result.protectedChanges } : {}),
    });
    return;
  }
  res.json({ companion: result.companion });
});

router.post('/companions/:slug/reset', async (req: AuthenticatedRequest, res) => {
  const result = await resetAdminCompanionToDefault(String(req.params.slug || ''));
  if (!result.ok) {
    res.status(result.status || 400).json({ error: result.error || 'Failed to reset companion' });
    return;
  }
  res.json({ companion: result.companion });
});

router.delete('/companions/:id', async (req: AuthenticatedRequest, res) => {
  const result = await deleteAdminCompanion(String(req.params.id || ''));
  if (!result.ok) {
    res.status(result.status || 400).json({ error: result.error || 'Failed to delete companion' });
    return;
  }
  res.json({ deleted: true });
});

router.post('/reports/recover-stale', async (req: AuthenticatedRequest, res) => {
  try {
    const rawLimit = Number(req.body?.limit);
    const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(100, Math.round(rawLimit))) : 25;
    const autoEnqueue = req.body?.autoEnqueue !== false;
    const { recoverStaleReportOrders } = await import('../workers/reportWorker');
    const summary = await recoverStaleReportOrders({ limit, autoEnqueue });
    res.json({ ok: true, ...summary });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to recover stale report orders',
    });
  }
});

// ============================================================================
// Phase 06 — Admin Notification Centre (strictly behind requireAuth + requireAdmin)
// ============================================================================

router.get('/notifications/status', async (_req: AuthenticatedRequest, res) => {
  try {
    const [
      { getNotificationBrandSettings, isNotificationEmailAvailable, listNotificationTemplates },
      { getDefaultFromEmail },
    ] = await Promise.all([
      import('../services/notifications'),
      import('../services/email'),
    ]);
    const [{ migrationApplied }, brand] = await Promise.all([
      listNotificationTemplates(),
      getNotificationBrandSettings(),
    ]);
    res.json({
      resendConfigured: isNotificationEmailAvailable(),
      senderFrom: getDefaultFromEmail(),
      migrationApplied,
      brand,
      idempotencyNote:
        'Resend Idempotency-Key deduplicates retries within Resend’s retention window. Durable delivery state is tracked in notification_delivery_logs; this does not guarantee external exactly-once inbox delivery.',
      supabaseAuthNote:
        'Supabase Auth emails (magic links, password resets, OAuth confirmation) remain inside Supabase Auth. Coordinate branding and sender domain settings in the Supabase dashboard.',
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load notification status',
    });
  }
});

router.get('/notifications/templates', async (_req: AuthenticatedRequest, res) => {
  try {
    const { isNotificationEmailAvailable, listNotificationTemplates } = await import(
      '../services/notifications'
    );
    const out = await listNotificationTemplates();
    res.json({
      ...out,
      resendConfigured: isNotificationEmailAvailable(),
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load notification templates',
    });
  }
});

router.put('/notifications/templates/:eventKey', async (req: AuthenticatedRequest, res) => {
  try {
    const { isLifecycleEventKey } = await import('../../lib/notifications');
    const eventKey = String(req.params.eventKey || '').trim();
    if (!isLifecycleEventKey(eventKey)) {
      res.status(400).json({ error: `Unknown lifecycle event key: ${eventKey}` });
      return;
    }

    const { updateNotificationTemplate } = await import('../services/notifications');
    const body = (req.body || {}) as Record<string, unknown>;
    const out = await updateNotificationTemplate({
      eventKey,
      updatedBy: req.appUser!.id,
      patch: {
        ...(typeof body.subject_template === 'string'
          ? { subject_template: body.subject_template }
          : {}),
        ...(typeof body.body_html_template === 'string'
          ? { body_html_template: body.body_html_template }
          : {}),
        ...(typeof body.body_text_template === 'string'
          ? { body_text_template: body.body_text_template }
          : {}),
        ...(body.cta_label === null || typeof body.cta_label === 'string'
          ? { cta_label: body.cta_label as string | null }
          : {}),
        ...(body.cta_route_template === null || typeof body.cta_route_template === 'string'
          ? { cta_route_template: body.cta_route_template as string | null }
          : {}),
        ...(body.sender_name_override === null || typeof body.sender_name_override === 'string'
          ? { sender_name_override: body.sender_name_override as string | null }
          : {}),
        ...(body.sender_email_override === null || typeof body.sender_email_override === 'string'
          ? { sender_email_override: body.sender_email_override as string | null }
          : {}),
        ...(body.reply_to_override === null || typeof body.reply_to_override === 'string'
          ? { reply_to_override: body.reply_to_override as string | null }
          : {}),
        ...(typeof body.is_enabled === 'boolean' ? { is_enabled: body.is_enabled } : {}),
        ...(typeof body.email_enabled === 'boolean' ? { email_enabled: body.email_enabled } : {}),
        ...(typeof body.inbox_enabled === 'boolean' ? { inbox_enabled: body.inbox_enabled } : {}),
        ...(typeof body.moment_enabled === 'boolean'
          ? { moment_enabled: body.moment_enabled }
          : {}),
      },
    });

    if (!out.ok) {
      res.status(400).json({ error: out.error || 'Failed to update notification template' });
      return;
    }

    res.json({ ok: true, template: out.template });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to update notification template',
    });
  }
});

router.post('/notifications/templates/:eventKey/preview', async (req: AuthenticatedRequest, res) => {
  try {
    const { isLifecycleEventKey } = await import('../../lib/notifications');
    const eventKey = String(req.params.eventKey || '').trim();
    if (!isLifecycleEventKey(eventKey)) {
      res.status(400).json({ error: `Unknown lifecycle event key: ${eventKey}` });
      return;
    }

    const {
      getNotificationBrandSettings,
      getNotificationTemplate,
      renderNotificationPreview,
    } = await import('../services/notifications');
    const [template, brand] = await Promise.all([
      getNotificationTemplate(eventKey),
      getNotificationBrandSettings(),
    ]);

    const body = (req.body || {}) as {
      vars?: Record<string, string | number | boolean | null | undefined>;
      draft?: {
        subject_template?: string;
        body_html_template?: string;
        body_text_template?: string;
        cta_label?: string | null;
        cta_route_template?: string | null;
      };
    };

    const effectiveTemplate = {
      ...template,
      ...(typeof body.draft?.subject_template === 'string'
        ? { subject_template: body.draft.subject_template }
        : {}),
      ...(typeof body.draft?.body_html_template === 'string'
        ? { body_html_template: body.draft.body_html_template }
        : {}),
      ...(typeof body.draft?.body_text_template === 'string'
        ? { body_text_template: body.draft.body_text_template }
        : {}),
      ...(body.draft?.cta_label !== undefined ? { cta_label: body.draft.cta_label } : {}),
      ...(body.draft?.cta_route_template !== undefined
        ? { cta_route_template: body.draft.cta_route_template }
        : {}),
    };

    const preview = renderNotificationPreview({
      template: effectiveTemplate,
      brand,
      vars: {
        userName: req.appUser?.full_name || 'Admin Reviewer',
        profileName: 'Sample Birth Chart',
        reportTitle: 'Sample Consultation',
        traditionLabel: 'Western Astrology',
        category: 'Guidance',
        orderId: 'preview-order-id',
        referenceId: 'preview-ref-id',
        amountFormatted: '$5.00',
        creditsAmount: '5,000',
        activationPrice: '$5.00',
        packageLabel: 'Sample Pack',
        currency: 'USD',
        amountPaid: '10.00',
        refundStatusText: 'Preview notice — no balance was modified.',
        reason: 'Sample operator preview.',
        supportEmail: brand.support_email,
        ...(body.vars || {}),
      },
      appUrl: `${req.protocol}://${req.get('host') || 'app.cosmiccouncil.chat'}`,
    });

    res.json({ ok: true, preview });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to render template preview',
    });
  }
});

router.post('/notifications/templates/:eventKey/test-send', async (req: AuthenticatedRequest, res) => {
  try {
    const { isLifecycleEventKey } = await import('../../lib/notifications');
    const eventKey = String(req.params.eventKey || '').trim();
    if (!isLifecycleEventKey(eventKey)) {
      res.status(400).json({ error: `Unknown lifecycle event key: ${eventKey}` });
      return;
    }

    const adminEmail = req.appUser?.email?.trim();
    if (!adminEmail) {
      res.status(400).json({ error: 'Authenticated admin account has no email address.' });
      return;
    }

    const { sendAdminTemplateTestEmail } = await import('../services/notifications');
    // Security guarantee: strictly sends ONLY to req.appUser.email (ignores any body.to override).
    const out = await sendAdminTemplateTestEmail({
      eventKey,
      adminUserId: req.appUser!.id,
      adminEmail,
      adminName: req.appUser?.full_name || null,
      appUrl: `${req.protocol}://${req.get('host') || 'app.cosmiccouncil.chat'}`,
    });

    res.json(out);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to send test email',
    });
  }
});

router.get('/notifications/logs', async (req: AuthenticatedRequest, res) => {
  try {
    const { listNotificationDeliveryLogs } = await import('../services/notifications');
    const out = await listNotificationDeliveryLogs({
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      eventKey: typeof req.query.eventKey === 'string' ? req.query.eventKey : undefined,
      fromDate: typeof req.query.fromDate === 'string' ? req.query.fromDate : undefined,
      toDate: typeof req.query.toDate === 'string' ? req.query.toDate : undefined,
      limit: Number(req.query.limit) || 50,
    });
    res.json(out);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load delivery logs',
    });
  }
});

router.get('/notifications/brand-settings', async (_req: AuthenticatedRequest, res) => {
  try {
    const { getNotificationBrandSettings, isNotificationEmailAvailable } = await import(
      '../services/notifications'
    );
    const settings = await getNotificationBrandSettings();
    res.json({ settings, resendConfigured: isNotificationEmailAvailable() });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load brand settings',
    });
  }
});

router.put('/notifications/brand-settings', async (req: AuthenticatedRequest, res) => {
  try {
    const { updateNotificationBrandSettings } = await import('../services/notifications');
    const body = (req.body || {}) as Record<string, unknown>;
    const out = await updateNotificationBrandSettings({
      sender_name: typeof body.sender_name === 'string' ? body.sender_name : undefined,
      sender_email: typeof body.sender_email === 'string' ? body.sender_email : undefined,
      reply_to_email:
        body.reply_to_email === null || typeof body.reply_to_email === 'string'
          ? (body.reply_to_email as string | null)
          : undefined,
      support_email: typeof body.support_email === 'string' ? body.support_email : undefined,
      footer_text: typeof body.footer_text === 'string' ? body.footer_text : undefined,
      updatedBy: req.appUser!.id,
    });
    if (!out.ok) {
      res.status(400).json({ error: out.error || 'Failed to save brand settings' });
      return;
    }
    res.json({ ok: true, settings: out.settings });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to save brand settings',
    });
  }
});

// ============================================================================
// "What it means" — Admin Config & Privacy-Safe Cost Telemetry
// (Behind existing router.use(requireAuth, requireAdmin) guard)
// ============================================================================
router.get('/subject-interpretations/config', async (_req: AuthenticatedRequest, res) => {
  try {
    const {
      getChatbotConfig,
      getSubjectInterpretationConfig,
      sanitizeAdaptiveCiConfig,
    } = await import('../services/platformSettings');
    const [config, chatbotCfg] = await Promise.all([
      getSubjectInterpretationConfig(),
      getChatbotConfig(),
    ]);
    const adaptive = sanitizeAdaptiveCiConfig(chatbotCfg.adaptive_ci_config);
    res.json({
      ok: true,
      config,
      inherited: {
        masterPromptSlug: (adaptive.master_prompt_slug || 'aci_master').trim(),
        generalModifierSlug: (adaptive.general_cartridge_slug || 'aci_general').trim(),
        temporalModifierSlug: (adaptive.temporal_modifier_slug || 'aci_temporal').trim(),
      },
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load What it means configuration.',
    });
  }
});

router.put('/subject-interpretations/config', async (req: AuthenticatedRequest, res) => {
  try {
    const { saveSubjectInterpretationConfig } = await import('../services/platformSettings');
    const out = await saveSubjectInterpretationConfig(req.body || {}, req.appUser!.id);
    if (!out.ok) {
      res.status(out.code === 'COMMERCIAL_PRICE_REQUIRED' ? 400 : 500).json({
        error: out.error,
        code: out.code || 'CONFIG_SAVE_FAILED',
      });
      return;
    }
    invalidateAllPlatformCaches();
    res.json({ ok: true, config: out.config });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to save What it means configuration.',
    });
  }
});

router.get('/subject-interpretations/telemetry', async (_req: AuthenticatedRequest, res) => {
  try {
    const { getSubjectInterpretationTelemetrySummary } = await import(
      '../services/subjectInterpretations'
    );
    const summary = await getSubjectInterpretationTelemetrySummary();
    res.json({ ok: true, summary });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load What it means telemetry.',
    });
  }
});

router.get('/subject-interpretations/runs', async (req: AuthenticatedRequest, res) => {
  try {
    const {
      SubjectInterpretationHttpError,
      listSubjectInterpretationRunsForAdmin,
    } = await import('../services/subjectInterpretations');
    const status = typeof req.query.status === 'string' ? req.query.status : null;
    const scope = typeof req.query.scope === 'string' ? req.query.scope : null;
    const adminOnly = req.query.adminOnly === 'true' || req.query.adminOnly === '1';
    const limit = Number(req.query.limit || 30);
    const offset = Number(req.query.offset || 0);
    try {
      const out = await listSubjectInterpretationRunsForAdmin({
        status,
        scope,
        adminOnly: adminOnly ? true : null,
        limit: Number.isFinite(limit) ? limit : 30,
        offset: Number.isFinite(offset) ? offset : 0,
      });
      res.json({ ok: true, ...out });
    } catch (innerErr) {
      if (innerErr instanceof SubjectInterpretationHttpError) {
        res.status(innerErr.status).json({ error: innerErr.message, code: innerErr.code });
        return;
      }
      throw innerErr;
    }
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load What it means runs.',
    });
  }
});

router.get('/subject-interpretations/runs/:id/inspector', async (req: AuthenticatedRequest, res) => {
  try {
    const {
      SubjectInterpretationHttpError,
      getSubjectInterpretationInspectorForAdmin,
    } = await import('../services/subjectInterpretations');
    const privacySafe = req.query.privacySafe === 'true' || req.query.privacySafe === '1';
    try {
      const out = await getSubjectInterpretationInspectorForAdmin({
        interpretationId: req.params.id,
        privacySafe,
      });
      res.json({ ok: true, ...out });
    } catch (innerErr) {
      if (innerErr instanceof SubjectInterpretationHttpError) {
        res.status(innerErr.status).json({ error: innerErr.message, code: innerErr.code });
        return;
      }
      throw innerErr;
    }
  } catch (err) {
    res.status(500).json({
      error:
        err instanceof Error ? err.message : 'Failed to load What it means Inspector payload.',
    });
  }
});

// =============================================================================
// GLOBAL UI APPEARANCE (SIDEBAR THEME)
// =============================================================================
router.get('/appearance', async (_req, res) => {
  try {
    const { getUiAppearanceConfig } = await import('../services/platformSettings');
    const config = await getUiAppearanceConfig();
    res.json({ config });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load appearance settings.',
    });
  }
});

router.put('/appearance', async (req: AuthenticatedRequest, res) => {
  try {
    const rawTheme = req.body?.sidebar_theme;
    if (rawTheme !== 'dark_obsidian' && rawTheme !== 'warm_parchment') {
      res.status(400).json({
        error: 'sidebar_theme must be either "dark_obsidian" or "warm_parchment".',
      });
      return;
    }
    const { saveUiAppearanceConfig } = await import('../services/platformSettings');
    const saved = await saveUiAppearanceConfig(
      { sidebar_theme: rawTheme },
      req.appUser?.id || null
    );
    if (!saved.ok) {
      res.status(500).json({ error: saved.error });
      return;
    }
    res.json({ ok: true, config: saved.config });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to save appearance settings.',
    });
  }
});

// =============================================================================
// DESIGN CONTROL CENTRE & GOVERNANCE REGISTRY (reuses public.platform_settings)
// =============================================================================
router.get('/design-governance', async (_req: AuthenticatedRequest, res) => {
  try {
    const fsMod = await import('node:fs');
    const pathMod = await import('node:path');
    const {
      computeRegistryChecksum,
      computeSyncState,
      createSeedDesignGovernanceRegistry,
    } = await import('../../lib/designGovernance');
    const { readPlatformSettingJson } = await import('../services/platformSettings');

    const repoPath = pathMod.resolve(process.cwd(), 'docs', 'design-governance.json');
    let repoRegistry = createSeedDesignGovernanceRegistry();
    if (fsMod.existsSync(repoPath)) {
      try {
        const parsed = JSON.parse(fsMod.readFileSync(repoPath, 'utf8'));
        if (parsed && Array.isArray(parsed.items)) {
          repoRegistry = parsed;
        }
      } catch {
        // Fallback to seed safely
      }
    }
    const repoChecksum = repoRegistry.checksum || computeRegistryChecksum(repoRegistry);
    const dbRaw = await readPlatformSettingJson<typeof repoRegistry>('design_governance_registry');
    const hasDb = Boolean(dbRaw && Array.isArray(dbRaw.items));
    const dbRegistry = hasDb ? (dbRaw as typeof repoRegistry) : null;
    const dbChecksum = dbRegistry ? dbRegistry.checksum || computeRegistryChecksum(dbRegistry) : null;
    const { syncState, driftDetails } = computeSyncState({
      dbVersion: dbRegistry ? dbRegistry.registryVersion : null,
      dbChecksum,
      repoVersion: repoRegistry.registryVersion,
      repoChecksum,
    });
    const activeRegistry =
      dbRegistry && (!repoRegistry || dbRegistry.registryVersion >= repoRegistry.registryVersion)
        ? dbRegistry
        : repoRegistry;

    res.json({
      registry: activeRegistry,
      syncState,
      storageSource: dbRegistry ? 'platform_settings' : 'repo_file',
      dbVersion: dbRegistry?.registryVersion ?? null,
      repoVersion: repoRegistry.registryVersion,
      dbChecksum,
      repoChecksum,
      driftDetails,
      supabaseAvailable: Boolean(getSupabaseAdmin()),
      devRepoWriteAllowed: process.env.NODE_ENV !== 'production',
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load design governance registry.',
    });
  }
});

router.post('/design-governance/decisions', async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.appUser?.id) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const fsMod = await import('node:fs');
    const pathMod = await import('node:path');
    const {
      applyDecisionBatch,
      computeRegistryChecksum,
      computeSyncState,
      createSeedDesignGovernanceRegistry,
    } = await import('../../lib/designGovernance');
    const { readPlatformSettingJson, savePlatformSetting } = await import('../services/platformSettings');

    const repoPath = pathMod.resolve(process.cwd(), 'docs', 'design-governance.json');
    let repoRegistry = createSeedDesignGovernanceRegistry();
    if (fsMod.existsSync(repoPath)) {
      try {
        const parsed = JSON.parse(fsMod.readFileSync(repoPath, 'utf8'));
        if (parsed && Array.isArray(parsed.items)) repoRegistry = parsed;
      } catch {
        // Fallback safely
      }
    }
    const dbRaw = await readPlatformSettingJson<typeof repoRegistry>('design_governance_registry');
    const current = dbRaw && Array.isArray(dbRaw.items) ? (dbRaw as typeof repoRegistry) : repoRegistry;

    const actor = req.appUser.full_name || req.appUser.email || req.appUser.id;
    const outcome = applyDecisionBatch({
      current,
      submission: req.body,
      actor,
      source: 'db',
    });
    if (!outcome.ok) {
      const status = outcome.code === 'VERSION_CONFLICT' || outcome.code === 'STALE_REVISION' ? 409 : 400;
      res.status(status).json({ error: outcome.message, code: outcome.code, currentVersion: current.registryVersion });
      return;
    }

    const saved = await savePlatformSetting('design_governance_registry', outcome.next, req.appUser.id);
    if (!saved.ok) {
      res.status(503).json({ error: saved.error || 'Failed to save design decisions.' });
      return;
    }

    const repoChecksum = repoRegistry.checksum || computeRegistryChecksum(repoRegistry);
    const { syncState, driftDetails } = computeSyncState({
      dbVersion: outcome.next.registryVersion,
      dbChecksum: outcome.next.checksum,
      repoVersion: repoRegistry.registryVersion,
      repoChecksum,
    });

    res.json({
      ok: true,
      updatedCount: outcome.updatedCount,
      registry: outcome.next,
      syncState,
      storageSource: 'platform_settings',
      dbVersion: outcome.next.registryVersion,
      repoVersion: repoRegistry.registryVersion,
      dbChecksum: outcome.next.checksum,
      repoChecksum,
      driftDetails,
      supabaseAvailable: true,
      devRepoWriteAllowed: process.env.NODE_ENV !== 'production',
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to save design decisions.',
    });
  }
});

router.get('/design-governance/export', async (_req: AuthenticatedRequest, res) => {
  try {
    const fsMod = await import('node:fs');
    const pathMod = await import('node:path');
    const { createSeedDesignGovernanceRegistry } = await import('../../lib/designGovernance');
    const { readPlatformSettingJson } = await import('../services/platformSettings');
    const repoPath = pathMod.resolve(process.cwd(), 'docs', 'design-governance.json');
    let repoRegistry = createSeedDesignGovernanceRegistry();
    if (fsMod.existsSync(repoPath)) {
      try {
        const parsed = JSON.parse(fsMod.readFileSync(repoPath, 'utf8'));
        if (parsed && Array.isArray(parsed.items)) repoRegistry = parsed;
      } catch {
        // ignore
      }
    }
    const dbRaw = await readPlatformSettingJson<typeof repoRegistry>('design_governance_registry');
    const payload = dbRaw && Array.isArray(dbRaw.items) ? dbRaw : repoRegistry;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="design-governance.json"');
    res.send(JSON.stringify(payload, null, 2) + '\n');
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to export design governance snapshot.',
    });
  }
});

router.post('/design-governance/sync-to-repo', async (req: AuthenticatedRequest, res) => {
  if (process.env.NODE_ENV === 'production') {
    res.status(403).json({ error: 'Repository snapshot write is restricted to development environments.' });
    return;
  }
  try {
    const fsMod = await import('node:fs');
    const pathMod = await import('node:path');
    const { createSeedDesignGovernanceRegistry } = await import('../../lib/designGovernance');
    const { readPlatformSettingJson } = await import('../services/platformSettings');

    const repoPath = pathMod.resolve(process.cwd(), 'docs', 'design-governance.json');
    const dbRaw = await readPlatformSettingJson<ReturnType<typeof createSeedDesignGovernanceRegistry>>(
      'design_governance_registry'
    );
    const payload = dbRaw && Array.isArray(dbRaw.items) ? dbRaw : null;
    if (!payload) {
      res.status(400).json({ error: 'No database registry found to sync.' });
      return;
    }
    if (fsMod.existsSync(repoPath) && !req.body?.force) {
      const existing = JSON.parse(fsMod.readFileSync(repoPath, 'utf8'));
      if (Number(existing?.registryVersion || 0) > payload.registryVersion) {
        res.status(409).json({
          error: `Refusing to overwrite newer repo snapshot (v${existing.registryVersion}) with older DB version (v${payload.registryVersion}).`,
          code: 'REPO_NEWER',
        });
        return;
      }
    }
    fsMod.writeFileSync(repoPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
    res.json({ ok: true, syncedVersion: payload.registryVersion, checksum: payload.checksum });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to sync governance snapshot to repository.',
    });
  }
});

export default router;
