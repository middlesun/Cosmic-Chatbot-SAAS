/**
 * Idempotent CLI Backfill for Profile Repairs & Analytical Snapshots
 *
 * Pre-populates `profile_analytical_snapshots` (and deterministically repairs
 * any incomplete `chart_json` / `natal_truth_dossier_json`) at $0 Cloudflare Worker CPU.
 *
 * Usage:
 *   npx tsx scripts/backfillSnapshots.ts [--dry-run] [--profileId=<uuid>] [--limit=N] [--batchSize=N]
 */

import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { enrichCompiledChart, type CompiledChartData } from '../server/services/chartCompiler';
import {
  buildNatalTruthDossierLayerA,
  buildWesternTruthDossier,
  CURRENT_NATAL_DOSSIER_VERSION,
} from '../server/services/natalDossier';
import type { LifeContextData } from '../server/services/lifeContextGuard';
import {
  buildAllNatalSlicesMap,
  buildDeterministicTransitSnapshotForDate,
  buildLineageIndex,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  projectChartIntelligenceSlice,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type SavedProfileBridgeInput,
} from '../server/services/chartIntelligence';

interface CliOptions {
  dryRun: boolean;
  profileId: string | null;
  limit: number | null;
  batchSize: number;
}

interface BackfillProfileRow {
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

interface BackfillStats {
  dryRun: boolean;
  mode: 'supabase' | 'offline_fixture';
  processed: number;
  repaired: number;
  snapshotted: number;
  errors: number;
}

const PROFILE_BACKFILL_COLUMNS = [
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

function loadOptionalEnvFiles(): void {
  const candidates = ['.env.local', '.env'];
  for (const relPath of candidates) {
    const absPath = path.resolve(process.cwd(), relPath);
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

function parseCliArgs(argv: string[]): CliOptions {
  let dryRun = false;
  let profileId: string | null = null;
  let limit: number | null = null;
  let batchSize = 25;

  for (const arg of argv) {
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg.startsWith('--profileId=') || arg.startsWith('--profile-id=')) {
      const val = arg.split('=')[1]?.trim();
      if (val) profileId = val;
    } else if (arg.startsWith('--limit=')) {
      const num = Number(arg.split('=')[1]);
      if (Number.isFinite(num) && num > 0) limit = Math.floor(num);
    } else if (arg.startsWith('--batchSize=') || arg.startsWith('--batch-size=')) {
      const num = Number(arg.split('=')[1]);
      if (Number.isFinite(num) && num > 0) batchSize = Math.min(200, Math.floor(num));
    }
  }

  return { dryRun, profileId, limit, batchSize };
}

function buildSnapshotArtifactsForProfile(
  row: BackfillProfileRow,
  todayIso: string
): {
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
    dataset_provenance_json: Record<string, unknown>;
    summary_projection_json: Record<string, unknown>;
    slices_json: Record<string, Record<string, unknown>>;
    lineage_index_json: Record<string, unknown>;
    updated_at: string;
  };
} {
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
  const lineageIndex = buildLineageIndex(engine);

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
        bridgeReport: engine.bridge.bridgeReport,
      },
      summary_projection_json: overviewProjection.data,
      slices_json: natalSlicesSerializable,
      lineage_index_json: lineageIndex as unknown as Record<string, unknown>,
      updated_at: nowIso,
    },
  };
}

function runOfflineFixtureDryRun(todayIso: string): BackfillStats {
  const fixturePath = path.resolve(
    process.cwd(),
    'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'
  );
  if (!fs.existsSync(fixturePath)) {
    throw new Error(`Offline dry-run fixture not found at ${fixturePath}`);
  }

  const fixtureChart = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as CompiledChartData;
  const fixtureProfile: BackfillProfileRow = {
    id: '00000000-0000-4000-8000-000000000004',
    user_id: '00000000-0000-4000-8000-000000000001',
    name: fixtureChart.meta?.name || 'Chris 4',
    short_name: 'Chris4',
    is_default: true,
    birth_date: fixtureChart.meta?.birthDate || '1985-12-25',
    birth_time: fixtureChart.meta?.birthTime || '04:33:00',
    birth_city: 'Bardhaman',
    birth_state: 'West Bengal',
    birth_country: 'India',
    latitude: fixtureChart.meta?.location?.latitude ?? 23.25572,
    longitude: fixtureChart.meta?.location?.longitude ?? 87.85691,
    timezone_offset: fixtureChart.meta?.location?.timezoneOffset ?? 5.5,
    is_activated: true,
    updated_at: '2026-12-05T00:00:00.000Z',
    chart_json: fixtureChart,
    life_context_json: null,
    natal_truth_dossier_json: null,
    natal_dossier_version: 0,
  };

  const artifacts = buildSnapshotArtifactsForProfile(fixtureProfile, todayIso);
  const sliceCount = Object.keys(artifacts.snapshotPayload.slices_json).length;
  const expectedSliceCount = 12;
  if (sliceCount !== expectedSliceCount) {
    throw new Error(`Expected ${expectedSliceCount} natal slices, got ${sliceCount}`);
  }
  if (
    !artifacts.snapshotPayload.summary_projection_json ||
    Object.keys(artifacts.snapshotPayload.summary_projection_json).length === 0
  ) {
    throw new Error('Dry-run snapshot summary_projection_json is empty');
  }
  if (
    !artifacts.snapshotPayload.lineage_index_json ||
    Object.keys(artifacts.snapshotPayload.lineage_index_json).length === 0
  ) {
    throw new Error('Dry-run snapshot lineage_index_json is empty');
  }

  console.log('[backfillSnapshots] Dry-run offline fixture validation passed', {
    profileId: fixtureProfile.id,
    needsChartEnrich: artifacts.needsChartEnrich,
    needsDossier: artifacts.needsDossier,
    bundleVersion: artifacts.snapshotPayload.engine_bundle_version,
    bridgeStatus: artifacts.snapshotPayload.bridge_status,
    natalSliceCount: sliceCount,
    lineageKeyCount: Object.keys(artifacts.snapshotPayload.lineage_index_json).length,
  });

  return {
    dryRun: true,
    mode: 'offline_fixture',
    processed: 1,
    repaired: artifacts.needsChartEnrich || artifacts.needsDossier ? 1 : 0,
    snapshotted: 1,
    errors: 0,
  };
}

