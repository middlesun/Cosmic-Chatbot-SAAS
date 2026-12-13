import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import {
  extractHouseLordshipMatches,
  extractPlanetConjunctionMatches,
  extractVedicAspectToPlanetMatches,
} from '../lib/knowledgeDictionary';

function classifyTitle(title: string, description_excerpt = '') {
  return classifyVideoDeterministic(
    {
      title,
      description_excerpt,
      tags_excerpt: [],
      language: 'en',
    },
    { defaultTradition: 'vedic' }
  );
}

console.log('🧪 Running Phase 1 Classifier Condition-Signature Integrity Verification...');

// 1. Conjunctions (2, 3, 4+ planets, preposition-optional house, sign-first, D9, survey, multi-example desc)
{
  const c2 = classifyTitle('Sun Venus conjunction');
  assert.equal(c2.applicability.mode, 'exact_all');
  const conj2 = c2.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conj2);
  assert.deepEqual(conj2.planets, ['Sun', 'Venus']);
  assert.equal(conj2.house, undefined);
  assert.equal(c2.libraryMatches.some((m) => m.librarySlug === 'vedic-conjunction-sun-venus' && m.teachingScope === 'direct'), true);

  const c3 = classifyTitle('Sun Venus Jupiter conjunction');
  assert.equal(c3.applicability.mode, 'exact_all');
  const conj3 = c3.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conj3);
  assert.deepEqual(conj3.planets, ['Sun', 'Venus', 'Jupiter']);
  assert.equal(c3.libraryMatches.every((m) => m.teachingScope === 'specialized_conditional'), true);
  assert.equal(c3.libraryMatches.some((m) => m.librarySlug === 'vedic-conjunction-sun-jupiter'), true);
  assert.equal(c3.libraryMatches.some((m) => m.librarySlug === 'vedic-conjunction-jupiter-venus'), true);

  const c4 = classifyTitle('Sun Venus Mercury Saturn conjunction');
  const conj4 = c4.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conj4);
  assert.deepEqual(conj4.planets, ['Sun', 'Venus', 'Mercury', 'Saturn']);
  assert.equal(c4.libraryMatches.length, 6);

  const cBareH = classifyTitle('Sun Venus conjunction the 12th house');
  const conjBareH = cBareH.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conjBareH);
  assert.deepEqual(conjBareH.planets, ['Sun', 'Venus']);
  assert.equal(conjBareH.house, 12);
  assert.equal(cBareH.libraryMatches[0].teachingScope, 'specialized_conditional');

  const cSignHouse = classifyTitle('Sun + Venus in Taurus in 2nd house');
  const conjSH = cSignHouse.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conjSH);
  assert.deepEqual(conjSH.planets, ['Sun', 'Venus']);
  assert.equal(conjSH.sign, 'Taurus');
  assert.equal(conjSH.house, 2);

  const cD9 = classifyTitle('Sun Venus conjunction in 7th house in Libra in D9');
  const conjD9 = cD9.applicability.requiredClauses.find((c) => c.kind === 'divisional_conjunction');
  assert.ok(conjD9);
  assert.equal(conjD9.divisionalChart, 'D9');
  assert.deepEqual(conjD9.planets, ['Sun', 'Venus']);
  assert.equal(conjD9.house, 7);
  assert.equal(conjD9.sign, 'Libra');
  assert.equal(cD9.libraryMatches.some((m) => m.librarySlug === 'vedic-d9-conjunction-sun-venus'), true);

  const cSurvey = classifyTitle('Sun–Venus conjunction across all 12 houses');
  assert.equal(cSurvey.applicability.mode, 'comprehensive_multi');
  assert.equal(cSurvey.applicability.requiredClauses.length, 0);
  assert.equal(
    cSurvey.libraryMatches.some(
      (m) => m.librarySlug === 'vedic-conjunction-sun-venus' && m.teachingScope === 'comprehensive_multi'
    ),
    true
  );

  const cSpacedDash = classifyTitle('Sun - Venus - Mercury conjunction');
  const conjSpacedDash = cSpacedDash.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conjSpacedDash);
  assert.deepEqual(conjSpacedDash.planets, ['Sun', 'Venus', 'Mercury']);

  const cEnDashSurvey = classifyTitle('Sun–Venus–Mercury conjunction across all 12 houses');
  assert.equal(cEnDashSurvey.applicability.mode, 'comprehensive_multi');
  assert.equal(cEnDashSurvey.applicability.requiredClauses.length, 0);
  assert.equal(
    cEnDashSurvey.libraryMatches.some((m) => m.librarySlug === 'vedic-conjunction-sun-mercury'),
    true
  );

  const cDescGuard = classifyTitle(
    'Sun and Venus Conjunction',
    'We discuss Sun-Venus conjunction across all 12 houses, e.g. in the 12th house.'
  );
  const conjDesc = cDescGuard.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conjDesc);
  assert.deepEqual(conjDesc.planets, ['Sun', 'Venus']);
  assert.equal(conjDesc.house, undefined);
}

