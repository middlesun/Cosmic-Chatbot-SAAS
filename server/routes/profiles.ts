import { Router } from 'express';
import { scheduleBackgroundTask } from '../lib/backgroundTask';
import { logger } from '../lib/logger';
import { dispatchPreparationQueueWakeupNonBlocking } from '../lib/prepQueueDispatch';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import {
  geocodeBirthLocation,
  isAstrologyApiConfigured,
  getOrFetchDailyTransits,
  resolveHistoricalTimezoneOffset,
  searchBirthPlaces,
} from '../services/astrologyApi';
import {
  getAstrologyProviderCatalogEntry,
  isAstrologyProviderEnvConfigured,
} from '../services/astrologyProviders/registry';
import {
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  invalidateProfileChartIntelligenceCache,
} from '../services/chartIntelligence';
import { compileBirthChart, enrichCompiledChart, type CompiledChartData } from '../services/chartCompiler';
import { rewardReferralIfEligible } from '../services/referralReward';
import {
  checkDuplicateChartAbuse,
  checkRateLimit,
  computeChartFingerprint,
} from '../services/abuseGuard';
import {
  DEFAULT_CHART_ACTIVATION_CREDITS,
  DEFAULT_MAX_PROFILES_PER_ACCOUNT,
  getBirthChartConversionConfig,
  getPricingConfig,
} from '../services/platformSettings';
import {
  detectSubstantiveBirthDetailChanges,
  resolveChartEntitlementState,
} from '../../lib/chartEntitlements';
import { emitChartLifecycleEvent } from '../services/chartLifecycleEvents';
import {
  mergeLifeContextPatch,
  sanitizeAnalystNotes,
  sanitizeDeepProfile,
  sanitizeLifeContext,
  type LifeContextData,
} from '../services/lifeContextGuard';
import {
  buildNatalTruthDossierLayerA,
  buildWesternTruthDossier,
  compileNatalTruthDossier,
  compileNatalTruthDossierSafe,
  computeBirthSignature,
  CURRENT_NATAL_DOSSIER_VERSION,
  type CompileDossierSafeResult,
  type NatalTruthDossierV1,
} from '../services/natalDossier';

const router = Router();

const inFlightDossierRecomputes = new Map<string, Promise<CompileDossierSafeResult>>();

export async function executeCoalescedDossierRecompute(params: {
  profileId: string;
  birthSignature: string;
  methodologyVersion: number;
  task: () => Promise<CompileDossierSafeResult>;
}): Promise<{ outcome: CompileDossierSafeResult; coalesced: boolean }> {
  const key = `${params.profileId}:${params.birthSignature}:${params.methodologyVersion}`;
  const existing = inFlightDossierRecomputes.get(key);
  if (existing) {
    const outcome = await existing;
    return { outcome, coalesced: true };
  }

  const promise = (async () => {
    try {
      return await params.task();
    } finally {
      inFlightDossierRecomputes.delete(key);
    }
  })();

  inFlightDossierRecomputes.set(key, promise);
  const outcome = await promise;
  return { outcome, coalesced: false };
}

const DEFAULT_PROFILE_LIMIT = DEFAULT_MAX_PROFILES_PER_ACCOUNT;

// Default one-time activation fee ($5.00 = 5,000 internal units); Admin-configurable via platform_settings
const TIER_ACTIVATION_CREDITS: Record<string, number> = {
  personal: DEFAULT_CHART_ACTIVATION_CREDITS,
  pro: DEFAULT_CHART_ACTIVATION_CREDITS,
  guru: DEFAULT_CHART_ACTIVATION_CREDITS,
};

// In-process concurrency lock so simultaneous clicks/requests never double-charge the same profile
const inFlightProfileActivations = new Map<
  string,
  Promise<{ status: number; body: Record<string, unknown> }>
>();

const BASE_PROFILE_SUMMARY_COLUMNS =
  'id, user_id, name, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, gender, relationship, birth_chart_pdf_url, is_activated, activated_at, created_at, updated_at';

const V2_PROFILE_SUMMARY_COLUMNS =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, gender, relationship, birth_chart_pdf_url, is_activated, activated_at, created_at, updated_at';

const V3_PROFILE_SUMMARY_COLUMNS =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, current_city, current_state, current_country, current_timezone_offset, latitude, longitude, timezone_offset, gender, relationship, birth_chart_pdf_url, is_activated, activated_at, created_at, updated_at';

const PROFILE_SUMMARY_COLUMNS =
  'id, user_id, name, short_name, is_default, is_starred, tags, birth_date, birth_time, birth_city, birth_state, birth_country, current_city, current_state, current_country, current_timezone_offset, latitude, longitude, timezone_offset, gender, relationship, birth_chart_pdf_url, is_activated, activated_at, created_at, updated_at';

// CRITICAL EGRESS GUARD: Summary columns NEVER select chart_json, chart_text_context, or natal_truth_dossier_json
const VEDIC_PROFILE_SUMMARY_COLUMNS =
  `${PROFILE_SUMMARY_COLUMNS}, life_context_json, life_context_completeness, natal_dossier_version`;

const PROFILE_DETAIL_COLUMNS = `${PROFILE_SUMMARY_COLUMNS}, chart_json`;
const VEDIC_PROFILE_DETAIL_COLUMNS = `${VEDIC_PROFILE_SUMMARY_COLUMNS}, chart_json, natal_truth_dossier_json`;
const VEDIC_PROFILE_CONTEXT_COLUMNS = `${VEDIC_PROFILE_SUMMARY_COLUMNS}, deep_profile_json, analyst_notes_json`;
const VEDIC_PROFILE_DEEP_DETAIL_COLUMNS = `${VEDIC_PROFILE_DETAIL_COLUMNS}, deep_profile_json, analyst_notes_json`;

function withEmptyCurrentLocation<T extends Record<string, unknown>>(row: T): T & {
  current_city: null;
  current_state: null;
  current_country: null;
  current_timezone_offset: null;
} {
  return {
    ...row,
    current_city: null,
    current_state: null,
    current_country: null,
    current_timezone_offset: null,
  };
}

function withDefaultMetaFields<T extends Record<string, unknown>>(row: T): T & {
  is_starred: boolean;
  tags: string[];
  life_context_json: Record<string, unknown>;
  life_context_completeness: number;
  natal_dossier_version: number;
} {
  const rawCtx = row.life_context_json;
  const safeCtx =
    rawCtx && typeof rawCtx === 'object' && !Array.isArray(rawCtx)
      ? (rawCtx as Record<string, unknown>)
      : {};
  return {
    ...row,
    is_starred: typeof row.is_starred === 'boolean' ? row.is_starred : false,
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    life_context_json: safeCtx,
    life_context_completeness:
      typeof row.life_context_completeness === 'number' ? row.life_context_completeness : 0,
    natal_dossier_version:
      typeof row.natal_dossier_version === 'number' ? row.natal_dossier_version : 0,
    ...(Object.prototype.hasOwnProperty.call(row, 'deep_profile_json')
      ? {
          deep_profile_json:
            row.deep_profile_json &&
            typeof row.deep_profile_json === 'object' &&
            !Array.isArray(row.deep_profile_json)
              ? (row.deep_profile_json as Record<string, unknown>)
              : {},
        }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(row, 'analyst_notes_json')
      ? {
          analyst_notes_json: Array.isArray(row.analyst_notes_json)
            ? row.analyst_notes_json
            : [],
        }
      : {}),
  };
}

function normalizeProfileTags(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of raw) {
    const t = String(item ?? '').trim().slice(0, 24);
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(t);
    if (cleaned.length >= 10) break;
  }
  return cleaned;
}

