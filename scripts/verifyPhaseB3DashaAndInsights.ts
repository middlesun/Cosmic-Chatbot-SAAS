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

  assert.ok(insightsSrc.includes('staleMethodology'), 'ChartInsightsPage handles staleMethodology from profile API');
  assert.ok(insightsSrc.includes('ai_investigated'), 'ChartInsightsPage renders AI Investigated truth badge');
  assert.ok(insightsSrc.includes('hidden_weaknesses'), 'ChartInsightsPage renders hidden_weaknesses cards');
  assert.ok(insightsSrc.includes('graha_yuddha'), 'ChartInsightsPage renders Graha Yuddha in Special Formations');
  assert.ok(insightsSrc.includes('mutual_aspects'), 'ChartInsightsPage renders Mutual Aspects in Special Formations');
  assert.ok(insightsSrc.includes('Stellium'), 'ChartInsightsPage derives and renders Stellium formations');
  assert.ok(insightsSrc.includes('formationId'), 'ChartInsightsPage passes formationId to Ask Council URLs');
  assert.ok(insightsSrc.includes('insights_bundle'), 'ChartInsightsPage consumes insights_bundle');
  assert.ok(insightsSrc.includes('text-base'), 'ChartInsightsPage enforces >=16px readable body prose');

  const chatSrc = fs.readFileSync(path.join(ROOT_DIR, 'components/app/ChatWorkspace.tsx'), 'utf8');
  assert.ok(chatSrc.includes("searchParams.get('formationId')"), 'ChatWorkspace reads formationId query parameter');
  assert.ok(chatSrc.includes("nextParams.delete('formationId')"), 'ChatWorkspace cleans up formationId query parameter');

  console.log('✓ Preview v3 dossier, Phase B2 insights wiring, Special Formations, formationId & 9-planet health checks passed');
  console.log('ALL PHASE B3 CHECKS PASSED');
}

run().catch((err) => {
  console.error('Phase B3 verification FAILED:', err);
  process.exit(1);
});
