/**
 * CosmicCouncil — DEV06 / Q03–Q04 Phase 1 Verification Suite
 *
 * Verifies Phase 1 deliverables strictly:
 *   1. Pure Web-standard TS inside server/services/analyticalKernel (zero node:* imports)
 *   2. Q03_AHI_IMD (q03_ahi_v1) & Q04_PAI_IMD (q04_pai_v1) registered in Q01 IMD registry
 *      with validateQ01IndexDefinition(...) clean, compositeAggregationAuthorized: false,
 *      topLevelAggregationMethodId: 'A08', topLevelWeights: null, empiricalStatus: 'not_validated'
 *   3. Q03 contracts: 8 dimensions (AH-D01..08), 8 indicator families (AH-F01..08),
 *      AHL01..AHL24 (24 laws), AH-A01..AH-A34 (34 criteria), overlap groups, experimental schemas
 *      with canonicalDefaultWeights: null & authorizedForProduction: false
 *   4. Q04 contracts: 9 eligible subjects (Sun..Saturn, Rahu, Ketu), Ascendant excluded from
 *      classical PAI, 10 dimensions (PA-D01..10), 10 families (PA-F01..10), PAL01..PAL26 (26 laws),
 *      PA-A01..PA-A35 (35 criteria), AP-A01..AP-A15 (15 shared criteria), nodal non-lordship (PAL20)
 *   5. Shared registers: Q02_CARRY_FORWARD_REGISTER (Q02-R01..R06),
 *      CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER (#1..#8), MATHEMATICAL_MODEL_APPROVAL_REGISTER (PHI,NCI,AHI,PAI)
 *   6. Upstream Q02-R01 non-false-absence guard on Chris 4 NB3_DISPOSITOR_ASPECT_OR_PARIVARTANA
 *   7. Upstream Q02-R02 resolution across all 5 mandatory §41 regression scenarios
 *
 * Strictly zero LLM calls, zero live FreeAstrologyAPI calls, zero DB writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK01ToK07Bundle,
  buildQ02FingerprintSnapshot,
  CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER,
  ensureQ03RegistryRegistered,
  ensureQ04RegistryRegistered,
  evaluateQ02FingerprintsFromSnapshot,
  evaluateQ02FromQ01AndK07,
  evaluateQ02IntrinsicDimensions,
  evaluateQ02Phase2RelationalAndModification,
  getQ01IndexDefinition,
  isQ04IndicatorApplicableToSubject,
  listQ03IndicatorsByFamily,
  listQ04IndicatorsByFamily,
  MATHEMATICAL_MODEL_APPROVAL_REGISTER,
  Q02_CARRY_FORWARD_REGISTER,
  Q02_CLASSICAL_PLANETS,
  Q03_ACCEPTANCE_CRITERIA,
  Q03_ACCEPTANCE_CRITERIA_REGISTRY,
  Q03_AHI_IMD,
  Q03_AHI_IMD_ID,
  Q03_BACKEND_PROJECTION_IDS,
  Q03_DIMENSION_IDS,
  Q03_EXPERIMENTAL_AHI_SCHEMAS,
  Q03_FINGERPRINT_PROPOSITIONS,
  Q03_GOVERNING_LAWS,
  Q03_GOVERNING_LAWS_REGISTRY,
  Q03_INDICATOR_CATALOG,
  Q03_INDICATOR_FAMILY_IDS,
  Q03_VECTOR_KEYS,
  Q04_ACCEPTANCE_CRITERIA,
  Q04_ACCEPTANCE_CRITERIA_REGISTRY,
  Q04_BACKEND_PROJECTION_IDS,
  Q04_DIMENSION_IDS,
  Q04_DISTRIBUTION_UNIVERSES,
  Q04_ELIGIBLE_PLANETARY_SUBJECTS,
  Q04_EXCLUDED_CLASSICAL_PAI_SUBJECTS,
  Q04_EXPERIMENTAL_PAI_SCHEMAS,
  Q04_FINGERPRINT_PROPOSITIONS,
  Q04_GOVERNING_LAWS,
  Q04_GOVERNING_LAWS_REGISTRY,
  Q04_INDICATOR_CATALOG,
  Q04_INDICATOR_FAMILY_IDS,
  Q04_PAI_IMD,
  Q04_PAI_IMD_ID,
  Q04_SHARED_ACCEPTANCE_CRITERIA,
  Q04_SHARED_ACCEPTANCE_REGISTRY,
  Q04_VECTOR_KEYS,
  validateQ01IndexDefinition,
  type Q02ClassicalPlanet,
} from '../server/services/analyticalKernel';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Q03–Q04 PHASE 1 VERIFICATION FAILED: ${message}`);
  }
}

async function run(): Promise<void> {
  const startedAt = Date.now();
  const checks: string[] = [];
  const pass = (label: string) => {
    checks.push(label);
    console.log(`[PASS] ${label}`);
  };

  // ============================================================================
  // 1. Web-standard purity inside server/services/analyticalKernel
  // ============================================================================
  const kernelDir = path.resolve(process.cwd(), 'server/services/analyticalKernel');
  const kernelFiles = fs
    .readdirSync(kernelDir)
    .filter((f) => f.endsWith('.ts'));
  const nodeHits: string[] = [];
  for (const file of kernelFiles) {
    const content = fs.readFileSync(path.join(kernelDir, file), 'utf8');
    if (/from\s+['"]node:/.test(content) || /require\(['"]node:/.test(content)) {
      nodeHits.push(file);
    }
  }
  assert(
    nodeHits.length === 0,
    `Forbidden node:* import detected in analyticalKernel: ${nodeHits.join(', ')}`
  );
  pass(`analyticalKernel Web-standard purity verified (${kernelFiles.length} files, 0 node:* imports)`);

  // ============================================================================
  // 2. Q03_AHI_IMD & Q04_PAI_IMD Q01 Registry Integration & Validation
  // ============================================================================
  ensureQ03RegistryRegistered();
  ensureQ04RegistryRegistered();

  const regQ03 = getQ01IndexDefinition(Q03_AHI_IMD_ID);
  const regQ04 = getQ01IndexDefinition(Q04_PAI_IMD_ID);
  assert(Boolean(regQ03) && regQ03!.indexId === 'q03_ahi_v1', 'Q03_AHI_IMD missing from Q01 registry');
  assert(Boolean(regQ04) && regQ04!.indexId === 'q04_pai_v1', 'Q04_PAI_IMD missing from Q01 registry');

  validateQ01IndexDefinition(Q03_AHI_IMD);
  validateQ01IndexDefinition(Q04_PAI_IMD);

  assert(
    Q03_AHI_IMD.targetScope === 'ascendant' &&
      Q03_AHI_IMD.compositeAggregationAuthorized === false &&
      Q03_AHI_IMD.topLevelAggregationMethodId === 'A08' &&
      Q03_AHI_IMD.topLevelWeights === null &&
      Q03_AHI_IMD.empiricalStatus === 'not_validated',
    'Q03_AHI_IMD authorization/empirical boundary failed'
  );
  assert(
    Q04_PAI_IMD.targetScope === 'planet' &&
      Q04_PAI_IMD.compositeAggregationAuthorized === false &&
      Q04_PAI_IMD.topLevelAggregationMethodId === 'A08' &&
      Q04_PAI_IMD.topLevelWeights === null &&
      Q04_PAI_IMD.empiricalStatus === 'not_validated',
    'Q04_PAI_IMD authorization/empirical boundary failed'
  );
  pass('Q03_AHI_IMD (q03_ahi_v1) & Q04_PAI_IMD (q04_pai_v1) registered & validated under Q01');

  // ============================================================================
  // 3. Q03 Contracts & Registry Completeness
  // ============================================================================
  assert(Q03_DIMENSION_IDS.length === 8 && Q03_VECTOR_KEYS.length === 8, 'Q03 must define 8 dimensions');
  assert(Q03_INDICATOR_FAMILY_IDS.length === 8, 'Q03 must define 8 indicator families AH-F01..AH-F08');
  assert(Q03_AHI_IMD.dimensions.length === 8, 'Q03_AHI_IMD must expose 8 Q01 dimensions');
  assert(
    Q03_INDICATOR_FAMILY_IDS.every((fam) => listQ03IndicatorsByFamily(fam).length > 0),
    'Every Q03 family AH-F01..08 must contain registered indicators'
  );
  assert(
    Q03_INDICATOR_CATALOG.some(
      (i) =>
        i.indicatorKey === 'lagnesh_q02_vector_profile_link' &&
        i.overlapGroup === 'IG_BHAVABALA_LAGNESH_OVERLAP' &&
        i.includedInQ01ImdDimensions === false
    ) &&
      Q03_INDICATOR_CATALOG.some(
        (i) =>
          i.indicatorKey === 'first_house_bhavabala_virupas_lineage' &&
          i.overlapGroup === 'IG_BHAVABALA_LAGNESH_OVERLAP' &&
          i.provisionalByConvention === true
      ) &&
      Q03_INDICATOR_CATALOG.some(
        (i) =>
          i.indicatorKey === 'chandra_surya_reference_frame_projection' &&
          i.overlapGroup === 'IG_CHANDRA_SURYA_FRAME_ISOLATION' &&
          i.includedInQ01ImdDimensions === false
      ),
    'Q03 overlap isolation checks failed in Q03_INDICATOR_CATALOG'
  );
  const q03OverlapGroupsPresent = new Set(Q03_INDICATOR_CATALOG.map((i) => i.overlapGroup).filter(Boolean));
  assert(
    q03OverlapGroupsPresent.has('IG_BHAVABALA_LAGNESH_OVERLAP') &&
      q03OverlapGroupsPresent.has('IG_KENDRA_TRIKONA_H1_OVERLAP') &&
      q03OverlapGroupsPresent.has('IG_CHANDRA_SURYA_FRAME_ISOLATION') &&
      q03OverlapGroupsPresent.has('IG_BAV_SAV_OVERLAP'),
    'Required Q03 overlap groups missing in Q03_INDICATOR_CATALOG'
  );
  assert(
    Q03_EXPERIMENTAL_AHI_SCHEMAS.length === 5 &&
      Q03_EXPERIMENTAL_AHI_SCHEMAS.every(
        (s) => s.canonicalDefaultWeights === null && s.authorizedForProduction === false && s.empiricalStatus === 'not_validated'
      ),
    'Q03 experimental schemas must have null canonical defaults & authorizedForProduction=false'
  );
  assert(
    Object.keys(Q03_GOVERNING_LAWS).length === 24 &&
      Object.keys(Q03_GOVERNING_LAWS_REGISTRY).length === 24 &&
      Object.keys(Q03_ACCEPTANCE_CRITERIA).length === 34 &&
      Object.keys(Q03_ACCEPTANCE_CRITERIA_REGISTRY).length === 34 &&
      Q03_FINGERPRINT_PROPOSITIONS.length === 13 &&
      Q03_BACKEND_PROJECTION_IDS.length === 15,
    'Q03 governance laws (24), acceptance criteria (34), fingerprints (13), or projections (15) count mismatch'
  );
  pass('Q03 contracts: 8 dims, 8 families, AHL01..24, AH-A01..34, overlap guards, 13 fingerprints, 15 projections');

  // ============================================================================
  // 4. Q04 Contracts, Nodal Non-Lordship (PAL20) & Registry Completeness
  // ============================================================================
  assert(
    Q04_ELIGIBLE_PLANETARY_SUBJECTS.length === 9 &&
      Q04_ELIGIBLE_PLANETARY_SUBJECTS.includes('Rahu') &&
      Q04_ELIGIBLE_PLANETARY_SUBJECTS.includes('Ketu') &&
      Q04_EXCLUDED_CLASSICAL_PAI_SUBJECTS.includes('Ascendant') &&
      Q04_EXCLUDED_CLASSICAL_PAI_SUBJECTS.length === 1,
    'Q04 subject boundaries failed (9 planetary subjects eligible; Ascendant excluded)'
  );
  assert(Q04_DIMENSION_IDS.length === 10 && Q04_VECTOR_KEYS.length === 10, 'Q04 must define 10 dimensions');
  assert(Q04_INDICATOR_FAMILY_IDS.length === 10, 'Q04 must define 10 indicator families PA-F01..PA-F10');
  assert(Q04_PAI_IMD.dimensions.length === 10, 'Q04_PAI_IMD must expose 10 Q01 dimensions');
  assert(
    Q04_INDICATOR_FAMILY_IDS.every((fam) => listQ04IndicatorsByFamily(fam).length > 0),
    'Every Q04 family PA-F01..10 must contain registered indicators'
  );

  // PAL20 check: governed_houses_distinct_count excludes Rahu, Ketu, Ascendant while structural reach includes Rahu/Ketu
  const govInd = Q04_INDICATOR_CATALOG.find((i) => i.indicatorKey === 'governed_houses_distinct_count')!;
  const reachInd = Q04_INDICATOR_CATALOG.find((i) => i.indicatorKey === 'direct_influence_unique_target_count')!;
  const dispDepInd = Q04_INDICATOR_CATALOG.find((i) => i.indicatorKey === 'dispositional_dependents_distinct_count')!;
  assert(
    isQ04IndicatorApplicableToSubject(govInd.indicatorKey, 'Sun') === true &&
      isQ04IndicatorApplicableToSubject(govInd.indicatorKey, 'Saturn') === true &&
      isQ04IndicatorApplicableToSubject(govInd.indicatorKey, 'Rahu') === false &&
      isQ04IndicatorApplicableToSubject(govInd.indicatorKey, 'Ketu') === false &&
      isQ04IndicatorApplicableToSubject(govInd.indicatorKey, 'Ascendant') === false &&
      isQ04IndicatorApplicableToSubject(reachInd.indicatorKey, 'Rahu') === true &&
      isQ04IndicatorApplicableToSubject(reachInd.indicatorKey, 'Ketu') === true &&
      isQ04IndicatorApplicableToSubject(reachInd.indicatorKey, 'Ascendant') === false &&
      isQ04IndicatorApplicableToSubject(dispDepInd.indicatorKey, 'Rahu') === true &&
      isQ04IndicatorApplicableToSubject(dispDepInd.indicatorKey, 'Ascendant') === false,
    'PAL20 nodal non-lordship and Ascendant exclusion predicates failed'
  );

  assert(
    Q04_EXPERIMENTAL_PAI_SCHEMAS.length === 5 &&
      Q04_EXPERIMENTAL_PAI_SCHEMAS.every(
        (s) => s.canonicalDefaultWeights === null && s.authorizedForProduction === false && s.empiricalStatus === 'not_validated'
      ),
    'Q04 experimental schemas must have null canonical defaults & authorizedForProduction=false'
  );
  assert(
    Q04_DISTRIBUTION_UNIVERSES.length === 8 &&
      Object.keys(Q04_GOVERNING_LAWS).length === 26 &&
      Object.keys(Q04_GOVERNING_LAWS_REGISTRY).length === 26 &&
      Object.keys(Q04_ACCEPTANCE_CRITERIA).length === 35 &&
      Object.keys(Q04_ACCEPTANCE_CRITERIA_REGISTRY).length === 35 &&
      Object.keys(Q04_SHARED_ACCEPTANCE_CRITERIA).length === 15 &&
      Object.keys(Q04_SHARED_ACCEPTANCE_REGISTRY).length === 15 &&
      Q04_FINGERPRINT_PROPOSITIONS.length === 13 &&
      Q04_BACKEND_PROJECTION_IDS.length === 17,
    'Q04 governance laws (26), acceptance criteria (35), shared criteria (15), fingerprints (13), or projections (17) mismatch'
  );
  pass('Q04 contracts: 9 subjects, 10 dims, PAL01..26, PA-A01..35, AP-A01..15, PAL20 nodal guard, 17 projections');

  // ============================================================================
  // 5. Shared Governance Registers (§§162–164)
  // ============================================================================
  assert(
    Object.keys(Q02_CARRY_FORWARD_REGISTER).length === 6 &&
      Q02_CARRY_FORWARD_REGISTER['Q02-R01'].status === 'resolved_in_q05_q06' &&
      Q02_CARRY_FORWARD_REGISTER['Q02-R02'].status === 'resolved_in_q03_q04_phase1' &&
      Q02_CARRY_FORWARD_REGISTER['Q02-R03'].status === 'resolved_in_q07' &&
      Q02_CARRY_FORWARD_REGISTER['Q02-R04'].status ===
        'evaluated_in_q07_q08_composite_null_pending_dev22' &&
      Q02_CARRY_FORWARD_REGISTER['Q02-R05'].status === 'resolved_in_q08' &&
      Q02_CARRY_FORWARD_REGISTER['Q02-R06'].status === 'retained_for_external_empirical_dev22',
    'Q02_CARRY_FORWARD_REGISTER statuses mismatch'
  );
  assert(
    CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER.length === 8 &&
      CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER.every(
        (e, idx) =>
          e.issueNumber === idx + 1 &&
          e.r08ConsumerGatingEnforced === true &&
          e.neverPromoteProvisionalToDecisive === true
      ),
    'CANONICAL_STRENGTH_ISSUE_BRIDGE_REGISTER (#1..#8) check failed'
  );
  assert(
    (['PHI', 'NCI', 'AHI', 'PAI'] as const).every(
      (k) =>
        MATHEMATICAL_MODEL_APPROVAL_REGISTER[k].approvalStatus === 'unapproved_composite_null' &&
        MATHEMATICAL_MODEL_APPROVAL_REGISTER[k].canonicalCompositeAuthorized === false &&
        MATHEMATICAL_MODEL_APPROVAL_REGISTER[k].empiricalStatus === 'not_validated'
    ),
    'MATHEMATICAL_MODEL_APPROVAL_REGISTER check failed'
  );
  pass('Shared Carry-Forward (Q02-R01..R06), Canonical Strength Issue Bridge (#1..#8), and Approval Register verified');

  // ============================================================================
  // 6. Real-Chart Chris 4 Execution: Q02-R01 Guard & Q02-R02 Real + Synthetic Check
  // ============================================================================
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

  // Q02-R01 resolved check: FreeAstroAPI Chris 4 has no K01 SIDEREAL_PLANETARY_ASPECT evidence,
  // but K04 parashari_graha_drishti (vedic_lahiri + vedic_parashari) IS present, so NB3 resolves cleanly
  // (boolean, with evidence lineage if true). Also verify that stripping K04 parashari_graha_drishti
  // still preserves 'indeterminate' when aspect evidence is genuinely unavailable everywhere.
  const jupNbAudit = chris4Bundle.k05Interaction.neechaBhangaAudit.find(
    (a) => a.subject === 'Jupiter'
  );
  assert(Boolean(jupNbAudit), 'Expected Chris 4 Jupiter Neecha Bhanga audit record');
  const nb3Rule = jupNbAudit!.ruleEvaluations.find(
    (r) => r.ruleCode === 'NB3_DISPOSITOR_ASPECT_OR_PARIVARTANA'
  );
  const hasSiderealAspectInRepo = chris4Bundle.k01Repository.natalEvidence.some(
    (e) =>
      e.observation.code === 'SIDEREAL_PLANETARY_ASPECT' &&
      e.verification.propagatedTrust !== 'blocked'
  );
  const hasK04ParashariAspect = chris4Bundle.k04Relational.nig.edges.some(
    (e) =>
      e.relationshipType === 'parashari_graha_drishti' &&
      e.chartFrame === 'vedic_lahiri' &&
      e.methodology === 'vedic_parashari' &&
      e.qualificationStatus !== 'blocked'
  );
  assert(
    hasSiderealAspectInRepo === false &&
      hasK04ParashariAspect === true &&
      typeof nb3Rule?.satisfied === 'boolean' &&
      (nb3Rule.satisfied === false || nb3Rule.evidenceIds.length > 0),
    `Q02-R01 NB3 expected resolved boolean via K04 parashari_graha_drishti on Chris 4 FreeAstroAPI, got ${String(nb3Rule?.satisfied)}`
  );

  // Probe missing aspect evidence everywhere -> must preserve 'indeterminate'
  const strippedK04Relational = {
    ...chris4Bundle.k04Relational,
    nig: {
      ...chris4Bundle.k04Relational.nig,
      edges: chris4Bundle.k04Relational.nig.edges.filter(
        (e) => e.relationshipType !== 'parashari_graha_drishti'
      ),
    },
  };
  const { evaluateK05InteractionIntelligence } = await import(
    '../server/services/analyticalKernel/k05Engine'
  );
  const missingAspectK05 = evaluateK05InteractionIntelligence(
    chris4Bundle.k01Repository,
    chris4Bundle.k02State,
    chris4Bundle.k03Authority,
    strippedK04Relational
  );
  const missingAspectNb3 = missingAspectK05.neechaBhangaAudit
    .find((a) => a.subject === 'Jupiter')
    ?.ruleEvaluations.find((r) => r.ruleCode === 'NB3_DISPOSITOR_ASPECT_OR_PARIVARTANA');
  assert(
    missingAspectNb3?.satisfied === 'indeterminate',
    `Q02-R01 missing-aspect safeguard expected 'indeterminate', got ${String(missingAspectNb3?.satisfied)}`
  );
  pass(
    `Q02-R01 resolved on Chris 4 FreeAstroAPI (NB3=${String(nb3Rule?.satisfied)} via K04 parashari_graha_drishti) and preserves 'indeterminate' when aspect sources are absent`
  );

  // Q02-R02 check across Chris 4 + 5 mandatory cases
  const chris4Q02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: chris4Bundle });
  for (const p of ['Jupiter', 'Mars', 'Venus', 'Saturn'] as const) {
    const prof = chris4Q02.expandedForensic.planetaryHealthProfiles[p];
    assert(
      prof.phD04DependencyIntegrity.inTarjanCycle === true &&
        prof.fingerprints.classificationIds.includes('dependency_vulnerability'),
      `Chris 4 ${p} constrained cycle member must retain dependency_vulnerability`
    );
  }

  // Unit & integration checks on the 5 §41 cases using AstroWay K01..K07 fixture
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
  const baseInt = evaluateQ02IntrinsicDimensions({ bundle: awBundle });
  const baseP2 = evaluateQ02Phase2RelationalAndModification({ bundle: awBundle });

  const makeHealthyInt = (p: Q02ClassicalPlanet) => {
    const c = JSON.parse(JSON.stringify(baseInt.byPlanet[p]));
    c.intrinsicCapacity.shadbala.bphs6_5Evaluation.meetsThreshold = true;
    c.intrinsicCapacity.shadbala.bphs6_5Evaluation.canonicalUncappedRatio = 1.4;
    c.positionalIntegrity.d1Dignity.label = 'Own';
    c.positionalIntegrity.degreeGeometry.isGandanta = false;
    c.operatingCondition.combustion.isCombust = false;
    c.operatingCondition.grahaYuddha.inGrahaYuddha = false;
    c.operatingCondition.grahaYuddha.role = 'none';
    c.operatingCondition.avasthas.available = true;
    c.operatingCondition.avasthas.baladiAvastha = 'Yuva';
    c.operatingCondition.avasthas.jagradadiAvastha = 'Jagrata';
    return c;
  };

  // §41 Case 1: Healthy collective core
  {
    const c1Int = JSON.parse(JSON.stringify(baseInt));
    const c1P2 = JSON.parse(JSON.stringify(baseP2));
    for (const m of ['Sun', 'Moon', 'Mars'] as const) {
      c1Int.byPlanet[m] = makeHealthyInt(m);
      c1P2.phD05ByPlanet[m].d1Summary.qualitativeClass = 'favourable';
      c1P2.phD04ByPlanet[m].inTarjanCycle = true;
      c1P2.phD04ByPlanet[m].parivartanaPartners = [];
      c1P2.phD04ByPlanet[m].cyclicGroup = {
        sccId: 'scc_p1_healthy',
        sccType: 'multi_node_cycle',
        members: ['planet:Sun', 'planet:Moon', 'planet:Mars'],
      };
      c1P2.phD04ByPlanet[m].directSignDispositor.maitriSignedValue = 0.5;
      c1P2.phD04ByPlanet[m].transmissions = [
        {
          transmissionId: `tx_p1_healthy_${m}`,
          sourceEntity: { kind: 'planet', id: 'planet:Moon', name: 'Moon' },
          targetEntity: { kind: 'planet', id: `planet:${m}`, name: m },
          relationshipType: 'direct_sign_dispositor',
          dependencyRole: 'mandatory',
          qualificationState: 'unresolved_cyclic',
          sourceCondition: { status: 'strong', dignityClass: 'Own' },
          evidenceIds: ['ev_p1_1'],
        },
      ];
    }
    const snap = buildQ02FingerprintSnapshot({ planet: 'Sun', q02Intrinsic: c1Int, q02Phase2: c1P2 });
    const fp = evaluateQ02FingerprintsFromSnapshot(snap);
    assert(
      c1P2.phD04ByPlanet.Sun.inTarjanCycle === true &&
        !fp.classificationIds.includes('dependency_vulnerability'),
      '§41 Case 1 healthy collective core failed'
    );
  }

  // §41 Case 3: Unknown collective core condition
  {
    const c3Int = JSON.parse(JSON.stringify(baseInt));
    const c3P2 = JSON.parse(JSON.stringify(baseP2));
    for (const m of ['Sun', 'Moon', 'Mars'] as const) {
      const c = JSON.parse(JSON.stringify(baseInt.byPlanet[m]));
      c.intrinsicCapacity.shadbala.bphs6_5Evaluation.meetsThreshold = null;
      c.positionalIntegrity.d1Dignity.label = null;
      c.positionalIntegrity.degreeGeometry.isGandanta = false;
      c.operatingCondition.combustion.isCombust = null;
      c.operatingCondition.grahaYuddha.inGrahaYuddha = false;
      c.operatingCondition.avasthas.available = false;
      c.operatingCondition.avasthas.baladiAvastha = null;
      c.operatingCondition.avasthas.jagradadiAvastha = null;
      c3Int.byPlanet[m] = c;
      c3P2.phD05ByPlanet[m].d1Summary.qualitativeClass = 'unavailable';
      c3P2.phD04ByPlanet[m].inTarjanCycle = true;
      c3P2.phD04ByPlanet[m].parivartanaPartners = [];
      c3P2.phD04ByPlanet[m].cyclicGroup = {
        sccId: 'scc_p1_unknown',
        sccType: 'multi_node_cycle',
        members: ['planet:Sun', 'planet:Moon', 'planet:Mars'],
      };
      c3P2.phD04ByPlanet[m].directSignDispositor.maitriSignedValue = null;
      c3P2.phD04ByPlanet[m].transmissions = [
        {
          transmissionId: `tx_p1_unknown_${m}`,
          sourceEntity: { kind: 'planet', id: 'planet:Moon', name: 'Moon' },
          targetEntity: { kind: 'planet', id: `planet:${m}`, name: m },
          relationshipType: 'direct_sign_dispositor',
          dependencyRole: 'mandatory',
          qualificationState: 'unresolved_cyclic',
          sourceCondition: { status: 'observed', dignityClass: null },
          evidenceIds: ['ev_p1_3'],
        },
      ];
    }
    const snap = buildQ02FingerprintSnapshot({ planet: 'Sun', q02Intrinsic: c3Int, q02Phase2: c3P2 });
    const fp = evaluateQ02FingerprintsFromSnapshot(snap);
    assert(
      c3P2.phD04ByPlanet.Sun.inTarjanCycle === true &&
        !fp.classificationIds.includes('dependency_vulnerability'),
      '§41 Case 3 unknown collective core condition failed'
    );
  }

  // §41 Case 4: Concentrated healthy non-vulnerable dependency
  {
    const c4Int = JSON.parse(JSON.stringify(baseInt));
    const c4P2 = JSON.parse(JSON.stringify(baseP2));
    c4Int.byPlanet.Saturn = makeHealthyInt('Saturn');
    c4P2.phD05ByPlanet.Saturn.d1Summary.qualitativeClass = 'favourable';
    c4P2.phD04ByPlanet.Mercury.inTarjanCycle = false;
    c4P2.phD04ByPlanet.Mercury.cyclicGroup = null;
    c4P2.phD04ByPlanet.Mercury.directSignDispositor.subject = 'Saturn';
    c4P2.phD04ByPlanet.Mercury.directSignDispositor.maitriSignedValue = 0.5;
    c4P2.phD04ByPlanet.Mercury.transmissions = [
      {
        transmissionId: 'tx_p1_conc',
        sourceEntity: { kind: 'planet', id: 'planet:Saturn', name: 'Saturn' },
        targetEntity: { kind: 'planet', id: 'planet:Mercury', name: 'Mercury' },
        relationshipType: 'direct_sign_dispositor',
        dependencyRole: 'mandatory',
        qualificationState: 'true',
        sourceCondition: { status: 'strong', dignityClass: 'Own' },
        evidenceIds: ['ev_p1_4'],
      },
    ];
    const snap = buildQ02FingerprintSnapshot({ planet: 'Mercury', q02Intrinsic: c4Int, q02Phase2: c4P2 });
    assert(snap.hasDependencyVulnerability === false, '§41 Case 4 concentrated non-vulnerable failed');
  }

  // §41 Case 5: Qualified shared dependency vulnerability
  {
    const c5Int = JSON.parse(JSON.stringify(baseInt));
    const c5P2 = JSON.parse(JSON.stringify(baseP2));
    c5Int.byPlanet.Jupiter.positionalIntegrity.d1Dignity.label = 'Debilitated';
    c5P2.phD05ByPlanet.Jupiter.d1Summary.qualitativeClass = 'constrained';
    c5P2.phD04ByPlanet.Venus.inTarjanCycle = false;
    c5P2.phD04ByPlanet.Venus.cyclicGroup = null;
    c5P2.phD04ByPlanet.Venus.parivartanaPartners = [];
    c5P2.phD04ByPlanet.Venus.transmissions = [
      {
        transmissionId: 'tx_p1_vuln',
        sourceEntity: { kind: 'planet', id: 'planet:Jupiter', name: 'Jupiter' },
        targetEntity: { kind: 'planet', id: 'planet:Venus', name: 'Venus' },
        relationshipType: 'direct_sign_dispositor',
        dependencyRole: 'mandatory',
        qualificationState: 'true',
        sourceCondition: { status: 'constrained', dignityClass: 'Debilitated' },
        evidenceIds: ['ev_p1_5'],
      },
    ];
    const snap = buildQ02FingerprintSnapshot({ planet: 'Venus', q02Intrinsic: c5Int, q02Phase2: c5P2 });
    const fp = evaluateQ02FingerprintsFromSnapshot(snap);
    assert(
      snap.hasDependencyVulnerability === true && fp.classificationIds.includes('dependency_vulnerability'),
      '§41 Case 5 qualified shared dependency vulnerability failed'
    );
  }
  pass('Q02-R02 (§40–§41) all 5 mandatory regression cases verified');

  assert(Q02_CLASSICAL_PLANETS.length === 7, 'Q02_CLASSICAL_PLANETS preserved at 7');

  const elapsedMs = Date.now() - startedAt;
  console.log(
    `\n[OK] DEV06 / Q03–Q04 Phase 1 Verification COMPLETE in ${elapsedMs}ms — ${checks.length}/${checks.length} checks PASSED (canonicalCompositeAhi=null, canonicalCompositePai=null, empiricalStatus=not_validated).`
  );
}

run().catch((err) => {
  console.error('Q03–Q04 PHASE 1 VERIFICATION ERROR:', err);
  process.exit(1);
});
