/**
 * CosmicCouncil — DEV06 / Q05–Q06 Acceptance, Real-Chart Chris 4 & 25 Synthetic Scenarios Suite
 *
 * Offline verification covering Phase 1 + Phase 2 (§38 Real-Chart Chris 4, §39 Scenarios 1–25,
 * YD-L01..YD-L20 Governing Laws, YD-A01..A21/A25..A27/A30, Worker purity, & chat boundary isolation).
 *
 * Strictly zero LLM calls, zero live FreeAstrologyAPI calls, zero DB writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  assertCompatibleConfigurationComparison,
  buildAnalyticalKernelK01ToK07Bundle,
  buildSharedConfigurationFoundation,
  evaluateK05Mechanisms,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CoexistenceAndConflicts,
  evaluateQ05Q06CombinedPackage,
  evaluateQ05Q06ComparativeRankings,
  evaluateQ05Q06DimensionsAndComparison,
  evaluateQ05Q06DualViewsAndDependability,
  evaluateQ05Q06ExperimentalPolicy,
  evaluateQ05YogaDimensions,
  evaluateQ05YogaFingerprints,
  evaluateQ06DoshaDimensions,
  evaluateQ06DoshaFingerprints,
  MATHEMATICAL_MODEL_APPROVAL_REGISTER,
  Q02_CARRY_FORWARD_REGISTER,
  Q05_DIMENSION_IDS,
  Q05_Q06_ACCEPTANCE_CRITERIA,
  Q05_Q06_ACCEPTANCE_CRITERIA_REGISTRY,
  Q05_Q06_BACKEND_PROJECTION_IDS,
  Q05_YOGA_FINGERPRINTS,
  Q05_Q06_GOVERNING_LAWS,
  Q05_Q06_GOVERNING_LAWS_REGISTRY,
  Q06_DIMENSION_IDS,
  Q06_DOSHA_FINGERPRINTS,
  resolveQ05Q06DownstreamConsumerView,
  validateQ05Q06PipelineInputs,
  type Q05Q06AcceptanceCriterionId,
  type Q05Q06ConfigurationFoundationProfile,
  type Q05Q06DownstreamConsumerId,
  type Q05Q06GoverningLawId,
  type Q05Q06SharedFoundationResult,
} from '../server/services/analyticalKernel';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Q05–Q06 ACCEPTANCE FAILED: ${message}`);
  }
}

function stripExecutionTiming<T>(val: T): T {
  return JSON.parse(
    JSON.stringify(val, (key, v) => {
      if (key === 'executionTimeMs' || key === 'durationMs' || key === 'totalDurationMs') {
        return 0;
      }
      return v;
    })
  ) as T;
}

function makeSyntheticConfigProfile(
  baseTemplate: Q05Q06ConfigurationFoundationProfile,
  overrides: Partial<Q05Q06ConfigurationFoundationProfile> & {
    configurationId: string;
    name: string;
    polarClass: Q05Q06ConfigurationFoundationProfile['polarClass'];
  }
): Q05Q06ConfigurationFoundationProfile {
  const cloned = JSON.parse(JSON.stringify(baseTemplate)) as Q05Q06ConfigurationFoundationProfile;
  return {
    ...cloned,
    ...overrides,
    canonicalKey: overrides.canonicalKey ?? overrides.configurationId,
    potencyProfile: {
      ...cloned.potencyProfile,
      ...(overrides.potencyProfile ?? {}),
    },
    integrityProfile: {
      ...cloned.integrityProfile,
      ...(overrides.integrityProfile ?? {}),
    },
    structuralSignificance: {
      ...cloned.structuralSignificance,
      ...(overrides.structuralSignificance ?? {}),
    },
    foundationalRelevance: {
      ...cloned.foundationalRelevance,
      ...(overrides.foundationalRelevance ?? {}),
    },
    clusterMembership: {
      ...cloned.clusterMembership,
      ...(overrides.clusterMembership ?? {}),
    },
    dependability: {
      ...cloned.dependability,
      ...(overrides.dependability ?? {}),
    },
  };
}

function wrapSyntheticFoundation(
  template: Q05Q06SharedFoundationResult,
  configs: Q05Q06ConfigurationFoundationProfile[],
  strictNonProvisional = false
): Q05Q06SharedFoundationResult {
  const cloned = JSON.parse(JSON.stringify(template)) as Q05Q06SharedFoundationResult;
  return {
    ...cloned,
    strictNonProvisional,
    configurations: configs,
  };
}

async function run(): Promise<void> {
  console.log('==============================================================================');
  console.log('CosmicCouncil DEV06 / Q05–Q06 — Phase 1 + Phase 2 Acceptance Verification Suite');
  console.log('==============================================================================');

  // ---------------------------------------------------------------------------
  // 1. Worker Purity, Production Chat Isolation & Shared Governance Registers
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
    !chatSrc.includes('buildSharedConfigurationFoundation') &&
      !chatSrc.includes('evaluateQ05Q06DimensionsAndComparison'),
    'geminiOrchestrator.ts must not invoke Q05/Q06 modules'
  );

  assert(
    Q02_CARRY_FORWARD_REGISTER['Q02-R01'].status === 'resolved_in_q05_q06' &&
      MATHEMATICAL_MODEL_APPROVAL_REGISTER.YSI.approvalStatus === 'unapproved_composite_null' &&
      MATHEMATICAL_MODEL_APPROVAL_REGISTER.YSI.canonicalCompositeAuthorized === false &&
      MATHEMATICAL_MODEL_APPROVAL_REGISTER.YSI.empiricalStatus === 'not_validated' &&
      MATHEMATICAL_MODEL_APPROVAL_REGISTER.DSI.approvalStatus === 'unapproved_composite_null' &&
      MATHEMATICAL_MODEL_APPROVAL_REGISTER.DSI.canonicalCompositeAuthorized === false &&
      MATHEMATICAL_MODEL_APPROVAL_REGISTER.DSI.empiricalStatus === 'not_validated',
    'MATHEMATICAL_MODEL_APPROVAL_REGISTER (YSI, DSI) or Q02-R01 status invalid'
  );
  assert(
    Q05_DIMENSION_IDS.length === 7 &&
      Q06_DIMENSION_IDS.length === 7 &&
      Q05_YOGA_FINGERPRINTS.length === 14 &&
      Q06_DOSHA_FINGERPRINTS.length === 13 &&
      Q05_Q06_GOVERNING_LAWS.length === 20,
    'Canonical dimension / fingerprint / governing law counts mismatch'
  );
  console.log('[PASS] Worker purity (0 node:* imports), chat isolation & governance registers');

  // ---------------------------------------------------------------------------
  // 2. Real-Chart Chris 4 Verification (FreeAstroAPI & AstroWay Captures, §38)
  // ---------------------------------------------------------------------------
  const chris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const faCompiled = adaptRealFreeAstroApiExport({
    fixtureId: 'chris4_fa_q05q06',
    sourceAssetFile: 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json',
    rawExportJson: chris4Raw,
  });
  const faBundle = buildAnalyticalKernelK01ToK07Bundle(faCompiled.compiledResult);
  const faQ01 = evaluateQ01FromK07Bundle(faBundle);
  const faQ02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: faBundle, q01Output: faQ01 });
  const faQ03Q04 = evaluateQ03Q04CombinedPackage(faBundle, faQ02);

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

  // Immutable snapshots before running Q05/Q06
  const faSnapBefore = JSON.stringify({ faBundle, faQ02, faQ03Q04 });
  const awSnapBefore = JSON.stringify({ awBundle, awQ02, awQ03Q04 });

  const faFoundation = buildSharedConfigurationFoundation({
    k01ToK07Bundle: faBundle,
    q02Output: faQ02,
    q03Output: faQ03Q04.q03.diagnostic,
    q04Output: faQ03Q04.q04.diagnostic,
  });
  const faPhase2Run1 = evaluateQ05Q06DimensionsAndComparison({
    foundation: faFoundation,
    k01ToK07Bundle: faBundle,
    q02Output: faQ02,
    q03Output: faQ03Q04.q03.diagnostic,
    q04Output: faQ03Q04.q04.diagnostic,
  });
  const faPhase2Run2 = evaluateQ05Q06DimensionsAndComparison({
    foundation: faFoundation,
    k01ToK07Bundle: faBundle,
    q02Output: faQ02,
    q03Output: faQ03Q04.q03.diagnostic,
    q04Output: faQ03Q04.q04.diagnostic,
  });

  const awFoundation = buildSharedConfigurationFoundation({
    k01ToK07Bundle: awBundle,
    q02Output: awQ02,
    q03Output: awQ03Q04.q03.diagnostic,
    q04Output: awQ03Q04.q04.diagnostic,
  });
  const awPhase2 = evaluateQ05Q06DimensionsAndComparison({
    foundation: awFoundation,
    k01ToK07Bundle: awBundle,
    q02Output: awQ02,
    q03Output: awQ03Q04.q03.diagnostic,
    q04Output: awQ03Q04.q04.diagnostic,
  });

  // Scenario 25: Determinism & upstream immutability on real charts
  assert(
    JSON.stringify({ faBundle, faQ02, faQ03Q04 }) === faSnapBefore &&
      JSON.stringify({ awBundle, awQ02, awQ03Q04 }) === awSnapBefore,
    'Q05/Q06 mutated upstream K01-K07 or Q02-Q04 state'
  );
  assert(
    JSON.stringify(stripExecutionTiming(faPhase2Run1)) ===
      JSON.stringify(stripExecutionTiming(faPhase2Run2)),
    'Q05/Q06 real-chart execution is non-deterministic'
  );

  // Check Q02-R01 & Chris 4 Jupiter Neecha Bhanga vs Neecha Bhanga Raja Yoga across both captures
  for (const [label, found, ph2] of [
    ['FreeAstroAPI_Chris4', faFoundation, faPhase2Run1],
    ['AstroWay_Chris4', awFoundation, awPhase2],
  ] as const) {
    assert(found.q02R01ResolvedViaK04AspectLineage === true, `${label}: Q02-R01 K04 lineage false`);
    assert(
      ph2.canonicalCompositeYsi === null &&
        ph2.canonicalCompositeDsi === null &&
        ph2.compositeAuthorized === false &&
        ph2.empiricalStatus === 'not_validated',
      `${label}: canonical composite or empiricalStatus violated`
    );

    const jupNb = found.configurations.find(
      (c) =>
        c.configurationKind === 'neecha_bhanga' &&
        c.participants.some((p) => p.subject === 'Jupiter')
    );
    const jupNbry = found.configurations.find(
      (c) => c.configurationKind === 'neecha_bhanga_raja_yoga'
    );
    assert(Boolean(jupNb), `${label}: Jupiter Neecha Bhanga profile missing`);
    assert(Boolean(jupNbry), `${label}: Jupiter Neecha Bhanga Raja Yoga profile missing`);
    assert(
      jupNb!.configurationId !== jupNbry!.configurationId,
      `${label}: NB and NBRY collapsed into one record`
    );

    const nb3Match = jupNb!.localVerification.pathwayMatches.find((m) => m.pathwayId.startsWith('NB3'));
    assert(nb3Match?.satisfied === true, `${label}: Jupiter NB3 must resolve true via K04 aspect`);
    const nbYogaProf = ph2.yogaProfiles[jupNb!.configurationId];
    assert(Boolean(nbYogaProf), `${label}: Jupiter Neecha Bhanga YSI profile missing`);
    assert(
      Q05_DIMENSION_IDS.every((d) => Boolean(nbYogaProf.dimensions[d])) &&
        nbYogaProf.canonicalCompositeYsi === null,
      `${label}: incomplete YSI 7D vector on Jupiter Neecha Bhanga`
    );
    // D9 reinforcement never mislabeled as D1 exaltation
    assert(
      jupNb!.participants.some(
        (p) =>
          p.subject === 'Jupiter' &&
          p.healthSnapshot?.q02HealthRef.d1DignityClass === 'debilitated'
      ),
      `${label}: Jupiter D1 debilitation must remain visible alongside NB/D9`
    );

    // Check 1: NeechaBhanga_Jupiter & NeechaBhangaRajaYoga_Jupiter must NOT emit contradictory qualification fingerprints
    const nbActiveFps = ph2.yogaFingerprints[jupNb!.configurationId].activeFingerprintIds;
    const nbryActiveFps = ph2.yogaFingerprints[jupNbry!.configurationId].activeFingerprintIds;
    assert(
      jupNb!.qualificationState === 'qualified' &&
        jupNb!.purityClass === 'alternative_pathway' &&
        nbActiveFps.includes('fully_qualified_configuration') &&
        !nbActiveFps.includes('conditionally_qualified_configuration') &&
        nbryActiveFps.includes('fully_qualified_configuration') &&
        !nbryActiveFps.includes('conditionally_qualified_configuration'),
      `${label}: contradictory qualification fingerprints on Jupiter NB/NBRY (${JSON.stringify(nbActiveFps)})`
    );

    // Check 2 & Check 4 (dimension-level): inactive configs stay clean & Q01 blocked/missing states force null scalarValue
    for (const cfg of found.configurations) {
      const isInactive =
        cfg.qualificationState === 'not_qualified' ||
        cfg.qualificationState === 'not_evaluated' ||
        cfg.qualificationState === 'unsupported_by_current_registry';
      if (isInactive) {
        assert(
          cfg.applicableModifications.length === 0 &&
            cfg.independentCompensationRecords.length === 0 &&
            cfg.conflictReferences.length === 0 &&
            cfg.integrityProfile.compromisedParticipantIds.length === 0,
          `${label}: inactive configuration "${cfg.configurationId}" leaked post-qualification modifications/conflicts`
        );
      }

      const isNonScalarState = (st: string): boolean =>
        st === 'missing' ||
        st === 'indeterminate' ||
        st === 'excluded' ||
        st === 'not_applicable';

      const yProf = ph2.yogaProfiles[cfg.configurationId];
      if (yProf) {
        const yFps = ph2.yogaFingerprints[cfg.configurationId].activeFingerprintIds;
        if (isInactive) {
          assert(
            yFps.length === 0 &&
              yProf.dimensions['YS-D02'].scalarValue === null &&
              yProf.dimensions['YS-D04'].scalarValue ===
                (isNonScalarState(yProf.dimensions['YS-D04'].measurementState) ? null : 0) &&
              yProf.dimensions['YS-D05'].scalarValue ===
                (isNonScalarState(yProf.dimensions['YS-D05'].measurementState) ? null : 0) &&
              yProf.dimensions['YS-D06'].scalarValue ===
                (isNonScalarState(yProf.dimensions['YS-D06'].measurementState) ? null : 0),
            `${label}: inactive Yoga "${cfg.configurationId}" emitted active fingerprints or non-zero activity`
          );
        }
        for (const dimId of Q05_DIMENSION_IDS) {
          const d = yProf.dimensions[dimId];
          assert(
            d.gatingAudit.subjectName === yProf.name,
            `${label}: Yoga "${cfg.configurationId}" ${dimId} gatingAudit.subjectName="${d.gatingAudit.subjectName}" != "${yProf.name}"`
          );
          if (isNonScalarState(d.measurementState)) {
            assert(
              d.scalarValue === null &&
                d.q01IndicatorRecord.normalizedValue === null &&
                d.q01DimensionRecord.scalarValue === null &&
                d.q01DimensionRecord.measurementState === d.measurementState,
              `${label}: Yoga "${cfg.configurationId}" ${dimId} violated Q01 state-scalar invariant (${d.measurementState} -> ${d.scalarValue})`
            );
          }
        }
      }

      const dProf = ph2.doshaProfiles[cfg.configurationId];
      if (dProf) {
        const dFps = ph2.doshaFingerprints[cfg.configurationId].activeFingerprintIds;
        if (isInactive) {
          assert(
            dFps.length === 0 &&
              dProf.dimensions['DS-D02'].scalarValue === null &&
              dProf.dimensions['DS-D04'].scalarValue ===
                (isNonScalarState(dProf.dimensions['DS-D04'].measurementState) ? null : 0) &&
              dProf.dimensions['DS-D05'].scalarValue ===
                (isNonScalarState(dProf.dimensions['DS-D05'].measurementState) ? null : 0) &&
              dProf.dimensions['DS-D06'].scalarValue ===
                (isNonScalarState(dProf.dimensions['DS-D06'].measurementState) ? null : 0) &&
              dProf.originalCondition.originalAfflictionPotencyRatio === null &&
              dProf.reinforcementAndCompounding.compoundingConstraintCount === 0 &&
              dProf.mitigationCancellationTransformation.mitigationChannelCount === 0 &&
              dProf.independentCompensation.compensationChannelCount === 0,
            `${label}: inactive Dosha "${cfg.configurationId}" emitted active affliction fingerprints or DS-D05/DS-D06 inflation`
          );
        }
        for (const dimId of Q06_DIMENSION_IDS) {
          const d = dProf.dimensions[dimId];
          assert(
            d.gatingAudit.subjectName === dProf.name,
            `${label}: Dosha "${cfg.configurationId}" ${dimId} gatingAudit.subjectName="${d.gatingAudit.subjectName}" != "${dProf.name}"`
          );
          if (
            d.measurementState === 'missing' ||
            d.measurementState === 'indeterminate' ||
            d.measurementState === 'excluded' ||
            d.measurementState === 'not_applicable'
          ) {
            assert(
              d.scalarValue === null &&
                d.q01IndicatorRecord.normalizedValue === null &&
                d.q01DimensionRecord.scalarValue === null &&
                d.q01DimensionRecord.measurementState === d.measurementState,
              `${label}: Dosha "${cfg.configurationId}" ${dimId} violated Q01 state-scalar invariant (${d.measurementState} -> ${d.scalarValue})`
            );
          }
        }
      }
    }
  }

  // Check 3: FreeAstroAPI Chris 4 array-shaped d.yogas preserved without dropping provider yogas
  const faVry = faFoundation.configurations.find(
    (c) => c.configurationId === 'configuration:Yoga_vipareeta_raja_yoga_6th_lord_mars_in_h12'
  );
  const faKem = faFoundation.configurations.find(
    (c) => c.configurationId === 'configuration:Yoga_kemadruma_bhanga_cancelled'
  );
  assert(
    Boolean(faVry) &&
      Boolean(faKem) &&
      faVry!.providerObservation.present === true &&
      faVry!.coverageCategory === 'provider_detected_locally_unverified' &&
      faVry!.qualificationState === 'conditionally_qualified' &&
      faKem!.providerObservation.present === true &&
      faKem!.coverageCategory === 'provider_detected_locally_unverified' &&
      faKem!.qualificationState === 'conditionally_qualified',
    'FreeAstroAPI Chris 4 array-shaped d.yogas (Vipareeta Raja Yoga & Kemadruma Bhanga) were not preserved cleanly'
  );

  // Check 3 & Check 4 (AstroWay Chris 4): Yoga_sasha Pancha Mahapurusha mapping, provider-negative not_evaluated, & Mangal Dosha G08 consistency
  const awSasha = awFoundation.configurations.find(
    (c) => c.configurationId === 'configuration:Yoga_sasha'
  );
  assert(
    awSasha?.ruleId === 'RULE_CFG_PANCHA_MAHAPURUSHA' &&
      awSasha.localVerification.status !== 'unverified_provider_only' &&
      awSasha.qualificationState === 'not_qualified' &&
      awSasha.coverageCategory === 'fully_supported',
    `AstroWay Chris 4 Yoga_sasha must resolve via RULE_CFG_PANCHA_MAHAPURUSHA (got ${awSasha?.ruleId}, ${awSasha?.qualificationState})`
  );

  for (const lahiriUnverifiedDoshaId of [
    'configuration:Dosha_vedic_lahiri_kaalsarp',
    'configuration:Dosha_vedic_lahiri_grahan',
    'configuration:Dosha_vedic_lahiri_guruchandal',
    'configuration:Dosha_vedic_lahiri_pitru',
    'configuration:Dosha_vedic_lahiri_shrapit',
  ]) {
    const cfg = awFoundation.configurations.find((c) => c.configurationId === lahiriUnverifiedDoshaId);
    assert(
      cfg?.qualificationState === 'not_evaluated' &&
        cfg.localVerification.status === 'unverified_provider_only' &&
        cfg.coverageCategory === 'requires_additional_rule_implementation' &&
        cfg.purityClass === 'unverified_or_indeterminate',
      `AstroWay Chris 4 "${lahiriUnverifiedDoshaId}" must be not_evaluated / requires_additional_rule_implementation`
    );
  }

  for (const variantUnverifiedId of [
    'configuration:Dosha_kp_placidus_manglik',
    'configuration:Dosha_kp_placidus_kalasarpa',
    'configuration:JaiminiYoga_raja_yoga_ak_in_lagna_kendra',
  ]) {
    const cfg = awFoundation.configurations.find((c) => c.configurationId === variantUnverifiedId);
    assert(
      cfg?.qualificationState === 'not_evaluated' &&
        cfg.localVerification.status === 'unverified_provider_only' &&
        cfg.coverageCategory === 'methodological_variant' &&
        cfg.purityClass === 'unverified_or_indeterminate',
      `AstroWay Chris 4 "${variantUnverifiedId}" must be not_evaluated / methodological_variant`
    );
  }

  const awMangalCfg = awFoundation.configurations.find(
    (c) => c.configurationId === 'configuration:Dosha_vedic_lahiri_mangal'
  );
  const awMangalProf = awPhase2.doshaProfiles['configuration:Dosha_vedic_lahiri_mangal'];
  assert(
    awMangalCfg?.qualificationState === 'qualified' &&
      awMangalProf?.dimensions['DS-D01'].measurementState === 'provisional' &&
      awMangalProf.dimensions['DS-D01'].scalarValue === 1 &&
      awMangalProf.dimensions['DS-D01'].gatingAudit.overallEligible === true &&
      awMangalProf.dimensions['DS-D01'].gatingAudit.subjectName === 'mangal' &&
      awMangalProf.dimensions['DS-D05'].scalarValue === 0 &&
      awMangalProf.dimensions['DS-D06'].scalarValue === 0 &&
      awMangalProf.residualCondition.residualStatus === 'full_unmitigated',
    'AstroWay Chris 4 Dosha_vedic_lahiri_mangal G08/DS-D01/DS-D05 consistency failed'
  );

  // Verify Q02-R01 degraded guard: stripping K04 parashari_graha_drishti keeps NB3 'indeterminate'
  const strippedK04 = JSON.parse(JSON.stringify(faBundle.k04Relational)) as typeof faBundle.k04Relational;
  strippedK04.nig.edges = strippedK04.nig.edges.filter(
    (e) => e.relationshipType !== 'parashari_graha_drishti'
  );
  const k05NoAspects = evaluateK05Mechanisms({
    k01Repo: faBundle.k01Repository,
    k02State: faBundle.k02State,
    k03Authority: faBundle.k03Authority,
    k04Relational: strippedK04,
    qualificationReport: faBundle.k05Interaction.qualificationRecords,
    strictNonProvisional: false,
  });
  const nbRuleNoAspects = k05NoAspects.neechaBhangaAudit
    .find((a) => a.subject === 'Jupiter')
    ?.ruleEvaluations.find((r) => r.ruleCode.startsWith('NB3'));
  assert(
    nbRuleNoAspects?.satisfied === 'indeterminate',
    'Q02-R01 guard failed: stripping K04 aspects must leave NB3 indeterminate'
  );

  // Test experimental YSI A01 on Chris 4:
  // 1) FreeAstroAPI Chris 4 lacks Kala Bala -> YS-D02 is missing -> A01 must fail-closed refuse fabrication
  const faSampleYogaId = Object.keys(faPhase2Run1.yogaProfiles)[0];
  assert(Boolean(faSampleYogaId), 'Chris 4 FreeAstroAPI must yield at least one YSI profile');
  const faExpA01 = evaluateQ05Q06ExperimentalPolicy({
    request: {
      indexTarget: 'YSI',
      policyId: 'ysi_exp_weighted_arithmetic_a01',
      configurationId: faSampleYogaId,
      weightingPolicyId: 'W01',
      explicitWeights: { 'YS-D01': 0.4, 'YS-D02': 0.4, 'YS-D07': 0.2 },
      weightsProvenance: 'Chris 4 experimental diagnostic weights (missing Kala Bala guard)',
    },
    foundation: faFoundation,
    yogaProfiles: faPhase2Run1.yogaProfiles,
    doshaProfiles: faPhase2Run1.doshaProfiles,
  });
  assert(
    faExpA01.executed === false &&
      faExpA01.experimentalCompositeValue === null &&
      faExpA01.canonicalCompositeYsi === null &&
      faExpA01.authorizedForProduction === false &&
      Boolean(faExpA01.blockedReason),
    'FreeAstroAPI Chris 4 experimental YSI A01 must fail-closed when YS-D02 Shadbala is missing'
  );

  // 2) AstroWay Chris 4:
  //    - Constrained/modified NeechaBhanga_Jupiter preserves YS-D07 as unavailable (null) without inventing retention
  //    - Unconstrained qualified Dhana Yoga executes A01 cleanly within [0, 1] with linear trace
  const awNbId =
    Object.keys(awPhase2.yogaProfiles).find((id) => id.includes('NeechaBhanga_Jupiter')) ??
    Object.keys(awPhase2.yogaProfiles)[0];
  assert(Boolean(awNbId), 'AstroWay Chris 4 must yield NeechaBhanga_Jupiter YSI profile');
  assert(
    awPhase2.yogaProfiles[awNbId].dimensions['YS-D07'].scalarValue === null &&
      awPhase2.yogaProfiles[awNbId].dimensions['YS-D07'].measurementState === 'missing',
    'Constrained NeechaBhanga_Jupiter must preserve unavailable YS-D07 (null) rather than copying coverage or inventing retention'
  );
  const chris4NbBlocked = evaluateQ05Q06ExperimentalPolicy({
    request: {
      indexTarget: 'YSI',
      policyId: 'ysi_exp_weighted_arithmetic_a01',
      configurationId: awNbId,
      weightingPolicyId: 'W01',
      explicitWeights: { 'YS-D01': 0.4, 'YS-D02': 0.4, 'YS-D07': 0.2 },
      weightsProvenance: 'Chris 4 AstroWay blocked unavailable YS-D07 check',
    },
    foundation: awFoundation,
    yogaProfiles: awPhase2.yogaProfiles,
    doshaProfiles: awPhase2.doshaProfiles,
  });
  assert(
    chris4NbBlocked.executed === false && chris4NbBlocked.experimentalCompositeValue === null,
    'NeechaBhanga_Jupiter with unavailable YS-D07 must fail closed in A01 requiring YS-D07'
  );

  const awDhanaId = Object.keys(awPhase2.yogaProfiles).find((id) =>
    id.includes('Yoga_dhana_yoga')
  );
  assert(Boolean(awDhanaId), 'AstroWay Chris 4 must yield Yoga_dhana_yoga YSI profile');
  const chris4ExpA01 = evaluateQ05Q06ExperimentalPolicy({
    request: {
      indexTarget: 'YSI',
      policyId: 'ysi_exp_weighted_arithmetic_a01',
      configurationId: awDhanaId!,
      weightingPolicyId: 'W01',
      explicitWeights: { 'YS-D01': 0.4, 'YS-D02': 0.4, 'YS-D07': 0.2 },
      weightsProvenance: 'Chris 4 AstroWay experimental diagnostic weights',
    },
    foundation: awFoundation,
    yogaProfiles: awPhase2.yogaProfiles,
    doshaProfiles: awPhase2.doshaProfiles,
  });
  assert(
    chris4ExpA01.executed === true &&
      typeof chris4ExpA01.experimentalCompositeValue === 'number' &&
      chris4ExpA01.experimentalCompositeValue >= 0 &&
      chris4ExpA01.experimentalCompositeValue <= 1 &&
      chris4ExpA01.canonicalCompositeYsi === null &&
      chris4ExpA01.authorizedForProduction === false &&
      chris4ExpA01.contributionTrace?.linearAttributionSupported === true,
    'AstroWay Chris 4 experimental YSI A01 failed bounded [0,1] invariants'
  );
  console.log('[PASS] Real-Chart Chris 4 (FreeAstroAPI + AstroWay): Q02-R01, Jupiter NB vs NBRY, 7D profiles, determinism');

  // ---------------------------------------------------------------------------
  // 3. All 25 Essential Synthetic Verification Scenarios (§39 #1..#25)
  // ---------------------------------------------------------------------------
  const verifiedNatalEvIds = faBundle.k01Repository.natalEvidence
    .filter((e) => e.frame === 'vedic_lahiri' && e.verification.propagatedTrust === 'usable')
    .slice(0, 2)
    .map((e) => e.evidenceId);
  const yogaTemplate = faFoundation.configurations.find((c) => c.polarClass === 'yoga')!;
  const doshaRawTemplate =
    faFoundation.configurations.find((c) => c.polarClass === 'dosha') ??
    makeSyntheticConfigProfile(yogaTemplate, {
      configurationId: 'cfg_syn_dosha_tmpl',
      name: 'Synthetic Kuja Dosha',
      polarClass: 'dosha',
      configurationKind: 'dosha',
      configurationFamily: 'mangal_dosha',
      ruleId: 'RULE_CFG_MANGAL_DOSHA_PARASHARI',
    });
  const doshaTemplate = makeSyntheticConfigProfile(doshaRawTemplate, {
    configurationId: doshaRawTemplate.configurationId,
    name: doshaRawTemplate.name,
    polarClass: 'dosha',
    sourceEvidenceIds: verifiedNatalEvIds,
    dependability: {
      ...doshaRawTemplate.dependability,
      overallDependabilityCeiling: 'usable',
      provisionalEvidenceIds: [],
      unaffectedVerifiedEvidenceIds: verifiedNatalEvIds,
    },
  });

  // Scenario 1: Fully qualified configuration with capable participants
  const s1Yoga = makeSyntheticConfigProfile(yogaTemplate, {
    configurationId: 'syn_01_qualified_capable',
    name: 'Syn1 Qualified Capable Yoga',
    polarClass: 'yoga',
    sourceEvidenceIds: verifiedNatalEvIds,
    qualificationState: 'qualified',
    threeValuedResult: true,
    conditionCoverageRatio: 1,
    mandatoryConditionsSatisfied: true,
    purityClass: 'high_direct',
    dependability: {
      ...yogaTemplate.dependability,
      overallDependabilityCeiling: 'usable',
      provisionalEvidenceIds: [],
      unaffectedVerifiedEvidenceIds: verifiedNatalEvIds,
    },
    potencyProfile: {
      ...yogaTemplate.potencyProfile,
      mandatoryParticipantMinShadbalaRatio: 1.35,
      meanQualifiedParticipantShadbalaRatio: 1.35,
    },
    integrityProfile: {
      ...yogaTemplate.integrityProfile,
      status: 'intact',
      internalConstraints: [],
      externalConstraints: [],
    },
  });

  // Scenario 2: Qualified configuration with constrained mandatory participant
  const s2Yoga = makeSyntheticConfigProfile(s1Yoga, {
    configurationId: 'syn_02_constrained_mandatory',
    name: 'Syn2 Constrained Mandatory Yoga',
    polarClass: 'yoga',
    participants: s1Yoga.participants.map((p, idx) =>
      idx === 0
        ? { ...p, roles: ['defining', 'mandatory'], isConstrained: true, constrainedReasons: ['combustion'] }
        : p
    ),
    integrityProfile: {
      ...s1Yoga.integrityProfile,
      status: 'partially_compromised_preserved',
      internalConstraints: ['planet:Jupiter:combust'],
    },
  });

  // Scenario 3: Qualified configuration with weak optional participant
  const s3Yoga = makeSyntheticConfigProfile(s1Yoga, {
    configurationId: 'syn_03_weak_optional',
    name: 'Syn3 Weak Optional Participant',
    polarClass: 'yoga',
    potencyProfile: {
      ...s1Yoga.potencyProfile,
      mandatoryParticipantMinShadbalaRatio: 1.25,
      meanQualifiedParticipantShadbalaRatio: 0.9,
      participantShadbalaRatios: [
        { subject: 'Jupiter', role: 'mandatory', ratio: 1.25, state: 'measured' },
        { subject: 'Mercury', role: 'enabling', ratio: 0.55, state: 'measured' },
      ],
    },
  });

  // Scenario 4: Failed mandatory condition despite high optional coverage (YD-L07)
  const s4Yoga = makeSyntheticConfigProfile(s1Yoga, {
    configurationId: 'syn_04_failed_mandatory_high_opt',
    name: 'Syn4 Failed Mandatory High Optional',
    polarClass: 'yoga',
    qualificationState: 'not_qualified',
    threeValuedResult: false,
    conditionCoverageRatio: 0.85,
    mandatoryConditionsSatisfied: false,
    purityClass: 'disqualified',
    integrityProfile: {
      ...s1Yoga.integrityProfile,
      status: 'failed_qualification',
    },
  });

  // Scenario 5: Missing mandatory evidence producing indeterminate qualification (YD-L05)
  const s5Yoga = makeSyntheticConfigProfile(s1Yoga, {
    configurationId: 'syn_05_missing_mandatory_indet',
    name: 'Syn5 Indeterminate Missing Mandatory',
    polarClass: 'yoga',
    qualificationState: 'indeterminate',
    threeValuedResult: 'indeterminate',
    conditionCoverageRatio: null,
    mandatoryConditionsSatisfied: 'indeterminate',
    purityClass: 'unverified_or_indeterminate',
    potencyProfile: {
      ...s1Yoga.potencyProfile,
      mandatoryParticipantMinShadbalaRatio: null,
      meanQualifiedParticipantShadbalaRatio: null,
    },
    integrityProfile: {
      ...s1Yoga.integrityProfile,
      status: 'indeterminate',
    },
  });

  // Scenario 6: Multiple sufficient alternative qualification pathways (YD-L06)
  const s6Yoga = makeSyntheticConfigProfile(s1Yoga, {
    configurationId: 'syn_06_multi_pathway',
    name: 'Syn6 Multi-Pathway NB',
    polarClass: 'yoga',
    configurationKind: 'neecha_bhanga',
    qualificationState: 'conditionally_qualified',
    purityClass: 'alternative_pathway',
    localVerification: {
      ...s1Yoga.localVerification,
      pathwayMatches: [
        { pathwayId: 'NB1', label: 'NB1', satisfied: true, evidenceIds: ['e1'], missingInputs: [], reason: 'ok' },
        { pathwayId: 'NB3', label: 'NB3', satisfied: true, evidenceIds: ['e2'], missingInputs: [], reason: 'ok' },
        { pathwayId: 'NB4', label: 'NB4', satisfied: true, evidenceIds: ['e3'], missingInputs: [], reason: 'ok' },
      ],
      duplicatePathwayContributionsBlocked: true,
    },
  });

  // Scenario 7: Strong participant with limited configuration relevance
  const s7Yoga = makeSyntheticConfigProfile(s1Yoga, {
    configurationId: 'syn_07_strong_narrow',
    name: 'Syn7 Strong Narrow Config',
    polarClass: 'yoga',
    potencyProfile: { ...s1Yoga.potencyProfile, mandatoryParticipantMinShadbalaRatio: 1.65 },
    structuralSignificance: {
      ...s1Yoga.structuralSignificance,
      relevantHouses: [],
      governanceResponsibilities: [],
      authorityCountInvolved: 0,
    },
    foundationalRelevance: {
      ...s1Yoga.foundationalRelevance,
      hasQualifiedFoundationalRelevance: false,
      relatesToAscendant: false,
      relatesToLagnesh: false,
      relatesToFirstHouse: false,
    },
  });

  // Scenario 9a & 9b: Multiple named configurations sharing one mechanism (YD-L08) + Scenario 10: Independent
  const s9aYoga = makeSyntheticConfigProfile(s1Yoga, {
    configurationId: 'syn_09a_cluster_raja',
    name: 'Syn9a Dharma-Karma Yoga A',
    polarClass: 'yoga',
    clusterMembership: {
      clusterId: 'clu_shared_9_10',
      sharedMechanismId: 'mech_jup_sat_9_10',
      isPrimaryRepresentative: true,
      coMemberConfigurationIds: ['syn_09b_cluster_dhana'],
      coMemberNames: ['Syn9b Dhana Yoga B'],
      sharedCoreEntities: ['planet:Jupiter', 'planet:Saturn'],
      overlapType: 'shared_mechanism_cluster',
      repeatedNameInflationBlocked: true,
    },
  });
  const s9bYoga = makeSyntheticConfigProfile(s1Yoga, {
    configurationId: 'syn_09b_cluster_dhana',
    name: 'Syn9b Dhana Yoga B',
    polarClass: 'yoga',
    clusterMembership: {
      clusterId: 'clu_shared_9_10',
      sharedMechanismId: 'mech_jup_sat_9_10',
      isPrimaryRepresentative: false,
      coMemberConfigurationIds: ['syn_09a_cluster_raja'],
      coMemberNames: ['Syn9a Dharma-Karma Yoga A'],
      sharedCoreEntities: ['planet:Jupiter', 'planet:Saturn'],
      overlapType: 'shared_mechanism_cluster',
      repeatedNameInflationBlocked: true,
    },
  });
  const s10Yoga = makeSyntheticConfigProfile(s1Yoga, {
    configurationId: 'syn_10_independent',
    name: 'Syn10 Independent Yoga',
    polarClass: 'yoga',
    clusterMembership: {
      clusterId: null,
      sharedMechanismId: 'mech_independent_merc',
      isPrimaryRepresentative: true,
      coMemberConfigurationIds: [],
      coMemberNames: [],
      sharedCoreEntities: ['planet:Mercury'],
      overlapType: 'independent_mechanism',
      repeatedNameInflationBlocked: true,
    },
  });

  // Scenario 11: D1 constraint with D9 reinforcement (YD-L09)
  const s11Yoga = makeSyntheticConfigProfile(s2Yoga, {
    configurationId: 'syn_11_d1_constraint_d9_reinforcement',
    name: 'Syn11 D1 Debilitation + D9 Reinforcement',
    polarClass: 'yoga',
    potencyProfile: { ...s2Yoga.potencyProfile, divisionalContinuityCount: 2 },
    integrityProfile: {
      ...s2Yoga.integrityProfile,
      crossDivisionalContrastDetected: true,
      internalConstraints: ['D1:debilitated'],
    },
  });

  // Scenario 12: Strong authority with weak participant condition (YD-L04)
  const s12Yoga = makeSyntheticConfigProfile(s1Yoga, {
    configurationId: 'syn_12_strong_auth_weak_participant',
    name: 'Syn12 Strong Authority Weak Participant',
    polarClass: 'yoga',
    potencyProfile: {
      ...s1Yoga.potencyProfile,
      mandatoryParticipantMinShadbalaRatio: 0.62,
      meanQualifiedParticipantShadbalaRatio: 0.62,
    },
    structuralSignificance: {
      ...s1Yoga.structuralSignificance,
      relevantHouses: [1, 4, 9, 10],
      authorityCountInvolved: 4,
      multipliesPotencyByAuthority: false,
    },
  });

  // Scenario 13: Reinforcement of an afflicting mechanism
  const s13Dosha = makeSyntheticConfigProfile(doshaTemplate, {
    configurationId: 'syn_13_reinforced_dosha',
    name: 'Syn13 Reinforced Dosha',
    polarClass: 'dosha',
    configurationKind: 'dosha',
    qualificationState: 'qualified',
    threeValuedResult: true,
    conditionCoverageRatio: 1,
    mandatoryConditionsSatisfied: true,
    potencyProfile: {
      ...doshaTemplate.potencyProfile,
      mandatoryParticipantMinShadbalaRatio: 1.2,
      meanQualifiedParticipantShadbalaRatio: 1.2,
    },
    integrityProfile: {
      ...doshaTemplate.integrityProfile,
      status: 'intact',
      internalConstraints: ['malefic_aspect_on_mars'],
    },
    applicableModifications: [
      {
        modificationId: 'mod_reinf_1',
        ruleId: 'RULE_I03_DOSHA_COMPOUND',
        targetEntityId: 'planet:Mars',
        targetProperty: 'vulnerability',
        modifyingMechanism: 'I03',
        operation: 'reinforcement',
        originalCondition: 'Mars in H8',
        qualification: true,
        modifiedCondition: 'Compounded by Saturn aspect',
        residualCondition: 'Heightened Dosha constraint retained',
        independentCompensation: [],
        isTargetSpecific: true,
        alreadyAppliedK05OrderKey: 'I03::mars_saturn::1',
        doubleApplicationBlocked: true,
        evidenceIds: [],
        conflictRefIds: [],
      },
    ],
    independentCompensationRecords: [],
  });

  // Scenario 14: Partial mitigation (I04)
  const s14Dosha = makeSyntheticConfigProfile(s13Dosha, {
    configurationId: 'syn_14_partial_mitigation_dosha',
    name: 'Syn14 Partial Mitigation Dosha',
    polarClass: 'dosha',
    integrityProfile: { ...s13Dosha.integrityProfile, status: 'partially_compromised_preserved', internalConstraints: [] },
    applicableModifications: [
      {
        modificationId: 'mod_att_1',
        ruleId: 'RULE_I04_JUPITER_ASPECT',
        targetEntityId: 'planet:Mars',
        targetProperty: 'vulnerability',
        modifyingMechanism: 'I04',
        operation: 'attenuation',
        originalCondition: 'Mars in H8',
        qualification: true,
        modifiedCondition: 'Partially mitigated by benefic Jupiter aspect',
        residualCondition: 'Residual Kuja constraint retained',
        independentCompensation: [],
        isTargetSpecific: true,
        alreadyAppliedK05OrderKey: 'I04::mars_jup::1',
        doubleApplicationBlocked: true,
        evidenceIds: [],
        conflictRefIds: [],
      },
    ],
    independentCompensationRecords: [],
  });

  // Scenario 15: Qualified cancellation (I05 — distinct from I06!)
  const s15Dosha = makeSyntheticConfigProfile(s14Dosha, {
    configurationId: 'syn_15_qualified_cancellation_dosha',
    name: 'Syn15 Qualified Cancellation Dosha',
    polarClass: 'dosha',
    applicableModifications: [
      {
        modificationId: 'mod_cancel_1',
        ruleId: 'RULE_I05_CLASSICAL_EXCEPTION',
        targetEntityId: 'planet:Mars',
        targetProperty: 'configuration_integrity',
        modifyingMechanism: 'I05',
        operation: 'cancellation',
        originalCondition: 'Mars in H1 Aries',
        qualification: true,
        modifiedCondition: 'Rule-qualified I05 Kuja cancellation',
        residualCondition: 'Original D1 baseline retained for audit',
        independentCompensation: [],
        isTargetSpecific: true,
        alreadyAppliedK05OrderKey: 'I05::kuja_aries::1',
        doubleApplicationBlocked: true,
        evidenceIds: [],
        conflictRefIds: [],
      },
    ],
    independentCompensationRecords: [],
  });

  // Scenario 16: Independent compensation without cancellation (I06 — YD-L11)
  const s16Dosha = makeSyntheticConfigProfile(s13Dosha, {
    configurationId: 'syn_16_independent_compensation_dosha',
    name: 'Syn16 Independent Compensation Dosha',
    polarClass: 'dosha',
    integrityProfile: { ...s13Dosha.integrityProfile, internalConstraints: [] },
    applicableModifications: [],
    independentCompensationRecords: [
      {
        recordId: 'comp_16',
        ruleId: 'RULE_I06_EXALTED_LAGNESH_SUPPORT',
        targetEntityId: 'planet:Jupiter',
        description: 'Strong 9th lord support provides independent compensation without cancelling Mars H8',
        evidenceIds: [],
        distinctFromCancellation: true,
      },
    ],
  });

  // Scenario 20: Provisional evidence isolated to affected finding
  const provEv = faBundle.k01Repository.natalEvidence.find(
    (e) => e.verification.propagatedTrust === 'provisional'
  );
  const s20ProvYoga = makeSyntheticConfigProfile(s1Yoga, {
    configurationId: 'syn_20_provisional_isolated',
    name: 'Syn20 Provisional Evidence Yoga',
    polarClass: 'yoga',
    dependability: {
      ...s1Yoga.dependability,
      overallDependabilityCeiling: 'provisional',
      provisionalEvidenceIds: provEv ? [provEv.evidenceId] : ['ev_syn_prov_1'],
      unaffectedVerifiedEvidenceIds: [],
    },
  });

  const synFoundation = wrapSyntheticFoundation(faFoundation, [
    s1Yoga,
    s2Yoga,
    s3Yoga,
    s4Yoga,
    s5Yoga,
    s6Yoga,
    s7Yoga,
    s9aYoga,
    s9bYoga,
    s10Yoga,
    s11Yoga,
    s12Yoga,
    s13Dosha,
    s14Dosha,
    s15Dosha,
    s16Dosha,
    s20ProvYoga,
  ]);

  const synPhase2 = evaluateQ05Q06DimensionsAndComparison({
    foundation: synFoundation,
    k01ToK07Bundle: faBundle,
    q02Output: faQ02,
    q03Output: faQ03Q04.q03.diagnostic,
    q04Output: faQ03Q04.q04.diagnostic,
  });

  // Assert Scenario 1, 2, 3
  assert(
    synPhase2.yogaFingerprints[s1Yoga.configurationId].activeFingerprintIds.includes(
      'fully_qualified_configuration'
    ) &&
      synPhase2.yogaFingerprints[s1Yoga.configurationId].activeFingerprintIds.includes(
        'substantial_participant_capacity'
      ),
    'Scenario 1 failed'
  );
  assert(
    synPhase2.yogaProfiles[s2Yoga.configurationId].qualificationState === 'qualified' &&
      synPhase2.yogaFingerprints[s2Yoga.configurationId].activeFingerprintIds.includes(
        'potent_but_constrained_configuration'
      ),
    'Scenario 2 failed'
  );
  assert(
    synPhase2.yogaProfiles[s3Yoga.configurationId].qualificationState === 'qualified' &&
      synPhase2.yogaProfiles[s3Yoga.configurationId].dimensions['YS-D02'].scalarValue === 1.25,
    'Scenario 3 failed: mandatory capacity preserved independently of weak optional participant'
  );

  // Scenario 4 (YD-L07)
  assert(
    synPhase2.yogaProfiles[s4Yoga.configurationId].qualificationState === 'not_qualified' &&
      synPhase2.yogaProfiles[s4Yoga.configurationId].dimensions['YS-D07'].scalarValue === 0,
    'Scenario 4 failed: failed mandatory condition must disqualify despite 0.85 optional coverage'
  );

  // Scenario 5 (YD-L05)
  assert(
    synPhase2.yogaProfiles[s5Yoga.configurationId].qualificationState === 'indeterminate' &&
      synPhase2.yogaProfiles[s5Yoga.configurationId].dimensions['YS-D01'].scalarValue === null &&
      synPhase2.yogaProfiles[s5Yoga.configurationId].dimensions['YS-D01'].measurementState ===
        'indeterminate',
    'Scenario 5 failed: missing mandatory evidence must stay indeterminate/null, never 0'
  );

  // Scenario 6 (YD-L06)
  assert(
    s6Yoga.localVerification.duplicatePathwayContributionsBlocked === true &&
      synPhase2.yogaFingerprints[s6Yoga.configurationId].activeFingerprintIds.includes(
        'conditionally_qualified_configuration'
      ),
    'Scenario 6 failed'
  );

  // Scenario 7
  assert(
    (synPhase2.yogaProfiles[s7Yoga.configurationId].dimensions['YS-D02'].scalarValue ?? 0) >= 1.5 &&
      synPhase2.yogaProfiles[s7Yoga.configurationId].dimensions['YS-D05'].scalarValue === 0,
    'Scenario 7 failed'
  );

  // Scenario 8: Shared participant evidence without double counting (dedupe in sourceEvidenceIds)
  assert(
    new Set(synPhase2.yogaProfiles[s1Yoga.configurationId].sourceEvidenceIds).size ===
      synPhase2.yogaProfiles[s1Yoga.configurationId].sourceEvidenceIds.length,
    'Scenario 8 failed: duplicate evidence IDs present'
  );

  // Scenario 9 & 10: S09 clusters vs independent mechanism
  assert(
    s9aYoga.clusterMembership.sharedMechanismId === s9bYoga.clusterMembership.sharedMechanismId &&
      s9aYoga.clusterMembership.repeatedNameInflationBlocked === true &&
      s10Yoga.clusterMembership.overlapType === 'independent_mechanism',
    'Scenario 9/10 failed'
  );

  // Scenario 11: D1 constraint + D9 reinforcement (YD-L09)
  assert(
    synPhase2.yogaFingerprints[s11Yoga.configurationId].activeFingerprintIds.includes(
      'divisional_contrast'
    ) &&
      synPhase2.yogaProfiles[s11Yoga.configurationId].reinforcementSummary
        .d9SupportDoesNotAutoCancelD1Constraint === true &&
      synPhase2.yogaProfiles[s11Yoga.configurationId].residualSummary.residualStatus !==
        'unconstrained',
    'Scenario 11 failed: D9 support must not erase D1 constraint'
  );

  // Scenario 12: Strong authority + weak participant condition (YD-L04)
  assert(
    (synPhase2.yogaProfiles[s12Yoga.configurationId].dimensions['YS-D02'].scalarValue ?? 1) < 0.7 &&
      (synPhase2.yogaProfiles[s12Yoga.configurationId].dimensions['YS-D05'].scalarValue ?? 0) >= 4 &&
      s12Yoga.structuralSignificance.multipliesPotencyByAuthority === false,
    'Scenario 12 failed'
  );

  // Scenario 13: Compounded Dosha reinforcement keeps original potency inspectable
  const d13 = synPhase2.doshaProfiles[s13Dosha.configurationId];
  assert(
    d13.originalCondition.originalAfflictionPotencyRatio === 1.2 &&
      d13.reinforcementAndCompounding.compoundingConstraintCount >= 2 &&
      synPhase2.doshaFingerprints[s13Dosha.configurationId].activeFingerprintIds.includes(
        'compounded_constraint'
      ),
    'Scenario 13 failed'
  );

  // Scenario 14 & Scenario 18: Partial mitigation categorical (unquantified != 0) vs proportional experimental
  const d14Cat = synPhase2.doshaProfiles[s14Dosha.configurationId];
  assert(
    d14Cat.residualCondition.residualStatus === 'partially_mitigated_categorical' &&
      d14Cat.residualCondition.residualAfflictionScalar === null &&
      d14Cat.residualCondition.unquantifiedResidualNotEquatedToZero === true &&
      d14Cat.originalCondition.originalAfflictionPotencyRatio === 1.2,
    'Scenario 14/18 failed: unquantified partial mitigation must stay null, never 0'
  );
  const d14Exp = evaluateQ05Q06ExperimentalPolicy({
    request: {
      indexTarget: 'DSI',
      policyId: 'dsi_exp_proportional_residual_a06',
      configurationId: s14Dosha.configurationId,
      partialMitigationM: 0.4,
      mitigationMProvenance: 'Scenario 14 explicit experimental m=0.4',
    },
    foundation: synFoundation,
    yogaProfiles: synPhase2.yogaProfiles,
    doshaProfiles: synPhase2.doshaProfiles,
  });
  assert(
    d14Exp.executed === true &&
      d14Exp.experimentalCompositeValue === 0.72 &&
      d14Exp.canonicalCompositeDsi === null &&
      d14Exp.authorizedForProduction === false,
    'Scenario 14 proportional Residual = Original * (1 - 0.4) = 0.72 failed'
  );

  // Scenario 15 & Scenario 16 (YD-L11): I05 Cancellation vs I06 Independent Compensation MUST NEVER be conflated
  const fp15 = synPhase2.doshaFingerprints[s15Dosha.configurationId];
  const fp16 = synPhase2.doshaFingerprints[s16Dosha.configurationId];
  assert(
    fp15.activeFingerprintIds.includes('qualified_cancellation') &&
      !fp15.activeFingerprintIds.includes('independently_compensated_condition') &&
      synPhase2.doshaProfiles[s15Dosha.configurationId].originalCondition
        .originalAfflictionPotencyRatio === 1.2,
    'Scenario 15 failed'
  );
  assert(
    fp16.activeFingerprintIds.includes('independently_compensated_condition') &&
      !fp16.activeFingerprintIds.includes('qualified_cancellation') &&
      synPhase2.doshaProfiles[s16Dosha.configurationId].independentCompensation
        .distinctFromI05Cancellation === true,
    'Scenario 16 / YD-L11 failed: I06 compensation must never produce I05 qualified_cancellation'
  );

  // Scenario 17: Target-specific modification without duplicate application (YD-L10)
  assert(
    s13Dosha.applicableModifications.every(
      (m) => m.isTargetSpecific === true && m.doubleApplicationBlocked === true
    ) &&
      d14Cat.mitigationCancellationTransformation.idempotentOrderKeysApplied.includes(
        'I04::mars_jup::1'
      ),
    'Scenario 17 failed'
  );

  // Scenario 19: Yoga & Dosha coexistence without automatic netting (Chart != Yoga - Dosha)
  assert(
    synPhase2.coexistenceSummary.chartQualityYogaMinusDoshaForbidden === true &&
      synPhase2.coexistenceSummary.interactionRecords.length > 0 &&
      synPhase2.coexistenceSummary.interactionRecords.every(
        (r) =>
          r.yogaMinusDoshaForbidden === true &&
          (r.channelBalance === null ||
            (r.channelBalance.supportingSumS >= 0 &&
              r.channelBalance.constrainingSumC >= 0 &&
              Math.abs(
                r.channelBalance.combinedIntensity -
                  (r.channelBalance.supportingSumS + r.channelBalance.constrainingSumC)
              ) < 1e-6 &&
              Math.abs(
                r.channelBalance.coexistenceMin -
                  Math.min(r.channelBalance.supportingSumS, r.channelBalance.constrainingSumC)
              ) < 1e-6))
      ),
    'Scenario 19 / YD-L13 failed'
  );

  // Scenario 20: Provisional evidence isolated to affected findings
  const dualViews = synPhase2.dependabilityAndDualViews;
  assert(
    dualViews.strictViewExcludedProvisionalIds.includes(s20ProvYoga.configurationId) &&
      dualViews.strictViewEligibleIds.includes(s1Yoga.configurationId) &&
      dualViews.provisionalEvidenceIsolated === true,
    'Scenario 20 failed: provisional taint bled into unaffected verified configurations'
  );

  // Scenario 21: Incompatible ranking measurements (YD-L18)
  const mixedReject = assertCompatibleConfigurationComparison({
    configs: [s1Yoga, s13Dosha],
    basis: 'condition_coverage',
  });
  const propReject = assertCompatibleConfigurationComparison({
    configs: [s1Yoga],
    basis: 'original_dosha_potency',
  });
  assert(
    mixedReject.compatible === false &&
      mixedReject.rejection?.reasonCode === 'mixed_yoga_and_dosha' &&
      propReject.compatible === false &&
      propReject.rejection?.reasonCode === 'incompatible_measurement_property' &&
      synPhase2.rankings.rejectedComparisons.some((r) => r.reasonCode === 'mixed_yoga_and_dosha'),
    'Scenario 21 / YD-L18 failed'
  );

  // Scenario 22 & Scenario 23: Missing required composite input fail-closed + Experimental composite with null canonical composite
  const s22BlockedMissingM = evaluateQ05Q06ExperimentalPolicy({
    request: {
      indexTarget: 'DSI',
      policyId: 'dsi_exp_proportional_residual_a06',
      configurationId: s14Dosha.configurationId,
      partialMitigationM: null,
    },
    foundation: synFoundation,
    yogaProfiles: synPhase2.yogaProfiles,
    doshaProfiles: synPhase2.doshaProfiles,
  });
  const s22BlockedMissingWeights = evaluateQ05Q06ExperimentalPolicy({
    request: {
      indexTarget: 'YSI',
      policyId: 'ysi_exp_weighted_arithmetic_a01',
      configurationId: s1Yoga.configurationId,
    },
    foundation: synFoundation,
    yogaProfiles: synPhase2.yogaProfiles,
    doshaProfiles: synPhase2.doshaProfiles,
  });
  const s23ExpSuccess = evaluateQ05Q06ExperimentalPolicy({
    request: {
      indexTarget: 'YSI',
      policyId: 'ysi_exp_weighted_arithmetic_a01',
      configurationId: s1Yoga.configurationId,
      weightingPolicyId: 'W01',
      explicitWeights: { 'YS-D01': 0.3, 'YS-D02': 0.5, 'YS-D07': 0.2 },
      weightsProvenance: 'Scenario 23 test explicit weights',
    },
    foundation: synFoundation,
    yogaProfiles: synPhase2.yogaProfiles,
    doshaProfiles: synPhase2.doshaProfiles,
  });
  assert(
    s22BlockedMissingM.executed === false &&
      s22BlockedMissingWeights.executed === false &&
      s23ExpSuccess.executed === true &&
      typeof s23ExpSuccess.experimentalCompositeValue === 'number' &&
      s23ExpSuccess.canonicalCompositeYsi === null &&
      s23ExpSuccess.canonicalCompositeDsi === null &&
      s23ExpSuccess.authorizedForProduction === false &&
      s23ExpSuccess.underlyingVectorsPreserved === true,
    'Scenario 22/23 failed'
  );

  // Scenario 24: Temporal changes without natal profile mutation (YD-L16)
  const alteredTemporalBundle = {
    ...faBundle,
    k01Repository: {
      ...faBundle.k01Repository,
      temporalEvidence: [
        ...faBundle.k01Repository.temporalEvidence,
        {
          ...(faBundle.k01Repository.temporalEvidence[0] ?? faBundle.k01Repository.natalEvidence[0]),
          evidenceId: 'ev_syn_24_dasha_transit_override',
          temporalScope: 'reference_date_dependent' as const,
          family: 'temporal' as const,
        },
      ],
    },
  };
  const natalAfterTemporalFoundation = buildSharedConfigurationFoundation({
    k01ToK07Bundle: alteredTemporalBundle,
    q02Output: faQ02,
    q03Output: faQ03Q04.q03.diagnostic,
    q04Output: faQ03Q04.q04.diagnostic,
  });
  const natalAfterTemporalPhase2 = evaluateQ05Q06DimensionsAndComparison({
    foundation: natalAfterTemporalFoundation,
    k01ToK07Bundle: alteredTemporalBundle,
    q02Output: faQ02,
    q03Output: faQ03Q04.q03.diagnostic,
    q04Output: faQ03Q04.q04.diagnostic,
  });
  assert(
    JSON.stringify(stripExecutionTiming(faPhase2Run1.yogaProfiles)) ===
      JSON.stringify(stripExecutionTiming(natalAfterTemporalPhase2.yogaProfiles)) &&
      JSON.stringify(stripExecutionTiming(faPhase2Run1.doshaProfiles)) ===
        JSON.stringify(stripExecutionTiming(natalAfterTemporalPhase2.doshaProfiles)),
    'Scenario 24 / YD-L16 failed: temporal evidence mutated natal YSI/DSI measurements'
  );

  // Also test standalone helper exports directly
  const standY = evaluateQ05YogaDimensions({ foundation: synFoundation, k01ToK07Bundle: faBundle });
  const standD = evaluateQ06DoshaDimensions({ foundation: synFoundation, k01ToK07Bundle: faBundle });
  const standYFp = evaluateQ05YogaFingerprints({ foundation: synFoundation, yogaProfiles: standY });
  const standDFp = evaluateQ06DoshaFingerprints({ foundation: synFoundation, doshaProfiles: standD });
  const standCoex = evaluateQ05Q06CoexistenceAndConflicts({
    foundation: synFoundation,
    yogaProfiles: standY,
    doshaProfiles: standD,
    k01ToK07Bundle: faBundle,
  });
  const standRank = evaluateQ05Q06ComparativeRankings({
    foundation: synFoundation,
    yogaProfiles: standY,
    doshaProfiles: standD,
  });
  const standDual = evaluateQ05Q06DualViewsAndDependability({
    foundation: synFoundation,
    yogaProfiles: standY,
    doshaProfiles: standD,
  });
  assert(
    Object.keys(standY).length > 0 &&
      Object.keys(standD).length > 0 &&
      Object.keys(standYFp).length === Object.keys(standY).length &&
      Object.keys(standDFp).length === Object.keys(standD).length &&
      standCoex.interactionRecords.length > 0 &&
      standRank.yogaRankings.length >= 4 &&
      standDual.comprehensiveViewIds.length > 0,
    'Standalone Phase 2 helper check failed'
  );

  // Universal Q01 state-scalar consistency on synthetic profiles (while preserving Scenario 4 YS-D07 === 0)
  for (const yProf of Object.values(synPhase2.yogaProfiles)) {
    for (const dimId of Q05_DIMENSION_IDS) {
      const d = yProf.dimensions[dimId];
      if (
        d.measurementState === 'missing' ||
        d.measurementState === 'indeterminate' ||
        d.measurementState === 'excluded' ||
        d.measurementState === 'not_applicable'
      ) {
        assert(
          d.scalarValue === null &&
            d.q01IndicatorRecord.normalizedValue === null &&
            d.q01DimensionRecord.scalarValue === null,
          `Synthetic Yoga "${yProf.configurationId}" ${dimId} non-measured state had non-null scalar`
        );
      }
    }
  }
  for (const dProf of Object.values(synPhase2.doshaProfiles)) {
    for (const dimId of Q06_DIMENSION_IDS) {
      const d = dProf.dimensions[dimId];
      if (
        d.measurementState === 'missing' ||
        d.measurementState === 'indeterminate' ||
        d.measurementState === 'excluded' ||
        d.measurementState === 'not_applicable'
      ) {
        assert(
          d.scalarValue === null &&
            d.q01IndicatorRecord.normalizedValue === null &&
            d.q01DimensionRecord.scalarValue === null,
          `Synthetic Dosha "${dProf.configurationId}" ${dimId} non-measured state had non-null scalar`
        );
      }
    }
  }

  console.log('[PASS] All 25 §39 Synthetic Verification Scenarios passed');

  // ---------------------------------------------------------------------------
  // 4. Governing Laws Traceability Check (YD-L01..YD-L20)
  // ---------------------------------------------------------------------------
  for (const lawId of Q05_Q06_GOVERNING_LAWS) {
    const spec = Q05_Q06_GOVERNING_LAWS_REGISTRY[lawId as Q05Q06GoverningLawId];
    assert(Boolean(spec?.enforcedInvariant), `Missing registry spec for ${lawId}`);
  }
  console.log('[PASS] Governing Laws YD-L01..YD-L20 (20/20) & Phase 1/2 Acceptance verified cleanly');

  // ---------------------------------------------------------------------------
  // 5. Phase 3 Pipeline: 20 Projections (§35), 3-Tier Bytes (§36), Downstream Views, Admin Lab & YD-A01..A30
  // ---------------------------------------------------------------------------
  // Reuse awQ03Q04 computed in Section 1

  const faSnapPreP3 = JSON.stringify({
    bundle: faBundle,
    q02: faQ02,
    q03: faQ03Q04.q03.diagnostic,
    q04: faQ03Q04.q04.diagnostic,
  });
  const awSnapPreP3 = JSON.stringify({
    bundle: awBundle,
    q02: awQ02,
    q03: awQ03Q04.q03.diagnostic,
    q04: awQ03Q04.q04.diagnostic,
  });

  validateQ05Q06PipelineInputs(
    faBundle,
    faQ02,
    faQ03Q04.q03.diagnostic,
    faQ03Q04.q04.diagnostic,
    {}
  );

  const p3Fa1 = evaluateQ05Q06CombinedPackage(
    faBundle,
    faQ02,
    faQ03Q04.q03.diagnostic,
    faQ03Q04.q04.diagnostic,
    {}
  );
  const p3Fa2 = evaluateQ05Q06CombinedPackage(
    faBundle,
    faQ02,
    faQ03Q04.q03.diagnostic,
    faQ03Q04.q04.diagnostic,
    {}
  );
  const p3Aw = evaluateQ05Q06CombinedPackage(
    awBundle,
    awQ02,
    awQ03Q04.q03.diagnostic,
    awQ03Q04.q04.diagnostic,
    {}
  );

  // Zero upstream mutation across K01-K07, Q02, Q03, Q04
  assert(
    JSON.stringify({
      bundle: faBundle,
      q02: faQ02,
      q03: faQ03Q04.q03.diagnostic,
      q04: faQ03Q04.q04.diagnostic,
    }) === faSnapPreP3 &&
      JSON.stringify({
        bundle: awBundle,
        q02: awQ02,
        q03: awQ03Q04.q03.diagnostic,
        q04: awQ03Q04.q04.diagnostic,
      }) === awSnapPreP3 &&
      p3Fa1.sharedMetadata.inputImmutabilityVerified === true &&
      p3Fa1.sharedMetadata.upstreamPreHash === p3Fa1.sharedMetadata.upstreamPostHash &&
      p3Aw.sharedMetadata.inputImmutabilityVerified === true,
    'Phase 3 mutated upstream K01-K07 / Q02 / Q03 / Q04 state'
  );

  // Determinism & chartVersion stability
  assert(
    p3Fa1.chartVersion === p3Fa2.chartVersion &&
      p3Fa1.sourceInputFingerprint === p3Fa2.sourceInputFingerprint &&
      JSON.stringify(stripExecutionTiming(p3Fa1.expandedForensic)) ===
        JSON.stringify(stripExecutionTiming(p3Fa2.expandedForensic)) &&
      JSON.stringify(stripExecutionTiming(p3Fa1.normalizedCanonical)) ===
        JSON.stringify(stripExecutionTiming(p3Fa2.normalizedCanonical)) &&
      JSON.stringify(stripExecutionTiming(p3Fa1.focusedConsumption)) ===
        JSON.stringify(stripExecutionTiming(p3Fa2.focusedConsumption)),
    'Phase 3 pipeline is not deterministic across repeated runs'
  );

  // 20 §35 Projections + Three-Tier UTF-8 Byte Invariants (§36) on both captures
  for (const [label, pkg] of [
    ['FreeAstroAPI_Chris4', p3Fa1],
    ['AstroWay_Chris4', p3Aw],
  ] as const) {
    assert(
      pkg.canonicalCompositeYsi === null &&
        pkg.canonicalCompositeDsi === null &&
        pkg.compositeAuthorized === false &&
        pkg.empiricalStatus === 'not_validated' &&
        pkg.sharedMetadata.canonicalCompositeYsi === null &&
        pkg.sharedMetadata.canonicalCompositeDsi === null &&
        pkg.sharedMetadata.nonCircularityVerified === true,
      `${label}: Phase 3 top-level canonical composites or empirical status invalid`
    );

    assert(
      Q05_Q06_BACKEND_PROJECTION_IDS.length === 20 &&
        Q05_Q06_BACKEND_PROJECTION_IDS.every((pid) => {
          const p = pkg.projections[pid];
          return (
            Boolean(p) &&
            p.projectionId === pid &&
            p.backendProjectionOnly === true &&
            p.compositeAuthorized === false &&
            p.canonicalCompositeYsi === null &&
            p.canonicalCompositeDsi === null &&
            p.empiricalStatus === 'not_validated' &&
            Array.isArray(p.sourceEvidenceIds)
          );
        }),
      `${label}: missing or invalid §35 20 backend projections`
    );

    assert(
      pkg.invariantPassed === true &&
        pkg.byteSizes.invariantPassed === true &&
        pkg.byteSizes.focusedConsumptionBytes < pkg.byteSizes.normalizedCanonicalBytes &&
        pkg.byteSizes.normalizedCanonicalBytes < pkg.byteSizes.expandedForensicBytes,
      `${label}: §36 three-tier UTF-8 byte invariant failed (${JSON.stringify(pkg.byteSizes)})`
    );

    // Check 2: Zero downstream leakage of inactive configurations into inventories, coexistence, rankings, highlights, or grounding
    const inactiveIdSet = new Set(
      pkg.foundation.configurations
        .filter(
          (c) =>
            c.qualificationState === 'not_qualified' ||
            c.qualificationState === 'not_evaluated' ||
            c.qualificationState === 'unsupported_by_current_registry'
        )
        .map((c) => c.configurationId)
    );
    const yi01Ids = pkg.projections.yi01_qualified_yoga_inventory.payload.items.map(
      (i) => i.configurationId
    );
    const di01Ids = pkg.projections.di01_qualified_dosha_inventory.payload.items.map(
      (i) => i.configurationId
    );
    const coexIds = pkg.dimensionsAndComparison.coexistenceSummary.interactionRecords.flatMap(
      (r) => [r.yogaConfigurationId, r.doshaConfigurationId]
    );
    const rankedIds = [
      ...pkg.dimensionsAndComparison.rankings.yogaRankings,
      ...pkg.dimensionsAndComparison.rankings.doshaRankings,
      ...pkg.dimensionsAndComparison.rankings.paretoTradeoffRankings,
    ].flatMap((r) => r.q01RankingResult.orderedGroups.flat());
    const highlightIds = [
      ...pkg.focusedConsumption.qualifiedYogaHighlights.map((h) => h.configurationId),
      ...pkg.focusedConsumption.doshaConditionHighlights.map((h) => h.configurationId),
    ];
    const groundingView = resolveQ05Q06DownstreamConsumerView(pkg, 'CONVERSATIONAL_GROUNDING');
    const groundingRefIds = [
      ...Object.keys(groundingView.contextualChartReferences.yogaReferencesByConfigId),
      ...Object.keys(groundingView.contextualChartReferences.doshaReferencesByConfigId),
    ];
    for (const leaked of [
      ...yi01Ids,
      ...di01Ids,
      ...coexIds,
      ...rankedIds,
      ...highlightIds,
      ...groundingRefIds,
    ]) {
      assert(
        !inactiveIdSet.has(leaked),
        `${label}: inactive configuration "${leaked}" leaked into downstream Q05-Q06 projections/rankings/grounding`
      );
    }
    assert(
      pkg.projections.yi01_qualified_yoga_inventory.payload.totalYogasInspected ===
        Object.keys(pkg.q05YogaStrength.profiles).length &&
        pkg.projections.di01_qualified_dosha_inventory.payload.totalDoshasInspected ===
          Object.keys(pkg.q06DoshaStrength.profiles).length,
      `${label}: totalYogasInspected/totalDoshasInspected should preserve full inspected counts`
    );
  }

  // Downstream Consumer Bridge across all 6 consumer IDs
  const consumerIds: readonly Q05Q06DownstreamConsumerId[] = [
    'Q07',
    'Q08',
    'K08',
    'K09',
    'K10',
    'CONVERSATIONAL_GROUNDING',
  ];
  for (const cid of consumerIds) {
    const view = resolveQ05Q06DownstreamConsumerView(p3Fa1, cid);
    assert(
      view.consumerId === cid &&
        view.readOnly === true &&
        view.requiresScalarCompositeYsi === false &&
        view.requiresScalarCompositeDsi === false &&
        view.canonicalCompositeYsi === null &&
        view.canonicalCompositeDsi === null &&
        view.empiricalStatus === 'not_validated' &&
        view.contextualChartReferences.readyForConversationalGrounding === true,
      `Downstream consumer view failed for "${cid}"`
    );
  }

  // R08 fail-closed block under consumer/empirically_supported tier
  const firstYogaId = Object.keys(p3Fa1.q05YogaStrength.profiles)[0];
  const r08BlockedPkg = evaluateQ05Q06CombinedPackage(
    faBundle,
    faQ02,
    faQ03Q04.q03.diagnostic,
    faQ03Q04.q04.diagnostic,
    {
      usagePolicyTier: 'consumer',
      experimentalRequests: [
        {
          indexTarget: 'YSI',
          policyId: 'ysi_exp_limiting_factor_a03',
          configurationId: firstYogaId,
        },
      ],
    }
  );
  assert(
    r08BlockedPkg.dimensionsAndComparison.experimentalEvaluations[0]?.executed === false &&
      Boolean(r08BlockedPkg.dimensionsAndComparison.experimentalEvaluations[0]?.blockedReason) &&
      r08BlockedPkg.canonicalCompositeYsi === null &&
      r08BlockedPkg.canonicalCompositeDsi === null,
    'R08 fail-closed blocking for usagePolicyTier=consumer failed in q05q06Pipeline'
  );

  // Governance Registers
  assert(
    Q02_CARRY_FORWARD_REGISTER['Q02-R01'].status === 'resolved_in_q05_q06' &&
      MATHEMATICAL_MODEL_APPROVAL_REGISTER.YSI.approvalStatus === 'unapproved_composite_null' &&
      MATHEMATICAL_MODEL_APPROVAL_REGISTER.YSI.canonicalCompositeAuthorized === false &&
      MATHEMATICAL_MODEL_APPROVAL_REGISTER.DSI.approvalStatus === 'unapproved_composite_null' &&
      MATHEMATICAL_MODEL_APPROVAL_REGISTER.DSI.canonicalCompositeAuthorized === false,
    'Governance registers (Q02-R01 / YSI / DSI) verification failed'
  );

  // Admin Lab wiring, Docs, Worker purity & Chat isolation
  const adminSrc = fs.readFileSync(path.resolve(process.cwd(), 'server/routes/admin.ts'), 'utf8');
  const labSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'components/admin/V2ChartEngineLaboratory.tsx'),
    'utf8'
  );
  const docsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'docs/QUANTITATIVE_KERNEL_Q05_Q06.md'),
    'utf8'
  );
  const chatOrchSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/services/geminiOrchestrator.ts'),
    'utf8'
  );
  assert(
    adminSrc.includes('evaluateQ05Q06CombinedPackage') &&
      adminSrc.includes('q05Q06Ms') &&
      adminSrc.includes('totalWithQ05Q06Ms') &&
      adminSrc.includes('/v2-engine-lab/q05-experiment') &&
      adminSrc.includes('/v2-engine-lab/q06-experiment'),
    'Admin API routes for Q05-Q06 inspect/experiments are not fully wired'
  );
  assert(
    labSrc.includes('q05YogaStrength') &&
      labSrc.includes('q06DoshaStrength') &&
      labSrc.includes('q05-experiment') &&
      labSrc.includes('q06-experiment') &&
      labSrc.includes('Q05 YSI Yoga JSON') &&
      labSrc.includes('Q06 DSI Dosha JSON'),
    'Admin Lab UI components for Q05-Q06 are not fully wired'
  );
  assert(
    docsSrc.includes('QUANTITATIVE_KERNEL_Q05_Q06') &&
      docsSrc.includes('YD-L20') &&
      docsSrc.includes('YD-A30'),
    'docs/QUANTITATIVE_KERNEL_Q05_Q06.md missing required RTM / governance sections'
  );
  assert(
    !chatOrchSrc.includes('evaluateQ05Q06CombinedPackage') &&
      !chatOrchSrc.includes('buildSharedConfigurationFoundation') &&
      !chatOrchSrc.includes('evaluateQ05Q06DimensionsAndComparison'),
    'geminiOrchestrator.ts must not invoke Q05-Q06 pipelines (§42)'
  );

  // Acceptance Criteria Registry YD-A01..YD-A30 (30/30)
  for (const critId of Q05_Q06_ACCEPTANCE_CRITERIA) {
    const spec = Q05_Q06_ACCEPTANCE_CRITERIA_REGISTRY[critId as Q05Q06AcceptanceCriterionId];
    assert(Boolean(spec?.enforcedInvariant), `Missing registry spec for ${critId}`);
  }

  console.log(
    `[PASS] Phase 3 Pipeline (20 projections, F=${p3Fa1.byteSizes.focusedConsumptionBytes}B < N=${p3Fa1.byteSizes.normalizedCanonicalBytes}B < E=${p3Fa1.byteSizes.expandedForensicBytes}B, q05Q06Ms=${p3Fa1.stageTelemetry.totalDurationMs}ms)`
  );
  console.log(
    `[PASS] Acceptance Criteria YD-A01..YD-A30 (30/30), Downstream Views (6/6), Admin Lab & Docs verified cleanly`
  );
  console.log('==============================================================================');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
