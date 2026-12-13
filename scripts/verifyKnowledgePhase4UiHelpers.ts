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
  shouldShowLibraryViewAll,
  type KnowledgeSeekerFeedResponse,
  type KnowledgeSeekerLibrarySection,
  type KnowledgeSeekerTopicCard,
  type KnowledgeSeekerVideoCard,
} from '../components/app/discover/discoverTypes';
import { buildPreviewDiscoverFeed } from '../components/app/previewFixtures';
import {
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  resolveTopicCardGroup,
} from '../server/services/knowledgeProfileMatcher';
import {
  VEDIC_BROWSE_CATEGORIES,
  isDoshaLibraryOrSlug,
  type KnowledgeLibraryRecord,
} from '../lib/knowledgeTypes';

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

function makeMockVideoCard(id: string, primaryLibrarySlug: string): KnowledgeSeekerVideoCard {
  return {
    id,
    youtubeVideoId: `yt_${id}`,
    title: `Video ${id}`,
    thumbnailUrl: `https://i.ytimg.com/vi/yt_${id}/hqdefault.jpg`,
    durationSec: 420,
    publishedAt: '2026-01-01T00:00:00.000Z',
    primaryLibrarySlug,
    primaryLibraryTitle: primaryLibrarySlug,
    primaryLifeArea: 'identity',
    primaryLifeAreaLabel: 'Identity & Personality',
    chartFactLabel: null,
    isRecommendedStart: false,
    editorialRank: 1,
    publicationStatus: 'approved',
    isWatchLater: false,
    isFavourite: false,
    isWatched: false,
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

  // 2. Category & Grid ordering: lordships & conjunctions immediately after planets and before houses
  const browseKeys = VEDIC_BROWSE_CATEGORIES.map((c) => c.key);
  const planetsIdx = browseKeys.indexOf('planets');
  const lordshipsIdx = browseKeys.indexOf('lordships');
  const conjunctionsIdx = browseKeys.indexOf('conjunctions');
  const housesIdx = browseKeys.indexOf('houses');
  assert.ok(planetsIdx > 0);
  assert.equal(lordshipsIdx, planetsIdx + 1, 'VEDIC_BROWSE_CATEGORIES: lordships must follow planets');
  assert.equal(conjunctionsIdx, lordshipsIdx + 1, 'VEDIC_BROWSE_CATEGORIES: conjunctions must follow lordships');
  assert.equal(housesIdx, conjunctionsIdx + 1, 'VEDIC_BROWSE_CATEGORIES: houses must follow conjunctions');

  const shuffledMyChartCats = [
    { key: 'houses', label: 'Houses', videoCount: 4, libraryCount: 2 },
    { key: 'conjunctions', label: 'Conjunctions', videoCount: 2, libraryCount: 1 },
    { key: 'all', label: 'All', videoCount: 10, libraryCount: 6 },
    { key: 'lordships', label: 'Lordships', videoCount: 3, libraryCount: 2 },
    { key: 'planets', label: 'Planets', videoCount: 4, libraryCount: 2 },
    { key: 'ascendant', label: 'Ascendant', videoCount: 2, libraryCount: 1 },
  ];
  const orderedMyChartKeys = orderDiscoveryCategories('my_chart', shuffledMyChartCats).map((c) => c.key);
  assert.deepEqual(
    orderedMyChartKeys,
    ['all', 'ascendant', 'planets', 'lordships', 'conjunctions', 'houses'],
    'orderDiscoveryCategories(my_chart) must enforce Planets -> Lordships -> Conjunctions -> Houses'
  );

  const planetsSignGroupIdx = TOPIC_GROUP_ORDER.indexOf('planets_in_signs');
  const lordGroupIdx = TOPIC_GROUP_ORDER.indexOf('lordships');
  const conjGroupIdx = TOPIC_GROUP_ORDER.indexOf('conjunctions');
  const houseGroupIdx = TOPIC_GROUP_ORDER.indexOf('houses');
  assert.equal(lordGroupIdx, planetsSignGroupIdx + 1);
  assert.equal(conjGroupIdx, lordGroupIdx + 1);
  assert.equal(houseGroupIdx, conjGroupIdx + 1);

  const orderingCards: KnowledgeSeekerTopicCard[] = [
    {
      slug: 'vedic-house-7th',
      title: '7th House',
      shortTitle: '7th House',
      beginnerCue: 'Partnerships',
      subtitle: '',
      category: 'foundations',
      categoryKey: 'houses',
      categoryLabel: 'Houses',
      chartFactLabel: 'House 7',
      tier: 2,
      videoCount: 2,
      lifeAreas: ['relationships'],
    },
    {
      slug: 'vedic-sun-venus-conjunction',
      title: 'Sun + Venus',
      shortTitle: 'Sun + Venus',
      beginnerCue: 'Conjunction',
      subtitle: '',
      category: 'planetary_relationship',
      categoryKey: 'conjunctions',
      categoryLabel: 'Conjunctions',
      chartFactLabel: 'Sun + Venus',
      tier: 1,
      videoCount: 2,
      lifeAreas: ['relationships'],
    },
    {
      slug: 'vedic-10th-lord-in-7th',
      title: '10th Lord in 7th',
      shortTitle: '10th Lord in 7th',
      beginnerCue: 'Career in partnership',
      subtitle: '',
      category: 'house_lordship',
      categoryKey: 'lordships',
      categoryLabel: 'Lordships',
      chartFactLabel: '10th Lord in 7th',
      tier: 1,
      videoCount: 2,
      lifeAreas: ['career'],
    },
    {
      slug: 'vedic-sun-in-11th-house',
      title: 'Sun in 11th',
      shortTitle: 'Sun in 11th',
      beginnerCue: 'Gains',
      subtitle: '',
      category: 'planet_house',
      categoryKey: 'planets_in_houses',
      categoryLabel: 'Planets in Houses',
      chartFactLabel: 'Sun in 11th',
      tier: 1,
      videoCount: 2,
      lifeAreas: ['wealth'],
    },
  ];
  assert.deepEqual(
    groupTopicCardsByCategory(orderingCards, 'my_chart').map((g) => g.key),
    ['planets_in_houses', 'lordships', 'conjunctions', 'houses'],
    'groupTopicCardsByCategory must place lordships and conjunctions after planets and before houses'
  );

  // 3. Instant client filtering for My Chart categories & topics + Grid grouping
  const myChartBase = buildPreviewDiscoverFeed({
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'feed',
    searchQuery: '',
    seed: 'p4-ui-seed',
  });
  assert.ok(myChartBase.topicCards.every((c) => Boolean(c.shortTitle) && Boolean(c.beginnerCue)));
  const previewCatKeys = myChartBase.categories.map((c) => c.key);
  const pPlanets = previewCatKeys.indexOf('planets');
  const pLords = previewCatKeys.indexOf('lordships');
  const pConj = previewCatKeys.indexOf('conjunctions');
  const pHouses = previewCatKeys.indexOf('houses');
  if (pPlanets >= 0 && pLords >= 0 && pHouses >= 0) {
    assert.ok(pLords > pPlanets && pLords < pHouses, 'Preview My Chart must put Lordships between Planets and Houses');
  }
  if (pPlanets >= 0 && pConj >= 0 && pHouses >= 0) {
    assert.ok(pConj > pPlanets && pConj < pHouses, 'Preview My Chart must put Conjunctions between Planets and Houses');
  }
  assert.ok(
    myChartBase.librarySections.every((s) => s.videos.length <= 8),
    'Preview overview librarySections must enforce the 8-video inline slice cap'
  );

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
  console.log('✅ Instant My Chart category/topic filtering & Phase 3.1 ordering verified');

  // 4. Verify deriveFilteredDiscoveryView does NOT re-inject unrelated foundationalVideos client-side
  const noBackendFoundationsFeed: KnowledgeSeekerFeedResponse = {
    profile: null,
    tradition: 'vedic',
    publicationMode: 'curated',
    lens: 'my_chart',
    viewMode: 'library',
    activeCategory: 'all',
    activeTopicSlug: null,
    seed: 'no-client-leak',
    categories: [{ key: 'all', label: 'All', videoCount: 2, libraryCount: 2 }],
    topics: [],
    topicCards: [],
    feedVideos: [
      makeMockVideoCard('v-ketu-libra', 'vedic-ketu-in-libra'),
      makeMockVideoCard('v-birth-chart-basics', 'vedic-concept-birth-chart-basics'),
    ],
    librarySections: [
      {
        libraryId: 'l-kl',
        slug: 'vedic-ketu-in-libra',
        title: 'Ketu in Libra',
        subtitle: '',
        category: 'planet_sign',
        lifeAreas: ['spirituality'],
        tier: 1,
        chartFactLabel: 'Ketu in Libra',
        totalVideos: 1,
        videos: [makeMockVideoCard('v-ketu-libra', 'vedic-ketu-in-libra')],
        collectionScope: 'placement',
      },
      {
        libraryId: 'l-bcb',
        slug: 'vedic-concept-birth-chart-basics',
        title: 'Birth Chart Basics',
        subtitle: '',
        category: 'foundations',
        lifeAreas: ['identity'],
        tier: 3,
        chartFactLabel: null,
        totalVideos: 1,
        videos: [makeMockVideoCard('v-birth-chart-basics', 'vedic-concept-birth-chart-basics')],
        collectionScope: 'placement',
      },
    ],
    totalFeedVideos: 2,
    hasMoreFeed: false,
  };
  const ketuTopicDerived = deriveFilteredDiscoveryView(noBackendFoundationsFeed, {
    activeCategory: 'all',
    activeTopicSlug: 'vedic-ketu-in-libra',
  });
  assert.equal(ketuTopicDerived.librarySections.length, 1);
  assert.equal(
    ketuTopicDerived.librarySections[0].foundationalVideos,
    undefined,
    'deriveFilteredDiscoveryView must NOT synthesize/re-inject unrelated foundationalVideos client-side'
  );

  // When backend provides curated foundationalVideos, preserve them deduplicated against section.videos
  const curatedFoundationCard = makeMockVideoCard('v-ketu-primer', 'vedic-planet-ketu');
  const withBackendFoundationsFeed: KnowledgeSeekerFeedResponse = {
    ...noBackendFoundationsFeed,
    librarySections: [
      {
        ...noBackendFoundationsFeed.librarySections[0],
        foundationalVideos: [
          makeMockVideoCard('v-ketu-libra', 'vedic-ketu-in-libra'), // duplicate of topic video -> deduped
          curatedFoundationCard,
        ],
      },
    ],
  };
  const ketuCuratedDerived = deriveFilteredDiscoveryView(withBackendFoundationsFeed, {
    activeCategory: 'all',
    activeTopicSlug: 'vedic-ketu-in-libra',
  });
  assert.deepEqual(
    ketuCuratedDerived.librarySections[0].foundationalVideos?.map((v) => v.id),
    ['v-ketu-primer'],
    'deriveFilteredDiscoveryView must preserve backend foundationalVideos deduplicated against section.videos'
  );
  console.log('✅ Lossy client-side foundational video fallback removed & backend Learn More preserved');

  // 5. By Library conditional View all logic (show iff totalVideos > videos.length)
  const eightVideos = Array.from({ length: 8 }, (_, idx) =>
    makeMockVideoCard(`v-${idx + 1}`, 'lib-8')
  );
  const inlineFullSection: Pick<KnowledgeSeekerLibrarySection, 'totalVideos' | 'videos'> = {
    totalVideos: 8,
    videos: eightVideos,
  };
  const inlineSmallSection: Pick<KnowledgeSeekerLibrarySection, 'totalVideos' | 'videos'> = {
    totalVideos: 5,
    videos: eightVideos.slice(0, 5),
  };
  const truncatedLargeSection: Pick<KnowledgeSeekerLibrarySection, 'totalVideos' | 'videos'> = {
    totalVideos: 14,
    videos: eightVideos,
  };
  assert.equal(shouldShowLibraryViewAll(inlineSmallSection), false, '<= 8 inline videos hides View all');
  assert.equal(shouldShowLibraryViewAll(inlineFullSection), false, '8 of 8 inline videos hides View all');
  assert.equal(shouldShowLibraryViewAll(truncatedLargeSection), true, '> 8 videos (14 total, 8 inline) shows View all');
  console.log('✅ Conditional By Library View all predicate verified');

  // 6. Server resolveTopicCardGroup & Planets in Houses strict 1st->12th + classical planet ordering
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
    resolveTopicCardGroup(makeMockLib('vedic-atmakaraka-sun', 'Sun as Atmakaraka', 'specialised_method', { kind: 'special_condition', planet: 'Sun' })).categoryKey,
    'jaimini_karakas'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-jaimini-karakamsha-capricorn', 'Karakamsha Capricorn', 'specialised_method', { kind: 'karaka_in_varga', karakaCode: 'AK', targetVarga: 'Karakamsha', sign: 'Capricorn' })).categoryKey,
    'jaimini_karakas'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-yoga-manglik-dosha', 'Manglik Dosha', 'yoga_dosha', { kind: 'yoga_dosha', yogaName: 'manglik-dosha' })).categoryKey,
    'doshas'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-yoga-daridra-yoga', 'Daridra Yoga', 'yoga_dosha', { kind: 'yoga_dosha', yogaName: 'daridra-yoga' })).categoryKey,
    'doshas'
  );
  assert.equal(
    resolveTopicCardGroup(makeMockLib('vedic-yoga-raja-yoga', 'Raja Yoga', 'yoga_dosha', { kind: 'yoga_dosha', yogaName: 'raja-yoga' })).categoryKey,
    'yogas'
  );
  assert.equal(isDoshaLibraryOrSlug('manglik-dosha'), true);
  assert.equal(isDoshaLibraryOrSlug('kaal-sarp-dosha'), true);
  assert.equal(isDoshaLibraryOrSlug('papakartari'), true);
  assert.equal(isDoshaLibraryOrSlug('7l-dusthana'), true);
  assert.equal(isDoshaLibraryOrSlug('2l-in-12h'), true);
  assert.equal(isDoshaLibraryOrSlug('10l-combust'), true);
  assert.equal(isDoshaLibraryOrSlug('raja-yoga'), false);

  const karakaDerived = deriveFilteredDiscoveryView(myChartBase, {
    activeCategory: 'karakas',
    activeTopicSlug: null,
  });
  assert.ok(karakaDerived.topicCards.length >= 3, 'Karakas filter must isolate Karaka cards');
  assert.ok(
    karakaDerived.topicCards.every((c) => c.categoryKey === 'jaimini_karakas'),
    'Karakas filter must match jaimini_karakas cards'
  );

  // Verify server categoriesForLibrarySpec routing for Doshas vs Yogas and Karakas vs Special Placements
  const testChartFacts = extractVedicChartFacts({
    meta: { name: 'Test', birthDate: '1992-08-14', birthTime: '09:15:00' },
    planets: [
      { name: 'Ascendant', longitude: 162, signIndex: 5, sign: 'Virgo', degreeInSign: 12, dms: '', nakshatra: 'Hasta', nakshatraLord: 'Moon', pada: 1, subLord: 'Mercury', subSubLord: 'Venus', isRetrograde: false, house: 1, dignity: 'Own Sign' },
      { name: 'Sun', longitude: 117.8, signIndex: 3, sign: 'Cancer', degreeInSign: 27.8, dms: '', nakshatra: 'Ashlesha', nakshatraLord: 'Mercury', pada: 4, subLord: 'Venus', subSubLord: 'Saturn', isRetrograde: false, house: 11, dignity: 'Friendly' },
      { name: 'Moon', longitude: 168.9, signIndex: 5, sign: 'Virgo', degreeInSign: 18.9, dms: '', nakshatra: 'Hasta', nakshatraLord: 'Moon', pada: 3, subLord: 'Saturn', subSubLord: 'Jupiter', isRetrograde: false, house: 1, dignity: 'Friendly' },
      { name: 'Saturn', longitude: 290.1, signIndex: 9, sign: 'Capricorn', degreeInSign: 20.1, dms: '', nakshatra: 'Shravana', nakshatraLord: 'Moon', pada: 4, subLord: 'Saturn', subSubLord: 'Mercury', isRetrograde: true, house: 5, dignity: 'Own Sign' },
    ],
    yogas: [{ name: 'Raja Yoga' }, { name: 'Kemadruma Yoga' }],
    structuralFlags: { doshas: [{ slug: 'punarphoo-dosha', name: 'Punarphoo Dosha', active: true }] },
  } as Parameters<typeof extractVedicChartFacts>[0]);
  const testMatches = matchLibrariesToChartFacts(
    [
      makeMockLib('vedic-yoga-raja-yoga', 'Raja Yoga', 'yoga_dosha', { kind: 'yoga_dosha', yogaName: 'raja-yoga' }),
      makeMockLib('vedic-yoga-kemadruma-yoga', 'Kemadruma Yoga', 'yoga_dosha', { kind: 'yoga_dosha', yogaName: 'kemadruma-yoga' }),
      makeMockLib('vedic-yoga-punarphoo-dosha', 'Punarphoo Dosha', 'yoga_dosha', { kind: 'yoga_dosha', yogaName: 'punarphoo-dosha' }),
      makeMockLib('vedic-jaimini-atmakaraka', 'Atmakaraka', 'specialised_method', { kind: 'jaimini', methodTag: 'atmakaraka' }),
    ],
    testChartFacts,
    'vedic'
  );
  const byTestSlug = new Map(testMatches.map((m) => [m.library.slug, m]));
  assert.deepEqual(byTestSlug.get('vedic-yoga-raja-yoga')?.myChartCategories, ['yogas']);
  assert.deepEqual(byTestSlug.get('vedic-yoga-kemadruma-yoga')?.myChartCategories, ['doshas', 'planets']);
  assert.deepEqual(byTestSlug.get('vedic-yoga-punarphoo-dosha')?.myChartCategories, ['doshas', 'planets']);
  assert.deepEqual(byTestSlug.get('vedic-jaimini-atmakaraka')?.myChartCategories, ['karakas', 'planets']);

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

  // 7. Verify DiscoverVideosPage nav decoupling, Learn More rename, and conditional View all gating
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
  assert.ok(
    discoverSource.includes('Learn More') && !discoverSource.includes('Foundational Context'),
    'TopicLibraryFooterBlock must rename Foundational Context to Learn More'
  );
  const viewAllMatches = discoverSource.match(/View all \{section\.totalVideos\}/g) || [];
  const gatedMatches = discoverSource.match(/shouldShowLibraryViewAll\(section\)/g) || [];
  assert.equal(viewAllMatches.length, 2, 'Expected 2 By Library View all headers in DiscoverVideosPage');
  assert.equal(gatedMatches.length, 2, 'Both By Library View all headers must be gated by shouldShowLibraryViewAll(section)');
  console.log('✅ DiscoverVideosPage Learn More rename, conditional View all gating & nav persistence verified');

  // 8. Life Areas ordering (`About Me` first + 4 Pillars)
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

  // 9. Transits sub-tab filtering (`Evergreen Principles` vs `Forecasts & Ingresses`)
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

  // 10. Sub-Phase 3.3 Cosmic Library multi-row ordering, cascading subcategory filter & grouping
  const cosmicBase = buildPreviewDiscoverFeed({
    lens: 'astrology',
    activeCategory: 'all',
    activeTopicSlug: null,
    viewMode: 'feed',
    searchQuery: '',
    seed: 'p4-ui-seed',
  });
  const orderedCosmicCats = orderDiscoveryCategories('astrology', cosmicBase.categories);
  assert.equal(orderedCosmicCats[0].key, 'all', 'Cosmic Library All tab must appear first');
  const bcIdx = orderedCosmicCats.findIndex((c) => c.key === 'birth_chart');
  const vargasIdx = orderedCosmicCats.findIndex((c) => c.key === 'vargas_systems');
  const timingIdx = orderedCosmicCats.findIndex((c) => c.key === 'timing_transits');
  const psychIdx = orderedCosmicCats.findIndex((c) => c.key === 'astrology-and-psychology');
  assert.ok(
    bcIdx === 1 && vargasIdx > bcIdx && timingIdx > vargasIdx && psychIdx > timingIdx,
    'Cosmic Library Row-1 order must be All -> Birth Chart -> Vargas & Systems -> Timing & Transits -> curated themes'
  );
  const birthChartSubKeys = orderedCosmicCats[bcIdx].subcategories?.map((s) => s.key) || [];
  assert.ok(
    birthChartSubKeys[0] === 'planets' &&
      birthChartSubKeys.includes('karakas') &&
      birthChartSubKeys.indexOf('planets') < birthChartSubKeys.indexOf('signs') &&
      birthChartSubKeys.indexOf('signs') < birthChartSubKeys.indexOf('houses'),
    'Birth Chart Row-2 subcategories must preserve canonicalPlanets -> Signs -> Houses order'
  );

  // Cascading Row 1 -> Row 2 -> Row 3 filtering & reset back to All
  const cosmicBirthChartAll = deriveFilteredDiscoveryView(cosmicBase, {
    activeCategory: 'birth_chart',
    activeSubcategory: 'all',
    activeTopicSlug: null,
  });
  assert.ok(
    cosmicBirthChartAll.topicCards.some((c) => c.cosmicSubcategoryKey === 'planets') &&
      cosmicBirthChartAll.topicCards.some((c) => c.cosmicSubcategoryKey === 'karakas'),
    'Row 1 Birth Chart + All must include Planets and Karakas'
  );

  const cosmicPlanetsSub = deriveFilteredDiscoveryView(cosmicBase, {
    activeCategory: 'birth_chart',
    activeSubcategory: 'planets',
    activeTopicSlug: null,
  });
  assert.deepEqual(
    cosmicPlanetsSub.topicCards.map((c) => c.slug),
    ['vedic-planet-sun', 'vedic-planet-saturn'],
    'Row 2 Birth Chart -> Planets must isolate generic Planet entities'
  );
  assert.ok(
    cosmicPlanetsSub.feedVideos.length >= 2 &&
      cosmicPlanetsSub.feedVideos.every(
        (v) => v.primaryLibrarySlug === 'vedic-planet-sun' || v.primaryLibrarySlug === 'vedic-planet-saturn'
      ),
    'Row 2 Birth Chart -> Planets feed must stay scoped to Planets videos'
  );

  const cosmicSunTopic = deriveFilteredDiscoveryView(cosmicBase, {
    activeCategory: 'birth_chart',
    activeSubcategory: 'planets',
    activeTopicSlug: 'vedic-planet-sun',
  });
  assert.equal(cosmicSunTopic.librarySections.length, 1);
  assert.equal(cosmicSunTopic.librarySections[0].slug, 'vedic-planet-sun');

  const cosmicGrouped = groupTopicCardsByCategory(cosmicBase.topicCards, 'astrology');
  assert.ok(
    cosmicGrouped[0].label.startsWith('Birth Chart · Planets'),
    `Cosmic Library topic grid must group Birth Chart · Planets first (got ${cosmicGrouped[0]?.label})`
  );
  assert.ok(
    cosmicGrouped.some((g) => g.label === 'Birth Chart · Karakas') &&
      cosmicGrouped.some((g) => g.label === 'Astrology & Psychology'),
    'Cosmic Library grid must include Birth Chart · Karakas and curated thematic headings'
  );

  // DiscoverVideosPage multi-row state cascade & View all parity
  assert.ok(
    discoverSource.includes('activeSubcategory') &&
      discoverSource.includes('handleSelectSubcategory') &&
      discoverSource.includes('subcategory tabs'),
    'DiscoverVideosPage must implement cascading Row-2 subcategory tabs'
  );
  console.log('✅ Sub-Phase 3.3 multi-row Cosmic Library UI helpers & DiscoverVideosPage cascade verified');

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'Phase-3.1-3.3-and-4-Frontend-Helpers',
        safeFetchVerified: true,
        categoryAndGridOrderingVerified: true,
        learnMorePurityVerified: true,
        byLibraryConditionalViewAllVerified: true,
        instantClientFilteringVerified: true,
        navPreferencePersistenceVerified: true,
        aboutMeFirstVerified: true,
        transitsIsolationVerified: true,
        cosmicMultiRowCascadeVerified: true,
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