router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  let rows: Array<Record<string, unknown>> = [];

  const vedicPrimaryRes = await supabaseAdmin
    .from('profiles')
    .select(VEDIC_PROFILE_SUMMARY_COLUMNS)
    .eq('user_id', req.appUser.id)
    .order('created_at', { ascending: false });

  if (!vedicPrimaryRes.error && vedicPrimaryRes.data) {
    rows = (vedicPrimaryRes.data || []).map((r) =>
      withDefaultMetaFields(r as unknown as Record<string, unknown>)
    );
  } else {
    const primaryRes = await supabaseAdmin
      .from('profiles')
      .select(PROFILE_SUMMARY_COLUMNS)
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false });

    if (primaryRes.error) {
      const v3Res = await supabaseAdmin
        .from('profiles')
        .select(V3_PROFILE_SUMMARY_COLUMNS)
        .eq('user_id', req.appUser.id)
        .order('created_at', { ascending: false });

      if (!v3Res.error && v3Res.data) {
        rows = (v3Res.data as Array<Record<string, unknown>>).map((r) => withDefaultMetaFields(r));
      } else {
        const v2Res = await supabaseAdmin
          .from('profiles')
          .select(V2_PROFILE_SUMMARY_COLUMNS)
          .eq('user_id', req.appUser.id)
          .order('created_at', { ascending: false });

        if (!v2Res.error && v2Res.data) {
          rows = (v2Res.data as Array<Record<string, unknown>>).map((r) =>
            withDefaultMetaFields(withEmptyCurrentLocation(r))
          );
        } else {
          const fallbackRes = await supabaseAdmin
            .from('profiles')
            .select(BASE_PROFILE_SUMMARY_COLUMNS)
            .eq('user_id', req.appUser.id)
            .order('created_at', { ascending: false });

          if (fallbackRes.error) {
            res.status(500).json({ error: 'Failed to load profiles' });
            return;
          }
          rows = (fallbackRes.data || []).map((r) =>
            withDefaultMetaFields(
              withEmptyCurrentLocation({
                ...r,
                short_name: null,
                is_default: false,
              })
            )
          );
        }
      }
    } else {
      rows = (primaryRes.data || []).map((r) =>
        withDefaultMetaFields(r as unknown as Record<string, unknown>)
      );
    }
  }

  // Attach Council-only conversation metadata per profile (zero heavy columns)
  const councilByProfile = new Map<string, { count: number; latestId: string }>();
  try {
    const convRes = await supabaseAdmin
      .from('conversations')
      .select('id, profile_id, pillar, updated_at')
      .eq('user_id', req.appUser.id)
      .not('profile_id', 'is', null)
      .order('updated_at', { ascending: false });

    let convRows: Array<{ id: string; profile_id: string | null; pillar?: string | null }> = [];
    if (!convRes.error && convRes.data) {
      convRows = convRes.data as Array<{ id: string; profile_id: string | null; pillar?: string | null }>;
    } else {
      const convFallback = await supabaseAdmin
        .from('conversations')
        .select('id, profile_id, updated_at')
        .eq('user_id', req.appUser.id)
        .not('profile_id', 'is', null)
        .order('updated_at', { ascending: false });
      convRows = (convFallback.data || []) as Array<{ id: string; profile_id: string | null }>;
    }

    for (const c of convRows) {
      if (!c.profile_id) continue;
      if (c.pillar === 'companion' || c.pillar === 'clarity') continue;
      const existing = councilByProfile.get(c.profile_id);
      if (!existing) {
        councilByProfile.set(c.profile_id, { count: 1, latestId: c.id });
      } else {
        existing.count += 1;
      }
    }
  } catch {
    // Non-fatal fallback
  }

  // Lightweight preparation status lookup (zero heavy JSON columns)
  const prepStatusByProfile = new Map<string, string>();
  const profileIds = rows.map((r) => String(r.id)).filter(Boolean);
  if (profileIds.length > 0) {
    try {
      const jobsRes = await supabaseAdmin
        .from('profile_preparation_jobs')
        .select('profile_id, status')
        .in('profile_id', profileIds);
      if (!jobsRes.error && Array.isArray(jobsRes.data)) {
        for (const j of jobsRes.data as Array<{ profile_id?: string; status?: string }>) {
          if (j.profile_id && j.status) {
            prepStatusByProfile.set(String(j.profile_id), String(j.status));
          }
        }
      }
    } catch {
      // Non-fatal if preparation queue table is not present
    }
  }

  const enrichedRows = rows.map((r) => {
    const pid = String(r.id);
    const stats = councilByProfile.get(pid);
    const ent = resolveChartEntitlementState({
      is_activated: Boolean(r.is_activated),
      preparation_status: prepStatusByProfile.get(pid) ?? null,
    });
    return {
      ...r,
      commercial_status: ent.commercialStatus,
      preparation_status: ent.preparationStatus,
      can_edit_birth_details: ent.canEditBirthDetails,
      council_thread_count: stats?.count || 0,
      latest_council_conv_id: stats?.latestId || null,
    };
  });

  const sorted = [...enrichedRows].sort((a, b) => {
    return ((b as Record<string, unknown>).is_default ? 1 : 0) - ((a as Record<string, unknown>).is_default ? 1 : 0);
  });

  const [pricing, conversionCfg] = await Promise.all([
    getPricingConfig(),
    getBirthChartConversionConfig(),
  ]);
  const activeProviderMeta = getAstrologyProviderCatalogEntry(conversionCfg.astrology_provider);
  const activeProviderConfigured = isAstrologyProviderEnvConfigured(conversionCfg.astrology_provider);
  const tierConfig = pricing.membership_tiers.find((t) => t.slug === req.appUser?.tier);
  const maxProfiles = Math.max(1, Math.round(Number(pricing.max_profiles_per_account) || DEFAULT_PROFILE_LIMIT));
  const isUnlimited = Boolean(req.appUser.is_admin);
  const activationCost = req.appUser.is_admin
    ? 0
    : Math.max(
        0,
        Math.round(
          Number(
            pricing.chart_activation_credits ??
              tierConfig?.activationCostCredits ??
              TIER_ACTIVATION_CREDITS[req.appUser.tier] ??
              DEFAULT_CHART_ACTIVATION_CREDITS
          )
        )
      );

  res.json({
    profiles: sorted,
    tierLimit: maxProfiles,
    maxProfilesPerAccount: maxProfiles,
    isUnlimited,
    activationCost,
    defaultActivationCostCredits: DEFAULT_CHART_ACTIVATION_CREDITS,
    creditsBalance: Number(req.appUser.credits_balance || 0),
    isAdminExempt: Boolean(req.appUser.is_admin),
    astrologyApiConfigured: activeProviderConfigured,
    astrologyProvider: conversionCfg.astrology_provider,
    missingAstrologyEnvKey: activeProviderConfigured ? null : activeProviderMeta.envKeyName,
  });
});

function parseNaturalPlace(
  placeQuery?: string | null,
  fallbackCity?: string | null,
  fallbackState?: string | null,
  fallbackCountry?: string | null
): { birthCity: string; birthState: string | null; birthCountry: string } {
  const rawCity = (fallbackCity || '').trim();
  const rawState = (fallbackState || '').trim() || null;
  const rawCountry = (fallbackCountry || '').trim();

  if (rawCity && rawCountry) {
    return { birthCity: rawCity, birthState: rawState, birthCountry: rawCountry };
  }

  const parts = String(placeQuery || rawCity || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length >= 3) {
    return {
      birthCity: rawCity || parts[0],
      birthState: rawState || parts.slice(1, -1).join(', '),
      birthCountry: rawCountry || parts[parts.length - 1],
    };
  }
  if (parts.length === 2) {
    return {
      birthCity: rawCity || parts[0],
      birthState: rawState,
      birthCountry: rawCountry || parts[1],
    };
  }
  return {
    birthCity: rawCity || parts[0] || '',
    birthState: rawState,
    birthCountry: rawCountry || '',
  };
}

// Natural Place of Birth search proxy (must be registered before /:id)
router.get('/places', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 2) {
    res.json({ places: [], configured: true });
    return;
  }

  if (!req.appUser.is_admin) {
    const rate = checkRateLimit(`place_search:${req.appUser.id}`, 45, 5 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Please pause a moment before searching more places.' });
      return;
    }
  }

  try {
    const places = await searchBirthPlaces(q);
    res.json({ places, configured: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to look up place';
    res.status(502).json({ error: message, places: [] });
  }
});