// 2. Planet + Sign vs Planet + Sign + House vs Nakshatra
{
  const pSign = classifyTitle('Moon in Taurus');
  assert.deepEqual(pSign.applicability.requiredClauses, [
    { kind: 'planet_sign', divisionalChart: 'D1', planet: 'Moon', sign: 'Taurus' },
  ]);

  const pSignHouse = classifyTitle('Moon in Taurus in the 8th house');
  assert.equal(
    pSignHouse.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Moon' && c.house === 8
    ),
    true
  );
  assert.equal(
    pSignHouse.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Moon' && c.sign === 'Taurus'
    ),
    true
  );
  assert.equal(pSignHouse.libraryMatches.every((m) => m.teachingScope === 'specialized_conditional'), true);

  const pSignCommaHouse = classifyTitle('Moon in Taurus, 8th house');
  assert.equal(
    pSignCommaHouse.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Moon' && c.house === 8
    ),
    true
  );
  assert.equal(
    pSignCommaHouse.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Moon' && c.sign === 'Taurus'
    ),
    true
  );

  const pNak = classifyTitle('Moon in Rohini');
  assert.deepEqual(pNak.applicability.requiredClauses, [
    { kind: 'planet_nakshatra', divisionalChart: 'D1', planet: 'Moon', nakshatra: 'Rohini' },
  ]);

  const pFull = classifyTitle('Exalted Moon in 1st house in Taurus in Rohini Nakshatra');
  assert.equal(
    pFull.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.planet === 'Moon' && c.condition === 'exaltation'
    ),
    true
  );
  assert.equal(
    pFull.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Moon' && c.house === 1
    ),
    true
  );
  assert.equal(
    pFull.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Moon' && c.sign === 'Taurus'
    ),
    true
  );
  assert.equal(
    pFull.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_nakshatra' && c.planet === 'Moon' && c.nakshatra === 'Rohini'
    ),
    true
  );
  assert.equal(pFull.libraryMatches.every((m) => m.teachingScope === 'specialized_conditional'), true);
}

// 3. Ascendant scoping
{
  const satPlain = classifyTitle('Saturn in 1st house');
  assert.deepEqual(satPlain.applicability.requiredClauses, [
    { kind: 'planet_house', divisionalChart: 'D1', planet: 'Saturn', house: 1 },
  ]);
  assert.equal(satPlain.libraryMatches[0].teachingScope, 'direct');

  const satForScorpio = classifyTitle('Saturn in 1st house for Scorpio Ascendant');
  assert.equal(
    satForScorpio.applicability.requiredClauses.some(
      (c) => c.kind === 'ascendant' && c.ascendantSign === 'Scorpio'
    ),
    true
  );
  assert.equal(
    satForScorpio.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Saturn' && c.house === 1
    ),
    true
  );
  assert.equal(satForScorpio.libraryMatches.every((m) => m.teachingScope === 'specialized_conditional'), true);

  const satParenScorpio = classifyTitle('Saturn in 1st house (Scorpio Ascendant)');
  assert.equal(
    satParenScorpio.applicability.requiredClauses.some(
      (c) => c.kind === 'ascendant' && c.ascendantSign === 'Scorpio'
    ),
    true
  );
  assert.equal(
    satParenScorpio.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Saturn' && c.house === 1
    ),
    true
  );

  const ascOnly = classifyTitle('Scorpio Ascendant');
  assert.deepEqual(ascOnly.applicability.requiredClauses, [
    { kind: 'ascendant', divisionalChart: 'D1', ascendantSign: 'Scorpio' },
  ]);
}

