/**
 * Offline Verification Suite for Phase 2: YouTube API Engine & Resumable Importer
 *
 * Uses mocked fetch & in-memory Supabase admin double (0 live YouTube calls, 0 live DB mutations).
 * Usage: npx tsx scripts/verifyKnowledgePhase2.ts
 */

import assert from 'node:assert/strict';
import type { SupabaseClient } from '@supabase/supabase-js';
import { setSupabaseAdminOverrideForTest } from '../server/lib/supabaseAdmin';
import {
  addYouTubeApiKeys,
  clearYouTubeApiKey,
  getYouTubeSettingsStatus,
  parseYouTubeSourceBatch,
  parseYouTubeSourceInput,
  removeYouTubeApiKey,
  sanitizeErrorText,
  saveYouTubeApiKey,
  testYouTubeConnection,
} from '../server/services/youtubeEngine';
import {
  createKnowledgeImportJob,
  isImportJobWorkerActive,
  kickBackgroundImportJob,
  pauseImportJob,
  previewYouTubeSources,
  refreshStaleVideos,
  resumeImportJob,
  retryFailedImportJob,
  stepKnowledgeImportJob,
} from '../server/services/knowledgeImporter';

interface MemoryStore {
  platform_settings: Array<Record<string, unknown>>;
  knowledge_libraries: Array<Record<string, unknown>>;
  knowledge_sources: Array<Record<string, unknown>>;
  knowledge_videos: Array<Record<string, unknown>>;
  knowledge_source_videos: Array<Record<string, unknown>>;
  knowledge_video_libraries: Array<Record<string, unknown>>;
  knowledge_import_jobs: Array<Record<string, unknown>>;
  knowledge_api_logs: Array<Record<string, unknown>>;
}