router.get('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const includeChart = req.query.includeChart !== '0';
  const deepSelectColumns = includeChart
    ? VEDIC_PROFILE_DEEP_DETAIL_COLUMNS
    : VEDIC_PROFILE_CONTEXT_COLUMNS;
  const vedicSelectColumns = includeChart ? VEDIC_PROFILE_DETAIL_COLUMNS : VEDIC_PROFILE_SUMMARY_COLUMNS;
  const legacySelectColumns = includeChart ? PROFILE_DETAIL_COLUMNS : PROFILE_SUMMARY_COLUMNS;

  const deepQuery = await supabaseAdmin
    .from('profiles')
    .select(deepSelectColumns)
    .eq('id', req.params.id)
    .eq('user_id', req.appUser.id)
    .maybeSingle();

  let rawProfile: Record<string, unknown> | null = deepQuery.data
    ? withDefaultMetaFields(deepQuery.data as unknown as Record<string, unknown>)
    : null;
  let queryError = deepQuery.error;

  if (queryError) {
    const vedicQuery = await supabaseAdmin
      .from('profiles')
      .select(vedicSelectColumns)
      .eq('id', req.params.id)
      .eq('user_id', req.appUser.id)
      .maybeSingle();

    rawProfile = vedicQuery.data
      ? withDefaultMetaFields(vedicQuery.data as unknown as Record<string, unknown>)
      : null;
    queryError = vedicQuery.error;
  }

  if (queryError) {
    const initialQuery = await supabaseAdmin
      .from('profiles')
      .select(legacySelectColumns)
      .eq('id', req.params.id)
      .eq('user_id', req.appUser.id)
      .maybeSingle();

    rawProfile = initialQuery.data
      ? withDefaultMetaFields(initialQuery.data as unknown as Record<string, unknown>)
      : null;
    queryError = initialQuery.error;
  }

  if (queryError) {
    const v3Cols = includeChart
      ? `${V3_PROFILE_SUMMARY_COLUMNS}, chart_json`
      : V3_PROFILE_SUMMARY_COLUMNS;
    const v3Fallback = await supabaseAdmin
      .from('profiles')
      .select(v3Cols)
      .eq('id', req.params.id)
      .eq('user_id', req.appUser.id)
      .maybeSingle();

    if (!v3Fallback.error && v3Fallback.data) {
      rawProfile = withDefaultMetaFields(
        v3Fallback.data as unknown as Record<string, unknown>
      );
      queryError = null;
    } else {
      const v2Cols = includeChart
        ? `${V2_PROFILE_SUMMARY_COLUMNS}, chart_json`
        : V2_PROFILE_SUMMARY_COLUMNS;
      const v2Fallback = await supabaseAdmin
        .from('profiles')
        .select(v2Cols)
        .eq('id', req.params.id)
        .eq('user_id', req.appUser.id)
        .maybeSingle();

      if (!v2Fallback.error && v2Fallback.data) {
        rawProfile = withDefaultMetaFields(
          withEmptyCurrentLocation(
            v2Fallback.data as unknown as Record<string, unknown>
          )
        );
        queryError = null;
      } else {
        const baseCols = includeChart
          ? `${BASE_PROFILE_SUMMARY_COLUMNS}, chart_json`
          : BASE_PROFILE_SUMMARY_COLUMNS;
        const fallback = await supabaseAdmin
          .from('profiles')
          .select(baseCols)
          .eq('id', req.params.id)
          .eq('user_id', req.appUser.id)
          .maybeSingle();
        rawProfile = fallback.data
          ? withDefaultMetaFields(
              withEmptyCurrentLocation(fallback.data as unknown as Record<string, unknown>)
            )
          : null;
        queryError = fallback.error;
      }
    }
  }

  if (queryError || !rawProfile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  // Phase 05: NEVER silently compile or auto-activate an unactivated saved chart on view!
  // Saved-but-unactivated charts remain `is_activated: false` and return an explicit entitlement state
  // with basic saved birth details so the UI presents the Warm Obsidian Activation Showcase.
  let profilePayload: Record<string, unknown> = rawProfile;
  const isProfileActivated = Boolean(profilePayload.is_activated);
  if (!isProfileActivated) {
    const pricingForView = await getPricingConfig();
    const viewTierCfg = pricingForView.membership_tiers.find(
      (t) => t.slug === req.appUser?.tier
    );
    const activationCostForView = req.appUser.is_admin
      ? 0
      : Math.max(
          0,
          Math.round(
            Number(
              pricingForView.chart_activation_credits ??
                viewTierCfg?.activationCostCredits ??
                TIER_ACTIVATION_CREDITS[req.appUser.tier] ??
                DEFAULT_CHART_ACTIVATION_CREDITS
            )
          )
        );
    const entState = resolveChartEntitlementState({
      is_activated: false,
      has_chart_json: Boolean(profilePayload.chart_json),
      preparation_status: 'not_started',
    });

    res.json({
      profile: {
        ...profilePayload,
        chart_json: null,
        natal_truth_dossier_json: null,
        commercial_status: entState.commercialStatus,
        preparation_status: entState.preparationStatus,
        can_edit_birth_details: entState.canEditBirthDetails,
      },
      entitlementRequired: true,
      commercialStatus: entState.commercialStatus,
      preparationStatus: entState.preparationStatus,
      activationCost: activationCostForView,
      creditsBalance: Number(req.appUser.credits_balance || 0),
      isAdminExempt: Boolean(req.appUser.is_admin),
      dailyTransits: null,
      staleMethodology: false,
      currentMethodologyVersion: (await getBirthChartConversionConfig()).methodology_version,
    });
    return;
  }

  if (includeChart && isProfileActivated && profilePayload.chart_json) {
    try {
      const enriched = enrichCompiledChart(profilePayload.chart_json as CompiledChartData);
      const existingDossier =
        profilePayload.natal_truth_dossier_json &&
        typeof profilePayload.natal_truth_dossier_json === 'object'
          ? (profilePayload.natal_truth_dossier_json as Record<string, unknown>)
          : null;
      const needsDossier =
        !existingDossier ||
        !existingDossier.western_dossier ||
        Number(profilePayload.natal_dossier_version || 0) < CURRENT_NATAL_DOSSIER_VERSION;

      let compiledDossier: Record<string, unknown> | null = null;
      if (needsDossier) {
        const layerA = buildNatalTruthDossierLayerA(
          enriched.chartJson,
          profilePayload.life_context_json as LifeContextData
        );
        const westernDossier = buildWesternTruthDossier(
          enriched.chartJson,
          profilePayload.life_context_json as LifeContextData
        );
        compiledDossier = {
          version: CURRENT_NATAL_DOSSIER_VERSION,
          generated_at: new Date().toISOString(),
          layer_a: layerA,
          layer_b: existingDossier?.layer_b ?? null,
          western_dossier: westernDossier,
          ...(existingDossier?.insights_investigation !== undefined
            ? { insights_investigation: existingDossier.insights_investigation }
            : {}),
          ...(existingDossier?.insights_bundle !== undefined
            ? { insights_bundle: existingDossier.insights_bundle }
            : {}),
          ...(existingDossier?.stage2_verification !== undefined
            ? { stage2_verification: existingDossier.stage2_verification }
            : {}),
          ...(existingDossier?.methodology_version !== undefined
            ? { methodology_version: existingDossier.methodology_version }
            : {}),
          ...(existingDossier?.birth_signature !== undefined
            ? { birth_signature: existingDossier.birth_signature }
            : {}),
          ...(existingDossier?.investigation_model !== undefined
            ? { investigation_model: existingDossier.investigation_model }
            : {}),
          ...(existingDossier?.understanding_model !== undefined
            ? { understanding_model: existingDossier.understanding_model }
            : {}),
          ...(existingDossier?.cost_telemetry !== undefined
            ? { cost_telemetry: existingDossier.cost_telemetry }
            : {}),
        };
        profilePayload = {
          ...profilePayload,
          natal_truth_dossier_json: compiledDossier,
          natal_dossier_version: CURRENT_NATAL_DOSSIER_VERSION,
        };
      }

      if (enriched.wasEnriched || compiledDossier) {
        profilePayload = {
          ...profilePayload,
          chart_json: enriched.chartJson,
        };
        const patch: Record<string, unknown> = {};
        if (enriched.wasEnriched) {
          const enrichedAtIso = new Date().toISOString();
          patch.chart_json = enriched.chartJson;
          patch.chart_text_context = enriched.chartTextContext;
          patch.updated_at = enrichedAtIso;
          profilePayload.updated_at = enrichedAtIso;
        }
        if (compiledDossier) {
          patch.natal_truth_dossier_json = compiledDossier;
          patch.natal_dossier_version = CURRENT_NATAL_DOSSIER_VERSION;
        }
        const targetProfileId = String(profilePayload.id);
        scheduleBackgroundTask(async () => {
          try {
            const { error: bgErr } = await supabaseAdmin
              .from('profiles')
              .update(patch)
              .eq('id', targetProfileId);
            if (!bgErr) return;

            // If migration 011 columns don't exist yet, retry without dossier columns
            if (enriched.wasEnriched) {
              const { error: fallbackErr } = await supabaseAdmin
                .from('profiles')
                .update({
                  chart_json: enriched.chartJson,
                  chart_text_context: enriched.chartTextContext,
                  updated_at: new Date().toISOString(),
                })
                .eq('id', targetProfileId);
              if (fallbackErr) {
                logger.warn('[profiles] Background chart enrichment fallback persist failed', {
                  profileId: targetProfileId,
                  code: fallbackErr.code,
                  message: fallbackErr.message,
                });
              }
            } else {
              logger.warn('[profiles] Background dossier persist failed', {
                profileId: targetProfileId,
                code: bgErr.code,
                message: bgErr.message,
              });
            }
          } catch (bgEx) {
            logger.warn('[profiles] Background profile patch threw', {
              profileId: targetProfileId,
              error: bgEx,
            });
          }
        });
      }
    } catch {
      // Keep original chart_json if enrichment skips cleanly
    }
  }

  let dailyTransits: unknown = null;
  if (includeChart && isAstrologyApiConfigured()) {
    try {
      dailyTransits = await getOrFetchDailyTransits();
    } catch {
      dailyTransits = null;
    }
  }

  const conversionCfg = await getBirthChartConversionConfig();
  const activeDossier =
    profilePayload.natal_truth_dossier_json &&
    typeof profilePayload.natal_truth_dossier_json === 'object'
      ? (profilePayload.natal_truth_dossier_json as Record<string, unknown>)
      : null;
  const dossierMethodology =
    activeDossier && typeof activeDossier.methodology_version === 'number'
      ? activeDossier.methodology_version
      : null;
  const staleMethodology = Boolean(
    activeDossier &&
      (dossierMethodology === null || dossierMethodology !== conversionCfg.methodology_version)
  );

  if (includeChart && Boolean(profilePayload.is_activated) && Boolean(profilePayload.chart_json)) {
    res.setHeader('Cache-Control', 'private, max-age=60');
  }

  res.json({
    profile: profilePayload,
    dailyTransits,
    staleMethodology,
    currentMethodologyVersion: conversionCfg.methodology_version,
  });
});

