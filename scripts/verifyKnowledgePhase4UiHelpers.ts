import assert from 'node:assert/strict';
import {
  FRIENDLY_VIDEO_FETCH_ERROR,
  deriveFilteredDiscoveryView,
  groupTopicCardsByCategory,
  orderDiscoveryCategories,
  safeFetchJson,
} from '../components/app/discover/discoverTypes';
import { buildPreviewDiscoverFeed } from '../components/app/previewFixtures';

async function runTests() {
  console.log('[Verify] Starting Phase 4 UI & Client-Cache Verification...');

  // 1. safeFetchJson guards against HTML/502 gateway errors
  const origFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async () =>
      new Response('<!DOCTYPE html><html><body>502 Bad Gateway</body></html>', {
        status: 502,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      })) as typeof fetch;

    await assert.rejects(
      () => safeFetchJson('/api/knowledge/feed'),
      (err: unknown) =>
        err instanceof Error && err.message === FRIENDLY_VIDEO_FETCH_ERROR
    );

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: 'Upstream catalog unavailable' }), {
        status: 503,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () => safeFetchJson('/api/knowledge/feed'),
      (err: unknown) =>
        err instanceof Error && err.message === 'Upstream catalog unavailable'
    );

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ ok: true, count: 3 }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;

    const okRes = await safeFetchJson<{ ok: boolean; count: number }>('/api/knowledge/feed');
    assert.deepEqual(okRes, { ok: true, count: 3 });
  } finally {
    globalThis.fetch = origFetch;
  }
  console.log('✅ safeFetchJson guards HTML/non-JSON responses & exposes friendly errors');

  // 2. Instant client filtering for My Chart categories & topics + Grid grouping
  const myChartBase = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'feed',
    searchQuery: '',
    seed: 'p4-ui-seed',
  });
  assert.ok(myChartBase.topicCards.every((c) => Boolean(c.shortTitle) && Boolean(c.beginnerCue)));

  const d9Derived = deriveFilteredDiscoveryView(myChartBase, {
    activeCategory: 'd9',
    activeTopicSlug: null,
  });
  assert.ok(d9Derived.topics.length >= 1, 'D9 category must filter instant topics');
  assert.ok(
    d9Derived.topicCards.every((c) => c.categoryKey === 'd9'),
    'D9 filter must isolate D9 cards cleanly'
  );
  assert.ok(d9Derived.feedVideos.length >= 1, 'D9 instant feed must yield D9 videos');

  const d9TopicDerived = deriveFilteredDiscoveryView(myChartBase, {
    activeCategory: 'd9',
    activeTopicSlug: 'vedic-d9-ascendant-capricorn',
  });
  assert.equal(d9TopicDerived.librarySections.length, 1);
  assert.equal(d9TopicDerived.librarySections[0].slug, 'vedic-d9-ascendant-capricorn');

  const grouped = groupTopicCardsByCategory(myChartBase.topicCards, 'my_chart');
  assert.ok(grouped.length >= 5, 'Grid view must group cards cleanly under category headings');
  assert.equal(grouped[0].key, 'ascendant', 'Ascendant group should appear first');
  console.log('✅ Instant My Chart category/topic filtering & Grid grouping verified');

  // 3. Life Areas ordering (`About Me` first + 4 Pillars)
  const lifeBase = buildPreviewDiscoverFeed({
    lens: 'life_areas',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'feed',
    searchQuery: '',
    seed: 'p4-ui-seed',
  });
  const orderedLifeCats = orderDiscoveryCategories('life_areas', lifeBase.categories);
  assert.equal(orderedLifeCats[0].key, 'about_me', 'About Me must appear first in Life Areas');
  assert.ok(lifeBase.aboutMePillars?.ascendant.sign === 'Virgo');
  assert.ok(lifeBase.aboutMePillars?.d9Ascendant.sign === 'Capricorn');

  const aboutMeDerived = deriveFilteredDiscoveryView(lifeBase, {
    activeCategory: 'about_me',
    activeTopicSlug: null,
  });
  assert.ok(aboutMeDerived.feedVideos.length >= 2);
  console.log('✅ Life Areas About Me ordering & 4-pillar chart identity verified');

  // 4. Transits sub-tab filtering (`Evergreen Principles` vs `Forecasts & Ingresses`)
  const transitsBase = buildPreviewDiscoverFeed({
    lens: 'transits',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'feed',
    searchQuery: '',
    seed: 'p4-ui-seed',
  });
  assert.ok(transitsBase.categories.some((c) => c.key === 'evergreen_principles'));
  assert.ok(transitsBase.categories.some((c) => c.key === 'forecasts'));

  const forecastsOnly = deriveFilteredDiscoveryView(transitsBase, {
    activeCategory: 'forecasts',
    activeTopicSlug: null,
  });
  assert.ok(
    forecastsOnly.feedVideos.length >= 1 &&
      forecastsOnly.feedVideos.every((v) => v.transitScope === 'forecasts'),
    'Forecasts tab must strictly isolate transit forecast videos'
  );

  const evergreenOnly = deriveFilteredDiscoveryView(transitsBase, {
    activeCategory: 'evergreen_principles',
    activeTopicSlug: null,
  });
  assert.ok(
    evergreenOnly.feedVideos.length >= 1 &&
      evergreenOnly.feedVideos.every((v) => v.transitScope === 'evergreen_principles'),
    'Evergreen Principles tab must strictly isolate evergreen transit videos'
  );
  console.log('✅ Transits instant sub-filtering verified');

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'Phase-4-Frontend-Helpers',
        safeFetchVerified: true,
        instantClientFilteringVerified: true,
        aboutMeFirstVerified: true,
        transitsIsolationVerified: true,
      },
      null,
      2
    )
  );
}

runTests().catch((err) => {
  console.error('❌ Phase 4 UI Helper Verification failed:', err);
  process.exit(1);
});
