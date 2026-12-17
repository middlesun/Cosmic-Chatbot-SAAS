import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import type {
  EligibleVideoRow,
  ExtractedVedicChartFacts,
} from '../server/services/knowledgeProfileMatcher';
import {
  assembleDiscoveryView,
  doesVideoSatisfyChart,
  evaluateClauseAgainstChart,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
} from '../server/services/knowledgeProfileMatcher';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import { enrichCompiledChart, type CompiledChartData } from '../server/services/chartCompiler';
import {
  checkMrityuBhaga,
  checkPushkaraStatus,
  computeGrahaYuddhaPairs,
  computeMajorYogas,
  computePlanetaryConditions,
  computeVimshottariTimeline,
  getLagnaFunctionalRoles,
  isGandantaDegree,
  SIGNS,
  type PlanetPosition,
} from '../server/services/jyotishMath';
import { buildNatalTruthDossierLayerA } from '../server/services/natalDossier';
import type {
  KnowledgeApplicabilityClause,
  KnowledgeLibraryRecord,
} from '../lib/knowledgeTypes';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FIXTURES_DIR = path.resolve(__dirname, 'fixtures', 'charts');

function makePlanet(opts: {
  name: string;
  signIndex: number;
  degreeInSign: number;
  ascSignIndex: number;
  nakshatra?: string;
  pada?: number;
  isRetrograde?: boolean;
}): PlanetPosition {
  const longitude = ((opts.signIndex * 30 + opts.degreeInSign) % 360 + 360) % 360;
  const house = ((opts.signIndex - opts.ascSignIndex + 12) % 12) + 1;
  return {
    name: opts.name,
    longitude,
    signIndex: opts.signIndex,
    sign: SIGNS[opts.signIndex],
    degreeInSign: opts.degreeInSign,
    dms: `${Math.floor(opts.degreeInSign)}°00'00"`,
    nakshatra: opts.nakshatra || 'Ashwini',
    nakshatraIndex: 0,
    nakshatraLord: 'Ketu',
    pada: opts.pada || 1,
    subLord: 'Venus',
    subSubLord: 'Sun',
    isRetrograde: Boolean(opts.isRetrograde),
    house,
    dignity: 'Neutral',
  };
}

function makeSyntheticChart(
  ascSignIndex: number,
  ascDeg: number,
  planetSpecs: Array<{
    name: string;
    signIndex: number;
    degreeInSign: number;
    nakshatra?: string;
    pada?: number;
    isRetrograde?: boolean;
  }>
): CompiledChartData {
  const asc = makePlanet({
    name: 'Ascendant',
    signIndex: ascSignIndex,
    degreeInSign: ascDeg,
    ascSignIndex,
    nakshatra: 'Ashwini',
    pada: 1,
  });
  const planets: PlanetPosition[] = [
    asc,
    ...planetSpecs.map((spec) =>
      makePlanet({
        ...spec,
        ascSignIndex,
      })
    ),
  ];

  const base: CompiledChartData = {
    meta: {
      name: 'PhaseB1Synthetic',
      birthDate: '1991-06-15',
      birthTime: '08:30:00',
      location: {
        latitude: 28.6139,
        longitude: 77.209,
        timezoneOffset: 5.5,
        locationLabel: 'Delhi, India',
      },
      ayanamsha: 'Lahiri',
      generatedAt: '2025-01-01T00:00:00.000Z',
    },
    planets,
    vargas: {},
    vimshottari: {
      currentStack: {
        mahadasha: 'Venus',
        antardasha: 'Sun',
        pratyantardasha: 'Moon',
        mdEnd: '2030-01-01',
        adEnd: '2026-01-01',
        pdEnd: '2025-07-01',
      },
      timeline: [],
    },
    jaimini: { karakas: [], karakamshaSign: 'Aries', arudhaPadas: [] },
    kp: { cusps: [], significators: [] },
    ashtakavarga: { bhinna: {}, sarva: new Array(12).fill(28), totalBindus: 336 },
    yogas: [],
  };

  return enrichCompiledChart(base).chartJson;
}

console.log('=== Phase B1 Verification Suite (VERIFIED_OFFLINE) ===\n');

// ---------------------------------------------------------------------------
// 1. Exact Classical Boundary & Rule Fixes
// ---------------------------------------------------------------------------
console.log('1. Checking exact Gandanta, Mahapurusha Kendra, Pushkara, Mrityu Bhaga & Graha Yuddha...');