router.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  if (!req.appUser.is_admin) {
    const userRate = checkRateLimit(`profile_create:${req.appUser.id}`, 12, 10 * 60 * 1000);
    if (!userRate.allowed) {
      res.status(429).json({
        error: 'Too many birth profiles created recently. Please wait a few minutes and try again.',
      });
      return;
    }
    if (req.clientIpHash) {
      const ipRate = checkRateLimit(`profile_create_ip:${req.clientIpHash}`, 20, 10 * 60 * 1000);
      if (!ipRate.allowed) {
        res.status(429).json({
          error: 'Too many birth profiles created from this network recently. Please try again shortly.',
        });
        return;
      }
    }
  }

  const pricing = await getPricingConfig();
  const maxProfiles = Math.max(1, Math.round(Number(pricing.max_profiles_per_account) || DEFAULT_PROFILE_LIMIT));
  const crossAccountBlockEnabled = Boolean(pricing.cross_account_duplicate_chart_block_enabled);
  const { count } = await supabaseAdmin
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', req.appUser.id);

  if (!req.appUser.is_admin && (count || 0) >= maxProfiles) {
    res.status(403).json({
      error: `You've reached the limit of ${maxProfiles} saved birth charts. Delete an existing chart to add a new one.`,
      code: 'PROFILE_LIMIT_REACHED',
      maxProfiles,
      currentCount: count || 0,
    });
    return;
  }

  const {
    name,
    short_name,
    is_default,
    birth_date,
    birth_time,
    place_query,
    birth_city,
    birth_state,
    birth_country,
    current_place_query,
    current_city,
    current_state,
    current_country,
    current_timezone_offset,
    latitude,
    longitude,
    timezone_offset,
    gender,
    relationship,
    birth_chart_pdf_url,
  } = req.body || {};

  const parsedPlace = parseNaturalPlace(place_query, birth_city, birth_state, birth_country);
  const parsedCurrentPlace =
    current_place_query || current_city || current_country
      ? parseNaturalPlace(current_place_query, current_city, current_state, current_country)
      : null;
  const parsedCurrentTz =
    typeof current_timezone_offset === 'number' && !Number.isNaN(current_timezone_offset)
      ? current_timezone_offset
      : null;

  if (!name?.trim() || !birth_date || !birth_time || !parsedPlace.birthCity) {
    res.status(400).json({
      error: 'Name, date of birth, time of birth, and place of birth are required.',
    });
    return;
  }

  const normalizedBirthTime = birth_time.length === 5 ? `${birth_time}:00` : birth_time;
  const parsedLat = typeof latitude === 'number' && !Number.isNaN(latitude) ? latitude : null;
  const parsedLon = typeof longitude === 'number' && !Number.isNaN(longitude) ? longitude : null;
  const parsedTz =
    typeof timezone_offset === 'number' && !Number.isNaN(timezone_offset)
      ? timezone_offset
      : null;

  const preAbuseCheck = await checkDuplicateChartAbuse({
    supabaseAdmin,
    user: req.appUser,
    ipHash: req.clientIpHash ?? null,
    birthDate: birth_date,
    birthTime: normalizedBirthTime,
    birthCity: parsedPlace.birthCity,
    birthCountry: parsedPlace.birthCountry || parsedPlace.birthCity,
    latitude: parsedLat,
    longitude: parsedLon,
    crossAccountBlockEnabled,
  });

  if (preAbuseCheck.blocked) {
    res.status(403).json({
      error: preAbuseCheck.reason,
      code: 'DUPLICATE_CHART_NETWORK_LIMIT',
    });
    return;
  }

  // Phase 05: Saving a birth chart is FREE (up to 20 per account) and must NOT call
  // paid astrology/ephemeris APIs or auto-activate. Resolve coordinates/timezone only;
  // full chart compilation runs explicitly on POST /api/profiles/:id/activate.
  let resolvedLocation: {
    latitude: number;
    longitude: number;
    timezoneOffset: number;
    locationLabel: string;
  };
  try {
    if (parsedLat !== null && parsedLon !== null) {
      const resolvedTz = await resolveHistoricalTimezoneOffset(
        parsedLat,
        parsedLon,
        birth_date,
        normalizedBirthTime,
        parsedTz ?? 0
      );
      resolvedLocation = {
        latitude: parsedLat,
        longitude: parsedLon,
        timezoneOffset: resolvedTz,
        locationLabel: [parsedPlace.birthCity, parsedPlace.birthState, parsedPlace.birthCountry]
          .filter(Boolean)
          .join(', '),
      };
    } else {
      resolvedLocation = await geocodeBirthLocation(
        parsedPlace.birthCity,
        parsedPlace.birthState,
        parsedPlace.birthCountry,
        birth_date,
        normalizedBirthTime
      );
    }
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Could not resolve birth location coordinates for those birth details.';
    res.status(400).json({ error: message });
    return;
  }

  // Fill canonical city / state / country from geocoder if user entered a short natural query (e.g. "Pune")
  const resolvedLabelParts = resolvedLocation.locationLabel
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const finalCity = parsedPlace.birthCity || resolvedLabelParts[0] || 'Unknown';
  const finalState =
    parsedPlace.birthState ||
    (resolvedLabelParts.length >= 3 ? resolvedLabelParts.slice(1, -1).join(', ') : null);
  const finalCountry =
    parsedPlace.birthCountry ||
    (resolvedLabelParts.length >= 2
      ? resolvedLabelParts[resolvedLabelParts.length - 1]
      : 'India');

  const postAbuseCheck = await checkDuplicateChartAbuse({
    supabaseAdmin,
    user: req.appUser,
    ipHash: req.clientIpHash ?? null,
    birthDate: birth_date,
    birthTime: normalizedBirthTime,
    birthCity: finalCity,
    birthCountry: finalCountry,
    latitude: resolvedLocation.latitude,
    longitude: resolvedLocation.longitude,
    crossAccountBlockEnabled,
  });

  if (postAbuseCheck.blocked) {
    res.status(403).json({
      error: postAbuseCheck.reason,
      code: 'DUPLICATE_CHART_NETWORK_LIMIT',
    });
    return;
  }

  const wantsDefault = Boolean(is_default) || (count || 0) === 0;
  if (wantsDefault) {
    await supabaseAdmin
      .from('profiles')
      .update({ is_default: false })
      .eq('user_id', req.appUser.id)
      .eq('is_default', true);
  }

  const chartFingerprint = computeChartFingerprint({
    birthDate: birth_date,
    birthTime: normalizedBirthTime,
    birthCity: finalCity,
    birthCountry: finalCountry,
    latitude: resolvedLocation.latitude,
    longitude: resolvedLocation.longitude,
  });

  // Phase 05: Saving a birth chart is FREE (up to 20 per account) and starts UNACTIVATED
  // (`is_activated: false`). Commercial activation ($5.00 one-time) happens explicitly via
  // POST /api/profiles/:id/activate — never silently on save.
  const basePayload = {
    user_id: req.appUser.id,
    name: name.trim(),
    birth_date,
    birth_time: normalizedBirthTime,
    birth_city: finalCity,
    birth_state: finalState,
    birth_country: finalCountry,
    latitude: resolvedLocation.latitude,
    longitude: resolvedLocation.longitude,
    timezone_offset: resolvedLocation.timezoneOffset,
    gender: ['male', 'female', 'non-binary'].includes(gender) ? gender : null,
    relationship: relationship?.trim() || null,
    birth_chart_pdf_url: birth_chart_pdf_url?.trim() || null,
    chart_json: null,
    chart_text_context: null,
    is_activated: false,
    activated_at: null,
  };

  const v2ExtraPayload = {
    short_name:
      typeof short_name === 'string' && short_name.trim()
        ? short_name.trim().slice(0, 40)
        : null,
    is_default: wantsDefault,
    chart_fingerprint: chartFingerprint,
  };

  const currentLocPayload = {
    current_city: parsedCurrentPlace?.birthCity?.trim() || null,
    current_state: parsedCurrentPlace?.birthState?.trim() || null,
    current_country: parsedCurrentPlace?.birthCountry?.trim() || null,
    current_timezone_offset: parsedCurrentTz,
  };

  // Phase B1 decoupling: never execute heavy dossier compilation or AI calls synchronously on POST /api/profiles.
  // Deterministic NatalTruthDossierLayerA is built lazily on GET /:id or chat/inspection when needed.
  let { data, error } = await supabaseAdmin
    .from('profiles')
    .insert({
      ...basePayload,
      ...v2ExtraPayload,
      ...currentLocPayload,
    })
    .select(VEDIC_PROFILE_SUMMARY_COLUMNS)
    .single();

  if (error) {
    // Fallback if migration 011 dossier columns haven't been executed yet
    const legacyPrimary = await supabaseAdmin
      .from('profiles')
      .insert({
        ...basePayload,
        ...v2ExtraPayload,
        ...currentLocPayload,
      })
      .select(PROFILE_SUMMARY_COLUMNS)
      .single();

    if (!legacyPrimary.error && legacyPrimary.data) {
      data = withDefaultMetaFields(
        legacyPrimary.data as unknown as Record<string, unknown>
      ) as typeof data;
      error = null;
    } else {
      // Fallback if migration 005 (current_*) hasn't been executed yet
      const v2Retry = await supabaseAdmin
        .from('profiles')
        .insert({
          ...basePayload,
          ...v2ExtraPayload,
        })
        .select(V2_PROFILE_SUMMARY_COLUMNS)
        .single();

      if (!v2Retry.error && v2Retry.data) {
        data = withDefaultMetaFields(
          withEmptyCurrentLocation(v2Retry.data as unknown as Record<string, unknown>)
        ) as typeof data;
        error = null;
      } else {
        const fallback = await supabaseAdmin
          .from('profiles')
          .insert(basePayload)
          .select(BASE_PROFILE_SUMMARY_COLUMNS)
          .single();
        if (fallback.error || !fallback.data) {
          res.status(500).json({ error: 'Failed to save birth chart profile.' });
          return;
        }
        data = withDefaultMetaFields(
          withEmptyCurrentLocation({
            ...fallback.data,
            short_name: null,
            is_default: false,
          })
        ) as typeof data;
      }
    }
  }

  const savedProfileId =
    data && (data as { id?: string }).id ? String((data as { id: string }).id) : '';
  if (savedProfileId) {
    emitChartLifecycleEvent('chart.saved', {
      profileId: savedProfileId,
      userId: req.appUser.id,
      preparationStatus: 'not_started',
      adminExempt: Boolean(req.appUser.is_admin),
      reason: 'profile_created',
    });
  }

  const createTierCfg = pricing.membership_tiers.find((t) => t.slug === req.appUser?.tier);
  const createActivationCost = req.appUser.is_admin
    ? 0
    : Math.max(
        0,
        Math.round(
          Number(
            pricing.chart_activation_credits ??
              createTierCfg?.activationCostCredits ??
              TIER_ACTIVATION_CREDITS[req.appUser.tier] ??
              DEFAULT_CHART_ACTIVATION_CREDITS
          )
        )
      );

  res.status(201).json({
    profile: {
      ...(data as unknown as Record<string, unknown>),
      commercial_status: 'saved',
      preparation_status: 'not_started',
      can_edit_birth_details: true,
    },
    chartReady: false,
    requiresActivation: true,
    activationCost: createActivationCost,
  });
});

