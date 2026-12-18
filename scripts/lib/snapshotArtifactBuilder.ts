/**
 * Pure Web-Standard Snapshot Artifact Builder (`scripts/lib/snapshotArtifactBuilder.ts`)
 *
 * Shared reusable boundary imported by `scripts/backfillSnapshots.ts`,
 * `scripts/runPreparationWorker.ts`, `server/services/preparationJobProcessor.ts`,
 * and `worker.prep.ts`.
 *
 * ZERO `node:*` imports and ZERO top-level execution side effects on import.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { enrichCompiledChart, type CompiledChartData } from '../../server/services/chartEnrichment';
import {
  buildNatalTruthDossierLayerA,
  buildWesternTruthDossier,
  CURRENT_NATAL_DOSSIER_VERSION,
} from '../../server/services/natalDossierDeterministic';
import type { LifeContextData } from '../../server/services/lifeContextGuard';
import type { LayerARawProviderRecord } from '../../server/services/v2Engine/types';
import {
  buildAllNatalSlicesMap,
  buildDeterministicTransitSnapshotForDate,
  buildLineageIndex,
  buildMultiFrameSlicesMap,
  buildNatalDedupDocument,
  buildTemporalDedupDocument,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  compressJsonForStorage,
  extractNatalTemporalCore,
  projectChartIntelligenceSlice,
  projectOverviewTimingOverlay,
  renderHybridMarkdown,
  renderTemporalHybridMarkdown,
  resolveProfileAnalyticalUpdatedAt,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type CompressedJsonEnvelope,
  type SavedProfileBridgeInput,
} from '../../server/services/chartIntelligence';
import { projectTimingRadarFromEngine } from '../../server/services/timingRadarProjection';

const TEMPORAL_TODAY_TTL_MS = 12 * 60 * 60 * 1000;
const TEMPORAL_OTHER_DAY_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function computeTemporalSnapshotExpiresAtIso(targetDateIso: string, nowMs = Date.now()): string {
  const todayIso = new Date(nowMs).toISOString().slice(0, 10);
  const ttlMs = targetDateIso === todayIso ? TEMPORAL_TODAY_TTL_MS : TEMPORAL_OTHER_DAY_TTL_MS;
  return new Date(nowMs + ttlMs).toISOString();
}

export interface BackfillProfileRow {
  id: string;
  user_id: string;
  name: string;
  short_name: string | null;
  is_default: boolean | null;
  birth_date: string;
  birth_time: string;
  birth_city: string;
  birth_state: string | null;
  birth_country: string;
  latitude: number | string;
  longitude: number | string;
  timezone_offset: number | string;
  is_activated: boolean | null;
  updated_at: string | null;
  analytical_updated_at?: string | null;
  chart_json: CompiledChartData | null;
  life_context_json?: LifeContextData | null;
  natal_truth_dossier_json?: Record<string, unknown> | null;
  natal_dossier_version?: number | null;
  canonical_layer_a_json?: LayerARawProviderRecord | Record<string, unknown> | null;
}

export interface BuiltSnapshotArtifacts {
  needsChartEnrich: boolean;
  needsDossier: boolean;
  enrichedChart: CompiledChartData;
  enrichedChartTextContext: string;
  compiledDossier: Record<string, unknown> | null;
  effectiveUpdatedAt: string;
  snapshotPayload: {
    profile_id: string;
    user_id: string;
    natal_cache_identity_hash: string;
    engine_bundle_version: string;
    bridge_status: string;
    dataset_provenance_json: {
      profileUpdatedAt: string;
      birthInputRevision?: string | null;
      chartInputRevision?: string | null;
      bridgeReport: unknown;
      [key: string]: unknown;
    };
    summary_projection_json: Record<string, unknown>;
    slices_json: Record<string, CompressedJsonEnvelope>;
    frame_slices_json: Record<string, Record<string, CompressedJsonEnvelope>>;
    natal_temporal_core_json: CompressedJsonEnvelope;
    lineage_index_json: CompressedJsonEnvelope;
    natal_dedup_gz?: CompressedJsonEnvelope;
    natal_md_full_gz?: CompressedJsonEnvelope;
    natal_md_micro?: string;
    updated_at: string;
  };
  temporalSnapshotPayload: {
    profile_id: string;
    user_id: string;
    natal_cache_identity_hash: string;
    target_date_iso: string;
    house_frame: 'whole_sign';
    transit_variant_key: string;
    temporal_slice_json: CompressedJsonEnvelope;
    domains_slice_json: CompressedJsonEnvelope;
    overview_timing_json: Record<string, unknown>;
    timing_radar_json: Record<string, unknown>;
    temporal_dedup_gz?: CompressedJsonEnvelope;
    temporal_md_full_gz?: CompressedJsonEnvelope;
    expires_at: string;
    updated_at: string;
  };
}

export const PROFILE_PREPARATION_COLUMNS_LEGACY = [
  'id',
  'user_id',
  'name',
  'short_name',
  'is_default',
  'birth_date',
  'birth_time',
  'birth_city',
  'birth_state',
  'birth_country',
  'latitude',
  'longitude',
  'timezone_offset',
  'is_activated',
  'updated_at',
  'chart_json',
  'life_context_json',
  'natal_truth_dossier_json',
  'natal_dossier_version',
].join(', ');

export const PROFILE_PREPARATION_COLUMNS_WITH_ANALYTICAL_TS = `${PROFILE_PREPARATION_COLUMNS_LEGACY}, analytical_updated_at`;
export const PROFILE_PREPARATION_COLUMNS_WITH_CANONICAL_ONLY = `${PROFILE_PREPARATION_COLUMNS_LEGACY}, canonical_layer_a_json`;
export const PROFILE_PREPARATION_COLUMNS = `${PROFILE_PREPARATION_COLUMNS_LEGACY}, analytical_updated_at, canonical_layer_a_json`;

/**
 * Compares two Postgres/ISO timestamp strings by exact text or parsed UTC instant,
 * avoiding false staleness mismatches between `+00:00` and `.000Z` formatting.
 */
