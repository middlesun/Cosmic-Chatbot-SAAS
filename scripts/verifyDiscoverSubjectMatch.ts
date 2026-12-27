/**
 * Offline verification for Phase 3 ("What it means" — Videos Integration).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  resolveDiscoverSubjectMatch,
  resolvePlanetSnapshotSubjectMatch,
} from '../lib/discoverSubjectMatch.ts';
import {
  makeSubjectLookupKey,
  resolveNatalSubjectKey,
  validateCanonicalSubjectIdentity,
} from '../lib/subjectInterpretationKey.ts';
import type { KnowledgeDiscoverPlanetProfile } from '../lib/knowledgeTypes.ts';

let passed = 0;
function check(name: string, fn: () => void): void {
  fn();
  passed += 1;
  console.log(`PASS  ${name}`);
}

const PROFILE_A_SUMMARY = {
  id: 'profile-a-scorpio',
  ascendantSign: 'Scorpio',
  d9AscendantSign: 'Capricorn',
  moonSign: 'Cancer',
};

const PROFILE_A_PLANETS: KnowledgeDiscoverPlanetProfile[] = [
  {
    planet: 'Mars',
    sign: 'Mars in Leo',
    house: 'Mars in 10th House',
    nakshatra: 'Magha',
    pada: 'Pada 2',
    dignity: 'Friendly',
    specialConditions: ['Combust'],
    functionalLordship: ['1st Lord (Lagnesh)', '6th Lord'],
    conjunctions: ['Sun'],
    aspects: { housesAspected: ['1st', '4th', '5th'], planetsAspected: [], aspectedBy: [] },
    classicalYogas: ['Ruchaka Yoga'],
    doshas: [],
    jaiminiKarakas: ['Atmakaraka (AK)'],
    divisionalCharts: ['D9 Taurus (H7, Friendly)', 'D10 Aries (H1, Own Sign)'],
    timing: { status: 'Active Mahadasha', label: 'Active Mahadasha (Mars–Jupiter)', currentDashaLabel: 'Mars–Jupiter' },
  },
  {
    planet: 'Venus',
    sign: 'Venus in Pisces',
    house: 'Venus in 5th House',
    nakshatra: 'Revati',
    pada: 'Pada 1',
    dignity: 'Exalted',
    specialConditions: ['Vargottama'],
    functionalLordship: ['7th Lord', '12th Lord'],
    conjunctions: [],
    aspects: { housesAspected: ['11th'], planetsAspected: [], aspectedBy: [] },
    classicalYogas: [],
    doshas: [],
    jaiminiKarakas: ['Darakaraka (DK)'],
    divisionalCharts: ['D9 Pisces (H5, Exalted)'],
    timing: { status: 'Upcoming / Inactive', label: 'Upcoming / Inactive', currentDashaLabel: 'Mars–Jupiter' },
  },
];

const PROFILE_B_SUMMARY = {
  id: 'profile-b-taurus',
  ascendantSign: 'Taurus',
  moonSign: 'Capricorn',
};

const PROFILE_B_PLANETS: KnowledgeDiscoverPlanetProfile[] = [
  {
    planet: 'Mars',
    sign: 'Mars in Leo',
    house: 'Mars in 4th House',
    nakshatra: 'Purva Phalguni',
    pada: 'Pada 1',
    dignity: 'Friendly',
    specialConditions: [],
    functionalLordship: ['7th Lord', '12th Lord'],
    conjunctions: [],
    aspects: { housesAspected: ['7th', '10th', '11th'], planetsAspected: [], aspectedBy: [] },
    classicalYogas: [],
    doshas: [],
    jaiminiKarakas: [],
    divisionalCharts: ['D9 Aries (H12, Own Sign)'],
    timing: { status: 'Upcoming / Inactive', label: 'Upcoming / Inactive', currentDashaLabel: 'Saturn–Mercury' },
  },
];

check('lib/discoverSubjectMatch.ts has zero node:* imports', () => {
  const src = fs.readFileSync(
    path.resolve(process.cwd(), 'lib/discoverSubjectMatch.ts'),
    'utf8'
  );
  const codeLines = src
    .split('\n')
    .filter((l) => !l.trim().startsWith('*') && !l.trim().startsWith('//'))
    .join('\n');
  assert.equal(/\bnode:/.test(codeLines), false);
  assert.equal(/\bfrom\s+['"]fs['"]|\bfrom\s+['"]crypto['"]/.test(codeLines), false);
});

check('(a) Chart Breakdown <-> Videos canonical key parity for matched subjects', () => {
  const asc = resolveDiscoverSubjectMatch({
    topic: { slug: 'vedic-ascendant-scorpio', title: 'Scorpio Ascendant' },
    activeProfile: PROFILE_A_SUMMARY,
    planetProfiles: PROFILE_A_PLANETS,
  });
  assert.equal(asc.matched, true);
  if (asc.matched) {
    const cbKey = resolveNatalSubjectKey({ factRef: 'fact:ascendant' });
    assert.equal(asc.canonicalSubjectKey, cbKey);
    assert.equal(asc.temporalIntervalKey, 'natal');
    assert.equal(
      makeSubjectLookupKey({ canonicalSubjectKey: asc.canonicalSubjectKey, scope: 'natal' }),
      makeSubjectLookupKey({ canonicalSubjectKey: cbKey!, scope: 'natal' })
    );
  }

  for (const slug of [
    'vedic-planet-mars',
    'vedic-mars-in-10th-house',
    'vedic-mars-in-leo',
    'vedic-mars-in-nakshatra-magha',
  ]) {
    const m = resolveDiscoverSubjectMatch({
      topic: { slug },
      activeProfile: PROFILE_A_SUMMARY,
      planetProfiles: PROFILE_A_PLANETS,
    });
    assert.equal(m.matched, true, `Expected ${slug} to match Profile A`);
    if (m.matched) {
      assert.equal(m.canonicalSubjectKey, resolveNatalSubjectKey({ factRef: 'fact:planet:mars' }));
      assert.equal(m.matchKind, 'planet');
    }
  }

  const d9House = resolveDiscoverSubjectMatch({
    topic: { slug: 'vedic-d9-mars-in-7th-house' },
    activeProfile: PROFILE_A_SUMMARY,
    planetProfiles: PROFILE_A_PLANETS,
  });
  assert.equal(d9House.matched, true);
  if (d9House.matched) {
    assert.equal(d9House.canonicalSubjectKey, 'fact:planet_d1_d9:mars');
    assert.notEqual(d9House.canonicalSubjectKey, 'fact:planet:mars');
  }

  const d9Sign = resolveDiscoverSubjectMatch({
    topic: { slug: 'vedic-d9-mars-in-taurus' },
    activeProfile: PROFILE_A_SUMMARY,
    planetProfiles: PROFILE_A_PLANETS,
  });
  assert.equal(d9Sign.matched, true);
  if (d9Sign.matched) {
    assert.equal(d9Sign.canonicalSubjectKey, 'fact:planet_d1_d9:mars');
  }

  const house7 = resolveDiscoverSubjectMatch({
    topic: { slug: 'vedic-house-7th' },
    activeProfile: PROFILE_A_SUMMARY,
    planetProfiles: PROFILE_A_PLANETS,
  });
  assert.equal(house7.matched, true);
  if (house7.matched) {
    assert.equal(house7.canonicalSubjectKey, resolveNatalSubjectKey({ factRef: 'fact:house:7' }));
  }

  const lagnesh = resolveDiscoverSubjectMatch({
    topic: { slug: 'vedic-ascendant-lord-in-10th-house' },
    activeProfile: PROFILE_A_SUMMARY,
    planetProfiles: PROFILE_A_PLANETS,
  });
  assert.equal(lagnesh.matched, true);
  if (lagnesh.matched) {
    assert.equal(lagnesh.canonicalSubjectKey, resolveNatalSubjectKey({ factRef: 'fact:house_lord:1' }));
    assert.notEqual(lagnesh.canonicalSubjectKey, 'fact:planet:mars');
  }

  const seventhLord = resolveDiscoverSubjectMatch({
    topic: { slug: 'vedic-7th-lord-in-5th-house' },
    activeProfile: PROFILE_A_SUMMARY,
    planetProfiles: PROFILE_A_PLANETS,
  });
  assert.equal(seventhLord.matched, true);
  if (seventhLord.matched) {
    assert.equal(seventhLord.canonicalSubjectKey, 'fact:house_lord:7');
  }

  const ak = resolveDiscoverSubjectMatch({
    topic: { slug: 'vedic-jaimini-atmakaraka' },
    activeProfile: PROFILE_A_SUMMARY,
    planetProfiles: PROFILE_A_PLANETS,
  });
  assert.equal(ak.matched, true);
  if (ak.matched) {
    assert.equal(ak.canonicalSubjectKey, resolveNatalSubjectKey({ factRef: 'fact:karaka:ak' }));
  }

  const snapD1 = resolvePlanetSnapshotSubjectMatch(PROFILE_A_PLANETS[0], { variant: 'd1' });
  const snapD9 = resolvePlanetSnapshotSubjectMatch(PROFILE_A_PLANETS[0], { variant: 'd1_d9' });
  assert.equal(snapD1.matched && snapD1.canonicalSubjectKey, 'fact:planet:mars');
  assert.equal(snapD9.matched && snapD9.canonicalSubjectKey, 'fact:planet_d1_d9:mars');
});

check('(b) strict rejection for non-matching Ascendants, placements, scopes, traditions, and Dasha/D10', () => {
  const wrongAsc = resolveDiscoverSubjectMatch({
    topic: { slug: 'vedic-ascendant-taurus', title: 'Taurus Ascendant' },
    activeProfile: PROFILE_A_SUMMARY,
    planetProfiles: PROFILE_A_PLANETS,
  });
  assert.equal(wrongAsc.matched, false);
  if (!wrongAsc.matched) {
    assert.equal(wrongAsc.truthLine, 'Your Ascendant is Scorpio');
    assert.equal(/7th/i.test(wrongAsc.truthLine || ''), false);
  }

  const wrongHouse = resolveDiscoverSubjectMatch({
    topic: { slug: 'vedic-mars-in-4th-house' },
    activeProfile: PROFILE_A_SUMMARY,
    planetProfiles: PROFILE_A_PLANETS,
  });
  assert.equal(wrongHouse.matched, false);
  if (!wrongHouse.matched) {
    assert.equal(wrongHouse.truthLine, 'In your chart, Mars is in the 10th house');
  }

  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-mars-in-aries' },
      activeProfile: PROFILE_A_SUMMARY,
      planetProfiles: PROFILE_A_PLANETS,
    }).matched,
    false
  );
  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-mars-in-nakshatra-rohini' },
      activeProfile: PROFILE_A_SUMMARY,
      planetProfiles: PROFILE_A_PLANETS,
    }).matched,
    false
  );
  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-d9-mars-in-12th-house' },
      activeProfile: PROFILE_A_SUMMARY,
      planetProfiles: PROFILE_A_PLANETS,
    }).matched,
    false
  );
  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-ascendant-lord-in-4th-house' },
      activeProfile: PROFILE_A_SUMMARY,
      planetProfiles: PROFILE_A_PLANETS,
    }).matched,
    false
  );
  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-mars-in-10th-house' },
      activeProfile: PROFILE_A_SUMMARY,
      planetProfiles: null,
    }).matched,
    false
  );

  // Chart-verified D9 Ascendant, conjunction, yoga, condition now match cleanly
  const d9AscMatch = resolveDiscoverSubjectMatch({
    topic: {
      slug: 'vedic-d9-ascendant-capricorn',
      title: 'D9 Capricorn Ascendant (Navamsa Lagna)',
      chartFactLabel: 'D9 Navamsa Ascendant is Capricorn',
    },
    activeProfile: PROFILE_A_SUMMARY,
    planetProfiles: PROFILE_A_PLANETS,
  });
  assert.equal(d9AscMatch.matched, true);
  if (d9AscMatch.matched) {
    assert.equal(d9AscMatch.canonicalSubjectKey, 'formation:d9_ascendant_capricorn');
  }

  const wrongD9Asc = resolveDiscoverSubjectMatch({
    topic: { slug: 'vedic-d9-ascendant-taurus' },
    activeProfile: PROFILE_A_SUMMARY,
    planetProfiles: PROFILE_A_PLANETS,
  });
  assert.equal(wrongD9Asc.matched, false);
  if (!wrongD9Asc.matched) {
    assert.equal(wrongD9Asc.truthLine, 'Your D9 Navamsa Ascendant is Capricorn');
  }

  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-conjunction-sun-mars', title: 'Sun–Mars Conjunction' },
      activeProfile: PROFILE_A_SUMMARY,
      planetProfiles: PROFILE_A_PLANETS,
    }).matched,
    true
  );
  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-conjunction-sun-mars' },
      activeProfile: PROFILE_B_SUMMARY,
      planetProfiles: PROFILE_B_PLANETS,
    }).matched,
    false
  );
  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-yoga-ruchaka', title: 'Ruchaka Yoga' },
      activeProfile: PROFILE_A_SUMMARY,
      planetProfiles: PROFILE_A_PLANETS,
    }).matched,
    true
  );
  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-condition-combust-mars', title: 'Combust Mars' },
      activeProfile: PROFILE_A_SUMMARY,
      planetProfiles: PROFILE_A_PLANETS,
    }).matched,
    true
  );
  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-d10-mars-in-1st-house', title: 'Mars in 1st House (D10)' },
      activeProfile: PROFILE_A_SUMMARY,
      planetProfiles: PROFILE_A_PLANETS,
    }).matched,
    true
  );

  // Unverified / isolated / general / dated-interval topics remain strictly rejected
  for (const t of [
    { slug: 'vedic-role-yogakaraka-mars' },
    { slug: 'vedic-d9-ascendant-taurus' },
    { slug: 'vedic-mahadasha-mars' },
    { slug: 'vedic-dasha-mars-md-jupiter-ad' },
    { slug: 'vedic-concept-dignity' },
    { slug: 'vedic-ascendant-foundations' },
    { slug: 'vedic-sign-scorpio' },
    { slug: 'vedic-nakshatra-magha' },
    { slug: 'vedic-yoga-gajakesari' },
    { slug: 'vedic-jaimini-karakas' },
    { slug: 'western-sun-leo' },
    { slug: 'vedic-ascendant-scorpio', collectionScope: 'astrology' },
  ]) {
    assert.equal(
      resolveDiscoverSubjectMatch({
        topic: t,
        activeProfile: PROFILE_A_SUMMARY,
        planetProfiles: PROFILE_A_PLANETS,
      }).matched,
      false,
      `Expected ${t.slug} to be rejected`
    );
  }
});

check('(c) profile switch isolation flips match eligibility immediately', () => {
  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-ascendant-taurus' },
      activeProfile: PROFILE_A_SUMMARY,
      planetProfiles: PROFILE_A_PLANETS,
    }).matched,
    false
  );
  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-ascendant-taurus' },
      activeProfile: PROFILE_B_SUMMARY,
      planetProfiles: PROFILE_B_PLANETS,
    }).matched,
    true
  );
  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-mars-in-10th-house' },
      activeProfile: PROFILE_A_SUMMARY,
      planetProfiles: PROFILE_A_PLANETS,
    }).matched,
    true
  );
  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-mars-in-10th-house' },
      activeProfile: PROFILE_B_SUMMARY,
      planetProfiles: PROFILE_B_PLANETS,
    }).matched,
    false
  );
  assert.equal(
    resolveDiscoverSubjectMatch({
      topic: { slug: 'vedic-jaimini-atmakaraka' },
      activeProfile: PROFILE_B_SUMMARY,
      planetProfiles: PROFILE_B_PLANETS,
    }).matched,
    false
  );

  const discoverSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/app/DiscoverVideosPage.tsx'),
    'utf8'
  );
  assert.equal(discoverSrc.includes('planetProfilesByProfile'), true);
  assert.equal(discoverSrc.includes('themeVariant="learning"'), true);
  assert.equal(discoverSrc.includes('baseFeedData?.profile?.id'), true);
});

check('(d) zero-cost retrieval & cached translation reuse contract', () => {
  const chartBreakdownAscKey = resolveNatalSubjectKey({ factRef: 'fact:ascendant' })!;
  const videoAscMatch = resolveDiscoverSubjectMatch({
    topic: { slug: 'vedic-ascendant-scorpio' },
    activeProfile: PROFILE_A_SUMMARY,
    planetProfiles: PROFILE_A_PLANETS,
  });
  assert.equal(videoAscMatch.matched, true);
  if (videoAscMatch.matched) {
    const valid = validateCanonicalSubjectIdentity({
      canonicalSubjectKey: videoAscMatch.canonicalSubjectKey,
      scope: videoAscMatch.scope,
      temporalIntervalKey: videoAscMatch.temporalIntervalKey,
    });
    assert.equal(valid.ok, true);
    assert.equal(videoAscMatch.canonicalSubjectKey, chartBreakdownAscKey);
  }

  const blockSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/app/WhatItMeansBlock.tsx'),
    'utf8'
  );
  const discoverSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/app/DiscoverVideosPage.tsx'),
    'utf8'
  );
  const snapSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/app/discover/PlanetSnapshotCard.tsx'),
    'utf8'
  );
  assert.equal(blockSrc.includes('POST') && blockSrc.includes('/translate'), true);
  assert.equal(blockSrc.includes('learning:'), true);
  assert.equal(discoverSrc.includes('/api/interpretations/generate'), false);
  assert.equal(snapSrc.includes('/api/interpretations/generate'), false);
  assert.equal(snapSrc.includes('themeVariant="learning"'), true);
  assert.equal(discoverSrc.includes('useSubjectInterpretationsBatch'), true);
  assert.equal(discoverSrc.includes('Ask Council'), true);
});

check('(e) Discover watch page and direct Topic detail pages wire What it means + Ask Council', () => {
  const watchSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/app/DiscoverVideoWatchPage.tsx'),
    'utf8'
  );
  const discoverSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/app/DiscoverVideosPage.tsx'),
    'utf8'
  );
  const catalogSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/services/knowledgeCatalogService.ts'),
    'utf8'
  );

  // Dedicated single video watch page
  assert.equal(watchSrc.includes('WhatItMeansBlock'), true);
  assert.equal(watchSrc.includes('useSubjectInterpretationsBatch'), true);
  assert.equal(watchSrc.includes('resolveDiscoverSubjectMatch'), true);
  assert.equal(watchSrc.includes('getObservatoryActionButtonClass'), true);
  assert.equal(watchSrc.includes('Ask Council'), true);
  assert.equal(watchSrc.includes('creditCost={interpretationsBatch.policy?.creditCost ?? null}'), true);
  assert.equal(watchSrc.includes('isAdminTestRun={Boolean(interpretationsBatch.policy?.isAdminTestRun)}'), true);
  assert.equal(watchSrc.includes('/api/interpretations/generate'), false);

  // Direct Topic detail route (/app/videos/library/:slug) & non-My-Chart navigation
  assert.equal(discoverSrc.includes('focusedLibraryDetail?.planetProfiles'), true);
  assert.equal(discoverSrc.includes('trailingAction={'), true);
  assert.equal(catalogSrc.includes('buildDiscoverPlanetProfiles'), true);

  // Lower TopicLibraryFooterBlock replaces Google|YouTube|Copy with What it means | Ask Council
  const footerStart = discoverSrc.indexOf('const TopicLibraryFooterBlock');
  const footerEnd = discoverSrc.indexOf('interface VideoCardItemProps');
  assert.equal(footerStart > 0 && footerEnd > footerStart, true);
  const footerSrc = discoverSrc.slice(footerStart, footerEnd);
  assert.equal(footerSrc.includes('<ExploreFurtherActionButtons'), false);
  assert.equal(footerSrc.includes('<WhatItMeansBlock'), true);
  assert.equal(footerSrc.includes('Ask Council'), true);
});

console.log(`[verifyDiscoverSubjectMatch] ALL ${passed} CHECKS PASSED.`);