router.patch('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const { data: existing } = await supabaseAdmin
    .from('profiles')
    .select(
      'id, is_activated, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset'
    )
    .eq('id', req.params.id)
    .eq('user_id', req.appUser.id)
    .maybeSingle();

  if (!existing) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  // Phase 05: Post-activation substantive birth-detail edit lock for users.
  // Renaming, short_name, is_default, tags, relationship, and current location remain free & allowed.
  if (existing.is_activated) {
    const changedBirthFields = detectSubstantiveBirthDetailChanges(
      (req.body || {}) as Record<string, unknown>,
      existing as unknown as Record<string, unknown>
    );
    if (changedBirthFields.length > 0) {
      res.status(403).json({
        error: 'Birth details are locked after activation. Contact support for genuine correction.',
        code: 'BIRTH_DETAILS_LOCKED',
        lockedFields: changedBirthFields,
        supportNote: 'Contact support for genuine correction.',
      });
      return;
    }
  }

  const {
    name,
    short_name,
    is_default,
    is_starred,
    tags,
    relationship,
    birth_chart_pdf_url,
    birth_date,
    birth_time,
    birth_city,
    birth_state,
    birth_country,
    current_place_query,
    current_city,
    current_state,
    current_country,
    current_timezone_offset,
    gender,
  } = req.body || {};
  const updates: Record<string, unknown> = {};

  if (typeof name === 'string' && name.trim()) updates.name = name.trim();
  if (typeof short_name === 'string') updates.short_name = short_name.trim().slice(0, 40) || null;
  if (typeof is_starred === 'boolean') updates.is_starred = is_starred;
  const cleanedTags = normalizeProfileTags(tags);
  if (cleanedTags !== undefined) updates.tags = cleanedTags;
  if (typeof is_default === 'boolean') {
    if (is_default) {
      await supabaseAdmin
        .from('profiles')
        .update({ is_default: false })
        .eq('user_id', req.appUser.id)
        .eq('is_default', true);
    }
    updates.is_default = is_default;
  }
  if (typeof relationship === 'string') updates.relationship = relationship.trim() || null;
  if (typeof birth_chart_pdf_url === 'string') updates.birth_chart_pdf_url = birth_chart_pdf_url.trim() || null;

  // Current Location can always be updated even after chart activation
  if (
    current_place_query !== undefined ||
    current_city !== undefined ||
    current_state !== undefined ||
    current_country !== undefined
  ) {
    const hasAnyCurrent = Boolean(
      (typeof current_place_query === 'string' && current_place_query.trim()) ||
        (typeof current_city === 'string' && current_city.trim()) ||
        (typeof current_country === 'string' && current_country.trim())
    );
    if (!hasAnyCurrent) {
      updates.current_city = null;
      updates.current_state = null;
      updates.current_country = null;
      updates.current_timezone_offset = null;
    } else {
      const parsedCur = parseNaturalPlace(
        current_place_query,
        current_city,
        current_state,
        current_country
      );
      updates.current_city = parsedCur.birthCity || null;
      updates.current_state = parsedCur.birthState || null;
      updates.current_country = parsedCur.birthCountry || null;
      if (typeof current_timezone_offset === 'number' && !Number.isNaN(current_timezone_offset)) {
        updates.current_timezone_offset = current_timezone_offset;
      } else if (current_timezone_offset === null) {
        updates.current_timezone_offset = null;
      }
    }
  } else if (typeof current_timezone_offset === 'number' && !Number.isNaN(current_timezone_offset)) {
    updates.current_timezone_offset = current_timezone_offset;
  }

  // Birth coordinates/times can only be modified before activation to protect chart integrity
  if (!existing.is_activated) {
    if (birth_date) updates.birth_date = birth_date;
    if (birth_time) updates.birth_time = birth_time.length === 5 ? `${birth_time}:00` : birth_time;
    if (birth_city?.trim()) updates.birth_city = birth_city.trim();
    if (typeof birth_state === 'string') updates.birth_state = birth_state.trim() || null;
    if (birth_country?.trim()) updates.birth_country = birth_country.trim();
    if (['male', 'female', 'non-binary'].includes(gender)) updates.gender = gender;

    if (
      birth_date ||
      birth_time ||
      birth_city?.trim() ||
      typeof birth_state === 'string' ||
      birth_country?.trim()
    ) {
      updates.updated_at = new Date().toISOString();
    }

    if (birth_date || birth_time || birth_city?.trim() || birth_country?.trim()) {
      const nextFp = computeChartFingerprint({
        birthDate: String(updates.birth_date || existing.birth_date),
        birthTime: String(updates.birth_time || existing.birth_time),
        birthCity: String(updates.birth_city || existing.birth_city),
        birthCountry: String(updates.birth_country || existing.birth_country),
      });
      if (nextFp) updates.chart_fingerprint = nextFp;
    }

    if (
      updates.birth_date !== undefined ||
      updates.birth_time !== undefined ||
      updates.birth_city !== undefined ||
      updates.birth_state !== undefined ||
      updates.birth_country !== undefined
    ) {
      updates.canonical_layer_a_json = null;
    }
  }

  if (Object.keys(updates).length === 0) {
    const existingRes = await supabaseAdmin
      .from('profiles')
      .select(PROFILE_SUMMARY_COLUMNS)
      .eq('id', existing.id)
      .single();
    if (!existingRes.error && existingRes.data) {
      res.json({ profile: existingRes.data });
      return;
    }
    const v3Existing = await supabaseAdmin
      .from('profiles')
      .select(V3_PROFILE_SUMMARY_COLUMNS)
      .eq('id', existing.id)
      .single();
    if (!v3Existing.error && v3Existing.data) {
      res.json({ profile: withDefaultMetaFields(v3Existing.data as unknown as Record<string, unknown>) });
      return;
    }
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  let { data, error } = await supabaseAdmin
    .from('profiles')
    .update(updates)
    .eq('id', existing.id)
    .select(PROFILE_SUMMARY_COLUMNS)
    .single();

  if (
    error &&
    Object.prototype.hasOwnProperty.call(updates, 'canonical_layer_a_json') &&
    (error.code === '42703' || /canonical_layer_a_json/i.test(String(error.message || '')))
  ) {
    const pre039Updates = { ...updates };
    delete pre039Updates.canonical_layer_a_json;
    const pre039Retry = await supabaseAdmin
      .from('profiles')
      .update(pre039Updates)
      .eq('id', existing.id)
      .select(PROFILE_SUMMARY_COLUMNS)
      .single();
    data = pre039Retry.data;
    error = pre039Retry.error;
  }

  if (error) {
    const v3Updates = { ...updates };
    delete v3Updates.canonical_layer_a_json;
    delete v3Updates.is_starred;
    delete v3Updates.tags;

    const v3Retry = await supabaseAdmin
      .from('profiles')
      .update(v3Updates)
      .eq('id', existing.id)
      .select(V3_PROFILE_SUMMARY_COLUMNS)
      .single();

    if (!v3Retry.error && v3Retry.data) {
      data = withDefaultMetaFields(
        v3Retry.data as unknown as Record<string, unknown>
      ) as unknown as typeof data;
      error = null;
    } else {
      const v2Updates = { ...v3Updates };
      delete v2Updates.current_city;
      delete v2Updates.current_state;
      delete v2Updates.current_country;
      delete v2Updates.current_timezone_offset;

      const v2Retry = await supabaseAdmin
        .from('profiles')
        .update(v2Updates)
        .eq('id', existing.id)
        .select(V2_PROFILE_SUMMARY_COLUMNS)
        .single();

      if (!v2Retry.error && v2Retry.data) {
        data = withDefaultMetaFields(
          withEmptyCurrentLocation(v2Retry.data as unknown as Record<string, unknown>)
        ) as unknown as typeof data;
        error = null;
      } else {
        const baseUpdates = { ...v2Updates };
        delete baseUpdates.short_name;
        delete baseUpdates.is_default;
        delete baseUpdates.chart_fingerprint;
        const fallback = await supabaseAdmin
          .from('profiles')
          .update(baseUpdates)
          .eq('id', existing.id)
          .select(BASE_PROFILE_SUMMARY_COLUMNS)
          .single();
        if (fallback.error || !fallback.data) {
          res.status(500).json({ error: 'Failed to update profile' });
          return;
        }
        data = withDefaultMetaFields(
          withEmptyCurrentLocation({
            ...fallback.data,
            short_name: null,
            is_default: false,
          })
        ) as unknown as typeof data;
      }
    }
  }

  const didAnalyticalBirthChange =
    !existing.is_activated &&
    (updates.birth_date !== undefined ||
      updates.birth_time !== undefined ||
      updates.birth_city !== undefined ||
      updates.birth_state !== undefined ||
      updates.birth_country !== undefined);

  if (didAnalyticalBirthChange) {
    invalidateProfileChartIntelligenceCache(existing.id);
    // Migration 031 trigger skips NULL chart_json drafts; only wake queue if a compiled chart already exists
    const { data: hasChartRow } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('id', existing.id)
      .not('chart_json', 'is', null)
      .maybeSingle();
    if (hasChartRow) {
      dispatchPreparationQueueWakeupNonBlocking({
        profileId: existing.id,
        bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
        reason: 'profile_birth_updated',
        forceReset: true,
      });
    }
  }

  res.json({ profile: data });
});

