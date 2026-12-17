/**
 * Offline Verification Suite for Phase 3:
 * Separate 'Astrology' Curated Library — Scope Isolation, Zero Chart-Matching Bias,
 * Dynamic theme_group Categories, Admin Collection Authoring & Zero-Duplicate Linking,
 * and Preview Fixtures.
 *
 * Zero live Supabase calls, zero YouTube API calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgeAstrologyLibrary.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';
import type { KnowledgeLibraryRecord } from '../lib/knowledgeTypes';
import {
  assembleDiscoveryView,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import knowledgeRouter from '../server/routes/knowledge';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import { COSMIC_LIBRARY_ROOT_SLUG } from '../server/services/knowledgeTaxonomy';
import {
  PREVIEW_DISCOVER_LIBRARIES,
  PREVIEW_DISCOVER_VIDEOS,
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverLibraryDetail,
  buildPreviewDiscoverWatch,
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

function createPhase3MockSupabase(store: MockStore): {
  client: SupabaseClient;
  snapshotCalls: () => number;
  resetVideoLibUpsertCalls: () => void;
  getVideoLibUpsertCalls: () => number;
} {
  let snapshotAccessCount = 0;
  let videoLibUpsertCount = 0;

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private mode: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private includeInnerVideoJoin = false;
    private includeNestedVideoJoin = false;

    constructor(private table: keyof MockStore, selectStr = '') {
      this.rows = store[table];
      this.applySelectFlags(selectStr);
    }

    private applySelectFlags(selectStr = '') {
      if (selectStr.includes('knowledge_videos!inner')) {
        this.includeInnerVideoJoin = true;
      }
      if (selectStr.includes('knowledge_videos(*)')) {
        this.includeNestedVideoJoin = true;
      }
    }

    select(cols = '') {
      this.applySelectFlags(cols);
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
      if (this.table === 'knowledge_video_libraries') {
        videoLibUpsertCount += 1;
      }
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

    ilike(col: string, pattern: string) {
      const needle = pattern.replace(/%/g, '').toLowerCase();
      this.filters.push((r) => String(r[col] ?? '').toLowerCase().includes(needle));
      return this;
    }

    or(expr: string) {
      const parts = expr.split(',').map((p) => p.trim());
      this.filters.push((r) =>
        parts.some((p) => {
          const m = p.match(/^([a-z0-9_]+)\.ilike\.%(.*)%$/i);
          if (!m) return false;
          const col = m[1];
          const needle = m[2].toLowerCase();
          return String(r[col] ?? '').toLowerCase().includes(needle);
        })
      );
      return this;
    }

    in(col: string, vals: unknown[]) {
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }

    contains(col: string, vals: unknown[]) {
      this.filters.push((r) => {
        const arr = r[col];
        return Array.isArray(arr) && vals.every((v) => arr.includes(v));
      });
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
      onfulfilled?:
        | ((value: { data: unknown; error: null }) => TResult1 | PromiseLike<TResult1>)
        | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; error: null }> {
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
          this.expectSingle === 'single' || this.expectSingle === 'maybe'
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
    resetVideoLibUpsertCalls: () => {
      videoLibUpsertCount = 0;
    },
    getVideoLibUpsertCalls: () => videoLibUpsertCount,
  };
}

function makeLib(
  id: string,
  slug: string,
  title: string,
  opts: Partial<KnowledgeLibraryRecord>
): KnowledgeLibraryRecord {
  return {
    id,
    slug,
    title,
    subtitle: opts.subtitle || `${title} subtitle`,
    category: opts.category || 'foundations',
    tradition: opts.tradition || 'vedic',
    collection_scope: opts.collection_scope || 'placement',
    theme_group: opts.theme_group || '',
    cover_accent: opts.cover_accent || '',
    life_areas: opts.life_areas || ['education'],
    match_spec_json: opts.match_spec_json || { kind: 'custom', conceptKey: slug },
    aliases: opts.aliases || [],
    search_keywords: opts.search_keywords || [],
    parent_slug: opts.parent_slug ?? null,
    sort_order: opts.sort_order ?? 100,
    is_system_generated: opts.is_system_generated ?? false,
    is_active: opts.is_active ?? true,
    editorial_notes: '',
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
  };
}

async function runTests() {
  console.log('[Verify] Starting Phase 3 Astrology Curated Library verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();

  // -------------------------------------------------------------------------
  // 1. Scope Isolation & Zero Chart-Matching Distortion
  // -------------------------------------------------------------------------
  const chartA = compileBirthChartLocalDeterministicFallback({
    name: 'Chart Alpha',
    birthDate: '1991-05-12',
    birthTime: '06:30:00',
    birthCity: 'Jaipur',
    birthCountry: 'India',
    latitude: 26.9124,
    longitude: 75.7873,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });
  const chartB = compileBirthChartLocalDeterministicFallback({
    name: 'Chart Beta',
    birthDate: '1986-11-28',
    birthTime: '22:45:00',
    birthCity: 'Chennai',
    birthCountry: 'India',
    latitude: 13.0827,
    longitude: 80.2707,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });

  const libPlacementId = '10000000-0000-4000-8000-000000000001';
  const libPlanetSaturnId = '10000000-0000-4000-8000-000000000002';
  const libAstroFoundationsId = '10000000-0000-4000-8000-000000000010';
  const libAstroMythId = '10000000-0000-4000-8000-000000000011';
  const libAstroBeautyId = '10000000-0000-4000-8000-000000000012';
  const libAstroWesternId = '10000000-0000-4000-8000-000000000013';

  const saturnHouse = chartA.chartJson.planets.find((p) => p.name === 'Saturn')?.house || 1;
  const allLibs: KnowledgeLibraryRecord[] = [
    makeLib(libPlacementId, 'vedic-saturn-placement-a', 'Saturn Placement Study', {
      category: 'planet_house',
      collection_scope: 'placement',
      match_spec_json: { kind: 'planet_house', planet: 'Saturn', house: saturnHouse },
      sort_order: 5,
    }),
    makeLib(libPlanetSaturnId, 'vedic-planet-saturn', 'Saturn (Shani) Foundations', {
      category: 'foundations',
      collection_scope: 'placement',
      match_spec_json: { kind: 'planet', planet: 'Saturn' },
      sort_order: 20,
    }),
    makeLib(libAstroMythId, 'astrology-vedic-mythology', 'Vedic Mythology & Symbolism', {
      category: 'specialised_method',
      collection_scope: 'astrology',
      theme_group: 'Mythology & Symbolism',
      cover_accent: 'Puranic Lore',
      sort_order: 30,
    }),
    makeLib(libAstroFoundationsId, 'astrology-foundations-jyotish', 'Foundations of Jyotish', {
      category: 'foundations',
      collection_scope: 'astrology',
      theme_group: 'Foundational Learning',
      cover_accent: 'Core Grammar',
      sort_order: 10,
    }),
    makeLib(libAstroBeautyId, 'astrology-beauty-venusian', 'Beauty, Charm & Venus', {
      category: 'specialised_method',
      collection_scope: 'astrology',
      theme_group: 'Beauty & Archetypes',
      cover_accent: 'Aesthetic Inquiry',
      sort_order: 20,
    }),
    makeLib(libAstroWesternId, 'astrology-western-ignored', 'Western Curated (Inactive for Vedic)', {
      tradition: 'western',
      collection_scope: 'astrology',
      theme_group: 'Western Scope',
      sort_order: 1,
    }),
  ];

  const vidSharedId = '30000000-0000-4000-8000-000000000001';
  const vidAstro2Id = '30000000-0000-4000-8000-000000000002';
  const vidAstro3Id = '30000000-0000-4000-8000-000000000003';
  const vidAstro4Id = '30000000-0000-4000-8000-000000000004';
  const vidWesternId = '30000000-0000-4000-8000-000000000005';

  const makeEligibleVideo = (
    id: string,
    title: string,
    channelTitle = 'Observatory Channel'
  ): EligibleVideoRow => ({
    id,
    youtube_video_id: `yt_${id.slice(-4)}`,
    title,
    thumbnail_url: `https://i.ytimg.com/vi/yt_${id.slice(-4)}/hqdefault.jpg`,
    duration_sec: 720,
    channel_id: channelTitle,
    channel_title: channelTitle,
    published_at: '2026-09-01T00:00:00.000Z',
    publication_status: 'approved',
    classification_status: 'clear',
    classification_evidence_json: {},
    editorial_manual_lock: false,
    created_at: '2026-09-01T00:00:00.000Z',
    updated_at: '2026-09-01T00:00:00.000Z',
  });

  const videosById = new Map<string, EligibleVideoRow>([
    [vidSharedId, makeEligibleVideo(vidSharedId, 'Saturn Discipline & Structural Foundations', 'Chan A')],
    [vidAstro2Id, makeEligibleVideo(vidAstro2Id, 'Puranic Lore of the Lunar Nodes', 'Chan B')],
    [vidAstro3Id, makeEligibleVideo(vidAstro3Id, 'Shukra & Aesthetics Across the Zodiac', 'Chan C')],
    [vidAstro4Id, makeEligibleVideo(vidAstro4Id, 'Signs, Houses & Dignity Primer', 'Chan D')],
    [vidWesternId, makeEligibleVideo(vidWesternId, 'Western Tropical Essay', 'Chan E')],
  ]);

  const linksByLib = new Map<string, EligibleVideoLibraryLinkRow[]>([
    [
      libPlacementId,
      [
        {
          video_id: vidSharedId,
          library_id: libPlacementId,
          teaching_scope: 'direct',
          assignment_source: 'deterministic',
          is_locked_by_editor: false,
          editorial_rank: 10,
          is_recommended_start: true,
          timestamps_json: [],
        },
      ],
    ],
    [
      libAstroFoundationsId,
      [
        {
          video_id: vidSharedId,
          library_id: libAstroFoundationsId,
          teaching_scope: 'direct',
          assignment_source: 'manual',
          is_locked_by_editor: true,
          editorial_rank: 30,
          is_recommended_start: false,
          timestamps_json: [],
        },
        {
          video_id: vidAstro4Id,
          library_id: libAstroFoundationsId,
          teaching_scope: 'direct',
          assignment_source: 'manual',
          is_locked_by_editor: true,
          editorial_rank: 50,
          is_recommended_start: true,
          timestamps_json: [],
        },
      ],
    ],
    [
      libAstroBeautyId,
      [
        {
          video_id: vidAstro3Id,
          library_id: libAstroBeautyId,
          teaching_scope: 'direct',
          assignment_source: 'manual',
          is_locked_by_editor: true,
          editorial_rank: 10,
          is_recommended_start: true,
          timestamps_json: [],
        },
      ],
    ],
    [
      libAstroMythId,
      [
        {
          video_id: vidAstro2Id,
          library_id: libAstroMythId,
          teaching_scope: 'direct',
          assignment_source: 'manual',
          is_locked_by_editor: true,
          editorial_rank: 10,
          is_recommended_start: true,
          timestamps_json: [],
        },
      ],
    ],
    [
      libAstroWesternId,
      [
        {
          video_id: vidWesternId,
          library_id: libAstroWesternId,
          teaching_scope: 'direct',
          assignment_source: 'manual',
          is_locked_by_editor: true,
          editorial_rank: 1,
          is_recommended_start: true,
          timestamps_json: [],
        },
      ],
    ],
  ]);

  const factsA = extractVedicChartFacts(chartA.chartJson);
  const factsB = extractVedicChartFacts(chartB.chartJson);
  const matchedA = matchLibrariesToChartFacts(allLibs, factsA, 'vedic');
  const matchedB = matchLibrariesToChartFacts(allLibs, factsB, 'vedic');

  assert.ok(
    matchedA.every((m) => (m.library.collection_scope || 'placement') === 'placement'),
    'matchLibrariesToChartFacts must strictly exclude astrology-scope collections'
  );

  const myChartView = assembleDiscoveryView({
    matchedLibraries: matchedA,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId: linksByLib,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-a',
  });
  assert.ok(
    myChartView.librarySections.every((s) => s.collectionScope !== 'astrology'),
    'My Chart lens must never leak astrology-scope collections'
  );

  const astroViewChartA = assembleDiscoveryView({
    matchedLibraries: matchedA,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId: linksByLib,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'astrology',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-astro',
  });
  const astroViewChartB = assembleDiscoveryView({
    matchedLibraries: matchedB,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId: linksByLib,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'astrology',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-astro',
  });

  // Strict editorial sort_order order (10 -> 20 -> 30) and zero Western leak
  const expectedSlugs = [
    'astrology-foundations-jyotish',
    'astrology-beauty-venusian',
    'astrology-vedic-mythology',
  ];
  assert.deepEqual(
    astroViewChartA.librarySections.map((s) => s.slug),
    expectedSlugs,
    'Astrology collections must sort strictly by sort_order ASC regardless of chart placements'
  );
  assert.deepEqual(
    astroViewChartA.librarySections.map((s) => s.slug),
    astroViewChartB.librarySections.map((s) => s.slug),
    'Astrology collection order must be identical across two completely different birth charts'
  );
  // Start Here video (vidAstro4Id, rank 50, isRecommendedStart=true) comes before rank 30 non-start
  assert.deepEqual(
    astroViewChartA.librarySections[0].videos.map((v) => v.id),
    [vidAstro4Id, vidSharedId],
    'Astrology collection videos must sort by Start Here DESC then editorial_rank ASC'
  );

  // Dynamic theme_group category generation + filtering
  assert.deepEqual(
    astroViewChartA.categories.map((c) => c.label),
    ['All', 'Foundational Learning', 'Beauty & Archetypes', 'Mythology & Symbolism'],
    'Row 1 categories must build dynamically from active Astrology theme_groups in sort_order sequence'
  );
  const beautyFiltered = assembleDiscoveryView({
    matchedLibraries: matchedA,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId: linksByLib,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'astrology',
    activeCategory: 'beauty-and-archetypes',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'seed-astro',
  });
  assert.deepEqual(
    beautyFiltered.librarySections.map((s) => s.slug),
    ['astrology-beauty-venusian'],
    'Theme group category slug must filter Astrology collections accurately'
  );
  console.log('✅ Astrology scope isolation, zero chart-matching bias, and dynamic themes verified');

  // -------------------------------------------------------------------------
  // 2. Express API + Admin Authoring & Zero-Duplicate Linking Check
  // -------------------------------------------------------------------------
  const store: MockStore = {
    users: [
      { id: 'user-1', email: 'seeker@cosmiccouncil.pro', preferred_video_language: 'en', is_admin: false },
      { id: 'admin-1', email: 'admin@cosmiccouncil.pro', preferred_video_language: 'en', is_admin: true },
    ],
    profiles: [
      {
        id: 'prof-1',
        user_id: 'user-1',
        name: 'Seeker Profile',
        short_name: 'You',
        is_default: true,
        is_activated: true,
        birth_date: '1991-05-12',
        birth_time: '06:30:00',
        birth_city: 'Jaipur',
        birth_country: 'India',
        latitude: 26.9124,
        longitude: 75.7873,
        timezone_offset: 5.5,
        chart_json: chartA.chartJson,
        updated_at: '2026-11-01T00:00:00.000Z',
      },
    ],
    platform_settings: [{ key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' } }],
    knowledge_libraries: allLibs.map((l) => ({ ...l })),
    knowledge_videos: [
      {
        id: vidSharedId,
        youtube_video_id: 'yt_0001',
        title: 'Saturn Discipline & Structural Foundations',
        thumbnail_url: 'https://i.ytimg.com/vi/yt_0001/hqdefault.jpg',
        duration_sec: 720,
        channel_id: 'chan-a',
        channel_title: 'Observatory A',
        published_at: '2026-09-01T00:00:00.000Z',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: {},
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: vidAstro2Id,
        youtube_video_id: 'yt_0002',
        title: 'Puranic Lore of the Lunar Nodes',
        thumbnail_url: 'https://i.ytimg.com/vi/yt_0002/hqdefault.jpg',
        duration_sec: 840,
        channel_id: 'chan-b',
        channel_title: 'Observatory B',
        published_at: '2026-09-02T00:00:00.000Z',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: {},
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: vidAstro3Id,
        youtube_video_id: 'yt_0003',
        title: 'Shukra & Aesthetics Across the Zodiac',
        thumbnail_url: 'https://i.ytimg.com/vi/yt_0003/hqdefault.jpg',
        duration_sec: 900,
        channel_id: 'chan-c',
        channel_title: 'Observatory C',
        published_at: '2026-09-03T00:00:00.000Z',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: {},
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
    ],
    knowledge_video_libraries: [
      {
        video_id: vidSharedId,
        library_id: libPlacementId,
        teaching_scope: 'direct',
        assignment_source: 'deterministic',
        is_locked_by_editor: false,
        editorial_rank: 10,
        is_recommended_start: true,
        timestamps_json: [],
      },
      {
        video_id: vidAstro2Id,
        library_id: libAstroMythId,
        teaching_scope: 'direct',
        assignment_source: 'manual',
        is_locked_by_editor: true,
        editorial_rank: 10,
        is_recommended_start: true,
        timestamps_json: [],
      },
      {
        video_id: vidAstro3Id,
        library_id: libAstroBeautyId,
        teaching_scope: 'direct',
        assignment_source: 'manual',
        is_locked_by_editor: true,
        editorial_rank: 10,
        is_recommended_start: true,
        timestamps_json: [],
      },
    ],
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };

  const mockEnv = createPhase3MockSupabase(store);
  setSupabaseAdminOverrideForTest(mockEnv.client);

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

    // Non-admin rejected from admin collection authoring
    const nonAdminPost = await agent
      .post('/api/admin/knowledge/libraries')
      .set('Authorization', 'Bearer regular-token')
      .send({ slug: 'x', title: 'X', collectionScope: 'astrology' });
    assert.equal(nonAdminPost.status, 403);

    // Invalid collectionScope rejected with 400
    const invalidScopeRes = await agent
      .post('/api/admin/knowledge/libraries')
      .set('Authorization', 'Bearer admin-token')
      .send({ slug: 'bad-scope', title: 'Bad Scope', collectionScope: 'invalid' });
    assert.equal(invalidScopeRes.status, 400);

    // Filter libraries by collectionScope=astrology
    const listAstroRes = await agent
      .get('/api/admin/knowledge/libraries?collectionScope=astrology')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(listAstroRes.status, 200);
    assert.ok(
      (listAstroRes.body.libraries as Array<{ collection_scope: string }>).every(
        (l) => l.collection_scope === 'astrology'
      ),
      'Admin collectionScope=astrology filter must return only astrology collections'
    );

    // Create a new curated Astrology collection with custom theme_group
    const createRes = await agent
      .post('/api/admin/knowledge/libraries')
      .set('Authorization', 'Bearer admin-token')
      .send({
        slug: 'astrology-synastry-karma',
        title: 'Synastry & Relational Karma',
        subtitle: 'Custom curated collection on bonds and karmic timing.',
        collectionScope: 'astrology',
        themeGroup: 'Synastry & Karma',
        coverAccent: 'Relational Study',
        sortOrder: 5,
      });
    assert.equal(createRes.status, 201);
    const createdColId = String(createRes.body.library.id);
    assert.equal(createRes.body.library.collection_scope, 'astrology');
    assert.equal(createRes.body.library.theme_group, 'Synastry & Karma');

    // Attach existing registry video (vidSharedId, already linked to placement libPlacementId) into the new Astrology collection
    const initialVideoCount = store.knowledge_videos.length;
    const attachRes = await agent
      .post(`/api/admin/knowledge/libraries/${createdColId}/videos`)
      .set('Authorization', 'Bearer admin-token')
      .send({ videoIds: [vidSharedId], isRecommendedStart: true });
    assert.equal(attachRes.status, 200);
    assert.equal(attachRes.body.addedCount, 1);
    assert.equal(
      store.knowledge_videos.length,
      initialVideoCount,
      'Attaching an existing registry video to an Astrology collection must NEVER duplicate knowledge_videos rows'
    );

    // Reorder Astrology collections via PUT /libraries/reorder
    const reorderRes = await agent
      .put('/api/admin/knowledge/libraries/reorder')
      .set('Authorization', 'Bearer admin-token')
      .send({
        items: [
          { id: libAstroMythId, sortOrder: 1 },
          { id: createdColId, sortOrder: 2 },
          { id: libAstroBeautyId, sortOrder: 3 },
        ],
      });
    assert.equal(reorderRes.status, 200);
    assert.equal(reorderRes.body.updatedCount, 3);

    // Seeker feed reflects updated collection order and custom theme_group tab
    const seekerAstroRes = await agent
      .get('/api/knowledge/feed?lens=astrology&viewMode=library&profileId=prof-1')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(seekerAstroRes.status, 200);
    assert.deepEqual(
      (seekerAstroRes.body.librarySections as Array<{ slug: string }>).map((s) => s.slug),
      ['astrology-vedic-mythology', 'astrology-synastry-karma', 'astrology-beauty-venusian'],
      'Seeker Astrology feed must reflect reordered collections in strict sort_order'
    );
    assert.ok(
      (seekerAstroRes.body.categories as Array<{ label: string }>).some(
        (c) => c.label === 'Synastry & Karma'
      ),
      'Dynamic custom theme_group must appear automatically in Row 1 categories'
    );

    // Both Placement library detail AND Astrology collection detail resolve properly via /api/knowledge/library/:slug
    const placementDetailRes = await agent
      .get('/api/knowledge/library/vedic-saturn-placement-a?profileId=prof-1')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(placementDetailRes.status, 200);
    assert.equal(placementDetailRes.body.library.collectionScope, 'placement');
    assert.equal(placementDetailRes.body.library.videos[0].id, vidSharedId);

    const astroDetailRes = await agent
      .get('/api/knowledge/library/astrology-synastry-karma?profileId=prof-1')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(astroDetailRes.status, 200);
    assert.equal(astroDetailRes.body.library.collectionScope, 'astrology');
    assert.equal(astroDetailRes.body.library.themeGroup, 'Synastry & Karma');
    assert.equal(astroDetailRes.body.library.videos[0].id, vidSharedId);

    // Phase A: Pending eligible registry video linked to Cosmic Library collection auto-approves & invalidates cache
    const pendingVidId = '00000000-0000-4000-9100-000000000099';
    const bulkPendingVidId = '00000000-0000-4000-9100-000000000098';
    store.knowledge_videos.push(
      {
        id: pendingVidId,
        youtube_video_id: 'PENDASTRO99',
        title: 'Comprehensive Houses & Synastry Study (Pending Registry Item)',
        description: 'Survey of astrology themes.',
        channel_title: 'Jyotish Studio',
        thumbnail_url: 'https://i.ytimg.com/vi/PENDASTRO99/hqdefault.jpg',
        duration_sec: 720,
        language: 'en',
        published_at: '2026-06-10T00:00:00.000Z',
        publication_status: 'needs_review',
        content_channel: 'cosmic_library',
        applicability_json: {
          version: 1,
          mode: 'comprehensive_multi',
          chartScope: 'concept',
          requiredClauses: [],
        },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        is_active: true,
      },
      {
        id: bulkPendingVidId,
        youtube_video_id: 'BULKASTRO98',
        title: 'Synastry Archetypes & Moon Polarity (Bulk Registry Item)',
        description: 'Archetypal astrology themes.',
        channel_title: 'Jyotish Studio',
        thumbnail_url: 'https://i.ytimg.com/vi/BULKASTRO98/hqdefault.jpg',
        duration_sec: 800,
        language: 'en',
        published_at: '2026-06-11T00:00:00.000Z',
        publication_status: 'classified',
        content_channel: 'cosmic_library',
        applicability_json: {
          version: 1,
          mode: 'ambiguous_needs_review',
          chartScope: 'concept',
          requiredClauses: [],
        },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        is_active: true,
      }
    );
    const pendingAttachRes = await agent
      .post(`/api/admin/knowledge/libraries/${createdColId}/videos`)
      .set('Authorization', 'Bearer admin-token')
      .send({ videoIds: [pendingVidId] });
    assert.equal(pendingAttachRes.status, 200);
    assert.equal(pendingAttachRes.body.autoApprovedCount, 1);
    assert.equal(
      store.knowledge_videos.find((v) => v.id === pendingVidId)?.publication_status,
      'approved',
      'Pending video linked into Cosmic Library collection must be auto-approved'
    );
    const bulkAttachRes = await agent
      .post('/api/admin/knowledge/videos/bulk')
      .set('Authorization', 'Bearer admin-token')
      .send({
        action: 'assign_library',
        videoIds: [bulkPendingVidId],
        librarySlug: 'astrology-synastry-karma',
      });
    assert.equal(bulkAttachRes.status, 200);
    assert.equal(
      store.knowledge_videos.find((v) => v.id === bulkPendingVidId)?.publication_status,
      'approved',
      'Bulk assign_library into Cosmic Library collection must auto-approve eligible video'
    );
    const astroAfterPendingAttach = await agent
      .get('/api/knowledge/library/astrology-synastry-karma?profileId=prof-1')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(astroAfterPendingAttach.status, 200);
    assert.ok(
      (astroAfterPendingAttach.body.library.videos as Array<{ id: string }>).some((v) => v.id === pendingVidId),
      'Cache invalidation must surface newly auto-approved Cosmic Library video immediately'
    );
    assert.ok(
      (astroAfterPendingAttach.body.library.videos as Array<{ id: string }>).some((v) => v.id === bulkPendingVidId),
      'Bulk assign_library auto-approved video must appear immediately in Cosmic Library'
    );

    // Phase A subrequest-budget check: linking 55 videos at once must issue 1 batched upsert, not 55 sequential upserts
    const batchVidIds: string[] = [];
    for (let i = 0; i < 55; i += 1) {
      const batchVidId = `00000000-0000-4000-9200-${String(i + 1).padStart(12, '0')}`;
      batchVidIds.push(batchVidId);
      store.knowledge_videos.push({
        id: batchVidId,
        youtube_video_id: `BATCH_${i + 1}`,
        title: `Batch Curated Study #${i + 1}`,
        description: 'Curated study item.',
        channel_title: 'Jyotish Studio',
        thumbnail_url: `https://i.ytimg.com/vi/BATCH_${i + 1}/hqdefault.jpg`,
        duration_sec: 600,
        language: 'en',
        published_at: '2026-06-12T00:00:00.000Z',
        publication_status: 'needs_review',
        content_channel: 'cosmic_library',
        applicability_json: {
          version: 1,
          mode: 'comprehensive_multi',
          chartScope: 'concept',
          requiredClauses: [],
        },
        editorial_manual_lock: false,
        embeddable: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        is_active: true,
      });
    }

    mockEnv.resetVideoLibUpsertCalls();
    const batchAttachRes = await agent
      .post(`/api/admin/knowledge/libraries/${createdColId}/videos`)
      .set('Authorization', 'Bearer admin-token')
      .send({ videoIds: batchVidIds });
    assert.equal(batchAttachRes.status, 200);
    assert.equal(batchAttachRes.body.addedCount, 55);
    assert.equal(batchAttachRes.body.autoApprovedCount, 55);
    assert.equal(
      mockEnv.getVideoLibUpsertCalls(),
      1,
      'POST /libraries/:id/videos must batch upserts into 1 subrequest'
    );

    mockEnv.resetVideoLibUpsertCalls();
    const bulkBatchAssignRes = await agent
      .post('/api/admin/knowledge/videos/bulk')
      .set('Authorization', 'Bearer admin-token')
      .send({
        action: 'assign_library',
        videoIds: batchVidIds,
        librarySlug: 'astrology-vedic-mythology',
      });
    assert.equal(bulkBatchAssignRes.status, 200);
    assert.equal(bulkBatchAssignRes.body.affectedCount, 55);
    assert.equal(
      mockEnv.getVideoLibUpsertCalls(),
      1,
      'POST /videos/bulk assign_library must batch upserts into 1 subrequest'
    );

    // Phase 3 Admin UX Overhaul checks: Cosmic Library Root auto-seeded, includeCounts, sortBy, bulk-action
    const rootLibRow = store.knowledge_libraries.find((l) => l.slug === COSMIC_LIBRARY_ROOT_SLUG);
    assert.ok(rootLibRow, 'GET /libraries?collectionScope=astrology must auto-seed cosmic-library-root');

    const rootPendingVidId = '00000000-0000-4000-9300-000000000001';
    store.knowledge_videos.push({
      id: rootPendingVidId,
      youtube_video_id: 'ROOTASTRO1',
      title: 'General Cosmic Wisdom Talk (Root)',
      description: 'Standalone general Cosmic Library video.',
      channel_title: 'Cosmic Studio',
      thumbnail_url: 'https://i.ytimg.com/vi/ROOTASTRO1/hqdefault.jpg',
      duration_sec: 540,
      language: 'en',
      published_at: '2026-06-15T00:00:00.000Z',
      publication_status: 'needs_review',
      content_channel: 'cosmic_library',
      applicability_json: {
        version: 1,
        mode: 'comprehensive_multi',
        chartScope: 'concept',
        requiredClauses: [],
      },
      editorial_manual_lock: false,
      embeddable: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
      is_active: true,
    });

    const rootAttachRes = await agent
      .post(`/api/admin/knowledge/libraries/${COSMIC_LIBRARY_ROOT_SLUG}/videos`)
      .set('Authorization', 'Bearer admin-token')
      .send({ videoIds: [rootPendingVidId] });
    assert.equal(rootAttachRes.status, 200);
    assert.equal(rootAttachRes.body.autoApprovedCount, 1);

    const seekerWithRootRes = await agent
      .get('/api/knowledge/feed?lens=astrology&viewMode=library&profileId=prof-1')
      .set('Authorization', 'Bearer regular-token');
    assert.equal(seekerWithRootRes.status, 200);
    assert.ok(
      (seekerWithRootRes.body.librarySections as Array<{ slug: string }>).some(
        (s) => s.slug === COSMIC_LIBRARY_ROOT_SLUG
      ),
      'Cosmic Library Root must surface on seeker Cosmic Library feed once populated without a named subfolder'
    );

    const compactCountsRes = await agent
      .get('/api/admin/knowledge/libraries?compact=true&includeCounts=true')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(compactCountsRes.status, 200);
    const compactCreated = (compactCountsRes.body.libraries as Array<any>).find(
      (l) => l.id === createdColId
    );
    assert.ok(
      compactCreated && typeof compactCreated.approved_videos_count === 'number',
      'compact=true&includeCounts=true must include video counts'
    );

    const emptyPlacementPendingVidId = '00000000-0000-4000-9300-000000000002';
    store.knowledge_videos.push({
      id: emptyPlacementPendingVidId,
      youtube_video_id: 'PLACPEND2',
      title: 'Saturn Basics Pending Review',
      description: 'Foundations study.',
      channel_title: 'Cosmic Studio',
      thumbnail_url: 'https://i.ytimg.com/vi/PLACPEND2/hqdefault.jpg',
      duration_sec: 420,
      language: 'en',
      published_at: '2026-06-16T00:00:00.000Z',
      publication_status: 'needs_review',
      content_channel: 'placement',
      applicability_json: { version: 1, mode: 'single_placement', chartScope: 'd1', requiredClauses: [] },
      editorial_manual_lock: false,
      embeddable: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
      is_active: true,
    });
    store.knowledge_video_libraries.push({
      video_id: emptyPlacementPendingVidId,
      library_id: libPlanetSaturnId,
      teaching_scope: 'direct',
      assignment_source: 'deterministic',
      is_locked_by_editor: false,
      editorial_rank: 100,
      is_recommended_start: false,
      timestamps_json: [],
    });

    const sortedPendingRes = await agent
      .get('/api/admin/knowledge/libraries?collectionScope=placement&sortBy=pending_desc')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(sortedPendingRes.status, 200);
    assert.equal(
      sortedPendingRes.body.libraries[0]?.id,
      libPlanetSaturnId,
      'sortBy=pending_desc must order libraries with pending videos first'
    );

    const bulkApproveRes = await agent
      .post('/api/admin/knowledge/libraries/bulk-action')
      .set('Authorization', 'Bearer admin-token')
      .send({ libraryIds: [libPlanetSaturnId], action: 'approve_pending' });
    assert.equal(bulkApproveRes.status, 200);
    assert.equal(bulkApproveRes.body.updatedVideosCount, 1);
    assert.equal(
      store.knowledge_videos.find((v) => v.id === emptyPlacementPendingVidId)?.publication_status,
      'approved',
      'POST /libraries/bulk-action approve_pending must approve eligible pending videos'
    );

    const bulkHideRes = await agent
      .post('/api/admin/knowledge/libraries/bulk-action')
      .set('Authorization', 'Bearer admin-token')
      .send({ libraryIds: [libAstroBeautyId], action: 'set_hidden' });
    assert.equal(bulkHideRes.status, 200);
    assert.equal(
      store.knowledge_libraries.find((l) => l.id === libAstroBeautyId)?.is_active,
      false,
      'POST /libraries/bulk-action set_hidden must mark selected libraries inactive'
    );

    const bulkRestoreRes = await agent
      .post('/api/admin/knowledge/libraries/bulk-action')
      .set('Authorization', 'Bearer admin-token')
      .send({ libraryIds: [libAstroBeautyId], action: 'set_active' });
    assert.equal(bulkRestoreRes.status, 200);
    assert.equal(
      store.knowledge_libraries.find((l) => l.id === libAstroBeautyId)?.is_active,
      true
    );

    assert.equal(mockEnv.snapshotCalls(), 0, 'Zero analytical snapshot reads permitted');
    console.log('✅ Admin authoring, reorder, zero-duplicate batched video linking, Cosmic Root, sorting, bulk-action & Seeker routes verified');
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }

  // -------------------------------------------------------------------------
  // 2B. Sub-Phase 3.2: Multi-Row Hierarchy, Generic Entity Inclusion,
  //     Pure-General Purity Gate (/feed & /library/:slug), and 040/036 Parity
  // -------------------------------------------------------------------------
  const genericTestLibs: KnowledgeLibraryRecord[] = [
    makeLib('20000000-0000-4000-8000-000000000001', 'vedic-planet-sun', 'Sun (Surya) in Vedic Astrology', {
      category: 'foundations',
      collection_scope: 'placement',
      match_spec_json: { kind: 'planet', planet: 'Sun' },
      sort_order: 101,
    }),
    makeLib('20000000-0000-4000-8000-000000000002', 'vedic-sign-taurus', 'Taurus (Vrishabha)', {
      category: 'foundations',
      collection_scope: 'placement',
      match_spec_json: { kind: 'sign', sign: 'Taurus' },
      sort_order: 102,
    }),
    makeLib('20000000-0000-4000-8000-000000000003', 'vedic-house-12th', '12th House (Vyaya Bhava)', {
      category: 'foundations',
      collection_scope: 'placement',
      match_spec_json: { kind: 'house', house: 12 },
      sort_order: 103,
    }),
    makeLib('20000000-0000-4000-8000-000000000004', 'vedic-nakshatra-ashwini', 'Ashwini Nakshatra', {
      category: 'nakshatra',
      collection_scope: 'placement',
      match_spec_json: { kind: 'nakshatra', nakshatra: 'Ashwini' },
      sort_order: 104,
    }),
    makeLib('20000000-0000-4000-8000-000000000005', 'vedic-jaimini-atmakaraka', 'Atmakaraka (Soul Significator)', {
      category: 'specialised_method',
      collection_scope: 'placement',
      match_spec_json: { kind: 'jaimini', methodTag: 'atmakaraka' },
      sort_order: 105,
    }),
    makeLib('20000000-0000-4000-8000-000000000006', 'vedic-yoga-gajakesari-yoga', 'Gajakesari Yoga', {
      category: 'yoga_dosha',
      collection_scope: 'placement',
      match_spec_json: { kind: 'yoga_dosha', yogaName: 'gajakesari-yoga' },
      sort_order: 106,
    }),
    makeLib('20000000-0000-4000-8000-000000000007', 'vedic-mars-special-aspects', 'Mars Special Aspects (4th, 7th, 8th)', {
      category: 'planetary_relationship',
      collection_scope: 'placement',
      match_spec_json: { kind: 'aspect', planet: 'Mars' },
      sort_order: 107,
    }),
    makeLib('20000000-0000-4000-8000-000000000008', 'vedic-cond-vargottama', 'Vargottama Planets', {
      category: 'planetary_condition',
      collection_scope: 'placement',
      match_spec_json: { kind: 'condition', condition: 'vargottama' },
      sort_order: 108,
    }),
    makeLib('20000000-0000-4000-8000-000000000009', 'vedic-divisional-d9', 'D9 Navamsa Chart', {
      category: 'divisional',
      collection_scope: 'placement',
      match_spec_json: { kind: 'divisional_concept', divisionalChart: 'D9' },
      sort_order: 109,
    }),
    makeLib('20000000-0000-4000-8000-000000000010', 'vedic-kp-sub-lord-basics', 'KP Astrology & Cuspal Sub-Lords', {
      category: 'specialised_method',
      collection_scope: 'placement',
      match_spec_json: { kind: 'kp', methodTag: 'sub_lord' },
      sort_order: 110,
    }),
    makeLib('20000000-0000-4000-8000-000000000011', 'vedic-dasha-sandhi', 'Dasha Sandhi (Transition Junctions)', {
      category: 'dasha_timing',
      collection_scope: 'placement',
      match_spec_json: { kind: 'dasha_concept', conceptKey: 'dasha-sandhi' },
      sort_order: 111,
    }),
    makeLib('20000000-0000-4000-8000-000000000012', 'vedic-gochar-principles', 'Principles of Vedic Transits (Gochar)', {
      category: 'transit_principles',
      collection_scope: 'placement',
      match_spec_json: { kind: 'transit_concept', conceptKey: 'gochar-principles' },
      sort_order: 112,
    }),
    makeLib('20000000-0000-4000-8000-000000000013', 'vedic-double-transit-principle', 'Double Transit of Jupiter & Saturn', {
      category: 'transit_principles',
      collection_scope: 'placement',
      match_spec_json: { kind: 'transit_concept', conceptKey: 'double-transit' },
      sort_order: 113,
    }),
    // Excluded specific/dated libraries that MUST NOT enter Cosmic Library
    makeLib('20000000-0000-4000-8000-000000000014', 'vedic-sun-in-10th-house', 'Sun in 10th House', {
      category: 'planet_house',
      collection_scope: 'placement',
      match_spec_json: { kind: 'planet_house', planet: 'Sun', house: 10 },
      sort_order: 114,
    }),
    makeLib('20000000-0000-4000-8000-000000000015', 'vedic-transit-dated-forecasts', 'Dated Transits & Yearly Predictions', {
      category: 'transit_principles',
      collection_scope: 'placement',
      match_spec_json: { kind: 'transit_concept', conceptKey: 'dated-transit-forecast' },
      sort_order: 115,
    }),
  ];

  const makeRichVideo = (
    id: string,
    title: string,
    opts: {
      channel?: EligibleVideoRow['content_channel'];
      pred?: EligibleVideoRow['applicability_json'];
    } = {}
  ): EligibleVideoRow => ({
    ...makeEligibleVideo(id, title, 'Pure Observatory'),
    language: 'en',
    is_short: false,
    is_horoscope_or_ephemeral: false,
    content_channel: opts.channel || 'foundational',
    applicability_json: opts.pred || {
      version: 1,
      mode: 'general_educational',
      chartScope: 'general',
      requiredClauses: [],
    },
  });

  const cosmic32Videos: EligibleVideoRow[] = [
    // Pure general videos (SHOULD PASS)
    makeRichVideo('40000000-0000-4000-8000-000000000001', 'Understanding the Sun (Surya) in Jyotish', {
      channel: 'personal_chart',
      pred: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet', planet: 'Sun' }],
      },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000002', 'Taurus Sign Traits & Nature', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000003', '12th House Significance & Inner Liberation', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000004', 'Ashwini Nakshatra Symbolism & Healing', {
      channel: 'personal_chart',
      pred: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'nakshatra', nakshatra: 'Ashwini' }],
      },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000005', 'Atmakaraka Explained in Jaimini System', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000006', 'Gajakesari Yoga (Jupiter & Moon) Principles', {
      channel: 'personal_chart',
      pred: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'yoga_dosha', yogaName: 'gajakesari-yoga' }],
      },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000007', 'Mars Special Aspects (4th, 7th, 8th) Explained', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000008', 'Vargottama Planets (Same Sign in D1 & Navamsa)', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000009', 'How the D9 Navamsa Chart Works', {
      channel: 'foundational',
      pred: {
        version: 1,
        mode: 'general_educational',
        chartScope: 'D9',
        requiredClauses: [{ kind: 'divisional_concept', divisionalChart: 'D9' }],
      },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000010', 'KP Cuspal Sub-Lord Basics', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000011', 'Understanding Dasha Sandhi Transitions', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000012', 'Principles of Vedic Transits (Gochar)', {
      channel: 'transit_evergreen',
      pred: { version: 1, mode: 'transit_evergreen', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000013', 'Double Transit of Jupiter & Saturn Principle', {
      channel: 'transit_evergreen',
      pred: { version: 1, mode: 'transit_evergreen', chartScope: 'general', requiredClauses: [] },
    }),

    // Impure / leaked videos attached to generic entities (MUST BE REJECTED BY PURE-GENERAL GATE)
    makeRichVideo('40000000-0000-4000-8000-000000000090', 'Sun in 10th House: Career Results', {
      channel: 'personal_chart',
      pred: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet_house', planet: 'Sun', house: 10 }],
      },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000091', 'Sun + Venus Conjunction Explained', {
      channel: 'personal_chart',
      pred: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'conjunction', planets: ['Sun', 'Venus'] }],
      },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000092', 'Moon in Taurus in 8th House', {
      channel: 'personal_chart',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000093', 'Saturn in 12th House Spiritual Meaning', {
      channel: 'personal_chart',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000094', 'Mars in Ashwini Nakshatra', {
      channel: 'personal_chart',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000095', 'Saturn Transit in Pisces 2026 Forecast', {
      channel: 'transit_forecast',
      pred: { version: 1, mode: 'transit_forecast', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000096', 'Sun Through All 12 Houses Survey', {
      channel: 'cosmic_library',
      pred: { version: 1, mode: 'comprehensive_multi', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000097', 'Conditional Sun Lecture for Aries Ascendant', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
    makeRichVideo('40000000-0000-4000-8000-000000000098', 'Debilitated Saturn in Vargottama Sign', {
      channel: 'foundational',
      pred: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
    }),
  ];

  const cosmic32LibSet = [...allLibs.filter((l) => l.id !== libPlanetSaturnId), ...genericTestLibs];
  const cosmic32Links: Array<Record<string, unknown>> = [
    // Curated links
    { video_id: vidAstro4Id, library_id: libAstroFoundationsId, teaching_scope: 'direct', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: vidAstro2Id, library_id: libAstroMythId, teaching_scope: 'direct', assignment_source: 'manual', is_locked_by_editor: true, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    // Pure generic entity links (13 valid)
    { video_id: '40000000-0000-4000-8000-000000000001', library_id: '20000000-0000-4000-8000-000000000001', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000002', library_id: '20000000-0000-4000-8000-000000000002', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000003', library_id: '20000000-0000-4000-8000-000000000003', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000004', library_id: '20000000-0000-4000-8000-000000000004', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000005', library_id: '20000000-0000-4000-8000-000000000005', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000006', library_id: '20000000-0000-4000-8000-000000000006', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000007', library_id: '20000000-0000-4000-8000-000000000007', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000008', library_id: '20000000-0000-4000-8000-000000000008', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000009', library_id: '20000000-0000-4000-8000-000000000009', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000010', library_id: '20000000-0000-4000-8000-000000000010', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000011', library_id: '20000000-0000-4000-8000-000000000011', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000012', library_id: '20000000-0000-4000-8000-000000000012', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000013', library_id: '20000000-0000-4000-8000-000000000013', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    // Leaked / impure links attached to generic entities (MUST ALL BE FILTERED OUT)
    { video_id: '40000000-0000-4000-8000-000000000090', library_id: '20000000-0000-4000-8000-000000000001', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000091', library_id: '20000000-0000-4000-8000-000000000001', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 21, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000091', library_id: '20000000-0000-4000-8000-000000000006', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 21, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000096', library_id: '20000000-0000-4000-8000-000000000001', teaching_scope: 'comprehensive_multi', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 22, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000097', library_id: '20000000-0000-4000-8000-000000000001', teaching_scope: 'specialized_conditional', condition_json: { ascendantSign: 'Aries' }, assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 23, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000092', library_id: '20000000-0000-4000-8000-000000000002', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000093', library_id: '20000000-0000-4000-8000-000000000003', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000094', library_id: '20000000-0000-4000-8000-000000000004', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000095', library_id: '20000000-0000-4000-8000-000000000012', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000095', library_id: '20000000-0000-4000-8000-000000000015', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000098', library_id: '20000000-0000-4000-8000-000000000008', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 20, is_recommended_start: false, timestamps_json: [] },
    { video_id: '40000000-0000-4000-8000-000000000090', library_id: '20000000-0000-4000-8000-000000000014', teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 10, is_recommended_start: true, timestamps_json: [] },
  ];

  const store32: MockStore = {
    users: [{ id: 'user-1', email: 'seeker@cosmiccouncil.pro', preferred_video_language: 'en', is_admin: false }],
    profiles: [
      {
        id: 'prof-1',
        user_id: 'user-1',
        name: 'Seeker Profile',
        short_name: 'You',
        is_default: true,
        is_activated: true,
        birth_date: '1991-05-12',
        birth_time: '06:30:00',
        birth_city: 'Jaipur',
        birth_country: 'India',
        latitude: 26.9124,
        longitude: 75.7873,
        timezone_offset: 5.5,
        chart_json: chartA.chartJson,
        updated_at: '2026-11-01T00:00:00.000Z',
      },
    ],
    platform_settings: [{ key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' } }],
    knowledge_libraries: cosmic32LibSet.map((l) => ({ ...l })),
    knowledge_videos: [
      {
        ...makeEligibleVideo(vidAstro4Id, 'Signs, Houses & Dignity Primer', 'Chan D'),
        language: 'en',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        content_channel: 'cosmic_library',
        applicability_json: { version: 1, mode: 'cosmic_curated', chartScope: 'concept', requiredClauses: [] },
        embeddable: true,
        yt_availability: 'ok',
      },
      {
        ...makeEligibleVideo(vidAstro2Id, 'Puranic Lore of the Lunar Nodes', 'Chan B'),
        language: 'en',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        content_channel: 'cosmic_library',
        applicability_json: { version: 1, mode: 'cosmic_curated', chartScope: 'concept', requiredClauses: [] },
        embeddable: true,
        yt_availability: 'ok',
      },
      ...cosmic32Videos.map((v) => ({ ...v, embeddable: true, yt_availability: 'ok' })),
    ],
    knowledge_video_libraries: cosmic32Links,
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };

  for (const rpcMode of ['none', '036', '040'] as const) {
    clearVerifiedTokenCacheForTests();
    invalidateAllPlatformCaches();
    const { invalidateKnowledgeCatalogCache } = await import('../server/services/knowledgeCatalogService');
    invalidateKnowledgeCatalogCache();

    const baseMock = createPhase3MockSupabase(store32);
    const wrappedClient =
      rpcMode === 'none'
        ? baseMock.client
        : (Object.assign(Object.create(baseMock.client), {
            async rpc(fn: string, args: Record<string, unknown>) {
              if (fn !== 'get_knowledge_chart_catalog') {
                return { data: null, error: { code: '42883', message: 'missing fn' } };
              }
              const pLens = String(args.p_lens || 'my_chart');
              const libs = store32.knowledge_libraries.filter((kl) => {
                if (kl.is_active === false || kl.tradition === 'western') return false;
                if (pLens === 'astrology') {
                  if (kl.collection_scope === 'astrology') return true;
                  if (rpcMode === '040') {
                    return (
                      kl.collection_scope === 'placement' &&
                      kl.slug !== 'vedic-transit-dated-forecasts' &&
                      [
                        'foundations',
                        'nakshatra',
                        'planetary_condition',
                        'planetary_relationship',
                        'yoga_dosha',
                        'divisional',
                        'dasha_timing',
                        'transit_principles',
                        'specialised_method',
                      ].includes(String(kl.category))
                    );
                  }
                  return false;
                }
                return kl.collection_scope === 'placement';
              });
              const libIds = new Set(libs.map((l) => l.id));
              const links = store32.knowledge_video_libraries.filter((lnk) => libIds.has(lnk.library_id));
              const vidIds = new Set(links.map((lnk) => lnk.video_id));
              const videos = store32.knowledge_videos.filter((v) => vidIds.has(v.id));
              return { data: { libraries: libs, links, videos }, error: null };
            },
          }) as unknown as SupabaseClient);

    setSupabaseAdminOverrideForTest(wrappedClient);
    try {
      const app32 = express();
      app32.use(express.json());
      app32.use('/api/knowledge', knowledgeRouter);
      const agent32 = request(app32);

      const cosmicRes = await agent32
        .get('/api/knowledge/feed?lens=astrology&viewMode=library&profileId=prof-1')
        .set('Authorization', 'Bearer regular-token');
      assert.equal(cosmicRes.status, 200, `[rpcMode=${rpcMode}] Cosmic Library feed failed`);

      const cats = cosmicRes.body.categories as Array<{
        key: string;
        label: string;
        subcategories?: Array<{ key: string; label: string }>;
      }>;
      assert.deepEqual(
        cats.map((c) => c.key),
        [
          'all',
          'birth_chart',
          'vargas_systems',
          'timing_transits',
          'foundational-learning',
          'mythology-and-symbolism',
        ],
        `[rpcMode=${rpcMode}] Cosmic Library Row 1 must combine Main Areas + curated theme groups`
      );
      assert.equal(cats[0].label, 'All');

      const birthChartSubKeys = (cats[1].subcategories || []).map((s) => s.key);
      assert.deepEqual(
        birthChartSubKeys,
        ['planets', 'signs', 'houses', 'nakshatras', 'karakas', 'yogas_doshas', 'aspects_conditions'],
        `[rpcMode=${rpcMode}] Birth Chart Row 2 subcategories mismatch`
      );
      const vargaSubKeys = (cats[2].subcategories || []).map((s) => s.key);
      assert.deepEqual(
        vargaSubKeys,
        ['d9_navamsa', 'systems'],
        `[rpcMode=${rpcMode}] Vargas & Systems Row 2 subcategories mismatch`
      );
      const timingSubKeys = (cats[3].subcategories || []).map((s) => s.key);
      assert.deepEqual(
        timingSubKeys,
        ['dashas', 'transits'],
        `[rpcMode=${rpcMode}] Timing & Transits Row 2 subcategories mismatch`
      );

      const sections = cosmicRes.body.librarySections as Array<{
        slug: string;
        cosmicAreaKey?: string;
        cosmicSubcategoryKey?: string;
        videos: Array<{ id: string }>;
      }>;

      // Excluded libs MUST NOT appear in Cosmic Library
      assert.ok(
        !sections.some((s) => s.slug === 'vedic-sun-in-10th-house' || s.slug === 'vedic-transit-dated-forecasts'),
        `[rpcMode=${rpcMode}] Specific placement & dated forecast libraries must NEVER enter Cosmic Library`
      );

      // Every generic entity library MUST return strictly 1 pure video (0 leaked placement/dated/survey/conjunction videos)
      for (const expectedSlug of [
        'vedic-planet-sun',
        'vedic-sign-taurus',
        'vedic-house-12th',
        'vedic-nakshatra-ashwini',
        'vedic-jaimini-atmakaraka',
        'vedic-yoga-gajakesari-yoga',
        'vedic-mars-special-aspects',
        'vedic-cond-vargottama',
        'vedic-divisional-d9',
        'vedic-kp-sub-lord-basics',
        'vedic-dasha-sandhi',
        'vedic-gochar-principles',
        'vedic-double-transit-principle',
      ]) {
        const sec = sections.find((s) => s.slug === expectedSlug);
        assert.ok(sec, `[rpcMode=${rpcMode}] Expected generic library ${expectedSlug} in Cosmic Library`);
        assert.equal(
          sec.videos.length,
          1,
          `[rpcMode=${rpcMode}] Pure-General Purity Gate failed on ${expectedSlug}: got ${sec.videos.length} videos`
        );
      }

      // Note: Atmakaraka library maps to birth_chart -> karakas? Wait — check!
      // In `store32`, vedic-jaimini-atmakaraka was NOT checked in birthChartSubKeys above!
      // Wait: let's verify exact position!
      const akSec = sections.find((s) => s.slug === 'vedic-jaimini-atmakaraka');
      assert.equal(akSec?.cosmicAreaKey, 'birth_chart');
      assert.equal(akSec?.cosmicSubcategoryKey, 'karakas');

      // /library/:slug parity for generic entity (MUST enforce identical Pure-General Purity Gate)
      const sunDetailRes = await agent32
        .get('/api/knowledge/library/vedic-planet-sun?profileId=prof-1')
        .set('Authorization', 'Bearer regular-token');
      assert.equal(sunDetailRes.status, 200);
      assert.equal(
        sunDetailRes.body.library.videos.length,
        1,
        `[rpcMode=${rpcMode}] /library/vedic-planet-sun must strictly enforce Pure-General Purity Gate`
      );
      assert.equal(sunDetailRes.body.library.videos[0].id, '40000000-0000-4000-8000-000000000001');
      assert.equal(sunDetailRes.body.library.cosmicAreaKey, 'birth_chart');
      assert.equal(sunDetailRes.body.library.cosmicSubcategoryKey, 'planets');

      // My Chart MUST NOT leak generic entities or curated astrology collections
      const myChart32 = await agent32
        .get('/api/knowledge/feed?lens=my_chart&viewMode=library&profileId=prof-1')
        .set('Authorization', 'Bearer regular-token');
      assert.equal(myChart32.status, 200);
      const myChartSlugs = new Set((myChart32.body.librarySections as Array<{ slug: string }>).map((s) => s.slug));
      assert.ok(!myChartSlugs.has('vedic-planet-sun'), 'My Chart must not leak generic vedic-planet-sun');
      assert.ok(!myChartSlugs.has('astrology-foundations-jyotish'), 'My Chart must not leak astrology collections');
    } finally {
      setSupabaseAdminOverrideForTest(null);
    }
  }
  console.log('✅ Sub-Phase 3.2 multi-row hierarchy, generic entity purity & 040/036/TS parity verified');

  // -------------------------------------------------------------------------
  // 3. Preview Fixtures Multi-Row Hierarchy, Generic Entities & Purity Gate Check
  // -------------------------------------------------------------------------
  const previewMyChart = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'library',
    searchQuery: '',
    seed: 'prev-seed',
  });
  assert.ok(
    previewMyChart.librarySections.every((s) => s.collectionScope !== 'astrology'),
    'Preview My Chart feed must exclude astrology collections'
  );
  // My Chart preserves placement-specific video on Atmakaraka library
  const previewMyChartAk = previewMyChart.librarySections.find(
    (s) => s.slug === 'vedic-jaimini-atmakaraka'
  );
  assert.ok(previewMyChartAk, 'Preview My Chart must include Atmakaraka');
  assert.ok(
    previewMyChartAk.videos.some((v) => v.id === 'prev-chart-vid-012'),
    'Preview My Chart Atmakaraka must preserve Sun in 11th placement video'
  );

  const previewAstro = buildPreviewDiscoverFeed({
    lens: 'astrology',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'library',
    searchQuery: '',
    seed: 'prev-seed',
  });
  const previewAstroCuratedCount = PREVIEW_DISCOVER_LIBRARIES.filter(
    (l) => (l.library.collection_scope || 'placement') === 'astrology'
  ).length;
  assert.ok(
    previewAstro.librarySections.length > previewAstroCuratedCount,
    `Preview Cosmic Library must expose generic educational entities alongside curated collections (got ${previewAstro.librarySections.length} vs ${previewAstroCuratedCount} curated)`
  );
  assert.equal(previewAstro.categories[0]?.label, 'All');
  const previewBirthChartArea = previewAstro.categories.find((c) => c.key === 'birth_chart');
  assert.ok(previewBirthChartArea, 'Preview Cosmic Library must expose Birth Chart main area');
  assert.ok(
    (previewBirthChartArea.subcategories?.length ?? 0) >= 5,
    'Preview Birth Chart area must expose populated Row-2 subcategories'
  );
  assert.ok(
    previewAstro.categories.some((c) => c.key === 'vargas_systems') &&
      previewAstro.categories.some((c) => c.key === 'timing_transits'),
    'Preview Cosmic Library must expose Vargas & Systems and Timing & Transits main areas'
  );
  assert.ok(
    previewAstro.categories.some((c) => c.label === 'Astrology & Psychology'),
    'Preview Astrology categories must preserve curated theme_group tabs'
  );

  // Generic entities included with neutral labels; specific placements & dated forecasts excluded
  const previewAstroSlugs = new Set(previewAstro.librarySections.map((s) => s.slug));
  for (const expectedGenericSlug of [
    'vedic-planet-sun',
    'vedic-planet-saturn',
    'vedic-sign-taurus',
    'vedic-house-12th',
    'vedic-jaimini-atmakaraka',
    'vedic-divisional-d9',
    'vedic-retrograde-direct-transit-principles',
  ]) {
    assert.ok(
      previewAstroSlugs.has(expectedGenericSlug),
      `Preview Cosmic Library must include generic educational library ${expectedGenericSlug}`
    );
  }
  assert.ok(
    !previewAstroSlugs.has('vedic-sun-in-11th-house') &&
      !previewAstroSlugs.has('vedic-ascendant-virgo') &&
      !previewAstroSlugs.has('vedic-transit-dated-forecasts'),
    'Preview Cosmic Library must exclude specific placement and dated forecast libraries'
  );
  assert.ok(
    previewAstro.librarySections.every(
      (s) =>
        !s.chartFactLabel ||
        (!s.chartFactLabel.includes('In your chart:') &&
          !s.chartFactLabel.includes('is your Atmakaraka'))
    ),
    'Preview Cosmic Library must use neutral chartFactLabel without personal chart assertions'
  );

  // Pure-General Purity Gate in Preview Cosmic feed & /library/:slug
  const previewAstroAkSection = previewAstro.librarySections.find(
    (s) => s.slug === 'vedic-jaimini-atmakaraka'
  )!;
  assert.ok(
    previewAstroAkSection.videos.some((v) => v.id === 'prev-vid-cosmic-ak-1') &&
      !previewAstroAkSection.videos.some((v) => v.id === 'prev-chart-vid-012'),
    'Preview Cosmic Atmakaraka must include pure general video and exclude Sun in 11th placement video'
  );

  const previewSunSection = previewAstro.librarySections.find(
    (s) => s.slug === 'vedic-planet-sun'
  )!;
  assert.ok(
    previewSunSection.videos.some((v) => v.id === 'prev-vid-cosmic-sun-1') &&
      !previewSunSection.videos.some((v) => v.id === 'prev-vid-transit-dated-leak-guard'),
    'Preview Cosmic Sun must block dated Saturn Transit 2026 forecast leak'
  );

  const previewAkDetailCosmic = buildPreviewDiscoverLibraryDetail(
    'vedic-jaimini-atmakaraka',
    'astrology'
  );
  assert.ok(previewAkDetailCosmic, 'Preview detail for vedic-jaimini-atmakaraka in astrology lens must resolve');
  assert.ok(
    previewAkDetailCosmic.library.videos.some((v) => v.id === 'prev-vid-cosmic-ak-1') &&
      !previewAkDetailCosmic.library.videos.some((v) => v.id === 'prev-chart-vid-012'),
    'Preview /library/vedic-jaimini-atmakaraka?lens=astrology must enforce Pure-General Purity Gate'
  );
  assert.equal(previewAkDetailCosmic.library.cosmicAreaKey, 'birth_chart');
  assert.equal(previewAkDetailCosmic.library.cosmicSubcategoryKey, 'karakas');

  const previewSunDetailCosmic = buildPreviewDiscoverLibraryDetail('vedic-planet-sun', 'astrology');
  assert.ok(previewSunDetailCosmic);
  assert.ok(
    previewSunDetailCosmic.library.videos.some((v) => v.id === 'prev-vid-cosmic-sun-1') &&
      !previewSunDetailCosmic.library.videos.some((v) => v.id === 'prev-vid-transit-dated-leak-guard'),
    'Preview /library/vedic-planet-sun?lens=astrology must block dated transit leak'
  );

  // Subcategory filtering via buildPreviewDiscoverFeed
  const previewPlanetsSub = buildPreviewDiscoverFeed({
    lens: 'astrology',
    activeCategory: 'birth_chart',
    activeSubcategory: 'planets',
    activeTopicSlug: null,
    viewMode: 'library',
    searchQuery: '',
    seed: 'prev-seed',
  });
  assert.deepEqual(
    previewPlanetsSub.librarySections.map((s) => s.slug),
    ['vedic-planet-sun', 'vedic-planet-saturn'],
    'Preview Cosmic birth_chart + planets subcategory must return generic Planet libraries'
  );

  const astroDetailPreview = buildPreviewDiscoverLibraryDetail(
    'astrology-foundations-of-jyotish',
    'astrology'
  );
  assert.ok(astroDetailPreview, 'Preview detail for astrology-foundations-of-jyotish must resolve');
  assert.equal(astroDetailPreview.library.collectionScope, 'astrology');
  assert.ok(
    astroDetailPreview.library.videos.some((v) => v.id === 'prev-vid-13'),
    'Shared registry preview video prev-vid-13 must appear in curated Foundations of Jyotish without duplicating video records'
  );
  assert.equal(
    new Set(PREVIEW_DISCOVER_VIDEOS.map((v) => v.id)).size,
    PREVIEW_DISCOVER_VIDEOS.length,
    'PREVIEW_DISCOVER_VIDEOS must stay deduplicated with unique video IDs'
  );

  const previewPsychFiltered = buildPreviewDiscoverFeed({
    lens: 'astrology',
    activeCategory: 'astrology-and-psychology',
    activeTopicSlug: null,
    viewMode: 'library',
    searchQuery: '',
    seed: 'prev-seed',
  });
  assert.deepEqual(
    previewPsychFiltered.librarySections.map((s) => s.slug),
    ['astrology-planets-psyche-archetypes'],
    'Preview Astrology theme slug filter must match shared slugifyKnowledgeThemeGroupKey'
  );

  // Preview watch page must not emit personal chart placement facts for pure Astrology videos
  const previewAstroWatch = buildPreviewDiscoverWatch('prev-vid-astro-1');
  assert.ok(previewAstroWatch, 'Preview watch for prev-vid-astro-1 must resolve');
  assert.deepEqual(
    previewAstroWatch.chartApplicationFacts,
    [],
    'Pure Astrology preview video must not present curated theme metadata as personal chartApplicationFacts'
  );
  console.log('✅ Preview fixtures multi-row Cosmic Library, generic entity purity & shared video linking verified');
  console.log('🎉 All Phase 3 Astrology Curated Library verification checks passed!');
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
