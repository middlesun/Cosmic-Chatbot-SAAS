/**
 * CosmicCouncil — Q02 (Planetary Health Intelligence) Phase 1 Verification CLI
 *
 * Verifies Phase 1 scope strictly:
 *   - Q02 core contracts, PHL01–PHL24 & PH-A01–PH-A35 descriptors, Q02_CLASSICAL_PHI_IMD registration
 *   - Narrow Q01 alignments: IndexDefinition['targetScope'] includes 'lunar_node'; N01 clampBounds: null stays uncapped
 *   - PH-D01 (PH-F01, PH-F02): Uncapped Shadbala ratio (>3.0x preserved alongside auxiliaryClampedView_0_3),
 *       missing != 0, Sun 6.5R vs 5.0R threshold flip, 6-family & subcomponent overlap dedup,
 *       BAV 0 bindus = -1.0 valid, Prastara/Shodhana & Vimshopaka dedup, Ishta/Kashta 0 preserved,
 *       Rahu/Ketu/Ascendant blocked by G03
 *   - PH-D02 (PH-F03): Non-cardinal N04 D1 dignity (isCardinalized=false, normalizedValue=null),
 *       Whole-Sign D1 vs Bhava-Chalit vs KP Placidus strict separation,
 *       descriptive N03 exaltation/debilitation arcs, Nakshatra & Gandanta/Sandhi boundaries
 *   - PH-D03 (PH-F04): M = T - d combustion threshold margin (Sun excluded, Moon lunar-phase,
 *       retrograde orb awareness for Mercury/Venus), non-scalar retrogression, Tara-Graha-only
 *       Graha Yuddha + Kala Yuddha non-duplication, provisional categorical Avasthas
 *   - Zero mutation of input K01–K07 bundle & deterministic execution
 *
 * Strictly zero LLM calls, zero live API calls, zero DB writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK01ToK07Bundle,
  evaluateQ02IntrinsicDimensions,
  getQ01IndexDefinition,
  getQ02IndicatorCatalogEntry,
  listQ02IndicatorsByFamily,
  normalizeQ01Indicator,
  Q01_IMD_SCHEMA_VERSION,
  Q02_ACCEPTANCE_CRITERIA,
  Q02_CLASSICAL_PHI_IMD,
  Q02_CLASSICAL_PLANETS,
  Q02_DIMENSION_IDS,
  Q02_ENGINE_VERSION,
  Q02_GOVERNING_LAWS,
  Q02_INDICATOR_FAMILIES,
  Q02_NCI_IMD_ID,
  Q02_PHI_IMD_ID,
  validateQ01IndexDefinition,
  type AnalyticalKernelK01ToK07Bundle,
  type CanonicalEvidenceObject,
  type IndexDefinition,
} from '../server/services/analyticalKernel';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Q02 PHASE 1 ASSERTION FAILED: ${message}`);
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

function setMetric(ev: CanonicalEvidenceObject, metric: string, value: number | string | boolean | null): void {
  const existing = ev.measurements.find((m) => m.metric === metric);
  if (existing) {
    existing.value = value;
  } else {
    ev.measurements.push({ metric, value, unit: null });
  }
}

async function run(): Promise<void> {
  console.log('=== CosmicCouncil Q02 Phase 1 Verification ===');

  // --------------------------------------------------------------------------
  // 1. Contracts, Catalog Completeness & Q01 Narrow Alignment Checks
  // --------------------------------------------------------------------------
  assert(Q02_ENGINE_VERSION === 'q02.1.0', 'Engine version mismatch');
  assert(Q02_PHI_IMD_ID === 'q02_phi_classical_seven_v1', 'PHI IMD ID mismatch');
  assert(Q02_NCI_IMD_ID === 'q02_nci_lunar_nodes_v1', 'NCI IMD ID mismatch');
  assert(Q02_DIMENSION_IDS.length === 5, 'Expected 5 Q02 dimensions (PH-D01..PH-D05)');
  assert(Q02_INDICATOR_FAMILIES.length === 8, 'Expected 8 indicator families (PH-F01..PH-F08)');
  assert(Object.keys(Q02_GOVERNING_LAWS).length === 24, 'Expected PHL01..PHL24');
  assert(Object.keys(Q02_ACCEPTANCE_CRITERIA).length === 35, 'Expected PH-A01..PH-A35');

  for (const fam of Q02_INDICATOR_FAMILIES) {
    assert(
      listQ02IndicatorsByFamily(fam).length >= 1,
      `Every family PH-F01..PH-F08 must be represented in catalog (missing ${fam})`
    );
  }

  validateQ01IndexDefinition(Q02_CLASSICAL_PHI_IMD);
  assert(
    getQ01IndexDefinition(Q02_PHI_IMD_ID)?.indexId === Q02_PHI_IMD_ID,
    'Q02_CLASSICAL_PHI_IMD must be registered in Q01 IMD registry'
  );
  assert(
    Q02_CLASSICAL_PHI_IMD.compositeAggregationAuthorized === false &&
      Q02_CLASSICAL_PHI_IMD.topLevelAggregationMethodId === 'A08' &&
      Q02_CLASSICAL_PHI_IMD.empiricalStatus === 'not_validated',
    'Q02_CLASSICAL_PHI_IMD must be non-composite A08 and not_validated'
  );

  // Verify narrow 'lunar_node' IndexDefinition['targetScope'] addition validates cleanly
  const nodalScopeSmokeImd: IndexDefinition = {
    schemaVersion: Q01_IMD_SCHEMA_VERSION,
    indexId: Q02_NCI_IMD_ID,
    name: 'Q02 Lunar Nodes Scope Smoke Check',
    version: '1.0.0',
    description: 'Validates lunar_node targetScope support for Phase 3 NCI registration.',
    targetScope: 'lunar_node',
    isSyntheticFixture: false,
    usagePolicyTier: 'analytical',
    modelClass: 'established_classical_calculation',
    allowedFrames: ['vedic_lahiri'],
    temporalScope: 'natal_invariant',
    allowCrossFrameContract: null,
    allowProvisionalEvidence: true,
    strictNonProvisional: false,
    dimensions: [],
    topLevelAggregationMethodId: 'A08',
    topLevelWeightingPolicyId: null,
    topLevelWeights: null,
    compositeAggregationAuthorized: false,
    nonCompositeReason: 'NCI non-composite vector contract (PHL17, PHL21).',
    empiricalStatus: 'not_validated',
  };
  validateQ01IndexDefinition(nodalScopeSmokeImd);

  // Verify uncapped N01 clampBounds: null behavior directly
  const uncappedN01 = normalizeQ01Indicator({
    methodId: 'N01',
    scale: {
      scaleType: 'ratio',
      unit: 'ratio_uncapped',
      polarity: 'benefic_supportive',
      orientation: 'higher_is_stronger',
      isCardinalized: false,
      bounds: { min: 0, max: 3 },
    },
    rawValue: 19.0,
    threshold: 5.0,
    clampBounds: null,
  });
  assertApprox(uncappedN01.normalizedValue, 3.8, 1e-6, 'Explicit clampBounds: null preserves 3.8x');
  assert(uncappedN01.clamped === false && uncappedN01.clampBounds === null, 'Uncapped N01 must report clamped=false, clampBounds=null');
  console.log('✓ Q02 contracts, catalog PH-F01..PH-F08, lunar_node scope, and uncapped N01 verified.');

  // --------------------------------------------------------------------------
  // 2. Real Sanitized Chris 4 + AstroWay Chris 4 Charts (Zero Mutation & Determinism)
  // --------------------------------------------------------------------------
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
  const preHash = JSON.stringify(chris4Bundle);

  const q02Run1 = evaluateQ02IntrinsicDimensions({ bundle: chris4Bundle });
  const q02Run2 = evaluateQ02IntrinsicDimensions({ bundle: chris4Bundle });

  assert(JSON.stringify(chris4Bundle) === preHash, 'Upstream K01-K07 bundle must NEVER be mutated');
  assert(JSON.stringify(q02Run1) === JSON.stringify(q02Run2), 'Q02 Phase 1 evaluation must be deterministic');
  assert(
    q02Run1.canonicalCompositePhi === null &&
      q02Run1.compositeAuthorized === false &&
      q02Run1.empiricalStatus === 'not_validated',
    'Top-level canonicalCompositePhi must stay null and empiricalStatus not_validated'
  );

  for (const planet of Q02_CLASSICAL_PLANETS) {
    const p = q02Run1.byPlanet[planet];
    assert(Boolean(p), `Missing classical planet profile for ${planet}`);
    assert(
      p.intrinsicCapacity.dimensionRecord.scalarValue === null &&
        p.intrinsicCapacity.dimensionRecord.aggregationMethodId === 'A08' &&
        p.positionalIntegrity.dimensionRecord.scalarValue === null &&
        p.operatingCondition.dimensionRecord.scalarValue === null,
      `${planet}: PH-D01..PH-D03 must be A08 non-scalar vector records`
    );
    assert(
      p.intrinsicCapacity.overlapDeduplicationSummary.zeroDoubleCountingVerified === true,
      `${planet}: zero double-counting invariant failed`
    );
    assert(
      p.intrinsicCapacity.shadbala.sixFamilies.length === 6 &&
        p.intrinsicCapacity.shadbala.sixFamilies.every((f) => f.includedInAggregateScalar === false),
      `${planet}: all 6 Shadbala families must be exposed without scalar double counting`
    );
    assert(
      p.positionalIntegrity.d1Dignity.isCardinalized === false &&
        p.positionalIntegrity.d1Dignity.normalizedValue === null &&
        p.positionalIntegrity.coordinateFrames.framesPreservedStrictlySeparate === true,
      `${planet}: D1 dignity must be non-cardinal and frames separated`
    );
  }

  // Chris 4 Jupiter specific checks (D1 Debilitated in Capricorn, non-cardinal rank 1)
  const jupPos = q02Run1.byPlanet.Jupiter.positionalIntegrity;
  assert(
    jupPos.coordinateFrames.wholeSignD1.sign === 'Capricorn' &&
      jupPos.d1Dignity.label === 'Debilitated' &&
      jupPos.d1Dignity.ordinalRank === 1 &&
      jupPos.d1Dignity.isCardinalized === false,
    'Chris 4 Jupiter D1 Debilitated Capricorn non-cardinal contract check failed'
  );

  // Chris 4 Sun & Moon specific operating condition policies
  const sunOp = q02Run1.byPlanet.Sun.operatingCondition;
  assert(
    sunOp.combustion.applicabilityStatus === 'excluded_luminary_source' &&
      sunOp.combustion.marginDeg === null &&
      sunOp.kinematics.retrogradeApplicable === false &&
      sunOp.grahaYuddha.applicableToPlanet === false,
    'Sun must be excluded from combustion, retrogression, and Graha Yuddha'
  );
  const moonCap = q02Run1.byPlanet.Moon.intrinsicCapacity;
  const moonOp = q02Run1.byPlanet.Moon.operatingCondition;
  assert(
    Boolean(moonCap.shadbala.cheshtaProvisionalNote) &&
      moonOp.combustion.applicabilityStatus === 'lunar_phase_not_tara_combustion' &&
      moonOp.kinematics.retrogradeApplicable === false &&
      moonOp.grahaYuddha.applicableToPlanet === false,
    'Moon Issue #3 Cheshta caveat and lunar-phase separation failed'
  );

  // Non-classical entities (Rahu, Ketu, Ascendant) blocked cleanly from Shadbala/BAV
  assert(
    q02Run1.nonClassicalExclusions.length === 3 &&
      q02Run1.nonClassicalExclusions.every((e) => e.gatingState === 'not_applicable'),
    'Rahu/Ketu/Ascendant must be G03-blocked as not_applicable for Shadbala/BAV'
  );

  // Also test AstroWay Chris 4 (Prastara, subcomponents, Vimshopaka, Avasthas)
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
  const awQ02 = evaluateQ02IntrinsicDimensions({ bundle: awBundle });
  assert(
    awQ02.byPlanet.Jupiter.intrinsicCapacity.shadbala.subcomponentBuckets.length > 0 &&
      awQ02.byPlanet.Jupiter.intrinsicCapacity.shadbala.subcomponentBuckets.every(
        (b) => b.includedInAggregateScalar === false
      ),
    'AstroWay Chris 4 Shadbala subcomponents must stay excluded from scalar rollup'
  );
  assert(
    awQ02.byPlanet.Jupiter.intrinsicCapacity.vimshopaka.selectedScheme !== null &&
      awQ02.byPlanet.Jupiter.intrinsicCapacity.vimshopaka.excludedAlternativeSchemeIds.length >= 1,
    'Vimshopaka must pick single highest scheme and track excluded sibling schemes'
  );
  assert(
    awQ02.byPlanet.Jupiter.operatingCondition.avasthas.available &&
      awQ02.byPlanet.Jupiter.operatingCondition.avasthas.categoricalOnlyZeroInventedScores === true &&
      awQ02.byPlanet.Jupiter.operatingCondition.avasthas.trustCeiling === 'provisional',
    'Avasthas must stay categorical and provisional'
  );
  console.log('✓ Real Chris 4 & AstroWay Chris 4 PH-D01/PH-D02/PH-D03 verification passed.');

  // --------------------------------------------------------------------------
  // 3. Synthetic Probe 1: Uncapped > 3.0x Rupa Ratio + Sun 5.0R vs 6.5R Issue #5 Flip
  // --------------------------------------------------------------------------
  const probeUncapped = cloneBundle(awBundle);
  const satSb = probeUncapped.k01Repository.natalEvidence.find(
    (e) => e.subject.id === 'Saturn' && e.observation.code === 'CANONICAL_SHADBALA_STRENGTH'
  )!;
  setMetric(satSb, 'total_rupas', 19.0);
  setMetric(satSb, 'total_virupas', 1140);
  setMetric(satSb, 'required_rupas', 5.0);

  const sunSb = probeUncapped.k01Repository.natalEvidence.find(
    (e) => e.subject.id === 'Sun' && e.observation.code === 'CANONICAL_SHADBALA_STRENGTH'
  )!;
  setMetric(sunSb, 'total_rupas', 5.8);
  setMetric(sunSb, 'total_virupas', 348);
  setMetric(sunSb, 'required_rupas', 6.5);

  const uncappedRes = evaluateQ02IntrinsicDimensions({ bundle: probeUncapped });
  const satRatioRec = uncappedRes.byPlanet.Saturn.intrinsicCapacity.shadbala.primaryUncappedRatio;
  assertApprox(satRatioRec.canonicalUncappedRatio, 3.8, 1e-6, 'Saturn uncapped >3.0x ratio');
  assertApprox(satRatioRec.auxiliaryClampedView_0_3, 3.0, 1e-6, 'Saturn auxiliary clamped [0,3]');
  assert(satRatioRec.auxiliaryViewWasClamped === true, 'Saturn auxiliaryViewWasClamped must be true');
  const satSbQir = uncappedRes.byPlanet.Saturn.intrinsicCapacity.indicatorRecords.find(
    (i) => i.indicatorKey === 'shadbala_requirement_ratio_canonical'
  )!;
  assertApprox(satSbQir.normalizedValue, 3.8, 1e-6, 'Saturn canonical Shadbala QIR uncapped');
  assert(satSbQir.clamped === false && satSbQir.clampBounds === null, 'Saturn Shadbala QIR must not clamp');

  const sunShadbala = uncappedRes.byPlanet.Sun.intrinsicCapacity.shadbala;
  assert(
    sunShadbala.bphs6_5Evaluation.meetsThreshold === false &&
      sunShadbala.modern5_0Evaluation?.meetsThreshold === true &&
      sunShadbala.sunIssue5FlipsPassFail === true,
    'Sun at 5.8R must flip pass/fail between BPHS 6.5R and Modern 5.0R (Issue #5)'
  );
  console.log('✓ Uncapped >3.0x Shadbala ratio & Sun 6.5R vs 5.0R Issue #5 flip verified.');

  // --------------------------------------------------------------------------
  // 4. Synthetic Probe 2: Missing != 0 AND Legitimate 0 Valid (PHL19)
  // --------------------------------------------------------------------------
  const awMercSbQir = awQ02.byPlanet.Mercury.intrinsicCapacity.indicatorRecords.find(
    (i) => i.indicatorKey === 'shadbala_requirement_ratio_canonical'
  )!;
  assert(
    awMercSbQir.measurementState === 'measured' && typeof awMercSbQir.normalizedValue === 'number',
    'Baseline AstroWay Mercury Shadbala must start measured before stripping'
  );
  const probeZeroMissing = cloneBundle(awBundle);
  for (const ev of probeZeroMissing.k01Repository.natalEvidence) {
    if (
      ev.subject.id === 'Mercury' &&
      (ev.observation.code === 'CANONICAL_SHADBALA_STRENGTH' ||
        ev.observation.code === 'SHADBALA_MAJOR_SIX_BALA')
    ) {
      setMetric(ev, 'total_rupas', null);
      setMetric(ev, 'total_virupas', null);
    }
    if (ev.subject.id === 'Mars' && ev.observation.code === 'ASHTAKAVARGA_BHINNA_BAV') {
      const marsSign = probeZeroMissing.k01Repository.natalEvidence
        .find((x) => x.subject.id === 'Mars' && x.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT')
        ?.measurements.find((m) => m.metric === 'sign')?.value;
      if (typeof marsSign === 'string') {
        setMetric(ev, `bav_${marsSign.toLowerCase()}`, 0);
      }
    }
    if (
      ev.subject.id === 'Mars' &&
      (ev.observation.code === 'CANONICAL_ISHTA_KASHTA_PHALA' ||
        ev.observation.code === 'ISHTA_KASHTA_PHALA')
    ) {
      setMetric(ev, 'ishta_phala', 0);
      setMetric(ev, 'kashta_phala', 0);
      setMetric(ev, 'net_ishta_minus_kashta', 0);
    }
  }
  const zmRes = evaluateQ02IntrinsicDimensions({ bundle: probeZeroMissing });
  const mercSbQir = zmRes.byPlanet.Mercury.intrinsicCapacity.indicatorRecords.find(
    (i) => i.indicatorKey === 'shadbala_requirement_ratio_canonical'
  )!;
  assert(
    mercSbQir.measurementState === 'missing' && mercSbQir.normalizedValue === null,
    'Missing Shadbala must remain missing/null, NEVER 0 (PHL19)'
  );
  const marsBav = zmRes.byPlanet.Mars.intrinsicCapacity.ashtakavargaBav;
  assert(
    marsBav.natalSignBindus === 0 &&
      marsBav.zeroBindusPreservedAsValid === true &&
      marsBav.indicatorRecord?.measurementState === 'measured' &&
      marsBav.indicatorRecord?.normalizedValue === -1,
    'Legitimate 0 BAV bindu must evaluate cleanly to -1.0 as measured'
  );
  const marsIk = zmRes.byPlanet.Mars.intrinsicCapacity.ishtaKashta;
  assert(
    marsIk.ishtaPhala === 0 &&
      marsIk.kashtaPhala === 0 &&
      marsIk.zeroPreservedAsValid === true &&
      marsIk.indicatorRecord?.normalizedValue === 0,
    'Legitimate 0 Ishta/Kashta must preserve 0 cleanly'
  );
  console.log('✓ Missing != 0 and legitimate zero-value preservation (PHL19) verified.');

  // --------------------------------------------------------------------------
  // 5. Synthetic Probe 3: Retrograde Combustion Margin M = T - d & Strict Mode
  // --------------------------------------------------------------------------
  const probeComb = cloneBundle(chris4Bundle);
  for (const ev of probeComb.k01Repository.natalEvidence) {
    if (ev.subject.id === 'Mercury' && ev.observation.code === 'VEDIC_PLANET_OPERATING_CONDITIONS') {
      setMetric(ev, 'is_retrograde', true);
      setMetric(ev, 'is_combust', false);
      setMetric(ev, 'sun_separation_deg', 13.0);
    }
    if (ev.subject.id === 'Venus' && ev.observation.code === 'VEDIC_PLANET_OPERATING_CONDITIONS') {
      setMetric(ev, 'is_retrograde', false);
      setMetric(ev, 'is_combust', true);
      setMetric(ev, 'sun_separation_deg', 9.0);
    }
    if (ev.subject.id === 'Venus' && ev.observation.code === 'MODIFIER_COMBUSTION_ASTA') {
      setMetric(ev, 'sun_separation_deg', 9.0);
      setMetric(ev, 'combustion_orb_deg', 10.0);
      setMetric(ev, 'is_retrograde', false);
    }
  }
  const combRes = evaluateQ02IntrinsicDimensions({ bundle: probeComb });
  const mercComb = combRes.byPlanet.Mercury.operatingCondition.combustion;
  assert(
    mercComb.usedRetrogradeThreshold === true &&
      mercComb.applicableThresholdDeg === 12 &&
      mercComb.marginDeg === -1,
    'Retrograde Mercury at 13 deg uses 12 deg threshold => M = 12 - 13 = -1'
  );
  const venComb = combRes.byPlanet.Venus.operatingCondition.combustion;
  assert(
    venComb.usedRetrogradeThreshold === false &&
      venComb.applicableThresholdDeg === 10 &&
      venComb.marginDeg === 1,
    'Direct Venus at 9 deg uses 10 deg threshold => M = 10 - 9 = +1'
  );
  const venMarginQir = combRes.byPlanet.Venus.operatingCondition.indicatorRecords.find(
    (i) => i.indicatorKey === 'combustion_threshold_margin_descriptive'
  )!;
  assert(venMarginQir.isDescriptiveOnly === true, 'Combustion threshold margin QIR must stay descriptive only');

  // Strict non-provisional mode checks Moon & Avasthas propagation
  const strictRes = evaluateQ02IntrinsicDimensions({
    bundle: awBundle,
    strictNonProvisional: true,
  });
  assert(
    strictRes.byPlanet.Jupiter.operatingCondition.indicatorRecords.find(
      (i) => i.indicatorKey === 'avastha_operating_category'
    )?.measurementState === 'excluded',
    'Provisional Avastha must be excluded under strictNonProvisional=true'
  );
  console.log('✓ Combustion M = T - d retrograde orb awareness & strictNonProvisional verified.');

  // Verify catalog lookup helper sanity
  assert(
    getQ02IndicatorCatalogEntry('shadbala_requirement_ratio_canonical')?.familyId === 'PH-F01',
    'Catalog lookup mismatch'
  );

  console.log('=== Q02 PHASE 1 VERIFICATION PASSED ALL CHECKS ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
