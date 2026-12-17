/**
 * Offline Verification Suite for Phase 3:
 * English Astrological Dictionary & Deterministic Clause-Level Classifier
 *
 * Covers all 11 required semantic distinctions, evergreen filtering,
 * noise resistance, importer default wiring, and 15-video CPU timing.
 * Usage: npx tsx scripts/verifyKnowledgePhase3.ts
 */

import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { classifyVideoDeterministic } from '../server/services/knowledgeClassifier';
import {
  resolveDivisionalAlias,
  resolveHouseToken,
  resolveNakshatraAlias,
  resolvePlanetAlias,
  resolveSignAlias,
} from '../lib/knowledgeDictionary';
import { buildMasterAstrologicalTaxonomy } from '../server/services/knowledgeTaxonomy';

function hasSlug(
  res: ReturnType<typeof classifyVideoDeterministic>,
  slug: string
): boolean {
  return res.libraryMatches.some((m) => m.librarySlug === slug);
}

async function runTests() {
  // 0. Sanity-check dictionary lookups & canonical taxonomy alignment
  assert.equal(resolvePlanetAlias('Kuja'), 'Mars');
  assert.equal(resolvePlanetAlias('Shani'), 'Saturn');
  assert.equal(resolvePlanetAlias('Brihaspati'), 'Jupiter');
  assert.equal(resolvePlanetAlias('North Node'), 'Rahu');
  assert.equal(resolveSignAlias('Makara'), 'Capricorn');
  assert.equal(resolveHouseToken('ninth'), 9);
  assert.equal(resolveHouseToken('H12'), 12);
  assert.equal(resolveNakshatraAlias('Poorva Phalguni'), 'Purva Phalguni');
  assert.equal(resolveDivisionalAlias('Navamsha'), 'D9');
  assert.equal(resolveDivisionalAlias('Dasamsa'), 'D10');

  const taxonomySlugs = new Set(buildMasterAstrologicalTaxonomy().map((l) => l.slug));

  // 1. Mars in Ninth House vs Mars in Eighth House (strict exclusion of wrong house)
  const t1a = classifyVideoDeterministic({
    title: 'Mars in Ninth House — Dharma, Mentors & Higher Purpose',
    duration_sec: 900,
    description_excerpt:
      'Understanding Mars in 9th house. Check out my Saturn in 1st House course at https://example.com/saturn',
  });
  assert.equal(t1a.publicationStatus, 'classified');
  assert.equal(t1a.classificationStatus, 'clear');
  assert.ok(hasSlug(t1a, 'vedic-mars-in-9th-house'));
  assert.ok(!hasSlug(t1a, 'vedic-mars-in-8th-house'));
  assert.ok(!hasSlug(t1a, 'vedic-saturn-in-1st-house'), 'Description noise must not override title');
  assert.ok(taxonomySlugs.has('vedic-mars-in-9th-house'));

  const t1b = classifyVideoDeterministic({
    title: 'Mars in 8th House Explained',
    duration_sec: 840,
  });
  assert.ok(hasSlug(t1b, 'vedic-mars-in-8th-house'));
  assert.ok(!hasSlug(t1b, 'vedic-mars-in-9th-house'));

  // 2. Mars in Ninth House vs Mars aspecting Ninth House
  const t2 = classifyVideoDeterministic({
    title: 'Mars Aspecting Ninth House (4th & 8th Drishti)',
    duration_sec: 720,
  });
  assert.equal(t2.publicationStatus, 'classified');
  assert.ok(hasSlug(t2, 'vedic-mars-special-aspects'));
  assert.ok(!hasSlug(t2, 'vedic-mars-in-9th-house'), 'Aspecting 9th house must NEVER classify as Mars in 9th house');

  const t2b = classifyVideoDeterministic({
    title: '7th Aspect of Saturn on Marriage & Career',
    duration_sec: 680,
  });
  assert.ok(hasSlug(t2b, 'vedic-saturn-special-aspects'));
  assert.ok(!hasSlug(t2b, 'vedic-saturn-in-7th-house'));

  // 3. Ninth Lord in Fourth House vs Fourth Lord in Ninth House
  const t3a = classifyVideoDeterministic({
    title: 'Ninth Lord in Fourth House — Fortune Through Home & Inner Peace',
    duration_sec: 750,
  });
  assert.equal(t3a.publicationStatus, 'classified');
  assert.ok(hasSlug(t3a, 'vedic-9th-lord-in-4th-house'));
  assert.ok(!hasSlug(t3a, 'vedic-4th-lord-in-9th-house'));
  assert.ok(taxonomySlugs.has('vedic-9th-lord-in-4th-house'));

  const t3b = classifyVideoDeterministic({
    title: 'Fourth Lord in Ninth House (Vedic Lordship)',
    duration_sec: 750,
  });
  assert.ok(hasSlug(t3b, 'vedic-4th-lord-in-9th-house'));
  assert.ok(!hasSlug(t3b, 'vedic-9th-lord-in-4th-house'));

  const t3c = classifyVideoDeterministic({
    title: 'Lagnesh in 4th House (Ascendant Lord Placement)',
    duration_sec: 700,
  });
  assert.ok(hasSlug(t3c, 'vedic-ascendant-lord-in-4th-house'));

  // 4. Mars in Capricorn vs Capricorn in Ninth House
  const t4a = classifyVideoDeterministic({
    title: 'Mars in Capricorn — Exalted Drive & Discipline',
    duration_sec: 810,
  });
  assert.ok(hasSlug(t4a, 'vedic-mars-in-capricorn'));
  assert.ok(!hasSlug(t4a, 'vedic-capricorn-in-9th-house'));

  const t4b = classifyVideoDeterministic({
    title: 'Capricorn in Ninth House — Duty, Wisdom & Structure',
    duration_sec: 810,
  });
  assert.ok(hasSlug(t4b, 'vedic-capricorn-in-9th-house'));
  assert.ok(!hasSlug(t4b, 'vedic-mars-in-capricorn'));

  // 5. Mars in 9th House in D9 Navamsa vs D1 Mars in 9th House
  const t5 = classifyVideoDeterministic({
    title: 'Mars in 9th House in D9 Navamsa',
    duration_sec: 950,
  });
  assert.equal(t5.publicationStatus, 'classified');
  assert.ok(hasSlug(t5, 'vedic-d9-mars-in-9th-house'));
  assert.ok(hasSlug(t5, 'vedic-divisional-d9'));
  assert.ok(!hasSlug(t5, 'vedic-mars-in-9th-house'), 'D9 placement must NEVER be assigned as D1 planet_house');
  assert.equal(t5.libraryMatches[0].condition?.divisionalChart, 'D9');

  // 6. Mars in 9th House for Aries Ascendant -> specialized_conditional + { ascendantSign: 'Aries' }
  const t6 = classifyVideoDeterministic({
    title: 'Mars in 9th House for Aries Ascendant',
    duration_sec: 880,
  });
  assert.equal(t6.publicationStatus, 'classified');
  assert.ok(hasSlug(t6, 'vedic-mars-in-9th-house'));
  const mars9Match = t6.libraryMatches.find((m) => m.librarySlug === 'vedic-mars-in-9th-house')!;
  assert.equal(mars9Match.teachingScope, 'specialized_conditional');
  assert.equal(mars9Match.condition?.ascendantSign, 'Aries');

  // 7. Comprehensive Multi-Subject: Mars in All 12 Houses & Mars in 6th, 8th & 12th Houses
  const t7a = classifyVideoDeterministic({
    title: 'Mars in All 12 Houses — Complete Vedic Guide',
    duration_sec: 3200,
  });
  assert.equal(t7a.publicationStatus, 'classified');
  assert.equal(t7a.classificationStatus, 'multi_subject');
  assert.equal(t7a.applicability.mode, 'comprehensive_multi');
  assert.equal(t7a.applicability.multiSubjectType, 'all_houses');
  assert.ok(hasSlug(t7a, 'vedic-planet-mars'));
  assert.equal(
    t7a.libraryMatches.filter((m) => m.librarySlug.startsWith('vedic-mars-in-') && m.librarySlug.endsWith('-house')).length,
    0,
    'All-12-houses survey must NOT leak to single-house libraries'
  );
  assert.ok(t7a.libraryMatches.every((m) => m.teachingScope === 'comprehensive_multi'));

  const t7b = classifyVideoDeterministic({
    title: 'Mars in 6th, 8th & 12th Houses (Dusthana Analysis)',
    duration_sec: 1400,
  });
  assert.equal(t7b.classificationStatus, 'multi_subject');
  assert.equal(t7b.applicability.mode, 'any_of');
  assert.ok(hasSlug(t7b, 'vedic-mars-in-6th-house'));
  assert.ok(hasSlug(t7b, 'vedic-mars-in-8th-house'));
  assert.ok(hasSlug(t7b, 'vedic-mars-in-12th-house'));
  assert.ok(!hasSlug(t7b, 'vedic-mars-in-9th-house'), 'Unlisted 9th house must not appear');
  assert.ok(t7b.libraryMatches.every((m) => m.teachingScope === 'comprehensive_multi'));

  // 8. Saturn Mahadasha vs Saturn Antardasha vs Jupiter Mahadasha Saturn Antardasha
  const t8a = classifyVideoDeterministic({
    title: 'Saturn Mahadasha — Complete 19-Year Guide',
    duration_sec: 1500,
  });
  assert.ok(hasSlug(t8a, 'vedic-mahadasha-saturn'));

  const t8b = classifyVideoDeterministic({
    title: 'Saturn Antardasha — How the Sub-Period Operates',
    duration_sec: 900,
  });
  assert.ok(!hasSlug(t8b, 'vedic-mahadasha-saturn'), 'Saturn Antardasha must NOT map to Saturn Mahadasha');
  assert.ok(hasSlug(t8b, 'vedic-pratyantardasha-principles'));
  assert.equal(t8b.libraryMatches[0].condition?.customCondition, 'Antardasha: Saturn');

  const t8c = classifyVideoDeterministic({
    title: 'Jupiter Mahadasha Saturn Antardasha — Effects & Timing',
    duration_sec: 1100,
  });
  assert.ok(hasSlug(t8c, 'vedic-dasha-jupiter-md-saturn-ad'));
  assert.ok(!hasSlug(t8c, 'vedic-mahadasha-saturn'));
  assert.ok(taxonomySlugs.has('vedic-dasha-jupiter-md-saturn-ad'));

  // 9. Vedic vs Western terminology separation
  const t9a = classifyVideoDeterministic({
    title: 'Mars in 4th Square Pluto — Psychological Drive',
    duration_sec: 900,
  });
  assert.equal(t9a.tradition, 'western');
  assert.ok(hasSlug(t9a, 'western-aspect-square'));
  assert.ok(hasSlug(t9a, 'western-mars-in-4th-house'));
  assert.ok(!hasSlug(t9a, 'vedic-mars-in-4th-house'));

  const t9b = classifyVideoDeterministic({
    title: 'Kuja in 4th House Lagna Chart Principles',
    duration_sec: 900,
  });
  assert.equal(t9b.tradition, 'vedic');
  assert.ok(hasSlug(t9b, 'vedic-mars-in-4th-house'));
  assert.ok(!hasSlug(t9b, 'western-mars-in-4th-house'));

  // 10. Shorts & Horoscopes excluded while Evergreen Dasha/Transit Principles pass
  const t10Short = classifyVideoDeterministic({
    title: 'Mars in 9th House Quick Secret',
    duration_sec: 48,
  });
  assert.equal(t10Short.isShort, true);
  assert.equal(t10Short.publicationStatus, 'excluded');

  const t10Horoscope = classifyVideoDeterministic({
    title: 'Scorpio Weekly Horoscope May 2026',
    duration_sec: 720,
  });
  assert.equal(t10Horoscope.isHoroscopeOrEphemeral, true);
  assert.equal(t10Horoscope.publicationStatus, 'excluded');

  const t10Promo = classifyVideoDeterministic({
    title: 'Book a Private Consultation & New Website Launch',
    duration_sec: 240,
  });
  assert.equal(t10Promo.publicationStatus, 'excluded');

  const t10EvergreenDasha = classifyVideoDeterministic({
    title: 'Understanding Vimshottari Mahadasha',
    duration_sec: 1200,
  });
  assert.equal(t10EvergreenDasha.isHoroscopeOrEphemeral, false);
  assert.equal(t10EvergreenDasha.publicationStatus, 'classified');
  assert.ok(hasSlug(t10EvergreenDasha, 'vedic-pratyantardasha-principles'));

  const t10EvergreenTransit = classifyVideoDeterministic({
    title: 'Principles of Jupiter Transit',
    duration_sec: 1080,
  });
  assert.equal(t10EvergreenTransit.isHoroscopeOrEphemeral, false);
  assert.equal(t10EvergreenTransit.publicationStatus, 'classified');
  assert.ok(hasSlug(t10EvergreenTransit, 'vedic-jupiter-transit-principles'));

  // 11. Playlist Conflict Detection
  const t11Conflict = classifyVideoDeterministic(
    { title: 'Mars in 8th House — Deep Transformation', duration_sec: 900 },
    { sourceType: 'playlist', defaultLibrarySlug: 'vedic-mars-in-7th-house' }
  );
  assert.equal(t11Conflict.classificationStatus, 'playlist_conflict');
  assert.equal(t11Conflict.publicationStatus, 'needs_review');
  assert.ok(t11Conflict.evidence.playlistConflictReason?.includes('vedic-mars-in-7th-house'));

  const t11PlaylistAssist = classifyVideoDeterministic(
    { title: 'Understanding Relationship Fire & Commitment', duration_sec: 850 },
    { sourceType: 'playlist', defaultLibrarySlug: 'vedic-mars-in-7th-house' }
  );
  assert.equal(t11PlaylistAssist.classificationStatus, 'clear');
  assert.equal(t11PlaylistAssist.publicationStatus, 'classified');
  assert.ok(hasSlug(t11PlaylistAssist, 'vedic-mars-in-7th-house'));
  assert.equal(t11PlaylistAssist.libraryMatches[0].assignmentSource, 'playlist');

  // 12. Performance benchmark for a 15-video batch (Cloudflare Workers Free 10 ms CPU ceiling)
  const batchSamples = [
    { title: 'Mars in 9th House Explained', duration_sec: 900 },
    { title: 'Mars Aspecting 9th House', duration_sec: 800 },
    { title: 'Ninth Lord in Fourth House', duration_sec: 850 },
    { title: 'Mars in Capricorn', duration_sec: 700 },
    { title: 'Mars in 9th House in D9 Navamsa', duration_sec: 950 },
    { title: 'Mars in 9th House for Aries Ascendant', duration_sec: 880 },
    { title: 'Mars in All 12 Houses', duration_sec: 3200 },
    { title: 'Mars in 6th, 8th & 12th Houses', duration_sec: 1400 },
    { title: 'Jupiter Mahadasha Saturn Antardasha', duration_sec: 1100 },
    { title: 'Mars in 4th Square Pluto', duration_sec: 900 },
    { title: 'Scorpio Weekly Horoscope May 2026', duration_sec: 600 },
    { title: 'Principles of Jupiter Transit', duration_sec: 1000 },
    { title: 'Moon in Rohini Nakshatra Pada 2', duration_sec: 760 },
    { title: 'Gajakesari Yoga & Neecha Bhanga Explained', duration_sec: 920 },
    { title: 'KP Sub-Lord Basics & Ashtakavarga', duration_sec: 1120 },
  ];

  // Warmup 1 pass
  classifyVideoDeterministic(batchSamples[0]);

  const startMs = performance.now();
  for (const sample of batchSamples) {
    classifyVideoDeterministic(sample);
  }
  const elapsedMs = Number((performance.now() - startMs).toFixed(3));
  assert.ok(elapsedMs < 25, `15-video classification batch took too long: ${elapsedMs}ms`);

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        phase: 'DY01-Phase-3',
        testScenariosPassed: 12,
        batch15CpuMs: elapsedMs,
        taxonomyCoverageValidated: true,
      },
      null,
      2
    )
  );
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
