/**
 * Selective Snapshot Store & Temporal Cache Persistence (DEV08-B Phase 2)
 *
 * Centralizes all Supabase reads/writes and PostgREST RPCs for:
 *  1. `profile_analytical_snapshots` (selective summary, RPC slice, RPC lineage, compact NatalTemporalCore)
 *  2. `profile_temporal_snapshots` (column-selected date/frame/transit cache + bounded TTL cleanup)
 *
 * Kept outside `server/services/chartIntelligence/` so the analytical kernel remains 100% pure
 * and free of Node/Supabase bindings, while avoiding circular imports between `intelligence.ts`
 * and `timingRadar.ts`.
 */

import { getSupabaseAdmin } from '../lib/supabaseAdmin';
import { logger } from '../lib/logger';
import { dispatchPreparationQueueWakeupNonBlocking } from '../lib/prepQueueDispatch';
import type { PrepQueueWakeupReason } from '../lib/prepQueueProducer';
import {
  buildDeterministicTransitSnapshotForDate,
  buildTemporalDedupDocument,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  compressFrameSlicesMapForStorage,
  compressJsonForStorage,
  compressSliceMapForStorage,
  decompressJsonFromStorage,
  getCachedLineageEntry,
  getCachedNatalTemporalCore,
  getCachedSelectiveSlice,
  getCachedSnapshotRecord,
  resolveLazyHimLineageEntry,
  runTemporalStageFromCore,
  setCachedLineageEntry,
  setCachedNatalTemporalCore,
  setCachedSelectiveSlice,
  type BridgeProvenanceReport,
  type CachedSelectiveSliceRecord,
  type ChartIntelligenceHouseFrame,
  type ChartIntelligenceSnapshotRecord,
  type EpistemicEnvelope,
  type LineageInspectionPayload,
  type NatalDedupDocument,
  type NatalTemporalCore,
  type OverviewTimingOverlay,
  type PreProjectedFrameKey,
  type ProjectedSliceSerialized,
  type TemporalDedupDocument,
} from './chartIntelligence';
import type { PlanetPosition } from './jyotishMath';
import {
  renderHybridMarkdown,
  renderTemporalHybridMarkdown,
} from './chartIntelligence/markdownRenderer';
import type { HybridMdDomainId, MarkdownRenderMode } from './chartIntelligence/dedupTypes';
import { mapInquiryToHybridDomain, isHybridMdDomainId } from './chartIntelligence/domainMapping';

export { mapInquiryToHybridDomain, isHybridMdDomainId };

export type SnapshotCacheTier = 'memory_hit' | 'supabase_hit';

export type SnapshotFreshnessExpectation =
  | string
  | {
      profileUpdatedAt?: string | null;
      analyticalUpdatedAt?: string | null;
      birthInputRevision?: string | null;
      chartInputRevision?: string | null;
    };

export interface SnapshotMetaHeader {
  profileId: string;
  userId: string;
  natalCacheIdentityHash: string;
  engineBundleVersion: string;
  birthInputRevision?: string | null;
  chartInputRevision?: string | null;
  bridgeStatus: string;
  bridgeReport: BridgeProvenanceReport | null;
  profileUpdatedAt: string;
  updatedAtUtc: string;
}

export interface SelectiveOverviewResult {
  overviewData: Record<string, unknown>;
  header: SnapshotMetaHeader;
  cacheTier: SnapshotCacheTier;
}

export interface SelectiveSliceResult {
  record: CachedSelectiveSliceRecord;
  cacheTier: SnapshotCacheTier;
}

export interface SelectiveLineageResult {
  lineage: LineageInspectionPayload;
  cacheTier: SnapshotCacheTier;
}

export interface SelectiveTemporalCoreResult {
  core: NatalTemporalCore;
  header: SnapshotMetaHeader;
  cacheTier: SnapshotCacheTier;
}

export interface SelectiveNatalDedupResult {
  dedup: NatalDedupDocument;
  header: SnapshotMetaHeader;
  cacheTier: SnapshotCacheTier;
}

export interface SelectiveNatalMarkdownResult {
  format: 'full' | 'micro';
  markdown: string;
  header: SnapshotMetaHeader;
  cacheTier: SnapshotCacheTier;
}

export interface TemporalSnapshotColumnsRequest {
  profileId: string;
  userId: string;
  profileUpdatedAt: SnapshotFreshnessExpectation;
  natalCacheIdentityHash?: string;
  targetDateIso: string;
  houseFrame: ChartIntelligenceHouseFrame;
  transitVariantKey?: string;
  selectOverviewTiming?: boolean;
  selectTemporalSlice?: boolean;
  selectDomainsSlice?: boolean;
  selectTimingRadar?: boolean;
  selectTemporalDedup?: boolean;
  selectTemporalMdFull?: boolean;
}

export interface TemporalSnapshotColumnsResult {
  natalCacheIdentityHash: string;
  targetDateIso: string;
  houseFrame: ChartIntelligenceHouseFrame;
  transitVariantKey: string;
  expiresAtUtc: string;
  updatedAtUtc: string;
  overviewTiming?: OverviewTimingOverlay | null;
  temporalSlice?: ProjectedSliceSerialized | null;
  domainsSlice?: ProjectedSliceSerialized | null;
  timingRadar?: Record<string, unknown> | null;
  temporalDedup?: TemporalDedupDocument | null;
  temporalMdFull?: string | null;
}

const TEMPORAL_TODAY_TTL_MS = 12 * 60 * 60 * 1000;
const TEMPORAL_OTHER_DAY_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const EXPIRED_CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
const EXPIRED_CLEANUP_BATCH_LIMIT = 25;

let lastExpiredCleanupAtMs = 0;
let testSupabaseOverride: ReturnType<typeof getSupabaseAdmin> | null = null;

export function setSnapshotStoreSupabaseOverrideForTest(
  client: ReturnType<typeof getSupabaseAdmin> | null
): void {
  testSupabaseOverride = client;
}

function resolveSnapshotSupabase(): ReturnType<typeof getSupabaseAdmin> {
  return testSupabaseOverride ?? getSupabaseAdmin();
}

function isMissingColumnError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42703' ||
    err.code === 'PGRST204' ||
    /column .* does not exist/i.test(String(err.message || '')) ||
    /could not find the '.*' column/i.test(String(err.message || ''))
  );
}

function isMissingFunctionError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42883' ||
    err.code === 'PGRST202' ||
    /could not find the function/i.test(String(err.message || '')) ||
    /function .* does not exist/i.test(String(err.message || ''))
  );
}

function isMissingTableError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    /relation .* does not exist/i.test(String(err.message || '')) ||
    /could not find the table/i.test(String(err.message || ''))
  );
}

function areTimestampsEquivalent(a: string, b: string): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const msA = Date.parse(a);
  const msB = Date.parse(b);
  return Number.isFinite(msA) && Number.isFinite(msB) && msA === msB;
}

function normalizeFreshnessExpectation(expectation: SnapshotFreshnessExpectation): {
  profileUpdatedAt: string;
  analyticalUpdatedAt: string | null;
  birthInputRevision: string | null;
  chartInputRevision: string | null;
} {
  if (typeof expectation === 'string') {
    return {
      profileUpdatedAt: expectation,
      analyticalUpdatedAt: null,
      birthInputRevision: null,
      chartInputRevision: null,
    };
  }
  return {
    profileUpdatedAt: String(expectation.profileUpdatedAt || ''),
    analyticalUpdatedAt:
      typeof expectation.analyticalUpdatedAt === 'string' && expectation.analyticalUpdatedAt.trim()
        ? expectation.analyticalUpdatedAt.trim()
        : null,
    birthInputRevision:
      typeof expectation.birthInputRevision === 'string' && expectation.birthInputRevision.trim()
        ? expectation.birthInputRevision.trim()
        : null,
    chartInputRevision:
      typeof expectation.chartInputRevision === 'string' && expectation.chartInputRevision.trim()
        ? expectation.chartInputRevision.trim()
        : null,
  };
}

export function isProvenanceFresh(
  provRaw: unknown,
  expectation: SnapshotFreshnessExpectation
): {
  fresh: boolean;
  savedUpdatedAt: string;
  savedBirthInputRevision: string | null;
  savedChartInputRevision: string | null;
  bridgeReport: BridgeProvenanceReport | null;
} {
  const expected = normalizeFreshnessExpectation(expectation);
  const prov = (provRaw && typeof provRaw === 'object' ? provRaw : {}) as Record<string, unknown>;
  const savedUpdatedAt =
    typeof prov.profileUpdatedAt === 'string' ? prov.profileUpdatedAt.trim() : '';
  const savedBirthInputRevision =
    typeof prov.birthInputRevision === 'string' && prov.birthInputRevision.trim()
      ? prov.birthInputRevision.trim()
      : null;
  const savedChartInputRevision =
    typeof prov.chartInputRevision === 'string' && prov.chartInputRevision.trim()
      ? prov.chartInputRevision.trim()
      : null;
  const bridgeReport =
    prov.bridgeReport && typeof prov.bridgeReport === 'object'
      ? (prov.bridgeReport as BridgeProvenanceReport)
      : null;

  if (expected.analyticalUpdatedAt) {
    if (!savedUpdatedAt) {
      return {
        fresh: false,
        savedUpdatedAt,
        savedBirthInputRevision,
        savedChartInputRevision,
        bridgeReport,
      };
    }
    const msSaved = Date.parse(savedUpdatedAt);
    const msExpected = Date.parse(expected.analyticalUpdatedAt);
    const isStaleAnalytical =
      Number.isFinite(msSaved) && Number.isFinite(msExpected)
        ? msSaved < msExpected
        : !areTimestampsEquivalent(savedUpdatedAt, expected.analyticalUpdatedAt);
    if (isStaleAnalytical) {
      return {
        fresh: false,
        savedUpdatedAt,
        savedBirthInputRevision,
        savedChartInputRevision,
        bridgeReport,
      };
    }
  }

  if (
    expected.birthInputRevision &&
    savedBirthInputRevision &&
    expected.birthInputRevision !== savedBirthInputRevision
  ) {
    return {
      fresh: false,
      savedUpdatedAt,
      savedBirthInputRevision,
      savedChartInputRevision,
      bridgeReport,
    };
  }

  if (expected.chartInputRevision && savedChartInputRevision) {
    return {
      fresh: expected.chartInputRevision === savedChartInputRevision && Boolean(bridgeReport),
      savedUpdatedAt,
      savedBirthInputRevision,
      savedChartInputRevision,
      bridgeReport,
    };
  }

  if (expected.birthInputRevision && !expected.chartInputRevision && savedBirthInputRevision) {
    return {
      fresh: savedBirthInputRevision === expected.birthInputRevision && Boolean(bridgeReport),
      savedUpdatedAt,
      savedBirthInputRevision,
      savedChartInputRevision,
      bridgeReport,
    };
  }

  if (
    expected.profileUpdatedAt &&
    (!savedUpdatedAt || !areTimestampsEquivalent(savedUpdatedAt, expected.profileUpdatedAt))
  ) {
    return {
      fresh: false,
      savedUpdatedAt,
      savedBirthInputRevision,
      savedChartInputRevision,
      bridgeReport,
    };
  }
  return {
    fresh: Boolean(bridgeReport),
    savedUpdatedAt,
    savedBirthInputRevision,
    savedChartInputRevision,
    bridgeReport,
  };
}

