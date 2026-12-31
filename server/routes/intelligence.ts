import { Router, type Response } from 'express';
import { scheduleBackgroundTask } from '../lib/backgroundTask';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { checkRateLimit } from '../services/abuseGuard';
import { getOrFetchDailyTransits, isAstrologyApiConfigured } from '../services/astrologyApi';
import type { CompiledChartData } from '../services/chartCompiler';
import { formatFixedUsd } from '../../lib/currency';
import {
  DEFAULT_CHART_ACTIVATION_CREDITS,
  getPricingConfig,
} from '../services/platformSettings';
import {
  DEV08A_CLOSURE_VERSION,
  DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER,
  DEV08A_OUTSTANDING_REFINEMENT_REGISTER,
} from '../services/analyticalKernel';
import {
  ADMIN_ONLY_SLICE_KEYS,
  applyOverviewTimingOverlay,
  assertAdminLaboratoryAccess,
  authorizeEntityRefAccess,
  buildAllNatalSlicesMap,
  buildDeterministicTransitSnapshotForDate,
  buildEntityRefDeepLinkUrl,
  buildLabProviderDiffReport,
  buildLayerAFromCachedAstroWayCalls,
  buildLineageIndex,
  buildMultiFrameSlicesMap,
  buildTemporalLineageIndex,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  CHART_INTELLIGENCE_HOUSE_FRAMES,
  CHART_INTELLIGENCE_SLICE_KEYS,
  computeProfileAnalyticalRevisions,
  deriveIntelligenceChartVersion,
  doesChartVersionMatch,
  ENTITY_REF_CONTRACT_VERSION,
  extractNatalTemporalCore,
  getCachedNatalBundle,
  getCachedTemporalResult,
  invalidateProfileChartIntelligenceCache,
  isAdminOnlySlice,
  normalizeTargetDateIso,
  projectChartIntelligenceSlice,
  projectOverviewTimingOverlay,
  resolveChartIntelligenceAccess,
  resolveDeterministicEntityRefBundle,
  resolveEntityRefNavigation,
  resolveLazyHimLineageEntry,
  resolveLineageEntity,
  resolveProfileAnalyticalUpdatedAt,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  runTemporalStageFromCore,
  setCachedNatalBundle,
  setCachedNatalTemporalCore,
  setCachedSnapshotRecord,
  setCachedTemporalResult,
  wrapWithEpistemicEnvelope,
  type BridgeProvenanceReport,
  type ChartIntelligenceCacheMeta,
  type ChartIntelligenceEngineResult,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligenceLabPayload,
  type ChartIntelligenceNatalBundle,
  type ChartIntelligenceProfileMeta,
  type ChartIntelligenceSliceKey,
  type ChartIntelligenceSnapshotRecord,
  type ChartIntelligenceSummaryResponse,
  type EpistemicEnvelope,
  type LineageInspectionPayload,
  type OverviewTimingOverlay,
  type SavedProfileBridgeInput,
} from '../services/chartIntelligence';
import {
  enqueueProfilePreparationJob,
  loadLineageEntrySelectively,
  loadNatalDedupSelectively,
  loadNatalSliceSelectively,
  loadNatalTemporalCoreSelectively,
  loadOverviewSnapshotSelectively,
  loadSnapshotMetaHeader,
  loadTemporalSnapshotColumns,
  persistSnapshotToSupabase,
  upsertTemporalSnapshotToSupabase,
} from '../services/chartIntelligenceSnapshotStore';
import { buildTemporalDedupDocument } from '../services/chartIntelligence/dedupBuilder';
import { renderTemporalHybridMarkdown } from '../services/chartIntelligence/markdownRenderer';
import {
  buildRefundRefId,
  PORTABLE_MD_TX_TYPE_TEMPORAL,
} from '../services/chartIntelligence/portableExportBuilder';
import {
  exportPortableNatalPack,
  exportPortableTemporalRefresh,
  getPortableExportStatus,
  PortableExportHttpError,
  type PortableExportPersistenceAdapter,
  type PortableExportProfileHeader,
} from '../services/chartIntelligence/portableExportService';
import { projectTimingRadarFromEngine } from '../services/timingRadar';
import {
  listResumableAstroWaySessions,
  loadAstroWayBatchSession,
} from '../services/v2Engine/astrowayCoordinator';
import {
  ALL_INTELLIGENCE_VIEWS,
  LEGACY_VIEW_ROUTE_MAP,
} from '../../components/app/intelligence/intelligenceTypes';

const router = Router();

const PROFILE_META_COLUMNS_LEGACY =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, updated_at';

const PROFILE_META_COLUMNS = `${PROFILE_META_COLUMNS_LEGACY}, analytical_updated_at`;

const PROFILE_BRIDGE_COLUMNS = `${PROFILE_META_COLUMNS}, chart_json, canonical_layer_a_json`;
const PROFILE_BRIDGE_COLUMNS_NO_CANON = `${PROFILE_META_COLUMNS}, chart_json`;
const PROFILE_BRIDGE_COLUMNS_NO_ANALYTICAL_TS = `${PROFILE_META_COLUMNS_LEGACY}, chart_json, canonical_layer_a_json`;
const PROFILE_BRIDGE_COLUMNS_LEGACY = `${PROFILE_META_COLUMNS_LEGACY}, chart_json`;

const DEFAULT_CANONICAL_COMPOSITES = {
  canonicalCompositePhi: null,
  canonicalCompositeNci: null,
  canonicalCompositeAhi: null,
  canonicalCompositePai: null,
  canonicalCompositeYsi: null,
  canonicalCompositeDsi: null,
  canonicalCompositeHouse: null,
  canonicalUniversalDeliverabilityScore: null,
  canonicalUniversalActivationScore: null,
  compositeAuthorized: false as const,
};

interface RawProfileBridgeRow extends ChartIntelligenceProfileMeta {
  user_id: string;
  chart_json?: CompiledChartData | null;
  canonical_layer_a_json?: Record<string, unknown> | null;
}

function isMissingProfileColumnErr(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    (/column/i.test(msg) && /(does not exist|schema cache)/i.test(msg))
  );
}

function toProfileMeta(row: RawProfileBridgeRow): ChartIntelligenceProfileMeta {
  return {
    id: row.id,
    name: row.name,
    short_name: row.short_name ?? null,
    is_default: Boolean(row.is_default),
    birth_date: row.birth_date,
    birth_time: row.birth_time,
    birth_city: row.birth_city,
    birth_state: row.birth_state ?? null,
    birth_country: row.birth_country,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    timezone_offset: Number(row.timezone_offset),
    is_activated: Boolean(row.is_activated),
    updated_at: String(row.updated_at || ''),
    analytical_updated_at: row.analytical_updated_at ?? null,
  };
}

function toSavedProfileBridgeInput(row: RawProfileBridgeRow): SavedProfileBridgeInput {
  return {
    ...toProfileMeta(row),
    chart_json: row.chart_json ?? null,
    canonical_layer_a_json: row.canonical_layer_a_json ?? null,
  };
}

function buildFreshnessExpectation(
  rowOrMeta: Pick<
    ChartIntelligenceProfileMeta,
    | 'birth_date'
    | 'birth_time'
    | 'latitude'
    | 'longitude'
    | 'timezone_offset'
    | 'is_activated'
    | 'updated_at'
    | 'analytical_updated_at'
  > & {
    chart_json?: CompiledChartData | null;
    canonical_layer_a_json?: Record<string, unknown> | null;
  }
) {
  const revisions = computeProfileAnalyticalRevisions(rowOrMeta);
  return {
    profileUpdatedAt: resolveProfileAnalyticalUpdatedAt(rowOrMeta),
    birthInputRevision: revisions.birthInputRevision,
    chartInputRevision: revisions.chartInputRevision,
  };
}

function paramStr(val: string | string[] | undefined): string {
  return Array.isArray(val) ? String(val[0] || '') : String(val || '');
}

function parseHouseFrame(raw: unknown): ChartIntelligenceHouseFrame {
  const val = typeof raw === 'string' ? raw.trim() : '';
  if ((CHART_INTELLIGENCE_HOUSE_FRAMES as readonly string[]).includes(val)) {
    return val as ChartIntelligenceHouseFrame;
  }
  return 'whole_sign';
}

function parseSliceKey(raw: unknown): ChartIntelligenceSliceKey | null {
  const val = typeof raw === 'string' ? raw.trim() : '';
  if ((CHART_INTELLIGENCE_SLICE_KEYS as readonly string[]).includes(val)) {
    return val as ChartIntelligenceSliceKey;
  }
  return null;
}

function resolveLaboratoryFlag(req: AuthenticatedRequest): boolean {
  const requested =
    req.query?.labMode === 'true' ||
    req.query?.lab === 'true' ||
    req.body?.labMode === true;
  return assertAdminLaboratoryAccess(req.appUser, requested);
}

type DailyTransitVariant = {
  variantKey: string;
  transitSnapshot: ReturnType<typeof buildDeterministicTransitSnapshotForDate>;
  suppliedDailyPlanets?: Awaited<ReturnType<typeof getOrFetchDailyTransits>>['planets'] | null;
  suppliedProviderSource?: string | null;
};

const DAILY_TRANSIT_FETCH_TIMEOUT_MS = 3000;

type ProfileAccessOutcome =
  | { status: 'owned'; profile: ChartIntelligenceProfileMeta & { user_id: string } }
  | { status: 'forbidden' }
  | { status: 'not_found' };

async function fetchProfileAccessOutcome(
  profileId: string,
  userId: string
): Promise<ProfileAccessOutcome> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return { status: 'not_found' };

  let { data, error } = await supabaseAdmin
    .from('profiles')
    .select(PROFILE_META_COLUMNS)
    .eq('id', profileId)
    .maybeSingle();

  if (error && isMissingProfileColumnErr(error)) {
    const legacy = await supabaseAdmin
      .from('profiles')
      .select(PROFILE_META_COLUMNS_LEGACY)
      .eq('id', profileId)
      .maybeSingle();
    data = legacy.data as typeof data;
    error = legacy.error;
  }

  if (error || !data) return { status: 'not_found' };
  const raw = data as unknown as RawProfileBridgeRow;
  if (raw.user_id !== userId) {
    return { status: 'forbidden' };
  }
  return {
    status: 'owned',
    profile: {
      ...toProfileMeta(raw),
      user_id: raw.user_id,
    },
  };
}

async function fetchOwnedProfileMeta(
  profileId: string,
  userId: string
): Promise<(ChartIntelligenceProfileMeta & { user_id: string }) | null> {
  const outcome = await fetchProfileAccessOutcome(profileId, userId);
  return outcome.status === 'owned' ? outcome.profile : null;
}

async function fetchOwnedProfileForBridge(
  profileId: string,
  userId: string
): Promise<RawProfileBridgeRow | null> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return null;

  let { data, error } = await supabaseAdmin
    .from('profiles')
    .select(PROFILE_BRIDGE_COLUMNS)
    .eq('id', profileId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error && isMissingProfileColumnErr(error)) {
    const msg = String(error.message || '');
    const missingCanon = /canonical_layer_a_json/i.test(msg);
    const missingTs = /analytical_updated_at/i.test(msg);
    if (missingCanon && !missingTs) {
      const r = await supabaseAdmin
        .from('profiles')
        .select(PROFILE_BRIDGE_COLUMNS_NO_CANON)
        .eq('id', profileId)
        .eq('user_id', userId)
        .maybeSingle();
      data = r.data as typeof data;
      error = r.error;
    } else if (missingTs && !missingCanon) {
      const r = await supabaseAdmin
        .from('profiles')
        .select(PROFILE_BRIDGE_COLUMNS_NO_ANALYTICAL_TS)
        .eq('id', profileId)
        .eq('user_id', userId)
        .maybeSingle();
      data = r.data as typeof data;
      error = r.error;
    }
    if (error && isMissingProfileColumnErr(error)) {
      const r = await supabaseAdmin
        .from('profiles')
        .select(PROFILE_BRIDGE_COLUMNS_LEGACY)
        .eq('id', profileId)
        .eq('user_id', userId)
        .maybeSingle();
      data = r.data as typeof data;
      error = r.error;
    }
  }

  if (error || !data) return null;
  return data as unknown as RawProfileBridgeRow;
}

async function resolveDailyTransitVariant(targetDateIso: string): Promise<DailyTransitVariant> {
  const todayIso = new Date().toISOString().slice(0, 10);
  if (targetDateIso === todayIso && isAstrologyApiConfigured()) {
    let timerId: ReturnType<typeof setTimeout> | undefined;
    try {
      const daily = await Promise.race([
        getOrFetchDailyTransits(),
        new Promise<null>((resolve) => {
          timerId = setTimeout(() => resolve(null), DAILY_TRANSIT_FETCH_TIMEOUT_MS);
        }),
      ]);
      if (daily?.planets && daily.planets.length > 0) {
        return {
          variantKey: `daily_api_${daily.transitDate || todayIso}`,
          transitSnapshot: buildDeterministicTransitSnapshotForDate(targetDateIso, daily.planets),
          suppliedDailyPlanets: daily.planets,
          suppliedProviderSource: `daily_transits_${daily.transitDate || todayIso}`,
        };
      }
    } catch {
      // Non-fatal: fall through to deterministic local ephemeris
    } finally {
      if (timerId !== undefined) clearTimeout(timerId);
    }
  }

  return {
    variantKey: 'deterministic_local',
    transitSnapshot: buildDeterministicTransitSnapshotForDate(targetDateIso),
    suppliedDailyPlanets: null,
    suppliedProviderSource: null,
  };
}

function scheduleTemporalBundlePersistence(params: {
  engine: ChartIntelligenceEngineResult;
  profileName: string;
  userId: string;
  variantKey: string;
}): void {
  const { engine, profileName, userId, variantKey } = params;
  const temporalProj = projectChartIntelligenceSlice(engine, 'temporal', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });
  const domainsProj = projectChartIntelligenceSlice(engine, 'domains', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });
  const overviewTiming = projectOverviewTimingOverlay(engine);
  const transitsDate = variantKey.startsWith('daily_api_')
    ? variantKey.replace('daily_api_', '')
    : engine.targetDateIso;
  const timingRadar = projectTimingRadarFromEngine({
    engine,
    profileName,
    transitsDate,
  }) as unknown as Record<string, unknown>;

  scheduleBackgroundTask(() =>
    upsertTemporalSnapshotToSupabase({
      profileId: engine.profileId,
      userId,
      natalCacheIdentityHash: engine.natalCacheIdentityHash,
      targetDateIso: engine.targetDateIso,
      houseFrame: 'whole_sign',
      transitVariantKey: variantKey,
      temporalSlice: {
        epistemic: temporalProj.epistemic,
        data: temporalProj.data,
      },
      domainsSlice: {
        epistemic: domainsProj.epistemic,
        data: domainsProj.data,
      },
      overviewTiming,
      timingRadar,
    })
  );
}

async function resolveTemporalEngineFromCore(params: {
  profileMeta: ChartIntelligenceProfileMeta & { user_id: string };
  targetDateIso: string;
  preResolvedTransit?: DailyTransitVariant;
}): Promise<{
  engine: ChartIntelligenceEngineResult;
  cacheMeta: ChartIntelligenceCacheMeta;
  variantKey: string;
} | null> {
  const { profileMeta, targetDateIso } = params;
  const freshness = buildFreshnessExpectation(profileMeta);
  const transit = params.preResolvedTransit ?? (await resolveDailyTransitVariant(targetDateIso));

  const coreRes = await loadNatalTemporalCoreSelectively(
    profileMeta.id,
    profileMeta.user_id,
    freshness
  );
  if (!coreRes) return null;

  const { core, cacheTier: coreCacheTier } = coreRes;
  const cachedEngine = getCachedTemporalResult(
    core.natalCacheIdentityHash,
    targetDateIso,
    transit.variantKey
  );
  if (cachedEngine) {
    return {
      engine: cachedEngine,
      variantKey: transit.variantKey,
      cacheMeta: {
        engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
        natalCacheIdentityHash: cachedEngine.natalCacheIdentityHash,
        temporalCacheIdentityHash: cachedEngine.temporalCacheIdentityHash,
        cacheTier: 'memory_hit',
        natalReusedFromCache: true,
        computedAtUtc: cachedEngine.computedAtUtc,
      },
    };
  }

  const engine = runTemporalStageFromCore(core, {
    targetDateIso,
    transitSnapshot: transit.transitSnapshot,
    suppliedDailyPlanets: transit.suppliedDailyPlanets,
    suppliedProviderSource: transit.suppliedProviderSource,
  });
  setCachedTemporalResult(engine, transit.variantKey);

  scheduleTemporalBundlePersistence({
    engine,
    profileName: profileMeta.name,
    userId: profileMeta.user_id,
    variantKey: transit.variantKey,
  });

  return {
    engine,
    variantKey: transit.variantKey,
    cacheMeta: {
      engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
      natalCacheIdentityHash: engine.natalCacheIdentityHash,
      temporalCacheIdentityHash: engine.temporalCacheIdentityHash,
      cacheTier: coreCacheTier === 'memory_hit' ? 'memory_hit' : 'supabase_hit',
      natalReusedFromCache: true,
      computedAtUtc: engine.computedAtUtc,
    },
  };
}

