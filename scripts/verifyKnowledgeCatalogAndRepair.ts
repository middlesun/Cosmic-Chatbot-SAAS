/**
 * Offline Verification Suite for Self-Healing Video Catalog, >1,000-Row Taxonomy Sync,
 * Admin Batch Reclassify/Repair, and Public Preview Knowledge Routes.
 *
 * Zero live Supabase calls, zero YouTube API calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgeCatalogAndRepair.ts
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
  buildMasterAstrologicalTaxonomy,
  syncMasterKnowledgeLibraries,
} from '../server/services/knowledgeTaxonomy';
import { loadEligibleCatalog } from '../server/services/knowledgeCatalogService';
import knowledgeRouter from '../server/routes/knowledge';
import publicKnowledgeRouter from '../server/routes/publicKnowledge';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';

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

function createRepairMockSupabase(store: MockStore): {
  client: SupabaseClient;
  snapshotCalls: () => number;
} {
  let snapshotAccessCount = 0;

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private rangeBounds: { from: number; to: number } | null = null;
    private headOnly = false;
    private wantCount = false;
    private mode: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private includeInnerVideoJoin = false;
    private includeNestedVideoJoin = false;
    private includeNestedSourceJoin = false;

    constructor(private table: keyof MockStore) {
      this.rows = store[table];
    }

    select(cols = '', opts?: { count?: 'exact'; head?: boolean }) {
      if (cols.includes('knowledge_videos!inner')) {
        this.includeInnerVideoJoin = true;
      }
      if (cols.includes('knowledge_videos(*)')) {
        this.includeNestedVideoJoin = true;
      }
      if (cols.includes('knowledge_sources(')) {
        this.includeNestedSourceJoin = true;
      }
      if (opts?.count === 'exact') this.wantCount = true;
      if (opts?.head) this.headOnly = true;
      return this;
    }

    insert(data: Record<string, unknown> | Array<Record<string, unknown>>) {
      this.mode = 'insert';
      this.payload = data;
      return this;
    }

    upsert(
      data: Record<string, unknown> | Array<Record<string, unknown>>,
      opts?: { onConflict?: string }
    ) {
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict
        ? opts.onConflict.split(',').map((s) => s.trim())
        : [];
      return this;
    }

    update(patch: Record<string, unknown>) {
      this.mode = 'update';
      this.payload = patch;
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

    or(expr: string) {
      const parts = expr.split(',').map((p) => p.trim());
      this.filters.push((r) =>
        parts.some((p) => {
          const isNull = p.match(/^([a-z0-9_]+)\.is\.null$/i);
          if (isNull) {
            return r[isNull[1]] === null || r[isNull[1]] === undefined;
          }
          const ltMatch = p.match(/^([a-z0-9_]+)\.lt\.(.+)$/i);
          if (ltMatch) {
            const val = r[ltMatch[1]];
            return val !== null && val !== undefined && String(val) < ltMatch[2];
          }
          const ilikeMatch = p.match(/^([a-z0-9_]+)\.ilike\.%(.*)%$/i);
          if (ilikeMatch) {
            return String(r[ilikeMatch[1]] ?? '').toLowerCase().includes(ilikeMatch[2].toLowerCase());
          }
          return false;
        })
      );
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

    range(from: number, to: number) {
      this.rangeBounds = { from, to };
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
      onfulfilled?:
        | ((value: { data: unknown; count?: number; error: null }) => TResult1 | PromiseLike<TResult1>)
        | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; count?: number; error: null }> {
      if (this.mode === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted: Array<Record<string, unknown>> = [];
        for (const raw of items) {
          const item = raw as Record<string, unknown>;
          const nowIso = new Date().toISOString();
          const rec = {
            id:
              item.id ||
              `90000000-0000-4000-8000-${String(this.rows.length + 1).padStart(12, '0')}`,
            created_at: item.created_at || nowIso,
            updated_at: item.updated_at || nowIso,
            ...item,
          };
          this.rows.push(rec);
          inserted.push({ ...rec });
        }
        return {
          data:
            this.expectSingle === 'single' || this.expectSingle === 'maybe'
              ? inserted[0] || null
              : inserted,
          error: null,
        };
      }

      if (this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const out: Array<Record<string, unknown>> = [];
        for (const rawItem of items) {
          const item = rawItem as Record<string, unknown>;
          const existing = this.rows.find((r) =>
            this.onConflictCols.every((c) => r[c] === item[c])
          );
          if (existing) {
            Object.assign(existing, item);
            out.push({ ...existing });
          } else {
            const rec = {
              id: `row-${this.rows.length + 1}`,
              ...item,
            };
            this.rows.push(rec);
            out.push({ ...rec });
          }
        }
        return {
          data: this.expectSingle === 'single' ? out[0] : out,
          error: null,
        };
      }

      const matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) {
          Object.assign(r, patch);
        }
        const out = matched.map((r) => ({ ...r }));
        return {
          data:
            this.expectSingle === 'single' || this.expectSingle === 'maybe'
              ? out[0] || null
              : out,
          error: null,
        };
      }

      if (this.mode === 'delete') {
        const toDelete = new Set(matched);
        store[this.table] = this.rows.filter((r) => !toDelete.has(r));
        this.rows = store[this.table];
        return { data: matched, error: null };
      }

      let result = matched.map((r) => ({ ...r }));

      if (
        (this.includeInnerVideoJoin || this.includeNestedVideoJoin) &&
        this.table === 'knowledge_video_libraries'
      ) {
        result = result
          .map((lnk) => {
            const vid = store.knowledge_videos.find((v) => v.id === lnk.video_id);
            if (!vid) return null;
            return {
              ...lnk,
              knowledge_videos: { ...vid },
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
      }

      if (this.includeNestedSourceJoin && this.table === 'knowledge_source_videos') {
        result = result.map((sv) => ({
          ...sv,
          knowledge_sources: null,
        }));
      }

      const totalCount = result.length;

      if (this.headOnly) {
        return {
          data: null,
          count: totalCount,
          error: null,
        };
      }

      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            if (typeof av === 'number' && typeof bv === 'number') {
              if (av !== bv) return ob.asc ? av - bv : bv - av;
            } else {
              const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
              if (cmp !== 0) return ob.asc ? cmp : -cmp;
            }
          }
          return 0;
        });
      }

      if (this.rangeBounds !== null) {
        result = result.slice(this.rangeBounds.from, this.rangeBounds.to + 1);
      } else if (this.limitNum !== null) {
        result = result.slice(0, this.limitNum);
      }

      return {
        data:
          this.expectSingle === 'single' || this.expectSingle === 'maybe'
            ? result[0] || null
            : result,
        ...(this.wantCount ? { count: totalCount } : {}),
        error: null,
      };
    }
  }

  const client = {
    auth: {
      async getUser(token: string) {
        if (token === 'chris-token') {
          return {
            data: { user: { id: 'user-chris', email: 'chris@cosmiccouncil.pro', user_metadata: {} } },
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
      if (table === 'profile_analytical_snapshots' || table === 'profile_temporal_snapshots') {
        snapshotAccessCount += 1;
        throw new Error(`Snapshot independence violation: accessed ${table}`);
      }
      if (!(table in store)) {
        throw new Error(`Unexpected table queried in mock: ${table}`);
      }
      return new QueryBuilder(table as keyof MockStore);
    },
  } as unknown as SupabaseClient;

  return {
    client,
    snapshotCalls: () => snapshotAccessCount,
  };
}

async function runTests() {
  console.log('[Verify] Starting Catalog Self-Healing, Taxonomy >1000-Row Sync, Repair & Preview verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();

  // -------------------------------------------------------------------------
  // 1. >1,000-row pagination in syncMasterKnowledgeLibraries
  // -------------------------------------------------------------------------
  const generatedTax = buildMasterAstrologicalTaxonomy();
  assert.ok(generatedTax.length > 1000, `Expected >1000 generated taxonomy entries, got ${generatedTax.length}`);

  // Pre-seed all but the last 3 system entries + 1 custom collection
  const preseededLibs = generatedTax.slice(0, generatedTax.length - 3).map((def, idx) => ({
    id: `10000000-0000-4000-8000-${String(idx + 1).padStart(12, '0')}`,
    slug: def.slug,
    title: def.title,
    subtitle: def.subtitle,
    category: def.category,
    tradition: def.tradition,
    collection_scope: 'placement',
    theme_group: '',
    cover_accent: '',
    life_areas: def.life_areas,
    match_spec_json: def.match_spec_json,
    aliases: def.aliases,
    search_keywords: def.search_keywords,
    parent_slug: def.parent_slug,
    sort_order: def.sort_order,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  }));
  preseededLibs.push({
    id: '20000000-0000-4000-8000-000000000001',
    slug: 'astrology-foundations-of-jyotish',
    title: 'Foundations of Jyotish',
    subtitle: 'Curated essentials',
    category: 'foundations',
    tradition: 'shared',
    collection_scope: 'astrology',
    theme_group: 'Foundational Learning',
    cover_accent: 'Core Grammar',
    life_areas: ['education'],
    match_spec_json: { kind: 'custom', conceptKey: 'astrology-foundations-of-jyotish' },
    aliases: [],
    search_keywords: [],
    parent_slug: null,
    sort_order: 10,
    is_system_generated: false,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  });

  const syncStore: MockStore = {
    users: [],
    profiles: [],
    platform_settings: [],
    knowledge_libraries: preseededLibs,
    knowledge_videos: [],
    knowledge_video_libraries: [],
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };
  const syncEnv = createRepairMockSupabase(syncStore);
  const syncResult = await syncMasterKnowledgeLibraries(syncEnv.client);
  assert.equal(
    syncResult.inserted,
    3,
    'Range-paged sync must detect rows past the 1,000-row boundary and insert only the 3 missing slugs'
  );
  assert.equal(syncResult.preservedCustomCount, 1, 'Custom collection must be preserved cleanly');
  const uniqueSlugsAfterSync = new Set(syncStore.knowledge_libraries.map((r) => String(r.slug)));
  assert.equal(
    uniqueSlugsAfterSync.size,
    generatedTax.length + 1,
    'No duplicate taxonomy slugs may be inserted past row 1,000'
  );
  console.log('✅ >1,000-row taxonomy sync pagination verified cleanly');

  // -------------------------------------------------------------------------
  // 2. Self-Healing Runtime Bridge + Watch Fallback + Admin Repair + Public Preview
  // -------------------------------------------------------------------------
  const chrisChart = compileBirthChartLocalDeterministicFallback({
    name: 'Chris',
    birthDate: '1985-12-25',
    birthTime: '04:33:00',
    birthCity: 'Bardhaman',
    birthCountry: 'India',
    latitude: 23.2324,
    longitude: 87.8615,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });

  const vidSunId = '40000000-0000-4000-8000-000000000001';
  const vidScorpioId = '40000000-0000-4000-8000-000000000002';
  const vidLockedClassifiedId = '40000000-0000-4000-8000-000000000003';
  const vidNeedsReviewId = '40000000-0000-4000-8000-000000000004';

  const brokenStore: MockStore = {
    users: [
      { id: 'user-chris', email: 'chris@cosmiccouncil.pro', preferred_video_language: 'en', is_admin: false },
      { id: 'admin-1', email: 'admin@cosmiccouncil.pro', preferred_video_language: 'en', is_admin: true },
    ],
    profiles: [
      {
        id: 'prof-chris',
        user_id: 'user-chris',
        name: 'Chris',
        short_name: 'Chris',
        is_default: true,
        is_activated: true,
        birth_date: '1985-12-25',
        birth_time: '04:33:00',
        birth_city: 'Bardhaman',
        birth_country: 'India',
        latitude: 23.2324,
        longitude: 87.8615,
        timezone_offset: 5.5,
        chart_json: chrisChart.chartJson,
        updated_at: '2026-12-01T00:00:00.000Z',
      },
    ],
    platform_settings: [
      { key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' } },
    ],
    // Simulate a DB where placement libraries are incomplete/un-synced AND knowledge_video_libraries is EMPTY!
    knowledge_libraries: [
      {
        id: '20000000-0000-4000-8000-000000000010',
        slug: 'astrology-foundations-of-jyotish',
        title: 'Foundations of Jyotish',
        subtitle: 'Core Jyotish grammar',
        category: 'foundations',
        tradition: 'shared',
        collection_scope: 'astrology',
        theme_group: 'Foundational Learning',
        cover_accent: 'Core',
        life_areas: ['education'],
        match_spec_json: { kind: 'custom', conceptKey: 'astrology-foundations-of-jyotish' },
        aliases: [],
        search_keywords: [],
        parent_slug: null,
        sort_order: 10,
        is_system_generated: false,
        is_active: true,
        editorial_notes: '',
      },
    ],
    knowledge_videos: [
      {
        id: vidSunId,
        youtube_video_id: '0WBnagbVqkE',
        title: "Heartbreak & Sun's method of finding Happiness, Clarity and Confidence",
        description_excerpt: 'Surya and Lagna clarity in Vedic astrology.',
        tags_excerpt: ['Sun', 'Surya'],
        duration_sec: 1210,
        language: 'en',
        channel_id: 'chan-vo',
        channel_title: 'Vedic Oracle By Kadambari',
        thumbnail_url: 'https://i.ytimg.com/vi/0WBnagbVqkE/hqdefault.jpg',
        published_at: '2026-11-10T00:00:00.000Z',
        publication_status: 'classified',
        classification_status: 'clear',
        classification_evidence_json: {
          explanation: 'Matched vedic-planet-sun from title.',
        },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: vidScorpioId,
        youtube_video_id: 'sco_asc_002',
        title: 'Scorpio Ascendant (Vrishchika Lagna) Career & Mars Placement',
        description_excerpt: 'Understanding Scorpio Lagna and Mangala.',
        tags_excerpt: ['Scorpio Ascendant', 'Mars'],
        duration_sec: 950,
        language: 'en',
        channel_id: 'chan-vo',
        channel_title: 'Vedic Oracle By Kadambari',
        thumbnail_url: 'https://i.ytimg.com/vi/sco_asc_002/hqdefault.jpg',
        published_at: '2026-11-11T00:00:00.000Z',
        publication_status: 'classified',
        classification_status: 'clear',
        classification_evidence_json: {
          explanation: 'Matched vedic-ascendant-scorpio from title.',
        },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: vidLockedClassifiedId,
        youtube_video_id: 'locked_sun_3',
        title: 'Manually Approved Sun in 2nd House Wisdom',
        description_excerpt: 'Surya in 2nd house dharma analysis.',
        tags_excerpt: ['Sun in 2nd House'],
        duration_sec: 800,
        language: 'en',
        channel_id: 'chan-vo',
        channel_title: 'Vedic Oracle By Kadambari',
        thumbnail_url: 'https://i.ytimg.com/vi/locked_sun_3/hqdefault.jpg',
        published_at: '2026-11-12T00:00:00.000Z',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: {
          explanation: 'Matched vedic-sun-in-2nd-house from title.',
        },
        editorial_manual_lock: true,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: vidNeedsReviewId,
        youtube_video_id: '001xMUcEbvw',
        title: 'Marriage Nakshatra, A Nakshatra That Influences Your Love Life & Partnerships',
        description_excerpt: '',
        tags_excerpt: [],
        duration_sec: 1045,
        language: 'en',
        channel_id: 'chan-vo',
        channel_title: 'Vedic Oracle By Kadambari',
        thumbnail_url: 'https://i.ytimg.com/vi/001xMUcEbvw/hqdefault.jpg',
        published_at: '2026-11-09T00:00:00.000Z',
        publication_status: 'needs_review',
        classification_status: 'unmatched',
        classification_evidence_json: { explanation: 'Queued for editorial review.' },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
    ],
    knowledge_video_libraries: [], // <-- Completely empty join table!
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };

  const mockEnv = createRepairMockSupabase(brokenStore);

  // Confirm Public Preview returns { live: false } cleanly when supabaseAdmin is null
  setSupabaseAdminOverrideForTest(null);
  {
    const publicApp = express();
    publicApp.use('/api/public/knowledge', publicKnowledgeRouter);
    const offlinePreviewRes = await request(publicApp).get('/api/public/knowledge/feed');
    assert.equal(offlinePreviewRes.status, 200);
    assert.equal(offlinePreviewRes.body.live, false, 'Public feed must return live:false cleanly when DB unavailable');
  }

  // Activate mock Supabase
  setSupabaseAdminOverrideForTest(mockEnv.client);

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/public/knowledge', publicKnowledgeRouter);
    app.use('/api/knowledge', knowledgeRouter);
    app.use(
      '/api/admin/knowledge',
      (req: any, res, next) => {
        if (req.headers['authorization'] === 'Bearer admin-token') {
          req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
          next();
          return;
        }
        res.status(403).json({ error: 'Forbidden' });
      },
      adminKnowledgeRouter
    );

    const agent = request(app);

    // 2A. Direct catalog diagnostics test before any DB repair
    const directCatalog = await loadEligibleCatalog(mockEnv.client, 'broad');
    assert.equal(directCatalog.diagnostics.eligibleVideosCount, 3);
    assert.equal(directCatalog.diagnostics.unlinkedClassifiedCount, 3);
    assert.equal(directCatalog.diagnostics.selfHealedVideoCount, 3);

    // 2B. Logged-in GET endpoints do NOT run runtime classifyVideoDeterministic when join table is empty
    const chrisFeedPre = await agent
      .get('/api/knowledge/feed?lens=my_chart&profileId=prof-chris')
      .set('Authorization', 'Bearer chris-token');
    assert.equal(chrisFeedPre.status, 200);
    assert.equal(
      chrisFeedPre.body.feedVideos.length,
      0,
      'GET /feed must fail closed with 0 videos when join table is empty instead of running runtime classification'
    );

    const chrisWatchPre = await agent
      .get(`/api/knowledge/video/${vidSunId}?profileId=prof-chris`)
      .set('Authorization', 'Bearer chris-token');
    assert.equal(chrisWatchPre.status, 200);
    assert.equal(
      chrisWatchPre.body.chartApplicationFacts.length,
      0,
      'GET /video must not synthesize unpersisted runtime links before repair'
    );

    // 2D. Public Preview endpoints return cleanly without admin leaks
    const previewCtx = await agent.get('/api/public/knowledge/context');
    assert.equal(previewCtx.status, 200);
    assert.equal(previewCtx.body.live, true);
    assert.equal(previewCtx.body.isAdmin, false);

    const previewFeedPre = await agent.get('/api/public/knowledge/feed?lens=my_chart');
    assert.equal(previewFeedPre.status, 200);
    assert.equal(previewFeedPre.body.live, true);
    assert.equal(previewFeedPre.body.feedVideos.length, 0);

    const previewWatch = await agent.get(`/api/public/knowledge/video/${vidSunId}`);
    assert.equal(previewWatch.status, 200);
    assert.equal(previewWatch.body.live, true);
    assert.equal(
      previewWatch.body.adminInspection,
      undefined,
      'Public Watch endpoint must never expose adminInspection'
    );

    // 2E. Stale summary exposes unlinkedClassifiedCount BEFORE repair
    const preSummary = await agent
      .get('/api/admin/knowledge/maintenance/stale-summary')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(preSummary.status, 200);
    assert.equal(preSummary.body.unlinkedClassifiedCount, 3);

    // 2F. Admin single-video reclassify persists library links & cleans stale unlocked links
    const singleReclassify = await agent
      .post(`/api/admin/knowledge/videos/${vidSunId}/reclassify`)
      .set('Authorization', 'Bearer admin-token');
    assert.equal(singleReclassify.status, 200);
    assert.equal(singleReclassify.body.reclassified, true);
    assert.ok(singleReclassify.body.linkedCount >= 1);

    // Manually lock an editor link on vidSunId and confirm single reclassify preserves it
    const existingSunLink = brokenStore.knowledge_video_libraries.find(
      (l) => l.video_id === vidSunId
    );
    assert.ok(existingSunLink, 'Single reclassify must persist link in knowledge_video_libraries');
    const customLockedLibId = '20000000-0000-4000-8000-000000000010';
    brokenStore.knowledge_video_libraries.push({
      video_id: vidSunId,
      library_id: customLockedLibId,
      teaching_scope: 'direct',
      assignment_source: 'manual',
      is_locked_by_editor: true,
      editorial_rank: 5,
      is_recommended_start: true,
      timestamps_json: [],
    });

    const secondSingleReclassify = await agent
      .post(`/api/admin/knowledge/videos/${vidSunId}/reclassify`)
      .set('Authorization', 'Bearer admin-token');
    assert.equal(secondSingleReclassify.status, 200);
    assert.ok(
      brokenStore.knowledge_video_libraries.some(
        (l) => l.video_id === vidSunId && l.library_id === customLockedLibId && l.is_locked_by_editor
      ),
      'Single reclassify must preserve editor-locked library associations'
    );

    // 2G. Admin Reclassify & Link All syncs full >1,000-row taxonomy and links remaining classified + locked videos across multiple 50-row batches
    for (let i = 5; i <= 56; i++) {
      const title =
        i === 5
          ? 'Jupiter Mahadasha Wisdom & Growth #5'
          : i === 6
          ? 'Sun in 11th House Gains & Purpose #6'
          : `Batch Sun Dharma Discourse #${i}`;
      const tags =
        i === 5
          ? ['Jupiter Mahadasha']
          : i === 6
          ? ['Sun in 11th House']
          : ['Sun'];
      brokenStore.knowledge_videos.push({
        id: `40000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
        youtube_video_id: `batch_sun_${i}`,
        title,
        description_excerpt: 'Surya & Guru teaching.',
        tags_excerpt: tags,
        duration_sec: 600,
        language: 'en',
        channel_id: 'chan-vo',
        channel_title: 'Vedic Oracle By Kadambari',
        thumbnail_url: `https://i.ytimg.com/vi/batch_sun_${i}/hqdefault.jpg`,
        published_at: '2026-11-12T00:00:00.000Z',
        publication_status: 'classified',
        classification_status: 'clear',
        classification_evidence_json: { explanation: `Matched from title #${i}.` },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      });
    }

    const batch1 = await agent
      .post('/api/admin/knowledge/videos/reclassify-all')
      .set('Authorization', 'Bearer admin-token')
      .send({ offset: 0, limit: 50, onlyMissingLinks: false });
    assert.equal(batch1.status, 200);
    assert.equal(batch1.body.processedInBatch, 50);
    assert.equal(batch1.body.hasMore, true, 'First batch of 50 out of 56 videos must report hasMore=true');
    assert.ok(batch1.body.taxonomySynced, 'First batch (offset 0) must run syncMasterKnowledgeLibraries');

    const batch2 = await agent
      .post('/api/admin/knowledge/videos/reclassify-all')
      .set('Authorization', 'Bearer admin-token')
      .send({ offset: batch1.body.nextOffset, limit: 50, onlyMissingLinks: false });
    assert.equal(batch2.status, 200);
    assert.equal(batch2.body.processedInBatch, 6);
    assert.equal(batch2.body.hasMore, false);

    // Confirm even the manually locked approved video (vidLockedClassifiedId) got repaired
    assert.ok(
      brokenStore.knowledge_video_libraries.some((l) => l.video_id === vidLockedClassifiedId),
      'Batch repair must link classified/approved unlinked videos even if editorial_manual_lock is true'
    );

    const postSummary = await agent
      .get('/api/admin/knowledge/maintenance/stale-summary')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(postSummary.status, 200);
    assert.equal(
      postSummary.body.unlinkedClassifiedCount,
      0,
      'unlinkedClassifiedCount must drop to 0 after Sync & Link All Videos'
    );

    // 2H. After Admin repair (and automatic cache invalidation), GET endpoints return persisted videos immediately
    const chrisFeedPost = await agent
      .get('/api/knowledge/feed?lens=my_chart&profileId=prof-chris')
      .set('Authorization', 'Bearer chris-token');
    assert.equal(chrisFeedPost.status, 200);
    assert.ok(
      chrisFeedPost.body.feedVideos.length >= 2,
      `Logged-in feed must return repaired videos immediately after Admin repair, got ${chrisFeedPost.body.feedVideos.length}`
    );

    const chrisWatchPost = await agent
      .get(`/api/knowledge/video/${vidSunId}?profileId=prof-chris`)
      .set('Authorization', 'Bearer chris-token');
    assert.equal(chrisWatchPost.status, 200);
    assert.ok(
      chrisWatchPost.body.relatedLibraries.some((r: { slug: string }) => r.slug === 'vedic-planet-sun'),
      'Watch detail must include vedic-planet-sun in relatedLibraries after repair'
    );

    const chrisWatchScorpioPost = await agent
      .get(`/api/knowledge/video/${vidScorpioId}?profileId=prof-chris`)
      .set('Authorization', 'Bearer chris-token');
    assert.equal(chrisWatchScorpioPost.status, 200);
    assert.ok(
      chrisWatchScorpioPost.body.chartApplicationFacts.length >= 1,
      'Watch detail must resolve chartApplicationFacts from persisted chart-specific links'
    );

    const previewFeedPost = await agent.get('/api/public/knowledge/feed?lens=my_chart');
    assert.equal(previewFeedPost.status, 200);
    assert.equal(previewFeedPost.body.live, true);
    assert.ok(
      previewFeedPost.body.feedVideos.length >= 2,
      'Public Preview feed must return repaired live DB catalog after Admin repair'
    );

    assert.equal(mockEnv.snapshotCalls(), 0, 'Zero profile_analytical_snapshots reads permitted');
    console.log('✅ Targeted catalog, Watch strictness, Public Preview & Admin Sync & Link All Videos verified!');
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
