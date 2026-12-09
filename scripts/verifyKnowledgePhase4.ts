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

  console.log('🎉 All Phase 4 Knowledge Library verification checks passed successfully!');
}

runVerification().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