function toSerializedSlice(raw: unknown): ProjectedSliceSerialized | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as { epistemic?: unknown; data?: unknown };
  if (
    !candidate.epistemic ||
    typeof candidate.epistemic !== 'object' ||
    !candidate.data ||
    typeof candidate.data !== 'object'
  ) {
    return null;
  }
  return {
    epistemic: candidate.epistemic as EpistemicEnvelope,
    data: candidate.data as Record<string, unknown>,
  };
}

export async function persistSnapshotToSupabase(
  userId: string,
  profileUpdatedAt: string,
  record: ChartIntelligenceSnapshotRecord
): Promise<void> {
  const supabaseAdmin = resolveSnapshotSupabase();
  if (!supabaseAdmin) return;

  const compressedSlices = await compressSliceMapForStorage(record.natalSlices ?? {});
  const compressedFrameSlices = await compressFrameSlicesMapForStorage(record.frameSlices ?? {});
  const compressedLineage = await compressJsonForStorage(record.lineageIndex ?? {});
  const compressedTemporalCore = record.natalTemporalCore
    ? await compressJsonForStorage(record.natalTemporalCore)
    : null;
  const compressedNatalDedup =
    record.natalDedup !== undefined
      ? record.natalDedup
        ? await compressJsonForStorage(record.natalDedup)
        : null
      : undefined;
  const compressedNatalMdFull =
    record.natalMdFull !== undefined
      ? record.natalMdFull
        ? await compressJsonForStorage(record.natalMdFull)
        : null
      : undefined;

  const birthInputRevision =
    record.birthInputRevision ?? record.natalTemporalCore?.birthInputRevision ?? null;
  const chartInputRevision =
    record.chartInputRevision ?? record.natalTemporalCore?.chartInputRevision ?? null;

  const basePayload = {
    profile_id: record.profileId,
    user_id: userId,
    natal_cache_identity_hash: record.natalCacheIdentityHash,
    engine_bundle_version: record.engineBundleVersion,
    bridge_status: record.bridgeStatus,
    dataset_provenance_json: {
      profileUpdatedAt,
      ...(birthInputRevision ? { birthInputRevision } : {}),
      ...(chartInputRevision ? { chartInputRevision } : {}),
      bridgeReport: record.bridgeReport,
    },
    summary_projection_json: record.summaryProjection,
    slices_json: compressedSlices,
    lineage_index_json: compressedLineage,
    updated_at: record.updatedAtUtc,
  };

  const payload028 = {
    ...basePayload,
    frame_slices_json: compressedFrameSlices,
    natal_temporal_core_json: compressedTemporalCore,
  };

  const has044Fields =
    compressedNatalDedup !== undefined ||
    compressedNatalMdFull !== undefined ||
    record.natalMdMicro !== undefined;

  const fullPayload = has044Fields
    ? {
        ...payload028,
        ...(compressedNatalDedup !== undefined ? { natal_dedup_gz: compressedNatalDedup } : {}),
        ...(compressedNatalMdFull !== undefined ? { natal_md_full_gz: compressedNatalMdFull } : {}),
        ...(record.natalMdMicro !== undefined ? { natal_md_micro: record.natalMdMicro } : {}),
      }
    : payload028;

  try {
    let { error } = await supabaseAdmin
      .from('profile_analytical_snapshots')
      .upsert(fullPayload, {
        onConflict: 'profile_id,natal_cache_identity_hash,engine_bundle_version',
      });

    if (error && isMissingColumnError(error) && has044Fields) {
      logger.warn('[intelligence] Migration 044 columns missing on persist; falling back to 028 columns', {
        profileId: record.profileId,
        code: error.code,
      });
      const retry028 = await supabaseAdmin
        .from('profile_analytical_snapshots')
        .upsert(payload028, {
          onConflict: 'profile_id,natal_cache_identity_hash,engine_bundle_version',
        });
      error = retry028.error;
    }

    if (error && isMissingColumnError(error)) {
      logger.warn('[intelligence] Migration 028 columns missing on persist; falling back to 025 columns', {
        profileId: record.profileId,
        code: error.code,
      });
      const retry = await supabaseAdmin
        .from('profile_analytical_snapshots')
        .upsert(basePayload, {
          onConflict: 'profile_id,natal_cache_identity_hash,engine_bundle_version',
        });
      error = retry.error;
    }

    if (error) {
      logger.error('[intelligence] Failed to persist analytical snapshot', {
        profileId: record.profileId,
        code: error.code,
        message: error.message,
        missingSnapshotsTable: isMissingTableError(error),
      });
    }
  } catch (err) {
    logger.warn('[intelligence] Non-fatal snapshot persistence error', {
      profileId: record.profileId,
      error: err,
    });
  }
}

export async function loadSnapshotMetaHeader(
  profileId: string,
  userId: string,
  freshnessExpectation: SnapshotFreshnessExpectation
): Promise<SnapshotMetaHeader | null> {
  const expected = normalizeFreshnessExpectation(freshnessExpectation);
  const revisionHints = {
    birthInputRevision: expected.birthInputRevision,
    chartInputRevision: expected.chartInputRevision,
    analyticalUpdatedAt: expected.analyticalUpdatedAt,
  };
  const memSnapshot = getCachedSnapshotRecord(
    profileId,
    expected.profileUpdatedAt,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    revisionHints
  );
  if (memSnapshot) {
    return {
      profileId: memSnapshot.profileId,
      userId: memSnapshot.userId,
      natalCacheIdentityHash: memSnapshot.natalCacheIdentityHash,
      engineBundleVersion: memSnapshot.engineBundleVersion,
      birthInputRevision:
        memSnapshot.birthInputRevision ?? memSnapshot.natalTemporalCore?.birthInputRevision ?? null,
      chartInputRevision:
        memSnapshot.chartInputRevision ?? memSnapshot.natalTemporalCore?.chartInputRevision ?? null,
      bridgeStatus: memSnapshot.bridgeStatus,
      bridgeReport: memSnapshot.bridgeReport,
      profileUpdatedAt: memSnapshot.natalTemporalCore?.profileUpdatedAt || expected.profileUpdatedAt,
      updatedAtUtc: memSnapshot.updatedAtUtc,
    };
  }

  const supabaseAdmin = resolveSnapshotSupabase();
  if (!supabaseAdmin) return null;

  try {
    const { data, error } = await supabaseAdmin
      .from('profile_analytical_snapshots')
      .select(
        'profile_id, user_id, natal_cache_identity_hash, engine_bundle_version, bridge_status, dataset_provenance_json, updated_at'
      )
      .eq('profile_id', profileId)
      .eq('user_id', userId)
      .eq('engine_bundle_version', CHART_INTELLIGENCE_BUNDLE_VERSION)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) {
        logger.error('[intelligence] profile_analytical_snapshots table missing (apply migration 025)', {
          profileId,
          code: error.code,
        });
      }
      return null;
    }
    if (!data) return null;

    const provCheck = isProvenanceFresh(data.dataset_provenance_json, freshnessExpectation);
    if (!provCheck.fresh) return null;

    return {
      profileId: String(data.profile_id),
      userId: String(data.user_id),
      natalCacheIdentityHash: String(data.natal_cache_identity_hash),
      engineBundleVersion: String(data.engine_bundle_version),
      birthInputRevision: provCheck.savedBirthInputRevision,
      chartInputRevision: provCheck.savedChartInputRevision,
      bridgeStatus: String(data.bridge_status || 'bridged'),
      bridgeReport: provCheck.bridgeReport,
      profileUpdatedAt: provCheck.savedUpdatedAt || expected.profileUpdatedAt,
      updatedAtUtc: String(data.updated_at || new Date().toISOString()),
    };
  } catch (err) {
    logger.warn('[intelligence] Failed loading snapshot header', { profileId, error: err });
    return null;
  }
}

