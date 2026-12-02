import { Router, type Response } from 'express';
import { scheduleBackgroundTask } from '../lib/backgroundTask';
import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth';
import { checkRateLimit } from '../services/abuseGuard';
import { getOrFetchDailyTransits, isAstrologyApiConfigured } from '../services/astrologyApi';
import type { CompiledChartData } from '../services/chartCompiler';
import {
  DEV08A_CLOSURE_VERSION,
  DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER,
  DEV08A_OUTSTANDING_REFINEMENT_REGISTER,
} from '../services/analyticalKernel';
import {
  ADMIN_ONLY_SLICE_KEYS,
  assertAdminLaboratoryAccess,
  buildAllNatalSlicesMap,
  buildDeterministicTransitSnapshotForDate,
  buildLabProviderDiffReport,
  buildLayerAFromCachedAstroWayCalls,
  buildLineageIndex,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  CHART_INTELLIGENCE_HOUSE_FRAMES,
  CHART_INTELLIGENCE_SLICE_KEYS,
  getCachedNatalBundle,
  getCachedSnapshotRecord,
  getCachedTemporalResult,
  invalidateProfileChartIntelligenceCache,
  isAdminOnlySlice,
  normalizeTargetDateIso,
  projectChartIntelligenceSlice,
  resolveChartIntelligenceAccess,
  resolveLineageEntity,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  setCachedNatalBundle,
  setCachedSnapshotRecord,
  setCachedTemporalResult,
  type ChartIntelligenceCacheMeta,
  type ChartIntelligenceEngineResult,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligenceLabPayload,
  type ChartIntelligenceNatalBundle,
  type ChartIntelligenceProfileMeta,
  type ChartIntelligenceSliceKey,
  type ChartIntelligenceSnapshotRecord,
  type ChartIntelligenceSummaryResponse,
  type SavedProfileBridgeInput,
} from '../services/chartIntelligence';
import {
  listResumableAstroWaySessions,
  loadAstroWayBatchSession,
} from '../services/v2Engine/astrowayCoordinator';

const router = Router();

const PROFILE_META_COLUMNS =
  'id, user_id, name, short_name, is_default, birth_date, birth_time, birth_city, birth_state, birth_country, latitude, longitude, timezone_offset, is_activated, updated_at';

const PROFILE_BRIDGE_COLUMNS = `${PROFILE_META_COLUMNS}, chart_json`;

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
  };
}

function toSavedProfileBridgeInput(row: RawProfileBridgeRow): SavedProfileBridgeInput {
  return {
    ...toProfileMeta(row),
    chart_json: row.chart_json ?? null,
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
};

const DAILY_TRANSIT_FETCH_TIMEOUT_MS = 3000;
const inFlightTransitPromises = new Map<string, Promise<DailyTransitVariant>>();
const inFlightSnapshotLoads = new Map<string, Promise<ChartIntelligenceSnapshotRecord | null>>();
const inFlightEnginePromises = new Map<
  string,
  Promise<{ engine: ChartIntelligenceEngineResult; cacheMeta: ChartIntelligenceCacheMeta }>
>();

async function fetchOwnedProfileMeta(
  profileId: string,
  userId: string
): Promise<(ChartIntelligenceProfileMeta & { user_id: string }) | null> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return null;

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select(PROFILE_META_COLUMNS)
    .eq('id', profileId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return null;
  const raw = data as unknown as RawProfileBridgeRow;
  return {
    ...toProfileMeta(raw),
    user_id: raw.user_id,
  };
}

async function fetchOwnedProfileForBridge(
  profileId: string,
  userId: string
): Promise<RawProfileBridgeRow | null> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return null;

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select(PROFILE_BRIDGE_COLUMNS)
    .eq('id', profileId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as unknown as RawProfileBridgeRow;
}

async function resolveDailyTransitVariant(targetDateIso: string): Promise<DailyTransitVariant> {
  const existing = inFlightTransitPromises.get(targetDateIso);
  if (existing) return existing;

  const task = (async (): Promise<DailyTransitVariant> => {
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
    };
  })().finally(() => {
    inFlightTransitPromises.delete(targetDateIso);
  });

  inFlightTransitPromises.set(targetDateIso, task);
  return task;
}

