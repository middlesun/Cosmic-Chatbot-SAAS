/**
 * Offline Verification Suite for Phase 3 Hardening:
 * - Expanded Vedic Chart Fact Extraction (D9 isolation, Parashari Drishti aspects, Jaimini AK/AmK/DK, Gandanta, Parivartana)
 * - Unified Fail-Closed `doesVideoSatisfyChart()` Evaluator across every surface
 * - Chart-First Targeted SQL Retrieval + TTL Cache + Invalidation (<50 ms warm benchmark at 3,500+ videos)
 * - ZERO runtime `classifyVideoDeterministic()` or full-catalog scans on GET routes
 *
 * Usage: npx tsx scripts/verifyKnowledgePhase3Hardening.ts
 */

import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import type { CompiledChartData } from '../server/services/chartCompiler';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  assembleDiscoveryView,
  buildAboutMePillars,
  computeTargetLibrarySlugsFromFacts,
  doesVideoSatisfyChart,
  evaluateClauseAgainstChart,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  VEDIC_BROWSE_CATEGORIES,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import {
  invalidateKnowledgeCatalogCache,
  loadChartTargetedCatalog,
} from '../server/services/knowledgeCatalogService';
import knowledgeRouter from '../server/routes/knowledge';
import publicKnowledgeRouter from '../server/routes/publicKnowledge';
import adminKnowledgeRouter from '../server/routes/adminKnowledge';

function buildScorpioTestChart(): CompiledChartData {
  // Scorpio Ascendant (idx 7): Sun + Venus in Virgo (House 11), Mars in Aries (House 6),
  // Rahu in Gemini (House 8), Ketu in Sagittarius (House 2), Moon in Cancer 28.5° (Gandanta, House 9),
  // Jupiter in Aquarius (House 4), Saturn in Capricorn (House 3), Mercury in Leo (House 10).
  // D9 Navamsa: Taurus Ascendant (idx 1), Moon + Mars in D9 Leo (House 4), Sun in D9 Scorpio (House 7), Venus in D9 Taurus (House 1).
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
      D1: {
        ascendantSignIndex: 7,
        placements: [],
      },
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
      D10: {
        ascendantSignIndex: 4,
        placements: [
          { name: 'Sun', sign: 'Taurus', signIndex: 1, house: 10 },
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
      currentStack: {
        mahadasha: 'Saturn',
        antardasha: 'Venus',
        pratyantardasha: 'Moon',
      },
    },
  } as unknown as CompiledChartData;
}

