/**
 * Side-effect-free Snapshot Artifact Builder & CLI Helpers (`scripts/lib/snapshotArtifactBuilder.ts`)
 *
 * Shared reusable boundary imported by both `scripts/backfillSnapshots.ts` and
 * `scripts/runPreparationWorker.ts` (resolves OPS-004: prevents unintended top-level CLI
 * execution when importing snapshot-building utilities).
 *
 * ZERO top-level execution side effects on import.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { SupabaseClient } from '@supabase/supabase-js';
import { enrichCompiledChart, type CompiledChartData } from '../../server/services/chartCompiler';
import {
  buildNatalTruthDossierLayerA,
  buildWesternTruthDossier,
  CURRENT_NATAL_DOSSIER_VERSION,
} from '../../server/services/natalDossier';
import type { LifeContextData } from '../../server/services/lifeContextGuard';
import {
  buildAllNatalSlicesMap,
  buildDeterministicTransitSnapshotForDate,
  buildLineageIndex,
  buildMultiFrameSlicesMap,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  compressFrameSlicesMapForStorage,
  compressJsonForStorage,
  compressSliceMapForStorage,
  extractNatalTemporalCore,
  projectChartIntelligenceSlice,
  projectOverviewTimingOverlay,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type CompressedJsonEnvelope,
  type SavedProfileBridgeInput,
} from '../../server/services/chartIntelligence';
import { computeTemporalSnapshotExpiresAtIso } from '../../server/services/chartIntelligenceSnapshotStore';
import { projectTimingRadarFromEngine } from '../../server/services/timingRadar';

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
  chart_json: CompiledChartData | null;
  life_context_json?: LifeContextData | null;
  natal_truth_dossier_json?: Record<string, unknown> | null;
  natal_dossier_version?: number | null;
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
    expires_at: string;
    updated_at: string;
  };
}

export const PROFILE_PREPARATION_COLUMNS = [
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

/**
 * Returns true only when the module identified by `importMetaUrl` is the direct
 * CLI entrypoint executed via Node / tsx (`process.argv[1]`).
 */
export function isExecutedDirectly(
  importMetaUrl: string,
  argv: readonly string[] = process.argv
): boolean {
  const entryArg = argv[1];
  if (!entryArg) return false;
  try {
    const modulePath = fileURLToPath(importMetaUrl);
    const resolvedEntry = path.resolve(entryArg);
    if (modulePath === resolvedEntry) return true;
    const realModule = fs.existsSync(modulePath) ? fs.realpathSync(modulePath) : modulePath;
    const realEntry = fs.existsSync(resolvedEntry) ? fs.realpathSync(resolvedEntry) : resolvedEntry;
    return realModule === realEntry;
  } catch {
    return false;
  }
}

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

/**
 * Loads optional `.env.local` and `.env` files into `process.env` without overwriting
 * variables already provided by the host environment.
 */
