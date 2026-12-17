/**
 * Phase 2.2 Verification Script:
 * Strict My Chart Personalisation & Ascendant Enrichment
 *
 * Verifies offline (zero DB / zero LLM spend):
 * 1. My Chart emits 0 generic standalone Tier 2/3 entity/concept/framework libraries
 *    (bare planet, house, sign, bare nakshatra, unbound condition, divisional_concept,
 *     concept, dispositor, ashtakavarga, kp, dasha_concept, transit_concept,
 *     bare aspect overview, non-chart jaimini framework, inactive exchange, empty chart).
 * 2. Chart-specific Tier 1 placements, planet-bound conditions, special_condition
 *    (yogakaraka/maraka/badhaka), active Parivartana, chart-bound AK/AmK/DK &
 *    karaka_in_varga remain fully preserved.
 * 3. computeTargetLibrarySlugsFromFacts() omits generic slugs while generating
 *    D1 Ascendant Lord in Nakshatra and D1 Ascendant Lord in D9 slugs.
 * 4. Ascendant category includes D1 Ascendant Lord in Nakshatra and D1 Ascendant
 *    Lord in D9 (both divisional_placement and cross_varga_lord), while strictly
 *    isolating D9 Navamsa Ascendant's own lord (vedic-d9-ascendant-lord-*-house)
 *    and D9 Ascendant sign strictly in 'd9' (never 'ascendant').
 * 5. Learn More (resolveFoundationalVideosForLibrary) still works cleanly.
 */

import assert from 'node:assert/strict';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';
import {
  extractVedicChartFacts,
  matchLibrariesToChartFacts,
  computeTargetLibrarySlugsFromFacts,
  assembleDiscoveryView,
  resolveTopicCardGroup,
  resolveFoundationalVideosForLibrary,
  type ExtractedVedicChartFacts,
  type EligibleVideoRow,
  type EligibleVideoLibraryLinkRow,
} from '../server/services/knowledgeProfileMatcher';
import type { KnowledgeLibraryRecord, KnowledgeMatchSpec } from '../lib/knowledgeTypes';

function makeLibRecord(
  partial: Partial<KnowledgeLibraryRecord> & Pick<KnowledgeLibraryRecord, 'id' | 'slug' | 'title' | 'category' | 'match_spec_json'>
): KnowledgeLibraryRecord {
  return {
    subtitle: partial.subtitle ?? '',
    tradition: 'vedic',
    collection_scope: 'placement',
    theme_group: undefined,
    cover_accent: undefined,
    life_areas: partial.life_areas ?? ['identity'],
    aliases: partial.aliases ?? [],
    search_keywords: partial.search_keywords ?? [],
    parent_slug: partial.parent_slug ?? null,
    sort_order: partial.sort_order ?? 100,
    is_system_generated: true,
    is_active: true,
    editorial_notes: partial.editorial_notes ?? '',
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
    ...partial,
  };
}

function makeVideoRow(
  partial: Partial<EligibleVideoRow> & Pick<EligibleVideoRow, 'id' | 'youtube_video_id' | 'title'>
): EligibleVideoRow {
  return {
    thumbnail_url: `https://i.ytimg.com/vi/${partial.youtube_video_id}/hqdefault.jpg`,
    duration_sec: 720,
    channel_id: 'chan-1',
    channel_title: 'Vedic Observatory',
    published_at: '2026-10-01T00:00:00.000Z',
    publication_status: 'approved',
    classification_status: 'clear',
    classification_evidence_json: null,
    editorial_manual_lock: false,
    applicability_json: null,
    content_channel: 'personal_chart',
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
    ...partial,
  };
}

function makeLink(videoId: string, libraryId: string, scope: EligibleVideoLibraryLinkRow['teaching_scope'] = 'direct'): EligibleVideoLibraryLinkRow {
  return {
    video_id: videoId,
    library_id: libraryId,
    teaching_scope: scope,
    assignment_source: 'deterministic',
    is_locked_by_editor: false,
    editorial_rank: 10,
    is_recommended_start: false,
    timestamps_json: [],
  };
}