export async function loadNatalSliceSelectively(
  profileId: string,
  userId: string,
  freshnessExpectation: SnapshotFreshnessExpectation,
  sliceKey: string,
  houseFrame: ChartIntelligenceHouseFrame
): Promise<SelectiveSliceResult | null> {
  const expected = normalizeFreshnessExpectation(freshnessExpectation);
  const revisionHints = {
    birthInputRevision: expected.birthInputRevision,
    chartInputRevision: expected.chartInputRevision,
    analyticalUpdatedAt: expected.analyticalUpdatedAt,
  };
  const memSnapshot = getCachedSnapshotRecord(
    profileId,
    expected.profileUpdatedAt,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    revisionHints
  );
  if (memSnapshot) {
    const frameMap =
      houseFrame === 'sripati' || houseFrame === 'placidus'
        ? memSnapshot.frameSlices?.[houseFrame as PreProjectedFrameKey]
        : undefined;
    const rawSlice = frameMap?.[sliceKey] ?? (houseFrame === 'whole_sign' ? memSnapshot.natalSlices?.[sliceKey] : null);
    const parsedSlice = toSerializedSlice(rawSlice);
    if (parsedSlice) {
      return {
        record: {
          natalCacheIdentityHash: memSnapshot.natalCacheIdentityHash,
          engineBundleVersion: memSnapshot.engineBundleVersion,
          birthInputRevision:
            memSnapshot.birthInputRevision ?? memSnapshot.natalTemporalCore?.birthInputRevision ?? null,
          chartInputRevision:
            memSnapshot.chartInputRevision ?? memSnapshot.natalTemporalCore?.chartInputRevision ?? null,
          bridgeReport: memSnapshot.bridgeReport,
          updatedAtUtc: memSnapshot.updatedAtUtc,
          slice: parsedSlice,
        },
        cacheTier: 'memory_hit',
      };
    }
  }

  const memSelective = getCachedSelectiveSlice(
    profileId,
    expected.profileUpdatedAt,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    sliceKey,
    houseFrame,
    revisionHints
  );
  if (memSelective) {
    return { record: memSelective, cacheTier: 'memory_hit' };
  }

  const supabaseAdmin = resolveSnapshotSupabase();
  if (!supabaseAdmin) return null;

  try {
    const rpcRes = await supabaseAdmin.rpc('get_natal_snapshot_slice', {
      p_profile_id: profileId,
      p_user_id: userId,
      p_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      p_slice_key: sliceKey,
      p_house_frame: houseFrame,
    });

    if (!rpcRes.error) {
      const row = Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data;
      if (!row) return null;
      const provCheck = isProvenanceFresh(row.dataset_provenance_json, freshnessExpectation);
      if (!provCheck.fresh || !provCheck.bridgeReport) return null;

      // For alternate frames, only accept slice_payload if it came from frame_slices_json or if slice isn't frame-dependent.
      const decodedSlice = await decompressJsonFromStorage(row.slice_payload);
      const parsedSlice = toSerializedSlice(decodedSlice);
      if (!parsedSlice) return null;

      const record: CachedSelectiveSliceRecord = {
        natalCacheIdentityHash: String(row.natal_cache_identity_hash),
        engineBundleVersion: String(row.engine_bundle_version),
        birthInputRevision: provCheck.savedBirthInputRevision ?? expected.birthInputRevision,
        chartInputRevision: provCheck.savedChartInputRevision ?? expected.chartInputRevision,
        analyticalUpdatedAt: expected.analyticalUpdatedAt ?? (provCheck.savedUpdatedAt || null),
        bridgeReport: provCheck.bridgeReport,
        updatedAtUtc: String(row.updated_at || new Date().toISOString()),
        slice: parsedSlice,
      };
      setCachedSelectiveSlice(
        profileId,
        provCheck.savedUpdatedAt || expected.profileUpdatedAt,
        sliceKey,
        houseFrame,
        record
      );
      return { record, cacheTier: 'supabase_hit' };
    }

    if (!isMissingFunctionError(rpcRes.error)) {
      logger.warn('[intelligence] get_natal_snapshot_slice RPC error', {
        profileId,
        sliceKey,
        houseFrame,
        code: rpcRes.error.code,
        message: rpcRes.error.message,
      });
      return null;
    }

    // Graceful TypeScript fallback when migration 028 RPCs are not yet applied
    const selectCols =
      houseFrame === 'whole_sign'
        ? 'natal_cache_identity_hash, engine_bundle_version, dataset_provenance_json, slices_json, updated_at'
        : 'natal_cache_identity_hash, engine_bundle_version, dataset_provenance_json, slices_json, frame_slices_json, updated_at';

    let fallbackRes = await supabaseAdmin
      .from('profile_analytical_snapshots')
      .select(selectCols)
      .eq('profile_id', profileId)
      .eq('user_id', userId)
      .eq('engine_bundle_version', CHART_INTELLIGENCE_BUNDLE_VERSION)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fallbackRes.error && isMissingColumnError(fallbackRes.error)) {
      if (houseFrame !== 'whole_sign') {
        return null;
      }
      fallbackRes = await supabaseAdmin
        .from('profile_analytical_snapshots')
        .select('natal_cache_identity_hash, engine_bundle_version, dataset_provenance_json, slices_json, updated_at')
        .eq('profile_id', profileId)
        .eq('user_id', userId)
        .eq('engine_bundle_version', CHART_INTELLIGENCE_BUNDLE_VERSION)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
    }

    if (fallbackRes.error || !fallbackRes.data) return null;
    const row = fallbackRes.data as unknown as Record<string, unknown>;
    const provCheck = isProvenanceFresh(row.dataset_provenance_json, freshnessExpectation);
    if (!provCheck.fresh || !provCheck.bridgeReport) return null;

    const frameSlicesObj = (row.frame_slices_json ?? {}) as Record<string, Record<string, unknown>>;
    const slicesObj = (row.slices_json ?? {}) as Record<string, unknown>;
    const rawSlice =
      houseFrame === 'whole_sign'
        ? slicesObj[sliceKey]
        : frameSlicesObj?.[houseFrame]?.[sliceKey] ?? slicesObj[sliceKey];
    const decodedSlice = await decompressJsonFromStorage(rawSlice);
    const parsedSlice = toSerializedSlice(decodedSlice);
    if (!parsedSlice) return null;

    const record: CachedSelectiveSliceRecord = {
      natalCacheIdentityHash: String(row.natal_cache_identity_hash),
      engineBundleVersion: String(row.engine_bundle_version),
      birthInputRevision: provCheck.savedBirthInputRevision ?? expected.birthInputRevision,
      chartInputRevision: provCheck.savedChartInputRevision ?? expected.chartInputRevision,
      analyticalUpdatedAt: expected.analyticalUpdatedAt ?? (provCheck.savedUpdatedAt || null),
      bridgeReport: provCheck.bridgeReport,
      updatedAtUtc: String(row.updated_at || new Date().toISOString()),
      slice: parsedSlice,
    };
    setCachedSelectiveSlice(
      profileId,
      provCheck.savedUpdatedAt || expected.profileUpdatedAt,
      sliceKey,
      houseFrame,
      record
    );
    return { record, cacheTier: 'supabase_hit' };
  } catch (err) {
    logger.warn('[intelligence] Unexpected selective slice fetch failure', {
      profileId,
      sliceKey,
      houseFrame,
      error: err,
    });
    return null;
  }
}

export async function loadOverviewSnapshotSelectively(
  profileId: string,
  userId: string,
  freshnessExpectation: SnapshotFreshnessExpectation,
  houseFrame: ChartIntelligenceHouseFrame
): Promise<SelectiveOverviewResult | null> {
  const expected = normalizeFreshnessExpectation(freshnessExpectation);
  const revisionHints = {
    birthInputRevision: expected.birthInputRevision,
    chartInputRevision: expected.chartInputRevision,
    analyticalUpdatedAt: expected.analyticalUpdatedAt,
  };

  if (houseFrame !== 'whole_sign') {
    const sliceRes = await loadNatalSliceSelectively(
      profileId,
      userId,
      freshnessExpectation,
      'overview',
      houseFrame
    );
    if (!sliceRes) return null;
    return {
      overviewData: sliceRes.record.slice.data,
      header: {
        profileId,
        userId,
        natalCacheIdentityHash: sliceRes.record.natalCacheIdentityHash,
        engineBundleVersion: sliceRes.record.engineBundleVersion,
        birthInputRevision: sliceRes.record.birthInputRevision ?? expected.birthInputRevision,
        chartInputRevision: sliceRes.record.chartInputRevision ?? expected.chartInputRevision,
        bridgeStatus: sliceRes.record.bridgeReport.bridgeStatus,
        bridgeReport: sliceRes.record.bridgeReport,
        profileUpdatedAt: expected.profileUpdatedAt,
        updatedAtUtc: sliceRes.record.updatedAtUtc,
      },
      cacheTier: sliceRes.cacheTier,
    };
  }

  const memSnapshot = getCachedSnapshotRecord(
    profileId,
    expected.profileUpdatedAt,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    revisionHints
  );
  if (memSnapshot?.summaryProjection && Object.keys(memSnapshot.summaryProjection).length > 0) {
    return {
      overviewData: memSnapshot.summaryProjection,
      header: {
        profileId: memSnapshot.profileId,
        userId: memSnapshot.userId,
        natalCacheIdentityHash: memSnapshot.natalCacheIdentityHash,
        engineBundleVersion: memSnapshot.engineBundleVersion,
        birthInputRevision:
          memSnapshot.birthInputRevision ?? memSnapshot.natalTemporalCore?.birthInputRevision ?? null,
        chartInputRevision:
          memSnapshot.chartInputRevision ?? memSnapshot.natalTemporalCore?.chartInputRevision ?? null,
        bridgeStatus: memSnapshot.bridgeStatus,
        bridgeReport: memSnapshot.bridgeReport,
        profileUpdatedAt: memSnapshot.natalTemporalCore?.profileUpdatedAt || expected.profileUpdatedAt,
        updatedAtUtc: memSnapshot.updatedAtUtc,
      },
      cacheTier: 'memory_hit',
    };
  }

  const memSlice = getCachedSelectiveSlice(
    profileId,
    expected.profileUpdatedAt,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    'overview',
    'whole_sign',
    revisionHints
  );
  if (memSlice) {
    return {
      overviewData: memSlice.slice.data,
      header: {
        profileId,
        userId,
        natalCacheIdentityHash: memSlice.natalCacheIdentityHash,
        engineBundleVersion: memSlice.engineBundleVersion,
        birthInputRevision: memSlice.birthInputRevision ?? expected.birthInputRevision,
        chartInputRevision: memSlice.chartInputRevision ?? expected.chartInputRevision,
        bridgeStatus: memSlice.bridgeReport.bridgeStatus,
        bridgeReport: memSlice.bridgeReport,
        profileUpdatedAt: expected.profileUpdatedAt,
        updatedAtUtc: memSlice.updatedAtUtc,
      },
      cacheTier: 'memory_hit',
    };
  }

  const supabaseAdmin = resolveSnapshotSupabase();
  if (!supabaseAdmin) return null;

  try {
    const { data, error } = await supabaseAdmin
      .from('profile_analytical_snapshots')
      .select(
        'profile_id, user_id, natal_cache_identity_hash, engine_bundle_version, bridge_status, dataset_provenance_json, summary_projection_json, updated_at'
      )
      .eq('profile_id', profileId)
      .eq('user_id', userId)
      .eq('engine_bundle_version', CHART_INTELLIGENCE_BUNDLE_VERSION)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    const provCheck = isProvenanceFresh(data.dataset_provenance_json, freshnessExpectation);
    if (!provCheck.fresh || !provCheck.bridgeReport) return null;
    const summaryData = (data.summary_projection_json ?? null) as Record<string, unknown> | null;
    if (!summaryData || Object.keys(summaryData).length === 0) return null;

    return {
      overviewData: summaryData,
      header: {
        profileId: String(data.profile_id),
        userId: String(data.user_id),
        natalCacheIdentityHash: String(data.natal_cache_identity_hash),
        engineBundleVersion: String(data.engine_bundle_version),
        birthInputRevision: provCheck.savedBirthInputRevision,
        chartInputRevision: provCheck.savedChartInputRevision,
        bridgeStatus: String(data.bridge_status || provCheck.bridgeReport.bridgeStatus),
        bridgeReport: provCheck.bridgeReport,
        profileUpdatedAt: provCheck.savedUpdatedAt || expected.profileUpdatedAt,
        updatedAtUtc: String(data.updated_at || new Date().toISOString()),
      },
      cacheTier: 'supabase_hit',
    };
  } catch (err) {
    logger.warn('[intelligence] Unexpected selective overview fetch failure', { profileId, error: err });
    return null;
  }
}

