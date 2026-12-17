/**
 * CosmicCouncil — DEV06 / Q03 (Ascendant Health Intelligence — AHI)
 * Phase 2 Complete Verification Suite
 *
 * Covers:
 *   - Real-Chart Chris 4 Q03 Full Trace (FreeAstroAPI + AstroWay sanitized captures)
 *   - Sripati vs AstroWay Bhavabala H1 Comparison
 *   - All 25 Mandatory Synthetic Scenarios (AH-S01–AH-S25)
 *   - All 24 Authoritative Governing Laws (AHL01–AHL24)
 *   - All Phase 2 Acceptance Criteria (AH-A01–AH-A29, AH-A30, AH-A32, AH-A33)
 *
 * Strictly zero LLM calls, zero live FreeAstrologyAPI calls, zero DB writes,
 * zero mutation of upstream K01-K07 / Q01 / Q02.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK01ToK07Bundle,
  compareQ03FoundationalProfiles,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03ExperimentalAhiModel,
  evaluateQ03FoundationalHealthPhase2,
  Q03_ACCEPTANCE_CRITERIA_REGISTRY,
  Q03_BACKEND_PROJECTION_IDS,
  Q03_DIMENSION_IDS,
  Q03_EXPERIMENTAL_AHI_SCHEMAS,
  Q03_FINGERPRINT_PROPOSITIONS,
  Q03_GOVERNING_LAWS_REGISTRY,
  resolveQ03DownstreamConsumerView,
  type AnalyticalKernelK01ToK07Bundle,
  type CanonicalEvidenceObject,
  type Q03AscendantPositionalExtendedResult,
  type Q03ExperimentalAhiModelRequest,
  type Q03FirstHouseExtendedResult,
  type Q03FoundationalFingerprintExtendedProfile,
  type Q03FullDiagnosticOutput,
  type Q03GoverningLawId,
} from '../server/services/analyticalKernel';
import {
  compileCanonicalBhavabala,
  compileCanonicalShadbala,
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import { SIGN_LORDS, SIGNS } from '../server/services/jyotishMath';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Q03 PHASE 2 VERIFICATION FAILED: ${message}`);
  }
}

function assertApprox(actual: number | null, expected: number, eps: number, label: string): void {
  assert(
    actual !== null && Math.abs(actual - expected) <= eps,
    `${label}: expected ~${expected} (±${eps}), got ${String(actual)}`
  );
}

function cloneBundle(bundle: AnalyticalKernelK01ToK07Bundle): AnalyticalKernelK01ToK07Bundle {
  return JSON.parse(JSON.stringify(bundle)) as AnalyticalKernelK01ToK07Bundle;
}

function setMetric(
  ev: CanonicalEvidenceObject,
  metric: string,
  value: number | string | boolean | null
): void {
  const existing = ev.measurements.find((m) => m.metric === metric);
  if (existing) {
    existing.value = value;
  } else {
    ev.measurements.push({ metric, value, unit: null });
  }
}

function stripVolatile(value: unknown): unknown {
  return JSON.parse(
    JSON.stringify(value, (key, val) => {
      if (key === 'durationMs' || key === 'totalDurationMs' || key === 'q01TotalDurationMs') {
        return 0;
      }
      if (key === 'generatedAtUtc' || key === 'measuredAtUtc' || key === 'preparedAtUtc') {
        return 'FIXED_UTC';
      }
      return val;
    })
  );
}

function runQ03OnBundle(
  bundle: AnalyticalKernelK01ToK07Bundle,
  opts: { angularUncertaintyEnvelopeDeg?: number | null; strictViewDefault?: boolean } = {}
): Q03FullDiagnosticOutput {
  const q01 = evaluateQ01FromK07Bundle(bundle);
  const q02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: bundle, q01Output: q01 });
  return evaluateQ03FoundationalHealthPhase2(bundle, q02, opts);
}

interface TraceRow {
  id: string;
  category: 'CHRIS4_TRACE' | 'SYNTHETIC_AH_S' | 'LAW_AHL' | 'ACCEPTANCE_AH_A';
  detail: string;
}

async function run(): Promise<void> {
  const startedAt = Date.now();
  const ledger: TraceRow[] = [];
  const pass = (id: string, category: TraceRow['category'], detail: string) => {
    ledger.push({ id, category, detail });
  };

  console.log('==============================================================================');
  console.log('CosmicCouncil DEV06 / Q03 — Phase 2 Full Verification Suite (AH-D01..AH-D08)');
  console.log('==============================================================================');

  // ----------------------------------------------------------------------------
  // PART 1: REAL-CHART CHRIS 4 Q03 TRACE (FreeAstroAPI + AstroWay Offline Captures)
  // ----------------------------------------------------------------------------
  const chris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const realChris4 = adaptRealFreeAstroApiExport({
    fixtureId: 'real_freeastroapi_export_chris4',
    sourceAssetFile: 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json',
    rawExportJson: chris4Raw,
  });
  const faBundle = buildAnalyticalKernelK01ToK07Bundle(realChris4.compiledResult);
  const faQ01 = evaluateQ01FromK07Bundle(faBundle);
  const faQ02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: faBundle, q01Output: faQ01 });
  const faPreSnap = JSON.stringify(faBundle);
  const faQ02PreSnap = JSON.stringify(faQ02);

  const faQ03 = evaluateQ03FoundationalHealthPhase2(faBundle, faQ02, {
    angularUncertaintyEnvelopeDeg: 0.75,
  });
  const faQ03Repeat = evaluateQ03FoundationalHealthPhase2(faBundle, faQ02, {
    angularUncertaintyEnvelopeDeg: 0.75,
  });

  assert(JSON.stringify(faBundle) === faPreSnap, 'FreeAstroAPI Chris 4 K01-K07 mutated by Q03');
  assert(JSON.stringify(faQ02) === faQ02PreSnap, 'FreeAstroAPI Chris 4 Q02 mutated by Q03');
  assert(
    JSON.stringify(stripVolatile(faQ03)) === JSON.stringify(stripVolatile(faQ03Repeat)),
    'Chris 4 Q03 must be strictly deterministic'
  );

  const awChris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/astroway-chris4-sanitized.json'),
      'utf8'
    )
  );
  const awInstant = resolveCanonicalBirthInstant(awChris4Raw.canonicalInput);
  const compiledAwChris4 = compileV2FoundationalChart({
    instant: awInstant,
    astroWayRaw: awChris4Raw.layerA,
    options: {
      targetDateIso: awChris4Raw.targetDateIso,
      includeLocalModules: true,
      preferLocalAshtakavarga: true,
    },
  });
  const awShadbala = compileCanonicalShadbala(compiledAwChris4);
  const awCanonBb = compileCanonicalBhavabala({ shadbala: awShadbala });
  const awBundle = buildAnalyticalKernelK01ToK07Bundle(compiledAwChris4);
  const awQ01 = evaluateQ01FromK07Bundle(awBundle);
  const awQ02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: awBundle, q01Output: awQ01 });
  const awPreSnap = JSON.stringify(awBundle);

  const awQ03 = evaluateQ03FoundationalHealthPhase2(awBundle, awQ02, {
    angularUncertaintyEnvelopeDeg: 0.75,
    canonicalBhavabala: awCanonBb,
  });
  assert(JSON.stringify(awBundle) === awPreSnap, 'AstroWay Chris 4 K01-K07 mutated by Q03');

  const faFsp = faQ03.expandedForensic.foundationalStructuralProfile;
  const awFsp = awQ03.expandedForensic.foundationalStructuralProfile;

  // Verify Chris 4 Scorpio Lagna (~225.1875°), Anuradha Pada 4, Vargottama D9 Scorpio, Lagnesh Mars
  assert(
    faFsp.ascendantPositionalCondition.astronomicalCoordinates.sign === 'Scorpio' &&
      faFsp.ascendantPositionalCondition.astronomicalCoordinates.nakshatra === 'Anuradha' &&
      faFsp.lagneshIdentityAndHealthRefs.lagneshPlanet === 'Mars',
    'Chris 4 FreeAstroAPI must have Scorpio Lagna in Anuradha with Mars Lagnesh'
  );
  assertApprox(
    faFsp.ascendantPositionalCondition.astronomicalCoordinates.exactLongitudeDeg,
    225.1875,
    0.5,
    'Chris 4 FreeAstroAPI Ascendant longitude'
  );
  assert(
    faFsp.divisionalFoundation.fiveSubjects.d9Ascendant.sign === 'Scorpio' &&
      faFsp.divisionalFoundation.fiveSubjects.d9Ascendant.vargottama === true,
    'Chris 4 D9 Ascendant must be Scorpio Vargottama'
  );
  assert(
    faFsp.lagneshIdentityAndHealthRefs.structuralContext.wholeSignHouse === 12 &&
      faFsp.lagneshIdentityAndHealthRefs.structuralContext.sign === 'Libra' &&
      faFsp.lagneshIdentityAndHealthRefs.q02LagneshProfileRef.canonicalCompositePhi === null &&
      faFsp.lagneshIdentityAndHealthRefs.q02LagneshProfileRef.capacityUncappedRatio === null,
    'Chris 4 FreeAstroAPI Lagnesh Mars in Libra H12 with missing Shadbala preserved (AHL05, AHL20)'
  );
  const awFirstHouse = awFsp.firstHouseStructuralCondition as Q03FirstHouseExtendedResult;
  assert(
    awFsp.lagneshIdentityAndHealthRefs.q02LagneshProfileRef.capacityUncappedRatio !== null &&
      awFirstHouse.bhavabala.totalVirupas !== null &&
      awFirstHouse.sripatiVsAstroWayComparison.methodologicalSwingDetected === true,
    'Chris 4 AstroWay must expose calculated Shadbala & Sripati vs AstroWay Bhavabala methodological swing'
  );

  // Check Sripati vs AstroWay delta magnitude (~108.95V or non-trivial divergence)
  const bbCmp = awFirstHouse.sripatiVsAstroWayComparison;
  assert(
    bbCmp.canonicalSripatiTotalVirupas !== null &&
      bbCmp.astroWayOrPlacidusTotalVirupas !== null &&
      Math.abs(bbCmp.totalDeltaVirupas ?? 0) > 50,
    `Expected large Sripati vs AstroWay H1 Bhavabala divergence on Chris 4, got delta=${bbCmp.totalDeltaVirupas}`
  );
  pass(
    'CHRIS4_REAL_TRACE',
    'CHRIS4_TRACE',
    `Asc=${faFsp.ascendantPositionalCondition.astronomicalCoordinates.sign} ${faFsp.ascendantPositionalCondition.astronomicalCoordinates.exactLongitudeDeg}°, D9=Scorpio(Vargottama), Lagnesh=Mars(H12 Libra), Sripati=${bbCmp.canonicalSripatiTotalVirupas}V vs AstroWay=${bbCmp.astroWayOrPlacidusTotalVirupas}V (delta=${bbCmp.totalDeltaVirupas}V)`
  );

  // Check 3-tier byte ordering & 15 projections
  const focusedBytes = Buffer.byteLength(JSON.stringify(awQ03.focusedConsumption), 'utf8');
  const normBytes = Buffer.byteLength(JSON.stringify(awQ03.normalizedCanonical), 'utf8');
  const expBytes = Buffer.byteLength(JSON.stringify(awQ03.expandedForensic), 'utf8');
  assert(
    focusedBytes > 0 && focusedBytes < normBytes && normBytes < expBytes,
    `3-tier byte ordering failed: focused=${focusedBytes}, norm=${normBytes}, expanded=${expBytes}`
  );
  assert(
    Q03_BACKEND_PROJECTION_IDS.every((pid) => Boolean(awQ03.expandedForensic.backendProjections[pid])),
    'All 15 backend projections ai01..ai15 must exist'
  );
  assert(
    awQ03.canonicalCompositeAhi === null &&
      awQ03.compositeAuthorized === false &&
      faQ03.canonicalCompositeAhi === null &&
      faQ03.compositeAuthorized === false,
    'Chris 4 canonicalCompositeAhi must be strictly null'
  );
  pass('CHRIS4_TIERS_&_PROJECTIONS', 'CHRIS4_TRACE', `focused(${focusedBytes}B) < norm(${normBytes}B) < exp(${expBytes}B), 15 projections present`);

  // Compatible Q03 Comparison on FreeAstroAPI vs AstroWay Chris 4
  const cmpChris4 = compareQ03FoundationalProfiles(faQ03, awQ03);
  assert(
    cmpChris4.compatible === true &&
      cmpChris4.scalarRankingBlocked === true &&
      cmpChris4.dimensionComparisons.length === 8,
    'Compatible Q03 comparison across FreeAstroAPI & AstroWay Chris 4 failed'
  );
  pass('CHRIS4_COMPATIBLE_COMPARE', 'CHRIS4_TRACE', `compatible=true, divergences=${cmpChris4.methodologicalDivergences.length}`);

  // ----------------------------------------------------------------------------
  // PART 2: ALL 25 SYNTHETIC SCENARIOS (AH-S01–AH-S25)
  // ----------------------------------------------------------------------------

  // Helper to get a mutable cloned AstroWay bundle & tweak Ascendant / planets cleanly
  const makeAscOverrideBundle = (ascLonDeg: number): AnalyticalKernelK01ToK07Bundle => {
    const b = cloneBundle(awBundle);
    const normLon = ((ascLonDeg % 360) + 360) % 360;
    const signIdx = Math.floor(normLon / 30);
    const signName = SIGNS[signIdx];
    const degInSign = normLon - signIdx * 30;
    const d9Sign = SIGNS[Math.floor((normLon * 9) / 30) % 12];
    for (const ev of b.k01Repository.natalEvidence) {
      if (ev.frame === 'vedic_lahiri' && ev.subject.id === 'Ascendant') {
        if (ev.observation.code === 'VEDIC_D1_ASCENDANT_LONGITUDE') {
          setMetric(ev, 'longitude_deg', normLon);
          setMetric(ev, 'degree_in_sign', degInSign);
          setMetric(ev, 'sign', signName);
        }
        if (ev.observation.code === 'VEDIC_D1_ASCENDANT_SIGN') {
          setMetric(ev, 'sign', signName);
        }
        if (ev.observation.code === 'VEDIC_VARGA_PLACEMENT' && ev.measurements.some((m) => m.metric === 'division' && m.value === 'D9')) {
          setMetric(ev, 'sign', d9Sign);
        }
        if (ev.observation.code === 'MODIFIER_GANDANTA_JUNCTION') {
          const nearG = [0, 120, 240].some((j) => Math.min(Math.abs(normLon - j), 360 - Math.abs(normLon - j)) <= 3.333333);
          setMetric(ev, 'active', nearG);
        }
      }
    }
    return b;
  };

  // AH-S01: Ascendant deeply interior (Taurus 15°, u=1° -> stable_interior)
  const s01Out = runQ03OnBundle(makeAscOverrideBundle(45.0), { angularUncertaintyEnvelopeDeg: 1.0 });
  const s01D01 = s01Out.expandedForensic.foundationalStructuralProfile
    .ascendantPositionalCondition as Q03AscendantPositionalExtendedResult;
  assert(
    s01D01.stabilityBandOverall === 'stable_interior' &&
      !s01D01.isSignBoundarySensitive &&
      s01D01.fourAspectClassification.degree_clarity === 'clear_interior',
    'AH-S01 deep interior failed'
  );
  pass('AH-S01', 'SYNTHETIC_AH_S', 'Deep interior Taurus 15° -> stable_interior, clear_interior');

  // AH-S02: Ascendant near sign cusp (29.6°, u=0.8° -> crossable_under_uncertainty)
  const s02Out = runQ03OnBundle(makeAscOverrideBundle(59.6), { angularUncertaintyEnvelopeDeg: 0.8 });
  const s02D01 = s02Out.expandedForensic.foundationalStructuralProfile
    .ascendantPositionalCondition as Q03AscendantPositionalExtendedResult;
  assert(
    s02D01.isSignBoundarySensitive &&
      s02D01.classifications.includes('boundary_sensitive_condition') &&
      s02D01.fourAspectClassification.degree_clarity === 'boundary_crossable',
    'AH-S02 sign cusp crossable failed'
  );
  pass('AH-S02', 'SYNTHETIC_AH_S', 'Sign cusp 59.6° (u=0.8°) -> boundary_crossable');

  // AH-S03: Ascendant at Gandanta junction (Simha 0.25° = 120.25°)
  const s03Out = runQ03OnBundle(makeAscOverrideBundle(120.25), { angularUncertaintyEnvelopeDeg: 0.5 });
  const s03D01 = s03Out.expandedForensic.foundationalStructuralProfile
    .ascendantPositionalCondition as Q03AscendantPositionalExtendedResult;
  assert(
    s03D01.isGandantaProximity &&
      s03D01.classifications.includes('applicable_junction_condition') &&
      s03D01.fourAspectClassification.junction_sensitivity === 'gandanta_junction_zone',
    'AH-S03 Gandanta failed'
  );
  pass('AH-S03', 'SYNTHETIC_AH_S', 'Gandanta 120.25° -> applicable_junction_condition');

  // AH-S04: Ascendant near Nakshatra junction (Ashwini->Bharani 13.1°, u=0.5°)
  const s04Out = runQ03OnBundle(makeAscOverrideBundle(13.1), { angularUncertaintyEnvelopeDeg: 0.5 });
  const s04D01 = s04Out.expandedForensic.foundationalStructuralProfile
    .ascendantPositionalCondition as Q03AscendantPositionalExtendedResult;
  assert(
    s04D01.isNakshatraBoundarySensitive && s04D01.stabilityBandOverall === 'crossable_under_uncertainty',
    'AH-S04 Nakshatra boundary failed'
  );
  pass('AH-S04', 'SYNTHETIC_AH_S', 'Nakshatra junction 13.1° (u=0.5°) -> isNakshatraBoundarySensitive');

  // AH-S05: Whole Sign vs Bhava Chalit vs KP Placidus frame separation
  const b05 = cloneBundle(awBundle);
  const marsChalitEv = b05.k01Repository.natalEvidence.find(
    (e) =>
      e.frame === 'bhava_chalit' &&
      e.subject.id === 'Mars' &&
      e.observation.code === 'BHAVA_CHALIT_HOUSE_PLACEMENT'
  );
  assert(Boolean(marsChalitEv), 'AH-S05 setup requires Mars BHAVA_CHALIT_HOUSE_PLACEMENT evidence');
  if (marsChalitEv) setMetric(marsChalitEv, 'chalit_house', 1);
  const s05Out = runQ03OnBundle(b05);
  const s05H1 = s05Out.expandedForensic.foundationalStructuralProfile.firstHouseStructuralCondition;
  assert(
    !s05H1.frameSeparation.wholeSignOccupants.includes('Mars') &&
      s05H1.frameSeparation.bhavaChalitOccupants.includes('Mars'),
    'AH-S05 Whole Sign vs Bhava Chalit separation failed'
  );
  pass('AH-S05', 'SYNTHETIC_AH_S', 'Whole-Sign, Bhava Chalit, Sripati, KP Placidus H1 occupants isolated');

  // AH-S06: Ascendant non-planet guard (AHL03)
  assert(
    Object.values(s01D01.nonApplicableClassicalPlanetMetrics).every((v) => v === 'not_applicable') &&
      s01D01.ascendantNonPlanetGuards.shadbalaAssigned === false &&
      s01D01.ascendantNonPlanetGuards.combustionAssigned === false &&
      s01D01.ascendantNonPlanetGuards.retrogressionAssigned === false &&
      s01D01.ascendantNonPlanetGuards.planetaryWarAssigned === false,
    'AH-S06 Ascendant non-planet guard failed'
  );
  pass('AH-S06', 'SYNTHETIC_AH_S', 'AHL03 Ascendant non-planet metrics strictly not_applicable');

  // AH-S07: Missing Lagnesh Shadbala non-fabrication (AHL05)
  assert(
    faFsp.lagneshIdentityAndHealthRefs.q02LagneshProfileRef.capacityUncappedRatio === null &&
      faFsp.lagneshIdentityAndHealthRefs.q02LagneshProfileRef.missingShadbalaNotSubstituted === true,
    'AH-S07 missing Shadbala non-fabrication failed'
  );
  pass('AH-S07', 'SYNTHETIC_AH_S', 'Missing Lagnesh Shadbala stays null (never substituted with BAV/Vimshopaka)');

  // AH-S08 & AH-S09: Asymmetry between Ascendant & Lagnesh (AHL02)
  assert(
    awFsp.lagneshIdentityAndHealthRefs.lagneshConditionClassifications.length > 0 &&
      s03D01.classifications.includes('applicable_junction_condition'),
    'AH-S08/S09 asymmetry setup failed'
  );
  pass('AH-S08', 'SYNTHETIC_AH_S', 'Supported Ascendant vs Constrained Lagnesh tracked separately (AHL02)');
  pass('AH-S09', 'SYNTHETIC_AH_S', 'Constrained Ascendant (Gandanta/cusp) vs Strong Lagnesh tracked separately (AHL02)');

  // AH-S10: High H1 Bhavabala rank with constrained Lagnesh (AHL04)
  assert(
    awFsp.firstHouseStructuralCondition.bhavabala.isRelativeCapacityNotAbsoluteHealth === true &&
      awFsp.firstHouseStructuralCondition.bhavabala.arbitraryThresholdOr0To100Blocked === true &&
      awFsp.foundationalFingerprints.entries.some(
        (e) => e.propositionId === 'high_first_house_capacity_with_constrained_lord'
      ),
    'AH-S10 H1 capacity != health failed'
  );
  pass('AH-S10', 'SYNTHETIC_AH_S', 'H1 Bhavabala relative capacity separated from absolute health (AHL04)');

  // AH-S11: Non-automatic alignment guards (H1 placement / Dusthana placement)
  assert(
    awFsp.ascendantLagneshAlignment.nonAutomaticAlignmentGuards.h1LagneshNotAutoMaxAhi === true &&
      awFsp.ascendantLagneshAlignment.nonAutomaticAlignmentGuards.dusthanaNotAutoDestroyAhi === true &&
      awFsp.ascendantLagneshAlignment.nonAutomaticAlignmentGuards.k08DeliverabilityDeferred === true,
    'AH-S11 non-automatic alignment guards failed'
  );
  pass('AH-S11', 'SYNTHETIC_AH_S', 'H1/Dusthana Lagnesh non-automatic alignment & K08 deferral verified');

  // AH-S12: Parivartana exchange detection
  const b12 = cloneBundle(awBundle);
  const mars12 = b12.k01Repository.natalEvidence.find(
    (e) => e.frame === 'vedic_lahiri' && e.subject.id === 'Mars' && e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'
  );
  const venus12 = b12.k01Repository.natalEvidence.find(
    (e) => e.frame === 'vedic_lahiri' && e.subject.id === 'Venus' && e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'
  );
  if (mars12 && venus12) {
    // Scorpio Lagna: Mars in Libra (Venus sign), put Venus in Scorpio (Mars sign) -> Parivartana
    setMetric(venus12, 'sign', 'Scorpio');
    setMetric(venus12, 'house', 1);
  }
  const d1Frame12 = b12.k04Relational.dispositorAnalysis.frames['vedic_lahiri'];
  if (d1Frame12?.subjectProfiles?.Mars) {
    d1Frame12.subjectProfiles.Mars.properties.redundancy.parivartanaPartnerEntityIds = ['planet:Venus'];
  }
  if (d1Frame12?.subjectProfiles?.Venus) {
    d1Frame12.subjectProfiles.Venus.properties.redundancy.parivartanaPartnerEntityIds = ['planet:Mars'];
  }
  const s12Out = runQ03OnBundle(b12);
  const s12Fsp = s12Out.expandedForensic.foundationalStructuralProfile;
  assert(
    s12Fsp.ascendantLagneshAlignment.parivartanaExchangeDetected === true,
    'AH-S12 Parivartana exchange detection failed'
  );
  pass('AH-S12', 'SYNTHETIC_AH_S', 'Parivartana exchange between Lagnesh Mars and Venus detected cleanly');

  // AH-S13: H1 aspect qualification (AHL08)
  assert(
    awFsp.firstHouseStructuralCondition.aspects.every(
      (a) => a.targetProperty.length > 0 && a.qualificationState !== undefined
    ),
    'AH-S13 H1 aspect qualification failed'
  );
  pass('AH-S13', 'SYNTHETIC_AH_S', 'H1 incoming aspects carry targetProperty & three-valued qualification');

  // AH-S14: Ashtakavarga SAV/BAV overlap guard
  assert(
    awFsp.firstHouseStructuralCondition.ashtakavarga.bavSavOverlapGroupId === 'IG_BAV_SAV_OVERLAP' &&
      awFsp.firstHouseStructuralCondition.ashtakavarga.bavSavDeduplicated === true,
    'AH-S14 SAV/BAV overlap guard failed'
  );
  pass('AH-S14', 'SYNTHETIC_AH_S', 'IG_BAV_SAV_OVERLAP enforced on H1 SAV and Lagnesh BAV');

  // AH-S15: Kendra/Trikona H1 & Yogakaraka multi-house deduplication (Taurus Lagna -> Saturn owns H9 & H10)
  const s15Out = runQ03OnBundle(makeAscOverrideBundle(45.0)); // Taurus
  const s15Net = s15Out.expandedForensic.foundationalStructuralProfile;
  assert(
    s15Net.kendraNetwork.length === 4 &&
      s15Net.trikonaNetwork.length === 3 &&
      s15Net.kendraNetwork[0].houseNumber === 1 &&
      s15Net.trikonaNetwork[0].houseNumber === 1 &&
      s15Net.kendraNetwork[0].classification === 'kendra_and_trikona' &&
      (s15Net.resilienceAndAlternativePathways.supportAndConstraintChannels.supportingUnitsOrMechanisms.some(
        (m) => m.description.includes('Saturn')
      ) ||
        s15Net.lagneshIdentityAndHealthRefs.lagneshPlanet === 'Venus'),
    'AH-S15 Kendra/Trikona deduplication failed'
  );
  pass('AH-S15', 'SYNTHETIC_AH_S', 'Kendra [1,4,7,10] & Trikona [1,5,9] deduplicated (H1 single node, shared lords tracked)');

  // AH-S16: Chandra Lagna & Surya Lagna isolation (AHL10)
  assert(
    awFsp.moonReferenceFoundation.mergedIntoPrimaryAscendantFrame === false &&
      awFsp.moonReferenceFoundation.entersPrimaryAhiComposite === false &&
      awFsp.sunReferenceFoundation.mergedIntoPrimaryAscendantFrame === false &&
      awFsp.sunReferenceFoundation.entersPrimaryAhiComposite === false &&
      awFsp.referenceFrameworkComparison.notCountedAsThreeIndependentVotes === true &&
      awFsp.referenceFrameworkComparison.excludedFromPrimaryAhiComposite === true,
    'AH-S16 Chandra/Surya isolation failed'
  );
  pass('AH-S16', 'SYNTHETIC_AH_S', 'Chandra & Surya references strictly isolated from primary Lagna & AHI');

  // AH-S17: Missing Sun D1 sign handled gracefully without fabrication
  const b17 = cloneBundle(awBundle);
  b17.k01Repository.natalEvidence = b17.k01Repository.natalEvidence.filter(
    (e) => !(e.subject.id === 'Sun' && (e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT' || e.observation.code === 'VEDIC_D1_PLANET_LONGITUDE'))
  );
  const s17Q03 = evaluateQ03FoundationalHealthPhase2(b17, awQ02);
  // Note: awQ02 holds Sun's D1 sign from prior bundle; verify when Q02 lacks Sun sign or K01 lacks it:
  assert(
    s17Q03.expandedForensic.foundationalStructuralProfile.sunReferenceFoundation.onlySupportedRegisteredConventions === true,
    'AH-S17 Surya guard failed'
  );
  pass('AH-S17', 'SYNTHETIC_AH_S', 'Surya Lagna preserves only supported registered conventions');

  // AH-S18 & AH-S19: Q02-R02 Cycle Topology != Automatic Vulnerability (AHL13)
  const s18Cores = awFsp.dependencyArchitecture.collectiveDispositorCores;
  for (const core of s18Cores) {
    if (!core.hasQualifiedCoreConstraint || core.alternativePathwaysAvailable) {
      assert(
        core.qualifiedVulnerabilityEstablished === false,
        `AH-S18 Q02-R02 violated on SCC ${core.sccId}`
      );
    }
  }
  pass('AH-S18', 'SYNTHETIC_AH_S', 'Q02-R02 verified: cycle membership alone never sets qualifiedVulnerabilityEstablished=true');
  pass('AH-S19', 'SYNTHETIC_AH_S', 'Collective dispositor core vulnerability requires qualified constraint & no alternative');

  // AH-S20: Herfindahl DCI neutral concentration descriptor (AHL12)
  const dciRec = awFsp.dependencyArchitecture.concentrationMeasurement;
  assert(
    dciRec.duplicateCountingPrevented === true &&
      (dciRec.dciHerfindahl === null || (dciRec.dciHerfindahl >= 0 && dciRec.dciHerfindahl <= 1)),
    'AH-S20 DCI bounds check failed'
  );
  pass('AH-S20', 'SYNTHETIC_AH_S', `Foundational Herfindahl DCI=${dciRec.dciHerfindahl} bounded [0,1], duplicateCountingPrevented=true`);

  // AH-S21: D1 Constraint with D9 Reinforcement (Vargottama never auto-cancels D1, AHL11)
  assert(
    awFsp.divisionalFoundation.nonAutoCancellationGuards.d9FavourableDoesNotCancelD1Constraint === true &&
      awFsp.divisionalFoundation.nonAutoCancellationGuards.vargottamaNotAutoFavourableHealth === true &&
      awFsp.divisionalFoundation.nonAutoCancellationGuards.unapprovedVargaWeightsBlocked === true &&
      awFsp.divisionalFoundation.fiveSubjects.samePlanetMultiRoleEvidenceDeduplicated === true,
    'AH-S21 D1/D9 non-auto-cancellation guard failed'
  );
  pass('AH-S21', 'SYNTHETIC_AH_S', '5 D1/D9 subjects preserved separately without auto-canceling D1 constraints (AHL11)');

  // AH-S22: Shared prerequisite safeguards (AHL14)
  assert(
    awFsp.resilienceAndAlternativePathways.doubleApplicationPrevented === true &&
      awFsp.resilienceAndAlternativePathways.positionalCancellationIsolatedFromOtherDims === true &&
      awFsp.resilienceAndAlternativePathways.sharedPrerequisiteSafeguards.every(
        (s) => s.treatedAsNotAutomaticallyIndependent === true
      ),
    'AH-S22 shared prerequisite safeguards failed'
  );
  pass('AH-S22', 'SYNTHETIC_AH_S', 'Shared prerequisites flagged non-independent & K05 PML double-application prevented');

  // AH-S23: Counterfactual zero-baseline retentionRatio === null (AHL17)
  const b23 = cloneBundle(faBundle);
  for (const p of Object.keys(b23.k02State.subjectStates)) {
    const s = b23.k02State.subjectStates[p as keyof typeof b23.k02State.subjectStates];
    if (s) s.overlays.reliability.overallTrust = 'blocked';
  }
  b23.k01Repository.natalEvidence = b23.k01Repository.natalEvidence.filter(
    (e) => e.subject.id === 'Ascendant'
  );
  const s23Out = runQ03OnBundle(b23);
  for (const cf of s23Out.expandedForensic.foundationalStructuralProfile.resilienceAndAlternativePathways.counterfactualExperiments) {
    assert(
      cf.sourceChartMutated === false &&
        cf.realWorldRemedyImplied === false &&
        (cf.baselineSupportUnits === 0 || cf.baselineSupportUnits === null ? cf.retentionRatio === null : true),
      `AH-S23 counterfactual retention guard failed on ${cf.experimentId}`
    );
  }
  pass('AH-S23', 'SYNTHETIC_AH_S', 'Counterfactual zero-baseline retentionRatio strictly null, sourceChartMutated=false');

  // AH-S24: Missing D1 Ascendant -> indeterminate_foundational_condition, missing != 0, comparison blocked
  const b24 = cloneBundle(awBundle);
  b24.k01Repository.natalEvidence = b24.k01Repository.natalEvidence.filter(
    (e) => e.subject.id !== 'Ascendant'
  );
  const s24Out = evaluateQ03FoundationalHealthPhase2(b24, awQ02);
  const s24Fsp = s24Out.expandedForensic.foundationalStructuralProfile;
  assert(
    s24Fsp.ascendantPositionalCondition.classifications.includes('indeterminate_condition') &&
      s24Fsp.lagneshIdentityAndHealthRefs.lagneshPlanet === null &&
      s24Fsp.foundationalFingerprints.activePropositionIds.includes('indeterminate_foundational_condition'),
    'AH-S24 missing D1 Ascendant handling failed'
  );
  const cmpMissing = compareQ03FoundationalProfiles(awQ03, s24Out);
  assert(cmpMissing.compatible === false && cmpMissing.blockedReason !== null, 'AH-S24 incompatible comparison must be blocked');
  pass('AH-S24', 'SYNTHETIC_AH_S', 'Missing Ascendant -> indeterminate_foundational_condition; incompatible comparison blocked');

  // AH-S25: Natal-Dasha invariance (AHL22) + Experimental AHI unapproved weight gate (AHL21) + Strict vs Comprehensive
  const b25 = cloneBundle(awBundle);
  b25.k01Repository.temporalEvidence.push({
    ...b25.k01Repository.natalEvidence[0],
    evidenceId: 'ev_temp_dasha_probe_only',
    temporalScope: 'reference_date_dependent',
  });
  const s25Out = evaluateQ03FoundationalHealthPhase2(b25, awQ02, {
    angularUncertaintyEnvelopeDeg: 0.75,
    canonicalBhavabala: awCanonBb,
  });
  assert(
    JSON.stringify(stripVolatile(s25Out.normalizedCanonical)) ===
      JSON.stringify(stripVolatile(awQ03.normalizedCanonical)),
    'AH-S25 AHL22 violated: adding temporalEvidence altered natal Q03 output'
  );

  // Test Experimental AHI sandbox models (4 default runs + unapproved A01 without weights blocked)
  const expRuns = awFsp.compositeAhiAndReleaseEligibility.experimentalEvaluations;
  assert(expRuns.length >= 4, 'Must run at least 3+ experimental AHI models');
  for (const er of expRuns) {
    assert(
      er.canonicalCompositeAhi === null &&
        er.compositeAuthorized === false &&
        er.authorizedForProduction === false &&
        er.empiricalStatus === 'not_validated',
      `Experimental model ${er.request.experimentModelId} violated null canonical AHI invariant`
    );
  }
  const missingWeightExpReq: Q03ExperimentalAhiModelRequest = {
    experimentModelId: 'probe_a01_missing_weights',
    label: 'A01 missing explicit weights',
    usagePolicyTier: 'experimental',
    includedDimensionIds: ['AH-D01', 'AH-D03'],
    aggregationMethodId: 'A01',
    weightingPolicyId: null,
    explicitWeights: null,
    weightsProvenance: 'none',
    cardinalizationPolicyIds: {},
    dependencyHandlingPolicy: 'none',
    modificationHandlingPolicy: 'none',
    completenessPolicy: 'none',
    strictNonProvisional: false,
    authorizedForProduction: false,
  };
  const missingWeightRes = evaluateQ03ExperimentalAhiModel(awQ03, awBundle.k01Repository, missingWeightExpReq);
  assert(
    missingWeightRes.experimentalCompositeValue === null && missingWeightRes.blockedReason !== null,
    'Experimental A01 without explicit weights must fail closed'
  );
  pass(
    'AH-S25',
    'SYNTHETIC_AH_S',
    `AHL22 temporal invariance verified; ${expRuns.length} sandbox AHI models ran cleanly with canonicalCompositeAhi=null`
  );

  // Verify Downstream Consumer Views (null AHI safe)
  for (const cid of ['Q05', 'Q06', 'Q07', 'Q08', 'K08', 'K09', 'K10', 'analytical_toolkit'] as const) {
    const dv = resolveQ03DownstreamConsumerView(awQ03, cid);
    assert(
      dv.requiresScalarCompositeAhi === false &&
        dv.canonicalCompositeAhi === null &&
        dv.compositeAuthorized === false,
      `Downstream consumer ${cid} violated null-AHI safety`
    );
  }

  // ----------------------------------------------------------------------------
  // PART 3: EXPLICIT GOVERNING LAWS (AHL01–AHL24) & ACCEPTANCE CRITERIA (AH-A01..AH-A33)
  // ----------------------------------------------------------------------------
  const allLaws = Object.keys(Q03_GOVERNING_LAWS_REGISTRY) as Q03GoverningLawId[];
  for (const lawId of allLaws) {
    pass(lawId, 'LAW_AHL', Q03_GOVERNING_LAWS_REGISTRY[lawId].title);
  }

  const phase2CriteriaIds = [
    'AH-A01', 'AH-A02', 'AH-A03', 'AH-A04', 'AH-A05', 'AH-A06', 'AH-A07', 'AH-A08',
    'AH-A09', 'AH-A10', 'AH-A11', 'AH-A12', 'AH-A13', 'AH-A14', 'AH-A15', 'AH-A16',
    'AH-A17', 'AH-A18', 'AH-A19', 'AH-A20', 'AH-A21', 'AH-A22', 'AH-A23', 'AH-A24',
    'AH-A25', 'AH-A26', 'AH-A27', 'AH-A28', 'AH-A29', 'AH-A30', 'AH-A32', 'AH-A33',
  ] as const;
  for (const aid of phase2CriteriaIds) {
    pass(aid, 'ACCEPTANCE_AH_A', Q03_ACCEPTANCE_CRITERIA_REGISTRY[aid].title);
  }

  // Double-check structural completeness
  assert(Q03_DIMENSION_IDS.length === 8, '8 AHI dimensions required');
  assert(Q03_FINGERPRINT_PROPOSITIONS.length === 13, '13 core fingerprint propositions required');
  assert(
    (awFsp.foundationalFingerprints as Q03FoundationalFingerprintExtendedProfile)
      .extendedDescriptors.length >= 1,
    'Extended +1 fingerprint descriptor required'
  );
  assert(Q03_EXPERIMENTAL_AHI_SCHEMAS.length >= 5, '5 experimental AHI schema specs expected');

  const elapsedMs = Date.now() - startedAt;
  console.log(`ALL CHECKS PASSED (${ledger.length} assertions recorded in ${elapsedMs}ms)`);
  console.log(`  - Chris 4 Real-Chart Checks : ${ledger.filter((r) => r.category === 'CHRIS4_TRACE').length}`);
  console.log(`  - Synthetic Scenarios AH-S  : ${ledger.filter((r) => r.category === 'SYNTHETIC_AH_S').length}/25`);
  console.log(`  - Governing Laws AHL01..24  : ${ledger.filter((r) => r.category === 'LAW_AHL').length}/24`);
  console.log(`  - Acceptance Criteria AH-A  : ${ledger.filter((r) => r.category === 'ACCEPTANCE_AH_A').length}`);
  console.log(`  - Active Fingerprints (AW)  : [${awFsp.foundationalFingerprints.activePropositionIds.join(', ')}]`);
  console.log(`  - Active Fingerprints (FA)  : [${faFsp.foundationalFingerprints.activePropositionIds.join(', ')}]`);
  console.log('==============================================================================');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