export function loadOptionalEnvFiles(cwd: string = process.cwd()): void {
  const candidates = ['.env.local', '.env'];
  for (const relPath of candidates) {
    const absPath = path.resolve(cwd, relPath);
    if (!fs.existsSync(absPath)) continue;
    try {
      const content = fs.readFileSync(absPath, 'utf8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx <= 0) continue;
        const key = line.slice(0, eqIdx).trim();
        if (!key || Object.prototype.hasOwnProperty.call(process.env, key)) continue;
        let val = line.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        process.env[key] = val;
      }
    } catch {
      // Non-fatal: continue with existing process.env
    }
  }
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
  const effectiveUpdatedAt = willRepairProfile ? nowIso : String(row.updated_at || nowIso);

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
    updated_at: effectiveUpdatedAt,
    chart_json: enriched.chartJson,
  };

  const natalBundle = runChartIntelligenceNatalPipeline(bridgeInput);
  const transitSnapshot = buildDeterministicTransitSnapshotForDate(todayIso);
  const engine = runChartIntelligenceTemporalStage(natalBundle, {
    targetDateIso: todayIso,
    transitSnapshot,
    suppliedDailyPlanets: null,
    suppliedProviderSource: null,
  });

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

  const temporalProj = projectChartIntelligenceSlice(engine, 'temporal', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });
  const domainsProj = projectChartIntelligenceSlice(engine, 'domains', {
    houseFrame: 'whole_sign',
    laboratoryActive: false,
  });
  const overviewTiming = projectOverviewTimingOverlay(engine);
  const timingRadar = projectTimingRadarFromEngine({
    engine,
    profileName: row.name,
    transitsDate: todayIso,
  });

  const [
    compressedSlices,
    compressedFrameSlices,
    compressedTemporalCore,
    compressedLineageIndex,
    compressedTemporalSlice,
    compressedDomainsSlice,
  ] = await Promise.all([
    compressSliceMapForStorage(natalSlicesSerializable),
    compressFrameSlicesMapForStorage(frameSlices),
    compressJsonForStorage(natalTemporalCore),
    compressJsonForStorage(lineageIndex),
    compressJsonForStorage({
      epistemic: temporalProj.epistemic,
      data: temporalProj.data,
    }),
    compressJsonForStorage({
      epistemic: domainsProj.epistemic,
      data: domainsProj.data,
    }),
  ]);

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
      natal_cache_identity_hash: engine.natalCacheIdentityHash,
      engine_bundle_version: CHART_INTELLIGENCE_BUNDLE_VERSION,
      bridge_status: engine.bridge.bridgeReport.bridgeStatus,
      dataset_provenance_json: {
        profileUpdatedAt: effectiveUpdatedAt,
        ...(natalBundle.birthInputRevision ? { birthInputRevision: natalBundle.birthInputRevision } : {}),
        ...(natalBundle.chartInputRevision ? { chartInputRevision: natalBundle.chartInputRevision } : {}),
        bridgeReport: engine.bridge.bridgeReport,
      },
      summary_projection_json: overviewProjection.data,
      slices_json: compressedSlices,
      frame_slices_json: compressedFrameSlices,
      natal_temporal_core_json: compressedTemporalCore,
      lineage_index_json: compressedLineageIndex,
      updated_at: nowIso,
    },
    temporalSnapshotPayload: {
      profile_id: row.id,
      user_id: row.user_id,
      natal_cache_identity_hash: engine.natalCacheIdentityHash,
      target_date_iso: todayIso,
      house_frame: 'whole_sign',
      transit_variant_key: 'deterministic_local',
      temporal_slice_json: compressedTemporalSlice,
      domains_slice_json: compressedDomainsSlice,
      overview_timing_json: overviewTiming as unknown as Record<string, unknown>,
      timing_radar_json: timingRadar as unknown as Record<string, unknown>,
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

/**
 * Persists natal & temporal snapshot rows with legacy Migration 025 column fallback
 * (`42703`) and non-fatal handling when `profile_temporal_snapshots` (`42P01`) is absent.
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

  if (snapshotErr && snapshotErr.code === '42703') {
    const {
      frame_slices_json: _fs,
      natal_temporal_core_json: _ntc,
      ...legacyPayload
    } = artifacts.snapshotPayload;
    const retry = await supabase.from('profile_analytical_snapshots').upsert(legacyPayload, {
      onConflict: 'profile_id,natal_cache_identity_hash,engine_bundle_version',
    });
    snapshotErr = retry.error;
  }

  if (snapshotErr) {
    throw new Error(
      `Snapshot upsert failed (${snapshotErr.code || 'unknown'}): ${snapshotErr.message}`
    );
  }

  const { error: tempErr } = await supabase
    .from('profile_temporal_snapshots')
    .upsert(artifacts.temporalSnapshotPayload, {
      onConflict:
        'profile_id,natal_cache_identity_hash,target_date_iso,house_frame,transit_variant_key',
    });

  if (tempErr && tempErr.code !== '42P01') {
    console.warn(`${logPrefix} Non-fatal temporal snapshot upsert warning:`, {
      profileId: artifacts.snapshotPayload.profile_id,
      code: tempErr.code,
      message: tempErr.message,
    });
  }
}

export { CURRENT_NATAL_DOSSIER_VERSION };