export async function loadLineageEntrySelectively(
  profileId: string,
  userId: string,
  freshnessExpectation: SnapshotFreshnessExpectation,
  entityRef: string
): Promise<SelectiveLineageResult | null> {
  if (entityRef.startsWith('oar:')) {
    return null;
  }

  if (entityRef.startsWith('him:')) {
    const lazy = resolveLazyHimLineageEntry(null, entityRef);
    return lazy
      ? {
          lineage: {
            ...lazy,
            dependabilityAndCaveats: {
              ...lazy.dependabilityAndCaveats,
              oarRefs: [],
            },
          },
          cacheTier: 'memory_hit',
        }
      : null;
  }

  const expected = normalizeFreshnessExpectation(freshnessExpectation);
  const revisionHints = {
    birthInputRevision: expected.birthInputRevision,
    chartInputRevision: expected.chartInputRevision,
    analyticalUpdatedAt: expected.analyticalUpdatedAt,
  };

  const memSnapshot = getCachedSnapshotRecord(
    profileId,
    expected.profileUpdatedAt,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    revisionHints
  );
  const memFromSnapshot = memSnapshot?.lineageIndex?.[entityRef];
  if (memFromSnapshot) {
    return {
      lineage: {
        ...memFromSnapshot,
        dependabilityAndCaveats: {
          ...memFromSnapshot.dependabilityAndCaveats,
          oarRefs: [],
        },
      },
      cacheTier: 'memory_hit',
    };
  }

  const memLineage = getCachedLineageEntry(
    profileId,
    expected.profileUpdatedAt,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    entityRef,
    revisionHints
  );
  if (memLineage) {
    return { lineage: memLineage, cacheTier: 'memory_hit' };
  }

  const supabaseAdmin = resolveSnapshotSupabase();
  if (!supabaseAdmin) return null;

  try {
    const rpcRes = await supabaseAdmin.rpc('get_natal_snapshot_lineage_entry', {
      p_profile_id: profileId,
      p_user_id: userId,
      p_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      p_entity_ref: entityRef,
    });

    if (!rpcRes.error) {
      const row = Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data;
      if (!row || !row.lineage_entry) return null;
      const provCheck = isProvenanceFresh(row.dataset_provenance_json, freshnessExpectation);
      if (!provCheck.fresh) return null;

      const decodedPayload = await decompressJsonFromStorage<unknown>(row.lineage_entry);
      let rawEntry: LineageInspectionPayload | undefined;
      if (decodedPayload && typeof decodedPayload === 'object' && !Array.isArray(decodedPayload)) {
        const obj = decodedPayload as Record<string, unknown>;
        if ('entityRef' in obj && 'displayName' in obj) {
          rawEntry = obj as unknown as LineageInspectionPayload;
        } else {
          rawEntry = obj[entityRef] as LineageInspectionPayload | undefined;
        }
      }
      if (!rawEntry) return null;

      const sanitized: LineageInspectionPayload = {
        ...rawEntry,
        dependabilityAndCaveats: {
          ...rawEntry.dependabilityAndCaveats,
          oarRefs: [],
        },
      };
      setCachedLineageEntry(
        profileId,
        provCheck.savedUpdatedAt || expected.profileUpdatedAt,
        CHART_INTELLIGENCE_BUNDLE_VERSION,
        entityRef,
        sanitized,
        {
          birthInputRevision: provCheck.savedBirthInputRevision ?? expected.birthInputRevision,
          chartInputRevision: provCheck.savedChartInputRevision ?? expected.chartInputRevision,
          analyticalUpdatedAt: expected.analyticalUpdatedAt ?? (provCheck.savedUpdatedAt || null),
        }
      );
      return { lineage: sanitized, cacheTier: 'supabase_hit' };
    }

    if (!isMissingFunctionError(rpcRes.error)) {
      logger.warn('[intelligence] get_natal_snapshot_lineage_entry RPC error', {
        profileId,
        entityRef,
        code: rpcRes.error.code,
      });
      return null;
    }

    // Graceful fallback when migration 028 RPC is not yet deployed
    const fallbackRes = await supabaseAdmin
      .from('profile_analytical_snapshots')
      .select('dataset_provenance_json, lineage_index_json')
      .eq('profile_id', profileId)
      .eq('user_id', userId)
      .eq('engine_bundle_version', CHART_INTELLIGENCE_BUNDLE_VERSION)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fallbackRes.error || !fallbackRes.data) return null;
    const provCheck = isProvenanceFresh(fallbackRes.data.dataset_provenance_json, freshnessExpectation);
    if (!provCheck.fresh) return null;

    const indexObj =
      (await decompressJsonFromStorage<Record<string, LineageInspectionPayload | undefined>>(
        fallbackRes.data.lineage_index_json
      )) ?? {};
    const rawEntry = indexObj[entityRef];
    if (!rawEntry) return null;

    const sanitized: LineageInspectionPayload = {
      ...rawEntry,
      dependabilityAndCaveats: {
        ...rawEntry.dependabilityAndCaveats,
        oarRefs: [],
      },
    };
      setCachedLineageEntry(
        profileId,
        provCheck.savedUpdatedAt || expected.profileUpdatedAt,
        CHART_INTELLIGENCE_BUNDLE_VERSION,
        entityRef,
        sanitized,
        {
          birthInputRevision: provCheck.savedBirthInputRevision ?? expected.birthInputRevision,
          chartInputRevision: provCheck.savedChartInputRevision ?? expected.chartInputRevision,
          analyticalUpdatedAt: expected.analyticalUpdatedAt ?? (provCheck.savedUpdatedAt || null),
        }
      );
      return { lineage: sanitized, cacheTier: 'supabase_hit' };
    } catch (err) {
      logger.warn('[intelligence] Unexpected selective lineage fetch failure', {
        profileId,
        entityRef,
        error: err,
      });
      return null;
    }
  }

  export async function loadNatalTemporalCoreSelectively(
    profileId: string,
    userId: string,
    freshnessExpectation: SnapshotFreshnessExpectation
  ): Promise<SelectiveTemporalCoreResult | null> {
    const expected = normalizeFreshnessExpectation(freshnessExpectation);
    const revisionHints = {
      birthInputRevision: expected.birthInputRevision,
      chartInputRevision: expected.chartInputRevision,
      analyticalUpdatedAt: expected.analyticalUpdatedAt,
    };
  const memSnapshot = getCachedSnapshotRecord(
    profileId,
    expected.profileUpdatedAt,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    revisionHints
  );
  const memCore =
    memSnapshot?.natalTemporalCore ??
    getCachedNatalTemporalCore(
      profileId,
      expected.profileUpdatedAt,
      CHART_INTELLIGENCE_BUNDLE_VERSION,
      revisionHints
    );

  if (memCore) {
    const header = memSnapshot
      ? {
          profileId: memSnapshot.profileId,
          userId: memSnapshot.userId,
          natalCacheIdentityHash: memSnapshot.natalCacheIdentityHash,
          engineBundleVersion: memSnapshot.engineBundleVersion,
          birthInputRevision:
            memSnapshot.birthInputRevision ?? memCore.birthInputRevision ?? null,
          chartInputRevision:
            memSnapshot.chartInputRevision ?? memCore.chartInputRevision ?? null,
          bridgeStatus: memSnapshot.bridgeStatus,
          bridgeReport: memSnapshot.bridgeReport,
          profileUpdatedAt: memCore.profileUpdatedAt || expected.profileUpdatedAt,
          updatedAtUtc: memSnapshot.updatedAtUtc,
        }
      : {
          profileId: memCore.profileId,
          userId,
          natalCacheIdentityHash: memCore.natalCacheIdentityHash,
          engineBundleVersion: memCore.engineBundleVersion,
          birthInputRevision: memCore.birthInputRevision ?? null,
          chartInputRevision: memCore.chartInputRevision ?? null,
          bridgeStatus: memCore.bridgeReport.bridgeStatus,
          bridgeReport: memCore.bridgeReport,
          profileUpdatedAt: memCore.profileUpdatedAt || expected.profileUpdatedAt,
          updatedAtUtc: memCore.computedAtUtc,
        };
    return { core: memCore, header, cacheTier: 'memory_hit' };
  }

  const supabaseAdmin = resolveSnapshotSupabase();
  if (!supabaseAdmin) return null;

  try {
    const { data, error } = await supabaseAdmin
      .from('profile_analytical_snapshots')
      .select(
        'profile_id, user_id, natal_cache_identity_hash, engine_bundle_version, bridge_status, dataset_provenance_json, natal_temporal_core_json, updated_at'
      )
      .eq('profile_id', profileId)
      .eq('user_id', userId)
      .eq('engine_bundle_version', CHART_INTELLIGENCE_BUNDLE_VERSION)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      if (!isMissingColumnError(error) && !isMissingTableError(error)) {
        logger.warn('[intelligence] Failed loading natal_temporal_core_json', {
          profileId,
          code: error.code,
        });
      }
      return null;
    }
    if (!data) return null;

    const row = data as unknown as Record<string, unknown>;
    const provCheck = isProvenanceFresh(row.dataset_provenance_json, freshnessExpectation);
    if (!provCheck.fresh) return null;

    const core = await decompressJsonFromStorage<NatalTemporalCore>(row.natal_temporal_core_json);
    if (
      !core ||
      core.schemaVersion !== 'natal_temporal_core.1.0' ||
      core.natalCacheIdentityHash !== String(row.natal_cache_identity_hash)
    ) {
      return null;
    }

    const hydratedCore: NatalTemporalCore = {
      ...core,
      birthInputRevision: core.birthInputRevision ?? provCheck.savedBirthInputRevision ?? null,
      chartInputRevision: core.chartInputRevision ?? provCheck.savedChartInputRevision ?? null,
    };
    setCachedNatalTemporalCore(hydratedCore);

    return {
      core: hydratedCore,
      header: {
        profileId: String(row.profile_id),
        userId: String(row.user_id),
        natalCacheIdentityHash: String(row.natal_cache_identity_hash),
        engineBundleVersion: String(row.engine_bundle_version),
        birthInputRevision: hydratedCore.birthInputRevision ?? null,
        chartInputRevision: hydratedCore.chartInputRevision ?? null,
        bridgeStatus: String(row.bridge_status || hydratedCore.bridgeReport.bridgeStatus),
        bridgeReport: provCheck.bridgeReport ?? hydratedCore.bridgeReport,
        profileUpdatedAt: provCheck.savedUpdatedAt || expected.profileUpdatedAt,
        updatedAtUtc: String(row.updated_at || hydratedCore.computedAtUtc),
      },
      cacheTier: 'supabase_hit',
    };
  } catch (err) {
    logger.warn('[intelligence] Unexpected natalTemporalCore fetch error', { profileId, error: err });
    return null;
  }
}

export async function loadNatalDedupSelectively(
  profileId: string,
  userId: string,
  freshnessExpectation: SnapshotFreshnessExpectation
): Promise<SelectiveNatalDedupResult | null> {
  const expected = normalizeFreshnessExpectation(freshnessExpectation);
  const revisionHints = {
    birthInputRevision: expected.birthInputRevision,
    chartInputRevision: expected.chartInputRevision,
    analyticalUpdatedAt: expected.analyticalUpdatedAt,
  };
  const memSnapshot = getCachedSnapshotRecord(
    profileId,
    expected.profileUpdatedAt,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    revisionHints
  );
  if (
    memSnapshot?.natalDedup &&
    memSnapshot.natalDedup.epistemicAndConventions?.schemaVersion === 'full_natal_intelligence.v1'
  ) {
    return {
      dedup: memSnapshot.natalDedup,
      header: {
        profileId: memSnapshot.profileId,
        userId: memSnapshot.userId,
        natalCacheIdentityHash: memSnapshot.natalCacheIdentityHash,
        engineBundleVersion: memSnapshot.engineBundleVersion,
        birthInputRevision:
          memSnapshot.birthInputRevision ?? memSnapshot.natalTemporalCore?.birthInputRevision ?? null,
        chartInputRevision:
          memSnapshot.chartInputRevision ?? memSnapshot.natalTemporalCore?.chartInputRevision ?? null,
        bridgeStatus: memSnapshot.bridgeStatus,
        bridgeReport: memSnapshot.bridgeReport,
        profileUpdatedAt: memSnapshot.natalTemporalCore?.profileUpdatedAt || expected.profileUpdatedAt,
        updatedAtUtc: memSnapshot.updatedAtUtc,
      },
      cacheTier: 'memory_hit',
    };
  }

  const supabaseAdmin = resolveSnapshotSupabase();
  if (!supabaseAdmin) return null;

  try {
    const { data, error } = await supabaseAdmin
      .from('profile_analytical_snapshots')
      .select(
        'profile_id, user_id, natal_cache_identity_hash, engine_bundle_version, bridge_status, dataset_provenance_json, natal_dedup_gz, updated_at'
      )
      .eq('profile_id', profileId)
      .eq('user_id', userId)
      .eq('engine_bundle_version', CHART_INTELLIGENCE_BUNDLE_VERSION)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      if (!isMissingColumnError(error) && !isMissingTableError(error)) {
        logger.warn('[intelligence] Failed loading natal_dedup_gz', {
          profileId,
          code: error.code,
        });
      }
      return null;
    }
    if (!data) return null;

    const row = data as unknown as Record<string, unknown>;
    const provCheck = isProvenanceFresh(row.dataset_provenance_json, freshnessExpectation);
    if (!provCheck.fresh) return null;

    const dedup = await decompressJsonFromStorage<NatalDedupDocument>(row.natal_dedup_gz);
    if (
      !dedup ||
      dedup.epistemicAndConventions?.schemaVersion !== 'full_natal_intelligence.v1' ||
      dedup.epistemicAndConventions?.natalCacheIdentityHash !== String(row.natal_cache_identity_hash)
    ) {
      return null;
    }

    return {
      dedup,
      header: {
        profileId: String(row.profile_id),
        userId: String(row.user_id),
        natalCacheIdentityHash: String(row.natal_cache_identity_hash),
        engineBundleVersion: String(row.engine_bundle_version),
        birthInputRevision: provCheck.savedBirthInputRevision ?? expected.birthInputRevision,
        chartInputRevision: provCheck.savedChartInputRevision ?? expected.chartInputRevision,
        bridgeStatus: String(row.bridge_status || 'bridged'),
        bridgeReport: provCheck.bridgeReport,
        profileUpdatedAt: provCheck.savedUpdatedAt || expected.profileUpdatedAt,
        updatedAtUtc: String(row.updated_at || new Date().toISOString()),
      },
      cacheTier: 'supabase_hit',
    };
  } catch (err) {
    logger.warn('[intelligence] Unexpected natal_dedup_gz fetch error', { profileId, error: err });
    return null;
  }
}