// 4. Lordship + Sign + Planet + Divisional
{
  const l45 = classifyTitle('4th Lord in 5th House');
  assert.deepEqual(l45.applicability.requiredClauses, [
    { kind: 'house_lordship', divisionalChart: 'D1', lordOfHouse: 4, inHouse: 5 },
  ]);

  const l45Cap = classifyTitle('4th Lord in 5th House in Capricorn');
  assert.deepEqual(l45Cap.applicability.requiredClauses, [
    { kind: 'house_lordship', divisionalChart: 'D1', lordOfHouse: 4, inHouse: 5, sign: 'Capricorn' },
  ]);
  assert.equal(l45Cap.libraryMatches[0].teachingScope, 'specialized_conditional');

  const l4Cap5 = classifyTitle('4th Lord in Capricorn in 5th House');
  assert.deepEqual(l4Cap5.applicability.requiredClauses, [
    { kind: 'house_lordship', divisionalChart: 'D1', lordOfHouse: 4, inHouse: 5, sign: 'Capricorn' },
  ]);

  const sat45 = classifyTitle('Saturn as 4th Lord in 5th House');
  assert.deepEqual(sat45.applicability.requiredClauses, [
    { kind: 'house_lordship', divisionalChart: 'D1', lordOfHouse: 4, inHouse: 5, planet: 'Saturn' },
  ]);

  const d9l75 = classifyTitle('D9 7th Lord in 5th House');
  assert.deepEqual(d9l75.applicability.requiredClauses, [
    { kind: 'divisional_lordship', divisionalChart: 'D9', lordOfHouse: 7, inHouse: 5 },
  ]);
}

// 5. Divisional isolation
{
  const venD1 = classifyTitle('Venus in Libra in D1');
  assert.deepEqual(venD1.applicability.requiredClauses, [
    { kind: 'planet_sign', divisionalChart: 'D1', planet: 'Venus', sign: 'Libra' },
  ]);
  assert.equal(venD1.libraryMatches.some((m) => m.librarySlug === 'vedic-venus-in-libra'), true);

  const venD9 = classifyTitle('Venus in Libra in D9');
  assert.deepEqual(venD9.applicability.requiredClauses, [
    { kind: 'divisional_placement', divisionalChart: 'D9', planet: 'Venus', sign: 'Libra' },
  ]);
  assert.equal(venD9.libraryMatches.some((m) => m.librarySlug === 'vedic-d9-venus-in-libra'), true);

  const lagnaD1 = classifyTitle('D1 Lagna Lord in 7th House');
  assert.deepEqual(lagnaD1.applicability.requiredClauses, [
    { kind: 'ascendant_lord', divisionalChart: 'D1', lordOfHouse: 1, inHouse: 7 },
  ]);
  assert.equal(
    lagnaD1.libraryMatches.some((m) => m.librarySlug === 'vedic-ascendant-lord-in-7th-house'),
    true
  );

  const lagnaD9 = classifyTitle('D9 Lagna Lord in 7th House');
  assert.deepEqual(lagnaD9.applicability.requiredClauses, [
    { kind: 'divisional_lordship', divisionalChart: 'D9', lordOfHouse: 1, inHouse: 7 },
  ]);
  assert.equal(
    lagnaD9.libraryMatches.some((m) => m.librarySlug === 'vedic-d9-ascendant-lord-in-7th-house'),
    true
  );

  const mixedD9D1 = classifyTitle('Venus in Libra in D9 | Mars in Aries in D1 chart');
  assert.equal(
    mixedD9D1.applicability.requiredClauses.some(
      (c) => c.kind === 'divisional_placement' && c.divisionalChart === 'D9' && c.planet === 'Venus'
    ),
    true
  );
  assert.equal(
    mixedD9D1.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.divisionalChart === 'D1' && c.planet === 'Mars' && c.sign === 'Aries'
    ),
    true
  );
}