function buildD1VsD9TestFacts(): ExtractedVedicChartFacts {
  // Chart where D1 Ascendant = Aries (Lord = Mars, placed in House 10 Capricorn, Dhanishta Pada 2,
  // and in D9 placed in House 4 Cancer) while D9 Ascendant = Sagittarius (D9 1st Lord = Jupiter,
  // placed in D9 House 7 Gemini). Thus D1 Ascendant Lord !== D9 Ascendant Lord!
  const base = extractVedicChartFacts(null);
  return {
    ...base,
    ascendantSign: 'Aries',
    ascendantSignIndex: 0,
    ascendantNakshatra: 'Ashwini',
    ascendantPada: 1,
    ascendantLord: 'Mars',
    ascendantLordHouse: 10,
    moonSign: 'Taurus',
    moonNakshatra: 'Rohini',
    sunSign: 'Leo',
    sunHouse: 5,
    currentMahadasha: 'Mars',
    currentAntardasha: 'Moon',
    houseSigns: new Map<number, string>([
      [1, 'Aries'],
      [2, 'Taurus'],
      [3, 'Gemini'],
      [4, 'Cancer'],
      [5, 'Leo'],
      [6, 'Virgo'],
      [7, 'Libra'],
      [8, 'Scorpio'],
      [9, 'Sagittarius'],
      [10, 'Capricorn'],
      [11, 'Aquarius'],
      [12, 'Pisces'],
    ]),
    planets: [
      { name: 'Sun', house: 5, sign: 'Leo', signIndex: 4, degreeInSign: 12, nakshatra: 'Magha', pada: 1, dignity: 'Own Sign', isRetrograde: false },
      { name: 'Moon', house: 2, sign: 'Taurus', signIndex: 1, degreeInSign: 15, nakshatra: 'Rohini', pada: 2, dignity: 'Exalted', isRetrograde: false },
      { name: 'Mars', house: 10, sign: 'Capricorn', signIndex: 9, degreeInSign: 26, nakshatra: 'Dhanishta', pada: 2, dignity: 'Exalted', isRetrograde: false },
      { name: 'Mercury', house: 5, sign: 'Leo', signIndex: 4, degreeInSign: 14, nakshatra: 'Purva Phalguni', pada: 1, dignity: 'Neutral', isRetrograde: false },
      { name: 'Jupiter', house: 1, sign: 'Aries', signIndex: 0, degreeInSign: 8, nakshatra: 'Ashwini', pada: 3, dignity: 'Friendly', isRetrograde: false },
      { name: 'Venus', house: 7, sign: 'Libra', signIndex: 6, degreeInSign: 10, nakshatra: 'Swati', pada: 1, dignity: 'Own Sign', isRetrograde: false },
      { name: 'Saturn', house: 10, sign: 'Capricorn', signIndex: 9, degreeInSign: 21, nakshatra: 'Shravana', pada: 4, dignity: 'Own Sign', isRetrograde: true },
    ],
    houseLordPlacements: [
      { lordOfHouse: 1, lordPlanet: 'Mars', inHouse: 10 },
      { lordOfHouse: 5, lordPlanet: 'Sun', inHouse: 5 },
      { lordOfHouse: 9, lordPlanet: 'Jupiter', inHouse: 1 },
      { lordOfHouse: 10, lordPlanet: 'Saturn', inHouse: 10 },
    ],
    conjunctions: new Set(['Mars|Saturn', 'Mercury|Sun']),
    planetAspectsPlanet: new Set(['Jupiter|Sun']),
    planetAspectsHouse: new Set(['Jupiter|5', 'Jupiter|7', 'Jupiter|9']),
    retrogradePlanets: new Set(['Saturn']),
    exaltedPlanets: new Set(['Mars', 'Moon']),
    ownSignPlanets: new Set(['Sun', 'Venus', 'Saturn']),
    vargottamaPlanets: new Set(['Jupiter']),
    yogakarakaPlanets: new Set(['Sun']),
    marakaPlanets: new Set(['Venus']),
    badhakaPlanets: new Set(['Saturn']),
    planetaryAvasthas: new Map([['Mars', { baladi: 'Yuva', jagradadi: 'Jagrat' }]]),
    hasParivartana: true,
    detectedYogaKeys: new Set(['ruchaka-yoga', 'gajakesari-yoga']),
    detectedYogaTitles: new Map([
      ['ruchaka-yoga', 'Ruchaka Yoga'],
      ['gajakesari-yoga', 'Gajakesari Yoga'],
    ]),
    atmakaraka: 'Moon',
    amatyakaraka: 'Mercury',
    darakaraka: 'Venus',
    karakaPlacements: [
      {
        code: 'AK',
        planet: 'Moon',
        d1House: 2,
        d1Sign: 'Taurus',
        d1Nakshatra: 'Rohini',
        d1Pada: 2,
        d9House: 1,
        d9Sign: 'Sagittarius',
        karakamshaSign: 'Sagittarius',
        sourceChart: 'D1',
      },
      {
        code: 'AmK',
        planet: 'Mercury',
        d1House: 5,
        d1Sign: 'Leo',
        d1Nakshatra: 'Purva Phalguni',
        d1Pada: 1,
        d9House: 3,
        d9Sign: 'Aquarius',
        karakamshaSign: 'Sagittarius',
        sourceChart: 'D1',
      },
      {
        code: 'DK',
        planet: 'Venus',
        d1House: 7,
        d1Sign: 'Libra',
        d1Nakshatra: 'Swati',
        d1Pada: 1,
        d9House: 11,
        d9Sign: 'Libra',
        karakamshaSign: 'Sagittarius',
        sourceChart: 'D1',
      },
    ],
    d9AscendantSign: 'Sagittarius',
    d9AscendantSignIndex: 8,
    d9AscendantLordHouse: 7,
    d9HouseLordships: [
      { lordOfHouse: 1, lordPlanet: 'Jupiter', inHouse: 7, inSign: 'Gemini' },
    ],
    d9Placements: [
      { planet: 'Mars', house: 4, sign: 'Cancer', signIndex: 3 },
      { planet: 'Jupiter', house: 7, sign: 'Gemini', signIndex: 2 },
      { planet: 'Moon', house: 1, sign: 'Sagittarius', signIndex: 8 },
      { planet: 'Saturn', house: 2, sign: 'Capricorn', signIndex: 9 },
    ],
    d9Conjunctions: new Set<string>(),
    allVargaPlacements: new Map([
      [
        'D9',
        [
          { planet: 'Mars', house: 4, sign: 'Cancer', signIndex: 3 },
          { planet: 'Jupiter', house: 7, sign: 'Gemini', signIndex: 2 },
          { planet: 'Moon', house: 1, sign: 'Sagittarius', signIndex: 8 },
          { planet: 'Saturn', house: 2, sign: 'Capricorn', signIndex: 9 },
        ],
      ],
    ]),
    d1LordInVargaHouse: [
      {
        d1House: 1,
        lordPlanet: 'Mars',
        varga: 'D9',
        vargaHouse: 4,
        vargaSign: 'Cancer',
        indexKey: 'd1_1l_in_d9_h4',
        factRef: 'fact:cross_varga:d1_1l:d9',
      },
    ],
  };
}