export async function loadNatalMarkdownSelectively(
  profileId: string,
  userId: string,
  freshnessExpectation: SnapshotFreshnessExpectation,
  format: 'full' | 'micro'
): Promise<SelectiveNatalMarkdownResult | null> {
  const expected = normalizeFreshnessExpectation(freshnessExpectation);
  const revisionHints = {
    birthInputRevision: expected.birthInputRevision,
    chartInputRevision: expected.chartInputRevision,
    analyticalUpdatedAt: expected.analyticalUpdatedAt,
  };
  const memSnapshot = getCachedSnapshotRecord(
    profileId,
    expected.profileUpdatedAt,
    CHART_INTELLIGENCE_BUNDLE_VERSION,
    revisionHints
  );
  const memMd = format === 'full' ? memSnapshot?.natalMdFull : memSnapshot?.natalMdMicro;
  if (memSnapshot && typeof memMd === 'string' && memMd.length > 0) {
    return {
      format,
      markdown: memMd,
      header: {
        profileId: memSnapshot.profileId,
        userId: memSnapshot.userId,
        natalCacheIdentityHash: memSnapshot.natalCacheIdentityHash,
        engineBundleVersion: memSnapshot.engineBundleVersion,
        birthInputRevision:
          memSnapshot.birthInputRevision ?? memSnapshot.natalTemporalCore?.birthInputRevision ?? null,
        chartInputRevision:
          memSnapshot.chartInputRevision ?? memSnapshot.natalTemporalCore?.chartInputRevision ?? null,
        bridgeStatus: memSnapshot.bridgeStatus,
        bridgeReport: memSnapshot.bridgeReport,
        profileUpdatedAt: memSnapshot.natalTemporalCore?.profileUpdatedAt || expected.profileUpdatedAt,
        updatedAtUtc: memSnapshot.updatedAtUtc,
      },
      cacheTier: 'memory_hit',
    };
  }

  const supabaseAdmin = resolveSnapshotSupabase();
  if (!supabaseAdmin) return null;

  const mdColumn = format === 'full' ? 'natal_md_full_gz' : 'natal_md_micro';
  try {
    const { data, error } = await supabaseAdmin
      .from('profile_analytical_snapshots')
      .select(
        `profile_id, user_id, natal_cache_identity_hash, engine_bundle_version, bridge_status, dataset_provenance_json, ${mdColumn}, updated_at`
      )
      .eq('profile_id', profileId)
      .eq('user_id', userId)
      .eq('engine_bundle_version', CHART_INTELLIGENCE_BUNDLE_VERSION)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      if (!isMissingColumnError(error) && !isMissingTableError(error)) {
        logger.warn(`[intelligence] Failed loading ${mdColumn}`, {
          profileId,
          code: error.code,
        });
      }
      return null;
    }
    if (!data) return null;

    const row = data as unknown as Record<string, unknown>;
    const provCheck = isProvenanceFresh(row.dataset_provenance_json, freshnessExpectation);
    if (!provCheck.fresh) return null;

    const markdown =
      format === 'full'
        ? await decompressJsonFromStorage<string>(row.natal_md_full_gz)
        : typeof row.natal_md_micro === 'string'
          ? row.natal_md_micro
          : null;
    if (typeof markdown !== 'string' || markdown.length === 0) {
      return null;
    }

    return {
      format,
      markdown,
      header: {
        profileId: String(row.profile_id),
        userId: String(row.user_id),
        natalCacheIdentityHash: String(row.natal_cache_identity_hash),
        engineBundleVersion: String(row.engine_bundle_version),
        birthInputRevision: provCheck.savedBirthInputRevision ?? expected.birthInputRevision,
        chartInputRevision: provCheck.savedChartInputRevision ?? expected.chartInputRevision,
        bridgeStatus: String(row.bridge_status || 'bridged'),
        bridgeReport: provCheck.bridgeReport,
        profileUpdatedAt: provCheck.savedUpdatedAt || expected.profileUpdatedAt,
        updatedAtUtc: String(row.updated_at || new Date().toISOString()),
      },
      cacheTier: 'supabase_hit',
    };
  } catch (err) {
    logger.warn(`[intelligence] Unexpected ${mdColumn} fetch error`, { profileId, error: err });
    return null;
  }
}

export interface SelectiveTemporalMarkdownResult {
  targetDateIso: string;
  houseFrame: ChartIntelligenceHouseFrame;
  markdown: string;
  source: 'temporal_md_full_gz' | 'rendered_from_temporal_dedup' | 'regenerated_from_core';
  temporalDedup: TemporalDedupDocument | null;
  cacheTier: SnapshotCacheTier;
}

export interface SelectiveDomainMarkdownResult {
  domain: HybridMdDomainId;
  markdown: string;
  natalMarkdown?: string;
  temporalMarkdown?: string | null;
  includesTemporal: boolean;
  temporalSource?: SelectiveTemporalMarkdownResult['source'] | null;
  temporalRegenerated?: boolean;
  temporalUnavailableReason?: string | null;
  temporalDedup?: TemporalDedupDocument | null;
  header: SnapshotMetaHeader;
  cacheTier: SnapshotCacheTier;
}

export interface ConsultationMarkdownBundleResult {
  mode: MarkdownRenderMode;
  domain: HybridMdDomainId | null;
  natalMarkdown: string;
  temporalMarkdown: string | null;
  combinedMarkdown: string;
  includesTemporal: boolean;
  temporalSource?: SelectiveTemporalMarkdownResult['source'] | null;
  temporalRegenerated?: boolean;
  temporalUnavailableReason?: string | null;
  temporalDedup?: TemporalDedupDocument | null;
  temporalTransitVariantKey?: string | null;
  header: SnapshotMetaHeader;
  cacheTier: SnapshotCacheTier;
}

export const TEMPORAL_MD_ASTRO_EPOCH = 'v3';

function isProviderV2VariantKey(key: string): boolean {
  return key.startsWith(`daily_provider_${TEMPORAL_MD_ASTRO_EPOCH}:`);
}

function isCurrentTemporalV2VariantKey(key: string): boolean {
  return isProviderV2VariantKey(key) || key === `deterministic_local_${TEMPORAL_MD_ASTRO_EPOCH}`;
}

/**
 * Selectively loads the active target-date Temporal Hybrid `.md` section from
 * `profile_temporal_snapshots` (`temporal_md_full_gz` or rendered on demand from
 * `temporal_dedup_gz`). Never uses `select('*')`. Fails soft to `null` when
 * Migration 044 columns are absent or null.
 */
export async function loadTemporalMarkdownSelectively(params: {
  profileId: string;
  userId: string;
  freshnessExpectation: SnapshotFreshnessExpectation;
  natalCacheIdentityHash?: string | null;
  targetDateIso: string;
  houseFrame?: ChartIntelligenceHouseFrame;
  transitVariantKey?: string;
  mode?: MarkdownRenderMode;
  domain?: HybridMdDomainId;
  profileLabel?: string;
  requireCurrentAstroEpoch?: boolean;
  preferProviderVariant?: boolean;
}): Promise<SelectiveTemporalMarkdownResult | null> {
  const houseFrame: ChartIntelligenceHouseFrame = params.houseFrame || 'whole_sign';
  const mode: MarkdownRenderMode = params.mode || 'micro';
  try {
    const row = await loadTemporalSnapshotColumns({
      profileId: params.profileId,
      userId: params.userId,
      profileUpdatedAt: params.freshnessExpectation,
      natalCacheIdentityHash: params.natalCacheIdentityHash || undefined,
      targetDateIso: params.targetDateIso,
      houseFrame,
      transitVariantKey: params.transitVariantKey,
      selectTemporalMdFull: mode === 'full',
      selectTemporalDedup: true,
    });
    if (!row || row.targetDateIso !== params.targetDateIso) return null;
    if (params.requireCurrentAstroEpoch && !isCurrentTemporalV2VariantKey(row.transitVariantKey)) {
      return null;
    }
    if (params.preferProviderVariant && !isProviderV2VariantKey(row.transitVariantKey)) {
      return null;
    }

    const dedupTargetDate = row.temporalDedup?.epistemicAndNatalReference?.targetDateIso;
    const hasMatchingTemporalDedup = Boolean(
      row.temporalDedup &&
        row.temporalDedup.epistemicAndNatalReference?.schemaVersion ===
          'full_temporal_intelligence.v1' &&
        (!dedupTargetDate || dedupTargetDate === params.targetDateIso)
    );

    if (mode === 'full' && typeof row.temporalMdFull === 'string' && row.temporalMdFull.length > 0) {
      return {
        targetDateIso: row.targetDateIso,
        houseFrame: row.houseFrame,
        markdown: row.temporalMdFull,
        source: 'temporal_md_full_gz',
        temporalDedup: hasMatchingTemporalDedup ? (row.temporalDedup ?? null) : null,
        cacheTier: 'supabase_hit',
      };
    }

    if (hasMatchingTemporalDedup && row.temporalDedup) {
      const rendered = renderTemporalHybridMarkdown(row.temporalDedup, {
        mode: mode === 'domain' && params.domain ? 'domain' : mode === 'full' ? 'full' : 'micro',
        domain: mode === 'domain' ? params.domain : undefined,
        profileLabel: params.profileLabel,
      });
      if (rendered.markdown.length > 0) {
        return {
          targetDateIso: row.targetDateIso,
          houseFrame: row.houseFrame,
          markdown: rendered.markdown,
          source: 'rendered_from_temporal_dedup',
          temporalDedup: row.temporalDedup,
          cacheTier: 'supabase_hit',
        };
      }
    }

    if (typeof row.temporalMdFull === 'string' && row.temporalMdFull.length > 0) {
      return {
        targetDateIso: row.targetDateIso,
        houseFrame: row.houseFrame,
        markdown: row.temporalMdFull,
        source: 'temporal_md_full_gz',
        temporalDedup: hasMatchingTemporalDedup ? (row.temporalDedup ?? null) : null,
        cacheTier: 'supabase_hit',
      };
    }

    return null;
  } catch (err) {
    logger.warn('[intelligence] Non-fatal temporal markdown fetch error', {
      profileId: params.profileId,
      error: err,
    });
    return null;
  }
}

