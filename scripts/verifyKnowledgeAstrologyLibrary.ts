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
    ['All Themes', 'Foundational Learning', 'Beauty & Archetypes', 'Mythology & Symbolism'],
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
  // 3. Preview Fixtures Isolation & Non-Duplication Check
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

  const previewAstro = buildPreviewDiscoverFeed({
    lens: 'astrology',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'library',
    searchQuery: '',
    seed: 'prev-seed',
  });
  const expectedPreviewAstroCount = PREVIEW_DISCOVER_LIBRARIES.filter(
    (l) => (l.library.collection_scope || 'placement') === 'astrology'
  ).length;
  assert.equal(
    previewAstro.librarySections.length,
    expectedPreviewAstroCount,
    'Preview Astrology lens must return all populated curated astrology collections'
  );
  assert.ok(
    previewAstro.librarySections.every((s) => s.collectionScope === 'astrology' && Boolean(s.themeGroup)),
    'Every preview Astrology section must include collectionScope=astrology and themeGroup'
  );
  assert.equal(previewAstro.categories[0]?.label, 'All Themes');
  assert.ok(
    previewAstro.categories.some((c) => c.label === 'Astrology & Psychology'),
    'Preview Astrology categories must expose theme_group tabs'
  );

  const astroDetailPreview = buildPreviewDiscoverLibraryDetail('astrology-foundations-of-jyotish');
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
  console.log('✅ Preview fixtures Astrology curation & shared video linking verified');
  console.log('🎉 All Phase 3 Astrology Curated Library verification checks passed!');
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