export function timestampsEqual(
  a: string | null | undefined,
  b: string | null | undefined
): boolean {
  const normA = String(a ?? '').trim();
  const normB = String(b ?? '').trim();
  if (normA === normB) return true;
  if (!normA || !normB) return false;
  const msA = Date.parse(normA);
  const msB = Date.parse(normB);
  return Number.isFinite(msA) && Number.isFinite(msB) && msA === msB;
}

export async function buildSnapshotArtifactsForProfile(
  row: BackfillProfileRow,
  todayIso: string
): Promise<BuiltSnapshotArtifacts> {
  if (!row.chart_json || !Array.isArray(row.chart_json.planets) || row.chart_json.planets.length === 0) {
    throw new Error(`Profile ${row.id} is missing valid chart_json.planets`);
  }

  const enriched = enrichCompiledChart(row.chart_json);
  const existingDossier =
    row.natal_truth_dossier_json &&
    typeof row.natal_truth_dossier_json === 'object' &&
    !Array.isArray(row.natal_truth_dossier_json)
      ? row.natal_truth_dossier_json
      : null;

  const needsDossier =
    !existingDossier ||
    !existingDossier.layer_a ||
    !existingDossier.western_dossier ||
    Number(row.natal_dossier_version || 0) < CURRENT_NATAL_DOSSIER_VERSION;

  let compiledDossier: Record<string, unknown> | null = null;
  if (needsDossier) {
    const lifeCtx = (row.life_context_json ?? undefined) as LifeContextData | undefined;
    const layerA = buildNatalTruthDossierLayerA(enriched.chartJson, lifeCtx);
    const westernDossier = buildWesternTruthDossier(enriched.chartJson, lifeCtx);
    compiledDossier = {
      version: CURRENT_NATAL_DOSSIER_VERSION,
      generated_at: new Date().toISOString(),
      layer_a: layerA,
      layer_b: existingDossier?.layer_b ?? null,
      western_dossier: westernDossier,
    };
  }

  const willRepairProfile = enriched.wasEnriched || needsDossier;
  const nowIso = new Date().toISOString();
  const effectiveUpdatedAt = willRepairProfile
    ? nowIso
    : resolveProfileAnalyticalUpdatedAt(row) || nowIso;

  const bridgeInput: SavedProfileBridgeInput = {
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
    updated_at: String(row.updated_at || effectiveUpdatedAt),
    analytical_updated_at: effectiveUpdatedAt,
    chart_json: enriched.chartJson,
    canonical_layer_a_json: row.canonical_layer_a_json ?? null,
  };

  let natalBundle: ReturnType<typeof runChartIntelligenceNatalPipeline> | null =
    runChartIntelligenceNatalPipeline(bridgeInput);
  const birthInputRevision = natalBundle.birthInputRevision;
  const chartInputRevision = natalBundle.chartInputRevision;

  // Build & compress Natal Dedup Form A + Hybrid Markdown sheets immediately and release
  // temporary structures before advancing into temporal/slice projections to minimize peak heap.
  let natalDedup: ReturnType<typeof buildNatalDedupDocument> | null =
    buildNatalDedupDocument(natalBundle);
  const compressedNatalDedup = await compressJsonForStorage(natalDedup);
  const natalMdMicro = renderHybridMarkdown(natalDedup, null, { mode: 'micro' }).markdown;
  let natalMdFull: string | null = renderHybridMarkdown(natalDedup, null, { mode: 'full' }).markdown;
  natalDedup = null;
  const compressedNatalMdFull = await compressJsonForStorage(natalMdFull);
  natalMdFull = null;

  let natalTemporalCore: ReturnType<typeof extractNatalTemporalCore> | null =
    extractNatalTemporalCore(natalBundle);
  const compressedTemporalCore = await compressJsonForStorage(natalTemporalCore);
  natalTemporalCore = null;

  let transitSnapshot: ReturnType<typeof buildDeterministicTransitSnapshotForDate> | null =
    buildDeterministicTransitSnapshotForDate(todayIso);
  let engine: ReturnType<typeof runChartIntelligenceTemporalStage> | null =
    runChartIntelligenceTemporalStage(natalBundle, {
      targetDateIso: todayIso,
      transitSnapshot,
      suppliedDailyPlanets: null,
      suppliedProviderSource: null,
    });
  transitSnapshot = null;
  natalBundle = null;

  // Build & compress Temporal Dedup Form A + standalone Temporal Hybrid Markdown section immediately
  let temporalDedup: ReturnType<typeof buildTemporalDedupDocument> | null =
    buildTemporalDedupDocument(engine);
  const compressedTemporalDedup = await compressJsonForStorage(temporalDedup);
  let temporalMdFull: string | null = renderTemporalHybridMarkdown(temporalDedup, {
    mode: 'full',
  }).markdown;
  temporalDedup = null;
  const compressedTemporalMdFull = await compressJsonForStorage(temporalMdFull);
  temporalMdFull = null;

  const natalCacheIdentityHash = engine.natalCacheIdentityHash;
  const bridgeReport = engine.bridge.bridgeReport;
  const bridgeStatus = bridgeReport.bridgeStatus;

  let overviewProj: ReturnType<typeof projectChartIntelligenceSlice> | null =
    projectChartIntelligenceSlice(engine, 'overview', {
      houseFrame: 'whole_sign',
      laboratoryActive: false,
    });
  const summaryProjectionData = overviewProj.data;
  overviewProj = null;

  const overviewTiming = projectOverviewTimingOverlay(engine);
  const timingRadar = projectTimingRadarFromEngine({
    engine,
    profileName: row.name,
    transitsDate: todayIso,
  });

  let lineageIndex: Record<string, unknown> | null = buildLineageIndex(engine);
  const compressedLineageIndex = await compressJsonForStorage(lineageIndex);
  lineageIndex = null;

  let temporalProj: ReturnType<typeof projectChartIntelligenceSlice> | null =
    projectChartIntelligenceSlice(engine, 'temporal', {
      houseFrame: 'whole_sign',
      laboratoryActive: false,
    });
  const compressedTemporalSlice = await compressJsonForStorage({
    epistemic: temporalProj.epistemic,
    data: temporalProj.data,
  });
  temporalProj = null;

  let domainsProj: ReturnType<typeof projectChartIntelligenceSlice> | null =
    projectChartIntelligenceSlice(engine, 'domains', {
      houseFrame: 'whole_sign',
      laboratoryActive: false,
    });
  const compressedDomainsSlice = await compressJsonForStorage({
    epistemic: domainsProj.epistemic,
    data: domainsProj.data,
  });
  domainsProj = null;

  let natalSlicesSerializable: Record<string, Record<string, unknown>> | null = {};
  {
    let natalSlicesRaw: Record<
      string,
      { epistemic: unknown; data: Record<string, unknown> }
    > | null = buildAllNatalSlicesMap(engine);
    for (const [k, v] of Object.entries(natalSlicesRaw)) {
      natalSlicesSerializable[k] = {
        epistemic: v.epistemic,
        data: v.data,
      };
    }
    natalSlicesRaw = null;
  }

  let frameSlices: Record<string, Record<string, unknown>> | null = buildMultiFrameSlicesMap(engine);
  engine = null;

  const compressedSlices: Record<string, CompressedJsonEnvelope> = {};
  for (const key of Object.keys(natalSlicesSerializable)) {
    compressedSlices[key] = await compressJsonForStorage(natalSlicesSerializable[key]);
    delete natalSlicesSerializable[key];
  }
  natalSlicesSerializable = null;

  const compressedFrameSlices: Record<string, Record<string, CompressedJsonEnvelope>> = {};
  for (const frame of Object.keys(frameSlices)) {
    const sliceMap = frameSlices[frame] ?? {};
    const compressedFrameMap: Record<string, CompressedJsonEnvelope> = {};
    for (const sliceKey of Object.keys(sliceMap)) {
      compressedFrameMap[sliceKey] = await compressJsonForStorage(sliceMap[sliceKey]);
      delete sliceMap[sliceKey];
    }
    compressedFrameSlices[frame] = compressedFrameMap;
    delete frameSlices[frame];
  }
  frameSlices = null;

  return {
    needsChartEnrich: enriched.wasEnriched,
    needsDossier,
    enrichedChart: enriched.chartJson,
    enrichedChartTextContext: enriched.chartTextContext,
    compiledDossier,
    effectiveUpdatedAt,
    snapshotPayload: {
      profile_id: row.id,
      user_id: row.user_id,
      natal_cache_identity_hash: natalCacheIdentityHash,
      engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      bridge_status: bridgeStatus,
      dataset_provenance_json: {
        profileUpdatedAt: effectiveUpdatedAt,
        ...(birthInputRevision ? { birthInputRevision } : {}),
        ...(chartInputRevision ? { chartInputRevision } : {}),
        bridgeReport,
      },
      summary_projection_json: summaryProjectionData,
      slices_json: compressedSlices,
      frame_slices_json: compressedFrameSlices,
      natal_temporal_core_json: compressedTemporalCore,
      lineage_index_json: compressedLineageIndex,
      natal_dedup_gz: compressedNatalDedup,
      natal_md_full_gz: compressedNatalMdFull,
      natal_md_micro: natalMdMicro,
      updated_at: nowIso,
    },
    temporalSnapshotPayload: {
      profile_id: row.id,
      user_id: row.user_id,
      natal_cache_identity_hash: natalCacheIdentityHash,
      target_date_iso: todayIso,
      house_frame: 'whole_sign',
      transit_variant_key: 'deterministic_local',
      temporal_slice_json: compressedTemporalSlice,
      domains_slice_json: compressedDomainsSlice,
      overview_timing_json: overviewTiming as unknown as Record<string, unknown>,
      timing_radar_json: timingRadar as unknown as Record<string, unknown>,
      temporal_dedup_gz: compressedTemporalDedup,
      temporal_md_full_gz: compressedTemporalMdFull,
      expires_at: computeTemporalSnapshotExpiresAtIso(todayIso),
      updated_at: nowIso,
    },
  };
}

