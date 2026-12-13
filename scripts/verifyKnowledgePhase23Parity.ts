import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import type { SupabaseClient } from '@supabase/supabase-js';
import knowledgeRouter from '../server/routes/knowledge';
import publicKnowledgeRouter from '../server/routes/publicKnowledge';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import {
  buildLibraryDetailResponse,
  getCachedRankedFeedSlice,
  invalidateKnowledgeCatalogCache,
  loadChartTargetedCatalog,
  setCachedRankedFeed,
} from '../server/services/knowledgeCatalogService';
import {
  extractVedicChartFacts,
  resolveFoundationalVideosForLibrary,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import { applyStructuredKnowledgeImport } from '../server/services/knowledgeBulkIo';
import { saveKnowledgeDiscoveryConfig } from '../server/services/platformSettings';
import {
  resolveSupportingFoundationSlugs,
  type KnowledgeLibraryRecord,
  type KnowledgeMatchSpec,
} from '../lib/knowledgeTypes';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';

function makeLib(
  overrides: Partial<KnowledgeLibraryRecord> & {
    id: string;
    slug: string;
    title: string;
    category: KnowledgeLibraryRecord['category'];
    match_spec_json: KnowledgeMatchSpec;
  }
): KnowledgeLibraryRecord {
  return {
    subtitle: '',
    tradition: 'vedic',
    collection_scope: 'placement',
    theme_group: '',
    cover_accent: '',
    life_areas: ['identity'],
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

function makeVideo(
  overrides: Partial<EligibleVideoRow> & { id: string; title: string }
): EligibleVideoRow & Record<string, unknown> {
  return {
    youtube_video_id: `yt_${overrides.id}`.slice(0, 11).padEnd(11, 'x'),
    thumbnail_url: `https://i.ytimg.com/vi/yt_${overrides.id}/hqdefault.jpg`,
    duration_sec: 480,
    language: 'en',
    channel_id: 'ch_pure',
    channel_title: 'Classical Jyotish Channel',
    published_at: '2025-05-01T00:00:00.000Z',
    publication_status: 'approved',
    classification_status: 'clear',
    editorial_manual_lock: false,
    is_short: false,
    is_horoscope_or_ephemeral: false,
    applicability_json: {
      version: 1,
      mode: 'general_educational',
      chartScope: 'D1',
      requiredClauses: [],
      anyOfClauses: [],
    },
    content_channel: 'foundational',
    transit_meta_json: null,
    classification_evidence_json: {},
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    embeddable: true,
    yt_availability: 'ok',
    ...overrides,
  };
}

function makeLink(
  libraryId: string,
  videoId: string,
  overrides: Partial<EligibleVideoLibraryLinkRow> = {}
): EligibleVideoLibraryLinkRow & Record<string, unknown> {
  return {
    video_id: videoId,
    library_id: libraryId,
    teaching_scope: 'direct',
    condition_json: {},
    assignment_source: 'manual',
    is_locked_by_editor: true,
    editorial_rank: 1,
    is_recommended_start: false,
    timestamps_json: [],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// 1. Scoped resolveSupportingFoundationSlugs() Tests
// ---------------------------------------------------------------------------
function testScopedFoundationSlugs() {
  // Sun + Venus Conjunction -> Drishti basics + Sun + Venus + 7th house (if inHouse:7); NO birth-chart-basics / kendra
  const sunVenusConj = makeLib({
    id: 'l-sv-conj',
    slug: 'vedic-sun-venus-conjunction',
    title: 'Sun + Venus Conjunction',
    category: 'planetary_relationship',
    parent_slug: 'vedic-concept-birth-chart-basics', // Legacy noisy parent must be ignored
    match_spec_json: {
      kind: 'conjunction',
      planets: ['Sun', 'Venus'],
      inHouse: 7,
    },
  });
  const svSlugs = resolveSupportingFoundationSlugs(sunVenusConj);
  assert.ok(svSlugs.includes('vedic-aspects-drishti-basics'), 'Conjunction must include drishti basics');
  assert.ok(svSlugs.includes('vedic-planet-sun'), 'Conjunction must include Sun');
  assert.ok(svSlugs.includes('vedic-planet-venus'), 'Conjunction must include Venus');
  assert.ok(svSlugs.includes('vedic-house-7th'), 'Conjunction with inHouse=7 must include 7th house');
  assert.ok(!svSlugs.includes('vedic-concept-birth-chart-basics'), 'No blanket birth-chart-basics');
  assert.ok(!svSlugs.includes('vedic-ascendant-foundations'), 'No blanket ascendant-foundations');
  assert.ok(!svSlugs.includes('vedic-concept-kendra-houses'), 'No kendra blanket');

  // Ketu in Libra -> Ketu + Libra ONLY
  const ketuLibra = makeLib({
    id: 'l-ketu-libra',
    slug: 'vedic-ketu-in-libra',
    title: 'Ketu in Libra',
    category: 'planet_sign',
    parent_slug: 'vedic-concept-birth-chart-basics',
    match_spec_json: {
      kind: 'planet_sign',
      planet: 'Ketu',
      sign: 'Libra',
    },
  });
  const klSlugs = resolveSupportingFoundationSlugs(ketuLibra);
  assert.deepEqual(klSlugs, ['vedic-planet-ketu', 'vedic-sign-libra']);

  // D9 Venus in 7th House -> D9 + Venus + 7th House ONLY (NO Vargottama, NO birth-chart-basics, NO Kendra)
  const d9Venus7 = makeLib({
    id: 'l-d9-v7',
    slug: 'vedic-d9-venus-in-7th-house',
    title: 'Venus in 7th House (D9 Navamsa)',
    category: 'divisional',
    parent_slug: 'vedic-concept-birth-chart-basics',
    match_spec_json: {
      kind: 'divisional_placement',
      divisionalChart: 'D9',
      planet: 'Venus',
      house: 7,
    },
  });
  const d9V7Slugs = resolveSupportingFoundationSlugs(d9Venus7);
  assert.ok(d9V7Slugs.includes('vedic-divisional-d9'));
  assert.ok(d9V7Slugs.includes('vedic-planet-venus'));
  assert.ok(d9V7Slugs.includes('vedic-house-7th'));
  assert.ok(!d9V7Slugs.includes('vedic-condition-vargottama'), 'D9 must NOT auto-inject Vargottama');
  assert.ok(!d9V7Slugs.includes('vedic-concept-birth-chart-basics'));
  assert.ok(!d9V7Slugs.includes('vedic-concept-kendra-houses'));

  // D9 Navamsa overview -> NO Vargottama, NO birth-chart-basics
  const d9Concept = makeLib({
    id: 'l-d9',
    slug: 'vedic-divisional-d9',
    title: 'Navamsa (D9)',
    category: 'divisional',
    parent_slug: 'vedic-concept-birth-chart-basics',
    match_spec_json: { kind: 'divisional_concept', divisionalChart: 'D9' },
  });
  assert.deepEqual(resolveSupportingFoundationSlugs(d9Concept), []);

  // Vargottama condition library -> MAY allow Vargottama condition reference
  const vargottamaLib = makeLib({
    id: 'l-vargottama',
    slug: 'vedic-d9-venus-vargottama',
    title: 'Vargottama Venus in D9',
    category: 'planetary_condition',
    match_spec_json: {
      kind: 'special_condition',
      divisionalChart: 'D9',
      planet: 'Venus',
      condition: 'vargottama',
    },
  });
  const vgSlugs = resolveSupportingFoundationSlugs(vargottamaLib);
  assert.ok(vgSlugs.includes('vedic-condition-vargottama'));
  assert.ok(vgSlugs.includes('vedic-divisional-d9'));
  assert.ok(vgSlugs.includes('vedic-planet-venus'));

  // 1st Lord in 12th House -> functional nature + 1st house + 12th house; NO ascendant-foundations, NO dusthana
  const firstLord12 = makeLib({
    id: 'l-1st-12th',
    slug: 'vedic-1st-lord-in-12th-house',
    title: '1st Lord in 12th House',
    category: 'house_lordship',
    parent_slug: 'vedic-concept-dusthana-houses',
    match_spec_json: {
      kind: 'house_lordship',
      lordOfHouse: 1,
      inHouse: 12,
    },
  });
  const flSlugs = resolveSupportingFoundationSlugs(firstLord12);
  assert.deepEqual(flSlugs, [
    'vedic-concept-functional-nature',
    'vedic-house-1st',
    'vedic-house-12th',
  ]);

  // Saturn Mahadasha -> Saturn planet ONLY (no self-loop mahadasha-saturn, no birth-chart-basics)
  const saturnMd = makeLib({
    id: 'l-sat-md',
    slug: 'vedic-mahadasha-saturn',
    title: 'Saturn Mahadasha',
    category: 'dasha_timing',
    parent_slug: 'vedic-concept-birth-chart-basics',
    match_spec_json: {
      kind: 'mahadasha',
      dashaPlanet: 'Saturn',
    },
  });
  assert.deepEqual(resolveSupportingFoundationSlugs(saturnMd), ['vedic-planet-saturn']);

  // Saturn MD - Mercury AD -> Saturn MD + Saturn + Mercury
  const satMercAd = makeLib({
    id: 'l-sat-merc-ad',
    slug: 'vedic-saturn-md-mercury-ad',
    title: 'Saturn Mahadasha – Mercury Antardasha',
    category: 'dasha_timing',
    match_spec_json: {
      kind: 'mahadasha_antardasha',
      dashaPlanet: 'Saturn',
      antardashaPlanet: 'Mercury',
    },
  });
  assert.deepEqual(resolveSupportingFoundationSlugs(satMercAd), [
    'vedic-mahadasha-saturn',
    'vedic-planet-saturn',
    'vedic-planet-mercury',
  ]);

  // Sade Sati -> Gochar principles + Saturn
  const sadeSati = makeLib({
    id: 'l-sade-sati',
    slug: 'vedic-transit-sade-sati',
    title: 'Sade Sati',
    category: 'transit_principles',
    match_spec_json: {
      kind: 'transit_concept',
      planet: 'Saturn',
      conceptKey: 'sade_sati',
    },
  });
  assert.deepEqual(resolveSupportingFoundationSlugs(sadeSati), [
    'vedic-gochar-principles',
    'vedic-planet-saturn',
  ]);

  // Scorpio Ascendant -> Ascendant foundations + 1st House + Scorpio sign
  const scorpioAsc = makeLib({
    id: 'l-scorp-asc',
    slug: 'vedic-ascendant-scorpio',
    title: 'Scorpio Ascendant',
    category: 'foundations',
    match_spec_json: {
      kind: 'ascendant',
      ascendantSign: 'Scorpio',
    },
  });
  assert.deepEqual(resolveSupportingFoundationSlugs(scorpioAsc), [
    'vedic-ascendant-foundations',
    'vedic-house-1st',
    'vedic-sign-scorpio',
  ]);

  console.log('[PASS] 1. Scoped resolveSupportingFoundationSlugs across 10 topic types');
}

// ---------------------------------------------------------------------------
// 2. Strict resolveFoundationalVideosForLibrary() Purity & Entity Alignment
// ---------------------------------------------------------------------------
function testFoundationalVideoPurity() {
  const ketuLibra = makeLib({
    id: 'l-ketu-libra',
    slug: 'vedic-ketu-in-libra',
    title: 'Ketu in Libra',
    category: 'planet_sign',
    match_spec_json: { kind: 'planet_sign', planet: 'Ketu', sign: 'Libra' },
  });
  const ketuLib = makeLib({
    id: 'l-ketu',
    slug: 'vedic-planet-ketu',
    title: 'Ketu',
    category: 'foundations',
    match_spec_json: { kind: 'planet', planet: 'Ketu' },
  });
  const libraLib = makeLib({
    id: 'l-libra',
    slug: 'vedic-sign-libra',
    title: 'Libra (Tula)',
    category: 'foundations',
    match_spec_json: { kind: 'sign', sign: 'Libra' },
  });
  const birthChartBasicsLib = makeLib({
    id: 'l-bcb',
    slug: 'vedic-concept-birth-chart-basics',
    title: 'Birth Chart Basics',
    category: 'foundations',
    match_spec_json: { kind: 'concept', conceptKey: 'birth-chart-basics' },
  });
  const d9Lib = makeLib({
    id: 'l-d9',
    slug: 'vedic-divisional-d9',
    title: 'Navamsa (D9)',
    category: 'divisional',
    match_spec_json: { kind: 'divisional_concept', divisionalChart: 'D9' },
  });
  const d9Venus7 = makeLib({
    id: 'l-d9-v7',
    slug: 'vedic-d9-venus-in-7th-house',
    title: 'Venus in 7th House (D9)',
    category: 'divisional',
    match_spec_json: { kind: 'divisional_placement', divisionalChart: 'D9', planet: 'Venus', house: 7 },
  });
  const venusLib = makeLib({
    id: 'l-venus',
    slug: 'vedic-planet-venus',
    title: 'Venus',
    category: 'foundations',
    match_spec_json: { kind: 'planet', planet: 'Venus' },
  });
  const house7Lib = makeLib({
    id: 'l-h7',
    slug: 'vedic-house-7th',
    title: '7th House',
    category: 'foundations',
    match_spec_json: { kind: 'house', house: 7 },
  });
  const drishtiLib = makeLib({
    id: 'l-drishti',
    slug: 'vedic-aspects-drishti-basics',
    title: 'Planetary Aspects (Drishti)',
    category: 'foundations',
    match_spec_json: { kind: 'concept', conceptKey: 'drishti-basics' },
  });
  const sunLib = makeLib({
    id: 'l-sun',
    slug: 'vedic-planet-sun',
    title: 'Sun',
    category: 'foundations',
    match_spec_json: { kind: 'planet', planet: 'Sun' },
  });
  const sunVenusConj = makeLib({
    id: 'l-sv-conj',
    slug: 'vedic-sun-venus-conjunction',
    title: 'Sun + Venus Conjunction',
    category: 'planetary_relationship',
    match_spec_json: { kind: 'conjunction', planets: ['Sun', 'Venus'] },
  });

  // Pure primers
  const vKetuPure = makeVideo({ id: 'v-ketu-pure', title: 'Understanding Ketu in Vedic Astrology' });
  const vLibraPure = makeVideo({ id: 'v-libra-pure', title: 'Sign of Libra (Tula) Explained' });
  // Polluting videos that MUST be rejected
  const vBirthChartOverview = makeVideo({ id: 'v-bcb', title: 'How to Read a Birth Chart for Beginners' });
  const vKetuInAries = makeVideo({ id: 'v-ketu-aries', title: 'Ketu in Aries Placement Meaning' });
  const vWrongPlanetMars = makeVideo({ id: 'v-mars-on-ketu', title: 'Understanding Mars and Courage' });
  const vComprehensive = makeVideo({ id: 'v-comp', title: 'All 9 Planets in Vedic Astrology Complete Guide' });
  const vTransitDated = makeVideo({ id: 'v-transit', title: 'Ketu Transit 2026 Predictions' });
  const vCompScope = makeVideo({ id: 'v-comp-scope', title: 'Ketu Essence & Philosophy' });
  const vD9Pure = makeVideo({ id: 'v-d9-pure', title: 'Navamsa D9 Chart Explained' });
  const vD10Wrong = makeVideo({ id: 'v-d10-wrong', title: 'Dasamsa D10 Career Chart Basics' });
  const vVenusPure = makeVideo({ id: 'v-venus-pure', title: 'Venus in Jyotish: Desires & Harmony' });
  const vSunPure = makeVideo({ id: 'v-sun-pure', title: 'Sun (Surya) in Vedic Astrology' });
  const vDrishtiPure = makeVideo({ id: 'v-drishti', title: 'Understanding Planetary Aspects (Drishti)' });

  const videosById = new Map<string, EligibleVideoRow>([
    [vKetuPure.id, vKetuPure],
    [vLibraPure.id, vLibraPure],
    [vBirthChartOverview.id, vBirthChartOverview],
    [vKetuInAries.id, vKetuInAries],
    [vWrongPlanetMars.id, vWrongPlanetMars],
    [vComprehensive.id, vComprehensive],
    [vTransitDated.id, vTransitDated],
    [vCompScope.id, vCompScope],
    [vD9Pure.id, vD9Pure],
    [vD10Wrong.id, vD10Wrong],
    [vVenusPure.id, vVenusPure],
    [vSunPure.id, vSunPure],
    [vDrishtiPure.id, vDrishtiPure],
  ]);

  const linksByLibraryId = new Map<string, EligibleVideoLibraryLinkRow[]>([
    [
      ketuLib.id,
      [
        makeLink(ketuLib.id, vKetuPure.id, { is_recommended_start: true, editorial_rank: 1 }),
        makeLink(ketuLib.id, vKetuInAries.id, { editorial_rank: 2 }),
        makeLink(ketuLib.id, vWrongPlanetMars.id, { editorial_rank: 3 }),
        makeLink(ketuLib.id, vComprehensive.id, { editorial_rank: 4 }),
        makeLink(ketuLib.id, vTransitDated.id, { editorial_rank: 5 }),
        makeLink(ketuLib.id, vCompScope.id, { teaching_scope: 'comprehensive_multi', editorial_rank: 6 }),
      ],
    ],
    [libraLib.id, [makeLink(libraLib.id, vLibraPure.id, { editorial_rank: 1 })]],
    [birthChartBasicsLib.id, [makeLink(birthChartBasicsLib.id, vBirthChartOverview.id, { editorial_rank: 1 })]],
    [
      d9Lib.id,
      [
        makeLink(d9Lib.id, vD9Pure.id, { is_recommended_start: true, editorial_rank: 1 }),
        makeLink(d9Lib.id, vD10Wrong.id, { editorial_rank: 2 }),
      ],
    ],
    [venusLib.id, [makeLink(venusLib.id, vVenusPure.id, { editorial_rank: 1 })]],
    [sunLib.id, [makeLink(sunLib.id, vSunPure.id, { editorial_rank: 1 })]],
    [drishtiLib.id, [makeLink(drishtiLib.id, vDrishtiPure.id, { editorial_rank: 1 })]],
  ]);

  const allActiveLibraries = [
    ketuLibra,
    ketuLib,
    libraLib,
    birthChartBasicsLib,
    d9Lib,
    d9Venus7,
    venusLib,
    house7Lib,
    drishtiLib,
    sunLib,
    sunVenusConj,
  ];

  // A) Ketu in Libra -> only v-ketu-pure and v-libra-pure
  const ketuFound = resolveFoundationalVideosForLibrary({
    targetLibrary: ketuLibra,
    allActiveLibraries,
    videosById,
    linksByLibraryId,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    excludeVideoIds: new Set(),
  });
  assert.deepEqual(
    ketuFound.map((v) => v.id),
    ['v-ketu-pure', 'v-libra-pure'],
    'Ketu in Libra Learn More must contain ONLY pure Ketu and pure Libra primers'
  );

  // B) D9 Venus in 7th House -> D9 pure + Venus pure (rejects D10 and birth-chart-basics)
  const d9Found = resolveFoundationalVideosForLibrary({
    targetLibrary: d9Venus7,
    allActiveLibraries,
    videosById,
    linksByLibraryId,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    excludeVideoIds: new Set(),
  });
  assert.deepEqual(
    d9Found.map((v) => v.id),
    ['v-d9-pure', 'v-venus-pure'],
    'D9 Venus in 7th Learn More must contain ONLY D9 and Venus primers'
  );

  // C) Sun + Venus Conjunction -> Drishti + Sun + Venus
  const svFound = resolveFoundationalVideosForLibrary({
    targetLibrary: sunVenusConj,
    allActiveLibraries,
    videosById,
    linksByLibraryId,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    excludeVideoIds: new Set(),
  });
  assert.deepEqual(
    svFound.map((v) => v.id),
    ['v-drishti', 'v-sun-pure', 'v-venus-pure'],
    'Sun + Venus Conjunction Learn More must contain Drishti, Sun, and Venus primers'
  );

  // D) Empty cleanly when no pure entity primers exist
  const noPrimerLib = makeLib({
    id: 'l-sat-taurus',
    slug: 'vedic-saturn-in-taurus',
    title: 'Saturn in Taurus',
    category: 'planet_sign',
    match_spec_json: { kind: 'planet_sign', planet: 'Saturn', sign: 'Taurus' },
  });
  const emptyFound = resolveFoundationalVideosForLibrary({
    targetLibrary: noPrimerLib,
    allActiveLibraries: [...allActiveLibraries, noPrimerLib],
    videosById,
    linksByLibraryId,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    excludeVideoIds: new Set(),
  });
  assert.deepEqual(emptyFound, [], 'Must return [] cleanly when no qualifying pure primers exist');

  console.log('[PASS] 2. Strict resolveFoundationalVideosForLibrary purity & entity alignment');
}

// ---------------------------------------------------------------------------
// 3. Mock Supabase for Route & Parity Matrix Tests (036 RPC vs Fallback)
// ---------------------------------------------------------------------------
interface ParityStore {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

function createParityMockSupabase(store: ParityStore, rpcEnabled: boolean) {
  let rpcCount = 0;

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private rangeBounds: [number, number] | null = null;
    private selectedCols = '*';
    private upsertRows: Array<Record<string, unknown>> | null = null;
    private table: keyof ParityStore;

    constructor(table: keyof ParityStore) {
      this.table = table;
      this.rows = store[table] || [];
    }

    select(cols = '*') {
      this.selectedCols = cols;
      return this;
    }

    upsert(payload: Record<string, unknown> | Array<Record<string, unknown>>) {
      this.upsertRows = Array.isArray(payload) ? payload : [payload];
      return this;
    }

    insert(payload: Record<string, unknown> | Array<Record<string, unknown>>) {
      const items = Array.isArray(payload) ? payload : [payload];
      for (const item of items) {
        this.rows.push({
          id: item.id || `${this.table}-${this.rows.length + 1}`,
          ...item,
        });
      }
      return this;
    }

    update(patch: Record<string, unknown>) {
      for (const r of this.rows) {
        if (this.filters.every((fn) => fn(r))) {
          Object.assign(r, patch);
        }
      }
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
      onfulfilled?: ((value: { data: unknown; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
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
      return out;
    }

    private async exec(isSingle: boolean): Promise<{ data: unknown; error: null }> {
      if (this.upsertRows) {
        const out: Array<Record<string, unknown>> = [];
        for (const row of this.upsertRows) {
          if (this.table === 'platform_settings' && row.key) {
            const existing = this.rows.find((r) => r.key === row.key);
            if (existing) {
              Object.assign(existing, row);
              out.push(this.projectRow(existing));
              continue;
            }
          }
          const inserted = {
            id: row.id || `${this.table}-${this.rows.length + 1}`,
            ...row,
          };
          this.rows.push(inserted);
          out.push(this.projectRow(inserted));
        }
        return { data: isSingle ? out[0] ?? null : out, error: null };
      }

      let out = this.rows.filter((r) => this.filters.every((fn) => fn(r)));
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
        out = out.slice(this.rangeBounds[0], this.rangeBounds[1] + 1);
      } else if (this.limitNum !== null) {
        out = out.slice(0, this.limitNum);
      }
      const projected = out.map((r) => this.projectRow(r));
      return { data: isSingle ? projected[0] ?? null : projected, error: null };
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
    from(table: keyof ParityStore) {
      return new QueryBuilder(table);
    },
    getRpcCount: () => rpcCount,
  };

  if (rpcEnabled) {
    // Faithful SQL-equivalent mock of 036_knowledge_targeted_retrieval_rpc.sql
    // including its raw SQL quirks (ISO-only language check, transit_extra_libs without collection_scope filter)
    // so we prove JS hydration closes those gaps cleanly!
    client.rpc = async (fn: string, args: Record<string, unknown>) => {
      if (fn !== 'get_knowledge_chart_catalog') {
        return { data: null, error: { code: 'PGRST202', message: 'Unknown RPC' } };
      }
      rpcCount += 1;
      const slugSet = new Set(Array.isArray(args.p_target_slugs) ? (args.p_target_slugs as string[]) : []);
      const statusSet = new Set(
        Array.isArray(args.p_allowed_statuses) ? (args.p_allowed_statuses as string[]) : ['approved']
      );
      const lens = String(args.p_lens || 'my_chart');
      const reqLang = String(args.p_language || 'en').toLowerCase().split(/[-_]/)[0];

      const matchedLibs = store.knowledge_libraries.filter((kl) => {
        if (!kl.is_active || kl.tradition === 'western') return false;
        if (lens === 'astrology') return kl.collection_scope === 'astrology';
        if (lens === 'transits') return kl.category === 'transit_principles';
        return (
          (kl.collection_scope || 'placement') === 'placement' &&
          (slugSet.has(String(kl.slug)) ||
            kl.is_system_generated === false ||
            kl.category === 'ascendant_conditional')
        );
      });

      const isSqlLangMatch = (vLangRaw: unknown) => {
        const s = String(vLangRaw || '').trim().toLowerCase();
        if (!s || s === 'und') return true;
        return s.split(/[-_]/)[0] === reqLang;
      };

      const transitExtraLibs =
        lens === 'transits'
          ? store.knowledge_libraries.filter((kl) => {
              if (!kl.is_active || kl.tradition === 'western') return false;
              return store.knowledge_video_libraries.some((lnk) => {
                if (lnk.library_id !== kl.id) return false;
                const v = store.knowledge_videos.find((x) => x.id === lnk.video_id);
                if (!v) return false;
                return (
                  Boolean(v.embeddable) &&
                  v.yt_availability === 'ok' &&
                  !v.is_short &&
                  !v.is_horoscope_or_ephemeral &&
                  statusSet.has(String(v.publication_status)) &&
                  (v.content_channel === 'transit_evergreen' || v.content_channel === 'transit_forecast') &&
                  isSqlLangMatch(v.language)
                );
              });
            })
          : [];

      const allLibsMap = new Map<string, Record<string, unknown>>();
      for (const l of [...matchedLibs, ...transitExtraLibs]) {
        allLibsMap.set(String(l.id), l);
      }
      const allLibs = Array.from(allLibsMap.values());
      const allLibIds = new Set(allLibs.map((l) => String(l.id)));

      const eligibleVideos = store.knowledge_videos.filter(
        (v) =>
          Boolean(v.embeddable) &&
          v.yt_availability === 'ok' &&
          !v.is_short &&
          !v.is_horoscope_or_ephemeral &&
          statusSet.has(String(v.publication_status)) &&
          isSqlLangMatch(v.language)
      );
      const eligibleVidIds = new Set(eligibleVideos.map((v) => String(v.id)));
      const joinedLinks = store.knowledge_video_libraries.filter(
        (lnk) => allLibIds.has(String(lnk.library_id)) && eligibleVidIds.has(String(lnk.video_id))
      );
      const linkedVidIds = new Set(joinedLinks.map((lnk) => String(lnk.video_id)));
      const distinctVideos = eligibleVideos.filter((v) => linkedVidIds.has(String(v.id)));

      return {
        data: {
          libraries: allLibs,
          links: joinedLinks,
          videos: distinctVideos,
        },
        error: null,
      };
    };
  }

  return client as unknown as SupabaseClient & { getRpcCount: () => number };
}

async function runHttpAppTests() {
  // Compile deterministic sample chart to inspect exact chart facts
  const compiled = compileBirthChartLocalDeterministicFallback({
    name: 'Test Seeker',
    birthDate: '1992-08-14',
    birthTime: '09:15:00',
    birthCity: 'Mumbai',
    birthCountry: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezoneOffset: 5.5,
  });
  const facts = extractVedicChartFacts(compiled.chartJson, null);
  assert.ok(facts.ascendantSign, 'Sample chart must have ascendant sign');
  assert.ok(facts.ascendantLordHouse, 'Sample chart must have ascendant lord house');

  const ascSlug = `vedic-ascendant-${facts.ascendantSign!.toLowerCase()}`;
  const ordMap: Record<number, string> = {
    1: '1st',
    2: '2nd',
    3: '3rd',
    4: '4th',
    5: '5th',
    6: '6th',
    7: '7th',
    8: '8th',
    9: '9th',
    10: '10th',
    11: '11th',
    12: '12th',
  };
  const lordOrd = ordMap[facts.ascendantLordHouse!];
  const canonicalFirstLordSlug = `vedic-1st-lord-in-${lordOrd}-house`;
  const aliasFirstLordSlug = `vedic-ascendant-lord-in-${lordOrd}-house`;

  const libraries: Array<Record<string, unknown>> = [
    // Target Ascendant library
    {
      ...makeLib({
        id: 'lib-asc',
        slug: ascSlug,
        title: `${facts.ascendantSign} Ascendant`,
        category: 'foundations',
        parent_slug: 'vedic-concept-birth-chart-basics',
        match_spec_json: { kind: 'ascendant', ascendantSign: facts.ascendantSign! },
        sort_order: 10,
      }),
    },
    // Synonymous 1st-lord sibling pair
    {
      ...makeLib({
        id: 'lib-1st-lord',
        slug: canonicalFirstLordSlug,
        title: `1st Lord in ${lordOrd} House`,
        category: 'house_lordship',
        match_spec_json: { kind: 'house_lordship', lordOfHouse: 1, inHouse: facts.ascendantLordHouse! },
        sort_order: 20,
      }),
    },
    {
      ...makeLib({
        id: 'lib-asc-lord',
        slug: aliasFirstLordSlug,
        title: `Ascendant Lord in ${lordOrd} House`,
        category: 'ascendant_lord',
        match_spec_json: { kind: 'ascendant_lord', inHouse: facts.ascendantLordHouse! },
        sort_order: 21,
      }),
    },
    // Supporting foundation libraries (NOT matched to chart placements directly)
    {
      ...makeLib({
        id: 'lib-func-nature',
        slug: 'vedic-concept-functional-nature',
        title: 'Functional Benefics & Malefics',
        category: 'foundations',
        match_spec_json: { kind: 'concept', conceptKey: 'functional-nature' },
        sort_order: 300,
      }),
    },
    {
      ...makeLib({
        id: 'lib-house-1st',
        slug: 'vedic-house-1st',
        title: '1st House (Lagna)',
        category: 'foundations',
        match_spec_json: { kind: 'house', house: 1 },
        sort_order: 301,
      }),
    },
    {
      ...makeLib({
        id: 'lib-asc-foundations',
        slug: 'vedic-ascendant-foundations',
        title: 'Ascendant (Lagna) Foundations',
        category: 'foundations',
        match_spec_json: { kind: 'concept', conceptKey: 'ascendant-foundations' },
        sort_order: 302,
      }),
    },
    // Unrelated noisy birth-chart-basics that MUST NOT appear under Learn More
    {
      ...makeLib({
        id: 'lib-bcb',
        slug: 'vedic-concept-birth-chart-basics',
        title: 'Birth Chart Basics',
        category: 'foundations',
        match_spec_json: { kind: 'concept', conceptKey: 'birth-chart-basics' },
        sort_order: 303,
      }),
    },
    // Transit library + Astrology collection linked to transit video (to test transits scope leak guard)
    {
      ...makeLib({
        id: 'lib-gochar',
        slug: 'vedic-gochar-principles',
        title: 'Gochar (Transit) Principles',
        category: 'transit_principles',
        match_spec_json: { kind: 'transit_concept', conceptKey: 'gochar_principles' },
        sort_order: 400,
      }),
    },
    {
      ...makeLib({
        id: 'lib-astro-transit-leak',
        slug: 'vedic-astrology-transit-collection',
        title: 'Curated Transit Philosophy',
        category: 'custom',
        collection_scope: 'astrology',
        match_spec_json: { kind: 'concept', conceptKey: 'astrology-curated' },
        sort_order: 401,
      }),
    },
  ];

  const videos: Array<Record<string, unknown>> = [];
  const links: Array<Record<string, unknown>> = [];

  // 12 approved English videos for lib-asc (>8 threshold for overview truncation vs detail/topic parity)
  const ascApplicability = {
    version: 1 as const,
    mode: 'exact_all' as const,
    chartScope: 'D1' as const,
    requiredClauses: [{ kind: 'ascendant' as const, sign: facts.ascendantSign! }],
    anyOfClauses: [],
  };
  for (let i = 1; i <= 12; i += 1) {
    const vid = `v-asc-${i}`;
    videos.push(
      makeVideo({
        id: vid,
        youtube_video_id: `ytasc${String(i).padStart(6, '0')}`,
        title: `${facts.ascendantSign} Ascendant Trait Guide #${i}`,
        publication_status: 'approved',
        language: 'en',
        content_channel: 'personal_chart',
        applicability_json: ascApplicability,
      })
    );
    links.push(makeLink('lib-asc', vid, { editorial_rank: i, is_recommended_start: i === 1 }));
  }
  // Plus 1 classified video (toggled by publicationMode) and 1 Hinglish video (always filtered out)
  videos.push(
    makeVideo({
      id: 'v-asc-classified',
      youtube_video_id: 'ytascclass1',
      title: `${facts.ascendantSign} Ascendant Classified Deep Dive`,
      publication_status: 'classified',
      language: 'en',
      content_channel: 'personal_chart',
      applicability_json: ascApplicability,
    })
  );
  links.push(makeLink('lib-asc', 'v-asc-classified', { editorial_rank: 13 }));

  videos.push(
    makeVideo({
      id: 'v-asc-hinglish',
      youtube_video_id: 'ytaschingl1',
      title: `${facts.ascendantSign} Lagna Kya Hota Hai Kaise Samjhein Mein`,
      publication_status: 'approved',
      language: 'en', // marked 'en' in DB so 036 SQL accepts it, JS isEnglishCatalogVideo MUST reject it!
      content_channel: 'personal_chart',
      applicability_json: ascApplicability,
    })
  );
  links.push(makeLink('lib-asc', 'v-asc-hinglish', { editorial_rank: 14 }));

  // Synonymous 1st-lord sibling videos: 2 on canonical, 2 on ascendant_lord sibling
  for (let i = 1; i <= 2; i += 1) {
    const vid = `v-fl-${i}`;
    videos.push(
      makeVideo({
        id: vid,
        youtube_video_id: `ytfl000000${i}`,
        title: `1st Lord in ${lordOrd} House Meaning Part ${i}`,
        publication_status: 'approved',
        content_channel: 'personal_chart',
        applicability_json: {
          version: 1,
          mode: 'exact_all',
          chartScope: 'D1',
          requiredClauses: [
            { kind: 'house_lordship', lordOfHouse: 1, inHouse: facts.ascendantLordHouse! },
          ],
          anyOfClauses: [],
        },
      })
    );
    links.push(makeLink('lib-1st-lord', vid, { editorial_rank: i }));
  }
  for (let i = 1; i <= 2; i += 1) {
    const vid = `v-al-${i}`;
    videos.push(
      makeVideo({
        id: vid,
        youtube_video_id: `ytal000000${i}`,
        title: `Ascendant Lord in ${lordOrd} House Insight ${i}`,
        publication_status: 'approved',
        content_channel: 'personal_chart',
        applicability_json: {
          version: 1,
          mode: 'exact_all',
          chartScope: 'D1',
          requiredClauses: [{ kind: 'ascendant_lord', inHouse: facts.ascendantLordHouse! }],
          anyOfClauses: [],
        },
      })
    );
    links.push(makeLink('lib-asc-lord', vid, { editorial_rank: i + 10 }));
  }

  // Supporting foundational videos
  videos.push(
    makeVideo({
      id: 'v-found-asc',
      youtube_video_id: 'ytfoundasc1',
      title: 'Understanding Your Ascendant (Lagna) in Vedic Astrology',
      publication_status: 'approved',
    }),
    makeVideo({
      id: 'v-found-h1',
      youtube_video_id: 'ytfoundh011',
      title: '1st House in Vedic Astrology Explained',
      publication_status: 'approved',
    }),
    makeVideo({
      id: 'v-found-func',
      youtube_video_id: 'ytfoundfnc1',
      title: 'Functional Benefic & Malefic Planets Basics',
      publication_status: 'approved',
    }),
    makeVideo({
      id: 'v-found-bcb',
      youtube_video_id: 'ytfoundbcb1',
      title: 'How to Read a Birth Chart Step by Step',
      publication_status: 'approved',
    }),
    // Transit videos (1 valid English, 1 Hinglish)
    makeVideo({
      id: 'v-transit-en',
      youtube_video_id: 'yttransiten',
      title: 'How Gochar Transits Trigger Dasha Promises',
      publication_status: 'approved',
      content_channel: 'transit_evergreen',
      applicability_json: {
        version: 1,
        mode: 'transit_evergreen',
        chartScope: 'D1',
        requiredClauses: [],
        anyOfClauses: [],
      },
    }),
    makeVideo({
      id: 'v-transit-hinglish',
      youtube_video_id: 'yttransithi',
      title: 'Gochar Transit Kaise Hota Hai Kundali Mein',
      publication_status: 'approved',
      content_channel: 'transit_evergreen',
      applicability_json: {
        version: 1,
        mode: 'transit_evergreen',
        chartScope: 'D1',
        requiredClauses: [],
        anyOfClauses: [],
      },
    })
  );
  links.push(
    makeLink('lib-asc-foundations', 'v-found-asc', { editorial_rank: 1, is_recommended_start: true }),
    makeLink('lib-house-1st', 'v-found-h1', { editorial_rank: 1 }),
    makeLink('lib-func-nature', 'v-found-func', { editorial_rank: 1 }),
    makeLink('lib-bcb', 'v-found-bcb', { editorial_rank: 1 }),
    makeLink('lib-gochar', 'v-transit-en', { editorial_rank: 1 }),
    makeLink('lib-gochar', 'v-transit-hinglish', { editorial_rank: 2 }),
    makeLink('lib-astro-transit-leak', 'v-transit-en', { editorial_rank: 1 })
  );

  const store: ParityStore = {
    users: [
      {
        id: 'u1',
        email: 'u1@example.com',
        preferred_video_language: 'en',
        is_admin: false,
      },
    ],
    profiles: [
      {
        id: 'p1',
        user_id: 'u1',
        name: 'Test Seeker',
        short_name: 'Test',
        is_default: true,
        is_activated: true,
        birth_date: '1992-08-14',
        birth_time: '09:15:00',
        birth_city: 'Mumbai',
        birth_state: 'Maharashtra',
        birth_country: 'India',
        latitude: 19.076,
        longitude: 72.8777,
        timezone_offset: 5.5,
        chart_json: compiled.chartJson,
      },
    ],
    platform_settings: [
      {
        key: 'knowledge_discovery_config',
        value_json: { publicationMode: 'curated' },
      },
    ],
    knowledge_libraries: libraries,
    knowledge_videos: videos,
    knowledge_video_libraries: links,
    knowledge_user_collections: [],
  };

  for (const rpcEnabled of [true, false]) {
    invalidateKnowledgeCatalogCache();
    const mockClient = createParityMockSupabase(store, rpcEnabled);
    setSupabaseAdminOverrideForTest(mockClient);
    await saveKnowledgeDiscoveryConfig('curated');

    const app = express();
    app.use('/api/knowledge', knowledgeRouter);
    app.use('/api/public/knowledge', publicKnowledgeRouter);

    const server = await new Promise<http.Server>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const addr = server.address() as { port: number };
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      const authHdr = { Authorization: 'Bearer token-u1' };

      // A) Overview /feed vs /library/:slug parity (>8 videos + Hinglish exclusion + curated)
      const feedOverviewRes = await fetch(
        `${baseUrl}/api/knowledge/feed?profileId=p1&lens=my_chart&viewMode=library`,
        { headers: authHdr }
      );
      assert.equal(feedOverviewRes.status, 200);
      const feedOverview = (await feedOverviewRes.json()) as {
        librarySections: Array<{
          slug: string;
          totalVideos: number;
          videos: Array<{ id: string }>;
          foundationalVideos?: Array<{ id: string }>;
        }>;
        topicCards: Array<{ slug: string }>;
        feedVideos: Array<{ id: string }>;
      };

      const overviewAscSec = feedOverview.librarySections.find((s) => s.slug === ascSlug);
      assert.ok(overviewAscSec, `(${rpcEnabled ? 'RPC' : 'Fallback'}) Overview must contain ${ascSlug}`);
      assert.equal(overviewAscSec.videos.length, 8, 'Overview library section truncates preview to 8');
      assert.equal(overviewAscSec.totalVideos, 12, 'Total excludes Hinglish and classified under curated');

      const detailAscRes = await fetch(
        `${baseUrl}/api/knowledge/library/${ascSlug}?profileId=p1`,
        { headers: authHdr }
      );
      assert.equal(detailAscRes.status, 200);
      const detailAsc = (await detailAscRes.json()) as {
        library: {
          slug: string;
          totalVideos: number;
          videos: Array<{ id: string }>;
          foundationalVideos?: Array<{ id: string }>;
        };
      };
      assert.equal(detailAsc.library.totalVideos, 12);
      assert.equal(detailAsc.library.videos.length, 12);
      assert.deepEqual(
        detailAsc.library.videos.slice(0, 8).map((v) => v.id),
        overviewAscSec.videos.map((v) => v.id),
        'Overview first 8 videos must match /library/:slug first 8 videos 1:1'
      );
      assert.ok(
        !detailAsc.library.videos.some((v) => v.id === 'v-asc-hinglish'),
        'Hinglish video must be excluded in both RPC and Fallback'
      );

      // B) Focused /feed?activeTopicSlug=... decoupled Learn More + 1:1 video IDs with /library/:slug
      const focusedFeedRes = await fetch(
        `${baseUrl}/api/knowledge/feed?profileId=p1&lens=my_chart&viewMode=library&topicSlug=${encodeURIComponent(
          ascSlug
        )}`,
        { headers: authHdr }
      );
      assert.equal(focusedFeedRes.status, 200);
      const focusedFeed = (await focusedFeedRes.json()) as typeof feedOverview;
      const focusedAscSec = focusedFeed.librarySections.find((s) => s.slug === ascSlug);
      assert.ok(focusedAscSec);
      assert.deepEqual(
        focusedAscSec.videos.map((v) => v.id),
        detailAsc.library.videos.map((v) => v.id),
        'Focused /feed section videos must match /library/:slug 1:1'
      );
      assert.deepEqual(
        (focusedAscSec.foundationalVideos || []).map((v) => v.id),
        ['v-found-asc', 'v-found-h1'],
        'Decoupled Learn More must populate ascendant foundations + 1st house without birth-chart-basics'
      );
      assert.deepEqual(
        (detailAsc.library.foundationalVideos || []).map((v) => v.id),
        ['v-found-asc', 'v-found-h1'],
        '/library/:slug Learn More must match /feed Learn More 1:1'
      );
      assert.ok(
        !focusedFeed.topicCards.some(
          (tc) => tc.slug === 'vedic-ascendant-foundations' || tc.slug === 'vedic-house-1st'
        ),
        'Supporting foundation libraries must NEVER leak into topicCards'
      );
      assert.ok(
        !focusedFeed.feedVideos.some((v) => v.id === 'v-found-asc' || v.id === 'v-found-h1'),
        'Supporting foundation videos must NEVER leak into feedVideos'
      );

      // Public /api/public/knowledge/feed decoupled Learn More parity
      const pubFocusedRes = await fetch(
        `${baseUrl}/api/public/knowledge/feed?lens=my_chart&viewMode=library&topicSlug=${encodeURIComponent(
          ascSlug
        )}`
      );
      assert.equal(pubFocusedRes.status, 200);
      const pubFocused = (await pubFocusedRes.json()) as {
        live: boolean;
        librarySections: Array<{
          slug: string;
          videos: Array<{ id: string }>;
          foundationalVideos?: Array<{ id: string }>;
        }>;
        topicCards: Array<{ slug: string }>;
      };
      assert.equal(pubFocused.live, true);
      const pubAscSec = pubFocused.librarySections.find((s) => s.slug === ascSlug);
      assert.ok(pubAscSec);
      assert.deepEqual(
        (pubAscSec.foundationalVideos || []).map((v) => v.id),
        ['v-found-asc', 'v-found-h1'],
        'Public /feed must also populate decoupled Learn More'
      );
      assert.ok(
        !pubFocused.topicCards.some((tc) => tc.slug === 'vedic-ascendant-foundations'),
        'Public /feed must NOT leak foundation libraries into topicCards'
      );

      // C) 1st-lord synonym merging parity across /feed, /feed?activeTopicSlug=<alias>, and /library/<either>
      const overviewFirstLord = feedOverview.librarySections.find(
        (s) => s.slug === canonicalFirstLordSlug
      );
      assert.ok(overviewFirstLord, 'Feed must expose canonical 1st-lord library');
      assert.equal(overviewFirstLord.totalVideos, 4, 'Canonical + ascendant_lord sibling videos merge to 4');
      assert.ok(
        !feedOverview.librarySections.some((s) => s.slug === aliasFirstLordSlug),
        'Duplicate ascendant_lord sibling must not create a second section'
      );

      const aliasFocusedRes = await fetch(
        `${baseUrl}/api/knowledge/feed?profileId=p1&lens=my_chart&viewMode=library&topicSlug=${encodeURIComponent(
          aliasFirstLordSlug
        )}`,
        { headers: authHdr }
      );
      const aliasFocused = (await aliasFocusedRes.json()) as typeof feedOverview;
      assert.equal(aliasFocused.librarySections.length, 1);
      assert.equal(aliasFocused.librarySections[0].slug, canonicalFirstLordSlug);
      assert.equal(aliasFocused.librarySections[0].totalVideos, 4);

      const detailCanonRes = await fetch(
        `${baseUrl}/api/knowledge/library/${canonicalFirstLordSlug}?profileId=p1`,
        { headers: authHdr }
      );
      const detailAliasRes = await fetch(
        `${baseUrl}/api/knowledge/library/${aliasFirstLordSlug}?profileId=p1`,
        { headers: authHdr }
      );
      const detailCanon = (await detailCanonRes.json()) as typeof detailAsc;
      const detailAlias = (await detailAliasRes.json()) as typeof detailAsc;
      assert.equal(detailCanon.library.totalVideos, 4);
      assert.equal(detailAlias.library.totalVideos, 4);
      assert.deepEqual(
        detailCanon.library.videos.map((v) => v.id),
        detailAlias.library.videos.map((v) => v.id),
        'Querying either 1st-lord slug in /library/:slug must return identical merged videos'
      );
      assert.deepEqual(
        overviewFirstLord.videos.map((v) => v.id),
        detailCanon.library.videos.map((v) => v.id),
        '/feed By Library 1st-lord videos must match /library/:slug 1:1'
      );

      // D) Transits lens parity (no astrology collection leak, no Hinglish leak)
      const transitFeedRes = await fetch(
        `${baseUrl}/api/knowledge/feed?profileId=p1&lens=transits&viewMode=library`,
        { headers: authHdr }
      );
      const transitFeed = (await transitFeedRes.json()) as typeof feedOverview;
      assert.deepEqual(
        transitFeed.librarySections.map((s) => s.slug),
        ['vedic-gochar-principles'],
        'Transits lens must exclude astrology collection_scope leak in both RPC and Fallback'
      );
      assert.deepEqual(
        transitFeed.librarySections[0].videos.map((v) => v.id),
        ['v-transit-en'],
        'Transits lens must exclude Hinglish transit-channel videos in both RPC and Fallback'
      );

      // E) Cache invalidation + publicationMode switching parity
      await saveKnowledgeDiscoveryConfig('broad');
      setCachedRankedFeed(mockClient, 'test-ranked-key', {
        profileSummary: null,
        allFeedVideos: [],
      });
      assert.ok(
        getCachedRankedFeedSlice(mockClient, 'test-ranked-key', {
          page: 1,
          limit: 10,
          watchLaterSet: new Set(),
          favouriteSet: new Set(),
          watchedSet: new Set(),
        }),
        'Ranked cache must be warm before invalidation'
      );

      invalidateKnowledgeCatalogCache();
      assert.equal(
        getCachedRankedFeedSlice(mockClient, 'test-ranked-key', {
          page: 1,
          limit: 10,
          watchLaterSet: new Set(),
          favouriteSet: new Set(),
          watchedSet: new Set(),
        }),
        null,
        'invalidateKnowledgeCatalogCache must clear ranked feed slice cache too'
      );

      const feedBroadRes = await fetch(
        `${baseUrl}/api/knowledge/feed?profileId=p1&lens=my_chart&viewMode=library`,
        { headers: authHdr }
      );
      const feedBroad = (await feedBroadRes.json()) as typeof feedOverview;
      const broadAscSec = feedBroad.librarySections.find((s) => s.slug === ascSlug);
      assert.equal(broadAscSec?.totalVideos, 13, 'broad includes classified video');

      const detailBroadRes = await fetch(
        `${baseUrl}/api/knowledge/library/${ascSlug}?profileId=p1`,
        { headers: authHdr }
      );
      const detailBroad = (await detailBroadRes.json()) as typeof detailAsc;
      assert.equal(detailBroad.library.totalVideos, 13);

      // Direct service parity check for buildLibraryDetailResponse
      const directDetail = await buildLibraryDetailResponse({
        supabaseAdmin: mockClient,
        publicationMode: 'broad',
        slug: ascSlug,
        facts,
        profileSummary: null,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
      });
      assert.equal(directDetail?.library.totalVideos, 13);

      // Reset publication mode back to curated for second pass
      await saveKnowledgeDiscoveryConfig('curated');

      if (rpcEnabled) {
        assert.ok(mockClient.getRpcCount() > 0, 'RPC mode must exercise get_knowledge_chart_catalog');
      } else {
        assert.equal(mockClient.getRpcCount(), 0, 'Fallback mode must exercise multi-stage queries');
      }
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  }

  // F) Verify applyStructuredKnowledgeImport calls invalidateKnowledgeCatalogCache()
  invalidateKnowledgeCatalogCache();
  const bulkClient = createParityMockSupabase(store, false);
  setSupabaseAdminOverrideForTest(bulkClient);
  await loadChartTargetedCatalog(bulkClient, {
    publicationMode: 'curated',
    facts,
    lens: 'my_chart',
  });
  const warmHit = await loadChartTargetedCatalog(bulkClient, {
    publicationMode: 'curated',
    facts,
    lens: 'my_chart',
  });
  assert.equal(warmHit.cacheHit, true, 'Catalog cache must be warm prior to bulk import');

  await applyStructuredKnowledgeImport(
    [
      {
        youtube_url_or_id: 'ytbulknew11',
        library_slugs: [ascSlug],
        publication_status: 'approved',
        teaching_scope: 'direct',
      },
    ],
    { overwriteLocked: false }
  );

  const afterBulk = await loadChartTargetedCatalog(bulkClient, {
    publicationMode: 'curated',
    facts,
    lens: 'my_chart',
  });
  assert.equal(
    afterBulk.cacheHit,
    false,
    'applyStructuredKnowledgeImport must call invalidateKnowledgeCatalogCache()'
  );

  setSupabaseAdminOverrideForTest(null);
  console.log('[PASS] 3. /feed, By Library, and /library/:slug 1:1 Parity Matrix (RPC & Fallback)');
}

async function main() {
  testScopedFoundationSlugs();
  testFoundationalVideoPurity();
  await runHttpAppTests();
  console.log('ALL PHASE 2.3 CHECKS PASSED');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
