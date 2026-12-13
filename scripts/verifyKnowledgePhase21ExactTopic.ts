import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  KnowledgeLibraryRecord,
  KnowledgeMatchSpec,
} from '../lib/knowledgeTypes';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import {
  assembleDiscoveryView,
  doesVideoSatisfyChart,
  explainVideoSatisfyChart,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
  type ExtractedVedicChartFacts,
} from '../server/services/knowledgeProfileMatcher';
import { invalidateKnowledgeCatalogCache } from '../server/services/knowledgeCatalogService';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import knowledgeRouter from '../server/routes/knowledge';

function makeLib(
  slug: string,
  category: KnowledgeLibraryRecord['category'],
  matchSpec: KnowledgeMatchSpec,
  extra: Partial<KnowledgeLibraryRecord> = {}
): KnowledgeLibraryRecord {
  const now = '2026-12-12T00:00:00.000Z';
  return {
    id: `lib:${slug}`,
    slug,
    title: extra.title || slug,
    subtitle: extra.subtitle || `${slug} library`,
    category,
    tradition: 'vedic',
    collection_scope: 'placement',
    theme_group: '',
    cover_accent: '',
    life_areas: extra.life_areas || ['identity', 'career'],
    match_spec_json: matchSpec,
    aliases: extra.aliases || [],
    search_keywords: extra.search_keywords || [slug.replace(/-/g, ' ')],
    parent_slug: extra.parent_slug ?? null,
    sort_order: extra.sort_order ?? 100,
    is_system_generated: extra.is_system_generated ?? true,
    is_active: true,
    editorial_notes: '',
    created_at: now,
    updated_at: now,
  };
}