/**
 * Re-aligns the provenance timestamp stored on snapshotPayload (and re-encodes
 * `natal_temporal_core_json` only if needed) so it matches the exact persisted
 * `profiles.updated_at` returned by Postgres after a repair update.
 */
export function alignSnapshotProvenanceUpdatedAt(
  artifacts: BuiltSnapshotArtifacts,
  persistedUpdatedAt: string
): void {
  artifacts.effectiveUpdatedAt = persistedUpdatedAt;
  artifacts.snapshotPayload.dataset_provenance_json = {
    ...artifacts.snapshotPayload.dataset_provenance_json,
    profileUpdatedAt: persistedUpdatedAt,
  };
}

function isArtifactMissingColumnError(
  err: { code?: string; message?: string } | null | undefined
): boolean {
  if (!err) return false;
  return (
    err.code === '42703' ||
    err.code === 'PGRST204' ||
    /column .* does not exist/i.test(String(err.message || '')) ||
    /could not find the '.*' column/i.test(String(err.message || ''))
  );
}

/**
 * Persists natal & temporal snapshot rows with cascading Migration 044 (`42703`/`PGRST204`)
 * -> Migration 028 -> legacy Migration 025 column fallback and non-fatal handling when
 * `profile_temporal_snapshots` (`42P01`/`PGRST205`) is absent.
 */
