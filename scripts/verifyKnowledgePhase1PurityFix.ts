import assert from 'node:assert/strict';
import {
  hasCalendarYear2018To2030,
  hasExplicitTransitOrGocharWording,
  hasMonthOrDateForecastSignal,
  hasNonTransitForbiddenDateOrTransitTitle,
  isComprehensiveMultiSurveyTitle,
  isConceptualKarakaOverviewTitle,
} from '../lib/knowledgeDictionary';
import type { KnowledgeLibraryRecord, KnowledgeMatchSpec } from '../lib/knowledgeTypes';
import { SAMPLE_PREVIEW_CHART_JSON } from '../lib/previewSampleChart';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import {
  assembleDiscoveryView,
  doesVideoSatisfyChart,
  explainVideoSatisfyChart,
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  resolveFoundationalVideosForLibrary,
  type EligibleVideoLibraryLinkRow,
  type EligibleVideoRow,
} from '../server/services/knowledgeProfileMatcher';
import { GENERATED_PREVIEW_CHART_VIDEOS } from '../components/app/previewDiscoverChartData';
import {
  PREVIEW_DISCOVER_LIBRARIES,
  PREVIEW_DISCOVER_VIDEOS,
  PREVIEW_NATAL_DOSSIER_V3,
  buildPreviewDiscoverFeed,
  buildPreviewDiscoverLibraryDetail,
  buildPreviewDiscoverWatch,
} from '../components/app/previewFixtures';

function makeVideoRowFromTitle(
  id: string,
  title: string,
  override?: Partial<EligibleVideoRow>
): EligibleVideoRow {
  const cls = classifyVideoDeterministic(
    { title, description_excerpt: '', tags_excerpt: [] },
    { defaultTradition: 'vedic' }
  );
  return {
    id,
    youtube_video_id: id,
    title,
    thumbnail_url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    duration_sec: 900,
    channel_id: null,
    channel_title: 'KRSchannel - Learn Astrology',
    published_at: '2026-01-01T00:00:00.000Z',
    publication_status: 'approved',
    classification_status: cls.classificationStatus,
    classification_evidence_json: {},
    editorial_manual_lock: false,
    content_channel: cls.contentChannel,
    applicability_json: cls.applicability,
    is_short: cls.isShort,
    is_horoscope_or_ephemeral: cls.isHoroscopeOrEphemeral,
    language: 'en',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...override,
  };
}

function makeLibrary(
  slug: string,
  category: KnowledgeLibraryRecord['category'],
  matchSpec: Record<string, unknown>,
  collectionScope: 'placement' | 'astrology' = 'placement'
): KnowledgeLibraryRecord {
  return {
    id: `lib-${slug}`,
    slug,
    title: slug,
    subtitle: slug,
    category,
    tradition: 'vedic',
    collection_scope: collectionScope,
    life_areas: ['identity', 'career'],
    match_spec_json: matchSpec as unknown as KnowledgeMatchSpec,
    aliases: [],
    search_keywords: [],
    parent_slug: null,
    sort_order: 10,
    is_system_generated: true,
    is_active: true,
    editorial_notes: '',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  };
}