// 1a. Exact Gandanta junctions (26°40'–30°00' Water / 0°00'–3°20' Fire)
assert.equal(isGandantaDegree(3, 26.65), false, 'Cancer 26°39\' should NOT be Gandanta');
assert.equal(isGandantaDegree(3, 26.68), true, 'Cancer 26°40\'48" MUST be Gandanta');
assert.equal(isGandantaDegree(7, 28.5), true, 'Scorpio 28°30\' MUST be Gandanta');
assert.equal(isGandantaDegree(11, 29.9), true, 'Pisces 29°54\' MUST be Gandanta');
assert.equal(isGandantaDegree(0, 3.3), true, 'Aries 3°18\' MUST be Gandanta');
assert.equal(isGandantaDegree(0, 3.35), false, 'Aries 3°21\' should NOT be Gandanta');
assert.equal(isGandantaDegree(4, 15.0), false, 'Middle Leo 15° MUST NOT be Gandanta');
assert.equal(isGandantaDegree(3, 15.0), false, 'Middle Cancer 15° MUST NOT be Gandanta');
assert.equal(isGandantaDegree(1, 29.9), false, 'Taurus 29°54\' (Earth) is Sandhi, NOT Gandanta');
assert.equal(isGandantaDegree(2, 0.2), false, 'Gemini 0°12\' (Air) is Sandhi, NOT Gandanta');

// Check caution_note does NOT mislabel non-Gandanta Sandhi as Gandanta
const nonGandantaSandhiChart = makeSyntheticChart(5, 0.35, [
  { name: 'Sun', signIndex: 2, degreeInSign: 15 },
  { name: 'Moon', signIndex: 1, degreeInSign: 15 },
  { name: 'Mars', signIndex: 0, degreeInSign: 15 },
  { name: 'Mercury', signIndex: 2, degreeInSign: 18 },
  { name: 'Jupiter', signIndex: 8, degreeInSign: 15 },
  { name: 'Venus', signIndex: 6, degreeInSign: 15 },
  { name: 'Saturn', signIndex: 9, degreeInSign: 15 },
  { name: 'Rahu', signIndex: 10, degreeInSign: 15 },
  { name: 'Ketu', signIndex: 4, degreeInSign: 15 },
]);
const sandhiDossier = buildNatalTruthDossierLayerA(nonGandantaSandhiChart);
assert.equal(sandhiDossier.ascendant_fact?.isSandhi, true);
assert.equal(sandhiDossier.ascendant_fact?.isGandanta, false);
assert.ok(
  !String(sandhiDossier.birth_time_sensitivity.caution_note || '')
    .toLowerCase()
    .includes('gandanta'),
  'Non-Gandanta Lagna sandhi must NOT mention Gandanta junction'
);

const trueGandantaChart = makeSyntheticChart(3, 29.1, [
  { name: 'Sun', signIndex: 2, degreeInSign: 15 },
  { name: 'Moon', signIndex: 1, degreeInSign: 15 },
  { name: 'Mars', signIndex: 0, degreeInSign: 15 },
  { name: 'Mercury', signIndex: 2, degreeInSign: 18 },
  { name: 'Jupiter', signIndex: 8, degreeInSign: 15 },
  { name: 'Venus', signIndex: 6, degreeInSign: 15 },
  { name: 'Saturn', signIndex: 9, degreeInSign: 15 },
  { name: 'Rahu', signIndex: 10, degreeInSign: 15 },
  { name: 'Ketu', signIndex: 4, degreeInSign: 15 },
]);
const trueGandantaDossier = buildNatalTruthDossierLayerA(trueGandantaChart);
assert.equal(trueGandantaDossier.ascendant_fact?.isGandanta, true);
assert.ok(
  String(trueGandantaDossier.birth_time_sensitivity.caution_note || '')
    .toLowerCase()
    .includes('gandanta'),
  'True Cancer 29° Lagna MUST mention Gandanta junction'
);

// 1b. Pancha Mahapurusha strictly requires Kendra (1, 4, 7, 10) — never 6, 8, 9, 12
// Aries Ascendant (0), Exalted Mars in Capricorn (9 -> House 10): MUST trigger Ruchaka
const ruchakaChart = makeSyntheticChart(0, 12, [
  { name: 'Sun', signIndex: 1, degreeInSign: 15 },
  { name: 'Moon', signIndex: 1, degreeInSign: 20 },
  { name: 'Mars', signIndex: 9, degreeInSign: 15 }, // H10 Exalted
  { name: 'Mercury', signIndex: 2, degreeInSign: 15 },
  { name: 'Jupiter', signIndex: 3, degreeInSign: 15 },
  { name: 'Venus', signIndex: 6, degreeInSign: 15 },
  { name: 'Saturn', signIndex: 10, degreeInSign: 15 },
  { name: 'Rahu', signIndex: 4, degreeInSign: 10 },
  { name: 'Ketu', signIndex: 10, degreeInSign: 10 },
]);
const ruchakaYogas = computeMajorYogas(ruchakaChart.planets);
assert.ok(
  ruchakaYogas.some((y) => y.name.includes('Ruchaka')),
  'Exalted Mars in H10 Kendra must trigger Ruchaka Mahapurusha Yoga'
);

