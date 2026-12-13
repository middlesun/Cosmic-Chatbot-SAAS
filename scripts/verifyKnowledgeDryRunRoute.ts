/**
 * Offline Express + Supertest Verification Suite for Sub-Phase 4.2:
 * `dryRun` Mode on POST /api/admin/knowledge/videos/reclassify-all &
 * Read-Only Reconciliation Audit CLI Guard.
 *
 * Zero live Supabase calls, zero YouTube/OpenRouter API calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgeDryRunRoute.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  invalidateKnowledgeCatalogCache,
  loadChartTargetedCatalog,
} from '../server/services/knowledgeCatalogService';
import { extractVedicChartFacts } from '../server/services/knowledgeProfileMatcher';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import {
  buildBuiltinOfflineFixture,
  createReadOnlySupabaseGuard,
  ReadOnlySupabaseGuardError,
  runReadOnlyDbAudit,
  runSnapshotAudit,
} from './auditKnowledgeCatalogReconciliation';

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

interface WriteSpyStats {
  inserts: number;
  upserts: number;
  updates: number;
  deletes: number;
  rpcs: number;
  totalWrites: () => number;
  reset: () => void;
}

function createDryRunSpyMockSupabase(store: MockStore): {
  client: SupabaseClient;
  spy: WriteSpyStats;
} {
  const spy: WriteSpyStats = {
    inserts: 0,
    upserts: 0,
    updates: 0,
    deletes: 0,
    rpcs: 0,
    totalWrites() {
      return this.inserts + this.upserts + this.updates + this.deletes + this.rpcs;
    },
    reset() {
      this.inserts = 0;
      this.upserts = 0;
      this.updates = 0;
      this.deletes = 0;
      this.rpcs = 0;
    },
  };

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
    private includeNestedSourceJoin = false;
    private includeInnerVideoJoin = false;

    constructor(private table: keyof MockStore) {
      this.rows = store[table];
    }

    select(cols = '', opts?: { count?: 'exact'; head?: boolean }) {
      if (cols.includes('knowledge_sources(')) {
        this.includeNestedSourceJoin = true;
      }
      if (cols.includes('knowledge_videos!inner')) {
        this.includeInnerVideoJoin = true;
      }
      if (opts?.count === 'exact') this.wantCount = true;
      if (opts?.head) this.headOnly = true;
      return this;
    }

    insert(data: Record<string, unknown> | Array<Record<string, unknown>>) {
      spy.inserts += 1;
      this.mode = 'insert';
      this.payload = data;
      return this;
    }

    upsert(
      data: Record<string, unknown> | Array<Record<string, unknown>>,
      opts?: { onConflict?: string }
    ) {
      spy.upserts += 1;
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict
        ? opts.onConflict.split(',').map((s) => s.trim())
        : [];
      return this;
    }

    update(patch: Record<string, unknown>) {
      spy.updates += 1;
      this.mode = 'update';
      this.payload = patch;
      return this;
    }

    delete() {
      spy.deletes += 1;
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
      const splitTopLevel = (s: string): string[] => {
        const parts: string[] = [];
        let depth = 0;
        let start = 0;
        for (let i = 0; i < s.length; i++) {
          const ch = s[i];
          if (ch === '(') depth += 1;
          else if (ch === ')') depth = Math.max(0, depth - 1);
          else if (ch === ',' && depth === 0) {
            const p = s.slice(start, i).trim();
            if (p) parts.push(p);
            start = i + 1;
          }
        }
        const tail = s.slice(start).trim();
        if (tail) parts.push(tail);
        return parts;
      };

      const evalSimple = (r: Record<string, unknown>, sp: string): boolean => {
        const isNull = sp.match(/^([a-z0-9_]+)\.is\.null$/i);
        if (isNull) return r[isNull[1]] === null || r[isNull[1]] === undefined;
        const eqM = sp.match(/^([a-z0-9_]+)\.eq\.(.+)$/i);
        if (eqM) return String(r[eqM[1]]) === eqM[2];
        const inM = sp.match(/^([a-z0-9_]+)\.in\.\((.+)\)$/i);
        if (inM) {
          const vals = new Set(inM[2].split(',').map((v) => v.trim()));
          return vals.has(String(r[inM[1]]));
        }
        return false;
      };

      const clauses = splitTopLevel(expr);
      this.filters.push((r) =>
        clauses.some((clause) => {
          const andMatch = clause.match(/^and\((.+)\)$/i);
          if (andMatch) {
            return splitTopLevel(andMatch[1]).every((sp) => evalSimple(r, sp));
          }
          return evalSimple(r, clause);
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
          const rec = {
            id:
              item.id ||
              `90000000-0000-4000-8000-${String(this.rows.length + 1).padStart(12, '0')}`,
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
            const rec = { id: `row-${this.rows.length + 1}`, ...item };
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

      if (this.includeInnerVideoJoin && this.table === 'knowledge_video_libraries') {
        result = result
          .map((lnk) => {
            const vid = store.knowledge_videos.find((v) => v.id === lnk.video_id);
            if (!vid) return null;
            return { ...lnk, knowledge_videos: { ...vid } };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
      }

      if (this.includeNestedSourceJoin && this.table === 'knowledge_source_videos') {
        result = result.map((sv) => ({ ...sv, knowledge_sources: null }));
      }

      const totalCount = result.length;
      if (this.headOnly) {
        return { data: null, count: totalCount, error: null };
      }

      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            const cmp = String(av ?? '').localeCompare(String(bv ?? ''));
            if (cmp !== 0) return ob.asc ? cmp : -cmp;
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
    from(table: string) {
      if (!(table in store)) {
        throw new Error(`Unexpected table queried in mock: ${table}`);
      }
      return new QueryBuilder(table as keyof MockStore);
    },
    rpc() {
      spy.rpcs += 1;
      return Promise.resolve({ data: null, error: null });
    },
  } as unknown as SupabaseClient;

  return { client, spy };
}

function buildSeededLibraries(omitSlugs: Set<string> = new Set()) {
  return buildMasterAstrologicalTaxonomy()
    .filter((t) => !omitSlugs.has(t.slug))
    .map((def, idx) => ({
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
    }));
}

function buildSeededVideos(libIdBySlug: Map<string, string>) {
  const house12Id = libIdBySlug.get('vedic-house-12th')!;
  const saturn5Id = libIdBySlug.get('vedic-saturn-in-5th-house')!;
  const sunId = libIdBySlug.get('vedic-planet-sun')!;
  const venus7Id = libIdBySlug.get('vedic-venus-in-7th-house')!;

  const videos: Array<Record<string, unknown>> = [
    {
      id: '40000000-0000-4000-8000-000000000001',
      youtube_video_id: 'conj_repair_1',
      title: 'Sun and Saturn Conjunction in 7th House in Capricorn',
      description_excerpt: '',
      tags_excerpt: [],
      language: 'en',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Pre-Phase-1 partial' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet', divisionalChart: 'D1', planet: 'Sun' }],
      },
      content_channel: 'personal_chart',
      editorial_manual_lock: false,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
    },
    {
      id: '40000000-0000-4000-8000-000000000002',
      youtube_video_id: 'transit_recover_2',
      title: 'Jupiter Transit May 2026',
      description_excerpt: '',
      tags_excerpt: [],
      language: 'en',
      publication_status: 'needs_review',
      classification_status: 'unmatched',
      classification_evidence_json: { explanation: 'Legacy unmatched' },
      applicability_json: null,
      content_channel: 'personal_chart',
      editorial_manual_lock: false,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
    },
    {
      id: '40000000-0000-4000-8000-000000000003',
      youtube_video_id: 'locked_vid_3',
      title: 'Locked Curated Video Without Placement Tokens',
      description_excerpt: '',
      tags_excerpt: [],
      language: 'en',
      publication_status: 'approved',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Manual editorial approval' },
      applicability_json: { version: 1, mode: 'exact_all', chartScope: 'D1', requiredClauses: [], predicateSummary: 'Locked' },
      content_channel: 'personal_chart',
      editorial_manual_lock: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
    },
    {
      id: '40000000-0000-4000-8000-000000000004',
      youtube_video_id: 'excl_vid_4',
      title: 'Mars in 9th House',
      description_excerpt: '',
      tags_excerpt: [],
      language: 'en',
      publication_status: 'excluded',
      classification_status: 'unmatched',
      classification_evidence_json: { exclusionReason: 'Excluded by editor' },
      applicability_json: null,
      content_channel: 'personal_chart',
      editorial_manual_lock: false,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
    },
  ];

  for (let i = 5; i <= 32; i++) {
    videos.push({
      id: `40000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
      youtube_video_id: `batch_vid_${i}`,
      title:
        i % 2 === 0
          ? `Moon in 8th House for Virgo Ascendant #${i}`
          : `Rahu Through All 12 Houses Overview #${i}`,
      description_excerpt: '',
      tags_excerpt: [],
      language: 'en',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Old explanation' },
      applicability_json: null,
      content_channel: 'personal_chart',
      editorial_manual_lock: false,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
    });
  }

  const links: Array<Record<string, unknown>> = [
    // Stale unlocked link + protected manual/editor-locked links on vid 1
    {
      video_id: '40000000-0000-4000-8000-000000000001',
      library_id: house12Id,
      assignment_source: 'deterministic',
      is_locked_by_editor: false,
    },
    {
      video_id: '40000000-0000-4000-8000-000000000001',
      library_id: saturn5Id,
      assignment_source: 'deterministic',
      is_locked_by_editor: true,
    },
    // Locked video link
    {
      video_id: '40000000-0000-4000-8000-000000000003',
      library_id: sunId,
      assignment_source: 'manual',
      is_locked_by_editor: true,
    },
    // Excluded video: 1 stale auto link (should delete) + 1 manual link (must survive)
    {
      video_id: '40000000-0000-4000-8000-000000000004',
      library_id: sunId,
      assignment_source: 'deterministic',
      is_locked_by_editor: false,
    },
    {
      video_id: '40000000-0000-4000-8000-000000000004',
      library_id: venus7Id,
      assignment_source: 'manual',
      is_locked_by_editor: false,
    },
  ];

  return { videos, links };
}

async function runTests() {
  console.log('[Verify 4.2] Starting dryRun route, 1:1 parity & Read-Only Guard tests...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();
  invalidateKnowledgeCatalogCache();

  // -------------------------------------------------------------------------
  // 1. Test missing taxonomy preview in dryRun: true (zero taxonomy inserts)
  // -------------------------------------------------------------------------
  const missingSlug = 'vedic-moon-in-8th-house';
  const partialLibs = buildSeededLibraries(new Set([missingSlug]));
  const partialLibMap = new Map(partialLibs.map((l) => [String(l.slug), String(l.id)]));
  const partialVideos = buildSeededVideos(partialLibMap);

  const partialStore: MockStore = {
    users: [{ id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true }],
    profiles: [],
    platform_settings: [],
    knowledge_libraries: partialLibs,
    knowledge_videos: partialVideos.videos,
    knowledge_video_libraries: partialVideos.links,
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };

  const partialMock = createDryRunSpyMockSupabase(partialStore);
  setSupabaseAdminOverrideForTest(partialMock.client);

  try {
    const app = express();
    app.use(express.json());
    app.use(
      '/api/admin/knowledge',
      (req: any, _res, next) => {
        req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
        next();
      },
      adminKnowledgeRouter
    );

    const partialDryRes = await request(app)
      .post('/api/admin/knowledge/videos/reclassify-all')
      .send({ dryRun: true, offset: 0, limit: 25 });

    assert.equal(partialDryRes.status, 200);
    assert.equal(partialDryRes.body.dryRun, true);
    assert.equal(partialDryRes.body.taxonomySynced, false);
    assert.equal(partialMock.spy.totalWrites(), 0, 'dryRun must perform ZERO DB writes');
    assert.deepEqual(
      partialDryRes.body.unregisteredTaxonomySlugs,
      [missingSlug],
      'dryRun must surface unregistered master taxonomy slugs without writing'
    );
    assert.ok(
      partialDryRes.body.diffSummary.missingLibrarySlugs.includes(missingSlug),
      'diffSummary.missingLibrarySlugs must report classifier matches absent from DB'
    );
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }

  // -------------------------------------------------------------------------
  // 2. Full 1:1 Parity: paginated dryRun: true -> paginated dryRun: false
  // -------------------------------------------------------------------------
  const fullLibs = buildSeededLibraries();
  const fullLibMap = new Map(fullLibs.map((l) => [String(l.slug), String(l.id)]));
  const fullSeed = buildSeededVideos(fullLibMap);
  const chart = compileBirthChartLocalDeterministicFallback({
    name: 'Audit',
    birthDate: '1990-05-15',
    birthTime: '08:15:00',
    birthCity: 'Jaipur',
    birthCountry: 'India',
    latitude: 26.9124,
    longitude: 75.7873,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });
  const facts = extractVedicChartFacts(chart.chartJson, null);

  const mainStore: MockStore = {
    users: [{ id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true }],
    profiles: [],
    platform_settings: [],
    knowledge_libraries: fullLibs,
    knowledge_videos: fullSeed.videos,
    knowledge_video_libraries: fullSeed.links,
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };
  const snapshotBeforeDryRun = JSON.stringify(mainStore);

  const mainMock = createDryRunSpyMockSupabase(mainStore);
  setSupabaseAdminOverrideForTest(mainMock.client);

  try {
    const app = express();
    app.use(express.json());
    app.use(
      '/api/admin/knowledge',
      (req: any, _res, next) => {
        req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
        next();
      },
      adminKnowledgeRouter
    );

    // Warm catalog cache BEFORE dryRun to verify dryRun skips invalidateKnowledgeCatalogCache()
    invalidateKnowledgeCatalogCache();
    const warmPre = await loadChartTargetedCatalog(mainMock.client, {
      publicationMode: 'broad',
      facts,
      lens: 'my_chart',
    });
    assert.equal(warmPre.cacheHit, false);
    assert.equal(
      mainMock.spy.inserts + mainMock.spy.upserts + mainMock.spy.updates + mainMock.spy.deletes,
      0
    );
    mainMock.spy.reset();

    // Paginate dryRun: true (limit 25 across 32 videos -> 2 batches)
    const dryBatches: any[] = [];
    let offset = 0;
    for (let guard = 0; guard < 10; guard++) {
      const res = await request(app)
        .post('/api/admin/knowledge/videos/reclassify-all')
        .send({ dryRun: true, offset, limit: 25 });
      assert.equal(res.status, 200);
      assert.equal(res.body.dryRun, true);
      assert.equal(res.body.taxonomySynced, false);
      dryBatches.push(res.body);
      if (!res.body.hasMore) break;
      offset = res.body.nextOffset;
    }

    assert.equal(dryBatches.length, 2, '32 videos with limit 25 must paginate in 2 batches');
    assert.equal(dryBatches[0].processedInBatch, 25);
    assert.equal(dryBatches[0].hasMore, true);
    assert.equal(dryBatches[1].processedInBatch, 7);
    assert.equal(dryBatches[1].hasMore, false);
    assert.equal(mainMock.spy.totalWrites(), 0, 'Zero DB writes allowed across all dryRun batches');
    assert.equal(
      JSON.stringify(mainStore),
      snapshotBeforeDryRun,
      'MockStore must remain byte-for-byte identical after dryRun batches'
    );

    // Verify catalog cache was NOT invalidated by dryRun
    const warmPostDry = await loadChartTargetedCatalog(mainMock.client, {
      publicationMode: 'broad',
      facts,
      lens: 'my_chart',
    });
    assert.equal(warmPostDry.cacheHit, true, 'dryRun must NOT invalidate KnowledgeCatalogCache');

    // Run Read-Only DB Audit CLI function against the same mock client & confirm zero writes + parity
    const dbAudit = await runReadOnlyDbAudit(mainMock.client, { batchSize: 25 });
    assert.equal(mainMock.spy.totalWrites(), 0, 'runReadOnlyDbAudit must perform zero DB writes');
    assert.equal(dbAudit.summary.totalScanned, 32);
    assert.equal(
      dbAudit.summary.wouldUpdateVideos,
      dryBatches[0].wouldUpdateVideos + dryBatches[1].wouldUpdateVideos
    );
    assert.equal(
      dbAudit.summary.wouldDeleteStaleLinks,
      dryBatches[0].wouldDeleteStaleLinks + dryBatches[1].wouldDeleteStaleLinks
    );

    // Now run live batches (dryRun: false, limit: 25) and assert exact 1:1 parity per batch
    const liveBatches: any[] = [];
    offset = 0;
    for (let guard = 0; guard < 10; guard++) {
      const res = await request(app)
        .post('/api/admin/knowledge/videos/reclassify-all')
        .send({ dryRun: false, offset, limit: 25 });
      assert.equal(res.status, 200);
      assert.equal(res.body.dryRun, false);
      liveBatches.push(res.body);
      if (!res.body.hasMore) break;
      offset = res.body.nextOffset;
    }

    assert.equal(liveBatches.length, dryBatches.length);
    for (let i = 0; i < dryBatches.length; i++) {
      assert.equal(
        liveBatches[i].updatedVideos,
        dryBatches[i].wouldUpdateVideos,
        `Batch ${i} updatedVideos must match dryRun wouldUpdateVideos 1:1`
      );
      assert.equal(
        liveBatches[i].linkedPairs,
        dryBatches[i].wouldLinkPairs,
        `Batch ${i} linkedPairs must match dryRun wouldLinkPairs 1:1`
      );
      assert.equal(
        liveBatches[i].deletedStaleLinks,
        dryBatches[i].wouldDeleteStaleLinks,
        `Batch ${i} deletedStaleLinks must match dryRun wouldDeleteStaleLinks 1:1`
      );
      assert.equal(
        liveBatches[i].skippedLocked,
        dryBatches[i].skippedLocked,
        `Batch ${i} skippedLocked must match dryRun skippedLocked 1:1`
      );
    }

    assert.ok(mainMock.spy.totalWrites() > 0, 'dryRun: false must actually persist mutations');

    // Verify locked & manual links survived live run, stale auto-links deleted, excluded stayed excluded
    const saturn5Id = fullLibMap.get('vedic-saturn-in-5th-house')!;
    const house12Id = fullLibMap.get('vedic-house-12th')!;
    const sunId = fullLibMap.get('vedic-planet-sun')!;
    const venus7Id = fullLibMap.get('vedic-venus-in-7th-house')!;

    const vid1Links = mainStore.knowledge_video_libraries.filter(
      (l) => l.video_id === '40000000-0000-4000-8000-000000000001'
    );
    assert.ok(vid1Links.some((l) => l.library_id === saturn5Id && l.is_locked_by_editor === true));
    assert.ok(!vid1Links.some((l) => l.library_id === house12Id));

    const vid4 = mainStore.knowledge_videos.find((v) => v.id === '40000000-0000-4000-8000-000000000004')!;
    assert.equal(vid4.publication_status, 'excluded');
    const vid4Links = mainStore.knowledge_video_libraries.filter((l) => l.video_id === vid4.id);
    assert.ok(!vid4Links.some((l) => l.library_id === sunId), 'Stale auto link on excluded video must be deleted');
    assert.ok(vid4Links.some((l) => l.library_id === venus7Id), 'Manual link on excluded video must survive');

    // Re-run dryRun after live repair -> 0 video updates & 0 stale deletes remaining
    mainMock.spy.reset();
    const postDry1 = await request(app)
      .post('/api/admin/knowledge/videos/reclassify-all')
      .send({ dryRun: true, offset: 0, limit: 50 });
    assert.equal(postDry1.status, 200);
    assert.equal(postDry1.body.wouldUpdateVideos, 0);
    assert.equal(postDry1.body.wouldDeleteStaleLinks, 0);
    assert.equal(mainMock.spy.totalWrites(), 0);

    // -------------------------------------------------------------------------
    // 3. Direct Read-Only Supabase Guard & Built-In Offline Fixture Audit Check
    // -------------------------------------------------------------------------
    const guarded = createReadOnlySupabaseGuard(mainMock.client);
    assert.throws(
      () => (guarded.from('knowledge_videos') as any).insert({ id: 'x' }),
      ReadOnlySupabaseGuardError
    );
    assert.throws(
      () => (guarded.from('knowledge_videos') as any).update({ title: 'x' }),
      ReadOnlySupabaseGuardError
    );
    assert.throws(
      () => (guarded.from('knowledge_videos') as any).upsert([{ id: 'x' }]),
      ReadOnlySupabaseGuardError
    );
    assert.throws(
      () => (guarded.from('knowledge_videos') as any).delete(),
      ReadOnlySupabaseGuardError
    );
    assert.throws(
      () => (guarded as any).rpc('some_mutating_rpc'),
      ReadOnlySupabaseGuardError
    );

    const offlineFixtureReport = runSnapshotAudit(buildBuiltinOfflineFixture(), {
      mode: 'offline_fixture',
    });
    assert.equal(offlineFixtureReport.summary.totalScanned, 4);
    assert.equal(offlineFixtureReport.unregisteredTaxonomySlugs.length, 1);

    console.log(
      JSON.stringify(
        {
          status: 'PASS',
          phase: '4.2-DryRun-And-Audit-CLI',
          dryRunBatches: dryBatches.map((b) => ({
            processedInBatch: b.processedInBatch,
            wouldUpdateVideos: b.wouldUpdateVideos,
            wouldLinkPairs: b.wouldLinkPairs,
            wouldDeleteStaleLinks: b.wouldDeleteStaleLinks,
            skippedLocked: b.skippedLocked,
            hasMore: b.hasMore,
          })),
          liveBatches: liveBatches.map((b) => ({
            processedInBatch: b.processedInBatch,
            updatedVideos: b.updatedVideos,
            linkedPairs: b.linkedPairs,
            deletedStaleLinks: b.deletedStaleLinks,
            skippedLocked: b.skippedLocked,
            hasMore: b.hasMore,
          })),
          readOnlyAuditSummary: dbAudit.summary,
        },
        null,
        2
      )
    );
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
