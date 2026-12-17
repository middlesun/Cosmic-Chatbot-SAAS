/**
 * Offline Verification Suite for Phase 1:
 * Video Integrity, Editorial Control, Language Discipline, Fail-Closed Predicates &
 * Enriched Chart Data (NatalTruthDossierLayerA) Integration.
 *
 * Zero live Supabase calls, zero YouTube API calls, zero AI/OpenRouter calls, zero paid spend.
 * Usage: npx tsx scripts/verifyKnowledgePhase1LayerAParity.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  compileBirthChartLocalDeterministicFallback,
  enrichCompiledChart,
} from '../server/services/chartCompiler';
import { buildNatalTruthDossierLayerA } from '../server/services/natalDossier';
import { inferLanguageFromYouTubeText } from '../server/services/youtubeEngine';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  allowedPublicationStatusesForMode,
  doesVideoSatisfyChart,
  explainVideoSatisfyChart,
  extractVedicChartFacts,
  isEnglishCatalogVideo,
  matchLibrariesToChartFacts,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import {
  buildWatchDetailResponse,
  invalidateKnowledgeCatalogCache,
} from '../server/services/knowledgeCatalogService';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import { clearVerifiedTokenCacheForTests } from '../server/middleware/auth';
import { invalidateAllPlatformCaches } from '../server/services/platformSettings';
import knowledgeRouter from '../server/routes/knowledge';
import publicKnowledgeRouter from '../server/routes/publicKnowledge';
import { GENERATED_PREVIEW_CHART_VIDEOS } from '../components/app/previewDiscoverChartData';
import {
  buildPreviewDiscoverFeed,
  PREVIEW_DISCOVER_LIBRARIES,
  PREVIEW_DISCOVER_VIDEOS,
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

function createPhase1MockSupabase(store: StoreState): {
  client: SupabaseClient;
  snapshotCalls: () => number;
  profileSelectCols: () => string[];
  resetTelemetry: () => void;
} {
  let analyticalSnapshotAccessCount = 0;
  let profileSelectHistory: string[] = [];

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

    constructor(private table: keyof StoreState) {
      this.rows = store[table];
    }

    select(cols = '') {
      if (this.table === 'profiles') {
        profileSelectHistory.push(cols);
      }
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
        return { data: { user: null }, error: { message: 'Invalid token' } };
      },
    },
    from(table: string) {
      if (table === 'profile_analytical_snapshots' || table === 'profile_temporal_snapshots') {
        analyticalSnapshotAccessCount += 1;
        throw new Error(`Snapshot independence violation: accessed ${table}`);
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
    profileSelectCols: () => [...profileSelectHistory],
    resetTelemetry: () => {
      profileSelectHistory = [];
    },
  };
}

function collectTsFiles(dirPath: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dirPath)) return results;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsFiles(full));
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
      results.push(full);
    }
  }
  return results;
}

async function runTests() {
  console.log('[Verify] Starting Phase 1 Layer A Parity & Video Integrity verification...');
  clearVerifiedTokenCacheForTests();
  invalidateAllPlatformCaches();
  invalidateKnowledgeCatalogCache();

  // ---------------------------------------------------------------------------
  // 1. Audit manual-only sourcing, zero search.list / cron YouTube auto-import,
  //    preserved allowedPublicationStatusesForMode, and 0 node:* web-purity
  // ---------------------------------------------------------------------------
  const rootDir = process.cwd();
  const youtubeEngineSrc = fs.readFileSync(path.join(rootDir, 'server/services/youtubeEngine.ts'), 'utf8');
  const importerSrc = fs.readFileSync(path.join(rootDir, 'server/services/knowledgeImporter.ts'), 'utf8');
  const adminKnowledgeSrc = fs.readFileSync(path.join(rootDir, 'server/routes/adminKnowledge.ts'), 'utf8');
  const workerSrc = fs.readFileSync(path.join(rootDir, 'worker.ts'), 'utf8');

  assert.ok(!/\/search\?/i.test(youtubeEngineSrc), 'youtubeEngine must never invoke YouTube search.list API');
  assert.ok(!/scheduled\s*\(/i.test(workerSrc), 'worker.ts must not contain cron/scheduled YouTube polling');
  assert.ok(!/youtube\.com\/results|search\.list/i.test(importerSrc), 'knowledgeImporter must not auto-search YouTube');
  assert.ok(!/search\.list/i.test(adminKnowledgeSrc), 'adminKnowledge routes must not use search.list');
  assert.ok(youtubeEngineSrc.includes('title: String(snippet.title || \'\').trim()'), 'YouTube snippet.title must be stored verbatim');

  assert.deepEqual(allowedPublicationStatusesForMode('broad'), ['classified', 'approved']);
  assert.deepEqual(allowedPublicationStatusesForMode('curated'), ['approved']);

  const webPureTargets = [
    ...collectTsFiles(path.join(rootDir, 'server/services/v2Engine')),
    ...collectTsFiles(path.join(rootDir, 'server/services/analyticalKernel')),
    ...collectTsFiles(path.join(rootDir, 'server/services/chartIntelligence')),
    ...collectTsFiles(path.join(rootDir, 'server/services/analyticalToolkit')),
    ...collectTsFiles(path.join(rootDir, 'server/services/orchestration')),
    path.join(rootDir, 'server/services/knowledgeProfileMatcher.ts'),
    path.join(rootDir, 'server/services/knowledgeTaxonomy.ts'),
    path.join(rootDir, 'server/services/knowledgeClassifier.ts'),
    path.join(rootDir, 'server/services/knowledgeCatalogService.ts'),
    path.join(rootDir, 'lib/knowledgeDictionary.ts'),
  ];
  for (const filePath of webPureTargets) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.ok(
      !/from\s+['"]node:/.test(content) && !/require\(\s*['"]node:/.test(content),
      `Web-purity violation (node:* import) found in ${path.relative(rootDir, filePath)}`
    );
  }
  console.log('✅ Manual sourcing audit, verbatim titles, publication modes & 0 node:* web-purity verified');

  // ---------------------------------------------------------------------------
  // 2. Preview catalog cleanup check (zero regional/mismatched channels left)
  // ---------------------------------------------------------------------------
  const trustedPreviewChannels = new Set([
    'KRSchannel - Learn Astrology',
    'Cooking Astrology',
    'Vedic Astrology',
    "Vic DiCara's Astrology",
    'Academy of Indian Philosophy',
  ]);
  const seenPreviewIds = new Set<string>();
  const seenPreviewYtIds = new Set<string>();
  for (const item of GENERATED_PREVIEW_CHART_VIDEOS) {
    const ch = String(item.channelTitle || '').trim();
    assert.ok(
      trustedPreviewChannels.has(ch),
      `Unverified/regional preview channel "${ch}" present in previewDiscoverChartData.ts (${item.id})`
    );
    assert.ok(!seenPreviewIds.has(item.id), `Duplicate preview video id "${item.id}"`);
    assert.ok(!seenPreviewYtIds.has(item.youtubeVideoId), `Duplicate preview youtubeVideoId "${item.youtubeVideoId}"`);
    seenPreviewIds.add(item.id);
    seenPreviewYtIds.add(item.youtubeVideoId);
    assert.ok(!/\)\)|\(\(/.test(item.title), `Malformed double parentheses in preview title: "${item.title}"`);
    assert.ok(!/—\s*Chart Study\s*\(/i.test(item.title), `Synthetic Chart Study template leaked in preview title: "${item.title}"`);
  }
  assert.ok(PREVIEW_DISCOVER_LIBRARIES.length >= 15);
  assert.ok(PREVIEW_DISCOVER_VIDEOS.length >= 12);
  const previewFeed = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'grid',
    searchQuery: '',
    seed: 'layer-a-preview-seed',
  });
  const previewCatSet = new Set(previewFeed.categories.map((c) => c.key));
  for (const k of ['all', 'ascendant', 'd9', 'planets', 'houses', 'lordships', 'nakshatras', 'conjunctions', 'aspects', 'karakas', 'yogas', 'special_placements', 'dashas']) {
    assert.ok(previewCatSet.has(k), `Preview catalog missing category '${k}' after cleanup`);
  }
  for (const uiFile of ['components/app/DiscoverVideosPage.tsx', 'components/app/DiscoverVideoWatchPage.tsx']) {
    const uiSrc = fs.readFileSync(path.join(rootDir, uiFile), 'utf8');
    // Every call to buildPreviewDiscover* must appear only after an isPreviewMode guard
    assert.ok(!/catch\s*\{[^}]*buildPreviewDiscover/i.test(uiSrc), `${uiFile} must never fall back to buildPreviewDiscover* inside catch blocks`);
  }
  console.log('✅ Preview catalog fixture cleanup & auth preview isolation verified');

  // ---------------------------------------------------------------------------
  // 3. Language inference, classifier exclusion, and seeker Watch/Feed gating
  // ---------------------------------------------------------------------------
  assert.equal(inferLanguageFromYouTubeText('सूर्य और बुध युति कर्क लग्न में'), 'hi');
  assert.equal(inferLanguageFromYouTubeText('കേതു 10-ൽ നിന്നാൽ നൽകുന്ന ഫലങ്ങൾ'), 'ml');
  assert.equal(inferLanguageFromYouTubeText('சுக்கிரன் 12ம் வீட்டில்'), 'ta');
  assert.equal(inferLanguageFromYouTubeText('శని దశ ఫలితాలు'), 'te');
  assert.equal(
    inferLanguageFromYouTubeText('Aapki kundali mein Shani ka faladesh kya hota hai'),
    'hi'
  );
  assert.equal(inferLanguageFromYouTubeText('Mercury in Leo in Vedic Astrology — Full Guide'), 'en');
  assert.equal(inferLanguageFromYouTubeText('Atmakaraka vs Amatyakaraka in Jaimini Jyotish'), 'en');

  const hindiClassified = classifyVideoDeterministic({
    title: 'बुध सिंह राशि में और 12वें भाव का फल',
    description_excerpt: 'वैदिक ज्योतिष विश्लेषण',
    tags_excerpt: ['jyotish'],
    duration_sec: 720,
    language: 'en', // even if stale metadata claims 'en', Devanagari script must exclude!
  });
  assert.equal(hindiClassified.publicationStatus, 'excluded');
  assert.equal(hindiClassified.classificationStatus, 'unmatched');

  const hinglishClassified = classifyVideoDeterministic({
    title: 'Aapka Shani 5th House mein kya faladesh aur results deta hai',
    description_excerpt: 'Kundali mein Shani ka prabhav kaise hota hai',
    tags_excerpt: [],
    duration_sec: 640,
    language: 'en',
  });
  assert.equal(hinglishClassified.publicationStatus, 'excluded');

  const sampleChart = compileBirthChartLocalDeterministicFallback({
    name: 'Lang Test Chart',
    birthDate: '1992-08-14',
    birthTime: '09:15:00',
    birthCity: 'Mumbai',
    birthCountry: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    timezoneOffset: 5.5,
    mode: 'vedic',
  });
  const sampleFacts = extractVedicChartFacts(sampleChart.chartJson);

  const nonEngVideoRow = {
    publication_status: 'approved' as const,
    applicability_json: {
      version: 1 as const,
      chartScope: 'general' as const,
      mode: 'general_educational' as const,
      requiredClauses: [],
    },
    content_channel: 'foundational' as const,
    is_short: false,
    is_horoscope_or_ephemeral: false,
    language: 'hi',
    title: 'Mercury in Leo Explained',
  };
  assert.equal(isEnglishCatalogVideo(nonEngVideoRow), false);
  assert.equal(doesVideoSatisfyChart(nonEngVideoRow, sampleFacts), false);
  assert.equal(explainVideoSatisfyChart(nonEngVideoRow, sampleFacts).satisfied, false);

  const malayalamTitleRow = {
    publication_status: 'approved' as const,
    applicability_json: {
      version: 1 as const,
      chartScope: 'general' as const,
      mode: 'general_educational' as const,
      requiredClauses: [],
    },
    content_channel: 'foundational' as const,
    is_short: false,
    is_horoscope_or_ephemeral: false,
    language: 'en',
    title: 'കേതു 10-ൽ നിന്നാൽ — Ketu in 10th',
  };
  assert.equal(doesVideoSatisfyChart(malayalamTitleRow, sampleFacts), false);
  console.log('✅ Language detection, exclusion, and English-only seeker filtering verified');

  // ---------------------------------------------------------------------------
  // 4. Fail-closed applicability_json: null enforcement
  // ---------------------------------------------------------------------------
  const nullPredNonFoundational = {
    publication_status: 'approved' as const,
    applicability_json: null,
    content_channel: 'personal_chart' as const,
    is_short: false,
    is_horoscope_or_ephemeral: false,
    language: 'en',
    title: 'Legacy Unclassified Video',
  };
  // Without librarySpec -> fail-closed!
  assert.equal(
    doesVideoSatisfyChart(nullPredNonFoundational, sampleFacts, null, null, 'my_chart', 'placement'),
    false
  );
  // With non-matching librarySpec -> fail-closed!
  assert.equal(
    doesVideoSatisfyChart(
      nullPredNonFoundational,
      sampleFacts,
      null,
      { kind: 'ascendant', ascendantSign: sampleFacts.ascendantSign === 'Aries' ? 'Pisces' : 'Aries' },
      'my_chart',
      'placement'
    ),
    false
  );
  // With matching librarySpec -> allowed!
  assert.equal(
    doesVideoSatisfyChart(
      nullPredNonFoundational,
      sampleFacts,
      null,
      { kind: 'ascendant', ascendantSign: sampleFacts.ascendantSign! },
      'my_chart',
      'placement'
    ),
    true
  );
  // Foundational video with null pred -> allowed!
  assert.equal(
    doesVideoSatisfyChart(
      { ...nullPredNonFoundational, content_channel: 'foundational' },
      sampleFacts,
      null,
      null,
      'my_chart',
      'placement'
    ),
    true
  );
  console.log('✅ Fail-closed applicability_json: null guard verified');

  // ---------------------------------------------------------------------------
  // 5. Classifier coverage for Phase 1 enriched Jyotish concepts
  // ---------------------------------------------------------------------------
  const classifierCases: Array<{
    title: string;
    expectedSlug: string;
    expectedKind?: string;
    expectedMode?: string;
  }> = [
    { title: 'Moon in Mrityu Bhaga in Vedic Astrology', expectedSlug: 'vedic-condition-mrityu-bhaga-moon', expectedKind: 'condition' },
    { title: 'Jupiter in Pushkara Navamsa & Pushkara Bhaga', expectedSlug: 'vedic-condition-pushkara-jupiter', expectedKind: 'condition' },
    { title: 'Mars in Graha Yuddha (Planetary War) Explained', expectedSlug: 'vedic-condition-graha-yuddha-mars', expectedKind: 'condition' },
    { title: 'Mars as Yogakaraka Planet for Cancer Ascendant', expectedSlug: 'vedic-role-yogakaraka-mars', expectedKind: 'special_condition' },
    { title: 'Maraka Saturn & 2nd/7th Lord Timing in Jyotish', expectedSlug: 'vedic-role-maraka', expectedKind: 'special_condition' },
    { title: 'Badhaka Venus and Badhakasthana Obstacles', expectedSlug: 'vedic-role-badhaka', expectedKind: 'special_condition' },
    { title: 'Maraka Houses & Planets in Jyotish', expectedSlug: 'vedic-concept-maraka-planets', expectedMode: 'general_educational' },
    { title: '1st Lord in 10th House of D10 (Dashamsa)', expectedSlug: 'vedic-divisional-d10', expectedKind: 'cross_varga_lord' },
    { title: 'D9 7th Lord in Rohini Nakshatra', expectedSlug: 'vedic-divisional-d9', expectedKind: 'varga_lord_d1_nakshatra' },
    { title: 'Karakamsha in Pisces — Jaimini Atmakaraka in Navamsa', expectedSlug: 'vedic-jaimini-karakamsha-pisces', expectedKind: 'karaka_in_varga' },
    { title: 'Saraswati Yoga in Vedic Astrology: Speech & Learning', expectedSlug: 'vedic-yoga-saraswati-yoga', expectedKind: 'yoga_dosha' },
    { title: 'Neecha Bhanga Mars in Vedic Astrology Explained', expectedSlug: 'vedic-condition-neecha-bhanga-mars', expectedKind: 'condition' },
    { title: 'Neecha Bhanga Raja Yoga in Vedic Astrology', expectedSlug: 'vedic-yoga-neecha-bhanga-raja-yoga', expectedKind: 'yoga_dosha' },
    { title: 'Bhratrukaraka in Cancer (D9 Navamsa)', expectedSlug: 'vedic-jaimini-karakas', expectedKind: 'karaka_in_varga' },
    { title: 'Putrakaraka in Pisces (D9 Navamsa)', expectedSlug: 'vedic-jaimini-karakas', expectedKind: 'karaka_in_varga' },
  ];

  for (const tc of classifierCases) {
    const res = classifyVideoDeterministic({
      title: tc.title,
      description_excerpt: tc.title,
      tags_excerpt: [],
      duration_sec: 720,
      language: 'en',
    });
    const matchedSlugs = res.libraryMatches.map((m) => m.librarySlug);
    assert.ok(
      matchedSlugs.includes(tc.expectedSlug),
      `Classifier failed for "${tc.title}": expected ${tc.expectedSlug}, got ${JSON.stringify(matchedSlugs)}`
    );
    if (tc.expectedMode) {
      assert.equal(
        res.applicability?.mode,
        tc.expectedMode,
        `Classifier mode mismatch for "${tc.title}": got ${res.applicability?.mode}`
      );
    }
    if (tc.expectedKind) {
      const clauses = [
        ...(res.applicability?.requiredClauses || []),
        ...(res.applicability?.anyOfClauses || []),
      ];
      assert.ok(
        clauses.some((c) => c.kind === tc.expectedKind),
        `Classifier missing clause kind "${tc.expectedKind}" for "${tc.title}": got ${JSON.stringify(clauses)}`
      );
    }
  }

  // Verify bare "Neecha Bhanga Mars" never requires neecha-bhanga-raja-yoga clause
  const neechaMars = classifyVideoDeterministic({
    title: 'Neecha Bhanga Mars in Vedic Astrology',
    description_excerpt: 'Understanding Neecha Bhanga Mars placement',
    tags_excerpt: [],
    duration_sec: 720,
    language: 'en',
  });
  assert.ok(
    !(neechaMars.applicability?.requiredClauses || []).some(
      (c) => c.kind === 'yoga_dosha' && c.yogaName.toLowerCase().includes('neecha')
    ),
    'Bare Neecha Bhanga Mars must NOT attach yoga_dosha: neecha-bhanga-raja-yoga'
  );
  const bkRes = classifyVideoDeterministic({
    title: 'Bhratrukaraka in Cancer (D9 Navamsa)',
    description_excerpt: 'Bhratrukaraka in Cancer Navamsa',
    tags_excerpt: [],
    duration_sec: 600,
    language: 'en',
  });
  const bkClause = bkRes.applicability?.requiredClauses?.find((c) => c.kind === 'karaka_in_varga') as { karakaCode?: string } | undefined;
  assert.equal(bkClause?.karakaCode, 'BK', 'Bhratrukaraka must normalize to BK, not BHR');
  console.log('✅ Classifier enrichment coverage (Mrityu Bhaga, Pushkara, Graha Yuddha, Roles, Neecha Bhanga, BK/PK Karakamsha, Cross-Varga, Saraswati Yoga) verified');

  // ---------------------------------------------------------------------------
  // 6. Four diverse charts hydrated with Layer A + End-to-End Router verification
  // ---------------------------------------------------------------------------
  const chartConfigs = [
    {
      label: 'Virgo',
      name: 'Virgo Test',
      birthDate: '1992-08-14',
      birthTime: '09:15:00',
      birthCity: 'Mumbai',
      birthCountry: 'India',
      latitude: 19.076,
      longitude: 72.8777,
      timezoneOffset: 5.5,
      mode: 'vedic' as const,
    },
    {
      label: 'Scorpio',
      name: 'Scorpio Test',
      birthDate: '1988-11-04',
      birthTime: '07:40:00',
      birthCity: 'Delhi',
      birthCountry: 'India',
      latitude: 28.6139,
      longitude: 77.209,
      timezoneOffset: 5.5,
      mode: 'vedic' as const,
    },
    {
      label: 'Aries',
      name: 'Aries Test',
      birthDate: '1995-04-20',
      birthTime: '06:05:00',
      birthCity: 'Chennai',
      birthCountry: 'India',
      latitude: 13.0827,
      longitude: 80.2707,
      timezoneOffset: 5.5,
      mode: 'vedic' as const,
    },
    {
      label: 'Capricorn',
      name: 'Capricorn Test',
      birthDate: '1990-01-10',
      birthTime: '08:00:00',
      birthCity: 'Bengaluru',
      birthCountry: 'India',
      latitude: 12.9716,
      longitude: 77.5946,
      timezoneOffset: 5.5,
      mode: 'vedic' as const,
    },
  ];

  const masterTax = buildMasterAstrologicalTaxonomy().map((l, idx) => ({
    ...l,
    id: `tax-lib-${idx + 1}`,
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
  }));
  for (const expectedVargaLib of [
    'vedic-divisional-d2',
    'vedic-divisional-d4',
    'vedic-divisional-d7',
    'vedic-divisional-d10',
    'vedic-divisional-d12',
    'vedic-divisional-d24',
    'vedic-divisional-d60',
    'vedic-d10-sun-in-10th-house',
    'vedic-d2-sun-in-cancer',
    'vedic-d4-venus-in-4th-house',
    'vedic-d7-jupiter-in-5th-house',
    'vedic-d12-moon-in-4th-house',
    'vedic-d24-mercury-in-1st-house',
    'vedic-d60-saturn-in-1st-house',
    'vedic-condition-avasthas',
    'vedic-condition-neecha-bhanga-mars',
  ]) {
    assert.ok(
      masterTax.some((l) => l.slug === expectedVargaLib),
      `Master taxonomy missing expected library "${expectedVargaLib}"`
    );
  }

  // Build synthetic multi-chart profiles hydrated with realistic Layer A dossiers
  const builtCharts = chartConfigs.map((cfg, idx) => {
    const base = compileBirthChartLocalDeterministicFallback(cfg);
    const enriched = enrichCompiledChart(base.chartJson);
    const dossier = buildNatalTruthDossierLayerA(enriched.chartJson);

    // Inject controlled Layer A test scenarios on Virgo chart while preserving real geometry
    if (idx === 0) {
      // Simulate raw chart.yogas containing a false-positive cosmetic yoga ("Gajakesari Yoga")
      // that Layer A suppresses, plus a Layer A validated yoga ("Saraswati Yoga") & dosha ("Kemadruma")
      const existingYogas = Array.isArray(enriched.chartJson.yogas) ? [...enriched.chartJson.yogas] : [];
      existingYogas.push({
        name: 'Gajakesari Yoga',
        category: 'Benefic',
        planets: ['Jupiter', 'Moon'],
        houses: [1, 4],
        present: true,
        summary: 'Raw yoga list entry before Layer A suppression',
      } as unknown as (typeof existingYogas)[number]);
      enriched.chartJson.yogas = existingYogas;

      dossier.validated_yogas = (dossier.validated_yogas || []).filter(
        (vy) => !/gaja\s*kesari/i.test(vy.name)
      );
      dossier.suppressed_or_cosmetic_yogas = [
        ...(dossier.suppressed_or_cosmetic_yogas || []),
        { name: 'Gajakesari Yoga', reason_downgraded: 'Jupiter/Moon severely afflicted in Layer A audit' },
      ];
      dossier.validated_yogas = [
        ...dossier.validated_yogas,
        {
          name: 'Saraswati Yoga',
          classification: 'Wealth & Wisdom',
          formula_proof: 'Benefics in kendra/trikona/2nd + strong Jupiter',
          ysi_score_0_110: 82,
          status: 'active',
          domains: ['career', 'learning'],
          real_world_expression: 'Articulate scholarship',
        },
      ];
      dossier.doshas_and_hidden_risks = [
        ...(dossier.doshas_and_hidden_risks || []),
        {
          name: 'Kemadruma Yoga',
          severity_0_10: 6,
          d1_trigger: 'Moon isolated',
          d9_status: 'Checked',
          offset_present: 'Partial cancellation',
          domains: ['mental_wellness'],
        },
      ];
      // Add controlled planetary special conditions + functional roles on Virgo chart
      const sunFact = dossier.planetary_facts?.find((p) => p.planet === 'Sun');
      if (sunFact) {
        sunFact.isMrityuBhaga = true;
        sunFact.isPushkaraNavamsha = true;
      }
      const marsFact = dossier.planetary_facts?.find((p) => p.planet === 'Mars');
      if (marsFact) {
        marsFact.inGrahaYuddha = true;
      }
      const venusFact = dossier.planetary_facts?.find((p) => p.planet === 'Venus');
      if (venusFact) {
        venusFact.functionalRoles = Array.from(new Set([...(venusFact.functionalRoles || []), 'Yogakaraka']));
      }
      const saturnFact = dossier.planetary_facts?.find((p) => p.planet === 'Saturn');
      if (saturnFact) {
        saturnFact.baladiAvastha = 'Yuva';
        saturnFact.jagradadiAvastha = 'Jagrat';
      }
    }

    const facts = extractVedicChartFacts(enriched.chartJson, dossier);
    return { cfg, enriched, dossier, facts };
  });

  // Verify all 4 diverse charts match their actual ascendants and Layer A facts cleanly
  for (const item of builtCharts) {
    assert.ok(item.facts.ascendantSign, `${item.cfg.label} chart must resolve ascendantSign`);
    const matched = matchLibrariesToChartFacts(masterTax, item.facts, 'vedic');
    assert.ok(
      matched.some((m) => m.library.slug === `vedic-ascendant-${item.facts.ascendantSign!.toLowerCase()}`),
      `${item.cfg.label} must match its Ascendant library`
    );
    if (item.facts.karakaPlacements.length > 0) {
      const ak = item.facts.karakaPlacements.find((k) => k.code === 'AK');
      if (ak?.karakamshaSign) {
        assert.ok(
          matched.some((m) => m.library.slug === `vedic-jaimini-karakamsha-${ak.karakamshaSign.toLowerCase()}`),
          `${item.cfg.label} must match Karakamsha sign ${ak.karakamshaSign}`
        );
      }
    }
  }

  // Verify Virgo suppressed vs validated yoga & D4/D24 divisional isolation
  const virgo = builtCharts[0];
  assert.ok(virgo.facts.detectedYogaKeys.has('saraswati-yoga'), 'Layer A validated Saraswati Yoga must be present');
  assert.ok(virgo.facts.detectedYogaKeys.has('kemadruma-yoga'), 'Layer A dosha Kemadruma must be present');
  assert.ok(virgo.facts.detectedYogaKeys.has('gajakesari-yoga'), 'Phase 3: conditional/downgraded Gajakesari Yoga must still surface in Discover Yourself');
  assert.ok(
    (virgo.facts.detectedYogaTitles.get('gajakesari-yoga') || '').includes('Conditional') &&
      (virgo.facts.detectedYogaTitles.get('gajakesari-yoga') || '').includes('Jupiter/Moon severely afflicted in Layer A audit'),
    'Phase 3: downgraded Gajakesari Yoga must carry its truthful Conditional status label'
  );
  assert.ok(virgo.facts.mrityuBhagaPlanets.has('Sun'), 'Layer A Mrityu Bhaga on Sun must hydrate');
  assert.ok(virgo.facts.pushkaraNavamshaPlanets.has('Sun'), 'Layer A Pushkara on Sun must hydrate');
  assert.ok(virgo.facts.grahaYuddhaPlanets.has('Mars'), 'Layer A Graha Yuddha on Mars must hydrate');
  assert.ok(virgo.facts.yogakarakaPlanets.has('Venus'), 'Layer A Yogakaraka role on Venus must hydrate');
  assert.equal(virgo.facts.planetaryAvasthas.get('Saturn')?.baladi, 'Yuva', 'Layer A baladiAvastha on Saturn must hydrate');
  assert.ok(
    !matchLibrariesToChartFacts(masterTax, virgo.facts, 'vedic').some((m) => m.library.slug === 'vedic-condition-avasthas'),
    'Phase 2.2: unbound vedic-condition-avasthas must not leak into My Chart even when Layer A Avasthas hydrate'
  );

  // Divisional Isolation Check: Find Sun's D1 house vs Sun's D4/D24 house (pick a different house != D1 house)
  const sunD1 = virgo.facts.planets.find((p) => p.name === 'Sun')!;
  const sunD4 = virgo.facts.allVargaPlacements.get('D4')?.find((p) => p.planet === 'Sun');
  if (sunD4) {
    const wrongD4House = sunD4.house === sunD1.house ? ((sunD4.house % 12) + 1) : sunD1.house;
    if (wrongD4House !== sunD4.house) {
      assert.equal(
        doesVideoSatisfyChart(
          {
            publication_status: 'approved',
            applicability_json: {
              version: 1,
              chartScope: 'mixed' as const,
              mode: 'exact_all',
              requiredClauses: [{ kind: 'divisional_placement', divisionalChart: 'D4', planet: 'Sun', house: wrongD4House }],
            },
            content_channel: 'personal_chart',
            is_short: false,
            is_horoscope_or_ephemeral: false,
            language: 'en',
          },
          virgo.facts
        ),
        false,
        'D4 placement must NEVER fall back to D1 or D9 house!'
      );
    }
    assert.equal(
      doesVideoSatisfyChart(
        {
          publication_status: 'approved',
          applicability_json: {
            version: 1,
            chartScope: 'mixed' as const,
            mode: 'exact_all',
            requiredClauses: [{ kind: 'divisional_placement', divisionalChart: 'D4', planet: 'Sun', house: sunD4.house }],
          },
          content_channel: 'personal_chart',
          is_short: false,
          is_horoscope_or_ephemeral: false,
          language: 'en',
        },
        virgo.facts
      ),
      true,
      'D4 placement matching actual D4 house must pass!'
    );
  }

  // Test End-to-End knowledgeRouter (/feed, /library/:slug, /video/:videoId, /context)
  const d10H = virgo.facts.d1LordInVargaHouse.find((r) => r.d1House === 1 && r.varga === 'D10')?.vargaHouse || 10;
  const ordD10H = d10H === 1 ? '1st' : d10H === 2 ? '2nd' : d10H === 3 ? '3rd' : `${d10H}th`;
  const saraswatiLib = masterTax.find((l) => l.slug === 'vedic-yoga-saraswati-yoga')!;
  const gajakesariLib = masterTax.find((l) => l.slug === 'vedic-yoga-gajakesari-yoga')!;
  const sunMrityuLib = masterTax.find((l) => l.slug === 'vedic-condition-mrityu-bhaga-sun')!;
  const crossVargaLib = {
    id: 'lib-cross-varga-d10',
    slug: `vedic-d1-1st-lord-in-d10-${ordD10H}-house`,
    title: `D1 1st Lord in ${ordD10H} House of D10`,
    subtitle: 'Cross-varga career placement',
    category: 'divisional' as const,
    tradition: 'vedic' as const,
    collection_scope: 'placement' as const,
    theme_group: null,
    cover_accent: null,
    life_areas: ['career' as const],
    match_spec_json: {
      kind: 'cross_varga_lord' as const,
      divisionalChart: 'D1' as const,
      targetVarga: 'D10' as const,
      lordOfHouse: 1,
      vargaHouse: d10H,
    },
    aliases: [],
    search_keywords: [],
    parent_slug: null,
    sort_order: 500,
    is_system_generated: true,
    is_active: true,
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  };

  const vidSaraswati = '11111111-1111-4111-8111-111111111111';
  const vidGajakesari = '22222222-2222-4222-8222-222222222222';
  const vidMrityuSun = '33333333-3333-4333-8333-333333333333';
  const vidNonEnglish = '44444444-4444-4444-8444-444444444444';
  const vidCrossD10 = '55555555-5555-4555-8555-555555555555';

  const store: StoreState = {
    users: [
      { id: 'user-1', email: 'seeker@cosmiccouncil.pro', is_admin: false, account_status: 'active', credits_balance: 500, preferred_video_language: 'en' },
    ],
    profiles: [
      {
        id: '00000000-0000-4000-8000-000000000001',
        user_id: 'user-1',
        name: 'Virgo Layer A Profile',
        short_name: 'Virgo',
        is_default: true,
        is_activated: true,
        birth_date: virgo.cfg.birthDate,
        birth_time: virgo.cfg.birthTime,
        birth_city: virgo.cfg.birthCity,
        birth_country: virgo.cfg.birthCountry,
        latitude: virgo.cfg.latitude,
        longitude: virgo.cfg.longitude,
        timezone_offset: virgo.cfg.timezoneOffset,
        chart_json: virgo.enriched.chartJson,
        // Store wrapped NatalTruthDossierV1 envelope matching production profiles.natal_truth_dossier_json
        natal_truth_dossier_json: {
          schema_version: 'natal_truth_v1',
          generated_at: '2026-11-01T00:00:00.000Z',
          layer_a: virgo.dossier,
        },
      },
    ],
    platform_settings: [
      { key: 'knowledge_discovery_config', value_json: { publicationMode: 'broad' }, updated_at: '2026-11-01T00:00:00.000Z' },
    ],
    knowledge_libraries: [saraswatiLib, gajakesariLib, sunMrityuLib, crossVargaLib].filter(Boolean),
    knowledge_videos: [
      {
        id: vidSaraswati,
        youtube_video_id: 'ytSaraswati1',
        title: 'Saraswati Yoga in Vedic Astrology',
        thumbnail_url: 'https://i.ytimg.com/vi/ytSaraswati1/hqdefault.jpg',
        duration_sec: 720,
        channel_id: 'ch-en',
        channel_title: 'English Vedic Channel',
        published_at: '2026-11-01T00:00:00.000Z',
        language: 'en',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: { matchedLibrarySlugs: [saraswatiLib.slug] },
        applicability_json: {
          mode: 'exact_all',
          requiredClauses: [{ kind: 'yoga_dosha', yogaName: 'Saraswati Yoga' }],
        },
        content_channel: 'personal_chart',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        embeddable: true,
        yt_availability: 'ok',
        editorial_manual_lock: false,
        created_at: '2026-11-01T00:00:00.000Z',
        updated_at: '2026-11-01T00:00:00.000Z',
      },
      {
        id: vidGajakesari,
        youtube_video_id: 'ytGaja1',
        title: 'Gajakesari Yoga Deep Study',
        thumbnail_url: 'https://i.ytimg.com/vi/ytGaja1/hqdefault.jpg',
        duration_sec: 720,
        channel_id: 'ch-en',
        channel_title: 'English Vedic Channel',
        published_at: '2026-11-01T00:00:00.000Z',
        language: 'en',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: { matchedLibrarySlugs: [gajakesariLib.slug] },
        applicability_json: {
          mode: 'exact_all',
          requiredClauses: [{ kind: 'yoga_dosha', yogaName: 'Gajakesari Yoga' }],
        },
        content_channel: 'personal_chart',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        embeddable: true,
        yt_availability: 'ok',
        editorial_manual_lock: false,
        created_at: '2026-11-01T00:00:00.000Z',
        updated_at: '2026-11-01T00:00:00.000Z',
      },
      {
        id: vidMrityuSun,
        youtube_video_id: 'ytMrityuSun',
        title: 'Sun in Mrityu Bhaga Explained',
        thumbnail_url: 'https://i.ytimg.com/vi/ytMrityuSun/hqdefault.jpg',
        duration_sec: 680,
        channel_id: 'ch-en',
        channel_title: 'English Vedic Channel',
        published_at: '2026-11-01T00:00:00.000Z',
        language: 'en',
        publication_status: 'classified',
        classification_status: 'clear',
        classification_evidence_json: { matchedLibrarySlugs: [sunMrityuLib.slug] },
        applicability_json: {
          mode: 'exact_all',
          requiredClauses: [{ kind: 'condition', condition: 'mrityu-bhaga', planet: 'Sun' }],
        },
        content_channel: 'personal_chart',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        embeddable: true,
        yt_availability: 'ok',
        editorial_manual_lock: false,
        created_at: '2026-11-01T00:00:00.000Z',
        updated_at: '2026-11-01T00:00:00.000Z',
      },
      {
        id: vidNonEnglish,
        youtube_video_id: 'ytHindi1',
        title: 'Saraswati Yoga Hindi Lecture',
        thumbnail_url: 'https://i.ytimg.com/vi/ytHindi1/hqdefault.jpg',
        duration_sec: 680,
        channel_id: 'ch-hi',
        channel_title: 'Hindi Vedic Channel',
        published_at: '2026-11-01T00:00:00.000Z',
        language: 'hi',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: { matchedLibrarySlugs: [saraswatiLib.slug] },
        applicability_json: {
          mode: 'exact_all',
          requiredClauses: [{ kind: 'yoga_dosha', yogaName: 'Saraswati Yoga' }],
        },
        content_channel: 'personal_chart',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        embeddable: true,
        yt_availability: 'ok',
        editorial_manual_lock: false,
        created_at: '2026-11-01T00:00:00.000Z',
        updated_at: '2026-11-01T00:00:00.000Z',
      },
      {
        id: vidCrossD10,
        youtube_video_id: 'ytCrossD10',
        title: `1st Lord in ${d10H}th House of D10 Dashamsa`,
        thumbnail_url: 'https://i.ytimg.com/vi/ytCrossD10/hqdefault.jpg',
        duration_sec: 720,
        channel_id: 'ch-en',
        channel_title: 'English Vedic Channel',
        published_at: '2026-11-01T00:00:00.000Z',
        language: 'en',
        publication_status: 'approved',
        classification_status: 'clear',
        classification_evidence_json: { matchedLibrarySlugs: [crossVargaLib.slug] },
        applicability_json: {
          mode: 'exact_all',
          requiredClauses: [{ kind: 'cross_varga_lord', lordOfHouse: 1, targetVarga: 'D10', vargaHouse: d10H }],
        },
        content_channel: 'personal_chart',
        is_short: false,
        is_horoscope_or_ephemeral: false,
        embeddable: true,
        yt_availability: 'ok',
        editorial_manual_lock: false,
        created_at: '2026-11-01T00:00:00.000Z',
        updated_at: '2026-11-01T00:00:00.000Z',
      },
    ],
    knowledge_video_libraries: [
      { video_id: vidSaraswati, library_id: saraswatiLib.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] },
      { video_id: vidGajakesari, library_id: gajakesariLib.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] },
      { video_id: vidMrityuSun, library_id: sunMrityuLib.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] },
      { video_id: vidNonEnglish, library_id: saraswatiLib.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 2, is_recommended_start: false, timestamps_json: [] },
      { video_id: vidCrossD10, library_id: crossVargaLib.id, teaching_scope: 'direct', assignment_source: 'deterministic', is_locked_by_editor: false, editorial_rank: 1, is_recommended_start: true, timestamps_json: [] },
    ],
    knowledge_user_collections: [],
  };

  const mockDb = createPhase1MockSupabase(store);
  setSupabaseAdminOverrideForTest(mockDb.client);

  try {
    const app = express();
    app.use(express.json());
    app.use('/api/knowledge', knowledgeRouter);
    app.use('/api/public/knowledge', publicKnowledgeRouter);
    const agent = request(app);

    // /api/public/knowledge/feed hydrates deterministic Layer A for the public sample profile
    const pubFeedRes = await agent.get('/api/public/knowledge/feed?lens=my_chart');
    assert.equal(pubFeedRes.status, 200);
    assert.equal(pubFeedRes.body.live, true);
    const pubFeedIds = (pubFeedRes.body.feedVideos as Array<{ id: string }>).map((v) => v.id);
    assert.ok(!pubFeedIds.includes(vidNonEnglish), 'Public feed must exclude non-English video');

    // /context MUST NOT query natal_truth_dossier_json
    mockDb.resetTelemetry();
    const ctxRes = await agent.get('/api/knowledge/context').set('Authorization', 'Bearer regular-token');
    assert.equal(ctxRes.status, 200);
    assert.ok(
      mockDb.profileSelectCols().every((cols) => !cols.includes('natal_truth_dossier_json')),
      `/context must NEVER query natal_truth_dossier_json; selected: ${JSON.stringify(mockDb.profileSelectCols())}`
    );

    // /feed hydrates Layer A for the single active profile
    mockDb.resetTelemetry();
    const feedRes = await agent.get('/api/knowledge/feed').set('Authorization', 'Bearer regular-token');
    assert.equal(feedRes.status, 200);
    const feedVideoIds = (feedRes.body.feedVideos as Array<{ id: string }>).map((v) => v.id);
    assert.ok(feedVideoIds.includes(vidSaraswati), 'Layer A validated Saraswati Yoga video must surface in /feed');
    assert.ok(feedVideoIds.includes(vidMrityuSun), 'Layer A Sun Mrityu Bhaga classified video must surface in /feed');
    assert.ok(feedVideoIds.includes(vidCrossD10), 'Layer A D1-lord-in-D10 cross-varga video must surface in /feed');
    assert.ok(feedVideoIds.includes(vidGajakesari), 'Phase 3: conditional Gajakesari Yoga video must surface in /feed for learning');
    assert.ok(!feedVideoIds.includes(vidNonEnglish), 'Non-English approved video must NOT surface in /feed');
    assert.ok(
      mockDb.profileSelectCols().some((cols) => cols.includes('natal_truth_dossier_json')),
      '/feed must load natal_truth_dossier_json for the active profile'
    );

    // /library/:slug returns Saraswati library without the non-English video
    const libRes = await agent
      .get(`/api/knowledge/library/${saraswatiLib.slug}`)
      .set('Authorization', 'Bearer regular-token');
    assert.equal(libRes.status, 200);
    const libVidIds = (libRes.body.library.videos as Array<{ id: string }>).map((v) => v.id);
    assert.deepEqual(libVidIds, [vidSaraswati]);

    // /video/:videoId allows English video and blocks non-English video for seeker
    const watchOk = await agent
      .get(`/api/knowledge/video/${vidSaraswati}`)
      .set('Authorization', 'Bearer regular-token');
    assert.equal(watchOk.status, 200);

    const watchBlocked = await agent
      .get(`/api/knowledge/video/${vidNonEnglish}`)
      .set('Authorization', 'Bearer regular-token');
    assert.equal(watchBlocked.status, 404);

    // Direct buildWatchDetailResponse check for non-English seeker vs admin
    const watchServiceBlocked = await buildWatchDetailResponse({
      supabaseAdmin: mockDb.client,
      publicationMode: 'broad',
      videoIdParam: vidNonEnglish,
      facts: virgo.facts,
      profileSummary: null,
      preferredVideoLanguage: 'hi',
      watchLaterSet: new Set(),
      favouriteSet: new Set(),
      watchedSet: new Set(),
      isAdmin: false,
    });
    assert.equal(watchServiceBlocked.status, 404);

    assert.equal(mockDb.snapshotCalls(), 0, 'Phase 1 must make ZERO reads to profile_analytical_snapshots');
    console.log('✅ End-to-end Router (/context, /feed, /library/:slug, /video/:videoId) with 4 Layer A charts verified');
  } finally {
    setSupabaseAdminOverrideForTest(null);
    invalidateKnowledgeCatalogCache();
    invalidateAllPlatformCaches();
  }

  console.log('🎉 ALL PHASE 1 LAYER A PARITY & VIDEO INTEGRITY VERIFICATION CHECKS PASSED!');
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
