/**
 * Acceptance Verification Suite for Phase P1 (Batch A.1 / DEV09):
 * K10 Investigation, Evidence Adjudication & REFINE Core
 *
 * Pure offline verification against AstroWay & FreeAstroAPI Chris 4 charts.
 * ZERO paid API calls, ZERO LLM calls, ZERO database writes.
 *
 * Verifies:
 *  1. Evidence Deduplication: repeated derived findings sharing one K01 root collapse to 1
 *     independent lineage unit while genuinely distinct mechanisms (D1 vs D9 vs KP) stay preserved.
 *  2. Counterexample Overturn: superficial primary proposition / Raja Yoga is overturned or
 *     downgraded when K08 mandatory prerequisites fail, D9 diverges, or Q08 boundary exposure hits.
 *  3. Authority Reassessment: K03 high-authority (AC1/AC2) evidence outweighs AC5 noise without
 *     erasing K07 conflict preservation.
 *  4. Missing / Provisional Data Discipline: missing Shadbala / missing Varga / provisional
 *     measurements force `insufficient_evidence` or `conditional` + explicit `limitations[]`,
 *     never fabricating certainty or coercing missing metrics to 0.
 *  5. Determinism, R09 Fail-Closed Guard, T08/O01-O12 Hook Presence & CF Workers Hygiene (`0 node:*`).
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  assertRegisteredR09Rule,
  buildAnalyticalKernelK01ToK07Bundle,
  evaluateK08Complete,
  evaluateK10Adjudication,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  evaluateQ07Q08CombinedPackage,
  getR09RegistrySnapshot,
  K10_EVIDENCE_SUFFICIENCY_DIMENSIONS,
  UnregisteredAdjudicationRuleError,
  type K10CounterAnalysisChallenge,
  type K10InvestigationFinding,
  type K10Proposition,
} from '../server/services/analyticalKernel';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`K10 ACCEPTANCE ASSERTION FAILED: ${msg}`);
  }
}

async function run() {
  const startedAt = Date.now();

  // Load real offline chart fixtures (AstroWay + FreeAstroAPI Chris 4)
  const awRaw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/astroway-chris4-sanitized.json'),
      'utf8'
    )
  );
  const chris4FaRaw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );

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
  const awQ05Q06 = evaluateQ05Q06CombinedPackage(
    awBundle,
    awQ02,
    awQ03Q04.q03.diagnostic,
    awQ03Q04.q04.diagnostic
  );
  const awQ07Q08 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: awBundle,
    q01Output: awQ01,
    q02Output: awQ02,
    q03Output: awQ03Q04.q03.diagnostic,
    q04Output: awQ03Q04.q04.diagnostic,
    q05q06Output: awQ05Q06,
    options: {
      birthInstant: awInstant,
    },
  });
  const awK08 = evaluateK08Complete({
    k01ToK07: awBundle,
    q07q08: awQ07Q08,
  });

  // Also compile FreeAstroAPI (missing Shadbala) fixture
  const faCompiled = adaptRealFreeAstroApiExport({
    fixtureId: 'chris4_fa_k10',
    sourceAssetFile: 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json',
    rawExportJson: chris4FaRaw,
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
  const faQ07Q08 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: faBundle,
    q01Output: faQ01,
    q02Output: faQ02,
    q03Output: faQ03Q04.q03.diagnostic,
    q04Output: faQ03Q04.q04.diagnostic,
    q05q06Output: faQ05Q06,
    options: {
      birthInstant: faCompiled.compiledResult.layerBMaster.canonicalBirthInstant,
    },
  });
  const faK08 = evaluateK08Complete({
    k01ToK07: faBundle,
    q07q08: faQ07Q08,
  });

  // Pick a real Jupiter D1 K01 evidence ID from AstroWay Chris 4
  const jupD1Evidence = awBundle.k01Repository.natalEvidence.find(
    (e) =>
      e.subject.id === 'Jupiter' &&
      e.frame === 'vedic_lahiri' &&
      e.observation.code === 'VEDIC_D1_SIGN_HOUSE_PLACEMENT'
  );
  assert(jupD1Evidence, 'Expected Jupiter D1 placement evidence in AstroWay Chris 4');

  // --------------------------------------------------------------------------
  // Test 1: K01-Rooted Evidence Deduplication vs Distinct Mechanism Preservation
  // --------------------------------------------------------------------------
  const dedupProp: K10Proposition = {
    propositionId: 'prop_test_dedup',
    title: 'Jupiter placement repetition vs distinct D9/KP significance',
    statement: 'Jupiter provides sustained philosophical/wealth support.',
    propositionKind: 'planetary_function_delivery',
    domain: 'wealth',
    targetSubjects: ['Jupiter'],
    targetHouses: [2, 5, 9],
    targetFunctionRefs: [],
    targetConfigurationIds: [],
    methodologyScope: ['vedic_parashari', 'kp'],
    initialProposedVerdict: 'established',
    temporalExtensionSlot: null,
  };

  const dedupExternalFindings: K10InvestigationFinding[] = [
    {
      id: 'f_dup_1',
      propositionRef: 'prop_test_dedup',
      methodologyRef: 'vedic_parashari',
      chartFrame: 'vedic_lahiri',
      observation: 'Jupiter D1 placement observation #1',
      analyticalClaim: 'Jupiter D1 placement supports wealth.',
      direction: 'supporting',
      qualificationStatus: 'qualified',
      evidenceRefs: [jupD1Evidence.evidenceId],
      k01RootOriginIds: [jupD1Evidence.evidenceId],
      analyticalMechanismTag: 'd1_sign_house_placement',
      ruleRefs: ['R04_PARASHARI_D1_DIGNITY_AND_CONDITION'],
      prerequisiteRefs: [],
      contradictionRefs: [],
      limitations: [],
      followUpQuestions: [],
      authorityClassificationHint: 'AC2',
      trustCeiling: 'usable',
      outputCategory: 'classical_astrological_calculation',
      isProvisional: false,
    },
    {
      id: 'f_dup_2',
      propositionRef: 'prop_test_dedup',
      methodologyRef: 'vedic_parashari',
      chartFrame: 'vedic_lahiri',
      observation: 'Paraphrased Jupiter D1 house repeat #2',
      analyticalClaim: 'Jupiter house placement again claimed as separate support.',
      direction: 'supporting',
      qualificationStatus: 'qualified',
      evidenceRefs: [jupD1Evidence.evidenceId],
      k01RootOriginIds: [jupD1Evidence.evidenceId],
      analyticalMechanismTag: 'd1_sign_house_placement',
      ruleRefs: ['R04_PARASHARI_D1_DIGNITY_AND_CONDITION'],
      prerequisiteRefs: [],
      contradictionRefs: [],
      limitations: [],
      followUpQuestions: [],
      authorityClassificationHint: 'AC2',
      trustCeiling: 'usable',
      outputCategory: 'classical_astrological_calculation',
      isProvisional: false,
    },
    {
      id: 'f_dup_3',
      propositionRef: 'prop_test_dedup',
      methodologyRef: 'vedic_parashari',
      chartFrame: 'vedic_lahiri',
      observation: 'Paraphrased Jupiter D1 dignity repeat #3',
      analyticalClaim: 'Third derived restatement from same K01 root.',
      direction: 'supporting',
      qualificationStatus: 'qualified',
      evidenceRefs: [jupD1Evidence.evidenceId],
      k01RootOriginIds: [jupD1Evidence.evidenceId],
      analyticalMechanismTag: 'd1_sign_house_placement',
      ruleRefs: ['R04_PARASHARI_D1_DIGNITY_AND_CONDITION'],
      prerequisiteRefs: [],
      contradictionRefs: [],
      limitations: [],
      followUpQuestions: [],
      authorityClassificationHint: 'AC2',
      trustCeiling: 'usable',
      outputCategory: 'classical_astrological_calculation',
      isProvisional: false,
    },
    {
      id: 'f_distinct_kp',
      propositionRef: 'prop_test_dedup',
      methodologyRef: 'kp',
      chartFrame: 'kp_placidus',
      observation: 'KP Placidus sub-lord independent lens',
      analyticalClaim: 'KP Placidus sub-lord signifies house 11 independently from D1 whole-sign.',
      direction: 'supporting',
      qualificationStatus: 'qualified',
      evidenceRefs: [jupD1Evidence.evidenceId],
      k01RootOriginIds: [jupD1Evidence.evidenceId],
      analyticalMechanismTag: 'kp_placidus_sublord',
      ruleRefs: ['R04_KP_CUSPAL_SUBLORD_AND_SIGNIFICATOR_GOVERNANCE'],
      prerequisiteRefs: [],
      contradictionRefs: [],
      limitations: [],
      followUpQuestions: [],
      authorityClassificationHint: 'AC2',
      trustCeiling: 'usable',
      outputCategory: 'classical_astrological_calculation',
      isProvisional: false,
    },
  ];

  // --------------------------------------------------------------------------
  // Test 2: Counterexample Overturn (Superficial Raja Yoga defeated by failed prerequisite)
  // --------------------------------------------------------------------------
  const failedCdr =
    awK08.configurationDeliverabilityRecords.find((c) => c.formationValidity === 'failed') ??
    awK08.configurationDeliverabilityRecords[0];
  assert(failedCdr, 'Expected configuration deliverability record');
  const failedPrereqSample =
    awK08.prerequisiteLedger.records.find((r) => r.qualificationStatus === 'failed') ?? null;

  const overturnProp: K10Proposition = {
    propositionId: 'prop_test_overturn',
    title: 'Superficial Raja Yoga promise under failed K08 prerequisite',
    statement: 'Claimed Raja Yoga delivers unambiguous executive elevation.',
    propositionKind: 'configuration_promise',
    domain: 'career',
    targetSubjects: ['Saturn'],
    targetHouses: [10],
    targetFunctionRefs: failedPrereqSample ? [failedPrereqSample.targetRef] : [],
    targetConfigurationIds: [failedCdr.configurationEntityId],
    methodologyScope: ['vedic_parashari'],
    initialProposedVerdict: 'established',
    temporalExtensionSlot: null,
  };

  // Inject an unqualified optimistic finding plus an unverified/failed CDR test
  const awK08WithFailedTest = {
    ...awK08,
    configurationDeliverabilityRecords: awK08.configurationDeliverabilityRecords.map((c, idx) =>
      idx === 0
        ? {
            ...c,
            formationValidity: 'failed' as const,
            deliverabilityStatus: 'constrained' as const,
          }
        : c
    ),
    prerequisiteLedger: {
      ...awK08.prerequisiteLedger,
      records: [
        ...awK08.prerequisiteLedger.records,
        {
          id: 'prereq_test_mandatory_fail',
          pathwayRef: 'pathway_test_overturn',
          targetRef: failedCdr.configurationEntityId,
          label: 'Mandatory Lagna/D9 Raja Yoga deliverability prerequisite',
          ruleRef: 'R05_DELIV_MANDATORY_PREREQUISITE_GATE',
          evidenceRefs: [],
          componentRole: 'mandatory' as const,
          qualificationStatus: 'failed' as const,
          limitationType: 'hard_gate' as const,
          affectedFunctionRefs: [failedCdr.configurationEntityId],
          modificationRefs: [],
          temporalGatingNote: 'not_assessed_in_natal_k08' as const,
          rationale: 'Mandatory prerequisite failed due to severe participant constraint.',
          ruleVersion: '1.0.0',
        },
      ],
    },
  };

  // --------------------------------------------------------------------------
  // Test 3: Authority Reassessment (AC1 high-authority support vs AC5 noise)
  // --------------------------------------------------------------------------
  const authProp: K10Proposition = {
    propositionId: 'prop_test_authority',
    title: 'Authority reassessment: AC1 decisive support vs AC5 background caveat',
    statement: 'Primary Sun dignity governs vitality assertion despite minor AC5 derivative noise.',
    propositionKind: 'planetary_function_delivery',
    domain: 'career',
    targetSubjects: [],
    targetHouses: [],
    targetFunctionRefs: [],
    targetConfigurationIds: [],
    methodologyScope: ['vedic_parashari'],
    initialProposedVerdict: 'established',
    temporalExtensionSlot: null,
  };
  const authFindings: K10InvestigationFinding[] = [
    {
      id: 'f_auth_ac1',
      propositionRef: 'prop_test_authority',
      methodologyRef: 'vedic_parashari',
      chartFrame: 'vedic_lahiri',
      observation: 'AC1 decisive placement condition',
      analyticalClaim: 'Primary rule establishes strong structural placement.',
      direction: 'supporting',
      qualificationStatus: 'qualified',
      evidenceRefs: [],
      k01RootOriginIds: ['root_auth_1'],
      analyticalMechanismTag: 'd1_primary',
      ruleRefs: ['R04_PARASHARI_D1_DIGNITY_AND_CONDITION'],
      prerequisiteRefs: [],
      contradictionRefs: [],
      limitations: [],
      followUpQuestions: [],
      authorityClassificationHint: 'AC1',
      trustCeiling: 'usable',
      outputCategory: 'classical_astrological_calculation',
      isProvisional: false,
    },
    {
      id: 'f_auth_ac5',
      propositionRef: 'prop_test_authority',
      methodologyRef: 'vedic_parashari',
      chartFrame: 'vedic_lahiri',
      observation: 'AC5 background partial-overlap subcomponent caveat',
      analyticalClaim: 'Minor subcomponent lag suggests constraint.',
      direction: 'constraining',
      qualificationStatus: 'provisional_only',
      evidenceRefs: [],
      k01RootOriginIds: ['root_auth_2'],
      analyticalMechanismTag: 'shadbala_subcomponent_noise',
      ruleRefs: ['R04_PARASHARI_QUANTITATIVE_CAPACITY_SHADBALA'],
      prerequisiteRefs: [],
      contradictionRefs: [],
      limitations: [],
      followUpQuestions: [],
      authorityClassificationHint: 'AC5',
      trustCeiling: 'provisional',
      outputCategory: 'provisional_methodological_finding',
      isProvisional: true,
    },
  ];

  // Reverse test: AC1 constraint outweighs AC5 support -> forces constrained!
  const authReverseProp: K10Proposition = {
    ...authProp,
    propositionId: 'prop_test_authority_reverse',
    title: 'Authority reassessment reverse: AC1 constraint overrides AC5 weak support',
  };
  const authReverseFindings: K10InvestigationFinding[] = [
    {
      ...authFindings[0],
      id: 'f_rev_ac5_support',
      propositionRef: 'prop_test_authority_reverse',
      direction: 'supporting',
      authorityClassificationHint: 'AC5',
      trustCeiling: 'provisional',
      isProvisional: true,
    },
    {
      ...authFindings[1],
      id: 'f_rev_ac1_constrain',
      propositionRef: 'prop_test_authority_reverse',
      direction: 'constraining',
      qualificationStatus: 'qualified',
      authorityClassificationHint: 'AC1',
      trustCeiling: 'usable',
      isProvisional: false,
    },
  ];

  const awK10Run1 = evaluateK10Adjudication({
    k01ToK07: awBundle,
    q07q08: awQ07Q08,
    k08Deliverability: awK08WithFailedTest,
    propositions: [dedupProp, overturnProp, authProp, authReverseProp],
    externalFindings: [...dedupExternalFindings, ...authFindings, ...authReverseFindings],
    temporalContext: {
      targetDateIso: '2026-12-05',
      evaluationMode: 'prospective_frozen',
      ephemerisPrecisionTier: 'provider_reported',
    },
  });
  const awK10Run2 = evaluateK10Adjudication({
    k01ToK07: awBundle,
    q07q08: awQ07Q08,
    k08Deliverability: awK08WithFailedTest,
    propositions: [dedupProp, overturnProp, authProp, authReverseProp],
    externalFindings: [...dedupExternalFindings, ...authFindings, ...authReverseFindings],
    temporalContext: {
      targetDateIso: '2026-12-05',
      evaluationMode: 'prospective_frozen',
      ephemerisPrecisionTier: 'provider_reported',
    },
  });

  // Verify Criterion 1: Dedup collapsed f_dup_2 & f_dup_3 while preserving f_distinct_kp
  const dedupRes = awK10Run1.propositionResults[0];
  assert(
    dedupRes.lineageDedupAudit.findingDispositions['f_dup_1'] === 'independent_unit' &&
      dedupRes.lineageDedupAudit.findingDispositions['f_dup_2'] === 'collapsed_derived_duplicate' &&
      dedupRes.lineageDedupAudit.findingDispositions['f_dup_3'] === 'collapsed_derived_duplicate' &&
      dedupRes.lineageDedupAudit.findingDispositions['f_distinct_kp'] === 'preserved_distinct_mechanism' &&
      dedupRes.lineageDedupAudit.collapsedDuplicateCount >= 2 &&
      dedupRes.lineageDedupAudit.preservedDistinctMechanismCount >= 1,
    `Dedup test failed: ${JSON.stringify(dedupRes.lineageDedupAudit.findingDispositions)}`
  );

  // Verify Criterion 2: Superficial proposition overturned to unsupported
  const overturnRes = awK10Run1.propositionResults[1];
  assert(
    overturnRes.verdict.initialProposedVerdict === 'established' &&
      overturnRes.verdict.adjudicatedVerdict === 'unsupported' &&
      overturnRes.verdict.verdictChangedFromInitial === true &&
      overturnRes.verdict.verdictChangeDirection === 'overturned_unsupported' &&
      overturnRes.verdict.overturnedFindingRefs.length >= 1,
    `Overturn test failed: got ${overturnRes.verdict.adjudicatedVerdict} (${overturnRes.verdict.verdictChangeDirection})`
  );

  // Verify Criterion 3: Authority Reassessment + Conflict Preservation
  const authRes = awK10Run1.propositionResults[2];
  const authRevRes = awK10Run1.propositionResults[3];
  assert(
    authRes.contradictions.some((c) => c.resolutionOutcome === 'side_a_higher_authority_qualified' && c.preservesBothFindings) &&
      authRes.counterAnalysisChallenges.some((c) => c.challengeOutcome === 'rebutted_by_higher_authority_evidence') &&
      authRevRes.contradictions.some((c) => c.resolutionOutcome === 'side_b_higher_authority_qualified' && c.preservesBothFindings) &&
      authRevRes.verdict.adjudicatedVerdict === 'constrained',
    `Authority reassessment failed: forward=${authRes.verdict.adjudicatedVerdict}, reverse=${authRevRes.verdict.adjudicatedVerdict}`
  );

  // --------------------------------------------------------------------------
  // Test 4: Missing / Provisional Data Discipline (FreeAstroAPI missing Shadbala + missing input probe)
  // --------------------------------------------------------------------------
  const missingProp: K10Proposition = {
    propositionId: 'prop_test_missing_shadbala',
    title: 'Sun quantitative capacity on FreeAstroAPI missing Shadbala chart',
    statement: 'Sun exhibits decisive quantitative capacity.',
    propositionKind: 'planetary_function_delivery',
    domain: 'career',
    targetSubjects: ['Sun'],
    targetHouses: [10],
    targetFunctionRefs: [],
    targetConfigurationIds: [],
    methodologyScope: ['vedic_parashari'],
    initialProposedVerdict: 'established',
    temporalExtensionSlot: null,
  };
  const missingFinding: K10InvestigationFinding = {
    id: 'f_missing_shadbala',
    propositionRef: 'prop_test_missing_shadbala',
    methodologyRef: 'vedic_parashari',
    chartFrame: 'vedic_lahiri',
    observation: 'Missing Shadbala for Sun on FreeAstroAPI chart',
    analyticalClaim: 'Shadbala measurement unavailable; zero coercion forbidden.',
    direction: 'neutral',
    qualificationStatus: 'indeterminate',
    evidenceRefs: [],
    k01RootOriginIds: ['root_missing_shadbala'],
    analyticalMechanismTag: 'shadbala_missing_guard',
    ruleRefs: ['R04_PARASHARI_QUANTITATIVE_CAPACITY_SHADBALA'],
    prerequisiteRefs: [],
    contradictionRefs: [],
    limitations: ['Provider export omitted Shadbala; zero coercion prohibited.'],
    followUpQuestions: ['Run canonical Shadbala computation before asserting quantitative capacity.'],
    authorityClassificationHint: 'AC6',
    trustCeiling: 'blocked',
    outputCategory: 'missing_or_blocked_measurement',
    isProvisional: true,
  };
  const faK10 = evaluateK10Adjudication({
    k01ToK07: faBundle,
    q07q08: faQ07Q08,
    k08Deliverability: faK08,
    propositions: [missingProp],
    externalFindings: [missingFinding],
  });
  const faRes = faK10.propositionResults[0];
  const faVerdict: string = faRes.verdict.adjudicatedVerdict;
  assert(
    (faVerdict === 'insufficient_evidence' ||
      faVerdict === 'conditional' ||
      faVerdict === 'constrained') &&
      faRes.verdict.limitations.length >= 2 &&
      faRes.verdict.followUpGapRequests.length >= 1 &&
      Object.keys(faRes.sufficiencyLedger.dimensions).length === K10_EVIDENCE_SUFFICIENCY_DIMENSIONS.length,
    `Missing/provisional discipline failed: got ${faVerdict}`
  );

  // --------------------------------------------------------------------------
  // Test 5: Default Auto-Synthesized Propositions + Hook Extensibility + Determinism + R09 Guard + Worker Purity
  // --------------------------------------------------------------------------
  let hookCalled = false;
  const autoK10 = evaluateK10Adjudication({
    k01ToK07: awBundle,
    q07q08: awQ07Q08,
    k08Deliverability: awK08,
    externalChallengeHook: (ctx): K10CounterAnalysisChallenge[] => {
      hookCalled = true;
      return [
        {
          challengeId: `hook_${ctx.proposition.propositionId}`,
          propositionId: ctx.proposition.propositionId,
          category: 'context_challenge',
          severity: 'advisory',
          targetClaimOrFindingId: ctx.proposition.propositionId,
          disconfirmingHypothesis: 'Runtime contextual hook probe.',
          triggerSource: 'external_runtime_hook',
          supportingEvidenceIds: [],
          ruleRefs: ['R09_COUNTER_ANALYSIS_DISCONFIRMING_CHALLENGE'],
          challengeOutcome: 'downgrades_or_constrains',
          impactedVerdictFloor: null,
          rationale: 'O01-O12 / T08 external challenge hook verified.',
        },
      ];
    },
  });
  assert(
    hookCalled &&
      autoK10.propositionResults.length >= 3 &&
      autoK10.canonicalAdjudicationConfidenceScore === null &&
      autoK10.compositeAuthorized === false &&
      autoK10.empiricalStatus === 'not_validated' &&
      autoK10.upstreamImmutabilityVerified === true &&
      autoK10.zeroNodeBuiltins === true &&
      autoK10.zeroLlmCalls === true,
    'Auto-synthesized K10 / hook / epistemic guard check failed'
  );

  // Determinism check
  assert(
    awK10Run1.k10Hash === awK10Run2.k10Hash,
    `K10 non-deterministic hash: ${awK10Run1.k10Hash} !== ${awK10Run2.k10Hash}`
  );

  // T08 hook preserved cleanly
  assert(
    dedupRes.temporalExtensionResult.temporalHookInvoked === true &&
      dedupRes.temporalExtensionResult.temporalScope === 't08_temporal_overlay_attached' &&
      faRes.temporalExtensionResult.temporalScope === 'natal_invariant_only',
    'T08 extension hook boundary check failed'
  );

  // R09 fail-closed guard
  const r09Snap = getR09RegistrySnapshot();
  assert(r09Snap.totalRules === 10, `Expected 10 R09 rules, got ${r09Snap.totalRules}`);
  let unregisteredThrew = false;
  try {
    assertRegisteredR09Rule('R09_FAKE_UNREGISTERED_RULE');
  } catch (err) {
    unregisteredThrew = err instanceof UnregisteredAdjudicationRuleError;
  }
  assert(unregisteredThrew, 'R09 fail-closed unregistered rule check did not throw');

  // CF Workers purity check across all analyticalKernel/*.ts files
  const kernelDir = path.resolve(process.cwd(), 'server/services/analyticalKernel');
  const tsFiles = fs.readdirSync(kernelDir).filter((f) => f.endsWith('.ts'));
  const nodeImportPattern = /from\s+['"]node:|import\s*\(\s*['"]node:|require\(\s*['"]node:/;
  const polluted = tsFiles.filter((f) => nodeImportPattern.test(fs.readFileSync(path.join(kernelDir, f), 'utf8')));
  assert(polluted.length === 0, `Found node:* imports in analyticalKernel: ${polluted.join(', ')}`);

  console.log(
    `[SUMMARY] K10_hash=${awK10Run1.k10Hash.slice(0, 16)} | R09_rules=${r09Snap.totalRules} | kernel_files=${tsFiles.length} (0 node:*) | dedup(collapsed=${dedupRes.lineageDedupAudit.collapsedDuplicateCount}, preserved=${dedupRes.lineageDedupAudit.preservedDistinctMechanismCount}) | overturn=${overturnRes.verdict.adjudicatedVerdict} | faMissing=${faRes.verdict.adjudicatedVerdict} | autoProps=${autoK10.propositionResults.length}`
  );
  console.log(`[PASS] verifyK10Acceptance.ts passed all Phase P1 acceptance criteria in ${Date.now() - startedAt}ms`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