async function resolveSelectiveOverviewTimingOverlay(params: {
  profileMeta: ChartIntelligenceProfileMeta & { user_id: string };
  natalCacheIdentityHash: string;
  targetDateIso: string;
}): Promise<{
  overlay: OverviewTimingOverlay;
  temporalCacheIdentityHash: string;
  cacheTier: 'memory_hit' | 'supabase_hit';
} | null> {
  const { profileMeta, natalCacheIdentityHash, targetDateIso } = params;
  const freshness = buildFreshnessExpectation(profileMeta);
  const transit = await resolveDailyTransitVariant(targetDateIso);

  const memEngine = getCachedTemporalResult(
    natalCacheIdentityHash,
    targetDateIso,
    transit.variantKey
  );
  if (memEngine) {
    return {
      overlay: projectOverviewTimingOverlay(memEngine),
      temporalCacheIdentityHash: memEngine.temporalCacheIdentityHash,
      cacheTier: 'memory_hit',
    };
  }

  const temporalRow = await loadTemporalSnapshotColumns({
    profileId: profileMeta.id,
    userId: profileMeta.user_id,
    profileUpdatedAt: freshness,
    natalCacheIdentityHash,
    targetDateIso,
    houseFrame: 'whole_sign',
    transitVariantKey: transit.variantKey,
    selectOverviewTiming: true,
  });
  if (temporalRow?.overviewTiming) {
    return {
      overlay: temporalRow.overviewTiming,
      temporalCacheIdentityHash: `temporal_snapshot:${targetDateIso}:${transit.variantKey}`,
      cacheTier: 'supabase_hit',
    };
  }

  const fromCore = await resolveTemporalEngineFromCore({
    profileMeta,
    targetDateIso,
    preResolvedTransit: transit,
  });
  if (!fromCore) return null;

  return {
    overlay: projectOverviewTimingOverlay(fromCore.engine),
    temporalCacheIdentityHash: fromCore.engine.temporalCacheIdentityHash,
    cacheTier: fromCore.cacheMeta.cacheTier === 'memory_hit' ? 'memory_hit' : 'supabase_hit',
  };
}

const inFlightNatalTemporalBundles = new Map<
  string,
  Promise<{
    engine: ChartIntelligenceEngineResult;
    cacheMeta: ChartIntelligenceCacheMeta;
  }>
>();

export async function resolveNatalAndTemporalBundle(
  rowOrMeta: RawProfileBridgeRow | (ChartIntelligenceProfileMeta & { user_id: string }),
  targetDateIso: string,
  options?: {
    forceRefresh?: boolean;
    preResolvedTransit?: DailyTransitVariant;
    laboratoryActive?: boolean;
  }
): Promise<{
  engine: ChartIntelligenceEngineResult;
  cacheMeta: ChartIntelligenceCacheMeta;
}> {
  const laboratoryActive = Boolean(options?.laboratoryActive);
  const profileUpdatedAt = resolveProfileAnalyticalUpdatedAt(rowOrMeta);
  const freshness = buildFreshnessExpectation(rowOrMeta);
  const revisionToken =
    freshness.chartInputRevision ?? freshness.birthInputRevision ?? (profileUpdatedAt || '0');
  const flightKey = `${rowOrMeta.id}::${revisionToken}::${targetDateIso}::${
    options?.preResolvedTransit ? options.preResolvedTransit.variantKey : 'auto'
  }::${laboratoryActive ? 'lab' : 'std'}`;

  if (!options?.forceRefresh) {
    const existingFlight = inFlightNatalTemporalBundles.get(flightKey);
    if (existingFlight) {
      return existingFlight;
    }
  }

  const runResolution = async (): Promise<{
    engine: ChartIntelligenceEngineResult;
    cacheMeta: ChartIntelligenceCacheMeta;
  }> => {
    const cachedNatalRaw = options?.forceRefresh
      ? null
      : getCachedNatalBundle(
          rowOrMeta.id,
          profileUpdatedAt,
          CHART_INTELLIGENCE_BUNDLE_VERSION,
          {
            birthInputRevision: freshness.birthInputRevision,
            chartInputRevision: freshness.chartInputRevision,
          }
        );
    let natalBundle: ChartIntelligenceNatalBundle | null =
      cachedNatalRaw &&
      !cachedNatalRaw.isCoreRehydrated &&
      (!laboratoryActive || !cachedNatalRaw.prunedForProductionLean)
        ? cachedNatalRaw
        : null;

    let natalCacheTier: 'memory_hit' | 'computed_fresh' = 'memory_hit';
    const transitPromise = options?.preResolvedTransit
      ? Promise.resolve(options.preResolvedTransit)
      : resolveDailyTransitVariant(targetDateIso);

    if (!natalBundle) {
      let bridgeRow: RawProfileBridgeRow | null =
        'chart_json' in rowOrMeta ? rowOrMeta : await fetchOwnedProfileForBridge(rowOrMeta.id, rowOrMeta.user_id);
      if (!bridgeRow) {
        bridgeRow = { ...rowOrMeta, chart_json: null };
      }
      natalBundle = runChartIntelligenceNatalPipeline(
        toSavedProfileBridgeInput(bridgeRow),
        laboratoryActive ? { productionLean: false, laboratoryActive: true } : undefined
      );
      if (!laboratoryActive) {
        setCachedNatalBundle(natalBundle);
      }
      natalCacheTier = 'computed_fresh';
    }

    const { variantKey, transitSnapshot, suppliedDailyPlanets, suppliedProviderSource } = await transitPromise;
    const cachedTemporal = options?.forceRefresh
      ? null
      : getCachedTemporalResult(natalBundle.natalCacheIdentityHash, targetDateIso, variantKey);

    if (cachedTemporal && (!laboratoryActive || !cachedTemporal.prunedForProductionLean)) {
      return {
        engine: cachedTemporal,
        cacheMeta: {
          engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
          natalCacheIdentityHash: cachedTemporal.natalCacheIdentityHash,
          temporalCacheIdentityHash: cachedTemporal.temporalCacheIdentityHash,
          cacheTier: (natalCacheTier === 'memory_hit' ? 'memory_hit' : 'computed_fresh') as
            | 'memory_hit'
            | 'computed_fresh',
          natalReusedFromCache: true,
          computedAtUtc: cachedTemporal.computedAtUtc,
        },
      };
    }

    const engine = runChartIntelligenceTemporalStage(natalBundle, {
      targetDateIso,
      transitSnapshot,
      suppliedDailyPlanets,
      suppliedProviderSource,
      ...(laboratoryActive ? { productionLean: false, laboratoryActive: true } : {}),
    });
    if (!laboratoryActive) {
      setCachedTemporalResult(engine, variantKey);
    }

    // Build and cache snapshot record if freshly computed (never overwrite lean shared cache from lab mode)
    if (!laboratoryActive && (natalCacheTier === 'computed_fresh' || options?.forceRefresh)) {
      const overviewProjection = projectChartIntelligenceSlice(engine, 'overview', {
        houseFrame: 'whole_sign',
        laboratoryActive: false,
      });
      const natalSlicesRaw = buildAllNatalSlicesMap(engine);
      const natalSlicesSerializable: Record<string, Record<string, unknown>> = {};
      for (const [k, v] of Object.entries(natalSlicesRaw)) {
        natalSlicesSerializable[k] = {
          epistemic: v.epistemic,
          data: v.data,
        };
      }
      const frameSlices = buildMultiFrameSlicesMap(engine);
      const natalTemporalCore = extractNatalTemporalCore(natalBundle);
      const lineageIndex = buildLineageIndex(engine);

      const persistedUpdatedAt = String(natalBundle.profileUpdatedAt || profileUpdatedAt);
      const snapshotRecord: ChartIntelligenceSnapshotRecord = {
        profileId: rowOrMeta.id,
        userId: rowOrMeta.user_id,
        natalCacheIdentityHash: engine.natalCacheIdentityHash,
        engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
        birthInputRevision: natalBundle.birthInputRevision ?? null,
        chartInputRevision: natalBundle.chartInputRevision ?? null,
        bridgeStatus: engine.bridge.bridgeReport.bridgeStatus,
        bridgeReport: engine.bridge.bridgeReport,
        summaryProjection: overviewProjection.data,
        natalSlices: natalSlicesSerializable,
        frameSlices,
        natalTemporalCore,
        lineageIndex,
        updatedAtUtc: new Date().toISOString(),
      };

      setCachedNatalTemporalCore(natalTemporalCore);
      setCachedSnapshotRecord(persistedUpdatedAt, snapshotRecord);
      scheduleBackgroundTask(() =>
        persistSnapshotToSupabase(rowOrMeta.user_id, persistedUpdatedAt, snapshotRecord)
      );
      scheduleTemporalBundlePersistence({
        engine,
        profileName: rowOrMeta.name,
        userId: rowOrMeta.user_id,
        variantKey,
      });
    }

    return {
      engine,
      cacheMeta: {
        engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
        natalCacheIdentityHash: engine.natalCacheIdentityHash,
        temporalCacheIdentityHash: engine.temporalCacheIdentityHash,
        cacheTier: 'computed_fresh' as const,
        natalReusedFromCache: engine.natalReusedFromCache,
        computedAtUtc: engine.computedAtUtc,
      },
    };
  };

  const promise = runResolution().finally(() => {
    if (inFlightNatalTemporalBundles.get(flightKey) === promise) {
      inFlightNatalTemporalBundles.delete(flightKey);
    }
  });
  inFlightNatalTemporalBundles.set(flightKey, promise);
  return promise;
}

const MAX_BATCH_SLICE_KEYS = 6;

interface ChartIntelligenceSliceResponsePayload {
  profileId: string;
  sliceKey: ChartIntelligenceSliceKey;
  targetDateIso: string;
  houseFrame: ChartIntelligenceHouseFrame;
  laboratoryActive: boolean;
  epistemic: EpistemicEnvelope;
  cache: ChartIntelligenceCacheMeta;
  data: Record<string, unknown>;
}

function isCloudflareWorkerRuntime(): boolean {
  return process.env.CLOUDFLARE_WORKER === '1';
}

/**
 * Returns true ONLY when a full (non-core-rehydrated) `ChartIntelligenceNatalBundle` is
 * already warm in isolate memory. Deliberately does NOT treat `getCachedSnapshotRecord` as
 * sufficient because `resolveNatalAndTemporalBundle()` cannot build an engine result from a
 * serialized snapshot record without invoking `runChartIntelligenceNatalPipeline()` (OPS-009).
 */
export function hasWarmFullNatalBundle(
  profileId: string,
  profileOrUpdatedAt:
    | string
    | (Pick<
        ChartIntelligenceProfileMeta,
        | 'birth_date'
        | 'birth_time'
        | 'latitude'
        | 'longitude'
        | 'timezone_offset'
        | 'is_activated'
        | 'updated_at'
        | 'analytical_updated_at'
      > & {
        chart_json?: CompiledChartData | null;
        canonical_layer_a_json?: Record<string, unknown> | null;
      }),
  options?: { laboratoryActive?: boolean }
): boolean {
  const profileUpdatedAt =
    typeof profileOrUpdatedAt === 'string'
      ? profileOrUpdatedAt
      : resolveProfileAnalyticalUpdatedAt(profileOrUpdatedAt);
  const revisions =
    typeof profileOrUpdatedAt === 'string'
      ? null
      : computeProfileAnalyticalRevisions(profileOrUpdatedAt);
  const cached = getCachedNatalBundle(
    profileId,
    profileUpdatedAt,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    revisions
  );
  return Boolean(
    cached &&
      !cached.isCoreRehydrated &&
      (!options?.laboratoryActive || !cached.prunedForProductionLean)
  );
}

function sendSnapshotPending202(
  res: Response,
  options?: {
    profile?: {
      id: string;
      user_id: string;
      updated_at?: string | null;
      analytical_updated_at?: string | null;
    };
    enqueued?: boolean;
    message?: string;
  }
): void {
  if (options?.profile && options.enqueued === undefined) {
    const p = options.profile;
    const analyticalUpdatedAt = resolveProfileAnalyticalUpdatedAt(p) || null;
    scheduleBackgroundTask(async () => {
      await enqueueProfilePreparationJob({
        profileId: p.id,
        userId: p.user_id,
        profileUpdatedAt: analyticalUpdatedAt,
        bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
        reason: 'snapshot_pending_miss',
      });
    });
  }
  res.setHeader('Cache-Control', 'no-store');
  res.status(202).json({
    status: 'preparing',
    code: 'SNAPSHOT_PENDING',
    message: options?.message || 'Chart intelligence snapshot is being prepared.',
    retryAfterMs: 2000,
    ...(typeof options?.enqueued === 'boolean' ? { enqueued: options.enqueued } : {}),
  });
}

function buildFallbackOverviewEpistemic(
  bridgeReport: BridgeProvenanceReport,
  houseFrame: ChartIntelligenceHouseFrame
): EpistemicEnvelope {
  return wrapWithEpistemicEnvelope(
    {
      isMultidimensionalVector: true,
      hasMethodologicalCaveat:
        houseFrame !== 'whole_sign' || bridgeReport.bridgeStatus !== 'full_canonical',
    },
    {
      conventionTags: [
        `houseFrame:${houseFrame}`,
        `ayanamsa:${bridgeReport.ayanamsa}`,
        `node:${bridgeReport.nodeConvention}`,
        `strength:${bridgeReport.canonicalStrengthStatus}`,
      ],
      caveats: bridgeReport.caveats,
    }
  );
}

async function tryResolveSummarySelectively(params: {
  profileMeta: ChartIntelligenceProfileMeta & { user_id: string };
  access: ReturnType<typeof resolveChartIntelligenceAccess>;
  laboratoryActive: boolean;
  houseFrame: ChartIntelligenceHouseFrame;
  targetDateIso: string;
  todayIso: string;
}): Promise<{
  summary: ChartIntelligenceSummaryResponse;
  overviewEpistemic: EpistemicEnvelope;
} | null> {
  const { profileMeta, access, laboratoryActive, houseFrame, targetDateIso, todayIso } = params;
  const freshness = buildFreshnessExpectation(profileMeta);

  const overviewSnap = await loadOverviewSnapshotSelectively(
    profileMeta.id,
    profileMeta.user_id,
    freshness,
    houseFrame
  );
  if (!overviewSnap || !overviewSnap.header.bridgeReport) {
    return null;
  }

  const overviewEpistemic = buildFallbackOverviewEpistemic(
    overviewSnap.header.bridgeReport,
    houseFrame
  );

  if (targetDateIso === todayIso) {
    return {
      overviewEpistemic,
      summary: {
        profile: profileMeta,
        access,
        laboratoryActive,
        bridge: overviewSnap.header.bridgeReport,
        cache: {
          engineBundleVersion: overviewSnap.header.engineBundleVersion,
          natalCacheIdentityHash: overviewSnap.header.natalCacheIdentityHash,
          temporalCacheIdentityHash: 'snapshot_overview',
          cacheTier: overviewSnap.cacheTier,
          natalReusedFromCache: true,
          computedAtUtc: overviewSnap.header.updatedAtUtc,
        },
        canonicalComposites: DEFAULT_CANONICAL_COMPOSITES,
        overview: overviewSnap.overviewData,
      },
    };
  }

  const overlayRes = await resolveSelectiveOverviewTimingOverlay({
    profileMeta,
    natalCacheIdentityHash: overviewSnap.header.natalCacheIdentityHash,
    targetDateIso,
  });
  if (!overlayRes) {
    return null;
  }

  return {
    overviewEpistemic,
    summary: {
      profile: profileMeta,
      access,
      laboratoryActive,
      bridge: overviewSnap.header.bridgeReport,
      cache: {
        engineBundleVersion: overviewSnap.header.engineBundleVersion,
        natalCacheIdentityHash: overviewSnap.header.natalCacheIdentityHash,
        temporalCacheIdentityHash: overlayRes.temporalCacheIdentityHash,
        cacheTier:
          overviewSnap.cacheTier === 'memory_hit' && overlayRes.cacheTier === 'memory_hit'
            ? 'memory_hit'
            : 'supabase_hit',
        natalReusedFromCache: true,
        computedAtUtc: overviewSnap.header.updatedAtUtc,
      },
      canonicalComposites: DEFAULT_CANONICAL_COMPOSITES,
      overview: applyOverviewTimingOverlay(overviewSnap.overviewData, overlayRes.overlay),
    },
  };
}