async function persistSnapshotToSupabase(
  userId: string,
  profileUpdatedAt: string,
  record: ChartIntelligenceSnapshotRecord
): Promise<void> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return;

  try {
    await supabaseAdmin
      .from('profile_analytical_snapshots')
      .upsert(
        {
          profile_id: record.profileId,
          user_id: userId,
          natal_cache_identity_hash: record.natalCacheIdentityHash,
          engine_bundle_version: record.engineBundleVersion,
          bridge_status: record.bridgeStatus,
          dataset_provenance_json: {
            profileUpdatedAt,
            bridgeReport: record.bridgeReport,
          },
          summary_projection_json: record.summaryProjection,
          slices_json: record.natalSlices,
          lineage_index_json: record.lineageIndex,
          updated_at: record.updatedAtUtc,
        },
        {
          onConflict: 'profile_id,natal_cache_identity_hash,engine_bundle_version',
        }
      );
  } catch (err) {
    logger.warn('[intelligence] Non-fatal snapshot persistence error', { error: err });
  }
}

async function loadSnapshotFromSupabase(
  profileId: string,
  userId: string,
  profileUpdatedAt: string
): Promise<ChartIntelligenceSnapshotRecord | null> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return null;

  try {
    const { data, error } = await supabaseAdmin
      .from('profile_analytical_snapshots')
      .select(
        'profile_id, user_id, natal_cache_identity_hash, engine_bundle_version, bridge_status, dataset_provenance_json, summary_projection_json, slices_json, lineage_index_json, updated_at'
      )
      .eq('profile_id', profileId)
      .eq('user_id', userId)
      .eq('engine_bundle_version', CHART_INTELLIGENCE_BUNDLE_VERSION)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    const prov = (data.dataset_provenance_json ?? {}) as Record<string, unknown>;
    const savedUpdatedAt = typeof prov.profileUpdatedAt === 'string' ? prov.profileUpdatedAt : '';
    if (profileUpdatedAt && savedUpdatedAt && savedUpdatedAt !== profileUpdatedAt) {
      return null;
    }

    const record: ChartIntelligenceSnapshotRecord = {
      profileId: String(data.profile_id),
      userId: String(data.user_id),
      natalCacheIdentityHash: String(data.natal_cache_identity_hash),
      engineBundleVersion: String(data.engine_bundle_version),
      bridgeStatus: data.bridge_status as ChartIntelligenceSnapshotRecord['bridgeStatus'],
      bridgeReport: prov.bridgeReport as ChartIntelligenceSnapshotRecord['bridgeReport'],
      summaryProjection: (data.summary_projection_json ?? {}) as Record<string, unknown>,
      natalSlices: (data.slices_json ?? {}) as Record<string, Record<string, unknown>>,
      lineageIndex: (data.lineage_index_json ?? {}) as ChartIntelligenceSnapshotRecord['lineageIndex'],
      updatedAtUtc: String(data.updated_at || new Date().toISOString()),
    };

    if (record.bridgeReport) {
      setCachedSnapshotRecord(profileUpdatedAt, record);
      return record;
    }
    return null;
  } catch {
    return null;
  }
}

async function getOrLoadSnapshotRecord(
  profileId: string,
  userId: string,
  profileUpdatedAt: string
): Promise<{ record: ChartIntelligenceSnapshotRecord | null; cacheTier: 'memory_hit' | 'supabase_hit' }> {
  const memSnapshot = getCachedSnapshotRecord(
    profileId,
    profileUpdatedAt,
    CHART_INTELLIGENCE_BUNDLE_VERSION
  );
  if (memSnapshot) {
    return { record: memSnapshot, cacheTier: 'memory_hit' };
  }

  const key = `${profileId}::${profileUpdatedAt || '0'}::${CHART_INTELLIGENCE_BUNDLE_VERSION}`;
  const inFlight = inFlightSnapshotLoads.get(key);
  if (inFlight) {
    const record = await inFlight;
    return { record, cacheTier: 'supabase_hit' };
  }

  const task = loadSnapshotFromSupabase(profileId, userId, profileUpdatedAt).finally(() => {
    inFlightSnapshotLoads.delete(key);
  });
  inFlightSnapshotLoads.set(key, task);
  const record = await task;
  return { record, cacheTier: 'supabase_hit' };
}