function makeClassifiedVideo(
  id: string,
  title: string,
  overrides: Partial<EligibleVideoRow> = {}
): EligibleVideoRow {
  const cls = classifyVideoDeterministic(
    { title, description_excerpt: '', tags_excerpt: [] },
    { defaultTradition: 'vedic' }
  );
  const now = '2026-12-12T00:00:00.000Z';
  return {
    id,
    youtube_video_id: `yt_${id}`,
    title,
    thumbnail_url: `https://i.ytimg.com/vi/yt_${id}/hqdefault.jpg`,
    duration_sec: 720,
    channel_id: `chan-${id}`,
    channel_title: `Channel ${id}`,
    published_at: now,
    language: 'en',
    publication_status: 'approved',
    classification_status: cls.classificationStatus,
    classification_evidence_json: cls.evidence as unknown as Record<string, unknown>,
    editorial_manual_lock: false,
    applicability_json: cls.applicability,
    content_channel: cls.contentChannel,
    transit_meta_json: cls.transitMeta,
    is_short: false,
    is_horoscope_or_ephemeral: false,
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

function makeLink(
  videoId: string,
  libraryId: string,
  opts: Partial<EligibleVideoLibraryLinkRow> = {}
): EligibleVideoLibraryLinkRow {
  return {
    video_id: videoId,
    library_id: libraryId,
    teaching_scope: opts.teaching_scope || 'direct',
    condition_json: opts.condition_json || {},
    assignment_source: opts.assignment_source || 'deterministic',
    is_locked_by_editor: Boolean(opts.is_locked_by_editor),
    editorial_rank: opts.editorial_rank ?? 10,
    is_recommended_start: Boolean(opts.is_recommended_start),
    timestamps_json: opts.timestamps_json || [],
  };
}

function buildTestFacts(overrides: Partial<ExtractedVedicChartFacts> = {}): ExtractedVedicChartFacts {
  const base = extractVedicChartFacts(null);
  return {
    ...base,
    ascendantSign: 'Scorpio',
    ascendantSignIndex: 7,
    ascendantLord: 'Mars',
    ascendantLordHouse: 6,
    planets: [
      { name: 'Sun', sign: 'Pisces', signIndex: 11, house: 12, degreeInSign: 10, nakshatra: 'Revati', pada: 1, dignity: 'Neutral', isRetrograde: false },
      { name: 'Moon', sign: 'Taurus', signIndex: 1, house: 8, degreeInSign: 15, nakshatra: 'Rohini', pada: 2, dignity: 'Exalted', isRetrograde: false },
      { name: 'Mars', sign: 'Aries', signIndex: 0, house: 6, degreeInSign: 5, nakshatra: 'Ashwini', pada: 2, dignity: 'Own', isRetrograde: false },
      { name: 'Mercury', sign: 'Pisces', signIndex: 11, house: 12, degreeInSign: 12, nakshatra: 'Revati', pada: 2, dignity: 'Debilitated', isRetrograde: false },
      { name: 'Jupiter', sign: 'Cancer', signIndex: 3, house: 9, degreeInSign: 8, nakshatra: 'Pushya', pada: 2, dignity: 'Exalted', isRetrograde: false },
      { name: 'Venus', sign: 'Libra', signIndex: 6, house: 12, degreeInSign: 18, nakshatra: 'Swati', pada: 4, dignity: 'Own', isRetrograde: false },
      { name: 'Saturn', sign: 'Scorpio', signIndex: 7, house: 1, degreeInSign: 11, nakshatra: 'Anuradha', pada: 3, dignity: 'Neutral', isRetrograde: false },
    ],
    houseLordPlacements: [
      { lordOfHouse: 1, lordPlanet: 'Mars', inHouse: 6 },
      { lordOfHouse: 4, lordPlanet: 'Saturn', inHouse: 5 },
      { lordOfHouse: 9, lordPlanet: 'Moon', inHouse: 8 },
    ],
    conjunctions: new Set(['Mercury|Sun', 'Sun|Venus', 'Mercury|Venus']),
    exaltedPlanets: new Set(['Moon', 'Jupiter']),
    ownSignPlanets: new Set(['Mars', 'Venus']),
    currentMahadasha: 'Jupiter',
    currentAntardasha: 'Saturn',
    d9Placements: [
      { planet: 'Venus', house: 5, sign: 'Libra', signIndex: 6 },
      { planet: 'Jupiter', house: 9, sign: 'Cancer', signIndex: 3 },
    ],
    ...overrides,
  };
}

interface MockStore {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

function createPhase21MockSupabase(store: MockStore) {
  let fullVideoScanCount = 0;

  class QueryBuilder {
    private filters: Array<(row: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private limitNum: number | null = null;
    private pendingUpdate: Record<string, unknown> | null = null;

    constructor(private table: keyof MockStore) {}

    select(_cols: string) {
      return this;
    }
    update(patch: Record<string, unknown>) {
      this.pendingUpdate = patch;
      return this;
    }
    insert(payload: Record<string, unknown> | Array<Record<string, unknown>>) {
      const list = Array.isArray(payload) ? payload : [payload];
      store[this.table].push(...list.map((r) => ({ ...r })));
      return this;
    }
    upsert(payload: Record<string, unknown> | Array<Record<string, unknown>>) {
      return this.insert(payload);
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

    private async exec() {
      const rows = store[this.table] || [];
      if (this.pendingUpdate) {
        const updated: Array<Record<string, unknown>> = [];
        for (const r of rows) {
          if (this.filters.every((fn) => fn(r))) {
            Object.assign(r, this.pendingUpdate);
            updated.push({ ...r });
          }
        }
        return {
          data: this.expectSingle !== 'none' ? updated[0] || null : updated,
          error: null,
        };
      }
      if (this.table === 'knowledge_videos' && this.filters.every((f) => !String(f).includes('set.has'))) {
        // Track unfiltered full table scans
        if (this.limitNum === null && this.expectSingle === 'none') {
          fullVideoScanCount += 1;
        }
      }
      let out = rows.filter((r) => this.filters.every((fn) => fn(r))).map((r) => ({ ...r }));
      if (this.orderBys.length > 0) {
        out.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            const cmp =
              typeof av === 'number' && typeof bv === 'number'
                ? av - bv
                : String(av ?? '').localeCompare(String(bv ?? ''));
            if (cmp !== 0) return ob.asc ? cmp : -cmp;
          }
          return 0;
        });
      }
      if (this.limitNum !== null) out = out.slice(0, this.limitNum);
      return {
        data:
          this.expectSingle === 'single' || this.expectSingle === 'maybe'
            ? out[0] || null
            : out,
        error: null,
      };
    }
  }

  const client = {
    auth: {
      async getUser(token: string) {
        if (token === 'seeker-token') {
          return { data: { user: { id: 'user-seeker', email: 'seeker@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        if (token === 'admin-token') {
          return { data: { user: { id: 'user-admin', email: 'admin@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Invalid token' } };
      },
    },
    rpc: async () => ({ data: null, error: { code: 'PGRST202', message: 'RPC unavailable in test mock' } }),
    from(table: string) {
      if (!(table in store)) {
        return {
          select() { return this; },
          update() { return this; },
          insert() { return this; },
          upsert() { return this; },
          eq() { return this; },
          in() { return this; },
          order() { return this; },
          limit() { return this; },
          single() { return Promise.resolve({ data: null, error: null }); },
          maybeSingle() { return Promise.resolve({ data: null, error: null }); },
          then(res: (v: { data: unknown[]; error: null }) => void) { return Promise.resolve({ data: [], error: null }).then(res); },
        };
      }
      return new QueryBuilder(table as keyof MockStore);
    },
  } as unknown as SupabaseClient;

  return { client, getFullVideoScanCount: () => fullVideoScanCount };
}

async function runTests() {
  console.log('[Verify] Starting Phase 2.1 Exact Topic Applicability & Feed vs Placement Signature Matching verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();
  invalidateKnowledgeCatalogCache();

  // =========================================================================
  // 0. STATIC WEB-PURITY & ZERO RUNTIME CLASSIFIER INVARIANTS
  // =========================================================================
  const matcherSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/services/knowledgeProfileMatcher.ts'),
    'utf8'
  );
  const catalogSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/services/knowledgeCatalogService.ts'),
    'utf8'
  );
  assert.ok(!/from\s+['"]node:/.test(matcherSrc), 'knowledgeProfileMatcher.ts must have 0 node:* imports');
  assert.ok(!/from\s+['"]node:/.test(catalogSrc), 'knowledgeCatalogService.ts must have 0 node:* imports');
  assert.ok(
    !/knowledgeClassifier/.test(matcherSrc),
    'knowledgeProfileMatcher.ts must NEVER import knowledgeClassifier / call classifyVideoDeterministic() at runtime'
  );
  assert.ok(
    matcherSrc.includes('TEMPORARY, BOUNDED LEGACY RUNTIME SAFEGUARD'),
    'Bounded legacy safeguard must document cost, limitations, and retirement condition'
  );

  const facts = buildTestFacts();
  const wrongChartFacts = buildTestFacts({
    ascendantSign: 'Aries',
    ascendantSignIndex: 0,
    ascendantLord: 'Mars',
    planets: [
      { name: 'Sun', sign: 'Leo', signIndex: 4, house: 5, degreeInSign: 10, nakshatra: 'Magha', pada: 1, dignity: 'Own', isRetrograde: false },
      { name: 'Moon', sign: 'Cancer', signIndex: 3, house: 4, degreeInSign: 12, nakshatra: 'Pushya', pada: 3, dignity: 'Own', isRetrograde: false },
      { name: 'Mars', sign: 'Leo', signIndex: 4, house: 5, degreeInSign: 8, nakshatra: 'Magha', pada: 2, dignity: 'Friendly', isRetrograde: false },
      { name: 'Mercury', sign: 'Virgo', signIndex: 5, house: 6, degreeInSign: 12, nakshatra: 'Hasta', pada: 1, dignity: 'Exalted', isRetrograde: false },
      { name: 'Jupiter', sign: 'Sagittarius', signIndex: 8, house: 9, degreeInSign: 14, nakshatra: 'Purva Ashadha', pada: 1, dignity: 'Own', isRetrograde: false },
      { name: 'Venus', sign: 'Taurus', signIndex: 1, house: 2, degreeInSign: 16, nakshatra: 'Rohini', pada: 2, dignity: 'Own', isRetrograde: false },
      { name: 'Saturn', sign: 'Capricorn', signIndex: 9, house: 10, degreeInSign: 20, nakshatra: 'Shravana', pada: 4, dignity: 'Own', isRetrograde: false },
    ],
    houseLordPlacements: [{ lordOfHouse: 4, lordPlanet: 'Moon', inHouse: 4 }],
    conjunctions: new Set(['Mars|Sun']),
    exaltedPlanets: new Set(['Mercury']),
    currentMahadasha: 'Saturn',
    currentAntardasha: 'Mercury',
    d9Placements: [{ planet: 'Venus', house: 2, sign: 'Taurus', signIndex: 1 }],
  });

  // =========================================================================
  // 1. EXACT TOPIC MATRIX (REQUIREMENT A + REQUIREMENT B)
  // =========================================================================

  // 1A. Sun + Venus vs Sun + Venus + Mercury & Sun + Venus in 12th & Sun + Venus for Scorpio Ascendant
  const libSunVenus = makeLib('vedic-conjunction-sun-venus', 'planetary_relationship', {
    kind: 'conjunction',
    planet: 'Sun',
    secondaryPlanet: 'Venus',
    planets: ['Sun', 'Venus'],
  });
  const vSunVenus = makeClassifiedVideo('v-sv', 'Sun and Venus Conjunction in Vedic Astrology');
  const vSunVenusMerc = makeClassifiedVideo('v-svm', 'Sun, Venus and Mercury Conjunction in Vedic Astrology');
  const vSunVenus12 = makeClassifiedVideo('v-sv12', 'Sun and Venus Conjunction in 12th House');
  const vSunVenusSco = makeClassifiedVideo('v-sv-sco', 'Sun and Venus Conjunction for Scorpio Ascendant');

  assert.equal(doesVideoSatisfyChart(vSunVenus, facts, null, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vSunVenusMerc, facts, null, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vSunVenus12, facts, { customCondition: 'House 12' }, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vSunVenusSco, facts, { ascendantSign: 'Scorpio' }, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'specialized_conditional', 'exact_topic'), false);

  // Under feed_discovery (All Feed), all 4 satisfy Requirement A on Scorpio chart, and 0 satisfy wrongChartFacts!
  for (const vid of [vSunVenus, vSunVenusMerc, vSunVenus12, vSunVenusSco]) {
    assert.equal(doesVideoSatisfyChart(vid, facts, null, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);
    assert.equal(doesVideoSatisfyChart(vid, wrongChartFacts, null, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), false);
  }

  // 1B. Moon in Taurus vs Moon in Taurus in 8th House & Moon in Rohini
  const libMoonTaurus = makeLib('vedic-moon-in-taurus', 'planet_sign', {
    kind: 'planet_sign',
    planet: 'Moon',
    sign: 'Taurus',
  });
  const vMoonTaurus = makeClassifiedVideo('v-mt', 'Moon in Taurus Vedic Astrology');
  const vMoonTaurus8 = makeClassifiedVideo('v-mt8', 'Moon in Taurus in 8th House');
  const vMoonRohini = makeClassifiedVideo('v-mr', 'Moon in Rohini Nakshatra');

  assert.equal(doesVideoSatisfyChart(vMoonTaurus, facts, null, libMoonTaurus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vMoonTaurus8, facts, null, libMoonTaurus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vMoonRohini, facts, null, libMoonTaurus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vMoonTaurus8, facts, null, libMoonTaurus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);
  assert.equal(doesVideoSatisfyChart(vMoonRohini, facts, null, libMoonTaurus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);

  // 1C. Saturn in 1st & Scorpio Ascendant vs Saturn in 1st for Scorpio Ascendant + NO blind rejection of specialized_conditional
  const libSat1 = makeLib('vedic-saturn-in-1st-house', 'planet_house', {
    kind: 'planet_house',
    planet: 'Saturn',
    house: 1,
  });
  const libScoAsc = makeLib('vedic-ascendant-scorpio', 'foundations', {
    kind: 'ascendant',
    ascendantSign: 'Scorpio',
    sign: 'Scorpio',
  });
  const libSat1ScoCond = makeLib('vedic-scorpio-saturn-1st', 'ascendant_conditional', {
    kind: 'ascendant_conditional',
    ascendantSign: 'Scorpio',
    planet: 'Saturn',
    house: 1,
  }, { is_system_generated: false });

  const vSat1 = makeClassifiedVideo('v-s1', 'Saturn in 1st House Vedic Astrology');
  const vScoAsc = makeClassifiedVideo('v-sco', 'Scorpio Ascendant Personality & Life Path');
  const vSat1Sco = makeClassifiedVideo('v-s1-sco', 'Saturn in 1st House for Scorpio Ascendant');

  assert.equal(doesVideoSatisfyChart(vSat1, facts, null, libSat1.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vScoAsc, facts, null, libScoAsc.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vSat1Sco, facts, { ascendantSign: 'Scorpio' }, libSat1.match_spec_json, 'my_chart', 'placement', 'deterministic', 'specialized_conditional', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vSat1Sco, facts, { ascendantSign: 'Scorpio' }, libScoAsc.match_spec_json, 'my_chart', 'placement', 'deterministic', 'specialized_conditional', 'exact_topic'), false);
  // Dedicated specialized library WITH teaching_scope === 'specialized_conditional' MUST PASS exact_topic!
  assert.equal(
    doesVideoSatisfyChart(
      vSat1Sco,
      facts,
      { ascendantSign: 'Scorpio' },
      libSat1ScoCond.match_spec_json,
      'my_chart',
      'placement',
      'manual',
      'specialized_conditional',
      'exact_topic'
    ),
    true,
    'Dedicated ascendant_conditional library MUST accept matching specialized_conditional video under exact_topic'
  );
  // And in feed_discovery on Scorpio chart, vSat1Sco passes!
  assert.equal(doesVideoSatisfyChart(vSat1Sco, facts, { ascendantSign: 'Scorpio' }, libSat1.match_spec_json, 'my_chart', 'placement', 'deterministic', 'specialized_conditional', 'feed_discovery'), true);

  // 1D. 4th Lord in 5th vs 4th Lord in 5th in Capricorn & Saturn as 4th Lord in 5th
  const lib4L5H = makeLib('vedic-4th-lord-in-5th-house', 'house_lordship', {
    kind: 'house_lordship',
    lordOfHouse: 4,
    inHouse: 5,
  });
  const v4L5H = makeClassifiedVideo('v-4l5', '4th Lord in 5th House Vedic Astrology');
  const v4L5HCap = makeClassifiedVideo('v-4l5-cap', '4th Lord in 5th House in Capricorn', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'house_lordship', lordOfHouse: 4, inHouse: 5, sign: 'Capricorn' }],
    },
  });
  const vSat4L5H = makeClassifiedVideo('v-sat-4l5', 'Saturn as 4th Lord in 5th House', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'house_lordship', lordOfHouse: 4, inHouse: 5, planet: 'Saturn' }],
    },
  });
  assert.equal(doesVideoSatisfyChart(v4L5H, facts, null, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(v4L5HCap, facts, { customCondition: 'In Capricorn' }, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vSat4L5H, facts, null, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);

  // Feed-discovery sign & planet enforcement on house_lordship / ascendant_lord / divisional_lordship
  assert.equal(
    doesVideoSatisfyChart(v4L5HCap, facts, null, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'),
    false,
    '4th Lord in 5th in Capricorn must NOT match chart where 4th Lord sits in 5th in Scorpio'
  );
  const factsCap4L = buildTestFacts({
    houseLordPlacements: [
      { lordOfHouse: 1, lordPlanet: 'Mars', inHouse: 6, inSign: 'Aries' },
      { lordOfHouse: 4, lordPlanet: 'Saturn', inHouse: 5, inSign: 'Capricorn' },
    ],
  });
  assert.equal(
    doesVideoSatisfyChart(v4L5HCap, factsCap4L, null, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'),
    true,
    '4th Lord in 5th in Capricorn MUST match chart where 4th Lord sits in 5th in Capricorn'
  );
  const vJup4L5H = makeClassifiedVideo('v-jup-4l5', 'Jupiter as 4th Lord in 5th House', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'house_lordship', lordOfHouse: 4, inHouse: 5, planet: 'Jupiter' }],
    },
  });
  assert.equal(
    doesVideoSatisfyChart(vSat4L5H, factsCap4L, null, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'),
    true,
    'Saturn as 4th Lord in 5th MUST match chart where 4th Lord is Saturn in 5th'
  );
  assert.equal(
    doesVideoSatisfyChart(vJup4L5H, factsCap4L, null, lib4L5H.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'),
    false,
    'Jupiter as 4th Lord in 5th must NOT match chart where 4th Lord is Saturn in 5th'
  );
  const vAscLordAries = makeClassifiedVideo('v-asc-lord-aries', 'Ascendant Lord in 6th House in Aries', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'ascendant_lord', inHouse: 6, sign: 'Aries', planet: 'Mars' }],
    },
  });
  const vAscLordTaurus = makeClassifiedVideo('v-asc-lord-taurus', 'Ascendant Lord in 6th House in Taurus', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'ascendant_lord', inHouse: 6, sign: 'Taurus' }],
    },
  });
  assert.equal(doesVideoSatisfyChart(vAscLordAries, facts, null, null, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);
  assert.equal(doesVideoSatisfyChart(vAscLordTaurus, facts, null, null, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), false);

  const factsD9Lord = buildTestFacts({
    d9HouseLordships: [{ lordOfHouse: 1, lordPlanet: 'Venus', inHouse: 5, inSign: 'Aquarius' }],
  });
  const vD9LordAq = makeClassifiedVideo('v-d9-1l5-aq', 'D9 1st Lord in 5th House in Aquarius', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D9',
      requiredClauses: [{ kind: 'divisional_lordship', divisionalChart: 'D9', lordOfHouse: 1, inHouse: 5, sign: 'Aquarius', planet: 'Venus' }],
    },
  });
  const vD9LordPisces = makeClassifiedVideo('v-d9-1l5-pi', 'D9 1st Lord in 5th House in Pisces', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D9',
      requiredClauses: [{ kind: 'divisional_lordship', divisionalChart: 'D9', lordOfHouse: 1, inHouse: 5, sign: 'Pisces' }],
    },
  });
  assert.equal(doesVideoSatisfyChart(vD9LordAq, factsD9Lord, null, null, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);
  assert.equal(doesVideoSatisfyChart(vD9LordPisces, factsD9Lord, null, null, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), false);

  const extractedFromRaw = extractVedicChartFacts({
    planets: [
      { name: 'Ascendant', sign: 'Scorpio', signIndex: 7, house: 1, degree: 10, nakshatra: 'Anuradha', pada: 3, dignity: 'Neutral', isRetrograde: false },
      { name: 'Saturn', sign: 'Pisces', signIndex: 11, house: 5, degree: 12, nakshatra: 'Uttara Bhadrapada', pada: 3, dignity: 'Neutral', isRetrograde: false },
    ],
  } as any);
  const extracted4L = extractedFromRaw.houseLordPlacements.find((l) => l.lordOfHouse === 4);
  assert.equal(extracted4L?.inSign, 'Pisces', 'extractVedicChartFacts must populate inSign on houseLordPlacements');

  // 1E. Venus in Libra in D9 vs Venus in Libra in D1 (strict chart isolation)
  const libVenusLibraD1 = makeLib('vedic-venus-in-libra', 'planet_sign', {
    kind: 'planet_sign',
    planet: 'Venus',
    sign: 'Libra',
  });
  const libVenusLibraD9 = makeLib('vedic-d9-venus-in-libra', 'divisional', {
    kind: 'divisional_placement',
    divisionalChart: 'D9',
    planet: 'Venus',
    sign: 'Libra',
  });
  const vVenusD1 = makeClassifiedVideo('v-ven-d1', 'Venus in Libra in D1 Chart');
  const vVenusD9 = makeClassifiedVideo('v-ven-d9', 'Venus in Libra in D9 Navamsa');

  assert.equal(doesVideoSatisfyChart(vVenusD1, facts, null, libVenusLibraD1.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vVenusD1, facts, null, libVenusLibraD9.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vVenusD9, facts, null, libVenusLibraD9.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vVenusD9, facts, null, libVenusLibraD1.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);

  // 1F. Jupiter Mahadasha vs Jupiter MD Saturn AD
  const libJupMd = makeLib('vedic-mahadasha-jupiter', 'dasha_timing', {
    kind: 'mahadasha',
    dashaPlanet: 'Jupiter',
  });
  const libJupSatAd = makeLib('vedic-dasha-jupiter-md-saturn-ad', 'dasha_timing', {
    kind: 'mahadasha_antardasha',
    dashaPlanet: 'Jupiter',
    antardashaPlanet: 'Saturn',
  });
  const vJupMd = makeClassifiedVideo('v-jup-md', 'Jupiter Mahadasha Effects & Results');
  const vJupSatAd = makeClassifiedVideo('v-jup-sat-ad', 'Jupiter Mahadasha Saturn Antardasha');
  assert.equal(doesVideoSatisfyChart(vJupMd, facts, null, libJupMd.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vJupSatAd, facts, null, libJupMd.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vJupSatAd, facts, null, libJupSatAd.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vJupSatAd, facts, null, libJupMd.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);

  // 1G. Ashwini Nakshatra vs Mars in Ashwini & Ashwini Pada 2
  const libAshwini = makeLib('vedic-nakshatra-ashwini', 'nakshatra', {
    kind: 'nakshatra',
    nakshatra: 'Ashwini',
  });
  const libMarsAshwini = makeLib('vedic-mars-in-nakshatra-ashwini', 'planet_nakshatra', {
    kind: 'planet_nakshatra',
    planet: 'Mars',
    nakshatra: 'Ashwini',
  });
  const vAshwini = makeClassifiedVideo('v-ash', 'Ashwini Nakshatra Traits & Symbolism');
  const vMarsAshwini = makeClassifiedVideo('v-mars-ash', 'Mars in Ashwini Nakshatra');
  const vAshwiniP2 = makeClassifiedVideo('v-ash-p2', 'Ashwini Nakshatra Pada 2');
  assert.equal(doesVideoSatisfyChart(vAshwini, facts, null, libAshwini.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vMarsAshwini, facts, null, libAshwini.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vAshwiniP2, facts, null, libAshwini.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vMarsAshwini, facts, null, libMarsAshwini.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);

  // 1H. Exalted Jupiter vs Exalted Jupiter in 9th House
  const libExaltJup = makeLib('vedic-condition-exalted-jupiter', 'planetary_condition', {
    kind: 'condition',
    condition: 'exalted',
    planet: 'Jupiter',
  });
  const libJup9 = makeLib('vedic-jupiter-in-9th-house', 'planet_house', {
    kind: 'planet_house',
    planet: 'Jupiter',
    house: 9,
  });
  const vExaltJup = makeClassifiedVideo('v-exj', 'Exalted Jupiter in Vedic Astrology');
  const vExaltJup9 = makeClassifiedVideo('v-exj9', 'Exalted Jupiter in 9th House');
  assert.equal(doesVideoSatisfyChart(vExaltJup, facts, null, libExaltJup.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), true);
  assert.equal(doesVideoSatisfyChart(vExaltJup9, facts, null, libExaltJup.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vExaltJup9, facts, null, libJup9.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vExaltJup9, facts, null, libExaltJup.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);

  // 1I. General Educational / Foundational vs Specific Placement Library
  const vGenEdu = makeClassifiedVideo('v-gen', 'How Planets Work in Birth Charts', {
    content_channel: 'foundational',
    applicability_json: { version: 1, mode: 'general_educational', chartScope: 'general', requiredClauses: [] },
  });
  assert.equal(doesVideoSatisfyChart(vGenEdu, facts, null, libJup9.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vGenEdu, facts, null, { kind: 'house', house: 9 }, 'foundational_context', 'placement', 'deterministic', 'direct', 'exact_topic'), true);

  // 1J. any_of alternative restriction check
  const vJup5Or9 = makeClassifiedVideo('v-jup-5-or-9', 'Jupiter in 5th or 9th House');
  assert.equal(doesVideoSatisfyChart(vJup5Or9, facts, null, libJup9.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(vJup5Or9, facts, null, libJup9.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'), true);

  // 1K. Bounded Legacy Safeguard (applicability_json: null & 1-clause uncaptured compound title)
  const makeLegacy = (id: string, title: string): EligibleVideoRow => ({
    ...vSunVenus,
    id,
    youtube_video_id: id,
    title,
    applicability_json: null,
    content_channel: 'personal_chart',
  });
  assert.equal(doesVideoSatisfyChart(makeLegacy('l1', 'Sun, Venus and Mercury Conjunction'), facts, null, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(makeLegacy('l2', 'Moon in Taurus in 8th House'), facts, null, libMoonTaurus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(makeLegacy('l3', 'Jupiter Mahadasha Saturn Antardasha'), facts, null, libJupMd.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  assert.equal(doesVideoSatisfyChart(makeLegacy('l4', 'Saturn in 1st House for Scorpio Ascendant'), facts, null, libSat1.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);
  const libSat5 = makeLib('vedic-saturn-in-5th-house', 'planet_house', { kind: 'planet_house', planet: 'Saturn', house: 5 });
  const factsSat5 = buildTestFacts({
    planets: [{ name: 'Saturn', sign: 'Pisces', signIndex: 11, house: 5, degreeInSign: 10, nakshatra: 'Revati', pada: 1, dignity: 'Neutral', isRetrograde: false }],
  });
  assert.equal(
    doesVideoSatisfyChart(makeLegacy('l5', 'Saturn in 5th House Overview'), factsSat5, null, libSat5.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'),
    true,
    'Bounded legacy safeguard must NOT false-positive on matching house in title'
  );
  // Single-clause predicate with uncaptured extra house in title
  const singleClauseUncaptured = makeClassifiedVideo('l6', 'Sun and Venus Conjunction in 12th House', {
    applicability_json: {
      version: 1,
      mode: 'exact_all',
      chartScope: 'D1',
      requiredClauses: [{ kind: 'conjunction', planets: ['Sun', 'Venus'] }],
    },
  });
  assert.equal(doesVideoSatisfyChart(singleClauseUncaptured, facts, null, libSunVenus.match_spec_json, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'), false);

  console.log('✅ All Requirement B exact-topic & bounded legacy safeguard matrix cases passed');

  // =========================================================================
  // 2. ASSEMBLE DISCOVERY VIEW + END-TO-END HTTP ROUTERS (/feed, /library/:slug, /video/:videoId)
  // =========================================================================
  const allLibs = [
    libSunVenus,
    libSat1,
    libScoAsc,
    libSat1ScoCond,
    libExaltJup,
    libJup9,
  ];
  const allVideos = [vSunVenus, vSunVenusMerc, vSunVenus12, vSat1, vScoAsc, vSat1Sco, vExaltJup, vExaltJup9];
  const videosById = new Map(allVideos.map((v) => [v.id, v]));
  const links: EligibleVideoLibraryLinkRow[] = [
    makeLink(vSunVenus.id, libSunVenus.id),
    makeLink(vSunVenusMerc.id, libSunVenus.id), // extra planet
    makeLink(vSunVenus12.id, libSunVenus.id, { condition_json: { customCondition: 'House 12' } }), // extra house
    makeLink(vSat1.id, libSat1.id),
    makeLink(vScoAsc.id, libScoAsc.id),
    makeLink(vSat1Sco.id, libSat1.id, { teaching_scope: 'specialized_conditional', condition_json: { ascendantSign: 'Scorpio' } }),
    makeLink(vSat1Sco.id, libScoAsc.id, { teaching_scope: 'specialized_conditional', condition_json: { ascendantSign: 'Scorpio' } }),
    makeLink(vSat1Sco.id, libSat1ScoCond.id, { teaching_scope: 'specialized_conditional', condition_json: { ascendantSign: 'Scorpio' }, assignment_source: 'manual' }),
    makeLink(vExaltJup.id, libExaltJup.id),
    makeLink(vExaltJup9.id, libExaltJup.id),
    makeLink(vExaltJup9.id, libJup9.id),
  ];
  const linksByLibraryId = new Map<string, EligibleVideoLibraryLinkRow[]>();
  for (const lnk of links) {
    const arr = linksByLibraryId.get(lnk.library_id) || [];
    arr.push(lnk);
    linksByLibraryId.set(lnk.library_id, arr);
  }

  const matchedLibs = matchLibrariesToChartFacts(allLibs, facts, 'vedic');

  // Direct assembleDiscoveryView test (both feedOnly: false and feedOnly: true)
  for (const feedOnly of [false, true]) {
    const view = assembleDiscoveryView({
      matchedLibraries: matchedLibs,
      allActiveLibraries: allLibs,
      videosById,
      linksByLibraryId,
      facts,
      watchLaterSet: new Set(),
      favouriteSet: new Set(),
      watchedSet: new Set(),
      lens: 'my_chart',
      activeCategory: 'all',
      activeTopicSlug: null,
      searchQuery: '',
      seed: 'p21-seed',
      feedOnly,
      includeAllMatched: true,
    });
    const feedIds = new Set(view.feedVideos.map((v) => v.id));
    assert.ok(feedIds.has(vSunVenusMerc.id), `All Feed (feedOnly=${feedOnly}) must include specialised Sun+Venus+Mercury`);
    assert.ok(feedIds.has(vSunVenus12.id), `All Feed (feedOnly=${feedOnly}) must include specialised Sun+Venus in 12th`);
    assert.ok(feedIds.has(vExaltJup9.id), `All Feed (feedOnly=${feedOnly}) must include Exalted Jupiter in 9th`);
    assert.ok(feedIds.has(vSat1Sco.id), `All Feed (feedOnly=${feedOnly}) must include Saturn in 1st for Scorpio`);

    if (!feedOnly) {
      const svSection = view.librarySections.find((s) => s.slug === 'vedic-conjunction-sun-venus');
      assert.ok(svSection);
      assert.deepEqual(svSection.videos.map((v) => v.id), [vSunVenus.id]);

      const sat1Section = view.librarySections.find((s) => s.slug === 'vedic-saturn-in-1st-house');
      assert.ok(sat1Section);
      assert.deepEqual(sat1Section.videos.map((v) => v.id), [vSat1.id]);

      const scoSection = view.librarySections.find((s) => s.slug === 'vedic-ascendant-scorpio');
      assert.ok(scoSection);
      assert.deepEqual(scoSection.videos.map((v) => v.id), [vScoAsc.id]);

      const condSection = view.librarySections.find((s) => s.slug === 'vedic-scorpio-saturn-1st');
      assert.ok(condSection, 'Dedicated ascendant_conditional library MUST appear');
      assert.deepEqual(condSection.videos.map((v) => v.id), [vSat1Sco.id]);

      const svTopicCard = view.topicCards.find((c) => c.slug === 'vedic-conjunction-sun-venus');
      assert.equal(svTopicCard?.videoCount, 1);
      const svTopicChip = view.topics.find((t) => t.slug === 'vedic-conjunction-sun-venus');
      assert.equal(svTopicChip?.videoCount, 1);
    }
  }

  // Topic-filtered view (activeTopicSlug = 'vedic-conjunction-sun-venus') must stay strict exact_topic
  const topicView = assembleDiscoveryView({
    matchedLibraries: matchedLibs,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId,
    facts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: 'vedic-conjunction-sun-venus',
    searchQuery: '',
    seed: 'p21-seed',
    includeAllMatched: true,
  });
  assert.deepEqual(topicView.feedVideos.map((v) => v.id), [vSunVenus.id]);

  // End-to-End Express Routers with Scorpio Lagna + Saturn H1 + Exalted Jupiter H9 + Sun/Venus/Merc H12 chart
  const mockChartJson = {
    vargas: {
      D1: { ascendantSignIndex: 7, placements: [] },
      D9: {
        ascendantSignIndex: 3,
        placements: facts.d9Placements.map((d) => ({
          name: d.planet,
          house: d.house,
          sign: d.sign,
          signIndex: d.signIndex,
        })),
      },
    },
    planets: [
      {
        name: 'Ascendant',
        sign: 'Scorpio',
        signIndex: 7,
        house: 1,
        degreeInSign: 12,
        nakshatra: 'Anuradha',
        pada: 3,
      },
      ...facts.planets.map((p) => ({
        name: p.name,
        sign: p.sign,
        signIndex: p.signIndex,
        house: p.house,
        degreeInSign: p.degreeInSign ?? 10,
        nakshatra: p.nakshatra,
        pada: p.pada,
        dignity: p.dignity,
        isRetrograde: p.isRetrograde,
      })),
    ],
    vimshottari: {
      currentStack: {
        mahadasha: 'Jupiter',
        antardasha: 'Saturn',
      },
    },
  };

  // NOTE: Exclude libSat1ScoCond in the HTTP test to prove Requirement A vs Requirement B separation
  // even when ONLY exact libraries (libSat1 + libScoAsc) are linked to vSat1Sco!
  const httpLibs = [libSunVenus, libSat1, libScoAsc, libExaltJup, libJup9];
  const httpLinks = links.filter((l) => l.library_id !== libSat1ScoCond.id);

  const store: MockStore = {
    users: [
      { id: 'user-seeker', email: 'seeker@cosmiccouncil.pro', is_admin: false, preferred_video_language: 'en' },
      { id: 'user-admin', email: 'admin@cosmiccouncil.pro', is_admin: true, preferred_video_language: 'en' },
    ],
    profiles: [
      { id: 'prof-seeker', user_id: 'user-seeker', name: 'Scorpio Chart', short_name: 'Sco', is_default: true, is_activated: true, chart_json: mockChartJson },
      { id: 'prof-admin', user_id: 'user-admin', name: 'Admin Chart', short_name: 'Adm', is_default: true, is_activated: true, chart_json: mockChartJson },
    ],
    platform_settings: [{ key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' } }],
    knowledge_libraries: httpLibs as unknown as Array<Record<string, unknown>>,
    knowledge_videos: allVideos.map((v) => ({ ...v, embeddable: true, yt_availability: 'ok' })),
    knowledge_video_libraries: httpLinks as unknown as Array<Record<string, unknown>>,
    knowledge_user_collections: [],
  };

  const mockEnv = createPhase21MockSupabase(store);
  setSupabaseAdminOverrideForTest(mockEnv.client);

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/knowledge', knowledgeRouter);
    const agent = request(app);

    const [feedRes, feedPageOnlyRes, libSvRes] = await Promise.all([
      agent.get('/api/knowledge/feed?lens=my_chart&profileId=prof-seeker&includeAllMatched=true').set('Authorization', 'Bearer seeker-token'),
      agent.get('/api/knowledge/feed?lens=my_chart&profileId=prof-seeker&feedOnly=1&includeAllMatched=true').set('Authorization', 'Bearer seeker-token'),
      agent.get('/api/knowledge/library/vedic-conjunction-sun-venus?profileId=prof-seeker').set('Authorization', 'Bearer seeker-token'),
    ]);

    assert.equal(feedRes.status, 200);
    assert.equal(feedPageOnlyRes.status, 200);
    assert.equal(libSvRes.status, 200);
    assert.equal(mockEnv.getFullVideoScanCount(), 0, 'Must perform ZERO full-catalog scans');

    const httpFeedIds = new Set((feedRes.body.feedVideos as Array<{ id: string }>).map((v) => v.id));
    assert.ok(httpFeedIds.has(vSunVenusMerc.id));
    assert.ok(httpFeedIds.has(vSunVenus12.id));
    assert.ok(httpFeedIds.has(vSat1Sco.id));
    assert.equal(feedRes.body.totalFeedVideos, feedPageOnlyRes.body.totalFeedVideos, 'feedOnly=1 must match page 1 totalFeedVideos');

    const feedSvSection = (feedRes.body.librarySections as Array<{ slug: string; videos: Array<{ id: string }>; totalVideos: number }>).find(
      (s) => s.slug === 'vedic-conjunction-sun-venus'
    );
    assert.equal(feedSvSection?.totalVideos, 1);
    assert.deepEqual(libSvRes.body.library.videos.map((v: { id: string }) => v.id), [vSunVenus.id]);
    assert.equal(libSvRes.body.library.totalVideos, feedSvSection?.totalVideos, '/library/:slug must match librarySections count');

    // Watch inspection on vSat1Sco: seeker gets chartApplicationFacts without adminInspection;
    // admin gets truthful Requirement A vs Requirement B breakdown!
    const seekerWatch = await agent
      .get(`/api/knowledge/video/${vSat1Sco.youtube_video_id}?profileId=prof-seeker`)
      .set('Authorization', 'Bearer seeker-token');
    assert.equal(seekerWatch.status, 200);
    assert.equal(seekerWatch.body.adminInspection, undefined);
    assert.ok(seekerWatch.body.chartApplicationFacts.length > 0, 'Specialised All Feed video must retain chartApplicationFacts when Requirement A holds');

    const adminWatch = await agent
      .get(`/api/knowledge/video/${vSat1Sco.youtube_video_id}?profileId=prof-admin`)
      .set('Authorization', 'Bearer admin-token');
    assert.equal(adminWatch.status, 200);
    assert.ok(adminWatch.body.adminInspection);
    assert.equal(adminWatch.body.adminInspection.chartEvaluation.matchesActiveChart, true);
    assert.match(adminWatch.body.adminInspection.chartEvaluation.reason, /Requirement A/i);
    assert.match(adminWatch.body.adminInspection.chartEvaluation.reason, /Requirement B/i);
    assert.equal(adminWatch.body.adminInspection.chartEvaluation.libraryEvaluations.length, 2);
    assert.ok(
      adminWatch.body.adminInspection.chartEvaluation.libraryEvaluations.every((e: { satisfied: boolean }) => e.satisfied === false),
      'Both vedic-saturn-in-1st-house and vedic-ascendant-scorpio must report satisfied: false under exact_topic'
    );
  } finally {
    setSupabaseAdminOverrideForTest(null);
    invalidateKnowledgeCatalogCache();
    invalidateAllPlatformCaches();
  }

  console.log('🎉 ALL PHASE 2.1 EXACT TOPIC & FEED SIGNATURE VERIFICATION CHECKS PASSED!');
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
