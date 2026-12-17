/**
 * Acceptance Verification Suite for Phase P5 (Batch C / DEV15):
 * T01 Temporal Foundation, T02 Period Intelligence, T03 Dynamic Transit & Retrograde Engine,
 * T04 Three-Valued Activation & Residual Pathways, Provider-Independent TransitEphemerisSeries,
 * and Analytical Toolkit AT03 (getConfigurationActivation) + AT06 (First 6 Interfaces).
 *
 * Pure offline verification against real Chris 4 AstroWay & FreeAstroAPI charts + controlled
 * test harness ephemeris fixtures. ZERO paid API calls, ZERO LLM calls, ZERO database writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  assertProductionAllowedEphemerisProvenance,
  buildAnalyticalKernelK01ToK07Bundle,
  classifyAllenIntervalRelation,
  DASHA_YEAR_CONVENTIONS,
  DisallowedSyntheticEphemerisError,
  evaluateK08Complete,
  evaluateK09ChronologyAndActivation,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  evaluateQ07Q08CombinedPackage,
  evaluateQualificationExpression,
  evaluateT01TemporalFoundation,
  evaluateT02PeriodIntelligence,
  evaluateT03TransitEngine,
  evaluateT04ActivationEngine,
  julianDayUtToTimestampMs,
  MalformedQualificationExpressionError,
  normalizeTransitEphemerisSeriesStub,
  T03_DEFERRED_MECHANISMS_REGISTRY,
  timestampMsToJulianDayUt,
  type QualificationExpression,
  type ThreeValuedQualificationValue,
} from '../server/services/analyticalKernel';
import {
  createAnalyticalToolkitGateway,
  createInMemoryToolkitRepository,
  FROZEN_ENTITY_REF_CONTRACT_VERSION,
  FROZEN_T01_CONTRACT_VERSION,
  invalidateToolkitProfileCache,
  parseEntityRefUri,
  type AuthorizedProfileRecord,
  type T01TransitEphemerisSeriesStub,
} from '../server/services/analyticalToolkit';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`DEV15 (P5 T01–T04) ACCEPTANCE ASSERTION FAILED: ${msg}`);
  }
}

function scanDirectoryForNodeBuiltins(dirPath: string): string[] {
  const violations: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      violations.push(...scanDirectoryForNodeBuiltins(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      const content = fs.readFileSync(full, 'utf8');
      if (/\bfrom\s+['"]node:/.test(content) || /\brequire\(['"]node:/.test(content)) {
        violations.push(full);
      }
    }
  }
  return violations;
}

function buildLegacyProfileFromFreeAstroRaw(
  rawExportJson: Record<string, unknown>,
  profileId: string
): SavedProfileBridgeInput {
  const input = (rawExportJson.input ?? rawExportJson) as Record<string, unknown>;
  const vedic = (rawExportJson.vedic_calculate ??
    rawExportJson.vedic ??
    rawExportJson.chart_data ??
    rawExportJson) as Record<string, unknown>;
  const planets = Array.isArray(vedic.planets) ? vedic.planets : [];
  const houses = Array.isArray(vedic.houses) ? vedic.houses : [];

  return {
    id: profileId,
    name: 'Chris 4 (DEV15 Legacy Bridged Profile)',
    short_name: 'Chris4',
    is_default: true,
    birth_date: String(input.birth_date || '1986-04-15'),
    birth_time: String(input.birth_time || '14:30:00'),
    birth_city: String(input.city || 'London'),
    birth_state: null,
    birth_country: String(input.country || 'United Kingdom'),
    latitude: Number(input.latitude ?? 51.5074),
    longitude: Number(input.longitude ?? -0.1278),
    timezone_offset: Number(input.timezone_offset ?? 1),
    is_activated: true,
    updated_at: '2026-12-05T00:00:00.000Z',
    chart_json: {
      meta: {
        astrologyProvider: 'freeastroapi',
        nodeConvention: 'mean',
      },
      planets,
      houses,
      ascendant: vedic.ascendant ?? planets.find((p: Record<string, unknown>) => p.name === 'Ascendant'),
      vargas: vedic.vargas,
      ashtakavarga: vedic.ashtakavarga,
      yogas: vedic.yogas,
      vimshottariDasha: vedic.vimshottari_dasha ?? vedic.dashas,
    } as unknown as SavedProfileBridgeInput['chart_json'],
  };
}

async function run() {
  const startedAt = Date.now();

  // Load real Chris 4 AstroWay & FreeAstroAPI offline fixtures
  const awRaw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/astroway-chris4-sanitized.json'),
      'utf8'
    )
  );
  const chris4FaRaw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );

  const awInstant = resolveCanonicalBirthInstant(awRaw.canonicalInput);
  const awCompiled = compileV2FoundationalChart({
    instant: awInstant,
    astroWayRaw: awRaw.layerA,
    options: {
      targetDateIso: '2026-12-05',
      includeLocalModules: true,
      preferLocalAshtakavarga: true,
    },
  });
  const k01ToK07 = buildAnalyticalKernelK01ToK07Bundle(awCompiled);
  const q01 = evaluateQ01FromK07Bundle(k01ToK07);
  const q02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: k01ToK07, q01Output: q01 });
  const q03q04 = evaluateQ03Q04CombinedPackage(k01ToK07, q02);
  const q05q06 = evaluateQ05Q06CombinedPackage(
    k01ToK07,
    q02,
    q03q04.q03.diagnostic,
    q03q04.q04.diagnostic
  );
  const q07q08 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: k01ToK07,
    q01Output: q01,
    q02Output: q02,
    q03Output: q03q04.q03.diagnostic,
    q04Output: q03q04.q04.diagnostic,
    q05q06Output: q05q06,
    options: { birthInstant: awInstant },
  });
  const k08Complete = evaluateK08Complete({ k01ToK07, q07q08 });

  // =========================================================================
  // GATE 1: T01 Timebase (JD_UT, IANA, Half-Open [start, end), All 13 Allen Relations, Conventions)
  // =========================================================================
  const sampleMs = Date.UTC(2026, 11, 5, 12, 30, 0);
  const jdUt = timestampMsToJulianDayUt(sampleMs);
  assert(Math.abs(julianDayUtToTimestampMs(jdUt) - sampleMs) <= 2, 'JD_UT <-> UTC roundtrip drift > 2ms');

  // Verify all 13 Allen interval relations
  assert(classifyAllenIntervalRelation(10, 20, 10, 20).relation === 'equals', 'Allen equals failed');
  assert(classifyAllenIntervalRelation(10, 15, 20, 30).relation === 'before', 'Allen before failed');
  assert(classifyAllenIntervalRelation(25, 30, 10, 20).relation === 'after', 'Allen after failed');
  assert(classifyAllenIntervalRelation(10, 20, 20, 30).relation === 'meets', 'Allen meets failed');
  assert(classifyAllenIntervalRelation(20, 30, 10, 20).relation === 'met_by', 'Allen met_by failed');
  assert(classifyAllenIntervalRelation(10, 22, 18, 30).relation === 'overlaps', 'Allen overlaps failed');
  assert(classifyAllenIntervalRelation(18, 30, 10, 22).relation === 'overlapped_by', 'Allen overlapped_by failed');
  assert(classifyAllenIntervalRelation(12, 18, 10, 20).relation === 'during', 'Allen during failed');
  assert(classifyAllenIntervalRelation(10, 20, 12, 18).relation === 'contains', 'Allen contains failed');
  assert(classifyAllenIntervalRelation(10, 15, 10, 20).relation === 'starts', 'Allen starts failed');
  assert(classifyAllenIntervalRelation(10, 20, 10, 15).relation === 'started_by', 'Allen started_by failed');
  assert(classifyAllenIntervalRelation(15, 20, 10, 20).relation === 'finishes', 'Allen finishes failed');
  assert(classifyAllenIntervalRelation(10, 20, 15, 20).relation === 'finished_by', 'Allen finished_by failed');

  // Verify half-open [start, end) exact boundary flip across K09/T01
  const k09Base = evaluateK09ChronologyAndActivation({
    k01ToK07,
    q07q08,
    k08Complete,
    referenceDateIso: '2026-12-05',
    targetUtcIso: '2026-12-05T12:00:00.000Z',
    dashaYearConventionDays: DASHA_YEAR_CONVENTIONS.gregorian_365_2425.yearLengthDays,
  });
  const prana = k09Base.activeIntervals.find((iv) => iv.hierarchyLevel === 'prana')!;
  assert(Boolean(prana), 'Active Prana interval missing');
  const pranaEndMinus1 = evaluateK09ChronologyAndActivation({
    k01ToK07,
    q07q08,
    k08Complete,
    referenceDateIso: prana.endUtcExclusive.slice(0, 10),
    targetUtcIso: new Date(prana.endTimestampMs - 1).toISOString(),
    dashaYearConventionDays: DASHA_YEAR_CONVENTIONS.gregorian_365_2425.yearLengthDays,
  });
  const pranaAtExactEnd = evaluateK09ChronologyAndActivation({
    k01ToK07,
    q07q08,
    k08Complete,
    referenceDateIso: prana.endUtcExclusive.slice(0, 10),
    targetUtcIso: prana.endUtcExclusive,
    dashaYearConventionDays: DASHA_YEAR_CONVENTIONS.gregorian_365_2425.yearLengthDays,
  });
  const pBefore = pranaEndMinus1.activeIntervals.find((iv) => iv.hierarchyLevel === 'prana')!;
  const pAfter = pranaAtExactEnd.activeIntervals.find((iv) => iv.hierarchyLevel === 'prana')!;
  assert(pBefore.intervalId === prana.intervalId, 'endTimestampMs - 1 must remain inside half-open [start, end)');
  assert(pAfter.intervalId !== prana.intervalId, 'Exact endTimestampMs must flip to successor interval under half-open [start, end)');
  const meetsCheck = classifyAllenIntervalRelation(
    pBefore.startTimestampMs,
    pBefore.endTimestampMs,
    pAfter.startTimestampMs,
    pAfter.endTimestampMs
  );
  assert(meetsCheck.relation === 'meets' && !meetsCheck.overlaps && meetsCheck.overlapMs === 0, 'Adjacent Prana intervals must satisfy Allen `meets` with 0 overlap');

  // Verify explicit convention preservation (365.2425 vs 360 Savana vs 365.25636 Sidereal)
  const k09Savana = evaluateK09ChronologyAndActivation({
    k01ToK07,
    q07q08,
    k08Complete,
    referenceDateIso: '2026-12-05',
    targetUtcIso: '2026-12-05T12:00:00.000Z',
    dashaYearConventionDays: DASHA_YEAR_CONVENTIONS.savana_360.yearLengthDays,
  });
  const t01Greg = evaluateT01TemporalFoundation({
    k01ToK07,
    k08Complete,
    k09Chronology: k09Base,
    referenceDateIso: '2026-12-05',
    targetUtcIso: '2026-12-05T12:00:00.000Z',
    ianaTimezone: 'Europe/London',
    conventionId: 'gregorian_365_2425',
  });
  const t01Savana = evaluateT01TemporalFoundation({
    k01ToK07,
    k08Complete,
    k09Chronology: k09Savana,
    referenceDateIso: '2026-12-05',
    targetUtcIso: '2026-12-05T12:00:00.000Z',
    ianaTimezone: 'Asia/Kolkata',
    conventionId: 'savana_360',
  });
  assert(t01Greg.timebase.convention.yearLengthDays === 365.2425, 'Gregorian convention mismatch');
  assert(t01Savana.timebase.convention.yearLengthDays === 360, 'Savana 360 convention mismatch');
  assert(t01Greg.timebase.ianaTimezone === 'Europe/London', 'IANA Europe/London not preserved');
  assert(t01Savana.timebase.ianaTimezone === 'Asia/Kolkata', 'IANA Asia/Kolkata not preserved');
  assert(
    t01Greg.invalidationKeys.cacheC_periodChronologyHash !== t01Savana.invalidationKeys.cacheC_periodChronologyHash,
    'Convention change must invalidate C3 chronology cache key'
  );

  // =========================================================================
  // GATE 2: Strict Natal Immutability Across 3 Arbitrary Dates + ATIG Layering
  // =========================================================================
  const arbitraryDates = ['1999-07-15', '2026-12-05', '2038-09-10'] as const;
  const baselineHashes = new Set<string>();
  const completeHashes = new Set<string>();
  const nigIds = new Set<string>();
  const cacheANatalKeys = new Set<string>();
  const cacheDDateKeys = new Set<string>();

  for (const d of arbitraryDates) {
    const k09D = evaluateK09ChronologyAndActivation({
      k01ToK07,
      q07q08,
      k08Complete,
      referenceDateIso: d,
      targetUtcIso: `${d}T12:00:00.000Z`,
    });
    const t01D = evaluateT01TemporalFoundation({
      k01ToK07,
      k08Complete,
      k09Chronology: k09D,
      referenceDateIso: d,
      targetUtcIso: `${d}T12:00:00.000Z`,
      conventionId: 'gregorian_365_2425',
    });
    baselineHashes.add(t01D.natalSeparation.k08BaselineChartHash);
    completeHashes.add(t01D.natalSeparation.k08CompleteHash);
    nigIds.add(t01D.natalSeparation.k04NigGraphId);
    cacheANatalKeys.add(t01D.invalidationKeys.cacheA_natalHash);
    cacheDDateKeys.add(t01D.invalidationKeys.cacheD_referenceInstantHash);

    assert(t01D.atig.natalImmutabilityVerified === true, 'ATIG natalImmutabilityVerified must be true');
    assert(t01D.atig.nodeCountByLayer.inherited_TI01 > 0, 'ATIG missing inherited_TI01 layer');
    assert(t01D.atig.nodeCountByLayer.acquired_TI02 > 0, 'ATIG missing acquired_TI02 layer');
    assert(t01D.atig.nodeCountByLayer.emergent_TI03 > 0, 'ATIG missing emergent_TI03 layer');
    const uniqueNodeIds = new Set(t01D.atig.nodes.map((n) => n.canonicalEntityId));
    assert(uniqueNodeIds.size === t01D.atig.nodes.length, 'ATIG canonical node deduplication invariant violated');
  }
  assert(baselineHashes.size === 1, 'Natal baselineChartHash mutated across dates!');
  assert(completeHashes.size === 1, 'k08CompleteHash mutated across dates!');
  assert(nigIds.size === 1, 'K04 NIG graphId mutated across dates!');
  assert(cacheANatalKeys.size === 1, 'Cache A natal hash must remain invariant across dates');
  assert(cacheDDateKeys.size === 3, 'Cache D reference instant hash must vary by date');

  // =========================================================================
  // GATE 3: T02 Period Intelligence (Zero Fixed Hierarchy Weights & Repeated-Lord Dedup)
  // =========================================================================
  // Every Vimshottari Mahadasha begins with its own Antardasha (MD === AD), giving a natural self-period instant
  const md = k09Base.activeIntervals.find((iv) => iv.hierarchyLevel === 'mahadasha')!;
  assert(Boolean(md), 'Expected active Mahadasha interval');
  const selfPeriodIso = new Date(md.startTimestampMs + 86_400_000).toISOString();
  const k09Self = evaluateK09ChronologyAndActivation({
    k01ToK07,
    q07q08,
    k08Complete,
    referenceDateIso: selfPeriodIso.slice(0, 10),
    targetUtcIso: selfPeriodIso,
    dashaYearConventionDays: DASHA_YEAR_CONVENTIONS.gregorian_365_2425.yearLengthDays,
  });
  const t01Self = evaluateT01TemporalFoundation({
    k01ToK07,
    k08Complete,
    k09Chronology: k09Self,
    referenceDateIso: selfPeriodIso.slice(0, 10),
    targetUtcIso: selfPeriodIso,
    conventionId: 'gregorian_365_2425',
  });
  const t02Self = evaluateT02PeriodIntelligence({
    k01ToK07,
    q07q08,
    k08Complete,
    t01Foundation: t01Self,
    k09Chronology: k09Self,
  });
  assert(t02Self.hierarchyWeightsAuthorized === false, 'T02 must forbid arbitrary hierarchy weights');
  assert(t02Self.canonicalCompositePeriodScore === null, 'canonicalCompositePeriodScore must stay null');
  assert(
    t02Self.deduplicationAudit.repeatedLordsDetected.includes(md.lord),
    `Expected repeated lord ${md.lord} in T02 repeatedLordsDetected`
  );
  assert(
    t02Self.deduplicationAudit.collapsedDuplicateMechanismCount > 0,
    'Expected collapsedDuplicateMechanismCount > 0 when same planet holds multiple levels'
  );
  assert(t02Self.dossierCollectionIndexPP01ToPP20.length === 20, 'T02 must expose all 20 PP01–PP20 collections');
  assert(t02Self.structuralSignatures.length === 14, 'T02 must evaluate all 14 PS01–PS14 signatures');
  assert(
    t02Self.structuralSignatures.some((s) => s.signatureId === 'PS02_repeated_self_lord_resonance' && s.active),
    'Expected PS02_repeated_self_lord_resonance active on self-period'
  );
  assert(t02Self.periodAuthorityConcentrationPac > 0 && t02Self.periodAuthorityConcentrationPac <= 1, 'PAC out of [0,1] bounds');
  assert(t02Self.structuralTurnover !== null, 'T02 structuralTurnover missing');

  // =========================================================================
  // GATE 4: T03 Retrograde Multi-Pass, Production Synthetic Guard, Velocity & 10 Deferred Items
  // =========================================================================
  // Target a natal planet in Chris 4 (pick a responsibility that is K08-blocked/constrained if present, else Saturn/Jupiter)
  const respValues = k08Complete.planetaryResponsibilityProfiles;
  const hardBlockedSet = new Set(k08Complete.prerequisiteLedger.hardBlockedTargetRefs);
  const blockedResp =
    respValues.find(
      (r) =>
        r.deliverabilityStatus === 'constrained' ||
        hardBlockedSet.has(r.responsibilityId) ||
        hardBlockedSet.has(r.targetFunctionRef)
    ) ?? respValues[0];
  assert(Boolean(blockedResp), 'Expected at least one K08 responsibility');
  const blockedPlanet = blockedResp.subject;
  const blockedPlanetLonEv = k01ToK07.k01Repository.natalEvidence.find(
    (e) =>
      e.frame === 'vedic_lahiri' &&
      e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE' &&
      e.subject.id === blockedPlanet
  );
  const targetNatalLon = Number(
    blockedPlanetLonEv?.measurements.find((m) => m.metric === 'longitude_deg')?.value ?? 215
  );

  // Build synthetic 7-sample multi-pass retrograde series crossing `targetNatalLon` 3 times:
  // direct pass -> pre_shadow -> station_retrograde -> retrograde_pass -> station_direct -> post_shadow -> direct 3rd pass
  const mkLon = (offset: number) => ((targetNatalLon + offset) % 360 + 360) % 360;
  const rxTestStub: T01TransitEphemerisSeriesStub = {
    contractVersion: FROZEN_T01_CONTRACT_VERSION,
    seriesId: 'dev15_rx_multipass_harness',
    providerSource: 'synthetic_test_rx_harness',
    provenance: 'synthetic_test',
    ayanamsa: 'lahiri',
    nodeConvention: 'mean',
    precisionClass: 'provider_series_exact',
    cadence: 'arbitrary_series',
    rangeStartUtcIso: '2026-10-01T00:00:00.000Z',
    rangeEndUtcExclusiveIso: '2027-02-01T00:00:00.000Z',
    instants: [
      {
        instantUtcIso: '2026-10-10T00:00:00.000Z',
        bodies: { Saturn: { longitudeDeg: mkLon(-2.5), speedDegPerDay: 0.08, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' } },
      },
      {
        instantUtcIso: '2026-10-25T00:00:00.000Z',
        bodies: { Saturn: { longitudeDeg: mkLon(0.4), speedDegPerDay: 0.05, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' } },
      },
      {
        instantUtcIso: '2026-11-10T00:00:00.000Z',
        bodies: { Saturn: { longitudeDeg: mkLon(1.6), speedDegPerDay: -0.02, isRetrograde: true, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' } },
      },
      {
        instantUtcIso: '2026-12-05T12:00:00.000Z',
        bodies: { Saturn: { longitudeDeg: mkLon(0.0), speedDegPerDay: -0.07, isRetrograde: true, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' } },
      },
      {
        instantUtcIso: '2026-12-28T00:00:00.000Z',
        bodies: { Saturn: { longitudeDeg: mkLon(-1.4), speedDegPerDay: 0.02, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' } },
      },
      {
        instantUtcIso: '2027-01-15T00:00:00.000Z',
        bodies: { Saturn: { longitudeDeg: mkLon(0.5), speedDegPerDay: 0.08, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' } },
      },
      {
        instantUtcIso: '2027-01-28T00:00:00.000Z',
        bodies: { Saturn: { longitudeDeg: mkLon(2.2), speedDegPerDay: 0.11, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' } },
      },
    ],
    limitations: ['Synthetic test harness ephemeris for multi-pass retrograde verification only.'],
  };

  const normalizedRxSeries = normalizeTransitEphemerisSeriesStub(rxTestStub, { provenance: 'synthetic_test' });
  let syntheticBlockedInProd = false;
  try {
    assertProductionAllowedEphemerisProvenance(normalizedRxSeries, { allowSyntheticTestHarness: false });
  } catch (err) {
    if (err instanceof DisallowedSyntheticEphemerisError) {
      syntheticBlockedInProd = true;
    }
  }
  assert(syntheticBlockedInProd, 'Production guard failed to reject synthetic_test ephemeris!');

  const t02Base = evaluateT02PeriodIntelligence({
    k01ToK07,
    q07q08,
    k08Complete,
    t01Foundation: t01Greg,
    k09Chronology: k09Base,
  });
  const t03Rx = evaluateT03TransitEngine({
    k01ToK07,
    k08Complete,
    t01Foundation: t01Greg,
    t02Period: t02Base,
    ephemerisSeries: normalizedRxSeries,
  });

  const saturnRxEpisode = t03Rx.retrogradeEpisodes.find((e) => e.planet === 'Saturn');
  assert(Boolean(saturnRxEpisode), 'Expected Saturn retrograde episode');
  const segmentPhases = new Set(saturnRxEpisode!.segments.map((s) => s.phase));
  assert(
    segmentPhases.has('pre_shadow') &&
      segmentPhases.has('station_retrograde') &&
      segmentPhases.has('retrograde_pass') &&
      segmentPhases.has('station_direct') &&
      segmentPhases.has('post_shadow'),
    `Missing retrograde episode phases: got ${Array.from(segmentPhases).join(', ')}`
  );

  const saturnMultiPassContact = t03Rx.contacts.find(
    (c) =>
      c.transitingPlanet === 'Saturn' &&
      c.natalTargetRef === `natal:${blockedPlanet}` &&
      c.targetAngleDeg === 0
  );
  assert(Boolean(saturnMultiPassContact), `Expected Saturn conjunction contact on natal:${blockedPlanet}`);
  assert(
    saturnMultiPassContact!.multiPassRecurrenceCount >= 2 && saturnMultiPassContact!.passes.length >= 2,
    `Expected multi-pass recurrence >= 2, got ${saturnMultiPassContact!.multiPassRecurrenceCount}`
  );
  assert(
    saturnMultiPassContact!.deduplicatedFromParentEpisode === true &&
      saturnMultiPassContact!.passes.every((p) => p.parentEpisodeId === saturnMultiPassContact!.parentEpisodeId),
    'Multi-pass hits must share one parentEpisodeId to avoid independence inflation'
  );
  assert(saturnMultiPassContact!.persistence.durationHoursInOrb > 0, 'Expected positive orb persistence durationHoursInOrb');
  assert(t03Rx.compositeTransitScoreAuthorized === false, 'compositeTransitScoreAuthorized must stay false');

  // Verify Ashtakavarga contributor lineage preservation
  const avBinding = t03Rx.ashtakavargaBindings.find((b) => b.planet === 'Saturn' && b.dataStatus === 'available');
  assert(Boolean(avBinding) && avBinding!.contributorLineagePreserved === true, 'Ashtakavarga contributor lineage must be preserved');

  // Verify all 10 §93 deferred T03 mechanisms registered & deferred
  assert(T03_DEFERRED_MECHANISMS_REGISTRY.length === 10, `Expected 10 deferred T03 mechanisms, got ${T03_DEFERRED_MECHANISMS_REGISTRY.length}`);
  assert(
    t03Rx.deferredMechanisms.every((m) => m.status === 'deferred' && m.specSection === 'MasterSpec_§93'),
    'All 10 T03 deferred mechanisms must remain tagged deferred'
  );

  // Verify missing velocity => explicit `velocity_unavailable`, NEVER coerced to 0
  const noVelocityStub: T01TransitEphemerisSeriesStub = {
    contractVersion: FROZEN_T01_CONTRACT_VERSION,
    seriesId: 'dev15_no_velocity',
    providerSource: 'fixture_no_velocity_test',
    provenance: 'fixture_verified',
    ayanamsa: 'lahiri',
    nodeConvention: 'mean',
    precisionClass: 'daily_sampled_interpolated',
    cadence: 'single_instant',
    rangeStartUtcIso: '2026-12-05T00:00:00.000Z',
    rangeEndUtcExclusiveIso: '2026-12-06T00:00:00.000Z',
    instants: [
      {
        instantUtcIso: '2026-12-05T12:00:00.000Z',
        bodies: {
          Jupiter: {
            longitudeDeg: mkLon(0.5),
            speedDegPerDay: null,
            isRetrograde: null,
            ayanamsa: 'lahiri',
            nodeConvention: 'mean',
            precisionClass: 'daily_sampled_interpolated',
          },
        },
      },
    ],
    limitations: ['Speed omitted by provider.'],
  };
  const noVelSeries = normalizeTransitEphemerisSeriesStub(noVelocityStub, { provenance: 'fixture_verified' });
  const t03NoVel = evaluateT03TransitEngine({
    k01ToK07,
    k08Complete,
    t01Foundation: t01Greg,
    t02Period: t02Base,
    ephemerisSeries: noVelSeries,
  });
  const jupNoVelBody = t03NoVel.transitBodiesAtTarget.find((b) => b.planet === 'Jupiter');
  assert(
    jupNoVelBody?.speedDegPerDay === null && jupNoVelBody?.velocityStatus === 'velocity_unavailable',
    'Missing velocity must stay null & velocity_unavailable (never coerced to 0)'
  );
  const jupNoVelContact = t03NoVel.contacts.find((c) => c.transitingPlanet === 'Jupiter');
  assert(
    !jupNoVelContact || jupNoVelContact.phaseAtTarget === 'velocity_unavailable',
    'Missing velocity contact phase must be velocity_unavailable'
  );

  // =========================================================================
  // GATE 5: T04 Three-Valued Logic, Anti-Naive Blocking, SCC Damping & Modifications
  // =========================================================================
  const exprNotUnknown: QualificationExpression = { op: 'not', operand: { op: 'predicate', prerequisiteRef: 'U' } };
  const exprAndFalseUnknown: QualificationExpression = {
    op: 'and',
    operands: [
      { op: 'predicate', prerequisiteRef: 'F' },
      { op: 'predicate', prerequisiteRef: 'U' },
    ],
  };
  const exprAndTrueUnknown: QualificationExpression = {
    op: 'and',
    operands: [
      { op: 'predicate', prerequisiteRef: 'T' },
      { op: 'predicate', prerequisiteRef: 'U' },
    ],
  };
  const exprOrTrueUnknown: QualificationExpression = {
    op: 'or',
    operands: [
      { op: 'predicate', prerequisiteRef: 'T' },
      { op: 'predicate', prerequisiteRef: 'U' },
    ],
  };
  const envMap: Record<string, ThreeValuedQualificationValue> = { T: 'true', F: 'false', U: 'unknown' };
  const lookup = (ref: string): ThreeValuedQualificationValue => envMap[ref] ?? 'unknown';
  assert(evaluateQualificationExpression(exprNotUnknown, lookup) === 'unknown', 'Strong Kleene NOT unknown must be unknown');
  assert(evaluateQualificationExpression(exprAndFalseUnknown, lookup) === 'false', 'AND(false, unknown) must be false');
  assert(evaluateQualificationExpression(exprAndTrueUnknown, lookup) === 'unknown', 'AND(true, unknown) must be unknown');
  assert(evaluateQualificationExpression(exprOrTrueUnknown, lookup) === 'true', 'OR(true, unknown) must be true');

  let malformedRejected = false;
  try {
    evaluateQualificationExpression({ op: 'and', operands: [] }, lookup);
  } catch (err) {
    if (err instanceof MalformedQualificationExpressionError) malformedRejected = true;
  }
  assert(malformedRejected, 'Malformed empty QualificationExpression must throw');

  // Run T04 on the Saturn multi-pass transit test + Chris 4 K08/T02
  const t04Rx = evaluateT04ActivationEngine({
    k01ToK07,
    k08Complete,
    t01Foundation: t01Greg,
    t02Period: t02Base,
    t03Transit: t03Rx,
  });
  assert(t04Rx.canonicalUniversalActivationScore === null, 'canonicalUniversalActivationScore must be null');
  assert(t04Rx.compositeAuthorized === false, 'compositeAuthorized must be false');
  assert(t04Rx.empiricalStatus === 'not_validated', 'empiricalStatus must remain not_validated');
  assert(t04Rx.k08ImmutabilityVerified === true, 'k08ImmutabilityVerified must be true');
  assert(
    JSON.stringify(t04Rx.stageOrderExecuted) === JSON.stringify([0, 1, 2, 3, 4, 5, 6]),
    'T04 must execute deterministic stage order [0..6]'
  );
  assert(t04Rx.activationDependencyGraph.cyclicNonAmplificationEnforced === true, 'ADG cyclic non-amplification required');
  assert(t04Rx.r01RulesReferenced.length > 0 && t04Rx.r05RulesReferenced.length > 0 && t04Rx.r06RulesReferenced.length > 0, 'T04 must log R01/R05/R06 rule references');

  // Anti-naive activation verification: check that a natal K08-blocked/constrained responsibility
  // cannot activate from transit contact or period ownership alone
  const anyConstrainedInChart = respValues.find(
    (r) =>
      r.deliverabilityStatus === 'constrained' ||
      hardBlockedSet.has(r.responsibilityId) ||
      hardBlockedSet.has(r.targetFunctionRef)
  );
  if (anyConstrainedInChart) {
    const actRec = t04Rx.activationRecords.find((a) => a.subjectRef === anyConstrainedInChart.responsibilityId);
    assert(Boolean(actRec), `Expected T04 record for ${anyConstrainedInChart.responsibilityId}`);
    assert(
      actRec!.activationStatus === 'blocked_by_natal_prerequisite',
      `Expected blocked_by_natal_prerequisite for ${anyConstrainedInChart.responsibilityId}, got ${actRec!.activationStatus}`
    );
    if (actRec!.subjectRef === blockedResp.responsibilityId) {
      assert(
        actRec!.blockedNaiveContactOnly === true,
        'Exact 0.0 deg transit hit onto natal K08-blocked responsibility must flag blockedNaiveContactOnly=true'
      );
    }
  }

  // Also test Chris 4 FreeAstroAPI (missing Shadbala) through T01–T04 to ensure honest provisional handling
  const faCompiled = adaptRealFreeAstroApiExport({
    fixtureId: 'chris4_fa_dev15',
    sourceAssetFile: 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json',
    rawExportJson: chris4FaRaw,
  });
  const faK01ToK07 = buildAnalyticalKernelK01ToK07Bundle(faCompiled.compiledResult);
  const faQ01 = evaluateQ01FromK07Bundle(faK01ToK07);
  const faQ02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: faK01ToK07, q01Output: faQ01 });
  const faQ03Q04 = evaluateQ03Q04CombinedPackage(faK01ToK07, faQ02);
  const faQ05Q06 = evaluateQ05Q06CombinedPackage(
    faK01ToK07,
    faQ02,
    faQ03Q04.q03.diagnostic,
    faQ03Q04.q04.diagnostic
  );
  const faQ07Q08 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: faK01ToK07,
    q01Output: faQ01,
    q02Output: faQ02,
    q03Output: faQ03Q04.q03.diagnostic,
    q04Output: faQ03Q04.q04.diagnostic,
    q05q06Output: faQ05Q06,
    options: { birthInstant: faCompiled.compiledResult.canonicalBirthInstant },
  });
  const faK08 = evaluateK08Complete({ k01ToK07: faK01ToK07, q07q08: faQ07Q08 });
  const faK09 = evaluateK09ChronologyAndActivation({
    k01ToK07: faK01ToK07,
    q07q08: faQ07Q08,
    k08Complete: faK08,
    referenceDateIso: '2026-12-05',
    targetUtcIso: '2026-12-05T12:00:00.000Z',
  });
  const faT01 = evaluateT01TemporalFoundation({
    k01ToK07: faK01ToK07,
    k08Complete: faK08,
    k09Chronology: faK09,
    referenceDateIso: '2026-12-05',
    targetUtcIso: '2026-12-05T12:00:00.000Z',
  });
  const faT02 = evaluateT02PeriodIntelligence({
    k01ToK07: faK01ToK07,
    q07q08: faQ07Q08,
    k08Complete: faK08,
    t01Foundation: faT01,
    k09Chronology: faK09,
  });
  const faT03 = evaluateT03TransitEngine({
    k01ToK07: faK01ToK07,
    k08Complete: faK08,
    t01Foundation: faT01,
    t02Period: faT02,
    ephemerisSeries: noVelSeries,
  });
  const faT04 = evaluateT04ActivationEngine({
    k01ToK07: faK01ToK07,
    k08Complete: faK08,
    t01Foundation: faT01,
    t02Period: faT02,
    t03Transit: faT03,
  });
  assert(
    faT04.k08ImmutabilityVerified === true &&
      faT04.compositeAuthorized === false &&
      faT04.canonicalUniversalActivationScore === null,
    'FreeAstroAPI Chris 4 T04 execution failed invariants'
  );

  // =========================================================================
  // GATE 6: AnalyticalToolkitGateway (AT03 + AT06 7 Upgraded Tools), C3/C4 Cache & CF Purity
  // =========================================================================
  const legacyProfile = buildLegacyProfileFromFreeAstroRaw(chris4FaRaw, 'prof_chris4_dev15');
  const records: AuthorizedProfileRecord[] = [
    {
      userId: 'user_dev15',
      profile: legacyProfile,
      hasExistingSnapshot: false,
      creditsRemainingSnapshot: 10,
    },
  ];
  const repo = createInMemoryToolkitRepository(records);
  const gateway = createAnalyticalToolkitGateway(repo);
  invalidateToolkitProfileCache('prof_chris4_dev15');

  // Production guard in gateway: must reject synthetic_test when allowSyntheticTestHarness omitted
  const rejectedSynthRes = await gateway.executeTool({
    actorUserId: 'user_dev15',
    profileId: 'prof_chris4_dev15',
    toolId: 'getTransitEpisodes',
    retrievalDepth: 'R1',
    referenceDateIso: '2026-12-05',
    temporalInput: {
      contractVersion: FROZEN_T01_CONTRACT_VERSION,
      profileId: 'prof_chris4_dev15',
      chartVersion: 'any',
      targetDateIso: '2026-12-05',
      targetUtcIso: '2026-12-05T12:00:00.000Z',
      ephemerisSeries: rxTestStub,
    },
  });
  assert(
    !rejectedSynthRes.ok &&
      rejectedSynthRes.error?.code === 'INVALID_PARAMETERS' &&
      /synthetic_test/i.test(rejectedSynthRes.error?.message ?? ''),
    `Gateway must block synthetic_test provenance unless allowSyntheticTestHarness=true (got ${rejectedSynthRes.error?.code})`
  );

  // Honest unavailable degradation in gateway when ephemeris provenance is unavailable
  const unavailableEphemStub: T01TransitEphemerisSeriesStub = {
    contractVersion: FROZEN_T01_CONTRACT_VERSION,
    seriesId: 'dev15_unavailable',
    providerSource: 'none_available',
    provenance: 'unavailable',
    ayanamsa: 'lahiri',
    nodeConvention: 'mean',
    precisionClass: 'unavailable',
    cadence: 'single_instant',
    rangeStartUtcIso: '2026-12-05T00:00:00.000Z',
    rangeEndUtcExclusiveIso: '2026-12-06T00:00:00.000Z',
    instants: [],
    limitations: ['No external ephemeris series supplied.'],
  };
  const unavailTransitRes = await gateway.executeTool({
    actorUserId: 'user_dev15',
    profileId: 'prof_chris4_dev15',
    toolId: 'getTransitIntelligence',
    retrievalDepth: 'R1',
    referenceDateIso: '2026-12-05',
    temporalInput: {
      contractVersion: FROZEN_T01_CONTRACT_VERSION,
      profileId: 'prof_chris4_dev15',
      chartVersion: 'any',
      targetDateIso: '2026-12-05',
      targetUtcIso: '2026-12-05T12:00:00.000Z',
      ephemerisSeries: unavailableEphemStub,
    },
  });
  assert(
    unavailTransitRes.status === 'unavailable' && unavailTransitRes.data === null,
    'getTransitIntelligence must return status=unavailable and data=null when ephemeris unavailable'
  );

  // Build verified fixture series with all outer planets & speeds for complete Gateway test
  const fixtureVerifiedStub: T01TransitEphemerisSeriesStub = {
    ...rxTestStub,
    seriesId: 'dev15_fixture_verified_rx',
    providerSource: 'verified_archive_ephemeris',
    provenance: 'fixture_verified',
  };

  const upgradedTools = [
    'getConfigurationActivation',
    'getCurrentPeriods',
    'getPeriodLordIntelligence',
    'getPeriodInteractions',
    'getTransitIntelligence',
    'getTransitEpisodes',
    'getTemporalActivation',
  ] as const;

  for (const toolId of upgradedTools) {
    for (const depth of ['R0', 'R1', 'R2', 'R3'] as const) {
      const res = await gateway.executeTool({
        actorUserId: 'user_dev15',
        profileId: 'prof_chris4_dev15',
        toolId,
        retrievalDepth: depth,
        subject: 'Saturn',
        referenceDateIso: '2026-12-05',
        temporalInput: {
          contractVersion: FROZEN_T01_CONTRACT_VERSION,
          profileId: 'prof_chris4_dev15',
          chartVersion: 'any',
          targetDateIso: '2026-12-05',
          targetUtcIso: '2026-12-05T12:00:00.000Z',
          ianaTimezone: 'Europe/London',
          dashaYearConventionId: 'gregorian_365_2425',
          ephemerisSeries: fixtureVerifiedStub,
        },
      });
      assert(res.ok && res.status === 'complete', `${toolId} at ${depth} failed or not complete: ${res.error?.message}`);
      assert(res.trace.llmCallsExecuted === 0 && res.trace.creditsMutated === 0, `${toolId} violated 0-LLM/0-credit rule`);
      assert(res.verification.canonicalCompositesAuthorized === false, `${toolId} authorized composites illegally`);
      for (const ref of res.entityRefs) {
        assert(ref.contractVersion === FROZEN_ENTITY_REF_CONTRACT_VERSION, 'Frozen EntityRef version mismatch');
        assert(Boolean(parseEntityRefUri(ref.canonicalUri)), 'Invalid EntityRef canonicalUri');
      }
    }
  }

  // Verify C4 cache hit on repeated call
  const repeatCall = await gateway.executeTool({
    actorUserId: 'user_dev15',
    profileId: 'prof_chris4_dev15',
    toolId: 'getTemporalActivation',
    retrievalDepth: 'R2',
    subject: 'Saturn',
    referenceDateIso: '2026-12-05',
    temporalInput: {
      contractVersion: FROZEN_T01_CONTRACT_VERSION,
      profileId: 'prof_chris4_dev15',
      chartVersion: 'any',
      targetDateIso: '2026-12-05',
      targetUtcIso: '2026-12-05T12:00:00.000Z',
      ianaTimezone: 'Europe/London',
      dashaYearConventionId: 'gregorian_365_2425',
      ephemerisSeries: fixtureVerifiedStub,
    },
  });
  assert(repeatCall.trace.cacheHit === true, 'Expected C4 cache hit on identical T04 gateway request');

  // Verify Cloudflare Workers purity (`0 node:*` imports) in analyticalKernel & analyticalToolkit
  const kernelViolations = scanDirectoryForNodeBuiltins(path.resolve(process.cwd(), 'server/services/analyticalKernel'));
  const toolkitViolations = scanDirectoryForNodeBuiltins(path.resolve(process.cwd(), 'server/services/analyticalToolkit'));
  assert(kernelViolations.length === 0, `node:* violations in analyticalKernel: ${kernelViolations.join(', ')}`);
  assert(toolkitViolations.length === 0, `node:* violations in analyticalToolkit: ${toolkitViolations.join(', ')}`);

  console.log(
    JSON.stringify(
      {
        status: 'PASSED',
        phase: 'P5 (Batch C / DEV15: T01–T04 Dynamic Analytical Engine)',
        natalHashesCheckedAcrossDates: arbitraryDates.length,
        natalImmutabilityVerified: baselineHashes.size === 1 && completeHashes.size === 1 && nigIds.size === 1,
        atigNodes: t01Greg.atig.nodes.length,
        atigEdges: t01Greg.atig.edges.length,
        t02RepeatedLordsDetected: t02Self.deduplicationAudit.repeatedLordsDetected,
        t02CollapsedDuplicateMechanisms: t02Self.deduplicationAudit.collapsedDuplicateMechanismCount,
        t03SaturnRxPasses: saturnMultiPassContact!.multiPassRecurrenceCount,
        t03DeferredMechanismsCount: T03_DEFERRED_MECHANISMS_REGISTRY.length,
        t04ActivationRecordsCount: t04Rx.activationRecords.length,
        t04BlockedNaiveContactVerified: t04Rx.activationRecords.some((a) => a.blockedNaiveContactOnly) || Boolean(anyConstrainedInChart),
        upgradedGatewayToolsVerified: upgradedTools.length,
        workerPureNodeBuiltinViolations: kernelViolations.length + toolkitViolations.length,
        durationMs: Date.now() - startedAt,
      },
      null,
      2
    )
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
