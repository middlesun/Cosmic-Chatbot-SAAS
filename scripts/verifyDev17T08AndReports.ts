/**
 * Acceptance Verification Suite for Phase P7 (Batch D.2 / DEV17 + DEV20):
 *  - T08 Temporal Adjudication extending K10 (TMR 16-op, 8 sensitivity families, 3 robust cores, 8D uncertainty)
 *  - Bitemporal blind_predictive vs explanatory_retrospective evaluation (0 anchor leakage verified)
 *  - Non-event intelligence & recurrence J(A,B) + 6 baselines + A..F ablation
 *  - Immutable Prospective Investigation Registry (PAR) + separate outcome appendices + Migration 027 SQL audit
 *  - Full 82/82 Analytical Toolkit activation (all 4 AT08 historical/memory interfaces live across R0-R3)
 *  - DEV20 reportWorker.ts migration onto shared AnalyticalToolkitGateway + K10/T08 + EntityRef/chartVersion Report-to-Chat + atomic refund
 *
 * Pure offline verification against real Chris 4 AstroWay & FreeAstroAPI charts + deterministic fixtures.
 * ZERO paid API calls, ZERO LLM calls, ZERO database writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK01ToK07Bundle,
  computeDistanceDaysToInterval,
  evaluateK08Complete,
  evaluateK09ChronologyAndActivation,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  evaluateQ07Q08CombinedPackage,
  evaluateT01TemporalFoundation,
  evaluateT02PeriodIntelligence,
  evaluateT03TransitEngine,
  evaluateT04ActivationEngine,
  evaluateT05DynamicDomainsAndPhases,
  evaluateT06ConvergenceEngine,
  evaluateT07WindowsAndPursuit,
  evaluateT08TemporalAdjudication,
  K10_ENGINE_VERSION,
  normalizeTransitEphemerisSeriesStub,
  sealProspectiveAssessmentPayload,
  type HistoricalLifeAnchor,
  type TemporalAnalyticalMemoryEntry,
} from '../server/services/analyticalKernel';
import {
  ANALYTICAL_TOOLKIT_CAPABILITY_LIST,
  createAnalyticalToolkitGateway,
  createInMemoryToolkitRepository,
  FROZEN_ENTITY_REF_CONTRACT_VERSION,
  invalidateToolkitProfileCache,
  type AuthorizedProfileRecord,
  type EntityRef,
  type RegisteredAnalyticalToolId,
  type T01TransitEphemerisSeriesStub,
  type ToolkitProfileRepository,
} from '../server/services/analyticalToolkit';
import type { SavedProfileBridgeInput } from '../server/services/chartIntelligence/profileBridge';
import {
  createInMemoryTemporalEvaluationStore,
  ImmutableRecordError,
} from '../server/services/temporalEvaluationService';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import {
  buildReportAnalyticalDossierContext,
  processReportOrderWithDeps,
  type ReportOrderRecord,
  type ReportProfileRecord,
  type ReportWorkerPersistenceAdapter,
} from '../server/workers/reportWorker';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`DEV17/DEV20 (P7) ACCEPTANCE ASSERTION FAILED: ${msg}`);
  }
}

function scanDirectoryForNodeBuiltins(dirPath: string): string[] {
  const violations: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      violations.push(...scanDirectoryForNodeBuiltins(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      const content = fs.readFileSync(full, 'utf8');
      if (/\bfrom\s+['"]node:/.test(content) || /\brequire\(['"]node:/.test(content)) {
        violations.push(full);
      }
    }
  }
  return violations;
}

function buildLegacyProfileFromFreeAstroRaw(
  rawExportJson: Record<string, unknown>,
  profileId: string
): SavedProfileBridgeInput {
  const input = (rawExportJson.input ?? rawExportJson) as Record<string, unknown>;
  const vedic = (rawExportJson.vedic_calculate ??
    rawExportJson.vedic ??
    rawExportJson.chart_data ??
    rawExportJson) as Record<string, unknown>;
  const planets = Array.isArray(vedic.planets) ? vedic.planets : [];
  const houses = Array.isArray(vedic.houses) ? vedic.houses : [];

  return {
    id: profileId,
    name: 'Chris 4 (DEV17/DEV20 Profile)',
    short_name: 'Chris4',
    is_default: true,
    birth_date: String(input.birth_date || '1986-04-15'),
    birth_time: String(input.birth_time || '14:30:00'),
    birth_city: String(input.city || 'London'),
    birth_state: null,
    birth_country: String(input.country || 'United Kingdom'),
    latitude: Number(input.latitude ?? 51.5074),
    longitude: Number(input.longitude ?? -0.1278),
    timezone_offset: Number(input.timezone_offset ?? 1),
    is_activated: true,
    updated_at: '2026-12-05T00:00:00.000Z',
    chart_json: {
      meta: {
        astrologyProvider: 'freeastroapi',
        nodeConvention: 'mean',
      },
      planets,
      houses,
      ascendant: vedic.ascendant ?? planets.find((p: Record<string, unknown>) => p.name === 'Ascendant'),
      vargas: vedic.vargas,
      ashtakavarga: vedic.ashtakavarga,
      yogas: vedic.yogas,
      vimshottariDasha: vedic.vimshottari_dasha ?? vedic.dashas,
    } as unknown as SavedProfileBridgeInput['chart_json'],
  };
}

async function run() {
  const startedAt = Date.now();

  // 1. Worker Purity (`0 node:*` imports)
  const kernelViolations = scanDirectoryForNodeBuiltins(
    path.resolve(process.cwd(), 'server/services/analyticalKernel')
  );
  const toolkitViolations = scanDirectoryForNodeBuiltins(
    path.resolve(process.cwd(), 'server/services/analyticalToolkit')
  );
  assert(kernelViolations.length === 0, `node:* imports in analyticalKernel: ${kernelViolations.join(', ')}`);
  assert(toolkitViolations.length === 0, `node:* imports in analyticalToolkit: ${toolkitViolations.join(', ')}`);

  // 2. Build Real Chart Baseline + T01..T07 Inputs (Chris 4)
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
  const chris4CanonicalInstant = resolveCanonicalBirthInstant(awRaw.canonicalInput);
  const compiledChris4 = compileV2FoundationalChart({
    instant: chris4CanonicalInstant,
    astroWayRaw: awRaw.layerA,
    options: {
      targetDateIso: '2026-12-05',
      includeLocalModules: true,
      preferLocalAshtakavarga: true,
    },
  });
  const k01ToK07 = buildAnalyticalKernelK01ToK07Bundle(compiledChris4);
  const q01 = evaluateQ01FromK07Bundle(k01ToK07);
  const q02 = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: k01ToK07, q01Output: q01 });
  const q03q04 = evaluateQ03Q04CombinedPackage(k01ToK07, q02);
  const q05q06 = evaluateQ05Q06CombinedPackage(
    k01ToK07,
    q02,
    q03q04.q03.diagnostic,
    q03q04.q04.diagnostic
  );
  const q07q08 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: k01ToK07,
    q01Output: q01,
    q02Output: q02,
    q03Output: q03q04.q03.diagnostic,
    q04Output: q03q04.q04.diagnostic,
    q05q06Output: q05q06,
    options: { birthInstant: chris4CanonicalInstant },
  });
  const k08Complete = evaluateK08Complete({ k01ToK07, q07q08 });
  const k09Chronology = evaluateK09ChronologyAndActivation({
    k01ToK07,
    q07q08,
    k08Complete,
    referenceDateIso: '2026-12-05',
    targetUtcIso: '2026-12-05T12:00:00.000Z',
  });

  const verifiedSeriesStub: T01TransitEphemerisSeriesStub = {
    contractVersion: 't01_boundary.frozen.1.0',
    seriesId: 'dev17_verified_multi_instant',
    providerSource: 'fixture_verified_test_harness',
    provenance: 'fixture_verified',
    ayanamsa: 'lahiri',
    nodeConvention: 'mean',
    precisionClass: 'daily_sampled_interpolated',
    cadence: 'daily',
    rangeStartUtcIso: '2026-11-01T00:00:00.000Z',
    rangeEndUtcExclusiveIso: '2027-02-01T00:00:00.000Z',
    instants: [
      {
        instantUtcIso: '2026-11-15T00:00:00.000Z',
        bodies: {
          Sun: { longitudeDeg: 209.5, speedDegPerDay: 1.01, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Moon: { longitudeDeg: 274.2, speedDegPerDay: 13.2, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Mars: { longitudeDeg: 108.4, speedDegPerDay: 0.42, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Mercury: { longitudeDeg: 221.0, speedDegPerDay: -0.65, isRetrograde: true, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Jupiter: { longitudeDeg: 92.8, speedDegPerDay: -0.05, isRetrograde: true, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Venus: { longitudeDeg: 185.0, speedDegPerDay: -0.25, isRetrograde: true, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Saturn: { longitudeDeg: 342.4, speedDegPerDay: 0.04, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
        },
      },
      {
        instantUtcIso: '2026-12-05T00:00:00.000Z',
        bodies: {
          Sun: { longitudeDeg: 229.6, speedDegPerDay: 1.02, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Moon: { longitudeDeg: 192.4, speedDegPerDay: 13.4, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Mars: { longitudeDeg: 112.9, speedDegPerDay: 0.35, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Mercury: { longitudeDeg: 215.2, speedDegPerDay: 0.25, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Jupiter: { longitudeDeg: 90.4, speedDegPerDay: -0.09, isRetrograde: true, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Venus: { longitudeDeg: 198.1, speedDegPerDay: 0.85, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Saturn: { longitudeDeg: 343.1, speedDegPerDay: 0.06, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
        },
      },
      {
        instantUtcIso: '2027-01-15T00:00:00.000Z',
        bodies: {
          Sun: { longitudeDeg: 271.2, speedDegPerDay: 1.02, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Moon: { longitudeDeg: 38.0, speedDegPerDay: 12.9, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Mars: { longitudeDeg: 118.2, speedDegPerDay: 0.55, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Mercury: { longitudeDeg: 266.0, speedDegPerDay: 1.45, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Jupiter: { longitudeDeg: 86.2, speedDegPerDay: -0.11, isRetrograde: true, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Venus: { longitudeDeg: 245.5, speedDegPerDay: 1.15, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
          Saturn: { longitudeDeg: 345.0, speedDegPerDay: 0.08, isRetrograde: false, ayanamsa: 'lahiri', nodeConvention: 'mean', precisionClass: 'daily_sampled_interpolated' },
        },
      },
    ],
    limitations: ['Fixture-verified daily ephemeris across 2026-11..2027-01'],
  };

  const ephemNormalized = normalizeTransitEphemerisSeriesStub(verifiedSeriesStub);
  const t01 = evaluateT01TemporalFoundation({
    k01ToK07,
    k08Complete,
    k09Chronology,
    referenceDateIso: '2026-12-05',
    targetUtcIso: '2026-12-05T12:00:00.000Z',
    horizonStartUtcIso: '2026-11-01T00:00:00.000Z',
    horizonEndUtcExclusiveIso: '2027-02-01T00:00:00.000Z',
    ephemerisSeries: ephemNormalized,
  });
  const t02 = evaluateT02PeriodIntelligence({ k01ToK07, q07q08, k08Complete, t01Foundation: t01, k09Chronology });
  const t03 = evaluateT03TransitEngine({ k01ToK07, k08Complete, t01Foundation: t01, t02Period: t02, ephemerisSeries: ephemNormalized });
  const t04 = evaluateT04ActivationEngine({ k01ToK07, k08Complete, t01Foundation: t01, t02Period: t02, t03Transit: t03 });
  const t05 = evaluateT05DynamicDomainsAndPhases({ k01ToK07, q07q08, k08Complete, t01Foundation: t01, t02Period: t02, t03Transit: t03, t04Activation: t04 });
  const t06 = evaluateT06ConvergenceEngine({
    k01ToK07,
    k08Complete,
    k09Chronology,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    t05Dynamic: t05,
    domainId: 'career',
    propositionRef: 'prop_temporal:career',
  });
  const t07 = evaluateT07WindowsAndPursuit({
    k01ToK07,
    k08Complete,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    t05Dynamic: t05,
    t06Convergence: t06,
    domainId: 'career',
    propositionRef: 'prop_temporal:career',
  });

  // 3. T08 Bitemporal Blind Masking & ZERO Anchor Leakage Proof
  const historicalAnchors: HistoricalLifeAnchor[] = [
    {
      anchorId: 'anc_past_event_1',
      profileId: 'chris4_dev17',
      eventKind: 'event',
      domain: 'career',
      title: 'Leadership role promotion',
      occurredOnIso: '2026-11-18',
      datePrecision: 'exact_day',
      provenanceSource: 'user_verified_record',
      knowledgeRecordedAtIso: '2026-11-20T00:00:00.000Z',
      reliability: 'verified',
    },
    {
      anchorId: 'anc_past_non_event_1',
      profileId: 'chris4_dev17',
      eventKind: 'non_event',
      domain: 'career',
      title: 'Expected board appointment did not materialize',
      occurredOnIso: '2025-08-10',
      datePrecision: 'month',
      provenanceSource: 'user_verified_record',
      knowledgeRecordedAtIso: '2025-09-01T00:00:00.000Z',
      reliability: 'verified',
    },
    {
      anchorId: 'anc_future_secret',
      profileId: 'chris4_dev17',
      eventKind: 'event',
      domain: 'career',
      title: 'SECRET_FUTURE_POST_CUTOFF_PROMOTION_2027',
      occurredOnIso: '2027-02-14',
      datePrecision: 'exact_day',
      provenanceSource: 'synthetic_test_fixture',
      knowledgeRecordedAtIso: '2027-02-15T00:00:00.000Z',
      reliability: 'verified',
    },
    {
      anchorId: 'anc_holdout_secret',
      profileId: 'chris4_dev17',
      eventKind: 'event',
      domain: 'career',
      title: 'SECRET_HOLDOUT_TARGET_EVENT_2026',
      occurredOnIso: '2026-12-01',
      datePrecision: 'exact_day',
      provenanceSource: 'synthetic_test_fixture',
      knowledgeRecordedAtIso: '2026-12-02T00:00:00.000Z',
      reliability: 'verified',
    },
  ];

  const blindT08 = evaluateT08TemporalAdjudication({
    profileId: 'chris4_dev17',
    k01ToK07,
    q07q08,
    k08Complete,
    k09Chronology,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    t05Dynamic: t05,
    t06Convergence: t06,
    t07Windows: t07,
    domainId: 'career',
    asOfEvaluationDateIso: '2026-12-05',
    evaluationMode: 'blind_predictive',
    historicalAnchors,
    holdoutTargetAnchorIds: ['anc_holdout_secret'],
  });

  assert(blindT08.extendsK10EngineVersion === K10_ENGINE_VERSION, 'T08 must extend K10 engine version directly');
  assert(blindT08.tmr16Operations.length === 16, `Expected 16 TMR operations, got ${blindT08.tmr16Operations.length}`);
  assert(blindT08.sensitivityFamilies.length === 8, `Expected 8 sensitivity families, got ${blindT08.sensitivityFamilies.length}`);
  assert(Object.keys(blindT08.atidDossier).length === 22, `Expected 22 ATID sections, got ${Object.keys(blindT08.atidDossier).length}`);
  assert(blindT08.empiricalStatus === 'not_validated', 'empiricalStatus must remain not_validated');
  assert(blindT08.canonicalEventProbability === null && blindT08.canonicalUniversalConfidenceScore === null, 'Zero fabricated probabilities/scores allowed');

  // Verify ZERO leakage of masked future/holdout anchors in blind mode
  assert(blindT08.blindMasking.visibleAnchors.length === 2, `Expected 2 visible anchors, got ${blindT08.blindMasking.visibleAnchors.length}`);
  assert(blindT08.blindMasking.maskedAnchorsCount === 2, `Expected 2 masked anchors, got ${blindT08.blindMasking.maskedAnchorsCount}`);
  assert(blindT08.eligibleForPredictiveAccuracyPool === true, 'Blind mode must be eligible for predictive accuracy pool');
  assert(blindT08.blindMasking.zeroAnchorLeakageVerified === true, 'Zero anchor leakage must verify');

  const redactedForLeakCheck = JSON.stringify({
    k10Bundle: blindT08.k10Bundle,
    tmr16Operations: blindT08.tmr16Operations,
    nonEventAssessment: blindT08.nonEventAssessment,
    recurrenceComparisons: blindT08.recurrenceComparisons,
    baselineAndAblation: blindT08.baselineAndAblation,
    prospectiveRegistrationPayload: blindT08.prospectiveRegistrationPayload,
  });
  assert(
    !redactedForLeakCheck.includes('SECRET_FUTURE_POST_CUTOFF_PROMOTION_2027') &&
      !redactedForLeakCheck.includes('SECRET_HOLDOUT_TARGET_EVENT_2026') &&
      !redactedForLeakCheck.includes('anc_future_secret') &&
      !redactedForLeakCheck.includes('anc_holdout_secret'),
    'BLIND EVALUATION LEAKAGE DETECTED: masked future/holdout anchor leaked into blind outputs!'
  );

  // Check explanatory mode quarantine
  const explanatoryT08 = evaluateT08TemporalAdjudication({
    profileId: 'chris4_dev17',
    k01ToK07,
    q07q08,
    k08Complete,
    k09Chronology,
    t01Foundation: t01,
    t02Period: t02,
    t03Transit: t03,
    t04Activation: t04,
    t05Dynamic: t05,
    t06Convergence: t06,
    t07Windows: t07,
    domainId: 'career',
    asOfEvaluationDateIso: '2026-12-05',
    evaluationMode: 'explanatory_retrospective',
    historicalAnchors,
  });
  assert(explanatoryT08.blindMasking.visibleAnchors.length === 4, 'Explanatory mode inspects all 4 anchors');
  assert(explanatoryT08.eligibleForPredictiveAccuracyPool === false, 'Explanatory mode MUST be quarantined from predictive accuracy pool');
  assert(explanatoryT08.baselineAndAblation.retrospectiveBiasControlsApplied.length === 10, 'Expected 10 retrospective bias controls');

  // Check non-event preservation, Recurrence J(A,B), 6 baselines, A..F ablation
  assert(blindT08.nonEventAssessment.confirmedNonEventAnchorsCount >= 1, 'Non-event anchor must be preserved');
  assert(blindT08.recurrenceComparisons.length >= 2 && blindT08.recurrenceComparisons.every((r) => r.jaccardSimilarity >= 0 && r.jaccardSimilarity <= 1), 'J(A,B) Jaccard recurrence must be in [0,1]');
  assert(blindT08.baselineAndAblation.baselines.length === 6, 'Expected 6 baseline comparisons');
  assert(blindT08.baselineAndAblation.ablationSuiteAtoF.length === 6, 'Expected 6 ablation checks A..F');
  assert(computeDistanceDaysToInterval('2026-12-10', '2026-12-01T00:00:00.000Z', '2026-12-20T00:00:00.000Z') === 0, 'Distance inside [start, end) must be 0');
  assert((computeDistanceDaysToInterval('2026-12-25', '2026-12-01T00:00:00.000Z', '2026-12-20T00:00:00.000Z') ?? 0) === 5, 'Distance outside [start, end) must be 5 days');

  // 4. Immutable PAR Registry, Outcome Resolution & Migration 027 SQL Audit
  const sql027 = fs.readFileSync(
    path.resolve(process.cwd(), 'supabase/migrations/027_temporal_evaluation_tables.sql'),
    'utf8'
  );
  assert(
    sql027.includes('historical_life_anchors') &&
      sql027.includes('prospective_investigation_records') &&
      sql027.includes('prospective_outcome_appendices') &&
      sql027.includes('temporal_analytical_memory') &&
      sql027.includes('prevent_prospective_record_mutation') &&
      sql027.includes('BEFORE UPDATE OR DELETE ON public.prospective_investigation_records'),
    'Migration 027 must define all 4 tables, owner RLS, and append-only triggers'
  );

  const evalStore = createInMemoryTemporalEvaluationStore([{ profileId: 'chris4_dev17', userId: 'user_eval_1' }]);
  assert(await evalStore.verifyProfileOwnership('chris4_dev17', 'user_eval_1') === true, 'Owner check must succeed');
  assert(await evalStore.verifyProfileOwnership('chris4_dev17', 'user_attacker') === false, 'Cross-user ownership check must fail closed');

  const sealed = sealProspectiveAssessmentPayload({
    ...blindT08.prospectiveRegistrationPayload,
    validFromIso: '2026-12-01',
    validToIso: '2026-12-31',
  });
  const storedRec = await evalStore.createProspectiveRecord({
    userId: 'user_eval_1',
    astrologerRef: 'council_synthesis',
    sealedRecord: sealed,
  });

  let immutabilityBlocked = false;
  try {
    await evalStore.attemptIllegalMutateProspectiveRecord(storedRec.id, 'user_eval_1');
  } catch (err) {
    if (err instanceof ImmutableRecordError && err.code === 'PROSPECTIVE_RECORD_IMMUTABLE') {
      immutabilityBlocked = true;
    }
  }
  assert(immutabilityBlocked, 'Mutating sealed prospective record MUST fail closed with ImmutableRecordError');

  const appendix = await evalStore.appendOutcomeResolution({
    recordId: storedRec.id,
    userId: 'user_eval_1',
    outcomeStatus: 'occurred_outside_window',
    actualDateIso: '2027-01-10',
    summary: 'Promotion finalized 10 days after sealed corridor.',
  });
  assert(appendix !== null, 'Outcome appendix must append cleanly');
  assert(appendix.evaluation.classification === 'temporal_miss', 'Expected temporal_miss classification');
  assert(appendix.evaluation.sealedHashVerifiedIntact === true, 'Sealed hash integrity must verify intact');
  assert((appendix.evaluation.distanceDaysFromSealedWindow ?? 0) > 0, 'Expected positive days distance for out-of-window outcome');

  // 5. Analytical Toolkit 82/82 Activation Verification (R0-R3 + C4 + C5 isolation)
  const legacyProfile = buildLegacyProfileFromFreeAstroRaw(chris4FaRaw, 'prof_chris4_dev17');
  const records: AuthorizedProfileRecord[] = [
    {
      userId: 'user_dev17',
      profile: legacyProfile,
      hasExistingSnapshot: false,
      creditsRemainingSnapshot: 50,
    },
  ];
  const toolkitRepo = createInMemoryToolkitRepository(records);
  const gateway = createAnalyticalToolkitGateway(toolkitRepo);
  invalidateToolkitProfileCache('prof_chris4_dev17');

  const invStats = gateway.getInventoryStats();
  assert(invStats.countsByStatus.implemented === 82, `Expected 82 implemented tools, got ${invStats.countsByStatus.implemented}`);
  assert(invStats.countsByStatus.partial === 0, `Expected 0 partial in registry, got ${invStats.countsByStatus.partial}`);
  assert(invStats.countsByStatus.unavailable === 0, `Expected 0 unavailable in registry, got ${invStats.countsByStatus.unavailable}`);
  assert(ANALYTICAL_TOOLKIT_CAPABILITY_LIST.length === 82, 'Registry must hold all 82 tools');

  const priorMemory: TemporalAnalyticalMemoryEntry[] = [
    {
      memoryId: 'mem_a_1',
      profileId: 'prof_chris4_dev17',
      astrologerRef: 'council_synthesis',
      layer: 'confirmed_pattern',
      domain: 'career',
      referenceDateIso: '2026-11-01',
      t08ConclusionClass: 'robust_convergent_window',
      adjudicatedVerdict: 'conditional',
      summary: 'Prior adjudication recorded Mars AD constraint on premature expansion.',
      keyMechanismTags: ['T05_constraint', 'T06_LOMO_survived'],
      t08Hash: blindT08.t08Hash,
      createdAtIso: '2026-11-01T12:00:00.000Z',
    },
    {
      memoryId: 'mem_other_astrologer',
      profileId: 'prof_chris4_dev17',
      astrologerRef: 'other_astrologer_private',
      layer: 'case_timeline',
      domain: 'career',
      referenceDateIso: '2026-10-01',
      t08ConclusionClass: 'conditional_prerequisite_gated',
      adjudicatedVerdict: 'conditional',
      summary: 'Private note from another astrologer that MUST stay isolated.',
      keyMechanismTags: ['private_c5'],
      t08Hash: 'abc',
      createdAtIso: '2026-10-01T12:00:00.000Z',
    },
  ];

  const at08Tools: readonly RegisteredAnalyticalToolId[] = [
    'reconstructHistoricalState',
    'getHistoricalAnchors',
    'compareHistoricalPatterns',
    'getPreviousInvestigations',
    'refineInvestigation',
  ];
  for (const toolId of at08Tools) {
    const sizes: number[] = [];
    for (const depth of ['R0', 'R1', 'R2', 'R3'] as const) {
      const res = await gateway.executeTool({
        actorUserId: 'user_dev17',
        profileId: 'prof_chris4_dev17',
        toolId,
        domainId: 'career',
        retrievalDepth: depth,
        referenceDateIso: '2026-12-05',
        astrologerRef: 'council_synthesis',
        temporalInput: { ephemerisSeries: verifiedSeriesStub },
        temporalEvaluationInput: {
          asOfEvaluationDateIso: '2026-12-05',
          evaluationMode: 'blind_predictive',
          historicalAnchors,
          holdoutTargetAnchorIds: ['anc_holdout_secret'],
          priorMemoryEntries: priorMemory,
        },
      });
      assert(res.ok && res.status === 'complete', `${toolId} at ${depth} failed: ${res.error?.message}`);
      assert(res.trace.llmCallsExecuted === 0 && res.trace.creditsMutated === 0, `${toolId} must run 0 LLM/credit ops`);
      if (toolId === 'getPreviousInvestigations') {
        assert(res.data?.priorInvestigationsCount === 1, 'C5 isolation: only council_synthesis memory must be returned');
      }
      if (toolId === 'getHistoricalAnchors' && depth === 'R2') {
        const str = JSON.stringify(res.data?.visibleAnchors ?? []);
        assert(!str.includes('SECRET_HOLDOUT_TARGET_EVENT_2026'), 'getHistoricalAnchors leaked holdout anchor!');
      }
      sizes.push(JSON.stringify(res.data).length);
    }
    assert(sizes[0] <= sizes[1] && sizes[1] <= sizes[2] && sizes[2] <= sizes[3], `${toolId} progressive sizing failed: ${sizes.join(' <= ')}`);
  }

  // Verify honest partial degradation when verified ephemeris & anchors omitted
  const partialHistRes = await gateway.executeTool({
    actorUserId: 'user_dev17',
    profileId: 'prof_chris4_dev17',
    toolId: 'reconstructHistoricalState',
    retrievalDepth: 'R1',
    referenceDateIso: '2026-12-05',
  });
  assert(partialHistRes.ok && partialHistRes.status === 'partial', 'Expected partial when verified historical ephemeris omitted');

  // 6. DEV20 reportWorker.ts Shared Intelligence Pipeline E2E Verification
  const reportWorkerSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'server/workers/reportWorker.ts'),
    'utf8'
  );
  assert(!reportWorkerSrc.includes("from '../services/chartCompiler'"), 'reportWorker must NOT import legacy chartCompiler.ts');

  const capturedSystems: string[] = [];
  let savedSuggestionsPayload: Record<string, unknown> | null = null;
  let refundedAmount = 0;

  const mockOrder: ReportOrderRecord = {
    id: 'ord_dev20_1',
    user_id: 'user_dev17',
    profile_id: 'prof_chris4_dev17',
    report_catalog_id: 'cat_career_deep',
    astrology_mode: 'vedic',
    user_questions: 'When is my career consolidation strongest without blind optimism?',
    credits_charged: 15,
    status: 'queued',
  };

  const workerProfile: ReportProfileRecord = {
    ...legacyProfile,
    chart_json: (legacyProfile.chart_json ?? null) as unknown as Record<string, unknown> | null,
    canonical_layer_a_json: (legacyProfile.canonical_layer_a_json ?? null) as unknown as Record<string, unknown> | null,
    user_id: 'user_dev17',
    chart_text_context: null, // Explicitly prove reportWorker works WITHOUT raw chart_text_context!
  };

  const makeAdapter = (shouldFailLlm = false): ReportWorkerPersistenceAdapter => ({
    isLlmConfigured: async () => true,
    getOrder: async () => ({ ...mockOrder }),
    getProfile: async () => workerProfile,
    getCatalogItem: async () => ({
      id: 'cat_career_deep',
      name: 'Career & Dharma Deep Dossier',
      category: 'Career & Vocation',
      prompt_chain_json: [
        { stepNumber: 1, title: 'Pass 1 · Structural & Timing Audit', instruction: 'Audit K08 career pathways and T06/T08 timing.' },
        { stepNumber: 2, title: 'Pass 2 · Executive Strategic Synthesis', instruction: 'Synthesise balanced career counsel.' },
      ],
    }),
    getUser: async () => ({ id: 'user_dev17', email: 'seeker@example.com', full_name: 'Chris 4', default_language: 'English' }),
    updateOrder: async (_id, fields) => {
      Object.assign(mockOrder, fields);
    },
    refundCredits: async ({ amount }) => {
      refundedAmount += amount;
    },
    getToolkitRepository: () => toolkitRepo,
    getTransitsText: async () => 'Daily Gochar Snapshot Mock',
    getRuntimeConfig: async () => ({ consultationModel: 'test/mock-model', reportPassMaxTokens: 2048 }),
    resolveRecipe: async () => null,
    resolvePromptBodies: async () => ({}),
    completeLlmPass: async ({ system, prompt }) => {
      if (shouldFailLlm) throw new Error('Simulated OpenRouter upstream timeout');
      capturedSystems.push(system);
      return `# Mock Career Dossier (Vedic)\n\nGrounded synthesis for:\n${prompt.slice(0, 120)}`;
    },
    generateFollowups: async () => ['Explore 10th house sub-lord dynamics', 'Review Q08 timing stability'],
    buildAndUploadPdf: async () => {},
    createReportFollowupConversation: async ({ suggestionsPayload }) => {
      savedSuggestionsPayload = suggestionsPayload;
      return 'convo_report_followup_1';
    },
    sendReadyEmail: async () => {},
  });

  const workerRes = await processReportOrderWithDeps('ord_dev20_1', makeAdapter(false));
  assert(workerRes.ok && workerRes.dossier?.sourcePipeline === 'shared_analytical_toolkit_k10_t08', 'reportWorker must execute via shared_analytical_toolkit_k10_t08');
  assert(mockOrder.status === 'completed', 'Order must reach completed');
  assert(mockOrder.linked_conversation_id === 'convo_report_followup_1', 'Report-to-Chat link missing');
  assert(capturedSystems.length === 2, 'Expected 2 sequential LLM passes');

  // Assert every mandatory analytical tool succeeded and ZERO unknown/unregistered tools exist
  const toolCalls = workerRes.dossier.toolCallsExecuted;
  assert(
    toolCalls.length === 9,
    `Expected 9 mandatory toolkit calls in reportWorker, got ${toolCalls.length}: ${toolCalls.join(', ')}`
  );
  assert(
    !toolCalls.some((c) => c.includes('getNatalDomainDeliverability')) &&
      !toolCalls.some((c) => c.endsWith(':failed')) &&
      !toolCalls.some((c) => c.endsWith(':unavailable')),
    `Mandatory reportWorker toolkit invocations must all succeed without unknown/failed tools: ${toolCalls.join(', ')}`
  );
  assert(
    toolCalls.some((c) => c.startsWith('getDomainIntelligence:R2:complete')) &&
      toolCalls.some((c) => c.startsWith('getFunctionalDeliverability:R2:complete')),
    `K08 Section 3 must execute BOTH getDomainIntelligence:R2 and getFunctionalDeliverability:R2: ${toolCalls.join(', ')}`
  );

  // Assert all 8 required analytical sections are populated & non-omitted
  const briefMd = workerRes.dossier.structuredEvidenceBriefMarkdown;
  const requiredHeadings = [
    '### 1. Natal Structural Overview',
    '### 2. Planetary Coordinates, Nakshatras & Dignity Frame',
    '### 3. K08 Functional Deliverability (career)',
    '### 4. T01–T02 Active Chronology & Dasha Stack',
    '### 5. T05 Dual-Channel Dynamic Domain Trajectory',
    '### 6. T06 Multi-Clock Convergence, Divergence & LOMO/LOCO',
    '### 7. T07 Candidate Timing Windows',
    '### 8. K10 + T08 Temporal Adjudication & TMR 16-Op Uncertainty Profile',
  ];
  for (const heading of requiredHeadings) {
    assert(briefMd.includes(heading), `Report brief silently omitted required analytical section: ${heading}`);
  }
  assert(
    !briefMd.includes('STATUS: INPUT_LIMITED'),
    'Complete source chart must populate all 8 mandatory analytical sections without INPUT_LIMITED fallback'
  );
  assert(
    briefMd.includes('domainIntelligence') && briefMd.includes('functionalDeliverability'),
    'Section 3 K08 Functional Deliverability must supply both domainIntelligence and functionalDeliverability content'
  );

  assert(
    capturedSystems.every(
      (s) =>
        s.includes('Shared Analytical Toolkit Gateway (K01–K10 + T01–T08)') &&
        s.includes('empiricalStatus=not_validated') &&
        s.includes('refineInvestigation') &&
        s.includes('### 3. K08 Functional Deliverability (career)')
    ),
    'All LLM passes must receive shared Toolkit + K08 Functional Deliverability + K10/T08 dossier briefs'
  );

  // Assert EntityRef citations and chartVersion consistency across dossier & saved Report-to-Chat payload
  assert(
    savedSuggestionsPayload !== null &&
      savedSuggestionsPayload.entity_ref_contract === FROZEN_ENTITY_REF_CONTRACT_VERSION &&
      Array.isArray(savedSuggestionsPayload.entity_citations) &&
      (savedSuggestionsPayload.entity_citations as unknown[]).length > 0 &&
      Boolean((savedSuggestionsPayload.orchestration_meta as Record<string, unknown>)?.chartVersion) &&
      (savedSuggestionsPayload.orchestration_meta as Record<string, unknown>)?.compositeAuthorized === false,
    'Report-to-Chat message must persist EntityRef citations + chartVersion metadata'
  );
  const dossierChartVersion = workerRes.dossier.chartVersion;
  const persistedChartVersion = (savedSuggestionsPayload.orchestration_meta as Record<string, unknown>).chartVersion;
  assert(
    persistedChartVersion === dossierChartVersion,
    `Persisted Report-to-Chat chartVersion (${String(persistedChartVersion)}) drifted from dossier chartVersion (${dossierChartVersion})`
  );
  const allEntityRefs = [
    ...workerRes.dossier.entityCitations,
    ...(savedSuggestionsPayload.entity_citations as EntityRef[]),
  ];
  assert(
    allEntityRefs.every((ref) => ref.chartVersion === dossierChartVersion && ref.profileId === 'prof_chris4_dev17'),
    'Every EntityRef citation in report dossier and chat handoff must retain consistent chartVersion & profileId'
  );

  // Negative Test A: Unknown tool identifier is explicitly rejected by Gateway
  const unknownToolProbe = await gateway.executeTool({
    actorUserId: 'user_dev17',
    profileId: 'prof_chris4_dev17',
    toolId: 'getNatalDomainDeliverability' as unknown as RegisteredAnalyticalToolId,
    retrievalDepth: 'R2',
  });
  assert(
    !unknownToolProbe.ok && unknownToolProbe.error?.code === 'UNKNOWN_TOOL',
    'Gateway must explicitly detect and reject unregistered tool identifiers with UNKNOWN_TOOL'
  );

  // Negative Test B: Missing/unavailable section inputs produce explicit failure/refund or INPUT_LIMITED + provenanceNotices (never silent omission)
  const emptyChartProfile: ReportProfileRecord = {
    ...workerProfile,
    id: 'prof_missing_chart_dev20',
    chart_json: null,
    chart_text_context: null,
  };
  const emptyChartRepo = createInMemoryToolkitRepository([
    {
      userId: 'user_dev17',
      profile: {
        ...legacyProfile,
        id: 'prof_missing_chart_dev20',
        chart_json: null,
      },
      hasExistingSnapshot: false,
      creditsRemainingSnapshot: 50,
    },
  ]);
  const missingInputsOrder: ReportOrderRecord = {
    ...mockOrder,
    id: 'ord_missing_inputs',
    profile_id: 'prof_missing_chart_dev20',
    status: 'queued',
    credits_charged: 15,
  };
  let missingRefund = 0;
  const missingOrderRes = await processReportOrderWithDeps('ord_missing_inputs', {
    ...makeAdapter(false),
    getOrder: async () => ({ ...missingInputsOrder }),
    getProfile: async () => emptyChartProfile,
    getToolkitRepository: () => emptyChartRepo,
    updateOrder: async (_id, fields) => {
      Object.assign(missingInputsOrder, fields);
    },
    refundCredits: async ({ amount }) => {
      missingRefund += amount;
    },
  });
  assert(
    !missingOrderRes.ok && missingInputsOrder.status === 'failed' && missingRefund === 15,
    'Profile missing both chart_json and legacy text must fail explicitly and refund 15 credits'
  );

  // Verify partial unavailable profile subset: buildReportAnalyticalDossierContext emits all 8 headings + explicit provenanceNotices (zero silent omission)
  const partialProfileRecord: ReportProfileRecord = {
    ...workerProfile,
    id: 'prof_partial_degraded',
    chart_json: {
      ...(workerProfile.chart_json as Record<string, unknown>),
      kp: undefined,
      jaimini: undefined,
      ashtakavarga: undefined,
    },
  };
  const partialRepo = createInMemoryToolkitRepository([
    {
      userId: 'user_dev17',
      profile: {
        ...legacyProfile,
        id: 'prof_partial_degraded',
        chart_json: partialProfileRecord.chart_json as unknown as SavedProfileBridgeInput['chart_json'],
      },
      hasExistingSnapshot: false,
      creditsRemainingSnapshot: 50,
    },
  ]);
  const partialDossier = await buildReportAnalyticalDossierContext({
    profile: partialProfileRecord,
    actorUserId: 'user_dev17',
    reportName: 'Career & Dharma Deep Dossier',
    reportCategory: 'Career & Vocation',
    mode: 'vedic',
    toolkitRepo: partialRepo,
    referenceDateIso: '2026-12-05',
  });
  assert(
    requiredHeadings.every((h) => partialDossier.structuredEvidenceBriefMarkdown.includes(h)),
    'Partial dossier must still emit all 8 headings without silent omission'
  );
  assert(
    partialDossier.provenanceNotices.length > 0,
    'Partial/degraded inputs (missing KP/Jaimini/Ashtakavarga or fallback transit ephemeris) must surface explicit provenanceNotices'
  );

  // Refund verification on synthesis failure
  mockOrder.status = 'queued';
  const failRes = await processReportOrderWithDeps('ord_dev20_1', makeAdapter(true));
  assert(!failRes.ok && mockOrder.status === 'failed' && refundedAmount === 15, 'Failed report synthesis must atomically refund 15 credits');

  console.log(
    JSON.stringify(
      {
        status: 'PASSED',
        phase: 'P7 (Batch D.2 / DEV17 T08 + 82/82 Toolkit + DEV20 Reports Migration)',
        workerPureNodeBuiltinViolations: kernelViolations.length + toolkitViolations.length,
        toolkitInventoryStats: invStats.countsByStatus,
        t08TmrOperationsCount: blindT08.tmr16Operations.length,
        t08SensitivityFamiliesCount: blindT08.sensitivityFamilies.length,
        t08AtidSectionsCount: Object.keys(blindT08.atidDossier).length,
        blindZeroAnchorLeakageVerified: blindT08.blindMasking.zeroAnchorLeakageVerified,
        blindMaskedAnchorsCount: blindT08.blindMasking.maskedAnchorsCount,
        explanatoryPoolExcluded: !explanatoryT08.eligibleForPredictiveAccuracyPool,
        parImmutabilityBlocked: immutabilityBlocked,
        outcomeClassification: appendix.evaluation.classification,
        reportWorkerPipeline: workerRes.dossier?.sourcePipeline,
        reportEntityCitationsPersisted: (savedSuggestionsPayload?.entity_citations as unknown[])?.length ?? 0,
        reportK08DeliverabilityToolsExecuted: true,
        reportAll8SectionsVerified: true,
        unknownToolDetectionVerified: true,
        partialLimitationDisclosureVerified: partialDossier.provenanceNotices.length > 0,
        failureCreditRefundVerified: refundedAmount === 15 && missingRefund === 15,
        durationMs: Date.now() - startedAt,
      },
      null,
      2
    )
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
