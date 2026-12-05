/**
 * Acceptance Verification Suite for Phase P6 (Batch D.1 / DEV16):
 * T05 Dynamic Domain & Persistent Phase Engine, T06 Multi-Method Convergence (M0–M5 & LOMO/LOCO),
 * T07 Event vs Action Windows (EPR/APR), Pursuit Calendar & Personalised Muhurta, and
 * full 14/14 AT06 Analytical Toolkit Gateway Activation.
 *
 * Pure offline verification against real Chris 4 AstroWay & FreeAstroAPI charts + controlled
 * fixture-verified / unavailable test ephemeris series.
 * ZERO paid API calls, ZERO LLM calls, ZERO database writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK01ToK07Bundle,
  evaluateK08Complete,
  evaluateK09ChronologyAndActivation,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  evaluateQ07Q08CombinedPackage,
  evaluateT01TemporalFoundation,
  evaluateT02PeriodIntelligence,
  evaluateT03TransitEngine,
  evaluateT04ActivationEngine,
  evaluateT05DynamicDomainsAndPhases,
  evaluateT06ConvergenceEngine,
  evaluateT07WindowsAndPursuit,
  K08_DOMAIN_IDS,
  normalizeTransitEphemerisSeriesStub,
  T05_PHASE_ARCHETYPES,
} from '../server/services/analyticalKernel';
import {
  ANALYTICAL_TOOLKIT_CAPABILITY_LIST,
  createAnalyticalToolkitGateway,
  createInMemoryToolkitRepository,
  invalidateToolkitProfileCache,
  type AuthorizedProfileRecord,
  type T01TransitEphemerisSeriesStub,
} from '../server/services/analyticalToolkit';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`DEV16 (P6 T05–T07) ACCEPTANCE ASSERTION FAILED: ${msg}`);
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
    name: 'Chris 4 (DEV16 Bridged Profile)',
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

  // 1. Worker Purity Check (`0 node:*` imports in analyticalKernel and analyticalToolkit)
  const kernelViolations = scanDirectoryForNodeBuiltins(
    path.resolve(process.cwd(), 'server/services/analyticalKernel')
  );
  const toolkitViolations = scanDirectoryForNodeBuiltins(
    path.resolve(process.cwd(), 'server/services/analyticalToolkit')
  );
  assert(kernelViolations.length === 0, `node:* imports found in kernel: ${kernelViolations.join(', ')}`);
  assert(toolkitViolations.length === 0, `node:* imports found in toolkit: ${toolkitViolations.join(', ')}`);

  // Load real Chris 4 AstroWay + FreeAstroAPI offline fixtures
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
  const baselineK08HashBefore = k08Complete.baselineChartHash;
  const k04ChartHashBefore = k01ToK07.k04Relational.nig.chartIdHash;
  const k04EdgesCountBefore = k01ToK07.k04Relational.nig.edges.length;

  const k09Chronology = evaluateK09ChronologyAndActivation({
    k01ToK07,
    q07q08,
    k08Complete,
    referenceDateIso: '2026-12-05',
    targetUtcIso: '2026-12-05T12:00:00.000Z',
  });

  // Build controlled multi-instant fixture_verified ephemeris spanning a retrograde station episode inside 2026-12..2027-02
  const verifiedMultiInstantStub: T01TransitEphemerisSeriesStub = {
    contractVersion: 't01_boundary.frozen.1.0',
    seriesId: 'dev16_fixture_verified_rx_and_hourly',
    providerSource: 'fixture_verified_archive_ephemeris',
    provenance: 'fixture_verified',
    ayanamsa: 'lahiri',
    nodeConvention: 'mean',
    precisionClass: 'provider_series_exact',
    cadence: 'arbitrary_series',
    rangeStartUtcIso: '2026-12-01T00:00:00.000Z',
    rangeEndUtcExclusiveIso: '2027-03-01T00:00:00.000Z',
    instants: [
      {
        instantUtcIso: '2026-12-05T10:00:00.000Z',
        bodies: {
          Sun: { longitudeDeg: 229.1, speedDegPerDay: 1.01, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
          Moon: { longitudeDeg: 142.3, speedDegPerDay: 13.2, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
          Jupiter: { longitudeDeg: 85.4, speedDegPerDay: 0.08, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
          Saturn: { longitudeDeg: 315.2, speedDegPerDay: 0.04, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
        },
      },
      {
        instantUtcIso: '2026-12-05T12:00:00.000Z',
        bodies: {
          Sun: { longitudeDeg: 229.18, speedDegPerDay: 1.01, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
          Moon: { longitudeDeg: 143.4, speedDegPerDay: 13.2, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
          Jupiter: { longitudeDeg: 85.41, speedDegPerDay: -0.02, isRetrograde: true, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
          Saturn: { longitudeDeg: 315.21, speedDegPerDay: 0.04, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
        },
      },
      {
        instantUtcIso: '2027-01-15T12:00:00.000Z',
        bodies: {
          Sun: { longitudeDeg: 270.9, speedDegPerDay: 1.01, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
          Moon: { longitudeDeg: 20.1, speedDegPerDay: 13.4, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
          Jupiter: { longitudeDeg: 83.2, speedDegPerDay: -0.09, isRetrograde: true, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
          Saturn: { longitudeDeg: 318.1, speedDegPerDay: 0.07, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
        },
      },
      {
        instantUtcIso: '2027-02-20T12:00:00.000Z',
        bodies: {
          Sun: { longitudeDeg: 307.2, speedDegPerDay: 1.0, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
          Moon: { longitudeDeg: 112.5, speedDegPerDay: 12.9, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
          Jupiter: { longitudeDeg: 82.9, speedDegPerDay: 0.03, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
          Saturn: { longitudeDeg: 321.4, speedDegPerDay: 0.09, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'provider_series_exact' },
        },
      },
    ],
    limitations: [],
  };

  const normVerified = normalizeTransitEphemerisSeriesStub(verifiedMultiInstantStub, {
    provenance: 'fixture_verified',
  });

  const t01 = evaluateT01TemporalFoundation({
    k01ToK07,
    k08Complete,
    k09Chronology,
    referenceDateIso: '2026-12-05',
    targetUtcIso: '2026-12-05T12:00:00.000Z',
    ephemerisSeries: normVerified,
  });
  const t02 = evaluateT02PeriodIntelligence({
    k01ToK07,
    q07q08,
    k08Complete,
    t01Foundation: t01,
    k09Chronology,
  });
  const t03 = evaluateT03TransitEngine({
    k01ToK07,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    ephemerisSeries: normVerified,
  });
  const t04 = evaluateT04ActivationEngine({
    k01ToK07,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
  });

  // 2. Test T05: 9 K08 Domains, Dual-Channel Separation, Persistent Phase Continuity Across Dasha & Intra-Dasha Splits
  const t05 = evaluateT05DynamicDomainsAndPhases({
    k01ToK07,
    q07q08,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    horizonStartUtcIso: '2025-01-01T00:00:00.000Z',
    horizonEndUtcExclusiveIso: '2031-01-01T00:00:00.000Z',
  });

  assert(t05.domainProfilesList.length === 9, `Expected 9 K08 domains in T05, got ${t05.domainProfilesList.length}`);
  const expectedK08Subfunctions = K08_DOMAIN_IDS.reduce(
    (s, d) => s + k08Complete.domainDeliverability[d].subfunctions.length,
    0
  );
  const totalSubfunctions = t05.domainProfilesList.reduce((s, d) => s + d.dynamicFunctionalRecords.length, 0);
  assert(
    totalSubfunctions === expectedK08Subfunctions && totalSubfunctions >= 34,
    `Expected exact K08 subfunction parity (${expectedK08Subfunctions}), got ${totalSubfunctions}`
  );
  assert(
    K08_DOMAIN_IDS.every((d) => {
      const p = t05.domainProfiles[d];
      return (
        p.competingInfluencesPreserved === true &&
        p.scalarNetScoreAuthorized === false &&
        p.canonicalUniversalDomainScore === null &&
        p.pdaProductCollapseAuthorized === false &&
        p.emphasisProfile.neutralDirectionalityConfirmed === true &&
        p.emphasisProfile.scalarEmphasisIndexAuthorized === false &&
        p.intensityProfile.favourabilityConflationBlocked === true &&
        p.momentumProfile.incompatibleCategorySubtractionBlocked === true
      );
    }),
    'T05 violated dual-channel / anti-PDA / anti-scalar invariants'
  );

  // Critical Phase Continuity Invariant: PH01–PH12 != raw Dasha
  assert(t05.phasesEqualRawDashaBoundaries === false, 'Phases must never equal raw Dasha cuts by default');
  assert(
    t05.spansAcrossDashaBoundariesCount >= 1,
    `Expected >= 1 emergent phase spanning across Dasha/AD boundaries, got ${t05.spansAcrossDashaBoundariesCount}`
  );
  assert(
    t05.splitsWithinSingleDashaCount >= 1,
    `Expected >= 1 single Dasha split by intra-Dasha Rx/dependency boundary, got ${t05.splitsWithinSingleDashaCount}`
  );
  assert(
    t05.emergentPhasesELPR.every((ph) => (T05_PHASE_ARCHETYPES as readonly string[]).includes(ph.archetype)),
    'Every emergent phase must use canonical PH01–PH12 archetype'
  );
  assert(
    t05.dynamicStructuralSignatureDTSS.snapshot.natalBaselineMutated === false &&
      t05.dynamicStructuralSignatureDTSS.phase.natalBaselineChartHash === baselineK08HashBefore,
    'DTSS must reference intact natal hash without mutation'
  );

  // 3. Test T06: Shared-Lineage Clock Redundancy Stress Test (LOMO/LOCO)
  const sharedLineageOnlyT06 = evaluateT06ConvergenceEngine({
    k01ToK07,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    t05Dynamic: t05,
    domainId: 'career',
    propositionRef: 'career_advancement',
    strictCustomWindowsOnly: true,
    customMethodWindows: [
      {
        methodId: 'vimshottari_md',
        propositionRef: 'career_advancement',
        polarity: 'supporting',
        startUtcIso: '2026-06-01T00:00:00.000Z',
        endUtcExclusiveIso: '2027-06-01T00:00:00.000Z',
        targetRefs: ['career_advancement'],
      },
      {
        methodId: 'vimshottari_ad',
        propositionRef: 'career_advancement',
        polarity: 'supporting',
        startUtcIso: '2026-09-01T00:00:00.000Z',
        endUtcExclusiveIso: '2027-03-01T00:00:00.000Z',
        targetRefs: ['career_advancement'],
      },
      {
        methodId: 'kp_cuspal_timing',
        propositionRef: 'career_advancement',
        polarity: 'supporting',
        startUtcIso: '2026-10-01T00:00:00.000Z',
        endUtcExclusiveIso: '2027-02-01T00:00:00.000Z',
        targetRefs: ['career_advancement'],
      },
    ],
  });

  assert(
    sharedLineageOnlyT06.multiClockDossierMCCD.rawSupportingMethodCount === 3,
    'Expected 3 raw supporting methods'
  );
  assert(
    sharedLineageOnlyT06.multiClockDossierMCCD.uniqueSupportingLineageCount === 1,
    `Shared-lineage clocks must collapse to 1 unique lineage, got ${sharedLineageOnlyT06.multiClockDossierMCCD.uniqueSupportingLineageCount}`
  );
  assert(
    sharedLineageOnlyT06.multiClockDossierMCCD.inflatedSharedLineageDetected === true,
    'Expected inflatedSharedLineageDetected=true'
  );
  assert(
    sharedLineageOnlyT06.multiClockDossierMCCD.independentConfirmationAchieved === false &&
      sharedLineageOnlyT06.multiClockDossierMCCD.verdict === 'single_lineage_dependent_convergence',
    'Correlated Vimshottari+KP methods must NOT claim independent multi-clock confirmation'
  );
  assert(
    sharedLineageOnlyT06.leaveOneClockOrClusterOutLOCO.length === 1 &&
      sharedLineageOnlyT06.leaveOneClockOrClusterOutLOCO[0].convergenceCollapsesOnRemoval === true &&
      sharedLineageOnlyT06.leaveOneClockOrClusterOutLOCO[0].survivingIndependentLineageCount === 0,
    'LOCO removing moon_nakshatra_vimshottari must expose zero surviving independent lineages'
  );

  // Now add truly independent astronomical transit clock -> multi-lineage independent convergence achieved!
  const multiLineageT06 = evaluateT06ConvergenceEngine({
    k01ToK07,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    t05Dynamic: t05,
    domainId: 'career',
    propositionRef: 'career_advancement',
    strictCustomWindowsOnly: true,
    customMethodWindows: [
      {
        methodId: 'vimshottari_ad',
        propositionRef: 'career_advancement',
        polarity: 'supporting',
        startUtcIso: '2026-09-01T00:00:00.000Z',
        endUtcExclusiveIso: '2027-03-01T00:00:00.000Z',
        targetRefs: ['career_advancement'],
      },
      {
        methodId: 'transit_slow_corridor',
        propositionRef: 'career_advancement',
        polarity: 'supporting',
        startUtcIso: '2026-11-01T00:00:00.000Z',
        endUtcExclusiveIso: '2027-01-15T00:00:00.000Z',
        targetRefs: ['career_advancement'],
      },
    ],
  });
  assert(
    multiLineageT06.multiClockDossierMCCD.independentConfirmationAchieved === true &&
      multiLineageT06.multiClockDossierMCCD.verdict === 'multi_lineage_independent_convergence',
    'Expected multi_lineage_independent_convergence with 2 independent lineages'
  );
  assert(
    multiLineageT06.multiClockDossierMCCD.supportingWCoreTimeInterval?.startUtcIso === '2026-11-01T00:00:00.000Z' &&
      multiLineageT06.multiClockDossierMCCD.supportingWCoreTimeInterval?.endUtcExclusiveIso === '2027-01-15T00:00:00.000Z',
    'Expected exact W_core intersection [2026-11-01, 2027-01-15)'
  );

  // 4. Test T06: Contradictory Clocks & Mandatory Exclusion Preservation (NO scalar averaging!)
  const contestedT06 = evaluateT06ConvergenceEngine({
    k01ToK07,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    t05Dynamic: t05,
    domainId: 'career',
    propositionRef: 'career_advancement',
    strictCustomWindowsOnly: true,
    customMethodWindows: [
      {
        methodId: 'vimshottari_md',
        propositionRef: 'career_advancement',
        polarity: 'supporting',
        startUtcIso: '2026-10-01T00:00:00.000Z',
        endUtcExclusiveIso: '2027-02-01T00:00:00.000Z',
      },
      {
        methodId: 'transit_slow_corridor',
        propositionRef: 'career_advancement',
        polarity: 'supporting',
        startUtcIso: '2026-10-15T00:00:00.000Z',
        endUtcExclusiveIso: '2027-01-15T00:00:00.000Z',
      },
      {
        methodId: 'parashari_d9_d10_qualifier',
        propositionRef: 'career_advancement',
        polarity: 'excluding',
        isMandatoryExclusion: true,
        startUtcIso: '2026-10-15T00:00:00.000Z',
        endUtcExclusiveIso: '2027-01-01T00:00:00.000Z',
        note: 'Hard D10 divisional prerequisite exclusion active.',
      },
    ],
  });
  assert(
    contestedT06.multiClockDossierMCCD.verdict === 'blocked_by_mandatory_exclusion' &&
      contestedT06.multiClockDossierMCCD.mandatoryExclusionPresent === true &&
      contestedT06.multiClockDossierMCCD.contradictionCount >= 2 &&
      contestedT06.divergences.some((d) => d.mandatoryExclusionBlocksConsensus && d.scalarAveragingBlocked),
    'Mandatory exclusion and contradictory clocks must be preserved cleanly without scalar averaging'
  );

  // 5. Test T07: Missing Mandatory Prerequisite MUST Block EPR CandidateTimingWindow + Union Fragmentation + Safety/Precision Hierarchy
  const blockedT07 = evaluateT07WindowsAndPursuit({
    k01ToK07,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    t05Dynamic: t05,
    t06Convergence: multiLineageT06,
    domainId: 'career',
    propositionRef: 'career_advancement',
    practicalConstraints: {
      safetyOrCriticalObligation: true,
      practicalReadiness: 'aligned_and_ready',
      participantLabels: ['Person A', 'Person B'],
    },
    customPathwaySpecs: [
      {
        pathwayId: 'primary_blocked',
        label: 'Primary Career Pathway (Missing Mandatory Gate)',
        isAlternativePathway: false,
        startUtcIso: '2026-11-01T00:00:00.000Z',
        endUtcExclusiveIso: '2027-03-01T00:00:00.000Z',
        mandatoryPrerequisites: [
          { prerequisiteRef: 'K08:D10_authority_gate', label: 'D10 authority', value: 'false' },
        ],
        reinforcingMechanismRefs: ['reinf_1', 'reinf_2', 'reinf_3'],
      },
      {
        pathwayId: 'alt_qualified_with_gap',
        label: 'Alternative Enterprise Pathway',
        isAlternativePathway: true,
        startUtcIso: '2026-11-01T00:00:00.000Z',
        endUtcExclusiveIso: '2027-03-01T00:00:00.000Z',
        mandatoryPrerequisites: [
          { prerequisiteRef: 'K08:mercury_enterprise_gate', label: 'Mercury enterprise gate', value: 'true' },
        ],
        exclusionIntervals: [
          {
            startUtcIso: '2026-12-15T00:00:00.000Z',
            endUtcExclusiveIso: '2027-01-10T00:00:00.000Z',
            reason: 'Mid-corridor exclusion gap',
          },
        ],
      },
    ],
  });

  assert(
    blockedT07.blockedPathways.length === 1 &&
      blockedT07.blockedPathways[0].pathwayId === 'primary_blocked' &&
      blockedT07.blockedPathways[0].eprWindowEmitted === false &&
      blockedT07.blockedPathways[0].reinforcingMechanismsBlockedFromOverriding.length === 3,
    'Primary pathway missing mandatory prerequisite MUST NOT emit an EPR window even with 3 reinforcing mechanisms'
  );
  assert(
    blockedT07.candidateWindows.length === 2 &&
      blockedT07.candidateWindows.every((w) => w.pathwayId === 'alt_qualified_with_gap'),
    `Alternative union pathway with exclusion gap must preserve 2 disjoint fragments, got ${blockedT07.candidateWindows.length}`
  );
  assert(
    blockedT07.windowComparisons.length === 1 &&
      blockedT07.canonicalEventProbability === null &&
      blockedT07.probabilityAuthorized === false &&
      blockedT07.empiricalStatus === 'not_validated',
    'T07 must run Pareto comparison with zero probability percentages'
  );
  assert(
    blockedT07.muhurtaAssessment.practicalSafetyOverrideApplied === true &&
      blockedT07.muhurtaAssessment.status === 'urgent_action_takes_precedence',
    'T07 safety/medical/legal obligation MUST strictly override delayed Muhurta optimization'
  );

  // Test T07 Muhurta WITH fine-resolution verified series (without safety override)
  const verifiedMuhurtaT07 = evaluateT07WindowsAndPursuit({
    k01ToK07,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    t05Dynamic: t05,
    t06Convergence: multiLineageT06,
    domainId: 'career',
    propositionRef: 'career_advancement',
    practicalConstraints: {
      earliestFeasibleDateIso: '2026-12-05',
      latestFeasibleDateIso: '2026-12-06',
      participantLabels: ['Partner 1', 'Partner 2'],
    },
  });
  assert(
    verifiedMuhurtaT07.muhurtaAssessment.status === 'qualified_slots_found' &&
      verifiedMuhurtaT07.muhurtaAssessment.fineResolutionEphemerisVerified === true &&
      verifiedMuhurtaT07.muhurtaAssessment.candidateSlots.length === 2 &&
      verifiedMuhurtaT07.muhurtaAssessment.candidateSlots[0].multiParticipantAssessments.length === 2,
    'Verified fine-resolution ephemeris within deadline must yield multi-participant 3-layer Muhurta slots'
  );

  // Test T07 Muhurta with unavailable ephemeris -> strict `unavailable` with 0 slots
  const unavailStub = normalizeTransitEphemerisSeriesStub({
    contractVersion: 't01_boundary.frozen.1.0',
    seriesId: 'unavail_ephem',
    providerSource: 'none',
    provenance: 'unavailable',
    ayanamsa: 'lahiri',
    nodeConvention: 'mean',
    precisionClass: 'unavailable',
    cadence: 'single_instant',
    rangeStartUtcIso: '2026-12-05T00:00:00.000Z',
    rangeEndUtcExclusiveIso: '2026-12-06T00:00:00.000Z',
    instants: [],
    limitations: ['Ephemeris absent'],
  });
  const t03Unavail = evaluateT03TransitEngine({
    k01ToK07,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    ephemerisSeries: unavailStub,
  });
  const t04Unavail = evaluateT04ActivationEngine({
    k01ToK07,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03Unavail,
  });
  const t05Unavail = evaluateT05DynamicDomainsAndPhases({
    k01ToK07,
    q07q08,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03Unavail,
    t04Activation: t04Unavail,
  });
  const t06Unavail = evaluateT06ConvergenceEngine({
    k01ToK07,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03Unavail,
    t04Activation: t04Unavail,
    t05Dynamic: t05Unavail,
  });
  const unavailMuhurtaT07 = evaluateT07WindowsAndPursuit({
    k01ToK07,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03Unavail,
    t04Activation: t04Unavail,
    t05Dynamic: t05Unavail,
    t06Convergence: t06Unavail,
  });
  assert(
    unavailMuhurtaT07.muhurtaAssessment.status === 'unavailable' &&
      unavailMuhurtaT07.muhurtaAssessment.candidateSlots.length === 0,
    'Unavailable ephemeris must strictly degrade Muhurta to status=unavailable with 0 fabricated slots'
  );

  // Confirm natal K08 / K04 immutability throughout T05–T07
  assert(
    k08Complete.baselineChartHash === baselineK08HashBefore &&
      k01ToK07.k04Relational.nig.chartIdHash === k04ChartHashBefore &&
      k01ToK07.k04Relational.nig.edges.length === k04EdgesCountBefore,
    'K08 baseline hash & K04 NIG chart hash/edges must remain strictly immutable'
  );

  // 6. Toolkit Gateway End-to-End Verification for ALL 14/14 AT06 Tools across R0–R3 + C4 caching
  const legacyProfile = buildLegacyProfileFromFreeAstroRaw(chris4FaRaw, 'prof_chris4_dev16');
  const records: AuthorizedProfileRecord[] = [
    {
      userId: 'user_dev16',
      profile: legacyProfile,
      hasExistingSnapshot: false,
      creditsRemainingSnapshot: 50,
    },
  ];
  const repo = createInMemoryToolkitRepository(records);
  const gateway = createAnalyticalToolkitGateway(repo);
  invalidateToolkitProfileCache('prof_chris4_dev16');

  const invStats = gateway.getInventoryStats();
  assert(invStats.countsByStatus.implemented >= 78, `Expected >= 78 implemented tools, got ${invStats.countsByStatus.implemented}`);
  assert(invStats.countsByStatus.partial === 0, `Expected 0 partial tools, got ${invStats.countsByStatus.partial}`);
  assert(invStats.countsByStatus.unavailable <= 4, `Expected <= 4 unavailable tools, got ${invStats.countsByStatus.unavailable}`);

  const at06Tools = ANALYTICAL_TOOLKIT_CAPABILITY_LIST.filter((s) => s.family === 'AT06');
  assert(at06Tools.length === 14 && at06Tools.every((t) => t.status === 'implemented'), 'All 14/14 AT06 tools must be implemented in P6');

  // Verify progressive depth R0 <= R1 <= R2 <= R3 for newly implemented AT06 P6 tools
  const p6NewTools = [
    'getDynamicDomainProfile',
    'getLifePhases',
    'getTimingConvergence',
    'findCandidateWindows',
    'compareTimingWindows',
    'getPursuitAlignment',
    'findPersonalisedMuhurta',
    'getTemporalRobustness',
  ] as const;

  for (const toolId of p6NewTools) {
    const sizes: number[] = [];
    for (const depth of ['R0', 'R1', 'R2', 'R3'] as const) {
      const res = await gateway.executeTool({
        actorUserId: 'user_dev16',
        profileId: 'prof_chris4_dev16',
        toolId,
        domainId: 'career',
        retrievalDepth: depth,
        referenceDateIso: '2026-12-05',
        temporalInput: {
          ephemerisSeries: verifiedMultiInstantStub,
        },
      });
      assert(res.ok && res.status === 'complete', `${toolId} at ${depth} with verified ephemeris failed: ${res.error?.message}`);
      assert(res.trace.llmCallsExecuted === 0 && res.trace.creditsMutated === 0, `${toolId} violated 0-LLM / 0-credit invariant`);
      assert(res.verification.canonicalCompositesAuthorized === false, `${toolId} authorized composite illegally`);
      sizes.push(JSON.stringify(res.data).length);
    }
    assert(
      sizes[0] <= sizes[1] && sizes[1] <= sizes[2] && sizes[2] <= sizes[3],
      `${toolId} violated progressive depth sizing R0 <= R1 <= R2 <= R3: ${sizes.join(' <= ')}`
    );
  }

  // Verify C4 cache hit on repeated call
  const repeatCall = await gateway.executeTool({
    actorUserId: 'user_dev16',
    profileId: 'prof_chris4_dev16',
    toolId: 'getTimingConvergence',
    domainId: 'career',
    retrievalDepth: 'R1',
    referenceDateIso: '2026-12-05',
    temporalInput: {
      ephemerisSeries: verifiedMultiInstantStub,
    },
  });
  assert(repeatCall.trace.cacheHit === true && repeatCall.trace.cacheTier === 'c4_memory_hit', 'Expected C4 cache hit on repeated AT06 call');

  // Verify default local fallback degrades findPersonalisedMuhurta honestly to partial (input_limited)
  const fallbackMuhurta = await gateway.executeTool({
    actorUserId: 'user_dev16',
    profileId: 'prof_chris4_dev16',
    toolId: 'findPersonalisedMuhurta',
    domainId: 'career',
    retrievalDepth: 'R1',
    referenceDateIso: '2026-12-05',
  });
  assert(
    fallbackMuhurta.ok &&
      fallbackMuhurta.status === 'partial' &&
      fallbackMuhurta.data?.inputLimited === true &&
      fallbackMuhurta.data?.candidateSlotsCount === 0,
    'findPersonalisedMuhurta without verified hourly ephemeris must degrade to partial / input_limited with 0 fabricated slots'
  );

  // Verify unavailable ephemeris cleanly degrades findPersonalisedMuhurta to unavailable
  const unavailMuhurtaRes = await gateway.executeTool({
    actorUserId: 'user_dev16',
    profileId: 'prof_chris4_dev16',
    toolId: 'findPersonalisedMuhurta',
    domainId: 'career',
    retrievalDepth: 'R1',
    referenceDateIso: '2026-12-05',
    temporalInput: {
      ephemerisSeries: {
        contractVersion: 't01_boundary.frozen.1.0',
        seriesId: 'unavail_gateway',
        providerSource: 'none',
        provenance: 'unavailable',
        ayanamsa: 'lahiri',
        nodeConvention: 'mean',
        precisionClass: 'unavailable',
        cadence: 'single_instant',
        rangeStartUtcIso: '2026-12-05T00:00:00.000Z',
        rangeEndUtcExclusiveIso: '2026-12-06T00:00:00.000Z',
        instants: [],
        limitations: ['Unavailable ephemeris'],
      },
    },
  });
  assert(
    !unavailMuhurtaRes.ok && unavailMuhurtaRes.status === 'unavailable' && unavailMuhurtaRes.data === null,
    'findPersonalisedMuhurta with unavailable ephemeris must return status=unavailable and data=null'
  );

  console.log(
    JSON.stringify(
      {
        status: 'PASSED',
        phase: 'P6 (DEV16: T05 Dynamic Domains & Phases + T06 Convergence + T07 Windows & Pursuit + 14/14 AT06)',
        domainsProjected: t05.domainProfilesList.length,
        subfunctionsProjected: totalSubfunctions,
        emergentPhasesCount: t05.emergentPhasesELPR.length,
        spansAcrossDashaBoundariesCount: t05.spansAcrossDashaBoundariesCount,
        splitsWithinSingleDashaCount: t05.splitsWithinSingleDashaCount,
        sharedLineageCollapseVerified: sharedLineageOnlyT06.multiClockDossierMCCD.verdict,
        contestedExclusionVerified: contestedT06.multiClockDossierMCCD.verdict,
        blockedEprPathwaysCount: blockedT07.blockedPathways.length,
        verifiedMuhurtaSlotsCount: verifiedMuhurtaT07.muhurtaAssessment.candidateSlots.length,
        at06ImplementedTools: at06Tools.length,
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
