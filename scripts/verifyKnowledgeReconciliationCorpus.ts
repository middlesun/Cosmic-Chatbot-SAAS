/**
 * Offline Pre-Phase-1 Broken Corpus Simulation & Phase 2 Native Retrieval Parity Proof
 * (Sub-Phase 4.3)
 *
 * SAFETY BOUNDARY:
 * - STRICTLY ZERO live Supabase writes, ZERO live SQL migrations, ZERO paid API calls,
 *   and ZERO deployments. Runs 100% offline in memory.
 *
 * Usage:
 *   npx tsx scripts/verifyKnowledgeReconciliationCorpus.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  buildLibraryDetailResponse,
  invalidateKnowledgeCatalogCache,
  loadChartTargetedCatalog,
} from '../server/services/knowledgeCatalogService';
import {
  assembleDiscoveryView,
  doesVideoSatisfyChart,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  type ExtractedVedicChartFacts,
} from '../server/services/knowledgeProfileMatcher';
import { compileBirthChartLocalDeterministicFallback } from '../server/services/chartCompiler';

interface CorpusMockStore {
  users: Array<Record<string, unknown>>;
  profiles: Array<Record<string, unknown>>;
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_source_videos: Array<Record<string, unknown>>;
  knowledge_user_collections: Array<Record<string, unknown>>;
}

interface WriteCounter {
  inserts: number;
  upserts: number;
  updates: number;
  deletes: number;
  rpcs: number;
  totalWrites: () => number;
  reset: () => void;
}

function createCorpusMockSupabase(store: CorpusMockStore): {
  client: SupabaseClient;
  spy: WriteCounter;
} {
  const spy: WriteCounter = {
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

    constructor(private table: keyof CorpusMockStore) {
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
      return new QueryBuilder(table as keyof CorpusMockStore);
    },
    rpc() {
      spy.rpcs += 1;
      return Promise.resolve({ data: null, error: null });
    },
  } as unknown as SupabaseClient;

  return { client, spy };
}

function buildSeededLibraries() {
  return buildMasterAstrologicalTaxonomy().map((def, idx) => ({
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
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  }));
}

function buildCorruptedPrePhase1Corpus(libIdBySlug: Map<string, string>) {
  const idOf = (slug: string): string => {
    const id = libIdBySlug.get(slug);
    assert.ok(id, `Expected taxonomy slug in catalog: ${slug}`);
    return id;
  };

  const vid = (
    idx: number,
    overrides: Record<string, unknown> & { youtube_video_id: string; title: string }
  ): Record<string, unknown> => ({
    id: `50000000-0000-4000-8000-${String(idx).padStart(12, '0')}`,
    thumbnail_url: `https://i.ytimg.com/vi/${overrides.youtube_video_id}/hqdefault.jpg`,
    duration_sec: 540,
    channel_id: `ch_${idx}`,
    channel_title: `Jyotish Channel ${idx}`,
    published_at: '2025-03-01T00:00:00.000Z',
    embeddable: true,
    yt_availability: 'ok',
    description_excerpt: '',
    tags_excerpt: [],
    language: 'en',
    is_short: false,
    is_horoscope_or_ephemeral: false,
    editorial_notes: '',
    editorial_manual_lock: false,
    created_at: '2025-06-01T00:00:00.000Z',
    updated_at: '2025-06-01T00:00:00.000Z',
    ...overrides,
  });

  // All 12 required Pre-Phase-1 broken families + extra legacy rows (28 total -> 2 batches of 25+3)
  const videos: Array<Record<string, unknown>> = [
    // 1. 3-planet conjunction previously single-clause Sun & wrongly linked to generic Sun + Sun-Venus
    vid(1, {
      youtube_video_id: 'pre_3conj',
      title: 'Sun Venus and Mercury Conjunction in Vedic Astrology',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy single-planet match' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet', divisionalChart: 'D1', planet: 'Sun' }],
      },
      content_channel: 'personal_chart',
    }),
    // 2. Conjunction + house previously missing house: 12 clause
    vid(2, {
      youtube_video_id: 'pre_conj_h12',
      title: 'Sun and Venus Conjunction in 12th House',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy conjunction missing house clause' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'conjunction', divisionalChart: 'D1', planets: ['Sun', 'Venus'] }],
      },
      content_channel: 'personal_chart',
    }),
    // 3a. Planet in sign + house (Moon in Taurus in 8th House) previously missing 8th house clause
    vid(3, {
      youtube_video_id: 'pre_moon_t8',
      title: 'Moon in Taurus in 8th House',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy partial planet_sign only' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet_sign', divisionalChart: 'D1', planet: 'Moon', sign: 'Taurus' }],
      },
      content_channel: 'personal_chart',
    }),
    // 3b. Planet in sign + house (Sun in Aries in 10th House) previously missing sign: Aries clause
    vid(4, {
      youtube_video_id: 'pre_sun_a10',
      title: 'Sun in Aries in 10th House',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy partial planet_house only' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet_house', divisionalChart: 'D1', planet: 'Sun', house: 10 }],
      },
      content_channel: 'personal_chart',
    }),
    // 4. Ascendant + Planet previously missing Ascendant: Scorpio & wrongly linked to bare Ascendant
    vid(5, {
      youtube_video_id: 'pre_sat1_sc',
      title: 'Saturn in 1st House for Scorpio Ascendant',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy dropped Scorpio Ascendant clause' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet_house', divisionalChart: 'D1', planet: 'Saturn', house: 1 }],
      },
      content_channel: 'personal_chart',
    }),
    // 5. Lordship + sign previously dropping Capricorn sign clause
    vid(6, {
      youtube_video_id: 'pre_4l_5h_cap',
      title: '4th Lord in 5th House in Capricorn',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy dropped Capricorn sign' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'house_lordship', divisionalChart: 'D1', lordOfHouse: 4, inHouse: 5 }],
      },
      content_channel: 'personal_chart',
    }),
    // 6a. Divisional placement (Venus in Libra in D9 Navamsa) previously corrupted as D1 Venus in Libra
    vid(7, {
      youtube_video_id: 'pre_d9_ven_lib',
      title: 'Venus in Libra in D9 Navamsa',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy leaked into D1 Venus in Libra' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet_sign', divisionalChart: 'D1', planet: 'Venus', sign: 'Libra' }],
      },
      content_channel: 'personal_chart',
    }),
    // 6b. Cross-varga (D1 1st Lord in 7th House in D9 Navamsa) previously misclassified as D9 Ascendant Lord
    vid(8, {
      youtube_video_id: 'pre_cv_1l_d9_7',
      title: '1st Lord in 7th House in D9 Navamsa',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy conflated D1->D9 with D9 Asc Lord' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D9',
        requiredClauses: [{ kind: 'divisional_lordship', divisionalChart: 'D9', lordOfHouse: 1, inHouse: 7 }],
      },
      content_channel: 'personal_chart',
    }),
    // 6c. Pure D9 Ascendant Lord (D9 Ascendant Lord in 1st House) previously corrupted as null/D1
    vid(9, {
      youtube_video_id: 'pre_d9_1l_1h',
      title: 'D9 Ascendant Lord in 1st House',
      publication_status: 'needs_review',
      classification_status: 'unmatched',
      classification_evidence_json: { explanation: 'Legacy unmatched D9 lordship' },
      applicability_json: null,
      content_channel: 'personal_chart',
    }),
    // 7. Dasha specificity (Jupiter Mahadasha with Saturn Antardasha) previously linked to standalone Jupiter MD
    vid(10, {
      youtube_video_id: 'pre_jup_sat_ad',
      title: 'Jupiter Mahadasha with Saturn Antardasha',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy collapsed AD into MD' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'mahadasha', divisionalChart: 'D1', dashaPlanet: 'Jupiter' }],
      },
      content_channel: 'personal_chart',
    }),
    // 8. Nakshatra specificity (Mars in Ashwini Nakshatra) previously linked to standalone Ashwini + has manual link!
    vid(11, {
      youtube_video_id: 'pre_mars_ashw',
      title: 'Mars in Ashwini Nakshatra',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy collapsed planet_nakshatra into bare nakshatra' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'nakshatra', divisionalChart: 'D1', nakshatra: 'Ashwini' }],
      },
      content_channel: 'personal_chart',
    }),
    // 9. Dignity + house (Exalted Jupiter in 9th House) previously missing house: 9 clause
    vid(12, {
      youtube_video_id: 'pre_ex_jup_9',
      title: 'Exalted Jupiter in 9th House',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy dropped 9th house from exalted Jupiter' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'condition', divisionalChart: 'D1', planet: 'Jupiter', condition: 'exaltation' }],
      },
      content_channel: 'personal_chart',
    }),
    // 10a. Transit forecast mis-tagged as vedic_natal & needs_review
    vid(13, {
      youtube_video_id: 'pre_tr_fc_26',
      title: 'Jupiter Transit May 2026 Forecast',
      publication_status: 'needs_review',
      classification_status: 'unmatched',
      classification_evidence_json: { explanation: 'Legacy unmatched forecast' },
      applicability_json: null,
      content_channel: 'vedic_natal',
    }),
    // 10b. Transit evergreen mis-tagged as vedic_natal
    vid(14, {
      youtube_video_id: 'pre_tr_evg',
      title: 'How Saturn Transit Works in Vedic Astrology',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy mistagged as natal' },
      applicability_json: null,
      content_channel: 'vedic_natal',
    }),
    // 11a. Generic entity concept: Sun in Vedic Astrology
    vid(15, {
      youtube_video_id: 'pre_gen_sun',
      title: 'Sun in Vedic Astrology',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy wrongly linked to Sun in 1st house' },
      applicability_json: null,
      content_channel: 'vedic_natal',
    }),
    // 11b. Generic entity concept: Ashwini Nakshatra Explained
    vid(16, {
      youtube_video_id: 'pre_gen_ashw',
      title: 'Ashwini Nakshatra Explained',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy mistagged channel' },
      applicability_json: null,
      content_channel: 'vedic_natal',
    }),
    // 11c. Generic entity concept: Birth Chart Basics for Beginners
    vid(17, {
      youtube_video_id: 'pre_gen_basics',
      title: 'Birth Chart Basics for Beginners',
      publication_status: 'classified',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Legacy mistagged channel' },
      applicability_json: null,
      content_channel: 'vedic_natal',
    }),
    // 12. Locked video (editorial_manual_lock = true) MUST remain untouched
    vid(18, {
      youtube_video_id: 'pre_locked_ed',
      title: 'Curated Editor Special Dossier',
      publication_status: 'approved',
      classification_status: 'clear',
      classification_evidence_json: { explanation: 'Curated manually by editorial team' },
      applicability_json: {
        version: 1,
        mode: 'exact_all',
        chartScope: 'D1',
        requiredClauses: [{ kind: 'planet', divisionalChart: 'D1', planet: 'Sun' }],
        predicateSummary: 'Editor Locked Custom Predicate',
      },
      content_channel: 'personal_chart',
      editorial_manual_lock: true,
    }),
  ];

  // Add 10 realistic pre-Phase-1 legacy rows (ids 19..28) so total=28 exercises pagination at limit=25
  const extraCorruptedTitles = [
    'Venus in Taurus in 7th House',
    'Mercury in Gemini in 11th House',
    'Ketu in 4th House for Leo Ascendant',
    '7th Lord in 10th House in Aries',
    'Mars in Rohini Nakshatra',
    'Debilitated Saturn in 6th House',
    'Moon and Rahu Conjunction in 5th House',
    'Sun in D10 Dashamsa',
    'Saturn Mahadasha with Mercury Antardasha',
    'Rahu Transit July 2026 Forecast',
  ];
  extraCorruptedTitles.forEach((title, idx) => {
    videos.push(
      vid(19 + idx, {
        youtube_video_id: `pre_ext_${idx + 1}`,
        title,
        publication_status: 'classified',
        classification_status: 'clear',
        classification_evidence_json: { explanation: 'Pre-Phase-1 un-backfilled' },
        applicability_json: null,
        content_channel: 'vedic_natal',
      })
    );
  });

  // Pre-Phase-1 polluted links
  const links: Array<Record<string, unknown>> = [
    // Vid 1: wrongly linked to generic Sun & Sun+Venus
    { video_id: videos[0].id, library_id: idOf('vedic-planet-sun'), assignment_source: 'deterministic', is_locked_by_editor: false },
    { video_id: videos[0].id, library_id: idOf('vedic-conjunction-sun-venus'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 2: linked to Sun+Venus (kept, now guarded by applicability house:12!)
    { video_id: videos[1].id, library_id: idOf('vedic-conjunction-sun-venus'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 3: linked only to Moon in Taurus (missing Moon in 8th House!)
    { video_id: videos[2].id, library_id: idOf('vedic-moon-in-taurus'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 4: linked only to Sun in 10th House (missing Sun in Aries!)
    { video_id: videos[3].id, library_id: idOf('vedic-sun-in-10th-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 5: linked to Saturn in 1st AND wrongly linked to bare Scorpio Ascendant
    { video_id: videos[4].id, library_id: idOf('vedic-saturn-in-1st-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    { video_id: videos[4].id, library_id: idOf('vedic-ascendant-scorpio'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 6: linked to 4th Lord in 5th House
    { video_id: videos[5].id, library_id: idOf('vedic-4th-lord-in-5th-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 7: wrongly linked to D1 Venus in Libra
    { video_id: videos[6].id, library_id: idOf('vedic-venus-in-libra'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 8: wrongly linked to D9 Ascendant Lord in 7th House
    { video_id: videos[7].id, library_id: idOf('vedic-d9-ascendant-lord-in-7th-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 9: wrongly linked to D1 1st Lord in 1st House
    { video_id: videos[8].id, library_id: idOf('vedic-1st-lord-in-1st-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 10: wrongly linked to standalone Jupiter Mahadasha
    { video_id: videos[9].id, library_id: idOf('vedic-mahadasha-jupiter'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 11: wrongly linked to standalone Ashwini Nakshatra + has manual locked link to Mars!
    { video_id: videos[10].id, library_id: idOf('vedic-nakshatra-ashwini'), assignment_source: 'deterministic', is_locked_by_editor: false },
    { video_id: videos[10].id, library_id: idOf('vedic-planet-mars'), assignment_source: 'manual', is_locked_by_editor: true },
    // Vid 12: linked only to Exalted Jupiter (missing Jupiter in 9th)
    { video_id: videos[11].id, library_id: idOf('vedic-condition-exalted-jupiter'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 13: wrongly linked to Jupiter planet
    { video_id: videos[12].id, library_id: idOf('vedic-planet-jupiter'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 14: wrongly linked to Saturn in 1st house
    { video_id: videos[13].id, library_id: idOf('vedic-saturn-in-1st-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 15: wrongly linked to Sun in 1st house
    { video_id: videos[14].id, library_id: idOf('vedic-sun-in-1st-house'), assignment_source: 'deterministic', is_locked_by_editor: false },
    // Vid 18: locked video link
    { video_id: videos[17].id, library_id: idOf('vedic-planet-sun'), assignment_source: 'manual', is_locked_by_editor: true },
  ];

  // Ensure each link has standard fields expected by catalog loader
  const normalizedLinks = links.map((l) => ({
    teaching_scope: 'direct',
    condition_json: {},
    editorial_rank: 100,
    is_recommended_start: false,
    timestamps_json: [],
    ...l,
  }));

  return { videos, links: normalizedLinks };
}

function makeBaseChartFacts(overrides: Partial<ExtractedVedicChartFacts>): ExtractedVedicChartFacts {
  return {
    ascendantSign: 'Libra',
    ascendantSignIndex: 6,
    ascendantNakshatra: 'Swati',
    ascendantPada: 1,
    ascendantLord: 'Venus',
    ascendantLordHouse: 12,
    ascendantIsGandanta: false,
    sunSign: 'Virgo',
    sunHouse: 12,
    moonSign: 'Taurus',
    moonHouse: 8,
    moonNakshatra: 'Rohini',
    planets: [],
    houseSigns: new Map(),
    houseLordPlacements: [],
    conjunctions: new Set(),
    planetAspectsHouse: new Set(),
    planetAspectsPlanet: new Set(),
    retrogradePlanets: new Set(),
    combustPlanets: new Set(),
    vargottamaPlanets: new Set(),
    gandantaPlanets: new Set(),
    pushkaraNavamshaPlanets: new Set(),
    pushkaraBhagaPlanets: new Set(),
    mrityuBhagaPlanets: new Set(),
    grahaYuddhaPlanets: new Set(),
    neechaBhangaPlanets: new Set(),
    exaltedPlanets: new Set(),
    debilitatedPlanets: new Set(),
    ownSignPlanets: new Set(),
    planetaryAvasthas: new Map(),
    mutualAspects: new Set(),
    parivartanaPairs: new Set(),
    hasParivartana: false,
    yogakarakaPlanets: new Set(),
    functionalBeneficPlanets: new Set(),
    functionalMaleficPlanets: new Set(),
    marakaPlanets: new Set(),
    badhakaPlanets: new Set(),
    atmakaraka: null,
    amatyakaraka: null,
    darakaraka: null,
    detectedYogaKeys: new Set(),
    detectedYogaTitles: new Map(),
    d9AscendantSign: 'Libra',
    d9AscendantSignIndex: 6,
    d9AscendantLordHouse: 1,
    d9HouseLordships: [{ lordOfHouse: 1, lordPlanet: 'Venus', inHouse: 1, inSign: 'Libra' }],
    d9Conjunctions: new Set(),
    d9Placements: [],
    d10Placements: [],
    allVargaPlacements: new Map(),
    d1LordInVargaHouse: [],
    vargaLordD1Nakshatra: [],
    karakaPlacements: [],
    factRefs: new Set(),
    currentMahadasha: 'Jupiter',
    currentAntardasha: 'Saturn',
    currentDashaLabel: 'Jupiter–Saturn',
    ...overrides,
  };
}

function buildTestCharts() {
  // Chart Alpha: Libra Ascendant — matches Sun+Venus+Mercury in 12th, Moon in Taurus in 8th,
  // Mars in Ashwini, D9 Venus in Libra, D9 Ascendant Lord in 1st, Jupiter MD / Saturn AD.
  // Does NOT match Scorpio Ascendant, Exalted Jupiter in 9th (here Jupiter is in 10th), or 4th Lord in 5th in Capricorn.
  const chartAlpha = makeBaseChartFacts({
    ascendantSign: 'Libra',
    ascendantSignIndex: 6,
    ascendantLord: 'Venus',
    ascendantLordHouse: 12,
    sunSign: 'Virgo',
    sunHouse: 12,
    moonSign: 'Taurus',
    moonHouse: 8,
    planets: [
      { name: 'Sun', sign: 'Virgo', signIndex: 5, house: 12, degreeInSign: 10, nakshatra: 'Hasta', pada: 1, dignity: 'neutral', isRetrograde: false },
      { name: 'Venus', sign: 'Virgo', signIndex: 5, house: 12, degreeInSign: 14, nakshatra: 'Hasta', pada: 2, dignity: 'debilitated', isRetrograde: false },
      { name: 'Mercury', sign: 'Virgo', signIndex: 5, house: 12, degreeInSign: 18, nakshatra: 'Hasta', pada: 3, dignity: 'exalted', isRetrograde: false },
      { name: 'Moon', sign: 'Taurus', signIndex: 1, house: 8, degreeInSign: 12, nakshatra: 'Rohini', pada: 1, dignity: 'exalted', isRetrograde: false },
      { name: 'Mars', sign: 'Aries', signIndex: 0, house: 7, degreeInSign: 5, nakshatra: 'Ashwini', pada: 2, dignity: 'own_sign', isRetrograde: false },
      { name: 'Jupiter', sign: 'Cancer', signIndex: 3, house: 10, degreeInSign: 6, nakshatra: 'Pushya', pada: 1, dignity: 'exalted', isRetrograde: false },
      { name: 'Saturn', sign: 'Libra', signIndex: 6, house: 1, degreeInSign: 20, nakshatra: 'Vishakha', pada: 1, dignity: 'exalted', isRetrograde: false },
    ],
    conjunctions: new Set(['Mercury|Sun', 'Sun|Venus', 'Mercury|Venus']),
    exaltedPlanets: new Set(['Jupiter', 'Saturn', 'Mercury', 'Moon']),
    debilitatedPlanets: new Set(['Venus']),
    ownSignPlanets: new Set(['Mars']),
    d9Placements: [{ planet: 'Venus', house: 1, sign: 'Libra', signIndex: 6 }],
    allVargaPlacements: new Map([['D9', [{ planet: 'Venus', house: 1, sign: 'Libra', signIndex: 6 }]]]),
    d9AscendantSign: 'Libra',
    d9AscendantLordHouse: 1,
    d9HouseLordships: [{ lordOfHouse: 1, lordPlanet: 'Venus', inHouse: 1, inSign: 'Libra' }],
    currentMahadasha: 'Jupiter',
    currentAntardasha: 'Saturn',
    currentDashaLabel: 'Jupiter–Saturn',
  });

  // Chart Beta: Scorpio Ascendant — matches Saturn in 1st for Scorpio Ascendant, Exalted Jupiter in 9th,
  // D1 1st Lord in 7th in D9 (cross-varga), D1 Venus in Libra (NOT D9!).
  // Contrasts cleanly: Sun+Venus in House 5 (NOT 12th, NO Mercury), Moon in Taurus in House 7 (NOT 8th),
  // D9 Ascendant Lord in House 4 (NOT 1st), Jupiter MD / Venus AD (NOT Saturn AD).
  const chartBeta = makeBaseChartFacts({
    ascendantSign: 'Scorpio',
    ascendantSignIndex: 7,
    ascendantLord: 'Mars',
    ascendantLordHouse: 3,
    sunSign: 'Pisces',
    sunHouse: 5,
    moonSign: 'Taurus',
    moonHouse: 7,
    planets: [
      { name: 'Sun', sign: 'Pisces', signIndex: 11, house: 5, degreeInSign: 8, nakshatra: 'Uttara Bhadrapada', pada: 2, dignity: 'neutral', isRetrograde: false },
      { name: 'Venus', sign: 'Libra', signIndex: 6, house: 12, degreeInSign: 12, nakshatra: 'Swati', pada: 2, dignity: 'own_sign', isRetrograde: false },
      { name: 'Moon', sign: 'Taurus', signIndex: 1, house: 7, degreeInSign: 15, nakshatra: 'Rohini', pada: 2, dignity: 'exalted', isRetrograde: false },
      { name: 'Saturn', sign: 'Scorpio', signIndex: 7, house: 1, degreeInSign: 10, nakshatra: 'Anuradha', pada: 3, dignity: 'enemy', isRetrograde: false },
      { name: 'Jupiter', sign: 'Cancer', signIndex: 3, house: 9, degreeInSign: 5, nakshatra: 'Pushya', pada: 1, dignity: 'exalted', isRetrograde: false },
    ],
    conjunctions: new Set(['Sun|Venus']),
    exaltedPlanets: new Set(['Jupiter', 'Moon']),
    ownSignPlanets: new Set(['Venus']),
    d9Placements: [{ planet: 'Venus', house: 3, sign: 'Aries', signIndex: 0 }],
    allVargaPlacements: new Map([['D9', [{ planet: 'Venus', house: 3, sign: 'Aries', signIndex: 0 }]]]),
    d9AscendantSign: 'Aquarius',
    d9AscendantLordHouse: 4,
    d9HouseLordships: [{ lordOfHouse: 1, lordPlanet: 'Saturn', inHouse: 4, inSign: 'Taurus' }],
    d1LordInVargaHouse: [
      {
        d1House: 1,
        lordPlanet: 'Mars',
        varga: 'D9',
        vargaHouse: 7,
        vargaSign: 'Leo',
        indexKey: '1|D9|7',
        factRef: 'D1:H1->D9:H7',
      },
    ],
    currentMahadasha: 'Jupiter',
    currentAntardasha: 'Venus',
    currentDashaLabel: 'Jupiter–Venus',
  });

  // Chart Gamma: Virgo Ascendant (5th house = Capricorn -> 4th lord Jupiter in 5th in Capricorn!)
  const chartGamma = makeBaseChartFacts({
    ascendantSign: 'Virgo',
    ascendantSignIndex: 5,
    ascendantLord: 'Mercury',
    ascendantLordHouse: 8,
    sunSign: 'Aries',
    sunHouse: 8, // Sun is in Aries in 8th (NOT 10th)
    planets: [
      { name: 'Sun', sign: 'Aries', signIndex: 0, house: 8, degreeInSign: 10, nakshatra: 'Ashwini', pada: 3, dignity: 'exalted', isRetrograde: false },
      { name: 'Jupiter', sign: 'Capricorn', signIndex: 9, house: 5, degreeInSign: 12, nakshatra: 'Shravana', pada: 1, dignity: 'debilitated', isRetrograde: false },
    ],
    houseLordPlacements: [{ lordOfHouse: 4, lordPlanet: 'Jupiter', inHouse: 5 }],
    houseSigns: new Map([
      [1, 'Virgo'],
      [4, 'Sagittarius'],
      [5, 'Capricorn'],
      [8, 'Aries'],
    ]),
    exaltedPlanets: new Set(['Sun']),
    debilitatedPlanets: new Set(['Jupiter']),
    currentMahadasha: 'Mercury',
    currentAntardasha: 'Ketu',
    currentDashaLabel: 'Mercury–Ketu',
  });

  const chartDelta = makeBaseChartFacts({
    ascendantSign: 'Cancer',
    ascendantSignIndex: 3,
    ascendantLord: 'Moon',
    ascendantLordHouse: 4,
    sunSign: 'Aries',
    sunHouse: 10, // Matches Sun in Aries in 10th House!
    planets: [
      { name: 'Sun', sign: 'Aries', signIndex: 0, house: 10, degreeInSign: 10, nakshatra: 'Ashwini', pada: 3, dignity: 'exalted', isRetrograde: false },
      { name: 'Jupiter', sign: 'Pisces', signIndex: 11, house: 9, degreeInSign: 12, nakshatra: 'Revati', pada: 1, dignity: 'own_sign', isRetrograde: false },
    ],
    houseLordPlacements: [{ lordOfHouse: 4, lordPlanet: 'Venus', inHouse: 2 }],
    houseSigns: new Map([
      [1, 'Cancer'],
      [4, 'Libra'],
      [5, 'Scorpio'],
      [10, 'Aries'],
    ]),
    exaltedPlanets: new Set(['Sun']),
    ownSignPlanets: new Set(['Jupiter']),
    currentMahadasha: 'Sun',
    currentAntardasha: 'Moon',
    currentDashaLabel: 'Sun–Moon',
  });

  // Also compile a real deterministic birth chart end-to-end
  const compiledReal = compileBirthChartLocalDeterministicFallback({
    name: 'Parity Seed',
    birthDate: '1991-04-20',
    birthTime: '06:30:00',
    birthCity: 'Jaipur',
    birthCountry: 'India',
    latitude: 26.9124,
    longitude: 75.7873,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });
  const chartReal = extractVedicChartFacts(compiledReal.chartJson, null);

  return { chartAlpha, chartBeta, chartGamma, chartDelta, chartReal };
}

async function runTests() {
  console.log('[Verify 4.3] Starting Pre-Phase-1 Broken Corpus Simulation & Phase 2 Parity Proof...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();
  invalidateKnowledgeCatalogCache();

  const libraries = buildSeededLibraries();
  const libIdBySlug = new Map(libraries.map((l) => [String(l.slug), String(l.id)]));
  const idOf = (slug: string) => libIdBySlug.get(slug)!;

  const corpus = buildCorruptedPrePhase1Corpus(libIdBySlug);
  const store: CorpusMockStore = {
    users: [{ id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true }],
    profiles: [],
    platform_settings: [],
    knowledge_libraries: libraries,
    knowledge_videos: corpus.videos,
    knowledge_video_libraries: corpus.links,
    knowledge_source_videos: [],
    knowledge_user_collections: [],
  };

  const { client, spy } = createCorpusMockSupabase(store);
  setSupabaseAdminOverrideForTest(client);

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

    // =========================================================================
    // STEP A: Pre-Reconciliation Dry-Run Audit (0 writes, full diff inspection)
    // =========================================================================
    const preAuditSnapshot = JSON.stringify(store);
    const dryBatches: any[] = [];
    let offset = 0;
    for (let guard = 0; guard < 10; guard++) {
      const res = await request(app)
        .post('/api/admin/knowledge/videos/reclassify-all')
        .send({ dryRun: true, includeSampleDiffs: true, sampleLimit: 50, offset, limit: 25 });
      assert.equal(res.status, 200);
      assert.equal(res.body.dryRun, true);
      dryBatches.push(res.body);
      if (!res.body.hasMore) break;
      offset = res.body.nextOffset;
    }

    assert.equal(dryBatches.length, 2, '28 corpus videos with limit=25 must paginate across 2 batches');
    assert.equal(dryBatches[0].processedInBatch, 25);
    assert.equal(dryBatches[1].processedInBatch, 3);
    assert.equal(spy.totalWrites(), 0, 'Step A dry-run must perform ZERO DB writes');
    assert.equal(JSON.stringify(store), preAuditSnapshot, 'Mock store must be untouched after Step A');

    const totalAuditedUpdates = dryBatches.reduce((s, b) => s + b.wouldUpdateVideos, 0);
    const totalAuditedDeletes = dryBatches.reduce((s, b) => s + b.wouldDeleteStaleLinks, 0);
    const totalAuditedLocked = dryBatches.reduce((s, b) => s + b.skippedLocked, 0);
    const totalAuditedRepairs = dryBatches.reduce((s, b) => s + b.diffSummary.applicabilityRepairsCount, 0);
    const totalChannelTransitions = dryBatches.reduce((s, b) => s + b.diffSummary.channelTransitionsCount, 0);
    const allDiffs = dryBatches.flatMap((b) => b.sampleDiffs as any[]);

    assert.equal(totalAuditedLocked, 1, 'Locked video must be skipped');
    assert.ok(totalAuditedUpdates >= 26, `Expected >=26 videos requiring repair, got ${totalAuditedUpdates}`);
    assert.ok(totalAuditedRepairs >= 26, `Expected >=26 applicability repairs, got ${totalAuditedRepairs}`);
    assert.ok(totalChannelTransitions >= 5, `Expected channel transitions from vedic_natal -> transit/foundational, got ${totalChannelTransitions}`);
    assert.ok(totalAuditedDeletes >= 9, `Expected >=9 stale unlocked auto-links deleted, got ${totalAuditedDeletes}`);

    const diffByYtId = new Map(allDiffs.map((d) => [d.youtubeVideoId, d]));
    assert.ok(diffByYtId.get('pre_3conj')?.applicabilityDiff?.changed, '3-planet conjunction repair surfaced');
    assert.ok(diffByYtId.get('pre_conj_h12')?.applicabilityDiff?.changed, 'Conjunction+house repair surfaced');
    assert.ok(diffByYtId.get('pre_sat1_sc')?.linkDiff?.removedStaleAutoLibrarySlugs.includes('vedic-ascendant-scorpio'));
    assert.ok(diffByYtId.get('pre_d9_ven_lib')?.linkDiff?.removedStaleAutoLibrarySlugs.includes('vedic-venus-in-libra'));
    assert.ok(diffByYtId.get('pre_mars_ashw')?.linkDiff?.preservedLockedLibrarySlugs.includes('vedic-planet-mars'));
    assert.ok(diffByYtId.get('pre_mars_ashw')?.linkDiff?.removedStaleAutoLibrarySlugs.includes('vedic-nakshatra-ashwini'));
    assert.equal(diffByYtId.get('pre_tr_fc_26')?.channelTransition?.to, 'transit_forecast');
    assert.equal(diffByYtId.get('pre_tr_evg')?.channelTransition?.to, 'transit_evergreen');
    assert.equal(diffByYtId.get('pre_gen_sun')?.channelTransition?.to, 'foundational');

    // =========================================================================
    // STEP B: Simulated Reconciliation Execution (dryRun: false in memory)
    // =========================================================================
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
      assert.equal(liveBatches[i].updatedVideos, dryBatches[i].wouldUpdateVideos);
      assert.equal(liveBatches[i].linkedPairs, dryBatches[i].wouldLinkPairs);
      assert.equal(liveBatches[i].deletedStaleLinks, dryBatches[i].wouldDeleteStaleLinks);
      assert.equal(liveBatches[i].skippedLocked, dryBatches[i].skippedLocked);
    }

    // Verify locked video untouched
    const lockedVid = store.knowledge_videos.find((v) => v.youtube_video_id === 'pre_locked_ed')!;
    assert.equal((lockedVid.applicability_json as any).predicateSummary, 'Editor Locked Custom Predicate');
    assert.equal(lockedVid.publication_status, 'approved');

    // Verify manual link survived alongside new Mars-in-Ashwini link, while stale Ashwini removed
    const marsAshwLinks = store.knowledge_video_libraries.filter(
      (l) => l.video_id === '50000000-0000-4000-8000-000000000011'
    );
    assert.ok(marsAshwLinks.some((l) => l.library_id === idOf('vedic-planet-mars') && l.is_locked_by_editor === true));
    assert.ok(marsAshwLinks.some((l) => l.library_id === idOf('vedic-mars-in-nakshatra-ashwini')));
    assert.ok(!marsAshwLinks.some((l) => l.library_id === idOf('vedic-nakshatra-ashwini')));

    // Verify post-reconciliation dryRun reports 0 remaining video updates or stale deletes
    spy.reset();
    const postDry = await request(app)
      .post('/api/admin/knowledge/videos/reclassify-all')
      .send({ dryRun: true, offset: 0, limit: 50 });
    assert.equal(postDry.status, 200);
    assert.equal(postDry.body.wouldUpdateVideos, 0);
    assert.equal(postDry.body.wouldDeleteStaleLinks, 0);
    assert.equal(spy.totalWrites(), 0);

    // =========================================================================
    // STEP C: Phase 2 Native Retrieval Parity Proof (Persisted Rows + Opaque-Title Parity)
    // =========================================================================
    const charts = buildTestCharts();

    const verifyParityForStore = async (
      targetClient: SupabaseClient,
      label: string,
      checkTitleSearchOrGeneric = true
    ) => {
      invalidateKnowledgeCatalogCache();

      // 1. Chart Alpha (Libra Asc, Sun+Venus+Mercury H12, Moon Taurus H8, Mars Ashwini, D9 Venus Libra, D9 1L in 1H, Jup MD/Sat AD)
      const catAlpha = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartAlpha,
        lens: 'my_chart',
      });
      const matchedAlpha = matchLibrariesToChartFacts(catAlpha.libraries, charts.chartAlpha, 'vedic');

      const alphaFeed = assembleDiscoveryView({
        matchedLibraries: matchedAlpha,
        allActiveLibraries: catAlpha.libraries,
        videosById: catAlpha.videosById,
        linksByLibraryId: catAlpha.linksByLibraryId,
        facts: charts.chartAlpha,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'my_chart',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'alpha',
        includeAllMatched: true,
        includeFullFeedList: true,
      });

      const alphaFeedIds = new Set((alphaFeed.allFeedVideos || []).map((v) => v.youtubeVideoId));
      // Specialised compound videos whose clauses ALL match Chart Alpha MUST appear in All Feed
      assert.ok(alphaFeedIds.has('pre_3conj'), `${label} Alpha All Feed must include 3-planet conjunction`);
      assert.ok(alphaFeedIds.has('pre_conj_h12'), `${label} Alpha All Feed must include Sun+Venus in 12th`);
      assert.ok(alphaFeedIds.has('pre_moon_t8'), `${label} Alpha All Feed must include Moon in Taurus in 8th`);
      assert.ok(alphaFeedIds.has('pre_mars_ashw'), `${label} Alpha All Feed must include Mars in Ashwini`);
      assert.ok(alphaFeedIds.has('pre_d9_ven_lib'), `${label} Alpha All Feed must include D9 Venus in Libra`);
      assert.ok(alphaFeedIds.has('pre_d9_1l_1h'), `${label} Alpha All Feed must include D9 Asc Lord in 1st`);
      assert.ok(alphaFeedIds.has('pre_jup_sat_ad'), `${label} Alpha All Feed must include Jupiter MD / Saturn AD`);

      // Non-matching specialised videos MUST NOT appear on Chart Alpha
      assert.ok(!alphaFeedIds.has('pre_sat1_sc'), `${label} Alpha must NOT include Saturn 1H Scorpio Asc`);
      assert.ok(!alphaFeedIds.has('pre_ex_jup_9'), `${label} Alpha must NOT include Exalted Jupiter in 9th (Jupiter is in 10th)`);
      assert.ok(!alphaFeedIds.has('pre_4l_5h_cap'), `${label} Alpha must NOT include 4L in 5H Capricorn`);
      assert.ok(!alphaFeedIds.has('pre_sun_a10'), `${label} Alpha must NOT include Sun in Aries in 10th`);
      assert.ok(!alphaFeedIds.has('pre_tr_fc_26'), `${label} Alpha My Chart must NOT include transit forecast`);
      assert.ok(!alphaFeedIds.has('pre_tr_evg'), `${label} Alpha My Chart must NOT include transit evergreen`);

      // Exact-topic isolation checks on Chart Alpha:
      // 3-planet conjunction & 12th-house conjunction MUST NOT leak into generic 2-planet Sun+Venus exact topic
      const sunVenAlphaSec = alphaFeed.librarySections.find((s) => s.slug === 'vedic-conjunction-sun-venus');
      assert.equal(sunVenAlphaSec, undefined, `${label} Sun+Venus exact topic must exclude 3-planet and H12-scoped conjunctions`);

      // Moon in Taurus in 8th appears in Moon in Taurus? No! Exact topic Moon in Taurus rejects H8-qualified video;
      // Moon in 8th House rejects Taurus-qualified video (AND stays in All Feed above!).
      const moonTaurusSec = alphaFeed.librarySections.find((s) => s.slug === 'vedic-moon-in-taurus');
      const moon8Sec = alphaFeed.librarySections.find((s) => s.slug === 'vedic-moon-in-8th-house');
      assert.equal(moonTaurusSec, undefined, `${label} Moon in Taurus exact topic must exclude Moon-in-Taurus-in-8th`);
      assert.equal(moon8Sec, undefined, `${label} Moon in 8th exact topic must exclude Moon-in-Taurus-in-8th`);

      // Mars in Ashwini exact topic MUST include Mars in Ashwini
      const marsAshwSec = alphaFeed.librarySections.find((s) => s.slug === 'vedic-mars-in-nakshatra-ashwini');
      assert.ok(marsAshwSec && marsAshwSec.videos.some((v) => v.youtubeVideoId === 'pre_mars_ashw'));

      // Standalone Jupiter Mahadasha MUST NOT include Jupiter MD + Saturn AD
      const jupMdSec = alphaFeed.librarySections.find((s) => s.slug === 'vedic-mahadasha-jupiter');
      assert.equal(jupMdSec, undefined, `${label} Standalone Jupiter MD must exclude Jupiter MD + Saturn AD`);

      // Feed topic count === /library/:slug detail count parity check
      const d9VenDetail = await buildLibraryDetailResponse({
        supabaseAdmin: targetClient,
        publicationMode: 'broad',
        slug: 'vedic-d9-venus-in-libra',
        facts: charts.chartAlpha,
        profileSummary: null,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
      });
      const d9VenSection = alphaFeed.librarySections.find((s) => s.slug === 'vedic-d9-venus-in-libra');
      assert.ok(d9VenDetail && d9VenSection);
      assert.equal(d9VenDetail.library.totalVideos, d9VenSection.totalVideos, `${label} /feed <-> /library/:slug count parity for D9 Venus in Libra`);
      assert.ok(d9VenDetail.library.videos.some((v) => v.youtubeVideoId === 'pre_d9_ven_lib'));

      // Verify /feed <-> /library/:slug count parity for EVERY matched topic section in Alpha
      for (const sec of alphaFeed.librarySections) {
        const detail = await buildLibraryDetailResponse({
          supabaseAdmin: targetClient,
          publicationMode: 'broad',
          slug: sec.slug,
          facts: charts.chartAlpha,
          profileSummary: null,
          watchLaterSet: new Set(),
          favouriteSet: new Set(),
          watchedSet: new Set(),
        });
        assert.ok(detail, `${label} Expected /library/${sec.slug} detail response`);
        assert.equal(
          detail.library.totalVideos,
          sec.totalVideos,
          `${label} /feed <-> /library/:slug count mismatch on ${sec.slug}: ${sec.totalVideos} vs ${detail.library.totalVideos}`
        );
      }

      // 2. Chart Beta (Scorpio Asc, Saturn 1H, Exalted Jupiter 9H, D1 Venus in Libra, D1 1L in 7H D9, Sun+Venus H5, Moon Taurus H7, Jup MD/Ven AD)
      const catBeta = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartBeta,
        lens: 'my_chart',
      });
      const matchedBeta = matchLibrariesToChartFacts(catBeta.libraries, charts.chartBeta, 'vedic');
      const betaFeed = assembleDiscoveryView({
        matchedLibraries: matchedBeta,
        allActiveLibraries: catBeta.libraries,
        videosById: catBeta.videosById,
        linksByLibraryId: catBeta.linksByLibraryId,
        facts: charts.chartBeta,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'my_chart',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'beta',
        includeAllMatched: true,
        includeFullFeedList: true,
      });
      const betaFeedIds = new Set((betaFeed.allFeedVideos || []).map((v) => v.youtubeVideoId));

      assert.ok(betaFeedIds.has('pre_sat1_sc'), `${label} Beta All Feed must include Saturn 1H Scorpio Asc`);
      assert.ok(betaFeedIds.has('pre_ex_jup_9'), `${label} Beta All Feed must include Exalted Jupiter 9H`);

      // Persisted cross_varga_lord predicate matches Chart Beta (D1 1L in D9 H7) & rejects Chart Alpha
      const cvVid = (await targetClient.from('knowledge_videos').select('*').eq('youtube_video_id', 'pre_cv_1l_d9_7').single()).data as any;
      assert.ok(cvVid, `${label} pre_cv_1l_d9_7 must exist in store`);
      const cvSpec = { kind: 'cross_varga_lord' as const, divisionalChart: 'D1' as const, targetVarga: 'D9' as const, lordOfHouse: 1, vargaHouse: 7 };
      assert.equal(
        doesVideoSatisfyChart(cvVid, charts.chartBeta, null, cvSpec, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'),
        true,
        `${label} Persisted cross_varga_lord must match Chart Beta (D1 1L in D9 H7)`
      );
      assert.equal(
        doesVideoSatisfyChart(cvVid, charts.chartAlpha, null, cvSpec, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'),
        false,
        `${label} Persisted cross_varga_lord must reject Chart Alpha`
      );
      // Isolations on Beta:
      assert.ok(!betaFeedIds.has('pre_3conj'), `${label} Beta must exclude 3-planet conjunction (no Mercury)`);
      assert.ok(!betaFeedIds.has('pre_conj_h12'), `${label} Beta must exclude Sun+Venus in 12th (it is in 5th)`);
      assert.ok(!betaFeedIds.has('pre_moon_t8'), `${label} Beta must exclude Moon in Taurus in 8th (Moon is in 7th)`);
      assert.ok(!betaFeedIds.has('pre_d9_ven_lib'), `${label} Beta must exclude D9 Venus in Libra (Venus is in Libra in D1 only)`);
      assert.ok(!betaFeedIds.has('pre_d9_1l_1h'), `${label} Beta must exclude D9 Asc Lord in 1H (it is in D9 4H)`);
      assert.ok(!betaFeedIds.has('pre_jup_sat_ad'), `${label} Beta must exclude Jupiter MD / Saturn AD`);

      // D1 Venus in Libra library on Chart Beta MUST NOT leak D9 Venus in Libra
      const d1VenLibDetail = await buildLibraryDetailResponse({
        supabaseAdmin: targetClient,
        publicationMode: 'broad',
        slug: 'vedic-venus-in-libra',
        facts: charts.chartBeta,
        profileSummary: null,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
      });
      assert.ok(d1VenLibDetail);
      assert.ok(!d1VenLibDetail.library.videos.some((v) => v.youtubeVideoId === 'pre_d9_ven_lib'), `${label} D1 Venus in Libra must not leak D9 Venus in Libra`);

      // Cross-varga vs D9 lordship isolation on Chart Beta
      const d9Asc7Detail = await buildLibraryDetailResponse({
        supabaseAdmin: targetClient,
        publicationMode: 'broad',
        slug: 'vedic-d9-ascendant-lord-in-7th-house',
        facts: charts.chartBeta,
        profileSummary: null,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
      });
      assert.ok(d9Asc7Detail && d9Asc7Detail.library.videos.length === 0, `${label} D9 Ascendant Lord in 7H must exclude D1->D9 cross-varga video`);

      // 3. Chart Gamma (Virgo Ascendant -> 4th Lord in 5th House in Capricorn matches; Sun in Aries in 8th does NOT match Sun in Aries 10th)
      const catGamma = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartGamma,
        lens: 'my_chart',
      });
      const matchedGamma = matchLibrariesToChartFacts(catGamma.libraries, charts.chartGamma, 'vedic');
      const gammaFeed = assembleDiscoveryView({
        matchedLibraries: matchedGamma,
        allActiveLibraries: catGamma.libraries,
        videosById: catGamma.videosById,
        linksByLibraryId: catGamma.linksByLibraryId,
        facts: charts.chartGamma,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'my_chart',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'gamma',
        includeAllMatched: true,
        includeFullFeedList: true,
      });
      const gammaFeedIds = new Set((gammaFeed.allFeedVideos || []).map((v) => v.youtubeVideoId));
      assert.ok(gammaFeedIds.has('pre_4l_5h_cap'), `${label} Gamma All Feed must include 4L in 5H Capricorn`);
      assert.ok(!gammaFeedIds.has('pre_sun_a10'), `${label} Gamma All Feed must exclude Sun in Aries in 10th (Sun is in 8th)`);
      const bare4L5HDetail = await buildLibraryDetailResponse({
        supabaseAdmin: targetClient,
        publicationMode: 'broad',
        slug: 'vedic-4th-lord-in-5th-house',
        facts: charts.chartGamma,
        profileSummary: null,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
      });
      assert.ok(bare4L5HDetail && !bare4L5HDetail.library.videos.some((v) => v.youtubeVideoId === 'pre_4l_5h_cap'), `${label} Bare 4L in 5H exact topic must exclude Capricorn-qualified video`);

      // 4. Chart Delta (Cancer Ascendant -> Sun in Aries in 10th matches; 4L in 5H Capricorn does NOT)
      const catDelta = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartDelta,
        lens: 'my_chart',
      });
      const matchedDelta = matchLibrariesToChartFacts(catDelta.libraries, charts.chartDelta, 'vedic');
      const deltaFeed = assembleDiscoveryView({
        matchedLibraries: matchedDelta,
        allActiveLibraries: catDelta.libraries,
        videosById: catDelta.videosById,
        linksByLibraryId: catDelta.linksByLibraryId,
        facts: charts.chartDelta,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'my_chart',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'delta',
        includeAllMatched: true,
        includeFullFeedList: true,
      });
      const deltaFeedIds = new Set((deltaFeed.allFeedVideos || []).map((v) => v.youtubeVideoId));
      assert.ok(deltaFeedIds.has('pre_sun_a10'), `${label} Delta All Feed must include Sun in Aries in 10th`);
      assert.ok(!deltaFeedIds.has('pre_4l_5h_cap'), `${label} Delta All Feed must exclude 4L in 5H Capricorn`);

      // 5. Cosmic Library & Transits separation checks
      const cosmicCat = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartAlpha,
        lens: 'astrology',
      });
      const cosmicView = assembleDiscoveryView({
        matchedLibraries: [],
        allActiveLibraries: cosmicCat.libraries,
        videosById: cosmicCat.videosById,
        linksByLibraryId: cosmicCat.linksByLibraryId,
        facts: charts.chartAlpha,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'astrology',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'cosmic',
        includeAllMatched: true,
        includeFullFeedList: true,
      });
      const cosmicFeedIds = new Set((cosmicView.allFeedVideos || []).map((v) => v.youtubeVideoId));
      if (checkTitleSearchOrGeneric) {
        assert.ok(cosmicFeedIds.has('pre_gen_sun'), `${label} Cosmic Library must include Sun in Vedic Astrology`);
        assert.ok(cosmicFeedIds.has('pre_gen_ashw'), `${label} Cosmic Library must include Ashwini Nakshatra Explained`);
        assert.ok(cosmicFeedIds.has('pre_gen_basics'), `${label} Cosmic Library must include Birth Chart Basics`);
      }
      assert.ok(!cosmicFeedIds.has('pre_tr_fc_26'), `${label} Cosmic Library must exclude dated transit forecast`);
      assert.ok(!cosmicFeedIds.has('pre_3conj'), `${label} Cosmic Library must exclude specific placement video`);

      const transitCat = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartAlpha,
        lens: 'transits',
      });
      const transitView = assembleDiscoveryView({
        matchedLibraries: [],
        allActiveLibraries: transitCat.libraries,
        videosById: transitCat.videosById,
        linksByLibraryId: transitCat.linksByLibraryId,
        facts: charts.chartAlpha,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'transits',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'transits',
        includeAllMatched: true,
        includeFullFeedList: true,
      });
      const transitFeedIds = new Set((transitView.allFeedVideos || []).map((v) => v.youtubeVideoId));
      assert.ok(transitFeedIds.has('pre_tr_fc_26'), `${label} Transits must include dated forecast`);
      assert.ok(transitFeedIds.has('pre_tr_evg'), `${label} Transits must include evergreen transit principle`);
      assert.ok(!transitFeedIds.has('pre_gen_sun'), `${label} Transits must exclude natal/foundational`);

      // Verify Transits detail parity
      const transitDetail = await buildLibraryDetailResponse({
        supabaseAdmin: targetClient,
        publicationMode: 'broad',
        slug: 'vedic-saturn-transit-principles',
        facts: charts.chartAlpha,
        profileSummary: null,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
      });
      const transitFeedSec = transitView.librarySections.find((s) => s.slug === 'vedic-saturn-transit-principles');
      assert.ok(transitDetail && transitFeedSec);
      assert.equal(transitDetail.library.totalVideos, transitFeedSec.totalVideos);

      // Verify real deterministic compiled chart loads cleanly with 0 errors
      const realCat = await loadChartTargetedCatalog(targetClient, {
        publicationMode: 'broad',
        facts: charts.chartReal,
        lens: 'my_chart',
      });
      const realView = assembleDiscoveryView({
        matchedLibraries: matchLibrariesToChartFacts(realCat.libraries, charts.chartReal, 'vedic'),
        allActiveLibraries: realCat.libraries,
        videosById: realCat.videosById,
        linksByLibraryId: realCat.linksByLibraryId,
        facts: charts.chartReal,
        watchLaterSet: new Set(),
        favouriteSet: new Set(),
        watchedSet: new Set(),
        lens: 'my_chart',
        activeCategory: 'all',
        activeTopicSlug: null,
        searchQuery: '',
        seed: 'real',
        includeAllMatched: true,
        includeFullFeedList: true,
      });
      assert.ok(Array.isArray(realView.feedVideos));

      return {
        alphaFeedCount: alphaFeed.totalFeedVideos,
        betaFeedCount: betaFeed.totalFeedVideos,
        gammaFeedCount: gammaFeed.totalFeedVideos,
        deltaFeedCount: deltaFeed.totalFeedVideos,
        cosmicFeedCount: cosmicView.totalFeedVideos,
        transitFeedCount: transitView.totalFeedVideos,
      };
    };

    const realTitleParity = await verifyParityForStore(client, '[RealTitles]', true);

    // Opaque-Title Parity Proof: neutralize titles on all reconciled rows so legacy title-reparse
    // safeguards have ZERO astrological keywords to parse — proving retrieval parity comes 100%
    // from persisted DB `applicability_json`, `content_channel`, and `knowledge_video_libraries`!
    const opaqueStore: CorpusMockStore = {
      ...store,
      knowledge_videos: store.knowledge_videos.map((v, i) => ({
        ...v,
        title: `Opaque Curriculum Lesson #${i + 1}`,
      })),
    };
    const opaqueMock = createCorpusMockSupabase(opaqueStore);
    // Keep title-only Cosmic/Transits neutral check skipped where Cosmic purity intentionally checks conceptual keywords,
    // while verifying ALL personal_chart & transit_forecast / transit_evergreen & exact_topic assertions hold with opaque titles!
    const opaqueTitleParity = await verifyParityForStore(opaqueMock.client, '[OpaqueTitles]', false);

    // Directly assert evaluateExactTopicSignature / doesVideoSatisfyChart works purely from persisted DB predicate on opaque titles
    const pre2Opaque = opaqueStore.knowledge_videos.find((v) => v.youtube_video_id === 'pre_conj_h12') as any;
    const sunVenSpec = libraries.find((l) => l.slug === 'vedic-conjunction-sun-venus')!.match_spec_json;
    assert.equal(
      doesVideoSatisfyChart(pre2Opaque, charts.chartAlpha, null, sunVenSpec as any, 'my_chart', 'placement', 'deterministic', 'direct', 'exact_topic'),
      false,
      'Opaque-title Sun+Venus in 12H must still be rejected from bare Sun+Venus exact_topic strictly via persisted applicability_json'
    );
    assert.equal(
      doesVideoSatisfyChart(pre2Opaque, charts.chartAlpha, null, sunVenSpec as any, 'my_chart', 'placement', 'deterministic', 'direct', 'feed_discovery'),
      true,
      'Opaque-title Sun+Venus in 12H must still pass feed_discovery on Chart Alpha strictly via persisted applicability_json'
    );

    console.log(
      JSON.stringify(
        {
          status: 'PASS',
          phase: '4.3-Reconciliation-Corpus-And-Parity',
          corpusVideos: store.knowledge_videos.length,
          dryRunAuditedUpdates: totalAuditedUpdates,
          dryRunAuditedDeletes: totalAuditedDeletes,
          skippedLockedVideos: totalAuditedLocked,
          realTitleParity,
          opaqueTitleParity,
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
  console.error('❌ Corpus parity verification failed:', err);
  process.exit(1);
});