async function tryResolveSliceSelectively(params: {
  profileMeta: ChartIntelligenceProfileMeta & { user_id: string };
  sliceKey: ChartIntelligenceSliceKey;
  houseFrame: ChartIntelligenceHouseFrame;
  targetDateIso: string;
  todayIso: string;
  laboratoryActive: boolean;
  getTransit?: () => Promise<DailyTransitVariant>;
  getHeader?: () => Promise<Awaited<ReturnType<typeof loadSnapshotMetaHeader>>>;
}): Promise<ChartIntelligenceSliceResponsePayload | null> {
  const {
    profileMeta,
    sliceKey,
    houseFrame,
    targetDateIso,
    todayIso,
    laboratoryActive,
    getTransit,
    getHeader,
  } = params;

  const isTemporalSlice = sliceKey === 'domains' || sliceKey === 'temporal';
  const isLabModifiedSlice =
    laboratoryActive &&
    (sliceKey === 'planets' ||
      sliceKey === 'ascendant' ||
      sliceKey === 'houses' ||
      sliceKey === 'yogas_doshas');

  const freshness = buildFreshnessExpectation(profileMeta);

  if (isTemporalSlice && !isAdminOnlySlice(sliceKey)) {
    const transit = getTransit ? await getTransit() : await resolveDailyTransitVariant(targetDateIso);
    const header = getHeader
      ? await getHeader()
      : await loadSnapshotMetaHeader(profileMeta.id, profileMeta.user_id, freshness);

    if (header) {
      const memEngine = getCachedTemporalResult(
        header.natalCacheIdentityHash,
        targetDateIso,
        transit.variantKey
      );
      if (memEngine) {
        const projected = projectChartIntelligenceSlice(memEngine, sliceKey, {
          houseFrame,
          laboratoryActive,
        });
        return {
          profileId: profileMeta.id,
          sliceKey,
          targetDateIso,
          houseFrame,
          laboratoryActive,
          epistemic: projected.epistemic,
          cache: {
            engineBundleVersion: header.engineBundleVersion,
            natalCacheIdentityHash: header.natalCacheIdentityHash,
            temporalCacheIdentityHash: memEngine.temporalCacheIdentityHash,
            cacheTier: 'memory_hit',
            natalReusedFromCache: true,
            computedAtUtc: memEngine.computedAtUtc,
          },
          data: projected.data,
        };
      }

      const cachedTemporalRow = await loadTemporalSnapshotColumns({
        profileId: profileMeta.id,
        userId: profileMeta.user_id,
        profileUpdatedAt: freshness,
        natalCacheIdentityHash: header.natalCacheIdentityHash,
        targetDateIso,
        houseFrame: 'whole_sign',
        transitVariantKey: transit.variantKey,
        selectTemporalSlice: sliceKey === 'temporal',
        selectDomainsSlice: sliceKey === 'domains',
      });
      const cachedSlicePayload =
        sliceKey === 'temporal'
          ? cachedTemporalRow?.temporalSlice
          : cachedTemporalRow?.domainsSlice;

      if (cachedSlicePayload) {
        return {
          profileId: profileMeta.id,
          sliceKey,
          targetDateIso,
          houseFrame,
          laboratoryActive,
          epistemic: cachedSlicePayload.epistemic,
          cache: {
            engineBundleVersion: header.engineBundleVersion,
            natalCacheIdentityHash: header.natalCacheIdentityHash,
            temporalCacheIdentityHash: `temporal_snapshot:${targetDateIso}:${transit.variantKey}`,
            cacheTier: 'supabase_hit',
            natalReusedFromCache: true,
            computedAtUtc: cachedTemporalRow!.updatedAtUtc,
          },
          data: cachedSlicePayload.data,
        };
      }

      const fromCore = await resolveTemporalEngineFromCore({
        profileMeta,
        targetDateIso,
        preResolvedTransit: transit,
      });
      if (fromCore) {
        const projected = projectChartIntelligenceSlice(fromCore.engine, sliceKey, {
          houseFrame,
          laboratoryActive,
        });
        return {
          profileId: profileMeta.id,
          sliceKey,
          targetDateIso,
          houseFrame,
          laboratoryActive,
          epistemic: projected.epistemic,
          cache: fromCore.cacheMeta,
          data: projected.data,
        };
      }
    }
    return null;
  }

  const canServeFromSnapshot =
    !isAdminOnlySlice(sliceKey) && !isTemporalSlice && !isLabModifiedSlice;
  if (!canServeFromSnapshot) {
    return null;
  }

  const selectiveSlice = await loadNatalSliceSelectively(
    profileMeta.id,
    profileMeta.user_id,
    freshness,
    sliceKey,
    houseFrame
  );
  if (!selectiveSlice) {
    return null;
  }

  let sliceData: Record<string, unknown> | null = selectiveSlice.record.slice.data;
  let cacheTier: 'memory_hit' | 'supabase_hit' = selectiveSlice.cacheTier;
  let temporalCacheIdentityHash = 'snapshot_natal';

  if (sliceKey === 'overview' && targetDateIso !== todayIso) {
    const overlayRes = await resolveSelectiveOverviewTimingOverlay({
      profileMeta,
      natalCacheIdentityHash: selectiveSlice.record.natalCacheIdentityHash,
      targetDateIso,
    });
    if (!overlayRes) {
      sliceData = null;
    } else {
      sliceData = applyOverviewTimingOverlay(sliceData, overlayRes.overlay);
      temporalCacheIdentityHash = overlayRes.temporalCacheIdentityHash;
      if (overlayRes.cacheTier === 'supabase_hit') cacheTier = 'supabase_hit';
    }
  }

  if (!sliceData) {
    return null;
  }

  return {
    profileId: profileMeta.id,
    sliceKey,
    targetDateIso,
    houseFrame,
    laboratoryActive,
    epistemic: selectiveSlice.record.slice.epistemic,
    cache: {
      engineBundleVersion: selectiveSlice.record.engineBundleVersion,
      natalCacheIdentityHash: selectiveSlice.record.natalCacheIdentityHash,
      temporalCacheIdentityHash,
      cacheTier,
      natalReusedFromCache: true,
      computedAtUtc: selectiveSlice.record.updatedAtUtc,
    },
    data: sliceData,
  };
}

function sendRateLimitedIfExceeded(req: AuthenticatedRequest, res: Response): boolean {
  const userId = req.appUser?.id;
  if (!userId) return false;
  const rl = checkRateLimit(`intelligence:${userId}`, 90, 60_000);
  if (!rl.allowed) {
    res.status(429).json({
      error: 'Too many Chart Intelligence requests. Please pause a moment.',
      retryAfterSec: rl.retryAfterSec,
    });
    return true;
  }
  return false;
}

async function sendActivationRequired402(
  res: Response,
  profileMeta: ChartIntelligenceProfileMeta,
  actorUser: NonNullable<AuthenticatedRequest['appUser']>
): Promise<void> {
  const isAdminExempt = Boolean(actorUser.is_admin);
  let activationCostCredits = DEFAULT_CHART_ACTIVATION_CREDITS;
  if (isAdminExempt) {
    activationCostCredits = 0;
  } else {
    try {
      const pricing = await getPricingConfig();
      const tierSlug = actorUser.tier || 'personal';
      const tierCfg = pricing.membership_tiers?.find((t) => t.slug === tierSlug);
      const rawCost = pricing.chart_activation_credits ?? tierCfg?.activationCostCredits;
      activationCostCredits =
        typeof rawCost === 'number' && Number.isFinite(rawCost) && rawCost >= 0
          ? Math.round(rawCost)
          : DEFAULT_CHART_ACTIVATION_CREDITS;
    } catch {
      activationCostCredits = DEFAULT_CHART_ACTIVATION_CREDITS;
    }
  }

  const formattedPrice = formatFixedUsd(activationCostCredits);
  res.setHeader('Cache-Control', 'no-store');
  res.status(402).json({
    status: 'entitlement_required',
    code: 'ENTITLEMENT_REQUIRED',
    entitlementRequired: true,
    profileId: profileMeta.id,
    commercialStatus: 'saved',
    preparationStatus: 'not_started',
    error: isAdminExempt
      ? 'Activate this chart profile to unlock Chart Intelligence.'
      : `Activate this birth chart (${formattedPrice} one-time) to unlock Chart Intelligence.`,
    message: isAdminExempt
      ? 'This chart is saved but not yet activated. Admin test activation is exempt from charges.'
      : `This birth chart is saved for free. Activate it once for ${formattedPrice} to unlock full Chart Intelligence, mini-apps, and timing layers.`,
    activationCostCredits,
    creditsBalance: Number(actorUser.credits_balance || 0),
    isAdminExempt,
    addFundsUrl: '/app/billing',
    activateUrl: '/app/profiles',
    profile: {
      id: profileMeta.id,
      name: profileMeta.name,
      short_name: profileMeta.short_name ?? null,
      is_default: Boolean(profileMeta.is_default),
      birth_date: profileMeta.birth_date,
      birth_time: profileMeta.birth_time,
      birth_city: profileMeta.birth_city,
      birth_state: profileMeta.birth_state ?? null,
      birth_country: profileMeta.birth_country,
      is_activated: false,
    },
  });
}

// ─── Chart Intelligence Paywall Helpers (One-time permanent unlock per profile) ─
async function resolveCiUnlockStatus(
  profileId: string,
  actorUser: NonNullable<AuthenticatedRequest['appUser']>
): Promise<{
  paywallEnabled: boolean;
  isUnlocked: boolean;
  unlockCostCredits: number;
  isAdminExempt: boolean;
  unlockSource: string | null;
  unlockedAt: string | null;
}> {
  const pricing = await getPricingConfig();
  const paywallEnabled = pricing.chart_intelligence_paywall_enabled !== false;
  const unlockCostCredits = Math.max(
    0,
    Math.round(Number(pricing.chart_intelligence_unlock_credits ?? 20000))
  );
  const isAdminExempt = Boolean(actorUser.is_admin);

  if (!paywallEnabled || isAdminExempt || unlockCostCredits === 0) {
    return {
      paywallEnabled,
      isUnlocked: true,
      unlockCostCredits,
      isAdminExempt,
      unlockSource: isAdminExempt ? 'admin_grant' : 'complimentary',
      unlockedAt: null,
    };
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return {
      paywallEnabled,
      isUnlocked: false,
      unlockCostCredits,
      isAdminExempt: false,
      unlockSource: null,
      unlockedAt: null,
    };
  }

  const { data: unlockRow, error } = await supabaseAdmin
    .from('chart_intelligence_unlocks')
    .select('id, unlock_source, unlocked_at')
    .eq('profile_id', profileId)
    .eq('user_id', actorUser.id)
    .is('refunded_at', null)
    .maybeSingle();

  if (!error && unlockRow) {
    return {
      paywallEnabled,
      isUnlocked: true,
      unlockCostCredits,
      isAdminExempt: false,
      unlockSource: String(unlockRow.unlock_source || 'credits'),
      unlockedAt: unlockRow.unlocked_at ? String(unlockRow.unlocked_at) : null,
    };
  }

  return {
    paywallEnabled,
    isUnlocked: false,
    unlockCostCredits,
    isAdminExempt: false,
    unlockSource: null,
    unlockedAt: null,
  };
}

function sendCiUnlockRequired402(
  res: Response,
  profileMeta: ChartIntelligenceProfileMeta,
  actorUser: NonNullable<AuthenticatedRequest['appUser']>,
  unlockCostCredits: number
): void {
  const formattedPrice = formatFixedUsd(unlockCostCredits);
  res.setHeader('Cache-Control', 'no-store');
  res.status(402).json({
    status: 'chart_intelligence_unlock_required',
    code: 'CHART_INTELLIGENCE_LOCKED',
    ciUnlockRequired: true,
    profileId: profileMeta.id,
    profileLabel: profileMeta.short_name || profileMeta.name,
    error: `Unlock the complete Chart Intelligence Dashboard (${formattedPrice} one-time per profile) to view this module.`,
    unlockCostCredits,
    creditsBalance: Number(actorUser.credits_balance || 0),
    addFundsUrl: '/app/billing',
  });
}

async function resolveLivePortableExportPricing() {
  const pricing = await getPricingConfig();
  const packCredits = Math.max(0, Math.round(Number(pricing.portable_md_pack_credits ?? 2500)));
  const temporalRefreshCredits = Math.max(
    0,
    Math.round(Number(pricing.portable_md_temporal_refresh_credits ?? 250))
  );
  return {
    packCredits,
    packUsdSuggested: packCredits / 1000,
    temporalRefreshCredits,
  };
}

// ─── 1b. GET /api/intelligence/profiles/:profileId/unlock-status ────────────
router.get('/profiles/:profileId/unlock-status', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const profileId = paramStr(req.params.profileId).trim();
  if (!isValidUuid(profileId)) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }
  try {
    const profileOutcome = await fetchProfileAccessOutcome(profileId, req.appUser.id);
    if (profileOutcome.status === 'forbidden') {
      res.status(403).json({ error: 'Access denied: you do not own this chart profile.' });
      return;
    }
    if (profileOutcome.status === 'not_found') {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const status = await resolveCiUnlockStatus(profileId, req.appUser);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      profileId,
      isActivated: Boolean(profileOutcome.profile.is_activated),
      creditsBalance: Number(req.appUser.credits_balance || 0),
      ...status,
    });
  } catch (err) {
    logger.error('[intelligence] unlock-status error', { profileId, error: err });
    res.status(500).json({ error: 'Unable to check Chart Intelligence unlock status.' });
  }
});

// ─── 1c. POST /api/intelligence/profiles/:profileId/unlock ──────────────────
router.post('/profiles/:profileId/unlock', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const profileId = paramStr(req.params.profileId).trim();
  if (!isValidUuid(profileId)) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }

  try {
    const profileOutcome = await fetchProfileAccessOutcome(profileId, req.appUser.id);
    if (profileOutcome.status === 'forbidden') {
      res.status(403).json({ error: 'Access denied: you do not own this chart profile.' });
      return;
    }
    if (profileOutcome.status === 'not_found') {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const profileMeta = profileOutcome.profile;
    if (!profileMeta.is_activated) {
      await sendActivationRequired402(res, profileMeta, req.appUser);
      return;
    }

    const pricing = await getPricingConfig();
    const isAdminExempt = Boolean(req.appUser.is_admin);
    const paywallEnabled = pricing.chart_intelligence_paywall_enabled !== false;
    const unlockCostCredits =
      isAdminExempt || !paywallEnabled
        ? 0
        : Math.max(0, Math.round(Number(pricing.chart_intelligence_unlock_credits ?? 20000)));
    const unlockSource = isAdminExempt
      ? 'admin_grant'
      : unlockCostCredits === 0
      ? 'complimentary'
      : 'credits';
    const profileLabel = profileMeta.short_name || profileMeta.name || 'Profile';

    const { data: rpcRes, error: rpcErr } = await supabaseAdmin.rpc('unlock_chart_intelligence_atomic', {
      p_user_id: req.appUser.id,
      p_profile_id: profileId,
      p_amount: unlockCostCredits,
      p_reference_id: `ci_unlock:${profileId}`,
      p_description: `Chart Intelligence Dashboard unlock — ${profileLabel}`,
      p_unlock_source: unlockSource,
    });

    if (rpcErr) {
      logger.error('[intelligence] unlock_chart_intelligence_atomic RPC failed', { profileId, error: rpcErr });
      res.status(503).json({
        error: 'Chart Intelligence unlock service requires migration 061 to be applied.',
        code: 'UNLOCK_RPC_UNAVAILABLE',
      });
      return;
    }

    const payload = (rpcRes || {}) as {
      ok?: boolean;
      error?: string;
      already_unlocked?: boolean;
      credits_charged?: number;
      balance?: number;
      required_credits?: number;
      unlock_id?: string;
    };

    if (payload.ok === false) {
      if (payload.error === 'INSUFFICIENT_CREDITS') {
        res.status(402).json({
          error: `Insufficient balance. You need ${formatFixedUsd(unlockCostCredits)} to unlock Chart Intelligence for this profile.`,
          code: 'INSUFFICIENT_CREDITS',
          requiredCredits: unlockCostCredits,
          creditsBalance: Number(payload.balance ?? req.appUser.credits_balance ?? 0),
          addFundsUrl: '/app/billing',
        });
        return;
      }
      if (payload.error === 'PROFILE_FORBIDDEN') {
        res.status(403).json({ error: 'Access denied: you do not own this chart profile.' });
        return;
      }
      if (payload.error === 'PROFILE_NOT_ACTIVATED') {
        await sendActivationRequired402(res, profileMeta, req.appUser);
        return;
      }
      res.status(400).json({ error: payload.error || 'Could not unlock Chart Intelligence.' });
      return;
    }

    res.json({
      ok: true,
      unlocked: true,
      alreadyUnlocked: Boolean(payload.already_unlocked),
      profileId,
      unlockId: payload.unlock_id || null,
      creditsCharged: Number(payload.credits_charged ?? 0),
      creditsBalanceAfter: Number(payload.balance ?? req.appUser.credits_balance ?? 0),
      unlockSource,
    });
  } catch (err) {
    logger.error('[intelligence] unlock route error', { profileId, error: err });
    res.status(500).json({ error: 'Unable to unlock Chart Intelligence right now.' });
  }
});

