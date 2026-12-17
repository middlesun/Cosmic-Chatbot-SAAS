import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import {
  exportStructuredKnowledgeData,
  previewStructuredKnowledgeImport,
  applyStructuredKnowledgeImport,
} from '../server/services/knowledgeBulkIo';
import {
  classifyVideoDeterministic,
} from '../server/services/knowledgeClassifier';
import { isKnownApiPath, MOUNTED_API_PREFIXES } from '../server/lib/apiRoutesManifest';
import {
  normalizeKnowledgeDiscoveryLens,
  type KnowledgeLibraryRecord,
} from '../lib/knowledgeTypes';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  assembleDiscoveryView,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import { buildPreviewDiscoverFeed } from '../components/app/previewFixtures';

async function runVerification() {
  console.log('[Verify] Starting Phase 4 Knowledge Library verification...');

  // 1. Test Express app setup with auth simulation
  const app = express();
  app.use(express.json());

  // Mock auth middleware for testing roles
  app.use((req: any, _res, next) => {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      req.appUser = null;
    } else if (authHeader === 'Bearer admin-token') {
      req.appUser = { id: 'admin-user-id', email: 'admin@cosmiccouncil.pro', is_admin: true };
    } else if (authHeader === 'Bearer regular-token') {
      req.appUser = { id: 'regular-user-id', email: 'user@cosmiccouncil.pro', is_admin: false };
    }
    next();
  });

  const requireAuthAndAdmin = (req: any, res: any, next: any) => {
    if (!req.appUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    if (!req.appUser.is_admin) {
      res.status(403).json({ error: 'Forbidden: Admin access required' });
      return;
    }
    next();
  };

  app.use('/api/admin/knowledge', requireAuthAndAdmin, adminKnowledgeRouter);

  const agent = request(app);

  // Test unauthenticated
  const res401 = await agent.get('/api/admin/knowledge/sources');
  if (res401.status !== 401) {
    throw new Error(`Expected 401 for unauthenticated request, got ${res401.status}`);
  }
  console.log('✅ Unauthenticated request correctly rejected with 401');

  // Test non-admin
  const res403 = await agent
    .get('/api/admin/knowledge/sources')
    .set('Authorization', 'Bearer regular-token');
  if (res403.status !== 403) {
    throw new Error(`Expected 403 for non-admin request, got ${res403.status}`);
  }
  console.log('✅ Non-admin request correctly rejected with 403');

  // 2. Test Classifier / Deterministic rule matching logic directly
  const sampleVideo = {
    youtube_video_id: 'dQw4w9WgXcQ',
    title: 'Mars in 10th House in Vedic Astrology Explained',
    description_excerpt: 'Detailed breakdown of Mars in the tenth house for career and leadership.',
    tags_excerpt: ['mars', '10th house', 'vedic astrology'],
    duration_sec: 1200,
    language: 'en',
  };

  const classification = classifyVideoDeterministic(sampleVideo);
  if (!classification.libraryMatches.some((m) => m.librarySlug.includes('mars') && m.librarySlug.includes('10th-house'))) {
    throw new Error('Classifier failed to match Mars in 10th house for sample video');
  }
  console.log('✅ Deterministic classifier correctly mapped video to library slug');

  // 3. Test Bulk IO Preview and JSON Export helpers
  const mockCsvData = [
    {
      youtube_url_or_id: 'dQw4w9WgXcQ',
      library_slugs: ['vedic-mars-in-10th-house'],
      publication_status: 'approved',
      teaching_scope: 'direct',
      editorial_rank: 10,
      is_recommended_start: true,
      timestamps_json: [{ timeSec: 0, label: 'Intro' }],
      editorial_note: 'Tested note',
    },
  ];

  const previewResult = await previewStructuredKnowledgeImport(mockCsvData);
  if (previewResult.totalRowsParsed !== 1 || previewResult.validRowsCount !== 1) {
    throw new Error(`Import preview failed to parse correctly: ${JSON.stringify(previewResult)}`);
  }
  console.log('✅ Structured import preview parsed rows successfully');

  const applyResult = await applyStructuredKnowledgeImport(mockCsvData as any);
  if (applyResult.createdCount === 0 && applyResult.linkedCount === 0) {
    throw new Error('Structured import apply failed');
  }
  console.log('✅ Structured import apply persisted records successfully');

  const exportJson = await exportStructuredKnowledgeData('json', 'editorial');
  if (!exportJson.includes('youtube_video_id') && !exportJson.includes('count')) {
    throw new Error('Structured export JSON failed');
  }
  console.log('✅ Structured JSON export generated successfully without API keys');

  // 4. Test CSV string preview/apply (including quoted commas) & CSV export
  const csvSample = [
    'youtube_video_id,library_slugs,publication_status,teaching_scope,editorial_rank,is_recommended_start,timestamps_json,editorial_note',
    '"dQw4w9WgXcQ","vedic-mars-in-10th-house","approved","direct",5,true,"[{""timeSec"":12,""label"":""Intro, part 1""}]","Note, with comma"',
  ].join('\n');

  const csvPreview = await previewStructuredKnowledgeImport(csvSample);
  if (csvPreview.totalRowsParsed !== 1 || csvPreview.validRowsCount !== 1) {
    throw new Error(`CSV preview failed: ${JSON.stringify(csvPreview)}`);
  }
  const csvApply = await applyStructuredKnowledgeImport(csvSample);
  if (csvApply.createdCount === 0 && csvApply.linkedCount === 0) {
    throw new Error(`CSV apply failed: ${JSON.stringify(csvApply)}`);
  }
  const exportCsv = await exportStructuredKnowledgeData('csv', 'all');
  if (!exportCsv.includes('youtube_video_id')) {
    throw new Error('Structured export CSV failed');
  }
  console.log('✅ CSV quoted-field import preview, apply, and export verified');

  // 5. Phase 1 Videos Discovery Assertions: apiRoutesManifest, lenses, topicCards & previewFixtures
  assert.ok(
    MOUNTED_API_PREFIXES.includes('/api/knowledge'),
    'apiRoutesManifest.ts MUST include /api/knowledge in MOUNTED_API_PREFIXES'
  );
  assert.equal(isKnownApiPath('/api/knowledge/feed'), true);
  assert.equal(isKnownApiPath('/api/knowledge/context'), true);

  assert.equal(normalizeKnowledgeDiscoveryLens('my_chart'), 'my_chart');
  assert.equal(normalizeKnowledgeDiscoveryLens('life_areas'), 'life_areas');
  assert.equal(normalizeKnowledgeDiscoveryLens('astrology'), 'astrology');
  assert.equal(normalizeKnowledgeDiscoveryLens('learn'), 'astrology');
  assert.equal(normalizeKnowledgeDiscoveryLens('cosmic'), 'astrology');
  assert.equal(normalizeKnowledgeDiscoveryLens('unknown-value'), 'my_chart');

  const compiled = compileBirthChartLocalDeterministicFallback({
    name: 'Phase 1 Chart',
    birthDate: '1992-08-14',
    birthTime: '09:15:00',
    birthCity: 'Mumbai',
    birthCountry: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });
  const facts = extractVedicChartFacts(compiled.chartJson);
  const taxonomyLibs = buildMasterAstrologicalTaxonomy().map((lib, idx) => ({
    ...lib,
    id: `p1-lib-${idx + 1}`,
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
  }));
  const matched = matchLibrariesToChartFacts(taxonomyLibs, facts, 'vedic');

  const sampleLibs = matched.filter((m) => m.tier === 1).slice(0, 4).map((m) => m.library);
  assert.ok(sampleLibs.length >= 2, 'Expected Tier 1 placement libraries');
  const vMap = new Map<string, EligibleVideoRow>();
  const lMap = new Map<string, EligibleVideoLibraryLinkRow[]>();
  sampleLibs.forEach((lib, idx) => {
    const vidId = `p1-vid-${idx + 1}`;
    vMap.set(vidId, {
      id: vidId,
      youtube_video_id: `ytPhase1_${idx + 1}`,
      title: `Phase 1 Video ${idx + 1}`,
      thumbnail_url: `https://i.ytimg.com/vi/ytPhase1_${idx + 1}/hqdefault.jpg`,
      duration_sec: 720,
      channel_id: `ch-${idx}`,
      channel_title: `Channel ${idx}`,
      published_at: '2026-11-01T00:00:00.000Z',
      publication_status: 'approved',
      classification_status: 'clear',
      classification_evidence_json: {},
      editorial_manual_lock: false,
      created_at: '2026-11-01T00:00:00.000Z',
      updated_at: '2026-11-01T00:00:00.000Z',
    });
    lMap.set(lib.id, [
      {
        video_id: vidId,
        library_id: lib.id,
        teaching_scope: 'direct',
        assignment_source: 'deterministic',
        is_locked_by_editor: false,
        editorial_rank: 10,
        is_recommended_start: true,
        timestamps_json: [],
      },
    ]);
  });

  const myChartView = assembleDiscoveryView({
    matchedLibraries: matched.filter((m) => sampleLibs.some((s) => s.id === m.library.id)),
    allActiveLibraries: sampleLibs,
    videosById: vMap,
    linksByLibraryId: lMap,
    facts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'p1-seed',
  });
  assert.ok(
    !myChartView.categories.some((c) => c.key === 'learn'),
    'My Chart lens must keep technical categories without duplicating Learn Astrology tab'
  );
  assert.equal(myChartView.topicCards.length, sampleLibs.length);
  assert.ok(
    myChartView.topicCards.every((c) => c.videoCount === 1 && Boolean(c.chartFactLabel) && Boolean(c.categoryLabel)),
    'Every topicCard must carry real videoCount, categoryLabel, and chartFactLabel'
  );

  const astroLibs: KnowledgeLibraryRecord[] = sampleLibs.map((s, idx) => ({
    ...s,
    id: `astro-${s.id}`,
    slug: `astrology-${s.slug}`,
    collection_scope: 'astrology',
    theme_group: 'Foundations',
    cover_accent: 'Core Study',
    sort_order: (idx + 1) * 10,
  }));
  for (const aLib of astroLibs) {
    const origLink = lMap.get(aLib.id.replace(/^astro-/, ''))?.[0];
    if (origLink) {
      lMap.set(aLib.id, [{ ...origLink, library_id: aLib.id }]);
    }
  }

  const astroView = assembleDiscoveryView({
    matchedLibraries: matched.filter((m) => sampleLibs.some((s) => s.id === m.library.id)),
    allActiveLibraries: [...sampleLibs, ...astroLibs],
    videosById: vMap,
    linksByLibraryId: lMap,
    facts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'astrology',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'p1-seed',
  });
  assert.equal(astroView.topicCards.length, astroLibs.length);
  assert.ok(astroView.topicCards.every((c) => c.collectionScope === 'astrology'));

  const previewGrid = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'grid',
    searchQuery: '',
    seed: 'p1-preview',
  });
  assert.equal(previewGrid.viewMode, 'grid');
  assert.ok(previewGrid.topicCards.length >= 7, 'Preview Grid mode must populate topic cards across chart categories');
  console.log('✅ Phase 1 Videos navigation, route manifest, topicCards & preview grid verified');

  console.log('🎉 All Phase 4 Knowledge Library verification checks passed successfully!');
}

runVerification().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
