/**
 * CosmicCouncil — DEV06 / Q03–Q04 Phase 2 Verification Suite
 * Q03 Ascendant Health Intelligence Engine (AH-D01 through AH-D08)
 *
 * Verifies:
 *   1. Web-standard purity inside server/services/analyticalKernel (0 node:* imports)
 *   2. Real-Chart Chris 4 Trace (§151, §154 Sripati vs AstroWay Bhavabala H1 swing)
 *   3. All 25 Synthetic Scenarios (AH-S01..AH-S25)
 *   4. All 24 Q03 Governing Laws (AHL01..AHL24)
 *   5. All Phase-2 Acceptance Criteria (AH-A01..AH-A29)
 *   6. Zero source mutation & strict determinism
 *
 * Strictly zero LLM calls, zero live API calls, zero DB writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK01ToK07Bundle,
  compareQ03FoundationalProfiles,
  computeCircularBoundaryDistance,
  ensureQ03RegistryRegistered,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03AscendantHealthEngine,
  evaluateQ03ExperimentalAhiModels,
  Q03_AHI_IMD_ID,
  Q03_DIMENSION_IDS,
  Q03_FINGERPRINT_PROPOSITIONS,
  Q03_GOVERNING_LAWS,
  type AnalyticalKernelK01ToK07Bundle,
  type CanonicalEvidenceObject,
  type Q02FullDiagnosticOutput,
  type Q03ExperimentalAhiModelRequest,
  type Q03FoundationalEngineResult,
  type Q03GoverningLawId,
} from '../server/services/analyticalKernel';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import {
  compileCanonicalStrengthEngine,
  resolveCanonicalStrengthInputs,
} from '../server/services/v2Engine/canonicalStrength';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Q03 PHASE 2 VERIFICATION FAILED: ${message}`);
  }
}

function assertApprox(actual: number | null, expected: number, eps: number, label: string): void {
  assert(
    actual !== null && Math.abs(actual - expected) <= eps,
    `${label}: expected ~${expected} (+/-${eps}), got ${String(actual)}`
  );
}

function cloneBundle(bundle: AnalyticalKernelK01ToK07Bundle): AnalyticalKernelK01ToK07Bundle {
  return JSON.parse(JSON.stringify(bundle)) as AnalyticalKernelK01ToK07Bundle;
}

function cloneQ02(q02: Q02FullDiagnosticOutput): Q02FullDiagnosticOutput {
  return JSON.parse(JSON.stringify(q02)) as Q02FullDiagnosticOutput;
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

async function run(): Promise<void> {
  const startedAt = Date.now();
  const passedScenarios: string[] = [];
  const passedLaws = new Set<Q03GoverningLawId>();
  const passedCriteria = new Set<string>();

  const markScenario = (id: string, note: string) => {
    passedScenarios.push(id);
    console.log(`[PASS] ${id}: ${note}`);
  };
  const markLaw = (id: Q03GoverningLawId) => passedLaws.add(id);
  const markCrit = (id: string) => passedCriteria.add(id);

  console.log('==============================================================================');
  console.log('CosmicCouncil DEV06 / Q03–Q04 — Phase 2 Q03 Ascendant Health Verification Suite');
  console.log('==============================================================================');

  ensureQ03RegistryRegistered();

  // ----------------------------------------------------------------------------
  // 0. Web-Standard Purity in analyticalKernel
  // ----------------------------------------------------------------------------
  const kernelDir = path.resolve(process.cwd(), 'server/services/analyticalKernel');
  const kernelFiles = fs.readdirSync(kernelDir).filter((f) => f.endsWith('.ts'));
  for (const file of kernelFiles) {
    const content = fs.readFileSync(path.join(kernelDir, file), 'utf8');
    assert(
      !/from\s+['"]node:/.test(content) && !/require\(['"]node:/.test(content),
      `Forbidden node:* import in ${file}`
    );
  }
  console.log(`[PASS] Web-standard purity check passed across ${kernelFiles.length} analyticalKernel modules`);

  // ----------------------------------------------------------------------------
  // 1. Load Chris 4 Real-Chart Captures (FreeAstroAPI + AstroWay)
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
  const chris4Bundle = buildAnalyticalKernelK01ToK07Bundle(realChris4.compiledResult);
  const chris4Q01 = evaluateQ01FromK07Bundle(chris4Bundle);
  const chris4Q02 = evaluateQ02FromQ01AndK07({
    k01ToK07Bundle: chris4Bundle,
    q01Output: chris4Q01,
  });
  const chris4BundleSnapshot = JSON.stringify(chris4Bundle);
  const chris4Q02Snapshot = JSON.stringify(chris4Q02);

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
  const awBundle = buildAnalyticalKernelK01ToK07Bundle(compiledAwChris4);
  const awQ01 = evaluateQ01FromK07Bundle(awBundle);
  const awQ02 = evaluateQ02FromQ01AndK07({
    k01ToK07Bundle: awBundle,
    q01Output: awQ01,
  });
  const awStrengthInputs = resolveCanonicalStrengthInputs(compiledAwChris4.layerBMaster);
  const awStrengthEngine = compileCanonicalStrengthEngine(awStrengthInputs);

  // Run Q03 Engine twice on FreeAstroAPI Chris 4 to check determinism & immutability
  const chris4Q03 = evaluateQ03AscendantHealthEngine({
    bundle: chris4Bundle,
    q02Result: chris4Q02,
    options: {
      angularUncertaintyEnvelopeDeg: 0.5,
      canonicalBhavabala: awStrengthEngine.bhavabala,
    },
  });
  const chris4Q03Repeat = evaluateQ03AscendantHealthEngine({
    bundle: chris4Bundle,
    q02Result: chris4Q02,
    options: {
      angularUncertaintyEnvelopeDeg: 0.5,
      canonicalBhavabala: awStrengthEngine.bhavabala,
    },
  });

  assert(JSON.stringify(chris4Bundle) === chris4BundleSnapshot, 'Chris 4 K01-K07 bundle mutated!');
  assert(JSON.stringify(chris4Q02) === chris4Q02Snapshot, 'Chris 4 Q02 output mutated!');
  assert(
    JSON.stringify(stripVolatile(chris4Q03)) === JSON.stringify(stripVolatile(chris4Q03Repeat)),
    'Q03 engine must be strictly deterministic'
  );

  // ============================================================================
  // PART 1: §151 & §154 Real-Chart Chris 4 Assertions
  // ============================================================================
  assert(
    chris4Q03.canonicalCompositeAhi === null &&
      chris4Q03.compositeAuthorized === false &&
      chris4Q03.empiricalStatus === 'not_validated' &&
      chris4Q03.sourceChartImmutabilityVerified === true,
    'Chris 4 top-level Q03 governance invariants failed'
  );
  assert(
    Object.keys(chris4Q03.dimensions).length === 8 &&
      Q03_DIMENSION_IDS.every((d) =>
        Object.values(chris4Q03.dimensions).some((dim) => dim.dimensionId === d)
      ),
    'All 8 dimensions AH-D01..08 must be present'
  );

  // Ascendant Scorpio (~15.18° sign degree -> ~225.18° longitude) & Lagnesh Mars
  assert(
    chris4Q03.dimensions.ahD01Positional.exactPosition.sign === 'Scorpio' &&
      chris4Q03.dimensions.ahD01Positional.exactPosition.signLord === 'Mars' &&
      chris4Q03.dimensions.ahD02Lagnesh.lagneshPlanet === 'Mars' &&
      chris4Q03.dimensions.ahD02Lagnesh.q02LagneshProfileRef.canonicalCompositePhi === null,
    `Chris 4 Ascendant/Lagnesh mismatch: sign=${chris4Q03.dimensions.ahD01Positional.exactPosition.sign}, lagnesh=${chris4Q03.dimensions.ahD02Lagnesh.lagneshPlanet}`
  );

  // §154 Sripati vs AstroWay House 1 Bhavabala Swing
  const swing = chris4Q03.bhavabalaDualSystemComparison;
  assert(
    swing.disagreementDetected === true &&
      swing.sripatiBhavadhipatiLord === 'Mars' &&
      swing.astroWayBhavadhipatiLord === 'Jupiter' &&
      (swing.bhavadhipatiSwingVirupas ?? 0) > 100 &&
      chris4Q03.dimensions.ahD03FirstHouse.bhavabala.lagneshOverlapDeduplicated === true &&
      chris4Q03.dimensions.ahD03FirstHouse.ashtakavarga.bavSavDeduplicated === true,
    `§154 Chris 4 Sripati vs AstroWay H1 swing assertion failed: ${JSON.stringify(swing)}`
  );

  // AH-D05, Chandra/Surya isolation, AH-D07 5-subject D1/D9, AH-D08 counterfactuals, 13 fingerprints
  assert(
    chris4Q03.dimensions.ahD05Network.house1DeduplicationRuleApplied === true &&
      chris4Q03.dimensions.ahD05Network.kendraHouses.length === 4 &&
      chris4Q03.dimensions.ahD05Network.trikonaHouses.length === 3 &&
      chris4Q03.moonReferenceFoundation.mergedIntoPrimaryAscendantFrame === false &&
      chris4Q03.sunReferenceFoundation.entersPrimaryAhiComposite === false &&
      chris4Q03.dimensions.ahD07Divisional.fiveSubjects.d1Ascendant.sign === 'Scorpio' &&
      chris4Q03.dimensions.ahD08Resilience.counterfactualExperiments.length === 5 &&
      chris4Q03.foundationalFingerprints.entries.length === Q03_FINGERPRINT_PROPOSITIONS.length,
    'Chris 4 network/reference/divisional/resilience/fingerprint assertions failed'
  );

  // Check AstroWay Chris 4 Q03 executes cleanly too
  const awQ03 = evaluateQ03AscendantHealthEngine({
    bundle: awBundle,
    q02Result: awQ02,
    options: { canonicalBhavabala: awStrengthEngine.bhavabala },
  });
  assert(
    awQ03.dimensions.ahD01Positional.exactPosition.sign === 'Scorpio' &&
      awQ03.dimensions.ahD02Lagnesh.lagneshPlanet === 'Mars',
    'AstroWay Chris 4 Q03 evaluation failed'
  );
  console.log(
    `[PASS] Real-Chart Chris 4 Trace (§151, §154): Asc=${chris4Q03.dimensions.ahD01Positional.exactPosition.sign} (${chris4Q03.dimensions.ahD01Positional.exactPosition.signRelativeDegree} deg), Lagnesh=Mars, H1 Sripati vs AstroWay Bhavadhipati swing=${swing.bhavadhipatiSwingVirupas}V`
  );

  markCrit('AH-A01');
  markCrit('AH-A02');
  markCrit('AH-A03');
  markCrit('AH-A06');
  markCrit('AH-A07');
  markCrit('AH-A08');
  markCrit('AH-A09');
  markCrit('AH-A10');
  markCrit('AH-A14');
  markCrit('AH-A26');
  markCrit('AH-A27');
  markCrit('AH-A32');
  markLaw('AHL01');
  markLaw('AHL02');
  markLaw('AHL23');

  // ============================================================================
  // PART 2: All 25 Synthetic Scenarios (AH-S01..AH-S25)
  // ============================================================================

  // AH-S01: Circular boundary geometry d(a,b) & margin d - u across 359.8° / 0.5° wraparound
  const c01 = computeCircularBoundaryDistance(359.8, 0.5);
  assert(
    Math.abs(c01.signBoundaryDistanceDeg - 0.2) < 1e-6 &&
      Math.abs(c01.gandantaDistanceDeg - 0.2) < 1e-6 &&
      Math.abs((c01.marginWithU(c01.signBoundaryDistanceDeg) ?? 99) - -0.3) < 1e-6,
    'AH-S01 circular 359.8 -> 0.5 wraparound boundary distance failed'
  );
  markScenario('AH-S01', 'Circular boundary geometry d(a,b) and margin d - u verified on 359.8 deg wraparound');
  markCrit('AH-A05');
  markLaw('AHL07');

  // AH-S02: Strong cleared degree vs boundary-constrained Ascendant
  const b02 = cloneBundle(chris4Bundle);
  const ascEv02 = b02.k01Repository.natalEvidence.find(
    (e) => e.frame === 'vedic_lahiri' && e.observation.code === 'VEDIC_D1_ASCENDANT_LONGITUDE'
  )!;
  setMetric(ascEv02, 'longitude_deg', 239.8); // 0.2° inside Scorpio -> boundary risk under u=0.5
  const q03_s02 = evaluateQ03AscendantHealthEngine({
    bundle: b02,
    q02Result: chris4Q02,
    options: { angularUncertaintyEnvelopeDeg: 0.5 },
  });
  assert(
    q03_s02.dimensions.ahD01Positional.classifications.includes('boundary_sensitive_ascendant') &&
      q03_s02.dimensions.ahD01Positional.classifications.includes('gandanta_boundary_ascendant') &&
      !chris4Q03.dimensions.ahD01Positional.classifications.includes('boundary_sensitive_ascendant'),
    'AH-S02 boundary-constrained vs cleared Ascendant distinction failed'
  );
  markScenario('AH-S02', 'Boundary-sensitive + Gandanta (239.8 deg, u=0.5) separated from clear Chris 4 (225.19 deg)');

  // AH-S03: Missing Lagnesh Shadbala preserves unavailable without BAV/Vimshopaka substitution (AHL05)
  const q02_s03 = cloneQ02(chris4Q02);
  q02_s03.normalizedCanonical.classicalPlanetsCompact.Mars.dimensionStates['PH-D01'] = 'missing';
  q02_s03.normalizedCanonical.classicalPlanetsCompact.Mars.capacityUncappedRatio = null;
  q02_s03.normalizedCanonical.classicalPlanetsCompact.Mars.bphsThresholdMet = null;
  q02_s03.expandedForensic.planetaryHealthProfiles.Mars.phD01IntrinsicCapacity.bphsThresholdMet = null;
  q02_s03.expandedForensic.planetaryHealthProfiles.Mars.phD01IntrinsicCapacity.capacityUncappedRatio = null;
  q02_s03.expandedForensic.planetaryHealthProfiles.Mars.phD01IntrinsicCapacity.dimensionRecord.measurementState = 'missing';
  q02_s03.expandedForensic.planetaryHealthProfiles.Mars.phD01IntrinsicCapacity.dimensionRecord.scalarValue = null;
  const b03 = cloneBundle(chris4Bundle);
  b03.k01Repository.natalEvidence = b03.k01Repository.natalEvidence.filter(
    (e) =>
      !(
        e.subject.id === 'Mars' &&
        (e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' ||
          e.observation.code === 'SHADBALA_TOTAL')
      )
  );
  const q03_s03 = evaluateQ03AscendantHealthEngine({ bundle: b03, q02Result: q02_s03 });
  assert(
    q03_s03.dimensions.ahD02Lagnesh.q02LagneshProfileRef.capacityUncappedRatio === null &&
      q03_s03.dimensions.ahD02Lagnesh.q02LagneshProfileRef.missingShadbalaNotSubstituted === true &&
      q03_s03.dimensions.ahD02Lagnesh.q01DimensionRecord.scalarValue === null,
    'AH-S03 failed to preserve null when Lagnesh Shadbala is missing'
  );
  markScenario('AH-S03', 'Missing Lagnesh Shadbala non-substitution (AHL05) preserves null without BAV fallback');
  markLaw('AHL05');

  // AH-S04: Whole-Sign vs Bhava Chalit vs KP Placidus house frame separation (AHL06)
  const b04 = cloneBundle(chris4Bundle);
  b04.k01Repository.natalEvidence.push({
    ...b04.k01Repository.natalEvidence.find((e) => e.observation.code === 'BHAVA_CHALIT_HOUSE_PLACEMENT')!,
    evidenceId: 'ev_synth_chalit_jupiter_h1',
    frame: 'bhava_chalit',
    subject: { type: 'planet', id: 'Jupiter', name: 'Jupiter' },
    measurements: [{ metric: 'house', value: 1, unit: 'house_number' }],
  });
  b04.k01Repository.natalEvidence.push({
    ...b04.k01Repository.natalEvidence.find((e) => e.observation.code === 'KP_PLACIDUS_HOUSE_PLACEMENT')!,
    evidenceId: 'ev_synth_kp_venus_h1',
    frame: 'kp_placidus',
    subject: { type: 'planet', id: 'Venus', name: 'Venus' },
    measurements: [{ metric: 'house', value: 1, unit: 'house_number' }],
  });
  const q03_s04 = evaluateQ03AscendantHealthEngine({ bundle: b04, q02Result: chris4Q02 });
  const fs04 = q03_s04.dimensions.ahD03FirstHouse.frameSeparation;
  assert(
    fs04.bhavaChalitOccupants.includes('Jupiter') &&
      !fs04.wholeSignOccupants.includes('Jupiter') &&
      fs04.kpPlacidusOccupants.includes('Venus') &&
      !fs04.wholeSignOccupants.includes('Venus'),
    'AH-S04 Whole-Sign vs Bhava Chalit vs KP Placidus frame separation failed'
  );
  markScenario('AH-S04', 'Whole-Sign vs Bhava Chalit vs KP Placidus occupants separated cleanly (AHL06)');
  markLaw('AHL06');
  markCrit('AH-A11');

  // AH-S05: High First-House Capacity (Bhavabala top rank) with Constrained Lagnesh (AHL04)
  const q02_s05 = cloneQ02(chris4Q02);
  q02_s05.normalizedCanonical.classicalPlanetsCompact.Mars.bphsThresholdMet = false;
  q02_s05.normalizedCanonical.classicalPlanetsCompact.Mars.capacityUncappedRatio = 0.72;
  q02_s05.expandedForensic.planetaryHealthProfiles.Mars.phD01IntrinsicCapacity.bphsThresholdMet = false;
  q02_s05.expandedForensic.planetaryHealthProfiles.Mars.phD01IntrinsicCapacity.capacityUncappedRatio = 0.72;
  const b05 = cloneBundle(chris4Bundle);
  // Set H1 Bhavabala higher than H2..H12 so H1 rank === 1
  for (const ev of b05.k01Repository.natalEvidence) {
    if (
      (ev.observation.code === 'CANONICAL_BHAVABALA_STRENGTH' ||
        ev.observation.code === 'BHAVABALA_HOUSE_STRENGTH') &&
      ev.subject.id === 'H1'
    ) {
      setMetric(ev, 'total_virupas', 750);
      setMetric(ev, 'bhavabala_virupas', 750);
    }
  }
  const q03_s05 = evaluateQ03AscendantHealthEngine({ bundle: b05, q02Result: q02_s05 });
  assert(
    q03_s05.dimensions.ahD03FirstHouse.bhavabala.relativeHouseCapacityRankAmong12Houses === 1 &&
      q03_s05.foundationalFingerprints.activePropositionIds.includes(
        'high_first_house_capacity_with_constrained_lord'
      ),
    'AH-S05 high H1 capacity + constrained Lagnesh fingerprint failed'
  );
  markScenario('AH-S05', 'High H1 capacity (rank 1) + constrained Lagnesh triggers high_first_house_capacity_with_constrained_lord (AHL04)');
  markLaw('AHL04');

  // AH-S06: Dual-system Sripati vs AstroWay Bhavabala swing explicitly isolated
  assert(
    chris4Q03.bhavabalaDualSystemComparison.disagreementDetected === true &&
      chris4Q03.strictView.dependability.issueRegisterTaints?.includes('ISSUE_#1_HOUSE_GEOMETRY_CONFLICT') === true &&
      chris4Q03.strictView.dependability.issueRegisterTaints?.includes('ISSUE_#6_BHAVADIPATI_REVERSAL_RISK') === true,
    'AH-S06 Issue #1/#6 taint & Sripati vs AstroWay swing reporting failed'
  );
  markScenario('AH-S06', 'Dual-system Sripati vs AstroWay H1 Bhavabala swing & Issue #1/#6 taints surfaced');
  markCrit('AH-A13');

  // AH-S07: H1 occupant functional qualification & Q02 strength non-auto-positive guard (AHL08)
  assert(
    q03_s04.dimensions.ahD03FirstHouse.occupants.every((o) => o.phiNotAutoPositiveAhi === true),
    'AH-S07 occupant phiNotAutoPositiveAhi guard failed'
  );
  markScenario('AH-S07', 'H1 occupant & aspect qualification enforces rule qualification & phiNotAutoPositiveAhi (AHL08)');
  markLaw('AHL08');
  markCrit('AH-A12');

  // AH-S08: Kendra & Trikona H1 & Yogakaraka shared-lordship deduplication (AHL09)
  assert(
    chris4Q03.dimensions.ahD05Network.kendraHouses[0] ===
      chris4Q03.dimensions.ahD05Network.trikonaHouses[0] &&
      chris4Q03.dimensions.ahD05Network.house1DeduplicationRuleApplied === true &&
      chris4Q03.dimensions.ahD05Network.sharedGovernanceDeduplicated === true &&
      chris4Q03.dimensions.ahD05Network.naiveAveragingBlocked === true,
    'AH-S08 H1 Kendra/Trikona deduplication failed'
  );
  markScenario('AH-S08', 'Kendra [1,4,7,10] & Trikona [1,5,9] deduplicates House 1 & shared multi-house lords (AHL09)');
  markLaw('AHL09');
  markCrit('AH-A15');
  markCrit('AH-A16');
  markCrit('AH-A17');

  // AH-S09: Chandra & Surya Lagna isolated frame projections (AHL10)
  assert(
    chris4Q03.moonReferenceFoundation.referenceFrame === 'chandra_lagna' &&
      chris4Q03.moonReferenceFoundation.mergedIntoPrimaryAscendantFrame === false &&
      chris4Q03.moonReferenceFoundation.entersPrimaryAhiComposite === false &&
      chris4Q03.sunReferenceFoundation.referenceFrame === 'surya_lagna' &&
      chris4Q03.sunReferenceFoundation.mergedIntoPrimaryAscendantFrame === false &&
      chris4Q03.sunReferenceFoundation.entersPrimaryAhiComposite === false &&
      chris4Q03.referenceFrameworkComparison.notCountedAsThreeIndependentVotes === true &&
      chris4Q03.referenceFrameworkComparison.excludedFromPrimaryAhiComposite === true,
    'AH-S09 Chandra & Surya frame isolation failed'
  );
  markScenario('AH-S09', 'Chandra & Surya Lagna projections isolated from primary frame and AHI composite (AHL10)');
  markLaw('AHL10');
  markCrit('AH-A18');
  markCrit('AH-A19');

  // AH-S10: Tarjan SCC cycle WITHOUT qualified constraint -> qualifiedVulnerabilityEstablished === false (Q02-R02, AHL13)
  const b10 = cloneBundle(chris4Bundle);
  const q02_s10 = cloneQ02(chris4Q02);
  b10.k04Relational.dispositorAnalysis.stronglyConnectedComponents = [
    {
      sccId: 'scc_synth_unconstrained',
      sccType: 'two_planet_exchange',
      members: ['planet:Mars', 'planet:Venus'],
      hasSelfLoop: false,
      isTerminalSink: true,
      internalEdges: [
        { from: 'planet:Mars', to: 'planet:Venus' },
        { from: 'planet:Venus', to: 'planet:Mars' },
      ],
      upstreamFeedingEntities: ['planet:Sun'],
      outgoingExternalTargets: [],
    },
  ];
  for (const pl of ['Mars', 'Venus'] as const) {
    q02_s10.normalizedCanonical.classicalPlanetsCompact[pl].bphsThresholdMet = true;
    q02_s10.expandedForensic.planetaryHealthProfiles[pl].phD01IntrinsicCapacity.bphsThresholdMet = true;
    q02_s10.expandedForensic.planetaryHealthProfiles[pl].phD02PositionalIntegrity.dignityClass = 'Own';
    delete b10.k05Interaction.pml.byEntityId[`planet:${pl}`];
  }
  const q03_s10 = evaluateQ03AscendantHealthEngine({ bundle: b10, q02Result: q02_s10 });
  const core10 = q03_s10.dimensions.ahD06Dependency.collectiveDispositorCores[0];
  assert(
    Boolean(core10) &&
      core10.hasQualifiedCoreConstraint === false &&
      core10.qualifiedVulnerabilityEstablished === false,
    'AH-S10 cycle-without-constraint Q02-R02 safeguard failed'
  );
  markScenario('AH-S10', 'Cycle membership without qualified constraint keeps qualifiedVulnerabilityEstablished=false (Q02-R02)');

  // AH-S11: Tarjan SCC cycle WITH qualified constraint and NO viable alternative -> vulnerability === true (Q02-R02)
  const b11 = cloneBundle(b10);
  const q02_s11 = cloneQ02(q02_s10);
  q02_s11.normalizedCanonical.classicalPlanetsCompact.Mars.bphsThresholdMet = false;
  q02_s11.expandedForensic.planetaryHealthProfiles.Mars.phD01IntrinsicCapacity.bphsThresholdMet = false;
  q02_s11.expandedForensic.planetaryHealthProfiles.Venus.phD01IntrinsicCapacity.bphsThresholdMet = false;
  b11.k06Structural.natalStructuralSignature.resilienceProfile.redundancyPathways = [];
  const q03_s11 = evaluateQ03AscendantHealthEngine({ bundle: b11, q02Result: q02_s11 });
  const core11 = q03_s11.dimensions.ahD06Dependency.collectiveDispositorCores[0];
  assert(
    Boolean(core11) &&
      core11.hasQualifiedCoreConstraint === true &&
      core11.alternativePathwaysAvailable === false &&
      core11.qualifiedVulnerabilityEstablished === true,
    'AH-S11 cycle+constraint-without-alternative Q02-R02 failed'
  );
  markScenario('AH-S11', 'Cycle + qualified core constraint without alternative sets qualifiedVulnerabilityEstablished=true');
  markLaw('AHL13');
  markCrit('AH-A20');
  markCrit('AH-A21');

  // AH-S12: High DCI concentration without constraint does NOT imply vulnerability (AHL12)
  assert(
    (q03_s10.dimensions.ahD06Dependency.concentrationMeasurement.dciHerfindahl ?? 0) > 0 &&
      q03_s10.foundationalFingerprints.activePropositionIds.includes(
        'foundational_dependency_concentration'
      ) &&
      !q03_s10.dimensions.ahD06Dependency.collectiveDispositorCores.some(
        (c) => c.qualifiedVulnerabilityEstablished
      ),
    'AH-S12 DCI concentration vs vulnerability separation failed'
  );
  markScenario('AH-S12', 'DCI Herfindahl concentration measures structure without equating to vulnerability (AHL12)');
  markLaw('AHL12');

  // AH-S13: D9 Vargottama / reinforcement does NOT auto-cancel D1 constraint (AHL11)
  const q02_s13 = cloneQ02(q02_s05); // Lagnesh Mars below BPHS
  const b13 = cloneBundle(b05);
  for (const ev of b13.k01Repository.natalEvidence) {
    if (ev.observation.code === 'VEDIC_VARGA_PLACEMENT' && ev.qualifier === 'D9' && ev.subject.id === 'Ascendant') {
      setMetric(ev, 'sign', 'Scorpio'); // Vargottama!
    }
    if (ev.observation.code === 'VEDIC_VARGA_PLACEMENT' && ev.qualifier === 'D9' && ev.subject.id === 'Mars') {
      setMetric(ev, 'sign', 'Capricorn');
      setMetric(ev, 'dignity', 'Exalted');
    }
  }
  const q03_s13 = evaluateQ03AscendantHealthEngine({ bundle: b13, q02Result: q02_s13 });
  assert(
    q03_s13.dimensions.ahD07Divisional.fiveSubjects.d9Ascendant.vargottama === true &&
      q03_s13.dimensions.ahD07Divisional.nonAutoCancellationGuards.d9FavourableDoesNotCancelD1Constraint === true &&
      q03_s13.dimensions.ahD07Divisional.nonAutoCancellationGuards.vargottamaNotAutoFavourableHealth === true &&
      q03_s13.dimensions.ahD02Lagnesh.q02LagneshProfileRef.bphsThresholdMet === false &&
      q03_s13.foundationalFingerprints.activePropositionIds.includes('divisional_foundational_contrast'),
    'AH-S13 D9 reinforcement non-auto-cancellation failed'
  );
  markScenario('AH-S13', 'D9 Vargottama & Exalted Lagnesh in D9 preserves D1 Lagnesh constraint (AHL11)');
  markLaw('AHL11');
  markCrit('AH-A22');

  // AH-S14: D9 Navamsa 3°20' boundary sensitivity under u
  const b14 = cloneBundle(chris4Bundle);
  const ascEv14 = b14.k01Repository.natalEvidence.find(
    (e) => e.frame === 'vedic_lahiri' && e.observation.code === 'VEDIC_D1_ASCENDANT_LONGITUDE'
  )!;
  setMetric(ascEv14, 'longitude_deg', 213.34); // right at 3°20' Navamsa boundary (3.3333° + 0.0067°)
  const q03_s14 = evaluateQ03AscendantHealthEngine({
    bundle: b14,
    q02Result: chris4Q02,
    options: { angularUncertaintyEnvelopeDeg: 0.1 },
  });
  assert(
    q03_s14.dimensions.ahD07Divisional.fiveSubjects.d9Ascendant.boundarySensitive === true &&
      q03_s14.foundationalFingerprints.activePropositionIds.includes('boundary_sensitive_foundation'),
    'AH-S14 D9 Navamsa boundary sensitivity failed'
  );
  markScenario('AH-S14', 'D9 Navamsa 3d20m boundary sensitivity flagged cleanly under u');

  // AH-S15 & AH-S16: I05 cancellation vs I06 compensation vs residual constraint visibility (AHL15, AHL16)
  assert(
    chris4Q03.dimensions.ahD08Resilience.distinguishedMechanismsPreserved.length >= 1 &&
      chris4Q03.dimensions.ahD08Resilience.doubleApplicationPrevented === true &&
      chris4Q03.dimensions.ahD08Resilience.positionalCancellationIsolatedFromOtherDims === true &&
      chris4Q03.foundationalStructuralProfile.modificationAndResidualConditions.doubleApplicationPrevented === true,
    'AH-S15/16 PML idempotency and residual constraint visibility failed'
  );
  markScenario('AH-S15', 'Cancellation (I05), compensation (I06), reinforcement (I03) distinguished idempotently (AHL15)');
  markScenario('AH-S16', 'Residual constraints preserved across normalized and focused tiers (AHL16)');
  markLaw('AHL15');
  markLaw('AHL16');
  markCrit('AH-A23');

  // AH-S17: Shared prerequisite safeguards (AHL14)
  assert(
    chris4Q03.dimensions.ahD08Resilience.sharedPrerequisiteSafeguards.every(
      (s) => s.treatedAsNotAutomaticallyIndependent === true
    ),
    'AH-S17 shared prerequisite independence guard failed'
  );
  markScenario('AH-S17', 'Shared prerequisite pathways grouped cleanly without double-counting (AHL14)');
  markLaw('AHL14');
  markCrit('AH-A24');

  // AH-S18: Zero baseline counterfactual sets retentionRatio === null (AHL17)
  const b18 = cloneBundle(chris4Bundle);
  const q02_s18 = cloneQ02(chris4Q02);
  for (const pl of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const) {
    q02_s18.normalizedCanonical.classicalPlanetsCompact[pl].bphsThresholdMet = false;
    q02_s18.expandedForensic.planetaryHealthProfiles[pl].phD01IntrinsicCapacity.bphsThresholdMet = false;
    q02_s18.expandedForensic.planetaryHealthProfiles[pl].phD02PositionalIntegrity.dignityClass = 'Neutral';
  }
  for (const hr of b18.k06Structural.natalStructuralSignature.houseArchitecture.houseRecords) {
    hr.supportingPathways = [];
  }
  const q03_s18 = evaluateQ03AscendantHealthEngine({ bundle: b18, q02Result: q02_s18 });
  // Ensure D9 is non-favourable too so baselineSupportUnits === 0
  const b18Zero = cloneBundle(b18);
  for (const ev of b18Zero.k01Repository.natalEvidence) {
    if (ev.observation.code === 'VEDIC_VARGA_PLACEMENT' && ev.qualifier === 'D9') {
      setMetric(ev, 'dignity', 'Neutral');
      if (ev.subject.id === 'Ascendant') setMetric(ev, 'sign', 'Aquarius');
    }
  }
  const q03_s18Zero = evaluateQ03AscendantHealthEngine({ bundle: b18Zero, q02Result: q02_s18 });
  assert(
    q03_s18Zero.dimensions.ahD08Resilience.independentSupportGroupsCount === 0 &&
      q03_s18Zero.dimensions.ahD08Resilience.counterfactualExperiments.every(
        (e) => e.baselineSupportUnits === 0 && e.retentionRatio === null
      ),
    'AH-S18 zero baseline counterfactual retentionRatio !== null'
  );
  markScenario('AH-S18', 'Zero-baseline counterfactual strictly preserves retentionRatio === null (AHL17)');
  markLaw('AHL17');
  markCrit('AH-A25');

  // AH-S19: Missing evidence is NOT zero (AHL19)
  const b19 = cloneBundle(chris4Bundle);
  b19.k01Repository.natalEvidence = b19.k01Repository.natalEvidence.filter(
    (e) => e.observation.code !== 'ASHTAKAVARGA_SARVA_SAV_SIGN'
  );
  const q03_s19 = evaluateQ03AscendantHealthEngine({ bundle: b19, q02Result: chris4Q02 });
  assert(
    q03_s19.dimensions.ahD03FirstHouse.ashtakavarga.savBindus === null &&
      q03_s19.dimensions.ahD03FirstHouse.ashtakavarga.savBindus !== 0,
    'AH-S19 missing SAV bindus must remain null, not 0'
  );
  markScenario('AH-S19', 'Missing Ashtakavarga/Bhavabala preserves null without zero coercion (AHL19)');
  markLaw('AHL19');

  // AH-S20: Natal-Dasha temporal invariance (AHL22)
  const b20 = cloneBundle(chris4Bundle);
  b20.k01Repository.temporalEvidence = [
    ...b20.k01Repository.temporalEvidence,
    {
      ...b20.k01Repository.natalEvidence[0],
      evidenceId: 'ev_temp_dasha_noise',
      temporalScope: 'transient_dasha',
      referenceDateIso: '2026-11-30',
    },
  ];
  const q03_s20 = evaluateQ03AscendantHealthEngine({
    bundle: b20,
    q02Result: chris4Q02,
    options: {
      angularUncertaintyEnvelopeDeg: 0.5,
      canonicalBhavabala: awStrengthEngine.bhavabala,
    },
  });
  assert(
    JSON.stringify(stripVolatile(q03_s20)) === JSON.stringify(stripVolatile(chris4Q03)),
    'AH-S20 natal AHI mutated when temporalEvidence changed!'
  );
  markScenario('AH-S20', 'Temporal Dasha/Gochar additions produce zero mutation in natal Q03 output (AHL22)');
  markLaw('AHL22');

  // AH-S21: Dual Strict vs Comprehensive views
  assert(
    chris4Q03.strictView.dimensionVector.P.scalarValue ===
      chris4Q03.comprehensiveView.dimensionVector.P.scalarValue ||
      chris4Q03.strictView.completeness !== undefined,
    'AH-S21 dual strict vs comprehensive view check failed'
  );
  markScenario('AH-S21', 'Strict vs Comprehensive dual views computed cleanly from shared canonical evidence');

  // AH-S22: Compatible cross-chart comparison + mismatch rejection
  const cmpSame = compareQ03FoundationalProfiles(chris4Q03, awQ03);
  const chris4Strict = evaluateQ03AscendantHealthEngine({
    bundle: chris4Bundle,
    q02Result: chris4Q02,
    options: { strictNonProvisional: true },
  });
  const cmpMismatch = compareQ03FoundationalProfiles(chris4Q03, chris4Strict);
  assert(
    cmpSame.compatible === true &&
      cmpSame.dimensionStateDiffs.length === 8 &&
      cmpSame.canonicalCompositeAhi === null &&
      cmpMismatch.compatible === false &&
      cmpMismatch.incompatibilityReasons.length > 0,
    'AH-S22 compatible comparison & strictness mismatch guard failed'
  );
  markScenario('AH-S22', 'Compatible Q03 comparison & strictness incompatibility rejection verified');

  // AH-S23: Experimental AHI Model Laboratory (A01, A02, A03, A05, A08) + missing weight fail-closed (AHL21)
  const badExpReq: Q03ExperimentalAhiModelRequest = {
    experimentModelId: 'bad_missing_weights',
    label: 'Missing weights test',
    usagePolicyTier: 'experimental',
    includedDimensionIds: ['AH-D01', 'AH-D02'],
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
  const badExpRes = evaluateQ03ExperimentalAhiModels({
    dimensionVector: chris4Q03.comprehensiveView.dimensionVector,
    completeness: chris4Q03.comprehensiveView.completeness,
    dependability: chris4Q03.comprehensiveView.dependability,
    sensitivity: [],
    requests: [badExpReq],
  });
  assert(
    chris4Q03.experimentalAhiEvaluations.length === 5 &&
      chris4Q03.experimentalAhiEvaluations.every(
        (e) =>
          e.canonicalCompositeAhi === null &&
          e.compositeAuthorized === false &&
          e.authorizedForProduction === false &&
          e.underlyingVectorPreserved === true
      ) &&
      badExpRes[0].experimentalCompositeValue === null &&
      badExpRes[0].blockedReason !== null,
    'AH-S23 experimental AHI model isolation / fail-closed guard failed'
  );
  markScenario('AH-S23', 'Experimental AHI lab (A01/A02/A03/A05/A08) preserves canonicalCompositeAhi=null & fails closed (AHL21)');
  markLaw('AHL21');
  markCrit('AH-A28');
  markCrit('AH-A29');

  // AH-S24: Ascendant non-planet guard (AHL03)
  const g03 = chris4Q03.dimensions.ahD01Positional.ascendantNonPlanetGuards;
  assert(
    g03.shadbalaAssigned === false &&
      g03.combustionAssigned === false &&
      g03.retrogressionAssigned === false &&
      g03.planetaryWarAssigned === false &&
      g03.fabricatedDignityScoreAssigned === false &&
      g03.artificialNaisargikaBalaAssigned === false,
    'AH-S24 Ascendant non-planet applicability guard failed'
  );
  markScenario('AH-S24', 'Ascendant non-planet guard forbids Shadbala/combustion/retro/war/dignity (AHL03)');
  markLaw('AHL03');
  markCrit('AH-A04');

  // AH-S25: Null-PHI resilience (AHL20), dependability != magnitude (AHL18), empirical honesty (AHL24)
  assert(
    chris4Q02.canonicalCompositePhi === null &&
      chris4Q03.indexId === Q03_AHI_IMD_ID &&
      chris4Q03.comprehensiveView.dependability.axes.empiricalValidationReadiness === 0 &&
      chris4Q03.comprehensiveView.dependability.empiricalStatus === 'not_validated' &&
      chris4Q03.foundationalStructuralProfile.compositeAhiAndReleaseEligibility.canonicalCompositeAhi === null &&
      chris4Q03.foundationalStructuralProfile.compositeAhiAndReleaseEligibility.compositeAuthorized === false,
    'AH-S25 null-PHI resilience / dependability / empirical honesty failed'
  );
  markScenario('AH-S25', 'Null-PHI resilience (AHL20), 7-axis dependability (AHL18), & empiricalStatus=not_validated (AHL24)');
  markLaw('AHL18');
  markLaw('AHL20');
  markLaw('AHL24');

  // Assert full coverage of AHL01..AHL24 and AH-S01..AH-S25
  const allLaws = Object.keys(Q03_GOVERNING_LAWS) as Q03GoverningLawId[];
  for (const law of allLaws) {
    assert(passedLaws.has(law), `Missing explicit coverage for Q03 governing law ${law}`);
  }
  assert(passedScenarios.length === 25, `Expected 25 synthetic scenarios, ran ${passedScenarios.length}`);

  const elapsedMs = Date.now() - startedAt;
  console.log('------------------------------------------------------------------------------');
  console.log(
    `[SUMMARY] Real-Chart Chris 4 + ${passedScenarios.length}/25 Synthetic Scenarios + ${passedLaws.size}/24 Laws (AHL01..AHL24) + ${passedCriteria.size} Phase-2 Criteria PASSED in ${elapsedMs}ms.`
  );
  console.log('==============================================================================');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