router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const profileId = String(req.params.id || '').trim();
  if (!profileId) {
    res.status(400).json({ error: 'Profile ID is required' });
    return;
  }

  const { data: deletedRow, error } = await supabaseAdmin
    .from('profiles')
    .delete()
    .eq('id', profileId)
    .eq('user_id', req.appUser.id)
    .select('id, is_default')
    .maybeSingle();

  if (error) {
    logger.error('[profiles] Failed to delete profile', {
      profileId,
      userId: req.appUser.id,
      error: error.message,
      code: error.code,
    });
    res.status(500).json({ error: 'Failed to delete birth chart. Please try again.' });
    return;
  }

  if (!deletedRow) {
    res.status(404).json({ error: 'Birth chart not found.' });
    return;
  }

  if (deletedRow.is_default) {
    const { data: nextPrimary } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('user_id', req.appUser.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (nextPrimary?.id) {
      const { error: promoteErr } = await supabaseAdmin
        .from('profiles')
        .update({ is_default: true })
        .eq('id', nextPrimary.id)
        .eq('user_id', req.appUser.id);
      if (promoteErr) {
        logger.warn('[profiles] Failed to promote next default profile after delete', {
          userId: req.appUser.id,
          nextPrimaryId: nextPrimary.id,
          error: promoteErr.message,
        });
      }
    }
  }

  invalidateProfileChartIntelligenceCache(profileId);

  res.json({ deleted: true, id: profileId });
});