// Aquarius Ascendant (10), Exalted Mars in Capricorn (9 -> House 12 Dusthana): MUST NOT trigger Ruchaka!
const mars12Chart = makeSyntheticChart(10, 12, [
  { name: 'Sun', signIndex: 1, degreeInSign: 15 },
  { name: 'Moon', signIndex: 2, degreeInSign: 10 },
  { name: 'Mars', signIndex: 9, degreeInSign: 15 }, // H12 Exalted
  { name: 'Mercury', signIndex: 4, degreeInSign: 10 },
  { name: 'Jupiter', signIndex: 5, degreeInSign: 10 },
  { name: 'Venus', signIndex: 7, degreeInSign: 10 },
  { name: 'Saturn', signIndex: 8, degreeInSign: 10 },
  { name: 'Rahu', signIndex: 3, degreeInSign: 10 },
  { name: 'Ketu', signIndex: 9, degreeInSign: 10 },
]);
assert.ok(
  !computeMajorYogas(mars12Chart.planets).some((y) => y.name.includes('Ruchaka')),
  'Exalted Mars in H12 Dusthana MUST NOT trigger Ruchaka'
);

// Gemini Ascendant (2), Own-Sign Mars in Scorpio (7 -> House 6): MUST NOT trigger Ruchaka!
const mars6Chart = makeSyntheticChart(2, 12, [
  { name: 'Sun', signIndex: 0, degreeInSign: 15 },
  { name: 'Moon', signIndex: 1, degreeInSign: 10 },
  { name: 'Mars', signIndex: 7, degreeInSign: 15 }, // H6 Own Sign
  { name: 'Mercury', signIndex: 3, degreeInSign: 10 },
  { name: 'Jupiter', signIndex: 4, degreeInSign: 10 },
  { name: 'Venus', signIndex: 6, degreeInSign: 10 },
  { name: 'Saturn', signIndex: 8, degreeInSign: 10 },
  { name: 'Rahu', signIndex: 9, degreeInSign: 10 },
  { name: 'Ketu', signIndex: 3, degreeInSign: 10 },
]);
assert.ok(
  !computeMajorYogas(mars6Chart.planets).some((y) => y.name.includes('Ruchaka')),
  'Own-Sign Mars in H6 MUST NOT trigger Ruchaka'
);

// 1c. Pushkara Navamsha, Pushkara Bhaga, Mrityu Bhaga & Graha Yuddha
const pk21 = checkPushkaraStatus(0, 21.0); // Aries 21° -> Pushkara Bhaga + 7th Navamsha (Libra)
assert.equal(pk21.isPushkaraBhaga, true);
assert.equal(pk21.isPushkaraNavamsha, true);
const pk22 = checkPushkaraStatus(0, 22.0); // Aries 22° -> still in 7th Navamsha (20°-23°20'), outside 1° Bhaga orb? Wait 22-21=1.0 -> checkPushkaraStatus uses <=1.0? Let's test 22.5°!
assert.equal(checkPushkaraStatus(0, 22.5).isPushkaraNavamsha, true);
assert.equal(checkPushkaraStatus(0, 22.5).isPushkaraBhaga, false);
assert.equal(checkPushkaraStatus(0, 10.0).isPushkaraNavamsha, false);

assert.equal(checkMrityuBhaga('Sun', 0, 20.0).isMrityuBhaga, true);
assert.equal(checkMrityuBhaga('Sun', 0, 15.0).isMrityuBhaga, false);
assert.equal(checkMrityuBhaga('Ascendant', 0, 1.0).isMrityuBhaga, true);

