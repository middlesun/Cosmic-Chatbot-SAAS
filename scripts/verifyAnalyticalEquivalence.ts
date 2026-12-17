/**
 * Checkpoint I2-1 Analytical Equivalence & Purity Verification
 * (`npx tsx scripts/verifyAnalyticalEquivalence.ts`)
 *
 * Strictly offline (`0` live DB/Cloudflare/API calls).
 *
 * Verifies against all local chart fixtures in `scripts/fixtures/charts/`:
 *  1. Pure Web-Standard worker/builder modules have `0 node:*` imports and zero
 *     heavy web/API/PDF dependencies (`express`, `pdfkit`, `openrouter`, `sanity`,
 *     `platformSettings`, `backgroundTask`, `astrologyApi`).
 *  2. Full DECOMPRESSED analytical content built by `buildSnapshotArtifactsForProfile()`
 *     (sequential gzip + reference release) is 100% deep-strict-equal (`assert.deepStrictEqual`)
 *     to an independent reference execution of the underlying canonical pipelines:
 *       - `enrichedChart` & `enrichedChartTextContext`
 *       - `compiledDossier.layer_a` & `compiledDossier.western_dossier`
 *       - `natal_cache_identity_hash`, `engine_bundle_version`, `bridge_status`, `bridgeReport`
 *       - `summary_projection_json` (uncompressed overview)
 *       - All 12 decompressed `whole_sign` slices (`slices_json`)
 *       - All decompressed `sripati` (5) and `placidus` (5) frame slices (`frame_slices_json`)
 *       - Full decompressed `natal_temporal_core_json`
 *       - Full decompressed `lineage_index_json`
 *       - Full decompressed `temporal_slice_json` and `domains_slice_json`
 *       - `overview_timing_json` and `timing_radar_json`
 *  3. Repeatability across two independent `buildSnapshotArtifactsForProfile()` runs.
 *
 * NOTE: All checked-in repo fixtures currently have `bridgeStatus = 'partial_bridged'`
 * (`fullCanonicalFixtureAvailable = false`). Passing this suite proves partial_bridged
 * analytical equivalence and round-trip compression fidelity, NOT full_canonical parity.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildSnapshotArtifactsForProfile,
  type BackfillProfileRow,
} from './lib/snapshotArtifactBuilder';
import { enrichCompiledChart, type CompiledChartData } from '../server/services/chartCompiler';
import {
  buildNatalTruthDossierLayerA,
  buildWesternTruthDossier,
  CURRENT_NATAL_DOSSIER_VERSION,
} from '../server/services/natalDossier';
import { projectTimingRadarFromEngine } from '../server/services/timingRadar';
import {
  buildAllNatalSlicesMap,
  buildDeterministicTransitSnapshotForDate,
  buildLineageIndex,
  buildMultiFrameSlicesMap,
  CHART_INTELLIGENCE_BUNDLE_VERSION,
  decompressJsonFromStorage,
  extractNatalTemporalCore,
  projectChartIntelligenceSlice,
  projectOverviewTimingOverlay,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type SavedProfileBridgeInput,
} from '../server/services/chartIntelligence';

const TARGET_DATE_ISO = '2026-12-11';

function buildFixtureRow(raw: Record<string, unknown>, id: string): BackfillProfileRow {
  const meta = (raw.meta ?? {}) as Record<string, unknown>;
  const loc = (meta.location ?? {}) as Record<string, unknown>;
  const input = (raw.inputDetails ?? raw.input_details ?? {}) as Record<string, unknown>;
  const name = String(meta.name || input.name || input.fullName || 'Fixture Profile');
  const birthDate = String(meta.birthDate || input.dateOfBirth || input.birthDate || '1990-01-15');
  const birthTime = String(meta.birthTime || input.timeOfBirth || input.birthTime || '12:00:00');
  const place = String(input.place || input.birthPlace || 'Bardhaman');

  return {
    id,
    user_id: 'equiv-verify-user',
    name,
    short_name: name.split(' ')[0],
    is_default: true,
    birth_date: birthDate,
    birth_time: birthTime,
    birth_city: place,
    birth_state: null,
    birth_country: 'India',
    latitude: Number(loc.latitude ?? input.latitude ?? 23.25572),
    longitude: Number(loc.longitude ?? input.longitude ?? 87.85691),
    timezone_offset: Number(loc.timezoneOffset ?? input.timezone ?? 5.5),
    is_activated: true,
    updated_at: '2026-12-05T12:00:00.000Z',
    chart_json: structuredClone(raw) as unknown as CompiledChartData,
    life_context_json: null,
    natal_truth_dossier_json: null,
    natal_dossier_version: null,
  };
}

function normalizeVolatileTimingRadar(radar: Record<string, unknown>): Record<string, unknown> {
  const clone = structuredClone(radar);
  if (typeof clone.chartVersion === 'string') {
    clone.chartVersion = clone.chartVersion.replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, '<TS>');
  }
  if (clone.provenance && typeof clone.provenance === 'object') {
    const prov = clone.provenance as Record<string, unknown>;
    if (typeof prov.chartVersion === 'string') {
      prov.chartVersion = prov.chartVersion.replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, '<TS>');
    }
    if (typeof prov.generatedAt === 'string') {
      prov.generatedAt = '<TS>';
    }
  }
  return clone;
}

function normalizeVolatileTemporalCore(core: unknown): unknown {
  const clone = structuredClone(core) as Record<string, unknown>;
  const normalizeRecursive = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) normalizeRecursive(item);
      return;
    }
    const obj = node as Record<string, unknown>;
    for (const [k, v] of Object.entries(obj)) {
      if (
        (k === 'profileUpdatedAt' ||
          k === 'evaluatedAt' ||
          k === 'builtAt' ||
          k === 'computedAtUtc') &&
        typeof v === 'string'
      ) {
        obj[k] = '<TS>';
      } else {
        normalizeRecursive(v);
      }
    }
  };
  normalizeRecursive(clone);
  return clone;
}

function checkPurity(root: string): void {
  const files = [
    'worker.prep.ts',
    'server/services/preparationJobProcessor.ts',
    'scripts/lib/snapshotArtifactBuilder.ts',
    'server/services/chartEnrichment.ts',
    'server/services/natalDossierDeterministic.ts',
    'server/services/timingRadarProjection.ts',
  ];
  const forbiddenImportPatterns = [
    /from\s+['"]node:/,
    /require\(\s*['"]node:/,
    /from\s+['"][^'"]*express/,
    /from\s+['"][^'"]*pdfkit/,
    /from\s+['"][^'"]*openrouter/,
    /from\s+['"][^'"]*sanity/,
    /from\s+['"][^'"]*platformSettings/,
    /from\s+['"][^'"]*backgroundTask/,
    /from\s+['"][^'"]*astrologyApi/,
  ];
  for (const rel of files) {
    const src = fs.readFileSync(path.resolve(root, rel), 'utf8');
    for (const pat of forbiddenImportPatterns) {
      assert.equal(pat.test(src), false, `Forbidden import matching ${pat} in ${rel}`);
    }
  }
}

async function run() {
  const root = process.cwd();
  checkPurity(root);

  const fixturesDir = path.resolve(root, 'scripts/fixtures/charts');
  const fixtureFiles = fs
    .readdirSync(fixturesDir)
    .filter((f) => f.endsWith('.json'))
    .sort();
  assert.ok(fixtureFiles.length > 0, 'Expected chart fixtures in scripts/fixtures/charts');

  const results: Array<Record<string, unknown>> = [];
  let hasFullCanonical = false;

  for (const fileName of fixtureFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(fixturesDir, fileName), 'utf8')) as Record<string, unknown>;
    const rowA = buildFixtureRow(raw, `equiv_${fileName}`);
    const rowB = buildFixtureRow(raw, `equiv_${fileName}`);
    const rowRepeat = buildFixtureRow(raw, `equiv_${fileName}`);

    // 1. I2-1 builder output (with sequential gzip + ref release) + repeat invocation
    const built1 = await buildSnapshotArtifactsForProfile(rowA, TARGET_DATE_ISO);
    const built2 = await buildSnapshotArtifactsForProfile(rowRepeat, TARGET_DATE_ISO);

    // 2. Independent direct canonical execution
    const refEnriched = enrichCompiledChart(rowB.chart_json!);
    const refLayerA = buildNatalTruthDossierLayerA(refEnriched.chartJson, undefined);
    const refWestern = buildWesternTruthDossier(refEnriched.chartJson, undefined);
    const refBridgeInput: SavedProfileBridgeInput = {
      id: rowB.id,
      name: rowB.name,
      short_name: rowB.short_name,
      is_default: Boolean(rowB.is_default),
      birth_date: rowB.birth_date,
      birth_time: rowB.birth_time,
      birth_city: rowB.birth_city,
      birth_state: rowB.birth_state,
      birth_country: rowB.birth_country,
      latitude: Number(rowB.latitude),
      longitude: Number(rowB.longitude),
      timezone_offset: Number(rowB.timezone_offset),
      is_activated: Boolean(rowB.is_activated),
      updated_at: built1.effectiveUpdatedAt,
      chart_json: refEnriched.chartJson,
    };
    const refNatalBundle = runChartIntelligenceNatalPipeline(refBridgeInput);
    const refTransit = buildDeterministicTransitSnapshotForDate(TARGET_DATE_ISO);
    const refEngine = runChartIntelligenceTemporalStage(refNatalBundle, {
      targetDateIso: TARGET_DATE_ISO,
      transitSnapshot: refTransit,
      suppliedDailyPlanets: null,
      suppliedProviderSource: null,
    });
    const refCore = extractNatalTemporalCore(refNatalBundle);
    const refOverview = projectChartIntelligenceSlice(refEngine, 'overview', {
      houseFrame: 'whole_sign',
      laboratoryActive: false,
    });
    const refOverviewTiming = projectOverviewTimingOverlay(refEngine);
    const refTimingRadar = projectTimingRadarFromEngine({
      engine: refEngine,
      profileName: rowB.name,
      transitsDate: TARGET_DATE_ISO,
    });
    const refLineage = buildLineageIndex(refEngine);
    const refTemporal = projectChartIntelligenceSlice(refEngine, 'temporal', {
      houseFrame: 'whole_sign',
      laboratoryActive: false,
    });
    const refDomains = projectChartIntelligenceSlice(refEngine, 'domains', {
      houseFrame: 'whole_sign',
      laboratoryActive: false,
    });
    const refNatalSlicesRaw = buildAllNatalSlicesMap(refEngine);
    const refFrameSlices = buildMultiFrameSlicesMap(refEngine);

    // 3. Compare enrichment, dossiers, hashes, and uncompressed projections
    assert.deepStrictEqual(built1.enrichedChart, refEnriched.chartJson, `${fileName}: enrichedChart mismatch`);
    assert.equal(built1.enrichedChartTextContext, refEnriched.chartTextContext, `${fileName}: chartTextContext mismatch`);
    assert.ok(built1.compiledDossier, `${fileName}: compiledDossier missing`);
    assert.equal(built1.compiledDossier.version, CURRENT_NATAL_DOSSIER_VERSION);
    assert.deepStrictEqual(built1.compiledDossier.layer_a, refLayerA, `${fileName}: layer_a mismatch`);
    assert.deepStrictEqual(built1.compiledDossier.western_dossier, refWestern, `${fileName}: western_dossier mismatch`);

    assert.equal(built1.snapshotPayload.natal_cache_identity_hash, refEngine.natalCacheIdentityHash);
    assert.equal(built1.snapshotPayload.engine_bundle_version, CHART_INTELLIGENCE_BUNDLE_VERSION);
    assert.equal(built1.snapshotPayload.bridge_status, refEngine.bridge.bridgeReport.bridgeStatus);
    assert.deepStrictEqual(built1.snapshotPayload.dataset_provenance_json.bridgeReport, refEngine.bridge.bridgeReport);
    assert.equal(built1.snapshotPayload.dataset_provenance_json.birthInputRevision, refNatalBundle.birthInputRevision);
    assert.equal(built1.snapshotPayload.dataset_provenance_json.chartInputRevision, refNatalBundle.chartInputRevision);
    assert.deepStrictEqual(built1.snapshotPayload.summary_projection_json, refOverview.data, `${fileName}: summary mismatch`);

    if (built1.snapshotPayload.bridge_status === 'full_canonical') {
      hasFullCanonical = true;
    }

    // 4. Decompress & compare EVERY gzip_b64_v1 slice (12 natal slices)
    const natalKeys = Object.keys(refNatalSlicesRaw).sort();
    assert.deepStrictEqual(Object.keys(built1.snapshotPayload.slices_json).sort(), natalKeys);
    assert.equal(natalKeys.length, 12, `${fileName}: expected 12 whole_sign slices`);
    for (const k of natalKeys) {
      const decoded1 = await decompressJsonFromStorage(built1.snapshotPayload.slices_json[k]);
      const decoded2 = await decompressJsonFromStorage(built2.snapshotPayload.slices_json[k]);
      const expectedSlice = {
        epistemic: refNatalSlicesRaw[k].epistemic,
        data: refNatalSlicesRaw[k].data,
      };
      assert.deepStrictEqual(decoded1, expectedSlice, `${fileName}: natal slice '${k}' mismatch`);
      assert.deepStrictEqual(decoded1, decoded2, `${fileName}: natal slice '${k}' repeatability mismatch`);
    }

    // 5. Decompress & compare EVERY frame slice (sripati:5, placidus:5)
    const frames = Object.keys(refFrameSlices).sort();
    assert.deepStrictEqual(Object.keys(built1.snapshotPayload.frame_slices_json).sort(), frames);
    const frameCounts: Record<string, number> = {};
    for (const frame of frames) {
      const sliceKeys = Object.keys(refFrameSlices[frame]).sort();
      frameCounts[frame] = sliceKeys.length;
      assert.deepStrictEqual(
        Object.keys(built1.snapshotPayload.frame_slices_json[frame]).sort(),
        sliceKeys
      );
      for (const sk of sliceKeys) {
        const decoded1 = await decompressJsonFromStorage(built1.snapshotPayload.frame_slices_json[frame][sk]);
        const decoded2 = await decompressJsonFromStorage(built2.snapshotPayload.frame_slices_json[frame][sk]);
        assert.deepStrictEqual(decoded1, refFrameSlices[frame][sk], `${fileName}: frame ${frame}/${sk} mismatch`);
        assert.deepStrictEqual(decoded1, decoded2, `${fileName}: frame ${frame}/${sk} repeatability mismatch`);
      }
    }

    // 6. Decompress & compare full NatalTemporalCore, LineageIndex, Temporal & Domains slices
    const decodedCore1 = await decompressJsonFromStorage(built1.snapshotPayload.natal_temporal_core_json);
    const decodedCore2 = await decompressJsonFromStorage(built2.snapshotPayload.natal_temporal_core_json);
    assert.equal(typeof (decodedCore1 as Record<string, unknown>)?.computedAtUtc, 'string');
    assert.deepStrictEqual(
      normalizeVolatileTemporalCore(decodedCore1),
      normalizeVolatileTemporalCore(refCore),
      `${fileName}: NatalTemporalCore mismatch`
    );
    assert.deepStrictEqual(
      normalizeVolatileTemporalCore(decodedCore1),
      normalizeVolatileTemporalCore(decodedCore2),
      `${fileName}: NatalTemporalCore repeatability mismatch`
    );

    const decodedLineage1 = await decompressJsonFromStorage(built1.snapshotPayload.lineage_index_json);
    const decodedLineage2 = await decompressJsonFromStorage(built2.snapshotPayload.lineage_index_json);
    assert.deepStrictEqual(decodedLineage1, refLineage, `${fileName}: LineageIndex mismatch`);
    assert.deepStrictEqual(decodedLineage1, decodedLineage2, `${fileName}: LineageIndex repeatability mismatch`);

    const decodedTemporal1 = await decompressJsonFromStorage(built1.temporalSnapshotPayload.temporal_slice_json);
    const decodedTemporal2 = await decompressJsonFromStorage(built2.temporalSnapshotPayload.temporal_slice_json);
    assert.deepStrictEqual(
      decodedTemporal1,
      { epistemic: refTemporal.epistemic, data: refTemporal.data },
      `${fileName}: temporal slice mismatch`
    );
    assert.deepStrictEqual(decodedTemporal1, decodedTemporal2);

    const decodedDomains1 = await decompressJsonFromStorage(built1.temporalSnapshotPayload.domains_slice_json);
    const decodedDomains2 = await decompressJsonFromStorage(built2.temporalSnapshotPayload.domains_slice_json);
    assert.deepStrictEqual(
      decodedDomains1,
      { epistemic: refDomains.epistemic, data: refDomains.data },
      `${fileName}: domains slice mismatch`
    );
    assert.deepStrictEqual(decodedDomains1, decodedDomains2);

    // 7. Compare overview timing & timing radar
    assert.deepStrictEqual(built1.temporalSnapshotPayload.overview_timing_json, refOverviewTiming);
    assert.deepStrictEqual(built2.temporalSnapshotPayload.overview_timing_json, refOverviewTiming);
    assert.deepStrictEqual(
      normalizeVolatileTimingRadar(built1.temporalSnapshotPayload.timing_radar_json),
      normalizeVolatileTimingRadar(refTimingRadar as unknown as Record<string, unknown>)
    );
    assert.deepStrictEqual(
      normalizeVolatileTimingRadar(built1.temporalSnapshotPayload.timing_radar_json),
      normalizeVolatileTimingRadar(built2.temporalSnapshotPayload.timing_radar_json)
    );

    results.push({
      fixture: fileName,
      bridgeStatus: built1.snapshotPayload.bridge_status,
      natalSlicesDecompressedChecked: natalKeys.length,
      frameSlicesDecompressedChecked: frameCounts,
      lineageKeysChecked: Object.keys(decodedLineage1 as Record<string, unknown>).length,
      totalSnapshotEnvelopeBytes: Buffer.byteLength(JSON.stringify(built1.snapshotPayload), 'utf8'),
      equivalenceStatus: 'EXACT_DECOMPRESSED_MATCH',
    });
  }

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        targetDateIso: TARGET_DATE_ISO,
        fullCanonicalFixtureAvailable: hasFullCanonical,
        canonicalEquivalenceProven: hasFullCanonical,
        caveat: hasFullCanonical
          ? null
          : 'All checked-in fixtures are partial_bridged; full_canonical equivalence remains UNRESOLVED until a full_canonical fixture is available.',
        fixtures: results,
      },
      null,
      2
    )
  );
}

run().catch((err) => {
  console.error('ANALYTICAL EQUIVALENCE VERIFICATION FAILED:', err);
  process.exit(1);
});
