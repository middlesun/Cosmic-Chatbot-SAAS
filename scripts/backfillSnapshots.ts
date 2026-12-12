/**
 * Idempotent CLI Backfill for Profile Repairs & Analytical Snapshots
 *
 * Pre-populates `profile_analytical_snapshots` (and deterministically repairs
 * any incomplete `chart_json` / `natal_truth_dossier_json`) at $0 Cloudflare Worker CPU.
 *
 * Safe to import: reusable snapshot helpers live in `./lib/snapshotArtifactBuilder.ts`
 * and `main()` is guarded behind `isExecutedDirectly()` (OPS-004).
 *
 * Usage:
 *   npx tsx scripts/backfillSnapshots.ts [--dry-run] [--profileId=<uuid>] [--limit=N] [--batchSize=N]
 */

import fs from 'node:fs';
import path from 'node:path';
import { createSupabaseAdminClient } from '../server/lib/supabaseAdmin';
import type { CompiledChartData } from '../server/services/chartCompiler';
import { CURRENT_NATAL_DOSSIER_VERSION } from '../server/services/natalDossier';
import {
  decompressJsonFromStorage,
  FRAME_DEPENDENT_SLICE_KEYS,
} from '../server/services/chartIntelligence';
import {
  buildSnapshotArtifactsForProfile,
  PROFILE_PREPARATION_COLUMNS,
  PROFILE_PREPARATION_COLUMNS_LEGACY,
  PROFILE_PREPARATION_COLUMNS_WITH_ANALYTICAL_TS,
  PROFILE_PREPARATION_COLUMNS_WITH_CANONICAL_ONLY,
  upsertSnapshotArtifactsToSupabase,
  type BackfillProfileRow,
  type BuiltSnapshotArtifacts,
} from './lib/snapshotArtifactBuilder';
import { isExecutedDirectly, loadOptionalEnvFiles } from './lib/cliEnv';

export { buildSnapshotArtifactsForProfile, type BackfillProfileRow, type BuiltSnapshotArtifacts };

interface CliOptions {
  dryRun: boolean;
  profileId: string | null;
  limit: number | null;
  batchSize: number;
}