/**
 * Rebuilds the target-date Temporal Dedup Form A and standalone Temporal Hybrid
 * `.md` sheet strictly from the existing persisted `natal_temporal_core_json`
 * (zero Natal recomputation, zero external API calls) and persists both columns
 * to `profile_temporal_snapshots` so subsequent turns on the same date hit cache.
 */
export async function regenerateAndPersistTemporalMarkdown(params: {
  profileId: string;
  userId: string;
  freshnessExpectation: SnapshotFreshnessExpectation;
  natalCacheIdentityHash?: string | null;
  targetDateIso: string;
  houseFrame?: ChartIntelligenceHouseFrame;
  mode?: MarkdownRenderMode;
  domain?: HybridMdDomainId;
  profileLabel?: string;
  suppliedDailyPlanets?: readonly PlanetPosition[] | null;
  suppliedTransitDateIso?: string | null;
  suppliedProviderSource?: string | null;
  suppliedTransitSource?: 'provider_api' | 'deterministic_fallback' | null;
  suppliedReferenceUtcIso?: string | null;
}): Promise<SelectiveTemporalMarkdownResult | null> {
  const houseFrame: ChartIntelligenceHouseFrame = params.houseFrame || 'whole_sign';
  const mode: MarkdownRenderMode = params.mode || 'micro';
  try {
    const coreRes = await loadNatalTemporalCoreSelectively(
      params.profileId,
      params.userId,
      params.freshnessExpectation
    );
    if (!coreRes?.core) return null;

    if (
      params.natalCacheIdentityHash &&
      coreRes.core.natalCacheIdentityHash !== params.natalCacheIdentityHash
    ) {
      return null;
    }

    const useSuppliedPlanets = Boolean(
      params.suppliedDailyPlanets &&
        params.suppliedDailyPlanets.length > 0 &&
        params.suppliedTransitDateIso === params.targetDateIso
    );
    const isSuppliedProviderApi =
      useSuppliedPlanets && params.suppliedTransitSource === 'provider_api';
    const transitPlanets = useSuppliedPlanets ? params.suppliedDailyPlanets! : undefined;
    const transitSnapshot = buildDeterministicTransitSnapshotForDate(
      params.targetDateIso,
      transitPlanets
    );
    const variantKey = isSuppliedProviderApi
      ? `daily_provider_${TEMPORAL_MD_ASTRO_EPOCH}:${params.targetDateIso}`
      : `deterministic_local_${TEMPORAL_MD_ASTRO_EPOCH}`;
    const providerSource = useSuppliedPlanets
      ? params.suppliedProviderSource ||
        (isSuppliedProviderApi
          ? `daily_transits_${params.targetDateIso}`
          : 'deterministic_ephemeris_fallback')
      : 'local_deterministic_ephemeris_fallback';

    const engine = runTemporalStageFromCore(coreRes.core, {
      targetDateIso: params.targetDateIso,
      transitSnapshot,
      suppliedDailyPlanets: transitPlanets ?? null,
      suppliedProviderSource: providerSource,
      suppliedTransitSource: useSuppliedPlanets
        ? params.suppliedTransitSource ?? 'deterministic_fallback'
        : 'deterministic_fallback',
      suppliedReferenceUtcIso: useSuppliedPlanets
        ? params.suppliedReferenceUtcIso ?? null
        : `${params.targetDateIso}T12:00:00.000Z`,
    });
    const temporalDedup = buildTemporalDedupDocument(engine);
    const fullRendered = renderTemporalHybridMarkdown(temporalDedup, {
      mode: 'full',
      profileLabel: params.profileLabel,
    });
    const requestedRendered =
      mode === 'full'
        ? fullRendered
        : renderTemporalHybridMarkdown(temporalDedup, {
            mode: mode === 'domain' && params.domain ? 'domain' : 'micro',
            domain: mode === 'domain' ? params.domain : undefined,
            profileLabel: params.profileLabel,
          });

    if (!requestedRendered.markdown.length) return null;

    await upsertTemporalSnapshotToSupabase({
      profileId: params.profileId,
      userId: params.userId,
      natalCacheIdentityHash: engine.natalCacheIdentityHash,
      targetDateIso: params.targetDateIso,
      houseFrame,
      transitVariantKey: variantKey,
      temporalDedup,
      temporalMdFull: fullRendered.markdown,
    }).catch(() => {});

    return {
      targetDateIso: params.targetDateIso,
      houseFrame,
      markdown: requestedRendered.markdown,
      source: 'regenerated_from_core',
      temporalDedup,
      cacheTier: coreRes.cacheTier,
    };
  } catch (err) {
    logger.warn('[intelligence] Non-fatal temporal markdown regeneration error', {
      profileId: params.profileId,
      targetDateIso: params.targetDateIso,
      error: err,
    });
    return null;
  }
}

/**
 * Selectively loads `natal_dedup_gz` (plus optional `temporal_dedup_gz` for
 * `targetDateIso`) and renders a targeted Domain Slice Hybrid `.md` sheet
 * containing K08 + K10 + T06–T08 for `domain`. Never uses `select('*')`.
 */
export async function loadDomainMarkdownSelectively(params: {
  profileId: string;
  userId: string;
  freshnessExpectation: SnapshotFreshnessExpectation;
  domain: HybridMdDomainId;
  targetDateIso?: string | null;
  houseFrame?: ChartIntelligenceHouseFrame;
  includeTemporal?: boolean;
  transitVariantKey?: string;
  profileLabel?: string;
  regenerateTemporalIfMissing?: boolean;
  suppliedDailyPlanets?: readonly PlanetPosition[] | null;
  suppliedTransitDateIso?: string | null;
  suppliedProviderSource?: string | null;
  suppliedTransitSource?: 'provider_api' | 'deterministic_fallback' | null;
  suppliedReferenceUtcIso?: string | null;
}): Promise<SelectiveDomainMarkdownResult | null> {
  if (!isHybridMdDomainId(params.domain)) {
    return null;
  }
  const dedupRes = await loadNatalDedupSelectively(
    params.profileId,
    params.userId,
    params.freshnessExpectation
  );
  if (!dedupRes?.dedup) {
    return null;
  }

  let temporalDedup: TemporalDedupDocument | null = null;
  let temporalMarkdown: string | null = null;
  let temporalSource: SelectiveTemporalMarkdownResult['source'] | null = null;
  let temporalRegenerated = false;
  let temporalUnavailableReason: string | null = null;

  const temporalRequested = params.includeTemporal !== false;
  if (temporalRequested && !params.targetDateIso) {
    temporalUnavailableReason = 'missing_target_date';
  } else if (temporalRequested && params.targetDateIso) {
    try {
      const tRow = await loadTemporalSnapshotColumns({
        profileId: params.profileId,
        userId: params.userId,
        profileUpdatedAt: params.freshnessExpectation,
        natalCacheIdentityHash: dedupRes.header.natalCacheIdentityHash,
        targetDateIso: params.targetDateIso,
        houseFrame: params.houseFrame || 'whole_sign',
        transitVariantKey: params.transitVariantKey,
        selectTemporalDedup: true,
      });
      const candidate = tRow?.temporalDedup ?? null;
      const schemaOk =
        candidate?.epistemicAndNatalReference?.schemaVersion === 'full_temporal_intelligence.v1';
      const dateOk =
        candidate?.epistemicAndNatalReference?.targetDateIso === params.targetDateIso;
      const natalRefHash =
        candidate?.epistemicAndNatalReference?.natalReference?.natalCacheIdentityHash;
      const chartOk =
        !natalRefHash || natalRefHash === dedupRes.header.natalCacheIdentityHash;

      if (candidate && schemaOk && dateOk && chartOk) {
        temporalDedup = candidate;
        temporalSource = 'temporal_dedup_rendered';
      } else if (candidate && !schemaOk) {
        temporalUnavailableReason = 'stale_temporal_schema_version';
      } else if (candidate && !dateOk) {
        temporalUnavailableReason = 'temporal_target_date_mismatch';
      } else if (candidate && !chartOk) {
        temporalUnavailableReason = 'temporal_natal_hash_mismatch';
      } else {
        temporalUnavailableReason = 'temporal_snapshot_missing';
      }
    } catch {
      temporalDedup = null;
      temporalUnavailableReason = 'temporal_snapshot_load_error';
    }

    if (!temporalDedup && params.regenerateTemporalIfMissing) {
      const regenRes = await regenerateAndPersistTemporalMarkdown({
        profileId: params.profileId,
        userId: params.userId,
        freshnessExpectation: params.freshnessExpectation,
        natalCacheIdentityHash: dedupRes.header.natalCacheIdentityHash,
        targetDateIso: params.targetDateIso,
        houseFrame: params.houseFrame,
        mode: 'domain',
        domain: params.domain,
        profileLabel: params.profileLabel,
        suppliedDailyPlanets: params.suppliedDailyPlanets,
        suppliedTransitDateIso: params.suppliedTransitDateIso,
        suppliedProviderSource: params.suppliedProviderSource,
        suppliedTransitSource: params.suppliedTransitSource,
        suppliedReferenceUtcIso: params.suppliedReferenceUtcIso,
      });
      if (regenRes?.markdown) {
        temporalMarkdown = regenRes.markdown;
        temporalDedup = regenRes.temporalDedup ?? null;
        temporalSource = regenRes.source;
        temporalRegenerated = true;
        temporalUnavailableReason = null;
      } else {
        temporalUnavailableReason = temporalUnavailableReason
          ? `${temporalUnavailableReason}_regen_failed`
          : 'temporal_regeneration_failed';
      }
    }
  }

  try {
    // Render pure natal domain markdown (without duplicating §4 inline) plus standalone temporal markdown.
    const natalRendered = renderHybridMarkdown(dedupRes.dedup, null, {
      mode: 'domain',
      domain: params.domain,
      profileLabel: params.profileLabel,
    });
    if (!natalRendered.markdown.length) return null;

    if (!temporalMarkdown && temporalDedup) {
      const tempRendered = renderTemporalHybridMarkdown(temporalDedup, {
        mode: 'domain',
        domain: params.domain,
        profileLabel: params.profileLabel,
      });
      if (tempRendered.markdown.length) {
        temporalMarkdown = tempRendered.markdown;
      } else {
        temporalUnavailableReason = 'temporal_markdown_render_empty';
      }
    }

    const combinedMarkdown = temporalMarkdown
      ? `${natalRendered.markdown.trimEnd()}\n\n---\n\n${temporalMarkdown.trimStart()}`
      : natalRendered.markdown;

    return {
      domain: params.domain,
      markdown: combinedMarkdown,
      natalMarkdown: natalRendered.markdown,
      temporalMarkdown,
      includesTemporal: Boolean(temporalMarkdown),
      temporalSource,
      temporalRegenerated,
      temporalUnavailableReason: temporalMarkdown ? null : temporalUnavailableReason,
      temporalDedup,
      header: dedupRes.header,
      cacheTier: dedupRes.cacheTier,
    };
  } catch (err) {
    logger.warn('[intelligence] Non-fatal domain markdown render error', {
      profileId: params.profileId,
      domain: params.domain,
      error: err,
    });
    return null;
  }
}