function buildMockStore() {
  const taxonomy = buildMasterAstrologicalTaxonomy();
  const nowIso = '2026-12-01T00:00:00.000Z';

  const knowledge_libraries: Array<Record<string, unknown>> = taxonomy.map((def, i) => ({
    id: `lib-${i + 1}`,
    slug: def.slug,
    title: def.title,
    subtitle: def.subtitle,
    category: def.category,
    tradition: def.tradition,
    collection_scope: def.collection_scope || 'placement',
    theme_group: def.theme_group || '',
    cover_accent: def.cover_accent || '',
    life_areas: def.life_areas,
    match_spec_json: def.match_spec_json,
    aliases: def.aliases,
    search_keywords: def.search_keywords,
    parent_slug: def.parent_slug,
    sort_order: def.sort_order,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: nowIso,
    updated_at: nowIso,
  }));

  knowledge_libraries.push(
    {
      id: 'lib-astro-1',
      slug: 'vedic-astrology-12-houses-planet-guides',
      title: '12-House Planet Surveys',
      subtitle: 'Complete panoramic house-by-house planetary guides',
      category: 'foundations',
      tradition: 'vedic',
      collection_scope: 'astrology',
      theme_group: 'Panoramic Surveys',
      cover_accent: 'Vedic Surveys',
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
    },
    {
      id: 'lib-astro-2',
      slug: 'vedic-astrology-divisional-masters',
      title: 'Divisional Chart Masters',
      subtitle: 'Complete D9 and Varga surveys',
      category: 'divisional',
      tradition: 'vedic',
      collection_scope: 'astrology',
      theme_group: 'Divisional Wisdom',
      cover_accent: 'Varga Surveys',
      life_areas: ['spirituality'],
      match_spec_json: { kind: 'custom', conceptKey: 'divisional-masters' },
      aliases: [],
      search_keywords: ['divisional'],
      parent_slug: null,
      sort_order: 9002,
      is_system_generated: false,
      is_active: true,
      editorial_notes: '',
      created_at: nowIso,
      updated_at: nowIso,
    }
  );

  const libIdBySlug = new Map<string, string>(
    knowledge_libraries.map((l) => [String(l.slug), String(l.id)])
  );

  const scorpioChart = buildScorpioTestChart();

  const vidBase = {
    thumbnail_url: 'https://i.ytimg.com/vi/test/hqdefault.jpg',
    duration_sec: 540,
    channel_id: 'chan-1',
    channel_title: 'Vedic Studio',
    published_at: '2026-11-10T00:00:00.000Z',
    publication_status: 'approved',
    classification_status: 'clear',
    classification_evidence_json: {},
    editorial_manual_lock: false,
    embeddable: true,
    yt_availability: 'ok',
    is_short: false,
    is_horoscope_or_ephemeral: false,
    created_at: nowIso,
    updated_at: nowIso,
  };

  const videos: Array<Record<string, unknown>> = [
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000001',
      youtube_video_id: 'vid_scorpio_asc',
      title: 'Scorpio Ascendant Core Traits',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'ascendant', ascendantSign: 'Scorpio' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000002',
      youtube_video_id: 'vid_mars_12_taurus_asc',
      title: 'Mars in 12th Aries for Taurus Ascendant',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [
          { kind: 'planet_house', planet: 'Mars', house: 12, sign: 'Aries', ascendantSign: 'Taurus' },
        ],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000003',
      youtube_video_id: 'vid_sun_venus_1st',
      title: 'Sun + Venus Conjunction in 1st House',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [
          { kind: 'conjunction', planets: ['Sun', 'Venus'], house: 1 },
        ],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000004',
      youtube_video_id: 'vid_sun_venus_11th',
      title: 'Sun + Venus Conjunction in 11th House Virgo',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [
          { kind: 'conjunction', planets: ['Sun', 'Venus'], house: 11, sign: 'Virgo' },
        ],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000005',
      youtube_video_id: 'vid_sun_rahu',
      title: 'Sun + Rahu Conjunction Deep Dive',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'conjunction', planets: ['Sun', 'Rahu'] }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000006',
      youtube_video_id: 'vid_d9_taurus',
      title: 'Taurus D9 Navamsa Ascendant Meaning',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'divisional_ascendant', divisionalChart: 'D9', ascendantSign: 'Taurus' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000007',
      youtube_video_id: 'vid_d9_taurus_leak_check',
      title: 'Taurus D1 Lagna vs D9 Check',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'ascendant', ascendantSign: 'Taurus' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000008',
      youtube_video_id: 'vid_jupiter_capricorn_2020',
      title: 'Jupiter Transit in Capricorn 2020 Predictions',
      content_channel: 'transit_forecast',
      applicability_json: {
        mode: 'transit_forecast',
        requiredClauses: [],
        transitMeta: { planet: 'Jupiter', sign: 'Capricorn', year: 2020, isForecast: true },
      },
      transit_meta_json: { planet: 'Jupiter', sign: 'Capricorn', year: 2020, isForecast: true },
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000009',
      youtube_video_id: 'vid_mercury_direct_evergreen',
      title: 'Mercury Goes Direct: How Stationary Planets Shift Focus',
      content_channel: 'transit_evergreen',
      applicability_json: {
        mode: 'transit_evergreen',
        requiredClauses: [],
        transitMeta: { planet: 'Mercury', motion: 'direct', isForecast: false },
      },
      transit_meta_json: { planet: 'Mercury', motion: 'direct', isForecast: false },
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000010',
      youtube_video_id: 'vid_jup_12_houses',
      title: 'Jupiter in All 12 Houses Explained',
      content_channel: 'cosmic_library',
      applicability_json: {
        mode: 'comprehensive_multi',
        requiredClauses: [{ kind: 'planet', planet: 'Jupiter' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000011',
      youtube_video_id: 'vid_d9_12_houses_survey',
      title: 'D9 Lagna in All 12 Houses Complete Guide',
      content_channel: 'cosmic_library',
      applicability_json: {
        mode: 'comprehensive_multi',
        requiredClauses: [{ kind: 'divisional_concept', divisionalChart: 'D9' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000012',
      youtube_video_id: 'vid_house_12_primer',
      title: 'Understanding the 12th House in Vedic Astrology',
      content_channel: 'foundational',
      applicability_json: {
        mode: 'general_educational',
        requiredClauses: [{ kind: 'house', house: 12 }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000013',
      youtube_video_id: 'vid_gandanta_moon',
      title: 'Gandanta Moon at Water-Fire Junctions',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'condition', condition: 'gandanta', planet: 'Moon' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000014',
      youtube_video_id: 'vid_mars_aspects_sun',
      title: 'Mars Aspecting Sun in Vedic Charts',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'aspect', planet: 'Mars', targetPlanet: 'Sun' }],
      },
      transit_meta_json: null,
    },
    {
      ...vidBase,
      id: '00000000-0000-4000-8000-000000000015',
      youtube_video_id: 'vid_moon_atmakaraka',
      title: 'Moon as Atmakaraka in Jaimini Astrology',
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'jaimini', methodTag: 'atmakaraka', planet: 'Moon' }],
      },
      transit_meta_json: null,
    },
  ];

  // Add 3,520 noise videos linked to NON-Scorpio placements (Taurus Ascendant, Leo Ascendant, Mars in 12th, etc.)
  // to verify chart-first targeted SQL retrieval ignores unrelated catalog entries and achieves <50 ms warm reads.
  for (let i = 16; i <= 3535; i++) {
    videos.push({
      ...vidBase,
      id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
      youtube_video_id: `noise_vid_${i}`,
      title: `Taurus Ascendant / Mars 12th Lecture #${i}`,
      content_channel: 'personal_chart',
      applicability_json: {
        mode: 'exact_all',
        requiredClauses: [{ kind: 'ascendant', ascendantSign: 'Taurus' }],
      },
      transit_meta_json: null,
    });
  }

  const links: Array<Record<string, unknown>> = [];
  const addLink = (
    vidId: string,
    slug: string,
    extra: Partial<Record<string, unknown>> = {}
  ) => {
    const library_id = libIdBySlug.get(slug);
    if (!library_id) throw new Error(`Missing taxonomy slug in test store: ${slug}`);
    links.push({
      video_id: vidId,
      library_id,
      teaching_scope: extra.teaching_scope || 'direct',
      condition_json: extra.condition_json || {},
      assignment_source: 'deterministic',
      is_locked_by_editor: false,
      editorial_rank: 10,
      is_recommended_start: false,
      timestamps_json: [],
    });
  };

  addLink('00000000-0000-4000-8000-000000000001', 'vedic-ascendant-scorpio');
  // Deliberately link Mars 12th Taurus video also to vedic-planet-mars & vedic-1st-lord-in-12th-house to verify fail-closed guard!
  addLink('00000000-0000-4000-8000-000000000002', 'vedic-mars-in-12th-house', { condition_json: { ascendantSign: 'Taurus' } });
  addLink('00000000-0000-4000-8000-000000000002', 'vedic-planet-mars');
  // Sun+Venus in 1st linked to general Sun+Venus conjunction
  addLink('00000000-0000-4000-8000-000000000003', 'vedic-conjunction-sun-venus');
  addLink('00000000-0000-4000-8000-000000000004', 'vedic-conjunction-sun-venus');
  addLink('00000000-0000-4000-8000-000000000005', 'vedic-conjunction-sun-rahu');
  addLink('00000000-0000-4000-8000-000000000006', 'vedic-d9-ascendant-taurus');
  addLink('00000000-0000-4000-8000-000000000007', 'vedic-ascendant-taurus');
  addLink('00000000-0000-4000-8000-000000000008', 'vedic-transit-dated-forecasts');
  addLink('00000000-0000-4000-8000-000000000009', 'vedic-mercury-transit-principles');
  addLink('00000000-0000-4000-8000-000000000010', 'vedic-planet-jupiter', { teaching_scope: 'comprehensive_multi' });
  addLink('00000000-0000-4000-8000-000000000010', 'vedic-astrology-12-houses-planet-guides', { teaching_scope: 'comprehensive_multi' });
  addLink('00000000-0000-4000-8000-000000000011', 'vedic-divisional-d9', { teaching_scope: 'comprehensive_multi' });
  addLink('00000000-0000-4000-8000-000000000011', 'vedic-astrology-divisional-masters', { teaching_scope: 'comprehensive_multi' });
  addLink('00000000-0000-4000-8000-000000000012', 'vedic-house-12th');
  addLink('00000000-0000-4000-8000-000000000013', 'vedic-condition-gandanta-moon');
  addLink('00000000-0000-4000-8000-000000000014', 'vedic-aspect-mars-on-sun');
  addLink('00000000-0000-4000-8000-000000000015', 'vedic-jaimini-atmakaraka');

  const taurusAscLibId = libIdBySlug.get('vedic-ascendant-taurus')!;
  for (let i = 16; i <= 3535; i++) {
    links.push({
      video_id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
      library_id: taurusAscLibId,
      teaching_scope: 'direct',
      condition_json: {},
      assignment_source: 'deterministic',
      is_locked_by_editor: false,
      editorial_rank: 100,
      is_recommended_start: false,
      timestamps_json: [],
    });
  }

  return {
    users: [
      { id: 'user-scorpio', email: 'scorpio@cosmiccouncil.pro', is_admin: false, preferred_video_language: 'en' },
      { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true, preferred_video_language: 'en' },
    ],
    profiles: [
      {
        id: 'prof-scorpio',
        user_id: 'user-scorpio',
        name: 'Scorpio Reference',
        short_name: 'Scorpio',
        is_default: true,
        is_activated: true,
        birth_date: '1991-09-25',
        birth_time: '11:20:00',
        birth_city: 'Jaipur',
        birth_state: 'Rajasthan',
        birth_country: 'India',
        latitude: 26.9124,
        longitude: 75.7873,
        timezone_offset: 5.5,
        chart_json: scorpioChart,
      },
    ],
    platform_settings: [{ key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' } }],
    knowledge_libraries,
    knowledge_videos: videos,
    knowledge_video_libraries: links,
    knowledge_user_collections: [],
    knowledge_sources: [],
    knowledge_source_videos: [],
  };
}

function createPhase3MockSupabase(store: ReturnType<typeof buildMockStore>) {
  let videoFullScanCount = 0;

  class QueryBuilder {
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBys: Array<{ col: string; asc: boolean }> = [];
    private limitNum: number | null = null;
    private mode: 'select' | 'upsert' | 'update' | 'delete' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';
    private hasInOrEqFilter = false;

    constructor(private table: keyof typeof store) {}

    select(_cols = '') {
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
        this.hasInOrEqFilter = true;
      }
      this.filters.push((r) => r[col] === val);
      return this;
    }
    neq(col: string, val: unknown) {
      this.filters.push((r) => r[col] !== val);
      return this;
    }
    in(col: string, vals: unknown[]) {
      this.hasInOrEqFilter = true;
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
      return this;
    }
    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: { data: unknown; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) {
      return this.exec().then(onfulfilled, onrejected);
    }

    private async exec(): Promise<{ data: unknown; error: null }> {
      const rows = store[this.table] as Array<Record<string, unknown>>;
      if (this.mode === 'select' && this.table === 'knowledge_videos' && !this.hasInOrEqFilter && this.limitNum !== 1) {
        videoFullScanCount += 1;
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
        Object.assign(matched[0] || {}, this.payload);
        for (const m of matched) Object.assign(m, this.payload);
        return { data: matched.map((m) => ({ ...m })), error: null };
      }
      if (this.mode === 'delete') {
        const set = new Set(matched);
        (store[this.table] as Array<Record<string, unknown>>) = rows.filter((r) => !set.has(r));
        return { data: matched, error: null };
      }

      let result = matched.map((r) => ({ ...r }));
      if (this.orderBys.length > 0) {
        result.sort((a, b) => {
          for (const ob of this.orderBys) {
            const av = a[ob.col];
            const bv = b[ob.col];
            if (typeof av === 'number' && typeof bv === 'number') {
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
        if (token === 'scorpio-token') {
          return { data: { user: { id: 'user-scorpio', email: 'scorpio@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        if (token === 'admin-token') {
          return { data: { user: { id: 'admin-1', email: 'admin@cosmiccouncil.pro', user_metadata: {} } }, error: null };
        }
        return { data: { user: null }, error: { message: 'Unauthorized' } };
      },
    },
    from(table: string) {
      if (!(table in store)) throw new Error(`Unexpected table: ${table}`);
      return new QueryBuilder(table as keyof typeof store);
    },
  } as unknown as SupabaseClient;

  return {
    client,
    getVideoFullScanCount: () => videoFullScanCount,
  };
}

async function runTests() {
  console.log('🧪 Running Phase 3 Hardening Verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();
  invalidateKnowledgeCatalogCache();

  // -----------------------------------------------------------------------
  // 1. Expanded Vedic Chart Fact Extraction & D9 / Aspect / Jaimini / Gandanta
  // -----------------------------------------------------------------------
  const scorpioChart = buildScorpioTestChart();
  const facts = extractVedicChartFacts(scorpioChart);

  assert.equal(facts.ascendantSign, 'Scorpio');
  assert.equal(facts.ascendantLord, 'Mars');
  assert.equal(facts.ascendantLordHouse, 6);
  assert.equal(facts.d9AscendantSign, 'Taurus');
  assert.equal(facts.d9AscendantLordHouse, 1); // Venus rules Taurus, placed in D9 House 1
  assert.ok(facts.d9Conjunctions.has('Mars|Moon'), 'D9 Moon+Mars in House 4 must be extracted cleanly');
  assert.ok(!facts.conjunctions.has('Mars|Moon'), 'D9 Moon+Mars must NEVER leak into D1 conjunctions');
  assert.ok(facts.conjunctions.has('Sun|Venus'), 'D1 Sun+Venus in House 11 must be extracted');
  assert.ok(!facts.d9Conjunctions.has('Sun|Venus'), 'D1 Sun+Venus must NEVER leak into D9 conjunctions');
  assert.ok(facts.gandantaPlanets.has('Moon'), 'Moon at 28.5° Cancer must be detected as Gandanta');
  assert.ok(facts.vargottamaPlanets.has('Saturn'), 'Saturn Vargottama must be extracted');
  assert.equal(facts.atmakaraka, 'Moon');
  assert.equal(facts.amatyakaraka, 'Saturn');
  assert.equal(facts.darakaraka, 'Sun');
  // Mars in House 6 aspects 9th (7th? wait: 4th=H9 Moon, 7th=H12, 8th=H1), let's verify Mars -> Sun?
  // Wait: Mars in H6 aspects H9 (4th), H12 (7th), H1 (8th). Sun is in H11! Let's check Jupiter in H4 aspects H8, H10 (Mercury), H12.
  // Actually let's check Mars aspect on Moon (4th aspect from H6 -> H9) vs Jupiter aspect on Mercury (7th from H4 -> H10)!
  assert.ok(facts.planetAspectsHouse.has('Mars|9'), 'Mars in House 6 must aspect House 9 (4th Drishti)');
  assert.ok(facts.planetAspectsPlanet.has('Mars|Moon'), 'Mars in House 6 must aspect Moon in House 9');
  assert.ok(!facts.planetAspectsPlanet.has('Mars|Sun'), 'Mars in House 6 must NOT aspect Sun in House 11');

  // Verify 14 My Chart category definitions
  const myChartKeys = VEDIC_BROWSE_CATEGORIES.map((c) => c.key).filter((k) => k !== 'learn' && k !== 'divisional');
  assert.deepEqual(myChartKeys, [
    'all',
    'ascendant',
    'planets',
    'lordships',
    'conjunctions',
    'houses',
    'nakshatras',
    'd9',
    'aspects',
    'karakas',
    'yogas',
    'special_placements',
    'doshas',
    'dashas',
  ]);

  // Verify About Me 4 pillars
  const pillars = buildAboutMePillars(facts);
  assert.equal(pillars.ascendant.sign, 'Scorpio');
  assert.equal(pillars.sun.sign, 'Virgo');
  assert.equal(pillars.moon.sign, 'Cancer');
  assert.equal(pillars.d9Ascendant.sign, 'Taurus');

  // Verify computeTargetLibrarySlugsFromFacts produces a bounded candidate set
  const targetSlugs = computeTargetLibrarySlugsFromFacts(facts);
  assert.ok(targetSlugs.includes('vedic-ascendant-scorpio'));
  assert.ok(targetSlugs.includes('vedic-d9-ascendant-taurus'));
  assert.ok(targetSlugs.includes('vedic-condition-gandanta-moon'));
  assert.ok(!targetSlugs.includes('vedic-ascendant-taurus'), 'Target slugs must NOT pull Taurus D1 Ascendant');
  assert.ok(targetSlugs.length < 250, `Expected compact candidate slug list, got ${targetSlugs.length}`);

  // -----------------------------------------------------------------------
  // 2. Fail-Closed Applicability Evaluator Tests (Direct Unit Checks)
  // -----------------------------------------------------------------------
  assert.equal(
    evaluateClauseAgainstChart(
      { kind: 'divisional_ascendant', divisionalChart: 'D9', ascendantSign: 'Taurus' },
      facts
    ),
    true,
    'D9 Taurus Ascendant clause must match D9 Taurus Ascendant'
  );
  assert.equal(
    evaluateClauseAgainstChart(
      { kind: 'ascendant', ascendantSign: 'Taurus' },
      facts
    ),
    false,
    'D1 Taurus Ascendant clause MUST fail when only D9 Ascendant is Taurus'
  );
  assert.equal(
    evaluateClauseAgainstChart(
      { kind: 'divisional_conjunction', divisionalChart: 'D9', planets: ['Sun', 'Venus'] },
      facts
    ),
    false,
    'D9 Sun+Venus clause MUST fail when Sun+Venus only conjunct in D1'
  );
  assert.equal(
    evaluateClauseAgainstChart(
      { kind: 'divisional_conjunction', divisionalChart: 'D9', planets: ['Moon', 'Mars'], house: 4 },
      facts
    ),
    true,
    'D9 Moon+Mars in House 4 must match D9 House 4 conjunction'
  );

  // -----------------------------------------------------------------------
  // 3. End-to-End Targeted HTTP Retrieval, Filter Enforcement & <50 ms Warm Benchmark
  // -----------------------------------------------------------------------
  const store = buildMockStore();
  // Fix vid_014 to Mars aspecting Moon so we test BOTH true & false aspects in end-to-end store,
  // and keep one false aspect (Mars aspecting Sun) explicitly checked!
  const vid14 = store.knowledge_videos.find((v) => v.id === '00000000-0000-4000-8000-000000000014')!;
  vid14.title = 'Mars Aspecting Sun (False Aspect Guard)'; // stays false on Scorpio chart!
  const mockEnv = createPhase3MockSupabase(store);
  setSupabaseAdminOverrideForTest(mockEnv.client);

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/knowledge', knowledgeRouter);
    app.use('/api/public/knowledge', publicKnowledgeRouter);
    app.use(
      '/api/admin/knowledge',
      (req: any, _res, next) => {
        req.appUser = { id: 'admin-1', email: 'admin@cosmiccouncil.pro', is_admin: true };
        next();
      },
      adminKnowledgeRouter
    );

    const agent = request(app);

    // 3A. My Chart feed
    const myChartRes = await agent
      .get('/api/knowledge/feed?lens=my_chart&profileId=prof-scorpio&includeAllMatched=true')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(myChartRes.status, 200);
    assert.equal(mockEnv.getVideoFullScanCount(), 0, 'GET /feed MUST perform ZERO full-catalog scans on knowledge_videos');

    const myChartVideoIds = new Set(myChartRes.body.feedVideos.map((v: any) => v.youtubeVideoId));
    assert.ok(myChartVideoIds.has('vid_scorpio_asc'), 'Scorpio Ascendant video must match');
    assert.ok(myChartVideoIds.has('vid_sun_venus_11th'), 'Sun+Venus 11th House video must match');
    assert.ok(myChartVideoIds.has('vid_d9_taurus'), 'D9 Taurus Ascendant video must match');
    assert.ok(myChartVideoIds.has('vid_gandanta_moon'), 'Gandanta Moon video must match');
    assert.ok(myChartVideoIds.has('vid_moon_atmakaraka'), 'Moon Atmakaraka video must match');

    assert.ok(!myChartVideoIds.has('vid_mars_12_taurus_asc'), 'Mars 12th Taurus MUST be rejected');
    assert.ok(!myChartVideoIds.has('vid_sun_venus_1st'), 'Sun+Venus 1st House MUST be rejected when chart has Sun+Venus in 11th');
    assert.ok(!myChartVideoIds.has('vid_sun_rahu'), 'Sun+Rahu conjunction MUST be rejected');
    assert.ok(!myChartVideoIds.has('vid_d9_taurus_leak_check'), 'D1 Taurus Ascendant MUST NOT leak from D9 Taurus');
    assert.ok(!myChartVideoIds.has('vid_jupiter_capricorn_2020'), 'Dated transit forecast MUST NOT appear in My Chart');
    assert.ok(!myChartVideoIds.has('vid_mercury_direct_evergreen'), 'Transit evergreen MUST NOT appear in My Chart');
    assert.ok(!myChartVideoIds.has('vid_jup_12_houses'), 'comprehensive_multi Jupiter-in-12-houses MUST NOT appear in My Chart');
    assert.ok(!myChartVideoIds.has('vid_d9_12_houses_survey'), 'comprehensive_multi D9-in-12-houses MUST NOT appear in My Chart');

    // Verify beginner-friendly shortTitle & beginnerCue populated on topics/topicCards
    assert.ok(
      myChartRes.body.topicCards.every((c: any) => typeof c.shortTitle === 'string' && c.shortTitle.length > 0 && typeof c.beginnerCue === 'string' && c.beginnerCue.length > 0),
      'Every topicCard must carry non-empty shortTitle & beginnerCue'
    );

    // 3B. Life Areas + About Me pillars
    const lifeAreasRes = await agent
      .get('/api/knowledge/feed?lens=life_areas&category=about_me&profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(lifeAreasRes.status, 200);
    assert.equal(lifeAreasRes.body.aboutMePillars.ascendant.sign, 'Scorpio');
    assert.equal(lifeAreasRes.body.aboutMePillars.d9Ascendant.sign, 'Taurus');
    const lifeAreasVideoIds = new Set(lifeAreasRes.body.feedVideos.map((v: any) => v.youtubeVideoId));
    assert.ok(!lifeAreasVideoIds.has('vid_jupiter_capricorn_2020'), 'Transit forecast must not leak into Life Areas');
    assert.ok(!lifeAreasVideoIds.has('vid_jup_12_houses'), 'comprehensive_multi must not leak into Life Areas');

    // 3C. Transits lens isolates evergreen_principles vs forecasts
    const transitsAll = await agent
      .get('/api/knowledge/feed?lens=transits&profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(transitsAll.status, 200);
    const transitIds = new Set(transitsAll.body.feedVideos.map((v: any) => v.youtubeVideoId));
    assert.ok(transitIds.has('vid_jupiter_capricorn_2020'));
    assert.ok(transitIds.has('vid_mercury_direct_evergreen'));
    assert.ok(!transitIds.has('vid_scorpio_asc'), 'Natal placement videos must NOT appear in Transits lens');

    const transitsForecasts = await agent
      .get('/api/knowledge/feed?lens=transits&category=forecasts&profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.deepEqual(
      transitsForecasts.body.feedVideos.map((v: any) => v.youtubeVideoId),
      ['vid_jupiter_capricorn_2020']
    );

    const transitsEvergreen = await agent
      .get('/api/knowledge/feed?lens=transits&category=evergreen_principles&profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.deepEqual(
      transitsEvergreen.body.feedVideos.map((v: any) => v.youtubeVideoId),
      ['vid_mercury_direct_evergreen']
    );

    // 3D. Cosmic Library (`astrology` lens) allows comprehensive_multi survey collections
    const cosmicRes = await agent
      .get('/api/knowledge/feed?lens=astrology&profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(cosmicRes.status, 200);
    const cosmicIds = new Set(cosmicRes.body.feedVideos.map((v: any) => v.youtubeVideoId));
    assert.ok(cosmicIds.has('vid_jup_12_houses'), 'Jupiter 12 Houses must appear in Cosmic Library');
    assert.ok(cosmicIds.has('vid_d9_12_houses_survey'), 'D9 12 Houses must appear in Cosmic Library');

    // 3E. Library Detail & Foundational Context Strict Purity
    const lord12Detail = await agent
      .get('/api/knowledge/library/vedic-1st-lord-in-12th-house?profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(lord12Detail.status, 200);
    assert.equal(lord12Detail.body.library.videos.length, 0, '1st Lord in 12th must NOT include comprehensive_multi or unmatched videos');
    const foundVids = lord12Detail.body.library.foundationalVideos || [];
    assert.deepEqual(
      foundVids.map((v: any) => v.youtubeVideoId),
      ['vid_house_12_primer'],
      'Foundational Context must ONLY include pure foundational/general_educational primers on supporting concepts'
    );

    const marsDetail = await agent
      .get('/api/knowledge/library/vedic-planet-mars?profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(marsDetail.status, 200);
    assert.ok(
      !marsDetail.body.library.videos.some((v: any) => v.youtubeVideoId === 'vid_mars_12_taurus_asc'),
      'Library Detail must reject Taurus-only Mars 12th video for Scorpio chart'
    );

    // 3F. Watch Detail fail-closed chartApplicationFacts
    const falseWatchRes = await agent
      .get('/api/knowledge/video/00000000-0000-4000-8000-000000000002?profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(falseWatchRes.status, 200);
    assert.equal(
      falseWatchRes.body.chartApplicationFacts.length,
      0,
      'Watch Detail must NEVER emit chartApplicationFacts when doesVideoSatisfyChart fails'
    );

    const aspectFalseWatchRes = await agent
      .get('/api/knowledge/video/00000000-0000-4000-8000-000000000014?profileId=prof-scorpio')
      .set('Authorization', 'Bearer scorpio-token');
    assert.equal(aspectFalseWatchRes.status, 200);
    assert.equal(
      aspectFalseWatchRes.body.chartApplicationFacts.length,
      0,
      'Mars aspecting Sun must NOT claim chart application when Mars does not aspect Sun'
    );

    // 3G. Warm Targeted Read Benchmark (<50 ms over 3,535-video catalog) & Cache Invalidation
    const coldRes = await loadChartTargetedCatalog(mockEnv.client, {
      publicationMode: 'broad',
      facts,
      lens: 'my_chart',
    });
    assert.equal(coldRes.cacheHit, true, 'First HTTP /feed call already warmed the targeted cache');

    const t0 = performance.now();
    for (let i = 0; i < 20; i++) {
      const warm = await loadChartTargetedCatalog(mockEnv.client, {
        publicationMode: 'broad',
        facts,
        lens: 'my_chart',
      });
      assert.equal(warm.cacheHit, true);
    }
    const avgWarmMs = (performance.now() - t0) / 20;
    assert.ok(avgWarmMs < 50, `Expected <50 ms warm read, got ${avgWarmMs.toFixed(2)} ms`);

    // Admin PATCH invalidates targeted cache cleanly
    const patchRes = await agent
      .patch('/api/admin/knowledge/videos/00000000-0000-4000-8000-000000000001')
      .set('Authorization', 'Bearer admin-token')
      .send({ title: 'Scorpio Ascendant Core Traits (Updated)' });
    assert.equal(patchRes.status, 200);

    const postPatchRes = await loadChartTargetedCatalog(mockEnv.client, {
      publicationMode: 'broad',
      facts,
      lens: 'my_chart',
    });
    assert.equal(postPatchRes.cacheHit, false, 'Admin mutation must invalidate targeted catalog cache');

    // Public Preview safety check
    const pubFeed = await agent.get('/api/public/knowledge/feed?lens=my_chart');
    assert.equal(pubFeed.status, 200);
    assert.equal(pubFeed.body.live, true);
    assert.equal(mockEnv.getVideoFullScanCount(), 0, 'Public Preview /feed must perform ZERO full-catalog scans');

    console.log(
      `✅ Phase 3 Hardening verified! (3,535-video catalog, 0 full scans, avg warm read ${avgWarmMs.toFixed(3)} ms)`
    );
  } finally {
    setSupabaseAdminOverrideForTest(null);
  }
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