interface BackfillStats {
  dryRun: boolean;
  mode: 'supabase' | 'offline_fixture';
  processed: number;
  repaired: number;
  snapshotted: number;
  errors: number;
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

export async function runOfflineFixtureDryRun(todayIso: string): Promise<BackfillStats> {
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

  const artifacts = await buildSnapshotArtifactsForProfile(fixtureProfile, todayIso);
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

  const decodedLineage =
    (await decompressJsonFromStorage<Record<string, unknown>>(
      artifacts.snapshotPayload.lineage_index_json
    )) ?? {};
  const lineageKeys = Object.keys(decodedLineage);
  if (lineageKeys.length === 0 || !lineageKeys.includes('planet:Sun')) {
    throw new Error('Dry-run snapshot lineage_index_json missing primary planet:Sun entry');
  }
  const himKeys = lineageKeys.filter((k) => k.startsWith('him:'));
  if (himKeys.length > 0) {
    throw new Error(`Expected 0 persisted him:* keys in lineage_index_json, found ${himKeys.length}`);
  }

  for (const frame of ['sripati', 'placidus'] as const) {
    const frameObj = artifacts.snapshotPayload.frame_slices_json[frame];
    if (!frameObj) {
      throw new Error(`Missing pre-projected frame_slices_json.${frame}`);
    }
    for (const fk of FRAME_DEPENDENT_SLICE_KEYS) {
      const decodedSlice = await decompressJsonFromStorage<{
        data?: Record<string, unknown>;
        epistemic?: Record<string, unknown>;
      }>(frameObj[fk]);
      if (!decodedSlice?.data || !decodedSlice?.epistemic) {
        throw new Error(`Missing frame_slices_json.${frame}.${fk}`);
      }
    }
  }

  const decodedCore = await decompressJsonFromStorage(
    artifacts.snapshotPayload.natal_temporal_core_json
  );
  const natalCoreBytes = Buffer.byteLength(JSON.stringify(decodedCore), 'utf8');
  if (natalCoreBytes >= 256_000) {
    throw new Error(`Expected natal_temporal_core_json < 250 KB (256,000 B), got ${natalCoreBytes} B`);
  }

  const compressedSnapshotBytes = Buffer.byteLength(
    JSON.stringify(artifacts.snapshotPayload),
    'utf8'
  );
  if (compressedSnapshotBytes > 460_800) {
    throw new Error(
      `Expected compressed snapshotPayload <= 450 KB (460,800 B), got ${compressedSnapshotBytes} B`
    );
  }

  if (
    !artifacts.temporalSnapshotPayload.temporal_slice_json ||
    !artifacts.temporalSnapshotPayload.domains_slice_json ||
    !artifacts.temporalSnapshotPayload.overview_timing_json ||
    !artifacts.temporalSnapshotPayload.timing_radar_json
  ) {
    throw new Error('Dry-run temporalSnapshotPayload missing one or more required projections');
  }

  console.log('[backfillSnapshots] Dry-run offline fixture validation passed', {
    profileId: fixtureProfile.id,
    needsChartEnrich: artifacts.needsChartEnrich,
    needsDossier: artifacts.needsDossier,
    bundleVersion: artifacts.snapshotPayload.engine_bundle_version,
    bridgeStatus: artifacts.snapshotPayload.bridge_status,
    natalSliceCount: sliceCount,
    frameSlicesPreProjected: ['sripati', 'placidus'].map(
      (f) => `${f}:${Object.keys(artifacts.snapshotPayload.frame_slices_json[f] || {}).length}`
    ),
    natalTemporalCoreBytes: natalCoreBytes,
    compressedSnapshotBytes,
    lineageKeyCount: lineageKeys.length,
    persistedHimKeys: himKeys.length,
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
      const stats = await runOfflineFixtureDryRun(todayIso);
      console.log('[backfillSnapshots] Summary:', JSON.stringify(stats));
      return;
    }
    console.error(
      '[backfillSnapshots] Missing SUPABASE_URL (or VITE_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY.'
    );
    process.exit(1);
  }

  const supabaseAdmin = createSupabaseAdminClient(supabaseUrl, serviceRoleKey);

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

    const runBatchQuery = (cols: string) => {
      let query = supabaseAdmin
        .from('profiles')
        .select(cols)
        .eq('is_activated', true)
        .not('chart_json', 'is', null)
        .order('updated_at', { ascending: true })
        .order('id', { ascending: true });

      if (options.profileId) {
        query = query.eq('id', options.profileId);
      } else {
        query = query.range(offset, offset + pageLimit - 1);
      }
      return query;
    };

    let { data, error } = await runBatchQuery(PROFILE_PREPARATION_COLUMNS);
    if (
      error &&
      (error.code === '42703' ||
        error.code === 'PGRST204' ||
        /(canonical_layer_a_json|analytical_updated_at)/i.test(String(error.message || '')))
    ) {
      const msg = String(error.message || '');
      const missingTs = /analytical_updated_at/i.test(msg);
      const missingCan = /canonical_layer_a_json/i.test(msg);
      const retryCols =
        missingTs && !missingCan
          ? PROFILE_PREPARATION_COLUMNS_WITH_CANONICAL_ONLY
          : missingCan && !missingTs
            ? PROFILE_PREPARATION_COLUMNS_WITH_ANALYTICAL_TS
            : PROFILE_PREPARATION_COLUMNS_LEGACY;
      const retryRes = await runBatchQuery(retryCols);
      data = retryRes.data;
      error = retryRes.error;
      if (
        error &&
        (error.code === '42703' || error.code === 'PGRST204') &&
        retryCols !== PROFILE_PREPARATION_COLUMNS_LEGACY
      ) {
        const legacyRes = await runBatchQuery(PROFILE_PREPARATION_COLUMNS_LEGACY);
        data = legacyRes.data;
        error = legacyRes.error;
      }
    }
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
        const artifacts = await buildSnapshotArtifactsForProfile(row, todayIso);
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
          await upsertSnapshotArtifactsToSupabase(supabaseAdmin, artifacts, '[backfillSnapshots]');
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

if (isExecutedDirectly(import.meta.url, process.argv)) {
  main().catch((err) => {
    console.error(
      '[backfillSnapshots] Fatal error:',
      err instanceof Error ? err.message : String(err)
    );
    process.exit(1);
  });
}