// ─── 1. GET /api/intelligence/profiles ───────────────────────────────────────
router.get('/profiles', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  try {
    let { data, error } = await supabaseAdmin
      .from('profiles')
      .select(PROFILE_META_COLUMNS)
      .eq('user_id', req.appUser.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: true });

    if (error && isMissingProfileColumnErr(error)) {
      const legacy = await supabaseAdmin
        .from('profiles')
        .select(PROFILE_META_COLUMNS_LEGACY)
        .eq('user_id', req.appUser.id)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: true });
      data = legacy.data as typeof data;
      error = legacy.error;
    }

    if (error) {
      res.status(500).json({ error: 'Failed to load profiles for Chart Intelligence' });
      return;
    }

    const profiles = (data || []) as unknown as ChartIntelligenceProfileMeta[];
    const defaultProfile = profiles.find((p) => p.is_default) || profiles[0] || null;
    const access = resolveChartIntelligenceAccess(req.appUser);

    res.json({
      profiles,
      defaultProfileId: defaultProfile?.id ?? null,
      access,
      bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to list Chart Intelligence profiles',
    });
  }
});

// ─── 2. GET /api/intelligence/profiles/:profileId/summary ────────────────────
router.get('/profiles/:profileId/summary', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const access = resolveChartIntelligenceAccess(req.appUser);
  const laboratoryActive = resolveLaboratoryFlag(req);
  const houseFrame = parseHouseFrame(req.query?.houseFrame);
  const targetDateIso = normalizeTargetDateIso(
    typeof req.query?.targetDateIso === 'string' ? req.query.targetDateIso : undefined
  );

  try {
    const profileOutcome = await fetchProfileAccessOutcome(paramStr(req.params.profileId), req.appUser.id);
    if (profileOutcome.status === 'forbidden') {
      res.status(403).json({ error: 'Access denied: you do not own this chart profile.' });
      return;
    }
    if (profileOutcome.status === 'not_found') {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const profileMeta = profileOutcome.profile;
    if (!profileMeta.is_activated) {
      await sendActivationRequired402(res, profileMeta, req.appUser);
      return;
    }

    const profileUpdatedAt = resolveProfileAnalyticalUpdatedAt(profileMeta);
    const todayIso = new Date().toISOString().slice(0, 10);

    // Read-first selective snapshot path for ANY houseFrame and ANY targetDateIso
    const selective = await tryResolveSummarySelectively({
      profileMeta,
      access,
      laboratoryActive,
      houseFrame,
      targetDateIso,
      todayIso,
    });
    if (selective) {
      if (targetDateIso === todayIso) {
        res.setHeader('Cache-Control', 'private, max-age=60');
      }
      res.json(selective.summary);
      return;
    }

    if (isCloudflareWorkerRuntime() && !hasWarmFullNatalBundle(profileMeta.id, profileMeta, { laboratoryActive })) {
      sendSnapshotPending202(res, { profile: profileMeta });
      return;
    }

    const { engine, cacheMeta } = await resolveNatalAndTemporalBundle(profileMeta, targetDateIso, {
      laboratoryActive,
    });
    const overviewSlice = projectChartIntelligenceSlice(engine, 'overview', {
      houseFrame,
      laboratoryActive,
    });

    const payload: ChartIntelligenceSummaryResponse = {
      profile: profileMeta,
      access,
      laboratoryActive,
      bridge: engine.bridge.bridgeReport,
      cache: cacheMeta,
      canonicalComposites: DEFAULT_CANONICAL_COMPOSITES,
      overview: overviewSlice.data,
    };
    if (targetDateIso === todayIso) {
      res.setHeader('Cache-Control', 'private, max-age=60');
    }
    res.json(payload);
  } catch (err) {
    logger.error('[intelligence] Summary route error', { error: err });
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to compute Chart Intelligence summary',
    });
  }
});

// ─── 2b. GET /api/intelligence/profiles/:profileId/bootstrap ─────────────────
router.get('/profiles/:profileId/bootstrap', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const rawSliceKey = typeof req.query?.sliceKey === 'string' ? req.query.sliceKey.trim() : '';
  const sliceKey = rawSliceKey ? parseSliceKey(rawSliceKey) : 'overview';
  if (!sliceKey) {
    res.status(400).json({ error: 'Unknown Chart Intelligence slice key' });
    return;
  }

  if (isAdminOnlySlice(sliceKey) && !req.appUser.is_admin) {
    res.status(403).json({
      error: 'Laboratory diagnostics are restricted to platform administrators.',
    });
    return;
  }

  const access = resolveChartIntelligenceAccess(req.appUser);
  const laboratoryActive = resolveLaboratoryFlag(req);
  const houseFrame = parseHouseFrame(req.query?.houseFrame);
  const targetDateIso = normalizeTargetDateIso(
    typeof req.query?.targetDateIso === 'string' ? req.query.targetDateIso : undefined
  );

  try {
    const profileOutcome = await fetchProfileAccessOutcome(paramStr(req.params.profileId), req.appUser.id);
    if (profileOutcome.status === 'forbidden') {
      res.status(403).json({ error: 'Access denied: you do not own this chart profile.' });
      return;
    }
    if (profileOutcome.status === 'not_found') {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const profileMeta = profileOutcome.profile;
    if (!profileMeta.is_activated) {
      await sendActivationRequired402(res, profileMeta, req.appUser);
      return;
    }
    const profileUpdatedAt = resolveProfileAnalyticalUpdatedAt(profileMeta);
    const todayIso = new Date().toISOString().slice(0, 10);
    const isTemporalSlice = sliceKey === 'domains' || sliceKey === 'temporal';

    const selectiveOverviewPromise = tryResolveSummarySelectively({
      profileMeta,
      access,
      laboratoryActive,
      houseFrame,
      targetDateIso,
      todayIso,
    });

    const selectiveInitialSlicePromise =
      sliceKey === 'overview'
        ? Promise.resolve(null)
        : tryResolveSliceSelectively({
            profileMeta,
            sliceKey,
            houseFrame,
            targetDateIso,
            todayIso,
            laboratoryActive,
          });

    const [selectiveSummary, selectiveInitialSlice] = await Promise.all([
      selectiveOverviewPromise,
      selectiveInitialSlicePromise,
    ]);

    if (selectiveSummary && (sliceKey === 'overview' || selectiveInitialSlice)) {
      const initialSlice: ChartIntelligenceSliceResponsePayload =
        sliceKey === 'overview'
          ? {
              profileId: profileMeta.id,
              sliceKey: 'overview',
              targetDateIso,
              houseFrame,
              laboratoryActive,
              epistemic: selectiveSummary.overviewEpistemic,
              cache: selectiveSummary.summary.cache,
              data: selectiveSummary.summary.overview,
            }
          : selectiveInitialSlice!;

      if (!isTemporalSlice && !isAdminOnlySlice(sliceKey) && targetDateIso === todayIso) {
        res.setHeader('Cache-Control', 'private, max-age=60');
      }

      res.json({
        ...selectiveSummary.summary,
        initialSlice,
      });
      return;
    }

    if (isCloudflareWorkerRuntime() && !hasWarmFullNatalBundle(profileMeta.id, profileMeta, { laboratoryActive })) {
      sendSnapshotPending202(res, { profile: profileMeta });
      return;
    }

    const { engine, cacheMeta } = await resolveNatalAndTemporalBundle(profileMeta, targetDateIso, {
      laboratoryActive,
    });
    const overviewSlice = projectChartIntelligenceSlice(engine, 'overview', {
      houseFrame,
      laboratoryActive,
    });
    const projectedInitialSlice =
      sliceKey === 'overview'
        ? overviewSlice
        : projectChartIntelligenceSlice(engine, sliceKey, {
            houseFrame,
            laboratoryActive,
          });

    const initialSlice: ChartIntelligenceSliceResponsePayload = {
      profileId: profileMeta.id,
      sliceKey,
      targetDateIso,
      houseFrame,
      laboratoryActive,
      epistemic: projectedInitialSlice.epistemic,
      cache: cacheMeta,
      data: projectedInitialSlice.data,
    };

    if (!isTemporalSlice && !isAdminOnlySlice(sliceKey) && targetDateIso === todayIso) {
      res.setHeader('Cache-Control', 'private, max-age=60');
    }

    res.json({
      profile: profileMeta,
      access,
      laboratoryActive,
      bridge: engine.bridge.bridgeReport,
      cache: cacheMeta,
      canonicalComposites: DEFAULT_CANONICAL_COMPOSITES,
      overview: overviewSlice.data,
      initialSlice,
    });
  } catch (err) {
    logger.error('[intelligence] Bootstrap route error', { sliceKey, error: err });
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to bootstrap Chart Intelligence workspace',
    });
  }
});

// ─── 3. GET /api/intelligence/profiles/:profileId/slice/:sliceKey ────────────
router.get(
  '/profiles/:profileId/slice/:sliceKey',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    if (!req.appUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (sendRateLimitedIfExceeded(req, res)) return;

    const sliceKey = parseSliceKey(req.params.sliceKey);
    if (!sliceKey) {
      res.status(400).json({ error: 'Unknown Chart Intelligence slice key' });
      return;
    }

    if (isAdminOnlySlice(sliceKey) && !req.appUser.is_admin) {
      res.status(403).json({
        error: 'Laboratory diagnostics are restricted to platform administrators.',
      });
      return;
    }

    const houseFrame = parseHouseFrame(req.query?.houseFrame);
    const targetDateIso = normalizeTargetDateIso(
      typeof req.query?.targetDateIso === 'string' ? req.query.targetDateIso : undefined
    );
    const laboratoryActive = resolveLaboratoryFlag(req);

    try {
      const profileOutcome = await fetchProfileAccessOutcome(paramStr(req.params.profileId), req.appUser.id);
      if (profileOutcome.status === 'forbidden') {
        res.status(403).json({ error: 'Access denied: you do not own this chart profile.' });
        return;
      }
      if (profileOutcome.status === 'not_found') {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }
      const profileMeta = profileOutcome.profile;
      if (!profileMeta.is_activated) {
        await sendActivationRequired402(res, profileMeta, req.appUser);
        return;
      }

      if (sliceKey !== 'overview' && !isAdminOnlySlice(sliceKey)) {
        const unlockStatus = await resolveCiUnlockStatus(profileMeta.id, req.appUser);
        if (!unlockStatus.isUnlocked) {
          sendCiUnlockRequired402(res, profileMeta, req.appUser, unlockStatus.unlockCostCredits);
          return;
        }
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const isTemporalSlice = sliceKey === 'domains' || sliceKey === 'temporal';

      const selectiveSlice = await tryResolveSliceSelectively({
        profileMeta,
        sliceKey,
        houseFrame,
        targetDateIso,
        todayIso,
        laboratoryActive,
      });
      if (selectiveSlice) {
        if (!isTemporalSlice && !isAdminOnlySlice(sliceKey)) {
          res.setHeader('Cache-Control', 'private, max-age=60');
        }
        res.json(selectiveSlice);
        return;
      }

      if (isCloudflareWorkerRuntime() && !hasWarmFullNatalBundle(profileMeta.id, profileMeta, { laboratoryActive })) {
        sendSnapshotPending202(res, { profile: profileMeta });
        return;
      }

      const { engine, cacheMeta } = await resolveNatalAndTemporalBundle(profileMeta, targetDateIso, {
        laboratoryActive,
      });
      const projected = projectChartIntelligenceSlice(engine, sliceKey, {
        houseFrame,
        laboratoryActive,
      });

      if (!isTemporalSlice && !isAdminOnlySlice(sliceKey)) {
        res.setHeader('Cache-Control', 'private, max-age=60');
      }
      res.json({
        profileId: profileMeta.id,
        sliceKey,
        targetDateIso,
        houseFrame,
        laboratoryActive,
        epistemic: projected.epistemic,
        cache: cacheMeta,
        data: projected.data,
      });
    } catch (err) {
      logger.error('[intelligence] Slice route error', { sliceKey, error: err });
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to project Chart Intelligence slice',
      });
    }
  }
);

// ─── 3b. POST /api/intelligence/profiles/:profileId/slices/batch ─────────────
router.post('/profiles/:profileId/slices/batch', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  if (!Array.isArray(body.slices) || body.slices.length === 0) {
    res.status(400).json({ error: 'slices must be a non-empty array of Chart Intelligence slice keys.' });
    return;
  }

  const uniqueSlices: ChartIntelligenceSliceKey[] = [];
  const seenSlices = new Set<ChartIntelligenceSliceKey>();
  for (const rawItem of body.slices) {
    const parsed = parseSliceKey(rawItem);
    if (!parsed) {
      res.status(400).json({
        error: `Unknown Chart Intelligence slice key: ${String(rawItem).slice(0, 40)}`,
      });
      return;
    }
    if (!seenSlices.has(parsed)) {
      seenSlices.add(parsed);
      uniqueSlices.push(parsed);
      if (uniqueSlices.length >= MAX_BATCH_SLICE_KEYS) break;
    }
  }

  if (uniqueSlices.some((sk) => isAdminOnlySlice(sk)) && !req.appUser.is_admin) {
    res.status(403).json({
      error: 'Laboratory diagnostics are restricted to platform administrators.',
    });
    return;
  }

  const houseFrame = parseHouseFrame(body.houseFrame);
  const targetDateIso = normalizeTargetDateIso(
    typeof body.targetDateIso === 'string' ? body.targetDateIso : undefined
  );
  const laboratoryActive = resolveLaboratoryFlag(req);

  try {
    const profileOutcome = await fetchProfileAccessOutcome(paramStr(req.params.profileId), req.appUser.id);
    if (profileOutcome.status === 'forbidden') {
      res.status(403).json({ error: 'Access denied: you do not own this chart profile.' });
      return;
    }
    if (profileOutcome.status === 'not_found') {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const profileMeta = profileOutcome.profile;
    if (!profileMeta.is_activated) {
      await sendActivationRequired402(res, profileMeta, req.appUser);
      return;
    }
    const requiresCiUnlock = uniqueSlices.some((sk) => sk !== 'overview' && !isAdminOnlySlice(sk));
    if (requiresCiUnlock) {
      const unlockStatus = await resolveCiUnlockStatus(profileMeta.id, req.appUser);
      if (!unlockStatus.isUnlocked) {
        sendCiUnlockRequired402(res, profileMeta, req.appUser, unlockStatus.unlockCostCredits);
        return;
      }
    }
    const todayIso = new Date().toISOString().slice(0, 10);

    let sharedTransitPromise: Promise<DailyTransitVariant> | null = null;
    const getTransit = () => {
      if (!sharedTransitPromise) {
        sharedTransitPromise = resolveDailyTransitVariant(targetDateIso);
      }
      return sharedTransitPromise;
    };

    const freshness = buildFreshnessExpectation(profileMeta);
    let sharedHeaderPromise: Promise<Awaited<ReturnType<typeof loadSnapshotMetaHeader>>> | null = null;
    const getHeader = () => {
      if (!sharedHeaderPromise) {
        sharedHeaderPromise = loadSnapshotMetaHeader(
          profileMeta.id,
          profileMeta.user_id,
          freshness
        );
      }
      return sharedHeaderPromise;
    };

    const selectiveEntries = await Promise.all(
      uniqueSlices.map(async (sliceKey) => {
        const hit = await tryResolveSliceSelectively({
          profileMeta,
          sliceKey,
          houseFrame,
          targetDateIso,
          todayIso,
          laboratoryActive,
          getTransit,
          getHeader,
        });
        return { sliceKey, hit };
      })
    );

    const results: Record<string, ChartIntelligenceSliceResponsePayload> = {};
    const missedSlices: ChartIntelligenceSliceKey[] = [];
    for (const entry of selectiveEntries) {
      if (entry.hit) {
        results[entry.sliceKey] = entry.hit;
      } else {
        missedSlices.push(entry.sliceKey);
      }
    }

    if (missedSlices.length > 0) {
      if (isCloudflareWorkerRuntime() && !hasWarmFullNatalBundle(profileMeta.id, profileMeta, { laboratoryActive })) {
        sendSnapshotPending202(res, { profile: profileMeta });
        return;
      }

      const preResolvedTransit = sharedTransitPromise ? await sharedTransitPromise : undefined;
      const { engine, cacheMeta } = await resolveNatalAndTemporalBundle(profileMeta, targetDateIso, {
        preResolvedTransit,
        laboratoryActive,
      });

      for (const sliceKey of missedSlices) {
        const projected = projectChartIntelligenceSlice(engine, sliceKey, {
          houseFrame,
          laboratoryActive,
        });
        results[sliceKey] = {
          profileId: profileMeta.id,
          sliceKey,
          targetDateIso,
          houseFrame,
          laboratoryActive,
          epistemic: projected.epistemic,
          cache: cacheMeta,
          data: projected.data,
        };
      }
    }

    res.json({
      profileId: profileMeta.id,
      houseFrame,
      targetDateIso,
      results,
    });
  } catch (err) {
    logger.error('[intelligence] Batch slice route error', { slices: uniqueSlices, error: err });
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to batch-project Chart Intelligence slices',
    });
  }
});