function run(): void {
  const masterLibs: KnowledgeLibraryRecord[] = buildMasterAstrologicalTaxonomy()
    .filter((lib) => lib.tradition !== 'western')
    .map((lib, idx) => ({
    ...lib,
    id: `tax-${idx + 1}`,
    created_at: '2026-10-01T00:00:00.000Z',
    updated_at: '2026-10-01T00:00:00.000Z',
  }));

  // Synthetic cross_varga_lord & planet-bound AK libraries to test enrichment cleanly
  const libCrossVargaD1AscD9 = makeLibRecord({
    id: 'lib-cv-d1-1l-d9-h4',
    slug: 'vedic-d1-1st-lord-in-d9-4th-house',
    title: 'D1 Ascendant Lord in D9 4th House',
    category: 'divisional',
    match_spec_json: {
      kind: 'cross_varga_lord',
      divisionalChart: 'D1',
      targetVarga: 'D9',
      lordOfHouse: 1,
      vargaHouse: 4,
    },
  });
  const libAkMoon = makeLibRecord({
    id: 'lib-ak-moon',
    slug: 'vedic-atmakaraka-moon',
    title: 'Moon as Atmakaraka',
    category: 'specialised_method',
    match_spec_json: { kind: 'jaimini', methodTag: 'atmakaraka', karakaCode: 'AK', planet: 'Moon' },
  });
  const libAkVenus = makeLibRecord({
    id: 'lib-ak-venus',
    slug: 'vedic-atmakaraka-venus',
    title: 'Venus as Atmakaraka',
    category: 'specialised_method',
    match_spec_json: { kind: 'jaimini', methodTag: 'atmakaraka', karakaCode: 'AK', planet: 'Venus' },
  });
  const libAvasthaMars = makeLibRecord({
    id: 'lib-avastha-mars',
    slug: 'vedic-condition-avasthas-mars',
    title: 'Mars Avastha',
    category: 'planetary_condition',
    match_spec_json: { kind: 'condition', condition: 'avasthas', planet: 'Mars' },
  });

  const allLibs = [...masterLibs, libCrossVargaD1AscD9, libAkMoon, libAkVenus, libAvasthaMars];
  const facts = buildD1VsD9TestFacts();
  const matched = matchLibrariesToChartFacts(allLibs, facts, 'vedic');

  // ---------------------------------------------------------------------------
  // 1. Strict My Chart Personalisation (0 generic Tier 2/3 libraries)
  // ---------------------------------------------------------------------------
  assert.ok(matched.length > 0, 'Chart must match Tier 1 placement libraries');
  assert.ok(
    matched.every((m) => m.tier === 1),
    `My Chart must emit only Tier 1 libraries (found tiers: ${Array.from(new Set(matched.map((m) => m.tier))).join(', ')})`
  );

  const FORBIDDEN_GENERIC_KINDS = new Set([
    'planet',
    'house',
    'sign',
    'nakshatra',
    'divisional_concept',
    'concept',
    'dispositor',
    'ashtakavarga',
    'kp',
    'dasha_concept',
    'transit_concept',
  ]);
  for (const m of matched) {
    const spec = m.library.match_spec_json as KnowledgeMatchSpec;
    assert.ok(
      !FORBIDDEN_GENERIC_KINDS.has(spec.kind),
      `Forbidden generic library kind "${spec.kind}" leaked into My Chart: ${m.library.slug}`
    );
    if (spec.kind === 'condition') {
      assert.ok(
        Boolean(spec.planet),
        `Unbound condition library without planet leaked into My Chart: ${m.library.slug}`
      );
    }
    if (spec.kind === 'aspect') {
      assert.ok(
        Boolean(spec.planet && (spec.targetPlanet || spec.secondaryPlanet || spec.targetHouse || spec.house)),
        `Bare aspect overview leaked into My Chart: ${m.library.slug}`
      );
    }
    if (spec.kind === 'jaimini') {
      const tag = String(spec.karakaCode || spec.methodTag || '').toLowerCase();
      assert.ok(
        ['atmakaraka', 'ak', 'amatyakaraka', 'amk', 'darakaraka', 'dk'].includes(tag),
        `Non-chart Jaimini framework overview "${tag}" leaked into My Chart: ${m.library.slug}`
      );
    }
  }

  const matchedSlugs = new Set(matched.map((m) => m.library.slug));
  for (const excludedSlug of [
    'vedic-planet-sun',
    'vedic-planet-mars',
    'vedic-house-1st',
    'vedic-house-10th',
    'vedic-sign-aries',
    'vedic-nakshatra-rohini',
    'vedic-nakshatra-dhanishta',
    'vedic-condition-vargottama',
    'vedic-condition-retrogression',
    'vedic-condition-avasthas',
    'vedic-divisional-d9',
    'vedic-divisional-d2',
    'vedic-concept-birth-chart-basics',
    'vedic-dispositor-chains',
    'vedic-ashtakavarga-sav-bav',
    'vedic-kp-sub-lord-basics',
    'vedic-dasha-sandhi',
    'vedic-aspects-drishti-basics',
    'vedic-mars-special-aspects',
    'vedic-jaimini-karakas',
    'vedic-jaimini-arudha-lagna',
    'vedic-jaimini-upapada-lagna',
    'vedic-jaimini-chara-dasha',
    'vedic-atmakaraka-venus', // Wrong planet AK!
  ]) {
    assert.ok(!matchedSlugs.has(excludedSlug), `Expected ${excludedSlug} to be excluded from My Chart`);
  }

  // Genuine chart-specific placements must remain present
  for (const requiredSlug of [
    'vedic-ascendant-aries',
    'vedic-ascendant-lord-in-10th-house',
    'vedic-mars-in-10th-house',
    'vedic-mars-in-nakshatra-dhanishta',
    'vedic-condition-retrograde-saturn',
    'vedic-condition-avasthas-mars',
    'vedic-role-yogakaraka',
    'vedic-parivartana-yoga',
    'vedic-jaimini-atmakaraka',
    'vedic-atmakaraka-moon',
    'vedic-jaimini-karakamsha-sagittarius',
    'vedic-d9-mars-in-4th-house',
    'vedic-d9-mars-in-cancer',
    'vedic-d1-1st-lord-in-d9-4th-house',
    'vedic-d9-ascendant-sagittarius',
    'vedic-d9-ascendant-lord-in-7th-house',
    'vedic-mahadasha-mars',
    'vedic-dasha-mars-md-moon-ad',
  ]) {
    assert.ok(matchedSlugs.has(requiredSlug), `Expected chart-specific library ${requiredSlug} to match`);
  }

  // Verify inactive exchange & empty chart produce 0 generic leaks
  const noParivartanaMatched = matchLibrariesToChartFacts(
    allLibs,
    { ...facts, hasParivartana: false },
    'vedic'
  );
  assert.ok(
    !noParivartanaMatched.some((m) => m.library.slug === 'vedic-parivartana-yoga'),
    'Inactive exchange must NOT emit vedic-parivartana-yoga'
  );
  const emptyChartMatched = matchLibrariesToChartFacts(allLibs, extractVedicChartFacts(null), 'vedic');
  assert.equal(emptyChartMatched.length, 0, 'Empty Vedic chart must emit 0 generic libraries in My Chart');

  // ---------------------------------------------------------------------------
  // 2. computeTargetLibrarySlugsFromFacts() Purity & Enrichment
  // ---------------------------------------------------------------------------
  const targetSlugs = new Set(computeTargetLibrarySlugsFromFacts(facts));
  for (const bannedSlug of [
    'vedic-planet-mars',
    'vedic-house-1st',
    'vedic-sign-aries',
    'vedic-nakshatra-ashwini',
    'vedic-nakshatra-dhanishta',
    'vedic-divisional-d9',
    'vedic-concept-birth-chart-basics',
    'vedic-condition-vargottama',
    'vedic-condition-avasthas',
    'vedic-aspects-drishti-basics',
    'vedic-mars-special-aspects',
    'vedic-jaimini-karakas',
    'vedic-jaimini-arudha-lagna',
  ]) {
    assert.ok(!targetSlugs.has(bannedSlug), `computeTargetLibrarySlugsFromFacts must NOT emit generic slug ${bannedSlug}`);
  }
  for (const expectedTarget of [
    'vedic-mars-in-nakshatra-dhanishta',
    'vedic-d9-mars-in-4th-house',
    'vedic-d9-mars-in-cancer',
    'vedic-d1-1st-lord-in-d9-4th-house',
    'vedic-d1-ascendant-lord-in-d9-4th-house',
    'vedic-d9-ascendant-lord-in-7th-house',
    'vedic-jaimini-atmakaraka',
    'vedic-atmakaraka-moon',
  ]) {
    assert.ok(targetSlugs.has(expectedTarget), `computeTargetLibrarySlugsFromFacts must include ${expectedTarget}`);
  }

  // ---------------------------------------------------------------------------
  // 3. Ascendant Enrichment & Strict D1 vs D9 Lord Disambiguation
  // ---------------------------------------------------------------------------
  const bySlug = new Map(matched.map((m) => [m.library.slug, m]));

  // D1 Ascendant Lord in Nakshatra -> both 'ascendant' & 'nakshatras'
  const ascLordNak = bySlug.get('vedic-mars-in-nakshatra-dhanishta')!;
  assert.ok(ascLordNak.myChartCategories.includes('ascendant'), 'D1 Ascendant Lord in Nakshatra must appear in Ascendant category');
  assert.ok(ascLordNak.myChartCategories.includes('nakshatras'), 'D1 Ascendant Lord in Nakshatra must remain in Nakshatras category');

  // Non-Ascendant-Lord in Nakshatra -> 'nakshatras' & 'planets', NEVER 'ascendant'
  const moonNak = bySlug.get('vedic-moon-in-nakshatra-rohini')!;
  assert.ok(moonNak.myChartCategories.includes('nakshatras'), 'Non-Ascendant-Lord planet_nakshatra must remain in Nakshatras category');
  assert.ok(moonNak.myChartCategories.includes('planets'), 'Non-Ascendant-Lord planet_nakshatra must cross-tag into Planets category');
  assert.ok(!moonNak.myChartCategories.includes('ascendant'), 'Non-Ascendant-Lord planet_nakshatra must NOT enter Ascendant category');

  // D1 Ascendant Lord in D9 (divisional_placement) -> both 'd9' & 'ascendant' + distinct D1 Ascendant Lord label
  const d1AscInD9House = bySlug.get('vedic-d9-mars-in-4th-house')!;
  assert.ok(d1AscInD9House.myChartCategories.includes('ascendant'), 'D1 Ascendant Lord in D9 house must appear in Ascendant');
  assert.ok(d1AscInD9House.myChartCategories.includes('d9'), 'D1 Ascendant Lord in D9 house must remain in D9');
  assert.match(d1AscInD9House.chartFactLabel || '', /D1 Ascendant Lord \(Mars\) in D9/i);

  const d1AscInD9Sign = bySlug.get('vedic-d9-mars-in-cancer')!;
  assert.ok(d1AscInD9Sign.myChartCategories.includes('ascendant'), 'D1 Ascendant Lord in D9 sign must appear in Ascendant');
  assert.ok(d1AscInD9Sign.myChartCategories.includes('d9'), 'D1 Ascendant Lord in D9 sign must remain in D9');

  // D1 Ascendant Lord in D9 (cross_varga_lord) -> both 'd9' & 'ascendant' + resolveTopicCardGroup === 'ascendant'
  const cvAscInD9 = bySlug.get('vedic-d1-1st-lord-in-d9-4th-house')!;
  assert.ok(cvAscInD9.myChartCategories.includes('ascendant'), 'cross_varga_lord (lordOfHouse=1, targetVarga=D9) must appear in Ascendant');
  assert.ok(cvAscInD9.myChartCategories.includes('d9'), 'cross_varga_lord (lordOfHouse=1, targetVarga=D9) must appear in D9');
  assert.equal(resolveTopicCardGroup(cvAscInD9.library).categoryKey, 'ascendant');
  assert.match(cvAscInD9.chartFactLabel || '', /D1 Ascendant Lord \(Mars\) in D9 \(House 4, Cancer\)/);

  // Other planet in D9 (Jupiter — who happens to be D9 Lagna's lord, NOT D1 Lagna's lord) -> ONLY 'd9'
  const jupInD9 = bySlug.get('vedic-d9-jupiter-in-7th-house')!;
  assert.deepEqual(jupInD9.myChartCategories, ['d9'], 'Non-D1-Lagna-Lord planet in D9 must stay strictly in D9');

  // D9 Navamsa Ascendant's own lord (vedic-d9-ascendant-lord-in-7th-house) -> resolves via Jupiter (House 7), NEVER in 'ascendant'
  const d9OwnLord = bySlug.get('vedic-d9-ascendant-lord-in-7th-house')!;
  assert.deepEqual(d9OwnLord.myChartCategories, ['d9'], 'D9 Navamsa Ascendant Lord must stay strictly in D9, NEVER Ascendant');
  assert.match(d9OwnLord.chartFactLabel || '', /D9 1st Lord \(Jupiter\) sits in D9 House 7/);
  assert.ok(!bySlug.has('vedic-d9-ascendant-lord-in-4th-house'), 'D9 Lagna Lord library must NOT resolve to D1 Lagna Lord house (4)');

  // D9 Navamsa Ascendant sign -> ONLY 'd9'
  const d9AscSign = bySlug.get('vedic-d9-ascendant-sagittarius')!;
  assert.deepEqual(d9AscSign.myChartCategories, ['d9'], 'D9 Ascendant sign must stay strictly in D9');

  // ---------------------------------------------------------------------------
  // 4. assembleDiscoveryView + Learn More Parity Check
  // ---------------------------------------------------------------------------
  const mars10Lib = bySlug.get('vedic-mars-in-10th-house')!.library;
  const planetMarsLib = allLibs.find((l) => l.slug === 'vedic-planet-mars')!;
  const house10Lib = allLibs.find((l) => l.slug === 'vedic-house-10th')!;

  const vMars10 = makeVideoRow({
    id: 'vid-mars-10',
    youtube_video_id: 'ytMars10',
    title: 'Mars in 10th House Career Drive',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'planet_house', planet: 'Mars', house: 10 }] },
  });
  const vMarsNak = makeVideoRow({
    id: 'vid-mars-nak',
    youtube_video_id: 'ytMarsNak',
    title: 'Mars in Dhanishta Nakshatra Rhythm',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'planet_nakshatra', planet: 'Mars', nakshatra: 'Dhanishta' }] },
  });
  const vMarsD9 = makeVideoRow({
    id: 'vid-mars-d9',
    youtube_video_id: 'ytMarsD9',
    title: 'Mars in 4th House of Navamsa D9',
    applicability_json: { version: 1, chartScope: 'D9', mode: 'exact_all', requiredClauses: [{ kind: 'divisional_placement', divisionalChart: 'D9', planet: 'Mars', house: 4 }] },
  });
  const vCvD1AscD9 = makeVideoRow({
    id: 'vid-cv-asc-d9',
    youtube_video_id: 'ytCvAscD9',
    title: 'D1 Ascendant Lord in 4th House of D9',
    applicability_json: { version: 1, chartScope: 'mixed', mode: 'exact_all', requiredClauses: [{ kind: 'cross_varga_lord', divisionalChart: 'D1', targetVarga: 'D9', lordOfHouse: 1, vargaHouse: 4 }] },
  });
  const vD9OwnLord = makeVideoRow({
    id: 'vid-d9-own-lord',
    youtube_video_id: 'ytD9OwnLord',
    title: 'D9 Lagna Lord in 7th House of Navamsa',
    applicability_json: { version: 1, chartScope: 'D9', mode: 'exact_all', requiredClauses: [{ kind: 'divisional_lordship', divisionalChart: 'D9', lordOfHouse: 1, inHouse: 7 }] },
  });
  const vAkMoon = makeVideoRow({
    id: 'vid-ak-moon',
    youtube_video_id: 'ytAkMoon',
    title: 'Moon as Atmakaraka Soul Meaning',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'exact_all', requiredClauses: [{ kind: 'jaimini', karakaCode: 'AK', methodTag: 'atmakaraka', planet: 'Moon' }] },
  });
  const vHouse10Primer = makeVideoRow({
    id: 'vid-house-10-primer',
    youtube_video_id: 'ytH10Primer',
    title: 'Understanding the 10th House in Vedic Astrology',
    applicability_json: { version: 1, chartScope: 'D1', mode: 'general_educational', requiredClauses: [{ kind: 'house', house: 10 }] },
  });

  const videosById = new Map<string, EligibleVideoRow>([
    [vMars10.id, vMars10],
    [vMarsNak.id, vMarsNak],
    [vMarsD9.id, vMarsD9],
    [vCvD1AscD9.id, vCvD1AscD9],
    [vD9OwnLord.id, vD9OwnLord],
    [vAkMoon.id, vAkMoon],
    [vHouse10Primer.id, vHouse10Primer],
  ]);

  const linksByLibraryId = new Map<string, EligibleVideoLibraryLinkRow[]>([
    [mars10Lib.id, [makeLink(vMars10.id, mars10Lib.id)]],
    [ascLordNak.library.id, [makeLink(vMarsNak.id, ascLordNak.library.id)]],
    [d1AscInD9House.library.id, [makeLink(vMarsD9.id, d1AscInD9House.library.id)]],
    [cvAscInD9.library.id, [makeLink(vCvD1AscD9.id, cvAscInD9.library.id)]],
    [d9OwnLord.library.id, [makeLink(vD9OwnLord.id, d9OwnLord.library.id)]],
    [libAkMoon.id, [makeLink(vAkMoon.id, libAkMoon.id)]],
    [house10Lib.id, [makeLink(vHouse10Primer.id, house10Lib.id, 'broader_context')]],
    [planetMarsLib.id, []],
  ]);

  const ascView = assembleDiscoveryView({
    matchedLibraries: matched,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId,
    facts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'ascendant',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'phase22',
  });
  const ascSectionSlugs = new Set(ascView.librarySections.map((s) => s.slug));
  assert.ok(ascSectionSlugs.has('vedic-mars-in-nakshatra-dhanishta'), 'Ascendant view must include D1 Ascendant Lord in Nakshatra');
  assert.ok(ascSectionSlugs.has('vedic-d9-mars-in-4th-house'), 'Ascendant view must include D1 Ascendant Lord in D9');
  assert.ok(ascSectionSlugs.has('vedic-d1-1st-lord-in-d9-4th-house'), 'Ascendant view must include cross_varga_lord D1 Ascendant Lord in D9');
  assert.ok(!ascSectionSlugs.has('vedic-d9-ascendant-lord-in-7th-house'), 'Ascendant view must NOT include D9 Navamsa Ascendant Lord');

  const d9View = assembleDiscoveryView({
    matchedLibraries: matched,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId,
    facts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    lens: 'my_chart',
    activeCategory: 'd9',
    activeTopicSlug: null,
    searchQuery: '',
    seed: 'phase22',
  });
  const d9SectionSlugs = new Set(d9View.librarySections.map((s) => s.slug));
  assert.ok(d9SectionSlugs.has('vedic-d9-ascendant-lord-in-7th-house'), 'D9 view must include D9 Navamsa Ascendant Lord');
  assert.ok(d9SectionSlugs.has('vedic-d9-mars-in-4th-house'), 'D9 view must include D1 Ascendant Lord in D9');
  assert.ok(d9SectionSlugs.has('vedic-d1-1st-lord-in-d9-4th-house'), 'D9 view must include cross_varga_lord D1 Ascendant Lord in D9');

  // Verify Learn More (resolveFoundationalVideosForLibrary) still works cleanly
  const foundational = resolveFoundationalVideosForLibrary({
    targetLibrary: mars10Lib,
    allActiveLibraries: allLibs,
    videosById,
    linksByLibraryId,
    facts,
    watchLaterSet: new Set(),
    favouriteSet: new Set(),
    watchedSet: new Set(),
    excludeVideoIds: new Set([vMars10.id]),
  });
  assert.equal(foundational.length, 1, 'Learn More must still resolve component foundational video for mars-in-10th-house');
  assert.equal(foundational[0].id, vHouse10Primer.id);

  console.log('✅ Phase 2.2 Strict My Chart Personalisation & Ascendant Enrichment verification passed!');
}

run();
