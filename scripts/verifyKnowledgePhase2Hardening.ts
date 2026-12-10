/**
 * Offline Regression Suite for Phase 2:
 * Classifier Hardening, Structured Applicability Predicates, Channel Separation,
 * and Editorial-Lock-Safe Batch Reclassification.
 *
 * Usage: npx tsx scripts/verifyKnowledgePhase2Hardening.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';

function hasSlug(
  res: ReturnType<typeof classifyVideoDeterministic>,
  slug: string
): boolean {
  return res.libraryMatches.some((m) => m.librarySlug === slug);
}

interface MockStore {
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_source_videos: Array<Record<string, unknown>>;
}

function createReclassifyMockSupabase(store: MockStore): SupabaseClient {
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

    constructor(private table: keyof MockStore) {
      this.rows = store[table];
    }

    select(_cols = '', opts?: { count?: 'exact'; head?: boolean }) {
      if (opts?.count === 'exact') this.wantCount = true;
      if (opts?.head) this.headOnly = true;
      return this;
    }

    insert(data: Record<string, unknown> | Array<Record<string, unknown>>) {
      this.mode = 'insert';
      this.payload = data;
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
      onfulfilled?: ((value: { data: unknown; count?: number; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; count?: number; error: null }> {
      if (this.mode === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted = items.map((raw) => {
          const item = raw as Record<string, unknown>;
          const rec = {
            id: item.id || `lib-${this.rows.length + 1}`,
            ...item,
          };
          this.rows.push(rec);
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
        for (const raw of items) {
          const item = raw as Record<string, unknown>;
          const existing = this.rows.find((r) => this.onConflictCols.every((c) => r[c] === item[c]));
          if (existing) {
            Object.assign(existing, item);
            out.push({ ...existing });
          } else {
            const rec = { id: `row-${this.rows.length + 1}`, ...item };
            this.rows.push(rec);
            out.push({ ...rec });
          }
        }
        return { data: out, error: null };
      }

      const matched = this.rows.filter((r) => this.filters.every((fn) => fn(r)));

      if (this.mode === 'update') {
        const patch = this.payload as Record<string, unknown>;
        for (const r of matched) {
          Object.assign(r, patch);
        }
        const out = matched.map((r) => ({ ...r }));
        return {
          data: this.expectSingle === 'single' || this.expectSingle === 'maybe' ? out[0] || null : out,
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
      const totalCount = result.length;

      if (this.headOnly) {
        return { data: null, count: totalCount, error: null };
      }

      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const cmp = String(a[ob.col] ?? '').localeCompare(String(b[ob.col] ?? ''));
            if (cmp !== 0) return ob.asc ? cmp : -cmp;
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

  return {
    from(table: keyof MockStore) {
      return new QueryBuilder(table);
    },
  } as unknown as SupabaseClient;
}

async function runTests() {
  const taxonomySlugs = new Set(buildMasterAstrologicalTaxonomy().map((l) => l.slug));

  // 1. Nakshatra & Pada variations (+ anti-Spanish false positive)
  const nak1 = classifyVideoDeterministic({ title: 'Moon in Rohini Nakshatra', duration_sec: 800 });
  assert.equal(nak1.publicationStatus, 'classified');
  assert.equal(nak1.contentChannel, 'personal_chart');
  assert.equal(nak1.applicability.mode, 'exact_all');
  assert.ok(hasSlug(nak1, 'vedic-moon-in-nakshatra-rohini'));
  assert.deepEqual(nak1.applicability.requiredClauses, [
    { kind: 'planet_nakshatra', divisionalChart: 'D1', planet: 'Moon', nakshatra: 'Rohini' },
  ]);

  const nak2 = classifyVideoDeterministic({ title: 'Mars in the Ashwini Nakshatra', duration_sec: 800 });
  assert.ok(hasSlug(nak2, 'vedic-mars-in-nakshatra-ashwini'));

  const nak3 = classifyVideoDeterministic({ title: 'Rohini Nakshatra Moon', duration_sec: 800 });
  assert.ok(hasSlug(nak3, 'vedic-moon-in-nakshatra-rohini'));

  const nak4 = classifyVideoDeterministic({ title: 'Rohini Pada 2 Moon', duration_sec: 800 });
  assert.ok(hasSlug(nak4, 'vedic-moon-in-nakshatra-rohini'));
  assert.ok(hasSlug(nak4, 'vedic-nakshatra-rohini-pada-2'));
  assert.equal(nak4.applicability.requiredClauses[0].pada, 2);

  const nak5 = classifyVideoDeterministic({ title: 'Sun in Rohini Pada 3', duration_sec: 800 });
  assert.ok(hasSlug(nak5, 'vedic-sun-in-nakshatra-rohini'));
  assert.ok(hasSlug(nak5, 'vedic-nakshatra-rohini-pada-3'));

  const nak6 = classifyVideoDeterministic({ title: 'Venus in Revati Star', duration_sec: 800 });
  assert.ok(hasSlug(nak6, 'vedic-venus-in-nakshatra-revati'));

  const nonNakSpanish = classifyVideoDeterministic({ title: 'Hasta la vista astro update', duration_sec: 500 });
  assert.equal(nonNakSpanish.publicationStatus, 'needs_review');
  assert.ok(!hasSlug(nonNakSpanish, 'vedic-nakshatra-hasta'));

  // 2. Dated Transits & Forecasts (separated into Transits channel, ZERO natal leakage)
  const tr1 = classifyVideoDeterministic({ title: 'Jupiter in Capricorn 2020', duration_sec: 900 });
  assert.equal(tr1.publicationStatus, 'classified');
  assert.equal(tr1.contentChannel, 'transit_forecast');
  assert.equal(tr1.applicability.mode, 'transit_forecast');
  assert.ok(hasSlug(tr1, 'vedic-transit-dated-forecasts'));
  assert.ok(!hasSlug(tr1, 'vedic-jupiter-in-capricorn'), 'Dated transit must NOT link to natal Jupiter in Capricorn');
  assert.equal(tr1.transitMeta.year, 2020);

  const tr2 = classifyVideoDeterministic({ title: 'Saturn in Aquarius 2023–2025', duration_sec: 900 });
  assert.equal(tr2.contentChannel, 'transit_forecast');
  assert.ok(hasSlug(tr2, 'vedic-transit-dated-forecasts'));
  assert.ok(!hasSlug(tr2, 'vedic-saturn-in-aquarius'), 'Dated transit must NOT link to natal Saturn in Aquarius');

  const tr3 = classifyVideoDeterministic({ title: 'New Year - 2025 Predictions for ALL Zodiac Signs', duration_sec: 1200 });
  assert.equal(tr3.publicationStatus, 'classified');
  assert.equal(tr3.contentChannel, 'transit_forecast');
  assert.ok(hasSlug(tr3, 'vedic-transit-dated-forecasts'));

  const tr4 = classifyVideoDeterministic({ title: '2026 Transit', duration_sec: 700 });
  assert.equal(tr4.contentChannel, 'transit_forecast');
  assert.ok(hasSlug(tr4, 'vedic-transit-dated-forecasts'));

  // 3. Sky Station & Ingress Transits (evergreen Transits channel, ZERO natal leakage)
  const st1 = classifyVideoDeterministic({ title: 'Mercury goes DIRECT in Scorpio', duration_sec: 780 });
  assert.equal(st1.publicationStatus, 'classified');
  assert.equal(st1.contentChannel, 'transit_evergreen');
  assert.equal(st1.applicability.mode, 'transit_evergreen');
  assert.ok(hasSlug(st1, 'vedic-retrograde-direct-transit-principles'));
  assert.ok(hasSlug(st1, 'vedic-mercury-transit-principles'));
  assert.ok(!hasSlug(st1, 'vedic-mercury-in-scorpio'), 'Transit direct event must NOT leak to natal Mercury in Scorpio');

  const st2 = classifyVideoDeterministic({ title: 'Venus turns Retrograde in Leo', duration_sec: 780 });
  assert.equal(st2.contentChannel, 'transit_evergreen');
  assert.ok(hasSlug(st2, 'vedic-retrograde-direct-transit-principles'));
  assert.ok(!hasSlug(st2, 'vedic-venus-in-leo'));

  const st3 = classifyVideoDeterministic({ title: 'Mars enters Gemini', duration_sec: 780 });
  assert.equal(st3.contentChannel, 'transit_evergreen');
  assert.ok(!hasSlug(st3, 'vedic-mars-in-gemini'));

  // 4. Conjunctions + attached House constraint (fixing masking leak)
  const conj1 = classifyVideoDeterministic({ title: 'Sun Venus conjunction in 1st house', duration_sec: 950 });
  assert.equal(conj1.publicationStatus, 'classified');
  assert.equal(conj1.contentChannel, 'personal_chart');
  assert.equal(conj1.applicability.mode, 'exact_all');
  assert.ok(hasSlug(conj1, 'vedic-conjunction-sun-venus'));
  assert.ok(!hasSlug(conj1, 'vedic-house-1st'), 'Must NOT leak to generic 1st house');
  assert.ok(!hasSlug(conj1, 'vedic-sun-in-1st-house'), 'Must NOT leak to standalone Sun in 1st');
  assert.ok(!hasSlug(conj1, 'vedic-venus-in-1st-house'), 'Must NOT leak to standalone Venus in 1st');
  assert.deepEqual(conj1.applicability.requiredClauses, [
    { kind: 'conjunction', divisionalChart: 'D1', planets: ['Sun', 'Venus'], house: 1 },
  ]);

  const conj3 = classifyVideoDeterministic({ title: 'Sun + Moon + Mercury conjunction in 10th house', duration_sec: 950 });
  assert.equal(conj3.applicability.mode, 'exact_all');
  assert.equal(conj3.applicability.requiredClauses[0].planets?.length, 3);
  assert.equal(conj3.applicability.requiredClauses[0].house, 10);

  // 5. Strict D9 vs D1 isolation
  const d9Survey = classifyVideoDeterministic({ title: 'D9 Navamsa Lagna Lord in 12 Houses', duration_sec: 1100 });
  assert.equal(d9Survey.publicationStatus, 'classified');
  assert.equal(d9Survey.applicability.mode, 'comprehensive_multi');
  assert.equal(d9Survey.applicability.chartScope, 'D9');
  assert.ok(hasSlug(d9Survey, 'vedic-divisional-d9'));
  assert.ok(!hasSlug(d9Survey, 'vedic-ascendant-lord-in-12th-house'), 'Must NOT leak D9 survey to D1 Ascendant Lord in 12th');
  assert.ok(!hasSlug(d9Survey, 'vedic-house-12th'), 'Must NOT leak 12 Houses to 12th House');

  const d9Asc = classifyVideoDeterministic({ title: 'Scorpio Navamsa Ascendant', duration_sec: 900 });
  assert.equal(d9Asc.applicability.mode, 'exact_all');
  assert.equal(d9Asc.applicability.chartScope, 'D9');
  assert.ok(hasSlug(d9Asc, 'vedic-d9-ascendant-scorpio'));
  assert.ok(taxonomySlugs.has('vedic-d9-ascendant-scorpio'));
  assert.ok(!hasSlug(d9Asc, 'vedic-ascendant-scorpio'), 'Must NOT leak D9 ascendant to D1 ascendant');

  const d9Place = classifyVideoDeterministic({ title: 'Mercury in 12th House in Navamsa', duration_sec: 900 });
  assert.ok(hasSlug(d9Place, 'vedic-d9-mercury-in-12th-house'));
  assert.ok(!hasSlug(d9Place, 'vedic-mercury-in-12th-house'));

  // 6. Comprehensive Multi-Subject Surveys (zero fake single-house links)
  const m1 = classifyVideoDeterministic({ title: 'Rahu in 12 Houses in the Horoscope', duration_sec: 1800 });
  assert.equal(m1.publicationStatus, 'classified');
  assert.equal(m1.applicability.mode, 'comprehensive_multi');
  assert.equal(m1.applicability.multiSubjectType, 'all_houses');
  assert.ok(hasSlug(m1, 'vedic-planet-rahu'));
  assert.ok(!hasSlug(m1, 'vedic-house-12th'));
  assert.ok(!hasSlug(m1, 'vedic-rahu-in-12th-house'));

  const m2 = classifyVideoDeterministic({ title: 'Lagnesh in 12 Different Houses', duration_sec: 1800 });
  assert.equal(m2.applicability.mode, 'comprehensive_multi');
  assert.ok(hasSlug(m2, 'vedic-ascendant-foundations'));
  assert.ok(taxonomySlugs.has('vedic-ascendant-foundations'));
  assert.ok(!hasSlug(m2, 'vedic-ascendant-lord-in-12th-house'));

  const m3 = classifyVideoDeterministic({ title: '6th House Lord in Different Nakshatras', duration_sec: 1500 });
  assert.equal(m3.applicability.mode, 'comprehensive_multi');
  assert.equal(m3.applicability.multiSubjectType, 'all_nakshatras');
  assert.ok(hasSlug(m3, 'vedic-house-6th'));
  assert.ok(!hasSlug(m3, 'vedic-6th-lord-in-12th-house'));

  // 7. Compound exact_all & OR any_of
  const comp1 = classifyVideoDeterministic({
    title: 'Mars in the 12th House in Aries for Taurus Ascendant',
    duration_sec: 920,
  });
  assert.equal(comp1.publicationStatus, 'classified');
  assert.equal(comp1.contentChannel, 'personal_chart');
  assert.equal(comp1.applicability.mode, 'exact_all');
  assert.ok(hasSlug(comp1, 'vedic-mars-in-12th-house'));
  assert.ok(hasSlug(comp1, 'vedic-mars-in-aries'));
  assert.equal(comp1.applicability.requiredClauses.length, 3);
  assert.ok(comp1.applicability.requiredClauses.some((c) => c.kind === 'ascendant' && c.ascendantSign === 'Taurus'));
  assert.ok(comp1.applicability.requiredClauses.some((c) => c.kind === 'planet_house' && c.planet === 'Mars' && c.house === 12));
  assert.ok(comp1.applicability.requiredClauses.some((c) => c.kind === 'planet_sign' && c.planet === 'Mars' && c.sign === 'Aries'));

  const orRes = classifyVideoDeterministic({ title: 'Jupiter in 5th or 9th House', duration_sec: 850 });
  assert.equal(orRes.applicability.mode, 'any_of');
  assert.equal(orRes.applicability.anyOfClauses?.length, 2);

  // 8. Foundational primer vs personal chart
  const f1 = classifyVideoDeterministic({ title: 'What is the 12th House?', duration_sec: 700 });
  assert.equal(f1.publicationStatus, 'classified');
  assert.equal(f1.contentChannel, 'foundational');
  assert.equal(f1.applicability.mode, 'general_educational');
  assert.ok(hasSlug(f1, 'vedic-house-12th'));

  // 9. Fail-closed Ambiguous Gate
  const amb1 = classifyVideoDeterministic({ title: 'Mars vs Saturn', duration_sec: 700 });
  assert.equal(amb1.publicationStatus, 'needs_review');
  assert.equal(amb1.classificationStatus, 'ambiguous');
  assert.equal(amb1.applicability.mode, 'ambiguous_needs_review');
  assert.equal(amb1.libraryMatches.length, 0);

  const ambWeak = classifyVideoDeterministic({
    title: 'Cosmic Reflections Episode 12',
    description_excerpt: 'We discuss Mars in 10th house briefly.',
    duration_sec: 700,
  });
  assert.equal(ambWeak.publicationStatus, 'needs_review');
  assert.equal(ambWeak.classificationStatus, 'ambiguous');
  assert.equal(ambWeak.applicability.mode, 'ambiguous_needs_review');

  // 10. Directional aspects & Special Placements
  const aspDir = classifyVideoDeterministic({ title: 'Saturn aspecting Moon', duration_sec: 800 });
  assert.ok(hasSlug(aspDir, 'vedic-aspect-saturn-on-moon'));
  assert.ok(taxonomySlugs.has('vedic-aspect-saturn-on-moon'));
  assert.equal(aspDir.applicability.mode, 'exact_all');

  const spGand = classifyVideoDeterministic({ title: 'Gandanta Moon in Birth Chart', duration_sec: 800 });
  assert.ok(hasSlug(spGand, 'vedic-condition-gandanta-moon'));
  assert.ok(taxonomySlugs.has('vedic-condition-gandanta-moon'));

  const spVarg = classifyVideoDeterministic({ title: 'Vargottama Venus Explained', duration_sec: 800 });
  assert.ok(hasSlug(spVarg, 'vedic-condition-vargottama-venus'));
  assert.ok(taxonomySlugs.has('vedic-condition-vargottama-venus'));

  // 11. Admin Batched Reclassify-All: honors editorial_manual_lock, preserves excluded & locked/manual links,
  //     updates applicability_json/content_channel, and removes stale unlocked links
  const seedLibs = buildMasterAstrologicalTaxonomy().map((l, idx) => ({
    ...l,
    id: `lib-${idx + 1}`,
  }));
  const rahuPlanetLibId = String(seedLibs.find((l) => l.slug === 'vedic-planet-rahu')!.id);
  const house12LibId = String(seedLibs.find((l) => l.slug === 'vedic-house-12th')!.id);
  const rahu12LibId = String(seedLibs.find((l) => l.slug === 'vedic-rahu-in-12th-house')!.id);
  const sunPlanetLibId = String(seedLibs.find((l) => l.slug === 'vedic-planet-sun')!.id);

  const mockStore: MockStore = {
    knowledge_libraries: seedLibs,
    knowledge_videos: [
      {
        id: 'vid-unlocked-rahu-survey',
        youtube_video_id: 'rahu_survey_1',
        title: 'Rahu in 12 Houses in the Horoscope',
        description_excerpt: '',
        tags_excerpt: [],
        duration_sec: 1600,
        language: 'en',
        publication_status: 'classified',
        classification_status: 'clear',
        classification_evidence_json: { explanation: 'Old naive 12th house link' },
        editorial_manual_lock: false,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: 'vid-locked-manual',
        youtube_video_id: 'locked_vid_2',
        title: 'Sun vs Moon Special Dialogue',
        description_excerpt: '',
        tags_excerpt: [],
        duration_sec: 900,
        language: 'en',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: { explanation: 'Manually curated by editor' },
        content_channel: 'personal_chart',
        editorial_manual_lock: true,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
      {
        id: 'vid-excluded-stay-excluded',
        youtube_video_id: 'excl_vid_3',
        title: 'Mars in 9th House',
        description_excerpt: '',
        tags_excerpt: [],
        duration_sec: 900,
        language: 'en',
        publication_status: 'excluded',
        classification_status: 'unmatched',
        classification_evidence_json: { exclusionReason: 'Excluded duplicate' },
        editorial_manual_lock: false,
        yt_availability: 'ok',
        is_short: false,
        is_horoscope_or_ephemeral: false,
      },
    ],
    knowledge_video_libraries: [
      // Stale wrong unlocked links that MUST be deleted on reclassify-all
      {
        video_id: 'vid-unlocked-rahu-survey',
        library_id: house12LibId,
        assignment_source: 'deterministic',
        is_locked_by_editor: false,
      },
      {
        video_id: 'vid-unlocked-rahu-survey',
        library_id: rahu12LibId,
        assignment_source: 'deterministic',
        is_locked_by_editor: false,
      },
      // Manual editor-locked link on the unlocked video that MUST be preserved
      {
        video_id: 'vid-unlocked-rahu-survey',
        library_id: sunPlanetLibId,
        assignment_source: 'manual',
        is_locked_by_editor: true,
      },
      // Link on locked video
      {
        video_id: 'vid-locked-manual',
        library_id: sunPlanetLibId,
        assignment_source: 'manual',
        is_locked_by_editor: true,
      },
    ],
    knowledge_source_videos: [],
  };

  setSupabaseAdminOverrideForTest(createReclassifyMockSupabase(mockStore));
  try {
    const app = express();
    app.use(express.json());
    app.use('/api/admin/knowledge', (req: any, _res, next) => {
      req.appUser = { id: 'admin-1', is_admin: true };
      next();
    }, adminKnowledgeRouter);

    const res = await request(app)
      .post('/api/admin/knowledge/videos/reclassify-all')
      .send({ offset: 0, limit: 100, onlyMissingLinks: false });

    assert.equal(res.status, 200);
    assert.equal(res.body.skippedLocked, 1);
    assert.equal(res.body.deletedStaleLinks, 2);

    const updatedRahuVid = mockStore.knowledge_videos.find((v) => v.id === 'vid-unlocked-rahu-survey')!;
    assert.equal((updatedRahuVid.applicability_json as any)?.mode, 'comprehensive_multi');
    assert.equal(updatedRahuVid.content_channel, 'cosmic_library');

    const rahuLinks = mockStore.knowledge_video_libraries.filter((l) => l.video_id === 'vid-unlocked-rahu-survey');
    assert.ok(rahuLinks.some((l) => l.library_id === rahuPlanetLibId), 'Must add vedic-planet-rahu');
    assert.ok(rahuLinks.some((l) => l.library_id === sunPlanetLibId), 'Must preserve manual locked link');
    assert.ok(!rahuLinks.some((l) => l.library_id === house12LibId), 'Must remove stale vedic-house-12th');
    assert.ok(!rahuLinks.some((l) => l.library_id === rahu12LibId), 'Must remove stale vedic-rahu-in-12th-house');

    const lockedVid = mockStore.knowledge_videos.find((v) => v.id === 'vid-locked-manual')!;
    assert.equal(lockedVid.publication_status, 'approved', 'Locked video must never be downgraded to needs_review');

    const excludedVid = mockStore.knowledge_videos.find((v) => v.id === 'vid-excluded-stay-excluded')!;
    assert.equal(excludedVid.publication_status, 'excluded', 'Excluded video must remain excluded');
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'Phase-2-Hardening',
        scenariosVerified: 11,
      },
      null,
      2
    )
  );
}

runTests().catch((err) => {
  console.error('❌ Phase 2 verification failed:', err);
  process.exit(1);
});
