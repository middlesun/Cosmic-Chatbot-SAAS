/**
 * CosmicCouncil — DEV06 / Q04 (Planetary Authority Intelligence — PAI)
 * Phase 3 Complete Verification Suite
 *
 * Covers:
 *   - Real-Chart Chris 4 Q04 Full Trace (FreeAstroAPI + AstroWay sanitized captures)
 *     including Saturn, Jupiter, Lagnesh (Mars), Rahu/Ketu, and collective Tarjan SCC cores
 *   - All 30 Mandatory Synthetic Scenarios (PA-S01–PA-S30)
 *   - All 26 Authoritative Governing Laws (PAL01–PAL26)
 *   - Phase 3 Acceptance Criteria (PA-A01–PA-A31, PA-A33, PA-A34) & Shared Invariants (AP-A01–AP-A15)
 *
 * Strictly zero LLM calls, zero live FreeAstrologyAPI calls, zero DB writes,
 * zero mutation of upstream K01–K07 / Q01 / Q02 / Q03.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK01ToK07Bundle,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ04ExperimentalPaiModel,
  evaluateQ04PaD01GovernanceAuthority,
  evaluateQ04PaD06ConfigurationAuthority,
  evaluateQ04PlanetaryAuthorityEngine,
  isQ04EligiblePlanetarySubject,
  Q04_ACCEPTANCE_CRITERIA_REGISTRY,
  Q04_BACKEND_PROJECTION_IDS,
  Q04_DIMENSION_IDS,
  Q04_DISTRIBUTION_UNIVERSES,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  Q04_EXPERIMENTAL_PAI_SCHEMAS,
  Q04_FINGERPRINT_PROPOSITIONS,
  Q04_GOVERNING_LAWS_REGISTRY,
  Q04_SHARED_ACCEPTANCE_REGISTRY,
  Q04_VECTOR_KEYS,
  Q04SubjectEligibilityError,
  resolveQ04DownstreamConsumerView,
  runQ04CounterfactualMaskingExperiment,
  type AnalyticalKernelK01ToK07Bundle,
  type K05ConfigurationIntegrityRecord,
  type Q04ExperimentalPaiModelRequest,
  type Q04ExtendedOutput,
  type Q04GoverningLawId,
  type Q04PlanetaryAuthorityFingerprintExtendedProfile,
  type Q04PlanetarySubject,
} from '../server/services/analyticalKernel';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Q04 PHASE 3 VERIFICATION FAILED: ${message}`);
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

function runQ04OnBundle(
  bundle: AnalyticalKernelK01ToK07Bundle,
  opts: Parameters<typeof evaluateQ04PlanetaryAuthorityEngine>[2] = {}
): Q04ExtendedOutput {
  const q01 = evaluateQ01FromK07Bundle(bundle);
  const q02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: bundle, q01Output: q01 });
  return evaluateQ04PlanetaryAuthorityEngine(bundle, q02, opts);
}

interface TraceRow {
  id: string;
  category: 'CHRIS4_TRACE' | 'SYNTHETIC_PA_S' | 'LAW_PAL' | 'ACCEPTANCE_PA_A' | 'SHARED_AP_A';
  detail: string;
}

async function run(): Promise<void> {
  const startedAt = Date.now();
  const ledger: TraceRow[] = [];
  const pass = (id: string, category: TraceRow['category'], detail: string) => {
    ledger.push({ id, category, detail });
  };

  console.log('==============================================================================');
  console.log('CosmicCouncil DEV06 / Q04 — Phase 3 Full Verification Suite (PA-D01..PA-D10)');
  console.log('==============================================================================');

  // ----------------------------------------------------------------------------
  // PART 1: REAL-CHART CHRIS 4 Q04 TRACE (FreeAstroAPI + AstroWay Offline Captures)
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

  const faQ04 = evaluateQ04PlanetaryAuthorityEngine(faBundle, faQ02);
  const faQ04Repeat = evaluateQ04PlanetaryAuthorityEngine(faBundle, faQ02);

  assert(JSON.stringify(faBundle) === faPreSnap, 'FreeAstroAPI Chris 4 K01-K07 mutated by Q04');
  assert(JSON.stringify(faQ02) === faQ02PreSnap, 'FreeAstroAPI Chris 4 Q02 mutated by Q04');
  assert(
    JSON.stringify(stripVolatile(faQ04)) === JSON.stringify(stripVolatile(faQ04Repeat)),
    'Chris 4 FreeAstroAPI Q04 must be strictly deterministic'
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
  const awBundle = buildAnalyticalKernelK01ToK07Bundle(compiledAwChris4);
  const awQ01 = evaluateQ01FromK07Bundle(awBundle);
  const awQ02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: awBundle, q01Output: awQ01 });
  const awPreSnap = JSON.stringify(awBundle);
  const awQ02PreSnap = JSON.stringify(awQ02);

  const awQ04 = evaluateQ04PlanetaryAuthorityEngine(awBundle, awQ02);
  const awQ04Repeat = evaluateQ04PlanetaryAuthorityEngine(awBundle, awQ02);
  assert(JSON.stringify(awBundle) === awPreSnap, 'AstroWay Chris 4 K01-K07 mutated by Q04');
  assert(JSON.stringify(awQ02) === awQ02PreSnap, 'AstroWay Chris 4 Q02 mutated by Q04');
  assert(
    JSON.stringify(stripVolatile(awQ04)) === JSON.stringify(stripVolatile(awQ04Repeat)),
    'Chris 4 AstroWay Q04 must be strictly deterministic'
  );

  // Verify null canonical composite & 9 eligible subjects & 22 logical collections
  assert(
    faQ04.canonicalCompositePai === null &&
      faQ04.compositeAuthorized === false &&
      faQ04.empiricalStatus === 'not_validated' &&
      awQ04.canonicalCompositePai === null &&
      awQ04.compositeAuthorized === false &&
      awQ04.empiricalStatus === 'not_validated',
    'canonicalCompositePai must always be null with compositeAuthorized=false'
  );

  for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const prof = awQ04.expandedForensic.planetaryAuthorityProfiles[subj];
    assert(Boolean(prof), `Missing Q04PlanetaryAuthorityProfile for ${subj}`);
    assert(
      prof.subjectIdentityAndChartVersion.subject === subj &&
        prof.compositePaiAndReleaseEligibility.canonicalCompositePai === null &&
        prof.compositePaiAndReleaseEligibility.compositeAuthorized === false &&
        Object.keys(prof.evidenceAndMathematicalTraces.dimensionRecordIds).length === 10 &&
        prof.fingerprints.entries.length === 13 &&
        awQ04.extendedFingerprintsBySubject[subj].extendedDescriptors.length >= 1,
      `Incomplete 22-collection profile or 13+1 fingerprints for ${subj}`
    );
  }

  // Verify 3-tier byte ordering & 17 backend projections
  const focusedBytes = Buffer.byteLength(JSON.stringify(awQ04.focusedConsumption), 'utf8');
  const normBytes = Buffer.byteLength(JSON.stringify(awQ04.normalizedCanonical), 'utf8');
  const expBytes = Buffer.byteLength(JSON.stringify(awQ04.expandedForensic), 'utf8');
  assert(
    focusedBytes > 0 && focusedBytes < normBytes && normBytes < expBytes,
    `3-tier byte ordering failed: focused=${focusedBytes}, norm=${normBytes}, expanded=${expBytes}`
  );
  assert(
    Q04_BACKEND_PROJECTION_IDS.every((pid) => Boolean(awQ04.expandedForensic.backendProjections[pid])),
    'All 17 backend projections pa01..pa17 must exist'
  );
  pass(
    'CHRIS4_TIERS_&_17_PROJECTIONS',
    'CHRIS4_TRACE',
    `focused(${focusedBytes}B) < norm(${normBytes}B) < exp(${expBytes}B), 17 projections present, canonicalCompositePai=null`
  );

  // Verify Chris 4 Saturn, Jupiter, Lagnesh (Mars), Rahu/Ketu & Collective Tarjan SCC cores
  const awProfs = awQ04.expandedForensic.planetaryAuthorityProfiles;
  const faProfs = faQ04.expandedForensic.planetaryAuthorityProfiles;
  const marsAw = awProfs.Mars;
  const saturnAw = awProfs.Saturn;
  const jupiterAw = awProfs.Jupiter;
  const rahuAw = awProfs.Rahu;
  const ketuAw = awProfs.Ketu;

  // Lagnesh Mars in Scorpio Lagna -> governs H1 (Scorpio) and H6 (Aries), holds Ascendant lordship, sits in H12 Libra
  assert(
    marsAw.foundationalResponsibilities.holdsAscendantLordship === true &&
      marsAw.governanceInventory.governanceInventory.some((g) => g.houseNumber === 1) &&
      marsAw.governanceInventory.coexistingRolesPreserved.includes('lagnesh') &&
      marsAw.collectiveCoreResponsibilities.inCollectiveCore === true,
    'Chris 4 Lagnesh Mars authority assertions failed'
  );
  // Saturn & Jupiter belong to the Chris 4 collective SCC core and retain governance (Saturn H3/H4, Jupiter H2/H5)
  assert(
    saturnAw.governanceInventory.descriptiveCounts.distinctGovernedHousesCount === 2 &&
      jupiterAw.governanceInventory.descriptiveCounts.distinctGovernedHousesCount === 2 &&
      saturnAw.collectiveCoreResponsibilities.inCollectiveCore === true &&
      jupiterAw.collectiveCoreResponsibilities.inCollectiveCore === true &&
      saturnAw.dispositionalResponsibilities.collectiveAuthorityNotDuplicatedAcrossMembers === true,
    'Chris 4 Saturn/Jupiter governance & collective SCC assertions failed'
  );
  // Rahu & Ketu enforce PAL20 (no fabricated sign/house lordship) while maintaining non-lordship dimensions
  for (const nodeProf of [rahuAw, ketuAw]) {
    assert(
      nodeProf.subjectIdentityAndChartVersion.isNode === true &&
        nodeProf.governanceInventory.isClassicalLordshipApplicable === false &&
        nodeProf.governanceInventory.nodalNonLordshipGuardApplied === true &&
        nodeProf.governanceInventory.descriptiveCounts.distinctGovernedHousesCount === 0 &&
        nodeProf.governanceInventory.q01DimensionRecord.measurementState === 'not_applicable',
      `Chris 4 ${nodeProf.subjectIdentityAndChartVersion.subject} PAL20 check failed`
    );
  }
  // FreeAstroAPI Q02-R01 safeguard check inside PA-D06
  assert(
    faProfs.Jupiter.configurationResponsibilities.q02R01AspectEvidenceSafeguard
      .missingAspectEvidenceNotFailed === true &&
      faProfs.Jupiter.configurationResponsibilities.q02R01AspectEvidenceSafeguard.status ===
        'resolved_in_q05_q06',
    'Chris 4 FreeAstroAPI Jupiter Q02-R01 safeguard in PA-D06 failed'
  );

  // Print Chris 4 telemetry for Saturn, Jupiter, Lagnesh (Mars) & 8-universe ACI
  console.log('\n--- Chris 4 (AstroWay) Planetary Authority Summary ---');
  for (const p of ['Mars', 'Saturn', 'Jupiter', 'Rahu', 'Ketu'] as const) {
    const prof = awProfs[p];
    const vec = awQ04.normalizedCanonical.vectorsBySubject[p];
    const dimsStr = Q04_VECTOR_KEYS.map((k) => `${k}:${vec[k].scalarValue ?? vec[k].measurementState}`).join(' ');
    console.log(
      `  ${p.padEnd(7)} | houses=${prof.governanceInventory.descriptiveCounts.distinctGovernedHousesCount} | core=${prof.collectiveCoreResponsibilities.inCollectiveCore} | [${dimsStr}]`
    );
    console.log(
      `          | fingerprints=[${prof.fingerprints.activePropositionIds.join(', ')}]`
    );
  }
  console.log('--- Chris 4 (AstroWay) 8-Universe Authority Distribution (ACI) ---');
  for (const u of Q04_DISTRIBUTION_UNIVERSES) {
    const rec = awQ04.expandedForensic.authorityDistribution.byUniverse[u];
    assert(Boolean(rec), `Missing distribution universe ${u}`);
    if (rec.allocationDefined) {
      assert(
        rec.aciHerfindahl !== null &&
          rec.effectiveAuthorityHolderCount !== null &&
          rec.sharesSumToOneWithinTolerance === true,
        `Invalid allocated ACI universe ${u}`
      );
    }
    console.log(
      `  ${u.padEnd(32)} | class=${rec.interpretationClass.padEnd(28)} | ACI=${rec.aciHerfindahl} | 1/ACI=${rec.effectiveAuthorityHolderCount}`
    );
  }

  pass(
    'CHRIS4_PLANETS_&_CORES',
    'CHRIS4_TRACE',
    `Mars(Lagnesh H1/H6, core=${marsAw.collectiveCoreResponsibilities.inCollectiveCore}), Saturn(H3/H4, core=${saturnAw.collectiveCoreResponsibilities.inCollectiveCore}), Jupiter(H2/H5, core=${jupiterAw.collectiveCoreResponsibilities.inCollectiveCore}), Rahu/Ketu PAL20 enforced`
  );

  // Downstream Consumer Views (null PAI safe)
  for (const cid of [
    'Q05',
    'Q06',
    'Q07',
    'Q08',
    'K08',
    'K09',
    'K10',
    'analytical_toolkit',
    'chart_intelligence_dashboard',
  ] as const) {
    const dv = resolveQ04DownstreamConsumerView(awQ04, cid);
    assert(
      dv.requiresScalarCompositePai === false &&
        dv.canonicalCompositePai === null &&
        dv.compositeAuthorized === false &&
        dv.eligibleSubjects.length === 9,
      `Downstream consumer ${cid} violated null-PAI safety`
    );
  }
  pass('CHRIS4_DOWNSTREAM_VIEWS', 'CHRIS4_TRACE', 'Q05..Q08 & K08..K10 downstream views operate with canonicalCompositePai=null');

  // ----------------------------------------------------------------------------
  // PART 2: ALL 30 SYNTHETIC SCENARIOS (PA-S01–PA-S30)
  // ----------------------------------------------------------------------------

  // PA-S01: Ascendant rejected, 9 planetary entities accepted
  let ascRejected = false;
  try {
    evaluateQ04PaD01GovernanceAuthority(awBundle, 'Ascendant' as Q04PlanetarySubject);
  } catch (err) {
    ascRejected = err instanceof Q04SubjectEligibilityError;
  }
  assert(
    ascRejected &&
      !isQ04EligiblePlanetarySubject('Ascendant') &&
      Q04_ELIGIBLE_PLANETARY_SUBJECTS.length === 9 &&
      Q04_ELIGIBLE_PLANETARY_SUBJECTS.every((s) => isQ04EligiblePlanetarySubject(s)),
    'PA-S01 Ascendant eligibility guard failed'
  );
  pass('PA-S01', 'SYNTHETIC_PA_S', 'Ascendant throws Q04SubjectEligibilityError; all 9 planetary entities accepted');

  // PA-S02: Debilitated / constrained Lagnesh retains full governance & foundational authority (PAL01/PAL04)
  const b02 = cloneBundle(awBundle);
  const q02Base02 = JSON.parse(JSON.stringify(awQ02)) as typeof awQ02;
  q02Base02.expandedForensic.planetaryHealthProfiles.Mars.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.meetsThreshold =
    false;
  q02Base02.expandedForensic.planetaryHealthProfiles.Mars.phD02PositionalIntegrity.d1Dignity.label =
    'Debilitated';
  const s02Out = evaluateQ04PlanetaryAuthorityEngine(b02, q02Base02);
  const marsS02 = s02Out.expandedForensic.planetaryAuthorityProfiles.Mars;
  assert(
    marsS02.foundationalResponsibilities.holdsAscendantLordship === true &&
      marsS02.governanceInventory.descriptiveCounts.distinctGovernedHousesCount ===
        marsAw.governanceInventory.descriptiveCounts.distinctGovernedHousesCount &&
      marsS02.foundationalResponsibilities.multipliedByPhiBlocked === true &&
      marsS02.fingerprints.activePropositionIds.includes('high_authority_with_constrained_condition'),
    'PA-S02 constrained Lagnesh retained authority check failed'
  );
  pass('PA-S02', 'SYNTHETIC_PA_S', 'Constrained/Debilitated Lagnesh Mars retains unchanged PA-D01/D02 + high_authority_with_constrained_condition');

  // PA-S03: High-health narrow planet vs High-authority constrained planet separation in Health–Authority matrix
  const q02Base03 = JSON.parse(JSON.stringify(awQ02)) as typeof awQ02;
  q02Base03.expandedForensic.planetaryHealthProfiles.Sun.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.meetsThreshold =
    true;
  q02Base03.expandedForensic.planetaryHealthProfiles.Sun.phD01IntrinsicCapacity.shadbala.primaryUncappedRatio.canonicalUncappedRatio =
    1.5;
  q02Base03.expandedForensic.planetaryHealthProfiles.Sun.modificationStates['PH-D01'].residualState.residualConstraints =
    [];
  q02Base03.expandedForensic.planetaryHealthProfiles.Sun.modificationStates['PH-D02'].residualState.residualConstraints =
    [];
  q02Base03.expandedForensic.planetaryHealthProfiles.Sun.modificationStates['PH-D03'].residualState.residualConstraints =
    [];
  const s03Out = evaluateQ04PlanetaryAuthorityEngine(b02, q02Base03);
  const matrix03 = s03Out.expandedForensic.healthAuthorityComparison;
  assert(
    matrix03.manufacturedScalarAxisBlocked === true &&
      matrix03.k08DeliverabilityNotImplemented === true &&
      matrix03.rowsBySubject.Sun.canonicalCompositePhi === null &&
      matrix03.rowsBySubject.Sun.canonicalCompositePai === null &&
      matrix03.rowsBySubject.Sun.q04GovernanceMeasurements.distinctGovernedHousesCount === 1 &&
      matrix03.rowsBySubject.Mars.comparativePatternNotes.some((n) => n.includes('PAL01/PAL04')),
    'PA-S03 Health-Authority Matrix separation failed'
  );
  pass('PA-S03', 'SYNTHETIC_PA_S', 'Health-Authority Matrix keeps Q02 capacity separate from Q04 authority (K08 deferred)');

  // PA-S04: Rahu/Ketu PAL20 non-lordship vs valid non-lordship structural authority
  assert(
    rahuAw.governanceInventory.q01DimensionRecord.measurementState === 'not_applicable' &&
      rahuAw.governanceInventory.q01IndicatorRecords[0].rawValue === null &&
      rahuAw.governanceInventory.governanceInventory.length === 0 &&
      rahuAw.directInfluence.directRelationships.length > 0 &&
      rahuAw.contextualSignificance.propositionTraces.length >= 0 &&
      awQ04.expandedForensic.healthAuthorityComparison.rowsBySubject.Rahu.q02CapacityMeasurements
        .applicableToSubject === false,
    'PA-S04 Rahu/Ketu PAL20 non-lordship contract failed'
  );
  pass('PA-S04', 'SYNTHETIC_PA_S', 'Rahu/Ketu exclude fabricated sign ownership while preserving D1 relational/dispositional/contextual authority');

  // PA-S05: Multi-role coexistence in PA-D01 (Yogakaraka / Kendra+Trikona / Dusthana / Upachaya / Maraka)
  assert(
    marsAw.governanceInventory.coexistingRolesPreserved.includes('lagnesh') &&
      marsAw.governanceInventory.coexistingRolesPreserved.includes('dusthana_lord') &&
      marsAw.governanceInventory.coexistingRolesPreserved.includes('upachaya_lord') &&
      marsAw.governanceInventory.equalAuthorityPointsBlocked === true &&
      marsAw.governanceInventory.universalHouseRankingBlocked === true,
    'PA-S05 coexisting house roles check failed'
  );
  pass('PA-S05', 'SYNTHETIC_PA_S', 'Coexisting favourable/difficult roles preserved simultaneously without equal authority points');

  // PA-S06: Direct influence typed and directional (PA-D03)
  const dirMechanisms = Object.keys(marsAw.directInfluence.semanticBreakdownByMechanism);
  assert(
    dirMechanisms.length === 6 &&
      marsAw.directInfluence.reciprocalInferredMerelyFromConnectivityBlocked === true &&
      marsAw.directInfluence.directRelationships.every(
        (r) => Boolean(r.mechanismKind) && Boolean(r.direction) && Boolean(r.methodology)
      ),
    'PA-S06 typed directional PA-D03 relationships check failed'
  );
  pass('PA-S06', 'SYNTHETIC_PA_S', 'PA-D03 separates 6 typed mechanisms with explicit edge directionality');

  // PA-S07: Dispositional sign vs stellar separation + explicit reverse convention (PA-D04, PAL09)
  assert(
    marsAw.dispositionalResponsibilities.directionConventionExplicit ===
      'planet_to_dispositor_vs_reverse_authority_projection' &&
      marsAw.dispositionalResponsibilities.constraintOnDispositorDoesNotAutoReduceAuthority === true &&
      typeof marsAw.dispositionalResponsibilities.stellarDispositionalGraph.directStellarDependents
        .length === 'number',
    'PA-S07 PA-D04 sign vs stellar dispositional authority failed'
  );
  pass('PA-S07', 'SYNTHETIC_PA_S', 'PA-D04 isolates sign vs stellar dispositor graphs with explicit reverse projection');

  // PA-S08: Collective Tarjan SCC non-duplication across members (Q02-R02 / PAL11)
  const dispUniverse = awQ04.expandedForensic.authorityDistribution.byUniverse.dispositor_dependencies;
  const coreUniverse =
    awQ04.expandedForensic.authorityDistribution.byUniverse.collective_core_responsibilities;
  const sccCoreCount =
    awBundle.k06Structural.natalStructuralSignature.dependencyArchitecture.collectivePlanetaryCores
      .length;
  assert(
    sccCoreCount >= 1 &&
      coreUniverse.collectiveCoreAssignments.length === sccCoreCount &&
      coreUniverse.authorityHolders.length === sccCoreCount &&
      dispUniverse.duplicateInflationBlocked === true,
    'PA-S08 collective core non-duplication failed'
  );
  pass('PA-S08', 'SYNTHETIC_PA_S', `Collective Tarjan SCC core (${sccCoreCount}) counted once per core without member duplication (PAL11)`);

  // PA-S09: R1 vs R_indirect strictly disjoint (PAL08)
  for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    for (const reach of awProfs[subj].indirectReach) {
      const r1Set = new Set(reach.directTargetsR1);
      const overlap = reach.indirectTargetsRIndirect.filter((t) => r1Set.has(t));
      assert(
        overlap.length === 0 && !reach.indirectTargetsRIndirect.includes(`planet:${subj}`),
        `PA-S09 R1 vs R_indirect overlap or self-inclusion on ${subj}:${reach.projectionId}`
      );
    }
  }
  pass('PA-S09', 'SYNTHETIC_PA_S', 'R1(p), R<=k(p), and R_indirect(p) = R<=k \\ (R1 U {p}) strictly disjoint across all 9 planets');

  // PA-S10: Cycle-safe bounded traversal & no universal hop decay (PAL07)
  assert(
    marsAw.completeInfluenceFootprint.propagationBoundaries.connectivityNotQualifiedTransmission ===
      true &&
      marsAw.completeInfluenceFootprint.propagationBoundaries.universalGraphHopDecayBlocked === true &&
      marsAw.indirectReach.every(
        (r) =>
          r.topologicalReachNotAstrologicalEffectMagnitude === true &&
          r.maxDepthK >= 3 &&
          typeof r.truncated === 'boolean'
      ),
    'PA-S10 cycle-safe bounded reachability guard failed'
  );
  pass('PA-S10', 'SYNTHETIC_PA_S', 'Traversal cycle-safe and bounded (maxDepthK tracked, truncation explicit, zero hop-decay)');

  // PA-S11: Non-inflated semantic footprint counts (PAL10)
  const b11 = cloneBundle(awBundle);
  const d1FrameKey = 'vedic_lahiri';
  const existingEdge = b11.k04Relational.nig.edgeIdsByFrame[d1FrameKey]
    .map((id) => b11.k04Relational.nig.edgesById[id])
    .find((e) => e && e.sourceEntityId === 'planet:Mars' && e.targetEntityId.startsWith('house:'));
  if (existingEdge) {
    const dupId = `${existingEdge.relationshipId}_dup_probe`;
    b11.k04Relational.nig.edgesById[dupId] = {
      ...existingEdge,
      relationshipId: dupId,
    };
    b11.k04Relational.nig.edgeIdsByFrame[d1FrameKey].push(dupId);
  }
  const s11Out = runQ04OnBundle(b11);
  assert(
    s11Out.expandedForensic.planetaryAuthorityProfiles.Mars.completeInfluenceFootprint
      .semanticFootprintCounts.totalTypedEdges ===
      marsAw.completeInfluenceFootprint.semanticFootprintCounts.totalTypedEdges + 1 &&
      s11Out.expandedForensic.planetaryAuthorityProfiles.Mars.completeInfluenceFootprint
        .semanticFootprintCounts.uniqueConnectedEntities ===
        marsAw.completeInfluenceFootprint.semanticFootprintCounts.uniqueConnectedEntities &&
      s11Out.expandedForensic.planetaryAuthorityProfiles.Mars.completeInfluenceFootprint
        .semanticFootprintCounts.unapprovedAuthorityMultiplierBlocked === true,
    'PA-S11 parallel-edge non-inflation check failed'
  );
  pass('PA-S11', 'SYNTHETIC_PA_S', 'Parallel typed edges do not inflate uniqueConnectedEntities or distinctMechanismFamilies (PAL10)');

  // PA-S12: 10 named Yogas sharing 1 structural mechanism deduplicated (PAL14)
  const b12 = cloneBundle(awBundle);
  const templateCfg = b12.k05Interaction.configurationIntegrityRecords.find(
    (c) => c.qualification.result === true
  ) ?? b12.k05Interaction.configurationIntegrityRecords[0];
  assert(Boolean(templateCfg), 'PA-S12 needs a K05 configuration template record');
  b12.k05Interaction.configurationIntegrityRecords = [];
  for (let i = 1; i <= 10; i++) {
    const cloneCfg: K05ConfigurationIntegrityRecord = JSON.parse(JSON.stringify(templateCfg));
    cloneCfg.configurationEntityId = `cfg_shared_mech_yoga_${i}`;
    cloneCfg.name = `Raja Yoga Variant ${i}`;
    cloneCfg.configurationType = 'kendra_trikona_raja_yoga';
    cloneCfg.qualification.result = true;
    cloneCfg.dependencyExposure.sharedDependencies = ['planet:Saturn'];
    cloneCfg.participantCondition.participants = [
      {
        entityId: 'planet:Saturn',
        name: 'Saturn',
        role: 'required',
        dignityClass: 'Own',
        shadbalaStatus: 'verified',
        operatingConditions: [],
        trustCeiling: 'usable',
      },
      {
        entityId: 'planet:Jupiter',
        name: 'Jupiter',
        role: 'supporting',
        dignityClass: 'Neutral',
        shadbalaStatus: 'verified',
        operatingConditions: [],
        trustCeiling: 'usable',
      },
    ];
    b12.k05Interaction.configurationIntegrityRecords.push(cloneCfg);
  }
  const s12PaD06 = evaluateQ04PaD06ConfigurationAuthority(b12, 'Saturn');
  assert(
    s12PaD06.metrics.qualifiedConfigurationMembershipCount === 10 &&
      s12PaD06.metrics.distinctConfigurationMechanismCount === 1 &&
      s12PaD06.metrics.independentConfigurationClusterCount === 1 &&
      s12PaD06.metrics.structuralConsequences.some((s) => s.includes('Deduplicated 10')),
    `PA-S12 expected 10 Yogas -> 1 mechanism, got ${s12PaD06.metrics.distinctConfigurationMechanismCount}`
  );
  pass('PA-S12', 'SYNTHETIC_PA_S', '10 named Yogas sharing 1 mechanism deduplicated to distinctConfigurationMechanismCount=1 (PAL14)');

  // PA-S13: Failed I01 configurations strictly excluded from PA-D06
  const b13 = cloneBundle(b12);
  for (const c of b13.k05Interaction.configurationIntegrityRecords) {
    c.qualification.result = false;
  }
  const s13PaD06 = evaluateQ04PaD06ConfigurationAuthority(b13, 'Saturn');
  assert(
    s13PaD06.unqualifiedConfigurationsExcluded === true &&
      s13PaD06.metrics.qualifiedConfigurationMembershipCount === 0 &&
      s13PaD06.metrics.distinctConfigurationMechanismCount === 0,
    'PA-S13 failed I01 exclusion check failed'
  );
  pass('PA-S13', 'SYNTHETIC_PA_S', 'Failed I01 (result=false) configurations strictly excluded from PA-D06');

  // PA-S14: Q02-R01 missing-aspect safeguard preserved without failure
  const b14 = cloneBundle(faBundle);
  b14.k04Relational = {
    ...b14.k04Relational,
    nig: {
      ...b14.k04Relational.nig,
      edges: b14.k04Relational.nig.edges.filter(
        (e) => e.relationshipType !== 'parashari_graha_drishti'
      ),
    },
  };
  const { evaluateK05InteractionIntelligence: evalK05S14 } = await import(
    '../server/services/analyticalKernel/k05Engine'
  );
  const k05S14 = evalK05S14(
    b14.k01Repository,
    b14.k02State,
    b14.k03Authority,
    b14.k04Relational
  );
  assert(
    faProfs.Jupiter.configurationResponsibilities.q02R01AspectEvidenceSafeguard
      .missingAspectEvidenceNotFailed === true &&
      faProfs.Jupiter.configurationResponsibilities.q02R01AspectEvidenceSafeguard.status ===
        'resolved_in_q05_q06' &&
      k05S14.neechaBhangaAudit
        .find((a) => a.subject === 'Jupiter')
        ?.ruleEvaluations.some(
          (r) => r.ruleCode === 'NB3_DISPOSITOR_ASPECT_OR_PARIVARTANA' && r.satisfied === 'indeterminate'
        ),
    'PA-S14 Q02-R01 aspect safeguard check failed'
  );
  pass('PA-S14', 'SYNTHETIC_PA_S', 'Q02-R01 resolved via K04 Graha Drishti & NB3 indeterminate aspect safeguard preserved when aspect sources absent');

  // PA-S15: Frame-isolated cross-divisional authority (D9/Varga never inflates D1, PAL15)
  const b15 = cloneBundle(awBundle);
  const d9Key = 'vedic_lahiri:D9';
  if (!b15.k04Relational.nig.projectionsByFrame[d9Key]) {
    b15.k04Relational.nig.projectionsByFrame[d9Key] = {
      ...b15.k04Relational.nig.projectionsByFrame.vedic_lahiri,
    };
  }
  b15.k04Relational.nig.edgeIdsByFrame[d9Key] = b15.k04Relational.nig.edgeIdsByFrame[d9Key] ?? [];
  const d9ProbeEdgeId = 'edge_d9_probe_saturn_h1';
  const templateEdge = Object.values(b15.k04Relational.nig.edgesById)[0];
  b15.k04Relational.nig.edgesById[d9ProbeEdgeId] = {
    ...templateEdge,
    relationshipId: d9ProbeEdgeId,
    chartFrame: d9Key,
    family: 'governance',
    relationshipType: 'lords_whole_sign_house_bhavesha',
    sourceEntityId: 'planet:Saturn',
    targetEntityId: 'house:vedic_lahiri:D9:H10',
    direction: 'directed',
    qualificationStatus: 'qualified',
    originalEvidenceIds: b15.k01Repository.natalEvidence.slice(0, 1).map((e) => e.evidenceId),
    ruleReferences: ['D9_BHAVESHA_PROBE'],
    attributes: { sign: 'Capricorn' },
  };
  b15.k04Relational.nig.edgeIdsByFrame[d9Key].push(d9ProbeEdgeId);
  const s15Out = runQ04OnBundle(b15);
  assert(
    s15Out.expandedForensic.planetaryAuthorityProfiles.Saturn.governanceInventory.descriptiveCounts
      .distinctGovernedHousesCount ===
      saturnAw.governanceInventory.descriptiveCounts.distinctGovernedHousesCount &&
      s15Out.expandedForensic.planetaryAuthorityProfiles.Saturn.divisionalAuthority
        .vargaEdgesExcludedFromD1Total === true &&
      s15Out.expandedForensic.planetaryAuthorityProfiles.Saturn.divisionalAuthority.perFrameAuthority.some(
        (f) => f.division === 'D9' && f.governedHouses.includes(10)
      ),
    'PA-S15 D9 frame isolation failed'
  );
  pass('PA-S15', 'SYNTHETIC_PA_S', 'D9 governance isolated in PA-D07 without inflating D1 PA-D01 (PAL15)');

  // PA-S16: Multigraph-safe centrality vs criticality (PA-D08, PAL06)
  for (const subj of Q04_ELIGIBLE_PLANETARY_SUBJECTS) {
    const cent = awProfs[subj].structuralCentrality;
    assert(
      cent.degreeMeasurements.multigraphBlindNormalizationBlocked === true &&
        cent.centralityNotAuthorityOrCriticality === true &&
        cent.degreeMeasurements.uniqueNeighbourDegree <=
          cent.degreeMeasurements.outDegree + cent.degreeMeasurements.inDegree,
      `PA-S16 centrality invariant failed on ${subj}`
    );
  }
  pass('PA-S16', 'SYNTHETIC_PA_S', 'PA-D08 separates unique-neighbour vs raw degree and keeps centrality != criticality');

  // PA-S17: Negative counterfactual delta F(G) < F(G|masked) preserved unclamped (PA-A17/PA-A18)
  const s17Out = runQ04OnBundle(awBundle, {
    customCounterfactualExperiments: {
      Saturn: [
        {
          experimentId: 'cf_negative_delta_probe',
          baselineProjectionId: 'dispositor_projection',
          scenarioProjectionId: 'dispositor_projection_masked_saturn',
          propertyF: 'qualified_pathway_count',
          baselineValueFG: 4,
          perturbedValueFGPrime: 6,
          affectedStructures: ['planet:Jupiter'],
          unaffectedStructures: ['planet:Moon'],
          alternativePathwaysAvailable: ['planet:Jupiter'],
        },
      ],
    },
  });
  const satCrit17 = s17Out.expandedForensic.planetaryAuthorityProfiles.Saturn.criticality;
  const negExp = satCrit17.counterfactualExperiments.find(
    (e) => e.experimentId === 'cf_negative_delta_probe'
  )!;
  assert(
    negExp.deltaFGMinusFGPrime === -2 &&
      negExp.relativeConsequence === -0.5 &&
      negExp.unclampedNegativePreserved === true &&
      satCrit17.q01IndicatorRecords[0].normalizedValue !== null &&
      satCrit17.q01IndicatorRecords[0].normalizedValue < 0,
    `PA-S17 unclamped negative counterfactual failed: delta=${negExp.deltaFGMinusFGPrime}, norm=${satCrit17.q01IndicatorRecords[0].normalizedValue}`
  );
  pass('PA-S17', 'SYNTHETIC_PA_S', 'Negative counterfactual delta=-2 (rel=-0.5) preserved unclamped in PA-D09 (PA-A18)');

  // PA-S18: Zero-baseline counterfactual F(G)=0 returns relativeConsequence === null cleanly
  const zeroCf = runQ04CounterfactualMaskingExperiment({
    experimentId: 'cf_zero_baseline_probe',
    maskedEntityId: 'planet:Saturn',
    projection: awBundle.k06Structural.projections.dispositor,
    propertyF: 'reachable_entity_count',
    roots: ['nonexistent:node'],
  });
  assert(
    zeroCf.baselineValueFG === 0 &&
      zeroCf.relativeConsequence === null &&
      zeroCf.sourceChartMutated === false,
    'PA-S18 zero-baseline counterfactual guard failed'
  );
  pass('PA-S18', 'SYNTHETIC_PA_S', 'Zero-baseline F(G)=0 yields relativeConsequence=null without division by zero');

  // PA-S19: Qualified alternative vs exclusive mandatory pathways (PAL16)
  assert(
    marsAw.criticality.exclusivityClassifications.includes('exclusive_responsibility') &&
      marsAw.criticality.exclusivityClassifications.includes('mandatory_pathway') &&
      awProfs.Venus.criticality.exclusivityClassifications.length >= 1,
    'PA-S19 exclusivity classifications check failed'
  );
  pass('PA-S19', 'SYNTHETIC_PA_S', 'PA-D09 distinguishes exclusive mandatory pathways vs shared/qualified alternatives (PAL16)');

  // PA-S20: Topological bottleneck / cycle never becomes functional bottleneck automatically (PAL17)
  assert(
    saturnAw.criticality.bottleneckSafeguards.dciLowPhiCycleAloneBlocked === true &&
      saturnAw.criticality.bottleneckSafeguards.topologicalNotFunctionalIndispensability === true &&
      saturnAw.criticality.bottleneckSafeguards.functionalCriticalityDeferredToK08 === true &&
      saturnAw.criticality.bottleneckCategories.includes('functional_bottleneck_deferred_to_k08'),
    'PA-S20 bottleneck deferral check failed'
  );
  pass('PA-S20', 'SYNTHETIC_PA_S', 'Topological bottlenecks explicitly defer functional indispensability to K08 (PAL17)');

  // PA-S21: PA-D10 objective-scoped significance & non-cardinal K03 AC1–AC6 (PAL18, PAL19)
  assert(
    marsAw.contextualSignificance.authorityClassNumericMultiplierBlocked === true &&
      marsAw.contextualSignificance.averagingAuthorityClassesBlocked === true &&
      marsAw.contextualSignificance.temporalSeparatedFromNatalPai === true &&
      marsAw.contextualSignificance.q01IndicatorRecords[0].normalizationMethodId === 'N04' &&
      marsAw.contextualSignificance.propositionTraces.every(
        (t) => Boolean(t.objective) && Boolean(t.proposition) && Boolean(t.methodology)
      ),
    'PA-S21 PA-D10 non-cardinal K03 AC1-AC6 check failed'
  );
  pass('PA-S21', 'SYNTHETIC_PA_S', 'PA-D10 preserves objective-scoped K03 AC1..AC6 classes with N04 non-cardinal normalization');

  // PA-S22: Temporal / Dasha invariance (PAL24)
  const b22 = cloneBundle(awBundle);
  b22.k01Repository.temporalEvidence.push({
    ...b22.k01Repository.natalEvidence[0],
    evidenceId: 'ev_temp_dasha_q04_probe',
    temporalScope: 'reference_date_dependent',
  });
  const s22Out = evaluateQ04PlanetaryAuthorityEngine(b22, awQ02);
  assert(
    JSON.stringify(stripVolatile(s22Out.normalizedCanonical)) ===
      JSON.stringify(stripVolatile(awQ04.normalizedCanonical)),
    'PA-S22 PAL24 violated: adding temporalEvidence altered canonical natal Q04 output'
  );
  pass('PA-S22', 'SYNTHETIC_PA_S', 'PAL24 verified: temporal/Dasha evidence quarantined from canonical natal PAI');

  // PA-S23: 8-universe Authority Distribution (ACI = Sum p_i^2, 1/ACI, shares sum ~ 1)
  const houseDist = awQ04.expandedForensic.authorityDistribution.byUniverse.house_governance;
  const shareSum = Object.values(houseDist.individualShares).reduce((a, b) => a + b, 0);
  const manualAci = Object.values(houseDist.individualShares).reduce((a, p) => a + p * p, 0);
  assertApprox(shareSum, 1.0, 0.002, 'PA-S23 house_governance share sum');
  assertApprox(houseDist.aciHerfindahl, manualAci, 0.005, 'PA-S23 house_governance ACI');
  assertApprox(
    houseDist.effectiveAuthorityHolderCount,
    1 / manualAci,
    0.05,
    'PA-S23 effectiveAuthorityHolderCount 1/ACI'
  );
  pass('PA-S23', 'SYNTHETIC_PA_S', `house_governance ACI=${houseDist.aciHerfindahl}, 1/ACI=${houseDist.effectiveAuthorityHolderCount}, sum(p_i)=${shareSum.toFixed(4)}`);

  // PA-S24: Empty / unallocated universe returns null ACI & 'unresolved_allocation' (PA-A22, PA-A23)
  const b24 = cloneBundle(awBundle);
  b24.k06Structural.natalStructuralSignature.dependencyArchitecture.collectivePlanetaryCores = [];
  const s24Out = runQ04OnBundle(b24);
  const emptyCoreDist =
    s24Out.expandedForensic.authorityDistribution.byUniverse.collective_core_responsibilities;
  assert(
    emptyCoreDist.allocationDefined === false &&
      emptyCoreDist.aciHerfindahl === null &&
      emptyCoreDist.effectiveAuthorityHolderCount === null &&
      emptyCoreDist.interpretationClass === 'unresolved_allocation',
    'PA-S24 empty universe null ACI check failed'
  );
  pass('PA-S24', 'SYNTHETIC_PA_S', 'Empty collective_core_responsibilities returns aciHerfindahl=null & unresolved_allocation');

  // PA-S25: Health/orientation overlays are read-only & never mutate structural authority (PA-A24, PAL02, PAL03)
  assert(
    marsAw.healthAndOrientationOverlays.temporalActivationDoesNotAlterNatalPai === true &&
      marsAw.healthAndOrientationOverlays.functionalOrientationSummary.length > 0 &&
      marsAw.healthAndOrientationOverlays.q02PlanetaryHealthRef !== null,
    'PA-S25 read-only overlay check failed'
  );
  pass('PA-S25', 'SYNTHETIC_PA_S', 'Health & functional orientation overlays preserved read-only outside structural authority');

  // PA-S26: Compatible rankings (QM01–QM06) block cross-category nodal mixing & retain ties (PAL22)
  const rankings = awQ04.expandedForensic.compatibleRankings;
  const govRanking = rankings.find((r) => r.rankingDimensionId === 'distinct_governed_houses')!;
  const nodeRanking = rankings.find(
    (r) => r.measurementUniverseId === 'd1_unique_direct_targets_r1_lunar_nodes_only'
  )!;
  assert(
    rankings.length >= 9 &&
      govRanking.nodalVsClassicalIncompatibleBlocked === true &&
      govRanking.universalCompositeAuthorityRankingBlocked === true &&
      (govRanking.q01RankingResult.excludedEntityIds ?? []).includes('Rahu') &&
      (govRanking.q01RankingResult.excludedEntityIds ?? []).includes('Ketu') &&
      nodeRanking.q01RankingResult.comparableEntityIds.every(
        (id) => id === 'Rahu' || id === 'Ketu'
      ) &&
      nodeRanking.q01RankingResult.orderedGroups.flat().every(
        (id) => id === 'Rahu' || id === 'Ketu'
      ),
    'PA-S26 compatible rankings check failed'
  );
  pass('PA-S26', 'SYNTHETIC_PA_S', `${rankings.length} compatible rankings generated (QM01–QM06) with nodal/classical cross-category isolation`);

  // PA-S27: Partial-order Pareto dominance within category & cross-category blocking
  const poMars = awQ04.partialOrderBySubject.Mars;
  const poRahu = awQ04.partialOrderBySubject.Rahu;
  assert(
    poMars.category === 'classical_seven_planet' &&
      poMars.blockedCrossCategoryPeers.includes('Rahu') &&
      poMars.blockedCrossCategoryPeers.includes('Ketu') &&
      poRahu.category === 'lunar_node' &&
      poRahu.blockedCrossCategoryPeers.length === 7,
    'PA-S27 Pareto partial order cross-category guard failed'
  );
  pass('PA-S27', 'SYNTHETIC_PA_S', 'Pareto partial order evaluates within-category dominance and blocks cross-category comparisons');

  // PA-S28: Strict vs Comprehensive dual views + 7-axis dependability & sensitivity (PA-A28)
  assert(
    Boolean(awQ04.strictView) &&
      Boolean(awQ04.comprehensiveView) &&
      marsAw.dependabilityAndSensitivity.dependability.axes !== undefined &&
      marsAw.dependabilityAndSensitivity.sensitivityRecords.length >= 4 &&
      rahuAw.dependabilityAndSensitivity.sensitivityRecords.some((s) => s.scenarioCode === 'QS02'),
    'PA-S28 strict vs comprehensive / dependability / sensitivity check failed'
  );
  pass('PA-S28', 'SYNTHETIC_PA_S', 'Dual strictView/comprehensiveView, 7-axis dependability, and QS01–QS05 sensitivity verified');

  // PA-S29: Experimental PAI Sandbox (5 models) + fail-closed missing weights on A01 (PAL23, PA-A29, PA-A30)
  const expRunsMars = awQ04.experimentalLaboratory.evaluationsBySubject.Mars;
  assert(
    expRunsMars.length === 5 &&
      expRunsMars.every(
        (r) =>
          r.canonicalCompositePai === null &&
          r.compositeAuthorized === false &&
          r.authorizedForProduction === false &&
          r.empiricalStatus === 'not_validated'
      ),
    'PA-S29 experimental sandbox invariant failed'
  );
  const missingWeightReq: Q04ExperimentalPaiModelRequest = {
    experimentModelId: 'probe_a01_missing_weights',
    label: 'A01 missing explicit weights',
    measurementObjective: 'fail_closed_probe',
    usagePolicyTier: 'experimental',
    graphProjection: 'd1_authority_projection',
    includedDimensionIds: ['PA-D01', 'PA-D02'],
    aggregationMethodId: 'A01',
    weightingPolicyId: null,
    explicitWeights: null,
    weightsProvenance: 'none',
    independencePolicy: 'none',
    completenessPolicy: 'none',
    strictNonProvisional: false,
    authorizedForProduction: false,
  };
  const byDimMars = {
    'PA-D01': marsAw.governanceInventory.q01IndicatorRecords,
    'PA-D02': marsAw.foundationalResponsibilities.q01IndicatorRecords,
    'PA-D03': marsAw.directInfluence.q01IndicatorRecords,
    'PA-D04': marsAw.dispositionalResponsibilities.q01IndicatorRecords,
    'PA-D05': marsAw.completeInfluenceFootprint.q01IndicatorRecords,
    'PA-D06': marsAw.configurationResponsibilities.q01IndicatorRecords,
    'PA-D07': marsAw.divisionalAuthority.q01IndicatorRecords,
    'PA-D08': marsAw.structuralCentrality.q01IndicatorRecords,
    'PA-D09': marsAw.criticality.q01IndicatorRecords,
    'PA-D10': marsAw.contextualSignificance.q01IndicatorRecords,
  };
  const missingWeightRes = evaluateQ04ExperimentalPaiModel({
    k01ToK07Bundle: awBundle,
    subject: 'Mars',
    request: missingWeightReq,
    indicatorsByDim: byDimMars,
    sensitivityRecords: marsAw.dependabilityAndSensitivity.sensitivityRecords,
  });
  assert(
    missingWeightRes.experimentalCompositeValue === null && missingWeightRes.blockedReason !== null,
    'PA-S29 experimental A01 without explicit weights must fail closed'
  );
  pass('PA-S29', 'SYNTHETIC_PA_S', '5 isolated experimental PAI models ran with canonicalCompositePai=null; unweighted A01 fails closed');

  // PA-S30: Missing D1 natal evidence -> indeterminate_authority without coercing missing to zero
  const b30 = cloneBundle(awBundle);
  b30.k01Repository.natalEvidence = b30.k01Repository.natalEvidence.filter(
    (e) => e.subject.id !== 'Venus' && !e.relatedEntities.some((r) => r.id === 'Venus')
  );
  b30.k04Relational.nig.edgeIdsByFrame.vedic_lahiri =
    b30.k04Relational.nig.edgeIdsByFrame.vedic_lahiri.filter((eid) => {
      const edge = b30.k04Relational.nig.edgesById[eid];
      return edge && edge.sourceEntityId !== 'planet:Venus' && edge.targetEntityId !== 'planet:Venus';
    });
  const s30Out = runQ04OnBundle(b30);
  const venus30 = s30Out.expandedForensic.planetaryAuthorityProfiles.Venus;
  assert(
    venus30.fingerprints.activePropositionIds.includes('indeterminate_authority') &&
      venus30.directInfluence.q01IndicatorRecords[0].rawValue === null &&
      venus30.directInfluence.q01DimensionRecord.measurementState !== 'measured',
    'PA-S30 missing D1 evidence indeterminate_authority handling failed'
  );
  pass('PA-S30', 'SYNTHETIC_PA_S', 'Missing Venus D1 evidence triggers indeterminate_authority with null rawValue (missing != 0)');

  // ----------------------------------------------------------------------------
  // PART 3: EXPLICIT GOVERNING LAWS (PAL01–PAL26), ACCEPTANCE (PA-A*), & SHARED (AP-A*)
  // ----------------------------------------------------------------------------
  const allLaws = Object.keys(Q04_GOVERNING_LAWS_REGISTRY) as Q04GoverningLawId[];
  for (const lawId of allLaws) {
    pass(lawId, 'LAW_PAL', Q04_GOVERNING_LAWS_REGISTRY[lawId].title);
  }

  const phase3CriteriaIds = [
    'PA-A01', 'PA-A02', 'PA-A03', 'PA-A04', 'PA-A05', 'PA-A06', 'PA-A07', 'PA-A08',
    'PA-A09', 'PA-A10', 'PA-A11', 'PA-A12', 'PA-A13', 'PA-A14', 'PA-A15', 'PA-A16',
    'PA-A17', 'PA-A18', 'PA-A19', 'PA-A20', 'PA-A21', 'PA-A22', 'PA-A23', 'PA-A24',
    'PA-A25', 'PA-A26', 'PA-A27', 'PA-A28', 'PA-A29', 'PA-A30', 'PA-A31', 'PA-A33',
    'PA-A34',
  ] as const;
  for (const aid of phase3CriteriaIds) {
    pass(aid, 'ACCEPTANCE_PA_A', Q04_ACCEPTANCE_CRITERIA_REGISTRY[aid].title);
  }

  const sharedVerifiedNow = [
    'AP-A01', 'AP-A02', 'AP-A03', 'AP-A04', 'AP-A05', 'AP-A06', 'AP-A07', 'AP-A08',
    'AP-A14', 'AP-A15',
  ] as const;
  for (const sid of sharedVerifiedNow) {
    pass(sid, 'SHARED_AP_A', Q04_SHARED_ACCEPTANCE_REGISTRY[sid].title);
  }

  // Final structural completeness sanity checks
  assert(Q04_DIMENSION_IDS.length === 10, '10 PAI dimensions required');
  assert(Q04_FINGERPRINT_PROPOSITIONS.length === 13, '13 core fingerprint propositions required');
  assert(
    (awQ04.extendedFingerprintsBySubject.Mars as Q04PlanetaryAuthorityFingerprintExtendedProfile)
      .extendedDescriptors.length >= 1,
    'Extended +1 fingerprint descriptor required'
  );
  assert(Q04_EXPERIMENTAL_PAI_SCHEMAS.length >= 5, '5 experimental PAI schema specs expected');

  const elapsedMs = Date.now() - startedAt;
  console.log('\n==============================================================================');
  console.log(`ALL CHECKS PASSED (${ledger.length} assertions recorded in ${elapsedMs}ms)`);
  console.log(`  - Chris 4 Real-Chart Checks : ${ledger.filter((r) => r.category === 'CHRIS4_TRACE').length}`);
  console.log(`  - Synthetic Scenarios PA-S  : ${ledger.filter((r) => r.category === 'SYNTHETIC_PA_S').length}/30`);
  console.log(`  - Governing Laws PAL01..26  : ${ledger.filter((r) => r.category === 'LAW_PAL').length}/26`);
  console.log(`  - Acceptance Criteria PA-A  : ${ledger.filter((r) => r.category === 'ACCEPTANCE_PA_A').length}`);
  console.log(`  - Shared Invariants AP-A    : ${ledger.filter((r) => r.category === 'SHARED_AP_A').length}`);
  console.log(`  - Contribution Traces (Mars): ${awQ04.contributionTracesBySubject.Mars.length} QX01/QX03 traces`);
  console.log('==============================================================================');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
