import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import http from 'node:http';
import type { SupabaseClient } from '@supabase/supabase-js';
import knowledgeRouter from '../server/routes/knowledge';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import {
  invalidateKnowledgeCatalogCache,
  loadChartTargetedCatalog,
} from '../server/services/knowledgeCatalogService';
import {
  assembleDiscoveryView,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';
import {
  matchesChartSearchQuery,
  type KnowledgeLibraryRecord,
  type KnowledgeMatchSpec,
} from '../lib/knowledgeTypes';
import { buildPreviewDiscoverFeed } from '../components/app/previewFixtures';

interface StoreState {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

interface ProfileQueryLog {
  cols: string;
  eqFilters: Array<[string, unknown]>;
}

interface VideoQueryLog {
  cols: string;
  countOpt: string | null;
}

function createPhase2MockSupabase(
  store: StoreState,
  opts?: {
    rpcMode?: 'enabled' | 'missing_pgrst202' | 'absent';
  }
) {
  const profileQueries: ProfileQueryLog[] = [];
  const videoQueries: VideoQueryLog[] = [];
  const videoLibraryInSizes: number[] = [];
  let tableSelectCount = 0;
  let rpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = [];
  const rpcMode = opts?.rpcMode ?? 'absent';

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private eqFilters: Array<[string, unknown]> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private rangeBounds: [number, number] | null = null;
    private selectedCols = '*';
    private countMode: string | null = null;

    constructor(private table: keyof StoreState) {
      this.rows = store[table] || [];
    }

    select(cols = '*', selectOpts?: { count?: string }) {
      this.selectedCols = cols;
      this.countMode = selectOpts?.count || null;
      tableSelectCount += 1;
      return this;
    }

    update(_patch: Record<string, unknown>) {
      return this;
    }

    eq(col: string, val: unknown) {
      this.eqFilters.push([col, val]);
      this.filters.push((r) => r[col] === val);
      return this;
    }

    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }

    in(col: string, vals: unknown[]) {
      if (this.table === 'knowledge_video_libraries' && col === 'video_id') {
        videoLibraryInSizes.push(vals.length);
      }
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    or(_expr: string) {
      return this;
    }

    contains(_col: string, _vals: unknown[]) {
      return this;
    }

    order(col: string, orderOpts?: { ascending?: boolean }) {
      this.orderBys.push({ col, asc: orderOpts?.ascending !== false });
      return this;
    }

    limit(n: number) {
      this.limitNum = n;
      return this;
    }

    range(from: number, to: number) {
      this.rangeBounds = [from, to];
      return this;
    }

    maybeSingle() {
      return this.exec(true);
    }

    single() {
      return this.exec(true);
    }

    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; count?: number; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec(false).then(onfulfilled, onrejected);
    }

    private projectRow(row: Record<string, unknown>): Record<string, unknown> {
      if (!this.selectedCols || this.selectedCols === '*') return { ...row };
      const requested = this.selectedCols
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => s.split('(')[0].trim());
      const out: Record<string, unknown> = {};
      for (const col of requested) {
        if (col in row) out[col] = row[col];
      }
      if (this.table === 'knowledge_video_libraries' && this.selectedCols.includes('knowledge_libraries(')) {
        const lib = (store.knowledge_libraries || []).find((l) => l.id === row.library_id) || null;
        out.knowledge_libraries = lib;
      }
      return out;
    }

    private async exec(isSingle: boolean): Promise<{ data: unknown; count?: number; error: null }> {
      if (this.table === 'profiles') {
        profileQueries.push({
          cols: this.selectedCols,
          eqFilters: [...this.eqFilters],
        });
      } else if (this.table === 'knowledge_videos') {
        videoQueries.push({
          cols: this.selectedCols,
          countOpt: this.countMode,
        });
      }
      let out = this.rows.filter((r) => this.filters.every((fn) => fn(r)));
      const totalMatched = out.length;
      for (let i = this.orderBys.length - 1; i >= 0; i -= 1) {
        const { col, asc } = this.orderBys[i];
        out = [...out].sort((a, b) => {
          const av = a[col];
          const bv = b[col];
          if (av === bv) return 0;
          if (av === undefined || av === null) return 1;
          if (bv === undefined || bv === null) return -1;
          if (av < bv) return asc ? -1 : 1;
          return asc ? 1 : -1;
        });
      }
      if (this.rangeBounds) {
        const [from, to] = this.rangeBounds;
        out = out.slice(from, to + 1);
      } else if (this.limitNum !== null) {
        out = out.slice(0, this.limitNum);
      }
      const projected = out.map((r) => this.projectRow(r));
      if (isSingle) {
        return { data: projected[0] ?? null, count: totalMatched, error: null };
      }
      return { data: projected, count: totalMatched, error: null };
    }
  }

  const client: Record<string, unknown> = {
    auth: {
      getUser: async (token: string) => {
        if (token === 'token-u1') {
          return { data: { user: { id: 'u1', email: 'u1@example.com' } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid token' } };
      },
    },
    from(table: keyof StoreState) {
      return new QueryBuilder(table);
    },
  };

  if (rpcMode !== 'absent') {
    client.rpc = async (fn: string, args: Record<string, unknown>) => {
      rpcCalls.push({ fn, args });
      if (rpcMode === 'missing_pgrst202') {
        return {
          data: null,
          error: {
            code: 'PGRST202',
            message: 'Could not find the function public.get_knowledge_chart_catalog in the schema cache',
          },
        };
      }
      if (fn === 'get_knowledge_chart_catalog') {
        const slugs = Array.isArray(args.p_target_slugs) ? (args.p_target_slugs as string[]) : [];
        const slugSet = new Set(slugs);
        const statuses = Array.isArray(args.p_allowed_statuses)
          ? (args.p_allowed_statuses as string[])
          : ['approved'];
        const statusSet = new Set(statuses);
        const lens = String(args.p_lens || 'my_chart');

        const libs = store.knowledge_libraries.filter((lib) => {
          if (!lib.is_active || lib.tradition === 'western') return false;
          if (lens === 'astrology') return lib.collection_scope === 'astrology';
          if (lens === 'transits') return lib.category === 'transit_principles';
          return (
            (lib.collection_scope || 'placement') === 'placement' &&
            (slugSet.has(String(lib.slug)) ||
              lib.is_system_generated === false ||
              lib.category === 'ascendant_conditional')
          );
        });
        const libIds = new Set(libs.map((l) => String(l.id)));
        const videos = store.knowledge_videos.filter(
          (v) =>
            Boolean(v.embeddable) &&
            v.yt_availability === 'ok' &&
            !v.is_short &&
            !v.is_horoscope_or_ephemeral &&
            statusSet.has(String(v.publication_status))
        );
        const vidIds = new Set(videos.map((v) => String(v.id)));
        const links = store.knowledge_video_libraries.filter(
          (l) => libIds.has(String(l.library_id)) && vidIds.has(String(l.video_id))
        );
        return { data: { libraries: libs, links, videos }, error: null };
      }
      return { data: null, error: { code: '42883', message: 'unknown rpc' } };
    };
  }

  return {
    client: client as unknown as SupabaseClient,
    profileQueries: () => [...profileQueries],
    videoQueries: () => [...videoQueries],
    videoLibraryInSizes: () => [...videoLibraryInSizes],
    tableSelectCount: () => tableSelectCount,
    rpcCalls: () => [...rpcCalls],
    resetTelemetry: () => {
      profileQueries.length = 0;
      videoQueries.length = 0;
      videoLibraryInSizes.length = 0;
      tableSelectCount = 0;
      rpcCalls = [];
    },
  };
}

function makeLib(overrides: Partial<KnowledgeLibraryRecord> & { id: string; slug: string; title: string }): KnowledgeLibraryRecord {
  return {
    subtitle: '',
    category: 'planet_house',
    tradition: 'vedic',
    collection_scope: 'placement',
    theme_group: '',
    cover_accent: '',
    life_areas: ['identity'],
    match_spec_json: { kind: 'concept', conceptKey: 'test' } as KnowledgeMatchSpec,
    aliases: [],
    search_keywords: [],
    parent_slug: null,
    sort_order: 100,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeVideo(overrides: Partial<EligibleVideoRow> & { id: string; youtube_video_id: string; title: string }): EligibleVideoRow {
  return {
    thumbnail_url: `https://i.ytimg.com/vi/${overrides.youtube_video_id}/hqdefault.jpg`,
    duration_sec: 420,
    channel_id: 'UCtest',
    channel_title: 'Vedic Test Channel',
    published_at: '2025-01-01T00:00:00.000Z',
    language: 'en',
    publication_status: 'approved',
    classification_status: 'classified',
    classification_evidence_json: {},
    editorial_manual_lock: false,
    applicability_json: {
      version: 1,
      chartScope: 'D1',
      mode: 'exact_all',
      requiredClauses: [],
    },
    content_channel: 'personal_chart',
    transit_meta_json: {},
    is_short: false,
    is_horoscope_or_ephemeral: false,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

async function runTests() {
  const chartOne = compileBirthChartLocalDeterministicFallback({
    name: 'Aarav',
    birthDate: '1991-06-15',
    birthTime: '11:45',
    birthCity: 'Delhi',
    birthCountry: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    timezoneOffset: 5.5,
  }).chartJson;
  const chartTwo = compileBirthChartLocalDeterministicFallback({
    name: 'Meera',
    birthDate: '1986-01-05',
    birthTime: '04:10',
    birthCity: 'Mumbai',
    birthCountry: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezoneOffset: 5.5,
  }).chartJson;

  const chartOneFacts = extractVedicChartFacts(chartOne);
  const chartOneAscSign = chartOneFacts.ascendantSign || 'Aries';
  const chartOneAscSlug = `vedic-ascendant-${chartOneAscSign.toLowerCase()}`;
  const libBasics = makeLib({
    id: 'lib-basics',
    slug: chartOneAscSlug,
    title: `${chartOneAscSign} Ascendant`,
    category: 'foundations',
    match_spec_json: { kind: 'ascendant', ascendantSign: chartOneAscSign },
  });
  const vidBasics = makeVideo({
    id: 'vid-basics',
    youtube_video_id: 'basicsYT01',
    title: `${chartOneAscSign} Ascendant Traits`,
    applicability_json: {
      version: 1,
      chartScope: 'D1',
      mode: 'exact_all',
      requiredClauses: [{ kind: 'ascendant', ascendantSign: chartOneAscSign }],
    },
  });
  const linkBasics: EligibleVideoLibraryLinkRow = {
    video_id: 'vid-basics',
    library_id: 'lib-basics',
    teaching_scope: 'general',
    condition_json: null,
    assignment_source: 'manual',
    is_locked_by_editor: true,
    editorial_rank: 1,
    is_recommended_start: true,
    timestamps_json: [],
  };

  const store: StoreState = {
    users: [
      { id: 'u1', email: 'u1@example.com', full_name: 'Seeker One', tier: 'pro', account_status: 'active', credits_balance: 500, is_admin: false, preferred_video_language: 'en' },
      { id: 'u2', email: 'u2@example.com', full_name: 'Other User', tier: 'free', account_status: 'active', credits_balance: 0, is_admin: false, preferred_video_language: 'en' },
    ],
    profiles: [
      {
        id: 'p1-default',
        user_id: 'u1',
        name: 'Aarav',
        short_name: 'Aarav',
        is_default: true,
        is_activated: true,
        birth_date: '1991-06-15',
        birth_time: '11:45',
        birth_city: 'Delhi',
        birth_state: 'DL',
        birth_country: 'IN',
        latitude: 28.6139,
        longitude: 77.209,
        timezone_offset: 5.5,
        created_at: '2025-01-01T00:00:00.000Z',
        chart_json: chartOne,
        natal_truth_dossier_json: {
          schema_version: '3.0',
          layer_a: {
            varga_summary: {},
            planetary_facts: {},
          },
        },
      },
      {
        id: 'p2-inactive',
        user_id: 'u1',
        name: 'Meera',
        short_name: 'Meera',
        is_default: false,
        is_activated: true,
        birth_date: '1986-01-05',
        birth_time: '04:10',
        birth_city: 'Mumbai',
        birth_state: 'MH',
        birth_country: 'IN',
        latitude: 19.076,
        longitude: 72.8777,
        timezone_offset: 5.5,
        created_at: '2025-01-02T00:00:00.000Z',
        chart_json: chartTwo,
        natal_truth_dossier_json: {
          schema_version: '3.0',
          layer_a: {
            varga_summary: {},
            planetary_facts: {},
          },
        },
      },
      {
        id: 'p3-other',
        user_id: 'u2',
        name: 'Stranger',
        short_name: 'Stranger',
        is_default: true,
        is_activated: true,
        birth_date: '1990-02-10',
        created_at: '2025-01-03T00:00:00.000Z',
        chart_json: chartOne,
      },
    ],
    platform_settings: [
      { key: 'knowledge_discovery_config', value_json: { publicationMode: 'curated' } },
    ],
    knowledge_libraries: [libBasics as unknown as Record<string, unknown>],
    knowledge_videos: [
      {
        ...(vidBasics as unknown as Record<string, unknown>),
        embeddable: true,
        yt_availability: 'ok',
      },
    ],
    knowledge_video_libraries: [linkBasics as unknown as Record<string, unknown>],
    knowledge_user_collections: [],
  };

  // =========================================================================
  // 1. MULTI-PROFILE CHART EGRESS ELIMINATION TESTS
  // =========================================================================
  const mockDb = createPhase2MockSupabase(store, { rpcMode: 'enabled' });
  setSupabaseAdminOverrideForTest(mockDb.client);

  const app = express();
  app.use(express.json());
  app.use('/api/knowledge', knowledgeRouter);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}/api/knowledge`;

  try {
    // 1a. GET /context must NOT select chart_json or natal_truth_dossier_json for inactive profiles
    mockDb.resetTelemetry();
    invalidateKnowledgeCatalogCache();
    const ctxRes = await fetch(`${baseUrl}/context`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(ctxRes.status, 200);
    const ctxBody = (await ctxRes.json()) as {
      activeProfileId: string;
      profiles: Array<{ id: string; ascendantSign: string | null; moonSign: string | null }>;
    };
    assert.equal(ctxBody.activeProfileId, 'p1-default');
    assert.equal(ctxBody.profiles.length, 2);

    const p1Summary = ctxBody.profiles.find((p) => p.id === 'p1-default')!;
    const p2Summary = ctxBody.profiles.find((p) => p.id === 'p2-inactive')!;
    assert.ok(p1Summary.ascendantSign, 'Active profile summary should retain ascendantSign');
    assert.equal(p2Summary.ascendantSign, null, 'Inactive profile summary must NOT trigger chart_json parsing');
    assert.equal(p2Summary.moonSign, null);

    const ctxProfileQueries = mockDb.profileQueries();
    assert.ok(
      ctxProfileQueries.every((q) => !q.cols.includes('natal_truth_dossier_json')),
      '/context must NEVER select natal_truth_dossier_json'
    );
    const multiRowCtxQueries = ctxProfileQueries.filter((q) =>
      q.eqFilters.some(([c, v]) => c === 'user_id' && v === 'u1') &&
      !q.eqFilters.some(([c]) => c === 'id')
    );
    assert.ok(multiRowCtxQueries.length >= 1, 'Expected scalar multi-profile query');
    assert.ok(
      multiRowCtxQueries.every((q) => !q.cols.includes('chart_json')),
      `Multi-profile /context query must NEVER select chart_json; got: ${JSON.stringify(multiRowCtxQueries)}`
    );
    assert.ok(
      !ctxProfileQueries.some(
        (q) =>
          q.cols.includes('chart_json') &&
          q.eqFilters.some(([c, v]) => c === 'id' && v === 'p2-inactive')
      ),
      'Inactive profile p2-inactive must NEVER have chart_json queried on /context'
    );

    // 1b. GET /feed?profileId=p2-inactive must ONLY fetch single target profile chart columns
    mockDb.resetTelemetry();
    invalidateKnowledgeCatalogCache();
    const feedRes = await fetch(`${baseUrl}/feed?profileId=p2-inactive`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(feedRes.status, 200);
    const feedProfileQueries = mockDb.profileQueries();
    assert.ok(
      feedProfileQueries.every(
        (q) =>
          !q.cols.includes('chart_json') ||
          q.eqFilters.some(([c, v]) => c === 'id' && v === 'p2-inactive')
      ),
      `/feed?profileId=p2-inactive must only query chart_json for target profile: ${JSON.stringify(feedProfileQueries)}`
    );
    assert.ok(
      !feedProfileQueries.some((q) => q.eqFilters.some(([c, v]) => c === 'id' && v === 'p1-default')),
      'Inactive default profile p1-default must NEVER be queried when requesting p2-inactive'
    );

    // 1c. GET /feed (without profileId) queries scalar list only, then chart_json ONLY for active p1-default
    mockDb.resetTelemetry();
    invalidateKnowledgeCatalogCache();
    const feedDefaultRes = await fetch(`${baseUrl}/feed`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(feedDefaultRes.status, 200);
    const defaultFeedQueries = mockDb.profileQueries();
    const defaultMultiRowQueries = defaultFeedQueries.filter(
      (q) => !q.eqFilters.some(([c]) => c === 'id')
    );
    assert.ok(
      defaultMultiRowQueries.every((q) => !q.cols.includes('chart_json')),
      `Multi-profile /feed query without profileId must NEVER select chart_json: ${JSON.stringify(defaultMultiRowQueries)}`
    );

    // 1d. GET /library/:slug and /video/:videoId also stay strictly single-profile
    mockDb.resetTelemetry();
    const libRes = await fetch(`${baseUrl}/library/${chartOneAscSlug}?profileId=p2-inactive`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(libRes.status, 200);
    assert.ok(
      mockDb.profileQueries().every(
        (q) =>
          !q.cols.includes('chart_json') ||
          q.eqFilters.some(([c, v]) => c === 'id' && v === 'p2-inactive')
      ),
      '/library/:slug must only query chart columns for the target profile'
    );

    mockDb.resetTelemetry();
    const vidRes = await fetch(`${baseUrl}/video/basicsYT01?profileId=p2-inactive`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(vidRes.status, 200);
    assert.ok(
      mockDb.profileQueries().every(
        (q) =>
          !q.cols.includes('chart_json') ||
          q.eqFilters.some(([c, v]) => c === 'id' && v === 'p2-inactive')
      ),
      '/video/:videoId must only query chart columns for the target profile'
    );

    // 1e. Ownership check: another user's profileId yields 403 PROFILE_FORBIDDEN
    const forbiddenCtx = await fetch(`${baseUrl}/context?profileId=p3-other`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(forbiddenCtx.status, 403);
    const forbiddenFeed = await fetch(`${baseUrl}/feed?profileId=p3-other`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(forbiddenFeed.status, 403);

    // 1f. Unified bootstrap: GET /feed?includeContext=1 returns lightweight context in one roundtrip
    mockDb.resetTelemetry();
    invalidateKnowledgeCatalogCache();
    const bootstrapRes = await fetch(`${baseUrl}/feed?includeContext=1&limit=24`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(bootstrapRes.status, 200);
    const bootstrapJson = (await bootstrapRes.json()) as {
      context?: {
        activeProfileId: string;
        profiles: Array<{ id: string; ascendantSign: string | null }>;
        preferredVideoLanguage: string;
        publicationMode: string;
      };
      feedVideos: unknown[];
    };
    assert.ok(bootstrapJson.context, '/feed?includeContext=1 must return embedded context');
    assert.equal(bootstrapJson.context!.activeProfileId, 'p1-default');
    assert.equal(bootstrapJson.context!.profiles.length, 2);
    assert.equal(
      bootstrapJson.context!.profiles.find((p) => p.id === 'p2-inactive')?.ascendantSign,
      null,
      'Embedded context must NOT query chart_json for inactive profiles'
    );
    const bootstrapMultiQueries = mockDb
      .profileQueries()
      .filter((q) => !q.eqFilters.some(([c]) => c === 'id'));
    assert.ok(
      bootstrapMultiQueries.every((q) => !q.cols.includes('chart_json')),
      'Unified /feed?includeContext=1 multi-profile query must NEVER select chart_json'
    );

    const forbiddenBootstrap = await fetch(`${baseUrl}/feed?includeContext=1&profileId=p3-other`, {
      headers: { Authorization: 'Bearer token-u1' },
    });
    assert.equal(forbiddenBootstrap.status, 403);
  } finally {
    setSupabaseAdminOverrideForTest(null);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  // =========================================================================
  // 2. SINGLE-ROUNDTRIP RPC & FALLBACK TESTS
  // =========================================================================
  const rpcMock = createPhase2MockSupabase(store, { rpcMode: 'enabled' });
  const testFacts = extractVedicChartFacts(chartOne);
  invalidateKnowledgeCatalogCache();
  const rpcResult = await loadChartTargetedCatalog(rpcMock.client, {
    publicationMode: 'curated',
    facts: testFacts,
    lens: 'my_chart',
    bypassCache: true,
  });
  assert.equal(rpcMock.rpcCalls().length, 1, 'Expected exactly 1 RPC call');
  assert.equal(rpcMock.rpcCalls()[0].fn, 'get_knowledge_chart_catalog');
  assert.equal(
    rpcMock.tableSelectCount(),
    0,
    'RPC fast-path must execute 0 sequential table queries'
  );
  assert.equal(rpcResult.libraries.length, 1);
  assert.equal(rpcResult.videosById.size, 1);
  assert.equal(rpcResult.linksByLibraryId.get('lib-basics')?.length, 1);

  // Missing RPC graceful fallback + WeakSet negative cache
  const fallbackMock = createPhase2MockSupabase(store, { rpcMode: 'missing_pgrst202' });
  invalidateKnowledgeCatalogCache();
  const fallback1 = await loadChartTargetedCatalog(fallbackMock.client, {
    publicationMode: 'curated',
    facts: testFacts,
    lens: 'my_chart',
    bypassCache: true,
  });
  assert.equal(fallbackMock.rpcCalls().length, 1);
  assert.ok(fallbackMock.tableSelectCount() >= 3, 'Should fall back cleanly to multi-stage queries');
  assert.equal(fallback1.libraries.length, 1);
  assert.equal(fallback1.videosById.size, 1);

  fallbackMock.resetTelemetry();
  const fallback2 = await loadChartTargetedCatalog(fallbackMock.client, {
    publicationMode: 'curated',
    facts: testFacts,
    lens: 'my_chart',
    bypassCache: true,
  });
  assert.equal(
    fallbackMock.rpcCalls().length,
    0,
    'Client missing 036 RPC should skip repeating doomed RPC calls via WeakSet cache'
  );
  assert.equal(fallback2.videosById.size, 1);

  // =========================================================================
  // 3. PERSONALISED CHART-ONLY SEARCH TESTS (UNIT + ASSEMBLY + PREVIEW)
  // =========================================================================
  assert.equal(
    matchesChartSearchQuery('Saturn in 1st', {
      videoTitle: 'Shani in Lagna & Discipline',
      libraryTitle: 'Saturn in the First House',
      librarySlug: 'vedic-saturn-in-1st-house',
      matchSpec: { kind: 'planet_house', planet: 'Saturn', house: 1 },
    }),
    true
  );
  assert.equal(
    matchesChartSearchQuery('Saturn in 1st', {
      videoTitle: 'Saturn in the Tenth House',
      libraryTitle: 'Saturn in 10th House',
      librarySlug: 'vedic-saturn-in-10th-house',
      matchSpec: { kind: 'planet_house', planet: 'Saturn', house: 10 },
    }),
    false,
    '1st house search must NEVER falsely match 10th house'
  );

  // Synthetic Virgo chart check through full assembleDiscoveryView
  const saturn1stChart = compileBirthChartLocalDeterministicFallback({
    name: 'Virgo Test',
    birthDate: '1991-06-15',
    birthTime: '11:45',
    birthCity: 'Delhi',
    birthCountry: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    timezoneOffset: 5.5,
  }).chartJson;
  const sFacts = extractVedicChartFacts(saturn1stChart);
  // Build deterministic placement facts explicitly matching:
  // Saturn in 1st, Rohini Moon, Atmakaraka Venus, Gajakesari Yoga, Vargottama Jupiter
  const customFacts: typeof sFacts = {
    ...sFacts,
    ascendantSign: 'Virgo',
    moonSign: 'Taurus',
    moonNakshatra: 'Rohini',
    sunSign: 'Gemini',
    sunHouse: 10,
    atmakaraka: 'Venus',
    karakaPlacements: [
      {
        code: 'AK',
        planet: 'Venus',
        d1House: 11,
        d1Sign: 'Cancer',
        d1Nakshatra: 'Pushya',
        d1Pada: 2,
        d9House: 1,
        d9Sign: 'Taurus',
        karakamshaSign: 'Taurus',
        sourceChart: 'D1',
      },
      ...sFacts.karakaPlacements.filter((k) => k.code.toUpperCase() !== 'AK'),
    ],
    vargottamaPlanets: new Set(['Jupiter']),
    detectedYogaKeys: new Set(['gajakesari-yoga', 'gajakesari']),
    detectedYogaTitles: new Map([['gajakesari-yoga', 'Gajakesari Yoga']]),
    planets: sFacts.planets.map((p) => {
      if (p.name === 'Saturn') {
        return { ...p, house: 1, sign: 'Virgo', signIndex: 5 };
      }
      if (p.name === 'Jupiter') {
        return { ...p, house: 11, sign: 'Cancer', signIndex: 3, isVargottama: true };
      }
      if (p.name === 'Moon') {
        return { ...p, house: 9, sign: 'Taurus', signIndex: 1, nakshatra: 'Rohini' };
      }
      if (p.name === 'Sun') {
        return { ...p, house: 10, sign: 'Gemini', signIndex: 2 };
      }
      return p;
    }),
  };

  const libSat1 = makeLib({
    id: 'lib-sat-1',
    slug: 'vedic-saturn-in-1st-house',
    title: 'Saturn in the First House',
    category: 'planet_house',
    match_spec_json: { kind: 'planet_house', planet: 'Saturn', house: 1 },
  });
  const libAk = makeLib({
    id: 'lib-ak',
    slug: 'vedic-atmakaraka-venus',
    title: 'Atmakaraka Venus',
    category: 'specialised_method',
    aliases: ['Soul Planet Venus'],
    match_spec_json: { kind: 'jaimini', methodTag: 'atmakaraka', karakaCode: 'AK', planet: 'Venus' },
  });
  const libRohini = makeLib({
    id: 'lib-rohini',
    slug: 'vedic-moon-in-nakshatra-rohini',
    title: 'Moon in Rohini Nakshatra',
    category: 'planet_nakshatra',
    match_spec_json: { kind: 'planet_nakshatra', planet: 'Moon', nakshatra: 'Rohini' },
  });
  const libGaja = makeLib({
    id: 'lib-gaja',
    slug: 'vedic-yoga-gajakesari',
    title: 'Gajakesari Yoga',
    category: 'yoga_dosha',
    match_spec_json: { kind: 'yoga_dosha', yogaName: 'Gajakesari Yoga' },
  });
  const libVarg = makeLib({
    id: 'lib-varg',
    slug: 'vedic-condition-vargottama-jupiter',
    title: 'Vargottama Jupiter',
    category: 'planetary_condition',
    match_spec_json: { kind: 'condition', condition: 'vargottama', planet: 'Jupiter' },
  });
  // Unmatched master-catalog library + video (Sun in 12th — NOT in customFacts)
  const libSun12 = makeLib({
    id: 'lib-sun-12',
    slug: 'vedic-sun-in-12th-house',
    title: 'Sun in 12th House',
    category: 'planet_house',
    match_spec_json: { kind: 'planet_house', planet: 'Sun', house: 12 },
  });

  const allLibs = [libSat1, libAk, libRohini, libGaja, libVarg, libSun12];
  const vidSat1 = makeVideo({
    id: 'v-sat1',
    youtube_video_id: 'sat1YT',
    title: 'Shani in Lagna Karma & Patience',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'planet_house', planet: 'Saturn', house: 1 }] },
  });
  const vidAk = makeVideo({
    id: 'v-ak',
    youtube_video_id: 'akYT',
    title: 'Soul Desire & Jaimini Karaka Study',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'jaimini', karakaCode: 'AK', methodTag: 'atmakaraka', planet: 'Venus' }] },
  });
  const vidRohini = makeVideo({
    id: 'v-rohini',
    youtube_video_id: 'rohYT',
    title: 'Lunar Fertility & Creation Star',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'planet_nakshatra', planet: 'Moon', nakshatra: 'Rohini' }] },
  });
  const vidGaja = makeVideo({
    id: 'v-gaja',
    youtube_video_id: 'gajaYT',
    title: 'Jupiter Moon Wisdom Combination',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'yoga_dosha', yogaName: 'Gajakesari Yoga' }] },
  });
  const vidVarg = makeVideo({
    id: 'v-varg',
    youtube_video_id: 'vargYT',
    title: 'Same Sign in D1 and Navamsa',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'condition', condition: 'vargottama', planet: 'Jupiter' }] },
  });
  const vidSun12 = makeVideo({
    id: 'v-sun12',
    youtube_video_id: 'sun12YT',
    title: 'Sun in 12th House Foreign Lands',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'planet_house', planet: 'Sun', house: 12 }] },
  });

  const videosMap = new Map<string, EligibleVideoRow>([
    [vidSat1.id, vidSat1],
    [vidAk.id, vidAk],
    [vidRohini.id, vidRohini],
    [vidGaja.id, vidGaja],
    [vidVarg.id, vidVarg],
    [vidSun12.id, vidSun12],
  ]);
  const linksMap = new Map<string, EligibleVideoLibraryLinkRow[]>([
    [libSat1.id, [{ video_id: vidSat1.id, library_id: libSat1.id, teaching_scope: 'general', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] }]],
    [libAk.id, [{ video_id: vidAk.id, library_id: libAk.id, teaching_scope: 'general', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] }]],
    [libRohini.id, [{ video_id: vidRohini.id, library_id: libRohini.id, teaching_scope: 'general', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] }]],
    [libGaja.id, [{ video_id: vidGaja.id, library_id: libGaja.id, teaching_scope: 'general', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] }]],
    [libVarg.id, [{ video_id: vidVarg.id, library_id: libVarg.id, teaching_scope: 'general', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] }]],
    [libSun12.id, [{ video_id: vidSun12.id, library_id: libSun12.id, teaching_scope: 'general', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] }]],
  ]);

  const matchedLibs = matchLibrariesToChartFacts(allLibs, customFacts, 'vedic');
  const expectedSearchCases: Array<{ query: string; expectedVideoId: string }> = [
    { query: 'Saturn in 1st', expectedVideoId: vidSat1.id },
    { query: 'Atmakaraka', expectedVideoId: vidAk.id },
    { query: 'Rohini', expectedVideoId: vidRohini.id },
    { query: 'Gajakesari', expectedVideoId: vidGaja.id },
    { query: 'Vargottama', expectedVideoId: vidVarg.id },
  ];

  for (const sc of expectedSearchCases) {
    const view = assembleDiscoveryView({
      matchedLibraries: matchedLibs,
      allActiveLibraries: allLibs,
      videosById: videosMap,
      linksByLibraryId: linksMap,
      facts: customFacts,
      watchLaterSet: new Set(),
      favouriteSet: new Set(),
      watchedSet: new Set(),
      lens: 'my_chart',
      activeCategory: 'all',
      activeTopicSlug: null,
      searchQuery: sc.query,
      seed: 'phase2-test',
      includeAllMatched: true,
    });
    assert.ok(
      view.feedVideos.some((v) => v.id === sc.expectedVideoId),
      `Search "${sc.query}" must return ${sc.expectedVideoId} in feedVideos`
    );
    assert.ok(
      view.librarySections.some((s) => s.videos.some((v) => v.id === sc.expectedVideoId)),
      `Search "${sc.query}" must return ${sc.expectedVideoId} in librarySections (By Library)`
    );
    assert.ok(
      view.topicCards.length > 0,
      `Search "${sc.query}" must populate topicCards (Grid)`
    );
  }

  // Searching an unmatched master-catalog placement MUST return zero results
  const unmatchedSearch = assembleDiscoveryView({
    matchedLibraries: matchedLibs,
    allActiveLibraries: allLibs,
    videosById: videosMap,
    linksByLibraryId: linksMap,
    facts: customFacts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: 'Sun in 12th',
    seed: 'phase2-test',
    includeAllMatched: true,
  });
  assert.equal(
    unmatchedSearch.feedVideos.length,
    0,
    'Unmatched master-catalog search ("Sun in 12th") must return 0 videos'
  );
  assert.equal(unmatchedSearch.topicCards.length, 0);
  assert.equal(unmatchedSearch.librarySections.length, 0);

  // Preview fixture parity check
  const previewUnmatched = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'feed',
    searchQuery: 'zzznonexistentplacement999',
    seed: 'test-seed',
  });
  assert.equal(previewUnmatched.feedVideos.length, 0);

  // =========================================================================
  // 4. FRONTEND MOUNT WATERFALL, FEED-ONLY & ADMIN PAGING CONTRACT CHECKS
  // =========================================================================
  const discoverSource = fs.readFileSync(
    path.resolve(process.cwd(), 'components/app/DiscoverVideosPage.tsx'),
    'utf8'
  );
  assert.ok(
    !discoverSource.includes('[getAccessToken, isPreviewMode, profileId]'),
    'DiscoverVideosPage loadContext must NOT depend on profileId'
  );
  assert.ok(
    discoverSource.includes('contextBootstrapped'),
    'DiscoverVideosPage must coordinate initial /context + /feed via contextBootstrapped'
  );
  assert.ok(
    !discoverSource.includes("params.set('limit', '48')"),
    'DiscoverVideosPage initial feed limit must be trimmed from 48 to 24'
  );
  assert.ok(
    discoverSource.includes("params.set('limit', '24')"),
    'DiscoverVideosPage should request limit=24 for lighter initial feed payloads'
  );
  assert.ok(
    discoverSource.includes("params.set('includeContext', '1')"),
    'DiscoverVideosPage should bootstrap context via /feed?includeContext=1 on initial mount'
  );
  assert.ok(
    discoverSource.includes("params.set('feedOnly', '1')"),
    'DiscoverVideosPage Load More must pass feedOnly=1'
  );

  const adminReviewSource = fs.readFileSync(
    path.resolve(process.cwd(), 'components/admin/knowledge/KnowledgeReviewAndVideos.tsx'),
    'utf8'
  );
  assert.ok(
    adminReviewSource.includes('metaLoadedRef'),
    'KnowledgeReviewAndVideos must avoid re-fetching /sources and /libraries on every page/filter change'
  );
  assert.ok(
    adminReviewSource.includes("value: '50'") && adminReviewSource.includes("value: '100'"),
    'KnowledgeReviewAndVideos must expose 50 and 100 per-page options'
  );

  // =========================================================================
  // 5. FEED-ONLY FAST PATH & ADMIN VIDEO LIBRARY LIMIT=100 + LEAN COLUMNS
  // =========================================================================
  const multiVideosMap = new Map(videosMap);
  const multiLinksMap = new Map(linksMap);
  const fullP1 = assembleDiscoveryView({
    matchedLibraries: matchedLibs,
    allActiveLibraries: allLibs,
    videosById: multiVideosMap,
    linksByLibraryId: multiLinksMap,
    facts: customFacts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'feedonly-seed',
    page: 1,
    limit: 2,
    includeAllMatched: true,
    feedOnly: false,
  });
  const fastP2 = assembleDiscoveryView({
    matchedLibraries: matchedLibs,
    allActiveLibraries: allLibs,
    videosById: multiVideosMap,
    linksByLibraryId: multiLinksMap,
    facts: customFacts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'feedonly-seed',
    page: 2,
    limit: 2,
    includeAllMatched: true,
    feedOnly: true,
  });
  const allCombined = assembleDiscoveryView({
    matchedLibraries: matchedLibs,
    allActiveLibraries: allLibs,
    videosById: multiVideosMap,
    linksByLibraryId: multiLinksMap,
    facts: customFacts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'feedonly-seed',
    page: 1,
    limit: 20,
    includeAllMatched: true,
    feedOnly: false,
  });
  assert.equal(fastP2.categories.length, 0, 'feedOnly must skip categories');
  assert.equal(fastP2.topics.length, 0, 'feedOnly must skip topics');
  assert.equal(fastP2.topicCards.length, 0, 'feedOnly must skip topicCards');
  assert.equal(fastP2.librarySections.length, 0, 'feedOnly must skip librarySections');
  assert.equal(fastP2.aboutMePillars, null, 'feedOnly must skip aboutMePillars');
  assert.equal(fastP2.totalFeedVideos, allCombined.totalFeedVideos);
  assert.deepEqual(
    [...fullP1.feedVideos.map((v) => v.id), ...fastP2.feedVideos.map((v) => v.id)],
    allCombined.feedVideos.slice(0, fullP1.feedVideos.length + fastP2.feedVideos.length).map((v) => v.id),
    'feedOnly page 2 ordering must match full feed slice deterministically'
  );

  // Route-level feedOnly=1 warm-cache + fresh bookmark overlay + Admin /videos?limit=100
  const bulkVideos: Array<Record<string, unknown>> = [];
  const bulkLinks: Array<Record<string, unknown>> = [];
  for (let i = 1; i <= 65; i++) {
    const vidId = `bulk-v-${i}`;
    bulkVideos.push({
      ...makeVideo({
        id: vidId,
        youtube_video_id: `bulkYT${i}`,
        title: `Birth Chart Lesson ${i}`,
        applicability_json: {
          version: 1,
          chartScope: 'general',
          mode: 'exact_all',
          requiredClauses: [{ kind: 'concept', conceptKey: 'birth_chart_basics' }],
        },
      }),
      embeddable: true,
      yt_availability: 'ok',
      description_excerpt: 'heavy-description-blob',
      tags_excerpt: ['tag1', 'tag2'],
    });
    bulkLinks.push({
      video_id: vidId,
      library_id: libBasics.id,
      teaching_scope: 'general',
      condition_json: null,
      assignment_source: 'manual',
      is_locked_by_editor: true,
      editorial_rank: i,
      is_recommended_start: i === 1,
      timestamps_json: [],
      knowledge_libraries: libBasics,
    });
  }
  const bulkStore: StoreState = {
    ...store,
    knowledge_videos: bulkVideos,
    knowledge_video_libraries: bulkLinks,
  };
  const adminMockDb = createPhase2MockSupabase(bulkStore, { rpcMode: 'enabled' });
  setSupabaseAdminOverrideForTest(adminMockDb.client);
  const comboApp = express();
  comboApp.use(express.json());
  comboApp.use('/api/knowledge', knowledgeRouter);
  comboApp.use(
    '/api/admin/knowledge',
    (req, _res, next) => {
      (req as unknown as { appUser: Record<string, unknown> }).appUser = {
        id: 'admin-1',
        email: 'admin@example.com',
        is_admin: true,
      };
      next();
    },
    adminKnowledgeRouter
  );
  const comboServer = http.createServer(comboApp);
  await new Promise<void>((resolve) => comboServer.listen(0, '127.0.0.1', resolve));
  const comboAddr = comboServer.address() as { port: number };
  const comboBase = `http://127.0.0.1:${comboAddr.port}`;
  try {
    invalidateKnowledgeCatalogCache();
    // Warm page 1 feed
    const p1Res = await fetch(
      `${comboBase}/api/knowledge/feed?lens=my_chart&page=1&limit=24&seed=s_warm`,
      { headers: { Authorization: 'Bearer token-u1' } }
    );
    assert.equal(p1Res.status, 200);
    const p1Json = (await p1Res.json()) as {
      feedVideos: Array<{ id: string }>;
      hasMoreFeed: boolean;
      totalFeedVideos: number;
    };
    assert.equal(p1Json.feedVideos.length, 24);
    assert.equal(p1Json.totalFeedVideos, 65);
    assert.equal(p1Json.hasMoreFeed, true);

    const allIdsRes = await fetch(
      `${comboBase}/api/knowledge/feed?lens=my_chart&page=1&limit=48&seed=s_warm`,
      { headers: { Authorization: 'Bearer token-u1' } }
    );
    const allIdsJson = (await allIdsRes.json()) as {
      feedVideos: Array<{ id: string; isWatchLater: boolean }>;
    };
    const expectedP2Ids = allIdsJson.feedVideos.slice(24, 48).map((v) => v.id);

    // Bookmark a page-2 video AFTER warming the ranked-feed cache to prove fresh overlay
    bulkStore.knowledge_user_collections.push({
      user_id: 'u1',
      video_id: expectedP2Ids[0],
      collection_type: 'watch_later',
    });

    adminMockDb.resetTelemetry();
    const p2FastRes = await fetch(
      `${comboBase}/api/knowledge/feed?lens=my_chart&page=2&limit=24&seed=s_warm&feedOnly=1`,
      { headers: { Authorization: 'Bearer token-u1' } }
    );
    assert.equal(p2FastRes.status, 200);
    const p2FastJson = (await p2FastRes.json()) as {
      feedVideos: Array<{ id: string; isWatchLater: boolean }>;
      categories: unknown[];
      topics: unknown[];
      topicCards: unknown[];
      librarySections: unknown[];
      aboutMePillars: unknown;
    };
    assert.equal(p2FastJson.categories.length, 0);
    assert.equal(p2FastJson.topics.length, 0);
    assert.equal(p2FastJson.topicCards.length, 0);
    assert.equal(p2FastJson.librarySections.length, 0);
    assert.equal(p2FastJson.aboutMePillars, null);
    assert.deepEqual(
      p2FastJson.feedVideos.map((v) => v.id),
      expectedP2Ids,
      'feedOnly=1 warm-cache page 2 must return exact page-2 slice matching page-1 seed order'
    );
    assert.equal(
      p2FastJson.feedVideos[0]?.isWatchLater,
      true,
      'Warm feedOnly=1 page 2 cache hit must overlay fresh watch_later bookmark state'
    );
    assert.equal(
      adminMockDb.rpcCalls().length,
      0,
      'Warm feedOnly=1 page 2 must NOT re-execute catalog RPC'
    );

    // Admin GET /api/admin/knowledge/videos?limit=100 explicit columns + chunked library lookup
    adminMockDb.resetTelemetry();
    const adminRes = await fetch(`${comboBase}/api/admin/knowledge/videos?page=1&limit=100`);
    assert.equal(adminRes.status, 200);
    const adminJson = (await adminRes.json()) as {
      videos: Array<Record<string, unknown>>;
      total: number;
      limit: number;
    };
    assert.equal(adminJson.limit, 100);
    assert.equal(adminJson.total, 65);
    assert.equal(adminJson.videos.length, 65);
    const adminVidQueries = adminMockDb.videoQueries();
    assert.ok(adminVidQueries.length >= 1);
    assert.ok(
      adminVidQueries.every(
        (q) =>
          q.cols !== '*' &&
          !q.cols.includes('description_excerpt') &&
          !q.cols.includes('tags_excerpt') &&
          !q.cols.includes('transit_meta_json')
      ),
      `Admin GET /videos must use explicit lightweight columns (no SELECT * / blobs): ${JSON.stringify(adminVidQueries)}`
    );
    assert.ok(
      adminMockDb.videoLibraryInSizes().every((sz) => sz <= 50),
      `Admin /videos must chunk video_id IN queries to <=50; got sizes: ${JSON.stringify(adminMockDb.videoLibraryInSizes())}`
    );
    assert.ok(
      adminJson.videos.every((v) => Array.isArray(v.libraries) && v.libraries.length === 1),
      'All 65 videos must retain joined libraries across chunks'
    );
  } finally {
    setSupabaseAdminOverrideForTest(null);
    await new Promise<void>((resolve) => comboServer.close(() => resolve()));
  }

  console.log('verifyKnowledgePhase2Retrieval: PASS (egress, 036 RPC, chart-only search, mount waterfall, feedOnly, and admin limit=100 verified)');
}

runTests().catch((err) => {
  console.error('verifyKnowledgePhase2Retrieval FAILED:', err);
  process.exit(1);
});