const warChart = makeSyntheticChart(1, 14, [
  { name: 'Sun', signIndex: 2, degreeInSign: 15, nakshatra: 'Ardra', pada: 3 },
  { name: 'Moon', signIndex: 3, degreeInSign: 15, nakshatra: 'Pushya', pada: 4 },
  { name: 'Mars', signIndex: 4, degreeInSign: 15.2, nakshatra: 'Purva Phalguni', pada: 1 },
  { name: 'Venus', signIndex: 4, degreeInSign: 15.8, nakshatra: 'Purva Phalguni', pada: 1 }, // 0.6° war with Mars
  { name: 'Mercury', signIndex: 2, degreeInSign: 15.4, nakshatra: 'Ardra', pada: 3 }, // Sun + Mercury is Combustion, NOT Graha Yuddha
  { name: 'Jupiter', signIndex: 9, degreeInSign: 14, nakshatra: 'Shravana', pada: 2 },
  { name: 'Saturn', signIndex: 6, degreeInSign: 21, nakshatra: 'Swati', pada: 4 }, // Yogakaraka for Taurus Lagna
  { name: 'Rahu', signIndex: 0, degreeInSign: 21, nakshatra: 'Bharani', pada: 3 }, // Pushkara Aries 21°
  { name: 'Ketu', signIndex: 6, degreeInSign: 21, nakshatra: 'Swati', pada: 4 },
]);
const warPairs = computeGrahaYuddhaPairs(warChart.planets);
assert.equal(warPairs.length, 1);
assert.deepEqual(warPairs[0].planets, ['Mars', 'Venus']);
const warConds = computePlanetaryConditions(warChart.planets, warChart.vargas);
const marsCond = warConds.find((c) => c.planet === 'Mars');
assert.equal(marsCond?.inGrahaYuddha, true);
assert.deepEqual(marsCond?.grahaYuddhaWith, ['Venus']);
const mercCond = warConds.find((c) => c.planet === 'Mercury');
assert.equal(mercCond?.isCombust, true);
assert.equal(mercCond?.inGrahaYuddha, false);
assert.ok(typeof mercCond?.sunSeparationDeg === 'number' && mercCond.sunSeparationDeg < 1.0);

console.log('   ✔ Boundary & rule checks passed.');

// ---------------------------------------------------------------------------
// 2. Full Vimshottari 3-Level Hydration Guarantee (MD -> AD -> PD)
// ---------------------------------------------------------------------------
console.log('2. Checking full 3-level Vimshottari hydration in enrichCompiledChart...');
const sampleFixturePath = path.join(FIXTURES_DIR, 'chris-new-birth-chart_c00320ea.json');
const rawSample = JSON.parse(fs.readFileSync(sampleFixturePath, 'utf8')) as CompiledChartData;
const strippedLegacy: CompiledChartData = JSON.parse(JSON.stringify(rawSample));
// Simulate legacy 2-level Vimshottari (ADs missing PD children)
for (const md of strippedLegacy.vimshottari.timeline) {
  if (Array.isArray(md.children)) {
    for (const ad of md.children) {
      delete ad.children;
    }
  }
}
const rehydrated = enrichCompiledChart(strippedLegacy);
assert.equal(rehydrated.wasEnriched, true, 'Legacy 2-level Vimshottari must trigger hydration');
assert.ok(rehydrated.chartJson.vimshottari.timeline.length > 0);
for (const md of rehydrated.chartJson.vimshottari.timeline) {
  assert.ok(Array.isArray(md.children) && md.children.length > 0, `MD ${md.lord} needs ADs`);
  for (const ad of md.children!) {
    assert.ok(
      Array.isArray(ad.children) && ad.children.length > 0 && ad.children[0].level === 'pratyantardasha',
      `AD ${md.lord}/${ad.lord} must have populated PD children`
    );
  }
}
console.log('   ✔ Full MD -> AD -> PD hydration guaranteed.');

// ---------------------------------------------------------------------------
// 3. NatalTruthDossierLayerA Relational Graph & Offline Telemetry across Fixtures
// ---------------------------------------------------------------------------
console.log('3. Auditing NatalTruthDossierLayerA relational graph & benchmarking fixtures (VERIFIED_OFFLINE)...');
const fixtureFiles = fs.readdirSync(FIXTURES_DIR).filter((f) => f.endsWith('.json')).sort();
assert.ok(fixtureFiles.length >= 3, 'Expected at least 3 chart fixtures');

const telemetryRows: Array<{
  fixture: string;
  enrichMs: number;
  dossierMs: number;
  matcherMs: number;
  chartBytes: number;
  layerABytes: number;
}> = [];