async function main() {
  loadOptionalEnvFiles();
  const options = parseCliArgs(process.argv.slice(2));
  const todayIso = new Date().toISOString().slice(0, 10);

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    if (options.dryRun) {
      console.warn(
        '[backfillSnapshots] SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY not configured; running --dry-run offline fixture validation.'
      );
      const stats = runOfflineFixtureDryRun(todayIso);
      console.log('[backfillSnapshots] Summary:', JSON.stringify(stats));
      return;
    }
    console.error(
      '[backfillSnapshots] Missing SUPABASE_URL (or VITE_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY.'
    );
    process.exit(1);
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const stats: BackfillStats = {
    dryRun: options.dryRun,
    mode: 'supabase',
    processed: 0,
    repaired: 0,
    snapshotted: 0,
    errors: 0,
  };

  let offset = 0;
  let reachedEnd = false;

  while (!reachedEnd) {
    const remaining = options.limit !== null ? options.limit - stats.processed : options.batchSize;
    if (remaining <= 0) break;
    const pageLimit = Math.min(options.batchSize, remaining);

    let query = supabaseAdmin
      .from('profiles')
      .select(PROFILE_BACKFILL_COLUMNS)
      .eq('is_activated', true)
      .not('chart_json', 'is', null)
      .order('updated_at', { ascending: true })
      .order('id', { ascending: true });

    if (options.profileId) {
      query = query.eq('id', options.profileId);
    } else {
      query = query.range(offset, offset + pageLimit - 1);
    }

    const { data, error } = await query;
    if (error) {
      console.error('[backfillSnapshots] Failed to fetch profile batch:', {
        code: error.code,
        message: error.message,
      });
      stats.errors += 1;
      break;
    }

    const rows = (data || []) as unknown as BackfillProfileRow[];
    if (rows.length === 0) {
      reachedEnd = true;
      break;
    }

    for (const row of rows) {
      if (options.limit !== null && stats.processed >= options.limit) {
        reachedEnd = true;
        break;
      }

      stats.processed += 1;
      try {
        const artifacts = buildSnapshotArtifactsForProfile(row, todayIso);
        const willRepair = artifacts.needsChartEnrich || artifacts.needsDossier;

        if (willRepair) {
          if (!options.dryRun) {
            const updatePatch: Record<string, unknown> = {
              updated_at: artifacts.effectiveUpdatedAt,
            };
            if (artifacts.needsChartEnrich) {
              updatePatch.chart_json = artifacts.enrichedChart;
              updatePatch.chart_text_context = artifacts.enrichedChartTextContext;
            }
            if (artifacts.needsDossier && artifacts.compiledDossier) {
              updatePatch.natal_truth_dossier_json = artifacts.compiledDossier;
              updatePatch.natal_dossier_version = CURRENT_NATAL_DOSSIER_VERSION;
            }

            const { error: updateErr } = await supabaseAdmin
              .from('profiles')
              .update(updatePatch)
              .eq('id', row.id);
            if (updateErr) {
              throw new Error(
                `Profile repair update failed (${updateErr.code || 'unknown'}): ${updateErr.message}`
              );
            }
          }
          stats.repaired += 1;
        }

        if (!options.dryRun) {
          const { error: upsertErr } = await supabaseAdmin
            .from('profile_analytical_snapshots')
            .upsert(artifacts.snapshotPayload, {
              onConflict: 'profile_id,natal_cache_identity_hash,engine_bundle_version',
            });
          if (upsertErr) {
            throw new Error(
              `Snapshot upsert failed (${upsertErr.code || 'unknown'}): ${upsertErr.message}`
            );
          }
        }
        stats.snapshotted += 1;

        console.log('[backfillSnapshots] Profile processed', {
          profileId: row.id,
          dryRun: options.dryRun,
          repaired: willRepair,
          bundleVersion: artifacts.snapshotPayload.engine_bundle_version,
          slices: Object.keys(artifacts.snapshotPayload.slices_json).length,
        });
      } catch (err) {
        stats.errors += 1;
        console.error('[backfillSnapshots] Profile error', {
          profileId: row.id,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }

    if (options.profileId || rows.length < pageLimit) {
      reachedEnd = true;
    } else {
      offset += rows.length;
    }
  }

  console.log('[backfillSnapshots] Summary:', JSON.stringify(stats));
  if (stats.errors > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[backfillSnapshots] Fatal error:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