/**
 * Unified selective loader for Chat (`micro`), Reports (`domain` | `full`), and
 * Life Portrait (`full` | `domain`) Hybrid `.md` consultation sheets.
 * Always fails soft to `null` when Migration 044 columns are null or absent.
 */
export async function loadConsultationMarkdownBundle(params: {
  profileId: string;
  userId: string;
  freshnessExpectation: SnapshotFreshnessExpectation;
  mode: MarkdownRenderMode;
  domain?: HybridMdDomainId | null;
  targetDateIso?: string | null;
  houseFrame?: ChartIntelligenceHouseFrame;
  includeTemporal?: boolean;
  transitVariantKey?: string;
  profileLabel?: string;
  regenerateTemporalIfMissing?: boolean;
  suppliedDailyPlanets?: readonly PlanetPosition[] | null;
  suppliedTransitDateIso?: string | null;
  suppliedProviderSource?: string | null;
  suppliedTransitSource?: 'provider_api' | 'deterministic_fallback' | null;
  suppliedReferenceUtcIso?: string | null;
}): Promise<ConsultationMarkdownBundleResult | null> {
  const effectiveMode: MarkdownRenderMode =
    params.mode === 'domain' && params.domain && isHybridMdDomainId(params.domain)
      ? 'domain'
      : params.mode === 'full'
        ? 'full'
        : 'micro';

  if (effectiveMode === 'domain' && params.domain) {
    const domainRes = await loadDomainMarkdownSelectively({
      profileId: params.profileId,
      userId: params.userId,
      freshnessExpectation: params.freshnessExpectation,
      domain: params.domain,
      targetDateIso: params.targetDateIso,
      houseFrame: params.houseFrame,
      includeTemporal: params.includeTemporal,
      transitVariantKey: params.transitVariantKey,
      profileLabel: params.profileLabel,
      regenerateTemporalIfMissing: params.regenerateTemporalIfMissing,
      suppliedDailyPlanets: params.suppliedDailyPlanets,
      suppliedTransitDateIso: params.suppliedTransitDateIso,
      suppliedProviderSource: params.suppliedProviderSource,
      suppliedTransitSource: params.suppliedTransitSource,
      suppliedReferenceUtcIso: params.suppliedReferenceUtcIso,
    });
    if (!domainRes) return null;
    const pureNatal = domainRes.natalMarkdown ?? domainRes.markdown;
    const separateTemporal = domainRes.temporalMarkdown ?? null;
    return {
      mode: 'domain',
      domain: domainRes.domain,
      natalMarkdown: pureNatal,
      temporalMarkdown: separateTemporal,
      combinedMarkdown: domainRes.markdown,
      includesTemporal: Boolean(separateTemporal),
      temporalSource: domainRes.temporalSource ?? null,
      temporalRegenerated: Boolean(domainRes.temporalRegenerated),
      temporalUnavailableReason: separateTemporal
        ? null
        : domainRes.temporalUnavailableReason ?? null,
      temporalDedup: domainRes.temporalDedup ?? null,
      header: domainRes.header,
      cacheTier: domainRes.cacheTier,
    };
  }

  const natalRes = await loadNatalMarkdownSelectively(
    params.profileId,
    params.userId,
    params.freshnessExpectation,
    effectiveMode === 'full' ? 'full' : 'micro'
  );
  if (!natalRes?.markdown) {
    return null;
  }

  let temporalMarkdown: string | null = null;
  let temporalSource: SelectiveTemporalMarkdownResult['source'] | null = null;
  let temporalDedup: TemporalDedupDocument | null = null;
  let temporalRegenerated = false;
  let temporalUnavailableReason: string | null = null;
  const preferProviderVariant = Boolean(
    params.suppliedTransitSource === 'provider_api' &&
      params.suppliedDailyPlanets &&
      params.suppliedDailyPlanets.length > 0 &&
      params.suppliedTransitDateIso === params.targetDateIso
  );
  if (params.includeTemporal !== false && params.targetDateIso) {
    let tempRes = await loadTemporalMarkdownSelectively({
      profileId: params.profileId,
      userId: params.userId,
      freshnessExpectation: params.freshnessExpectation,
      natalCacheIdentityHash: natalRes.header.natalCacheIdentityHash,
      targetDateIso: params.targetDateIso,
      houseFrame: params.houseFrame,
      transitVariantKey: params.transitVariantKey,
      mode: effectiveMode === 'full' ? 'full' : 'micro',
      profileLabel: params.profileLabel,
      requireCurrentAstroEpoch: Boolean(params.regenerateTemporalIfMissing && !params.transitVariantKey),
      preferProviderVariant: Boolean(
        params.regenerateTemporalIfMissing && !params.transitVariantKey && preferProviderVariant
      ),
    });
    if (!tempRes?.markdown && params.regenerateTemporalIfMissing) {
      tempRes = await regenerateAndPersistTemporalMarkdown({
        profileId: params.profileId,
        userId: params.userId,
        freshnessExpectation: params.freshnessExpectation,
        natalCacheIdentityHash: natalRes.header.natalCacheIdentityHash,
        targetDateIso: params.targetDateIso,
        houseFrame: params.houseFrame,
        mode: effectiveMode === 'full' ? 'full' : 'micro',
        profileLabel: params.profileLabel,
        suppliedDailyPlanets: params.suppliedDailyPlanets,
        suppliedTransitDateIso: params.suppliedTransitDateIso,
        suppliedProviderSource: params.suppliedProviderSource,
        suppliedTransitSource: params.suppliedTransitSource,
        suppliedReferenceUtcIso: params.suppliedReferenceUtcIso,
      });
      if (tempRes?.markdown) {
        temporalRegenerated = true;
      } else {
        temporalUnavailableReason = 'temporal_snapshot_missing_regen_failed';
      }
    } else if (!tempRes?.markdown) {
      temporalUnavailableReason = 'temporal_snapshot_missing';
    }
    temporalMarkdown = tempRes?.markdown ?? null;
    temporalSource = tempRes?.source ?? null;
    temporalDedup = tempRes?.temporalDedup ?? null;
  } else if (params.includeTemporal !== false && !params.targetDateIso) {
    temporalUnavailableReason = 'missing_target_date';
  }

  return {
    mode: effectiveMode,
    domain: null,
    natalMarkdown: natalRes.markdown,
    temporalMarkdown,
    combinedMarkdown: temporalMarkdown
      ? `${natalRes.markdown}\n\n---\n\n${temporalMarkdown}`
      : natalRes.markdown,
    includesTemporal: Boolean(temporalMarkdown),
    temporalSource,
    temporalRegenerated,
    temporalUnavailableReason: temporalMarkdown ? null : temporalUnavailableReason,
    temporalDedup,
    header: natalRes.header,
    cacheTier: natalRes.cacheTier,
  };
}

export async function loadTemporalSnapshotColumns(
  req: TemporalSnapshotColumnsRequest
): Promise<TemporalSnapshotColumnsResult | null> {
  const supabaseAdmin = resolveSnapshotSupabase();
  if (!supabaseAdmin) return null;

  let activeHash = req.natalCacheIdentityHash || '';
  if (!activeHash) {
    const header = await loadSnapshotMetaHeader(req.profileId, req.userId, req.profileUpdatedAt);
    if (!header) return null;
    activeHash = header.natalCacheIdentityHash;
  }

  const baseCols = [
    'natal_cache_identity_hash',
    'target_date_iso',
    'house_frame',
    'transit_variant_key',
    'expires_at',
    'updated_at',
  ];
  if (req.selectOverviewTiming) baseCols.push('overview_timing_json');
  if (req.selectTemporalSlice) baseCols.push('temporal_slice_json');
  if (req.selectDomainsSlice) baseCols.push('domains_slice_json');
  if (req.selectTimingRadar) baseCols.push('timing_radar_json');

  const colsWith044 = [...baseCols];
  const requested044Cols = Boolean(req.selectTemporalDedup || req.selectTemporalMdFull);
  if (req.selectTemporalDedup) colsWith044.push('temporal_dedup_gz');
  if (req.selectTemporalMdFull) colsWith044.push('temporal_md_full_gz');

  const runTemporalSelect = async (cols: string[]) => {
    const nowIso = new Date().toISOString();
    const baseQuery = supabaseAdmin
      .from('profile_temporal_snapshots')
      .select(cols.join(', '))
      .eq('profile_id', req.profileId)
      .eq('user_id', req.userId)
      .eq('natal_cache_identity_hash', activeHash)
      .eq('target_date_iso', req.targetDateIso)
      .eq('house_frame', req.houseFrame);

    const filteredQuery = req.transitVariantKey
      ? baseQuery.eq('transit_variant_key', req.transitVariantKey)
      : baseQuery;

    if (req.transitVariantKey) {
      return filteredQuery.gt('expires_at', nowIso).maybeSingle();
    }

    if (requested044Cols && cols === colsWith044) {
      return filteredQuery
        .gt('expires_at', nowIso)
        .order('updated_at', { ascending: false })
        .limit(6);
    }

    return filteredQuery
      .gt('expires_at', nowIso)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
  };

  try {
    const nowIso = new Date().toISOString();
    let res: { data: unknown; error: { code?: string; message?: string } | null } =
      await runTemporalSelect(colsWith044);

    if (res.error && requested044Cols && isMissingColumnError(res.error)) {
      logger.warn('[intelligence] Migration 044 temporal columns missing on read; falling back to base temporal columns', {
        profileId: req.profileId,
        code: res.error.code,
      });
      res = await runTemporalSelect(baseCols);
    }

    const { data, error } = res;
    if (error) {
      if (!isMissingTableError(error)) {
        logger.warn('[intelligence] Failed reading profile_temporal_snapshots', {
          profileId: req.profileId,
          code: error.code,
          message: error.message,
        });
      }
      return null;
    }
    if (!data) return null;

    let row: Record<string, unknown> | null = null;
    if (Array.isArray(data)) {
      if (data.length === 0) return null;
      const rows = data as Array<Record<string, unknown>>;
      const has044Payload = (candidate: Record<string, unknown>): boolean =>
        Boolean(
          (req.selectTemporalDedup && candidate.temporal_dedup_gz != null) ||
            (req.selectTemporalMdFull && candidate.temporal_md_full_gz != null)
        );
      // Prefer unexpired 044 rows using the current astronomical epoch (provider v2 > fallback v2 > legacy 044)
      // so a fallback or non-044 row never shadows a valid provider_api v2 snapshot.
      row =
        (requested044Cols
          ? rows.find((c) => has044Payload(c) && isProviderV2VariantKey(String(c.transit_variant_key || ''))) ??
            rows.find((c) => has044Payload(c) && isCurrentTemporalV2VariantKey(String(c.transit_variant_key || ''))) ??
            rows.find(has044Payload)
          : null) ?? rows[0];
    } else {
      row = data as Record<string, unknown>;
    }
    if (!row) return null;
    const [decodedTemporalSlice, decodedDomainsSlice, decodedTemporalDedup, decodedTemporalMdFull] =
      await Promise.all([
        req.selectTemporalSlice
          ? decompressJsonFromStorage(row.temporal_slice_json)
          : Promise.resolve(null),
        req.selectDomainsSlice
          ? decompressJsonFromStorage(row.domains_slice_json)
          : Promise.resolve(null),
        req.selectTemporalDedup && row.temporal_dedup_gz !== undefined
          ? decompressJsonFromStorage<TemporalDedupDocument>(row.temporal_dedup_gz)
          : Promise.resolve(null),
        req.selectTemporalMdFull && row.temporal_md_full_gz !== undefined
          ? decompressJsonFromStorage<string>(row.temporal_md_full_gz)
          : Promise.resolve(null),
      ]);

    const validTemporalDedup =
      decodedTemporalDedup &&
      decodedTemporalDedup.epistemicAndNatalReference?.schemaVersion === 'full_temporal_intelligence.v1'
        ? decodedTemporalDedup
        : null;
    const validTemporalMdFull =
      typeof decodedTemporalMdFull === 'string' && decodedTemporalMdFull.length > 0
        ? decodedTemporalMdFull
        : null;

    return {
      natalCacheIdentityHash: String(row.natal_cache_identity_hash),
      targetDateIso: String(row.target_date_iso),
      houseFrame: String(row.house_frame) as ChartIntelligenceHouseFrame,
      transitVariantKey: String(row.transit_variant_key),
      expiresAtUtc: String(row.expires_at),
      updatedAtUtc: String(row.updated_at || nowIso),
      ...(req.selectOverviewTiming
        ? { overviewTiming: (row.overview_timing_json as OverviewTimingOverlay | null) ?? null }
        : {}),
      ...(req.selectTemporalSlice
        ? { temporalSlice: toSerializedSlice(decodedTemporalSlice) }
        : {}),
      ...(req.selectDomainsSlice
        ? { domainsSlice: toSerializedSlice(decodedDomainsSlice) }
        : {}),
      ...(req.selectTimingRadar
        ? { timingRadar: (row.timing_radar_json as Record<string, unknown> | null) ?? null }
        : {}),
      ...(req.selectTemporalDedup ? { temporalDedup: validTemporalDedup } : {}),
      ...(req.selectTemporalMdFull ? { temporalMdFull: validTemporalMdFull } : {}),
    };
  } catch (err) {
    logger.warn('[intelligence] Unexpected temporal snapshot lookup failure', {
      profileId: req.profileId,
      error: err,
    });
    return null;
  }
}