for (const file of fixtureFiles) {
  const fullPath = path.join(FIXTURES_DIR, file);
  const raw = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as CompiledChartData;

  const t0 = performance.now();
  const enriched = enrichCompiledChart(raw);
  const t1 = performance.now();
  const layerA = buildNatalTruthDossierLayerA(enriched.chartJson);
  const t2 = performance.now();
  const factsFromBoth = extractVedicChartFacts(enriched.chartJson, layerA);
  const factsChartOnly = extractVedicChartFacts(enriched.chartJson);
  const t3 = performance.now();

  assert.ok(layerA.ascendant_fact?.factRef === 'fact:ascendant');
  assert.equal(layerA.ascendant_fact?.sourceChart, 'D1');
  assert.equal(layerA.planetary_facts?.length, 9, `${file}: expected 9 planetary_facts`);

  for (const pf of layerA.planetary_facts!) {
    assert.ok(pf.factRef.startsWith('fact:planet:'));
    assert.equal(pf.sourceChart, 'D1');
    assert.ok(pf.signDispositor && pf.nakshatraDispositor);
    assert.ok(pf.deeptaadiAvastha.length > 0);
    if (pf.planet === 'Rahu' || pf.planet === 'Ketu') {
      assert.equal(pf.shadbalaVirupas, null, `${pf.planet} shadbala must remain null`);
      assert.equal(pf.ashtakavargaBindusTotal, null, `${pf.planet} AV must remain null`);
    }
  }

  assert.equal(layerA.house_lordships?.length, 12, `${file}: expected 12 house_lordships`);
  assert.ok(layerA.aspects_matrix && layerA.aspects_matrix.planet_to_house.length > 0);

  const counts = layerA.elemental_guna_modality_counts!;
  assert.equal(counts.scope, 'ascendant_and_9_planets');
  assert.equal(
    counts.elements.Fire + counts.elements.Earth + counts.elements.Air + counts.elements.Water,
    10
  );
  assert.equal(
    counts.modalities.Movable + counts.modalities.Fixed + counts.modalities.Dual,
    10
  );
  assert.equal(counts.gunas.Sattva + counts.gunas.Rajas + counts.gunas.Tamas, 10);

  // Cross-divisional D1 lord in vargas
  assert.ok((layerA.d1_lord_in_varga_house?.length || 0) >= 60);
  // Varga lord -> D1 Nakshatra strictly labeled sourceChart: 'D1'
  assert.ok((layerA.varga_lord_d1_nakshatra?.length || 0) === 24);
  for (const row of layerA.varga_lord_d1_nakshatra!) {
    assert.equal(row.sourceChart, 'D1');
  }
  // Ensure D9 placements do NOT fabricate nakshatra/pada/degreeInSign
  for (const d9p of enriched.chartJson.vargas?.D9?.placements || []) {
    const rec = d9p as unknown as Record<string, unknown>;
    assert.equal(rec.nakshatra, undefined, 'D9 must never fabricate nakshatra');
    assert.equal(rec.pada, undefined, 'D9 must never fabricate pada');
    assert.equal(rec.degreeInSign, undefined, 'D9 must never fabricate degreeInSign');
  }

  // 7 Jaimini Karakas mapped across D1, D9, Karakamsha
  assert.equal(layerA.karaka_placements?.karakas.length, 7);
  assert.ok(
    layerA.fact_index &&
      typeof layerA.fact_index['fact:ascendant'] === 'string' &&
      layerA.fact_index['fact:ascendant'].length > 0
  );
  assert.ok(typeof layerA.fact_index['fact:planet:sun'] === 'string');

  // Consistency between chart-only vs chart+layerA extractVedicChartFacts
  assert.equal(factsFromBoth.d1LordInVargaHouse.length, factsChartOnly.d1LordInVargaHouse.length);
  assert.equal(factsFromBoth.vargaLordD1Nakshatra.length, factsChartOnly.vargaLordD1Nakshatra.length);
  assert.equal(factsFromBoth.karakaPlacements.length, factsChartOnly.karakaPlacements.length);

  telemetryRows.push({
    fixture: file,
    enrichMs: Number((t1 - t0).toFixed(3)),
    dossierMs: Number((t2 - t1).toFixed(3)),
    matcherMs: Number((t3 - t2).toFixed(3)),
    chartBytes: Buffer.byteLength(JSON.stringify(enriched.chartJson), 'utf8'),
    layerABytes: Buffer.byteLength(JSON.stringify(layerA), 'utf8'),
  });
}

console.table(telemetryRows);
console.log('   ✔ Layer A relational graph & offline benchmarks verified.');

// ---------------------------------------------------------------------------
// 4. Compound Relational Matcher Clauses & Parivartana Taxonomy Discovery
// ---------------------------------------------------------------------------
console.log('4. Testing generic compound matcher clauses & Parivartana browse categories...');

const chrisChart = enrichCompiledChart(rawSample);
const chrisDossier = buildNatalTruthDossierLayerA(chrisChart.chartJson);
const chrisFacts = extractVedicChartFacts(chrisChart.chartJson, chrisDossier);

// Pick real deterministic facts from chrisChart & build a contrasting chart where they differ
const sampleD1H7InD9 = chrisFacts.d1LordInVargaHouse.find(
  (x) => x.d1House === 7 && x.varga === 'D9'
);
assert.ok(sampleD1H7InD9, 'Expected D1 7th lord in D9 entry on chris fixture');

