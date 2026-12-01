/**
 * Targeted Verification Suite for DEV08-A Mathematical Evaluation Closure & Targeted Corrections.
 * Pure offline verification against AstroWay & FreeAstroAPI Chris 4 fixtures + synthetic probes.
 * Zero paid API calls, zero LLM calls, zero DB writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  DEV08A_CLOSURE_VERSION,
  DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER,
  DEV08A_OUTSTANDING_REFINEMENT_REGISTER,
  CHART_INTELLIGENCE_OUTPUT_CATEGORIES,
  MATHEMATICAL_MODEL_APPROVAL_REGISTER,
  Q07_HOUSE_MODEL_APPROVAL_REGISTER,
  classifyChartIntelligenceOutput,
  buildAnalyticalKernelK01ToK07Bundle,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ02IntrinsicDimensions,
  evaluateQ02Phase2RelationalAndModification,
  evaluateQ02ExperimentalPolicy,
  evaluateQ03Q04CombinedPackage,
  evaluateQ03ExperimentalAhiModel,
  evaluateQ05Q06CombinedPackage,
  evaluateQ05Q06ExperimentalPolicy,
  evaluateQ07Q08CombinedPackage,
} from '../server/services/analyticalKernel';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`DEV08A CLOSURE ASSERTION FAILED: ${msg}`);
  }
}

async function run() {
  const startedAt = Date.now();
  const chris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const awRaw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/astroway-chris4-sanitized.json'),
      'utf8'
    )
  );

  // 1. Compile FreeAstroAPI + AstroWay Chris 4
  const faCompiled = adaptRealFreeAstroApiExport({
    fixtureId: 'chris4_fa_dev08a',
    sourceAssetFile: 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json',
    rawExportJson: chris4Raw,
  });
  const faBundle = buildAnalyticalKernelK01ToK07Bundle(faCompiled.compiledResult);
  const faQ01 = evaluateQ01FromK07Bundle(faBundle);
  const faQ02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: faBundle, q01Output: faQ01 });
  const faQ02Intrinsic = evaluateQ02IntrinsicDimensions({ bundle: faBundle });
  const faQ02Phase2 = evaluateQ02Phase2RelationalAndModification({ bundle: faBundle });
  const faQ03Q04 = evaluateQ03Q04CombinedPackage(faBundle, faQ02);

  const awInstant = resolveCanonicalBirthInstant(awRaw.canonicalInput);
  const awCompiled = compileV2FoundationalChart({
    instant: awInstant,
    astroWayRaw: awRaw.layerA,
    options: {
      targetDateIso: awRaw.targetDateIso,
      includeLocalModules: true,
      preferLocalAshtakavarga: true,
    },
  });
  const awBundle = buildAnalyticalKernelK01ToK07Bundle(awCompiled);
  const awQ01 = evaluateQ01FromK07Bundle(awBundle);
  const awQ02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: awBundle, q01Output: awQ01 });
  const awQ03Q04 = evaluateQ03Q04CombinedPackage(awBundle, awQ02);
  const awQ03 = awQ03Q04.q03.diagnostic;
  const awQ04 = awQ03Q04.q04.diagnostic;
  const awQ05Q06Pkg = evaluateQ05Q06CombinedPackage(awBundle, awQ02, awQ03, awQ04);
  const awFoundation = awQ05Q06Pkg.foundation;
  const awQ05Q06 = awQ05Q06Pkg.dimensionsAndComparison;

  // 2. Defect #1: AH-D01 safety margin normalization (0.987502 instead of 0.012498) & dependability separation
  const awBoundaryInd = awQ03.expandedForensic.foundationalStructuralProfile.ascendantPositionalCondition
    .q01IndicatorRecords[0];
  assert(
    awBoundaryInd &&
      awBoundaryInd.normalizationMethodId === 'N01' &&
      typeof awBoundaryInd.normalizedValue === 'number' &&
      awBoundaryInd.normalizedValue > 0.98 &&
      awBoundaryInd.normalizedValue <= 1.0 &&
      awBoundaryInd.isDescriptiveOnly === true &&
      awQ03.normalizedCanonical.crossCuttingOverlays.inputSensitivityRefs.some((r) =>
        r.startsWith('ascendant_boundary_dependability:')
      ),
    `AH-D01 boundary safety correction failed (got ${awBoundaryInd?.normalizedValue})`
  );

  // 3. Defects #2 & #3 & #6: Q03 AHI mandatory AH-D02, no AH-D06 concentration penalty, bounded [0,1]
  const awAhiExps = awQ03.expandedForensic.foundationalStructuralProfile.compositeAhiAndReleaseEligibility
    .experimentalEvaluations;
  assert(awAhiExps.length >= 4, 'Missing Q03 experimental runs');
  for (const er of awAhiExps) {
    assert(er.canonicalCompositeAhi === null && er.compositeAuthorized === false, 'Canonical AHI must remain null');
    if (er.request.aggregationMethodId !== 'A08') {
      assert(
        er.request.includedDimensionIds.includes('AH-D02') &&
          !er.request.includedDimensionIds.includes('AH-D06'),
        `Default Q03 request ${er.request.experimentModelId} must include AH-D02 and omit AH-D06`
      );
      if (er.experimentalCompositeValue !== null) {
        assert(
          er.experimentalCompositeValue >= 0 && er.experimentalCompositeValue <= 1,
          `Bounded Q03 AHI experimental output exceeded [0,1]: ${er.experimentalCompositeValue}`
        );
      }
    }
  }
  const ahiMissingLagReq = evaluateQ03ExperimentalAhiModel(awQ03, awBundle.k01Repository, {
    experimentModelId: 'probe_missing_lagnesh',
    label: 'Missing Lagnesh probe',
    usagePolicyTier: 'experimental',
    includedDimensionIds: ['AH-D01', 'AH-D03', 'AH-D04'],
    aggregationMethodId: 'A01',
    weightingPolicyId: 'W01',
    explicitWeights: { 'AH-D01': 0.34, 'AH-D03': 0.33, 'AH-D04': 0.33 },
    weightsProvenance: 'probe',
    cardinalizationPolicyIds: {},
    dependencyHandlingPolicy: 'none',
    modificationHandlingPolicy: 'none',
    completenessPolicy: 'none',
    strictNonProvisional: false,
    authorizedForProduction: false,
  });
  assert(
    ahiMissingLagReq.experimentalCompositeValue === null && Boolean(ahiMissingLagReq.blockedReason),
    'Q03 experimental AHI missing mandatory AH-D02 must fail closed'
  );
  const ahiD6Req = evaluateQ03ExperimentalAhiModel(awQ03, awBundle.k01Repository, {
    experimentModelId: 'probe_ahd06_penalty',
    label: 'AH-D06 penalty probe',
    usagePolicyTier: 'experimental',
    includedDimensionIds: ['AH-D01', 'AH-D02', 'AH-D06'],
    aggregationMethodId: 'A01',
    weightingPolicyId: 'W01',
    explicitWeights: { 'AH-D01': 0.34, 'AH-D02': 0.33, 'AH-D06': 0.33 },
    weightsProvenance: 'probe',
    cardinalizationPolicyIds: {},
    dependencyHandlingPolicy: 'none',
    modificationHandlingPolicy: 'none',
    completenessPolicy: 'none',
    strictNonProvisional: false,
    authorizedForProduction: false,
  });
  assert(
    ahiD6Req.experimentalCompositeValue === null && Boolean(ahiD6Req.blockedReason),
    'Q03 scalar AHI penalizing AH-D06 dependency concentration must fail closed'
  );

  // 4. Defect #4: Q02 mandatory Shadbala omission prevented
  const faPhiExp = evaluateQ02ExperimentalPolicy({
    policy: {
      policyId: 'dev08a_phi_gate_probe',
      label: 'Mandatory Shadbala gate probe',
      usagePolicyTier: 'experimental',
      eligibleDimensions: ['PH-D01', 'PH-D03', 'PH-D04'],
      excludeOrdinalDignityIndicators: true,
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W02',
      explicitWeights: { 'PH-D01': 0.5, 'PH-D03': 0.25, 'PH-D04': 0.25 },
      explicitDeclarationRationale: 'DEV08-A test',
      missingDataPolicy: 'redistribute_optional_only',
    },
    q02Intrinsic: faQ02Intrinsic,
    q02Phase2: faQ02Phase2,
  });
  assert(
    faPhiExp.byPlanet.Sun.experimentalCompositeValue === null &&
      faPhiExp.byPlanet.Sun.measurementState === 'missing',
    'FreeAstroAPI missing Shadbala must fail closed even under redistribute_optional_only'
  );

  // 5. Defects #5, #6, #7: YSI qualification gate, distinct/unavailable YS-D07, bounded [0,1], DSI cancellation/mitigation
  const dhanaId = Object.keys(awQ05Q06.yogaProfiles).find((k) => k.includes('Yoga_dhana_yoga'))!;
  const nbId = Object.keys(awQ05Q06.yogaProfiles).find((k) => k.includes('NeechaBhanga_Jupiter'))!;
  const unqualId = Object.keys(awQ05Q06.yogaProfiles).find(
    (k) => awQ05Q06.yogaProfiles[k].qualificationState === 'not_qualified'
  )!;
  assert(
    awQ05Q06.yogaProfiles[dhanaId].dimensions['YS-D02'].scalarValue! > 1.0 &&
      awQ05Q06.yogaProfiles[nbId].dimensions['YS-D07'].scalarValue === null,
    'Raw classical YS-D02 ratio (>1) must remain unaltered and constrained NB must keep YS-D07 null'
  );
  const dhanaA01 = evaluateQ05Q06ExperimentalPolicy({
    request: {
      indexTarget: 'YSI',
      policyId: 'ysi_exp_weighted_arithmetic_a01',
      configurationId: dhanaId,
      weightingPolicyId: 'W01',
      explicitWeights: { 'YS-D01': 0.3, 'YS-D02': 0.5, 'YS-D07': 0.2 },
    },
    foundation: awFoundation,
    yogaProfiles: awQ05Q06.yogaProfiles,
    doshaProfiles: awQ05Q06.doshaProfiles,
  });
  const unqualA01 = evaluateQ05Q06ExperimentalPolicy({
    request: {
      indexTarget: 'YSI',
      policyId: 'ysi_exp_weighted_arithmetic_a01',
      configurationId: unqualId,
      weightingPolicyId: 'W01',
      explicitWeights: { 'YS-D01': 0.3, 'YS-D02': 0.5, 'YS-D07': 0.2 },
    },
    foundation: awFoundation,
    yogaProfiles: awQ05Q06.yogaProfiles,
    doshaProfiles: awQ05Q06.doshaProfiles,
  });
  assert(
    dhanaA01.executed === true &&
      dhanaA01.experimentalCompositeValue! <= 1.0 &&
      unqualA01.executed === false,
    `YSI bounded [0,1] or qualification gate failed (dhana=${dhanaA01.experimentalCompositeValue})`
  );

  const mangalId = Object.keys(awQ05Q06.doshaProfiles).find((k) => k.includes('mangal'))!;
  const mangalA01 = evaluateQ05Q06ExperimentalPolicy({
    request: {
      indexTarget: 'DSI',
      policyId: 'dsi_exp_weighted_arithmetic_a01',
      configurationId: mangalId,
      weightingPolicyId: 'W01',
      explicitWeights: { 'DS-D01': 0.3, 'DS-D02': 0.5, 'DS-D05': 0.2 },
    },
    foundation: awFoundation,
    yogaProfiles: awQ05Q06.yogaProfiles,
    doshaProfiles: awQ05Q06.doshaProfiles,
  });
  const mangalBoundedA06 = evaluateQ05Q06ExperimentalPolicy({
    request: {
      indexTarget: 'DSI',
      policyId: 'dsi_exp_proportional_residual_bounded_a06',
      configurationId: mangalId,
      partialMitigationM: 0.4,
    },
    foundation: awFoundation,
    yogaProfiles: awQ05Q06.yogaProfiles,
    doshaProfiles: awQ05Q06.doshaProfiles,
  });
  assert(
    mangalA01.executed === true &&
      mangalA01.experimentalCompositeValue! <= 1.0 &&
      mangalBoundedA06.executed === true &&
      mangalBoundedA06.experimentalCompositeValue! <= 1.0 &&
      awQ05Q06.doshaProfiles[mangalId].originalCondition.originalAfflictionPotencyRatio! > 1.0,
    'DSI experimental bounds or raw ratio preservation failed'
  );

  // Reflect I05 cancellation in DSI experimental A06
  const cancelledMangalProf = {
    ...awQ05Q06.doshaProfiles[mangalId],
    residualCondition: {
      ...awQ05Q06.doshaProfiles[mangalId].residualCondition,
      residualStatus: 'qualified_cancellation_target_specific' as const,
    },
  };
  const cancelledA06 = evaluateQ05Q06ExperimentalPolicy({
    request: {
      indexTarget: 'DSI',
      policyId: 'dsi_exp_proportional_residual_bounded_a06',
      configurationId: mangalId,
    },
    foundation: awFoundation,
    yogaProfiles: awQ05Q06.yogaProfiles,
    doshaProfiles: { ...awQ05Q06.doshaProfiles, [mangalId]: cancelledMangalProf },
  });
  assert(
    cancelledA06.executed === true && cancelledA06.experimentalCompositeValue === 0,
    `I05 cancelled Dosha must reflect 0 residual in bounded A06 (got ${cancelledA06.experimentalCompositeValue})`
  );

  // 6. Defect #8: Q04 PAI preserves legitimate structural zeros without A03 false collapse
  const sunA03 = awQ04.expandedForensic.planetaryAuthorityProfiles.Sun.compositePaiAndReleaseEligibility
    .experimentalEvaluations.find((e) => e.request.experimentModelId === 'pai_exp_mandatory_limiting_a03');
  const marsA03 = awQ04.expandedForensic.planetaryAuthorityProfiles.Mars.compositePaiAndReleaseEligibility
    .experimentalEvaluations.find((e) => e.request.experimentModelId === 'pai_exp_mandatory_limiting_a03');
  assert(
    sunA03 &&
      marsA03 &&
      typeof sunA03.experimentalCompositeValue === 'number' &&
      sunA03.experimentalCompositeValue > 0 &&
      typeof marsA03.experimentalCompositeValue === 'number' &&
      marsA03.experimentalCompositeValue > 0,
    `Q04 PAI A03 collapsed legitimate structural zeros (Sun=${sunA03?.experimentalCompositeValue}, Mars=${marsA03?.experimentalCompositeValue})`
  );

  // 7. §§3, 4, 5, 6: Governance registers, 10-item refinement register & 7-category output distinction
  assert(
    DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER.registerVersion === DEV08A_CLOSURE_VERSION &&
      DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER.canonicalCompositesAuthorized === false &&
      DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER.architecturalPrincipleApprovalImpliesNumericalApproval === false &&
      Object.keys(DEV08A_EXPERIMENTAL_MATHEMATICAL_MODEL_REGISTER.modelsById).length >= 9 &&
      DEV08A_OUTSTANDING_REFINEMENT_REGISTER.length === 10 &&
      DEV08A_OUTSTANDING_REFINEMENT_REGISTER.every((i) => i.status === 'open_for_dashboard_refinement' && i.resolvedInDev08a === false),
    'DEV08-A experimental or refinement register failed invariants'
  );

  for (const entry of [
    ...Object.values(MATHEMATICAL_MODEL_APPROVAL_REGISTER),
    ...Object.values(Q07_HOUSE_MODEL_APPROVAL_REGISTER),
  ]) {
    assert(
      entry.ownerBeforeDev08 === 'Q07_Q08_model_evaluation_and_approval' &&
        entry.canonicalCompositeAuthorized === false &&
        entry.empiricalStatus === 'not_validated' &&
        Boolean(entry.descriptiveApprovalStatus) &&
        Array.isArray(entry.descriptiveReleaseRequirements) &&
        entry.empiricalValidationGate === 'DEV22_blocking_predictive_and_empirically_supported_claims',
      `Release governance separation incomplete on ${entry.modelKey}`
    );
  }

  const faQ07Q08 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: faBundle,
    q02Output: faQ02,
    q01Output: faQ01,
    q03Output: faQ03Q04.q03.diagnostic,
    q04Output: faQ03Q04.q04.diagnostic,
    options: {
      birthInstant: faCompiled.compiledResult.layerBMaster.canonicalBirthInstant,
    },
  });
  const recs = Object.values(
    faQ07Q08.q07ComparativeAndComposite.recommendationDossier.modelRecommendationByFamily
  );
  assert(
    faQ07Q08.q07ComparativeAndComposite.recommendationDossier.allCanonicalCompositesStrictlyNull === true &&
      recs.every(
        (r) =>
          r.canonicalCompositeAuthorized === false &&
          Array.isArray(r.descriptiveApprovalRequirements) &&
          r.descriptiveApprovalRequirements.length >= 2 &&
          r.empiricalValidationBlockers.length >= 2
      ),
    'Q07 RecommendationDossier descriptive vs DEV22 separation failed'
  );

  // Verify 7-category Chart Intelligence classifier
  assert(CHART_INTELLIGENCE_OUTPUT_CATEGORIES.length === 7, 'Expected 7 Chart Intelligence categories');
  assert(
    classifyChartIntelligenceOutput({ measurementState: 'measured', trustCeiling: 'usable' }).category ===
      'verified_mathematical_measurement' &&
      classifyChartIntelligenceOutput({ measurementState: 'measured', trustCeiling: 'usable', isClassicalCalculation: true }).category ===
        'classical_astrological_calculation' &&
      classifyChartIntelligenceOutput({ measurementState: 'measured', trustCeiling: 'usable', isMultidimensionalVector: true, aggregationMethodId: 'A08' }).category ===
        'multidimensional_analytical_profile' &&
      classifyChartIntelligenceOutput({ measurementState: 'measured', trustCeiling: 'usable', isExperimental: true }).category ===
        'experimental_composite_model' &&
      classifyChartIntelligenceOutput({ measurementState: 'measured', trustCeiling: 'usable', isApprovedDescriptiveComposite: true, compositeAuthorized: true }).category ===
        'approved_descriptive_composite' &&
      classifyChartIntelligenceOutput({ measurementState: 'missing', trustCeiling: 'blocked' }).category ===
        'missing_or_blocked_measurement' &&
      classifyChartIntelligenceOutput({ measurementState: 'provisional', trustCeiling: 'provisional' }).category ===
        'provisional_methodological_finding',
    '7-category Chart Intelligence classifier failed'
  );

  console.log(
    `[SUMMARY] Chris4 AW AH-D01=${awBoundaryInd.normalizedValue}, AHI_A01=${awAhiExps[0]?.experimentalCompositeValue}, YSI_Dhana_A01=${dhanaA01.experimentalCompositeValue}, DSI_Mangal_A01=${mangalA01.experimentalCompositeValue}, DSI_Mangal_A06_m04=${mangalBoundedA06.experimentalCompositeValue}, PAI_Sun_A03=${sunA03.experimentalCompositeValue}, PAI_Mars_A03=${marsA03.experimentalCompositeValue}`
  );
  console.log(`[PASS] verifyDev08aClosure.ts passed all DEV08-A closure invariants in ${Date.now() - startedAt}ms`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