// ─── 4. GET /api/intelligence/profiles/:profileId/lineage ────────────────────
router.get('/profiles/:profileId/lineage', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const entityRef = typeof req.query?.entityRef === 'string' ? req.query.entityRef.trim() : '';
  if (!entityRef) {
    res.status(400).json({ error: 'Missing required entityRef query parameter' });
    return;
  }

  if (entityRef.startsWith('oar:') && !req.appUser.is_admin) {
    res.status(403).json({
      error: 'OAR refinement lineage is restricted to platform administrators.',
    });
    return;
  }

  const targetDateIso = normalizeTargetDateIso(
    typeof req.query?.targetDateIso === 'string' ? req.query.targetDateIso : undefined
  );
  const laboratoryActive = resolveLaboratoryFlag(req);

  try {
    const profileOutcome = await fetchProfileAccessOutcome(paramStr(req.params.profileId), req.appUser.id);
    if (profileOutcome.status === 'forbidden') {
      res.status(403).json({ error: 'Access denied: you do not own this chart profile.' });
      return;
    }
    if (profileOutcome.status === 'not_found') {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const profileMeta = profileOutcome.profile;
    if (!profileMeta.is_activated) {
      await sendActivationRequired402(res, profileMeta, req.appUser);
      return;
    }
    const freshness = buildFreshnessExpectation(profileMeta);

    const todayIso = new Date().toISOString().slice(0, 10);
    const isTemporalLineageRef =
      entityRef.startsWith('period:') ||
      entityRef.startsWith('transit:') ||
      entityRef.startsWith('phase:') ||
      entityRef.startsWith('window:');

    if (!laboratoryActive && !entityRef.startsWith('oar:')) {
      if (entityRef.startsWith('him:')) {
        const lazyHim = resolveLazyHimLineageEntry(null, entityRef);
        if (lazyHim) {
          res.json({
            profileId: profileMeta.id,
            laboratoryActive: false,
            lineage: lazyHim,
          });
          return;
        }
      } else if (isTemporalLineageRef && targetDateIso !== todayIso) {
        const fromCore = await resolveTemporalEngineFromCore({
          profileMeta,
          targetDateIso,
        });
        if (fromCore) {
          const temporalIdx = buildTemporalLineageIndex(fromCore.engine);
          const dynamicLineage = temporalIdx[entityRef] ?? null;
          if (dynamicLineage) {
            res.json({
              profileId: profileMeta.id,
              laboratoryActive: false,
              lineage: dynamicLineage,
            });
            return;
          }
        }
      } else {
        const selectiveLineage = await loadLineageEntrySelectively(
          profileMeta.id,
          req.appUser.id,
          freshness,
          entityRef
        );
        if (selectiveLineage) {
          res.json({
            profileId: profileMeta.id,
            laboratoryActive: false,
            lineage: selectiveLineage.lineage,
          });
          return;
        }
      }
    }

    if (isCloudflareWorkerRuntime() && !hasWarmFullNatalBundle(profileMeta.id, profileMeta, { laboratoryActive })) {
      // Avoid running the full natal pipeline or returning 202 forever when a fresh snapshot
      // exists and the requested non-lab entityRef is genuinely absent from the lineage index.
      if (!laboratoryActive && !entityRef.startsWith('oar:')) {
        const existingHeader = await loadSnapshotMetaHeader(
          profileMeta.id,
          req.appUser.id,
          freshness
        );
        if (existingHeader) {
          res.status(404).json({ error: `Lineage entity not found for ref: ${entityRef}` });
          return;
        }
      }
      sendSnapshotPending202(res, { profile: profileMeta });
      return;
    }

    const { engine } = await resolveNatalAndTemporalBundle(profileMeta, targetDateIso, {
      laboratoryActive,
    });
    const index = buildLineageIndex(engine, { laboratoryActive });
    const lineage = resolveLineageEntity(index, entityRef, { laboratoryActive });

    if (!lineage) {
      res.status(404).json({ error: `Lineage entity not found for ref: ${entityRef}` });
      return;
    }

    res.json({
      profileId: profileMeta.id,
      laboratoryActive,
      lineage,
    });
  } catch (err) {
    logger.error('[intelligence] Lineage route error', { error: err });
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to inspect entity lineage',
    });
  }
});

// ─── 4b. GET /profiles/:profileId/entity-ref & POST /entity-ref/resolve ──────
async function handleResolveEntityRefRequest(
  req: AuthenticatedRequest,
  res: Response,
  profileIdRaw: string
): Promise<void> {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const pickStr = (key: string): string => {
    const q = req.query?.[key];
    if (typeof q === 'string' && q.trim()) return q.trim();
    const b = body[key];
    return typeof b === 'string' ? b.trim() : '';
  };

  const profileId = profileIdRaw.trim();
  const entityRef = pickStr('entityRef');
  const sliceKeyOverride = pickStr('sliceKey') || null;
  const pillarIdOverride = pickStr('pillarId') || null;
  const viewIdOverride = pickStr('viewId') || null;
  const presetLensOverride = pickStr('presetLens') || null;
  const expectedChartVersion = pickStr('chartVersion') || pickStr('expectedChartVersion') || null;
  const houseFrame = parseHouseFrame(pickStr('houseFrame') || undefined);
  const targetDateIso = normalizeTargetDateIso(pickStr('targetDateIso') || undefined);
  const requestedLabMode =
    req.query?.labMode === 'true' ||
    req.query?.lab === 'true' ||
    body.labMode === true ||
    body.lab === true;

  if (!profileId || !entityRef) {
    res.status(400).json({ error: 'Missing required profileId or entityRef parameter.' });
    return;
  }

  // Pre-validate EntityRef target & admin gate BEFORE touching profile snapshots
  const navTarget = resolveEntityRefNavigation({
    entityRef,
    sliceKey: sliceKeyOverride,
    pillarId: pillarIdOverride,
    viewId: viewIdOverride,
    presetLens: presetLensOverride,
  });

  if (!navTarget) {
    res.status(400).json({ error: 'Invalid entityRef format.' });
    return;
  }

  const preAuth = authorizeEntityRefAccess({
    requester: req.appUser,
    profileOwnerUserId: req.appUser.id,
    target: navTarget,
    requestedLabMode,
  });
  if (!preAuth.authorized) {
    res.status(preAuth.statusCode).json({
      error: preAuth.error,
      code: preAuth.code,
    });
    return;
  }

  try {
    const profileOutcome = await fetchProfileAccessOutcome(profileId, req.appUser.id);
    if (profileOutcome.status === 'forbidden') {
      res.status(403).json({
        error: 'Access denied: you do not own this chart profile.',
        code: 'PROFILE_FORBIDDEN',
      });
      return;
    }
    if (profileOutcome.status === 'not_found') {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const profileMeta = profileOutcome.profile;
    if (!profileMeta.is_activated) {
      await sendActivationRequired402(res, profileMeta, req.appUser);
      return;
    }
    const freshness = buildFreshnessExpectation(profileMeta);

    const todayIso = new Date().toISOString().slice(0, 10);
    const isTemporalSlice =
      navTarget.sliceKey === 'domains' || navTarget.sliceKey === 'temporal';
    const isTemporalLineageRef =
      navTarget.canonicalUri.startsWith('period:') ||
      navTarget.canonicalUri.startsWith('transit:') ||
      navTarget.canonicalUri.startsWith('phase:') ||
      navTarget.canonicalUri.startsWith('window:');

    if (!requestedLabMode && !isAdminOnlySlice(navTarget.sliceKey)) {
      if (isTemporalSlice) {
        const transit = await resolveDailyTransitVariant(targetDateIso);
        const header = await loadSnapshotMetaHeader(
          profileMeta.id,
          req.appUser.id,
          freshness
        );
        if (header && header.bridgeReport) {
          const actualChartVersion = deriveIntelligenceChartVersion({
            natalCacheIdentityHash: header.natalCacheIdentityHash,
            engineBundleVersion: header.engineBundleVersion,
            profileUpdatedAt:
              header.profileUpdatedAt || resolveProfileAnalyticalUpdatedAt(profileMeta),
          });
          if (
            !doesChartVersionMatch({
              expectedChartVersion,
              actualChartVersion,
              natalCacheIdentityHash: header.natalCacheIdentityHash,
              engineBundleVersion: header.engineBundleVersion,
            })
          ) {
            res.status(409).json({
              error: `Expected chartVersion "${expectedChartVersion}", but current server chartVersion is "${actualChartVersion}".`,
              code: 'CHART_VERSION_MISMATCH',
              actualChartVersion,
            });
            return;
          }

          let slicePayload: { epistemic: EpistemicEnvelope; data: Record<string, unknown> } | null = null;
          let temporalCacheIdentityHash = `temporal_snapshot:${targetDateIso}:${transit.variantKey}`;
          let cacheTier: 'memory_hit' | 'supabase_hit' = 'supabase_hit';
          let engineForLineage: ChartIntelligenceEngineResult | null = getCachedTemporalResult(
            header.natalCacheIdentityHash,
            targetDateIso,
            transit.variantKey
          );

          if (engineForLineage) {
            const projected = projectChartIntelligenceSlice(engineForLineage, navTarget.sliceKey, {
              houseFrame,
              laboratoryActive: false,
            });
            slicePayload = { epistemic: projected.epistemic, data: projected.data };
            temporalCacheIdentityHash = engineForLineage.temporalCacheIdentityHash;
            cacheTier = 'memory_hit';
          } else {
            const temporalRow = await loadTemporalSnapshotColumns({
              profileId: profileMeta.id,
              userId: req.appUser.id,
              profileUpdatedAt: freshness,
              natalCacheIdentityHash: header.natalCacheIdentityHash,
              targetDateIso,
              houseFrame: 'whole_sign',
              transitVariantKey: transit.variantKey,
              selectTemporalSlice: navTarget.sliceKey === 'temporal',
              selectDomainsSlice: navTarget.sliceKey === 'domains',
            });
            const rowSlice =
              navTarget.sliceKey === 'temporal'
                ? temporalRow?.temporalSlice
                : temporalRow?.domainsSlice;
            if (rowSlice) {
              slicePayload = rowSlice;
            } else {
              const fromCore = await resolveTemporalEngineFromCore({
                profileMeta,
                targetDateIso,
                preResolvedTransit: transit,
              });
              if (fromCore) {
                engineForLineage = fromCore.engine;
                const projected = projectChartIntelligenceSlice(fromCore.engine, navTarget.sliceKey, {
                  houseFrame,
                  laboratoryActive: false,
                });
                slicePayload = { epistemic: projected.epistemic, data: projected.data };
                temporalCacheIdentityHash = fromCore.engine.temporalCacheIdentityHash;
                cacheTier =
                  fromCore.cacheMeta.cacheTier === 'memory_hit' ? 'memory_hit' : 'supabase_hit';
              }
            }
          }

          if (slicePayload) {
            let fastLineage: LineageInspectionPayload | null = null;
            if (isTemporalLineageRef) {
              if (!engineForLineage && targetDateIso === todayIso) {
                const rpcLineage = await loadLineageEntrySelectively(
                  profileMeta.id,
                  req.appUser.id,
                  freshness,
                  navTarget.canonicalUri
                );
                fastLineage = rpcLineage?.lineage ?? null;
              }
              if (!fastLineage) {
                if (!engineForLineage) {
                  const fromCore = await resolveTemporalEngineFromCore({
                    profileMeta,
                    targetDateIso,
                    preResolvedTransit: transit,
                  });
                  engineForLineage = fromCore?.engine ?? null;
                }
                if (engineForLineage) {
                  fastLineage = buildTemporalLineageIndex(engineForLineage)[navTarget.canonicalUri] ?? null;
                }
              }
            } else {
              const rpcLineage = await loadLineageEntrySelectively(
                profileMeta.id,
                req.appUser.id,
                freshness,
                navTarget.canonicalUri
              );
              fastLineage = rpcLineage?.lineage ?? null;
            }

            res.json({
              contractVersion: ENTITY_REF_CONTRACT_VERSION,
              profileId: profileMeta.id,
              chartVersion: actualChartVersion,
              natalCacheIdentityHash: header.natalCacheIdentityHash,
              engineBundleVersion: header.engineBundleVersion,
              houseFrame,
              targetDateIso,
              laboratoryActive: false,
              entityRef: navTarget.canonicalUri,
              resolved: navTarget,
              epistemic: slicePayload.epistemic,
              bridge: header.bridgeReport,
              cache: {
                engineBundleVersion: header.engineBundleVersion,
                natalCacheIdentityHash: header.natalCacheIdentityHash,
                temporalCacheIdentityHash,
                cacheTier,
                natalReusedFromCache: true,
                computedAtUtc: header.updatedAtUtc,
              },
              sliceData: slicePayload.data,
              lineage: fastLineage,
              deepLinkUrl: buildEntityRefDeepLinkUrl({
                profileId: profileMeta.id,
                target: navTarget,
                targetDateIso,
                houseFrame,
              }),
              llmCalls: 0,
            });
            return;
          }
        }
      } else {
        const selectiveSlice = await loadNatalSliceSelectively(
          profileMeta.id,
          req.appUser.id,
          freshness,
          navTarget.sliceKey,
          houseFrame
        );
        if (selectiveSlice) {
          const actualChartVersion = deriveIntelligenceChartVersion({
            natalCacheIdentityHash: selectiveSlice.record.natalCacheIdentityHash,
            engineBundleVersion: selectiveSlice.record.engineBundleVersion,
            profileUpdatedAt:
              selectiveSlice.record.profileUpdatedAt ||
              resolveProfileAnalyticalUpdatedAt(profileMeta),
          });
          if (
            !doesChartVersionMatch({
              expectedChartVersion,
              actualChartVersion,
              natalCacheIdentityHash: selectiveSlice.record.natalCacheIdentityHash,
              engineBundleVersion: selectiveSlice.record.engineBundleVersion,
            })
          ) {
            res.status(409).json({
              error: `Expected chartVersion "${expectedChartVersion}", but current server chartVersion is "${actualChartVersion}".`,
              code: 'CHART_VERSION_MISMATCH',
              actualChartVersion,
            });
            return;
          }

          let sliceData: Record<string, unknown> | null = selectiveSlice.record.slice.data;
          let temporalCacheIdentityHash = 'snapshot_natal';
          let cacheTier: 'memory_hit' | 'supabase_hit' = selectiveSlice.cacheTier;

          if (navTarget.sliceKey === 'overview' && targetDateIso !== todayIso) {
            const overlayRes = await resolveSelectiveOverviewTimingOverlay({
              profileMeta,
              natalCacheIdentityHash: selectiveSlice.record.natalCacheIdentityHash,
              targetDateIso,
            });
            if (overlayRes) {
              sliceData = applyOverviewTimingOverlay(sliceData, overlayRes.overlay);
              temporalCacheIdentityHash = overlayRes.temporalCacheIdentityHash;
              if (overlayRes.cacheTier === 'supabase_hit') cacheTier = 'supabase_hit';
            } else {
              sliceData = null;
            }
          }

          if (sliceData) {
            const selectiveLineage = await loadLineageEntrySelectively(
              profileMeta.id,
              req.appUser.id,
              freshness,
              navTarget.canonicalUri
            );
            res.json({
              contractVersion: ENTITY_REF_CONTRACT_VERSION,
              profileId: profileMeta.id,
              chartVersion: actualChartVersion,
              natalCacheIdentityHash: selectiveSlice.record.natalCacheIdentityHash,
              engineBundleVersion: selectiveSlice.record.engineBundleVersion,
              houseFrame,
              targetDateIso,
              laboratoryActive: false,
              entityRef: navTarget.canonicalUri,
              resolved: navTarget,
              epistemic: selectiveSlice.record.slice.epistemic,
              bridge: selectiveSlice.record.bridgeReport,
              cache: {
                engineBundleVersion: selectiveSlice.record.engineBundleVersion,
                natalCacheIdentityHash: selectiveSlice.record.natalCacheIdentityHash,
                temporalCacheIdentityHash,
                cacheTier,
                natalReusedFromCache: true,
                computedAtUtc: selectiveSlice.record.updatedAtUtc,
              },
              sliceData,
              lineage: selectiveLineage?.lineage ?? null,
              deepLinkUrl: buildEntityRefDeepLinkUrl({
                profileId: profileMeta.id,
                target: navTarget,
                targetDateIso,
                houseFrame,
              }),
              llmCalls: 0,
            });
            return;
          }
        }
      }
    }

    if (isCloudflareWorkerRuntime() && !hasWarmFullNatalBundle(profileMeta.id, profileMeta, { laboratoryActive: requestedLabMode })) {
      sendSnapshotPending202(res, { profile: profileMeta });
      return;
    }

    const { engine, cacheMeta } = await resolveNatalAndTemporalBundle(profileMeta, targetDateIso, {
      laboratoryActive: requestedLabMode,
    });
    const resolution = resolveDeterministicEntityRefBundle({
      requester: req.appUser,
      profileOwnerUserId: profileMeta.user_id,
      profileId: profileMeta.id,
      profileUpdatedAt: resolveProfileAnalyticalUpdatedAt(profileMeta),
      engine,
      cache: cacheMeta,
      houseFrame,
      targetDateIso,
      entityRef,
      sliceKey: sliceKeyOverride,
      pillarId: pillarIdOverride,
      viewId: viewIdOverride,
      presetLens: presetLensOverride,
      expectedChartVersion,
      requestedLabMode,
    });

    if (resolution.authorized === false) {
      res.status(resolution.statusCode).json({
        error: resolution.error,
        code: resolution.code,
      });
      return;
    }

    res.json(resolution.bundle);
  } catch (err) {
    logger.error('[intelligence] EntityRef resolution route error', { error: err });
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to resolve EntityRef target',
    });
  }
}

