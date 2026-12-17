/**
 * End-to-End Verification & Benchmark Suite for Strict Knowledge Applicability,
 * Channel Isolation, Admin Diagnostics, Editorial Locks, Preview Parity, and <50ms Retrieval.
 *
 * Zero live Supabase calls, zero YouTube API calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgeStrictApplicability.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import type { CompiledChartData } from '../server/services/chartCompiler';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  assembleDiscoveryView,
  buildAboutMePillars,
  doesVideoSatisfyChart,
  evaluateClauseAgainstChart,
  explainVideoSatisfyChart,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  VEDIC_BROWSE_CATEGORIES,
} from '../server/services/knowledgeProfileMatcher';
import {
  invalidateKnowledgeCatalogCache,
  loadChartTargetedCatalog,
} from '../server/services/knowledgeCatalogService';
import knowledgeRouter from '../server/routes/knowledge';
import publicKnowledgeRouter from '../server/routes/publicKnowledge';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import { buildExploreFurtherLinks, isDoshaLibraryOrSlug } from '../lib/knowledgeTypes';
import { TOPIC_GROUP_ORDER } from '../components/app/discover/discoverTypes';
import {
  PREVIEW_DISCOVER_LIBRARIES,
  PREVIEW_DISCOVER_VIDEOS,
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverLibraryDetail,
  buildPreviewDiscoverWatch,
} from '../components/app/previewFixtures';

function buildScorpioReferenceChart(): CompiledChartData {
  // Scorpio Ascendant (idx 7):
  // - Sun + Venus in Virgo (House 11), Mars in Aries (House 6),
  // - Moon in Cancer 28.5° (Gandanta, House 9, Ashlesha P4)
  // - Mercury in Leo (House 10), Jupiter in Aquarius (House 4),
  // - Saturn in Capricorn (House 3, Vargottama), Rahu in Gemini (H8), Ketu in Sagittarius (H2)
  // - D9 Navamsa: Taurus Ascendant, Venus in D9 H1, Moon+Mars in D9 H4 Leo, Saturn in D9 H9 Capricorn
  // - Jaimini AK = Moon, AmK = Saturn, DK = Sun
  return {
    meta: {
      name: 'Scorpio Reference',
      birthDate: '1991-09-25',
      birthTime: '11:20:00',
      location: {
        city: 'Jaipur',
        state: 'Rajasthan',
        country: 'India',
        latitude: 26.9124,
        longitude: 75.7873,
        timezoneOffset: 5.5,
      },
      ayanamsha: 'Lahiri',
      generatedAt: '2026-12-01T00:00:00.000Z',
    },
    planets: [
      { name: 'Ascendant', longitude: 224.2, sign: 'Scorpio', signIndex: 7, degreeInSign: 14.2, house: 1, nakshatra: 'Anuradha', pada: 4, isRetrograde: false },
      { name: 'Sun', longitude: 158.4, sign: 'Virgo', signIndex: 5, degreeInSign: 8.4, house: 11, nakshatra: 'Uttara Phalguni', pada: 4, isRetrograde: false },
      { name: 'Venus', longitude: 162.1, sign: 'Virgo', signIndex: 5, degreeInSign: 12.1, house: 11, nakshatra: 'Hasta', pada: 1, isRetrograde: false },
      { name: 'Mars', longitude: 15.0, sign: 'Aries', signIndex: 0, degreeInSign: 15.0, house: 6, nakshatra: 'Bharani', pada: 1, isRetrograde: false },
      { name: 'Moon', longitude: 118.5, sign: 'Cancer', signIndex: 3, degreeInSign: 28.5, house: 9, nakshatra: 'Ashlesha', pada: 4, isRetrograde: false },
      { name: 'Mercury', longitude: 132.0, sign: 'Leo', signIndex: 4, degreeInSign: 12.0, house: 10, nakshatra: 'Magha', pada: 4, isRetrograde: false },
      { name: 'Jupiter', longitude: 320.2, sign: 'Aquarius', signIndex: 10, degreeInSign: 20.2, house: 4, nakshatra: 'Purva Bhadrapada', pada: 1, isRetrograde: false },
      { name: 'Saturn', longitude: 294.7, sign: 'Capricorn', signIndex: 9, degreeInSign: 24.7, house: 3, nakshatra: 'Dhanishta', pada: 1, isRetrograde: true },
      { name: 'Rahu', longitude: 70.3, sign: 'Gemini', signIndex: 2, degreeInSign: 10.3, house: 8, nakshatra: 'Ardra', pada: 2, isRetrograde: true },
      { name: 'Ketu', longitude: 250.3, sign: 'Sagittarius', signIndex: 8, degreeInSign: 10.3, house: 2, nakshatra: 'Mula', pada: 4, isRetrograde: true },
    ],
    vargas: {
      D1: { ascendantSignIndex: 7, placements: [] },
      D9: {
        ascendantSignIndex: 1,
        placements: [
          { name: 'Ascendant', sign: 'Taurus', signIndex: 1, house: 1 },
          { name: 'Venus', sign: 'Taurus', signIndex: 1, house: 1 },
          { name: 'Moon', sign: 'Leo', signIndex: 4, house: 4 },
          { name: 'Mars', sign: 'Leo', signIndex: 4, house: 4 },
          { name: 'Sun', sign: 'Scorpio', signIndex: 7, house: 7 },
          { name: 'Jupiter', sign: 'Pisces', signIndex: 11, house: 11 },
          { name: 'Mercury', sign: 'Cancer', signIndex: 3, house: 3 },
          { name: 'Saturn', sign: 'Capricorn', signIndex: 9, house: 9 },
        ],
      },
    },
    conditions: [
      { planet: 'Moon', name: 'Moon', isOwnSign: true, isExalted: false, isDebilitated: false, isCombust: false, isRetrograde: false, isVargottama: false, aspectsHouses: [3] },
      { planet: 'Saturn', name: 'Saturn', isOwnSign: true, isExalted: false, isDebilitated: false, isCombust: false, isRetrograde: true, isVargottama: true, aspectsHouses: [5, 9, 12] },
    ],
    jaimini: {
      karakas: [
        { karaka: 'AK', planet: 'Moon', degreeInSign: 28.5 },
        { karaka: 'AmK', planet: 'Saturn', degreeInSign: 24.7 },
        { karaka: 'DK', planet: 'Sun', degreeInSign: 8.4 },
      ],
    },
    yogas: [
      { name: 'Sasa Yoga', category: 'mahapurusha', strength: 'strong', planets: ['Saturn'], houses: [3], description: 'Saturn in Capricorn' },
    ],
    vimshottari: {
      currentStack: { mahadasha: 'Saturn', antardasha: 'Venus', pratyantardasha: 'Moon' },
    },
  } as unknown as CompiledChartData;
}

function buildTaurusMars12Chart(): CompiledChartData {
  // Taurus Ascendant (idx 1) with Mars in Aries (House 12, Rohini Nakshatra Mars vs Rohini Pada 2 Moon)
  return {
    meta: {
      name: 'Taurus Reference',
      birthDate: '1995-05-10',
      birthTime: '06:45:00',
      location: { city: 'Delhi', state: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.209, timezoneOffset: 5.5 },
      ayanamsha: 'Lahiri',
      generatedAt: '2026-12-01T00:00:00.000Z',
    },
    planets: [
      { name: 'Ascendant', longitude: 45.0, sign: 'Taurus', signIndex: 1, degreeInSign: 15.0, house: 1, nakshatra: 'Rohini', pada: 2, isRetrograde: false },
      { name: 'Mars', longitude: 12.0, sign: 'Aries', signIndex: 0, degreeInSign: 12.0, house: 12, nakshatra: 'Rohini', pada: 1, isRetrograde: false },
      { name: 'Moon', longitude: 44.5, sign: 'Taurus', signIndex: 1, degreeInSign: 14.5, house: 1, nakshatra: 'Rohini', pada: 2, isRetrograde: false },
      { name: 'Sun', longitude: 25.0, sign: 'Aries', signIndex: 0, degreeInSign: 25.0, house: 12, nakshatra: 'Bharani', pada: 4, isRetrograde: false },
      { name: 'Mercury', longitude: 32.0, sign: 'Taurus', signIndex: 1, degreeInSign: 2.0, house: 1, nakshatra: 'Krittika', pada: 2, isRetrograde: false },
      { name: 'Jupiter', longitude: 230.0, sign: 'Scorpio', signIndex: 7, degreeInSign: 20.0, house: 7, nakshatra: 'Jyeshtha', pada: 2, isRetrograde: false },
      { name: 'Venus', longitude: 350.0, sign: 'Pisces', signIndex: 11, degreeInSign: 20.0, house: 11, nakshatra: 'Revati', pada: 2, isRetrograde: false },
      { name: 'Saturn', longitude: 325.0, sign: 'Aquarius', signIndex: 10, degreeInSign: 25.0, house: 10, nakshatra: 'Purva Bhadrapada', pada: 2, isRetrograde: false },
      { name: 'Rahu', longitude: 205.0, sign: 'Libra', signIndex: 6, degreeInSign: 25.0, house: 6, nakshatra: 'Vishakha', pada: 2, isRetrograde: true },
      { name: 'Ketu', longitude: 25.0, sign: 'Aries', signIndex: 0, degreeInSign: 25.0, house: 12, nakshatra: 'Bharani', pada: 4, isRetrograde: true },
    ],
    vargas: {
      D1: { ascendantSignIndex: 1, placements: [] },
      D9: {
        ascendantSignIndex: 3, // Cancer D9
        placements: [
          { name: 'Ascendant', sign: 'Cancer', signIndex: 3, house: 1 },
          { name: 'Moon', sign: 'Scorpio', signIndex: 7, house: 5 },
        ],
      },
    },
    conditions: [],
    yogas: [],
    vimshottari: { currentStack: { mahadasha: 'Jupiter', antardasha: 'Saturn', pratyantardasha: 'Mercury' } },
  } as unknown as CompiledChartData;
}

function buildLibraContrastChart(): CompiledChartData {
  // Libra Ascendant (idx 6):
  // - Sun + Venus conjunction in Libra (House 1)
  // - Moon + Ketu conjunction in Leo (House 11) -> wait: Moon in 7th House Virgo? No, let's test Aries Ascendant where H7 is Libra, OR Pisces Ascendant where H7 is Virgo!
  // Let's use Pisces Ascendant (idx 11): H1 = Pisces (Sun + Venus), H7 = Virgo (Moon), H11 = Capricorn (Moon? No, let's keep Moon in H7 Virgo, and test Sun+Rahu separately or Sun+Venus in H1!).
  // Actually let's set Pisces Ascendant (idx 11): H1 = Pisces (Sun + Venus), H7 = Virgo (Moon), H11 = Capricorn (Ketu? Wait: if Ketu is in H11 Capricorn and Rahu in H5 Cancer, Moon+Ketu aren't conjunct; for Sun+Venus in H1 AND Moon in 7th Virgo we don't also need Moon+Ketu in H11 — we already verify Moon+Ketu H11 rejection when absent!).
  return {
    meta: {
      name: 'Pisces Contrast',
      birthDate: '1993-03-25',
      birthTime: '06:10:00',
      location: { city: 'Pune', state: 'Maharashtra', country: 'India', latitude: 18.5204, longitude: 73.8567, timezoneOffset: 5.5 },
      ayanamsha: 'Lahiri',
      generatedAt: '2026-12-01T00:00:00.000Z',
    },
    planets: [
      { name: 'Ascendant', longitude: 342.0, sign: 'Pisces', signIndex: 11, degreeInSign: 12.0, house: 1, nakshatra: 'Uttara Bhadrapada', pada: 3, isRetrograde: false },
      { name: 'Sun', longitude: 345.0, sign: 'Pisces', signIndex: 11, degreeInSign: 15.0, house: 1, nakshatra: 'Uttara Bhadrapada', pada: 4, isRetrograde: false },
      { name: 'Venus', longitude: 348.0, sign: 'Pisces', signIndex: 11, degreeInSign: 18.0, house: 1, nakshatra: 'Revati', pada: 1, isRetrograde: false },
      { name: 'Moon', longitude: 165.0, sign: 'Virgo', signIndex: 5, degreeInSign: 15.0, house: 7, nakshatra: 'Hasta', pada: 2, isRetrograde: false },
      { name: 'Mars', longitude: 105.0, sign: 'Cancer', signIndex: 3, degreeInSign: 15.0, house: 5, nakshatra: 'Pushya', pada: 4, isRetrograde: false },
      { name: 'Mercury', longitude: 332.0, sign: 'Pisces', signIndex: 11, degreeInSign: 2.0, house: 1, nakshatra: 'Purva Bhadrapada', pada: 4, isRetrograde: false },
      { name: 'Jupiter', longitude: 172.0, sign: 'Virgo', signIndex: 5, degreeInSign: 22.0, house: 7, nakshatra: 'Hasta', pada: 4, isRetrograde: false },
      { name: 'Saturn', longitude: 305.0, sign: 'Aquarius', signIndex: 10, degreeInSign: 5.0, house: 12, nakshatra: 'Dhanishta', pada: 4, isRetrograde: false },
      { name: 'Rahu', longitude: 230.0, sign: 'Scorpio', signIndex: 7, degreeInSign: 20.0, house: 9, nakshatra: 'Jyeshtha', pada: 2, isRetrograde: true },
      { name: 'Ketu', longitude: 50.0, sign: 'Taurus', signIndex: 1, degreeInSign: 20.0, house: 3, nakshatra: 'Rohini', pada: 4, isRetrograde: true },
    ],
    vargas: {
      D1: { ascendantSignIndex: 11, placements: [] },
      D9: { ascendantSignIndex: 7, placements: [{ name: 'Ascendant', sign: 'Scorpio', signIndex: 7, house: 1 }] },
    },
    conditions: [],
    yogas: [],
    vimshottari: { currentStack: { mahadasha: 'Mercury', antardasha: 'Moon', pratyantardasha: 'Venus' } },
  } as unknown as CompiledChartData;
}

interface StrictStore {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
  knowledge_sources: Array<Record<string, unknown>>;
  knowledge_source_videos: Array<Record<string, unknown>>;
}

function createStrictMockSupabase(store: StrictStore) {
  let fullVideoScanCount = 0;

  class QueryBuilder {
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
    private hasIndexedVideoFilter = false;
    private includeInnerVideoJoin = false;

    constructor(private table: keyof StrictStore, selectStr = '') {
      this.includeInnerVideoJoin = selectStr.includes('knowledge_videos!inner');
    }

    select(cols = '', opts?: { count?: 'exact'; head?: boolean }) {
      if (cols.includes('knowledge_videos!inner')) this.includeInnerVideoJoin = true;
      if (opts?.count === 'exact') this.wantCount = true;
      if (opts?.head) this.headOnly = true;
      return this;
    }
    insert(data: any) {
      this.mode = 'insert';
      this.payload = data;
      return this;
    }
    upsert(data: any, opts?: { onConflict?: string }) {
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
      if (col === 'id' || col === 'youtube_video_id' || col === 'slug' || col === 'content_channel') {
        this.hasIndexedVideoFilter = true;
      }
      this.filters.push((r) => r[col] === val);
      return this;
    }
    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }
    in(col: string, vals: unknown[]) {
      if (col === 'id' || col === 'content_channel') this.hasIndexedVideoFilter = true;
      const set = new Set(vals);
      this.filters.push((r) => set.has(r[col]));
      return this;
    }
    ilike(col: string, pat: string) {
      const needle = pat.replace(/%/g, '').toLowerCase();
      this.filters.push((r) => String(r[col] ?? '').toLowerCase().includes(needle));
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
      onfulfilled?: ((value: { data: unknown; count?: number; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; count?: number; error: null }> {
      const rows = store[this.table] as Array<Record<string, unknown>>;

      if (
        this.mode === 'select' &&
        this.table === 'knowledge_videos' &&
        !this.hasIndexedVideoFilter &&
        this.limitNum !== 1 &&
        !this.rangeBounds
      ) {
        fullVideoScanCount += 1;
      }

      if (this.mode === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted = items.map((item: any) => {
          const rec = { id: item.id || `rec-${rows.length + 1}`, ...item };
          rows.push(rec);
          return { ...rec };
        });
        return {
          data: this.expectSingle === 'single' || this.expectSingle === 'maybe' ? inserted[0] || null : inserted,
          error: null,
        };
      }

      if (this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const out: Array<Record<string, unknown>> = [];
        for (const item of items as Array<Record<string, unknown>>) {
          const existing = rows.find((r) => this.onConflictCols.every((c) => r[c] === item[c]));
          if (existing) {
            Object.assign(existing, item);
            out.push({ ...existing });
          } else {
            const rec = { id: `row-${rows.length + 1}`, ...item };
            rows.push(rec);
            out.push({ ...rec });
          }
        }
        return { data: this.expectSingle === 'single' ? out[0] : out, error: null };
      }

      const matched = rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) Object.assign(r, patch);
        const out = matched.map((r) => ({ ...r }));
        return {
          data: this.expectSingle === 'single' || this.expectSingle === 'maybe' ? out[0] || null : out,
          error: null,
        };
      }

      if (this.mode === 'delete') {
        const set = new Set(matched);
        store[this.table] = rows.filter((r) => !set.has(r));
        return { data: matched, error: null };
      }

      let result = matched.map((r) => ({ ...r }));
      const totalCount = result.length;

      if (this.headOnly) {
        return { data: null, count: totalCount, error: null };
      }

      if (this.includeInnerVideoJoin && this.table === 'knowledge_video_libraries') {
        result = result
          .map((lnk) => {
            const vid = store.knowledge_videos.find((v) => v.id === lnk.video_id);
            if (!vid) return null;
            return { ...lnk, knowledge_videos: { ...vid } };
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

      if (this.rangeBounds) {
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
        if (token === 'scorpio-token') {
          return { data: { user: { id: 'user-scorpio', email: 'scorpio@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        if (token === 'taurus-token') {
          return { data: { user: { id: 'user-taurus', email: 'taurus@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        if (token === 'pisces-token') {
          return { data: { user: { id: 'user-pisces', email: 'pisces@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        if (token === 'admin-token') {
          return { data: { user: { id: 'admin-1', email: 'admin@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Unauthorized' } };
      },
    },
    from(table: string) {
      if (!(table in store)) throw new Error(`Unexpected table: ${table}`);
      return new QueryBuilder(table as keyof StrictStore);
    },
  } as unknown as SupabaseClient;

  return {
    client,
    getFullVideoScanCount: () => fullVideoScanCount,
    resetFullVideoScanCount: () => {
      fullVideoScanCount = 0;
    },
  };
}

async function runTests() {
  console.log('🧪 Running Strict Applicability & End-to-End Verification Suite...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();
  invalidateKnowledgeCatalogCache();

  const scorpioFacts = extractVedicChartFacts(buildScorpioReferenceChart());
  const taurusFacts = extractVedicChartFacts(buildTaurusMars12Chart());
  const piscesFacts = extractVedicChartFacts(buildLibraContrastChart());

  // =========================================================================
  // 1. ALL REPORTED BUG CASES: Classifier + Unified Evaluator End-to-End
  // =========================================================================
  const caseSpecs = [
    {
      id: '00000000-0000-4000-9000-000000000001',
      ytId: 'strict_mars_12_aries_taurus',
      title: 'Mars in 12th in Aries for Taurus Ascendant',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false,
      allowTaurus: true,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000002',
      ytId: 'strict_jup_cap_2020',
      title: 'Jupiter in Capricorn 2020',
      expectedChannel: 'transit_forecast',
      expectedMode: 'transit_forecast',
      allowScorpio: false, // for my_chart lens!
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000003',
      ytId: 'strict_merc_direct_scorpio',
      title: 'Mercury goes DIRECT in Scorpio',
      expectedChannel: 'transit_evergreen',
      expectedMode: 'transit_evergreen',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000004',
      ytId: 'strict_ny_2025_predictions',
      title: 'New Year 2025 Predictions',
      expectedChannel: 'transit_forecast',
      expectedMode: 'transit_forecast',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000005',
      ytId: 'strict_moon_7h_virgo',
      title: 'Moon in 7th House Virgo',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false, // Scorpio has Moon in H9 Cancer
      allowTaurus: false, // Taurus has Moon in H1 Taurus
      allowPisces: true,  // Pisces has Moon in H7 Virgo
    },
    {
      id: '00000000-0000-4000-9000-000000000006',
      ytId: 'strict_rahu_12_houses',
      title: 'Rahu in 12 Houses',
      expectedChannel: 'cosmic_library',
      expectedMode: 'comprehensive_multi',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000007',
      ytId: 'strict_lagnesh_12_houses',
      title: 'Lagnesh in 12 Different Houses',
      expectedChannel: 'cosmic_library',
      expectedMode: 'comprehensive_multi',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000008',
      ytId: 'strict_6l_nakshatras',
      title: '6th House Lord in Different Nakshatras',
      expectedChannel: 'cosmic_library',
      expectedMode: 'comprehensive_multi',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000009',
      ytId: 'strict_sun_venus_1st',
      title: 'Sun Venus Conjunction in 1st House',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false, // Scorpio has Sun+Venus in H11!
      allowTaurus: false,
      allowPisces: true,  // Pisces has Sun+Venus in H1!
    },
    {
      id: '00000000-0000-4000-9000-000000000010',
      ytId: 'strict_sun_rahu',
      title: 'Sun Rahu Conjunction',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000011',
      ytId: 'strict_moon_ketu_11h',
      title: 'Moon Ketu Conjunction in 11th House',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000012',
      ytId: 'strict_d9_ll_12h',
      title: 'D9 Navamsa Lagna Lord in 12 Houses',
      expectedChannel: 'cosmic_library',
      expectedMode: 'comprehensive_multi',
      allowScorpio: false,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000013',
      ytId: 'strict_mars_rohini',
      title: 'Mars in the Rohini Nakshatra',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false, // Scorpio Mars in Bharani
      allowTaurus: true,  // Taurus Mars in Rohini
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000014',
      ytId: 'strict_rohini_p2_moon',
      title: 'Rohini Pada 2 Moon',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false,
      allowTaurus: true, // Taurus Moon in Rohini P2
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000015',
      ytId: 'strict_d9_taurus_asc',
      title: 'Taurus Navamsa Ascendant',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: true,  // Scorpio D9 Ascendant = Taurus
      allowTaurus: false,  // Taurus D9 Ascendant = Cancer (even though D1 is Taurus!)
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000016',
      ytId: 'strict_d1_taurus_asc',
      title: 'Taurus Ascendant Core Nature',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: false, // Even though D9 is Taurus, D1 is Scorpio!
      allowTaurus: true,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000017',
      ytId: 'strict_gandanta_moon',
      title: 'Gandanta Moon in Birth Chart',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: true,
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000018',
      ytId: 'strict_mars_aspect_moon',
      title: 'Mars Aspecting Moon in Astrology',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: true, // Scorpio Mars in H6 has 4th aspect on H9 Moon!
      allowTaurus: false,
      allowPisces: false,
    },
    {
      id: '00000000-0000-4000-9000-000000000019',
      ytId: 'strict_ak_jaimini',
      title: 'Atmakaraka in Jaimini Astrology',
      expectedChannel: 'personal_chart',
      expectedMode: 'exact_all',
      allowScorpio: true,
      allowTaurus: true,
      allowPisces: true,
    },
    {
      id: '00000000-0000-4000-9000-000000000020',
      ytId: 'strict_1st_house_primer',
      title: 'What is the 1st House in Vedic Astrology?',
      expectedChannel: 'foundational',
      expectedMode: 'general_educational',
      allowScorpio: true,
      allowTaurus: true,
      allowPisces: true,
    },
  ];

  const classifiedById = new Map<string, ReturnType<typeof classifyVideoDeterministic>>();

  for (const spec of caseSpecs) {
    const res = classifyVideoDeterministic({ title: spec.title, duration_sec: 900 });
    classifiedById.set(spec.id, res);
    assert.equal(res.publicationStatus, 'classified', `Expected classified for "${spec.title}", got ${res.publicationStatus}: ${res.evidenceExplanation}`);
    assert.equal(res.contentChannel, spec.expectedChannel, `Channel mismatch for "${spec.title}"`);
    assert.equal(res.applicability.mode, spec.expectedMode, `Mode mismatch for "${spec.title}"`);

    const fakeVideoRow = {
      id: spec.id,
      youtube_video_id: spec.ytId,
      title: spec.title,
      thumbnail_url: '',
      duration_sec: 900,
      channel_id: 'ch1',
      channel_title: 'Astro Channel',
      published_at: '2026-11-01T00:00:00.000Z',
      publication_status: 'approved' as const,
      classification_status: res.classificationStatus,
      editorial_manual_lock: false,
      applicability_json: res.applicability,
      content_channel: res.contentChannel,
      transit_meta_json: res.transitMeta,
      created_at: '2026-11-01T00:00:00.000Z',
      updated_at: '2026-11-01T00:00:00.000Z',
    };

    assert.equal(
      doesVideoSatisfyChart(fakeVideoRow, scorpioFacts, null, null, 'my_chart', 'placement'),
      spec.allowScorpio,
      `Scorpio evaluation failed for "${spec.title}"`
    );
    assert.equal(
      doesVideoSatisfyChart(fakeVideoRow, taurusFacts, null, null, 'my_chart', 'placement'),
      spec.allowTaurus,
      `Taurus evaluation failed for "${spec.title}"`
    );
    assert.equal(
      doesVideoSatisfyChart(fakeVideoRow, piscesFacts, null, null, 'my_chart', 'placement'),
      spec.allowPisces,
      `Pisces evaluation failed for "${spec.title}"`
    );
  }

  // Verify specific anti-leakage guarantees in classifier outputs
  const sunVenus1stCls = classifiedById.get('00000000-0000-4000-9000-000000000009')!;
  assert.ok(!sunVenus1stCls.libraryMatches.some((m) => m.librarySlug === 'vedic-house-1st'), 'Sun+Venus Conjunction in 1st House must NOT leak into vedic-house-1st');
  assert.ok(!sunVenus1stCls.libraryMatches.some((m) => m.librarySlug === 'vedic-sun-in-1st-house'));
  assert.ok(!sunVenus1stCls.libraryMatches.some((m) => m.librarySlug === 'vedic-venus-in-1st-house'));

  const d9SurveyCls = classifiedById.get('00000000-0000-4000-9000-000000000012')!;
  assert.equal(d9SurveyCls.applicability.chartScope, 'D9');
  assert.ok(!d9SurveyCls.libraryMatches.some((m) => m.librarySlug === 'vedic-ascendant-lord-in-12th-house'));

  const jup2020Cls = classifiedById.get('00000000-0000-4000-9000-000000000002')!;
  assert.ok(!jup2020Cls.libraryMatches.some((m) => m.librarySlug === 'vedic-jupiter-in-capricorn'));

  const mercDirectCls = classifiedById.get('00000000-0000-4000-9000-000000000003')!;
  assert.ok(!mercDirectCls.libraryMatches.some((m) => m.librarySlug === 'vedic-mercury-in-scorpio'));

  // =========================================================================
  // 2. END-TO-END EXPRESS ROUTES + 4,000-VIDEO STORE + <50MS BENCHMARK
  // =========================================================================
  const taxonomy = buildMasterAstrologicalTaxonomy();
  const nowIso = '2026-12-01T00:00:00.000Z';
  const knowledge_libraries: Array<Record<string, unknown>> = taxonomy.map((d, i) => ({
    id: `lib-${i + 1}`,
    slug: d.slug,
    title: d.title,
    subtitle: d.subtitle,
    category: d.category,
    tradition: d.tradition,
    collection_scope: d.collection_scope || 'placement',
    theme_group: d.theme_group || '',
    cover_accent: d.cover_accent || '',
    life_areas: d.life_areas,
    match_spec_json: d.match_spec_json,
    aliases: d.aliases,
    search_keywords: d.search_keywords,
    parent_slug: d.parent_slug,
    sort_order: d.sort_order,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: nowIso,
    updated_at: nowIso,
  }));

  knowledge_libraries.push({
    id: 'lib-cosmic-surveys',
    slug: 'vedic-astrology-12-houses-planet-guides',
    title: '12-House Planet Surveys',
    subtitle: 'Comprehensive multi-house guides',
    category: 'foundations',
    tradition: 'vedic',
    collection_scope: 'astrology',
    theme_group: 'Panoramic Surveys',
    cover_accent: '12-House Guides',
    life_areas: ['education'],
    match_spec_json: { kind: 'custom', conceptKey: '12-houses-planet-guides' },
    aliases: [],
    search_keywords: ['12 houses'],
    parent_slug: null,
    sort_order: 9001,
    is_system_generated: false,
    is_active: true,
    editorial_notes: '',
    created_at: nowIso,
    updated_at: nowIso,
  });

  const libIdBySlug = new Map(knowledge_libraries.map((l) => [String(l.slug), String(l.id)]));

  const videos: Array<Record<string, unknown>> = caseSpecs.map((spec) => {
    const cls = classifiedById.get(spec.id)!;
    return {
      id: spec.id,
      youtube_video_id: spec.ytId,
      title: spec.title,
      description_excerpt: '',
      tags_excerpt: [],
      thumbnail_url: `https://i.ytimg.com/vi/${spec.ytId}/hqdefault.jpg`,
      duration_sec: 900,
      language: 'en',
      channel_id: 'chan-1',
      channel_title: 'Astro Channel',
      published_at: nowIso,
      publication_status: 'approved',
      classification_status: cls.classificationStatus,
      classification_evidence_json: cls.evidence,
      editorial_manual_lock: false,
      applicability_json: cls.applicability,
      content_channel: cls.contentChannel,
      transit_meta_json: cls.transitMeta,
      embeddable: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
      created_at: nowIso,
      updated_at: nowIso,
    };
  });

  const links: Array<Record<string, unknown>> = [];
  const pushLink = (videoId: string, slug: string, opts: { locked?: boolean; scope?: string; cond?: Record<string, unknown> } = {}) => {
    const library_id = libIdBySlug.get(slug);
    if (!library_id) throw new Error(`Missing library slug ${slug}`);
    links.push({
      video_id: videoId,
      library_id,
      teaching_scope: opts.scope || 'direct',
      condition_json: opts.cond || {},
      assignment_source: opts.locked ? 'manual' : 'deterministic',
      is_locked_by_editor: Boolean(opts.locked),
      editorial_rank: 10,
      is_recommended_start: false,
      timestamps_json: [],
    });
  };

  for (const spec of caseSpecs) {
    const cls = classifiedById.get(spec.id)!;
    for (const m of cls.libraryMatches) {
      if (libIdBySlug.has(m.librarySlug)) {
        pushLink(spec.id, m.librarySlug, { scope: m.teachingScope, cond: (m.condition as any) || {} });
      }
    }
    if (cls.contentChannel === 'cosmic_library') {
      pushLink(spec.id, 'vedic-astrology-12-houses-planet-guides', { scope: 'comprehensive_multi' });
    }
  }

  // Deliberately inject legacy stale mislinks to prove fail-closed evaluator blocks them even if linked!
  pushLink('00000000-0000-4000-9000-000000000001', 'vedic-1st-lord-in-12th-house'); // Mars 12th Taurus linked to 1st Lord in 12th (Scorpio has Mars as 1st Lord!)
  pushLink('00000000-0000-4000-9000-000000000009', 'vedic-house-1st'); // Sun+Venus in 1st mislinked to House 1 -> must NEVER show in 1st House Foundational Context!

  // Add editorial-locked video + unlocked stale-link video for Batch & Single Reclassify tests
  const lockedVidId = '00000000-0000-4000-9000-000000000098';
  const staleVidId = '00000000-0000-4000-9000-000000000099';
  videos.push(
    {
      id: lockedVidId,
      youtube_video_id: 'vid_locked_98',
      title: 'Mars vs Saturn Special Synthesis',
      description_excerpt: '',
      tags_excerpt: [],
      duration_sec: 800,
      language: 'en',
      channel_id: 'chan-1',
      channel_title: 'Astro Channel',
      published_at: nowIso,
      publication_status: 'approved',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Editor verified manual match' },
      editorial_manual_lock: true,
      applicability_json: { mode: 'exact_all', requiredClauses: [{ kind: 'planet', planet: 'Saturn' }], predicateSummary: 'Locked Saturn' },
      content_channel: 'personal_chart',
      transit_meta_json: null,
      embeddable: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: staleVidId,
      youtube_video_id: 'vid_stale_99',
      title: 'Rahu in 12 Houses Complete Guide',
      description_excerpt: '',
      tags_excerpt: [],
      duration_sec: 800,
      language: 'en',
      channel_id: 'chan-1',
      channel_title: 'Astro Channel',
      published_at: nowIso,
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Stale naive classification' },
      editorial_manual_lock: false,
      applicability_json: null,
      content_channel: 'personal_chart',
      transit_meta_json: null,
      embeddable: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
      created_at: nowIso,
      updated_at: nowIso,
    }
  );
  pushLink(lockedVidId, 'vedic-planet-saturn', { locked: true });
  pushLink(staleVidId, 'vedic-house-12th'); // stale unlocked link that MUST be removed on reclassify
  pushLink(staleVidId, 'vedic-planet-sun', { locked: true }); // locked link on unlocked video MUST survive reclassify

  // Populate 4,000 total noise catalog videos (Taurus Lagna / Sagittarius Lagna / etc.)
  const sagAscLibId = libIdBySlug.get('vedic-ascendant-sagittarius')!;
  for (let i = 100; i <= 4080; i++) {
    const vidId = `00000000-0000-4000-9000-${String(i).padStart(12, '0')}`;
    videos.push({
      id: vidId,
      youtube_video_id: `noise_${i}`,
      title: `Sagittarius Ascendant Catalog Entry #${i}`,
      description_excerpt: '',
      tags_excerpt: [],
      thumbnail_url: 'https://i.ytimg.com/vi/noise/hqdefault.jpg',
      duration_sec: 600,
      language: 'en',
      channel_id: 'chan-noise',
      channel_title: 'Catalog',
      published_at: nowIso,
      publication_status: 'approved',
      classification_status: 'clear',
      classification_evidence_json: {},
      editorial_manual_lock: false,
      applicability_json: { mode: 'exact_all', requiredClauses: [{ kind: 'ascendant', ascendantSign: 'Sagittarius' }] },
      content_channel: 'personal_chart',
      transit_meta_json: null,
      embeddable: true,
      yt_availability: 'ok',
      is_short: false,
      is_horoscope_or_ephemeral: false,
      created_at: nowIso,
      updated_at: nowIso,
    });
    links.push({
      video_id: vidId,
      library_id: sagAscLibId,
      teaching_scope: 'direct',
      condition_json: {},
      assignment_source: 'deterministic',
      is_locked_by_editor: false,
      editorial_rank: 100,
      is_recommended_start: false,
      timestamps_json: [],
    });
  }
  assert.ok(videos.length > 4000, `Expected >4,000 catalog videos, got ${videos.length}`);

  const store: StrictStore = {
    users: [
      { id: 'user-scorpio', email: 'scorpio@cosmiccouncil.pro', is_admin: false, preferred_video_language: 'en' },
      { id: 'user-taurus', email: 'taurus@cosmiccouncil.pro', is_admin: false, preferred_video_language: 'en' },
      { id: 'user-pisces', email: 'pisces@cosmiccouncil.pro', is_admin: false, preferred_video_language: 'en' },
      { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true, preferred_video_language: 'en' },
    ],
    profiles: [
      { id: 'prof-scorpio', user_id: 'user-scorpio', name: 'Scorpio Chart', short_name: 'Scorpio', is_default: true, is_activated: true, chart_json: buildScorpioReferenceChart() },
      { id: 'prof-admin-scorpio', user_id: 'admin-1', name: 'Admin Scorpio Chart', short_name: 'Admin', is_default: true, is_activated: true, chart_json: buildScorpioReferenceChart() },
      { id: 'prof-taurus', user_id: 'user-taurus', name: 'Taurus Chart', short_name: 'Taurus', is_default: true, is_activated: true, chart_json: buildTaurusMars12Chart() },
      { id: 'prof-pisces', user_id: 'user-pisces', name: 'Pisces Chart', short_name: 'Pisces', is_default: true, is_activated: true, chart_json: buildLibraContrastChart() },
    ],
    platform_settings: [{ key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' } }],
    knowledge_libraries,
    knowledge_videos: videos,
    knowledge_video_libraries: links,
    knowledge_user_collections: [],
    knowledge_sources: [],
    knowledge_source_videos: [],
  };

  const mockEnv = createStrictMockSupabase(store);
  setSupabaseAdminOverrideForTest(mockEnv.client);

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/knowledge', knowledgeRouter);
    app.use('/api/public/knowledge', publicKnowledgeRouter);
    app.use('/api/admin/knowledge', (req: any, _res, next) => {
      req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
      next();
    }, adminKnowledgeRouter);

    const agent = request(app);

    // 2A. Scorpio Feed vs Taurus Feed vs Pisces Feed
    const [scorpioRes, taurusRes, piscesRes] = await Promise.all([
      agent.get('/api/knowledge/feed?lens=my_chart&profileId=prof-scorpio&includeAllMatched=true').set('Authorization', 'Bearer scorpio-token'),
      agent.get('/api/knowledge/feed?lens=my_chart&profileId=prof-taurus&includeAllMatched=true').set('Authorization', 'Bearer taurus-token'),
      agent.get('/api/knowledge/feed?lens=my_chart&profileId=prof-pisces&includeAllMatched=true').set('Authorization', 'Bearer pisces-token'),
    ]);

    assert.equal(scorpioRes.status, 200);
    assert.equal(taurusRes.status, 200);
    assert.equal(piscesRes.status, 200);
    assert.equal(mockEnv.getFullVideoScanCount(), 0, 'Authenticated seeker GET /feed must perform ZERO full-catalog scans');

    const scorpioIds = new Set(scorpioRes.body.feedVideos.map((v: any) => v.youtubeVideoId));
    const taurusIds = new Set(taurusRes.body.feedVideos.map((v: any) => v.youtubeVideoId));
    const piscesIds = new Set(piscesRes.body.feedVideos.map((v: any) => v.youtubeVideoId));

    assert.ok(!scorpioIds.has('strict_mars_12_aries_taurus'), 'Mars 12th Aries Taurus blocked on Scorpio despite mislink to 1st-lord-in-12th');
    assert.ok(taurusIds.has('strict_mars_12_aries_taurus'), 'Mars 12th Aries Taurus allowed on Taurus chart');
    assert.ok(!scorpioIds.has('strict_sun_venus_1st'));
    assert.ok(piscesIds.has('strict_sun_venus_1st'));
    assert.ok(!scorpioIds.has('strict_moon_7h_virgo'));
    assert.ok(piscesIds.has('strict_moon_7h_virgo'));
    assert.ok(scorpioIds.has('strict_d9_taurus_asc'));
    assert.ok(!scorpioIds.has('strict_d1_taurus_asc'), 'D1 Taurus Ascendant must NOT leak into Scorpio with D9 Taurus');
    assert.ok(!taurusIds.has('strict_d9_taurus_asc'), 'D9 Taurus Ascendant must NOT leak into Taurus D1');
    assert.ok(taurusIds.has('strict_mars_rohini'));
    assert.ok(taurusIds.has('strict_rohini_p2_moon'));
    assert.ok(scorpioIds.has('strict_gandanta_moon'));
    assert.ok(scorpioIds.has('strict_mars_aspect_moon'));
    assert.ok(scorpioIds.has('strict_ak_jaimini'));

    // Direct planet-specific Jaimini AK gating: Moon is AK ONLY on Scorpio (28.5°), NOT Taurus or Pisces
    assert.equal(scorpioFacts.atmakaraka, 'Moon');
    assert.notEqual(taurusFacts.atmakaraka, 'Moon');
    assert.notEqual(piscesFacts.atmakaraka, 'Moon');
    const moonAkVideo = {
      ...videos[0],
      applicability_json: {
        version: 1,
        mode: 'exact_all' as const,
        chartScope: 'D1' as const,
        requiredClauses: [{ kind: 'jaimini' as const, methodTag: 'atmakaraka', planet: 'Moon' }],
      },
    };
    assert.equal(doesVideoSatisfyChart(moonAkVideo as any, scorpioFacts, null, null, 'my_chart', 'placement'), true);
    assert.equal(doesVideoSatisfyChart(moonAkVideo as any, taurusFacts, null, null, 'my_chart', 'placement'), false);
    assert.equal(doesVideoSatisfyChart(moonAkVideo as any, piscesFacts, null, null, 'my_chart', 'placement'), false);

    for (const transitOrMulti of ['strict_jup_cap_2020', 'strict_merc_direct_scorpio', 'strict_ny_2025_predictions', 'strict_rahu_12_houses', 'strict_lagnesh_12_houses', 'strict_6l_nakshatras', 'strict_d9_ll_12h', 'strict_sun_rahu', 'strict_moon_ketu_11h']) {
      assert.ok(!scorpioIds.has(transitOrMulti), `${transitOrMulti} leaked into Scorpio My Chart`);
      assert.ok(!taurusIds.has(transitOrMulti), `${transitOrMulti} leaked into Taurus My Chart`);
      assert.ok(!piscesIds.has(transitOrMulti), `${transitOrMulti} leaked into Pisces My Chart`);
    }

    // 2B. Foundational Context Purity Check on Library Detail
    // Clicking 1st House must NEVER show "Sun Venus Conjunction in 1st House" in foundationalVideos
    const house1Detail = await agent
      .get('/api/knowledge/library/vedic-ascendant-scorpio?profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(house1Detail.status, 200);
    const foundYts = new Set((house1Detail.body.library.foundationalVideos || []).map((v: any) => v.youtubeVideoId));
    assert.ok(foundYts.has('strict_1st_house_primer'), 'Supporting 1st House primer should appear in Foundational Context');
    assert.ok(!foundYts.has('strict_sun_venus_1st'), 'Specific conjunction in 1st house MUST NOT appear in Foundational Context');

    // 2C. Admin Diagnostic Contract vs Regular User Privacy Isolation on Watch Route
    const regWatch = await agent
      .get('/api/knowledge/video/00000000-0000-4000-9000-000000000001?profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(regWatch.status, 200);
    assert.equal(regWatch.body.chartApplicationFacts.length, 0, 'Mismatching Taurus video must emit 0 chartApplicationFacts on Scorpio chart');
    assert.equal(regWatch.body.adminInspection, undefined, 'Regular user must NEVER receive adminInspection');

    const admWatch = await agent
      .get('/api/knowledge/video/00000000-0000-4000-9000-000000000001?profileId=prof-admin-scorpio')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(admWatch.status, 200);
    assert.ok(admWatch.body.adminInspection, 'Admin user must receive adminInspection');
    assert.equal(admWatch.body.adminInspection.contentChannel, 'personal_chart');
    assert.equal(admWatch.body.adminInspection.applicability?.mode, 'exact_all');
    assert.equal(admWatch.body.adminInspection.chartEvaluation?.matchesActiveChart, false);
    assert.ok(
      typeof admWatch.body.adminInspection.chartEvaluation?.reason === 'string' &&
      admWatch.body.adminInspection.chartEvaluation.reason.length > 0
    );

    // Direct check on explainVideoSatisfyChart consistency
    const evalExplain = explainVideoSatisfyChart(
      videos[0] as any,
      scorpioFacts,
      null,
      null,
      'my_chart',
      'placement'
    );
    assert.equal(evalExplain.satisfied, false);

    // 2D. Admin Videos List ContentChannel Filter + Respect-Locks Reclassification
    const adminTransitFilter = await agent
      .get('/api/admin/knowledge/videos?contentChannel=transit_forecast&limit=50')
      .set('Authorization', 'Bearer admin-token');
    assert.equal(adminTransitFilter.status, 200);
    assert.ok(adminTransitFilter.body.videos.length >= 2);
    assert.ok(
      adminTransitFilter.body.videos.every((v: any) => v.content_channel === 'transit_forecast'),
      'GET /api/admin/knowledge/videos?contentChannel=transit_forecast must filter strictly'
    );

    // Single reclassify with respectLocks: true skips editorial_manual_lock cleanly
    const singleSkipRes = await agent
      .post(`/api/admin/knowledge/videos/${lockedVidId}/reclassify`)
      .set('Authorization', 'Bearer admin-token')
      .send({ respectLocks: true });
    assert.equal(singleSkipRes.status, 200);
    assert.equal(singleSkipRes.body.reclassified, false);
    assert.equal(singleSkipRes.body.skippedLocked, true);

    // Single reclassify without respectLocks rejects 400 as before
    const singleStrictErr = await agent
      .post(`/api/admin/knowledge/videos/${lockedVidId}/reclassify`)
      .set('Authorization', 'Bearer admin-token')
      .send({});
    assert.equal(singleStrictErr.status, 400);

    // Batch reclassify-all respects editorial_manual_lock AND preserves locked link on unlocked video while cleaning stale unlocked link
    const batchRes = await agent
      .post('/api/admin/knowledge/videos/reclassify-all')
      .set('Authorization', 'Bearer admin-token')
      .send({ offset: 0, limit: 150, onlyMissingLinks: false });
    assert.equal(batchRes.status, 200);
    assert.ok(batchRes.body.skippedLocked >= 1);

    const lockedAfter = store.knowledge_videos.find((v) => v.id === lockedVidId)!;
    assert.equal(lockedAfter.publication_status, 'approved', 'Locked video must never be overwritten by batch reclassify');
    assert.equal((lockedAfter.applicability_json as any)?.predicateSummary, 'Locked Saturn');

    const staleAfter = store.knowledge_videos.find((v) => v.id === staleVidId)!;
    assert.equal(staleAfter.content_channel, 'cosmic_library');
    assert.equal((staleAfter.applicability_json as any)?.mode, 'comprehensive_multi');
    const staleLinks = store.knowledge_video_libraries.filter((l) => l.video_id === staleVidId);
    const house12LibId = libIdBySlug.get('vedic-house-12th')!;
    const sunLibId = libIdBySlug.get('vedic-planet-sun')!;
    const rahuLibId = libIdBySlug.get('vedic-planet-rahu')!;
    assert.ok(!staleLinks.some((l) => l.library_id === house12LibId), 'Stale unlocked link vedic-house-12th must be purged');
    assert.ok(staleLinks.some((l) => l.library_id === sunLibId), 'Locked editor link must survive batch reclassify');
    assert.ok(staleLinks.some((l) => l.library_id === rahuLibId), 'New vedic-planet-rahu link must be added');

    // 2E. Warm Targeted Read Benchmark (<50 ms over 4,000+ catalog, 0 full scans, 0 runtime classifier calls)
    mockEnv.resetFullVideoScanCount();
    invalidateKnowledgeCatalogCache();
    const cold = await loadChartTargetedCatalog(mockEnv.client, {
      publicationMode: 'broad',
      facts: scorpioFacts,
      lens: 'my_chart',
    });
    assert.equal(cold.cacheHit, false);
    assert.equal(mockEnv.getFullVideoScanCount(), 0, 'Cold targeted load must perform ZERO full-catalog scans');

    const t0 = performance.now();
    for (let i = 0; i < 20; i++) {
      const warm = await loadChartTargetedCatalog(mockEnv.client, {
        publicationMode: 'broad',
        facts: scorpioFacts,
        lens: 'my_chart',
      });
      assert.equal(warm.cacheHit, true);
      const assembled = assembleDiscoveryView({
        matchedLibraries: [],
        allActiveLibraries: warm.libraries,
        videosById: warm.videosById,
        linksByLibraryId: warm.linksByLibraryId,
        facts: scorpioFacts,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'my_chart',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'bench-seed',
      });
      assert.ok(Array.isArray(assembled.feedVideos));
    }
    const avgWarmMs = (performance.now() - t0) / 20;
    assert.ok(avgWarmMs < 50, `Expected warm read + assembly <50ms, got ${avgWarmMs.toFixed(2)}ms`);

    // Public Preview Feed Safety
    const pubFeed = await agent.get('/api/public/knowledge/feed?lens=my_chart');
    assert.equal(pubFeed.status, 200);
    assert.equal(mockEnv.getFullVideoScanCount(), 0, 'Public feed must perform ZERO full-catalog scans');

    // =========================================================================
    // 3. PREVIEW FIXTURES PARITY & ABOUT ME 4-PILLAR CONSISTENCY
    // =========================================================================
    assert.ok(PREVIEW_DISCOVER_LIBRARIES.length >= 15);
    assert.ok(PREVIEW_DISCOVER_VIDEOS.length >= 12);

    const previewMyChart = buildPreviewDiscoverFeed({
      lens: 'my_chart',
      activeCategory: 'all',
      activeTopicSlug: null,
      viewMode: 'grid',
      searchQuery: '',
      seed: 'strict-preview-seed',
    });
    const previewCatKeys = new Set(previewMyChart.categories.map((c) => c.key));
    for (const expectedKey of ['all', 'ascendant', 'd9', 'planets', 'houses', 'lordships', 'nakshatras', 'conjunctions', 'aspects', 'karakas', 'special_placements', 'yogas', 'dashas']) {
      assert.ok(previewCatKeys.has(expectedKey), `Preview My Chart missing category key '${expectedKey}'`);
    }
    assert.ok(previewMyChart.aboutMePillars, 'Preview feed must include aboutMePillars');
    assert.equal(previewMyChart.aboutMePillars?.ascendant.sign, 'Virgo');
    assert.equal(previewMyChart.aboutMePillars?.d9Ascendant.sign, 'Capricorn');
    assert.ok(
      previewMyChart.topicCards.every((tc) => typeof tc.shortTitle === 'string' && tc.shortTitle.length > 0 && typeof tc.beginnerCue === 'string' && tc.beginnerCue.length > 0),
      'Every preview topicCard must have shortTitle + beginnerCue'
    );
    assert.ok(
      !previewMyChart.librarySections.some((s) => s.browseCategories?.includes('evergreen_principles') || s.browseCategories?.includes('forecasts')),
      'Preview My Chart must not leak Transit libraries'
    );

    const previewTransits = buildPreviewDiscoverFeed({
      lens: 'transits',
      activeCategory: 'all',
      activeTopicSlug: null,
      viewMode: 'feed',
      searchQuery: '',
      seed: 'strict-preview-seed',
    });
    assert.ok(previewTransits.feedVideos.length >= 2);
    assert.ok(previewTransits.categories.some((c) => c.key === 'evergreen_principles'));
    assert.ok(previewTransits.categories.some((c) => c.key === 'forecasts'));

    const previewAstrology = buildPreviewDiscoverFeed({
      lens: 'astrology',
      activeCategory: 'all',
      activeTopicSlug: null,
      viewMode: 'grid',
      searchQuery: '',
      seed: 'strict-preview-seed',
    });
    assert.ok(previewAstrology.topicCards.length >= 2);

    const previewLibDetail = buildPreviewDiscoverLibraryDetail('vedic-1st-lord-in-12th-house');
    assert.ok(previewLibDetail);
    assert.ok(
      (previewLibDetail!.library.foundationalVideos || []).every((v) => !v.transitScope && v.chartFactLabel?.startsWith('Foundational context')),
      'Preview library Foundational Context must only include pure foundational primers'
    );

    const previewTransitWatch = buildPreviewDiscoverWatch('prev-vid-transit-2');
    assert.ok(previewTransitWatch);
    assert.equal(previewTransitWatch!.chartApplicationFacts.length, 0, 'Preview transit watch must emit 0 chartApplicationFacts');

    // Also verify buildAboutMePillars unit helper consistency across all 3 real charts
    const scorpioPillars = buildAboutMePillars(scorpioFacts);
    assert.equal(scorpioPillars.ascendant.sign, 'Scorpio');
    assert.equal(scorpioPillars.sun.sign, 'Virgo');
    assert.equal(scorpioPillars.moon.sign, 'Cancer');
    assert.equal(scorpioPillars.d9Ascendant.sign, 'Taurus');

    // Verify 14 My Chart categories constant intact & D9 Navamsa strictly after Conjunctions + exact trailing order
    assert.equal(
      VEDIC_BROWSE_CATEGORIES.filter((c) => c.key !== 'learn' && c.key !== 'divisional').length,
      14
    );
    const browseKeys = VEDIC_BROWSE_CATEGORIES.map((c) => c.key);
    assert.ok(
      browseKeys.indexOf('d9') > browseKeys.indexOf('conjunctions'),
      'VEDIC_BROWSE_CATEGORIES must place D9 Navamsa strictly AFTER Conjunctions'
    );
    assert.equal(browseKeys.indexOf('karakas'), browseKeys.indexOf('aspects') + 1);
    assert.equal(browseKeys.indexOf('yogas'), browseKeys.indexOf('karakas') + 1);
    assert.equal(browseKeys.indexOf('special_placements'), browseKeys.indexOf('yogas') + 1);
    assert.equal(browseKeys.indexOf('doshas'), browseKeys.indexOf('special_placements') + 1);
    assert.equal(browseKeys.indexOf('dashas'), browseKeys.indexOf('doshas') + 1);
    assert.ok(
      TOPIC_GROUP_ORDER.indexOf('d9') > TOPIC_GROUP_ORDER.indexOf('conjunctions'),
      'TOPIC_GROUP_ORDER must place D9 Navamsa strictly AFTER Conjunctions'
    );
    assert.ok(
      TOPIC_GROUP_ORDER.indexOf('doshas') > TOPIC_GROUP_ORDER.indexOf('special_placements'),
      'TOPIC_GROUP_ORDER must place Doshas after Special Placements'
    );
    const previewKeys = previewMyChart.categories.map((c) => c.key);
    assert.ok(
      previewKeys.indexOf('d9') > previewKeys.indexOf('conjunctions'),
      'Preview My Chart categories must place D9 Navamsa strictly AFTER Conjunctions'
    );
    assert.ok(
      previewKeys.indexOf('karakas') > previewKeys.indexOf('aspects') &&
        previewKeys.indexOf('karakas') < previewKeys.indexOf('yogas'),
      'Preview My Chart categories must place Karakas between Aspects and Yogas'
    );
    const previewPlanetsCards = previewMyChart.topicCards.filter((tc) => tc.browseCategories?.includes('planets'));
    assert.ok(previewPlanetsCards.length >= 3);
    assert.equal(previewPlanetsCards[0]?.slug, 'vedic-moon-in-1st-house', 'Preview planets must order House 1 first');
    const rahu4Idx = previewPlanetsCards.findIndex((c) => c.slug === 'vedic-rahu-in-4th-house');
    const sat5Idx = previewPlanetsCards.findIndex((c) => c.slug === 'vedic-saturn-in-5th-house');
    assert.ok(rahu4Idx > 0 && sat5Idx > rahu4Idx, 'Preview planets must order House 1 < House 4 < House 5');

    // =========================================================================
    // 4. PHASE A STRICT APPLICABILITY & ORDERING REGRESSIONS
    // =========================================================================
    // 4A. ascendant_nakshatra strict matching (only Natal Ascendant's exact Nakshatra)
    const ascNakshatraCls = classifyVideoDeterministic({
      title: 'Scorpio Ascendant in Anuradha Nakshatra: Deep Willpower',
      description_excerpt: '',
      tags_excerpt: [],
    });
    assert.equal(ascNakshatraCls.applicability.mode, 'exact_all');
    assert.ok(
      ascNakshatraCls.applicability.requiredClauses.some(
        (c) => c.kind === 'ascendant_nakshatra' && c.nakshatra === 'Anuradha'
      ),
      'Classifier must emit strict ascendant_nakshatra clause'
    );
    const pureAscNakshatraCls = classifyVideoDeterministic({
      title: 'Ascendant in Jyeshtha Nakshatra: Depth and Insight',
    });
    assert.equal(pureAscNakshatraCls.applicability.mode, 'exact_all');
    assert.ok(
      pureAscNakshatraCls.applicability.requiredClauses.some(
        (c) => c.kind === 'ascendant_nakshatra' && c.nakshatra === 'Jyeshtha'
      )
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'ascendant_nakshatra', nakshatra: 'Anuradha' }, scorpioFacts),
      true,
      'Scorpio/Anuradha Ascendant must match ascendant_nakshatra=Anuradha'
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'ascendant_nakshatra', nakshatra: 'Vishakha' }, scorpioFacts),
      false,
      'Scorpio/Anuradha Ascendant must reject ascendant_nakshatra=Vishakha'
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'ascendant_nakshatra', nakshatra: 'Jyeshtha' }, scorpioFacts),
      false,
      'Scorpio/Anuradha Ascendant must reject ascendant_nakshatra=Jyeshtha'
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'ascendant_nakshatra', nakshatra: 'Ashlesha' }, scorpioFacts),
      false,
      'Moon Nakshatra (Ashlesha) must NOT satisfy ascendant_nakshatra=Ashlesha when Ascendant is Anuradha'
    );

    // 4B. Jaimini Chara Karakas ({ karaka, planet }) + structuralFlags.doshas
    const doshaChart = {
      ...buildScorpioReferenceChart(),
      structuralFlags: {
        doshas: [
          { name: 'Punarphoo Dosha', active: true },
          { name: 'Kaal Sarp Dosha', active: false },
        ],
      },
    } as unknown as CompiledChartData;
    const doshaFacts = extractVedicChartFacts(doshaChart);
    assert.equal(doshaFacts.atmakaraka, 'Moon');
    assert.equal(doshaFacts.amatyakaraka, 'Saturn');
    assert.equal(doshaFacts.darakaraka, 'Sun');
    assert.ok(doshaFacts.detectedYogaKeys.has('punarphoo-dosha'), 'Active structuralFlags.doshas must be extracted');
    assert.ok(
      !doshaFacts.detectedYogaKeys.has('kaal-sarp-dosha') && !doshaFacts.detectedYogaKeys.has('kaal-sarpa-dosha'),
      'Inactive structuralFlags.doshas must NOT match'
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'jaimini', methodTag: 'atmakaraka', planet: 'Moon' }, doshaFacts),
      true
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'jaimini', methodTag: 'atmakaraka', planet: 'Saturn' }, doshaFacts),
      false
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'yoga_dosha', yogaName: 'Punarphoo Dosha' }, doshaFacts),
      true
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'yoga_dosha', yogaName: 'Kaal Sarp Dosha' }, doshaFacts),
      false
    );

    // 4C. House-sequential ordering (1st -> 12th) + 1st-lordship duplicate chip suppression
    const seqMasterLibs = knowledge_libraries as unknown as Parameters<typeof matchLibrariesToChartFacts>[0];
    const seqMatched = matchLibrariesToChartFacts(seqMasterLibs, doshaFacts, 'vedic');
    const planetOrderHouses = seqMatched
      .filter((m) => m.library.match_spec_json?.kind === 'planet_house')
      .map((m) => Number(m.library.match_spec_json?.house));
    for (let i = 1; i < planetOrderHouses.length; i++) {
      assert.ok(
        planetOrderHouses[i] >= planetOrderHouses[i - 1],
        `Planets must be ordered house-sequentially 1st->12th, got [${planetOrderHouses.join(', ')}]`
      );
    }
    const houseOrderNums = seqMatched
      .filter((m) => m.library.match_spec_json?.kind === 'house')
      .map((m) => Number(m.library.match_spec_json?.house));
    for (let i = 1; i < houseOrderNums.length; i++) {
      assert.ok(
        houseOrderNums[i] >= houseOrderNums[i - 1],
        `Houses must be ordered sequentially 1st->12th, got [${houseOrderNums.join(', ')}]`
      );
    }
    const ascLordAssembled = assembleDiscoveryView({
      matchedLibraries: seqMatched,
      allActiveLibraries: seqMasterLibs,
      videosById: new Map(),
      linksByLibraryId: new Map(),
      facts: doshaFacts,
      watchLaterSet: new Set(),
      favouriteSet: new Set(),
      watchedSet: new Set(),
      lens: 'my_chart',
      activeCategory: 'ascendant',
      activeTopicSlug: null,
      searchQuery: '',
      seed: 'phase-a-dedup',
    });
    const shortTitles = ascLordAssembled.topics.map((t) => t.shortTitle);
    assert.equal(
      new Set(shortTitles).size,
      shortTitles.length,
      `Duplicate topic chip shortTitle detected inside Ascendant category: [${shortTitles.join(', ')}]`
    );

    // 4D. Explore Further links include YouTube Shorts URL + Cosmic Library fail-closed on personal charts
    const linksOut = buildExploreFurtherLinks({ title: 'Virgo Ascendant' });
    assert.ok(
      linksOut.youtubeShortsUrl.includes('youtube.com/results') && linksOut.youtubeShortsUrl.includes('shorts'),
      'buildExploreFurtherLinks must return valid youtubeShortsUrl'
    );
    assert.equal(
      doesVideoSatisfyChart(
        {
          publication_status: 'approved',
          content_channel: 'cosmic_library',
          applicability_json: { version: 1, mode: 'comprehensive_multi', chartScope: 'general', requiredClauses: [] },
          is_short: false,
          is_horoscope_or_ephemeral: false,
        },
        scorpioFacts,
        null,
        null,
        'my_chart',
        'placement'
      ),
      false,
      'cosmic_library / comprehensive_multi must stay excluded from My Chart'
    );
    assert.equal(
      doesVideoSatisfyChart(
        {
          publication_status: 'approved',
          content_channel: 'personal_chart',
          applicability_json: { version: 1, mode: 'comprehensive_multi', chartScope: 'general', requiredClauses: [] },
          is_short: false,
          is_horoscope_or_ephemeral: false,
        },
        scorpioFacts,
        null,
        null,
        'astrology',
        'astrology',
        'manual'
      ),
      true,
      'Manually linked approved video must display inside Cosmic Library regardless of comprehensive_multi predicate'
    );

    // 4E. Phase 3: Comprehensive Classical Yogas (including weak/conditional & all Parivartana types) + Doshas + Legacy Fallback
    // 4E-1: Legacy saved chart without precomputed yogas/scoredYogas/structuralFlags must detect:
    //   - Maha Parivartana (Cancer Lagna: Moon in Taurus H11 & Venus in Cancer H1 -> H11 <-> H1 auspicious exchange)
    //   - Manglik Dosha (Mars in H7 Capricorn, exalted — active with mitigation note)
    //   - Kaal Sarp Dosha (all 7 classical planets strictly inside Rahu 5° -> Ketu 185° arc)
    //   - Guru Chandal + Pitru Dosha (Sun + Jupiter + Rahu in Virgo H3? Wait: Rahu in Aries H10 = 5°, Moon H11=45°, Venus H1=105°, Mercury H2=135°, Sun/Jupiter in Virgo H3=165°/168°? No, H3 from Cancer is Virgo: 5*30+15=165°, Ketu in Libra 185°!)
    //   - Vish Yoga (Saturn in Leo H2 140° + Moon? Or let's test Vish Yoga + Pitru + Guru Chandal on a dedicated chart!)
    const legacyMahaChart = {
      planets: [
        { name: 'Ascendant', longitude: 100, sign: 'Cancer', signIndex: 3, degreeInSign: 10, house: 1 },
        { name: 'Rahu', longitude: 5, sign: 'Aries', signIndex: 0, degreeInSign: 5, house: 10 },
        { name: 'Moon', longitude: 45, sign: 'Taurus', signIndex: 1, degreeInSign: 15, house: 11 }, // Exalted Moon in Venus's sign; Venus in Cancer (Moon's sign) => H11<->H1 Maha Parivartana!
        { name: 'Venus', longitude: 102, sign: 'Cancer', signIndex: 3, degreeInSign: 12, house: 1 },
        { name: 'Saturn', longitude: 135, sign: 'Leo', signIndex: 4, degreeInSign: 15, house: 2 },
        { name: 'Sun', longitude: 162, sign: 'Virgo', signIndex: 5, degreeInSign: 12, house: 3 },
        { name: 'Mercury', longitude: 168, sign: 'Virgo', signIndex: 5, degreeInSign: 18, house: 3 },
        { name: 'Jupiter', longitude: 174, sign: 'Virgo', signIndex: 5, degreeInSign: 24, house: 3 },
        { name: 'Ketu', longitude: 185, sign: 'Libra', signIndex: 6, degreeInSign: 5, house: 4 },
        { name: 'Mars', longitude: 155, sign: 'Virgo', signIndex: 5, degreeInSign: 5, house: 3 }, // Wait: move Mars to Leo/Libra? No, H7 from Cancer is Capricorn (280°), which would cross Ketu! Put Mars in H12 Gemini (75°, inside 5..185) -> Manglik from Lagna (H12)!
      ],
    } as unknown as CompiledChartData;
    // Place Mars in Gemini H12 (75°): inside Rahu 5° -> Ketu 185° arc AND H12 from Lagna (Manglik)!
    (legacyMahaChart.planets[9] as unknown as Record<string, unknown>).longitude = 75;
    (legacyMahaChart.planets[9] as unknown as Record<string, unknown>).sign = 'Gemini';
    (legacyMahaChart.planets[9] as unknown as Record<string, unknown>).signIndex = 2;
    (legacyMahaChart.planets[9] as unknown as Record<string, unknown>).degreeInSign = 15;
    (legacyMahaChart.planets[9] as unknown as Record<string, unknown>).house = 12;

    const legacyMahaFacts = extractVedicChartFacts(legacyMahaChart);
    assert.equal(legacyMahaFacts.hasParivartana, true, 'Legacy chart Maha Parivartana must set hasParivartana');
    assert.ok(legacyMahaFacts.detectedYogaKeys.has('parivartana-maha'), 'Must detect Maha Parivartana Yoga on legacy chart');
    assert.ok(legacyMahaFacts.detectedYogaKeys.has('manglik-dosha'), 'Must detect Manglik / Kuja Dosha from Lagna H12 on legacy chart');
    assert.ok(legacyMahaFacts.detectedYogaKeys.has('kaal-sarp-dosha'), 'Must detect Kaal Sarp Dosha when all 7 planets lie inside Rahu->Ketu arc');
    assert.ok(legacyMahaFacts.detectedYogaKeys.has('budhaditya-yoga'), 'Must detect Budhaditya Yoga on legacy chart');

    // 4E-2: Kahala Parivartana (3rd-house exchange) must NOT falsely trigger 4L-9L 'kahala-yoga',
    // plus Dainya Parivartana (6/8/12 exchange), Vish Yoga, Guru Chandal, Pitru Dosha, Dharma-Karmadhipati, Trikona-in-Kendra, Kendra-in-Trikona, Yogakaraka, Amala Yoga
    const legacyDainyaAndDoshaChart = {
      planets: [
        // Aries Lagna (idx 0): Saturn is 10L/11L; Jupiter is 9L/12L; Venus is 2L/7L; Mars is 1L/8L; Sun is 5L; Moon is 4L
        { name: 'Ascendant', longitude: 15, sign: 'Aries', signIndex: 0, degreeInSign: 15, house: 1 },
        // Kahala Parivartana (H3 Gemini <-> H10 Capricorn): Mercury (3L) in Capricorn (H10), Saturn (10L) in Gemini (H3)
        // Wait: test Kahala Parivartana separately below so Dainya vs Kahala stays distinct, OR put both!
        // Here let's test: Sun (5L) + Jupiter (9L) + Rahu in Libra (H7) -> Trikona Lord in Kendra (5L in H7, 9L in H7), Guru Chandal, Pitru Dosha!
        { name: 'Sun', longitude: 192, sign: 'Libra', signIndex: 6, degreeInSign: 12, house: 7 },
        { name: 'Jupiter', longitude: 195, sign: 'Libra', signIndex: 6, degreeInSign: 15, house: 7 },
        { name: 'Rahu', longitude: 198, sign: 'Libra', signIndex: 6, degreeInSign: 18, house: 7 },
        { name: 'Ketu', longitude: 18, sign: 'Aries', signIndex: 0, degreeInSign: 18, house: 1 },
        // Vish Yoga (Saturn + Moon in Cancer H4) -> Moon is 4L in H4 (Kendra), Saturn in H4
        { name: 'Moon', longitude: 104, sign: 'Cancer', signIndex: 3, degreeInSign: 14, house: 4 },
        { name: 'Saturn', longitude: 108, sign: 'Cancer', signIndex: 3, degreeInSign: 18, house: 4 },
        // Dainya Parivartana: Mars (1L/8L) in Virgo H6 (165°) and Mercury (6L) in Scorpio H8 (225°) -> H6 <-> H8 exchange!
        { name: 'Mars', longitude: 165, sign: 'Virgo', signIndex: 5, degreeInSign: 15, house: 6 },
        { name: 'Mercury', longitude: 225, sign: 'Scorpio', signIndex: 7, degreeInSign: 15, house: 8 },
        // Venus (7L) in Capricorn H10 (285°) -> Kendra Lord in Kendra + Natural Benefic in 10th from Lagna -> Amala Yoga!
        { name: 'Venus', longitude: 285, sign: 'Capricorn', signIndex: 9, degreeInSign: 15, house: 10 },
      ],
    } as unknown as CompiledChartData;

    const legacyDoshaFacts = extractVedicChartFacts(legacyDainyaAndDoshaChart);
    assert.ok(legacyDoshaFacts.detectedYogaKeys.has('parivartana-dainya'), 'Must detect Dainya Parivartana (H6<->H8)');
    assert.ok(legacyDoshaFacts.detectedYogaKeys.has('vish-yoga'), 'Must detect Vish Yoga (Saturn + Moon in Cancer)');
    assert.ok(legacyDoshaFacts.detectedYogaKeys.has('guru-chandal-yoga'), 'Must detect Guru Chandal (Jupiter + Rahu)');
    assert.ok(legacyDoshaFacts.detectedYogaKeys.has('pitru-dosha'), 'Must detect Pitru Dosha (Sun + Rahu)');
    assert.ok(legacyDoshaFacts.detectedYogaKeys.has('trikona-lord-in-kendra'), 'Must detect Trikona Lord in Kendra (5L Sun / 9L Jupiter in H7)');
    assert.ok(legacyDoshaFacts.detectedYogaKeys.has('amala-yoga'), 'Must detect Amala Yoga (Venus in H10)');
    assert.ok(!legacyDoshaFacts.detectedYogaKeys.has('manglik-dosha'), 'Mars in H6 from Lagna and H3 from Moon must NOT trigger Manglik');

    // 4E-3: Kahala Parivartana (3rd-house exchange) vs 4L-9L Kahala Yoga collision guard + Dharma-Karmadhipati + Kendra Lord in Trikona + Yogakaraka
    const kahalaParivartanaChart = {
      planets: [
        // Aries Lagna (idx 0): 3L Mercury in Taurus H2 (Venus's sign), 2L Venus in Gemini H3 (Mercury's sign) -> Kahala Parivartana!
        // Note: 4L Moon in H2 Taurus, 9L Jupiter in H1 Aries -> Moon-Jup distance = 2nd, NOT mutual Kendra, so 4L-9L 'kahala-yoga' must NOT trigger!
        { name: 'Ascendant', longitude: 10, sign: 'Aries', signIndex: 0, degreeInSign: 10, house: 1 },
        { name: 'Mercury', longitude: 40, sign: 'Taurus', signIndex: 1, degreeInSign: 10, house: 2 },
        { name: 'Venus', longitude: 70, sign: 'Gemini', signIndex: 2, degreeInSign: 10, house: 3 },
        { name: 'Moon', longitude: 50, sign: 'Taurus', signIndex: 1, degreeInSign: 20, house: 2 },
        // Libra Lagna? No, keep Aries Lagna; let's put 9L Jupiter & 10L Saturn in Sagittarius H9 (Dharma-Karmadhipati + Kendra Lord 10L in Trikona H9!)
        { name: 'Jupiter', longitude: 250, sign: 'Sagittarius', signIndex: 8, degreeInSign: 10, house: 9 },
        { name: 'Saturn', longitude: 254, sign: 'Sagittarius', signIndex: 8, degreeInSign: 14, house: 9 },
        { name: 'Sun', longitude: 125, sign: 'Leo', signIndex: 4, degreeInSign: 5, house: 5 },
        { name: 'Mars', longitude: 15, sign: 'Aries', signIndex: 0, degreeInSign: 15, house: 1 },
        { name: 'Rahu', longitude: 310, sign: 'Aquarius', signIndex: 10, degreeInSign: 10, house: 11 },
        { name: 'Ketu', longitude: 130, sign: 'Leo', signIndex: 4, degreeInSign: 10, house: 5 },
      ],
    } as unknown as CompiledChartData;

    const kahalaFacts = extractVedicChartFacts(kahalaParivartanaChart);
    assert.ok(kahalaFacts.detectedYogaKeys.has('parivartana-kahala'), 'Must detect Kahala Parivartana Yoga (H2<->H3)');
    assert.ok(!kahalaFacts.detectedYogaKeys.has('kahala-yoga'), 'Kahala Parivartana must NOT collide with 4L-9L kahala-yoga');
    assert.ok(kahalaFacts.detectedYogaKeys.has('dharma-karmadhipati-yoga'), 'Must detect Dharma-Karmadhipati Yoga (9L Jupiter + 10L Saturn)');
    assert.ok(kahalaFacts.detectedYogaKeys.has('kendra-lord-in-trikona'), 'Must detect Kendra Lord in Trikona (10L Saturn in H9)');
    assert.ok(!kahalaFacts.detectedYogaKeys.has('adhi-yoga'), 'Dharma-Karmadhipati must NOT falsely trigger adhi-yoga');
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'yoga_dosha', yogaName: 'Chandra Mangala Yoga' }, { ...kahalaFacts, detectedYogaKeys: new Set(['chandra-mangala-yoga']) }),
      true
    );
    assert.equal(
      evaluateClauseAgainstChart({ kind: 'yoga_dosha', yogaName: 'Manglik Dosha' }, { ...kahalaFacts, detectedYogaKeys: new Set(['chandra-mangala-yoga']) }),
      false,
      'Chandra Mangala Yoga must NOT falsely satisfy Manglik Dosha'
    );

    // Verify new taxonomy routing: Parivartana variants -> yogas, Papakartari Dosha -> doshas
    const taxBySlug = new Map(buildMasterAstrologicalTaxonomy().map((l) => [l.slug, l]));
    for (const slug of [
      'vedic-yoga-parivartana-maha',
      'vedic-yoga-parivartana-kahala',
      'vedic-yoga-parivartana-dainya',
      'vedic-yoga-trikona-lord-in-kendra',
      'vedic-yoga-kendra-lord-in-trikona',
      'vedic-yoga-yogakaraka-yoga',
      'vedic-yoga-papakartari-dosha',
    ]) {
      assert.ok(taxBySlug.has(slug), `Master taxonomy missing Phase 3 library "${slug}"`);
    }
    assert.equal(isDoshaLibraryOrSlug(taxBySlug.get('vedic-yoga-parivartana-dainya')!), false, 'Dainya Parivartana stays in Yogas tab');
    assert.equal(isDoshaLibraryOrSlug(taxBySlug.get('vedic-yoga-papakartari-dosha')!), true, 'Papakartari Dosha routes to Doshas tab');

    console.log(
      JSON.stringify(
        {
          status: 'PASS',
          suite: 'Strict-Knowledge-Applicability-E2E',
          catalogVideosBenchmarked: videos.length,
          avgWarmReadAndAssemblyMs: Number(avgWarmMs.toFixed(3)),
          fullCatalogScansOnRead: mockEnv.getFullVideoScanCount(),
          allReportedBugCasesVerified: caseSpecs.length,
        },
        null,
        2
      )
    );
  } finally {
    setSupabaseAdminOverrideForTest(null);
    clearVerifiedTokenCacheForTests();
    invalidateAllPlatformCaches();
    invalidateKnowledgeCatalogCache();
  }
}

runTests().catch((err) => {
  console.error('❌ Strict applicability verification failed:', err);
  process.exit(1);
});