const sampleD9H7D1Nak = chrisFacts.vargaLordD1Nakshatra.find(
  (x) => x.varga === 'D9' && x.vargaHouse === 7
);
assert.ok(sampleD9H7D1Nak, 'Expected D9 7th lord D1 Nakshatra entry on chris fixture');

const sampleAk = chrisFacts.karakaPlacements.find((k) => k.code === 'AK');
assert.ok(sampleAk, 'Expected AK entry on chris fixture');

const contrastChart = mars12Chart;
const contrastFacts = extractVedicChartFacts(contrastChart);

function makeVideo(clauses: KnowledgeApplicabilityClause[]): Pick<
  EligibleVideoRow,
  'publication_status' | 'applicability_json' | 'content_channel' | 'is_short' | 'is_horoscope_or_ephemeral'
> {
  return {
    publication_status: 'approved',
    content_channel: 'personal_chart',
    is_short: false,
    is_horoscope_or_ephemeral: false,
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'mixed',
      requiredClauses: clauses,
    },
  };
}

// 4a. cross_varga_lord
const crossVargaVideo = makeVideo([
  {
    kind: 'cross_varga_lord',
    lordOfHouse: 7,
    targetVarga: 'D9',
    vargaHouse: sampleD1H7InD9.vargaHouse,
    sign: sampleD1H7InD9.vargaSign,
  },
]);
assert.equal(doesVideoSatisfyChart(crossVargaVideo, chrisFacts), true);
assert.equal(
  evaluateClauseAgainstChart(
    {
      kind: 'cross_varga_lord',
      lordOfHouse: 7,
      targetVarga: 'D9',
      vargaHouse: ((sampleD1H7InD9.vargaHouse % 12) + 1),
    },
    chrisFacts
  ),
  false
);

// 4b. varga_lord_d1_nakshatra
const vargaLordNakVideo = makeVideo([
  {
    kind: 'varga_lord_d1_nakshatra',
    divisionalChart: 'D9',
    lordOfHouse: 7,
    nakshatra: sampleD9H7D1Nak.d1Nakshatra,
    pada: sampleD9H7D1Nak.d1Pada,
  },
]);
assert.equal(doesVideoSatisfyChart(vargaLordNakVideo, chrisFacts), true);
assert.equal(
  evaluateClauseAgainstChart(
    {
      kind: 'varga_lord_d1_nakshatra',
      divisionalChart: 'D9',
      lordOfHouse: 7,
      nakshatra: sampleD9H7D1Nak.d1Nakshatra === 'Ashwini' ? 'Bharani' : 'Ashwini',
    },
    chrisFacts
  ),
  false
);

// 4c. karaka_in_varga (must allow D9 house/sign and reject fabricated D9 nakshatra!)
const karakaVideo = makeVideo([
  {
    kind: 'karaka_in_varga',
    karakaCode: 'AK',
    targetVarga: 'D9',
    vargaHouse: sampleAk.d9House,
    sign: sampleAk.d9Sign,
  },
]);
assert.equal(doesVideoSatisfyChart(karakaVideo, chrisFacts), true);
assert.equal(
  evaluateClauseAgainstChart(
    {
      kind: 'karaka_in_varga',
      karakaCode: 'AK',
      targetVarga: 'D9',
      sign: sampleAk.d9Sign,
      nakshatra: sampleAk.d1Nakshatra, // MUST fail closed on D9!
    },
    chrisFacts
  ),
  false,
  'karaka_in_varga on D9 MUST reject nakshatra queries (no fabricated D9 nakshatras)'
);
assert.equal(
  evaluateClauseAgainstChart(
    {
      kind: 'karaka_in_varga',
      karakaCode: 'AK',
      targetVarga: 'KARAKAMSHA',
      sign: sampleAk.karakamshaSign,
    },
    chrisFacts
  ),
  true
);

// 4d. aspect_relationship (directed + mutual)
const warFacts = extractVedicChartFacts(warChart);
// Jupiter in Capricorn (H9) and Moon in Cancer (H3): 7th mutual aspect!
assert.equal(
  evaluateClauseAgainstChart(
    {
      kind: 'aspect_relationship',
      planet: 'Jupiter',
      targetPlanet: 'Moon',
      mutualAspect: true,
    },
    warFacts
  ),
  true
);
assert.equal(
  evaluateClauseAgainstChart(
    {
      kind: 'aspect_relationship',
      planet: 'Sun',
      targetPlanet: 'Mars',
      mutualAspect: true,
    },
    warFacts
  ),
  false
);