router.get('/profiles/:profileId/entity-ref', requireAuth, async (req: AuthenticatedRequest, res) => {
  await handleResolveEntityRefRequest(req, res, paramStr(req.params.profileId));
});

router.post('/entity-ref/resolve', requireAuth, async (req: AuthenticatedRequest, res) => {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const pid = typeof body.profileId === 'string' ? body.profileId : '';
  await handleResolveEntityRefRequest(req, res, pid);
});

// ─── 5. GET /api/intelligence/profiles/:profileId/lab (Admin Only) ───────────
router.get('/profiles/:profileId/lab', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (!req.appUser.is_admin) {
    res.status(403).json({
      error: 'Experimental Chart Intelligence laboratory endpoints require admin privileges.',
    });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const targetDateIso = normalizeTargetDateIso(
    typeof req.query?.targetDateIso === 'string' ? req.query.targetDateIso : undefined
  );

  try {
    const profileOutcome = await fetchProfileAccessOutcome(paramStr(req.params.profileId), req.appUser.id);
    if (profileOutcome.status === 'forbidden') {
      res.status(403).json({ error: 'Access denied: you do not own this chart profile.' });
      return;
    }
    if (profileOutcome.status === 'not_found') {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const profileMeta = profileOutcome.profile;

    if (isCloudflareWorkerRuntime() && !hasWarmFullNatalBundle(profileMeta.id, profileMeta, { laboratoryActive: true })) {
      sendSnapshotPending202(res, {
        profile: profileMeta,
        message: 'Experimental laboratory computation is unavailable on cold Cloudflare Worker isolates; snapshot preparation has been queued.',
      });
      return;
    }

    const row = await fetchOwnedProfileForBridge(profileMeta.id, req.appUser.id);
    if (!row) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const { engine, cacheMeta } = await resolveNatalAndTemporalBundle(row, targetDateIso, {
      laboratoryActive: true,
    });
    const labModels = projectChartIntelligenceSlice(engine, 'lab_models', {
      laboratoryActive: true,
    });
    const labRefinements = projectChartIntelligenceSlice(engine, 'lab_refinements', {
      laboratoryActive: true,
    });

    const governancePayload: ChartIntelligenceLabPayload = {
      registerVersion: DEV08A_CLOSURE_VERSION,
      models: Object.values(DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER.modelsById),
      refinementRegister: DEV08A_OUTSTANDING_REFINEMENT_REGISTER,
    };

    res.json({
      profileId: row.id,
      adminOnlySlices: Array.from(ADMIN_ONLY_SLICE_KEYS),
      cache: cacheMeta,
      governance: governancePayload,
      labModels: labModels.data,
      labRefinements: labRefinements.data,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load Chart Intelligence lab payload',
    });
  }
});

// ─── 5b. POST /api/intelligence/profiles/:profileId/lab/provider-diff (Admin Only) ─
async function handleLabProviderDiff(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (!req.appUser.is_admin) {
    res.status(403).json({
      error: 'Cross-provider canonical strength diffing is restricted to platform administrators.',
    });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const targetDateIso = normalizeTargetDateIso(
    typeof req.body?.targetDateIso === 'string'
      ? req.body.targetDateIso
      : typeof req.query?.targetDateIso === 'string'
      ? req.query.targetDateIso
      : undefined
  );

  try {
    const profileOutcome = await fetchProfileAccessOutcome(paramStr(req.params.profileId), req.appUser.id);
    if (profileOutcome.status === 'forbidden') {
      res.status(403).json({ error: 'Access denied: you do not own this chart profile.' });
      return;
    }
    if (profileOutcome.status === 'not_found') {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const profileMeta = profileOutcome.profile;

    if (isCloudflareWorkerRuntime() && !hasWarmFullNatalBundle(profileMeta.id, profileMeta, { laboratoryActive: true })) {
      sendSnapshotPending202(res, {
        profile: profileMeta,
        message: 'Provider diff laboratory computation is unavailable on cold Cloudflare Worker isolates; snapshot preparation has been queued.',
      });
      return;
    }

    const row = await fetchOwnedProfileForBridge(profileMeta.id, req.appUser.id);
    if (!row) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const { engine } = await resolveNatalAndTemporalBundle(row, targetDateIso, {
      laboratoryActive: true,
    });

    // Offline snapshot lookup only — ZERO live paid provider API calls
    let cachedAstroWaySessionMeta = null;
    let cachedAstroWayLayerA = null;
    try {
      const sessions = await listResumableAstroWaySessions({
        profileId: row.id,
        includeCompleted: true,
      });
      const matching = sessions.find((s) => s.matchesProfileId) ?? sessions[0] ?? null;
      if (matching) {
        const rec = await loadAstroWayBatchSession(matching.sessionId);
        if (rec && Object.keys(rec.calls || {}).length > 0) {
          cachedAstroWaySessionMeta = matching;
          cachedAstroWayLayerA = buildLayerAFromCachedAstroWayCalls({
            profileId: row.id,
            sessionId: rec.sessionId,
            calls: rec.calls,
          });
        }
      }
    } catch {
      // Non-fatal offline cache lookup
    }

    const report = buildLabProviderDiffReport({
      profileId: row.id,
      engine,
      legacyChartJson: row.chart_json ?? null,
      cachedAstroWayLayerA,
      cachedAstroWaySessionMeta,
    });

    res.json(report);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to compute provider diff report',
    });
  }
}

router.post('/profiles/:profileId/lab/provider-diff', requireAuth, handleLabProviderDiff);
router.post('/:profileId/lab/provider-diff', requireAuth, handleLabProviderDiff);

// ─── 6. POST /api/intelligence/profiles/:profileId/refresh ───────────────────
router.post('/profiles/:profileId/refresh', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const targetDateIso = normalizeTargetDateIso(
    typeof req.body?.targetDateIso === 'string'
      ? req.body.targetDateIso
      : typeof req.query?.targetDateIso === 'string'
      ? req.query.targetDateIso
      : undefined
  );
  const access = resolveChartIntelligenceAccess(req.appUser);
  const laboratoryActive = resolveLaboratoryFlag(req);

  try {
    const profileOutcome = await fetchProfileAccessOutcome(paramStr(req.params.profileId), req.appUser.id);
    if (profileOutcome.status === 'forbidden') {
      res.status(403).json({ error: 'Access denied: you do not own this chart profile.' });
      return;
    }
    if (profileOutcome.status === 'not_found') {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const profileMeta = profileOutcome.profile;
    if (!profileMeta.is_activated) {
      await sendActivationRequired402(res, profileMeta, req.appUser);
      return;
    }

    invalidateProfileChartIntelligenceCache(profileMeta.id);

    if (isCloudflareWorkerRuntime()) {
      const enqueued = await enqueueProfilePreparationJob({
        profileId: profileMeta.id,
        userId: req.appUser.id,
        profileUpdatedAt: resolveProfileAnalyticalUpdatedAt(profileMeta) || null,
        bundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
        forceReset: true,
        reason: 'explicit_refresh',
      });
      sendSnapshotPending202(res, {
        enqueued,
        message: enqueued
          ? 'Chart intelligence refresh queued for asynchronous preparation.'
          : 'Chart intelligence refresh accepted; preparation queue unavailable.',
      });
      return;
    }

    const row = await fetchOwnedProfileForBridge(profileMeta.id, req.appUser.id);
    if (!row) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const { engine, cacheMeta } = await resolveNatalAndTemporalBundle(row, targetDateIso, {
      forceRefresh: true,
      laboratoryActive,
    });
    const overviewSlice = projectChartIntelligenceSlice(engine, 'overview', {
      houseFrame: 'whole_sign',
      laboratoryActive,
    });

    const response: ChartIntelligenceSummaryResponse = {
      profile: toProfileMeta(row),
      access,
      laboratoryActive,
      bridge: engine.bridge.bridgeReport,
      cache: cacheMeta,
      canonicalComposites: DEFAULT_CANONICAL_COMPOSITES,
      overview: overviewSlice.data,
    };
    res.json(response);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to refresh Chart Intelligence snapshot',
    });
  }
});

// ─── 7. POST /api/intelligence/profiles/:profileId/transits/acquire ───────────
router.post('/profiles/:profileId/transits/acquire', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const targetDateIso = normalizeTargetDateIso(
    typeof req.body?.targetDateIso === 'string'
      ? req.body.targetDateIso
      : typeof req.query?.targetDateIso === 'string'
      ? req.query.targetDateIso
      : undefined
  );
  const laboratoryActive = resolveLaboratoryFlag(req);

  try {
    const profileOutcome = await fetchProfileAccessOutcome(paramStr(req.params.profileId), req.appUser.id);
    if (profileOutcome.status === 'forbidden') {
      res.status(403).json({ error: 'Access denied: you do not own this chart profile.' });
      return;
    }
    if (profileOutcome.status === 'not_found') {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const profileMeta = profileOutcome.profile;
    if (!profileMeta.is_activated) {
      await sendActivationRequired402(res, profileMeta, req.appUser);
      return;
    }

    const preResolvedTransit = await resolveDailyTransitVariant(targetDateIso);
    const { variantKey } = preResolvedTransit;

    // Prefer persisted NatalTemporalCore first (zero natal pipeline recomputation)
    if (!laboratoryActive) {
      const fromCore = await resolveTemporalEngineFromCore({
        profileMeta,
        targetDateIso,
        preResolvedTransit,
      });
      if (fromCore) {
        const temporalSlice = projectChartIntelligenceSlice(fromCore.engine, 'temporal', {
          houseFrame: 'whole_sign',
          laboratoryActive: false,
        });
        res.json({
          profileId: profileMeta.id,
          targetDateIso,
          variantKey,
          ephemerisStatus: isAstrologyApiConfigured() ? 'live_acquired' : 'offline_ephemeris_unavailable',
          cache: fromCore.cacheMeta,
          data: temporalSlice.data,
        });
        return;
      }
    }

    if (isCloudflareWorkerRuntime() && !hasWarmFullNatalBundle(profileMeta.id, profileMeta, { laboratoryActive })) {
      sendSnapshotPending202(res, { profile: profileMeta });
      return;
    }

    const row = await fetchOwnedProfileForBridge(profileMeta.id, req.appUser.id);
    if (!row) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const { engine, cacheMeta } = await resolveNatalAndTemporalBundle(row, targetDateIso, {
      forceRefresh: true,
      preResolvedTransit,
      laboratoryActive,
    });
    const temporalSlice = projectChartIntelligenceSlice(engine, 'temporal', {
      houseFrame: 'whole_sign',
      laboratoryActive,
    });

    res.json({
      profileId: row.id,
      targetDateIso,
      variantKey,
      ephemerisStatus: isAstrologyApiConfigured() ? 'live_acquired' : 'offline_ephemeris_unavailable',
      cache: cacheMeta,
      data: temporalSlice.data,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to acquire transit snapshot',
    });
  }
});

// ─── 8. Account-Level Saved Custom Workspaces (Max 20, Profile-Independent) ──
const MAX_SAVED_WORKSPACES_PER_USER = 20;
const MAX_WORKSPACE_CONFIG_BYTES = 32_768;
const MAX_WORKSPACE_COLUMNS = 3;
const MAX_WORKSPACE_PANELS = 12;
const MAX_WORKSPACE_NAME_LEN = 80;
const MAX_WORKSPACE_DESC_LEN = 300;
const MAX_PANEL_FILTERS = 12;

const SAVED_WORKSPACE_COLUMNS =
  'id, user_id, name, description, layout_version, config_json, created_at, updated_at';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const LEGACY_WORKSPACE_PANEL_TYPES = [
  'birth-chart',
  'chart-overview',
  'ascendant-profile',
  'ascendant-health',
  'planetary-strength',
  'planet-explorer',
  'house-matrix',
  'house-lords',
  'yogas-doshas',
  'divisional-comparison',
  'life-domains',
  'timing-intelligence',
  'conflict-reconciliation',
  'structural-cores',
] as const;

const ALLOWED_WORKSPACE_PANEL_TYPES = new Set<string>([
  ...LEGACY_WORKSPACE_PANEL_TYPES,
  ...Object.keys(LEGACY_VIEW_ROUTE_MAP),
  ...ALL_INTELLIGENCE_VIEWS.map((v) => v.id),
]);

const ALLOWED_WORKSPACE_DYNAMIC_ROLES = new Set<string>([
  'ascendant_lord',
  'house_lord_1',
  'house_lord_2',
  'house_lord_3',
  'house_lord_4',
  'house_lord_5',
  'house_lord_6',
  'house_lord_7',
  'house_lord_8',
  'house_lord_9',
  'house_lord_10',
  'house_lord_11',
  'house_lord_12',
  'active_md_lord',
  'active_ad_lord',
  'active_pd_lord',
  'strongest_shadbala',
  'weakest_shadbala',
]);

const ALLOWED_TIME_HORIZONS = new Set<string>(['current', '1y', '5y', 'full_md']);
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const SAFE_ENTITY_REF_REGEX = /^[a-z_]{2,24}:[a-zA-Z0-9_-]{1,40}$/;

type SanitizedFilterVal = string | number | boolean | string[];

interface SanitizedPanelInstance {
  id: string;
  panelTypeId: string;
  linkMode: 'synced' | 'independent';
  entityBinding:
    | { mode: 'synced' }
    | { mode: 'fixed'; entityRef: string; label: string }
    | { mode: 'dynamic'; roleKey: string };
  customTitle?: string;
  presetLens?: string;
  filters?: Record<string, SanitizedFilterVal>;
  isEntityPinned?: boolean;
  houseFrameOverride?: ChartIntelligenceHouseFrame;
  targetDateOverride?: string;
}

interface SanitizedWorkspaceConfig {
  columns: Array<{ id: string; widthPct: number; panelIds: string[] }>;
  panelsById: Record<string, SanitizedPanelInstance>;
  syncDefaults: {
    houseFrame: ChartIntelligenceHouseFrame;
    timeHorizonPreset: 'current' | '1y' | '5y' | 'full_md';
  };
  compareConfig: {
    entities: string[];
    mode?: 'planets' | 'houses';
  };
  panelCount: number;
  columnCount: number;
}

