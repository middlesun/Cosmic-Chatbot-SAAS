/**
 * Focused Regression Verification: 9x12 Planetary Influence Footprint & Multi-Frame Isolation
 *
 * Verifies:
 *   1. Real chart pipeline (`chris-4`) emits populated 9x12 `planetHouseFootprintMatrix`
 *      and `classicalPlanets[].houseFootprint` for `whole_sign` (`vedic_lahiri`).
 *   2. `sripati` (`bhava_chalit`) uses `bhava_chalit` occupied houses cleanly with zero
 *      `vedic_lahiri` governance/aspect mixing and zero `western_tropical` leakage.
 *   3. `placidus` (`kp_placidus`) uses `kp_placidus` governance (`KP_H*`) and KP occupancy
 *      without silently falling back to `vedic_lahiri` Whole Sign when KP planet houses
 *      are absent (`partial_bridged`) or shifted (`full_canonical` shape).
 *   4. `buildSnapshotArtifactsForProfile()` produces populated `summary_projection_json`,
 *      `slices_json`, and `frame_slices_json` matrices within the <= 450 KB budget.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  decompressJsonFromStorage,
  projectChartIntelligenceSlice,
  runChartIntelligenceNatalPipeline,
  runChartIntelligenceTemporalStage,
  type CompressedJsonEnvelope,
  type SavedProfileBridgeInput,
} from '../server/services/chartIntelligence';
import {
  buildSnapshotArtifactsForProfile,
  type BackfillProfileRow,
} from './lib/snapshotArtifactBuilder';
import type { CompiledChartData } from '../server/services/chartEnrichment';

interface FootprintRow {
  planet: string;
  occupiedHouses: number[];
  governedHouses: number[];
  aspectedHouses: number[];
  aspectedPlanets: string[];
  associatedPlanets: string[];
  houses: Array<{
    houseNumber: number;
    types: Array<'occupied' | 'governed' | 'aspected'>;
    intensityCount: number;
  }>;
}

async function main() {
  const fixturePath = path.resolve('scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json');
  const raw = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as Record<string, unknown>;
  const meta = (raw.meta ?? {}) as Record<string, unknown>;
  const loc = (meta.location ?? {}) as Record<string, unknown>;
  const input = (raw.inputDetails ?? raw.input_details ?? {}) as Record<string, unknown>;
  const chartJson = raw as unknown as CompiledChartData;

  const profileInput: SavedProfileBridgeInput = {
    id: '00000000-0000-0000-0000-000000000004',
    name: String(meta.name || input.name || 'Chris 4 Fixture'),
    short_name: 'Chris 4',
    is_default: false,
    birth_date: String(meta.birthDate || input.dateOfBirth || '1986-04-06'),
    birth_time: String(meta.birthTime || input.timeOfBirth || '16:28:00'),
    birth_city: String(input.place || input.birthPlace || 'Bardhaman'),
    birth_state: null,
    birth_country: 'India',
    latitude: Number(loc.latitude ?? input.latitude ?? 23.25572),
    longitude: Number(loc.longitude ?? input.longitude ?? 87.85691),
    timezone_offset: Number(loc.timezoneOffset ?? input.timezone ?? 5.5),
    is_activated: true,
    updated_at: '2026-12-15T00:00:00.000Z',
    chart_json: raw,
  };

  const natalBundle = runChartIntelligenceNatalPipeline(profileInput);
  const engine = runChartIntelligenceTemporalStage(natalBundle, { targetDateIso: '2026-12-15' });

  // 1. Whole Sign (vedic_lahiri)
  const overviewWs = projectChartIntelligenceSlice(engine, 'overview', { houseFrame: 'whole_sign' });
  const planetsWs = projectChartIntelligenceSlice(engine, 'planets', { houseFrame: 'whole_sign' });
  const dispWs = projectChartIntelligenceSlice(engine, 'dispositors', { houseFrame: 'whole_sign' });

  const wsMatrix = overviewWs.data.planetHouseFootprintMatrix as FootprintRow[];
  const wsPlanetsRel = (planetsWs.data.relationalSummary as Record<string, unknown>)
    .planetHouseFootprintMatrix as FootprintRow[];
  const wsDispRel = (dispWs.data.relationalSummary as Record<string, unknown>)
    .planetHouseFootprintMatrix as FootprintRow[];

  assert.equal(wsMatrix.length, 9, 'whole_sign matrix must have 9 Graha rows');
  assert.deepEqual(wsMatrix, wsPlanetsRel, 'overview & planets whole_sign matrices must match');
  assert.deepEqual(wsMatrix, wsDispRel, 'overview & dispositors whole_sign matrices must match');

  const classicalNames = new Set(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']);
  let wsTotalBadges = 0;
  for (const row of wsMatrix) {
    assert.equal(row.houses.length, 12, `${row.planet} must have 12 house cells`);
    assert.equal(
      row.occupiedHouses.length,
      1,
      `whole_sign ${row.planet} must have 1 occupied house`
    );
    if (classicalNames.has(row.planet)) {
      assert.ok(row.governedHouses.length >= 1, `whole_sign ${row.planet} must govern >= 1 house`);
    }
    assert.ok(row.aspectedHouses.length >= 1, `whole_sign ${row.planet} must aspect >= 1 house`);
    wsTotalBadges +=
      row.occupiedHouses.length + row.governedHouses.length + row.aspectedHouses.length;
  }
  assert.ok(wsTotalBadges >= 25, `expected rich whole_sign badges, got ${wsTotalBadges}`);

  // Verify classicalPlanets[].houseFootprint matches matrix AND excludes western_tropical
  const subjectFootprints = engine.k01ToK07?.k04Relational.p08InfluenceFootprint?.subjectFootprints;
  assert.ok(subjectFootprints, 'subjectFootprints missing');
  const classicalList = planetsWs.data.classicalPlanets as Array<{
    planet: string;
    houseFootprint: {
      occupiedHouses: number[];
      governedHouses: number[];
      aspectedHouses: number[];
      aspectedPlanets: string[];
      associatedPlanets: string[];
    } | null;
  }>;
  for (const cp of classicalList) {
    const row = wsMatrix.find((r) => r.planet === cp.planet);
    assert.ok(row && cp.houseFootprint, `missing houseFootprint for ${cp.planet}`);
    assert.deepEqual(cp.houseFootprint.occupiedHouses, row.occupiedHouses);
    assert.deepEqual(cp.houseFootprint.governedHouses, row.governedHouses);
    assert.deepEqual(cp.houseFootprint.aspectedHouses, row.aspectedHouses);
    assert.deepEqual(cp.houseFootprint.aspectedPlanets, row.aspectedPlanets);
    assert.deepEqual(cp.houseFootprint.associatedPlanets, row.associatedPlanets);

    // Ensure no western_tropical-only target planets leaked in
    const rawFp = subjectFootprints[cp.planet as keyof typeof subjectFootprints];
    const westernOnlyAspected = (rawFp?.aspects ?? [])
      .filter((l) => l.chartFrame === 'western_tropical' && l.directionRole === 'outgoing' && l.targetEntityId.startsWith('planet:'))
      .map((l) => l.targetEntityId.replace(/^planet:/, ''));
    const vedicAspected = new Set(
      (rawFp?.aspects ?? [])
        .filter((l) => l.chartFrame === 'vedic_lahiri' && l.directionRole === 'outgoing' && l.targetEntityId.startsWith('planet:'))
        .map((l) => l.targetEntityId.replace(/^planet:/, ''))
    );
    for (const wTarget of westernOnlyAspected) {
      if (!vedicAspected.has(wTarget)) {
        assert.ok(
          !cp.houseFootprint.aspectedPlanets.includes(wTarget),
          `western_tropical aspect target ${wTarget} leaked into Vedic footprint for ${cp.planet}`
        );
      }
    }
  }

  // 2. Sripati (bhava_chalit) — shifted house check & zero vedic_lahiri G/A mixing
  const overviewSripati = projectChartIntelligenceSlice(engine, 'overview', { houseFrame: 'sripati' });
  const planetsSripati = projectChartIntelligenceSlice(engine, 'planets', { houseFrame: 'sripati' });
  const sripatiMatrix = overviewSripati.data.planetHouseFootprintMatrix as FootprintRow[];
  const bhavaPlanets = (engine.compiledChart?.layerBMaster.frames.bhavaChalit.data?.planets ??
    []) as Array<Record<string, unknown>>;

  assert.equal(sripatiMatrix.length, 9);
  for (const row of sripatiMatrix) {
    const bp = bhavaPlanets.find((p) => String(p.name) === row.planet);
    const bpHouse = Number(bp?.chalit_house ?? bp?.house ?? 0);
    if (bpHouse >= 1 && bpHouse <= 12) {
      assert.deepEqual(
        row.occupiedHouses,
        [bpHouse],
        `sripati ${row.planet} occupiedHouses must match bhava_chalit house ${bpHouse}`
      );
    }
    assert.deepEqual(row.governedHouses, [], `sripati ${row.planet} must not mix Whole Sign governance`);
    assert.deepEqual(row.aspectedHouses, [], `sripati ${row.planet} must not mix Whole Sign aspects`);
  }
  const sripatiRel = planetsSripati.data.relationalSummary as Record<string, unknown>;
  assert.equal(sripatiRel.houseFrame, 'sripati');
  assert.deepEqual(sripatiRel.planetHouseFootprintMatrix, sripatiMatrix);

  // 2b. Verify explicit bhava_chalit house shift overrides vedic_lahiri without mixing G/A
  const bhavaShiftEngine = structuredClone(engine);
  const sunFp = bhavaShiftEngine.k01ToK07!.k04Relational.p08InfluenceFootprint!.subjectFootprints.Sun;
  sunFp.directOccupancy = sunFp.directOccupancy.map((l) =>
    l.chartFrame === 'bhava_chalit'
      ? { ...l, targetEntityId: 'house:bhava_chalit:Chalit_H3', counterpartyEntityId: 'house:bhava_chalit:Chalit_H3' }
      : l
  );
  const shiftedSripati = projectChartIntelligenceSlice(bhavaShiftEngine, 'planets', { houseFrame: 'sripati' });
  const shiftedSripatiSun = (
    (shiftedSripati.data.relationalSummary as Record<string, unknown>)
      .planetHouseFootprintMatrix as FootprintRow[]
  ).find((r) => r.planet === 'Sun');
  const shiftedSripatiClassicalSun = (
    shiftedSripati.data.classicalPlanets as Array<{
      planet: string;
      houseFootprint: { occupiedHouses: number[]; governedHouses: number[]; aspectedHouses: number[] } | null;
    }>
  ).find((p) => p.planet === 'Sun');
  assert.deepEqual(shiftedSripatiSun?.occupiedHouses, [3]);
  assert.deepEqual(shiftedSripatiClassicalSun?.houseFootprint?.occupiedHouses, [3]);
  assert.deepEqual(shiftedSripatiClassicalSun?.houseFootprint?.governedHouses, []);
  assert.deepEqual(shiftedSripatiClassicalSun?.houseFootprint?.aspectedHouses, []);

  // 3. KP Placidus (placidus) — strict kp_placidus parsing, NO silent fallback to Whole Sign
  const overviewKp = projectChartIntelligenceSlice(engine, 'overview', { houseFrame: 'placidus' });
  const planetsKp = projectChartIntelligenceSlice(engine, 'planets', { houseFrame: 'placidus' });
  const kpMatrix = overviewKp.data.planetHouseFootprintMatrix as FootprintRow[];
  assert.equal(kpMatrix.length, 9);

  // In chris-4 partial_bridged fixture, KP has cusps/governance (e.g., Mars -> KP_H1, KP_H12 vs WS H1, H6)
  // and NO KP planet occupancy -> occupiedHouses MUST be [] (no silent fallback to vedic_lahiri!).
  const kpMars = kpMatrix.find((r) => r.planet === 'Mars');
  const wsMars = wsMatrix.find((r) => r.planet === 'Mars');
  assert.ok(kpMars && wsMars);
  assert.deepEqual(kpMars.occupiedHouses, [], 'partial_bridged kp_placidus must not silently inject whole_sign occupancy');
  assert.deepEqual(wsMars.governedHouses, [1, 6]);
  assert.deepEqual(kpMars.governedHouses, [1, 12], 'kp_placidus must parse house:kp_placidus:KP_H* governance');
  assert.deepEqual(kpMars.aspectedHouses, [], 'kp_placidus must not mix Parashari house drishti');
  assert.equal((planetsKp.data.relationalSummary as Record<string, unknown>).houseFrame, 'placidus');

  // 3b. Simulate full_canonical KP planet occupancy shifted from Whole Sign and verify strict extraction
  const clonedEngine = structuredClone(engine);
  const marsFp = clonedEngine.k01ToK07!.k04Relational.p08InfluenceFootprint!.subjectFootprints.Mars;
  marsFp.directOccupancy.push({
    relationshipId: 'test-kp-occ-mars',
    directionRole: 'outgoing',
    sourceEntityId: 'planet:Mars',
    targetEntityId: 'house:kp_placidus:KP_H11',
    counterpartyEntityId: 'house:kp_placidus:KP_H11',
    counterpartyLabel: 'KP House 11',
    family: 'occupancy',
    relationshipType: 'occupies_kp_placidus_house',
    chartFrame: 'kp_placidus',
    methodology: 'kp',
    qualificationStatus: 'qualified',
    originalEvidenceIds: [],
    ruleReferences: [],
    attributes: {},
  });
  const shiftedKpOverview = projectChartIntelligenceSlice(clonedEngine, 'overview', { houseFrame: 'placidus' });
  const shiftedKpPlanets = projectChartIntelligenceSlice(clonedEngine, 'planets', { houseFrame: 'placidus' });
  const shiftedKpMars = (shiftedKpOverview.data.planetHouseFootprintMatrix as FootprintRow[]).find(
    (r) => r.planet === 'Mars'
  );
  const shiftedKpClassicalMars = (
    shiftedKpPlanets.data.classicalPlanets as Array<{
      planet: string;
      houseFootprint: { occupiedHouses: number[]; governedHouses: number[] } | null;
    }>
  ).find((p) => p.planet === 'Mars');
  assert.deepEqual(shiftedKpMars?.occupiedHouses, [11]);
  assert.deepEqual(shiftedKpClassicalMars?.houseFootprint?.occupiedHouses, [11]);
  assert.deepEqual(shiftedKpClassicalMars?.houseFootprint?.governedHouses, [1, 12]);

  // 4. Snapshot artifact persistence projection & size budget
  const fakeRow: BackfillProfileRow = {
    id: profileInput.id,
    user_id: '00000000-0000-0000-0000-000000000001',
    name: profileInput.name,
    short_name: 'Chris 4',
    is_default: false,
    birth_date: profileInput.birth_date,
    birth_time: profileInput.birth_time,
    birth_city: profileInput.birth_city,
    birth_state: null,
    birth_country: profileInput.birth_country,
    latitude: profileInput.latitude,
    longitude: profileInput.longitude,
    timezone_offset: profileInput.timezone_offset,
    is_activated: true,
    updated_at: profileInput.updated_at ?? '2026-12-15T00:00:00.000Z',
    analytical_updated_at: profileInput.updated_at ?? '2026-12-15T00:00:00.000Z',
    chart_json: chartJson,
    canonical_layer_a_json: null,
  };
  const artifacts = await buildSnapshotArtifactsForProfile(fakeRow, '2026-12-15');
  const summaryMatrix = artifacts.snapshotPayload.summary_projection_json
    .planetHouseFootprintMatrix as FootprintRow[];
  assert.equal(summaryMatrix.length, 9);
  assert.deepEqual(summaryMatrix, wsMatrix);

  const sripatiPlanetsDecompressed = await decompressJsonFromStorage<{
    data: { relationalSummary: { planetHouseFootprintMatrix: FootprintRow[] } };
  }>(
    artifacts.snapshotPayload.frame_slices_json.sripati.planets as unknown as CompressedJsonEnvelope
  );
  assert.deepEqual(
    sripatiPlanetsDecompressed.data.relationalSummary.planetHouseFootprintMatrix,
    sripatiMatrix
  );

  const kpPlanetsDecompressed = await decompressJsonFromStorage<{
    data: { relationalSummary: { houseFrame: string; planetHouseFootprintMatrix: FootprintRow[] } };
  }>(
    artifacts.snapshotPayload.frame_slices_json.placidus.planets as unknown as CompressedJsonEnvelope
  );
  assert.equal(kpPlanetsDecompressed.data.relationalSummary.houseFrame, 'placidus');
  assert.deepEqual(
    kpPlanetsDecompressed.data.relationalSummary.planetHouseFootprintMatrix,
    kpMatrix
  );

  const snapshotBytes = Buffer.byteLength(JSON.stringify(artifacts.snapshotPayload), 'utf8');
  assert.ok(snapshotBytes <= 450 * 1024, `Snapshot payload ${snapshotBytes} B exceeded 450 KB budget`);

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        wsTotalBadges,
        sripatiShiftedSunOcc: shiftedSripatiSun?.occupiedHouses,
        kpMarsWholeSignGov: wsMars.governedHouses,
        kpMarsPlacidusGov: kpMars.governedHouses,
        kpMarsShiftedPlacidusOcc: shiftedKpMars?.occupiedHouses,
        snapshotBytes,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('verifyFootprintMatrixRegression FAILED:', err);
  process.exit(1);
});