// 4e. special_condition (pushkara, graha_yuddha, functionalRole)
assert.equal(
  evaluateClauseAgainstChart(
    { kind: 'special_condition', planet: 'Mars', planetCondition: 'graha_yuddha' },
    warFacts
  ),
  true
);
assert.equal(
  evaluateClauseAgainstChart(
    { kind: 'special_condition', planet: 'Saturn', functionalRole: 'yogakaraka' },
    warFacts // Taurus Lagna -> Saturn is Yogakaraka!
  ),
  true
);
assert.equal(
  evaluateClauseAgainstChart(
    { kind: 'special_condition', planet: 'Saturn', functionalRole: 'yogakaraka' },
    contrastFacts // Aquarius Lagna -> Saturn is Lagna lord, NOT classically flagged Yogakaraka (Venus is Yogakaraka for Taurus/Libra, Mars for Cancer/Leo)
  ),
  false
);
assert.equal(
  evaluateClauseAgainstChart(
    { kind: 'special_condition', planet: 'Rahu', planetCondition: 'pushkara_navamsha' },
    warFacts // Rahu in Aries 21° (Fire 7th Navamsha) -> Pushkara Navamsha!
  ),
  true
);
assert.equal(
  evaluateClauseAgainstChart(
    { kind: 'special_condition', planet: 'Saturn', planetCondition: 'pushkara_navamsha' },
    warFacts // Saturn in Libra 21° (Air 7th Navamsha; Air Pushkara is 6th/8th) -> false!
  ),
  false
);
const mrityuFacts = extractVedicChartFacts(
  makeSyntheticChart(0, 1.0, [
    { name: 'Sun', signIndex: 0, degreeInSign: 20.0 },
    { name: 'Moon', signIndex: 1, degreeInSign: 15.0 },
    { name: 'Mars', signIndex: 2, degreeInSign: 15.0 },
    { name: 'Mercury', signIndex: 3, degreeInSign: 15.0 },
    { name: 'Jupiter', signIndex: 4, degreeInSign: 15.0 },
    { name: 'Venus', signIndex: 5, degreeInSign: 15.0 },
    { name: 'Saturn', signIndex: 6, degreeInSign: 15.0 },
    { name: 'Rahu', signIndex: 7, degreeInSign: 15.0 },
    { name: 'Ketu', signIndex: 1, degreeInSign: 15.0 },
  ])
);
assert.equal(
  evaluateClauseAgainstChart(
    { kind: 'special_condition', planet: 'Sun', planetCondition: 'mrityu_bhaga' },
    mrityuFacts // Sun at Aries 20° -> classical Mrityu Bhaga!
  ),
  true
);
assert.equal(
  evaluateClauseAgainstChart(
    { kind: 'special_condition', planet: 'Moon', planetCondition: 'mrityu_bhaga' },
    mrityuFacts // Moon at Taurus 15° (MB is 12°) -> false!
  ),
  false
);

// 4f. Parivartana Yoga discoverable under BOTH 'yogas' and 'special_placements'
const parivartanaChart = makeSyntheticChart(0, 12, [
  { name: 'Sun', signIndex: 1, degreeInSign: 15 }, // Venus's Taurus
  { name: 'Venus', signIndex: 4, degreeInSign: 15 }, // Sun's Leo -> Sun-Venus Parivartana!
  { name: 'Moon', signIndex: 2, degreeInSign: 15 },
  { name: 'Mars', signIndex: 0, degreeInSign: 15 },
  { name: 'Mercury', signIndex: 5, degreeInSign: 15 },
  { name: 'Jupiter', signIndex: 8, degreeInSign: 15 },
  { name: 'Saturn', signIndex: 9, degreeInSign: 15 },
  { name: 'Rahu', signIndex: 10, degreeInSign: 15 },
  { name: 'Ketu', signIndex: 4, degreeInSign: 10 },
]);
const parivartanaFacts = extractVedicChartFacts(parivartanaChart);
assert.equal(parivartanaFacts.hasParivartana, true);
const libraries: KnowledgeLibraryRecord[] = buildMasterAstrologicalTaxonomy().map((def, idx) => ({
  id: `00000000-0000-4000-9000-${String(idx + 1).padStart(12, '0')}`,
  slug: def.slug,
  title: def.title,
  subtitle: def.subtitle,
  category: def.category,
  tradition: def.tradition,
  life_areas: def.life_areas,
  match_spec_json: def.match_spec_json,
  aliases: def.aliases,
  search_keywords: def.search_keywords,
  parent_slug: def.parent_slug ?? null,
  collection_scope: 'placement',
  theme_group: null,
  cover_accent: null,
  is_system_generated: def.is_system_generated ?? true,
  is_active: true,
  editorial_notes: def.editorial_notes ?? '',
  sort_order: def.sort_order,
  created_at: '2025-01-01T00:00:00Z',
  updated_at: '2025-01-01T00:00:00Z',
}));
const matchedLibs = matchLibrariesToChartFacts(libraries, parivartanaFacts, 'vedic');
const parivartanaMatch = matchedLibs.find((m) => m.library.slug === 'vedic-parivartana-yoga');
assert.ok(parivartanaMatch, 'Expected vedic-parivartana-yoga to match Parivartana chart');
assert.ok(
  parivartanaMatch.myChartCategories.includes('yogas'),
  'Parivartana MUST be discoverable under Yogas browse category'
);
assert.ok(
  parivartanaMatch.myChartCategories.includes('special_placements'),
  'Parivartana MUST remain discoverable under Special Placements browse category'
);