function isValidUuid(val: string): boolean {
  return UUID_REGEX.test(val.trim());
}

function isPgMissingTableError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === '42P01' || Boolean(err.message?.includes('intelligence_saved_workspaces') && err.message?.includes('does not exist'));
}

function isPgWorkspaceLimitError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === 'P0001' || Boolean(err.message?.includes('Maximum of 20 custom saved workspaces'));
}

function sanitizeWorkspaceName(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Workspace name is required.' };
  }
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 1) {
    return { ok: false, error: 'Workspace name cannot be empty.' };
  }
  if (trimmed.length > MAX_WORKSPACE_NAME_LEN) {
    return {
      ok: false,
      error: `Workspace name must be ${MAX_WORKSPACE_NAME_LEN} characters or fewer.`,
    };
  }
  return { ok: true, value: trimmed };
}

function sanitizeWorkspaceDescription(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (raw === undefined || raw === null) {
    return { ok: true, value: '' };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Workspace description must be text.' };
  }
  const trimmed = raw.trim();
  if (trimmed.length > MAX_WORKSPACE_DESC_LEN) {
    return {
      ok: false,
      error: `Description must be ${MAX_WORKSPACE_DESC_LEN} characters or fewer.`,
    };
  }
  return { ok: true, value: trimmed };
}

function sanitizeLayoutVersion(raw: unknown): number {
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 100) {
    return parsed;
  }
  return 1;
}

function sanitizePanelFilters(raw: unknown): Record<string, SanitizedFilterVal> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const src = raw as Record<string, unknown>;
  const out: Record<string, SanitizedFilterVal> = {};
  const blockedKeys = new Set([
    'profile_id',
    'profileId',
    'chart_json',
    'chartJson',
    'shadbala',
    'snapshots',
    'slices',
    'overview',
    'data',
    '__proto__',
    'constructor',
    'prototype',
  ]);
  let count = 0;

  for (const [key, val] of Object.entries(src)) {
    if (count >= MAX_PANEL_FILTERS) break;
    if (blockedKeys.has(key) || !SAFE_ID_REGEX.test(key)) continue;

    if (typeof val === 'string') {
      out[key] = val.trim().slice(0, 80);
      count += 1;
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      out[key] = val;
      count += 1;
    } else if (typeof val === 'boolean') {
      out[key] = val;
      count += 1;
    } else if (Array.isArray(val)) {
      const cleanedArr = val
        .filter((item): item is string => typeof item === 'string')
        .map((s) => s.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 12);
      out[key] = cleanedArr;
      count += 1;
    }
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * Strictly reconstructs a profile-independent workspace config using explicit allowlists.
 * Any accidental chart telemetry, calculated scores, snapshots, or profile_id fields are dropped.
 */
function sanitizeWorkspaceConfig(
  raw: unknown
): { ok: true; value: SanitizedWorkspaceConfig } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'config_json must be a JSON object.' };
  }

  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.columns) || obj.columns.length === 0) {
    return { ok: false, error: 'Workspace layout must include at least 1 column.' };
  }
  if (obj.columns.length > MAX_WORKSPACE_COLUMNS) {
    return {
      ok: false,
      error: `Workspace layout supports at most ${MAX_WORKSPACE_COLUMNS} columns.`,
    };
  }
  if (!obj.panelsById || typeof obj.panelsById !== 'object' || Array.isArray(obj.panelsById)) {
    return { ok: false, error: 'Workspace layout must include panelsById.' };
  }

  const rawPanels = obj.panelsById as Record<string, unknown>;
  const sanitizedPanelsMap = new Map<string, SanitizedPanelInstance>();

  for (const [panelKey, rawPanel] of Object.entries(rawPanels)) {
    if (sanitizedPanelsMap.size >= MAX_WORKSPACE_PANELS) break;
    if (!SAFE_ID_REGEX.test(panelKey)) continue;
    if (!rawPanel || typeof rawPanel !== 'object' || Array.isArray(rawPanel)) continue;

    const p = rawPanel as Record<string, unknown>;
    const panelTypeId = typeof p.panelTypeId === 'string' ? p.panelTypeId.trim() : '';
    if (!ALLOWED_WORKSPACE_PANEL_TYPES.has(panelTypeId)) {
      return { ok: false, error: `Unsupported panel type: "${panelTypeId.slice(0, 40)}".` };
    }

    const linkMode: 'synced' | 'independent' =
      p.linkMode === 'independent' ? 'independent' : 'synced';

    let entityBinding: SanitizedPanelInstance['entityBinding'] = { mode: 'synced' };
    if (p.entityBinding && typeof p.entityBinding === 'object' && !Array.isArray(p.entityBinding)) {
      const eb = p.entityBinding as Record<string, unknown>;
      if (eb.mode === 'dynamic') {
        const roleKey = typeof eb.roleKey === 'string' ? eb.roleKey.trim() : '';
        if (!ALLOWED_WORKSPACE_DYNAMIC_ROLES.has(roleKey)) {
          return { ok: false, error: `Unsupported dynamic entity role: "${roleKey.slice(0, 40)}".` };
        }
        entityBinding = { mode: 'dynamic', roleKey };
      } else if (eb.mode === 'fixed') {
        const entityRef = typeof eb.entityRef === 'string' ? eb.entityRef.trim() : '';
        if (!SAFE_ENTITY_REF_REGEX.test(entityRef)) {
          return { ok: false, error: 'Invalid fixed entity reference format.' };
        }
        const label =
          typeof eb.label === 'string' && eb.label.trim()
            ? eb.label.trim().slice(0, 60)
            : entityRef;
        entityBinding = { mode: 'fixed', entityRef, label };
      }
    }

    const entry: SanitizedPanelInstance = {
      id: panelKey,
      panelTypeId,
      linkMode,
      entityBinding,
    };

    if (typeof p.customTitle === 'string' && p.customTitle.trim()) {
      entry.customTitle = p.customTitle.trim().slice(0, 80);
    }
    if (typeof p.presetLens === 'string' && SAFE_ID_REGEX.test(p.presetLens.trim())) {
      entry.presetLens = p.presetLens.trim();
    }
    if (p.isEntityPinned === true) {
      entry.isEntityPinned = true;
    }
    if (
      p.houseFrameOverride === 'whole_sign' ||
      p.houseFrameOverride === 'sripati' ||
      p.houseFrameOverride === 'placidus'
    ) {
      entry.houseFrameOverride = p.houseFrameOverride;
    }
    if (
      typeof p.targetDateOverride === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(p.targetDateOverride.trim())
    ) {
      entry.targetDateOverride = p.targetDateOverride.trim();
    }
    const cleanFilters = sanitizePanelFilters(p.filters);
    if (cleanFilters) {
      entry.filters = cleanFilters;
    }

    sanitizedPanelsMap.set(panelKey, entry);
  }

  const seenPanelIds = new Set<string>();
  const rawColumns: Array<{ id: string; widthPct: number; panelIds: string[] }> = [];

  for (let i = 0; i < obj.columns.length; i += 1) {
    const rawCol = obj.columns[i];
    if (!rawCol || typeof rawCol !== 'object' || Array.isArray(rawCol)) continue;
    const c = rawCol as Record<string, unknown>;
    const colId =
      typeof c.id === 'string' && SAFE_ID_REGEX.test(c.id.trim())
        ? c.id.trim()
        : `col-${i + 1}`;
    const widthNum = Number(c.widthPct);
    const widthPct =
      Number.isFinite(widthNum) && widthNum >= 10 && widthNum <= 100
        ? Math.round(widthNum)
        : Math.round(100 / obj.columns.length);

    const panelIds: string[] = [];
    if (Array.isArray(c.panelIds)) {
      for (const pid of c.panelIds) {
        if (
          typeof pid === 'string' &&
          sanitizedPanelsMap.has(pid) &&
          !seenPanelIds.has(pid) &&
          seenPanelIds.size < MAX_WORKSPACE_PANELS
        ) {
          seenPanelIds.add(pid);
          panelIds.push(pid);
        }
      }
    }

    if (panelIds.length > 0) {
      rawColumns.push({ id: colId, widthPct, panelIds });
    }
  }

  if (rawColumns.length === 0 || seenPanelIds.size === 0) {
    return { ok: false, error: 'Workspace layout must contain at least 1 valid panel.' };
  }

  // Keep only panels attached to an active column
  const panelsById: Record<string, SanitizedPanelInstance> = {};
  for (const pid of seenPanelIds) {
    const entry = sanitizedPanelsMap.get(pid);
    if (entry) panelsById[pid] = entry;
  }

  // Normalize column widths so they remain positive and sum to 100
  const widthSum = rawColumns.reduce((acc, col) => acc + col.widthPct, 0);
  const columns =
    widthSum === 100
      ? rawColumns
      : rawColumns.map((col, idx) => {
          if (idx < rawColumns.length - 1) {
            return {
              ...col,
              widthPct: Math.max(10, Math.round((col.widthPct / Math.max(1, widthSum)) * 100)),
            };
          }
          const used = rawColumns
            .slice(0, -1)
            .reduce(
              (acc, prev) =>
                acc + Math.max(10, Math.round((prev.widthPct / Math.max(1, widthSum)) * 100)),
              0
            );
          return { ...col, widthPct: Math.max(10, 100 - used) };
        });

  const rawSync =
    obj.syncDefaults && typeof obj.syncDefaults === 'object' && !Array.isArray(obj.syncDefaults)
      ? (obj.syncDefaults as Record<string, unknown>)
      : {};
  const syncHouseFrame = parseHouseFrame(rawSync.houseFrame);
  const rawHorizon = typeof rawSync.timeHorizonPreset === 'string' ? rawSync.timeHorizonPreset.trim() : '';
  const timeHorizonPreset = ALLOWED_TIME_HORIZONS.has(rawHorizon)
    ? (rawHorizon as 'current' | '1y' | '5y' | 'full_md')
    : 'current';

  const rawCompare =
    obj.compareConfig && typeof obj.compareConfig === 'object' && !Array.isArray(obj.compareConfig)
      ? (obj.compareConfig as Record<string, unknown>)
      : {};
  const compareEntities = Array.isArray(rawCompare.entities)
    ? Array.from(
        new Set(
          rawCompare.entities
            .filter((e): e is string => typeof e === 'string')
            .map((e) => e.trim())
            .filter((e) => SAFE_ENTITY_REF_REGEX.test(e))
        )
      ).slice(0, 3)
    : [];
  const compareMode =
    rawCompare.mode === 'planets' || rawCompare.mode === 'houses' ? rawCompare.mode : undefined;

  const cleanConfig: SanitizedWorkspaceConfig = {
    columns,
    panelsById,
    syncDefaults: {
      houseFrame: syncHouseFrame,
      timeHorizonPreset,
    },
    compareConfig: {
      entities: compareEntities,
      ...(compareMode ? { mode: compareMode } : {}),
    },
    panelCount: seenPanelIds.size,
    columnCount: columns.length,
  };

  const byteSize = new TextEncoder().encode(JSON.stringify(cleanConfig)).length;
  if (byteSize > MAX_WORKSPACE_CONFIG_BYTES) {
    return {
      ok: false,
      error: 'Workspace configuration exceeds maximum allowed size (32 KB).',
    };
  }

  return { ok: true, value: cleanConfig };
}

function buildDuplicateName(sourceName: string): string {
  const suffix = ' (Copy)';
  const base = sourceName.trim();
  const maxBaseLen = MAX_WORKSPACE_NAME_LEN - suffix.length;
  const truncated = base.length > maxBaseLen ? base.slice(0, maxBaseLen).trimEnd() : base;
  return `${truncated}${suffix}`;
}

// ─── 8a. GET /api/intelligence/workspaces ────────────────────────────────────
router.get('/workspaces', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  try {
    const { data, error } = await supabaseAdmin
      .from('intelligence_saved_workspaces')
      .select(SAVED_WORKSPACE_COLUMNS)
      .eq('user_id', req.appUser.id)
      .order('updated_at', { ascending: false })
      .limit(MAX_SAVED_WORKSPACES_PER_USER);

    if (error) {
      if (isPgMissingTableError(error)) {
        res.status(503).json({
          error: 'Saved workspaces storage is not initialized yet. Run migration 026_intelligence_saved_workspaces.sql.',
          code: 'MIGRATION_REQUIRED',
        });
        return;
      }
      logger.error('[intelligence] Failed to list saved workspaces', { error });
      res.status(500).json({ error: 'Unable to load saved workspaces.' });
      return;
    }

    const workspaces = data || [];
    res.json({
      workspaces,
      count: workspaces.length,
      maxLimit: MAX_SAVED_WORKSPACES_PER_USER,
    });
  } catch (err) {
    logger.error('[intelligence] Unexpected error listing saved workspaces', { error: err });
    res.status(500).json({ error: 'Unable to load saved workspaces.' });
  }
});

