import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildAskCouncilUrl,
  buildExploreVideosUrl,
  buildTimelineWithAges,
  computeAgeAtDate,
  computePeriodProgress,
  dateIsoFromTimelineProgress,
  extractCompactPrimaryDashaSummary,
  extractPlanetDashaInsight,
  resolveDashaAtDate,
  timelineProgressFromDateIso,
  type ChartJsonLike,
} from '../lib/vimshottariHelpers';
import {
  PREVIEW_CHART_JSON,
  PREVIEW_NATAL_DOSSIER_V3,
  PREVIEW_PROFILES,
} from '../components/app/previewFixtures';
import { PREVIEW_HOME_SUMMARY } from '../components/app/miniAppsClientData';
import {
  NINE_GRAHAS,
  buildChartInsightsViewModel,
} from '../lib/chartInsightsViewModel';
import {
  buildNatalTruthDossierLayerA,
  verifyInsightsBundleGate2,
  verifyInsightsInvestigationGate1,
} from '../server/services/natalDossier';
import type { CompiledChartJson } from '../components/app/ChartViewer';
import type { ChartInsightsDossierV3 } from '../components/app/ChartInsightsPage';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const FIXTURES_DIR = path.resolve(__dirname, 'fixtures', 'charts');

function assertNoNodeImports(relPath: string): void {
  const src = fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
  assert.equal(
    /from\s+['"]node:/.test(src),
    false,
    `${relPath} must contain zero node:* built-in imports`
  );
}

async function run(): Promise<void> {
  console.log('=== Phase B3 Verification: Chart Insights + <VimshottariDashaExplorer /> ===');

  // 1. Worker / Browser Web-Purity Audit
  assertNoNodeImports('lib/vimshottariHelpers.ts');
  assertNoNodeImports('lib/chartInsightsViewModel.ts');
  assertNoNodeImports('components/app/dasha/VimshottariDashaExplorer.tsx');
  assertNoNodeImports('components/app/ChartInsightsPage.tsx');
  assertNoNodeImports('components/app/previewDossierFixture.ts');
  console.log('✓ Zero node:* imports across Phase B3 browser/Worker modules');

  // 2. Period progress half-open [startDate, endDate) semantics
  const pastProg = computePeriodProgress('2020-01-01', '2022-01-01', '2022-01-01');
  assert.equal(pastProg.status, 'past');
  assert.equal(pastProg.percentElapsed, 100);
  assert.equal(pastProg.daysRemaining, 0);

  const exactStartProg = computePeriodProgress('2024-01-01', '2025-01-01', '2024-01-01');
  assert.equal(exactStartProg.status, 'current');
  assert.equal(exactStartProg.percentElapsed, 0);
  assert.ok(exactStartProg.daysRemaining >= 365);

  const midProg = computePeriodProgress('2024-01-01', '2025-01-01', '2024-07-02');
  assert.equal(midProg.status, 'current');
  assert.ok(midProg.percentElapsed > 45 && midProg.percentElapsed < 55);

  const futureProg = computePeriodProgress('2030-01-01', '2035-01-01', '2026-06-01');
  assert.equal(futureProg.status, 'future');
  assert.equal(futureProg.percentElapsed, 0);
  assert.ok(futureProg.daysUntilStart > 1000);
  console.log('✓ Half-open [startDate, endDate) interval math verified');

  // 3. Multi-Chart Dasha Resolution & Timeline Model (Preview + Fixtures)
  const fixtureFiles = fs
    .readdirSync(FIXTURES_DIR)
    .filter((f) => f.endsWith('.json'));
  assert.ok(fixtureFiles.length >= 3, 'Expected at least 3 chart fixtures');

  const chartsToCheck: Array<{ label: string; chart: ChartJsonLike; birthDate: string }> = [
    {
      label: 'PREVIEW_CHART_JSON',
      chart: PREVIEW_CHART_JSON as unknown as ChartJsonLike,
      birthDate: PREVIEW_PROFILES[0].birth_date || '1991-06-14',
    },
  ];

  for (const file of fixtureFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, file), 'utf8')) as {
      chart_json?: ChartJsonLike;
      meta?: { birthDate?: string };
      vimshottari?: ChartJsonLike['vimshottari'];
    };
    const chart = (raw.chart_json || raw) as ChartJsonLike;
    if (chart?.vimshottari?.timeline?.length) {
      chartsToCheck.push({
        label: file,
        chart,
        birthDate: chart.meta?.birthDate || chart.vimshottari.timeline[0].startDate,
      });
    }
  }

  for (const item of chartsToCheck) {
    const timeline = item.chart.vimshottari?.timeline || [];
    assert.ok(timeline.length >= 5, `${item.label} should have Mahadasha segments`);

    // Timeline spans Birth to Age 80+
    const model = buildTimelineWithAges(timeline, item.birthDate, 85, '2026-12-10');
    assert.ok(model.segments.length >= 5, `${item.label} rendered segments >= 5`);
    const totalPct = model.segments.reduce((acc, s) => acc + s.widthPct, 0);
    assert.ok(
      totalPct > 99 && totalPct <= 100.5,
      `${item.label} segment widths sum to ~100% (got ${totalPct})`
    );
    assert.ok(
      model.ageMarkers.some((m) => m.age === 0 && m.label === 'Birth'),
      `${item.label} includes Birth marker`
    );
    assert.ok(
      model.ageMarkers.some((m) => m.age >= 80),
      `${item.label} covers Age 80+`
    );

    // Scrubber round-trip
    const midDateIso = dateIsoFromTimelineProgress(model, 500);
    const roundTrip = timelineProgressFromDateIso(model, midDateIso);
    assert.ok(Math.abs(roundTrip - 500) <= 2, `${item.label} scrubber round-trip accurate (${roundTrip})`);

    // Dasha resolution at mid-life
    const resolved = resolveDashaAtDate(timeline, midDateIso, '2026-12-10', item.birthDate);
    assert.ok(resolved.mahadasha?.lord, `${item.label} resolved MD`);
    assert.ok(resolved.antardasha?.lord, `${item.label} resolved AD`);
    assert.ok(resolved.pratyantardasha?.lord, `${item.label} resolved PD`);
    const age = computeAgeAtDate(item.birthDate, midDateIso);
    assert.ok(age !== null && age >= 35 && age <= 50, `${item.label} mid-window age reasonable (${age})`);

    // Rahu/Ketu ownedHouses must always be []
    const rahuInsight = extractPlanetDashaInsight('Rahu', item.chart);
    assert.equal(rahuInsight.ownedHouses.length, 0, `${item.label} Rahu owns 0 signs/houses`);
    const sunInsight = extractPlanetDashaInsight('Sun', item.chart);
    assert.equal(sunInsight.ownedHouses.length, 1, `${item.label} Sun owns exactly 1 house`);
  }
  console.log(`✓ Tested Dasha timeline, scrubber round-trip, and planet insights across ${chartsToCheck.length} charts`);

  // 4. Compact Home Summary Projection & Zero-Egress Audit
  const compact = extractCompactPrimaryDashaSummary({
    profileId: PREVIEW_PROFILES[0].id,
    profileName: PREVIEW_PROFILES[0].name,
    birthDate: PREVIEW_PROFILES[0].birth_date,
    chartJson: PREVIEW_CHART_JSON as unknown as ChartJsonLike,
    referenceDateIso: '2026-12-10',
  });
  assert.ok(compact, 'Compact summary must resolve');
  assert.ok(compact.mahadasha.lord.length > 0);
  assert.ok(compact.antardasha?.lord);
  assert.ok(compact.pratyantardasha?.lord);
  const compactBytes = Buffer.byteLength(JSON.stringify(compact), 'utf8');
  assert.ok(compactBytes < 2048, `Compact summary must stay < 2 KB (got ${compactBytes} bytes)`);
  assert.equal((compact as unknown as Record<string, unknown>).timeline, undefined);
  assert.equal((compact as unknown as Record<string, unknown>).chart_json, undefined);

  assert.ok(PREVIEW_HOME_SUMMARY.primaryDashaSummary, 'PREVIEW_HOME_SUMMARY.primaryDashaSummary must exist');
  assert.equal(PREVIEW_HOME_SUMMARY.primaryDashaSummary.profileId, PREVIEW_PROFILES[0].id);

  // Inspect server/routes/apps.ts for zero-egress & snapshot-independence invariants
  const appsRouteSrc = fs.readFileSync(path.join(ROOT_DIR, 'server/routes/apps.ts'), 'utf8');
  const homeSummaryStart = appsRouteSrc.indexOf("router.get('/home-summary'");
  const homeSummaryEnd = appsRouteSrc.indexOf("router.get('/:slug/readings'", homeSummaryStart);
  assert.ok(homeSummaryStart > 0 && homeSummaryEnd > homeSummaryStart, 'Found /home-summary handler');
  const homeSummarySlice = appsRouteSrc.slice(homeSummaryStart, homeSummaryEnd);
  assert.equal(
    homeSummarySlice.includes("select('*')"),
    false,
    '/home-summary must never call select(*)'
  );
  assert.equal(
    homeSummarySlice.includes('profile_analytical_snapshots'),
    false,
    '/home-summary must stay completely independent of profile_analytical_snapshots'
  );
  assert.equal(
    homeSummarySlice.includes('extractCompactPrimaryDashaSummary'),
    true,
    '/home-summary must use extractCompactPrimaryDashaSummary'
  );
  assert.equal(
    /return\s+res\.json\(\s*\{[\s\S]*chart_json/.test(homeSummarySlice),
    false,
    '/home-summary response JSON must never expose raw chart_json'
  );
  console.log(`✓ Zero-egress /home-summary verified (${compactBytes} bytes compact summary)`);

  // 5. Preview Dossier v3 + Routing + UI Constitution Checks
  assert.equal(PREVIEW_PROFILES[0].natal_dossier_version, 3);
  assert.equal(PREVIEW_NATAL_DOSSIER_V3.version, 3);
  const factIndex = PREVIEW_NATAL_DOSSIER_V3.layer_a.fact_index || {};
  assert.ok(Object.keys(factIndex).length >= 50, 'fact_index must contain rich Phase B1 citations');
  for (const pf of PREVIEW_NATAL_DOSSIER_V3.layer_a.planetary_facts || []) {
    assert.ok(factIndex[pf.factRef], `fact_index resolves ${pf.factRef}`);
  }
  for (const hl of PREVIEW_NATAL_DOSSIER_V3.layer_a.house_lordships || []) {
    assert.ok(factIndex[hl.factRef], `fact_index resolves ${hl.factRef}`);
  }

  // Deep link builder checks
  const councilUrl = buildAskCouncilUrl({
    profileId: 'prof-123',
    prompt: 'Analyze Moon Mahadasha',
    entityRef: 'md:Moon|ad:Jupiter',
  });
  assert.ok(councilUrl.startsWith('/app/chat?'));
  assert.ok(councilUrl.includes('pillar=council'));
  assert.ok(councilUrl.includes('new=1'));
  assert.ok(councilUrl.includes('profileId=prof-123'));
  assert.ok(councilUrl.includes('entityRef=md%3AMoon%7Cad%3AJupiter'));

  const videoUrl = buildExploreVideosUrl({
    profileId: 'prof-123',
    lens: 'my_chart',
    category: 'dashas',
    topic: 'Moon Mahadasha',
  });
  assert.ok(videoUrl.startsWith('/app/videos?'));
  assert.ok(videoUrl.includes('lens=my_chart'));
  assert.ok(videoUrl.includes('category=dashas'));

  // Shell, routing & form control compliance
  const layoutSrc = fs.readFileSync(path.join(ROOT_DIR, 'components/app/AppLayout.tsx'), 'utf8');
  const insightsNavMatches = layoutSrc.match(/to="\/app\/insights"/g) || [];
  assert.ok(
    insightsNavMatches.length >= 2,
    'AppLayout must render Chart Insights nav link in both desktop sidebar & mobile drawer'
  );

  const routesSrc = fs.readFileSync(path.join(ROOT_DIR, 'components/app/AppRoutes.tsx'), 'utf8');
  assert.ok(routesSrc.includes('path="insights"'), 'AppRoutes wires /app/insights');
  assert.ok(routesSrc.includes('path="insights/:profileId"'), 'AppRoutes wires /app/insights/:profileId');

  const insightsSrc = fs.readFileSync(path.join(ROOT_DIR, 'components/app/ChartInsightsPage.tsx'), 'utf8');
  assert.equal(/<select[\s>]/i.test(insightsSrc), false, 'ChartInsightsPage must never use raw <select>');
  assert.equal(/type=["']date["']/i.test(insightsSrc), false, 'ChartInsightsPage must never use raw <input type="date">');
  assert.ok(insightsSrc.includes('CustomSelect'), 'ChartInsightsPage uses CustomSelect');
  assert.ok(insightsSrc.includes('recompute-dossier'), 'ChartInsightsPage supports lazy v3 dossier generation');
  assert.ok(insightsSrc.includes('VimshottariDashaExplorer'), 'ChartInsightsPage embeds VimshottariDashaExplorer');

  const explorerSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'components/app/dasha/VimshottariDashaExplorer.tsx'),
    'utf8'
  );
  assert.equal(/<select[\s>]/i.test(explorerSrc), false, 'VimshottariDashaExplorer must never use raw <select>');
  assert.ok(explorerSrc.includes('overflow-x-auto'), 'Horizontal mobile scrolling ribbons present');

  const homeSrc = fs.readFileSync(path.join(ROOT_DIR, 'components/app/AppDashboardHome.tsx'), 'utf8');
  assert.ok(homeSrc.includes('VimshottariDashaExplorer'), 'Home Dashboard mounts VimshottariDashaExplorer');

  const viewerSrc = fs.readFileSync(path.join(ROOT_DIR, 'components/app/ChartViewer.tsx'), 'utf8');
  assert.ok(viewerSrc.includes('VimshottariDashaExplorer'), 'ChartViewer mounts VimshottariDashaExplorer');
  assert.ok(viewerSrc.includes('Jaimini Chara Dasha'), 'ChartViewer preserves Jaimini Chara Dasha');

  // 6. Phase 3 Consumer B2 Integration, Omitted Formations, Fixture Parity & Ask Council formationId checks
  const previewChartHealth = (
    PREVIEW_CHART_JSON as unknown as { planetaryHealth?: Array<{ planet: string; totalScore: number }> }
  ).planetaryHealth;
  assert.ok(Array.isArray(previewChartHealth), 'PREVIEW_CHART_JSON must include planetaryHealth');
  assert.equal(previewChartHealth.length, 9, 'PREVIEW_CHART_JSON.planetaryHealth must cover all 9 Grahas');

  assert.equal(PREVIEW_NATAL_DOSSIER_V3.methodology_version, 1, 'PREVIEW_NATAL_DOSSIER_V3 includes methodology_version');
  assert.ok(PREVIEW_NATAL_DOSSIER_V3.insights_investigation, 'PREVIEW_NATAL_DOSSIER_V3 includes insights_investigation');
  assert.ok(PREVIEW_NATAL_DOSSIER_V3.insights_bundle, 'PREVIEW_NATAL_DOSSIER_V3 includes insights_bundle');
  assert.ok(PREVIEW_NATAL_DOSSIER_V3.stage2_verification?.passed, 'PREVIEW_NATAL_DOSSIER_V3 includes passing stage2_verification');
  assert.ok(
    (PREVIEW_NATAL_DOSSIER_V3.insights_investigation?.hidden_weaknesses?.length ?? 0) >= 1,
    'PREVIEW_NATAL_DOSSIER_V3 includes hidden_weaknesses'
  );
  for (const ns of PREVIEW_NATAL_DOSSIER_V3.insights_bundle?.natural_strengths || []) {
    for (const ref of ns.citedFactRefs) {
      assert.ok(factIndex[ref], `insights_bundle natural_strength citedFactRef resolves: ${ref}`);
    }
  }
  for (const hw of PREVIEW_NATAL_DOSSIER_V3.insights_investigation?.hidden_weaknesses || []) {
    for (const ref of hw.citedFactRefs) {
      assert.ok(factIndex[ref], `insights_investigation hidden_weakness citedFactRef resolves: ${ref}`);
    }
  }

  const councilFormationUrl = buildAskCouncilUrl({
    profileId: 'prof-123',
    prompt: 'Analyze Raja Yoga',
    entityRef: 'fact:planet:jupiter',
    formationId: 'yoga_1',
  });
  assert.ok(councilFormationUrl.includes('entityRef=fact%3Aplanet%3Ajupiter'));
  assert.ok(councilFormationUrl.includes('formationId=yoga_1'));

  const overviewSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'components/app/insights/InsightsOverviewPanel.tsx'),
    'utf8'
  );
  const detailTabsSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'components/app/insights/InsightsDetailTabs.tsx'),
    'utf8'
  );
  const insightsCombinedSrc = [insightsSrc, overviewSrc, detailTabsSrc].join('\n');

  assert.ok(insightsSrc.includes('staleMethodology'), 'ChartInsightsPage handles staleMethodology from profile API');
  assert.ok(insightsSrc.includes('ai_investigated'), 'ChartInsightsPage renders AI Investigated truth badge');
  assert.ok(insightsCombinedSrc.includes('hidden_weaknesses'), 'Chart Insights renders hidden_weaknesses cards');
  assert.ok(insightsCombinedSrc.includes('graha_yuddha'), 'Chart Insights renders Graha Yuddha in Special Formations');
  assert.ok(insightsCombinedSrc.includes('mutual_aspects'), 'Chart Insights renders Mutual Aspects in Special Formations');
  assert.ok(insightsCombinedSrc.includes('Stellium'), 'Chart Insights derives and renders Stellium formations');
  assert.ok(insightsCombinedSrc.includes('formationId'), 'Chart Insights passes formationId to Ask Council URLs');
  assert.ok(insightsCombinedSrc.includes('insights_bundle'), 'Chart Insights consumes insights_bundle');
  assert.ok(insightsSrc.includes('text-base'), 'ChartInsightsPage enforces >=16px readable body prose');

  const chatSrc = fs.readFileSync(path.join(ROOT_DIR, 'components/app/ChatWorkspace.tsx'), 'utf8');
  assert.ok(chatSrc.includes("searchParams.get('formationId')"), 'ChatWorkspace reads formationId query parameter');
  assert.ok(chatSrc.includes("nextParams.delete('formationId')"), 'ChatWorkspace cleans up formationId query parameter');

  console.log('✓ Preview v3 dossier, Phase B2 insights wiring, Special Formations, formationId & 9-planet health checks passed');

  // 6B. Exact Preview Fixture Mathematical Parity (PREVIEW_NATAL_DOSSIER_V3 vs PREVIEW_CHART_JSON)
  const expectedPreviewLayerA = buildNatalTruthDossierLayerA(
    PREVIEW_CHART_JSON as unknown as Parameters<typeof buildNatalTruthDossierLayerA>[0],
    PREVIEW_PROFILES[0].life_context_json ?? null
  );
  assert.equal(
    PREVIEW_NATAL_DOSSIER_V3.layer_a.snapshot_scores.overall_natal_power_0_100,
    expectedPreviewLayerA.snapshot_scores.overall_natal_power_0_100,
    'Preview overall_natal_power_0_100 must match deterministic engine'
  );
  assert.deepEqual(
    PREVIEW_NATAL_DOSSIER_V3.layer_a.house_promises,
    expectedPreviewLayerA.house_promises,
    'Preview house_promises must match deterministic engine across all 12 houses'
  );
  assert.equal(
    PREVIEW_NATAL_DOSSIER_V3.layer_a.domain_pre_audits.foreign_and_relocation.promise_level,
    expectedPreviewLayerA.domain_pre_audits.foreign_and_relocation.promise_level,
    'Preview foreign_and_relocation promise_level must match deterministic engine'
  );
  assert.equal(
    PREVIEW_NATAL_DOSSIER_V3.layer_a.planetary_facts?.length,
    expectedPreviewLayerA.planetary_facts?.length,
    'Preview planetary_facts length must match deterministic engine'
  );

  const previewGate1 = verifyInsightsInvestigationGate1(
    PREVIEW_NATAL_DOSSIER_V3.insights_investigation!,
    expectedPreviewLayerA
  );
  assert.equal(
    previewGate1.rejectedCount,
    0,
    'Preview insights_investigation must pass Gate 1 with 0 rejected items'
  );
  assert.ok(
    previewGate1.approved.special_formations.some((s) => /Rahu/i.test(s.title) && /Taurus/i.test(s.title)) &&
      previewGate1.approved.special_formations.some((s) => /Ketu/i.test(s.title) && /Scorpio/i.test(s.title)),
    'Preview special_formations must retain untruncated D9 Exalted Rahu & Ketu highlights'
  );

  const previewGate2 = verifyInsightsBundleGate2(
    PREVIEW_NATAL_DOSSIER_V3.insights_bundle!,
    expectedPreviewLayerA,
    previewGate1.approved
  );
  assert.equal(previewGate2.verification.passed, true, 'Preview insights_bundle must pass Gate 2 verification');
  assert.equal(
    previewGate2.verification.strippedClaimsCount,
    0,
    `Preview insights_bundle must have 0 stripped Gate 2 claims (got ${previewGate2.verification.strippedDetails.join('; ')})`
  );
  console.log(
    `✓ Preview dossier parity & Gate 1/2 verified (${previewGate1.investigation.verification_summary?.total_checked} investigation items, ${previewGate2.verification.checkedCount} prose claims, 0 stripped)`
  );

  // 7. Phase 1 & Phase 4 Deterministic View-Model & Epistemic Invariants (chartInsightsViewModel.ts)
  const previewVm = buildChartInsightsViewModel({
    dossier: PREVIEW_NATAL_DOSSIER_V3,
    chart: PREVIEW_CHART_JSON,
  });
  assert.ok(previewVm, 'buildChartInsightsViewModel must build preview view-model');
  assert.equal(previewVm.ascendantSummary.sign, 'Virgo');
  assert.equal(previewVm.ascendantSummary.lagnesh, 'Mercury');
  assert.ok(
    !/h12\s+(?:weakens|debilitates|impairs)\s+lagnesh|automatically\s+weaken/i.test(
      previewVm.ascendantSummary.coreImplication
    ),
    'H12 Lagnesh must never be framed as automatic weakness'
  );

  // Default sorting verification:
  // - Ranked order where numeric strength index exists (planetsRanked, housesRanked)
  // - Traditional / Ascending order where no numeric index exists (planetsTraditional, housesTraditional, d1D9Matrix, charaKarakas)
  assert.equal(previewVm.d1Rankings.planetsRanked.length, 9, 'All 9 planets must appear in d1Rankings');
  assert.equal(previewVm.d1Rankings.housesRanked.length, 12, 'All 12 houses must appear in d1Rankings');
  for (let i = 1; i < previewVm.d1Rankings.planetsRanked.length; i++) {
    assert.ok(
      (previewVm.d1Rankings.planetsRanked[i - 1].healthScore ?? 0) >=
        (previewVm.d1Rankings.planetsRanked[i].healthScore ?? 0),
      'planetsRanked must be sorted highest -> lowest'
    );
  }
  for (let i = 1; i < previewVm.d1Rankings.housesRanked.length; i++) {
    assert.ok(
      previewVm.d1Rankings.housesRanked[i - 1].score >= previewVm.d1Rankings.housesRanked[i].score,
      'housesRanked must be sorted highest -> lowest'
    );
  }
  assert.deepEqual(
    previewVm.d1Rankings.planetsTraditional.map((p) => p.planet),
    [...NINE_GRAHAS],
    'planetsTraditional must follow NINE_GRAHAS Sun -> Ketu order'
  );
  assert.deepEqual(
    previewVm.d1Rankings.housesTraditional.map((h) => h.house),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    'housesTraditional must follow ascending 1 -> 12 order'
  );
  assert.deepEqual(
    previewVm.d9SnapshotAndMatrix.d1D9Matrix.map((d) => d.planet),
    [...NINE_GRAHAS],
    'd1D9Matrix must default to traditional Sun -> Ketu order'
  );
  const EXPECTED_KARAKA_ORDER = ['AK', 'AmK', 'BK', 'MK', 'PK', 'GK', 'DK'];
  const actualKarakaCodes = previewVm.coreTriadAndKarakas.charaKarakas.map((k) => k.code);
  assert.deepEqual(
    actualKarakaCodes,
    EXPECTED_KARAKA_ORDER.slice(0, actualKarakaCodes.length),
    'charaKarakas must follow ascending AK -> DK order'
  );

  // Zero invented D9 0-100 numeric scores
  for (const d9Row of previewVm.d9SnapshotAndMatrix.d1D9Matrix) {
    const rawKeys = Object.keys(d9Row);
    assert.equal(
      rawKeys.some((k) => /score|virupas|percent/i.test(k)),
      false,
      `d1D9Matrix row for ${d9Row.planet} must never emit numeric D9 score property`
    );
  }

  for (const nodeName of ['Rahu', 'Ketu']) {
    const nodeRow = previewVm.d1Rankings.planetsTraditional.find((p) => p.planet === nodeName);
    assert.ok(nodeRow, `Expected ${nodeName} row`);
    assert.equal(nodeRow.shadbalaVirupas, null, `${nodeName} Shadbala must be null`);
    assert.equal(nodeRow.ashtakavargaBindusTotal, null, `${nodeName} BAV total must be null`);
    assert.equal(nodeRow.bavInOccupiedSign, null, `${nodeName} occupied BAV must be null`);
    assert.equal(nodeRow.ownedHouses.length, 0, `${nodeName} ownedHouses must be []`);
  }
  assert.equal(previewVm.d9SnapshotAndMatrix.d1D9Matrix.length, 9, 'D1-D9 matrix covers all 9 planets');
  const venusMatrix = previewVm.d9SnapshotAndMatrix.d1D9Matrix.find((r) => r.planet === 'Venus');
  assert.equal(venusMatrix?.isVargottama, true, 'Venus Vargottama detected in preview chart');
  assert.equal(previewVm.strengthsBundle.highlightCounters.d9ExaltationsCount, 2, 'Preview D9 exaltations count matches Rahu & Ketu');
  assert.equal(previewVm.strengthsBundle.highlightCounters.vargottamaCount, 1, 'Preview Vargottama count matches Venus');
  assert.ok(
    previewVm.strengthsBundle.specialPlanetaryStrengths.some((s) => /Venus Vargottama/i.test(s.title)),
    'Strengths bundle must surface Venus Vargottama'
  );
  assert.ok(
    previewVm.strengthsBundle.specialPlanetaryStrengths.some((s) => /D9 Exalted: Rahu/i.test(s.title)) &&
      previewVm.strengthsBundle.specialPlanetaryStrengths.some((s) => /D9 Exalted: Ketu/i.test(s.title)),
    'Strengths bundle must surface D9 Exalted Rahu & Ketu without truncation'
  );
  assert.ok(
    previewVm.strengthsBundle.specialPlanetaryStrengths.some((s) => /Saturn/i.test(s.title) && /Own Sign/i.test(s.title)),
    'Strengths bundle must surface D1 Own Sign Saturn'
  );
  assert.ok(
    previewVm.challengesBundle.planetaryChallenges.some((c) => c.planet === 'Mercury' && /Combust/i.test(c.challengeDetail)),
    'Challenges bundle must capture Mercury combustion'
  );
  assert.ok(
    previewVm.challengesBundle.doshasAndHiddenWeaknesses.length >= 4,
    'Challenges bundle must combine doshas & hidden weaknesses'
  );
  // Zero raw fact: tokens in astrologicalDetails across the view-model
  const collectAllAstrologicalDetails = (vm: NonNullable<ReturnType<typeof buildChartInsightsViewModel>>): string[] => [
    ...vm.ascendantSummary.astrologicalDetails,
    ...vm.coreTriadAndKarakas.charaKarakas.flatMap((k) => k.astrologicalDetails),
    ...vm.d1Rankings.planetsRanked.flatMap((p) => p.astrologicalDetails),
    ...vm.d1Rankings.housesRanked.flatMap((h) => h.astrologicalDetails),
    ...vm.d9SnapshotAndMatrix.d1D9Matrix.flatMap((d) => d.astrologicalDetails),
    ...vm.strengthsBundle.specialPlanetaryStrengths.flatMap((s) => s.astrologicalDetails),
    ...vm.strengthsBundle.validatedYogasAndExchanges.flatMap((s) => s.astrologicalDetails),
    ...vm.strengthsBundle.pushkaraAndHighHouses.flatMap((s) => s.astrologicalDetails),
    ...vm.challengesBundle.planetaryChallenges.flatMap((c) => c.astrologicalDetails),
    ...vm.challengesBundle.doshasAndHiddenWeaknesses.flatMap((d) => d.astrologicalDetails),
    ...vm.distinctivePatterns.specialFormationsList.flatMap((f) => f.astrologicalDetails),
  ];
  for (const line of collectAllAstrologicalDetails(previewVm)) {
    assert.equal(
      /\bfact:[a-z0-9_:-]+/i.test(line),
      false,
      `Raw factRef token must not appear in astrologicalDetails: "${line}"`
    );
  }

  // Epistemic checks on synthetic edge-case chart & dossier:
  // 1) D1 debilitated + D9 exalted WITHOUT Neecha Bhanga -> Mitigated (never Cancelled)
  // 2) D1 debilitated + isNeechaBhanga true -> Cancelled
  // 3) Kemadruma Yoga with Vargottama Moon alone -> NOT Cancelled
  // 4) Older cached v3 dossier missing planetary_facts/ascendant_fact/d1_lord_in_varga_house/insights_investigation still builds matrix & strengths from chart
  const edgeChart = structuredClone(PREVIEW_CHART_JSON) as CompiledChartJson;
  edgeChart.planets = edgeChart.planets.map((p) => {
    if (p.name === 'Jupiter') return { ...p, signIndex: 9, sign: 'Capricorn', dignity: 'Debilitated', house: 5 };
    if (p.name === 'Sun') return { ...p, signIndex: 6, sign: 'Libra', dignity: 'Debilitated', house: 2 };
    if (p.name === 'Moon') return { ...p, signIndex: 1, sign: 'Taurus', dignity: 'Exalted', house: 9 };
    return p;
  });
  edgeChart.vargas = {
    ...edgeChart.vargas,
    D9: {
      ascendantSignIndex: 5, // Vargottama Virgo Ascendant
      placements: [
        { name: 'Ascendant', signIndex: 5, sign: 'Virgo', house: 1 },
        { name: 'Sun', signIndex: 0, sign: 'Aries', house: 8 }, // D9 Exalted without NB
        { name: 'Moon', signIndex: 1, sign: 'Taurus', house: 9 }, // Vargottama + Exalted Moon
        { name: 'Mars', signIndex: 9, sign: 'Capricorn', house: 5 },
        { name: 'Mercury', signIndex: 5, sign: 'Virgo', house: 1 }, // Lagnesh D9 Exalted
        { name: 'Jupiter', signIndex: 3, sign: 'Cancer', house: 11 }, // D9 Exalted + NB
        { name: 'Venus', signIndex: 11, sign: 'Pisces', house: 7 },
        { name: 'Saturn', signIndex: 6, sign: 'Libra', house: 2 },
        { name: 'Rahu', signIndex: 1, sign: 'Taurus', house: 9 },
        { name: 'Ketu', signIndex: 7, sign: 'Scorpio', house: 3 },
      ],
    },
  };
  edgeChart.planetaryHealth = (edgeChart.planetaryHealth || []).map((row) => {
    if (row.planet === 'Jupiter') return { ...row, isNeechaBhanga: true };
    if (row.planet === 'Sun') return { ...row, isNeechaBhanga: false };
    return row;
  });

  const legacyDossier = structuredClone(PREVIEW_NATAL_DOSSIER_V3) as ChartInsightsDossierV3;
  delete legacyDossier.layer_a.ascendant_fact;
  delete legacyDossier.layer_a.planetary_facts;
  delete legacyDossier.layer_a.d1_lord_in_varga_house;
  delete legacyDossier.insights_investigation;
  legacyDossier.layer_a.doshas_and_hidden_risks = [
    {
      name: 'Kemadruma Yoga',
      severity_0_10: 6,
      d1_trigger: 'Moon has no planets in adjacent houses 2 or 12 from Moon.',
      d9_status: 'Moon is Vargottama and Exalted in Taurus',
      offset_present: 'Moon is Vargottama and Exalted in D9',
      domains: ['mind'],
    },
  ];

  const edgeVm = buildChartInsightsViewModel({ dossier: legacyDossier, chart: edgeChart });
  assert.ok(edgeVm, 'View-model must build cleanly for older cached v3 dossiers');
  assert.equal(edgeVm.d9SnapshotAndMatrix.vargottamaAscendant, true);
  assert.ok(edgeVm.strengthsBundle.highlightCounters.d9ExaltationsCount >= 7);
  // All D9 exaltations + Vargottama Ascendant + Vargottama Moon must appear untruncated inside Strengths
  assert.ok(
    edgeVm.strengthsBundle.specialPlanetaryStrengths.some((s) => /Vargottama Ascendant/i.test(s.title)),
    'Strengths must surface Vargottama Ascendant without truncation'
  );
  assert.ok(
    edgeVm.strengthsBundle.specialPlanetaryStrengths.some((s) => /Moon Vargottama/i.test(s.title)),
    'Strengths must surface Moon Vargottama without truncation'
  );
  for (const d9ExPlanet of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu']) {
    assert.ok(
      edgeVm.strengthsBundle.specialPlanetaryStrengths.some(
        (s) => s.title.includes(`D9 Exalted: ${d9ExPlanet}`)
      ),
      `Strengths must surface D9 Exalted: ${d9ExPlanet} without truncation`
    );
  }
  for (const line of collectAllAstrologicalDetails(edgeVm)) {
    assert.equal(
      /\bfact:[a-z0-9_:-]+/i.test(line),
      false,
      `Raw factRef token must not appear in edge fixture astrologicalDetails: "${line}"`
    );
  }

  const sunChal = edgeVm.challengesBundle.planetaryChallenges.find((c) => c.planet === 'Sun');
  assert.ok(sunChal, 'Expected Sun D1 debilitation challenge');
  assert.notEqual(sunChal.status, 'Cancelled', 'D9 Exaltation without Neecha Bhanga must NOT mark Cancelled');
  assert.equal(sunChal.status, 'Mitigated');
  assert.ok(/Neecha Bhanga/i.test(sunChal.mitigatingInfluence), 'Should explicitly distinguish D9 elevation from D1 Neecha Bhanga');

  const jupChal = edgeVm.challengesBundle.planetaryChallenges.find((c) => c.planet === 'Jupiter');
  assert.equal(jupChal?.status, 'Cancelled', 'Classical D1 Neecha Bhanga must mark Cancelled');

  const kemadrumaRow = edgeVm.challengesBundle.doshasAndHiddenWeaknesses.find((r) =>
    /Kemadruma/i.test(r.title)
  );
  assert.ok(kemadrumaRow, 'Expected Kemadruma row');
  assert.notEqual(
    kemadrumaRow.status,
    'Cancelled',
    'Vargottama/exaltation alone must NEVER cancel Kemadruma Yoga'
  );
  assert.ok(
    edgeVm.distinctivePatterns.stelliums.length >= 1,
    'Legacy fallback must derive stellium from chart planets when layer_a.aspects_matrix fallback needed'
  );
  console.log('✓ View-model & epistemic invariants verified (D9 != Neecha Bhanga, Kemadruma, H12 Lagnesh, legacy dossier fallback, untruncated D9 strengths)');

  // 8. Phase 2 & 3 Tabbed Journal Shell, Warm Palette & Modular Detail Tabs Assertions
  const tableSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'components/app/insights/InsightsComparisonTable.tsx'),
    'utf8'
  );
  for (const [label, src] of [
    ['ChartInsightsPage.tsx', insightsSrc],
    ['InsightsComparisonTable.tsx', tableSrc],
    ['InsightsOverviewPanel.tsx', overviewSrc],
    ['InsightsDetailTabs.tsx', detailTabsSrc],
  ] as const) {
    assert.equal(/\bnode:[a-z0-9_]+/i.test(src), false, `${label} must have 0 node:* imports`);
    assert.equal(/#000000/i.test(src), false, `${label} must never use pure #000000`);
    assert.equal(/#25221E/i.test(src), false, `${label} must never use #25221E hero/dark buttons`);
    assert.equal(/<select[\s>]/i.test(src), false, `${label} must never use raw <select>`);
    assert.equal(/type=["']date["']/i.test(src), false, `${label} must never use raw <input type="date">`);
    assert.equal(src.includes('Verified Engine'), false, `${label} must rename Verified Engine -> Verified`);
    assert.equal(
      src.includes('Technical Proof & Chart Citations'),
      false,
      `${label} must rename Technical Proof & Chart Citations -> Astrological Details`
    );
  }
  assert.ok(tableSrc.includes('Astrological Details'), 'InsightsComparisonTable labels Astrological Details');
  assert.ok(tableSrc.includes('md:hidden'), 'InsightsComparisonTable provides responsive 3-column mobile view');
  assert.ok(overviewSrc.includes('#E8EFE3'), 'InsightsOverviewPanel renders Sage Green Strengths panel');
  assert.ok(overviewSrc.includes('#F2E5DE'), 'InsightsOverviewPanel renders Terracotta Challenges panel');
  assert.ok(overviewSrc.includes('variant="compact"'), 'InsightsOverviewPanel mounts compact VimshottariDashaExplorer');
  assert.ok(insightsSrc.includes("activeTab === 'overview'"), 'ChartInsightsPage performs true tab switching');
  assert.ok(insightsSrc.includes("activeTab === 'life_chapters'"), 'ChartInsightsPage renders Life Chapters tab');
  assert.ok(insightsSrc.includes('variant="comprehensive"'), 'ChartInsightsPage mounts comprehensive VimshottariDashaExplorer');

  for (const viewName of [
    'StrengthsDetailView',
    'ChallengesDetailView',
    'PlanetsDetailView',
    'HousesDetailView',
    'NavamsaDetailView',
    'SpecialPatternsDetailView',
  ]) {
    assert.ok(
      new RegExp(`export\\s+(?:function|const)\\s+${viewName}\\b`).test(detailTabsSrc),
      `InsightsDetailTabs exports ${viewName}`
    );
    assert.ok(insightsSrc.includes(`<${viewName}`), `ChartInsightsPage mounts ${viewName}`);
  }
  assert.ok(detailTabsSrc.includes('#E8EFE3'), 'StrengthsDetailView uses Sage Green surface');
  assert.ok(detailTabsSrc.includes('#F2E5DE'), 'ChallengesDetailView uses Terracotta surface');
  assert.ok(detailTabsSrc.includes('#E9DDCA'), 'Planets/Houses/Navamsa use Soft Caramel surface');
  assert.ok(detailTabsSrc.includes('Traditional'), 'PlanetsDetailView includes Ranked/Traditional sort toggle');
  assert.ok(detailTabsSrc.includes('House Order'), 'HousesDetailView includes Ranked/House Order sort toggle');
  assert.ok(detailTabsSrc.includes('d1_lord_in_varga_house'), 'NavamsaDetailView renders D1 House Lords Placed in D9');
  assert.ok(
    detailTabsSrc.includes('flex-wrap sm:inline-flex'),
    'Planets/Houses sort toggle must wrap cleanly on 375px mobile viewports'
  );
  assert.ok(
    explorerSrc.includes("variant: 'compact' | 'comprehensive'") &&
      explorerSrc.includes("variant === 'compact'"),
    'VimshottariDashaExplorer preserves both compact and comprehensive variants untouched'
  );
  console.log('✓ Phase 2, Phase 3 & Phase 4 tabbed journal, warm palette, comparison table & 6 detail views verified');
  console.log('ALL PHASE B3 CHECKS PASSED');
}

run().catch((err) => {
  console.error('Phase B3 verification FAILED:', err);
  process.exit(1);
});
