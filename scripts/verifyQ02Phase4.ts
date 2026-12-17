/**
 * CosmicCouncil — Q02 (Planetary Health Intelligence) Phase 4 Verification CLI
 *
 * Verifies Phase 4 end-to-end scope strictly:
 *   - §67: Unified 15-stage deterministic pipeline `evaluateQ02FromQ01AndK07`
 *   - 18-collection `Q02EighteenCollectionPlanetProfile` (Sun..Saturn, QIP reference linkage without duplicating raw upstream JSON)
 *   - 13-facet `Q02ThirteenFacetNodalProfile` (Rahu/Ketu, G03 non-fabrication, blocked cross-category ranking)
 *   - §63: All 14 Chart Intelligence backend product projections (`pi01..pi14`)
 *   - §64 / PH-A29: Three-tier representations (`focusedBytes < normalizedBytes < expandedBytes`) AND
 *     full retention of all 7 material qualification axes inside `focusedConsumption`
 *   - §69 / PH-A31: Downstream read-only query interfaces (`getQ02PlanetDimension`, `getQ02NodalDimension`,
 *     `getQ02EvidenceLineage`, `resolveQ02DownstreamConsumerView` across `Q03..Q08` and `K08..K10`) without scalar PHI
 *   - Isolated experimental lab probes (including fail-closed blocked consumer tier & synthetic `[0.90, 0.80, 0.20]`)
 *   - Determinism, zero upstream mutation, `canonicalCompositePhi === null`, `canonicalCompositeNci === null`
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK01ToK07Bundle,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  getQ02EvidenceLineage,
  getQ02NodalDimension,
  getQ02PlanetDimension,
  measureQ02Utf8Bytes,
  Q02_CLASSICAL_PLANETS,
  Q02_DIMENSION_IDS,
  Q02_LUNAR_NODES,
  Q02_NCI_IMD_ID,
  Q02_NODAL_DIMENSION_IDS,
  Q02_NODAL_DIMENSIONS,
  Q02_PHI_IMD_ID,
  Q02_PIPELINE_VERSION,
  Q02_PRODUCT_PROJECTION_IDS,
  Q02_STAGE_ORDER,
  resolveQ02DownstreamConsumerView,
  type Q02DownstreamConsumerId,
  type Q02FullDiagnosticOutput,
} from '../server/services/analyticalKernel';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Q02 PHASE 4 ASSERTION FAILED: ${message}`);
  }
}

function assertApprox(actual: number | null, expected: number, eps: number, label: string): void {
  assert(
    actual !== null && Math.abs(actual - expected) <= eps,
    `${label}: expected ~${expected} (±${eps}), got ${String(actual)}`
  );
}

function stripVolatileTiming(output: Q02FullDiagnosticOutput): unknown {
  return JSON.parse(
    JSON.stringify(output, (key, val) => {
      if (key === 'durationMs' || key === 'totalDurationMs' || key === 'q01TotalDurationMs') {
        return 0;
      }
      if (key === 'generatedAtUtc' || key === 'measuredAtUtc') {
        return 'FIXED_UTC';
      }
      return val;
    })
  );
}

function verifyPipelineContract(
  label: string,
  q02: Q02FullDiagnosticOutput,
  expectShadbalaMeasured: boolean
): void {
  assert(
    q02.pipelineVersion === Q02_PIPELINE_VERSION &&
      q02.phiIndexId === Q02_PHI_IMD_ID &&
      q02.nciIndexId === Q02_NCI_IMD_ID &&
      q02.canonicalCompositePhi === null &&
      q02.canonicalCompositeNci === null &&
      q02.compositeAuthorized === false &&
      q02.empiricalStatus === 'not_validated' &&
      q02.sourceChartImmutabilityVerified === true,
    `${label}: top-level canonical null/immutability invariants failed`
  );

  assert(
    q02.stageOrder.length === 15 &&
      q02.stageTelemetry.length === 15 &&
      Q02_STAGE_ORDER.every((s, idx) => q02.stageTelemetry[idx]?.stageId === s && q02.stageTelemetry[idx]?.stageNumber === idx + 1),
    `${label}: expected exact 15-stage deterministic order & telemetry`
  );

  // 18-collection Classical Profiles + QIP reference linkage without duplicating raw JSON
  for (const planet of Q02_CLASSICAL_PLANETS) {
    const profile = q02.expandedForensic.planetaryHealthProfiles[planet];
    assert(
      Object.keys(profile).length === 18 &&
        profile.metadata.canonicalCompositePhi === null &&
        profile.metadata.compositeAuthorized === false &&
        profile.metadata.empiricalStatus === 'not_validated' &&
        profile.q01Linkage.avoidsUpstreamJsonDuplication === true &&
        profile.q01Linkage.q01CompositeValue === null &&
        profile.q01Linkage.indicatorIds.length > 0 &&
        Q02_DIMENSION_IDS.every((d) => Boolean(profile.q01Linkage.dimensionRecordIds[d])),
      `${label} ${planet}: 18-collection Q02 profile or QIP linkage invariant failed`
    );

    if (expectShadbalaMeasured) {
      assert(
        profile.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.canonicalUncappedRatio !== null,
        `${label} ${planet}: expected measured BPHS uncapped Shadbala ratio`
      );
    } else {
      assert(
        profile.phD01IntrinsicCapacity.shadbala.bphs6_5Evaluation.canonicalUncappedRatio === null,
        `${label} ${planet}: non-fabrication requires null Shadbala ratio when provider lacks Shadbala`
      );
    }

    // §64 material qualifications preserved in focusedConsumption
    const focused = q02.focusedConsumption.classicalPlanets[planet];
    assert(
      focused.measurementSemantics.canonicalCompositePhi === null &&
        focused.measurementSemantics.compositeAuthorized === false &&
        focused.measurementSemantics.ordinalDignityCardinalized === false &&
        Array.isArray(focused.materialConstraints.flags) &&
        Array.isArray(focused.materialConstraints.unresolvedConstraints) &&
        Array.isArray(focused.significantModifications.separationFlags) &&
        typeof focused.significantModifications.residualStatus === 'string' &&
        typeof focused.importantConflicts.k07CirCount === 'number' &&
        Array.isArray(focused.importantConflicts.k06OverlayTags) &&
        typeof focused.dependability.strictCeiling === 'string' &&
        typeof focused.dependability.comprehensiveCeiling === 'string' &&
        Q02_DIMENSION_IDS.every((d) => typeof focused.missingDataStatus.dimensionStates[d] === 'string') &&
        focused.evidenceRetrievalRefs.totalEvidenceCount > 0 &&
        focused.evidenceRetrievalRefs.primaryEvidenceIds.length > 0 &&
        Q02_DIMENSION_IDS.every((d) => Boolean(focused.evidenceRetrievalRefs.dimensionRecordIds[d])),
      `${label} ${planet}: §64 focused_consumption material qualifications check failed`
    );
  }

  // 13-facet Nodal Profiles (Rahu & Ketu) + G03 + cross-category isolation
  for (const node of Q02_LUNAR_NODES) {
    const np = q02.expandedForensic.nodalConditionProfiles[node];
    assert(
      Object.keys(np).length === 13 &&
        np.metadata.indexId === Q02_NCI_IMD_ID &&
        np.metadata.canonicalCompositeNci === null &&
        np.metadata.compositeAuthorized === false &&
        np.metadata.shadbalaAndBavFabricated === false &&
        np.metadata.crossCategoryRankingWithClassicalBlocked === true &&
        np.g03NonFabricationProof.bothExcludedByG03 === true,
      `${label} ${node}: 13-facet NCI profile check failed`
    );

    const focusedNode = q02.focusedConsumption.nodalSubjects[node];
    assert(
      focusedNode.measurementSemantics.canonicalCompositeNci === null &&
        focusedNode.measurementSemantics.shadbalaAndBavFabricated === false &&
        focusedNode.measurementSemantics.crossCategoryRankingWithClassicalBlocked === true &&
        Q02_NODAL_DIMENSION_IDS.every((id) => typeof focusedNode.missingDataStatus.dimensionStates[id] === 'string') &&
        focusedNode.evidenceRetrievalRefs.totalEvidenceCount > 0 &&
        focusedNode.evidenceRetrievalRefs.axisFactIds.length >= 2,
      `${label} ${node}: focused nodal qualifications check failed`
    );
  }

  // §63: All 14 backend Chart Intelligence product projections
  const projectionKeys = Object.keys(q02.expandedForensic.productProjections);
  assert(
    projectionKeys.length === 14 &&
      Q02_PRODUCT_PROJECTION_IDS.every((pid) => {
        const env = q02.expandedForensic.productProjections[pid];
        return (
          Boolean(env) &&
          env.projectionId === pid &&
          env.canonicalCompositePhi === null &&
          env.compositeAuthorized === false &&
          env.backendProjectionOnly === true &&
          env.empiricalStatus === 'not_validated'
        );
      }),
    `${label}: 14 product projections (§63) verification failed`
  );

  // §64 / PH-A29: Strict 3-tier UTF-8 byte ordering
  const eff = q02.representationEfficiency;
  const directFocusedBytes = measureQ02Utf8Bytes(q02.focusedConsumption, true);
  const directNormalizedBytes = measureQ02Utf8Bytes(q02.normalizedCanonical, true);
  const directExpandedBytes = measureQ02Utf8Bytes(q02.expandedForensic, true);
  assert(
    eff.focusedBytes === directFocusedBytes &&
      eff.normalizedBytes === directNormalizedBytes &&
      eff.expandedBytes === directExpandedBytes &&
      eff.orderedSizeInvariantHolds === true &&
      eff.focusedBytes > 0 &&
      eff.focusedBytes < eff.normalizedBytes &&
      eff.normalizedBytes < eff.expandedBytes,
    `${label}: 3-tier byte ordering invariant failed (focused=${eff.focusedBytes}, normalized=${eff.normalizedBytes}, expanded=${eff.expandedBytes})`
  );

  // §69 / PH-A31: Downstream read-only interfaces without scalar PHI
  for (const dimId of Q02_DIMENSION_IDS) {
    const dimView = getQ02PlanetDimension(q02, 'Jupiter', dimId);
    assert(
      dimView.canonicalCompositePhi === null &&
        dimView.compositeAuthorized === false &&
        dimView.dimensionId === dimId &&
        dimView.indicatorRecords.length > 0 &&
        dimView.evidenceIds.length > 0,
      `${label}: getQ02PlanetDimension(Jupiter, ${dimId}) failed`
    );
  }

  for (const dimId of Q02_NODAL_DIMENSION_IDS) {
    const byId = getQ02NodalDimension(q02, 'Rahu', dimId);
    assert(
      byId.canonicalCompositeNci === null &&
        byId.shadbalaAndBavFabricated === false &&
        byId.crossCategoryRankingWithClassicalBlocked === true &&
        byId.dimensionId === dimId,
      `${label}: getQ02NodalDimension(Rahu, ${dimId}) failed`
    );
  }
  for (const dimKey of Q02_NODAL_DIMENSIONS) {
    const byKey = getQ02NodalDimension(q02, 'Ketu', dimKey);
    assert(
      byKey.dimensionKey === dimKey && byKey.canonicalCompositeNci === null,
      `${label}: getQ02NodalDimension(Ketu, ${dimKey}) failed`
    );
  }

  const sunLineage = getQ02EvidenceLineage(q02, 'Sun');
  const rahuLineage = getQ02EvidenceLineage(q02, 'Rahu');
  assert(
    sunLineage.canonicalCompositeScalar === null &&
      sunLineage.subjectCategory === 'classical_seven_planet' &&
      sunLineage.sourceEvidenceIds.length > 0 &&
      rahuLineage.canonicalCompositeScalar === null &&
      rahuLineage.subjectCategory === 'lunar_node' &&
      rahuLineage.sourceEvidenceIds.length > 0,
    `${label}: getQ02EvidenceLineage failed`
  );

  const consumers: Q02DownstreamConsumerId[] = ['Q03', 'Q04', 'Q05', 'Q06', 'Q07', 'Q08', 'K08', 'K09', 'K10'];
  for (const cid of consumers) {
    const view = resolveQ02DownstreamConsumerView(q02, cid);
    assert(
      view.consumerId === cid &&
        view.requiresScalarCompositePhi === false &&
        view.canonicalCompositePhi === null &&
        view.canonicalCompositeNci === null &&
        view.compositeAuthorized === false &&
        view.empiricalStatus === 'not_validated' &&
        view.contract.governingLawGuards.length > 0,
      `${label}: resolveQ02DownstreamConsumerView(${cid}) failed`
    );
  }
}

async function run(): Promise<void> {
  console.log('=== CosmicCouncil Q02 Phase 4 Verification ===');

  // 1. Load Real Chris 4 (FreeAstroAPI)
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
  const chris4BundlePre = JSON.stringify(chris4Bundle);
  const chris4Q01Pre = JSON.stringify(chris4Q01);

  const chris4Q02Run1 = evaluateQ02FromQ01AndK07({
    k01ToK07Bundle: chris4Bundle,
    q01Output: chris4Q01,
    experimentalPolicies: [
      {
        policyId: 'phase4_caller_probe_a02',
        label: 'Phase 4 Caller Isolated A02 Probe',
        usagePolicyTier: 'experimental',
        eligibleDimensions: ['PH-D01', 'PH-D03', 'PH-D04'],
        excludeOrdinalDignityIndicators: true,
        aggregationMethodId: 'A02',
        weightingPolicyId: 'W02',
        explicitWeights: { 'PH-D01': 0.5, 'PH-D03': 0.3, 'PH-D04': 0.2 },
        explicitDeclarationRationale: 'Phase 4 isolated caller probe verification',
        missingDataPolicy: 'exclude_optional',
      },
      {
        policyId: 'phase4_blocked_consumer_probe',
        label: 'Blocked Consumer Tier Probe',
        usagePolicyTier: 'consumer',
        eligibleDimensions: ['PH-D01', 'PH-D03'],
        aggregationMethodId: 'A01',
        weightingPolicyId: 'W01',
        missingDataPolicy: 'exclude_optional',
      },
    ],
  });
  const chris4Q02Run2 = evaluateQ02FromQ01AndK07({
    k01ToK07Bundle: chris4Bundle,
    q01Output: chris4Q01,
    experimentalPolicies: [
      {
        policyId: 'phase4_caller_probe_a02',
        label: 'Phase 4 Caller Isolated A02 Probe',
        usagePolicyTier: 'experimental',
        eligibleDimensions: ['PH-D01', 'PH-D03', 'PH-D04'],
        excludeOrdinalDignityIndicators: true,
        aggregationMethodId: 'A02',
        weightingPolicyId: 'W02',
        explicitWeights: { 'PH-D01': 0.5, 'PH-D03': 0.3, 'PH-D04': 0.2 },
        explicitDeclarationRationale: 'Phase 4 isolated caller probe verification',
        missingDataPolicy: 'exclude_optional',
      },
      {
        policyId: 'phase4_blocked_consumer_probe',
        label: 'Blocked Consumer Tier Probe',
        usagePolicyTier: 'consumer',
        eligibleDimensions: ['PH-D01', 'PH-D03'],
        aggregationMethodId: 'A01',
        weightingPolicyId: 'W01',
        missingDataPolicy: 'exclude_optional',
      },
    ],
  });

  // Zero mutation + determinism checks
  assert(JSON.stringify(chris4Bundle) === chris4BundlePre, 'Real Chris 4 K01-K07 bundle was mutated');
  assert(JSON.stringify(chris4Q01) === chris4Q01Pre, 'Real Chris 4 Q01 output was mutated');
  assert(
    JSON.stringify(stripVolatileTiming(chris4Q02Run1)) ===
      JSON.stringify(stripVolatileTiming(chris4Q02Run2)),
    'Q02 15-stage pipeline must be strictly deterministic across repeated invocations'
  );

  verifyPipelineContract('Real Chris 4', chris4Q02Run1, false);

  // Verify caller experimental policies & blocked consumer rejection inside pipeline
  const callerResults = chris4Q02Run1.expandedForensic.experimentalLaboratory.callerPolicyEvaluations;
  assert(
    callerResults.length === 2 &&
      callerResults[0]?.status === 'evaluated' &&
      callerResults[0]?.experimental === true &&
      callerResults[0]?.canonicalCompositePhi === null &&
      callerResults[1]?.status === 'rejected' &&
      Boolean(callerResults[1]?.rejectionReason),
    'Caller experimental policy acceptance + fail-closed consumer rejection failed inside pipeline'
  );

  // Synthetic [0.90, 0.80, 0.20] disclosure check inside pipeline output
  const synth = chris4Q02Run1.expandedForensic.experimentalLaboratory.syntheticSensitivityDisclosure;
  assertApprox(synth.a01WeightedArithmeticMean, 0.633333, 1e-6, 'Pipeline Lab A01 [0.90,0.80,0.20]');
  assertApprox(synth.a02WeightedGeometricMean, 0.524148, 2e-6, 'Pipeline Lab A02 [0.90,0.80,0.20]');
  assertApprox(synth.a03LimitingFactorMinimum, 0.2, 1e-6, 'Pipeline Lab A03 [0.90,0.80,0.20]');

  // 2. Load AstroWay Chris 4 (Full Shadbala + Ashtakavarga)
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
  const awPre = JSON.stringify(awBundle);
  const awQ02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: awBundle });
  assert(JSON.stringify(awBundle) === awPre, 'AstroWay Chris 4 K01-K07 bundle was mutated');

  verifyPipelineContract('AstroWay Chris 4', awQ02, true);

  console.log(
    `[OK] Real Chris 4 UTF-8 bytes: focused=${chris4Q02Run1.representationEfficiency.focusedBytes} < normalized=${chris4Q02Run1.representationEfficiency.normalizedBytes} < expanded=${chris4Q02Run1.representationEfficiency.expandedBytes} (${chris4Q02Run1.representationEfficiency.focusedToExpandedPercent}% of expanded)`
  );
  console.log(
    `[OK] AstroWay Chris 4 UTF-8 bytes: focused=${awQ02.representationEfficiency.focusedBytes} < normalized=${awQ02.representationEfficiency.normalizedBytes} < expanded=${awQ02.representationEfficiency.expandedBytes} (${awQ02.representationEfficiency.focusedToExpandedPercent}% of expanded)`
  );
  console.log('=== ALL Q02 PHASE 4 ASSERTIONS PASSED ===');
}

run().catch((err) => {
  console.error('Q02 Phase 4 verification failed:', err);
  process.exit(1);
});