export function computeTemporalSnapshotExpiresAtIso(targetDateIso: string, nowMs = Date.now()): string {
  const todayIso = new Date(nowMs).toISOString().slice(0, 10);
  const ttlMs = targetDateIso === todayIso ? TEMPORAL_TODAY_TTL_MS : TEMPORAL_OTHER_DAY_TTL_MS;
  return new Date(nowMs + ttlMs).toISOString();
}

async function maybeCleanupExpiredTemporalSnapshots(nowMs: number): Promise<void> {
  if (nowMs - lastExpiredCleanupAtMs < EXPIRED_CLEANUP_INTERVAL_MS) return;
  lastExpiredCleanupAtMs = nowMs;

  const supabaseAdmin = resolveSnapshotSupabase();
  if (!supabaseAdmin) return;

  try {
    const nowIso = new Date(nowMs).toISOString();
    const { data, error } = await supabaseAdmin
      .from('profile_temporal_snapshots')
      .select('id')
      .lt('expires_at', nowIso)
      .limit(EXPIRED_CLEANUP_BATCH_LIMIT);

    if (error || !data || data.length === 0) return;
    const ids = (data as Array<{ id: string }>).map((r) => r.id).filter(Boolean);
    if (ids.length === 0) return;

    await supabaseAdmin
      .from('profile_temporal_snapshots')
      .delete()
      .in('id', ids);
  } catch {
    // Non-fatal best-effort opportunistic TTL sweep
  }
}

export async function upsertTemporalSnapshotToSupabase(params: {
  profileId: string;
  userId: string;
  natalCacheIdentityHash: string;
  targetDateIso: string;
  houseFrame: ChartIntelligenceHouseFrame;
  transitVariantKey: string;
  temporalSlice?: ProjectedSliceSerialized | null;
  domainsSlice?: ProjectedSliceSerialized | null;
  overviewTiming?: OverviewTimingOverlay | null;
  timingRadar?: Record<string, unknown> | null;
  temporalDedup?: TemporalDedupDocument | null;
  temporalMdFull?: string | null;
}): Promise<void> {
  const supabaseAdmin = resolveSnapshotSupabase();
  if (!supabaseAdmin) return;

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const expiresAtIso = computeTemporalSnapshotExpiresAtIso(params.targetDateIso, nowMs);

  const basePayload: Record<string, unknown> = {
    profile_id: params.profileId,
    user_id: params.userId,
    natal_cache_identity_hash: params.natalCacheIdentityHash,
    target_date_iso: params.targetDateIso,
    house_frame: params.houseFrame,
    transit_variant_key: params.transitVariantKey,
    expires_at: expiresAtIso,
    updated_at: nowIso,
  };
  if (params.temporalSlice !== undefined) {
    basePayload.temporal_slice_json = params.temporalSlice
      ? await compressJsonForStorage(params.temporalSlice)
      : null;
  }
  if (params.domainsSlice !== undefined) {
    basePayload.domains_slice_json = params.domainsSlice
      ? await compressJsonForStorage(params.domainsSlice)
      : null;
  }
  if (params.overviewTiming !== undefined) {
    basePayload.overview_timing_json = params.overviewTiming;
  }
  if (params.timingRadar !== undefined) {
    basePayload.timing_radar_json = params.timingRadar;
  }

  const has044TemporalFields =
    params.temporalDedup !== undefined || params.temporalMdFull !== undefined;
  const fullPayload: Record<string, unknown> = { ...basePayload };
  if (params.temporalDedup !== undefined) {
    fullPayload.temporal_dedup_gz = params.temporalDedup
      ? await compressJsonForStorage(params.temporalDedup)
      : null;
  }
  if (params.temporalMdFull !== undefined) {
    fullPayload.temporal_md_full_gz = params.temporalMdFull
      ? await compressJsonForStorage(params.temporalMdFull)
      : null;
  }

  try {
    let { error } = await supabaseAdmin
      .from('profile_temporal_snapshots')
      .upsert(fullPayload, {
        onConflict:
          'profile_id,natal_cache_identity_hash,target_date_iso,house_frame,transit_variant_key',
      });

    if (error && has044TemporalFields && isMissingColumnError(error)) {
      logger.warn(
        '[intelligence] Migration 044 temporal columns missing on upsert; falling back to base temporal columns',
        {
          profileId: params.profileId,
          code: error.code,
        }
      );
      const retry = await supabaseAdmin
        .from('profile_temporal_snapshots')
        .upsert(basePayload, {
          onConflict:
            'profile_id,natal_cache_identity_hash,target_date_iso,house_frame,transit_variant_key',
        });
      error = retry.error;
    }

    if (error && !isMissingTableError(error)) {
      logger.warn('[intelligence] Failed upserting profile_temporal_snapshots', {
        profileId: params.profileId,
        code: error.code,
        message: error.message,
      });
    }

    await maybeCleanupExpiredTemporalSnapshots(nowMs);
  } catch (err) {
    logger.warn('[intelligence] Non-fatal temporal snapshot upsert error', {
      profileId: params.profileId,
      error: err,
    });
  }
}

export function extractFrameOverviewFromOverviewTiming(
  overviewData: Record<string, unknown>,
  timingOverlay: OverviewTimingOverlay | null | undefined
): Record<string, unknown> {
  if (!timingOverlay) return overviewData;
  return {
    ...overviewData,
    temporalFingerprints: timingOverlay.temporalFingerprints,
    activeDashaStack: timingOverlay.activeDashaStack,
    activeIntervals: timingOverlay.activeIntervals,
    domainPulse: timingOverlay.domainPulse,
  };
}

/**
 * Enqueues (or resets to `pending` on explicit refresh) a profile inside
 * `public.profile_preparation_queue` using `service_role` Supabase admin client.
 * Non-fatal when Migration 030 is not yet applied (`42P01`).
 */
export async function enqueueProfilePreparationJob(params: {
  profileId: string;
  userId: string;
  profileUpdatedAt?: string | null;
  bundleVersion?: string;
  forceReset?: boolean;
  reason?: PrepQueueWakeupReason;
}): Promise<boolean> {
  const supabaseAdmin = resolveSnapshotSupabase();
  if (!supabaseAdmin) return false;

  const nowIso = new Date().toISOString();
  const bundleVersion = params.bundleVersion || CHART_INTELLIGENCE_BUNDLE_VERSION;
  const wakeupReason: PrepQueueWakeupReason =
    params.reason || (params.forceReset ? 'explicit_refresh' : 'snapshot_pending_miss');
  const profileUpdatedAt =
    params.profileUpdatedAt && params.profileUpdatedAt.trim()
      ? params.profileUpdatedAt.trim()
      : nowIso;

  try {
    if (!params.forceReset) {
      const { data: existing, error: selErr } = await supabaseAdmin
        .from('profile_preparation_queue')
        .select('id, status, profile_updated_at')
        .eq('profile_id', params.profileId)
        .eq('engine_bundle_version', bundleVersion)
        .maybeSingle();

      if (selErr) {
        if (!isMissingTableError(selErr)) {
          logger.warn('[intelligence] Preparation queue lookup warning', {
            profileId: params.profileId,
            code: selErr.code,
          });
        }
        return false;
      }

      if (existing) {
        const row = existing as { status?: string; profile_updated_at?: string | null };
        const sameVersion = areTimestampsEquivalent(
          String(row.profile_updated_at || ''),
          profileUpdatedAt
        );
        if (sameVersion && row.status === 'processing') {
          return true;
        }
        if (sameVersion && row.status === 'pending') {
          // Ensure a missed wake-up signal can still nudge the queue (protected by isolate cooldown)
          dispatchPreparationQueueWakeupNonBlocking({
            profileId: params.profileId,
            bundleVersion,
            reason: wakeupReason,
          });
          return true;
        }
      }
    }

    const { error } = await supabaseAdmin.from('profile_preparation_queue').upsert(
      {
        profile_id: params.profileId,
        user_id: params.userId,
        profile_updated_at: profileUpdatedAt,
        engine_bundle_version: bundleVersion,
        status: 'pending',
        attempts: 0,
        locked_at: null,
        locked_by: null,
        error_message: null,
        next_retry_at: nowIso,
        updated_at: nowIso,
      },
      { onConflict: 'profile_id,engine_bundle_version' }
    );

    if (error) {
      if (!isMissingTableError(error)) {
        logger.warn('[intelligence] Failed enqueueing profile preparation job', {
          profileId: params.profileId,
          code: error.code,
          message: error.message,
        });
      }
      return false;
    }

    dispatchPreparationQueueWakeupNonBlocking({
      profileId: params.profileId,
      bundleVersion,
      reason: wakeupReason,
      forceReset: Boolean(params.forceReset),
    });

    return true;
  } catch (err) {
    logger.warn('[intelligence] Non-fatal preparation enqueue error', {
      profileId: params.profileId,
      error: err,
    });
    return false;
  }
}
