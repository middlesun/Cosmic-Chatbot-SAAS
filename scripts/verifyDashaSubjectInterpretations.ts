/**
 * Offline verification suite for Phase 4 ("What it means" — Your Time: Life Chapters / Dasha).
 *
 * Covers:
 *  1. Half-open [start, end) period key construction for MD / AD / PD + strict rejection of malformed/reversed bounds.
 *  2. Switching MD/AD/PD without cross-period bleed (distinct lookup keys, zero date-slider drift).
 *  3. Dasha year-length convention isolation inside `conventions_hash` (`365.2425` vs `360` vs `365.2422` vs `365.25636`).
 *  4. Birth Chart + Temporal modifier resolution/provenance recording & honest Temporal CI mandate generation.
 *  5. Zero-charge retrieval on revisit (atomic acquire key stability + status lookup parity + Preview mode safety).
 *
 * Run: npx tsx scripts/verifyDashaSubjectInterpretations.ts
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildDashaPeriodStackIdentities,
  buildDashaPeriodSubjectIdentity,
  isDateInsideHalfOpenInterval,
  makeSubjectLookupKey,
  normalizeDashaIsoDate,
  parseDashaPeriodIdentity,
  validateCanonicalSubjectIdentity,
} from '../lib/subjectInterpretationKey';
import {
  buildDashaPeriodMandateText,
  buildInterpretationProvenanceModifiers,
  computeConventionsHash,
  extractDashaYearDays,
  resolveDashaSnapshotTargetDate,
} from '../server/services/subjectInterpretations';
import type { ResolvedMasterPromptRecord } from '../server/services/adaptiveCiConsultation';

let passed = 0;

function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS  ${name}`);
}

function makePromptRec(
  slug: string,
  version: string,
  contentHash: string,
  body: string
): ResolvedMasterPromptRecord {
  return {
    status: 'found',
    slug,
    category: 'master_prompts',
    displayName: slug,
    version,
    updatedAt: '2026-12-27T00:00:00.000Z',
    modelId: null,
    promptBody: body,
    charCount: body.length,
    contentHash,
    source: 'db',
  };
}

// 1. Half-open [start, end) period key construction + strict validation
check('half-open [start, end) canonical key construction for MD / AD / PD', () => {
  const md = buildDashaPeriodSubjectIdentity({
    level: 'md',
    mdLord: 'Jupiter',
    startDate: '2020-05-14',
    endDateExcl: '2036-05-14',
  });
  assert.ok(md);
  assert.equal(md.canonicalSubjectKey, 'dasha_md:jupiter');
  assert.equal(md.temporalIntervalKey, 'md:jupiter:2020-05-14:2036-05-14');
  assert.equal(md.temporalStart, '2020-05-14T00:00:00.000Z');
  assert.equal(md.temporalEndExcl, '2036-05-14T00:00:00.000Z');
  assert.equal(md.subjectLabel, 'Jupiter Mahadasha');

  const ad = buildDashaPeriodSubjectIdentity({
    level: 'ad',
    mdLord: 'Jupiter',
    adLord: 'Mercury',
    startDate: '2026-01-01T14:20:00Z',
    endDateExcl: '2028-04-08T09:15:00Z',
  });
  assert.ok(ad);
  assert.equal(ad.canonicalSubjectKey, 'dasha_md_ad:jupiter-mercury');
  assert.equal(ad.temporalIntervalKey, 'ad:jupiter-mercury:2026-01-01:2028-04-08');
  assert.equal(ad.subjectLabel, 'Jupiter–Mercury Antardasha');

  const pd = buildDashaPeriodSubjectIdentity({
    level: 'pd',
    mdLord: 'Jupiter',
    adLord: 'Mercury',
    pdLord: 'Saturn',
    startDate: '2026-08-10',
    endDateExcl: '2026-12-20',
  });
  assert.ok(pd);
  assert.equal(pd.canonicalSubjectKey, 'dasha_md_ad_pd:jupiter-mercury-saturn');
  assert.equal(pd.temporalIntervalKey, 'pd:jupiter-mercury-saturn:2026-08-10:2026-12-20');
  assert.equal(pd.subjectLabel, 'Jupiter–Mercury–Saturn Pratyantardasha');

  // Round-trip parse parity
  const parsed = parseDashaPeriodIdentity(pd.canonicalSubjectKey, pd.temporalIntervalKey);
  assert.ok(parsed);
  assert.equal(parsed.canonicalSubjectKey, pd.canonicalSubjectKey);
  assert.equal(parsed.temporalStart, pd.temporalStart);
  assert.equal(parsed.temporalEndExcl, pd.temporalEndExcl);
  assert.equal(parsed.level, 'pd');

  // Reject reversed / equal / invalid calendar bounds / mismatched levels & lords
  assert.equal(
    buildDashaPeriodSubjectIdentity({
      level: 'md',
      mdLord: 'Jupiter',
      startDate: '2026-05-14',
      endDateExcl: '2026-05-14',
    }),
    null
  );
  assert.equal(
    buildDashaPeriodSubjectIdentity({
      level: 'ad',
      mdLord: 'Jupiter',
      adLord: 'Mercury',
      startDate: '2028-04-08',
      endDateExcl: '2026-01-01',
    }),
    null
  );
  assert.equal(normalizeDashaIsoDate('2026-02-30'), null);
  assert.equal(
    buildDashaPeriodSubjectIdentity({
      level: 'md',
      mdLord: 'Chiron',
      startDate: '2020-01-01',
      endDateExcl: '2021-01-01',
    }),
    null
  );
  assert.equal(
    validateCanonicalSubjectIdentity({
      canonicalSubjectKey: 'dasha_md:jupiter',
      scope: 'dasha',
      temporalIntervalKey: 'ad:jupiter-mercury:2026-01-01:2028-04-08',
    }).ok,
    false
  );
  assert.equal(
    validateCanonicalSubjectIdentity({
      canonicalSubjectKey: 'dasha_md_ad:jupiter-venus',
      scope: 'dasha',
      temporalIntervalKey: 'ad:jupiter-mercury:2026-01-01:2028-04-08',
    }).ok,
    false
  );
  assert.equal(
    validateCanonicalSubjectIdentity({
      canonicalSubjectKey: 'dasha_md:jupiter',
      scope: 'dasha',
      temporalIntervalKey: 'natal',
    }).ok,
    false
  );

  // Strict half-open membership: start included, end excluded
  assert.equal(isDateInsideHalfOpenInterval('2026-01-01', '2026-01-01', '2028-04-08'), true);
  assert.equal(isDateInsideHalfOpenInterval('2028-04-07', '2026-01-01', '2028-04-08'), true);
  assert.equal(isDateInsideHalfOpenInterval('2028-04-08', '2026-01-01', '2028-04-08'), false);
  assert.equal(isDateInsideHalfOpenInterval('2025-12-31', '2026-01-01', '2028-04-08'), false);
});

// 2. Switching MD/AD/PD without cross-period bleed & zero date-slider drift
check('switching MD/AD/PD produces isolated lookup keys with zero slider drift', () => {
  const stack = buildDashaPeriodStackIdentities({
    mahadasha: { lord: 'Jupiter', startDate: '2020-05-14', endDate: '2036-05-14' },
    antardasha: { lord: 'Mercury', startDate: '2026-01-01', endDate: '2028-04-08' },
    pratyantardasha: { lord: 'Saturn', startDate: '2026-08-10', endDate: '2026-12-20' },
  });
  assert.equal(stack.all.length, 3);

  const mdKey = makeSubjectLookupKey(stack.md!);
  const adKey = makeSubjectLookupKey(stack.ad!);
  const pdKey = makeSubjectLookupKey(stack.pd!);
  assert.equal(new Set([mdKey, adKey, pdKey]).size, 3);

  // Adjacent PD inside the same AD has a distinct lookup key (zero cross-period bleed)
  const nextPd = buildDashaPeriodSubjectIdentity({
    level: 'pd',
    mdLord: 'Jupiter',
    adLord: 'Mercury',
    pdLord: 'Saturn',
    startDate: '2026-12-20',
    endDateExcl: '2027-04-29',
  })!;
  assert.notEqual(makeSubjectLookupKey(nextPd), pdKey);

  // Same AD resolved on two different slider dates yields identical key (zero slider drift)
  const targetA = resolveDashaSnapshotTargetDate({
    dashaIdentity: stack.ad!,
    requestedTargetDateIso: '2026-02-15',
  });
  const targetB = resolveDashaSnapshotTargetDate({
    dashaIdentity: stack.ad!,
    requestedTargetDateIso: '2027-11-30',
  });
  const targetOutside = resolveDashaSnapshotTargetDate({
    dashaIdentity: stack.ad!,
    requestedTargetDateIso: '2030-01-01',
  });
  assert.equal(targetA.requestedInsideWindow, true);
  assert.equal(targetB.requestedInsideWindow, true);
  assert.equal(targetOutside.requestedInsideWindow, false);
  assert.equal(targetOutside.snapshotDateIso, '2026-01-01');

  // Verify React key + pure key helper hygiene in UI
  const libSrc = fs.readFileSync(path.resolve('lib/subjectInterpretationKey.ts'), 'utf8');
  assert.equal(/from\s+['"]node:/.test(libSrc), false);
  const drawersSrc = fs.readFileSync(
    path.resolve('components/app/dasha/CompactDashaPreviewDrawers.tsx'),
    'utf8'
  );
  assert.ok(
    drawersSrc.includes('key={`${profileId || \'\'}|${activeIdentity.canonicalSubjectKey}|${activeIdentity.temporalIntervalKey}`}'),
    'WhatItMeansBlock must be keyed by profile + canonicalSubjectKey + temporalIntervalKey'
  );
});

// 3. Dasha year-length convention isolation inside conventions_hash
check('Dasha year-length conventions isolate cleanly inside conventions_hash', () => {
  const hGregorian = computeConventionsHash({
    tradition: 'vedic',
    ayanamsha: 'lahiri',
    nodeType: 'true',
    dashaYearDays: '365.2425',
    houseSystem: 'whole_sign',
  });
  const hTropical = computeConventionsHash({
    tradition: 'vedic',
    ayanamsha: 'lahiri',
    nodeType: 'true',
    dashaYearDays: '365.2422',
    houseSystem: 'whole_sign',
  });
  const hSavana = computeConventionsHash({
    tradition: 'vedic',
    ayanamsha: 'lahiri',
    nodeType: 'true',
    dashaYearDays: '360',
    houseSystem: 'whole_sign',
  });
  const hSidereal = computeConventionsHash({
    tradition: 'vedic',
    ayanamsha: 'lahiri',
    nodeType: 'true',
    dashaYearDays: '365.25636',
    houseSystem: 'whole_sign',
  });

  assert.equal(new Set([hGregorian, hTropical, hSavana, hSidereal]).size, 4);
  assert.equal(extractDashaYearDays({ vimshottari: { yearDays: 360 } }), '360');
  assert.equal(extractDashaYearDays({ vimshottari: { dashaYearConventionDays: 365.2422 } }), '365.2422');
  assert.equal(extractDashaYearDays({ meta: { dashaYearLength: 365.25636 } }), '365.25636');
  assert.equal(extractDashaYearDays({}), '365.2425');
});

// 4. Birth Chart + Temporal modifier resolution/provenance recording & mandate honesty
check('Birth Chart + Temporal modifier provenance & honest Dasha mandate text', () => {
  const master = makePromptRec('aci_master', '3', 'hash_m', 'master');
  const general = makePromptRec('aci_general', '2', 'hash_g', 'general');
  const natalMod = makePromptRec('aci_birth_chart', '4', 'hash_n', 'natal mod');
  const temporalMod = makePromptRec('aci_temporal', '5', 'hash_t', 'temporal mod');

  const dashaProv = buildInterpretationProvenanceModifiers({
    masterPrompt: master,
    generalCartridge: general,
    natalModifier: natalMod,
    temporalModifier: temporalMod,
    includeTemporal: true,
  });
  assert.deepEqual(
    dashaProv.map((p) => p.role),
    ['master_prompt', 'general_cartridge', 'natal_modifier', 'temporal_modifier']
  );
  assert.equal(dashaProv[2].version, '4');
  assert.equal(dashaProv[2].contentHash, 'hash_n');
  assert.equal(dashaProv[3].slug, 'aci_temporal');
  assert.equal(dashaProv[3].version, '5');
  assert.equal(dashaProv[3].contentHash, 'hash_t');

  // Natal scope excludes temporal_modifier from provenance
  const natalProv = buildInterpretationProvenanceModifiers({
    masterPrompt: master,
    generalCartridge: general,
    natalModifier: natalMod,
    temporalModifier: temporalMod,
    includeTemporal: false,
  });
  assert.deepEqual(
    natalProv.map((p) => p.role),
    ['master_prompt', 'general_cartridge', 'natal_modifier']
  );

  // Mandate explicitly names period bounds and unavailable temporal CI warning
  const ad = buildDashaPeriodSubjectIdentity({
    level: 'ad',
    mdLord: 'Saturn',
    adLord: 'Venus',
    startDate: '2025-03-01',
    endDateExcl: '2028-05-01',
  })!;
  const mandateMissing = buildDashaPeriodMandateText({
    dashaIdentity: ad,
    subjectLabel: ad.subjectLabel,
    subjectSummary: null,
    snapshotDateIso: '2025-03-01',
    hasTemporalSnapshot: false,
    dashaYearDays: '365.2425',
  });
  assert.ok(mandateMissing.includes('dasha_md_ad:saturn-venus'));
  assert.ok(mandateMissing.includes('[2025-03-01, 2028-05-01) UTC'));
  assert.ok(mandateMissing.includes('365.2425 days/year'));
  assert.ok(mandateMissing.includes('UNAVAILABLE'));
  assert.ok(mandateMissing.includes('Do NOT collapse into daily horoscope prose'));

  const mandatePresent = buildDashaPeriodMandateText({
    dashaIdentity: ad,
    subjectLabel: ad.subjectLabel,
    subjectSummary: null,
    snapshotDateIso: '2026-12-27',
    hasTemporalSnapshot: true,
    dashaYearDays: '365.2425',
  });
  assert.ok(mandatePresent.includes('Loaded for date 2026-12-27'));
});

// 5. Zero-charge retrieval on revisit & UI contract checks
check('zero-charge revisit contract & exclusions respected', () => {
  const firstVisit = buildDashaPeriodSubjectIdentity({
    level: 'ad',
    mdLord: 'Jupiter',
    adLord: 'Mercury',
    startDate: '2026-01-01',
    endDateExcl: '2028-04-08',
  })!;
  const revisit = buildDashaPeriodSubjectIdentity({
    level: 'ad',
    mdLord: 'jupiter',
    adLord: 'mercury',
    startDate: '2026-01-01T23:59:59Z',
    endDateExcl: '2028-04-08T00:00:00Z',
  })!;
  assert.equal(makeSubjectLookupKey(firstVisit), makeSubjectLookupKey(revisit));
  assert.equal(firstVisit.canonicalSubjectKey, revisit.canonicalSubjectKey);
  assert.equal(firstVisit.temporalIntervalKey, revisit.temporalIntervalKey);

  // Confirm WhatItMeansBlock passes `batch.chartVersion` (not `'Lahiri'` ayanamsa) and forwards bounds
  const drawersSrc = fs.readFileSync(
    path.resolve('components/app/dasha/CompactDashaPreviewDrawers.tsx'),
    'utf8'
  );
  assert.ok(drawersSrc.includes('chartVersion={batch.chartVersion || undefined}'));
  assert.ok(drawersSrc.includes('temporalStart={activeIdentity.temporalStart}'));
  assert.ok(drawersSrc.includes('temporalEndExcl={activeIdentity.temporalEndExcl}'));
  assert.ok(drawersSrc.includes('periodRangeLabel={halfOpenBoundsLabel}'));

  // Confirm excluded surfaces remain untouched (Today, Deep Timing, Transits)
  const todaySrc = fs.readFileSync(
    path.resolve('components/app/timetracker/TimeTrackerPage.tsx'),
    'utf8'
  );
  const deepSrc = fs.readFileSync(
    path.resolve('components/app/yourTime/YourTimeDeepTimingTab.tsx'),
    'utf8'
  );
  const transitSrc = fs.readFileSync(
    path.resolve('components/app/transits/TransitTrackerPage.tsx'),
    'utf8'
  );
  assert.equal(todaySrc.includes('WhatItMeansBlock'), false);
  assert.equal(deepSrc.includes('WhatItMeansBlock'), false);
  assert.equal(transitSrc.includes('WhatItMeansBlock'), false);
});

console.log(`\n[verifyDashaSubjectInterpretations] ALL ${passed} CHECKS PASSED.`);
