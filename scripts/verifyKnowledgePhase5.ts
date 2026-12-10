/**
 * Offline Verification Suite for Phase 5:
 * Discover Yourself Seeker Library — Chart Matching, Publication Modes,
 * Feed Diversity vs Editorial Ordering, Security/Isolation & Preview Fixtures.
 *
 * Zero live Supabase calls, zero YouTube API calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgePhase5.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  allowedPublicationStatusesForMode,
  assembleDiscoveryView,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  resolveProfileCompiledChart,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
  type LightweightProfileRow,
} from '../server/services/knowledgeProfileMatcher';
import knowledgeRouter from '../server/routes/knowledge';
import {
  PREVIEW_DISCOVER_LIBRARIES,
  PREVIEW_DISCOVER_VIDEOS,
  buildPreviewDiscoverContext,
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverWatch,
} from '../components/app/previewFixtures';

interface StoreState {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

function createPhase5MockSupabase(store: StoreState): {
  client: SupabaseClient;
  snapshotCalls: () => number;
} {
  let analyticalSnapshotAccessCount = 0;

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private mode: 'select' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private includeInnerVideoJoin = false;

    constructor(private table: keyof StoreState, selectStr = '') {
      this.rows = store[table];
      this.includeInnerVideoJoin = selectStr.includes('knowledge_videos!inner');
    }

    select(cols = '') {
      if (cols.includes('knowledge_videos!inner')) {
        this.includeInnerVideoJoin = true;
      }
      return this;
    }

    upsert(data: Record<string, unknown> | Array<Record<string, unknown>>, opts?: { onConflict?: string }) {
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict ? opts.onConflict.split(',').map((s) => s.trim()) : [];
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
        return { data: this.expectSingle === 'single' ? out[0] : out, error: null };
      }

      const matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) {
          Object.assign(r, patch);
        }
        return { data: matched.map((r) => ({ ...r })), error: null };
      }

      if (this.mode === 'delete') {
        const toDelete = new Set(matched);
        store[this.table] = this.rows.filter((r) => !toDelete.has(r));
        return { data: matched, error: null };
      }

      let result = matched.map((r) => ({ ...r }));
      if (this.includeInnerVideoJoin && this.table === 'knowledge_video_libraries') {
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

      if (this.limitNum !== null) {
        result = result.slice(0, this.limitNum);
      }

      return {
        data:
          this.expectSingle === 'single'
            ? result[0] || null
            : this.expectSingle === 'maybe'
            ? result[0] || null
            : result,
        error: null,
      };
    }
  }

  const client = {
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
      if (table === 'profile_analytical_snapshots' || table === 'profile_temporal_snapshots') {
        analyticalSnapshotAccessCount += 1;
        throw new Error(
          `Snapshot independence violation: Discover matcher accessed ${table}`
        );
      }
      if (!(table in store)) {
        throw new Error(`Unexpected table queried in mock: ${table}`);
      }
      return new QueryBuilder(table as keyof StoreState);
    },
  } as unknown as SupabaseClient;

  return {
    client,
    snapshotCalls: () => analyticalSnapshotAccessCount,
  };
}

async function runTests() {
  console.log('[Verify] Starting Phase 5 Discover Yourself verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();

  // -------------------------------------------------------------------------
  // 1. Chart Extraction Independence (CompiledChartData + Unactivated Fallback)
  // -------------------------------------------------------------------------
  const compiledSample = compileBirthChartLocalDeterministicFallback({
    name: 'Tester Chart',
    birthDate: '1992-08-14',
    birthTime: '09:15:00',
    birthCity: 'Mumbai',
    birthCountry: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });

  const activatedProfile: LightweightProfileRow = {
    id: '11111111-1111-4111-8111-111111111111',
    user_id: 'user-1',
    name: 'Activated Seeker',
    short_name: 'You',
    is_default: true,
    is_activated: true,
    chart_json: compiledSample.chartJson,
  };

  const unactivatedProfile: LightweightProfileRow = {
    id: '22222222-2222-4222-8222-222222222222',
    user_id: 'user-1',
    name: 'Unactivated Fallback',
    short_name: 'Maya',
    is_default: false,
    is_activated: false,
    birth_date: '1992-08-14',
    birth_time: '09:15:00',
    birth_city: 'Mumbai',
    birth_country: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezone_offset: 5.5,
    chart_json: null,
  };

  const resolvedActivated = resolveProfileCompiledChart(activatedProfile);
  const resolvedFallback = resolveProfileCompiledChart(unactivatedProfile);
  assert.ok(resolvedActivated && resolvedActivated.planets.length >= 9);
  assert.ok(
    resolvedFallback && resolvedFallback.planets.length >= 9,
    'Unactivated profile with coordinates must deterministically compile fallback chart'
  );

  const factsActivated = extractVedicChartFacts(resolvedActivated);
  const factsFallback = extractVedicChartFacts(resolvedFallback);
  assert.ok(factsActivated.ascendantSign, 'Ascendant sign must be extracted');
  assert.equal(factsActivated.ascendantSign, factsFallback.ascendantSign);
  assert.equal(factsActivated.moonNakshatra, factsFallback.moonNakshatra);
  assert.equal(factsActivated.currentMahadasha, factsFallback.currentMahadasha);
  assert.ok(factsActivated.houseLordPlacements.length === 12, 'All 12 house lordships extracted');
  assert.ok(factsActivated.planets.length >= 9, 'All 9 Grahas extracted');
  console.log('✅ Chart extraction independence verified (CompiledChartData + unactivated fallback)');

  // -------------------------------------------------------------------------
  // 2. 3-Tier Library Matching & Life Areas Resolution
  // -------------------------------------------------------------------------
  const masterLibs = buildMasterAstrologicalTaxonomy().map((lib, idx) => ({
    ...lib,
    id: `tax-lib-${idx + 1}`,
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  }));

  const matchedLibs = matchLibrariesToChartFacts(masterLibs, factsActivated, 'vedic');
  assert.ok(matchedLibs.some((m) => m.tier === 1), 'Must produce Tier 1 exact chart matches');
  assert.ok(matchedLibs.some((m) => m.tier === 2), 'Must produce Tier 2 broader planetary/house context');
  assert.ok(matchedLibs.some((m) => m.tier === 3), 'Must produce Tier 3 foundational concepts');

  // Verify Ascendant Tier 1 match matches chart's actual ascendant sign
  const expectedAscSlug = `vedic-ascendant-${factsActivated.ascendantSign!.toLowerCase()}`;
  const ascMatch = matchedLibs.find((m) => m.library.slug === expectedAscSlug);
  assert.ok(ascMatch && ascMatch.tier === 1, `Expected ${expectedAscSlug} as Tier 1 match`);

  // Verify Moon Nakshatra Tier 1 match
  const moonPos = factsActivated.planets.find((p) => p.name === 'Moon')!;
  const moonPlanetHouseSlug = `vedic-moon-in-${moonPos.house}${
    moonPos.house === 1 ? 'st' : moonPos.house === 2 ? 'nd' : moonPos.house === 3 ? 'rd' : 'th'
  }-house`;
  const moonHouseMatch = matchedLibs.find((m) => m.library.slug === moonPlanetHouseSlug);
  assert.ok(moonHouseMatch && moonHouseMatch.tier === 1, `Expected ${moonPlanetHouseSlug} as Tier 1 match`);

  // Verify Mahadasha Tier 1 match
  const mdSlug = `vedic-mahadasha-${factsActivated.currentMahadasha!.toLowerCase()}`;
  const mdMatch = matchedLibs.find((m) => m.library.slug === mdSlug);
  assert.ok(mdMatch && mdMatch.tier === 1, `Expected ${mdSlug} as Tier 1 match`);

  // -------------------------------------------------------------------------
  // 3. Feed Deduplication, Seeded Diversity vs Library Editorial Order
  // -------------------------------------------------------------------------
  const tier1A = ascMatch!.library;
  const tier1B = moonHouseMatch!.library;
  const tier2Lib = matchedLibs.find((m) => m.tier === 2)!.library;
  const testLibraries = [tier1A, tier1B, tier2Lib];

  const vid1Id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  const vid2Id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
  const vid3Id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';
  const vid4Id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4';
  const vid5Id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5';
  const vidNeedsReviewId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1';
  const vidExcludedId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';
  const vidShortId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3';
  const vidHoroscopeId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb4';
  const vidUnembeddableId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb5';

  const makeVideo = (
    id: string,
    ytId: string,
    title: string,
    channel: string,
    status: EligibleVideoRow['publication_status'] = 'approved'
  ): EligibleVideoRow => ({
    id,
    youtube_video_id: ytId,
    title,
    thumbnail_url: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
    duration_sec: 900,
    channel_id: channel,
    channel_title: channel,
    published_at: '2026-10-05T00:00:00.000Z',
    publication_status: status,
    classification_status: 'clear',
    classification_evidence_json: { matchedKeywords: ['ascendant'] },
    editorial_manual_lock: false,
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
  });

  const eligibleVideos = new Map<string, EligibleVideoRow>([
    [vid1Id, makeVideo(vid1Id, 'ytVid0000001', 'Ascendant Foundation Rank 20', 'ChanA', 'approved')],
    [vid2Id, makeVideo(vid2Id, 'ytVid0000002', 'Ascendant Start Here Rank 50', 'ChanB', 'approved')],
    [vid3Id, makeVideo(vid3Id, 'ytVid0000003', 'Ascendant Rank 10 Classified', 'ChanC', 'classified')],
    [vid4Id, makeVideo(vid4Id, 'ytVid0000004', 'Moon Placement Insight', 'ChanD', 'approved')],
    [vid5Id, makeVideo(vid5Id, 'ytVid0000005', 'Planetary Context Guide', 'ChanE', 'classified')],
  ]);

  const linksMap = new Map<string, EligibleVideoLibraryLinkRow[]>([
    [
      tier1A.id,
      [
        // Intentionally inserted out of editorial order to verify strict sorting
        {
          video_id: vid1Id,
          library_id: tier1A.id,
          teaching_scope: 'direct',
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_rank: 20,
          is_recommended_start: false,
          timestamps_json: [],
        },
        {
          video_id: vid3Id,
          library_id: tier1A.id,
          teaching_scope: 'direct',
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_rank: 10,
          is_recommended_start: false,
          timestamps_json: [],
        },
        {
          video_id: vid2Id,
          library_id: tier1A.id,
          teaching_scope: 'direct',
          assignment_source: 'editor',
          is_locked_by_editor: true,
          editorial_rank: 50,
          is_recommended_start: true, // Must sort FIRST despite editorial_rank 50!
          timestamps_json: [{ start_seconds: 30, label: 'Core Principle' }],
        },
      ],
    ],
    [
      tier1B.id,
      [
        // vid1Id appears in BOTH tier1A and tier1B -> Feed must deduplicate it!
        {
          video_id: vid1Id,
          library_id: tier1B.id,
          teaching_scope: 'broader_context',
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_rank: 30,
          is_recommended_start: false,
          timestamps_json: [],
        },
        {
          video_id: vid4Id,
          library_id: tier1B.id,
          teaching_scope: 'direct',
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_rank: 5,
          is_recommended_start: true,
          timestamps_json: [],
        },
      ],
    ],
    [
      tier2Lib.id,
      [
        {
          video_id: vid5Id,
          library_id: tier2Lib.id,
          teaching_scope: 'direct',
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_rank: 10,
          is_recommended_start: false,
          timestamps_json: [],
        },
      ],
    ],
  ]);

  const feedRun1 = assembleDiscoveryView({
    matchedLibraries: matchedLibs.filter((m) => testLibraries.some((t) => t.id === m.library.id)),
    allActiveLibraries: testLibraries,
    videosById: eligibleVideos,
    linksByLibraryId: linksMap,
    facts: factsActivated,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-alpha',
  });

  const feedRun1Repeat = assembleDiscoveryView({
    matchedLibraries: matchedLibs.filter((m) => testLibraries.some((t) => t.id === m.library.id)),
    allActiveLibraries: testLibraries,
    videosById: eligibleVideos,
    linksByLibraryId: linksMap,
    facts: factsActivated,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-alpha',
  });

  // Deduplication check
  const feedIds = feedRun1.feedVideos.map((v) => v.id);
  assert.equal(new Set(feedIds).size, feedIds.length, 'Video Feed must deduplicate multi-library videos');
  assert.equal(feedIds.length, 5, 'All 5 distinct videos appear once');

  // Fixed seed determinism check
  assert.deepEqual(
    feedRun1.feedVideos.map((v) => v.id),
    feedRun1Repeat.feedVideos.map((v) => v.id),
    'Same seed must produce identical Video Feed order'
  );

  // Seed variation check across multiple candidate seeds
  let foundDifferentOrder = false;
  for (const candidateSeed of ['seed-beta-1', 'seed-gamma-2', 'seed-delta-3', 'seed-omega-9']) {
    const altRun = assembleDiscoveryView({
      matchedLibraries: matchedLibs.filter((m) => testLibraries.some((t) => t.id === m.library.id)),
      allActiveLibraries: testLibraries,
      videosById: eligibleVideos,
      linksByLibraryId: linksMap,
      facts: factsActivated,
      watchLaterSet: new Set(),
      favouriteSet: new Set(),
      watchedSet: new Set(),
      lens: 'my_chart',
      activeCategory: 'all',
      activeTopicSlug: null,
      searchQuery: '',
      seed: candidateSeed,
    });
    if (
      JSON.stringify(altRun.feedVideos.map((v) => v.id)) !==
      JSON.stringify(feedRun1.feedVideos.map((v) => v.id))
    ) {
      foundDifferentOrder = true;
      break;
    }
  }
  assert.ok(foundDifferentOrder, 'Video Feed ordering must vary across distinct session seeds');

  // Strict editorial ordering check inside Library View
  const secA = feedRun1.librarySections.find((s) => s.slug === tier1A.slug)!;
  assert.deepEqual(
    secA.videos.map((v) => v.id),
    [vid2Id, vid3Id, vid1Id],
    'Library View must strictly sort is_recommended_start DESC then editorial_rank ASC'
  );

  // Life Areas resolution check
  const lifeAreasRun = assembleDiscoveryView({
    matchedLibraries: matchedLibs.filter((m) => testLibraries.some((t) => t.id === m.library.id)),
    allActiveLibraries: testLibraries,
    videosById: eligibleVideos,
    linksByLibraryId: linksMap,
    facts: factsActivated,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'life_areas',
    activeCategory: tier1A.life_areas[0],
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-alpha',
  });
  assert.ok(lifeAreasRun.categories.length >= 2, 'Life Areas lens must populate All + relevant area tabs');
  assert.ok(
    lifeAreasRun.librarySections.some((s) => s.slug === tier1A.slug),
    'Life Areas filtering must include matching life area library'
  );
  console.log('✅ 3-tier matching, Life Areas, deduplication, seed diversity & editorial ordering verified');

  // -------------------------------------------------------------------------
  // 4. Publication Mode Gating + Express Security & Isolation Simulation
  // -------------------------------------------------------------------------
  assert.deepEqual(allowedPublicationStatusesForMode('broad'), ['classified', 'approved']);
  assert.deepEqual(allowedPublicationStatusesForMode('curated'), ['approved']);

  const store: StoreState = {
    users: [
      { id: 'user-1', email: 'seeker@cosmiccouncil.pro', is_admin: false, account_status: 'active', credits_balance: 500, preferred_video_language: 'hi' },
      { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true, account_status: 'active', credits_balance: 500, preferred_video_language: 'en' },
    ],
    profiles: [
      { ...activatedProfile },
      {
        id: '99999999-9999-4999-8999-999999999999',
        user_id: 'other-user-999',
        name: 'Foreign Private Profile',
        is_default: true,
        is_activated: true,
        chart_json: compiledSample.chartJson,
      },
    ],
    platform_settings: [
      {
        key: 'knowledge_discovery_config',
        value_json: { publicationMode: 'broad' },
        updated_at: '2026-11-01T00:00:00.000Z',
      },
    ],
    knowledge_libraries: testLibraries.map((l) => ({ ...l })),
    knowledge_videos: [
      { ...eligibleVideos.get(vid1Id)!, embeddable: true, yt_availability: 'ok', is_short: false, is_horoscope_or_ephemeral: false },
      { ...eligibleVideos.get(vid3Id)!, embeddable: true, yt_availability: 'ok', is_short: false, is_horoscope_or_ephemeral: false },
      // Rejected entries that must NEVER appear in broad or curated seeker responses:
      { ...makeVideo(vidNeedsReviewId, 'ytReject0001', 'Needs Review Video', 'ChanR', 'needs_review'), embeddable: true, yt_availability: 'ok', is_short: false, is_horoscope_or_ephemeral: false },
      { ...makeVideo(vidExcludedId, 'ytReject0002', 'Excluded Video', 'ChanR', 'excluded'), embeddable: true, yt_availability: 'ok', is_short: false, is_horoscope_or_ephemeral: false },
      { ...makeVideo(vidShortId, 'ytReject0003', 'Short Video', 'ChanR', 'approved'), embeddable: true, yt_availability: 'ok', is_short: true, is_horoscope_or_ephemeral: false },
      { ...makeVideo(vidHoroscopeId, 'ytReject0004', 'Weekly Horoscope', 'ChanR', 'approved'), embeddable: true, yt_availability: 'ok', is_short: false, is_horoscope_or_ephemeral: true },
      { ...makeVideo(vidUnembeddableId, 'ytReject0005', 'Unembeddable Video', 'ChanR', 'approved'), embeddable: false, yt_availability: 'ok', is_short: false, is_horoscope_or_ephemeral: false },
      { ...makeVideo('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', 'ytReject0006', 'Unavailable Video', 'ChanR', 'unavailable'), embeddable: true, yt_availability: 'unavailable', is_short: false, is_horoscope_or_ephemeral: false },
    ],
    knowledge_video_libraries: [
      ...(linksMap.get(tier1A.id) || [])
        .filter((l) => l.video_id === vid1Id || l.video_id === vid3Id)
        .map((l) => ({ ...l })),
      { video_id: vidNeedsReviewId, library_id: tier1A.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 1, is_recommended_start: false, timestamps_json: [] },
      { video_id: vidExcludedId, library_id: tier1A.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 2, is_recommended_start: false, timestamps_json: [] },
      { video_id: vidShortId, library_id: tier1A.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 3, is_recommended_start: false, timestamps_json: [] },
      { video_id: vidHoroscopeId, library_id: tier1A.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 4, is_recommended_start: false, timestamps_json: [] },
      { video_id: vidUnembeddableId, library_id: tier1A.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 5, is_recommended_start: false, timestamps_json: [] },
    ],
    knowledge_user_collections: [],
  };

  const mockDb = createPhase5MockSupabase(store);
  setSupabaseAdminOverrideForTest(mockDb.client);

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/knowledge', knowledgeRouter);
    const agent = request(app);

    // A) Unauthenticated -> 401
    const unauthRes = await agent.get('/api/knowledge/feed');
    assert.equal(unauthRes.status, 401, 'Unauthenticated /feed must return 401');

    // B) Foreign profileId -> 403 PROFILE_FORBIDDEN
    const foreignRes = await agent
      .get('/api/knowledge/feed?profileId=99999999-9999-4999-8999-999999999999')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(foreignRes.status, 403, 'Foreign profileId must return 403');
    assert.equal(foreignRes.body.error, 'PROFILE_FORBIDDEN');

    // C) Broad mode -> returns 'approved' (vid1Id) + 'classified' (vid3Id), strictly omits all 6 rejected categories
    const broadRes = await agent
      .get('/api/knowledge/feed')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(broadRes.status, 200);
    const broadVideoIds = (broadRes.body.feedVideos as Array<{ id: string }>).map((v) => v.id);
    assert.ok(broadVideoIds.includes(vid1Id), 'Broad mode must include approved video');
    assert.ok(broadVideoIds.includes(vid3Id), 'Broad mode must include classified video');
    for (const forbiddenId of [
      vidNeedsReviewId,
      vidExcludedId,
      vidShortId,
      vidHoroscopeId,
      vidUnembeddableId,
    ]) {
      assert.ok(!broadVideoIds.includes(forbiddenId), `Forbidden video ${forbiddenId} leaked into broad feed`);
    }

    // D) Curated mode -> returns ONLY 'approved' (vid1Id), hides 'classified' (vid3Id)
    store.platform_settings[0].value_json = { publicationMode: 'curated' };
    invalidateAllPlatformCaches();
    const curatedRes = await agent
      .get('/api/knowledge/feed')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(curatedRes.status, 200);
    const curatedVideoIds = (curatedRes.body.feedVideos as Array<{ id: string }>).map((v) => v.id);
    assert.deepEqual(curatedVideoIds, [vid1Id], 'Curated mode must strictly serve approved-only videos');

    // E) Non-admin Watch endpoint strictly omits adminInspection; Admin receives adminInspection
    const regularWatch = await agent
      .get(`/api/knowledge/video/${vid1Id}`)
      .set('Authorization', 'Bearer regular-token');
    assert.equal(regularWatch.status, 200);
    assert.equal(
      regularWatch.body.adminInspection,
      undefined,
      'Non-admin users must NEVER receive adminInspection metadata'
    );

    const adminWatch = await agent
      .get(`/api/knowledge/video/${vid1Id}`)
      .set('Authorization', 'Bearer admin-token');
    assert.equal(adminWatch.status, 200);
    assert.ok(adminWatch.body.adminInspection, 'Admin users must receive adminInspection metadata');
    assert.equal(adminWatch.body.adminInspection.videoId, vid1Id);

    // F) Zero snapshot table queries
    assert.equal(
      mockDb.snapshotCalls(),
      0,
      'Discover engine must make ZERO calls to profile_analytical_snapshots'
    );
    console.log('✅ Publication mode gating, 401/403 security, adminInspection isolation & 0 snapshot calls verified');
  } finally {
    setSupabaseAdminOverrideForTest(null);
    clearVerifiedTokenCacheForTests();
    invalidateAllPlatformCaches();
  }

  // -------------------------------------------------------------------------
  // 5. Preview Fixtures Sanity Verification
  // -------------------------------------------------------------------------
  assert.ok(PREVIEW_DISCOVER_LIBRARIES.length >= 8, 'Preview libraries populated');
  assert.ok(PREVIEW_DISCOVER_VIDEOS.length >= 8, 'Preview videos populated');
  const previewCtx = buildPreviewDiscoverContext();
  assert.equal(previewCtx.isAdmin, false);
  const previewFeed = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'feed',
    searchQuery: '',
    seed: 'preview-seed',
  });
  assert.ok(previewFeed.feedVideos.length > 0 && previewFeed.categories.length > 1);
  const previewWatch = buildPreviewDiscoverWatch(PREVIEW_DISCOVER_VIDEOS[0].id);
  assert.ok(previewWatch && previewWatch.chartApplicationFacts.length > 0);
  console.log('✅ Preview mode fixtures and offline builders verified');

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'DY01-Phase-5',
        chartExtractionIndependent: true,
        threeTierMatchingVerified: true,
        publicationModesVerified: ['broad', 'curated'],
        securityIsolationVerified: ['401_unauth', '403_foreign_profile', 'adminInspection_stripped'],
        analyticalSnapshotReads: 0,
      },
      null,
      2
    )
  );
}

runTests().catch((err) => {
  console.error('❌ Phase 5 Verification failed:', err);
  process.exit(1);
});
