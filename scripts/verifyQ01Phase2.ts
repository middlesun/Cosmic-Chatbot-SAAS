/**
 * CosmicCouncil — Q01 (CQIF Spec v1.0) Phase 2 Verification CLI
 *
 * Tests Phase 2 acceptance suite:
 *   QA05: Provisional Taint & Selective Uncertainty Propagation (Issue #3 & #5)
 *   QA07: Competing & Counteracting Channel Mathematics (S vs C via safe_competing_ratio)
 *   QA09: Ordinal Preservation & Non-Cardinal Guard (N04 & QI04)
 *   QA10: Polarity Alignment & Signed Neutral-Centered Deviation (N02 & QI03)
 *   QA11: Aggregation Operators A01–A08 (A02 zero-collapse, A03 >0 guard, A04 veto, A05 max, A06 separation, A07 bands, A08 non-scalar)
 *   QA12: 8-State Measurement Completeness & Optional-Only Redistribution
 *   QA13: Explicit Weighting Policies W01–W06 & Tier / AC* Enforcement
 *   QA14: 7-Dimension Evidence Dependability & Asymmetric Propagation
 *   QA15: Quantitative Sensitivity Engine QS01–QS06 (Zero Baseline Mutation & Issue #3/#5 Flips)
 *   QA19: Normalization Engines N01–N08 (incl. N03 wrap-around, N05 concentration, N07 indeterminate=null, N08 piecewise)
 *   QA20: Real Chris 4 Chart Phase 2 Integration (Shadbala + BAV + D1 Ordinal + Sensitivity + Dependability)
 *   QA21: Determinism, Non-Finite Rejection, & Zero-Coercion Guard
 *
 * Strictly zero LLM calls, zero live API calls, zero DB writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  aggregateQ01Dimension,
  buildAnalyticalKernelK01ToK07Bundle,
  buildQuantitativeIndicatorRecord,
  evaluateQ01Completeness,
  evaluateQ01CompetingChannels,
  evaluateQ01Dependability,
  evaluateQ01EligibilityGates,
  evaluateQ01EvidenceIndependence,
  evaluateQ01Ranking,
  evaluateRuleMathModel,
  evaluateWeightedHarmonicMean,
  exportRuleRegistrySnapshot,
  getQ01RegisteredEvaluatorSignature,
  getQ01RegistrySnapshot,
  normalizeQ01Indicator,
  Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD,
  Q01AuthorityMultiplierError,
  Q01IndependenceViolationError,
  Q01NonFabricationError,
  Q01ScaleCompatibilityError,
  Q01UsagePolicyBlockedError,
  resolveQ01ExplicitWeights,
  runQ01SensitivitySuite,
  traceQ01Contribution,
  type QuantitativeIndicatorRecord,
} from '../server/services/analyticalKernel';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Q01 PHASE 2 ASSERTION FAILED: ${message}`);
  }
}

function assertApprox(actual: number | null, expected: number, eps: number, label: string): void {
  assert(
    actual !== null && Math.abs(actual - expected) <= eps,
    `${label}: expected ~${expected} (±${eps}), got ${String(actual)}`
  );
}

function assertThrowsType<T extends Error>(
  fn: () => unknown,
  ErrorCtor: new (...args: any[]) => T,
  label: string
): T {
  let caught: unknown = null;
  try {
    fn();
  } catch (err) {
    caught = err;
  }
  assert(
    caught instanceof ErrorCtor,
    `${label}: expected ${ErrorCtor.name}, got ${caught instanceof Error ? `${caught.name}: ${caught.message}` : String(caught)}`
  );
  return caught as T;
}

async function run(): Promise<void> {
  console.log('=== CosmicCouncil Q01 Phase 2 Verification ===');

  // Load Real Chris 4 Chart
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
  const bundle = buildAnalyticalKernelK01ToK07Bundle(realChris4.compiledResult);
  const { k01Repository: k01Repo, k03Authority, k05Interaction } = bundle;

  // Verify R07 snapshot expansion (55 models: 25 prior + 30 Q01 specs) & Phase 2 evaluator links
  const r07Snap = exportRuleRegistrySnapshot();
  assert(
    r07Snap.r07TotalModels === 55,
    `Expected 55 R07 math models (25 prior + 30 Q01), got ${r07Snap.r07TotalModels}`
  );
  const q01Snap = getQ01RegistrySnapshot();
  for (const id of [
    'N01','N02','N03','N04','N05','N06','N07','N08','k05_three_valued_qualification',
    'W01','W02','W03','W04','W05','W06',
    'A01','A02','A03','A04','A05','A06','A07','A08','weighted_harmonic_mean',
    'QS01','QS02','QS03','QS04','QS05','QS06',
  ]) {
    assert(
      getQ01RegisteredEvaluatorSignature(id) !== null,
      `Missing Phase 2 evaluator link for ${id}`
    );
  }
  assert(q01Snap.empiricalStatus === 'not_validated', 'Registry empiricalStatus must stay not_validated');
  console.log('✓ R07 (55 models / 30 Q01 specs) & Q01 Phase 2 evaluator signatures verified.');

  // --------------------------------------------------------------------------
  // QA19: Normalization Models N01–N08
  // --------------------------------------------------------------------------
  const n01 = normalizeQ01Indicator({
    methodId: 'N01',
    scale: {
      scaleType: 'ratio',
      unit: 'bphs_minimum_ratio',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
    },
    rawValue: 7.5,
    threshold: 5.0,
    clampBounds: { min: 0, max: 2 },
  });
  assertApprox(n01.normalizedValue, 1.5, 1e-6, 'QA19 N01 ratio');

  // N03 circular wrap-around (358° vs 2° => 4° shortest arc, orbLimit=10 => 0.6)
  const n03 = normalizeQ01Indicator({
    methodId: 'N03',
    scale: {
      scaleType: 'angular_arc',
      unit: 'degrees',
      polarity: 'neutral',
      orientation: 'closer_to_zero_is_stronger',
      isCardinalized: false,
    },
    rawValue: 358,
    angleA: 358,
    angleB: 2,
    orbLimit: 10,
  });
  assertApprox(n03.normalizedValue, 0.6, 1e-6, 'QA19 N03 358 vs 2 circular wrap proximity');
  assert(n03.circularDiagnostics?.shortestArcDeg === 4, 'QA19 N03 shortestArcDeg must be 4');

  // N05 structural concentration via R07 Herfindahl
  const n05 = normalizeQ01Indicator({
    methodId: 'N05',
    scale: {
      scaleType: 'structural_density',
      unit: 'herfindahl',
      polarity: 'neutral',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
    },
    rawValue: null,
    shares: [0.5, 0.5],
  });
  assertApprox(n05.normalizedValue, 0.5, 1e-6, 'QA19 N05 herfindahl');

  // N06 parameterized saturating response (requires explicit saturationModelId + saturationRateK > 0; zero defaults)
  const n06 = normalizeQ01Indicator({
    methodId: 'N06',
    scale: {
      scaleType: 'bounded_interval',
      unit: 'combustion_hazard',
      polarity: 'malefic_constraining',
      orientation: 'lower_is_stronger',
      isCardinalized: false,
    },
    rawValue: 5,
    saturationModelId: 'hyperbolic_saturation',
    saturationRateK: 5,
    asymptoteL: 1,
  });
  assertApprox(n06.normalizedValue, 0.5, 1e-6, 'QA19 N06 saturation curve');
  assert(n06.uncalibratedSyntheticOnly === true, 'QA19 N06 must flag uncalibratedSyntheticOnly');
  assertThrowsType(
    () =>
      normalizeQ01Indicator({
        methodId: 'N06',
        scale: {
          scaleType: 'bounded_interval',
          unit: 'combustion_hazard',
          polarity: 'malefic_constraining',
          orientation: 'lower_is_stronger',
          isCardinalized: false,
        },
        rawValue: 5,
      }),
    Q01NonFabricationError,
    'QA19 N06 omits saturation parameters rejected (no default constants)'
  );

  // Separate K05 categorical three-valued logical mechanism (distinct from N07 piecewise numeric)
  const binScale = {
    scaleType: 'binary' as const,
    unit: 'three_valued_logic_non_cardinal',
    polarity: 'neutral' as const,
    orientation: 'non_directional' as const,
    isCardinalized: false,
  };
  assert(
    normalizeQ01Indicator({
      methodId: 'k05_three_valued_qualification',
      scale: binScale,
      rawValue: true,
    }).normalizedValue === 1,
    'k05_three_valued_qualification true'
  );
  assert(
    normalizeQ01Indicator({
      methodId: 'k05_three_valued_qualification',
      scale: binScale,
      rawValue: false,
    }).normalizedValue === 0,
    'k05_three_valued_qualification false'
  );
  const k05QualInd = normalizeQ01Indicator({
    methodId: 'k05_three_valued_qualification',
    scale: binScale,
    rawValue: 'indeterminate',
  });
  assert(
    k05QualInd.normalizedValue === null && k05QualInd.measurementState === 'indeterminate',
    'QA19 k05_three_valued_qualification indeterminate MUST remain null (never coerced to 0)'
  );

  // N07 piecewise linear monotonic anchor knots + explicit boundarySemantics + provenance
  const n07In = normalizeQ01Indicator({
    methodId: 'N07',
    scale: {
      scaleType: 'ratio',
      unit: 'rupas',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
    },
    rawValue: 5,
    anchorKnots: [
      { x: 0, y: 0 },
      { x: 4, y: 0.4 },
      { x: 8, y: 1.0 },
    ],
    boundarySemantics: 'clamp',
    provenanceNote: 'QA19 test piecewise anchors',
  });
  assertApprox(n07In.normalizedValue, 0.55, 1e-6, 'QA19 N07 piecewise interpolation');
  assert(n07In.clamped === false, 'QA19 N07 in-range clamped=false');

  const n07ClampHigh = normalizeQ01Indicator({
    methodId: 'N07',
    scale: {
      scaleType: 'ratio',
      unit: 'rupas',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
    },
    rawValue: 12,
    anchorKnots: [
      { x: 0, y: 0 },
      { x: 8, y: 1.0 },
    ],
    boundarySemantics: 'clamp',
    provenanceNote: 'QA19 clamp high',
  });
  assert(
    n07ClampHigh.normalizedValue === 1 &&
      n07ClampHigh.clamped === true &&
      n07ClampHigh.clampedDirection === 'high',
    'QA19 N07 out-of-range high clamping flag'
  );
  assertThrowsType(
    () =>
      normalizeQ01Indicator({
        methodId: 'N07',
        scale: {
          scaleType: 'ratio',
          unit: 'rupas',
          polarity: 'benefic_supportive',
          orientation: 'higher_is_stronger',
          isCardinalized: false,
        },
        rawValue: 12,
        anchorKnots: [
          { x: 0, y: 0 },
          { x: 8, y: 1.0 },
        ],
        boundarySemantics: 'reject_out_of_range',
        provenanceNote: 'QA19 reject out of range',
      }),
    Q01ScaleCompatibilityError,
    'QA19 N07 reject_out_of_range'
  );

  // N08 distribution-relative (tie-handled percentile + positive-SD z_score + live calibration blocked)
  const n08Pct = normalizeQ01Indicator({
    methodId: 'N08',
    scale: {
      scaleType: 'bounded_interval',
      unit: 'percentile_0_1',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
    },
    rawValue: 5,
    distributionContract: {
      populationId: 'SYNTHETIC_cohort_A',
      referencePopulationCompatible: true,
      cohortSize: 5,
      method: 'percentile',
      referenceValues: [1, 5, 5, 8, 10],
      provenanceNote: 'QA19 N08 tie-handling percentile test',
    },
  });
  // Average rank at value 5 over 5 samples: below=1, tied=2 -> (1 + 0.5*2)/5 = 0.4
  assertApprox(n08Pct.normalizedValue, 0.4, 1e-6, 'QA19 N08 tie-handled percentile');

  const n08Z = normalizeQ01Indicator({
    methodId: 'N08',
    scale: {
      scaleType: 'signed_balance',
      unit: 'z_score',
      polarity: 'bidirectional_signed',
      orientation: 'signed_polarity_preserved',
      isCardinalized: false,
    },
    rawValue: 70,
    distributionContract: {
      populationId: 'SYNTHETIC_cohort_A',
      referencePopulationCompatible: true,
      cohortSize: 100,
      method: 'z_score',
      referenceMean: 50,
      referenceSd: 10,
      provenanceNote: 'QA19 N08 z-score test',
    },
  });
  assertApprox(n08Z.normalizedValue, 2.0, 1e-6, 'QA19 N08 standardized z-score');
  assertThrowsType(
    () =>
      normalizeQ01Indicator({
        methodId: 'N08',
        scale: {
          scaleType: 'bounded_interval',
          unit: 'percentile_0_1',
          polarity: 'benefic_supportive',
          orientation: 'higher_is_stronger',
          isCardinalized: false,
        },
        rawValue: 5,
        distributionContract: {
          populationId: 'LIVE_CHARTS_UNVALIDATED',
          referencePopulationCompatible: true,
          cohortSize: 100,
          method: 'percentile',
          referenceValues: [1, 2, 3],
          chartPopulationCalibrationAttempt: true,
          provenanceNote: 'Blocked chart calibration probe',
        },
      }),
    Q01UsagePolicyBlockedError,
    'QA19 N08 live chart-population calibration blocked'
  );
  console.log('✓ QA19 (Normalization N01–N08 & K05 Three-Valued Gate) passed.');

  // --------------------------------------------------------------------------
  // QA09: Ordinal Preservation & Non-Cardinal Guard (N04 & QI04)
  // --------------------------------------------------------------------------
  const ordinalScale = {
    scaleType: 'ordinal' as const,
    unit: 'vedic_dignity_rank',
    polarity: 'neutral' as const,
    orientation: 'non_directional' as const,
    isCardinalized: false,
  };
  const n04 = normalizeQ01Indicator({
    methodId: 'N04',
    scale: ordinalScale,
    rawValue: 'moolatrikona',
    ordinalRank: 2,
    totalLevels: 7,
    categoryLabel: 'moolatrikona',
  });
  assert(
    n04.normalizedValue === null &&
      n04.ordinalDetails?.isCardinalized === false &&
      n04.ordinalDetails?.ordinalRank === 2,
    'QA09 N04 must preserve rank cleanly with normalizedValue=null & isCardinalized=false'
  );
  assertThrowsType(
    () =>
      normalizeQ01Indicator({
        methodId: 'N01',
        scale: ordinalScale,
        rawValue: 2,
        threshold: 7,
      }),
    Q01ScaleCompatibilityError,
    'QA09 N01 on ordinal scale blocked'
  );
  console.log('✓ QA09 (Ordinal Preservation & QI04 Non-Cardinal Guard) passed.');

  // --------------------------------------------------------------------------
  // QA10: Polarity Alignment & Signed Deviation (N02 & QI03)
  // --------------------------------------------------------------------------
  const bavScale = {
    scaleType: 'signed_balance' as const,
    unit: 'bindus_centered_4',
    polarity: 'bidirectional_signed' as const,
    orientation: 'signed_polarity_preserved' as const,
    isCardinalized: false,
  };
  const bavHigh = normalizeQ01Indicator({
    methodId: 'N02',
    scale: bavScale,
    rawValue: 6,
    midpoint: 4,
    halfSpan: 4,
  });
  const bavLow = normalizeQ01Indicator({
    methodId: 'N02',
    scale: bavScale,
    rawValue: 2,
    midpoint: 4,
    halfSpan: 4,
  });
  assertApprox(bavHigh.normalizedValue, 0.5, 1e-6, 'QA10 BAV 6 => +0.5');
  assertApprox(bavLow.normalizedValue, -0.5, 1e-6, 'QA10 BAV 2 => -0.5');
  assertThrowsType(
    () =>
      normalizeQ01Indicator({
        methodId: 'N02',
        scale: {
          scaleType: 'bounded_interval',
          unit: 'ratio',
          polarity: 'neutral',
          orientation: 'non_directional',
          isCardinalized: false,
        },
        rawValue: 4,
        midpoint: 4,
        halfSpan: 4,
      }),
    Q01ScaleCompatibilityError,
    'QA10 N02 non-directional polarity guard'
  );
  console.log('✓ QA10 (Polarity Alignment & N02 Signed Deviation) passed.');

  // --------------------------------------------------------------------------
  // QA07: Competing Influence Channels (S vs C via safe_competing_ratio)
  // --------------------------------------------------------------------------
  const balancedConflict = evaluateQ01CompetingChannels({
    indexId: 'qa07_probe',
    entityId: 'Mars',
    property: 'influence',
    unit: 'virupas',
    supportiveChannels: [
      { key: 'jupiter_drishti', value: 30, unit: 'virupas' },
      { key: 'digbala_support', value: 20, unit: 'virupas' },
    ],
    constrainingChannels: [{ key: 'saturn_drishti', value: 48, unit: 'virupas' }],
  });
  assert(balancedConflict.supportingSumS === 50, 'QA07 S=50');
  assert(balancedConflict.constrainingSumC === 48, 'QA07 C=48');
  assert(balancedConflict.netBalance === 2, 'QA07 net=2');
  assert(balancedConflict.combinedIntensity === 98, 'QA07 combined=98');
  assert(balancedConflict.coexistenceMin === 48, 'QA07 coexistenceMin=48');
  assert(
    balancedConflict.highCoexistenceTension === true,
    'QA07 must flag highCoexistenceTension when S=50 & C=48 coexist'
  );

  const zeroConflict = evaluateQ01CompetingChannels({
    indexId: 'qa07_zero',
    entityId: 'Mercury',
    property: 'influence',
    unit: 'virupas',
    supportiveChannels: [],
    constrainingChannels: [],
  });
  assert(
    zeroConflict.denominatorZeroGuardApplied === true &&
      zeroConflict.relativeOrientation === null &&
      zeroConflict.relativeBalance === null,
    'QA07 S+C=0 zero-denominator guard must emit null relative ratios'
  );

  assertThrowsType(
    () =>
      evaluateQ01CompetingChannels({
        indexId: 'qa07_mixed_units',
        entityId: 'Mars',
        property: 'influence',
        unit: 'virupas',
        supportiveChannels: [{ key: 's1', value: 30, unit: 'virupas' }],
        constrainingChannels: [{ key: 'c1', value: 2, unit: 'bindus' }],
      }),
    Q01ScaleCompatibilityError,
    'QA07 mixed units blocked cleanly'
  );
  console.log('✓ QA07 (Competing Channels S vs C via safe_competing_ratio) passed.');

  // --------------------------------------------------------------------------
  // QA13: Explicit Weighting Policies W01–W06 & Tier / AC* Guards
  // --------------------------------------------------------------------------
  assertThrowsType(
    () =>
      resolveQ01ExplicitWeights({
        weightingPolicyId: null,
        itemKeys: ['a', 'b'],
      }),
    Q01ScaleCompatibilityError,
    'QA13 omitted weightingPolicyId rejected (QI04)'
  );
  assertThrowsType(
    () =>
      resolveQ01ExplicitWeights({
        weightingPolicyId: 'W02',
        itemKeys: ['AC1', 'b'],
        explicitWeights: { AC1: 0.5, b: 0.5 },
      }),
    Q01AuthorityMultiplierError,
    'QA13 AC1 token rejected (QI02)'
  );
  const w01 = resolveQ01ExplicitWeights({
    weightingPolicyId: 'W01',
    itemKeys: ['a', 'b'],
    explicitDeclarationRationale: 'QA13 explicit uniform declaration',
  });
  assertApprox(w01.normalizedSum, 1.0, 1e-6, 'QA13 W01 simplex sum');

  const w03 = resolveQ01ExplicitWeights({
    weightingPolicyId: 'W03',
    itemKeys: ['a', 'b'],
    explicitWeights: { a: 0.5, b: 0.5 },
    criticalityScores: { a: 1.0, b: 0.0 },
    criticalityAlpha: 0.5,
  });
  assert(w03.normalizedWeights.a > w03.normalizedWeights.b, 'QA13 W03 criticality boosts a');

  const w04 = resolveQ01ExplicitWeights({
    weightingPolicyId: 'W04',
    itemKeys: ['a', 'b'],
    explicitWeights: { a: 0.5, b: 0.5 },
    methodologicalConventionId: 'bphs_convention_1',
    dependabilityScores: { a: 1.0, b: 0.2 },
  });
  // W04 is Methodological origin — dependability MUST NOT silently multiply/alter weights or magnitudes
  assertApprox(w04.normalizedWeights.a, 0.5, 1e-6, 'QA13 W04 dependability isolated from weight (a)');
  assertApprox(w04.normalizedWeights.b, 0.5, 1e-6, 'QA13 W04 dependability isolated from weight (b)');
  assert(w04.methodologicalConventionId === 'bphs_convention_1', 'QA13 W04 convention preserved');

  // W05 is Expert-proposed research weighting (experimental/diagnostic only; dispersion never relevance)
  assertThrowsType(
    () =>
      resolveQ01ExplicitWeights({
        weightingPolicyId: 'W05',
        itemKeys: ['a', 'b'],
        explicitWeights: { a: 0.5, b: 0.5 },
        usagePolicyTier: 'analytical',
      }),
    Q01UsagePolicyBlockedError,
    'QA13 W05 blocked outside experimental/diagnostic'
  );
  const w05 = resolveQ01ExplicitWeights({
    weightingPolicyId: 'W05',
    itemKeys: ['a', 'b'],
    explicitWeights: { a: 0.5, b: 0.5 },
    usagePolicyTier: 'experimental',
    dispersionSeriesByKey: { a: [10, 10, 10], b: [2, 10, 18] },
  });
  assertApprox(w05.normalizedWeights.a, 0.5, 1e-6, 'QA13 W05 dispersion does not fabricate relevance weight (a)');
  assertApprox(w05.normalizedWeights.b, 0.5, 1e-6, 'QA13 W05 dispersion does not fabricate relevance weight (b)');

  // W06 Empirically calibrated: fail-closed blocked across ALL tiers (including experimental!) without calibrationEvidenceId
  for (const blockedTier of ['experimental', 'diagnostic', 'analytical', 'consumer', 'empirically_supported'] as const) {
    assertThrowsType(
      () =>
        resolveQ01ExplicitWeights({
          weightingPolicyId: 'W06',
          itemKeys: ['a', 'b'],
          explicitWeights: { a: 0.6, b: 0.4 },
          usagePolicyTier: blockedTier,
        }),
      Q01UsagePolicyBlockedError,
      `QA13 W06 fail-closed blocked under ${blockedTier} without calibrationEvidenceId`
    );
  }
  const w06CalibratedExp = resolveQ01ExplicitWeights({
    weightingPolicyId: 'W06',
    itemKeys: ['a', 'b'],
    explicitWeights: { a: 0.7, b: 0.3 },
    usagePolicyTier: 'experimental',
    calibrationEvidenceId: 'cal_dataset_2026_v1',
  });
  assertApprox(w06CalibratedExp.normalizedWeights.a, 0.7, 1e-6, 'QA13 W06 unlocked on experimental with calibrationEvidenceId');
  console.log('✓ QA13 (Weighting Origins W01–W06 & Tier/Dependability/Calibration Enforcement) passed.');

  // --------------------------------------------------------------------------
  // QA11: Aggregation Operators A01–A08
  // --------------------------------------------------------------------------
  const makeRatioInd = (
    key: string,
    val: number | null,
    state: QuantitativeIndicatorRecord['measurementState'] = 'measured',
    polarity: QuantitativeIndicatorRecord['scale']['polarity'] = 'benefic_supportive'
  ): QuantitativeIndicatorRecord => ({
    indicatorId: `qir_${key}`,
    indexId: 'qa11_idx',
    dimensionId: 'dim_qa11',
    indicatorKey: key,
    entityId: 'Sun',
    entityRef: { type: 'planet', id: 'Sun', name: 'Sun' },
    property: 'capacity',
    scale: {
      scaleType: 'ratio',
      unit: 'ratio',
      polarity,
      orientation: 'higher_is_stronger',
      isCardinalized: false,
    },
    measurementState: state,
    rawValue: val,
    normalizedValue: val,
    normalizationMethodId: 'N01',
    trustCeiling: state === 'provisional' ? 'provisional' : 'usable',
    sourceEvidenceIds: [`ev_${key}`],
    gatingAuditId: 'qgate_qa11',
    independenceAuditId: null,
    transitionAuditId: null,
    limitations: [],
    empiricalStatus: 'not_validated',
  });

  const a01 = aggregateQ01Dimension({
    indexId: 'qa11_idx',
    dimensionId: 'dim_qa11',
    entityId: 'Sun',
    property: 'capacity',
    dimensionType: 'compensatory',
    aggregationMethodId: 'A01',
    indicators: [makeRatioInd('i1', 1.2), makeRatioInd('i2', 0.8)],
    weightingPolicyId: 'W02',
    explicitWeights: { i1: 0.75, i2: 0.25 },
  });
  assertApprox(a01.scalarValue, 1.1, 1e-6, 'QA11 A01 weighted arithmetic');

  // A02 zero-collapse tracking + negative rejection
  const a02Zero = aggregateQ01Dimension({
    indexId: 'qa11_idx',
    dimensionId: 'dim_qa11',
    entityId: 'Sun',
    property: 'capacity',
    dimensionType: 'complementary',
    aggregationMethodId: 'A02',
    indicators: [makeRatioInd('i1', 1.4), makeRatioInd('i2', 0)],
    weightingPolicyId: 'W02',
    explicitWeights: { i1: 0.5, i2: 0.5 },
  });
  assert(
    a02Zero.scalarValue === 0 && a02Zero.zeroCollapseOccurred === true,
    'QA11 A02 must emit scalarValue=0 with zeroCollapseOccurred=true'
  );
  assertThrowsType(
    () =>
      aggregateQ01Dimension({
        indexId: 'qa11_idx',
        dimensionId: 'dim_qa11',
        entityId: 'Sun',
        property: 'capacity',
        dimensionType: 'complementary',
        aggregationMethodId: 'A02',
        indicators: [makeRatioInd('i1', 1.2), makeRatioInd('i2', -0.1)],
        weightingPolicyId: 'W02',
        explicitWeights: { i1: 0.5, i2: 0.5 },
      }),
    Q01ScaleCompatibilityError,
    'QA11 A02 negative rejected'
  );

  // A03 Limiting-Factor Aggregation: minimum of mandatory conditions (PRESERVES legitimate 0, vetoes indeterminate/missing)
  const a03LegitZero = aggregateQ01Dimension({
    indexId: 'qa11_idx',
    dimensionId: 'dim_qa11_a03',
    entityId: 'Sun',
    property: 'capacity',
    dimensionType: 'mandatory_prerequisite',
    aggregationMethodId: 'A03',
    indicators: [makeRatioInd('i1', 1.2), makeRatioInd('i2', 0)],
    vetoThreshold: 0.2,
  });
  assert(
    a03LegitZero.scalarValue === 0 && a03LegitZero.vetoTriggered === true,
    'QA11 A03 must preserve legitimate zero-valued mandatory limiting factor'
  );
  const a03MissingBlocked = aggregateQ01Dimension({
    indexId: 'qa11_idx',
    dimensionId: 'dim_qa11_a03_miss',
    entityId: 'Sun',
    property: 'capacity',
    dimensionType: 'mandatory_prerequisite',
    aggregationMethodId: 'A03',
    indicators: [makeRatioInd('i1', 1.2), makeRatioInd('i2', null, 'indeterminate')],
  });
  assert(
    a03MissingBlocked.scalarValue === null && a03MissingBlocked.vetoTriggered === true,
    'QA11 A03 indeterminate mandatory condition must emit scalarValue=null'
  );

  // Separate optional weighted_harmonic_mean calculates positive mean and rejects <= 0 cleanly
  const harmOk = evaluateWeightedHarmonicMean({
    itemValues: { i1: 1, i2: 3 },
    weightingPolicyId: 'W02',
    explicitWeights: { i1: 0.5, i2: 0.5 },
  });
  assertApprox(harmOk.scalarValue, 1.5, 1e-6, 'QA11 weighted_harmonic_mean positive');
  assertThrowsType(
    () =>
      evaluateWeightedHarmonicMean({
        itemValues: { i1: 1.2, i2: 0 },
        weightingPolicyId: 'W02',
        explicitWeights: { i1: 0.5, i2: 0.5 },
      }),
    Q01ScaleCompatibilityError,
    'QA11 weighted_harmonic_mean zero rejected'
  );

  // A04 Alternative Sufficient Pathway Aggregation (max of genuinely sufficient alternatives)
  const a04AltMax = aggregateQ01Dimension({
    indexId: 'qa11_idx',
    dimensionId: 'dim_qa11_a04',
    entityId: 'Sun',
    property: 'capacity',
    dimensionType: 'alternative_sufficient',
    aggregationMethodId: 'A04',
    indicators: [makeRatioInd('i1', 0.4), makeRatioInd('i2', 1.3), makeRatioInd('i3', null, 'missing')],
    sufficientAlternativeKeys: ['i1', 'i2'],
    sufficiencyThreshold: 0.5,
  });
  assertApprox(a04AltMax.scalarValue, 1.3, 1e-6, 'QA11 A04 max sufficient alternative');

  // A05 Conditional aggregation with explicit prerequisite states (fulfilled vs failed vs indeterminate; no fallback)
  const a05Fulfilled = aggregateQ01Dimension({
    indexId: 'qa11_idx',
    dimensionId: 'dim_qa11_a05_ok',
    entityId: 'Sun',
    property: 'capacity',
    dimensionType: 'complementary',
    aggregationMethodId: 'A05',
    indicators: [makeRatioInd('i1', 1.2), makeRatioInd('i2', 0.8)],
    prerequisiteStates: [{ id: 'p1', state: 'fulfilled' }],
    conditionalSubAggregationMethodId: 'A01',
    weightingPolicyId: 'W02',
    explicitWeights: { i1: 0.75, i2: 0.25 },
  });
  assertApprox(a05Fulfilled.scalarValue, 1.1, 1e-6, 'QA11 A05 fulfilled dispatches A01');

  const a05Failed = aggregateQ01Dimension({
    indexId: 'qa11_idx',
    dimensionId: 'dim_qa11_a05_fail',
    entityId: 'Sun',
    property: 'capacity',
    dimensionType: 'complementary',
    aggregationMethodId: 'A05',
    indicators: [makeRatioInd('i1', 1.2), makeRatioInd('i2', 0.8)],
    prerequisiteStates: [{ id: 'p1', state: 'failed', reason: 'Required dignity missing' }],
    conditionalSubAggregationMethodId: 'A01',
    weightingPolicyId: 'W02',
    explicitWeights: { i1: 0.75, i2: 0.25 },
  });
  assert(
    a05Failed.scalarValue === null && a05Failed.prerequisiteOutcome === 'failed',
    'QA11 A05 failed prerequisite must short-circuit to null'
  );

  const a05Indeterminate = aggregateQ01Dimension({
    indexId: 'qa11_idx',
    dimensionId: 'dim_qa11_a05_ind',
    entityId: 'Sun',
    property: 'capacity',
    dimensionType: 'complementary',
    aggregationMethodId: 'A05',
    indicators: [makeRatioInd('i1', 1.2), makeRatioInd('i2', 0.8)],
    prerequisiteStates: [{ id: 'p1', state: 'indeterminate' }],
    conditionalSubAggregationMethodId: 'A01',
    weightingPolicyId: 'W02',
    explicitWeights: { i1: 0.75, i2: 0.25 },
  });
  assert(
    a05Indeterminate.scalarValue === null && a05Indeterminate.prerequisiteOutcome === 'indeterminate',
    'QA11 A05 indeterminate prerequisite must short-circuit cleanly'
  );
  assertThrowsType(
    () =>
      aggregateQ01Dimension({
        indexId: 'qa11_idx',
        dimensionId: 'dim_qa11_a05_nofallback',
        entityId: 'Sun',
        property: 'capacity',
        dimensionType: 'complementary',
        aggregationMethodId: 'A05',
        indicators: [makeRatioInd('i1', 1.2)],
        prerequisiteStates: [{ id: 'p1', state: 'fulfilled' }],
      }),
    Q01ScaleCompatibilityError,
    'QA11 A05 rejects omitted conditionalSubAggregationMethodId (no fallback)'
  );

  // A06 Sequential transformation (ordered steps + K05 idempotency protection)
  const a06 = aggregateQ01Dimension({
    indexId: 'qa11_idx',
    dimensionId: 'dim_qa11_a06',
    entityId: 'Sun',
    property: 'capacity',
    dimensionType: 'compensatory',
    aggregationMethodId: 'A06',
    indicators: [makeRatioInd('i1', 1.2)],
    transformationSteps: [
      { stepId: 'attenuate', order: 1, operation: 'multiply', value: 0.75 },
      { stepId: 'floor', order: 2, operation: 'floor', value: 0.5 },
    ],
  });
  assert(
    a06.originalStateValue === 1.2 &&
      a06.modifiedStateValue === 0.9 &&
      a06.appliedStepsTrace?.length === 2,
    'QA11 A06 must emit appliedStepsTrace and separate original vs modified states'
  );
  assertThrowsType(
    () =>
      aggregateQ01Dimension({
        indexId: 'qa11_idx',
        dimensionId: 'dim_qa11_a06_idem',
        entityId: 'Sun',
        property: 'capacity',
        dimensionType: 'compensatory',
        aggregationMethodId: 'A06',
        indicators: [makeRatioInd('i1', 1.2)],
        transformationSteps: [
          {
            stepId: 'dup_step',
            order: 1,
            operation: 'multiply',
            value: 0.8,
            k05OrderKey: 'R_ALREADY_APPLIED:1',
          },
        ],
        transitionAudit: {
          transitionId: 't1',
          entityId: 'Sun',
          entityRef: { type: 'planet', id: 'Sun', name: 'Sun' },
          targetProperty: 'planetary_capacity',
          q01Property: 'capacity',
          originalValue: 1.2,
          originalStatus: 'measured',
          originalQualitativeClass: null,
          appliedModifiers: [],
          modifiedValue: 0.96,
          modifiedStatus: 'modified',
          modifiedQualitativeClass: null,
          residualConstraints: [],
          residualStatus: 'none',
          independentCompensation: [],
          separationFlag: 'I04_attenuation',
          isI05Cancellation: false,
          isI06Compensation: false,
          alreadyAppliedK05OrderKeys: ['R_ALREADY_APPLIED:1'],
          doubleApplicationPreventedCount: 0,
          trustCeiling: 'usable',
          empiricalStatus: 'not_validated',
        },
      }),
    Q01IndependenceViolationError,
    'QA11 A06 K05 double-apply blocked'
  );

  // A07 Bounded interaction aggregation (rejects unbounded interaction, clamps within declared bounds)
  const a07 = aggregateQ01Dimension({
    indexId: 'qa11_idx',
    dimensionId: 'dim_qa11_a07',
    entityId: 'Sun',
    property: 'capacity',
    dimensionType: 'compensatory',
    aggregationMethodId: 'A07',
    indicators: [makeRatioInd('i1', 0.9), makeRatioInd('i2', 0.9)],
    weightingPolicyId: 'W01',
    explicitDeclarationRationale: 'QA11 A07 uniform',
    interactionTerm: 0.4,
    interactionMinBound: -0.25,
    interactionMaxBound: 0.15,
  });
  assertApprox(a07.scalarValue, 1.05, 1e-6, 'QA11 A07 bounded interaction clamped (0.9 + 0.15)');
  assertThrowsType(
    () =>
      aggregateQ01Dimension({
        indexId: 'qa11_idx',
        dimensionId: 'dim_qa11_a07_unbounded',
        entityId: 'Sun',
        property: 'capacity',
        dimensionType: 'compensatory',
        aggregationMethodId: 'A07',
        indicators: [makeRatioInd('i1', 0.9), makeRatioInd('i2', 0.9)],
        weightingPolicyId: 'W01',
        explicitDeclarationRationale: 'QA11 A07 unbounded reject',
        interactionTerm: 0.1,
      }),
    Q01ScaleCompatibilityError,
    'QA11 A07 unbounded interaction rejected'
  );

  // A08 non-scalar preservation
  const a08 = aggregateQ01Dimension({
    indexId: 'qa11_idx',
    dimensionId: 'dim_qa11',
    entityId: 'Sun',
    property: 'capacity',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators: [makeRatioInd('i1', 1.2), makeRatioInd('i2', 0.5)],
  });
  assert(
    a08.scalarValue === null && a08.vectorValues?.i1 === 1.2 && a08.vectorValues?.i2 === 0.5,
    'QA11 A08 must preserve vectorValues with scalarValue=null'
  );
  console.log('✓ QA11 (Aligned Aggregations A01–A08 + Optional Harmonic Model) passed.');

  // --------------------------------------------------------------------------
  // QA12: Completeness Profiler & Optional-Only Weight Redistribution
  // --------------------------------------------------------------------------
  const cmpNaExcluded = evaluateQ01Completeness({
    indexId: 'qa12_idx',
    entityId: 'Rahu',
    items: [
      { id: 'shadbala', measurementState: 'not_applicable', mandatory: false, optionalRedistributable: false },
      { id: 'dignity', measurementState: 'measured', mandatory: true, optionalRedistributable: false },
      { id: 'nodal_axis', measurementState: 'measured', mandatory: false, optionalRedistributable: true },
    ],
  });
  assert(
    cmpNaExcluded.eligibleDenominator === 2 && cmpNaExcluded.measuredRatio === 1,
    'QA12 not_applicable must be excluded from eligibleDenominator'
  );

  const cmpMandMissing = evaluateQ01Completeness({
    indexId: 'qa12_idx',
    entityId: 'Mars',
    redistributionPolicy: 'proportional_optional_only',
    items: [
      { id: 'mand_req', measurementState: 'indeterminate', mandatory: true, optionalRedistributable: false, explicitWeight: 0.5 },
      { id: 'opt_1', measurementState: 'measured', mandatory: false, optionalRedistributable: true, explicitWeight: 0.5 },
    ],
  });
  assert(
    cmpMandMissing.mandatoryPrerequisitesSatisfied === false &&
      cmpMandMissing.compositeRollupBlocked === true &&
      cmpMandMissing.scalarAllowed === false &&
      cmpMandMissing.weightRedistribution?.applied === false,
    'QA12 missing mandatory prerequisite must block scalar rollup & forbid redistribution'
  );

  const cmpOptRedist = evaluateQ01Completeness({
    indexId: 'qa12_idx',
    entityId: 'Venus',
    redistributionPolicy: 'proportional_optional_only',
    items: [
      { id: 'mand_req', measurementState: 'measured', mandatory: true, optionalRedistributable: false, explicitWeight: 0.4 },
      { id: 'opt_1', measurementState: 'measured', mandatory: false, optionalRedistributable: true, explicitWeight: 0.2 },
      { id: 'opt_2', measurementState: 'missing', mandatory: false, optionalRedistributable: true, explicitWeight: 0.4 },
    ],
  });
  assert(
    cmpOptRedist.compositeRollupBlocked === false &&
      cmpOptRedist.weightRedistribution?.applied === true &&
      cmpOptRedist.redistributedOptionalDimensionIds.includes('opt_2'),
    'QA12 optional-only missing item must redistribute proportionally'
  );
  assertApprox(
    cmpOptRedist.weightRedistribution?.redistributedSum ?? null,
    1.0,
    1e-6,
    'QA12 redistributed weight sum === 1.0'
  );
  console.log('✓ QA12 (8-State Completeness & Optional-Only Redistribution) passed.');

  // --------------------------------------------------------------------------
  // QA05 & QA14: Uncertainty Bridge (#3/#5), Dependability & Asymmetric Propagation
  // --------------------------------------------------------------------------
  const moonEv = k01Repo.natalEvidence.filter((e) => e.subject.id === 'Moon').map((e) => e.evidenceId);
  const sunEv = k01Repo.natalEvidence.filter((e) => e.subject.id === 'Sun').map((e) => e.evidenceId);
  const depMixed = evaluateQ01Dependability({
    indexId: 'qa14_idx',
    entityId: 'Sun_Moon_Probe',
    k01Repo,
    evidenceIds: [...moonEv, ...sunEv],
    completeness: cmpOptRedist,
    channels: [
      { id: 'mand_ch', role: 'mandatory_prerequisite', dependabilityScore: 0.62, trustCeiling: 'provisional', usable: true },
      { id: 'comp_ch', role: 'complementary', dependabilityScore: 0.85, trustCeiling: 'usable', usable: true },
      { id: 'alt_a', role: 'alternative_sufficient', dependabilityScore: 0.4, trustCeiling: 'provisional', usable: true },
      { id: 'alt_b', role: 'alternative_sufficient', dependabilityScore: 0.94, trustCeiling: 'usable', usable: true },
    ],
  });
  assert(depMixed.mandatoryPathMinValue === 0.62, 'QA14 mandatory/complementary propagates minimum (0.62)');
  assert(depMixed.alternativePathBestValue === 0.94, 'QA14 alternative_sufficient propagates best usable (0.94)');
  assert(
    depMixed.axes.empiricalValidationReadiness === 0 &&
      depMixed.epistemicAxes?.empiricalValidation === 'not_validated' &&
      depMixed.empiricalStatus === 'not_validated',
    'QA14 empirical validation must stay 0 / not_validated'
  );
  assert(
    depMixed.overallDependabilityCeiling === 'provisional',
    'QA05/QA14 Issue Register #3/#5 provisional ceiling must propagate'
  );
  console.log('✓ QA05 & QA14 (Selective Uncertainty & 7-Axis Asymmetric Dependability) passed.');

  // --------------------------------------------------------------------------
  // QA15: Quantitative Sensitivity Engine (QS01–QS06) & Zero Baseline Mutation
  // --------------------------------------------------------------------------
  const sunInd1 = makeRatioInd('sun_shadbala', 1.08);
  const sunInd2 = makeRatioInd('sun_bav', 0.92, 'provisional');
  const baselineInds = [sunInd1, sunInd2];
  const baselineSnapshot = JSON.stringify(baselineInds);

  const sensResults = runQ01SensitivitySuite({
    indexId: 'qa15_sun_sensitivity',
    entityId: 'Sun',
    property: 'capacity',
    baselineIndicators: baselineInds,
    baselineValue: 1.016,
    aggregationMethodId: 'A01',
    weightingPolicyId: 'W02',
    explicitWeights: { sun_shadbala: 0.6, sun_bav: 0.4 },
    passFailThreshold: 1.0,
    k01Repo,
    methodologicalDivergenceProbe: {
      sunRawRupas: 5.4,
      sunThresholds: [5.0, 6.5], // 5.4/5.0=1.08 PASS vs 5.4/6.5=0.830769 FAIL => flip!
      moonCheshtaAyanaPakshaValue: 0.72,
      moonCheshtaStrictZeroValue: 0.0,
      passFailCutoff: 1.0,
    },
    comparisonPeerValues: { Mars: 1.01 },
  });

  assert(
    JSON.stringify(baselineInds) === baselineSnapshot,
    'QA15 baseline indicators MUST remain 100% unmutated after running QS01–QS06'
  );
  assert(sensResults.length === 6, 'QA15 must emit all 6 QS01–QS06 scenario records');
  assert(sensResults.every((s) => s.baselineMutated === false), 'QA15 baselineMutated must be false');
  const qs03 = sensResults.find((s) => s.scenarioCode === 'QS03');
  assert(
    Boolean(qs03 && qs03.passFailFlipped === true && qs03.stabilityClass === 'volatile'),
    'QA15 QS03 Sun 5.0R vs 6.5R (5.4R) must record passFailFlipped=true and volatile'
  );
  console.log('✓ QA15 (Sensitivity QS01–QS06, Issue #5 Flip, Zero Baseline Mutation) passed.');

  // --------------------------------------------------------------------------
  // QA20: Real Chris 4 End-to-End Phase 2 Measurement Proof
  // --------------------------------------------------------------------------
  const sunShadbalaEv = k01Repo.natalEvidence.find(
    (e) =>
      e.subject.id === 'Sun' &&
      (e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' ||
        e.observation.code === 'SHADBALA_MAJOR_SIX_BALA')
  );
  const sunBavEv = k01Repo.natalEvidence.find(
    (e) => e.subject.id === 'Sun' && e.observation.code === 'ASHTAKAVARGA_BHINNA_BAV'
  );
  const sunDigEv = k01Repo.natalEvidence.find(
    (e) => e.subject.id === 'Sun' && e.observation.code === 'VEDIC_D1_DIGNITY'
  );
  assert(Boolean(sunShadbalaEv && sunBavEv && sunDigEv), 'QA20 Chris 4 Sun evidence missing');

  const sunRupas =
    (sunShadbalaEv!.measurements.find((m) => m.metric.includes('rupa'))?.value as number) ?? 5.5;
  const sunBindus =
    (sunBavEv!.measurements.find((m) => m.metric.includes('bindu'))?.value as number) ?? 4;

  const indAudit = evaluateQ01EvidenceIndependence({
    k01Repo,
    evidenceIds: [sunShadbalaEv!.evidenceId, sunBavEv!.evidenceId],
    entityId: 'Sun',
    indexId: Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId,
    dimensionId: 'dim_intrinsic_capacity_non_composite',
  });

  const gateShad = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority,
    k05Interaction,
    candidate: {
      indexId: Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId,
      dimensionId: 'dim_intrinsic_capacity_non_composite',
      indicatorKey: 'shadbala_bphs_rupa_ratio',
      entityRef: sunShadbalaEv!.subject,
      subjectName: 'Sun',
      targetProperty: 'capacity',
      dimensionProperty: 'capacity',
      scale: Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.dimensions[0].indicatorSpecs[0].scale,
      expectedFrame: 'vedic_lahiri',
      expectedTemporalScope: 'natal_invariant',
      allowProvisionalEvidence: true,
      strictNonProvisional: false,
      usagePolicyTier: 'analytical',
      normalizationMethodId: 'N01',
      aggregationMethodId: 'A08',
      domainKind: 'shadbala',
      evidenceIds: [sunShadbalaEv!.evidenceId],
    },
  });

  const gateBav = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority,
    k05Interaction,
    candidate: {
      indexId: Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId,
      dimensionId: 'dim_intrinsic_capacity_non_composite',
      indicatorKey: 'bav_bindu_deviation',
      entityRef: sunBavEv!.subject,
      subjectName: 'Sun',
      targetProperty: 'capacity',
      dimensionProperty: 'capacity',
      scale: Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.dimensions[0].indicatorSpecs[1].scale,
      expectedFrame: 'vedic_lahiri',
      expectedTemporalScope: 'natal_invariant',
      allowProvisionalEvidence: true,
      strictNonProvisional: false,
      usagePolicyTier: 'analytical',
      normalizationMethodId: 'N02',
      aggregationMethodId: 'A08',
      domainKind: 'ashtakavarga',
      evidenceIds: [sunBavEv!.evidenceId],
    },
  });

  const qirShad = buildQuantitativeIndicatorRecord({
    indexId: Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId,
    dimensionId: 'dim_intrinsic_capacity_non_composite',
    spec: Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.dimensions[0].indicatorSpecs[0],
    entityRef: sunShadbalaEv!.subject,
    gatingAudit: gateShad.audit,
    independenceAuditId: indAudit.auditId,
    rawValue: sunRupas,
    normalizationContext: { threshold: 5.0, clampBounds: { min: 0, max: 3 } },
  });
  const qirBav = buildQuantitativeIndicatorRecord({
    indexId: Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId,
    dimensionId: 'dim_intrinsic_capacity_non_composite',
    spec: Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.dimensions[0].indicatorSpecs[1],
    entityRef: sunBavEv!.subject,
    gatingAudit: gateBav.audit,
    independenceAuditId: indAudit.auditId,
    rawValue: sunBindus,
    normalizationContext: { midpoint: 4, halfSpan: 4 },
  });

  const qdrSunCap = aggregateQ01Dimension({
    indexId: Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId,
    dimensionId: 'dim_intrinsic_capacity_non_composite',
    entityId: 'planet:Sun',
    property: 'capacity',
    dimensionType: 'non_aggregatable',
    aggregationMethodId: 'A08',
    indicators: [qirShad, qirBav],
    independenceAudit: indAudit,
  });
  assert(
    qdrSunCap.scalarValue === null &&
      qdrSunCap.vectorValues?.shadbala_bphs_rupa_ratio !== null &&
      qdrSunCap.empiricalStatus === 'not_validated',
    'QA20 real Chris 4 A08 dimension must preserve non-scalar vector'
  );
  console.log('✓ QA20 (Real Chris 4 End-to-End Phase 2 Pipeline) passed.');

  // --------------------------------------------------------------------------
  // QA21: Non-Finite Rejection, Zero-Coercion Guard, & Byte Determinism
  // --------------------------------------------------------------------------
  assertThrowsType(
    () =>
      normalizeQ01Indicator({
        methodId: 'N01',
        scale: {
          scaleType: 'ratio',
          unit: 'ratio',
          polarity: 'benefic_supportive',
          orientation: 'higher_is_stronger',
          isCardinalized: false,
        },
        rawValue: Number.NaN,
        threshold: 5.0,
      }),
    Q01NonFabricationError,
    'QA21 NaN rejected'
  );
  assertThrowsType(
    () =>
      normalizeQ01Indicator({
        methodId: 'N01',
        scale: {
          scaleType: 'ratio',
          unit: 'ratio',
          polarity: 'benefic_supportive',
          orientation: 'higher_is_stronger',
          isCardinalized: false,
        },
        rawValue: null,
        threshold: 5.0,
        throwOnMissing: true,
      }),
    Q01NonFabricationError,
    'QA21 missing baseline never coerced to 0'
  );

  // Determinism check
  const runA = JSON.stringify(
    runQ01SensitivitySuite({
      indexId: 'qa21_det',
      entityId: 'Sun',
      property: 'capacity',
      baselineIndicators: [qirShad, qirBav],
      baselineValue: 1.0,
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W01',
      explicitDeclarationRationale: 'determinism',
      k01Repo,
    })
  );
  const runB = JSON.stringify(
    runQ01SensitivitySuite({
      indexId: 'qa21_det',
      entityId: 'Sun',
      property: 'capacity',
      baselineIndicators: [qirShad, qirBav],
      baselineValue: 1.0,
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W01',
      explicitDeclarationRationale: 'determinism',
      k01Repo,
    })
  );
  assert(runA === runB, 'QA21 sensitivity suite must be 100% deterministic');
  console.log('✓ QA21 (Non-Finite Rejection, Zero-Coercion Guard, Determinism) passed.');

  // --------------------------------------------------------------------------
  // DEV06 Item 5: Contribution Reconstruction Tolerance, Mixed-Sign Share Block & QM02 Invariance
  // --------------------------------------------------------------------------
  const tracePos = traceQ01Contribution({
    indexId: 'dev06_trace_pos',
    dimensionId: 'dim_pos',
    dimensionType: 'compensatory',
    entityId: 'Sun',
    property: 'capacity',
    indicators: [makeRatioInd('i1', 1.2), makeRatioInd('i2', 0.8)],
    aggregationMethodId: 'A01',
    weightingPolicyId: 'W02',
    explicitWeights: { i1: 0.6, i2: 0.4 },
    explanationMethodId: 'QX01',
  });
  assert(
    tracePos.linearAttributionSupported === true &&
      tracePos.percentageAttributionAllowed === true &&
      tracePos.withinNumericalTolerance === true &&
      typeof tracePos.reconstructionError === 'number' &&
      tracePos.reconstructionError <= (tracePos.numericalTolerance ?? 1e-5),
    'DEV06 QX01 must report withinNumericalTolerance=true and reconstructionError <= numericalTolerance'
  );

  const traceSignedZero = traceQ01Contribution({
    indexId: 'dev06_trace_signed_zero',
    dimensionId: 'dim_signed',
    dimensionType: 'compensatory',
    entityId: 'Sun',
    property: 'capacity',
    indicators: [
      makeRatioInd('i1', 0.5, 'measured', 'bidirectional_signed'),
      makeRatioInd('i2', -0.5, 'measured', 'bidirectional_signed'),
    ],
    aggregationMethodId: 'A01',
    weightingPolicyId: 'W02',
    explicitWeights: { i1: 0.5, i2: 0.5 },
    explanationMethodId: 'QX01',
  });
  assert(
    traceSignedZero.percentageAttributionAllowed === false &&
      traceSignedZero.shareSum === null &&
      (traceSignedZero.linearShares ?? []).every((s) => s.sharePct === null && s.contributionShare === null),
    'DEV06 mixed-sign / zero-total A01 trace must block percentage shares cleanly'
  );

  const rankInvariant = evaluateQ01Ranking({
    indexId: 'dev06_qm02_inv',
    mode: 'partial_order_with_uncertainty_bands',
    entities: [
      {
        entityId: 'A_Dominant',
        scalarValue: 0.8,
        sensitivityMinObserved: 0.6,
        sensitivityMaxObserved: 0.9,
        matchedScenarioValues: { s1: 0.72, s2: 0.85 },
        measurementState: 'measured',
        trustCeiling: 'usable',
      },
      {
        entityId: 'B_Subordinate',
        scalarValue: 0.7,
        sensitivityMinObserved: 0.5,
        sensitivityMaxObserved: 0.82,
        matchedScenarioValues: { s1: 0.65, s2: 0.76 },
        measurementState: 'measured',
        trustCeiling: 'usable',
      },
    ],
  });
  assert(
    rankInvariant.incomparablePairs.length === 0 &&
      rankInvariant.orderedGroups[0]?.[0] === 'A_Dominant',
    'DEV06 QM02 must respect matched-scenario invariant dominance instead of flagging false interval-overlap incomparability'
  );
  console.log('✓ DEV06 Item 5 (Reconstruction Tolerance, Mixed-Sign Share Block, QM02 Invariant Dominance) passed.');

  console.log(
    '=== ALL Q01 PHASE 2 VERIFICATION CHECKS PASSED (QA05, QA07, QA09, QA10, QA11, QA12, QA13, QA14, QA15, QA19, QA20, QA21, DEV06) ==='
  );
}

run().catch((err) => {
  console.error('Q01 Phase 2 Verification Failed:', err);
  process.exit(1);
});