async function main() {
  console.log('[Verify] Starting Phase 1 Chart-Purity, Karaka Precision & Preview Integrity checks...');

  const aaravFacts = extractVedicChartFacts(
    SAMPLE_PREVIEW_CHART_JSON as unknown as Parameters<typeof extractVedicChartFacts>[0],
    PREVIEW_NATAL_DOSSIER_V3 as unknown as Parameters<typeof extractVedicChartFacts>[1]
  );
  assert.equal(aaravFacts.ascendantSign, 'Virgo');
  assert.equal(aaravFacts.atmakaraka, 'Sun');
  assert.equal(aaravFacts.amatyakaraka, 'Jupiter');
  assert.equal(aaravFacts.darakaraka, 'Mercury');
  assert.equal(aaravFacts.exaltedPlanets.size, 0);
  assert.equal(aaravFacts.debilitatedPlanets.size, 0);

  // =========================================================================
  // 1. TRANSITS, YEARS 2018-2030, MONTHS & DATE-WINDOW HARD BLOCKING
  // =========================================================================
  const transitAndDatedSamples = [
    'Saturn in Shravana Nakshatra Retrograde 2021',
    'Venus Retrograde in Gemini Transit (May 13–June 25)',
    'Jupiter Transit May 2026',
    'Principles of Jupiter Transit',
    'Understanding Gochar From Your Moon Sign',
    'Mars Transit in Taurus 2024',
    'Mercury Retrograde Dec 12 - Jan 2',
  ];

  for (const title of transitAndDatedSamples) {
    const cls = classifyVideoDeterministic(
      { title, description_excerpt: '', tags_excerpt: [] },
      { defaultTradition: 'vedic' }
    );
    assert.ok(
      cls.contentChannel === 'transit_forecast' || cls.contentChannel === 'transit_evergreen',
      `Expected transit channel for '${title}', got '${cls.contentChannel}'`
    );
    assert.ok(
      hasNonTransitForbiddenDateOrTransitTitle(title),
      `Expected forbidden non-transit signal for '${title}'`
    );

    // Even if manually linked as direct to a natal library, non-transit lenses MUST reject it
    const row = makeVideoRowFromTitle('vid-transit-test', title);
    const saturn5thLib = makeLibrary('vedic-saturn-in-5th-house', 'planet_house', {
      kind: 'planet_house',
      divisionalChart: 'D1',
      planet: 'Saturn',
      house: 5,
    });
    assert.equal(
      doesVideoSatisfyChart(row, aaravFacts, null, saturn5thLib.match_spec_json, 'my_chart', 'placement', 'manual'),
      false,
      `Must block '${title}' from my_chart`
    );
    assert.equal(
      doesVideoSatisfyChart(row, aaravFacts, null, saturn5thLib.match_spec_json, 'life_areas', 'placement', 'manual'),
      false,
      `Must block '${title}' from life_areas`
    );
    assert.equal(
      doesVideoSatisfyChart(
        row,
        aaravFacts,
        null,
        saturn5thLib.match_spec_json,
        'foundational_context',
        'placement',
        'manual'
      ),
      false,
      `Must block '${title}' from foundational_context`
    );
    const cosmicRootLib = makeLibrary(
      'cosmic-library-root',
      'foundations',
      { kind: 'concept', conceptKey: 'general' },
      'astrology'
    );
    assert.equal(
      doesVideoSatisfyChart(
        row,
        aaravFacts,
        null,
        cosmicRootLib.match_spec_json,
        'astrology',
        'astrology',
        'manual'
      ),
      false,
      `Must block dated/transit '${title}' from astrology (Cosmic Library) even when manually linked`
    );
  }

  assert.equal(hasCalendarYear2018To2030('Venus in Leo 2025'), true);
  assert.equal(hasCalendarYear2018To2030('Saturn at Age 30'), false);
  assert.equal(hasMonthOrDateForecastSignal('Jupiter Transit May 2026'), true);
  assert.equal(hasMonthOrDateForecastSignal('Venus Retrograde (May 13–June 25)'), true);
  assert.equal(hasExplicitTransitOrGocharWording('Principles of Jupiter Transit'), true);
  assert.equal(hasExplicitTransitOrGocharWording('Gochar Effects From Moon'), true);

  // Negative controls: modal verb "may" MUST NOT trigger month false-positives!
  const modalMayTitles = [
    'Saturn may delay marriage until age 30',
    'Saturn may direct your career toward discipline',
    'Why Venus in 12th house may bring foreign connections',
  ];
  for (const title of modalMayTitles) {
    assert.equal(
      hasMonthOrDateForecastSignal(title),
      false,
      `Modal 'may' false-positive on '${title}'`
    );
    assert.equal(
      hasNonTransitForbiddenDateOrTransitTitle(title),
      false,
      `Modal 'may' caused forbidden transit/date block on '${title}'`
    );
  }

  // Natal "Planet in Sign in Horoscope" vs true sign horoscopes
  const natalHoroscope = classifyVideoDeterministic(
    { title: 'Mars in Taurus in Horoscope (Vedic Astrology)' },
    { defaultTradition: 'vedic' }
  );
  assert.equal(natalHoroscope.contentChannel, 'personal_chart');
  assert.equal(natalHoroscope.isHoroscopeOrEphemeral, false);
  assert.ok(
    natalHoroscope.libraryMatches.some((m) => m.librarySlug === 'vedic-mars-in-taurus')
  );

  const trueSignHoroscope = classifyVideoDeterministic(
    { title: 'Taurus Horoscope' },
    { defaultTradition: 'vedic' }
  );
  assert.equal(trueSignHoroscope.isHoroscopeOrEphemeral, true);
  assert.equal(trueSignHoroscope.publicationStatus, 'excluded');

  // =========================================================================
  // 2. "ALL 12 HOUSES" & MULTI-PLANET SURVEY BLOCKING
  // =========================================================================
  const surveyTitles = [
    'Retrograde House Lords and their CONNECTIONS in all 12 houses',
    "Retrograde planet's ASPECT on 12 Houses",
    'Results of EXALTED Planets in 12 Different Houses',
    'ATMAKARAKA in the 12 Houses',
    'DARAKARAKA in the 12 Houses',
    'Hidden EXALTATION and DEBILITATION Energies of All Planets',
    '12th Lord Through All 12 houses',
    '1st Lord in different Houses',
    '10th lord in 12 houses',
  ];

  const moon1stLib = makeLibrary('vedic-moon-in-1st-house', 'planet_house', {
    kind: 'planet_house',
    divisionalChart: 'D1',
    planet: 'Moon',
    house: 1,
  });

  for (const title of surveyTitles) {
    assert.equal(
      isComprehensiveMultiSurveyTitle(title),
      true,
      `Expected comprehensive multi-survey detection for '${title}'`
    );
    const cls = classifyVideoDeterministic({ title }, { defaultTradition: 'vedic' });
    assert.equal(
      cls.applicability.mode,
      'comprehensive_multi',
      `Expected mode='comprehensive_multi' for '${title}', got '${cls.applicability.mode}'`
    );
    assert.equal(
      cls.applicability.requiredClauses.length,
      0,
      `Expected 0 single-placement requiredClauses for survey '${title}'`
    );
    const row = makeVideoRowFromTitle('vid-survey', title);
    assert.equal(
      doesVideoSatisfyChart(row, aaravFacts, null, moon1stLib.match_spec_json, 'my_chart', 'placement', 'auto_rule'),
      false,
      `Must reject comprehensive_multi survey '${title}' in my_chart`
    );
    assert.equal(
      doesVideoSatisfyChart(
        row,
        aaravFacts,
        null,
        moon1stLib.match_spec_json,
        'foundational_context',
        'placement',
        'manual',
        'comprehensive_multi'
      ),
      false,
      `Must reject comprehensive_multi survey '${title}' in foundational_context`
    );
    const cosmicSurveyLib = makeLibrary(
      'cosmic-library-root',
      'foundations',
      { kind: 'concept', conceptKey: 'general' },
      'astrology'
    );
    assert.equal(
      doesVideoSatisfyChart(
        row,
        aaravFacts,
        null,
        cosmicSurveyLib.match_spec_json,
        'astrology',
        'astrology',
        'manual',
        'comprehensive_multi'
      ),
      true,
      `Must still allow comprehensive_multi survey '${title}' inside astrology (Cosmic Library)`
    );
  }

  // Defense-in-depth: even if applicability_json was corrupted/stale as general_educational, linkTeachingScope='comprehensive_multi' rejects
  const corruptedSurveyRow = makeVideoRowFromTitle('vid-stale-survey', 'Generic Survey Video', {
    applicability_json: {
      version: 1,
      mode: 'general_educational',
      chartScope: 'D1',
      requiredClauses: [],
      predicateSummary: 'Stale',
    },
  });
  assert.equal(
    doesVideoSatisfyChart(
      corruptedSurveyRow,
      aaravFacts,
      null,
      moon1stLib.match_spec_json,
      'my_chart',
      'placement',
      'auto_rule',
      'comprehensive_multi'
    ),
    false
  );

  // =========================================================================
  // 3. SPECIAL PLACEMENTS & JAIMINI KARAKAS PRECISION
  // =========================================================================
  const karakaCases: Array<{
    title: string;
    expectedPlanet: string;
    expectedTag: string;
    expectedHouse?: number;
    expectedVarga?: string;
    shouldMatchAarav: boolean;
  }> = [
    {
      title: 'Moon as the Atmakaraka in 10th house',
      expectedPlanet: 'Moon',
      expectedTag: 'atmakaraka',
      expectedHouse: 10,
      shouldMatchAarav: false, // Aarav AK is Sun in H11
    },
    {
      title: 'Saturn as the Atmakaraka in 6th house',
      expectedPlanet: 'Saturn',
      expectedTag: 'atmakaraka',
      expectedHouse: 6,
      shouldMatchAarav: false,
    },
    {
      title: 'Sun as Atmakaraka',
      expectedPlanet: 'Sun',
      expectedTag: 'atmakaraka',
      shouldMatchAarav: true, // Aarav AK is Sun!
    },
    {
      title: 'Sun in the 11th house as Atmakaraka',
      expectedPlanet: 'Sun',
      expectedTag: 'atmakaraka',
      expectedHouse: 11,
      shouldMatchAarav: true, // Aarav AK is Sun in H11!
    },
    {
      title: 'Rahu Atmakaraka',
      expectedPlanet: 'Rahu',
      expectedTag: 'atmakaraka',
      shouldMatchAarav: false,
    },
    {
      title: 'Venus as Darakaraka',
      expectedPlanet: 'Venus',
      expectedTag: 'darakaraka',
      shouldMatchAarav: false, // Aarav DK is Mercury
    },
    {
      title: 'Mercury as Darakaraka',
      expectedPlanet: 'Mercury',
      expectedTag: 'darakaraka',
      shouldMatchAarav: true, // Aarav DK is Mercury!
    },
    {
      title: 'Mars as Darakaraka',
      expectedPlanet: 'Mars',
      expectedTag: 'darakaraka',
      shouldMatchAarav: false,
    },
    {
      title: 'Mercury in the ascendant as Atmakaraka',
      expectedPlanet: 'Mercury',
      expectedTag: 'atmakaraka',
      expectedHouse: 1,
      shouldMatchAarav: false,
    },
    {
      title: 'Sun as the amatyakarka in 11th house',
      expectedPlanet: 'Sun',
      expectedTag: 'amatyakaraka',
      expectedHouse: 11,
      shouldMatchAarav: false, // Aarav AmK is Jupiter in H12
    },
    {
      title: 'Jupiter as Amatyakaraka in 12th house',
      expectedPlanet: 'Jupiter',
      expectedTag: 'amatyakaraka',
      expectedHouse: 12,
      shouldMatchAarav: true, // Aarav AmK is Jupiter in H12!
    },
  ];

  for (const tc of karakaCases) {
    const cls = classifyVideoDeterministic({ title: tc.title }, { defaultTradition: 'vedic' });
    assert.equal(cls.applicability.mode, 'exact_all', `Expected exact_all for '${tc.title}'`);
    const karakaClause = cls.applicability.requiredClauses.find(
      (c) => (c.kind === 'jaimini' || c.kind === 'karaka_in_varga') && c.planet === tc.expectedPlanet
    );
    assert.ok(
      karakaClause,
      `Missing planet-specific Karaka clause (${tc.expectedPlanet} / ${tc.expectedTag}) for '${tc.title}': ${JSON.stringify(cls.applicability.requiredClauses)}`
    );
    if (tc.expectedHouse) {
      assert.ok(
        karakaClause.house === tc.expectedHouse || karakaClause.vargaHouse === tc.expectedHouse,
        `Expected house=${tc.expectedHouse} for '${tc.title}', got ${JSON.stringify(karakaClause)}`
      );
    }

    const row = makeVideoRowFromTitle('vid-karaka', tc.title);
    const akLib = makeLibrary(`vedic-jaimini-${tc.expectedTag}`, 'specialised_method', {
      kind: 'jaimini',
      methodTag: tc.expectedTag,
    });
    assert.equal(
      doesVideoSatisfyChart(row, aaravFacts, null, akLib.match_spec_json, 'my_chart', 'placement', 'auto_rule', 'feed_discovery'),
      tc.shouldMatchAarav,
      `Chart satisfaction mismatch (feed_discovery) for '${tc.title}' against Aarav Mehta`
    );
    assert.equal(
      doesVideoSatisfyChart(row, aaravFacts, null, akLib.match_spec_json, 'my_chart', 'placement', 'auto_rule', 'exact_topic'),
      false,
      `Planet-specific Karaka video '${tc.title}' must be excluded from generic unbound Karaka topic under exact_topic`
    );
  }

  // Conceptual Karaka overviews without a planet route to vedic-jaimini-karakas (not single-planet AK/DK)
  for (const title of ['Which Darakaraka?', 'Darakaraka Compatibility Mistakes']) {
    assert.equal(isConceptualKarakaOverviewTitle(title), true);
    const cls = classifyVideoDeterministic({ title }, { defaultTradition: 'vedic' });
    assert.ok(
      cls.libraryMatches.some((m) => m.librarySlug === 'vedic-jaimini-karakas'),
      `Expected vedic-jaimini-karakas match for '${title}'`
    );
    assert.ok(
      !cls.libraryMatches.some((m) => m.librarySlug === 'vedic-jaimini-darakaraka'),
      `Conceptual overview '${title}' must NOT link to vedic-jaimini-darakaraka`
    );
  }
  assert.equal(isConceptualKarakaOverviewTitle('Atmakaraka in Jaimini Astrology'), false);

  // Extended / possessive planet condition phrasings must carry planet + fail-closed on non-matching chart
  const rahExaltedCls = classifyVideoDeterministic(
    { title: 'Is your Rahu giving you EXALTED Results?' },
    { defaultTradition: 'vedic' }
  );
  assert.ok(
    rahExaltedCls.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.planet === 'Rahu' && c.condition === 'exaltation'
    ),
    `Expected condition Rahu+exaltation clause, got ${JSON.stringify(rahExaltedCls.applicability.requiredClauses)}`
  );
  assert.equal(
    doesVideoSatisfyChart(
      makeVideoRowFromTitle('vid-rahu-ex', 'Is your Rahu giving you EXALTED Results?'),
      aaravFacts,
      null,
      { kind: 'condition', condition: 'exaltation' },
      'my_chart',
      'placement',
      'auto_rule'
    ),
    false,
    'Aarav has NO exalted planets, so Exalted Rahu must fail-closed'
  );

  const moonExaltedCls = classifyVideoDeterministic(
    { title: "Deeper meaning of Moon's placement, exaltation and 11th house resonance" },
    { defaultTradition: 'vedic' }
  );
  assert.ok(
    moonExaltedCls.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.planet === 'Moon' && c.condition === 'exaltation'
    ),
    `Expected Moon+exaltation clause from possessive phrasing`
  );

  // Legacy empty-predicate video in condition or karaka library must fail-closed
  const legacyNoPredRow: EligibleVideoRow = {
    id: 'vid-legacy-no-pred',
    youtube_video_id: 'legacy00001',
    title: 'Mars Exalted in Capricorn',
    thumbnail_url: 'https://i.ytimg.com/vi/legacy00001/hqdefault.jpg',
    duration_sec: 800,
    channel_id: null,
    channel_title: 'Test',
    published_at: null,
    publication_status: 'approved',
    classification_status: 'clear',
    classification_evidence_json: {},
    editorial_manual_lock: false,
    content_channel: 'personal_chart',
    applicability_json: null,
    is_short: false,
    is_horoscope_or_ephemeral: false,
    language: 'en',
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  };
  assert.equal(
    doesVideoSatisfyChart(
      legacyNoPredRow,
      aaravFacts,
      null,
      { kind: 'condition', condition: 'exaltation' },
      'my_chart',
      'placement',
      'auto_rule'
    ),
    false,
    'Legacy null predicate in condition library must fail-closed'
  );
  assert.equal(
    doesVideoSatisfyChart(
      legacyNoPredRow,
      aaravFacts,
      null,
      { kind: 'jaimini', methodTag: 'atmakaraka' },
      'my_chart',
      'placement',
      'auto_rule'
    ),
    false,
    'Legacy null predicate in single-karaka library must fail-closed'
  );

  // End-to-end assembleDiscoveryView + resolveFoundationalVideosForLibrary + foundational_context
  const atmaLib = makeLibrary('vedic-jaimini-atmakaraka', 'specialised_method', {
    kind: 'jaimini',
    methodTag: 'atmakaraka',
  });
  const surveyRow = makeVideoRowFromTitle('vid-survey-12', 'ATMAKARAKA in the 12 Houses');
  const transitRow = makeVideoRowFromTitle('vid-transit-2026', 'Jupiter Transit May 2026');
  const akWrongPlanetRow = makeVideoRowFromTitle(
    'vid-ak-moon',
    'Moon as the Atmakaraka in 10th house'
  );
  const akAaravRow = makeVideoRowFromTitle(
    'vid-ak-sun',
    'Sun in the 11th house as Atmakaraka'
  );
  const sunPrimerRow = makeVideoRowFromTitle(
    'vid-sun-primer',
    'Understanding Sun (Surya) in Vedic Astrology'
  );
  const sunFoundationLib = makeLibrary('vedic-planet-sun', 'foundations', {
    kind: 'planet',
    planet: 'Sun',
  });
  const sun11thLib = makeLibrary('vedic-sun-in-11th-house', 'planet_house', {
    kind: 'planet_house',
    planet: 'Sun',
    house: 11,
  });

  const videosById = new Map<string, EligibleVideoRow>([
    [surveyRow.id, surveyRow],
    [transitRow.id, transitRow],
    [akWrongPlanetRow.id, akWrongPlanetRow],
    [akAaravRow.id, akAaravRow],
    [sunPrimerRow.id, sunPrimerRow],
  ]);
  const makeLink = (
    videoId: string,
    libraryId: string,
    teachingScope: string,
    rank: number,
    rec = false
  ): EligibleVideoLibraryLinkRow => ({
    video_id: videoId,
    library_id: libraryId,
    teaching_scope: teachingScope,
    condition_json: {},
    assignment_source: 'deterministic',
    is_locked_by_editor: false,
    editorial_rank: rank,
    is_recommended_start: rec,
    timestamps_json: [],
  });

  const allLibs = [atmaLib, sunFoundationLib, sun11thLib];
  const matchedLibs = matchLibrariesToChartFacts(allLibs, aaravFacts, 'vedic');
  const linksByLibraryId = new Map<string, EligibleVideoLibraryLinkRow[]>([
    [
      atmaLib.id,
      [
        makeLink(surveyRow.id, atmaLib.id, 'direct', 1),
        makeLink(transitRow.id, atmaLib.id, 'direct', 2),
        makeLink(akWrongPlanetRow.id, atmaLib.id, 'direct', 3),
        makeLink(akAaravRow.id, atmaLib.id, 'direct', 4, true),
      ],
    ],
    [
      sunFoundationLib.id,
      [
        makeLink(transitRow.id, sunFoundationLib.id, 'foundational', 1),
        makeLink(surveyRow.id, sunFoundationLib.id, 'comprehensive_multi', 2),
        makeLink(sunPrimerRow.id, sunFoundationLib.id, 'foundational', 3, true),
      ],
    ],
  ]);

  const assembled = assembleDiscoveryView({
    matchedLibraries: matchedLibs,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId,
    facts: aaravFacts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'all',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'phase1-test',
  });
  const atmaSection = assembled.librarySections.find(
    (s) => s.slug === 'vedic-jaimini-atmakaraka'
  );
  assert.equal(
    atmaSection,
    undefined,
    'Generic unbound vedic-jaimini-atmakaraka must be excluded from My Chart By Library in Phase 2'
  );
  assert.ok(
    assembled.feedVideos.some((v) => v.id === 'vid-ak-sun'),
    'Aarav exact AK Sun in 11th video must surface in All Feed (feedVideos)'
  );
  assert.ok(!assembled.feedVideos.some((v) => v.id === 'vid-ak-moon'));
  assert.ok(!assembled.feedVideos.some((v) => v.id === 'vid-survey-12'));
  assert.ok(!assembled.feedVideos.some((v) => v.id === 'vid-transit-2026'));

  // Foundational Context purity
  const foundationalOut = resolveFoundationalVideosForLibrary({
    targetLibrary: sun11thLib,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId,
    facts: aaravFacts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    excludeVideoIds: new Set(),
  });
  assert.deepEqual(
    foundationalOut.map((v) => v.id),
    ['vid-sun-primer'],
    'Foundational context must strip transit/dated & comprehensive_multi videos'
  );

  // =========================================================================
  // 4. PREVIEW FIXTURES TRUTHFULNESS & ZERO LEAKS
  // =========================================================================
  const forbiddenPreviewVideoIds = new Set([
    'GXq7mk72c5A',
    'f_BEGiog5eE',
    'Akf-53xUC7M',
    'Z1IOfRL8vaw',
    'tZkYsYlbJhE',
    '_rkiitosJ7I',
    'SVC4Jk7cRQQ',
    '-_qPQTFmTO8',
    'qTwgU0I1s_E',
  ]);
  for (const v of PREVIEW_DISCOVER_VIDEOS) {
    assert.ok(
      !forbiddenPreviewVideoIds.has(v.youtubeVideoId),
      `Forbidden mismatched/leaked YouTube ID '${v.youtubeVideoId}' still present on '${v.id}'`
    );
  }

  const libBySlug = new Map(PREVIEW_DISCOVER_LIBRARIES.map((l) => [l.library.slug, l]));
  for (const v of GENERATED_PREVIEW_CHART_VIDEOS) {
    const libFx = libBySlug.get(v.librarySlug);
    assert.ok(libFx, `Missing preview library '${v.librarySlug}' for '${v.id}'`);
    assert.equal(
      hasNonTransitForbiddenDateOrTransitTitle(v.title),
      false,
      `Preview chart video '${v.id}' leaks dated/transit wording: ${v.title}`
    );
    assert.equal(
      isComprehensiveMultiSurveyTitle(v.title),
      false,
      `Preview chart video '${v.id}' leaks multi-survey wording: ${v.title}`
    );
    const row = makeVideoRowFromTitle(v.youtubeVideoId, v.title);
    const exp = explainVideoSatisfyChart(
      row,
      aaravFacts,
      null,
      libFx.library.match_spec_json,
      'my_chart',
      libFx.library.collection_scope || 'placement',
      'auto_rule',
      null
    );
    assert.equal(
      exp.satisfied,
      true,
      `Preview chart video '${v.id}' (${v.librarySlug}) failed Aarav Layer A check: ${exp.reason}`
    );
  }

  for (const lens of ['my_chart', 'life_areas'] as const) {
    const feed = buildPreviewDiscoverFeed({
      lens,
      activeCategory: 'all',
      activeTopicSlug: null,
      viewMode: 'grid',
      searchQuery: '',
      seed: 'phase1-purity-check',
    });
    for (const card of feed.feedVideos) {
      assert.equal(
        hasNonTransitForbiddenDateOrTransitTitle(card.title),
        false,
        `Preview '${lens}' feed leaked transit/date title '${card.title}'`
      );
      assert.equal(
        isComprehensiveMultiSurveyTitle(card.title),
        false,
        `Preview '${lens}' feed leaked multi-survey title '${card.title}'`
      );
    }
  }

  const previewDetail = buildPreviewDiscoverLibraryDetail('vedic-jaimini-atmakaraka');
  assert.ok(previewDetail);
  assert.ok(
    previewDetail.library.videos.every(
      (v) =>
        !hasNonTransitForbiddenDateOrTransitTitle(v.title) &&
        !isComprehensiveMultiSurveyTitle(v.title) &&
        !isConceptualKarakaOverviewTitle(v.title)
    )
  );
  const previewTransitWatch = buildPreviewDiscoverWatch('prev-vid-transit-1');
  assert.ok(previewTransitWatch);
  assert.equal(previewTransitWatch.video.youtubeVideoId, 'aZLTKRDOfYQ');
  assert.equal(previewTransitWatch.chartApplicationFacts.length, 0);

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'Phase-1-Chart-Purity-And-Karaka-Precision',
        generatedPreviewVideosVerified: GENERATED_PREVIEW_CHART_VIDEOS.length,
        karakaCasesVerified: karakaCases.length,
        surveyCasesVerified: surveyTitles.length,
        transitCasesVerified: transitAndDatedSamples.length,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
