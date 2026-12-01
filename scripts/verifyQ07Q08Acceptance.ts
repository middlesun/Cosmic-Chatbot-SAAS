/**
 * CosmicCouncil — DEV06 / Q07–Q08 Full Acceptance Verification Suite
 *
 * Covers Phase 1 + Phase 2 + Phase 3 (§§1–42):
 *   - §35 Real-Chart Chris 4 (FreeAstroAPI + AstroWay captures)
 *   - §36 Scenarios #1–#24 (Comparative, Mixed-Condition, 12-House, Composite Fail-Closed,
 *     7D Dependability, Q02-R05 Lineage Isolation, Birth-Data Integrity, Scenarios, Boundary Sensitivity,
 *     Dependency Logic, Methodological Separation, Dual Views, Cache Sensitivity #23, Overlay #24)
 *   - QC-L01..QC-L16 (16 Governing Laws) & QC-A01..QC-A30 (30 Acceptance Criteria)
 *   - 20 Backend Projections (§31), 3-Tier Compression (§33), 7 Downstream Consumer Contracts (§32)
 *   - Admin Lab routes & UI wiring, Docs RTM, Worker purity (0 node:*), and geminiOrchestrator isolation
 *
 * Strictly offline: 0 LLM calls, 0 live API calls, 0 DB writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK01ToK07Bundle,
  buildBirthDataIntegrityProfile,
  buildBoundarySensitivityMap,
  evaluateEvidenceLineageDependability,
  evaluateQ01CompetingChannels,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  evaluateQ07ComparativeAndComposite,
  evaluateQ07MixedConditionProfiles,
  evaluateQ07Q08CombinedPackage,
  evaluateQ08DependabilityAndScenarios,
  generateOfflinePlausibleScenarios,
  getConsolidatedModelApprovalRegister,
  MATHEMATICAL_MODEL_APPROVAL_REGISTER,
  Q02_CARRY_FORWARD_REGISTER,
  Q07_HOUSE_MODEL_APPROVAL_REGISTER,
  Q07_Q08_ACCEPTANCE_CRITERIA,
  Q07_Q08_ACCEPTANCE_CRITERIA_REGISTRY,
  Q07_Q08_BACKEND_PROJECTION_IDS,
  Q07_Q08_DOWNSTREAM_CONSUMER_IDS,
  Q07_Q08_GOVERNING_LAWS,
  Q07_Q08_GOVERNING_LAWS_REGISTRY,
  resolveQ07Q08DownstreamConsumerView,
  validateQ07Q08PipelineInputs,
} from '../server/services/analyticalKernel';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Q07–Q08 ACCEPTANCE FAILED: ${message}`);
  }
}

function stripTimings<T>(val: T): T {
  return JSON.parse(
    JSON.stringify(val, (key, v) => {
      if (
        key === 'executionTimeMs' ||
        key === 'durationMs' ||
        key === 'totalDurationMs' ||
        key === 'inputValidationMs' ||
        key === 'q07BaselineMs' ||
        key === 'q08DependabilityMs' ||
        key === 'q07OverlayMs' ||
        key === 'projectionsAndTiersMs'
      ) {
        return 0;
      }
      return v;
    })
  ) as T;
}

async function run(): Promise<void> {
  console.log('==============================================================================');
  console.log('CosmicCouncil DEV06 / Q07–Q08 — Full Phase 1–3 Acceptance Verification Suite');
  console.log('==============================================================================');

  // ---------------------------------------------------------------------------
  // 1. Worker Purity, Chat Isolation, Public Asset Hygiene & Registers
  // ---------------------------------------------------------------------------
  const kernelDir = path.resolve(process.cwd(), 'server/services/analyticalKernel');
  const kernelFiles = fs
    .readdirSync(kernelDir, { recursive: true })
    .filter((f): f is string => typeof f === 'string' && f.endsWith('.ts'));
  const nodeOffenders = kernelFiles.filter((f) =>
    /from\s+['"]node:/.test(fs.readFileSync(path.join(kernelDir, f), 'utf8'))
  );
  assert(
    nodeOffenders.length === 0,
    `analyticalKernel contains disallowed node:* imports: ${nodeOffenders.join(', ')}`
  );

  const chatSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/services/geminiOrchestrator.ts'),
    'utf8'
  );
  assert(
    !chatSrc.includes('evaluateQ07Q08CombinedPackage') &&
      !chatSrc.includes('evaluateQ07ComparativeAndComposite') &&
      !chatSrc.includes('evaluateQ08DependabilityAndScenarios'),
    'geminiOrchestrator.ts must never import or invoke Q07–Q08 modules'
  );

  assert(
    Q07_Q08_GOVERNING_LAWS.length === 16 &&
      Q07_Q08_GOVERNING_LAWS.every((id) => Boolean(Q07_Q08_GOVERNING_LAWS_REGISTRY[id]?.enforcedInvariant)),
    'Expected all 16 governing laws QC-L01..QC-L16 in registry'
  );
  assert(
    Q07_Q08_ACCEPTANCE_CRITERIA.length === 30 &&
      Q07_Q08_ACCEPTANCE_CRITERIA.every(
        (id) => Boolean(Q07_Q08_ACCEPTANCE_CRITERIA_REGISTRY[id]?.enforcedInvariant)
      ),
    'Expected all 30 acceptance criteria QC-A01..QC-A30 in registry'
  );

  assert(
    Q02_CARRY_FORWARD_REGISTER['Q02-R03'].status === 'resolved_in_q07' &&
      Q02_CARRY_FORWARD_REGISTER['Q02-R04'].status ===
        'evaluated_in_q07_q08_composite_null_pending_dev22' &&
      Q02_CARRY_FORWARD_REGISTER['Q02-R05'].status === 'resolved_in_q08' &&
      Q02_CARRY_FORWARD_REGISTER['Q02-R06'].status === 'retained_for_external_empirical_dev22',
    'Q02_CARRY_FORWARD_REGISTER Q02-R03..Q02-R06 statuses invalid'
  );

  const consolidatedApprovals = getConsolidatedModelApprovalRegister();
  assert(
    Object.keys(consolidatedApprovals).length === 8 &&
      Object.values(MATHEMATICAL_MODEL_APPROVAL_REGISTER).every(
        (m) =>
          m.approvalStatus === 'unapproved_composite_null' &&
          m.canonicalCompositeAuthorized === false &&
          m.empiricalStatus === 'not_validated'
      ) &&
      Object.values(Q07_HOUSE_MODEL_APPROVAL_REGISTER).every(
        (m) =>
          m.approvalStatus === 'unapproved_composite_null' &&
          m.canonicalCompositeAuthorized === false &&
          m.empiricalStatus === 'not_validated'
      ),
    'Model approval registers must keep all 8 families unapproved_composite_null'
  );
  console.log('[PASS] Worker purity (0 node:*), chat isolation, QC-L01..L16, QC-A01..A30 & registers');

  // ---------------------------------------------------------------------------
  // 2. Real-Chart Chris 4 (§35 — FreeAstroAPI + AstroWay)
  // ---------------------------------------------------------------------------
  const chris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const faCompiled = adaptRealFreeAstroApiExport({
    fixtureId: 'chris4_fa_q07q08',
    sourceAssetFile: 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json',
    rawExportJson: chris4Raw,
  });
  const faBundle = buildAnalyticalKernelK01ToK07Bundle(faCompiled.compiledResult);
  const faQ01 = evaluateQ01FromK07Bundle(faBundle);
  const faQ02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: faBundle, q01Output: faQ01 });
  const faQ03Q04 = evaluateQ03Q04CombinedPackage(faBundle, faQ02);
  const faQ05Q06 = evaluateQ05Q06CombinedPackage(
    faBundle,
    faQ02,
    faQ03Q04.q03.diagnostic,
    faQ03Q04.q04.diagnostic
  );

  const awChris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/astroway-chris4-sanitized.json'),
      'utf8'
    )
  );
  const awInstant = resolveCanonicalBirthInstant(awChris4Raw.canonicalInput);
  const awCompiled = compileV2FoundationalChart({
    instant: awInstant,
    astroWayRaw: awChris4Raw.layerA,
    options: {
      targetDateIso: awChris4Raw.targetDateIso,
      includeLocalModules: true,
      preferLocalAshtakavarga: true,
    },
  });
  const awBundle = buildAnalyticalKernelK01ToK07Bundle(awCompiled);
  const awQ01 = evaluateQ01FromK07Bundle(awBundle);
  const awQ02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: awBundle, q01Output: awQ01 });
  const awQ03Q04 = evaluateQ03Q04CombinedPackage(awBundle, awQ02);
  const awQ05Q06 = evaluateQ05Q06CombinedPackage(
    awBundle,
    awQ02,
    awQ03Q04.q03.diagnostic,
    awQ03Q04.q04.diagnostic
  );

  const faUpstreamBefore = JSON.stringify({ faBundle, faQ01, faQ02, faQ03Q04, faQ05Q06 });
  const awUpstreamBefore = JSON.stringify({ awBundle, awQ01, awQ02, awQ03Q04, awQ05Q06 });

  const faPkg1 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: faBundle,
    q02Output: faQ02,
    q01Output: faQ01,
    q03Output: faQ03Q04.q03.diagnostic,
    q04Output: faQ03Q04.q04.diagnostic,
    q05q06Output: faQ05Q06,
    options: {
      birthInstant: faCompiled.compiledResult.layerBMaster.canonicalBirthInstant,
    },
  });
  const faPkg2 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: faBundle,
    q02Output: faQ02,
    q01Output: faQ01,
    q03Output: faQ03Q04.q03.diagnostic,
    q04Output: faQ03Q04.q04.diagnostic,
    q05q06Output: faQ05Q06,
    options: {
      birthInstant: faCompiled.compiledResult.layerBMaster.canonicalBirthInstant,
    },
  });
  const awPkg = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: awBundle,
    q02Output: awQ02,
    q01Output: awQ01,
    q03Output: awQ03Q04.q03.diagnostic,
    q04Output: awQ03Q04.q04.diagnostic,
    q05q06Output: awQ05Q06,
    options: {
      birthInstant: awCompiled.layerBMaster.canonicalBirthInstant,
    },
  });

  // Upstream immutability & determinism checks
  assert(
    JSON.stringify({ faBundle, faQ01, faQ02, faQ03Q04, faQ05Q06 }) === faUpstreamBefore &&
      JSON.stringify({ awBundle, awQ01, awQ02, awQ03Q04, awQ05Q06 }) === awUpstreamBefore,
    'Q07–Q08 mutated upstream K01–K07 or Q01–Q06 inputs!'
  );
  assert(
    JSON.stringify(stripTimings(faPkg1)) === JSON.stringify(stripTimings(faPkg2)),
    'Q07–Q08 repeat execution is not deterministic'
  );

  for (const [label, pkg] of [
    ['FreeAstroAPI Chris 4', faPkg1],
    ['AstroWay Chris 4', awPkg],
  ] as const) {
    assert(
      pkg.canonicalCompositePhi === null &&
        pkg.canonicalCompositeNci === null &&
        pkg.canonicalCompositeAhi === null &&
        pkg.canonicalCompositePai === null &&
        pkg.canonicalCompositeYsi === null &&
        pkg.canonicalCompositeDsi === null &&
        pkg.canonicalCompositeHouse === null &&
        pkg.compositeAuthorized === false &&
        pkg.empiricalStatus === 'not_validated',
      `${label}: canonical composites must stay strictly null`
    );
    assert(
      pkg.byteSizes.invariantPassed &&
        pkg.byteSizes.focusedConsumptionBytes < pkg.byteSizes.normalizedCanonicalBytes &&
        pkg.byteSizes.normalizedCanonicalBytes < pkg.byteSizes.expandedForensicBytes,
      `${label}: 3-tier strict byte invariant F < N < E violated`
    );
    const projKeys = Object.keys(pkg.projections);
    assert(
      projKeys.length === 20 &&
        Q07_Q08_BACKEND_PROJECTION_IDS.every((id) => {
          const p = pkg.projections[id];
          return (
            p.projectionId === id &&
            p.backendProjectionOnly === true &&
            p.compositeAuthorized === false &&
            p.canonicalCompositePhi === null &&
            p.empiricalStatus === 'not_validated'
          );
        }),
      `${label}: missing or malformed §31 Backend Intelligence Projections`
    );
    for (const cid of Q07_Q08_DOWNSTREAM_CONSUMER_IDS) {
      const view = resolveQ07Q08DownstreamConsumerView(pkg, cid);
      assert(
        view.consumerId === cid &&
          view.readOnly === true &&
          view.requiresScalarComposites === false &&
          view.canonicalCompositePhi === null &&
          view.canonicalCompositeHouse === null &&
          view.compositeAuthorized === false &&
          view.empiricalStatus === 'not_validated',
        `${label}: downstream consumer view failed for ${cid}`
      );
    }
  }
  console.log(
    `[PASS] Chris 4 FreeAstroAPI + AstroWay (§35): F=${faPkg1.byteSizes.focusedConsumptionBytes}B < N=${faPkg1.byteSizes.normalizedCanonicalBytes}B < E=${faPkg1.byteSizes.expandedForensicBytes}B, 20 projections, 7 consumers`
  );

  // ---------------------------------------------------------------------------
  // 3. Twenty-Four Essential Behavioral Scenarios (§36 #1–#24)
  // ---------------------------------------------------------------------------

  // #1 Tied values & partial order preserved
  const envTieCheck = faPkg1.q07ComparativeAndComposite.planetaryHealthAndNodalComparisons.classicalEnvelopes.bavNatalSignBindus;
  assert(
    envTieCheck.ties.tiesPreserved === true && envTieCheck.empiricalStatus === 'not_validated',
    'Scenario #1 failed: ties must be preserved cleanly'
  );

  // #2 Cross-category Rahu/Ketu Shadbala/lordship never fabricated
  const nodalComps = faPkg1.q07ComparativeAndComposite.planetaryHealthAndNodalComparisons;
  assert(
    nodalComps.nodalRowsByNode.Rahu.shadbalaAndBavFabricated === false &&
      nodalComps.nodalRowsByNode.Ketu.shadbalaAndBavFabricated === false &&
      nodalComps.sharedPropertyCrossSubjectComparisons.shadbalaAndLordshipCrossComparisonBlocked === true &&
      nodalComps.nodalIsolatedEnvelopes.crossCategoryClassicalVsNodalBlockCheck.rankingEligibility.excludedSubjectIds.includes('planet:Rahu') &&
      nodalComps.nodalIsolatedEnvelopes.crossCategoryClassicalVsNodalBlockCheck.rankingEligibility.excludedSubjectIds.includes('planet:Ketu'),
    'Scenario #2 failed: Rahu/Ketu non-classical isolation failed'
  );

  // #3 Mixed-condition (a)-(h) preserved without arbitrary cutoffs
  const mixedRes = faPkg1.q07ComparativeAndComposite.mixedConditionResolution;
  assert(
    mixedRes.carryForwardRequirementId === 'Q02-R03' &&
      mixedRes.arbitraryNumericCutoffUsed === false &&
      Object.keys(mixedRes.bySubject).length >= 7,
    'Scenario #3 failed: mixed-condition profiles invalid'
  );

  // #4 Missing Shadbala blocks intrinsic capacity claim while retaining S/C
  const clonedQ02MissingSun = JSON.parse(JSON.stringify(faQ02)) as typeof faQ02;
  clonedQ02MissingSun.expandedForensic.planetaryHealthProfiles.Sun.phD01IntrinsicCapacity.dimensionRecord.measurementState =
    'missing';
  clonedQ02MissingSun.expandedForensic.planetaryHealthProfiles.Sun.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.measurementState =
    'missing';
  clonedQ02MissingSun.expandedForensic.planetaryHealthProfiles.Sun.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.canonicalUncappedRatio =
    null;
  clonedQ02MissingSun.expandedForensic.planetaryHealthProfiles.Sun.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.meetsThreshold =
    null;
  const mixedMissingSun = evaluateQ07MixedConditionProfiles({
    k01ToK07Bundle: faBundle,
    q02Output: clonedQ02MissingSun,
    q04Output: faQ03Q04.q04.diagnostic,
  });
  assert(
    mixedMissingSun.bySubject.Sun.capacityClaimsBlocked === true &&
      (mixedMissingSun.bySubject.Sun.primaryClassification ===
        'g_mixed_condition_unknown_overall_capacity' ||
        mixedMissingSun.bySubject.Sun.primaryClassification === 'h_insufficient_evidence'),
    'Scenario #4 failed: missing Shadbala must block capacity claims cleanly'
  );

  // #5 Health * Authority multiplication strictly forbidden
  assert(
    faPkg1.q07ComparativeAndComposite.planetaryAuthorityComparisons.healthAuthorityOrientationKeptDistinct === true &&
      faPkg1.q07ComparativeAndComposite.planetaryAuthorityComparisons.healthAuthorityMultiplicationForbidden === true,
    'Scenario #5 failed: PHI * PAI prohibition check failed'
  );

  // #6 12-house frames separate & Bhavabala non-duplication guard active
  const houses = faPkg1.q07ComparativeAndComposite.houseProfiles;
  assert(
    Object.keys(houses.byHouse).length === 12 &&
      houses.houseFramesPreservedSeparately.length === 3 &&
      houses.byHouse[1].bhavabala.nonDuplicationGuard.doubleCountingBlocked === true,
    'Scenario #6 failed: 12-house frame separation or Bhavabala non-duplication failed'
  );

  // #7 Inactive/unverified Dosha excluded from configuration rankings
  const cfgComps = faPkg1.q07ComparativeAndComposite.configurationAndCrossIndexIntel.configurationComparisons;
  const allInactiveDoshas = Object.values(faQ05Q06.dimensionsAndComparison.doshaProfiles)
    .filter(
      (d) =>
        d.qualificationState === 'not_qualified' ||
        d.qualificationState === 'not_evaluated' ||
        d.qualificationState === 'unsupported_by_current_registry' ||
        d.qualificationState === 'indeterminate'
    )
    .map((d) => d.configurationId);
  for (const inactiveId of allInactiveDoshas) {
    assert(
      cfgComps.excludedInactiveOrUnverifiedDoshaIds.includes(inactiveId) &&
        !cfgComps.doshaEnvelopes.some((e) =>
          e.rankingEligibility.eligibleSubjectIds.includes(inactiveId)
        ),
      `Scenario #7 failed: inactive/unverified dosha ${inactiveId} leaked into ranking eligibility`
    );
  }

  // #8 Yoga–Dosha S+C intensity contrast vs S-C net
  const chHigh = evaluateQ01CompetingChannels({
    indexId: 'test_coex',
    entityId: 'high_coex',
    property: 'existence',
    unit: 'channel_points',
    supportiveChannels: [{ key: 's1', value: 85, unit: 'channel_points' }],
    constrainingChannels: [{ key: 'c1', value: 80, unit: 'channel_points' }],
  });
  const chLow = evaluateQ01CompetingChannels({
    indexId: 'test_coex',
    entityId: 'low_coex',
    property: 'existence',
    unit: 'channel_points',
    supportiveChannels: [{ key: 's2', value: 15, unit: 'channel_points' }],
    constrainingChannels: [{ key: 'c2', value: 10, unit: 'channel_points' }],
  });
  assert(
    chHigh.netBalance === chLow.netBalance &&
      chHigh.combinedIntensity !== chLow.combinedIntensity &&
      chHigh.combinedIntensity === 165 &&
      chLow.combinedIntensity === 25,
    'Scenario #8 failed: S+C coexistence contrast lost'
  );

  // #9 Missing mandatory input fail-closed blocks candidate composite
  assert(
    faPkg1.q07ComparativeAndComposite.recommendationDossier.mandatoryInputFailClosedVerified === true &&
      faPkg1.q07ComparativeAndComposite.candidateModelEvaluations.some(
        (ev) => ev.missingMandatoryInputFailClosedBlocked || ev.evaluationId.includes('fail_closed')
      ),
    'Scenario #9 failed: mandatory fail-closed check not recorded'
  );

  // #10 Composite recommendation dossier keeps canonical composites null & DEV22 blockers explicit
  const dossier = faPkg1.q07ComparativeAndComposite.recommendationDossier;
  assert(
    dossier.allCanonicalCompositesStrictlyNull === true &&
      Object.values(dossier.modelRecommendationByFamily).every(
        (rec) =>
          rec.canonicalCompositeValue === null &&
          rec.canonicalCompositeAuthorized === false &&
          rec.empiricalValidationBlockers.length > 0
      ),
    'Scenario #10 failed: recommendation dossier blockers invalid'
  );

  // #11 7D dependability preserves empirical_support = not_validated & zero mag * rel
  const depRecords = Object.values(
    faPkg1.q08DependabilityAndScenarios.evidenceLineageDependability.recordsByFindingId
  );
  assert(
    depRecords.length > 0 &&
      depRecords.every(
        (r) =>
          Object.keys(r.sevenDimensions).length === 7 &&
          r.sevenDimensions.empirical_support.status === 'not_validated'
      ) &&
      faPkg1.q08DependabilityAndScenarios.confidenceEqualsMagTimesRelBlocked === true,
    'Scenario #11 failed: 7D dependability contract violated'
  );

  // #12 Sun 5.0R vs 6.5R sensitivity (Issue #5) when Sun is Lagnesh
  const sunMethodRec = faPkg1.q08DependabilityAndScenarios.methodologicalVsComputational.records.find(
    (r) => r.canonicalStrengthIssueNumbers.includes(5)
  );
  assert(
    Boolean(sunMethodRec),
    'Scenario #12 failed: Sun 5.0R vs 6.5R (Issue #5) sensitivity record missing'
  );

  // #13 Evidence-specific lineage dependability isolation (Q02-R05)
  assert(
    faPkg1.q08DependabilityAndScenarios.evidenceLineageDependability.globalTaintBlocked === true &&
      faPkg1.q08DependabilityAndScenarios.evidenceLineageDependability.independentD1LongitudesPreservedUsable === true,
    'Scenario #13 failed: D1 longitudes must stay usable when Shadbala/Bhavabala items are provisional'
  );

  // #14 Birth-time seconds never imply verified accuracy (QC-L10)
  const baseInst = faCompiled.compiledResult.layerBMaster.canonicalBirthInstant;
  const birthWithSeconds = buildBirthDataIntegrityProfile({
    instant: {
      ...baseInst,
      input: {
        ...baseInst.input,
        birthTime: '08:30:15',
        second: 15,
        birthTimePrecision: 'unknown',
        birthTimeUncertaintyMinutes: null,
      },
    },
    k01ToK07Bundle: faBundle,
  });
  assert(
    birthWithSeconds.originalLocalTime.hasSecondsComponent === true &&
      birthWithSeconds.originalLocalTime.secondsDoNotImplyVerifiedAccuracy === true &&
      birthWithSeconds.plausibleTimeInterval.status === 'unknown',
    'Scenario #14 failed: seconds must never invent accuracy or numeric interval'
  );

  // #15 Offline scenarios disclose full_offline_planetary_ephemeris_unavailable without fabrication
  const scenOut = generateOfflinePlausibleScenarios({
    baseInstant: faCompiled.compiledResult.layerBMaster.canonicalBirthInstant,
    k01ToK07Bundle: faBundle,
    birthProfile: birthWithSeconds,
    scenarioInput: { explicitTimeOffsetsMinutes: [-5, 0, 5], budget: { maxScenarios: 8 } },
  });
  assert(
    scenOut.capabilityDisclosure.capabilityGapCode === 'full_offline_planetary_ephemeris_unavailable' &&
      scenOut.capabilityDisclosure.fabricatedPlanetaryLongitudes === false &&
      scenOut.scenarios.some(
        (s) => s.kind === 'birth_time_offset_recalculated' && s.timeDeltaMinutes === -5
      ),
    'Scenario #15 failed: ephemeris boundary or explicit time offset scenario missing'
  );

  // #16 Compiled alternative fixtures accepted in scenario interface
  const altScenOut = generateOfflinePlausibleScenarios({
    baseInstant: faCompiled.compiledResult.layerBMaster.canonicalBirthInstant,
    k01ToK07Bundle: faBundle,
    birthProfile: birthWithSeconds,
    scenarioInput: {
      compiledScenarioFixtures: [
        {
          scenarioId: 'alt_rectified_fixture',
          label: 'Compiled Rectified Fixture (+4m)',
          kind: 'time_offset_compiled',
          timeDeltaMinutes: 4,
          compiledResult: faCompiled.compiledResult,
        },
      ],
    },
  });
  assert(
    altScenOut.scenarios.some((s) => s.scenarioId === 'alt_rectified_fixture'),
    'Scenario #16 failed: compiled alternative fixture not supported'
  );

  // #17 Boundary sensitivity detects razor-thin margins & blocks universal time->deg factor
  const bMap = faPkg1.q08DependabilityAndScenarios.boundarySensitivityMap;
  assert(
    bMap.universalTimeToDegFactorBlocked === true && bMap.entries.length > 0,
    'Scenario #17 failed: boundary map invariants violated'
  );

  // #18 Input shift vs analytical invariance distinction
  const stress = faPkg1.q08DependabilityAndScenarios.stressTesting;
  assert(
    stress.continuousInvarianceClaimBlockedWithoutBoundedProof === true &&
      stress.budgetRespected === true,
    'Scenario #18/#19 failed: stress test coverage/budget safeguards violated'
  );

  // #19 Validation guard checks invalid offset / negative budget
  let validationCaught = false;
  try {
    validateQ07Q08PipelineInputs(faBundle, faQ02, null, null, null, {
      scenarios: { budget: { maxScenarios: -1 } },
    });
  } catch {
    validationCaught = true;
  }
  assert(validationCaught, 'Scenario #19 validation guard failed to reject negative budget');

  // #20 Dependency-aware reliability blocks recursive scalar multiplication
  assert(
    faPkg1.q08DependabilityAndScenarios.dependencyReliability.length > 0 &&
      faPkg1.q08DependabilityAndScenarios.dependencyReliability.every(
        (rec) => rec.recursiveScalarMultiplicationBlocked === true
      ),
    'Scenario #20 failed: dependency reliability scalar multiplication guard missing'
  );

  // #21 Methodological vs computational separation preserves Issue Register caveats
  const methReport = faPkg1.q08DependabilityAndScenarios.methodologicalVsComputational;
  assert(
    methReport.unaveragedVariantsPreserved === true &&
      methReport.issueRegisterCaveatsPreserved.length > 0,
    'Scenario #21 failed: methodological vs computational separation incomplete'
  );

  // #22 Dual Analytical Views preserve divergence without auto-override
  const faDual = faPkg1.q08DependabilityAndScenarios.dualViews;
  const awDual = awPkg.q08DependabilityAndScenarios.dualViews;
  assert(
    faDual.autoOverrideBlocked === true &&
      faDual.comprehensiveView.includedPropositionIds.length >=
        faDual.robustView.includedPropositionIds.length &&
      faDual.divergences.length > 0 &&
      faDual.divergences.every((d) => d.autoOverrideApplied === false && d.bothViewsPreserved === true) &&
      awDual.autoOverrideBlocked === true &&
      awDual.robustView.includedPropositionIds.length > 0 &&
      awDual.comprehensiveView.includedPropositionIds.length >
        awDual.robustView.includedPropositionIds.length &&
      awDual.divergences.length > 0 &&
      awDual.divergences.every((d) => d.autoOverrideApplied === false && d.bothViewsPreserved === true),
    'Scenario #22 failed: Dual Views invariant violated'
  );

  // #23 Cache identity hash changes when uncertainty or scenario policy changes
  const faPkgPolicyAlt = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: faBundle,
    q02Output: faQ02,
    q01Output: faQ01,
    q03Output: faQ03Q04.q03.diagnostic,
    q04Output: faQ03Q04.q04.diagnostic,
    q05q06Output: faQ05Q06,
    options: {
      birthInstant: faCompiled.compiledResult.layerBMaster.canonicalBirthInstant,
      birthDataMetadata: {
        birthTimeSource: 'parental_recollection',
        userDeclaredUncertaintyMinutes: 15,
      },
      scenarios: { explicitTimeOffsetsMinutes: [-15, 0, 15], budget: { maxScenarios: 12 } },
    },
  });
  assert(
    faPkgPolicyAlt.cacheIdentityHash !== faPkg1.cacheIdentityHash &&
      faPkgPolicyAlt.q08DependabilityAndScenarios.dualViews.robustView.includedPropositionIds.length > 0 &&
      JSON.stringify(stripTimings(faPkgPolicyAlt.q07Baseline)) ===
        JSON.stringify(stripTimings(faPkg1.q07Baseline)),
    'Scenario #23 failed: changing uncertainty policy must alter cacheIdentityHash without mutating baseline natal evaluation'
  );

  // #24 Q08 read-only overlay applied onto Q07 ranking stability without scaling values
  assert(
    faPkg1.q07Baseline.rankingStabilityExplorer.q08OverlayConsumed === false &&
      faPkg1.q07ComparativeAndComposite.rankingStabilityExplorer.q08OverlayConsumed === true &&
      faPkg1.q08DependabilityAndScenarios.crossIndexOverlay.originalNumericValuesScaledOrMutated === false,
    'Scenario #24 failed: Q08 read-only overlay staging violated'
  );
  console.log('[PASS] All 24 essential scenarios (§36 #1–#24) verified cleanly');

  // ---------------------------------------------------------------------------
  // 4. Admin Lab Routes, UI & RTM Documentation Checks
  // ---------------------------------------------------------------------------
  const adminSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/routes/admin.ts'), 'utf8');
  const labSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/admin/V2ChartEngineLaboratory.tsx'),
    'utf8'
  );
  const docsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'docs/QUANTITATIVE_KERNEL_Q07_Q08.md'),
    'utf8'
  );
  assert(
    adminSrc.includes('evaluateQ07Q08CombinedPackage') &&
      adminSrc.includes('q07Q08Ms') &&
      adminSrc.includes('totalWithQ07Q08Ms') &&
      adminSrc.includes('/v2-engine-lab/q07q08-experiment'),
    'server/routes/admin.ts missing Q07–Q08 inspect/experiment routes'
  );
  assert(
    labSrc.includes('q07ComparativeAndComposite') &&
      labSrc.includes('q08DependabilityAndScenarios') &&
      labSrc.includes('/api/admin/v2-engine-lab/q07q08-experiment') &&
      labSrc.includes('Q07 Comparative JSON') &&
      labSrc.includes('Q08 Dependability JSON'),
    'components/admin/V2ChartEngineLaboratory.tsx missing Q07–Q08 UI panels or downloads'
  );
  assert(
    docsSrc.includes('QUANTITATIVE_KERNEL_Q07_Q08') &&
      docsSrc.includes('QC-L16') &&
      docsSrc.includes('QC-A30'),
    'docs/QUANTITATIVE_KERNEL_Q07_Q08.md missing required RTM / law / criterion sections'
  );

  // Also ensure no debug fixtures/docs in public/
  const publicDir = path.resolve(process.cwd(), 'public');
  if (fs.existsSync(publicDir)) {
    const publicFiles = fs.readdirSync(publicDir, { recursive: true }).map(String);
    const leaked = publicFiles.filter((f) => /chris-4|q07|q08|analyticalKernel/i.test(f));
    assert(leaked.length === 0, `Disallowed diagnostic artifacts found in public/: ${leaked.join(', ')}`);
  }

  console.log('[PASS] Admin Lab routes, UI panels, RTM docs & public/ hygiene verified cleanly');
  console.log('==============================================================================');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