function createMockSupabase(store: MemoryStore): SupabaseClient {
  let idSeq = 1;
  const nextUuid = (prefix: string) => `${prefix}-${idSeq++}`;

  class QueryBuilder {
    private rows: Array<Record<string, unknown>>;
    private filters: Array<(r: Record<string, unknown>) => boolean> = [];
    private orderBy: { col: string; asc: boolean } | null = null;
    private limitNum: number | null = null;
    private rangeBounds: [number, number] | null = null;
    private mode: 'select' | 'insert' | 'update' | 'upsert' = 'select';
    private payload: unknown = null;
    private onConflictCols: string[] = [];
    private expectSingle: 'none' | 'single' | 'maybe' = 'none';

    constructor(private table: keyof MemoryStore) {
      this.rows = store[table];
    }

    select() {
      return this;
    }

    insert(data: Record<string, unknown> | Array<Record<string, unknown>>) {
      this.mode = 'insert';
      this.payload = data;
      return this;
    }

    update(patch: Record<string, unknown>) {
      this.mode = 'update';
      this.payload = patch;
      return this;
    }

    upsert(data: Record<string, unknown> | Array<Record<string, unknown>>, opts?: { onConflict?: string }) {
      this.mode = 'upsert';
      this.payload = data;
      this.onConflictCols = opts?.onConflict ? opts.onConflict.split(',').map((s) => s.trim()) : [];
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

    not(col: string, op: string, val: unknown) {
      if (op === 'is' && val === null) {
        this.filters.push((r) => r[col] !== null && r[col] !== undefined);
      }
      return this;
    }

    gte(col: string, val: unknown) {
      this.filters.push((r) => String(r[col] || '') >= String(val));
      return this;
    }

    or(expr: string) {
      // Minimal parser for yt_metadata_fetched_at.is.null,yt_metadata_fetched_at.lt.<iso>
      if (expr.includes('yt_metadata_fetched_at')) {
        const ltMatch = expr.match(/yt_metadata_fetched_at\.lt\.([^,]+)/);
        const cutoff = ltMatch ? ltMatch[1] : '';
        this.filters.push(
          (r) => !r.yt_metadata_fetched_at || String(r.yt_metadata_fetched_at) < cutoff
        );
      }
      return this;
    }

    order(col: string, opts?: { ascending?: boolean }) {
      this.orderBy = { col, asc: opts?.ascending !== false };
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
      const now = new Date().toISOString();

      if (this.mode === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted = items.map((item) => {
          const rec = {
            id: nextUuid(String(this.table)),
            created_at: now,
            updated_at: now,
            ...(item as Record<string, unknown>),
          };
          this.rows.push(rec);
          return { ...rec };
        });
        return {
          data: this.expectSingle === 'single' ? inserted[0] : inserted,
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
            Object.assign(existing, item, { updated_at: now });
            out.push({ ...existing });
          } else {
            const rec = {
              id: nextUuid(String(this.table)),
              created_at: now,
              updated_at: now,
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
        const cloned = matched.map((r) => ({ ...r }));
        return {
          data:
            this.expectSingle === 'single'
              ? cloned[0] || null
              : this.expectSingle === 'maybe'
              ? cloned[0] || null
              : cloned,
          error: null,
        };
      }

      let result = [...matched];
      if (this.orderBy) {
        const { col, asc } = this.orderBy;
        result.sort((a, b) => {
          const av = a[col] == null ? '' : String(a[col]);
          const bv = b[col] == null ? '' : String(b[col]);
          return asc ? av.localeCompare(bv) : bv.localeCompare(av);
        });
      }
      if (this.rangeBounds) {
        result = result.slice(this.rangeBounds[0], this.rangeBounds[1] + 1);
      } else if (this.limitNum !== null) {
        result = result.slice(0, this.limitNum);
      }

      const cloned = result.map((r) => ({ ...r }));
      return {
        data:
          this.expectSingle === 'single'
            ? cloned[0] || null
            : this.expectSingle === 'maybe'
            ? cloned[0] || null
            : cloned,
        error: null,
      };
    }
  }

  return {
    from(table: keyof MemoryStore) {
      return new QueryBuilder(table);
    },
  } as unknown as SupabaseClient;
}

async function runTests() {
  // 1. Source & URL Parsing Verification
  const handleSrc = parseYouTubeSourceInput('https://www.youtube.com/@VedicSageAstrology/videos');
  assert.equal(handleSrc.sourceType, 'channel');
  assert.equal(handleSrc.lookupKind, 'forHandle');
  assert.equal(handleSrc.lookupValue, '@VedicSageAstrology');

  const chIdSrc = parseYouTubeSourceInput('https://youtube.com/channel/UC1234567890123456789012');
  assert.equal(chIdSrc.sourceType, 'channel');
  assert.equal(chIdSrc.lookupKind, 'id');

  const plSrc = parseYouTubeSourceInput('https://www.youtube.com/playlist?list=PLabcdef1234567890');
  assert.equal(plSrc.sourceType, 'playlist');
  assert.equal(plSrc.youtubeSourceId, 'PLabcdef1234567890');

  const watchWithPlaylistSrc = parseYouTubeSourceInput(
    'https://www.youtube.com/watch?v=HIBNdSK0RSo&list=PL302BFD8E741A1B5A'
  );
  assert.equal(watchWithPlaylistSrc.sourceType, 'playlist');
  assert.equal(watchWithPlaylistSrc.youtubeSourceId, 'PL302BFD8E741A1B5A');
  assert.equal(
    watchWithPlaylistSrc.normalizedUrl,
    'https://www.youtube.com/playlist?list=PL302BFD8E741A1B5A'
  );

  const shortWithPlaylistSrc = parseYouTubeSourceInput(
    'https://youtu.be/HIBNdSK0RSo?list=PL302BFD8E741A1B5A'
  );
  assert.equal(shortWithPlaylistSrc.sourceType, 'playlist');
  assert.equal(shortWithPlaylistSrc.youtubeSourceId, 'PL302BFD8E741A1B5A');

  const watchMixSrc = parseYouTubeSourceInput(
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=RDdQw4w9WgXcQ'
  );
  assert.equal(watchMixSrc.sourceType, 'single_video');
  assert.equal(watchMixSrc.youtubeSourceId, 'dQw4w9WgXcQ');

  const shortLinkSrc = parseYouTubeSourceInput('https://youtu.be/dQw4w9WgXcQ?t=42');
  assert.equal(shortLinkSrc.sourceType, 'single_video');
  assert.equal(shortLinkSrc.youtubeSourceId, 'dQw4w9WgXcQ');

  const shortsSrc = parseYouTubeSourceInput('https://www.youtube.com/shorts/AbCdEf12345');
  assert.equal(shortsSrc.sourceType, 'single_video');
  assert.equal(shortsSrc.isShortUrl, true);

  const batch = parseYouTubeSourceBatch(`
    https://www.youtube.com/watch?v=vidOne12345
    https://youtu.be/vidOne12345
    https://evil.example.com/watch?v=vidOne12345
    @JyotishScholar
  `);
  assert.equal(batch.valid.length, 2); // Deduplicated vidOne12345 + @JyotishScholar
  assert.equal(batch.invalid.length, 1);
  assert.ok(batch.invalid[0].error.includes('evil.example.com'));

  assert.equal(
    sanitizeErrorText('Error calling https://googleapis.com/x?key=AIzaSySecret1234567890&part=id'),
    'Error calling https://googleapis.com/x?key=[REDACTED]&part=id'
  );

  // 2. Mock Store + Mock Fetch Setup
  const store: MemoryStore = {
    platform_settings: [],
    knowledge_libraries: [
      {
        id: 'lib-1',
        slug: 'vedic-mars-in-9th-house',
        title: 'Mars in the Ninth House',
        collection_scope: 'placement',
      },
      {
        id: 'lib-2',
        slug: 'vedic-saturn-in-10th-house',
        title: 'Saturn in the Tenth House',
        collection_scope: 'placement',
      },
      {
        id: 'lib-cosmic-root',
        slug: 'cosmic-library-root',
        title: 'Cosmic Library — General',
        collection_scope: 'astrology',
      },
    ],
    knowledge_sources: [],
    knowledge_videos: [],
    knowledge_source_videos: [],
    knowledge_video_libraries: [],
    knowledge_import_jobs: [],
    knowledge_api_logs: [],
  };

  setSupabaseAdminOverrideForTest(createMockSupabase(store));

  const originalFetch = globalThis.fetch;
  const originalEnvKey = process.env.YOUTUBE_DATA_API_KEY;
  process.env.YOUTUBE_DATA_API_KEY = 'AIzaSyEnvFallbackKey00012345';

  let simulatedErrorMode: 'none' | 'quota' | 'bad_key' | 'refresh_missing' | 'primary_quota_failover' = 'none';
  let playlistPageCalls = 0;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const urlStr = String(input);
    const parsed = new URL(urlStr);

    if (
      simulatedErrorMode === 'quota' ||
      (simulatedErrorMode === 'primary_quota_failover' &&
        parsed.searchParams.get('key') === 'AIzaSyPrimaryExhaustedKey1111')
    ) {
      return new Response(
        JSON.stringify({
          error: {
            code: 403,
            message: 'The request cannot be completed because you have exceeded your quota.',
            errors: [{ reason: 'quotaExceeded' }],
          },
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (simulatedErrorMode === 'bad_key') {
      return new Response(
        JSON.stringify({
          error: {
            code: 400,
            message: 'API key not valid. Please pass a valid API key.',
            errors: [{ reason: 'keyInvalid' }],
          },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (parsed.pathname.endsWith('/channels')) {
      return new Response(
        JSON.stringify({
          items: [
            {
              id: 'UC9999999999999999999999',
              snippet: { title: 'Observatory Jyotish Channel' },
              contentDetails: { relatedPlaylists: { uploads: 'UU9999999999999999999999' } },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (parsed.pathname.endsWith('/playlistItems')) {
      playlistPageCalls += 1;
      const pageToken = parsed.searchParams.get('pageToken');
      if (!pageToken) {
        return new Response(
          JSON.stringify({
            nextPageToken: 'PAGE_2_TOKEN',
            pageInfo: { totalResults: 3 },
            items: [
              { snippet: { title: 'Mars in 9th House Explained', position: 0 }, contentDetails: { videoId: 'vidMars9001' } },
              { snippet: { title: 'Short Clip #shorts', position: 1 }, contentDetails: { videoId: 'vidShrt0002' } },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          pageInfo: { totalResults: 3 },
          items: [
            { snippet: { title: 'Saturn in 10th House Principles', position: 2 }, contentDetails: { videoId: 'vidSat10003' } },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (parsed.pathname.endsWith('/videos')) {
      const ids = (parsed.searchParams.get('id') || '').split(',');
      const items: unknown[] = [];
      for (const id of ids) {
        if (simulatedErrorMode === 'refresh_missing' && id === 'vidSat10003') {
          continue; // Simulate deleted/private video on refresh
        }
        if (id === 'vidMars9001') {
          items.push({
            id,
            snippet: {
              title: simulatedErrorMode === 'refresh_missing' ? 'Mars in 9th House (Updated Title)' : 'Mars in 9th House Explained',
              description: 'Deep dive on Mars in the 9th house.',
              tags: ['mars', '9th house', 'vedic'],
              channelId: 'UC9999999999999999999999',
              channelTitle: 'Observatory Jyotish Channel',
              publishedAt: '2026-01-10T00:00:00Z',
              defaultAudioLanguage: 'en',
            },
            contentDetails: { duration: 'PT18M30S' },
            status: { privacyStatus: 'public', embeddable: true, uploadStatus: 'processed' },
          });
        } else if (id === 'vidShrt0002') {
          items.push({
            id,
            snippet: {
              title: 'Quick Tip #shorts',
              channelId: 'UC9999999999999999999999',
              channelTitle: 'Observatory Jyotish Channel',
              publishedAt: '2026-01-11T00:00:00Z',
            },
            contentDetails: { duration: 'PT45S' },
            status: { privacyStatus: 'public', embeddable: true, uploadStatus: 'processed' },
          });
        } else if (id === 'vidSat10003') {
          items.push({
            id,
            snippet: {
              title: 'Saturn in 10th House Principles',
              channelId: 'UC9999999999999999999999',
              channelTitle: 'Observatory Jyotish Channel',
              publishedAt: '2026-01-12T00:00:00Z',
            },
            contentDetails: { duration: 'PT25M10S' },
            status: { privacyStatus: 'public', embeddable: true, uploadStatus: 'processed' },
          });
        }
      }
      return new Response(JSON.stringify({ items }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({}), { status: 404 });
  }) as typeof fetch;

  try {
    // 3. Credential Encryption & Error Categorization
    const envStatus = await getYouTubeSettingsStatus();
    assert.equal(envStatus.keySource, 'env');
    assert.ok(envStatus.maskedKey && !envStatus.maskedKey.includes('EnvFallbackKey'));

    const savedRes = await saveYouTubeApiKey('AIzaSyCustomAdminSecret987654321', 'admin-1');
    assert.equal(savedRes.ok, true);
    assert.equal(savedRes.status?.keySource, 'database');
    assert.equal(savedRes.status?.hasDatabaseOverride, true);
    assert.ok(!JSON.stringify(savedRes).includes('CustomAdminSecret987654321'));

    const okProbe = await testYouTubeConnection();
    assert.equal(okProbe.ok, true);

    simulatedErrorMode = 'bad_key';
    const badProbe = await testYouTubeConnection();
    assert.equal(badProbe.ok, false);
    assert.equal(badProbe.errorCategory, 'invalid_credentials');
    simulatedErrorMode = 'none';

    // 4. Multi-page Channel Import with Failure Recovery & Pause/Resume
    const created = await createKnowledgeImportJob(
      'admin-1',
      'https://www.youtube.com/@ObservatoryJyotish',
      { defaultTradition: 'vedic' }
    );
    const jobId = created.job.id;

    // Step 1: Discover page 1 (2 videos)
    const s1 = await stepKnowledgeImportJob(jobId, { batchSize: 1 });
    assert.equal(s1.stepSummary.action, 'discover');
    assert.equal(s1.job.counters_json.discovered, 2);

    // Step 2: Hydrate first video (batchSize=1)
    const s2 = await stepKnowledgeImportJob(jobId, { batchSize: 1 });
    assert.equal(s2.stepSummary.action, 'hydrate');
    assert.equal(s2.job.counters_json.newlyAdded, 1);

    // Simulate quota error mid-job!
    simulatedErrorMode = 'quota';
    const sFail = await stepKnowledgeImportJob(jobId, { batchSize: 1 });
    assert.equal(sFail.job.status, 'failed');
    assert.equal(sFail.job.last_error_code, 'quota_exceeded');
    simulatedErrorMode = 'none';

    // Retry & Pause/Resume
    const retried = await retryFailedImportJob(jobId);
    assert.equal(retried?.status, 'pending');
    await pauseImportJob(jobId);
    const pausedStep = await stepKnowledgeImportJob(jobId, { batchSize: 1 });
    assert.equal(pausedStep.stepSummary.action, 'noop');
    await resumeImportJob(jobId);

    // Finish remaining steps cleanly
    let finalJob = sFail.job;
    for (let guard = 0; guard < 10; guard++) {
      const next = await stepKnowledgeImportJob(jobId, { batchSize: 10 });
      finalJob = next.job;
      if (finalJob.status === 'completed') break;
    }

    assert.equal(finalJob.status, 'completed');
    assert.equal(playlistPageCalls, 2);
    assert.equal(store.knowledge_videos.length, 3);
    assert.equal(finalJob.counters_json.excludedShortsOrHoroscopes, 1);

    // 5. Lock Editorial Work -> Re-import -> Verify Zero Duplication & Preserved Editorial Lock
    const marsVideo = store.knowledge_videos.find((v) => v.youtube_video_id === 'vidMars9001')!;
    marsVideo.publication_status = 'approved';
    marsVideo.editorial_manual_lock = true;
    marsVideo.editorial_notes = 'Founder locked teaching note';

    const reimport = await createKnowledgeImportJob(
      'admin-1',
      'https://www.youtube.com/@ObservatoryJyotish'
    );
    for (let guard = 0; guard < 10; guard++) {
      const step = await stepKnowledgeImportJob(reimport.job.id, { batchSize: 15 });
      if (step.job.status === 'completed') break;
    }

    assert.equal(store.knowledge_videos.length, 3, 'Re-import must not duplicate canonical videos');
    assert.equal(marsVideo.publication_status, 'approved');
    assert.equal(marsVideo.editorial_notes, 'Founder locked teaching note');

    // 5b. Direct folder import with skipDuplicates=false on locked existing video must still link target folder
    const satVideoPreLock = store.knowledge_videos.find((v) => v.youtube_video_id === 'vidSat10003')!;
    satVideoPreLock.publication_status = 'needs_review';
    satVideoPreLock.editorial_manual_lock = true;

    const directPlacementJob = await createKnowledgeImportJob(
      'admin-1',
      'https://www.youtube.com/@ObservatoryJyotish',
      {
        forceDirectLibrarySlug: 'vedic-saturn-in-10th-house',
        linkExistingToTarget: true,
        skipDuplicates: false,
      }
    );
    for (let guard = 0; guard < 10; guard++) {
      const step = await stepKnowledgeImportJob(directPlacementJob.job.id, { batchSize: 15 });
      if (step.job.status === 'completed') break;
    }
    assert.ok(
      store.knowledge_video_libraries.some(
        (l) =>
          l.video_id === marsVideo.id &&
          l.library_id === 'lib-2' &&
          l.assignment_source === 'manual' &&
          l.is_locked_by_editor === true
      ),
      'Direct placement import with skipDuplicates=false must still create manual locked link on editorial_manual_lock=true videos'
    );
    assert.equal(marsVideo.editorial_notes, 'Founder locked teaching note');

    const directCosmicJob = await createKnowledgeImportJob(
      'admin-1',
      'https://www.youtube.com/@ObservatoryJyotish',
      {
        forceDirectLibrarySlug: 'cosmic-library-root',
        linkExistingToTarget: true,
        skipDuplicates: false,
      }
    );
    for (let guard = 0; guard < 10; guard++) {
      const step = await stepKnowledgeImportJob(directCosmicJob.job.id, { batchSize: 15 });
      if (step.job.status === 'completed') break;
    }
    assert.ok(
      store.knowledge_video_libraries.some(
        (l) =>
          l.video_id === satVideoPreLock.id &&
          l.library_id === 'lib-cosmic-root' &&
          l.assignment_source === 'manual' &&
          l.is_locked_by_editor === true
      ),
      'Cosmic Library import with skipDuplicates=false must link locked existing videos'
    );
    assert.equal(
      satVideoPreLock.publication_status,
      'approved',
      'Cosmic Library direct import must auto-approve eligible pending videos even when editorial_manual_lock=true'
    );

    // 6. Stale Refresh & Missing/Private Video Handling
    marsVideo.yt_metadata_fetched_at = '2025-01-01T00:00:00Z';
    const satVideo = store.knowledge_videos.find((v) => v.youtube_video_id === 'vidSat10003')!;
    satVideo.yt_metadata_fetched_at = '2025-01-01T00:00:00Z';
    satVideo.publication_status = 'approved';

    simulatedErrorMode = 'refresh_missing';
    const refreshRes = await refreshStaleVideos(25, 50);
    assert.equal(refreshRes.staleQueried, 2);
    assert.equal(refreshRes.markedUnavailableCount, 1);
    assert.equal(marsVideo.title, 'Mars in 9th House (Updated Title)');
    assert.equal(marsVideo.publication_status, 'approved');
    assert.equal(satVideo.yt_availability, 'unavailable');
    assert.equal(satVideo.publication_status, 'unavailable');

    // 7. Pre-Import Preview, Automatic Duplicate Rejection & Background Runner
    simulatedErrorMode = 'none';
    const preview = await previewYouTubeSources('https://www.youtube.com/@ObservatoryJyotish');
    assert.equal(preview.items.length, 3);
    assert.equal(preview.summary.totalInSources, 3);
    assert.equal(preview.summary.duplicateCount, 3, 'All 3 videos already in store should be flagged as duplicates');
    assert.equal(preview.summary.newCount, 0);
    assert.ok(preview.items.every((item) => item.alreadyImported === true));

    // Clear 1 video from store and add a new selected import + verify duplicate rejection + background worker completion
    store.knowledge_videos = store.knowledge_videos.filter(
      (v) => v.youtube_video_id !== 'vidSat10003'
    );
    const preview2 = await previewYouTubeSources('https://www.youtube.com/@ObservatoryJyotish');
    assert.equal(preview2.summary.duplicateCount, 2);
    assert.equal(preview2.summary.newCount, 1);

    const selectedJobRes = await createKnowledgeImportJob(
      'admin-1',
      'https://www.youtube.com/@ObservatoryJyotish',
      {
        selectedVideos: [
          { videoId: 'vidMars9001', position: 0 }, // duplicate -> rejected
          { videoId: 'vidSat10003', position: 2 }, // new -> imported
        ],
        skipDuplicates: true,
        totalInSource: 3,
      }
    );
    assert.equal(selectedJobRes.job.counters_json.duplicatesSkipped, 1);
    assert.equal(selectedJobRes.job.counters_json.totalInSource, 3);

    kickBackgroundImportJob(selectedJobRes.job.id);
    let bgJobStatus: string = selectedJobRes.job.status;
    for (let wait = 0; wait < 30; wait++) {
      await new Promise((r) => setTimeout(r, 40));
      const row = store.knowledge_import_jobs.find((j) => j.id === selectedJobRes.job.id);
      bgJobStatus = String(row?.status || '');
      if (bgJobStatus === 'completed' && !isImportJobWorkerActive(selectedJobRes.job.id)) {
        break;
      }
    }
    assert.equal(bgJobStatus, 'completed', 'Background runner must complete job independently');
    assert.equal(store.knowledge_videos.length, 3, 'New selected video restored without duplicating existing ones');

    // 8. Multi-Key Failover Pool: Key #1 Quota Exceeded -> Automatic Failover to Key #2
    await clearYouTubeApiKey('admin-1');
    const multiAddRes = await addYouTubeApiKeys(
      'AIzaSyPrimaryExhaustedKey1111\nAIzaSyBackupWorkingKey222222',
      'Pool',
      'admin-1'
    );
    assert.equal(multiAddRes.ok, true);
    assert.equal(multiAddRes.addedCount, 2);
    assert.ok((multiAddRes.status?.keys.length || 0) >= 2);
    assert.ok(!JSON.stringify(multiAddRes).includes('PrimaryExhaustedKey1111'));
    assert.ok(!JSON.stringify(multiAddRes).includes('BackupWorkingKey222222'));

    simulatedErrorMode = 'primary_quota_failover';
    const failoverProbe = await testYouTubeConnection();
    assert.equal(failoverProbe.ok, true, 'Pool test should report healthy when Key #2 succeeds');
    assert.equal(failoverProbe.results?.[0]?.ok, false);
    assert.equal(failoverProbe.results?.[0]?.errorCategory, 'quota_exceeded');
    assert.equal(failoverProbe.results?.[1]?.ok, true);

    const failoverPreview = await previewYouTubeSources('https://www.youtube.com/@ObservatoryJyotish');
    assert.equal(failoverPreview.items.length, 3, 'Live API calls must automatically fail over to Key #2');

    const firstDbKeyId = multiAddRes.status?.keys.find((k) => k.source === 'database')?.id;
    assert.ok(firstDbKeyId);
    const removeOneRes = await removeYouTubeApiKey(firstDbKeyId!, 'admin-1');
    assert.equal(removeOneRes.ok, true);
    assert.equal(
      removeOneRes.status?.keys.filter((k) => k.source === 'database').length,
      1,
      'Removing a single DB key must preserve remaining DB keys'
    );
    simulatedErrorMode = 'none';

    const cleared = await clearYouTubeApiKey('admin-1');
    assert.equal(cleared.ok, true);
    assert.equal(cleared.status?.keySource, 'env');
    assert.ok((cleared.status?.quotaUsedLast24h || 0) > 0);

    console.log(
      JSON.stringify(
        {
          status: 'PASS',
          phase: 'DY01-Phase-2',
          canonicalVideosAfterReimport: store.knowledge_videos.length,
          quotaLoggedLast24h: cleared.status?.quotaUsedLast24h,
          apiLogCount: store.knowledge_api_logs.length,
        },
        null,
        2
      )
    );
  } finally {
    globalThis.fetch = originalFetch;
    setSupabaseAdminOverrideForTest(null);
    if (originalEnvKey === undefined) {
      delete process.env.YOUTUBE_DATA_API_KEY;
    } else {
      process.env.YOUTUBE_DATA_API_KEY = originalEnvKey;
    }
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