// Verify assembleDiscoveryView surfaces 'yogas' tab with Parivartana video
const parivartanaVideo: EligibleVideoRow = {
  id: '00000000-0000-4000-8000-000000000901',
  youtube_video_id: 'parivartana_test',
  title: 'Sun-Venus Parivartana Yoga Explained',
  thumbnail_url: 'https://example.com/thumb.jpg',
  duration_sec: 420,
  channel_id: 'ch1',
  channel_title: 'Cosmic Test',
  published_at: '2025-01-01T00:00:00Z',
  publication_status: 'approved',
  classification_status: 'clear',
  classification_evidence_json: {},
  editorial_manual_lock: false,
  content_channel: 'personal_chart',
  is_short: false,
  is_horoscope_or_ephemeral: false,
  created_at: '2025-01-01T00:00:00Z',
  updated_at: '2025-01-01T00:00:00Z',
};
const discovery = assembleDiscoveryView({
  matchedLibraries: matchedLibs,
  allActiveLibraries: libraries,
  videosById: new Map([[parivartanaVideo.id, parivartanaVideo]]),
  linksByLibraryId: new Map([
    [
      parivartanaMatch.library.id,
      [
        {
          video_id: parivartanaVideo.id,
          library_id: parivartanaMatch.library.id,
          teaching_scope: 'direct',
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_rank: 1,
          is_recommended_start: true,
          timestamps_json: [],
        },
      ],
    ],
  ]),
  facts: parivartanaFacts,
  watchLaterSet: new Set(),
  favouriteSet: new Set(),
  watchedSet: new Set(),
  lens: 'my_chart',
  activeCategory: 'yogas',
  activeTopicSlug: null,
  searchQuery: '',
  seed: 'phase-b1-test',
});
assert.ok(
  discovery.categories.some((c) => c.key === 'yogas'),
  'Yogas browse tab must appear when Parivartana video is linked'
);
assert.ok(
  discovery.librarySections.some((s) => s.slug === 'vedic-parivartana-yoga'),
  'Filtering by yogas category must return vedic-parivartana-yoga'
);

console.log('   ✔ Compound clauses & Parivartana Yogas browse discovery verified.');

// ---------------------------------------------------------------------------
// 5. POST /api/profiles Decoupling Verification (Zero synchronous dossier/AI)
// ---------------------------------------------------------------------------
console.log('5. Verifying POST /api/profiles decoupling...');
const profilesRouteSrc = fs.readFileSync(
  path.resolve(__dirname, '..', 'server', 'routes', 'profiles.ts'),
  'utf8'
);
const postStart = profilesRouteSrc.indexOf("router.post('/', requireAuth");
const nextPatchStart = profilesRouteSrc.indexOf("router.patch('/:id', requireAuth", postStart);
assert.ok(postStart > 0 && nextPatchStart > postStart);
const postBody = profilesRouteSrc.slice(postStart, nextPatchStart);
assert.ok(
  !postBody.includes('compileNatalTruthDossier'),
  'POST /api/profiles MUST NOT run synchronous compileNatalTruthDossier'
);
assert.ok(
  !postBody.includes('includeNarrativeKernel'),
  'POST /api/profiles MUST NOT pass includeNarrativeKernel / run AI calls'
);
assert.ok(
  postBody.includes('scheduleBackgroundTask'),
  'POST /api/profiles must wrap background transit warmup with scheduleBackgroundTask'
);
console.log('   ✔ POST /api/profiles is decoupled cleanly.');

// Silence unused type import warning if any
void ({} as ExtractedVedicChartFacts);
void getLagnaFunctionalRoles;
void computeVimshottariTimeline;

console.log('\nALL PHASE B1 VERIFICATION CHECKS PASSED [VERIFIED_OFFLINE].');