export async function upsertSnapshotArtifactsToSupabase(
  supabase: SupabaseClient,
  artifacts: BuiltSnapshotArtifacts,
  logPrefix = '[SnapshotArtifacts]'
): Promise<void> {
  let { error: snapshotErr } = await supabase
    .from('profile_analytical_snapshots')
    .upsert(artifacts.snapshotPayload, {
      onConflict: 'profile_id,natal_cache_identity_hash,engine_bundle_version',
    });

  if (snapshotErr && isArtifactMissingColumnError(snapshotErr)) {
    const {
      natal_dedup_gz: _ndg,
      natal_md_full_gz: _nmfg,
      natal_md_micro: _nmm,
      ...payload028
    } = artifacts.snapshotPayload;
    const retry028 = await supabase.from('profile_analytical_snapshots').upsert(payload028, {
      onConflict: 'profile_id,natal_cache_identity_hash,engine_bundle_version',
    });
    snapshotErr = retry028.error;

    if (snapshotErr && isArtifactMissingColumnError(snapshotErr)) {
      const {
        frame_slices_json: _fs,
        natal_temporal_core_json: _ntc,
        ...legacyPayload
      } = payload028;
      const retry025 = await supabase.from('profile_analytical_snapshots').upsert(legacyPayload, {
        onConflict: 'profile_id,natal_cache_identity_hash,engine_bundle_version',
      });
      snapshotErr = retry025.error;
    }
  }

  if (snapshotErr) {
    throw new Error(
      `Snapshot upsert failed (${snapshotErr.code || 'unknown'}): ${snapshotErr.message}`
    );
  }

  let { error: tempErr } = await supabase
    .from('profile_temporal_snapshots')
    .upsert(artifacts.temporalSnapshotPayload, {
      onConflict:
        'profile_id,natal_cache_identity_hash,target_date_iso,house_frame,transit_variant_key',
    });

  if (tempErr && isArtifactMissingColumnError(tempErr)) {
    const {
      temporal_dedup_gz: _tdg,
      temporal_md_full_gz: _tmfg,
      ...baseTemporalPayload
    } = artifacts.temporalSnapshotPayload;
    const retryTemp = await supabase
      .from('profile_temporal_snapshots')
      .upsert(baseTemporalPayload, {
        onConflict:
          'profile_id,natal_cache_identity_hash,target_date_iso,house_frame,transit_variant_key',
      });
    tempErr = retryTemp.error;
  }

  if (tempErr && tempErr.code !== '42P01' && tempErr.code !== 'PGRST205') {
    console.warn(`${logPrefix} Non-fatal temporal snapshot upsert warning:`, {
      profileId: artifacts.snapshotPayload.profile_id,
      code: tempErr.code,
      message: tempErr.message,
    });
  }
}

export { CURRENT_NATAL_DOSSIER_VERSION };