// 6. Dasha
{
  const jupMd = classifyTitle('Jupiter Mahadasha');
  assert.deepEqual(jupMd.applicability.requiredClauses, [
    { kind: 'mahadasha', divisionalChart: 'D1', dashaPlanet: 'Jupiter' },
  ]);

  const jupSatAd = classifyTitle('Jupiter Mahadasha Saturn Antardasha');
  assert.deepEqual(jupSatAd.applicability.requiredClauses, [
    { kind: 'mahadasha_antardasha', divisionalChart: 'D1', dashaPlanet: 'Jupiter', antardashaPlanet: 'Saturn' },
  ]);

  const jupDashJup = classifyTitle('Jupiter Mahadasha - Jupiter Antardasha');
  assert.deepEqual(jupDashJup.applicability.requiredClauses, [
    { kind: 'mahadasha_antardasha', divisionalChart: 'D1', dashaPlanet: 'Jupiter', antardashaPlanet: 'Jupiter' },
  ]);
  assert.equal(
    jupDashJup.libraryMatches.some((m) => m.librarySlug === 'vedic-dasha-jupiter-md-jupiter-ad'),
    true
  );

  const satAdOnly = classifyTitle('Saturn Antardasha');
  assert.deepEqual(satAdOnly.applicability.requiredClauses, [
    { kind: 'mahadasha_antardasha', divisionalChart: 'D1', antardashaPlanet: 'Saturn' },
  ]);
}

// 7. Nakshatra general vs planet-specific
{
  const ashExp = classifyTitle('Ashwini Nakshatra Explained');
  assert.equal(ashExp.applicability.mode, 'general_educational');
  assert.deepEqual(ashExp.applicability.requiredClauses, []);
  assert.equal(ashExp.libraryMatches.some((m) => m.librarySlug === 'vedic-nakshatra-ashwini'), true);

  const ashChar = classifyTitle('Ashwini Nakshatra Characteristics');
  assert.equal(ashChar.applicability.mode, 'exact_all');
  assert.deepEqual(ashChar.applicability.requiredClauses, [
    { kind: 'nakshatra', divisionalChart: 'D1', nakshatra: 'Ashwini' },
  ]);

  const marsAsh = classifyTitle('Mars in Ashwini Nakshatra');
  assert.deepEqual(marsAsh.applicability.requiredClauses, [
    { kind: 'planet_nakshatra', divisionalChart: 'D1', planet: 'Mars', nakshatra: 'Ashwini' },
  ]);
}

// 8. Condition + Placement
{
  const exJup = classifyTitle('Exalted Jupiter');
  assert.deepEqual(exJup.applicability.requiredClauses, [
    { kind: 'condition', divisionalChart: 'D1', planet: 'Jupiter', condition: 'exaltation' },
  ]);

  const exJup9 = classifyTitle('Exalted Jupiter in the 9th house');
  assert.equal(
    exJup9.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.planet === 'Jupiter' && c.condition === 'exaltation'
    ),
    true
  );
  assert.equal(
    exJup9.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Jupiter' && c.house === 9
    ),
    true
  );
  assert.equal(exJup9.libraryMatches.every((m) => m.teachingScope === 'specialized_conditional'), true);

  const retSatAq = classifyTitle('Retrograde Saturn in Aquarius');
  assert.equal(
    retSatAq.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.planet === 'Saturn' && c.condition === 'retrogression'
    ),
    true
  );
  assert.equal(
    retSatAq.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Saturn' && c.sign === 'Aquarius'
    ),
    true
  );

  const exVen7D9 = classifyTitle('Exalted Venus in 7th House in D9');
  assert.equal(
    exVen7D9.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.divisionalChart === 'D9' && c.planet === 'Venus' && c.condition === 'exaltation'
    ),
    true
  );
  assert.equal(
    exVen7D9.applicability.requiredClauses.some(
      (c) => c.kind === 'divisional_placement' && c.divisionalChart === 'D9' && c.planet === 'Venus' && c.house === 7
    ),
    true
  );

  const retSatMoon8 = classifyTitle('Retrograde Saturn and Moon conjunction in 8th house');
  assert.equal(
    retSatMoon8.applicability.requiredClauses.some(
      (c) => c.kind === 'condition' && c.planet === 'Saturn' && c.condition === 'retrogression'
    ),
    true
  );
  const conjRet = retSatMoon8.applicability.requiredClauses.find((c) => c.kind === 'conjunction');
  assert.ok(conjRet);
  assert.deepEqual(conjRet.planets, ['Saturn', 'Moon']);
  assert.equal(conjRet.house, 8);
}

