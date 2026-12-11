import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  FRIENDLY_VIDEO_FETCH_ERROR,
  TOPIC_GROUP_ORDER,
  deriveFilteredDiscoveryView,
  groupTopicCardsByCategory,
  orderDiscoveryCategories,
  safeFetchJson,
  type KnowledgeSeekerTopicCard,
} from '../components/app/discover/discoverTypes';
import { buildPreviewDiscoverFeed } from '../components/app/previewFixtures';
import { resolveTopicCardGroup } from '../server/services/knowledgeProfileMatcher';
import type { KnowledgeLibraryRecord } from '../lib/knowledgeTypes';

function makeMockLib(
  slug: string,
  title: string,
  category: KnowledgeLibraryRecord['category'],
  spec: KnowledgeLibraryRecord['match_spec_json']
): KnowledgeLibraryRecord {
  return {
    id: `lib-${slug}`,
    slug,
    title,
    subtitle: title,
    category,
    tradition: 'vedic',
    life_areas: ['identity'],
    match_spec_json: spec,
    aliases: [],
    search_keywords: [],
    parent_slug: null,
    sort_order: 100,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-11-01T00:00:00.000Z',
    updated_at: '2026-11-01T00:00:00.000Z',
  };
}

async function runTests() {
  console.log('[Verify] Starting Phase 3 & 4 UI & Client-Cache Verification...');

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

  // Row-1 'planets' chip compatibility matches both Planets in Houses & Planets in Signs
  const planetsDerived = deriveFilteredDiscoveryView(myChartBase, {
    activeCategory: 'planets',
    activeTopicSlug: null,
  });
  assert.ok(planetsDerived.topicCards.length >= 2, 'Planets category filter must stay functional');

  const grouped = groupTopicCardsByCategory(myChartBase.topicCards, 'my_chart');
  assert.ok(grouped.length >= 5, 'Grid view must group cards cleanly under category headings');
  assert.equal(grouped[0].key, 'ascendant', 'Ascendant group should appear first');
  assert.ok(
    grouped.every((g) => g.cards.length > 0),
    'Empty topic groups must be hidden automatically'
  );
  assert.ok(
    grouped.some((g) => g.key === 'planets_in_houses'),
    'Grid view must split out Planets in Houses'
  );
  assert.ok(
    grouped.some((g) => g.key === 'jaimini_karakas'),
    'Grid view must render dedicated Jaimini Karakas group'
  );

  // Ascendant & Lord preview expansion includes Rising sign + 1st-lord-in-house
  const ascGroup = grouped.find((g) => g.key === 'ascendant')!;
  assert.ok(
    ascGroup.cards.some((c) => c.slug === 'vedic-ascendant-virgo'),
    'Ascendant & Lord group must include Rising Sign'
  );
  assert.ok(
    ascGroup.cards.some((c) => c.slug === 'vedic-1st-lord-in-12th-house'),
    'Ascendant & Lord group must include 1st Lord in House'
  );
  console.log('✅ Instant My Chart category/topic filtering & Phase 3 Grid grouping verified');

  // 3. Server resolveTopicCardGroup & Planets in Houses strict 1st->12th + classical planet ordering
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-ascendant-virgo', 'Virgo Rising', 'foundations', { kind: 'ascendant', ascendantSign: 'Virgo' })).categoryKey,
    'ascendant'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-ascendant-nakshatra-hasta', 'Ascendant Hasta', 'nakshatra', { kind: 'ascendant_nakshatra', nakshatra: 'Hasta' })).categoryKey,
    'ascendant'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-1st-lord-in-12th', '1st Lord in 12th', 'house_lordship', { kind: 'house_lordship', lordOfHouse: 1, inHouse: 12 })).categoryKey,
    'ascendant'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-2nd-lord-in-12th', '2nd Lord in 12th', 'house_lordship', { kind: 'house_lordship', lordOfHouse: 2, inHouse: 12 })).categoryKey,
    'lordships'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-jaimini-atmakaraka', 'Atmakaraka', 'specialised_method', { kind: 'jaimini', methodTag: 'atmakaraka' })).categoryKey,
    'jaimini_karakas'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-jaimini-karakamsha-capricorn', 'Karakamsha Capricorn', 'specialised_method', { kind: 'karaka_in_varga', karakaCode: 'AK', targetVarga: 'Karakamsha', sign: 'Capricorn' })).categoryKey,
    'jaimini_karakas'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-moon-in-1st-house', 'Moon in 1st', 'planet_house', { kind: 'planet_house', planet: 'Moon', house: 1 })).categoryKey,
    'planets_in_houses'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-moon-in-virgo', 'Moon in Virgo', 'planet_sign', { kind: 'planet_sign', planet: 'Moon', sign: 'Virgo' })).categoryKey,
    'planets_in_signs'
  );

  // Strict 1st -> 12th house + classical planet order inside Planets in Houses
  const unsortedHouseCards: KnowledgeSeekerTopicCard[] = [
    {
      slug: 'vedic-jupiter-in-12th-house',
      title: 'Jupiter in the Twelfth House',
      shortTitle: 'Jupiter in 12th',
      beginnerCue: 'Solitude & wisdom',
      subtitle: '',
      category: 'planet_house',
      categoryKey: 'planets_in_houses',
      categoryLabel: 'Planets in Houses',
      chartFactLabel: 'Jupiter in House 12',
      tier: 1,
      videoCount: 3,
      lifeAreas: ['spirituality'],
    },
    {
      slug: 'vedic-sun-in-11th-house',
      title: 'Sun in the Eleventh House',
      shortTitle: 'Sun in 11th',
      beginnerCue: 'Gains & networks',
      subtitle: '',
      category: 'planet_house',
      categoryKey: 'planets_in_houses',
      categoryLabel: 'Planets in Houses',
      chartFactLabel: 'Sun in House 11',
      tier: 1,
      videoCount: 4,
      lifeAreas: ['wealth'],
    },
    {
      slug: 'vedic-mercury-in-12th-house',
      title: 'Mercury in the Twelfth House',
      shortTitle: 'Mercury in 12th',
      beginnerCue: 'Reflective mind',
      subtitle: '',
      category: 'planet_house',
      categoryKey: 'planets_in_houses',
      categoryLabel: 'Planets in Houses',
      chartFactLabel: 'Mercury in House 12',
      tier: 1,
      videoCount: 2,
      lifeAreas: ['education'],
    },
    {
      slug: 'vedic-moon-in-1st-house',
      title: 'Moon in the First House',
      shortTitle: 'Moon in 1st',
      beginnerCue: 'Emotional core',
      subtitle: '',
      category: 'planet_house',
      categoryKey: 'planets_in_houses',
      categoryLabel: 'Planets in Houses',
      chartFactLabel: 'Moon in House 1',
      tier: 1,
      videoCount: 5,
      lifeAreas: ['identity'],
    },
  ];
  const sortedGroups = groupTopicCardsByCategory(unsortedHouseCards, 'my_chart');
  assert.equal(sortedGroups.length, 1, 'Empty topic groups must be omitted');
  assert.deepEqual(
    sortedGroups[0].cards.map((c) => c.slug),
    [
      'vedic-moon-in-1st-house',
      'vedic-sun-in-11th-house',
      'vedic-mercury-in-12th-house',
      'vedic-jupiter-in-12th-house',
    ],
    'Planets in Houses must sort strictly 1st -> 12th and Sun..Ketu within same house'
  );
  assert.ok(
    TOPIC_GROUP_ORDER.includes('planets_in_houses') &&
      TOPIC_GROUP_ORDER.includes('planets_in_signs') &&
      TOPIC_GROUP_ORDER.includes('jaimini_karakas'),
    'TOPIC_GROUP_ORDER must include Phase 3 group keys'
  );
  console.log('✅ Server group routing, Planets in Houses 1st->12th + planet ordering & empty-group omission verified');

  // 4. Verify DiscoverVideosPage never forces navStyle='toggle' or presentationMode='library' on routeLibrarySlug
  const discoverSource = fs.readFileSync(
    path.resolve(process.cwd(), 'components/app/DiscoverVideosPage.tsx'),
    'utf8'
  );
  assert.ok(
    !/if\s*\(\s*routeLibrarySlug\s*\)\s*return\s*['"]toggle['"]/.test(discoverSource),
    'navStyle initializer must NOT override to toggle when routeLibrarySlug is set'
  );
  assert.ok(
    !/if\s*\(\s*routeLibrarySlug\s*\)\s*return\s*['"]library['"]/.test(discoverSource),
    'presentationMode initializer must NOT override to library when routeLibrarySlug is set'
  );
  assert.ok(
    !/setNavStyle\(\s*['"]toggle['"]\s*\)/.test(discoverSource),
    'routeLibrarySlug sync must never forcibly call setNavStyle("toggle")'
  );
  assert.ok(
    !/setPresentationMode\(\s*['"]library['"]\s*\)/.test(discoverSource),
    'routeLibrarySlug sync must never forcibly call setPresentationMode("library")'
  );
  console.log('✅ Navigation preference persistence decoupled cleanly from focused library drill-down');

  // 5. Life Areas ordering (`About Me` first + 4 Pillars)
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

  // 6. Transits sub-tab filtering (`Evergreen Principles` vs `Forecasts & Ingresses`)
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
        phase: 'Phase-3-and-4-Frontend-Helpers',
        safeFetchVerified: true,
        instantClientFilteringVerified: true,
        phase3TopicGroupingVerified: true,
        navPreferencePersistenceVerified: true,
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