// ─── 8b. POST /api/intelligence/workspaces (Create or Duplicate) ─────────────
router.post('/workspaces', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  try {
    // Check 20-workspace cap up front (also enforced atomically by Postgres trigger)
    const { count: existingCount, error: countError } = await supabaseAdmin
      .from('intelligence_saved_workspaces')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', req.appUser.id);

    if (countError) {
      if (isPgMissingTableError(countError)) {
        res.status(503).json({
          error: 'Saved workspaces storage is not initialized yet. Run migration 026_intelligence_saved_workspaces.sql.',
          code: 'MIGRATION_REQUIRED',
        });
        return;
      }
      logger.error('[intelligence] Failed to count saved workspaces', { error: countError });
      res.status(500).json({ error: 'Unable to verify saved workspace limit.' });
      return;
    }

    if ((existingCount ?? 0) >= MAX_SAVED_WORKSPACES_PER_USER) {
      res.status(409).json({
        error: `You have reached the maximum of ${MAX_SAVED_WORKSPACES_PER_USER} saved workspaces. Update or delete an existing workspace to create a new one.`,
        code: 'WORKSPACE_LIMIT_REACHED',
        count: existingCount ?? MAX_SAVED_WORKSPACES_PER_USER,
        maxLimit: MAX_SAVED_WORKSPACES_PER_USER,
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const sourceWorkspaceId =
      typeof body.sourceWorkspaceId === 'string' ? body.sourceWorkspaceId.trim() : '';

    let finalName: string;
    let finalDescription: string;
    let finalLayoutVersion: number;
    let finalConfig: SanitizedWorkspaceConfig;

    if (sourceWorkspaceId) {
      if (!isValidUuid(sourceWorkspaceId)) {
        res.status(400).json({ error: 'Invalid source workspace ID.' });
        return;
      }
      const { data: sourceRow, error: sourceErr } = await supabaseAdmin
        .from('intelligence_saved_workspaces')
        .select(SAVED_WORKSPACE_COLUMNS)
        .eq('id', sourceWorkspaceId)
        .eq('user_id', req.appUser.id)
        .maybeSingle();

      if (sourceErr || !sourceRow) {
        res.status(404).json({ error: 'Source workspace not found.' });
        return;
      }

      if (typeof body.name === 'string' && body.name.trim()) {
        const parsedName = sanitizeWorkspaceName(body.name);
        if ('error' in parsedName) {
          res.status(400).json({ error: parsedName.error });
          return;
        }
        finalName = parsedName.value;
      } else {
        finalName = buildDuplicateName(String(sourceRow.name || 'Workspace'));
      }

      const parsedDesc = sanitizeWorkspaceDescription(
        body.description !== undefined ? body.description : sourceRow.description
      );
      if ('error' in parsedDesc) {
        res.status(400).json({ error: parsedDesc.error });
        return;
      }
      finalDescription = parsedDesc.value;
      finalLayoutVersion = sanitizeLayoutVersion(sourceRow.layout_version);

      const parsedConfig = sanitizeWorkspaceConfig(sourceRow.config_json);
      if ('error' in parsedConfig) {
        res.status(400).json({ error: parsedConfig.error });
        return;
      }
      finalConfig = parsedConfig.value;
    } else {
      const parsedName = sanitizeWorkspaceName(body.name);
      if ('error' in parsedName) {
        res.status(400).json({ error: parsedName.error });
        return;
      }
      const parsedDesc = sanitizeWorkspaceDescription(body.description);
      if ('error' in parsedDesc) {
        res.status(400).json({ error: parsedDesc.error });
        return;
      }
      const parsedConfig = sanitizeWorkspaceConfig(body.config_json);
      if ('error' in parsedConfig) {
        res.status(400).json({ error: parsedConfig.error });
        return;
      }
      finalName = parsedName.value;
      finalDescription = parsedDesc.value;
      finalLayoutVersion = sanitizeLayoutVersion(body.layout_version);
      finalConfig = parsedConfig.value;
    }

    const { data: inserted, error: insertErr } = await supabaseAdmin
      .from('intelligence_saved_workspaces')
      .insert({
        user_id: req.appUser.id,
        name: finalName,
        description: finalDescription,
        layout_version: finalLayoutVersion,
        config_json: finalConfig,
      })
      .select(SAVED_WORKSPACE_COLUMNS)
      .single();

    if (insertErr) {
      if (isPgWorkspaceLimitError(insertErr)) {
        res.status(409).json({
          error: `You have reached the maximum of ${MAX_SAVED_WORKSPACES_PER_USER} saved workspaces. Update or delete an existing workspace first.`,
          code: 'WORKSPACE_LIMIT_REACHED',
          maxLimit: MAX_SAVED_WORKSPACES_PER_USER,
        });
        return;
      }
      logger.error('[intelligence] Failed to insert saved workspace', { error: insertErr });
      res.status(500).json({ error: 'Unable to save custom workspace.' });
      return;
    }

    res.status(201).json({
      workspace: inserted,
      count: (existingCount ?? 0) + 1,
      maxLimit: MAX_SAVED_WORKSPACES_PER_USER,
    });
  } catch (err) {
    logger.error('[intelligence] Unexpected error creating saved workspace', { error: err });
    res.status(500).json({ error: 'Unable to save custom workspace.' });
  }
});

// ─── 8c. PATCH /api/intelligence/workspaces/:workspaceId ─────────────────────
router.patch('/workspaces/:workspaceId', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const workspaceId = paramStr(req.params.workspaceId).trim();
  if (!isValidUuid(workspaceId)) {
    res.status(400).json({ error: 'Invalid workspace ID.' });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const updates: Record<string, unknown> = {};

  if (body.name !== undefined) {
    const parsedName = sanitizeWorkspaceName(body.name);
    if ('error' in parsedName) {
      res.status(400).json({ error: parsedName.error });
      return;
    }
    updates.name = parsedName.value;
  }

  if (body.description !== undefined) {
    const parsedDesc = sanitizeWorkspaceDescription(body.description);
    if ('error' in parsedDesc) {
      res.status(400).json({ error: parsedDesc.error });
      return;
    }
    updates.description = parsedDesc.value;
  }

  if (body.layout_version !== undefined) {
    updates.layout_version = sanitizeLayoutVersion(body.layout_version);
  }

  if (body.config_json !== undefined) {
    const parsedConfig = sanitizeWorkspaceConfig(body.config_json);
    if ('error' in parsedConfig) {
      res.status(400).json({ error: parsedConfig.error });
      return;
    }
    updates.config_json = parsedConfig.value;
  }

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: 'No valid workspace fields supplied to update.' });
    return;
  }

  updates.updated_at = new Date().toISOString();

  try {
    const { data: updated, error } = await supabaseAdmin
      .from('intelligence_saved_workspaces')
      .update(updates)
      .eq('id', workspaceId)
      .eq('user_id', req.appUser.id)
      .select(SAVED_WORKSPACE_COLUMNS)
      .maybeSingle();

    if (error) {
      if (isPgMissingTableError(error)) {
        res.status(503).json({
          error: 'Saved workspaces storage is not initialized yet.',
          code: 'MIGRATION_REQUIRED',
        });
        return;
      }
      logger.error('[intelligence] Failed to update saved workspace', { error });
      res.status(500).json({ error: 'Unable to update saved workspace.' });
      return;
    }

    if (!updated) {
      res.status(404).json({ error: 'Saved workspace not found.' });
      return;
    }

    res.json({ workspace: updated });
  } catch (err) {
    logger.error('[intelligence] Unexpected error updating saved workspace', { error: err });
    res.status(500).json({ error: 'Unable to update saved workspace.' });
  }
});

// ─── 8d. DELETE /api/intelligence/workspaces/:workspaceId ────────────────────
router.delete('/workspaces/:workspaceId', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  const workspaceId = paramStr(req.params.workspaceId).trim();
  if (!isValidUuid(workspaceId)) {
    res.status(400).json({ error: 'Invalid workspace ID.' });
    return;
  }

  try {
    const { data: deleted, error } = await supabaseAdmin
      .from('intelligence_saved_workspaces')
      .delete()
      .eq('id', workspaceId)
      .eq('user_id', req.appUser.id)
      .select('id')
      .maybeSingle();

    if (error) {
      if (isPgMissingTableError(error)) {
        res.status(503).json({
          error: 'Saved workspaces storage is not initialized yet.',
          code: 'MIGRATION_REQUIRED',
        });
        return;
      }
      logger.error('[intelligence] Failed to delete saved workspace', { error });
      res.status(500).json({ error: 'Unable to delete saved workspace.' });
      return;
    }

    if (!deleted) {
      res.status(404).json({ error: 'Saved workspace not found.' });
      return;
    }

    res.json({ ok: true, id: deleted.id });
  } catch (err) {
    logger.error('[intelligence] Unexpected error deleting saved workspace', { error: err });
    res.status(500).json({ error: 'Unable to delete saved workspace.' });
  }
});

// ─── 9. Phase 4 Portable AI Chart (.md) Export & Future-Date Temporal Refresh ──
const UNLOCKED_TEMPORAL_PAGE_SIZE = 500;
const UNLOCKED_TEMPORAL_MAX_PAGES = 20;

export async function listUnlockedTemporalDatesFromSupabase(
  supabaseAdmin: {
    from: (table: string) => any;
  },
  params: { userId: string; profileId: string },
  pageSize: number = UNLOCKED_TEMPORAL_PAGE_SIZE
): Promise<string[]> {
  const prefix = `portable_md_temp:${params.profileId}:`;
  const refundPrefix = `refund:${prefix}`;
  const orFilter = `reference_id.like.${prefix}%,reference_id.like.${refundPrefix}%`;
  const counts = new Map<string, number>();

  for (let page = 0; page < UNLOCKED_TEMPORAL_MAX_PAGES; page += 1) {
    const start = page * pageSize;
    const end = start + pageSize - 1;
    let query = supabaseAdmin
      .from('credit_transactions')
      .select('tx_type, reference_id, created_at')
      .eq('user_id', params.userId)
      .in('tx_type', [PORTABLE_MD_TX_TYPE_TEMPORAL, 'refund']);

    if (typeof query?.or === 'function') {
      query = query.or(orFilter);
    }
    if (typeof query?.order === 'function') {
      query = query.order('created_at', { ascending: false });
    }
    const { data, error } =
      typeof query?.range === 'function'
        ? await query.range(start, end)
        : await query.limit(pageSize);

    if (error || !Array.isArray(data) || data.length === 0) break;

    for (const row of data) {
      const ref = String(row.reference_id || '');
      if (String(row.tx_type) === PORTABLE_MD_TX_TYPE_TEMPORAL && ref.startsWith(prefix)) {
        counts.set(ref, (counts.get(ref) ?? 0) + 1);
      } else if (String(row.tx_type) === 'refund' && ref.startsWith(refundPrefix)) {
        const orig = ref.slice('refund:'.length);
        counts.set(orig, (counts.get(orig) ?? 0) - 1);
      }
    }

    if (typeof query?.range !== 'function' || data.length < pageSize) {
      break;
    }
  }

  return Array.from(counts.entries())
    .filter(([, net]) => net > 0)
    .map(([ref]) => ref.slice(prefix.length))
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort()
    .reverse();
}

function createPortableExportSupabaseAdapter(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>
): PortableExportPersistenceAdapter {
  const buildFreshnessForHeader = (p: PortableExportProfileHeader) => ({
    profileUpdatedAt: String(p.analytical_updated_at || p.updated_at || ''),
    analyticalUpdatedAt: p.analytical_updated_at ?? null,
  });

  return {
    async getProfile(profileId) {
      let { data, error } = await supabaseAdmin
        .from('profiles')
        .select('id, user_id, name, short_name, is_activated, updated_at, analytical_updated_at')
        .eq('id', profileId)
        .maybeSingle();
      if (error && isMissingProfileColumnErr(error)) {
        const legacy = await supabaseAdmin
          .from('profiles')
          .select('id, user_id, name, short_name, is_activated, updated_at')
          .eq('id', profileId)
          .maybeSingle();
        data = legacy.data as typeof data;
        error = legacy.error;
      }
      if (error || !data) return null;
      return data as unknown as PortableExportProfileHeader;
    },

    async getUserCreditsBalance(userId) {
      const { data } = await supabaseAdmin
        .from('users')
        .select('credits_balance')
        .eq('id', userId)
        .maybeSingle();
      return Number((data as { credits_balance?: number } | null)?.credits_balance ?? 0);
    },

    async hasEntitlement({ userId, txType, referenceId }) {
      const refundRefId = buildRefundRefId(referenceId);
      const { data, error } = await supabaseAdmin
        .from('credit_transactions')
        .select('tx_type, reference_id, amount')
        .eq('user_id', userId)
        .in('reference_id', [referenceId, refundRefId])
        .order('created_at', { ascending: false })
        .limit(10);
      if (error || !Array.isArray(data)) return false;
      const charges = data.filter(
        (r) => String(r.tx_type) === txType && String(r.reference_id) === referenceId
      ).length;
      const refunds = data.filter(
        (r) => String(r.tx_type) === 'refund' && String(r.reference_id) === refundRefId
      ).length;
      return charges > refunds;
    },

    async listUnlockedTemporalDates({ userId, profileId }) {
      return listUnlockedTemporalDatesFromSupabase(supabaseAdmin, { userId, profileId });
    },

    async deductCredits({ userId, amount, txType, referenceId, description }) {
      const { error } = await supabaseAdmin.rpc('deduct_user_credits', {
        p_user_id: userId,
        p_amount: amount,
        p_tx_type: txType,
        p_reference_id: referenceId,
        p_description: description,
      });
      if (error) {
        return { ok: false, message: error.message || 'Insufficient credits.' };
      }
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

    async loadNatalDedup(profile) {
      const res = await loadNatalDedupSelectively(
        profile.id,
        profile.user_id,
        buildFreshnessForHeader(profile)
      );
      if (!res) return null;
      return {
        dedup: res.dedup,
        natalCacheIdentityHash: res.header.natalCacheIdentityHash,
      };
    },

    async loadCachedTemporalDedup({ profile, natalCacheIdentityHash, targetDateIso }) {
      const row = await loadTemporalSnapshotColumns({
        profileId: profile.id,
        userId: profile.user_id,
        profileUpdatedAt: buildFreshnessForHeader(profile),
        natalCacheIdentityHash,
        targetDateIso,
        houseFrame: 'whole_sign',
        selectTemporalDedup: true,
      });
      return row?.temporalDedup ?? null;
    },

    async generateTemporalForDate({ profile, targetDateIso }) {
      const coreRes = await loadNatalTemporalCoreSelectively(
        profile.id,
        profile.user_id,
        buildFreshnessForHeader(profile)
      );
      if (!coreRes) return null;

      const todayIso = new Date().toISOString().slice(0, 10);
      let transitSnapshot = buildDeterministicTransitSnapshotForDate(targetDateIso);
      let suppliedDailyPlanets: DailyTransitVariant['suppliedDailyPlanets'] = null;
      let suppliedProviderSource: string | null = null;
      let variantKey = `det:${targetDateIso}`;

      // Reuse shared daily_transits cache when requesting today's snapshot; otherwise explicitly label local fallback
      if (targetDateIso === todayIso) {
        try {
          const daily = await getOrFetchDailyTransits();
          if (daily?.planets && daily.planets.length > 0) {
            suppliedDailyPlanets = daily.planets;
            suppliedProviderSource = daily.source || 'daily_transits';
            variantKey = `daily:${todayIso}`;
          } else {
            suppliedProviderSource = 'local_deterministic_ephemeris_fallback';
          }
        } catch {
          // Graceful fallback to deterministic transit calculation
          suppliedProviderSource = 'local_deterministic_ephemeris_fallback';
        }
      } else {
        suppliedProviderSource = 'local_deterministic_ephemeris_fallback';
      }

      const engine = runTemporalStageFromCore(coreRes.core, {
        targetDateIso,
        transitSnapshot,
        suppliedDailyPlanets,
        suppliedProviderSource,
      });
      const temporalDedup = buildTemporalDedupDocument(engine);
      const renderedTemp = renderTemporalHybridMarkdown(temporalDedup, {
        mode: 'full',
        profileLabel: profile.short_name || profile.name,
      });

      await upsertTemporalSnapshotToSupabase({
        profileId: profile.id,
        userId: profile.user_id,
        natalCacheIdentityHash: engine.natalCacheIdentityHash,
        targetDateIso,
        houseFrame: 'whole_sign',
        transitVariantKey: variantKey,
        temporalDedup,
        temporalMdFull: renderedTemp.markdown,
      }).catch(() => {});

      return temporalDedup;
    },
  };
}

function handlePortableExportError(res: Response, err: unknown) {
  if (err instanceof PortableExportHttpError) {
    res.status(err.status).json({
      error: err.message,
      code: err.code,
      ...(err.details ?? {}),
    });
    return;
  }
  logger.error('[intelligence] Unexpected portable export error', { error: err });
  res.status(500).json({
    error: 'Unable to process portable chart export right now.',
    code: 'PORTABLE_EXPORT_FAILED',
  });
}

// 9a. GET /api/intelligence/profiles/:profileId/portable-export/status
router.get(
  '/profiles/:profileId/portable-export/status',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin || !req.appUser) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }
    if (sendRateLimitedIfExceeded(req, res)) return;

    const profileId = paramStr(req.params.profileId).trim();
    if (!isValidUuid(profileId)) {
      res.status(400).json({ error: 'Invalid profile ID.' });
      return;
    }

    try {
      const [adapter, livePricing] = [
        createPortableExportSupabaseAdapter(supabaseAdmin),
        await resolveLivePortableExportPricing(),
      ];
      const status = await getPortableExportStatus(adapter, {
        profileId,
        actorUserId: req.appUser.id,
        actorIsAdmin: Boolean(req.appUser.is_admin),
        pricing: livePricing,
      });
      res.json(status);
    } catch (err) {
      handlePortableExportError(res, err);
    }
  }
);

// 9b. POST /api/intelligence/profiles/:profileId/portable-export/natal
router.post(
  '/profiles/:profileId/portable-export/natal',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin || !req.appUser) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }
    if (sendRateLimitedIfExceeded(req, res)) return;

    const profileId = paramStr(req.params.profileId).trim();
    if (!isValidUuid(profileId)) {
      res.status(400).json({ error: 'Invalid profile ID.' });
      return;
    }

    const includeCoordinates = req.body?.includeCoordinates === true;
    const rawTargetDate =
      typeof req.body?.targetDateIso === 'string' && req.body.targetDateIso.trim()
        ? req.body.targetDateIso.trim()
        : undefined;

    try {
      const adapter = createPortableExportSupabaseAdapter(supabaseAdmin);
      const livePricing = await resolveLivePortableExportPricing();
      const result = await exportPortableNatalPack(adapter, {
        profileId,
        actorUserId: req.appUser.id,
        actorIsAdmin: Boolean(req.appUser.is_admin),
        includeCoordinates,
        targetDateIso: rawTargetDate,
        pricing: livePricing,
      });
      res.json(result);
    } catch (err) {
      handlePortableExportError(res, err);
    }
  }
);

// 9c. POST /api/intelligence/profiles/:profileId/portable-export/temporal
router.post(
  '/profiles/:profileId/portable-export/temporal',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin || !req.appUser) {
      res.status(503).json({ error: 'Backend unavailable' });
      return;
    }
    if (sendRateLimitedIfExceeded(req, res)) return;

    const profileId = paramStr(req.params.profileId).trim();
    if (!isValidUuid(profileId)) {
      res.status(400).json({ error: 'Invalid profile ID.' });
      return;
    }

    const targetDateIso =
      typeof req.body?.targetDateIso === 'string' ? req.body.targetDateIso.trim() : '';
    const includeCoordinates = req.body?.includeCoordinates === true;

    try {
      const adapter = createPortableExportSupabaseAdapter(supabaseAdmin);
      const livePricing = await resolveLivePortableExportPricing();
      const result = await exportPortableTemporalRefresh(adapter, {
        profileId,
        actorUserId: req.appUser.id,
        actorIsAdmin: Boolean(req.appUser.is_admin),
        targetDateIso,
        includeCoordinates,
        pricing: livePricing,
      });
      res.json(result);
    } catch (err) {
      handlePortableExportError(res, err);
    }
  }
);

export default router;