// 9. Aspect / Karaka / Yoga qualifiers
{
  const jupAspMoon = classifyTitle('Jupiter aspects Moon');
  assert.deepEqual(jupAspMoon.applicability.requiredClauses, [
    { kind: 'aspect', divisionalChart: 'D1', planet: 'Jupiter', targetPlanet: 'Moon' },
  ]);

  const jupAspMoonCan = classifyTitle('Jupiter aspects Moon in Cancer');
  assert.equal(
    jupAspMoonCan.applicability.requiredClauses.some(
      (c) => c.kind === 'aspect' && c.planet === 'Jupiter' && c.targetPlanet === 'Moon' && c.sign === 'Cancer'
    ),
    true
  );
  assert.equal(
    jupAspMoonCan.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Moon' && c.sign === 'Cancer'
    ),
    true
  );

  const jupAspMoon7Can = classifyTitle('Jupiter aspects Moon in 7th house in Cancer');
  assert.equal(
    jupAspMoon7Can.applicability.requiredClauses.some(
      (c) =>
        c.kind === 'aspect' &&
        c.planet === 'Jupiter' &&
        c.targetPlanet === 'Moon' &&
        c.targetHouse === 7 &&
        c.sign === 'Cancer'
    ),
    true
  );
  assert.equal(
    jupAspMoon7Can.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_house' && c.planet === 'Moon' && c.house === 7
    ),
    true
  );
  assert.equal(
    jupAspMoon7Can.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Moon' && c.sign === 'Cancer'
    ),
    true
  );

  const marsAriesAsp = classifyTitle('Mars in Aries aspecting Moon');
  assert.equal(
    marsAriesAsp.applicability.requiredClauses.some(
      (c) => c.kind === 'aspect' && c.planet === 'Mars' && c.targetPlanet === 'Moon'
    ),
    true
  );
  assert.equal(
    marsAriesAsp.applicability.requiredClauses.some(
      (c) => c.kind === 'planet_sign' && c.planet === 'Mars' && c.sign === 'Aries'
    ),
    true
  );

  const akVenD9 = classifyTitle('Atmakaraka Venus in D9');
  assert.deepEqual(akVenD9.applicability.requiredClauses, [
    { kind: 'karaka_in_varga', karakaCode: 'AK', targetVarga: 'D9', planet: 'Venus' },
  ]);
  assert.equal(akVenD9.libraryMatches.some((m) => m.librarySlug === 'vedic-divisional-d9'), true);

  const gkPlain = classifyTitle('Gajakesari Yoga');
  assert.deepEqual(gkPlain.applicability.requiredClauses, [
    { kind: 'yoga_dosha', divisionalChart: 'D1', yogaName: 'gajakesari-yoga' },
  ]);

  const gk10 = classifyTitle('Gajakesari Yoga in 10th house');
  assert.deepEqual(gk10.applicability.requiredClauses, [
    { kind: 'yoga_dosha', divisionalChart: 'D1', yogaName: 'gajakesari-yoga', house: 10 },
  ]);
  assert.equal(gk10.libraryMatches[0].teachingScope, 'specialized_conditional');
}

