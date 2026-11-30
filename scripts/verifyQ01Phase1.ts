/**
 * CosmicCouncil — Q01 (CQIF Spec v1.0) Phase 1 Verification CLI
 *
 * Tests Phase 1 acceptance suite:
 *   QA01: Property Isolation Enforcement (QI01)
 *   QA02: Entity Applicability — Rahu/Ketu/Ascendant excluded from Shadbala & Ashtakavarga (G03)
 *   QA03: Epistemic Trust, K03 Authority AC6/AC* Multiplier Guard, & Temporal Quarantine (G01/G02/G04)
 *   QA04: 5-Class Evidence Independence & Overlap Deduplication on Real Chris 4 Chart
 *   QA06: K05 PML Transition Adapter — I05 vs I06 Separation & Idempotency (Zero Double-Application)
 *   QA08: R08 5-Tier Usage Policy Governance — consumer / empirically_supported Blocked
 *   QA22: Unregistered Math Model / Rule / Weighting Pattern Rejection (Fail-Closed G10 & Registry)
 *
 * Strictly zero LLM calls, zero live API calls, zero DB writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  adaptK05TransitionsForQ01,
  assertCompensatoryPropertiesHomogeneous,
  assertQ01AggregationMethodRegistered,
  assertQ01GateInputsRegistered,
  assertQ01MethodOrRuleRegistered,
  assertQ01NormalizationMethodRegistered,
  assertQ01WeightingPolicyRegistered,
  assertR08UsagePolicyEligible,
  buildAnalyticalKernelK01ToK07Bundle,
  checkQ01UsagePolicy,
  evaluateQ01EligibilityGates,
  evaluateQ01EvidenceIndependence,
  evaluateR08UsagePolicyEligibility,
  getQ01RegistrySnapshot,
  getVerificationRecord,
  Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD,
  Q01AuthorityMultiplierError,
  Q01PropertyIsolationError,
  Q01ScaleCompatibilityError,
  Q01UsagePolicyBlockedError,
  UnregisteredMathModelError,
  validateQ01IndexDefinition,
  type AnalyticalKernelK05InteractionResult,
  type CanonicalEvidenceObject,
  type IndexDefinition,
  type Q01EligibilityCandidate,
} from '../server/services/analyticalKernel';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Q01 PHASE 1 ASSERTION FAILED: ${message}`);
  }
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
  console.log('=== CosmicCouncil Q01 Phase 1 Verification ===');

  // --------------------------------------------------------------------------
  // 0. Load Real Chris 4 Chart Fixtures & Run K01–K07 Upstream Kernel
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

  const k01ToK07 = buildAnalyticalKernelK01ToK07Bundle(realChris4.compiledResult);
  const k01Repo = k01ToK07.k01Repository;
  const k03Authority = k01ToK07.k03Authority;
  const k05Interaction = k01ToK07.k05Interaction;

  // Also load sanitized AstroWay Chris 4 fixture (includes Prastara Ashtakavarga + 6-fold Shadbala subcomponents + Bhavabala)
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
  const awK01ToK07 = buildAnalyticalKernelK01ToK07Bundle(compiledAwChris4);
  const awK01Repo = awK01ToK07.k01Repository;

  const regSnap = getQ01RegistrySnapshot();
  assert(regSnap.normalizationCount === 8, 'Expected N01-N08 (8 normalizations)');
  assert(regSnap.aggregationCount === 8, 'Expected A01-A08 (8 aggregations)');
  assert(regSnap.weightingCount === 6, 'Expected W01-W06 (6 weighting policies)');
  assert(regSnap.sensitivityCount === 6, 'Expected QS01-QS06 (6 sensitivity scenarios)');
  assert(regSnap.rankingModeCount === 6, 'Expected QM01-QM06 (6 ranking modes)');
  assert(regSnap.experimentModeCount === 6, 'Expected QE01-QE06 (6 experiment modes)');
  assert(regSnap.explanationMethodCount === 4, 'Expected QX01-QX04 (4 explanation methods)');
  assert(regSnap.empiricalStatus === 'not_validated', 'Registry empiricalStatus must be not_validated');
  assert(
    Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.compositeAggregationAuthorized === false,
    'Real-chart proof IMD must have compositeAggregationAuthorized=false'
  );
  validateQ01IndexDefinition(Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD);
  assert(
    getVerificationRecord('Q01_FRAMEWORK')?.empiricalStatus === 'not_validated',
    'Q01_FRAMEWORK must be registered in R08 as not_validated'
  );
  console.log('✓ Registry catalogs, R07 specs, R08 registration, & non-composite proof IMD verified.');

  // --------------------------------------------------------------------------
  // QA01: Property Isolation Enforcement (QI01)
  // --------------------------------------------------------------------------
  assertThrowsType(
    () =>
      assertCompensatoryPropertiesHomogeneous('dim_mixed_qa01', 'capacity', [
        { indicatorKey: 'shadbala_ratio', property: 'capacity' },
        { indicatorKey: 'combat_combustion', property: 'integrity' },
      ]),
    Q01PropertyIsolationError,
    'QA01 assertCompensatoryPropertiesHomogeneous'
  );

  const mixedImd: IndexDefinition = {
    ...Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD,
    indexId: 'qa01_mixed_property_test',
    dimensions: [
      {
        dimensionId: 'dim_mixed',
        label: 'Mixed Property Dimension',
        property: 'capacity',
        dimensionType: 'compensatory',
        mandatory: false,
        optionalRedistributable: false,
        aggregationMethodId: 'A01',
        weightingPolicyId: 'W01',
        explicitWeights: null,
        indicatorSpecs: [
          {
            ...Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.dimensions[0].indicatorSpecs[0],
            property: 'capacity',
          },
          {
            ...Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.dimensions[1].indicatorSpecs[0],
            property: 'integrity',
          },
        ],
      },
    ],
  };
  assertThrowsType(
    () => validateQ01IndexDefinition(mixedImd),
    Q01PropertyIsolationError,
    'QA01 validateQ01IndexDefinition mixed properties'
  );

  const sunShadbalaEv = k01Repo.natalEvidence.filter(
    (e) =>
      e.subject.id === 'Sun' &&
      (e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' ||
        e.observation.code === 'SHADBALA_MAJOR_SIX_BALA')
  );
  assert(sunShadbalaEv.length > 0, 'Chris 4 must have Sun Shadbala evidence');

  const qa01GateRes = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority,
    k05Interaction,
    candidate: {
      indexId: 'q01_real_chart_non_composite_proof_v1',
      dimensionId: 'dim_intrinsic_capacity_non_composite',
      indicatorKey: 'mismatched_integrity_inside_capacity',
      entityRef: sunShadbalaEv[0].subject,
      subjectName: 'Sun',
      targetProperty: 'integrity',
      dimensionProperty: 'capacity',
      scale: {
        scaleType: 'ratio',
        unit: 'bphs_minimum_ratio',
        polarity: 'benefic_supportive',
        orientation: 'higher_is_stronger',
        isCardinalized: false,
      },
      expectedFrame: 'vedic_lahiri',
      expectedTemporalScope: 'natal_invariant',
      allowProvisionalEvidence: true,
      strictNonProvisional: false,
      usagePolicyTier: 'analytical',
      normalizationMethodId: 'N01',
      aggregationMethodId: 'A01',
      weightingPolicyId: 'W01',
      domainKind: 'shadbala',
      evidenceIds: [sunShadbalaEv[0].evidenceId],
    },
  });
  assert(qa01GateRes.audit.overallEligible === false, 'QA01 gate must reject property mismatch');
  assert(qa01GateRes.audit.blockingGates.includes('G06'), 'QA01 gate mismatch must block on G06');
  assert(
    qa01GateRes.violations.some((v) => v.invariantId === 'QI01'),
    'QA01 gate mismatch must record QI01 governance violation'
  );
  console.log('✓ QA01 (QI01 Property Isolation Enforcement) passed.');

  // --------------------------------------------------------------------------
  // QA02: Rahu, Ketu, Ascendant excluded from Shadbala & Ashtakavarga (G03)
  // --------------------------------------------------------------------------
  for (const excludedEntity of ['Rahu', 'Ketu', 'Ascendant'] as const) {
    for (const domainKind of ['shadbala', 'ashtakavarga'] as const) {
      const entityEv = k01Repo.natalEvidence.find((e) => e.subject.id === excludedEntity);
      assert(Boolean(entityEv), `Chris 4 must have evidence for ${excludedEntity}`);
      const res = evaluateQ01EligibilityGates({
        k01Repo,
        k03Authority,
        candidate: {
          indexId: 'q01_real_chart_non_composite_proof_v1',
          dimensionId: 'dim_intrinsic_capacity_non_composite',
          indicatorKey: `${domainKind}_${excludedEntity}`,
          entityRef: entityEv!.subject,
          subjectName: excludedEntity,
          targetProperty: 'capacity',
          dimensionProperty: 'capacity',
          scale: {
            scaleType: 'ratio',
            unit: domainKind === 'shadbala' ? 'bphs_minimum_ratio' : 'bindus_centered_4',
            polarity: 'benefic_supportive',
            orientation: 'higher_is_stronger',
            isCardinalized: false,
          },
          expectedFrame: 'vedic_lahiri',
          expectedTemporalScope: 'natal_invariant',
          allowProvisionalEvidence: true,
          strictNonProvisional: false,
          usagePolicyTier: 'analytical',
          normalizationMethodId: domainKind === 'shadbala' ? 'N01' : 'N02',
          aggregationMethodId: 'A08',
          domainKind,
          evidenceIds: [entityEv!.evidenceId],
        },
      });
      assert(res.audit.overallEligible === false, `QA02 ${excludedEntity}/${domainKind} must be blocked`);
      assert(res.audit.blockingGates.includes('G03'), `QA02 ${excludedEntity}/${domainKind} must fail G03`);
      assert(
        res.audit.resultingMeasurementState === 'not_applicable',
        `QA02 ${excludedEntity}/${domainKind} state must be not_applicable`
      );
      assert(res.audit.empiricalStatus === 'not_validated', 'QA02 empiricalStatus must be not_validated');
    }
  }
  console.log('✓ QA02 (G03 Rahu/Ketu/Ascendant Shadbala & Ashtakavarga Exclusion) passed.');

  // --------------------------------------------------------------------------
  // QA03: G01 Blocked Trust, G02 K03 AC6 & QI02 AC* Multiplier, G04 Temporal Quarantine, QI04 Ordinal Guard
  // --------------------------------------------------------------------------
  const ac6Cear = k03Authority.cearRecords.find((c) => c.authorityClassification === 'AC6');
  const ac6EvidenceId = ac6Cear?.evidenceId ?? sunShadbalaEv[0].evidenceId;
  const ac6EvidenceObj =
    k01Repo.natalEvidence.find((e) => e.evidenceId === ac6EvidenceId) ?? sunShadbalaEv[0];

  const ac6SyntheticAuthority = ac6Cear
    ? k03Authority
    : {
        ...k03Authority,
        cearRecords: [
          ...k03Authority.cearRecords,
          {
            ...k03Authority.cearRecords[0],
            evidenceId: ac6EvidenceObj.evidenceId,
            authorityClassification: 'AC6' as const,
          },
        ],
      };

  const qa03Ac6 = evaluateQ01EligibilityGates({
    k01Repo,
    k03Authority: ac6SyntheticAuthority,
    candidate: {
      indexId: 'q01_real_chart_non_composite_proof_v1',
      dimensionId: 'dim_intrinsic_capacity_non_composite',
      indicatorKey: 'ac6_probe',
      entityRef: ac6EvidenceObj.subject,
      subjectName: ac6EvidenceObj.subject.name,
      targetProperty: 'capacity',
      dimensionProperty: 'capacity',
      scale: {
        scaleType: 'ratio',
        unit: 'ratio',
        polarity: 'benefic_supportive',
        orientation: 'higher_is_stronger',
        isCardinalized: false,
      },
      expectedFrame: ac6EvidenceObj.frame,
      expectedTemporalScope: 'natal_invariant',
      allowProvisionalEvidence: true,
      strictNonProvisional: false,
      usagePolicyTier: 'analytical',
      normalizationMethodId: 'N01',
      aggregationMethodId: 'A08',
      domainKind: 'general',
      evidenceIds: [ac6EvidenceObj.evidenceId],
    },
  });
  assert(qa03Ac6.audit.blockingGates.includes('G02'), 'QA03 AC6 evidence must fail G02');
  assert(
    qa03Ac6.audit.excludedEvidenceIds.includes(ac6EvidenceObj.evidenceId),
    'QA03 AC6 evidence must be placed in excludedEvidenceIds'
  );

  // QI02: AC1..AC6 multiplier blocked
  assertThrowsType(
    () =>
      evaluateQ01EligibilityGates({
        k01Repo,
        k03Authority,
        throwOnInvariantViolation: true,
        candidate: {
          indexId: 'q01_real_chart_non_composite_proof_v1',
          dimensionId: 'dim_intrinsic_capacity_non_composite',
          indicatorKey: 'qi02_ac_multiplier',
          entityRef: sunShadbalaEv[0].subject,
          subjectName: 'Sun',
          targetProperty: 'capacity',
          dimensionProperty: 'capacity',
          scale: {
            scaleType: 'ratio',
            unit: 'bphs_minimum_ratio',
            polarity: 'benefic_supportive',
            orientation: 'higher_is_stronger',
            isCardinalized: false,
          },
          expectedFrame: 'vedic_lahiri',
          expectedTemporalScope: 'natal_invariant',
          allowProvisionalEvidence: true,
          strictNonProvisional: false,
          usagePolicyTier: 'analytical',
          normalizationMethodId: 'N01',
          aggregationMethodId: 'A01',
          weightingPolicyId: 'W02',
          proposedWeightMultiplierRef: 'AC2',
          domainKind: 'shadbala',
          evidenceIds: [sunShadbalaEv[0].evidenceId],
        },
      }),
    Q01AuthorityMultiplierError,
    'QA03 QI02 AC2 multiplier error'
  );

  // G01 blocked upstream trust probe (cloned repo so Chris4 stays untouched)
  const blockedEv: CanonicalEvidenceObject = {
    ...sunShadbalaEv[0],
    evidenceId: 'ev_qa03_blocked_trust_probe',
    verification: {
      ...sunShadbalaEv[0].verification,
      propagatedTrust: 'blocked',
    },
  };
  const blockedRepo = {
    ...k01Repo,
    natalEvidence: [...k01Repo.natalEvidence, blockedEv],
  };
  const qa03BlockedTrust = evaluateQ01EligibilityGates({
    k01Repo: blockedRepo,
    candidate: {
      indexId: 'q01_real_chart_non_composite_proof_v1',
      dimensionId: 'dim_intrinsic_capacity_non_composite',
      indicatorKey: 'blocked_trust_probe',
      entityRef: blockedEv.subject,
      subjectName: 'Sun',
      targetProperty: 'capacity',
      dimensionProperty: 'capacity',
      scale: {
        scaleType: 'ratio',
        unit: 'ratio',
        polarity: 'benefic_supportive',
        orientation: 'higher_is_stronger',
        isCardinalized: false,
      },
      expectedFrame: 'vedic_lahiri',
      expectedTemporalScope: 'natal_invariant',
      allowProvisionalEvidence: true,
      strictNonProvisional: false,
      usagePolicyTier: 'analytical',
      normalizationMethodId: 'N01',
      aggregationMethodId: 'A08',
      domainKind: 'shadbala',
      evidenceIds: [blockedEv.evidenceId],
    },
  });
  assert(qa03BlockedTrust.audit.blockingGates.includes('G01'), 'QA03 blocked trust must fail G01');
  assert(
    qa03BlockedTrust.audit.trustCeiling === 'blocked',
    'QA03 blocked trust must set trustCeiling=blocked'
  );

  // G04 temporal quarantine inside natal_invariant index
  assert(k01Repo.temporalEvidence.length > 0, 'Chris 4 must have temporal evidence for G04 probe');
  const tempEv = k01Repo.temporalEvidence[0];
  const qa03TemporalLeak = evaluateQ01EligibilityGates({
    k01Repo,
    candidate: {
      indexId: 'q01_real_chart_non_composite_proof_v1',
      dimensionId: 'dim_intrinsic_capacity_non_composite',
      indicatorKey: 'temporal_leak_into_natal',
      entityRef: tempEv.subject,
      subjectName: tempEv.subject.name,
      targetProperty: 'activation',
      dimensionProperty: 'activation',
      scale: {
        scaleType: 'binary',
        unit: 'active_flag',
        polarity: 'neutral',
        orientation: 'non_directional',
        isCardinalized: false,
      },
      expectedFrame: tempEv.frame,
      expectedTemporalScope: 'natal_invariant',
      allowProvisionalEvidence: true,
      strictNonProvisional: false,
      usagePolicyTier: 'analytical',
      normalizationMethodId: 'k05_three_valued_qualification',
      aggregationMethodId: 'A08',
      domainKind: 'general',
      evidenceIds: [tempEv.evidenceId],
    },
  });
  assert(
    qa03TemporalLeak.audit.blockingGates.includes('G04'),
    'QA03 temporal evidence inside natal_invariant must fail G04'
  );

  // QI04: Ordinal cardinalization without N04 blocked in G06
  assertThrowsType(
    () =>
      evaluateQ01EligibilityGates({
        k01Repo,
        throwOnInvariantViolation: true,
        candidate: {
          indexId: 'q01_real_chart_non_composite_proof_v1',
          dimensionId: 'dim_positional_integrity_ordinal',
          indicatorKey: 'qi04_ordinal_in_a01',
          entityRef: sunShadbalaEv[0].subject,
          subjectName: 'Sun',
          targetProperty: 'integrity',
          dimensionProperty: 'integrity',
          scale: {
            scaleType: 'ordinal',
            unit: 'vedic_dignity_rank',
            polarity: 'neutral',
            orientation: 'non_directional',
            isCardinalized: false,
          },
          expectedFrame: 'vedic_lahiri',
          expectedTemporalScope: 'natal_invariant',
          allowProvisionalEvidence: true,
          strictNonProvisional: false,
          usagePolicyTier: 'analytical',
          normalizationMethodId: 'N01',
          aggregationMethodId: 'A01',
          weightingPolicyId: 'W01',
          domainKind: 'dignity',
          evidenceIds: [sunShadbalaEv[0].evidenceId],
        },
      }),
    Q01ScaleCompatibilityError,
    'QA03 QI04 ordinal guard'
  );
  console.log('✓ QA03 (G01/G02/G04, QI02 AC* Guard, & QI04 Ordinal Guard) passed.');

  // --------------------------------------------------------------------------
  // QA04: 5-Class Evidence Independence & Overlap Deduplication on Real Chris 4
  // --------------------------------------------------------------------------
  const jupiterShadbalaAll = awK01Repo.natalEvidence.filter(
    (e) =>
      e.subject.id === 'Jupiter' &&
      (e.observation.code === 'CANONICAL_SHADBALA_STRENGTH' ||
        e.observation.code === 'SHADBALA_MAJOR_SIX_BALA' ||
        e.observation.code === 'CANONICAL_SHADBALA_FAMILY' ||
        e.observation.code === 'SHADBALA_SUBCOMPONENT_BUCKET')
  );
  assert(
    jupiterShadbalaAll.length >= 2,
    `Expected >=2 Jupiter Shadbala aggregate+subcomponent evidence on AstroWay Chris 4, got ${jupiterShadbalaAll.length}`
  );
  const bavSun = awK01Repo.natalEvidence.find(
    (e) => e.subject.id === 'Sun' && e.observation.code === 'ASHTAKAVARGA_BHINNA_BAV'
  );
  const prastaraSun = awK01Repo.natalEvidence.find(
    (e) => e.subject.id === 'Sun' && e.observation.code === 'ASHTAKAVARGA_PRASTARA'
  );
  assert(Boolean(bavSun && prastaraSun), 'AstroWay Chris 4 must have Sun BAV and Sun Prastara evidence');

  const d9Mars = awK01Repo.natalEvidence.find(
    (e) => e.subject.id === 'Mars' && e.frame === 'vedic_lahiri'
  );
  assert(Boolean(d9Mars), 'AstroWay Chris 4 must have Mars vedic_lahiri evidence');

  const indEvidenceIds = [
    ...jupiterShadbalaAll.map((e) => e.evidenceId),
    bavSun!.evidenceId,
    prastaraSun!.evidenceId,
    d9Mars!.evidenceId,
  ];
  const indAudit = evaluateQ01EvidenceIndependence({
    k01Repo: awK01Repo,
    evidenceIds: indEvidenceIds,
    entityId: 'Jupiter',
    indexId: 'q01_real_chart_non_composite_proof_v1',
    dimensionId: 'dim_intrinsic_capacity_non_composite',
  });
  assert(
    indAudit.countsByClass.partial_mathematical_overlap >= 2,
    `QA04 expected partial_mathematical_overlap across Shadbala + Ashtakavarga, got ${indAudit.countsByClass.partial_mathematical_overlap}`
  );
  assert(
    indAudit.countsByClass.independent >= 1,
    `QA04 expected independent pairs (e.g. Mars vs Sun/Jupiter), got ${indAudit.countsByClass.independent}`
  );
  assert(
    indAudit.doubleCountingBlockedCount >= 2,
    `QA04 expected >=2 overlapping siblings excluded, got ${indAudit.doubleCountingBlockedCount}`
  );
  assert(
    indAudit.overlapGroups.some((g) => g.category === 'shadbala_aggregate_vs_subcomponents'),
    'QA04 must classify Shadbala overlap group'
  );
  assert(
    indAudit.overlapGroups.some((g) => g.category === 'ashtakavarga_prastara_vs_bav'),
    'QA04 must classify Ashtakavarga BAV vs Prastara overlap group'
  );
  assert(
    indAudit.acceptedEvidenceIds.includes(bavSun!.evidenceId) &&
      indAudit.excludedDoubleCountIds.includes(prastaraSun!.evidenceId),
    'QA04 must retain BAV as primary and exclude Prastara from double-counting'
  );
  assert(indAudit.empiricalStatus === 'not_validated', 'QA04 empiricalStatus must be not_validated');

  // Also check FreeAstroAPI Chris 4 repo (canonical Shadbala + distinct D1 vs D9 lens)
  const d1d9Rel = k01Repo.lineageGraph.overlapRelations.find(
    (r) => r.overlapType === 'distinct_analytical_significance'
  ) ?? awK01Repo.lineageGraph.overlapRelations.find(
    (r) => r.overlapType === 'distinct_analytical_significance'
  );
  if (d1d9Rel) {
    const lensRepo = k01Repo.lineageGraph.overlapRelations.includes(d1d9Rel) ? k01Repo : awK01Repo;
    const lensAudit = evaluateQ01EvidenceIndependence({
      k01Repo: lensRepo,
      evidenceIds: [d1d9Rel.evidenceIdA, d1d9Rel.evidenceIdB],
      entityId: 'chart_lens_probe',
      indexId: 'q01_real_chart_non_composite_proof_v1',
      dimensionId: 'dim_lens_check',
    });
    assert(
      lensAudit.countsByClass.distinct_analytical_significance === 1 &&
        lensAudit.acceptedEvidenceIds.length === 2,
      'QA04 distinct_analytical_significance pair must preserve both evidence IDs'
    );
  }
  console.log(
    `✓ QA04 (5-Class Independence & Overlap Deduplication on Chris 4: blocked=${indAudit.doubleCountingBlockedCount}, overlapGroups=${indAudit.overlapGroups.length}) passed.`
  );

  // --------------------------------------------------------------------------
  // QA06: K05 PML Transition Adapter (I05 vs I06 Separation & Zero Double-Apply)
  // --------------------------------------------------------------------------
  const chris4Transitions = adaptK05TransitionsForQ01({ k05Interaction });
  assert(
    chris4Transitions.every((t) => t.empiricalStatus === 'not_validated'),
    'QA06 Chris 4 transition records must have empiricalStatus=not_validated'
  );

  // Explicit I05 vs I06 + duplicate candidate guard probe using real K05 baseline entry shape
  assert(k05Interaction.pml.entries.length >= 1, 'Chris 4 K05 PML must have entries');
  const sampleEntry = k05Interaction.pml.entries[0];
  const syntheticK05Probe: AnalyticalKernelK05InteractionResult = {
    ...k05Interaction,
    pml: {
      ...k05Interaction.pml,
      entries: [
        {
          ...sampleEntry,
          modificationId: 'mod_qa06_i05',
          targetEntity: { type: 'planet', id: 'Mars', name: 'Mars' },
          targetProperty: 'positional_integrity',
          mechanism: 'I05',
          executionOrder: 1,
          ruleRef: { registry: 'R03', ruleId: 'RM05_CANCELLATION_TEST', version: '1.0' },
          residualState: {
            ...sampleEntry.residualState,
            residualStatus: 'mitigated_partial',
            residualConstraints: ['mars_lagna_dosha_residual_discipline'],
          },
          independentSupportOrCompensation: [],
        },
        {
          ...sampleEntry,
          modificationId: 'mod_qa06_i06',
          targetEntity: { type: 'planet', id: 'Venus', name: 'Venus' },
          targetProperty: 'planetary_capacity',
          mechanism: 'I06',
          executionOrder: 2,
          ruleRef: { registry: 'R03', ruleId: 'RM06_COMPENSATION_TEST', version: '1.0' },
          residualState: {
            ...sampleEntry.residualState,
            residualStatus: 'retained',
            residualConstraints: ['venus_kendra_compensation_active'],
          },
          independentSupportOrCompensation: ['jupiter_drishti_support'],
        },
      ],
    },
  };

  const probeTransitions = adaptK05TransitionsForQ01({
    k05Interaction: syntheticK05Probe,
    externalModifierCandidates: [
      {
        modificationId: 'mod_qa06_i05',
        targetEntityId: 'Mars',
        targetProperty: 'positional_integrity',
        ruleId: 'RM05_CANCELLATION_TEST',
        executionOrder: 1,
      },
    ],
  });
  const marsRec = probeTransitions.find((r) => r.entityId === 'Mars');
  const venusRec = probeTransitions.find((r) => r.entityId === 'Venus');
  assert(Boolean(marsRec && venusRec), 'QA06 probe must produce separate Mars(I05) and Venus(I06) transition records');
  assert(
    marsRec!.isI05Cancellation === true &&
      marsRec!.isI06Compensation === false &&
      marsRec!.separationFlag === 'I05_cancellation',
    'QA06 I05 record must preserve separationFlag=I05_cancellation'
  );
  assert(
    venusRec!.isI06Compensation === true &&
      venusRec!.isI05Cancellation === false &&
      venusRec!.separationFlag === 'I06_independent_compensation' &&
      venusRec!.independentCompensation.includes('jupiter_drishti_support'),
    'QA06 I06 record must preserve separationFlag=I06_independent_compensation'
  );
  assert(
    marsRec!.doubleApplicationPreventedCount === 1 &&
      marsRec!.appliedModifiers[0].reapplicationBlocked === true &&
      marsRec!.alreadyAppliedK05OrderKeys.length === 1,
    'QA06 must detect & block duplicate re-application of already-resolved K05 order key'
  );
  assert(
    marsRec!.residualConstraints.includes('mars_lagna_dosha_residual_discipline'),
    'QA06 must preserve residualConstraints'
  );
  console.log(
    `✓ QA06 (K05 Transition Adapter on Chris 4 [${chris4Transitions.length} records] + I05/I06/idempotency probe) passed.`
  );

  // --------------------------------------------------------------------------
  // QA08: R08 5-Tier Usage Policy Governance
  // --------------------------------------------------------------------------
  for (const allowedTier of ['experimental', 'diagnostic', 'analytical'] as const) {
    const check = evaluateR08UsagePolicyEligibility('Q01_FRAMEWORK', allowedTier);
    assert(check.eligible === true, `QA08 tier ${allowedTier} should be permitted`);
    assertR08UsagePolicyEligible('A01', allowedTier);
  }
  for (const blockedTier of ['consumer', 'empirically_supported'] as const) {
    const check = checkQ01UsagePolicy('Q01_FRAMEWORK', blockedTier);
    assert(check.eligible === false, `QA08 tier ${blockedTier} must be blocked when not_validated`);
    assertThrowsType(
      () => assertR08UsagePolicyEligible('Q01_FRAMEWORK', blockedTier),
      Q01UsagePolicyBlockedError,
      `QA08 assertR08UsagePolicyEligible(${blockedTier})`
    );
    assertThrowsType(
      () =>
        validateQ01IndexDefinition({
          ...Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD,
          indexId: `qa08_${blockedTier}_blocked`,
          usagePolicyTier: blockedTier,
        }),
      Q01UsagePolicyBlockedError,
      `QA08 validateQ01IndexDefinition(${blockedTier})`
    );
    const gateBlocked = evaluateQ01EligibilityGates({
      k01Repo,
      candidate: {
        indexId: 'q01_real_chart_non_composite_proof_v1',
        dimensionId: 'dim_intrinsic_capacity_non_composite',
        indicatorKey: 'qa08_tier_gate',
        entityRef: sunShadbalaEv[0].subject,
        subjectName: 'Sun',
        targetProperty: 'capacity',
        dimensionProperty: 'capacity',
        scale: {
          scaleType: 'ratio',
          unit: 'bphs_minimum_ratio',
          polarity: 'benefic_supportive',
          orientation: 'higher_is_stronger',
          isCardinalized: false,
        },
        expectedFrame: 'vedic_lahiri',
        expectedTemporalScope: 'natal_invariant',
        allowProvisionalEvidence: true,
        strictNonProvisional: false,
        usagePolicyTier: blockedTier,
        normalizationMethodId: 'N01',
        aggregationMethodId: 'A08',
        domainKind: 'shadbala',
        evidenceIds: [sunShadbalaEv[0].evidenceId],
      },
    });
    assert(
      gateBlocked.audit.overallEligible === false &&
        gateBlocked.audit.blockingGates.includes('G09'),
      `QA08 G09 must block ${blockedTier}`
    );
  }

  // Verify 6-class consumer disclosure policy: Classes 1–3 allowed ONLY with disclosure; Class 4/5/6 still blocked on consumer
  const consumerWithDisclosure = checkQ01UsagePolicy(
    Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId,
    'consumer',
    { consumerDisclosureVerified: true }
  );
  assert(
    consumerWithDisclosure.eligible === true,
    'QA08 Class 2 established_classical_calculation must permit consumer when consumerDisclosureVerified=true'
  );
  assert(
    !checkQ01UsagePolicy(Q01_REAL_CHART_NON_COMPOSITE_PROOF_IMD.indexId, 'empirically_supported', {
      consumerDisclosureVerified: true,
    }).eligible,
    'QA08 empirically_supported must stay blocked even when consumerDisclosureVerified=true'
  );
  assert(
    !checkQ01UsagePolicy('W05', 'consumer', { consumerDisclosureVerified: true }).eligible &&
      !checkQ01UsagePolicy('W04', 'consumer', { consumerDisclosureVerified: true }).eligible,
    'QA08 Class 4/5 models must block consumer even when consumerDisclosureVerified=true'
  );
  console.log('✓ QA08 (R08 5-Tier & 6-Class Release Eligibility Enforcement) passed.');

  // --------------------------------------------------------------------------
  // QA22: Unregistered Math Model / Rule / Forbidden Weighting Pattern Rejection
  // --------------------------------------------------------------------------
  assertThrowsType(
    () => assertQ01NormalizationMethodRegistered('N99'),
    UnregisteredMathModelError,
    'QA22 N99'
  );
  assertThrowsType(
    () => assertQ01AggregationMethodRegistered('A99'),
    UnregisteredMathModelError,
    'QA22 A99'
  );
  assertThrowsType(
    () => assertQ01WeightingPolicyRegistered('W99'),
    UnregisteredMathModelError,
    'QA22 W99'
  );
  assertThrowsType(
    () => assertQ01WeightingPolicyRegistered('arbitrary_weight'),
    UnregisteredMathModelError,
    'QA22 arbitrary_weight'
  );
  assertThrowsType(
    () => assertQ01WeightingPolicyRegistered('AC1'),
    Q01AuthorityMultiplierError,
    'QA22 AC1 weighting policy'
  );
  assertThrowsType(
    () => assertQ01MethodOrRuleRegistered('UNREGISTERED_PROPRIETARY_RULE_X'),
    UnregisteredMathModelError,
    'QA22 unregistered rule'
  );
  assertThrowsType(
    () =>
      assertQ01GateInputsRegistered({
        normalizationMethodId: 'N01',
        aggregationMethodId: 'A99',
      }),
    UnregisteredMathModelError,
    'QA22 assertQ01GateInputsRegistered(A99)'
  );
  const g10Blocked = evaluateQ01EligibilityGates({
    k01Repo,
    throwOnUnregistered: false,
    candidate: {
      indexId: 'q01_real_chart_non_composite_proof_v1',
      dimensionId: 'dim_intrinsic_capacity_non_composite',
      indicatorKey: 'qa22_unregistered_gate',
      entityRef: sunShadbalaEv[0].subject,
      subjectName: 'Sun',
      targetProperty: 'capacity',
      dimensionProperty: 'capacity',
      scale: {
        scaleType: 'ratio',
        unit: 'bphs_minimum_ratio',
        polarity: 'benefic_supportive',
        orientation: 'higher_is_stronger',
        isCardinalized: false,
      },
      expectedFrame: 'vedic_lahiri',
      expectedTemporalScope: 'natal_invariant',
      allowProvisionalEvidence: true,
      strictNonProvisional: false,
      usagePolicyTier: 'analytical',
      normalizationMethodId: 'N99',
      aggregationMethodId: 'A08',
      domainKind: 'shadbala',
      evidenceIds: [sunShadbalaEv[0].evidenceId],
    },
  });
  assert(
    g10Blocked.audit.overallEligible === false && g10Blocked.audit.blockingGates.includes('G10'),
    'QA22 G10 must fail when unregistered method ID is passed with throwOnUnregistered=false'
  );
  console.log('✓ QA22 (Unregistered Math Model / Rule Rejection & G10 Fail-Closed) passed.');

  console.log('=== ALL Q01 PHASE 1 VERIFICATION CHECKS PASSED (QA01, QA02, QA03, QA04, QA06, QA08, QA22) ===');
}

run().catch((err) => {
  console.error('Q01 Phase 1 Verification Failed:', err);
  process.exit(1);
});