// Activate Profile: Atomic, idempotent, concurrency-safe $5.00 (5,000 credit) unlock with refund-on-failure
router.post('/:id/activate', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  const profileId = String(req.params.id || '').trim();
  const actorUser = req.appUser;
  const clientIpHash = req.clientIpHash ?? null;

  const existingFlight = inFlightProfileActivations.get(profileId);
  if (existingFlight) {
    const outcome = await existingFlight;
    if (outcome.status === 200) {
      res.status(200).json({
        ...outcome.body,
        alreadyActivated: true,
        creditsCharged: 0,
        coalesced: true,
      });
      return;
    }
    res.status(outcome.status).json(outcome.body);
    return;
  }

  const activationTask = (async (): Promise<{
    status: number;
    body: Record<string, unknown>;
  }> => {
    const activateConversionCfg = await getBirthChartConversionConfig();
    const activateProviderMeta = getAstrologyProviderCatalogEntry(
      activateConversionCfg.astrology_provider
    );
    if (!isAstrologyProviderEnvConfigured(activateConversionCfg.astrology_provider)) {
      return {
        status: 503,
        body: {
          error: `${activateProviderMeta.envKeyName} is not configured yet for ${activateProviderMeta.label}. Configure it on the server to activate charts.`,
          code: 'ASTROLOGY_API_NOT_CONFIGURED',
          provider: activateConversionCfg.astrology_provider,
          missingEnvKey: activateProviderMeta.envKeyName,
        },
      };
    }

    if (!actorUser.is_admin) {
      const activateRate = checkRateLimit(`profile_activate:${actorUser.id}`, 10, 10 * 60 * 1000);
      if (!activateRate.allowed) {
        return {
          status: 429,
          body: {
            error: 'Too many chart activation attempts recently. Please wait a few minutes and try again.',
          },
        };
      }
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select(PROFILE_DETAIL_COLUMNS)
      .eq('id', profileId)
      .eq('user_id', actorUser.id)
      .maybeSingle();

    if (!profile) {
      return { status: 404, body: { error: 'Profile not found' } };
    }

    // Permanently activated (grandfathered or previously paid) — never double-charge!
    if (profile.is_activated) {
      const ent = resolveChartEntitlementState({
        is_activated: true,
        has_chart_json: Boolean(profile.chart_json),
      });
      return {
        status: 200,
        body: {
          profile: {
            ...(profile as unknown as Record<string, unknown>),
            commercial_status: ent.commercialStatus,
            preparation_status: ent.preparationStatus,
            can_edit_birth_details: false,
          },
          alreadyActivated: true,
          creditsCharged: 0,
        },
      };
    }

    const activationPricing = await getPricingConfig();
    const activationCrossAccountBlockEnabled = Boolean(
      activationPricing.cross_account_duplicate_chart_block_enabled
    );

    const preCheck = await checkDuplicateChartAbuse({
      supabaseAdmin,
      user: actorUser,
      ipHash: clientIpHash,
      birthDate: profile.birth_date,
      birthTime: profile.birth_time,
      birthCity: profile.birth_city,
      birthCountry: profile.birth_country,
      latitude: profile.latitude,
      longitude: profile.longitude,
      excludeProfileId: profile.id,
      crossAccountBlockEnabled: activationCrossAccountBlockEnabled,
    });

    if (preCheck.blocked) {
      return {
        status: 403,
        body: {
          error: preCheck.reason,
          code: 'DUPLICATE_CHART_NETWORK_LIMIT',
        },
      };
    }

    // Admin test profiles are exempt from real activation charges
    const activationTierCfg = activationPricing.membership_tiers.find(
      (t) => t.slug === actorUser.tier
    );
    const configuredActivationCost = Math.max(
      0,
      Math.round(
        Number(
          activationPricing.chart_activation_credits ??
            activationTierCfg?.activationCostCredits ??
            TIER_ACTIVATION_CREDITS[actorUser.tier] ??
            DEFAULT_CHART_ACTIVATION_CREDITS
        )
      )
    );
    const activationCost = actorUser.is_admin ? 0 : configuredActivationCost;
    let deducted = false;

    if (activationCost > 0) {
      const { data: deductRes, error: deductErr } = await supabaseAdmin.rpc('deduct_user_credits', {
        p_user_id: actorUser.id,
        p_amount: activationCost,
        p_tx_type: 'profile_activation',
        p_reference_id: profile.id,
        p_description: `Birth chart activation for ${profile.name}`,
      });

      const deductPayload =
        deductRes && typeof deductRes === 'object'
          ? (deductRes as { ok?: boolean; error?: string; balance?: number })
          : null;
      if (deductErr || deductPayload?.ok === false) {
        return {
          status: 402,
          body: {
            error:
              deductErr?.message ||
              (deductPayload?.error === 'INSUFFICIENT_CREDITS'
                ? 'Insufficient balance to activate this chart. Add funds to continue.'
                : deductPayload?.error) ||
              'Insufficient balance to activate this chart. Add funds to continue.',
            code: 'INSUFFICIENT_CREDITS',
            requiredCredits: activationCost,
            availableCredits:
              typeof deductPayload?.balance === 'number'
                ? deductPayload.balance
                : Number(actorUser.credits_balance || 0),
            addFundsUrl: '/app/billing',
          },
        };
      }
      deducted = true;
    }

    try {
      const compiled = await compileBirthChart({
        name: profile.name,
        birthDate: profile.birth_date,
        birthTime: profile.birth_time,
        birthCity: profile.birth_city,
        birthState: profile.birth_state,
        birthCountry: profile.birth_country,
        latitude: profile.latitude,
        longitude: profile.longitude,
        timezoneOffset: profile.timezone_offset,
      });

      const postGeoCheck = await checkDuplicateChartAbuse({
        supabaseAdmin,
        user: actorUser,
        ipHash: clientIpHash,
        birthDate: profile.birth_date,
        birthTime: profile.birth_time,
        birthCity: profile.birth_city,
        birthCountry: profile.birth_country,
        latitude: compiled.location.latitude,
        longitude: compiled.location.longitude,
        excludeProfileId: profile.id,
        crossAccountBlockEnabled: activationCrossAccountBlockEnabled,
      });

      if (postGeoCheck.blocked) {
        if (deducted && activationCost > 0) {
          await supabaseAdmin.rpc('grant_user_credits', {
            p_user_id: actorUser.id,
            p_amount: activationCost,
            p_tx_type: 'refund',
            p_reference_id: profile.id,
            p_description: `Automatic refund: duplicate network chart check for ${profile.name}`,
          });
        }
        return {
          status: 403,
          body: {
            error: postGeoCheck.reason,
            code: 'DUPLICATE_CHART_NETWORK_LIMIT',
          },
        };
      }

      const geoFingerprint = computeChartFingerprint({
        birthDate: profile.birth_date,
        birthTime: profile.birth_time,
        birthCity: profile.birth_city,
        birthCountry: profile.birth_country,
        latitude: compiled.location.latitude,
        longitude: compiled.location.longitude,
      });

      const activationDossier = await compileNatalTruthDossier(compiled.chartJson, {
        includeNarrativeKernel: false,
      }).catch(() => null);

      const activationPayload = {
        latitude: compiled.location.latitude,
        longitude: compiled.location.longitude,
        timezone_offset: compiled.location.timezoneOffset,
        chart_json: compiled.chartJson,
        chart_text_context: compiled.chartTextContext,
        is_activated: true,
        activated_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const vedicActivationFields = activationDossier
        ? {
            natal_truth_dossier_json: activationDossier,
            natal_dossier_version: CURRENT_NATAL_DOSSIER_VERSION,
          }
        : {};

      // Atomic conditional guard `.eq('is_activated', false)` prevents cross-instance double charging
      let { data: updated, error: updateErr } = await supabaseAdmin
        .from('profiles')
        .update({
          ...activationPayload,
          ...vedicActivationFields,
          ...(geoFingerprint ? { chart_fingerprint: geoFingerprint } : {}),
        })
        .eq('id', profile.id)
        .eq('is_activated', false)
        .select(VEDIC_PROFILE_DETAIL_COLUMNS)
        .maybeSingle();

      if (updateErr) {
        const legacyRetry = await supabaseAdmin
          .from('profiles')
          .update({
            ...activationPayload,
            ...(geoFingerprint ? { chart_fingerprint: geoFingerprint } : {}),
          })
          .eq('id', profile.id)
          .eq('is_activated', false)
          .select(PROFILE_DETAIL_COLUMNS)
          .maybeSingle();
        updated = legacyRetry.data as typeof updated;
        updateErr = legacyRetry.error;
      }

      if (updateErr && geoFingerprint) {
        const retry = await supabaseAdmin
          .from('profiles')
          .update(activationPayload)
          .eq('id', profile.id)
          .eq('is_activated', false)
          .select(PROFILE_DETAIL_COLUMNS)
          .maybeSingle();
        updated = retry.data as typeof updated;
        updateErr = retry.error;
      }

      if (updateErr) {
        throw new Error(updateErr.message);
      }

      if (!updated) {
        // Another concurrent instance activated this chart first — refund our duplicate deduction immediately
        if (deducted && activationCost > 0) {
          await supabaseAdmin.rpc('grant_user_credits', {
            p_user_id: actorUser.id,
            p_amount: activationCost,
            p_tx_type: 'refund',
            p_reference_id: profile.id,
            p_description: `Automatic refund: concurrent activation already completed for ${profile.name}`,
          });
        }
        const { data: currentRow } = await supabaseAdmin
          .from('profiles')
          .select(PROFILE_DETAIL_COLUMNS)
          .eq('id', profile.id)
          .eq('user_id', actorUser.id)
          .maybeSingle();
        return {
          status: 200,
          body: {
            profile: currentRow || profile,
            alreadyActivated: true,
            creditsCharged: 0,
          },
        };
      }

      getOrFetchDailyTransits().catch(() => null);

      if (activationCost > 0) {
        void rewardReferralIfEligible(actorUser.id);
      }

      invalidateProfileChartIntelligenceCache(profile.id);
      dispatchPreparationQueueWakeupNonBlocking({
        profileId: profile.id,
        bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
        reason: 'profile_activated',
        forceReset: true,
      });

      emitChartLifecycleEvent('chart.activated', {
        profileId: profile.id,
        userId: actorUser.id,
        creditsCharged: activationCost,
        adminExempt: Boolean(actorUser.is_admin),
        preparationStatus: 'preparing',
        reason: 'profile_activated',
      });
      emitChartLifecycleEvent('chart.preparation.completed', {
        profileId: profile.id,
        userId: actorUser.id,
        preparationStatus: 'ready',
        reason: 'initial_chart_compiled',
      });

      return {
        status: 200,
        body: {
          profile: {
            ...(updated as unknown as Record<string, unknown>),
            commercial_status: 'activated',
            preparation_status: 'ready',
            can_edit_birth_details: false,
          },
          creditsCharged: activationCost,
          adminExempt: Boolean(actorUser.is_admin),
        },
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Chart compilation failed';
      // Atomic failure refund so user never loses credits when initial preparation fails
      if (deducted && activationCost > 0) {
        await supabaseAdmin.rpc('grant_user_credits', {
          p_user_id: actorUser.id,
          p_amount: activationCost,
          p_tx_type: 'refund',
          p_reference_id: profile.id,
          p_description: `Automatic refund: chart activation failed for ${profile.name}`,
        });
      }

      emitChartLifecycleEvent('chart.preparation.failed', {
        profileId: profile.id,
        userId: actorUser.id,
        creditsCharged: 0,
        preparationStatus: 'failed',
        errorMessage: message,
        reason: 'initial_activation_failed',
      });

      return {
        status: 500,
        body: {
          error: message,
          refunded: Boolean(deducted && activationCost > 0),
          preparationStatus: 'failed',
        },
      };
    }
  })().finally(() => {
    inFlightProfileActivations.delete(profileId);
  });

  inFlightProfileActivations.set(profileId, activationTask);
  const outcome = await activationTask;
  res.status(outcome.status).json(outcome.body);
});

// Desh-Kaal-Patra: Save sanitized Life Context & compute deterministic 0-100% completeness
router.patch('/:id/life-context', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  if (!req.appUser.is_admin) {
    const rate = checkRateLimit(`life_context:${req.appUser.id}`, 40, 10 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Too many context updates recently. Please pause briefly.' });
      return;
    }
  }

  const bodyObj =
    req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? (req.body as Record<string, unknown>)
      : {};
  const isPatchRequest =
    Boolean(bodyObj.patch) && typeof bodyObj.patch === 'object' && !Array.isArray(bodyObj.patch);

  const deepSelectCols = 'id, is_default, life_context_json, deep_profile_json, analyst_notes_json';
  const primaryFetch = await supabaseAdmin
    .from('profiles')
    .select(deepSelectCols)
    .eq('id', req.params.id)
    .eq('user_id', req.appUser.id)
    .maybeSingle();

  let existing = primaryFetch.data as unknown as {
    id: string;
    is_default?: boolean | null;
    life_context_json?: unknown;
    deep_profile_json?: unknown;
    analyst_notes_json?: unknown;
  } | null;
  let hasMigration018Cols = !primaryFetch.error;

  if (primaryFetch.error) {
    hasMigration018Cols = false;
    const pre018Fetch = await supabaseAdmin
      .from('profiles')
      .select('id, is_default, life_context_json')
      .eq('id', req.params.id)
      .eq('user_id', req.appUser.id)
      .maybeSingle();
    if (!pre018Fetch.error && pre018Fetch.data) {
      existing = pre018Fetch.data as unknown as {
        id: string;
        is_default?: boolean | null;
        life_context_json?: unknown;
      };
    } else {
      const fallbackFetch = await supabaseAdmin
        .from('profiles')
        .select('id, life_context_json')
        .eq('id', req.params.id)
        .eq('user_id', req.appUser.id)
        .maybeSingle();
      if (!fallbackFetch.error && fallbackFetch.data) {
        existing = fallbackFetch.data as unknown as { id: string; life_context_json?: unknown };
      } else {
        const minFetch = await supabaseAdmin
          .from('profiles')
          .select('id')
          .eq('id', req.params.id)
          .eq('user_id', req.appUser.id)
          .maybeSingle();
        existing = minFetch.data as unknown as { id: string } | null;
      }
    }
  }

  if (!existing) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }

  const existingObj =
    existing.life_context_json &&
    typeof existing.life_context_json === 'object' &&
    !Array.isArray(existing.life_context_json)
      ? (existing.life_context_json as Record<string, unknown>)
      : {};

  let sanitizedPayload: ReturnType<typeof sanitizeLifeContext>;
  if (isPatchRequest) {
    sanitizedPayload = mergeLifeContextPatch(
      existingObj,
      bodyObj.patch as Partial<LifeContextData>
    );
  } else {
    const preservedBody: Record<string, unknown> = { ...bodyObj };
    for (const bgKey of [
      'core_stress_areas',
      'cited_insights',
      'workplace_context',
      'children_summary',
    ]) {
      if (preservedBody[bgKey] === undefined && existingObj[bgKey] !== undefined) {
        preservedBody[bgKey] = existingObj[bgKey];
      }
    }
    sanitizedPayload = sanitizeLifeContext(preservedBody);
  }
  const { sanitized, completeness } = sanitizedPayload;

  const hasIncomingDeepProfile =
    bodyObj.deep_profile_json !== undefined &&
    bodyObj.deep_profile_json !== null &&
    typeof bodyObj.deep_profile_json === 'object' &&
    !Array.isArray(bodyObj.deep_profile_json);
  const hasIncomingAnalystNotes = Array.isArray(bodyObj.analyst_notes_json);

  const sanitizedDeepProfile = hasIncomingDeepProfile
    ? sanitizeDeepProfile(bodyObj.deep_profile_json)
    : sanitizeDeepProfile(existing.deep_profile_json);
  const sanitizedAnalystNotes = hasIncomingAnalystNotes
    ? sanitizeAnalystNotes(bodyObj.analyst_notes_json)
    : sanitizeAnalystNotes(existing.analyst_notes_json);

  const updateFields: Record<string, unknown> = {
    life_context_json: sanitized,
    life_context_completeness: completeness,
  };
  if (hasMigration018Cols && hasIncomingDeepProfile) {
    updateFields.deep_profile_json = sanitizedDeepProfile;
  }
  if (hasMigration018Cols && hasIncomingAnalystNotes) {
    updateFields.analyst_notes_json = sanitizedAnalystNotes;
  }

  let updatedRes = await supabaseAdmin
    .from('profiles')
    .update(updateFields)
    .eq('id', existing.id)
    .eq('user_id', req.appUser.id)
    .select(hasMigration018Cols ? VEDIC_PROFILE_CONTEXT_COLUMNS : VEDIC_PROFILE_SUMMARY_COLUMNS)
    .single();

  if (
    updatedRes.error &&
    (updateFields.deep_profile_json !== undefined || updateFields.analyst_notes_json !== undefined)
  ) {
    updatedRes = await supabaseAdmin
      .from('profiles')
      .update({
        life_context_json: sanitized,
        life_context_completeness: completeness,
      })
      .eq('id', existing.id)
      .eq('user_id', req.appUser.id)
      .select(VEDIC_PROFILE_SUMMARY_COLUMNS)
      .single();
  }

  const { data: updated, error } = updatedRes;

  if (error || !updated) {
    const msg = String(error?.message || '');
    if (msg.toLowerCase().includes('life_context')) {
      res.status(503).json({
        error: 'Database migration 011 is required before saving Life Context details.',
        code: 'MIGRATION_011_REQUIRED',
      });
      return;
    }
    res.status(500).json({ error: 'Failed to save life context.' });
    return;
  }

  if (existing.is_default === true) {
    await supabaseAdmin
      .from('users')
      .update({
        user_living_context_json: sanitized,
        user_deep_profile_json: sanitizedDeepProfile,
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.appUser.id)
      .then(() => undefined, () => undefined);
  }

  res.json({
    profile: withDefaultMetaFields(updated as unknown as Record<string, unknown>),
    life_context_json: sanitized,
    deep_profile_json: sanitizedDeepProfile,
    analyst_notes_json: sanitizedAnalystNotes,
    completeness,
  });
});

// Explicit Vedic NatalTruthDossierV1 recomputation (Layer A + Two-Stage AI Insights Pipeline)
router.post('/:id/recompute-dossier', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }

  if (!req.appUser.is_admin) {
    const rate = checkRateLimit(`recompute_dossier:${req.appUser.id}`, 8, 10 * 60 * 1000);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Please wait a few minutes before refreshing another dossier.' });
      return;
    }
  }

  const { data: profile, error: fetchErr } = await supabaseAdmin
    .from('profiles')
    .select(
      'id, chart_json, life_context_json, birth_date, birth_time, latitude, longitude, natal_truth_dossier_json, natal_dossier_version'
    )
    .eq('id', req.params.id)
    .eq('user_id', req.appUser.id)
    .maybeSingle();

  if (fetchErr || !profile) {
    // Fallback query if migration 011 columns don't exist yet
    const fallbackProfile = await supabaseAdmin
      .from('profiles')
      .select('id, chart_json, birth_date, birth_time, latitude, longitude')
      .eq('id', req.params.id)
      .eq('user_id', req.appUser.id)
      .maybeSingle();

    if (fallbackProfile.error || !fallbackProfile.data) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    if (!fallbackProfile.data.chart_json) {
      res.status(400).json({ error: 'Birth chart must be compiled before computing dossier.' });
      return;
    }

    const enrichedFallback = enrichCompiledChart(fallbackProfile.data.chart_json as CompiledChartData);
    const conversionCfg = await getBirthChartConversionConfig();
    const birthSig = computeBirthSignature({
      birthDate: String(fallbackProfile.data.birth_date || enrichedFallback.chartJson.meta?.birthDate || ''),
      birthTime: String(fallbackProfile.data.birth_time || enrichedFallback.chartJson.meta?.birthTime || ''),
      latitude: Number(fallbackProfile.data.latitude ?? enrichedFallback.chartJson.meta?.location?.latitude ?? 0),
      longitude: Number(fallbackProfile.data.longitude ?? enrichedFallback.chartJson.meta?.location?.longitude ?? 0),
      ayanamsha: enrichedFallback.chartJson.meta?.ayanamsha || 'lahiri',
    });

    const { outcome, coalesced } = await executeCoalescedDossierRecompute({
      profileId: String(fallbackProfile.data.id),
      birthSignature: birthSig,
      methodologyVersion: conversionCfg.methodology_version,
      task: () =>
        compileNatalTruthDossierSafe(enrichedFallback.chartJson, {
          includeNarrativeKernel: true,
          birthSignature: birthSig,
        }),
    });

    if (!outcome.ok) {
      res.status(502).json({
        error: outcome.error,
        preservedExisting: outcome.preservedExisting,
        coalesced,
      });
      return;
    }

    res.json({
      natal_truth_dossier_json: outcome.dossier,
      natal_dossier_version: CURRENT_NATAL_DOSSIER_VERSION,
      persisted: false,
      coalesced,
    });
    return;
  }

  if (!profile.chart_json) {
    res.status(400).json({ error: 'Birth chart must be compiled before computing dossier.' });
    return;
  }

  try {
    const enriched = enrichCompiledChart(profile.chart_json as CompiledChartData);
    const conversionCfg = await getBirthChartConversionConfig();
    const existingDossier =
      profile.natal_truth_dossier_json && typeof profile.natal_truth_dossier_json === 'object'
        ? (profile.natal_truth_dossier_json as NatalTruthDossierV1)
        : null;
    const birthSignature = computeBirthSignature({
      birthDate: String(profile.birth_date || enriched.chartJson.meta?.birthDate || ''),
      birthTime: String(profile.birth_time || enriched.chartJson.meta?.birthTime || ''),
      latitude: Number(profile.latitude ?? enriched.chartJson.meta?.location?.latitude ?? 0),
      longitude: Number(profile.longitude ?? enriched.chartJson.meta?.location?.longitude ?? 0),
      ayanamsha: enriched.chartJson.meta?.ayanamsha || 'lahiri',
    });

    const { outcome, coalesced } = await executeCoalescedDossierRecompute({
      profileId: String(profile.id),
      birthSignature,
      methodologyVersion: conversionCfg.methodology_version,
      task: () =>
        compileNatalTruthDossierSafe(enriched.chartJson, {
          lifeContext: profile.life_context_json as LifeContextData,
          includeNarrativeKernel: true,
          existingDossier,
          birthSignature,
        }),
    });

    if (!outcome.ok) {
      // Preserve existing natal_truth_dossier_json untouched — never overwrite on AI/verifier failure
      res.status(502).json({
        error: outcome.error,
        preservedExisting: outcome.preservedExisting,
        coalesced,
      });
      return;
    }

    const patch: Record<string, unknown> = {
      natal_truth_dossier_json: outcome.dossier,
      natal_dossier_version: CURRENT_NATAL_DOSSIER_VERSION,
    };
    if (enriched.wasEnriched) {
      patch.chart_json = enriched.chartJson;
      patch.chart_text_context = enriched.chartTextContext;
      patch.updated_at = new Date().toISOString();
    }

    const { error: saveErr } = await supabaseAdmin
      .from('profiles')
      .update(patch)
      .eq('id', profile.id)
      .eq('user_id', req.appUser.id);

    if (!saveErr && enriched.wasEnriched) {
      invalidateProfileChartIntelligenceCache(profile.id);
      dispatchPreparationQueueWakeupNonBlocking({
        profileId: profile.id,
        bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
        reason: 'profile_birth_updated',
        forceReset: true,
      });
    }

    res.json({
      natal_truth_dossier_json: outcome.dossier,
      natal_dossier_version: CURRENT_NATAL_DOSSIER_VERSION,
      persisted: !saveErr,
      coalesced,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to recompute dossier';
    res.status(500).json({ error: msg, preservedExisting: Boolean(profile.natal_truth_dossier_json) });
  }
});

export default router;