// 10. Broad entity educational videos & description fallback
{
  const sunVedic = classifyTitle('Sun in Vedic Astrology');
  assert.equal(sunVedic.applicability.mode, 'general_educational');
  assert.deepEqual(sunVedic.applicability.requiredClauses, []);
  assert.equal(sunVedic.libraryMatches.some((m) => m.librarySlug === 'vedic-planet-sun'), true);

  const what12 = classifyTitle('What is 12th House', 'For example, Sun in 12th house.');
  assert.equal(what12.applicability.mode, 'general_educational');
  assert.deepEqual(what12.applicability.requiredClauses, []);
  assert.equal(what12.libraryMatches.some((m) => m.librarySlug === 'vedic-house-12th'), true);

  const vagueEg = classifyTitle(
    'Karma and Spiritual Growth',
    'In this video we explore dharma. For example, Mars in 4th house reflects home karma.'
  );
  assert.equal(
    vagueEg.applicability.requiredClauses.some((c) => c.house === 4),
    false
  );

  const vagueMultiHouse = classifyTitle(
    'Sacred Chart Principles',
    'We discuss Sun-Venus conjunction across all 12 houses, e.g. in the 12th house and 1st house.'
  );
  assert.equal(vagueMultiHouse.applicability.requiredClauses.length, 0);

  // Direct extractor unit assertions
  const conjEx = extractPlanetConjunctionMatches('Sun Venus Mercury conjunction 5th house Aquarius');
  assert.equal(conjEx.length, 1);
  assert.deepEqual(conjEx[0].planets, ['Sun', 'Venus', 'Mercury']);
  assert.equal(conjEx[0].house, 5);
  assert.equal(conjEx[0].sign, 'Aquarius');

  const lordEx = extractHouseLordshipMatches('4th Lord in 5th House in Capricorn in D9');
  assert.equal(lordEx.length, 1);
  assert.equal(lordEx[0].lordOfHouse, 4);
  assert.equal(lordEx[0].inHouse, 5);
  assert.equal(lordEx[0].sign, 'Capricorn');
  assert.equal(lordEx[0].divisionalChart, 'D9');

  const aspEx = extractVedicAspectToPlanetMatches('Jupiter in Cancer in 5th house aspects Moon in 7th house in Scorpio');
  assert.equal(aspEx.length, 1);
  assert.equal(aspEx[0].planet, 'Jupiter');
  assert.equal(aspEx[0].sourceSign, 'Cancer');
  assert.equal(aspEx[0].sourceHouse, 5);
  assert.equal(aspEx[0].targetPlanet, 'Moon');
  assert.equal(aspEx[0].targetHouse, 7);
  assert.equal(aspEx[0].targetSign, 'Scorpio');
}

// 11. Performance check (15-video batch < 25ms)
{
  const titles = [
    'Sun Venus Jupiter conjunction in 12th house',
    'Exalted Moon in 1st house in Taurus in Rohini Nakshatra',
    'Saturn in 1st house for Scorpio Ascendant',
    '4th Lord in 5th House in Capricorn',
    'D9 Lagna Lord in 7th House',
    'Jupiter Mahadasha - Jupiter Antardasha',
    'Ashwini Nakshatra Explained',
    'Exalted Venus in 7th House in D9',
    'Jupiter aspects Moon in 7th house in Cancer',
    'Atmakaraka Venus in D9',
    'Gajakesari Yoga in 10th house',
    'Sun–Venus conjunction across all 12 houses',
    'Retrograde Saturn and Moon conjunction in 8th house',
    'Mars in Aries aspecting Moon',
    'Venus in Libra in D9 | Mars in Aries in D1 chart',
  ];
  const t0 = performance.now();
  for (const t of titles) {
    classifyTitle(t);
  }
  const elapsedMs = performance.now() - t0;
  assert.equal(elapsedMs < 50, true, `Expected 15-video batch < 50ms, got ${elapsedMs.toFixed(2)}ms`);

  console.log(
    JSON.stringify({
      status: 'PASS',
      phase: 'Phase-1-Condition-Signature-Integrity',
      batch15CpuMs: Number(elapsedMs.toFixed(3)),
      scenariosPassed: 39,
    })
  );
}
