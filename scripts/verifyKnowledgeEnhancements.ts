/**
 * Offline Verification Suite for Discover Yourself Phase 2 Enhancements:
 * 1. End-of-library foundational videos (non-duplication & publication mode gating)
 * 2. Explore Further deterministic Google | YouTube URL builders (zero Shorts)
 * 3. Preview fixtures end-of-library foundationalVideos & searchKeywords
 * 4. Admin bulk topic approval (/libraries/:id/approve-all & /videos/bulk applyToFilter)
 *    preserving excluded/unavailable/locked records and editorial link rankings
 *
 * Zero live Supabase calls, zero YouTube API calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgeEnhancements.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';
import {
  buildExploreFurtherLinks,
  buildExploreFurtherQuery,
  resolveSupportingFoundationSlugs,
  type KnowledgeLibraryRecord,
} from '../lib/knowledgeTypes';
import knowledgeRouter from '../server/routes/knowledge';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import {
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverLibraryDetail,
} from '../components/app/previewFixtures';

interface MockStore {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_source_videos: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

function createMockSupabase(store: MockStore): SupabaseClient {
  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private mode: 'select' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';

    constructor(private table: keyof MockStore) {
      this.rows = store[table];
    }

    select() {
      return this;
    }

    update(patch: Record<string, unknown>) {
      this.mode = 'update';
      this.payload = patch;
      return this;
    }

    upsert(data: Record<string, unknown> | Array<Record<string, unknown>>) {
      this.mode = 'upsert';
      this.payload = data;
      return this;
    }

    delete() {
      this.mode = 'delete';
      return this;
    }

    eq(col: string, val: unknown) {
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: opts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    single() {
      this.expectSingle = 'single';
      return this.exec();
    }

    maybeSingle() {
      this.expectSingle = 'maybe';
      return this.exec();
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; error: null }> {
      const matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) {
          Object.assign(r, patch);
        }
        return { data: matched.map((r) => ({ ...r })), error: null };
      }

      if (this.mode === 'delete') {
        const del = new Set(matched);
        store[this.table] = this.rows.filter((r) => !del.has(r));
        return { data: matched, error: null };
      }

      const result = matched.map((r) => ({ ...r }));
      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            if (typeof av === 'boolean' && typeof bv === 'boolean') {
              if (av !== bv) return ob.asc ? Number(av) - Number(bv) : Number(bv) - Number(av);
            } else if (typeof av === 'number' && typeof bv === 'number') {
              if (av !== bv) return ob.asc ? av - bv : bv - av;
            } else {
              const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
              if (cmp !== 0) return ob.asc ? cmp : -cmp;
            }
          }
          return 0;
        });
      }

      const sliced = this.limitNum !== null ? result.slice(0, this.limitNum) : result;
      return {
        data:
          this.expectSingle === 'single' || this.expectSingle === 'maybe'
            ? sliced[0] || null
            : sliced,
        error: null,
      };
    }
  }

  return {
    auth: {
      async getUser(token: string) {
        if (token === 'regular-token') {
          return {
            data: { user: { id: 'user-1', email: 'seeker@cosmiccouncil.pro', user_metadata: {} } },
            error: null,
          };
        }
        if (token === 'admin-token') {
          return {
            data: { user: { id: 'admin-1', email: 'admin@cosmiccouncil.pro', user_metadata: {} } },
            error: null,
          };
        }
        return { data: { user: null }, error: { message: 'Invalid token' } };
      },
    },
    from(table: string) {
      if (!(table in store)) {
        throw new Error(`Unexpected table queried: ${table}`);
      }
      return new QueryBuilder(table as keyof MockStore);
    },
  } as unknown as SupabaseClient;
}

async function runTests() {
  console.log('[Verify] Starting Phase 2 Knowledge Enhancements verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();

  // -------------------------------------------------------------------------
  // 1. Explore Further Helpers & Foundation Slug Resolution
  // -------------------------------------------------------------------------
  assert.equal(
    buildExploreFurtherQuery({
      title: 'Saturn in the 5th House',
      searchKeywords: ['saturn in 5th house vedic astrology'],
    }),
    'saturn in 5th house vedic astrology'
  );
  assert.equal(
    buildExploreFurtherQuery({ title: 'Saturn in the 5th House', searchKeywords: [] }),
    'Saturn in the 5th House vedic astrology'
  );
  assert.equal(
    buildExploreFurtherQuery({ title: 'Saturn in Vedic Astrology', searchKeywords: [] }),
    'Saturn in Vedic Astrology'
  );

  const links = buildExploreFurtherLinks({
    title: 'Saturn in the 5th House',
    searchKeywords: ['saturn in 5th house vedic astrology'],
  });
  assert.ok(links.googleUrl.startsWith('https://www.google.com/search?q='));
  assert.ok(links.youtubeUrl.startsWith('https://www.youtube.com/results?search_query='));
  assert.ok(!links.youtubeUrl.toLowerCase().includes('/shorts'));

  const saturn5hSlugs = resolveSupportingFoundationSlugs({
    slug: 'vedic-saturn-in-5th-house',
    category: 'planet_house',
    parent_slug: null,
    match_spec_json: { kind: 'planet_house', planet: 'Saturn', house: 5 },
  });
  assert.ok(saturn5hSlugs.includes('vedic-planet-saturn'));
  assert.ok(saturn5hSlugs.includes('vedic-house-5th'));
  assert.ok(saturn5hSlugs.includes('vedic-concept-trikona-houses'));
  assert.ok(saturn5hSlugs.includes('vedic-concept-birth-chart-basics'));
  assert.ok(!saturn5hSlugs.includes('vedic-saturn-in-5th-house'));
  console.log('✅ Explore Further URL helpers and foundation slug resolution verified');

  // -------------------------------------------------------------------------
  // 2. Preview Mode Fixtures Check
  // -------------------------------------------------------------------------
  const previewDetail = buildPreviewDiscoverLibraryDetail('vedic-saturn-in-5th-house');
  assert.ok(previewDetail, 'Preview detail for vedic-saturn-in-5th-house must exist');
  assert.ok(
    Array.isArray(previewDetail.library.foundationalVideos) &&
      previewDetail.library.foundationalVideos.length > 0,
    'Preview topic detail must populate foundationalVideos'
  );
  const primaryIdsPreview = new Set(previewDetail.library.videos.map((v) => v.id));
  for (const fv of previewDetail.library.foundationalVideos) {
    assert.ok(!primaryIdsPreview.has(fv.id), 'Preview foundationalVideos must not duplicate primary videos');
  }
  const previewFocusedFeed = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: 'vedic-saturn-in-5th-house',
    viewMode: 'library',
    searchQuery: '',
    seed: 'seed-1',
  });
  assert.ok(
    previewFocusedFeed.librarySections[0]?.foundationalVideos?.length,
    'Focused preview feed/library section must attach foundationalVideos'
  );
  console.log('✅ Preview mode foundationalVideos and searchKeywords verified');

  // -------------------------------------------------------------------------
  // 3. End-of-Library Foundational Videos + Admin Bulk Topic Approval Endpoints
  // -------------------------------------------------------------------------
  const compiled = compileBirthChartLocalDeterministicFallback({
    name: 'Test Seeker',
    birthDate: '1992-08-14',
    birthTime: '09:15:00',
    birthCity: 'Mumbai',
    birthCountry: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });

  const libTopicId = '10000000-0000-4000-8000-000000000001';
  const libPlanetId = '10000000-0000-4000-8000-000000000002';
  const libBasicsId = '10000000-0000-4000-8000-000000000003';
  const sourceId = '20000000-0000-4000-8000-000000000001';

  const makeLib = (
    id: string,
    slug: string,
    title: string,
    category: KnowledgeLibraryRecord['category'],
    spec: KnowledgeLibraryRecord['match_spec_json'],
    searchKeywords: string[]
  ): KnowledgeLibraryRecord => ({
    id,
    slug,
    title,
    subtitle: `${title} overview`,
    category,
    tradition: 'vedic',
    life_areas: ['career', 'education'],
    match_spec_json: spec,
    aliases: [],
    search_keywords: searchKeywords,
    parent_slug: null,
    sort_order: 10,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  });

  const vTopicApproved = '30000000-0000-4000-8000-000000000001';
  const vTopicClassified = '30000000-0000-4000-8000-000000000002';
  const vTopicNeedsReview = '30000000-0000-4000-8000-000000000003';
  const vTopicImported = '30000000-0000-4000-8000-000000000004';
  const vTopicExcluded = '30000000-0000-4000-8000-000000000005';
  const vTopicUnavailable = '30000000-0000-4000-8000-000000000006';
  const vTopicLocked = '30000000-0000-4000-8000-000000000007';
  const vFoundApproved = '30000000-0000-4000-8000-000000000008';
  const vFoundClassified = '30000000-0000-4000-8000-000000000009';

  const makeVid = (
    id: string,
    ytId: string,
    title: string,
    publication_status: string,
    opts?: Partial<{
      yt_availability: string;
      editorial_manual_lock: boolean;
      is_short: boolean;
      is_horoscope_or_ephemeral: boolean;
    }>
  ) => ({
    id,
    youtube_video_id: ytId,
    title,
    thumbnail_url: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
    duration_sec: 720,
    channel_id: 'chan-1',
    channel_title: 'Jyotish Observatory',
    published_at: '2026-10-10T00:00:00.000Z',
    publication_status,
    classification_status: 'clear',
    classification_evidence_json: {},
    editorial_manual_lock: opts?.editorial_manual_lock ?? false,
    embeddable: true,
    yt_availability: opts?.yt_availability ?? 'ok',
    is_short: opts?.is_short ?? false,
    is_horoscope_or_ephemeral: opts?.is_horoscope_or_ephemeral ?? false,
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
  });

  const store: MockStore = {
    users: [
      { id: 'user-1', email: 'seeker@cosmiccouncil.pro', is_admin: false, account_status: 'active', credits_balance: 500, preferred_video_language: 'en' },
      { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true, account_status: 'active', credits_balance: 500, preferred_video_language: 'en' },
    ],
    profiles: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        user_id: 'user-1',
        name: 'Aarav',
        short_name: 'You',
        is_default: true,
        is_activated: true,
        chart_json: compiled.chartJson,
      },
    ],
    platform_settings: [
      { key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' }, updated_at: '2026-11-01T00:00:00.000Z' },
    ],
    knowledge_libraries: [
      {
        ...makeLib(
          libTopicId,
          'vedic-saturn-in-5th-house',
          'Saturn in the 5th House',
          'planet_house',
          { kind: 'planet_house', planet: 'Saturn', house: 5 },
          ['saturn in 5th house vedic astrology']
        ),
      },
      {
        ...makeLib(
          libPlanetId,
          'vedic-planet-saturn',
          'Saturn (Shani) in Vedic Astrology',
          'foundations',
          { kind: 'planet', planet: 'Saturn' },
          ['saturn in vedic astrology']
        ),
      },
      {
        ...makeLib(
          libBasicsId,
          'vedic-concept-birth-chart-basics',
          'Birth Chart Basics',
          'foundations',
          { kind: 'concept', conceptKey: 'birth-chart-basics' },
          ['vedic birth chart basics']
        ),
      },
    ],
    knowledge_videos: [
      makeVid(vTopicApproved, 'yt0001', 'Saturn in 5th House Primary Approved', 'approved'),
      makeVid(vTopicClassified, 'yt0002', 'Saturn in 5th House Classified', 'classified'),
      makeVid(vTopicNeedsReview, 'yt0003', 'Saturn in 5th House Needs Review', 'needs_review'),
      makeVid(vTopicImported, 'yt0004', 'Saturn in 5th House Imported', 'imported'),
      makeVid(vTopicExcluded, 'yt0005', 'Saturn in 5th House Excluded', 'excluded'),
      makeVid(vTopicUnavailable, 'yt0006', 'Saturn in 5th House Unavailable', 'needs_review', {
        yt_availability: 'unavailable',
      }),
      makeVid(vTopicLocked, 'yt0007', 'Saturn in 5th House Locked Needs Review', 'needs_review', {
        editorial_manual_lock: true,
      }),
      makeVid(vFoundApproved, 'yt0008', 'Saturn Foundations Primer (Approved)', 'approved'),
      makeVid(vFoundClassified, 'yt0009', 'Birth Chart Basics Primer (Classified)', 'classified'),
    ],
    knowledge_video_libraries: [
      { video_id: vTopicApproved, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 5, is_recommended_start: true, timestamps_json: [] },
      // Intentionally also link vTopicApproved into libPlanetId to assert foundational deduplication!
      { video_id: vTopicApproved, library_id: libPlanetId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] },
      { video_id: vTopicClassified, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
      { video_id: vTopicNeedsReview, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 30, is_recommended_start: false, timestamps_json: [] },
      { video_id: vTopicImported, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 40, is_recommended_start: false, timestamps_json: [] },
      { video_id: vTopicExcluded, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 50, is_recommended_start: false, timestamps_json: [] },
      { video_id: vTopicUnavailable, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 60, is_recommended_start: false, timestamps_json: [] },
      { video_id: vTopicLocked, library_id: libTopicId, teaching_scope: 'direct', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 70, is_recommended_start: false, timestamps_json: [] },
      { video_id: vFoundApproved, library_id: libPlanetId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: false, timestamps_json: [] },
      { video_id: vFoundClassified, library_id: libBasicsId, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: false, timestamps_json: [] },
    ],
    knowledge_source_videos: [
      { source_id: sourceId, video_id: vTopicClassified },
      { source_id: sourceId, video_id: vTopicNeedsReview },
      { source_id: sourceId, video_id: vTopicImported },
    ],
    knowledge_user_collections: [],
  };

  setSupabaseAdminOverrideForTest(createMockSupabase(store));

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/knowledge', knowledgeRouter);
    app.use(
      '/api/admin/knowledge',
      (req: any, res, next) => {
        const authHeader = req.headers['authorization'];
        if (!authHeader) {
          res.status(401).json({ error: 'Unauthorized' });
          return;
        }
        if (authHeader === 'Bearer admin-token') {
          req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
          next();
          return;
        }
        res.status(403).json({ error: 'Forbidden' });
      },
      adminKnowledgeRouter
    );

    const agent = request(app);

    // A) Library detail route in Broad mode: returns primary videos + deduplicated foundationalVideos at end
    const broadDetailRes = await agent
      .get('/api/knowledge/library/vedic-saturn-in-5th-house')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(broadDetailRes.status, 200);
    const broadPrimaryIds = (broadDetailRes.body.library.videos as Array<{ id: string }>).map((v) => v.id);
    const broadFoundIds = (
      (broadDetailRes.body.library.foundationalVideos || []) as Array<{ id: string }>
    ).map((v) => v.id);

    assert.deepEqual(
      broadPrimaryIds,
      [vTopicApproved, vTopicClassified],
      'Primary videos must keep editorial order (Start Here first) and exclude needs_review/imported'
    );
    assert.ok(!broadPrimaryIds.includes(vFoundApproved), 'Foundational video must NOT mix into primary videos');
    assert.ok(!broadFoundIds.includes(vTopicApproved), 'Primary video also linked to foundation library must NOT duplicate in foundationalVideos');
    assert.deepEqual(
      broadFoundIds,
      [vFoundApproved, vFoundClassified],
      'Broad mode foundationalVideos must include both approved and classified supporting primers in priority order'
    );
    assert.deepEqual(broadDetailRes.body.library.searchKeywords, ['saturn in 5th house vedic astrology']);

    // B) Library detail route in Curated mode: foundationalVideos honors approved-only gating!
    store.platform_settings[0].value_json = { publicationMode: 'curated' };
    invalidateAllPlatformCaches();
    const curatedDetailRes = await agent
      .get('/api/knowledge/library/vedic-saturn-in-5th-house')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(curatedDetailRes.status, 200);
    const curatedFoundIds = (
      (curatedDetailRes.body.library.foundationalVideos || []) as Array<{ id: string }>
    ).map((v) => v.id);
    assert.deepEqual(
      curatedFoundIds,
      [vFoundApproved],
      'Curated mode must hide classified foundational videos'
    );

    // C) Admin security check on bulk approve routes
    const unauthApprove = await agent.post(`/api/admin/knowledge/libraries/${libTopicId}/approve-all`);
    assert.equal(unauthApprove.status, 401);
    const nonAdminApprove = await agent
      .post(`/api/admin/knowledge/libraries/${libTopicId}/approve-all`)
      .set('Authorization', 'Bearer regular-token');
    assert.equal(nonAdminApprove.status, 403);

    // D) Bulk Approve via POST /libraries/:id/approve-all
    const approveAllRes = await agent
      .post(`/api/admin/knowledge/libraries/${libTopicId}/approve-all`)
      .set('Authorization', 'Bearer admin-token')
      .send({ includeLocked: false });
    assert.equal(approveAllRes.status, 200);
    assert.equal(approveAllRes.body.updatedCount, 3, 'Should approve classified, needs_review, and imported');
    assert.equal(approveAllRes.body.lockedSkippedCount, 1, 'Should skip manually locked video by default');

    const getVidStatus = (id: string) =>
      store.knowledge_videos.find((v) => v.id === id)?.publication_status;
    assert.equal(getVidStatus(vTopicClassified), 'approved');
    assert.equal(getVidStatus(vTopicNeedsReview), 'approved');
    assert.equal(getVidStatus(vTopicImported), 'approved');
    assert.equal(getVidStatus(vTopicExcluded), 'excluded', 'Must preserve excluded status');
    assert.equal(getVidStatus(vTopicUnavailable), 'needs_review', 'Must preserve unavailable videos');
    assert.equal(getVidStatus(vTopicLocked), 'needs_review', 'Must preserve locked video when includeLocked=false');

    // Verify editorial link properties were NOT overwritten
    const preservedLink = store.knowledge_video_libraries.find(
      (l) => l.video_id === vTopicApproved && l.library_id === libTopicId
    );
    assert.equal(preservedLink?.editorial_rank, 5);
    assert.equal(preservedLink?.is_recommended_start, true);
    assert.equal(preservedLink?.is_locked_by_editor, true);

    // E) Bulk Approve via POST /videos/bulk with applyToFilter: true & libraryId (including includeLocked toggle)
    // Reset two eligible statuses to test /videos/bulk filtered route
    store.knowledge_videos.find((v) => v.id === vTopicClassified)!.publication_status = 'classified';
    store.knowledge_videos.find((v) => v.id === vTopicClassified)!.editorial_manual_lock = false;
    store.knowledge_videos.find((v) => v.id === vTopicNeedsReview)!.publication_status = 'needs_review';
    store.knowledge_videos.find((v) => v.id === vTopicNeedsReview)!.editorial_manual_lock = false;

    const bulkFilterRes = await agent
      .post('/api/admin/knowledge/videos/bulk')
      .set('Authorization', 'Bearer admin-token')
      .send({
        action: 'approve',
        applyToFilter: true,
        libraryId: libTopicId,
        sourceId,
      });
    assert.equal(bulkFilterRes.status, 200);
    assert.equal(bulkFilterRes.body.updatedCount, 2);
    assert.equal(getVidStatus(vTopicClassified), 'approved');
    assert.equal(getVidStatus(vTopicNeedsReview), 'approved');
    assert.equal(getVidStatus(vTopicExcluded), 'excluded');

    console.log('✅ End-of-library foundational videos & admin bulk topic approval verified');
  } finally {
    setSupabaseAdminOverrideForTest(null);
    clearVerifiedTokenCacheForTests();
    invalidateAllPlatformCaches();
  }

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'DY01-Phase-2-Enhancements',
        foundationalEndOfLibraryVerified: true,
        exploreFurtherVerified: true,
        adminBulkTopicApprovalVerified: true,
      },
      null,
      2
    )
  );
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
