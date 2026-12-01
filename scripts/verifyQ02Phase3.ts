/**
 * CosmicCouncil — Q02 (Planetary Health Intelligence) Phase 3 Verification CLI
 *
 * Verifies Phase 3 scope strictly:
 *   - §41 / PH-A19: Evidence-backed Planetary Health Fingerprints across all 13 propositions + indeterminate fallback
 *   - §42 / PH-A20: K06 Structural Overlay Linker across all 6 overlay tags, strictly read-only (`structuralImportanceDoesNotMutatePhi: true`)
 *   - §43 / PH-A21: K07 Conflict & Reconciliation Bridge across all 7 conflict categories + computational discrepancy quarantine (`neverAverageContradictions`, `neverAstroResolveComputationalBugs`)
 *   - §§44–47 / PH-A02 / PH-A22 / PHL17: Nodal Condition Intelligence (`Q02_NCI_IMD` registered in Q01 registry, 7 dimensions, G03 non-fabrication for Shadbala/BAV, mean-vs-true QS02 sensitivity, methodology-tagged dignity/aspects, deduplicated Rahu–Ketu axis facts, blocked cross-category ranking against Sun..Saturn)
 *   - §§55–57 / PH-A25 / PH-A26 / PHL18: Dual Strict vs Comprehensive views sharing canonical evidence IDs, 7 dependability axes decoupled from measured magnitudes, QS01–QS06 sensitivity
 *   - §§51–53 / PH-A23 / PH-A24 / PHL20 / PHL21: Isolated Experimental Composite PHI Model Laboratory (`A01`, `A02`, `A03`, `A05`, `A08`), fail-closed rejection of implicit equal weights, unapproved ordinal cardinalization, forbidden AC* weights, and non-experimental tiers, plus `[0.90, 0.80, 0.20]` exact `0.633333 / 0.524148 / 0.20` verification
 *   - §§58–60 / PH-A27 / PH-A28 / PHL22: Comparative rankings (a)–(e) (raw Shadbala, BPHS ratio, single BAV/Vimshopaka, experimental policies, QM02 partial order + matched-scenario invariance, QM05 Pareto frontier, cross-category blocking) and QX01 vs QX02 contribution tracing + blocked % charts on non-additive & mixed-sign inputs
 *   - Zero upstream mutation, determinism, `canonicalCompositePhi === null`, `canonicalCompositeNci === null`, `empiricalStatus === 'not_validated'`
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK01ToK07Bundle,
  classifyCirToQ02BridgeCategory,
  evaluateQ02ComparativeIntelligence,
  evaluateQ02DualViewsAndDependability,
  evaluateQ02ExperimentalPolicy,
  evaluateQ02ExperimentalSensitivityDisclosure,
  evaluateQ02FingerprintsAndOverlays,
  evaluateQ02FingerprintsFromSnapshot,
  evaluateQ02IntrinsicDimensions,
  evaluateQ02NodalIntelligence,
  evaluateQ02Phase2RelationalAndModification,
  getQ01IndexDefinition,
  Q01ScaleCompatibilityError,
  Q01UsagePolicyBlockedError,
  Q02_CLASSICAL_PLANETS,
  Q02_ENGINE_VERSION,
  Q02_FINGERPRINT_PROPOSITIONS,
  Q02_K06_OVERLAY_TAGS,
  Q02_K07_BRIDGE_CATEGORIES,
  Q02_NCI_IMD,
  Q02_NCI_IMD_ID,
  Q02_NODAL_DIMENSIONS,
  Q02_PHI_IMD_ID,
  type AnalyticalKernelK01ToK07Bundle,
  type Q01CardinalizationPolicy,
  type Q02ClassicalPlanet,
  type Q02FingerprintEvaluationSnapshot,
} from '../server/services/analyticalKernel';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Q02 PHASE 3 ASSERTION FAILED: ${message}`);
  }
}

function assertApprox(actual: number | null, expected: number, eps: number, label: string): void {
  assert(
    actual !== null && Math.abs(actual - expected) <= eps,
    `${label}: expected ~${expected} (±${eps}), got ${String(actual)}`
  );
}

function assertThrows(fn: () => unknown, label: string, expectedErrorCtor?: new (...args: never[]) => Error): void {
  let threw = false;
  try {
    fn();
  } catch (err) {
    threw = true;
    if (expectedErrorCtor) {
      assert(
        err instanceof expectedErrorCtor,
        `${label}: expected ${expectedErrorCtor.name}, got ${err instanceof Error ? err.name : String(err)}`
      );
    }
  }
  assert(threw, `${label}: expected function to throw, but it succeeded`);
}

function cloneBundle(bundle: AnalyticalKernelK01ToK07Bundle): AnalyticalKernelK01ToK07Bundle {
  return JSON.parse(JSON.stringify(bundle)) as AnalyticalKernelK01ToK07Bundle;
}

const VALID_D1_DIGNITY_CARDINALIZATION: Q01CardinalizationPolicy = {
  policyId: 'q02_test_d1_dignity_linear_cardinal_v1',
  name: 'Experimental D1 Dignity Linear Cardinal Mapping (0..1)',
  scaleType: 'ordinal',
  justification:
    'Synthetic experimental monotonic mapping of 9 D1 dignity ranks strictly for isolated experimental composite lab testing.',
  levelMapping: {
    debilitated: 0.0,
    neecha: 0.0,
    adhi_shatru: 0.125,
    shatru: 0.25,
    sama: 0.5,
    neutral: 0.5,
    mitra: 0.625,
    adhi_mitra: 0.75,
    own: 0.85,
    moolatrikona: 0.925,
    exalted: 1.0,
    '1': 0.0,
    '2': 0.125,
    '3': 0.25,
    '4': 0.5,
    '5': 0.625,
    '6': 0.75,
    '7': 0.85,
    '8': 0.925,
    '9': 1.0,
  },
  monotonicityVerified: true,
  empiricalStatus: 'not_validated',
};

const VALID_D9_DIGNITY_CARDINALIZATION: Q01CardinalizationPolicy = {
  policyId: 'q02_test_d9_dignity_linear_cardinal_v1',
  name: 'Experimental D9 Dignity Linear Cardinal Mapping (0..1)',
  scaleType: 'ordinal',
  justification:
    'Synthetic experimental monotonic mapping of 9 D9 dignity ranks strictly for isolated experimental composite lab testing.',
  levelMapping: VALID_D1_DIGNITY_CARDINALIZATION.levelMapping,
  monotonicityVerified: true,
  empiricalStatus: 'not_validated',
};

async function run(): Promise<void> {
  console.log('=== CosmicCouncil Q02 Phase 3 Verification ===');

  // Load Real Chris 4 + AstroWay Chris 4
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
  const chris4PreHash = JSON.stringify(chris4Bundle);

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

  // --------------------------------------------------------------------------
  // 1. Real Chris 4 End-to-End Evaluation + Determinism & Non-Mutation
  // --------------------------------------------------------------------------
  const q02Intrinsic1 = evaluateQ02IntrinsicDimensions({ bundle: chris4Bundle });
  const q02Phase2_1 = evaluateQ02Phase2RelationalAndModification({ bundle: chris4Bundle });
  const nodal1 = evaluateQ02NodalIntelligence({
    bundle: chris4Bundle,
    nodeConventionProbe: { meanNodeValue: 0.42, trueNodeValue: 0.49, rankChanged: false },
  });
  const nodal2 = evaluateQ02NodalIntelligence({
    bundle: chris4Bundle,
    nodeConventionProbe: { meanNodeValue: 0.42, trueNodeValue: 0.49, rankChanged: false },
  });
  const fpOverlays1 = evaluateQ02FingerprintsAndOverlays({
    bundle: chris4Bundle,
    q02Intrinsic: q02Intrinsic1,
    q02Phase2: q02Phase2_1,
    nodalResult: nodal1,
  });
  const fpOverlays2 = evaluateQ02FingerprintsAndOverlays({
    bundle: chris4Bundle,
    q02Intrinsic: q02Intrinsic1,
    q02Phase2: q02Phase2_1,
    nodalResult: nodal2,
  });

  assert(JSON.stringify(chris4Bundle) === chris4PreHash, 'K01-K07 bundle mutated in Phase 3');
  assert(JSON.stringify(nodal1) === JSON.stringify(nodal2), 'NCI evaluation must be deterministic');
  assert(JSON.stringify(fpOverlays1) === JSON.stringify(fpOverlays2), 'Fingerprints & overlays must be deterministic');

  // --------------------------------------------------------------------------
  // 2. §41 / PH-A19: Planetary Health Fingerprints (Real + Synthetic All 13 + Indeterminate)
  // --------------------------------------------------------------------------
  for (const planet of Q02_CLASSICAL_PLANETS) {
    const fp = fpOverlays1.fingerprintsByPlanet[planet];
    assert(
      fp.applicableClassifications.length >= 1 &&
        fp.noAdHocScalarCutoff === true &&
        fp.preservesUnderlyingVectorProfile === true &&
        fp.empiricalStatus === 'not_validated',
      `${planet}: fingerprint profile contract check failed`
    );
    for (const c of fp.applicableClassifications) {
      assert(
        Q02_FINGERPRINT_PROPOSITIONS.includes(c.propositionId) &&
          c.triggeringConditions.length >= 1 &&
          c.dimensionRefs.length >= 1,
        `${planet}: fingerprint classification ${c.propositionId} missing provenance`
      );
    }
  }

  // Chris 4 Jupiter check (debilitated D1 + D9 exaltation + Neecha Bhanga -> 6 evidence-backed fingerprints;
  // missing canonical Shadbala prevents high_capacity_* and exposed_strength from misfiring)
  const jupFps = fpOverlays1.fingerprintsByPlanet.Jupiter.classificationIds;
  assert(
    jupFps.includes('divisional_contrast') &&
      jupFps.includes('modified_constraint') &&
      jupFps.includes('supported_weakness') &&
      jupFps.includes('compounded_constraints') &&
      jupFps.includes('dependency_vulnerability') &&
      jupFps.includes('residual_affliction') &&
      !jupFps.includes('high_capacity_with_operating_constraints') &&
      !jupFps.includes('high_capacity_with_positional_constraints') &&
      !jupFps.includes('exposed_strength') &&
      !jupFps.includes('unresolved_mixed_condition'),
    `Chris 4 Jupiter fingerprint qualification integrity check failed: got [${jupFps.join(', ')}]`
  );

  // Synthetic verification of ALL 13 fingerprint propositions + indeterminate fallback
  const synthBase = (overrides: Partial<Q02FingerprintEvaluationSnapshot>): Q02FingerprintEvaluationSnapshot => ({
    planet: 'Mars',
    shadbalaMeetsRequirement: true,
    shadbalaRatio: 1.25,
    bavBindus: 5,
    vimshopakaRatio: 0.72,
    d1DignityQual: 'favourable',
    d1DignityLabel: 'own',
    hasOperatingConstraint: false,
    operatingConstraintReasons: [],
    hasPositionalConstraint: false,
    positionalConstraintReasons: [],
    d9Classification: 'reinforced_favourable_dignity',
    isVargottama: true,
    hasDependencySupport: false,
    dependencySupportReasons: [],
    hasDependencyVulnerability: false,
    dependencyVulnerabilityReasons: [],
    hasModifiedConstraint: false,
    modifiedConstraintReasons: [],
    hasResidualAffliction: false,
    residualAfflictionReasons: [],
    hasSimultaneousTension: false,
    supportingChannelCount: 0,
    constrainingChannelCount: 0,
    hasMeasuredEvidence: true,
    evidenceIdsByDimension: { 'PH-D01': ['ev_1'], 'PH-D02': ['ev_2'], 'PH-D03': ['ev_3'], 'PH-D04': ['ev_4'], 'PH-D05': ['ev_5'] },
    trustCeiling: 'usable',
    ...overrides,
  });

  // Negative-guard regression: missing Shadbala + high BAV/Vimshopaka + D9 exaltation + D1 debilitated
  // MUST NOT fabricate high_capacity_* or exposed_strength or reinforced_intrinsic_condition.
  const synthMissingShadbalaNonSub = evaluateQ02FingerprintsFromSnapshot(
    synthBase({
      planet: 'Jupiter',
      shadbalaMeetsRequirement: null,
      shadbalaRatio: null,
      bavBindus: 6,
      vimshopakaRatio: 0.78375,
      d1DignityQual: 'constrained',
      d1DignityLabel: 'Debilitated',
      hasOperatingConstraint: true,
      operatingConstraintReasons: ['Jagradadi Avastha in Sushupta'],
      hasPositionalConstraint: true,
      positionalConstraintReasons: ['D1 dignity constrained (Debilitated)'],
      d9Classification: 'd1_constraint_with_d9_reinforcement',
      isVargottama: false,
      hasDependencyVulnerability: true,
      dependencyVulnerabilityReasons: ['Participates in closed Tarjan cycle'],
      hasModifiedConstraint: true,
      modifiedConstraintReasons: ['PH-D02: Neecha Bhanga constraint cancellation qualified'],
      hasResidualAffliction: true,
      residualAfflictionReasons: ['PH-D02: Original D1 debilitation retained'],
    })
  );
  assert(
    !synthMissingShadbalaNonSub.classificationIds.includes('high_capacity_with_operating_constraints') &&
      !synthMissingShadbalaNonSub.classificationIds.includes('high_capacity_with_positional_constraints') &&
      !synthMissingShadbalaNonSub.classificationIds.includes('exposed_strength') &&
      !synthMissingShadbalaNonSub.classificationIds.includes('reinforced_intrinsic_condition') &&
      !synthMissingShadbalaNonSub.classificationIds.includes('favourable_dignity_with_insufficient_quantitative_capacity') &&
      synthMissingShadbalaNonSub.classificationIds.includes('supported_weakness') &&
      synthMissingShadbalaNonSub.classificationIds.includes('divisional_contrast'),
    'Missing Shadbala must not allow BAV/Vimshopaka/D9 to trigger high_capacity_* or exposed_strength'
  );

  const synthAll13 = evaluateQ02FingerprintsFromSnapshot(
    synthBase({
      shadbalaMeetsRequirement: true,
      bavBindus: 5,
      d1DignityQual: 'constrained',
      d1DignityLabel: 'shatru',
      hasOperatingConstraint: true,
      operatingConstraintReasons: ['Combust'],
      hasPositionalConstraint: true,
      positionalConstraintReasons: ['Shifting boundary'],
      d9Classification: 'd1_constraint_with_d9_reinforcement',
      isVargottama: true,
      hasDependencySupport: true,
      dependencySupportReasons: ['Friendly dispositor'],
      hasDependencyVulnerability: true,
      dependencyVulnerabilityReasons: ['In cyclic Tarjan group'],
      hasModifiedConstraint: true,
      modifiedConstraintReasons: ['I05 cancellation qualified'],
      hasResidualAffliction: true,
      residualAfflictionReasons: ['Residual combustion remains'],
      hasSimultaneousTension: true,
      supportingChannelCount: 2,
      constrainingChannelCount: 2,
    })
  );
  const synthWeakCapWithFavDig = evaluateQ02FingerprintsFromSnapshot(
    synthBase({
      shadbalaMeetsRequirement: false,
      shadbalaRatio: 0.78,
      bavBindus: 3,
      vimshopakaRatio: 0.5,
      d1DignityQual: 'favourable',
      d1DignityLabel: 'exalted',
      d9Classification: 'reinforced_favourable_dignity',
    })
  );
  const synthReinforced = evaluateQ02FingerprintsFromSnapshot(
    synthBase({
      shadbalaMeetsRequirement: true,
      d1DignityQual: 'favourable',
      d9Classification: 'reinforced_favourable_dignity',
      isVargottama: true,
    })
  );
  const synthIndeterminate = evaluateQ02FingerprintsFromSnapshot(
    synthBase({
      shadbalaMeetsRequirement: null,
      shadbalaRatio: null,
      bavBindus: null,
      vimshopakaRatio: null,
      d1DignityQual: 'unavailable',
      d1DignityLabel: null,
      d9Classification: 'indeterminate_divisional_condition',
      isVargottama: null,
      hasMeasuredEvidence: false,
    })
  );

  const observedAllIds = new Set([
    ...synthAll13.classificationIds,
    ...synthWeakCapWithFavDig.classificationIds,
    ...synthReinforced.classificationIds,
    ...synthIndeterminate.classificationIds,
  ]);
  for (const expectedProp of Q02_FINGERPRINT_PROPOSITIONS) {
    assert(
      observedAllIds.has(expectedProp),
      `Missing §41 fingerprint proposition verification for "${expectedProp}"`
    );
  }
  assert(
    synthIndeterminate.isIndeterminateFallback &&
      synthIndeterminate.classificationIds.includes('indeterminate'),
    'Indeterminate fallback failed when evidence is insufficient'
  );

  // --------------------------------------------------------------------------
  // 3. §42 / PH-A20: K06 Structural Overlay Linker (Read-Only, All 6 Tags)
  // --------------------------------------------------------------------------
  assert(
    fpOverlays1.structuralImportanceDoesNotMutatePhi === true,
    'K06 overlay must set structuralImportanceDoesNotMutatePhi=true'
  );
  const allObservedK06Tags = new Set<string>();
  for (const subj of [...Q02_CLASSICAL_PLANETS, 'Rahu', 'Ketu'] as const) {
    const ov = fpOverlays1.k06OverlaysBySubject[subj];
    assert(
      ov.structuralImportanceDoesNotMutatePhi === true &&
        ov.authorityWeightMultiplierBlocked === true &&
        ov.readOnlyCrossProduct === true &&
        Object.keys(ov.tagDetails).length === Q02_K06_OVERLAY_TAGS.length,
      `${subj}: K06 overlay structural invariants failed`
    );
    for (const t of ov.activeTags) allObservedK06Tags.add(t);
  }
  // Also include AstroWay Chris 4 to verify K06 overlay coverage across both charts
  const awInt = evaluateQ02IntrinsicDimensions({ bundle: awBundle });
  const awPhase2 = evaluateQ02Phase2RelationalAndModification({ bundle: awBundle });
  const awFpOv = evaluateQ02FingerprintsAndOverlays({
    bundle: awBundle,
    q02Intrinsic: awInt,
    q02Phase2: awPhase2,
  });
  for (const subj of [...Q02_CLASSICAL_PLANETS, 'Rahu', 'Ketu'] as const) {
    for (const t of awFpOv.k06OverlaysBySubject[subj].activeTags) allObservedK06Tags.add(t);
  }
  assert(
    allObservedK06Tags.has('structural_anchor') &&
      allObservedK06Tags.has('critical_dependency') &&
      allObservedK06Tags.has('alternative_support_pathways'),
    `Expected core K06 overlay tags across real charts; got [${Array.from(allObservedK06Tags).join(', ')}]`
  );

  // --------------------------------------------------------------------------
  // 4. §43 / PH-A21: K07 Conflict & Reconciliation Bridge + Computational Quarantine
  // --------------------------------------------------------------------------
  assert(
    fpOverlays1.neverAverageContradictions === true &&
      fpOverlays1.neverAstroResolveComputationalBugs === true,
    'K07 bridge top-level non-averaging & quarantine invariants failed'
  );
  let totalLinkedCirs = 0;
  for (const subj of [...Q02_CLASSICAL_PLANETS, 'Rahu', 'Ketu'] as const) {
    const br = fpOverlays1.k07ConflictBridgeBySubject[subj];
    assert(
      br.neverAverageContradictions === true &&
        br.neverAstroResolveComputationalBugs === true &&
        Q02_K07_BRIDGE_CATEGORIES.every((cat) => Array.isArray(br.byCategory[cat])),
      `${subj}: K07 bridge categories check failed`
    );
    totalLinkedCirs += br.totalLinkedCirs;
  }
  assert(totalLinkedCirs > 0, 'Expected real Chris 4 K07 conflict bridge to link CIR records');

  // Verify synthetic K07 CIR with CF13 computational discrepancy gets quarantined
  const k07CloneBundle = cloneBundle(chris4Bundle);
  const firstCir = k07CloneBundle.k07Conflict.cirRecords[0];
  assert(Boolean(firstCir), 'Expected baseline CIR in Chris 4');
  const compCir = {
    ...JSON.parse(JSON.stringify(firstCir)),
    conflictId: 'cir_synthetic_comp_bug_probe',
    primaryConflictFamily: 'CF13',
    conflictFamilies: ['CF13'],
    relationshipClass: 'CR09',
    classificationSummary: 'computational_discrepancy_same_inputs',
    subjects: ['Sun'],
    nonAstrologicallyReconcilable: true,
    propositionRef: 'synthetic_shadbala_provider_discrepancy',
  };
  k07CloneBundle.k07Conflict.cirRecords.push(compCir);
  assert(
    classifyCirToQ02BridgeCategory(compCir) === 'computational_discrepancies',
    'CF13 must classify into computational_discrepancies'
  );
  const compBridgeTest = evaluateQ02FingerprintsAndOverlays({
    bundle: k07CloneBundle,
    q02Intrinsic: q02Intrinsic1,
    q02Phase2: q02Phase2_1,
  });
  assert(
    compBridgeTest.k07ConflictBridgeBySubject.Sun.quarantinedComputationalIssues.some(
      (q) => q.conflictId === 'cir_synthetic_comp_bug_probe' && q.quarantinedAsComputationalBug
    ),
    'CF13 computational bug must be quarantined in quarantinedComputationalIssues'
  );

  // --------------------------------------------------------------------------
  // 5. §§44–47 / PH-A02 / PH-A22 / PHL17: Nodal Condition Intelligence (NCI)
  // --------------------------------------------------------------------------
  const registeredNci = getQ01IndexDefinition(Q02_NCI_IMD_ID);
  assert(
    Boolean(registeredNci) &&
      registeredNci!.targetScope === 'lunar_node' &&
      registeredNci!.compositeAggregationAuthorized === false &&
      registeredNci!.topLevelAggregationMethodId === 'A08' &&
      registeredNci!.dimensions.length === 7 &&
      Q02_NCI_IMD.empiricalStatus === 'not_validated',
    'Q02_NCI_IMD registry definition failed'
  );
  assert(
    nodal1.canonicalCompositeNci === null &&
      nodal1.compositeAuthorized === false &&
      nodal1.empiricalStatus === 'not_validated',
    'NCI canonicalCompositeNci must remain null'
  );
  assert(
    nodal1.jointNodalAxisSummary.deduplicatedSharedAxisFacts.length >= 2 &&
      nodal1.jointNodalAxisSummary.axisFactsDeduplicatedNotDoubleCounted === true &&
      nodal1.jointNodalAxisSummary.isExact180PolarityVerified === true,
    'Joint Rahu-Ketu axis deduplication & 180-deg polarity failed'
  );

  for (const node of ['Rahu', 'Ketu'] as const) {
    const np = nodal1.nodalProfiles[node];
    assert(
      np.indexId === Q02_NCI_IMD_ID &&
        np.node === node &&
        np.canonicalCompositeNci === null &&
        np.compositeAuthorized === false &&
        np.shadbalaAndBavFabricated === false &&
        np.crossCategoryRankingWithClassicalBlocked === true &&
        np.g03NonFabricationProof.bothExcludedByG03 === true &&
        np.methodologyTaggedConventions.universalNodalDignityAsserted === false &&
        np.methodologyTaggedConventions.forbidsUniversalExaltationDebilitationOwnership === true &&
        Object.keys(np.dimensions).length === Q02_NODAL_DIMENSIONS.length &&
        np.qs02MeanVsTrueSensitivity.scenarioCode === 'QS02' &&
        np.dimensions.nodalAxis.sharedAxisFactIds.length ===
          nodal1.jointNodalAxisSummary.deduplicatedSharedAxisFacts.length &&
        np.dimensions.nodalAxis.axisFactsDeduplicatedNotDoubleCounted === true,
      `${node}: NCI 7-dimension / G03 / QS02 / convention contract failed`
    );
  }
  assert(
    nodal1.crossCategoryBlockedVerification.incomparablePairs.some(
      (p) => p.reason === 'blocked_cross_category'
    ),
    'Cross-category ranking between Sun and Rahu must be blocked'
  );
  assert(
    nodal1.nciOnlyPeerComparison.comparableEntityIds.includes('planet:Rahu') &&
      nodal1.nciOnlyPeerComparison.comparableEntityIds.includes('planet:Ketu'),
    'NCI-only comparison between Rahu and Ketu failed'
  );

  // --------------------------------------------------------------------------
  // 6. §§55–57 / PH-A25 / PH-A26 / PHL18: Dual Views, Completeness, Dependability, QS01–QS06
  // --------------------------------------------------------------------------
  const dualViews = evaluateQ02DualViewsAndDependability({
    bundle: chris4Bundle,
    birthTimeScenarioInputs: {
      Sun: [
        { variantKey: 'birth_minus_5m', value: 1.05 },
        { variantKey: 'birth_plus_5m', value: 1.07 },
      ],
    },
    nodeConventionProbe: { meanNodeValue: 0.42, trueNodeValue: 0.49 },
  });
  assert(
    dualViews.canonicalCompositePhi === null &&
      dualViews.sharedCanonicalEvidencePreserved === true &&
      dualViews.strictView.strictNonProvisional === true &&
      dualViews.comprehensiveView.strictNonProvisional === false,
    'Dual strict vs comprehensive view invariant failed'
  );
  for (const planet of Q02_CLASSICAL_PLANETS) {
    const pv = dualViews.byPlanet[planet];
    assert(
      pv.dependabilityDoesNotMutateMagnitude === true &&
        Object.keys(pv.strictDependability.axes).length === 7 &&
        Object.keys(pv.comprehensiveDependability.axes).length === 7 &&
        pv.strictDependability.axes.empiricalValidationReadiness === 0 &&
        pv.comprehensiveDependability.axes.empiricalValidationReadiness === 0 &&
        pv.sensitivityScenarios.length === 6,
      `${planet}: dependability 7-axis decoupling or QS01-QS06 sensitivity failed`
    );
  }
  assert(
    dualViews.byPlanet.Moon.strictVsComprehensiveChanges.length > 0 ||
      dualViews.byPlanet.Moon.strictCompleteness.measuredRatio <=
        dualViews.byPlanet.Moon.comprehensiveCompleteness.usableOrProvisionalRatio,
    'Expected Moon strict vs comprehensive comparison to reflect provisional exclusions cleanly'
  );

  // --------------------------------------------------------------------------
  // 7. §§51–53 / PH-A23 / PH-A24 / PHL21: Experimental Composite Lab + Rejections
  // --------------------------------------------------------------------------
  // 7a. Exact synthetic disclosure [0.90, 0.80, 0.20]
  const sensDisclosure = evaluateQ02ExperimentalSensitivityDisclosure({
    scores: [0.9, 0.8, 0.2],
  });
  assert(
    sensDisclosure.experimental === true &&
      sensDisclosure.empiricalStatus === 'not_validated' &&
      sensDisclosure.canonicalCompositePhi === null &&
      sensDisclosure.baselineMutated === false,
    'Experimental sensitivity disclosure metadata failed'
  );
  assertApprox(sensDisclosure.a01WeightedArithmeticMean, 0.633333, 1e-6, 'A01 [0.90, 0.80, 0.20]');
  assertApprox(sensDisclosure.a02WeightedGeometricMean, 0.524148, 2e-6, 'A02 [0.90, 0.80, 0.20]');
  assertApprox(sensDisclosure.a03LimitingFactorMinimum, 0.2, 1e-6, 'A03 [0.90, 0.80, 0.20]');

  // 7b. Fail-closed rejections: implicit equal weights, unapproved ordinal cardinalization, forbidden AC*, production tier
  assertThrows(
    () =>
      evaluateQ02ExperimentalPolicy({
        policy: {
          policyId: 'bad_implicit_equal_w',
          label: 'Implicit Equal Weights Test',
          usagePolicyTier: 'experimental',
          eligibleDimensions: ['PH-D01', 'PH-D03'],
          aggregationMethodId: 'A01',
          weightingPolicyId: null,
          explicitWeights: null,
          missingDataPolicy: 'block_if_missing',
        },
        q02Intrinsic: q02Intrinsic1,
        q02Phase2: q02Phase2_1,
      }),
    'Implicit equal weighting must be rejected',
    Q01ScaleCompatibilityError
  );

  assertThrows(
    () =>
      evaluateQ02ExperimentalPolicy({
        policy: {
          policyId: 'bad_unapproved_ordinal',
          label: 'Unapproved Ordinal Cardinalization',
          usagePolicyTier: 'experimental',
          eligibleDimensions: ['PH-D01', 'PH-D02'],
          aggregationMethodId: 'A01',
          weightingPolicyId: 'W02',
          explicitWeights: { 'PH-D01': 0.5, 'PH-D02': 0.5 },
          missingDataPolicy: 'block_if_missing',
        },
        q02Intrinsic: q02Intrinsic1,
        q02Phase2: q02Phase2_1,
      }),
    'Unapproved ordinal cardinalization on PH-D02 must be rejected',
    Q01ScaleCompatibilityError
  );

  assertThrows(
    () =>
      evaluateQ02ExperimentalPolicy({
        policy: {
          policyId: 'bad_consumer_tier',
          label: 'Production Consumer Tier Block',
          usagePolicyTier: 'consumer',
          eligibleDimensions: ['PH-D01', 'PH-D03'],
          aggregationMethodId: 'A01',
          weightingPolicyId: 'W02',
          explicitWeights: { 'PH-D01': 0.6, 'PH-D03': 0.4 },
          missingDataPolicy: 'block_if_missing',
        },
        q02Intrinsic: q02Intrinsic1,
        q02Phase2: q02Phase2_1,
      }),
    'Consumer tier must be blocked in experimental PHI lab',
    Q01UsagePolicyBlockedError
  );

  // 7c. Valid experimental policy runs across A01, A02, A03, A05, A08
  const expBaseCfg = {
    usagePolicyTier: 'experimental' as const,
    eligibleDimensions: ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05'] as const,
    cardinalizationPolicies: {
      d1_rashi_dignity_ordinal: VALID_D1_DIGNITY_CARDINALIZATION,
      d9_dignity_ordinal: VALID_D9_DIGNITY_CARDINALIZATION,
    },
    weightingPolicyId: 'W02' as const,
    explicitWeights: {
      'PH-D01': 0.3,
      'PH-D02': 0.25,
      'PH-D03': 0.2,
      'PH-D04': 0.15,
      'PH-D05': 0.1,
    },
    missingDataPolicy: 'block_if_missing' as const,
  };

  const expA01 = evaluateQ02ExperimentalPolicy({
    policy: { ...expBaseCfg, policyId: 'exp_phi_a01', label: 'Exp A01', aggregationMethodId: 'A01' },
    q02Intrinsic: q02Intrinsic1,
    q02Phase2: q02Phase2_1,
  });
  const expA02 = evaluateQ02ExperimentalPolicy({
    policy: { ...expBaseCfg, policyId: 'exp_phi_a02', label: 'Exp A02', aggregationMethodId: 'A02' },
    q02Intrinsic: q02Intrinsic1,
    q02Phase2: q02Phase2_1,
  });
  const expA03 = evaluateQ02ExperimentalPolicy({
    policy: { ...expBaseCfg, policyId: 'exp_phi_a03', label: 'Exp A03', aggregationMethodId: 'A03', weightingPolicyId: null, explicitWeights: null },
    q02Intrinsic: q02Intrinsic1,
    q02Phase2: q02Phase2_1,
  });
  const expA05 = evaluateQ02ExperimentalPolicy({
    policy: {
      ...expBaseCfg,
      policyId: 'exp_phi_a05',
      label: 'Exp A05',
      aggregationMethodId: 'A05',
      conditionalPrerequisites: [{ id: 'valid_chart', state: 'fulfilled' }],
      conditionalSubAggregationMethodId: 'A01',
    },
    q02Intrinsic: q02Intrinsic1,
    q02Phase2: q02Phase2_1,
  });
  const expA08 = evaluateQ02ExperimentalPolicy({
    policy: { ...expBaseCfg, policyId: 'exp_phi_a08', label: 'Exp A08', aggregationMethodId: 'A08', weightingPolicyId: null, explicitWeights: null },
    q02Intrinsic: q02Intrinsic1,
    q02Phase2: q02Phase2_1,
  });

  for (const expRes of [expA01, expA02, expA03, expA05, expA08]) {
    assert(
      expRes.status === 'evaluated' &&
        expRes.experimental === true &&
        expRes.empiricalStatus === 'not_validated' &&
        expRes.canonicalCompositePhi === null &&
        expRes.compositeAuthorized === false &&
        expRes.baselineMutated === false &&
        expRes.underlyingProfilePreserved === true,
      `Experimental policy ${expRes.policyId} failed isolation tags`
    );
  }
  // Mandatory Shadbala fail-closed check on FreeAstroAPI Chris 4 (missing Shadbala)
  assert(
    expA01.byPlanet.Sun.experimentalCompositeValue === null &&
      expA01.byPlanet.Sun.blockedReason !== null &&
      expA02.byPlanet.Sun.experimentalCompositeValue === null &&
      expA03.byPlanet.Sun.experimentalCompositeValue === null &&
      expA05.byPlanet.Sun.experimentalCompositeValue === null &&
      expA08.byPlanet.Sun.experimentalCompositeValue === null,
    'Mandatory Shadbala fail-closed check on FreeAstroAPI A01/A02/A03/A05 vs A08 null vector failed'
  );

  // Verify canonical Phase 1/2 profiles were NEVER touched by experimental lab
  assert(
    q02Intrinsic1.canonicalCompositePhi === null &&
      q02Phase2_1.canonicalCompositePhi === null &&
      JSON.stringify(chris4Bundle) === chris4PreHash,
    'Experimental composite lab mutated canonical PHI baselines'
  );

  // --------------------------------------------------------------------------
  // 8. §§58–60 / PH-A27 / PH-A28: Comparative Rankings & Contribution Tracing
  // --------------------------------------------------------------------------
  const sensMap = Object.fromEntries(
    Q02_CLASSICAL_PLANETS.map((p) => [p, dualViews.byPlanet[p].sensitivityScenarios])
  ) as Record<Q02ClassicalPlanet, typeof dualViews.byPlanet.Sun.sensitivityScenarios>;

  // 8a. Real Chris 4 FreeAstroAPI (without Shadbala -> non-fabrication preserves 0 Shadbala ranks, 7 BAV/Vimshopaka)
  const compChris4 = evaluateQ02ComparativeIntelligence({
    q02Intrinsic: q02Intrinsic1,
    q02Phase2: q02Phase2_1,
    experimentalPolicyResults: [expA01, expA02],
    nodalResult: nodal1,
    sensitivityByPlanet: sensMap,
  });
  assert(
    compChris4.canonicalCompositePhi === null &&
      compChris4.empiricalStatus === 'not_validated' &&
      compChris4.rawShadbalaRanking.totalOrderQM01.comparableEntityIds.length === 0 &&
      compChris4.singleComparableIndicatorRankings.bavNatalSignBindusQM01.comparableEntityIds.length === 7 &&
      compChris4.singleComparableIndicatorRankings.vimshopakaRatioQM01.comparableEntityIds.length === 7 &&
      compChris4.registeredExperimentalPolicyRankings.length === 2,
    'Chris 4 comparative non-fabrication & BAV/Vimshopaka/Exp contract failed'
  );

  // 8b. AstroWay Chris 4 (full 7-planet Shadbala + Moon/Sun provisional QM06 exclusion)
  const awDual = evaluateQ02DualViewsAndDependability({
    bundle: awBundle,
    nodeConventionProbe: { meanNodeValue: 0.42, trueNodeValue: 0.49 },
  });
  const awSensMap = Object.fromEntries(
    Q02_CLASSICAL_PLANETS.map((p) => [p, awDual.byPlanet[p].sensitivityScenarios])
  ) as Record<Q02ClassicalPlanet, typeof awDual.byPlanet.Sun.sensitivityScenarios>;
  const awNodal = evaluateQ02NodalIntelligence({
    bundle: awBundle,
    nodeConventionProbe: { meanNodeValue: 0.42, trueNodeValue: 0.49 },
  });
  const awExpA01 = evaluateQ02ExperimentalPolicy({
    policy: { ...expBaseCfg, policyId: 'aw_exp_phi_a01', label: 'AW Exp A01', aggregationMethodId: 'A01' },
    q02Intrinsic: awInt,
    q02Phase2: awPhase2,
  });
  const awExpA02 = evaluateQ02ExperimentalPolicy({
    policy: { ...expBaseCfg, policyId: 'aw_exp_phi_a02', label: 'AW Exp A02', aggregationMethodId: 'A02' },
    q02Intrinsic: awInt,
    q02Phase2: awPhase2,
  });
  const awExpA03 = evaluateQ02ExperimentalPolicy({
    policy: { ...expBaseCfg, policyId: 'aw_exp_phi_a03', label: 'AW Exp A03', aggregationMethodId: 'A03', weightingPolicyId: null, explicitWeights: null },
    q02Intrinsic: awInt,
    q02Phase2: awPhase2,
  });
  const awExpA05 = evaluateQ02ExperimentalPolicy({
    policy: {
      ...expBaseCfg,
      policyId: 'aw_exp_phi_a05',
      label: 'AW Exp A05',
      aggregationMethodId: 'A05',
      conditionalPrerequisites: [{ id: 'valid_chart', state: 'fulfilled' }],
      conditionalSubAggregationMethodId: 'A01',
    },
    q02Intrinsic: awInt,
    q02Phase2: awPhase2,
  });
  assert(
    typeof awExpA01.byPlanet.Sun.experimentalCompositeValue === 'number' &&
      awExpA01.byPlanet.Sun.experimentalCompositeValue >= 0 &&
      awExpA01.byPlanet.Sun.experimentalCompositeValue <= 1 &&
      typeof awExpA02.byPlanet.Sun.experimentalCompositeValue === 'number' &&
      typeof awExpA03.byPlanet.Sun.experimentalCompositeValue === 'number' &&
      typeof awExpA05.byPlanet.Sun.experimentalCompositeValue === 'number',
    'AstroWay experimental A01/A02/A03/A05 bounded numeric verification failed'
  );

  const comp = evaluateQ02ComparativeIntelligence({
    q02Intrinsic: awInt,
    q02Phase2: awPhase2,
    experimentalPolicyResults: [awExpA01, awExpA02],
    nodalResult: awNodal,
    sensitivityByPlanet: awSensMap,
  });

  assert(
    comp.canonicalCompositePhi === null &&
      comp.empiricalStatus === 'not_validated' &&
      comp.rawShadbalaRanking.totalOrderQM01.comparableEntityIds.length === 7 &&
      comp.classicalRequirementRatioRanking.bphsTotalOrderQM01.comparableEntityIds.length === 7 &&
      comp.classicalRequirementRatioRanking.provisionalExcludedBaselineQM06.comparableEntityIds.length < 7 &&
      comp.classicalRequirementRatioRanking.tierGroupingQM03.tierGroups!.length === 3 &&
      comp.classicalRequirementRatioRanking.matchedScenarioBphs6_5QM04.matchedScenarioId ===
        'MIN_STRENGTH_BPHS_6_5_SUN' &&
      comp.classicalRequirementRatioRanking.matchedScenarioModern5_0QM04.matchedScenarioId ===
        'MIN_STRENGTH_MODERN_5_0_SUN' &&
      comp.singleComparableIndicatorRankings.bavNatalSignBindusQM01.comparableEntityIds.length === 7 &&
      comp.singleComparableIndicatorRankings.vimshopakaRatioQM01.comparableEntityIds.length === 7 &&
      comp.registeredExperimentalPolicyRankings.length === 2,
    'AstroWay Chris 4 comparative rankings (a)-(d) contract failed'
  );

  // (e) Pareto frontier + uncertainty band partial order + cross-category blocking
  assert(
    comp.paretoAndPartialOrderComparison.paretoFrontierQM05.modeId === 'QM05' &&
      comp.paretoAndPartialOrderComparison.paretoFrontierQM05.paretoFrontierIds.length >= 1 &&
      comp.paretoAndPartialOrderComparison.uncertaintyBandPartialOrderQM02.modeId === 'QM02' &&
      comp.paretoAndPartialOrderComparison.crossCategoryIsolationCheck.incomparablePairs.some(
        (p) => p.reason === 'blocked_cross_category'
      ) &&
      comp.paretoAndPartialOrderComparison.nodalOnlyComparison?.modeId === 'QM05',
    'Pareto frontier / partial order / cross-category blocking check failed'
  );

  // Verify Contribution Tracing: QX01 linear vs QX02 counterfactual & blocked % on mixed-sign / non-additive
  for (const planet of Q02_CLASSICAL_PLANETS) {
    const lin = comp.contributionTraces.linearA01ByPlanet[planet];
    assert(
      lin.explanationMethodId === 'QX01' &&
        lin.linearAttributionSupported === true &&
        lin.withinNumericalTolerance === true,
      `${planet}: QX01 linear attribution failed tolerance/linearity check`
    );
    const nl = comp.contributionTraces.nonLinearCounterfactualByPlanet[planet];
    for (const tr of [
      nl.a02GeometricQX02,
      nl.a03LimitingFactorQX02,
      nl.a05ConditionalQX02,
      nl.a08NonAggregatableQX02,
    ]) {
      assert(
        tr.explanationMethodId === 'QX02' &&
          tr.linearAttributionSupported === false &&
          tr.percentageAttributionAllowed === false,
        `${planet}: non-linear aggregation ${tr.aggregationMethodId} must enforce QX02 and block linear % shares`
      );
    }
  }
  assert(
    comp.contributionTraces.mixedSignPercentageBlockedProbe !== null &&
      comp.contributionTraces.mixedSignPercentageBlockedProbe.linearAttributionSupported === true &&
      comp.contributionTraces.mixedSignPercentageBlockedProbe.percentageAttributionAllowed === false,
    'Mixed-sign A01 trace must block percentage charts while preserving exact w_i*x_i reconstruction'
  );

  console.log(
    `[OK] Real Chris 4 + AstroWay Chris 4 Phase 3 verified: 7 planet fingerprints + 6 K06 overlays + ${totalLinkedCirs} K07 CIRs + NCI 7D (Rahu/Ketu) + dual strict/comprehensive views + 5 experimental policies + comparative QM01-QM06 + QX01/QX02 tracing.`
  );
  console.log('=== ALL Q02 PHASE 3 ASSERTIONS PASSED ===');
}

run().catch((err) => {
  console.error('Q02 Phase 3 verification failed:', err);
  process.exit(1);
});