async function resolveNatalAndTemporalBundle(
  rowOrMeta: RawProfileBridgeRow | (ChartIntelligenceProfileMeta & { user_id: string }),
  targetDateIso: string,
  options?: { forceRefresh?: boolean }
): Promise<{
  engine: ChartIntelligenceEngineResult;
  cacheMeta: ChartIntelligenceCacheMeta;
}> {
  const profileUpdatedAt = String(rowOrMeta.updated_at || '');
  const flightKey = `${rowOrMeta.id}::${profileUpdatedAt || '0'}::${targetDateIso}`;

  if (!options?.forceRefresh) {
    const existingFlight = inFlightEnginePromises.get(flightKey);
    if (existingFlight) return existingFlight;
  }

  const computePromise = (async () => {
    let natalBundle: ChartIntelligenceNatalBundle | null = options?.forceRefresh
      ? null
      : getCachedNatalBundle(rowOrMeta.id, profileUpdatedAt, CHART_INTELLIGENCE_BUNDLE_VERSION);

    let natalCacheTier: 'memory_hit' | 'computed_fresh' = 'memory_hit';
    const transitPromise = resolveDailyTransitVariant(targetDateIso);

    if (!natalBundle) {
      let bridgeRow: RawProfileBridgeRow | null =
        'chart_json' in rowOrMeta ? rowOrMeta : await fetchOwnedProfileForBridge(rowOrMeta.id, rowOrMeta.user_id);
      if (!bridgeRow) {
        bridgeRow = { ...rowOrMeta, chart_json: null };
      }
      natalBundle = runChartIntelligenceNatalPipeline(toSavedProfileBridgeInput(bridgeRow));
      setCachedNatalBundle(natalBundle);
      natalCacheTier = 'computed_fresh';
    }

    const { variantKey, transitSnapshot } = await transitPromise;
    const cachedTemporal = options?.forceRefresh
      ? null
      : getCachedTemporalResult(natalBundle.natalCacheIdentityHash, targetDateIso, variantKey);

    if (cachedTemporal) {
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
    });
    setCachedTemporalResult(engine, variantKey);

    // Build and cache snapshot record if freshly computed
    if (natalCacheTier === 'computed_fresh' || options?.forceRefresh) {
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
      const lineageIndex = buildLineageIndex(engine);

      const snapshotRecord: ChartIntelligenceSnapshotRecord = {
        profileId: rowOrMeta.id,
        userId: rowOrMeta.user_id,
        natalCacheIdentityHash: engine.natalCacheIdentityHash,
        engineBundleVersion: CHART_INTELLIGENCE_BUNDLE_VERSION,
        bridgeStatus: engine.bridge.bridgeReport.bridgeStatus,
        bridgeReport: engine.bridge.bridgeReport,
        summaryProjection: overviewProjection.data,
        natalSlices: natalSlicesSerializable,
        lineageIndex,
        updatedAtUtc: new Date().toISOString(),
      };

      setCachedSnapshotRecord(profileUpdatedAt, snapshotRecord);
      scheduleBackgroundTask(() =>
        persistSnapshotToSupabase(rowOrMeta.user_id, profileUpdatedAt, snapshotRecord)
      );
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
  })().finally(() => {
    if (!options?.forceRefresh) {
      inFlightEnginePromises.delete(flightKey);
    }
  });

  if (!options?.forceRefresh) {
    inFlightEnginePromises.set(flightKey, computePromise);
  }
  return computePromise;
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

// ─── 1. GET /api/intelligence/profiles ───────────────────────────────────────
router.get('/profiles', requireAuth, async (req: AuthenticatedRequest, res) => {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin || !req.appUser) {
    res.status(503).json({ error: 'Backend unavailable' });
    return;
  }
  if (sendRateLimitedIfExceeded(req, res)) return;

  try {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select(PROFILE_META_COLUMNS)
      .eq('user_id', req.appUser.id)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: true });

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
  const targetDateIso = normalizeTargetDateIso(
    typeof req.query?.targetDateIso === 'string' ? req.query.targetDateIso : undefined
  );

  try {
    const profileMeta = await fetchOwnedProfileMeta(paramStr(req.params.profileId), req.appUser.id);
    if (!profileMeta) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const profileUpdatedAt = String(profileMeta.updated_at || '');
    const todayIso = new Date().toISOString().slice(0, 10);

    // Check fast snapshot cache when inspecting today's default date
    if (targetDateIso === todayIso) {
      const { record: snapshot, cacheTier } = await getOrLoadSnapshotRecord(
        profileMeta.id,
        req.appUser.id,
        profileUpdatedAt
      );
      if (snapshot) {
        const payload: ChartIntelligenceSummaryResponse = {
          profile: profileMeta,
          access,
          laboratoryActive,
          bridge: snapshot.bridgeReport,
          cache: {
            engineBundleVersion: snapshot.engineBundleVersion,
            natalCacheIdentityHash: snapshot.natalCacheIdentityHash,
            temporalCacheIdentityHash: 'snapshot_overview',
            cacheTier,
            natalReusedFromCache: true,
            computedAtUtc: snapshot.updatedAtUtc,
          },
          canonicalComposites: DEFAULT_CANONICAL_COMPOSITES,
          overview: snapshot.summaryProjection,
        };
        res.json(payload);
        return;
      }
    }

    const { engine, cacheMeta } = await resolveNatalAndTemporalBundle(profileMeta, targetDateIso);
    const overviewSlice = projectChartIntelligenceSlice(engine, 'overview', {
      houseFrame: 'whole_sign',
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
    res.json(payload);
  } catch (err) {
    logger.error('[intelligence] Summary route error', { error: err });
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to compute Chart Intelligence summary',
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
      const profileMeta = await fetchOwnedProfileMeta(paramStr(req.params.profileId), req.appUser.id);
      if (!profileMeta) {
        res.status(404).json({ error: 'Profile not found' });
        return;
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const isTemporalSlice = sliceKey === 'domains' || sliceKey === 'temporal';
      const isLabModifiedSlice =
        laboratoryActive &&
        (sliceKey === 'planets' ||
          sliceKey === 'ascendant' ||
          sliceKey === 'houses' ||
          sliceKey === 'yogas_doshas');
      const isFrameDependentSlice =
        houseFrame !== 'whole_sign' && (sliceKey === 'planets' || sliceKey === 'houses');
      const isStaleOverviewDate = sliceKey === 'overview' && targetDateIso !== todayIso;

      const canServeFromSnapshot =
        !isAdminOnlySlice(sliceKey) &&
        !isTemporalSlice &&
        !isLabModifiedSlice &&
        !isFrameDependentSlice &&
        !isStaleOverviewDate;

      if (canServeFromSnapshot) {
        const { record: snapshot, cacheTier } = await getOrLoadSnapshotRecord(
          profileMeta.id,
          req.appUser.id,
          profileMeta.updated_at
        );
        const cachedSlice = snapshot?.natalSlices?.[sliceKey] as
          | { epistemic?: Record<string, unknown>; data?: Record<string, unknown> }
          | undefined;
        if (snapshot && cachedSlice?.data && cachedSlice?.epistemic) {
          res.json({
            profileId: profileMeta.id,
            sliceKey,
            targetDateIso,
            houseFrame,
            laboratoryActive,
            epistemic: cachedSlice.epistemic,
            cache: {
              engineBundleVersion: snapshot.engineBundleVersion,
              natalCacheIdentityHash: snapshot.natalCacheIdentityHash,
              temporalCacheIdentityHash: 'snapshot_natal',
              cacheTier,
              natalReusedFromCache: true,
              computedAtUtc: snapshot.updatedAtUtc,
            },
            data: cachedSlice.data,
          });
          return;
        }
      }

      const { engine, cacheMeta } = await resolveNatalAndTemporalBundle(profileMeta, targetDateIso);
      const projected = projectChartIntelligenceSlice(engine, sliceKey, {
        houseFrame,
        laboratoryActive,
      });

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
    const profileMeta = await fetchOwnedProfileMeta(paramStr(req.params.profileId), req.appUser.id);
    if (!profileMeta) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    if (!laboratoryActive && !entityRef.startsWith('oar:')) {
      const { record: snapshot } = await getOrLoadSnapshotRecord(
        profileMeta.id,
        req.appUser.id,
        profileMeta.updated_at
      );
      if (snapshot?.lineageIndex) {
        const fastLineage = resolveLineageEntity(snapshot.lineageIndex, entityRef, {
          laboratoryActive: false,
        });
        if (fastLineage) {
          res.json({
            profileId: profileMeta.id,
            laboratoryActive: false,
            lineage: fastLineage,
          });
          return;
        }
      }
    }

    const { engine } = await resolveNatalAndTemporalBundle(profileMeta, targetDateIso);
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

  const targetDateIso = normalizeTargetDateIso(
    typeof req.query?.targetDateIso === 'string' ? req.query.targetDateIso : undefined
  );

  try {
    const row = await fetchOwnedProfileForBridge(paramStr(req.params.profileId), req.appUser.id);
    if (!row) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const { engine, cacheMeta } = await resolveNatalAndTemporalBundle(row, targetDateIso);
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
    const row = await fetchOwnedProfileForBridge(paramStr(req.params.profileId), req.appUser.id);
    if (!row) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const { engine } = await resolveNatalAndTemporalBundle(row, targetDateIso);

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
    const row = await fetchOwnedProfileForBridge(paramStr(req.params.profileId), req.appUser.id);
    if (!row) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    invalidateProfileChartIntelligenceCache(row.id);

    const { engine, cacheMeta } = await resolveNatalAndTemporalBundle(row, targetDateIso, {
      forceRefresh: true,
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
    const row = await fetchOwnedProfileForBridge(paramStr(req.params.profileId), req.appUser.id);
    if (!row) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    const { variantKey, transitSnapshot } = await resolveDailyTransitVariant(targetDateIso);
    const { engine, cacheMeta } = await resolveNatalAndTemporalBundle(row, targetDateIso, { forceRefresh: true });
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

export default router;
